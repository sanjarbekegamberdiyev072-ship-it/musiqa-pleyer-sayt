// =========================================================
// AETHERIS AUDIO — PREMIUM WINTER EDITION (app.js)
// =========================================================

const DEFAULT_TRACKS = [
  {
    id: 'def-1',
    title: 'Winter Midnight Symphony',
    artist: 'Aetheris Ensemble',
    duration: 184,
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    ytId: null,
    cover: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    accent: 'rgba(56, 189, 248, 0.28)',
    lyrics: "Qor yog‘ar ohista, tun sokin va jim,\nYulduzlar ostida porlar keng osmon.\nSovuq shamol kuylar qishki ohangin,\nQalbda iliq xotira yashaydi hamon."
  },
  {
    id: 'def-2',
    title: 'Crystal Pine Forest',
    artist: 'Nordic Nocturne',
    duration: 212,
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    ytId: null,
    cover: 'https://images.unsplash.com/photo-1483664852095-d6cc6870702d?auto=format&fit=crop&w=600&q=80',
    accent: 'rgba(129, 140, 248, 0.28)',
    lyrics: "Archa shoxlarida kumush qor izi,\nUzoqda miltirar chiroqlar nuri.\nHar bir nota ichra qishning nafasi,\nSokin kechalarning eng go‘zal siri."
  },
  {
    id: 'def-3',
    title: 'Aurora Over Frozen Lake',
    artist: 'Vespera Strings',
    duration: 196,
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    ytId: null,
    cover: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=600&q=80',
    accent: 'rgba(45, 212, 191, 0.26)',
    lyrics: "Muzlagan ko‘l uzra shimol yog‘dusi,\nMoviy va binafsha ranglar jilvasi.\nYangi yil oqshomi kirib kelmoqda,\nYurakda yangraydi orzu navosi."
  },
  {
    id: 'def-4',
    title: 'Golden Hearth & Snowfall',
    artist: 'Clara Lindqvist',
    duration: 225,
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
    ytId: null,
    cover: 'https://images.unsplash.com/photo-1512389142860-9c449e58a543?auto=format&fit=crop&w=600&q=80',
    accent: 'rgba(245, 201, 123, 0.26)',
    lyrics: "Deraza ortida oppoq qor bo‘roni,\nIchkarida esa iliq sham yorug‘i.\nHar lahza bayramning shukuhin berar,\nQishning eng musaffo, sokin qo‘shig‘i."
  }
];

// =========================================================
// APPLICATION STATE & STORAGE
// =========================================================

let tracks = [];
let cur = -1;
let playing = false;
let isShuffle = false;
let repeatMode = 'all'; // 'all' | 'one' | 'none'
let vizMode = 'bars';   // 'bars' | 'wave' | 'circle' | 'spectrum'
let currentFilter = 'all';
let searchQuery = '';
let sortMode = 'custom';
let snowOn = true;

let db = null;
let sTimer = null;
let searchCounter = 0;
let sResults = [];
let rawPool = [];
let draggedTrackId = null;

let sleepTimerId = null;
let sleepSecondsLeft = 0;

let favorites = JSON.parse(localStorage.getItem('aetheris_favs_2027') || '[]');
let recentlyPlayed = JSON.parse(localStorage.getItem('aetheris_recent_2027') || '[]');
let customPlaylists = JSON.parse(localStorage.getItem('aetheris_playlists_2027') || '[]');
let lyricsMap = JSON.parse(localStorage.getItem('aetheris_lyrics_2027') || '{}');

if (!customPlaylists.length) {
  customPlaylists = [{ id: 'pl-winter', name: 'Yangi Yil Pleylistim', trackIds: [] }];
}

// Audio & YouTube Elements
const aud = document.getElementById('audioElement');
let ytPlayer = null;
let ytReady = false;
let activeType = 'none'; // 'none' | 'audio' | 'yt'

// Web Audio API Nodes
let audioCtx = null;
let analyser = null;
let dataArray = null;
let bassFilter = null;
let midFilter = null;
let trebleFilter = null;
let webAudioReady = false;
let webAudioBlockedByCors = false;

// =========================================================
// YOUTUBE IFRAME API HOOK
// =========================================================

window.onYouTubeIframeAPIReady = function () {
  const ytEl = document.getElementById('ytPlayer');
  if (!ytEl || typeof YT === 'undefined' || !YT.Player) return;

  ytPlayer = new YT.Player('ytPlayer', {
    height: '1',
    width: '1',
    playerVars: { autoplay: 0, controls: 0, playsinline: 1 },
    events: {
      onReady: function () {
        ytReady = true;
      },
      onStateChange: function (e) {
        if (e.data === 0) nextTrack();
        if (e.data === 1) {
          playing = true;
          syncPlayUI();
          renderPlaylist();
        }
        if (e.data === 2) {
          playing = false;
          syncPlayUI();
          renderPlaylist();
        }
      }
    }
  });
};

// =========================================================
// INDEXEDDB INITIALIZATION & TRACK PERSISTENCE
// =========================================================

function initDatabase() {
  if (!('indexedDB' in window)) {
    tracks = [...DEFAULT_TRACKS];
    loadTrack(0, false);
    return;
  }

  const req = indexedDB.open('PleyerDB_2027', 1);

  req.onupgradeneeded = function (e) {
    const database = e.target.result;
    if (!database.objectStoreNames.contains('songs')) {
      database.createObjectStore('songs', { keyPath: 'id', autoIncrement: true });
    }
  };

  req.onsuccess = function (e) {
    db = e.target.result;
    const tx = db.transaction('songs', 'readonly');
    const store = tx.objectStore('songs');
    store.getAll().onsuccess = function (ev) {
      const saved = (ev.target.result || []).map((r) => ({
        id: 'db-' + r.id,
        dbId: r.id,
        title: r.name || 'Nomsiz trek',
        artist: r.artist || (r.file ? 'Mahalliy MP3' : r.ytId ? 'YouTube' : 'Onlayn audio'),
        duration: r.duration || 0,
        url: r.file ? URL.createObjectURL(r.file) : (r.remoteUrl || null),
        ytId: r.ytId || null,
        cover: r.cover || DEFAULT_TRACKS[0].cover,
        accent: r.accent || 'rgba(125, 211, 252, 0.25)'
      }));

      tracks = saved.length ? [...saved, ...DEFAULT_TRACKS] : [...DEFAULT_TRACKS];
      loadTrack(0, false);
    };
  };

  req.onerror = function () {
    tracks = [...DEFAULT_TRACKS];
    loadTrack(0, false);
  };
}

