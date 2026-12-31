/* Les jeux et les actualités. Pour ajouter un jeu, copie un bloc et mets ses images dans img/. */
const BASE = 'https://timothee911.github.io/';

const JEUX = [
  {
    id: 'gravolt', slug: 'gravolt', nom: 'Gravolt', genre: 'Arcade moto', famille: 'Course', dim: '2D', tel: true, sortie: '2026-12-31', maj: '2026-12-31',
    url: BASE + 'Vortex-Games/gravolt/', video: true, shots: 6, pos: '62% 45%', teinte: '#4a1f7a',
    court: 'Une moto, un seul bouton, une piste néon qui ne finit jamais.',
    texte: ['Appuie pour accélérer. En l’air, garde le doigt posé et la moto part en salto : relâche au bon moment pour retomber sur ses roues.', 'La piste change à chaque partie, et chaque monde a sa règle. Les rails de Magnetic World te tiennent la tête en bas, Gravity World coupe la gravité, et Laser World se traverse par des portails.'],
    points: ['Quatre mondes, plus un monde d’événement', '42 motos et voitures à collectionner', 'Trois missions et une grosse mission, renouvelées sans arrêt', 'Loopings, scies, rails aimantés et portails', 'Un atterrissage parfait double tes saltos'],
    touches: [['Accélérer, faire un salto', 'Clic, espace ou flèche droite'], ['Pause', 'Échap ou P']],
    touchesTel: 'Pose le doigt n’importe où pour accélérer. En l’air, garde-le posé pour le salto.'
  },
  {
    id: 'stormdrop', slug: 'StormDrop', nom: 'StormDrop', genre: 'Battle royale', famille: 'Action', dim: '3D', tel: true, sortie: '2026-10-11', maj: '2026-12-08',
    url: BASE + 'StormDrop/', video: true, shots: 6, pos: '62% 40%', teinte: '#4a2f86',
    court: 'Saute sur l’île, construis et reste le dernier debout.',
    texte: ['Tu sautes d’un hélicoptère au-dessus d’une grande île, tu ramasses ce que tu trouves et tu construis pour te protéger pendant que la tempête se referme.', 'Les parties se jouent à 50 ou 100, seul, en duo ou en escouade, avec des coéquipiers et des adversaires contrôlés par le jeu.'],
    points: ['Cinq repaires de boss à prendre d’assaut', 'Construction : mur, sol, rampe et toit', 'Rivière, cascade, grotte cachée et circuit sur l’île', 'Trois niveaux de difficulté'],
    touches: [['Se déplacer', 'Z Q S D'], ['Sauter', 'Espace'], ['Sprinter', 'Maj'], ['Construire', 'A, puis W X C V'], ['Recharger, interagir', 'R, E'], ['Grande carte', ',']]
  },
  {
    id: 'nfs', slug: 'nfs-game', nom: 'NFS Dubai Ultimate', genre: 'Conduite', famille: 'Course', dim: '3D', tel: false, sortie: '2026-11-15', maj: '2026-12-25',
    url: BASE + 'nfs-game/', video: true, shots: 6, pos: '40% 60%', teinte: '#7a2019',
    court: 'Une carte ouverte, des routes de montagne et la police aux trousses.',
    texte: ['Roule où tu veux : forêt, désert, montagne enneigée et villes sont reliées par des routes sinueuses, avec un cycle jour et nuit et une météo qui change.', 'Drifts, vitesse et frôlements rapportent des SP. Tu les dépenses au garage pour améliorer ta voiture ou en débloquer une autre.'],
    points: ['Quatre villes : Port Rimal, Saqr City, Al Waha et Qasr Al Sahra', '24 planques d’où partir sur la carte', 'Moteur, turbo, pneus, peinture et plaque à modifier', 'Radars, défis chronométrés et poursuites', 'Mode photo'],
    touches: [['Accélérer, freiner', 'Z, S'], ['Tourner', 'Q, D'], ['Frein à main', 'Espace'], ['Nitro', 'Maj'], ['Carte', 'M'], ['Mode photo', 'P']]
  },
  {
    id: 'cavale', slug: 'cavale', nom: 'Cavale', genre: 'Course-poursuite', famille: 'Course', dim: '3D', tel: true, sortie: '2026-12-10', maj: '2026-12-15',
    url: BASE + 'Vortex-Games/cavale/', video: true, shots: 4, pos: '35% 60%', teinte: '#1f2c63',
    court: 'Sème la police, ramasse l’or, ne t’arrête jamais.',
    texte: ['Toute la ville est à tes trousses : patrouilles, motos, SWAT, puis l’hélicoptère. Tiens le plus longtemps possible et ramasse l’or au passage.', 'L’or sert à acheter de nouvelles voitures, de la petite citadine au tank urbain.'],
    points: ['16 voitures à débloquer', 'Quatre boosts : onde de choc, aimant, voiture explosive, ressort', 'Missions et cadeau du jour', 'Tremplins et lampadaires à faire tomber'],
    touches: [['Accélérer, freiner', 'Flèches haut et bas'], ['Tourner', 'Flèches gauche et droite'], ['Nitro', 'Maj'], ['Frein à main', 'Espace'], ['Boosts', '1 à 4'], ['Pause', 'P']],
    touchesTel: 'Glisse le pouce gauche pour tourner.'
  },
  {
    id: 'crown', slug: 'crown-and-stone', nom: 'Crown & Stone', genre: 'Construction', famille: 'Stratégie', dim: '3D', tel: true, sortie: '2026-12-10', maj: '2026-12-30',
    url: BASE + 'crown-and-stone/', video: true, shots: 5, pos: '48% 50%', teinte: '#24508f',
    court: 'D’un campement à une cité fortifiée.',
    texte: ['Au départ, une tente et une enceinte vide. Récolte la pierre, le bois, le blé et l’or, puis bâtis ta cité bâtiment par bâtiment.', 'L’hôtel de ville monte jusqu’au niveau 15 et change d’allure à chaque niveau. Autour, tu formes chevaliers, cavaliers, archers et balistes.', 'Trace tes routes case par case, et cherche de nouvelles technologies à l’Académie.'],
    points: ['Quinze hôtels de ville différents', 'Quatre ressources à produire et à stocker', 'Remparts et porte à renforcer', 'Patrouilles qui rapportent du butin'],
    touches: [['Se déplacer', 'Glisser'], ['Zoomer', 'Molette'], ['Choisir un bâtiment', 'Clic'], ['Bâtir', 'Bouton Construire']],
    touchesTel: 'Glisse pour te déplacer, pince pour zoomer. Le jeu reste en paysage.'
  },
  {
    id: 'defense', slug: 'defense-de-base', nom: 'Défense de base', genre: 'Tower defense', famille: 'Stratégie', dim: '2D', tel: true, sortie: '2026-12-10', maj: '2026-12-15',
    url: BASE + 'Vortex-Games/defense-de-base/', video: true, shots: 4, pos: '68% 50%', teinte: '#4a2a63',
    court: 'Trente vagues, un château, aucune seconde chance.',
    texte: ['Des portails s’ouvrent et les monstres suivent le chemin jusqu’à ton château. Place tes tours au bon endroit et améliore-les entre deux vagues.', 'Quand ça déborde, il reste le gel total et la frappe nucléaire.'],
    points: ['18 cartes, de la forêt au volcan', 'Six tours, dont laser, glace et missiles', 'Trois boss : Golem, Reine araignée, Dragon ancien', 'Trois difficultés, puis un mode infini'],
    touches: [['Placer une tour', 'Clic'], ['Lancer la vague', 'N'], ['Pause', 'Espace'], ['Annuler', 'Échap']],
    touchesTel: 'Touche une tour, puis une case. Le jeu reste en paysage.'
  },
  {
    id: 'survival', slug: 'survival-battle', nom: 'Survival Battle', genre: 'Survie', famille: 'Action', dim: '2D', tel: true, sortie: '2026-11-15', maj: '2026-12-23',
    url: BASE + 'survival-battle/', video: true, shots: 4, pos: '72% 40%', teinte: '#7d2d0d',
    court: 'Une base, trois dimensions, des zombies partout.',
    texte: ['Défends ta base contre des vagues de zombies vus de dessus. Entre deux vagues, choisis une récompense et prépare la suite.', 'Un portail mène aux dimensions suivantes : après la Terre, la ville cyber, puis le magma.'],
    points: ['Trois classes : Éclaireur, Tank, Ingénieur', 'Un boss toutes les cinq vagues', 'Mines, barils explosifs et tourelles', 'Améliorations gardées entre les parties avec un compte'],
    touches: [['Se déplacer', 'Z Q S D'], ['Viser et tirer', 'Souris'], ['Esquiver', 'Espace'], ['Changer d’arme', '1, 2, 3'], ['Ouvrir le portail', 'P']],
    touchesTel: 'Pouce gauche pour bouger, pouce droit pour viser.'
  },
  {
    id: 'echecs', slug: 'echecs-a-trois-dimensions', nom: 'Échecs à trois dimensions', genre: 'Réflexion', famille: 'Réflexion', dim: '3D', tel: true, sortie: '2026-11-21', maj: '2026-12-14',
    url: BASE + 'echecs-a-trois-dimensions/', video: true, shots: 4, pos: '70% 50%', teinte: '#1c4a46',
    court: 'Cinq plateaux superposés, 125 cases, un seul roi à la fin.',
    texte: ['Les pièces montent et descendent d’un plateau à l’autre. Une pièce s’ajoute aux classiques : la licorne, qui traverse les trois axes en diagonale.', 'Joue contre le bot, à deux sur le même écran, ou en ligne avec un ami grâce à un lien.'],
    points: ['Plusieurs niveaux de bot', 'Parties en ligne sur invitation', 'Tutoriel et puzzles', 'Un ELO qui monte et descend comme aux échecs classiques'],
    touches: [['Jouer un coup', 'Clic sur la pièce, puis sur la case'], ['Tourner la vue', 'Glisser'], ['Zoomer', 'Molette']],
    touchesTel: 'Touche une pièce, puis une case. Glisse pour tourner le plateau.'
  },
  {
    id: 'casino', slug: 'galactic-casino', nom: 'Galactic Casino', genre: 'Mini-jeux', famille: 'Hasard', dim: '2D', tel: true, sortie: '2026-11-15', maj: '2026-12-05',
    url: BASE + 'galactic-casino/', video: true, shots: 5, pos: '50% 70%', teinte: '#2b1d63',
    court: 'Quatorze mini-jeux et des crédits qui ne valent rien.',
    texte: ['Plinko, roulette, blackjack, crash, mines : quatorze mini-jeux dans un casino posé au milieu de l’espace.', 'Tout se joue avec des crédits virtuels. On ne peut ni en acheter, ni les échanger contre de l’argent.'],
    points: ['Un jeu du jour avec XP doublée', 'Trois défis renouvelés chaque jour', '19 succès et un classement', 'Thèmes et badges à débloquer'],
    touches: [['Lancer une partie', 'Espace ou Entrée'], ['Tout le reste', 'Souris']],
    touchesTel: 'Dans Canyon, pilote au doigt. Relâcher encaisse.'
  },
  {
    id: 'petit-roi', slug: 'petit-roi', nom: 'La Garde du Petit Roi', genre: 'Tower defense', famille: 'Stratégie', dim: '2D', tel: true, sortie: '2026-12-25', maj: '2026-12-31',
    url: BASE + 'Vortex-Games/petit-roi/', video: true, shots: 5, pos: '48% 40%', teinte: '#1f4a8a',
    court: 'Un petit roi à cheval, des vagues de monstres, un château à défendre.',
    texte: ['Tu joues un petit roi qui tire sans arrêt. Les monstres montent par le chemin, et chaque mort rapporte des pièces. Dépose-les sur les cases au sol pour bâtir tours, remparts et château.', 'Huit arènes de plus en plus dures, avec géants, mini-boss et boss. Entre deux combats, le lobby offre une boutique, des coffres, des styles de héros et de bâtiments, des défis entre amis et un passe de combat.'],
    points: ['Tours et remparts jusqu’au niveau 9', 'Huit arènes, de la vallée au royaume céleste', 'Cinq coffres de rareté différente', 'Huit styles de héros et cinq styles de bâtiments'],
    touches: [['Se déplacer', 'Z Q S D ou flèches, ou glisser à la souris'], ['Pause', 'Échap']],
    touchesTel: 'Glisse le doigt pour déplacer le roi. Il tire tout seul.'
  },
  {
    id: 'hillrush', slug: 'hill-rush', nom: 'Hill Rush', genre: 'Course de collines', famille: 'Course', dim: '2D', tel: true, sortie: '2026-12-23', maj: '2026-12-25',
    url: BASE + 'Vortex-Games/hill-rush/', video: true, shots: 5, pos: '66% 45%', teinte: '#17585f',
    court: 'Une pédale de gaz, une de frein, et des collines qui te retournent.',
    texte: ['Tu conduis vu de côté, avec deux pédales. Garder le pied au plancher ne suffit pas : l’avant se lève, et la voiture finit sur le toit. Il faut doser, freiner en l’air et bien retomber.', 'En coupe, tu affrontes trois adversaires en une à quatre étapes. En Aventure, tu roules le plus loin possible avant la panne sèche.'],
    points: ['Quatorze véhicules à débloquer, du scooter au tank', 'Dix mondes avec tremplins, ravins, grottes et chemins à deux étages', 'Trois épreuves différentes chaque jour', 'Un éditeur pour dessiner tes pistes et les partager avec un code'],
    touches: [['Accélérer, freiner', 'Flèches droite et gauche, ou D et Q'], ['Basculer en l’air', 'Les mêmes touches'], ['Pause', 'Échap'], ['Couper le son', 'M']],
    touchesTel: 'Frein sous le pouce gauche, gaz sous le pouce droit. Le jeu reste en paysage.'
  },
  {
    id: 'nuit', slug: 'nuit-sans-fin', nom: 'Nuit Sans Fin', genre: 'Survie', famille: 'Action', dim: '2D', tel: true, sortie: '2026-12-23', maj: '2026-12-23',
    url: BASE + 'Vortex-Games/nuit-sans-fin/', video: true, shots: 5, pos: '72% 50%', teinte: '#3a2489',
    court: 'Dix minutes à tenir, seul contre des centaines de monstres.',
    texte: ['Ton héros attaque tout seul. Toi, tu choisis où aller : esquive, ramasse les gemmes et ne te laisse pas encercler.', 'À chaque niveau, tu prends une carte parmi trois. Une arme au maximum, associée au bon bonus, évolue et change de forme. Au bout de dix minutes, le Roi sans Sommeil arrive.'],
    points: ['Quatre héros, chacun avec son arme de départ', 'Huit armes et leurs huit évolutions', 'Vingt vagues, trois mini-boss et un boss final', 'Une forêt, un cimetière, un temple et un marais à explorer', 'Des pièces à gagner pour des améliorations permanentes'],
    touches: [['Se déplacer', 'Z Q S D ou flèches'], ['Choisir une carte', 'Clic, ou 1 à 3'], ['Pause', 'Échap']],
    touchesTel: 'Pose le pouce n’importe où et glisse pour bouger. Ça marche en portrait comme en paysage.'
  },
  {
    id: 'headclash', slug: 'Head-Clash', nom: 'Head Clash', genre: 'Football arcade', famille: 'Sport', dim: '2D', tel: true, sortie: '2026-12-23', maj: '2026-12-23',
    url: BASE + 'Head-Clash/', video: true, shots: 5, pos: '46% 60%', teinte: '#26307a',
    court: 'Deux grosses têtes, un ballon, soixante secondes.',
    texte: ['Un duel de football vu de côté. Tu cours, tu sautes, tu tapes de la tête ou du pied, et celui qui marque le plus en une minute gagne. En cas d’égalité, le but en or décide.', 'La jauge se remplit pendant le match. Une fois pleine, elle lance le super tir de ton personnage : boule de feu, ballon glacé, tornade, ballon géant… L’adversaire peut le contrer s’il tire au bon moment.'],
    points: ['Huit personnages, chacun avec son super tir', 'Match rapide, tournoi de huit ou duel à deux sur le même écran', 'Quatre stades : rue, plage, neige et stade de nuit', 'Des pièces à gagner pour débloquer personnages et stades'],
    touches: [['Se déplacer', 'Q et D'], ['Sauter', 'Z'], ['Tirer', 'F'], ['Super tir', 'G'], ['Joueur 2', 'Flèches, K et L'], ['Pause', 'Échap']],
    touchesTel: 'Les boutons sont sous tes pouces. À deux, chacun prend un côté de l’écran.'
  }
];

