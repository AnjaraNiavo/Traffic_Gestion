import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Connexion() {
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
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

    try {
      await login(form.username, form.password)
      navigate('/tableau-de-bord')
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        "Nom d'utilisateur ou mot de passe incorrect."
      )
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
        <h1 className="mb-2 text-center text-2xl font-bold tracking-tight">Connexion</h1>
        <p className="mb-8 text-center text-sm text-gray-400">Connectez-vous à votre compte.</p>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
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
            {loading ? 'Connexion en cours…' : 'Se connecter'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-400">
          Pas encore de compte ?{' '}
          <Link to="/inscription" className="text-accent-400 transition-colors hover:text-accent-300">
            Créez-en un
          </Link>
        </p>
      </div>
    </div>
  )
}
