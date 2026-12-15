// =========================================================
// AETHERIS AUDIO — PREMIUM WINTER EDITION ENGINE
// =========================================================

const DEFAULT_TRACKS = [
  {
    id: 'trk-1',
    title: 'Winter Midnight Symphony',
    artist: 'Aetheris Ensemble',
    duration: 184,
    src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    cover: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    accent: 'rgba(56, 189, 248, 0.28)',
    lyrics: "Qor yog‘ar ohista, tun sokin va jim,\nYulduzlar ostida porlar keng osmon.\nSovuq shamol kuylar qishki ohangin,\nQalbda iliq xotira yashaydi hamon."
  },
  {
    id: 'trk-2',
    title: 'Crystal Pine Forest',
    artist: 'Nordic Nocturne',
    duration: 212,
    src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    cover: 'https://images.unsplash.com/photo-1483664852095-d6cc6870702d?auto=format&fit=crop&w=600&q=80',
    accent: 'rgba(129, 140, 248, 0.28)',
    lyrics: "Archa shoxlarida kumush qor izi,\nUzoqda miltirar chiroqlar nuri.\nHar bir nota ichra qishning nafasi,\nSokin kechalarning eng go‘zal siri."
  },
  {
    id: 'trk-3',
    title: 'Aurora Over Frozen Lake',
    artist: 'Vespera Strings',
    duration: 196,
    src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    cover: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=600&q=80',
    accent: 'rgba(45, 212, 191, 0.26)',
    lyrics: "Muzlagan ko‘l uzra shimol yog‘dusi,\nMoviy va binafsha ranglar jilvasi.\nYangi yil oqshomi kirib kelmoqda,\nYurakda yangraydi orzu navosi."
  },
  {
    id: 'trk-4',
    title: 'Golden Hearth & Snowfall',
    artist: 'Clara Lindqvist',
    duration: 225,
    src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
    cover: 'https://images.unsplash.com/photo-1512389142860-9c449e58a543?auto=format&fit=crop&w=600&q=80',
    accent: 'rgba(245, 201, 123, 0.26)',
    lyrics: "Deraza ortida oppoq qor bo‘roni,\nIchkarida esa iliq sham yorug‘i.\nHar lahza bayramning shukuhin berar,\nQishning eng musaffo, sokin qo‘shig‘i."
  }
];

// Application State
let tracks = JSON.parse(localStorage.getItem('aetheris_tracks')) || [...DEFAULT_TRACKS];
let favorites = JSON.parse(localStorage.getItem('aetheris_favorites')) || ['trk-1'];
let recentlyPlayed = JSON.parse(localStorage.getItem('aetheris_recent')) || [];
let customPlaylists = JSON.parse(localStorage.getItem('aetheris_playlists')) || [
  { id: 'pl-winter', name: 'Yangi Yil Kechasi', trackIds: ['trk-1', 'trk-3', 'trk-4'] }
];

let currentIndex = 0;
let currentFilter = 'all'; // 'all' | 'favorites' | 'recent' | playlistId
let searchQuery = '';
let sortMode = 'custom';
let isShuffle = false;
let repeatMode = 'all'; // 'all' | 'one' | 'none'
let vizMode = 'bars'; // 'bars' | 'wave' | 'circle' | 'spectrum'
let snowEnabled = true;
let sleepTimerId = null;
let sleepSecondsLeft = 0;
let draggedTrackId = null;

// DOM Elements
const audio = document.getElementById('audioElement');
const playPauseBtn = document.getElementById('playPauseBtn');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const shuffleBtn = document.getElementById('shuffleBtn');
const repeatBtn = document.getElementById('repeatBtn');
const progressWrap = document.getElementById('progressWrap');
const progressFill = document.getElementById('progressFill');
const progressThumb = document.getElementById('progressThumb');
const currentTimeEl = document.getElementById('currentTime');
const totalDurationEl = document.getElementById('totalDuration');
const volumeSlider = document.getElementById('volumeSlider');
const volPercent = document.getElementById('volPercent');
const muteBtn = document.getElementById('muteBtn');
const playlistContainer = document.getElementById('playlistContainer');

