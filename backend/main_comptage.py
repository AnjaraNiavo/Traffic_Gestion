import csv
import os
import time

import cv2
from ultralytics import YOLO

import config
from compteur import CompteurVehicules


def main():
    if not os.path.exists(config.VIDEO_PATH):
        print(f"Vidéo introuvable : {config.VIDEO_PATH}")
        return

    # Crée les dossiers de sortie s'ils n'existent pas (quels que soient les chemins de config.py)
    for chemin in (config.OUTPUT_VIDEO, config.OUTPUT_CSV, config.OUTPUT_APERCU):
        os.makedirs(os.path.dirname(chemin) or ".", exist_ok=True)

    cap = cv2.VideoCapture(config.VIDEO_PATH)
    fps_video = cap.get(cv2.CAP_PROP_FPS) or 25
    largeur = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    hauteur = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    print(f"Vidéo : {largeur}x{hauteur}, {fps_video:.1f} img/s")

    compteur = CompteurVehicules(
        config.LIGNE_RELATIVE, largeur, hauteur,
        config.CLASSES_VEHICULES, config.SENS_1, config.SENS_2,
    )

    # Aperçu : la 1re image avec la ligne, pour bien placer la ligne avant de tout traiter
    ok, premiere = cap.read()
    if not ok:
        print("Impossible de lire la vidéo.")
        return
    cv2.imwrite(config.OUTPUT_APERCU, compteur.dessiner(premiere.copy()))
    print(f"Aperçu de la ligne enregistré : {config.OUTPUT_APERCU}")
    if config.APERCU_SEULEMENT:
        print("APERCU_SEULEMENT = True : ouvrez l'image, ajustez LIGNE_RELATIVE, puis mettez False.")
        cap.release()
        return
    cap.set(cv2.CAP_PROP_POS_FRAMES, 0)

    print(f"Chargement du modèle {config.MODEL_NAME}...")
    model = YOLO(config.MODEL_NAME)

    writer = cv2.VideoWriter(
        config.OUTPUT_VIDEO,
        cv2.VideoWriter_fourcc(*"mp4v"),
        fps_video / config.UNE_IMAGE_SUR,
        (largeur, hauteur),
    )
    if not writer.isOpened():
        print(f"Impossible de créer la vidéo de sortie : {config.OUTPUT_VIDEO}")
        return

    images_lues = 0
    images_traitees = 0
    debut_total = time.perf_counter()

    while True:
        ok, frame = cap.read()
        if not ok:
            break

        images_lues += 1
        if (images_lues - 1) % config.UNE_IMAGE_SUR != 0:
            continue
        if config.MAX_IMAGES is not None and images_traitees >= config.MAX_IMAGES:
            break

        # Détection + suivi : chaque véhicule garde le même identifiant d'une image à l'autre
        resultats = model.track(
            frame,
            persist=True,
            tracker="bytetrack.yaml",
            conf=config.CONFIANCE,
            imgsz=config.TAILLE_IMAGE,
            classes=list(config.CLASSES_VEHICULES.keys()),
            device="cpu",
            verbose=False,
        )
        r = resultats[0]

        temps_video_s = (images_lues - 1) / fps_video
        compteur.mettre_a_jour(r, temps_video_s)

        image = compteur.dessiner(r.plot())
        writer.write(image)
        images_traitees += 1

        if images_traitees % 50 == 0:
            print(f"  {images_traitees} images traitées...")

        if config.AFFICHER_FENETRE:
            cv2.imshow("Comptage", image)
            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

    cap.release()
    writer.release()
    cv2.destroyAllWindows()

    # Enregistrement de chaque passage dans un fichier CSV (il ira dans PostgreSQL plus tard)
    with open(config.OUTPUT_CSV, "w", newline="", encoding="utf-8") as f:
        ecrivain = csv.DictWriter(f, fieldnames=["temps_s", "id_vehicule", "type", "sens"])
        ecrivain.writeheader()
        ecrivain.writerows(compteur.passages)

    duree = time.perf_counter() - debut_total
    print("\n===== RÉSULTAT DU COMPTAGE =====")
    print(f"Images traitées : {images_traitees} en {duree:.0f} s")
    for sens, total_type in compteur.totaux.items():
        detail = ", ".join(f"{n} {t}" for t, n in total_type.items()) or "aucun"
        print(f"Sens {sens} : {sum(total_type.values())} ({detail})")
    print("\n===== DIAGNOSTIC =====")
    for ligne in compteur.diagnostic():
        print(ligne)
    print(f"\nVidéo annotée : {config.OUTPUT_VIDEO}")
    print(f"Passages détaillés : {config.OUTPUT_CSV}")


if __name__ == "__main__":
    main()
