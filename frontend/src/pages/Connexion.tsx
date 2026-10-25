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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#101010] px-4 py-12">
      <div
        className="pointer-events-none absolute -top-40 right-0 h-[28rem] w-[28rem] opacity-20 rounded-full bg-[#8B7CFF]/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative z-10 carte-p w-full max-w-md p-8 sm:p-10">
        <div className="flex flex-col items-center justify-center mb-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8B7CFF]/10 text-[#8B7CFF] mb-4">
            <Compass className="h-6 w-6" />
          </div>
          <h1 className="mb-2 text-2xl font-bold tracking-tight">Bon retour</h1>
          <p className="text-sm text-[#A1A1AA]">Connectez-vous à votre compte.</p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#EF4444]/90 flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="etiquette">
              Adresse e-mail
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-[#666666]" />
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
              <Lock className="absolute left-3 top-3 h-4 w-4 text-[#666666]" />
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
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666666] transition-colors hover:text-[#F5F5F5]"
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
                className="rounded border-[#303030] bg-[#101010] text-[#8B7CFF] focus:ring-[#8B7CFF] focus:ring-offset-[#101010]"
              />
              <label htmlFor="remember" className="text-sm text-[#A1A1AA]">
                Se souvenir de moi
              </label>
            </div>
            <a href="#" className="text-sm text-[#8B7CFF] hover:text-[#7C6AEE] transition-colors">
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

        <p className="mt-8 text-center text-sm text-[#A1A1AA]">
          Pas encore de compte ?{' '}
          <Link to="/inscription" className="text-[#F5F5F5] hover:text-[#8B7CFF] transition-colors font-medium">
            Créez-en un
          </Link>
        </p>
      </div>
    </div>
  )
}