// Web Audio API Setup
let audioCtx = null;
let analyser = null;
let dataArray = null;
let bassFilter = null;
let midFilter = null;
let trebleFilter = null;
let isAudioNodeConnected = false;

function initWebAudio() {
  if (isAudioNodeConnected) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
    const source = audioCtx.createMediaElementSource(audio);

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

    isAudioNodeConnected = true;
  } catch (err) {
    console.warn('Web Audio API fallback mode:', err);
  }
}

// =========================================================
// PLAYBACK & TRACK LOADING
// =========================================================

function loadTrack(index, autoPlay = false) {
  if (!tracks.length) return;
  currentIndex = (index + tracks.length) % tracks.length;
  const track = tracks[currentIndex];

  audio.src = track.src;
  document.getElementById('trackTitle').textContent = track.title;
  document.getElementById('trackArtist').textContent = track.artist;
  document.getElementById('dockTitle').textContent = track.title;
  document.getElementById('dockArtist').textContent = track.artist;

  const coverUrl = track.cover || DEFAULT_TRACKS[0].cover;
  document.getElementById('albumArt').src = coverUrl;
  document.getElementById('dockArt').src = coverUrl;

  // Dynamic Background Ambient Glow
  document.documentElement.style.setProperty(
    '--ambient-color',
    track.accent || 'rgba(125, 211, 252, 0.24)'
  );

  // Update YouTube Search Link
  const ytQuery = encodeURIComponent(`${track.title} ${track.artist}`);
  document.getElementById('youtubeLinkBtn').href = `https://www.youtube.com/results?search_query=${ytQuery}`;

  // Update Lyrics
  const lyricsText = track.lyrics || 'Ushbu qo‘shiq uchun matn kiritilmagan.\n"Tahrirlash" tugmasi orqali matn qo‘shishingiz mumkin.';
  document.getElementById('lyricsDisplay').textContent = lyricsText;
  document.getElementById('lyricsEditor').value = track.lyrics || '';

  updateFavoriteButtonUI();
  renderPlaylist();

  if (autoPlay) {
    playTrack();
  }
}

async function playTrack() {
  initWebAudio();
  if (audioCtx && audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  try {
    await audio.play();
    playPauseBtn.textContent = '⏸';
    document.getElementById('playbackStatusText').textContent = 'IJRO ETILMOQDA';
    document.getElementById('liveDot').classList.add('active');
    document.getElementById('albumArtWrap').classList.add('playing');
    recordRecentlyPlayed(tracks[currentIndex].id);
    renderPlaylist();
  } catch (e) {
    console.warn('Ijro etishda xatolik:', e);
  }
}

function pauseTrack() {
  audio.pause();
  playPauseBtn.textContent = '▶';
  document.getElementById('playbackStatusText').textContent = 'PAUZA';
  document.getElementById('liveDot').classList.remove('active');
  document.getElementById('albumArtWrap').classList.remove('playing');
  renderPlaylist();
}

function togglePlayPause() {
  if (audio.paused) playTrack();
  else pauseTrack();
}

function nextTrack() {
  if (isShuffle && tracks.length > 1) {
    let rand;
    do {
      rand = Math.floor(Math.random() * tracks.length);
    } while (rand === currentIndex);
    loadTrack(rand, true);
  } else {
    loadTrack(currentIndex + 1, true);
  }
}

function prevTrack() {
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
  } else {
    loadTrack(currentIndex - 1, true);
  }
}

// Audio Events
audio.addEventListener('timeupdate', () => {
  if (!audio.duration) return;
  const pct = (audio.currentTime / audio.duration) * 100;
  progressFill.style.width = `${pct}%`;
  progressThumb.style.left = `${pct}%`;
  currentTimeEl.textContent = formatTime(audio.currentTime);
  totalDurationEl.textContent = formatTime(audio.duration);
});

audio.addEventListener('loadedmetadata', () => {
  if (tracks[currentIndex] && audio.duration && !isNaN(audio.duration)) {
    tracks[currentIndex].duration = Math.floor(audio.duration);
    totalDurationEl.textContent = formatTime(audio.duration);
    renderPlaylist();
  }
});

