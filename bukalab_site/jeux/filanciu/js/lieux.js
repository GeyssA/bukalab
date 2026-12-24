// Les lieux de la vallée, annoncés quand on y arrive. Noms et positions : IGN, BD TOPO ; altitudes lues dans le relief du jeu.
import * as W from './monde.js';
const $ = s => document.querySelector(s);
/** nom, genre (s : sommet, c : col, sinon texte affiché), x, z, rayon (m), rang (1 : lieu majeur). */
export const LIEUX = [
  ['Speloncato', 'Village, à 520 m d’altitude', 527, 2565, 460, 1],
  ['Ville-di-Paraso', 'Village, à 360 m d’altitude', 1152, 1960, 460, 1],
  ['Costa', 'Village, à 320 m d’altitude', 2168, 959, 460, 1],
  ['Occhiatana', 'Village, à 350 m d’altitude', 2781, 925, 460, 1],
  ['Monticello', 'Village, à 200 m d’altitude', -1970, -3466, 460, 1],
  ['Belgodère', 'Village, à 360 m d’altitude', 3531, -399, 620, 1],
  ['L’Île-Rousse', 'Les quartiers est de la ville', -3150, -5050, 560, 1],
  ['Plage de Lozari', 'Plage', 2771, -6536, 640, 1],
  ['Tour de Lozari', 'Tour génoise', 1898, -6463, 160, 1],
  ['Embouchure du Reginu', 'La rivière rejoint la mer', 2157, -6329, 180, 1],
  ['Lozari', 'Lieu-dit, commune de Belgodère', 2001, -6281, 460, 1],
  ['Regino', 'Lieu-dit, commune de Speloncato', -929, -1505, 340, 1],
  ['Golf du Reginu', 'Golf', -399, -2072, 430, 1],
  ['Parc de Saleccia', 'Jardin', -270, -5519, 270, 1],
  ['Couvent de Tuani', 'Ancien couvent', 1710, 1337, 180, 1],
  ['Tour de Saleccia', 'Ruines', -547, -6091, 170, 2],
  ['Moulin de Salti', 'Moulin', -108, -2143, 170, 2],
  ['Moulin de Capizzolu', 'Moulin', -1947, -368, 170, 2],
  ['Cala d’Olivu', 'Crique', -1562, -5535, 200, 2],
  ['Anse de Tignoso', 'Crique', -2387, -5453, 200, 2],
  ['Petra Tafunata', 'Rochers', -1095, 2331, 170, 2],
  ['San Vincensu', 'Lieu-dit, commune d’Occhiatana', 82, -6010, 210, 2],
  ['Guardiola', 'Lieu-dit, commune de Monticello', -1816, -5425, 210, 2],
  ['Tre Moline', 'Lieu-dit, commune d’Occhiatana', 709, -5990, 210, 2],
  ['Tesa', 'Lieu-dit, commune d’Occhiatana', 1054, -4073, 210, 2],
  ['Chiove', 'Lieu-dit, commune de Ville-di-Paraso', 375, -2790, 210, 2],
  ['Ficajola', 'Lieu-dit, commune de Ville-di-Paraso', 1110, -1026, 210, 2],
  ['Tintorajo', 'Lieu-dit, commune de Ville-di-Paraso', 123, -888, 210, 2],
  ['Filagna', 'Lieu-dit, commune de Speloncato', -1223, -303, 210, 2],
  ['Peroppe', 'Lieu-dit, commune de Speloncato', -498, 1237, 210, 2],
  ['Pomontone', 'Lieu-dit, commune de Speloncato', -390, 902, 210, 2],
  ['Calcinajo', 'Lieu-dit, commune de Speloncato', -377, 1552, 210, 2],
  ['Centu Mezzini', 'Lieu-dit, commune de Ville-di-Paraso', 1502, 110, 210, 2],
  ['Quarcitello', 'Lieu-dit, commune de Ville-di-Paraso', 1111, 1452, 210, 2],
  ['Rusto', 'Lieu-dit, commune de Ville-di-Paraso', 1189, 2267, 210, 2],
  ['Sainte-Suzanne', 'Lieu-dit, commune de Monticello', -2946, -3033, 210, 2],
  ['Bongiocu', 'Lieu-dit, commune de Monticello', -2314, -4161, 210, 2],
  ['Mattenola', 'Lieu-dit, commune de Monticello', -2032, -4811, 210, 2],
  ['Ornicciu', 'Lieu-dit, commune de Monticello', -2634, -3963, 210, 2],
  ['Punta di Colombaja', 's', -2559, -3204, 200, 2],
  ['Capu Mirabu', 's', -348, -3522, 200, 2],
  ['Cima a Pargole', 's', -1022, -3217, 200, 2],
  ['Punta di Beffaru', 's', 349, -4021, 200, 2],
  ['Monte d’Ortu', 's', 811, -4834, 200, 2],
  ['Punta Sumacciu', 's', 196, -5070, 200, 2],
  ['Capu di Moru', 's', 1083, -1898, 200, 2],
  ['Pietra Maggiore', 's', 480, 62, 200, 2],
  ['Castellacciu', 's', -1556, 368, 200, 2],
  ['Capu di Custa', 's', -2415, 1034, 200, 2],
  ['Scolca', 's', -2817, 1801, 200, 2],
  ['Monte Longu', 's', -3023, 2746, 200, 2],
  ['Scuparchione', 's', -1210, 2653, 200, 2],
  ['Teghie Lire', 's', -946, 3210, 200, 2],
  ['U Pinzu', 's', 2642, 2148, 200, 2],
  ['Punta di Parasu', 's', 2908, -3715, 200, 2],
  ['Punta di Caggiola', 's', 1475, -5846, 200, 2],
  ['Pietra di Telamu', 's', -2716, -1225, 200, 2],
  ['Mutola', 's', 882, -565, 200, 2],
  ['Capu a l’Altare', 's', -742, -5231, 200, 2],
  ['Bocca Manarinu', 'c', -758, -4341, 160, 2],
  ['Bocca di Casa Dieca', 'c', -756, -5013, 160, 2],
  ['Bocca a Canale', 'c', -558, -3665, 160, 2]];
