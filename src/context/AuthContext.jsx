import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../data'
import { errorMessage } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const next = await api.auth.getSession()
      setSession(next)
      return next
    } catch {
      setSession(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    api.auth
      .getSession()
      .then((next) => {
        if (active) setSession(next)
      })
      .catch(() => {
        if (active) setSession(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    const unsubscribe = api.auth.onAuthStateChange((next) => {
      if (active) setSession(next)
    })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const signIn = useCallback(
    async (credentials) => {
      const result = await api.auth.signIn(credentials)
      if (result?.user) {
        setSession(result)
        return result
      }
      const next = await refresh()
      return next
    },
    [refresh],
  )

  const signUp = useCallback(
    async (payload) => {
      const result = await api.auth.signUp(payload)
      if (result?.user) setSession(result)
      return result
    },
    [],
  )

  const signOut = useCallback(async () => {
    await api.auth.signOut()
    setSession(null)
  }, [])

  const updateProfile = useCallback(async (patch) => {
    const next = await api.auth.updateProfile(patch)
    setSession(next)
    return next
  }, [])

  const value = useMemo(() => {
    const roles = session?.roles ?? []
    return {
      session,
      user: session?.user ?? null,
      profile: session?.profile ?? null,
      roles,
      loading,
      isAuthenticated: Boolean(session?.user),
      isAdmin: roles.includes('admin'),
      isStaff: roles.includes('admin') || roles.includes('collection_officer'),
      signIn,
      signUp,
      signOut,
      refresh,
      updateProfile,
      errorMessage,
    }
  }, [session, loading, signIn, signUp, signOut, refresh, updateProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
