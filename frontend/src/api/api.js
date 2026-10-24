import axios from 'axios'

// Par defaut on utilise le proxy Vite ("/api" -> http://localhost:8000/api),
// ce qui evite les requetes cross-origin. VITE_API_URL permet de surcharger.
const API_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Callback enregistre par l'AuthContext pour rester synchronise avec l'etat React.
let tokenListener = null

export const setTokenListener = (fn) => {
  tokenListener = fn
}

const notifyToken = (access) => {
  if (tokenListener) tokenListener(access)
}

let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token)
  })
  failedQueue = []
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // On ne tente pas de rafraichir sur les routes d'authentification elles-memes
    // (connexion / inscription / rafraichir) pour eviter une boucle infinie.
    const routesSansRefresh = ['/auth/connexion/', '/auth/inscription/', '/auth/rafraichir/']
    const estRouteAuth = routesSansRefresh.some((route) =>
      originalRequest?.url?.includes(route)
    )

    if (error.response?.status === 401 && !originalRequest._retry && !estRouteAuth) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            return api(originalRequest)
          })
      }

      originalRequest._retry = true
      isRefreshing = true

      const refreshToken = localStorage.getItem('refresh_token')

      try {
        const res = await axios.post(`${API_URL}/auth/rafraichir/`, {
          refresh: refreshToken,
        })
        const { access } = res.data
        localStorage.setItem('access_token', access)
        notifyToken(access)
        processQueue(null, access)
        originalRequest.headers.Authorization = `Bearer ${access}`
        return api(originalRequest)
      } catch (err) {
        processQueue(err, null)
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        notifyToken(null)
        window.location.href = '/connexion'
        return Promise.reject(err)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

// ---------------------------------------------------------------------------
// Medias
// ---------------------------------------------------------------------------

/**
 * Liste des videos diffusables (source + version annotee).
 *
 * Chaque variante renvoie une URL signee : une balise <video> n'envoie pas
 * l'en-tete Authorization du JWT, l'URL signee remplace donc ce controle.
 */
export const getMedias = async () => {
  const { data } = await api.get('/medias/')
  return data
}

/**
 * Variante demandee (par defaut "source").
 */
export const getVarianteMedia = (variante = 'source') =>
  getMedias().then((data) => {
    const trouvee = data.variantes?.find((v) => v.variante === variante)
    if (!trouvee) throw new Error(`Variante media inconnue : ${variante}`)
    return trouvee
  })

export default api