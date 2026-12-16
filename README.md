# ❄️ Musiqa Pleyer Pleylisti — Winter Edition 2027

Doiraviy pleylist tuzilmasi va **Fisher-Yates** aralashtirish algoritmi asosida yaratilgan, **Apple Music / Glassmorphism** uslubidagi interaktiv veb-pleyer.

**Aetheris Audio (Premium Winter Edition)** — qishki atmosfera, jonli audio vizualizator, ekvalayzer, pleylist boshqaruvi va onlayn qidiruv imkoniyatlariga ega zamonaviy web audio pleyer.

🔗 **Jonli saytni ochish:** [Ko'k havola ustiga bosing!](https://sanjarbekegamberdiyev072-ship-it.github.io/musiqa-pleyer-sayt/)

## Asosiy imkoniyatlar

- **Ijro boshqaruvi:** Play/Pause, oldingi/keyingi trek, aralashtirish (`Shuffle`), takrorlash (`Repeat All / One / None`), ijro tezligini o'zgartirish (`0.75x` – `1.5x`), ovoz boshqaruvi va vaqt o'tkazish (`seek`).
- **Kutubxona va pleylistlar:**
  - *Barcha qo'shiqlar*, *Sevimlilar* va *Yaqinda tinglanganlar* bo'limlari.
  - Maxsus pleylistlar yaratish, nomini o'zgartirish va o'chirish.
  - Treklar ro'yxatini sudrab tartiblash (`Drag & Drop`), saralash (nomi, ijrochi, davomiyligi) va filtrlash (*Barchasi*, *O‘zbekcha / UZ*, *Faqat pleylistim*).
- **Audio manbalar va qidiruv:**
  - Qurilmadan bir yoki bir nechta MP3/audio fayl yuklash (`IndexedDB` va `localStorage` orqali saqlash).
  - To'g'ridan-to'g'ri audio havola qo'shish yoki YouTube'da qidirish.
  - **iTunes** va **Deezer** API'lari orqali onlayn trek qidirish va pleylistga qo'shish.
- **Audio vizualizator va ekvalayzer:**
  - Web Audio API asosida jonli spektr: **Bars**, **Wave**, **Circular** va **Spectrum** rejimlari.
  - **Bass (60Hz)**, **Mid (1kHz)**, **Treble (10kHz)** sozlamalari va tayyor presetlar (*Flat*, *Deep Bass*, *Crystal Winter*, *Vocal*).
- **Qishki muhit va qulayliklar:**
  - Canvas orqali qor yog'ish animatsiyasi (*Sokin*, *Bo‘ron*, *O‘chiq*) va fon rasmini almashtirish.
  - Uyqu taymeri (`15`, `30`, `45`, `60` daqiqa), to'liq ekran rejimi, manzara (`Scenery`) rejimi va sudrab ko'chiriladigan pleyer paneli.
  - Har bir qo'shiq uchun matnni ko'rish va tahrirlash.
  - Sozlamalar, pleylistlar va matnlarni **JSON** formatida eksport va import qilish.

## Ishlatilgan texnologiyalar

- **HTML5** (`<audio>`, `<canvas>`, `IndexedDB`, `localStorage`, Fullscreen API)
- **CSS3** (Glassmorphism, CSS variables, Grid/Flexbox, responsive layout)
- **JavaScript (ES6+)** (Web Audio API: `AudioContext`, `BiquadFilterNode`, `AnalyserNode`, Fetch / JSONP)

## Ishga tushirish

Loyiha statik web ilova bo'lib, murakkab build bosqichini talab qilmaydi:

1. Loyiha fayllarini yuklab oling yoki repozitoriyani klonlang:
   ```bash
   git clone <repository-url>
   cd <project-folder>