audio.addEventListener('ended', () => {
  if (repeatMode === 'one') {
    audio.currentTime = 0;
    playTrack();
  } else if (repeatMode === 'all' || currentIndex < tracks.length - 1) {
    nextTrack();
  } else {
    pauseTrack();
  }
});

progressWrap.addEventListener('click', (e) => {
  if (!audio.duration) return;
  const rect = progressWrap.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  audio.currentTime = ratio * audio.duration;
});

// Volume Control
volumeSlider.addEventListener('input', (e) => {
  audio.volume = parseFloat(e.target.value);
  volPercent.textContent = `${Math.round(audio.volume * 100)}%`;
  muteBtn.textContent = audio.volume === 0 ? '🔇' : audio.volume < 0.5 ? '🔉' : '🔊';
});

muteBtn.addEventListener('click', () => {
  audio.muted = !audio.muted;
  muteBtn.textContent = audio.muted ? '🔇' : '🔊';
});

// Transport Buttons
playPauseBtn.addEventListener('click', togglePlayPause);
nextBtn.addEventListener('click', nextTrack);
prevBtn.addEventListener('click', prevTrack);

shuffleBtn.addEventListener('click', () => {
  isShuffle = !isShuffle;
  shuffleBtn.classList.toggle('active', isShuffle);
});

repeatBtn.addEventListener('click', () => {
  const modes = ['all', 'one', 'none'];
  repeatMode = modes[(modes.indexOf(repeatMode) + 1) % modes.length];
  repeatBtn.textContent = repeatMode === 'one' ? '🔂' : '🔁';
  repeatBtn.classList.toggle('active', repeatMode !== 'none');
});

// =========================================================
// PLAYLIST RENDERING, FILTERING, SORTING & DRAG-AND-DROP
// =========================================================

function getFilteredTracks() {
  let list = [...tracks];

  if (currentFilter === 'favorites') {
    list = list.filter(t => favorites.includes(t.id));
  } else if (currentFilter === 'recent') {
    list = recentlyPlayed
      .map(id => tracks.find(t => t.id === id))
      .filter(Boolean);
  } else if (currentFilter !== 'all') {
    const pl = customPlaylists.find(p => p.id === currentFilter);
    if (pl) {
      list = pl.trackIds.map(id => tracks.find(t => t.id === id)).filter(Boolean);
    }
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    list = list.filter(
      t => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );
  }

  if (sortMode === 'title') {
    list.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sortMode === 'artist') {
    list.sort((a, b) => a.artist.localeCompare(b.artist));
  } else if (sortMode === 'duration') {
    list.sort((a, b) => (a.duration || 0) - (b.duration || 0));
  }

  return list;
}

function renderPlaylist() {
  updateCounts();
  const visibleTracks = getFilteredTracks();
  const activeTrackId = tracks[currentIndex]?.id;

  if (!visibleTracks.length) {
    playlistContainer.innerHTML = `
      <div style="padding: 32px; text-align: center; color: var(--text-muted); font-size: 13.5px;">
        Hozircha bu bo‘limda qo‘shiqlar yo‘q. Yuqoridan qidiring yoki MP3 fayl yuklang.
      </div>`;
    return;
  }

  playlistContainer.innerHTML = visibleTracks
    .map((track, idx) => {
      const isCurrent = track.id === activeTrackId;
      const isPlaying = isCurrent && !audio.paused;
      const isFav = favorites.includes(track.id);

      return `
        <div class="track-row ${isCurrent ? 'active' : ''}" draggable="true" data-id="${track.id}">
          <div class="track-num">
            ${
              isPlaying
                ? `<div class="eq-bars-mini"><span></span><span></span><span></span></div>`
                : idx + 1
            }
          </div>
          <div class="track-main-cell">
            <img src="${track.cover || DEFAULT_TRACKS[0].cover}" alt="" />
            <strong>${escapeHtml(track.title)}</strong>
          </div>
          <div class="track-artist-cell">${escapeHtml(track.artist)}</div>
          <div class="track-dur-cell">${formatTime(track.duration || 0)}</div>
          <div class="track-actions-cell">
            <button class="row-icon-btn ${isFav ? 'fav-active' : ''}" data-action="fav" title="Sevimli">
              ${isFav ? '♥' : '♡'}
            </button>
            <button class="row-icon-btn" data-action="add-pl" title="Pleylistga qo‘shish">+</button>
            <button class="row-icon-btn" data-action="delete" title="O‘chirish">✕</button>
          </div>
        </div>
      `;
    })
    .join('');

  attachPlaylistRowEvents();
}

