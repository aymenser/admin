'use client'

import { useState } from 'react'
import { useApp } from '@/lib/context'
import AddModal from '@/components/AddModal'
import AuthGate from '@/components/AuthGate'
import BottomNav from '@/components/BottomNav'
import Clients from '@/components/Clients'
import Dashboard from '@/components/Dashboard'
import Orders from '@/components/Orders'
import Products from '@/components/Products'
import Settings from '@/components/Settings'
import TopBar from '@/components/TopBar'

export default function Home() {
  const { activeTab, toast } = useApp()
  const [showAdd, setShowAdd] = useState(false)

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />
      case 'orders': return <Orders />
      case 'products': return <Products />
      case 'clients': return <Clients />
      case 'settings': return <Settings />
      default: return <Dashboard />
    }
  }

  return (
    <AuthGate>
      <div className="flex flex-col h-[100dvh] min-h-[100dvh] overflow-hidden" style={{ background: 'var(--bg)' }}>
        <TopBar />
        <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain pb-24 px-4 pt-4">
          {renderTab()}
        </main>
        <BottomNav onAdd={() => setShowAdd(true)} />
        {showAdd && <AddModal onClose={() => setShowAdd(false)} />}
        {toast && (
          <div className="fixed left-4 right-4 bottom-24 z-[90] rounded-2xl px-4 py-3 text-sm font-medium shadow-2xl animate-in"
            style={{
              background: toast.type === 'error' ? 'rgba(231,76,60,0.95)' : toast.type === 'success' ? 'rgba(39,174,96,0.95)' : 'var(--surface)',
              color: toast.type === 'info' ? 'var(--text)' : '#fff',
              border: '1px solid var(--border)',
            }}>
            {toast.message}
          </div>
        )}
      </div>
    </AuthGate>
  )
}
