#!/usr/bin/env python3
"""Assemble tout Night Ghost Games dans dist/ pour https://nightghost-games.pages.dev (Cloudflare Pages).
/ = le site, /store/ = le Store, /<jeu>/ = les jeux. Commande de Cloudflare : python3 cloudflare/construire.py
Le code des dépôts reste écrit pour GitHub Pages : ici, on remplace seulement les adresses."""
import hashlib, json, os, re, shutil, subprocess, sys, zipfile
ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SORTIE = os.path.join(ICI, 'dist')
G = 'https://timothee911.github.io'
N = os.environ.get('ADRESSE', 'https://nightghost-games.pages.dev')   # ADRESSE : pour essayer sur son ordinateur, ou pour une ancienne adresse
JEUX = ['StormDrop', 'nfs-game', 'crown-and-stone', 'survival-battle', 'echecs-a-trois-dimensions', 'galactic-casino', 'Head-Clash']
LIMITE = 25 * 1024 * 1024   # Cloudflare refuse les fichiers plus gros : ces APK restent sur GitHub
LOCAL = os.environ.get('DEPOTS')   # pour essayer sans cloner : dossier qui contient déjà les dépôts
TEXTE = re.compile(r'\.(js|html|css|json|webmanifest|xml|svg)$')
INUTILE = re.compile(r'^(cloudflare/|\.git|README|LISEZMOI|.*\.sql$|desktop/|tools/|package(-lock)?\.json$)')
gros = []

def copie(src, dst, jeu=False):
    for f in subprocess.run(['git', 'ls-files', '-z'], cwd=src, capture_output=True, text=True, check=True).stdout.split('\0'):
        a = os.path.join(src, f)
        if not f or INUTILE.match(f) or not os.path.isfile(a) or (jeu and f.startswith('android/')): continue
        if os.path.getsize(a) > LIMITE:
            if not f.endswith('.apk'): sys.exit('Trop gros pour Cloudflare (25 Mo) : ' + a)
            gros.append(os.path.basename(f)[:-4]); continue
        b = os.path.join(dst, f); os.makedirs(os.path.dirname(b), exist_ok=True)
        if TEXTE.search(f):
            t = open(a, encoding='utf8', errors='surrogateescape', newline='').read()
            open(b, 'w', encoding='utf8', errors='surrogateescape', newline='').write(adresses(t))
        else: shutil.copyfile(a, b)

def adresses(t):
    t = t.replace(G + '/Vortex-Games-Store/', N + '/store/').replace(G + '/Vortex-Games/', N + '/').replace(G, N)
    t = t.replace('timothee911.github.io', re.sub(r'^https?://|:\d+$', '', N))
    t = re.sub(r'(?<=["\'(])(\.\.)?/Vortex-Games-Store/', '/store/', t)
    return re.sub(r'(?<=["\'(])/Vortex-Games/', '/', t)

def change(f, *paires):   # un texte introuvable arrête tout : mieux vaut garder l'ancienne version en ligne qu'un site cassé
    p = os.path.join(SORTIE, f); t = open(p, encoding='utf8').read()
    for a, b in paires:
        if a not in t: sys.exit('Introuvable dans %s : %s' % (f, a))
        t = t.replace(a, b)
    open(p, 'w', encoding='utf8').write(t)

shutil.rmtree(SORTIE, ignore_errors=True)
def depot(r):
    if LOCAL: return os.path.join(LOCAL, r)
    d = os.path.join(ICI, '.depots', r)
    shutil.rmtree(d, ignore_errors=True)
    subprocess.run(['git', 'clone', '-q', '--depth', '1', 'https://github.com/timothee911/%s.git' % r, d], check=True)
    return d
copie(ICI, SORTIE)
copie(depot('Vortex-Games-Store'), SORTIE + '/store')
for j in JEUX: copie(depot(j), SORTIE + '/' + j, True)

