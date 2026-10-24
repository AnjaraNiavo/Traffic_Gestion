"""Service media : diffusion video compatible navigateur.

Les videos ecrites par OpenCV utilisent le codec ``mp4v`` que les navigateurs
ne savent pas lire. Ce module fournit :

- une resolution securisee des chemins (aucune traversee de repertoire) ;
- la signature des URLs de diffusion, car une balise ``<video>`` n'envoie pas
  l'en-tete ``Authorization`` du header JWT ;
- le transcodage H.264 (``libx264`` / ``yuv420p`` / ``+faststart``) avec un
  cache disque invalide quand la source change ;
- une reponse HTTP gerant les requetes ``Range`` (206 / 416), indisponible
  dans ``FileResponse`` de Django.
"""

from __future__ import annotations

import hashlib
import shutil
import struct
import subprocess
from pathlib import Path

from django.conf import settings
from django.http import Http404, HttpResponse, StreamingHttpResponse
from django.urls import reverse

# ---------------------------------------------------------------------------
# Constantes
# ---------------------------------------------------------------------------

DOSSIER_CACHE = ".cache_media"
NOM_SOURCE = "video.mp4"
NOM_ANNOTEE = "output.mp4"

#: Codecs video acceptes tels quels par les navigateurs (boites MP4).
#: OpenCV designe le H.264 par "h264" (et "mp4v" par "FMP4", qu'il ne sait pas
#: nommer), les boites MP4 elles-memes utilisent "avc1"/"avc3".
CODECS_NAVIGATEUR = ("avc1", "avc3", "h264", "hvc1", "hev1", "vp09", "av01")

#: Taille des blocs de lecture pour le streaming.
TAILLE_BLOC = 256 * 1024


# ---------------------------------------------------------------------------
# Chemins
# ---------------------------------------------------------------------------


def racine_media() -> Path:
    """Racine des fichiers medias du projet."""
    return Path(settings.MEDIA_ROOT).resolve()


def resoudre_media(*parties: str) -> Path:
    """Resout un chemin relatif sous ``MEDIA_ROOT``.

    Lève ``Http404`` si le chemin sort de la racine des medias ou n'existe
    pas : aucune requete ne doit pouvoir lire un fichier hors du dossier
    autorise.
    """
    racine = racine_media()
    candidat = racine.joinpath(*parties)
    try:
        resolu = candidat.resolve()
    except OSError:
        raise Http404("Fichier media introuvable.")

    if racine != resolu and racine not in resolu.parents:
        raise Http404("Chemin media invalide.")

    if not resolu.is_file():
        raise Http404("Fichier media introuvable.")

    return resolu


def chemin_relatif_media(chemin: Path) -> str:
    """Chemin relatif d'un fichier par rapport a ``MEDIA_ROOT``."""
    return str(Path(chemin).resolve().relative_to(racine_media())).replace("\\", "/")


def dossier_cache() -> Path:
    """Dossier de cache des transcodages."""
    dossier = racine_media() / DOSSIER_CACHE
    dossier.mkdir(parents=True, exist_ok=True)
    return dossier



# ---------------------------------------------------------------------------
# Variantes de media
# ---------------------------------------------------------------------------

#: Variantes diffusables : cle -> (nom de fichier sous MEDIA_ROOT, transcodage requis).
VARIANTES = {
    "source": (NOM_SOURCE, False),
    "annotee": (NOM_ANNOTEE, True),
}


# ---------------------------------------------------------------------------
# Metadonnees
# ---------------------------------------------------------------------------


