// Règles du jeu : sept moments de l'année d'une femelle tortue d'Hermann.
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, damp, wrapA, rng } from './util.js';
import * as W from './world.js';
import { U } from './plants.js';
import { createStage } from './stage.js';
import { Tortoise, loadScan } from './tortoise.js';
loadScan(); const scanPret = loadScan;
import { Walker, Dog, Boar, makePlane, apercus } from './beasts.js';
import { Fauna, bird, snake } from './fauna.js';
import { Lezard } from './lezards.js';
const V3d = (x, y, z) => new THREE.Vector3(x, y, z);
import { Carnet } from './carnet.js';
import { HERBIER } from './plants.js';
import { FLEURS } from './fleurs.js';
import { Nature } from './oiseaux.js';
import { Pistes } from './pistes.js';
import { Particles, Shafts, Food, Fire } from './fx.js';
import { Sound } from './audio.js';
import { HUD } from './hud.js';
import * as NAV from './nav.js';
import { controls } from './controls.js';
import { SP } from './especes.js';
import { commun } from './commun.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const S = createStage(document.getElementById('c')), { scene, camera, st } = S, snd = new Sound(), hud = new HUD();
const parts = new Particles(scene), shafts = new Shafts(scene), food = new Food(scene), fire = new Fire(scene), fauna = new Fauna(scene), plane = makePlane(scene);
const me = new Tortoise(scene), P = { T: 12, E: 45, stomach: 0, hp: 3, cover: 0, sun: 0, depth: 0, knock: V3(), inv: 0, moving: 0, eggs: 0, nest: null, mated: false };
const cam = { yaw: 0, pitch: .3, d: 7.6, z: 1, idle: 9, shake: 0, pos: V3(), at: V3() }, keys = {}, joy = { x: 0, y: 0 };
// déplacement au clic
const go = { path: null, k: 0, kind: null, obj: null, run: false, hold: null, re: 0, fail: 0, chk: 0, cp: V3(), confirm: 0 };
let SZ = 1; NAV.bake(); const pistes = new Pistes(scene, parts), nature = new Nature(snd);
const ring = (() => { const g = new THREE.RingGeometry(.62, .84, 48).rotateX(-Math.PI / 2), m = new THREE.MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: 0, depthTest: false, depthWrite: false }), o = new THREE.Mesh(g, m), dot = new THREE.Mesh(new THREE.CircleGeometry(.16, 20).rotateX(-Math.PI / 2), m); o.add(dot); o.renderOrder = 12; dot.renderOrder = 12; o.frustumCulled = false; scene.add(o); o.userData = { t: 9, on: false }; return o; })();
const RC = { point: 0xfff4d6, food: 0xd9f06a, male: 0xffa0b4, mark: 0xf2b632, no: 0xe8501f };
function showRing(p, kind) { ring.position.set(p.x, W.height(p.x, p.z) + .06, p.z); ring.material.color.setHex(RC[kind] ?? RC.point); ring.userData.t = 0; ring.userData.on = kind !== 'no'; ring.userData.no = kind === 'no'; }
function upRing(dt) { const u = ring.userData; u.t += dt; const s = (u.t < .22 ? lerp(1.9, 1, u.t / .22) : 1 + .06 * Math.sin(clock * 4)) * Math.max(SZ, .4); ring.scale.setScalar(s); ring.material.opacity = u.no ? Math.max(0, .9 - u.t * 1.2) : u.on && go.path ? (u.t < .22 ? .95 : .55) : damp(ring.material.opacity, 0, 6, dt); if (go.path && go.kind === 'male' && male) ring.position.set(male.pos.x, male.pos.y + .06, male.pos.z); }
function stopGo() { go.path = null; go.obj = null; go.kind = null; go.run = false; }
let walkers = [], dogs = [], boars = [], male = null, kids = [], state = 'title', ci = 0, t = 0, clock = 0, year = 1, done = false, save = null, stats = { plants: 0, dist: 0, spotted: 0, kids: 0, log: [], track: {}, ev: [] }, tips = new Set(), hurt = 0, dark = 1, darkTo = 0, overWhy = '', snapshotT = 0;

// pluie
const rain = (() => { const n = 1100, p = new Float32Array(n * 6), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random() * 50, y = Math.random() * 30, z = Math.random() * 50; p.set([x, y, z, x, y, z], i * 6); k[i * 2 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1)); const m = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uCam: U.uCam, uA: { value: 0 } }, transparent: true, depthWrite: false, vertexShader: 'attribute float k;uniform float uT;uniform vec3 uCam;void main(){vec3 p=position;p.y-=uT*42.;p.x+=uT*5.;p=mod(p-uCam,vec3(50.,30.,50.))+uCam-vec3(25.,10.,25.);p+=k*vec3(-.14,1.15,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float uA;void main(){gl_FragColor=vec4(.72,.78,.85,uA*.3);}' }), o = new THREE.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 8; o.visible = false; scene.add(o); return o; })();

// ---------- les sept moments ----------
const isNear = (p, r) => dist(me.pos, p) < r;
const CH = [
  { id: 'mars', mois: 'Mars', titre: 'Le réveil', decl: 0, h: [9, 18], dur: 170, T: [7, 17], cloud: .35, wind: .35, food: { trefle: 28, picridie: 20, urosperme: 14, renoncule: 12 }, at: [-34, 34],
    txt: 'Quatre mois sous la terre et les feuilles. Votre corps est à la température du sol. Trouvez une tache de soleil : sans chaleur, vous ne pouvez ni courir ni digérer.',
    init: () => { P.T = 12; P.depth = 1; me.depth = 1; P.heat = 0; P.n = 0; }, goal: () => P.heat < 1 ? ['Se chauffer au soleil jusqu’à 25 °C', (P.T - 10) / 15] : [`Manger 3 plantes en surbrillance (${Math.min(3, P.n)} sur 3)`, P.n / 3], tick: () => { if (P.T >= 25) P.heat = 1; return P.heat && P.n >= 3; } },
  { id: 'mai', mois: 'Mai', titre: 'La rencontre', decl: 18.8, h: [8, 19.5], dur: 190, T: [13, 24], cloud: .25, wind: .4, food: { urosperme: 26, champs: 20, trefle: 14, renoncule: 10, picridie: 6 }, at: [-40, 70], walkers: 1,
    txt: 'Un mâle est dans le secteur. Il est plus petit que vous, et il n’est pas délicat. Attention au sentier : les promeneurs ramassent les tortues.',
    init: () => { P.court = 0; male = new Tortoise(scene, { size: .84, male: true, tint: 0xfff0d8 }); male.pos.set(88, 0, -58); male.home = [88, -58]; }, goal: () => [P.court > 0 ? 'Rester près du mâle' : 'Trouver le mâle', P.court / 7], mark: () => male && !done && { x: male.pos.x, z: male.pos.z, y: 2.2, ic: 'heart' }, tick: () => P.court >= 7 },
  { id: 'juin', mois: 'Juin', titre: 'La ponte', decl: 23.3, h: [7, 20], dur: 210, T: [17, 28], cloud: .15, wind: .35, food: { champs: 22, picridie: 22, urosperme: 14 }, at: [10, -70], walkers: 1, dogs: 1, boars: 1,
    txt: 'Il faut un sol nu, meuble, en plein soleil. Trois endroits s’y prêtent. Regardez bien ce qui passe autour avant de creuser : vos œufs y resteront trois mois.',
    init: () => { P.lay = 0; P.nest = null; P.eggs = 0; }, goal: () => [P.nest ? 'Œufs pondus' : 'Choisir un site de ponte et creuser', P.lay], mark: () => !P.nest && W.NESTS.map(n => ({ x: n.x, z: n.z, y: 2, ic: 'egg' })), tick: () => !!P.nest },
  { id: 'juillet', mois: 'Juillet', titre: 'La canicule', decl: 21.2, h: [7, 21], dur: 210, T: [22, 36], cloud: .05, wind: .2, food: { picridie: 44 }, at: [-100, 60], walkers: 2, dogs: 1,
    txt: 'À midi, le sol au soleil peut vous tuer en quelques minutes. Mangez tôt, puis disparaissez à l’ombre ou sous terre jusqu’au soir. Enfouie, vous verrez le temps filer.',
    init: () => { P.n = 0; }, goal: () => hour() < 18.5 ? [`Tenir jusqu’à 18 h 30 et manger 4 plantes (${Math.min(4, P.n)} sur 4)`, (hour() - 7) / 11.5] : [`Manger 4 plantes (${Math.min(4, P.n)} sur 4)`, P.n / 4], tick: () => hour() >= 18.5 && P.n >= 4 },
  { id: 'aout', mois: 'Août', titre: 'Le feu', decl: 14, h: [15, 18.5], dur: 150, T: [28, 33], cloud: .1, wind: 1, food: { picridie: 22 }, at: [4, 28], noNight: true,
    txt: 'Le libeccio souffle depuis l’aube et tout est sec. Une tortue ne court pas plus vite qu’un incendie. Le ruisseau, la pierre nue ou la terre : à vous de choisir.',
    init: () => { P.fire = 0; P.pz = undefined; fire.reset(); }, goal: () => [!P.fire ? 'Manger avant la nuit' : fire.on ? (P.slab ? 'Sous la dalle : tenir' : 'Survivre au feu') : 'Le feu est éteint', P.fire ? fire.t / 66 : 0], tick: () => P.fire && !fire.on,
    mark: () => P.fire && fire.on && !P.slab && W.slabs.map(s => ({ s, d: Math.hypot(s.x - me.pos.x, s.z - me.pos.z) })).filter(o => o.d < 70).sort((a, b) => a.d - b.d).slice(0, 3).map(({ s }) => ({ x: s.x, z: s.z, y: s.s * .9 + .6, ic: 'rock' })) },
  { id: 'septembre', mois: 'Septembre', titre: 'L’éclosion', decl: 1, h: [8.5, 18.5], dur: 190, T: [15, 24], cloud: .72, wind: .4, rain: .5, food: { picridie: 26, trefle: 22 }, at: [0, -60], boars: 1, hatchling: true,
    txt: 'Quatre-vingt-dix jours ont passé. La première pluie ramollit la terre du nid, et vous êtes l’un des petits : trois centimètres, une dizaine de grammes. Rejoignez un fourré sans traverser le sol nu sous l’œil des corneilles.',
    init: () => { fire.regrow(.85); const n = P.nest; P.sib = Math.max(1, Math.round(P.eggs * n.q)); P.sib0 = P.sib; P.ph = 0; P.n = 0; P.depth = 1; me.depth = 1; P.T = 19; const L = W.shrubs.filter(s => !s.dead && s.b < .5 && s.r > 3.2 && !['lavande', 'immortelle', 'genet'].includes(s.sp) && Math.hypot(s.x - n.x, s.z - n.z) > 12 && Math.hypot(s.x - n.x, s.z - n.z) < 46).sort((a, b) => Math.hypot(a.x - n.x, a.z - n.z) - Math.hypot(b.x - n.x, b.z - n.z)); P.th = L.slice(0, 3); if (n.kind !== 'calme') say(n.kind === 'sangliers' ? `Les sangliers ont fouillé le nid : ${P.sib} œuf${P.sib > 1 ? 's ont' : ' a'} survécu sur ${P.eggs}.` : `Le sol tassé par les passages : ${P.sib} petit${P.sib > 1 ? 's' : ''} sur ${P.eggs} œufs.`, 7); },
    goal: () => P.ph === 0 ? ['Sortir de terre', P.depth ? 1 - P.depth : 1] : P.ph === 1 ? ['Gagner le couvert d’un fourré', 0] : [`Manger deux plantes (${Math.min(2, P.n)} sur 2)`, P.n / 2], mark: () => P.ph === 1 && P.th.map(s => ({ x: s.x, z: s.z, y: 1.2, ic: 'leaf' })),
    tick: () => { if (P.ph === 0 && P.depth <= 0) { P.ph = 1; tip('hatch1', 'Le sol nu vous expose. Allez de touffe en touffe vers un fourré.', 5); } if (P.ph === 1 && P.cover > .55 && P.th.some(s => Math.hypot(s.x - me.pos.x, s.z - me.pos.z) < s.r)) { P.ph = 2; note('couvert'); snd.good(); say('À couvert. Il faut manger maintenant : vous avez un hiver à passer.', 5); } return P.ph === 2 && P.n >= 2; } },
  { id: 'novembre', mois: 'Novembre', titre: 'L’hibernation', decl: -15.7, h: [9.5, 16.8], dur: 190, T: [11, 19], cloud: .3, wind: .35, food: { arbouse: 44, bolet: 10, escargot: 8, picridie: 8, trefle: 8 }, at: [-60, -40], walkers: 1, boars: 1,
    txt: 'Les arbouses tombent. C’est le dernier repas avant quatre mois sans manger. Faites vos réserves, puis enfoncez-vous dans la litière, sous un fourré.',
    init: () => { fire.regrow(.22); P.E = clamp(P.E, 25, 42); P.stomach = 0; }, goal: () => P.E + P.stomach < 78 ? ['Faire des réserves pour quatre mois', (P.E + P.stomach) / 78] : ['S’enfouir sous un fourré pour l’hiver', P.depth], tick: () => P.E + P.stomach >= 75 && P.depth >= 1 && P.cover > .4 },
];
const ch = () => CH[ci], hour = () => lerp(ch().h[0], ch().h[1], clamp(t / ch().dur));
const airT = () => { const [a, b] = ch().T; return lerp(a, b, Math.max(0, Math.cos((hour() - 15) / 12 * Math.PI * .95)) ** 1.1); };
const perf = T => smooth(7, 26, T) * (1 - .75 * smooth(35, 41, T));

