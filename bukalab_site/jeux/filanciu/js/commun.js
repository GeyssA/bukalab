// Couche commune aux deux jeux de BukaLab, Cuppulata et Filanciu : barre du titre, passage d'un jeu à l'autre, mode triche.
// Le même fichier vit dans les deux dossiers (js/commun.js et commun.css) : à modifier des deux côtés à la fois.
const $ = s => document.querySelector(s), el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const G = ['1000', '1110', '1001', '1110'], MARQUE = `<svg viewBox="0 0 24 24" aria-hidden="true">${G.map((r, j) => [...r].map((v, i) => `<rect x="${i * 6 + .5}" y="${j * 6 + .5}" width="5" height="5" rx="1" opacity="${v === '1' ? 1 : .28}"/>`).join('')).join('')}<circle cx="12" cy="15" r="1.9"/></svg>`;
const JEUX = {
  cuppulata: { nom: 'Cuppulata', ou: 'Au ras du sol', q: 'Et au ras du sol ?', p: 'La même île, dans la peau d’une tortue d’Hermann.' },
  filanciu: { nom: 'Filanciu', ou: 'En plein ciel', q: 'Et vu d’en haut ?', p: 'La même île, dans les plumes d’un milan royal.' },
};
/** jeu : 'cuppulata' | 'filanciu' ; mois : noms des chapitres ; mot : petite phrase du panneau ; passer : texte du bouton ;
 *  etape() passe l'étape en cours ; aller(i) ouvre un chapitre ; vitesse(n) règle l'allure (1 ou 4) ; enJeu() dit si une partie tourne. */
export function commun({ jeu, mois, mot, passer, etape, aller, vitesse, enJeu }) {
  const autre = jeu === 'cuppulata' ? 'filanciu' : 'cuppulata', chez = new RegExp(`/jeux/${jeu}/`).test(location.pathname), hub = chez ? '../../#jeux' : 'https://bukalab.org/#jeux', lien = chez ? `../${autre}/` : `https://bukalab.org/jeux/${autre}/`, neuf = chez ? '' : ' target="_blank" rel="noopener"';
  const T = { n: 0, x: 1, vu: false };
  // barre du titre
  const onglet = k => `<img src="img/duo_${k}.webp" alt="" width="44" height="44"><span><b>${JEUX[k].nom}</b><small>${JEUX[k].ou}</small></span>`;
  $('#title').prepend(el(`<header class="bk"><a class="bk-l" href="${hub}"${chez ? '' : ' target="_blank" rel="noopener"'} aria-label="Retour à BukaLab, tous les jeux">${MARQUE}<span><b>buka</b>lab</span><em>Tous les jeux</em></a><nav class="bk-d" aria-label="Les deux jeux">${['cuppulata', 'filanciu'].map(k => k === jeu ? `<span aria-current="page">${onglet(k)}</span>` : `<a href="${lien}"${neuf}>${onglet(k)}</a>`).join('')}</nav></header>`));
  // panneau de triche : le même sur le titre et en pause
  const panneau = titre => {
    const p = el(`<aside class="tri" aria-label="Mode triche"${titre ? ' hidden' : ''}><h3>Mode triche</h3><p>${mot}</p><div class="tri-r"><button class="tri-x" role="switch" aria-checked="false"><kbd>X</kbd>Vitesse ×4</button>${titre ? '' : `<button class="tri-j"><kbd>J</kbd>${passer}</button>`}</div><p>Aller directement à</p><div class="tri-r tri-l">${mois.map((m, i) => `<button data-i="${i}">${m}</button>`).join('')}</div>${titre ? `<p class="tri-n"><span class="tri-k">Pendant la partie, touche X pour la vitesse, J pour passer${/tape/.test(passer) ? ' l’étape' : ' le mois'}. </span>Tout est aussi dans la pause.</p>` : ''}</aside>`);
    p.querySelector('.tri-x').onclick = () => fois(T.x > 1 ? 1 : 4); p.querySelector('.tri-j')?.addEventListener('click', saute); p.querySelector('.tri-l').onclick = e => { const b = e.target.closest('button'); if (b) { T.vu = true; aller(+b.dataset.i); } }; return p;
  };
  const surTitre = panneau(true); $('#title').append(surTitre); $('#pause').append(panneau(false));
  function fois(n) { T.x = n; if (n > 1) T.vu = true; document.querySelectorAll('.tri-x').forEach(b => b.setAttribute('aria-checked', n > 1)); vitesse(n); }
  function saute() { T.vu = true; T.n++; etape(); }
  // boutons du titre : le mode triche et les commandes s'ouvrent à la demande, l'image reste libre
  const cmd = $('#title .cmd, #title .keys'), bt = el('<button class="q" aria-expanded="false">Mode triche</button>'), bc = el('<button class="q" aria-expanded="false">Commandes</button>'), bascule = (b, x, v) => { x.hidden = !v; b.setAttribute('aria-expanded', !!v); };
  cmd.hidden = true; bt.onclick = () => bascule(bt, surTitre, surTitre.hidden); bc.onclick = () => { bascule(bc, cmd, cmd.hidden); if (!cmd.hidden) cmd.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; $('#title .row, #title .rg').append(bc, bt);
  const op = el('<button class="q">Passer ce mois</button>'); op.onclick = () => { T.vu = true; T.n++; passeMois(); }; $('#over .q').before(op); let passeMois = etape;
  // fin de partie : l'autre jeu, et l'aveu
  $('#end').append(el(`<a class="bk-a" href="${lien}"${neuf}><img src="img/duo_${autre}.webp" alt="" width="96" height="96"><span><b>${JEUX[autre].q}</b>${JEUX[autre].nom}. ${JEUX[autre].p}</span></a>`)); const aveu = el('<p class="tri-f" hidden></p>'); $('#end .row, #end .rg').before(aveu);
  return {
    /** Raccourcis X et J : rend vrai si la touche a servi. */
    touche(c) { if (!enJeu()) return false; if (c === 'KeyX') { fois(T.x > 1 ? 1 : 4); return true; } if (c === 'KeyJ') { saute(); return true; } return false; },
    /** Que faire quand on passe un mois après une défaite. */
    apresDefaite(f) { passeMois = f; }, ferme() { bascule(bt, surTitre, false); bascule(bc, cmd, false); }, raz() { T.n = 0; T.vu = T.x > 1; },
    fin() { aveu.hidden = !T.vu; aveu.textContent = T.n ? `Mode triche : ${T.n > 1 ? T.n + ' passages éclair' : 'un passage éclair'}. Cela reste entre nous.` : 'Mode triche utilisé. Cela reste entre nous.'; },
  };
}
