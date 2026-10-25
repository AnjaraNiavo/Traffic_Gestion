import React from 'react'
import { Link } from 'react-router-dom'
import {
  Compass, Video as VideoIcon, BarChart3, Map, Play, Rocket,
  ArrowUpRight, Shield, TrendingUp
} from 'lucide-react'

export default function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#101010] text-[#F5F5F5]">
      {/* Background gradient orbs */}
      <div
        className="pointer-events-none absolute -top-40 -left-40 h-[28rem] w-[28rem] opacity-20 rounded-full bg-[#8B7CFF]/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-0 right-0 h-[28rem] w-[28rem] opacity-20 rounded-full bg-[#8B7CFF]/5 blur-3xl"
        aria-hidden="true"
      />

      {/* ── Hero Section ── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-10 left-1/2 -translate-x-1/2 text-[14rem] font-extrabold text-[#8B7CFF]/5 select-none leading-none">
            
          </div>
        </div>

        <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 pt-36 pb-20 md:pt-40 md:pb-24">
          <div className="grid grid-cols-1 items-center gap-8 md:gap-12 lg:grid-cols-2 lg:gap-16">
            {/* Hero text */}
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#8B7CFF]/10 px-4 py-2">
                <Map className="h-4 w-4 text-[#8B7CFF]" />
                <span className="text-xs font-medium text-[#8B7CFF]">Gestion en temps réel du trafic routier</span>
              </div>
              <h1 className="text-display-1 font-extrabold leading-[1.05] tracking-tighter">
                Modernisez votre suivi de trafic
              </h1>

              <p className="text-lg text-[#A1A1AA] max-w-md">
                Traffic_Gestion offre une visualisation dynamique du trafic routier, des comptages YOLO et des statistiques détaillées. Connectez-vous pour accéder au tableau de bord complet.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Link to="/connexion" className="btn-primaire">
                  <Play className="h-5 w-5 mr-2" />
                  Commencer
                </Link>
                <Link to="/inscription" className="btn-secondaire">
                  Créer un compte
                </Link>
              </div>
            </div>

            {/* Hero visual: TAG-IP map preview */}
            <div className="relative h-[520px] w-full overflow-hidden rounded-2xl border border-[#303030] shadow-2xl shadow-black/50">
             
              <iframe
                src="https://traffic.tag-ip.com/"
                title="Carte TAG-IP - Aperçu"
                className="h-full w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>

        {/* Wave divider */}
        <div
          className="absolute bottom-0 left-0 h-24 w-full"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg width='1200' height='1200' viewBox='0 0 1200 1200' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M390 559.2L170 680.4 0 583.2V0h1200v583.2L1030 680.4z' fill='%23080808'/%3E%3C/svg%3E\")",
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat',
          }}
        />
      </section>

      {/* ── Features Section ── */}
      <section className="relative container mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="mx-auto max-w-3xl text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Fonctionnalités clés</h2>
          <p className="text-[#A1A1AA]">
            Une plateforme complète pour la gestion et l'analyse du trafic routier.
          </p>
        </div>

        <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="carte-p p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8B7CFF]/10 text-[#8B7CFF] mb-4">
              <Map className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Carte interactive TAG-IP</h3>
            <p className="text-sm text-[#A1A1AA]">Visualisation en temps réel avec zoom et centre fixes pour une expérience fluide.</p>
          </div>

          <div className="carte-p p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8B7CFF]/10 text-[#8B7CFF] mb-4">
              <BarChart3 className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Statistiques détaillées</h3>
            <p className="text-sm text-[#A1A1AA]">Analyse des comptages par type de véhicule, sens et période.</p>
          </div>

          <div className="carte-p p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8B7CFF]/10 text-[#8B7CFF] mb-4">
              <VideoIcon className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Lecture vidéo YOLO</h3>
            <p className="text-sm text-[#A1A1AA]">Relecture des flux vidéo avec détection et comptage YOLO.</p>
          </div>

          <div className="carte-p p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8B7CFF]/10 text-[#8B7CFF] mb-4">
              <Shield className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Authentification sécurisée</h3>
            <p className="text-sm text-[#A1A1AA]">Gestion des utilisateurs avec tokens JWT et rafraîchissement automatique.</p>
          </div>

          <div className="carte-p p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8B7CFF]/10 text-[#8B7CFF] mb-4">
              <TrendingUp className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Analyse de congestion</h3>
            <p className="text-sm text-[#A1A1AA]">Calcul en temps réel du niveau de congestion avec alertes.</p>
          </div>

          <div className="carte-p p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#8B7CFF]/10 text-[#8B7CFF] mb-4">
              <Rocket className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Mode local</h3>
            <p className="text-sm text-[#A1A1AA]">Mode local activé</p>
          </div>
        </div>
      </section>

      {/* ── CTA Section ── */}
      <section className="relative container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mx-auto max-w-4xl text-center">
          <div className="carte-p p-10 sm:p-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Prêt à commencer ?</h2>
            <p className="text-[#A1A1AA] mb-8 max-w-2xl mx-auto">
              Créez votre compte ou connectez-vous pour accéder au tableau de bord complet avec la carte TAG-IP, la lecture vidéo et les statistiques.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link to="/inscription" className="btn-primaire">
                <ArrowUpRight className="h-5 w-5 mr-2" />
                Créer un compte
              </Link>
              <Link to="/connexion" className="btn-secondaire">
                
               </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[#303030] bg-[#0A0A0A]">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-[#8B7CFF]" />
              <span className="font-semibold">Traffic_Gestion</span>
            </div>
            <p className="text-sm text-[#666666]">
              &copy; {new Date().getFullYear()} Traffic_Gestion. Tous droits réservés.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

