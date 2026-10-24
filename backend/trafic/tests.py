import shutil
import tempfile
import types
from pathlib import Path

import cv2
from django.contrib.auth.models import User
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import Camera, Passage, Video


class AuthTests(TestCase):
    """Tests des endpoints d'authentification."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="testuser", email="test@test.com", password="Motdepasse123!"
        )

    def test_inscription_cree_utilisateur_et_refuse_doublon(self):
        reponse = self.client.post(
            "/api/auth/inscription/",
            {"username": "nouveau", "email": "nouveau@test.com", "password": "Motdepasse123!"},
            format="json",
        )
        self.assertEqual(reponse.status_code, 201)
        self.assertTrue(User.objects.filter(username="nouveau").exists())

        doublon = self.client.post(
            "/api/auth/inscription/",
            {"username": "nouveau", "email": "autre@test.com", "password": "Motdepasse123!"},
            format="json",
        )
        self.assertEqual(doublon.status_code, 400)
        self.assertIn("erreur", doublon.data)

    def test_inscription_exige_tous_les_champs(self):
        reponse = self.client.post(
            "/api/auth/inscription/", {"username": "incomplet"}, format="json"
        )
        self.assertEqual(reponse.status_code, 400)

    def test_connexion_retourne_les_tokens(self):
        reponse = self.client.post(
            "/api/auth/connexion/",
            {"username": "testuser", "password": "Motdepasse123!"},
            format="json",
        )
        self.assertEqual(reponse.status_code, 200)
        self.assertIn("access", reponse.data)
        self.assertIn("refresh", reponse.data)

    def test_connexion_avec_mauvais_mot_de_passe(self):
        reponse = self.client.post(
            "/api/auth/connexion/",
            {"username": "testuser", "password": "mauvais"},
            format="json",
        )
        self.assertEqual(reponse.status_code, 401)

    def test_moi_requiert_authentification(self):
        reponse = self.client.get("/api/auth/moi/")
        self.assertEqual(reponse.status_code, 401)

    def test_moi_retourne_l_utilisateur(self):
        self.client.force_authenticate(self.user)
        reponse = self.client.get("/api/auth/moi/")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(reponse.data["username"], "testuser")

    def test_rafraichir_produit_un_nouvel_access(self):
        connexion = self.client.post(
            "/api/auth/connexion/",
            {"username": "testuser", "password": "Motdepasse123!"},
            format="json",
        )
        refresh = connexion.data["refresh"]

        reponse = self.client.post(
            "/api/auth/rafraichir/", {"refresh": refresh}, format="json"
        )
        self.assertEqual(reponse.status_code, 200)
        self.assertIn("access", reponse.data)

    def test_rafraichir_avec_token_invalide(self):
        reponse = self.client.post(
            "/api/auth/rafraichir/", {"refresh": "token-invalide"}, format="json"
        )
        self.assertEqual(reponse.status_code, 401)

    def test_accueil_ne_renvoie_pas_404(self):
        reponse = self.client.get("/")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(reponse.data["statut"], "ok")
        self.assertEqual(reponse.data["api"], "/api/")

    def test_index_api_est_public(self):
        reponse = self.client.get("/api/")
        self.assertEqual(reponse.status_code, 200)


class StatistiquesTests(TestCase):
    """Tests des statistiques globales et de leur filtrage par utilisateur."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="statuser", email="stat@test.com", password="Motdepasse123!"
        )
        self.camera = Camera.objects.create(nom="Camera 1", proprietaire=self.user)
        self.video = Video.objects.create(
            camera=self.camera, fichier="videos/test.mp4", statut=Video.Statut.TERMINEE
        )
        Passage.objects.create(
            video=self.video, temps_s=1.0, id_vehicule=1,
            type=Passage.TypeVehicule.VOITURE, sens="aller",
        )
        Passage.objects.create(
            video=self.video, temps_s=2.0, id_vehicule=2,
            type=Passage.TypeVehicule.BUS, sens="retour",
        )

    def test_statistiques_requiert_authentification(self):
        self.assertEqual(self.client.get("/api/statistiques/").status_code, 401)

    def test_statistiques_retournent_le_total(self):
        self.client.force_authenticate(self.user)
        reponse = self.client.get("/api/statistiques/?jours=7")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(reponse.data["total"], 2)
        self.assertEqual(len(reponse.data["par_jour"]), 8)

    def test_par_jour_est_borne_a_la_periode_demandee(self):
        self.client.force_authenticate(self.user)
        reponse = self.client.get("/api/statistiques/?jours=30")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(len(reponse.data["par_jour"]), 31)

    def test_jours_invalide_replaque_sur_une_valeur_sure(self):
        self.client.force_authenticate(self.user)
        reponse = self.client.get("/api/statistiques/?jours=abc")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(len(reponse.data["par_jour"]), 8)

    def test_les_donnees_sont_filtrees_par_proprietaire(self):
        autre = User.objects.create_user(
            username="autre", email="autre@test.com", password="Motdepasse123!"
        )
        self.client.force_authenticate(autre)
        reponse = self.client.get("/api/statistiques/?jours=7")
        self.assertEqual(reponse.status_code, 200)