function attachPlaylistRowEvents() {
  document.querySelectorAll('.track-row').forEach(row => {
    const id = row.dataset.id;

    row.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        e.stopPropagation();
        const action = actionBtn.dataset.action;
        if (action === 'fav') toggleFavorite(id);
        if (action === 'delete') deleteTrack(id);
        if (action === 'add-pl') addTrackToCustomPlaylist(id);
        return;
      }

      const realIdx = tracks.findIndex(t => t.id === id);
      if (realIdx !== -1) {
        if (realIdx === currentIndex && !audio.paused) pauseTrack();
        else loadTrack(realIdx, true);
      }
    });

    // Drag & Drop Reordering
    row.addEventListener('dragstart', () => {
      draggedTrackId = id;
      row.classList.add('dragging');
    });

    row.addEventListener('dragend', () => {
      row.classList.remove('dragging');
      draggedTrackId = null;
    });

    row.addEventListener('dragover', (e) => e.preventDefault());

    row.addEventListener('drop', (e) => {
      e.preventDefault();
      if (!draggedTrackId || draggedTrackId === id) return;
      const fromIdx = tracks.findIndex(t => t.id === draggedTrackId);
      const toIdx = tracks.findIndex(t => t.id === id);
      if (fromIdx === -1 || toIdx === -1) return;

      const currentId = tracks[currentIndex]?.id;
      const [moved] = tracks.splice(fromIdx, 1);
      tracks.splice(toIdx, 0, moved);
      currentIndex = Math.max(0, tracks.findIndex(t => t.id === currentId));

      saveState();
      renderPlaylist();
    });
  });
}

// =========================================================
// FAVORITES, RECENTLY PLAYED, CUSTOM PLAYLISTS & MP3 UPLOAD
// =========================================================

function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter(f => f !== id);
  } else {
    favorites.push(id);
  }
  saveState();
  updateFavoriteButtonUI();
  renderPlaylist();
}

function updateFavoriteButtonUI() {
  const currentId = tracks[currentIndex]?.id;
  const btn = document.getElementById('favCurrentBtn');
  const isFav = favorites.includes(currentId);
  btn.textContent = isFav ? '♥ Sevimlilarda' : '♡ Sevimli';
  btn.classList.toggle('favorited', isFav);
}

document.getElementById('favCurrentBtn').addEventListener('click', () => {
  if (tracks[currentIndex]) toggleFavorite(tracks[currentIndex].id);
});

function recordRecentlyPlayed(id) {
  recentlyPlayed = [id, ...recentlyPlayed.filter(item => item !== id)].slice(0, 20);
  saveState();
  updateCounts();
}

function deleteTrack(id) {
  if (tracks.length <= 1) {
    alert('Pleylistda kamida bitta qo‘shiq qolishi kerak.');
    return;
  }
  const wasCurrent = tracks[currentIndex]?.id === id;
  tracks = tracks.filter(t => t.id !== id);
  favorites = favorites.filter(f => f !== id);
  recentlyPlayed = recentlyPlayed.filter(r => r !== id);
  saveState();

  if (wasCurrent) {
    loadTrack(0, false);
  } else {
    renderPlaylist();
  }
}

function renderCustomPlaylists() {
  const container = document.getElementById('customPlaylistsContainer');
  container.innerHTML = customPlaylists
    .map(
      pl => `
      <button class="nav-btn ${currentFilter === pl.id ? 'active' : ''}" data-filter="${pl.id}">
        <span class="nav-icon">❄</span>
        <span>${escapeHtml(pl.name)}</span>
        <span class="badge">${pl.trackIds.length}</span>
      </button>
    `
    )
    .join('');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      document.getElementById('playlistViewTitle').textContent = btn.children[1].textContent;
      renderPlaylist();
    });
  });
}

