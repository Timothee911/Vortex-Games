/* Night Ghost Games : service worker. Il garde la boutique en mémoire pour qu'elle s'ouvre vite, même avec une mauvaise connexion.
   Les jeux et la base de données (comptes, avis) ne passent jamais par ici : ils restent toujours en direct. */
const VERSION = 'vortex-v36';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'favicon.svg', 'i18n.js', 'tim-account.js', 'data.json', 'app.js', 'jeux.js', 'textes.js', 'compte.js', 'style.css', 'compte.html', 'fonts/archivo.woff2', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k.startsWith('vortex-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;           // Supabase, polices, etc. : en direct
  const path = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (/^(cavale|defense-de-base|nuit-sans-fin|hill-rush|petit-roi|gravolt|video|android)\//.test(path)) return;                  // les jeux hébergés ici et les vidéos : en direct
  const isImg = /^(img|icons)\//.test(path) || /\.(png|jpg|jpeg|webp|svg)$/.test(path);
  if (isImg) {                                                                // images : d'abord la copie, puis mise à jour discrète
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  e.respondWith(fetch(req).then(r => {                                        // page, scripts, données : d'abord le réseau, copie en secours
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match(req).then(h => h || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
