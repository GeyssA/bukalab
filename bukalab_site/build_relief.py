"""Relief de la Corse pour l'accueil (js/hero.js) et image de partage.

Entrée : ../blender_export/dem_blender.tif (MNT 1 seconde d'arc, WGS 84, altitudes en mètres)
Sorties :
  assets/relief/corse.bin   altitudes sur une grille de 250 m, int16, différences
                            horizontales, octets faibles puis forts, gzip
  assets/relief/corse.jpg   relief ombré statique (secours sans WebGL)
  assets/partage.jpg        vignette 1200 x 630 pour LinkedIn, WhatsApp, etc.

    py bukalab_site/build_relief.py
"""
import gzip
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

Image.MAX_IMAGE_PIXELS = None
ICI = Path(__file__).resolve().parent
SORTIE = ICI / "assets" / "relief"
PAS = 0.25    # km
MARGE = 14.0  # km de mer autour de l'île

im = Image.open(ICI.parent / "blender_export" / "dem_blender.tif")
res = im.tag_v2[33550][0]
lon0, lat0 = im.tag_v2[33922][3], im.tag_v2[33922][4]
z = np.nan_to_num(np.array(im, dtype=np.float32))
z[z < 0] = 0
terre = z > 0
lig, col = np.where(terre.any(1))[0], np.where(terre.any(0))[0]
l0, l1, c0, c1 = lig[0], lig[-1] + 1, col[0], col[-1] + 1

latm = lat0 - (l0 + l1) / 2 * res
km_lat = 111.08
km_lon = 111.32 * math.cos(math.radians(latm))
ny = round((l1 - l0) * res * km_lat / PAS)
nx = round((c1 - c0) * res * km_lon / PAS)
g = np.array(Image.fromarray(z[l0:l1, c0:c1]).resize((nx, ny), Image.BOX))
m = np.array(Image.fromarray(terre[l0:l1, c0:c1].astype(np.float32)).resize((nx, ny), Image.BOX))
g = np.where(m >= 0.5, np.maximum(np.rint(g), 1), 0).astype(np.int16)
p = round(MARGE / PAS)
g = np.pad(g, p)
H, W = g.shape
ouest = lon0 + c0 * res - MARGE / km_lon
nord = lat0 - l0 * res + MARGE / km_lat
est = ouest + W * PAS / km_lon
sud = nord - H * PAS / km_lat

SORTIE.mkdir(parents=True, exist_ok=True)
d = np.diff(g, axis=1, prepend=np.int16(0)).astype("<i2").tobytes()
b = np.frombuffer(d, np.uint8)
(SORTIE / "corse.bin").write_bytes(gzip.compress(b[0::2].tobytes() + b[1::2].tobytes(), 9, mtime=0))
i = np.unravel_index(g.argmax(), g.shape)
print(f"W={W} H={H} ouest={ouest:.5f} est={est:.5f} nord={nord:.5f} sud={sud:.5f} max={g.max()} m")
print("point haut :", round(nord - (i[0] + .5) * PAS / km_lat, 3), round(ouest + (i[1] + .5) * PAS / km_lon, 3))
print("corse.bin :", (SORTIE / "corse.bin").stat().st_size, "octets")

# --- relief ombré statique, nord à gauche comme dans la vue 3D -------------
RAMPE = [(0, "2c6b66"), (350, "6f9a86"), (850, "d3c7a0"), (1450, "cc8f5a"), (2050, "b9582c"), (2600, "f6eddd")]
xs = [a for a, _ in RAMPE]
rgb = np.array([[int(c[k:k + 2], 16) for k in (0, 2, 4)] for _, c in RAMPE], float)


def ombrage(largeur_km_px):
    t = Image.fromarray(z[l0:l1, c0:c1])
    s = ((round((c1 - c0) * res * km_lon * largeur_km_px)), round((l1 - l0) * res * km_lat * largeur_km_px))
    a = np.array(t.resize(s, Image.BOX))
    k = np.array(Image.fromarray(terre[l0:l1, c0:c1].astype(np.float32)).resize(s, Image.BOX))
    dy, dx = np.gradient(a, 1000 / largeur_km_px)
    ex = 2.6
    n = np.dstack([-dx * ex, dy * ex, np.ones_like(a)])  # est, nord, haut
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    az, el = math.radians(315), math.radians(38)
    sol = np.array([math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)])
    lum = np.clip(n @ sol, 0, 1) / sol[2]
    c = np.dstack([np.interp(a, xs, rgb[:, q]) for q in range(3)]) * (0.25 + 0.75 * lum)[..., None]
    r = np.dstack([np.clip(c, 0, 255), np.clip(k, 0, 1) * 255]).astype(np.uint8)
    return Image.fromarray(r, "RGBA").transpose(Image.ROTATE_90)


NUIT = (15, 27, 36)
rel = ombrage(6.4)
fond = Image.new("RGB", (1250, 1000), NUIT)
fond.paste(rel, ((1250 - rel.width) // 2, (1000 - rel.height) // 2), rel)
fond.save(SORTIE / "corse.jpg", quality=84, optimize=True)

carte = Image.new("RGB", (1200, 630), NUIT)
rel = ombrage(5.6)
carte.paste(rel, (1200 - rel.width - 40, 26), rel)
dr = ImageDraw.Draw(carte)
gras = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 78)
fin = ImageFont.truetype("C:/Windows/Fonts/segoeuil.ttf", 78)
petit = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 30)
dr.text((60, 470), "buka", font=gras, fill=(239, 232, 220))
dr.text((60 + dr.textlength("buka", font=gras), 470), "lab", font=fin, fill=(90, 175, 192))
dr.text((420, 512), "Un labo ouvert. Des essais, des cartes, des outils.", font=petit, fill=(190, 203, 209))
carte.save(ICI / "assets" / "partage.jpg", quality=88, optimize=True)
print("images :", (SORTIE / "corse.jpg").stat().st_size, (ICI / "assets" / "partage.jpg").stat().st_size)
