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
          <h1 className="mb-2 text-2xl font-bold tracking-tight">Créer un compte</h1>
          <p className="text-sm text-[#A1A1AA]">Inscrivez-vous pour accéder au tableau de bord.</p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#EF4444]/90 flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 px-4 py-3 text-sm text-[#22C55E]/90 flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="nom" className="etiquette">
              Nom complet
            </label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-[#666666]" />
              <input
                id="nom"
                type="text"
                name="nom"
                value={form.nom}
                onChange={handleChange}
                required
                className="champ pl-10"
                placeholder="ex: Jean Dupont"
              />
            </div>
          </div>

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
                placeholder="ex: utilisateur@exemple.com"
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


            {form.password && (
              <div className="mt-3">
                <div className="flex items-center gap-1 mb-1.5">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`h-1 flex-1 rounded transition-colors ${i < strength.score ? 'bg-[#8B7CFF]' : 'bg-[#303030]'}`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-medium ${
                      strength.score <= 1
                        ? 'text-[#EF4444]'
                        : strength.score <= 3
                          ? 'text-[#F59E0B]'
                          : 'text-[#22C55E]'
                    }`}
                  >
                    {strength.label}
                  </span>
                  <span className="text-xs text-[#666666]">
                    {form.password.length}/8+ caractères
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <label htmlFor="confirmPassword" className="etiquette">
              Confirmer le mot de passe
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-[#666666]" />
              <input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                required
                className="champ pl-10 pr-11"
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666666] transition-colors hover:text-[#F5F5F5]"
                title="Afficher/Masquer"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <input
              id="terms"
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#303030] bg-[#101010] text-[#8B7CFF] focus:ring-[#8B7CFF] focus:ring-offset-[#101010]"
            />
            <label htmlFor="terms" className="text-sm text-[#A1A1AA] leading-relaxed">
              J'accepte les <a href="#" className="text-[#8B7CFF] hover:text-[#7C6AEE] underline">conditions d'utilisation</a>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || !termsAccepted}
            className="btn-primaire w-full disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-[#303030]"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Création en cours…
              </>
            ) : (
              'Créer le compte'
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-[#A1A1AA]">
          Déjà un compte ?{' '}
          <Link to="/connexion" className="text-[#F5F5F5] hover:text-[#8B7CFF] transition-colors font-medium">
            Connectez-vous
          </Link>
        </p>
      </div>
    </div>
  )
}

