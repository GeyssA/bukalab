// Page Cours : le labo, une expérience interactive par chapitre (Décrire, Hasard, Lois, Conclure).
// Tout est dessiné en SVG ; les textes FR/EN sont ici et la page se reconstruit au changement de langue.
(() => {
  const root = document.getElementById("lab");
  if (!root) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const C = {
    ink: "#24303f", muted: "#5c6570", terra: "#c46a45", terraDark: "#8a3e24", terraSoft: "#f2cdbb",
    teal: "#1e5b63", tealSoft: "#d3e3e2", rule: "#e4d5c0", sand: "#ece3d5", paper: "#fffcf7",
  };

  /* ---------- Textes ---------- */
  const T = {
    fr: {
      kicker: "Le labo",
      intro: "Une expérience par chapitre. Tirez, bougez, comparez.",
      "tab.describe": "Décrire", "tab.chance": "Hasard", "tab.laws": "Lois", "tab.infer": "Conclure",
      "d.title": "Moyenne ou médiane ?",
      "d.sym": "Symétrique", "d.skew": "Asymétrique", "d.bi": "Deux groupes",
      "d.n": "Taille de l’échantillon n",
      "d.new": "Nouvel échantillon", "d.extreme": "+ Valeur extrême",
      "d.mean": "moyenne", "d.median": "médiane", "d.sd": "± 1 écart-type",
      "d.read": "Moyenne {m} · Médiane {me} · Écart-type {s} · n = {n}",
      "d.hint.sym": "Distribution symétrique : moyenne et médiane se confondent.",
      "d.hint.skew": "La queue de droite tire la moyenne vers le haut ; la médiane résiste.",
      "d.hint.bi": "Deux groupes : ni la moyenne ni la médiane ne décrivent un individu typique.",
      "d.hint.extreme": "Avec {k} valeur(s) extrême(s), la moyenne s’est déplacée de {dm}, la médiane de {dme}.",
      "b.title": "Test positif : suis-je malade ?",
      "b.prev": "Prévalence", "b.sens": "Sensibilité", "b.spec": "Spécificité",
      "b.tp": "Malades, test +", "b.fn": "Malades, test −", "b.fp": "Sains, test +", "b.tn": "Sains, test −",
      "b.read": "de chances d’être réellement malade avec un test positif",
      "b.sub": "{tp} vrais positifs pour {fp} faux positifs, sur 1 000 personnes testées.",
      "b.hint": "C’est la formule de Bayes : quand la maladie est rare, les faux positifs dominent, même avec un bon test.",
      "l.title": "La forme des lois",
      "l.normal": "Normale", "l.binom": "Binomiale", "l.poisson": "Poisson",
      "l.mu": "Moyenne μ", "l.sigma": "Écart-type σ", "l.k": "Intervalle ± k σ",
      "l.n": "Nombre d’essais n", "l.p": "Probabilité de succès p", "l.lambda": "Intensité λ",
      "l.approx": "Superposer la loi normale",
      "l.read.normal": "P(μ − {k}σ < X < μ + {k}σ) = {p}",
      "l.read.binom": "E(X) = np = {m} · Var(X) = np(1 − p) = {v}",
      "l.read.poisson": "E(X) = Var(X) = λ = {l}",
      "l.hint.normal": "Repères : 68,3 % des valeurs à ± 1σ, 95 % à ± 1,96σ, 99,7 % à ± 3σ.",
      "l.hint.binom": "Quand n grandit, la binomiale prend la forme d’une cloche : c’est l’approximation normale.",
      "l.hint.poisson": "Pour compter des événements rares. Plus λ grandit, plus la loi devient symétrique.",
      "c.title": "Que veut dire « 95 % de confiance » ?",
      "c.n": "Taille de chaque échantillon n", "c.level": "Niveau de confiance",
      "c.draw": "Tirer 40 échantillons",
      "c.read": "{h} intervalles sur 40 contiennent la vraie moyenne μ",
      "c.total": "Au total : {H} sur {N} ({p})",
      "c.hint": "Le niveau de confiance décrit la méthode : à long terme, {lvl} des intervalles contiennent μ. Un intervalle donné le contient, ou pas.",
      "c.note": "Population normale, μ = 100, σ = 15 (σ supposé connu).",
    },
    en: {
      kicker: "The lab",
      intro: "One experiment per chapter. Draw, move, compare.",
      "tab.describe": "Describe", "tab.chance": "Chance", "tab.laws": "Distributions", "tab.infer": "Infer",
      "d.title": "Mean or median?",
      "d.sym": "Symmetric", "d.skew": "Skewed", "d.bi": "Two groups",
      "d.n": "Sample size n",
      "d.new": "New sample", "d.extreme": "+ Extreme value",
      "d.mean": "mean", "d.median": "median", "d.sd": "± 1 standard deviation",
      "d.read": "Mean {m} · Median {me} · SD {s} · n = {n}",
      "d.hint.sym": "Symmetric distribution: mean and median coincide.",
      "d.hint.skew": "The right tail pulls the mean up; the median holds.",
      "d.hint.bi": "Two groups: neither the mean nor the median describes a typical individual.",
      "d.hint.extreme": "With {k} extreme value(s), the mean moved by {dm}, the median by {dme}.",
      "b.title": "A positive test: am I ill?",
      "b.prev": "Prevalence", "b.sens": "Sensitivity", "b.spec": "Specificity",
      "b.tp": "Ill, test +", "b.fn": "Ill, test −", "b.fp": "Healthy, test +", "b.tn": "Healthy, test −",
      "b.read": "chance of actually being ill after a positive test",
      "b.sub": "{tp} true positives for {fp} false positives, out of 1,000 people tested.",
      "b.hint": "That is Bayes’ theorem: when a disease is rare, false positives dominate, even with a good test.",
      "l.title": "The shape of distributions",
      "l.normal": "Normal", "l.binom": "Binomial", "l.poisson": "Poisson",
      "l.mu": "Mean μ", "l.sigma": "Standard deviation σ", "l.k": "Interval ± k σ",
      "l.n": "Number of trials n", "l.p": "Probability of success p", "l.lambda": "Rate λ",
      "l.approx": "Overlay the normal distribution",
      "l.read.normal": "P(μ − {k}σ < X < μ + {k}σ) = {p}",
      "l.read.binom": "E(X) = np = {m} · Var(X) = np(1 − p) = {v}",
      "l.read.poisson": "E(X) = Var(X) = λ = {l}",
      "l.hint.normal": "Rules of thumb: 68.3% of values within ± 1σ, 95% within ± 1.96σ, 99.7% within ± 3σ.",
      "l.hint.binom": "As n grows, the binomial takes a bell shape: that is the normal approximation.",
      "l.hint.poisson": "For counting rare events. The larger λ, the more symmetric it gets.",
      "c.title": "What does “95% confidence” mean?",
      "c.n": "Size of each sample n", "c.level": "Confidence level",
      "c.draw": "Draw 40 samples",
      "c.read": "{h} intervals out of 40 contain the true mean μ",
      "c.total": "Overall: {H} out of {N} ({p})",
      "c.hint": "The confidence level describes the method: in the long run, {lvl} of intervals contain μ. Any given interval either contains it or not.",
      "c.note": "Normal population, μ = 100, σ = 15 (σ assumed known).",
    },
  };
  const lang = () => (window.BukaLabI18n && window.BukaLabI18n.lang === "en" ? "en" : "fr");
  const t = (k, vars) => {
    let s = (T[lang()] && T[lang()][k]) || T.fr[k] || k;
    if (vars) for (const [a, b] of Object.entries(vars)) s = s.split(`{${a}}`).join(b);
    return s;
  };
  const fmt = (v, d = 1) => {
    const s = Number(v).toFixed(d);
    return lang() === "en" ? s : s.replace(".", ",");
  };
  const pct = (v, d = 1) => fmt(v * 100, d) + (lang() === "en" ? "%" : " %");

  /* ---------- Outils ---------- */
  function svg(tag, attrs = {}, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  }
  function h(tag, attrs = {}, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs) {
      if (k === "class") e.className = attrs[k];
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    for (const c of kids) if (c != null) e.append(c);
    return e;
  }
  function tween(ms, fn) {
    if (reduce) { fn(1); return; }
    const t0 = performance.now();
    const step = (now) => {
      // l'horodatage d'une image peut précéder t0 : on borne à [0, 1] pour ne pas extrapoler
      const p = Math.min(1, Math.max(0, (now - t0) / ms)), e = 1 - Math.pow(1 - p, 3);
      fn(e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const lerp = (a, b, e) => a + (b - a) * e;
  const randn = () => {
    let u = 0, v = 0;
    while (!u) u = Math.random();
    while (!v) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const erf = (x) => {
    const s = Math.sign(x), a = Math.abs(x), q = 1 / (1 + 0.3275911 * a);
    const y = 1 - (((((1.061405429 * q - 1.453152027) * q) + 1.421413741) * q - 0.284496736) * q + 0.254829592) * q * Math.exp(-a * a);
    return s * y;
  };
  const normPdf = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));

  function slider(label, { min, max, step, value, format, onInput }) {
    const out = h("strong");
    const inp = h("input", { type: "range", min, max, step, value });
    const upd = () => { out.textContent = format(+inp.value); onInput(+inp.value); };
    inp.addEventListener("input", upd);
    out.textContent = format(+value);
    return h("label", { class: "lab-slider" }, h("span", {}, label, " ", out), inp);
  }
  function seg(options, value, onChange, cls = "") {
    const wrap = h("div", { class: "lab-seg " + cls, role: "group" });
    for (const [v, l] of options) {
      const b = h("button", { type: "button", "aria-pressed": String(v === value) }, l);
      b.addEventListener("click", () => {
        wrap.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        onChange(v);
      });
      wrap.append(b);
    }
    return wrap;
  }
  function axisX(g, x0, x1, y, ticks, sx, label = (v) => fmt(v, 0)) {
    svg("line", { x1: x0, x2: x1, y1: y, y2: y, class: "lab-axis" }, g);
    for (const v of ticks) {
      const x = sx(v);
      svg("line", { x1: x, x2: x, y1: y, y2: y + 4, class: "lab-axis" }, g);
      svg("text", { x, y: y + 15, "text-anchor": "middle" }, g).textContent = label(v);
    }
  }

  /* ---------- 1. Décrire : moyenne ou médiane ---------- */
  const D1 = { shape: "skew", n: 150, data: [], extra: 0, base: null, shown: null };
  function sampleOne(shape) {
    for (;;) {
      let v;
      if (shape === "sym") v = 50 + 12 * randn();
      else if (shape === "skew") v = 16 + Math.exp(2.85 + 0.55 * randn());
      else v = Math.random() < 0.55 ? 33 + 6 * randn() : 70 + 7 * randn();
      if (v >= 0 && v <= 100) return v;
    }
  }
  function describeStats(data) {
    const a = [...data].sort((x, y) => x - y), n = a.length;
    const q = (p) => { const i = (n - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); };
    const mean = a.reduce((s, v) => s + v, 0) / n;
    const sd = Math.sqrt(a.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1));
    const q1 = q(0.25), med = q(0.5), q3 = q(0.75), iqr = q3 - q1;
    const lo = a.find((v) => v >= q1 - 1.5 * iqr), hi = [...a].reverse().find((v) => v <= q3 + 1.5 * iqr);
    const out = a.filter((v) => v < lo || v > hi);
    const bins = new Array(25).fill(0);
    for (const v of a) bins[Math.min(24, Math.floor(v / 4))]++;
    return { n, mean, sd, q1, med, q3, lo, hi, out, bins };
  }
  function buildDescribe(pane) {
    const W = 460, X0 = 30, X1 = 440, YB = 168, YT = 46;
    const sx = (v) => X0 + (v / 100) * (X1 - X0);
    const box = svg("svg", { viewBox: `0 0 ${W} 250`, class: "lab-svg", role: "img", "aria-label": t("d.title") });
    const band = svg("rect", { y: YT - 6, height: YB - YT + 6, fill: C.terra, opacity: 0.08 }, box);
    const bars = svg("g", {}, box);
    const rects = Array.from({ length: 25 }, (_, i) => svg("rect", { x: sx(i * 4) + 1, width: sx(4) - sx(0) - 2, y: YB, height: 0, rx: 2, fill: C.terraSoft }, bars));
    svg("line", { x1: X0, x2: X1, y1: YB, y2: YB, class: "lab-axis" }, box);
    // boîte à moustaches
    const bx = svg("g", {}, box), BY = 196;
    const whisk = svg("line", { y1: BY, y2: BY, stroke: C.ink, "stroke-width": 1.3 }, bx);
    const capL = svg("line", { y1: BY - 6, y2: BY + 6, stroke: C.ink, "stroke-width": 1.3 }, bx);
    const capR = svg("line", { y1: BY - 6, y2: BY + 6, stroke: C.ink, "stroke-width": 1.3 }, bx);
    const iqr = svg("rect", { y: BY - 9, height: 18, rx: 3, fill: C.paper, stroke: C.ink, "stroke-width": 1.3 }, bx);
    const medTick = svg("line", { y1: BY - 9, y2: BY + 9, stroke: C.teal, "stroke-width": 2.4 }, bx);
    const outG = svg("g", {}, bx);
    // moyenne et médiane
    const meanL = svg("line", { y1: 30, y2: BY + 12, stroke: C.terra, "stroke-width": 2.2 }, box);
    const medL = svg("line", { y1: 30, y2: BY + 12, stroke: C.teal, "stroke-width": 2.2, "stroke-dasharray": "5 4" }, box);
    const meanT = svg("text", { y: 24, class: "lab-tag", fill: C.terraDark }, box);
    const medT = svg("text", { y: 24, class: "lab-tag", fill: C.teal }, box);
    axisX(svg("g", {}, box), X0, X1, 222, [0, 20, 40, 60, 80, 100], sx);

    const read = h("p", { class: "lab-read" }), hint = h("p", { class: "lab-hint" });
    function render(s) {
      const ymax = Math.max(...s.bins, 1);
      rects.forEach((r, i) => { const hh = (s.bins[i] / ymax) * (YB - YT); r.setAttribute("y", YB - hh); r.setAttribute("height", hh); });
      band.setAttribute("x", sx(Math.max(0, s.mean - s.sd))); band.setAttribute("width", sx(Math.min(100, s.mean + s.sd)) - sx(Math.max(0, s.mean - s.sd)));
      whisk.setAttribute("x1", sx(s.lo)); whisk.setAttribute("x2", sx(s.hi));
      capL.setAttribute("x1", sx(s.lo)); capL.setAttribute("x2", sx(s.lo));
      capR.setAttribute("x1", sx(s.hi)); capR.setAttribute("x2", sx(s.hi));
      iqr.setAttribute("x", sx(s.q1)); iqr.setAttribute("width", Math.max(1, sx(s.q3) - sx(s.q1)));
      medTick.setAttribute("x1", sx(s.med)); medTick.setAttribute("x2", sx(s.med));
      const mx = sx(s.mean), dx = sx(s.med);
      meanL.setAttribute("x1", mx); meanL.setAttribute("x2", mx);
      medL.setAttribute("x1", dx); medL.setAttribute("x2", dx);
      // l'étiquette de la ligne de gauche part vers la gauche, l'autre vers la droite
      const meanLeft = mx <= dx;
      meanT.setAttribute("x", mx + (meanLeft ? -5 : 5)); meanT.setAttribute("text-anchor", meanLeft ? "end" : "start");
      medT.setAttribute("x", dx + (meanLeft ? 5 : -5)); medT.setAttribute("text-anchor", meanLeft ? "start" : "end");
      meanT.textContent = `${t("d.mean")} ${fmt(s.mean)}`;
      medT.textContent = `${t("d.median")} ${fmt(s.med)}`;
    }
    function update(animate = true) {
      const next = describeStats(D1.data), prev = D1.shown;
      outG.replaceChildren();
      for (const v of next.out) svg("circle", { cx: sx(v), cy: BY, r: 3, fill: "none", stroke: C.ink, "stroke-width": 1.2 }, outG);
      if (!prev || !animate) { render(next); D1.shown = next; }
      else tween(550, (e) => {
        const mix = {};
        for (const k of ["mean", "sd", "q1", "med", "q3", "lo", "hi"]) mix[k] = lerp(prev[k], next[k], e);
        const pm = Math.max(...prev.bins, 1), nm = Math.max(...next.bins, 1);
        mix.bins = next.bins.map((b, i) => lerp(prev.bins[i] / pm, b / nm, e));
        render(mix); D1.shown = { ...next };
      });
      D1.shown = next;
      read.textContent = t("d.read", { m: fmt(next.mean), me: fmt(next.med), s: fmt(next.sd), n: next.n });
      if (D1.extra && D1.base) {
        hint.textContent = t("d.hint.extreme", { k: D1.extra, dm: fmt(Math.abs(next.mean - D1.base.mean)), dme: fmt(Math.abs(next.med - D1.base.med)) });
      } else hint.textContent = t("d.hint." + D1.shape);
    }
    function regen() {
      D1.data = Array.from({ length: D1.n }, () => sampleOne(D1.shape));
      D1.extra = 0; D1.base = describeStats(D1.data);
      update();
    }
    if (!D1.data.length) { D1.data = Array.from({ length: D1.n }, () => sampleOne(D1.shape)); D1.base = describeStats(D1.data); }

    const controls = h("div", { class: "lab-controls" },
      seg([["sym", t("d.sym")], ["skew", t("d.skew")], ["bi", t("d.bi")]], D1.shape, (v) => { D1.shape = v; regen(); }),
      slider(t("d.n"), { min: 20, max: 400, step: 10, value: D1.n, format: (v) => v, onInput: (v) => { D1.n = v; regen(); } }),
      h("div", { class: "lab-row" },
        h("button", { type: "button", class: "lab-btn lab-btn--solid", onclick: regen }, t("d.new")),
        h("button", { type: "button", class: "lab-btn", onclick: () => { D1.data.push(96 + Math.random() * 4); D1.extra++; update(); } }, t("d.extreme")),
      ),
    );
    const legend = h("div", { class: "lab-legend" },
      h("span", {}, h("i", { style: `background:${C.terra}` }), t("d.mean")),
      h("span", {}, h("i", { style: `background:${C.teal}` }), t("d.median")),
      h("span", {}, h("i", { style: `background:${C.terra};opacity:.25` }), t("d.sd")),
    );
    pane.append(h("h3", { class: "lab-title" }, t("d.title")), box, legend, read, hint, controls);
    D1.shown = null; update(false);
  }

  /* ---------- 2. Hasard : test positif, formule de Bayes ---------- */
  const B = { prev: 0.02, sens: 0.95, spec: 0.95 };
  function buildBayes(pane) {
    const COLS = 40, ROWS = 25, CELL = 10.6, OX = 18, OY = 8;
    const box = svg("svg", { viewBox: `0 0 460 ${OY * 2 + ROWS * CELL}`, class: "lab-svg", role: "img", "aria-label": t("b.title") });
    const dots = [];
    for (let i = 0; i < COLS * ROWS; i++) {
      const c = Math.floor(i / ROWS), r = i % ROWS;
      dots.push(svg("circle", { cx: OX + c * CELL + CELL / 2, cy: OY + r * CELL + CELL / 2, r: 3.6, class: "lab-dot" }, box));
    }
    const big = h("strong", { class: "lab-big" });
    const read = h("p", { class: "lab-read lab-read--big" }, big, " ", h("span", {}, t("b.read")));
    const sub = h("p", { class: "lab-sub" });
    const counts = {};
    const chip = (k, fill, stroke) => { counts[k] = h("b"); return h("span", {}, h("i", { style: `background:${fill};border-color:${stroke}` }), t("b." + k), " ", counts[k]); };
    const legend = h("div", { class: "lab-legend" },
      chip("tp", C.terra, C.terra), chip("fn", C.paper, C.terra), chip("fp", C.teal, C.teal), chip("tn", C.sand, C.sand));
    function update() {
      const sick = Math.round(B.prev * 1000), tp = Math.round(B.sens * sick), fn = sick - tp;
      const fp = Math.round((1 - B.spec) * (1000 - sick)), tn = 1000 - sick - fp;
      const style = [[tp, C.terra, C.terra, 3.7], [fn, C.paper, C.terra, 3.4], [fp, C.teal, C.teal, 3.7], [tn, C.sand, C.sand, 2.9]];
      let i = 0;
      for (const [n, fill, stroke, r] of style) for (let j = 0; j < n; j++, i++) {
        const d = dots[i]; d.style.fill = fill; d.style.stroke = stroke; d.setAttribute("r", r);
      }
      const ppv = (B.sens * B.prev) / (B.sens * B.prev + (1 - B.spec) * (1 - B.prev));
      big.textContent = pct(ppv, ppv < 0.1 ? 1 : 0);
      sub.textContent = t("b.sub", { tp, fp });
      counts.tp.textContent = tp; counts.fn.textContent = fn; counts.fp.textContent = fp; counts.tn.textContent = tn;
    }
    const controls = h("div", { class: "lab-controls lab-controls--3" },
      slider(t("b.prev"), { min: 0.5, max: 30, step: 0.5, value: B.prev * 100, format: (v) => pct(v / 100, 1), onInput: (v) => { B.prev = v / 100; update(); } }),
      slider(t("b.sens"), { min: 50, max: 99.5, step: 0.5, value: B.sens * 100, format: (v) => pct(v / 100, 1), onInput: (v) => { B.sens = v / 100; update(); } }),
      slider(t("b.spec"), { min: 50, max: 99.5, step: 0.5, value: B.spec * 100, format: (v) => pct(v / 100, 1), onInput: (v) => { B.spec = v / 100; update(); } }),
    );
    pane.append(h("h3", { class: "lab-title" }, t("b.title")), box, legend, read, sub, controls, h("p", { class: "lab-hint" }, t("b.hint")));
    update();
  }

  /* ---------- 3. Lois : normale, binomiale, Poisson ---------- */
  const L = { law: "binom", mu: 0, sigma: 1, k: 1.96, n: 20, p: 0.3, lambda: 4, approx: true };
  function buildLaws(pane) {
    const W = 460, X0 = 30, X1 = 440, YB = 196, YT = 26;
    const box = svg("svg", { viewBox: `0 0 ${W} 230`, class: "lab-svg", role: "img", "aria-label": t("l.title") });
    const plot = svg("g", {}, box);
    const read = h("p", { class: "lab-read" }), hint = h("p", { class: "lab-hint" });
    const params = h("div", { class: "lab-controls" });

    function draw() {
      plot.replaceChildren();
      if (L.law === "normal") {
        const xmin = -5, xmax = 5, sx = (x) => X0 + ((x - xmin) / (xmax - xmin)) * (X1 - X0);
        const ymax = Math.max(0.42, 1 / (L.sigma * Math.sqrt(2 * Math.PI))) * 1.08, sy = (y) => YB - (y / ymax) * (YB - YT);
        const path = (m, s, a = xmin, b = xmax, close = false) => {
          let d = ""; const N = 140;
          for (let i = 0; i <= N; i++) { const x = a + ((b - a) * i) / N; d += `${i ? "L" : "M"}${sx(x).toFixed(1)} ${sy(normPdf(x, m, s)).toFixed(1)} `; }
          return close ? d + `L${sx(b).toFixed(1)} ${YB} L${sx(a).toFixed(1)} ${YB} Z` : d;
        };
        const a = Math.max(xmin, L.mu - L.k * L.sigma), b = Math.min(xmax, L.mu + L.k * L.sigma);
        svg("path", { d: path(L.mu, L.sigma, a, b, true), fill: C.terra, opacity: 0.22 }, plot);
        svg("path", { d: path(0, 1), fill: "none", stroke: "#b7aea2", "stroke-width": 1.5, "stroke-dasharray": "4 4" }, plot);
        svg("path", { d: path(L.mu, L.sigma), fill: "none", stroke: C.terra, "stroke-width": 2.4, "stroke-linejoin": "round" }, plot);
        for (const x of [a, b]) svg("line", { x1: sx(x), x2: sx(x), y1: YB, y2: sy(normPdf(x, L.mu, L.sigma)), stroke: C.terraDark, "stroke-width": 1.2 }, plot);
        svg("line", { x1: sx(L.mu), x2: sx(L.mu), y1: YB, y2: sy(normPdf(L.mu, L.mu, L.sigma)), stroke: C.ink, "stroke-width": 1.2, "stroke-dasharray": "3 3" }, plot);
        const p = erf(L.k / Math.SQRT2);
        svg("text", { x: sx(L.mu), y: sy(normPdf(L.mu, L.mu, L.sigma) * 0.45), "text-anchor": "middle", class: "lab-tag", fill: C.terraDark }, plot).textContent = pct(p, 1);
        axisX(plot, X0, X1, YB, [-4, -2, 0, 2, 4], sx);
        read.textContent = t("l.read.normal", { k: fmt(L.k, 2), p: pct(p, 1) });
        hint.textContent = t("l.hint.normal");
        return;
      }
      // lois discrètes
      const pmf = [];
      let m, v, kmax;
      if (L.law === "binom") {
        kmax = L.n; m = L.n * L.p; v = m * (1 - L.p);
        let q = Math.pow(1 - L.p, L.n);
        for (let k = 0; k <= L.n; k++) { pmf.push(q); q = q * ((L.n - k) / (k + 1)) * (L.p / (1 - L.p)); }
      } else {
        kmax = Math.max(12, Math.ceil(L.lambda + 4 * Math.sqrt(L.lambda) + 2)); m = v = L.lambda;
        let q = Math.exp(-L.lambda);
        for (let k = 0; k <= kmax; k++) { pmf.push(q); q = (q * L.lambda) / (k + 1); }
      }
      const xmin = -0.5, xmax = kmax + 0.5, sx = (x) => X0 + ((x - xmin) / (xmax - xmin)) * (X1 - X0);
      const peakN = 1 / Math.sqrt(2 * Math.PI * Math.max(v, 1e-6));
      const ymax = Math.max(...pmf, L.approx ? peakN : 0) * 1.12, sy = (y) => YB - (y / ymax) * (YB - YT);
      const bw = Math.max(1.5, (sx(1) - sx(0)) * 0.78);
      pmf.forEach((q, k) => {
        const hh = YB - sy(q);
        svg("rect", { x: sx(k) - bw / 2, y: YB - hh, width: bw, height: Math.max(0, hh), rx: Math.min(2, bw / 3), fill: k <= m ? C.terra : C.terraSoft }, plot);
      });
      if (L.approx && v > 0) {
        let d = ""; const N = 160;
        for (let i = 0; i <= N; i++) { const x = xmin + ((xmax - xmin) * i) / N; d += `${i ? "L" : "M"}${sx(x).toFixed(1)} ${sy(normPdf(x, m, Math.sqrt(v))).toFixed(1)} `; }
        svg("path", { d, fill: "none", stroke: C.teal, "stroke-width": 2.2 }, plot);
      }
      svg("line", { x1: sx(m), x2: sx(m), y1: YT - 6, y2: YB, stroke: C.ink, "stroke-width": 1.2, "stroke-dasharray": "3 3" }, plot);
      svg("text", { x: sx(m) + 5, y: YT + 2, class: "lab-tag", fill: C.ink }, plot).textContent = `E(X) = ${fmt(m)}`;
      const step = Math.max(1, Math.ceil(kmax / 10));
      const ticks = []; for (let k = 0; k <= kmax; k += step) ticks.push(k);
      axisX(plot, X0, X1, YB, ticks, sx);
      if (L.law === "binom") { read.textContent = t("l.read.binom", { m: fmt(m), v: fmt(v) }); hint.textContent = t("l.hint.binom"); }
      else { read.textContent = t("l.read.poisson", { l: fmt(L.lambda) }); hint.textContent = t("l.hint.poisson"); }
    }
    function buildParams() {
      params.replaceChildren();
      if (L.law === "normal") {
        params.append(
          slider(t("l.mu"), { min: -2, max: 2, step: 0.1, value: L.mu, format: (v) => fmt(v), onInput: (v) => { L.mu = v; draw(); } }),
          slider(t("l.sigma"), { min: 0.5, max: 2, step: 0.05, value: L.sigma, format: (v) => fmt(v, 2), onInput: (v) => { L.sigma = v; draw(); } }),
          slider(t("l.k"), { min: 0.25, max: 3, step: 0.01, value: L.k, format: (v) => fmt(v, 2), onInput: (v) => { L.k = v; draw(); } }),
        );
      } else {
        if (L.law === "binom") params.append(
          slider(t("l.n"), { min: 1, max: 60, step: 1, value: L.n, format: (v) => v, onInput: (v) => { L.n = v; draw(); } }),
          slider(t("l.p"), { min: 0.02, max: 0.98, step: 0.01, value: L.p, format: (v) => fmt(v, 2), onInput: (v) => { L.p = v; draw(); } }),
        );
        else params.append(
          slider(t("l.lambda"), { min: 0.2, max: 25, step: 0.1, value: L.lambda, format: (v) => fmt(v), onInput: (v) => { L.lambda = v; draw(); } }),
        );
        const cb = h("input", { type: "checkbox" }); cb.checked = L.approx;
        cb.addEventListener("change", () => { L.approx = cb.checked; draw(); });
        params.append(h("label", { class: "lab-check" }, cb, h("span", {}, t("l.approx"))));
      }
    }
    const lawSeg = seg([["normal", t("l.normal")], ["binom", t("l.binom")], ["poisson", t("l.poisson")]], L.law, (v) => { L.law = v; buildParams(); draw(); });
    pane.append(h("h3", { class: "lab-title" }, t("l.title")), lawSeg, box, read, hint, params);
    buildParams(); draw();
  }

  /* ---------- 4. Conclure : intervalles de confiance ---------- */
  const CI = { n: 20, level: 0.95, H: 0, N: 0 };
  const Z = { 0.8: 1.2816, 0.9: 1.6449, 0.95: 1.96, 0.99: 2.5758 };
  function buildInfer(pane) {
    const MU = 100, SIG = 15, X0 = 26, X1 = 444, XMIN = 76, XMAX = 124, K = 40, ROW = 5.4, OY = 12;
    const sx = (x) => X0 + ((Math.min(XMAX, Math.max(XMIN, x)) - XMIN) / (XMAX - XMIN)) * (X1 - X0);
    const box = svg("svg", { viewBox: `0 0 470 ${OY + K * ROW + 34}`, class: "lab-svg", role: "img", "aria-label": t("c.title") });
    const rows = svg("g", {}, box);
    const yAxis = OY + K * ROW + 6;
    svg("line", { x1: sx(MU), x2: sx(MU), y1: 4, y2: yAxis, stroke: C.ink, "stroke-width": 1.4, "stroke-dasharray": "4 3" }, box);
    axisX(svg("g", {}, box), X0, X1, yAxis, [80, 90, 100, 110, 120], sx);
    const read = h("p", { class: "lab-read" }), total = h("p", { class: "lab-sub" }), hint = h("p", { class: "lab-hint" });
    let timers = [];
    function drawRun() {
      timers.forEach(clearTimeout); timers = [];
      rows.replaceChildren();
      const z = Z[CI.level], half = (z * SIG) / Math.sqrt(CI.n);
      let hit = 0;
      for (let i = 0; i < K; i++) {
        const m = MU + (SIG / Math.sqrt(CI.n)) * randn(), ok = Math.abs(m - MU) <= half, y = OY + i * ROW;
        if (ok) hit++;
        const g = svg("g", { class: "ci" + (ok ? "" : " ci--miss") }, rows);
        svg("line", { x1: sx(m - half), x2: sx(m + half), y1: y, y2: y, stroke: ok ? C.teal : C.terra, "stroke-width": ok ? 2.2 : 3, "stroke-linecap": "round" }, g);
        svg("circle", { cx: sx(m), cy: y, r: 2.1, fill: ok ? C.teal : C.terraDark }, g);
        timers.push(setTimeout(() => g.classList.add("on"), reduce ? 0 : i * 32));
      }
      CI.H += hit; CI.N += K;
      const done = () => {
        read.textContent = t("c.read", { h: hit });
        total.textContent = t("c.total", { H: CI.H, N: CI.N, p: pct(CI.H / CI.N, 1) });
      };
      if (reduce) done(); else { read.textContent = "…"; timers.push(setTimeout(done, K * 32 + 150)); }
      hint.textContent = t("c.hint", { lvl: pct(CI.level, 0) });
    }
    const reset = () => { CI.H = 0; CI.N = 0; drawRun(); };
    const controls = h("div", { class: "lab-controls" },
      h("div", { class: "lab-field" }, h("span", { class: "lab-field-label" }, t("c.level")),
        seg([[0.8, pct(0.8, 0)], [0.9, pct(0.9, 0)], [0.95, pct(0.95, 0)], [0.99, pct(0.99, 0)]], CI.level, (v) => { CI.level = v; reset(); })),
      slider(t("c.n"), { min: 5, max: 100, step: 1, value: CI.n, format: (v) => v, onInput: (v) => { CI.n = v; reset(); } }),
      h("div", { class: "lab-row" }, h("button", { type: "button", class: "lab-btn lab-btn--solid", onclick: drawRun }, t("c.draw"))),
    );
    pane.append(h("h3", { class: "lab-title" }, t("c.title")), box, read, total, hint, controls, h("p", { class: "lab-note" }, t("c.note")));
    CI.H = 0; CI.N = 0; drawRun();
  }

  /* ---------- Onglets ---------- */
  const DEMOS = [["describe", buildDescribe], ["chance", buildBayes], ["laws", buildLaws], ["infer", buildInfer]];
  let current = "describe";
  const board = document.querySelectorAll(".cours-board > li[data-lab]");

  function select(id, { scroll = false } = {}) {
    current = id;
    root.querySelectorAll(".lab-tab").forEach((b) => {
      const on = b.dataset.lab === id;
      b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
    });
    root.querySelectorAll(".lab-pane").forEach((p) => { p.hidden = p.dataset.pane !== id; });
    board.forEach((li) => li.classList.toggle("is-lab", li.dataset.lab === id));
    if (scroll && matchMedia("(max-width: 860px)").matches) root.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  // les onglets portent exactement les titres des cartes du programme
  const tabLabel = (id) => {
    const i18n = window.BukaLabI18n, k = "cours.h." + id;
    const s = i18n && i18n.t(k);
    return s && s !== k ? s : t("tab." + id);
  };

  function build() {
    root.replaceChildren();
    const tabs = h("div", { class: "lab-tabs", role: "tablist" });
    for (const [id] of DEMOS) {
      const b = h("button", { type: "button", role: "tab", class: "lab-tab", "data-lab": id, id: "lab-tab-" + id, "aria-controls": "lab-pane-" + id }, tabLabel(id));
      b.addEventListener("click", () => select(id));
      tabs.append(b);
    }
    tabs.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const ids = DEMOS.map((d) => d[0]), i = ids.indexOf(current), j = (i + (e.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length;
      select(ids[j]); root.querySelector(`#lab-tab-${ids[j]}`).focus();
    });
    root.append(
      h("div", { class: "lab-head" }, h("p", { class: "lab-kicker" }, t("kicker")), h("p", { class: "lab-intro" }, t("intro"))),
      tabs,
    );
    for (const [id, fn] of DEMOS) {
      const pane = h("div", { class: "lab-pane", role: "tabpanel", "data-pane": id, id: "lab-pane-" + id, "aria-labelledby": "lab-tab-" + id });
      root.append(pane);
      fn(pane);
    }
    select(current);
  }

  board.forEach((li) => {
    li.tabIndex = 0;
    li.addEventListener("click", () => select(li.dataset.lab, { scroll: true }));
    li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(li.dataset.lab, { scroll: true }); } });
  });
  window.addEventListener("bukalab-lang", build);
  build();
})();