class StatistiquesDetectionsTests(TestCase):
    """Tests du total de vehicules distincts detectes par YOLO.

    Le nombre de passages ne compte que les vehicules ayant franchi la
    ligne de comptage : il est donc inferieur au nombre de vehicules
    detectes sur la video.
    """

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="detecteur", email="detect@test.com", password="Motdepasse123!"
        )
        self.camera = Camera.objects.create(nom="Camera 1", proprietaire=self.user)
        self.video = Video.objects.create(
            camera=self.camera,
            fichier="videos/test.mp4",
            statut=Video.Statut.TERMINEE,
            nb_vehicules_detectes=7,
            detections_par_type={"voiture": 5, "bus": 1, "moto": 1},
        )
        # Un seul vehicule franchit la ligne de comptage.
        Passage.objects.create(
            video=self.video, temps_s=1.0, id_vehicule=1,
            type=Passage.TypeVehicule.VOITURE, sens="aller",
        )

    def test_le_total_des_detections_est_different_du_total_de_passages(self):
        self.client.force_authenticate(self.user)
        reponse = self.client.get("/api/statistiques/?jours=7")
        self.assertEqual(reponse.status_code, 200)

        # Le total historique reste base sur les passages (comportement existant).
        self.assertEqual(reponse.data["total"], 1)
        # Le nouveau total correspond aux vehicules distincts detectes.
        self.assertEqual(reponse.data["total_detectes"], 7)

    def test_la_repartition_par_type_des_detections_est_exposee(self):
        self.client.force_authenticate(self.user)
        reponse = self.client.get("/api/statistiques/?jours=7")
        self.assertEqual(reponse.status_code, 200)

        par_type = {row["type"]: row["nombre"] for row in reponse.data["par_type_detectes"]}
        self.assertEqual(par_type, {"voiture": 5, "bus": 1, "moto": 1})

    def test_les_detections_sont_filtrees_par_proprietaire(self):
        autre = User.objects.create_user(
            username="autre", email="autre@test.com", password="Motdepasse123!"
        )
        self.client.force_authenticate(autre)
        reponse = self.client.get("/api/statistiques/?jours=7")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(reponse.data["total_detectes"], 0)
        self.assertEqual(reponse.data["par_type_detectes"], [])

    def test_les_detections_sont_filtrees_par_camera(self):
        autre_camera = Camera.objects.create(nom="Camera 2", proprietaire=self.user)
        Video.objects.create(
            camera=autre_camera,
            fichier="videos/autre.mp4",
            statut=Video.Statut.TERMINEE,
            nb_vehicules_detectes=4,
            detections_par_type={"camion": 4},
        )

        self.client.force_authenticate(self.user)
        reponse = self.client.get(f"/api/statistiques/?jours=7&camera={self.camera.pk}")
        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(reponse.data["total_detectes"], 7)

    def test_les_statistiques_d_une_video_exposent_les_detections(self):
        self.client.force_authenticate(self.user)
        reponse = self.client.get(f"/api/videos/{self.video.pk}/statistiques/")
        self.assertEqual(reponse.status_code, 200)

        self.assertEqual(reponse.data["total_passages"], 1)
        self.assertEqual(reponse.data["nb_vehicules_detectes"], 7)
        self.assertEqual(
            reponse.data["detections_par_type"], {"voiture": 5, "bus": 1, "moto": 1}
        )

    def test_les_detections_sont_agregees_sur_plusieurs_videos(self):
        Video.objects.create(
            camera=self.camera,
            fichier="videos/test2.mp4",
            statut=Video.Statut.TERMINEE,
            nb_vehicules_detectes=3,
            detections_par_type={"voiture": 2, "camion": 1},
        )

        self.client.force_authenticate(self.user)
        reponse = self.client.get("/api/statistiques/?jours=7")
        self.assertEqual(reponse.status_code, 200)

        self.assertEqual(reponse.data["total_detectes"], 10)
        par_type = {row["type"]: row["nombre"] for row in reponse.data["par_type_detectes"]}
        self.assertEqual(par_type, {"voiture": 7, "bus": 1, "moto": 1, "camion": 1})


