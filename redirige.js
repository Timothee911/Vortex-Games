/* Liens de compte (confirmation d'e-mail, mot de passe oublié, connexion depuis un jeu, profil…) : ils passent par compte.html. */
(function () {
  // l'adresse d'un jour (30 décembre 2026) ; l'application d'alors l'utilise encore
  if (/^chenzen-games\./.test(location.hostname) && !/VortexGamesAppli/.test(navigator.userAgent)) return location.replace('https://nightghost-games.pages.dev' + location.pathname + location.search + location.hash);
  if (top !== self) try { top.location = self.location.href; } catch (e) { document.documentElement.style.display = 'none'; }
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.invitation = e; });   // pour le bouton Installer
  // iPhone : depuis l'écran d'accueil, les jeux et la connexion doivent s'ouvrir dans la même fenêtre
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) { var man = document.querySelector('link[rel="manifest"]'); if (man) man.href = 'pwa/vortex-games.webmanifest'; }
  function trie() {
    var h = location.hash.slice(1);
    if (!h) return;
    var page = /^(accueil|jeux|actus|actu-[a-z0-9-]+|apropos|aide|compte|confidentialite|store[a-z-]*|jeu-.+|contenu)$/.test(h);
    if (!page && (/^(connexion|profil)$/.test(h) || /(^|&)(access_token|error)=/.test(h) || h.length >= 20)) location.replace('compte.html' + location.search + '#' + h);
  }
  trie();
  addEventListener('hashchange', trie);   // le site peut déjà être ouvert quand on suit le lien
})();
