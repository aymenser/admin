'use client'

import { adminApi, fetchProductsWithRelations } from '@/lib/api'
import { useApp } from '@/lib/context'
import { formatDate, formatMoney, getStock } from '@/lib/format'
import type { Order, Product } from '@/lib/types'
import { AlertTriangle, Clock, ShoppingBag, TrendingUp, Users } from 'lucide-react'
import { useEffect, useState } from 'react'

interface Stats {
  totalSales: number
  totalOrders: number
  totalClients: number
  pendingOrders: number
  todaySales: number
}

export default function Dashboard() {
  const { t, lang } = useApp()
  const [stats, setStats] = useState<Stats | null>(null)
  const [recentOrders, setRecentOrders] = useState<Order[]>([])
  const [lowStock, setLowStock] = useState<{ product: string; variant: string; qty: number }[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true

    async function load() {
      setLoading(true)
      try {
        const [orders, profiles, products] = await Promise.all([
          adminApi.fetchOrders(),
          adminApi.fetchProfiles(),
          fetchProductsWithRelations(),
        ])

        if (!alive) return

        const today = new Date().toISOString().slice(0, 10)
        const realOrders = orders.filter((order) => order.status !== 'pending')
        const todayOrders = realOrders.filter((order) => (order.createdAt || '').slice(0, 10) === today)
        const customers = profiles.filter((profile) => String(profile.role || '').toLowerCase() !== 'admin')

        setStats({
          totalSales: realOrders.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0),
          totalOrders: realOrders.length,
          totalClients: customers.length,
          pendingOrders: orders.filter((order) => order.status === 'pending').length,
          todaySales: todayOrders.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0),
        })

        setRecentOrders([...realOrders].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()).slice(0, 5))

        const stockRows = products.flatMap((product: Product) => (product.variants || []).map((variant) => ({
          product: product.name,
          variant: `${variant.size || '—'} / ${variant.color || '—'}`,
          qty: Number(variant.stockQuantity || 0),
        })))
        setLowStock(stockRows.filter((row) => row.qty <= 5).sort((a, b) => a.qty - b.qty).slice(0, 6))
      } finally {
        if (alive) setLoading(false)
      }
    }

    load()
    const intervalId = window.setInterval(load, 30000)
    return () => {
      alive = false
      window.clearInterval(intervalId)
    }
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
      </div>
    )
  }

  const statCards = [
    { label: t.totalSales, value: formatMoney(stats?.totalSales, t.da), icon: TrendingUp, color: 'var(--accent)' },
    { label: t.totalOrders, value: stats?.totalOrders || 0, icon: ShoppingBag, color: 'var(--info)' },
    { label: t.totalClients, value: stats?.totalClients || 0, icon: Users, color: 'var(--success)' },
    { label: t.pendingOrders, value: stats?.pendingOrders || 0, icon: Clock, color: 'var(--warning)' },
  ]

  const statusLabel = (status: string) => ({
    pending: t.pending,
    confirmed: t.confirmed,
    paid: t.paid,
    shipped: t.shipped,
    delivered: t.delivered,
    cancelled: t.cancelled,
  }[status] || status)

  return (
    <div className="space-y-5 animate-in">
      <div className="rounded-2xl p-4 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #2d2318 0%, #3d3020 100%)', border: '1px solid rgba(201,169,110,0.2)' }}>
        <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle at 80% 50%, var(--accent) 0%, transparent 60%)' }} />
        <p className="text-xs font-medium mb-1" style={{ color: 'rgba(201,169,110,0.7)' }}>{t.todaySales}</p>
        <p className="text-3xl font-bold" style={{ color: 'var(--accent)', fontFamily: 'Cormorant Garamond, serif' }}>
          {formatMoney(stats?.todaySales, t.da)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {statCards.map((card, index) => (
          <div key={index} className="card p-4 space-y-2">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: `${card.color}18` }}>
              <card.icon size={16} style={{ color: card.color }} />
            </div>
            <p className="text-2xl font-bold" style={{ color: 'var(--text)', fontFamily: 'Cormorant Garamond, serif' }}>{card.value}</p>
            <p className="text-xs" style={{ color: 'var(--text2)' }}>{card.label}</p>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <h3 className="font-semibold text-sm mb-3" style={{ color: 'var(--text)' }}>{t.recentOrders}</h3>
        <div className="space-y-3">
          {recentOrders.length === 0 && <p className="text-center text-sm py-4" style={{ color: 'var(--text2)' }}>{t.noData}</p>}
          {recentOrders.map((order) => (
            <div key={order.id} className="flex items-center justify-between py-2 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>{order.user?.fullName || '—'}</p>
                <p className="text-xs" style={{ color: 'var(--text2)' }}>{formatDate(order.createdAt, lang === 'ar' ? 'ar-DZ' : 'fr-FR')}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium status-${order.status}`}>{statusLabel(String(order.status))}</span>
                <span className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>{formatMoney(order.totalPrice, t.da)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {lowStock.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={15} style={{ color: 'var(--warning)' }} />
            <h3 className="font-semibold text-sm" style={{ color: 'var(--text)' }}>{t.lowStock}</h3>
          </div>
          <div className="space-y-2">
            {lowStock.map((item, index) => (
              <div key={`${item.product}-${index}`} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>{item.product}</p>
                  <p className="text-xs" style={{ color: 'var(--text2)' }}>{item.variant}</p>
                </div>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: item.qty === 0 ? 'rgba(231,76,60,0.15)' : 'rgba(243,156,18,0.15)', color: item.qty === 0 ? 'var(--danger)' : 'var(--warning)' }}>
                  {item.qty === 0 ? t.outOfStock : item.qty}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
