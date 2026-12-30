/* Night Ghost Games : traduction du site (français, English, Español, Deutsch, Italiano)
   Le site est écrit en français. Ce fichier remplace les textes affichés par leur traduction.
   - E(fr, en, es, de, it) : une phrase du site et ses 4 traductions
   - R(regex, [en, es, de, it]) : phrases avec des nombres ou des noms ($1, $2…)
   - GT : descriptions des jeux (une par jeu, reconnue par le début du texte français)
   Une phrase sans traduction reste en français (rien ne casse). */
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
  "use strict";
  const LANGS = [["fr", "Français", "fr-FR"], ["en", "English", "en-GB"], ["es", "Español", "es-ES"], ["de", "Deutsch", "de-DE"], ["it", "Italiano", "it-IT"]];
  const POS = { en: 0, es: 1, de: 2, it: 3 };
  const D = new Map(), RULES = [];
  const E = (fr, en, es, de, it) => { D.set(fr, [en, es, de, it]); };
  const R = (re, arr) => { RULES.push([re, arr]); };
  const P = (one, many) => m => (m[1] === "1" ? one : many).replace(/\$1/g, m[1]);   // singulier / pluriel

  /* ================= Navigation, en-têtes, pages ================= */
  E("Fermer", "Close", "Cerrar", "Schließen", "Chiudi");
  E("Connexion", "Log in", "Iniciar sesión", "Anmelden", "Accedi");
  E("Se connecter", "Log in", "Iniciar sesión", "Anmelden", "Accedi");
  E("Créer un compte", "Create an account", "Crear una cuenta", "Konto erstellen", "Crea un account");
  E("Créer mon compte", "Create my account", "Crear mi cuenta", "Mein Konto erstellen", "Crea il mio account");
  E("Se connecter / créer un compte", "Log in / create an account", "Iniciar sesión / crear una cuenta", "Anmelden / Konto erstellen", "Accedi / crea un account");
  E("Navigation principale", "Main navigation", "Navegación principal", "Hauptnavigation", "Navigazione principale");
  E("Boutique", "Store", "Tienda", "Shop", "Negozio");
  E("Rechercher un jeu", "Search for a game", "Buscar un juego", "Spiel suchen", "Cerca un gioco");
  E("Installer l'appli", "Install the app", "Instalar la app", "App installieren", "Installa l'app");
  E("Mon profil", "My profile", "Mi perfil", "Mein Profil", "Il mio profilo");
  R(/^Mon profil : (.*)$/, ["My profile: $1", "Mi perfil: $1", "Mein Profil: $1", "Il mio profilo: $1"]);
  E("Langue", "Language", "Idioma", "Sprache", "Lingua");
  E("Night Ghost Games – Jouer gratuitement dans le navigateur", "Night Ghost Games – Play for free in your browser", "Night Ghost Games – Juega gratis en el navegador", "Night Ghost Games – Kostenlos im Browser spielen", "Night Ghost Games – Gioca gratis nel browser");
  E("Night Ghost Games, jeux gratuits dans le navigateur", "Night Ghost Games, free games in your browser", "Night Ghost Games, juegos gratis en el navegador", "Night Ghost Games, kostenlose Spiele im Browser", "Night Ghost Games, giochi gratuiti nel browser");
  E("Tous les jeux", "All games", "Todos los juegos", "Alle Spiele", "Tutti i giochi");
  E("Filtrer par type", "Filter by type", "Filtrar por tipo", "Nach Typ filtern", "Filtra per tipo");
  E("Tous", "All", "Todos", "Alle", "Tutti");
  E("Nouveau", "New", "Nuevo", "Neu", "Nuovo");
  E("Voir tous les jeux", "See all games", "Ver todos los juegos", "Alle Spiele ansehen", "Vedi tutti i giochi");
  E("À propos", "About", "Acerca de", "Über uns", "Informazioni");
  E("Installer Night Ghost Games", "Install Night Ghost Games", "Instalar Night Ghost Games", "Night Ghost Games installieren", "Installa Night Ghost Games");
  E("Voir le jeu", "View game", "Ver el juego", "Spiel ansehen", "Vedi il gioco");
  E("Obtenir", "Get", "Obtener", "Laden", "Ottieni");
  E("Compris", "Got it", "Entendido", "Verstanden", "Capito");
  E("Ouvre le menu de ton navigateur, puis choisis « Installer l'application » ou « Ajouter à l'écran d'accueil ».",
    "Open your browser's menu, then choose “Install app” or “Add to Home screen”.",
    "Abre el menú de tu navegador y elige «Instalar aplicación» o «Añadir a la pantalla de inicio».",
    "Öffne das Menü deines Browsers und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.",
    "Apri il menu del browser e scegli «Installa app» oppure «Aggiungi alla schermata Home».");
  E("Site en maintenance", "Site under maintenance", "Sitio en mantenimiento", "Website in Wartung", "Sito in manutenzione");
  E("Le site revient très bientôt !", "The site will be back very soon!", "¡El sitio vuelve muy pronto!", "Die Seite ist bald wieder da!", "Il sito torna prestissimo!");

  /* ================= À propos ================= */
  E("À propos de Night Ghost Games", "About Night Ghost Games", "Acerca de Night Ghost Games", "Über Night Ghost Games", "Informazioni su Night Ghost Games");
  E("Night Ghost Games est un studio indépendant de jeux vidéo. Nos jeux sont gratuits et se lancent directement dans le navigateur, sans téléchargement ni installation.",
    "Night Ghost Games is an independent video game studio. Our games are free and launch right in your browser, with no download or installation.",
    "Night Ghost Games es un estudio independiente de videojuegos. Nuestros juegos son gratuitos y se abren directamente en el navegador, sin descargas ni instalación.",
    "Night Ghost Games ist ein unabhängiges Videospielstudio. Unsere Spiele sind kostenlos und starten direkt im Browser, ohne Download und ohne Installation.",
    "Night Ghost Games è uno studio indipendente di videogiochi. I nostri giochi sono gratuiti e si avviano direttamente nel browser, senza download né installazione.");
  E("Jouer tout de suite", "Play right away", "Juega ahora mismo", "Sofort spielen", "Gioca subito");
  E("Un clic sur « Jouer » et le jeu s'ouvre dans un nouvel onglet, sur ordinateur comme sur téléphone.",
    "One click on “Play” and the game opens in a new tab, on computer or phone.",
    "Un clic en «Jugar» y el juego se abre en una pestaña nueva, tanto en ordenador como en móvil.",
    "Ein Klick auf „Spielen“ und das Spiel öffnet sich in einem neuen Tab, am Computer wie am Handy.",
    "Un clic su «Gioca» e il gioco si apre in una nuova scheda, sia su computer che su telefono.");
  E("Un compte, tous les jeux", "One account, all the games", "Una cuenta, todos los juegos", "Ein Konto, alle Spiele", "Un account, tutti i giochi");
  E("Avec un seul compte, tu gardes ta progression, tes favoris et ton profil sur tous tes appareils.",
    "With a single account, you keep your progress, favorites and profile on all your devices.",
    "Con una sola cuenta conservas tu progreso, tus favoritos y tu perfil en todos tus dispositivos.",
    "Mit einem einzigen Konto behältst du Fortschritt, Favoriten und Profil auf allen deinen Geräten.",
    "Con un solo account conservi i progressi, i preferiti e il profilo su tutti i tuoi dispositivi.");
  E("Des genres variés", "A mix of genres", "Géneros variados", "Viele verschiedene Genres", "Generi per tutti i gusti");
  E("De la course au tower defense, du battle royale aux échecs en 3D :",
    "From racing to tower defense, from battle royale to 3D chess:",
    "De las carreras al tower defense, del battle royale al ajedrez en 3D:",
    "Vom Rennspiel bis Tower Defense, vom Battle Royale bis zum 3D-Schach:",
    "Dalle corse al tower defense, dal battle royale agli scacchi in 3D:");
  E("à découvrir, et d'autres arrivent.", "to discover, and more are on the way.", "por descubrir, y vienen más.", "zu entdecken, und weitere folgen.", "da scoprire, e altri in arrivo.");
  E("plusieurs jeux", "several games", "varios juegos", "mehrere Spiele", "diversi giochi");
  E("Fait avec les joueurs", "Made with the players", "Hecho con los jugadores", "Mit den Spielern gemacht", "Fatto con i giocatori");
  E("Chaque jeu est conçu, programmé et testé en interne, puis amélioré au fil des retours. Tes notes et commentaires sur la page de chaque jeu nous aident à choisir les prochaines mises à jour.",
    "Every game is designed, programmed and tested in-house, then improved based on feedback. Your ratings and comments on each game's page help us choose the next updates.",
    "Cada juego se diseña, programa y prueba internamente, y luego se mejora con los comentarios. Tus valoraciones y comentarios en la página de cada juego nos ayudan a elegir las próximas actualizaciones.",
    "Jedes Spiel wird intern entworfen, programmiert und getestet und dann anhand des Feedbacks verbessert. Deine Bewertungen und Kommentare auf der Seite jedes Spiels helfen uns, die nächsten Updates auszuwählen.",
    "Ogni gioco è ideato, programmato e testato internamente, poi migliorato in base ai riscontri. Le tue valutazioni e i tuoi commenti nella pagina di ogni gioco ci aiutano a scegliere i prossimi aggiornamenti.");

  /* ================= Cartes de jeux ================= */
  R(/^(\d+) jeux?$/, [P("$1 game", "$1 games"), P("$1 juego", "$1 juegos"), P("$1 Spiel", "$1 Spiele"), P("$1 gioco", "$1 giochi")]);
  R(/^(\d+) jeux jouables gratuitement$/, ["$1 games, free to play", "$1 juegos gratis", "$1 kostenlose Spiele", "$1 giochi gratuiti"]);
  R(/^Capture du jeu (.+)$/, ["Screenshot of $1", "Captura de $1", "Screenshot von $1", "Schermata di $1"]);
  R(/^Voir la fiche de (.+)$/, ["View the page for $1", "Ver la ficha de $1", "Seite von $1 ansehen", "Vedi la scheda di $1"]);
  R(/^Voir la capture (\d+)$/, ["View screenshot $1", "Ver la captura $1", "Screenshot $1 ansehen", "Vedi la schermata $1"]);
  R(/^Aucun jeu ne correspond à « (.*) »\.$/, ["No game matches “$1”.", "Ningún juego coincide con «$1».", "Kein Spiel passt zu „$1“.", "Nessun gioco corrisponde a «$1»."]);
  E("Télécharger", "Download", "Descargar", "Herunterladen", "Scarica");
  E("Jouer", "Play", "Jugar", "Spielen", "Gioca");
  E("Détails", "Details", "Detalles", "Details", "Dettagli");
  E("Ajouter aux favoris", "Add to favorites", "Añadir a favoritos", "Zu Favoriten hinzufügen", "Aggiungi ai preferiti");
  E("Favori", "Favorite", "Favorito", "Favorit", "Preferito");
  E("Jouer maintenant", "Play now", "Jugar ahora", "Jetzt spielen", "Gioca ora");
  E("Boutique", "Store", "Tienda", "Shop", "Negozio");

  /* Étiquettes des jeux */
  E("Solo · Duo · Escouade", "Solo · Duo · Squad", "Solo · Dúo · Escuadra", "Solo · Duo · Trupp", "Solo · Duo · Squadra");
  E("Monde ouvert", "Open world", "Mundo abierto", "Open World", "Mondo aperto");
  E("Conduite", "Driving", "Conducción", "Fahren", "Guida");
  E("Survie", "Survival", "Supervivencia", "Überleben", "Sopravvivenza");
  E("Zombies & boss", "Zombies & bosses", "Zombis y jefes", "Zombies & Bosse", "Zombie e boss");
  E("Succès et classement", "Achievements and leaderboard", "Logros y clasificación", "Erfolge und Rangliste", "Obiettivi e classifica");
  E("Sans vrai argent", "No real money", "Sin dinero real", "Ohne echtes Geld", "Senza soldi veri");
  E("Échecs", "Chess", "Ajedrez", "Schach", "Scacchi");
  E("Multijoueur", "Multiplayer", "Multijugador", "Mehrspieler", "Multigiocatore");
  E("Construction", "Building", "Construcción", "Bauen", "Costruzione");
  E("Médiéval", "Medieval", "Medieval", "Mittelalter", "Medievale");
  E("Course-poursuite", "Chase", "Persecución", "Verfolgungsjagd", "Inseguimento");
  R(/^(\d+) mini-jeux$/, ["$1 mini-games", "$1 minijuegos", "$1 Minispiele", "$1 minigiochi"]);
  R(/^(\d+) cartes$/, ["$1 maps", "$1 mapas", "$1 Karten", "$1 mappe"]);
  R(/^(\d+) voitures$/, ["$1 cars", "$1 coches", "$1 Autos", "$1 auto"]);

  /* ================= Fiche d'un jeu : avis ================= */
  E("Avis des joueurs", "Player reviews", "Opiniones de los jugadores", "Spielerbewertungen", "Recensioni dei giocatori");
  E("Chargement des avis…", "Loading reviews…", "Cargando opiniones…", "Bewertungen werden geladen …", "Caricamento delle recensioni…");
  E("Pas encore d'avis", "No reviews yet", "Aún no hay opiniones", "Noch keine Bewertungen", "Ancora nessuna recensione");
  E("sur 5", "out of 5", "de 5", "von 5", "su 5");
  R(/^(\d+) sur 5$/, ["$1 out of 5", "$1 de 5", "$1 von 5", "$1 su 5"]);
  R(/^· (\d+) avis$/, [P("· $1 review", "· $1 reviews"), P("· $1 opinión", "· $1 opiniones"), P("· $1 Bewertung", "· $1 Bewertungen"), P("· $1 recensione", "· $1 recensioni")]);
  R(/^(\d+) avis$/, [P("$1 review", "$1 reviews"), P("$1 opinión", "$1 opiniones"), P("$1 Bewertung", "$1 Bewertungen"), P("$1 recensione", "$1 recensioni")]);
  E("Connecte-toi pour noter ce jeu et laisser un commentaire.", "Log in to rate this game and leave a comment.", "Inicia sesión para valorar este juego y dejar un comentario.", "Melde dich an, um dieses Spiel zu bewerten und einen Kommentar zu hinterlassen.", "Accedi per valutare questo gioco e lasciare un commento.");
  E("Ta note", "Your rating", "Tu valoración", "Deine Bewertung", "La tua valutazione");
  E("Ton commentaire", "Your comment", "Tu comentario", "Dein Kommentar", "Il tuo commento");
  E("Ton avis sur le jeu (facultatif)", "Your thoughts on the game (optional)", "Tu opinión sobre el juego (opcional)", "Deine Meinung zum Spiel (optional)", "La tua opinione sul gioco (facoltativo)");
  E("Modifier mon avis", "Edit my review", "Editar mi opinión", "Meine Bewertung ändern", "Modifica la mia recensione");
  E("Publier mon avis", "Post my review", "Publicar mi opinión", "Meine Bewertung veröffentlichen", "Pubblica la mia recensione");
  E("Supprimer mon avis", "Delete my review", "Eliminar mi opinión", "Meine Bewertung löschen", "Elimina la mia recensione");
  E("(toi)", "(you)", "(tú)", "(du)", "(tu)");
  E("Joueur", "Player", "Jugador", "Spieler", "Giocatore");
  E("Aucun avis pour l'instant. Sois le premier à donner le tien.", "No reviews yet. Be the first to share yours.", "Aún no hay opiniones. Sé el primero en dar la tuya.", "Noch keine Bewertungen. Gib als Erste:r deine ab.", "Ancora nessuna recensione. Sii il primo a lasciare la tua.");
  E("Suppression…", "Deleting…", "Eliminando…", "Wird gelöscht …", "Eliminazione…");
  E("Impossible de supprimer ton avis. Réessaie.", "Couldn't delete your review. Try again.", "No se pudo eliminar tu opinión. Inténtalo de nuevo.", "Deine Bewertung konnte nicht gelöscht werden. Versuche es erneut.", "Impossibile eliminare la tua recensione. Riprova.");
  E("Choisis d'abord une note de 1 à 5 étoiles.", "First choose a rating from 1 to 5 stars.", "Primero elige una nota de 1 a 5 estrellas.", "Wähle zuerst eine Bewertung von 1 bis 5 Sternen.", "Scegli prima un voto da 1 a 5 stelle.");
  E("Envoi…", "Sending…", "Enviando…", "Wird gesendet …", "Invio in corso…");
  E("Les avis ne sont pas encore activés sur le site.", "Reviews aren't enabled on the site yet.", "Las opiniones aún no están activadas en el sitio.", "Bewertungen sind auf der Seite noch nicht aktiviert.", "Le recensioni non sono ancora attive sul sito.");
  E("Impossible d'enregistrer ton avis. Réessaie dans un moment.", "Couldn't save your review. Try again in a moment.", "No se pudo guardar tu opinión. Inténtalo de nuevo en un momento.", "Deine Bewertung konnte nicht gespeichert werden. Versuche es gleich noch einmal.", "Impossibile salvare la tua recensione. Riprova tra un momento.");
  E("Ton avis est enregistré.", "Your review has been saved.", "Tu opinión se ha guardado.", "Deine Bewertung wurde gespeichert.", "La tua recensione è stata salvata.");
  E("Les avis arrivent bientôt sur Night Ghost Games.", "Reviews are coming soon to Night Ghost Games.", "Las opiniones llegarán pronto a Night Ghost Games.", "Bewertungen kommen bald zu Night Ghost Games.", "Le recensioni arriveranno presto su Night Ghost Games.");
  E("Impossible de charger les avis pour l'instant. Réessaie dans un moment.", "Couldn't load reviews right now. Try again in a moment.", "No se pudieron cargar las opiniones ahora. Inténtalo de nuevo en un momento.", "Die Bewertungen konnten gerade nicht geladen werden. Versuche es gleich noch einmal.", "Impossibile caricare le recensioni al momento. Riprova tra un momento.");
  E("Connecte-toi pour laisser un avis.", "Log in to leave a review.", "Inicia sesión para dejar una opinión.", "Melde dich an, um eine Bewertung abzugeben.", "Accedi per lasciare una recensione.");
  E("Connecte-toi pour garder tes jeux favoris.", "Log in to keep your favorite games.", "Inicia sesión para guardar tus juegos favoritos.", "Melde dich an, um deine Lieblingsspiele zu speichern.", "Accedi per salvare i tuoi giochi preferiti.");
  E("Connecte-toi pour retrouver et sauvegarder ta progression.", "Log in to get your progress back and save it.", "Inicia sesión para recuperar y guardar tu progreso.", "Melde dich an, um deinen Fortschritt wiederzufinden und zu speichern.", "Accedi per ritrovare e salvare i tuoi progressi.");

  /* ================= Compte : connexion, inscription ================= */
  E("Code reçu par e-mail (si ton e-mail en contient un)", "Code received by email (if your email contains one)", "Código recibido por correo (si tu correo incluye uno)", "Per E-Mail erhaltener Code (falls deine E-Mail einen enthält)", "Codice ricevuto via e-mail (se la tua e-mail ne contiene uno)");
  E("Valider le code", "Confirm code", "Validar el código", "Code bestätigen", "Conferma il codice");
  E("Renvoyer le code", "Resend the code", "Reenviar el código", "Code erneut senden", "Reinvia il codice");
  E("Retour", "Back", "Volver", "Zurück", "Indietro");
  E("Pseudo", "Username", "Nombre de usuario", "Benutzername", "Nome utente");
  E("Adresse e-mail", "Email address", "Correo electrónico", "E-Mail-Adresse", "Indirizzo e-mail");
  E("Mot de passe", "Password", "Contraseña", "Passwort", "Password");
  E("Confirmer le mot de passe", "Confirm password", "Confirmar la contraseña", "Passwort bestätigen", "Conferma la password");
  E("Afficher le mot de passe", "Show password", "Mostrar la contraseña", "Passwort anzeigen", "Mostra la password");
  E("Masquer le mot de passe", "Hide password", "Ocultar la contraseña", "Passwort verbergen", "Nascondi la password");
  E("Afficher / masquer", "Show / hide", "Mostrar / ocultar", "Anzeigen / verbergen", "Mostra / nascondi");
  E("Mot de passe oublié ?", "Forgot your password?", "¿Olvidaste tu contraseña?", "Passwort vergessen?", "Password dimenticata?");
  E("Mon compte", "My account", "Mi cuenta", "Mein Konto", "Il mio account");
  E("Mon pseudo", "My username", "Mi nombre de usuario", "Mein Benutzername", "Il mio nome utente");
  E("Enregistrer", "Save", "Guardar", "Speichern", "Salva");
  E("Se déconnecter", "Log out", "Cerrar sesión", "Abmelden", "Esci");
  E("Mes jeux favoris", "My favorite games", "Mis juegos favoritos", "Meine Lieblingsspiele", "I miei giochi preferiti");
  E("Aucun favori pour l'instant : clique sur ♡ sur une carte de jeu.", "No favorites yet: click ♡ on a game card.", "Aún no hay favoritos: pulsa ♡ en la tarjeta de un juego.", "Noch keine Favoriten: Klicke auf einer Spielkarte auf ♡.", "Ancora nessun preferito: clicca ♡ sulla scheda di un gioco.");
  E("Confirme ton e-mail", "Confirm your email", "Confirma tu correo", "Bestätige deine E-Mail", "Conferma la tua e-mail");
  E("Un instant…", "One moment…", "Un momento…", "Einen Moment …", "Un attimo…");
  E("Vérification…", "Checking…", "Comprobando…", "Wird geprüft …", "Verifica in corso…");
  E("Le pseudo doit faire entre 2 et 24 caractères.", "Your username must be between 2 and 24 characters.", "El nombre de usuario debe tener entre 2 y 24 caracteres.", "Der Benutzername muss zwischen 2 und 24 Zeichen lang sein.", "Il nome utente deve avere tra 2 e 24 caratteri.");
  E("Entre 2 et 24 caractères.", "Between 2 and 24 characters.", "Entre 2 y 24 caracteres.", "Zwischen 2 und 24 Zeichen.", "Tra 2 e 24 caratteri.");
  E("Les deux mots de passe ne sont pas identiques.", "The two passwords don't match.", "Las dos contraseñas no coinciden.", "Die beiden Passwörter stimmen nicht überein.", "Le due password non coincidono.");
  E("Ton adresse e-mail n'est pas encore confirmée. Clique sur le lien de l'e-mail de confirmation (ou entre le code s'il y en a un), ou clique sur « Renvoyer le code ».",
    "Your email address isn't confirmed yet. Click the link in the confirmation email (or enter the code if there is one), or click “Resend the code”.",
    "Tu correo aún no está confirmado. Haz clic en el enlace del correo de confirmación (o introduce el código si hay uno), o pulsa «Reenviar el código».",
    "Deine E-Mail-Adresse ist noch nicht bestätigt. Klicke auf den Link in der Bestätigungs-E-Mail (oder gib den Code ein, falls es einen gibt) oder auf „Code erneut senden“.",
    "Il tuo indirizzo e-mail non è ancora confermato. Clicca sul link nell'e-mail di conferma (o inserisci il codice, se c'è), oppure clicca su «Reinvia il codice».");
  E("Réseau injoignable. Réessaie.", "Network unreachable. Try again.", "Sin conexión con la red. Inténtalo de nuevo.", "Netzwerk nicht erreichbar. Versuche es erneut.", "Rete non raggiungibile. Riprova.");
  E("Cette adresse e-mail a déjà un compte. Connecte-toi (ou « Mot de passe oublié »). Si tu ne l'as jamais confirmée, connecte-toi puis demande un nouveau code.",
    "This email address already has an account. Log in (or use “Forgot your password?”). If you never confirmed it, log in and ask for a new code.",
    "Este correo ya tiene una cuenta. Inicia sesión (o usa «¿Olvidaste tu contraseña?»). Si nunca lo confirmaste, inicia sesión y pide un código nuevo.",
    "Zu dieser E-Mail-Adresse gibt es schon ein Konto. Melde dich an (oder nutze „Passwort vergessen?“). Falls du sie nie bestätigt hast, melde dich an und fordere einen neuen Code an.",
    "Questo indirizzo e-mail ha già un account. Accedi (o usa «Password dimenticata?»). Se non l'hai mai confermato, accedi e richiedi un nuovo codice.");
  E("Compte créé ! Un e-mail vient d'être envoyé : clique sur le lien « Confirm email address » qu'il contient (regarde aussi les spams). Si ton e-mail contient un code à la place, entre-le ci-dessous.",
    "Account created! An email has just been sent: click the “Confirm email address” link it contains (check your spam folder too). If your email contains a code instead, enter it below.",
    "¡Cuenta creada! Acabamos de enviarte un correo: haz clic en el enlace «Confirm email address» que contiene (mira también el spam). Si tu correo trae un código, introdúcelo abajo.",
    "Konto erstellt! Wir haben dir gerade eine E-Mail geschickt: Klicke auf den Link „Confirm email address“ darin (schau auch im Spam-Ordner nach). Enthält deine E-Mail stattdessen einen Code, gib ihn unten ein.",
    "Account creato! Ti abbiamo appena inviato un'e-mail: clicca sul link «Confirm email address» che contiene (controlla anche lo spam). Se la tua e-mail contiene invece un codice, inseriscilo qui sotto.");
  E("Entre le code à 6 chiffres reçu par e-mail.", "Enter the 6-digit code you received by email.", "Introduce el código de 6 cifras que recibiste por correo.", "Gib den 6-stelligen Code aus der E-Mail ein.", "Inserisci il codice a 6 cifre ricevuto via e-mail.");
  E("Code incorrect ou expiré. Clique sur « Renvoyer le code » pour en recevoir un nouveau.", "Wrong or expired code. Click “Resend the code” to get a new one.", "Código incorrecto o caducado. Pulsa «Reenviar el código» para recibir uno nuevo.", "Code falsch oder abgelaufen. Klicke auf „Code erneut senden“, um einen neuen zu erhalten.", "Codice errato o scaduto. Clicca su «Reinvia il codice» per riceverne uno nuovo.");
  E("Nouveau code envoyé ✉️ (regarde aussi les spams).", "New code sent ✉️ (check your spam folder too).", "Código nuevo enviado ✉️ (mira también el spam).", "Neuer Code gesendet ✉️ (schau auch im Spam-Ordner nach).", "Nuovo codice inviato ✉️ (controlla anche lo spam).");
  E("Attends une minute avant de redemander un code.", "Wait a minute before asking for another code.", "Espera un minuto antes de pedir otro código.", "Warte eine Minute, bevor du einen neuen Code anforderst.", "Aspetta un minuto prima di richiedere un altro codice.");
  E("Ce lien a expiré ou a déjà servi. Redemande-en un (« Mot de passe oublié » ou « Renvoyer le code »).", "This link has expired or was already used. Ask for a new one (“Forgot your password?” or “Resend the code”).", "Este enlace ha caducado o ya se usó. Pide uno nuevo («¿Olvidaste tu contraseña?» o «Reenviar el código»).", "Dieser Link ist abgelaufen oder wurde schon benutzt. Fordere einen neuen an („Passwort vergessen?“ oder „Code erneut senden“).", "Questo link è scaduto o è già stato usato. Richiedine uno nuovo («Password dimenticata?» o «Reinvia il codice»).");
  E("Choisis ton nouveau mot de passe ci-dessus.", "Choose your new password above.", "Elige tu nueva contraseña arriba.", "Wähle oben dein neues Passwort.", "Scegli qui sopra la tua nuova password.");
  E("Écris d'abord ton e-mail ci-dessus.", "First type your email above.", "Primero escribe tu correo arriba.", "Gib zuerst oben deine E-Mail ein.", "Scrivi prima la tua e-mail qui sopra.");
  E("Si ce compte existe, un e-mail de réinitialisation vient d'être envoyé.", "If this account exists, a reset email has just been sent.", "Si esta cuenta existe, acabamos de enviar un correo para restablecerla.", "Falls dieses Konto existiert, wurde gerade eine E-Mail zum Zurücksetzen gesendet.", "Se questo account esiste, ti abbiamo appena inviato un'e-mail per reimpostare la password.");
  E("Impossible d'envoyer l'e-mail pour l'instant.", "Couldn't send the email right now.", "No se pudo enviar el correo ahora.", "Die E-Mail konnte gerade nicht gesendet werden.", "Impossibile inviare l'e-mail al momento.");
  E("Pseudo enregistré", "Username saved", "Nombre de usuario guardado", "Benutzername gespeichert", "Nome utente salvato");
  E("Ta session a expiré (tu t'es peut-être déconnecté sur un autre appareil). Reconnecte-toi.", "Your session has expired (you may have logged out on another device). Please log in again.", "Tu sesión ha caducado (quizá cerraste sesión en otro dispositivo). Vuelve a iniciar sesión.", "Deine Sitzung ist abgelaufen (vielleicht hast du dich auf einem anderen Gerät abgemeldet). Melde dich erneut an.", "La tua sessione è scaduta (forse ti sei disconnesso da un altro dispositivo). Accedi di nuovo.");
  E("E-mail ou mot de passe incorrect.", "Wrong email or password.", "Correo o contraseña incorrectos.", "E-Mail oder Passwort falsch.", "E-mail o password errata.");
  E("Cette adresse e-mail a déjà un compte.", "This email address already has an account.", "Este correo ya tiene una cuenta.", "Zu dieser E-Mail-Adresse gibt es schon ein Konto.", "Questo indirizzo e-mail ha già un account.");
  E("Confirme d'abord ton adresse e-mail (regarde ta boîte mail, et les spams).", "First confirm your email address (check your inbox and your spam folder).", "Primero confirma tu correo (mira tu bandeja de entrada y el spam).", "Bestätige zuerst deine E-Mail-Adresse (schau in dein Postfach und in den Spam-Ordner).", "Conferma prima il tuo indirizzo e-mail (controlla la posta in arrivo e lo spam).");
  E("Mot de passe trop court (8 caractères minimum).", "Password too short (8 characters minimum).", "Contraseña demasiado corta (mínimo 8 caracteres).", "Passwort zu kurz (mindestens 8 Zeichen).", "Password troppo corta (minimo 8 caratteri).");
  E("Trop d'essais, réessaie dans quelques minutes.", "Too many attempts, try again in a few minutes.", "Demasiados intentos, inténtalo de nuevo en unos minutos.", "Zu viele Versuche, versuche es in ein paar Minuten erneut.", "Troppi tentativi, riprova tra qualche minuto.");
  E("Les inscriptions sont désactivées sur le serveur.", "Sign-ups are turned off on the server.", "Los registros están desactivados en el servidor.", "Registrierungen sind auf dem Server deaktiviert.", "Le registrazioni sono disattivate sul server.");
  E("La base de données du site n'est pas encore créée (voir supabase-site.sql).", "The site's database hasn't been created yet (see supabase-site.sql).", "La base de datos del sitio aún no está creada (ver supabase-site.sql).", "Die Datenbank der Seite ist noch nicht angelegt (siehe supabase-site.sql).", "Il database del sito non è ancora stato creato (vedi supabase-site.sql).");
  /* messages avec « (erreur 500) » ou « (réseau injoignable) » à la fin : la première partie est traduite ici */
  E("Impossible de continuer", "Unable to continue", "No se puede continuar", "Fortfahren nicht möglich", "Impossibile continuare");
  E("Impossible de renvoyer le code", "Couldn't resend the code", "No se pudo reenviar el código", "Der Code konnte nicht erneut gesendet werden", "Impossibile reinviare il codice");
  E("Échec de l'enregistrement", "Couldn't save", "Error al guardar", "Speichern fehlgeschlagen", "Salvataggio non riuscito");
  E("Impossible d'enregistrer le favori", "Couldn't save the favorite", "No se pudo guardar el favorito", "Der Favorit konnte nicht gespeichert werden", "Impossibile salvare il preferito");
  E("Envoi impossible", "Couldn't send", "No se pudo enviar", "Senden nicht möglich", "Invio non riuscito");
  E("Impossible d'enregistrer", "Couldn't save", "No se pudo guardar", "Speichern nicht möglich", "Impossibile salvare");
  E("Impossible d'effacer", "Couldn't erase", "No se pudo borrar", "Löschen nicht möglich", "Impossibile cancellare");
  E("Impossible de changer le mot de passe", "Couldn't change the password", "No se pudo cambiar la contraseña", "Das Passwort konnte nicht geändert werden", "Impossibile cambiare la password");
  E("Impossible de changer l'adresse", "Couldn't change the address", "No se pudo cambiar la dirección", "Die Adresse konnte nicht geändert werden", "Impossibile cambiare l'indirizzo");
  E("Impossible de supprimer le compte", "Couldn't delete the account", "No se pudo eliminar la cuenta", "Das Konto konnte nicht gelöscht werden", "Impossibile eliminare l'account");

  /* ================= Profil ================= */
  E("Ton profil Night Ghost Games", "Your Night Ghost Games profile", "Tu perfil de Night Ghost Games", "Dein Night-Ghost-Games-Profil", "Il tuo profilo Night Ghost Games");
  E("Connecte-toi pour voir ton profil : ton avatar, ta progression dans chaque jeu, tes favoris et tes succès.", "Log in to see your profile: your avatar, your progress in each game, your favorites and your achievements.", "Inicia sesión para ver tu perfil: tu avatar, tu progreso en cada juego, tus favoritos y tus logros.", "Melde dich an, um dein Profil zu sehen: Avatar, Fortschritt in jedem Spiel, Favoriten und Erfolge.", "Accedi per vedere il tuo profilo: avatar, progressi in ogni gioco, preferiti e obiettivi.");
  E("Chargement du profil…", "Loading profile…", "Cargando perfil…", "Profil wird geladen …", "Caricamento del profilo…");
  E("Photo de profil", "Profile picture", "Foto de perfil", "Profilbild", "Foto del profilo");
  E("Changer la photo de profil", "Change profile picture", "Cambiar la foto de perfil", "Profilbild ändern", "Cambia la foto del profilo");
  E("Changer la photo", "Change photo", "Cambiar la foto", "Foto ändern", "Cambia la foto");
  E("Choisir une photo", "Choose a photo", "Elegir una foto", "Foto auswählen", "Scegli una foto");
  E("Retirer la photo", "Remove photo", "Quitar la foto", "Foto entfernen", "Rimuovi la foto");
  R(/^(.*) · membre depuis le (.*)$/, ["$1 · member since $2", "$1 · miembro desde el $2", "$1 · Mitglied seit $2", "$1 · iscritto dal $2"]);
  E("Jeux joués", "Games played", "Juegos jugados", "Gespielte Spiele", "Giochi giocati");
  E("À propos de moi", "About me", "Sobre mí", "Über mich", "Su di me");
  E("Une phrase sur toi (facultatif)", "A sentence about you (optional)", "Una frase sobre ti (opcional)", "Ein Satz über dich (optional)", "Una frase su di te (facoltativo)");
  E("Contour de l'avatar", "Avatar outline", "Contorno del avatar", "Avatar-Rahmen", "Contorno dell'avatar");
  E("Sans contour", "No outline", "Sin contorno", "Ohne Rahmen", "Senza contorno");
  R(/^Contour (#[0-9a-fA-F]{6})$/, ["Outline $1", "Contorno $1", "Rahmen $1", "Contorno $1"]);
  E("jeux joués", "games played", "juegos jugados", "gespielte Spiele", "giochi giocati");
  E("favoris", "favorites", "favoritos", "Favoriten", "preferiti");
  E("succès", "achievements", "logros", "Erfolge", "obiettivi");
  E("sauvegardes en ligne", "online saves", "partidas guardadas en línea", "Online-Speicherstände", "salvataggi online");
  E("avis écrits", "reviews written", "opiniones escritas", "verfasste Bewertungen", "recensioni scritte");
  E("Ma progression", "My progress", "Mi progreso", "Mein Fortschritt", "I miei progressi");
  E("Pas encore joué avec ton compte", "Not played with your account yet", "Aún no has jugado con tu cuenta", "Mit deinem Konto noch nicht gespielt", "Non hai ancora giocato con il tuo account");
  E("Progression sauvegardée", "Progress saved", "Progreso guardado", "Fortschritt gespeichert", "Progressi salvati");
  R(/^Sauvegardé le (.*)$/, ["Saved on $1", "Guardado el $1", "Gespeichert am $1", "Salvato il $1"]);
  E("Effacer", "Erase", "Borrar", "Löschen", "Cancella");
  R(/^Mes avis \((\d+)\)$/, ["My reviews ($1)", "Mis opiniones ($1)", "Meine Bewertungen ($1)", "Le mie recensioni ($1)"]);
  E("Tu n'as pas encore donné d'avis. Ouvre la page d'un jeu pour mettre une note et un commentaire.", "You haven't left any reviews yet. Open a game's page to give a rating and a comment.", "Todavía no has dado ninguna opinión. Abre la página de un juego para poner una nota y un comentario.", "Du hast noch keine Bewertung abgegeben. Öffne die Seite eines Spiels, um eine Note und einen Kommentar zu hinterlassen.", "Non hai ancora lasciato recensioni. Apri la pagina di un gioco per dare un voto e un commento.");
  R(/^Mes succès \((\d+\/\d+)\)$/, ["My achievements ($1)", "Mis logros ($1)", "Meine Erfolge ($1)", "I miei obiettivi ($1)"]);
  /* Succès */
  E("Bienvenue", "Welcome", "Bienvenido", "Willkommen", "Benvenuto");
  E("Créer son compte", "Create your account", "Crear tu cuenta", "Konto erstellen", "Crea il tuo account");
  E("Stylé", "Stylish", "Con estilo", "Stylisch", "Alla moda");
  E("Mettre une photo de profil", "Set a profile picture", "Poner una foto de perfil", "Ein Profilbild festlegen", "Impostare una foto del profilo");
  E("Coup de cœur", "Crush", "Flechazo", "Herzensspiel", "Colpo di fulmine");
  E("Mettre un jeu en favori", "Favorite a game", "Poner un juego en favoritos", "Ein Spiel als Favorit markieren", "Aggiungere un gioco ai preferiti");
  E("Collectionneur", "Collector", "Coleccionista", "Sammler", "Collezionista");
  E("3 jeux en favori", "3 games in favorites", "3 juegos en favoritos", "3 Spiele als Favoriten", "3 giochi nei preferiti");
  E("Premier pas", "First step", "Primer paso", "Erster Schritt", "Primo passo");
  E("Jouer à un jeu connecté", "Play a connected game", "Jugar a un juego conectado", "Ein verbundenes Spiel spielen", "Giocare a un gioco collegato");
  E("Touche-à-tout", "Jack of all trades", "Todoterreno", "Allrounder", "Tuttofare");
  E("Jouer à 3 jeux différents", "Play 3 different games", "Jugar a 3 juegos distintos", "3 verschiedene Spiele spielen", "Giocare a 3 giochi diversi");
  E("Légende Night Ghost Games", "Night Ghost Games Legend", "Leyenda de Night Ghost Games", "Night-Ghost-Games-Legende", "Leggenda di Night Ghost Games");
  E("Jouer à tous les jeux", "Play every game", "Jugar a todos los juegos", "Alle Spiele spielen", "Giocare a tutti i giochi");
  E("Riche", "Rich", "Rico", "Reich", "Ricco");
  E("5 000 crédits au casino", "5,000 credits at the casino", "5000 créditos en el casino", "5.000 Credits im Casino", "5.000 crediti al casinò");
  E("Stratège", "Strategist", "Estratega", "Stratege", "Stratega");
  E("ELO 1 300 aux échecs 3D", "1,300 ELO in 3D chess", "ELO 1300 en el ajedrez 3D", "ELO 1300 im 3D-Schach", "ELO 1300 negli scacchi 3D");
  E("Pilier de la tempête", "Storm pillar", "Pilar de la tormenta", "Säule des Sturms", "Pilastro della tempesta");
  E("Niveau 10 dans StormDrop", "Level 10 in StormDrop", "Nivel 10 en StormDrop", "Level 10 in StormDrop", "Livello 10 in StormDrop");
  E("Fidèle", "Loyal", "Fiel", "Treu", "Fedele");
  E("Compte créé il y a 7 jours", "Account created 7 days ago", "Cuenta creada hace 7 días", "Konto vor 7 Tagen erstellt", "Account creato 7 giorni fa");
  /* Rangs */
  E("Légende", "Legend", "Leyenda", "Legende", "Leggenda");
  E("Confirmé", "Experienced", "Experto", "Erfahren", "Esperto");
  E("Recrue", "Rookie", "Novato", "Neuling", "Recluta");
  /* Statistiques lues dans les sauvegardes des jeux */
  R(/^Niveau (\d+)$/, ["Level $1", "Nivel $1", "Level $1", "Livello $1"]);
  R(/^([\d\s.,\u00a0\u202f]+) Éclats$/, ["$1 Shards", "$1 Fragmentos", "$1 Splitter", "$1 Frammenti"]);
  R(/^([\d\s.,\u00a0\u202f]+) parties$/, ["$1 games", "$1 partidas", "$1 Partien", "$1 partite"]);
  R(/^([\d\s.,\u00a0\u202f]+) victoires$/, ["$1 wins", "$1 victorias", "$1 Siege", "$1 vittorie"]);
  R(/^([\d\s.,\u00a0\u202f]+) éliminations$/, ["$1 eliminations", "$1 eliminaciones", "$1 Eliminierungen", "$1 eliminazioni"]);
  R(/^([\d\s.,\u00a0\u202f]+) voitures$/, ["$1 cars", "$1 coches", "$1 Autos", "$1 auto"]);
  R(/^([\d\s.,\u00a0\u202f]+) crédits$/, ["$1 credits", "$1 créditos", "$1 Credits", "$1 crediti"]);
  R(/^([\d\s.,\u00a0\u202f]+) succès sur 19$/, ["$1 of 19 achievements", "$1 de 19 logros", "$1 von 19 Erfolgen", "$1 obiettivi su 19"]);
  R(/^Meilleur gain : \+(.*)$/, ["Best win: +$1", "Mejor premio: +$1", "Höchster Gewinn: +$1", "Vincita migliore: +$1"]);
  R(/^Record : x(.*)$/, ["Record: x$1", "Récord: x$1", "Rekord: x$1", "Record: x$1"]);
  R(/^([\d\s.,\u00a0\u202f]+) manches jouées$/, ["$1 rounds played", "$1 rondas jugadas", "$1 gespielte Runden", "$1 round giocati"]);
  R(/^Dimension (\d+)$/, ["Dimension $1", "Dimensión $1", "Dimension $1", "Dimensione $1"]);
  /* Mot de passe, e-mail, compte */
  E("Changer de mot de passe", "Change password", "Cambiar de contraseña", "Passwort ändern", "Cambia password");
  E("Nouveau mot de passe", "New password", "Nueva contraseña", "Neues Passwort", "Nuova password");
  E("Confirmer", "Confirm", "Confirmar", "Bestätigen", "Conferma");
  E("Changer", "Change", "Cambiar", "Ändern", "Cambia");
  E("8 caractères minimum.", "8 characters minimum.", "Mínimo 8 caracteres.", "Mindestens 8 Zeichen.", "Minimo 8 caratteri.");
  E("Mot de passe changé", "Password changed", "Contraseña cambiada", "Passwort geändert", "Password cambiata");
  E("C'est déjà ton mot de passe actuel.", "That's already your current password.", "Ya es tu contraseña actual.", "Das ist bereits dein aktuelles Passwort.", "È già la tua password attuale.");
  E("Pour des raisons de sécurité, déconnecte-toi puis reconnecte-toi avant de changer ton mot de passe.", "For security reasons, log out and log back in before changing your password.", "Por seguridad, cierra sesión y vuelve a iniciarla antes de cambiar tu contraseña.", "Aus Sicherheitsgründen: Melde dich ab und wieder an, bevor du dein Passwort änderst.", "Per sicurezza, esci e accedi di nuovo prima di cambiare la password.");
  E("Adresse e-mail", "Email address", "Correo electrónico", "E-Mail-Adresse", "Indirizzo e-mail");
  E("Adresse actuelle", "Current address", "Dirección actual", "Aktuelle Adresse", "Indirizzo attuale");
  E("Nouvelle adresse", "New address", "Nueva dirección", "Neue Adresse", "Nuovo indirizzo");
  E("Cette adresse e-mail n'est pas valide.", "This email address isn't valid.", "Este correo no es válido.", "Diese E-Mail-Adresse ist ungültig.", "Questo indirizzo e-mail non è valido.");
  E("C'est presque fini : clique sur le lien reçu par e-mail pour confirmer la nouvelle adresse.", "Almost done: click the link you received by email to confirm the new address.", "Casi listo: haz clic en el enlace que recibiste por correo para confirmar la nueva dirección.", "Fast geschafft: Klicke auf den Link in der E-Mail, um die neue Adresse zu bestätigen.", "Quasi fatto: clicca sul link ricevuto via e-mail per confermare il nuovo indirizzo.");
  E("Cette adresse est déjà utilisée par un autre compte.", "This address is already used by another account.", "Esta dirección ya la usa otra cuenta.", "Diese Adresse wird bereits von einem anderen Konto verwendet.", "Questo indirizzo è già usato da un altro account.");
  E("Pour ta sécurité, déconnecte-toi puis reconnecte-toi avant de changer d'adresse.", "For your security, log out and log back in before changing your address.", "Por tu seguridad, cierra sesión y vuelve a iniciarla antes de cambiar de dirección.", "Zu deiner Sicherheit: Melde dich ab und wieder an, bevor du die Adresse änderst.", "Per la tua sicurezza, esci e accedi di nuovo prima di cambiare indirizzo.");
  R(/^Dernière connexion : (.*)$/, ["Last login: $1", "Último acceso: $1", "Letzte Anmeldung: $1", "Ultimo accesso: $1"]);
  E("Télécharger mes données", "Download my data", "Descargar mis datos", "Meine Daten herunterladen", "Scarica i miei dati");
  E("Me déconnecter de tous mes appareils", "Log me out of all my devices", "Cerrar sesión en todos mis dispositivos", "Auf allen meinen Geräten abmelden", "Esci da tutti i miei dispositivi");
  E("Supprimer mon compte", "Delete my account", "Eliminar mi cuenta", "Mein Konto löschen", "Elimina il mio account");
  E("Fichier téléchargé.", "File downloaded.", "Archivo descargado.", "Datei heruntergeladen.", "File scaricato.");
  E("Cette action est définitive : ton compte, ta progression, tes favoris, tes avis et ta photo seront effacés. Pour confirmer, tape", "This can't be undone: your account, progress, favorites, reviews and photo will be erased. To confirm, type", "Esta acción es definitiva: se borrarán tu cuenta, tu progreso, tus favoritos, tus opiniones y tu foto. Para confirmar, escribe", "Das ist endgültig: Dein Konto, dein Fortschritt, deine Favoriten, deine Bewertungen und dein Foto werden gelöscht. Zur Bestätigung tippe", "Questa azione è definitiva: il tuo account, i progressi, i preferiti, le recensioni e la foto verranno cancellati. Per confermare, scrivi");
  E("SUPPRIMER", "DELETE", "ELIMINAR", "LÖSCHEN", "ELIMINA");
  E("Tape le mot SUPPRIMER pour confirmer.", "Type the word DELETE to confirm.", "Escribe la palabra ELIMINAR para confirmar.", "Tippe das Wort LÖSCHEN zur Bestätigung.", "Scrivi la parola ELIMINA per confermare.");
  E("Supprimer définitivement", "Delete permanently", "Eliminar definitivamente", "Endgültig löschen", "Elimina definitivamente");
  E("Annuler", "Cancel", "Cancelar", "Abbrechen", "Annulla");
  E("La suppression n'est pas encore activée : lance le fichier supabase-compte.sql dans Supabase.", "Deletion isn't enabled yet: run the supabase-compte.sql file in Supabase.", "La eliminación aún no está activada: ejecuta el archivo supabase-compte.sql en Supabase.", "Das Löschen ist noch nicht aktiviert: Führe die Datei supabase-compte.sql in Supabase aus.", "L'eliminazione non è ancora attiva: esegui il file supabase-compte.sql in Supabase.");
  E("Ce compte ne peut pas être supprimé.", "This account can't be deleted.", "Esta cuenta no se puede eliminar.", "Dieses Konto kann nicht gelöscht werden.", "Questo account non può essere eliminato.");
  E("Ton compte a été supprimé. À bientôt sur Night Ghost Games !", "Your account has been deleted. See you soon on Night Ghost Games!", "Tu cuenta ha sido eliminada. ¡Hasta pronto en Night Ghost Games!", "Dein Konto wurde gelöscht. Bis bald bei Night Ghost Games!", "Il tuo account è stato eliminato. A presto su Night Ghost Games!");
  /* Photo et profil */
  E("Choisis une image (JPG, PNG…).", "Choose an image (JPG, PNG…).", "Elige una imagen (JPG, PNG…).", "Wähle ein Bild (JPG, PNG …).", "Scegli un'immagine (JPG, PNG…).");
  E("Envoi de la photo…", "Uploading the photo…", "Enviando la foto…", "Foto wird hochgeladen …", "Invio della foto…");
  E("Le stockage des photos n'est pas encore créé : relance le fichier supabase-site.sql dans Supabase.", "Photo storage hasn't been created yet: run the supabase-site.sql file again in Supabase.", "El almacenamiento de fotos aún no está creado: vuelve a ejecutar el archivo supabase-site.sql en Supabase.", "Der Foto-Speicher ist noch nicht angelegt: Führe die Datei supabase-site.sql in Supabase erneut aus.", "Lo spazio per le foto non è ancora stato creato: riesegui il file supabase-site.sql in Supabase.");
  E("Photo envoyée, mais impossible de l'enregistrer dans le profil.", "Photo uploaded, but it couldn't be saved to your profile.", "Foto enviada, pero no se pudo guardar en el perfil.", "Foto hochgeladen, konnte aber nicht im Profil gespeichert werden.", "Foto inviata, ma non è stato possibile salvarla nel profilo.");
  E("Photo de profil enregistrée", "Profile picture saved", "Foto de perfil guardada", "Profilbild gespeichert", "Foto del profilo salvata");
  E("Impossible de lire cette image.", "Couldn't read this image.", "No se pudo leer esta imagen.", "Dieses Bild konnte nicht gelesen werden.", "Impossibile leggere questa immagine.");
  E("Photo retirée.", "Photo removed.", "Foto quitada.", "Foto entfernt.", "Foto rimossa.");
  E("Enregistrement…", "Saving…", "Guardando…", "Wird gespeichert …", "Salvataggio…");
  E("Profil enregistré", "Profile saved", "Perfil guardado", "Profil gespeichert", "Profilo salvato");
  E("Ta session a expiré : reconnecte-toi puis réessaie.", "Your session has expired: log in again and retry.", "Tu sesión ha caducado: vuelve a iniciar sesión e inténtalo de nuevo.", "Deine Sitzung ist abgelaufen: Melde dich erneut an und versuche es noch einmal.", "La tua sessione è scaduta: accedi di nuovo e riprova.");
  /* Fenêtres de confirmation (confirm) */
  E("Retirer ta photo de profil ?", "Remove your profile picture?", "¿Quitar tu foto de perfil?", "Dein Profilbild entfernen?", "Rimuovere la tua foto del profilo?");
  E("Te déconnecter de tous tes appareils (ordinateur, téléphone…) ?", "Log out of all your devices (computer, phone…)?", "¿Cerrar sesión en todos tus dispositivos (ordenador, móvil…)?", "Auf allen deinen Geräten abmelden (Computer, Handy …)?", "Disconnetterti da tutti i tuoi dispositivi (computer, telefono…)?");
  R(/^Effacer ta progression en ligne de « (.*) » \? Le jeu repartira de zéro sur tous tes appareils\. Cette action est définitive\.$/, [
    "Erase your online progress in “$1”? The game will start from scratch on all your devices. This can't be undone.",
    "¿Borrar tu progreso en línea de «$1»? El juego empezará de cero en todos tus dispositivos. Esta acción es definitiva.",
    "Deinen Online-Fortschritt in „$1“ löschen? Das Spiel beginnt auf allen deinen Geräten von vorn. Das ist endgültig.",
    "Cancellare i tuoi progressi online di «$1»? Il gioco ripartirà da zero su tutti i tuoi dispositivi. Questa azione è definitiva."]);

  /* ================= Descriptions des jeux (reconnues par leur début en français) ================= */
  const GT = {
    "stormdrop": ["Un battle royale en 3D",
      "A 3D battle royale you can play right in your browser! Jump onto the island, grab weapons, build, take on the bosses (Midas, Skye, Brutus…) and be the last one standing before the storm closes in.",
      "¡Un battle royale en 3D que se juega directamente en el navegador! Salta a la isla, recoge armas, construye, enfréntate a los jefes (Midas, Skye, Brutus…) y sé el último en pie antes de que se cierre la tormenta.",
      "Ein 3D-Battle-Royale, das du direkt im Browser spielst! Spring auf die Insel, sammle Waffen, baue, stelle dich den Bossen (Midas, Skye, Brutus …) und sei der Letzte, der steht, bevor sich der Sturm schließt.",
      "Un battle royale in 3D che si gioca direttamente nel browser! Salta sull'isola, raccogli armi, costruisci, sfida i boss (Midas, Skye, Brutus…) e sii l'ultimo in piedi prima che la tempesta si chiuda."],
    "nfs-game": ["Un jeu de conduite 3D en monde ouvert",
      "A 3D open-world driving game: roam freely across a big map with winding roads, mountains, lakes, a 3D city and a sky after the rain. Chain drifts, top speeds and near-misses with traffic (real 3D cars) to earn SP, trigger the speed cameras, use nitro and follow the GPS to the hideouts. In the garage, drive a Ferrari SF90 Spider, then unlock the Koenigsegg One:1 with your SP, upgrade your car (engine, turbo, tires), change its paint, customize its plate and complete the Speedlist objectives.",
      "Un juego de conducción 3D de mundo abierto: recorre libremente un gran mapa con carreteras sinuosas, montañas, lagos, una ciudad en 3D y un cielo después de la lluvia. Encadena derrapes, altas velocidades y roces con el tráfico (coches reales en 3D) para ganar SP, activa los radares, usa el nitro y sigue el GPS hasta los escondites. En el garaje, conduce un Ferrari SF90 Spider, desbloquea el Koenigsegg One:1 con tus SP, mejora tu coche (motor, turbo, neumáticos), cambia su pintura, personaliza su matrícula y completa los objetivos de las Speedlists.",
      "Ein 3D-Fahrspiel mit offener Welt: Fahre frei über eine große Karte mit kurvigen Straßen, Bergen, Seen, einer 3D-Stadt und einem Himmel nach dem Regen. Reihe Drifts, Höchstgeschwindigkeiten und knappe Ausweichmanöver im Verkehr (echte 3D-Autos) aneinander, um SP zu verdienen, löse die Blitzer aus, nutze Nitro und folge dem GPS zu den Verstecken. In der Garage fährst du einen Ferrari SF90 Spider, schaltest mit deinen SP den Koenigsegg One:1 frei, verbesserst dein Auto (Motor, Turbo, Reifen), änderst die Lackierung, gestaltest dein Nummernschild und erfüllst die Ziele der Speedlists.",
      "Un gioco di guida 3D a mondo aperto: guida liberamente su una grande mappa con strade tortuose, montagne, laghi, una città in 3D e un cielo dopo la pioggia. Concatena derapate, alte velocità e sfioramenti del traffico (vere auto in 3D) per guadagnare SP, fai scattare gli autovelox, usa il nitro e segui il GPS fino ai nascondigli. In garage guida una Ferrari SF90 Spider, poi sblocca la Koenigsegg One:1 con i tuoi SP, migliora l'auto (motore, turbo, pneumatici), cambia la vernice, personalizza la targa e completa gli obiettivi delle Speedlist."],
    "survival-battle": ["Un jeu de survie en 2D",
      "A 2D survival game: defend your base against waves of zombies and take on bosses! Pick your class (Scout, Tank, Engineer), upgrade your speed, health and damage, and use rockets to last as many waves as you can.",
      "Un juego de supervivencia en 2D: ¡defiende tu base contra oleadas de zombis y enfréntate a jefes! Elige tu clase (Explorador, Tanque, Ingeniero), mejora tu velocidad, tu salud y tu daño, y usa los cohetes para aguantar el mayor número de oleadas posible.",
      "Ein 2D-Überlebensspiel: Verteidige deine Basis gegen Zombiewellen und stelle dich Bossen! Wähle deine Klasse (Späher, Tank, Ingenieur), verbessere Tempo, Gesundheit und Schaden und halte mit Raketen so viele Wellen wie möglich durch.",
      "Un gioco di sopravvivenza in 2D: difendi la tua base da ondate di zombie e sfida i boss! Scegli la tua classe (Esploratore, Tank, Ingegnere), migliora velocità, salute e danni e usa i razzi per resistere al maggior numero di ondate possibile."],
    "galactic-casino": ["Un casino spatial",
      "A space casino with virtual credits (no real money!). 5 games: Crash, Mines, Canyon (fly with the arrow keys), Heads or Tails and Dice. Win credits and spend them in the shop: themes, badges and VIP Boost.",
      "Un casino espacial con créditos virtuales (¡nada de dinero real!). 5 juegos: Crash, Minas, Cañón (pilota con las flechas), Cara o cruz y Dados. Gana créditos y gástalos en la tienda: temas, insignias y Boost VIP.",
      "Ein Weltraum-Casino mit virtuellen Credits (kein echtes Geld!). 5 Spiele: Crash, Mines, Canyon (steuere mit den Pfeiltasten), Kopf oder Zahl und Würfel. Gewinne Credits und gib sie im Shop aus: Designs, Abzeichen und VIP-Boost.",
      "Un casinò spaziale con crediti virtuali (nessun denaro vero!). 5 giochi: Crash, Mines, Canyon (pilota con le frecce), Testa o croce e Dadi. Vinci crediti e spendili nel negozio: temi, badge e Boost VIP."],
    "echecs-a-trois-dimensions": ["Les échecs en 3D",
      "Chess in 3D: five stacked 5×5 boards (levels A to E, 125 squares) and one extra piece, the unicorn, which moves diagonally across all three axes! Play White against a bot (3 levels), two players on the same screen, or online with a friend through a simple link. Your ELO rises just like in classic chess, and there are daily puzzles.",
      "Ajedrez en 3D: cinco tableros de 5×5 superpuestos (niveles A a E, 125 casillas) y una pieza más, el unicornio, ¡que se mueve en diagonal por los tres ejes! Juega con las blancas contra un bot (3 niveles), dos jugadores en la misma pantalla o en línea con un amigo mediante un simple enlace. Tu ELO sube como en el ajedrez clásico, y hay puzles del día.",
      "Schach in 3D: fünf übereinanderliegende 5×5-Bretter (Ebenen A bis E, 125 Felder) und eine zusätzliche Figur, das Einhorn, das sich diagonal über alle drei Achsen bewegt! Spiele Weiß gegen einen Bot (3 Stufen), zu zweit am selben Bildschirm oder online mit einem Freund über einen einfachen Link. Deine Elo-Zahl steigt wie beim klassischen Schach, und es gibt tägliche Rätsel.",
      "Scacchi in 3D: cinque scacchiere 5×5 sovrapposte (livelli da A a E, 125 caselle) e un pezzo in più, l'unicorno, che si muove in diagonale lungo tutti e tre gli assi! Gioca con il Bianco contro un bot (3 livelli), in due sullo stesso schermo o online con un amico grazie a un semplice link. Il tuo ELO sale come negli scacchi classici, e ci sono i puzzle del giorno."],
    "crown-and-stone": ["Construis ton propre château médiéval",
      "Build your very own medieval castle in 3D! Gather stone, wood, wheat and gold, upgrade your town hall up to level 12, raise ramparts with towers and archers, place your cannons against the wall and train your army: knights, cavalry, archers and ballistae. Playable on your phone, in landscape mode.",
      "¡Construye tu propio castillo medieval en 3D! Recoge piedra, madera, trigo y oro, sube tu ayuntamiento hasta el nivel 12, levanta murallas con torres y arqueros, coloca tus cañones contra el muro y entrena a tu ejército: caballeros, jinetes, arqueros y balistas. Se juega en el móvil, en modo horizontal.",
      "Baue deine eigene mittelalterliche Burg in 3D! Sammle Stein, Holz, Weizen und Gold, baue dein Rathaus bis Stufe 12 aus, errichte Wälle mit Türmen und Bogenschützen, stelle deine Kanonen an der Mauer auf und bilde deine Armee aus: Ritter, Reiter, Bogenschützen und Ballisten. Spielbar auf dem Handy im Querformat.",
      "Costruisci il tuo castello medievale in 3D! Raccogli pietra, legno, grano e oro, porta il municipio fino al livello 12, erigi mura con torri e arcieri, posiziona i cannoni contro le mura e addestra il tuo esercito: cavalieri, cavalleria, arcieri e baliste. Si gioca su telefono, in modalità orizzontale."],
    "defense-de-base": ["Un tower defense en 2D",
      "A 2D tower defense: portals spawn monsters that follow the path to your castle. Place cannons, machine guns, lasers, flamethrowers, ice towers and missiles, upgrade them, and trigger the total freeze or the nuclear strike. 18 maps, 3 difficulty levels and 30 waves with bosses: Golem, Spider Queen and Ancient Dragon. Playable on your phone, in landscape mode.",
      "Un tower defense en 2D: unos portales hacen aparecer monstruos que siguen el camino hasta tu castillo. Coloca cañones, ametralladoras, láseres, lanzallamas, torres de hielo y misiles, mejóralos y activa la congelación total o el ataque nuclear. 18 mapas, 3 dificultades y 30 oleadas con jefes: Gólem, Reina Araña y Dragón Ancestral. Se juega en el móvil, en modo horizontal.",
      "Ein 2D-Tower-Defense: Portale lassen Monster erscheinen, die dem Weg zu deiner Burg folgen. Platziere Kanonen, Maschinengewehre, Laser, Flammenwerfer, Eistürme und Raketen, verbessere sie und löse den Totalen Frost oder den Atomschlag aus. 18 Karten, 3 Schwierigkeitsgrade und 30 Wellen mit Bossen: Golem, Spinnenkönigin und Uralter Drache. Spielbar auf dem Handy im Querformat.",
      "Un tower defense in 2D: dei portali fanno comparire mostri che seguono il sentiero fino al tuo castello. Posiziona cannoni, mitragliatrici, laser, lanciafiamme, torri di ghiaccio e missili, potenziali e attiva il congelamento totale o l'attacco nucleare. 18 mappe, 3 difficoltà e 30 ondate con boss: Golem, Regina Ragno e Drago Antico. Si gioca su telefono, in modalità orizzontale."],
    "cavale": ["Une course-poursuite en 3D",
      "A 3D chase against the police! Race through a colorful city full of little buildings, grab the gold, hit the ramps and knock down the street lamps. Pick up 4 boosts (shockwave, magnet, explosive car, spring), shake off patrols, motorbikes, SWAT and the helicopter, then spend your gold on 16 cars. Missions and a daily gift, plus the Crown to multiply your gold. Playable on computer and phone, in landscape mode.",
      "¡Una persecución en 3D contra la policía! Acelera por una ciudad colorida llena de pequeños edificios, recoge oro, salta por las rampas y derriba las farolas. Recoge 4 potenciadores (onda de choque, imán, coche explosivo, resorte), quítate de encima patrullas, motos, SWAT y el helicóptero, y gasta tu oro en 16 coches. Misiones y regalo diario, y la Corona para multiplicar tu oro. Se juega en ordenador y en móvil, en modo horizontal.",
      "Eine 3D-Verfolgungsjagd gegen die Polizei! Rase durch eine bunte Stadt voller kleiner Gebäude, sammle Gold, nimm die Rampen und fahre Straßenlaternen um. Sammle 4 Boosts (Schockwelle, Magnet, explosives Auto, Sprungfeder), schüttle Streifenwagen, Motorräder, SWAT und den Hubschrauber ab und gib dein Gold für 16 Autos aus. Missionen und ein Tagesgeschenk, dazu die Krone, die dein Gold vervielfacht. Spielbar am Computer und am Handy im Querformat.",
      "Un inseguimento in 3D contro la polizia! Sfreccia in una città colorata piena di piccoli edifici, raccogli l'oro, salta sui trampolini e abbatti i lampioni. Raccogli 4 potenziamenti (onda d'urto, magnete, auto esplosiva, molla), semina pattuglie, moto, SWAT ed elicottero, poi spendi l'oro per 16 auto. Missioni e regalo del giorno, più la Corona per moltiplicare il tuo oro. Si gioca su computer e telefono, in modalità orizzontale."],
    "head-clash": ["Un jeu de football arcade",
      "A 2D arcade football game with big heads! Run, jump, strike with your head or your foot and score more goals than your opponent in 60 seconds, with a golden goal if it is a draw. 8 characters, each with their own super shot (fireball, frozen ball, tornado, giant ball…), 4 stadiums, bonuses on the pitch and coins to win. Quick match, 8-player tournament or 2-player duel on the same screen. Playable on computer and phone, in landscape mode.",
      "¡Un juego de fútbol arcade en 2D con cabezones! Corre, salta, golpea con la cabeza o con el pie y marca más goles que tu rival en 60 segundos, con gol de oro si hay empate. 8 personajes, cada uno con su supertiro (bola de fuego, balón helado, tornado, balón gigante…), 4 estadios, bonus en el campo y monedas que ganar. Partido rápido, torneo de 8 o duelo para 2 jugadores en la misma pantalla. Se juega en ordenador y en móvil, en modo horizontal.",
      "Ein 2D-Arcade-Fußballspiel mit Dickköpfen! Renne, springe, triff mit Kopf oder Fuß und schieße in 60 Sekunden mehr Tore als dein Gegner, mit Golden Goal bei Gleichstand. 8 Figuren mit eigenem Superschuss (Feuerball, Eisball, Tornado, Riesenball …), 4 Stadien, Boni auf dem Feld und Münzen zu gewinnen. Schnelles Spiel, 8er-Turnier oder Duell zu zweit am selben Bildschirm. Spielbar am Computer und auf dem Handy im Querformat.",
      "Un gioco di calcio arcade in 2D con i testoni! Corri, salta, colpisci di testa o di piede e segna più gol dell'avversario in 60 secondi, con golden goal in caso di parità. 8 personaggi, ognuno con il suo supertiro (palla di fuoco, pallone ghiacciato, tornado, pallone gigante…), 4 stadi, bonus in campo e monete da vincere. Partita veloce, torneo a 8 o duello in 2 sullo stesso schermo. Si gioca su computer e telefono, in modalità orizzontale."],
    "nuit-sans-fin": ["Un jeu de survie vu de dessus",
      "A top-down survival game set in a night full of monsters! Your hero attacks automatically: you move, dodge and pick up gems. At every level, pick one of three cards, combine 8 weapons and make them evolve. Hold out for 10 minutes against 20 waves, 3 mini-bosses and a final boss. 4 heroes and a shop with permanent upgrades. Playable on computer and phone, in portrait or landscape.",
      "¡Un juego de supervivencia visto desde arriba, en una noche llena de monstruos! Tu héroe ataca solo: tú te mueves, esquivas y recoges gemas. En cada nivel, elige una carta entre tres, combina 8 armas y hazlas evolucionar. Aguanta 10 minutos contra 20 oleadas, 3 minijefes y un jefe final. 4 héroes y una tienda de mejoras permanentes. Se juega en ordenador y en móvil, en vertical o en horizontal.",
      "Ein Überlebensspiel von oben, in einer Nacht voller Monster! Dein Held greift von selbst an: Du bewegst dich, weichst aus und sammelst Edelsteine. Wähle auf jeder Stufe eine von drei Karten, kombiniere 8 Waffen und entwickle sie weiter. Halte 10 Minuten gegen 20 Wellen, 3 Mini-Bosse und einen Endboss durch. 4 Helden und ein Laden mit dauerhaften Verbesserungen. Spielbar am Computer und auf dem Handy, im Hoch- oder Querformat.",
      "Un gioco di sopravvivenza visto dall'alto, in una notte piena di mostri! Il tuo eroe attacca da solo: tu ti muovi, schivi e raccogli le gemme. A ogni livello scegli una carta su tre, combina 8 armi e falle evolvere. Resisti 10 minuti contro 20 ondate, 3 mini-boss e un boss finale. 4 eroi e un negozio di potenziamenti permanenti. Si gioca su computer e telefono, in verticale o in orizzontale."],
    "hill-rush": ["Un jeu de course de collines",
      "A 2D hill racing game! Accelerate, brake and go easy on the gas: if the front lifts too much, you flip over. Cups against three opponents in six worlds, four endless worlds in Adventure, ramps, ravines, caves and two-level tracks. 14 vehicles to unlock and upgrade, chests, daily challenges and an editor to draw your own tracks by touch. Playable on computer and phone, in landscape mode.",
      "¡Un juego de carreras de colinas en 2D! Acelera, frena y dosifica el gas: si el morro se levanta demasiado, vuelcas. Copas contra tres rivales en seis mundos, cuatro mundos sin fin en Aventura, rampas, barrancos, cuevas y caminos de dos niveles. 14 vehículos por desbloquear y mejorar, cofres, pruebas diarias y un editor para dibujar tus propias pistas con el dedo. Se juega en ordenador y en móvil, en modo horizontal.",
      "Ein 2D-Hügelrennen! Gib Gas, bremse und dosiere gut: Hebt die Front zu stark ab, überschlägst du dich. Pokale gegen drei Gegner in sechs Welten, vier endlose Welten im Abenteuer, Rampen, Schluchten, Höhlen und Strecken auf zwei Ebenen. 14 Fahrzeuge zum Freischalten und Verbessern, Truhen, tägliche Prüfungen und ein Editor, um eigene Strecken mit dem Finger zu zeichnen. Spielbar am Computer und am Handy im Querformat.",
      "Un gioco di corse in collina in 2D! Accelera, frena e dosa bene il gas: se il muso si alza troppo, ti ribalti. Coppe contro tre avversari in sei mondi, quattro mondi senza fine in Avventura, rampe, burroni, grotte e percorsi a due livelli. 14 veicoli da sbloccare e migliorare, forzieri, prove del giorno e un editor per disegnare le tue piste con il dito. Si gioca su computer e telefono, in modalità orizzontale."]
  };

  /* ================= Moteur ================= */
  const SKIP = "script, style, textarea, #a-dash, #decoy, .rev > p, .rev-head > b, .pf-rev p, .pf-name, .pf-bio, [translate=no]";
  const SKIP_A = SKIP.replace("textarea, ", "");   // pour les attributs (placeholder…), un <textarea> est traduit
  const ATTRS = ["placeholder", "aria-label", "title", "alt"];
  const trailRe = /^(.*?) \((erreur (\d+|réseau)|réseau injoignable)\)(\.?)$/;
  const SUF = { en: [n => "error " + n, "network error"], es: [n => "error " + n, "error de red"], de: [n => "Fehler " + n, "Netzwerkfehler"], it: [n => "errore " + n, "errore di rete"] };

  let lang = "fr";
  const orig = new WeakMap(), wrote = new WeakMap(), aorig = new WeakMap(), awrote = new WeakMap();
  const norm = s => s.replace(/\s+/g, " ").trim();

  function fill(tpl, m) { if (typeof tpl === "function") return tpl(m); return tpl.replace(/\$(\d)/g, (_, i) => m[+i] == null ? "" : m[+i]); }
  function lookup(s, L) {
    const hit = D.get(s); if (hit) return hit[POS[L]];
    for (const [re, arr] of RULES) { const m = re.exec(s); if (m) return fill(arr[POS[L]], m); }
    const t = trailRe.exec(s);
    if (t) {
      const head = D.get(t[1]);
      if (head) { const w = SUF[L]; return head[POS[L]] + " (" + (t[3] && t[3] !== "réseau" ? w[0](t[3]) : w[1]) + ")" + t[4]; }
    }
    return null;
  }
  // Traduit une phrase : essaie la phrase entière, puis sans les symboles ou emojis au début et à la fin
  function tr(raw, L) {
    L = L || lang; if (L === "fr" || typeof raw !== "string") return raw;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw), core = norm(m[2]);
    if (!core) return raw;
    let out = lookup(core, L);
    if (out == null) {
      const a = /^([^\p{L}\p{N}«“"(]*)([\s\S]*?)([\s\u2705\u2709\uFE0F\u{1F300}-\u{1FAFF}]*)$/u.exec(core);
      if (a && a[2] && (a[1] || a[3])) { const t = lookup(a[2], L); if (t != null) out = a[1] + t + a[3]; }
    }
    if (out == null && core.indexOf(", ") > 0) {   // liste d'étiquettes : « 3D, Échecs, Multijoueur »
      const parts = core.split(", "), tp = parts.map(x => lookup(x, L));
      if (tp.some(x => x != null)) out = parts.map((x, i) => tp[i] == null ? x : tp[i]).join(", ");
    }
    return out == null ? raw : m[1] + out + m[3];
  }

  function skipped(el, attr) { return !el || (el.closest && el.closest(attr ? SKIP_A : SKIP)); }

  function doText(node) {
    const el = node.parentElement; if (!el || skipped(el)) return;
    let base = node.data;
    if (orig.has(node) && wrote.get(node) === node.data) base = orig.get(node);   // c'est encore notre traduction : on repart du français
    if (lang === "fr") { if (orig.has(node) && wrote.get(node) === node.data) { node.data = base; } orig.delete(node); wrote.delete(node); return; }
    let out = tr(base);
    if (el.matches && el.matches("[data-gt]")) { const g = gameText(el, base); if (g) out = g; }
    if (out !== base) { orig.set(node, base); wrote.set(node, out); node.data = out; }
    else { orig.delete(node); wrote.delete(node); }
  }
  function gameText(el, fr) {
    const g = GT[el.getAttribute("data-gt")];
    return g && fr.trim().startsWith(g[0].slice(0, 24)) ? g[1 + POS[lang]] : null;
  }
  function doAttrs(el) {
    if (skipped(el, true)) return;
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      let val = el.getAttribute(a), o = aorig.get(el) || {}, w = awrote.get(el) || {};
      if (a in o && w[a] === val) val = o[a];                                  // notre traduction : repartir du français
      if (lang === "fr") { if (a in o && w[a] === el.getAttribute(a)) el.setAttribute(a, val); delete o[a]; delete w[a]; continue; }
      // un champ saisi par le joueur (value) n'est jamais touché ; seulement placeholder, titres, alt…
      const out = tr(val);
      if (out !== val) { o[a] = val; w[a] = out; el.setAttribute(a, out); } else { delete o[a]; delete w[a]; }
      aorig.set(el, o); awrote.set(el, w);
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    if (root.tagName === "SCRIPT" || root.tagName === "STYLE") return;
    doAttrs(root);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeType === 1 && (n.tagName === "SCRIPT" || n.tagName === "STYLE") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n = tw.nextNode();
    while (n) { if (n.nodeType === 3) doText(n); else doAttrs(n); n = tw.nextNode(); }
  }

  let busy = false;
  const mo = new MutationObserver(list => {
    if (busy) return; busy = true;
    try {
      for (const r of list) {
        if (r.type === "childList") r.addedNodes.forEach(walk);
        else if (r.type === "characterData") { if (wrote.get(r.target) !== r.target.data) doText(r.target); }
        else if (r.type === "attributes") { const o = awrote.get(r.target); if (!o || o[r.attributeName] !== r.target.getAttribute(r.attributeName)) doAttrs(r.target); }
      }
    } finally { mo.takeRecords(); busy = false; }
  });
  function watch() { mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS }); }

  /* ================= API publique et bouton de langue ================= */
  const VG = window.VG = {
    LANGS,
    get lang() { return lang; },
    get loc() { return (LANGS.find(l => l[0] === lang) || LANGS[0])[2]; },
    get dec() { return lang === "en" ? "." : ","; },
    t: s => tr(s),
    onchange: null,
    set(code, silent) {
      if (!LANGS.some(l => l[0] === code)) code = "fr";
      lang = code;
      try { localStorage.setItem("vg_lang", code); } catch (e) {}
      document.documentElement.lang = code;
      mo.disconnect(); busy = true;
      walk(document.documentElement);
      busy = false; watch();
      paintMenu();
      if (!silent && typeof VG.onchange === "function") VG.onchange(code);
    }
  };

  function detect() {
    let saved = null; try { saved = localStorage.getItem("vg_lang"); } catch (e) {}
    if (saved && LANGS.some(l => l[0] === saved)) return saved;
    const nav = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "fr"]);
    for (const n of nav) { const c = String(n).slice(0, 2).toLowerCase(); if (LANGS.some(l => l[0] === c)) return c; }
    return "fr";
  }

  let btn, menu;
  function paintMenu() {
    if (!menu) return;
    menu.querySelectorAll("button").forEach(b => b.setAttribute("aria-checked", String(b.dataset.lang === lang)));
  }
  function setOpen(open) {
    if (!menu) return;
    menu.hidden = !open; btn.setAttribute("aria-expanded", String(open));
  }
  function build() {
    btn = document.getElementById("lang-btn"); menu = document.getElementById("lang-menu");
    if (!btn || !menu) return;
    menu.innerHTML = LANGS.map(l => `<button type="button" role="menuitemradio" data-lang="${l[0]}" lang="${l[0]}" translate="no" aria-checked="false">${l[1]}</button>`).join("");
    btn.addEventListener("click", e => { e.stopPropagation(); setOpen(menu.hidden); if (!menu.hidden) { const on = menu.querySelector('[aria-checked="true"]'); if (on) on.focus(); } });
    menu.addEventListener("click", e => { const b = e.target.closest("[data-lang]"); if (!b) return; setOpen(false); btn.focus(); VG.set(b.dataset.lang); });
    if (build.fait) { paintMenu(); return; }   // le menu peut être reconstruit : ces écouteurs ne se posent qu'une fois
    build.fait = true;
    document.addEventListener("click", e => { if (!menu.hidden && !e.target.closest(".lang")) setOpen(false); });
    document.addEventListener("keydown", e => {
      if (menu.hidden) return;
      if (e.key === "Escape") { setOpen(false); btn.focus(); return; }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault(); const bs = [...menu.querySelectorAll("button")], i = bs.indexOf(document.activeElement);
        bs[(i + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length].focus();
      }
    });
    paintMenu();
  }

  VG.menu = build;
  // textes ajoutés par une autre page : [fr, en, es, de, it] ; une phrase à trous commence par une expression régulière
  VG.add = l => { l.forEach(x => x[0] instanceof RegExp ? RULES.unshift([x[0], x.slice(1)]) : D.set(norm(x[0]), x.slice(1))); if (lang !== "fr") VG.set(lang, true); };

  build();
  const first = detect();
  lang = "fr";
  if (first !== "fr") VG.set(first, true); else { document.documentElement.lang = "fr"; watch(); }
})();