function saveTrackToDB(meta) {
  if (!db) return;
  try {
    const tx = db.transaction('songs', 'readwrite');
    const store = tx.objectStore('songs');
    const addReq = store.add({
      name: meta.title,
      artist: meta.artist,
      duration: meta.duration || 0,
      file: meta.file || null,
      remoteUrl: meta.url && !meta.url.startsWith('blob:') ? meta.url : null,
      ytId: meta.ytId || null,
      cover: meta.cover || DEFAULT_TRACKS[0].cover,
      accent: meta.accent || 'rgba(125, 211, 252, 0.25)'
    });
    addReq.onsuccess = function (ev) {
      meta.dbId = ev.target.result;
    };
  } catch (err) {
    console.warn('IndexedDB yozishda xatolik:', err);
  }
}

function addTrackItem({ title, artist, duration = 0, url = null, ytId = null, file = null, cover = null, accent = null, autoPlay = false, persist = true }) {
  const item = {
    id: 'trk-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    dbId: null,
    title: title || 'Nomsiz trek',
    artist: artist || (file ? 'Mahalliy MP3 fayl' : ytId ? 'YouTube' : 'Audio trek'),
    duration,
    url,
    ytId,
    cover: cover || DEFAULT_TRACKS[cur % DEFAULT_TRACKS.length]?.cover || DEFAULT_TRACKS[0].cover,
    accent: accent || 'rgba(125, 211, 252, 0.26)'
  };

  tracks.unshift(item);
  if (persist) saveTrackToDB({ ...item, file });
  loadTrack(0, autoPlay);
}

// =========================================================
// WEB AUDIO API SETUP (EQUALIZER + REAL ANALYSER)
// =========================================================

function initWebAudio() {
  if (webAudioReady || webAudioBlockedByCors || !aud) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    const source = audioCtx.createMediaElementSource(aud);

    bassFilter = audioCtx.createBiquadFilter();
    bassFilter.type = 'lowshelf';
    bassFilter.frequency.value = 60;

    midFilter = audioCtx.createBiquadFilter();
    midFilter.type = 'peaking';
    midFilter.frequency.value = 1000;
    midFilter.Q.value = 1;

    trebleFilter = audioCtx.createBiquadFilter();
    trebleFilter.type = 'highshelf';
    trebleFilter.frequency.value = 10000;

    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    dataArray = new Uint8Array(analyser.frequencyBinCount);

    source.connect(bassFilter);
    bassFilter.connect(midFilter);
    midFilter.connect(trebleFilter);
    trebleFilter.connect(analyser);
    analyser.connect(audioCtx.destination);

    applyEQFromInputs();
    webAudioReady = true;
  } catch (err) {
    webAudioBlockedByCors = true;
  }
}

function applyEQFromInputs() {
  const bassEl = document.getElementById('eqBass');
  const midEl = document.getElementById('eqMid');
  const trebleEl = document.getElementById('eqTreble');
  if (!bassEl || !midEl || !trebleEl) return;

  const b = Number(bassEl.value);
  const m = Number(midEl.value);
  const t = Number(trebleEl.value);

  if (document.getElementById('valBass')) document.getElementById('valBass').textContent = `${b} dB`;
  if (document.getElementById('valMid')) document.getElementById('valMid').textContent = `${m} dB`;
  if (document.getElementById('valTreble')) document.getElementById('valTreble').textContent = `${t} dB`;

  if (bassFilter) bassFilter.gain.value = b;
  if (midFilter) midFilter.gain.value = m;
  if (trebleFilter) trebleFilter.gain.value = t;
}

// =========================================================
// PLAYBACK ENGINE
// =========================================================

function stopAllMedia() {
  if (aud) aud.pause();
  if (ytReady && ytPlayer && typeof ytPlayer.pauseVideo === 'function') {
    try { ytPlayer.pauseVideo(); } catch (_) {}
  }
}

function syncPlayUI() {
  const playBtn = document.getElementById('playPauseBtn');
  const statusEl = document.getElementById('playbackStatusText');
  const dotEl = document.getElementById('liveDot');
  const artWrap = document.getElementById('albumArtWrap');

  if (playBtn) playBtn.textContent = playing ? '⏸' : '▶';
  if (statusEl) statusEl.textContent = playing ? 'IJRO ETILMOQDA' : (cur >= 0 ? 'PAUZA / TAYYOR' : 'TAYYOR');
  if (dotEl) dotEl.classList.toggle('active', playing);
  if (artWrap) artWrap.classList.toggle('playing', playing);
}

function loadTrack(index, autoPlay = false) {
  stopAllMedia();
  if (!tracks.length || index < 0) {
    cur = -1;
    activeType = 'none';
    playing = false;
    updateProgressBar(0, 0);
    syncPlayUI();
    renderPlaylist();
    return;
  }

  cur = ((index % tracks.length) + tracks.length) % tracks.length;
  const track = tracks[cur];

  // Update metadata UI
  if (document.getElementById('trackTitle')) document.getElementById('trackTitle').textContent = track.title;
  if (document.getElementById('trackArtist')) document.getElementById('trackArtist').textContent = track.artist;
  if (document.getElementById('dockTitle')) document.getElementById('dockTitle').textContent = track.title;
  if (document.getElementById('dockArtist')) document.getElementById('dockArtist').textContent = track.artist;

  const cover = track.cover || DEFAULT_TRACKS[0].cover;
  if (document.getElementById('albumArt')) document.getElementById('albumArt').src = cover;
  if (document.getElementById('dockArt')) document.getElementById('dockArt').src = cover;

  // Dynamic Background Color
  document.documentElement.style.setProperty('--ambient-color', track.accent || 'rgba(125, 211, 252, 0.25)');

  // YouTube search shortcut
  const ytBtn = document.getElementById('youtubeLinkBtn');
  if (ytBtn) {
    ytBtn.href = track.ytId
      ? `https://www.youtube.com/watch?v=${encodeURIComponent(track.ytId)}`
      : `https://www.youtube.com/results?search_query=${encodeURIComponent(track.title + ' ' + track.artist)}`;
  }

  syncLyricsUI(track);
  updateFavButtonUI();

  if (track.ytId && ytReady && ytPlayer) {
    activeType = 'yt';
    if (autoPlay) {
      ytPlayer.loadVideoById(track.ytId);
      playing = true;
      pushRecent(track.id);
    } else {
      ytPlayer.cueVideoById(track.ytId);
      playing = false;
    }
  } else if (track.url) {
    activeType = 'audio';
    aud.src = track.url;
    if (autoPlay) {
      playCurrentAudio();
    } else {
      playing = false;
    }
  } else {
    activeType = 'none';
    playing = false;
  }

  syncPlayUI();
  renderPlaylist();
}

