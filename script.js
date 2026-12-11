let treklar = [];
let joriy = -1;
let rejim = 0;
let ijroEtilmoqda = false;
let qorYoniq = true;
let db = null;

const audio = document.getElementById("audioPlayer");

function bazaniOch() {
    if (!window.indexedDB) {
        ekranniYangila();
        return;
    }

    const request = indexedDB.open("MusiqaPleyerDB_v4", 1);

    request.onupgradeneeded = function(e) {
        db = e.target.result;
        if (!db.objectStoreNames.contains("treklar")) {
            db.createObjectStore("treklar", { keyPath: "id", autoIncrement: true });
        }
    };

    request.onsuccess = function(e) {
        db = e.target.result;
        bazadanYuklash();
    };

    request.onerror = function() {
        db = null;
        ekranniYangila();
    };
}

function bazadanYuklash() {
    if (!db) {
        ekranniYangila();
        return;
    }
    const tx = db.transaction("treklar", "readonly");
    const store = tx.objectStore("treklar");
    const req = store.getAll();

    req.onsuccess = function() {
        const saqlanganlar = req.result || [];
        treklar = saqlanganlar.map(function(item) {
            let url = null;
            if (item.data) {
                const blob = new Blob([item.data], { type: item.type || "audio/mpeg" });
                url = URL.createObjectURL(blob);
            }
            return { id: item.id, nom: item.nom, url: url };
        });

        if (treklar.length > 0) {
            joriy = 0;
            treknijuklashVaIjro(false);
            xabarKorsat(treklar.length + " ta qo'shiq tayyor");
        } else {
            joriy = -1;
            ekranniYangila();
        }
    };

    req.onerror = function() {
        ekranniYangila();
    };
}

function bazagaSaqlash(nom, arrayBuffer, mimeType) {
    let url = null;
    if (arrayBuffer) {
        const blob = new Blob([arrayBuffer], { type: mimeType || "audio/mpeg" });
        url = URL.createObjectURL(blob);
    }

    const yangiTrek = { id: null, nom: nom, url: url };
    treklar.push(yangiTrek);

    if (joriy === -1) {
        joriy = 0;
        treknijuklashVaIjro(true);
    } else {
        ekranniYangila();
    }

    if (db) {
        try {
            const tx = db.transaction("treklar", "readwrite");
            const store = tx.objectStore("treklar");
            const req = store.add({ nom: nom, data: arrayBuffer, type: mimeType });
            req.onsuccess = function(e) {
                yangiTrek.id = e.target.result;
            };
        } catch (err) {
            console.log("Saqlash xatosi:", err);
        }
    }
}

function bazadanOchirish(id) {
    if (!db || id === null || id === undefined) return;
    try {
        const tx = db.transaction("treklar", "readwrite");
        tx.objectStore("treklar").delete(id);
    } catch (err) {
        console.log("O'chirish xatosi:", err);
    }
}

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
        xabarKorsat("Qor yoqildi");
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
    return min + ":" + (sec < 10 ? "0" : "") + sec;
}

