/* Music Playlist UZB: 4 til (o'zbek lotin, o'zbek kirill, rus, ingliz). Kirill lotindan avtomatik o'giriladi. */
(function () {
  // o'zbekcha|ruscha|inglizcha|(koddagi asl yozuv, boshqacha bo'lsa)
  const TABLE = `
QISH NASHRI|ЗИМНЯЯ ВЕРСИЯ|WINTER EDITION|WINTER EDITION
KUTUBXONA|БИБЛИОТЕКА|LIBRARY
Kutubxona|Библиотека|Library
Barcha qo'shiqlar|Все песни|All songs
Sevimlilar|Избранное|Favorites
Yaqinda tinglangan|Недавние|Recently played
PLEYLISTLAR|ПЛЕЙЛИСТЫ|PLAYLISTS
Pleylistlar|Плейлисты|Playlists
Sozlamalar|Настройки|Settings
Qidiruv|Поиск|Search
Qidirish|Найти|Search
Yangi pleylist|Новый плейлист|New playlist
Yangi pleylist nomi|Название нового плейлиста|New playlist name
Yangi nom|Новое название|New name
Nomini o'zgartirish|Переименовать|Rename
Yangi Yil Pleylistim|Мой новогодний плейлист|My New Year playlist
MP3 fayl yuklash|Загрузить MP3|Upload MP3
Xotirada saqlanadi|Хранится на устройстве|Saved on this device
Audio havola / YouTube|Ссылка на аудио / YouTube|Audio link / YouTube
JSON Eksport|Экспорт JSON|Export JSON
JSON Import|Импорт JSON|Import JSON
Sozlamalar va pleylistlarni saqlash|Сохранить настройки и плейлисты|Save settings and playlists
JSON fayldan yuklash|Загрузить из JSON|Load from JSON
Qo'shiq yoki ijrochi nomi bilan qidiring|Название песни или исполнитель|Search by song or artist
Til / mintaqa filtri|Фильтр языка и региона|Language and region filter
Til: Barchasi|Язык: все|Language: all
Til: O'zbekcha / UZ|Язык: узбекский / UZ|Language: Uzbek / UZ
Fon: fayldan rasm tanlash|Фон: выбрать фото из файлов|Background: choose a photo
Standart fon|Стандартный фон|Default background
Rasm saqlanmadi: xotira to'lgan|Фото не сохранено: память заполнена|Photo not saved: storage is full
Qishki fonni almashtirish|Сменить зимний фон|Change winter background
Qor rejimini almashtirish|Режим снега|Snow mode
Qor|Снег|Snow
Sokin|Тихий|Calm
Bo'ron|Метель|Storm
O'chiq|Выкл|Off
Matn|Текст|Lyrics
Taymer|Таймер|Timer
O'chirish|Удалить|Turn off / delete
Klaviatura yorliqlari|Горячие клавиши|Keyboard shortcuts
Manzara / Mini rejim|Пейзаж / мини-режим|Scenery / mini mode
To'liq ekran|Полный экран|Full screen
Qidiruv natijalari|Результаты поиска|Search results
YouTube'da ochish|Открыть в YouTube|Open in YouTube
Natija topilmadi. Nomini boshqacha yozib ko'ring|Ничего не найдено. Попробуйте другое название|No results. Try a different name
Qidirilmoqda|Идёт поиск|Searching
Qidirishda xatolik chiqdi. Internetni tekshirib, qayta urinib ko'ring|Ошибка поиска. Проверьте интернет и повторите|Search failed. Check your internet and try again
Bugungi qidiruv limiti tugadi. Ertaga yana ishlaydi. Hozircha pastdagi “YouTube'da ochish” tugmasi bilan toping, havolani “+ Audio havola” orqali qo'shing|Лимит поиска на сегодня исчерпан. Найдите через “Открыть в YouTube” и добавьте ссылку|Today's search limit is used up. Find it via “Open in YouTube” and add the link
API kalit ishlamayapti (noto'g'ri yoki cheklov xato sozlangan)|API-ключ не работает (неверный или ограничение)|API key is not working (wrong key or restriction)
TAYYOR|ГОТОВО|READY
IJRO ETILMOQDA|ИГРАЕТ|PLAYING
YUKLANMOQDA|ЗАГРУЗКА|LOADING
PAUZA|ПАУЗА|PAUSED
YOUTUBE TO'LIQ IJRO|ПОЛНАЯ ВЕРСИЯ YOUTUBE|FULL YOUTUBE PLAYBACK
YouTube To'liq Ijro|Полная версия YouTube|Full YouTube playback
HAVOLA OCHILMADI (MP3 YUKLANG)|ССЫЛКА НЕ ОТКРЫЛАСЬ (ЗАГРУЗИТЕ MP3)|LINK FAILED (UPLOAD AN MP3)
HAVOLA OCHILMADI|ССЫЛКА НЕ ОТКРЫЛАСЬ|LINK FAILED
TAYMER TUGADI|ТАЙМЕР ЗАВЕРШЁН|TIMER ENDED
Sevimli|В избранное|Favorite
Sevimlilarda|В избранном|In favorites
JONLI AUDIO SPEKTR|АУДИОСПЕКТР|LIVE AUDIO SPECTRUM
Ustunlar|Столбцы|Bars|Bars
To'lqin|Волна|Wave|Wave
Doira|Круг|Circular|Circular
Spektr|Спектр|Spectrum|Spectrum
YouTube treklar to'liq qo'yiladi • Sudrab tartiblang|Треки YouTube целиком • Перетаскивайте|YouTube tracks play in full • Drag to reorder
Tartib: Maxsus|Порядок: свой|Order: custom
Nomi bo'yicha (A–Z)|По названию (A–Z)|By title (A–Z)
Ijrochi bo'yicha|По исполнителю|By artist
Davomiyligi bo'yicha|По длительности|By duration
TREK|ТРЕК|TRACK
IJROCHI|ИСПОЛНИТЕЛЬ|ARTIST
VAQT|ВРЕМЯ|TIME
AMAL|ДЕЙСТВИЯ|ACTIONS
Audio Ekvalayzer|Эквалайзер|Equalizer
Tekis|Ровный|Flat|Flat
Chuqur bas|Глубокий бас|Deep Bass|Deep Bass
Qishki tiniqlik|Зимняя чистота|Crystal Winter|Crystal Winter
Vokal|Вокал|Vocal|Vocal
BAS (60Hz)|НЧ (60Hz)|BASS (60Hz)|BASS (60Hz)
O'RTA (1kHz)|СЧ (1kHz)|MID (1kHz)|MID (1kHz)
YUQORI (10kHz)|ВЧ (10kHz)|TREBLE (10kHz)|TREBLE (10kHz)
Qo'shiq matni|Текст песни|Song lyrics
Tahrirlash|Изменить|Edit
Saqlash|Сохранить|Save
Qo'shiq matnini yozing|Напишите текст песни|Type the lyrics
Matn kiritilmagan.~"Tahrirlash" orqali matn qo'shing|Текст не добавлен.~Нажмите «Изменить»|No lyrics yet.~Tap "Edit" to add them
Matn kiritilmagan|Текст не добавлен|No lyrics
Yashirish|Скрыть|Hide
Sudrab ko'chiring • Ikki marta bosilsa joyiga qaytadi|Перетащите • Двойной клик вернёт на место|Drag to move • Double-click to reset
Aralashtirish|Перемешать|Shuffle
Oldingi|Назад|Previous
Keyingi|Далее|Next
Ijro / Pauza|Играть / Пауза|Play / Pause
Takrorlash|Повтор|Repeat
Ijro tezligi|Скорость|Playback speed
Ovoz|Звук|Volume
Joylashuvni qaytarish|Вернуть на место|Reset position
Katta oynaga qaytish|Вернуться в полное окно|Back to full view
Katta|Развернуть|Expand
Audio havola yoki YouTube qo'shish|Добавить ссылку или YouTube|Add an audio link or YouTube
To'g'ridan-to'g'ri audio URL, YouTube havola/ID kiriting yoki bo'sh qoldirib YouTube'da qidiring|Введите ссылку на аудио или YouTube, либо оставьте пустым для поиска|Enter an audio URL or YouTube link/ID, or leave empty to search
Qo'shiq nomi|Название песни|Song title
Ijrochi nomi|Исполнитель|Artist name
Audio URL, YouTube havola/ID yoki bo'sh qoldiring|Ссылка на аудио, YouTube или пусто|Audio URL, YouTube link/ID or empty
Bekor qilish|Отмена|Cancel
Qo'shish|Добавить|Add
Keyingi / Oldingi trek|Следующий / предыдущий трек|Next / previous track
Ovozni o'chirish / yoqish|Выключить / включить звук|Mute / unmute
Pleyerni joyiga qaytarish|Вернуть плеер на место|Reset player position
Manzara rejimidan chiqish|Выйти из режима пейзажа|Exit scenery mode
Tushunarli|Понятно|Got it
Qo'shiq topilmadi. Filtrni o'zgartiring, YouTube'dan qo'shing yoki MP3 yuklang|Песен нет. Измените фильтр, добавьте из YouTube или загрузите MP3|No songs. Change the filter, add from YouTube or upload an MP3
Sozlamalar va pleylistlar muvaffaqiyatli yuklandi!|Настройки и плейлисты загружены!|Settings and playlists loaded!
JSON fayl formati noto'g'ri|Неверный формат JSON|Invalid JSON file
Mahalliy MP3 fayl|Локальный MP3|Local MP3 file
Telefondagi fayl|Файл на телефоне|File on phone
Qo'shiq tanlanmagan|Песня не выбрана|No song selected
Qidiruvdan toping yoki MP3 yuklang|Найдите в поиске или загрузите MP3|Search or upload an MP3
Yopish|Закрыть|Close
Hozir ijroda|Сейчас играет|Now playing
YouTube qo'shiqlari ekran o'chganda to'xtaydi. Fonda eshitish uchun yuqoridagi tugmalar bilan YouTube yoki Yandex Music ilovasida oching|Песни YouTube останавливаются при выключении экрана. Для фона откройте в YouTube или Yandex Music|YouTube songs stop when the screen is off. Open in YouTube or Yandex Music for background play
Bu qo'shiq ekran o'chganda ham chalaveradi|Эта песня играет и при выключенном экране|This song keeps playing with the screen off
Telefondagi qo'shiqlarni ko'rish uchun ruxsat bering|Разрешите доступ к песням на телефоне|Allow access to songs on your phone
Ruxsat berish|Дать доступ|Allow access
Telefondagi qo'shiqlar uchun bosing|Нажмите для песен с телефона|Tap for songs on your phone
Yangilash uchun bosing|Нажмите, чтобы обновить|Tap to refresh
Musiqa papkasini ulash|Подключить папку с музыкой|Connect a music folder
Yuklab olingan qo'shiqlar o'zi chiqadi|Скачанные песни появятся сами|Downloaded songs appear automatically
Ruxsatni yangilash uchun shu yerni bosing|Нажмите, чтобы обновить доступ|Tap to renew access
Ilova haqida|О приложении|About
Telefondagi musiqalar va onlayn qidiruv bitta ilovada|Музыка с телефона и онлайн-поиск в одном приложении|Phone music and online search in one app
Hisobim|Мой аккаунт|My account
Hisobga kirish|Войти в аккаунт|Sign in
Qo'shiqlaringiz saqlanib qoladi|Ваши песни сохранятся|Your songs stay saved
Parol (kamida 6 belgi)|Пароль (минимум 6 знаков)|Password (at least 6 characters)
Ro'yxatdan o'tish|Регистрация|Sign up
Kirish|Войти|Log in
Kuting|Подождите|Please wait
Emailingizni tasdiqlang, keyin “Kirish”ni bosing|Подтвердите email и нажмите «Войти»|Confirm your email, then tap "Log in"
Sevimlilar va pleylistlar bulutda saqlanadi. MP3 fayllar telefonda qoladi|Избранное и плейлисты хранятся в облаке, MP3 — на телефоне|Favorites and playlists sync to the cloud; MP3s stay on your phone
Admin panel|Админ-панель|Admin panel
Chiqish|Выйти|Log out
Yuklanmoqda|Загрузка|Loading
Hammaga e'lon yozing|Объявление для всех|Write an announcement
E'lonni yuborish|Отправить|Send announcement
Foydalanuvchilar|Пользователи|Users
Ega|Владелец|Owner
Ochish|Разблокировать|Unblock
Bloklash|Заблокировать|Block
Hisobingiz bloklangan|Ваш аккаунт заблокирован|Your account is blocked
Oxirgi o'zgarishlar bulutga saqlanmagan bo'lishi mumkin. Baribir chiqasizmi?|Последние изменения могли не сохраниться. Всё равно выйти?|Recent changes may not be saved. Log out anyway?
Qaytadan kiring|Войдите снова|Please log in again
Email yoki parol noto'g'ri|Неверный email или пароль|Invalid login credentials
Bu email ro'yxatdan o'tgan|Этот email уже зарегистрирован|User already registered
Parol kamida 6 belgi bo'lsin|Пароль — минимум 6 знаков|Password should be at least 6 characters
Internetga ulanib bo'lmadi|Нет соединения с интернетом|Failed to fetch`;
  const PATTERNS = [
    [/(\d+) ta natija/, '$1 ta natija', '$1 результатов', '$1 results'],
    [/\(keshdan\)/, '(keshdan)', '(из кэша)', '(cached)'],
    [/^(\d+) daqiqa$/, '$1 daqiqa', '$1 мин', '$1 min'],
    [/Telefondagi qo'shiqlar: (\d+)/, "Telefondagi qo'shiqlar: $1", 'Песни на телефоне: $1', 'Songs on phone: $1'],
    [/(\d+) qo'shiq • (\d+) sevimli/, "$1 qo'shiq • $2 sevimli", 'песен: $1 • избранных: $2', '$1 songs • $2 favorites'],
    [/Foydalanuvchilar: (\d+) • Bloklangan: (\d+) • Saqlangan qo'shiqlar: (\d+)/, "Foydalanuvchilar: $1 • Bloklangan: $2 • Saqlangan qo'shiqlar: $3", 'Пользователи: $1 • Заблокированы: $2 • Песни: $3', 'Users: $1 • Blocked: $2 • Saved songs: $3'],
    [/papkasi: (\d+) ta qo'shiq/, "papkasi: $1 ta qo'shiq", '— папка, песен: $1', 'folder: $1 songs'],
    [/^Versiya (.+)$/, 'Versiya $1', 'Версия $1', 'Version $1'],
    [/^Muallif: (.+)$/, 'Muallif: $1', 'Автор: $1', 'Author: $1']
  ];
  const norm = (s) => s.replace(/[‘’ʻʼ`]/g, "'");
  const pretty = (s) => s.replace(/([oOgG])'/g, '$1‘').replace(/'/g, '’');

  const LETTERS = { a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', x: 'х', y: 'й', z: 'з', "'": 'ъ' };
  const PAIRS = { sh: 'ш', ch: 'ч', yo: 'ё', yu: 'ю', ya: 'я', ye: 'е' };
  const sameCase = (src, out) => (src === src.toLowerCase() ? out : out.toUpperCase());
  function cyr(text) {
    const kept = [];
    let s = text.replace(/YouTube Music|YouTube|Yandex Music|Music UZB|UZB|MP3|JSON|URL|API|Email\b|ID|kHz|Hz|A–Z|\$\d/g, (m) => '\u0001' + (kept.push(m) - 1) + '\u0001');
    s = s.replace(/o'/g, 'ў').replace(/O'/g, 'Ў').replace(/g'/g, 'ғ').replace(/G'/g, 'Ғ');
    s = s.replace(/sh|ch|yo|yu|ya|ye/gi, (m) => sameCase(m[0], PAIRS[m.toLowerCase()]));
    s = s.replace(/(^|[^A-Za-zА-Яа-яЎўҒғЁё])([eE])/g, (m, p, e) => p + sameCase(e, 'э'));
    s = s.replace(/[a-z']/gi, (c) => sameCase(c, LETTERS[c.toLowerCase()] || c));
    return s.replace(/\u0001(\d+)\u0001/g, (m, i) => kept[+i]);
  }

  let lang = localStorage.getItem('mp_lang') || 'uz';
  const pick = (uz, ru, en) => (lang === 'ru' ? ru : lang === 'en' ? en : lang === 'cy' ? cyr(uz) : pretty(uz));
  const rows = TABLE.trim().split('\n').map((l) => l.replace(/~/g, '\n').split('|'));
  const known = new Map();
  rows.forEach((r) => [cyr(r[0]), r[1], r[2]].forEach((v) => known.set(v, r)));
  rows.forEach((r) => { known.set(r[0], r); if (r[3]) known.set(r[3], r); });

  function tr(text) {
    const m = /^([^A-Za-zА-Яа-яЎўҒғҚқҲҳЁё0-9]*)([\s\S]*?)([\s:.…✕]*)$/.exec(text);
    const core = norm(m[2]);
    const row = known.get(core) || known.get(core + '.');
    if (row) return m[1] + pick(row[0], row[1], row[2]) + m[3];
    const full = norm(text);
    let out = full;
    PATTERNS.forEach(([re, uz, ru, en]) => { out = out.replace(re, pick(uz, ru, en)); });
    return out === full ? text : out;
  }

  const skipped = (el) => !el || el.closest('[data-noi18n],script,style,textarea');
  function textNode(n) {
    if (skipped(n.parentElement) || !n.nodeValue.trim()) return;
    const now = n.nodeValue;
    if (now !== n.__out) n.__src = now;
    n.__out = tr(n.__src);
    if (n.__out !== now) n.nodeValue = n.__out;
  }
  function attrs(el) {
    if (skipped(el) && el.tagName !== 'TEXTAREA') return;
    ['placeholder', 'title', 'aria-label'].forEach((a) => {
      if (!el.hasAttribute(a)) return;
      const now = el.getAttribute(a);
      el.__a = el.__a || {};
      let r = el.__a[a];
      if (!r || now !== r.out) r = el.__a[a] = { src: now };
      r.out = tr(r.src);
      if (r.out !== now) el.setAttribute(a, r.out);
    });
  }
  function walk(node) {
    if (node.nodeType === 3) return textNode(node);
    if (node.nodeType !== 1) return;
    attrs(node);
    const w = document.createTreeWalker(node, 5);
    let n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) textNode(n); else attrs(n); }
  }

  ['alert', 'confirm', 'prompt'].forEach((name) => {
    const original = window[name].bind(window);
    window[name] = (msg, def) => original(tr(String(msg)), def);
  });

  const NAMES = [['uz', 'O‘zbekcha'], ['cy', 'Ўзбекча'], ['ru', 'Русский'], ['en', 'English']];
  const TITLE = { uz: 'Til sozlamasi', cy: 'Тил созламаси', ru: 'Язык приложения', en: 'Language' };
  const style = document.createElement('style');
  style.textContent = `
    .lang-row{width:100%;color:inherit;font-family:inherit;text-align:left}
    .lang-row .chev{margin-left:auto;font-size:22px;color:var(--text-muted)}
    .lang-list{display:flex;flex-direction:column;gap:8px}
    .lang-list button{display:flex;justify-content:space-between;align-items:center;padding:15px 16px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid var(--border-ice);color:var(--text-primary);font:600 15px var(--font,sans-serif);cursor:pointer}
    .lang-list button.on{border-color:var(--accent-ice);background:rgba(125,211,252,.16)}
    .lang-list button.on::after{content:'✓';color:var(--accent-ice)}
    body.tab-library .lang-row{display:none}`;
  document.head.appendChild(style);

  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'upload-card lang-row';
  row.setAttribute('data-noi18n', '');
  row.innerHTML = '<span class="upload-icon">🌐</span><div><strong></strong><small></small></div><span class="chev">›</span>';
  document.querySelector('.sidebar-footer').appendChild(row);
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop hidden';
  modal.setAttribute('data-noi18n', '');
  document.body.appendChild(modal);

  function paint() {
    row.querySelector('strong').textContent = TITLE[lang];
    row.querySelector('small').textContent = NAMES.find((x) => x[0] === lang)[1];
    const head = localStorage.getItem('mp_lang') ? TITLE[lang] : 'Til / Тил / Язык / Language';
    modal.innerHTML = `<div class="modal-card"><h3>${head}</h3><div class="lang-list">${NAMES.map(([k, n]) => `<button type="button" data-lang="${k}" class="${k === lang ? 'on' : ''}">${n}</button>`).join('')}</div></div>`;
    document.documentElement.lang = lang === 'cy' ? 'uz-Cyrl' : lang;
  }
  row.onclick = () => modal.classList.remove('hidden');
  modal.onclick = (e) => {
    const b = e.target.closest('[data-lang]');
    if (b) {
      lang = b.dataset.lang;
      localStorage.setItem('mp_lang', lang);
      paint();
      walk(document.body);
      modal.classList.add('hidden');
    } else if (e.target === modal && localStorage.getItem('mp_lang')) modal.classList.add('hidden');
  };
  paint();
  if (!localStorage.getItem('mp_lang')) modal.classList.remove('hidden');

  new MutationObserver((list) => list.forEach((m) => {
    if (m.type === 'childList') m.addedNodes.forEach(walk);
    else if (m.type === 'characterData') textNode(m.target);
    else attrs(m.target);
  })).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  walk(document.body);
})();
