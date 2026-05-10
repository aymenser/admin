export function formatMoney(value: number | null | undefined, suffix = 'DA') {
  const amount = Number.isFinite(Number(value)) ? Number(value) : 0
  return `${amount.toLocaleString('fr-DZ')} ${suffix}`
}

export function formatDate(value?: string | null, locale = 'fr-FR') {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(locale)
}

export function formatDateTime(value?: string | null, locale = 'fr-FR') {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(locale)
}

export function normalizeText(value?: string | null) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function getOrderAddress(address?: { street?: string; baladiya?: { name?: string }; wilaya?: { name?: string } } | null) {
  if (!address) return '—'
  return [address.street, address.baladiya?.name, address.wilaya?.name].filter(Boolean).join(', ') || '—'
}

export function getStock(product?: { variants?: { stockQuantity?: number }[] }) {
  return (product?.variants || []).reduce((sum, variant) => sum + Number(variant.stockQuantity || 0), 0)
}
