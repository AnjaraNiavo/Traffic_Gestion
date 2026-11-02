import { useState, useEffect } from 'react'
import { getApiUrl, setCustomApiUrl, checkDjangoHealth } from '../api/api'
import { Server, CheckCircle2, AlertCircle, RefreshCw, X, ExternalLink } from 'lucide-react'

interface DjangoConnectionModalProps {
  isOpen: boolean
  onClose: () => void
  onStatusChange?: (connected: boolean) => void
}

export default function DjangoConnectionModal({
  isOpen,
  onClose,
  onStatusChange,
}: DjangoConnectionModalProps) {
  const [urlInput, setUrlInput] = useState(getApiUrl())
  const [checking, setChecking] = useState(false)
  const [status, setStatus] = useState<{
    tested: boolean
    ok: boolean
    message: string
  }>({
    tested: false,
    ok: false,
    message: '',
  })

  const testConnection = async (targetUrl?: string) => {
    setChecking(true)
    const url = targetUrl !== undefined ? targetUrl : urlInput
    const result = await checkDjangoHealth(url)
    setStatus({
      tested: true,
      ok: result.ok,
      message: result.message,
    })
    setChecking(false)
    if (onStatusChange) {
      onStatusChange(result.ok)
    }
  }

  useEffect(() => {
    if (isOpen) {
      setUrlInput(getApiUrl())
      testConnection(getApiUrl())
    }
  }, [isOpen])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setCustomApiUrl(urlInput)
    await testConnection(urlInput)
  }

  const handleReset = async () => {
    setCustomApiUrl('/api')
    setUrlInput('/api')
    await testConnection('/api')
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 px-4 py-4 backdrop-blur-sm">
      <div className="carte relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto p-5 sm:p-8">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 transition hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-400/10 text-accent-400">
            <Server className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Connexion Django</h2>
            <p className="text-xs text-gray-400">
              Configuration de la liaison avec votre backend Django REST Framework
            </p>
          </div>
        </div>

        {/* État de la connexion */}
        <div
          className={`mb-6 flex items-start gap-3 rounded-xl border p-4 text-sm ${
            status.tested
              ? status.ok
                ? 'border-accent-400/30 bg-accent-400/10 text-accent-300'
                : 'border-yellow-500/30 bg-yellow-500/10 text-yellow-300'
              : 'border-white/10 bg-white/5 text-gray-300'
          }`}
        >
          {status.tested ? (
            status.ok ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-400" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-400" />
            )
          ) : (
            <Server className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />
          )}
          <div>
            <div className="font-semibold">
              {status.tested
                ? status.ok
                  ? 'Connecté à Django'
                  : 'Serveur Django non détecté'
                : 'Vérification de la liaison…'}
            </div>
            <div className="mt-1 text-xs opacity-90">
              {status.message || 'Cliquez sur « Tester » pour vérifier la connectivité.'}
            </div>
          </div>
        </div>

        {/* Formulaire URL */}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="etiquette">URL de l'API Django</label>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="ex: http://127.0.0.1:8000/api ou /api"
              className="champ font-mono text-xs"
            />
            <p className="mt-1.5 text-xs text-gray-500">
              Utilisez <code className="text-accent-400">/api</code> (proxy Vite par défaut vers localhost:8000) ou l'adresse complète de votre serveur Django.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={checking}
              className="btn-primaire !px-4 !py-2 !text-xs"
            >
              Enregistrer l'URL
            </button>
            <button
              type="button"
              disabled={checking}
              onClick={() => testConnection()}
              className="btn-secondaire !px-4 !py-2 !text-xs flex items-center gap-1.5"
            >
              <RefreshCw className={`h-3 w-3 ${checking ? 'animate-spin' : ''}`} />
              Tester la connexion
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-gray-400 hover:text-white underline ml-auto"
            >
              Réinitialiser par défaut (/api)
            </button>
          </div>
        </form>

        {/* Instructions de démarrage de Django */}
        <div className="mt-6 border-t border-white/10 pt-4">
          <div className="text-xs font-semibold text-gray-300">
            Comment lancer votre backend Django :
          </div>
          <div className="mt-2 rounded-lg bg-black/60 p-3 font-mono text-xs text-accent-300 border border-white/10">
            <div>cd backend</div>
            <div className="mt-1">python manage.py runserver 8000</div>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Le frontend relaie automatiquement les requêtes JWT (`/auth/connexion/`, `/auth/inscription/`), les flux vidéo signés et les décomptes YOLO.
          </p>
        </div>
      </div>
    </div>
  )
}
