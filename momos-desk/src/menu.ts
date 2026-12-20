import { orderDate } from './orders'

export const menu = [
  { id: 'veg-steamed', name: 'Veg Momos', category: 'Veg Momos', variant: 'Steamed', size: '6 pcs', price: 7000, photo: 'steam' },
  { id: 'veg-kurkure', name: 'Veg Momos', category: 'Veg Momos', variant: 'Kurkure', size: '6 pcs', price: 9000, photo: 'kurkure' },
  { id: 'veg-peri', name: 'Veg Momos', category: 'Veg Momos', variant: 'Peri-Peri', size: '6 pcs', price: 10000, photo: 'peri' },
  { id: 'corn-steamed', name: 'Cheese Corn', category: 'Cheese Corn', variant: 'Steamed', size: '6 pcs', price: 12000, photo: 'steam' },
  { id: 'corn-kurkure', name: 'Cheese Corn', category: 'Cheese Corn', variant: 'Kurkure', size: '6 pcs', price: 14000, photo: 'kurkure' },
  { id: 'corn-peri', name: 'Cheese Corn', category: 'Cheese Corn', variant: 'Peri-Peri', size: '6 pcs', price: 15000, photo: 'peri' },
  { id: 'paneer-steamed', name: 'Paneer Momos', category: 'Paneer', variant: 'Steamed', size: '6 pcs', price: 11000, photo: 'steam' },
  { id: 'paneer-kurkure', name: 'Paneer Momos', category: 'Paneer', variant: 'Kurkure', size: '6 pcs', price: 13000, photo: 'kurkure' },
  { id: 'paneer-peri', name: 'Paneer Momos', category: 'Paneer', variant: 'Peri-Peri', size: '6 pcs', price: 14000, photo: 'peri' },
  { id: 'chilli-charm', name: 'Chilli Charm', category: 'Extras', variant: '250 ml Bottle', size: '', price: 17000, photo: 'chilli' },
] as const

export type MenuProduct = (typeof menu)[number]
export const categories = ['All', 'Veg Momos', 'Cheese Corn', 'Paneer', 'Extras'] as const

export const productPhoto = (id: string) => menu.find((product) => product.id === id)?.photo
export const displayNumber = (id: number) => `#${String(id).padStart(4, '0')}`
export const displayDate = (createdAt: string) => orderDate.format(new Date(createdAt))
export const defaultPacking = '10'
