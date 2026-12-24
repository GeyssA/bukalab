// Fiche d'espèce de la tortue d'Hermann : écailles relevées sur le modèle joué, critères, répartition, biologie, statut, sources.
import { ECAILLES, EUROPE, CORSE } from './fiche-donnees.js';
import { SOURCES, MOIS } from './especes.js';
import { OBS } from './obs.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r = (...n) => `\u00a0<span class="fx-r">${n.map(k => `<a href="#fs${k}">[${k}]</a>`).join('')}</span>`;

// ---------- les écailles ----------
const TYPES = {
  dos: [
    ['nuchale', 'N', 'Nucale', '1', 'Étroite, au milieu du bord avant.'],
    ['vertebrales', 'V1–V5', 'Vertébrales', '5', 'La rangée du milieu du dos. Elles sont étroites chez cette espèce, et c’est un critère.'],
    ['costales', 'C1–C4', 'Costales', '4 paires', 'De chaque côté des vertébrales.'],
    ['marginales', '1–11', 'Marginales', '11 paires', 'Tout le pourtour. Chez le mâle, les 9ᵉ et 10ᵉ sont plus larges.'],
    ['supracaudale', 'SC', 'Supracaudale', '2', 'Au-dessus de la queue. Presque toujours divisée en deux chez cette espèce.'],
  ],
  ventre: [
    ['gulaires', 'G', 'Gulaires', '2', 'Sous la gorge.'],
    ['humerales', 'H', 'Humérales', '2', 'À hauteur des pattes avant.'],
    ['pectorales', 'P', 'Pectorales', '2', 'Leur suture médiane est plus courte que celle des fémorales chez la sous-espèce de l’Ouest.'],
    ['abdominales', 'Ab', 'Abdominales', '2', 'Les plus grandes du plastron.'],
    ['femorales', 'F', 'Fémorales', '2', 'À hauteur des pattes arrière. Suture médiane à comparer à celle des pectorales.'],
    ['anales', 'An', 'Anales', '2', 'De chaque côté de l’échancrure, sous la queue.'],
  ],
};
const planche = (k, titre, alt) => {
  const E = ECAILLES[k === 'dos' ? 'd' : 'v'];
  return `<div class="fx-pl" data-pl="${k}"><figure><div class="fx-im"><img src="img/fiche_${k}.webp" width="1150" height="1675" alt="${alt}"><svg viewBox="250 30 920 1340" aria-hidden="true">${E.map(([c, t, d]) => `<path data-t="${t}" d="${d}"/>`).join('')}${E.map(([c, t, d, p]) => `<text data-t="${t}" x="${p[0]}" y="${p[1] + 10}"${t === 'marginales' ? ' class="p"' : ''}>${c.replace('M', '')}</text>`).join('')}</svg></div><figcaption>${titre}</figcaption></figure>
<ul class="fx-ty">${TYPES[k].map(([t, c, n, q, x]) => `<li><button type="button" data-t="${t}" aria-pressed="false"><b><em>${c}</em>${n}</b><span class="q">${q}</span><span class="x">${x}</span></button></li>`).join('')}</ul></div>`;
};

// ---------- les cartes ----------
const carteEurope = () => `<svg viewBox="-1190 -610 2610 1130" role="img" aria-label="Carte de l’aire de répartition : la sous-espèce de l’Ouest en Catalogne, aux Baléares, dans le Var, en Corse, en Sardaigne, en Sicile et en Italie ; celle de l’Est du delta du Pô à la Turquie d’Europe par les Balkans.">
<defs><clipPath id="fxt"><path d="${EUROPE.terre}"/></clipPath></defs><path class="t" d="${EUROPE.terre}"/><g clip-path="url(#fxt)"><path class="h" d="${EUROPE.h}"/><path class="b" d="${EUROPE.b}"/></g><path class="f" d="${EUROPE.front}"/><path class="c" d="${EUROPE.terre}"/>
${EUROPE.lieux.map(([n, x, y]) => { const [dx, dy, a] = { 'Albères': [22, 52, 'start'], 'Delta de l’Èbre': [66, 12, 'start'], 'Baléares': [0, 98, 'middle'], 'Maures, Estérel': [0, 74, 'middle'], Corse: [-92, 12, 'end'], Sardaigne: [-92, 12, 'end'], Sicile: [-40, 128, 'middle'] }[n]; return `<text class="l${n === 'Corse' ? ' k' : ''}" x="${x + dx}" y="${y + dy}" text-anchor="${a}">${n}</text>`; }).join('')}
<text class="s h" x="-330" y="340" text-anchor="middle">T. h. hermanni</text><text class="s b" x="470" y="350" text-anchor="middle">T. h. boettgeri</text>
<g class="e" transform="translate(-1150 470)"><path d="M0 -14V0H500V-14"/><text x="250" y="-14" text-anchor="middle">500 km</text></g></svg>`;
const carteCorse = () => `<svg viewBox="-500 -1010 960 2040" role="img" aria-label="Carte de Corse par mailles de 10 km. Les observations se concentrent autour d’Ajaccio et de Sagone, dans la plaine orientale, et de Porto-Vecchio à Bonifacio.">
<defs><clipPath id="fxc"><path d="${CORSE.terre}"/></clipPath></defs><path class="t" d="${CORSE.terre}"/><g clip-path="url(#fxc)">${CORSE.n.map((d, i) => `<path class="n${i}" d="${d}"/>`).join('')}</g><path class="c" d="${CORSE.terre}"/>
${CORSE.villes.map(([n, x, y]) => { const g = { Ajaccio: 'start', Calvi: 'start', Bastia: 'end', 'Aléria': 'end', 'Porto-Vecchio': 'end', Corte: 'middle' }[n]; return `<circle cx="${x}" cy="${y}" r="9"/><text x="${x + (g === 'start' ? 20 : g === 'end' ? -20 : 0)}" y="${y + (g === 'middle' ? -20 : 14)}" text-anchor="${g}">${n}</text>`; }).join('')}
<g class="e" transform="translate(-470 960)"><path d="M0 -14V0H200V-14"/><text x="100" y="-26" text-anchor="middle">20 km</text></g></svg>`;

