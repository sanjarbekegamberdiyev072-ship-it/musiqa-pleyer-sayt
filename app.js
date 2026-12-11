var tracks = [], cur = -1, mode = 0, playing = false, snowOn = true, db = null, sTimer = null, sResults = [], rawPool = [];
var aud = document.getElementById("aud");
var ytPlayer = null, ytReady = false, activeType = "none";
var msg = function(t) { document.getElementById("msg").textContent = t; };

function onYouTubeIframeAPIReady() {
    ytPlayer = new YT.Player("ytPlayer", {
        height: "1", width: "1",
        playerVars: { autoplay: 0, controls: 0, playsinline: 1 },
        events: {
            onReady: function() { ytReady = true; },
            onStateChange: function(e) {
                if (e.data === 0) next();
                if (e.data === 1) { playing = true; render(); }
                if (e.data === 2) { playing = false; render(); }
            }
        }
    });
}

var req = indexedDB.open("PleyerDB_2027", 1);
req.onupgradeneeded = function(e) { e.target.result.createObjectStore("songs", { keyPath: "id", autoIncrement: true }); };
req.onsuccess = function(e) {
    db = e.target.result;
    db.transaction("songs", "readonly").objectStore("songs").getAll().onsuccess = function(ev) {
        tracks = (ev.target.result || []).map(function(r) {
            return { id: r.id, name: r.name, url: r.file ? URL.createObjectURL(r.file) : (r.remoteUrl || null), ytId: r.ytId || null };
        });
        if (tracks.length) { cur = 0; load(false); msg(tracks.length + " ta qo'shiq saqlangan"); }
        else render();
    };
};
req.onerror = render;

function saveItem(name, file, remoteUrl, ytId) {
    var url = file ? URL.createObjectURL(file) : (remoteUrl || null);
    var item = { id: null, name: name, url: url, ytId: ytId || null };
    tracks.push(item);
    if (cur === -1) { cur = 0; load(true); } else render();
    if (db) {
        db.transaction("songs", "readwrite").objectStore("songs").add({
            name: name, file: file || null, remoteUrl: remoteUrl || null, ytId: ytId || null
        }).onsuccess = function(e) { item.id = e.target.result; };
    }
}

function uploadFiles(inp) {
    var files = inp.files;
    if (!files || !files.length) return;
    for (var i = 0; i !== files.length; i++) saveItem(files[i].name.replace(/\.[^/.]+$/, ""), files[i], null, null);
    msg(files.length + " ta MP3 saqlandi 🎵");
    inp.value = "";
}

function renderMerged() {
    var sList = document.getElementById("sList");
    var q = document.getElementById("inp").value.trim().toLowerCase();
    sResults = [];
    if (!q || q.length === 1) { sList.innerHTML = ""; return; }

    var seen = {};
    var moslar = rawPool.filter(function(item) {
        var k = item.name.toLowerCase().trim();
        if (seen[k]) return false;
        seen[k] = true;
        return k.indexOf(q) !== -1;
    });

    moslar.sort(function(a, b) {
        var aSt = a.name.toLowerCase().indexOf(q) === 0 ? 1 : 0;
        var bSt = b.name.toLowerCase().indexOf(q) === 0 ? 1 : 0;
        return bSt - aSt;
    });

    if (!moslar.length) { sList.innerHTML = ""; msg("Topilmadi, + Qo'shish bosing"); return; }
    msg(moslar.length + " ta qo'shiq topildi 🎵");
    sResults = moslar;

    sList.innerHTML = sResults.map(function(item, idx) {
        var tag = item.ytId ? "🎬 " : "🎵 ";
        return "<li class='playlist-item' style='background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.3);'>" +
               "<span style='max-width:220px;'>" + tag + item.name + "</span>" +
               "<div style='display:flex;gap:5px;'>" +
               "<button class='add-btn' style='padding:4px 9px;background:#0284c7;' onclick='previewSong(" + idx + ")'>▶</button>" +
               "<button class='add-btn' style='padding:4px 9px;' onclick='addFound(" + idx + ")'>+ Qo'shish</button>" +
               "</div></li>";
    }).join("");
}

