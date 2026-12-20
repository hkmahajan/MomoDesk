import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { ChartNoAxesCombined, CircleDot, LogOut, ReceiptText, ShoppingCart } from 'lucide-react'
import OperatorGate from './Login'
import NewOrder from './NewOrder'
import OrderHistory from './OrderHistory'
import OrderDetails from './OrderDetails'
import { orderRepository } from './orderRepository'
import type { NewOrder as Draft, Order } from './orders'
import brandMark from './assets/momosdesk-mark.png'
import './App.css'

const Dashboard = lazy(() => import('./Dashboard'))

const pages = [
  { name: 'New Order', Icon: ShoppingCart },
  { name: 'Order History', Icon: ReceiptText },
  { name: 'Dashboard', Icon: ChartNoAxesCombined },
] as const

export default function App() {
  return <OperatorGate>{(signOut) => <PosWorkspace onSignOut={signOut} />}</OperatorGate>
}

function PosWorkspace({ onSignOut }: { onSignOut: () => void }) {
  const [page, setPage] = useState<(typeof pages)[number]['name']>('New Order')
  const [orders, setOrders] = useState<Order[]>([])
  const [loaded, setLoaded] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const [selected, setSelected] = useState<{ id: number; reprint: boolean }>()
  const [notice, setNotice] = useState('')
  const channel = useRef<BroadcastChannel | null>(null)
  const readVersion = useRef(0)
  const active = orders.find((order) => order.id === selected?.id)

  const refresh = useCallback(async () => {
    const version = ++readVersion.current
    try {
      const saved = await orderRepository.list()
      if (version !== readVersion.current) return
      setOrders(saved)
      setLoaded(true)
      setStorageError(false)
    } catch {
      if (version === readVersion.current) setStorageError(true)
    }
  }, [])

  useEffect(() => {
    const initialRead = window.setTimeout(() => { void refresh() }, 0)
    const onFocus = () => { void refresh() }
    window.addEventListener('focus', onFocus)
    const notifications = typeof BroadcastChannel === 'function' ? new BroadcastChannel('momos-desk-orders') : null
    channel.current = notifications
    if (notifications) notifications.onmessage = onFocus
    return () => {
      window.clearTimeout(initialRead)
      window.removeEventListener('focus', onFocus)
      notifications?.close()
      channel.current = null
    }
  }, [refresh])

  function applyOrder(order: Order) {
    setOrders((current) => [...current.filter((entry) => entry.id !== order.id), order])
    void refresh()
    channel.current?.postMessage('orders-changed')
  }

  async function save(draft: Draft) {
    const order = await orderRepository.create(draft)
    applyOrder(order)
    setSelected({ id: order.id, reprint: false })
    return order
  }

  async function update(id: number, status: 'Completed' | 'Cancelled') {
    try {
      const updated = await orderRepository.updateStatus(id, status)
      applyOrder(updated)
      setNotice(`Order ${updated.orderNumber} ${status.toLowerCase()}.`)
    } catch (error) {
      void refresh()
      throw error
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
        <div className="brand-row"><div className="brand"><img className="brand-icon" src={brandMark} alt="" width="44" height="44" /><div><strong>MomosDesk</strong><p>House of Flavour · Wakad</p></div></div><div className="session-actions"><span className="service-state"><CircleDot size={13} aria-hidden="true" />{storageError ? 'Storage unavailable' : loaded ? 'Taking Orders' : 'Loading'}</span><button className="sign-out" type="button" onClick={onSignOut}><LogOut size={16} aria-hidden="true" /><span>Sign out</span></button></div></div>
        <nav aria-label="Main navigation">{pages.map(({ name, Icon }) => <button key={name} aria-current={page === name ? 'page' : undefined} onClick={() => { setPage(name); setNotice('') }}><Icon size={20} aria-hidden="true" /><span>{name === 'Order History' ? 'Orders' : name}</span></button>)}</nav>
        </div>
      </header>
      <main>
        {storageError && <div className="banner error" role="alert"><span>Order storage is unavailable. Check browser storage access and try again.</span><button className="secondary" type="button" onClick={() => void refresh()}>Retry</button></div>}
        {!loaded && !storageError && <p className="banner muted" role="status">Loading saved orders…</p>}
        {notice && <p className="banner success" role="status">{notice}</p>}
        <div hidden={page !== 'New Order'}><NewOrder ready={loaded && !storageError} onSave={save} /></div>
        {loaded && page === 'Order History' && <OrderHistory orders={orders} onView={(order) => setSelected({ id: order.id, reprint: true })} />}
        {loaded && page === 'Dashboard' && <Suspense fallback={<p role="status">Loading dashboard…</p>}><Dashboard orders={orders} /></Suspense>}
      </main>
      {active && selected && <OrderDetails key={active.id} order={active} reprint={selected.reprint} onClose={() => setSelected(undefined)} onUpdate={update} />}
    </div>
  )
}
