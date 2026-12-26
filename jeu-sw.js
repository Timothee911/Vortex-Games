/* Jeux ouverts depuis l'écran d'accueil d'un iPhone : garde une copie du jeu pour y jouer sans internet.
   Enregistré par tim-account.js, un par jeu. La version en ligne passe toujours d'abord. */
const COPIE = 'jeu-' + new URL(self.registration.scope).pathname;
const AILLEURS = /^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/;   // bibliothèques et polices : elles ne changent pas
const bon = r => r.status === 200 || r.type === 'opaque';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => {   // ce que la page avait chargé avant nous
  if (!e.data || !Array.isArray(e.data.garde)) return;
  e.waitUntil(caches.open(COPIE).then(async c => {
    for (const u of e.data.garde) { try {
      const x = new URL(u); if (x.origin !== location.origin && !AILLEURS.test(x.hostname)) continue;
      if (await c.match(u)) continue;
      const r = await fetch(u, x.origin === location.origin ? {} : { mode: 'cors' }); if (r.status === 200) await c.put(u, r);
    } catch (err) { /* la prochaine fois */ } }
  }));
});
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), ici = u.origin === location.origin;
  if (q.method !== 'GET' || q.headers.has('range') || !ici && !AILLEURS.test(u.hostname)) return;
  e.respondWith(caches.open(COPIE).then(async c => {
    if (!ici) { const h = await c.match(q); if (h) return h; }
    try { const r = await fetch(q); if (bon(r)) c.put(q, r.clone()).catch(() => {}); return r; }
    catch (err) { return await c.match(q, { ignoreSearch: q.mode === 'navigate' }) || Response.error(); }
  }));
});
