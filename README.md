# ❄️ Musiqa Pleyer Pleylisti — Winter Edition 2027

Doiraviy pleylist tuzilmasi va **Fisher-Yates** aralashtirish algoritmi asosida yaratilgan, **Apple Music / Glassmorphism** uslubidagi interaktiv veb-pleyer.

🔗 **Jonli saytni ochish:** [https://github.io](https://github.com/sanjarbekegamberdiyev072-ship-it/musiqa-pleyer-sayt/tree/main)

---

## ✨ Asosiy imkoniyatlar

* **Haqiqiy Audio (MP3) ijrosi:** Qurilmadan istalgan audio fayllarni (`📁 MP3`) yuklash, tinglash va progress-bar orqali vaqtni boshqarish.
* **Doiraviy navigatsiya:** `(joriy + 1) % n` va `(joriy + n - 1) % n` formulalari yordamida oxirgi trekdan keyin avtomatik birinchi trekka o'tish.
* **3 xil ijro rejimi:**
  * 🔁 **Doiraviy:** Barcha treklarni aylana bo'ylab ijro etadi.
  * 🔂 **Bitta trek:** Tanlangan bitta trekni qayta-qayta takrorlaydi.
  * ⏹ **Takrorlamaslik:** Oxirgi trek tugagach ijroni to'xtatadi.
* **Aqlli aralashtirish (Shuffle):** **Fisher-Yates** algoritmi yordamida treklarni O(n) vaqt murakkabligida tasodifiy tartiblaydi va joriy trek indeksini saqlab qoladi.
* **Qishki interaktiv dizayn:** Shaffof Glassmorphism interfeys va bir tugma bilan yoqib-o'chiriladigan jonli qor animatsiyasi (`❄️ Qor: Yoniq/O'chiq`).

---

## 🛠 Texnologiyalar va Algoritmlar

| Komponent | Texnologiya / Algoritm | Murakkablik |
| :--- | :--- | :--- |
| **Interfeys tuzilishi** | HTML5 + Web Audio API (`<audio>`) | — |
| **Dizayn va animatsiya** | CSS3 (Glassmorphism, Backdrop-filter, Keyframes) | — |
| **Mantiq va algoritmlar** | JavaScript (ES6+) | — |
| **Aralashtirish (Shuffle)** | Fisher-Yates algoritmi | O(n) |
| **Keyingi / Oldingi trek** | Modul arifmetikasi (`%`) | O(1) |

---

## 📂 Loyiha tuzilishi

```text
musiqa-pleyer-sayt/
├── index.html   # Asosiy sahifa tuzilishi va boshqaruv elementlari
├── style.css    # Apple Music / Glassmorphism qishki dizayni
├── script.js    # Audio pleyer, rejimlar va Fisher-Yates algoritmi
└── README.md    # Loyiha hujjati
```
