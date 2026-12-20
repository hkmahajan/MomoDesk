export const orderTypes = ['Dine-in', 'Parcel'] as const
export const paymentMethods = ['Cash', 'UPI'] as const
export const orderStatuses = ['Pending', 'Completed', 'Cancelled'] as const

export type OrderType = (typeof orderTypes)[number]
export type PaymentMethod = (typeof paymentMethods)[number]
export type OrderStatus = (typeof orderStatuses)[number]

export interface OrderItem {
  productId: string
  productName: string
  variant: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export interface Order {
  id: number
  orderNumber: string
  customerName?: string
  items: OrderItem[]
  subtotal: number
  packingCharge: number
  total: number
  orderType: OrderType
  paymentMethod: PaymentMethod
  paymentStatus: 'Recorded'
  orderStatus: OrderStatus
  createdAt: string
  updatedAt: string
}

export type NewOrder = Pick<Order, 'customerName' | 'orderType' | 'paymentMethod'> & {
  packingCharge: number
  items: OrderItem[]
  orderStatus: 'Pending' | 'Completed'
}

// Amounts are stored in integer paise.
export const sum = (items: OrderItem[]) => items.reduce((total, item) => total + item.lineTotal, 0)
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 })
export const money = (paise: number) => inr.format(paise / 100)
export const itemCount = (order: Order) => order.items.reduce((total, item) => total + item.quantity, 0)
export const orderDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
