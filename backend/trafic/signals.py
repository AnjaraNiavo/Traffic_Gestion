import threading
from pathlib import Path
from django.conf import settings
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Video
from .services import traiter_video

@receiver(post_save, sender=Video)
def auto_analyser_video(sender, instance, created, **kwargs):
    """Lance automatiquement l'analyse si video.mp4 est présente et non encore traitée."""
    if created and instance.statut == Video.Statut.EN_ATTENTE:
        dossier_data = Path(settings.MEDIA_ROOT).resolve()
        chemin_source = dossier_data / "video.mp4"

        # Ne lance l'analyse QUE si la vidéo source réelle est présente
        if chemin_source.is_file():
            thread = threading.Thread(target=traiter_video, args=(instance.pk,), daemon=True)
            thread.start()
