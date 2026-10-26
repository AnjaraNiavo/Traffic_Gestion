import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api, { checkDjangoHealth } from '../api/api'
import {
  Compass, BarChart3, BarChart2, History, Menu, X, RefreshCw,
  Loader2, Map, MapPin, Layers, TrendingUp, Activity, Gauge,
  Calendar, Clock, AlertTriangle, CheckCircle, Download, ExternalLink,
  Wifi, WifiOff, Search, Filter, LogOut, Play, ChevronDown, Settings, Save,
  Send, MessageCircle
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  CartesianGrid, Cell, LineChart, Line
} from 'recharts'
import {
  Camera, VideoItem, StatistiquesData, TypeCount, SensCount, JourStat,
  Passage, AnalyseCongestion
} from '../types'

type TrafficLevel = 'fluide' | 'dense' | 'congestionne' | 'inconnu'
type PassageLecture = Pick<Passage, 'temps_s' | 'type' | 'sens'>
type MessageAssistant = { role: 'assistant' | 'user'; content: string }

const COULEURS_TYPES_VEHICULES: Record<string, string> = {
  voiture: '#38BDF8',
  moto: '#34D399',
  bus: '#FBBF24',
  camion: '#A78BFA',
}

const obtenirEtatDensite = (densite: number) => (
  densite >= 900
    ? { label: 'Très dense', couleur: '#EF4444' }
    : densite >= 600
      ? { label: 'Dense', couleur: '#F97316' }
      : densite >= 300
        ? { label: 'Modéré', couleur: '#EAB308' }
        : { label: 'Fluide', couleur: '#22C55E' }
)

