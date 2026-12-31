/*  Night Ghost Games : compte unique + sauvegarde en ligne pour tous les jeux
 *  Utilisation, dans la page d'un jeu (tout en haut du <head>, avant les autres scripts) :
 *    <script src="https://timothee911.github.io/Vortex-Games/tim-account.js?v=3"
 *            data-game="nfs-game" data-prefix="nfs" data-pos="br"></script>
 *  - data-game   : nom du jeu (identifiant de sa sauvegarde)
 *  - data-prefix : début des clés localStorage à sauvegarder (séparées par des virgules)
 *  - data-keys   : clés exactes en plus (séparées par des virgules)
 *  - data-exclude: clés à ne PAS sauvegarder
 *  - data-pos    : coin du bouton : tl, tr, bl, br
 *  La connexion et la création de compte se font UNIQUEMENT sur le site Night Ghost Games. La session (clé « tim_sb »)
 *  est partagée par tous les jeux (même site) : connecté sur Night Ghost Games = connecté dans les jeux.
 *  Sans connexion (invité), la progression n'est PAS enregistrée : elle repart de zéro au rechargement.
 *  Session perdue sans l'avoir voulu (clé « tim_perdu ») : la partie reste lisible et enregistrée sur l'appareil, et repart en ligne à la reconnexion.
 */
