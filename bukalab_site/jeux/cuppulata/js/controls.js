// Souris et doigts. Souris : clic droit = aller (maintenu = suivre le curseur), clic gauche glissé = caméra,
// clic gauche bref = aller, double-clic = se presser, molette = zoom. Doigt : toucher = aller, glisser = caméra, pincer = zoom.
export function controls(cv, h) {
  let L = null, R = null, last = 0, lastTouch = -1e9, cur = null; const T = new Map(); let pinch = 0, tap = null;
  const xy = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
  const mouse = () => performance.now() - lastTouch > 900;
  cv.addEventListener('mousedown', e => {
    if (!h.on() || !mouse()) return; const p = xy(e), now = performance.now(), dbl = now - last < 330; cur = p;
    if (e.button === 0) { L = { ...p, moved: 0, t: now, dbl }; cv.style.cursor = 'grabbing'; }
    else if (e.button === 2) { R = { ...p, x0: p.x, y0: p.y, dbl }; h.go(p, { run: dbl || e.shiftKey, hold: true }); last = now; }
  });
  addEventListener('mousemove', e => {
    if (!mouse()) return; const p = xy(e); cur = p; if (!h.on()) return;
    if (L) { const dx = p.x - L.x, dy = p.y - L.y; L.moved += Math.abs(dx) + Math.abs(dy); if (L.moved > 4) h.look(dx, dy, 'mouse'); L.x = p.x; L.y = p.y; }
    else if (e.target === cv) h.hover(p);
  });
  addEventListener('mouseup', e => {
    if (!mouse()) return; const p = xy(e), now = performance.now();
    if (e.button === 0 && L) { if (L.moved <= 4 && now - L.t < 420 && h.on()) { h.go(p, { run: L.dbl || e.shiftKey }); last = now; } L = null; cv.style.cursor = ''; }
    if (e.button === 2 && R) { R = null; h.release(); }
  });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); if (h.on()) h.zoom(Math.exp(clampW(e.deltaY * (e.deltaMode ? 33 : 1)) * .0011)); }, { passive: false });
  const clampW = v => Math.max(-240, Math.min(240, v));
  // doigts
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; lastTouch = performance.now(); e.preventDefault(); if (!h.on()) return; cv.setPointerCapture?.(e.pointerId); const p = xy(e); T.set(e.pointerId, p); if (T.size === 1) tap = { ...p, t: performance.now(), moved: 0 }; else { tap = null; pinch = spread(); } });
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || !T.has(e.pointerId)) return; lastTouch = performance.now(); const p = xy(e), o = T.get(e.pointerId), dx = p.x - o.x, dy = p.y - o.y; T.set(e.pointerId, p); if (T.size === 1) { if (tap) tap.moved += Math.abs(dx) + Math.abs(dy); if (!tap || tap.moved > 9) h.look(dx, dy, 'touch'); } else { const s = spread(); if (pinch && s) h.zoom(pinch / s); pinch = s; h.look(dx / T.size, dy / T.size, 'touch'); } });
  const up = e => { if (e.pointerType === 'mouse' || !T.has(e.pointerId)) return; lastTouch = performance.now(); const p = T.get(e.pointerId); T.delete(e.pointerId); if (tap && e.type === 'pointerup' && tap.moved <= 9 && performance.now() - tap.t < 450 && h.on()) { const now = performance.now(); h.go(p, { run: now - last < 360, touch: true }); last = now; } tap = null; if (T.size < 2) pinch = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const spread = () => { const a = [...T.values()]; return a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0; };
  addEventListener('blur', () => { L = R = null; T.clear(); cv.style.cursor = ''; h.release(); });
  return { get held() { return R && cur ? cur : null; }, get cursor() { return cur; }, get dragging() { return !!L && L.moved > 4; }, reset() { L = R = null; T.clear(); tap = null; cv.style.cursor = ''; } };
}
