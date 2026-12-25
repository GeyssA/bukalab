/* Jeux : les deux encadrés de l'accueil et l'onglet Jeux (du ciel de Filanciu au sol de Cuppulata).
   Les jeux eux-mêmes sont des pages autonomes : jeux/filanciu/ et jeux/cuppulata/.
   Films dans assets/jeux/ : <jeu>_hd.mp4 (AV1, 2560 x 1440), <jeu>.mp4 (H.264, 1920 x 1080), _c (carré, téléphones),
   _m (1280 x 720, encadrés d'accueil), _s (vignette de l'index) ; images fixes en .webp. Changer FILMS à chaque nouveau montage. */
window.BUKALAB_GAMES = [
  { id: "filanciu", url: "jeux/filanciu/", domain: "bio", coord: "42.60°N · 8.98°E",
    mois: ["fevrier", "avril", "mai", "juin", "aout", "novembre"], temps: [0, 2.167, 4.3, 6.5, 8.5] },
  { id: "cuppulata", url: "jeux/cuppulata/", domain: "bio", coord: "42.15°N · 9.10°E",
    mois: ["mars", "mai", "juin", "juillet", "aout", "septembre", "novembre"], temps: [0, 2.333, 4.267, 6.067, 8, 9.933] },
];

(() => {
  const JEUX = window.BUKALAB_GAMES;
  const tr = (k) => (window.BukaLabI18n ? window.BukaLabI18n.t(k) : k);
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const survol = window.matchMedia("(hover: hover)").matches;
  const FILMS = "20261224";

  /* Le film suit la taille réelle du cadre, en pixels d'écran : jamais plus léger que ce que l'œil peut voir, jamais plus lourd. */
  const AV1 = 'video/mp4; codecs="av01.0.12M.10"';
  let hd = document.createElement("video").canPlayType(AV1) === "probably";
  if (hd && navigator.mediaCapabilities?.decodingInfo) {
    navigator.mediaCapabilities.decodingInfo({ type: "file", video: { contentType: AV1, width: 2560, height: 1440, bitrate: 9e6, framerate: 30 } })
      .then((r) => { hd = r.supported && r.smooth; }).catch(() => {});
  }
  function variante(v) {
    const b = v.parentElement.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (navigator.connection?.saveData) return "_s";
    if (b.width < b.height * 1.2 && b.width < 700) return "_c";
    const large = Math.max(b.width, (b.height * 16) / 9) * dpr;
    if (v.closest("[data-gx]")) return "_m";
    return large > 2050 && hd && Math.min(window.innerWidth, window.innerHeight) >= 500 ? "_hd" : "";
  }
  function charge(v, id) {
    const x = variante(v), url = (s) => `assets/jeux/${id}${s}.mp4?v=${FILMS}`;
    v.classList.toggle("carre", x === "_c");
    if (x === "_hd") v.addEventListener("error", () => { const t = v.currentTime; v.src = url(""); v.currentTime = t; v.play().catch(() => {}); }, { once: true });
    v.src = url(x);
  }

  // Partie en cours, lue dans la mémoire du navigateur (les jeux sont servis par le même site).
  function enCours(j) {
    try {
      if (j.id === "filanciu") return j.mois[Math.min(j.mois.length - 1, +(localStorage.filanciu || 0))] && +localStorage.filanciu > 0 ? j.mois[Math.min(j.mois.length - 1, +localStorage.filanciu)] : null;
      const q = JSON.parse(localStorage.getItem("cuppulata-partie"));
      return q && q.i > 0 ? j.mois[q.i] : null;
    } catch { return null; }
  }
  const mot = (j) => { const m = enCours(j); return m ? tr("games.resume").replace("{m}", tr("month." + m)) : tr("games.play"); };

  function joue(v, id) {
    if (!v.getAttribute("src")) charge(v, id);
    const p = v.play();
    if (p) p.catch(() => {});
  }
  const visible = (v) => v.addEventListener("playing", () => v.classList.add("on"));

  /* ---- Accueil : au survol, l'encadré s'élargit et son film démarre. Sans souris : quand il est à l'écran. ---- */
  document.querySelectorAll("[data-gx]").forEach((a) => {
    const id = a.dataset.gx, v = a.querySelector("video");
    visible(v);
    if (survol) {
      const go = () => joue(v, id), stop = () => { v.pause(); v.classList.remove("on"); };
      a.addEventListener("pointerenter", go);
      a.addEventListener("focus", go);
      a.addEventListener("pointerleave", stop);
      a.addEventListener("blur", stop);
    } else if (!calme && "IntersectionObserver" in window) {
      new IntersectionObserver((es) => es.forEach((e) => (e.intersectionRatio > 0.7 ? joue(v, id) : v.pause())), { threshold: [0, 0.7, 1] }).observe(a);
    }
  });

  /* ---- Onglet : un film plein cadre par jeu, ses moments servent de chapitres. ---- */
  const sections = [...document.querySelectorAll(".jx-s")].map((el) => {
    const j = JEUX.find((x) => x.id === el.dataset.jeu), v = el.querySelector("video"), ol = el.querySelector(".jx-ch"), pause = el.querySelector(".jx-pause");
    const s = { el, j, v, ol, pause, vu: false, arret: calme, k: -1 };
    visible(v);
    j.temps.forEach((t, i) => {
      const li = document.createElement("li");
      li.innerHTML = `<button type="button"><i></i><b></b><span></span></button>`;
      li.firstChild.addEventListener("click", () => {
        const va = () => { v.currentTime = t + 0.02; if (s.arret) v.classList.add("on"); };
        if (v.readyState > 0) va(); else { v.addEventListener("loadedmetadata", va, { once: true }); if (!v.getAttribute("src")) charge(v, j.id); v.load(); }
        if (!s.arret) joue(v, j.id);
        marque(s, i, 0);
      });
      ol.append(li);
    });
    pause.addEventListener("click", () => { s.arret = !s.arret; if (s.arret) v.pause(); else joue(v, j.id); etat(s); });
    v.addEventListener("seeked", () => { if (s.arret) avance(s); });
    return s;
  });

  function marque(s, i, f) {
    const L = s.ol.children;
    if (s.k !== i) { s.k = i; [...L].forEach((li, n) => { li.classList.toggle("on", n === i); li.firstChild.setAttribute("aria-current", n === i ? "true" : "false"); }); }
    L[i]?.style.setProperty("--f", f.toFixed(3));
  }
  function avance(s) {
    const T = s.j.temps, t = s.v.currentTime, d = s.v.duration || T[T.length - 1] + 2;
    let i = 0;
    while (i < T.length - 1 && t >= T[i + 1] - 0.01) i++;
    marque(s, i, Math.min(1, (t - T[i]) / ((T[i + 1] ?? d) - T[i])));
  }
  function etat(s) {
    s.pause.textContent = tr(s.arret ? "games.film.play" : "games.film.pause");
    s.pause.setAttribute("aria-pressed", s.arret ? "true" : "false");
  }

  /* Altimètre : de 300 m à 5 cm, échelle logarithmique, au fil du défilement. */
  const alti = document.querySelector(".jx-alti"), val = alti?.querySelector("output"), panneau = document.querySelector('[data-panel="jeux"]');
  const HAUT = 300, BAS = 0.05, L0 = Math.log(HAUT / BAS);
  const ecrit = (h) => {
    const n = (x, d) => x.toLocaleString(document.documentElement.lang || "fr", { minimumFractionDigits: d, maximumFractionDigits: d });
    return h >= 10 ? n(h, 0) + " m" : h >= 1 ? n(h, 1) + " m" : n(Math.max(5, h * 100), 0) + " cm";
  };
  if (alti) [300, 100, 30, 10, 3, 1, 0.3, 0.05].forEach((h) => {
    const t = document.createElement("i");
    t.style.top = (Math.log(HAUT / h) / L0) * 100 + "%";
    alti.querySelector(".jx-regle").append(t);
  });
  const tete = () => document.querySelector(".site-header").offsetHeight;
  const haut = (el) => el.getBoundingClientRect().top + window.scrollY;
  function altitude() {
    if (!alti || !sections[1]) return;
    const a = haut(sections[0].el), b = haut(sections[1].el) - tete(), p = Math.max(0, Math.min(1, (window.scrollY - a) / Math.max(1, b - a)));
    alti.style.setProperty("--p", p.toFixed(4));
    val.textContent = ecrit(HAUT * Math.exp(-L0 * p));
    alti.querySelectorAll("button").forEach((x, i) => x.classList.toggle("on", (p > 0.5) === !!i));
  }
  alti?.querySelectorAll("button").forEach((x, i) => x.addEventListener("click", () => {
    window.scrollTo({ top: i ? haut(sections[1].el) - tete() : 0, behavior: calme ? "auto" : "smooth" });
  }));

  let raf = 0;
  function boucle() {
    raf = 0;
    if (!panneau.classList.contains("is-active")) return;
    altitude();
    let encore = false;
    sections.forEach((s) => { if (!s.v.paused) { avance(s); encore = true; } });
    if (encore) raf = requestAnimationFrame(boucle);
  }
  const relance = () => { if (!raf) raf = requestAnimationFrame(boucle); };
  window.addEventListener("scroll", relance, { passive: true });
  window.addEventListener("resize", relance);

  function regarde() {
    const actif = panneau.classList.contains("is-active");
    sections.forEach((s) => { if (actif && s.vu && !s.arret && !document.hidden) joue(s.v, s.j.id); else s.v.pause(); });
    relance();
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => { es.forEach((e) => (sections.find((s) => s.el === e.target).vu = e.intersectionRatio > 0.35)); regarde(); }, { threshold: [0, 0.35, 0.6] });
    sections.forEach((s) => { io.observe(s.el); s.v.addEventListener("play", relance); });
  }
  document.addEventListener("visibilitychange", regarde);
  window.addEventListener("bukalab-panel", regarde);

  function textes() {
    sections.forEach((s) => {
      [...s.ol.children].forEach((li, i) => {
        li.querySelector("b").textContent = tr(`games.${s.j.id}.${i + 1}.t`);
        li.querySelector("span").textContent = tr(`games.${s.j.id}.${i + 1}.d`);
      });
      etat(s);
    });
    document.querySelectorAll("[data-jeu-go]").forEach((el) => { el.textContent = mot(JEUX.find((j) => j.id === el.dataset.jeuGo)); });
    altitude();
  }
  textes();
  window.addEventListener("bukalab-lang", textes);
  window.addEventListener("pageshow", textes); // retour depuis un jeu : la partie a pu avancer
})();
