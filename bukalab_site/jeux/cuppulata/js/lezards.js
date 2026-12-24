// Les lézards du maquis : corps d'un seul tenant (sections successives), peau d'écailles peinte, squelette complet.
// Lézard tyrrhénien (Podarcis tiliguerta) au soleil, algyroïde de Fitzinger (Algyroides fitzingeri) à l'ombre dans la litière.
// Chacun a un buisson pour refuge : il en sort à pied, se chauffe, avance par courtes courses, et y retourne quand on approche.
import * as THREE from 'three';
import * as W from './world.js';
import { TAU, clamp, lerp, smooth, damp, wrapA, noise3, cell3 } from './util.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// [z, demi-largeur, demi-hauteur, hauteur du centre] du museau au bout de la queue, en unités de 10 cm (corps de 6 cm, queue de 11 cm)
const SEC = [[.345, .004, .004, .062], [.338, .013, .011, .062], [.32, .021, .016, .063], [.295, .028, .021, .065], [.265, .035, .026, .068], [.235, .042, .031, .069], [.2, .046, .034, .068], [.17, .043, .033, .066], [.14, .038, .031, .063], [.11, .042, .033, .06], [.07, .051, .037, .057], [.02, .058, .041, .053], [-.05, .063, .043, .05], [-.12, .061, .042, .049], [-.18, .053, .038, .048], [-.23, .045, .034, .046], [-.27, .04, .032, .043], [-.31, .037, .032, .04], [-.4, .031, .028, .033], [-.55, .025, .023, .026], [-.75, .0185, .0175, .02], [-1, .012, .0115, .0135], [-1.2, .0075, .0075, .009], [-1.38, .0035, .0035, .005], [-1.43, .0008, .0008, .003]];
const Z0 = SEC[0][0], Z1 = SEC[SEC.length - 1][0];
function sec(z) { let i = 1; while (i < SEC.length - 1 && SEC[i][0] > z) i++; const a = SEC[i - 1], b = SEC[i], p = SEC[Math.max(0, i - 2)], q = SEC[Math.min(SEC.length - 1, i + 1)], t = clamp((a[0] - z) / (a[0] - b[0])), h = k => { const m0 = (b[k] - p[k]) / 2, m1 = (q[k] - a[k]) / 2, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1; }; return [Math.max(.0006, h(1)), Math.max(.0006, h(2)), h(3)]; }

// os de l'axe (z du pivot) : le bassin est la racine ; vers l'avant le tronc, le cou, la tête ; vers l'arrière la queue
const AV = [-.24, -.12, 0, .1, .175], AR = [-.3, -.42, -.56, -.72, -.9, -1.08, -1.25];
const PAT = [ // épaule/hanche, coude/genou, poignet/cheville, longueur des doigts, direction du pied
  { p: [.036, .05, .085], c: [.098, .062, .058], m: [.122, .012, .105], d: [.03, .04, .046, .044, .03], a: .35, r: [.0165, .0125, .0095, .0085], av: 1 },
  { p: [.03, .046, -.235], c: [.098, .066, -.165], m: [.128, .014, -.225], d: [.028, .044, .058, .072, .042], a: .62, r: [.0215, .0165, .0115, .0095], av: 0 }];