/** Départ dégagé : de la vue devant, de la place derrière pour la caméra, de l'ombre les jours de chaleur. */
function startAt(c) {
  const obs = W.shrubs.map(s => [s.x, s.z, s.t && s.b > 4 ? 2.6 : s.r * .8]).concat(W.rocks.map(r => [r.x, r.z, r.r || r.s || 2])).filter(o => Math.hypot(o[0] - c.at[0], o[1] - c.at[1]) < 75), free = (x, z, a, m) => { let d = m; const sx = Math.sin(a), sz = Math.cos(a); for (const o of obs) { const dx = o[0] - x, dz = o[1] - z, t = dx * sx + dz * sz; if (t > 0 && Math.abs(dx * sz - dz * sx) < o[2]) d = Math.min(d, t - o[2]); } return d; }, R = rng(c.at[0] + 999 + year); let b = null, bs = -1e9; sunDirNow(c);
  for (let i = 0; i < 70; i++) { const p = { x: c.at[0] + R.range(-24, 24), z: c.at[1] + R.range(-24, 24) }; W.collide(p, 1.2); if (W.dStream(p.x, p.z) < 7 || W.dPath(p.x, p.z) < 6) continue; const sh = 1 - W.sunlight(p.x, W.height(p.x, p.z) + .8, p.z, st.dir), hot = c.T[1] > 27; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, s = free(p.x, p.z, a, 36) + 3 * free(p.x, p.z, a + Math.PI, 10) + (hot ? sh * 30 : 0) - (c.id === 'mars' ? sh * 8 : 0); if (s > bs) { bs = s; b = { ...p, a }; } } }
  return b || { x: c.at[0], z: c.at[1], a: .8 };
}
const sunDirNow = c => { Object.assign(st, { decl: c.decl, hour: c.h[0] }); S.light(); };

// ---------- déroulé ----------
function clearCast() { for (const a of [walkers, dogs, boars, kids]) { a.forEach(o => o.remove()); a.length = 0; } male?.remove(); male = null; plane.visible = false; }
function grow(s) { SZ = s; me.size = s; me.root.scale.setScalar(s); }
function begin(i, retry = false) {
  ci = i; const c = ch(); clearCast(); P.logH = undefined; stats.log = stats.log.filter(s => s.c < i); stats.ev = (stats.ev || []).filter(e => e.c < i); (stats.track ||= {})[i] = []; if (c.hatchling) { if (!P.nest) { P.nest = W.NESTS.find(n => n.kind === 'calme'); P.eggs = 3; } if (!retry || !P.adult) P.adult ??= { E: P.E, hp: P.hp }; grow(.23); } else { grow(1); if (P.adult) { P.E = P.adult.E; P.hp = P.adult.hp; P.adult = null; } } if (retry && save) Object.assign(P, JSON.parse(save.P)), stats = JSON.parse(save.s); else { P.hp = Math.min(3, Math.ceil(P.hp) + (i ? 1 : 0)); P.E = Math.max(P.E, 28); save = { P: JSON.stringify({ ...P, knock: undefined }), s: JSON.stringify(stats) }; try { localStorage.setItem('cuppulata-partie', JSON.stringify({ i, year, ...save })); } catch { } } P.knock = V3(); P.inv = 0; P.fireHeat = 0; P.up = undefined; P.rest = 0;
  t = 0; done = false; { const q = c.hatchling ? { x: P.nest.x, z: P.nest.z, a: Math.random() * TAU } : startAt(c); me.pos.set(q.x, 0, q.z); me.yaw = q.a; } me.speed = 0; P.depth = 0; P.digging = false; me.retract = 0; me.eat = 0; P.eating = null; P.T = i === 0 ? 12 : clamp(airT() + 4, 12, 30); if (c.hatchling) { P.E = 70; P.hp = 1; } P.stomach = Math.min(P.stomach, 10);
  if (c.id === 'mars') fire.reset(); fire.stop(); fire.rain = 0; S.setSeason(c.id); fauna.season(c.id, !!c.hatchling); stopGo(); food.spawn(c.food, 100 + i * 7 + year, me.pos);
  Object.assign(st, { decl: c.decl, cloud: c.cloud, rain: c.rain || 0, smoke: 0, hour: c.h[0] }); U.uWind.value = c.wind; rain.visible = !!c.rain; rain.material.uniforms.uA.value = c.rain ? 1 : 0;
  const hard = year - 1; for (let k = 0; k < (c.walkers || 0) + (c.walkers && hard ? 1 : 0); k++) addWalker(k); for (let k = 0; k < (c.dogs || 0) + (c.dogs && hard > 1 ? 1 : 0); k++) addDog(walkers[k % walkers.length]); for (let k = 0; k < (c.boars || 0) + (c.boars && hard ? 1 : 0); k++) addBoar(k);
  c.init(); if (c.id !== 'aout') food.items.forEach(f => { f.burn = fire.at(fire.char, f.x, f.z) > .4; }); me.update(.016); cam.yaw = me.yaw + 2.4; cam.pitch = .2; S.light(); S.env(); state = 'card'; hud.card(c, year, i); hud.mode('card'); dark = 1; darkTo = 0; snd.mood = 'calme';
}
function play() { state = 'play'; hud.mode('play'); cam.yaw = me.yaw; cam.pitch = .3; cam.idle = 9; snd.start(); carnet.add('tortue'); if (ci === 0) say(hud.touch ? 'Touchez le sol où aller : vous sortirez de terre.' : 'Cliquez où aller : vous sortirez de terre. Ou appuyez sur E.', 6); }
function lose(why) { if (state !== 'play') return; state = 'over'; overWhy = why; snd.bad(); darkTo = .35; hud.over(why); hud.mode('over'); document.exitPointerLock?.(); }
const FICHE = { mars: 'thermo', mai: 'parade', juin: 'ponte', juillet: 'canicule', aout: 'feu', septembre: 'eclosion', novembre: 'hibernation' };
function win() { if (state !== 'play') return; carnet.add(FICHE[ch().id]); if (ci === CH.length - 1) { state = 'end'; try { localStorage.removeItem('cuppulata-partie'); } catch { } let b = {}; try { b = JSON.parse(localStorage.getItem('cuppulata') || '{}'); b.kids = Math.max(b.kids || 0, stats.kids); b.years = Math.max(b.years || 0, year); localStorage.setItem('cuppulata', JSON.stringify(b)); } catch { } hud.end(stats, year, b, CH, { sp: SP, pic: k => carnet.pic(k) }); setTimeout(() => { try { hud.photo(S.aerial(1024).toDataURL('image/jpeg', .86)); } catch (e) { console.warn(e); } }, 120); hud.mode('end'); triche.fin(); document.exitPointerLock?.(); snd.good(); return; } state = 'fade'; darkTo = 1; snd.good(); document.exitPointerLock?.(); setTimeout(() => begin(ci + 1), 900); }
function say(s, d = 4.5) { hud.say(s, d); }
/** Carnet de bord de la partie : un événement daté par chapitre, à l'endroit de la tortue (ou de la plante). */
function note(k, sp, at = me.pos) { (stats.ev ||= []).push({ c: ci, k, s: sp, x: +at.x.toFixed(1), z: +at.z.toFixed(1) }); }
function tip(k, s, d) { if (tips.has(k)) return; tips.add(k); say(s, d); }
function damage(n, why) { if (P.inv > 0 && n >= .3) return; if (SZ < .5 && n >= .3) { sibLost(why); return; } P.hp -= n; if (n >= .3) { P.inv = 1.2; hurt = 1; cam.shake = .5; snd.hurt(); parts.puff(me.pos); } else hurt = Math.max(hurt, .45); if (P.hp <= 0) lose(why); }

// ---------- les autres ----------
const hidden = () => P.depth >= 1;
const underSlab = () => P.depth >= .6 && W.slab(me.pos.x, me.pos.z, 1.4 * Math.max(SZ, .5));
/** Ce qu'on voit de vous : couvert, immobilité, carapace, herbe. */
const vis = () => hidden() ? 0 : (1 - P.cover * .88) * (me.retract > .7 ? .5 : P.moving > .15 * SZ ? 1 : .55) * (1 - (SZ < .5 ? .6 : .3) * W.grassAt(me.pos.x, me.pos.z)) * (1 - P.depth * .5);
const _q = { x: 0, z: 0 }, freeAt = (x, z, r) => { _q.x = x; _q.z = z; return !W.collide(_q, r, true); };
function steer(b, tx, tz, sp, dt, turn = 3, acc = 4) {
  const e = Math.hypot(tx - b.pos.x, tz - b.pos.z); let want = Math.atan2(tx - b.pos.x, tz - b.pos.z);
  if (sp > .5 && e > b.rad + 1) { const look = Math.min(e, b.rad * 2 + 1.6), ok = a => freeAt(b.pos.x + Math.sin(a) * look, b.pos.z + Math.cos(a) * look, b.rad * .8);
    if (!ok(want)) { if (!b.side || clock > b.sideT) { b.side = Math.sin(wrapA(b.yaw - want)) < 0 ? -1 : 1; b.sideT = clock + 1.2; } let k = 0; for (const a of [.45, .9, 1.35, 1.8, 2.4]) { if (ok(want + b.side * a)) { k = a; break; } if (ok(want - b.side * a)) { b.side = -b.side; k = a; break; } } want += b.side * (k || 2.4); } }
  const d = wrapA(want - b.yaw); b.yaw += clamp(d, -turn * dt, turn * dt); b.speed = damp(b.speed, sp * (Math.abs(d) > 1.2 ? .35 : 1), acc, dt); b.pos.x += Math.sin(b.yaw) * b.speed * dt; b.pos.z += Math.cos(b.yaw) * b.speed * dt;
  const x0 = b.pos.x, z0 = b.pos.z; b.stuck = W.collide(b.pos, b.rad, true); if (b.stuck) { const slip = Math.hypot(b.pos.x - x0, b.pos.z - z0) / Math.max(dt, 1e-3); b.speed = Math.min(b.speed, Math.max(1, b.speed - slip * .6)); }
  b.pos.y = damp(b.pos.y, W.height(b.pos.x, b.pos.z), 14, dt); return e; }
