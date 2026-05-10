'use client'

import { adminApi, fetchProductsWithRelations, uploadImageFile } from '@/lib/api'
import { useApp } from '@/lib/context'
import { formatMoney, getStock, normalizeText } from '@/lib/format'
import type { Category, Product, ProductFormImage, ProductFormVariant } from '@/lib/types'
import ModalShell from './ModalShell'
import { Camera, Edit2, Image as ImageIcon, Loader2, Package, Plus, Search, ToggleLeft, ToggleRight, Trash2, Upload, X } from 'lucide-react'
import { ChangeEvent, useCallback, useEffect, useMemo, useState } from 'react'

interface ProductFormState {
  name: string
  description: string
  price: string
  categoryId: string
  isActive: boolean
  images: ProductFormImage[]
  variants: ProductFormVariant[]
}

const emptyForm: ProductFormState = {
  name: '',
  description: '',
  price: '',
  categoryId: '',
  isActive: true,
  images: [{ imageUrl: '' }],
  variants: [{ size: '', color: '', stockQuantity: '0' }],
}

function fileInputId(index: number, capture = false) {
  return `product-image-${capture ? 'camera' : 'upload'}-${index}`
}

function normalizeVariantKey(variant: ProductFormVariant) {
  return `${normalizeText(variant.size || 'Default')}::${normalizeText(variant.color || 'Default')}`
}

