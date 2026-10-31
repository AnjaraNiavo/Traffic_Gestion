from collections import Counter
import math

COULEURS_VEHICULES_BGR = {
    "voiture": (248, 189, 56),
    "moto": (153, 211, 52),
    "bus": (68, 68, 239),
    "camion": (250, 139, 167),
}

def cote_de_la_ligne(point, a, b):
    """Retourne une valeur > 0 d'un côté de la ligne a-b et <= 0 de l'autre côté."""
    return (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0])

class CompteurVehicules:
    def __init__(
        self,
        ligne_relative,
        largeur,
        hauteur,
        noms_classes,
        sens_1,
        sens_2,
        zone_y1=0.4,
        zone_y2=0.8,
        distance_zone_m=None,
        seuil_ralenti_kmh=10.0,
    ):
        (x1, y1), (x2, y2) = ligne_relative
        self.a = (int(x1 * largeur), int(y1 * hauteur))
        self.b = (int(x2 * largeur), int(y2 * hauteur))
        self.zone_y1 = int(min(zone_y1, zone_y2) * hauteur)
        self.zone_y2 = int(max(zone_y1, zone_y2) * hauteur)
        self.distance_zone_m = distance_zone_m if distance_zone_m and distance_zone_m > 0 else None
        self.seuil_ralenti_kmh = seuil_ralenti_kmh
        self.noms_classes = noms_classes
        self.sens_1 = sens_1
        self.sens_2 = sens_2

        self.dernier_cote = {}     # id_vehicule -> dernier côté (+1 ou -1)
        self.deja_comptes = set()  # Un véhicule = un seul passage maximum
        self.totaux = {sens_1: Counter(), sens_2: Counter()}
        self.passages = []

        self.ids_vus = set()
        self.type_par_id = {}
        self.votes_classes_par_id = {}
        self.points_courants = []
        self.positions_courantes = {}
        self.boites_courantes = {}
        self.positions_precedentes = {}
        self.vitesses_kmh_par_id = {}
        self.debut_ralenti_s = None

    def mettre_a_jour(self, resultat, temps_s):
        """Analyse le résultat d'une image et compte les véhicules réels franchissant la ligne."""
        self.points_courants = []
        boites = resultat.boxes if resultat is not None else None
        if boites is None or boites.id is None:
            self.positions_courantes = {}
            self.boites_courantes = {}
            self.positions_precedentes = {}
            return

        ids = boites.id.int().tolist()
        classes = boites.cls.int().tolist()
        coordonnees = boites.xyxy.tolist()
        positions_courantes = {}
        boites_courantes = {}

        for id_v, classe, (x1, y1, x2, y2) in zip(ids, classes, coordonnees):
            cx = (x1 + x2) / 2
            point = (cx, y2)
            self.points_courants.append(point)
            positions_courantes[id_v] = (cx, y2)
            boites_courantes[id_v] = (x1, y1, x2, y2)
            self.ids_vus.add(id_v)
            votes_classes = self.votes_classes_par_id.setdefault(id_v, Counter())
            votes_classes[classe] += 1
            classe_stable = votes_classes.most_common(1)[0][0]
            type_vehicule = self.noms_classes.get(classe_stable, "autre")
            self.type_par_id[id_v] = type_vehicule

            ancienne_position = self.positions_precedentes.get(id_v)
            if (
                ancienne_position
                and self.distance_zone_m
                and self.zone_y2 > self.zone_y1
                and self.zone_y1 <= ancienne_position[1] <= self.zone_y2
                and self.zone_y1 <= y2 <= self.zone_y2
            ):
                ancien_x, ancien_y, ancien_temps = ancienne_position
                duree = temps_s - ancien_temps
                if duree > 0:
                    distance_px = math.hypot(cx - ancien_x, y2 - ancien_y)
                    metres_par_pixel = self.distance_zone_m / (self.zone_y2 - self.zone_y1)
                    vitesse = distance_px / duree * metres_par_pixel * 3.6
                    if math.isfinite(vitesse):
                        self.vitesses_kmh_par_id[id_v] = (vitesse, temps_s)

            cote = 1 if cote_de_la_ligne(point, self.a, self.b) > 0 else -1
            ancien = self.dernier_cote.get(id_v)
            self.dernier_cote[id_v] = cote

            # On compte uniquement si le véhicule a traversé la ligne et n'a pas encore été comptabilisé
            if ancien is None or ancien == cote or id_v in self.deja_comptes:
                continue

            self.deja_comptes.add(id_v)
            sens = self.sens_1 if ancien < 0 else self.sens_2
            self.totaux[sens][type_vehicule] += 1
            self.passages.append({
                "temps_s": round(temps_s, 2),
                "id_vehicule": id_v,
                "type": type_vehicule,
                "sens": sens,
            })

        self.positions_courantes = positions_courantes
        self.boites_courantes = boites_courantes
        self.positions_precedentes = {
            id_v: (point[0], point[1], temps_s)
            for id_v, point in positions_courantes.items()
        }

    def mesures_trafic(self, temps_s):
        """Retourne les mesures calibrées de vitesse, densité et durée de ralentissement."""
        if not self.distance_zone_m:
            return {
                "vitesse_moyenne_kmh": None,
                "densite_vehicules_km": None,
                "duree_ralenti_s": None,
            }

        vitesses_actives = [
            vitesse
            for id_v, (vitesse, temps_mesure) in self.vitesses_kmh_par_id.items()
            if (
                id_v in self.positions_courantes
                and self.zone_y1 <= self.positions_courantes[id_v][1] <= self.zone_y2
                and temps_s - temps_mesure <= 1
            )
        ]
        vitesse_moyenne = (
            sum(vitesses_actives) / len(vitesses_actives)
            if vitesses_actives else None
        )
        vehicules_dans_zone = sum(
            1 for _, y in self.positions_courantes.values()
            if self.zone_y1 <= y <= self.zone_y2
        )
        densite = vehicules_dans_zone / self.distance_zone_m * 1000

        if vitesse_moyenne is None:
            self.debut_ralenti_s = None
            duree_ralenti = None
        elif vitesse_moyenne < self.seuil_ralenti_kmh:
            if self.debut_ralenti_s is None:
                self.debut_ralenti_s = temps_s
            duree_ralenti = max(0.0, temps_s - self.debut_ralenti_s)
        else:
            self.debut_ralenti_s = None
            duree_ralenti = 0.0

        return {
            "vitesse_moyenne_kmh": vitesse_moyenne,
            "densite_vehicules_km": densite,
            "duree_ralenti_s": duree_ralenti,
        }

    def dessiner(self, image):
        """Dessine la ligne de comptage et les boîtes de détection colorées par type."""
        import cv2

        cv2.line(image, self.a, self.b, (0, 255, 255), 3)
        for id_v, (x1, y1, x2, y2) in self.boites_courantes.items():
            couleur = COULEURS_VEHICULES_BGR.get(
                self.type_par_id.get(id_v),
                (0, 165, 255),
            )
            type_vehicule = self.type_par_id.get(id_v, "vehicule")
            label = type_vehicule.capitalize()
            cv2.rectangle(
                image,
                (int(x1), int(y1)),
                (int(x2), int(y2)),
                couleur,
                2,
            )
            position_label = (int(x1), max(int(y1) - 6, 15))
            cv2.putText(
                image,
                label,
                position_label,
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (0, 0, 0),
                3,
                cv2.LINE_AA,
            )
            cv2.putText(
                image,
                label,
                position_label,
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                couleur,
                1,
                cv2.LINE_AA,
            )
        return image

    def resume_detections(self):
        """Retourne le décompte réel des véhicules distincts détectés par le modèle."""
        repartition = Counter(self.type_par_id.values())
        return {
            "nombre": len(self.ids_vus),
            "par_type": dict(repartition),
        }
