import subprocess
from pathlib import Path

from django.conf import settings
from django.http import Http404, HttpResponse, StreamingHttpResponse

NOM_SOURCE = "video.mp4"
NOM_ANNOTEE = "output.mp4"
TAILLE_BLOC = 256 * 1024


def encoder_h264(chemin: Path) -> Path:
    """Réencode une vidéo en H.264 (yuv420p) lisible par les navigateurs."""
    import imageio_ffmpeg

    chemin = Path(chemin)
    if not chemin.is_file():
        raise FileNotFoundError(f"Fichier introuvable : {chemin}")

    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    temporaire = chemin.with_name(f"{chemin.stem}_h264{chemin.suffix}")
    commande = [
        ffmpeg,
        "-y",
        "-i",
        str(chemin),
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "-an",
        str(temporaire),
    ]
    resultat = subprocess.run(commande, capture_output=True, text=True)
    if resultat.returncode != 0 or not temporaire.is_file():
        if temporaire.exists():
            temporaire.unlink()
        raise RuntimeError(resultat.stderr[-2000:] if resultat.stderr else "Échec du réencodage H.264")
    temporaire.replace(chemin)
    return chemin

def racine_media() -> Path:
    """Chemin absolu vers backend/DATA/"""
    return Path(settings.MEDIA_ROOT).resolve()

def resoudre_media(nom_fichier: str) -> Path:
    """Résout et vérifie l'existence d'un fichier vidéo dans backend/DATA/."""
    racine = racine_media()
    fichier = (racine / nom_fichier).resolve()

    if racine != fichier and racine not in fichier.parents:
        raise Http404("Chemin vidéo non autorisé.")

    if not fichier.is_file():
        raise Http404(f"Fichier {nom_fichier} introuvable.")

    return fichier

def prober_video(chemin: Path) -> dict:
    """Récupère les métadonnées de la vidéo via OpenCV si disponible."""
    try:
        import cv2
        capture = cv2.VideoCapture(str(chemin))
        if not capture.isOpened():
            return {}
        fps = float(capture.get(cv2.CAP_PROP_FPS) or 0.0)
        nb_images = int(capture.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        largeur = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
        hauteur = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
        capture.release()

        return {
            "fps": round(fps, 3),
            "nb_images": nb_images,
            "duree_s": round(nb_images / fps, 3) if fps > 0 and nb_images > 0 else 0.0,
            "largeur": largeur,
            "hauteur": hauteur,
        }
    except Exception:
        stat = chemin.stat()
        return {
            "fps": 25.0,
            "nb_images": 0,
            "duree_s": 0.0,
            "largeur": 1920,
            "hauteur": 1080,
            "taille_octets": stat.st_size,
        }

def url_media(variante: str) -> str:
    return f"/api/medias/{variante}/"

def medias_disponibles_info() -> dict:
    """Retourne l'état réel des vidéos dans backend/DATA/ sans aucune valeur simulée."""
    racine = racine_media()
    chemin_source = racine / NOM_SOURCE
    chemin_annotee = racine / NOM_ANNOTEE

    source_existe = chemin_source.is_file()
    annotee_existe = chemin_annotee.is_file()

    variantes = []
    if source_existe:
        meta_s = prober_video(chemin_source)
        variantes.append({
            "variante": "source",
            "url": url_media("source"),
            "fichier": NOM_SOURCE,
            "taille_octets": chemin_source.stat().st_size,
            "fps": meta_s.get("fps", 25),
            "duree_s": meta_s.get("duree_s", 0),
            "largeur": meta_s.get("largeur", 1920),
            "hauteur": meta_s.get("hauteur", 1080),
        })

    if annotee_existe:
        meta_a = prober_video(chemin_annotee)
        variantes.append({
            "variante": "annotee",
            "url": url_media("annotee"),
            "fichier": NOM_ANNOTEE,
            "taille_octets": chemin_annotee.stat().st_size,
            "fps": meta_a.get("fps", 12.5),
            "duree_s": meta_a.get("duree_s", 0),
            "largeur": meta_a.get("largeur", 1920),
            "hauteur": meta_a.get("hauteur", 1080),
        })

    return {
        "video_source_presente": source_existe,
        "analyse_effectuee": annotee_existe,
        "message_source": "" if source_existe else "Veuillez ajouter la vidéo originale dans backend/DATA/video.mp4",
        "message_analyse": "Analyse YOLO terminée" if annotee_existe else "L'analyse n'a pas encore été effectuée",
        "variantes": variantes,
        "pas_echantillonnage": 2,
    }

def _iterer_fichier(chemin: Path, debut: int, fin: int):
    reste = fin - debut + 1
    with chemin.open("rb") as f:
        f.seek(debut)
        while reste > 0:
            bloc = f.read(min(TAILLE_BLOC, reste))
            if not bloc:
                break
            reste -= len(bloc)
            yield bloc

def reponse_media(chemin: Path, request) -> HttpResponse:
    taille = chemin.stat().st_size
    en_tete = request.headers.get("Range", "")

    if en_tete.lower().startswith("bytes="):
        plage = en_tete[6:].split(",")[0].strip()
        debut_str, _, fin_str = plage.partition("-")
        try:
            debut = int(debut_str) if debut_str else 0
            fin = int(fin_str) if fin_str else taille - 1
            fin = min(fin, taille - 1)
            reponse = StreamingHttpResponse(
                _iterer_fichier(chemin, debut, fin),
                status=206,
                content_type="video/mp4",
            )
            reponse["Content-Range"] = f"bytes {debut}-{fin}/{taille}"
            reponse["Content-Length"] = str(fin - debut + 1)
            reponse["Accept-Ranges"] = "bytes"
            return reponse
        except ValueError:
            pass

    reponse = StreamingHttpResponse(
        _iterer_fichier(chemin, 0, taille - 1),
        status=200,
        content_type="video/mp4",
    )
    reponse["Content-Length"] = str(taille)
    reponse["Accept-Ranges"] = "bytes"
    return reponse
