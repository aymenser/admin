'use client'

import { adminApi } from '@/lib/api'
import { useApp, type SettingsSection } from '@/lib/context'
import { formatDate, normalizeText } from '@/lib/format'
import type { Category, Product, ProductReview, Profile, PromoCode } from '@/lib/types'
import { Edit2, Layers, Plus, Search, Star, Tag, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

interface PromoFormState {
  code: string
  discountPercent: string
  expiryDate: string
  active: boolean
}

interface ReviewFormState {
  profileId: string
  productId: string
  rating: string
  comment: string
}

export default function Settings() {
  const { t, lang, notify, settingsSection, setSettingsSection } = useApp()
  const [categories, setCategories] = useState<Category[]>([])
  const [promos, setPromos] = useState<PromoCode[]>([])
  const [reviews, setReviews] = useState<ProductReview[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [catModal, setCatModal] = useState<{ id?: string; name: string } | null>(null)
  const [promoModal, setPromoModal] = useState<{ id?: string; form: PromoFormState } | null>(null)
  const [reviewModal, setReviewModal] = useState<{ id?: string; form: ReviewFormState } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ type: SettingsSection; id: string; label: string } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (settingsSection === 'categories') {
        const categoryData = await adminApi.fetchCategories()
        setCategories(categoryData)
      }

      if (settingsSection === 'promo') {
        const promoData = await adminApi.fetchPromoCodes()
        setPromos(promoData)
      }

      if (settingsSection === 'reviews') {
        const [reviewData, profileData, productData] = await Promise.all([
          adminApi.fetchReviews(),
          profiles.length ? Promise.resolve(profiles) : adminApi.fetchProfiles(),
          products.length ? Promise.resolve(products) : adminApi.fetchProducts(),
        ])
        setReviews(reviewData)
        setProfiles(profileData)
        setProducts(productData)
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    } finally {
      setLoading(false)
    }
  }, [settingsSection, profiles, products, notify, t.error])

  useEffect(() => { load() }, [load])

  const filteredCategories = useMemo(() => categories.filter((item) => normalizeText(item.name).includes(normalizeText(search))), [categories, search])
  const filteredPromos = useMemo(() => promos.filter((item) => normalizeText(item.code).includes(normalizeText(search))), [promos, search])
  const filteredReviews = useMemo(() => {
    const q = normalizeText(search)
    return reviews.filter((item) => !q || [item.comment, item.product?.name, item.profile?.fullName, item.profile?.email].map(normalizeText).join(' ').includes(q))
  }, [reviews, search])

  function openCreateForSection(section: SettingsSection) {
    if (section === 'categories') setCatModal({ name: '' })
    if (section === 'promo') setPromoModal({ form: { code: '', discountPercent: '', expiryDate: '', active: true } })
    if (section === 'reviews') setReviewModal({ form: { profileId: profiles[0]?.id || '', productId: products[0]?.id || '', rating: '5', comment: '' } })
  }

  async function saveCategory() {
    if (!catModal?.name.trim()) return
    try {
      if (catModal.id) await adminApi.updateCategory(catModal.id, catModal.name.trim())
      else await adminApi.createCategory(catModal.name.trim())
      notify(t.save, 'success')
      setCatModal(null)
      await load()
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    }
  }

  async function savePromo() {
    if (!promoModal?.form.code.trim() || !promoModal.form.discountPercent) return
    const payload = {
      code: promoModal.form.code.trim().toUpperCase(),
      discountPercent: Number(promoModal.form.discountPercent),
      expiryDate: promoModal.form.expiryDate || null,
      active: promoModal.form.active,
    }

    try {
      if (promoModal.id) await adminApi.updatePromoCode(promoModal.id, payload)
      else await adminApi.createPromoCode(payload)
      notify(t.save, 'success')
      setPromoModal(null)
      await load()
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    }
  }

  async function saveReview() {
    if (!reviewModal?.form.profileId || !reviewModal.form.productId) return
    const payload = {
      profileId: reviewModal.form.profileId,
      productId: reviewModal.form.productId,
      rating: Number(reviewModal.form.rating),
      comment: reviewModal.form.comment.trim(),
    }

    try {
      if (reviewModal.id) await adminApi.updateReview(reviewModal.id, payload)
      else await adminApi.createReview(payload)
      notify(t.save, 'success')
      setReviewModal(null)
      await load()
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    try {
      if (deleteTarget.type === 'categories') await adminApi.deleteCategory(deleteTarget.id)
      if (deleteTarget.type === 'promo') await adminApi.deletePromoCode(deleteTarget.id)
      if (deleteTarget.type === 'reviews') await adminApi.deleteReview(deleteTarget.id)
      notify(t.delete, 'success')
      setDeleteTarget(null)
      await load()
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    }
  }

  const tabs: Array<{ id: SettingsSection; label: string; icon: typeof Layers }> = [
    { id: 'categories', label: t.categories, icon: Layers },
    { id: 'promo', label: t.promo, icon: Tag },
    { id: 'reviews', label: t.reviews, icon: Star },
  ]

  return (
    <div className="space-y-4 animate-in">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button key={tab.id} onClick={() => setSettingsSection(tab.id)} className="px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap flex items-center gap-2 transition-all"
            style={{ background: settingsSection === tab.id ? 'var(--accent)' : 'var(--surface)', color: settingsSection === tab.id ? '#1a1614' : 'var(--text2)', border: '1px solid var(--border)' }}>
            <tab.icon size={13} />{tab.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={14} className="absolute top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text2)', [lang === 'ar' ? 'right' : 'left']: 12 }} />
          <input className="input" placeholder={t.search} value={search} onChange={(event) => setSearch(event.target.value)} style={{ [lang === 'ar' ? 'paddingRight' : 'paddingLeft']: 36 }} />
        </div>
        <button className="btn-primary flex items-center gap-1.5" onClick={() => openCreateForSection(settingsSection)}><Plus size={14} />{t.add}</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} /></div>
      ) : (
        <>
          {settingsSection === 'categories' && (
            <div className="space-y-3">
              {filteredCategories.length === 0 && <p className="text-center py-12 text-sm" style={{ color: 'var(--text2)' }}>{t.noData}</p>}
              {filteredCategories.map((category) => (
                <div key={category.id} className="card p-4 flex items-center justify-between gap-3">
                  <div><p className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{category.name}</p><p className="text-xs" style={{ color: 'var(--text2)' }}>{formatDate(category.createdAt, lang === 'ar' ? 'ar-DZ' : 'fr-FR')}</p></div>
                  <div className="flex gap-2"><button className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'var(--surface2)' }} onClick={() => setCatModal({ id: category.id, name: category.name })}><Edit2 size={13} /></button><button className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(231,76,60,0.1)', color: 'var(--danger)' }} onClick={() => setDeleteTarget({ type: 'categories', id: category.id, label: category.name })}><Trash2 size={13} /></button></div>
                </div>
              ))}
            </div>
          )}

          {settingsSection === 'promo' && (
            <div className="space-y-3">
              {filteredPromos.length === 0 && <p className="text-center py-12 text-sm" style={{ color: 'var(--text2)' }}>{t.noData}</p>}
              {filteredPromos.map((promo) => (
                <div key={promo.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-bold text-lg tracking-wider" style={{ color: 'var(--accent)', fontFamily: 'Cormorant Garamond, serif' }}>{promo.code}</p><div className="flex gap-2 flex-wrap text-xs" style={{ color: 'var(--text2)' }}><span>{t.discount}: <strong style={{ color: 'var(--text)' }}>{promo.discountPercent}%</strong></span>{promo.expiryDate && <span>{t.expiry}: <strong style={{ color: 'var(--text)' }}>{promo.expiryDate}</strong></span>}<span className="px-2 py-0.5 rounded-full" style={{ background: promo.active ? 'rgba(46,204,113,0.15)' : 'rgba(231,76,60,0.1)', color: promo.active ? 'var(--success)' : 'var(--danger)' }}>{promo.active ? t.active : t.inactive}</span></div></div>
                    <div className="flex gap-2"><button className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'var(--surface2)' }} onClick={() => setPromoModal({ id: promo.id, form: { code: promo.code, discountPercent: String(promo.discountPercent), expiryDate: promo.expiryDate || '', active: promo.active } })}><Edit2 size={13} /></button><button className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(231,76,60,0.1)', color: 'var(--danger)' }} onClick={() => setDeleteTarget({ type: 'promo', id: promo.id, label: promo.code })}><Trash2 size={13} /></button></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {settingsSection === 'reviews' && (
            <div className="space-y-3">
              {filteredReviews.length === 0 && <p className="text-center py-12 text-sm" style={{ color: 'var(--text2)' }}>{t.noData}</p>}
              {filteredReviews.map((review) => (
                <div key={review.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>{review.product?.name || 'Product'}</p><p className="text-xs truncate" style={{ color: 'var(--text2)' }}>{review.profile?.fullName || review.profile?.email || '—'}</p><p className="text-sm mt-2" style={{ color: 'var(--text)' }}>{'★'.repeat(review.rating)}{'☆'.repeat(Math.max(0, 5 - review.rating))}</p><p className="text-xs mt-1" style={{ color: 'var(--text2)' }}>{review.comment || '—'}</p></div>
                    <div className="flex gap-2"><button className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'var(--surface2)' }} onClick={() => setReviewModal({ id: review.id, form: { profileId: review.profile?.id || profiles[0]?.id || '', productId: review.product?.id || products[0]?.id || '', rating: String(review.rating), comment: review.comment || '' } })}><Edit2 size={13} /></button><button className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(231,76,60,0.1)', color: 'var(--danger)' }} onClick={() => setDeleteTarget({ type: 'reviews', id: review.id, label: review.product?.name || t.reviews })}><Trash2 size={13} /></button></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {catModal && (
        <div className="admin-modal-backdrop" style={{ background: 'rgba(0,0,0,0.65)' }} onClick={(event) => event.target === event.currentTarget && setCatModal(null)}>
          <div className="admin-modal-panel w-full max-w-md p-5 animate-in" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between mb-5"><h2 className="font-bold" style={{ color: 'var(--text)' }}>{catModal.id ? t.categories : t.addCategory}</h2><button onClick={() => setCatModal(null)} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'var(--surface2)' }}><X size={14} /></button></div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text2)' }}>{t.categoryName}</label><input className="input mb-4" value={catModal.name} onChange={(event) => setCatModal((current) => current ? { ...current, name: event.target.value } : current)} />
            <div className="flex gap-3"><button className="btn-ghost flex-1" onClick={() => setCatModal(null)}>{t.cancel}</button><button className="btn-primary flex-1" onClick={saveCategory}>{t.save}</button></div>
          </div>
        </div>
      )}

      {promoModal && (
        <div className="admin-modal-backdrop" style={{ background: 'rgba(0,0,0,0.65)' }} onClick={(event) => event.target === event.currentTarget && setPromoModal(null)}>
          <div className="admin-modal-panel w-full max-w-md p-5 animate-in" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between mb-5"><h2 className="font-bold" style={{ color: 'var(--text)' }}>{promoModal.id ? t.promo : t.addPromo}</h2><button onClick={() => setPromoModal(null)} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'var(--surface2)' }}><X size={14} /></button></div>
            <div className="space-y-3"><input className="input uppercase" placeholder={t.code} value={promoModal.form.code} onChange={(event) => setPromoModal((current) => current ? { ...current, form: { ...current.form, code: event.target.value.toUpperCase() } } : current)} /><div className="grid grid-cols-2 gap-3"><input className="input" type="number" placeholder={t.discountPercent} value={promoModal.form.discountPercent} onChange={(event) => setPromoModal((current) => current ? { ...current, form: { ...current.form, discountPercent: event.target.value } } : current)} /><input className="input" type="date" value={promoModal.form.expiryDate} onChange={(event) => setPromoModal((current) => current ? { ...current, form: { ...current.form, expiryDate: event.target.value } } : current)} /></div><button onClick={() => setPromoModal((current) => current ? { ...current, form: { ...current.form, active: !current.form.active } } : current)} className="px-3 py-2 rounded-xl text-xs font-medium" style={{ background: promoModal.form.active ? 'rgba(46,204,113,0.15)' : 'rgba(231,76,60,0.1)', color: promoModal.form.active ? 'var(--success)' : 'var(--danger)' }}>{promoModal.form.active ? t.active : t.inactive}</button><div className="flex gap-3 pt-1"><button className="btn-ghost flex-1" onClick={() => setPromoModal(null)}>{t.cancel}</button><button className="btn-primary flex-1" onClick={savePromo}>{t.save}</button></div></div>
          </div>
        </div>
      )}

      {reviewModal && (
        <div className="admin-modal-backdrop" style={{ background: 'rgba(0,0,0,0.65)' }} onClick={(event) => event.target === event.currentTarget && setReviewModal(null)}>
          <div className="admin-modal-panel w-full max-w-md p-5 animate-in" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between mb-5"><h2 className="font-bold" style={{ color: 'var(--text)' }}>{reviewModal.id ? t.reviews : t.addReview}</h2><button onClick={() => setReviewModal(null)} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'var(--surface2)' }}><X size={14} /></button></div>
            <div className="space-y-3"><select className="input" value={reviewModal.form.profileId} onChange={(event) => setReviewModal((current) => current ? { ...current, form: { ...current.form, profileId: event.target.value } } : current)}>{profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.fullName || profile.email}</option>)}</select><select className="input" value={reviewModal.form.productId} onChange={(event) => setReviewModal((current) => current ? { ...current, form: { ...current.form, productId: event.target.value } } : current)}>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select><select className="input" value={reviewModal.form.rating} onChange={(event) => setReviewModal((current) => current ? { ...current, form: { ...current.form, rating: event.target.value } } : current)}>{[5,4,3,2,1].map((rating) => <option key={rating} value={rating}>{rating} ★</option>)}</select><textarea className="input min-h-[90px] resize-none" placeholder={t.comment} value={reviewModal.form.comment} onChange={(event) => setReviewModal((current) => current ? { ...current, form: { ...current.form, comment: event.target.value } } : current)} /><div className="flex gap-3 pt-1"><button className="btn-ghost flex-1" onClick={() => setReviewModal(null)}>{t.cancel}</button><button className="btn-primary flex-1" onClick={saveReview}>{t.save}</button></div></div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="admin-modal-backdrop" style={{ background: 'rgba(0,0,0,0.65)' }}>
          <div className="admin-modal-panel card p-6 w-full max-w-xs text-center animate-in"><Trash2 size={28} className="mx-auto mb-3" style={{ color: 'var(--danger)' }} /><p className="font-semibold mb-1" style={{ color: 'var(--text)' }}>{t.confirmDelete}</p><p className="text-sm mb-5" style={{ color: 'var(--text2)' }}>{deleteTarget.label}</p><div className="flex gap-3"><button className="btn-ghost flex-1" onClick={() => setDeleteTarget(null)}>{t.no}</button><button className="flex-1 py-2.5 rounded-xl text-sm font-semibold" style={{ background: 'var(--danger)', color: '#fff' }} onClick={confirmDelete}>{t.yes}</button></div></div>
        </div>
      )}
    </div>
  )
}
