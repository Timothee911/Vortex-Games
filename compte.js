/* Compte Night Ghost Games : la même session que la page compte.html et que les jeux (clé « tim_sb »).
   Ce fichier lit la session, la renouvelle, et s'occupe des favoris, des notes et des avis. La connexion se fait dans compte.html. */
const Compte = (() => {
  const SB = { url: 'https://gpeuehflunscjwowkyma.supabase.co', key: 'sb_publishable_u4Y9s0iCAMyfa_wTuZyexw_JxS9OLNa' };
  const lit = () => { try { return JSON.parse(localStorage.getItem('tim_sb') || 'null'); } catch (e) { return null; } };
  const garde = v => { try { v ? localStorage.setItem('tim_sb', JSON.stringify(v)) : localStorage.removeItem('tim_sb'); } catch (e) { /* stockage bloqué */ } };
  let s = lit(); const suivi = [];
  const change = () => suivi.forEach(f => f());
  async function renouvelle() {
    if (!s || !s.rt) return false;
    const r = await fetch(SB.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SB.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.rt }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!r) return null; // réseau coupé : on garde la session
    if (!r.ok || !j.access_token) {
      const n = lit(); if (n && n.at !== s.at) { s = n; return true; } // un jeu ouvert vient de la renouveler
      return r.status >= 500 || r.status === 429 || r.status === 408 ? null : false; // serveur en panne : on garde la session
    }
    s = { ...s, at: j.access_token, rt: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000 - 30000 }; garde(s); return true;
  }
  const finie = () => {
    if (s) try { localStorage.setItem('tim_perdu', JSON.stringify({ uid: s.uid, pseudo: s.pseudo, email: s.email })); } catch (e) { /* stockage bloqué */ } // les jeux gardent la partie de cet appareil
    s = null; garde(null); change(); };
  async function sb(chemin, opt = {}, avec = true, encore = false) {
    const rate = { ok: false, status: 0, j: null };
    if (avec) { const n = lit(); if (!n && s) { s = null; change(); } else if (n) s = n; } // un jeu ou un autre onglet a pu renouveler la session
    const h = { apikey: SB.key, 'Content-Type': 'application/json', ...opt.headers };
    if (avec && s) {
      if (Date.now() > s.exp) { const k = await renouvelle(); if (k === false) { finie(); return { ...rate, status: 401 }; } if (k === null) return rate; }
      h.Authorization = 'Bearer ' + s.at;
    }
    const r = await fetch(SB.url + chemin, { ...opt, headers: h }).catch(() => null);
    if (!r) return rate;
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { /* réponse vide */ }
    if (avec && s && r.status === 401) { const k = encore ? false : await renouvelle(); if (k) return sb(chemin, opt, avec, true); if (k === false) finie(); }
    return { ok: r.ok, status: r.status, j };
  }
  const jeu = g => 'game=eq.' + encodeURIComponent(g);
  addEventListener('storage', e => { if (e.key === 'tim_sb') { s = lit(); change(); } });
  return {
    get qui() { return s; }, suit: f => suivi.push(f),
    favoris: async () => { const r = await sb('/rest/v1/favorites?select=game'); return r.ok && Array.isArray(r.j) ? r.j.map(x => x.game) : null; },
    favori: async (g, on) => (await (on ? sb('/rest/v1/favorites?on_conflict=user_id,game', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ game: g }) }) : sb('/rest/v1/favorites?' + jeu(g), { method: 'DELETE' }))).ok,
    notes: async () => { const r = await sb('/rest/v1/game_ratings?select=game,moyenne,avis', {}, false); return r.ok && Array.isArray(r.j) ? Object.fromEntries(r.j.map(x => [x.game, x])) : null; },
    avis: async g => { const r = await sb('/rest/v1/reviews?' + jeu(g) + '&select=id,user_id,pseudo,stars,comment,created_at&order=created_at.desc&limit=100', {}, false); return r.ok && Array.isArray(r.j) ? r.j : null; },
    publie: async (g, stars, comment) => (await sb('/rest/v1/reviews?on_conflict=game,user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ game: g, stars, comment: comment || null }) })).ok,
    retire: async g => !!s && (await sb('/rest/v1/reviews?' + jeu(g) + '&user_id=eq.' + encodeURIComponent(s.uid), { method: 'DELETE' })).ok
  };
})();
