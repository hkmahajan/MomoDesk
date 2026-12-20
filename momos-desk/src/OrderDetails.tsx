import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, Banknote, CalendarDays, Check, Clock3, Plus, Printer, ShoppingCart, Smartphone, Trash2, Utensils } from 'lucide-react'
import { displayDate, displayNumber } from './menu'
import { itemCount, money } from './orders'
import type { Order } from './orders'

interface Props {
  order: Order
  reprint: boolean
  onClose: () => void
  onUpdate: (id: number, status: 'Completed' | 'Cancelled') => Promise<void>
}

export default function OrderDetails({ order, reprint, onClose, onUpdate }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const pending = useRef(false)
  const [confirm, setConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const count = itemCount(order)
  const number = displayNumber(order.id)
  const PaymentIcon = order.paymentMethod === 'Cash' ? Banknote : Smartphone

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  async function update(status: 'Completed' | 'Cancelled') {
    if (pending.current) return
    pending.current = true
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await onUpdate(order.id, status)
      setConfirm(false)
      setMessage(status === 'Cancelled' ? 'Order cancelled.' : 'Order marked completed.')
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'Could not update the order. Please try again.')
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  return createPortal(
    <dialog className={`order-dialog ${reprint ? 'detail-dialog' : 'success-dialog'}`} ref={dialog} aria-labelledby={reprint ? 'details-title' : 'success-title'} onCancel={(event) => { event.preventDefault(); if (!pending.current) onClose() }}>
      {reprint ? <header className="sheet-header no-print"><button type="button" aria-label="Back to order history" disabled={saving} onClick={onClose}><ArrowLeft size={22} /></button><h2 id="details-title">Order Details</h2></header> :
        <div className="order-success no-print">
          <header className="success-heading"><div className="success-check"><Check size={42} strokeWidth={3.6} aria-hidden="true" /></div><h2 id="success-title">{order.orderStatus === 'Pending' ? 'Order Saved!' : 'Order Placed!'}</h2><p>Order <strong>{number}</strong></p></header>
          <dl className="confirmation-summary">
            <div><dt><ShoppingCart size={19} />{count} {count === 1 ? 'item' : 'items'}</dt><dd>{money(order.total)}</dd></div>
            <div><dt><Utensils size={19} />{order.orderType}</dt></div>
            <div><dt><PaymentIcon size={19} />{order.paymentMethod} recorded</dt></div>
            <div><dt><Clock3 size={19} /><time dateTime={order.createdAt}>{displayDate(order.createdAt)}</time></dt></div>
          </dl>
          <div className="confirmation-actions">
            <button type="button" className="primary" onClick={() => window.print()}><Printer size={20} />Print Receipt</button>
            <button type="button" className="secondary" onClick={onClose}><Plus size={20} />Take Next Order</button>
          </div>
        </div>}
      <article className={`receipt ${reprint ? '' : 'print-only'}`}>
        <header>
          <p className="receipt-brand print-only">MomosDesk · House of Flavour</p>
          <div className="receipt-title-row"><h3>Order {number}</h3><span className={`status ${order.orderStatus.toLowerCase()}`}>{order.orderStatus}</span></div>
          <p className="receipt-meta-line"><CalendarDays size={15} /><time dateTime={order.createdAt}>{displayDate(order.createdAt)}</time></p>
          <p className="receipt-meta-line"><ShoppingCart size={15} />{order.orderType} · {order.paymentMethod} <span className="print-only">recorded</span></p>
          {order.customerName && <p className="receipt-customer">{order.customerName}</p>}
        </header>
        <section className="receipt-list" aria-labelledby="receipt-items-title">
          <h4 id="receipt-items-title">Items ({count})</h4>
          <table className="receipt-items"><thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Unit price</th><th scope="col">Amount</th></tr></thead>
            <tbody>{order.items.map((item) => <tr key={item.productId}><th scope="row">{item.productName}<small>{item.variant}</small></th><td>×{item.quantity}</td><td>{money(item.unitPrice)}</td><td>{money(item.lineTotal)}</td></tr>)}</tbody>
          </table>
        </section>
        <dl className="totals">
          <div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
          <div><dt>Packing Charge</dt><dd>{money(order.packingCharge)}</dd></div>
          <div className="grand-total"><dt>Total Amount</dt><dd>{money(order.total)}</dd></div>
        </dl>
      </article>
      {reprint && <div className="dialog-actions no-print">
        {error && <p role="alert" className="error">{error}</p>}
        {message && <p role="status" className="success">{message}</p>}
        {confirm && order.orderStatus !== 'Cancelled' ? <>
          <p role="alert">Cancel order {number}? It will stay in History and be excluded from sales.</p>
          <div className="actions"><button type="button" className="secondary" disabled={saving} onClick={() => setConfirm(false)}>Keep Order</button><button type="button" className="danger" disabled={saving} onClick={() => void update('Cancelled')}>Yes, Cancel Order</button></div>
        </> : <div className="actions">
          <button type="button" className="secondary" disabled={saving} onClick={() => window.print()}><Printer size={19} />Reprint</button>
          {order.orderStatus === 'Pending' && <button type="button" className="primary" disabled={saving} onClick={() => void update('Completed')}>Mark Completed</button>}
          {order.orderStatus !== 'Cancelled' && <button type="button" className="secondary cancel" disabled={saving} onClick={() => setConfirm(true)}><Trash2 size={18} />Cancel Order</button>}
        </div>}
      </div>}
    </dialog>, document.body,
  )
}
