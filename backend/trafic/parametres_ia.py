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


LIGNE_RELATIVE = ((0.0, 0.6), (1.0, 0.6))


SENS_1 = "aller"                 
SENS_2 = "retour"               

APERCU_SEULEMENT = False