async function playCurrentAudio() {
  initWebAudio();
  if (audioCtx && audioCtx.state === 'suspended') {
    try { await audioCtx.resume(); } catch (_) {}
  }
  try {
    await aud.play();
    playing = true;
    pushRecent(tracks[cur].id);
  } catch (err) {
    playing = false;
  }
  syncPlayUI();
  renderPlaylist();
}

function togglePlayPause() {
  if (!tracks.length || cur < 0) return;
  const track = tracks[cur];

  if (playing) {
    stopAllMedia();
    playing = false;
    syncPlayUI();
    renderPlaylist();
    return;
  }

  if (activeType === 'yt' && ytReady && ytPlayer) {
    ytPlayer.playVideo();
    playing = true;
    pushRecent(track.id);
    syncPlayUI();
    renderPlaylist();
  } else if (track.url) {
    activeType = 'audio';
    if (!aud.src || aud.src !== track.url) aud.src = track.url;
    playCurrentAudio();
  } else if (track.ytId) {
    window.open(`https://www.youtube.com/watch?v=${encodeURIComponent(track.ytId)}`, '_blank');
  }
}

function nextTrack() {
  if (!tracks.length) return;
  if (repeatMode === 'one') {
    seekRatio(0);
    if (activeType === 'yt' && ytReady) ytPlayer.playVideo();
    else if (activeType === 'audio') playCurrentAudio();
    return;
  }
  if (repeatMode === 'none' && !isShuffle && cur >= tracks.length - 1) {
    stopAllMedia();
    playing = false;
    syncPlayUI();
    renderPlaylist();
    return;
  }
  if (isShuffle && tracks.length > 1) {
    let nextIdx = cur;
    while (nextIdx === cur) {
      nextIdx = Math.floor(Math.random() * tracks.length);
    }
    loadTrack(nextIdx, true);
  } else {
    loadTrack(cur + 1, true);
  }
}

function prevTrack() {
  if (!tracks.length) return;
  if (activeType === 'audio' && aud.currentTime > 3) {
    aud.currentTime = 0;
    return;
  }
  if (repeatMode === 'none' && !isShuffle && cur === 0) return;
  loadTrack(cur - 1, true);
}

function shufflePlaylist() {
  if (tracks.length < 2) return;
  const activeId = tracks[cur]?.id;
  for (let i = tracks.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tracks[i], tracks[j]] = [tracks[j], tracks[i]];
  }
  cur = Math.max(0, tracks.findIndex((t) => t.id === activeId));
  renderPlaylist();
}

function seekRatio(ratio) {
  const clamped = Math.max(0, Math.min(1, ratio));
  if (activeType === 'audio' && aud.duration) {
    aud.currentTime = clamped * aud.duration;
  } else if (activeType === 'yt' && ytReady && ytPlayer && typeof ytPlayer.getDuration === 'function') {
    const dur = ytPlayer.getDuration();
    if (dur) ytPlayer.seekTo(clamped * dur, true);
  }
}

function updateProgressBar(currentSec, totalSec) {
  const fill = document.getElementById('progressFill');
  const thumb = document.getElementById('progressThumb');
  const curEl = document.getElementById('currentTime');
  const durEl = document.getElementById('totalDuration');

  const pct = totalSec > 0 ? Math.min(100, Math.max(0, (currentSec / totalSec) * 100)) : 0;
  if (fill) fill.style.width = `${pct}%`;
  if (thumb) thumb.style.left = `${pct}%`;
  if (curEl) curEl.textContent = formatTime(currentSec);
  if (durEl) durEl.textContent = formatTime(totalSec);
}

// =========================================================
// ONLINE SEARCH (iTunes + Deezer JSONP + Invidious)
// =========================================================

window.onDeezerData = function (res) {
  if (!res || !Array.isArray(res.data)) return;
  res.data.forEach((x) => {
    if (x.preview) {
      rawPool.push({
        title: x.title,
        artist: x.artist?.name || 'Deezer',
        name: `${x.artist?.name ? x.artist.name + ' - ' : ''}${x.title}`,
        url: x.preview,
        ytId: null,
        cover: x.album?.cover_medium || DEFAULT_TRACKS[0].cover,
        duration: 30
      });
    }
  });
  renderSearchResults();
};

function searchInvidious(q, idx, token) {
  if (token !== searchCounter) return;
  const hosts = [
    ['inv', 'nadeko', 'net'].join('.'),
    ['invidious', 'nerdvpn', 'de'].join('.'),
    ['yt', 'artemislena', 'eu'].join('.'),
    ['invidious', 'f5', 'si'].join('.')
  ];
  if (idx >= hosts.length) return;

  fetch(`https://${hosts[idx]}/api/v1/search?q=${encodeURIComponent(q)}&type=video`)
    .then((r) => (r.ok ? r.json() : []))
    .then((arr) => {
      if (token !== searchCounter) return;
      if (!Array.isArray(arr) || !arr.length) {
        return searchInvidious(q, idx + 1, token);
      }
      arr.slice(0, 12).forEach((v) => {
        if (v.videoId && v.title) {
          rawPool.push({
            title: v.title,
            artist: v.author || 'YouTube',
            name: `${v.author ? v.author + ' - ' : ''}${v.title}`,
            url: null,
            ytId: v.videoId,
            cover: DEFAULT_TRACKS[2].cover,
            duration: v.lengthSeconds || 0
          });
        }
      });
      renderSearchResults();
    })
    .catch(() => searchInvidious(q, idx + 1, token));
}

