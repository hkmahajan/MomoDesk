import { transact } from './database'
import { sum } from './orders'
import type { NewOrder, Order } from './orders'

export const orderRepository = {
  list: () => transact<Order[]>('orders', 'readonly', (store, result) => {
    const request = store.getAll()
    request.onsuccess = () => result(request.result)
  }),

  create: (draft: NewOrder) => transact<Order>('orders', 'readwrite', (store, result) => {
    const createdAt = new Date().toISOString()
    const subtotal = sum(draft.items)
    const packingCharge = draft.orderType === 'Parcel' ? draft.packingCharge : 0
    if (packingCharge < 0 || !Number.isSafeInteger(subtotal + packingCharge)) {
      throw new Error('Invalid order total.')
    }
    const data = {
      ...draft, subtotal, packingCharge, total: subtotal + packingCharge,
      paymentStatus: 'Recorded' as const, createdAt, updatedAt: createdAt,
    }
    // Allocate the sequence and store the final record in one atomic transaction.
    const request = store.add(data)
    request.onsuccess = () => {
      const id = Number(request.result)
      const order: Order = { ...data, id, orderNumber: `MD-${String(id).padStart(5, '0')}` }
      store.put(order)
      result(order)
    }
  }),

  updateStatus: (id: number, status: 'Completed' | 'Cancelled') =>
    transact<Order>('orders', 'readwrite', (store, result, fail) => {
      const request = store.get(id)
      request.onsuccess = () => {
        const order: Order | undefined = request.result
        if (!order || order.orderStatus === 'Cancelled' || (status === 'Completed' && order.orderStatus !== 'Pending')) {
          fail(new Error('This order can no longer be updated. Refresh the order and try again.'))
          return
        }
        const updated = { ...order, orderStatus: status, updatedAt: new Date().toISOString() }
        store.put(updated)
        result(updated)
      }
    }),
}
