# Site BukaLab (statique)

Page d’accueil + onglet **Cartographie** avec **PNG pleine résolution** (zoom + téléchargement PDF).

## Mise à jour des cartes

```text
py bukalab_site/build_site.py
```

## Ajouter une vidéo

1. Déposer le `.mp4` (H.264) dans `assets/video/`, avec un nom sans accents ni espaces.
2. Ajouter une entrée dans `window.BUKALAB_VIDEOS` en tête de `js/videos.js`
   (titre, sous-titre, description FR/EN, durée, chapitres, poster facultatif).
3. Elle apparaît dans l'onglet **Vidéos** ; pour la mettre aussi sur l'accueil,
   ajouter un `<div class="film-slot" data-film-slot="id-de-la-video"></div>`.

Note : `py -m http.server` ne gère pas les requêtes partielles, donc on ne peut pas
naviguer dans la vidéo en local avec ce serveur (tout hébergeur classique le gère).

## Outils interactifs

L'onglet **Outils** affiche chaque outil dans un iframe, avec un bouton plein écran
(`js/tools.js`). Chaque outil vit dans son propre dossier sous `outils/` et a sa propre
adresse, par exemple `https://geyssa.github.io/bukalab/outils/erosion-corse/`.

L'érosion du littoral corse se développe dans le repo `erosion-corse`. Pour mettre le site à jour :

```text
copy "..\..\..\CARTOGRAPHIES & ANALYSES\erosion-corse\index.html" outils\erosion-corse\
copy "..\..\..\CARTOGRAPHIES & ANALYSES\erosion-corse\data.json" outils\erosion-corse\
```

Soleil et bonheur en Europe se développe dans `europe_soleil_bonheur` (page autonome,
données incluses dans le HTML, FR/EN qui suit la langue du site). Après
`node scripts\build_page.js` dans ce dossier :

```text
copy "..\..\..\CARTOGRAPHIES & ANALYSES\europe_soleil_bonheur\index.html" outils\soleil-bonheur\
```

## Jeux

L'onglet **Jeux** présente deux jeux en 3D, chacun dans son dossier et à sa propre adresse :

- `jeux/filanciu/` : une année de milan royal (source : `DEV CODE\APPLICATIONS\Milan_Royal`)
- `jeux/cuppulata/` : une année de tortue d'Hermann (source : `DEV CODE\APPLICATIONS\Tortue_Hermann`)

Pour mettre un jeu à jour, recopier tout le contenu de son dossier source ici. Les fichiers
`js/commun.js` et `commun.css` sont les mêmes dans les deux jeux (barre BukaLab, passage d'un jeu
à l'autre, mode triche) : les modifier des deux côtés.

- `js/jeux.js` : les deux encadrés de l'accueil et l'onglet (films, chapitres, altimètre, partie en cours).
  Les textes FR/EN sont dans `js/i18n.js` (clés `games.*`).
- `assets/jeux/` : films muets de chaque jeu : `_hd` (AV1, 2560 × 1440, grands écrans), sans suffixe (H.264, 1920 × 1080), `_c` (carré, téléphones), `_m` (1280 × 720, encadrés d'accueil), `_s` (vignette de l'index), première image
  du film (`.webp`), logotype (`_titre.webp`), image de partage (`_partage.jpg`).
- `jeux/index.html` : l'adresse courte https://bukalab.org/jeux/, qui renvoie vers l'onglet.

Crédits : scan 3D « Tortoise » par sproutdemo (CC BY 4.0) pour la tortue ; données IGN, Licence Ouverte,
pour la vallée du Reginu. Le détail et les sources scientifiques sont dans la fiche d'espèce de chaque jeu.

## Prévisualisation locale

Les images sont dans `assets/cartes/` après le build. Prévisualisation (recommandé) :

```text
py -m http.server 8080 --directory bukalab_site
```

Puis ouvrir :

- Accueil : http://localhost:8080/
- Cartographie : http://localhost:8080/#cartographie
- Lien direct France 2025 : http://localhost:8080/#cartographie?carte=france-climat-2025

## Publication

Déployer le dossier `bukalab_site/` entier (Netlify, GitHub Pages, OVH, etc.).

Lien à coller sur LinkedIn : `https://votre-domaine.fr/#cartographie?carte=france-climat-2025`
