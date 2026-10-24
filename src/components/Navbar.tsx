import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import DjangoConnectionModal from './DjangoConnectionModal'
import { checkDjangoHealth } from '../api/api'
import { Server } from 'lucide-react'

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth()
  const location = useLocation()
  const [modalOpen, setModalOpen] = useState(false)
  const [djangoOnline, setDjangoOnline] = useState<boolean | null>(null)

  const surLanding = location.pathname === '/'

  // Teste l'état de la connexion au chargement
  useEffect(() => {
    checkDjangoHealth().then((res) => {
      setDjangoOnline(res.ok)
    })
  }, [])

  return (
    <>
      <nav className="sticky top-0 z-50 border-b border-white/10 bg-black/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/" className="text-lg font-bold tracking-tight text-accent-400">
                Traffic_Gestion
              </Link>

              {/* Bouton indicateur de liaison Django */}
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                title="Configurer et vérifier la liaison Django"
                className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-gray-300 transition hover:border-accent-400/50 hover:bg-white/10 sm:flex"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    djangoOnline === true
                      ? 'bg-accent-400 shadow-[0_0_8px_rgba(74,222,128,0.8)]'
                      : djangoOnline === false
                      ? 'bg-yellow-400'
                      : 'bg-gray-400'
                  }`}
                />
                <span className="font-mono text-[11px]">
                  {djangoOnline === true ? 'Django : En ligne' : 'Django : Liaison'}
                </span>
                <Server className="h-3 w-3 text-gray-400 ml-0.5" />
              </button>
            </div>

            <div className="hidden items-center gap-8 md:flex">
              {!surLanding && (
                <Link
                  to="/"
                  className="text-sm text-gray-400 transition-colors hover:text-white"
                >
                  Accueil
                </Link>
              )}
              {!isAuthenticated && (
                <Link
                  to="/connexion"
                  className="text-sm text-gray-400 transition-colors hover:text-white"
                >
                  Connexion
                </Link>
              )}
              {isAuthenticated && !surLanding && (
                <Link
                  to="/tableau-de-bord"
                  className="text-sm text-gray-400 transition-colors hover:text-white"
                >
                  Tableau de bord
                </Link>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="flex items-center justify-center rounded-full border border-white/15 p-2 text-gray-300 hover:text-white sm:hidden"
                title="Connexion Django"
              >
                <Server className="h-4 w-4" />
              </button>

              {isAuthenticated ? (
                <>
                  <span className="hidden text-sm text-gray-400 sm:inline">
                    {user?.username}
                  </span>
                  <button onClick={logout} className="btn-secondaire !px-4 !py-2 !text-xs">
                    {surLanding ? 'Se connecter' : 'Se déconnecter'}
                  </button>
                </>
              ) : (
                <Link to="/inscription" className="btn-secondaire !px-5 !py-2 !text-xs">
                  Créer un compte
                </Link>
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
