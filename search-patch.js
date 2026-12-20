/* Music Playlist UZB: yangi qidiruv tizimi (index.html dagi eski qidiruvni almashtiradi) */
(function () {
  const CACHE_KEY = 'aetheris_search_cache_v1';
  const HIST_KEY = 'aetheris_search_history';
  const TTL = 7 * 24 * 3600 * 1000;
  const POPULAR = ['Bunyodbek Odilbekov', 'Samandar Ergashev', 'Ozodbek Nazarbekov', 'Shahzoda', 'Rayhon', 'Ulug‘bek Rahmatullayev', 'Jasur Umirov', 'Ziyoda'];
  const $ = (id) => document.getElementById(id);
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (_) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };

  document.title = 'Music Playlist UZB';

  const st = document.createElement('style');
  st.textContent = `
    .online-results-grid{grid-template-columns:1fr!important;max-height:340px!important}
    .online-item{cursor:pointer}
    .online-item:hover{border-color:var(--accent-ice)}
    .online-item .dur{font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--text-secondary);flex-shrink:0}
    .online-item .add-only{background:rgba(255,255,255,.08);color:var(--text-primary);border:1px solid var(--border-ice)}
    .chips-row{display:flex;gap:6px;overflow-x:auto;flex-shrink:0;padding-bottom:2px}
    .chips-row .chip{flex-shrink:0;background:rgba(255,255,255,.05);border:1px solid var(--border-ice);color:var(--text-secondary);padding:5px 11px;border-radius:99px;font-size:11.5px;cursor:pointer;white-space:nowrap}
    .chips-row .chip:hover{border-color:var(--accent-ice);color:var(--text-primary)}
    .search-note{padding:10px;color:var(--text-secondary);font-size:12px;line-height:1.55}`;
  document.head.appendChild(st);

  const panel = $('onlineResultsPanel');
  const grid = $('onlineResultsGrid');
  const input = $('globalSearchInput');
  const chips = document.createElement('div');
  chips.className = 'chips-row';
  panel.parentNode.insertBefore(chips, panel);

  const cleanTitle = (t) => decodeHtml(t).replace(/\s*[\(\[][^\)\]]*(official|video|audio|lyrics|klip|clip|music|hd|4k)[^\)\]]*[\)\]]/gi, '').replace(/\s{2,}/g, ' ').trim();
  const cleanArtist = (a) => decodeHtml(a).replace(/\s*-\s*Topic$/i, '').trim();
  const isoSec = (s) => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s || ''); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };

  function renderChips() {
    const hist = rd(HIST_KEY, []);
    const names = [...hist, ...POPULAR.filter((n) => !hist.includes(n))].slice(0, 10);
    chips.innerHTML = names.map((n) => `<button type="button" class="chip" data-q="${esc(n)}">${hist.includes(n) ? '◷ ' : ''}${esc(n)}</button>`).join('');
    chips.querySelectorAll('.chip').forEach((b) => { b.onclick = () => { input.value = b.dataset.q; window.runSearch(); }; });
  }

  async function fetchYT(q) {
    const region = searchRegion === 'uz' ? '&regionCode=UZ&relevanceLanguage=uz' : '';
    const key = encodeURIComponent(YT_API_KEY);
    const res = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&videoEmbeddable=true&maxResults=15${region}&q=${encodeURIComponent(q)}&key=${key}`);
    const data = await res.json();
    if (data.error) throw data.error;
    const items = (data.items || []).filter((it) => it.id && it.id.videoId).map((it) => ({
      title: cleanTitle(it.snippet.title) || q,
      artist: cleanArtist(it.snippet.channelTitle) || 'YouTube',
      ytVideoId: it.id.videoId,
      url: `https://www.youtube.com/watch?v=${it.id.videoId}`,
      cover: (it.snippet.thumbnails.medium || it.snippet.thumbnails.default || {}).url || './4641.jpg',
      duration: 0
    }));
    if (items.length) {
      try {
        const d = await (await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${items.map((x) => x.ytVideoId).join(',')}&key=${key}`)).json();
        const map = {};
        (d.items || []).forEach((v) => { map[v.id] = isoSec(v.contentDetails.duration); });
        items.forEach((x) => { x.duration = map[x.ytVideoId] || 0; });
      } catch (_) {}
    }
    return items;
  }

  function addTrack(item, play) {
    const id = 'yt-' + item.ytVideoId;
    let idx = tracks.findIndex((t) => t.id === id);
    if (idx === -1) {
      tracks.push({ id, title: item.title, artist: item.artist, url: item.url, ytVideoId: item.ytVideoId, cover: item.cover, duration: item.duration || 0, accent: 'rgba(125,211,252,0.28)' });
      idx = tracks.length - 1;
      saveTracksList();
    }
    if (play) loadTrack(idx, true); else renderPlaylist();
  }

  function paint(q, cached) {
    panel.classList.remove('hidden');
    $('onlineResultsTitle').textContent = `🌐 “${q}”: ${searchItems.length} ta natija${cached ? ' (keshdan)' : ''}`;
    $('openYtSearchTabBtn').href = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
    if (!searchItems.length) { grid.innerHTML = '<div class="search-note">Natija topilmadi. Nomini boshqacha yozib ko‘ring.</div>'; return; }
    grid.innerHTML = searchItems.map((it, i) => `
      <div class="online-item" data-i="${i}">
        <img src="${it.cover}" alt="" />
        <div class="online-item-info"><strong>${esc(it.title)}</strong><span>${esc(it.artist)}</span></div>
        <span class="dur">${it.duration ? fmt(it.duration) : ''}</span>
        <button type="button" data-play="${i}">▶</button>
        <button type="button" class="add-only" data-add="${i}">+</button>
      </div>`).join('');
    grid.querySelectorAll('.online-item').forEach((row) => {
      const it = searchItems[+row.dataset.i];
      row.onclick = (e) => {
        if (e.target.closest('[data-add]')) { addTrack(it, false); e.target.closest('[data-add]').textContent = '✓'; return; }
        addTrack(it, true);
      };
    });
  }

  function paintError(q, err) {
    panel.classList.remove('hidden');
    $('onlineResultsTitle').textContent = '🌐 Qidiruv';
    const reason = err && err.errors && err.errors[0] ? err.errors[0].reason : '';
    let msg = 'Qidirishda xatolik chiqdi. Internetni tekshirib, qayta urinib ko‘ring.';
    if (reason === 'quotaExceeded' || reason === 'rateLimitExceeded') msg = 'Bugungi qidiruv limiti tugadi. Ertaga yana ishlaydi. Hozircha pastdagi “YouTube’da ochish” tugmasi bilan toping, havolani “+ Audio havola” orqali qo‘shing.';
    else if (reason === 'keyInvalid' || reason === 'ipRefererBlocked' || reason === 'forbidden') msg = 'API kalit ishlamayapti (noto‘g‘ri yoki cheklov xato sozlangan).';
    $('openYtSearchTabBtn').href = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
    grid.innerHTML = `<div class="search-note">${msg}</div>`;
  }

  window.runSearch = async function () {
    const q = input.value.trim();
    searchQuery = q;
    renderPlaylist();
    if (q.length < 2) { panel.classList.add('hidden'); return; }
    const token = ++searchToken;
    wr(HIST_KEY, [q, ...rd(HIST_KEY, []).filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 8));
    renderChips();
    grid.innerHTML = '<div class="search-note">Qidirilmoqda…</div>';
    panel.classList.remove('hidden');
    const key = `${searchRegion}|${q.toLowerCase()}`;
    const cache = rd(CACHE_KEY, {});
    let items, cached = false;
    if (cache[key] && Date.now() - cache[key].t < TTL) { items = cache[key].items; cached = true; }
    else {
      try {
        items = await fetchYT(q);
        cache[key] = { t: Date.now(), items };
        const keys = Object.keys(cache).sort((a, b) => cache[b].t - cache[a].t);
        keys.slice(60).forEach((k) => delete cache[k]);
        wr(CACHE_KEY, cache);
      } catch (err) { if (token === searchToken) paintError(q, err); return; }
    }
    if (token !== searchToken) return;
    searchItems = items;
    paint(q, cached);
  };

  // Yozayotganda faqat kutubxonadan filtrlaydi (API ishlatilmaydi). Internetdan qidirish: Enter yoki “Qidirish”.
  input.oninput = () => { searchQuery = input.value.trim(); renderPlaylist(); };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); window.runSearch(); } });
  $('onlineSearchBtn').onclick = () => window.runSearch();
  $('searchRegionFilter').onchange = function () { searchRegion = this.value; renderPlaylist(); };
  $('closeOnlineResults').onclick = () => panel.classList.add('hidden');

  renderChips();
})();
