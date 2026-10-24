import threading

from django.db import transaction
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Video
from .services import traiter_video


@receiver (post_save, sender = Video)
def declencher_traitement(sender, instance, created, **kwargs):

    if created and instance.statut == Video.Statut.EN_ATTENTE:
        transaction.on_commit(lambda: threading.Thread(target=traiter_video, args=(instance.pk,), daemon=True).start())
