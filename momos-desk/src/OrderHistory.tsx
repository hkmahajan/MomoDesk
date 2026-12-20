import { useState } from 'react'
import { CalendarDays, ChevronRight, ClipboardList, Search, SlidersHorizontal } from 'lucide-react'
import { displayDate, displayNumber } from './menu'
import { itemCount, money, orderStatuses, orderTypes, paymentMethods } from './orders'
import type { Order } from './orders'
import { localDate } from './sales'

interface Props {
  orders: Order[]
  onView: (order: Order) => void
}

export default function OrderHistory({ orders, onView }: Props) {
  const [search, setSearch] = useState('')
  const [day, setDay] = useState('all')
  const [date, setDate] = useState('')
  const [payment, setPayment] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('newest')
  const [showFilters, setShowFilters] = useState(false)
  const query = search.trim().toLowerCase()
  const filterDate = day === 'today' ? localDate(new Date()) : day === 'custom' ? date : ''

  const visible = orders.filter((order) =>
    (!query || order.orderNumber.toLowerCase().includes(query) || displayNumber(order.id).includes(query) || order.customerName?.toLowerCase().includes(query)) &&
    (!filterDate || localDate(new Date(order.createdAt)) === filterDate) &&
    (!payment || order.paymentMethod === payment) &&
    (!type || order.orderType === type) &&
    (!status || order.orderStatus === status),
  ).sort((a, b) => {
    const chronological = a.createdAt.localeCompare(b.createdAt) || a.id - b.id
    return sort === 'oldest' ? chronological : -chronological
  })

  return (
    <section aria-labelledby="history-title" className="history-screen">
      <header className="page-head"><h1 id="history-title">Order History</h1></header>
      <div className="history">
        <label className="field search"><span className="sr-only">Search orders</span><span className="search-input"><Search size={19} aria-hidden="true" /><input type="search" placeholder="Search by order no. or customer" value={search} onChange={(event) => setSearch(event.target.value)} /></span></label>
        <div className="history-tools">
          <label className="date-filter"><CalendarDays size={16} aria-hidden="true" /><span className="sr-only">Date filter</span><select value={day} onChange={(event) => setDay(event.target.value)}><option value="all">All Dates</option><option value="today">Today</option><option value="custom">Choose Date</option></select></label>
          <label className="status-filter"><span className="sr-only">Status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All Status</option>{orderStatuses.map((entry) => <option key={entry}>{entry}</option>)}</select></label>
          <button className="secondary filter-toggle" type="button" aria-expanded={showFilters} aria-controls="extra-order-filters" aria-label="More filters" onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal size={19} />{(payment || type || sort === 'oldest') && <span className="active-filter" />}</button>
        </div>
        {day === 'custom' && <label className="field history-date">Order date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>}
        <div className="filters more-filters" id="extra-order-filters" hidden={!showFilters}>
          <div className="field"><label htmlFor="history-payment">Payment</label><select id="history-payment" value={payment} onChange={(event) => setPayment(event.target.value)}><option value="">All methods</option>{paymentMethods.map((method) => <option key={method}>{method}</option>)}</select></div>
          <div className="field"><label htmlFor="history-order-type">Order type</label><select id="history-order-type" value={type} onChange={(event) => setType(event.target.value)}><option value="">All types</option>{orderTypes.map((entry) => <option key={entry}>{entry}</option>)}</select></div>
          <div className="field"><label htmlFor="history-sort">Sort</label><select id="history-sort" value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></div>
        </div>
        {visible.length === 0 ? <div className="panel empty"><ClipboardList aria-hidden="true" /><h2>{orders.length ? 'No matching orders' : 'No saved orders yet'}</h2><p>{orders.length ? 'Try another search or filter.' : 'Orders will appear here after you save them.'}</p></div> : (
          <ul className="order-list">
            {visible.map((order) => {
              const count = itemCount(order)
              return <li key={order.id}>
                <button type="button" className="order-row" aria-label={`View order ${displayNumber(order.id)}`} onClick={() => onView(order)}>
                  <div className="order-row-main">
                    <div className="order-row-top"><strong>{displayNumber(order.id)}</strong><span>{count} {count === 1 ? 'item' : 'items'} · {money(order.total)}</span></div>
                    <div className="order-row-meta">{order.customerName && <span>{order.customerName} · </span>}<time dateTime={order.createdAt}>{displayDate(order.createdAt)}</time> · {order.orderType} · {order.paymentMethod}</div>
                  </div>
                  <span className={`status ${order.orderStatus.toLowerCase()}`}>{order.orderStatus}</span>
                  <ChevronRight className="order-chevron" size={20} aria-hidden="true" />
                </button>
              </li>
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
