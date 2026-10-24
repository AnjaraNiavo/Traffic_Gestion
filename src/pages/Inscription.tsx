import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'

export default function Inscription() {
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      await api.post('/auth/inscription/', form)
    } catch (err: any) {
      setError(
        err.response?.data?.erreur ||
        err.response?.data?.detail ||
        'Une erreur est survenue lors de l\'inscription.'
      )
      setLoading(false)
      return
    }

    // Compte créé : on connecte automatiquement le nouvel utilisateur
    try {
      await login(form.username, form.password)
      setSuccess('Compte créé avec succès. Redirection en cours…')
      navigate('/tableau-de-bord')
    } catch {
      setSuccess('Compte créé avec succès. Vous pouvez vous connecter.')
      setForm({ username: '', email: '', password: '' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black px-4 py-12">
      <div
        className="halo-vert pointer-events-none absolute -top-40 right-0 h-[28rem] w-[28rem] opacity-30"
        aria-hidden="true"
      />
      <div className="carte relative w-full max-w-md p-8 sm:p-10">
        <h1 className="mb-2 text-center text-2xl font-bold tracking-tight">Créer un compte</h1>
        <p className="mb-8 text-center text-sm text-gray-400">Inscrivez-vous pour accéder au tableau de bord.</p>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-xl border border-accent-400/30 bg-accent-400/10 px-4 py-3 text-sm text-accent-300">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="username" className="etiquette">
              Nom d'utilisateur
            </label>
            <input
              id="username"
              type="text"
              name="username"
              value={form.username}
              onChange={handleChange}
              required
              className="champ"
              placeholder="ex: niavoanjara23"
            />
          </div>
          <div>
            <label htmlFor="email" className="etiquette">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              className="champ"
              placeholder="ex: niavoanjara23@gmail.com"
            />
          </div>
          <div className="relative">
            <label htmlFor="password" className="etiquette">
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              className="champ pr-11"
              placeholder="••••••••"
            />
            <button
              type="button"
              className="absolute right-3 top-[2.15rem] text-gray-400 transition-colors hover:text-white"
              title="Afficher/Masquer le mot de passe"
              onClick={(e) => {
                e.preventDefault()
                const input = e.currentTarget.previousElementSibling as HTMLInputElement | null
                if (input) {
                  input.type = input.type === 'password' ? 'text' : 'password'
                }
              }}
            >
              👁️
            </button>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primaire w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Création en cours…' : 'Créer le compte'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-400">
          Déjà un compte ?{' '}
          <Link to="/connexion" className="text-accent-400 transition-colors hover:text-accent-300">
            Connectez-vous
          </Link>
        </p>
      </div>
    </div>
  )
}
