from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CameraViewSet,
    VideoViewSet,
    PassageViewSet,
    inscription,
    moi,
    ConnexionView,
    RafraichirView,
    medias_disponibles,
    stream_media,
    statistiques_globales,
    sante,
    relancer_analyse,
    passages_video,
    graphique_embouteillage,
    media_video,
)

router = DefaultRouter()
router.register("cameras", CameraViewSet, basename="cameras")
router.register("videos", VideoViewSet, basename="videos")
router.register("passages", PassageViewSet, basename="passages")

urlpatterns = [
    path("videos/<int:video_id>/passages/", passages_video, name="passages_video"),
    path("videos/<int:video_id>/analyse-embouteillage/", graphique_embouteillage, name="graphique_embouteillage"),
    path("media/<str:nom>/", media_video, name="media_video"),
    path("", include(router.urls)),
    path("sante/", sante, name="sante"),
    path("analyse-relance/", relancer_analyse, name="analyse_relance"),
    path("statistiques/", statistiques_globales, name="statistiques_globales"),
    path("medias/", medias_disponibles, name="medias_disponibles"),
    path("medias/<str:variante>/", stream_media, name="stream_media"),
    path("auth/inscription/", inscription, name="inscription"),
    path("auth/connexion/", ConnexionView.as_view(), name="connexion"),
    path("auth/rafraichir/", RafraichirView.as_view(), name="rafraichir"),
    path("auth/moi/", moi, name="moi"),
]
