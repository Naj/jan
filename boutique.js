// =====================================================================
// BOUTIQUE.JS — les étoiles gagnées s'échangent contre des accessoires 3D
// pour la mascotte. Fichier identique dans AIM et JAN ; les réglages de
// chaque application (prix, mascotte, phrases) sont dans index.html.
// Règle : le total d'étoiles gagnées n'est JAMAIS diminué. Les étoiles
// dépensées sont comptées à part, donc trophées, niveaux, île et badges
// ne bougent pas.
// =====================================================================
window.Boutique = (function () {
  const RAYONS = [
    ['tete', '🎩', 'Chapeaux'], ['yeux', '🕶️', 'Lunettes'], ['cou', '🧣', 'Cou et dos'], ['decor', '🫧', 'Décors'],
  ];
  // id, rayon, nom, dessin de secours (sans 3D), rang de prix
  const ARTICLES = [
    ['fete', 'tete', 'Le chapeau de fête', '🥳', 0], ['paille', 'tete', 'Le chapeau de paille', '👒', 1], ['toque', 'tete', 'La toque de chef', '🧑‍🍳', 2], ['helice', 'tete', 'La casquette à hélice', '🧢', 3],
    ['diplome', 'tete', 'Le chapeau de diplôme', '🎓', 4], ['magicien', 'tete', 'Le chapeau de magie', '🧙', 5], ['licorne', 'tete', 'La corne de licorne', '🦄', 6], ['couronne', 'tete', 'La couronne', '👑', 7],
    ['rondes', 'yeux', 'Les lunettes rondes', '👓', 0], ['soleil', 'yeux', 'Les lunettes de soleil', '🕶️', 1], ['coeur', 'yeux', 'Les lunettes cœur', '💗', 3], ['etoile', 'yeux', 'Les lunettes étoile', '🌟', 4], ['heros', 'yeux', 'Le masque de super-héros', '🦸', 5],
    ['noeud', 'cou', 'Le nœud papillon', '🎀', 0], ['echarpe', 'cou', 'L’écharpe rayée', '🧣', 1], ['collier', 'cou', 'Le collier de fleurs', '🌺', 2], ['cape', 'cou', 'La cape rouge', '🦸', 5], ['ailes', 'cou', 'Les ailes de papillon', '🦋', 6],
    ['bulles', 'decor', 'La pluie de bulles', '🫧', 2], ['petales', 'decor', 'Les pétales de fleurs', '🌸', 3], ['ballons', 'decor', 'Les ballons', '🎈', 4], ['neige', 'decor', 'La neige', '❄️', 5], ['planetes', 'decor', 'Les planètes', '🪐', 6], ['feux', 'decor', 'Le feu d’artifice', '🎆', 7],
  ].map(a => ({ id: a[0], rayon: a[1], nom: a[2], dessin: a[3], rang: a[4] }));
  const $ = id => document.getElementById(id), art = id => ARTICLES.find(a => a.id === id);
  const s = n => n > 1 ? 's' : '';
  let C, D, choix = null, rayon = 'tete';

  // ─── Sauvegarde ──────────────────────────────────────────────────────
  function lire() {
    let d = null; try { d = JSON.parse(localStorage.getItem(C.cle) || '{}'); } catch (e) {}
    d = d && typeof d === 'object' ? d : {};
    const own = [...new Set(Array.isArray(d.own) ? d.own : [])].filter(art), on = {};
    RAYONS.forEach(([r]) => { const a = d.on && art(d.on[r]); if (a && a.rayon === r && own.includes(a.id)) on[r] = a.id; });
    return { own, on, spent: Math.max(0, +d.spent || 0), vu: Math.max(0, +d.vu || 0) };
  }
  function garder() { try { localStorage.setItem(C.cle, JSON.stringify(D)); return true; } catch (e) { return false; } }
  const prix = a => C.prix[a.rang];
  const solde = () => Math.max(0, C.etoiles() - D.spent);
  const possede = a => D.own.includes(a.id);
  const moteur = () => window.AIM3D || window.JAN3D;
  const essai = () => choix && !possede(choix) ? Object.assign({}, D.on, { [choix.rayon]: choix.id }) : D.on;
  const v3 = (t, a, c, fb) => { const o = typeof a === 'string' ? a : JSON.stringify(a).replace(/"/g, '&quot;'); return `<span class="v3w ${c}"><canvas data-v3d="${t}" data-arg="${o}"></canvas><span class="fb3d">${fb}</span></span>`; };
  const scene = m => { const c = document.querySelector('#bqCabine canvas'); if (c && moteur()) moteur().send(c, m); };
  const dessins = () => C.mascotte[1] + RAYONS.map(([r]) => { const a = art(essai()[r]); return a ? a.dessin : ''; }).join('');

  // ─── Affichage ───────────────────────────────────────────────────────
  function pastille() { const n = ARTICLES.filter(a => !possede(a) && prix(a) <= solde()).length, b = $('navShop'); if (b) b.classList.toggle('bq-neuf', n > D.vu); return n; }
  function entete() {
    const n = solde(); $('bqSolde').textContent = n; $('bqSoldeTxt').textContent = `étoile${s(n)} à dépenser`;
    $('bqTotal').textContent = `${C.etoiles()} gagnée${s(C.etoiles())} en tout. ${C.rassure}`; $('bqCompte').textContent = `${D.own.length} / ${ARTICLES.length}`;
  }
  function bouton() {
    const b = $('bqAction'), a = choix; b.className = 'bq-action';
    if (!a) { $('bqNom').textContent = `Choisis un objet pour ${C.mascotte[0]}`; b.style.visibility = 'hidden'; return; }
    b.style.visibility = ''; $('bqNom').textContent = a.nom; const m = prix(a) - solde();
    if (possede(a)) { const mis = D.on[a.rayon] === a.id; b.textContent = mis ? 'Enlever' : '✨ Mettre'; b.classList.add(mis ? 'bq-off' : 'bq-on'); b.onclick = () => mettre(a); }
    else if (m <= 0) { b.textContent = `Acheter pour ${prix(a)} ⭐`; b.classList.add('bq-go'); b.onclick = () => acheter(a); }
    else { b.textContent = `Encore ${m} ⭐ : je m’exerce !`; b.classList.add('bq-off'); b.onclick = () => { C.son('tap'); C.accueil(); }; }
  }
  function etagere() {
    $('bqRayons').innerHTML = RAYONS.map(([r, e, n]) => `<button class="bq-rayon${r === rayon ? ' on' : ''}" aria-pressed="${r === rayon}" data-r="${r}"><span>${e}</span>${n}</button>`).join('');
    $('bqGrille').innerHTML = ARTICLES.filter(a => a.rayon === rayon).map(a => `<button class="bq-carte" data-a="${a.id}"><span class="bq-3d">${v3('acc', a.id, '', a.dessin)}</span><b>${a.nom}</b><small></small></button>`).join('');
    etats();
  }
  function etats() {
    document.querySelectorAll('.bq-carte').forEach(c => {
      const a = art(c.dataset.a), ok = possede(a), mis = D.on[a.rayon] === a.id;
      c.classList.toggle('a-moi', ok); c.classList.toggle('mis', mis); c.classList.toggle('choisi', choix === a); c.classList.toggle('cher', !ok && prix(a) > solde());
      c.querySelector('small').textContent = mis ? '✓ Porté' : ok ? 'À moi' : `${prix(a)} ⭐`;
    });
    const f = document.querySelector('#bqCabine .fb3d'); if (f) f.textContent = dessins();
  }
  function tout() { entete(); bouton(); etats(); pastille(); scene('tenue:' + JSON.stringify(essai())); }

  // ─── Actions ─────────────────────────────────────────────────────────
  function toucher(a) {
    if (possede(a)) { choix = a; mettre(a); return; }
    choix = a; tout(); scene('hello'); C.son('tap'); const m = prix(a) - solde();
    C.dire(`${a.nom}. ${prix(a)} étoiles.` + (m > 0 ? ` Il te manque ${m} étoile${s(m)}.` : ''));
  }
  function mettre(a) {
    if (D.on[a.rayon] === a.id) { delete D.on[a.rayon]; C.son('tap'); } else { D.on[a.rayon] = a.id; C.son('correct'); C.dire(a.nom); }
    garder(); if (moteur()) moteur().tenue(D.on); tout(); scene(D.on[a.rayon] ? 'joy' : 'hello');
  }
  function acheter(a) {
    if (possede(a) || prix(a) > solde()) return;
    const avant = JSON.stringify(D); D.own.push(a.id); D.spent += prix(a); D.on[a.rayon] = a.id;
    if (!garder()) { D = JSON.parse(avant); C.dire('Je n’arrive pas à enregistrer. Demande à un adulte.'); return; }
    if (moteur()) moteur().tenue(D.on); tout(); D.vu = pastille(); garder(); pastille(); scene('joy'); C.son('win'); C.fete(); C.dire(`Merci ! J’adore ! ${a.nom}, ça me va bien ?`);
    $('bqSolde').classList.remove('bq-pop'); void $('bqSolde').offsetWidth; $('bqSolde').classList.add('bq-pop');
    C.badges();
  }
  function ouvrir() {
    if (C.avant) C.avant(); choix = null; C.ecran('shopScreen'); window.scrollTo(0, 0);
    $('bqCabine').innerHTML = v3('cabine', D.on, '', dessins()); etagere(); entete(); bouton(); D.vu = pastille(); garder(); pastille();
  }
  function parents() {
    const e = $('bqParents'); if (!e) return; const n = D.own.length;
    e.innerHTML = `<b>🛍️ Boutique</b><br>${n} objet${s(n)} sur ${ARTICLES.length}, ${D.spent} étoile${s(D.spent)} dépensée${s(D.spent)}, ${solde()} à dépenser. Dépenser des étoiles ne fait perdre ni trophée, ni niveau, ni badge.`;
  }

  return {
    ouvrir, parents, solde, pastille,
    compte: () => D ? D.own.length : 0, total: ARTICLES.length,
    vider() { D = { own: [], on: {}, spent: 0, vu: 0 }; try { localStorage.removeItem(C.cle); } catch (e) {} if (moteur()) moteur().tenue({}); pastille(); },
    init(c) {
      C = c; D = lire();
      $('shopScreen').insertAdjacentHTML('beforeend', `<div class="bq-tete"><div class="bq-bourse"><span class="bq-etoile">⭐</span><b id="bqSolde">0</b><span id="bqSoldeTxt"></span></div><div class="bq-note" id="bqTotal"></div></div>
        <div class="bq-duo"><div class="bq-cabine"><div class="bq-scene" id="bqCabine"></div><div class="bq-nom" id="bqNom"></div><button class="bq-action" id="bqAction"></button></div>
        <div class="bq-magasin"><div class="bq-titre">🛍️ La boutique de ${c.mascotte[0]}<span id="bqCompte"></span></div><div class="bq-rayons" id="bqRayons"></div><div class="bq-grille" id="bqGrille"></div></div></div>`);
      $('shopScreen').addEventListener('click', e => {
        const r = e.target.closest('.bq-rayon'), k = e.target.closest('.bq-carte');
        if (r && r.dataset.r !== rayon) { rayon = r.dataset.r; C.son('tap'); etagere(); } else if (k) toucher(art(k.dataset.a));
      });
      const ecran = window.showScreen;
      window.showScreen = function (id) { const x = ecran.apply(this, arguments); const b = $('navShop'); if (b) b.classList.toggle('active', id === 'shopScreen'); if (id === 'shopScreen') $('navHome').classList.remove('active'); else { $('bqCabine').innerHTML = ''; $('bqGrille').innerHTML = ''; } pastille(); return x; };
      pastille();
    },
  };
})();
