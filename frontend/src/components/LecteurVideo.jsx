import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../api/api'

/**
 * Lecteur video synchronise source / annotee.
 *
 * La video annotee est un echantillonnage de la source : une image annotee
 * vaut ``pas_echantillonnage`` images source (2 par defaut), mais les deux
 * videos partagent la meme horloge. Les deux balises <video> sont donc
 * pilotees a partir d'une seule reference temporelle : la video source.
 */
export default function LecteurVideo() {
  const [medias, setMedias] = useState(null)
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [lecture, setLecture] = useState(false)
  const [temps, setTemps] = useState(0)
  const [duree, setDuree] = useState(0)

  const refSource = useRef(null)
  const refAnnotee = useRef(null)

  // Charge les variantes diffusables (URL signees).
  useEffect(() => {
    let annule = false

    const charger = async () => {
      try {
        const { data } = await api.get('/medias/')
        if (annule) return
        setMedias(data)
      } catch (err) {
        if (!annule) setErreur('Impossible de charger les vidéos.')
      } finally {
        if (!annule) setChargement(false)
      }
    }

    charger()
    return () => {
      annule = true
    }
  }, [])

  const source = medias?.variantes?.find((v) => v.variante === 'source')
  const annotee = medias?.variantes?.find((v) => v.variante === 'annotee')

  // Reference temporelle partagee : la position de la video source.
  const synchroniser = useCallback(() => {
    const elementSource = refSource.current
    const elementAnnotee = refAnnotee.current
    if (!elementSource) return

    const position = elementSource.currentTime
    setTemps(position)
    setDuree(elementSource.duration || 0)

    if (elementAnnotee && Number.isFinite(elementAnnotee.duration)) {
      // Meme horloge : on impose a la version annotee le meme instant.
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


  // La source pilote la lecture : on reagit a ses evenements.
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
  // Lancement automatique de la vidéo dès que la source est chargée.
  // On évite de relancer la lecture à chaque actualisation : un simple
  // indicateur garde une trace de l'état de lecture.
  useEffect(() => {
    const elementSource = refSource.current
    if (!elementSource) return

    // Si la vidéo est déjà en cours de lecture (par exemple reprise manuelle)
    // on ne relance pas. Par défaut, on démarre la lecture.
    if (!elementSource.paused) {
      setLecture(true)
      return
    }

    const jouer = async () => {
      try {
        await elementSource.play().catch(() => {})
        setLecture(true)
      } catch {
        // En cas d'erreur de lecture (ex: mémoire insuffisante), on laisse
        // l'utilisateur lancer la lecture manuellement.
      }
    }

    jouer()

    return () => {
      // Ne pas mettre fin à la lecture quand le composant se démonte :
      // la vidéo continue d'être analysée en arrière-plan par le serveur.
    }
  }, [source?.url])

  const basculerLecture = async () => {

  const basculerLecture = async () => {
    const elementSource = refSource.current
    const elementAnnotee = refAnnotee.current
    if (!elementSource) return

    if (elementSource.paused) {
      // Redemarre les deux videos a l'instant courant.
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

  const seek = (position) => {
    const elementSource = refSource.current
    if (!elementSource) return
    elementSource.currentTime = position
    synchroniser()
  }

  const formater = (secondes) => {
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

  if (!source) {
    return (
      <div className="carte-p">
        <h3 className="mb-2 text-lg font-semibold">Lecteur vidéo</h3>
        <p className="text-sm text-gray-400">Aucune vidéo disponible pour le moment.</p>
      </div>
    )
  }

  return (
    <div className="carte-p">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold">Lecteur vidéo</h3>
          <p className="mt-1 text-sm text-gray-400">
            Source et version annotée, synchronisées sur la même horloge.
          </p>
        </div>
        <span className="self-start rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-gray-300">
          {formater(temps)} / {formater(duree)}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <figure>
          <video
            ref={refSource}
            src={source.url}
            playsInline
            preload="metadata"
            className="w-full rounded-xl border border-white/10 bg-black"
            data-testid="video-source"
          />
          <figcaption className="mt-2 text-xs text-gray-400">
            Source · {source.fps ? `${source.fps} img/s` : '—'}
          </figcaption>
        </figure>

        <figure>
          {annotee ? (
            <>
              <video
                ref={refAnnotee}
                src={annotee.url}
                playsInline
                preload="metadata"
                className="w-full rounded-xl border border-white/10 bg-black"
                data-testid="video-annotee"
              />
              <figcaption className="mt-2 text-xs text-gray-400">
                Annotée · {annotee.fps ? `${annotee.fps} img/s` : '—'} · 1 image pour{' '}
                {medias.pas_echantillonnage} de la source
              </figcaption>
            </>
          ) : (
            <div className="flex h-full min-h-[180px] items-center justify-center rounded-xl border border-dashed border-white/15 text-sm text-gray-500">
              Version annotée indisponible
            </div>
          )}
        </figure>
      </div>


  )
}

