'use client'

import { useApp, type AdminTab } from '@/lib/context'
import { LayoutDashboard, Package, Plus, Settings, ShoppingBag, Users } from 'lucide-react'

interface Props {
  onAdd: () => void
}

export default function BottomNav({ onAdd }: Props) {
  const { t, activeTab, setActiveTab } = useApp()

  const navItems: Array<{ id: AdminTab | 'add'; icon: typeof LayoutDashboard; label: string; isAdd?: boolean }> = [
    { id: 'dashboard', icon: LayoutDashboard, label: t.dashboard },
    { id: 'orders', icon: ShoppingBag, label: t.orders },
    { id: 'add', icon: Plus, label: t.add, isAdd: true },
    { id: 'products', icon: Package, label: t.products },
    { id: 'clients', icon: Users, label: t.profiles },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around px-2 pt-2 pb-safe"
      style={{
        background: 'var(--surface)',
        borderTop: '1px solid var(--border)',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
      }}>
      {navItems.map((item) => {
        if (item.isAdd) {
          return (
            <button key="add" onClick={onAdd} className="flex flex-col items-center justify-center -mt-5 transition-transform active:scale-90" style={{ outline: 'none' }}>
              <div className="w-14 h-14 rounded-full flex items-center justify-center shadow-2xl"
                style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))', boxShadow: '0 4px 20px rgba(201,169,110,0.4)' }}>
                <Plus size={28} color="#1a1614" strokeWidth={2.5} />
              </div>
              <span className="text-[10px] mt-1 font-medium" style={{ color: 'var(--accent)' }}>{item.label}</span>
            </button>
          )
        }

        const Icon = item.icon
        const isActive = activeTab === item.id
        return (
          <button key={item.id} onClick={() => setActiveTab(item.id as AdminTab)}
            className="flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all min-w-[56px]"
            style={{ color: isActive ? 'var(--accent)' : 'var(--text2)' }}>
            <div className="relative">
              <Icon size={20} strokeWidth={isActive ? 2 : 1.5} />
              {isActive && <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full" style={{ background: 'var(--accent)' }} />}
            </div>
            <span className="text-[10px] mt-1.5 font-medium leading-none">{item.label}</span>
          </button>
        )
      })}
      <button onClick={() => setActiveTab('settings')} className="absolute top-[-54px] right-4 w-10 h-10 rounded-2xl flex items-center justify-center shadow-xl md:hidden"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: activeTab === 'settings' ? 'var(--accent)' : 'var(--text2)' }}>
        <Settings size={18} />
      </button>
    </nav>
  )
}
