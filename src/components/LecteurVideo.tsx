import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../api/api'
import { MediasResponse } from '../types'
import { Play, Pause, RotateCcw, Volume2, VolumeX, AlertTriangle, FileVideo, Clock } from 'lucide-react'

/**
 * Lecteur vidéo synchronisé source / annotée.
 *
 * Règles strictes :
 * - Si video.mp4 est absente, affiche un message clair invitant à l'ajouter dans backend/DATA/.
 * - Aucune vidéo fictive, aucun résultat simulé.
 * - Si output.mp4 est absente, indique clairement que l'analyse YOLO n'a pas encore été effectuée.
 * - La lecture n'incrémente jamais artificiellement les compteurs.
 */
export default function LecteurVideo() {
  const [medias, setMedias] = useState<MediasResponse | null>(null)
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [lecture, setLecture] = useState(false)
  const [temps, setTemps] = useState(0)
  const [duree, setDuree] = useState(0)
  const [muet, setMuet] = useState(true)

  const refSource = useRef<HTMLVideoElement | null>(null)
  const refAnnotee = useRef<HTMLVideoElement | null>(null)

  const charger = async () => {
    try {
      const { data } = await api.get('/medias/')
      setMedias(data)
    } catch {
      setErreur('Impossible de vérifier l\'état des fichiers vidéo.')
    } finally {
      setChargement(false)
    }
  }

  useEffect(() => {
    charger()
  }, [])

  const source = medias?.variantes?.find((v) => v.variante === 'source')
  const annotee = medias?.variantes?.find((v) => v.variante === 'annotee')

  // Référence temporelle partagée
  const synchroniser = useCallback(() => {
    const elementSource = refSource.current
    const elementAnnotee = refAnnotee.current
    if (!elementSource) return

    const position = elementSource.currentTime
    setTemps(position)
    setDuree(elementSource.duration || 0)

    if (elementAnnotee && Number.isFinite(elementAnnotee.duration)) {
      if (Math.abs(elementAnnotee.currentTime - position) > 0.15) {
        elementAnnotee.currentTime = position
      }
      if (elementAnnotee.paused && !elementSource.paused) {
        elementAnnotee.play().catch(() => {})
      } else if (!elementAnnotee.paused && elementSource.paused) {
        elementAnnotee.pause()
      }
    }
  }, [])

  useEffect(() => {
    const elementSource = refSource.current
    if (!elementSource) return

    const surTemps = () => synchroniser()
    const surFin = () => {
      const elementAnnotee = refAnnotee.current
      if (elementAnnotee) {
        elementAnnotee.pause()
        elementAnnotee.currentTime = 0
      }
      setLecture(false)
    }

    elementSource.addEventListener('timeupdate', surTemps)
    elementSource.addEventListener('seeked', surTemps)
    elementSource.addEventListener('loadedmetadata', surTemps)
    elementSource.addEventListener('ended', surFin)

    return () => {
      elementSource.removeEventListener('timeupdate', surTemps)
      elementSource.removeEventListener('seeked', surTemps)
      elementSource.removeEventListener('loadedmetadata', surTemps)
      elementSource.removeEventListener('ended', surFin)
    }
  }, [synchroniser, source?.url])

  const basculerLecture = async () => {
    const elementSource = refSource.current
    const elementAnnotee = refAnnotee.current
    if (!elementSource) return

    if (elementSource.paused) {
      if (elementAnnotee) {
        elementAnnotee.currentTime = elementSource.currentTime
        elementAnnotee.play().catch(() => {})
      }
      await elementSource.play().catch(() => {})
      setLecture(true)
    } else {
      elementSource.pause()
      if (elementAnnotee) elementAnnotee.pause()
      setLecture(false)
    }
  }

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const position = parseFloat(e.target.value)
    const elementSource = refSource.current
    const elementAnnotee = refAnnotee.current
    if (!elementSource) return
    elementSource.currentTime = position
    if (elementAnnotee) {
      elementAnnotee.currentTime = position
    }
    setTemps(position)
    synchroniser()
  }

  const reinitialiser = () => {
    const elementSource = refSource.current
    const elementAnnotee = refAnnotee.current
    if (elementSource) elementSource.currentTime = 0
    if (elementAnnotee) elementAnnotee.currentTime = 0
    setTemps(0)
  }

  const basculerMuet = () => {
    const elementSource = refSource.current
    const elementAnnotee = refAnnotee.current
    const nouveau = !muet
    setMuet(nouveau)
    if (elementSource) elementSource.muted = nouveau
    if (elementAnnotee) elementAnnotee.muted = nouveau
  }

  const formater = (secondes: number) => {
    if (!Number.isFinite(secondes) || secondes < 0) return '00:00'
    const minutes = Math.floor(secondes / 60)
    const reste = Math.floor(secondes % 60)
    return `${String(minutes).padStart(2, '0')}:${String(reste).padStart(2, '0')}`
  }

  if (chargement) {
    return (
      <div className="carte-p">
        <div className="h-5 w-40 animate-pulse rounded bg-white/10"></div>
      </div>
    )
  }

  if (erreur) {
    return (
      <div className="carte-p">
        <h3 className="mb-2 text-lg font-semibold">Lecteur vidéo</h3>
        <p className="text-sm text-red-300">{erreur}</p>
      </div>
    )
  }

  // 1. CAS : Vidéo source absente dans backend/DATA/
  if (!source) {
    return (
      <div className="carte-p border-yellow-500/30 bg-yellow-500/5">
        <div className="flex flex-col items-center justify-center p-6 text-center sm:p-8">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-yellow-500/10 text-yellow-400">
            <FileVideo className="h-7 w-7" />
          </div>
          <h3 className="mb-2 text-lg font-bold text-white">Vidéo source absente</h3>
          <p className="max-w-md text-sm text-yellow-200/90 font-medium leading-relaxed">
            Veuillez ajouter la vidéo originale dans <code className="rounded bg-black/50 px-2 py-0.5 text-yellow-400 font-mono">backend/DATA/video.mp4</code>.
          </p>
          <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
            Aucune vidéo fictive ni détection simulée n'est affichée.
          </div>
        </div>
      </div>
    )
  }

  // 2. CAS : Vidéo source présente (avec ou sans output.mp4)
  return (
    <div className="carte-p">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold">Lecteur vidéo local</h3>
          <p className="mt-1 text-sm text-gray-400">
            {annotee
              ? 'Vidéo source originale et vidéo annotée par le modèle YOLO.'
              : 'Vidéo source originale (analyse YOLO non encore effectuée).'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-gray-300">
            {formater(temps)} / {formater(duree)}
          </span>
          <button
            type="button"
            data-testid="btn-lecture"
            onClick={basculerLecture}
            className="btn-primaire !px-4 !py-1.5 !text-xs"
          >
            {lecture ? (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Lecture
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Volet 1 : Vidéo source brute réelle */}
        <figure className="relative overflow-hidden rounded-xl border border-white/10 bg-black">
          <video
            ref={refSource}
            src={source.url}
            playsInline
            muted={muet}
            preload="metadata"
            className="aspect-video w-full object-cover"
            data-testid="video-source"
          />
          <div className="absolute left-3 top-3 rounded-full border border-white/20 bg-black/70 px-2.5 py-0.5 text-xs font-semibold backdrop-blur-sm">
            Source brute (backend/DATA/video.mp4)
          </div>
          <figcaption className="border-t border-white/5 bg-white/[0.02] p-2.5 text-xs text-gray-400">
            Source · {source.fps ? `${source.fps} img/s` : '—'}
          </figcaption>
        </figure>

        {/* Volet 2 : Vidéo annotée réelle ou état d'attente */}
        <figure className="relative overflow-hidden rounded-xl border border-white/10 bg-black">
          {annotee ? (
            <>
              <video
                ref={refAnnotee}
                src={annotee.url}
                playsInline
                muted={muet}
                preload="metadata"
                className="aspect-video w-full object-cover"
                data-testid="video-annotee"
              />
              <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-accent-400/40 bg-accent-400/10 px-2.5 py-0.5 text-xs font-semibold text-accent-300 backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-400" />
                Détections réelles YOLO (backend/DATA/output.mp4)
              </div>
              <figcaption className="border-t border-white/5 bg-white/[0.02] p-2.5 text-xs text-gray-400">
                Annotée · {annotee.fps ? `${annotee.fps} img/s` : '—'} · 1 image pour {medias?.pas_echantillonnage ?? 2} de la source
              </figcaption>
            </>
          ) : (
            <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-white/[0.01] p-6 text-center">
              <Clock className="mb-2 h-8 w-8 text-gray-500" />
              <div className="text-sm font-semibold text-gray-300">
                L'analyse n'a pas encore été effectuée
              </div>
              <p className="mt-1 max-w-xs text-xs text-gray-500">
                Le fichier <code className="text-accent-400 font-mono">backend/DATA/output.mp4</code> sera généré uniquement après une véritable analyse avec le modèle YOLO.
              </p>
            </div>
          )}
        </figure>
      </div>

      {/* Barre de contrôle interactive (la lecture n'incrémente pas les compteurs) */}
      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={basculerLecture}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-400 text-black transition hover:bg-accent-300"
            title={lecture ? 'Pause' : 'Lecture'}
          >
            {lecture ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={reinitialiser}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-gray-300 transition hover:border-white/30 hover:text-white"
            title="Revenir au début"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={basculerMuet}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-gray-300 transition hover:border-white/30 hover:text-white"
            title={muet ? 'Activer le son' : 'Couper le son'}
          >
            {muet ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="flex flex-1 items-center gap-3">
          <span className="text-xs text-gray-400 font-mono">{formater(temps)}</span>
          <input
            type="range"
            min={0}
            max={duree || 10}
            step={0.05}
            value={temps}
            onChange={seek}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/20 accent-accent-400"
          />
          <span className="text-xs text-gray-400 font-mono">{formater(duree)}</span>
        </div>
      </div>
    </div>
  )
}
