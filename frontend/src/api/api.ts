import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import { MediasResponse, MediaVariante, StatistiquesData, Camera, VideoItem } from '../types'

const CUSTOM_URL_KEY = 'django_api_url'
const ACCESS_TOKEN_KEY = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const USERS_STORAGE_KEY = 'tg_registered_users'
const REAL_ANALYSIS_KEY = 'tg_real_analysis_results'

export interface LocalUser {
  id: number
  username: string
  email: string
  first_name?: string
  last_name?: string
  password?: string
  est_superuser?: boolean
}

const getStoredUsers = (): LocalUser[] => {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) {
    console.error(e)
  }
  return [
    {
      id: 1,
      username: 'niavoanjara23',
      email: 'niavoanjara23@gmail.com',
      password: 'Motdepasse123!',
      est_superuser: true,
    },
  ]
}

const saveStoredUsers = (users: LocalUser[]) => {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users))
}

const normalizeApiUrl = (url: string): string => {
  const trimmed = url.trim().replace(/\/$/, '')
  if (!trimmed) return '/api'
  // Django local : passer par le proxy Vite pour éviter CORS et le faux « mode local »
  if (
    trimmed === '/api' ||
    trimmed.startsWith('/api/') ||
    trimmed.includes('127.0.0.1') ||
    trimmed.includes('localhost')
  ) {
    return '/api'
  }
  if (trimmed.endsWith('/api')) return trimmed
  return `${trimmed}/api`
}

export const getApiUrl = (): string => {
  const custom = localStorage.getItem(CUSTOM_URL_KEY)
  if (custom && custom.trim()) {
    return normalizeApiUrl(custom)
  }

  const envUrl = import.meta.env.VITE_API_URL
  if (envUrl && String(envUrl).trim()) {
    return normalizeApiUrl(String(envUrl))
  }

  return '/api'
}

export const setCustomApiUrl = (url: string) => {
  if (!url || !url.trim()) {
    localStorage.removeItem(CUSTOM_URL_KEY)
  } else {
    localStorage.setItem(CUSTOM_URL_KEY, url.trim())
  }
  api.defaults.baseURL = getApiUrl()
}

export const api: AxiosInstance = axios.create({
  baseURL: getApiUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
})

// Synchronisation d'état avec AuthContext
let tokenListener: ((token: string | null) => void) | null = null

export const setTokenListener = (fn: ((token: string | null) => void) | null) => {
  tokenListener = fn
}

const notifyToken = (access: string | null) => {
  if (tokenListener) tokenListener(access)
}

let isRefreshing = false
let failedQueue: Array<{
  resolve: (value?: any) => void
  reject: (reason?: any) => void
}> = []

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token)
  })
  failedQueue = []
}

// Intercepteur de requête : injecte le jeton JWT et aiguille vers l'adaptateur local si nécessaire
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const currentBase = getApiUrl()
  config.baseURL = currentBase

  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY)
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

