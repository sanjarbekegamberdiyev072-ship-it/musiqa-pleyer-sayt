let treklar = [];
let joriy = -1;
let rejim = 0; // 0: Doiraviy, 1: Bitta trek, 2: Takrorlamaslik
let ijroEtilmoqda = false;
let qorYoniq = true;
let db = null;

const audio = document.getElementById("audioPlayer");

// --- BRAUZER XOTIRASINI (IndexedDB) OCHISH ---
function bazaniOch() {
    const request = indexedDB.open("MusiqaPleyerDB", 1);

    request.onupgradeneeded = (e) => {
        db = e.target.result;
        if (!db.objectStoreNames.contains("treklar")) {
            db.createObjectStore("treklar", { keyPath: "id", autoIncrement: true });
        }
    };

    request.onsuccess = (e) => {
        db = e.target.result;
        bazadanYuklash();
    };

    request.onerror = () => {
        xabarKorsat("Xotira ochilmadi");
        ekranniYangila();
    };
}

// Saqlangan qo'shiqlarni bazadan o'qib olish
function bazadanYuklash() {
    const tx = db.transaction("treklar", "readonly");
    const store = tx.objectStore("treklar");
    const req = store.getAll();

    req.onsuccess = () => {
        const saqlanganlar = req.result;
        treklar = saqlanganlar.map(item => ({
            id: item.id,
            nom: item.nom,
            url: item.blob ? URL.createObjectURL(item.blob) : null
        }));

        if (treklar.length > 0) {
            joriy = 0;
            treknijuklashVaIjro(false);
            xabarKorsat(`${treklar.length} ta qo'shiq yuklandi 🎵`);
        } else {
            joriy = -1;
            ekranniYangila();
        }
    };
}

// Yangi trekni bazaga saqlash
function bazagaSaqlash(nom, blob) {
    if (!db) return;
    const tx = db.transaction("treklar", "readwrite");
    const store = tx.objectStore("treklar");
    const req = store.add({ nom: nom, blob: blob });

    req.onsuccess = (e) => {
        const yangiId = e.target.result;
        const url = blob ? URL.createObjectURL(blob) : null;
        treklar.push({ id: yangiId, nom: nom, url: url });

        if (joriy === -1) {
            joriy = 0;
            treknijuklashVaIjro(true);
        } else {
            ekranniYangila();
        }
    };
}

// Trekni bazadan o'chirish
function bazadanOchirish(id) {
    if (!db || id === undefined) return;
    const tx = db.transaction("treklar", "readwrite");
    tx.objectStore("treklar").delete(id);
}

// --- QOR VA INTERFEYS ---
function qorYogdir() {
    const container = document.getElementById("snowContainer");
    const belgilar = ["❄", "❅", "❆", "•"];
    for (let i = 0; i < 38; i++) {
        const flake = document.createElement("div");
        flake.className = "snowflake";
        flake.textContent = belgilar[Math.floor(Math.random() * belgilar.length)];
        flake.style.left = Math.random() * 100 + "vw";
        flake.style.fontSize = (Math.random() * 12 + 10) + "px";
        flake.style.opacity = (Math.random() * 0.6 + 0.3).toFixed(2);
        flake.style.animationDuration = (Math.random() * 6 + 6) + "s";
        flake.style.animationDelay = (Math.random() * 5) + "s";
        container.appendChild(flake);
    }
}

function qorBoshqarish() {
    qorYoniq = !qorYoniq;
    const container = document.getElementById("snowContainer");
    const btn = document.getElementById("snowToggleBtn");
    if (qorYoniq) {
        container.classList.remove("hidden");
        btn.classList.add("active");
        btn.textContent = "❄️ Qor: Yoniq";
        xabarKorsat("Qor yoqildi ❄️");
    } else {
        container.classList.add("hidden");
        btn.classList.remove("active");
        btn.textContent = "❄️ Qor: O'chiq";
        xabarKorsat("Qor o'chirildi");
    }
}

function xabarKorsat(matn) {
    document.getElementById("toastMessage").textContent = matn;
}

function vaqtFormat(soniya) {
    if (isNaN(soniya) || soniya < 0) return "0:00";
    const min = Math.floor(soniya / 60);
    const sec = Math.floor(soniya % 60);
    return `${min}:${sec < 10 ? "0" : ""}${sec}`;
}

function treknijuklashVaIjro(avtoIjro = true) {
    if (treklar.length === 0 || joriy === -1) {
        audio.pause();
        audio.src = "";
        document.getElementById("progressBar").style.width = "0%";
        document.getElementById("currentTime").textContent = "0:00";
        document.getElementById("totalDuration").textContent = "0:00";
        ekranniYangila();
        return;
    }

    const trek = treklar[joriy];
    if (trek.url) {
        audio.src = trek.url;
        if (avtoIjro) {
            audio.play().then(() => {
                ijroEtilmoqda = true;
                ekranniYangila();
            }).catch(() => {
                ijroEtilmoqda = false;
                xabarKorsat("Ijro uchun ▶ bosing");
                ekranniYangila();
            });
        } else {
            ijroEtilmoqda = false;
        }
    } else {
        audio.pause();
        audio.src = "";
        ijroEtilmoqda = avtoIjro;
    }
    ekranniYangila();
}

