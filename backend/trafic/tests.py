from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase

from trafic.compteur import CompteurVehicules
from trafic.models import Camera, EchantillonTrafic, Video


class _ValeursDetection:
    def __init__(self, valeurs):
        self.valeurs = valeurs

    def int(self):
        return self

    def tolist(self):
        return self.valeurs


class _BoitesSuivies:
    def __init__(self, x, y=20, classe=2, id_vehicule=1):
        self.id = _ValeursDetection([id_vehicule])
        self.cls = _ValeursDetection([classe])
        self.xyxy = _ValeursDetection([[x - 6, y, x + 6, y + 16]])


class _ResultatSuivi:
    def __init__(self, x, y=20, classe=2, id_vehicule=1):
        self.boxes = _BoitesSuivies(x, y, classe, id_vehicule)


class ProfilUtilisateurTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="utilisateur",
            email="user@example.com",
            password="test-password",
        )
        self.client.force_authenticate(user=self.user)

    def test_profile_fields_can_be_updated_without_changing_email(self):
        response = self.client.patch(
            "/api/auth/moi/",
            {
                "username": "nouveau-nom",
                "first_name": "Jean",
                "last_name": "Dupont",
            },
            format="json",
        )

        self.user.refresh_from_db()
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.user.username, "nouveau-nom")
        self.assertEqual(self.user.first_name, "Jean")
        self.assertEqual(self.user.last_name, "Dupont")
        self.assertEqual(self.user.email, "user@example.com")
        self.assertEqual(response.data["email"], "user@example.com")

    def test_email_cannot_be_updated(self):
        response = self.client.patch(
            "/api/auth/moi/",
            {"email": "new@example.com"},
            format="json",
        )

        self.user.refresh_from_db()
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(self.user.email, "user@example.com")

    def test_username_must_be_unique_case_insensitively(self):
        User.objects.create_user(
            username="AutreUtilisateur",
            email="other@example.com",
            password="test-password",
        )

        response = self.client.patch(
            "/api/auth/moi/",
            {"username": "autreutilisateur"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class VisualisationsTraficTests(APITestCase):
    def test_annotated_video_does_not_draw_direction_totals(self):
        from unittest.mock import patch

        import numpy as np

        compteur = CompteurVehicules(
            ((0.0, 0.6), (1.0, 0.6)),
            160,
            100,
            {2: "voiture"},
            "aller",
            "retour",
        )
        compteur.totaux["aller"]["voiture"] = 3
        compteur.totaux["retour"]["camion"] = 2
        image = np.zeros((100, 160, 3), dtype=np.uint8)

        with patch("trafic.compteur.cv2.putText") as put_text:
            compteur.dessiner(image)

        put_text.assert_not_called()
        self.assertEqual(compteur.totaux["aller"]["voiture"], 3)
        self.assertEqual(compteur.totaux["retour"]["camion"], 2)

    def test_tracker_points_generate_density_measurements(self):
        compteur = CompteurVehicules(
            ((0.0, 0.6), (1.0, 0.6)),
            160,
            100,
            {2: "voiture"},
            "aller",
            "retour",
        )
        compteur.mettre_a_jour(_ResultatSuivi(20), 0)
        compteur.mettre_a_jour(_ResultatSuivi(40), 1)

        self.assertEqual(len(compteur.points_courants), 1)
        self.assertEqual(compteur.resume_detections()["nombre"], 1)

    def test_vehicle_type_uses_majority_class_across_track(self):
        compteur = CompteurVehicules(
            ((0.0, 0.6), (1.0, 0.6)),
            160,
            100,
            {5: "bus", 7: "camion"},
            "aller",
            "retour",
        )
        compteur.mettre_a_jour(_ResultatSuivi(20, y=20, classe=5), 0)
        compteur.mettre_a_jour(_ResultatSuivi(20, y=40, classe=7), 1)
        compteur.mettre_a_jour(_ResultatSuivi(20, y=80, classe=5), 2)

        self.assertEqual(compteur.type_par_id[1], "bus")
        self.assertEqual(compteur.passages[0]["type"], "bus")

    def test_vehicle_box_color_matches_dashboard_vehicle_type_color(self):
        from unittest.mock import patch

        compteur = CompteurVehicules(
            ((0.0, 0.6), (1.0, 0.6)),
            160,
            100,
            {2: "voiture", 3: "moto", 5: "bus", 7: "camion"},
            "aller",
            "retour",
        )
        compteur.mettre_a_jour(_ResultatSuivi(20, classe=3), 0)

        with patch("trafic.compteur.cv2.rectangle") as rectangle:
            compteur.dessiner(None)

        self.assertEqual(rectangle.call_args.args[3], (153, 211, 52))

    def test_bus_box_uses_red_dashboard_color(self):
        from unittest.mock import patch

        compteur = CompteurVehicules(
            ((0.0, 0.6), (1.0, 0.6)),
            160,
            100,
            {5: "bus"},
            "aller",
            "retour",
        )
        compteur.mettre_a_jour(_ResultatSuivi(20, classe=5), 0)

        with patch("trafic.compteur.cv2.rectangle") as rectangle:
            compteur.dessiner(None)

        self.assertEqual(rectangle.call_args.args[3], (68, 68, 239))

    def test_vehicle_box_displays_vehicle_type_label(self):
        from unittest.mock import patch

        compteur = CompteurVehicules(
            ((0.0, 0.6), (1.0, 0.6)),
            160,
            100,
            {5: "bus"},
            "aller",
            "retour",
        )
        compteur.mettre_a_jour(_ResultatSuivi(20, classe=5), 0)

        with patch("trafic.compteur.cv2.putText") as put_text:
            compteur.dessiner(None)

        self.assertEqual(put_text.call_count, 2)
        self.assertEqual(put_text.call_args_list[0].args[1], "Bus")
        self.assertEqual(put_text.call_args_list[1].args[1], "Bus")

    def test_calibrated_samples_measure_speed_density_and_slowdown(self):
        compteur = CompteurVehicules(
            ((0.0, 0.6), (1.0, 0.6)),
            160,
            100,
            {2: "voiture"},
            "aller",
            "retour",
            zone_y1=0.3,
            zone_y2=0.7,
            distance_zone_m=20,
        )
        compteur.mettre_a_jour(_ResultatSuivi(20, y=4), 0)
        compteur.mettre_a_jour(_ResultatSuivi(20, y=14), 2)
        compteur.mettre_a_jour(_ResultatSuivi(20, y=34), 7)
        compteur.mettre_a_jour(_ResultatSuivi(20, y=54), 12)

        mesures = compteur.mesures_trafic(12)
        self.assertAlmostEqual(mesures["vitesse_moyenne_kmh"], 7.2)
        self.assertAlmostEqual(mesures["densite_vehicules_km"], 50)
        self.assertEqual(mesures["duree_ralenti_s"], 0)

        mesures = compteur.mesures_trafic(15)
        self.assertAlmostEqual(mesures["duree_ralenti_s"], 3)

    def test_traffic_metrics_endpoint_returns_windowed_measurements(self):
        user = User.objects.create_user(username="analyste", password="test-password")
        camera = Camera.objects.create(nom="Caméra de test", distance_zone_m=20)
        video = Video.objects.create(
            camera=camera,
            fichier="video.mp4",
            statut=Video.Statut.TERMINEE,
        )
        EchantillonTrafic.objects.bulk_create([
            EchantillonTrafic(
                video=video, temps_s=10, vehicules_visibles=2,
                vitesse_moyenne_kmh=12, densite_vehicules_km=25, duree_ralenti_s=0,
            ),
            EchantillonTrafic(
                video=video, temps_s=20, vehicules_visibles=5,
                vitesse_moyenne_kmh=16, densite_vehicules_km=50, duree_ralenti_s=0,
            ),
            EchantillonTrafic(
                video=video, temps_s=30, vehicules_visibles=1,
                vitesse_moyenne_kmh=8, densite_vehicules_km=10, duree_ralenti_s=2,
            ),
        ])
        self.client.force_authenticate(user=user)

        response = self.client.get(
            f"/api/videos/{video.id}/analyse-embouteillage/?temps_s=20"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["calibration_configuree"])
        self.assertEqual(len(response.data["echantillons"]), 2)
        self.assertAlmostEqual(response.data["vitesse_moyenne_kmh"], 14)
        self.assertEqual(response.data["densite_vehicules_km"], 50)

    def test_matplotlib_graph_rejects_invalid_video_time(self):
        user = User.objects.create_user(username="analyste", password="test-password")
        camera = Camera.objects.create(nom="Caméra de test")
        video = Video.objects.create(
            camera=camera,
            fichier="video.mp4",
            statut=Video.Statut.TERMINEE,
        )
        self.client.force_authenticate(user=user)

        response = self.client.get(
            f"/api/videos/{video.id}/analyse-embouteillage/?temps_s=-1"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
