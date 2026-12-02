// drestem - Straight Outta Compton as a pad game. One song, the instrumental
// and the acapella as stems, and the acapella cut into 83 line pads: sixteen
// of the best on the HITS bank, then every line by rapper (CUBE, REN, EAZY).
//
// Built to make a good recording in as few presses as possible:
//   - SNAP puts every pad hit on the beat (1/16 or 1/8), using a beat grid
//     tracked from the instrumental, so a sloppy performance still sounds tight.
//   - REC counts you in over four beats, starts the beat from the top and
//     records; the take comes back as a card to preview, SAVE or RETRY.
//   - A little game on top: hits chain into a combo that multiplies the
//     score, finding each of the sixteen hits pays out, and the score ranks
//     you ROOKIE > HUSTLER > O.G. > LEGEND.
//
// Same shell as the other windows (buildWindowChrome, showPopup,
// windowIcons) and the same Win95 faceplate (main.css's radio-* look), laid out
// by drestem.css. The audio is in stems/dre/ (see the README's drestem section).
(function() {
"use strict";

// ===== Data ==================================================================

var AUDIO_VERSION = 2;
var DIR = "stems/dre/";
var SONG = { name: "STRAIGHT OUTTA COMPTON", artist: "N.W.A", length: 246.9 };

// Beat times (s) of the instrumental, from a beat tracker. The tempo drifts a
// few ms, so SNAP follows these instead of a fixed BPM.
var BEATS = [0.163,0.766,1.347,1.927,2.485,3.065,3.669,4.249,4.807,5.387,5.991,6.548,7.129,7.709,8.29,8.87,9.451,10.031,10.612,11.192,11.773,12.353,12.957,13.537,14.118,14.698,15.279,15.859,16.44,17.02,17.601,18.181,18.762,19.342,19.946,20.526,21.107,21.687,22.268,22.848,23.429,24.033,24.613,25.194,25.774,26.355,26.958,27.539,28.119,28.7,29.28,29.861,30.441,31.045,31.626,32.206,32.787,33.367,33.971,34.551,35.132,35.712,36.293,36.873,37.454,38.034,38.638,39.219,39.799,40.38,40.96,41.54,42.121,42.725,43.305,43.886,44.466,45.047,45.627,46.208,46.788,47.392,47.972,48.553,49.133,49.714,50.318,50.898,51.479,52.059,52.663,53.22,53.801,54.404,54.985,55.565,56.146,56.726,57.33,57.911,58.491,59.072,59.652,60.233,60.813,61.394,61.997,62.578,63.158,63.739,64.319,64.9,65.48,66.084,66.664,67.245,67.825,68.406,68.986,69.567,70.147,70.751,71.332,71.912,72.493,73.073,73.677,74.257,74.838,75.442,76.045,76.649,77.253,77.857,78.46,79.064,79.668,80.248,80.829,81.409,81.99,82.547,83.104,83.661,84.219,84.776,85.333,85.891,86.494,87.098,87.655,88.236,88.84,89.42,90.001,90.581,91.162,91.742,92.323,92.903,93.507,94.087,94.668,95.248,95.829,96.409,96.99,97.57,98.151,98.754,99.335,99.915,100.496,101.076,101.657,102.237,102.841,103.422,104.002,104.583,105.163,105.767,106.347,106.928,107.508,108.089,108.669,109.25,109.83,110.434,111.015,111.595,112.176,112.756,113.337,113.917,114.521,115.101,115.682,116.262,116.843,117.447,118.027,118.608,119.188,119.769,120.349,120.93,121.51,122.114,122.694,123.275,123.855,124.459,125.039,125.62,126.2,126.781,127.361,127.942,128.522,129.126,129.707,130.287,130.868,131.448,132.029,132.609,133.213,133.793,134.374,134.954,135.535,136.115,136.696,137.276,137.88,138.461,139.041,139.622,140.202,140.806,141.386,141.967,142.547,143.128,143.708,144.289,144.869,145.473,146.054,146.634,147.215,147.818,148.399,148.979,149.56,150.14,150.721,151.301,151.905,152.485,153.066,153.646,154.227,154.807,155.411,155.992,156.572,157.176,157.756,158.337,158.917,159.498,160.078,160.659,161.239,161.843,162.424,163.004,163.585,164.188,164.746,165.28,165.837,166.371,166.905,167.439,167.973,168.577,169.157,169.738,170.318,170.899,171.479,172.06,172.64,173.244,173.825,174.405,174.986,175.566,176.147,176.727,177.308,177.888,178.492,179.072,179.653,180.233,180.814,181.394,181.975,182.579,183.159,183.74,184.32,184.9,185.504,186.085,186.665,187.246,187.826,188.407,188.987,189.591,190.171,190.752,191.332,191.913,192.517,193.074,193.654,194.258,194.839,195.419,196.0,196.58,197.184,197.764,198.345,198.925,199.506,200.086,200.667,201.247,201.851,202.432,203.012,203.593,204.173,204.754,205.334,205.938,206.518,207.099,207.679,208.26,208.863,209.444,210.024,210.605,211.185,211.766,212.346,212.95,213.531,214.111,214.692,215.272,215.876,216.456,217.037,217.617,218.198,218.778,219.359,219.939,220.543,221.124,221.704,222.285,222.865,223.446,224.073,224.7,225.326,225.93,226.511,227.114,227.695,228.299,228.879,229.46,230.04,230.621,231.201,231.782,232.362,232.943,233.523,234.127,234.707,235.288,235.868,236.449,237.029,237.61,238.19,238.794,239.375,239.955,240.536,241.116,241.697,242.277,242.858,243.438,244.042,244.622,245.203,245.783];

// Lines in stems/dre/line-NN.mp3, by rapper: Ice Cube (with the intro) 1-29,
// MC Ren 30-58, Eazy-E 59-83
var WHO = { c: "ICE CUBE", r: "MC REN", e: "EAZY-E" };
function whoOf(n) { return n <= 29 ? "c" : n <= 58 ? "r" : "e"; }

// The sixteen best, in the grid's reading order. Nicknames, not the lyrics.
var HITS = [
    [1, "WITNESS"], [2, "ICE CUBE"], [4, "SAWED OFF"], [26, "DUCK"],
    [29, "COMEBACK"], [30, "CRAZY"], [46, "AUTOMATIC"], [51, "R-E-N"],
    [52, "VILLAIN"], [58, "COMPTON"], [59, "EAZY"], [61, "SMOTHER"],
    [73, "RUTHLESS"], [80, "AUTOBIO"], [82, "WORD"], [83, "DOPE"]
];

var RANKS = [
    { name: "ROOKIE", at: 0 }, { name: "HUSTLER", at: 2000 },
    { name: "O.G.", at: 6000 }, { name: "LEGEND", at: 14000 }
];
var CHAIN_MS = 1300;       // a hit within this long of the last keeps the combo
var MAX_MULT = 8;

// Pad keys, by physical position (KeyboardEvent.code), in grid order
var KEYS = ["Digit1", "Digit2", "Digit3", "Digit4", "KeyQ", "KeyW", "KeyE", "KeyR",
            "KeyA", "KeyS", "KeyD", "KeyF", "KeyZ", "KeyX", "KeyC", "KeyV"];

var lines = {};            // n -> { n, file, who, voice, label }
for (var n = 1; n <= 83; n++) {
    lines[n] = { n: n, who: whoOf(n), voice: null, file: DIR + "line-" + String(n).padStart(2, "0") + ".mp3" };
}
HITS.forEach(function(h) { lines[h[0]].hit = h[1]; });

var BANKS = [{ id: "hits", name: "HITS", pages: [HITS.map(function(h) { return lines[h[0]]; })] }];
[["cube", "ICE CUBE", 1, 29], ["ren", "MC REN", 30, 58], ["eazy", "EAZY-E", 59, 83]].forEach(function(b) {
    var pages = [], cur = [];
    for (var i = b[2]; i <= b[3]; i++) {
        cur.push(lines[i]);
        if (cur.length === 16 || i === b[3]) { pages.push(cur); cur = []; }
    }
    BANKS.push({ id: b[0], name: b[1], pages: pages });
});

// ===== Small helpers =========================================================

function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}
function clock(s) {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function store(key, val) {
    try {
        if (val === undefined) return localStorage.getItem(key);
        localStorage.setItem(key, val);
    } catch (e) {}
    return null;
}
// Buttons act on the press, not the release
function onPress(node, fn) {
    var pressed = false;
    node.addEventListener("pointerdown", function(e) {
        if (e.button !== 0) return;
        pressed = true;
        fn(e);
    });
    node.addEventListener("click", function(e) {
        if (pressed) { pressed = false; return; }
        fn(e);
    });
}
var KEY_NAMES = { Semicolon: ";", Comma: ",", Period: ".", Slash: "/", Space: "SPC" };
function keyName(code) { return KEY_NAMES[code] || code.replace(/^(Digit|Key)/, ""); }

// ===== The window ============================================================

var win = el("div", "popup-window");
win.id = "drestem-window";
win.appendChild(buildWindowChrome(win, "DRESTEM"));
windowIcons["drestem-window"] = "drestem-icon.svg";

var body = el("div", "popup-inner-wrapper radio-inner dm");
body.innerHTML =
    '<div class="radio-lcd dm-lcd">' +
        '<div class="dm-lcd-top">' +
            '<span class="dm-title">' + SONG.name + '</span>' +
            '<span class="dm-rank" title="Score ranks you up">ROOKIE</span>' +
        '</div>' +
        '<div class="dm-lcd-mid">' +
            '<canvas class="dm-spectrum" width="360" height="52"></canvas>' +
            '<div class="dm-stats">' +
                '<div class="dm-stat"><span>SCORE</span><b class="dm-score">0</b></div>' +
                '<div class="dm-stat"><span>COMBO</span><b class="dm-combo">x1</b></div>' +
                '<div class="dm-combobar"><i></i></div>' +
            '</div>' +
            '<div class="dm-msg" aria-live="polite"></div>' +
        '</div>' +
        '<div class="dm-lcd-bot">' +
            '<span class="dm-beats"><i></i><i></i><i></i><i></i></span>' +
            '<div class="radio-seek dm-seek" role="slider" tabindex="0" aria-label="Song position"><div class="radio-seek-fill"></div></div>' +
            '<span class="dm-time">0:00 / 4:07</span>' +
        '</div>' +
    '</div>' +
    '<div class="dm-main">' +
        '<div class="dm-padarea">' +
            '<div class="dm-banks" role="tablist"></div>' +
            '<div class="dm-gridwrap">' +
                '<div class="dm-grid"></div>' +
                '<div class="dm-pops"></div>' +
            '</div>' +
            '<div class="dm-found"><span class="dm-found-text">HITS FOUND 0/16</span><div class="dm-found-bar"><i></i></div></div>' +
        '</div>' +
        '<div class="dm-side">' +
            '<div class="dm-label"><span>BEAT</span></div>' +
            '<div class="dm-stems"></div>' +
            '<div class="dm-transport">' +
                '<button type="button" class="radio-btn dm-play" aria-label="Play"></button>' +
                '<button type="button" class="radio-btn dm-stop" aria-label="Stop"><i class="stems-stop-icon"></i></button>' +
            '</div>' +
            '<button type="button" class="radio-btn dm-snap"></button>' +
            '<div class="dm-label"><span>MIX</span></div>' +
            '<div class="radio-faders dm-faders"></div>' +
            '<div class="dm-rec">' +
                '<button type="button" class="dm-recbtn" aria-label="Record"><i class="dm-recdot"></i><span class="dm-rectext">REC</span><span class="dm-keytag">B</span></button>' +
                '<div class="dm-recstatus" aria-live="polite">tap REC: 4 beat count-in, then it records</div>' +
                '<div class="dm-take" hidden>' +
                    '<div class="dm-takeinfo"></div>' +
                    '<div class="dm-takebtns">' +
                        '<button type="button" class="radio-btn dm-takeplay">&#9654; PLAY</button>' +
                        '<button type="button" class="radio-btn dm-takesave">SAVE MP3</button>' +
                        '<button type="button" class="radio-btn dm-takeretry">RETRY</button>' +
                    '</div>' +
                '</div>' +
            '</div>' +
        '</div>' +
    '</div>';
win.appendChild(body);
document.body.insertBefore(win, document.querySelector("footer"));
$(win).draggable({ handle: ".windows-header-wrapper" });

function q(sel) { return body.querySelector(sel); }
var canvas = q(".dm-spectrum");
var rankEl = q(".dm-rank"), scoreEl = q(".dm-score"), comboEl = q(".dm-combo"), comboBar = q(".dm-combobar i");
var msgEl = q(".dm-msg"), beatLeds = q(".dm-beats").children, timeEl = q(".dm-time");
var seekEl = q(".dm-seek"), seekFill = seekEl.firstChild;
var gridEl = q(".dm-grid"), popsEl = q(".dm-pops"), bankRow = q(".dm-banks");
var foundText = q(".dm-found-text"), foundBar = q(".dm-found-bar i");
var playBtn = q(".dm-play"), stopBtn = q(".dm-stop"), snapBtn = q(".dm-snap");
var recBtn = q(".dm-recbtn"), recText = q(".dm-rectext"), recStatus = q(".dm-recstatus");
var takeBox = q(".dm-take"), takeInfo = q(".dm-takeinfo");

// ===== Sound =================================================================
// stem <audio> -> its gain -> song bus -> master -> analyser -> out
// pads (decoded buffers) -> pads bus -> master

var graph = null;          // made on the first press: browsers only allow audio after a click
var vol = { song: 80, pads: 90 };

function ensureGraph() {
    if (graph) {
        if (graph.ctx.state === "suspended") graph.ctx.resume();
        return graph;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    var ctx = new Ctx({ latencyHint: "interactive" });
    var master = ctx.createGain();
    var analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.75;
    master.connect(analyser);
    analyser.connect(ctx.destination);
    var pads = ctx.createGain();
    pads.connect(master);
    var song = ctx.createGain();
    song.connect(master);
    graph = { ctx: ctx, master: master, analyser: analyser, pads: pads, song: song,
              bins: new Uint8Array(analyser.frequencyBinCount) };
    applyMix();
    return graph;
}
function applyMix() {
    if (!graph) return;
    graph.song.gain.value = vol.song / 100;
    graph.pads.gain.value = vol.pads / 100;
}

// ===== Loading ===============================================================
var queue = [], inFlight = 0;
function enqueue(job) { queue.push(job); pump(); }
function pump() {
    while (inFlight < 3 && queue.length) {
        inFlight++;
        queue.shift()().catch(function() {}).then(function() { inFlight--; pump(); });
    }
}
var preloaded = false;
function preloadAll() {
    if (preloaded) return;
    preloaded = true;
    // the sixteen hits first (they have to be instant), then the beat, then the rest
    HITS.forEach(function(h) { enqueue(function() { return decodeLine(lines[h[0]]); }); });
    stems.forEach(function(s) { enqueue(function() { return loadStem(s); }); });
    for (var n = 1; n <= 83; n++) (function(l) { enqueue(function() { return decodeLine(l); }); })(lines[n]);
}

// ===== The beat: two stems that loop and stay together ======================
var stems = [
    { id: "instrumental", label: "INSTRUMENTAL", key: "Shift+Digit1" },
    { id: "acapella", label: "ACAPELLA", key: "Shift+Digit2" }
];
var deck = { pos: 0, playing: false, duration: SONG.length };

function active() { return stems.filter(function(s) { return s.on; }); }
// The song's clock: the first switched-on stem that's actually playing
function now() {
    var c = deck.playing && active().filter(function(s) { return s.loaded && !s.audio.paused; })[0];
    return c ? c.audio.currentTime : deck.pos;
}
function loadStem(stem) {
    if (!stem.ready) {
        stem.ready = fetch(DIR + stem.id + ".mp3?v=" + AUDIO_VERSION).then(function(r) {
            if (!r.ok) throw new Error(r.status);
            return r.blob();
        }).then(function(blob) {
            stem.audio.src = URL.createObjectURL(blob);
            stem.loaded = true;
            stem.btn.classList.remove("loading");
        }, function(err) {
            stem.ready = null;
            stem.btn.classList.remove("loading");
            throw err;
        });
    }
    return stem.ready;
}
function startStem(stem) {
    var g = ensureGraph();
    if (g && !stem.node) {
        try {
            stem.node = g.ctx.createMediaElementSource(stem.audio);
            stem.node.connect(g.song);
        } catch (e) { /* plays straight out if Web Audio says no */ }
    }
    if (!stem.loaded) stem.btn.classList.add("loading");
    return loadStem(stem).then(function() {
        if (!stem.on || !deck.playing) return;
        try { stem.audio.currentTime = now(); } catch (e) {}
        return stem.audio.play().catch(function() {});
    }, function() {
        stem.on = false;
        if (!active().length) deck.playing = false;
        renderDeck();
    });
}
function toggleStem(stem) {
    deck.pos = now();
    stem.on = !stem.on;
    if (stem.on) { deck.playing = true; startStem(stem); }
    else {
        stem.audio.pause();
        if (!active().length) deck.playing = false;
    }
    renderDeck();
}
function play() {
    if (!active().length) stems[0].on = true;   // the play button starts the instrumental
    deck.playing = true;
    var all = active().map(startStem);
    renderDeck();
    return Promise.all(all);
}
function pause() {
    deck.pos = now();
    deck.playing = false;
    stems.forEach(function(s) { s.audio.pause(); });
    renderDeck();
}
function stopDeck() {
    pause();
    deck.pos = 0;
    stems.forEach(function(s) { s.on = false; });
    renderDeck();
}
function seekTo(t) {
    deck.pos = Math.max(0, Math.min(deck.duration - 0.05, t));
    active().forEach(function(s) {
        if (s.loaded) try { s.audio.currentTime = deck.pos; } catch (e) {}
    });
    renderDeck();
}
function playPause() { if (deck.playing) pause(); else play(); }

var stemBox = q(".dm-stems");
stems.forEach(function(stem) {
    stem.audio = new Audio();
    stem.audio.loop = true;
    stem.on = false;
    var btn = el("button", "dm-stem");
    btn.type = "button";
    btn.setAttribute("aria-pressed", "false");
    btn.appendChild(el("i", "radio-led"));
    btn.appendChild(el("span", "dm-stem-name", stem.label));
    btn.appendChild(el("span", "dm-keytag", keyName(stem.key.replace("Shift+", ""))));
    onPress(btn, function() { toggleStem(stem); });
    stemBox.appendChild(btn);
    stem.btn = btn;
});
stems[0].audio.addEventListener("loadedmetadata", function() {
    if (stems[0].audio.duration) deck.duration = stems[0].audio.duration;
});
onPress(playBtn, playPause);
onPress(stopBtn, stopDeck);
seekEl.addEventListener("pointerdown", function(e) {
    e.stopPropagation();
    var r = seekEl.getBoundingClientRect();
    seekTo((e.clientX - r.left) / r.width * deck.duration);
});
seekEl.addEventListener("keydown", function(e) {
    if (e.key === "ArrowRight") seekTo(now() + 5);
    else if (e.key === "ArrowLeft") seekTo(now() - 5);
    else return;
    e.preventDefault();
});
function renderDeck() {
    stems.forEach(function(s) {
        s.btn.classList.toggle("on", s.on);
        s.btn.setAttribute("aria-pressed", s.on ? "true" : "false");
    });
    playBtn.innerHTML = deck.playing ? '<i class="radio-pause-icon"></i>' : "&#9654;";
    playBtn.setAttribute("aria-label", deck.playing ? "Pause" : "Play");
    body.classList.toggle("is-playing", deck.playing);
    renderTime();
}
function renderTime() {
    var t = now();
    timeEl.textContent = clock(t) + " / " + clock(deck.duration);
    seekFill.style.width = (t / deck.duration * 100) + "%";
}
// Keep the playing stems together: the first is the clock, and any other
// that's drifted more than 60 ms is pulled back
function syncStems() {
    var on = active().filter(function(s) { return s.loaded && !s.audio.paused; });
    if (!deck.playing || on.length < 2) return;
    var t = on[0].audio.currentTime;
    on.slice(1).forEach(function(s) {
        if (Math.abs(s.audio.currentTime - t) > 0.06) {
            try { s.audio.currentTime = t; } catch (e) {}
        }
    });
}

// ===== SNAP: pad hits land on the beat =======================================
var SNAPS = [{ name: "SNAP 1/16", div: 4 }, { name: "SNAP 1/8", div: 2 }, { name: "SNAP OFF", div: 0 }];
var snapMode = 0;
function renderSnap() {
    snapBtn.textContent = SNAPS[snapMode].name;
    snapBtn.classList.toggle("on", SNAPS[snapMode].div > 0);
}
onPress(snapBtn, function() { snapMode = (snapMode + 1) % SNAPS.length; renderSnap(); });

// Seconds until the next grid line, for a hit right now (0 when the beat isn't
// playing, when snap is off, or when the hit is already on the grid)
function snapDelay() {
    var div = SNAPS[snapMode].div;
    if (!div || !deck.playing) return 0;
    var t = now() + 0.004;
    if (t < BEATS[0] || t >= BEATS[BEATS.length - 1]) return 0;
    var lo = 0, hi = BEATS.length - 1;
    while (hi - lo > 1) {
        var mid = (lo + hi) >> 1;
        if (BEATS[mid] <= t) lo = mid; else hi = mid;
    }
    var step = (BEATS[lo + 1] - BEATS[lo]) / div;
    var k = Math.ceil((t - BEATS[lo]) / step - 0.02);
    var d = BEATS[lo] + k * step - t;
    return d < 0.012 ? 0 : d;
}

// ===== Pads ==================================================================
// One-shots from decoded buffers, each played from its first sound. Hitting a
// pad that's still sounding restarts it, like a sampler.

function decodeLine(line) {
    if (!line.decoding) {
        var g = ensureGraph();
        line.decoding = fetch(line.file + "?v=" + AUDIO_VERSION).then(function(r) {
            if (!r.ok) throw new Error(r.status);
            return r.arrayBuffer();
        }).then(function(bytes) {
            return new Promise(function(res, rej) { g.ctx.decodeAudioData(bytes, res, rej); });
        }).then(function(buffer) {
            var data = buffer.getChannelData(0);
            var limit = Math.min(data.length, Math.floor(buffer.sampleRate * 0.5));
            var i = 0;
            while (i < limit && Math.abs(data[i]) < 0.01) i++;
            line.clip = { buffer: buffer, offset: i < limit ? Math.max(0, i / buffer.sampleRate - 0.002) : 0 };
            return line.clip;
        });
        line.decoding.catch(function() { line.decoding = null; });
    }
    return line.decoding;
}

var slots = [];            // the sixteen pad buttons
var bank = 0, page = 0;
var current = [];          // the line on each slot

function buildGrid() {
    for (var i = 0; i < 16; i++) {
        var btn = el("button", "dm-pad");
        btn.type = "button";
        btn.appendChild(el("span", "dm-pad-num"));
        btn.appendChild(el("span", "dm-pad-label"));
        btn.appendChild(el("span", "dm-keytag", keyName(KEYS[i])));
        btn.appendChild(el("i", "dm-pad-star"));
        (function(idx) { onPress(btn, function() { hitSlot(idx); }); })(i);
        gridEl.appendChild(btn);
        slots.push(btn);
    }
}
function renderBank() {
    var b = BANKS[bank];
    current = b.pages[page] || [];
    slots.forEach(function(btn, i) {
        var line = current[i];
        btn.classList.remove("on", "pressed");
        btn.disabled = !line;
        btn.dataset.who = line ? line.who : "";
        btn.classList.toggle("hit", !!(line && line.hit));
        btn.classList.toggle("found", !!(line && found[line.n]));
        btn.firstChild.textContent = line ? (b.id === "hits" ? String(i + 1) : String(line.n).padStart(2, "0")) : "";
        btn.children[1].textContent = line ? (line.hit && b.id === "hits" ? line.hit : (line.hit || WHO[line.who].split(" ").pop() + " " + String(line.n).padStart(2, "0"))) : "";
        btn.setAttribute("aria-label", line ? (line.hit || WHO[line.who] + " line " + line.n) : "empty");
    });
    Array.prototype.forEach.call(bankRow.querySelectorAll(".dm-bank"), function(n, i) {
        n.classList.toggle("on", i === bank);
    });
    var pageBtn = bankRow.querySelector(".dm-page");
    var pages = b.pages.length;
    pageBtn.hidden = pages < 2;
    pageBtn.textContent = "PAGE " + (page + 1) + "/" + pages;
}
function setBank(i) {
    bank = i;
    page = 0;
    renderBank();
}
function buildBanks() {
    BANKS.forEach(function(b, i) {
        var btn = el("button", "dm-bank", b.name);
        btn.type = "button";
        btn.setAttribute("role", "tab");
        onPress(btn, function() { setBank(i); });
        bankRow.appendChild(btn);
    });
    var pageBtn = el("button", "dm-page");
    pageBtn.type = "button";
    onPress(pageBtn, function() {
        page = (page + 1) % BANKS[bank].pages.length;
        renderBank();
    });
    bankRow.appendChild(pageBtn);
}

function slotOf(line) { return current.indexOf(line); }

function voiceStart(line, clip, delay) {
    var g = graph;
    if (line.voice) choke(line.voice);
    var src = g.ctx.createBufferSource();
    var gain = g.ctx.createGain();
    src.buffer = clip.buffer;
    src.connect(gain);
    gain.connect(g.pads);
    var voice = { src: src, gain: gain };
    line.voice = voice;
    src.onended = function() {
        if (line.voice === voice) {
            line.voice = null;
            var s = slotOf(line);
            if (s >= 0) slots[s].classList.remove("on");
        }
    };
    src.start(g.ctx.currentTime + delay, clip.offset);
    // the pad lights, and the screen shakes, when the sound does
    setTimeout(function() {
        if (line.voice !== voice) return;
        var s = slotOf(line);
        if (s >= 0) slots[s].classList.add("on");
        shake();
    }, delay * 1000);
}
function choke(voice) {
    try {
        voice.gain.gain.setTargetAtTime(0, graph.ctx.currentTime, 0.008);
        voice.src.stop(graph.ctx.currentTime + 0.04);
    } catch (e) {}
}
function hitSlot(i) {
    var line = current[i];
    if (!line) return;
    if (!ensureGraph()) return;
    preloadAll();
    var delay = snapDelay();
    if (line.clip) voiceStart(line, line.clip, delay);
    else {
        // not decoded yet (only in the first moment after opening)
        slots[i].classList.add("loading");
        decodeLine(line).then(function(clip) {
            slots[i].classList.remove("loading");
            voiceStart(line, clip, 0);
        }, function() { slots[i].classList.remove("loading"); });
    }
    scoreHit(line, i);
}
function stopAllPads() {
    for (var n in lines) {
        var l = lines[n];
        if (l.voice) choke(l.voice);
        l.voice = null;
    }
    slots.forEach(function(b) { b.classList.remove("on"); });
}

// ===== The game ==============================================================
var score = 0, combo = 0, comboUntil = 0, lastLine = null, rankIdx = 0;
var found = {};
try { found = JSON.parse(store("drestem-found") || "{}") || {}; } catch (e) { found = {}; }

function mult() { return Math.min(MAX_MULT, 1 + Math.floor(Math.max(0, combo - 1) / 3)); }
function rankFor(s) {
    var r = 0;
    RANKS.forEach(function(k, i) { if (s >= k.at) r = i; });
    return r;
}
function foundCount() { return HITS.filter(function(h) { return found[h[0]]; }).length; }

function scoreHit(line, slot) {
    var t = performance.now();
    var chaining = t < comboUntil;
    // the same pad twice in a row keeps the chain alive but doesn't grow it
    if (!chaining) combo = 1;
    else if (line !== lastLine) combo++;
    comboUntil = t + CHAIN_MS;
    lastLine = line;
    var m = mult();
    var pts = 100 * m;
    var text = "+" + pts + (m > 1 ? " x" + m : "");
    if (line.hit && !found[line.n]) {
        found[line.n] = true;
        store("drestem-found", JSON.stringify(found));
        pts += 500;
        text = "NEW HIT +" + pts;
        if (foundCount() === HITS.length) {
            pts += 2000;
            message("ALL 16 HITS FOUND +2000", "big");
        }
        renderBank();
    }
    setScore(score + pts);
    pop(slot, text, line.hit && text.indexOf("NEW") === 0);
    renderGame();
}
function setScore(s) {
    score = s;
    var r = rankFor(s);
    if (r > rankIdx) {
        rankIdx = r;
        message("RANK UP: " + RANKS[r].name, "big");
        win.classList.add("dm-rankup");
        setTimeout(function() { win.classList.remove("dm-rankup"); }, 900);
    }
    renderGame();
}
function renderGame() {
    scoreEl.textContent = String(score);
    comboEl.textContent = "x" + (combo ? mult() : 1);
    comboEl.classList.toggle("hot", combo > 0 && mult() >= 3);
    rankEl.textContent = RANKS[rankIdx].name;
    var c = foundCount();
    foundText.textContent = "HITS FOUND " + c + "/" + HITS.length;
    foundBar.style.width = (c / HITS.length * 100) + "%";
}
function resetRun() {
    score = 0; combo = 0; comboUntil = 0; lastLine = null; rankIdx = 0;
    renderGame();
}
function pop(slot, text, big) {
    var s = slots[slot];
    var wrap = popsEl.getBoundingClientRect();
    var r = s.getBoundingClientRect();
    var p = el("span", "dm-pop" + (big ? " new" : ""), text);
    p.style.left = (r.left - wrap.left + r.width / 2) + "px";
    p.style.top = (r.top - wrap.top + 6) + "px";
    popsEl.appendChild(p);
    setTimeout(function() { p.remove(); }, 800);
}
var msgTimer = null;
function message(text, kind) {
    msgEl.textContent = text;
    msgEl.className = "dm-msg show " + (kind || "");
    void msgEl.offsetWidth;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function() { msgEl.className = "dm-msg"; }, kind === "count" ? 520 : 1500);
}
var flashLevel = 0;
function shake() {
    win.classList.remove("stems-shake");
    void win.offsetWidth;
    win.classList.add("stems-shake");
    flashLevel = 1;
}
win.addEventListener("animationend", function(e) {
    if (e.target === win) win.classList.remove("stems-shake");
});

// ===== The keyboard ==========================================================
// While the window is open (minimised counts as closed, so typing elsewhere on
// the desktop doesn't set off pads)
var keyMap = {};
KEYS.forEach(function(code, i) {
    keyMap[code] = function() { hitSlot(i); return slots[i]; };
});
keyMap["Shift+Digit1"] = function() { toggleStem(stems[0]); return stems[0].btn; };
keyMap["Shift+Digit2"] = function() { toggleStem(stems[1]); return stems[1].btn; };
keyMap["Digit5"] = function() { playPause(); return playBtn; };
keyMap["Shift+Digit5"] = function() { stopDeck(); return stopBtn; };
keyMap["KeyB"] = function() { toggleRec(); return recBtn; };
keyMap["KeyN"] = function() { if (!takeBox.hidden) saveTake(); return null; };
keyMap["KeyT"] = function() { snapMode = (snapMode + 1) % SNAPS.length; renderSnap(); return snapBtn; };
keyMap["Tab"] = null;
["Shift+KeyQ", "Shift+KeyW", "Shift+KeyE", "Shift+KeyR"].forEach(function(combo, i) {
    keyMap[combo] = function() { setBank(i); return bankRow.children[i]; };
});
keyMap["Shift+KeyP"] = function() {
    var pages = BANKS[bank].pages.length;
    if (pages > 1) { page = (page + 1) % pages; renderBank(); }
    return null;
};
document.addEventListener("keydown", function(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if ($(win).is(":hidden")) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    var fn = keyMap[(e.shiftKey ? "Shift+" : "") + e.code];
    if (!fn) return;
    e.preventDefault();
    if (e.repeat) return;
    var btn = fn();
    if (btn) btn.classList.add("pressed");
});
document.addEventListener("keyup", function() {
    body.querySelectorAll(".pressed").forEach(function(n) { n.classList.remove("pressed"); });
});

// ===== Faders ================================================================
var FADERS = [{ id: "song", label: "BEAT", value: 80 }, { id: "pads", label: "PADS", value: 90 }];
var faderBox = q(".dm-faders");
FADERS.forEach(function(f) {
    var strip = el("div", "radio-fader");
    var readout = el("div", "radio-fader-value");
    var track = el("div", "radio-fader-track dm-fader-track");
    track.setAttribute("role", "slider");
    track.setAttribute("tabindex", "0");
    track.setAttribute("aria-label", f.label + " volume");
    track.setAttribute("aria-valuemin", 0);
    track.setAttribute("aria-valuemax", 100);
    var knob = el("div", "radio-fader-knob");
    track.appendChild(knob);
    strip.appendChild(readout);
    strip.appendChild(track);
    strip.appendChild(el("div", "radio-fader-label", f.label));
    faderBox.appendChild(strip);
    function set(v) {
        v = Math.max(0, Math.min(100, v));
        vol[f.id] = v;
        knob.style.bottom = "calc(" + (v / 100).toFixed(4) + " * (100% - 16px) + 8px)";
        readout.textContent = String(Math.round(v));
        track.setAttribute("aria-valuenow", Math.round(v));
        applyMix();
    }
    function fromPointer(e) {
        var r = track.getBoundingClientRect();
        set((1 - (e.clientY - r.top - 8) / (r.height - 16)) * 100);
    }
    track.addEventListener("pointerdown", function(e) {
        e.preventDefault();
        e.stopPropagation();
        track.setPointerCapture(e.pointerId);
        fromPointer(e);
        track.addEventListener("pointermove", fromPointer);
    });
    track.addEventListener("pointerup", function() { track.removeEventListener("pointermove", fromPointer); });
    track.addEventListener("dblclick", function() { set(f.value); });
    track.addEventListener("keydown", function(e) {
        if (e.key === "ArrowUp" || e.key === "ArrowRight") set(vol[f.id] + 5);
        else if (e.key === "ArrowDown" || e.key === "ArrowLeft") set(vol[f.id] - 5);
        else return;
        e.preventDefault();
    });
    set(f.value);
});

// ===== Recording =============================================================
// REC: a four-beat count-in (clicks and a big number on the LCD), then the
// beat starts from the top and the take is encoded to MP3 as it goes, so
// stopping is instant and a long take never piles up raw audio in memory.
// The result is a card: PLAY it back, SAVE MP3 (a save dialog on the desktop
// where the browser can, a download elsewhere) or RETRY.
//
// The encoder is lamejs, loaded from cdnjs the first time anyone hits REC.

var LAME_SRC = "https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js";
var LAME_SRI = "sha384-xuasJXVcyv3hZq0eYpelEkBC8l4yufatZXDsKuyCU2rqfhDCb+ftuE/mSfZAteiK";
var REC_KBPS = 192;
var COUNT_BEAT = 0.584;    // the count-in's beat, s (about 103 BPM)

// The tap: an AudioWorklet that copies what reaches it into 4096-frame
// blocks and posts them over. When nothing upstream is playing the browser
// hands it no channels at all, so it writes silence for that stretch -
// otherwise the pauses would vanish from the recording.
var TAP_CODE =
    "class DrestemTap extends AudioWorkletProcessor {" +
    "  constructor() { super(); this.n = 0; this.fresh();" +
    "    this.port.onmessage = (e) => { if (e.data === 'flush') { this.send(); this.port.postMessage('flushed'); } }; }" +
    "  fresh() { this.L = new Float32Array(4096); this.R = new Float32Array(4096); }" +
    "  send() { if (!this.n) return; this.port.postMessage([this.L.slice(0, this.n), this.R.slice(0, this.n)]); this.n = 0; this.fresh(); }" +
    "  process(inputs) {" +
    "    var input = inputs[0], l = input && input[0], r = (input && input[1]) || l;" +
    "    for (var k = 0; k < 128; k++) {" +
    "      this.L[this.n] = l ? l[k] : 0; this.R[this.n] = r ? r[k] : 0;" +
    "      if (++this.n === 4096) { this.port.postMessage([this.L, this.R], [this.L.buffer, this.R.buffer]); this.n = 0; this.fresh(); }" +
    "    }" +
    "    return true; } }" +
    "registerProcessor('drestem-tap', DrestemTap);";

var rec = { state: "idle", take: null };   // idle | counting | starting | recording | stopping | done
var lameReady = null, tapReady = null, countTimers = [];

function loadLame() {
    if (window.lamejs) return Promise.resolve();
    if (!lameReady) {
        lameReady = new Promise(function(res, rej) {
            var s = document.createElement("script");
            s.src = LAME_SRC;
            s.integrity = LAME_SRI;
            s.crossOrigin = "anonymous";
            s.onload = function() { window.lamejs ? res() : rej(new Error("no lamejs")); };
            s.onerror = function() { rej(new Error("lamejs didn't load")); };
            document.head.appendChild(s);
        });
        lameReady.catch(function() { lameReady = null; });
    }
    return lameReady;
}
function loadTap(ctx) {
    if (!tapReady) {
        var url = URL.createObjectURL(new Blob([TAP_CODE], { type: "application/javascript" }));
        tapReady = ctx.audioWorklet.addModule(url);
        tapReady.catch(function() { tapReady = null; });
    }
    return tapReady;
}
function toInt16(f) {
    var out = new Int16Array(f.length);
    for (var i = 0; i < f.length; i++) {
        var v = Math.max(-1, Math.min(1, f[i]));
        out[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
    }
    return out;
}
function fmtSize(bytes) {
    return bytes < 1048576 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / 1048576).toFixed(1) + " MB";
}
function recSeconds() { return rec.frames / (graph ? graph.ctx.sampleRate : 44100); }

function renderRec() {
    var busy = rec.state === "counting" || rec.state === "recording";
    recBtn.classList.toggle("on", rec.state === "recording");
    recBtn.classList.toggle("counting", rec.state === "counting");
    recBtn.setAttribute("aria-label", busy ? "Stop recording" : "Record");
    recText.textContent = rec.state === "recording" ? "STOP" : rec.state === "counting" ? "CANCEL" : "REC";
    recBtn.disabled = rec.state === "starting" || rec.state === "stopping";
    takeBox.hidden = !(rec.take && !busy);
    win.classList.toggle("is-recording", rec.state === "recording");
}

function click(g, when, accent) {
    var o = g.ctx.createOscillator(), a = g.ctx.createGain();
    o.frequency.value = accent ? 1500 : 1000;
    a.gain.setValueAtTime(0.0001, when);
    a.gain.exponentialRampToValueAtTime(0.35, when + 0.003);
    a.gain.exponentialRampToValueAtTime(0.0001, when + 0.06);
    o.connect(a);
    a.connect(g.master);
    o.start(when);
    o.stop(when + 0.08);
}

function toggleRec() {
    if (rec.state === "recording") stopRec();
    else if (rec.state === "counting") cancelCount();
    else if (rec.state === "idle" || rec.state === "done") startCount();
}
function cancelCount() {
    countTimers.forEach(clearTimeout);
    countTimers = [];
    rec.state = rec.take ? "done" : "idle";
    recStatus.textContent = "cancelled";
    renderRec();
}
function startCount() {
    var g = ensureGraph();
    if (!g || !g.ctx.audioWorklet) {
        recStatus.textContent = "this browser can't record";
        return;
    }
    preloadAll();
    discardTake();
    // a clean start: the beat from the top, nothing ringing, a fresh score
    stopAllPads();
    stopDeck();
    resetRun();
    rec.state = "counting";
    recStatus.textContent = "get ready...";
    renderRec();
    var t0 = g.ctx.currentTime + 0.1;
    for (var i = 0; i < 4; i++) {
        click(g, t0 + i * COUNT_BEAT, i === 0);
        (function(n) {
            countTimers.push(setTimeout(function() { message(String(4 - n), "count"); }, 100 + n * COUNT_BEAT * 1000));
        })(i);
    }
    // Load the encoder and the beat while we count; go on the fifth beat
    var ready = Promise.all([loadLame(), loadTap(g.ctx), loadStem(stems[0])]);
    countTimers.push(setTimeout(function() {
        ready.then(function() {
            if (rec.state !== "counting") return;
            beginRec(g);
        }, function() {
            rec.state = rec.take ? "done" : "idle";
            recStatus.textContent = "couldn't load the recorder - try again";
            renderRec();
        });
    }, 100 + 4 * COUNT_BEAT * 1000));
}
function beginRec(g) {
    var tap = new AudioWorkletNode(g.ctx, "drestem-tap", {
        numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
        channelCount: 2, channelCountMode: "explicit"
    });
    var encoder = new lamejs.Mp3Encoder(2, g.ctx.sampleRate, REC_KBPS);
    rec.parts = [];
    rec.frames = 0;
    tap.port.onmessage = function(e) {
        if (e.data === "flushed") {
            if (rec.onFlushed) rec.onFlushed();
            return;
        }
        var mp3 = encoder.encodeBuffer(toInt16(e.data[0]), toInt16(e.data[1]));
        if (mp3.length) rec.parts.push(mp3);
        rec.frames += e.data[0].length;
    };
    // The tap writes nothing to its output; it's wired to the speakers only
    // so the browser keeps running it
    g.master.connect(tap);
    tap.connect(g.ctx.destination);
    rec.tap = tap;
    rec.encoder = encoder;
    rec.state = "recording";
    rec.score0 = 0;
    message("GO!", "big");
    recStatus.textContent = "recording - hit the pads";
    renderRec();
    play();
}
function stopRec() {
    if (rec.state !== "recording") return;
    rec.state = "stopping";
    renderRec();
    var tap = rec.tap;
    pause();
    // Let the beat's tail ring a moment, then collect the last partial block
    setTimeout(function() {
        rec.onFlushed = function() {
            rec.onFlushed = null;
            try { graph.master.disconnect(tap); } catch (e) {}
            tap.disconnect();
            tap.port.onmessage = null;
            var tail = rec.encoder.flush();
            if (tail.length) rec.parts.push(tail);
            var blob = new Blob(rec.parts, { type: "audio/mpeg" });
            rec.parts = null;
            rec.take = { blob: blob, seconds: recSeconds(), at: new Date(), score: score, rank: RANKS[rankIdx].name,
                         url: URL.createObjectURL(blob) };
            rec.state = "done";
            takeInfo.textContent = clock(rec.take.seconds) + " · " + fmtSize(blob.size) + " · " +
                rec.take.score + " pts · " + rec.take.rank;
            recStatus.textContent = "nice. play it back, save it, or go again";
            renderRec();
        };
        tap.port.postMessage("flush");
    }, 450);
}
function discardTake() {
    stopPreview();
    if (rec.take) URL.revokeObjectURL(rec.take.url);
    rec.take = null;
    rec.state = "idle";
    renderRec();
}

// The preview of the take, through an <audio> of its own
var preview = new Audio();
var previewBtn = q(".dm-takeplay");
function stopPreview() {
    preview.pause();
    previewBtn.innerHTML = "&#9654; PLAY";
}
preview.addEventListener("ended", stopPreview);
onPress(previewBtn, function() {
    if (!rec.take) return;
    if (!preview.paused) { stopPreview(); return; }
    if (deck.playing) pause();
    if (preview.src !== rec.take.url) preview.src = rec.take.url;
    preview.play().catch(function() {});
    previewBtn.innerHTML = "&#9632; STOP";
});

function takeName(at) {
    var p = function(n) { return String(n).padStart(2, "0"); };
    return "drestem-" + at.getFullYear() + p(at.getMonth() + 1) + p(at.getDate()) +
        "-" + p(at.getHours()) + p(at.getMinutes()) + p(at.getSeconds()) + ".mp3";
}
function saveTake() {
    var take = rec.take;
    if (!take) return;
    var name = takeName(take.at);
    if (window.showSaveFilePicker) {
        window.showSaveFilePicker({
            suggestedName: name,
            startIn: "desktop",
            types: [{ description: "MP3 audio", accept: { "audio/mpeg": [".mp3"] } }]
        }).then(function(handle) {
            return handle.createWritable().then(function(w) {
                return w.write(take.blob).then(function() { return w.close(); });
            }).then(function() { recStatus.textContent = "saved " + handle.name; });
        }, function(err) {
            // cancelling the dialog is fine; anything else falls back to a download
            if (!err || err.name !== "AbortError") download(take.blob, name);
        });
        return;
    }
    download(take.blob, name);
}
function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 60000);
    recStatus.textContent = "downloaded " + name;
}
onPress(recBtn, toggleRec);
onPress(q(".dm-takesave"), saveTake);
onPress(q(".dm-takeretry"), function() { discardTake(); startCount(); });

