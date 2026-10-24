from django.core.management.base import BaseCommand
from django.db import connection

from trafic.services import traiter_video
from trafic.models import Video


class Command(BaseCommand):
    help = "Retraite les vidéos bloquées en statut 'en_attente' ou 'en_cours'."

    def add_arguments(self, parser):
        parser.add_argument(
            "--tous",
            action="store_true",
            help="Retraite aussi les vidéos en statut 'en_cours'.",
        )

    def handle(self, *args, **options):
        statuts = [Video.Statut.EN_ATTENTE]
        if options["tous"]:
            statuts.append(Video.Statut.EN_COURS)

        videos = Video.objects.filter(statut__in=statuts).order_by("cree_le")
        count = 0

        for video in videos:
            self.stdout.write(f"Retraitement de la vidéo #{video.pk} : {video.fichier.name}")
            traiter_video(video.pk)
            count += 1

        connection.close()

        if count == 0:
            self.stdout.write(self.style.SUCCESS("Aucune vidéo à retraiter."))
        else:
            self.stdout.write(self.style.SUCCESS(f"{count} vidéo(s) retraitée(s)."))