const AU_LAC = ['Lac de Codole', 'Retenue d’eau', -2640, -130, 620, 1], BAIE = ['Baie de Lozari', 'Fin de la vallée du Reginu', 2480, -7050, 600, 1];
export const TOUS = [...LIEUX, AU_LAC, BAIE];
const lac = (x, z) => x > -3700 && x < -1550 && z > -1100 && z < 1050 && [[0, 0], [370, 0], [-370, 0], [0, 370], [0, -370], [260, 260], [-260, 260], [260, -260], [-260, -260], [180, 0], [-180, 0], [0, 180], [0, -180]].some(([a, b]) => W.surLac(x + a, z + b));
/** Le lieu survolé : le plus proche en proportion de sa taille, sinon rien. */
export function lieu(x, z, garde) { let m = null, d = 1; for (const l of LIEUX) { const k = Math.hypot(x - l[2], z - l[3]) / l[4] / (l === garde ? 1.35 : 1); if (k < d) { d = k; m = l; } } if (d > .5 && lac(x, z)) return AU_LAC; if (d > .7 && x > 1700 && z < -6350 && W.rivage(x, z) > 15) return BAIE; return m; }
const alt = l => { let h = 0; for (let i = -8; i < 9; i++) for (let j = -8; j < 9; j++) h = Math.max(h, W.sol(l[2] + i * 5, l[3] + j * 5)); return Math.round(h / 10) * 10; };
const sous = l => l[1] === 's' ? `Sommet, environ ${alt(l)} m` : l[1] === 'c' ? `Col, environ ${Math.round(W.sol(l[2], l[3]) / 10) * 10} m` : l[1];
export class Lieux {
  constructor(J) { this.J = J; J.lieux = this; this.raz(); }
  raz() { this.ici = null; this.vus = new Map(); this.t = 0; this.libre = 5; this.reste = 0; this.att = 0; $('#lieu').className = ''; $('#ou').textContent = ''; }
  maj(dt) {
    const J = this.J; this.t += dt; if (this.reste > 0 && (this.reste -= dt) <= 0) $('#lieu').classList.remove('on'); if (this.reste > 0 && J.alerte) { this.reste = 0; $('#lieu').classList.remove('on'); }
    if ((this.att -= dt) > 0) return; this.att = .3; const l = lieu(J.v.p.x, J.v.p.z, this.ici); if (l !== this.ici) { this.ici = l; this.dit = l; $('#ou').textContent = l ? l[0] : ''; }
    if (!this.dit || this.t < this.libre || J.alerte || J.scene_nid || J.hud.mt > 0 && innerWidth < 760) return; const n = this.dit; this.dit = null; if (this.t - (this.vus.get(n) ?? -1e3) < 150) return; // pas deux fois le même nom en deux minutes et demie
    this.vus.set(n, this.t); this.reste = n[5] === 1 ? 4.2 : 3; this.libre = this.t + this.reste + 2; const e = $('#lieu'); e.firstChild.textContent = n[0]; e.lastChild.textContent = sous(n); e.className = 'on' + (n[5] === 1 ? '' : ' pt'); J.carte?.decouvre(n[2], n[3], Math.min(560, Math.max(230, n[4] * .9))); // un lieu annoncé apparaît sur la carte
  }
}
