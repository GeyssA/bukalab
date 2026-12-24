// Pointillés du trajet choisi, et odeur suivie jusqu'à la plante la plus proche.
import * as THREE from 'three';
import { TAU } from './util.js';
import * as W from './world.js';
const N = 64;
export class Pistes {
  constructor(scene, parts) { this.parts = parts; const m = this.m = new THREE.InstancedMesh(new THREE.CircleGeometry(.12, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: .62, depthTest: false, depthWrite: false, fog: false }), N); m.count = 0; m.frustumCulled = false; m.renderOrder = 12; scene.add(m); this.M = new THREE.Matrix4(); this.k = 0; this.nez = null; }
  update(dt, me, go, sz, clock) {
    const m = this.m, P = go.path; this.k += ((P ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 9)); let n = 0;
    if (P && this.k > .02) { const st = .95 * Math.max(sz, .42); let x = me.pos.x, z = me.pos.z, left = st * 1.7; for (let i = go.k; i < P.length && n < N; i++) { const dx = P[i].x - x, dz = P[i].z - z, L = Math.hypot(dx, dz); let s = left; for (; s < L && n < N; s += st) { const px = x + dx * s / L, pz = z + dz * s / L, q = this.k * Math.max(sz, .45) * (1 - n / N * .55) * (.86 + .14 * Math.sin(clock * 5 - n * .7)); this.M.makeScale(q, q, q).setPosition(px, W.height(px, pz) + .07, pz); m.setMatrixAt(n++, this.M); } left = s - L; x = P[i].x; z = P[i].z; } }
    m.count = n; if (n) m.instanceMatrix.needsUpdate = true;
    const f = this.nez; if (!f) return; f.d += dt * 13 * Math.max(sz, .5); let r = f.d; for (let i = 1; i < f.p.length; i++) { const a = f.p[i - 1], b = f.p[i], L = Math.hypot(b.x - a.x, b.z - a.z); if (r > L) { r -= L; continue; } const x = a.x + (b.x - a.x) * r / L, z = a.z + (b.z - a.z) * r / L; for (let k = 0; k < 2; k++) { const e = Math.random() * TAU, w = .35 * sz; this.parts.glow.emit(x + Math.cos(e) * w, W.height(x, z) + (.5 + .35 * Math.sin(f.d * .8)) * Math.max(sz, .45) + Math.random() * .3 * sz, z + Math.sin(e) * w, { vx: Math.cos(e) * .12, vy: .18, vz: Math.sin(e) * .12, c: [1, .74, .24], a: .75, s: (.1 + Math.random() * .12) * Math.max(sz, .5), l: 2.6 }); } return; }
    this.parts.sparkle(new THREE.Vector3(f.to.x, f.to.y + .4, f.to.z), [1, .8, .3], 14, 1); this.nez = null;
  }
  sent(from, path, to) { this.nez = { p: [{ x: from.x, z: from.z }, ...path], to, d: 0 }; }
}
