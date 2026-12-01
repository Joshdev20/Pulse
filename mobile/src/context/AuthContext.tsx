import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import { ApiError, api } from '@/lib/api'
import {
  getToken,
  loadCachedUser,
  loadToken,
  saveCachedUser,
  setToken as persistToken,
} from '@/lib/storage'
import type { User } from '@/lib/types'

interface AuthValue {
  user: User | null
  loading: boolean
  signIn: (username: string, password: string) => Promise<void>
  signUp: (data: {
    username: string
    email: string
    display_name: string
    password: string
  }) => Promise<void>
  signInWithToken: (token: string) => Promise<void>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  setUser: (user: User) => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const adoptSession = useCallback(async (token: string) => {
    await persistToken(token)
    const me = await api.me()
    await saveCachedUser(me)
    setUserState(me)
  }, [])

  const signIn = useCallback(
    async (username: string, password: string) => {
      const { access_token } = await api.login(username.trim(), password)
      await adoptSession(access_token)
    },
    [adoptSession],
  )

  const signInWithToken = useCallback(
    async (token: string) => {
      await adoptSession(token)
    },
    [adoptSession],
  )

  const signUp = useCallback(
    async (data: { username: string; email: string; display_name: string; password: string }) => {
      const { access_token } = await api.register({
        username: data.username.trim(),
        email: data.email.trim(),
        display_name: data.display_name.trim(),
        password: data.password,
      })
      await adoptSession(access_token)
    },
    [adoptSession],
  )

  const signOut = useCallback(async () => {
    await persistToken(null)
    await saveCachedUser(null)
    setUserState(null)
  }, [])

  const refresh = useCallback(async () => {
    if (!getToken()) return
    try {
      const me = await api.me()
      await saveCachedUser(me)
      setUserState(me)
    } catch (error) {
      // A rejected token ends the session. Anything else (offline, a 5xx, a
      // rate limit) leaves the cached profile in place.
      if (error instanceof ApiError && error.status === 401) {
        await signOut()
      }
    }
  }, [signOut])

  const setUser = useCallback((next: User) => {
    setUserState(next)
    void saveCachedUser(next)
  }, [])

  useEffect(() => {
    let active = true

    async function boot() {
      const token = await loadToken()
      if (!token) {
        if (active) setLoading(false)
        return
      }
      const cached = await loadCachedUser()
      if (cached && active) setUserState(cached)
      try {
        const me = await api.me()
        if (!active) return
        setUserState(me)
        await saveCachedUser(me)
      } catch (error) {
        if (!active) return
        if (error instanceof ApiError && error.status === 401) {
          await persistToken(null)
          await saveCachedUser(null)
          setUserState(null)
        }
        // A transient failure keeps the cached profile on screen; the next
        // authenticated request will surface the real problem.
      } finally {
        if (active) setLoading(false)
      }
    }

    void boot()
    return () => {
      active = false
    }
  }, [])

  const value = useMemo<AuthValue>(
    () => ({ user, loading, signIn, signInWithToken, signUp, signOut, refresh, setUser }),
    [user, loading, signIn, signInWithToken, signUp, signOut, refresh, setUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}
