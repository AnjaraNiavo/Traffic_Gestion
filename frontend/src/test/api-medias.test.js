import { describe, expect, it, vi, beforeEach } from 'vitest'

// L'instance axios doit etre creee avant l'import de api.js (vi.mock est
// remontee en haut du fichier par Vitest).
const { instance } = vi.hoisted(() => ({
  instance: {
    get: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}))

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => instance),
    post: vi.fn(),
  },
}))

import api, { getMedias, getVarianteMedia } from '../api/api'

const reponseMedias = {
  data: {
    variantes: [
      {
        variante: 'source',
        url: '/api/medias/source/?token=abc',
        fichier: 'video.mp4',
        taille_octets: 1234,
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
        taille_octets: 567,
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

describe('API medias', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('getMedias interroge /medias/ et renvoie les variantes signees', async () => {
    instance.get.mockResolvedValue(reponseMedias)

    const donnees = await getMedias()

    expect(instance.get).toHaveBeenCalledWith('/medias/')
    expect(donnees.variantes).toHaveLength(2)
    expect(donnees.pas_echantillonnage).toBe(2)
    expect(donnees.variantes[0].url).toContain('token=')
  })

  it('getVarianteMedia renvoie la variante demandee', async () => {
    instance.get.mockResolvedValue(reponseMedias)

    const variante = await getVarianteMedia('annotee')

    expect(variante.variante).toBe('annotee')
    expect(variante.fps).toBe(12.5)
  })

  it('getVarianteMedia leve une erreur si la variante est inconnue', async () => {
    instance.get.mockResolvedValue(reponseMedias)

    await expect(getVarianteMedia('inexistante')).rejects.toThrow(/Variante media inconnue/)
  })

  it('l\'instance axios interroge le proxy /api par defaut', () => {
    expect(api).toBe(instance)
  })
})
