import { useEffect, useState } from 'react'
import { Banknote, BarChart3, CalendarDays, Crown, IndianRupee, ShoppingCart, Smartphone, TrendingUp, Utensils } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { dateRange, dayIndex, periods, salesReport, validDateRange } from './sales'
import type { Period } from './sales'
import { money } from './orders'
import { productPhoto } from './menu'
import type { Order } from './orders'

const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const chartDate = (day: number) => shortDate.format(new Date(day * 86_400_000))

export default function Dashboard({ orders }: { orders: Order[] }) {
  const [period, setPeriod] = useState<Period>('Today')
  const [now, setNow] = useState(() => new Date())
  const [from, setFrom] = useState(() => dateRange('Last 7 days', '', '').from)
  const [to, setTo] = useState(() => dateRange('Today', '', '').to)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const range = dateRange(period, from, to, now)
  const validRange = validDateRange(range.from, range.to)
  const report = salesReport(orders, range.from, range.to)
  const stats = [
    { label: 'Total Orders', value: report.orderCount, Icon: ShoppingCart, tone: 'mint' },
    { label: 'Total Revenue', value: money(report.revenue), Icon: IndianRupee, tone: 'green' },
    { label: 'Items Sold', value: report.items, Icon: Utensils, tone: 'yellow' },
    { label: 'Avg. Order Value', value: money(report.average), Icon: TrendingUp, tone: 'purple' },
  ]
  const firstDay = dayIndex(range.from)
  const lastDay = dayIndex(range.to)
  const tickStep = Math.max(1, Math.ceil((lastDay - firstDay) / 5))
  const dailyTicks = validRange ? Array.from({ length: Math.floor((lastDay - firstDay) / tickStep) + 1 }, (_, index) => firstDay + index * tickStep) : []
  const variants = new Map<string, number>()
  for (const product of report.products) {
    variants.set(product.variant, (variants.get(product.variant) ?? 0) + product.quantity)
  }
  const rankedVariants = Array.from(variants).sort((a, b) => b[1] - a[1])
  const axis = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { notation: 'compact' })}`
  const tooltip = (value: unknown) => [money(Number(value)), 'Revenue']

  const percentage = (value: number, total: number) => total ? Math.round(value / total * 100) : 0
  const dineShare = percentage(report.distribution[0].value, report.completedCount)

  return (
    <section aria-labelledby="dashboard-title" className="dashboard">
      <header className="page-head dashboard-head"><h1 id="dashboard-title">Dashboard</h1>
        <div className="field period"><CalendarDays size={17} aria-hidden="true" /><label className="sr-only" htmlFor="sales-period">Sales period</label><select id="sales-period" value={period} onChange={(event) => setPeriod(event.target.value as Period)}>{periods.map((option) => <option key={option}>{option}</option>)}</select></div>
      </header>
      {period === 'Custom range' && <div className="panel custom-dates">
        <label className="field">From<input type="date" max={to || undefined} value={from} onChange={(event) => setFrom(event.target.value)} /></label>
        <label className="field">To<input type="date" min={from || undefined} value={to} onChange={(event) => setTo(event.target.value)} /></label>
      </div>}
      {!validRange ? <p className="error" role="alert">Choose a start and end date in chronological order.</p> : <>
        <div className="stats-grid">{stats.map(({ label, value, Icon, tone }) => <article className={`stat stat-${tone}`} key={label}><div className="stat-icon"><Icon size={23} aria-hidden="true" /></div><div><strong>{value}</strong><h2>{label}</h2></div></article>)}</div>
        {report.completedCount === 0 ? <div className="panel empty dashboard-empty"><BarChart3 aria-hidden="true" /><h2>No completed sales in this period</h2><p>Complete an order or select another date range.</p></div> :
          <div className="analytics-grid">
            <section className="panel analytics sales-overview"><div className="row"><h2>Sales Overview</h2><strong>{money(report.revenue)}</strong></div><p>Completed revenue by hour</p>
              <ResponsiveContainer width="100%" height={236}>
                <BarChart data={report.hourly} accessibilityLayer>
                  <CartesianGrid vertical={false} stroke="#e2ebe4" /><XAxis dataKey="label" interval={3} tick={{ fontSize: 11 }} /><YAxis width={55} tickFormatter={axis} tick={{ fontSize: 11 }} /><Tooltip formatter={tooltip} /><Bar isAnimationActive={false} dataKey="revenue" fill="#258453" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </section>
            <section className="panel analytics order-distribution"><h2>Order Type</h2>
              <div className="distribution-row">
                <div className="order-ring" style={{ background: `conic-gradient(#128358 0 ${dineShare}%, #ffda8b ${dineShare}% 100%)` }} aria-hidden="true"><div><strong>{report.completedCount}</strong><span>Orders</span></div></div>
                <ul>{report.distribution.map(({ name, value }) => <li key={name}><span><i aria-hidden="true" />{name}</span><strong>{percentage(value, report.completedCount)}%</strong></li>)}</ul>
              </div>
            </section>
            <section className="panel analytics payment-summary"><h2>Payment Collection</h2>
              <ul>{report.collections.map(({ method, amount }) => {
                const Icon = method === 'Cash' ? Banknote : Smartphone
                return <li key={method}><span><Icon size={21} aria-hidden="true" />{method}</span><strong>{money(amount)} <small>({percentage(amount, report.revenue)}%)</small></strong></li>
              })}</ul>
            </section>
            <section className="panel analytics top-items"><h2><Crown size={20} aria-hidden="true" />Top Selling Items</h2>
              <ul>{report.products.slice(0, 3).map((product) => {
                const photo = productPhoto(product.id)
                return <li key={JSON.stringify([product.id, product.name, product.variant])}><span>{photo && <span className={`product-photo photo-${photo}`} aria-hidden="true" />}{product.name} · {product.variant}</span><strong>{product.quantity}</strong></li>
              })}</ul>
            </section>
            <section className="panel analytics"><h2>Daily Revenue Trend</h2><p>Completed sales by date</p>
              <ResponsiveContainer width="100%" height={236}>
                <LineChart data={report.daily} accessibilityLayer>
                  <CartesianGrid vertical={false} stroke="#e2ebe4" /><XAxis dataKey="day" type="number" domain={[firstDay, lastDay]} ticks={dailyTicks} tickFormatter={chartDate} minTickGap={18} tick={{ fontSize: 11 }} /><YAxis width={55} tickFormatter={axis} tick={{ fontSize: 11 }} /><Tooltip formatter={tooltip} labelFormatter={(day) => chartDate(Number(day))} /><Line isAnimationActive={false} type="linear" dataKey="revenue" stroke="#258453" strokeWidth={3} dot={lastDay - firstDay <= 6} />
                </LineChart>
              </ResponsiveContainer>
            </section>
            <section className="panel analytics"><h2>Most popular variants</h2><p>Ranked by items sold</p>
              <ul className="bar-list">{rankedVariants.map(([variant, quantity]) => <li key={variant}><div className="row"><span>{variant}</span><strong>{quantity}</strong></div><progress aria-label={variant} value={quantity} max={report.items} /></li>)}</ul>
            </section>
            <section className="panel analytics breakdown"><h2>Product-wise sales</h2>
              <div className="table-wrap"><table><thead><tr><th scope="col">Product</th><th scope="col">Variant</th><th scope="col">Quantity</th><th scope="col">Item revenue</th></tr></thead>
                <tbody>{report.products.map((product, index) => <tr key={index}><th scope="row">{product.name}</th><td>{product.variant}</td><td>{product.quantity}</td><td>{money(product.revenue)}</td></tr>)}</tbody>
              </table></div>
            </section>
          </div>}
      </>}
    </section>
  )
}