class CompteurVehiculesTests(TestCase):
    """Tests du suivi des vehicules distincts dans CompteurVehicules."""

    def setUp(self):
        from .compteur import CompteurVehicules

        self.compteur = CompteurVehicules(
            ((0.0, 0.5), (1.0, 0.5)), 100, 100,
            {2: "voiture", 5: "bus"}, "aller", "retour",
        )

    def _resultat(self, elements):
        """Construit un faux resultat YOLO : liste de (id, classe, cx, cy)."""
        import torch

        if not elements:
            return types.SimpleNamespace(
                boxes=types.SimpleNamespace(id=None, cls=None, xywh=None)
            )

        ids = torch.tensor([e[0] for e in elements], dtype=torch.int64)
        classes = torch.tensor([e[1] for e in elements], dtype=torch.int64)
        positions = torch.tensor(
            [[e[2], e[3], 10.0, 10.0] for e in elements], dtype=torch.float32
        )

        return types.SimpleNamespace(
            boxes=types.SimpleNamespace(id=ids, cls=classes, xywh=positions)
        )

    def test_le_resume_compte_les_vehicules_distincts(self):
        # Le meme vehicule (identifiant 1) est vu trois fois.
        for _ in range(3):
            self.compteur.mettre_a_jour(self._resultat([(1, 2, 50, 10)]), 0.0)
        # Un second vehicule, qui ne franchit pas la ligne.
        self.compteur.mettre_a_jour(self._resultat([(2, 5, 50, 80)]), 1.0)

        resume = self.compteur.resume_detections()
        self.assertEqual(resume["nombre"], 2)
        self.assertEqual(resume["par_type"], {"voiture": 1, "bus": 1})

    def test_le_nombre_de_detections_ignore_le_nombre_de_passages(self):
        # Un vehicule passe d'un cote a l'autre de la ligne : il est detecte
        # une seule fois mais ne compte qu'un seul passage.
        self.compteur.mettre_a_jour(self._resultat([(1, 2, 50, 10)]), 0.0)
        self.compteur.mettre_a_jour(self._resultat([(1, 2, 50, 90)]), 1.0)

        resume = self.compteur.resume_detections()
        self.assertEqual(resume["nombre"], 1)
        self.assertEqual(len(self.compteur.passages), 1)

    def test_aucune_detection_ne_donne_un_resume_a_zero(self):
        resume = self.compteur.resume_detections()
        self.assertEqual(resume["nombre"], 0)
        self.assertEqual(resume["par_type"], {})