document.getElementById('newPlaylistBtn').addEventListener('click', () => {
  const name = prompt('Yangi pleylist nomini kiriting:');
  if (!name || !name.trim()) return;
  customPlaylists.push({
    id: 'pl-' + Date.now(),
    name: name.trim(),
    trackIds: []
  });
  saveState();
  renderCustomPlaylists();
});

function addTrackToCustomPlaylist(trackId) {
  if (!customPlaylists.length) {
    alert('Avval chap tarafdagi "+" tugmasi orqali pleylist yarating.');
    return;
  }
  const target = customPlaylists[0];
  if (!target.trackIds.includes(trackId)) {
    target.trackIds.push(trackId);
    saveState();
    renderCustomPlaylists();
    alert(`"${target.name}" pleylistiga qo‘shildi!`);
  }
}

// Local MP3 Upload
document.getElementById('mp3Input').addEventListener('change', (e) => {
  const files = Array.from(e.target.files);
  if (!files.length) return;

  files.forEach((file, idx) => {
    const objectUrl = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^/.]+$/, '');
    tracks.unshift({
      id: 'local-' + Date.now() + '-' + idx,
      title: cleanName,
      artist: 'Mahalliy MP3 fayl',
      duration: 0,
      src: objectUrl,
      cover: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=600&q=80',
      accent: 'rgba(167, 139, 250, 0.28)',
      lyrics: ''
    });
  });

  loadTrack(0, true);
});

// =========================================================
// ONLINE SEARCH (iTunes Public API) & CUSTOM URL MODAL
// =========================================================

async function searchOnlineMusic() {
  const query = document.getElementById('globalSearchInput').value.trim();
  if (!query) return;

  const panel = document.getElementById('onlineResultsPanel');
  const grid = document.getElementById('onlineResultsGrid');
  panel.classList.remove('hidden');
  grid.innerHTML = `<div style="color: var(--text-secondary); font-size: 13px;">Qidirilmoqda...</div>`;

  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&limit=6`);
    const data = await res.json();

    if (!data.results || !data.results.length) {
      grid.innerHTML = `<div style="color: var(--text-muted); font-size: 13px;">Natija topilmadi.</div>`;
      return;
    }

    grid.innerHTML = data.results
      .map(
        (item, i) => `
        <div class="online-item">
          <img src="${item.artworkUrl100}" alt="" />
          <div class="online-item-info">
            <strong>${escapeHtml(item.trackName)}</strong>
            <span>${escapeHtml(item.artistName)}</span>
          </div>
          <button data-online-idx="${i}">+ Ijro</button>
        </div>
      `
      )
      .join('');

    grid.querySelectorAll('[data-online-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = data.results[btn.dataset.onlineIdx];
        if (!item.previewUrl) return;
        tracks.unshift({
          id: 'online-' + item.trackId,
          title: item.trackName,
          artist: item.artistName,
          duration: 30,
          src: item.previewUrl,
          cover: item.artworkUrl100.replace('100x100', '600x600'),
          accent: 'rgba(125, 211, 252, 0.28)',
          lyrics: ''
        });
        loadTrack(0, true);
      });
    });
  } catch (err) {
    grid.innerHTML = `<div style="color: #fb7185; font-size: 13px;">Onlayn qidiruvda tarmoq xatosi yuz berdi.</div>`;
  }
}

document.getElementById('onlineSearchBtn').addEventListener('click', searchOnlineMusic);
document.getElementById('closeOnlineResults').addEventListener('click', () => {
  document.getElementById('onlineResultsPanel').classList.add('hidden');
});

document.getElementById('globalSearchInput').addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderPlaylist();
});

document.getElementById('globalSearchInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchOnlineMusic();
});

document.getElementById('sortSelect').addEventListener('change', (e) => {
  sortMode = e.target.value;
  renderPlaylist();
});

// URL Modal
const urlModal = document.getElementById('urlModal');
document.getElementById('openUrlModalBtn').addEventListener('click', () => urlModal.classList.remove('hidden'));
document.getElementById('cancelUrlModal').addEventListener('click', () => urlModal.classList.add('hidden'));
document.getElementById('saveUrlTrack').addEventListener('click', () => {
  const title = document.getElementById('customTrackTitle').value.trim();
  const artist = document.getElementById('customTrackArtist').value.trim() || 'Noma’lum ijrochi';
  const url = document.getElementById('customTrackUrl').value.trim();

  if (!title) return;

  if (!url) {
    // Open YouTube search directly if no raw audio stream URL was provided
    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(title + ' ' + artist)}`, '_blank');
    urlModal.classList.add('hidden');
    return;
  }

  tracks.unshift({
    id: 'url-' + Date.now(),
    title,
    artist,
    duration: 0,
    src: url,
    cover: DEFAULT_TRACKS[1].cover,
    accent: 'rgba(245, 201, 123, 0.25)',
    lyrics: ''
  });
  saveState();
  loadTrack(0, true);
  urlModal.classList.add('hidden');
});

