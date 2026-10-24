import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import api, { setTokenListener } from '../api/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('access_token'))
  const [refreshToken, setRefreshToken] = useState(() => localStorage.getItem('refresh_token'))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const userLoadedFor = useRef(null)

  const clearSession = useCallback(() => {
    setToken(null)
    setRefreshToken(null)
    setUser(null)
    userLoadedFor.current = null
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  }, [])

  const loadUser = useCallback(async (accessToken) => {
    const { data } = await api.get('/auth/moi/', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    return data
  }, [])

  // L'API peut rafraichir le token : on reflecte le nouveau token dans l'etat React.
  useEffect(() => {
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

  // Restaure la session au chargement : vérifie le token et récupère l'utilisateur.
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

    return () => { annule = true }
  }, [token, loadUser, clearSession])

  // Connexion : echappe les tokens puis charge l'utilisateur.
  const login = async (username, password) => {
    const res = await api.post('/auth/connexion/', { username, password })
    const { access, refresh } = res.data

    localStorage.setItem('access_token', access)
    localStorage.setItem('refresh_token', refresh)
    userLoadedFor.current = access
    setToken(access)
    setRefreshToken(refresh)

    try {
      setUser(await loadUser(access))
    } catch {
      setUser({ username })
    }

    return res.data
  }

  const setAuth = (access, refresh, userData) => {
    localStorage.setItem('access_token', access)
    localStorage.setItem('refresh_token', refresh)
    userLoadedFor.current = access
    setToken(access)
    setRefreshToken(refresh)
    setUser(userData)
    setLoading(false)
  }

  const logout = useCallback(() => {
    clearSession()
    window.location.href = '/connexion'
  }, [clearSession])

  const refreshAccessToken = async () => {
    if (!refreshToken) return false
    try {
      const res = await api.post('/auth/rafraichir/', { refresh: refreshToken })
      const access = res.data.access
      localStorage.setItem('access_token', access)
      userLoadedFor.current = access
      setToken(access)
      return true
    } catch {
      logout()
      return false
    }
  }

  const value = {
    token,
    user,
    loading,
    setAuth,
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