function searchItunes(q, token) {
  if (token !== searchCounter) return;
  fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&limit=10`)
    .then((r) => (r.ok ? r.json() : { results: [] }))
    .then((data) => {
      if (token !== searchCounter || !Array.isArray(data.results)) return;
      data.results.forEach((item) => {
        if (item.previewUrl) {
          rawPool.push({
            title: item.trackName,
            artist: item.artistName,
            name: `${item.artistName} - ${item.trackName}`,
            url: item.previewUrl,
            ytId: null,
            cover: (item.artworkUrl100 || '').replace('100x100', '600x600') || DEFAULT_TRACKS[0].cover,
            duration: 30
          });
        }
      });
      renderSearchResults();
    })
    .catch(() => {});
}

function renderSearchResults() {
  const panel = document.getElementById('onlineResultsPanel');
  const grid = document.getElementById('onlineResultsGrid');
  const inp = document.getElementById('globalSearchInput');
  const q = (inp ? inp.value : '').trim().toLowerCase();

  if (!panel || !grid) return;
  if (!q || q.length < 2) {
    panel.classList.add('hidden');
    grid.innerHTML = '';
    sResults = [];
    return;
  }

  const seen = new Set();
  const filtered = rawPool.filter((item) => {
    const key = item.name.toLowerCase().trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return key.includes(q);
  });

  filtered.sort((a, b) => {
    const aStart = a.name.toLowerCase().startsWith(q) ? 1 : 0;
    const bStart = b.name.toLowerCase().startsWith(q) ? 1 : 0;
    return bStart - aStart;
  });

  sResults = filtered.slice(0, 8);
  if (!sResults.length) return;

  panel.classList.remove('hidden');
  grid.innerHTML = sResults
    .map(
      (item, idx) => `
      <div class="online-item">
        <img src="${escapeAttr(item.cover)}" alt="" />
        <div class="online-item-info">
          <strong>${item.ytId ? '🎬 ' : '🎵 '}${escapeHtml(item.name)}</strong>
          <span>${escapeHtml(item.artist)}</span>
        </div>
        <button type="button" data-preview="${idx}" title="Eshitib ko‘rish">▶</button>
        <button type="button" data-add="${idx}" title="Pleylistga qo‘shish">+</button>
      </div>
    `
    )
    .join('');

  grid.querySelectorAll('[data-preview]').forEach((btn) => {
    btn.addEventListener('click', () => previewSearchItem(Number(btn.dataset.preview)));
  });
  grid.querySelectorAll('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => addSearchItem(Number(btn.dataset.add)));
  });
}

function previewSearchItem(idx) {
  const item = sResults[idx];
  if (!item) return;
  stopAllMedia();

  if (item.ytId && ytReady && ytPlayer) {
    activeType = 'yt';
    ytPlayer.loadVideoById(item.ytId);
    playing = true;
  } else if (item.url) {
    activeType = 'audio';
    aud.src = item.url;
    playCurrentAudio();
  } else if (item.ytId) {
    window.open(`https://www.youtube.com/watch?v=${encodeURIComponent(item.ytId)}`, '_blank');
  }

  if (document.getElementById('trackTitle')) document.getElementById('trackTitle').textContent = item.title;
  if (document.getElementById('trackArtist')) document.getElementById('trackArtist').textContent = item.artist;
  syncPlayUI();
}

function addSearchItem(idx) {
  const item = sResults[idx];
  if (!item) return;
  addTrackItem({
    title: item.title,
    artist: item.artist,
    duration: item.duration || 30,
    url: item.url || null,
    ytId: item.ytId || null,
    cover: item.cover,
    autoPlay: true,
    persist: true
  });
}

function triggerOnlineSearch() {
  clearTimeout(sTimer);
  const inp = document.getElementById('globalSearchInput');
  const q = (inp ? inp.value : '').trim();
  searchQuery = q;
  renderPlaylist();

  if (q.length < 2) {
    sResults = [];
    rawPool = [];
    const panel = document.getElementById('onlineResultsPanel');
    if (panel) panel.classList.add('hidden');
    return;
  }

  const token = ++searchCounter;
  sTimer = setTimeout(() => {
    if (token !== searchCounter) return;
    rawPool = [];
    searchItunes(q, token);
    searchInvidious(q, 0, token);

    const old = document.getElementById('dzScript');
    if (old) old.remove();
    const sc = document.createElement('script');
    sc.id = 'dzScript';
    sc.src = `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=12&output=jsonp&callback=onDeezerData`;
    document.body.appendChild(sc);
  }, 400);
}

// =========================================================
// PLAYLIST RENDERING, FILTERS, SORTING & DRAG-AND-DROP
// =========================================================

function getFilteredTracks() {
  let list = [...tracks];

  if (currentFilter === 'favorites') {
    list = list.filter((t) => favorites.includes(t.id));
  } else if (currentFilter === 'recent') {
    list = recentlyPlayed.map((id) => tracks.find((t) => t.id === id)).filter(Boolean);
  } else if (currentFilter !== 'all') {
    const pl = customPlaylists.find((p) => p.id === currentFilter);
    if (pl) {
      list = pl.trackIds.map((id) => tracks.find((t) => t.id === id)).filter(Boolean);
    }
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    list = list.filter(
      (t) => t.title.toLowerCase().includes(q) || (t.artist || '').toLowerCase().includes(q)
    );
  }

  if (sortMode === 'title') {
    list.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sortMode === 'artist') {
    list.sort((a, b) => (a.artist || '').localeCompare(b.artist || ''));
  } else if (sortMode === 'duration') {
    list.sort((a, b) => (a.duration || 0) - (b.duration || 0));
  }

  return list;
}