function treknijuklashVaIjro(avtoIjro) {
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
            audio.play().then(function() {
                ijroEtilmoqda = true;
                ekranniYangila();
            }).catch(function() {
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

function qidiruvniTozalash() {
    document.getElementById("trackInput").value = "";
    ekranniYangila();
}

function tashqiQidiruv(platforma) {
    const qidiruvMatni = document.getElementById("trackInput").value.trim();
    const sorov = qidiruvMatni || (joriy !== -1 && treklar[joriy] ? treklar[joriy].nom : "");

    if (!sorov) {
        xabarKorsat("Avval qo'shiq nomini yozing!");
        document.getElementById("trackInput").focus();
        return;
    }

    const kodlangan = encodeURIComponent(sorov);
    let havola = "";
    if (platforma === "youtube") {
        havola = "https://youtube.com" + kodlangan;
        xabarKorsat("YouTube'da ochilmoqda...");
    } else {
        havola = "https://yandex.ru" + kodlangan;
        xabarKorsat("Yandex Music'da ochilmoqda...");
    }
    window.open(havola, "_blank");
}

function ekranniYangila() {
    const titleEl = document.getElementById("currentTrackTitle");
    const counterEl = document.getElementById("trackCounter");
    const listEl = document.getElementById("playlistList");
    const playBtn = document.getElementById("playPauseBtn");
    const inputEl = document.getElementById("trackInput");
    const clearBtn = document.getElementById("clearInputBtn");
    const headingEl = document.getElementById("playlistHeading");

    const filtr = inputEl.value.trim().toLowerCase();
    clearBtn.style.display = filtr.length > 0 ? "flex" : "none";
    headingEl.textContent = filtr.length > 0 ? "🔍 Qidiruv natijalari" : "❄️ Qishki Pleylist";

    playBtn.textContent = ijroEtilmoqda ? "⏸" : "▶";

    if (treklar.length === 0 || joriy === -1) {
        titleEl.textContent = "Pleylist bo'sh";
        counterEl.textContent = "0 / 0";
        listEl.innerHTML = "<li style='text-align:center; color:#94a3b8; padding:24px;'>📁 MP3 yuklang yoki nom yozib + Qo'shish bosing 🎄</li>";
        return;
    }

    titleEl.textContent = treklar[joriy].nom;
    counterEl.textContent = (joriy + 1) + " / " + treklar.length;

    listEl.innerHTML = "";
    let topilganlarSoni = 0;

    treklar.forEach(function(trek, idx) {
        if (filtr && !trek.nom.toLowerCase().includes(filtr)) {
            return;
        }
        topilganlarSoni++;

        const li = document.createElement("li");
        li.className = "playlist-item" + (idx === joriy ? " active" : "");
        li.onclick = function() {
            joriy = idx;
            xabarKorsat("Tanlandi");
            treknijuklashVaIjro(true);
        };

        const span = document.createElement("span");
        const audioBelgi = trek.url ? " 🔊" : "";
        span.textContent = (idx === joriy ? "▶ " : "") + (idx + 1) + ". " + trek.nom + audioBelgi;

        const delBtn = document.createElement("button");
        delBtn.className = "delete-btn";
        delBtn.textContent = "✕";
        delBtn.onclick = function(e) {
            e.stopPropagation();
            trekOchir(idx);
        };

        li.appendChild(span);
        li.appendChild(delBtn);
        listEl.appendChild(li);
    });

    if (topilganlarSoni === 0 && filtr.length > 0) {
        listEl.innerHTML = "<li style='text-align:center; color:#94a3b8; padding:18px; font-size:13px;'>Pleylistda topilmadi. Yuqoridagi <b>▶ YouTube</b> yoki <b>🎵 Yandex</b> tugmasini bosing!</li>";
    }
}

function trekQosh() {
    const input = document.getElementById("trackInput");
    const nom = input.value.trim();
    if (!nom) {
        xabarKorsat("Avval qo'shiq nomini yozing!");
        input.focus();
        return;
    }
    bazagaSaqlash(nom, null, null);
    input.value = "";
    xabarKorsat("Qo'shildi ✨");
    ekranniYangila();
}

function mp3Yuklash(event) {
    const fayllar = event.target.files;
    if (!fayllar || fayllar.length === 0) return;

    xabarKorsat("Yuklanmoqda...");

    for (let i = 0; i < fayllar.length; i++) {
        const fayl = fayllar[i];
        const tozaNom = fayl.name.replace(/\.[^/.]+$/, "");
        const reader = new FileReader();

        reader.onload = function(e) {
            bazagaSaqlash(tozaNom, e.target.result, fayl.type);
            xabarKorsat("Qo'shiq qo'shildi 🎵");
        };

        reader.onerror = function() {
            xabarKorsat("Faylni o'qishda xato!");
        };

        reader.readAsArrayBuffer(fayl);
    }

    event.target.value = "";
}

function trekOchir(idx) {
    const ochirilgan = treklar[idx];
    const ochirilganJoriymi = (idx === joriy);

    bazadanOchirish(ochirilgan.id);
    if (ochirilgan.url) URL.revokeObjectURL(ochirilgan.url);
