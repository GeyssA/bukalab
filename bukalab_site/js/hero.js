/* Accueil : courbes de niveau animées (marching squares sur un champ continu). */
(function () {
  const canvas = document.getElementById("hx-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const readout = document.getElementById("hx-readout");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CELL = 9;
  const LEVELS = [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6];
  const STATIONS = [[0.22, 0.3], [0.68, 0.22], [0.5, 0.62], [0.8, 0.74], [0.3, 0.8]];
  let w = 0, h = 0, dpr = 1, t = 0, last = 0;

  function field(x, y, t) {
    return (
      Math.sin(x * 2.1 + t * 0.35) * Math.cos(y * 1.7 - t * 0.25) +
      0.6 * Math.sin((x + y) * 3.3 - t * 0.5) +
      0.45 * Math.cos(x * 4.7 - y * 2.9 + t * 0.4) +
      0.8 * Math.exp(-((x - 1.9) ** 2 + (y - 1.3) ** 2) * 1.2)
    );
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  function draw() {
    if (!w || !h) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const cols = Math.ceil(w / CELL) + 1, rows = Math.ceil(h / CELL) + 1;
    const s = 3.6 / Math.max(w, h);
    const g = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) g[j * cols + i] = field(i * CELL * s, j * CELL * s, t);

    LEVELS.forEach((lv, k) => {
      const hot = k === 5;
      ctx.beginPath();
      ctx.strokeStyle = hot ? "rgba(196,98,45,0.95)" : `rgba(30,91,99,${0.25 + k * 0.07})`;
      ctx.lineWidth = hot ? 1.8 : k % 2 ? 1 : 1.4;
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const a = g[j * cols + i], b = g[j * cols + i + 1];
          const c = g[(j + 1) * cols + i + 1], d = g[(j + 1) * cols + i];
          const x = i * CELL, y = j * CELL, pts = [];
          if ((a > lv) !== (b > lv)) pts.push([x + CELL * (lv - a) / (b - a), y]);
          if ((b > lv) !== (c > lv)) pts.push([x + CELL, y + CELL * (lv - b) / (c - b)]);
          if ((d > lv) !== (c > lv)) pts.push([x + CELL * (lv - d) / (c - d), y + CELL]);
          if ((a > lv) !== (d > lv)) pts.push([x, y + CELL * (lv - a) / (d - a)]);
          for (let p = 0; p + 1 < pts.length; p += 2) {
            ctx.moveTo(pts[p][0], pts[p][1]);
            ctx.lineTo(pts[p + 1][0], pts[p + 1][1]);
          }
        }
      }
      ctx.stroke();
    });

    STATIONS.forEach(([fx, fy], n) => {
      const x = fx * w, y = fy * h;
      const ph = ((t * 0.6 + n * 0.37) % 1);
      ctx.beginPath();
      ctx.arc(x, y, 4 + ph * 18, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(196,98,45,${0.55 * (1 - ph)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = "#15212b";
      ctx.fill();
    });

    if (readout) {
      const [fx, fy] = STATIONS[0];
      readout.textContent = "z = " + field(fx * w * s, fy * h * s, t).toFixed(3);
    }
  }

  function loop(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    if (canvas.offsetParent !== null) {
      if (canvas.width !== Math.round(canvas.getBoundingClientRect().width * dpr)) resize();
      t += dt;
      draw();
    }
    requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener("resize", () => { resize(); draw(); });
  if (reduce) { t = 2; draw(); } else requestAnimationFrame(loop);
})();
console.log("%c· BukaLab ·%c\nTu lis le code ? Alors tu es du genre à fouiller.\nIl y a un carnet. Les courbes de niveau savent où.", "color:#c4622d;font-weight:bold", "color:#5b6670");
