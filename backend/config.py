# ---------- PARAMÈTRES DU COMPTAGE (à modifier si besoin) ----------
MODEL_NAME = "yolo26n.pt"        # pour comparer, essayez aussi "yolo11n.pt"
VIDEO_PATH = "DATA/video.mp4"   # votre vidéo
OUTPUT_VIDEO = "comptage/comptage.mp4"
OUTPUT_CSV = "comptage/passages.csv"
OUTPUT_APERCU = "comptage/apercu_ligne.jpg"

CONFIANCE = 0.3                  # seuil de confiance (0 à 1)
TAILLE_IMAGE = 640               # plus petit = plus rapide mais moins précis
UNE_IMAGE_SUR = 2                # traite 1 image sur N (mettez 1 si les identifiants changent souvent)
MAX_IMAGES = 300                 # nombre max d'images traitées (None = toute la vidéo)
AFFICHER_FENETRE = False         # True = voir la vidéo en direct (touche q pour arrêter)

# Classes utiles du modèle : voiture, moto, bus, camion
CLASSES_VEHICULES = {2: "voiture", 3: "moto", 5: "bus", 7: "camion"}

# Ligne de comptage : ((x1, y1), (x2, y2)) en FRACTIONS de la largeur et de la hauteur
# Exemple : ((0.0, 0.6), (1.0, 0.6)) = ligne horizontale à 60 % de la hauteur
# Exemple : ((0.5, 0.0), (0.5, 1.0)) = ligne verticale au milieu de l'image
LIGNE_RELATIVE = ((0.0, 0.6), (1.0, 0.6))

# Noms des deux sens (sans accents : OpenCV les affiche mal)
SENS_1 = "aller"                 # véhicule qui passe du côté haut/gauche vers le côté bas/droite
SENS_2 = "retour"                # l'inverse (si c'est inversé dans votre vidéo, échangez les deux noms)

# True = génère seulement l'aperçu de la ligne (rapide), sans détection
APERCU_SEULEMENT = False
# -------------------------------------------------------------------