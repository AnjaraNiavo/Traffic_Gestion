import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth()
  const location = useLocation()

  // Sur la page d'accueil, le libelle devient "Se connecter" (la deconnexion
  // redirige deja vers la page de connexion).
  const surLanding = location.pathname === '/'

  return (
    <nav className="sticky top-0 z-50 border-b border-white/10 bg-black/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="text-lg font-bold tracking-tight text-accent-400">
            Traffic_Gestion
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            {/* Sur la page d'accueil, ces liens sont masques */}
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
  )
}