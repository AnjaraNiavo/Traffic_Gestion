import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '../App'
import api from '../api/api'

vi.mock('../api/api', () => {
  const instance = {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  }
  return { default: instance, setTokenListener: vi.fn() }
})

const reponseConnexion = {
  data: { access: 'access-token-123', refresh: 'refresh-token-123' },
}

const reponseMoi = {
  data: { id: 1, username: 'niavoanjara23', email: 'a@b.com', est_superuser: false },
}

const reponseStats = {
  data: {
    total: 12,
    aujourd_hui: 3,
    par_type: [{ type: 'voiture', nombre: 12 }],
    par_sens: [{ sens: 'entree', nombre: 12 }],
    par_jour: [{ date: '2026-10-22', total: 12, voiture: 12, moto: 0, bus: 0, camion: 0 }],
  },
}

// Le mock repond en fonction de l'URL appelee (comme le vrai backend).
const reponsesParUrl = {
  '/auth/moi/': reponseMoi,
  '/statistiques/': reponseStats,
  '/cameras/': { data: [{ id: 1, nom: 'Camera Nord' }] },
  '/videos/': { data: [] },
}

const routerApi = (url) => {
  const cle = Object.keys(reponsesParUrl).find((route) => url?.includes(route))
  if (!cle) return Promise.reject(new Error(`URL non mockee : ${url}`))
  return Promise.resolve(reponsesParUrl[cle])
}

describe('Flux d\'authentification', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    window.history.pushState({}, '', '/connexion')
  })

  it('connexion : persiste les tokens, charge l\'utilisateur et accède au tableau de bord', async () => {
    api.post.mockResolvedValue(reponseConnexion)
    api.get.mockImplementation((url) => routerApi(url))

    render(<App />)

    await userEvent.type(screen.getByLabelText(/Nom d'utilisateur/i), 'niavoanjara23')
    await userEvent.type(screen.getByLabelText(/Mot de passe/i), 'Motdepasse123!')
    await userEvent.click(screen.getByRole('button', { name: /Se connecter/i }))

    await waitFor(() => {
      expect(localStorage.getItem('access_token')).toBe('access-token-123')
      expect(localStorage.getItem('refresh_token')).toBe('refresh-token-123')
    })

    // L'utilisateur est charge via /auth/moi/
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/auth/moi/', expect.anything())
    })

    // La route protegee est accessible : le tableau de bord est affiche
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Tableau de bord/i })
      ).toBeInTheDocument()
    })

    // Le nom de l'utilisateur connecte est visible dans la barre de navigation
    expect(screen.getByText('niavoanjara23')).toBeInTheDocument()
  })

  it('connexion : affiche une erreur si les identifiants sont invalides', async () => {
    api.post.mockRejectedValue({
      response: { data: { detail: 'Identifiants invalides' } },
    })
    api.get.mockImplementation((url) => routerApi(url))

    render(<App />)

    await userEvent.type(screen.getByLabelText(/Nom d'utilisateur/i), 'inconnu')
    await userEvent.type(screen.getByLabelText(/Mot de passe/i), 'mauvais')
    await userEvent.click(screen.getByRole('button', { name: /Se connecter/i }))

    await waitFor(() => {
      expect(screen.getByText(/Identifiants invalides/i)).toBeInTheDocument()
    })

    expect(localStorage.getItem('access_token')).toBeNull()
  })
})