for d in ('', 'store/'):
    change(d + 'jeux.js', ("BASE + 'Vortex-Games/", "BASE + '"))
    change(d + 'app.js',
        ("const chemin = location.pathname.match(/^(.*\\/)Vortex-Games(-Store)?\\//i);", "const chemin = ['', '/', /^\\/store(\\/|$)/.test(location.pathname)];"),
        ("SITES = { main: RACINE + 'Vortex-Games/', store: RACINE + 'Vortex-Games-Store/' }", "SITES = { main: RACINE, store: RACINE + 'store/' }"),
        ("? 'Vortex-Games/' + g.url", "? g.url"),
        ("const apk = f => SITES.main +", "const apk = f => (%s.includes(f) ? '%s/Vortex-Games/' : SITES.main) +" % (sorted(set(gros)), G)))
change('compte.html', ('`https://${GITHUB_USER}.github.io`', 'location.origin'))
change('tim-account.js', ("/^(.*\\/Vortex-Games\\/)[a-z0-9-]+\\//i", "/^(\\/)(cavale|defense-de-base|hill-rush|nuit-sans-fin|petit-roi|gravolt)\\//"))
change('sw.js', ("path = url.pathname.slice(new URL(self.registration.scope).pathname.length);", "path = url.pathname.slice(1);\n  if (/^(%s|store)\\//.test(path)) return;" % '|'.join(JEUX)))

# Cloudflare renvoie « page.html » vers « page » : sans ça, une copie gardée hors ligne après ce renvoi serait refusée par le navigateur
NET = """/* Copies hors ligne : enlève la marque de redirection */
for (const C of [Cache, CacheStorage]) { const m = C.prototype.match; C.prototype.match = async function (...a) { const r = await m.apply(this, a); return r && r.redirected ? new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers }) : r; }; }
"""
for r, _, fs in os.walk(SORTIE):
    for f in fs:
        if f in ('sw.js', 'jeu-sw.js'):
            p = os.path.join(r, f); t = open(p, encoding='utf8').read(); open(p, 'w', encoding='utf8').write(NET + t)

# La liste des fichiers avec leur empreinte (comme Git) : l'application Android s'en sert pour garder une copie et la mettre à jour
liste = {'site': {}, 'store': {}, **{j: {} for j in JEUX}}
for r, _, fs in os.walk(SORTIE):
    for f in fs:
        p = os.path.relpath(os.path.join(r, f), SORTIE); d, _, q = p.partition('/')
        if p == '404.html' or p.startswith(('android/', '.')) or '/.' in p or re.search(r'(?i)\.(md|sql|ya?ml|py|cjs|frag|txt|gradle|apk)$', p): continue
        b = open(os.path.join(r, f), 'rb').read(); e = [hashlib.sha1(b'blob %d\0' % len(b) + b).hexdigest(), len(b)]
        if q and d in liste: liste[d][q] = e
        else: liste['site'][p] = e
json.dump(liste, open(os.path.join(SORTIE, 'fichiers.json'), 'w'), ensure_ascii=False, sort_keys=True)

# La version de l'application à télécharger, lue dans l'APK lui-même : les applications plus anciennes affichent « Nouvelle mise à jour à installer »
v = re.search(rb'VortexGamesAppli/(\d+(?:\.\d+)*)', zipfile.ZipFile(os.path.join(ICI, 'android/Night-Ghost-Games.apk')).read('classes.dex'))
if not v: sys.exit("Version introuvable dans l'APK")
os.makedirs(SORTIE + '/android', exist_ok=True)
json.dump({'appli': v.group(1).decode()}, open(os.path.join(SORTIE, 'android/version.json'), 'w'))

n, reste = 0, []
for r, _, fs in os.walk(SORTIE):
    for f in fs:
        n += 1; p = os.path.join(r, f)
        if TEXTE.search(f) and re.search(r'(?<!Timothee911)/Vortex-Games', open(p, encoding='utf8', errors='ignore').read().replace(G + '/Vortex-Games/', '')): reste.append(os.path.relpath(p, SORTIE))
print(n, 'fichiers ; restés sur GitHub :', sorted(set(gros)), '; anciennes adresses :', reste)
