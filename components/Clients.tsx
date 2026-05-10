'use client'

import { adminApi } from '@/lib/api'
import { useApp } from '@/lib/context'
import { formatDateTime, formatMoney, getOrderAddress, normalizeText } from '@/lib/format'
import type { Order, Profile } from '@/lib/types'
import { Mail, Phone, Search, ShoppingBag, User, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

interface ProfileDetail extends Profile {
  orders: Order[]
}

export default function Clients() {
  const { t, lang, notify, adminProfile } = useApp()
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'customer'>('all')
  const [selected, setSelected] = useState<ProfileDetail | null>(null)
  const [roleTarget, setRoleTarget] = useState<Profile | null>(null)
  const [newRole, setNewRole] = useState<'admin' | 'customer'>('customer')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [profileData, orderData] = await Promise.all([
        adminApi.fetchProfiles(),
        adminApi.fetchOrders(),
      ])
      setProfiles(profileData)
      setOrders(orderData)
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    } finally {
      setLoading(false)
    }
  }, [notify, t.error])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    const q = normalizeText(search)
    return profiles.filter((profile) => {
      const role = String(profile.role || '').toLowerCase()
      if (roleFilter !== 'all' && role !== roleFilter) return false
      if (!q) return true
      const haystack = [profile.fullName, profile.email, profile.phoneNumber, getOrderAddress(profile.address)].map(normalizeText).join(' ')
      return haystack.includes(q)
    })
  }, [profiles, roleFilter, search])

  function openProfile(profile: Profile) {
    setSelected({ ...profile, orders: orders.filter((order) => String(order.user?.id) === String(profile.id)) })
  }

  function openRole(profile: Profile) {
    setRoleTarget(profile)
    setNewRole(String(profile.role || 'customer').toLowerCase() === 'admin' ? 'admin' : 'customer')
  }

  async function submitRoleChange() {
    if (!roleTarget) return
    if (adminProfile?.id === roleTarget.id && newRole !== 'admin') {
      notify('You cannot remove your own admin role.', 'error')
      return
    }
    try {
      await adminApi.updateProfile(roleTarget.id, { ...roleTarget, role: newRole })
      notify(t.save, 'success')
      setRoleTarget(null)
      await load()
    } catch (error) {
      notify(error instanceof Error ? error.message : t.error, 'error')
    }
  }

  const statusLabel = (status: string) => ({
    pending: t.pending,
    confirmed: t.confirmed,
    paid: t.paid,
    shipped: t.shipped,
    delivered: t.delivered,
    cancelled: t.cancelled,
  }[status] || status)

  return (
    <div className="space-y-4 animate-in">
      <div className="relative">
        <Search size={14} className="absolute top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text2)', [lang === 'ar' ? 'right' : 'left']: 12 }} />
        <input className="input" placeholder={t.search} value={search} onChange={(event) => setSearch(event.target.value)} style={{ [lang === 'ar' ? 'paddingRight' : 'paddingLeft']: 36 }} />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(['all', 'customer', 'admin'] as const).map((role) => (
          <button key={role} onClick={() => setRoleFilter(role)} className="px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all"
            style={{ background: roleFilter === role ? 'var(--accent)' : 'var(--surface)', color: roleFilter === role ? '#1a1614' : 'var(--text2)', border: '1px solid var(--border)' }}>
            {role === 'all' ? t.all : role === 'admin' ? t.admin : t.customer}
          </button>
        ))}
      </div>

      <p className="text-xs" style={{ color: 'var(--text2)' }}>{filtered.length} {t.profiles}</p>

      {loading ? (
        <div className="flex justify-center py-12"><div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} /></div>
      ) : filtered.length === 0 ? (
        <p className="text-center py-12 text-sm" style={{ color: 'var(--text2)' }}>{t.noData}</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((profile) => {
            const profileOrders = orders.filter((order) => String(order.user?.id) === String(profile.id))
            const spent = profileOrders.filter((order) => order.status !== 'pending').reduce((sum, order) => sum + Number(order.totalPrice || 0), 0)
            const isAdmin = String(profile.role || '').toLowerCase() === 'admin'
            return (
              <div key={profile.id} className="card p-4">
                <button className="w-full text-start" onClick={() => openProfile(profile)}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--surface2)' }}>
                      <User size={18} style={{ color: isAdmin ? 'var(--danger)' : 'var(--accent)' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate" style={{ color: 'var(--text)' }}>{profile.fullName || '—'}</p>
                      <p className="text-xs truncate" style={{ color: 'var(--text2)' }}>{profile.email}</p>
                    </div>
                    <div className="text-end flex-shrink-0">
                      <span className="text-[10px] px-2 py-1 rounded-full" style={{ background: isAdmin ? 'rgba(231,76,60,0.12)' : 'rgba(46,204,113,0.15)', color: isAdmin ? 'var(--danger)' : 'var(--success)' }}>
                        {isAdmin ? t.admin : t.customer}
                      </span>
                      <p className="text-xs mt-1" style={{ color: 'var(--accent)' }}>{formatMoney(spent, t.da)}</p>
                    </div>
                  </div>
                </button>
                <div className="flex gap-2 mt-3">
                  <button className="btn-ghost flex-1 text-xs" onClick={() => openProfile(profile)}>{t.viewDetails}</button>
                  <button className="btn-primary flex-1 text-xs" onClick={() => openRole(profile)} disabled={adminProfile?.id === profile.id}>{t.changeRole}</button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {selected && (
        <div className="admin-modal-backdrop" style={{ background: 'rgba(0,0,0,0.65)' }} onClick={(event) => event.target === event.currentTarget && setSelected(null)}>
          <div className="admin-modal-panel w-full max-w-2xl p-5 animate-in" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold" style={{ color: 'var(--text)' }}>{selected.fullName}</h2>
              <button onClick={() => setSelected(null)} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'var(--surface2)' }}><X size={14} style={{ color: 'var(--text2)' }} /></button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="card p-3 text-center"><p className="text-2xl font-bold" style={{ color: 'var(--accent)', fontFamily: 'Cormorant Garamond, serif' }}>{selected.orders.length}</p><p className="text-xs" style={{ color: 'var(--text2)' }}>{t.orderCount}</p></div>
              <div className="card p-3 text-center"><p className="text-lg font-bold" style={{ color: 'var(--accent)', fontFamily: 'Cormorant Garamond, serif' }}>{formatMoney(selected.orders.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0), t.da)}</p><p className="text-xs" style={{ color: 'var(--text2)' }}>{t.totalSpent}</p></div>
            </div>

            <div className="card p-3 mb-4 space-y-2">
              <p className="flex items-center gap-2 text-sm" style={{ color: 'var(--text)' }}><Phone size={13} style={{ color: 'var(--accent)' }} />{selected.phoneNumber || '—'}</p>
              <p className="flex items-center gap-2 text-sm" style={{ color: 'var(--text)' }}><Mail size={13} style={{ color: 'var(--accent)' }} />{selected.email || '—'}</p>
            </div>

            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--text2)' }}>{t.orders}</p>
            <div className="space-y-2">
              {selected.orders.length === 0 && <p className="text-sm" style={{ color: 'var(--text2)' }}>{t.noData}</p>}
              {selected.orders.map((order) => (
                <div key={order.id} className="card p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <ShoppingBag size={16} style={{ color: 'var(--accent)' }} />
                    <div><p className="text-sm font-medium" style={{ color: 'var(--text)' }}>#{order.id.slice(0, 8).toUpperCase()}</p><p className="text-xs" style={{ color: 'var(--text2)' }}>{formatDateTime(order.createdAt, lang === 'ar' ? 'ar-DZ' : 'fr-FR')}</p></div>
                  </div>
                  <div className="text-end"><span className={`text-xs px-2 py-0.5 rounded-full status-${order.status}`}>{statusLabel(String(order.status))}</span><p className="text-sm font-semibold mt-1" style={{ color: 'var(--accent)' }}>{formatMoney(order.totalPrice, t.da)}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {roleTarget && (
        <div className="admin-modal-backdrop" style={{ background: 'rgba(0,0,0,0.65)' }} onClick={(event) => event.target === event.currentTarget && setRoleTarget(null)}>
          <div className="admin-modal-panel card p-5 w-full max-w-sm animate-in">
            <div className="flex items-center justify-between mb-4"><h2 className="font-bold" style={{ color: 'var(--text)' }}>{t.changeRole}</h2><button onClick={() => setRoleTarget(null)} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'var(--surface2)' }}><X size={14} /></button></div>
            <p className="text-sm mb-3" style={{ color: 'var(--text2)' }}>{roleTarget.fullName}</p>
            <select className="input mb-4" value={newRole} onChange={(event) => setNewRole(event.target.value as 'admin' | 'customer')}>
              <option value="customer">{t.customer}</option>
              <option value="admin">{t.admin}</option>
            </select>
            <div className="flex gap-3"><button className="btn-ghost flex-1" onClick={() => setRoleTarget(null)}>{t.cancel}</button><button className="btn-primary flex-1" onClick={submitRoleChange}>{t.save}</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
