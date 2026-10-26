from django.contrib import admin
from .models import Camera, Video, Passage

@admin.register(Camera)
class CameraAdmin(admin.ModelAdmin):
    list_display = ('nom', 'proprietaire', 'cree_le')
    fields = (
        'nom', 'description', 'proprietaire',
        'ligne_x1', 'ligne_y1', 'ligne_x2', 'ligne_y2',
        'zone_y1', 'zone_y2', 'distance_zone_m',
        'sens_1', 'sens_2',
    )

@admin.register(Video)
class VideoAdmin(admin.ModelAdmin):
    list_display = ('fichier', 'camera', 'statut', 'nb_vehicules_detectes', 'traite_le')
    list_filter = ('statut',)

@admin.register(Passage)
class PassageAdmin(admin.ModelAdmin):
    list_display = ('id_vehicule', 'type', 'sens', 'temps_s', 'video')
    list_filter = ('type', 'sens')
