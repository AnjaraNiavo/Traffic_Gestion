from django.contrib import admin
from .models import Camera, Video, Passage

@admin.register(Camera)
class CameraAdmin(admin.ModelAdmin):
    list_display = ('nom', 'proprietaire', 'cree_le')

@admin.register(Video)
class VideoAdmin(admin.ModelAdmin):
    list_display = ('fichier', 'camera', 'statut', 'nb_vehicules_detectes', 'traite_le')
    list_filter = ('statut',)

@admin.register(Passage)
class PassageAdmin(admin.ModelAdmin):
    list_display = ('id_vehicule', 'type', 'sens', 'temps_s', 'video')
    list_filter = ('type', 'sens')
