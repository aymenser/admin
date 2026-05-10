'use client'

import { adminApi, fetchProductsWithRelations } from '@/lib/api'
import { useApp } from '@/lib/context'
import { supabase } from '@/lib/supabase'
import { AlertTriangle, Bell, Clock, LogOut, Moon, Package, RefreshCw, Settings, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'

interface AdminNotificationState {
  pendingOrders: number
  lowStock: number
  outOfStock: number
}

export default function TopBar() {
  const { t, dark, toggleDark, lang, setLang, activeTab, setActiveTab, adminProfile } = useApp()
  const [pendingCount, setPendingCount] = useState(0)
  const [panelOpen, setPanelOpen] = useState(false)
  const [panelLoading, setPanelLoading] = useState(false)
  const [notifications, setNotifications] = useState<AdminNotificationState>({ pendingOrders: 0, lowStock: 0, outOfStock: 0 })

  async function refreshQuickCount() {
    adminApi.fetchOrders('pending')
      .then((orders) => setPendingCount(orders.length))
      .catch(() => setPendingCount(0))
  }

  async function loadNotifications() {
    setPanelLoading(true)
    try {
      const [pendingOrders, products] = await Promise.all([
        adminApi.fetchOrders('pending').catch(() => []),
        fetchProductsWithRelations().catch(() => []),
      ])

      const variants = products.flatMap((product) => product.variants || [])
      const lowStock = variants.filter((variant) => Number(variant.stockQuantity || 0) > 0 && Number(variant.stockQuantity || 0) <= 5).length
      const outOfStock = variants.filter((variant) => Number(variant.stockQuantity || 0) <= 0).length

      setNotifications({ pendingOrders: pendingOrders.length, lowStock, outOfStock })
      setPendingCount(pendingOrders.length)
    } finally {
      setPanelLoading(false)
    }
  }

  useEffect(() => {
    refreshQuickCount()
    const intervalId = window.setInterval(refreshQuickCount, 30000)
    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    if (panelOpen) loadNotifications()
  }, [panelOpen])

  const tabTitles: Record<string, string> = {
    dashboard: t.dashboard,
    orders: t.orders,
    products: t.products,
    clients: t.profiles,
    settings: t.settings,
  }

  async function logout() {
    await supabase.auth.signOut().catch(() => undefined)
    window.location.replace(`${process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:5500'}/?logoutStorefront=1`)
  }

  const notificationTotal = notifications.pendingOrders + notifications.lowStock + notifications.outOfStock
  const badgeCount = panelOpen ? notificationTotal : pendingCount

  return (
    <>
      <header className="flex items-center justify-between px-4 pt-4 pb-3 border-b flex-shrink-0" style={{ borderColor: 'var(--border)', background: 'var(--bg)' }}>
        <div className="min-w-0">
          <div className="text-xs font-medium truncate" style={{ color: 'var(--accent)', fontFamily: 'Cormorant Garamond, serif' }}>
            Moodly {adminProfile?.email ? `· ${adminProfile.email}` : ''}
          </div>
          <h1 className="text-lg font-semibold leading-tight" style={{ color: 'var(--text)' }}>{tabTitles[activeTab] || t.dashboard}</h1>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => setLang(lang === 'ar' ? 'fr' : 'ar')} className="text-xs px-2.5 py-1.5 rounded-lg font-medium transition-all"
            style={{ background: 'var(--surface2)', color: 'var(--text2)', border: '1px solid var(--border)' }}>
            {lang === 'ar' ? 'FR' : 'عر'}
          </button>
          <button onClick={toggleDark} className="w-9 h-9 rounded-lg flex items-center justify-center transition-all" style={{ background: 'var(--surface2)', color: 'var(--text2)' }} aria-label={dark ? t.lightMode : t.darkMode}>
            {dark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button onClick={() => setActiveTab('settings')} className="w-9 h-9 rounded-lg flex items-center justify-center transition-all" style={{ background: 'var(--surface2)', color: 'var(--text2)' }} aria-label={t.settings}>
            <Settings size={15} />
          </button>
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="w-9 h-9 rounded-lg flex items-center justify-center relative transition-all"
            style={{ background: 'var(--surface2)', color: 'var(--text2)' }}
            aria-label={t.notifications}
          >
            <Bell size={15} />
            {badgeCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 rounded-full px-1 text-[10px] font-bold flex items-center justify-center" style={{ background: 'var(--accent)', color: '#1a1614' }}>
                {badgeCount > 9 ? '9+' : badgeCount}
              </span>
            )}
          </button>
          <button onClick={logout} className="w-9 h-9 rounded-lg flex items-center justify-center transition-all" style={{ background: 'rgba(231,76,60,0.1)', color: 'var(--danger)' }} aria-label={t.logout}>
            <LogOut size={15} />
          </button>
        </div>
      </header>

      {panelOpen && (
        <div className="admin-modal-backdrop z-[70]" style={{ background: 'rgba(0,0,0,0.58)', backdropFilter: 'blur(6px)' }} onClick={(event) => event.target === event.currentTarget && setPanelOpen(false)}>
          <div className="admin-modal-panel w-full max-w-md p-5 animate-in" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 pb-4 mb-4" style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
              <div>
                <h2 className="font-bold" style={{ color: 'var(--text)' }}>{t.notifications}</h2>
                <p className="text-xs" style={{ color: 'var(--text2)' }}>{panelLoading ? t.loading : `${notificationTotal} ${t.notifications.toLowerCase()}`}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={loadNotifications} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'var(--surface2)' }} aria-label="Refresh notifications">
                  <RefreshCw size={14} className={panelLoading ? 'animate-spin' : ''} style={{ color: 'var(--text2)' }} />
                </button>
                <button type="button" onClick={() => setPanelOpen(false)} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'var(--surface2)' }} aria-label="Close notifications">
                  <X size={14} style={{ color: 'var(--text2)' }} />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => { setActiveTab('orders'); setPanelOpen(false) }}
                className="card w-full p-4 flex items-center justify-between gap-3 text-start active:scale-[0.98] transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(243,156,18,0.15)' }}>
                    <Clock size={18} style={{ color: 'var(--warning)' }} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{t.newOrders}</p>
                    <p className="text-xs" style={{ color: 'var(--text2)' }}>{t.pendingOrders}</p>
                  </div>
                </div>
                <span className="text-lg font-bold" style={{ color: 'var(--accent)', fontFamily: 'Cormorant Garamond, serif' }}>{notifications.pendingOrders}</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('products'); setPanelOpen(false) }}
                className="card w-full p-4 flex items-center justify-between gap-3 text-start active:scale-[0.98] transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(231,76,60,0.12)' }}>
                    <Package size={18} style={{ color: 'var(--danger)' }} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{t.outOfStock}</p>
                    <p className="text-xs" style={{ color: 'var(--text2)' }}>{t.products}</p>
                  </div>
                </div>
                <span className="text-lg font-bold" style={{ color: 'var(--danger)', fontFamily: 'Cormorant Garamond, serif' }}>{notifications.outOfStock}</span>
              </button>

              <button
                type="button"
                onClick={() => { setActiveTab('products'); setPanelOpen(false) }}
                className="card w-full p-4 flex items-center justify-between gap-3 text-start active:scale-[0.98] transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(243,156,18,0.15)' }}>
                    <AlertTriangle size={18} style={{ color: 'var(--warning)' }} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{t.lowStock}</p>
                    <p className="text-xs" style={{ color: 'var(--text2)' }}>{t.products}</p>
                  </div>
                </div>
                <span className="text-lg font-bold" style={{ color: 'var(--warning)', fontFamily: 'Cormorant Garamond, serif' }}>{notifications.lowStock}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
