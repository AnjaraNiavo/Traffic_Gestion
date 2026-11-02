import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/api'
import { User, Mail, Lock, AlertTriangle, CheckCircle2, Loader2, Eye, EyeOff, Compass } from 'lucide-react'

export default function Inscription() {
  const [form, setForm] = useState({ nom: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const navigate = useNavigate()

  const passwordStrength = (password: string): { score: number; label: string } => {
    if (!password) return { score: 0, label: '' }
    let score = 0
    if (password.length >= 8) score++
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
    if (/\d/.test(password)) score++
    if (/[^a-zA-Z\d]/.test(password)) score++
    const labels = ['Très faible', 'Faible', 'Moyen', 'Fort', 'Très fort']
    return { score, label: labels[Math.min(score, 4)] || '' }
  }

  const strength = passwordStrength(form.password)

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSuccess('')
    if (!form.nom || !form.email || !form.password) {
      setError('Tous les champs sont requis.')
      return
    }
    if (!validateEmail(form.email)) {
      setError('Adresse e-mail invalide.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    if (strength.score < 2) {
      setError('Le mot de passe est trop faible. Utilisez au moins 8 caractères avec des majuscules, des chiffres et des symboles.')
      return
    }
    if (!termsAccepted) {
      setError("Veuillez accepter les conditions d'utilisation.")
      return
    }
    setLoading(true)
    setError('')
    try {
      await api.post('/auth/inscription/', {
        username: form.email.split('@')[0],
        email: form.email,
        password: form.password,
      })
      setSuccess('Compte créé avec succès. Redirection vers la page de connexion…')
      setTimeout(() => navigate('/connexion'), 1500)
    } catch (err: any) {
      setError(
        err.response?.data?.erreur ||
          err.response?.data?.detail ||
          "Une erreur est survenue lors de l'inscription."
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
          <h1 className="mb-2 text-3xl font-bold tracking-tight">Créer un compte</h1>
          <p className="text-base text-center text-[var(--text-secondary)]">Inscrivez-vous pour accéder au tableau de bord.</p>
        </div>

        {error && (
          <div className="mb-6 rounded-md border border-[var(--status-error)]/30 bg-[var(--status-error)]/10 px-4 py-3 text-base text-[var(--status-error)]/90 flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-md border border-[var(--status-success)]/30 bg-[var(--status-success)]/10 px-4 py-3 text-base text-[var(--status-success)]/90 flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="nom" className="etiquette text-base">
              Nom complet
            </label>
            <div className="relative">
              <User className="absolute left-3 top-3.5 h-5 w-5 text-[var(--text-muted)]" />
              <input
                id="nom"
                type="text"
                name="nom"
                value={form.nom}
                onChange={handleChange}
                required
                className="champ !h-12 pl-12 text-base"
                placeholder="ex: Jean Dupont"
              />
            </div>
          </div>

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
                placeholder="ex: utilisateur@exemple.com"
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


            {form.password && (
              <div className="mt-3">
                <div className="flex items-center gap-1 mb-1.5">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`h-1 flex-1 rounded transition-colors ${i < strength.score ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'}`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-medium ${
                      strength.score <= 1
                        ? 'text-[var(--status-error)]'
                        : strength.score <= 3
                          ? 'text-[var(--status-warning)]'
                          : 'text-[var(--status-success)]'
                    }`}
                  >
                    {strength.label}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {form.password.length}/8+ caractères
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <label htmlFor="confirmPassword" className="etiquette text-base">
              Confirmer le mot de passe
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3.5 h-5 w-5 text-[var(--text-muted)]" />
              <input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                required
                className="champ !h-12 pl-12 pr-12 text-base"
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                title="Afficher/Masquer"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <input
              id="terms"
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[var(--border)] bg-[var(--app-bg)] text-[var(--accent)] focus:ring-[var(--accent)] focus:ring-offset-[var(--app-bg)]"
            />
            <label htmlFor="terms" className="text-base text-[var(--text-secondary)] leading-relaxed">
              J'accepte les <a href="#" className="text-[var(--accent)] hover:text-[var(--accent)] underline">conditions d'utilisation</a>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || !termsAccepted}
            className="btn-primaire !h-12 w-full text-base disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-[var(--border)]"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Création en cours…
              </>
            ) : (
              'Créer le compte'
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-base text-[var(--text-secondary)]">
          Déjà un compte ?{' '}
          <Link to="/connexion" className="text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors font-medium">
            Connectez-vous
          </Link>
        </p>
      </div>
    </div>
  )
}