function geometrie() {
  const P = [], N = [], U = [], SI = [], SW = [], I = []; const M = 28, zs = []; { let z = Z0; while (z > Z1) { zs.push(z); z -= z > .1 ? .009 : z > -.3 ? .015 : .028; } zs.push(Z1); }
  // poids le long de l'axe : 0..4 tronc et tête, 5..11 queue
  const axe = z => { if (z >= AV[0]) { let i = 0; while (i < AV.length - 1 && AV[i + 1] < z) i++; const n = Math.min(AV.length - 1, i + 1), t = i === n ? 0 : smooth(.35, 1, (z - AV[i]) / (AV[n] - AV[i])); return [i, n, 1 - t, t]; } if (z > AR[0]) { return [0, 5, 1 - smooth(AV[0], AR[0], z), smooth(AV[0], AR[0], z)]; } let i = 0; while (i < AR.length - 1 && AR[i + 1] > z) i++; const n = Math.min(AR.length - 1, i + 1), t = i === n ? 0 : smooth(.35, 1, (AR[i] - z) / (AR[i] - AR[n])); return [5 + i, 5 + n, 1 - t, t]; };
  zs.forEach((z, i) => { const [w, h, y] = sec(z), e = .002, a1 = sec(Math.min(Z0, z + e)), a0 = sec(Math.max(Z1, z - e)), dw = (a1[0] - a0[0]) / (2 * e), k = axe(z), tete = smooth(.13, .2, z);
    for (let j = 0; j <= M; j++) { const a = j / M * TAU - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), pw = lerp(.86, .7, tete), cx = Math.sign(c) * Math.pow(Math.abs(c), pw), sy = Math.sign(s) * Math.pow(Math.abs(s), s < 0 ? .72 : lerp(1, .8, tete)); // ventre plat, tête anguleuse
      P.push(cx * w, y + sy * h, z); const nx = c / w, ny = s / h, l = Math.hypot(nx, ny) || 1, nz = -dw; const L = Math.hypot(1, nz); N.push(nx / l / L, ny / l / L, nz / L); U.push(j / M, (Z0 - z) / (Z0 - Z1)); SI.push(k[0], k[1], 0, 0); SW.push(k[2], k[3], 0, 0);
      if (i && j) { const q = i * (M + 1) + j; I.push(q - 1, q, q - M - 1, q - 1, q - M - 1, q - M - 2); } } });
  const tube = (pts, rad, bones, m, uv) => { const b0 = P.length / 3; pts.forEach((p, i) => { const T = V3(...(pts[Math.min(pts.length - 1, i + 1)])).sub(V3(...pts[Math.max(0, i - 1)])).normalize(), A = V3(0, 1, 0).addScaledVector(T, -T.y).normalize(), B = V3().crossVectors(T, A); for (let j = 0; j <= m; j++) { const a = j / m * TAU, n = V3().addScaledVector(A, Math.cos(a)).addScaledVector(B, Math.sin(a)); P.push(p[0] + n.x * rad[i], Math.max(.0015, p[1] + n.y * rad[i]), p[2] + n.z * rad[i]); N.push(n.x, n.y, n.z); U.push(uv[0] + .04 * Math.cos(a), uv[1] + i * .004); const w = bones[i]; SI.push(w[0], w[1], 0, 0); SW.push(1 - w[2], w[2], 0, 0); if (i && j) { const q = b0 + i * (m + 1) + j; I.push(q - 1, q - m - 1, q, q - 1, q - m - 2, q - m - 1); } } }); };
  const lp = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  PAT.forEach((g, gi) => [1, -1].forEach((s, si) => { const mir = p => [p[0] * s, p[1], p[2]], b = 12 + (gi * 2 + si) * 3, p = mir(g.p), c = mir(g.c), m = mir(g.m), ex = gi ? 3 : 1, ax = gi ? 0 : 3; // 3 os par patte
    const pts = [], rad = [], bo = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push(lp(p, c, t)); rad.push(lerp(g.r[0], g.r[1], t) * (1 + .12 * Math.sin(t * Math.PI))); bo.push([b, b + 1, i === 5 ? .5 : i === 4 ? .2 : 0]); } for (let i = 1; i <= 5; i++) { const t = i / 5; pts.push(lp(c, m, t)); rad.push(lerp(g.r[1], g.r[2], t) * (1 + .15 * Math.sin(t * Math.PI))); bo.push(i < 2 ? [b, b + 1, .8] : i > 3 ? [b + 1, b + 2, i === 5 ? .6 : .2] : [b + 1, b + 1, 0]); }
    pts[0] = lp(p, [0, p[1], p[2]], .5); tube(pts, rad, bo, 10, [.5, (Z0 - g.p[2]) / (Z0 - Z1)]);
    // paume et doigts : fins, écartés, griffus
    const dir = a => [Math.sin(a) * s, 0, Math.cos(a)], pal = lp(m, [m[0] + dir(g.a)[0] * .02, .006, m[2] + dir(g.a)[2] * .02], 1); tube([m, lp(m, pal, .5), pal], [g.r[2], g.r[3], g.r[3] * .8], [[b + 2, b + 2, 0], [b + 2, b + 2, 0], [b + 2, b + 2, 0]], 8, [.5, .3]);
    g.d.forEach((L, k) => { const a = g.a + (gi ? (k - 2.6) * -.36 : (k - 2) * .42), d = dir(a), q = [[pal[0], .007, pal[2]], [pal[0] + d[0] * L * .45, .0095, pal[2] + d[2] * L * .45], [pal[0] + d[0] * L * .85, .004, pal[2] + d[2] * L * .85], [pal[0] + d[0] * L, .002, pal[2] + d[2] * L]]; tube(q, [.0042, .0034, .0026, .0006], q.map(() => [b + 2, b + 2, 0]), 6, [.5, .3]); }); }));
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); G.setIndex(I); G.computeBoundingSphere(); return G;
}

