import { itemCount, orderTypes, paymentMethods } from './orders'
import type { Order } from './orders'

export const periods = ['Today', 'Yesterday', 'Last 7 days', 'Last 30 days', 'Custom range'] as const
export type Period = (typeof periods)[number]

export function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function dateRange(period: Period, from: string, to: string, now = new Date()) {
  if (period === 'Custom range') return { from, to }
  const offset = { Today: 0, Yesterday: 1, 'Last 7 days': 6, 'Last 30 days': 29 }[period]
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset)
  return { from: localDate(start), to: localDate(period === 'Yesterday' ? start : now) }
}

export function dayIndex(date: string) {
  return Date.parse(`${date}T00:00:00Z`) / 86_400_000
}

export function validDateRange(from: string, to: string) {
  return /^\d{4}-\d\d-\d\d$/.test(from) && /^\d{4}-\d\d-\d\d$/.test(to) &&
    Number.isFinite(dayIndex(from)) && Number.isFinite(dayIndex(to)) && from <= to
}

export function salesReport(orders: Order[], from: string, to: string) {
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ label: `${String(hour).padStart(2, '0')}:00`, revenue: 0 }))
  const daily = new Map<number, number>()
  const products = new Map<string, { id: string; name: string; variant: string; quantity: number; revenue: number }>()
  const collections = { Cash: 0, UPI: 0 }
  const counts = { 'Dine-in': 0, Parcel: 0 }
  let orderCount = 0
  let completedCount = 0
  let revenue = 0
  let items = 0

  const firstDay = dayIndex(from)
  const lastDay = dayIndex(to)
  if (validDateRange(from, to)) {
    for (const order of orders) {
      const created = new Date(order.createdAt)
      const day = localDate(created)
      if (day < from || day > to) continue
      orderCount++
      if (order.orderStatus !== 'Completed') continue
      completedCount++
      revenue += order.total
      items += itemCount(order)
      collections[order.paymentMethod] += order.total
      counts[order.orderType]++
      hourly[created.getHours()].revenue += order.total
      const index = dayIndex(day)
      daily.set(index, (daily.get(index) ?? 0) + order.total)
      for (const item of order.items) {
        const key = JSON.stringify([item.productId, item.productName, item.variant])
        const product = products.get(key) ?? { id: item.productId, name: item.productName, variant: item.variant, quantity: 0, revenue: 0 }
        product.quantity += item.quantity
        product.revenue += item.lineTotal
        products.set(key, product)
      }
    }
  }

  if (completedCount) {
    if (lastDay - firstDay <= 366) {
      for (let day = firstDay; day <= lastDay; day++) {
        if (!daily.has(day)) daily.set(day, 0)
      }
    } else {
      // Preserve the flat zero-sales stretches without rendering every date.
      const salesDays = [...daily.keys(), firstDay - 1, lastDay + 1]
      for (const day of salesDays) {
        for (const adjacent of [day - 1, day + 1]) {
          if (adjacent >= firstDay && adjacent <= lastDay && !daily.has(adjacent)) daily.set(adjacent, 0)
        }
      }
    }
  }

  return {
    orderCount, completedCount, revenue, items, hourly,
    average: completedCount ? Math.round(revenue / completedCount) : 0,
    daily: Array.from(daily, ([day, revenue]) => ({ day, revenue })).sort((a, b) => a.day - b.day),
    products: Array.from(products.values()).sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue),
    distribution: orderTypes.map((name) => ({ name, value: counts[name] })),
    collections: paymentMethods.map((method) => ({ method, amount: collections[method] })),
  }
}
