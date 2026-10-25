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



  const navItems = [
    { href: '/', label: 'Accueil', icon: LayoutDashboard },
    { href: '/tableau-de-bord', label: 'Tableau de bord', icon: BarChart3 },
  ]

  return (
    <>
      <nav className="sticky top-0 z-50 border-b border-[#303030] bg-[#101010]/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/" className="text-lg font-bold tracking-tight text-[#8B7CFF]">
                TrafficGestion
              </Link>

            </div>

            {isAuthenticated && !surLanding && (
              <div className="hidden items-center gap-6 md:flex">
                {navItems.map((item) => {
                  const active = location.pathname === item.href
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      className={`text-sm font-medium transition-colors ${
                        active ? 'text-[#F5F5F5]' : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </div>
            )}

            <div className="flex items-center gap-3">
              {isAuthenticated ? (
                <>
                 
                  <button onClick={logout} className="btn-secondaire !px-4 !py-2 text-xs">
                    {surLanding ? 'Se connecter' : 'Se déconnecter'}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/connexion" className="btn-ghost !px-5 !py-2 text-xs">
                    Connexion
                  </Link>
                  <Link to="/inscription" className="btn-primaire !px-5 !py-2 text-xs">
                    Créer un compte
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