// =========================================================
// REAL-TIME WEB AUDIO API VISUALIZER (4 MODES)
// =========================================================

const vizCanvas = document.getElementById('visualizerCanvas');
const vizCtx = vizCanvas.getContext('2d');

document.querySelectorAll('.viz-mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.viz-mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    vizMode = btn.dataset.mode;
  });
});

function drawVisualizer() {
  requestAnimationFrame(drawVisualizer);

  const width = (vizCanvas.width = vizCanvas.clientWidth * window.devicePixelRatio);
  const height = (vizCanvas.height = vizCanvas.clientHeight * window.devicePixelRatio);
  vizCtx.clearRect(0, 0, width, height);

  const bufferLength = analyser ? analyser.frequencyBinCount : 64;
  if (analyser && !audio.paused) {
    if (vizMode === 'wave') analyser.getByteTimeDomainData(dataArray);
    else analyser.getByteFrequencyData(dataArray);
  }

  const grad = vizCtx.createLinearGradient(0, height, width, 0);
  grad.addColorStop(0, '#7dd3fc');
  grad.addColorStop(0.5, '#e0f2fe');
  grad.addColorStop(1, '#a78bfa');

  if (vizMode === 'bars') {
    const bars = 48;
    const barWidth = (width / bars) * 0.65;
    const gap = (width / bars) * 0.35;

    for (let i = 0; i < bars; i++) {
      const val = analyser && !audio.paused ? dataArray[i] : 8 + Math.sin(Date.now() * 0.002 + i * 0.3) * 4;
      const barHeight = Math.max(4, (val / 255) * height * 0.9);
      const x = i * (barWidth + gap);
      const y = height - barHeight;

      vizCtx.fillStyle = grad;
      vizCtx.beginPath();
      vizCtx.roundRect(x, y, barWidth, barHeight, 4);
      vizCtx.fill();
    }
  } else if (vizMode === 'wave') {
    vizCtx.lineWidth = 2.5 * window.devicePixelRatio;
    vizCtx.strokeStyle = grad;
    vizCtx.beginPath();

    const sliceWidth = width / bufferLength;
    let x = 0;
    for (let i = 0; i < bufferLength; i++) {
      const v = analyser && !audio.paused ? dataArray[i] / 128.0 : 1.0;
      const y = (v * height) / 2;
      if (i === 0) vizCtx.moveTo(x, y);
      else vizCtx.lineTo(x, y);
      x += sliceWidth;
    }
    vizCtx.lineTo(width, height / 2);
    vizCtx.stroke();
  } else if (vizMode === 'circle') {
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(cx, cy) * 0.45;
    const count = 60;

    for (let i = 0; i < count; i++) {
      const val = analyser && !audio.paused ? dataArray[i] : 10;
      const amp = (val / 255) * radius * 0.95;
      const angle = (i / count) * Math.PI * 2;

      const x1 = cx + Math.cos(angle) * radius;
      const y1 = cy + Math.sin(angle) * radius;
      const x2 = cx + Math.cos(angle) * (radius + amp);
      const y2 = cy + Math.sin(angle) * (radius + amp);

      vizCtx.strokeStyle = grad;
      vizCtx.lineWidth = 2.5 * window.devicePixelRatio;
      vizCtx.beginPath();
      vizCtx.moveTo(x1, y1);
      vizCtx.lineTo(x2, y2);
      vizCtx.stroke();
    }
  } else if (vizMode === 'spectrum') {
    vizCtx.beginPath();
    vizCtx.moveTo(0, height);
    const points = 64;
    for (let i = 0; i <= points; i++) {
      const val = analyser && !audio.paused ? dataArray[i] || 0 : 6;
      const x = (i / points) * width;
      const y = height - (val / 255) * height * 0.88;
      vizCtx.lineTo(x, y);
    }
    vizCtx.lineTo(width, height);
    vizCtx.closePath();
    vizCtx.fillStyle = 'rgba(125, 211, 252, 0.25)';
    vizCtx.fill();
    vizCtx.strokeStyle = '#7dd3fc';
    vizCtx.lineWidth = 2 * window.devicePixelRatio;
    vizCtx.stroke();
  }
}

