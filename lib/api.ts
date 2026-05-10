import { supabase } from './supabase'
import type {
  Category,
  Order,
  OrderItem,
  Product,
  ProductImage,
  ProductReview,
  ProductVariant,
  Profile,
  PromoCode,
} from './types'

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8080/api'
const CLOUDINARY_CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || ''
const CLOUDINARY_UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || ''
const GET_CACHE_TTL_MS = 20000

type ApiOptions = RequestInit & { parseJson?: boolean; skipCache?: boolean }

const getCache = new Map<string, { expiresAt: number; value: unknown }>()
const inFlightGets = new Map<string, Promise<unknown>>()

export function clearAdminApiCache() {
  getCache.clear()
  inFlightGets.clear()
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`
  const method = String(options.method || 'GET').toUpperCase()
  const canUseCache = method === 'GET' && !options.skipCache
  const cacheKey = `${method}:${url}`

  if (canUseCache) {
    const cached = getCache.get(cacheKey)
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as T
    }

    const activeRequest = inFlightGets.get(cacheKey)
    if (activeRequest) {
      return activeRequest as Promise<T>
    }
  }

  const request = (async () => {
    const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } as any }))
    const token = data.session?.access_token

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'ngrok-skip-browser-warning': '69420',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    }

    const response = await fetch(url, { ...options, method, headers })
    const text = await response.text()

    if (!response.ok) {
      throw new Error(text || `Request failed with status ${response.status}`)
    }

    if (method !== 'GET') {
      clearAdminApiCache()
    }

    if (response.status === 204 || !text || options.parseJson === false) {
      return undefined as T
    }

    const parsed = JSON.parse(text) as T

    if (canUseCache) {
      getCache.set(cacheKey, { expiresAt: Date.now() + GET_CACHE_TTL_MS, value: parsed })
    }

    return parsed
  })()

  if (canUseCache) {
    inFlightGets.set(cacheKey, request)
    request.finally(() => inFlightGets.delete(cacheKey))
  }

  return request
}

async function apiFetchWithFallback<T>(primary: () => Promise<T>, fallback: () => Promise<T>) {
  try {
    return await primary()
  } catch {
    return fallback()
  }
}

export async function uploadImageFile(file: File): Promise<string> {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error('Cloudinary is not configured. Add NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET to .env.local.')
  }

  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET)
  formData.append('folder', 'moodly/products')

  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: formData,
  })

  const payload = await response.json().catch(() => null)

  if (!response.ok || !payload?.secure_url) {
    throw new Error(payload?.error?.message || 'Image upload failed.')
  }

  return payload.secure_url as string
}

export const adminApi = {
  // Auth/profile
  fetchProfileByEmail(email: string) {
    return apiFetch<Profile>(`/profiles/email/${encodeURIComponent(email)}`)
  },

  // Dashboard/profile
  fetchProfiles() {
    return apiFetch<Profile[]>('/profiles')
  },
  updateProfile(id: string, profile: Partial<Profile>) {
    return apiFetch<Profile>(`/profiles/${id}`, { method: 'PUT', body: JSON.stringify(profile) })
  },

  // Categories
  fetchCategories() {
    return apiFetch<Category[]>('/categories')
  },
  createCategory(name: string) {
    return apiFetch<Category>('/categories', { method: 'POST', body: JSON.stringify({ name }) })
  },
  updateCategory(id: string, name: string) {
    return apiFetch<Category>(`/categories/${id}`, { method: 'PUT', body: JSON.stringify({ name }) })
  },
  deleteCategory(id: string) {
    return apiFetch<void>(`/categories/${id}`, { method: 'DELETE' })
  },

  // Products
  fetchProducts() {
    return apiFetch<Product[]>('/products')
  },
  createProduct(payload: { name: string; description: string; price: number; isActive: boolean; category: { id: string } }) {
    return apiFetch<Product>('/products', { method: 'POST', body: JSON.stringify(payload) })
  },
  updateProduct(id: string, payload: { name: string; description: string; price: number; isActive: boolean; category: { id: string } }) {
    return apiFetch<Product>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
  },
  deleteProduct(id: string) {
    return apiFetch<void>(`/products/${id}`, { method: 'DELETE' })
  },
  fetchProductImages(productId: string) {
    return apiFetch<ProductImage[]>(`/product-images/product/${productId}`)
  },
  fetchAllProductImages() {
    return apiFetch<ProductImage[]>('/product-images')
  },
  createProductImage(productId: string, imageUrl: string) {
    return apiFetch<ProductImage>('/product-images', {
      method: 'POST',
      body: JSON.stringify({ product: { id: productId }, imageUrl }),
    })
  },
  updateProductImage(id: string, productId: string, imageUrl: string) {
    return apiFetch<ProductImage>(`/product-images/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ id, product: { id: productId }, imageUrl }),
    })
  },
  deleteProductImage(id: string) {
    return apiFetch<void>(`/product-images/${id}`, { method: 'DELETE' })
  },
  fetchProductVariants(productId: string) {
    return apiFetch<ProductVariant[]>(`/product-variants/product/${productId}`)
  },
  fetchAllVariants() {
    return apiFetch<ProductVariant[]>('/product-variants')
  },
  createProductVariant(productId: string, size: string, color: string, stockQuantity: number) {
    return apiFetch<ProductVariant>('/product-variants', {
      method: 'POST',
      body: JSON.stringify({ product: { id: productId }, size, color, stockQuantity }),
    })
  },
  updateProductVariant(id: string, productId: string, size: string, color: string, stockQuantity: number) {
    return apiFetch<ProductVariant>(`/product-variants/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ id, product: { id: productId }, size, color, stockQuantity }),
    })
  },
  deleteProductVariant(id: string) {
    return apiFetch<void>(`/product-variants/${id}`, { method: 'DELETE' })
  },

  // Orders
  fetchOrders(status?: string) {
    const suffix = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : ''
    return apiFetch<Order[]>(`/orders${suffix}`)
  },
  fetchUserOrders(userId: string) {
    return apiFetch<Order[]>(`/orders/user/${userId}`)
  },
  updateOrderStatus(orderId: string, status: string) {
    return apiFetch<Order>(`/orders/${orderId}/status?status=${encodeURIComponent(status)}`, { method: 'PUT' })
  },
  updateOrder(orderId: string, payload: Partial<Order>) {
    return apiFetch<Order>(`/orders/${orderId}`, { method: 'PUT', body: JSON.stringify(payload) })
  },
  updateOrderAdmin(orderId: string, payload: Partial<Order> & { status: string }) {
    return apiFetchWithFallback(
      () => apiFetch<Order>(`/orders/${orderId}/admin-update`, { method: 'PUT', body: JSON.stringify(payload) }),
      async () => {
        await adminApi.updateOrderStatus(orderId, payload.status)
        return adminApi.updateOrder(orderId, payload)
      },
    )
  },
  fetchOrderItems(orderId: string) {
    return apiFetch<OrderItem[]>(`/order-items/order/${orderId}`)
  },

  // Promo codes
  fetchPromoCodes() {
    return apiFetch<PromoCode[]>('/promo-codes')
  },
  createPromoCode(payload: { code: string; discountPercent: number; active: boolean; expiryDate?: string | null }) {
    return apiFetch<PromoCode>('/promo-codes', { method: 'POST', body: JSON.stringify(payload) })
  },
  updatePromoCode(id: string, payload: { code: string; discountPercent: number; active: boolean; expiryDate?: string | null }) {
    return apiFetch<PromoCode>(`/promo-codes/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
  },
  deletePromoCode(id: string) {
    return apiFetch<void>(`/promo-codes/${id}`, { method: 'DELETE' })
  },

  // Reviews
  fetchReviews() {
    return apiFetch<ProductReview[]>('/reviews')
  },
  createReview(payload: { productId: string; profileId: string; rating: number; comment: string }) {
    return apiFetch<ProductReview>('/reviews', { method: 'POST', body: JSON.stringify(payload) })
  },
  updateReview(id: string, payload: { productId?: string; profileId?: string; rating: number; comment: string }) {
    return apiFetch<ProductReview>(`/reviews/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
  },
  deleteReview(id: string) {
    return apiFetch<void>(`/reviews/${id}`, { method: 'DELETE' })
  },
}

function getProductId(row: { product?: Product | { id: string } | null }) {
  return row.product?.id
}

function groupByProductId<T extends { product?: Product | { id: string } | null }>(rows: T[]) {
  return rows.reduce<Record<string, T[]>>((groups, row) => {
    const productId = getProductId(row)
    if (!productId) return groups
    if (!groups[productId]) groups[productId] = []
    groups[productId].push(row)
    return groups
  }, {})
}

export async function fetchProductsWithRelations(): Promise<Product[]> {
  const products = await adminApi.fetchProducts()

  try {
    const [images, variants] = await Promise.all([
      adminApi.fetchAllProductImages().catch(() => []),
      adminApi.fetchAllVariants().catch(() => []),
    ])

    const imagesByProduct = groupByProductId(images)
    const variantsByProduct = groupByProductId(variants)

    return products.map((product) => ({
      ...product,
      images: imagesByProduct[product.id] || [],
      variants: variantsByProduct[product.id] || [],
    }))
  } catch {
    return Promise.all(products.map(async (product) => {
      const [images, variants] = await Promise.all([
        adminApi.fetchProductImages(product.id).catch(() => []),
        adminApi.fetchProductVariants(product.id).catch(() => []),
      ])
      return { ...product, images, variants }
    }))
  }
}
