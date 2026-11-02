# Traffic_Gestion — Analyse du trafic routier

Application web de détection et de comptage de véhicules à partir d'une vidéo. Le backend Django expose l'API et traite les vidéos avec YOLO/ByteTrack ; le frontend React/TypeScript affiche les vidéos, les comptages et les mesures de trafic.

## Fonctionnalités

- Page d’accueil publique présentant Traffic Gestion et ses principales fonctionnalités.
- Interface responsive adaptée aux écrans mobiles, tablettes et ordinateurs.
- Inscription et connexion des utilisateurs, avec accès protégé au tableau de bord.
- Déconnexion qui efface la session et redirige vers la page d’accueil. Une nouvelle arrivée sur le site ferme aussi la session précédente ; un simple rechargement conserve la connexion.
- Tableau de bord avec carte du trafic, état de connexion au service Django et modification du profil.
- Détection et suivi des voitures, motos, bus et camions.
- Vidéo source et vidéo annotée (`output.mp4`) présentées dans deux lecteurs synchronisés.
- Boîtes de détection colorées selon le type du véhicule.
- Comptage des véhicules et passages d'une ligne virtuelle, avec répartition par type et sens.
- Analyse de congestion sur les 60 secondes correspondant à la position de lecture :
  - vitesse moyenne en km/h ;
  - densité en véhicules/km ;
  - durée du ralentissement, défini sous 10 km/h ;
  - graphiques temporels de vitesse et de densité.
- Indicateur de densité et segments de courbe colorés selon l'état :
  - vert — Fluide : moins de 300 véh./km ;
  - jaune — Modéré : de 300 à moins de 600 véh./km ;
  - orange — Dense : de 600 à moins de 900 véh./km ;
  - rouge — Très dense : 900 véh./km ou plus.
- Authentification et administration Django.

## Parcours de l’application

Les visiteurs accèdent à la page d’accueil, où ils peuvent consulter les fonctionnalités du projet et choisir de créer un compte ou de se connecter. Une fois authentifiés, ils accèdent au tableau de bord pour consulter la carte du trafic, les vidéos analysées, les comptages et les mesures disponibles. La déconnexion termine la session et ramène à la page d’accueil.

## Prérequis

- Windows avec Python 3.10 ou une version compatible avec les dépendances installées.
- Node.js et npm.
- Les dépendances Python et JavaScript du projet.

YOLO peut nécessiter le téléchargement de son modèle lors de la première analyse et le traitement peut être long, notamment sur CPU.

## Installation et démarrage

Ouvrez deux terminaux PowerShell depuis la racine du dépôt.

### 1. Installer et lancer le backend Django

Dans le premier terminal :

```powershell
py -m venv env
.\env\Scripts\python.exe -m pip install -r backend\requirements.txt
.\env\Scripts\python.exe backend\manage.py migrate
.\env\Scripts\python.exe backend\manage.py runserver 127.0.0.1:8000
```

Pour accéder à l'administration, créez un compte superutilisateur après les migrations :

```powershell
.\env\Scripts\python.exe backend\manage.py createsuperuser
```

Ouvrez ensuite <http://127.0.0.1:8000/admin/> et connectez-vous avec le **nom d'utilisateur** et le mot de passe créés. La vérification de l'API est disponible à <http://127.0.0.1:8000/api/sante/>.

### 2. Installer et lancer le frontend

Dans le second terminal :

```powershell
cd frontend
npm install
npm run dev
```

Ouvrez <http://localhost:3000/>. Par défaut, Vite relaie les requêtes API vers Django sur `127.0.0.1:8000`. La variable facultative `VITE_API_URL` peut être définie dans `frontend/.env` ; sa valeur locale habituelle est `/api`.

## Ajouter et analyser une vidéo

1. Placez la vidéo source dans `backend\DATA\video.mp4` (créez le dossier `DATA` s'il n'existe pas).
2. Configurez la caméra et sa calibration, comme décrit ci-dessous.
3. Depuis la racine du dépôt, lancez ou relancez le traitement :

   ```powershell
   .\env\Scripts\python.exe backend\manage.py traiter_video_data --force
   ```

   L'option `--force` relance l'analyse même si cette vidéo a déjà été traitée.
4. À la fin du traitement, la vidéo annotée est écrite dans `backend\DATA\output.mp4`. Rechargez le tableau de bord pour voir le résultat.

Sans `--force`, la commande n'analyse pas à nouveau une vidéo déjà marquée comme terminée.

## Configurer la caméra et la calibration

Dans Django Admin, ouvrez **Trafic → Caméras** et modifiez la caméra principale associée à la vidéo. Une nouvelle caméra n'est nécessaire que pour un autre point de vue.

- `zone_y1` et `zone_y2` définissent les limites verticales de la zone dans l'image, sous forme de proportions entre `0` (haut) et `1` (bas). Choisissez deux valeurs différentes.
- `distance_zone_m` est la distance réelle en mètres représentée entre ces limites. Mesurez-la ou estimez-la à partir de repères connus ; ne saisissez pas une valeur arbitraire.
- Les champs `ligne_x1`, `ligne_y1`, `ligne_x2` et `ligne_y2` définissent la ligne virtuelle de comptage, également en coordonnées relatives de `0` à `1`.

Enregistrez les paramètres puis relancez l'analyse avec `--force` : les mesures enregistrées lors d'une analyse précédente ne sont pas recalculées automatiquement.

## Interprétation des mesures

- Les mesures physiques de vitesse et de densité nécessitent une calibration et une nouvelle analyse. Si la calibration est absente, l'interface indique **À calibrer** et n'affiche pas de valeurs physiques fabriquées.
- La densité est estimée à partir du nombre de véhicules suivis dans la zone et de sa distance configurée. Elle est affichée en véh./km et ne distingue pas les voies.
- Les seuils 300, 600 et 900 véh./km sont des catégories visuelles utilisées par l'interface ; ce ne sont pas des seuils universels de circulation.
- La vitesse dépend de la qualité du suivi et de la calibration de la scène. Vérifiez les résultats avec des distances connues avant de les utiliser comme mesures de terrain.
- Le ralentissement est calculé lorsque la vitesse moyenne mesurée est inférieure à 10 km/h.
- La lecture automatique de la vidéo annotée est demandée sans son. Le navigateur peut néanmoins imposer ses propres règles de lecture automatique.

## Compilation de production

Depuis `frontend` :

```powershell
npm run build
```

Les fichiers générés sont placés dans `frontend\dist`.
