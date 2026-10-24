import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/api'
import LecteurVideo from '../components/LecteurVideo'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

export default function TableauDeBord() {
  const { user, logout, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [jours, setJours] = useState('7')
  const [cameraId, setCameraId] = useState('')
  const [cameras, setCameras] = useState([])
  const [stats, setStats] = useState(null)
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const statutCouleur = (statut) => {
    switch (statut) {
      case 'terminee': return 'text-accent-300 border border-accent-400/40 bg-accent-400/10'
      case 'en_cours': return 'text-gray-300 border border-white/15 bg-white/5'
      case 'erreur': return 'text-red-300 border border-red-500/30 bg-red-500/10'
      case 'en_attente': return 'text-gray-400 border border-white/15 bg-white/5'
      default: return 'text-gray-400 border border-white/15 bg-white/5'
    }
  }

  const statutLabel = (statut) => {
    switch (statut) {
      case 'terminee': return 'TerminÃ©e'
      case 'en_cours': return 'En cours'
      case 'erreur': return 'Erreur'
      case 'en_attente': return 'Non analysÃ©e'
      default: return statut
    }
  }

  useEffect(() => {
    if (!isAuthenticated) return
    loadData()
  }, [isAuthenticated, jours, cameraId])

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      const params = { jours: parseInt(jours, 10) }
      if (cameraId) params.camera = cameraId
      const [statsRes, camerasRes, videosRes] = await Promise.all([
        api.get('/statistiques/', { params }),
        api.get('/cameras/'),
        api.get('/videos/'),
      ])
      setStats(statsRes.data)
      setCameras(camerasRes.data)
      setVideos(videosRes.data)
    } catch (err) {
      setError('Impossible de charger les donnees du tableau de bord.')
    } finally {
      setLoading(false)
    }
  }

  const videoPrincipale = videos.find((v) => (v.fichier?.name || v.fichier) === 'video.mp4') || videos[0]
  const videoStatut = videoPrincipale?.statut || 'en_attente'
  const videoTraiteeLe = videoPrincipale?.traite_le
  const videoErreur = videoPrincipale?.statut === 'erreur' ? videoPrincipale?.message_erreur : ''

  const typeColors = {
    voiture: '#4ADE80',
    moto: '#22C55E',
    bus: '#16A34A',
    camion: '#86EFAC',
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-accent-400"></div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-black text-white">
      {!isAuthenticated && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
          <div className="text-center">
            <h2 className="mb-2 text-xl font-bold">AccÃ¨s rÃ©servÃ©</h2>
            <p className="mb-4 text-sm text-gray-400">Veuillez vous connecter pour accÃ©der au tableau de bord.</p>
            <button onClick={() => navigate('/connexion')} className="btn-primaire">
              Se connecter
            </button>
          </div>
        </div>
      )}
      {isAuthenticated && (
        <>
          <main className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {/* Halo vert discret en haut Ã  droite */}
            <div
              className="halo-vert pointer-events-none absolute -top-56 right-[-10rem] h-[34rem] w-[34rem] opacity-25"
              aria-hidden="true"
            />

            <div className="relative mb-8">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tableau de bord</h1>
              <p className="mt-2 text-sm text-gray-400">
                Comptage des vÃ©hicules par type et par jour.
              </p>
            </div>

            <div className="relative mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Carte principale : total / type / jour */}
              <div className="carte-p lg:col-span-2">
                <div>
                  <span className="etiquette">PÃ©riode</span>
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
                </div>
            {error && (
              <div className="relative mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {error}
              </div>
            )}

            {/* Lecteur video synchronise (source + version annotee) */}
            <div className="relative mb-8">
              <LecteurVideo />
            </div>

            {stats && (
              <>
                <div className="relative mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                  <div className="carte-p">
                    <div className="text-sm font-medium text-gray-400">Total des vÃ©hicules</div>
                    <div className="mt-1 text-3xl font-bold tracking-tight">{stats.total_detectes ?? stats.total}</div>
                    <div className="mt-1 text-xs text-gray-500">
                      {stats.total} passage(s) de la ligne de comptage
                    </div>
                  </div>
                  <div className="carte-p">
                    <div className="text-sm font-medium text-gray-400">VÃ©hicules aujourd'hui</div>
                    <div className="mt-1 text-3xl font-bold tracking-tight">{stats.aujourd_hui_detectes ?? stats.aujourd_hui}</div>
                  </div>
                  <div className="carte-p">
                    <div className="text-sm font-medium text-gray-400">Par type</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(stats.par_type_detectes?.length ? stats.par_type_detectes : stats.par_type).length === 0 && <span className="text-sm text-gray-400">â€”</span>}
                      {(stats.par_type_detectes?.length ? stats.par_type_detectes : stats.par_type).map((t) => (
                        <span
                          key={t.type}
                          className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-gray-300"
                        >
                          {t.type} : {t.nombre}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="carte-p">
                    <div className="text-sm font-medium text-gray-400">Par jour</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {stats.par_jour && stats.par_jour.length > 0 ? (
                        <span className="text-xs text-gray-400">{stats.par_jour.length} jours</span>
                      ) : (
                        <span className="text-xs text-gray-400">â€”</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="carte-p relative mb-8">
                  <h3 className="mb-6 text-lg font-semibold">VÃ©hicules par jour</h3>
                  <div className="h-80">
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
                        />
                        <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} tickLine={false} axisLine={false} />
                        <Tooltip
                          formatter={(value) => value}
                          labelFormatter={(label) => label}
                          content={({ active, payload }) => {
                            if (!active || !payload || payload.length === 0) return null
                            const data = payload[0].payload
                            return (
                              <div className="rounded-xl border border-white/10 bg-black p-3 shadow-xl">
                                <div className="mb-2 text-sm font-bold text-white">{data.date}</div>
                                <div className="mb-1 text-sm text-gray-300">Total : <span className="font-bold text-white">{data.total}</span></div>
                                <div className="mt-2 border-t border-white/10 pt-2">
                                  {Object.entries(typeColors).map(([type, color]) => {
                                    const val = data[type] || 0
                                    return (
                                      <div key={type} className="flex items-center gap-2 text-xs text-gray-400">
                                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }}></span>
                                        {type} : {val}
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
                            stack="a"
                            fill={typeColors[type]}
                            radius={[4, 4, 0, 0]}
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="carte-p relative">
                  <h3 className="mb-4 text-lg font-semibold">VidÃ©os analysÃ©es</h3>
                  {videos.length === 0 ? (
                    <p className="text-sm text-gray-400">Aucune vidÃ©o pour le moment.</p>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="pb-3 text-sm font-medium text-gray-400">Fichier</th>
                          <th className="pb-3 text-sm font-medium text-gray-400">CamÃ©ra</th>
                          <th className="pb-3 text-sm font-medium text-gray-400">Statut</th>
                          <th className="pb-3 text-sm font-medium text-gray-400">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {videos.slice(0, 10).map((video) => (
                          <tr key={video.id} className="border-b border-white/5 transition-colors hover:bg-white/[0.03]">
                            <td className="py-3 text-sm text-gray-200">{video.fichier?.name || video.fichier}</td>
                            <td className="py-3 text-sm text-gray-300">{video.camera_nom || 'â€”'}</td>
                            <td className="py-3 text-sm">
                              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statutCouleur(video.statut)}`}>
                                {statutLabel(video.statut)}
                              </span>
                            </td>
                            <td className="py-3 text-sm text-gray-400">{video.cree_le ? new Date(video.cree_le).toLocaleDateString('fr-FR') : 'â€”'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}
          </main>
        </>
      )}
    </div>
  )
}
