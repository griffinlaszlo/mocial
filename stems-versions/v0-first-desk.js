// V0 - the first desk: long chops of each song, a crossfader and a fader per deck.
// An earlier stem player, kept loadable from the V switch in the title bar.
// Audio is today's: Howl's pads play its line clips (the old vox clips were re-cut).
// stem player - two songs on one desk. Each song is a deck with a button per
// stem (the instrumental, plus every part we have) that plays until you press
// it again, and a grid of vocal pads: the acapella cut into phrases that fire
// once when you hit them, like the bell in the Yeat player. A crossfader
// between the two decks, and faders for each deck and the pads.
//
// Built like radio.js: loaded after main.js, on its shell (buildWindowChrome,
// showPopup, windowIcons), before main.js's document.ready, so the taskbar
// tracks the window. The audio lives in stems/, bounced from the mixes and
// stems in playboi/ (see the README's "stem player" section).
(function() {
"use strict";

// Chops are [start in the song, length] in seconds - phrases snapped to the
// song's bar grid, so each one starts on a downbeat
var DECKS = [
    { id: "a", song: "HOWL (LIKE MONKEY)", artist: "WARMLECHE", bpm: 118, dir: "stems/howl/",
      stems: [
        { id: "instrumental", label: "INSTRUMENTAL" },
        { id: "lead", label: "LEAD VOX" },
        { id: "harms", label: "HARMS" },
        { id: "click", label: "CLICK" }
      ],
      chops: [[4.4, 16.3], [20.7, 16.3], [36.9, 16.3], [53.2, 16.3], [69.4, 16.3], [85.7, 16.3],
              [101.9, 16.3], [118.2, 16.3], [134.5, 16.3], [150.7, 16.3], [167, 16.3], [183.2, 7.5]] },
    { id: "b", song: "LOCATION", artist: "PLAYBOI CARTI", bpm: 84, dir: "stems/location/",
      stems: [
        { id: "instrumental", label: "INSTRUMENTAL" },
        { id: "drums", label: "DRUMS" },
        { id: "bass", label: "BASS" },
        { id: "other", label: "OTHER" },
        { id: "guitar", label: "GUITAR" },
        { id: "vocals", label: "VOCALS" }
      ],
      chops: [[11.9, 11.4], [23.3, 11.4], [34.8, 11.4], [46.2, 11.4], [57.6, 11.4], [69.1, 11.4], [80.5, 11.4],
              [91.9, 11.4], [103.3, 11.4], [114.8, 11.4], [126.2, 11.4], [137.6, 11.4], [149.1, 11.4]],
      adlibs: [
        { id: "haha", label: "HAHAHA" },
        { id: "what", label: "WHAT" },
        { id: "fweh", label: "FWEH" },
        { id: "filthy", label: "FILTHY" }
      ] }
];

var FADERS = [
    { id: "a", label: "HOWL", min: 0, max: 100, value: 80 },
    { id: "b", label: "CARTI", min: 0, max: 100, value: 80 },
    { id: "pads", label: "PADS", min: 0, max: 100, value: 90 }
];

var faderValues = {};
var xfade = 0.5;           // 0 = all Howl, 1 = all Carti
var graph = null;          // made on the first press: browsers only allow audio after a click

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

// ===== The window ============================================================

var win = el("div", "popup-window");
win.id = "stems-v0-window";
win.classList.add("stems-legacy");
win.appendChild(buildWindowChrome(win, "STEM PLAYER"));
windowIcons["stems-v0-window"] = "stem-player-icon.svg";

var body = el("div", "popup-inner-wrapper radio-inner stems-inner");
body.innerHTML =
    '<div class="radio-lcd stems-lcd">' +
        '<div class="radio-lcd-row"><span class="radio-station">STEM PLAYER</span><span class="stems-hint">2 SONGS · ' +
            DECKS.reduce(function(n, d) { return n + d.stems.length; }, 0) + ' STEMS</span></div>' +
        '<canvas class="radio-spectrum" width="560" height="48"></canvas>' +
        '<div class="stems-lcd-decks"></div>' +
    '</div>' +
    '<div class="stems-decks"></div>' +
    '<div class="radio-mixer-label"><span>MIXER</span></div>' +
    '<div class="stems-mixer">' +
        '<div class="radio-faders stems-faders"></div>' +
        '<div class="stems-xfade-wrap">' +
            '<div class="stems-xfade-ends"><span>HOWL</span><span class="stems-xfade-value">50/50</span><span>CARTI</span></div>' +
            '<div class="stems-xfade" role="slider" tabindex="0" aria-label="Crossfader" aria-valuemin="0" aria-valuemax="100">' +
                '<div class="stems-xfade-knob"></div>' +
            '</div>' +
            '<div class="radio-fader-label">CROSSFADER</div>' +
        '</div>' +
    '</div>';
win.appendChild(body);
document.body.insertBefore(win, document.querySelector("footer"));
$(win).draggable({ handle: ".windows-header-wrapper" });

var lcdDecks = body.querySelector(".stems-lcd-decks");
var decksBox = body.querySelector(".stems-decks");
var canvas = body.querySelector(".radio-spectrum");

// ===== Sound =================================================================
// stem <audio> -> its gain -> deck bus -> crossfader -> master -> analyser -> out
// pads (decoded buffers) -> pads bus -> master
function ensureGraph() {
    if (graph) {
        if (graph.ctx.state === "suspended") graph.ctx.resume();
        return graph;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    var ctx = new Ctx();
    var master = ctx.createGain();
    var analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.75;
    master.connect(analyser);
    analyser.connect(ctx.destination);
    var pads = ctx.createGain();
    pads.connect(master);
    graph = { ctx: ctx, master: master, analyser: analyser, pads: pads, buses: {},
              bins: new Uint8Array(analyser.frequencyBinCount) };
    DECKS.forEach(function(d) {
        var bus = ctx.createGain();
        bus.connect(master);
        graph.buses[d.id] = bus;
    });
    applyMix();
    return graph;
}

// Equal-power crossfade, times each deck's own fader
function applyMix() {
    var a = Math.cos(xfade * Math.PI / 2), b = Math.sin(xfade * Math.PI / 2);
    // scaled so the middle of the fader is full level for both, not -3 dB
    a = Math.min(1, a * Math.SQRT2);
    b = Math.min(1, b * Math.SQRT2);
    if (!graph) return;
    graph.buses.a.gain.value = a * faderValues.a / 100;
    graph.buses.b.gain.value = b * faderValues.b / 100;
    graph.pads.gain.value = faderValues.pads / 100;
}

// ===== Decks =================================================================
// A deck's stems are <audio> elements that stream; the ones switched on play
// together and are nudged back into line with the first one if they drift.
// Switched-off stems are paused, not just muted, so they don't download.

function makeDeck(deck) {
    deck.pos = 0;
    deck.playing = false;

    var col = el("div", "stems-deck stems-deck-" + deck.id);
    col.appendChild(el("div", "stems-deck-title", deck.song));
    col.appendChild(el("div", "stems-deck-artist", deck.artist + " · " + deck.bpm + " BPM"));

    // The deck's line on the LCD: state, time, and a seek bar
    var row = el("div", "stems-lcd-deck");
    var lcdName = el("span", "stems-lcd-name", deck.id.toUpperCase() + " " + deck.song);
    var lcdState = el("span", "radio-state", "STOP");
    var lcdTime = el("span", "stems-lcd-time", "0:00");
    var top = el("div", "radio-lcd-row");
    top.appendChild(lcdName);
    top.appendChild(lcdState);
    row.appendChild(top);
    var seek = el("div", "radio-seek stems-seek");
    seek.setAttribute("role", "slider");
    seek.setAttribute("tabindex", "0");
    seek.setAttribute("aria-label", deck.song + " position");
    var seekFill = el("div", "radio-seek-fill");
    seek.appendChild(seekFill);
    var seekRow = el("div", "stems-seek-row");
    var playBtn = el("button", "radio-btn stems-play");
    playBtn.type = "button";
    seekRow.appendChild(seek);
    seekRow.appendChild(lcdTime);
    row.appendChild(seekRow);
    lcdDecks.appendChild(row);

    // Stem buttons: LED toggles, like the radio's station buttons
    col.appendChild(el("div", "stems-section", "STEMS"));
    var stemRow = el("div", "radio-presets stems-stem-row");
    deck.stems.forEach(function(stem) {
        stem.audio = new Audio();
        stem.audio.loop = true;
        stem.on = false;
        var wrap = el("div", "radio-preset" + (stem.id === "instrumental" ? " stems-main" : ""));
        wrap.appendChild(el("span", "radio-preset-label", stem.label));
        var btn = el("button", "radio-preset-btn");
        btn.type = "button";
        btn.setAttribute("aria-label", stem.label);
        btn.setAttribute("aria-pressed", "false");
        btn.appendChild(el("i", "radio-led"));
        btn.addEventListener("click", function() { toggleStem(stem); });
        wrap.appendChild(btn);
        stemRow.appendChild(wrap);
        stem.btn = btn;
    });
    col.appendChild(stemRow);

    // Transport: play/pause for the whole deck
    var transport = el("div", "stems-transport");
    transport.appendChild(playBtn);
    var stopBtn = el("button", "radio-btn", "■");
    stopBtn.type = "button";
    stopBtn.setAttribute("aria-label", "Stop " + deck.song);
    transport.appendChild(stopBtn);
    transport.appendChild(el("span", "stems-transport-note", "stems loop until you pause"));
    col.appendChild(transport);

    // The acapella, cut into phrases
    col.appendChild(el("div", "stems-section", "VOCAL CHOPS"));
    var grid = el("div", "stems-pads");
    deck.pads = deck.chops.map(function(c, i) {
        var n = String(i + 1).padStart(2, "0");
        var pad = { src: (deck.id === "a" ? deck.dir + "line-" + n + ".mp3" : deck.dir + "vox-" + n + ".mp3"), label: "VOX " + n, sub: clock(c[0]) };
        grid.appendChild(makePad(pad, deck));
        return pad;
    });
    col.appendChild(grid);

    if (deck.adlibs) {
        col.appendChild(el("div", "stems-section", "AD-LIBS"));
        var adGrid = el("div", "stems-pads stems-adlibs");
        deck.adlibs.forEach(function(a) {
            var pad = { src: deck.dir + a.id + (a.id === "fweh" ? "-1" : "") + ".mp3", label: a.label, sub: "" };
            adGrid.appendChild(makePad(pad, deck));
            deck.pads.push(pad);
        });
        col.appendChild(adGrid);
    }

    decksBox.appendChild(col);

    function active() {
        return deck.stems.filter(function(s) { return s.on; });
    }

    // The deck's clock: the first switched-on stem that's actually playing.
    // Until one is (the first is still loading), the deck holds where it was.
    function clockStem() {
        return active().filter(function(s) { return s.loaded && !s.audio.paused; })[0];
    }

    function now() {
        var c = deck.playing && clockStem();
        return c ? c.audio.currentTime : deck.pos;
    }

    // Each stem is fetched whole and played from a blob URL the first time
    // it's switched on. A blob is seekable whatever the server, so stems
    // joining mid-song land in the right place (a server that ignores range
    // requests, like `python -m http.server`, would put them back at 0:00).
    function loadStem(stem) {
        if (!stem.ready) {
            stem.btn.classList.add("loading");
            stem.ready = fetch(deck.dir + stem.id + ".mp3").then(function(r) {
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
                stem.node.connect(g.buses[deck.id]);
            } catch (e) { /* plays straight out if Web Audio says no */ }
        }
        loadStem(stem).then(function() {
            if (!stem.on || !deck.playing) return;
            try { stem.audio.currentTime = now(); } catch (e) {}
            stem.audio.play().catch(function() {});
        }, function() {
            stem.on = false;
            if (!active().length) deck.playing = false;
            render();
        });
    }

    function toggleStem(stem) {
        deck.pos = now();
        stem.on = !stem.on;
        if (stem.on) {
            deck.playing = true;
            startStem(stem);
        } else {
            stem.audio.pause();
            if (!active().length) deck.playing = false;
        }
        render();
    }

    function play() {
        if (!active().length) {
            // nothing picked yet: the play button starts the instrumental
            deck.stems[0].on = true;
        }
        deck.playing = true;
        active().forEach(startStem);
        render();
    }

    function pause() {
        deck.pos = now();
        deck.playing = false;
        deck.stems.forEach(function(s) { s.audio.pause(); });
        render();
    }

    function stop() {
        pause();
        deck.pos = 0;
        deck.stems.forEach(function(s) { s.on = false; });
        render();
    }

    function seekTo(t) {
        var dur = deck.stems[0].audio.duration || deck.duration || 0;
        if (!dur) return;
        deck.pos = Math.max(0, Math.min(dur - 0.05, t));
        active().forEach(function(s) { try { s.audio.currentTime = deck.pos; } catch (e) {} });
        render();
    }

    playBtn.addEventListener("click", function() {
        if (deck.playing) pause();
        else play();
    });
    stopBtn.addEventListener("click", stop);
    seek.addEventListener("pointerdown", function(e) {
        e.stopPropagation();
        var r = seek.getBoundingClientRect();
        var dur = deck.stems[0].audio.duration || deck.duration;
        seekTo((e.clientX - r.left) / r.width * dur);
    });
    seek.addEventListener("keydown", function(e) {
        if (e.key === "ArrowRight") seekTo(now() + 5);
        else if (e.key === "ArrowLeft") seekTo(now() - 5);
        else return;
        e.preventDefault();
    });
    // The first stem's metadata gives the deck its length for the seek bar
    deck.stems[0].audio.addEventListener("loadedmetadata", function() {
        deck.duration = deck.stems[0].audio.duration;
        render();
    });

    function render() {
        deck.stems.forEach(function(s) {
            s.btn.classList.toggle("on", s.on);
            s.btn.setAttribute("aria-pressed", s.on ? "true" : "false");
        });
        lcdState.textContent = deck.playing ? "▶ " + active().length + (active().length === 1 ? " STEM" : " STEMS")
            : (deck.pos > 0 ? "PAUSE" : "STOP");
        row.classList.toggle("is-playing", deck.playing);
        col.classList.toggle("is-playing", deck.playing);
        playBtn.innerHTML = deck.playing ? '<i class="radio-pause-icon"></i>' : "&#9654;";
        playBtn.setAttribute("aria-label", (deck.playing ? "Pause " : "Play ") + deck.song);
        renderTime();
    }

    function renderTime() {
        var t = now();
        var dur = deck.duration || deck.stems[0].audio.duration || 0;
        lcdTime.textContent = clock(t) + (dur ? " / " + clock(dur) : "");
        seekFill.style.width = dur ? (t / dur * 100) + "%" : "0";
    }

    // Keep the playing stems together: the first one switched on is the
    // clock, and any other that's drifted more than 60 ms is pulled back
    function sync() {
        var on = active();
        if (!deck.playing || on.length < 2) return;
        var t = on[0].audio.currentTime;
        on.slice(1).forEach(function(s) {
            if (Math.abs(s.audio.currentTime - t) > 0.06) {
                try { s.audio.currentTime = t; } catch (e) {}
            }
        });
    }

    deck.renderTime = renderTime;
    deck.sync = sync;
    deck.pause = pause;
    deck.stop = stop;
    render();
}

// ===== Pads ==================================================================
// One-shots from decoded buffers, so they fire the moment you hit them. The
// compressed files are fetched when the window opens; each is decoded the
// first time it's played. Hit a lit pad to cut it off.

function makePad(pad, deck) {
    var btn = el("button", "stems-pad stems-pad-" + deck.id);
    btn.type = "button";
    btn.appendChild(el("span", "stems-pad-label", pad.label));
    if (pad.sub) btn.appendChild(el("span", "stems-pad-sub", pad.sub));
    btn.setAttribute("aria-label", deck.song + " " + pad.label + (pad.sub ? " at " + pad.sub : ""));
    pad.btn = btn;
    pad.voices = [];
    btn.addEventListener("click", function() { hitPad(pad, deck); });
    return btn;
}

function fetchPad(pad) {
    if (!pad.bytes) {
        pad.bytes = fetch(pad.src).then(function(r) {
            if (!r.ok) throw new Error(r.status);
            return r.arrayBuffer();
        });
        pad.bytes.catch(function() { pad.bytes = null; });
    }
    return pad.bytes;
}

function decodePad(pad) {
    if (!pad.buffer) {
        pad.buffer = fetchPad(pad).then(function(bytes) {
            // decodeAudioData detaches the bytes it's given, so hand it a copy
            return new Promise(function(res, rej) { graph.ctx.decodeAudioData(bytes.slice(0), res, rej); });
        });
        pad.buffer.catch(function() { pad.buffer = null; });
    }
    return pad.buffer;
}

function stopPad(pad) {
    pad.voices.forEach(function(v) {
        try {
            v.gain.gain.setTargetAtTime(0, graph.ctx.currentTime, 0.015);
            v.src.stop(graph.ctx.currentTime + 0.08);
        } catch (e) {}
    });
    pad.voices = [];
    pad.btn.classList.remove("on");
}

function hitPad(pad, deck) {
    var g = ensureGraph();
    flash(deck);
    if (!g) return;
    if (pad.voices.length) {
        stopPad(pad);
        return;
    }
    pad.btn.classList.add("loading");
    decodePad(pad).then(function(buffer) {
        pad.btn.classList.remove("loading");
        var src = g.ctx.createBufferSource();
        var gain = g.ctx.createGain();
        src.buffer = buffer;
        src.connect(gain);
        gain.connect(g.pads);
        var voice = { src: src, gain: gain };
        pad.voices.push(voice);
        pad.btn.classList.add("on");
        src.onended = function() {
            pad.voices = pad.voices.filter(function(v) { return v !== voice; });
            if (!pad.voices.length) pad.btn.classList.remove("on");
        };
        src.start();
    }, function() {
        pad.btn.classList.remove("loading");
    });
}

function stopAllPads() {
    if (!graph) return;
    DECKS.forEach(function(d) { d.pads.forEach(stopPad); });
}

// The bell treatment: the window gives a little shake and the LCD flashes
var flashLevel = 0;
function flash(deck) {
    win.classList.remove("stems-shake");
    void win.offsetWidth;
    win.classList.add("stems-shake");
    flashLevel = 1;
    flashDeck = deck.id;
}
var flashDeck = "a";
win.addEventListener("animationend", function() { win.classList.remove("stems-shake"); });

// ===== Faders ================================================================
// Same desk faders as mocial fm, plus a horizontal crossfader

var faderBox = body.querySelector(".stems-faders");
FADERS.forEach(function(f) {
    faderValues[f.id] = f.value;
    var strip = el("div", "radio-fader");
    var readout = el("div", "radio-fader-value");
    var track = el("div", "radio-fader-track stems-fader-track");
    track.setAttribute("role", "slider");
    track.setAttribute("tabindex", "0");
    track.setAttribute("aria-label", f.label + " volume");
    track.setAttribute("aria-valuemin", f.min);
    track.setAttribute("aria-valuemax", f.max);
    var knob = el("div", "radio-fader-knob");
    track.appendChild(knob);
    strip.appendChild(readout);
    strip.appendChild(track);
    strip.appendChild(el("div", "radio-fader-label", f.label));
    faderBox.appendChild(strip);

    function set(v) {
        v = Math.max(f.min, Math.min(f.max, v));
        faderValues[f.id] = v;
        var share = (v - f.min) / (f.max - f.min);
        knob.style.bottom = "calc(" + share.toFixed(4) + " * (100% - 16px) + 8px)";
        readout.textContent = String(Math.round(v));
        track.setAttribute("aria-valuenow", Math.round(v));
        applyMix();
    }
    function fromPointer(e) {
        var r = track.getBoundingClientRect();
        set(f.min + (1 - (e.clientY - r.top - 8) / (r.height - 16)) * (f.max - f.min));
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
        var step = (f.max - f.min) / 20;
        if (e.key === "ArrowUp" || e.key === "ArrowRight") set(faderValues[f.id] + step);
        else if (e.key === "ArrowDown" || e.key === "ArrowLeft") set(faderValues[f.id] - step);
        else return;
        e.preventDefault();
    });
    set(f.value);
});

var xTrack = body.querySelector(".stems-xfade");
var xKnob = body.querySelector(".stems-xfade-knob");
var xValue = body.querySelector(".stems-xfade-value");
function setXfade(v) {
    xfade = Math.max(0, Math.min(1, v));
    xKnob.style.left = "calc(" + xfade.toFixed(4) + " * (100% - 16px) + 8px)";
    var b = Math.round(xfade * 100);
    xValue.textContent = (100 - b) + "/" + b;
    xTrack.setAttribute("aria-valuenow", b);
    xTrack.setAttribute("aria-valuetext", "Howl " + (100 - b) + ", Carti " + b);
    applyMix();
}
function xFromPointer(e) {
    var r = xTrack.getBoundingClientRect();
    setXfade((e.clientX - r.left - 8) / (r.width - 16));
}
xTrack.addEventListener("pointerdown", function(e) {
    e.preventDefault();
    e.stopPropagation();
    xTrack.setPointerCapture(e.pointerId);
    xFromPointer(e);
    xTrack.addEventListener("pointermove", xFromPointer);
});
xTrack.addEventListener("pointerup", function() { xTrack.removeEventListener("pointermove", xFromPointer); });
xTrack.addEventListener("dblclick", function() { setXfade(0.5); });
xTrack.addEventListener("keydown", function(e) {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") setXfade(xfade + 0.05);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") setXfade(xfade - 0.05);
    else return;
    e.preventDefault();
});
setXfade(0.5);

DECKS.forEach(makeDeck);

// ===== The LCD's spectrum ====================================================
// The radio's blocky bars, whole-mix; a pad hit lights them up in that deck's
// colour for a moment.
var ctx2d = canvas.getContext("2d");
var BARS = 28, SEGMENTS = 7;
var levels = new Array(BARS).fill(0);
var peaks = new Array(BARS).fill(0);
var COLORS = { a: ["#3a8dff", "#8fd3ff", "#d8f2ff"], b: ["#ff8a3d", "#ffc07a", "#ffe9c8"] };

function drawSpectrum() {
    var w = canvas.width, h = canvas.height;
    ctx2d.clearRect(0, 0, w, h);
    var busy = DECKS.some(function(d) { return d.playing; }) ||
        DECKS.some(function(d) { return d.pads.some(function(p) { return p.voices.length; }); });
    var live = graph && busy;
    if (live) graph.analyser.getByteFrequencyData(graph.bins);
    flashLevel *= 0.9;
    var barW = w / BARS, segH = h / SEGMENTS;
    var pal = COLORS[flashLevel > 0.05 ? flashDeck : "a"];
    for (var i = 0; i < BARS; i++) {
        var target = live ? graph.bins[Math.min(graph.bins.length - 1, Math.floor(i * 0.85) + 1)] / 255 : 0;
        if (flashLevel > 0.05) target = Math.min(1, target + flashLevel * (1 - Math.abs(i - BARS / 2) / (BARS / 2)));
        levels[i] += (target - levels[i]) * (target > levels[i] ? 0.6 : 0.15);
        peaks[i] = Math.max(peaks[i] - 0.012, levels[i]);
        var lit = Math.round(levels[i] * SEGMENTS);
        for (var s = 0; s < SEGMENTS; s++) {
            ctx2d.fillStyle = s < lit ? (s >= SEGMENTS - 1 ? pal[2] : s >= SEGMENTS - 3 ? pal[1] : pal[0]) : "rgba(58, 141, 255, 0.12)";
            ctx2d.fillRect(i * barW + 1, h - (s + 1) * segH + 1, barW - 3, segH - 2);
        }
        if (peaks[i] > 0.03) {
            ctx2d.fillStyle = "#ffffff";
            ctx2d.fillRect(i * barW + 1, h - (Math.min(SEGMENTS - 1, Math.round(peaks[i] * SEGMENTS)) + 1) * segH + 1, barW - 3, 2);
        }
    }
    requestAnimationFrame(drawSpectrum);
}
requestAnimationFrame(drawSpectrum);

setInterval(function() {
    DECKS.forEach(function(d) { d.sync(); d.renderTime(); });
}, 250);

// ===== Opening and closing ===================================================
// The X stops everything; minimising leaves it playing, like mocial fm.
new MutationObserver(function() {
    if (win.getClientRects().length === 0) {
        DECKS.forEach(function(d) { if (d.playing) d.pause(); });
        stopAllPads();
    }
}).observe(win, { attributes: true, attributeFilter: ["style"] });

// Opened from the title-bar version switch (player-versions.js), not its own icon
PlayerVersions.register("stems", 0, { win: win, open: function() {
    // get the pads' audio coming so the first hits aren't waiting on the network
    DECKS.forEach(function(d) { d.pads.forEach(fetchPad); });
} });

})();
