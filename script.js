let treklar = [
    "Hans Zimmer - Time",
    "Ludovico Einaudi - Experience",
    "Daft Punk - Midnight City"
];
let joriy = 0;
let rejim = 0; // 0: Doiraviy, 1: Bitta trek, 2: Takrorlamaslik
let ijroEtilmoqda = true;
let progress = 0;

function xabarKorsat(matn) {
    document.getElementById("toastMessage").textContent = matn;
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
        listEl.innerHTML = "<li style='text-align:center; color:#71717a; padding:20px;'>Trek qo'shing</li>";
        return;
    }

    titleEl.textContent = treklar[joriy];
    counterEl.textContent = `${joriy + 1} / ${treklar.length}`;

    listEl.innerHTML = "";
    treklar.forEach((nom, idx) => {
        const li = document.createElement("li");
        li.className = "playlist-item" + (idx === joriy ? " active" : "");
        li.onclick = () => {
            joriy = idx;
            progress = 0;
            ijroEtilmoqda = true;
            xabarKorsat("Tanlandi");
            ekranniYangila();
        };

        const span = document.createElement("span");
        span.textContent = `${idx === joriy ? "▶ " : ""}${idx + 1}. ${nom}`;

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
        xabarKorsat("Nom kiriting!");
        return;
    }
    treklar.push(nom);
    if (joriy === -1) joriy = 0;
    input.value = "";
    xabarKorsat("Qo'shildi");
    ekranniYangila();
}

function trekOchir(idx) {
    treklar.splice(idx, 1);
    if (treklar.length === 0) {
        joriy = -1;
    } else if (idx < joriy) {
        joriy--;
    } else if (idx === joriy && joriy === treklar.length) {
        joriy = 0;
    }
    xabarKorsat("O'chirildi");
    ekranniYangila();
}

function keyingiTrek() {
    if (treklar.length === 0) return;
    if (rejim === 1) {
        progress = 0;
        xabarKorsat("Bitta trek takrorlanmoqda");
        return;
    }
    if (rejim === 2 && joriy === treklar.length - 1) {
        ijroEtilmoqda = false;
        xabarKorsat("Pleylist tugadi");
        ekranniYangila();
        return;
    }
    joriy = (joriy + 1) % treklar.length;
    progress = 0;
    xabarKorsat("Keyingi trek");
    ekranniYangila();
}

function oldingiTrek() {
    if (treklar.length === 0) return;
    if (rejim === 1) {
        progress = 0;
        xabarKorsat("Bitta trek takrorlanmoqda");
        return;
    }
    if (rejim === 2 && joriy === 0) {
        xabarKorsat("Bu birinchi trek");
        return;
    }
    joriy = (joriy + treklar.length - 1) % treklar.length;
    progress = 0;
    xabarKorsat("Oldingi trek");
    ekranniYangila();
}

// Fisher-Yates O(n) aralashtirish algoritmi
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
    xabarKorsat("Aralashtirildi (O(n))");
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
    if (treklar.length === 0) return;
    ijroEtilmoqda = !ijroEtilmoqda;
    ekranniYangila();
}

setInterval(() => {
    if (ijroEtilmoqda && treklar.length > 0 && joriy !== -1) {
        progress += 1;
        if (progress >= 100) {
            progress = 0;
            keyingiTrek();
        }
        document.getElementById("progressBar").style.width = progress + "%";
    }
}, 150);

ekranniYangila();
