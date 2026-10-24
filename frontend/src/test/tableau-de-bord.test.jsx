import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import TableauDeBord from '../pages/TableauDeBord'
import { AuthProvider } from '../context/AuthContext'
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

// Le backend expose deux grandeurs : le nombre de passages (vehicules ayant
// franchi la ligne) et le nombre de vehicules distincts detectes par YOLO.
const reponsesParUrl = {
  '/auth/moi/': { data: { id: 1, username: 'test', email: 'a@b.com' } },
  '/statistiques/': {
    data: {
      total: 4,
      aujourd_hui: 2,
      par_type: [{ type: 'voiture', nombre: 4 }],
      par_sens: [{ sens: 'aller', nombre: 4 }],
      par_jour: [{ date: '2026-10-22', total: 4, voiture: 4, moto: 0, bus: 0, camion: 0 }],
      total_detectes: 11,
      aujourd_hui_detectes: 6,
      par_type_detectes: [
        { type: 'voiture', nombre: 8 },
        { type: 'bus', nombre: 3 },
      ],
    },
  },
  '/cameras/': { data: [{ id: 1, nom: 'Camera Nord' }] },
  '/videos/': { data: [] },
}

const routerApi = (url) => {
  const cle = Object.keys(reponsesParUrl).find((route) => url?.includes(route))
  if (!cle) return Promise.reject(new Error(`URL non mockee : ${url}`))
  return Promise.resolve(reponsesParUrl[cle])
}

const afficher = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <TableauDeBord />
      </AuthProvider>
    </MemoryRouter>
  )

describe('Tableau de bord - total de vehicules detectes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.setItem('access_token', 'access-token-123')
    api.get.mockImplementation((url) => routerApi(url))
  })

  it('affiche le nombre de vehicules distincts detectes, pas le nombre de passages', async () => {
    afficher()

    await waitFor(() => {
      expect(screen.getByText('Total des véhicules')).toBeInTheDocument()
    })

    // La carte "Total des vehicules" affiche les detections (11), pas les
    // passages (4).
    const carteTotal = screen.getByText('Total des véhicules').closest('div').parentElement
    expect(carteTotal).toHaveTextContent('11')
    expect(carteTotal).not.toHaveTextContent('>4<')

    // Les passages restent visibles, en information complementaire.
    expect(screen.getByText(/4 passage\(s\) de la ligne de comptage/i)).toBeInTheDocument()
  })

  it('affiche le total detecte du jour et la repartition par type', async () => {
    afficher()

    await waitFor(() => {
      expect(screen.getByText("Véhicules aujourd'hui")).toBeInTheDocument()
    })

    const carteJour = screen.getByText("Véhicules aujourd'hui").closest('div').parentElement
    expect(carteJour).toHaveTextContent('6')

    // La repartition par type provient des detections : voiture 8, bus 3.
    const carteType = screen.getByText('Par type').closest('div').parentElement
    expect(carteType).toHaveTextContent('voiture : 8')
    expect(carteType).toHaveTextContent('bus : 3')
  })
})
