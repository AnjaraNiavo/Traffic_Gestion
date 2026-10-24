from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db.models import Count

from trafic.models import Camera, Passage, Video
from trafic.services import traiter_video

NOM_CAMERA = "Caméra principale"
NOM_FICHIER = "video.mp4"


class Command(BaseCommand):
    help = "Compte les véhicules sur Data/video.mp4 et affiche le total par sens et par type."

    def add_arguments(self, parser):
        parser.add_argument(
            "--force",
            action="store_true",
            help="Relance le comptage même si la vidéo a déjà été analysée.",
        )

    def handle(self, *args, **options):
        chemin = Path(settings.MEDIA_ROOT) / NOM_FICHIER
        if not chemin.exists():
            self.stdout.write(self.style.ERROR(f"Fichier introuvable : {chemin}"))
            return

        camera, _ = Camera.objects.get_or_create(
            nom=NOM_CAMERA,
            proprietaire=None,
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
            # Le nom du fichier est defini avant la creation : le signal
            # post_save lance un traitement en arriere-plan, il doit trouver
            # le fichier des le depart (sinon il echoue sur un nom vide).
            video = Video(camera=camera, fichier=NOM_FICHIER)
            video.save()

        if video.statut == Video.Statut.TERMINEE and not options["force"]:
            self.stdout.write(self.style.WARNING(
                f"{NOM_FICHIER} a déjà été analysée (utilisez --force pour recompter)."
            ))
        else:
            Passage.objects.filter(video=video).delete()
            video.statut = Video.Statut.EN_ATTENTE
            video.message_erreur = ""
            video.save(update_fields=["statut", "message_erreur"])
            self.stdout.write(f"Comptage en cours sur {NOM_FICHIER}…")
            traiter_video(video.pk)
            video.refresh_from_db()

        if video.statut == Video.Statut.ERREUR:
            self.stdout.write(self.style.ERROR(f"Échec du comptage : {video.message_erreur}"))
            return

        passages = Passage.objects.filter(video=video)
        self.stdout.write(self.style.SUCCESS(f"Total : {passages.count()} véhicule(s) compté(s)."))

        self.stdout.write("Par sens :")
        for row in passages.values("sens").annotate(nombre=Count("id")).order_by("sens"):
            self.stdout.write(f"  - {row['sens']} : {row['nombre']}")

        self.stdout.write("Par type :")
        for row in passages.values("type").annotate(nombre=Count("id")).order_by("type"):
            self.stdout.write(f"  - {row['type']} : {row['nombre']}")

        # Synthese du modele de detection : vehicules distincts vus dans la
        # video, independamment du franchissement de la ligne de comptage.
        self.stdout.write(self.style.SUCCESS(
            f"Véhicules détectés (modèle) : {video.nb_vehicules_detectes}"
        ))
        for type_vehicule, nombre in sorted((video.detections_par_type or {}).items()):
            self.stdout.write(f"  - {type_vehicule} : {nombre}")
