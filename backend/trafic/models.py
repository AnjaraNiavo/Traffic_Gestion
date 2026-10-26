from django.contrib.auth.models import User
from django.db import models

class Camera(models.Model):
    nom = models.CharField(max_length=100)
    description = models.CharField(max_length=255, blank=True)
    proprietaire = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name="cameras")

    # Ligne de comptage (coordonnées relatives 0 à 1)
    ligne_x1 = models.FloatField(default=0.0)
    ligne_y1 = models.FloatField(default=0.6)
    ligne_x2 = models.FloatField(default=1.0)
    ligne_y2 = models.FloatField(default=0.6)

    zone_y1 = models.FloatField(default=0.4)
    zone_y2 = models.FloatField(default=0.8)
    distance_zone_m = models.FloatField(null=True, blank=True)

    sens_1 = models.CharField(max_length=50, default="aller")
    sens_2 = models.CharField(max_length=50, default="retour")

    cree_le = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.nom

class Video(models.Model):
    class Statut(models.TextChoices):
        EN_ATTENTE = "en_attente", "Non analysée"
        EN_COURS = "en_cours", "En cours"
        TERMINEE = "terminee", "Terminée"
        ERREUR = "erreur", "Erreur"

    camera = models.ForeignKey(Camera, on_delete=models.CASCADE, related_name="videos")
    fichier = models.CharField(max_length=255, default="video.mp4")
    statut = models.CharField(max_length=20, choices=Statut.choices, default=Statut.EN_ATTENTE)
    message_erreur = models.TextField(blank=True)

    largeur = models.IntegerField(null=True, blank=True)
    hauteur = models.IntegerField(null=True, blank=True)

    # Synthèse des détections réelles YOLO
    nb_vehicules_detectes = models.IntegerField(default=0)
    detections_par_type = models.JSONField(default=dict, blank=True)

    cree_le = models.DateTimeField(auto_now_add=True)
    traite_le = models.DateTimeField(null=True, blank=True)
    date_debut = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.fichier} ({self.get_statut_display()})"

class Passage(models.Model):
    class TypeVehicule(models.TextChoices):
        VOITURE = "voiture", "Voiture"
        MOTO = "moto", "Moto"
        BUS = "bus", "Bus"
        CAMION = "camion", "Camion"

    video = models.ForeignKey(Video, on_delete=models.CASCADE, related_name="passages")
    temps_s = models.FloatField(help_text="Instant du passage dans la vidéo, en secondes")
    id_vehicule = models.IntegerField(help_text="Identifiant unique issu du suivi YOLO/ByteTrack")
    type = models.CharField(max_length=20, choices=TypeVehicule.choices)
    sens = models.CharField(max_length=50)

    cree_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['temps_s']

    def __str__(self):
        return f"{self.type} #{self.id_vehicule} - {self.sens} @ {self.temps_s}s"


class EchantillonTrafic(models.Model):
    video = models.ForeignKey(Video, on_delete=models.CASCADE, related_name="echantillons_trafic")
    temps_s = models.FloatField(help_text="Instant de l'échantillon dans la vidéo, en secondes")
    vehicules_visibles = models.PositiveIntegerField(
        help_text="Nombre de véhicules suivis dans l'image analysée"
    )
    vitesse_moyenne_kmh = models.FloatField(null=True, blank=True)
    densite_vehicules_km = models.FloatField(null=True, blank=True)
    duree_ralenti_s = models.FloatField(null=True, blank=True)

    class Meta:
        ordering = ["temps_s"]
        indexes = [models.Index(fields=["video", "temps_s"])]

    def __str__(self):
        return f"{self.vehicules_visibles} véhicule(s) @ {self.temps_s}s"
