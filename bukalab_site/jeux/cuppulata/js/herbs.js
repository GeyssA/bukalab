// Les grandes plantes à bulbe du maquis : asphodèle, pancrais d'Illyrie, urginée. 1 unité = 10 cm.
import * as THREE from 'three';
import { TAU, rng, lerp, clamp } from './util.js';
import { LeafGeo, VEINS } from './leafgeo.js';
import { patch } from './plants.js';
import * as W from './world.js';
import { flock, shadowOnly, redo } from './cull.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function asphodel(dry) {
  const g = new LeafGeo(), r = rng(21), H = 9.6, st = dry ? [.34, .24, .12] : [.2, .28, .12], st2 = dry ? [.42, .31, .17] : [.27, .3, .17];
  for (let i = 0; i < (dry ? 7 : 16); i++) dry ? g.strip([0, .05, 0], i * 2.4 + r(), r.range(.05, .4), r.range(2.2, 3.6), t => .1 * (1 - t * .9), r.range(.1, .5), [.26, .18, .08], [.46, .33, .16], 5, .1) : g.strip([0, 0, 0], i * 2.4 + r() * .5, r.range(.9, 1.4), r.range(3.8, 6.2), t => .115 * Math.pow(1 - t, .55) + .004, r.range(.5, 1.1), [.1, .19, .07], [.27, .4, .17], 7, .5);
  const spike = (a, b, r0, n) => {
    g.stick(a, b, r0, r0 * .45, st, st2, 6); const A = V3(...a), B = V3(...b);
    for (let i = 0; i < n; i++) {
      const t = .12 + .88 * i / n, p = A.clone().lerp(B, t), an = i * 2.4, d = V3(Math.cos(an), .35, Math.sin(an)).normalize(), L = lerp(.34, .1, t), q = p.clone().addScaledVector(d, L);
      if (dry) { if (r() < .75) { g.stick([p.x, p.y, p.z], [q.x, q.y, q.z], .016, .012, st, st, 3); g.ball(q.x, q.y, q.z, .1, [.3, .19, .1], .3, 5); } continue; }
      if (t < .3) g.ball(q.x, q.y, q.z, .1, [.3, .4, .14], .3, 5); else if (t < .74) { g.petals([q.x, q.y, q.z], [d.x, d.y, d.z], 6, .43, .075, .16, [.5, .3, .24], [.93, .9, .86], r(), .6); g.ball(q.x + d.x * .06, q.y + d.y * .06, q.z + d.z * .06, .05, [.8, .42, .12], .5, 4); for (let k = 0; k < 3; k++) { const e = r() * TAU; g.stick([q.x, q.y, q.z], [q.x + d.x * .3 + Math.cos(e) * .1, q.y + .18 + Math.sin(e) * .1, q.z + d.z * .3 + Math.sin(e) * .1], .009, .014, [.9, .85, .8], [.85, .4, .1], 3); } } else g.ball(q.x, q.y, q.z, lerp(.1, .045, (t - .74) / .26), [.62, .5, .42], .5, 5, 1.6);
      g.stick([p.x, p.y, p.z], [q.x, q.y, q.z], .018, .014, st2, st2, 3);
    }
  };
  g.stick([0, 0, 0], [.1, H * .55, .05], .15, .12, st, st2, 7); spike([.1, H * .55, .05], [.16, H, .1], .12, dry ? 30 : 44);
  for (const [y, a, L, n] of [[.52, .6, 2.6, 18], [.58, 2.7, 2.3, 16], [.64, 4.7, 1.9, 13]]) spike([.1, H * y, .05], [.1 + Math.cos(a) * L * .45, H * y + L, .05 + Math.sin(a) * L * .45], .065, n);
  return g.done();
}
function pancrais() {
  const g = new LeafGeo(), r = rng(5); for (let i = 0; i < 8; i++) g.strip([0, 0, 0], i * 2.4, r.range(.75, 1.25), r.range(2.8, 3.9), t => .2 * Math.pow(Math.sin(Math.PI * clamp(.12 + t * .86)), .6), r.range(.6, 1.1), [.13, .22, .13], [.3, .41, .27], 7, .35);
  g.stick([0, 0, 0], [.05, 3.1, 0], .11, .085, [.2, .3, .15], [.28, .38, .2], 7);
  for (let i = 0; i < 10; i++) { const a = i * 2.4, u = i / 10, d = V3(Math.cos(a) * (.35 + u * .75), 1.25 - u * .8, Math.sin(a) * (.35 + u * .75)).normalize(), o = [.05, 3.1, 0], q = o.map((v, k) => v + d.getComponent(k) * .62); g.stick(o, q, .03, .035, [.28, .38, .2], [.5, .56, .4], 4); g.petals(q, [d.x, d.y, d.z], 6, .62, .075, .12, [.75, .8, .6], [.97, .97, .94], r(), .5); g.petals(q, [d.x, d.y, d.z], 6, .26, .08, .72, [.85, .87, .7], [.95, .95, .9], .5, .7); for (let k = 0; k < 6; k++) { const e = k / 6 * TAU, p = q.map((v, j) => v + d.getComponent(j) * .4 + [Math.cos(e) * .13, .02, Math.sin(e) * .13][j]); g.stick(q, p, .01, .01, [.92, .93, .85], [.92, .93, .85], 3); g.ball(p[0], p[1], p[2], .032, [.9, .66, .1], .5, 4); } }
  return g.done();
}
function urginee() {
  const g = new LeafGeo(), r = rng(8), H = 10.5; g.ball(0, .12, 0, .62, [.3, .15, .09], .2, 10, .85); for (let i = 0; i < 9; i++) g.strip([Math.cos(i * 2.4) * .5, .1, Math.sin(i * 2.4) * .5], i * 2.4, .9, .5, t => .16 * (1 - t), .6, [.34, .17, .1], [.5, .34, .2], 3, .1);
  g.stick([0, .3, 0], [.12, H * .5, .06], .12, .1, [.3, .2, .14], [.3, .26, .16], 7); g.stick([.12, H * .5, .06], [.2, H, .1], .1, .03, [.3, .26, .16], [.34, .36, .22], 6);
  for (let i = 0; i < 112; i++) { const t = i / 112, y = H * lerp(.46, 1, t), a = i * 2.4, o = [.12 + t * .08, y, .06 + t * .04], L = lerp(.36, .08, t), d = V3(Math.cos(a), .25, Math.sin(a)).normalize(), q = o.map((v, k) => v + d.getComponent(k) * L); g.stick(o, q, .011, .009, [.36, .34, .2], [.5, .5, .36], 3); if (t < .66) { g.petals(q, [d.x, d.y, d.z], 6, .18, .046, .1, [.55, .6, .42], [.96, .96, .92], r(), .6); g.ball(q[0], q[1], q[2], .035, [.4, .5, .2], .4, 4); } else g.ball(q[0], q[1], q[2], lerp(.06, .025, (t - .66) / .34), [.6, .62, .5], .5, 4, 1.3); }
  return g.done();
}
// Ce que montre chaque mois : [espèce, part des pieds], d'après la phénologie corse.
const SHOW = { mars: { asphodele: 1 }, mai: { asphodele: .6, sec: .4, pancrais: 1 }, juin: { sec: 1 }, juillet: { sec: 1 }, aout: { sec: .9 }, septembre: { scille: 1, sec: .5 }, novembre: {} };
export class Herbs {
  constructor(scene) {
    const vb = 'vec3 transformed=position;vec3 org=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float bn=texture2D(uBurn,muv(org.xz)).r;float hk=position.y*position.y*.0032*uWind;transformed.x+=hk*(sin(uT*1.35+org.x*.2)+.5*sin(uT*2.9+org.z));transformed.z+=hk*cos(uT*1.1+org.z*.2)*.7;vec2 aw=org.xz-uPl.xz;float ps=1.-smoothstep(.4,1.3,length(aw));transformed.xz+=aw*ps*position.y*.12;if(bn>.25)transformed=vec3(0.,-50.,0.);', m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { vp: VEINS.vp, vb: vb + VEINS.vb, fp: VEINS.fp, fc: VEINS.fc, spec: [.07, 18], leafy: true, fade: true }), dm = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), { vb, depth: true });
    const q = new THREE.Quaternion(), Y = V3(0, 1, 0); this.mesh = {}; this.geo = { asphodele: asphodel(false), sec: asphodel(true), pancrais: pancrais(), scille: urginee() };
    for (const k in this.geo) { let L = W.herbs.filter(h => h.k === (k === 'sec' ? 'asphodele' : k)); if (k === 'sec') L = L.reverse(); const o = new THREE.InstancedMesh(this.geo[k], m, L.length), sh = shadowOnly(new THREE.InstancedMesh(this.geo[k], m, L.length)); o.receiveShadow = true; o.frustumCulled = false; sh.customDepthMaterial = dm; scene.add(o, sh); this.mesh[k] = o; o.userData.s = sh; o.userData.L = L; o.userData.f = flock(L.map(h => ({ x: h.x, y: h.y + 5 * h.s, z: h.z, r: 6 * h.s, m: new THREE.Matrix4().compose(V3(h.x, h.y - .05, h.z), q.setFromAxisAngle(Y, h.rot), V3(h.s, h.s, h.s)) })), [{ meshes: [o], near: 0, far: 210 }], [sh]); }
  }
  season(n) { for (const k in this.mesh) { const o = this.mesh[k], f = SHOW[n][k] || 0; const nb = Math.round(o.userData.L.length * f); o.visible = o.userData.s.visible = f > 0; o.userData.f.max = nb; o.userData.L.forEach((h, i) => { if (i < nb) h.now = k; else if (h.now === k) h.now = null; }); } for (const h of W.herbs) if (h.now && !(SHOW[n][h.now] > 0)) h.now = null; redo(); }
}
