/* Night Ghost Games : les deux sites (principal et Store) partagent ce fichier. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* Où sommes-nous ? Site principal, Store, ou les deux dans la même page (aperçu). */
if (/^chenzen-games\./.test(location.hostname) && !/VortexGamesAppli/.test(navigator.userAgent)) location.replace('https://nightghost-games.pages.dev' + location.pathname + location.hash);   // l'adresse d'un jour
const chemin = location.pathname.match(/^(.*\/)Vortex-Games(-Store)?\//i);
const MODE = !chemin ? 'deux' : chemin[2] ? 'store' : 'main';
const RACINE = chemin ? location.origin + chemin[1] : BASE;
const SITES = { main: RACINE + 'Vortex-Games/', store: RACINE + 'Vortex-Games-Store/' };
const auStore = h => /^(store|jeu-)/.test(h);
const depart = MODE === 'store' ? 'store' : 'accueil';
const T = t => window.VG ? VG.t(t) : t;
const loc = () => window.VG ? VG.loc : 'fr-FR';
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const profil = () => MODE === 'deux' ? SITES.main + '#profil' : SITES.main + 'compte.html#profil';
const connexion = () => MODE === 'deux' ? profil() : SITES.main + 'compte.html?retour=' + encodeURIComponent(location.href) + '#connexion';
let notes = {}; // moyenne des avis par jeu
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const survol = matchMedia('(hover:hover)').matches;
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const par = id => JEUX.find(j => j.id === id);
const img = n => { const j = JEUX.find(x => x.seule && n.startsWith(x.id + '-')); return j ? j.seule : `img/${n}.webp`; };
const jour = d => new Date(d + 'T12:00').toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' });
const plat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const lire = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage bloqué */ } };
let favs = lire('vortex_favoris'), recents = lire('vortex_recents');
let parDate = [...JEUX].sort((a, b) => b.sortie.localeCompare(a.sortie));

