import { Link } from 'react-router-dom'

export default function Landing() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero */}
      <section className="relative overflow-hidden px-4 py-24 sm:px-6 lg:px-8">
        {/* Arcs verts lumineux en arrière-plan */}
        <div
          className="arc-vert pointer-events-none absolute -left-[22rem] top-1/2 h-[46rem] w-[46rem] -translate-y-1/2 opacity-80"
          aria-hidden="true"
        />
        <div
          className="arc-vert pointer-events-none absolute -right-[22rem] top-1/2 h-[46rem] w-[46rem] -translate-y-1/2 opacity-80"
          aria-hidden="true"
        />
        <div
          className="halo-vert pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 opacity-40"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-4xl text-center">
          <span className="pastille">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-400" />
            Comptage de véhicules par vidéo
          </span>

          <h1 className="mt-8 text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            Comptez vos véhicules
            <br className="hidden sm:block" /> par type et par sens
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-gray-400 sm:text-lg">
            Solution de comptage automatique de véhicules sur vidéo. Analysez le
            trafic avec une ligne de comptage virtuelle, obtenez des statistiques
            par jour, par type et par sens.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link to="/inscription" className="btn-primaire">
              Commencer l'analyse
            </Link>
            <Link to="/connexion" className="btn-secondaire">
              Se connecter
            </Link>
          </div>
        </div>
      </section>

      {/* Fonctionnalités */}
      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="mb-12 text-center text-3xl font-semibold tracking-tight sm:text-4xl">
          Fonctionnalités
        </h2>
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
          <div className="carte-p">
            <h3 className="mb-3 text-lg font-semibold">Comptage par type et par sens</h3>
            <p className="text-sm leading-relaxed text-gray-400">
              Détectez voitures, motos, bus et camions. Identifiez le sens de
              passage (aller ou retour) grâce à la ligne de comptage virtuelle.
            </p>
          </div>
          <div className="carte-p">
            <h3 className="mb-3 text-lg font-semibold">Statistiques par jour</h3>
            <p className="text-sm leading-relaxed text-gray-400">
              Consultez le nombre de véhicules par jour sur une période
              personnalisable (7, 14 ou 30 jours) avec détail par type de
              véhicule.
            </p>
          </div>
          <div className="carte-p">
            <h3 className="mb-3 text-lg font-semibold">Une seule source vidéo</h3>
            <p className="text-sm leading-relaxed text-gray-400">
              L'application analyse le fichier video.mp4 du projet. Chaque
              utilisateur retrouve ses résultats dans son tableau de bord.
            </p>
          </div>
        </div>
      </section>

      {/* Comment ça marche */}
      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="mb-12 text-center text-3xl font-semibold tracking-tight sm:text-4xl">
          Comment ça marche
        </h2>
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
          <div className="carte-p text-center">
            <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-accent-400 text-lg font-bold text-black">
              1
            </div>
            <h3 className="mb-3 text-lg font-semibold">Sélectionnez la vidéo</h3>
            <p className="text-sm leading-relaxed text-gray-400">
              Le fichier video.mp4 est associé à la caméra principale.
            </p>
          </div>
          <div className="carte-p text-center">
            <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-accent-400 text-lg font-bold text-black">
              2
            </div>
            <h3 className="mb-3 text-lg font-semibold">Analyse automatique</h3>
            <p className="text-sm leading-relaxed text-gray-400">
              La détection compte les véhicules qui franchissent la ligne.
            </p>
          </div>
          <div className="carte-p text-center">
            <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-accent-400 text-lg font-bold text-black">
              3
            </div>
            <h3 className="mb-3 text-lg font-semibold">Consultez les stats</h3>
            <p className="text-sm leading-relaxed text-gray-400">
              Retrouvez vos résultats dans le tableau de bord.
            </p>
          </div>
        </div>
      </section>

      {/* Pied de page */}
      <footer className="border-t border-white/10 px-4 py-8 text-center">
        <p className="text-sm text-gray-400">Traffic_Gestion — Comptage de véhicules par vidéo</p>
      </footer>
    </div>
  )
}