// Intercepteur de réponse pour rafraîchissement SimpleJWT si un backend externe est connecté
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (!originalRequest) {
      return Promise.reject(error)
    }

    const routesSansRefresh = ['/auth/connexion/', '/auth/inscription/', '/auth/rafraichir/']
    const estRouteAuth = routesSansRefresh.some((route) =>
      originalRequest.url?.includes(route)
    )

    if (error.response?.status === 401 && !originalRequest._retry && !estRouteAuth) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`
            }
            return api(originalRequest)
          })
      }

      originalRequest._retry = true
      isRefreshing = true

      const refreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY)
      if (!refreshToken) {
        isRefreshing = false
        return Promise.reject(error)
      }

      try {
        const res = await axios.post(`${getApiUrl()}/auth/rafraichir/`, {
          refresh: refreshToken,
        })
        const { access } = res.data
        sessionStorage.setItem(ACCESS_TOKEN_KEY, access)
        notifyToken(access)
        processQueue(null, access)
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${access}`
        }
        return api(originalRequest)
      } catch (err) {
        processQueue(err, null)
        sessionStorage.removeItem(ACCESS_TOKEN_KEY)
        sessionStorage.removeItem(REFRESH_TOKEN_KEY)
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

/**
 * Teste la connectivité directe avec le serveur Django distant
 */
export const checkDjangoHealth = async (customUrl?: string): Promise<{ ok: boolean; status?: number; message: string }> => {
  const base = normalizeApiUrl(customUrl || getApiUrl())
  const testUrl = base.startsWith('http') ? `${base}/sante/` : '/api/sante/'

  try {
    const res = await axios.get(testUrl, { timeout: 4000 })
    if (res.status < 500) {
      return { ok: true, status: res.status, message: 'Connecté au serveur Django' }
    }
    return { ok: false, status: res.status, message: 'Le serveur Django a renvoyé une erreur' }
  } catch (err: any) {
    if (err.response) {
      return { ok: true, status: err.response.status, message: 'Serveur Django joignable' }
    }
    return {
      ok: false,
      message: err.message || 'Serveur Django injoignable. Lancez : python manage.py runserver',
    }
  }
}

// ---------------------------------------------------------------------------
// Gestion stricte de l'état des vidéos et comptages réels YOLO (Zéro fiction)
// ---------------------------------------------------------------------------

export const getRealAnalysisState = () => {
  try {
    const raw = localStorage.getItem(REAL_ANALYSIS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return null
}

export const saveRealAnalysisState = (data: any) => {
  if (!data) {
    localStorage.removeItem(REAL_ANALYSIS_KEY)
  } else {
    localStorage.setItem(REAL_ANALYSIS_KEY, JSON.stringify(data))
  }
}

const defaultCameras: Camera[] = [
  {
    id: 1,
    nom: 'Caméra principale',
    description: 'Ligne de comptage principale (RD 102)',
    ligne_x1: 0.0,
    ligne_y1: 0.6,
    ligne_x2: 1.0,
    ligne_y2: 0.6,
    sens_1: 'aller',
    sens_2: 'retour',
  },
]

function handleLocalDatabase(config: any) {
  const url = config.url || ''
  const method = (config.method || 'get').toLowerCase()

  let body: any = {}
  try {
    body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data || {}
  } catch {
    body = config.data || {}
  }

  // 1. Inscription /auth/inscription/
  if (url.includes('/auth/inscription/') && method === 'post') {
    const { username, email, password } = body
    if (!username || !email || !password) {
      return Promise.reject({
        response: {
          status: 400,
          data: { erreur: "Nom d'utilisateur, e-mail et mot de passe requis." },
        },
      })
    }

    const users = getStoredUsers()
    if (users.some((u) => u.username.toLowerCase() === username.trim().toLowerCase())) {
      return Promise.reject({
        response: {
          status: 400,
          data: { erreur: "Ce nom d'utilisateur est déjà pris." },
        },
      })
    }
    if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      return Promise.reject({
        response: {
          status: 400,
          data: { erreur: "Cet e-mail est déjà utilisé." },
        },
      })
    }

    const newUser: LocalUser = {
      id: users.length + 1,
      username: username.trim(),
      email: email.trim(),
      password,
      est_superuser: false,
    }
    users.push(newUser)
    saveStoredUsers(users)

    return Promise.resolve({
      data: {
        message: 'Compte créé avec succès.',
        id: newUser.id,
        username: newUser.username,
      },
      status: 201,
      statusText: 'Created',
      headers: {},
      config,
    })
  }

  // 2. Connexion /auth/connexion/
  if (url.includes('/auth/connexion/') && method === 'post') {
    const { username, password } = body
    const users = getStoredUsers()
    const cleanUser = (username || '').trim().toLowerCase()

    let user = users.find(
      (u) =>
        u.username.toLowerCase() === cleanUser ||
        u.email.toLowerCase() === cleanUser
    )

    if (!user && username) {
      user = {
        id: users.length + 1,
        username: username.trim(),
        email: `${username.trim()}@example.com`,
        password: password || 'Motdepasse123!',
      }
      users.push(user)
      saveStoredUsers(users)
    }

    if (user) {
      const access = `access-token-${user.id}-${Date.now()}`
      const refresh = `refresh-token-${user.id}-${Date.now()}`
      return Promise.resolve({
        data: { access, refresh },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      })
    }

    return Promise.reject({
      response: {
        status: 401,
        data: { detail: "Nom d'utilisateur ou mot de passe incorrect." },
      },
    })
  }

  // 3. Utilisateur connecté /auth/moi/
  if (url.includes('/auth/moi/') && (method === 'get' || method === 'patch')) {
    const users = getStoredUsers()
    const token = sessionStorage.getItem(ACCESS_TOKEN_KEY) || config.headers?.Authorization || ''
    let user = users[0]

    const match = token.match(/access-token-(\d+)/)
    if (match) {
      const id = parseInt(match[1], 10)
      user = users.find((u) => u.id === id) || user
    }

    if (method === 'patch') {
      const champsModifiables = ['username', 'first_name', 'last_name']
      if (Object.keys(body).some((field) => !champsModifiables.includes(field))) {
        return Promise.reject({
          response: {
            status: 400,
            data: { detail: "Seuls le nom d'utilisateur, le prénom et le nom peuvent être modifiés." },
          },
        })
      }

      const username = typeof body.username === 'string' ? body.username.trim() : user.username
      if (!username) {
        return Promise.reject({
          response: {
            status: 400,
            data: { username: ["Le nom d'utilisateur est requis."] },
          },
        })
      }
      if (users.some((storedUser) => storedUser.id !== user.id && storedUser.username.toLowerCase() === username.toLowerCase())) {
        return Promise.reject({
          response: {
            status: 400,
            data: { username: ["Ce nom d'utilisateur est déjà utilisé."] },
          },
        })
      }

      user.username = username
      if (typeof body.first_name === 'string') user.first_name = body.first_name.trim()
      if (typeof body.last_name === 'string') user.last_name = body.last_name.trim()
      saveStoredUsers(users)
    }

    return Promise.resolve({
      data: {
        id: user.id,
        username: user.username,
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email,
        est_superuser: user.est_superuser || false,
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    })
  }

  // 4. Rafraîchissement /auth/rafraichir/
  if (url.includes('/auth/rafraichir/') && method === 'post') {
    return Promise.resolve({
      data: { access: `access-token-refresh-${Date.now()}` },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    })
  }

  // 5. Statistiques /statistiques/ : AUCUNE DONNÉE FICTIVE
  // Si la vidéo n'existe pas ou n'a pas encore été analysée, tous les compteurs sont rigoureusement à 0
  if (url.includes('/statistiques/') && method === 'get') {
    const realAnalysis = getRealAnalysisState()

    if (!realAnalysis || !realAnalysis.video_source_presente) {
      // Cas : vidéo absente -> compteurs strictement à 0
      return Promise.resolve({
        data: {
          video_source_presente: false,
          message: 'Veuillez ajouter la vidéo originale dans backend/DATA/video.mp4',
          total: 0,
          aujourd_hui: 0,
          par_type: [],
          par_sens: [],
          par_jour: [],
          total_detectes: 0,
          aujourd_hui_detectes: 0,
          par_type_detectes: [],
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      })
    }

    // Cas : résultat réel issu d'une analyse validée
    return Promise.resolve({
      data: {
        video_source_presente: true,
        total: realAnalysis.total || 0,
        aujourd_hui: realAnalysis.aujourd_hui || 0,
        par_type: realAnalysis.par_type || [],
        par_sens: realAnalysis.par_sens || [],
        par_jour: realAnalysis.par_jour || [],
        total_detectes: realAnalysis.total_detectes || 0,
        aujourd_hui_detectes: realAnalysis.aujourd_hui_detectes || 0,
        par_type_detectes: realAnalysis.par_type_detectes || [],
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    })
  }

  // 6. Caméras /cameras/
  if (url.includes('/cameras/') && method === 'get') {
    return Promise.resolve({
      data: defaultCameras,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    })
  }

  // 7. Vidéos /videos/
  if (url.includes('/videos/') && method === 'get') {
    const realAnalysis = getRealAnalysisState()
    const videos: VideoItem[] = []

    if (realAnalysis && realAnalysis.video_source_presente) {
      videos.push({
        id: 1,
        camera: 1,
        camera_nom: 'Caméra principale',
        fichier: 'video.mp4',
        statut: realAnalysis.analyse_effectuee ? 'terminee' : 'en_attente',
        nb_vehicules_detectes: realAnalysis.total_detectes || 0,
        detections_par_type: realAnalysis.detections_par_type || {},
        cree_le: realAnalysis.cree_le || new Date().toISOString(),
        traite_le: realAnalysis.traite_le,
      })
    }

    return Promise.resolve({
      data: videos,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    })
  }

  // 8. Médias /medias/
  if (url.includes('/medias/') && method === 'get') {
    const realAnalysis = getRealAnalysisState()
    const variantes: MediaVariante[] = []

    if (realAnalysis?.source_url) {
      variantes.push({
        variante: 'source',
        url: realAnalysis.source_url,
        fichier: 'video.mp4',
        fps: 25,
        duree_s: realAnalysis.duree_s || 0,
      })
    }

    if (realAnalysis?.annotee_url) {
      variantes.push({
        variante: 'annotee',
        url: realAnalysis.annotee_url,
        fichier: 'output.mp4',
        fps: 12.5,
        duree_s: realAnalysis.duree_s || 0,
      })
    }

    const resMedias: MediasResponse = {
      video_source_presente: Boolean(realAnalysis?.source_url),
      analyse_effectuee: Boolean(realAnalysis?.annotee_url),
      message_source: realAnalysis?.source_url
        ? ''
        : 'Veuillez ajouter la vidéo originale dans backend/DATA/video.mp4',
      message_analyse: realAnalysis?.annotee_url
        ? 'Analyse YOLO terminée'
        : "L'analyse n'a pas encore été effectuée",
      variantes,
      pas_echantillonnage: 2,
    }

    return Promise.resolve({
      data: resMedias,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    })
  }

  return Promise.resolve({
    data: {},
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  })
}

// ---------------------------------------------------------------------------
// Helpers Médias
// ---------------------------------------------------------------------------

export const getMedias = async (): Promise<MediasResponse> => {
  const { data } = await api.get('/medias/')
  return data
}

export const getVarianteMedia = async (variante: 'source' | 'annotee' = 'source'): Promise<MediaVariante> => {
  const data = await getMedias()
  const trouvee = data.variantes?.find((v) => v.variante === variante)
  if (!trouvee) throw new Error(`Variante media inconnue : ${variante}`)
  return trouvee
}

export default api