class TraitementVideoTests(TestCase):
    """Tests de la persistance des detections apres traitement d'une video."""

    def setUp(self):
        self.camera = Camera.objects.create(nom="Camera 1", proprietaire=None)

    def _fake_resultat(self, elements):
        import torch

        if not elements:
            return types.SimpleNamespace(
                boxes=types.SimpleNamespace(id=None, cls=None, xywh=None)
            )

        ids = torch.tensor([e[0] for e in elements], dtype=torch.int64)
        classes = torch.tensor([e[1] for e in elements], dtype=torch.int64)
        positions = torch.tensor(
            [[e[2], e[3], 10.0, 10.0] for e in elements], dtype=torch.float32
        )

        return types.SimpleNamespace(
            boxes=types.SimpleNamespace(id=ids, cls=classes, xywh=positions)
        )

    def test_le_traitement_enregistre_les_detections_et_les_passages(self):
        """Les detections (vehicules distincts) et les passages sont persists."""
        import numpy as np

        from . import services

        image = np.zeros((100, 100, 3), dtype=np.uint8)

        # Une image traitee par lecture : la voiture 1 est au-dessus de la
        # ligne, puis passe en dessous ; le bus 2 reste du meme cote.
        resultats = [
            self._fake_resultat([(1, 2, 50, 10)]),
            self._fake_resultat([(1, 2, 50, 90), (2, 5, 20, 80)]),
        ]

        class FauxCap:
            """Faux lecteur video : rejoue un nombre fini d'images."""

            NB_IMAGES = 4

            def __init__(self, chemin):
                self._index = 0

            def isOpened(self):
                return True

            def get(self, propriete):
                return {
                    cv2.CAP_PROP_FPS: 25.0,
                    cv2.CAP_PROP_FRAME_WIDTH: 100.0,
                    cv2.CAP_PROP_FRAME_HEIGHT: 100.0,
                }.get(propriete, 0)

            def read(self):
                if self._index >= self.NB_IMAGES:
                    return False, None
                self._index += 1
                return True, image

            def release(self):
                pass

        class ModeleSimule:
            """Faux modele YOLO : renvoie un resultat par image analysee."""

            def __init__(self, *args, **kwargs):
                self.appels = 0

            def track(self, frame, **kwargs):
                resultat = resultats[self.appels % len(resultats)]
                self.appels += 1
                return [resultat]

        with override_settings(MEDIA_ROOT=tempfile.mkdtemp()):
            # La video est creee "terminee" pour que le signal post_save ne
            # lance pas de traitement en arriere-plan concurrent.
            video = Video.objects.create(
                camera=self.camera,
                fichier="videos/test.mp4",
                statut=Video.Statut.TERMINEE,
            )

            original_cap = services.cv2.VideoCapture
            original_yolo = services.YOLO
            original_close = services.connection.close
            services.cv2.VideoCapture = FauxCap
            services.YOLO = ModeleSimule
            services.connection.close = lambda: None
            try:
                services._executer(video.pk)
            finally:
                services.cv2.VideoCapture = original_cap
                services.YOLO = original_yolo
                services.connection.close = original_close

        video.refresh_from_db()

        self.assertEqual(video.statut, Video.Statut.TERMINEE)
        # Deux vehicules distincts ont ete detectes (la voiture et le bus).
        self.assertEqual(video.nb_vehicules_detectes, 2)
        self.assertEqual(video.detections_par_type, {"voiture": 1, "bus": 1})
        # Un seul vehicule a franchi la ligne de comptage.
        self.assertEqual(Passage.objects.filter(video=video).count(), 1)


