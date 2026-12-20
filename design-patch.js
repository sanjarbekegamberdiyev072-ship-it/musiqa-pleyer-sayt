/* Music Playlist UZB: yangi dizayn (telefon uchun pastki menyu, ikonkalar, shriftlar, animatsiya) */
(function () {
  const g = (id) => document.getElementById(id);

  // 1) 4 ta tayyor qo'shiqni olib tashlash
  const DEF = DEFAULT_TRACKS.map((t) => t.id);
  DEFAULT_TRACKS.length = 0;
  function purge() {
    const curId = tracks[cur] && tracks[cur].id;
    let changed = false;
    for (let i = tracks.length - 1; i >= 0; i--) if (DEF.includes(tracks[i].id)) { tracks.splice(i, 1); changed = true; }
    const clean = (a) => a.filter((x) => !DEF.includes(x));
    favorites = clean(favorites);
    recentlyPlayed = clean(recentlyPlayed);
    customPlaylists.forEach((p) => { p.trackIds = clean(p.trackIds); });
    if (changed) { cur = Math.max(0, tracks.findIndex((t) => t.id === curId)); saveMeta(); }
    if (!tracks.length) {
      if (!playing) {
        g('trackTitle').textContent = g('dockTitle').textContent = 'Qo‘shiq tanlanmagan';
        g('trackArtist').textContent = g('dockArtist').textContent = 'Qidiruvdan toping yoki MP3 yuklang';
      }
    } else if (changed && !playing) loadTrack(cur, false);
    renderPlaylist();
    renderPlaylistsNav();
  }
  purge();
  [400, 1200, 2600].forEach((ms) => setTimeout(purge, ms));

  // 2) Shriftlar
  const fl = document.createElement('link');
  fl.rel = 'stylesheet';
  fl.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Sora:wght@600;700;800&display=swap';
  document.head.appendChild(fl);

  // 3) Ikonkalar (SVG)
  const S = (d, solid) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' ${solid ? "fill='#000'" : "fill='none' stroke='#000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'"}>${d}</svg>`)}")`;
  const heart = 'M12 20.5S3.5 15.4 3.5 9.3C3.5 6.5 5.6 4.6 8 4.6c1.7 0 3.1.9 4 2.3.9-1.4 2.3-2.3 4-2.3 2.4 0 4.5 1.9 4.5 4.7 0 6.1-8.5 11.2-8.5 11.2z';
  const spk = 'M4 9v6h4l5 4V5L8 9z';
  const I = {
    play: S('<path d="M8 5v14l11-7z"/>', 1), pause: S('<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>', 1),
    next: S('<path d="M6 6l9 6-9 6zM16 6h2.5v12H16z"/>', 1), prev: S('<path d="M18 6l-9 6 9 6zM5.5 6H8v12H5.5z"/>', 1),
    shuffle: S('<path d="M3 7h3.5c2 0 3.200.9 4.300 2.600l2.400 3.800c1.100 1.700 2.300 2.600 4.300 2.600H21M3 17h3.500c2 0 3.200-.9 4.300-2.600M13.200 9.100c1.100-1.600 2.300-2.100 4.300-2.100H21M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
    repeat: S('<path d="M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3"/>'),
    one: S('<path d="M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3M11 10l1-1v6"/>'),
    heart: S(`<path d="${heart}"/>`), heartOn: S(`<path d="${heart}"/>`, 1), plus: S('<path d="M12 5v14M5 12h14"/>'), x: S('<path d="M6 6l12 12M18 6L6 18"/>'),
    down: S('<path d="M6 9l6 6 6-6"/>'), move: S('<path d="M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4"/>'),
    v2: S(`<path d="${spk}"/><path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>`), v1: S(`<path d="${spk}"/><path d="M16 9a4 4 0 0 1 0 6"/>`), v0: S(`<path d="${spk}"/><path d="M16 9l5 6M21 9l-5 6"/>`),
    search: S('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.500-4.500"/>'), lib: S('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
    list: S('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'), set: S('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>')
  };
  const root = Object.keys(I).map((k) => `--i-${k}:${I[k]}`).join(';');

  const st = document.createElement('style');
  st.textContent = `
  :root{${root};--font:'Manrope',-apple-system,'Segoe UI',sans-serif;--head:'Sora','Manrope',sans-serif}
  body,button,input,select,textarea{font-family:var(--font)}
  h1,h2,h3,.brand-text h1,.track-meta h2,.fp-meta h2,.playlist-header h3{font-family:var(--head);letter-spacing:-.01em}
  button{-webkit-tap-highlight-color:transparent;transition:transform .15s ease,background .2s,color .2s,border-color .2s,opacity .2s}
  button:active{transform:scale(.93)}
  .ib{font-size:0!important;line-height:0;display:inline-grid;place-items:center}
  .ib::before{content:'';width:var(--sz,22px);height:var(--sz,22px);background:currentColor;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat;transition:transform .2s}
  #shuffleBtn,#fpShuf{--ic:var(--i-shuffle)} #prevBtn,#fpPrev{--ic:var(--i-prev)} #nextBtn,#fpNext{--ic:var(--i-next)}
  #playPauseBtn[data-s=play],#fpPlay[data-s=play]{--ic:var(--i-play)} #playPauseBtn[data-s=pause],#fpPlay[data-s=pause]{--ic:var(--i-pause)}
  #repeatBtn[data-s=all],#fpRep[data-s=all]{--ic:var(--i-repeat)} #repeatBtn[data-s=one],#fpRep[data-s=one]{--ic:var(--i-one)}
  #muteBtn[data-s='0']{--ic:var(--i-v0)} #muteBtn[data-s='1']{--ic:var(--i-v1)} #muteBtn[data-s='2']{--ic:var(--i-v2)}
  #fpFav[data-s=off]{--ic:var(--i-heart)} #fpFav[data-s=on]{--ic:var(--i-heartOn)} #fpClose{--ic:var(--i-down)} #resetDockPosBtn{--ic:var(--i-move);--sz:18px}
  .ctrl-btn{width:38px;height:38px;border-radius:50%}
  .ctrl-btn:hover{background:rgba(255,255,255,.08);transform:none}
  #playPauseBtn{--sz:20px} #fpPlay{--sz:36px} .fp-ctrl button,#fpFav,#fpClose{--sz:26px}
  .fp-ctrl .fp-play::before{margin-left:2px}
  .row-icon-btn{font-size:0!important;display:inline-grid;place-items:center;width:34px;height:34px;border-radius:10px}
  .row-icon-btn::before{content:'';width:18px;height:18px;background:currentColor;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat}
  .row-icon-btn[data-act=fav]{--ic:var(--i-heart)} .row-icon-btn[data-act=fav].fav-active{--ic:var(--i-heartOn)} .row-icon-btn[data-act=pl]{--ic:var(--i-plus)} .row-icon-btn[data-act=del]{--ic:var(--i-x)}
  .online-item button[data-play]{font-size:0;width:38px;height:38px;border-radius:50%;display:grid;place-items:center}
  .online-item button[data-play]::before{content:'';width:16px;height:16px;background:#060b16;-webkit-mask:var(--i-play) center/contain no-repeat;mask:var(--i-play) center/contain no-repeat;margin-left:2px}
  .online-item button[data-add]{width:38px;height:38px;border-radius:50%;font-size:18px;line-height:1}
  .play-pause-btn[data-s=pause]{animation:glow 2.4s ease-in-out infinite}
  .track-row{transition:background .2s,transform .15s} .track-row:active{transform:scale(.99)}
  .online-item{animation:rowIn .32s both} .online-item:nth-child(2){animation-delay:.04s}.online-item:nth-child(3){animation-delay:.08s}.online-item:nth-child(4){animation-delay:.12s}.online-item:nth-child(n+5){animation-delay:.16s}
  #fp.open{animation:fpUp .38s cubic-bezier(.2,.85,.25,1)}
  .fp-stage{transition:transform .55s cubic-bezier(.2,.85,.25,1),box-shadow .55s}
  #fp:not(.playing) .fp-stage:not(.yt){transform:scale(.84);box-shadow:0 10px 24px rgba(0,0,0,.4)}
  .fp-ctrl .fp-play{box-shadow:0 8px 30px rgba(255,230,0,.35)} #fp:not(.playing) .fp-play{box-shadow:none}
  .fp-meta h2{font-weight:700}
  @keyframes rowIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
  @keyframes tabIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  @keyframes fpUp{from{transform:translateY(100%)}to{transform:none}}
  @keyframes glow{0%,100%{box-shadow:0 0 0 0 rgba(125,211,252,.45)}50%{box-shadow:0 0 0 9px rgba(125,211,252,0)}}
  #botnav{display:none}
  #miniLine{display:none}
  @media (max-width:860px){
    body{padding-bottom:calc(142px + env(safe-area-inset-bottom))}
    .app-shell{padding:calc(10px + env(safe-area-inset-top)) 10px 0;gap:10px}
    .sidebar,.main-workspace{padding:12px;gap:12px}
    .sidebar .brand{display:none}
    .playlist-section,.online-results-panel,.chips-row,.topbar-controls,.search-group,.sidebar nav,.sidebar-footer{animation:tabIn .3s ease}
    body.tab-search .sidebar,body.tab-search .stage-section,body.tab-search .playlist-section,body.tab-search .topbar-controls,
    body.tab-library .stage-section,body.tab-library .topbar,body.tab-library .chips-row,body.tab-library #onlineResultsPanel,body.tab-library .sidebar nav:nth-of-type(2),body.tab-library .footer-row-btns,
    body.tab-playlists .stage-section,body.tab-playlists .topbar,body.tab-playlists .chips-row,body.tab-playlists #onlineResultsPanel,body.tab-playlists .sidebar nav:nth-of-type(1),body.tab-playlists .sidebar-footer,
    body.tab-settings .stage-section,body.tab-settings .playlist-section,body.tab-settings .search-group,body.tab-settings .chips-row,body.tab-settings #onlineResultsPanel,body.tab-settings .sidebar nav,
    body:not(.tab-settings) .right-drawer{display:none!important}
    .sidebar nav:nth-of-type(1){display:flex;flex-wrap:wrap;gap:8px}.sidebar nav:nth-of-type(1) .nav-label{width:100%}
    .sidebar .nav-btn{width:auto;padding:10px 14px;border-radius:99px;border-color:var(--border-ice);font-size:13.500px}
    .custom-playlists{max-height:none}.custom-playlists .nav-btn{width:100%;border-radius:12px}
    .topbar-controls{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%}
    .topbar-controls .pill-btn,.topbar-controls .icon-btn{padding:15px 14px;border-radius:14px;font-size:14px;text-align:left;width:100%}
    #shortcutsBtn,#fullscreenBtn{display:none}
    .search-box{padding:8px 8px 8px 14px}.search-box input{font-size:15px}.online-search-btn{padding:8px 14px;font-size:13px}
    .chips-row .chip{padding:8px 14px;font-size:13px}
    .playlist-table-head{display:none}
    .track-row{grid-template-columns:26px minmax(0,1fr) auto;grid-template-areas:"n m a" "n r d";padding:8px 6px;gap:0 10px}
    .track-num{grid-area:n}.track-main-cell{grid-area:m}.track-artist-cell{grid-area:r;font-size:12px}.track-dur-cell{grid-area:d;text-align:right;font-size:11px}.track-actions-cell{grid-area:a}
    .track-main-cell img{width:46px;height:46px;border-radius:10px}.track-main-cell strong{font-size:14px}
    .player-dock{position:fixed;left:10px;right:10px;bottom:calc(66px + env(safe-area-inset-bottom));width:auto;max-width:none;margin:0;height:62px;padding:0 10px 0 8px;grid-template-columns:minmax(0,1fr) auto;gap:6px;z-index:41}
    .player-dock .dock-right,.player-dock .progress-row,.player-dock .transport-buttons>:not(#playPauseBtn):not(#nextBtn){display:none!important}
    .player-dock .dock-track-info img{width:44px;height:44px}
    .player-dock .play-pause-btn{width:44px;height:44px}
    #nextBtn{width:40px;height:40px}
    body.no-track .player-dock{display:none}
    #miniLine{display:block;position:absolute;left:16px;right:16px;bottom:0;height:2px;border-radius:2px;background:rgba(255,255,255,.12);overflow:hidden}
    #miniLine b{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--accent-ice),var(--accent-gold))}
    .yt-mini-player-box{bottom:calc(140px + env(safe-area-inset-bottom));right:10px;width:200px;height:113px}
    #botnav{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:42;height:calc(60px + env(safe-area-inset-bottom));padding:6px 8px env(safe-area-inset-bottom);background:rgba(8,13,28,.86);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-top:1px solid var(--border-ice)}
    body.scenery-only #botnav{display:none}
    #botnav button{flex:1;background:none;border:none;color:var(--text-muted);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;font-weight:600;font-family:var(--font)}
    #botnav i{width:24px;height:24px;background:currentColor;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat;transition:transform .25s cubic-bezier(.3,1.5,.5,1)}
    #botnav button.active{color:var(--accent-ice)}#botnav button.active i{transform:translateY(-2px) scale(1.12)}
  }`;
  document.head.appendChild(st);

  // 4) Tugmalarga ikonka va holat belgisi
  const ST = {
    playPauseBtn: (t) => (t === '⏸' ? 'pause' : 'play'), fpPlay: (t) => (t === '⏸' ? 'pause' : 'play'),
    repeatBtn: (t) => (t === '🔂' ? 'one' : 'all'), fpRep: (t) => (t === '🔂' ? 'one' : 'all'),
    muteBtn: (t) => (t === '🔇' ? '0' : t === '🔉' ? '1' : '2'), fpFav: (t) => (t === '♥' ? 'on' : 'off')
  };
  Object.keys(ST).forEach((id) => {
    const el = g(id);
    if (!el) return;
    el.classList.add('ib');
    const f = () => { const s = ST[id](el.textContent.trim()); if (el.dataset.s !== s) el.dataset.s = s; };
    f();
    new MutationObserver(f).observe(el, { childList: true, characterData: true, subtree: true });
  });
  ['shuffleBtn', 'prevBtn', 'nextBtn', 'resetDockPosBtn', 'fpShuf', 'fpPrev', 'fpNext', 'fpClose'].forEach((id) => g(id) && g(id).classList.add('ib'));

  // 5) Pastki menyu (telefon)
  const TABS = [['search', 'Qidiruv', 'search'], ['library', 'Kutubxona', 'lib'], ['playlists', 'Pleylistlar', 'list'], ['settings', 'Sozlamalar', 'set']];
  const nav = document.createElement('nav');
  nav.id = 'botnav';
  nav.innerHTML = TABS.map(([t, l, ic]) => `<button type="button" data-tab="${t}"><i style="--ic:var(--i-${ic})"></i>${l}</button>`).join('');
  document.body.appendChild(nav);
  const mini = document.createElement('div');
  mini.id = 'miniLine';
  mini.innerHTML = '<b></b>';
  g('playerDock').appendChild(mini);

  function setTab(t) {
    document.body.classList.remove(...TABS.map(([x]) => 'tab-' + x));
    document.body.classList.add('tab-' + t);
    nav.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.tab === t));
    try { localStorage.setItem('mp_tab', t); } catch (_) {}
    window.scrollTo(0, 0);
  }
  nav.querySelectorAll('button').forEach((b) => { b.onclick = () => setTab(b.dataset.tab); });
  setTab((localStorage.getItem('mp_tab') || 'search'));

  const origSearch = window.runSearch;
  if (typeof origSearch === 'function') {
    window.runSearch = function () { setTab('search'); return origSearch.apply(this, arguments); };
  }

  // 6) Holat sinxronizatsiyasi (animatsiyalar uchun)
  setInterval(() => {
    const isPlay = g('playPauseBtn').textContent.trim() === '⏸';
    const fp = g('fp');
    if (fp) fp.classList.toggle('playing', isPlay);
    document.body.classList.toggle('no-track', !tracks.length);
    mini.firstChild.style.width = g('progressFill').style.width || '0%';
  }, 300);
})();
