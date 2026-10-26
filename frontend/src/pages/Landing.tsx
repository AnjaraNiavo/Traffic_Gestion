import React from 'react'
import { Link } from 'react-router-dom'
import {
  Compass, Video as VideoIcon, BarChart3, Map, Play, Rocket,
  ArrowUpRight, Shield, TrendingUp
} from 'lucide-react'

export default function Landing() {
  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)]">
      <section id="accueil" className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-14 text-center sm:px-6 sm:pt-20 lg:px-8">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-6">
            {/* Hero text */}
            <div className="flex flex-col items-center gap-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5">
                <Map className="h-4 w-4 text-[var(--accent)]" />
                <span className="text-xs font-medium text-[var(--text-secondary)]">Comptage de véhicules par vidéo</span>
              </div>
              <h1 className="max-w-4xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
                <span className="text-[var(--accent)]">Comptez</span> et analysez le trafic routier
              </h1>

              <p className="max-w-2xl text-base leading-7 text-[var(--text-secondary)] sm:text-lg">
                Traffic_Gestion offre une visualisation dynamique du trafic routier, des comptages YOLO et des statistiques détaillées. Connectez-vous pour accéder au tableau de bord complet.
              </p>

              <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
                <Link to="/connexion" className="btn-primaire">
                  Commencer <ArrowUpRight className="h-4 w-4" />
                </Link>
                <a href="#comment-ca-marche" className="btn-secondaire">
                  Voir comment ça marche
                </a>
              </div>
            </div>

            <div className="mt-8 w-full max-w-5xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[#111111]">
              <svg viewBox="0 0 1200 390" role="img" aria-label="Illustration d'un itinéraire sur une carte routière" className="h-auto w-full">
                <defs>
                  <filter id="route-glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="6" result="halo" />
                    <feMerge><feMergeNode in="halo" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>
                <rect width="1200" height="390" fill="#111111" />
                <g fill="none" stroke="#303030" strokeWidth="3" opacity=".65">
                  <path d="M-30 80 220 128 410 70 620 124 835 54 1050 115 1230 75" />
                  <path d="M-20 304 180 244 390 300 565 236 780 293 1000 234 1225 286" />
                  <path d="M120-20 170 110 130 205 210 410" />
                  <path d="M1010-20 950 110 1040 204 980 410" />
                  <path d="M410-20 450 95 395 194 465 410" />
                  <path d="M760-20 700 100 780 200 720 410" />
                  <path d="M-20 190 165 166 350 194 540 160 735 187 930 157 1220 190" />
                </g>
                <g fill="none" stroke="#414141" strokeWidth="1.5" opacity=".6">
                  <path d="m0 126 205 40 180-47 205 41 198-56 211 45 201-32" />
                  <path d="m-10 258 191-58 204 55 174-53 206 55 210-55 235 52" />
                  <path d="m292-15 40 112-51 95 57 207" />
                  <path d="m884-12-55 116 66 97-58 208" />
                </g>
                <path d="M190 265 C290 248 300 155 405 159 S535 236 620 215 725 106 825 131 940 198 1015 117" fill="none" stroke="#F97316" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" opacity=".24" filter="url(#route-glow)" />
                <path d="M190 265 C290 248 300 155 405 159 S535 236 620 215 725 106 825 131 940 198 1015 117" fill="none" stroke="#F97316" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="190" cy="265" r="10" fill="#111111" stroke="#F97316" strokeWidth="4" />
                <circle cx="1015" cy="117" r="10" fill="#F97316" stroke="#111111" strokeWidth="4" />
                <g transform="translate(615 188) rotate(-12)">
                  <rect x="-21" y="-10" width="42" height="20" rx="6" fill="#F97316" />
                  <rect x="-11" y="-7" width="22" height="14" rx="3" fill="#171717" />
                  <circle cx="-12" cy="10" r="3" fill="#090909" />
                  <circle cx="12" cy="10" r="3" fill="#090909" />
                </g>
              </svg>
            </div>
          </div>
        </div>

      </section>

      <section id="fonctionnalites" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <h2 className="mb-3 text-2xl font-semibold sm:text-3xl">Fonctionnalités clés</h2>
          <p className="text-[var(--text-secondary)]">
            Une plateforme complète pour la gestion et l'analyse du trafic routier.
          </p>
        </div>

        <div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="carte-p">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md bg-[var(--surface-raised)] text-[var(--text-secondary)]">
              <Map className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Carte interactive TAG-IP</h3>
            <p className="text-sm text-[var(--text-secondary)]">Visualisation en temps réel avec zoom et centre fixes pour une expérience fluide.</p>
          </div>

          <div className="carte-p">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md bg-[var(--surface-raised)] text-[var(--text-secondary)]">
              <BarChart3 className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Statistiques détaillées</h3>
            <p className="text-sm text-[var(--text-secondary)]">Analyse des comptages par type de véhicule, sens et période.</p>
          </div>

          <div className="carte-p">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md bg-[var(--surface-raised)] text-[var(--text-secondary)]">
              <VideoIcon className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Lecture vidéo YOLO</h3>
            <p className="text-sm text-[var(--text-secondary)]">Relecture des flux vidéo avec détection et comptage YOLO.</p>
          </div>

          <div className="carte-p">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md bg-[var(--surface-raised)] text-[var(--text-secondary)]">
              <Shield className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Authentification sécurisée</h3>
            <p className="text-sm text-[var(--text-secondary)]">Gestion des utilisateurs avec tokens JWT et rafraîchissement automatique.</p>
          </div>

          <div className="carte-p">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md bg-[var(--surface-raised)] text-[var(--text-secondary)]">
              <TrendingUp className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Analyse de congestion</h3>
            <p className="text-sm text-[var(--text-secondary)]">Calcul en temps réel du niveau de congestion avec alertes.</p>
          </div>

          <div className="carte-p">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md bg-[var(--surface-raised)] text-[var(--text-secondary)]">
              <Rocket className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Mode local</h3>
            <p className="text-sm text-[var(--text-secondary)]">Mode local activé</p>
          </div>
        </div>
      </section>

      <section id="comment-ca-marche" className="mx-auto max-w-6xl border-t border-[var(--border)] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <h2 className="mb-3 text-2xl font-semibold sm:text-3xl">Comment ça marche</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <article className="carte-p">
            <p className="mb-4 font-mono text-sm tabular-nums text-[var(--accent)]">01</p>
            <h3 className="mb-2 font-semibold">Chargez une vidéo</h3>
            <p className="text-sm text-[var(--text-secondary)]">Choisissez une vidéo de circulation à analyser.</p>
          </article>
          <article className="carte-p">
            <p className="mb-4 font-mono text-sm tabular-nums text-[var(--accent)]">02</p>
            <h3 className="mb-2 font-semibold">Analysez le trafic</h3>
            <p className="text-sm text-[var(--text-secondary)]">Suivez la détection des véhicules et leurs passages.</p>
          </article>
          <article className="carte-p">
            <p className="mb-4 font-mono text-sm tabular-nums text-[var(--accent)]">03</p>
            <h3 className="mb-2 font-semibold">Consultez les résultats</h3>
            <p className="text-sm text-[var(--text-secondary)]">Retrouvez les compteurs et la vidéo analysée dans le tableau de bord.</p>
          </article>
        </div>
      </section>

      {/* ── CTA Section ── */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <div className="carte-p p-6 sm:p-8">
            <h2 className="mb-4 text-2xl font-semibold sm:text-3xl">Prêt à commencer ?</h2>
            <p className="text-[var(--text-secondary)] mb-8 max-w-2xl mx-auto">
              Créez votre compte ou connectez-vous pour accéder au tableau de bord complet avec la carte TAG-IP, la lecture vidéo et les statistiques.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link to="/inscription" className="btn-primaire">
                <ArrowUpRight className="h-5 w-5 mr-2" />
                Créer un compte
              </Link>
              <Link to="/connexion" className="btn-secondaire">
                Se connecter
               </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[var(--border)] bg-[var(--app-bg)]">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-[var(--accent)]" />
              <span className="font-semibold">Traffic_Gestion</span>
            </div>
            <p className="text-sm text-[var(--text-muted)]">
              &copy; {new Date().getFullYear()} Traffic_Gestion. Tous droits réservés.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