// =========================================================
// EQUALIZER, LYRICS, SLEEP TIMER, FULLSCREEN & MINI PLAYER
// =========================================================

const rightDrawer = document.getElementById('rightDrawer');
document.getElementById('eqToggleBtn').addEventListener('click', () => {
  rightDrawer.classList.toggle('hidden');
});
document.getElementById('lyricsToggleBtn').addEventListener('click', () => {
  rightDrawer.classList.toggle('hidden');
});
document.getElementById('closeDrawerBtn').addEventListener('click', () => {
  rightDrawer.classList.add('hidden');
});

function setEQValues(bass, mid, treble) {
  document.getElementById('eqBass').value = bass;
  document.getElementById('eqMid').value = mid;
  document.getElementById('eqTreble').value = treble;
  document.getElementById('valBass').textContent = `${bass} dB`;
  document.getElementById('valMid').textContent = `${mid} dB`;
  document.getElementById('valTreble').textContent = `${treble} dB`;

  if (bassFilter) bassFilter.gain.value = bass;
  if (midFilter) midFilter.gain.value = mid;
  if (trebleFilter) trebleFilter.gain.value = treble;
}

['eqBass', 'eqMid', 'eqTreble'].forEach(id => {
  document.getElementById(id).addEventListener('input', () => {
    setEQValues(
      Number(document.getElementById('eqBass').value),
      Number(document.getElementById('eqMid').value),
      Number(document.getElementById('eqTreble').value)
    );
  });
});

document.querySelectorAll('.preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const preset = btn.dataset.preset;
    if (preset === 'flat') setEQValues(0, 0, 0);
    if (preset === 'bass') setEQValues(8, -1, 2);
    if (preset === 'winter') setEQValues(3, 1, 7);
    if (preset === 'vocal') setEQValues(-2, 6, 3);
  });
});

// Lyrics Editor
const lyricsDisplay = document.getElementById('lyricsDisplay');
const lyricsEditor = document.getElementById('lyricsEditor');
const editLyricsBtn = document.getElementById('editLyricsBtn');

editLyricsBtn.addEventListener('click', () => {
  const isEditing = !lyricsEditor.classList.contains('hidden');
  if (isEditing) {
    const updated = lyricsEditor.value;
    tracks[currentIndex].lyrics = updated;
    lyricsDisplay.textContent = updated || 'Matn saqlandi.';
    lyricsEditor.classList.add('hidden');
    lyricsDisplay.classList.remove('hidden');
    editLyricsBtn.textContent = 'Tahrirlash';
    saveState();
  } else {
    lyricsDisplay.classList.add('hidden');
    lyricsEditor.classList.remove('hidden');
    editLyricsBtn.textContent = 'Saqlash';
  }
});

// Sleep Timer
const sleepTimerBtn = document.getElementById('sleepTimerBtn');
const timerMenu = document.getElementById('timerMenu');

sleepTimerBtn.addEventListener('click', () => timerMenu.classList.toggle('open'));

timerMenu.querySelectorAll('button').forEach(btn => {
  btn.addEventListener('click', () => {
    const mins = Number(btn.dataset.minutes);
    clearInterval(sleepTimerId);
    timerMenu.classList.remove('open');

    if (mins === 0) {
      document.getElementById('timerLabel').textContent = 'Taymer';
      sleepTimerBtn.classList.remove('active');
      return;
    }

    sleepSecondsLeft = mins * 60;
    sleepTimerBtn.classList.add('active');
    sleepTimerId = setInterval(() => {
      sleepSecondsLeft--;
      document.getElementById('timerLabel').textContent = formatTime(sleepSecondsLeft);
      if (sleepSecondsLeft <= 0) {
        clearInterval(sleepTimerId);
        pauseTrack();
        document.getElementById('timerLabel').textContent = 'Taymer';
        sleepTimerBtn.classList.remove('active');
      }
    }, 1000);
  });
});

