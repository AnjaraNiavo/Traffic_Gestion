import math
import threading
from pathlib import Path

from django.conf import settings
from django.contrib.auth.models import User
from django.db.models import Count, Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .medias import (
    medias_disponibles_info,
    reponse_media,
    resoudre_media,
    NOM_SOURCE,
    NOM_ANNOTEE,
)
from .models import Camera, EchantillonTrafic, Video, Passage
from .parametres_ia import CLASSES_VEHICULES
from .serializers import CameraSerializer, VideoSerializer, PassageSerializer, ProfilUtilisateurSerializer

class ConnexionSerializer(TokenObtainPairSerializer):
    """Accepte un nom d'utilisateur ou un e-mail."""

    def validate(self, attrs):
        identifiant = attrs.get(self.username_field, "")
        if identifiant and "@" in identifiant:
            try:
                utilisateur = User.objects.get(email__iexact=identifiant)
                attrs[self.username_field] = utilisateur.username
            except User.DoesNotExist:
                pass
        return super().validate(attrs)


class ConnexionView(TokenObtainPairView):
    serializer_class = ConnexionSerializer


RafraichirView = TokenRefreshView


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def sante(_request):
    return Response({"ok": True, "service": "django"})

@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def inscription(request):
    username = request.data.get("username", "").strip()
    email = request.data.get("email", "").strip()
    password = request.data.get("password", "")

    if not username or not email or not password:
        return Response(
            {"erreur": "Nom d'utilisateur, e-mail et mot de passe requis."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if User.objects.filter(username=username).exists():
        return Response(
            {"erreur": "Ce nom d'utilisateur est déjà pris."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if User.objects.filter(email=email).exists():
        return Response(
            {"erreur": "Cet e-mail est déjà utilisé."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = User.objects.create_user(username=username, email=email, password=password)
    return Response(
        {"message": "Compte créé avec succès.", "id": user.id, "username": user.username},
        status=status.HTTP_201_CREATED,
    )

@api_view(["GET", "PATCH"])
@permission_classes([permissions.IsAuthenticated])
def moi(request):
    user = request.user
    if request.method == "PATCH":
        champs_modifiables = {"username", "first_name", "last_name"}
        champs_interdits = set(request.data.keys()) - champs_modifiables
        if champs_interdits:
            return Response(
                {"detail": "Seuls le nom d'utilisateur, le prénom et le nom peuvent être modifiés."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ProfilUtilisateurSerializer(user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

    return Response({
        "id": user.id,
        "username": user.username,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "email": user.email,
        "est_superuser": user.is_superuser,
    })

class CameraViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CameraSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Camera.objects.all()

class VideoViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = VideoSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Video.objects.all().order_by("-cree_le")

class PassageViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PassageSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Passage.objects.all()

@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def medias_disponibles(request):
    """Retourne l'état réel des vidéos (source et annotée) sans aucune vidéo simulée."""
    return Response(medias_disponibles_info())

@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def stream_media(request, variante):
    """Diffuse une variante vidéo générée à partir des médias réels."""
    variantes = {
        "source": NOM_SOURCE,
        "annotee": NOM_ANNOTEE,
    }
    nom_fichier = variantes.get(variante)
    if nom_fichier is None:
        return Response({"detail": "Variante vidéo non autorisée."}, status=status.HTTP_404_NOT_FOUND)
    chemin = resoudre_media(nom_fichier)
    return reponse_media(chemin, request)

@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def passages_video(request, video_id):
    video = get_object_or_404(
        Video.objects.filter(
            Q(camera__proprietaire=request.user) | Q(camera__proprietaire__isnull=True)
        ),
        pk=video_id,
    )
    passages = video.passages.order_by("temps_s").values("temps_s", "type", "sens")
    return Response(list(passages))


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def graphique_embouteillage(request, video_id):
    video = get_object_or_404(
        Video.objects.filter(
            Q(camera__proprietaire=request.user) | Q(camera__proprietaire__isnull=True)
        ),
        pk=video_id,
    )
    try:
        temps_courant = float(request.query_params.get("temps_s", "0"))
    except (TypeError, ValueError):
        return Response(
            {"detail": "Le paramètre temps_s doit être un nombre positif."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if not math.isfinite(temps_courant) or temps_courant < 0:
        return Response(
            {"detail": "Le paramètre temps_s doit être un nombre positif."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    debut_fenetre = max(0, temps_courant - 60)
    echantillons = list(
        EchantillonTrafic.objects.filter(
            video=video,
            temps_s__gte=debut_fenetre,
            temps_s__lte=temps_courant,
        ).values(
            "temps_s",
            "vehicules_visibles",
            "vitesse_moyenne_kmh",
            "densite_vehicules_km",
            "duree_ralenti_s",
        )
    )
    dernier = echantillons[-1] if echantillons else None
    calibration_configuree = (
        video.camera.distance_zone_m is not None
        and video.camera.distance_zone_m > 0
        and video.camera.zone_y1 != video.camera.zone_y2
    )
    vitesses = [
        echantillon["vitesse_moyenne_kmh"]
        for echantillon in echantillons
        if echantillon["vitesse_moyenne_kmh"] is not None
    ]

    return Response({
        "calibration_configuree": calibration_configuree,
        "seuil_ralenti_kmh": 10,
        "echantillons": echantillons,
        "vitesse_moyenne_kmh": sum(vitesses) / len(vitesses) if vitesses else None,
        "densite_vehicules_km": (
            dernier["densite_vehicules_km"] if dernier else None
        ),
        "duree_ralenti_s": dernier["duree_ralenti_s"] if dernier else None,
    })

@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def media_video(request, nom):
    if nom not in {NOM_SOURCE, NOM_ANNOTEE}:
        return Response({"detail": "Fichier vidéo non autorisé."}, status=status.HTTP_404_NOT_FOUND)
    chemin = resoudre_media(nom)
    return reponse_media(chemin, request)

@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def statistiques_globales(request):
    """
    Statistiques calculées exclusivement à partir des détections réelles YOLO.
    Si la vidéo originale est absente, tous les compteurs sont rigoureusement à zéro.
    """
    dossier_data = Path(settings.MEDIA_ROOT).resolve()
    video_source_existe = (dossier_data / NOM_SOURCE).is_file()

    # Si la vidéo source est absente, zéro comptage
    if not video_source_existe:
        return Response({
            "video_source_presente": False,
            "message": "Veuillez ajouter la vidéo originale dans backend/DATA/video.mp4",
            "total": 0,
            "aujourd_hui": 0,
            "par_type": [],
            "par_sens": [],
            "par_jour": [],
            "total_detectes": 0,
            "aujourd_hui_detectes": 0,
            "par_type_detectes": [],
            "analyse_terminee": False,
            "analyse_en_cours": False,
            "resultats_disponibles": False,
        })

    try:
        jours = int(request.query_params.get("jours", 7))
    except (TypeError, ValueError):
        jours = 7
    jours = max(1, min(jours, 365))

    camera_id = request.query_params.get("camera")
    date_limite = timezone.now() - timezone.timedelta(days=jours)
    aujourd_hui = timezone.now().date()

    qs_passages = Passage.objects.filter(video__date_debut__gte=date_limite)
    if camera_id:
        qs_passages = qs_passages.filter(video__camera_id=camera_id)

    total_passages = qs_passages.count()
    aujourd_hui_passages = qs_passages.filter(video__date_debut__date=aujourd_hui).count()

    par_type = list(
        qs_passages.values("type").annotate(nombre=Count("id")).order_by("type")
    )
    par_sens = list(
        qs_passages.values("sens").annotate(nombre=Count("id")).order_by("sens")
    )

    # Détections réelles issues du modèle YOLO
    qs_videos = Video.objects.filter(date_debut__gte=date_limite)
    if camera_id:
        qs_videos = qs_videos.filter(camera_id=camera_id)

    videos_terminees = qs_videos.filter(statut=Video.Statut.TERMINEE)
    videos_en_cours = qs_videos.filter(statut=Video.Statut.EN_COURS)
    total_detectes = sum(v.nb_vehicules_detectes or 0 for v in videos_terminees)
    repartition_detectes = {nom: 0 for nom in CLASSES_VEHICULES.values()}
    for v in videos_terminees:
        for t, n in (v.detections_par_type or {}).items():
            repartition_detectes[t] = repartition_detectes.get(t, 0) + (n or 0)

    videos_aujourd_hui = videos_terminees.filter(date_debut__date=aujourd_hui)
    aujourd_hui_detectes = sum(v.nb_vehicules_detectes or 0 for v in videos_aujourd_hui)

    # Répartition journalière réelle
    par_jour = []
    date_courante = date_limite.date()
    while date_courante <= aujourd_hui:
        date_str = date_courante.isoformat()
        passages_jour = qs_passages.filter(video__date_debut__date=date_courante)
        tot_j = passages_jour.count()
        par_jour.append({
            "date": date_str,
            "total": tot_j,
            "voiture": passages_jour.filter(type="voiture").count(),
            "moto": passages_jour.filter(type="moto").count(),
            "bus": passages_jour.filter(type="bus").count(),
            "camion": passages_jour.filter(type="camion").count(),
        })
        date_courante += timezone.timedelta(days=1)

    return Response({
        "video_source_presente": True,
        "total": total_passages,
        "aujourd_hui": aujourd_hui_passages,
        "par_type": par_type,
        "par_sens": par_sens,
        "par_jour": par_jour,
        "total_detectes": total_detectes,
        "aujourd_hui_detectes": aujourd_hui_detectes,
        "par_type_detectes": [
            {"type": t, "nombre": n} for t, n in sorted(repartition_detectes.items())
        ],
        "analyse_terminee": videos_terminees.exists(),
        "analyse_en_cours": videos_en_cours.exists(),
        "resultats_disponibles": videos_terminees.exists(),
    })


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def relancer_analyse(request):
    """Lance (ou relance) l'analyse YOLO de la vidéo source backend/DATA/video.mp4."""
    from .services import traiter_video

    camera = Camera.objects.first()
    if camera is None:
        camera = Camera.objects.create(nom="Caméra principale", proprietaire=request.user)

    video = Video.objects.filter(fichier="video.mp4").order_by("-cree_le").first()
    if video is None:
        video = Video.objects.create(camera=camera, fichier="video.mp4")

    video.statut = Video.Statut.EN_COURS
    video.message_erreur = ""
    video.save(update_fields=["statut", "message_erreur"])
    threading.Thread(target=traiter_video, args=(video.id,), daemon=True).start()
    return Response(
        {"ok": True, "video_id": video.id, "message": "Analyse lancée"},
        status=status.HTTP_202_ACCEPTED,
    )
