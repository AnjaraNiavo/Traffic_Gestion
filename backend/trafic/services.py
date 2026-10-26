import threading
from pathlib import Path
from django.conf import settings
from django.db import connection
from django.utils import timezone

from . import parametres_ia as config
from .compteur import CompteurVehicules
from .medias import encoder_h264
from .models import EchantillonTrafic, Passage, Video

_TRAITEMENTS_EN_COURS = {}
_VEROU_TRAITEMENTS = threading.Lock()

def traiter_video(video_id):
    """Lance l'analyse réelle d'une vidéo avec YOLO et ByteTrack."""
    with _VEROU_TRAITEMENTS:
        evenement = _TRAITEMENTS_EN_COURS.get(video_id)
        deja_en_cours = evenement is not None
        if not deja_en_cours:
            evenement = threading.Event()
            _TRAITEMENTS_EN_COURS[video_id] = evenement

    if deja_en_cours:
        evenement.wait()
        return

    try:
        _executer(video_id)
    finally:
        with _VEROU_TRAITEMENTS:
            _TRAITEMENTS_EN_COURS.pop(video_id, None)
        evenement.set()

def _executer(video_id):
    try:
        video = Video.objects.get(pk=video_id)
    except Video.DoesNotExist:
        return

    # Chemin de la vidéo originale locale : backend/DATA/video.mp4
    dossier_data = Path(settings.MEDIA_ROOT).resolve()
    chemin_source = dossier_data / "video.mp4"

    # Si la vidéo source est absente : aucune analyse lancée, compteurs à zéro
    if not chemin_source.exists():
        video.statut = Video.Statut.EN_ATTENTE
        video.message_erreur = "Vidéo originale absente. Veuillez placer le fichier vidéo dans backend/DATA/video.mp4"
        video.nb_vehicules_detectes = 0
        video.detections_par_type = {}
        Passage.objects.filter(video=video).delete()
        EchantillonTrafic.objects.filter(video=video).delete()
        video.save(update_fields=["statut", "message_erreur", "nb_vehicules_detectes", "detections_par_type"])
        return

    # Réinitialisation stricte des compteurs au début d'une nouvelle analyse
    Passage.objects.filter(video=video).delete()
    EchantillonTrafic.objects.filter(video=video).delete()
    video.statut = Video.Statut.EN_COURS
    video.message_erreur = ""
    video.nb_vehicules_detectes = 0
    video.detections_par_type = {}
    video.save(update_fields=["statut", "message_erreur", "nb_vehicules_detectes", "detections_par_type"])

    try:
        _traiter(video, chemin_source)
        video.statut = Video.Statut.TERMINEE
        video.message_erreur = ""
    except Exception as exc:
        video.statut = Video.Statut.ERREUR
        video.message_erreur = f"Échec de l'analyse YOLO : {str(exc)}"
    finally:
        video.traite_le = timezone.now()
        video.save(update_fields=[
            "statut", "message_erreur", "traite_le", "largeur", "hauteur",
            "nb_vehicules_detectes", "detections_par_type"
        ])
        connection.close()

def _traiter(video, chemin_source: Path):
    import cv2
    from ultralytics import YOLO

    cap = cv2.VideoCapture(str(chemin_source))
    if not cap.isOpened():
        raise RuntimeError(f"Impossible d'ouvrir la vidéo source : {chemin_source}")

    fps_video = cap.get(cv2.CAP_PROP_FPS) or 25.0
    largeur = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    hauteur = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    video.largeur, video.hauteur = largeur, hauteur

    camera = video.camera
    ligne_relative = ((camera.ligne_x1, camera.ligne_y1), (camera.ligne_x2, camera.ligne_y2))
    compteur = CompteurVehicules(
        ligne_relative, largeur, hauteur,
        config.CLASSES_VEHICULES, camera.sens_1, camera.sens_2,
        zone_y1=camera.zone_y1,
        zone_y2=camera.zone_y2,
        distance_zone_m=camera.distance_zone_m,
    )

    dossier_sortie = Path(settings.MEDIA_ROOT).resolve()
    chemin_annotee = dossier_sortie / "output.mp4"
    model = YOLO(config.MODEL_NAME)
    fps_sortie = max(1.0, fps_video / config.UNE_IMAGE_SUR)
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    if chemin_annotee.exists():
        chemin_annotee.unlink()
    writer = cv2.VideoWriter(str(chemin_annotee), fourcc, fps_sortie, (largeur, hauteur))
    if not writer.isOpened():
        writer.release()
        cap.release()
        raise RuntimeError("Impossible de créer la vidéo annotée.")

    images_lues = 0
    echantillons_trafic = []

    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                break

            images_lues += 1
            if config.MAX_IMAGES and images_lues > config.MAX_IMAGES:
                break

            if (images_lues - 1) % config.UNE_IMAGE_SUR != 0:
                continue

            resultats = model.track(
                frame, persist=True, tracker="bytetrack.yaml",
                conf=config.CONFIANCE, imgsz=config.TAILLE_IMAGE,
                classes=list(config.CLASSES_VEHICULES.keys()),
                device="cpu", verbose=False,
            )

            temps_video_s = (images_lues - 1) / fps_video
            resultat = resultats[0] if resultats and len(resultats) > 0 else None
            compteur.mettre_a_jour(resultat, temps_video_s)
            mesures = compteur.mesures_trafic(temps_video_s)
            echantillons_trafic.append(EchantillonTrafic(
                video=video,
                temps_s=temps_video_s,
                vehicules_visibles=len(compteur.points_courants),
                **mesures,
            ))

            writer.write(compteur.dessiner(frame.copy()))
    finally:
        cap.release()
        writer.release()

    encoder_h264(chemin_annotee)

    # Synthèse des détections réelles YOLO (véhicules distincts vus)
    resume = compteur.resume_detections()
    video.nb_vehicules_detectes = resume["nombre"]
    video.detections_par_type = resume["par_type"]

    # Enregistrement des passages réels ayant franchi la ligne virtuelle
    Passage.objects.bulk_create([
        Passage(
            video=video,
            temps_s=p["temps_s"],
            id_vehicule=p["id_vehicule"],
            type=p["type"],
            sens=p["sens"],
        )
        for p in compteur.passages
    ])
    EchantillonTrafic.objects.bulk_create(echantillons_trafic, batch_size=1000)