/* Applications Android du dossier android/ : nom du fichier, taille en Mo */
const APKS = { 'gravolt': ['Gravolt', 1], 'stormdrop': ['StormDrop', 3], 'nfs': ['NFS-Dubai-Ultimate', 68], 'cavale': ['Cavale', 1], 'crown': ['Crown-and-Stone', 1], 'defense': ['Defense-de-base', 1], 'survival': ['Survival-Battle', 10], 'echecs': ['Echecs-a-trois-dimensions', 2], 'casino': ['Galactic-Casino', 1], 'petit-roi': ['La-Garde-du-Petit-Roi', 17], 'hillrush': ['Hill-Rush', 1], 'nuit': ['Nuit-Sans-Fin', 1], 'headclash': ['Head-Clash', 1] };

const ACTUS = [
  { id: 'gravolt', date: '2026-12-31', jeu: 'gravolt', img: 'actu-gravolt', titre: 'Gravolt arrive sur Night Ghost Games', chapo: 'De la moto arcade en 2D, avec un seul bouton et une piste sans fin.',
    corps: ['Appuie pour accélérer, garde le doigt posé en l’air pour faire un salto, relâche pour te poser. Il n’y a rien d’autre à apprendre.', 'Quatre mondes sont ouverts dès le départ : une ville classique, des rails aimantés, des zones sans gravité et des portails à traverser.', 'Le tracé est différent à chaque partie. Les diamants ramassés servent à débloquer des motos, des couleurs et des traînées.'] },
  { id: 'petit-roi-arenes', date: '2026-12-31', jeu: 'petit-roi', img: 'actu-roi-arenes', titre: 'Le Petit Roi passe à huit arènes', chapo: 'Cinq nouveaux mondes, des tours jusqu’au niveau 9 et de nouveaux coffres.',
    corps: ['Marais Maudit, Volcan Ardent, Îles aux Palmiers, Vallée de Cristal et Royaume Céleste s’ajoutent aux trois premières arènes. La dernière compte 40 vagues.', 'Les tours et les remparts montent jusqu’au niveau 9, et leur allure change à chaque niveau. Plus l’arène est avancée, plus tu peux les améliorer.', 'Les coffres gagnés s’ouvrent maintenant après un délai : 6 heures pour un commun, 36 heures pour un épique ou un légendaire. Les écrans de victoire et de défaite sont neufs.'] },
  { id: 'nightghost', date: '2026-12-31', img: 'actu-nightghost', titre: 'Le site s’appelle Night Ghost Games', chapo: 'Un nouveau nom pour le site, le Store et l’application.',
    corps: ['La nouvelle adresse est nightghost-games.pages.dev.', 'Les jeux, ton compte et ta progression ne changent pas.', 'Sur Android, télécharge l’application Night Ghost Games et installe-la par-dessus l’ancienne, sans la désinstaller.'] },
  { id: 'petit-roi-camp', date: '2026-12-30', jeu: 'petit-roi', img: 'actu-roi-camp', titre: 'Un camp royal derrière le château', chapo: 'La Garde du Petit Roi refait ses deux camps, et le château peut s’écrouler.',
    corps: ['Des tentes, un feu et des gardes occupent le haut de la carte. En bas, le camp ennemi a été redessiné.', 'En cas de défaite, le château se fissure et tombe en morceaux. Les flèches ont aussi un nouvel effet.'] },
  { id: 'crown-ville', date: '2026-12-30', jeu: 'crown', img: 'actu-crown-ville', titre: 'Crown & Stone rebâtit toute sa ville', chapo: 'Des bâtiments redessinés, des routes à tracer et une Académie.',
    corps: ['Tu poses maintenant tes routes case par case, pour relier les bâtiments comme tu veux.', 'L’Académie s’ouvre au niveau 3 de l’hôtel de ville. On y cherche les technologies qui débloquent de nouvelles troupes et renforcent l’armée.', 'Le jeu est aussi beaucoup plus fluide.'] },
  { id: 'un-compte', date: '2026-12-30', img: 'actu-un-compte', titre: 'Connecte-toi une fois, joue partout', chapo: 'Sur Android, les applications des jeux reprennent ton compte toutes seules.',
    corps: ['Connecte-toi dans l’application Night Ghost Games : les jeux installés sur le même téléphone te reconnaissent à l’ouverture.', 'Si tu te déconnectes dans une application, tu es déconnecté des autres aussi.'] },
  { id: 'paysage', date: '2026-12-30', img: 'actu-paysage', titre: 'Huit jeux s’ouvrent directement en paysage', chapo: 'Même quand la rotation du téléphone est bloquée.',
    corps: ['Head Clash, Cavale, NFS Dubai Ultimate, StormDrop, Crown & Stone, Survival Battle, Défense de base et Hill Rush se couchent tout seuls sur Android.', 'Pour en profiter, télécharge à nouveau le jeu depuis le Store.'] },
  { id: 'iphone', date: '2026-12-26', img: 'actu-iphone', titre: 'Les jeux arrivent sur iPhone', chapo: 'Un bouton « Obtenir » ouvre le jeu, et son icône peut rejoindre l’écran d’accueil.',
    corps: ['Dans le Store, appuie sur « Obtenir » : le jeu s’ouvre tout de suite. Pour garder son icône, appuie sur Partager, puis « Sur l’écran d’accueil ».', 'Le jeu s’ouvre ensuite en plein écran, comme une application. Connecte-toi une fois dans chaque jeu ajouté pour garder ta progression.'] },
  { id: 'icones', date: '2026-12-26', img: 'actu-icones', titre: 'Huit jeux ont une nouvelle icône', chapo: 'Un dessin par jeu, facile à reconnaître sur l’écran du téléphone.',
    corps: ['NFS Dubai Ultimate, Cavale, Défense de base, Survival Battle, La Garde du Petit Roi, Hill Rush, Nuit Sans Fin et Head Clash changent d’icône.', 'Pour la voir sur Android, télécharge à nouveau le jeu et installe-le par-dessus l’ancien, sans le désinstaller.'] },
  { id: 'petit-roi-niveau-4', date: '2026-12-26', jeu: 'petit-roi', img: 'actu-roi-niveau4', titre: 'Le Petit Roi bâtit jusqu’au niveau 4', chapo: 'Des tours et des remparts plus solides, et de nouveaux emplacements.',
    corps: ['Les tours et les remparts gagnent un quatrième niveau, avec leur propre allure.', 'Neuf tours et deux remparts de plus peuvent se construire le long du chemin.', 'Les ennemis frappent maintenant les remparts et le château, et les deux dernières arènes sont plus dures.'] },
  { id: 'telecharger', date: '2026-12-26', img: 'actu-telecharger', titre: 'Tous les jeux se téléchargent sur Android', chapo: 'Chaque jeu a maintenant sa propre application, avec son icône.',
    corps: ['Tu choisis un jeu dans le Store, tu l’installes, et il s’ouvre en plein écran depuis ton téléphone ou ta tablette.', 'Tout le jeu est dans l’application : rien d’autre à télécharger, et il marche sans internet. Seul Galactic Casino a toujours besoin du réseau.', 'Sur ordinateur, les jeux se lancent toujours depuis le site. Avec ton compte, tu retrouves ta progression partout.'] },
  { id: 'nfs-villes', date: '2026-12-25', jeu: 'nfs', img: 'nfs-1', titre: 'NFS Dubai Ultimate refait toute sa carte', chapo: 'Villes, routes, montagnes, arbres et lumière : presque tout a changé.',
    corps: ['Les villes ont de vrais toits, des façades en relief et de nouvelles tours. Autour, on traverse des faubourgs, des jardins et des panneaux d’entrée.', 'Les routes changent selon la zone, avec bordures, caniveaux et glissières. Les arbres et l’herbe sont en 3D.', 'La voiture a été reprise elle aussi : rendu, feux, bruit du moteur et conduite.', 'Le menu EasyDrive s’ouvre en roulant avec la touche F. Il guide jusqu’aux planques, aux défis, aux ateliers et aux radars.'] },
  { id: 'hill-rush-garage', date: '2026-12-25', jeu: 'hillrush', img: 'hillrush-2', titre: 'Hill Rush refait son garage', chapo: 'Un garage plus clair, des pages à glisser et un écran de chargement.',
    corps: ['Tes véhicules se choisissent dans un garage redessiné, avec leurs améliorations juste en dessous.', 'Les pages du menu se changent en glissant le doigt.'] },
  { id: 'petit-roi', date: '2026-12-25', jeu: 'petit-roi', img: 'actu-roi-arrive', titre: 'La Garde du Petit Roi arrive sur Night Ghost Games', chapo: 'Un petit roi à cheval, des vagues de monstres et un château à défendre.',
    corps: ['Le roi tire tout seul. Toi, tu le déplaces, tu ramasses l’or des monstres et tu le déposes sur les cases au sol pour bâtir tours, remparts et château.', 'Trois arènes s’enchaînent : la Vallée Verte et ses 10 vagues, les Dunes Rouges et leurs 14 vagues, puis le Pic Gelé et ses 18 vagues. Des géants en armure se mêlent aux vagues, et un seigneur de guerre attend à la dernière.', 'Entre deux combats, tu ouvres des coffres et tu changes l’allure du roi et de ses bâtiments. On y joue au clavier, à la souris ou au doigt.', 'Avec un compte Night Ghost Games, tes pièces, tes styles et tes arènes te suivent d’un appareil à l’autre.'] },
  { id: 'sauvegarde-solide', date: '2026-12-23', img: 'actu-compte', titre: 'Ta progression est mieux protégée', chapo: 'La sauvegarde en ligne a été revue pour tous les jeux reliés au compte.',
    corps: ['Une ancienne partie ne peut plus en remplacer une plus récente, même avec le jeu ouvert sur deux appareils.', 'Si internet coupe, ta partie reste sur l’appareil et repart en ligne toute seule.', 'Une partie remplacée est gardée en secours. Tu la retrouves dans le jeu, en appuyant sur le badge de ton compte.'] },
  { id: 'crown-quinze', date: '2026-12-23', jeu: 'crown', img: 'actu-crown-quinze', titre: 'Crown & Stone monte au niveau 15', chapo: 'Trois hôtels de ville de plus, avec leurs bâtiments et leurs remparts.',
    corps: ['Les niveaux 13, 14 et 15 s’ajoutent aux douze premiers. Chacun a son hôtel de ville.', 'Une partie jouée sans internet est gardée, puis envoyée au retour du réseau.'] },
  { id: 'head-clash-refonte', date: '2026-12-23', jeu: 'headclash', img: 'headclash-3', titre: 'Head Clash change de look', chapo: 'Huit personnages et quatre stades redessinés, et un ballon qui prend de l’effet.',
    corps: ['La tête, le corps et les pieds touchent maintenant le ballon chacun à leur façon.', 'Les joueurs peuvent entrer jusqu’au fond de la cage, et les boutons sont plus clairs.', 'Le jeu est aussi plus fluide : il s’allège tout seul quand l’appareil a du mal.'] },
  { id: 'survival-refonte', date: '2026-12-23', jeu: 'survival', img: 'survival-hero-s', titre: 'Survival Battle change de visage', chapo: 'Des décors, des personnages et des zombies réalistes, et un nouveau lobby.',
    corps: ['Chaque classe a son image dans le lobby, où l’on choisit aussi sa zone, sa difficulté et ses améliorations.', 'En partie, les armes ont un chargeur à recharger et chaque classe a sa capacité.', 'Le son est neuf : bruitages, musiques et ambiance propre à chaque zone.'] },
  { id: 'nuit-decors', date: '2026-12-23', jeu: 'nuit', img: 'nuit-2', titre: 'Nuit Sans Fin refait ses décors', chapo: 'De nouveaux décors, quelques heures après son arrivée.',
    corps: ['Les images et la vidéo de sa fiche ont été refaites pour les montrer.'] },
  { id: 'hill-rush-dispositifs', date: '2026-12-23', jeu: 'hillrush', img: 'hillrush-5', titre: 'Hill Rush refait ses voitures', chapo: 'Quatorze véhicules redessinés, et douze dispositifs à monter dessus.',
    corps: ['Carrosseries, roues, suspensions et pilotes ont été refaits, avec bien plus de détails.', 'Les dispositifs se trouvent dans les coffres. L’aimant attire les pièces, les ailes font planer, l’arceau protège la tête.', 'Chaque véhicule en porte jusqu’à trois. Les emplacements s’ouvrent en améliorant le véhicule.', 'Les dix mondes ont aussi de nouveaux décors : volcans, voiliers, château de sucre, base lunaire.'] },
  { id: 'hill-rush', date: '2026-12-23', jeu: 'hillrush', img: 'hillrush-1', titre: 'Hill Rush démarre', chapo: 'De la course de collines en 2D, avec quatorze véhicules et un éditeur de pistes.',
    corps: ['Six mondes pour les coupes, contre trois adversaires, et quatre mondes sans fin en Aventure. Chacun a ses obstacles : champignons à sauter, ponts sur la plage, toits de la ville.', 'Au garage, les véhicules à débloquer attendent derrière un rideau transparent. Moteur, suspension, pneus et réservoir s’améliorent.', 'Avec un compte Night Ghost Games, tes pièces, tes véhicules et tes pistes te suivent d’un appareil à l’autre.'] },
  { id: 'nuit-sans-fin', date: '2026-12-23', jeu: 'nuit', img: 'nuit-1', titre: 'Nuit Sans Fin arrive sur Night Ghost Games', chapo: 'Dix minutes à survivre en pleine nuit, avec un héros qui attaque tout seul.',
    corps: ['Quatre héros, huit armes et vingt vagues de monstres. Chaque niveau propose trois cartes, et les bonnes associations font évoluer les armes.', 'Trois mini-boss barrent la route avant le Roi sans Sommeil, le boss de la dixième minute. Même perdue, une partie rapporte des pièces pour devenir plus fort.', 'On y joue au clavier ou d’un seul pouce, en portrait ou en paysage. Avec un compte Night Ghost Games, tes pièces et tes héros te suivent d’un appareil à l’autre.'] },
  { id: 'head-clash', date: '2026-12-23', jeu: 'headclash', img: 'headclash-1', titre: 'Head Clash arrive sur Night Ghost Games', chapo: 'Du football à grosses têtes, en matchs d’une minute, seul ou à deux.',
    corps: ['Huit personnages, huit super tirs et quatre stades où le ballon ne rebondit pas pareil. Le sable le freine, la neige fait glisser les joueurs.', 'On y joue au clavier ou au doigt, contre l’ordinateur, en tournoi, ou à deux sur le même écran.', 'Avec un compte Night Ghost Games, tes pièces, tes déblocages et ton tournoi en cours te suivent d’un appareil à l’autre.'] },
  { id: 'crown-telephone', date: '2026-12-22', jeu: 'crown', img: 'actu-crown-tel', titre: 'Crown & Stone passe sur téléphone', chapo: 'La cité se bâtit maintenant au doigt, avec un menu Construire réparé et un jeu plus léger.',
    corps: ['Le menu Construire défile correctement, au doigt comme à la souris. Les décors du menu et des troupes ont été redessinés.', 'Le jeu démarre aussi sur les appareils où la 3D est bloquée, grâce à un moteur de secours. Il a été allégé au passage.', 'La veille, douze hôtels de ville avaient déjà remplacé l’ancien modèle : un par niveau.'] },
  { id: 'cinq-langues', date: '2026-12-19', img: 'actu-langues', titre: 'Le site parle cinq langues', chapo: 'Français, anglais, espagnol, allemand et italien.',
    corps: ['Un bouton en forme de globe permet de changer la langue du site.', 'Les descriptions des jeux sont traduites elles aussi.'] },
  { id: 'application', date: '2026-12-17', img: 'actu-application', titre: 'Night Ghost Games s’installe comme une application', chapo: 'Sur téléphone et sur ordinateur, avec sa propre icône.',
    corps: ['Le bouton Installer ajoute Night Ghost Games à l’écran d’accueil. Le site s’ouvre alors sans la barre du navigateur.', 'Le même jour, le profil s’est enrichi : une bio, la liste de tes avis, le changement d’e-mail et la suppression du compte.'] },
  { id: 'sauvegardes', date: '2026-12-15', jeu: 'defense', img: 'defense-1', titre: 'Cavale et Défense de base gardent ta progression', chapo: 'Les deux derniers jeux arrivés sont reliés au compte Night Ghost Games.',
    corps: ['Connecte-toi une fois sur Night Ghost Games et ta progression te suit dans les deux jeux, sur tous tes appareils.', 'Sans compte, tout reste jouable, mais la partie repart de zéro au rechargement.'] },
  { id: 'avis', date: '2026-12-14', img: 'actu-avis', titre: 'Notes et commentaires sur chaque jeu', chapo: 'Chaque jeu a maintenant sa fiche, avec des captures et les avis des joueurs.',
    corps: ['Il faut un compte pour laisser un avis : une note de une à cinq étoiles et un commentaire si tu veux.', 'Tu peux modifier ou supprimer ton avis à tout moment.'] },
  { id: 'cavale-arrive', date: '2026-12-10', jeu: 'cavale', img: 'cavale-2', titre: 'Cavale démarre', chapo: 'Une course-poursuite en 3D dans une ville pleine de policiers.',
    corps: ['Seize voitures, quatre boosts et une police qui monte en puissance, des patrouilles à l’hélicoptère.', 'Défense de base et Crown & Stone sont arrivés le même jour.'] },
  { id: 'nouvelle-ile', date: '2026-12-08', jeu: 'stormdrop', img: 'stormdrop-5', titre: 'StormDrop change d’île', chapo: 'Carte agrandie, rivière, cascade, grotte et circuit.',
    corps: ['L’île a gagné du relief : une rivière se jette dans une cascade, une grotte se cache dans la montagne et un circuit sinueux traverse le désert.', 'Les falaises sont devenues infranchissables et les maisons sont calées sur la grille, pour construire à l’intérieur sans traverser les murs.'] },
  { id: 'planques', date: '2026-12-06', jeu: 'nfs', img: 'nfs-2', titre: '24 planques sur la carte de NFS Dubai Ultimate', chapo: 'Choisis d’où tu pars, et profite d’un jeu plus fluide.',
    corps: ['Les 24 planques portent un nom et sont réparties par zone. Clique sur l’une d’elles depuis la carte du garage pour y commencer ta partie.', 'Les routes et le terrain au loin sont regroupés et la résolution s’adapte, pour garder un jeu fluide.'] },
  { id: 'decors-survival', date: '2026-12-05', jeu: 'survival', img: 'survival-3', titre: 'De nouveaux décors pour Survival Battle', chapo: 'Un fond par dimension, calculé en 3D.',
    corps: ['Le lobby, la Terre, la ville cyber et le magma ont chacun leur décor.'] },
  { id: 'lobby-casino', date: '2026-12-02', jeu: 'casino', img: 'casino-2', titre: 'Galactic Casino refait son lobby', chapo: 'Jeu du jour, recherche, catégories et classement.',
    corps: ['Le lobby met en avant un jeu différent chaque jour, avec XP doublée. Une recherche et des catégories aident à s’y retrouver parmi les quatorze mini-jeux.', 'Les pages Boutique, Profil et Classement ont été refaites.'] }
];