function onDeezerData(res) {
    if (res && res.data) {
        res.data.forEach(function(x) {
            if (x.preview) rawPool.push({ name: x.artist.name + " - " + x.title, url: x.preview, ytId: null });
        });
        renderMerged();
    }
}

function searchInvidious(q, idx) {
    var hosts = [
        ["inv", "nadeko", "net"].join("."),
        ["invidious", "nerdvpn", "de"].join("."),
        ["yt", "artemislena", "eu"].join("."),
        ["invidious", "f5", "si"].join(".")
    ];
    if (idx === hosts.length) return;
    fetch("https://" + hosts[idx] + "/api/v1/search?q=" + encodeURIComponent(q) + "&type=video")
        .then(function(r) { return r.json(); })
        .then(function(arr) {
            if (!arr || !arr.length) return searchInvidious(q, idx + 1);
            arr.slice(0, 15).forEach(function(v) {
                if (v.videoId && v.title) {
                    var full = (v.author ? v.author + " - " : "") + v.title;
                    rawPool.push({ name: full, url: null, ytId: v.videoId });
                }
            });
            renderMerged();
        })
        .catch(function() { searchInvidious(q, idx + 1); });
}

function searchOnline() {
    clearTimeout(sTimer);
    var q = document.getElementById("inp").value.trim();
    var sList = document.getElementById("sList");
    if (q.length === 0 || q.length === 1) { sList.innerHTML = ""; sResults = []; rawPool = []; return; }

    msg("YouTube'dan qidirilmoqda...");
    sTimer = setTimeout(function() {
        rawPool = [];
        searchInvidious(q, 0);

        var old = document.getElementById("dzScript");
        if (old) old.remove();
        var sc = document.createElement("script");
        sc.id = "dzScript";
        sc.src = "https://" + ["api", "deezer", "com"].join(".") + "/search?q=" + encodeURIComponent(q) + "&limit=15&output=jsonp&callback=onDeezerData";
        document.body.appendChild(sc);
    }, 450);
}

function stopAll() {
    aud.pause();
    if (ytReady && ytPlayer && ytPlayer.pauseVideo) ytPlayer.pauseVideo();
}

function previewSong(idx) {
    var item = sResults[idx];
    if (!item) return;
    stopAll();
    if (item.ytId && ytReady) {
        activeType = "yt";
        ytPlayer.loadVideoById(item.ytId);
        playing = true;
    } else if (item.url) {
        activeType = "audio";
        aud.src = item.url;
        aud.play();
        playing = true;
    }
    document.getElementById("title").textContent = "Eshitilmoqda: " + item.name;
    document.getElementById("playBtn").textContent = "⏸";
    msg("Yoqsa + Qo'shish bosing 🎵");
}

function addFound(idx) {
    var item = sResults[idx];
    if (!item) return;
    saveItem(item.name, null, item.url, item.ytId);
    document.getElementById("inp").value = "";
    document.getElementById("sList").innerHTML = "";
    sResults = [];
    msg("Pleylistga saqlandi ✨");
}

function addText() {
    var inp = document.getElementById("inp"), v = inp.value.trim();
    if (!v) return msg("Nom yozing!");
    if (sResults.length !== 0) return addFound(0);
    saveItem(v, null, null, null); inp.value = ""; msg("Saqlandi ✨");
}

