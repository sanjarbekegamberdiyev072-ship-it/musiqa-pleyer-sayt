/* Music Playlist UZB: hisob, bulutga saqlash va admin panel */
(function () {
  const BASE = 'https://mgsxocnpfafrpgojpgbe.supabase.co';
  const KEY = 'sb_publishable_sK3tQdMOrsAaxjDKnXEehQ_Xi_8_46x';
  const K = { favs: 'aetheris_favs', recent: 'aetheris_recent', playlists: 'aetheris_playlists', lyrics: 'aetheris_lyrics', tracks: 'aetheris_saved_tracks' };
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const wr = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const $ = (id) => document.getElementById(id);
  let session = rd('mp_session', null), profile = null, ready = false, busy = false, refreshing = null;

  async function freshen() {
    if (Date.now() < session.exp - 60000) return;
    if (!refreshing) refreshing = (async () => {
      const r = await fetch(BASE + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
      if (!r.ok) {
        if (r.status === 400 || r.status === 401) { session = null; localStorage.removeItem('mp_session'); label(); }
        throw new Error('Qaytadan kiring');
      }
      keep(await r.json());
    })().finally(() => { refreshing = null; });
    await refreshing;
  }

  async function api(path, { method = 'GET', body, auth = true, headers = {} } = {}) {
    const h = { apikey: KEY, ...headers };
    if (body) h['Content-Type'] = 'application/json';
    if (auth && session) { await freshen(); h.Authorization = 'Bearer ' + session.access_token; }
    const r = await fetch(BASE + path, { method, headers: h, body: body && JSON.stringify(body) });
    const text = await r.text();
    const j = text ? JSON.parse(text) : null;
    if (!r.ok) throw new Error((j && (j.msg || j.error_description || j.message)) || 'Xato ' + r.status);
    return j;
  }

  function keep(s) {
    session = { access_token: s.access_token, refresh_token: s.refresh_token, exp: Date.now() + s.expires_in * 1000, id: s.user.id, email: s.user.email };
    wr('mp_session', session);
  }

  // Telefondagi MP3 fayllar bulutga chiqmaydi
  const snap = () => ({ favs: rd(K.favs, []), recent: rd(K.recent, []), playlists: rd(K.playlists, []), lyrics: rd(K.lyrics, {}), tracks: rd(K.tracks, []).filter((t) => !t.isLocalFile) });
  function applyData(d) {
    const local = rd(K.tracks, []).filter((t) => t.isLocalFile);
    wr(K.favs, d.favs || []); wr(K.recent, d.recent || []); wr(K.playlists, d.playlists || []);
    wr(K.lyrics, d.lyrics || {}); wr(K.tracks, (d.tracks || []).concat(local));
    localStorage.setItem('mp_pushed', JSON.stringify(snap()));
  }

  async function pull() {
    const rows = await api('/rest/v1/user_data?select=data,updated_at&user_id=eq.' + session.id);
    const row = rows[0], owner = localStorage.getItem('mp_owner');
    localStorage.setItem('mp_owner', session.id);
    if (row && (owner !== session.id || localStorage.getItem('mp_synced') !== row.updated_at)) {
      applyData(row.data);
      localStorage.setItem('mp_synced', row.updated_at);
      location.reload();
      return;
    }
    if (!row) {
      localStorage.removeItem('mp_pushed');
      if (owner && owner !== session.id) { applyData({}); localStorage.removeItem('mp_pushed'); location.reload(); return; }
    }
    ready = true;
    await push();
  }

  async function push() {
    if (!session || !ready) return;
    const s = JSON.stringify(snap());
    if (s === localStorage.getItem('mp_pushed')) return;
    const rows = await api('/rest/v1/user_data?on_conflict=user_id', {
      method: 'POST',
      body: { user_id: session.id, data: JSON.parse(s), updated_at: new Date().toISOString() },
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' }
    });
    localStorage.setItem('mp_pushed', s);
    localStorage.setItem('mp_synced', rows[0].updated_at);
  }

  function signOutLocal() {
    session = null;
    applyData({});
    ['mp_session', 'mp_owner', 'mp_synced', 'mp_pushed'].forEach((k) => localStorage.removeItem(k));
    location.reload();
  }

  async function logout() {
    let saved = ready;
    try { await push(); } catch (_) { saved = false; }
    if (!saved && !confirm('Oxirgi o‘zgarishlar bulutga saqlanmagan bo‘lishi mumkin. Baribir chiqasizmi?')) return;
    try { await api('/auth/v1/logout?scope=local', { method: 'POST' }); } catch (_) {}
    signOutLocal();
  }

  async function start() {
    if (!session || busy) return;
    busy = true;
    try {
      profile = (await api('/rest/v1/profiles?select=is_admin,blocked&id=eq.' + session.id))[0] || {};
      if (profile.blocked) { alert('Hisobingiz bloklangan.'); signOutLocal(); return; }
      await pull();
    } finally { busy = false; }
  }

  // Interfeys
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'upload-card';
  btn.style.cssText = 'width:100%;color:inherit;font-family:inherit;text-align:left';
  btn.innerHTML = '<span class="upload-icon">👤</span><div><strong></strong><small></small></div>';
  document.querySelector('.sidebar-footer').prepend(btn);
  function label() {
    btn.querySelector('strong').textContent = session ? 'Hisobim' : 'Hisobga kirish';
    btn.querySelector('small').textContent = session ? session.email : 'Qo‘shiqlaringiz saqlanib qoladi';
  }

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop hidden';
  modal.innerHTML = '<div class="modal-card" style="max-height:80vh;overflow-y:auto"></div>';
  document.body.appendChild(modal);
  const card = modal.firstChild;
  modal.onclick = (e) => { if (e.target === modal) modal.classList.add('hidden'); };

  function loginView() {
    card.innerHTML = '<h3>Hisobga kirish</h3><input id="acEmail" type="email" placeholder="Email" autocomplete="email"><input id="acPass" type="password" placeholder="Parol (kamida 6 belgi)" autocomplete="current-password"><p id="acMsg"></p><div class="modal-actions"><button type="button" class="pill-btn" id="acNew">Ro‘yxatdan o‘tish</button><button type="button" class="primary-btn" id="acIn">Kirish</button></div>';
    const enter = async (isNew) => {
      $('acMsg').textContent = 'Kuting…';
      try {
        const r = await api(isNew ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email: $('acEmail').value.trim(), password: $('acPass').value } });
        if (!r.access_token) { $('acMsg').textContent = 'Emailingizni tasdiqlang, keyin “Kirish”ni bosing.'; return; }
        keep(r); label(); modal.classList.add('hidden');
        await start();
      } catch (e) { if ($('acMsg')) $('acMsg').textContent = e.message; }
    };
    $('acNew').onclick = () => enter(true);
    $('acIn').onclick = () => enter(false);
  }

  function accountView() {
    card.innerHTML = `<h3>Hisobim</h3><p>${esc(session.email)}</p><p>Sevimlilar va pleylistlar bulutda saqlanadi. MP3 fayllar telefonda qoladi.</p><div class="modal-actions">${profile && profile.is_admin ? '<button type="button" class="pill-btn" id="acAdmin">Admin panel</button>' : ''}<button type="button" class="primary-btn" id="acOut">Chiqish</button></div>`;
    $('acOut').onclick = logout;
    if ($('acAdmin')) $('acAdmin').onclick = adminView;
  }

  async function adminView() {
    card.innerHTML = '<h3>Admin panel</h3><p>Yuklanmoqda…</p>';
    try {
      const users = await api('/rest/v1/rpc/admin_users', { method: 'POST', body: {} });
      const news = await api('/rest/v1/announcements?select=id,body&order=id.desc&limit=5');
      card.innerHTML = `<h3>Admin panel</h3>
        <p>Foydalanuvchilar: ${users.length} • Bloklangan: ${users.filter((u) => u.blocked).length} • Saqlangan qo‘shiqlar: ${users.reduce((n, u) => n + u.songs, 0)}</p>
        <input id="adText" maxlength="500" placeholder="Hammaga e’lon yozing">
        <button type="button" class="primary-btn" id="adSend">E’lonni yuborish</button>
        ${news.map((n) => `<div class="shortcut-row"><span>${esc(n.body)}</span><button type="button" class="pill-btn" data-del="${n.id}">O‘chirish</button></div>`).join('')}
        <h3>Foydalanuvchilar</h3>
        ${users.map((u) => `<div class="shortcut-row"><span style="word-break:break-all">${esc(u.email)}<br><small>${u.songs} qo‘shiq • ${u.favs} sevimli</small></span>${u.is_admin ? '<small>Ega</small>' : `<button type="button" class="pill-btn" data-uid="${u.id}" data-block="${!u.blocked}">${u.blocked ? 'Ochish' : 'Bloklash'}</button>`}</div>`).join('')}`;
      const act = async (fn) => { try { await fn(); await adminView(); } catch (e) { alert(e.message); } };
      $('adSend').onclick = () => { const body = $('adText').value.trim(); if (body) act(() => api('/rest/v1/announcements', { method: 'POST', body: { body } })); };
      card.querySelectorAll('[data-del]').forEach((b) => { b.onclick = () => act(() => api('/rest/v1/announcements?id=eq.' + b.dataset.del, { method: 'DELETE' })); });
      card.querySelectorAll('[data-uid]').forEach((b) => { b.onclick = () => act(() => api('/rest/v1/rpc/admin_set_blocked', { method: 'POST', body: { target: b.dataset.uid, value: b.dataset.block === 'true' } })); });
    } catch (e) { card.innerHTML = `<h3>Admin panel</h3><p>${esc(e.message)}</p>`; }
  }

  btn.onclick = () => { if (session) accountView(); else loginView(); modal.classList.remove('hidden'); };

  // Hammaga e'lon
  api('/rest/v1/announcements?select=id,body&order=id.desc&limit=1', { auth: false }).then((r) => {
    const n = r[0];
    if (!n || localStorage.getItem('mp_seen') === String(n.id)) return;
    const bar = document.createElement('button');
    bar.type = 'button';
    bar.textContent = '📢 ' + n.body + '  ✕';
    bar.style.cssText = 'position:fixed;top:10px;left:10px;right:10px;z-index:54;padding:12px 14px;border:none;border-radius:14px;background:#7dd3fc;color:#060b16;font:600 13px sans-serif;text-align:left';
    bar.onclick = () => { localStorage.setItem('mp_seen', n.id); bar.remove(); };
    document.body.appendChild(bar);
  }).catch(() => {});

  label();
  start().catch(() => {});
  setInterval(() => { if (session) (ready ? push() : start()).catch(() => {}); }, 5000);
})();