// ---------- la peau ----------
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], mx = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const ROBE = { tiliguerta: { rg: 46, dos: hx('#7f8048'), dos2: hx('#6a653c'), noir: hx('#30281b'), flanc: hx('#6a5a38'), clair: hx('#c9cf92'), ventre: hx('#e4dcc0'), tete: hx('#75683f'), queue: hx('#7a6c4b') }, algyroide: { rg: 24, dos: hx('#6e5232'), dos2: hx('#5f452a'), noir: hx('#2b1d12'), flanc: hx('#40301f'), clair: hx('#86683f'), ventre: hx('#e0a24a'), tete: hx('#664a2d'), queue: hx('#6b4f30') } };
function peau(k) {
  const R = ROBE[k], w = 256, h = 1024, col = new Uint8Array(w * h * 4), H = new Float32Array(w * h), nd = new Uint8Array(w * h * 4), LEN = Z0 - Z1, tl = k === 'tiliguerta';
  for (let j = 0; j < h; j++) { const z = Z0 - (j + .5) / h * LEN, [rw, rh] = sec(z), per = Math.max(.02, 4.4 * (rw + rh) / 1.4), tete = smooth(.155, .185, z), queue = smooth(-.29, -.36, z);
    for (let i = 0; i < w; i++) { const u = (i + .5) / w, a = Math.abs(((u - .5) * 2)), q = (j * w + i) * 4; // a : 0 au milieu du dos, 1 au milieu du ventre
      const sg = u < .5 ? -1 : 1, x = a * per / 2, n = noise3(sg * x * 34 + 9, z * 34, 3) - .5, n2 = noise3(sg * x * 90, z * 90, 7) - .5;
      // écailles : granules en quinconce sur le dos, anneaux sur la queue, plaques en rangs sur le ventre et la tête
      const ventre = smooth(.6, .66, a), rang = R.rg; let e, id; if (tete > .5) { const c = cell3(sg * x * 34, z * 30, 2); e = smooth(0, .16, c[0]); id = c[1]; } else if (queue > .5) { const f = z * 62, r = f - Math.floor(f), g = u * (tl ? 26 : 18), s = g - Math.floor(g); e = Math.min(smooth(0, .22, r), smooth(0, .14, Math.min(s, 1 - s))); id = noise3(Math.floor(f), Math.floor(g), 1); } else if (ventre > .5) { const f = z * 34, r = f - Math.floor(f), g = (a - .6) / .4 * 3, s = g - Math.floor(g); e = Math.min(smooth(0, .12, r), smooth(0, .08, Math.min(s, 1 - s))); id = .5; } else { const f = z * (tl ? 105 : 52), fi = Math.floor(f), g = u * rang * 1.3 + (fi % 2) * .5, r = f - fi, s = g - Math.floor(g); e = smooth(.02, .42, Math.min(r, 1 - r, Math.min(s, 1 - s) * 1.2)); id = noise3(fi * 3.1, Math.floor(g) * 2.7, 5); }
      let c; if (tl) { // dos vert olive, rang de taches sombres au milieu, bande claire en haut du flanc, flanc réticulé de brun
        c = mx(R.dos, R.dos2, smooth(-.1, .25, n)); const t1 = noise3(3, z * 40, 2) + n * .7, t2 = noise3(sg * 5, z * 34, 11) + n * .75; const med = smooth(.075, .02, a + n * .06) * smooth(.46, .62, t1); c = mx(c, R.noir, med * .8); const lat = smooth(.13, .19, a + n * .05) * smooth(.3, .24, a + n * .05) * smooth(.44, .6, t2); c = mx(c, R.noir, lat * .78); const raie = smooth(.27, .295, a + n * .02) * smooth(.35, .325, a + n * .02); c = mx(c, R.clair, raie * .8);
        const fl = smooth(.33, .36, a + n * .03) * smooth(.62, .58, a); const m = cell3(sg * x * 26, z * 22, 4); c = mx(c, mx(R.flanc, m[1] > .55 ? R.clair : R.flanc, smooth(.12, .4, m[0]) * .85), fl); c = mx(c, R.noir, fl * smooth(.2, .06, m[0]) * .8);
      } else { c = mx(R.dos, R.dos2, smooth(-.15, .2, n)); c = mx(c, R.noir, smooth(.03, .012, a) * .55); const fl = smooth(.3, .4, a + n * .04) * smooth(.64, .58, a); c = mx(c, R.flanc, fl); c = mx(c, R.noir, smooth(.2, .38, n2 + n * .6) * .5); }
      c = mx(c, R.queue, queue * (1 - ventre) * .75); if (queue > 0) c = mx(c, R.noir, queue * smooth(.35, .8, Math.sin(z * 95 + n * 2)) * smooth(.45, .3, a) * .4); if (tete > 0) { let t = mx(R.tete, R.noir, smooth(.08, .3, n2) * .5); t = mx(t, R.clair, smooth(.46, .54, a) * .55); const bande = smooth(.06, .03, Math.abs(a - .4 + (z - .2) * .25)) * smooth(.3, .2, z); t = mx(t, R.noir, bande * .65); c = mx(c, t, tete); }
      c = mx(c, R.ventre, ventre * (1 - queue * .55)); const o = lerp(tl ? .8 : .7, 1, e) * lerp(.91, 1.09, id); for (let p = 0; p < 3; p++) col[q + p] = clamp(c[p] * o, 0, 255); col[q + 3] = 255; H[j * w + i] = e * (tl ? .8 : 1.2) + (tl || ventre > .5 || tete > .5 ? 0 : .4 * smooth(.5, .1, Math.abs(((u * rang * 1.3) % 1) - .5))); } }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = (j * w + i) * 4, gx = H[j * w + (i + 1) % w] - H[j * w + (i + w - 1) % w], gy = H[Math.min(h - 1, j + 1) * w + i] - H[Math.max(0, j - 1) * w + i], f = .75, l = Math.hypot(gx * f, gy * f, 1); nd[q] = (-gx * f / l * .5 + .5) * 255; nd[q + 1] = (-gy * f / l * .5 + .5) * 255; nd[q + 2] = (1 / l * .5 + .5) * 255; nd[q + 3] = 255; }
  return [col, nd].map((b, q) => { const t = new THREE.DataTexture(b, w, h); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; if (!q) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; });
}
let GEO = null; const MAT = {}, OEIL = {};
const matiere = k => MAT[k] ||= (() => { const [m, n] = peau(k); return new THREE.MeshStandardMaterial({ map: m, normalMap: n, normalScale: new THREE.Vector2(.7, .7), roughness: .58, envMapIntensity: .3 }); })();
const oeil = () => OEIL.m ||= new THREE.MeshStandardMaterial({ color: 0x0b0805, roughness: .08, envMapIntensity: 1.4 });

