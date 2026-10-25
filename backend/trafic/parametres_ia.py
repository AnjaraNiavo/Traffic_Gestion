from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# ---------- PARAMÈTRES DU COMPTAGE ----------
MODEL_NAME = "yolo26n.pt"        # modèle YOLO de détection
VIDEO_PATH = BASE_DIR / "DATA" / "video.mp4"
OUTPUT_VIDEO = BASE_DIR / "DATA" / "output.mp4"
OUTPUT_CSV = BASE_DIR / "DATA" / "passages.csv"

CONFIANCE = 0.3                  # seuil de confiance (0 à 1)
TAILLE_IMAGE = 640               # dimension d'inférence
UNE_IMAGE_SUR = 2                # traite 1 image sur N
MAX_IMAGES = None                # None = toute la vidéo

# Classes utiles du modèle COCO : voiture, moto, bus, camion
CLASSES_VEHICULES = {2: "voiture", 3: "moto", 5: "bus", 7: "camion"}

LIGNE_RELATIVE = ((0.0, 0.6), (1.0, 0.6))

SENS_1 = "aller"
SENS_2 = "retour"
