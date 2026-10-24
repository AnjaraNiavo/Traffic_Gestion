# Traffic_Gestion

Application de comptage de véhicules par vidéo avec Django, Django REST Framework, simple-jwt et PostgreSQL.

Le dépôt est organisé ainsi :

- `backend/` — API Django (`manage.py`, applications, médias, scripts de comptage)
- `frontend/` — interface React (Vite)
- `env/` — environnement virtuel Python (à la racine du dépôt)

## Installation du backend

### 1. Créer et activer l'environnement virtuel

À la racine du dépôt :

```bash
python -m venv env
.\env\Scripts\Activate.ps1   # Windows PowerShell
# ou
source env/bin/activate      # Linux / macOS
```

### 2. Installer les dépendances

```bash
pip install -r backend/requirements.txt
```

### 3. Configurer la base de données PostgreSQL

Éditez `backend/config/settings.py` et adaptez les paramètres de connexion :

```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'traffic_gestion',
        'USER': 'postgres',
        'PASSWORD': 'votre_mot_de_passe',
        'HOST': 'localhost',
        'PORT': '5432',
    }
}
```

### 4. Appliquer les migrations

```bash
cd backend
python manage.py makemigrations trafic
python manage.py migrate
```

### 5. Créer un superutilisateur

```bash
python manage.py createsuperuser
```

### 6. Lancer le serveur de développement

Depuis `backend/` (environnement virtuel activé) :

```bash
python manage.py runserver
```

L'API est accessible sur `http://localhost:8000/api/`.
La racine `http://localhost:8000/` répond un JSON de statut (plus de 404).

### 7. Commandes utiles

Retraiter les vidéos bloquées (en attente ou en cours) :

```bash
python manage.py traiter_videos_en_attente        # seules les en_attente
python manage.py traiter_videos_en_attente --tous  # inclut les en_cours
```

### 8. Vérification

```bash
python manage.py check
python manage.py test trafic
```

## Frontend

```bash
cd frontend
npm install
npm run dev
```

En développement, Vite relaie `/api` vers `http://localhost:8000` (voir `frontend/vite.config.js`).
Pour appeler le backend sans proxy, copiez `frontend/.env.example` et définissez `VITE_API_URL`.

## Endpoints API principaux

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/` | Statut du backend |
| GET | `/api/` | Index des ressources |
| POST | `/api/auth/inscription/` | Création de compte |
| POST | `/api/auth/connexion/` | Connexion (renvoie access + refresh) |
| POST | `/api/auth/rafraichir/` | Rafraîchir le jeton |
| GET | `/api/auth/moi/` | Utilisateur connecté |
| GET | `/api/cameras/` | Liste des caméras |
| GET | `/api/videos/` | Liste des vidéos |
| GET | `/api/videos/<id>/statistiques/` | Statistiques d'une vidéo |
| GET | `/api/statistiques/?jours=7&camera=<id>` | Statistiques globales |
| GET | `/api/medias/` | Variantes vidéo (URLs signées) |