export class Lezard {
  constructor(scene, k = 'tiliguerta') {
    this.k = k; GEO ||= geometrie(); const m = matiere(k); this.mats = [m]; this.root = new THREE.Group(); this.taille = k === 'tiliguerta' ? 1 : .64; this.root.scale.setScalar(this.taille); scene.add(this.root);
    const o = this.o = new THREE.SkinnedMesh(GEO, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const B = (z, y = 0, x = 0) => { const b = new THREE.Bone(); b.userData.w = [x, y, z]; return b; }, pose = (b, p) => { const q = p ? p.userData.w : [0, 0, 0], w = b.userData.w; b.position.set(w[0] - q[0], w[1] - q[1], w[2] - q[2]); p?.add(b); return b; };
    this.av = AV.map(z => B(z, sec(z)[2])); this.ar = AR.map(z => B(z, sec(z)[2])); this.av.forEach((b, i) => pose(b, this.av[i - 1])); this.ar.forEach((b, i) => pose(b, i ? this.ar[i - 1] : this.av[0])); this.pat = [];
    PAT.forEach((g, gi) => [1, -1].forEach(s => { const J = [g.p, g.c, g.m].map(p => B(p[2], p[1], p[0] * s)); pose(J[0], gi ? this.av[0] : this.av[2]); pose(J[1], J[0]); pose(J[2], J[1]); this.pat.push({ J, s, av: g.av, ph: (gi ? s > 0 : s < 0) ? 0 : .5 }); }));
    o.add(this.av[0]); this.root.add(o); o.updateMatrixWorld(true); o.bind(new THREE.Skeleton([...this.av, ...this.ar, ...this.pat.flatMap(p => p.J)]));
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.0105, 14, 10), oeil()); e.position.set(s * .0335, .0755 - sec(AV[4])[2], .262 - AV[4]); e.scale.set(.75, 1, 1.1); this.av[4].add(e); }
    this.pos = V3(); this.yaw = 0; this.v = 0; this.ph = 0; this.t = Math.random() * 20; this.tour = 0; this.traine = AR.map(() => 0); this.n = V3(0, 1, 0); this.regard = 0; this.mode = 'cache'; this.att = 2 + Math.random() * 8; this.root.visible = false;
  }
  /** Pose du corps : vague latérale liée au pas, pattes en diagonale, queue qui suit avec retard. */
  poser(dt) {
    this.t += dt; const L = this.taille, v = this.v / L, mv = smooth(.05, 1.2, v), cad = 6.4 * (1 - Math.exp(-v / 4.2)); this.ph += dt * cad; const a = this.ph * TAU, amp = .17 * mv;
    this.av.forEach((b, i) => { b.rotation.y = i === 0 ? Math.sin(a) * amp * .9 : i === 4 ? -Math.sin(a) * amp * .5 + this.regard * .6 : i === 3 ? this.regard * .4 - Math.sin(a) * amp * .5 : -Math.sin(a) * amp * .75; }); this.av[3].rotation.x = -.1 * (1 - mv) * this.guet; this.av[4].rotation.x = .1 * (1 - mv) * this.guet;
    this.traine.forEach((q, i) => { const c = clamp(-this.tour * .1, -.28, .28) * (1 + i * .05); this.traine[i] = damp(q, c, 9 - i * .9, dt); this.ar[i].rotation.y = this.traine[i] + Math.sin(a - 1 - i * .75) * amp * (.8 + i * .12) + (1 - mv) * .05 * Math.sin(this.graine + i * 1.1); });
    for (const p of this.pat) { const u = ((this.ph + p.ph) % 1 + 1) % 1, ap = u < .55, w = ap ? u / .55 : (u - .55) / .45, bal = (ap ? 1 - 2 * w : -1 + 2 * w * w * (3 - 2 * w)) * .62 * mv, lev = ap ? 0 : Math.sin(Math.PI * w) * .5 * mv; p.J[0].rotation.set(0, -bal * p.s, lev * p.s * .8); p.J[1].rotation.set(0, bal * .35 * p.s, -lev * p.s * .4); p.J[2].rotation.set(0, bal * .55 * p.s, -lev * p.s * .4); }
    const souffle = Math.sin(this.t * 5.2) * .012; this.o.scale.set(1 + souffle * (1 - mv), 1, 1); this.root.visible = this.mode !== 'cache';
    const p = this.pos; p.y = W.height(p.x, p.z); const e = .22 * L, sx = Math.sin(this.yaw), cz = Math.cos(this.yaw), hf = W.height(p.x + sx * e, p.z + cz * e), hb = W.height(p.x - sx * e, p.z - cz * e), hd = W.height(p.x + cz * e, p.z - sx * e), hg = W.height(p.x - cz * e, p.z + sx * e); const F = V3(sx * 2 * e, hf - hb, cz * 2 * e).normalize(), D = V3(cz * 2 * e, hd - hg, -sx * 2 * e).normalize(), U = V3().crossVectors(F, D).normalize(); this.n.lerp(U, 1 - Math.exp(-16 * dt)).normalize(); D.crossVectors(this.n, F).normalize(); F.crossVectors(D, this.n);
    this.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(D, this.n, F)); this.root.position.set(p.x, Math.max(p.y, (hf + hb) / 2) + .004 * L, p.z);
  }
  get guet() { return this.mode === 'repos' ? 1 : .4; }
  get graine() { return this.g0 ??= Math.random() * 9; }
  aller(x, z, v, dt) { const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz), w = wrapA(Math.atan2(dx, dz) - this.yaw), r = clamp(w * 9, -7, 7); this.tour = damp(this.tour, r, 14, dt); this.yaw += clamp(this.tour * dt, -Math.abs(w), Math.abs(w)); this.v = damp(this.v, v * Math.max(.15, Math.cos(clamp(w, -1.5, 1.5))), 16, dt); const s = Math.min(this.v * dt, d); this.pos.x += Math.sin(this.yaw) * s; this.pos.z += Math.cos(this.yaw) * s; this.bute = W.collide(this.pos, .14 * this.taille); return d; }
  arret(dt) { this.v = damp(this.v, 0, 20, dt); this.tour = damp(this.tour, 0, 14, dt); this.pos.x += Math.sin(this.yaw) * this.v * dt; this.pos.z += Math.cos(this.yaw) * this.v * dt; }
}

