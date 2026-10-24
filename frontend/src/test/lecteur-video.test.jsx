import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import LecteurVideo from '../components/LecteurVideo'
import api from '../api/api'

vi.mock('../api/api', () => {
  const instance = {
    get: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  }
  return { default: instance }
})

const reponseMedias = {
  data: {
    variantes: [
      {
        variante: 'source',
        url: '/api/medias/source/?token=abc',
        fichier: 'video.mp4',
        fps: 25,
        duree_s: 4,
        nb_images: 100,
        largeur: 1920,
        hauteur: 1080,
      },
      {
        variante: 'annotee',
        url: '/api/medias/annotee/?token=def',
        fichier: 'output.mp4',
        fps: 12.5,
        duree_s: 4,
        nb_images: 50,
        largeur: 1920,
        hauteur: 1080,
      },
    ],
    pas_echantillonnage: 2,
  },
}

// jsdom n'implemente pas la lecture : on simule les methodes HTMLMediaElement.
const installerMedia = (duree = 4) => {
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
  HTMLMediaElement.prototype.pause = vi.fn()
  HTMLMediaElement.prototype.load = vi.fn()

  Object.defineProperty(HTMLMediaElement.prototype, 'duration', {
    configurable: true,
    get() {
      return duree
    },
  })

  Object.defineProperty(HTMLMediaElement.prototype, 'paused', {
    configurable: true,
    get() {
      return this.__paused !== false
    },
  })
}

describe('LecteurVideo synchronise', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    installerMedia()
    api.get.mockResolvedValue(reponseMedias)
  })

  it('charge les medias et affiche les deux videos', async () => {
    render(<LecteurVideo />)

    await waitFor(() => {
      expect(screen.getByTestId('video-source')).toBeInTheDocument()
    })

    expect(api.get).toHaveBeenCalledWith('/medias/')
    expect(screen.getByTestId('video-annotee')).toBeInTheDocument()

    // Les URLs signees sont utilisees telles quelles.
    expect(screen.getByTestId('video-source')).toHaveAttribute('src', '/api/medias/source/?token=abc')
    expect(screen.getByTestId('video-annotee')).toHaveAttribute('src', '/api/medias/annotee/?token=def')

    // Le pas d'echantillonnage issu du backend est affiche.
    expect(screen.getByText(/1 image pour/i)).toHaveTextContent('1 image pour 2 de la source')
  })

  it('synchronise la video annotee sur la position de la source', async () => {
    render(<LecteurVideo />)

    const source = await screen.findByTestId('video-source')
    const annotee = screen.getByTestId('video-annotee')

    await act(async () => {
      source.currentTime = 2
      source.dispatchEvent(new Event('timeupdate'))
    })

    // La version annotee est recalee sur le meme instant (meme horloge).
    expect(annotee.currentTime).toBe(2)
  })

  it('recale la video annotee lors d\'un seek de la source', async () => {
    render(<LecteurVideo />)

    const source = await screen.findByTestId('video-source')
    const annotee = screen.getByTestId('video-annotee')

    await act(async () => {
      source.currentTime = 3
      source.dispatchEvent(new Event('seeked'))
    })

    expect(annotee.currentTime).toBe(3)
  })

  it('le bouton lecture demarre les deux videos', async () => {
    render(<LecteurVideo />)

    const source = await screen.findByTestId('video-source')
    const annotee = screen.getByTestId('video-annotee')
    const bouton = screen.getByTestId('btn-lecture')

    await userEvent.click(bouton)

    expect(source.play).toHaveBeenCalled()
    expect(annotee.play).toHaveBeenCalled()
    expect(bouton).toHaveTextContent('Pause')
  })

  it('affiche une erreur si les medias ne sont pas disponibles', async () => {
    api.get.mockRejectedValue(new Error('network'))

    render(<LecteurVideo />)

    await waitFor(() => {
      expect(screen.getByText(/Impossible de charger les vidéos/i)).toBeInTheDocument()
    })
  })

  it('affiche un message si aucune variante n\'est disponible', async () => {
    api.get.mockResolvedValue({ data: { variantes: [], pas_echantillonnage: 1 } })

    render(<LecteurVideo />)

    await waitFor(() => {
      expect(screen.getByText(/Aucune vidéo disponible/i)).toBeInTheDocument()
    })
  })
})
