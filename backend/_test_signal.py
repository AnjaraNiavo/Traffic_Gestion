"""Verifie si le signal post_save declenche un traitement automatique
en parallele du traitement synchrone de la commande de comptage.
"""
import os
import threading

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
import django
django.setup()

from django.db.models.signals import post_save

from trafic.models import Camera, Video
from trafic import signals

appels = []


def faux_traitement(video_id):
    appels.append(threading.current_thread().name)
    # On ne fait rien de lourd : on veut juste observer le declenchement.
    return None


# On remplace la fonction utilisee par le receiver (reference module-level).
signals.traiter_video = faux_traitement

camera = Camera.objects.create(nom="Test course", proprietaire=None)
print("avant creation, appels =", appels)
video = Video.objects.create(camera=camera, statut=Video.Statut.EN_ATTENTE)
print("apres creation, appels =", appels)

# La commande fait ensuite video.save(update_fields=[...]) : pas de creation,
# donc le signal ne se re-declenche pas.
appels.clear()
video.save(update_fields=["statut", "message_erreur"])
print("apres save update_fields, appels =", appels)
