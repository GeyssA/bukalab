// Bilan de fin d'année : la carte des déplacements sur la vue du ciel, et le détail de ce qui a été mangé.
// Les coordonnées du jeu sont en unités de 10 cm, x vers l'est, z vers le sud : le SVG les prend telles quelles.

const R = 150; // demi-côté de la carte (unités), soit 30 m de côté
const pct = v => ((v + R) / (2 * R) * 100).toFixed(2) + '%';
const len = t => { let s = 0; for (let i = 1; i < t.length; i++) s += Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]); return s; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const MOON = '<path d="M15 3a9 9 0 1 0 6 15A8 8 0 0 1 15 3Z" fill="currentColor"/>';
const SHORT = { Juillet: 'Juil.', Septembre: 'Sept.', Novembre: 'Nov.' };

// enveloppe convexe (chaîne monotone d'Andrew) et son aire
function hull(P) {
  const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const area = h => { let a = 0; for (let i = 0; i < h.length; i++) { const p = h[i], q = h[(i + 1) % h.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };

/** Pose une bulle au-dessus du point (x, y) sans sortir de son cadre ; dessous si la place manque en haut. */
export function poser(tt, box, x, y, gap = 14, m = 8) {
  tt.style.maxWidth = Math.min(280, box.clientWidth - 2 * m) + 'px'; tt.style.left = tt.style.top = '0'; const w = tt.offsetWidth, h = tt.offsetHeight, W = box.clientWidth, H = box.clientHeight;
  let t = y - gap - h; if (t < m) t = y + gap; tt.style.left = Math.max(m, Math.min(W - w - m, x - w / 2)) + 'px'; tt.style.top = Math.max(m, Math.min(H - h - m, t)) + 'px';
}

/** La carte : vue du ciel en fond, un trajet par mois, les événements en pictogrammes. */
export function carte(fig, stats, CH, IC, sp) {
  const tr = stats.track || {}, ev = stats.ev || [], months = CH.map((c, i) => ({ c, i, t: tr[i] || [] })).filter(m => m.t.length > 1);
  if (!months.length) { fig.hidden = true; return { photo() { } }; } fig.hidden = false;
  const adult = months.filter(m => !m.c.hatchling).flatMap(m => m.t), H = hull(adult), A = area(H) / 100; // m²
  const KIND = {
    eat: { ic: null, l: 'Plante mangée' }, male: { ic: IC.heart, l: 'Rencontre du mâle' }, nid: { ic: IC.egg, l: 'Ponte' }, vu: { ic: IC.eye, l: 'Repérée' },
    feu: { ic: IC.flame, l: 'Abri pendant le feu' }, couvert: { ic: IC.leaf, l: 'Le petit gagne le couvert' }, perdu: { ic: IC.bird, l: 'Un petit emporté' }, hiver: { ic: MOON, l: 'Site d’hivernage' },
  };
  const FEU = { dalle: 'sous une dalle', ruisseau: 'dans le ruisseau', terre: 'enfouie dans la terre' };
  const tip = e => { const k = KIND[e.k], m = CH[e.c].mois; if (e.k === 'eat') { const s = sp[e.s]; return `<b>${esc(s ? s.fr : e.s)}</b>${s ? ` <i>${esc(s.la)}</i>` : ''}<br>${m}, mangée`; } return `<b>${k.l}</b>${e.k === 'feu' && FEU[e.s] ? ' ' + FEU[e.s] : e.k === 'perdu' ? (e.s === 'corneille' ? ' par une corneille' : ' (écrasé)') : ''}<br>${m}`; };
  const used = [...new Set(ev.map(e => e.k))].filter(k => KIND[k]);
  const lines = months.map(m => `<polyline class="cr-h" data-c="${m.i}" points="${m.t.map(p => p.join(',')).join(' ')}"/>`).join('') + months.map(m => `<polyline class="cr-l${m.c.hatchling ? ' cr-p' : ''}" data-c="${m.i}" points="${m.t.map(p => p.join(',')).join(' ')}"/>`).join('');
  const ends = months.map(m => { const a = m.t[0], b = m.t[m.t.length - 1]; return `<circle class="cr-a" data-c="${m.i}" cx="${a[0]}" cy="${a[1]}" r="1.6"/><circle class="cr-b" data-c="${m.i}" cx="${b[0]}" cy="${b[1]}" r="1.6"/>`; }).join('');
  const poly = H.length > 2 ? `<polygon class="cr-mcp" points="${H.map(p => p.join(',')).join(' ')}"/>` : '';
  const pins = ev.filter(e => KIND[e.k]).map((e, j) => `<button class="cr-e cr-${e.k}" data-c="${e.c}" data-j="${j}" style="left:clamp(13px,${pct(e.x)},calc(100% - 13px));top:clamp(13px,${pct(e.z)},calc(100% - 13px))" aria-label="${esc(tip(e).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())}">${KIND[e.k].ic ? `<svg viewBox="0 0 24 24" aria-hidden="true">${KIND[e.k].ic}</svg>` : ''}</button>`).join('');
  const per = months.map(m => { const E = ev.filter(e => e.c === m.i); return [m.c.mois + (m.c.hatchling ? ' (le petit)' : ''), (len(m.t) / 10).toFixed(1).replace('.', ',') + ' m', E.filter(e => e.k === 'eat').length, E.filter(e => e.k !== 'eat').map(e => KIND[e.k] && KIND[e.k].l).filter(Boolean).join(', ') || '—']; });
  const tot = months.filter(m => !m.c.hatchling).reduce((a, m) => a + len(m.t), 0) / 10;
  fig.innerHTML = `<figcaption><b>Votre année vue du ciel</b><span>Chaque trait est un mois de déplacements, relevé tous les 8 cm. Fond : le maquis du jeu photographié d’en haut.</span></figcaption>
<div class="cr-k"><div><b>${Math.round(tot)} m</b><span>parcourus par l’adulte</span></div><div><b>${A < 10 ? A.toFixed(1).replace('.', ',') : Math.round(A)} m²</b><span>domaine parcouru (polygone convexe)</span></div></div>
<div class="cr-ch" role="group" aria-label="Choisir un mois"><button aria-pressed="true" data-c="-1">Toute l’année</button>${months.map(m => `<button aria-pressed="false" data-c="${m.i}">${SHORT[m.c.mois] || m.c.mois}</button>`).join('')}</div>
<div class="cr-w"><div class="cr-ph"><span>Développement de la vue aérienne…</span></div><svg viewBox="${-R} ${-R} ${2 * R} ${2 * R}" aria-hidden="true">${poly}${lines}${ends}</svg>${pins}<div class="cr-n" aria-hidden="true">N</div><div class="cr-s" aria-hidden="true"><i></i>5 m</div><div class="cr-t" aria-hidden="true"></div></div>
<div class="cr-lg"><span><i class="cr-li"></i>trajet du mois</span><span><i class="cr-li cr-lo"></i>autres mois</span>${months.some(m => m.c.hatchling) ? '<span><i class="cr-li cr-lp"></i>le petit (septembre)</span>' : ''}<span><i class="cr-lm"></i>domaine parcouru</span>${used.map(k => `<span><b class="cr-e cr-${k} cr-x">${KIND[k].ic ? `<svg viewBox="0 0 24 24" aria-hidden="true">${KIND[k].ic}</svg>` : ''}</b>${KIND[k].l}</span>`).join('')}</div>
<p class="cr-note">Une tortue d’Hermann réelle occupe un à deux hectares [1] ; ce maquis n’en montre qu’un coin de 30 m sur 30.</p>
<table class="sr"><caption>Déplacements par mois</caption><tr><th>Mois</th><th>Distance</th><th>Plantes mangées</th><th>Événements</th></tr>${per.map(r => '<tr>' + r.map(v => '<td>' + esc(v) + '</td>').join('') + '</tr>').join('')}</table>`;
  const w = fig.querySelector('.cr-w'), tt = fig.querySelector('.cr-t'), evs = ev.filter(e => KIND[e.k]);
  const pick = c => { fig.querySelectorAll('.cr-ch button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.c === c))); w.dataset.sel = c; w.querySelectorAll('[data-c]').forEach(e => e.classList.toggle('on', c >= 0 && +e.dataset.c === c)); w.classList.toggle('one', c >= 0); };
  fig.querySelectorAll('.cr-ch button').forEach(b => b.addEventListener('click', () => pick(+b.dataset.c)));
  const show = (b, html) => { const r = w.getBoundingClientRect(), q = b.getBoundingClientRect(); tt.innerHTML = html; poser(tt, w, q.left + q.width / 2 - r.left, q.top + q.height / 2 - r.top); tt.classList.add('on'); };
  w.querySelectorAll('.cr-e').forEach(b => { const e = evs[+b.dataset.j], h = () => show(b, tip(e)); b.addEventListener('pointerenter', h); b.addEventListener('focus', h); b.addEventListener('click', h); b.addEventListener('pointerleave', () => tt.classList.remove('on')); b.addEventListener('blur', () => tt.classList.remove('on')); });
  return { photo(url) { const ph = w.querySelector('.cr-ph'); ph.innerHTML = ''; ph.style.backgroundImage = `url(${url})`; ph.classList.add('ok'); } };
}

/** Ce qui a été mangé : une ligne par espèce, avec sa vignette du carnet. */
export function repas(fig, stats, CH, sp, pic) {
  const ev = (stats.ev || []).filter(e => e.k === 'eat'), by = new Map();
  for (const e of ev) { const o = by.get(e.s) || by.set(e.s, { k: e.s, n: 0, m: new Set(), young: 0 }).get(e.s); o.n++; o.m.add(e.c); if (CH[e.c].hatchling) o.young++; }
  const L = [...by.values()].sort((a, b) => b.n - a.n); if (!L.length) { fig.hidden = true; return; } fig.hidden = false;
  const mx = L[0].n, an = L.filter(o => sp[o.k] && sp[o.k].g !== 'mange').reduce((a, o) => a + o.n, 0);
  fig.innerHTML = `<figcaption><b>Ce que vous avez mangé</b><span>${ev.length} repas, ${L.length} espèce${L.length > 1 ? 's' : ''}${an ? ` dont ${an} hors plantes (escargots, champignons)` : ''}.</span></figcaption>
<ul class="rp">${L.map(o => { const s = sp[o.k] || { fr: o.k, la: '' }, p = pic(o.k), im = p && (p.toDataURL ? p.toDataURL('image/png') : p); return `<li>${im ? `<img src="${im}" alt="">` : '<span class="rp-0"></span>'}<div><b>${esc(s.fr)}</b><i>${esc(s.la)}</i><small>${[...o.m].sort((a, b) => a - b).map(c => CH[c].mois.toLowerCase()).join(', ')}${o.young ? ` · ${o.young} par le petit` : ''}</small></div><div class="rp-b" title="${o.n} fois"><i style="width:${(o.n / mx * 100).toFixed(1)}%"></i><span>${o.n}</span></div></li>`; }).join('')}</ul>`;
}
