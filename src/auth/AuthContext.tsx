import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, setUnauthorizedHandler, tokenStore } from '../api/client'
import type { Role, User } from '../api/types'

interface AuthState {
  user: User | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export const canOperate = (role: Role) => role === 'ADMIN' || role === 'TECHNICIAN'

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const [token, setToken] = useState(tokenStore.get())

  const dropSession = useCallback(() => {
    tokenStore.clear()
    setToken(null)
    client.clear()
  }, [client])

  useEffect(() => setUnauthorizedHandler(dropSession), [dropSession])

  // Re-read the user every 30 s so a role change or removed access takes effect while the app is open.
  const me = useQuery({
    queryKey: ['me'],
    queryFn: () => api<User>('/api/auth/me/'),
    enabled: token !== null,
    refetchInterval: 30_000,
    retry: false,
  })

  const login = useCallback(
    async (username: string, password: string) => {
      const result = await api<{ token: string; user: User }>('/api/auth/login/', {
        method: 'POST',
        body: { username, password },
      })
      tokenStore.set(result.token)
      client.setQueryData(['me'], result.user)
      setToken(result.token)
    },
    [client],
  )

  const logout = useCallback(async () => {
    try {
      await api<void>('/api/auth/logout/', { method: 'POST' })
    } catch {
      // Already signed out server-side is fine.
    }
    dropSession()
  }, [dropSession])

  const value = useMemo<AuthState>(
    () => ({
      user: token ? (me.data ?? null) : null,
      loading: token !== null && me.isPending,
      login,
      logout,
    }),
    [token, me.data, me.isPending, login, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
