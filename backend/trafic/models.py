from django.contrib.auth.models import User
from django.db import models


class Camera (models.Model):
    # Une caméra ou une vidéo prise toujous au même endroit
    nom = models.CharField(max_length = 100)
    description = models.CharField(max_length = 255 , blank = True)
    proprietaire = models.ForeignKey(User, on_delete = models.CASCADE, null = True, blank = True, related_name = "caméras")


    # Ligne de comptage
    ligne_x1 = models.FloatField(default = 0.0)
    ligne_y1 = models.FloatField(default = 0.6)
    ligne_x2 = models.FloatField(default = 1.0)
    ligne_y2 = models.FloatField(default = 0.6)

    sens_1 = models.CharField(max_length  = 50 , default = "aller")
    sens_2 = models.CharField(max_length  = 50 , default = "retour")

    cree_le = models.DateTimeField (auto_now_add =True)

    def __str__ (self):
        return self.nom

class Video (models.Model):

    class Statut (models.TextChoices):
            EN_ATTENTE = "en_attente", "En attente"
            EN_COURS = "en_cours","En cours"
            TERMINEE = "terminee", "Terminée"
            ERREUR = "erreur","Erreur"

    camera = models.ForeignKey(Camera, on_delete = models.CASCADE, related_name = "videos")
    fichier = models.FileField(upload_to ="videos/")
    statut = models.CharField(max_length= 20 , choices= Statut.choices, default = Statut.EN_ATTENTE)
    message_erreur = models.TextField(blank = True)

    largeur = models.IntegerField (null = True, blank = True)
    hauteur = models.IntegerField (null = True, blank = True)

    # Synthese des detections du modele : nombre de vehicules distincts
    # detectes sur la video et repartition par type. Ces valeurs sont
    # differentes du nombre de passages (vehicules ayant franchi la ligne).
    nb_vehicules_detectes = models.IntegerField (
        default = 0,
        help_text = "Nombre de vehicules distincts detectes sur la video",
    )
    detections_par_type = models.JSONField (
        default = dict, blank = True,
        help_text = "Repartition des vehicules detectes par type",
    )

    cree_le = models.DateTimeField(auto_now_add =True)
    traite_le = models.DateTimeField(null = True, blank = True)
    date_debut = models.DateTimeField(auto_now_add = True)

    def __str__ (self):
        return f"{self.fichier.name} ({self.get_statut_display()})"



class Passage (models.Model):

    # Un véhicule qui a franchi la ligne de comptage

    class TypeVehicule (models.TextChoices):
        VOITURE = "voiture","Voiture"
        MOTO = "moto","MOTO"
        BUS ="bus","Bus"
        CAMION = "camion","Camion"

    video = models.ForeignKey(Video, on_delete = models.CASCADE , related_name= "passages")
    temps_s = models.FloatField(help_text= "Instant du passage dans la vidéo, en secondes")
    id_vehicule = models.IntegerField(help_text= "Identifiant")
    type = models.CharField(max_length= 20 , choices= TypeVehicule.choices)
    sens = models.CharField (max_length = 50)

    cree_le = models.DateTimeField (auto_now_add= True)
    class Meta:
        ordering = ['temps_s']

    def __str__ (self):
        return f"{self.type} #{self.id_vehicule} - {self.sens} @ {self.temps_s}s"
    