/* Music Playlist UZB: to'liq ekranli pleyer (Yandex Music kabi) + qulf ekrani boshqaruvi */
(function () {
  const g = (id) => document.getElementById(id);
  function toast(msg) {
    const d = document.createElement('div');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:130px;z-index:99;background:#7f1d1d;color:#fff;padding:10px 14px;border-radius:12px;font:13px sans-serif';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 7000);
  }
  const st = document.createElement('style');
  st.textContent = `
  #fp{position:fixed;inset:0;z-index:60;display:none;flex-direction:column;align-items:center;color:#fff;background:#0a0828;overflow-y:auto;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)}
  #fp.open{display:flex}
  #fp .fp-bg{position:fixed;inset:0;background-size:cover;background-position:center;filter:blur(46px) brightness(.5) saturate(1.3);transform:scale(1.3);z-index:-1}
  .fp-wrap{width:100%;max-width:520px;padding:12px 22px 28px;display:flex;flex-direction:column;gap:18px;min-height:100%}
  .fp-top{display:flex;align-items:center;justify-content:space-between}
  .fp-top button{background:rgba(255,255,255,.14);border:none;color:#fff;width:42px;height:42px;border-radius:50%;font-size:20px;cursor:pointer}
  .fp-top span{font-size:13px;font-weight:600;opacity:.85}
  .fp-stage{align-self:center;width:min(100%,420px);aspect-ratio:1;border-radius:20px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.5);background:#000}
  .fp-stage.yt{aspect-ratio:16/9}
  .fp-stage img{width:100%;height:100%;object-fit:cover;display:block}
  .fp-stage.yt img{display:none}
  .fp-meta{display:flex;align-items:center;gap:12px}
  .fp-meta>div{flex:1;min-width:0}
  .fp-meta h2{font-size:21px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .fp-meta p{font-size:15px;opacity:.7;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .fp-heart{background:none;border:none;color:#fff;font-size:28px;cursor:pointer}
  .fp-heart.on{color:#fb7185}
  .fp-bar{height:24px;display:flex;align-items:center;cursor:pointer;touch-action:none}
  .fp-bar i{display:block;position:relative;width:100%;height:5px;border-radius:9px;background:rgba(255,255,255,.25)}
  .fp-bar b{position:absolute;left:0;top:0;bottom:0;width:0;background:#fff;border-radius:9px}
  .fp-bar u{position:absolute;top:50%;left:0;width:14px;height:14px;border-radius:50%;background:#fff;transform:translate(-50%,-50%)}
  .fp-times{display:flex;justify-content:space-between;font-size:12px;opacity:.75;margin-top:-8px}
  .fp-ctrl{display:flex;align-items:center;justify-content:space-between}
  .fp-ctrl button{background:none;border:none;color:#fff;font-size:26px;cursor:pointer;opacity:.85;padding:8px}
  .fp-ctrl button.on{color:#7dd3fc;opacity:1}
  .fp-ctrl .fp-play{width:84px;height:84px;border-radius:50%;background:#ffe600;color:#111;font-size:32px;opacity:1;display:grid;place-items:center}
  .fp-open{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
  .fp-open a,.fp-open button{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);color:#fff;text-decoration:none;font-size:13px;padding:9px 14px;border-radius:99px;cursor:pointer}
  .fp-hint{font-size:11.5px;opacity:.6;text-align:center;line-height:1.5}
  body.fp-open .yt-box-head{display:none}
  .dock-track-info{cursor:pointer}`;
  document.head.appendChild(st);

  const fp = document.createElement('div');
  fp.id = 'fp';
  fp.innerHTML = `
  <div class="fp-bg" id="fpBg"></div>
  <div class="fp-wrap">
    <div class="fp-top"><button type="button" id="fpClose" aria-label="Yopish">⌄</button><span>Hozir ijroda</span><i style="width:42px"></i></div>
    <div class="fp-stage" id="fpStage"><img id="fpCover" alt="" /></div>
    <div class="fp-meta"><div><h2 id="fpTitle"></h2><p id="fpArtist"></p></div><button type="button" class="fp-heart" id="fpFav">♡</button></div>
    <div><div class="fp-bar" id="fpBar"><i><b id="fpFill"></b><u id="fpThumb"></u></i></div>
    <div class="fp-times"><span id="fpCur">0:00</span><span id="fpTot">0:00</span></div></div>
    <div class="fp-ctrl">
      <button type="button" id="fpShuf">🔀</button><button type="button" id="fpPrev">⏮</button>
      <button type="button" class="fp-play" id="fpPlay">▶</button>
      <button type="button" id="fpNext">⏭</button><button type="button" id="fpRep">🔁</button>
    </div>
    <div class="fp-open" id="fpOpen"></div>
    <div class="fp-hint" id="fpHint"></div>
  </div>`;
  document.body.appendChild(fp);

  const stage = g('fpStage'), box = g('ytPlayerBox');
  let isOpen = false, wasHidden = false, lastKey = '', dragPct = null;

  const curTrack = () => (typeof tracks !== 'undefined' ? tracks[cur] : null);
  const ytId = () => { const t = curTrack(); return t ? (t.ytVideoId || extractYouTubeId(t.url)) : null; };

  function placeYt() {
    if (!ytId()) return;
    const r = stage.getBoundingClientRect();
    Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', right: 'auto', bottom: 'auto', zIndex: 70, borderRadius: '20px' });
  }

  function openFp() {
    if (isOpen || !curTrack()) return;
    isOpen = true;
    wasHidden = box.classList.contains('hidden');
    fp.classList.add('open');
    document.body.classList.add('fp-open');
    history.pushState({ fp: 1 }, '');
    sync(true);
  }

  function hideFp() {
    if (!isOpen) return;
    isOpen = false;
    fp.classList.remove('open');
    document.body.classList.remove('fp-open');
    box.style.cssText = '';
    if (wasHidden && !ytId()) box.classList.add('hidden');
  }

  function closeFp() { if (isOpen) { if (history.state && history.state.fp) history.back(); else hideFp(); } }
  window.addEventListener('popstate', hideFp);

  const dockEl = g('playerDock');
  const info = document.querySelector('.dock-track-info');
  const safeOpen = () => { try { openFp(); } catch (err) { toast('Katta pleyer xatosi: ' + err.message); } };
  window.openFullPlayer = safeOpen;
  // Telefonda dockni sudrab ko'chirish o'chiq (bosish bilan chalkashmasligi uchun)
  dockEl.addEventListener('mousedown', (e) => { if (matchMedia('(pointer: coarse)').matches) e.stopImmediatePropagation(); }, true);
  info.addEventListener('mousedown', (e) => e.stopPropagation());
  let downAt = null;
  dockEl.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
  // Kichik pleyerning istalgan bo'sh joyi bosilsa katta oyna ochiladi
  dockEl.addEventListener('click', (e) => {
    if (e.target.closest('button, input, a, .progress-bar-wrap')) return;
    if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8) return;
    safeOpen();
  });
  g('fpClose').onclick = closeFp;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen) closeFp(); });

  const click = (id) => g(id).click();
  g('fpPlay').onclick = () => click('playPauseBtn');
  g('fpPrev').onclick = () => click('prevBtn');
  g('fpNext').onclick = () => click('nextBtn');
  g('fpShuf').onclick = () => click('shuffleBtn');
  g('fpRep').onclick = () => click('repeatBtn');
  g('fpFav').onclick = () => click('favCurrentBtn');

  // Vaqt chizig'i: bosish va sudrash
  const bar = g('fpBar');
  const pctOf = (e) => { const r = bar.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  const paintBar = (p) => { g('fpFill').style.width = p * 100 + '%'; g('fpThumb').style.left = p * 100 + '%'; };
  bar.addEventListener('pointerdown', (e) => { bar.setPointerCapture(e.pointerId); dragPct = pctOf(e); paintBar(dragPct); });
  bar.addEventListener('pointermove', (e) => { if (dragPct !== null) { dragPct = pctOf(e); paintBar(dragPct); } });
  bar.addEventListener('pointerup', () => {
    if (dragPct === null) return;
    const p = dragPct;
    dragPct = null;
    // To'g'ridan-to'g'ri suramiz (kichik pleyerdagi chiziq telefonda yashirin, undan foydalanib bo'lmaydi)
    if (activeYtVideoId && ytPlayer && ytPlayer.seekTo) {
      const d = ytPlayer.getDuration() || 0;
      if (d > 0) ytPlayer.seekTo(p * d, true);
    } else if (isFinite(aud.duration) && aud.duration > 0) aud.currentTime = p * aud.duration;
    g('progressFill').style.width = p * 100 + '%';
  });

  // Pastga surib yopish
  let y0 = null;
  fp.addEventListener('touchstart', (e) => { y0 = fp.scrollTop === 0 ? e.touches[0].clientY : null; }, { passive: true });
  fp.addEventListener('touchend', (e) => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 120) closeFp(); y0 = null; });

  function sync(force) {
    const t = curTrack();
    if (!t) return;
    const title = g('trackTitle').textContent, artist = g('trackArtist').textContent, cover = g('albumArt').src, yt = ytId();
    const key = title + '|' + artist + '|' + cover + '|' + (yt || '');
    if (force || key !== lastKey) {
      lastKey = key;
      g('fpTitle').textContent = title;
      g('fpArtist').textContent = artist;
      g('fpCover').src = cover;
      g('fpBg').style.backgroundImage = `url("${cover}")`;
      stage.classList.toggle('yt', Boolean(yt));
      const q = encodeURIComponent(`${title} ${artist}`);
      g('fpOpen').innerHTML = (yt ? `<a href="https://www.youtube.com/watch?v=${yt}" target="_blank" rel="noopener">▶ YouTube</a><a href="https://music.youtube.com/watch?v=${yt}" target="_blank" rel="noopener">🎵 YouTube Music</a>` : '') +
        `<a href="https://music.yandex.ru/search?text=${q}" target="_blank" rel="noopener">🎧 Yandex Music</a>`;
      g('fpOpen').querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { if (g('playPauseBtn').textContent.trim() === '⏸') click('playPauseBtn'); }));
      g('fpHint').textContent = yt ? 'YouTube qo‘shiqlari ekran o‘chganda to‘xtaydi. Fonda eshitish uchun yuqoridagi tugmalar bilan YouTube yoki Yandex Music ilovasida oching.' : 'Bu qo‘shiq ekran o‘chganda ham chalaveradi.';
      if (isOpen && yt) {
        if (!window.ytPlayer && typeof ytPlayer !== 'undefined' && !ytPlayer) ensureYouTubePlayer(yt, false);
        box.classList.remove('hidden');
      }
    }
    if (!isOpen) return;
    if (yt) placeYt();
    if (dragPct === null) paintBar(parseFloat(g('progressFill').style.width) / 100 || 0);
    g('fpCur').textContent = g('currentTime').textContent;
    g('fpTot').textContent = g('totalDuration').textContent;
    g('fpPlay').textContent = g('playPauseBtn').textContent.trim() === '⏸' ? '⏸' : '▶';
    const fav = g('favCurrentBtn').classList.contains('favorited');
    g('fpFav').textContent = fav ? '♥' : '♡';
    g('fpFav').classList.toggle('on', fav);
    g('fpShuf').classList.toggle('on', g('shuffleBtn').classList.contains('active'));
    g('fpRep').classList.toggle('on', g('repeatBtn').classList.contains('active'));
    g('fpRep').textContent = g('repeatBtn').textContent;
  }
  window.addEventListener('resize', () => { if (isOpen) sync(true); });

  // Qulf ekrani va bildirishnoma boshqaruvi (MP3 / audio havolalar uchun to'liq ishlaydi)
  if ('mediaSession' in navigator) {
    const ms = navigator.mediaSession;
    const isPlaying = () => g('playPauseBtn').textContent.trim() === '⏸';
    const set = (a, f) => { try { ms.setActionHandler(a, f); } catch (_) {} };
    set('play', () => { if (!isPlaying()) click('playPauseBtn'); });
    set('pause', () => { if (isPlaying()) click('playPauseBtn'); });
    set('previoustrack', () => click('prevBtn'));
    set('nexttrack', () => click('nextBtn'));
    set('seekto', (d) => {
      if (activeYtVideoId && ytPlayer && ytPlayer.seekTo) ytPlayer.seekTo(d.seekTime, true);
      else aud.currentTime = d.seekTime;
    });
    let msKey = '';
    setInterval(() => {
      const t = curTrack();
      if (!t) return;
      const title = g('trackTitle').textContent, artist = g('trackArtist').textContent, cover = g('albumArt').src;
      const k = title + artist + cover;
      if (k !== msKey) { msKey = k; ms.metadata = new MediaMetadata({ title, artist, album: 'Music Playlist UZB', artwork: [{ src: cover, sizes: '512x512' }] }); }
      ms.playbackState = isPlaying() ? 'playing' : 'paused';
      if (!activeYtVideoId && isFinite(aud.duration) && aud.duration > 0) {
        try { ms.setPositionState({ duration: aud.duration, position: Math.min(aud.currentTime, aud.duration), playbackRate: aud.playbackRate || 1 }); } catch (_) {}
      }
    }, 800);
  }

  setInterval(() => {
    try { sync(false); } catch (e) { if (!window.__fpErr) { window.__fpErr = 1; toast('Pleyer xatosi: ' + e.message); } }
  }, 300);
  window.__fpReady = true;
})();