/** Poursuite : ligne droite si elle est libre, sinon chemin A* recalculé deux fois par seconde. */
function chase(b, tx, tz, sp, dt, turn) {
  if (clock > (b.rt || 0)) { b.rt = clock + .45; const tg = { x: tx, z: tz }; b.wp = NAV.clear(b.pos, tg, b.rad * .9) ? null : NAV.route(b.pos, tg, b.rad * .9); }
  while (b.wp && b.wp.length > 1 && Math.hypot(b.wp[0].x - b.pos.x, b.wp[0].z - b.pos.z) < 2.2) b.wp.shift();
  const w = b.wp && b.wp[0]; steer(b, w ? w.x : tx, w ? w.z : tz, sp, dt, turn); return Math.hypot(tx - b.pos.x, tz - b.pos.z); }
function addWalker(k) { const w = new Walker(scene, k + ci); Object.assign(w, { kind: 'eye', rad: .9, dir: k % 2 ? -1 : 1, mode: 'walk', alert: 0, tm: 0, last: V3(), sp: 5.4 + year * .3, det: (ci === 1 ? 2 : ci === 2 ? 4 : 8) + k * 18 + Math.random() * 5, n: 0 }); w.pos.set(w.dir > 0 ? -172 + k * 30 : 172, 0, 0); if (ci === 1) { w.dir = -1; w.pos.x = 118; } if (ci === 2 && !k) w.pos.x = -105; w.pos.z = W.pathZ(w.pos.x); w.pos.y = W.height(w.pos.x, w.pos.z); w.yaw = w.dir * Math.PI / 2; w.place(); walkers.push(w); }
/** Un détour hors du sentier, plutôt du côté où il y a de la vie, jamais droit sur la tortue. */
function flaner(w) { let m = ch().mark?.(); if (Array.isArray(m)) m = m[0]; const pres = dist(w.pos, me.pos) < 190, u = m && dist(m, me.pos) > 12 ? .15 + Math.random() * .3 : 0, o = pres ? { x: lerp(me.pos.x, m ? m.x : 0, u), z: lerp(me.pos.z, m ? m.z : 0, u) } : w.pos, a = Math.random() * TAU, r = pres ? 7 + Math.random() * 15 : 12 + Math.random() * 20; const p = NAV.settle({ x: o.x + Math.cos(a) * r, z: o.z + Math.sin(a) * r }, 1); w.tx = p.x; w.tz = p.z; w.mode = 'flane'; w.pause = 0; w.tm = 0; w.stuckT = 0; w.n = (w.n || 0) + 1; }
function repere(w) { w.mode = 'chase'; w.vu = clock; stats.spotted++; note('vu'); snd.alert(); say('Repérée !', 2.5); }
function upWalker(w, dt) {
  const d = dist(w.pos, me.pos), ang = Math.abs(wrapA(Math.atan2(me.pos.x - w.pos.x, me.pos.z - w.pos.z) - w.yaw)), eye = { x: w.pos.x, y: w.pos.y + 16, z: w.pos.z }, see = d < 54 ? vis() * W.sight(eye, { x: me.pos.x, y: me.pos.y + 1, z: me.pos.z }) * (ang < 1.25 ? 1 : d < 8 ? .6 : .08) : 0, g = see * smooth(54, 6, d) * (1.35 + year * .15) * (w.mode === 'doute' ? .5 : 1);
  w.alert = clamp(w.alert + (g > .04 ? g : -.2) * dt); if (g > .08) { w.last.copy(me.pos); w.vu = clock; } w.bend = damp(w.bend, w.mode === 'grab' ? 1 : w.mode === 'search' ? .25 : 0, 5, dt); w.lookDown = w.mode === 'walk' ? .22 : .45; w.lookYaw = w.mode === 'search' || w.pause > 0 ? Math.sin(w.t * 2) * .8 : Math.sin(w.t * .7) * .4;
  if (w.mode === 'walk') {
    if (w.wait > 0) { w.wait -= dt; w.speed = 0; if (w.wait <= 0) { w.dir *= -1; } } else { const tx = w.pos.x + w.dir * 8; steer(w, tx, W.pathZ(tx), w.sp, dt, 2.4); if (w.pos.x * w.dir > 174) w.wait = 5 + Math.random() * 9; }
    if ((w.det -= dt) < 0 && !done) flaner(w); if (w.alert > .5) w.mode = 'doute';
    if (d < 44) tip('walker', 'Un promeneur. Il ramasse les tortues qu’il voit.', 4.5); if (w.alert >= 1) repere(w);
  } else if (w.mode === 'flane') { // hors du sentier : il cueille, il regarde, il repart
    if (w.pause > 0) { w.speed = damp(w.speed, 0, 6, dt); if ((w.pause -= dt) <= 0) { if (w.n < 3 && !done) flaner(w); else { w.n = 0; w.mode = 'back'; } } } else if (chase(w, w.tx, w.tz, w.sp * .92, dt, 3) < 3 || w.stuckT > 2 || (w.tm += dt) > 22) w.pause = 1.6 + Math.random() * 2.2;
    w.stuckT = w.stuck ? (w.stuckT || 0) + dt : 0; if (d < 44) tip('walker', 'Un promeneur a quitté le sentier.', 4); if (w.alert > .5) w.mode = 'doute';
  } else if (w.mode === 'doute') { // il a cru voir quelque chose : il vient voir, sans courir
    if (chase(w, w.last.x, w.last.z, w.sp * .85, dt, 3.4) < 4 && w.alert < .4) { w.mode = 'search'; w.tm = 2.6; } if (w.alert < .12) w.mode = 'back'; if (w.alert >= 1) repere(w);
  } else if (w.mode === 'chase') {
    if (clock - (w.vu || 0) < 1.2 && P.depth < .45) w.last.copy(me.pos); const e = chase(w, w.last.x, w.last.z, 8.2 + year * .3, dt, 4); if (d < 3.6 && P.depth < .55 && (P.cover < .9 || clock - w.vu < 2)) { w.mode = 'grab'; w.tm = 0; } else if (e < 2.6 || w.stuckT > 2.5) { w.mode = 'search'; w.tm = 0; } w.stuckT = w.stuck ? (w.stuckT || 0) + dt : 0;
  } else if (w.mode === 'grab') { w.speed = 0; w.tm += dt; P.held = true; if (w.tm > 1.15) lose('capture'); } else if (w.mode === 'search') { // il écarte les branches autour du dernier endroit où il vous a vue
    w.speed = damp(w.speed, 0, 6, dt); w.tm += dt; if (w.tm > (w.pas || 1.6) && w.tm < 6) { w.pas = w.tm + 1.5; const a = Math.random() * TAU; w.fx = w.last.x + Math.cos(a) * 3.5; w.fz = w.last.z + Math.sin(a) * 3.5; } if (w.fx !== undefined && w.tm < 6.5 && (w.pas || 0) - w.tm > .5) chase(w, w.fx, w.fz, 4, dt, 4);
    if (d < 6.5 && P.depth < .55 && Math.random() < dt * (P.moving > .15 ? 1.4 : .42)) { w.alert = 1; w.vu = clock; w.last.copy(me.pos); w.mode = 'chase'; } if (w.alert > .75 && see > .12) w.mode = 'chase'; if (w.tm > 5.2 && w.alert < .45) { w.mode = 'back'; say('Il abandonne.', 2.5); w.n = 0; w.repos = 16; } if (w.tm > 9) w.mode = 'back'; if (w.mode !== 'search') { w.pas = 0; w.fx = undefined; } } else { const tx = w.pos.x + w.dir * 4; if (steer(w, tx, W.pathZ(tx), w.sp, dt, 3) && Math.abs(w.pos.z - W.pathZ(w.pos.x)) < 2.5) { w.mode = 'walk'; w.det = 12 + Math.random() * 14 + (w.repos || 0); w.repos = 0; } if (w.alert > .5) w.mode = 'doute'; }
  w.update(dt); if (w.step) { const v = smooth(46, 3, d); if (v > 0) { snd.boot(v * .6); cam.shake = Math.max(cam.shake, v * v * .16); if (d < 22) parts.puff(w.pos, 3); } }
}
function addDog(o) { const d = new Dog(scene); Object.assign(d, { kind: 'paw', rad: 1.1, owner: o, mode: 'roam', alert: 0, tm: 0, cd: 6, tx: o.pos.x, tz: o.pos.z }); d.pos.set(o.pos.x, 0, o.pos.z + 5); W.collide(d.pos, d.rad, true); d.pos.y = W.height(d.pos.x, d.pos.z); d.place(); dogs.push(d); }
function upDog(b, dt) {
  const d = dist(b.pos, me.pos), R = hidden() ? 2.5 : 17; b.cd -= dt; b.sniff = damp(b.sniff, 0, 4, dt);
  if (b.mode === 'roam') {
    b.alert = clamp(b.alert + (d < R && b.cd < 0 ? (1.15 - d / R) * .95 : -.3) * dt); b.tm -= dt; const e = steer(b, b.tx, b.tz, b.tm < 0 ? 0 : 6.8, dt); if (e < 3 || b.tm < -1.6 || b.stuckT > 1.4) { const a = Math.random() * TAU, r = 5 + Math.random() * 28, o = d < 85 && b.cd < 0 && Math.random() < .3 ? me.pos : b.owner.pos; b.tx = o.x + Math.cos(a) * r; b.tz = o.z + Math.sin(a) * r; b.tm = 3 + Math.random() * 3; b.side = 0; } b.stuckT = b.stuck ? (b.stuckT || 0) + dt : 0; if (b.tm < 0) b.sniff = damp(b.sniff, 1, 9, dt);
    if (d < 34) tip('dog', 'Un chien. Il vous sent même sous les feuilles : enfouissez-vous, ou rentrez la tête (C).', 5.5); if (b.alert >= 1) { b.mode = 'attack'; b.tm = 0; b.chew = 0; snd.bark(1); stats.spotted++; note('vu'); }
  } else if (b.mode === 'attack') {
    b.tm += dt; b.near = d < (b.near ? 6 : 4.6); const near = b.near; if (near) { steer(b, me.pos.x, me.pos.z, clamp((d - 3.6) * 2.6, 0, 8), dt, 6, 12); b.sniff = damp(b.sniff, d < 4.8 ? 1 : .3, 9, dt); if (d < 4.8) b.chew += dt; if (!hidden() && d < 4.8) { const r = me.retract > .7; if (b.chew > .5) damage((r ? .035 : .4) * dt, 'chien'); if (!r) tip('shell', 'Maintenez C : dans la carapace, il n’a presque pas de prise.', 4); } } else chase(b, me.pos.x, me.pos.z, Math.min(11.5, 3 + d * 1.4), dt, 5);
    if ((b.bk = (b.bk || 0) - dt) < 0) { b.bark = 1; snd.bark(smooth(60, 5, d)); b.bk = .5 + Math.random() * .7; b.owner.alert = clamp(b.owner.alert + (hidden() ? 0 : .07)); b.owner.last.copy(me.pos); } if (b.chew > 6 || b.tm > 13 || (hidden() && b.tm > 3)) { b.mode = 'roam'; b.alert = 0; b.cd = 20; b.tm = 6; b.tx = b.owner.pos.x; b.tz = b.owner.pos.z; snd.whistle(.5); say('Son maître le siffle. Il repart.', 3); }
  }
  b.update(dt);
}
function addBoar(k) { const b = new Boar(scene), n = k ? (P.nest ? [P.nest.x * .7, P.nest.z * .7] : [-70, -90]) : W.WALLOW; Object.assign(b, { kind: 'tusk', rad: 1.8, home: n, mode: 'roam', alert: 0, tm: 2, hits: 0, cd: 0, tx: n[0], tz: n[1] }); b.pos.set(n[0], 0, n[1]); if (dist(b.pos, me.pos) < 50) b.pos.set(-130, 0, 120); b.pos.y = W.height(b.pos.x, b.pos.z); boars.push(b); }
function upBoar(b, dt) {
  const d = dist(b.pos, me.pos), v = vis(); b.cd -= dt; let root = 0;
  if (b.mode === 'roam') {
    b.alert = clamp(b.alert + (d < 23 && b.cd < 0 && v > .12 ? (1.2 - d / 23) * (.3 + v) * .85 : -.3) * dt); b.tm -= dt; const move = b.tm > 0, e = move ? steer(b, b.tx, b.tz, 4.4, dt, 2) : (b.speed = damp(b.speed, 0, 5, dt), 9); if (!move) { root = 1; if (Math.random() < dt * 4) parts.dirt({ x: b.pos.x + Math.sin(b.yaw) * 8, y: b.pos.y, z: b.pos.z + Math.cos(b.yaw) * 8 }, 3); if (Math.random() < dt * .35 && d < 60) snd.grunt(smooth(60, 8, d) * .5); }
    if ((move && (e < 4 || b.stuckT > 1.5)) || b.tm < -3.5) { if (move && e < 4) b.tm = 0; else { const a = Math.random() * TAU, n = b.cd < 0 && Math.random() < .24, r = n ? 12 + Math.random() * 26 : Math.random() * 60; b.tx = clamp((n ? me.pos.x : b.home[0]) + Math.cos(a) * r, -145, 145); b.tz = clamp((n ? me.pos.z : b.home[1]) + Math.sin(a) * r, -145, 145); b.tm = n ? 12 : 7; b.side = 0; } } b.stuckT = b.stuck && move ? (b.stuckT || 0) + dt : 0;
    if (d < 42) tip('boar', 'Un sanglier. Ne bougez plus dans un fourré, il finira par s’éloigner.', 5); if (b.alert >= 1) { b.mode = 'charge'; b.tm = 0; b.hits = 0; stats.spotted++; note('vu'); snd.grunt(1); say('Il charge !', 2); }
  } else if (b.mode === 'charge') {
    b.tm += dt; if (b.rest > 0) { b.rest -= dt; b.speed = damp(b.speed, 0, 5, dt); root = .6; } else { steer(b, me.pos.x, me.pos.z, 11 + year * .4, dt, 2.6); if (d < 5.2 && !hidden()) { const r = me.retract > .7; damage(r ? .34 : 1, 'sanglier'); P.knock.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)).multiplyScalar(r ? 12 : 19); b.hits++; b.rest = 2.4; snd.grunt(1); } }
    b.alert = clamp(b.alert + (hidden() || (P.cover > .8 && P.moving < .1) ? -.45 : d < 26 ? .2 : -.2) * dt); if (b.hits >= (year > 1 ? 2 : 1) || b.alert < .3 || b.tm > 15) { b.mode = 'roam'; b.alert = 0; b.cd = 24; b.tm = 7; b.tx = b.home[0]; b.tz = b.home[1]; }
  }
  b.root_ = damp(b.root_, root, 4, dt); b.update(dt);
}
function upMale(dt) {
  const d = dist(male.pos, me.pos); let sp = 0, tx, tz; if (P.court >= 7 || d > 24) { const a = clock * .12; tx = male.home[0] + Math.cos(a) * 13; tz = male.home[1] + Math.sin(a * 1.3) * 13; sp = 1.5; } else { const a = clock * .85, r = 2.5 + Math.sin(clock * 2.6) * .55; tx = me.pos.x + Math.cos(a) * r; tz = me.pos.z + Math.sin(a) * r; sp = clamp(d, 2, 4.2); }
  const w = Math.atan2(tx - male.pos.x, tz - male.pos.z), k = d < 5 ? Math.atan2(me.pos.x - male.pos.x, me.pos.z - male.pos.z) : w; male.yaw += clamp(wrapA(k - male.yaw), -3 * dt, 3 * dt); const a = Math.hypot(tx - male.pos.x, tz - male.pos.z); male.speed = damp(male.speed, Math.min(sp, a * 2), 4, dt); if (a > .2) { male.pos.x += Math.sin(w) * male.speed * dt; male.pos.z += Math.cos(w) * male.speed * dt; } W.collide(male.pos, .9);
  if (d < 5.2 && P.court < 7) { if (!P.court) say('Il vous cogne la carapace. C’est sa façon de faire la cour.', 5); P.court += dt; if ((male.kn = (male.kn || 0) - dt) < 0) { male.kn = .9 + Math.random() * .6; snd.knock(); cam.shake = Math.max(cam.shake, .06); parts.sparkle(V3(me.pos.x, me.pos.y + 1.2, me.pos.z), [1, .45, .5], 5, 1.2); } if (P.court >= 7) { P.mated = true; note('male'); parts.sparkle(V3(me.pos.x, me.pos.y + 1, me.pos.z), [1, .5, .5], 40, 2); } } male.update(dt);
}
function upFire(dt) {
  if (!P.fire && t > 14) { P.fire = 1; fire.start(clamp(me.pos.x - 92, -158, 40), clamp(me.pos.z + 30, -110, 130), 70); say('Fumée. Le feu vient de l’ouest, avec le vent.', 5); snd.alert(); }
  if (!P.fire) return; fire.update(dt, me.pos, parts, fire.rain); st.smoke = damp(st.smoke, fire.on ? smooth(2, 30, fire.t) * .75 * (1 - (fire.rain || 0)) : .12, .6, dt); const h = fire.heatAt(me.pos.x, me.pos.z), bush = fire.at(fire.base, me.pos.x, me.pos.z) > .75; P.fireHeat = h;
  P.slab = !!underSlab(); if (P.slab) tip('slab', 'Sous la dalle. La pierre garde le sol frais pendant que le feu passe.', 5);
  if (h > .55) { const k = P.slab ? 0 : hidden() ? (bush ? .11 : 0) : lerp(.75, .4, P.depth); if (k) damage(k * h * dt, 'feu'); if (hidden() && bush) tip('bush', 'Le fourré brûle juste au-dessus. La terre nue protège mieux.', 4); }
  if (fire.t > 8) tip('fire', 'Trois issues : le ruisseau à l’est, une grande dalle (icône pierre : allez-y puis E pour vous glisser dessous), ou la terre nue loin des buissons.', 7); for (const f of food.items) if (!f.burn && fire.at(fire.char, f.x, f.z) > .3) f.burn = true;
  if (fire.t > 43 && fire.t < 60) { const u = (fire.t - 43) / 15; plane.visible = u < 1; plane.position.set(lerp(-620, 700, u), 78 + 120 * (2 * u - 1) ** 2, (P.pz ??= me.pos.z) + lerp(95, 20, u)); plane.rotation.set(-.12 + .25 * u, Math.PI / 2 + .08, .06); plane.userData.prop.forEach(p => p.rotation.z += dt * 40); if (u > .3 && u < .66) for (let i = 0; i < 5; i++) parts.dust.emit(plane.position.x - 20 + Math.random() * 12, plane.position.y - 6, plane.position.z + (Math.random() - .5) * 14, { vx: 28, vy: -14, vz: -3, c: [.75, .82, .9], a: .5, s: 7, l: 3, g: 9 * .5, grow: 7, drag: .3 }); if (u > .55) fire.rain = damp(fire.rain || 0, .7, 1, dt); tip('canadair', 'Canadair !', 3); } else plane.visible = false;
  if (fire.on && fire.t > 60 && (fire.front.length < 4 || fire.t > 72)) { fire.stop(); plane.visible = false; note('feu', P.slab ? 'dalle' : W.dStream(me.pos.x, me.pos.z) < 4 ? 'ruisseau' : P.depth >= 1 ? 'terre' : ''); say('C’est fini. Le maquis repoussera de la souche.', 6); }
}