// ===== The LCD ===============================================================
// The radio's blocky bars in gold, a flash on every hit, the four beat LEDs
// (they follow the tracked beats, so they show where SNAP will land), and the
// combo bar draining while you hold the chain.
var ctx2d = canvas.getContext("2d");
var BARS = 24, SEGMENTS = 7;
var levels = new Array(BARS).fill(0), peaks = new Array(BARS).fill(0);
var PAL = ["#e0b83c", "#ffd966", "#fff3c4"];
var lastBeatIdx = -1;

function beatIndex(t) {
    var lo = -1;
    for (var i = 0; i < BEATS.length && BEATS[i] <= t; i++) lo = i;
    return lo;
}
function drawLcd() {
    var w = canvas.width, h = canvas.height;
    ctx2d.clearRect(0, 0, w, h);
    var busy = deck.playing || Object.keys(lines).some(function(n) { return lines[n].voice; });
    var live = graph && busy;
    if (live) graph.analyser.getByteFrequencyData(graph.bins);
    flashLevel *= 0.88;
    var barW = w / BARS, segH = h / SEGMENTS;
    for (var i = 0; i < BARS; i++) {
        var target = live ? graph.bins[Math.min(graph.bins.length - 1, Math.floor(i * 0.9) + 1)] / 255 : 0;
        if (flashLevel > 0.05) target = Math.min(1, target + flashLevel * (1 - Math.abs(i - BARS / 2) / (BARS / 2)));
        levels[i] += (target - levels[i]) * (target > levels[i] ? 0.6 : 0.15);
        peaks[i] = Math.max(peaks[i] - 0.012, levels[i]);
        var lit = Math.round(levels[i] * SEGMENTS);
        for (var s = 0; s < SEGMENTS; s++) {
            ctx2d.fillStyle = s < lit ? (s >= SEGMENTS - 1 ? PAL[2] : s >= SEGMENTS - 3 ? PAL[1] : PAL[0]) : "rgba(224, 184, 60, 0.12)";
            ctx2d.fillRect(i * barW + 1, h - (s + 1) * segH + 1, barW - 3, segH - 2);
        }
        if (peaks[i] > 0.03) {
            ctx2d.fillStyle = "#ffffff";
            ctx2d.fillRect(i * barW + 1, h - (Math.min(SEGMENTS - 1, Math.round(peaks[i] * SEGMENTS)) + 1) * segH + 1, barW - 3, 2);
        }
    }
    // beat LEDs
    var bi = deck.playing ? beatIndex(now()) : -1;
    if (bi !== lastBeatIdx) {
        lastBeatIdx = bi;
        for (var k = 0; k < 4; k++) beatLeds[k].classList.toggle("on", bi >= 0 && bi % 4 === k);
    }
    // combo bar and decay
    var left = Math.max(0, comboUntil - performance.now());
    comboBar.style.width = (left / CHAIN_MS * 100) + "%";
    if (combo && left === 0) { combo = 0; renderGame(); }
    requestAnimationFrame(drawLcd);
}
requestAnimationFrame(drawLcd);

setInterval(function() {
    syncStems();
    renderTime();
    // a take ends with the song
    if (rec.state === "recording" && deck.playing && now() >= deck.duration - 0.35) stopRec();
}, 250);

// ===== Opening and closing ===================================================
// The X stops everything; minimising leaves it playing, like mocial fm.
new MutationObserver(function() {
    if (win.getClientRects().length === 0) {
        if (rec.state === "counting") cancelCount();
        if (deck.playing) pause();
        if (rec.state === "recording") stopRec();
        stopPreview();
        stopAllPads();
    }
}).observe(win, { attributes: true, attributeFilter: ["style"] });

buildGrid();
buildBanks();
renderBank();
renderSnap();
renderDeck();
renderRec();
renderGame();

// Opened from the desktop icon and the title-bar version switch (player-versions.js)
PlayerVersions.register("drestem", 1, { win: win, open: function() {
    // The click that opens it is the gesture that lets audio start; get
    // everything loading now so the first hits don't wait on the network
    ensureGraph();
    preloadAll();
} });

})();
