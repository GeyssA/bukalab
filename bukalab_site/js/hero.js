/* Accueil : champ mathématique z = f(x, y, t), abstrait.
   Courbes de niveau (marching squares), trajectoires de plus grande pente, bosse sous le curseur. */
(function () {
  const canvas = document.getElementById("hx-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const readout = document.getElementById("hx-readout"), xy = document.getElementById("hx-xy");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CELL = 5, STEP = 0.2, HOT = 4; // courbe terracotta : z = HOT * STEP = 0,8
  const STATIONS = [[0.22, 0.3], [0.68, 0.22], [0.5, 0.62], [0.8, 0.74], [0.3, 0.8]];
  const probe = { x: 0, y: 0, tx: 0, ty: 0, a: 0, on: false }; // bosse qui suit le curseur
  let w = 0, h = 0, dpr = 1, s = 1, cols = 0, rows = 0, g = null, t = 2, last = 0;

  function field(x, y) {
    let z = Math.sin(x * 2.1 + t * 0.35) * Math.cos(y * 1.7 - t * 0.25) +
      0.6 * Math.sin((x + y) * 3.3 - t * 0.5) +
      0.45 * Math.cos(x * 4.7 - y * 2.9 + t * 0.4) +
      0.8 * Math.exp(-((x - 1.9) ** 2 + (y - 1.3) ** 2) * 1.2);
    if (probe.a > 0.002) z += probe.a * Math.exp(-((x - probe.x) ** 2 + (y - probe.y) ** 2) * 9);
    return z;
  }

  /* fond : teinte très légère selon z (creux lagon, sommets terracotta) */
  const tint = document.createElement("canvas"), tctx = tint.getContext("2d");
  let img = null;

  /* trajectoires : chaque point remonte le gradient, donc coupe les courbes à angle droit */
  const TRAIL = 130;
  const walkers = Array.from({ length: 26 }, () => ({ pts: [] }));
  function spawn(p, any) {
    p.pts = [[Math.random() * w, Math.random() * h]];
    p.life = 3 + Math.random() * 4;
    p.fade = 1;
    p.age = any ? Math.random() * 2 : 0;
  }
  function walk(p, dt) {
    const [px, py] = p.pts[p.pts.length - 1], x = px * s, y = py * s, e = 0.01;
    const gx = (field(x + e, y) - field(x - e, y)) / (2 * e), gy = (field(x, y + e) - field(x, y - e)) / (2 * e), n = Math.hypot(gx, gy);
    p.age += dt;
    if (p.fade < 1 || n < 0.9 || p.age > p.life) { // sommet proche : la ligne s'efface
      p.fade -= dt * 0.8;
      if (p.fade <= 0) spawn(p);
      return;
    }
    const v = 34 * dt * Math.min(1, n / 1.2);
    p.pts.push([px + (gx / n) * v, py + (gy / n) * v]);
    if (p.pts.length > TRAIL) p.pts.shift();
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height; s = 3.6 / Math.max(w, h);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    cols = Math.ceil(w / CELL) + 1; rows = Math.ceil(h / CELL) + 1;
    g = new Float32Array(cols * rows);
    tint.width = cols; tint.height = rows; img = tctx.createImageData(cols, rows);
    walkers.forEach((p) => spawn(p, true));
  }

  function contours() {
    const paths = new Map();
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < cols - 1; i++) {
        const k = j * cols + i, a = g[k], b = g[k + 1], c = g[k + cols + 1], d = g[k + cols];
        const lo = Math.ceil(Math.min(a, b, c, d) / STEP), hi = Math.floor(Math.max(a, b, c, d) / STEP);
        for (let l = lo; l <= hi; l++) {
          const lv = l * STEP, x = i * CELL, y = j * CELL, q = [];
          if ((a > lv) !== (b > lv)) q.push(x + CELL * (lv - a) / (b - a), y);
          if ((b > lv) !== (c > lv)) q.push(x + CELL, y + CELL * (lv - b) / (c - b));
          if ((d > lv) !== (c > lv)) q.push(x + CELL * (lv - d) / (c - d), y + CELL);
          if ((a > lv) !== (d > lv)) q.push(x, y + CELL * (lv - a) / (d - a));
          if (q.length < 4) continue;
          let p = paths.get(l);
          if (!p) paths.set(l, (p = new Path2D()));
          for (let m = 0; m + 3 < q.length; m += 4) { p.moveTo(q[m], q[m + 1]); p.lineTo(q[m + 2], q[m + 3]); }
        }
      }
    }
    return paths;
  }

  function draw() {
    if (!w || !h) return;
    for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++, k++) {
      const z = (g[k] = field(i * CELL * s, j * CELL * s)), o = k * 4, v = Math.max(-1, Math.min(1, z / 1.9));
      if (v < 0) { img.data[o] = 58; img.data[o + 1] = 143; img.data[o + 2] = 160; img.data[o + 3] = -v * 62; }
      else { img.data[o] = 214; img.data[o + 1] = 128; img.data[o + 2] = 74; img.data[o + 3] = v * v * 74; }
    }
    tctx.putImageData(img, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tint, -CELL / 2, -CELL / 2, cols * CELL, rows * CELL);

    ctx.lineCap = "round";
    contours().forEach((p, l) => {
      const main = l % 2 === 0, k = Math.max(0, Math.min(1, (l * STEP + 1.6) / 3.4));
      ctx.strokeStyle = l === HOT ? "rgba(196,98,45,0.95)" : `rgba(30,91,99,${main ? 0.34 + k * 0.4 : 0.13 + k * 0.14})`;
      ctx.lineWidth = l === HOT ? 1.9 : main ? 1.15 : 0.7;
      ctx.stroke(p);
    });

    walkers.forEach((p) => {
      const n = p.pts.length;
      for (let i = 1; i < n; i++) {
        const k = Math.sin((Math.PI * i) / n); // effilée aux deux bouts
        ctx.strokeStyle = `rgba(21,33,43,${0.42 * k * p.fade})`;
        ctx.lineWidth = 0.4 + 0.6 * k;
        ctx.beginPath(); ctx.moveTo(...p.pts[i - 1]); ctx.lineTo(...p.pts[i]); ctx.stroke();
      }
    });

    STATIONS.forEach(([fx, fy], n) => {
      const x = fx * w, y = fy * h, ph = (t * 0.45 + n * 0.37) % 1;
      ctx.beginPath(); ctx.arc(x, y, 4 + ph * 18, 0, 7);
      ctx.strokeStyle = `rgba(196,98,45,${0.55 * (1 - ph)})`; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fillStyle = "#c4622d"; ctx.fill();
    });

    // lecture : sous le curseur, sinon à la première station
    const x = probe.on ? probe.tx : STATIONS[0][0] * w * s, y = probe.on ? probe.ty : STATIONS[0][1] * h * s;
    if (xy) xy.textContent = `x = ${x.toFixed(2)} · y = ${y.toFixed(2)}`;
    if (readout) readout.textContent = "z = " + field(x, y).toFixed(3);
  }

  function move(e) {
    const r = canvas.getBoundingClientRect();
    probe.tx = (e.clientX - r.left) * s; probe.ty = (e.clientY - r.top) * s;
    if (!probe.on && probe.a < 0.05) { probe.x = probe.tx; probe.y = probe.ty; }
    probe.on = true;
    if (reduce) { probe.x = probe.tx; probe.y = probe.ty; probe.a = 1.5; draw(); }
  }
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerdown", move);
  ["pointerleave", "pointercancel"].forEach((n) => canvas.addEventListener(n, () => { probe.on = false; if (reduce) { probe.a = 0; draw(); } }));

  let seen = true;
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; }).observe(canvas);

  function loop(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    if (seen && canvas.offsetParent !== null && !document.body.classList.contains("intro-on")) {
      if (!w || Math.abs(canvas.clientWidth - w) > 1) resize();
      t += dt * 0.8;
      const k = 1 - Math.exp(-dt * 7);
      probe.x += (probe.tx - probe.x) * k; probe.y += (probe.ty - probe.y) * k;
      probe.a += ((probe.on ? 1.5 : 0) - probe.a) * (1 - Math.exp(-dt * 3.5));
      walkers.forEach((p) => walk(p, dt));
      draw();
    }
    requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener("resize", () => { resize(); if (w) draw(); });
  // animations réduites : une image fixe, dessinée la première fois que l'accueil est affiché
  let fige = false;
  function image() {
    if (!w) resize();
    if (!w || fige) return;
    fige = true;
    for (let i = 0; i < 40; i++) walkers.forEach((p) => walk(p, 0.03));
    draw();
  }
  if (reduce) { image(); window.addEventListener("bukalab-panel", image); } else requestAnimationFrame(loop);
})();
console.log("%c· BukaLab ·%c\nLire le code source : signe de curiosité.\nIl existe un carnet. Les courbes de niveau savent où.", "color:#c4622d;font-weight:bold", "color:#5b6670");
