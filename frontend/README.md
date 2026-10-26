# Traffic_Gestion — Comptage de Véhicules par Vidéo

Application web moderne de comptage automatique de véhicules et d'analyse de trafic routier par vidéo, réécrite en React + TypeScript avec Vite et Tailwind CSS.

## Fonctionnalités

- **Accueil & Présentation :** Présentation du système de comptage virtuel avec design sombre et accents lumineux.
- **Authentification complète :** Inscription, connexion, rafraîchissement de jetons, stockage sécurisé de session avec support multi-comptes.
- **Tableau de Bord Analytique :**
  - Synthèse globale du nombre de véhicules distincts détectés et passages de ligne.
  - Statistiques journalières et répartition par catégorie (voiture, moto, bus, camion) et par sens de circulation (aller / retour).
  - Graphique interactif Recharts avec sélection de période personnalisable (7, 14, 30 jours).
- **Lecteur Vidéo Synchronisé :**
  - Double lecteur vidéo fluide comparant la source brute et la version annotée avec détection IA.
  - Horloge temporelle partagée, commandes de lecture/pause, curseur de navigation et indicateurs d'échantillonnage.
- **Gestionnaire des Vidéos & Caméras :**
  - Suivi des statuts d'analyse des flux vidéo (Terminée, En cours, Erreur, Non analysée).

## Démarrage rapide

L'application utilise un serveur Django pour l'API et les vidéos. Il faut lancer
les deux serveurs dans deux terminaux distincts.

### 1. Démarrer Django

Depuis la racine du dépôt, créez l'environnement Python et installez les
dépendances si nécessaire :

```powershell
py -m venv env
.\env\Scripts\python.exe -m pip install -r backend\requirements.txt
```

Puis démarrez l'API :

```powershell
.\env\Scripts\python.exe backend\manage.py migrate
.\env\Scripts\python.exe backend\manage.py runserver 127.0.0.1:8000
```

Gardez ce terminal ouvert. Vérifiez que `http://127.0.0.1:8000/api/sante/`
renvoie `{"ok":true,"service":"django"}` avant de démarrer le frontend.

### 2. Démarrer Vite

Dans un second terminal :

```bash
cd frontend
npm install
npm run dev
```

L'application démarre sur le port 3000 (`http://localhost:3000`). Vite relaie
les requêtes `/api` vers Django sur `127.0.0.1:8000` ; si Django est arrêté, le
proxy affiche `ECONNREFUSED`.
