'use client'

import { useApp } from '@/lib/context'
import { Layers, Package, ShoppingBag, Star, Tag } from 'lucide-react'
import ModalShell from './ModalShell'

interface Props {
  onClose: () => void
}

export default function AddModal({ onClose }: Props) {
  const { t, setActiveTab, setSettingsSection } = useApp()

  const options = [
    { icon: Package, label: t.addProduct, color: 'var(--accent)', action: () => setActiveTab('products') },
    { icon: Tag, label: t.addPromo, color: 'var(--info)', action: () => { setSettingsSection('promo'); setActiveTab('settings') } },
    { icon: Layers, label: t.addCategory, color: 'var(--success)', action: () => { setSettingsSection('categories'); setActiveTab('settings') } },
    { icon: Star, label: t.addReview, color: 'var(--warning)', action: () => { setSettingsSection('reviews'); setActiveTab('settings') } },
    { icon: ShoppingBag, label: t.orders, color: 'var(--danger)', action: () => setActiveTab('orders') },
  ]

  return (
    <ModalShell title={t.add} onClose={onClose} maxWidthClass="max-w-md">
      <div className="grid grid-cols-2 gap-3">
        {options.map((opt, index) => (
          <button
            key={index}
            type="button"
            onClick={() => { opt.action(); onClose() }}
            className="p-4 rounded-2xl flex flex-col items-center gap-3 transition-all active:scale-95 min-h-[118px]"
            style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
          >
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: `${opt.color}18` }}>
              <opt.icon size={22} style={{ color: opt.color }} />
            </div>
            <span className="text-sm font-medium text-center leading-tight" style={{ color: 'var(--text)' }}>{opt.label}</span>
          </button>
        ))}
      </div>
    </ModalShell>
  )
}