// espaces insécables devant la ponctuation haute, les unités et dans les milliers
const typo = s => s.replace(/ (?=[%;:?!»÷])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d) (?=(?:mm|cm|km|m|g|ans|°C|paires|000|300)(?![a-z]))/g, '$1\u00a0');

const table = (t, H, L) => `<table><caption>${t}</caption>${H ? `<thead><tr>${H.map((h, i) => i ? `<th scope="col">${h}</th>` : '<td></td>').join('')}</tr></thead>` : ''}<tbody>${L.map(l => `<tr>${l.map((c, i) => i ? `<td${H ? ` data-h="${H[i].replace(/<[^>]+>/g, '')}"` : ''}>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table>`;

function page() {
  const o = OBS.tortue, n = o.reduce((a, b) => a + b, 0), mx = Math.max(...o), cites = [1, 5, 6, 7, 8, 9, 10, 11, 12];
  return `
<section id="fx-id"><p class="fx-la"><i>Testudo hermanni</i> <span>Gmelin, 1789</span></p>
<p class="fx-in">Une tortue terrestre de la famille des Testudinidés. Le jeu met en scène <i>Testudo hermanni hermanni</i>, la sous-espèce de l’Ouest, celle qui vit en Corse.</p></section>

<section id="fx-ec"><h3>Écailles</h3>
<p>La carapace porte 38 plaques cornées sur la dossière et 12 grandes plaques sous le plastron. S’y ajoutent quatre petites, deux axillaires et deux inguinales${r(1)}. <span class="fx-a">Survolez ou touchez un nom, ou une écaille, pour la situer.</span></p>
<div class="fx-pls">${planche('dos', 'Dossière, vue de dessus', 'Tortue d’Hermann vue de dessus, avec le contour et le code de chaque écaille de la dossière')}${planche('ventre', 'Plastron, vue de dessous', 'Tortue d’Hermann vue de dessous, avec le contour et le code de chaque écaille du plastron')}</div>
<p>Les stries de chaque plaque sont des anneaux de croissance. Ils donnent l’âge jusqu’à la maturité ; ensuite la croissance ralentit et ils ne suffisent plus${r(1)}.</p>
<p class="fx-no">Images : le modèle 3D joué${r(7)}, en projection orthographique. Sur ce scan, la suture de la supracaudale et les bords de la nucale étaient illisibles ; ils ont été redessinés d’après la description de l’espèce${r(1)}. Les axillaires et les inguinales y sont trop peu nettes pour être tracées.</p></section>

<section id="fx-re"><h3>Reconnaître l’espèce</h3>
<div class="fx-2"><div><h4>Cinq critères à réunir${r(1)}</h4><ol class="fx-ol"><li>Supracaudale presque toujours divisée en deux.</li><li>Étui corné, en forme de griffe, au bout de la queue.</li><li>Pas de vrai tubercule corné sur la face interne de la cuisse.</li><li>Grandes écailles à l’avant de la patte antérieure, en cinq rangées transversales au moins.</li><li>Plaques vertébrales étroites.</li></ol></div>
<div><h4>Mâle ou femelle${r(1)}</h4><ul class="fx-ul"><li>Le mâle est plus petit, d’environ 12 %, et plus large à l’arrière.</li><li>Sa queue atteint 26 % de la longueur de la carapace, contre 14 % chez la femelle. Elle est aussi plus épaisse à la base.</li><li>Sa supracaudale est fortement recourbée, et son plastron légèrement concave.</li><li>Rien de tout cela ne se voit avant 10 cm environ, soit six à sept ans.</li></ul></div></div>
${table('Les deux sous-espèces', ['', '<i>T. h. hermanni</i>, à l’ouest', '<i>T. h. boettgeri</i>, à l’est'], [
    ['Fond de la carapace', 'jaune orangé' + r(9), 'jaune verdâtre' + r(9)],
    ['Dessin du plastron', 'deux larges bandes noires continues' + r(9), 'taches gris-noir, plus réduites et très variables' + r(9)],
    ['Suture fémorale ÷ suture pectorale', 'plus de 1 : 1,65 en Espagne, 1,58 en France' + r(9), 'moins de 1 : 0,75 en Grèce' + r(9)],
    ['Longueur moyenne des femelles', '150 à 179 mm' + r(1), 'plus de 180 mm' + r(1)],
    ['Longueur moyenne des mâles', '130 à 149 mm' + r(1), 'plus de 155 mm' + r(1)],
    ['Œufs par ponte', '3,3 en moyenne, 7 au plus' + r(1), '4,3 en moyenne, 9 au plus' + r(1)]])}
<p>La forme et la couleur varient trop pour trancher à elles seules${r(1)}. La population corse est elle-même très variable${r(9)}, et certains individus y sont presque entièrement jaunes ou jaune verdâtre${r(1)}. Sur le modèle joué, le rapport des sutures vaut environ 1,7, mesuré sur l’image ci-dessus.</p></section>

<section id="fx-ai"><h3>Répartition</h3>
<div class="fx-ca"><figure class="eu"><figcaption><b>Aire de l’espèce</b><span class="fx-lg"><i class="h"></i><i>T. h. hermanni</i></span><span class="fx-lg"><i class="b"></i><i>T. h. boettgeri</i></span><span class="fx-lg">mailles de 50 km</span></figcaption>@@EU@@
<div class="fx-tx"><p><b>À l’ouest</b>, l’aire est morcelée. En Espagne, l’espèce n’occupe plus naturellement que le massif des Albères, sur 134 km² ; elle a été réintroduite dans le delta de l’Èbre. Aux Baléares, elle aurait été apportée par l’homme il y a environ 3 000 ans. Elle a disparu du Roussillon dans les années 1960. Il en reste dans les Maures et l’Estérel, en Corse, en Sardaigne, en Sicile et en Italie péninsulaire${r(1)}.</p><p><b>À l’est</b>, l’aire est plus continue, de la plaine du Pô à la Turquie d’Europe${r(1)}.</p></div></figure>
<figure class="co"><figcaption><b>En Corse</b><span>Observations par maille de 10 km</span><span class="fx-lg"><i class="n0"></i>1 à 4</span><span class="fx-lg"><i class="n1"></i>5 à 49</span><span class="fx-lg"><i class="n2"></i>50 et plus</span></figcaption>@@CO@@</figure></div>
<p>En 2011, la monographie de référence décrivait en Corse cinq populations isolées${r(1)}. Les observations récentes se concentrent autour d’Ajaccio et de Sagone, dans la plaine orientale et dans l’extrême sud. À lire avec prudence : une maille claire peut ne contenir qu’un animal échappé, et une maille vide, sur les deux cartes, n’a peut-être pas été prospectée.</p>
<p class="fx-no">Mailles : observations GBIF de 1990 à 2026${r(5)}. En Europe, seules sont gardées les mailles qui tombent dans l’aire décrite par la monographie${r(1)} ; les autres, surtout des animaux échappés ou relâchés, sont écartées. Aucune localité précise n’est donnée, car l’espèce est prélevée dans la nature${r(8)}. Fond de carte${r(12)}.</p></section>

<section id="fx-vi"><h3>Vie et reproduction</h3>
<div class="fx-2"><div>${table('Repères chiffrés', null, [
    ['À la naissance', '30 à 36 mm, pour 9,6 à 12,7 g' + r(1)],
    ['Croissance', 'environ 10 mm par an jusqu’à la maturité, entre 8 et 12 ans' + r(1)],
    ['Pontes', 'une à deux par an le plus souvent, trois au plus' + r(1)],
    ['Sexe des petits', 'fixé par la température d’incubation : des mâles de 25 à 30 °C, des femelles à 33 ou 34 °C' + r(1)],
    ['Éclosions', 'de fin août à octobre, souvent après une pluie' + r(1)],
    ['Survie annuelle', '85 à 97 % chez l’adulte ; en Corse, 88 % chez l’immature et 52 % chez le juvénile' + r(1)],
    ['Longévité', 'plusieurs décennies ; le maximum en nature n’est pas établi' + r(1)]])}</div>
<div>${table('Milieu', null, [
    ['Habitat', 'mosaïques ni trop ouvertes ni trop fermées ; en Corse, surtout des chênes-lièges clairs entre oliveraies et pâtures' + r(8)],
    ['Altitude', 'jusqu’à 700 m en France' + r(8) + ', 1 300 m dans les Balkans' + r(1)],
    ['Domaine vital', 'un à deux hectares, environ moitié moins pour les mâles' + r(1)],
    ['Régime', 'surtout des plantes, parfois des invertébrés ou des charognes' + r(1)]])}
<figure class="cn-phe"><figcaption>Observations en Corse par mois <span>GBIF [5], n = ${n.toLocaleString('fr-FR')}</span></figcaption><div class="cn-bars" role="img" aria-label="Observations par mois : ${o.map((v, i) => `${MOIS[i]} ${v}`).join(', ')}">${o.map((v, i) => `<div class="cn-b" title="${MOIS[i]} : ${v} observation${v > 1 ? 's' : ''}"><i style="height:${Math.max(v ? 3 : 0, v / mx * 100)}%"></i><span>${MOIS[i][0].toUpperCase()}</span></div>`).join('')}</div></figure></div></div></section>

<section id="fx-st"><h3>Statut</h3>
<div class="fx-2"><div>${table('Listes rouges', null, [
    ['Monde', '<b class="fx-k q">NT</b> quasi menacée, évaluation de 2004' + r(11)],
    ['France, Corse comprise', '<b class="fx-k v">VU</b> vulnérable, critères B(1+2)ab(iii,v), en diminution, 2026' + r(8)],
    ['Population du Var', '<b class="fx-k e">EN</b> en danger, mêmes critères, en diminution, 2026' + r(8)],
    ['Corse', '<b class="fx-k v">VU</b> vulnérable, liste régionale de 2017' + r(10)]])}</div>
<div>${table('Protection', null, [
    ['France', 'espèce protégée, arrêté du 8 janvier 2021' + r(6)],
    ['Europe', 'directive Habitats, annexes II et IV ; convention de Berne, annexe II' + r(1)],
    ['Commerce', 'CITES, annexe II ; annexe A du règlement européen' + r(1)],
    ['Plan national d’actions', '2018–2027' + r(8)]])}</div></div>
<p><b>Menaces en France</b> : fermeture des milieux, incendies, défrichement, intensification agricole, prélèvement dans la nature, chiens et collisions routières${r(8)}.</p></section>

<section id="fx-so"><h3>Sources</h3><ol class="fx-src">${SOURCES.filter(s => cites.includes(s.n)).map(s => `<li id="fs${s.n}"><b>[${s.n}]</b> ${esc(s.t)}${s.u ? ` <a href="${s.u}" target="_blank" rel="noopener">${esc(s.u.replace('https://', ''))}</a>` : ''}</li>`).join('')}</ol></section>`;
}

let fait = false;
/** Remplit la page à la première ouverture, puis relie les écailles à leurs noms. */
export function ouvrir(box) {
  const corps = box.querySelector('#fx-c'); corps.scrollTop = 0; if (fait) return; fait = true; corps.innerHTML = typo(page()).replace('@@EU@@', carteEurope).replace('@@CO@@', carteCorse);
  corps.querySelectorAll('.fx-pl').forEach(pl => {
    let fixe = null; const svg = pl.querySelector('svg'), montre = t => { svg.classList.toggle('on', !!t); pl.querySelectorAll('[data-t]').forEach(e => e.classList.toggle('on', e.dataset.t === t)); };
    const choisir = t => { fixe = fixe === t ? null : t; montre(fixe); pl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === fixe))); };
    pl.querySelectorAll('[data-t]').forEach(e => { if (e.tagName === 'text') return; e.addEventListener('pointerenter', v => { if (v.pointerType === 'mouse') montre(e.dataset.t); }); e.addEventListener('pointerleave', v => { if (v.pointerType === 'mouse') montre(fixe); }); e.addEventListener('click', () => choisir(e.dataset.t)); });
  });
  // les renvois défilent dans la page, sans toucher à l'adresse
  box.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const q = document.getElementById(a.getAttribute('href').slice(1)); if (!q) return; q.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: q.tagName === 'LI' ? 'center' : 'start' }); corps.querySelectorAll('.vu').forEach(x => x.classList.remove('vu')); if (q.tagName === 'LI') q.classList.add('vu'); });
}
