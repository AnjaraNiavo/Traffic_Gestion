from django.contrib import admin
from .models import Camera , Video, Passage

@admin.register (Camera)
class CameraAdmin (admin.ModelAdmin):
    list_display = ("nom","proprietaire","sens_1","sens_2","cree_le")
    list_filter = ("proprietaire",)
    readonly_fields = ("cree_le",)


@admin.register(Video)
class VideoAdmin (admin.ModelAdmin):
    list_display = ("fichier", "camera","statut","date_debut","cree_le","traite_le")
    list_filter = ("statut","camera","date_debut")
    readonly_fields = ("statut","message_erreur","largeur","hauteur","traite_le","date_debut","cree_le")


@admin.register(Passage)
class PassageAdmin (admin.ModelAdmin):
    list_display = ("video","temps_s","id_vehicule", "type","sens")
    list_filter = ("video","type","sens")