class MediasTests(TestCase):
    """Tests des endpoints de diffusion video."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="medias", email="medias@test.com", password="Motdepasse123!"
        )

        # Deux petites videos generees : la source est en H.264 (lisible par le
        # navigateur), la video annotee en mp4v (a transcoder).
        self.dossier = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.dossier, ignore_errors=True)

        self._ecrire_video(Path(self.dossier) / "video.mp4", codec="avc1", fps=25)
        self._ecrire_video(Path(self.dossier) / "output.mp4", codec="mp4v", fps=12.5)

        self.medias_override = override_settings(MEDIA_ROOT=self.dossier)
        self.medias_override.enable()
        self.addCleanup(self.medias_override.disable)

    def _ecrire_video(self, chemin: Path, codec: str, fps: float, nb_images: int = 10):
        """Ecrit une courte video de test.

        La source est encodee en H.264 par ffmpeg (comme la vraie video
        source) ; la video annotee est ecrite en ``mp4v`` par OpenCV (comme
        la sortie reelle du traitement), codec que le navigateur ne lit pas.
        """
        import subprocess

        import cv2
        import numpy as np

        if codec == "avc1":
            from .medias import chemin_ffmpeg

            ffmpeg = chemin_ffmpeg()
            self.assertIsNotNone(ffmpeg, "ffmpeg est requis pour ce test")

            resultat = subprocess.run(
                [
                    ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
                    "-f", "lavfi", "-i",
                    f"color=c=black:s=160x120:r={fps}:d={nb_images / fps}",
                    "-c:v", "libx264", "-preset", "veryfast",
                    "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                    "-f", "mp4", str(chemin),
                ],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                check=False,
            )
            self.assertEqual(resultat.returncode, 0, resultat.stderr.decode())
            return

        redacteur = cv2.VideoWriter(str(chemin), cv2.VideoWriter_fourcc(*codec), fps, (160, 120))
        for i in range(nb_images):
            image = np.full((120, 160, 3), (i * 20) % 255, dtype=np.uint8)
            redacteur.write(image)
        redacteur.release()

    def test_medias_requiert_authentification(self):
        self.assertEqual(self.client.get("/api/medias/").status_code, 401)

    def test_medias_retourne_les_variantes_signees(self):
        self.client.force_authenticate(self.user)
        reponse = self.client.get("/api/medias/")
        self.assertEqual(reponse.status_code, 200)

        variantes = reponse.data["variantes"]
        self.assertEqual(len(variantes), 2)

        noms = {v["variante"] for v in variantes}
        self.assertEqual(noms, {"source", "annotee"})

        for variante in variantes:
            self.assertIn("/api/medias/", variante["url"])
            self.assertIn("token=", variante["url"])
            self.assertGreater(variante["taille_octets"], 0)
            self.assertGreater(variante["fps"], 0)
            self.assertGreater(variante["duree_s"], 0)

    def test_le_pas_echantillonnage_est_calcule(self):
        self.client.force_authenticate(self.user)
        reponse = self.client.get("/api/medias/")
        # 25 img/s source et 12,5 img/s annotee : une image annotee vaut 2 images source.
        self.assertEqual(reponse.data["pas_echantillonnage"], 2)

    def test_stream_refuse_une_url_non_signee(self):
        reponse = self.client.get("/api/medias/source/")
        self.assertEqual(reponse.status_code, 404)

    def test_stream_refuse_une_signature_invalide(self):
        reponse = self.client.get("/api/medias/source/?token=bidon")
        self.assertEqual(reponse.status_code, 404)

    def test_stream_refuse_une_variante_non_signee(self):
        from .medias import signer_media

        token = signer_media("source")
        reponse = self.client.get(f"/api/medias/annotee/?token={token}")
        self.assertEqual(reponse.status_code, 404)

    def test_stream_sert_la_video_avec_les_entetes_range(self):
        from .medias import signer_media

        token = signer_media("source")
        reponse = self.client.get(f"/api/medias/source/?token={token}")

        self.assertEqual(reponse.status_code, 200)
        self.assertEqual(reponse["Content-Type"], "video/mp4")
        self.assertEqual(reponse["Accept-Ranges"], "bytes")
        self.assertIn("Content-Length", reponse)

        contenu = b"".join(reponse.streaming_content)
        self.assertGreater(len(contenu), 0)

    def test_stream_repond_206_sur_une_plage(self):
        from .medias import signer_media

        token = signer_media("source")
        reponse = self.client.get(
            f"/api/medias/source/?token={token}",
            HTTP_RANGE="bytes=0-99",
        )

        self.assertEqual(reponse.status_code, 206)
        self.assertEqual(reponse["Content-Length"], "100")
        self.assertTrue(reponse["Content-Range"].startswith("bytes 0-99/"))

        contenu = b"".join(reponse.streaming_content)
        self.assertEqual(len(contenu), 100)

    def test_stream_repond_416_hors_limites(self):
        from .medias import signer_media

        token = signer_media("source")
        reponse = self.client.get(
            f"/api/medias/source/?token={token}",
            HTTP_RANGE="bytes=999999999999-",
        )

        self.assertEqual(reponse.status_code, 416)
        self.assertIn("Content-Range", reponse)

    def test_la_video_annotee_est_transcodee_pour_le_navigateur(self):
        from .medias import codec_mp4, fichier_diffusable

        chemin = fichier_diffusable("annotee")
        self.assertTrue(chemin.exists())
        # Le fichier diffuse est en H.264, pas en mp4v.
        self.assertIn(codec_mp4(chemin).lower(), ("avc1", "h264"))