// ---------- clic : que montre-t-on, où va-t-on ? ----------
function creatures() { const L = []; for (const w of walkers) L.push({ x: w.pos.x, y: w.pos.y + 9, z: w.pos.z, r: 4.5, key: 'promeneur', o: w }); for (const d of dogs) L.push({ x: d.pos.x, y: d.pos.y + 3, z: d.pos.z, r: 2.6, key: 'chien', o: d }); for (const b of boars) L.push({ x: b.pos.x, y: b.pos.y + 3.5, z: b.pos.z, r: 3.4, key: 'sanglier', o: b }); if (male) L.push({ x: male.pos.x, y: male.pos.y + .6, z: male.pos.z, r: 1.3, key: 'tortue', o: male, male: true }); for (const k of kids) L.push({ x: k.pos.x, y: k.pos.y + .2, z: k.pos.z, r: .5, key: 'tortue', o: k }); for (const f of fauna.list()) L.push(f); return L; }
function pick(p) {
  const R = NAV.ray(camera, p.x / p.w * 2 - 1, 1 - p.y / p.h * 2), dMe = camera.position.distanceTo(me.root.position), t0 = Math.max(.5, dMe - 1.6 * SZ - .6), g = NAV.ground(R), gt = g ? g.t : 1e9, out = { R, ground: g, dMe };
  let bf = 1e9; for (const f of food.items) if (f.left > 0 && !f.burn && !f.skip) { const [t, e] = NAV.near(R, f.x, f.y + .5 * f.s, f.z), tol = (1 + t * .013) * (SZ < .5 ? .7 : 1); if (t > t0 * .7 && t < gt + 3 && e < tol && e / tol + t * .002 < bf) { bf = e / tol + t * .002; out.food = { o: f, t, key: f.k }; } }
  let bb = 1e9; for (const c of creatures()) { const [t, e] = NAV.near(R, c.x, c.y, c.z); if (t > t0 * .7 && t < gt + c.r && e < c.r * (1 + t * .004) && t < bb) { bb = t; out.beast = { ...c, t }; } }
  let bs = Math.min(gt, 220); for (const s of W.shrubs) { if (s.dead) continue; const dx = s.x - R.o.x, dz = s.z - R.o.z; if (dx * dx + dz * dz > 220 * 220) continue; const t = NAV.ellipsoid(R, s.x, s.y + (s.b + s.h) / 2, s.z, s.r * .92, Math.max(.6, (s.h - s.b) / 2)); if (t > t0 && t < bs) { bs = t; out.shrub = { o: s, t, key: s.sp }; } }
  for (const h of W.herbs) if (h.now) { const [t, e] = NAV.stalk(R, h.x, h.y, h.y + (h.now === 'scille' ? 10 : h.now === 'pancrais' ? 3.6 : 9.6) * h.s, h.z); if (t > t0 && t < bs + 2 && e < .45 + t * .006) { bs = t; out.herb = { o: h, t, key: h.k }; out.shrub = null; } }
  if (g && !out.shrub && !out.herb) { const f = S.plants.fleurs.at(g.x, g.z, .9 + g.t * .004); if (f) out.flower = { key: f.k, t: gt }; for (const r of W.rocks) if (r.s > .75 && Math.hypot(r.x - g.x, r.z - g.z) < r.s * 1.1) out.rock = r; }
  return out;
}
const label = k => { const s = SP[k]; return s ? { fr: s.fr, la: s.la, key: k } : null; };
function describe(k) {
  if (k.food) return { ...label(k.food.key), act: 'Clic : aller manger', eat: true };
  if (k.beast) return k.beast.key === 'chien' ? { fr: 'Chien de chasse', la: 'Canis familiaris', act: 'Danger' } : k.beast.key === 'tortue' ? { ...label('tortue'), fr: k.beast.male ? 'Tortue d’Hermann mâle' : 'Tortue d’Hermann, nouveau-né', act: k.beast.male ? 'Clic : le rejoindre' : '' } : { ...label(k.beast.key), act: ['promeneur', 'sanglier'].includes(k.beast.key) ? 'Danger' : '' };
  if (k.herb) return label(k.herb.key); if (k.shrub) return { ...label(k.shrub.key), act: k.shrub.o.b < 3 ? 'Clic : se glisser dessous' : '' }; if (k.flower) return label(k.flower.key);
  if (k.rock) return { fr: 'Granite', la: '', act: k.rock.s > 1.7 ? 'Abri contre le feu' : '' }; if (k.ground) { const g = k.ground; return W.dStream(g.x, g.z) < 3.4 ? { fr: 'Ruisseau', la: '' } : W.dPath(g.x, g.z) < 2.6 ? { fr: 'Sentier', la: '', act: 'On y est vue de loin' } : null; } return null;
}
const threatNear = () => [...walkers, ...dogs, ...boars, ...fauna.threats()].some(b => dist(b.pos, me.pos) < 30 || b.alert > .3);
function goTo(p, o = {}) {
  if (state !== 'play' || P.held) return; const k = o.mark ? {} : pick(p), R = k.R; let tg = null, kind = 'point', obj = null; if (!o.mark) seeIt(k);
  if (k.food) { kind = 'food'; obj = k.food.o; tg = { x: obj.x, z: obj.z }; }
  else if (k.beast?.male && male) { kind = 'male'; obj = male; tg = { x: male.pos.x, z: male.pos.z }; }
  else if (k.shrub && k.shrub.o.b < 3) { const s = k.shrub.o, e = { x: R.o.x + R.d.x * k.shrub.t, z: R.o.z + R.d.z * k.shrub.t }; tg = { x: s.x + (e.x - s.x) * .4, z: s.z + (e.z - s.z) * .4 }; }
  else if (k.ground) tg = { x: k.ground.x, z: k.ground.z };
  else if (R) { const h = Math.hypot(R.d.x, R.d.z) || 1; tg = { x: me.pos.x + R.d.x / h * 30 * SZ, z: me.pos.z + R.d.z / h * 30 * SZ }; }
  if (o.mark) { tg = { x: o.mark.x, z: o.mark.z }; kind = 'mark'; }
  if (o.hold && go.hold && go.kind !== 'point' && !o.moved) return;
  if (kind === 'food' && dist(me.pos, obj) < 2.4 * SZ && P.depth <= 0) { stopGo(); P.eating = obj; P.bite = 0; showRing(tg, 'food'); return; }
  if (P.depth >= 1 && threatNear() && !(go.confirm > clock) && !o.hold) { go.confirm = clock + 3; say('Un danger rôde. Cliquez encore pour sortir quand même.', 3); return; }
  const path = NAV.route(me.pos, tg, .7 * SZ); if (!path) { if (!o.quiet) { showRing(tg, 'no'); say('On ne passe pas par là.', 2); } return; }
  if (P.eating) { P.eating = null; me.eat = 0; } if (P.digging && P.up > 0) P.digging = false;
  Object.assign(go, { path, k: 0, kind, obj, run: !!o.run || (o.hold && go.run), fail: 0, chk: clock, tg }); go.cp.copy(me.pos); if (!o.quiet || !o.hold) showRing(path[path.length - 1], kind === 'mark' ? 'mark' : kind); else ring.position.set(path[path.length - 1].x, W.height(path[path.length - 1].x, path[path.length - 1].z) + .06, path[path.length - 1].z);
  if (ci === 0) tip('clic', 'Clic droit maintenu : la tortue suit le curseur. Double-clic pour se presser.', 5);
}
/** Direction à suivre pour le trajet en cours, ou null. */
function steerGo() {
  if (!go.path) return null; if (go.kind === 'food' && (go.obj.left <= 0 || go.obj.burn || go.obj.skip)) { stopGo(); return null; }
  if (go.kind === 'male') { if (!male) { stopGo(); return null; } if (clock - go.chk > .7) { go.chk = clock; const r = NAV.route(me.pos, male.pos, .7 * SZ); if (r) { go.path = r; go.k = 0; } } }
  const last = go.k >= go.path.length - 1, p = go.path[go.k], d = dist(me.pos, p), arrive = last ? (go.kind === 'food' ? 2.1 * SZ : go.kind === 'male' ? 3.2 : .55 * Math.max(SZ, .5)) : 1.3 * Math.max(SZ, .5);
  if (d < arrive) { if (!last) { go.k++; return steerGo(); } if (go.kind === 'food' && P.depth <= 0) { P.eating = go.obj; P.bite = 0; } stopGo(); return null; }
  if (clock - go.chk > .9) { if (dist(me.pos, go.cp) < .35 * SZ && P.depth <= 0 && !P.digging) { if (++go.fail > 2) { stopGo(); say('Bloquée. Cliquez ailleurs.', 2); return null; } const r = NAV.route(me.pos, go.path[go.path.length - 1], .7 * SZ); if (r) { go.path = r; go.k = 0; } } go.chk = clock; go.cp.copy(me.pos); }
  return { a: Math.atan2(p.x - me.pos.x, p.z - me.pos.z), m: last ? clamp(d / (2.5 * SZ), .45, 1) : 1 };
}

