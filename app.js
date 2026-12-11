var tracks = [], cur = -1, mode = 0, playing = false, snowOn = true, db = null, sTimer = null, sResults = [];
var aud = document.getElementById("aud");
var msg = function(t) { document.getElementById("msg").textContent = t; };

var req = indexedDB.open("PleyerDB_2027", 1);
req.onupgradeneeded = function(e) { e.target.result.createObjectStore("songs", { keyPath: "id", autoIncrement: true }); };
req.onsuccess = function(e) {
    db = e.target.result;
    db.transaction("songs", "readonly").objectStore("songs").getAll().onsuccess = function(ev) {
        tracks = (ev.target.result || []).map(function(r) {
            return { id: r.id, name: r.name, url: r.file ? URL.createObjectURL(r.file) : (r.remoteUrl || null) };
        });
        if (tracks.length) { cur = 0; load(false); msg(tracks.length + " ta qo'shiq saqlangan"); }
        else render();
    };
};
req.onerror = render;

function saveItem(name, file, remoteUrl) {
    var url = file ? URL.createObjectURL(file) : (remoteUrl || null);
    var item = { id: null, name: name, url: url };
    tracks.push(item);
    if (cur === -1) { cur = 0; load(true); } else render();
    if (db) {
        db.transaction("songs", "readwrite").objectStore("songs").add({ name: name, file: file || null, remoteUrl: remoteUrl || null }).onsuccess = function(e) {
            item.id = e.target.result;
        };
    }
}

function uploadFiles(inp) {
    var files = inp.files;
    if (!files || !files.length) return;
    for (var i = 0; i !== files.length; i++) saveItem(files[i].name.replace(/\.[^/.]+$/, ""), files[i], null);
    msg(files.length + " ta MP3 saqlandi 🎵");
    inp.value = "";
}

function onDeezerData(res) {
    var sList = document.getElementById("sList");
    var q = document.getElementById("inp").value.trim().toLowerCase();
    sResults = [];

    if (!res || !res.data || res.data.length === 0) {
        sList.innerHTML = "";
        msg("Topilmadi, + Qo'shish bosing");
        return;
    }

    // 1. Begona qo'shiqlarni olib tashlash (faqat ijrochi yoki trek nomida qidirilgan so'z borlarini qoldirish)
    var moslar = res.data.filter(function(x) {
        var artist = (x.artist && x.artist.name) ? x.artist.name.toLowerCase() : "";
        var title = x.title ? x.title.toLowerCase() : "";
        return artist.indexOf(q) !== -1 || title.indexOf(q) !== -1;
    });

    // 2. Ijrochi ismi aynan qidirilgan so'zga mos keladiganlarini eng yuqoriga chiqarish
    moslar.sort(function(a, b) {
        var artA = a.artist.name.toLowerCase();
        var artB = b.artist.name.toLowerCase();
        var aExact = (artA === q || artA.indexOf(q) === 0) ? 1 : 0;
        var bExact = (artB === q || artB.indexOf(q) === 0) ? 1 : 0;
        return bExact - aExact;
    });

    if (moslar.length === 0) {
        sList.innerHTML = "";
        msg("Aniq moslik topilmadi");
        return;
    }

    msg(moslar.length + " ta aniq qo'shiq topildi 🎵");
    sResults = moslar.map(function(x) {
        return { name: x.artist.name + " - " + x.title, url: x.preview };
    });

    sList.innerHTML = sResults.map(function(item, idx) {
        return "<li class='playlist-item' style='background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.3);'>" +
               "<span style='max-width:220px;'>🎵 " + item.name + "</span>" +
               "<div style='display:flex;gap:5px;'>" +
               "<button class='add-btn' style='padding:4px 9px;background:#0284c7;' onclick='previewSong(" + idx + ")'>▶</button>" +
               "<button class='add-btn' style='padding:4px 9px;' onclick='addFound(" + idx + ")'>+ Qo'shish</button>" +
               "</div></li>";
    }).join("");
}



function searchOnline() {
    clearTimeout(sTimer);
    var q = document.getElementById("inp").value.trim();
    var sList = document.getElementById("sList");
    if (q.length === 0 || q.length === 1) { sList.innerHTML = ""; sResults = []; return; }
    msg("Qidirilmoqda...");
    sTimer = setTimeout(function() {
        var old = document.getElementById("dzScript");
        if (old) old.remove();
        var sc = document.createElement("script");
        sc.id = "dzScript";
        var domain = ["api", "deezer", "com"].join(".");
        sc.src = "https://" + domain + "/search?q=" + encodeURIComponent(q) + "&limit=35&output=jsonp&callback=onDeezerData";
        document.body.appendChild(sc);
    }, 350);
}

function previewSong(idx) {
    var item = sResults[idx];
    if (!item || !item.url) return;
    aud.src = item.url; aud.play(); playing = true;
    document.getElementById("title").textContent = "Eshitilmoqda: " + item.name;
    document.getElementById("playBtn").textContent = "⏸";
    msg("Yoqsa + Qo'shish bosing 🎵");
}

function addFound(idx) {
    var item = sResults[idx];
    if (!item) return;
    saveItem(item.name, null, item.url);
    document.getElementById("inp").value = "";
    document.getElementById("sList").innerHTML = "";
    sResults = [];
    msg("Pleylistga saqlandi ✨");
}

