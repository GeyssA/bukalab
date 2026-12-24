// La petite faune : papillons de Corse peints à la main, lézards (lezards.js),
// couleuvre verte et jaune qui traverse le maquis, milan royal, corneille mantelée.
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, damp, wrapA, rng, noise3, cell3 } from './util.js';
import { mesh, smin, ell, cap } from './sdf.js';
import { patch } from './plants.js';
import * as W from './world.js';
import { Lezards } from './lezards.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
// ---------- papillons : une aile droite peinte (avant en haut), miroir pour la gauche ----------
function wing(paint, shape) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const fw = new Path2D(), hw = new Path2D(), [tip, fy, tail] = shape;
  fw.moveTo(6, 44); fw.bezierCurveTo(70, 8, 170, 4, 248, tip); fw.bezierCurveTo(238, fy, 214, 128, 200, 136); fw.bezierCurveTo(140, 128, 60, 122, 6, 118); fw.closePath();
  hw.moveTo(6, 104); hw.bezierCurveTo(90, 100, 172, 112, 182, 138); hw.bezierCurveTo(190, 176, 160, 216, 120, 232); if (tail) { hw.lineTo(112, 232 + tail); hw.lineTo(98, 232 + tail); hw.lineTo(100, 236); } hw.bezierCurveTo(70, 246, 30, 230, 6, 196); hw.closePath();
  for (const [p, k] of [[hw, 1], [fw, 0]]) { x.save(); x.clip(p); paint(x, k); x.restore(); x.strokeStyle = 'rgba(20,14,10,.55)'; x.lineWidth = 2; x.stroke(p); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const fill = (x, c) => { x.fillStyle = c; x.fillRect(0, 0, 256, 256); };
const dot = (x, a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
const veins = (x, c, w = 1.4) => { x.strokeStyle = c; x.lineWidth = w; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(6, 70 + i * 8); x.quadraticCurveTo(110, 40 + i * 20, 250 - i * 10, 20 + i * 30); x.stroke(); } };
const edge = (x, c, w, k) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); if (k) { x.moveTo(184, 130); x.bezierCurveTo(190, 176, 160, 216, 120, 232); x.bezierCurveTo(70, 246, 30, 230, 6, 196); } else { x.moveTo(248, 26); x.bezierCurveTo(238, 70, 214, 128, 200, 136); x.moveTo(80, 12); x.bezierCurveTo(170, 4, 230, 10, 248, 26); } x.stroke(); };
const BF = {
  hospiton: { s: .52, sh: [24, 70, 18], p: (x, k) => { fill(x, '#f0d24a'); veins(x, 'rgba(30,20,10,.6)'); if (k) { edge(x, '#17110c', 46, 1); for (let i = 0; i < 6; i++) dot(x, 160 - i * 26, 196 + Math.sin(i) * 14, 6, '#5d8fd6'); dot(x, 28, 214, 9, '#d8402a'); } else { x.fillStyle = '#17110c'; x.fillRect(0, 0, 60, 256); for (const a of [80, 128, 170]) x.fillRect(a, 0, 14, 140); edge(x, '#17110c', 40, 0); for (let i = 0; i < 6; i++) dot(x, 236 - i * 9, 40 + i * 17, 5, '#f0d24a'); } } },
  jasius: { s: .56, sh: [30, 80, 26], p: (x, k) => { fill(x, '#3a2416'); edge(x, '#e58a2a', 34, k); edge(x, '#1b120b', 8, k); if (k) for (let i = 0; i < 5; i++) dot(x, 150 - i * 25, 214 - i * 2, 4, '#7fb8c8'); else dot(x, 200, 60, 5, '#e58a2a'); } },
  cleopatra: { s: .42, sh: [6, 62, 0], p: (x, k) => { fill(x, k ? '#e9e26a' : '#f3ec5e'); veins(x, 'rgba(150,140,40,.4)', 1); if (!k) { const g = x.createRadialGradient(100, 70, 4, 100, 70, 90); g.addColorStop(0, 'rgba(240,140,30,.95)'); g.addColorStop(1, 'rgba(240,140,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } dot(x, k ? 110 : 130, k ? 160 : 76, 5, '#e47a20'); } },
  paramegaera: { s: .32, sh: [30, 78, 0], p: (x, k) => { fill(x, '#d9883a'); veins(x, 'rgba(70,40,16,.75)', 2.2); edge(x, '#5a3416', 18, k); if (k) for (let i = 0; i < 4; i++) { dot(x, 150 - i * 28, 200, 9, '#2b1a0e'); dot(x, 150 - i * 28, 200, 3, '#f5eedc'); } else { dot(x, 206, 48, 13, '#1b120b'); dot(x, 206, 48, 4, '#f5eedc'); } } },
  corinna: { s: .22, sh: [34, 82, 0], p: (x, k) => { fill(x, '#e09a46'); edge(x, '#7a4a22', 22, k); if (k) { x.fillStyle = 'rgba(110,70,30,.6)'; x.fillRect(0, 0, 256, 150); for (let i = 0; i < 3; i++) dot(x, 140 - i * 30, 206, 6, '#3b2414'); } else { dot(x, 214, 44, 10, '#20140b'); dot(x, 214, 44, 3, '#f5eedc'); } } },
  pandora: { s: .5, sh: [26, 74, 0], p: (x, k) => { fill(x, '#c99c50'); const g = x.createLinearGradient(0, 0, 120, 0); g.addColorStop(0, 'rgba(90,110,70,.9)'); g.addColorStop(1, 'rgba(90,110,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) dot(x, 70 + i * 28 + r * 6, (k ? 140 : 30) + r * 24, 5, '#20160c'); edge(x, '#3a2a14', 10, k); } },
  vulcain: { s: .42, sh: [28, 74, 0], p: (x, k) => { fill(x, '#1d1612'); if (k) edge(x, '#d8401f', 22, 1); else { x.strokeStyle = '#d8401f'; x.lineWidth = 22; x.beginPath(); x.moveTo(90, 18); x.lineTo(170, 132); x.stroke(); for (const [a, b] of [[222, 34], [204, 52], [236, 60], [190, 30]]) dot(x, a, b, 6, '#f4efe6'); } } },
  souci: { s: .35, sh: [24, 72, 0], p: (x, k) => { fill(x, '#f08c1c'); edge(x, '#22180e', 34, k); edge(x, k ? '#f0b040' : '#e8a030', 4, k); dot(x, k ? 100 : 120, k ? 166 : 72, 7, k ? '#f6c060' : '#22180e'); } },
};
const FLIGHT = { mars: ['paramegaera', 'hospiton'], mai: ['hospiton', 'corinna', 'souci', 'paramegaera', 'cleopatra'], juin: ['cleopatra', 'corinna', 'pandora', 'hospiton', 'souci'], juillet: ['corinna', 'pandora', 'jasius', 'souci', 'cleopatra'], aout: ['jasius', 'pandora', 'souci'], septembre: ['jasius', 'souci', 'vulcain', 'paramegaera'], novembre: ['vulcain', 'souci', 'paramegaera'] };

// ---------- oiseaux : corps en SDF, ailes en lames articulées ----------
function wingGeo(span, chord, cols, fingers) { // aile droite, le long de +x, bord d'attaque vers +z
  const P = [], C = [], I = [], seg = 7; for (let i = 0; i <= seg; i++) { const u = i / seg, x = u * span, w = chord * (1 - .25 * u) * (fingers && u > .7 ? 1 - (u - .7) * 1.4 : 1), f = .32 * chord * (1 - u * .3), c = cols(u); P.push(x, 0, f, x, 0, f - w); C.push(...c, ...c.map(v => v * .8)); if (i < seg) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
let BM = null; const bmat = () => BM ||= patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { fade: true, th: 34 });
export function bird(scene, kind) {
  const crow = kind === 'corneille', root = new THREE.Group(), K = crow ? 1 : 1.25, grey = [.16, .155, .15], blk = [.03, .03, .035], ruf = [.48, .2, .08], pale = [.72, .66, .6];
  const body = mesh((x, y, z) => { let d = ell(x, y, z, 0, 0, 0, .75 * K, .7 * K, 1.6 * K); d = smin(d, ell(x, y, z, 0, .3 * K, 1.6 * K, .5 * K, .5 * K, .6 * K), .4 * K); d = smin(d, cap(x, y, z, 0, .25 * K, 2 * K, 0, .05 * K, (crow ? 2.75 : 2.45) * K, .2 * K, .05 * K), .1); return smin(d, ell(x, y, z, 0, .05, -2 * K, (crow ? .5 : .75) * K, .12, 1.1 * K), .35); }, [-1.2 * K, -1 * K, -3.4 * K], [1.2 * K, 1.1 * K, 3.1 * K], .12, (x, y, z) => crow ? (z > 1.1 * K || z < -1.5 * K || (z > .5 && y < -.1) ? blk : grey) : z > 2.3 * K ? [.75, .6, .2] : z > 1.2 * K ? [.75, .72, .68] : z < -1.4 * K ? ruf : mix(ruf, [.3, .14, .06], smooth(.2, -.5, y)));
  const mb = new THREE.Mesh(body, bmat()); mb.castShadow = true; root.add(mb);
  const span = crow ? 4.6 : 7.8, chord = crow ? 1.5 : 2.2, W2 = wingGeo(span, chord, crow ? () => blk : u => u > .8 ? blk : u > .62 ? [.85, .82, .78] : ruf, true), wl = [];
  for (const s of [1, -1]) { const p = new THREE.Group(); p.position.set(s * .5 * K, .35 * K, .4 * K); const m = new THREE.Mesh(W2, bmat()); m.scale.x = s; m.castShadow = true; p.add(m); root.add(p); wl.push(p); }
  if (!crow) { const t = new THREE.Mesh(wingGeo(2.4, 1.6, () => ruf, false), bmat()); t.rotation.y = Math.PI / 2; t.position.set(0, 0, -1.6); t.castShadow = true; root.add(t); } // queue fourchue suggérée
  scene.add(root); return { root, wl, crow };
}
function mix(a, b, t) { return a.map((v, i) => lerp(v, b[i], t)); }

// ---------- couleuvre verte et jaune (Hierophis viridiflavus) ----------
// Un tube qui suit la trace de la tête : le corps passe exactement là où la tête est passée, comme une vraie couleuvre.
// Environ 1,2 m. Dos noir ; taches jaune-vert en barres transversales à l'avant, en lignes vers la queue ; ventre jaunâtre.
export function snake(scene) {
  const N = 64, M = 10, L = 12, ds = L / N, pos = new Float32Array((N * M + 2) * 3), col = new Float32Array((N * M + 2) * 3), idx = [], R = [];
  for (let i = 0; i < N; i++) { const u = i / (N - 1); R.push(i < 3 ? .17 + i * .035 : i < 5 ? .25 - (i - 3) * .03 : .2 * Math.pow(1 - smooth(.55, 1, u) * .93, 1) * (1 + .15 * smooth(.05, .3, u) - .15 * smooth(.3, .6, u))); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = j / M * TAU, up = Math.sin(a), k = (i * M + j) * 3, u = i / (N - 1), sd = Math.cos(a);
    let c = [.016, .016, .013];
    const Y = [.2, .18, .04], ac = Math.abs(sd), front = u < .4 + .06 * Math.sin(a * 3);
    if (i > 4 && front && i % 3 === 0 && up > -.4 && Math.sin(a * 6 + i * 1.3) > .1) c = Y; // barres de tirets jaunes à l'avant
    if (i > 4 && !front && up > 0 && ac > .45 && ac < .7 && (i % 4 !== 0)) c = Y; // fines lignes vers la queue
    if (i <= 4 && up > .3 && i % 2 === 0 && Math.sin(a * 5) > .5) c = [.17, .15, .04]; // marques jaunes sur la tête
    if (up < -.75) c = [.17, .16, .08];
    col.set(c, k); }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, c, b, b, c, d); }
  const tip = N * M, nose = N * M + 1; col.set([.016, .016, .013], tip * 3); col.set([.016, .016, .013], nose * 3);
  for (let j = 0; j < M; j++) { const a = (N - 1) * M + j, b = (N - 1) * M + (j + 1) % M; idx.push(a, b, tip); const c = j, d = (j + 1) % M; idx.push(nose, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { fade: true, th: 30 }), mesh_ = new THREE.Mesh(geo, mat); mesh_.castShadow = true; mesh_.frustumCulled = false; mesh_.visible = false; scene.add(mesh_);
  const s = { mesh: mesh_, head: V3(), yaw: 0, ph: 0, trail: [], mode: 'off', t: 0, wait: 15 };
  const P = V3(), T = V3(), S = V3(), Up = V3(0, 1, 0);
  s.pose = () => { // échantillonne la trace tous les ds
    const tr = s.trail; let ti = 0, acc = 0, prev = s.head.clone();
    for (let i = 0; i < N; i++) { const want = i * ds; while (ti < tr.length - 1) { const seg = prev.distanceTo(tr[ti]); if (acc + seg >= want) break; acc += seg; prev = tr[ti]; ti++; }
      const nx = tr[Math.min(ti, tr.length - 1)], seg = Math.max(1e-4, prev.distanceTo(nx)), f = clamp((want - acc) / seg, 0, 1); P.lerpVectors(prev, nx, f); T.subVectors(prev, nx); if (T.lengthSq() < 1e-8) T.set(Math.sin(s.yaw), 0, Math.cos(s.yaw)); T.y = 0; T.normalize(); S.crossVectors(Up, T).normalize();
      const r = R[i], lift = i < 3 ? .1 : 0; P.y = W.height(P.x, P.z) + r * .72 + lift;
      for (let j = 0; j < M; j++) { const a = j / M * TAU, k = (i * M + j) * 3; pos[k] = P.x + S.x * Math.cos(a) * r; pos[k + 1] = P.y + Math.sin(a) * r * .75; pos[k + 2] = P.z + S.z * Math.cos(a) * r; }
      if (i === 0) { pos[(N * M + 1) * 3] = P.x + T.x * .16; pos[(N * M + 1) * 3 + 1] = P.y - .03; pos[(N * M + 1) * 3 + 2] = P.z + T.z * .16; }
      if (i === N - 1) { pos[N * M * 3] = P.x - T.x * .25; pos[N * M * 3 + 1] = P.y; pos[N * M * 3 + 2] = P.z - T.z * .25; } }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  };
  return s;
}

export class Fauna {
  constructor(scene) {
    this.scene = scene; this.mat = {}; this.bf = []; const body = new THREE.CylinderGeometry(.035, .02, .5, 5).rotateX(Math.PI / 2), bm = new THREE.MeshLambertMaterial({ color: 0x1a120c });
    for (const k in BF) { const t = wing(BF[k].p, BF[k].sh); this.mat[k] = patch(new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide }), { th: 27 }); }
    const g = new THREE.PlaneGeometry(1, 1).translate(.5, 0, 0).rotateX(Math.PI / 2);
    for (let i = 0; i < 18; i++) { const o = new THREE.Group(), a = new THREE.Mesh(g, this.mat.souci), b = new THREE.Mesh(g, this.mat.souci); b.scale.x = -1; const c = new THREE.Mesh(body, bm); o.add(a, b, c); o.visible = false; scene.add(o); this.bf.push({ o, a, b, p: V3(1e4, 0, 0), s: Math.random() * 99, y: 0, rest: 0, k: 'souci', perch: null }); }
    this.lez = new Lezards(scene);
    this.snake = snake(scene);
    this.kite = bird(scene, 'milan'); this.kite.a = 0; this.crow = bird(scene, 'corneille'); this.crow.root.visible = false; Object.assign(this.crow, { kind: 'bird', pos: V3(), yaw: 0, mode: 'off', alert: 0, t: 0, perch: null, fl: 0 }); this.month = 'mai'; this.hunt = false;
  }
  season(m, hunt = false) { this.month = m; this.hunt = hunt; const L = FLIGHT[m]; this.bf.forEach((f, i) => { f.k = L[i % L.length]; f.a.material = f.b.material = this.mat[f.k]; const s = BF[f.k].s * .8; f.o.scale.setScalar(s / .52 * .52); f.sc = s; f.p.set(1e4, 0, 0); }); this.lez.saison(); this.snake.mode = 'off'; this.snake.mesh.visible = false; this.snake.wait = 8 + Math.random() * 20; const c = this.crow; c.mode = hunt ? 'perch' : 'off'; c.alert = 0; c.root.visible = hunt; c.perch = null; }
  list() { const L = []; for (const f of this.bf) if (f.o.visible) L.push({ x: f.o.position.x, y: f.o.position.y, z: f.o.position.z, r: .9, key: f.k }); L.push(...this.lez.list()); const sn = this.snake; if (sn.mesh.visible) L.push({ x: sn.head.x, y: sn.head.y + .2, z: sn.head.z, r: 1.6, key: 'viridiflavus' }); if (this.kite.root.visible) L.push({ x: this.kite.root.position.x, y: this.kite.root.position.y, z: this.kite.root.position.z, r: 9, key: 'milan' }); if (this.crow.root.visible) L.push({ x: this.crow.pos.x, y: this.crow.pos.y + 1, z: this.crow.pos.z, r: 3, key: 'corneille' }); return L; }
  crawl(dt, g, on) {
    const s = this.snake, me = g.me;
    if (s.mode === 'off') { s.wait -= dt; if (!on || s.wait > 0) return; const a = Math.random() * TAU, r = 26 + Math.random() * 10, x = me.pos.x + Math.cos(a) * r, z = me.pos.z + Math.sin(a) * r; if (Math.abs(x) > W.PLAY - 10 || Math.abs(z) > W.PLAY - 10) { s.wait = 2; return; } s.head.set(x, W.height(x, z), z); s.yaw = Math.atan2(me.pos.x - x, me.pos.z - z) + (Math.random() < .5 ? 1 : -1) * (.25 + Math.random() * .3); s.trail.length = 0; for (let i = 0; i < 40; i++) s.trail.push(s.head.clone().addScaledVector(V3(Math.sin(s.yaw), 0, Math.cos(s.yaw)), -i * .4)); s.mode = 'go'; s.t = 0; s.mesh.visible = true; }
    s.t += dt; const d = Math.hypot(s.head.x - me.pos.x, s.head.z - me.pos.z);
    if (s.mode === 'go' && (d < 5 * Math.max(g.size, .6) || s.t > 22)) { s.mode = 'flee'; const away = Math.atan2(s.head.x - me.pos.x, s.head.z - me.pos.z); s.yaw += clamp(wrapA(away - s.yaw), -1.2, 1.2); }
    const sp = s.mode === 'flee' ? 15 : 6.5; s.ph += dt * sp * .55; const yw = s.yaw + Math.sin(s.ph) * .55;
    s.head.x += Math.sin(yw) * sp * dt; s.head.z += Math.cos(yw) * sp * dt; s.head.y = W.height(s.head.x, s.head.z);
    if (s.head.distanceTo(s.trail[0]) > .12) { s.trail.unshift(s.head.clone()); if (s.trail.length > 260) s.trail.pop(); }
    if (d > 70 || s.mode === 'flee' && s.t > 30) { s.mode = 'off'; s.mesh.visible = false; s.wait = 25 + Math.random() * 40; return; }
    s.pose();
  }
  threats() { return this.crow.mode !== 'off' && this.crow.root.visible ? [this.crow] : []; }
  flap(b, rate, amp, dt) { b.fl = (b.fl || 0) + dt * rate; const w = Math.sin(b.fl * TAU) * amp; b.wl[0].rotation.z = w; b.wl[1].rotation.z = -w; }
  /** g : { me, sun (0-1), clock, rain, vis(), hidden(), size, hit() } */
  update(dt, g) {
    const { me, clock: t } = g, day = g.sun > .15, wet = g.rain > .3;
    // papillons
    for (const f of this.bf) {
      const on = day && !wet; f.o.visible = on; if (!on) continue; if (f.p.distanceTo(me.pos) > 52) { const a = Math.random() * TAU, r = 16 + Math.random() * 28; f.p.set(me.pos.x + Math.cos(a) * r, 0, me.pos.z + Math.sin(a) * r); f.rest = 0; }
      if (f.rest > 0) { f.rest -= dt; const w = .25 + .2 * Math.sin(t * 1.3 + f.s); f.a.rotation.z = w; f.b.rotation.z = -w; f.o.position.set(f.p.x, W.height(f.p.x, f.p.z) + .5, f.p.z); if (Math.hypot(f.p.x - me.pos.x, f.p.z - me.pos.z) < 3) f.rest = 0; continue; }
      const a = Math.sin(t * .5 + f.s) * 2.4 + Math.sin(t * 1.3 + f.s * 2) * 1.1 + f.s, v = f.k === 'jasius' || f.k === 'pandora' ? 5.5 : 3.6; f.p.x += Math.sin(a) * v * dt; f.p.z += Math.cos(a) * v * dt; f.y = 2.2 + Math.sin(t * .8 + f.s) * 1.2 + Math.sin(t * 4 + f.s) * .35;
      f.o.position.set(f.p.x, W.height(f.p.x, f.p.z) + f.y, f.p.z); f.o.rotation.y = a; const w = Math.sin(t * (f.sc > .6 ? 11 : 17) + f.s) * .95; f.a.rotation.z = w; f.b.rotation.z = -w; if (Math.random() < dt * .05) f.rest = 2 + Math.random() * 5;
    }
    this.lez.update(dt, me, g.dir, day && !wet && this.month !== 'novembre', g.size);
    // couleuvre verte et jaune : elle traverse, rapide, et file si la tortue est trop près
    this.crawl(dt, g, day && !wet && this.month !== 'novembre');
    // milan royal : il tourne haut, son ombre passe sur le maquis
    const k = this.kite; k.root.visible = g.sun > .05 && !wet; if (k.root.visible) { k.a += dt * .085; const cx = me.pos.x + 30 * Math.sin(t * .013), cz = me.pos.z - 20, r = 95, h = 150 + 25 * Math.sin(t * .05); k.root.position.set(cx + Math.cos(k.a) * r, W.height(cx, cz) + h, cz + Math.sin(k.a) * r); k.root.rotation.set(0, -k.a, 0); k.root.rotateZ(-.32); this.flap(k, .5, Math.sin(t * .2) > .8 ? .22 : .03, dt); }
    // corneille : chasse les nouveau-nés (septembre)
    const c = this.crow; if (c.mode === 'off') return; c.t += dt; const v = g.vis(), dc = Math.hypot(c.pos.x - me.pos.x, c.pos.z - me.pos.z);
    if (!c.perch || c.mode === 'leave' && c.t > 6) { const P = W.shrubs.filter(s => (s.sp === 'arbousier' || s.sp === 'liege' || s.sp === 'bruyere') && !s.dead && Math.hypot(s.x - me.pos.x, s.z - me.pos.z) > 18 && Math.hypot(s.x - me.pos.x, s.z - me.pos.z) < 40); const s = P[Math.floor(Math.random() * P.length)] || W.shrubs[0]; c.perch = { x: s.x, y: s.y + s.h * .95, z: s.z }; c.mode = 'perch'; c.pos.set(c.perch.x, c.perch.y, c.perch.z); c.t = 0; c.alert = 0; }
    if (c.mode === 'perch') { c.alert = clamp(c.alert + (v > .3 && dc < 46 ? v * smooth(46, 8, dc) * .24 : -.2) * dt); if (dc < 50) g.seen?.(); c.yaw = Math.atan2(me.pos.x - c.pos.x, me.pos.z - c.pos.z); this.flap(c, 0, 0, dt); c.wl.forEach((w, i) => { w.scale.set(.3, 1, 1); w.rotation.set(0, (i ? 1 : -1) * 1.35, 0); }); if (c.alert >= 1) { c.mode = 'dive'; c.t = 0; g.caw?.(); } }
    if (c.mode !== 'perch') c.wl.forEach(w => { w.scale.set(1, 1, 1); w.rotation.y = 0; });
    if (c.mode === 'dive') { const tx = me.pos.x, tz = me.pos.z, ty = W.height(tx, tz) + .3, dx = tx - c.pos.x, dy = ty - c.pos.y, dz = tz - c.pos.z, l = Math.hypot(dx, dy, dz), sp = 15; c.yaw = Math.atan2(dx, dz); c.pos.x += dx / l * sp * dt; c.pos.y += dy / l * sp * dt; c.pos.z += dz / l * sp * dt; this.flap(c, 3.4, .7, dt); if (g.hidden() || (v < .3 && c.t > .5)) { c.mode = 'leave'; c.t = 0; g.lost?.(); } else if (l < 1.4) { c.mode = 'leave'; c.t = 0; g.hit(); } }
    else if (c.mode === 'leave') { c.pos.y += dt * 6; c.pos.x += Math.sin(c.yaw) * 12 * dt; c.pos.z += Math.cos(c.yaw) * 12 * dt; this.flap(c, 3, .7, dt); }
    c.root.position.copy(c.pos); c.root.rotation.set(c.mode === 'dive' ? .35 : 0, c.yaw, 0);
  }
}