// ---------- la joueuse ----------
function action() { if (state !== 'play' || P.held) return; const f = food.nearest(me.pos, 2.9 * SZ); if (f && P.depth <= 0 && !P.eating) { stopGo(); P.eating = f; P.bite = 0; } }
/** Flairer : l'odeur de la plante la plus proche se dessine jusqu'à elle. */
function flair() {
  if (state !== 'play' || P.held || clock < (P.fl || 0)) return; if (P.depth > 0) { say('Sortez d’abord de terre.', 2); return; } P.fl = clock + 2.5; snd.sniff(); const L = food.items.filter(f => f.left > 0 && !f.burn && !f.skip).sort((a, b) => dist(a, me.pos) - dist(b, me.pos)).slice(0, 4); for (const f of L) { const p = NAV.route(me.pos, f, .7 * SZ); if (p) { pistes.sent(me.pos, p, f); const m = dist(f, me.pos) / 10; say(`${f.nom[0].toUpperCase() + f.nom.slice(1)}, à ${m < 1 ? 'moins d’un mètre' : Math.round(m) + ' m'}.`, 3); return; } } say('Aucune odeur de nourriture par ici.', 3);
}
function dig() { if (state !== 'play' || P.held) return; if (P.depth > 0 && !P.digging) { P.digging = true; return; } if (P.digging) { P.digging = false; return; } if (W.dStream(me.pos.x, me.pos.z) < 4.6) { say('On ne creuse pas dans l’eau. Gagnez la berge.', 3); return; } P.digging = true; }
function upPlayer(dt) {
  const ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, iz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + joy.y; let im = clamp(Math.hypot(ix, iz)), want = null; if (im > .1) { if (go.path) stopGo(); want = cam.yaw + Math.atan2(-ix, iz); } else if (!P.eating && !P.held) { const s = steerGo(); if (s) { want = s.a; im = P.depth > 0 ? 1 : s.m; } }
  const shell = keys.KeyC || keys.btnC, fast = keys.ShiftLeft || keys.ShiftRight || keys.btnV || (go.path && go.run), pf = perf(P.T), wat = W.dStream(me.pos.x, me.pos.z) < 4.2, th = W.thicket(me.pos.x, me.pos.z), p0 = me.pos.clone();
  // enfouissement : « digging » = on change d'état
  if (P.digging) { if (P.up === undefined) P.up = P.depth > .5 ? -1 : 1; if (SZ < .5 && P.up < 0) P.depth = Math.max(0, P.depth - dt * .6); const soft = W.cover(me.pos.x, me.pos.z) > .4 || W.NESTS.some(n => isNear(n, 9)) ? 1.35 : 1; P.depth = clamp(P.depth + dt * (P.up > 0 ? .42 * soft * lerp(.6, 1.1, pf) : 1.1) * P.up); me.dig = 1; if (Math.random() < dt * 22) parts.dirt(me.pos, 2, .8); if ((P.ds = (P.ds || 0) - dt) < 0) { snd.dig(); P.ds = .17; } if (P.depth === 0 || P.depth === 1) { P.digging = false; P.up = undefined; } } else { me.dig = 0; P.up = undefined; if (P.depth > 0 && P.depth < 1 && im > .2) P.depth = Math.max(0, P.depth - dt * 1.4); if (P.depth === 1 && im > .5) { P.hold = (P.hold || 0) + dt; if (P.hold > .6) { P.digging = true; P.hold = 0; } } else P.hold = 0; }
  me.depth = P.depth; me.retract = damp(me.retract, (shell || P.held || P.digging && P.depth > .4) && !P.eating ? 1 : 0, 8, dt);
  let sp = 0, dy = 0; if (im > .1 && want !== null && P.depth <= 0 && me.retract < .5 && !P.eating && !P.held) { const d = wrapA(want - me.yaw); dy = clamp(d * 5, -2.7, 2.7) * (SZ < .5 ? 1.4 : 1); sp = (fast && P.E > 3 ? 6.9 : 4.3) * (SZ < .5 ? .42 : 1) * lerp(.36, 1, pf) * im * Math.max(.12, Math.cos(clamp(d, -1.5, 1.5))) * (1 - th * .42) * (wat ? .6 : 1); }
  me.lookY = damp(me.lookY, clock < (P.fl || 0) - 1.2 ? .32 : 0, 6, dt); me.turn = damp(me.turn, dy, 10, dt); me.yaw += me.turn * dt; me.speed = damp(me.speed, sp, 7, dt); me.look = damp(me.look, clamp(me.turn * .25, -.5, .5), 5, dt); me.pos.x += (Math.sin(me.yaw) * me.speed + P.knock.x) * dt; me.pos.z += (Math.cos(me.yaw) * me.speed + P.knock.z) * dt; P.knock.multiplyScalar(Math.exp(-4 * dt)); W.collide(me.pos, .78 * SZ); for (const b of [...dogs, ...boars, ...walkers]) { const dx = me.pos.x - b.pos.x, dz = me.pos.z - b.pos.z, h = Math.hypot(dx, dz), m = b.rad * (b.kind === 'eye' ? .7 : .85) + .6 * SZ; if (h < m && h > 1e-3) { me.pos.x = b.pos.x + dx / h * m; me.pos.z = b.pos.z + dz / h * m; } } P.moving = damp(P.moving, clamp(me.speed / 3) + Math.abs(me.turn) * .1, 8, dt); const step = dist(me.pos, p0); stats.dist += step / 10;
  if ((P.st = (P.st || 0) + step) > 1.4) { P.st = 0; const mp = W.mapAt(me.pos.x, me.pos.z); snd.step(1, wat ? 'eau' : mp[3] > .35 ? 'litiere' : mp[0] > .3 ? 'herbe' : 'sable'); if (wat) parts.sparkle(V3(me.pos.x, W.waterY(me.pos.z), me.pos.z), [.6, .8, 1], 4, 1); }
  if (P.eating) { const f = P.eating, d = Math.atan2(f.x - me.pos.x, f.z - me.pos.z); me.yaw += clamp(wrapA(d - me.yaw), -4 * dt, 4 * dt); if (dist(f, me.pos) > 1.75 * Math.max(SZ, .5)) { me.pos.x += Math.sin(d) * 2 * dt; me.pos.z += Math.cos(d) * 2 * dt; me.speed = 1.5; } else me.eat += dt; P.bite += dt; if (P.bite > .62) { P.bite = 0; f.left--; P.stomach = Math.min(40, P.stomach + f.kcal / 3); snd.crunch(); parts.crumbs(V3(me.pos.x + Math.sin(me.yaw) * 1.3, me.pos.y + .45, me.pos.z + Math.cos(me.yaw) * 1.3), f.k === 'arbouse' ? [.75, .15, .02] : [.2, .42, .06]); if (f.left <= 0) { carnet.add(f.k); stats.plants++; note('eat', f.k, f); P.n = (P.n || 0) + 1; parts.sparkle(V3(f.x, f.y + .3, f.z), [.75, .95, .25], 16, 1); P.eating = null; me.eat = 0; if (P.T < 20) tip('digest', 'Avalé, mais pas digéré : il vous faut de la chaleur pour en faire des réserves.', 5); } } if (im > .4 && f.left < 3 && P.bite > .3) { P.eating = null; me.eat = 0; } }
  // chaleur du corps
  P.cover = W.cover(me.pos.x, me.pos.z); const sky = smooth(.0, .35, st.dir.y) * (1 - smooth(.5, .95, st.cloud) * .7); P.sun = damp(P.sun, W.sunlight(me.pos.x, me.pos.y + .8, me.pos.z, st.dir) * sky, 5, dt); const air = airT(), soil = ch().T[0] + (ch().T[1] - ch().T[0]) * .28, open = air + P.sun * 22 * lerp(.75, 1, smooth(0, .8, st.dir.y)) + (P.fireHeat || 0) * 30, Te = lerp(wat ? lerp(open, 20, .72) : open, soil, P.depth); P.T += (Te - P.T) * dt / (P.depth > .9 ? 34 : Te > P.T ? lerp(19, 36, smooth(32, 38, P.T)) : 24) * (hidden() ? hud.ff : 1) * (SZ < .5 ? 3 : 1);
  if (P.T > 37.5) tip('hot', 'Trop chaud ! À l’ombre, dans l’eau, ou sous terre.', 4); if (P.T > 40) damage(.3 * smooth(40, 43, P.T) * dt + .05 * dt, (P.fireHeat || 0) > .08 ? 'feu' : 'chaud');
  // réserves
  const dg = Math.min(P.stomach, 2.1 * perf(P.T) * dt); P.stomach -= dg; P.E = Math.min(100, P.E + dg); P.E = Math.max(0, P.E - dt * (hidden() ? .03 : .11 + clamp(me.speed / 4.3) * .12 + (fast && me.speed > 3 ? .5 : 0))); if (P.E <= 0) damage(.12 * dt, 'faim'); if (P.E < 18) tip('hungry', 'Vos réserves baissent. Cherchez des feuilles qui brillent.', 4); P.inv -= dt; P.held = false;
  U.uMound.value.set(me.pos.x, me.pos.z, 1.15, smooth(0, .5, P.depth)); me.update(dt);
}