export default function Products() {
  const { t, lang, notify } = useApp()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editTarget, setEditTarget] = useState<Product | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null)
  const [form, setForm] = useState<ProductFormState>(emptyForm)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [categoryData, productData] = await Promise.all([
        adminApi.fetchCategories(),
        fetchProductsWithRelations(),
      ])
      setCategories(categoryData)
      setProducts(productData)
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    } finally {
      setLoading(false)
    }
  }, [notify, t.error])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    const q = normalizeText(search)
    return products.filter((product) => {
      if (!q) return true
      const haystack = [product.name, product.description, product.category?.name].map(normalizeText).join(' ')
      return haystack.includes(q)
    })
  }, [products, search])

  const colorSuggestions = useMemo(() => {
    const values = new Set<string>()
    products.forEach((product) => product.variants?.forEach((variant) => {
      if (variant.color) values.add(variant.color)
    }))
    return [...values].sort((a, b) => a.localeCompare(b))
  }, [products])

  const sizeSuggestions = useMemo(() => {
    const values = new Set<string>(['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Default'])
    products.forEach((product) => product.variants?.forEach((variant) => {
      if (variant.size) values.add(variant.size)
    }))
    return [...values]
  }, [products])

  function openCreate() {
    setEditTarget(null)
    setForm({ ...emptyForm, categoryId: categories[0]?.id || '' })
    setShowForm(true)
  }

  function openEdit(product: Product) {
    setEditTarget(product)
    setForm({
      name: product.name || '',
      description: product.description || '',
      price: String(product.price || ''),
      categoryId: product.category?.id || categories[0]?.id || '',
      isActive: Boolean(product.isActive),
      images: product.images?.length ? product.images.map((image) => ({ id: image.id, imageUrl: image.imageUrl })) : [{ imageUrl: '' }],
      variants: product.variants?.length
        ? product.variants.map((variant) => ({ id: variant.id, size: variant.size || '', color: variant.color || '', stockQuantity: String(variant.stockQuantity || 0) }))
        : [{ size: '', color: '', stockQuantity: '0' }],
    })
    setShowForm(true)
  }

  function validateForm() {
    if (!form.name.trim() || !form.categoryId || !form.price || Number(form.price) <= 0) {
      notify(t.invalidForm, 'error')
      return false
    }

    const validVariants = form.variants.map((variant) => ({
      ...variant,
      size: variant.size.trim() || 'Default',
      color: variant.color.trim() || 'Default',
      stockQuantity: String(Math.max(0, Number.parseInt(variant.stockQuantity, 10) || 0)),
    }))

    if (!validVariants.length) {
      notify(t.invalidForm, 'error')
      return false
    }

    const keys = new Set<string>()
    for (const variant of validVariants) {
      const key = normalizeVariantKey(variant)
      if (keys.has(key)) {
        notify(t.duplicateVariant, 'error')
        return false
      }
      keys.add(key)
    }

    return true
  }

  async function saveImages(productId: string, previousImages: ProductFormImage[], nextImages: ProductFormImage[]) {
    const keptIds = new Set(nextImages.filter((image) => image.id).map((image) => image.id))
    await Promise.all(previousImages.filter((image) => image.id && !keptIds.has(image.id)).map((image) => adminApi.deleteProductImage(image.id!)))

    for (const image of nextImages.filter((item) => item.imageUrl.trim())) {
      if (image.id) await adminApi.updateProductImage(image.id, productId, image.imageUrl.trim())
      else await adminApi.createProductImage(productId, image.imageUrl.trim())
    }
  }

  async function saveVariants(productId: string, previousVariants: ProductFormVariant[], nextVariants: ProductFormVariant[]) {
    const keptIds = new Set(nextVariants.filter((variant) => variant.id).map((variant) => variant.id))
    await Promise.all(previousVariants.filter((variant) => variant.id && !keptIds.has(variant.id)).map((variant) => adminApi.deleteProductVariant(variant.id!)))

    for (const variant of nextVariants) {
      const size = variant.size.trim() || 'Default'
      const color = variant.color.trim() || 'Default'
      const stock = Math.max(0, Number.parseInt(variant.stockQuantity, 10) || 0)
      if (variant.id) await adminApi.updateProductVariant(variant.id, productId, size, color, stock)
      else await adminApi.createProductVariant(productId, size, color, stock)
    }
  }

  async function save() {
    if (!validateForm()) return

    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        isActive: form.isActive,
        category: { id: form.categoryId },
      }

      const product = editTarget
        ? await adminApi.updateProduct(editTarget.id, payload)
        : await adminApi.createProduct(payload)

      await saveImages(product.id, editTarget?.images?.map((image) => ({ id: image.id, imageUrl: image.imageUrl })) || [], form.images)
      await saveVariants(product.id, editTarget?.variants?.map((variant) => ({ id: variant.id, size: variant.size || '', color: variant.color || '', stockQuantity: String(variant.stockQuantity || 0) })) || [], form.variants)

      notify(t.save, 'success')
      setShowForm(false)
      setEditTarget(null)
      await load()
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    try {
      const [images, variants] = await Promise.all([
        adminApi.fetchProductImages(deleteTarget.id).catch(() => []),
        adminApi.fetchProductVariants(deleteTarget.id).catch(() => []),
      ])
      await Promise.all(images.map((image) => adminApi.deleteProductImage(image.id)))
      await Promise.all(variants.map((variant) => adminApi.deleteProductVariant(variant.id)))
      await adminApi.deleteProduct(deleteTarget.id)
      notify(t.delete, 'success')
      setDeleteTarget(null)
      await load()
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    }
  }

  async function handleImageFile(index: number, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setUploadingIndex(index)
    try {
      const imageUrl = await uploadImageFile(file)
      setForm((current) => ({
        ...current,
        images: current.images.map((item, itemIndex) => itemIndex === index ? { ...item, imageUrl } : item),
      }))
      notify(t.save, 'success')
    } catch (error) {
      notify(error instanceof Error ? error.message : t.cloudinaryMissing, 'error')
    } finally {
      setUploadingIndex(null)
    }
  }

  return (
    <div className="space-y-4 animate-in">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={14} className="absolute top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text2)', [lang === 'ar' ? 'right' : 'left']: 12 }} />
          <input className="input" placeholder={t.search} value={search} onChange={(event) => setSearch(event.target.value)} style={{ [lang === 'ar' ? 'paddingRight' : 'paddingLeft']: 36 }} />
        </div>
        <button className="btn-primary flex items-center gap-1.5" onClick={openCreate}><Plus size={14} />{t.add}</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} /></div>
      ) : filtered.length === 0 ? (
        <p className="text-center py-12 text-sm" style={{ color: 'var(--text2)' }}>{t.noData}</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((product) => {
            const stock = getStock(product)
            const cover = product.images?.[0]?.imageUrl
            return (
              <div key={product.id} className="card p-3 flex gap-3">
                <div className="w-20 h-24 rounded-2xl overflow-hidden flex-shrink-0 flex items-center justify-center" style={{ background: 'var(--surface2)' }}>
                  {cover ? <img src={cover} alt={product.name} className="w-full h-full object-cover" /> : <ImageIcon size={22} style={{ color: 'var(--text2)' }} />}
                </div>
                <div className="flex-1 min-w-0 py-1">
                  <div className="flex justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate" style={{ color: 'var(--text)' }}>{product.name}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text2)' }}>{product.category?.name || '—'}</p>
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0">
                      <button onClick={() => openEdit(product)} className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--surface2)' }}><Edit2 size={12} style={{ color: 'var(--text2)' }} /></button>
                      <button onClick={() => setDeleteTarget(product)} className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(231,76,60,0.1)' }}><Trash2 size={12} style={{ color: 'var(--danger)' }} /></button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    <span className="font-bold text-sm" style={{ color: 'var(--accent)', fontFamily: 'Cormorant Garamond, serif' }}>{formatMoney(product.price, t.da)}</span>
                    <span className="text-xs" style={{ color: stock === 0 ? 'var(--danger)' : stock < 5 ? 'var(--warning)' : 'var(--success)' }}>{t.stock}: {stock}</span>
                    <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: product.isActive ? 'rgba(46,204,113,0.15)' : 'rgba(231,76,60,0.1)', color: product.isActive ? 'var(--success)' : 'var(--danger)' }}>{product.isActive ? t.active : t.inactive}</span>
                  </div>
                  <div className="flex gap-1 mt-2 overflow-x-auto">
                    {(product.variants || []).slice(0, 4).map((variant) => (
                      <span key={variant.id} className="text-[10px] px-2 py-1 rounded-full whitespace-nowrap" style={{ background: 'var(--surface2)', color: 'var(--text2)' }}>
                        {variant.size || '—'} · {variant.color || '—'} · {variant.stockQuantity}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <ModalShell title={editTarget ? t.editProduct : t.addProduct} onClose={() => setShowForm(false)} maxWidthClass="max-w-3xl">
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text2)' }}>{t.productName}</label>
              <input className="input" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text2)' }}>{t.description}</label>
              <textarea className="input min-h-[80px] resize-none" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text2)' }}>{t.price} ({t.da})</label>
                <input className="input" type="number" min="0" value={form.price} onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))} />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text2)' }}>{t.category}</label>
                <select className="input" value={form.categoryId} onChange={(event) => setForm((current) => ({ ...current, categoryId: event.target.value }))}>
                  <option value="">—</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium" style={{ color: 'var(--text2)' }}>{t.active}</label>
              <button type="button" onClick={() => setForm((current) => ({ ...current, isActive: !current.isActive }))}>{form.isActive ? <ToggleRight size={28} style={{ color: 'var(--success)' }} /> : <ToggleLeft size={28} style={{ color: 'var(--text2)' }} />}</button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text2)' }}>{t.images}</label>
                <button type="button" className="text-xs" style={{ color: 'var(--accent)' }} onClick={() => setForm((current) => ({ ...current, images: [...current.images, { imageUrl: '' }] }))}>+ {t.addImage}</button>
              </div>
              <div className="space-y-3">
                {form.images.map((image, index) => (
                  <div key={`${image.id || 'new'}-${index}`} className="card p-3 space-y-2">
                    {image.imageUrl && (
                      <div className="h-32 rounded-2xl overflow-hidden" style={{ background: 'var(--surface2)' }}>
                        <img src={image.imageUrl} alt={t.imagePreview} className="h-full w-full object-cover" />
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input className="input flex-1" placeholder={t.imageUrl} value={image.imageUrl} onChange={(event) => setForm((current) => ({ ...current, images: current.images.map((item, itemIndex) => itemIndex === index ? { ...item, imageUrl: event.target.value } : item) }))} />
                      {form.images.length > 1 && <button type="button" className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center" style={{ background: 'rgba(231,76,60,0.1)' }} onClick={() => setForm((current) => ({ ...current, images: current.images.filter((_, itemIndex) => itemIndex !== index) }))}><X size={12} style={{ color: 'var(--danger)' }} /></button>}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="btn-ghost flex items-center justify-center gap-2 cursor-pointer">
                        {uploadingIndex === index ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                        {t.uploadImage}
                        <input id={fileInputId(index)} type="file" accept="image/*" className="hidden" onChange={(event) => handleImageFile(index, event)} />
                      </label>
                      <label className="btn-ghost flex items-center justify-center gap-2 cursor-pointer">
                        {uploadingIndex === index ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                        {t.takePhoto}
                        <input id={fileInputId(index, true)} type="file" accept="image/*" capture="environment" className="hidden" onChange={(event) => handleImageFile(index, event)} />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium" style={{ color: 'var(--text2)' }}>{t.variants}</label>
                <button type="button" className="text-xs" style={{ color: 'var(--accent)' }} onClick={() => setForm((current) => ({ ...current, variants: [...current.variants, { size: '', color: '', stockQuantity: '0' }] }))}>+ {t.addVariant}</button>
              </div>
              <datalist id="moodly-size-suggestions">{sizeSuggestions.map((size) => <option key={size} value={size} />)}</datalist>
              <datalist id="moodly-color-suggestions">{colorSuggestions.map((color) => <option key={color} value={color} />)}</datalist>
              <div className="space-y-2">
                {form.variants.map((variant, index) => (
                  <div key={`${variant.id || 'new'}-${index}`} className="grid grid-cols-3 gap-2 items-center">
                    <input className="input text-sm" list="moodly-size-suggestions" placeholder={t.size} value={variant.size} onChange={(event) => setForm((current) => ({ ...current, variants: current.variants.map((item, itemIndex) => itemIndex === index ? { ...item, size: event.target.value } : item) }))} />
                    <input className="input text-sm" list="moodly-color-suggestions" placeholder={t.color} value={variant.color} onChange={(event) => setForm((current) => ({ ...current, variants: current.variants.map((item, itemIndex) => itemIndex === index ? { ...item, color: event.target.value } : item) }))} />
                    <div className="flex gap-1">
                      <input className="input text-sm" type="number" min="0" placeholder={t.quantity} value={variant.stockQuantity} onChange={(event) => setForm((current) => ({ ...current, variants: current.variants.map((item, itemIndex) => itemIndex === index ? { ...item, stockQuantity: event.target.value } : item) }))} />
                      {form.variants.length > 1 && <button type="button" className="w-9 h-9 flex-shrink-0 rounded-xl flex items-center justify-center" style={{ background: 'rgba(231,76,60,0.1)' }} onClick={() => setForm((current) => ({ ...current, variants: current.variants.filter((_, itemIndex) => itemIndex !== index) }))}><X size={12} style={{ color: 'var(--danger)' }} /></button>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button className="btn-ghost flex-1" onClick={() => setShowForm(false)}>{t.cancel}</button>
              <button className="btn-primary flex-1" onClick={save} disabled={saving}>{saving ? '...' : t.save}</button>
            </div>
          </div>
        </ModalShell>
      )}

      {deleteTarget && (
        <div className="admin-modal-backdrop" style={{ background: 'rgba(0,0,0,0.65)' }}>
          <div className="admin-modal-panel card p-6 w-full max-w-xs text-center animate-in">
            <Trash2 size={28} className="mx-auto mb-3" style={{ color: 'var(--danger)' }} />
            <p className="font-semibold mb-1" style={{ color: 'var(--text)' }}>{t.confirmDelete}</p>
            <p className="text-sm mb-5" style={{ color: 'var(--text2)' }}>{deleteTarget.name}</p>
            <div className="flex gap-3">
              <button className="btn-ghost flex-1" onClick={() => setDeleteTarget(null)}>{t.no}</button>
              <button className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all" style={{ background: 'var(--danger)', color: '#fff' }} onClick={confirmDelete}>{t.yes}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
