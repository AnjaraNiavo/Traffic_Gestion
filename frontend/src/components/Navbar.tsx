import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import DjangoConnectionModal from './DjangoConnectionModal'
import { checkDjangoHealth } from '../api/api'
import { Server, Compass, Video, BarChart3, LayoutDashboard } from 'lucide-react'

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth()
  const location = useLocation()
  const [modalOpen, setModalOpen] = useState(false)
  const [djangoOnline, setDjangoOnline] = useState<boolean | null>(null)

  const surLanding = location.pathname === '/'
  const surDashboard = location.pathname === '/tableau-de-bord'
  const surAuthentification = location.pathname === '/connexion' || location.pathname === '/inscription'



  const navItems = [
    { href: '/', label: 'Accueil', icon: LayoutDashboard },
    { href: '/tableau-de-bord', label: 'Tableau de bord', icon: BarChart3 },
  ]

  return (
    <>
      <nav className={`${surDashboard || surAuthentification ? 'hidden' : 'sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--app-bg)]'}`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid min-h-20 grid-cols-2 items-center gap-y-3 py-4 md:grid-cols-[auto_minmax(0,1fr)_auto]">
            <div className="flex items-center">
              <Link to="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[var(--text-primary)] sm:text-xl">
                <Compass className="h-6 w-6 text-[var(--accent)]" />
                TrafficGestion
              </Link>
            </div>

            {surLanding && (
              <div className="col-span-2 flex flex-nowrap items-center justify-center gap-x-3 whitespace-nowrap text-sm text-[var(--text-secondary)] sm:gap-x-5 sm:text-base md:col-span-1 md:gap-x-3 lg:gap-x-5 lg:text-lg">
                <a href="#accueil" className="transition-colors hover:text-[var(--text-primary)]">Accueil</a>
                <a href="#fonctionnalites" className="transition-colors hover:text-[var(--text-primary)]">Fonctionnalités</a>
                <a href="#comment-ca-marche" className="transition-colors hover:text-[var(--text-primary)]">Comment ça marche</a>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 text-base">
              {isAuthenticated ? (
                <>
                  <Link to="/tableau-de-bord" className="text-base text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                    Tableau de bord
                  </Link>
                  <button onClick={logout} className="btn-secondaire !h-12 !px-5 text-base">
                    Se déconnecter
                  </button>
                </>
              ) : (
                <>
                  <Link to="/connexion" className="text-base text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                    Connexion
                  </Link>
                  <Link to="/inscription" className="btn-primaire !h-12 !px-5 text-base">
                    Inscription
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <DjangoConnectionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onStatusChange={(connected) => setDjangoOnline(connected)}
      />
    </>
  )
}