function render() {
    var list = document.getElementById("list");
    document.getElementById("playBtn").textContent = playing ? "⏸" : "▶";
    if (!tracks.length || cur === -1) {
        document.getElementById("title").textContent = "Pleylist bo'sh";
        document.getElementById("cnt").textContent = "0 / 0";
        list.innerHTML = "<li style='text-align:center;color:#94a3b8;padding:20px;'>YouTube'dan qidiring yoki 📁 MP3 yuklang 🎄</li>";
        return;
    }
    document.getElementById("title").textContent = tracks[cur].name;
    document.getElementById("cnt").textContent = (cur + 1) + " / " + tracks.length;
    list.innerHTML = tracks.map(function(t, i) {
        var icon = (t.url || t.ytId) ? " 🔊" : "";
        return "<li class='playlist-item" + (i === cur ? " active" : "") + "' onclick='pick(" + i + ")'>" +
               "<span>" + (i === cur ? "▶ " : "") + (i + 1) + ". " + t.name + icon + "</span>" +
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
    stopAll();
    if (!tracks.length || cur === -1) { activeType = "none"; document.getElementById("pBar").style.width = "0%"; return render(); }
    var t = tracks[cur];
    if (t.ytId && ytReady) {
        activeType = "yt";
        if (auto) { ytPlayer.loadVideoById(t.ytId); playing = true; }
        else { ytPlayer.cueVideoById(t.ytId); playing = false; }
    } else if (t.url) {
        activeType = "audio"; aud.src = t.url;
        if (auto) aud.play().then(function() { playing = true; render(); }).catch(function() { playing = false; render(); });
        else playing = false;
    } else { activeType = "none"; playing = auto; }
    render();
}

function next() {
    if (!tracks.length) return;
    if (mode === 1) { seekToPercent(0); if (activeType === "yt") ytPlayer.playVideo(); else if (activeType === "audio") aud.play(); return; }
    if (mode === 2 && cur === tracks.length - 1) { playing = false; stopAll(); return render(); }
    cur = (cur + 1) % tracks.length; load(true);
}

function prev() {
    if (!tracks.length) return;
    if (mode === 1) { seekToPercent(0); if (activeType === "yt") ytPlayer.playVideo(); else if (activeType === "audio") aud.play(); return; }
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

function setMode(m) {
    mode = m;
    for (var i = 0; i !== 3; i++) document.getElementById("m" + i).classList.toggle("active", i === m);
}

function togglePlay() {
    if (!tracks.length || cur === -1) return;
    if (playing) { stopAll(); playing = false; }
    else {
        if (activeType === "yt" && ytReady) ytPlayer.playVideo();
        else if (activeType === "audio") aud.play();
        playing = true;
    }
    render();
}

function fmt(s) {
    return isNaN(s) ? "0:00" : Math.floor(s / 60) + ":" + (Math.floor(s % 60) < 10 ? "0" : "") + Math.floor(s % 60);
}

function seekToPercent(p) {
    if (activeType === "audio" && aud.duration) aud.currentTime = p * aud.duration;
    if (activeType === "yt" && ytReady && ytPlayer.getDuration) ytPlayer.seekTo(p * ytPlayer.getDuration(), true);
}

function seek(e) {
    var box = document.getElementById("pBox");
    seekToPercent((e.clientX - box.getBoundingClientRect().left) / box.offsetWidth);
}

function qorToggle() {
    snowOn = !snowOn;
    document.getElementById("snow").classList.toggle("hidden", !snowOn);
    var b = document.getElementById("snowBtn");
    b.classList.toggle("active", snowOn);
    b.textContent = snowOn ? "❄️ Qor: Yoniq" : "❄️ Qor: O'chiq";
}

setInterval(function() {
    if (activeType === "audio" && aud.duration) {
        document.getElementById("pBar").style.width = ((aud.currentTime / aud.duration) * 100) + "%";
        document.getElementById("tCur").textContent = fmt(aud.currentTime);
        document.getElementById("tDur").textContent = fmt(aud.duration);
    } else if (activeType === "yt" && ytReady && ytPlayer && ytPlayer.getCurrentTime) {
        var d = ytPlayer.getDuration(), c = ytPlayer.getCurrentTime();
        if (d) {
            document.getElementById("pBar").style.width = ((c / d) * 100) + "%";
            document.getElementById("tCur").textContent = fmt(c);
            document.getElementById("tDur").textContent = fmt(d);
        }
    }
}, 500);

aud.onended = next;

for (var i = 0; i !== 35; i++) {
    var f = document.createElement("div");
    f.className = "snowflake";
    f.textContent = ["❄", "❅", "❆", "•"][i % 4];
    f.style.left = Math.random() * 100 + "vw";
    f.style.fontSize = (Math.random() * 12 + 10) + "px";
    f.style.opacity = "0.6";
    f.style.animationDuration = (Math.random() * 6 + 6) + "s";
    document.getElementById("snow").appendChild(f);
}

render();
