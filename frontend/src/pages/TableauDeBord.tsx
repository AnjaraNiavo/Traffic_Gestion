import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api, { checkDjangoHealth } from '../api/api'
import {
  Compass, Video as VideoIcon, BarChart3, BarChart2, History, Menu, X, RefreshCw,
  Loader2, Map, MapPin, Layers, TrendingUp, Activity, Gauge,
  Calendar, Clock, AlertTriangle, CheckCircle, Download, ExternalLink,
  Wifi, WifiOff, Search, Filter, LogOut, Play
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  CartesianGrid, ReferenceLine, PieChart, Pie, Cell, LineChart, Line
} from 'recharts'
import {
  Camera, VideoItem, StatistiquesData, TypeCount, SensCount, JourStat
} from '../types'

type TrafficLevel = 'fluide' | 'dense' | 'congestionne' | 'inconnu'

export default function TableauDeBord() {
  const { isAuthenticated, user, logout } = useAuth()
  const navigate = useNavigate()

  const [jours, setJours] = useState<string>('7')
  const [cameraId, setCameraId] = useState<string>('')
  const [cameras, setCameras] = useState<Camera[]>([])
  const [stats, setStats] = useState<StatistiquesData | null>(null)
  const [videos, setVideos] = useState<VideoItem[]>([])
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
      case 'en_cours': return 'bg-[#F59E0B]'
      case 'termine':
      case 'terminee': return 'bg-[#22C55E]'
      case 'echec':
      case 'erreur': return 'bg-[#EF4444]'
      default: return 'bg-[#666666]'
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

  const handleJoursChange = (val: string) => {
    setJours(val)
  }

  const navItems = [
    { key: 'carte', label: 'Carte', icon: Map },
    { key: 'video', label: 'Lecture vidéo', icon: VideoIcon },
  ]


  return (
    <div className="min-h-screen bg-[#101010] text-[#F5F5F5] overflow-hidden">
      {/* ── Sidebar ── */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[#303030] bg-[#151515] transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-[#8B7CFF]" />
            <span className="font-bold">Traffic_Gestion</span>
          </div>
          <button
            className="lg:hidden rounded p-1 text-[#666666] hover:text-[#F5F5F5]"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = activeSection === item.key
            return (
              <button
                key={item.key}
                onClick={() => setActiveSection(item.key as typeof activeSection)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-[#8B7CFF]/10 text-[#8B7CFF] border border-[#8B7CFF]/30'
                    : 'text-[#A1A1AA] hover:bg-[#303030]/50 hover:text-[#F5F5F5]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="border-t border-[#303030] p-3">
          <button
            onClick={() => logout()}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#EF4444] hover:bg-[#EF4444]/10 transition-all"
          >
            <LogOut className="h-4 w-4" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <div className="lg:pl-[220px]">
        {connexionError && (
          <div className="sticky top-0 z-20 mx-4 mt-4 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#EF4444]/90 flex items-center gap-3">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{connexionError}</span>
          </div>
        )}


        {activeSection === 'carte' && (
          <section className="relative h-[calc(100vh-56px)] w-full">
            <div
              className="absolute inset-0 touch-none"
              onWheel={(e) => e.preventDefault()}
              onTouchMove={(e) => e.preventDefault()}
            >
              <iframe
                src="https://traffic.tag-ip.com/"
                title="Carte TAG-IP - Gestion du trafic en temps réel"
                className="h-full w-full border-0"
                loading="eager"
                referrerPolicy="no-referrer-when-downgrade"
                onLoad={() => setMapLoaded(true)}
              />
            </div>

            {!mapLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#101010]/95 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <Loader2 className="h-5 w-5 animate-spin text-[#8B7CFF]" />
                  <span className="text-sm">Chargement de la carte</span>
                </div>
              </div>
            )}

            {/* Scroll-lock indicator */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[5] flex items-center gap-1.5 rounded-full bg-[#1A1A1A] px-3 py-1.5 text-xs text-[#666666] border border-[#303030]">
              <MapPin className="h-3 w-3" />
              <span>Zoom et centre fixes</span>
            </div>

            {/* Floating panel — Traffic overlay (top-left) */}
            <div className="absolute top-4 left-4 z-[5] carte-p w-64 p-4 pointer-events-auto">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold">Niveau de trafic</h3>
                <Gauge className="h-4 w-4 text-[#666666]" />
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-3 w-3 rounded-full ${
                      getTrafficLevel(stats) === 'fluide'
                        ? 'bg-[#22C55E]'
                        : getTrafficLevel(stats) === 'dense'
                          ? 'bg-[#F59E0B]'
                          : getTrafficLevel(stats) === 'congestionne'
                            ? 'bg-[#EF4444]'
                            : 'bg-[#666666]'
                    }`}
                  />
                  <span className="text-sm font-medium">
                    {trafficLevelLabel(getTrafficLevel(stats))}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-[#666666]">Congestion</span>
                    <span className="text-xs font-medium text-[#F5F5F5]">
                    {getCongestionPercentage(stats)}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#303030] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#8B7CFF] transition-all duration-300"
                      style={{ width: `${getCongestionPercentage(stats)}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#303030]">
                  <div>
                    <p className="text-xs text-[#666666]">Aujourd'hui</p>
                    <p className="text-lg font-bold text-[#F5F5F5]">{stats?.aujourd_hui ?? 0}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#666666]">Total</p>
                    <p className="text-lg font-bold text-[#F5F5F5]">{stats?.total ?? 0}</p>
                  </div>
                </div>


                {stats?.par_type && stats.par_type.length > 0 && (
                  <div className="pt-2 border-t border-[#303030]">
                    <p className="text-xs text-[#666666] mb-1.5">Par type</p>
                    <div className="space-y-1">
                      {(stats.par_type as TypeCount[]).slice(0, 4).map((t) => (
                        <div key={t.type} className="flex items-center justify-between">
                          <span className="text-xs text-[#A1A1AA]">{t.type}</span>
                          <span className="text-xs font-medium text-[#F5F5F5]">{t.nombre}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Floating panel — Controls (top-right) */}
            <div className="absolute top-4 right-4 z-[5] carte-p w-56 p-4 pointer-events-auto">
              <h3 className="text-sm font-semibold mb-3">Contrôles carte</h3>
             
              <div className="space-y-3">
                <div>
                  <label className="etiquette">Période</label>
                  <select
                    value={jours}
                    onChange={(e) => handleJoursChange(e.target.value)}
                    className="champ"
                  >
                    <option value="1">Dernier jour</option>
                    <option value="7">7 derniers jours</option>
                    <option value="30">30 derniers jours</option>
                    <option value="90">90 derniers jours</option>
                  </select>
                </div>
                <button
                  onClick={relancerAnalyse}
                  disabled={refreshing}
                  className="btn-secondaire w-full text-sm"
                >
                  {refreshing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Relance…
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Relancer l'analyse
                    </>
                  )}
                </button>
                
              </div>
            </div>
          </section>
        )}

        {/* ── Video Section ── */}
        {activeSection === 'video' && (
          <section className="p-6">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold">Lecture vidéo et comptage</h2>
                <p className="mt-1 text-sm text-[#666666]">
                  Compteurs issus des analyses YOLO enregistrées par Django.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadData()}
                disabled={loading}
                className="btn-secondaire self-start text-sm sm:self-auto"
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Actualiser
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
              <div className="space-y-4">
                <div className="carte-p overflow-hidden">
                  <h3 className="border-b border-[#303030] px-4 py-3 text-sm font-semibold">video.mp4</h3>
                  <video
                    src="/api/medias/source/"
                    controls
                    autoPlay
                    loop
                    playsInline
                    muted
                    preload="metadata"
                    className="aspect-video w-full bg-black object-contain"
                    data-testid="video-source"
                  />
                </div>
                <div className="carte-p overflow-hidden">
                  <h3 className="border-b border-[#303030] px-4 py-3 text-sm font-semibold">output.mp4</h3>
                  <video
                    src="/api/medias/annotee/"
                    controls
                    autoPlay
                    loop
                    playsInline
                    muted
                    preload="metadata"
                    className="aspect-video w-full bg-black object-contain"
                    data-testid="video-annotee"
                  />
                </div>
              </div>

              <aside className="space-y-4">
                <div className="carte-p p-4">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold">Nombre total de véhicules</h3>
                      <p className="mt-1 text-xs text-[#666666]">
                        Analyses terminées sur {jours} jour{jours === '1' ? '' : 's'}
                      </p>
                    </div>
                    {refreshing && <Loader2 className="h-5 w-5 animate-spin text-[#8B7CFF]" />}
                  </div>
                  {loading ? (
                    <div className="flex items-center gap-2 py-3 text-sm text-[#A1A1AA]" role="status">
                      <Loader2 className="h-4 w-4 animate-spin text-[#8B7CFF]" />
                      Chargement des compteurs depuis Django…
                    </div>
                  ) : stats?.resultats_disponibles ? (
                    <p className="text-4xl font-bold text-[#F5F5F5]">{stats.total_detectes}</p>
                  ) : videos.some((video) => video.statut === 'en_cours') ? (
                    <p className="text-sm text-[#F59E0B]">
                      Analyse YOLO en cours. Les compteurs seront actualisés à la fin.
                    </p>
                  ) : (
                    <p className="text-sm text-[#A1A1AA]">
                      {stats?.message || "Aucune analyse terminée n'est disponible pour cette période."}
                    </p>
                  )}
                </div>

                <div className="carte-p p-4">
                  <h3 className="mb-4 text-base font-semibold">Nombre par type de véhicule</h3>
                  {loading ? (
                    <div className="flex items-center gap-2 py-3 text-sm text-[#A1A1AA]" role="status">
                      <Loader2 className="h-4 w-4 animate-spin text-[#8B7CFF]" />
                      Chargement des types…
                    </div>
                  ) : stats?.resultats_disponibles ? (
                    <div className="grid grid-cols-2 gap-3">
                      {stats.par_type_detectes.map((item) => (
                        <div key={item.type} className="rounded-lg border border-[#303030] bg-[#1A1A1A] p-3">
                          <p className="text-xs capitalize text-[#A1A1AA]">{item.type}</p>
                          <p className="mt-1 text-2xl font-semibold">{item.nombre}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[#666666]">
                      {videos.some((video) => video.statut === 'en_cours')
                        ? "Les résultats par type seront affichés après l'analyse."
                        : "Aucun résultat de détection par type n'est disponible."}
                    </p>
                  )}
                </div>

                {videos.some((video) => video.statut === 'terminee') && (
                  <div className="carte-p p-4">
                    <h3 className="mb-3 text-sm font-semibold">Résultats par caméra et vidéo</h3>
                    <div className="space-y-2">
                      {videos.filter((video) => video.statut === 'terminee').map((video) => (
                        <div key={video.id} className="rounded-lg border border-[#303030] bg-[#1A1A1A] p-3">
                          <div className="flex justify-between gap-3 text-sm">
                            <span>
                              {video.camera_nom || `Caméra ${video.camera ?? ''}`} ·{' '}
                              {typeof video.fichier === 'string' ? video.fichier : video.fichier.name}
                            </span>
                            <span className="font-semibold">{video.nb_vehicules_detectes ?? 0}</span>
                          </div>
                          {video.detections_par_type && (
                            <p className="mt-1 text-xs text-[#888888]">
                              {Object.entries(video.detections_par_type).map(([type, nombre]) => `${type}: ${nombre}`).join(' · ') || 'Aucune détection'}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </section>
        )}


        {/* ── Stats Section ── */}
        {activeSection === 'stats' && (
          <section className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <h2 className="text-xl font-bold">Statistiques</h2>
              <select
                value={jours}
                onChange={(e) => handleJoursChange(e.target.value)}
                className="champ w-40"
              >
                <option value="1">Dernier jour</option>
                <option value="7">7 jours</option>
                <option value="30">30 jours</option>
                <option value="90">90 jours</option>
              </select>
            </div>

            {!stats || (stats.video_source_presente === false) ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-[#303030] bg-[#151515] py-12">
                <AlertTriangle className="h-10 w-10 text-[#666666] mb-3" />
                <h3 className="text-lg font-semibold mb-2">Aucune donnée disponible</h3>
                <p className="text-sm text-[#666666] max-w-md text-center">
                  Veuillez ajouter la vidéo originale dans backend/DATA/video.mp4
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Stat cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="carte-p p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#8B7CFF]/10 text-[#8B7CFF]">
                        <TrendingUp className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs text-[#666666]">Total véhicules</p>
                        <p className="text-2xl font-bold text-[#F5F5F5]">{stats.total ?? 0}</p>
                      </div>
                    </div>
                  </div>
                  <div className="carte-p p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#8B7CFF]/10 text-[#8B7CFF]">
                        <Activity className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs text-[#666666]">Aujourd'hui</p>
                        <p className="text-2xl font-bold text-[#F5F5F5]">{stats.aujourd_hui ?? 0}</p>
                      </div>
                    </div>
                  </div>
                  <div className="carte-p p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#8B7CFF]/10 text-[#F5F5F5]">
                        <Gauge className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs text-[#666666]">Niveau trafic</p>
                        <p className="text-2xl font-bold text-[#F5F5F5]">
                          {trafficLevelLabel(getTrafficLevel(stats))}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="carte-p p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#8B7CFF]/10 text-[#22C55E]">
                        <BarChart2 className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs text-[#666666]">Vidéo</p>
                        <p className="text-sm font-bold text-[#22C55E]">
                          {stats.video_source_presente ? 'Présente' : 'Absente'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>


                {/* Charts */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {/* Bar chart — vehicles by type */}
                  <div className="carte-p p-4">
                    <h3 className="text-sm font-semibold mb-3">Véhicules par type</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.par_type as TypeCount[] || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#303030" />
                          <XAxis dataKey="type" stroke="#666666" fontSize={12} />
                          <YAxis stroke="#666666" fontSize={12} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#151515', border: '1px solid #303030', color: '#F5F5F5' }}
                            cursor={{ fill: 'rgba(139, 124, 255, 0.1)' }}
                          />
                          <Bar dataKey="nombre" radius={[4, 4, 0, 0]} fill="#8B7CFF" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Pie chart — vehicles by sens */}
                  <div className="carte-p p-4">
                    <h3 className="text-sm font-semibold mb-3">Répartition par sens</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={stats.par_sens as SensCount[] || []}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            dataKey="nombre"
                            nameKey="sens"
                          >
                            {(stats.par_sens as SensCount[] || []).map((entry, i) => (
                              <Cell
                                key={`cell-${i}`}
                                fill={entry.sens === 'aller' ? '#8B7CFF' : '#60A5FA'}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{ backgroundColor: '#151515', border: '1px solid #303030', color: '#F5F5F5' }}
                          />
                          <Legend
                            layout="horizontal"
                            verticalAlign="bottom"
                            height={36}
                            formatter={(value) => (
                              <span className="text-xs text-[#A1A1AA]">{value}</span>
                            )}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Line chart — counts by day */}
                <div className="carte-p p-4">
                  <h3 className="text-sm font-semibold mb-3">Évolution sur la période</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={stats.par_jour as JourStat[] || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#303030" />
                        <XAxis dataKey="date" stroke="#666666" fontSize={12} />
                        <YAxis stroke="#666666" fontSize={12} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#151515', border: '1px solid #303030', color: '#F5F5F5' }}
                          cursor={{ stroke: '#8B7CFF', strokeWidth: 1 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="total"
                          stroke="#8B7CFF"
                          strokeWidth={2}
                          dot={{ r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>
            )}
          </section>
        )}

        {/* ── History Section ── */}
        {activeSection === 'historique' && (
          <section className="p-6">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <h2 className="text-xl font-bold">Historique des vidéos</h2>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#666666]" />
                <input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="champ pl-10 w-64"
                />
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-[#8B7CFF]" />
              </div>
            ) : videos.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-[#303030] bg-[#151515] py-12">
                <VideoIcon className="h-10 w-10 text-[#666666] mb-3" />
                <p className="text-sm text-[#666666]">Aucune vidéo disponible.</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#303030]">
                <table className="w-full border-collapse text-sm">
                  <tbody>{videos
                      .filter((video) => {
                        const nomFichier = typeof video.fichier === 'string' ? video.fichier : video.fichier.name
                        return !searchQuery || `${nomFichier} ${video.camera_nom || ''}`.toLowerCase().includes(searchQuery.toLowerCase())
                      })
                      .map((video) => {
                        const isExpanded = expandedId === String(video.id)
                        return (
                          <React.Fragment key={video.id}>
                            <tr className="border-b border-[#303030] hover:bg-[#1A1A1A] transition-colors">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="flex h-8 w-12 items-center justify-center rounded bg-[#303030] text-xs text-[#666666]">
                                    <Play className="h-3 w-3" />
                                  </div>
                                  <div>
                                    <p className="font-medium text-[#F5F5F5]">
                                      {(video as VideoItem & { nom?: string }).nom
                                        || (typeof video.fichier === 'string' ? video.fichier : video.fichier?.name)
                                        || `Vidéo #${video.id}`}
                                    </p>
                                    {video.camera_nom && (
                                      <p className="text-xs text-[#666666]">{video.camera_nom}</p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <span className="inline-flex items-center gap-2">
                                  <span className={`h-2 w-2 rounded-full ${statutCouleur(video.statut)}`} />
                                  <span className="text-[#A1A1AA]">{statutLabel(video.statut)}</span>
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right text-[#A1A1AA]">
                                {formatDuree((video as VideoItem & { duree_s?: number }).duree_s)}
                              </td>
                              <td className="px-4 py-3 text-right text-[#A1A1AA]">
                                {formatTaille((video as VideoItem & { taille_octets?: number }).taille_octets)}
                              </td>
                              <td className="px-4 py-3 text-[#A1A1AA]">
                                {video.cree_le
                                  ? new Date(video.cree_le).toLocaleDateString('fr-FR')
                                  : '—'}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    type="button"
                                    title="Détails"
                                    onClick={() => setExpandedId(isExpanded ? null : String(video.id))}
                                    className="rounded p-1.5 text-[#A1A1AA] hover:bg-[#303030] hover:text-[#F5F5F5]"
                                  >
                                    {isExpanded ? <X className="h-4 w-4" /> : <ExternalLink className="h-4 w-4" />}
                                  </button>
                                  <button
                                    type="button"
                                    title="Lire"
                                    onClick={() => {
                                      setActiveVideo(video)
                                      setActiveSection('video')
                                    }}
                                    className="rounded p-1.5 text-[#A1A1AA] hover:bg-[#303030] hover:text-[#F5F5F5]"
                                  >
                                    <Play className="h-4 w-4" />
                                  </button>
                                  <a
                                    href="/api/medias/source/"
                                    download
                                    title="Télécharger"
                                    className="rounded p-1.5 text-[#A1A1AA] hover:bg-[#303030] hover:text-[#F5F5F5]"
                                  >
                                    <Download className="h-4 w-4" />
                                  </a>
                                </div>
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr className="border-b border-[#303030] bg-[#151515]">
                                <td colSpan={6} className="px-4 py-4">
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                                    <div>
                                      <p className="text-xs text-[#666666] mb-1">Véhicules détectés</p>
                                      <p className="font-medium">{video.nb_vehicules_detectes ?? 0}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-[#666666] mb-1">Traité le</p>
                                      <p className="font-medium">
                                        {video.traite_le
                                          ? new Date(video.traite_le).toLocaleString('fr-FR')
                                          : '—'}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-[#666666] mb-1">Statut</p>
                                      <p className="font-medium flex items-center gap-1.5">
                                        {['terminee', 'termine'].includes(video.statut) ? (
                                          <CheckCircle className="h-4 w-4 text-[#22C55E]" />
                                        ) : ['erreur', 'echec'].includes(video.statut) ? (
                                          <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
                                        ) : (
                                          <Clock className="h-4 w-4 text-[#F59E0B]" />
                                        )}
                                        {statutLabel(video.statut)}
                                      </p>
                                    </div>
                                  </div>
                                  {video.message_erreur && (
                                    <p className="mt-3 text-sm text-[#EF4444]">{video.message_erreur}</p>
                                  )}
                                  {video.detections_par_type && Object.keys(video.detections_par_type).length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-2">
                                      {Object.entries(video.detections_par_type).map(([type, count]) => (
                                        <span
                                          key={type}
                                          className="rounded-full border border-[#303030] px-2 py-0.5 text-xs text-[#A1A1AA]"
                                        >
                                          {type}: {count}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        )
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
        {/* ── Quartier Section ── */}
        {activeSection === 'quartier' && (
          <section className="p-6">
            <h2 className="text-xl font-bold text-[#F5F5F5] mb-4">Quartiers les plus congestionnés</h2>
            <div className="bg-[#151515] rounded-lg p-4">
              {/* Statement about data limitations */}
              <p className="text-[#666666] text-sm">
                Les données de congestion par quartier d'Antananarivo ne sont pas disponibles
                via les sources actuellement accessibles. Les données de trafic disponibles
                comprennent le comptage de véhicules, les statistiques par type et direction,
                ainsi que les détections par caméra, mais l'information géographique par quartier
                (noms de quartiers, coordonnées GPS, zones d'Antananarivo) n'est pas fournie
                par les capteurs ou l'API TAG-IP observée.
              </p>

              {/* Available data section */}
              <div className="mt-4 space-y-4">
                {/* Cameras available */}
                <div>
                  <h3 className="text-sm font-bold text-[#F5F5F5] mb-2">Caméras disponibles ({cameras.length})</h3>
                  {cameras.length === 0 ? (
                    <p className="text-[#555555] text-xs">Aucune caméra configurée</p>
                  ) : (
                    <div className="space-y-2">
                      {cameras.map((camera) => (
                        <div key={camera.id} className="bg-[#2a2a2a] rounded px-3 py-2 text-xs">
                          <div className="font-medium">{camera.nom}</div>
                          <div className="text-[#888888] small">
                            Ligne comptage: ({(camera.ligne_x1 ?? 0).toFixed(2)}, {(camera.ligne_y1 ?? 0).toFixed(2                            )}
                            → ({(camera.ligne_x2 ?? 0).toFixed(2)}, {(camera.ligne_y2 ?? 0).toFixed(2)})
                          </div>
                          <div className="text-[#888888] small mt-1">
                            Sens: {camera.sens_1}, {camera.sens_2}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Statistics overview */}
                {stats && (
                  <div>
                    <h3 className="text-sm font-bold text-[#F5F5F5] mb-2">Statistiques générales</h3>
                    <div className="grid grid-cols-2 gap-2 text-[#666666] text-xs">
                      <div>Total passages: {stats.total}</div>
                      <div>Aujourd'hui: {stats.aujourd_hui}</div>
                      <div>Par type: {stats.par_type.map((t) => `${t.type}: ${t.nombre}`).join(', ')}</div>
                      <div>Par sens: {stats.par_sens?.map((s) => `${s.sens}: ${s.nombre}`).join(', ')}</div>
                    </div>
                  </div>
                )}

                {/* Videos section - display two videos vertically */}
                <div className="mt-4 space-y-4">
                  <video
                    src="/api/medias/source/"
                    className="w-full max-w-md rounded-lg"
                    controls
                    autoPlay
                  />
                  <video
                    src="/api/medias/annotee/"
                    className="w-full max-w-md rounded-lg"
                    controls
                  />
                  <div className="grid grid-cols-3 gap-2 text-[#666666] text-xs">
                    <div>Total: {stats?.resultats_disponibles ? stats.total_detectes : '—'}</div>
                    <div>Aujourd'hui: {stats?.resultats_disponibles ? stats.aujourd_hui_detectes : '—'}</div>
                    <div>Par type: {stats?.resultats_disponibles ? stats.par_type_detectes.map((t) => `${t.type}: ${t.nombre}`).join(', ') : '—'}</div>
                  </div>
                </div>

                {/* Vehicle detections per camera */}
                <div>
                  <h3 className="text-sm font-bold text-[#F5F5F5] mb-2">
                    Detections par caméra ({videos.length} vidéos)
                  </h3>
                  {videos.length === 0 ? (
                    <p className="text-[#555555] text-xs">Aucune vidéo analysée</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {videos.filter((video) => video.statut === 'terminee').map((video) => (
                        <div key={video.id} className="bg-[#2a2a2a] rounded px-2 py-1">
                          {video.camera_nom}: {video.nb_vehicules_detectes || 0} vh
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
        {/* ── Quartier Section ── */}
      </div>
    </div>

  )
}