/* Fon rasmini telefon fayllaridan tanlash */
(function () {
  const btn = document.getElementById('bgCycleBtn');
  const pick = document.createElement('input');
  pick.type = 'file'; pick.accept = 'image/*'; pick.hidden = true;
  const reset = document.createElement('button');
  reset.type = 'button'; reset.className = 'pill-btn hidden'; reset.textContent = '↺ Standart fon';
  document.body.appendChild(pick);
  btn.after(reset);
  function show(url) {
    document.getElementById('bgImage').style.backgroundImage = `url("${url}")`;
    btn.textContent = '🖼 Fon: fayldan rasm tanlash';
    reset.classList.remove('hidden');
  }
  btn.textContent = '🖼 Fon: fayldan rasm tanlash';
  btn.onclick = () => pick.click();
  reset.onclick = () => { localStorage.removeItem('mp_bg'); location.reload(); };
  pick.onchange = () => {
    const file = pick.files[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL('image/jpeg', 0.82);
      URL.revokeObjectURL(img.src);
      show(data);
      try { localStorage.setItem('mp_bg', data); } catch (_) { alert('Rasm saqlanmadi: xotira to‘lgan.'); }
    };
    img.src = URL.createObjectURL(file);
    pick.value = '';
  };
  const saved = localStorage.getItem('mp_bg');
  if (saved) show(saved);
})();

/* Telefondagi qo'shiqlarni suriladigan qilish: fayl avval to'liq o'qiladi */
(function () {
  const cache = new Map();
  const original = window.playCurrent;
  window.playCurrent = async function () {
    const tr = tracks[cur];
    if (tr && String(tr.url).startsWith('https://device.local/')) {
      try {
        let url = cache.get(tr.id);
        cache.delete(tr.id);
        if (!url) url = URL.createObjectURL(await (await fetch(tr.url)).blob());
        cache.set(tr.id, url);
        if (cache.size > 4) {
          const [id, old] = cache.entries().next().value;
          URL.revokeObjectURL(old);
          cache.delete(id);
        }
        if (!tracks[cur] || tracks[cur].id !== tr.id) return;
        if (aud.src !== url) aud.src = url;
      } catch (_) {}
    }
    return original.apply(this, arguments);
  };
})();
