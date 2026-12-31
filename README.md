# Night Ghost Games

Le site principal : https://timothee911.github.io/Vortex-Games/

- `index.html` : accueil, jeux, actualités, à propos, aide
- `compte.html` : connexion, profil et espace admin
- `cavale/`, `defense-de-base/`, `nuit-sans-fin/`, `hill-rush/`, `petit-roi/` et `gravolt/` : les six jeux hébergés ici (le code source de Hill Rush est dans le dépôt Hill-Rush)
- `tim-account.js` : la sauvegarde en ligne utilisée par tous les jeux, ne pas déplacer
- `data.json` : jeux visibles, annonce et maintenance, modifiés depuis l'admin

## Modifier le site
- `jeux.js` : les jeux et les actualités. Pour une nouvelle actualité, copie un bloc de `ACTUS` et mets-le en premier.
- `textes.js` : les traductions (anglais, espagnol, allemand, italien).
- `img/` et `video/` : pour chaque jeu, `nom-hero.webp`, `nom-hero-s.webp`, `nom-poster.webp`, les captures `nom-1.webp`… et `nom.mp4`.

`app.js`, `compte.js`, `i18n.js`, `jeux.js`, `textes.js` et `style.css` sont les mêmes dans les dépôts Vortex-Games et Vortex-Games-Store : une modification se copie dans les deux.
