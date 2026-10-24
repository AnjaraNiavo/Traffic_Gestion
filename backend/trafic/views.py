from collections import Counter

from django.contrib.auth.models import User
from django.db.models import Count, F, FloatField, Q
from django.db.models.functions import Floor, TruncDate
from django.http import Http404
from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .medias import (
    chemin_relatif_media,
    fichier_diffusable,
    pas_de_echantillonnage,
    prober_video,
    reponse_media,
    url_media,
    verifier_media,
)
from .models import Camera, Video, Passage
from .serializers import CameraSerializer, VideoSerializer, PassageSerializer

# Alias pour les vues JWT (noms en français dans les URLs)
ConnexionView = TokenObtainPairView
RafraichirView = TokenRefreshView


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def inscription(request):
    username = request.data.get("username")
    email = request.data.get("email")
    password = request.data.get("password")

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


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def moi(request):
    user = request.user
    return Response({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "est_superuser": user.is_superuser,
    })

TAILLE_INTERVALLE_S = 30


def _filtrer_par_utilisateur(queryset, request, modele_nom):
    """Filtre un queryset selon l'utilisateur connecté (propriétaire des caméras)."""
    if not request.user or not request.user.is_authenticated:
        return queryset.none()
    if request.user.is_superuser:
        return queryset
    if modele_nom == "camera":
        return queryset.filter(Q(proprietaire=request.user) | Q(proprietaire__isnull=True))
    if modele_nom == "video":
        return queryset.filter(
            Q(camera__proprietaire=request.user) | Q(camera__proprietaire__isnull=True)
        )
    if modele_nom == "passage":
        return queryset.filter(
            Q(video__camera__proprietaire=request.user) | Q(video__camera__proprietaire__isnull=True)
        )
    return queryset


class CameraViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CameraSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return _filtrer_par_utilisateur(Camera.objects.all(), self.request, "camera")


class VideoViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = VideoSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return _filtrer_par_utilisateur(Video.objects.all().order_by("-cree_le"), self.request, "video")


class PassageViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PassageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return _filtrer_par_utilisateur(Passage.objects.all(), self.request, "passage")


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def medias_disponibles(request):
    """Liste des variantes de video diffusables, avec leurs URLs signees.

    Une balise ``<video>`` ne peut pas envoyer l'en-tete ``Authorization`` du
    JWT : l'URL returned est signee et temporaire (6 heures).
    """
    variantes = []

    for variante in ("source", "annotee"):
        try:
            chemin = fichier_diffusable(variante)
        except Http404:
            continue

        metadonnees = prober_video(chemin)

        variantes.append({
            "variante": variante,
            "url": url_media(variante),
            "fichier": chemin_relatif_media(chemin),
            "taille_octets": chemin.stat().st_size,
            "fps": metadonnees.get("fps"),
            "duree_s": metadonnees.get("duree_s"),
            "nb_images": metadonnees.get("nb_images"),
            "largeur": metadonnees.get("largeur"),
            "hauteur": metadonnees.get("hauteur"),
        })

    # La video annotee est echantillonnee : une image annotee vaut UNE_IMAGE_SUR
    # images source. Les instants restent identiques (la video annotee est ecrite
    # a fps_source / UNE_IMAGE_SUR), ce qui permet de synchroniser les deux.
    infos = {v["variante"]: v for v in variantes}
    if "source" in infos and "annotee" in infos:
        pas = pas_de_echantillonnage(
            infos["source"]["fps"] or 0, infos["annotee"]["fps"] or 0
        )
    else:
        pas = 1

    return Response({"variantes": variantes, "pas_echantillonnage": pas})