function addText() {
    var inp = document.getElementById("inp"), v = inp.value.trim();
    if (!v) return msg("Nom yozing!");
    if (sResults.length !== 0) return addFound(0);
    saveItem(v, null, null); inp.value = ""; msg("Saqlandi ✨");
}

function render() {
    var list = document.getElementById("list");
    document.getElementById("playBtn").textContent = playing ? "⏸" : "▶";
    if (!tracks.length || cur === -1) {
        document.getElementById("title").textContent = "Pleylist bo'sh";
        document.getElementById("cnt").textContent = "0 / 0";
        list.innerHTML = "<li style='text-align:center;color:#94a3b8;padding:20px;'>Qo'shiq qidiring yoki 📁 MP3 yuklang 🎄</li>";
        return;
    }
    document.getElementById("title").textContent = tracks[cur].name;
    document.getElementById("cnt").textContent = (cur + 1) + " / " + tracks.length;
    list.innerHTML = tracks.map(function(t, i) {
        return "<li class='playlist-item" + (i === cur ? " active" : "") + "' onclick='pick(" + i + ")'>" +
               "<span>" + (i === cur ? "▶ " : "") + (i + 1) + ". " + t.name + (t.url ? " 🔊" : "") + "</span>" +
               "<button class='delete-btn' onclick='del(event," + i + ")'>✕</button></li>";
    }).join("");
}

function pick(i) { cur = i; load(true); }
function del(e, i) {
    e.stopPropagation();
    var isCur = (i === cur), id = tracks[i].id;
    if (db && id !== null) db.transaction("songs", "readwrite").objectStore("songs").delete(id);
    tracks.splice(i, 1);
    if (!tracks.length) { cur = -1; load(false); }
    else { if (i !== cur && cur === tracks.length) cur = 0; isCur ? load(playing) : render(); }
    msg("O'chirildi");
}

function load(auto) {
    if (!tracks.length || cur === -1) { aud.pause(); aud.src = ""; document.getElementById("pBar").style.width = "0%"; return render(); }
    if (tracks[cur].url) {
        aud.src = tracks[cur].url;
        if (auto) aud.play().then(function() { playing = true; render(); }).catch(function() { playing = false; render(); });
        else playing = false;
    } else { aud.pause(); aud.src = ""; playing = auto; }
    render();
}

function next() {
    if (!tracks.length) return;
    if (mode === 1) { aud.currentTime = 0; if (tracks[cur].url) aud.play(); return; }
    if (mode === 2 && cur === tracks.length - 1) { playing = false; aud.pause(); return render(); }
    cur = (cur + 1) % tracks.length; load(true);
}

function prev() {
    if (!tracks.length) return;
    if (mode === 1) { aud.currentTime = 0; if (tracks[cur].url) aud.play(); return; }
    if (mode === 2 && cur === 0) return;
    cur = (cur + tracks.length - 1) % tracks.length; load(true);
}

function shuffle() {
    if (tracks.length === 0 || tracks.length === 1) return;
    for (var i = tracks.length - 1; i !== 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = tracks[i]; tracks[i] = tracks[j]; tracks[j] = tmp;
        if (cur === i) cur = j; else if (cur === j) cur = i;
    }
    msg("Aralashtirildi"); render();
}

function setMode(m) { mode = m; for (var i = 0; i !== 3; i++) document.getElementById("m" + i).classList.toggle("active", i === m); }
function togglePlay() {
    if (!tracks.length || cur === -1) return;
    if (playing) { aud.pause(); playing = false; } else { if (tracks[cur].url) aud.play(); playing = true; }
    render();
}

function fmt(s) { return isNaN(s) ? "0:00" : Math.floor(s / 60) + ":" + (Math.floor(s % 60) < 10 ? "0" : "") + Math.floor(s % 60); }
function seek(e) { if (aud.duration) aud.currentTime = ((e.clientX - document.getElementById("pBox").getBoundingClientRect().left) / document.getElementById("pBox").offsetWidth) * aud.duration; }
function qorToggle() {
    snowOn = !snowOn; document.getElementById("snow").classList.toggle("hidden", !snowOn);
    var b = document.getElementById("snowBtn"); b.classList.toggle("active", snowOn); b.textContent = snowOn ? "❄️ Qor: Yoniq" : "❄️ Qor: O'chiq";
}

aud.ontimeupdate = function() {
    if (aud.duration) {
        document.getElementById("pBar").style.width = ((aud.currentTime / aud.duration) * 100) + "%";
        document.getElementById("tCur").textContent = fmt(aud.currentTime);
        document.getElementById("tDur").textContent = fmt(aud.duration);
    }
};
aud.onended = next;

for (var i = 0; i !== 35; i++) {
    var f = document.createElement("div"); f.className = "snowflake"; f.textContent = ["❄", "❅", "❆", "•"][i % 4];
    f.style.left = Math.random() * 100 + "vw"; f.style.fontSize = (Math.random() * 12 + 10) + "px";
    f.style.opacity = "0.6"; f.style.animationDuration = (Math.random() * 6 + 6) + "s";
    document.getElementById("snow").appendChild(f);
}
render();
