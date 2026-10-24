from collections import Counter

import cv2


def cote_de_la_ligne(point, a, b):
    """Retourne une valeur > 0 d'un côté de la ligne a-b et <= 0 de l'autre côté."""
    return (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0])


class CompteurVehicules:
    def __init__(self, ligne_relative, largeur, hauteur, noms_classes, sens_1, sens_2):
        (x1, y1), (x2, y2) = ligne_relative
        self.a = (int(x1 * largeur), int(y1 * hauteur))
        self.b = (int(x2 * largeur), int(y2 * hauteur))
        self.noms_classes = noms_classes
        self.sens_1 = sens_1
        self.sens_2 = sens_2

        self.dernier_cote = {}     # identifiant du véhicule -> dernier côté connu (+1 ou -1)
        self.deja_comptes = set()  # identifiants déjà comptés (un véhicule = un seul passage)
        self.totaux = {sens_1: Counter(), sens_2: Counter()}
        self.passages = []         # un dictionnaire par véhicule compté

        # Pour le diagnostic
        self.ids_vus = set()       # tous les identifiants de véhicules suivis
        self.detectes_par_type = Counter()  # type -> nombre de véhicules distincts
        self.type_par_id = {}      # identifiant du véhicule -> type
        self.points_courants = []  # points de suivi de l'image en cours (dessinés en rouge)
        self.x_min = self.y_min = float("inf")
        self.x_max = self.y_max = float("-inf")

    def mettre_a_jour(self, resultat, temps_s):
        """Analyse le résultat d'une image et compte les véhicules qui franchissent la ligne."""
        self.points_courants = []
        boites = resultat.boxes
        if boites.id is None:      # aucun véhicule suivi sur cette image
            return

        ids = boites.id.int().tolist()
        classes = boites.cls.int().tolist()
        positions = boites.xywh.tolist()   # centre x, centre y, largeur, hauteur

        for id_v, classe, (cx, cy, w, h) in zip(ids, classes, positions):
            point = (cx, cy + h / 2)       # milieu du bas de la boîte (là où le véhicule touche la route)
            self.points_courants.append(point)
            self.ids_vus.add(id_v)
            self.type_par_id.setdefault(id_v, self.noms_classes.get(classe, "autre"))
            self.x_min = min(self.x_min, point[0])
            self.x_max = max(self.x_max, point[0])
            self.y_min = min(self.y_min, point[1])
            self.y_max = max(self.y_max, point[1])

            cote = 1 if cote_de_la_ligne(point, self.a, self.b) > 0 else -1
            ancien = self.dernier_cote.get(id_v)
            self.dernier_cote[id_v] = cote

            # On compte seulement si le côté a changé et si ce véhicule n'a pas déjà été compté
            if ancien is None or ancien == cote or id_v in self.deja_comptes:
                continue

            self.deja_comptes.add(id_v)
            sens = self.sens_1 if ancien < 0 else self.sens_2
            type_vehicule = self.noms_classes.get(classe, "autre")
            self.totaux[sens][type_vehicule] += 1
            self.passages.append({
                "temps_s": round(temps_s, 2),
                "id_vehicule": id_v,
                "type": type_vehicule,
                "sens": sens,
            })

    def dessiner(self, image):
        """Dessine la ligne, les points de suivi (rouge) et les compteurs sur l'image."""
        cv2.line(image, self.a, self.b, (0, 255, 255), 3)
        for (px, py) in self.points_courants:
            cv2.circle(image, (int(px), int(py)), 6, (0, 0, 255), -1)
        y = 30
        for sens, compteur in self.totaux.items():
            total = sum(compteur.values())
            details = ", ".join(f"{n} {t}" for t, n in compteur.items())
            texte = f"{sens} : {total}" + (f"  ({details})" if details else "")
            cv2.putText(image, texte, (10, y), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 0), 4)
            cv2.putText(image, texte, (10, y), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
            y += 35
        return image

    def resume_detections(self):
        """Retourne le nombre de véhicules distincts détectés et leur répartition par type.

        Un véhicule est compté une seule fois : le suivi (ByteTrack) lui attribue
        un identifiant stable tant qu'il reste dans le champ de la caméra.
        """
        repartition = Counter(self.type_par_id.values())
        return {
            "nombre": len(self.ids_vus),
            "par_type": dict(repartition),
        }

    def diagnostic(self):
        """Retourne des lignes de texte pour comprendre pourquoi le comptage est à 0."""
        if not self.ids_vus:
            return ["Aucun véhicule suivi : rien détecté, ou le suivi n'a pas donné d'identifiants."]
        return [
            f"Véhicules suivis (identifiants distincts) : {len(self.ids_vus)}",
            f"Point de suivi : x de {self.x_min:.0f} à {self.x_max:.0f}, y de {self.y_min:.0f} à {self.y_max:.0f}",
            f"Ligne de comptage : de {self.a} à {self.b}",
        ]