// ---------- ponte ----------
const NTXT = { sentier: 'Terre meuble, plein sud. Mais le sentier passe à deux mètres.', sangliers: 'Beau soleil. Mais le sol a été retourné tout autour, et ça sent la bauge.', calme: 'Plein soleil, terre fine, aucune trace. Creusez ici (E).' };
function laying(dt) { if (P.nest) return; for (const n of W.NESTS) { const d = dist(n, me.pos); if (d < 15) tip('n' + n.kind + year, NTXT[n.kind], 6); if (d < 6 && P.depth > .45 && P.depth < 1 && P.digging && P.up > 0) { P.depth = .5; P.lay += dt / 4; if (P.lay >= 1) { note('nid'); P.nest = n; P.eggs = P.E > 70 ? 5 : P.E > 45 ? 4 : 3; P.E = Math.max(8, P.E - 12); P.up = -1; parts.sparkle(V3(me.pos.x, me.pos.y + .5, me.pos.z), [1, .9, .6], 30, 1.5); say(`${P.eggs} œufs, recouverts de terre. Vous ne les surveillerez pas.`, 6); snd.good(); } } } }

// ---------- caméra ----------
const _f = V3(), _c = V3();
function upCam(dt, mode) {
  cam.idle += dt; if (mode === 'orbit') { cam.yaw += dt * .13; cam.d = damp(cam.d, 5.2, 2, dt); cam.pitch = damp(cam.pitch, .17, 2, dt); } else { if (cam.idle > 1.6 && me.speed > 1 * SZ && hud.follow) cam.yaw += wrapA(me.yaw - cam.yaw) * (1 - Math.exp(-1.15 * dt)); cam.d = damp(cam.d, (P.held ? 10 : P.depth > .5 ? 9 : 7.3) * cam.z * (SZ < .5 ? .36 : 1), 2.5, dt); }
  _f.set(me.pos.x, W.height(me.pos.x, me.pos.z) + .95 * Math.max(SZ, .3), me.pos.z); cam.at.x = damp(cam.at.x, _f.x, 14, dt); cam.at.y = damp(cam.at.y, _f.y, 8, dt); cam.at.z = damp(cam.at.z, _f.z, 14, dt); if (cam.at.distanceTo(_f) > 12) cam.at.copy(_f);
  const c = Math.cos(cam.pitch); _c.set(cam.at.x - Math.sin(cam.yaw) * c * cam.d, cam.at.y + .35 * SZ + Math.sin(cam.pitch) * cam.d, cam.at.z - Math.cos(cam.yaw) * c * cam.d); _c.y = Math.max(_c.y, W.height(_c.x, _c.z) + .75 * Math.max(SZ, .4), W.dStream(_c.x, _c.z) < 6 ? W.waterY(_c.z) + .8 : -99); cam.shake = damp(cam.shake, 0, 5, dt); const s = cam.shake; camera.position.copy(_c).add(_f.set((Math.random() - .5) * s, (Math.random() - .5) * s, (Math.random() - .5) * s)); _f.copy(cam.at); _f.y += .55 * SZ; camera.lookAt(_f);
  const k = cam.off = damp(cam.off ?? 1, mode === 'orbit' ? 1 : 0, 2.6, dt), cw = 1000, chh = cw / camera.aspect; if (k > .002) camera.setViewOffset(cw, chh, camera.aspect > 1 ? -cw * .2 * k : 0, chh * (camera.aspect > 1 ? .06 : .22) * k, cw, chh); else if (camera.view?.enabled) camera.clearViewOffset();
}

// ---------- boucle ----------
function step(dt) {
  clock += dt; const c = ch(), play_ = state === 'play';
  if (play_) {
    const calm = [...walkers, ...dogs, ...boars].every(b => b.alert < .1 && b.mode !== 'attack') && !(c.id === 'aout'); hud.ff = hidden() && calm && !done ? 7 : 1; t += dt * hud.ff; st.hour = hour();
    if (ctl.held && clock > go.re) { go.re = clock + .2; const h = ctl.held, mv = !go.hold || Math.hypot(h.x - go.hold.x, h.y - go.hold.y) > 10; goTo(h, { hold: true, quiet: true, moved: mv }); if (mv) go.hold = { x: h.x, y: h.y }; } else if (!ctl.held) go.hold = null;
    { const tr = (stats.track ||= {})[ci] ||= [], lp = tr[tr.length - 1]; if (!lp || Math.hypot(me.pos.x - lp[0], me.pos.z - lp[1]) > .8) tr.push([+me.pos.x.toFixed(1), +me.pos.z.toFixed(1)]); }
    if (!c.hatchling && st.hour - (P.logH ?? -99) >= (c.h[1] - c.h[0]) / 120) { P.logH = st.hour; stats.log.push({ c: ci, h: +st.hour.toFixed(3), T: +P.T.toFixed(2), b: P.depth >= 1 ? 1 : 0 }); }
    for (let k = 0; k < allure && state === 'play'; k++) upPlayer(dt); walkers.forEach(w => upWalker(w, dt)); dogs.forEach(d => upDog(d, dt)); boars.forEach(b => upBoar(b, dt)); if (male) upMale(dt); if (c.id === 'juin') laying(dt);  if (c.id === 'aout') upFire(dt);
    if (state === 'play') {
      if (!done && c.tick()) { done = true; if (c.hatchling) stats.kids = P.sib; if (c.id === 'novembre') { note('hiver'); win(); } else { snd.good(); say(c.id === 'aout' ? 'Vous êtes en vie. Enfouissez-vous (E) pour passer l’été.' : 'C’est fait. Enfouissez-vous à l’abri (E) pour passer à la suite.', 6); } }
      if (done && hidden() && state === 'play') { P.rest = (P.rest || 0) + dt; if (P.rest > 1.1) { P.rest = 0; win(); } } else P.rest = 0;
      if (t >= c.dur && !c.noNight && !done) { t = 0; st.hour = hour(); P.E = Math.max(4, P.E - 12); P.T = airT() + 2; dark = 1; darkTo = 0; say('Une nuit est passée. Il reste à faire ce que vous étiez venue faire.', 5); } else if (t > c.dur) t = c.dur;
      if (c.dur - t < 24 && !done && !c.noNight) tip('dusk' + ci + year, 'Le soir tombe.', 3);
      if (ci === 0) { if (P.depth === 0) tip('move', hud.touch ? 'Touchez le sol pour y aller, glissez pour regarder.' : 'Clic droit pour aller quelque part, clic gauche glissé pour tourner la caméra. Survolez une plante : son nom s’affiche.', 7); if (P.sun > .6 && P.T < 24) tip('bask', 'Voilà. Restez là, votre thermomètre monte.', 4); if (P.T >= 25) tip('warm', 'Assez chaude pour être active. Cherchez les feuilles qui brillent.', 5); }
    }
  } else { me.update(dt); walkers.concat(dogs, boars).forEach(b => { b.speed = damp(b.speed, 0, 4, dt); b.update(dt); }); if (male) { male.speed = 0; male.update(dt); } }
  upThermo(dt); S.light(); const dayI = smooth(.02, .3, st.dir.y) * (1 - smooth(.45, .85, st.cloud)) * (1 - st.smoke * .7); parts.motes(me.pos, st.dir, dayI); shafts.update(dt, me.pos, st.dir, dayI); food.update(dt, me.pos, parts); fauna.update(dt, { me, dir: st.dir, sun: smooth(.05, .3, st.dir.y) * (1 - st.smoke), clock, rain: st.rain, size: SZ, vis, hidden, hit: () => crowHit(), lost: () => say('Elle vous a perdue de vue.', 2.5), caw: () => { snd.caw?.(); say('Une corneille plonge ! Figez-vous dans l’herbe, ou filez sous un buisson.', 3); }, seen: () => tip('crow', 'Une corneille guette depuis un arbre. Quand son icône se remplit, figez-vous dans l’herbe.', 6) }); parts.update(dt, S.h);
  upCam(dt, play_ || state === 'over' ? 'play' : 'orbit'); upRing(dt); pistes.update(dt, me, go, SZ, clock); if (play_ && clock > hov.t) { hov.t = clock + .1; hoverNow(); } hurt = damp(hurt, 0, 2.2, dt); dark = damp(dark, darkTo, 2.6, dt);
  const f = S.fin; f.hot.value = damp(f.hot.value, smooth(36, 42, P.T) * (play_ ? 1 : 0), 3, dt); f.cold.value = damp(f.cold.value, smooth(17, 9, P.T) * .75 * (play_ ? 1 : 0), 3, dt); f.heat.value = st.smoke * .5 + (P.fireHeat || 0) * .5; f.hurt.value = hurt; f.dark.value = dark; P.adapt = damp(P.adapt ?? 1, 1.06 + .42 * smooth(.1, .8, P.cover) * (1 - P.sun) + .16 * (1 - P.sun), 1.1, dt); f.ex.value *= play_ ? P.adapt : 1.12; f.ap.value = play_ ? 0 : .3; st.ray = 1; for (const o of [me, male]) if (o?.skin) o.skin.emissiveIntensity = .04 + .96 * st.day;
  // son
  const thr = [...walkers, ...dogs, ...boars].some(b => b.alert > .6 || ['chase', 'attack', 'charge'].includes(b.mode)), fr = fire.on ? smooth(90, 8, fire.nearest(me.pos.x, me.pos.z)[1]) : 0; snd.mood = play_ && (thr || fr > .55) ? 'danger' : 'calme'; snd.ambience({ wind: c.wind, cicadas: ['juin', 'juillet', 'aout'].includes(c.id) ? smooth(22, 30, airT()) * smooth(.15, .4, st.dir.y) * (1 - st.smoke) : 0, crickets: smooth(.2, -.02, st.dir.y) * (c.T[1] > 18 ? 1 : 0), water: smooth(45, 4, W.dStream(me.pos.x, me.pos.z)), fire: fr, plane: plane.visible ? smooth(500, 40, Math.abs(plane.position.x - me.pos.x)) : 0, rain: st.rain });
  if (state !== 'pause') { snd.music(dt); if (play_ || state === 'title' || state === 'card') { const n = nature.update(dt, { id: play_ || state === 'card' ? c.id : 'mai', sun: st.dir.y, rain: st.rain, smoke: st.smoke, eau: smooth(70, 6, W.dStream(me.pos.x, me.pos.z)), danger: thr, air: airT() }); if (n && play_) hud.ouie(n); } } if (play_) hudFrame();
}
const _v = V3();
function project(x, y, z) { _v.set(x, y, z).project(camera); const back = _v.z > 1; return [back ? -_v.x : _v.x, back ? -1 : _v.y, back]; }
function hudFrame() {
  const c = ch(), g = c.goal(), threats = [], marks = []; for (const b of [...walkers, ...dogs, ...boars, ...fauna.threats()]) { const hot = ['chase', 'attack', 'charge', 'search', 'grab', 'dive'].includes(b.mode); if (b.alert > .06 || hot) threats.push({ p: project(b.pos.x, b.pos.y + (b.kind === 'eye' ? 19 : 10), b.pos.z), a: hot ? 1 : b.alert, ic: b.kind, hot }); } if (fire.on) { const [f, d] = fire.nearest(me.pos.x, me.pos.z); if (f && d < 130) threats.push({ p: project(f[0], W.height(f[0], f[1]) + 12, f[1]), a: smooth(110, 10, d), ic: 'flame', hot: d < 25, m: Math.round(d / 10) }); }
  let m = !done && c.mark ? c.mark() : null; if (m) for (const k of [].concat(m)) { const d = dist(k, me.pos); marks.push({ p: project(k.x, W.height(k.x, k.z) + k.y, k.z), m: Math.max(0, Math.round(d / 10)), ic: k.ic, d, x: k.x, z: k.z }); }
  const f = food.nearest(me.pos, 2.9), pr = P.held ? null : P.eating ? null : P.depth >= 1 ? ['E', done ? 'Dormir…' : 'Sortir de terre'] : f && P.depth <= 0 ? [hud.touch ? null : 'Espace', 'Manger : ' + f.nom] : (c.id === 'juin' && !P.nest && W.NESTS.some(n => isNear(n, 6))) ? ['E', P.digging ? 'Vous creusez…' : 'Creuser le nid ici'] : done && P.depth <= 0 ? W.dStream(me.pos.x, me.pos.z) < 4.6 ? [null, 'Sortez de l’eau pour vous enfouir'] : ['E', 'S’enfouir et passer à la suite'] : null;
  hud.frame({ T: P.T, E: P.E, stomach: P.stomach, hp: SZ < .5 ? P.sib : P.hp, hpMax: SZ < .5 ? P.sib0 : 3, hpT: SZ < .5 ? 'Petits encore en vie' : 'Carapace', sun: P.sun, hide: hidden() ? 1 : P.cover, goal: done ? ['Objectif atteint. Enfouissez-vous à l’abri.', 1] : g, done, mois: c.mois, hour: hour(), h: c.h, threats, marks, prompt: pr, year });
}