export default function TableauDeBord() {
  const { isAuthenticated, user, logout, updateProfile } = useAuth()
  const navigate = useNavigate()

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
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [connexionError, setConnexionError] = useState<string | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [mapLoadError, setMapLoadError] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [profileDialogOpen, setProfileDialogOpen] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileForm, setProfileForm] = useState({ username: '', first_name: '', last_name: '' })
  const [analyseCongestion, setAnalyseCongestion] = useState<AnalyseCongestion | null>(null)
  const [graphiqueEmbouteillageErreur, setGraphiqueEmbouteillageErreur] = useState<string | null>(null)
  const [djangoOnline, setDjangoOnline] = useState<boolean | null>(null)
  const [assistantQuestion, setAssistantQuestion] = useState('')
  const [assistantMessages, setAssistantMessages] = useState<MessageAssistant[]>([
    { role: 'assistant', content: 'Bonjour ! Je peux résumer le trafic de la caméra analysée à partir des mesures affichées ici.' },
  ])
  const [assistantOuvert, setAssistantOuvert] = useState(false)

  useEffect(() => {
    if (!profileMenuOpen) return

    const timeout = window.setTimeout(() => setProfileMenuOpen(false), 5000)
    return () => window.clearTimeout(timeout)
  }, [profileMenuOpen])

  useEffect(() => {
    if (mapLoaded || mapLoadError) return

    const timeout = window.setTimeout(() => setMapLoadError(true), 15000)
    return () => window.clearTimeout(timeout)
  }, [mapLoaded, mapLoadError])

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

  const videoRecente = videos[0]
  const videoAnalysee = videoRecente?.statut === 'terminee' ? videoRecente : undefined

  const loadData = useCallback(async () => {
    setLoading(true)
    const [camRes, statRes, vidRes] = await Promise.allSettled([
      api.get('/cameras/'),
      api.get('/statistiques/?jours=7'),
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
    } else {
      setVideos([])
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
  }, [])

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

  useEffect(() => {
    if (!videoAnalysee) {
      setAnalyseCongestion(null)
      setGraphiqueEmbouteillageErreur(null)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      api.get<AnalyseCongestion>(`/videos/${videoAnalysee.id}/analyse-embouteillage/`, {
        params: { temps_s: Math.floor(tempsLecture) },
        signal: controller.signal,
      }).then(({ data }) => {
        setAnalyseCongestion(data)
        setGraphiqueEmbouteillageErreur(null)
      }).catch((error) => {
        if (controller.signal.aborted) return
        console.error("Erreur lors du chargement de l'analyse de congestion.", error)
        setGraphiqueEmbouteillageErreur("Impossible de charger l’analyse des véhicules détectés.")
      })
    }, 300)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [videoAnalysee?.id, Math.floor(tempsLecture)])

  useEffect(() => {
    setAssistantMessages([
      {
        role: 'assistant',
        content: videoAnalysee
          ? `Je réponds à partir des mesures de ${videoAnalysee.camera_nom || 'la caméra analysée'} uniquement.`
          : 'Aucune vidéo analysée n’est actuellement disponible. Je vous signalerai les mesures manquantes.',
      },
    ])
  }, [videoAnalysee?.id])

  const passagesCourants = tempsLecture > 0
    ? passagesVideo.filter((passage) => passage.temps_s <= tempsLecture)
    : []
  const typesVehicules = ['voiture', 'moto', 'bus', 'camion']
  const compteursParType = typesVehicules.map((type) => ({
    type,
    nombre: passagesCourants.filter((passage) => passage.type === type).length,
  }))
  const mesuresGraphiques = (analyseCongestion?.echantillons || []).map((echantillon) => ({
    ...echantillon,
    temps_affiche: `${Math.floor(echantillon.temps_s)} s`,
  }))
  const categoriesDensite = ['fluide', 'modere', 'dense', 'tres_dense'] as const
  const creerPointDensite = (
    temps_s: number,
    densite: number | null,
    categories: (typeof categoriesDensite)[number][] = [],
  ) => ({
    temps_s,
    temps_affiche: `${Math.floor(temps_s)} s`,
    densite_vehicules_km: densite,
    densite_fluide: categories.includes('fluide') ? densite : null,
    densite_modere: categories.includes('modere') ? densite : null,
    densite_dense: categories.includes('dense') ? densite : null,
    densite_tres_dense: categories.includes('tres_dense') ? densite : null,
  })
  const categoriePourDensite = (densite: number) => (
    densite >= 900 ? 3 : densite >= 600 ? 2 : densite >= 300 ? 1 : 0
  )
  const mesuresDensiteGraphiques = (() => {
    const echantillons = mesuresGraphiques
    if (echantillons.length === 0) return []

    const points = []
    const premier = echantillons[0]
    const premiereDensite = premier.densite_vehicules_km
    points.push(creerPointDensite(
      premier.temps_s,
      premiereDensite,
      premiereDensite == null ? [] : [categoriesDensite[categoriePourDensite(premiereDensite)]],
    ))

    for (let index = 1; index < echantillons.length; index += 1) {
      const precedent = echantillons[index - 1]
      const courant = echantillons[index]
      const densitePrecedente = precedent.densite_vehicules_km
      const densiteCourante = courant.densite_vehicules_km

      if (densitePrecedente != null && densiteCourante != null && densitePrecedente !== densiteCourante) {
        const transitions = [300, 600, 900]
          .map((seuil, seuilIndex) => ({
            seuil,
            seuilIndex,
            fraction: (seuil - densitePrecedente) / (densiteCourante - densitePrecedente),
          }))
          .filter(({ fraction }) => fraction >= 0 && fraction <= 1)
          .sort((a, b) => a.fraction - b.fraction)

        transitions.forEach(({ seuil, seuilIndex, fraction }) => {
          const tempsTransition = precedent.temps_s + (courant.temps_s - precedent.temps_s) * fraction
          points.push(creerPointDensite(tempsTransition, seuil, [
            categoriesDensite[seuilIndex],
            categoriesDensite[seuilIndex + 1],
          ]))
        })
      }

      points.push(creerPointDensite(
        courant.temps_s,
        densiteCourante,
        densiteCourante == null ? [] : [categoriesDensite[categoriePourDensite(densiteCourante)]],
      ))
    }

    return points
  })()
  const formatDureeRalenti = (duree?: number | null) => {
    if (duree == null) return 'À calibrer'
    const minutes = Math.floor(duree / 60)
    const secondes = Math.floor(duree % 60)
    return `${minutes} min ${String(secondes).padStart(2, '0')} s`
  }
  const densiteActuelle = analyseCongestion?.densite_vehicules_km
  const indicateurDensite = densiteActuelle == null ? null : obtenirEtatDensite(densiteActuelle)
  const genererReponseAssistant = (question: string) => {
    const q = question.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
    if (!videoAnalysee) {
      return 'Aucune vidéo terminée n’est disponible. Lancez ou terminez une analyse pour que je puisse répondre à partir de mesures réelles.'
    }
    if (!analyseCongestion) {
      return 'Les mesures de cette vidéo ne sont pas encore chargées. Réessayez dans un instant.'
    }

    const nomCamera = videoAnalysee.camera_nom || 'la caméra analysée'
    const instant = formatDuree(tempsLecture)
    const calibration = analyseCongestion.calibration_configuree
    const densite = analyseCongestion.densite_vehicules_km
    const vitesse = analyseCongestion.vitesse_moyenne_kmh
    const ralenti = analyseCongestion.duree_ralenti_s
    const valeurIndisponible = (mesure: string) => calibration
      ? `${mesure} indisponible : aucun échantillon ne la fournit à cet instant.`
      : `${mesure} indisponible : la caméra n’est pas calibrée.`
    const sujetsZones = /\b(zone|zones|quartier|quartiers|ville|carte|secteur|secteurs)\b/.test(q)
    const demandeTendance = /\bevol|tendance|ameli|degrad|augmente|diminue|recent/.test(q)
    const demandeCalibration = /\bcalibr|disponib|indisponib/.test(q)
    const demandeDensite = /\bdensite|vehicules?\s*(par|\/)\s*km/.test(q)
    const demandeVitesse = /\bvitesse|km\s*\/?\s*h|kmh/.test(q)
    const demandeRalenti = /\bralenti|ralentissement/.test(q)
    const demandeNiveau = /\bniveau|etat|categorie|fluide|modere|dense|congestion/.test(q)
    const demandeResume = /\bresume|situation|global|trafic|congestion/.test(q)

    if (sujetsZones) {
      return `Je n’ai pas de données géographiques par zone ou quartier. Je peux seulement décrire ${nomCamera} (vidéo au temps ${instant}) ; je ne peux donc pas localiser la congestion sur la carte de la ville.`
    }
    if (demandeCalibration) {
      return calibration
        ? `La caméra ${nomCamera} est calibrée. Les mesures physiques ne sont toutefois affichées que lorsqu’un échantillon correspondant est disponible.`
        : `La caméra ${nomCamera} n’est pas calibrée. La vitesse en km/h et la densité en véhicules/km ne sont donc pas fiables ou disponibles. Configurez les limites de zone et leur distance réelle dans Django Admin, puis relancez l’analyse.`
    }
    if (demandeTendance) {
      const densites = analyseCongestion.echantillons
        .map((echantillon) => echantillon.densite_vehicules_km)
        .filter((valeur): valeur is number => valeur != null)
      if (densites.length >= 2) {
        const debut = densites[0]
        const fin = densites[densites.length - 1]
        const variation = fin - debut
        const tolerance = Math.max(Math.abs(debut) * 0.05, 1)
        const evolution = variation > tolerance
          ? 'La densité augmente : la circulation se dégrade.'
          : variation < -tolerance
            ? 'La densité diminue : la circulation s’améliore.'
            : 'La densité reste globalement stable.'
        return `${evolution} Elle est passée de ${debut.toFixed(1)} à ${fin.toFixed(1)} véh./km sur les échantillons disponibles des 60 dernières secondes de la vidéo.`
      }
      const vitesses = analyseCongestion.echantillons
        .map((echantillon) => echantillon.vitesse_moyenne_kmh)
        .filter((valeur): valeur is number => valeur != null)
      if (vitesses.length >= 2) {
        const debut = vitesses[0]
        const fin = vitesses[vitesses.length - 1]
        const variation = fin - debut
        const tolerance = Math.max(Math.abs(debut) * 0.05, 1)
        const evolution = variation > tolerance
          ? 'La vitesse augmente : la circulation semble s’améliorer.'
          : variation < -tolerance
            ? 'La vitesse baisse : la circulation semble se dégrader.'
            : 'La vitesse reste globalement stable.'
        return `${evolution} Elle est passée de ${debut.toFixed(1)} à ${fin.toFixed(1)} km/h sur les échantillons disponibles des 60 dernières secondes de la vidéo.`
      }
      return calibration
        ? 'Je ne peux pas encore déterminer une évolution : il faut au moins deux échantillons mesurés dans la fenêtre récente.'
        : 'Je ne peux pas déterminer l’évolution, car la caméra n’est pas calibrée et les mesures physiques ne sont pas disponibles.'
    }

    const reponses: string[] = []
    if (demandeDensite || demandeNiveau) {
      if (densite == null) {
        reponses.push(valeurIndisponible('La densité'))
      } else {
        const niveau = obtenirEtatDensite(densite).label
        reponses.push(`À ${instant}, la densité est de ${densite.toFixed(1)} véh./km : niveau ${niveau.toLowerCase()} (seuils configurés : 300, 600 et 900 véh./km).`)
      }
    }
    if (demandeVitesse) {
      reponses.push(vitesse == null
        ? valeurIndisponible('La vitesse moyenne')
        : `La vitesse moyenne sur la fenêtre analysée est de ${vitesse.toFixed(1)} km/h.`)
    }
    if (demandeRalenti) {
      reponses.push(ralenti == null
        ? valeurIndisponible('La durée de ralentissement')
        : `La durée de ralentissement enregistrée est de ${formatDureeRalenti(ralenti)}.`)
    }
    if (demandeResume || reponses.length === 0) {
      const resume = [`Pour ${nomCamera}, au temps ${instant} de la vidéo :`]
      resume.push(densite == null
        ? valeurIndisponible('La densité')
        : `densité ${densite.toFixed(1)} véh./km (${obtenirEtatDensite(densite).label.toLowerCase()}).`)
      resume.push(vitesse == null
        ? valeurIndisponible('La vitesse moyenne')
        : `vitesse moyenne ${vitesse.toFixed(1)} km/h.`)
      resume.push(ralenti == null
        ? valeurIndisponible('La durée de ralentissement')
        : `ralentissement ${formatDureeRalenti(ralenti)}.`)
      if (!calibration) resume.push('La caméra n’est pas calibrée ; les mesures physiques nécessitent une calibration.')
      return resume.join(' ')
    }
    return reponses.join(' ')
  }
  const envoyerQuestionAssistant = (question: string) => {
    const questionNettoyee = question.trim()
    if (!questionNettoyee) return
    setAssistantMessages((messages) => [
      ...messages,
      { role: 'user', content: questionNettoyee },
      { role: 'assistant', content: genererReponseAssistant(questionNettoyee) },
    ])
    setAssistantQuestion('')
  }
  const statutAnalyse = videoRecente?.statut || 'en_attente'
  const initialsUtilisateur = user?.username.slice(0, 2).toUpperCase() || ''

  const ouvrirEditionProfil = () => {
    if (!user) return
    setProfileForm({
      username: user.username,
      first_name: user.first_name || '',
      last_name: user.last_name || '',
    })
    setProfileError(null)
    setProfileMenuOpen(false)
    setProfileDialogOpen(true)
  }

  const enregistrerProfil = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setProfileSaving(true)
    setProfileError(null)
    try {
      await updateProfile({
        username: profileForm.username.trim(),
        first_name: profileForm.first_name.trim(),
        last_name: profileForm.last_name.trim(),
      })
      setProfileDialogOpen(false)
    } catch (error: any) {
      const data = error.response?.data
      const message = data?.detail
        || data?.username?.[0]
        || data?.first_name?.[0]
        || data?.last_name?.[0]
        || "Impossible d'enregistrer les modifications du profil."
      setProfileError(message)
    } finally {
      setProfileSaving(false)
    }
  }

  const synchroniserLecteurs = (
    maitre: HTMLVideoElement,
    action: 'play' | 'pause' | 'time' | 'rate',
  ) => {
    const lecteurs = [
      videoSourceRef.current,
      videoAnalyseeRef.current,
    ]
    lecteurs.forEach((lecteur) => {
      if (!lecteur || lecteur === maitre) return
      if (action === 'time' && Math.abs(lecteur.currentTime - maitre.currentTime) > 0.3) {
        lecteur.currentTime = maitre.currentTime
      } else if (action === 'play') {
        lecteur.currentTime = maitre.currentTime
        lecteur.playbackRate = maitre.playbackRate
        if (lecteur.paused) {
          lecteur.play().catch((error) => console.error('Impossible de synchroniser une visualisation vidéo.', error))
        }
      } else if (action === 'pause' && !lecteur.paused) {
        lecteur.pause()
      } else if (action === 'rate') {
        lecteur.playbackRate = maitre.playbackRate
      }
    })
  }

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)]">
      <main>
        <header className="flex min-h-16 flex-col justify-between gap-3 border-b border-[var(--border)] bg-[var(--app-bg)] px-4 py-3 sm:flex-row sm:items-center lg:px-6">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold">Tableau de bord</h1>
          </div>
          <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
            {user && (
              <div className="relative border-l border-[var(--border)] pl-4">
                <button
                  type="button"
                  aria-label={`Profil de ${user.username}`}
                  aria-haspopup="menu"
                  aria-expanded={profileMenuOpen}
                  onClick={() => setProfileMenuOpen((open) => !open)}
                  className="flex items-center gap-2 rounded-lg p-1 text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-raised)] font-mono text-xs text-[var(--accent)]">{initialsUtilisateur}</span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${profileMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {profileMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Profil utilisateur"
                    className="absolute right-0 top-full z-50 mt-2 min-w-40 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xl"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={ouvrirEditionProfil}
                      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)]"
                    >
                      <Settings className="h-4 w-4" />
                      Modifier le profil
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false)
                        void logout()
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[var(--status-error)] transition-colors hover:bg-[var(--surface-raised)]"
                    >
                      <LogOut className="h-4 w-4" />
                      Déconnexion
                    </button>
                  </div>
                )}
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

        <div className="grid grid-cols-1 gap-4 p-4 lg:gap-5 lg:p-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="min-w-0 space-y-4">
            <article className="overflow-hidden rounded-none border border-[var(--border)] bg-[var(--surface)]">
              <div className="relative h-[24rem] w-full bg-[var(--surface-raised)] sm:h-[28rem]">
                {mapLoadError ? (
                  <div role="alert" aria-label="La carte TAG-IP n’a pas pu être chargée" className="flex h-full items-center justify-center gap-3 px-6">
                    <a
                      href="https://traffic.tag-ip.com/"
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Ouvrir TAG-IP dans un nouvel onglet"
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-white"
                    >
                      <ExternalLink className="h-5 w-5" />
                    </a>
                  </div>
                ) : (
                  <>
                    <iframe
                      title="Carte du trafic TAG-IP"
                      src="https://traffic.tag-ip.com/"
                      onLoad={() => setMapLoaded(true)}
                      onError={() => setMapLoadError(true)}
                      referrerPolicy="strict-origin-when-cross-origin"
                      className="h-full w-full border-0"
                    />
                    {!mapLoaded && (
                      <div aria-label="Chargement de la carte TAG-IP" className="absolute inset-0 flex items-center justify-center bg-[var(--surface-raised)]">
                        <Loader2 className="h-5 w-5 animate-spin text-[var(--text-secondary)]" />
                      </div>
                    )}
                  </>
                )}
              </div>
            </article>

            <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                
                <article className="overflow-hidden rounded-none border border-[var(--border)] bg-[var(--surface)]">
                  {videoSourceIntrouvable ? (
                    <div aria-label="Vidéo source indisponible" className="flex aspect-video items-center justify-center text-[var(--text-muted)]">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                  ) : (
                    <video
                      ref={videoSourceRef}
                      src={`${api.defaults.baseURL}/media/video.mp4/`}
                      muted
                      playsInline
                      preload="metadata"
                      onError={() => setVideoSourceIntrouvable(true)}
                      onLoadedMetadata={(event) => {
                        const maitre = videoAnalyseeRef.current
                        if (!maitre) return
                        event.currentTarget.currentTime = maitre.currentTime
                        event.currentTarget.playbackRate = maitre.playbackRate
                        if (!maitre.paused) {
                          event.currentTarget.play().catch((error) => console.error('Impossible de synchroniser la vidéo source.', error))
                        }
                      }}
                      className="aspect-video w-full bg-black object-contain"
                    />
                  )}
                </article>
              </div>
              <div className="space-y-2">
                
                <article className="overflow-hidden rounded-none border border-[var(--border)] bg-[var(--surface)]">
                  {videoAnalyseeIntrouvable ? (
                    <div aria-label="Vidéo analysée indisponible" className="flex aspect-video items-center justify-center text-[var(--text-muted)]">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                  ) : (
                    <video
                      ref={videoAnalyseeRef}
                      src={`${api.defaults.baseURL}/media/output.mp4/`}
                      aria-label="Vidéo analysée output.mp4"
                      autoPlay
                      muted
                      controls
                      playsInline
                      preload="metadata"
                      onError={() => setVideoAnalyseeIntrouvable(true)}
                      onLoadedMetadata={(event) => {
                        const maitre = event.currentTarget
                        setTempsLecture(maitre.currentTime)
                        maitre.play().catch((error) => console.error('Impossible de démarrer automatiquement la vidéo analysée.', error))
                      }}
                      onTimeUpdate={(event) => {
                        const maitre = event.currentTarget
                        setTempsLecture(maitre.currentTime)
                        synchroniserLecteurs(maitre, 'time')
                      }}
                      onSeeking={(event) => {
                        setTempsLecture(event.currentTarget.currentTime)
                        synchroniserLecteurs(event.currentTarget, 'time')
                      }}
                      onSeeked={(event) => synchroniserLecteurs(event.currentTarget, 'time')}
                      onPlay={(event) => synchroniserLecteurs(event.currentTarget, 'play')}
                      onPause={(event) => synchroniserLecteurs(event.currentTarget, 'pause')}
                      onRateChange={(event) => synchroniserLecteurs(event.currentTarget, 'rate')}
                      className="aspect-video w-full bg-black object-contain"
                    />
                  )}
                </article>
              </div>
            </div>

          </section>

          <article className="w-full rounded-none border border-[var(--border)] bg-[var(--surface)] p-4 lg:col-span-2 lg:row-start-2">
              <h2 className="mb-2 text-sm font-semibold">Analyse de congestion</h2>
              
              {graphiqueEmbouteillageErreur ? (
                <p role="alert" className="flex aspect-[6/2.8] items-center justify-center text-center text-xs text-[var(--status-error)]">
                  {graphiqueEmbouteillageErreur}
                </p>
              ) : videoRecente?.statut === 'en_cours' ? (
                <div className="flex aspect-[6/2.8] items-center justify-center px-4 text-center text-xs text-[var(--text-secondary)]">
                  L’analyse de la vidéo est en cours. Les mesures s’afficheront dès qu’elles seront disponibles.
                </div>
              ) : videoRecente?.statut === 'erreur' ? (
                <p role="alert" className="flex aspect-[6/2.8] items-center justify-center px-4 text-center text-xs text-[var(--status-error)]">
                  {videoRecente.message_erreur || "L’analyse de la vidéo a échoué. Relancez l’analyse pour afficher la congestion."}
                </p>
              ) : !videoAnalysee ? (
                <div className="flex aspect-[6/2.8] items-center justify-center px-4 text-center text-xs text-[var(--text-muted)]">
                  {videoRecente
                    ? "Aucune analyse terminée. Lancez l’analyse de la vidéo pour afficher la densité du trafic."
                    : "Aucune vidéo analysée n’est disponible pour afficher la congestion."}
                </div>
              ) : !analyseCongestion ? (
                <div aria-label="Chargement de l’analyse du trafic" className="flex aspect-[6/2.8] items-center justify-center text-xs text-[var(--text-muted)]">
                  Chargement de l’analyse…
                </div>
              ) : (
                <div className="space-y-4">
                  {!analyseCongestion.calibration_configuree && (
                    <p className="border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 p-3 text-xs text-[var(--text-secondary)]">
                      Pour calculer des km/h et des véhicules/km, configurez la caméra dans Django Admin → Trafic → Caméras :
                      indiquez la position verticale des deux limites de la zone (entre 0 et 1) et leur distance réelle en mètres,
                      puis relancez l’analyse vidéo.
                    </p>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="border border-[var(--border)] p-3">
                      <p className="text-xs text-[var(--text-secondary)]">Vitesse moyenne</p>
                      <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                        {analyseCongestion.vitesse_moyenne_kmh == null
                          ? (analyseCongestion.calibration_configuree ? 'Mesure en cours' : 'À calibrer')
                          : `${analyseCongestion.vitesse_moyenne_kmh.toFixed(1)} km/h`}
                      </p>
                    </div>
                    <div className="border border-[var(--border)] p-3">
                      <p className="text-xs text-[var(--text-secondary)]">Densité du trafic</p>
                      <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                        {densiteActuelle == null
                          ? 'À calibrer'
                          : `${densiteActuelle.toFixed(1)} véh./km`}
                      </p>
                      <div
                        role="status"
                        aria-label={indicateurDensite ? `Densité ${indicateurDensite.label.toLowerCase()}` : 'État de densité indisponible'}
                        className="mt-2 flex items-center gap-2 text-xs text-[var(--text-secondary)]"
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: indicateurDensite?.couleur ?? 'var(--text-muted)' }}
                        />
                        <span>{indicateurDensite?.label ?? 'État indisponible'}</span>
                      </div>
                    </div>
                    <div className="border border-[var(--border)] p-3">
                      <p className="text-xs text-[var(--text-secondary)]">Durée du ralentissement</p>
                      <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
                        {formatDureeRalenti(analyseCongestion.duree_ralenti_s)}
                      </p>
                    </div>
                  </div>

                  {analyseCongestion.calibration_configuree && (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      <article className="border border-[var(--border)] p-3">
                        <h3 className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Vitesse moyenne (km/h)</h3>
                        <div className="h-52">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={mesuresGraphiques}>
                              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                              <XAxis dataKey="temps_affiche" stroke="var(--text-muted)" fontSize={10} minTickGap={20} />
                              <YAxis stroke="var(--text-muted)" fontSize={10} />
                              <Tooltip
                                labelFormatter={(_, payload) => payload?.[0]?.payload?.temps_s != null ? `${payload[0].payload.temps_s.toFixed(1)} s` : ''}
                                formatter={(value: number) => [`${value.toFixed(1)} km/h`, 'Vitesse moyenne']}
                                contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                              />
                              <Bar dataKey="vitesse_moyenne_kmh" fill="#38BDF8" isAnimationActive={false} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </article>
                      <article className="border border-[var(--border)] p-3">
                        <h3 className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Densité du trafic (véh./km)</h3>
                        <div className="h-52">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={mesuresDensiteGraphiques}>
                              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                              <XAxis
                                dataKey="temps_s"
                                type="number"
                                domain={['dataMin', 'dataMax']}
                                tickFormatter={(value: number) => `${Math.floor(value)} s`}
                                stroke="var(--text-muted)"
                                fontSize={10}
                                minTickGap={20}
                              />
                              <YAxis stroke="var(--text-muted)" fontSize={10} />
                              <Tooltip
                                labelFormatter={(_, payload) => payload?.[0]?.payload?.temps_s != null ? `${payload[0].payload.temps_s.toFixed(1)} s` : ''}
                                formatter={(value: number, name: string) => [`${value.toFixed(1)} véh./km`, name]}
                                contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                              />
                              <Line type="monotone" dataKey="densite_fluide" name="Fluide" stroke="#22C55E" dot={false} connectNulls={false} isAnimationActive={false} />
                              <Line type="monotone" dataKey="densite_modere" name="Modéré" stroke="#EAB308" dot={false} connectNulls={false} isAnimationActive={false} />
                              <Line type="monotone" dataKey="densite_dense" name="Dense" stroke="#F97316" dot={false} connectNulls={false} isAnimationActive={false} />
                              <Line type="monotone" dataKey="densite_tres_dense" name="Très dense" stroke="#EF4444" dot={false} connectNulls={false} isAnimationActive={false} />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)]">
                          {[
                            { label: 'Fluide', couleur: '#22C55E' },
                            { label: 'Modéré', couleur: '#EAB308' },
                            { label: 'Dense', couleur: '#F97316' },
                            { label: 'Très dense', couleur: '#EF4444' },
                          ].map((item) => (
                            <span key={item.label} className="inline-flex items-center gap-2">
                              <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: item.couleur }} />
                              {item.label}
                            </span>
                          ))}
                        </div>
                      </article>
                    </div>
                  )}
                </div>
              )}
          </article>

          <section className="space-y-4 lg:col-start-2 lg:row-start-1">
            <article className="rounded-none border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="mb-4 text-sm font-semibold">Légende de la circulation</h2>
              <div className="space-y-3">
                {[
                  { label: 'Forte congestion', couleur: 'var(--status-error)' },
                  { label: 'Circulation ralentie', couleur: '#FBBF24' },
                  { label: 'Circulation fluide', couleur: 'var(--status-success)' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.couleur }} />
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </article>

            <article className="rounded-none border border-[var(--border)] bg-[var(--surface)] p-4">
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

            <article className="rounded-none border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="text-sm font-semibold">Total des véhicules</h2>
              <p className="mt-3 font-mono text-4xl font-semibold tabular-nums">{passagesCourants.length}</p>
            </article>

            <article className="rounded-none border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="mb-3 text-sm font-semibold">Répartition par type</h2>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={compteursParType}>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="type" stroke="var(--text-muted)" fontSize={11} />
                    <YAxis stroke="var(--text-muted)" fontSize={11} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', color: 'var(--text-primary)' }} />
                    <Bar dataKey="nombre" radius={[4, 4, 0, 0]}>
                      {compteursParType.map((item) => (
                        <Cell key={item.type} fill={COULEURS_TYPES_VEHICULES[item.type] ?? 'var(--accent)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

          </section>
        </div>
      </main>
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
        {assistantOuvert && (
          <section
            id="assistant-trafic-panel"
            aria-label="Conversation avec l’assistant trafic"
            className="flex h-[min(34rem,calc(100vh-7rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-xl bg-black/65 shadow-2xl backdrop-blur-lg"
          >
            <div
              role="log"
              aria-label="Messages de la conversation"
              aria-live="polite"
              className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-transparent p-5"
            >
              {assistantMessages.map((message, index) => (
                <div
                  key={`${index}-${message.role}`}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <p className={`max-w-[88%] whitespace-pre-wrap px-2 py-2 text-sm leading-relaxed ${
                    message.role === 'user'
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }`}>
                    {message.content}
                  </p>
                </div>
              ))}
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault()
                envoyerQuestionAssistant(assistantQuestion)
              }}
              className="flex gap-2 p-3"
            >
              <label htmlFor="assistant-trafic-question" className="sr-only">Votre question sur le trafic</label>
              <input
                id="assistant-trafic-question"
                type="text"
                maxLength={300}
                value={assistantQuestion}
                onChange={(event) => setAssistantQuestion(event.target.value)}
                placeholder="Posez une question…"
                className="h-9 min-w-0 flex-1 rounded-md border-0 bg-white/10 px-3 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              />
              <button
                type="submit"
                aria-label="Envoyer la question"
                disabled={!assistantQuestion.trim()}
                className="flex h-9 w-10 shrink-0 items-center justify-center rounded-md bg-white/10 text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </section>
        )}
        <button
          type="button"
          aria-label={assistantOuvert ? 'Fermer l’assistant trafic' : 'Ouvrir l’assistant trafic'}
          aria-expanded={assistantOuvert}
          aria-controls="assistant-trafic-panel"
          onClick={() => setAssistantOuvert((ouvert) => !ouvert)}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-black/70 text-sky-300 shadow-xl backdrop-blur-lg transition-transform hover:scale-105 hover:text-sky-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
        >
          {assistantOuvert
            ? <X className="h-6 w-6" aria-hidden="true" />
            : <MessageCircle className="h-6 w-6" aria-hidden="true" />}
        </button>
      </div>
      {profileDialogOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-dialog-title"
            className="w-full max-w-lg border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 id="profile-dialog-title" className="text-xl font-semibold">Modifier le profil</h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">L’adresse e-mail ne peut pas être modifiée ici.</p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setProfileDialogOpen(false)}
                disabled={profileSaving}
                className="flex h-9 w-9 items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={enregistrerProfil} className="space-y-4">
              <div>
                <label htmlFor="profile-username" className="etiquette">Nom d’utilisateur</label>
                <input
                  id="profile-username"
                  type="text"
                  required
                  maxLength={150}
                  autoComplete="username"
                  value={profileForm.username}
                  onChange={(event) => setProfileForm((form) => ({ ...form, username: event.target.value }))}
                  className="champ"
                />
              </div>
              <div>
                <label htmlFor="profile-first-name" className="etiquette">Prénom</label>
                <input
                  id="profile-first-name"
                  type="text"
                  maxLength={150}
                  autoComplete="given-name"
                  value={profileForm.first_name}
                  onChange={(event) => setProfileForm((form) => ({ ...form, first_name: event.target.value }))}
                  className="champ"
                />
              </div>
              <div>
                <label htmlFor="profile-last-name" className="etiquette">Nom</label>
                <input
                  id="profile-last-name"
                  type="text"
                  maxLength={150}
                  autoComplete="family-name"
                  value={profileForm.last_name}
                  onChange={(event) => setProfileForm((form) => ({ ...form, last_name: event.target.value }))}
                  className="champ"
                />
              </div>
              <div>
                <label htmlFor="profile-email" className="etiquette">Adresse e-mail</label>
                <input
                  id="profile-email"
                  type="email"
                  value={user?.email || ''}
                  readOnly
                  aria-readonly="true"
                  className="champ cursor-not-allowed opacity-60"
                />
              </div>
              {profileError && (
                <p role="alert" className="text-sm text-[var(--status-error)]">{profileError}</p>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileDialogOpen(false)}
                  disabled={profileSaving}
                  className="btn-secondaire"
                >
                  Annuler
                </button>
                <button type="submit" disabled={profileSaving} className="btn-primaire disabled:opacity-60">
                  {profileSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Enregistrer
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