function renderPlaylist() {
  updateLibraryCounts();
  const container = document.getElementById('playlistContainer');
  if (!container) return;

  const list = getFilteredTracks();
  const activeId = tracks[cur]?.id;

  if (!list.length) {
    container.innerHTML = `
      <div style="padding: 28px; text-align: center; color: var(--text-muted); font-size: 13px;">
        Bu bo‘limda hozircha qo‘shiq yo‘q. MP3 yuklang yoki yuqoridan qidiring.
      </div>`;
    return;
  }

  container.innerHTML = list
    .map((track, idx) => {
      const isCurrent = track.id === activeId;
      const isPlayingNow = isCurrent && playing;
      const isFav = favorites.includes(track.id);
      const badgeIcon = track.ytId ? ' 🎬' : track.url ? ' 🔊' : '';

      return `
        <div class="track-row ${isCurrent ? 'active' : ''}" draggable="true" data-id="${escapeAttr(track.id)}">
          <div class="track-num">
            ${isPlayingNow ? '<div class="eq-bars-mini"><span></span><span></span><span></span></div>' : idx + 1}
          </div>
          <div class="track-main-cell">
            <img src="${escapeAttr(track.cover || DEFAULT_TRACKS[0].cover)}" alt="" />
            <strong>${escapeHtml(track.title)}${badgeIcon}</strong>
          </div>
          <div class="track-artist-cell">${escapeHtml(track.artist || 'Noma’lum')}</div>
          <div class="track-dur-cell">${formatTime(track.duration || 0)}</div>
          <div class="track-actions-cell">
            <button type="button" class="row-icon-btn ${isFav ? 'fav-active' : ''}" data-act="fav" title="Sevimli">${isFav ? '♥' : '♡'}</button>
            <button type="button" class="row-icon-btn" data-act="pl" title="Pleylistga qo‘shish">+</button>
            <button type="button" class="row-icon-btn" data-act="del" title="O‘chirish">✕</button>
          </div>
        </div>
      `;
    })
    .join('');

  bindRowInteractions();
}

function bindRowInteractions() {
  document.querySelectorAll('.track-row').forEach((row) => {
    const id = row.dataset.id;

    row.addEventListener('click', (e) => {
      const actBtn = e.target.closest('[data-act]');
      if (actBtn) {
        e.stopPropagation();
        const act = actBtn.dataset.act;
        if (act === 'fav') toggleFavorite(id);
        if (act === 'pl') addTrackToCustomPlaylist(id);
        if (act === 'del') deleteTrackById(id);
        return;
      }

      const realIdx = tracks.findIndex((t) => t.id === id);
      if (realIdx !== -1) {
        if (realIdx === cur && playing) {
          stopAllMedia();
          playing = false;
          syncPlayUI();
          renderPlaylist();
        } else {
          loadTrack(realIdx, true);
        }
      }
    });

    row.addEventListener('dragstart', () => {
      draggedTrackId = id;
      row.classList.add('dragging');
    });

    row.addEventListener('dragend', () => {
      draggedTrackId = null;
      row.classList.remove('dragging');
    });

    row.addEventListener('dragover', (e) => e.preventDefault());

    row.addEventListener('drop', (e) => {
      e.preventDefault();
      if (!draggedTrackId || draggedTrackId === id) return;
      const fromIdx = tracks.findIndex((t) => t.id === draggedTrackId);
      const toIdx = tracks.findIndex((t) => t.id === id);
      if (fromIdx === -1 || toIdx === -1) return;

      const currentTrackId = tracks[cur]?.id;
      const [moved] = tracks.splice(fromIdx, 1);
      tracks.splice(toIdx, 0, moved);
      cur = Math.max(0, tracks.findIndex((t) => t.id === currentTrackId));
      renderPlaylist();
    });
  });
}

function deleteTrackById(id) {
  const idx = tracks.findIndex((t) => t.id === id);
  if (idx === -1) return;

  const item = tracks[idx];
  if (db && item.dbId != null) {
    try {
      db.transaction('songs', 'readwrite').objectStore('songs').delete(item.dbId);
    } catch (_) {}
  }

  const wasCurrent = idx === cur;
  tracks.splice(idx, 1);
  favorites = favorites.filter((f) => f !== id);
  recentlyPlayed = recentlyPlayed.filter((r) => r !== id);
  persistMeta();

  if (!tracks.length) {
    loadTrack(-1, false);
  } else if (wasCurrent) {
    loadTrack(Math.min(idx, tracks.length - 1), playing);
  } else {
    if (idx < cur) cur--;
    renderPlaylist();
  }
}

// =========================================================
// FAVORITES, RECENT, CUSTOM PLAYLISTS & LYRICS
// =========================================================

function toggleFavorite(id) {
  if (!id) return;
  if (favorites.includes(id)) favorites = favorites.filter((f) => f !== id);
  else favorites.push(id);
  persistMeta();
  updateFavButtonUI();
  renderPlaylist();
}

function updateFavButtonUI() {
  const btn = document.getElementById('favCurrentBtn');
  if (!btn) return;
  const activeId = tracks[cur]?.id;
  const isFav = activeId && favorites.includes(activeId);
  btn.textContent = isFav ? '♥ Sevimlilarda' : '♡ Sevimli';
  btn.classList.toggle('favorited', Boolean(isFav));
}

function pushRecent(id) {
  if (!id) return;
  recentlyPlayed = [id, ...recentlyPlayed.filter((x) => x !== id)].slice(0, 25);
  persistMeta();
  updateLibraryCounts();
}

function renderCustomPlaylists() {
  const wrap = document.getElementById('customPlaylistsContainer');
  if (!wrap) return;

  wrap.innerHTML = customPlaylists
    .map(
      (pl) => `
      <button type="button" class="nav-btn ${currentFilter === pl.id ? 'active' : ''}" data-filter="${escapeAttr(pl.id)}">
        <span class="nav-icon">❄</span>
        <span>${escapeHtml(pl.name)}</span>
        <span class="badge">${pl.trackIds.length}</span>
      </button>
    `
    )
    .join('');

  bindNavFilterButtons();
}