// ---------- entrées ----------
const use = new Set(['KeyF', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyC', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && triche.touche(e.code)) return; if (state === 'fiche') { if (e.code === 'Escape' || e.code === 'KeyI') closeFiche(); return; } if (state === 'carnet' && (e.code === 'Escape' || e.code === 'KeyN')) { closeCarnet(); return; } if (e.code === 'Escape' || e.code === 'KeyP') { pause(); return; } if (!e.repeat && !e.target.closest?.('input')) { if (e.code === 'KeyH' && state === 'play') { hud.help(); return; } if (e.code === 'KeyI' && ['title', 'play', 'pause', 'carnet'].includes(state)) { openFiche(); return; } if (e.code === 'KeyN' && (state === 'play' || state === 'pause')) { openCarnet(); return; } if (e.code === 'KeyT' && state === 'play') { thermo(); return; } } if (e.target.closest?.('button,a') && (e.code === 'Space' || e.code === 'Enter')) return; if (state === 'card' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); play(); return; } if (!use.has(e.code)) return; e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (e.code === 'Space') action(); if (e.code === 'KeyE') dig(); if (e.code === 'KeyF') flair(); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function turn(dx, dy, src) { const k = src === 'touch' ? .0058 : .0052; cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + dy * k * .75, -.3, 1.15); cam.idle = 0; }
const cv = S.renderer.domElement, hov = { t: 0, p: null, k: null, since: 0 };
const ctl = controls(cv, { on: () => state === 'play', look: turn, go: (p, o) => { hov.p = p; goTo(p, o); }, release: () => { go.hold = null; }, hover: p => { hov.p = p; }, zoom: f => { cam.z = clamp(cam.z * f, .5, 2); } });
/** Nom de ce qui est sous le curseur ; le regarder un instant l'inscrit au carnet. */
function hoverNow() { const p = hov.p; if (!p || hud.touch || ctl.dragging) { hud.hover(null); cv.style.cursor = ''; return; } const k = pick(p), d = describe(k), key = d?.key; if (key !== hov.k) { hov.k = key; hov.since = clock; } if (key && clock - hov.since > .45) seeIt(k); hud.hover(d, p); cv.style.cursor = k.food || k.beast?.male ? 'pointer' : ''; }
function seeIt(k) { const key = k.food?.key || k.beast?.key || k.herb?.key || k.shrub?.key || k.flower?.key; if (key && SP[key] && key !== 'chien') carnet.add(key); }
function pause(v) { if (state === 'play' && v !== false) { state = 'pause'; hud.mode('pause'); ctl.reset(); hud.hover(null); snd.x?.suspend(); } else if (state === 'pause') { state = 'play'; hud.mode('play'); snd.x?.resume(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
/** Partie en cours gardée dans ce navigateur, au début de son dernier mois. */
const gardee = () => { const q = partie(); return q && (q.i || q.year > 1) ? CH[q.i].mois.toLowerCase() : null; };
function partie() { try { const q = JSON.parse(localStorage.getItem('cuppulata-partie')); return q && CH[q.i] && q.P && q.s ? q : null; } catch { return null; } }
hud.bind({ fiche: () => openFiche(), ficheX: () => closeFiche(), carnet: () => openCarnet(), thermo: () => thermo(), mark: m => m && goTo(null, { mark: m }), start: () => { snd.start(); triche.raz(); begin(0); }, cont: () => { const q = partie(); if (!q) return; snd.start(); triche.raz(); save = { P: q.P, s: q.s }; year = q.year; stats = JSON.parse(q.s); begin(q.i, true); }, go: play, resume: () => pause(false), retry: () => begin(ci, true), again: () => { triche.raz(); year++; stats = { plants: 0, dist: 0, spotted: 0, kids: 0, log: [], track: {}, ev: [] }; P.mated = false; P.nest = null; P.E = 45; P.hp = 3; save = null; begin(0); }, quit: () => { snd.x?.resume(); title(); }, mute: v => snd.mute(v), joy, key: (k, v) => { if (k === 'eat') { if (v) action(); } else if (k === 'dig') { if (v) dig(); } else if (k === 'flair') { if (v) flair(); } else keys[k] = v; } });

/** Mode triche, ouvert à tout le monde. En ×4, seule la tortue va plus vite : les chiens et les promeneurs gardent leur allure. */
let allure = 1; const triche = commun({ jeu: 'cuppulata', mois: CH.map(c => c.mois), mot: 'Les autres tortues n’en sauront rien.', passer: 'Passer ce mois', enJeu: () => state === 'play', vitesse: n => { allure = n; me.allure = n; hud.allure(n); }, etape: () => { if (state === 'pause') pause(false); win(); }, aller: i => { snd.start(); snd.x?.resume(); begin(i); } });
triche.apresDefaite(() => { state = 'play'; win(); });

// ---------- vue thermique ----------
const TH = { on: false, k: 0 }, _tc = new THREE.Color();
function thermo(v) { TH.on = v ?? !TH.on; hud.thermo(TH.on); if (TH.on) { carnet.add('thermique'); tip('thermo', 'Chaque tache de sol a la couleur de la température qu’y atteindrait une tortue immobile. Cherchez l’encadré blanc : 25 à 30 °C.', 7); } }
const ramp = T => { const S = [[0, '#0b0420'], [.2, '#3d0a6e'], [.4, '#9e1f63'], [.55, '#d9442b'], [.7, '#f28c1e'], [.85, '#f9d24a'], [1, '#fffbe6']], x = clamp((T - 10) / 35); for (let i = 1; i < S.length; i++) if (x <= S[i][0]) { const a = new THREE.Color(S[i - 1][1]), b = new THREE.Color(S[i][1]); return a.lerp(b, (x - S[i - 1][0]) / (S[i][0] - S[i - 1][0])); } return new THREE.Color('#fffbe6'); };
function upThermo(dt) { TH.k = damp(TH.k, TH.on && state !== 'title' ? 1 : 0, 6, dt); U.uTh.value = TH.k < .002 ? 0 : TH.k; const sky = smooth(0, .35, st.dir.y) * (1 - smooth(.5, .95, st.cloud) * .7) * (1 - st.smoke * .5); U.uAir.value = airT(); U.uSunK.value = 22 * lerp(.75, 1, smooth(0, .8, st.dir.y)) * sky; const tl = [[me, P.T], ...(male ? [[male, clamp(airT() + 6, 12, 34)]] : []), ...kids.map(k => [k, clamp(airT() + 4, 12, 34)]), ...fauna.lez.L.filter(l => l.mode !== 'cache').map(l => [l, clamp(airT() + 9, 12, 35)])]; for (const [o, T] of tl) for (const m of o.mats) { m.userData.c0 ||= m.color.clone(); m.color.copy(m.userData.c0).multiplyScalar(1 - TH.k * .97); m.emissive.copy(ramp(T)).multiplyScalar(TH.k * .9); } }

// ---------- carnet de terrain ----------
const snapR = new THREE.WebGLRenderTarget(320, 320, { samples: 4 }); snapR.texture.colorSpace = THREE.SRGBColorSpace;
function snap(build, view = [.62, .32, .72], fit = 1.5) {
  const sc = new THREE.Scene(), o = build(sc); sc.add(new THREE.HemisphereLight(0xfff6e4, 0x6b5a40, 2.1)); const dl = new THREE.DirectionalLight(0xfff2dc, 2.6); dl.position.set(4, 7, 5); sc.add(dl); if (o && !o.parent) sc.add(o);
  const B = new THREE.Box3().setFromObject(sc), c = B.getCenter(V3()), s = B.getSize(V3()), cm = new THREE.PerspectiveCamera(26, 1, .01, 3000), R = Math.max(s.x, s.y, s.z) * fit / (2 * Math.tan(13 * Math.PI / 180)); cm.position.set(c.x + R * view[0], c.y + R * view[1], c.z + R * view[2]).sub(c).normalize().multiplyScalar(R).add(c); cm.lookAt(c);
  const r = S.renderer, oc = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha(), th = U.uTh.value, uc = U.uCam.value.clone(), up = U.uPl.value.clone(); U.uCam.value.set(9000, 5000, 0); U.uPl.value.set(9000, 5000, 0); U.uTh.value = 0; r.setRenderTarget(snapR); r.setClearColor(0, 0); r.clear(); r.render(sc, cm); const px = new Uint8Array(320 * 320 * 4); r.readRenderTargetPixels(snapR, 0, 0, 320, 320, px); r.setRenderTarget(null); r.setClearColor(oc, oa); U.uTh.value = th; U.uCam.value.copy(uc); U.uPl.value.copy(up);
  const cv = document.createElement('canvas'); cv.width = cv.height = 320; const id = cv.getContext('2d').createImageData(320, 320); for (let y = 0; y < 320; y++) id.data.set(px.subarray((319 - y) * 1280, (320 - y) * 1280), y * 1280); cv.getContext('2d').putImageData(id, 0, 0); sc.traverse(x => { if (x.isMesh && x.userData.tmp) x.geometry.dispose(); }); return cv;
}
const inst = (geo, mat, ex = 1) => { const o = new THREE.InstancedMesh(geo, mat, 1); o.setMatrixAt(0, new THREE.Matrix4().makeScale(ex, ex, ex)); o.frustumCulled = false; return o; };
function specimen(k) {
  const s = SP[k]; if (!s) return null; const far = o => { o.position.set(238, W.height(238, 238), 238); return o; };
  if (s.g === 'mange') { const m = food.mesh[k]; if (!m) return null; return snap(() => far(inst(m.geometry, m.material)), [.6, .55, .7], 1.3); }
  if (HERBIER.fleur && SPECIES_KEYS.has(k)) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), f = HERBIER.feuille[k]; if (f) x.drawImage(f, 0, 0, 256, 256); const fl = Object.values(BLOOMK[k] || {})[0]; if (fl && HERBIER.fleur[fl]) x.drawImage(HERBIER.fleur[fl], 0, 0, 256, 256); return c; }
  if (FLEURS.some(F => F.k === k)) return snap(() => far(inst(S.plants.fleurs.geo[k], S.plants.fleurs.mat)), [.6, .42, .7], 1.15);
  if (fauna.mat[k]) { const im = fauna.mat[k].map.image, c = document.createElement('canvas'); c.width = 256; c.height = 150; const x = c.getContext('2d'); x.drawImage(im, 128, 0, 128, 128); x.save(); x.translate(128, 0); x.scale(-1, 1); x.drawImage(im, 0, 0, 128, 128); x.restore(); x.fillStyle = '#1a120c'; x.beginPath(); x.ellipse(128, 62, 4, 40, 0, 0, TAU); x.fill(); return c; }
  if (k === 'asphodele' || k === 'pancrais' || k === 'scille') { const m = S.plants.herbs.mesh[k]; return snap(() => far(inst(m.geometry, m.material)), [.7, .25, .7], 1.25); }
  if (k === 'algyroide' || k === 'tiliguerta') return snap(sc => { const l = new Lezard(sc, k); l.g0 = 2; l.mode = 'repos'; l.ph = .2; l.traine = l.traine.map((v, i) => .16 + i * .05); l.v = .5; l.tour = -3; l.poser(.001); l.root.position.set(0, 0, 0); l.root.quaternion.identity(); return null; }, [.75, .75, .3], 1.02);
  if (k === 'viridiflavus') return snap(sc => { const s = snake(sc), o = V3d(238, 0, 238); for (let i = 0; i < 120; i++) s.trail.push(V3d(o.x + Math.sin(i * .09) * 1.6, 0, o.z - i * .1 + 6)); s.head.copy(s.trail[0]); s.mesh.visible = true; s.pose(); return null; }, [.2, .9, .3], 1.15);
  if (k === 'milan' || k === 'corneille') return snap(sc => { const b = bird(sc, k); b.root.rotation.x = 0; return null; }, [.3, .9, .5], 1.2);
  if (k === 'sanglier') return snap(sc => { const b = new Boar(sc); b.place(); b.update?.(.016); return null; }, [.8, .3, .6], 1.15);
  if (k === 'promeneur') return snap(sc => { const w = new Walker(sc, 0); w.place(); return null; }, [.7, .25, .8], 1.1);
  if (k === 'thermique') { const c = document.createElement('canvas'); c.width = 320; c.height = 60; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 320, 0); [[0, '#0b0420'], [.2, '#3d0a6e'], [.4, '#9e1f63'], [.55, '#d9442b'], [.7, '#f28c1e'], [.85, '#f9d24a'], [1, '#fffbe6']].forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 10, 320, 40); x.strokeStyle = '#e6e6e6'; x.lineWidth = 3; x.strokeRect(137, 6, 46, 48); return c; }
  if (k === 'cigale') return null;
  return snap(sc => { const t = new Tortoise(sc, { size: 1 }); t.yaw = .4; t.update(.016); t.root.position.y = 0; return null; }, [.75, .45, .75], 1.2);
}
const SPECIES_KEYS = new Set(Object.keys(W.SPECIES)), BLOOMK = { arbousier: { a: 'arbousier' }, bruyere: { a: 'bruyere' }, ciste: { a: 'ciste' }, cretois: { a: 'cretois' }, myrte: { a: 'myrte' }, lentisque: { a: 'lentisqueB' }, calicotome: { a: 'calicotome' }, genet: { a: 'genet' }, lavande: { a: 'lavande' }, immortelle: { a: 'immortelle' }, ronce: { a: 'ronce' } };
const carnet = new Carnet(specimen); let cnFrom = 'play';
function openCarnet() { if (state !== 'play' && state !== 'pause') return; cnFrom = state; state = 'carnet'; ctl.reset(); hud.hover(null); hud.mode('carnet'); carnet.open(); }
let fxFrom = 'title', fxCn = 'play';
/** La fiche de l'espèce : ouverte depuis l'accueil, la partie, la pause ou le carnet ; elle revient d'où l'on vient. */
function openFiche() { if (!['title', 'play', 'pause', 'carnet'].includes(state)) return; fxFrom = state; fxCn = cnFrom; state = 'fiche'; ctl.reset(); hud.hover(null); hud.mode('fiche'); document.querySelector('#fx-close').textContent = fxFrom === 'title' ? 'Revenir à l’accueil' : fxFrom === 'carnet' ? 'Revenir au carnet' : 'Revenir au jeu'; import('./fiche.js').then(m => m.ouvrir(document.querySelector('#fiche'))).catch(e => { console.warn(e); closeFiche(); }); }
function closeFiche() { if (state !== 'fiche') return; state = fxFrom; cnFrom = fxCn; hud.mode(fxFrom); }
function closeCarnet() { if (state !== 'carnet') return; state = cnFrom; hud.mode(cnFrom); }
carnet.onClose = closeCarnet; carnet.onFiche = openFiche;
function crowHit() { if (state !== 'play') return; sibLost('corneille'); }
function sibLost(why) { note('perdu', why); stats.ev = stats.ev.filter(e => !(e.c === ci && e.k === 'couvert')); stats.track[ci] = []; P.sib--; snd.hurt(); hurt = 1; if (P.sib <= 0) { stats.kids = 0; lose(why); return; } stopGo(); P.inv = 2; const n = P.nest; me.pos.set(n.x + (Math.random() - .5) * 2, 0, n.z + (Math.random() - .5) * 2); P.depth = 1; me.depth = 1; P.ph = 0; P.n = 0; P.digging = false; dark = .8; darkTo = 0; say(why === 'corneille' ? `Emporté par la corneille. ${P.sib === 1 ? 'Il reste un petit' : 'Il reste ' + P.sib + ' petits'} dans le nid : vous êtes le suivant.` : `Écrasé. ${P.sib === 1 ? 'Il reste un petit' : 'Il reste ' + P.sib + ' petits'} : vous êtes le suivant.`, 5); }

function title() { clearCast(); triche.ferme(); if (hud.pret) hud.resume(gardee()); year = 1; stats = { plants: 0, dist: 0, spotted: 0, kids: 0, log: [], track: {}, ev: [] }; Object.assign(P, { E: 45, hp: 3, stomach: 0, depth: 0, nest: null, digging: false, eating: null, T: 24, adult: null, sib: undefined }); grow(1); fire.reset(); ci = 1; t = 45; S.setSeason('mai'); Object.assign(st, { decl: 18.8, hour: 9.2, cloud: .25, smoke: 0, rain: 0 }); U.uWind.value = .4; rain.visible = false; food.spawn({ urosperme: 10 }, 3, null); me.depth = 0; me.retract = 0; me.dig = 0; me.eat = 0; me.speed = 0; me.pos.set(-26, 0, 49); me.yaw = .5; cam.yaw = 3.4; cam.pitch = .14; cam.d = 4.6; cam.at.set(me.pos.x, W.height(-26, 49) + .9, 49); U.uMound.value.w = 0; S.light(); S.env(); state = 'title'; hud.mode('title'); dark = 1; darkTo = 0; }
title();

// carte graphique qui décroche : on l'explique et on propose de recharger, la partie est gardée au début du mois
let perdu = false; S.renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); if (perdu) return; perdu = true; const d = document.createElement('div'); d.id = 'perdu'; d.setAttribute('role', 'alert'); d.innerHTML = '<p>La carte graphique a interrompu l’affichage. Votre partie est gardée au début du mois.</p><button>Recharger le jeu</button>'; document.body.append(d); d.querySelector('button').onclick = () => location.reload(); });

