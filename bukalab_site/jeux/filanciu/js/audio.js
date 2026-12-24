// Tous les sons sont synthétisés : vent, cigales, grillons, ruisseau, feu, aboiements, et un piano électrique discret.
import { clamp } from './util.js';
export class Sound {
  constructor() { this.on = true; this.x = null; this.next = 0; this.mood = 'calme'; this.chord = 0; }
  start() {
    if (this.x) { this.x.resume(); return; } let x; try { x = this.x = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    this.out = x.createGain(); this.out.gain.value = this.on ? .8 : 0; const cp = x.createDynamicsCompressor(); this.out.connect(cp); cp.connect(x.destination);
    const L = x.sampleRate * 2.6, ir = x.createBuffer(2, L, x.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.8); } this.rev = x.createConvolver(); this.rev.buffer = ir; const rg = x.createGain(); rg.gain.value = .35; this.rev.connect(rg); rg.connect(this.out);
    const nb = this.nb = x.createBuffer(1, x.sampleRate * 3, x.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const br = this.br = x.createBuffer(1, x.sampleRate * 3, x.sampleRate), e = br.getChannelData(0); for (let i = 0; i < e.length; i++) { b = (b + .02 * d[i]) / 1.02; e[i] = b * 3.4; }
    const loop = (buf, type, f, q) => { const s = x.createBufferSource(); s.buffer = buf; s.loop = true; const fl = x.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = x.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.out); s.start(0, Math.random() * 2); return { g, fl }; };
    this.wind = loop(br, 'lowpass', 420, .4); this.water = loop(nb, 'bandpass', 900, .5); this.roar = loop(br, 'lowpass', 260, .3); this.hiss = loop(nb, 'highpass', 3200, .2); this.plane = loop(br, 'bandpass', 110, 1.6);
    this.leaf = loop(nb, 'bandpass', 3600, .45);
    // cigales : bruit étroit haché
    this.cig = [3900, 4700, 5300].map((f, i) => { const c = loop(nb, 'bandpass', f, 14), o = x.createOscillator(), g = x.createGain(); o.type = 'square'; o.frequency.value = 21 + i * 4.3; g.gain.value = 0; o.connect(g); g.connect(c.g.gain); o.start(); c.mod = g; return c; });
    this.cri = [4300, 4520].map((f, i) => { const o = x.createOscillator(), a = x.createGain(), t = x.createOscillator(), tg = x.createGain(); o.frequency.value = f; a.gain.value = 0; t.type = 'square'; t.frequency.value = 2.2 + i * .7; tg.gain.value = 0; t.connect(tg); tg.connect(a.gain); o.connect(a); a.connect(this.out); o.start(); t.start(); return { a, tg }; });
  }
  mute(v) { this.on = !v; if (this.x) this.out.gain.setTargetAtTime(v ? 0 : .8, this.x.currentTime, .05); }
  set(p, v, k = .4) { if (this.x) p.setTargetAtTime(v, this.x.currentTime, k); }
  ambience({ wind = .3, cicadas = 0, crickets = 0, water = 0, fire = 0, plane = 0, rain = 0 }) { if (!this.x) return; const T = this.x.currentTime, gu = Math.max(0, .5 + .5 * Math.sin(T * .37) * Math.sin(T * .13 + 1) + .25 * Math.sin(T * .91)); this.set(this.wind.g.gain, .06 + wind * (.18 + .3 * gu)); this.set(this.wind.fl.frequency, 240 + wind * (260 + 380 * gu)); this.set(this.leaf.g.gain, wind * gu * gu * .035); this.set(this.leaf.fl.frequency, 2900 + gu * 1500); this.set(this.water.g.gain, water * .11); this.set(this.roar.g.gain, fire * 1.1); this.set(this.hiss.g.gain, fire * .05 + rain * .07); this.set(this.plane.g.gain, plane * 2.2, .2); this.cig.forEach((c, i) => { this.set(c.g.gain, cicadas * .05); this.set(c.mod.gain, cicadas * (.045 - i * .008)); }); this.cri.forEach(c => { this.set(c.a.gain, crickets * .007); this.set(c.tg.gain, crickets * .007); }); }
  noise(dur, type, f, q, vol, f2, dest) { const x = this.x; if (!x) return; const t = x.currentTime, s = x.createBufferSource(), fl = x.createBiquadFilter(), g = x.createGain(); s.buffer = this.nb; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(fl); fl.connect(g); g.connect(dest || this.out); s.start(t, Math.random() * 2, dur + .05); }
  tone(f, dur, vol, type = 'sine', f2, t0 = 0) { const x = this.x; if (!x) return; const t = x.currentTime + t0, o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + .05); return g; }
  /** Pas : litière qui craque, herbe qui frôle, sable qui crisse, eau. */
  step(v = 1, sol = 'herbe') {
    const r = Math.random; if (sol === 'eau') { this.noise(.16, 'bandpass', 700 + r() * 500, 1.2, .1 * v, 380); this.noise(.1, 'highpass', 2600, .4, .02 * v); return; }
    if (sol === 'litiere') { for (let i = 0; i < 4; i++) setTimeout(() => this.noise(.03 + r() * .05, 'bandpass', 1700 + r() * 3200, 1.6, (.02 + r() * .055) * v), i * 34 + r() * 30); this.noise(.09, 'lowpass', 420, .7, .05 * v); return; }
    if (sol === 'sable') { this.noise(.11, 'bandpass', 2100 + r() * 700, .5, .03 * v, 1200); this.noise(.07, 'lowpass', 300, .8, .06 * v); return; }
    this.noise(.17, 'bandpass', 2700 + r() * 1200, .5, .02 * v, 1500); this.noise(.07, 'lowpass', 340, .8, .045 * v);
  }
  sniff() { for (let i = 0; i < 3; i++) setTimeout(() => this.noise(.1, 'bandpass', 1500 + i * 260, 1.1, .13, 2400), i * 150); }
  boot(v) { this.noise(.2, 'lowpass', 240, .8, .9 * v, 70); this.noise(.14, 'bandpass', 1700, .6, .12 * v); }
  crunch() { for (let i = 0; i < 3; i++) setTimeout(() => this.noise(.07, 'bandpass', 1500 + Math.random() * 1600, 1.6, .3), i * 55); }
  dig() { this.noise(.16, 'bandpass', 420 + Math.random() * 300, .7, .22); }
  knock() { this.tone(210, .09, .5, 'triangle', 120); this.noise(.05, 'bandpass', 1300, 2, .4); }
  bark(v = 1) { if (!this.x) return; this.noise(.16, 'bandpass', 720, 2.4, 1.4 * v, 380); this.tone(330, .15, .35 * v, 'sawtooth', 165); }
  grunt(v = 1) { for (let i = 0; i < 2; i++) setTimeout(() => { this.noise(.2, 'bandpass', 210, 3, 1.8 * v, 130); this.tone(82, .2, .4 * v, 'sawtooth', 58); }, i * 190); }
  alert() { this.tone(660, .12, .16, 'triangle'); this.tone(880, .22, .16, 'triangle', null, .1); }
  good() { [0, 4, 7, 12].forEach((n, i) => this.ep(62 + n, i * .09, .2, 1.6)); }
  bad() { [0, -3, -7].forEach((n, i) => this.ep(52 + n, i * .16, .28, 2.2)); }
  hurt() { this.tone(170, .25, .5, 'triangle', 70); this.noise(.2, 'lowpass', 600, 1, .6); }
  caw() { for (let i = 0; i < 3; i++) setTimeout(() => { this.noise(.22, 'bandpass', 900, 3.2, .7, 620); this.tone(520, .2, .12, 'sawtooth', 380); }, i * 330); }
  whistle(v = .25) { if (!this.x) return; this.tone(1500, .22, v * .4, 'sine', 2300); this.tone(2300, .3, v * .4, 'sine', 1600, .26); }
  /** Milan royal : sifflement 2,5 → 3 → 2 kHz puis modulations de 2 à 3 kHz (repères publiés). */
  milan(v = 1, haut = 1) {
    const x = this.x; if (!x) return 0; const t0 = x.currentTime + .02, F = [[0, 2420], [.07, 2560], [.24, 3010], [.40, 2960], [.62, 2620], [.98, 2060]], A = [[0, 0], [.05, .75], [.24, 1], [.55, .8], [.90, .34], [1.0, 0]]; let q = 1.10; // un long miaulement, puis des modulations rapides
    for (let k = 0, n = 3 + Math.floor(Math.random() * 2); k < n; k++) { const h = 2800 - k * 55 + Math.random() * 60, d = .33 + Math.random() * .05, a = .85 - k * .13; F.push([q, 2140], [q + .10, h], [q + .15, h - 30], [q + d, 2090]); A.push([q, 0], [q + .035, a * .7], [q + .11, a], [q + d - .06, a * .45], [q + d, 0]); q += d + .035; }
    const g = x.createGain(), o = x.createOscillator(), vi = x.createOscillator(), vg = x.createGain(); vi.frequency.value = 31; vg.gain.value = 16; vi.connect(vg); g.gain.setValueAtTime(0, t0); for (const [t, a] of A) g.gain.linearRampToValueAtTime(a * .085 * v, t0 + t + 1e-4);
    for (const [r, vol] of [[1, 1], [2, .16], [3, .045]]) { const c = r === 1 ? o : x.createOscillator(), m = x.createGain(); m.gain.value = vol; c.frequency.setValueAtTime(F[0][1] * r * haut, t0); for (const [t, f] of F) c.frequency.exponentialRampToValueAtTime(f * r * haut, t0 + t + 1e-4); vg.connect(c.frequency); c.connect(m); m.connect(g); c.start(t0); c.stop(t0 + q + .1); }
    const s = x.createBufferSource(), fl = x.createBiquadFilter(), sg = x.createGain(); s.buffer = this.nb; s.loop = true; fl.type = 'bandpass'; fl.frequency.value = 2600 * haut; fl.Q.value = 5; sg.gain.value = .16; s.connect(fl); fl.connect(sg); sg.connect(g); s.start(t0); s.stop(t0 + q + .1); // un peu de souffle
    vi.start(t0); vi.stop(t0 + q + .1); g.connect(this.out); if (this.rev) g.connect(this.rev); return q;
  }
  /** Petits au nid : sifflements courts et aigus, invention du jeu. */
  piaille(v = .5) { for (let i = 0; i < 4; i++) this.tone(3100 + Math.random() * 300, .16, .035 * v, 'sine', 2500, i * .21 + Math.random() * .05); }
  /** Grand corbeau : croassement grave et roulé. */
  corbeau(v = 1) { for (let i = 0; i < 2; i++) setTimeout(() => { this.noise(.26, 'bandpass', 620, 3.5, .8 * v, 430); this.tone(245, .24, .16 * v, 'sawtooth', 190); }, i * 420); }
  // piano électrique (FM douce)
  ep(m, t0 = 0, vol = .12, dur = 3) { const x = this.x; if (!x) return; const f = 440 * Math.pow(2, (m - 69) / 12), t = x.currentTime + t0, o = x.createOscillator(), mo = x.createOscillator(), mg = x.createGain(), g = x.createGain(); o.frequency.value = f; mo.frequency.value = f * 2; mg.gain.setValueAtTime(f * 1.1, t); mg.gain.exponentialRampToValueAtTime(f * .05, t + dur * .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0004, t + dur); mo.connect(mg); mg.connect(o.frequency); o.connect(g); g.connect(this.out); g.connect(this.rev); o.start(t); mo.start(t); o.stop(t + dur + .1); mo.stop(t + dur + .1); }
  music(dt) { // accords espacés, mélodie rare ; plus sombre quand un danger approche
    if (!this.x || !this.on) return; this.next -= dt; if (this.next > 0) return;
    if (this.mood === 'danger') { this.ep(38, 0, .16, 1.4); this.ep(45, .02, .07, 1.2); this.ep([50, 51, 53][Math.floor(Math.random() * 3)], .3, .06, 1); this.next = .62; return; }
    const C = [[50, 57, 60, 64, 65], [43, 53, 59, 64, 69], [48, 55, 59, 62, 64], [45, 55, 60, 64, 67], [41, 52, 57, 60, 67], [46, 53, 57, 62, 64]][this.chord++ % 6]; C.forEach((n, i) => this.ep(n, i * .035 + Math.random() * .02, i ? .05 : .085, 5.5)); const S = [72, 74, 76, 77, 79, 81, 84]; let t = 1.2; for (let i = 0; i < 3; i++) if (Math.random() < .62) { this.ep(S[Math.floor(Math.random() * S.length)], t, .045, 3); t += [.45, .9, .68][Math.floor(Math.random() * 3)]; } this.next = 5.2;
  }
}
