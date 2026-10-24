import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/api'
import LecteurVideo from '../components/LecteurVideo'
import { Camera, StatistiquesData, VideoItem } from '../types'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import {
  RefreshCw,
  Video as VideoIcon,
  AlertTriangle,
  CheckCircle,
  Clock,
  Compass,
} from 'lucide-react'

export default function TableauDeBord() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [jours, setJours] = useState('7')
  const [cameraId, setCameraId] = useState('')
  const [cameras, setCameras] = useState<Camera[]>([])
  const [stats, setStats] = useState<StatistiquesData | null>(null)
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const statutCouleur = (statut: string) => {
    switch (statut) {
      case 'terminee':
        return 'text-accent-300 border border-accent-400/40 bg-accent-400/10'
      case 'en_cours':
        return 'text-gray-300 border border-white/15 bg-white/5'
      case 'erreur':
        return 'text-red-300 border border-red-500/30 bg-red-500/10'
      case 'en_attente':
        return 'text-yellow-400 border border-yellow-500/30 bg-yellow-500/10'
      default:
        return 'text-gray-400 border border-white/15 bg-white/5'
    }
  }

  const statutLabel = (statut: string) => {
    switch (statut) {
      case 'terminee':
        return 'Terminée'
      case 'en_cours':
        return 'En cours'
      case 'erreur':
        return 'Erreur'
      case 'en_attente':
        return 'Non analysée'
      default:
        return statut
    }
  }

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      const params: Record<string, any> = { jours: parseInt(jours, 10) }
      if (cameraId) params.camera = cameraId
      const [statsRes, camerasRes, videosRes] = await Promise.all([
        api.get('/statistiques/', { params }),
        api.get('/cameras/'),
        api.get('/videos/'),
      ])
      setStats(statsRes.data)
      setCameras(camerasRes.data)
      setVideos(videosRes.data)
    } catch {
      setError('Impossible de charger les données du tableau de bord.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    if (!isAuthenticated) return
    loadData()
  }, [isAuthenticated, jours, cameraId])

  const relancerAnalyse = async () => {
    setRefreshing(true)
    setTimeout(() => {
      loadData()
    }, 400)
  }

  const typeColors: Record<string, string> = {
    voiture: '#4ADE80',
    moto: '#22C55E',
    bus: '#16A34A',
    camion: '#86EFAC',
  }

  if (loading && !stats) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-accent-400"></div>
      </div>
    )
  }

  const videoSourceAbsente = stats?.video_source_presente === false

  return (
    <div className="relative min-h-screen bg-black text-white">
      {!isAuthenticated && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
          <div className="text-center">
            <h2 className="mb-2 text-xl font-bold">Accès réservé</h2>
            <p className="mb-4 text-sm text-gray-400">
              Veuillez vous connecter pour accéder au tableau de bord.
            </p>
            <button onClick={() => navigate('/connexion')} className="btn-primaire">
              Se connecter
            </button>
          </div>
        </div>
      )}

      {isAuthenticated && (
        <main className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div
            className="halo-vert pointer-events-none absolute -top-56 right-[-10rem] h-[34rem] w-[34rem] opacity-25"
            aria-hidden="true"
          />

          {/* En-tête du tableau de bord */}
          <div className="relative mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tableau de bord</h1>
              <p className="mt-2 text-sm text-gray-400">
                Comptage local YOLO et surveillance du trafic en direct à Antananarivo.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#trafic-tag-ip"
                className="btn-secondaire !px-3.5 !py-1.5 !text-xs flex items-center gap-1.5"
              >
                <Compass className="h-3.5 w-3.5 text-accent-400" />
                Carte TAG-IP
              </a>
              <button
                onClick={relancerAnalyse}
                disabled={refreshing}
                className="btn-secondaire !px-4 !py-1.5 !text-xs flex items-center gap-2"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Actualiser les données
              </button>
            </div>
          </div>

          {/* AVERTISSEMENT EXPLICITE SI VIDEO.MP4 EST ABSENTE */}
          {videoSourceAbsente && (
            <div className="relative mb-8 rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-5 text-yellow-200">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-400" />
                <div>
                  <h3 className="font-semibold text-white">Vidéo originale absente</h3>
                  <p className="mt-1 text-sm text-yellow-200/90 leading-relaxed">
                    Veuillez ajouter la vidéo originale dans le dossier <code className="rounded bg-black/60 px-2 py-0.5 font-mono text-yellow-300">backend/DATA/video.mp4</code>.
                  </p>
                  <p className="mt-2 text-xs text-yellow-300/80">
                    En conformité avec les règles du projet, aucun résultat simulé ni donnée fictive n'est affiché : tous les compteurs sont initialisés à zéro tant que la vidéo source n'est pas fournie. Vous pouvez également consulter la carte en temps réel TAG-IP ci-dessous.
                  </p>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="relative mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* Configuration de période & Moteur */}
          <div className="relative mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="carte-p lg:col-span-2">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="etiquette">Période d'analyse</span>
                  <div className="flex flex-wrap gap-2">
                    {['7', '14', '30'].map((j) => (
                      <button
                        key={j}
                        onClick={() => setJours(j)}
                        className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                          jours === j
                            ? 'border-accent-400 bg-accent-400 text-black'
                            : 'border-white/15 text-gray-300 hover:border-accent-400/60 hover:text-white'
                        }`}
                      >
                        {j} jours
                      </button>
                    ))}
                  </div>
                </div>

                {cameras.length > 1 && (
                  <div>
                    <span className="etiquette">Caméra</span>
                    <select
                      value={cameraId}
                      onChange={(e) => setCameraId(e.target.value)}
                      className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-white"
                    >
                      <option value="">Toutes les caméras</option>
                      {cameras.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nom}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* État du moteur YOLO */}
            <div className="carte-p flex flex-col justify-between">
              <div>
                <span className="etiquette">Modèle YOLO</span>
                <div className="flex items-center gap-2 text-sm font-semibold text-accent-300">
                  {videoSourceAbsente ? (
                    <>
                      <Clock className="h-4 w-4 text-yellow-400" />
                      En attente de vidéo source
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4" />
                      YOLO + Suivi actif
                    </>
                  )}
                </div>
              </div>
              <div className="mt-3 text-xs text-gray-400">
                Ligne de comptage : y = 60% · Seuil de confiance : 0.30
              </div>
            </div>
          </div>

          {/* Lecteur vidéo synchronisé source / output */}
          <div className="relative mb-8">
            <LecteurVideo />
          </div>

          {/* Boîte contenant uniquement la carte */}
          <div
            id="trafic-tag-ip"
            className="relative mb-8 overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl"
          >
            <iframe
              src="https://traffic.tag-ip.com/"
              title="Carte"
              className="h-[580px] w-full border-0"
              loading="lazy"
              allow="geolocation; fullscreen"
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-downloads"
            />
          </div>

          {stats && (
            <>
              {/* Compteurs de véhicules réels (strictement à 0 si pas de vidéo) */}
              <div className="relative mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                <div className="carte-p">
                  <div className="text-sm font-medium text-gray-400">Total des véhicules</div>
                  <div className="mt-1 text-3xl font-bold tracking-tight">
                    {stats.total_detectes ?? stats.total}
                  </div>
                  <div className="mt-1 text-xs text-gray-500">
                    {stats.total} passage(s) de la ligne de comptage
                  </div>
                </div>

                <div className="carte-p">
                  <div className="text-sm font-medium text-gray-400">Véhicules aujourd'hui</div>
                  <div className="mt-1 text-3xl font-bold tracking-tight">
                    {stats.aujourd_hui_detectes ?? stats.aujourd_hui}
                  </div>
                  <div className="mt-1 text-xs text-gray-500">
                    {stats.aujourd_hui} passage(s) aujourd'hui
                  </div>
                </div>

                <div className="carte-p">
                  <div className="text-sm font-medium text-gray-400">Par type</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {((stats.par_type_detectes?.length ? stats.par_type_detectes : stats.par_type) || []).length === 0 ? (
                      <span className="text-sm text-gray-500">0 détecté</span>
                    ) : (
                      ((stats.par_type_detectes?.length ? stats.par_type_detectes : stats.par_type) || []).map((t) => (
                        <span
                          key={t.type}
                          className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-gray-300 capitalize"
                        >
                          {t.type} : {t.nombre}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="carte-p">
                  <div className="text-sm font-medium text-gray-400">Par jour</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {stats.par_jour && stats.par_jour.length > 0 ? (
                      <span className="text-xs text-gray-300">{stats.par_jour.length} jour(s)</span>
                    ) : (
                      <span className="text-xs text-gray-500">0 jour</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Graphique journalier des détections réelles */}
              <div className="carte-p relative mb-8">
                <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Véhicules par jour</h3>
                    <p className="text-xs text-gray-400">
                      {videoSourceAbsente
                        ? 'En attente de détections réelles.'
                        : 'Décomptes réels validés par catégorie (voiture, moto, bus, camion)'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#4ADE80]" /> Voitures
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#22C55E]" /> Motos
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#16A34A]" /> Bus
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#86EFAC]" /> Camions
                    </span>
                  </div>
                </div>

                <div className="h-80">
                  {stats.par_jour && stats.par_jour.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={stats.par_jour}
                        margin={{ top: 20, right: 20, bottom: 60, left: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 11, fill: '#9CA3AF' }}
                          angle={-45}
                          tickLine={false}
                          axisLine={false}
                          textAnchor="end"
                        />
                        <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} tickLine={false} axisLine={false} />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload || payload.length === 0) return null
                            const data = payload[0].payload
                            return (
                              <div className="rounded-xl border border-white/10 bg-black/95 p-3 shadow-2xl backdrop-blur-md">
                                <div className="mb-2 text-sm font-bold text-white">{data.date}</div>
                                <div className="mb-2 text-sm text-gray-300">
                                  Total : <span className="font-bold text-accent-300">{data.total}</span>
                                </div>
                                <div className="space-y-1 border-t border-white/10 pt-2">
                                  {Object.entries(typeColors).map(([type, color]) => {
                                    const val = data[type] || 0
                                    return (
                                      <div key={type} className="flex items-center justify-between gap-4 text-xs text-gray-300">
                                        <span className="flex items-center gap-2 capitalize">
                                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                                          {type}
                                        </span>
                                        <span className="font-semibold">{val}</span>
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>
                            )
                          }}
                        />
                        <Legend verticalAlign="top" align="right" height={36} wrapperStyle={{ color: '#9CA3AF', fontSize: 12 }} />
                        {['voiture', 'moto', 'bus', 'camion'].map((type) => (
                          <Bar
                            key={type}
                            dataKey={type}
                            stackId="a"
                            fill={typeColors[type]}
                            radius={[4, 4, 0, 0]}
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-gray-500">
                      Aucune donnée de détection disponible.
                    </div>
                  )}
                </div>
              </div>

              {/* Tableau des vidéos analysées */}
              <div className="carte-p relative">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <VideoIcon className="h-5 w-5 text-accent-400" />
                    <h3 className="text-lg font-semibold">Vidéos réelles analysées</h3>
                  </div>
                  <span className="text-xs text-gray-400">{videos.length} vidéo(s)</span>
                </div>

                {videos.length === 0 ? (
                  <p className="text-sm text-gray-400">
                    Aucune vidéo analysée pour le moment. Placez <code className="text-accent-400">backend/DATA/video.mp4</code> pour lancer l'analyse.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="pb-3 text-sm font-medium text-gray-400">Fichier</th>
                          <th className="pb-3 text-sm font-medium text-gray-400">Caméra</th>
                          <th className="pb-3 text-sm font-medium text-gray-400">Véhicules vus</th>
                          <th className="pb-3 text-sm font-medium text-gray-400">Statut</th>
                          <th className="pb-3 text-sm font-medium text-gray-400">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {videos.slice(0, 10).map((video) => {
                          const fileName = typeof video.fichier === 'string' ? video.fichier : video.fichier?.name
                          return (
                            <tr key={video.id} className="border-b border-white/5 transition-colors hover:bg-white/[0.03]">
                              <td className="py-3 text-sm font-medium text-gray-200">{fileName}</td>
                              <td className="py-3 text-sm text-gray-300">{video.camera_nom || 'Caméra principale'}</td>
                              <td className="py-3 text-sm text-accent-300 font-semibold">{video.nb_vehicules_detectes ?? 0}</td>
                              <td className="py-3 text-sm">
                                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statutCouleur(video.statut)}`}>
                                  {statutLabel(video.statut)}
                                </span>
                              </td>
                              <td className="py-3 text-sm text-gray-400">
                                {video.cree_le ? new Date(video.cree_le).toLocaleDateString('fr-FR') : '—'}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      )}
    </div>
  )
}
