from rest_framework import serializers
from .models import Camera, Video, Passage

class CameraSerializer(serializers.ModelSerializer):
    class Meta:
        model = Camera
        fields = ["id","nom","description","sens_1","sens_2","proprietaire"]


class VideoSerializer (serializers.ModelSerializer):
    camera_nom = serializers.CharField(source = "camera.nom", read_only = True)

    class Meta:
        model = Video
        fields = ["id", "camera","camera_nom","fichier","statut","message_erreur","largeur","hauteur",
                  "nb_vehicules_detectes","detections_par_type",
                  "cree_le","traite_le","date_debut"]


class PassageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Passage
        fields = ["id","video","temps_s","id_vehicule","type","sens"]