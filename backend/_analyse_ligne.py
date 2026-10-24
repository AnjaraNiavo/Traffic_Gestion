"""Analyse : pour chaque vehicule suivi, distribution des positions (bas de boite).

Sert a verifier que la ligne de comptage (y relatif) est traversee par la
majorite des vehicules, et non seulement par une minorite.
"""
import sys

import cv2
import numpy as np
from ultralytics import YOLO

from trafic import parametres_ia as config

DEBUT = int(sys.argv[1]) if len(sys.argv) > 1 else 0
NB = int(sys.argv[2]) if len(sys.argv) > 2 else 2000

cap = cv2.VideoCapture("Data/video.mp4")
cap.set(cv2.CAP_PROP_POS_FRAMES, DEBUT)
fps = cap.get(cv2.CAP_PROP_FPS) or 25
model = YOLO(config.MODEL_NAME)

positions = {}   # id -> liste de (frame, y_bas, x)
lues = 0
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
    b = r.boxes
    if b.id is None or not len(b.xywh):
        continue
    ids = b.id.int().tolist()
    xywh = b.xywh.tolist()
    for id_v, (cx, cy, w, h) in zip(ids, xywh):
        positions.setdefault(id_v, []).append((DEBUT + lues - 1, cy + h / 2, cx))
cap.release()

print("vehicules suivis :", len(positions))
for rel in (0.4, 0.5, 0.55, 0.6, 0.65, 0.7, 0.8):
    y = rel * 480
    traverse = 0
    for pts in positions.values():
        ys = [p[1] for p in pts]
        if min(ys) < y < max(ys):
            traverse += 1
    print(f"  ligne y={y:5.0f} (rel {rel}) : {traverse:4d} vehicules traversent "
          f"({traverse/max(len(positions),1)*100:.0f}%)")

# Distribution du point de traversee median pour la ligne choisie
for rel in (0.5, 0.6):
    y = rel * 480
    xs = []
    for pts in positions.values():
        ys = [p[1] for p in pts]
        prev = None
        for f, yy, xx in pts:
            if prev is not None and ((prev < y <= yy) or (prev >= y > yy)):
                xs.append(xx)
            prev = yy
    if xs:
        xs = np.array(xs)
        print(f"  traversee rel={rel}: x median {np.median(xs):.0f}, "
              f"min {xs.min():.0f}, max {xs.max():.0f}, n={len(xs)}")
