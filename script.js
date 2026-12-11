let treklar = [
    { nom: "Jingle Bells (Qishki ohang) ❄️", url: "https://google.com" },
    { nom: "Deck the Halls (Yangi yil) 🎄", url: "https://google.com" },
    { nom: "We Wish You a Merry Christmas ✨", url: "https://google.com" }
];

let joriy = 0;
let rejim = 0; // 0: Doiraviy, 1: Bitta trek, 2: Takrorlamaslik
let ijroEtilmoqda = false;
let qorYoniq = true;

const audio = document.getElementById("audioPlayer");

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
        listEl.innerHTML = "<li style='text-align:center; color:#94a3b8; padding:20px;'>Qo'shiq yozing yoki 📁 MP3 yuklang 🎄</li>";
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

// Matn yozib qo'shiq qo'shish
function trekQosh() {
    const input = document.getElementById("trackInput");
    const nom = input.value.trim();
    if (!nom) {
        xabarKorsat("Avval qo'shiq nomini yozing!");
        return;
    }
    treklar.push({ nom: nom, url: null });
    input.value = "";
    if (joriy === -1) {
        joriy = 0;
        treknijuklashVaIjro(true);
    } else {
        ekranniYangila();
    }
    xabarKorsat("Qo'shildi ✨");
}

// Kompyuterdan haqiqiy MP3/audio fayllarni yuklash
function mp3Yuklash(event) {
    const fayllar = event.target.files;
    if (!fayllar || fayllar.length === 0) return;

    const yangiBoshlash = (joriy === -1);
    for (let i = 0; i < fayllar.length; i++) {
        const fayl = fayllar[i];
        const tozaNom = fayl.name.replace(/\.[^/.]+$/, ""); // .mp3 kengaytmasini olib tashlash
        const faylUrl = URL.createObjectURL(fayl);
        treklar.push({ nom: tozaNom, url: faylUrl });
    }

    if (yangiBoshlash) {
        joriy = 0;
        treknijuklashVaIjro(true);
    } else {
        ekranniYangila();
    }
    xabarKorsat(`${fayllar.length} ta audio qo'shildi 🎵`);
    event.target.value = "";
}

function trekOchir(idx) {
    const ochirilganJoriymi = (idx === joriy);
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
    const rect = document.getElementById("progressContainer").getBoundingClientRect();
    const foiz = (event.clientX - rect.left) / rect.width;
    audio.currentTime = foiz * audio.duration;
}

audio.addEventListener("timeupdate", () => {
    if (audio.duration) {
        const foiz = (audio.currentTime / audio.duration) * 100;
        document.getElementById("progressBar").style.width = foiz + "%";
        document.getElementById("currentTime").textContent = vaqtFormat(audio.currentTime);
        document.getElementById("totalDuration").textContent = vaqtFormat(audio.duration);
    }
});

audio.addEventListener("ended", () => {
    keyingiTrek();
});

qorYogdir();
treknijuklashVaIjro(false);
