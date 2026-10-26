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
      <div className="carte-p w-full max-w-sm p-6">
        <div className="flex flex-col items-center justify-center mb-8">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Compass className="h-6 w-6" />
            Traffic_Gestion
          </div>
          <h1 className="mb-2 text-2xl font-bold tracking-tight">Bon retour</h1>
          <p className="text-sm text-[var(--text-secondary)]">Connectez-vous à votre compte.</p>
        </div>

        {error && (
          <div className="mb-6 rounded-md border border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-4 py-3 text-sm text-[var(--status-error)]/90 flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="etiquette">
              Adresse e-mail
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)]" />
              <input
                id="email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                className="champ pl-10"
                placeholder="exemple@gmail.com"
              />
            </div>
          </div>

          <div className="relative">
            <label htmlFor="password" className="etiquette">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)]" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                className="champ pl-10 pr-11"
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                title="Afficher/Masquer le mot de passe"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <input
                id="remember"
                type="checkbox"
                className="rounded border-[var(--border)] bg-[var(--app-bg)] text-[var(--accent)] focus:ring-[var(--accent)] focus:ring-offset-[var(--app-bg)]"
              />
              <label htmlFor="remember" className="text-sm text-[var(--text-secondary)]">
                Se souvenir de moi
              </label>
            </div>
            <a href="#" className="text-sm text-[var(--accent)] hover:text-[var(--accent)] transition-colors">
              Mot de passe oublié ?
            </a>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primaire w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Connexion en cours…
              </>
            ) : (
              'Se connecter'
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-[var(--text-secondary)]">
          Pas encore de compte ?{' '}
          <Link to="/inscription" className="text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors font-medium">
            Créez-en un
          </Link>
        </p>
      </div>
    </div>
  )
}
