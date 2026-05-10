'use client'

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { translations, type Lang, type T } from './i18n'
import type { Profile } from './types'

export type AdminTab = 'dashboard' | 'orders' | 'products' | 'clients' | 'settings'
export type SettingsSection = 'categories' | 'promo' | 'reviews'

interface ToastState {
  type: 'success' | 'error' | 'info'
  message: string
}

interface AppContextType {
  lang: Lang
  setLang: (l: Lang) => void
  t: T
  dark: boolean
  toggleDark: () => void
  activeTab: AdminTab
  setActiveTab: (tab: AdminTab) => void
  settingsSection: SettingsSection
  setSettingsSection: (section: SettingsSection) => void
  adminProfile: Profile | null
  setAdminProfile: (profile: Profile | null) => void
  toast: ToastState | null
  notify: (message: string, type?: ToastState['type']) => void
}

const AppContext = createContext<AppContextType | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ar')
  const [dark, setDark] = useState(true)
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard')
  const [settingsSection, setSettingsSection] = useState<SettingsSection>('categories')
  const [adminProfile, setAdminProfile] = useState<Profile | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    const savedLang = localStorage.getItem('moodly-admin-lang') as Lang | null
    const savedDark = localStorage.getItem('moodly-admin-dark')
    if (savedLang === 'ar' || savedLang === 'fr') setLangState(savedLang)
    if (savedDark !== null) setDark(savedDark === 'true')
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.lang = lang
  }, [dark, lang])

  const setLang = (next: Lang) => {
    setLangState(next)
    localStorage.setItem('moodly-admin-lang', next)
  }

  const toggleDark = () => {
    setDark((current) => {
      const next = !current
      localStorage.setItem('moodly-admin-dark', String(next))
      return next
    })
  }

  const notify = (message: string, type: ToastState['type'] = 'info') => {
    setToast({ message, type })
    window.setTimeout(() => setToast(null), 3200)
  }

  const value = useMemo<AppContextType>(() => ({
    lang,
    setLang,
    t: translations[lang],
    dark,
    toggleDark,
    activeTab,
    setActiveTab,
    settingsSection,
    setSettingsSection,
    adminProfile,
    setAdminProfile,
    toast,
    notify,
  }), [lang, dark, activeTab, settingsSection, adminProfile, toast])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
