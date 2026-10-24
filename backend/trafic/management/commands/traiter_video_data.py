from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand
from django.db.models import Count

from trafic.models import Camera, Passage, Video
from trafic.services import traiter_video

NOM_CAMERA = "Caméra principale"
NOM_FICHIER = "video.mp4"

class Command(BaseCommand):
    help = "Exécute le comptage réel YOLO sur backend/DATA/video.mp4."

    def add_arguments(self, parser):
        parser.add_argument(
            "--force",
            action="store_true",
            help="Relance le comptage réel même si la vidéo a déjà été analysée.",
        )

    def handle(self, *args, **options):
        chemin = Path(settings.MEDIA_ROOT).resolve() / NOM_FICHIER
        if not chemin.is_file():
            self.stdout.write(self.style.ERROR(
                f"Vidéo source absente : {chemin}\n"
                "Veuillez ajouter la vidéo originale dans backend/DATA/video.mp4 avant de lancer l'analyse."
            ))
            return

        camera, _ = Camera.objects.get_or_create(
            nom=NOM_CAMERA,
            defaults={
                "description": "Ligne de comptage principale",
                "ligne_x1": 0.0,
                "ligne_y1": 0.6,
                "ligne_x2": 1.0,
                "ligne_y2": 0.6,
                "sens_1": "aller",
                "sens_2": "retour",
            },
        )

        video = Video.objects.filter(camera=camera, fichier=NOM_FICHIER).first()
        if video is None:
            video = Video(camera=camera, fichier=NOM_FICHIER, statut=Video.Statut.EN_ATTENTE)
            video.save()

        if video.statut == Video.Statut.TERMINEE and not options["force"]:
            self.stdout.write(self.style.WARNING(
                f"{NOM_FICHIER} a déjà été analysée avec YOLO (utilisez --force pour recompter)."
            ))
        else:
            # Réinitialisation des compteurs avant l'analyse
            Passage.objects.filter(video=video).delete()
            video.statut = Video.Statut.EN_ATTENTE
            video.message_erreur = ""
            video.nb_vehicules_detectes = 0
            video.detections_par_type = {}
            video.save()

            self.stdout.write(f"Lancement de l'analyse réelle YOLO sur {chemin.name}…")
            traiter_video(video.pk)
            video.refresh_from_db()

        if video.statut == Video.Statut.ERREUR:
            self.stdout.write(self.style.ERROR(f"Échec de l'analyse : {video.message_erreur}"))
            return

        passages = Passage.objects.filter(video=video)
        self.stdout.write(self.style.SUCCESS(
            f"Analyse terminée avec succès : {video.nb_vehicules_detectes} véhicule(s) détecté(s), {passages.count()} passage(s) de ligne."
        ))
        for row in passages.values("type").annotate(nombre=Count("id")).order_by("type"):
            self.stdout.write(f"  - {row['type']} : {row['nombre']}")