/* ---------- morceaux ---------- */
/* Sur ordinateur, « Jouer » ouvre le jeu. Sur téléphone et dans l'application, on télécharge, et seulement depuis le Store. */
const APPLI = /VortexGamesAppli/.test(navigator.userAgent);
const android = /android|harmonyos/i.test(navigator.userAgent);
const ordi = !APPLI && !android && !/iphone|ipad|ipod|mobile/i.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ios = !APPLI && (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
const accueilIos = ios && navigator.standalone === true; // ouvert depuis l'écran d'accueil
const apk = f => SITES.main + 'android/' + f + '.apk';
const jouer = j => ordi ? `<a class="b" href="${j.url}" target="_blank" rel="noopener" data-joue="${j.id}">Jouer</a>`
  : ios ? `<a class="b" href="${j.url}" data-joue="${j.id}">${accueilIos ? 'Jouer' : 'Obtenir'}</a>`
  : !APKS[j.id] ? '<span class="dim">Bientôt à télécharger</span>'
  : `<a class="b" href="${apk(APKS[j.id][0])}" download data-apk data-joue="${j.id}">${ic('installe')}Télécharger</a>`;
/* Hors du Store : sur téléphone, un seul bouton, qui mène à la fiche du jeu */
const versJeu = j => ordi ? jouer(j) + `<a class="b b2" href="#jeu-${j.id}">Voir la fiche</a>` : `<a class="b" href="#jeu-${j.id}">Voir le jeu</a>`;
const coeur = j => `<button class="ico fav" type="button" data-fav="${j.id}" aria-pressed="${favs.includes(j.id)}" aria-label="${j.nom} dans les favoris">${ic('coeur')}</button>`;
const hero = (j, alt = '', prio) => `<img src="${img(j.id + '-hero')}" srcset="${img(j.id + '-hero-s')} 1280w, ${img(j.id + '-hero')} 2560w" sizes="100vw" style="object-position:${j.pos}" alt="${alt}" ${prio ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
const note = j => { const x = notes[j.slug]; return x && x.avis ? ` <span class="et">★</span> ${Number(x.moyenne).toLocaleString(loc(), { minimumFractionDigits: 1 })}` : ''; };
const carte = j => `<article class="c" data-c="${j.id}"><span class="v"><img src="${img(j.id + '-poster')}" alt="" loading="lazy"></span>${coeur(j)}<h3><a href="#jeu-${j.id}">${j.nom}</a></h3><p><span>${j.genre}</span><span data-note="${j.slug}">${note(j)}</span></p></article>`;
const rangee = (t, l, id) => `<section class="rang w"><div class="tete"><h2>${t}</h2><div class="fl"><button class="ico" data-r="${id}" data-s="-1" aria-label="${t} : précédents" style="display:inline-grid">${ic('gauche')}</button><button class="ico" data-r="${id}" data-s="1" aria-label="${t} : suivants" style="display:inline-grid">${ic('droite')}</button></div></div><div class="rail" id="r-${id}">${l.map(carte).join('')}</div></section>`;
const actu = a => `<a class="ac" href="#actu-${a.id}"><span class="cad"><img src="${img(a.img)}" alt="" loading="lazy"></span><time datetime="${a.date}">${jour(a.date)}</time><h3>${a.titre}</h3><p>${a.chapo}</p></a>`;
const vide = (t, p, b) => `<div class="vide"><h2>${t}</h2><p>${p}</p>${b}</div>`;

/* ---------- pages du site principal ---------- */
const UNE = ['gravolt', 'petit-roi', 'hillrush', 'nuit', 'headclash'];
const ENVIES = [
  ['Rouler tête en bas', 'gravolt', 'Un seul bouton, des saltos et des rails aimantés.'],
  ['Défendre un petit roi', 'petit-roi', 'Il tire tout seul. Toi, tu ramasses l’or et tu bâtis les tours.'],
  ['Rouler', 'nfs', 'En montagne, dans le désert ou en pleine ville.'],
  ['Dompter les collines', 'hillrush', 'Quatorze véhicules, et gare au tonneau.'],
  ['Fuir la police', 'cavale', 'Seize voitures pour leur échapper.'],
  ['Être le dernier debout', 'stormdrop', 'Une île, une tempête, 50 ou 100 joueurs contrôlés par le jeu.'],
  ['Bâtir un empire', 'crown', 'Pierre après pierre, jusqu’au niveau 15.'],
  ['Survivre aux vagues', 'defense', 'Place tes tours et protège ton château des monstres.'],
  ['Tenir jusqu’à l’aube', 'nuit', 'Dix minutes au milieu des monstres, une arme de plus à chaque niveau.'],
  ['Marquer de la tête', 'headclash', 'Une minute de match, des super tirs et un ami à battre.'],
  ['Mettre le roi échec et mat', 'echecs', 'Des échecs en 3D, sur cinq plateaux.']
];
const P = {
  accueil: () => { const une = UNE.filter(par), envies = ENVIES.filter(e => par(e[1])), film = par('nfs'); return `
  <section class="une" id="une">${une.map((id, n) => `<div class="im ${n ? '' : 'on'}">${hero(par(id), '', !n)}</div>`).join('')}
    <div class="w"><h1>${ordi || ios ? 'Des jeux à lancer tout de suite' : 'Des jeux gratuits à télécharger'}</h1>
      <div class="act"><a class="b" href="#store">Découvrir les jeux</a><button class="b b2 inst" type="button" data-installe>${ic('installe')}Installer l’application</button></div>
      <div class="choix">${une.map((id, n) => `<button type="button" class="${n ? '' : 'on'}"><i></i><span>${par(id).nom}<small>${par(id).genre}</small></span></button>`).join('')}</div></div></section>
  <section class="sec w envies"><div><h2>Tu as envie de quoi ?</h2><ul>${envies.map((e, n) => `<li><button type="button" data-envie="${n}" class="${n ? '' : 'on'}"><b>${e[0]}</b><span><em>${e[2]}</em></span></button></li>`).join('')}</ul></div>
    <div class="scene">${envies.map((e, n) => { const j = par(e[1]); return `<a href="#jeu-${j.id}" class="${n ? '' : 'on'}" ${n ? 'tabindex="-1"' : ''}><img src="${img(j.id + '-hero-s')}" style="object-position:${j.pos}" alt="" loading="lazy"><span><b>${j.nom}</b><em class="ln" style="font-style:normal">Voir le jeu</em></span></a>`; }).join('')}</div></section>
  ${!film ? '' : `<section class="film"><video src="video/nfs.mp4" poster="${img('nfs-2')}" muted loop playsinline preload="none" data-auto aria-label="Extrait de NFS Dubai Ultimate"></video>
    <div class="w"><h2 style="max-width:14ch">Prends la route avec NFS Dubai Ultimate</h2><p>Forêt, désert et montagne enneigée sur une seule carte, sans écran de chargement entre les deux. Choisis une planque et pars.</p><div class="acts">${versJeu(par('nfs'))}</div></div></section>`}
  <section class="sec w"><div class="tete"><h2>Quoi de neuf</h2><a class="ln" href="#actus">Toutes les actualités</a></div>
    <div class="news"><a class="gr" href="#actu-${ACTUS[0].id}"><span class="cad"><img src="${img(ACTUS[0].img)}" alt="" loading="lazy"></span><time datetime="${ACTUS[0].date}">${jour(ACTUS[0].date)}</time><h3>${ACTUS[0].titre}</h3><p>${ACTUS[0].chapo}</p></a>
    <ul class="ps">${ACTUS.slice(1, 5).map(a => `<li><a href="#actu-${a.id}"><span class="cad"><img src="${img(a.img)}" alt="" loading="lazy"></span><span><time datetime="${a.date}">${jour(a.date)}</time><h3>${a.titre}</h3></span></a></li>`).join('')}</ul></div></section>
  <section class="pont sec"><div class="w"><div><h2>Tous les jeux sont dans le Store</h2><p>Trie par genre, regarde un extrait, garde tes favoris de côté. Tout est gratuit et rien ne s’achète.</p><a class="b" href="#store">Ouvrir le Store</a></div>
    <div class="eventail">${['cavale', 'echecs', 'petit-roi', 'crown'].filter(par).map(i => `<a href="#jeu-${i}" aria-label="${par(i).nom}"><img src="${img(i + '-poster')}" alt="" loading="lazy"></a>`).join('')}</div></div></section>
  <section class="sec w" style="padding-bottom:0"><div class="faits">${ordi ? '<div><h3>Rien à installer</h3><p>Le jeu s’ouvre dans un nouvel onglet. Pas de lanceur, pas de mise à jour à attendre.</p></div><div><h3>Sur téléphone aussi</h3><p>Sur Android, chaque jeu se télécharge comme une application et marche sans internet.</p></div>' : ios ? '<div><h3>Un jeu, une icône</h3><p>Appuie sur « Obtenir » : le jeu s’ouvre tout de suite. Tu peux ensuite l’ajouter à ton écran d’accueil. <a class="ln" href="#store">Ouvrir le Store</a></p></div><div><h3>Toujours à jour</h3><p>Quand un jeu change, tu as la nouvelle version en le rouvrant.</p></div>' : '<div><h3>Un jeu, une application</h3><p>Tu télécharges celui qui te plaît. Il a son icône et s’ouvre en plein écran. <a class="ln" href="#store">Ouvrir le Store</a></p></div><div><h3>Même sans internet</h3><p>Une fois le jeu téléchargé, tu peux jouer hors ligne. Seul Galactic Casino a besoin du réseau.</p></div>'}<div><h3>Un seul compte</h3><p>Il garde ta progression d’un appareil à l’autre. Sans compte, tu peux jouer quand même. <a class="ln" href="#compte">En savoir plus</a></p></div></div></section>`; },

  actus: () => `<div class="titre w"><h1>Actualités</h1></div><div class="w"><a class="gr" href="#actu-${ACTUS[0].id}" style="display:block;margin-bottom:54px"><span class="cad"><img src="${img(ACTUS[0].img)}" alt="" style="aspect-ratio:21/9"></span><time datetime="${ACTUS[0].date}">${jour(ACTUS[0].date)}</time><h2>${ACTUS[0].titre}</h2><p>${ACTUS[0].chapo}</p></a><h2 class="sr">Actualités plus anciennes</h2><div class="acs">${ACTUS.slice(1).map(actu).join('')}</div></div>`,

  actu: id => { const a = ACTUS.find(x => x.id === id); if (!a) return P.perdu(); const j = a.jeu && par(a.jeu); return `<img class="couv" src="${img(a.img)}" alt=""><article class="w"><div class="article" style="padding-top:44px"><time datetime="${a.date}">${jour(a.date)}</time><h1 style="font-size:clamp(32px,4.4vw,56px);margin:8px 0 0">${a.titre}</h1><p style="font-weight:560">${a.chapo}</p>${a.corps.map(p => `<p>${p}</p>`).join('')}<div class="acts" style="margin-top:32px">${j ? versJeu(j) : '<a class="b" href="#store">Ouvrir le Store</a>'}</div></div></article><section class="sec w" style="padding-bottom:0"><div class="tete"><h2>À lire ensuite</h2><a class="ln" href="#actus">Toutes les actualités</a></div><div class="acs">${ACTUS.filter(x => x !== a).slice(0, 3).map(actu).join('')}</div></section>`; },

  apropos: () => `<div class="titre w"><h1>Night Ghost Games, c’est un petit projet avec de vrais jeux</h1></div><div class="w"><div class="duo"><h2>Jouer d’abord, le reste après</h2><div><p>Night Ghost Games est un projet indépendant. Ici, pas de grande équipe ni de budget : des idées de jeux qui deviennent jouables, puis qui s’améliorent mise à jour après mise à jour.</p><p>Chaque jeu se télécharge sur Android comme une application. Il se met ensuite à jour tout seul, donc une nouvelle idée arrive vite chez toi.</p><p>Tous sont gratuits. Il n’y a rien à acheter, y compris dans Galactic Casino, où les crédits sont virtuels.</p></div></div></div>
    <section class="sec w"><div class="tete"><h2>Treize jeux depuis octobre 2026</h2></div><div class="frise" tabindex="0" aria-label="Dates d’arrivée des jeux">${[...parDate].reverse().map(j => `<a href="#jeu-${j.id}"><img src="${img(j.id + '-poster')}" alt="" loading="lazy"><time datetime="${j.sortie}">${jour(j.sortie)}</time><h3>${j.nom}</h3></a>`).join('')}</div></section>
    <section class="film"><video src="video/crown.mp4" poster="${img('crown-2')}" muted loop playsinline preload="none" data-auto aria-label="Extrait de Crown & Stone"></video><div class="w"><h2 style="max-width:15ch">Un jeu n’est jamais vraiment fini</h2><p>Crown & Stone a changé d’hôtels de ville, de décor et d’interface en deux jours. Chaque changement important est raconté dans les actualités.</p><a class="b" href="#actus">Lire les actualités</a></div></section>`,

  aide: () => `<div class="titre w"><h1>Aide</h1><p>Les réponses courtes aux questions qui reviennent.</p></div><div class="w"><div class="duo"><h2>Questions fréquentes</h2><div>${[
    ['Comment lancer un jeu ?', ios ? 'Appuie sur « Obtenir » : le jeu s’ouvre. Pour avoir son icône, appuie sur Partager, puis « Sur l’écran d’accueil ».' : 'Sur ordinateur, appuie sur « Jouer » : le jeu s’ouvre dans un nouvel onglet. Sur Android, appuie sur « Télécharger », puis ouvre le fichier pour l’installer. La première fois, ton téléphone te demande d’autoriser l’installation.'],
    ['Est-ce vraiment gratuit ?', 'Oui. Il n’y a ni achat, ni abonnement. Les crédits de Galactic Casino sont virtuels et ne s’échangent pas contre de l’argent.'],
    ['Faut-il un compte ?', 'Non pour jouer. Oui pour garder ta progression après avoir fermé le jeu, retrouver tes parties sur un autre appareil ou laisser un avis.'],
    ['Quels jeux se jouent au doigt ?', JEUX.filter(j => j.tel).map(j => j.nom).join(', ') + '. <span>Plusieurs restent affichés en paysage, même si tu tiens le téléphone droit.</span>'],
    ['Le jeu rame, que faire ?', 'Ferme les autres applications, branche le téléphone et baisse la qualité dans les réglages du jeu quand elle existe.'],
    ['J’ai oublié mon mot de passe', 'Ouvre la page de connexion et choisis « Mot de passe oublié ? ». Tu recevras un e-mail pour en créer un nouveau.']
  ].map(q => `<details><summary>${q[0]}</summary><div>${q[1]}</div></details>`).join('')}</div></div>
    <div class="duo" style="margin-top:clamp(48px,7vw,100px)"><h2>Commandes de chaque jeu</h2><div>${JEUX.map(j => `<details><summary>${j.nom}</summary><div style="max-width:none">${touches(j)}</div></details>`).join('')}</div></div></div>`,


  compte: () => `<div class="titre w"><h1>Ton compte Night Ghost Games</h1><p>Un compte suffit pour tous les jeux.</p>${Compte.qui ? `<a class="b gros" href="${profil()}">Ouvrir mon profil</a>` : `<a class="b gros" href="${connexion()}" ${MODE === 'deux' ? 'target="_blank" rel="noopener"' : ''}>Se connecter ou créer un compte</a>`}</div><div class="w"><div class="duo"><div><img src="${img('crown-poster')}" alt="" style="width:100%;aspect-ratio:4/4.4;object-fit:cover"></div><div style="align-self:center"><h2 style="margin-bottom:18px">Ce qu’il garde pour toi</h2><ul class="pts" style="grid-template-columns:1fr"><li>Ta progression, d’un appareil à l’autre</li><li>Tes jeux favoris</li><li>Tes notes et tes commentaires</li><li>Ton profil, avec ta photo et tes succès</li></ul></div></div></div>`,

  confidentialite: () => `<div class="titre w"><h1>Confidentialité</h1></div><div class="w"><div class="article" style="padding-bottom:10px"><h2>Sans compte</h2><p>Tu peux jouer sans donner aucune information. Les favoris et les jeux récents de ce site restent dans ton navigateur.</p><h2 style="margin-top:44px">Avec un compte</h2><p>Sont enregistrés : ton adresse e-mail, ton pseudo, ta photo si tu en ajoutes une, tes favoris, tes avis et ta progression dans les jeux.</p><p>Ton pseudo est visible des autres joueurs sur tes avis et dans les classements. Ton adresse e-mail ne l’est pas.</p><h2 style="margin-top:44px">Tout effacer</h2><p>La page Profil contient un bouton pour supprimer ton compte.</p></div></div>`,

  perdu: () => `<div class="w" style="padding-top:80px">${vide('Cette page n’existe pas', 'Le lien est peut-être ancien. Les jeux, eux, n’ont pas bougé.', '<div class="acts"><a class="b" href="#store">Ouvrir le Store</a><a class="b b2" href="#accueil">Aller à l’accueil</a></div>')}</div>`,

  /* ---------- pages du Store ---------- */
  store: () => `<h1 class="sr" style="position:absolute;clip-path:inset(50%);height:1px;overflow:hidden">Night Ghost Games Store</h1><section class="w vit" id="vit"><div class="ecran">${VIT.map((j, n) => `<div class="d ${n ? '' : 'on'}">${hero(j, '', !n)}<div class="tx"><h2 class="t">${j.nom}</h2><p>${j.court}</p><div class="acts">${jouer(j)}<a class="b b2" href="#jeu-${j.id}">Voir la fiche</a>${coeur(j)}</div></div></div>`).join('')}</div>
    <div class="liste">${VIT.map((j, n) => `<button type="button" class="${n ? '' : 'on'}"><i></i><img src="${img(j.id + '-poster')}" alt=""><span>${j.nom}</span></button>`).join('')}</div></section>
    ${recents.some(par) ? rangee(ordi || ios ? 'Reprendre' : 'Récents', recents.map(par).filter(Boolean), 'rec') : ''}
    ${rangee('Derniers arrivés', parDate, 'new')}
    <section class="paire w"><a href="#jeu-stormdrop"><img src="${img('stormdrop-5')}" alt="" loading="lazy"><span><b>StormDrop a une nouvelle île</b>Rivière, cascade et grotte cachée</span></a><a href="#jeu-echecs"><img src="${img('echecs-1')}" alt="" loading="lazy"><span><b>Rencontre la licorne</b>La pièce en plus des Échecs à trois dimensions</span></a></section>
    ${rangee('Se jouent au doigt', JEUX.filter(j => j.tel), 'tel')}
    ${rangee('Pour les stratèges', ['petit-roi', 'crown', 'defense', 'echecs', 'survival'].map(par).filter(Boolean), 'str')}
    <section class="w" style="padding-top:60px"><a class="b b2" href="#store-parcourir">Parcourir tous les jeux</a></section>`,

  'store-parcourir': () => `<div class="w"><h1 style="font-size:clamp(30px,3.6vw,46px);padding:36px 0 10px">Parcourir</h1><div class="parc"><div><div class="outils"><span id="nb" role="status"></span><label>Trier par <select id="tri"><option value="new">Plus récents</option><option value="maj">Dernière mise à jour</option><option value="az">Nom, de A à Z</option></select></label></div><div class="gl" id="gl"></div></div>
    <aside class="filtres" aria-label="Filtres"><form id="ff">${[['Genre', 'famille', [...new Set(JEUX.map(j => j.famille))].sort((a, b) => a.localeCompare(b, 'fr'))], ['Affichage', 'dim', ['2D', '3D']]].map(([t, k, v]) => `<fieldset><legend>${t}</legend>${v.map(x => `<label><input type="checkbox" id="f-${plat(x)}" name="${k}" value="${x}" ${filtre[k].has(x) ? 'checked' : ''}>${x}<small>${JEUX.filter(j => va(j, k, x)).length}</small></label>`).join('')}</fieldset>`).join('')}</form></aside></div></div>`,

  'store-bibliotheque': () => { const f = favs.map(par).filter(Boolean), r = recents.map(par).filter(Boolean); return `<div class="w"><h1 style="font-size:clamp(30px,3.6vw,46px);padding:36px 0 26px">Bibliothèque</h1>${!f.length && !r.length ? vide('Rien ici pour l’instant', 'Appuie sur le cœur d’un jeu pour le garder ici. Les jeux que tu ouvres s’ajoutent tout seuls.', '<a class="b" href="#store-parcourir">Parcourir les jeux</a>') : ''}${f.length ? `<h2 style="font-size:24px;margin-bottom:18px">Favoris</h2><div class="gl">${f.map(carte).join('')}</div>` : ''}${r.length ? `<h2 style="font-size:24px;margin:${f.length ? 56 : 0}px 0 18px">Récents</h2><div class="gl">${r.map(carte).join('')}</div>` : ''}${f.length || r.length ? `<p class="dim" style="margin-top:40px">${Compte.qui ? 'Tes favoris sont gardés dans ton compte.' : 'Cette liste est gardée dans ce navigateur. Connecte-toi pour la retrouver partout.'}</p>` : ''}</div>`; },

  jeu: id => { const j = JEUX.find(x => x.id === id || x.slug === id); if (!j) return P.perdu();
    const n = ACTUS.filter(a => a.jeu === j.id), sim = [...JEUX.filter(x => x !== j && x.famille === j.famille), ...JEUX.filter(x => x !== j && x.famille !== j.famille && x.dim === j.dim)].slice(0, 6);
    return `<div class="fi" style="--teinte:${j.teinte}"><div class="w"><a class="ret" href="#store">${ic('gauche')}Store</a><h1>${j.nom}</h1><div class="fic"><div>
      <button class="gm" id="gm" type="button" aria-label="Agrandir la capture" style="view-transition-name:affiche"></button><div class="gt" id="gt"></div>
      <div class="desc">${j.texte.map(p => `<p>${p}</p>`).join('')}<h2>Dans le jeu</h2><ul class="pts">${j.points.map(p => `<li>${p}</li>`).join('')}</ul><h2>Commandes</h2>${touches(j)}
      <h2>Avis des joueurs</h2><div id="avis"><p class="dim">Chargement des avis</p></div>
      ${n.length ? `<h2>Actualités du jeu</h2><ul class="ps">${n.map(a => `<li><a href="#actu-${a.id}"><span class="cad"><img src="${img(a.img)}" alt="" loading="lazy"></span><span><time datetime="${a.date}">${jour(a.date)}</time><h3>${a.titre}</h3></span></a></li>`).join('')}</ul>` : ''}</div></div>
      <aside class="cote" id="cote"><img src="${img(j.id + '-hero-s')}" style="object-position:${j.pos}" alt=""><div class="pr">Gratuit</div>${jouer(j)}<button class="b b2" type="button" data-fav="${j.id}" data-txt aria-pressed="${favs.includes(j.id)}">${favs.includes(j.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}</button>
      <table><tbody><tr><td>Genre</td><td>${j.genre}</td></tr><tr><td>Affichage</td><td>${j.dim}</td></tr><tr><td>Appareils</td><td>${j.tel ? 'Ordinateur et Android' : 'Ordinateur, ou Android avec manette ou clavier'}</td></tr>${ordi || ios || !APKS[j.id] ? '' : `<tr><td>Taille</td><td>${APKS[j.id][1]} Mo</td></tr>`}<tr><td>Arrivé le</td><td>${jour(j.sortie)}</td></tr><tr><td>Mis à jour le</td><td>${jour(j.maj)}</td></tr></tbody></table></aside></div></div>
      ${rangee('Dans le même esprit', sim, 'sim')}</div><div class="colle" id="colle"><b>${j.nom}</b>${jouer(j)}</div>`; }
};
let VIT = ['gravolt', 'petit-roi', 'hillrush', 'nuit', 'headclash', 'nfs'].map(par).filter(Boolean);
const filtre = { famille: new Set, dim: new Set, app: new Set };
const va = (j, k, x) => k === 'app' ? (x === 'Téléphone' ? j.tel : true) : j[k] === x;
function touches(j) { return `<table><tbody>${j.touches.map(t => `<tr><td>${t[0]}</td><td>${t[1]}</td></tr>`).join('')}${j.tel && j.touchesTel ? `<tr><td>Sur téléphone</td><td>${j.touchesTel}</td></tr>` : ''}</tbody></table>`; }

/* ---------- barre, onglets, pied ---------- */
const MENU = { main: [['actus', 'Actualités', 'journal'], ['apropos', 'À propos', 0], ['aide', 'Aide', 'aide']], store: [['store', 'Découvrir', 'sac'], ['store-parcourir', 'Parcourir', 'grille'], ['store-bibliotheque', 'Bibliothèque', 'livres']] };
function cadre(site, ici) {
  const st = site === 'store', cur = h => h === ici ? 'aria-current="page"' : '';
  if (document.body.dataset.site !== site || !$('#bar').innerHTML) {
    document.body.dataset.site = site;
    $('#bar').innerHTML = `<div><a class="logo" href="#${st ? 'store' : 'accueil'}">${ic('logo')}<span>Night Ghost<b class="mot-games${st ? ' en-store' : ''}"> Games</b>${st ? ' <em>Store</em>' : ''}</span></a><nav class="nav" aria-label="Menu principal"><i></i>${MENU[site].map(m => `<a href="#${m[0]}">${m[1]}</a>`).join('')}</nav><button class="cherche" type="button" id="ouvre" aria-label="Rechercher">${ic('loupe')}<span>Rechercher</span></button>${st ? '' : `<button class="ico inst" type="button" data-installe aria-label="Installer l’application" title="Installer l’application">${ic('installe')}</button>`}<div class="lang"><button id="lang-btn" class="ico" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="Langue">${ic('globe')}</button><div id="lang-menu" role="menu" hidden></div></div><a class="ico" id="moi" href="#compte" aria-label="Compte">${ic('profil')}</a><a class="b ${st ? 'b2' : ''}" href="#${st ? 'accueil' : 'store'}">${st ? 'Night Ghost Games' : 'Ouvrir le Store'}</a></div>`;
    $('#ouvre').onclick = ouvrir; if (window.VG) VG.menu(); moi();
    const t = st ? [...MENU.store, ['accueil', 'Night Ghost', 'maison']] : [['accueil', 'Accueil', 'maison'], ...MENU.main.filter(m => m[2]), ['store', 'Store', 'sac']];
    $('#tabs').innerHTML = t.map(m => `<a href="#${m[0]}">${ic(m[2])}${m[1]}</a>`).join('');
  }
  $$('.nav a,.tabs a').forEach(a => a.getAttribute('href') === '#' + ici ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  trait($('.nav [aria-current]'));
}
function trait(a) { const i = $('.nav i'); if (!i) return; i.style.width = a ? a.offsetWidth - 28 + 'px' : 0; if (a) i.style.transform = `translateX(${a.offsetLeft + 14}px)`; }
$('#bar').addEventListener('pointerover', e => { const a = e.target.closest('.nav a'); if (a) trait(a); });
$('#bar').addEventListener('pointerleave', () => trait($('.nav [aria-current]')));
const li = l => `<ul>${l.map(x => `<li><a href="#${x[0]}">${x[1]}</a></li>`).join('')}</ul>`;
$('#pied').innerHTML = `<div class="w"><div class="cols"><div><a class="logo" href="#accueil">${ic('logo')}Night Ghost Games</a><p>Des jeux gratuits sur ordinateur et Android.</p></div>
  <div><h3>Jeux</h3>${li(JEUX.slice(0, 4).map(j => ['jeu-' + j.id, j.nom]))}</div><div><h3>Encore des jeux</h3>${li(JEUX.slice(4).map(j => ['jeu-' + j.id, j.nom]))}</div>
  <div><h3>Store</h3>${li([['store', 'Découvrir'], ['store-parcourir', 'Parcourir'], ['store-bibliotheque', 'Bibliothèque']])}</div><div><h3>Night Ghost Games</h3>${li([['apropos', 'À propos'], ['actus', 'Actualités'], ['aide', 'Aide'], ['compte', 'Compte']])}</div></div>
  <div class="bas"><span>© ${new Date().getFullYear()} Night Ghost Games</span><a href="#confidentialite">Confidentialité</a><button type="button" class="inst" data-installe>Installer l’application</button><button type="button" id="remonte">Revenir en haut</button></div></div>`;
$('#remonte').onclick = () => scrollTo({ top: 0, behavior: calme ? 'auto' : 'smooth' });

/* ---------- navigation ---------- */
let stop = [];
function dessine() {
  let h = location.hash.slice(1) || depart, m;
  if (h === 'jeux' || h === 'telecharger') h = 'store'; // anciens onglets : tout est dans le Store
  if (MODE !== 'deux' && (MODE === 'store') !== auStore(h) && (auStore(h) || /^(accueil|actus|actu-.+|apropos|aide|compte|confidentialite)$/.test(h))) { location.replace(SITES[auStore(h) ? 'store' : 'main'] + '#' + h); return; }
  stop.forEach(f => f()); stop = [];
  let nom = h, arg;
  if (m = h.match(/^(jeu|actu)-(.+)$/)) [, nom, arg] = m;
  if (!P[nom]) nom = 'perdu';
  const site = nom === 'jeu' || nom.startsWith('store') || (nom === 'perdu' && MODE === 'store') ? 'store' : 'main';
  $('#contenu').innerHTML = P[nom](arg);
  cadre(site, nom === 'jeu' ? 'store' : nom === 'actu' ? 'actus' : nom);
  const t = $('#contenu h1') || $('#contenu h2');
  document.title = nom === 'accueil' ? 'Night Ghost Games' : (nom === 'store' ? 'Night Ghost Games Store' : T(t.textContent) + ' – Night Ghost Games');
  liens(); haut(); demarre(nom, arg);
}
// sur les vrais sites, un lien vers l'autre partie devient une vraie adresse
function liens() { if (MODE !== 'deux') $$('a[href^="#"]').forEach(a => { const h = a.getAttribute('href').slice(1); if (h !== 'contenu' && (MODE === 'store') !== auStore(h)) a.href = SITES[auStore(h) ? 'store' : 'main'] + '#' + h; }); }
const pos = {}; let avant = null, retour = false;
addEventListener('popstate', () => { retour = true; });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
function va2() {
  const cle = location.hash;
  if (avant !== null) pos[avant] = va2.y;
  const y = retour ? pos[cle] || 0 : 0; retour = false; avant = cle;
  const fin = () => { dessine(); scrollTo({ top: y, behavior: 'instant' }); haut(); };
  if (document.startViewTransition && !calme && va2.clic) document.startViewTransition(fin); else fin();
  va2.clic = 0;
  $('#contenu').focus({ preventScroll: true });
}
addEventListener('hashchange', va2);
addEventListener('scroll', () => { va2.y = scrollY; haut(); }, { passive: true });
function haut() { const h = location.hash.slice(1) || depart; $('#bar').classList.toggle('haut', scrollY < 40 && h === 'accueil'); const c = $('#colle'), k = $('#cote .b'); if (c && k) { const r = k.getBoundingClientRect(); c.classList.toggle('on', r.bottom < 60 || r.top > innerHeight - 70); }; }

document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (a) {
    if (a.id === 'skip') { e.preventDefault(); $('#contenu').focus(); return; }
    retour = false; va2.clic = 1; $('#cherche').open && $('#cherche').close();
    if (a.getAttribute('href').startsWith('#jeu-')) { // la carte cliquée s'agrandit et devient le grand visuel
      const im = (a.closest('.c') || a).querySelector('img'), g = $('#gm'); if (g) g.style.viewTransitionName = '';
      if (im) im.style.viewTransitionName = 'affiche';
    }
    setTimeout(() => { retour = false; }, 0);
  }
  const f = e.target.closest('[data-fav]');
  if (f) { const id = f.dataset.fav, on = !favs.includes(id); favs = on ? [id, ...favs] : favs.filter(x => x !== id); if (!Compte.qui) ecrire('vortex_favoris', favs);
    else Compte.favori(par(id).slug, on).then(ok => { if (!ok) { favs = on ? favs.filter(x => x !== id) : [id, ...favs]; peintFavs(); dire('Impossible d’enregistrer le favori. Réessaie.'); } });
    peintFavs();
    dire(on ? `${par(id).nom} est dans ta bibliothèque` : `${par(id).nom} est retiré des favoris`);
    if (location.hash === '#store-bibliotheque') dessine(); }
  const p = e.target.closest('[data-joue]');
  if (p) { recents = [p.dataset.joue, ...recents.filter(x => x !== p.dataset.joue)].slice(0, 8); ecrire('vortex_recents', recents); }
  const r = e.target.closest('[data-r]');
  if (r) { const l = $('#r-' + r.dataset.r); l.scrollBy({ left: r.dataset.s * l.clientWidth * .8, behavior: calme ? 'auto' : 'smooth' }); }
});
let tt; function dire(t, d = 2400) { const o = $('#toast'); o.textContent = t; o.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => o.classList.remove('on'), d); }

/* ---------- vie des pages ---------- */
function defile(vues, boutons) { // le fondu suit la barre de progression
  let n = 0; const met = k => { n = k; [vues, boutons].forEach(l => l.forEach((x, i) => x.classList.toggle('on', i === k))); };
  boutons.forEach((b, i) => { b.onclick = () => met(i); $('i', b).addEventListener('animationend', () => met((n + 1) % vues.length)); });
}
function demarre(nom, arg) {
  if (nom === 'accueil') {
    defile($$('.une .im'), $$('.choix button'));
    const s = $$('.scene>a'), b = $$('[data-envie]');
    b.forEach((x, i) => { const f = () => { if (x.classList.contains('on')) return; s.forEach((y, k) => { y.classList.toggle('av', y.classList.contains('on')); y.classList.toggle('on', k === i); y.tabIndex = k === i ? 0 : -1; }); b.forEach(y => y.classList.toggle('on', y === x)); }; x.onclick = f; if (survol) x.onpointerenter = f; });
  }
  if (nom === 'store') defile($$('.ecran .d'), $$('.liste button'));
  if (nom === 'store-parcourir') {
    const g = () => { const l = JEUX.filter(j => Object.keys(filtre).every(k => !filtre[k].size || [...filtre[k]].some(x => va(j, k, x)))), t = $('#tri').value;
      l.sort((a, b) => t === 'az' ? a.nom.localeCompare(b.nom, 'fr') : b[t === 'maj' ? 'maj' : 'sortie'].localeCompare(a[t === 'maj' ? 'maj' : 'sortie']));
      $('#nb').textContent = l.length > 1 ? l.length + ' jeux' : l.length + ' jeu'; $('#gl').style.display = l.length ? '' : 'block';
      $('#gl').innerHTML = l.length ? l.map(carte).join('') : vide('Aucun jeu avec ces filtres', 'Retire un filtre pour élargir la liste.', '<button class="b" type="button" id="raz">Tout afficher</button>');
      if ($('#raz')) $('#raz').onclick = () => { Object.values(filtre).forEach(s => s.clear()); $$('#ff input').forEach(i => { i.checked = false; }); g(); }; cartes(); };
    $('#ff').onchange = e => { const s = filtre[e.target.name]; e.target.checked ? s.add(e.target.value) : s.delete(e.target.value); g(); }; $('#tri').onchange = g; g();
  }
  if (nom === 'jeu' && $('#gm')) { const j = JEUX.find(x => x.id === arg || x.slug === arg); galerie(j); avis(j); }
  $$('.rail').forEach(l => { const id = l.id.slice(2), b = $$(`[data-r="${id}"]`), f = () => { b[0].disabled = l.scrollLeft < 8; b[1].disabled = l.scrollLeft + l.clientWidth > l.scrollWidth - 8; }; l.addEventListener('scroll', f, { passive: true }); f(); });
  cartes();
  const io = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting && !calme) x.target.play().catch(() => {}); else x.target.pause(); }), { rootMargin: '100px' });
  $$('video[data-auto]').forEach(v => io.observe(v)); stop.push(() => io.disconnect());
}
function cartes() { // l'extrait démarre après un court survol
  if (!survol || calme) return;
  $$('.c').forEach(c => { const j = par(c.dataset.c); if (!j.video || c.pret) return; c.pret = 1; let t;
    c.onpointerenter = () => { t = setTimeout(() => { let v = $('video', c); if (!v) { v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, src: `video/${j.id}.mp4` }); v.onplaying = () => v.classList.add('lit'); $('.v', c).append(v); } v.play().catch(() => {}); }, 260); };
    c.onpointerleave = () => { clearTimeout(t); const v = $('video', c); if (v) { v.pause(); v.classList.remove('lit'); } }; });
}
let ph = [], pn = 0;
function galerie(j) {
  const l = [...(j.video ? ['video'] : []), j.id + '-hero', ...Array.from({ length: j.shots }, (_, i) => `${j.id}-${i + 1}`)];
  ph = l.filter(x => x !== 'video');
  $('#gt').innerHTML = l.map((x, i) => `<button type="button" aria-label="${x === 'video' ? 'Extrait vidéo' : 'Capture ' + (ph.indexOf(x) + 1)}" aria-current="${!i}"><img src="${img(x === 'video' || x.endsWith('hero') ? j.id + '-hero-s' : x)}" alt="" loading="lazy">${x === 'video' ? '<span>Extrait</span>' : ''}</button>`).join('');
  const met = i => { const x = l[i]; $$('#gt button').forEach((b, k) => b.setAttribute('aria-current', k === i)); $('#gm').innerHTML = x === 'video' ? `<video src="video/${j.id}.mp4" poster="${img(j.id + '-hero-s')}" muted loop playsinline ${calme ? 'controls' : 'autoplay'}></video>` : `<img src="${img(x)}" alt="Capture de ${j.nom}">`; const v = $('#gm video'); if (v) { v.muted = true; if (!calme) v.play().catch(() => {}); } pn = Math.max(0, ph.indexOf(x)); };
  $$('#gt button').forEach((b, i) => { b.onclick = () => met(i); }); $('#gm').onclick = () => { voir(pn); $('#photo').showModal(); }; met(0);
}
function voir(n) { pn = (n + ph.length) % ph.length; $('#ph-img').src = img(ph[pn]); $('#ph-img').alt = 'Capture ' + (pn + 1); $('#ph-n').textContent = `${pn + 1} sur ${ph.length}`; }
$('#ph-p').onclick = () => voir(pn - 1); $('#ph-s').onclick = () => voir(pn + 1); $('#ph-x').onclick = () => $('#photo').close();
$('#photo').onkeydown = e => { if (e.key === 'ArrowLeft') voir(pn - 1); if (e.key === 'ArrowRight') voir(pn + 1); };

/* ---------- recherche ---------- */
function ouvrir() { $('#cherche').showModal(); $('#q').value = ''; trouve(); $('#q').focus(); }
function trouve() {
  const mots = plat($('#q').value).split(/\s+/).filter(Boolean), ok = t => mots.every(m => plat(t).includes(m)), deux = l => l.map(x => x + ' ' + T(x)).join(' ');
  const j = JEUX.filter(x => ok(deux([x.nom, x.genre, x.famille, x.dim, x.court, x.tel ? 'Téléphone' : '', ...x.texte]))), a = mots.length ? ACTUS.filter(x => ok(deux([x.titre, x.chapo]))) : [];
  $('#res').innerHTML = j.map(x => `<a href="#jeu-${x.id}"><img src="${img(x.id + '-hero-s')}" alt=""><span><b>${x.nom}</b><small>${x.genre}</small></span></a>`).join('') + a.map(x => `<a href="#actu-${x.id}"><img src="${img(x.img)}" alt=""><span><b>${x.titre}</b><small>Actualité</small></span></a>`).join('') || '<p>Aucun résultat. Essaie un genre, comme « course » ou « construction ».</p>';
}
$('#q').oninput = trouve;
$('.ch-top').onsubmit = e => { if (e.submitter && e.submitter.matches('.ico')) return; e.preventDefault(); const a = $('#res a'); if (a) a.click(); };
$('#q').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const a = $('#res a'); if (a) a.click(); } if (e.key === 'ArrowDown') { e.preventDefault(); const a = $('#res a'); if (a) a.focus(); } };
$('#res').onkeydown = e => { const a = e.target.closest('a'), n = e.key === 'ArrowDown' ? a.nextElementSibling : e.key === 'ArrowUp' ? a.previousElementSibling || $('#q') : null; if (n) { e.preventDefault(); n.focus(); } };
$('#cherche').onclick = e => { if (e.target.id === 'cherche') e.target.close(); };
addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && !$('dialog[open]')) { e.preventDefault(); ouvrir(); } });
addEventListener('resize', () => trait($('.nav [aria-current]')));
document.addEventListener('visibilitychange', () => document.body.classList.toggle('cache', document.hidden));

/* ---------- compte : photo dans la barre, favoris, avis ---------- */
function moi() {
  const a = $('#moi'), s = Compte.qui; if (!a) return;
  const anneau = s && /^#[0-9a-f]{6}$/i.test(s.color || '') ? `style="box-shadow:0 0 0 2px ${s.color}"` : '';
  a.innerHTML = !s ? ic('profil') : s.photo && /^https:\/\//.test(s.photo) ? `<img class="tete-p" src="${esc(s.photo)}" alt="" ${anneau}>` : `<b class="tete-p" ${anneau} translate="no">${esc((s.pseudo || s.email || '?').trim().charAt(0).toUpperCase())}</b>`;
  a.href = s ? profil() : '#compte'; a.setAttribute('aria-label', s ? 'Mon profil' : 'Compte'); liens();
}
async function synchro() {
  moi();
  if (Compte.qui) {
    const l = await Compte.favoris();
    if (l) { // les favoris choisis avant la connexion rejoignent le compte
      const manque = lire('vortex_favoris').filter(i => par(i) && !l.includes(par(i).slug));
      const faits = await Promise.all(manque.map(i => Compte.favori(par(i).slug, true)));
      if (faits.every(Boolean)) ecrire('vortex_favoris', []);
      favs = [...manque, ...l.map(g => (JEUX.find(j => j.slug === g) || {}).id).filter(Boolean)];
      ecrire('vortex_favoris_compte', favs);
    } else favs = lire('vortex_favoris_compte').filter(par); // pas de réseau : les derniers favoris connus
  } else favs = lire('vortex_favoris');
  location.hash === '#store-bibliotheque' ? dessine() : peintFavs();
}
function peintFavs() { $$('[data-fav]').forEach(b => { const on = favs.includes(b.dataset.fav); b.setAttribute('aria-pressed', on); if ('txt' in b.dataset) b.textContent = on ? 'Retirer des favoris' : 'Ajouter aux favoris'; }); }
let jeuAvis = null;
Compte.suit(() => { synchro(); if (jeuAvis && $('#avis')) avis(jeuAvis); });
async function avis(j) {
  jeuAvis = j; const l = await Compte.avis(j.slug), z = $('#avis'); if (!z || jeuAvis !== j) return;
  if (!l) {
    z.innerHTML = MODE === 'deux' ? `<p class="dim">Les notes et les commentaires se lisent et s’écrivent avec ton compte Night Ghost Games.</p><a class="b b2" href="${SITES.main}#jeu-${j.slug}" target="_blank" rel="noopener">Voir les avis</a>` : '<p class="dim">Les avis ne se chargent pas pour l’instant.</p><button class="b b2" type="button" id="av-re">Réessayer</button>';
    if ($('#av-re')) $('#av-re').onclick = () => avis(j); return;
  }
  const s = Compte.qui, mien = s && l.find(x => x.user_id === s.uid), et = n => '★'.repeat(n) + '☆'.repeat(5 - n), moy = l.length && l.reduce((a, x) => a + x.stars, 0) / l.length;
  z.innerHTML = `${l.length ? `<p class="moy"><b>${moy.toLocaleString(loc(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</b><span class="et" aria-hidden="true">${et(Math.round(moy))}</span><span>${l.length} avis</span></p>` : '<p class="dim">Aucun avis pour l’instant. Le premier peut être le tien.</p>'}
    ${s ? `<form id="av-f"><fieldset class="et5"><legend>Ta note</legend>${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="note" id="n${n}" value="${n}" ${mien && mien.stars === n ? 'checked' : ''} aria-label="${n} sur 5"><label for="n${n}">★</label>`).join('')}</fieldset><label for="av-t">Ton commentaire</label><textarea id="av-t" maxlength="500" rows="3" placeholder="Facultatif">${esc(mien ? mien.comment : '')}</textarea><div class="acts"><button class="b">${mien ? 'Modifier mon avis' : 'Publier mon avis'}</button>${mien ? '<button class="b b2" type="button" id="av-x">Supprimer mon avis</button>' : ''}<span id="av-m" role="status"></span></div></form>` : `<a class="b b2" href="${connexion()}">Se connecter pour donner ton avis</a>`}
    <ul class="avl">${l.map(x => `<li><div class="tetr"><b translate="no">${esc(x.pseudo || 'Joueur')}</b><span class="et" role="img" aria-label="${+x.stars} sur 5">${et(+x.stars)}</span><time>${new Date(x.created_at).toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' })}</time></div>${x.comment ? `<p translate="no">${esc(x.comment)}</p>` : ''}</li>`).join('')}</ul>`;
  const f = $('#av-f'); if (!f) return; const dit = t => { $('#av-m').textContent = t; };
  f.onsubmit = async e => {
    e.preventDefault(); const n = +(new FormData(f).get('note') || 0); if (!n) return dit('Choisis une note de 1 à 5 étoiles.');
    const b = $('.b', f); b.disabled = true; dit('Envoi en cours');
    const ok = await Compte.publie(j.slug, n, $('#av-t').value.trim()); b.disabled = false;
    if (!ok) return $('#av-m') && dit('Ton avis n’a pas pu être enregistré. Réessaie.');
    await avis(j); dire('Ton avis est publié'); lesNotes();
  };
  const x = $('#av-x');
  if (x) x.onclick = async () => { if (!x.sur) { x.sur = 1; x.textContent = 'Confirmer la suppression'; return; } if (await Compte.retire(j.slug)) { await avis(j); dire('Ton avis est supprimé'); lesNotes(); } else dit('La suppression a échoué. Réessaie.'); };
}
async function lesNotes() { const n = await Compte.notes(); if (!n) return; notes = n; $$('[data-note]').forEach(e => { const j = JEUX.find(x => x.slug === e.dataset.note); if (j) e.innerHTML = note(j); }); }

/* ---------- réglages de l'espace admin : jeux cachés ou ajoutés, annonce, maintenance, statistiques ---------- */
async function reglages() {
  if (MODE === 'deux') return;
  const d = await fetch(SITES.main + 'data.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null); if (!d) return;
  const debut = JEUX.map(j => j.id).join();
  (d.games || []).forEach(g => {
    const i = JEUX.findIndex(j => j.slug === g.lien);
    if (i >= 0 && g.visible === false) JEUX.splice(i, 1);
    if (i < 0 && g.visible !== false && /^[\w.-]+$/.test(g.lien || '')) { // jeu ajouté dans l'admin, sans fiche détaillée ici
      const t = g.tags || [], im = /^img\/[\w./-]+$/.test(g.image || '') ? SITES.main + g.image : SITES.main + 'icons/icon-512.png';
      JEUX.push({ id: g.lien.toLowerCase().replace(/[^a-z0-9]+/g, '-'), slug: g.lien, nom: esc(g.nom), genre: esc(t.find(x => !/^[23]D$/.test(x)) || 'Jeu'), famille: 'Autres', dim: t.includes('2D') ? '2D' : '3D', tel: true, sortie: '2026-12-22', maj: '2026-12-22',
        url: BASE + (/^[\w-]+(\/[\w-]+)*\/?$/.test(g.url || '') ? 'Vortex-Games/' + g.url : g.lien + '/'), video: false, shots: 0, seule: im, pos: '50% 50%', teinte: '#3a2f55', court: (esc(g.texte).match(/^.*?[.!?](?=\s|$)/) || [esc(g.texte)])[0], texte: [esc(g.texte)], points: [], touches: [] });
    }
  });
  if (JEUX.map(j => j.id).join() !== debut) { parDate = [...JEUX].sort((a, b) => b.sortie.localeCompare(a.sortie)); VIT = VIT.filter(j => JEUX.includes(j)); dessine(); }
  const b = d.banner || {}, m = d.maintenance || {};
  if (b.on && b.text) { const e = document.createElement('p'); e.className = 'annonce'; e.textContent = b.text; $('#bar').before(e); }
  if (m.on) { const e = document.createElement('div'); e.className = 'maint'; e.innerHTML = `<div>${ic('logo')}<h1>Site en maintenance</h1><p></p></div>`; $('p', e).textContent = m.text || 'Le site revient très bientôt !'; document.body.append(e); document.body.style.overflow = 'hidden'; }
  if (/^[a-z0-9-]{2,40}$/.test(d.gc || '') && !/^(localhost|127\.)/.test(location.hostname)) { const g = document.createElement('script'); g.async = true; g.src = 'https://gc.zgo.at/count.js'; g.dataset.goatcounter = 'https://' + d.gc + '.goatcounter.com/count'; document.head.append(g); }
}

document.addEventListener('click', e => { if (e.target.closest('[data-apk]')) dire(android ? 'Téléchargement lancé. Ouvre le fichier quand il est fini.' : 'Ce fichier s’installe sur un téléphone Android'); });

/* ---------- installer l'application (site principal) ---------- */
if (MODE === 'main') {
  // redirige.js garde l'invitation du navigateur si elle arrive avant ce fichier
  const dejaAppli = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const visible = v => document.body.classList.toggle('installable', v);
  visible(!dejaAppli && !APPLI);
  addEventListener('appinstalled', () => { window.invitation = null; visible(false); dire('Night Ghost Games est installé'); });
  document.addEventListener('click', async e => {
    if (!e.target.closest('[data-installe]')) return;
    if (ios) { dire('Partager, puis « Sur l’écran d’accueil »', 9000); return; }
    if (!ordi) { location.href = apk('Night-Ghost-Games'); dire('Téléchargement lancé. Ouvre le fichier quand il est fini.'); return; } // la vraie application plutôt qu'un raccourci du navigateur
    const inv = window.invitation;
    if (inv) { window.invitation = null; inv.prompt(); await inv.userChoice.catch(() => {}); return; }
    $('#inst-t').textContent = "Ouvre le menu de ton navigateur, puis choisis « Installer l'application » ou « Ajouter à l'écran d'accueil ».";
    $('#inst').showModal();
  });
  $('#inst').onclick = e => { if (e.target.id === 'inst') e.target.close(); };
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
if (window.VG) VG.onchange = () => { const y = scrollY; dessine(); scrollTo({ top: y, behavior: 'instant' }); trait($('.nav [aria-current]')); };

/* ---------- le grand message : nouvelle adresse, ou mise à jour de l'application ---------- */
function message(m) {   // m : titre, ou, texte, bouton, href, apk, petit, cle (une fois par jour au plus), oblige (impossible à fermer)
  const jour = m.cle + new Date().toDateString();
  if (m.oblige) $$('dialog[open]').forEach(x => x.id !== 'maj' && x.close());
  if ($('dialog[open]') || (!m.oblige && lire('nightghost_message').includes(jour))) return;
  $('#maj')?.remove();
  const d = document.createElement('dialog'); d.id = 'maj'; d.setAttribute('aria-labelledby', 'maj-h');
  const mur = ['gravolt', 'petit-roi', 'nfs', 'stormdrop', 'hillrush', 'cavale', 'crown', 'headclash', 'nuit', 'defense', 'echecs', 'survival', 'casino'];
  d.innerHTML = `<div class="mur" aria-hidden="true"><div>${mur.map(n => `<img src="${img(n + '-poster')}" alt="">`).join('')}</div></div>
    ${m.oblige ? '' : `<button class="ico ferme" type="button" data-non aria-label="Fermer">${ic('croix')}</button>`}
    <div class="dit" tabindex="-1" autofocus><span class="sig">${ic('logo')}</span><h2 id="maj-h">${m.titre}</h2>
    <strong class="ou" translate="no">${m.ou}</strong>
    <p>${m.texte}</p>
    <div class="maj-b"><a class="b" href="${m.href}"${m.apk ? ' download data-apk' : ''}>${m.apk ? ic('installe') : ''}${m.bouton}</a>${m.oblige ? '' : '<button class="b b2" type="button" data-non>Plus tard</button>'}</div>
    ${m.petit ? `<small>${m.petit}</small>` : ''}</div>`;
  document.body.append(d);
  if (m.oblige) {   // ni croix, ni « Plus tard », ni touche retour : le message reste jusqu'à l'installation
    d.addEventListener('click', e => { if (e.target.closest('a')) $('p', d).textContent = T('Téléchargement lancé. Ouvre le fichier quand il est fini.'); });
    d.addEventListener('cancel', e => e.preventDefault());
    d.addEventListener('close', () => d.showModal());
  } else {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('a,[data-non]')) d.close(); });
    d.addEventListener('close', () => ecrire('nightghost_message', [jour]));
  }
  d.showModal();
}
const PAR_DESSUS = 'Installe-la par-dessus l’ancienne, sans la désinstaller.', VIEUX = /github\.io$/.test(location.hostname);
if (VIEUX && navigator.onLine && !window.ChenzenAppli?.emporte) {   // l'ancienne adresse, et l'application d'avant ; jamais dans l'application d'un jeu (« emporte » : elles l'ont, l'ancienne application non)
  const tel = APPLI || android;
  message(tel ? { cle: '', titre: 'Nouvelle version à télécharger', ou: 'nightghost-games.pages.dev', texte: APPLI ? 'L’application change d’adresse. Ton compte et tes parties te suivent.' : 'L’application change d’adresse. Connecte-toi pour retrouver ta progression.', bouton: 'Télécharger', href: apk('Night-Ghost-Games'), apk: 1, petit: PAR_DESSUS }
    : { cle: '', titre: 'Nouvelle adresse, mêmes jeux', ou: 'nightghost-games.pages.dev', texte: 'Connecte-toi avec le même compte pour retrouver ta progression.', bouton: 'Ouvrir le nouveau site', href: 'https://nightghost-games.pages.dev/' });
}
/* Dans l'application : sa version est-elle plus ancienne que celle à télécharger ? (version.json est écrit par cloudflare/construire.py, d'après l'APK) */
if (APPLI && !VIEUX) {
  let vu = 0;
  const cherche = async () => {
    if (!navigator.onLine || Date.now() - vu < 36e5) return;
    vu = Date.now();
    try {
      const r = await fetch(SITES.main + 'android/version.json?' + vu, { cache: 'no-store' });
      const n = r.ok && (await r.json()).appli, moi = (navigator.userAgent.match(/VortexGamesAppli\/([\d.]+)/) || [])[1];
      if (!/^\d+(\.\d+)*$/.test(n) || !moi || moi.localeCompare(n, 'en', { numeric: true }) >= 0) return;
      message({ oblige: 1, titre: 'Nouvelle mise à jour à installer', ou: 'Night Ghost Games ' + n, texte: 'Installe-la pour continuer.', bouton: 'Télécharger', href: apk('Night-Ghost-Games') + '?v=' + n, apk: 1 });
    } catch (e) { vu = 0; }
  };
  cherche(); addEventListener('visibilitychange', () => { if (!document.hidden) cherche(); });
}

va2(); synchro(); lesNotes(); reglages();
}

