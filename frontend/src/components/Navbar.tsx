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
          <div className="grid min-h-14 grid-cols-2 items-center gap-y-2 py-2 md:grid-cols-3">
            <div className="flex items-center">
              <Link to="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                <Compass className="h-4 w-4 text-[var(--accent)]" />
                Traffic_Gestion
              </Link>
            </div>

            {surLanding && (
              <div className="col-span-2 flex items-center justify-center gap-5 text-xs text-[var(--text-secondary)] md:col-span-1 md:gap-6">
                <a href="#accueil" className="transition-colors hover:text-[var(--text-primary)]">Accueil</a>
                <a href="#fonctionnalites" className="transition-colors hover:text-[var(--text-primary)]">Fonctionnalités</a>
                <a href="#comment-ca-marche" className="transition-colors hover:text-[var(--text-primary)]">Comment ça marche</a>
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              {isAuthenticated ? (
                <>
                  <Link to="/tableau-de-bord" className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                    Tableau de bord
                  </Link>
                  <button onClick={logout} className="btn-secondaire !h-8 !px-2 text-xs">
                    Se déconnecter
                  </button>
                </>
              ) : (
                <>
                  <Link to="/connexion" className="text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
                    Se connecter
                  </Link>
                  <Link to="/inscription" className="btn-primaire !h-8 !px-3 text-xs">
                    Commencer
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
