/* Accueil : tout le labo, rangé par domaine (cartes, films, outils, jeux, cours). */
(() => {
  const lanesEl = document.getElementById("li-lanes");
  if (!lanesEl) return;
  const tr = (k) => (window.BukaLabI18n ? window.BukaLabI18n.t(k) : k);
  const en = () => window.BukaLabI18n?.lang === "en";
  const f = (o, n) => (en() && o[n + "En"]) || o[n] || "";
  const DOMAINS = ["climat", "bio", "risques", "societe", "stats"];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // courbe de Gauss pour la vignette du cours
  const bell = (() => {
    let d = "";
    for (let i = 0; i <= 60; i++) {
      const z = -3.2 + (6.4 * i) / 60, x = 10 + (180 * i) / 60, y = 125 - 100 * Math.exp(-z * z / 2);
      d += (i ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1);
    }
    return `<svg class="li-bell" viewBox="0 0 200 141" aria-hidden="true"><path class="li-bell-axis" d="M10,125H190M100,125V18"/><path class="li-bell-curve" d="${d}"/><path class="li-bell-tail" d="${d}"/></svg>`;
  })();

  const items = () => [
    ...(window.BUKALAB_CARTO || []).map((c) => ({ type: "map", domain: c.domain, coord: c.coord, thumb: c.thumb, title: f(c, "title"), open: () => window.BukaLabCarto?.open(c.id) })),
    ...(window.BUKALAB_VIDEOS || []).map((v) => ({ type: "film", domain: v.domain, coord: v.coord, thumb: v.poster, title: f(v, "title"), open: () => window.BukaLabFilms?.open(v.id) })),
    ...(window.BUKALAB_TOOLS || []).map((t) => ({ type: "tool", domain: t.domain, coord: t.coord, thumb: t.thumb, title: tr(t.key + ".title"), open: () => { window.BukaLab?.showPanel("outils"); window.BukaLabTools?.open(t.id); } })),
    ...(window.BUKALAB_GAMES || []).map((g) => ({ type: "game", domain: g.domain, coord: g.coord, thumb: `assets/jeux/${g.id}_s.webp?v=20261224`, film: `assets/jeux/${g.id}_s.mp4?v=20261224`, title: tr(`games.${g.id}.index`), open: () => { location.href = g.url; } })),
    { type: "course", domain: "stats", coord: "μ = 0 · σ = 1", title: tr("idx.cours"), open: () => window.BukaLab?.showPanel("cours") },
  ];

  function render() {
    const all = items();
    lanesEl.innerHTML = "";
    DOMAINS.forEach((dom, i) => {
      const list = all.filter((x) => x.domain === dom);
      if (!list.length) return;
      const lane = document.createElement("div");
      lane.className = "li-lane";
      lane.style.setProperty("--i", i);
      lane.innerHTML = `<header><span class="li-num">0${i + 1}</span><h3>${tr("dom." + dom)}</h3><span class="li-n">n=${list.length}</span></header>`;
      list.forEach((it) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "li-card";
        b.innerHTML = `<span class="li-fig">${it.thumb ? `<img src="${it.thumb}" alt="" loading="lazy" decoding="async">` : bell}<span class="li-scan"></span></span>
          <span class="li-type">${tr("type." + it.type)}</span><span class="li-title">${it.title}</span><span class="li-coord">${it.coord || ""}</span>`;
        b.addEventListener("click", it.open);
        if (it.film && !reduce) {
          const v = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "none" });
          v.addEventListener("playing", () => v.classList.add("on"));
          b.querySelector(".li-fig").insertBefore(v, b.querySelector(".li-scan"));
          b.addEventListener("pointerenter", (e) => { if (e.pointerType === "touch") return; if (!v.src) v.src = it.film; v.play().catch(() => {}); });
          b.addEventListener("pointerleave", () => { v.pause(); v.classList.remove("on"); });
        }
        if (!reduce) {
          b.addEventListener("pointermove", (e) => {
            const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
            b.style.setProperty("--ry", (x * 10).toFixed(2) + "deg");
            b.style.setProperty("--rx", (-y * 10).toFixed(2) + "deg");
          });
          b.addEventListener("pointerleave", () => { b.style.removeProperty("--rx"); b.style.removeProperty("--ry"); });
        }
        lane.appendChild(b);
      });
      lanesEl.appendChild(lane);
    });
    const meta = document.getElementById("li-meta");
    if (meta) meta.textContent = tr("home.index.meta").replace("{n}", all.length).replace("{d}", lanesEl.children.length);
    reveal();
  }

  let io;
  function reveal() {
    const lanes = lanesEl.querySelectorAll(".li-lane");
    if (reduce || !("IntersectionObserver" in window)) { lanes.forEach((l) => l.classList.add("is-in")); return; }
    io?.disconnect();
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0.15 });
    lanes.forEach((l) => io.observe(l));
  }

  render();
  window.addEventListener("bukalab-lang", render);
})();
