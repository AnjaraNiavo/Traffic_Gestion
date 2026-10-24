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

        self.dernier_cote = {}     # id_vehicule -> dernier côté (+1 ou -1)
        self.deja_comptes = set()  # Un véhicule = un seul passage maximum
        self.totaux = {sens_1: Counter(), sens_2: Counter()}
        self.passages = []

        self.ids_vus = set()
        self.type_par_id = {}
        self.points_courants = []

    def mettre_a_jour(self, resultat, temps_s):
        """Analyse le résultat d'une image et compte les véhicules réels franchissant la ligne."""
        self.points_courants = []
        boites = resultat.boxes
        if boites is None or boites.id is None:
            return

        ids = boites.id.int().tolist()
        classes = boites.cls.int().tolist()
        positions = boites.xywh.tolist()

        for id_v, classe, (cx, cy, w, h) in zip(ids, classes, positions):
            point = (cx, cy + h / 2)  # Point de contact avec la chaussée
            self.points_courants.append(point)
            self.ids_vus.add(id_v)
            self.type_par_id.setdefault(id_v, self.noms_classes.get(classe, "autre"))

            cote = 1 if cote_de_la_ligne(point, self.a, self.b) > 0 else -1
            ancien = self.dernier_cote.get(id_v)
            self.dernier_cote[id_v] = cote

            # On compte uniquement si le véhicule a traversé la ligne et n'a pas encore été comptabilisé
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
        """Dessine la ligne virtuelle, les points de suivi et les totaux réels sur l'image."""
        cv2.line(image, self.a, self.b, (0, 255, 255), 3)
        for (px, py) in self.points_courants:
            cv2.circle(image, (int(px), int(py)), 6, (0, 0, 255), -1)

        y = 35
        for sens, compteur in self.totaux.items():
            total = sum(compteur.values())
            details = ", ".join(f"{n} {t}" for t, n in compteur.items() if n > 0)
            texte = f"{sens} : {total}" + (f" ({details})" if details else "")
            cv2.putText(image, texte, (15, y), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (0, 0, 0), 4)
            cv2.putText(image, texte, (15, y), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (74, 222, 128), 2)
            y += 35
        return image

    def resume_detections(self):
        """Retourne le décompte réel des véhicules distincts détectés par le modèle."""
        repartition = Counter(self.type_par_id.values())
        return {
            "nombre": len(self.ids_vus),
            "par_type": dict(repartition),
        }
