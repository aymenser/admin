export type OrderStatus = 'pending' | 'confirmed' | 'paid' | 'shipped' | 'delivered' | 'cancelled'

export interface Wilaya {
  id: number
  name: string
}

export interface Baladiya {
  id: number
  name: string
  wilaya?: Wilaya
}

export interface Address {
  id: string
  street: string
  wilaya?: Wilaya
  baladiya?: Baladiya
}

export interface Category {
  id: string
  name: string
  createdAt?: string
}

export interface Profile {
  id: string
  fullName: string
  email: string
  phoneNumber?: string | null
  role: string
  address?: Address | null
  createdAt?: string
}

export interface Product {
  id: string
  category?: Category | null
  name: string
  description?: string | null
  price: number
  isActive: boolean
  createdAt?: string
  images?: ProductImage[]
  variants?: ProductVariant[]
}

export interface ProductImage {
  id: string
  product?: Product | { id: string }
  imageUrl: string
}

export interface ProductVariant {
  id: string
  product?: Product | { id: string }
  size?: string | null
  color?: string | null
  stockQuantity: number
}

export interface PromoCode {
  id: string
  code: string
  discountPercent: number
  active: boolean
  expiryDate?: string | null
}

export interface OrderItem {
  id: string
  productVariant?: ProductVariant | null
  quantity: number
  priceAtPurchase: number
}

export interface Order {
  id: string
  user?: Profile | null
  shippingAddress?: Address | null
  promoCode?: PromoCode | null
  totalPrice: number
  status: OrderStatus | string
  trackingNumber?: string | null
  shippingFee?: number | null
  orderItems?: OrderItem[]
  createdAt?: string
}

export interface ProductReview {
  id: string
  product?: Product | null
  profile?: Profile | null
  rating: number
  comment?: string | null
  createdAt?: string
}

export interface ProductFormImage {
  id?: string
  imageUrl: string
}

export interface ProductFormVariant {
  id?: string
  size: string
  color: string
  stockQuantity: string
}