def _resume_detections(videos):
    """Additionne la synthese des detections (modele YOLO) de plusieurs videos.

    Chaque video contient le nombre de vehicules distincts detectes et leur
    repartition par type (champs ``nb_vehicules_detectes`` /
    ``detections_par_type``). Ces valeurs sont distinctes du nombre de
    passages, qui ne compte que les vehicules ayant franchi la ligne.
    """
    total = 0
    par_type = Counter()

    for video in videos:
        total += video.nb_vehicules_detectes or 0
        for type_vehicule, nombre in (video.detections_par_type or {}).items():
            par_type[type_vehicule] += nombre or 0

    return total, par_type


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def stream_media(request, variante):
    """Diffuse une video (source ou annotee) en gerant les requetes ``Range``.

    L'acces est protege par la signature de l'URL (et non par le JWT, absent
    des requetes ``<video>``).
    """
    try:
        variante_signee = verifier_media(request.GET.get("token", ""))
    except Http404:
        raise Http404("Signature media invalide ou expiree.")

    if variante_signee != variante:
        raise Http404("Variante media inconnue.")

    try:
        chemin = fichier_diffusable(variante)
    except Http404:
        raise Http404("Fichier media introuvable.")

    return reponse_media(chemin, request)


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def statistiques_video(request, video_id):
    video = Video.objects.filter(pk = video_id).first()

    if video is None:
        return Response ({"erreur":"Vidéo introuvable"}, status= 404)

    passages = Passage.objects.filter(video = video)
    totaux = list (
        passages.values("sens","type").annotate(nombre = Count("id")).order_by("sens","type")
    )

    par_intervalle = (
        passages
        .annotate(intervalle = Floor(F("temps_s")/float(TAILLE_INTERVALLE_S), output_field=FloatField()))
        .values("intervalle","sens")
        .annotate(nombre = Count("id"))
        .order_by("intervalle","sens")
    )

    serie_temporelle = [
        {
            "debut_s": row["intervalle"] * TAILLE_INTERVALLE_S,
            "sens": row["sens"],
            "nombre": row["nombre"]
        }

        for row in par_intervalle
    ]

    return Response({
        "video_id": video_id,
        "statut":video.statut,
        "total_passages": passages.count(),
        "nb_vehicules_detectes": video.nb_vehicules_detectes,
        "detections_par_type": video.detections_par_type or {},
        "totaux_par_sens_et_type":totaux,
        "serie_temporelle": serie_temporelle,
        "taille_intervalle": TAILLE_INTERVALLE_S
    })


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def statistiques_globales(request):
    """
    Statistiques globales sur une période.
    Query params : jours (int, défaut 7), camera (id optionnel)
    """
    try:
        jours = int(request.query_params.get("jours", 7))
    except (TypeError, ValueError):
        jours = 7
    # Borne la periode pour eviter une boucle de generation sans fin.
    jours = max(1, min(jours, 365))
    camera_id = request.query_params.get("camera")

    date_limite = timezone.now() - timezone.timedelta(days=jours)

    qs_passages = Passage.objects.filter(video__date_debut__gte=date_limite)
    qs_passages = _filtrer_par_utilisateur(qs_passages, request, "passage")

    if camera_id:
        qs_passages = qs_passages.filter(video__camera_id=camera_id)

    total = qs_passages.count()
    aujourd_hui = timezone.now().date()
    aujourd_hui_count = qs_passages.filter(video__date_debut__date=aujourd_hui).count()

    par_type = list(
        qs_passages.values("type").annotate(nombre=Count("id")).order_by("type")
    )

    par_sens = list(
        qs_passages.values("sens").annotate(nombre=Count("id")).order_by("sens")
    )

    # Synthese des detections YOLO : nombre de vehicules distincts detectes,
    # independamment du franchissement de la ligne de comptage.
    qs_videos = Video.objects.filter(date_debut__gte=date_limite)
    qs_videos = _filtrer_par_utilisateur(qs_videos, request, "video")

    if camera_id:
        qs_videos = qs_videos.filter(camera_id=camera_id)

    total_detectes, par_type_detectes = _resume_detections(qs_videos)

    aujourd_hui_detectes, _ = _resume_detections(
        qs_videos.filter(date_debut__date=aujourd_hui)
    )

    # Par jour avec tous les jours de la période (même à 0)
    par_jour_db = list(
        qs_passages.annotate(jour=TruncDate("video__date_debut"))
        .values("jour")
        .annotate(total=Count("id"))
        .order_by("jour")
    )

    types_choices = ["voiture", "moto", "bus", "camion"]
    par_jour_map = {}
    for row in par_jour_db:
        jour_str = row["jour"].isoformat()
        par_jour_map[jour_str] = {
            "date": jour_str,
            "total": row["total"],
            "voiture": 0,
            "moto": 0,
            "bus": 0,
            "camion": 0,
        }

    # Détail par type par jour (une requête, pas de boucle Python sur chaque passage)
    par_jour_type_db = list(
        qs_passages.annotate(jour=TruncDate("video__date_debut"))
        .values("jour", "type")
        .annotate(nombre=Count("id"))
    )
    for row in par_jour_type_db:
        jour_str = row["jour"].isoformat()
        if jour_str in par_jour_map:
            par_jour_map[jour_str][row["type"]] = row["nombre"]

    # Générer tous les jours de la période
    par_jour = []
    date_courante = date_limite.date()
    while date_courante <= aujourd_hui:
        jour_str = date_courante.isoformat()
        if jour_str in par_jour_map:
            par_jour.append(par_jour_map[jour_str])
        else:
            par_jour.append({
                "date": jour_str,
                "total": 0,
                "voiture": 0,
                "moto": 0,
                "bus": 0,
                "camion": 0,
            })
        date_courante += timezone.timedelta(days=1)

    return Response({
        "total": total,
        "aujourd_hui": aujourd_hui_count,
        "par_type": par_type,
        "par_jour": par_jour,
        # Totaux issus du modele de detection (vehicules distincts vus par YOLO)
        "total_detectes": total_detectes,
        "aujourd_hui_detectes": aujourd_hui_detectes,
        "par_type_detectes": [
            {"type": type_vehicule, "nombre": nombre}
            for type_vehicule, nombre in sorted(par_type_detectes.items())
        ],
    })
