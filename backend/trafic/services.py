import threading
from django.db import connection
from django.utils import timezone

from .import parametres_ia as config
from .compteur import CompteurVehicules
from .models import Passage, Video

# Traitements en cours : video_id -> evenement signale quand le comptage est
# fini. Cela evite qu'une meme video soit comptee deux fois en parallele
# (le signal post_save lance un thread de fond, la commande de comptage
# appelle aussi traiter_video) : les passages seraient alors dupliques.
_TRAITEMENTS_EN_COURS = {}
_VEROU_TRAITEMENTS = threading.Lock()


def traiter_video (video_id):
    # Lancement du comptage sur une video
    with _VEROU_TRAITEMENTS:
        evenement = _TRAITEMENTS_EN_COURS.get(video_id)
        deja_en_cours = evenement is not None
        if not deja_en_cours:
            evenement = threading.Event()
            _TRAITEMENTS_EN_COURS[video_id] = evenement

    if deja_en_cours:
        # Un comptage est deja en cours pour cette video : on attend son
        # resultat plutot que de le recommencer.
        evenement.wait()
        return

    try :
        _executer(video_id)
    finally :
        with _VEROU_TRAITEMENTS:
            _TRAITEMENTS_EN_COURS.pop(video_id, None)
        evenement.set()


def _executer (video_id):
    try :
        video = Video.objects.get(pk = video_id)
    except Video.DoesNotExist:
        return

    video.statut = Video.Statut.EN_COURS
    video.save (update_fields = ["statut"])

    try :
        _traiter(video)
        video.statut = Video.Statut.TERMINEE
        video.message_erreur = ""

    except Exception as exc:
        video.statut = Video.Statut.ERREUR
        video.message_erreur = str  (exc)

    finally :
        video.traite_le = timezone.now()
        video.save(update_fields = ["statut","message_erreur","traite_le","largeur","hauteur",
                                    "nb_vehicules_detectes","detections_par_type"])
        connection.close()


def _traiter (video):

    import cv2
    from ultralytics import YOLO

    chemin = video.fichier.path
    cap = cv2.VideoCapture(chemin)
    if not cap.isOpened():
        raise RuntimeError (f"Impossible d'ouvrir la video:{chemin}")


    fps_video = cap.get(cv2.CAP_PROP_FPS) or 25
    largeur = int (cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    hauteur = int (cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    video.largeur , video.hauteur = largeur , hauteur

    camera = video.camera
    ligne_relative = ((camera.ligne_x1, camera.ligne_y1),(camera.ligne_x2, camera.ligne_y2))
    compteur = CompteurVehicules (
        ligne_relative, largeur , hauteur,
        config.CLASSES_VEHICULES, camera.sens_1, camera.sens_2,
    )

    model = YOLO (config.MODEL_NAME)
    images_lues = 0

    while True:
        ok, frame = cap.read()
        if not ok:
            break
        
        images_lues += 1

        if (images_lues - 1 ) % config.UNE_IMAGE_SUR != 0:
            continue

        resultats = model.track(
            frame, persist = True, tracker = "bytetrack.yaml",
            conf = config.CONFIANCE, imgsz = config.TAILLE_IMAGE,
            classes =list (config.CLASSES_VEHICULES.keys()),
            device ="cpu", verbose = False,
        )

        temps_video_s = (images_lues - 1) /fps_video
        compteur.mettre_a_jour(resultats[0], temps_video_s)

    cap .release()

    # Synthèse des detections : nombre de vehicules distincts detectes sur la
    # video et repartition par type (independant de la ligne de comptage).
    resume = compteur.resume_detections()
    video.nb_vehicules_detectes = resume["nombre"]
    video.detections_par_type = resume["par_type"]

    Passage.objects.bulk_create([
        Passage(video= video, temps_s = p["temps_s"], id_vehicule = p["id_vehicule"],
                type = p["type"], sens =p["sens"])

        for p in compteur.passages
    ])
    