function ekranniYangila() {
    const titleEl = document.getElementById("currentTrackTitle");
    const counterEl = document.getElementById("trackCounter");
    const listEl = document.getElementById("playlistList");
    const playBtn = document.getElementById("playPauseBtn");

    playBtn.textContent = ijroEtilmoqda ? "⏸" : "▶";

    if (treklar.length === 0 || joriy === -1) {
        titleEl.textContent = "Pleylist bo'sh";
        counterEl.textContent = "0 / 0";
        listEl.innerHTML = "<li style='text-align:center; color:#94a3b8; padding:24px;'>📁 MP3 tugmasini bosib o'z qo'shiqlaringizni yuklang 🎄</li>";
        return;
    }

    titleEl.textContent = treklar[joriy].nom;
    counterEl.textContent = `${joriy + 1} / ${treklar.length}`;

    listEl.innerHTML = "";
    treklar.forEach((trek, idx) => {
        const li = document.createElement("li");
        li.className = "playlist-item" + (idx === joriy ? " active" : "");
        li.onclick = () => {
            joriy = idx;
            xabarKorsat("Tanlandi ❄️");
            treknijuklashVaIjro(true);
        };

        const span = document.createElement("span");
        const audioBelgi = trek.url ? " 🔊" : "";
        span.textContent = `${idx === joriy ? "▶ " : ""}${idx + 1}. ${trek.nom}${audioBelgi}`;

        const delBtn = document.createElement("button");
        delBtn.className = "delete-btn";
        delBtn.textContent = "✕";
        delBtn.onclick = (e) => {
            e.stopPropagation();
            trekOchir(idx);
        };

        li.appendChild(span);
        li.appendChild(delBtn);
        listEl.appendChild(li);
    });
}

function trekQosh() {
    const input = document.getElementById("trackInput");
    const nom = input.value.trim();
    if (!nom) {
        xabarKorsat("Avval qo'shiq nomini yozing!");
        return;
    }
    bazagaSaqlash(nom, null);
    input.value = "";
    xabarKorsat("Saqlandi ✨");
}

function mp3Yuklash(event) {
    const fayllar = event.target.files;
    if (!fayllar || fayllar.length === 0) return;

    for (let i = 0; i < fayllar.length; i++) {
        const fayl = fayllar[i];
        const tozaNom = fayl.name.replace(/\.[^/.]+$/, "");
        bazagaSaqlash(tozaNom, fayl);
    }

    xabarKorsat(`${fayllar.length} ta MP3 saqlandi 🎵`);
    event.target.value = "";
}

function trekOchir(idx) {
    const ochirilgan = treklar[idx];
    const ochirilganJoriymi = (idx === joriy);

    bazadanOchirish(ochirilgan.id);
    if (ochirilgan.url) URL.revokeObjectURL(ochirilgan.url);
    treklar.splice(idx, 1);

    if (treklar.length === 0) {
        joriy = -1;
        treknijuklashVaIjro(false);
    } else {
        if (idx < joriy) joriy--;
        else if (idx === joriy && joriy === treklar.length) joriy = 0;

        if (ochirilganJoriymi) treknijuklashVaIjro(ijroEtilmoqda);
        else ekranniYangila();
    }
    xabarKorsat("O'chirildi");
}

function keyingiTrek() {
    if (treklar.length === 0) return;
    if (rejim === 1) {
        audio.currentTime = 0;
        if (treklar[joriy].url) audio.play();
        xabarKorsat("Bitta trek takrorlanmoqda");
        return;
    }
    if (rejim === 2 && joriy === treklar.length - 1) {
        ijroEtilmoqda = false;
        audio.pause();
        xabarKorsat("Pleylist tugadi");
        ekranniYangila();
        return;
    }
    joriy = (joriy + 1) % treklar.length;
    xabarKorsat("Keyingi trek");
    treknijuklashVaIjro(true);
}

function oldingiTrek() {
    if (treklar.length === 0) return;
    if (rejim === 1) {
        audio.currentTime = 0;
        if (treklar[joriy].url) audio.play();
        xabarKorsat("Bitta trek takrorlanmoqda");
        return;
    }
    if (rejim === 2 && joriy === 0) {
        xabarKorsat("Bu birinchi trek");
        return;
    }
    joriy = (joriy + treklar.length - 1) % treklar.length;
    xabarKorsat("Oldingi trek");
    treknijuklashVaIjro(true);
}

function aralashtir() {
    if (treklar.length < 2) {
        xabarKorsat("Kamida 2 ta trek kerak");
        return;
    }
    for (let i = treklar.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [treklar[i], treklar[j]] = [treklar[j], treklar[i]];
        if (joriy === i) joriy = j;
        else if (joriy === j) joriy = i;
    }
    xabarKorsat("Aralashtirildi ❄️");
    ekranniYangila();
}

function rejimOzgartir(yangiRejim) {
    rejim = yangiRejim;
    document.querySelectorAll(".mode-btn").forEach((btn, i) => {
        btn.classList.toggle("active", i === rejim);
    });
    const nomlar = ["Doiraviy", "Bitta trek", "Takrorlamaslik"];
    xabarKorsat(`Rejim: ${nomlar[rejim]}`);
}

function ijroHolati() {
    if (treklar.length === 0 || joriy === -1) return;
    if (ijroEtilmoqda) {
        audio.pause();
        ijroEtilmoqda = false;
    } else {
        if (treklar[joriy].url) {
            if (!audio.src) audio.src = treklar[joriy].url;
            audio.play();
        }
        ijroEtilmoqda = true;
    }
    ekranniYangila();
}

function vaqtniOtkazish(event) {
    if (!audio.duration) return;
