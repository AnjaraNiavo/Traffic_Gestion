"""Verification de l'alignement temporel source / video annotee.

Compare la video annotee a la source en ignorant les incrustations (annotations)
grâce a un sous-échantillonnage fort.
"""

import sys

import cv2
import numpy as np


def signature(image):
    """Signature d'une image, insensitive aux annotations (fort sous-échantillonnage)."""
    gris = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    petit = cv2.resize(gris, (32, 18), interpolation=cv2.INTER_AREA)
    return petit.astype(np.float32)


def main():
    source = cv2.VideoCapture("DATA/video.mp4")
    annotee = cv2.VideoCapture("DATA/output.mp4")

    fps_s = source.get(cv2.CAP_PROP_FPS)
    fps_a = annotee.get(cv2.CAP_PROP_FPS)
    print(f"fps source={fps_s} fps annotee={fps_a}")

    # On lit les premieres 6 images de la video annotee et on recherche la
    # meilleure correspondance dans la source (autour de 2k).
    for k in [0, 1, 2, 5, 10, 50, 100, 299]:
        annotee.set(cv2.CAP_PROP_POS_FRAMES, k)
        ok_a, img_a = annotee.read()
        if not ok_a:
            break
        sig_a = signature(img_a)

        scores = []
        for candidat in range(max(0, 2 * k - 6), 2 * k + 7):
            source.set(cv2.CAP_PROP_POS_FRAMES, candidat)
            ok_s, img_s = source.read()
            if not ok_s:
                break
            sig_s = signature(img_s)
            # Plus petite difference => meilleur correspondance.
            scores.append((float(np.mean(np.abs(sig_a - sig_s))), candidat))

        scores.sort()
        meilleur = scores[0][1]
        ecart = [c for _, c in scores[:3]]
        print(
            f"annotee[{k:3d}] -> source[{meilleur:4d}] "
            f"(attendu {2 * k:4d}) | ecart={2 * k - meilleur:+d} | top3={ecart}"
        )

    source.release()
    annotee.release()


if __name__ == "__main__":
    main()