// qualité automatique : on ajuste la finesse pour rester fluide
let last = performance.now(), calm = 0, lim = 1, limT = 0; const ft = [];
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden || perdu) return; const dt = Math.min(raw, .05); if (state !== 'pause' && state !== 'carnet' && state !== 'fiche') { step(dt); S.fx.tr = 2.2 * SZ + .4; S.render(dt, _f.copy(me.pos).setY(me.pos.y + .6 * SZ)); }
  if (raw < .25) ft.push(raw * 1000); if (ft.length >= 36) { // finesse de calcul : la reconstruction garde l'image nette, on règle seulement le nombre de points calculés
    ft.sort((a, b) => a - b); const ms = ft[18]; ft.length = 0; const q = S.Q.sc;
    if (ms > 19.5 && q > .5) { lim = q * .985; limT = now; S.scale(Math.max(.5, q * clamp(Math.sqrt(16.4 / ms), .8, .96))); calm = 0; }
    else if (ms > 24 && S.fx.ao) S.fx.ao = false; else if (ms > 24 && S.plants.grassM.k > .5) { S.plants.grassM.k = S.plants.gras2M.k = .5; S.redo(); }
    else if (ms < 17.6) { if (now - limT > 45000) lim = 1; if (++calm > 3 && q < Math.min(1, lim)) { S.scale(Math.min(1, lim, q * 1.07)); calm = 0; } }
  }
}
if (new URLSearchParams(location.search).has("test")) { hud.ready(); hud.resume(gardee()); }
else { const partir = () => { last = performance.now(); hud.ready(); hud.resume(gardee()); requestAnimationFrame(loop); }; Promise.race([scanPret(), new Promise(r => setTimeout(r, 6000))]).catch(() => { }).then(() => S.prepare(apercus())).then(partir, partir); }
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.dbg = { S, W, P, me, cam, keys, food, fire, st, parts, CH, hud, begin, play, dig, action, go, goTo, pick, carnet, thermo, fauna, openCarnet, closeCarnet, openFiche, closeFiche, TH, get SZ() { return SZ; }, step: (s, dt = 1 / 60) => { for (let i = 0; i < s / dt; i++) step(dt); }, draw: () => { S.fx.tr = 2.2 * SZ + .4; S.render(1 / 60, _f.copy(me.pos).setY(me.pos.y + .6 * SZ)); }, get o() { return { state, ci, t, done, walkers, dogs, boars, male, kids, stats, year, plane }; }, set t(v) { t = v; }, tips };