function addTrackToCustomPlaylist(trackId) {
  if (!customPlaylists.length) return;
  const target = customPlaylists[0];
  if (!target.trackIds.includes(trackId)) {
    target.trackIds.push(trackId);
    persistMeta();
    renderCustomPlaylists();
  }
}

function syncLyricsUI(track) {
  const display = document.getElementById('lyricsDisplay');
  const editor = document.getElementById('lyricsEditor');
  const saved = track ? (lyricsMap[track.id] ?? track.lyrics ?? '') : '';
  if (display) {
    display.textContent = saved || 'Ushbu qo‘shiq uchun matn kiritilmagan.\n"Tahrirlash" tugmasi bilan matn qo‘shing.';
  }
  if (editor) editor.value = saved;
}

function persistMeta() {
  localStorage.setItem('aetheris_favs_2027', JSON.stringify(favorites));
  localStorage.setItem('aetheris_recent_2027', JSON.stringify(recentlyPlayed));
  localStorage.setItem('aetheris_playlists_2027', JSON.stringify(customPlaylists));
  localStorage.setItem('aetheris_lyrics_2027', JSON.stringify(lyricsMap));
}

function updateLibraryCounts() {
  if (document.getElementById('countAll')) document.getElementById('countAll').textContent = tracks.length;
  if (document.getElementById('countFav')) document.getElementById('countFav').textContent = favorites.length;
  if (document.getElementById('countRecent')) document.getElementById('countRecent').textContent = recentlyPlayed.length;
}

// =========================================================
// REAL-TIME AUDIO VISUALIZER (BARS / WAVE / CIRCLE / SPECTRUM)
// =========================================================

const vizCanvas = document.getElementById('visualizerCanvas');
const vizCtx = vizCanvas ? vizCanvas.getContext('2d') : null;

function renderVisualizerFrame() {
  requestAnimationFrame(renderVisualizerFrame);
  if (!vizCanvas || !vizCtx) return;

  const dpr = window.devicePixelRatio || 1;
  const w = (vizCanvas.width = Math.max(1, vizCanvas.clientWidth * dpr));
  const h = (vizCanvas.height = Math.max(1, vizCanvas.clientHeight * dpr));
  vizCtx.clearRect(0, 0, w, h);

  const canReadRealAudio = playing && activeType === 'audio' && analyser && dataArray && !webAudioBlockedByCors;
  if (canReadRealAudio) {
    if (vizMode === 'wave') analyser.getByteTimeDomainData(dataArray);
    else analyser.getByteFrequencyData(dataArray);
  }

  const grad = vizCtx.createLinearGradient(0, h, w, 0);
  grad.addColorStop(0, '#7dd3fc');
  grad.addColorStop(0.55, '#e0f2fe');
  grad.addColorStop(1, '#a78bfa');

  const now = Date.now() * 0.004;

  if (vizMode === 'bars') {
    const count = 48;
    const step = w / count;
    const barW = step * 0.62;
    for (let i = 0; i < count; i++) {
      let norm = 0.05;
      if (canReadRealAudio) {
        norm = (dataArray[i] || 0) / 255;
      } else if (playing) {
        norm = 0.25 + 0.45 * Math.abs(Math.sin(now + i * 0.25));
      }
      const barH = Math.max(3 * dpr, norm * h * 0.9);
      vizCtx.fillStyle = grad;
      vizCtx.beginPath();
      vizCtx.roundRect(i * step + (step - barW) / 2, h - barH, barW, barH, 3 * dpr);
      vizCtx.fill();
    }
  } else if (vizMode === 'wave') {
    vizCtx.lineWidth = 2.2 * dpr;
    vizCtx.strokeStyle = grad;
    vizCtx.beginPath();
    const samples = 80;
    for (let i = 0; i <= samples; i++) {
      const x = (i / samples) * w;
      let y = h / 2;
      if (canReadRealAudio) {
        const idx = Math.min(dataArray.length - 1, Math.floor((i / samples) * dataArray.length));
        y = ((dataArray[idx] || 128) / 128) * (h / 2);
      } else if (playing) {
        y = h / 2 + Math.sin(now * 1.6 + i * 0.22) * (h * 0.24) * Math.sin(i * 0.08);
      }
      if (i === 0) vizCtx.moveTo(x, y);
      else vizCtx.lineTo(x, y);
    }
    vizCtx.stroke();
  } else if (vizMode === 'circle') {
    const cx = w / 2;
    const cy = h / 2;
    const baseR = Math.min(cx, cy) * 0.42;
    const spokes = 60;
    vizCtx.lineWidth = 2.2 * dpr;
    vizCtx.strokeStyle = grad;

    for (let i = 0; i < spokes; i++) {
      let norm = 0.06;
      if (canReadRealAudio) norm = (dataArray[i] || 0) / 255;
      else if (playing) norm = 0.2 + 0.45 * Math.abs(Math.cos(now + i * 0.3));

      const angle = (i / spokes) * Math.PI * 2;
      const len = norm * baseR * 0.95;
      vizCtx.beginPath();
      vizCtx.moveTo(cx + Math.cos(angle) * baseR, cy + Math.sin(angle) * baseR);
      vizCtx.lineTo(cx + Math.cos(angle) * (baseR + len), cy + Math.sin(angle) * (baseR + len));
      vizCtx.stroke();
    }
  } else if (vizMode === 'spectrum') {
    const pts = 64;
    vizCtx.beginPath();
    vizCtx.moveTo(0, h);
    for (let i = 0; i <= pts; i++) {
      let norm = 0.04;
      if (canReadRealAudio) norm = (dataArray[i] || 0) / 255;
      else if (playing) norm = 0.2 + 0.4 * Math.abs(Math.sin(now * 0.9 + i * 0.18));

      const x = (i / pts) * w;
      const y = h - norm * h * 0.86;
      vizCtx.lineTo(x, y);
    }
    vizCtx.lineTo(w, h);
    vizCtx.closePath();
    vizCtx.fillStyle = 'rgba(125, 211, 252, 0.22)';
    vizCtx.fill();
    vizCtx.strokeStyle = '#7dd3fc';
    vizCtx.lineWidth = 2 * dpr;
    vizCtx.stroke();
  }
}

// =========================================================
// NATURAL SNOWFALL CANVAS
// =========================================================