// Mini Player & Fullscreen Mode
document.getElementById('miniPlayerBtn').addEventListener('click', () => {
  document.body.classList.toggle('mini-mode');
});

document.getElementById('fullscreenBtn').addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
});

// Keyboard Shortcuts
document.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

  if (e.code === 'Space') {
    e.preventDefault();
    togglePlayPause();
  } else if (e.code === 'ArrowRight') {
    nextTrack();
  } else if (e.code === 'ArrowLeft') {
    prevTrack();
  } else if (e.code === 'ArrowUp') {
    e.preventDefault();
    volumeSlider.value = Math.min(1, parseFloat(volumeSlider.value) + 0.05);
    volumeSlider.dispatchEvent(new Event('input'));
  } else if (e.code === 'ArrowDown') {
    e.preventDefault();
    volumeSlider.value = Math.max(0, parseFloat(volumeSlider.value) - 0.05);
    volumeSlider.dispatchEvent(new Event('input'));
  } else if (e.key.toLowerCase() === 'm') {
    muteBtn.click();
  }
});

// =========================================================
// NATURAL REALISTIC SNOWFALL ENGINE
// =========================================================

const snowCanvas = document.getElementById('snowCanvas');
const snowCtx = snowCanvas.getContext('2d');
let snowflakes = [];

function initSnow() {
  snowCanvas.width = window.innerWidth;
  snowCanvas.height = window.innerHeight;
  snowflakes = Array.from({ length: 85 }, () => ({
    x: Math.random() * snowCanvas.width,
    y: Math.random() * snowCanvas.height,
    r: Math.random() * 2.2 + 0.6,
    speedY: Math.random() * 0.65 + 0.25,
    speedX: Math.random() * 0.4 - 0.2,
    opacity: Math.random() * 0.55 + 0.15
  }));
}

function animateSnow() {
  requestAnimationFrame(animateSnow);
  snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
  if (!snowEnabled) return;

  for (const f of snowflakes) {
    f.y += f.speedY;
    f.x += f.speedX + Math.sin(f.y * 0.01) * 0.15;

    if (f.y > snowCanvas.height) {
      f.y = -5;
      f.x = Math.random() * snowCanvas.width;
    }
    if (f.x > snowCanvas.width) f.x = 0;
    if (f.x < 0) f.x = snowCanvas.width;

    snowCtx.beginPath();
    snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    snowCtx.fillStyle = `rgba(226, 241, 255, ${f.opacity})`;
    snowCtx.fill();
  }
}

document.getElementById('snowToggleBtn').addEventListener('click', () => {
  snowEnabled = !snowEnabled;
  document.getElementById('snowStatus').textContent = snowEnabled ? 'Yoniq' : 'O‘chiq';
  document.getElementById('snowToggleBtn').classList.toggle('active', snowEnabled);
});

window.addEventListener('resize', initSnow);

// =========================================================
// UTILITIES & INITIALIZATION
// =========================================================

function formatTime(sec) {
  if (!sec || isNaN(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

function updateCounts() {
  document.getElementById('countAll').textContent = tracks.length;
  document.getElementById('countFav').textContent = favorites.length;
  document.getElementById('countRecent').textContent = recentlyPlayed.length;
}

function saveState() {
  const persistable = tracks.filter(t => !t.src.startsWith('blob:'));
  localStorage.setItem('aetheris_tracks', JSON.stringify(persistable));
  localStorage.setItem('aetheris_favorites', JSON.stringify(favorites));
  localStorage.setItem('aetheris_recent', JSON.stringify(recentlyPlayed));
  localStorage.setItem('aetheris_playlists', JSON.stringify(customPlaylists));
}

// Start App
initSnow();
animateSnow();
renderCustomPlaylists();
loadTrack(0, false);
drawVisualizer();
