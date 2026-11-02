import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import api, { setTokenListener } from '../api/api'
import { ProfileUpdate, User } from '../types'

interface AuthContextType {
  token: string | null
  user: User | null
  loading: boolean
  isAuthenticated: boolean
  setAuth: (access: string, refresh: string, userData: User) => void
  updateProfile: (profile: ProfileUpdate) => Promise<User>
  login: (username: string, password?: string) => Promise<any>
  logout: () => void
  refreshAccessToken: () => Promise<boolean>
}

const AuthContext = createContext<AuthContextType | null>(null)

function getStoredToken(key: string): string | null {
  if (typeof window === 'undefined') return null

  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  if (navigation?.type !== 'reload') {
    sessionStorage.removeItem('access_token')
    sessionStorage.removeItem('refresh_token')
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  }

  return sessionStorage.getItem(key)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken('access_token'))
  const [refreshToken, setRefreshToken] = useState<string | null>(() => getStoredToken('refresh_token'))
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const userLoadedFor = useRef<string | null>(null)

  const clearSession = useCallback(() => {
    setToken(null)
    setRefreshToken(null)
    setUser(null)
    userLoadedFor.current = null
    sessionStorage.removeItem('access_token')
    sessionStorage.removeItem('refresh_token')
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  }, [])

  const loadUser = useCallback(async (accessToken: string): Promise<User> => {
    const { data } = await api.get('/auth/moi/', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    return data
  }, [])

  // Sync with token changes from API
  useEffect(() => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    setTokenListener((access) => {
      if (!access) {
        clearSession()
      } else {
        userLoadedFor.current = access
        setToken(access)
      }
    })
    return () => setTokenListener(null)
  }, [clearSession])

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return

      clearSession()
      if (window.location.pathname !== '/') window.location.replace('/')
    }

    window.addEventListener('pageshow', handlePageShow)
    return () => window.removeEventListener('pageshow', handlePageShow)
  }, [clearSession])

  // Restore user session on initial mount
  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    if (userLoadedFor.current === token) {
      setLoading(false)
      return
    }

    let annule = false
    loadUser(token)
      .then((data) => {
        if (annule) return
        setUser(data)
        userLoadedFor.current = token
      })
      .catch(() => {
        if (!annule) clearSession()
      })
      .finally(() => {
        if (!annule) setLoading(false)
      })

    return () => {
      annule = true
    }
  }, [token, loadUser, clearSession])

  const login = async (username: string, password?: string) => {
    const res = await api.post('/auth/connexion/', { username, password })
    const { access, refresh } = res.data

    sessionStorage.setItem('access_token', access)
    sessionStorage.setItem('refresh_token', refresh)
    userLoadedFor.current = access
    setToken(access)
    setRefreshToken(refresh)

    try {
      const userData = await loadUser(access)
      setUser(userData)
    } catch {
      setUser({ id: 1, username, email: `${username}@example.com` })
    }

    return res.data
  }

  const setAuth = (access: string, refresh: string, userData: User) => {
    sessionStorage.setItem('access_token', access)
    sessionStorage.setItem('refresh_token', refresh)
    userLoadedFor.current = access
    setToken(access)
    setRefreshToken(refresh)
    setUser(userData)
    setLoading(false)
  }

  const updateProfile = async (profile: ProfileUpdate): Promise<User> => {
    const { data } = await api.patch('/auth/moi/', profile)
    setUser(data)
    return data
  }

  const logout = useCallback(() => {
    clearSession()
    window.location.href = '/'
  }, [clearSession])

  const refreshAccessToken = async () => {
    if (!refreshToken) return false
    try {
      const res = await api.post('/auth/rafraichir/', { refresh: refreshToken })
      const access = res.data.access
      sessionStorage.setItem('access_token', access)
      userLoadedFor.current = access
      setToken(access)
      return true
    } catch {
      logout()
      return false
    }
  }

  const value: AuthContextType = {
    token,
    user,
    loading,
    setAuth,
    updateProfile,
    login,
    logout,
    refreshAccessToken,
    isAuthenticated: !!token,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider')
  }
  return context
}
