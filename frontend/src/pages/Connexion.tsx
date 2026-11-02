import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, Mail, Lock, AlertTriangle, Loader2, Compass } from 'lucide-react'

export default function Connexion() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.email || !form.password) {
      setError('Veuillez renseigner votre e-mail et votre mot de passe.')
      return
    }
    if (!validateEmail(form.email)) {
      setError('Adresse e-mail invalide.')
      return
    }
    setLoading(true)
    setError('')
    try {
      await login(form.email, form.password)
      navigate('/tableau-de-bord')
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.erreur ||
          'Email ou mot de passe incorrect.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-map-bg flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-4 py-8">
      <div className="carte-p w-full max-w-lg p-5 sm:p-8 lg:p-10">
        <div className="flex flex-col items-center justify-center mb-8">
          <div className="mb-3 flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
            <Compass className="h-7 w-7" />
            Traffic_Gestion
          </div>
          <h1 className="mb-2 text-3xl font-bold tracking-tight">Bon retour</h1>
          <p className="text-base text-[var(--text-secondary)]">Connectez-vous à votre compte.</p>
        </div>

        {error && (
          <div className="mb-6 rounded-md border border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-4 py-3 text-base text-[var(--status-error)]/90 flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="email" className="etiquette text-base">
              Adresse e-mail
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3.5 h-5 w-5 text-[var(--text-muted)]" />
              <input
                id="email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                className="champ !h-12 pl-12 text-base"
                placeholder="exemple@gmail.com"
              />
            </div>
          </div>

          <div className="relative">
            <label htmlFor="password" className="etiquette text-base">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3.5 h-5 w-5 text-[var(--text-muted)]" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                className="champ !h-12 pl-12 pr-12 text-base"
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                title="Afficher/Masquer le mot de passe"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex items-center gap-2">
              <input
                id="remember"
                type="checkbox"
                className="rounded border-[var(--border)] bg-[var(--app-bg)] text-[var(--accent)] focus:ring-[var(--accent)] focus:ring-offset-[var(--app-bg)]"
              />
              <label htmlFor="remember" className="text-base text-[var(--text-secondary)]">
                Se souvenir de moi
              </label>
            </div>
            <a href="#" className="text-base text-[var(--accent)] hover:text-[var(--accent)] transition-colors">
              Mot de passe oublié ?
            </a>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primaire !h-12 w-full text-base disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Connexion en cours…
              </>
            ) : (
              'Se connecter'
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-base text-[var(--text-secondary)]">
          Pas encore de compte ?{' '}
          <Link to="/inscription" className="text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors font-medium">
            Créez-en un
          </Link>
        </p>
      </div>
    </div>
  )
}
