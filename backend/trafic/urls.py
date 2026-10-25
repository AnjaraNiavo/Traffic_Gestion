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
)

router = DefaultRouter()
router.register("cameras", CameraViewSet, basename="cameras")
router.register("videos", VideoViewSet, basename="videos")
router.register("passages", PassageViewSet, basename="passages")

urlpatterns = [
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
