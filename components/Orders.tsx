'use client'

import { adminApi } from '@/lib/api'
import { useApp } from '@/lib/context'
import { formatDateTime, formatMoney, getOrderAddress, normalizeText } from '@/lib/format'
import type { Order, OrderStatus } from '@/lib/types'
import { MapPin, Package, Phone, Printer, Search, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

const STATUSES: Array<OrderStatus | 'all'> = ['all', 'pending', 'confirmed', 'paid', 'shipped', 'delivered', 'cancelled']

export default function Orders() {
  const { t, lang, notify } = useApp()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Order | null>(null)
  const [editStatus, setEditStatus] = useState<OrderStatus>('confirmed')
  const [tracking, setTracking] = useState('')
  const [updating, setUpdating] = useState(false)

  const statusLabel = useCallback((status: string) => ({
    all: t.all,
    pending: t.pending,
    confirmed: t.confirmed,
    paid: t.paid,
    shipped: t.shipped,
    delivered: t.delivered,
    cancelled: t.cancelled,
  }[status] || status), [t])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await adminApi.fetchOrders(filter)
      setOrders([...data].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()))
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    } finally {
      setLoading(false)
    }
  }, [filter, notify, t.error])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    const q = normalizeText(search)
    return orders.filter((order) => {
      if (!q) return true
      const haystack = [
        order.id,
        order.user?.fullName,
        order.user?.email,
        order.user?.phoneNumber,
        getOrderAddress(order.shippingAddress),
      ].map(normalizeText).join(' ')
      return haystack.includes(q)
    })
  }, [orders, search])

  async function openOrder(order: Order) {
    const orderItems = order.orderItems?.length ? order.orderItems : await adminApi.fetchOrderItems(order.id).catch(() => [])
    setSelected({ ...order, orderItems })
    setEditStatus(String(order.status || 'confirmed') as OrderStatus)
    setTracking(order.trackingNumber || '')
  }

  async function saveOrder() {
    if (!selected) return
    setUpdating(true)
    try {
      await adminApi.updateOrderAdmin(selected.id, {
        status: editStatus,
        trackingNumber: tracking,
        shippingFee: selected.shippingFee || 0,
      })
      notify(t.save, 'success')
      setSelected(null)
      await load()
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    } finally {
      setUpdating(false)
    }
  }

  function printLabel() {
    if (!selected) return
    const address = getOrderAddress(selected.shippingAddress)
    const items = (selected.orderItems || []).map((item) => {
      const variant = item.productVariant
      return `<li>${item.quantity}x ${variant?.product && 'name' in variant.product ? variant.product.name : 'Product'} (${variant?.size || '-'} / ${variant?.color || '-'})</li>`
    }).join('')

    const html = `
      <html><head><title>Moodly label</title><style>
        body{font-family:Arial,sans-serif;padding:36px;color:#000}.box{border:2px solid #000;padding:28px;max-width:620px;margin:auto;border-radius:12px}.row{display:flex;justify-content:space-between;border-bottom:2px solid #000;padding-bottom:16px;margin-bottom:18px}h1,h2,h3{margin:0 0 8px}.total{font-size:24px;font-weight:700;text-align:right;border-top:2px solid #000;padding-top:14px}.code{text-align:center;border:1px dashed #555;padding:14px;margin:18px 0;font-weight:700;letter-spacing:1px}
      </style></head><body><div class="box"><div class="row"><div><h1>MOODLY</h1><p>Order #${selected.id.slice(0, 8)}</p><p>${formatDateTime(selected.createdAt)}</p></div><div><h3>Status</h3><h2>${selected.status}</h2></div></div><h3>Customer</h3><p><b>Name:</b> ${selected.user?.fullName || '—'}</p><p><b>Phone:</b> ${selected.user?.phoneNumber || '—'}</p><p><b>Address:</b> ${address}</p><h3>Items</h3><ul>${items}</ul><div class="code">${selected.trackingNumber || 'NO TRACKING NUMBER'}</div><div class="total">CASH: ${formatMoney(selected.totalPrice)}</div></div><script>window.onload=()=>window.print()<\/script></body></html>`

    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(html)
    win.document.close()
  }

  return (
    <div className="space-y-4 animate-in">
      <div className="relative">
        <Search size={14} className="absolute top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text2)', [lang === 'ar' ? 'right' : 'left']: 12 }} />
        <input className="input" placeholder={t.search} value={search} onChange={(event) => setSearch(event.target.value)} style={{ [lang === 'ar' ? 'paddingRight' : 'paddingLeft']: 36 }} />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {STATUSES.map((status) => (
          <button key={status} onClick={() => setFilter(status)} className="px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all"
            style={{ background: filter === status ? 'var(--accent)' : 'var(--surface)', color: filter === status ? '#1a1614' : 'var(--text2)', border: '1px solid var(--border)' }}>
            {statusLabel(status)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} /></div>
      ) : filtered.length === 0 ? (
        <p className="text-center py-12 text-sm" style={{ color: 'var(--text2)' }}>{t.noData}</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => (
            <button key={order.id} onClick={() => openOrder(order)} className="card p-4 w-full text-start active:scale-[0.98] transition-all">
              <div className="flex justify-between gap-3 mb-3">
                <div>
                  <p className="font-semibold text-sm" style={{ color: 'var(--text)' }}>#{order.id.slice(0, 8).toUpperCase()}</p>
                  <p className="text-xs" style={{ color: 'var(--text2)' }}>{formatDateTime(order.createdAt, lang === 'ar' ? 'ar-DZ' : 'fr-FR')}</p>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium status-${order.status}`}>{statusLabel(String(order.status))}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-sm truncate" style={{ color: 'var(--text)' }}>{order.user?.fullName || '—'}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text2)' }}>{order.user?.phoneNumber || order.user?.email || '—'}</p>
                </div>
                <p className="font-bold" style={{ color: 'var(--accent)', fontFamily: 'Cormorant Garamond, serif' }}>{formatMoney(order.totalPrice, t.da)}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div className="admin-modal-backdrop" style={{ background: 'rgba(0,0,0,0.65)' }} onClick={(event) => event.target === event.currentTarget && setSelected(null)}>
          <div className="admin-modal-panel w-full max-w-2xl p-5 animate-in" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold" style={{ color: 'var(--text)' }}>{t.orderDetails}</h2>
              <button onClick={() => setSelected(null)} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'var(--surface2)' }}><X size={14} style={{ color: 'var(--text2)' }} /></button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="card p-3"><p className="text-xs" style={{ color: 'var(--text2)' }}>{t.client}</p><p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{selected.user?.fullName || '—'}</p></div>
              <div className="card p-3"><p className="text-xs" style={{ color: 'var(--text2)' }}>{t.total}</p><p className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>{formatMoney(selected.totalPrice, t.da)}</p></div>
            </div>

            <div className="card p-3 mb-4 space-y-2">
              <p className="flex items-center gap-2 text-sm" style={{ color: 'var(--text)' }}><Phone size={13} style={{ color: 'var(--accent)' }} />{selected.user?.phoneNumber || selected.user?.email || '—'}</p>
              <p className="flex items-start gap-2 text-sm" style={{ color: 'var(--text)' }}><MapPin size={13} style={{ color: 'var(--accent)', marginTop: 3 }} />{getOrderAddress(selected.shippingAddress)}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text2)' }}>{t.updateStatus}</label>
                <select className="input" value={editStatus} onChange={(event) => setEditStatus(event.target.value as OrderStatus)}>
                  {STATUSES.filter((status) => status !== 'all').map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text2)' }}>{t.trackingNumber}</label>
                <input className="input" value={tracking} onChange={(event) => setTracking(event.target.value)} />
              </div>
            </div>

            <div className="mb-4">
              <p className="text-xs font-semibold mb-2" style={{ color: 'var(--text2)' }}>{t.items}</p>
              <div className="space-y-2">
                {(selected.orderItems || []).length === 0 && <p className="text-sm" style={{ color: 'var(--text2)' }}>{t.noData}</p>}
                {(selected.orderItems || []).map((item) => {
                  const variant = item.productVariant
                  const productName = variant?.product && 'name' in variant.product ? variant.product.name : 'Product'
                  return (
                    <div key={item.id} className="card p-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--surface2)' }}><Package size={15} style={{ color: 'var(--accent)' }} /></div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--text)' }}>{productName}</p>
                        <p className="text-xs" style={{ color: 'var(--text2)' }}>{variant?.size || '—'} · {variant?.color || '—'} · x{item.quantity}</p>
                      </div>
                      <span className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>{formatMoney(item.quantity * item.priceAtPurchase, t.da)}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button className="btn-ghost flex-1 flex items-center justify-center gap-2" onClick={printLabel}><Printer size={14} />{t.printLabel}</button>
              <button className="btn-primary flex-1" onClick={saveOrder} disabled={updating}>{updating ? '...' : t.save}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
