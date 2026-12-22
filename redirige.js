/* Liens de compte (confirmation d'e-mail, mot de passe oublié, connexion depuis un jeu, profil…) : ils passent par compte.html. */
(function () {
  if (top !== self) try { top.location = self.location.href; } catch (e) { document.documentElement.style.display = 'none'; }
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.invitation = e; });   // pour le bouton Installer
  function trie() {
    var h = location.hash.slice(1);
    if (!h) return;
    var page = /^(accueil|jeux|actus|actu-[a-z0-9-]+|apropos|aide|compte|confidentialite|store[a-z-]*|jeu-.+|contenu)$/.test(h);
    if (!page && (/^(connexion|profil)$/.test(h) || /(^|&)(access_token|error)=/.test(h) || h.length >= 20)) location.replace('compte.html' + location.search + '#' + h);
  }
  trie();
  addEventListener('hashchange', trie);   // le site peut déjà être ouvert quand on suit le lien
})();