const snowCanvas = document.getElementById('snowCanvas');
const snowCtx = snowCanvas ? snowCanvas.getContext('2d') : null;
let flakes = [];

function resetSnow() {
  if (!snowCanvas) return;
  snowCanvas.width = window.innerWidth;
  snowCanvas.height = window.innerHeight;
  flakes = Array.from({ length: 80 }, () => ({
    x: Math.random() * snowCanvas.width,
    y: Math.random() * snowCanvas.height,
    r: Math.random() * 2.1 + 0.6,
    vy: Math.random() * 0.6 + 0.25,
    vx: Math.random() * 0.35 - 0.175,
    a: Math.random() * 0.5 + 0.15
  }));
}

function renderSnowFrame() {
  requestAnimationFrame(renderSnowFrame);
  if (!snowCanvas || !snowCtx) return;
  snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
  if (!snowOn) return;

  for (const f of flakes) {
    f.y += f.vy;
    f.x += f.vx + Math.sin(f.y * 0.01) * 0.15;
    if (f.y > snowCanvas.height) {
      f.y = -4;
      f.x = Math.random() * snowCanvas.width;
    }
    if (f.x > snowCanvas.width) f.x = 0;
    if (f.x < 0) f.x = snowCanvas.width;

    snowCtx.beginPath();
    snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    snowCtx.fillStyle = `rgba(226, 241, 255, ${f.a})`;
    snowCtx.fill();
  }
}

function toggleSnow() {
  snowOn = !snowOn;
  const btn = document.getElementById('snowToggleBtn');
  const status = document.getElementById('snowStatus');
  if (btn) btn.classList.toggle('active', snowOn);
  if (status) status.textContent = snowOn ? 'Yoniq' : 'O‘chiq';
}

// =========================================================
// EVENT BINDINGS & KEYBOARD SHORTCUTS
// =========================================================

function bindNavFilterButtons() {
  document.querySelectorAll('.nav-btn[data-filter]').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      const titleEl = document.getElementById('playlistViewTitle');
      const labelSpan = btn.querySelectorAll('span')[1];
      if (titleEl && labelSpan) titleEl.textContent = labelSpan.textContent;
      renderPlaylist();
    };
  });
}

