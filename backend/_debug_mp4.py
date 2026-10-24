import struct
import sys
from pathlib import Path


def boites(fichier, profondeur=0):
    while True:
        entete = fichier.read(8)
        if len(entete) < 8:
            return
        taille = struct.unpack(">I", entete[:4])[0]
        type_boite = entete[4:8].decode("latin-1", "replace")
        if taille == 1:
            taille = struct.unpack(">Q", fichier.read(8))[0]
            debut = fichier.tell()
        elif taille == 0:
            taille = 0
            debut = fichier.tell()
        else:
            debut = fichier.tell() + taille - 8
        if type_boite in ("moov", "trak", "mdia", "minf", "stbl"):
            print("  " * profondeur + f"{type_boite} taille={taille}")
            boites(fichier, profondeur + 1)
        elif type_boite == "stsd":
            entree = fichier.read(16)
            print("  " * profondeur + f" stsd entry={entree[4:8]!r}")
        if taille == 0:
            return
        fichier.seek(debut)


for chemin in sys.argv[1:]:
    print("=== ", chemin)
    with Path(chemin).open("rb") as f:
        boites(f)
