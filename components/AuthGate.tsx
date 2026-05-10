'use client'

import { adminApi } from '@/lib/api'
import { useApp } from '@/lib/context'
import { supabase } from '@/lib/supabase'
import { useEffect, useState } from 'react'

const STOREFRONT_LOGOUT_URL = `${process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:5500'}/?logoutStorefront=1`

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { t, setAdminProfile } = useApp()
  const [state, setState] = useState<'checking' | 'allowed'>('checking')

  function goToStorefrontLogout() {
    window.location.replace(STOREFRONT_LOGOUT_URL)
  }

  async function importSessionFromUrlHash() {
    const hash = window.location.hash.replace(/^#/, '')
    const params = new URLSearchParams(hash)

    const accessToken = params.get('access_token')
    const refreshToken = params.get('refresh_token')

    if (!accessToken || !refreshToken) return

    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    })

    // Remove tokens from the address bar after importing them.
    window.history.replaceState({}, document.title, window.location.pathname)

    if (error) throw error
  }

  useEffect(() => {
    let alive = true

    async function checkAdmin() {
      try {
        await importSessionFromUrlHash()

        const { data } = await supabase.auth.getSession()
        const email = data.session?.user?.email

        if (!email) {
          goToStorefrontLogout()
          return
        }

        const profile = await adminApi.fetchProfileByEmail(email)

        if (String(profile.role || '').toLowerCase() !== 'admin') {
          await supabase.auth.signOut().catch(() => undefined)
          goToStorefrontLogout()
          return
        }

        if (!alive) return

        setAdminProfile(profile)
        setState('allowed')
      } catch (error) {
        console.error('Admin auth error:', error instanceof Error ? error.message : t.error)
        await supabase.auth.signOut().catch(() => undefined)
        goToStorefrontLogout()
      }
    }

    checkAdmin()

    return () => {
      alive = false
    }
  }, [setAdminProfile, t.error])

  if (state === 'checking') {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: 'var(--bg)' }}
      >
        <div
          className="w-7 h-7 rounded-full border-2 animate-spin"
          style={{
            borderColor: 'var(--accent)',
            borderTopColor: 'transparent',
          }}
        />
      </div>
    )
  }

  return <>{children}</>
}
