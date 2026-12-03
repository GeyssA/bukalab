/* Intro (une fois par session, sur l'accueil) : un nuage de points dérive dans un champ de vent,
   se range en marque BukaLab, puis la caméra plonge dans le point terracotta. Clic ou touche = passer.
   Les outils ouverts seuls (outils/…/) la chargent aussi : window.BKL_INTRO_ANYWHERE = true, et le
   calque est alors créé ici, avec son propre style. */
(() => {
  const anywhere = window.BKL_INTRO_ANYWHERE === true;
  let seen = null;
  try { seen = sessionStorage.getItem("bkl-intro"); } catch (_) {}
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || seen || (!anywhere && (location.hash || location.search))) return;
  let el = document.getElementById("intro");
  if (!el && anywhere) {
    const st = document.createElement("style");
    st.textContent = `.intro{position:fixed;inset:0;z-index:2147483000;background:#0f1b24;cursor:pointer;transition:opacity .45s ease}.intro[hidden]{display:none}.intro.is-out{opacity:0;pointer-events:none}.intro canvas{position:absolute;inset:0;width:100%;height:100%}.intro-hud{position:absolute;left:clamp(16px,3vw,32px);bottom:clamp(16px,3vw,28px);display:grid;gap:.3rem;font:12.5px ui-monospace,Consolas,monospace;letter-spacing:.08em;color:#3a8fa0}.intro-skip{position:absolute;right:clamp(16px,3vw,32px);bottom:clamp(14px,3vw,26px);border:1px solid rgba(58,143,160,.5);border-radius:999px;background:none;color:#8fa3ad;font:12.5px ui-monospace,Consolas,monospace;padding:6px 13px;cursor:pointer}body.intro-on{overflow:hidden}`;
    document.head.appendChild(st);
    el = document.createElement("div");
    el.className = "intro"; el.id = "intro"; el.hidden = true; el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<canvas></canvas><div class="intro-hud"><span id="intro-n">n = 0</span><span id="intro-xy">00.00°N · 00.00°E</span></div><button type="button" class="intro-skip" tabindex="-1">skip ›</button>';
    document.body.appendChild(el);
  }
  if (!el) return;
  try { sessionStorage.setItem("bkl-intro", "1"); } catch (_) {}

  el.hidden = false;
  document.body.classList.add("intro-on");
  const cv = el.querySelector("canvas"), ctx = cv.getContext("2d");
  const hudN = document.getElementById("intro-n"), hudXY = document.getElementById("intro-xy");
  let W, H, dpr;
  const resize = () => { dpr = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; };
  resize();
  addEventListener("resize", resize);

  // marque : grille 4 × 4 (cases pleines = 1) + point terracotta, unités de 24
  const M = [[1, 0, 0, 0], [1, 1, 1, 0], [1, 0, 0, 1], [1, 1, 1, 0]];
  const ON = [], OFF = [];
  M.forEach((r, i) => r.forEach((v, j) => (v ? ON : OFF).push([j, i])));
  const N = W < 700 ? 1100 : 2200;
  const P = Array.from({ length: N }, (_, k) => {
    const c = ON[k % ON.length];
    return {
      x: Math.random() * W, y: Math.random() * H, sx: 0, sy: 0,
      tx: (c[0] * 6 + 0.5 + Math.random() * 5) / 24, ty: (c[1] * 6 + 0.5 + Math.random() * 5) / 24,
      d: Math.random(), hot: Math.random() < 0.06,
    };
  });
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const T1 = 1.05, T2 = 2.1, T3 = 2.75, T4 = 3.45; // dérive · rangement · tenue · plongée
  let t0 = null, done = false, captured = false;

  function frame(now) {
    if (done) return;
    if (t0 === null) t0 = now;
    const t = (now - t0) / 1000, S = Math.min(W, H) * (W < 700 ? 0.5 : 0.34);
    const ox = W / 2 - S / 2, oy = H / 2 - S * 0.62;
    const dotX = ox + (12 / 24) * S, dotY = oy + (15 / 24) * S;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // plongée : zoom exponentiel centré sur le point
    let z = 1;
    if (t > T3) {
      const k = clamp((t - T3) / (T4 - T3));
      z = Math.pow(60, k * k * k);
      ctx.translate(dotX, dotY); ctx.scale(z, z); ctx.translate(-dotX, -dotY);
    }
    ctx.fillStyle = t < T1 ? "rgba(15,27,36,0.16)" : t < T2 ? "rgba(15,27,36,0.32)" : "#0f1b24";
    ctx.fillRect(-W, -H, W * 3, H * 3);

    // cases vides de la marque, en filigrane
    if (t > T1 + 0.4) {
      const a = clamp((t - T1 - 0.4) / 0.6) * 0.5;
      ctx.strokeStyle = `rgba(58,143,160,${a})`;
      ctx.lineWidth = 1 / z;
      OFF.forEach(([j, i]) => ctx.strokeRect(ox + ((j * 6 + 0.5) / 24) * S, oy + ((i * 6 + 0.5) / 24) * S, (5 / 24) * S, (5 / 24) * S));
    }

    if (t >= T1 && !captured) { P.forEach((p) => { p.sx = p.x; p.sy = p.y; }); captured = true; }
    for (const p of P) {
      if (t < T1) {
        const a = Math.sin(p.x * 0.0042 + t * 0.9) * Math.cos(p.y * 0.0051 - t * 0.6) * Math.PI * 1.4;
        p.x += Math.cos(a) * 2.6 + 0.9; p.y += Math.sin(a) * 2.6;
        if (p.x > W) p.x -= W; if (p.y < 0) p.y += H; if (p.y > H) p.y -= H;
      } else {
        const k = ease(clamp((t - T1 - p.d * 0.35) / (T2 - T1 - 0.35)));
        const jitter = t > T2 ? Math.sin(t * 9 + p.d * 40) * 0.35 : 0;
        p.x = p.sx + (ox + p.tx * S - p.sx) * k + jitter;
        p.y = p.sy + (oy + p.ty * S - p.sy) * k;
      }
      const settled = t > T2 - 0.25;
      ctx.fillStyle = p.hot ? "#c4622d" : settled ? "#efe8dc" : `rgba(58,143,160,${0.55 + p.d * 0.45})`;
      ctx.fillRect(p.x, p.y, 1.7, 1.7);
    }

    // point terracotta + onde
    if (t > T2 - 0.2) {
      const k = clamp((t - T2 + 0.2) / 0.35), r = (S / 24) * 1.9 * (k < 1 ? 1 + Math.sin(k * Math.PI) * 0.5 : 1);
      ctx.fillStyle = "#c4622d";
      ctx.beginPath(); ctx.arc(dotX, dotY, r, 0, Math.PI * 2); ctx.fill();
      const w = clamp((t - T2) / 0.7);
      if (w > 0 && w < 1) {
        ctx.strokeStyle = `rgba(196,98,45,${1 - w})`; ctx.lineWidth = 1.5 / z;
        ctx.beginPath(); ctx.arc(dotX, dotY, r + w * S * 0.5, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // mot-symbole
    if (t > T2 - 0.1) {
      const a = clamp((t - T2 + 0.1) / 0.4);
      ctx.globalAlpha = a;
      ctx.font = `600 ${Math.round(S * 0.2)}px "Segoe UI", system-ui, sans-serif`;
      ctx.textBaseline = "top";
      const y = oy + S * 1.08 + (1 - a) * 10, wb = ctx.measureText("buka").width, wl = ctx.measureText("lab").width, x = W / 2 - (wb + wl) / 2;
      ctx.fillStyle = "#efe8dc"; ctx.fillText("buka", x, y);
      ctx.font = `300 ${Math.round(S * 0.2)}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = "#3a8fa0"; ctx.fillText("lab", x + wb, y);
      ctx.globalAlpha = 1;
    }

    // HUD : compteur de points et coordonnées qui se calent sur la Corse
    const k = clamp(t / T2);
    hudN.textContent = "n = " + Math.round(N * clamp(t / 0.9)).toLocaleString("fr-FR");
    const lat = 42.15 + (1 - ease(k)) * Math.sin(t * 7) * 30, lon = 9.1 + (1 - ease(k)) * Math.cos(t * 5) * 60;
    hudXY.textContent = `${Math.abs(lat).toFixed(2)}°${lat < 0 ? "S" : "N"} · ${Math.abs(lon).toFixed(2)}°${lon < 0 ? "W" : "E"}`;

    if (t > T3 + 0.45) el.classList.add("is-out");
    if (t > T4) return end();
    requestAnimationFrame(frame);
  }

  function end() {
    if (done) return;
    done = true;
    el.classList.add("is-out");
    document.body.classList.remove("intro-on");
    setTimeout(() => { el.hidden = true; removeEventListener("resize", resize); }, 450);
  }
  el.addEventListener("click", end);
  addEventListener("keydown", end, { once: true });
  setTimeout(end, 6000); // filet de sécurité
  requestAnimationFrame(frame);
})();
