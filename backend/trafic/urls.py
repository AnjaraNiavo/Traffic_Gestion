from django.urls import include, path
from rest_framework.permissions import AllowAny
from rest_framework.routers import APIRootView, DefaultRouter

from .views import (
    CameraViewSet,
    ConnexionView,
    PassageViewSet,
    RafraichirView,
    VideoViewSet,
    medias_disponibles,
    statistiques_video,
    statistiques_globales,
    stream_media,
    inscription,
    moi,
)

class RacineAPIView(APIRootView):
    """Index /api/ consultable sans jeton (les ressources restent protegees)."""

    permission_classes = [AllowAny]


class Router(DefaultRouter):
    APIRootView = RacineAPIView


router = Router()
router.register("cameras", CameraViewSet, basename="cameras")
router.register("videos", VideoViewSet, basename="videos")
router.register("passages", PassageViewSet, basename="passages")

urlpatterns = [
    path("", include(router.urls)),
    path("videos/<int:video_id>/statistiques/", statistiques_video),
    path("statistiques/", statistiques_globales, name="statistiques_globales"),
    path("medias/", medias_disponibles, name="medias_disponibles"),
    path(
        "medias/<str:variante>/",
        stream_media,
        name="medias_stream",
    ),
    path("auth/inscription/", inscription, name="inscription"),
    path("auth/connexion/", ConnexionView.as_view(), name="connexion"),
    path("auth/rafraichir/", RafraichirView.as_view(), name="rafraichir"),
    path("auth/moi/", moi, name="moi"),
]