def prober_video(chemin: Path) -> dict:
    """Retourne les metadonnees d'une video (fps, duree, dimensions).

    Renvoie un dictionnaire vide si la video ne peut pas etre lue.
    """
    import cv2

    capture = cv2.VideoCapture(str(chemin))
    try:
        if not capture.isOpened():
            return {}

        fps = float(capture.get(cv2.CAP_PROP_FPS) or 0.0)
        nb_images = int(capture.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        largeur = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
        hauteur = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
    finally:
        capture.release()

    if fps <= 0:
        return {}

    return {
        "fps": round(fps, 3),
        "nb_images": nb_images,
        "duree_s": round(nb_images / fps, 3) if nb_images > 0 else 0.0,
        "largeur": largeur,
        "hauteur": hauteur,
    }


def pas_de_echantillonnage(fps_source: float, fps_annotee: float) -> int:
    """Nombre d'images source sautees entre deux images de la video annotee.

    La video annotee est ecrite a ``fps_source / UNE_IMAGE_SUR`` : une image
    annotee correspond donc a ``UNE_IMAGE_SUR`` images source. La valeur est
    deduite des fps reels pour rester correcte si le pas change.
    """
    if fps_source <= 0 or fps_annotee <= 0:
        return 1
    pas = int(round(fps_source / fps_annotee))
    return max(1, pas)


# ---------------------------------------------------------------------------
# Signature des URLs
# ---------------------------------------------------------------------------

SALT_SIGNATURE = "trafic.medias.v1"

#: Duree de validite d'une URL signee, en secondes (6 heures).
DUREE_SIGNATURE_S = 6 * 60 * 60


def signer_media(variante: str) -> str:
    """Signe une variante de media (``source`` ou ``annotee``).

    La signature est horodatee : elle expire automatiquement, ce qui evite de
    distribuer des URLs permanentes.
    """
    from django.core import signing

    if variante not in VARIANTES:
        raise ValueError(f"Variante inconnue : {variante}")

    return signing.dumps({"variante": variante}, salt=SALT_SIGNATURE, compress=True)


def verifier_media(token: str, max_age: int | None = None) -> str:
    """Verifie un token et retourne la variante demandee.

    Lève ``Http404`` si le token est absent, altere ou expire.
    """
    from django.core import signing
    from django.core.signing import BadSignature, SignatureExpired

    if not token:
        raise Http404("Signature media absente.")

    if max_age is None:
        max_age = DUREE_SIGNATURE_S

    try:
        donnees = signing.loads(token, salt=SALT_SIGNATURE, max_age=max_age)
    except SignatureExpired:
        raise Http404("Signature media expiree.")
    except BadSignature:
        raise Http404("Signature media invalide.")

    variante = donnees.get("variante")
    if variante not in VARIANTES:
        raise Http404("Variante media inconnue.")

    return variante


def url_media(variante: str, request=None) -> str:
    """URL absolue (ou relative) de diffusion d'une variante signee."""
    token = signer_media(variante)
    url = f"{reverse('medias_stream', kwargs={'variante': variante})}?token={token}"

    if request is not None:
        return request.build_absolute_uri(url)
    return url


# ---------------------------------------------------------------------------
# Codec / transcodage
# ---------------------------------------------------------------------------


def chemin_ffmpeg() -> str | None:
    """Chemin de l'executable ffmpeg.

    Priorite au binaire systeme, sinon au binaire fourni par ``imageio-ffmpeg``
    (deja installe via ultralytics).
    """
    systeme = shutil.which("ffmpeg")
    if systeme:
        return systeme

    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:  # pragma: no cover - depend de l'environnement
        return None


def _boite_suivante(fichier):
    """Lit l'en-tete d'une boite MP4.

    Retourne ``(type, debut_donnees, fin)`` ou ``None`` en fin de fichier.
    ``fin`` vaut ``None`` pour une boite s'etendant jusqu'a la fin du fichier.
    """
    entete = fichier.read(8)
    if len(entete) < 8:
        return None

    taille = struct.unpack(">I", entete[:4])[0]
    type_boite = entete[4:8]

    if taille == 1:
        octets = fichier.read(8)
        if len(octets) < 8:
            return None
        taille = struct.unpack(">Q", octets)[0]
        debut = fichier.tell()
        fin = debut + taille - 16
    elif taille == 0:
        debut = fichier.tell()
        fin = None
    else:
        debut = fichier.tell()
        fin = debut + taille - 8

    return type_boite, debut, fin


def _handler_mdia(fichier, debut, fin) -> str:
    """Type de gestionnaire d'une boite ``mdia`` (``vide``, ``soun``...)."""
    fichier.seek(debut)
    while True:
        if fin is not None and fichier.tell() >= fin:
            return ""
        boite = _boite_suivante(fichier)
        if boite is None:
            return ""
        type_boite, debut_suivant, fin_suivant = boite
        if type_boite == b"hdlr":
            fichier.seek(debut_suivant + 8)
            contenu = fichier.read(4)
            if len(contenu) == 4:
                return contenu.decode("latin-1")
        if fin_suivant is None:
            return ""
        fichier.seek(fin_suivant)


def _fourcc_stsd(fichier, debut, fin) -> str:
    """Fourcc de la premiere entree de la boite ``stsd``."""
    fichier.seek(debut + 8)  # version + drapeaux + nombre d'entrees
    entree = fichier.read(8)
    if len(entree) < 8:
        return ""
    return entree[4:8].decode("latin-1").strip()


def _fourcc_video(fichier, debut, fin) -> str:
    """Fourcc du flux video d'une boite ``trak``."""
    resultats = []
    fichier.seek(debut)
    while True:
        if fin is not None and fichier.tell() >= fin:
            break
        boite = _boite_suivante(fichier)
        if boite is None:
            break
        type_boite, debut_suivant, fin_suivant = boite

        if type_boite == b"mdia":
            handler = _handler_mdia(fichier, debut_suivant, fin_suivant)
            fourcc = _fourcc_media(fichier, debut_suivant, fin_suivant)
            if fourcc:
                resultats.append((handler, fourcc))

        if fin_suivant is None:
            break
        fichier.seek(fin_suivant)

    for handler, fourcc in resultats:
        if handler == "vide":
            return fourcc
    return resultats[0][1] if resultats else ""


def _fourcc_media(fichier, debut, fin) -> str:
    """Fourcc de la premiere piste de la boite ``mdia``."""
    fichier.seek(debut)
    while True:
        if fin is not None and fichier.tell() >= fin:
            return ""
        boite = _boite_suivante(fichier)
        if boite is None:
            return ""
        type_boite, debut_suivant, fin_suivant = boite

        if type_boite == b"minf":
            fourcc = _fourcc_minf(fichier, debut_suivant, fin_suivant)
            if fourcc:
                return fourcc

        if fin_suivant is None:
            return ""
        fichier.seek(fin_suivant)


def _fourcc_minf(fichier, debut, fin) -> str:
    """Fourcc de la premiere entree de la boite ``stbl``."""
    fichier.seek(debut)
    while True:
        if fin is not None and fichier.tell() >= fin:
            return ""
        boite = _boite_suivante(fichier)
        if boite is None:
            return ""
        type_boite, debut_suivant, fin_suivant = boite

        if type_boite == b"stbl":
            return _fourcc_stbl(fichier, debut_suivant, fin_suivant)

        if fin_suivant is None:
            return ""
        fichier.seek(fin_suivant)


def _fourcc_stbl(fichier, debut, fin) -> str:
    """Fourcc de la premiere entree de la boite ``stsd``."""
    fichier.seek(debut)
    while True:
        if fin is not None and fichier.tell() >= fin:
            return ""
        boite = _boite_suivante(fichier)
        if boite is None:
            return ""
        type_boite, debut_suivant, fin_suivant = boite

        if type_boite == b"stsd":
            return _fourcc_stsd(fichier, debut_suivant, fin_suivant)

        if fin_suivant is None:
            return ""
        fichier.seek(fin_suivant)


def codec_mp4(chemin: Path) -> str:
    """Fourcc reel du flux video d'un fichier MP4.

    La lecture se fait directement dans les boites MP4 (``stsd``) : c'est la
    seule source de verite, OpenCV renvoyant des noms ambigus (``FMP4`` pour
    ``mp4v``).
    """
    with chemin.open("rb") as fichier:
        while True:
            boite = _boite_suivante(fichier)
            if boite is None:
                return ""
            type_boite, debut, fin = boite

            if type_boite == b"moov":
                return _fourcc_moov(fichier, debut, fin)

            if fin is None:
                return ""
            fichier.seek(fin)


def _fourcc_moov(fichier, debut, fin) -> str:
    """Fourcc du flux video de la boite ``moov``."""
    fichier.seek(debut)
    while True:
        if fin is not None and fichier.tell() >= fin:
            return ""
        boite = _boite_suivante(fichier)
        if boite is None:
            return ""
        type_boite, debut_suivant, fin_suivant = boite

        if type_boite == b"trak":
            fourcc = _fourcc_video(fichier, debut_suivant, fin_suivant)
            if fourcc:
                return fourcc

        if fin_suivant is None:
            return ""
        fichier.seek(fin_suivant)


def codec_navigateur(chemin: Path) -> bool:
    """Indique si le codec du fichier est lisible directement par un navigateur."""
    return codec_mp4(chemin).lower() in CODECS_NAVIGATEUR


def empreinte(chemin: Path) -> str:
    """Empreinte du fichier (taille + date de modification + nom)."""
    stat = chemin.stat()
    base = f"{chemin.name}:{stat.st_size}:{int(stat.st_mtime)}"
    return hashlib.sha1(base.encode("utf-8")).hexdigest()[:16]


def chemin_cache(chemin_source: Path, extension: str = ".mp4") -> Path:
    """Chemin du fichier de cache correspondant a une source."""
    return dossier_cache() / f"{chemin_source.stem}-{empreinte(chemin_source)}{extension}"


def transcoder(source: Path, destination: Path) -> bool:
    """Transcode une video en H.264 compatible navigateur.

    Utilise ``libx264``, le profil ``yuv420p`` et l'option ``+faststart`` (les
    donnees ``moov`` sont placees au debut, ce qui permet la lecture en
    streaming). Retourne ``True`` si le transcodage a reussi.
    """
    ffmpeg = chemin_ffmpeg()
    if ffmpeg is None:
        return False

    destination.parent.mkdir(parents=True, exist_ok=True)
    temporaire = destination.with_suffix(destination.suffix + ".part")

    commande = [
        ffmpeg,
        "-hide_banner",
        "-loglevel", "error",
        "-y",
        "-i", str(source),
        "-an",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "23",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        # Le fichier temporaire se termine par ".part" : le format doit etre
        # impose, sinon ffmpeg refuse de choisir un muxer.
        "-f", "mp4",
        str(temporaire),
    ]

    try:
        resultat = subprocess.run(
            commande,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            check=False,
        )
    except OSError:
        return False

    if resultat.returncode != 0 or not temporaire.exists() or temporaire.stat().st_size == 0:
        temporaire.unlink(missing_ok=True)
        return False

    temporaire.replace(destination)
    return True


def fichier_diffusable(variante: str) -> Path:
    """Retourne le fichier a diffuser pour une variante.

    La video source est deja en H.264 : elle est servie telle quelle. La video
    annotee (codec ``mp4v``) est transcodee une fois puis servie depuis le
    cache, tant que la source n'a pas change.
    """
    nom, transcodage_requis = VARIANTES[variante]
    source = resoudre_media(nom)

    if not transcodage_requis:
        return source

    if codec_navigateur(source):
        return source

    cache = chemin_cache(source)
    if cache.exists() and cache.stat().st_size > 0:
        return cache

    if not transcoder(source, cache):
        raise Http404("Transcodage de la video impossible.")

    return cache


# ---------------------------------------------------------------------------
# Streaming compatible navigateur
# ---------------------------------------------------------------------------


def _analyser_range(en_tete: str, taille: int):
    """Analyse l'en-tete ``Range``.

    Retourne ``(debut, fin)`` inclusifs, ou ``None`` si l'en-tete est absent
    ou non exploitable, ou ``"invalide"`` si la plage demandee est hors
    limites (HTTP 416).
    """
    en_tete = (en_tete or "").strip()
    if not en_tete.lower().startswith("bytes="):
        return None

    spec = en_tete[6:].split(",")[0].strip()
    if "-" not in spec:
        return "invalide"

    cote_gauche, _, cote_droite = spec.partition("-")
    cote_gauche = cote_gauche.strip()
    cote_droite = cote_droite.strip()

    try:
        if not cote_gauche:
            # Plage suffixee : les N derniers octets.
            longueur = int(cote_droite)
            if longueur <= 0:
                return "invalide"
            debut = max(0, taille - longueur)
            fin = taille - 1
        else:
            debut = int(cote_gauche)
            fin = int(cote_droite) if cote_droite else taille - 1
    except ValueError:
        return "invalide"

    if debut < 0 or debut >= taille:
        return "invalide"

    fin = min(fin, taille - 1)
    if fin < debut:
        return "invalide"

    return debut, fin


def _iterer_fichier(chemin: Path, debut: int, fin: int):
    """Lit le fichier par blocs entre ``debut`` et ``fin`` (inclus)."""
    reste = fin - debut + 1
    with chemin.open("rb") as fichier:
        fichier.seek(debut)
        while reste > 0:
            bloc = fichier.read(min(TAILLE_BLOC, reste))
            if not bloc:
                break
            reste -= len(bloc)
            yield bloc


def reponse_media(chemin: Path, request) -> HttpResponse:
    """Reponse HTTP pour la lecture d'une video, requetes ``Range`` incluses.

    Django 5.2 ne gere pas les requetes ``Range`` avec ``FileResponse`` : la
    reponse est donc construite manuellement (206 pour une plage partielle,
    416 pour une plage hors limites).
    """
    taille = chemin.stat().st_size
    plage = _analyser_range(request.headers.get("Range"), taille)

    if plage == "invalide":
        reponse = HttpResponse(status=416)
        reponse["Content-Range"] = f"bytes */{taille}"
        return reponse

    if plage is None:
        debut, fin = 0, taille - 1
        statut = 200
    else:
        debut, fin = plage
        statut = 206

    reponse = StreamingHttpResponse(
        _iterer_fichier(chemin, debut, fin),
        status=statut,
        content_type="video/mp4",
    )
    reponse["Content-Length"] = str(fin - debut + 1)
    reponse["Accept-Ranges"] = "bytes"
    reponse["Cache-Control"] = "private, max-age=3600"
    if statut == 206:
        reponse["Content-Range"] = f"bytes {debut}-{fin}/{taille}"

    return reponse