function bindEvents() {
  document.getElementById('playPauseBtn')?.addEventListener('click', togglePlayPause);
  document.getElementById('nextBtn')?.addEventListener('click', nextTrack);
  document.getElementById('prevBtn')?.addEventListener('click', prevTrack);

  document.getElementById('shuffleBtn')?.addEventListener('click', function () {
    isShuffle = !isShuffle;
    this.classList.toggle('active', isShuffle);
  });

  document.getElementById('repeatBtn')?.addEventListener('click', function () {
    const order = ['all', 'one', 'none'];
    repeatMode = order[(order.indexOf(repeatMode) + 1) % order.length];
    this.textContent = repeatMode === 'one' ? '🔂' : '🔁';
    this.classList.toggle('active', repeatMode !== 'none');
  });

  document.getElementById('progressWrap')?.addEventListener('click', (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    seekRatio((e.clientX - rect.left) / rect.width);
  });

  const volSlider = document.getElementById('volumeSlider');
  volSlider?.addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    aud.volume = v;
    if (ytReady && ytPlayer && typeof ytPlayer.setVolume === 'function') {
      try { ytPlayer.setVolume(Math.round(v * 100)); } catch (_) {}
    }
    if (document.getElementById('volPercent')) {
      document.getElementById('volPercent').textContent = `${Math.round(v * 100)}%`;
    }
    if (document.getElementById('muteBtn')) {
      document.getElementById('muteBtn').textContent = v === 0 ? '🔇' : v < 0.5 ? '🔉' : '🔊';
    }
  });

  document.getElementById('muteBtn')?.addEventListener('click', function () {
    aud.muted = !aud.muted;
    this.textContent = aud.muted ? '🔇' : '🔊';
  });

  // MP3 Upload
  document.getElementById('mp3Input')?.addEventListener('change', function (e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.forEach((file, idx) => {
      addTrackItem({
        title: file.name.replace(/\.[^/.]+$/, ''),
        artist: 'Mahalliy MP3 fayl',
        url: URL.createObjectURL(file),
        file,
        cover: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=600&q=80',
        accent: 'rgba(167, 139, 250, 0.28)',
        autoPlay: idx === 0,
        persist: true
      });
    });
    this.value = '';
  });

  // Search & Sort
  document.getElementById('globalSearchInput')?.addEventListener('input', triggerOnlineSearch);
  document.getElementById('onlineSearchBtn')?.addEventListener('click', triggerOnlineSearch);
  document.getElementById('closeOnlineResults')?.addEventListener('click', () => {
    document.getElementById('onlineResultsPanel')?.classList.add('hidden');
  });
  document.getElementById('sortSelect')?.addEventListener('change', function () {
    sortMode = this.value;
    renderPlaylist();
  });

  // Custom Playlist & Favorite Current
  document.getElementById('newPlaylistBtn')?.addEventListener('click', () => {
    const name = prompt('Yangi pleylist nomini kiriting:');
    if (!name || !name.trim()) return;
    customPlaylists.push({ id: 'pl-' + Date.now(), name: name.trim(), trackIds: [] });
    persistMeta();
    renderCustomPlaylists();
  });

  document.getElementById('favCurrentBtn')?.addEventListener('click', () => {
    if (tracks[cur]) toggleFavorite(tracks[cur].id);
  });

  // URL / YouTube Modal
  const modal = document.getElementById('urlModal');
  document.getElementById('openUrlModalBtn')?.addEventListener('click', () => modal?.classList.remove('hidden'));
  document.getElementById('cancelUrlModal')?.addEventListener('click', () => modal?.classList.add('hidden'));
  document.getElementById('saveUrlTrack')?.addEventListener('click', () => {
    const title = (document.getElementById('customTrackTitle')?.value || '').trim();
    const artist = (document.getElementById('customTrackArtist')?.value || '').trim() || 'Noma’lum ijrochi';
    const rawUrl = (document.getElementById('customTrackUrl')?.value || '').trim();
    if (!title) return;

    const ytMatch = rawUrl.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (!rawUrl) {
      window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(title + ' ' + artist)}`, '_blank');
      modal?.classList.add('hidden');
      return;
    }

    addTrackItem({
      title,
      artist,
      url: ytMatch ? null : rawUrl,
      ytId: ytMatch ? ytMatch[1] : null,
      autoPlay: !ytMatch,
      persist: true
    });
    modal?.classList.add('hidden');
  });

  // Visualizer Mode Switcher
  document.querySelectorAll('.viz-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.viz-mode-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      vizMode = btn.dataset.mode;
    });
  });

  // Right Drawer (EQ & Lyrics)
  const drawer = document.getElementById('rightDrawer');
  document.getElementById('eqToggleBtn')?.addEventListener('click', () => drawer?.classList.toggle('hidden'));
  document.getElementById('lyricsToggleBtn')?.addEventListener('click', () => drawer?.classList.toggle('hidden'));
  document.getElementById('closeDrawerBtn')?.addEventListener('click', () => drawer?.classList.add('hidden'));

  ['eqBass', 'eqMid', 'eqTreble'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', applyEQFromInputs);
  });

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const p = btn.dataset.preset;
      const map = {
        flat: [0, 0, 0],
        bass: [8, -1, 2],
        winter: [3, 1, 7],
        vocal: [-2, 6, 3]
      };
      const [b, m, t] = map[p] || [0, 0, 0];
      if (document.getElementById('eqBass')) document.getElementById('eqBass').value = b;
      if (document.getElementById('eqMid')) document.getElementById('eqMid').value = m;
      if (document.getElementById('eqTreble')) document.getElementById('eqTreble').value = t;
      applyEQFromInputs();
    });
  });

  // Lyrics Edit/Save
  const editBtn = document.getElementById('editLyricsBtn');
  editBtn?.addEventListener('click', () => {
    const display = document.getElementById('lyricsDisplay');
    const editor = document.getElementById('lyricsEditor');
    if (!display || !editor || !tracks[cur]) return;

    const editing = !editor.classList.contains('hidden');
    if (editing) {
      lyricsMap[tracks[cur].id] = editor.value;
      persistMeta();
      syncLyricsUI(tracks[cur]);
      editor.classList.add('hidden');
      display.classList.remove('hidden');
      editBtn.textContent = 'Tahrirlash';
    } else {
      editor.value = lyricsMap[tracks[cur].id] ?? tracks[cur].lyrics ?? '';
      display.classList.add('hidden');
      editor.classList.remove('hidden');
      editBtn.textContent = 'Saqlash';
    }
  });

  // Sleep Timer
  const timerBtn = document.getElementById('sleepTimerBtn');
  const timerMenu = document.getElementById('timerMenu');
  timerBtn?.addEventListener('click', () => timerMenu?.classList.toggle('open'));

  timerMenu?.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mins = Number(btn.dataset.minutes || 0);
      clearInterval(sleepTimerId);
      timerMenu.classList.remove('open');
      const label = document.getElementById('timerLabel');

      if (!mins) {
        if (label) label.textContent = 'Taymer';
        timerBtn?.classList.remove('active');
        return;
      }

      sleepSecondsLeft = mins * 60;
      timerBtn?.classList.add('active');
      sleepTimerId = setInterval(() => {
        sleepSecondsLeft--;
        if (label) label.textContent = formatTime(sleepSecondsLeft);
        if (sleepSecondsLeft <= 0) {
          clearInterval(sleepTimerId);
          stopAllMedia();
          playing = false;
          syncPlayUI();
          if (label) label.textContent = 'Taymer';
          timerBtn?.classList.remove('active');
        }
      }, 1000);
    });
  });

  // Snow, Mini Player & Fullscreen
  document.getElementById('snowToggleBtn')?.addEventListener('click', toggleSnow);
  document.getElementById('miniPlayerBtn')?.addEventListener('click', () => {
    document.body.classList.toggle('mini-mode');
  });
  document.getElementById('fullscreenBtn')?.addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });

  // Audio Element Events
  aud.addEventListener('loadedmetadata', () => {
    if (tracks[cur] && aud.duration && !isNaN(aud.duration)) {
      tracks[cur].duration = Math.floor(aud.duration);
      updateProgressBar(aud.currentTime, aud.duration);
      renderPlaylist();
    }
  });
  aud.addEventListener('ended', nextTrack);

  setInterval(() => {
    if (activeType === 'audio' && aud.duration) {
      updateProgressBar(aud.currentTime, aud.duration);
    } else if (activeType === 'yt' && ytReady && ytPlayer && typeof ytPlayer.getCurrentTime === 'function') {
      const dur = ytPlayer.getDuration?.() || 0;
      const nowSec = ytPlayer.getCurrentTime?.() || 0;
      if (dur > 0) updateProgressBar(nowSec, dur);
    }
  }, 400);

  // Keyboard Shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.code === 'Space') {
      e.preventDefault();
      togglePlayPause();
    } else if (e.code === 'ArrowRight') {
      nextTrack();
    } else if (e.code === 'ArrowLeft') {
      prevTrack();
    } else if (e.code === 'ArrowUp' && volSlider) {
      e.preventDefault();
      volSlider.value = String(Math.min(1, parseFloat(volSlider.value) + 0.05));
      volSlider.dispatchEvent(new Event('input'));
    } else if (e.code === 'ArrowDown' && volSlider) {
      e.preventDefault();
      volSlider.value = String(Math.max(0, parseFloat(volSlider.value) - 0.05));
      volSlider.dispatchEvent(new Event('input'));
    } else if (e.key && e.key.toLowerCase() === 'm') {
      document.getElementById('muteBtn')?.click();
    }
  });

  window.addEventListener('resize', resetSnow);
}

// =========================================================
// HELPERS & STARTUP
// =========================================================

function formatTime(sec) {
  if (!sec || isNaN(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function escapeAttr(str) {
  return escapeHtml(str);
}

bindEvents();
bindNavFilterButtons();
renderCustomPlaylists();
resetSnow();
renderSnowFrame();
renderVisualizerFrame();
initDatabase();
