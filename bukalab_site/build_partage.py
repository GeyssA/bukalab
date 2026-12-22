"""Vignette de partage (LinkedIn, WhatsApp...) : le champ de courbes de js/hero.js, figé.

    py bukalab_site/build_partage.py   ->  assets/partage.jpg (1200 x 630)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ICI = Path(__file__).resolve().parent
L, H, SUR = 1200, 630, 2
T, PAS, CHAUDE = 2.0, 0.2, 4

yy, xx = np.mgrid[0:H * SUR, 0:L * SUR] / SUR
ech = 4.6 / L
x, y = xx * ech, yy * ech
z = (np.sin(x * 2.1 + T * .35) * np.cos(y * 1.7 - T * .25) + .6 * np.sin((x + y) * 3.3 - T * .5)
     + .45 * np.cos(x * 4.7 - y * 2.9 + T * .4) + .8 * np.exp(-((x - 1.9) ** 2 + (y - 1.3) ** 2) * 1.2))
gy, gx = np.gradient(z, 1 / SUR)
pente = np.hypot(gx, gy) + 1e-9

img = np.ones((H * SUR, L * SUR, 3)) * np.array([243, 237, 226.])


def poser(couleur, a):
    global img
    img += (np.array(couleur, float) - img) * a[..., None]


v = np.clip(z / 1.9, -1, 1)
poser((58, 143, 160), np.where(v < 0, -v * .24, 0))
poser((214, 128, 74), np.where(v > 0, v * v * .29, 0))
for n in range(-14, 16):
    d = np.abs(z - n * PAS) / pente
    pale = n % 2 != 0
    k = np.clip((n * PAS + 1.6) / 3.4, 0, 1)
    ep = 1.25 if n == CHAUDE else .45 if pale else .75
    a = np.clip(ep + .5 - d, 0, 1) * (.95 if n == CHAUDE else .13 + k * .14 if pale else .34 + k * .4)
    poser((196, 98, 45) if n == CHAUDE else (30, 91, 99), a)

# fondu vers le sable, à gauche, pour le texte
poser((243, 237, 226), np.clip(1.12 - xx / 760, 0, 1) ** .8)
im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((L, H), Image.LANCZOS)
dr = ImageDraw.Draw(im)
F = "C:/Windows/Fonts/segoeui%s.ttf"
gras, fin, petit = ImageFont.truetype(F % "b", 104), ImageFont.truetype(F % "l", 104), ImageFont.truetype(F % "", 34)
dr.text((70, 200), "buka", font=gras, fill=(21, 33, 43))
dr.text((70 + dr.textlength("buka", font=gras), 200), "lab", font=fin, fill=(30, 91, 99))
dr.text((74, 340), "Un labo ouvert.", font=petit, fill=(21, 33, 43))
dr.text((74, 384), "Des essais, des cartes, des outils.", font=petit, fill=(30, 91, 99))
im.save(ICI / "assets" / "partage.jpg", quality=90, optimize=True)
print("ok", (ICI / "assets" / "partage.jpg").stat().st_size)
