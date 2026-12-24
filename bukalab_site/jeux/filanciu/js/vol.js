// Le vol. Polaire calculée d'après la théorie du vol des oiseaux (traînée parasite + traînée induite) pour un milan d'un kilo et 1,55 m d'envergure ; l'air monte dans les ascendances et le long des versants au vent.
import * as THREE from 'three';
import { U } from './air.js';
import { sol, pente, couvert, surEau, DEMI, ZN, ZS } from './monde.js';
import { BASE } from './ciel.js';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, G = 9.81;
const M = 1, S = .31, B = 1.55, RHO = 1.2, CD0 = .034, KA = .5 * RHO * S * CD0 / (M * G), KB = 2 * 1.1 * M * G / (RHO * Math.PI * B * B);
/** Vitesse de chute (m/s) à la vitesse air V pour un facteur de charge n. */
export const chute = (V, n = 1, frein = 0) => KA * V ** 3 * (1 + frein * 5) + KB * n * n / V;
export class Vent { // ascendances : une par cumulus, d'autres sans nuage, plus la brise de pente
  constructor() { this.w = new THREE.Vector2(3, 1.2); this.th = []; this.n = new THREE.Vector3(); this.force = 1; }
  /** seme(graine, force 0-1, nombre) : place les ascendances sur les terrains ensoleillés et dégagés. */
  seme(gr, force, nb = 9) { this.force = force; let s = gr * 7919 + 13; const r = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296); this.th = []; const n = new THREE.Vector3(); const plante = (nb, zc, dz, ec = 900, f = 1) => { for (let k = 0; k < 700 && this.th.length < nb; k++) { const x = (r() - .5) * 5400, z = zc + (r() - .5) * dz; if (surEau(x, z) || couvert(x, z) > 4) continue; pente(x, z, n); if (n.dot(U.uSun.value) < .35) continue; if (this.th.some(t => Math.hypot(t.x - x, t.z - z) < ec)) continue; this.th.push({ x, z, r: 75 + r() * 60, w: (2.0 + r() * 1.9) * force * f, ph: r() * 6.28, g: sol(x, z) }); } }; plante(nb, 0, 5400); const c = Math.min(14, nb + 5); plante(c, -4700, 3000); // les dernières jalonnent la route de la baie
    plante(c + 11, 0, 5600, 620, .85); plante(c + 18, -4500, 3400, 620, .85); this.neuf = true; // thermiques purs : l'air monte aussi sans former de nuage
    U.uNua.value.forEach((v, i) => { const t = this.th[i]; if (t) { const d = this.derive(t, BASE); v.set(d[0], d[1], 230 + t.r * 2.1, force > .15 ? .72 + .22 * Math.min(1, t.w / 3.5) : 0); } else v.w = 0; }); }
  /** Force l'ascendance i à un endroit donné, avec son nuage. */
  place(i, x, z, w) { this.th[i] = { x, z, r: 95, w, ph: 0, g: sol(x, z) }; const d = this.derive(this.th[i], BASE); U.uNua.value[i].set(d[0], d[1], 400, .92); this.neuf = true; }
  derive(t, y) { const h = Math.max(0, y - t.g); return [t.x + this.w.x * h * .16, t.z + this.w.y * h * .16]; }
  /** Vitesse verticale de l'air (m/s) au point donné. */
  monte(x, y, z) { let w = 0; const g = sol(x, z), h = y - g; for (const t of this.th) { const [cx, cz] = this.derive(t, y), d = Math.hypot(x - cx, z - cz), R = t.r * (1 + Math.max(0, h) / 1500), q = d / R; if (q > 2.2) continue; const v = sm(8, 90, h) * (1 - sm(BASE - 260, BASE - 20, y)), pulse = .85 + .15 * Math.sin(U.uTime.value * .11 + t.ph); w += t.w * v * pulse * (Math.exp(-q * q) * 1.12 - .16 * Math.exp(-(q - 1.6) * (q - 1.6) * 3)); }
    pente(x, z, this.n); const p = -(this.n.x * this.w.x + this.n.z * this.w.y) / this.n.y; w += p * 1.05 * Math.exp(-Math.max(0, h - 8) / 170) * sm(-2, 12, h); if (surEau(x, z)) w -= .35 * sm(0, 20, h); return w; }
}
/** Dynamique du milan : roulis et assiette commandés, vitesse, battement, collisions. */
export class Vol {
  constructor(vent) { this.vent = vent; this.p = new THREE.Vector3(); this.V = 9; this.cap = 0; this.roul = 0; this.tang = 0; this.bat = 0; this.ph = 0; this.vario = 0; this.n = 1; this.vz = 0; this.frein = 0; this.pique = 0; this.air = 0; this.effort = 0; this.vit = new THREE.Vector3(); this.K = 1.75; this.charge = 0; this.sway = 0; this.T = 1; }
  pose(x, y, z, cap, V = 9) { this.p.set(x, y, z); this.cap = cap; this.V = V; this.roul = this.tang = 0; this.vz = 0; this.bat = 0; }
  /** c : { r roulis -1..1, t assiette -1 (piquer)..1 (cabrer), b battre 0..1, f frein 0..1, v vivacité, e effet de sol 0..1 } ; dt réel, le vol est accéléré de K. */
  pas(dt, c) {
    const h = dt * this.K, V = this.V; this.roul += (cl(c.r, -1, 1) * 1.02 - this.roul) * (1 - Math.exp(-dt * 4.2 * (c.v ?? 1))); const at = c.t > 0 ? c.t * .52 : c.t * .98; this.tang += (at - this.tang) * (1 - Math.exp(-dt * 3.4)); this.bat += (c.b - this.bat) * (1 - Math.exp(-dt * 5)); this.frein += ((c.f || 0) - this.frein) * (1 - Math.exp(-dt * 4)); this.pique = sm(.25, .9, -this.tang / .98);
    const n = this.n = 1 / Math.max(.45, Math.cos(this.roul)), dec = sm(5.6, 4.6, V); // décrochage : le nez tombe tout seul
    const gam = this.tang * (1 - dec) - dec * .5 - .058, k = this.charge, sink = chute(V, n * (1 + k * .16), this.frein + k * .12 - this.pique * .06) * (1 - .45 * (c.e || 0)); // près du sol, l'aile porte mieux
    // énergie : la traînée ralentit, la pente accélère, les ailes poussent
    const pous = this.bat * (4.8 - 2.9 * sm(9, 15, V)) * (1 + .30 * (c.e || 0)) * (1 - k * .25); let a = -G * Math.sin(gam) - G * sink / V + pous; if (V < 5) a += (5 - V) * 2; this.V = cl(V + a * h, 4.2, 27); this.gam = gam;
    const tr = G * Math.tan(this.roul) / Math.max(6, this.V) * .92; this.cap += tr * h; this.tr = tr;
    this.air = this.vent.monte(this.p.x, this.p.y, this.p.z); const Vh = this.V * Math.cos(gam); this.vz = this.V * Math.sin(gam) + this.air; const wk = .55; this.vit.set(Math.sin(this.cap) * Vh + this.vent.w.x * wk, this.vz, -Math.cos(this.cap) * Vh + this.vent.w.y * wk); const T = this.T; this.p.x += this.vit.x * h * T; this.p.y += this.vit.y * h * (.5 + .5 * T); this.p.z += this.vit.z * h * T; this.vario += (this.vz - this.vario) * (1 - Math.exp(-dt * 2.5)); this.effort = this.bat;
    // bords de la carte : le vent ramène doucement vers la vallée
    const L = DEMI - 160, ex = Math.max(0, Math.abs(this.p.x) - L), ez = Math.max(0, this.p.z - ZS + 160, ZN + 160 - this.p.z); this.large = this.p.z < ZN + 160; this.bord = Math.max(ex, ez); if (this.bord > 0) { const v = Math.atan2(-this.p.x, this.p.z - cl(this.p.z, -4200, 1800)); let d = v - this.cap; d = Math.atan2(Math.sin(d), Math.cos(d)); this.cap += d * dt * cl(this.bord / 60) * 1.6; this.p.x = cl(this.p.x, -DEMI + 40, DEMI - 40); this.p.z = cl(this.p.z, ZN + 40, ZS - 40); }
    if (this.p.y > BASE - 60) { this.p.y = Math.min(this.p.y, BASE - 40); }
    this.ph += dt * (2.35 + .5 * this.bat) * (this.bat > .04 ? 1 : 0); if (this.bat <= .04) this.ph = this.ph % 1 < .02 ? 0 : this.ph;
  }
}
