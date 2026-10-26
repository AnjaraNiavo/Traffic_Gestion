import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api, { checkDjangoHealth } from '../api/api'
import { MapContainer, TileLayer, Circle, CircleMarker } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import {
  Compass, Video as VideoIcon, BarChart3, BarChart2, History, Menu, X, RefreshCw, LayoutDashboard,
  Loader2, Map, MapPin, Layers, TrendingUp, Activity, Gauge,
  Calendar, Clock, AlertTriangle, CheckCircle, Download, ExternalLink,
  Wifi, WifiOff, Search, Filter, LogOut, Play
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  CartesianGrid, ReferenceLine, PieChart, Pie, Cell, LineChart, Line
} from 'recharts'
import {
  Camera, VideoItem, StatistiquesData, TypeCount, SensCount, JourStat, Passage
} from '../types'

type TrafficLevel = 'fluide' | 'dense' | 'congestionne' | 'inconnu'
type PassageLecture = Pick<Passage, 'temps_s' | 'type' | 'sens'>

// Modifier ces coordonnées pour placer la caméra sur le site déployé.
const CAMERA_POSITION: [number, number] = [-18.8792, 47.5079]
const SEUILS_CONGESTION = { fluide: 40, moderee: 80 }

export default function TableauDeBord() {
  const { isAuthenticated, user, logout } = useAuth()
  const navigate = useNavigate()

  const [jours, setJours] = useState<string>('7')
  const [cameraId, setCameraId] = useState<string>('')
  const [cameras, setCameras] = useState<Camera[]>([])
  const [stats, setStats] = useState<StatistiquesData | null>(null)
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [passagesVideo, setPassagesVideo] = useState<PassageLecture[]>([])
  const [tempsLecture, setTempsLecture] = useState(0)
  const [videoSourceIntrouvable, setVideoSourceIntrouvable] = useState(false)
  const [videoAnalyseeIntrouvable, setVideoAnalyseeIntrouvable] = useState(false)
  const videoSourceRef = useRef<HTMLVideoElement>(null)
  const videoAnalyseeRef = useRef<HTMLVideoElement>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeSection, setActiveSection] = useState<'carte' | 'video' | 'stats' | 'historique' | 'quartier'>('carte')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [connexionError, setConnexionError] = useState<string | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [djangoOnline, setDjangoOnline] = useState<boolean | null>(null)

  const statutCouleur = (statut: string) => {
    switch (statut) {
      case 'analyse':
      case 'en_cours': return 'bg-[var(--status-warning)]'
      case 'termine':
      case 'terminee': return 'bg-[var(--status-success)]'
      case 'echec':
      case 'erreur': return 'bg-[var(--status-error)]'
      default: return 'bg-[var(--text-muted)]'
    }
  }

  const statutLabel = (statut: string) => {
    switch (statut) {
      case 'analyse':
      case 'en_cours': return 'En cours'
      case 'termine':
      case 'terminee': return 'Terminé'
      case 'echec':
      case 'erreur': return 'Échec'
      case 'en_attente': return 'En attente'
      default: return statut
    }
  }

  const formatDuree = (secondes?: number) => {
    if (secondes == null || Number.isNaN(secondes)) return '—'
    const m = Math.floor(secondes / 60)
    const s = Math.floor(secondes % 60)
    return `${m}:${String(s).padStart(2, '0')}`
  }

  const formatTaille = (octets?: number) => {
    if (octets == null || Number.isNaN(octets)) return '—'
    if (octets < 1024) return `${octets} o`
    if (octets < 1024 * 1024) return `${(octets / 1024).toFixed(1)} Ko`
    return `${(octets / (1024 * 1024)).toFixed(1)} Mo`
  }

  const getTrafficLevel = (statsData?: StatistiquesData | null): TrafficLevel => {
    if (!statsData) return 'inconnu'
    const today = statsData.aujourd_hui || 0
    if (today < 1) return 'inconnu'
    if (today < 100) return 'fluide'
    if (today < 500) return 'dense'
    return 'congestionne'
  }

  const getCongestionPercentage = (statsData?: StatistiquesData | null): number => {
    if (!statsData) return 0
    const today = statsData.aujourd_hui || 0
    if (today < 100) return 0
    if (today < 500) return Math.round(((today - 100) / 400) * 50) + 50
    return 100
  }

  const trafficLevelLabel = (level: TrafficLevel): string => {
    const labels: Record<TrafficLevel, string> = {
      fluide: 'Fluide',
      dense: 'Dense',
      congestionne: 'Congestionné',
      inconnu: 'Inconnu',
    }
    return labels[level]
  }

  const videoAnalysee = videos.find((video) => video.statut === 'terminee')
  const videoRecente = videos[0]

  const loadData = useCallback(async () => {
    setLoading(true)
    const [camRes, statRes, vidRes] = await Promise.allSettled([
      api.get('/cameras/'),
      api.get(`/statistiques/?jours=${jours}`),
      api.get('/videos/'),
    ])
    if (camRes.status === 'fulfilled') {
      setCameras(camRes.value.data.results || camRes.value.data || [])
    } else {
      setCameras([])
    }
    if (statRes.status === 'fulfilled') {
      setStats(statRes.value.data.results || statRes.value.data || null)
    } else {
      setStats(null)
    }
    if (vidRes.status === 'fulfilled') {
      const videosChargees = vidRes.value.data.results || vidRes.value.data || []
      setVideos(videosChargees)
      setRefreshing(videosChargees.some((video: VideoItem) => video.statut === 'en_cours'))
    } else {
      setVideos([])
      setRefreshing(false)
    }
    const erreur = statRes.status === 'rejected'
      ? statRes.reason
      : vidRes.status === 'rejected'
        ? vidRes.reason
        : null
    if (erreur) {
      if (erreur.code === 'ERR_NETWORK' || !erreur.response) {
        setConnexionError('Impossible de joindre le backend Django. Vérifiez que le serveur est démarré.')
      } else {
        setConnexionError(erreur.response?.data?.detail || "Erreur lors du chargement des compteurs du backend.")
      }
    } else {
      setConnexionError(null)
    }
    setLoading(false)
  }, [jours])

  const relancerAnalyse = async () => {
    setRefreshing(true)
    setConnexionError(null)
    try {
      await api.post('/analyse-relance/', {})
      await loadData()
    } catch (err: any) {
      setConnexionError(err.response?.data?.detail || "Échec du lancement de l'analyse.")
      setRefreshing(false)
    }
  }

  useEffect(() => {
    const checkHealth = async () => {
      const result = await checkDjangoHealth()
      setDjangoOnline(result.ok)
    }
    void checkHealth()
    void loadData()
  }, [loadData])

  useEffect(() => {
    if (!videos.some((video) => video.statut === 'en_cours')) return

    const timer = window.setTimeout(() => {
      void loadData()
    }, 2500)
    return () => window.clearTimeout(timer)
  }, [videos, loadData])

  useEffect(() => {
    setTempsLecture(0)
    setPassagesVideo([])
    setVideoSourceIntrouvable(false)
    setVideoAnalyseeIntrouvable(false)
    if (!videoAnalysee) return

    let annule = false
    api.get(`/videos/${videoAnalysee.id}/passages/`)
      .then(({ data }) => {
        if (!annule) setPassagesVideo(data)
      })
      .catch((error) => {
        if (annule) return
        console.error('Erreur lors du chargement des passages de la vidéo.', error)
        setConnexionError("Impossible de charger les passages de la vidéo depuis Django.")
      })

    return () => {
      annule = true
    }
  }, [videoAnalysee?.id])

  const passagesCourants = tempsLecture > 0
    ? passagesVideo.filter((passage) => passage.temps_s <= tempsLecture)
    : []
  const typesVehicules = ['voiture', 'moto', 'bus', 'camion']
  const compteursParType = typesVehicules.map((type) => ({
    type,
    nombre: passagesCourants.filter((passage) => passage.type === type).length,
  }))
  const passagesDernieresSecondes = passagesVideo.filter(
    (passage) => passage.temps_s <= tempsLecture && passage.temps_s > Math.max(0, tempsLecture - 30),
  ).length
  const debitVehiculesMinute = tempsLecture > 0 ? passagesDernieresSecondes * 2 : 0
  const niveauCongestion = debitVehiculesMinute > SEUILS_CONGESTION.moderee
    ? 'congestionne'
    : debitVehiculesMinute >= SEUILS_CONGESTION.fluide
      ? 'dense'
      : 'fluide'
  const couleurCongestion = niveauCongestion === 'congestionne'
    ? 'var(--status-error)'
    : niveauCongestion === 'dense'
      ? 'var(--status-warning)'
      : 'var(--status-success)'

  const handleJoursChange = (val: string) => {
    setJours(val)
  }

  const navItems = [
    { key: 'carte', label: 'Carte', icon: Map },
    { key: 'video', label: 'Lecture vidéo', icon: VideoIcon },
  ]


  const statutAnalyse = videoRecente?.statut || 'en_attente'
  const dateActuelle = new Date()
  const initialsUtilisateur = user?.username.slice(0, 2).toUpperCase() || ''

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)]">
      <aside className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-3 lg:inset-y-0 lg:left-0 lg:w-14 lg:flex-col lg:justify-start lg:border-b-0 lg:border-r lg:px-0 lg:py-3">
        <button
          type="button"
          aria-label="Tableau de bord"
          onClick={() => setActiveSection('carte')}
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent)] text-white"
        >
          <LayoutDashboard className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="Déconnexion"
          onClick={() => logout()}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-raised)] hover:text-white lg:mt-auto"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </aside>

      <main className="pt-14 lg:pl-14 lg:pt-0">
        <header className="flex min-h-16 flex-col justify-between gap-3 border-b border-[var(--border)] bg-[var(--app-bg)] px-4 py-3 sm:flex-row sm:items-center lg:px-6">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold">Tableau de bord</h1>
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
              <span className={`h-2 w-2 rounded-full ${statutCouleur(statutAnalyse)}`} />
              {statutLabel(statutAnalyse)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
            <label className="flex items-center gap-2">
              <span>Période</span>
              <select
                value={jours}
                onChange={(event) => handleJoursChange(event.target.value)}
                className="champ h-8 w-36"
              >
                <option value="1">Dernier jour</option>
                <option value="7">7 derniers jours</option>
                <option value="30">30 derniers jours</option>
                <option value="90">90 derniers jours</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className="btn-secondaire !h-8 !px-2 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
            <button
              type="button"
              onClick={() => void relancerAnalyse()}
              disabled={refreshing}
              className="btn-secondaire !h-8 !px-2 text-xs"
            >
              {refreshing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              {refreshing ? 'Relance…' : "Relancer l'analyse"}
            </button>
            <div className="text-right">
              <p className="font-mono tabular-nums text-[var(--text-primary)]">{dateActuelle.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
              <p>{dateActuelle.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
            {user && (
              <div className="flex items-center gap-2 border-l border-[var(--border)] pl-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-raised)] font-mono text-xs text-[var(--accent)]">{initialsUtilisateur}</span>
                <span className="max-w-40 truncate text-[var(--text-primary)]">{user.username}</span>
              </div>
            )}
          </div>
        </header>

        {connexionError && (
          <div className="mx-4 mt-4 flex items-center gap-2 rounded-lg border border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-3 py-2 text-sm text-[var(--status-error)] lg:mx-6">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{connexionError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 p-4 lg:gap-5 lg:p-6 lg:grid-cols-[250px_minmax(0,1fr)_300px]">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Légende de la congestion</h2>
            {[
              { id: 'congestionne', label: 'TRÈS CONGESTIONNÉ', description: 'Débit élevé sur la zone.', seuil: `>${SEUILS_CONGESTION.moderee} véhicules/min`, couleur: 'var(--status-error)' },
              { id: 'dense', label: 'CONGESTION MODÉRÉE', description: 'Circulation ralentie.', seuil: `${SEUILS_CONGESTION.fluide} à ${SEUILS_CONGESTION.moderee} véhicules/min`, couleur: 'var(--status-warning)' },
              { id: 'fluide', label: 'FLUIDE', description: 'Pas de congestion détectée.', seuil: `<${SEUILS_CONGESTION.fluide} véhicules/min`, couleur: 'var(--status-success)' },
            ].map((item) => (
              <article
                key={item.id}
                className={`rounded-2xl border bg-[var(--surface)] p-4 ${niveauCongestion === item.id ? 'border-[var(--accent)]' : 'border-[var(--border)]'}`}
              >
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.couleur }} />
                  <h3 className="text-xs font-semibold tracking-wide" style={{ color: item.couleur }}>{item.label}</h3>
                </div>
                <p className="text-sm text-[var(--text-secondary)]">{item.description}</p>
                <p className="mt-2 font-mono text-xs tabular-nums text-[var(--text-muted)]">{item.seuil}</p>
              </article>
            ))}
          </section>

          <section className="min-w-0 space-y-4">
            <article className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              <div className="border-b border-[var(--border)] px-4 py-3">
                <h2 className="text-sm font-semibold">Carte du trafic</h2>
              </div>
              <MapContainer
                center={CAMERA_POSITION}
                zoom={14}
                scrollWheelZoom
                className="map-tiles-dark h-72 w-full sm:h-80"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Circle
                  center={CAMERA_POSITION}
                  radius={150}
                  pathOptions={{ color: couleurCongestion, fillColor: couleurCongestion, fillOpacity: 0.18, weight: 2 }}
                />
                <CircleMarker
                  center={CAMERA_POSITION}
                  radius={8}
                  pathOptions={{ color: '#FFFFFF', fillColor: couleurCongestion, fillOpacity: 1, weight: 2 }}
                />
              </MapContainer>
            </article>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <article className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <h2 className="border-b border-[var(--border)] px-4 py-3 text-sm font-semibold">Vidéo originale</h2>
                {videoSourceIntrouvable ? (
                  <p className="flex aspect-video items-center justify-center px-4 text-sm text-[var(--text-muted)]">Fichier introuvable dans Data</p>
                ) : (
                  <video
                    ref={videoSourceRef}
                    src={`${api.defaults.baseURL}/media/video.mp4/`}
                    muted
                    playsInline
                    preload="metadata"
                    onError={() => setVideoSourceIntrouvable(true)}
                    onLoadedMetadata={() => {
                      const source = videoSourceRef.current
                      const video = videoAnalyseeRef.current
                      if (!source || !video) return
                      source.currentTime = video.currentTime
                      source.playbackRate = video.playbackRate
                      if (!video.paused && source.paused) {
                        source.play().catch((error) => console.error('Impossible de synchroniser la vidéo originale.', error))
                      }
                    }}
                    className="aspect-video w-full bg-black object-contain"
                  />
                )}
              </article>
              <article className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <h2 className="border-b border-[var(--border)] px-4 py-3 text-sm font-semibold">Vidéo analysée (YOLO)</h2>
                {videoAnalyseeIntrouvable ? (
                  <p className="flex aspect-video items-center justify-center px-4 text-sm text-[var(--text-muted)]">Fichier introuvable dans Data</p>
                ) : (
                  <video
                    ref={videoAnalyseeRef}
                    src={`${api.defaults.baseURL}/media/output.mp4/`}
                    controls
                    playsInline
                    preload="metadata"
                    onError={() => setVideoAnalyseeIntrouvable(true)}
                    onLoadedMetadata={(event) => setTempsLecture(event.currentTarget.currentTime)}
                    onTimeUpdate={(event) => {
                      const temps = event.currentTarget.currentTime
                      setTempsLecture(temps)
                      const source = videoSourceRef.current
                      if (source && Math.abs(source.currentTime - temps) > 0.3) source.currentTime = temps
                    }}
                    onSeeking={(event) => {
                      const temps = event.currentTarget.currentTime
                      setTempsLecture(temps)
                      if (videoSourceRef.current) videoSourceRef.current.currentTime = temps
                    }}
                    onSeeked={(event) => {
                      const temps = event.currentTarget.currentTime
                      setTempsLecture(temps)
                      if (videoSourceRef.current) videoSourceRef.current.currentTime = temps
                    }}
                    onPlay={() => {
                      const source = videoSourceRef.current
                      const video = videoAnalyseeRef.current
                      if (!source || !video) return
                      source.currentTime = video.currentTime
                      source.playbackRate = video.playbackRate
                      if (source.paused) source.play().catch((error) => console.error('Impossible de synchroniser la vidéo originale.', error))
                    }}
                    onPause={() => {
                      const source = videoSourceRef.current
                      if (source && !source.paused) source.pause()
                    }}
                    onRateChange={(event) => {
                      if (videoSourceRef.current) videoSourceRef.current.playbackRate = event.currentTarget.playbackRate
                    }}
                    className="aspect-video w-full bg-black object-contain"
                  />
                )}
              </article>
            </div>

            <article className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: couleurCongestion }} />
                <p className="text-sm font-medium">{niveauCongestion === 'congestionne' ? 'Très congestionné' : niveauCongestion === 'dense' ? 'Congestion modérée' : 'Fluide'}</p>
              </div>
              <p className="font-mono text-sm tabular-nums text-[var(--text-secondary)]">{debitVehiculesMinute} véhicules/min</p>
            </article>
          </section>

          <section className="space-y-4">
            <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="mb-4 text-sm font-semibold">Véhicules par type</h2>
              <div className="space-y-3">
                {compteursParType.map((item) => (
                  <div key={item.type} className="flex items-center justify-between border-b border-[var(--border)] pb-2 last:border-0 last:pb-0">
                    <span className="text-sm capitalize text-[var(--text-secondary)]">{item.type}</span>
                    <span className="font-mono text-sm tabular-nums">{item.nombre}</span>
                  </div>
                ))}
              </div>
            </article>

            <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="text-sm font-semibold">Total des véhicules</h2>
              <p className="mt-3 font-mono text-4xl font-semibold tabular-nums">{passagesCourants.length}</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">sur {videoAnalysee?.nb_vehicules_detectes ?? 0} au total</p>
            </article>

            <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="mb-3 text-sm font-semibold">Répartition par type</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={compteursParType}>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="type" stroke="var(--text-muted)" fontSize={11} />
                    <YAxis stroke="var(--text-muted)" fontSize={11} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', color: 'var(--text-primary)' }} />
                    <Bar dataKey="nombre" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>
        </div>
      </main>
    </div>
  )
}
