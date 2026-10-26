import React from 'react'
import { Link } from 'react-router-dom'
import {
  Compass, Video as VideoIcon, BarChart3, Map, Play, Rocket,
  ArrowUpRight, Shield, TrendingUp
} from 'lucide-react'

export default function Landing() {
  const features = [
    {
      icon: Map,
      title: 'Carte interactive du trafic',
      description: 'Une carte interactive pour suivre la circulation en temps réel.',
    },
    {
      icon: BarChart3,
      title: 'Statistiques détaillées',
      description: 'Analyse des comptages par type de véhicule.',
    },
    {
      icon: VideoIcon,
      title: 'Suivi du trafic par vidéo',
      description: 'Suivi du trafic routier et comptage des véhicules à partir de vidéos.',
    },
    {
      icon: Shield,
      title: 'Authentification sécurisée',
      description: 'Authentification sécurisée et gestion des accès utilisateurs.',
    },
    {
      icon: TrendingUp,
      title: 'Analyse de congestion',
      description: 'Calcul en temps réel du niveau de congestion avec alertes.',
    },
    {
      icon: Rocket,
      title: 'Mode local',
      description: 'Mode local activé',
    },
  ]

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)]">
      <section id="accueil" className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-14 text-center sm:px-6 sm:pt-20 lg:px-8">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 lg:max-w-6xl lg:flex-row lg:items-stretch lg:gap-10">
            {/* Hero text */}
            <div className="flex w-full flex-col items-center gap-5 lg:w-1/2 lg:items-start lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5">
                <Map className="h-5 w-5 text-[var(--accent)]" />
                <span className="text-sm font-medium text-[var(--text-secondary)]">Comptage de véhicules par vidéo</span>
              </div>
              <h1 className="max-w-4xl text-5xl font-semibold leading-tight tracking-tight sm:text-7xl">
                <span className="text-[var(--accent)]">Comptez</span> et analysez le trafic routier
              </h1>

              <p className="max-w-3xl text-lg leading-8 text-[var(--text-secondary)] sm:text-xl">
                Traffic Gestion offre une visualisation dynamique de la congestion , des comptages de véhicule. Connectez-vous pour accéder au tableau de bord complet.
              </p>

              <div className="flex flex-col justify-center gap-4 pt-3 sm:flex-row lg:justify-start">
                <Link to="/connexion" className="btn-primaire !h-12 !px-6 text-base">
                  Commencer <ArrowUpRight className="h-5 w-5" />
                </Link>
                <a href="#comment-ca-marche" className="btn-secondaire !h-12 !px-6 text-base">
                  Voir comment ça marche
                </a>
              </div>
            </div>

            <div className="relative mt-8 aspect-video w-full max-w-5xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[#111111] lg:mt-0 lg:aspect-auto lg:w-1/2 lg:max-w-none">
              <img
                src="/images/traffic.jpg"
                alt="Embouteillage sur une route urbaine"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

      </section>

      <section id="fonctionnalites" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <h2 className="mb-4 text-3xl font-semibold sm:text-4xl">Fonctionnalités clés</h2>
          <p className="text-lg text-[var(--text-secondary)]">
            Une plateforme complète pour la gestion  du trafic routier.
          </p>
        </div>

        <div className="fonctionnalites-defilement mx-auto max-w-6xl overflow-hidden">
          <div className="fonctionnalites-piste flex w-max">
            {[false, true].map((copie) => (
              <div
                key={copie ? 'copie' : 'original'}
                aria-hidden={copie || undefined}
                className="fonctionnalites-groupe flex"
              >
                {features.map(({ icon: Icon, title, description }) => (
                  <article key={title} className="carte-p fonctionnalites-carte">
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md bg-[var(--surface-raised)] text-[var(--text-secondary)]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mb-3 text-xl font-semibold">{title}</h3>
                    <p className="text-base leading-7 text-[var(--text-secondary)]">{description}</p>
                  </article>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="comment-ca-marche" className="mx-auto max-w-7xl border-t border-[var(--border)] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <h2 className="mb-3 text-3xl font-semibold sm:text-4xl">Comment ça marche</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <article className="carte-p comment-etape">
            
            <h3 className="mb-3 text-lg font-semibold">Analyse du vidéo</h3>
            <p className="text-base leading-7 text-[var(--text-secondary)]">Choisissez une vidéo de circulation à analyser.</p>
          </article>
          <article className="carte-p comment-etape">
            
            <h3 className="mb-3 text-lg font-semibold">Analysez le trafic</h3>
            <p className="text-base leading-7 text-[var(--text-secondary)]">Suivez la détection des véhicules et leurs passages.</p>
          </article>
          <article className="carte-p comment-etape">
          
            <h3 className="mb-3 text-lg font-semibold">Consultez les résultats</h3>
            <p className="text-base leading-7 text-[var(--text-secondary)]">Retrouvez les compteurs et la vidéo analysée dans le tableau de bord.</p>
          </article>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[var(--border)] bg-[var(--app-bg)]">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-[var(--accent)]" />
              <span className="font-semibold">TrafficGestion</span>
            </div>
            <p className="text-sm text-[var(--text-muted)]">
              &copy; BlackPerle Team.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
