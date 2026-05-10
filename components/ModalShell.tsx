'use client'

import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface ModalShellProps {
  title?: string
  children: ReactNode
  onClose: () => void
  maxWidthClass?: string
}

export default function ModalShell({ title, children, onClose, maxWidthClass = 'max-w-2xl' }: ModalShellProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return undefined

    const previousBodyOverflow = document.body.style.overflow
    const previousHtmlOverflow = document.documentElement.style.overflow

    document.body.classList.add('admin-modal-open')
    document.documentElement.classList.add('admin-modal-open')
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'

    const frame = window.requestAnimationFrame(() => {
      panelRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('keydown', handleKeyDown)
      document.body.classList.remove('admin-modal-open')
      document.documentElement.classList.remove('admin-modal-open')
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousHtmlOverflow
    }
  }, [mounted, onClose])

  const modal = (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      style={{ background: 'rgba(0,0,0,0.68)', backdropFilter: 'blur(6px)' }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        className={`admin-modal-panel w-full ${maxWidthClass} p-5 shadow-2xl`}
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
      >
        {title !== undefined && (
          <div
            className="sticky top-0 z-10 flex items-center justify-between gap-3 pb-4 mb-4"
            style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}
          >
            <h2 className="font-bold leading-tight" style={{ color: 'var(--text)' }}>{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 active:scale-95"
              style={{ background: 'var(--surface2)' }}
              aria-label="Close modal"
            >
              <X size={14} style={{ color: 'var(--text2)' }} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  )

  if (!mounted) return null
  return createPortal(modal, document.body)
}
