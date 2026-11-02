import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import DjangoConnectionModal from './DjangoConnectionModal'
import { checkDjangoHealth } from '../api/api'
import { Server, Compass, Video, BarChart3, LayoutDashboard, Menu, X } from 'lucide-react'

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth()
  const location = useLocation()
  const [modalOpen, setModalOpen] = useState(false)
  const [djangoOnline, setDjangoOnline] = useState<boolean | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const surLanding = location.pathname === '/'
  const surDashboard = location.pathname === '/tableau-de-bord'
  const surAuthentification = location.pathname === '/connexion' || location.pathname === '/inscription'

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen) return

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  return (
    <>
      <nav className={`${surDashboard || surAuthentification ? 'hidden' : 'sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--app-bg)]'}`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative grid min-h-16 grid-cols-[1fr_auto] items-center py-3 md:min-h-20 md:grid-cols-[auto_minmax(0,1fr)_auto] md:py-4">
            <div className="flex items-center">
              <Link to="/" className="flex items-center gap-2 whitespace-nowrap text-lg font-semibold tracking-tight text-[var(--text-primary)] sm:text-xl">
                <Compass className="h-6 w-6 text-[var(--accent)]" />
                TrafficGestion
              </Link>
            </div>

            {surLanding && (
              <div className="hidden items-center justify-center gap-x-3 whitespace-nowrap text-sm text-[var(--text-secondary)] md:flex md:gap-x-3 lg:gap-x-5 lg:text-base">
                <a href="#accueil" className="transition-colors hover:text-[var(--text-primary)]">Accueil</a>
                <a href="#fonctionnalites" className="transition-colors hover:text-[var(--text-primary)]">Fonctionnalités</a>
                <a href="#comment-ca-marche" className="transition-colors hover:text-[var(--text-primary)]">Comment ça marche</a>
              </div>
            )}

            <div className="hidden items-center justify-end gap-3 text-base md:flex">
              {isAuthenticated ? (
                <>
                  <Link to="/tableau-de-bord" className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] md:text-base">
                    Tableau de bord
                  </Link>
                  <button onClick={logout} className="btn-secondaire !h-10 !px-3 text-xs sm:text-sm md:!h-12 md:!px-5 md:text-base">
                    Se déconnecter
                  </button>
                </>
              ) : (
                <>
                  <Link to="/connexion" className="text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] md:text-base">
                    Connexion
                  </Link>
                  <Link to="/inscription" className="btn-primaire !h-10 !px-3 text-xs sm:text-sm md:!h-12 md:!px-5 md:text-base">
                    Inscription
                  </Link>
                </>
              )}
            </div>

            <div ref={menuRef} className="relative flex justify-end md:hidden">
              <button
                type="button"
                aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                aria-expanded={menuOpen}
                aria-controls="menu-mobile"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-raised)]"
              >
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>

              {menuOpen && (
                <div
                  id="menu-mobile"
                  className="absolute right-0 top-[calc(100%+0.75rem)] z-50 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-2xl"
                >
                  {surLanding && (
                    <div className="space-y-1 border-b border-[var(--border)] pb-2">
                      <a href="#accueil" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]">
                        Accueil
                      </a>
                      <a href="#fonctionnalites" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]">
                        Fonctionnalités
                      </a>
                      <a href="#comment-ca-marche" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]">
                        Comment ça marche
                      </a>
                    </div>
                  )}
                  <div className="space-y-1 pt-2">
                    {isAuthenticated ? (
                      <>
                        <Link to="/tableau-de-bord" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]">
                          Tableau de bord
                        </Link>
                        <button onClick={logout} className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-[var(--status-error)] transition-colors hover:bg-[var(--surface-raised)]">
                          Se déconnecter
                        </button>
                      </>
                    ) : (
                      <>
                        <Link to="/connexion" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]">
                          Connexion
                        </Link>
                        <Link to="/inscription" onClick={() => setMenuOpen(false)} className="block rounded-lg bg-[var(--accent)] px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]">
                          Inscription
                        </Link>
                      </>
                    )}
                  </div>
                </div>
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
