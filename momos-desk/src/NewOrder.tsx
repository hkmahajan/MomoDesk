import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRight, Banknote, Check, Minus, Plus, RotateCcw, ShoppingBag, ShoppingCart, Smartphone, Trash2, UserRound, Utensils } from 'lucide-react'
import { categories, defaultPacking, menu, productPhoto } from './menu'
import type { MenuProduct } from './menu'
import { money, orderTypes, paymentMethods, sum } from './orders'
import type { NewOrder as Draft, Order, OrderItem, OrderType, PaymentMethod } from './orders'

interface Props {
  ready: boolean
  onSave: (draft: Draft) => Promise<Order>
}

export default function NewOrder({ ready, onSave }: Props) {
  const [items, setItems] = useState<OrderItem[]>([])
  const [category, setCategory] = useState<(typeof categories)[number]>('All')
  const [cartOpen, setCartOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [orderType, setOrderType] = useState<OrderType>('Dine-in')
  const [packingInput, setPackingInput] = useState(defaultPacking)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const inFlight = useRef(false)
  const checkout = useRef<HTMLFormElement>(null)
  const cart = useRef<HTMLDialogElement>(null)
  const subtotal = sum(items)
  const quantity = items.reduce((total, item) => total + item.quantity, 0)
  const packingCharge = orderType === 'Parcel' ? Math.round(Number(packingInput) * 100) : 0
  const visibleMenu = menu.filter((product) => category === 'All' || product.category === category)

  useEffect(() => {
    const dialog = cart.current
    if (!cartOpen || !dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [cartOpen])

  function changeQuantity(product: MenuProduct, change: number) {
    setItems((current) => {
      const item = current.find((line) => line.productId === product.id)
      const quantity = (item?.quantity ?? 0) + change
      if (quantity <= 0) return current.filter((line) => line.productId !== product.id)
      const line = { productId: product.id, productName: product.name, variant: product.variant,
        quantity, unitPrice: product.price, lineTotal: quantity * product.price }
      return item ? current.map((entry) => entry.productId === product.id ? line : entry) : [...current, line]
    })
  }

  function reset() {
    setItems([])
    setCustomerName('')
    setPackingInput(defaultPacking)
    setOrderType('Dine-in')
    setPaymentMethod('Cash')
    setError('')
  }

  async function save(orderStatus: Draft['orderStatus']) {
    if (!ready || !items.length || inFlight.current || !checkout.current?.reportValidity()) return
    inFlight.current = true
    setSaving(true)
    setError('')
    try {
      await onSave({ items, customerName: customerName.trim() || undefined, orderType, paymentMethod, orderStatus, packingCharge })
      setCartOpen(false)
      reset()
      setCategory('All')
    } catch {
      setError('Could not save the order. Your cart is still here. Please try again.')
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }

  return (
    <section className="new-order" aria-labelledby="new-order-title">
      <header className="page-head menu-head">
        <h1 id="new-order-title">New Order</h1>
        <button className="reset-button" type="button" disabled={!items.length && !customerName && orderType === 'Dine-in' && paymentMethod === 'Cash'} onClick={reset}><RotateCcw size={18} />Reset</button>
      </header>
      <label className="customer-field"><UserRound size={21} aria-hidden="true" /><span className="sr-only">Customer name (optional)</span>
        <input maxLength={100} value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Customer name (optional)" />
      </label>
      <div className="categories" aria-label="Menu category">
        {categories.map((entry) => <button key={entry} type="button" aria-pressed={category === entry} onClick={() => setCategory(entry)}>{entry}</button>)}
      </div>
      <div className="product-grid" aria-label="Menu items">
        {visibleMenu.map((product) => {
          const count = items.find((item) => item.productId === product.id)?.quantity ?? 0
          const description = [product.variant, product.size].filter(Boolean).join(' · ')
          return (
            <article className={`panel product ${product.category === 'Extras' ? 'extra-product' : ''}`} key={product.id}>
              <div className={`product-photo photo-${product.photo}`} aria-hidden="true">{count > 0 && <span className="product-count">{count}</span>}</div>
              <div className="product-label"><h2>{product.name}</h2><p>{description}</p></div>
              <div className="product-bottom">
                <strong>{money(product.price)}</strong>
                <button className="add-product" type="button" aria-label={`Add ${product.variant} ${product.name}`} onClick={() => changeQuantity(product, 1)}><Plus size={21} strokeWidth={3} /></button>
              </div>
            </article>
          )
        })}
      </div>
      <div className="cart-dock"><div className="cart-strip">
        <span className="cart-icon"><ShoppingCart size={27} aria-hidden="true" />{quantity > 0 && <span aria-hidden="true">{quantity}</span>}</span>
        <div className="cart-summary" aria-live="polite"><span>{quantity} {quantity === 1 ? 'item' : 'items'}</span><strong>{money(subtotal + packingCharge)}</strong></div>
        <button className="view-cart" type="button" disabled={!quantity} onClick={() => setCartOpen(true)}>View Cart <ArrowRight size={19} /></button>
      </div></div>

      {cartOpen && createPortal(
        <dialog className="order-dialog cart-dialog" ref={cart} aria-labelledby="cart-title" onCancel={(event) => { event.preventDefault(); if (!inFlight.current) setCartOpen(false) }}>
          <header className="sheet-header"><button type="button" aria-label="Back to menu" disabled={saving} onClick={() => setCartOpen(false)}><ArrowLeft size={22} /></button><h2 id="cart-title">Your Order</h2></header>
          <form className="checkout" ref={checkout} onSubmit={(event) => { event.preventDefault(); void save('Completed') }}>
            <div className="cart-lines">
              {items.length === 0 ? <p className="empty-cart">Your cart is empty.</p> : items.map((item) => {
                const product = menu.find((product) => product.id === item.productId)!
                return <div className="cart-line" key={item.productId}>
                  <span className={`product-photo photo-${productPhoto(item.productId)}`} aria-hidden="true" />
                  <div className="cart-item-info"><strong>{item.productName}{product.category !== 'Extras' && ` – ${item.variant}`}</strong><small>{money(item.unitPrice)} × {item.quantity}</small></div>
                  <div className="cart-line-quantity"><button type="button" aria-label={`Remove one ${item.variant} ${item.productName}`} disabled={saving} onClick={() => changeQuantity(product, -1)}><Minus size={15} /></button><span>{item.quantity}</span><button type="button" aria-label={`Add one ${item.variant} ${item.productName}`} disabled={saving} onClick={() => changeQuantity(product, 1)}><Plus size={15} /></button></div>
                  <strong className="cart-line-total">{money(item.lineTotal)}</strong>
                  <button type="button" className="remove-line" aria-label={`Remove all ${item.variant} ${item.productName}`} disabled={saving} onClick={() => changeQuantity(product, -item.quantity)}><Trash2 size={16} /></button>
                </div>
              })}
            </div>
            <fieldset disabled={saving}>
              <legend>Order Type</legend>
              <div className="segments">
                {orderTypes.map((type) => <label key={type}><input type="radio" name="order-type" checked={type === orderType} onChange={() => setOrderType(type)} />{type === 'Parcel' ? <ShoppingBag size={18} /> : <Utensils size={18} />}{type}{type === 'Parcel' && !Number.isNaN(Number(packingInput)) && Number(packingInput) > 0 && <span className="parcel-price">+ {money(Math.round(Number(packingInput) * 100))}</span>}</label>)}
              </div>
            </fieldset>
            {orderType === 'Parcel' && <label className="field">Packing charge (₹)<input type="number" min="0" step="0.01" inputMode="decimal" placeholder="0" disabled={saving} value={packingInput} onChange={(event) => setPackingInput(event.target.value)} /></label>}
            <fieldset disabled={saving}>
              <legend>Payment Method</legend>
              <div className="segments">
                {paymentMethods.map((method) => <label key={method}><input type="radio" name="payment" checked={method === paymentMethod} onChange={() => setPaymentMethod(method)} />{method === 'Cash' ? <Banknote size={19} /> : <Smartphone size={18} />}{method}</label>)}
              </div>
            </fieldset>
            {paymentMethod === 'UPI' && <p className="muted payment-note">Confirm payment in your UPI app before recording it here.</p>}
            <dl className="totals">
              <div><dt>Subtotal ({quantity} {quantity === 1 ? 'item' : 'items'})</dt><dd>{money(subtotal)}</dd></div>
              <div><dt>Packing Charge</dt><dd>{money(packingCharge)}</dd></div>
              <div className="grand-total"><dt>Total Amount</dt><dd>{money(subtotal + packingCharge)}</dd></div>
            </dl>
            {error && <p className="error" role="alert">{error}</p>}
            <button type="submit" className="primary" disabled={!ready || !items.length || saving}>{saving ? 'Saving…' : 'Place Order'} <Check size={20} /></button>
            <button type="button" className="pending-button" disabled={!ready || !items.length || saving} onClick={() => void save('Pending')}>Save as pending</button>
          </form>
        </dialog>, document.body,
      )}
    </section>
  )
}