const libre = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .3), q = {}; for (let i = 1; i <= n; i++) { q.x = lerp(a.x, b.x, i / n); q.z = lerp(a.z, b.z, i / n); if (W.collide(q, .2) || W.dStream(q.x, q.z) < 4.6) return false; } return true; };
/** Les lézards autour de la tortue : ils n'apparaissent et ne disparaissent que sous un buisson. */
export class Lezards {
  constructor(scene) { this.L = [new Lezard(scene, 'tiliguerta'), new Lezard(scene, 'tiliguerta'), new Lezard(scene, 'algyroide')]; }
  saison() { for (const l of this.L) { l.mode = 'cache'; l.gite = null; l.root.visible = false; l.att = 1 + Math.random() * 7; } }
  list() { return this.L.filter(l => l.mode !== 'cache').map(l => ({ x: l.pos.x, y: l.pos.y + .06, z: l.pos.z, r: .75 * l.taille, key: l.k })); }
  /** Choisit un buisson bas et, à sa lisière, une place dégagée : au soleil pour l'un, à l'ombre pour l'autre. */
  installer(l, me, dir) {
    const S = W.shrubs.filter(s => { if (s.dead || s.rock || s.b > .6 || s.r < 2 || s.r > 9) return false; const d = Math.hypot(s.x - me.pos.x, s.z - me.pos.z); return d > 9 && d < 34 && W.cover(s.x + .6, s.z) > .5 && !this.L.some(o => o.gite === s); }); if (!S.length) return false;
    for (let k = 0; k < 24; k++) { const s = S[Math.floor(Math.random() * S.length)], a = Math.random() * TAU, r = s.r + .5 + Math.random() * 2.2, p = { x: s.x + Math.cos(a) * r, z: s.z + Math.sin(a) * r }; if (W.dPath(p.x, p.z) < 1 || W.dStream(p.x, p.z) < 7 || W.cover(p.x, p.z) > .3) continue; const so = W.sunlight(p.x, W.height(p.x, p.z) + .3, p.z, dir); if (l.k === 'tiliguerta' ? so < .7 : so > .75) continue; if (W.grassAt(p.x, p.z) > .55) continue; const g = { x: s.x + Math.cos(a) * s.r * .5, z: s.z + Math.sin(a) * s.r * .5 }; if (!libre(g, p)) continue; l.gite = s; l.abri = g; l.place = p; l.pos.set(g.x, 0, g.z); l.yaw = Math.atan2(p.x - g.x, p.z - g.z); l.n.set(0, 1, 0); l.v = 0; return true; } return false;
  }
  update(dt, me, dir, actif, size) {
    for (const l of this.L) {
      const d = Math.hypot(l.pos.x - me.pos.x, l.pos.z - me.pos.z), peur = d < (3.4 + me.speed * .45) * Math.max(size, .45) + .8;
      if (l.mode === 'cache') { if (!actif || (l.att -= dt) > 0) continue; if (!l.gite || Math.hypot(l.gite.x - me.pos.x, l.gite.z - me.pos.z) > 40 || Math.random() < .35) { if (!this.installer(l, me, dir)) { l.att = 3; continue; } } if (Math.hypot(l.abri.x - me.pos.x, l.abri.z - me.pos.z) < 6) { l.att = 4; continue; } l.mode = 'sort'; l.but = l.place; l.pause = 0; l.tm = 0; }
      l.tm += dt; if ((peur || !actif) && l.mode !== 'fuite') { l.mode = 'fuite'; l.tm = 0; l.pause = 0; }
      if (l.mode === 'sort' || l.mode === 'chasse') { // courses brèves, coupées d'arrêts
        if (l.pause > 0) { l.pause -= dt; l.arret(dt); l.regard = damp(l.regard, Math.sin(l.t * .9 + l.graine) * .5, 5, dt); if (l.pause <= 0) l.elan = .16 + Math.random() * .4; }
        else { const r = l.aller(l.but.x, l.but.z, 4.2 * l.taille, dt); l.regard = damp(l.regard, 0, 9, dt); l.elan = (l.elan ?? .3) - dt; if (r < .12 || l.bute && l.tm > 1) { l.mode = 'repos'; l.tm = 0; l.dure = l.k === 'tiliguerta' ? 7 + Math.random() * 14 : 2 + Math.random() * 4; } else if (l.elan <= 0) l.pause = .35 + Math.random() * 1.5; } }
      else if (l.mode === 'repos') { l.arret(dt); l.regard = damp(l.regard, Math.sin(l.t * .35 + l.graine) > .5 ? .55 : Math.sin(l.t * .35 + l.graine) < -.6 ? -.5 : 0, 7, dt); if (l.tm > l.dure) { l.tm = 0; const a = Math.random() * TAU, r = .8 + Math.random() * 2, p = { x: l.place.x + Math.cos(a) * r, z: l.place.z + Math.sin(a) * r }; if (Math.random() < .3 || !libre(l.pos, p) || !libre(p, l.abri) || W.cover(p.x, p.z) > .4) { l.mode = 'fuite'; l.lent = true; } else { l.but = p; l.mode = 'chasse'; } } }
      else if (l.mode === 'fuite') { const r = l.aller(l.abri.x, l.abri.z, (l.lent && !peur ? 3.6 : 8.5) * l.taille, dt); l.regard = damp(l.regard, 0, 12, dt); if (r < .2 || l.tm > 5) { l.mode = 'cache'; l.lent = false; l.att = 9 + Math.random() * 14; } }
      l.poser(dt); if (l.mode === 'cache') l.root.visible = false; }
  }
}
