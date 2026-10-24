"""Benchmark temporaire : mesure le debit YOLO et valide le comptage sur un segment."""
import sys
import time

import cv2

from trafic import parametres_ia as config
from trafic.compteur import CompteurVehicules

sys.path.insert(0, ".")
import os
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
import django
django.setup()

from ultralytics import YOLO

CHEMIN = "Data/video.mp4"
DEBUT = int(sys.argv[1]) if len(sys.argv) > 1 else 0
NB = int(sys.argv[2]) if len(sys.argv) > 2 else 400

cap = cv2.VideoCapture(CHEMIN)
cap.set(cv2.CAP_PROP_POS_FRAMES, DEBUT)
fps = cap.get(cv2.CAP_PROP_FPS) or 25
largeur = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
hauteur = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

ligne = ((0.0, 0.6), (1.0, 0.6))
compteur = CompteurVehicules(ligne, largeur, hauteur, config.CLASSES_VEHICULES, "aller", "retour")
model = YOLO(config.MODEL_NAME)

t0 = time.time()
lues = 0
traitees = 0
while lues < NB:
    ok, frame = cap.read()
    if not ok:
        break
    lues += 1
    if (lues - 1) % config.UNE_IMAGE_SUR != 0:
        continue
    r = model.track(frame, persist=True, tracker="bytetrack.yaml", conf=config.CONFIANCE,
                    imgsz=config.TAILLE_IMAGE, classes=list(config.CLASSES_VEHICULES.keys()),
                    device="cpu", verbose=False)[0]
    compteur.mettre_a_jour(r, (DEBUT + lues - 1) / fps)
    traitees += 1
cap.release()

duree = time.time() - t0
print(f"segment {DEBUT}-{DEBUT+lues} : {traitees} images traitees en {duree:.1f}s "
      f"=> {duree/max(traitees,1):.3f}s/image")
print(f"ids vus: {len(compteur.ids_vus)}  passages: {len(compteur.passages)}")
for p in compteur.passages[:12]:
    print("   ", p)
print("estimation pleine video (25600 images traitees) :",
      f"{25600*duree/max(traitees,1)/60:.1f} min")