/* Dans les applications Android : un seul compte pour toutes les applis Night Ghost Games du téléphone (l'appli fournit « ChenzenAppli ») */
(function (A) {
  if (!A || window.__compteAppli) return;
  var P = Storage.prototype, G = P.getItem, S = P.setItem, R = P.removeItem, K = 'tim_sb', Q = 'tim_sb_q';   // Q : date du dernier changement ; le plus récent gagne
  function suit() {
    var l = window.localStorage, x = null, v = G.call(l, K), q = +G.call(l, Q) || 0;
    try { x = JSON.parse(A.lit() || 'null'); } catch (e) { return false; }
    if (!q && v) { try { q = Math.max(1, JSON.parse(v).exp - 3570000) || 1; } catch (e) { q = 1; } S.call(l, Q, String(q)); if (!x || x.q < q) A.ecrit(v, String(q)); }   // connexion d'avant cette version
    if (!x || !(x.q > q)) return false;
    if (x.s) { S.call(l, K, x.s); R.call(l, 'tim_perdu'); } else { R.call(l, K); R.call(l, 'tim_perdu'); }
    S.call(l, Q, String(x.q)); return true;
  }
  function note(l, v) { var q = Date.now(); S.call(l, Q, String(q)); try { A.ecrit(v, String(q)); } catch (e) {} }
  P.getItem = function (k) { if (k === K && this === window.localStorage) try { suit(); } catch (e) {} return G.call(this, k); };
  P.setItem = function (k, v) { S.call(this, k, v); if (k === K && this === window.localStorage) note(this, String(v)); };
  P.removeItem = function (k) { var l = this, la = k === K && l === window.localStorage && G.call(l, K); R.call(l, k); if (la && !G.call(l, 'tim_perdu')) note(l, ''); };   // tim_perdu : session finie toute seule, les autres applis gardent la leur
  window.__compteAppli = function () { try { if (suit()) dispatchEvent(new StorageEvent('storage', { key: K })); } catch (e) {} };
})(window.ChenzenAppli);
(function () {
  'use strict';
  if (window.__timAccount) return; window.__timAccount = true;
  var cur = document.currentScript, D = (cur && cur.dataset) || {};
  var GAME = D.game || (location.pathname.split('/')[1] || 'site').toLowerCase();
  var split = function (s) { return (s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
  var PREFIX = split(D.prefix), KEYS = split(D.keys), EXCL = split(D.exclude), POS = 'tl';  /* le badge profil est toujours en haut à gauche, dans tous les jeux */
  var SB = { url: 'https://gpeuehflunscjwowkyma.supabase.co', key: 'sb_publishable_u4Y9s0iCAMyfa_wTuZyexw_JxS9OLNa' };
  var SITE = 'https://timothee911.github.io/Vortex-Games/';
  var LS = window.localStorage, _set = Storage.prototype.setItem, _rem = Storage.prototype.removeItem, _get = Storage.prototype.getItem;
  var guestMem = {};   // invité : les clés du jeu vivent en mémoire et disparaissent au rechargement

  /* ---------- Quelles clés sont sauvegardées ---------- */
  function watched(k) {
    if (k.indexOf('tim_') === 0 || EXCL.indexOf(k) >= 0) return false;
    if (KEYS.indexOf(k) >= 0) return true;
    for (var i = 0; i < PREFIX.length; i++) if (k.indexOf(PREFIX[i]) === 0) return true;
    return false;
  }
  function snapshot() {
    var o = {};
    try { for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (watched(k)) o[k] = _get.call(LS, k); } } catch (e) {}
    return o;
  }
  function hash(o) {
    var ks = Object.keys(o).sort(), s = ks.map(function (k) { return k + '\u0001' + o[k]; }).join('\u0002'), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h + ':' + s.length;
  }
  var MK = 'tim_sync_' + GAME;
  var readMarker = function () { try { return JSON.parse(_get.call(LS, MK) || 'null'); } catch (e) { return null; } };
  var writeMarker = function (h, sent) { try { _set.call(LS, MK, JSON.stringify({ hash: h, sent: sent, uid: sess && sess.uid, ts: Date.now() })); } catch (e) {} };   // hash : dernière partie commune avec le compte ; sent : partie envoyée sans réponse reçue

  /* ---------- Session (même format que le site Night Ghost Games) ---------- */
  var sess = null;
  var loadSess = function () { try { sess = JSON.parse(_get.call(LS, 'tim_sb') || 'null'); } catch (e) { sess = null; } };
  var saveSess = function (v) { sess = v; try { v ? _set.call(LS, 'tim_sb', JSON.stringify(v)) : _rem.call(LS, 'tim_sb'); } catch (e) {} };
  var lost = null;   // session finie toute seule (trop ancienne, fermée par le serveur) : qui jouait ici
  function readLost() { try { lost = sess ? null : JSON.parse(_get.call(LS, 'tim_perdu') || 'null'); } catch (e) { lost = null; } }
  function loseSess() {
    if (sess) try { _set.call(LS, 'tim_perdu', JSON.stringify({ uid: sess.uid, pseudo: sess.pseudo, email: sess.email })); } catch (e) {}
    saveSess(null); readLost(); ready = false; setStatus('off');
  }
  var guest = function () { return !sess && !lost; };
  /* Renouvelle la session. true : c'est bon ; false : elle est vraiment finie ; null : réseau ou serveur en panne, on la garde */
  var renewing = null;
  function renew() {
    if (renewing) return renewing;
    var old = sess;
    renewing = fetch(SB.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SB.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: old.rt }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok && j.access_token) { keepSession(j); return true; }
        loadSess();
        if (sess && sess.at !== old.at) return true;   // un autre jeu ouvert vient de la renouveler
        return r.status >= 400 && r.status < 500 && r.status !== 429 && r.status !== 408 ? false : null;
      }); })
      .catch(function () { return null; })
      .then(function (k) { renewing = null; return k; });
    return renewing;
  }
  function keepSession(j, pseudo) {
    var u = j.user || {};
    saveSess({ at: j.access_token, rt: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000 - 30000, uid: u.id || (sess && sess.uid), email: u.email || (sess && sess.email),
      pseudo: pseudo || (u.user_metadata && u.user_metadata.pseudo) || (sess && sess.pseudo) || '',
      avatar: (u.user_metadata && u.user_metadata.avatar) || (sess && sess.avatar) || '',
      photo: (u.user_metadata && u.user_metadata.avatar_url) || (sess && sess.photo) || '',
      color: (u.user_metadata && u.user_metadata.color) || (sess && sess.color) || '' });
  }
  function api(path, opt, auth, again) {
    opt = opt || {};
    if (auth !== false) checkSess();   // session renouvelée, ouverte ou fermée ailleurs
    var down = function () { throw new Error('session'); };
    var go = function () {
      var h = { apikey: SB.key, 'Content-Type': 'application/json' };
      for (var k in (opt.headers || {})) h[k] = opt.headers[k];
      if (auth !== false && sess) h.Authorization = 'Bearer ' + sess.at;
      return fetch(SB.url + path, { method: opt.method || 'GET', headers: h, body: opt.body, keepalive: !!opt.keepalive }).then(function (r) {
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
          var code = String((j && (j.error_code || j.code || j.msg || j.message)) || '').toLowerCase();
          if (auth !== false && sess && (r.status === 401 || (r.status === 403 && /session|jwt|token/.test(code)))) {
            if (again || !sess.rt) loseSess();
            else return renew().then(function (k) { if (k) return api(path, opt, auth, true); if (k === false) loseSess(); else down(); return { ok: false, status: 401, j: j }; });
          }
          return { ok: r.ok, status: r.status, j: j };
        });
      });
    };
    if (auth !== false && sess && Date.now() > sess.exp && sess.rt)
      return renew().then(function (k) { if (k === null) down(); if (k === false) { loseSess(); return { ok: false, status: 401, j: null }; } return go(); });
    return go();
  }
  /* Le compte a changé pendant que ce jeu était ouvert : il se relance avec la bonne partie, sans rien écrire avant */
  function checkSess() {
    if (frozen) return;
    var u = sess && sess.uid; loadSess(); readLost(); var n = sess && sess.uid;
    if (u === n) return;
    ready = false;
    if (n) reloadSoon(); else setStatus('off');
  }
  /* ---------- Synchronisation des sauvegardes ---------- */
  var status = 'off', ready = false, timer = null, pushing = false, dirty = false;
  var ver = null, frozen = false, asking = false;   // ver : version en ligne sur laquelle cette page se base
  function setStatus(s) { status = s; render(); }

  function apply(data) {
    try {
      var keep = {};
      Object.keys(data || {}).forEach(function (k) { if (watched(k)) { keep[k] = 1; _set.call(LS, k, String(data[k])); } });
      var rm = []; for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (watched(k) && !keep[k]) rm.push(k); }
      rm.forEach(function (k) { _rem.call(LS, k); });
    } catch (e) {}
  }
  /* Copies de secours : toute partie remplacée est gardée ici, on peut la reprendre depuis le badge du compte */
  var SK = 'tim_secours_' + GAME;
  function readBackups() { try { return (JSON.parse(_get.call(LS, SK) || '[]') || []).filter(function (x) { return x && x.d && sess && x.u === sess.uid; }); } catch (e) { return []; } }
  function backup(data) {
    if (!sess || !data || !Object.keys(data).length) return;
    var h = hash(data), l = readBackups().filter(function (x) { return hash(x.d) !== h; });
    l.unshift({ t: Date.now(), u: sess.uid, d: data }); l = l.slice(0, 3);
    while (l.length && JSON.stringify(l).length > 700000) l.pop();
    try { _set.call(LS, SK, JSON.stringify(l)); } catch (e) {}
  }
  /* Deux comptes sur le même appareil (frères…) : chacun retrouve sa partie, même pas encore envoyée */
  function rightOwner() {
    var mk = readMarker(), g = 'tim_garde_' + GAME + '_';
    if (!sess || !mk || !mk.uid || mk.uid === sess.uid) return;
    try {
      _set.call(LS, g + mk.uid, JSON.stringify({ d: snapshot(), m: mk }));
      var mine = JSON.parse(_get.call(LS, g + sess.uid) || 'null');
      apply(mine ? mine.d : {});
      if (mine) { _set.call(LS, MK, JSON.stringify(mine.m)); _rem.call(LS, g + sess.uid); } else _rem.call(LS, MK);
    } catch (e) {}
  }

  // La partie en ligne vient d'être copiée ici : le jeu ouvert ne doit plus écrire l'ancienne par-dessus avant d'être relancé
  function reloadSoon() {
    var f = 'tim_reload_' + GAME, last = [];
    frozen = true; ready = false;
    try { last = [].concat(JSON.parse(sessionStorage.getItem(f) || '[]')).slice(-2); } catch (e) {}
    setTimeout(function () {   // deux redémarrages de suite sont normaux (connexion, puis partie reçue) ; au troisième on attend, pour ne jamais tourner en boucle
      try { sessionStorage.setItem(f, JSON.stringify(last.concat(Date.now()))); } catch (e) {}
      location.reload();
    }, last.length < 2 ? 0 : Math.max(0, Math.min(15000, last[0] + 15000 - Date.now())));
  }
  /* On n'écrit en ligne que si personne n'a enregistré depuis notre dernière lecture (autre téléphone, autre application).
     Sinon rien n'est écrasé : on relit la partie en ligne et on compare. */
  function push(keepalive, force) {
    clearTimeout(timer); timer = null;
    if (!sess || !ready || pushing || frozen || (waiting && !force)) { dirty = true; return Promise.resolve(); }
    var snap = snapshot(), h = hash(snap), mk = readMarker(), base = ver;
    if (!force && mk && mk.hash === h) { dirty = false; return Promise.resolve(); }   // rien de nouveau à envoyer
    var row = { data: snap, updated_at: new Date().toISOString() }, q = 'select=updated_at';
    if (base) q += '&game=eq.' + encodeURIComponent(GAME) + '&updated_at=eq.' + encodeURIComponent(base); else row.game = GAME;
    var body = JSON.stringify(row);
    if (body.length > 900000) { setStatus('big'); return Promise.resolve(); }
    pushing = true; dirty = false; writeMarker(mk ? mk.hash : null, h);
    setStatus('sync');
    return api('/rest/v1/saves?' + q, { method: base ? 'PATCH' : 'POST', headers: { Prefer: 'return=representation' }, body: body, keepalive: !!keepalive && body.length < 60000 })
      .then(function (r) {
        pushing = false;
        if (r.ok && r.j && r.j[0]) { ver = r.j[0].updated_at; writeMarker(h); setStatus('ok'); if (dirty) schedule(); return; }
        if (r.ok || r.status === 409) return initialSync(false, base || 'aucune', h);   // une autre application a enregistré entre-temps
        setStatus(r.status === 404 ? 'nodb' : 'err');
      })
      .catch(function () { pushing = false; setStatus('err'); });
  }
  /* Deux appareils ouverts en même temps : celui qui vient de recevoir la partie de l'autre n'envoie plus rien tant qu'on n'y touche pas.
     Sinon ils se renverraient la partie sans fin. */
  var WK = 'tim_attend_' + GAME, waiting = false;
  try { waiting = sessionStorage.getItem(WK) === '1'; sessionStorage.removeItem(WK); } catch (e) {}
  function resume() { if (waiting) { comeBack(); waiting = false; } }   // on reprend ici : d'abord vérifier l'autre
  ['pointerdown', 'pointermove', 'keydown', 'touchstart'].forEach(function (n) { addEventListener(n, function (e) { if (e.isTrusted) resume(); }, true); });
  if (waiting && navigator.getGamepads) var pad = setInterval(function () {   // manette
    if (!waiting) return clearInterval(pad);
    try { [].forEach.call(navigator.getGamepads(), function (g) { if (g && g.buttons.some(function (b) { return b.pressed; })) resume(); }); } catch (e) {}
  }, 500);
  var closing = false;   // la page se ferme : un jeu qui écrit sa partie à ce moment-là l'envoie aussitôt
  function schedule() { if (closing && sess && ready && !pushing) { push(true); return; } if (!sess || !ready || timer || frozen) return; timer = setTimeout(function () { push(false); }, 4000); }
  function flush() { if (sess && ready && (timer || dirty)) push(true); }

  /* clean : la partie d'ici n'avait rien de nouveau au moment de la demande. base, sentHash : envoi qui vient d'être refusé */
  function initialSync(clean, base, sentHash) {
    if (!sess) { setStatus('off'); return Promise.resolve(); }
    var first = !tried; tried = true;
    setStatus('sync'); ready = false;
    return api('/rest/v1/saves?select=data,updated_at&game=eq.' + encodeURIComponent(GAME)).then(function (r) {
      if (!r.ok) { setStatus(r.status === 404 ? 'nodb' : 'err'); return; }
      var cloud = r.j && r.j[0], local = snapshot(), lh = hash(local), mk = readMarker(), localEmpty = !Object.keys(local).length;
      ver = cloud ? cloud.updated_at : null;
      if (!cloud) { ready = true; if (emptyStart && adoptGuest()) return push(false).then(reloadSoon); return (localEmpty || base ? setStatus(base ? 'err' : 'ok') : push(false)); }
      if (base && cloud.updated_at === base) { writeMarker(sentHash); ready = true; setStatus('ok'); return; }   // refusé par le serveur, pas par une autre application
      var ch = hash(cloud.data || {});
      if (ch === lh) { writeMarker(lh); ready = true; setStatus('ok'); return; }
      var known = !!mk && (mk.hash === ch || mk.sent === ch);   // rien de nouveau en ligne depuis notre dernier passage
      var take = function () { if (!known && !(first && emptyStart) && !(mk && mk.hash === lh)) backup(local); apply(cloud.data); writeMarker(ch); setStatus('ok'); try { sessionStorage.setItem(WK, '1'); } catch (e) {} reloadSoon(); };
      if (localEmpty || (first && emptyStart)) return take();
      if (known) { ready = true; return push(false); }
      if (clean || mk && mk.hash === lh) return take();
      if (asking) return;
      asking = true;
      return askConflict(cloud.updated_at).then(function (c) {
        asking = false;
        if (c === 'cloud') return take();
        backup(cloud.data); ready = true; return push(false, true);
      });
    }).catch(function () { setStatus('err'); });
  }
  // Joué en invité puis connecté sans avoir encore de partie sur le compte : on garde celle d'invité
  var emptyStart = false, tried = false, GK = 'tim_invite_' + GAME;
  function adoptGuest() {
    try {
      var g = JSON.parse(sessionStorage.getItem(GK) || 'null'); sessionStorage.removeItem(GK);
      if (!g || Date.now() - g.t > 18e5 || !Object.keys(g.d).length) return false;
      apply(g.d); return true;
    } catch (e) { return false; }
  }
  // On revient dans un jeu resté ouvert : a-t-on joué ailleurs entre-temps ?
  function comeBack() {
    checkSess();
    if (!sess || frozen || asking || pushing || status === 'sync') return;
    if (!ready || status === 'err') return retry();
    var mk = readMarker(), clean = waiting || !!mk && mk.hash === hash(snapshot()), v = ver;
    ready = false;
    api('/rest/v1/saves?select=updated_at&game=eq.' + encodeURIComponent(GAME)).then(function (r) {
      var now = r.ok ? (r.j && r.j[0] ? r.j[0].updated_at : null) : v;
      if (now !== v) return initialSync(clean);
      ready = !!sess; schedule();
    }).catch(function () { ready = !!sess; schedule(); });
  }
  // Réseau coupé : on réessaie au lieu d'attendre la prochaine ouverture du jeu
  function retry() {
    if (!sess || frozen || asking || pushing || status !== 'err') return;
    if (ready) push(false, true); else initialSync();
  }
  setInterval(function () { if (!document.hidden) retry(); }, 30000);
  addEventListener('online', retry);

  // Intercepte toutes les écritures du jeu dans le stockage pour déclencher la sauvegarde
  Storage.prototype.setItem = function (k, v) {
    try {
      if (this === LS && guest() && watched(String(k))) { guestMem[String(k)] = String(v); return; }   // invité : rien n'est écrit sur l'appareil
    } catch (e) {}
    try { if (this === LS && frozen && watched(String(k))) return; } catch (e) {}
    var r = _set.apply(this, arguments);
    try { if (this === LS && watched(String(k))) schedule(); } catch (e) {}
    return r;
  };
  Storage.prototype.removeItem = function (k) {
    try {
      if (this === LS && guest() && watched(String(k))) { delete guestMem[String(k)]; return; }
    } catch (e) {}
    try { if (this === LS && frozen && watched(String(k))) return; } catch (e) {}
    var r = _rem.apply(this, arguments);
    try { if (this === LS && watched(String(k))) schedule(); } catch (e) {}
    return r;
  };
  Storage.prototype.getItem = function (k) {
    try {
      if (this === LS && guest() && watched(String(k))) return Object.prototype.hasOwnProperty.call(guestMem, String(k)) ? guestMem[String(k)] : null;   // invité : on ne voit pas la progression de l'appareil
    } catch (e) {}
    return _get.apply(this, arguments);
  };
  addEventListener('pagehide', function () {
    flush(); closing = true;
    if (guest() && Object.keys(guestMem).length) try { sessionStorage.setItem(GK, JSON.stringify({ t: Date.now(), d: guestMem })); } catch (e) {}
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') setTimeout(flush, 0); else comeBack(); });   // setTimeout : le jeu écrit d'abord sa partie
  addEventListener('pageshow', function (e) { closing = false; if (e.persisted) comeBack(); });
  addEventListener('storage', function (e) {
    if (e.key === 'tim_sb') { checkSess(); render(); }
  });

  /* ---------- Interface : bouton + fenêtre ---------- */
  var root, panel, btn, ui = false;
  var CSS = '#tim-acc{position:fixed;z-index:2147483000;font:600 13px/1.3 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#f2f3ff}' +
    '#tim-acc *{box-sizing:border-box}' +
    '#tim-acc .b{display:flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(10,11,30,.78);backdrop-filter:blur(6px);color:inherit;font:inherit;cursor:pointer;opacity:.85;max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#tim-acc .b:hover{opacity:1}' +
    '#tim-acc .d{width:8px;height:8px;border-radius:50%;background:#888;flex:none}#tim-acc .d.ok{background:#3dff9a}#tim-acc .d.sync{background:#ffd23f}#tim-acc .d.err,#tim-acc .d.nodb,#tim-acc .d.big{background:#ff5d73}' +
    '#tim-acc .p{position:absolute;width:290px;max-width:calc(100vw - 20px);max-height:80vh;overflow:auto;padding:16px;border-radius:16px;background:#12142a;border:1px solid rgba(255,255,255,.18);box-shadow:0 12px 40px rgba(0,0,0,.6)}' +
    '#tim-acc h4{margin:0 0 10px;font-size:16px}#tim-acc p{margin:6px 0;color:#9aa0c3;font-weight:500}' +
    '#tim-acc input{width:100%;margin:5px 0;padding:9px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:#0a0b17;color:#fff;font:500 14px system-ui,sans-serif}' +
    '#tim-acc .av{position:relative;flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;overflow:visible;background:#22e4ff;color:#05060d;font:800 13px system-ui,sans-serif;box-shadow:0 0 0 2px var(--ring,rgba(255,255,255,.35))}' +
    '#tim-acc .av img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}' +
    '#tim-acc .av .d{position:absolute;right:-3px;bottom:-3px;width:10px;height:10px;border:2px solid #0a0b1e}' +
    '#tim-acc .b{padding:4px 12px 4px 4px}#tim-acc .b.off .av{background:#3a3d5c;color:#cfd2ee}' +
    '#tim-acc .a{width:100%;margin-top:8px;padding:9px;border-radius:9px;border:0;background:#22e4ff;color:#05060d;font:700 14px system-ui,sans-serif;cursor:pointer}' +
    '#tim-acc .a.s{background:transparent;color:#f2f3ff;border:1px solid rgba(255,255,255,.2)}' +
    '#tim-acc .t{display:flex;gap:6px;margin-bottom:8px}#tim-acc .t button{flex:1;padding:7px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:transparent;color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer}#tim-acc .t .on{background:#22e4ff;color:#05060d;border-color:#22e4ff}' +
    '#tim-acc .m{min-height:1.2em;font-size:12px;margin-top:8px}.ok2{color:#3dff9a}.er{color:#ff7a8c}' +
    '@media(max-width:640px){#tim-acc .b span.n{max-width:90px;overflow:hidden;text-overflow:ellipsis}#tim-acc .b{padding:3px 10px 3px 3px}}';
  /* Décale le logo / le titre de chaque jeu pour que le badge profil (en haut à gauche) ne les cache pas */
  var SHIFT = {
    'stormdrop': '#topbar .logo',
    'galactic-casino': 'header.top .brand',
    'nfs-game': '.gx-top .gx-title',
    'cavale': '.lb-brand',
    'echecs-a-trois-dimensions': '#nav #menu-btn, #nav .logo2'
  };
  if (SHIFT[GAME]) CSS += SHIFT[GAME] + '{margin-left:158px !important}';
  var STAT = { off: 'Pas connecté', sync: 'Sauvegarde…', ok: 'Sauvegardé en ligne', err: 'Sauvegarde impossible (réseau ?)', nodb: 'Base de données pas encore créée', big: 'Sauvegarde trop volumineuse' };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function place() {
    var s = root.style; s.top = s.bottom = s.left = s.right = 'auto';
    s[POS.charAt(0) === 't' ? 'top' : 'bottom'] = 'max(8px, env(safe-area-inset-' + (POS.charAt(0) === 't' ? 'top' : 'bottom') + '))';
    s[POS.charAt(1) === 'l' ? 'left' : 'right'] = 'max(8px, env(safe-area-inset-' + (POS.charAt(1) === 'l' ? 'left' : 'right') + '))';
    panel.style.top = panel.style.bottom = panel.style.left = panel.style.right = 'auto';
    panel.style[POS.charAt(0) === 't' ? 'top' : 'bottom'] = '40px';
    panel.style[POS.charAt(1) === 'l' ? 'left' : 'right'] = '0';
  }
  function build() {
    if (ui || !document.body) return; ui = true;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'tim-acc';
    root.innerHTML = '<button class="b" type="button"></button><div class="p" hidden></div>';
    btn = root.firstChild; panel = root.lastChild;
    document.body.appendChild(root); place();
    btn.onclick = function () { panel.hidden = !panel.hidden; if (!panel.hidden) renderPanel(); };
    document.addEventListener('pointerdown', function (e) { if (!panel.hidden && !root.contains(e.target)) panel.hidden = true; }, true);
    render();
  }
  function render() {
    if (!ui) return;
    var who = sess ? esc(sess.pseudo || (sess.email || '').split('@')[0]) : '';
    var ok = function (u) { return /^https:\/\/[^\s"'<>]+$/.test(u || ''); };
    var ring = sess && /^#[0-9a-f]{6}$/i.test(sess.color || '') ? ' style="--ring:' + sess.color + '"' : '';
    var face = sess ? (ok(sess.photo) ? '<img src="' + esc(sess.photo) + '" alt="">' : esc((((sess.pseudo || sess.email || '?') + '').trim()[0] || '?').toUpperCase()) ) : '👤';
    btn.className = 'b' + (sess ? '' : ' off');
    btn.innerHTML = '<span class="av"' + ring + '>' + face + (sess ? '<i class="d ' + status + '"></i>' : '') + '</span><span class="n">' + (sess ? who : lost ? 'Reconnecte-toi' : 'Invité') + '</span>';
    btn.title = sess ? STAT[status] || '' : lost ? 'Ta session est finie. Ta partie est gardée sur cet appareil.' : 'Invité : ta progression n\u2019est pas enregistrée. Connecte-toi sur Night Ghost Games.';
    if (!panel.hidden) renderPanel();
  }
  var msgBox = function () { return panel.querySelector('.m'); };
  function say(t, c) { var m = msgBox(); if (m) { m.textContent = t || ''; m.className = 'm ' + (c || ''); } }
  function loginUrl() { return SITE + '?retour=' + encodeURIComponent(location.href) + '#connexion'; }
  function renderPanel() {
    if (sess) {
      panel.innerHTML = '<h4>👤 ' + esc(sess.pseudo || 'Mon compte') + '</h4><p>' + esc(sess.email || '') + '</p><p><i class="d ' + status + '" style="display:inline-block;margin-right:6px"></i>' + (STAT[status] || '') + '</p>' +
        '<button class="a" data-a="sync">↻ Sauvegarder maintenant</button><button class="a s" data-a="site">Mon compte sur Night Ghost Games</button>' + readBackups().map(function (x, i) { return '<button class="a s" data-a="back" data-i="' + i + '">Reprendre la partie du ' + new Date(x.t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '</button>'; }).join('') + '<div class="m"></div>';
    } else if (lost) {
      panel.innerHTML = '<h4>Ta session est finie</h4><p>Ta partie est <b>gardée sur cet appareil</b>. Reconnecte-toi pour qu\u2019elle soit de nouveau enregistrée en ligne.</p><button class="a" data-a="login">Se reconnecter</button>';
    } else {
      panel.innerHTML = '<h4>Tu joues en invité</h4><p>Ta progression n\u2019est <b>pas enregistrée</b> : elle repart de zéro quand tu recharges la page.</p>' +
        '<p>Connecte-toi sur le site Night Ghost Games pour la garder, sur tous tes appareils.</p><button class="a" data-a="login">🔐 Se connecter sur Night Ghost Games</button>';
    }
    place();
  }
  function onPanel(e) {
    var t = e.target; if (!t.dataset) return;
    if (t.dataset.a === 'login') location.href = loginUrl();
    if (t.dataset.a === 'site') location.href = SITE;
    if (t.dataset.a === 'back') {   // l'actuelle devient à son tour une copie de secours
      var x = readBackups()[+t.dataset.i]; if (!x || !ready) { say('Réessaie dans un instant.'); return; }
      backup(snapshot()); apply(x.d); say('Un instant…');
      var sent = push(false, true); frozen = true; sent.then(reloadSoon);   // rien ne doit s'écrire entre l'envoi et le redémarrage
    }
    if (t.dataset.a === 'sync') { ready = true; push(false, true); say('Envoi…'); }
  }
  function askConflict(when) {
    return new Promise(function (res) {
      if (!document.body) { document.addEventListener('DOMContentLoaded', function () { askConflict(when).then(res); }); return; }
      build();
      var d = when ? new Date(when).toLocaleString('fr-FR') : '?';
      var ov = document.createElement('div');
      ov.style.cssText = 'position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;background:rgba(3,3,10,.8);padding:16px;font:500 14px system-ui,sans-serif;color:#f2f3ff';
      ov.innerHTML = '<div style="max-width:340px;background:#12142a;border:1px solid rgba(255,255,255,.2);border-radius:16px;padding:20px"><h4 style="margin:0 0 8px;font-size:17px">Quelle sauvegarde garder ?</h4>' +
        '<p style="margin:6px 0;color:#9aa0c3">Ta progression de cet appareil est différente de celle enregistrée en ligne (' + esc(d) + ').</p>' +
        '<button data-c="cloud" style="width:100%;margin-top:10px;padding:10px;border:0;border-radius:9px;background:#22e4ff;font:700 14px system-ui;cursor:pointer">☁️ Prendre celle en ligne</button>' +
        '<button data-c="local" style="width:100%;margin-top:8px;padding:10px;border:1px solid rgba(255,255,255,.25);border-radius:9px;background:transparent;color:#fff;font:700 14px system-ui;cursor:pointer">📱 Garder celle de cet appareil</button></div>';
      ov.onclick = function (e) { var c = e.target.dataset && e.target.dataset.c; if (c) { ov.remove(); res(c); } };
      document.body.appendChild(ov);
    });
  }

  /* ---------- Icône du jeu, et « Sur l'écran d'accueil » pour l'iPhone ---------- */
  var IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var ACCUEIL = navigator.standalone === true;   // ouvert depuis l'écran d'accueil d'un iPhone
  var NOMS = { 'stormdrop': 'StormDrop', 'nfs-game': 'NFS Dubai', 'cavale': 'Cavale', 'crown-and-stone': 'Crown & Stone', 'defense-de-base': 'Défense de base', 'survival-battle': 'Survival Battle', 'echecs-a-trois-dimensions': 'Échecs 3D', 'galactic-casino': 'Galactic Casino', 'petit-roi': 'Petit Roi', 'hill-rush': 'Hill Rush', 'nuit-sans-fin': 'Nuit Sans Fin', 'head-clash': 'Head Clash', 'gravolt': 'Gravolt' };
  var NEUVE = /^(nfs-game|cavale|defense-de-base|survival-battle|petit-roi|hill-rush|nuit-sans-fin|head-clash|gravolt)$/;   // les autres ont déjà leur icône d'onglet
  var PWA = SITE + 'pwa/' + GAME, miens = [];
  function tete(tag, attrs) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); document.head.appendChild(e); miens.push(e); }
  function retire(sel) { [].forEach.call(document.head.querySelectorAll(sel), function (e) { if (miens.indexOf(e) < 0) e.remove(); }); }
  function icone() {
    if (!NOMS[GAME] || !document.head || /VortexGamesAppli/.test(navigator.userAgent)) return;
    if (NEUVE.test(GAME)) { retire('link[rel~="icon"]'); tete('link', { rel: 'icon', type: 'image/png', href: PWA + '-96.png' }); }
    if (!IOS) return;
    retire('link[rel="apple-touch-icon"],link[rel="manifest"],meta[name="apple-mobile-web-app-title"],meta[name="apple-mobile-web-app-capable"]');
    tete('link', { rel: 'apple-touch-icon', href: PWA + '-180.png' });
    tete('link', { rel: 'manifest', href: PWA + '.webmanifest' });
    tete('meta', { name: 'apple-mobile-web-app-title', content: NOMS[GAME] });
    tete('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  }
  function ligneAccueil() {   // une seule fois par jeu
    if (!IOS || ACCUEIL || !NOMS[GAME] || top !== self) return;
    try { if (_get.call(LS, 'tim_accueil_' + GAME)) return; _set.call(LS, 'tim_accueil_' + GAME, '1'); } catch (e) { return; }
    var l = ''; try { l = _get.call(LS, 'vg_lang') || ''; } catch (e) {}
    var t = { fr: ['Partager', 'Sur l\u2019écran d\u2019accueil', 'puis', 'Fermer'], en: ['Share', 'Add to Home Screen', 'then', 'Close'], es: ['Compartir', 'Añadir a pantalla de inicio', 'y luego', 'Cerrar'], de: ['Teilen', 'Zum Home-Bildschirm', 'dann', 'Schließen'], it: ['Condividi', 'Aggiungi alla schermata Home', 'poi', 'Chiudi'] };
    t = t[l] || t[(navigator.language || 'fr').slice(0, 2)] || t.fr;
    var d = document.createElement('div'); d.id = 'tim-accueil';
    d.style.cssText = 'position:fixed;z-index:2147482999;left:50%;transform:translateX(-50%);bottom:max(14px,env(safe-area-inset-bottom));display:flex;align-items:center;gap:8px;box-sizing:border-box;width:max-content;max-width:calc(100vw - 20px);padding:6px 6px 6px 14px;border-radius:14px;background:#fff;color:#15111d;font:600 14px/1.25 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.4)';
    d.innerHTML = '<svg width="20" height="24" viewBox="0 0 20 24" fill="none" stroke="#0a7aff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M6 9H3v13h14V9h-3M10 15V2M6 6l4-4 4 4"/></svg><span>' + t[0] + ', ' + t[2] + ' « ' + t[1] + ' »</span><button type="button" aria-label="' + t[3] + '" style="flex:none;width:40px;height:40px;border:0;background:none;color:#6b6577;font:400 24px/1 system-ui;cursor:pointer">×</button>';
    d.lastChild.onclick = function () { d.remove(); };
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 25000);
  }
  function horsLigne() {   // jeux du dépôt Vortex-Games, depuis l'écran d'accueil : une copie pour jouer sans internet
    var m = location.pathname.match(/^(.*\/Vortex-Games\/)[a-z0-9-]+\//i);
    if (!IOS || !ACCUEIL || !m || !navigator.serviceWorker) return;
    navigator.serviceWorker.register(m[1] + 'jeu-sw.js', { scope: m[0] }).then(function () { return navigator.serviceWorker.ready; }).then(function (r) {
      setTimeout(function () { r.active.postMessage({ garde: [location.href.split('#')[0]].concat(performance.getEntriesByType('resource').map(function (x) { return x.name; })) }); }, 8000);
    }).catch(function () {});
  }
  function start() {
    icone(); ligneAccueil(); horsLigne();
    build();
    panel.addEventListener('click', onPanel);
    render();
  }
  loadSess(); readLost(); rightOwner();
  if (sess) try { _rem.call(LS, 'tim_perdu'); } catch (e) {}
  emptyStart = !Object.keys(snapshot()).length;
  var mk0 = readMarker();
  if (sess) initialSync(!!mk0 && mk0.hash === hash(snapshot()));      // démarre tout de suite : la sauvegarde en ligne est appliquée avant que le jeu ne charge sa progression
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.TimAccount = { session: function () { return sess; }, saveNow: function () { ready = true; return push(false, true); }, game: GAME,
    rpc: function (name, args) { return api('/rest/v1/rpc/' + encodeURIComponent(name), { method: 'POST', body: JSON.stringify(args || {}) }); } };
})();
