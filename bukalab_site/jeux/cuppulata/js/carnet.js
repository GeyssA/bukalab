// Carnet de terrain : chaque espèce regardée, mangée ou croisée y entre, avec son nom latin, sa phénologie en Corse et ses sources.
import { SP, SOURCES, GROUPES, MOIS } from './especes.js';
import { OBS } from './obs.js';
const PROPRES = 7; // au-delà, les sources ne servent qu'à la fiche d'espèce
const $ = s => document.querySelector(s), el = (t, c, p, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; p?.append(e); return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export class Carnet {
  constructor(img) {
    this.img = img; this.got = new Set(); this.fresh = new Set(); this.sel = null; this.pics = {};
    try { const s = JSON.parse(localStorage.getItem('cuppulata-carnet') || '[]'); s.forEach(k => SP[k] && this.got.add(k)); } catch { }
    this.box = $('#carnet'); this.list = $('#cn-list'); this.card = $('#cn-card'); $('#cn-close').addEventListener('click', () => this.onClose?.()); $('#cn-back').addEventListener('click', () => this.box.classList.remove('detail'));
    $('#cn-src').innerHTML = SOURCES.filter(s => s.n <= PROPRES).map(s => `<li id="src${s.n}"><b>[${s.n}]</b> ${esc(s.t)}${s.u ? ` <a href="${s.u}" target="_blank" rel="noopener">${esc(s.u.replace('https://', ''))}</a>` : ''}</li>`).join('') + '<li class="cn-voix">Les voix d’oiseaux sont synthétisées d’après leur hauteur et leur rythme. Ce ne sont pas des enregistrements.</li>';
    this.count();
  }
  save() { try { localStorage.setItem('cuppulata-carnet', JSON.stringify([...this.got])); } catch { } }
  add(k) { if (!SP[k] || this.got.has(k)) return false; this.got.add(k); this.fresh.add(k); this.save(); this.count(); const t = $('#toast'); t.innerHTML = `<small>Nouvelle fiche au carnet</small>${esc(SP[k].fr)}`; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => t.classList.remove('on'), 2600); return true; }
  count() { const n = this.got.size, N = Object.keys(SP).length; $('#cn-n').textContent = `${n} fiche${n > 1 ? 's' : ''} sur ${N}`; const b = $('#cnbtn'); b.dataset.n = this.fresh.size || ''; }
  open() {
    this.fresh.clear(); this.count(); this.list.innerHTML = '';
    for (const [g, name] of GROUPES) {
      const K = Object.keys(SP).filter(k => SP[k].g === g), sec = el('section', '', this.list); el('h3', '', sec, `${name} <span>${K.filter(k => this.got.has(k)).length} / ${K.length}</span>`); const ul = el('div', 'cn-grid', sec);
      for (const k of K) { const s = SP[k], has = this.got.has(k), b = el('button', 'cn-it' + (has ? '' : ' lock'), ul); b.type = 'button'; b.setAttribute('aria-label', has ? s.fr : 'Fiche à trouver'); const f = el('span', 'cn-th', b); if (has) { const c = this.pic(k); if (c) f.append(c.cloneNode ? cloneCanvas(c) : c); } el('span', 'cn-nm', b, has ? esc(s.fr) : '?'); b.addEventListener('click', () => this.show(has ? k : null, s)); }
    }
    this.box.classList.remove('detail'); this.show(this.sel && this.got.has(this.sel) ? this.sel : [...this.got][0] || null, null);
  }
  pic(k) { if (!(k in this.pics)) { try { this.pics[k] = this.img(k); } catch (e) { console.warn(e); this.pics[k] = null; } } return this.pics[k]; }
  show(k, s0) {
    const c = this.card; c.innerHTML = ''; if (!k) { el('p', 'cn-lock', c, s0 ? `Pas encore trouvée. ${s0.g === 'tortue' ? 'Vivez le mois correspondant pour l’ouvrir.' : 'Survolez les plantes et les bêtes, ou mangez-les, pour remplir le carnet.'}` : 'Survolez une plante ou une bête pendant la partie : son nom apparaît et sa fiche entre au carnet.'); this.box.classList.add('detail'); return; }
    this.sel = k; const s = SP[k], p = this.pic(k), f = el('figure', 'cn-fig', c); if (p) f.append(cloneCanvas(p));
    el('h2', '', c, esc(s.fr)); el('p', 'cn-la', c, s.au ? `<i>${esc(s.la)}</i> ${esc(s.au)}` : esc(s.la)); el('p', 'cn-fam', c, [s.fam, s.st].filter(Boolean).map(esc).join(' · '));
    el('p', 'cn-txt', c, esc(s.txt) + (s.src.length ? ` <span class="cn-ref">${s.src.map(n => `<a href="#src${n}">[${n}]</a>`).join('')}</span>` : ''));
    if (k === 'tortue') { const b = el('button', 'cn-plus', c, 'Ouvrir la fiche complète'); b.type = 'button'; b.addEventListener('click', () => this.onFiche?.()); }
    const o = OBS[s.obs || k]; if (o) { const n = o.reduce((a, b) => a + b, 0), m = Math.max(...o), fig = el('figure', 'cn-phe', c); el('figcaption', '', fig, `Observations en Corse par mois <span>GBIF [5], n = ${n.toLocaleString('fr-FR')}</span>`); const ch = el('div', 'cn-bars', fig); ch.setAttribute('role', 'img'); ch.setAttribute('aria-label', 'Observations par mois : ' + o.map((v, i) => `${MOIS[i]} ${v}`).join(', ')); o.forEach((v, i) => { const b = el('div', 'cn-b', ch); b.title = `${MOIS[i]} : ${v} observation${v > 1 ? 's' : ''}`; el('i', '', b).style.height = `${Math.max(v ? 3 : 0, v / m * 100)}%`; el('span', '', b, MOIS[i][0].toUpperCase()); }); }
    this.box.classList.add('detail'); this.list.querySelectorAll('.cn-it').forEach(b => b.classList.toggle('on', b.querySelector('.cn-nm').textContent === s.fr));
  }
}
function cloneCanvas(c) { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); return d; }
