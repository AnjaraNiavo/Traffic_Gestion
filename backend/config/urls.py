from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def accueil(request):
    """Racine HTTP : evite le 404 Django quand on ouvre le backend sans chemin."""
    return Response(
        {
            "nom": "Traffic Gestion",
            "statut": "ok",
            "api": "/api/",
            "admin": "/admin/",
        }
    )


urlpatterns = [
    path("", accueil, name="accueil"),
    path("admin/", admin.site.urls),
    path("api/", include("trafic.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
