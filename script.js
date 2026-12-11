var treklar = [];
var joriy = -1;
var rejim = 0;
var ijroEtilmoqda = false;
var qorYoniq = true;
var db = null;
var qidiruvTaymer = null;

var audio = document.getElementById("audioPlayer");
var fileInput = document.getElementById("audioFileInput");

if (fileInput) {
    fileInput.addEventListener("change", function(e) {
        var fayllar = e.target.files;
        if (!fayllar || fayllar.length === 0) return;

        xabarKorsat("Yuklanmoqda...");

        for (var i = 0; i < fayllar.length; i++) {
            (function(fayl) {
                var tozaNom = fayl.name.replace(/\.[^/.]+$/, "");
                var reader = new FileReader();

                reader.onload = function(ev) {
                    bazagaSaqlash(tozaNom, ev.target.result, fayl.type || "audio/mpeg");
                    xabarKorsat("Qo'shildi: " + tozaNom);
                };

                reader.onerror = function() {
                    xabarKorsat("Fayl o'qilmadi!");
                };

                reader.readAsArrayBuffer(fayl);
            })(fayllar[i]);
        }
        fileInput.value = "";
    });
}

function bazaniOch() {
    if (!window.indexedDB) {
        ekranniYangila();
        return;
    }

    var request = indexedDB.open("MusiqaPleyerFinalDB", 1);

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
    var tx = db.transaction("treklar", "readonly");
    var store = tx.objectStore("treklar");
    var req = store.getAll();

    req.onsuccess = function() {
        var saqlanganlar = req.result || [];
        treklar = saqlanganlar.map(function(item) {
            var url = item.remoteUrl || null;
            if (item.data) {
                var blob = new Blob([item.data], { type: item.type || "audio/mpeg" });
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

function bazagaSaqlash(nom, arrayBuffer, mimeType, remoteUrl) {
    var url = remoteUrl || null;
    if (arrayBuffer) {
        var blob = new Blob([arrayBuffer], { type: mimeType || "audio/mpeg" });
        url = URL.createObjectURL(blob);
    }

    var yangiTrek = { id: null, nom: nom, url: url };
    treklar.push(yangiTrek);

    if (joriy === -1) {
        joriy = 0;
        treknijuklashVaIjro(true);
    } else {
        ekranniYangila();
    }

    if (db) {
        try {
            var tx = db.transaction("treklar", "readwrite");
            var store = tx.objectStore("treklar");
            var req = store.add({
                nom: nom,
                data: arrayBuffer || null,
                type: mimeType || null,
                remoteUrl: remoteUrl || null
            });
            req.onsuccess = function(e) {
                yangiTrek.id = e.target.result;
            };
        } catch (err) {}
    }
}

function bazadanOchirish(id) {
    if (!db || id === null || id === undefined) return;
    try {
        var tx = db.transaction("treklar", "readwrite");
        tx.objectStore("treklar").delete(id);
    } catch (err) {}
}

function qoshiqQidirish() {
    clearTimeout(qidiruvTaymer);
    var matn = document.getElementById("trackInput").value.trim();
    var natijaList = document.getElementById("searchResults");

    if (matn.length 📁 MP3 yuklang yoki qo'shiq qidiring 🎄</li>";
        return;
    }

    titleEl.textContent = treklar[joriy].nom;
    counterEl.textContent = (joriy + 1) + " / " + treklar.length;

    listEl.innerHTML = "";
    treklar.forEach(function(trek, idx) {
        var li = document.createElement("li");
        li.className = "playlist-item" + (idx === joriy ? " active" : "");
        li.onclick = function() {
            joriy = idx;
            xabarKorsat("Tanlandi");
            treknijuklashVaIjro(true);
        };

        var span = document.createElement("span");
        var audioBelgi = trek.url ? " 🔊" : "";
        span.textContent = (idx === joriy ? "▶ " : "") + (idx + 1) + ". " + trek.nom + audioBelgi;

        var delBtn = document.createElement("button");
        delBtn.className = "delete-btn";
        delBtn.textContent = "✕";
        delBtn.onclick = function(e) {
            e.stopPropagation();
            trekOchir(idx);
        };

