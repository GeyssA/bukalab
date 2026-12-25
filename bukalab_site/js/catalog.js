window.BUKALAB_CARTO = [
  {
    "id": "france-climat-2025",
    "domain": "climat",
    "coord": "46.60°N · 2.40°E",
    "title": "Température et précipitations annuelles — France, 2025",
    "titleEn": "Annual temperature and precipitation — France, 2025",
    "subtitle": "Synthèse bivariée ERA5-Land · seuils fixes (quartiles 2025)",
    "subtitleEn": "Bivariate ERA5-Land summary · fixed thresholds (2025 quartiles)",
    "image": "assets/cartes/france_climat_2025.png",
    "pdf": "assets/cartes/france_climat_2025.pdf",
    "thumb": "assets/cartes/france_climat_2025_thumb.jpg",
    "width": 4962,
    "height": 3507,
    "year": 2025,
    "tags": [
      "climat",
      "France"
    ],
    "tagsEn": [
      "climate",
      "France"
    ]
  },
  {
    "id": "corse-herpeto-2025",
    "domain": "bio",
    "coord": "42.15°N · 9.10°E",
    "title": "Amphibiens et reptiles de Corse",
    "titleEn": "Amphibians and reptiles of Corsica",
    "subtitle": "État des connaissances 2000-2026 · richesse spécifique, statuts et phénologie des 18 espèces",
    "subtitleEn": "State of knowledge 2000–2026 · species richness, status and phenology of 18 species",
    "image": "assets/cartes/corse_herpeto_2025.png",
    "pdf": "assets/cartes/corse_herpeto_2025.pdf",
    "thumb": "assets/cartes/corse_herpeto_2025_thumb.jpg",
    "width": 4961,
    "height": 3508,
    "year": 2026,
    "tags": [
      "faune",
      "Corse"
    ],
    "tagsEn": [
      "wildlife",
      "Corsica"
    ]
  }
];

/* Outils interactifs : titres et sous-titres dans js/i18n.js (clé + .title / .sub / .src). */
window.BUKALAB_TOOLS = [
  {
    id: "facture-energie",
    key: "tools.energy",
    url: "outils/facture-energie/",
    thumb: "assets/outils/facture-energie_thumb.jpg?v=20261225b",

    domain: "societe",
    coord: "46.60°N · 2.40°E",
    tags: ["énergie", "pouvoir d’achat", "France"],
    tagsEn: ["energy", "cost of living", "France"]
  },
  {
    id: "voie-lactee",
    key: "tools.sky",
    url: "outils/voie-lactee/",
    thumb: "assets/outils/voie-lactee_thumb.jpg",

    domain: "societe",
    coord: "50.50°N · 4.47°E",
    tags: ["ciel nocturne", "Belgique"],
    tagsEn: ["night sky", "Belgium"]
  },
  {
    id: "soleil-bonheur",
    key: "tools.sun",
    url: "outils/soleil-bonheur/",
    thumb: "assets/outils/soleil-bonheur_thumb.jpg",

    domain: "societe",
    coord: "52.00°N · 10.00°E",
    tags: ["société", "climat", "Europe"],
    tagsEn: ["society", "climate", "Europe"]
  },
  {
    id: "erosion-corse",
    key: "tools.erosion",
    url: "outils/erosion-corse/",
    thumb: "assets/outils/erosion-corse_thumb.jpg",

    domain: "risques",
    coord: "42.15°N · 9.10°E",
    tags: ["littoral", "Corse"],
    tagsEn: ["coast", "Corsica"]
  }
];
