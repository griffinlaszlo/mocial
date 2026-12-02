// V3 - decks. The stem player redone like DJ software: the two songs scroll
// past a fixed playhead as coloured waveforms, instrumentals on top and the
// acapellas underneath. The acapella lanes stay empty until a voice is
// actually playing - the VOX stem, or a vocal pad - and then it shows up in
// its lane and scrolls away. Under the waveforms, a deck per song (jog wheel,
// overview, INST / VOX, SYNC, vocal pads) either side of a mixer with
// three-band EQ, channel faders and a crossfader.
//
// One of the stem player's versions: loaded by player-versions.js the first
// time it's picked, and registered there as V3. Audio is the same as the live
// stem player's, in stems/; the waveforms come from stems/waveforms.json
// (low / mid / high loudness at 100 frames a second, made from the stems).
(function() {
"use strict";

var AUDIO_V = 4;           // matches STEMS_AUDIO_VERSION in stems.js
var FPS = 100;             // frames a second in waveforms.json

var HOWL_LINES = [
    "way up in a tree", "looking down on me", "fat cats say", "i sound like howling monkey",
    "but i'm a little mole", "working on his soul", "digging up some holes", "for my dogs to crawl in",
    "like spiders in a net", "weaving up a thread", "that's the worldwide web", "and it's spinning around",
    "in the underground", "what's lost is never found", "orpheus still searching", "for his lost lover",
    "following in footsteps", "bigger than our own", "rewriting history", "from our telephones",
    "i've been called an outlaw", "just for crossing in", "i ain't playing games, boy", "i'm ready for a win",
    "but you can get lost for so long",
    "oedipus still searching", "for his lost mother", "they call me a criminal", "they call me alien",
    "but i know i'm big time", "i got a big dream", "with my hombres", "heat up the leche",
    "let it get warm", "pour it on my skin, baby", "let's make some porn", "i am just an animal",
    "so i'ma howl like mon", "key-ey ah ah", "ee ee aha aha", "oo-oo aha aha", "ah ah aha aha"
];
var CARTI_TITLES = ["intro", "car", "stars", "cop", "drop", "diamonds", "neck", "crazy",
                    "baby1", "baby2", "lady", "shawty", "kitchen", "stage", "location", "dope"];

function padList(deckDir, kind) {
    var pads = [];
    if (kind === "howl") {
        HOWL_LINES.forEach(function(l, i) {
            pads.push({ label: l, files: [deckDir + "line-" + String(i + 1).padStart(2, "0") + ".mp3"] });
        });
    } else {
        CARTI_TITLES.forEach(function(l, i) {
            pads.push({ label: l, files: [deckDir + "vox-" + String(i + 1).padStart(2, "0") + ".mp3"] });
        });
        pads.push({ label: "HAHAHA", files: [deckDir + "haha.mp3"] });
        pads.push({ label: "WHAT", files: [deckDir + "what.mp3"] });
        var fweh = [];
        for (var t = 1; t <= 7; t++) fweh.push(deckDir + "fweh-" + t + ".mp3");
        pads.push({ label: "FWEH", files: fweh });
        pads.push({ label: "FILTHY", files: [deckDir + "filthy.mp3"] });
        for (var y = 1; y <= 4; y++) pads.push({ label: "yuhh" + y, files: [deckDir + "yuhh-" + y + ".mp3"] });
    }
    return pads;
}

// The beat grid is where the song's first downbeat is, and its tempo
var DECKS = [
    { id: "a", title: "Howl (Like Monkey)", artist: "WARMLECHE", bpm: 118.1, grid: 0.34, length: 190.78,
      dir: "stems/howl/", inst: ["instrumental"], vox: ["lead", "harms", "click"],
      wave: { inst: "howl_inst", vox: "howl_vox" }, color: "#3ad1ff", kind: "howl",
      keys: { pads: ["Digit1", "Digit2", "Digit3", "Digit4", "KeyQ", "KeyW", "KeyE", "KeyR"],
              prev: "KeyZ", next: "KeyX", play: "Digit5", sync: "KeyT", inst: "KeyA", vox: "KeyS" } },
    { id: "b", title: "Location", artist: "Playboi Carti", bpm: 84.0, grid: 0.488, length: 168.62,
      dir: "stems/location/", inst: ["instrumental"], vox: ["vocals"],
      wave: { inst: "loc_inst", vox: "loc_vox" }, color: "#ff8a3d", kind: "carti",
      keys: { pads: ["Digit7", "Digit8", "Digit9", "Digit0", "KeyU", "KeyI", "KeyO", "KeyP"],
              prev: "KeyM", next: "Comma", play: "Digit6", sync: "KeyY", inst: "KeyJ", vox: "KeyK" } }
];

var KEY_NAMES = { Semicolon: ";", Comma: ",", Period: ".", Slash: "/", BracketLeft: "[", BracketRight: "]" };
function keyName(code) { return KEY_NAMES[code] || code.replace(/^(Digit|Key)/, ""); }

function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
}
function nowReal() { return performance.now() / 1000; }
var bindings = {};         // key code -> { btn, fn }; every button has a key
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function fmt(t) {
    t = Math.max(0, t);
    var m = Math.floor(t / 60), s = t - m * 60;
    return String(m).padStart(2, "0") + ":" + s.toFixed(1).padStart(4, "0");
}

// ===== The window ============================================================

var win = el("div", "popup-window");
win.id = "stems-v3-window";
win.style.display = "none";
windowIcons["stems-v3-window"] = "stem-player-icon.svg";
win.appendChild(buildWindowChrome(win, "STEM PLAYER"));
var body = el("div", "popup-inner-wrapper sp3");
body.innerHTML =
    '<div class="sp3-wave-wrap">' +
        '<canvas class="sp3-wave"></canvas>' +
        '<div class="sp3-zoom"><button type="button" data-z="-1" aria-label="Zoom out">−</button>' +
        '<button type="button" data-z="1" aria-label="Zoom in">+</button></div>' +
    '</div>' +
    '<div class="sp3-desk">' +
        '<div class="sp3-slot" data-deck="a"></div>' +
        '<div class="sp3-mixer"></div>' +
        '<div class="sp3-slot" data-deck="b"></div>' +
    '</div>';
win.appendChild(body);
document.body.insertBefore(win, document.querySelector("footer"));
$(win).draggable({ handle: ".windows-header-wrapper" });

var waveCanvas = body.querySelector(".sp3-wave");
var wctx = waveCanvas.getContext("2d");
var zoom = 110;            // waveform pixels per second

// ===== Sound =================================================================
// each stem <audio> -> its gain -> deck EQ (low / mid / high) -> channel fader
// -> crossfader -> master -> out; vocal pads -> pads -> master

var graph = null;
function ensureCtx() {
    if (!graph) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        var ctx = new Ctx({ latencyHint: "interactive" });
        var master = ctx.createGain();
        master.connect(ctx.destination);
        var pads = ctx.createGain();
        pads.connect(master);
        graph = { ctx: ctx, master: master, pads: pads };
        DECKS.forEach(function(d) { buildChain(d); });
        mixer.apply();
        DECKS.forEach(prepareScratch);
    }
    if (graph.ctx.state === "suspended") graph.ctx.resume();
    return graph;
}

function buildChain(d) {
    var ctx = graph.ctx;
    d.eq = {
        low: ctx.createBiquadFilter(), mid: ctx.createBiquadFilter(), high: ctx.createBiquadFilter()
    };
    d.eq.low.type = "lowshelf"; d.eq.low.frequency.value = 220;
    d.eq.mid.type = "peaking"; d.eq.mid.frequency.value = 1000; d.eq.mid.Q.value = 0.8;
    d.eq.high.type = "highshelf"; d.eq.high.frequency.value = 3500;
    d.fader = ctx.createGain();
    d.xf = ctx.createGain();
    d.meter = ctx.createAnalyser();
    d.meter.fftSize = 256;
    d.meterBuf = new Float32Array(d.meter.fftSize);
    d.eq.low.connect(d.eq.mid);
    d.eq.mid.connect(d.eq.high);
    d.eq.high.connect(d.fader);
    d.fader.connect(d.xf);
    d.xf.connect(graph.master);
    d.fader.connect(d.meter);
    d.parts.forEach(function(p) { connectPart(d, p); });
}

function connectPart(d, p) {
    if (!graph || p.node || !p.loaded) return;
    try {
        p.node = graph.ctx.createMediaElementSource(p.el);
        p.gain = graph.ctx.createGain();
        p.gain.gain.value = d.on[p.kind] ? 1 : 0;
        p.node.connect(p.gain);
        p.gain.connect(d.eq.low);
    } catch (e) {}
}

// ===== Waveform data =========================================================

var waves = null;
var wavesReady = fetch("stems/waveforms.json?v=" + AUDIO_V).then(function(r) { return r.json(); }).then(function(j) {
    waves = {};
    Object.keys(j.tracks).forEach(function(k) {
        var bin = atob(j.tracks[k].data), arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        waves[k] = { frames: j.tracks[k].frames, data: arr };
    });
    DECKS.forEach(drawOverviewBase);
}).catch(function() {});

// low -> blue, mid -> cyan, high -> pink: the RGB look of the picture
var C_LOW = [40, 100, 255], C_MID = [70, 235, 235], C_HIGH = [255, 110, 210];
function bandColor(lo, mi, hi, alpha) {
    var s = lo + mi + hi + 1e-6;
    var r = (lo * C_LOW[0] + mi * C_MID[0] + hi * C_HIGH[0]) / s;
    var g = (lo * C_LOW[1] + mi * C_MID[1] + hi * C_HIGH[1]) / s;
    var b = (lo * C_LOW[2] + mi * C_MID[2] + hi * C_HIGH[2]) / s;
    return "rgba(" + (r | 0) + "," + (g | 0) + "," + (b | 0) + "," + alpha + ")";
}

// The loudest frame (per band) between song times t0 and t1, looping
function sample(w, t0, t1, out) {
    var len = w.frames;
    var f0 = Math.floor(t0 * FPS), f1 = Math.max(f0 + 1, Math.ceil(t1 * FPS));
    var lo = 0, mi = 0, hi = 0;
    for (var f = f0; f < f1; f++) {
        var i = ((f % len) + len) % len * 3;
        var a = w.data[i], b = w.data[i + 1], c = w.data[i + 2];
        if (a > lo) lo = a;
        if (b > mi) mi = b;
        if (c > hi) hi = c;
    }
    out[0] = lo; out[1] = mi; out[2] = hi;
    return out;
}

// ===== Decks =================================================================

DECKS.forEach(function(d) {
    d.rate = 1;
    d.pos = 0;
    d.playing = false;
    d.sync = false;
    d.on = { inst: true, vox: false };
    d.voxSpans = [];        // when the VOX stem was audible, in real time
    d.events = [];          // vocal pads fired, in real time
    d.page = 0;
    d.pads = padList(d.dir, d.kind);
    d.parts = d.inst.map(function(n) { return { name: n, kind: "inst" }; })
        .concat(d.vox.map(function(n) { return { name: n, kind: "vox" }; }));
    d.parts.forEach(function(p) {
        p.el = new Audio();
        p.el.loop = true;
        p.el.preservesPitch = true;
        p.el.mozPreservesPitch = true;
        p.el.webkitPreservesPitch = true;
    });
    buildDeck(d);
});

function loadDeck(d) {
    if (d.loading) return d.loading;
    var done = 0;
    d.loading = Promise.all(d.parts.map(function(p) {
        return fetch(d.dir + p.name + ".mp3?v=" + AUDIO_V).then(function(r) {
            if (!r.ok) throw new Error(r.status);
            return r.blob();
        }).then(function(b) {
            p.el.src = URL.createObjectURL(b);
            p.loaded = true;
            connectPart(d, p);
            done++;
            d.ui.loadPct = done / d.parts.length;
        });
    })).then(function() {
        d.ready = true;
        prepareScratch(d);
        if (d.wantPlay) { d.wantPlay = false; play(d); }
    }, function() { d.loading = null; });
    return d.loading;
}

function inst(d) { return d.parts[0].el; }

function songNow(d) {
    if (d.scratching) return ((d.scratchPos % d.length) + d.length) % d.length;
    if (d.playing && d.ready && !inst(d).paused) return inst(d).currentTime;
    return d.pos;
}

// ===== Scratching ============================================================
// The <audio> stems can't play backwards, so each deck gets a scratch engine:
// its instrumental and its acapella decoded once into compact mono copies,
// read by an AudioWorklet at whatever speed - either way - the hand on the
// jog wheel is going. The hand sets a target position and the playback
// follows it on a spring, which is what gives the scratch its sound; holding
// still stops the record. It plays into the deck's EQ, so the mixer applies.
// One turn of the wheel is 1.8 s of music, a 33 1/3 record.

var TURN_SECONDS = 1.8;
var SCRATCH_CODE =
    "class SP3Scratch extends AudioWorkletProcessor {" +
    "  constructor() { super(); this.inst = null; this.vox = null; this.sr = 22050; this.mode = 'off';" +
    "    this.pos = 0; this.vel = 0; this.target = 0; this.playVel = 1; this.gi = 1; this.gv = 0; this.fade = 0; this.n = 0;" +
    "    this.x1 = 0; this.y1 = 0;" +
    "    this.port.onmessage = (e) => { var m = e.data;" +
    "      if (m.type === 'load') { this.inst = m.inst; this.vox = m.vox; this.sr = m.sr; }" +
    "      else if (m.type === 'grab') { this.pos = m.pos; this.target = m.pos; this.vel = m.vel; this.mode = 'hand'; }" +
    "      else if (m.type === 'target') { this.target = m.pos; }" +
    "      else if (m.type === 'release') { this.mode = 'play'; this.playVel = m.vel; }" +
    "      else if (m.type === 'settle') { this.mode = 'settle'; }" +
    "      else if (m.type === 'stop') { this.mode = 'off'; }" +
    "      else if (m.type === 'gains') { this.gi = m.inst; this.gv = m.vox; } }; }" +
    "  process(inputs, outputs) {" +
    "    var L = outputs[0][0], R = outputs[0][1] || L, n = L.length;" +
    "    if (!this.inst || (this.mode === 'off' && this.fade <= 0)) { L.fill(0); if (R !== L) R.fill(0); return true; }" +
    "    var dt = 1 / sampleRate, w = 70, N = this.inst.length;" +
    "    for (var i = 0; i < n; i++) {" +
    "      if (this.mode === 'hand') this.vel += (w * w * (this.target - this.pos) - 2 * w * this.vel) * dt;" +
    "      else if (this.mode === 'play') this.vel += (this.playVel - this.vel) * Math.min(1, dt * 14);" +
    "      else if (this.mode === 'settle') this.vel -= this.vel * Math.min(1, dt * 25);" +
    "      this.pos += this.vel * dt;" +
    "      this.fade = this.mode === 'off' ? Math.max(0, this.fade - dt / 0.02) : Math.min(1, this.fade + dt / 0.004);" +
    "      var p = this.pos * this.sr; p = ((p % N) + N) % N;" +
    "      var i0 = p | 0, f = p - i0, i1 = i0 + 1 < N ? i0 + 1 : 0;" +
    "      var s = (this.inst[i0] * (1 - f) + this.inst[i1] * f) * this.gi;" +
    "      if (this.vox) s += (this.vox[i0] * (1 - f) + this.vox[i1] * f) * this.gv;" +
    // a held record sits on one sample; this DC blocker turns that into
    // silence instead of a constant offset (and the clicks it would cause)
    "      var y = s - this.x1 + 0.997 * this.y1; this.x1 = s; this.y1 = y;" +
    "      L[i] = y * this.fade; if (R !== L) R[i] = L[i];" +
    "    }" +
    "    if (++this.n % 4 === 0) this.port.postMessage({ pos: this.pos, vel: this.vel });" +
    "    return true; } }" +
    "registerProcessor('sp3-scratch', SP3Scratch);";

var scratchModule = null;
function loadScratchModule() {
    if (!scratchModule) {
        var url = URL.createObjectURL(new Blob([SCRATCH_CODE], { type: "application/javascript" }));
        scratchModule = graph.ctx.audioWorklet.addModule(url);
        scratchModule.catch(function() { scratchModule = null; });
    }
    return scratchModule;
}

// Decode the deck's stems one at a time (each full decode is big, so it's
// folded down to mono at half rate and let go before the next)
function prepareScratch(d) {
    if (d.scratchReady || d.scratchLoading || !graph || !graph.ctx.audioWorklet || !d.ready) return;
    var ctx = graph.ctx, sums = { inst: null, vox: null }, sr = 0;
    d.scratchLoading = loadScratchModule().then(function() {
        return d.parts.reduce(function(chain, p) {
            return chain.then(function() {
                return fetch(p.el.src).then(function(r) { return r.arrayBuffer(); }).then(function(b) {
                    return new Promise(function(res, rej) { ctx.decodeAudioData(b, res, rej); });
                }).then(function(buf) {
                    var step = buf.sampleRate >= 44100 ? 2 : 1, n = Math.floor(buf.length / step);
                    var l = buf.getChannelData(0), r = buf.numberOfChannels > 1 ? buf.getChannelData(1) : l;
                    var out = sums[p.kind] || (sums[p.kind] = new Float32Array(n));
                    for (var i = 0; i < n && i < out.length; i++) {
                        var j = i * step;
                        out[i] += step === 2 ? (l[j] + r[j] + l[j + 1] + r[j + 1]) * 0.25 : (l[j] + r[j]) * 0.5;
                    }
                    sr = buf.sampleRate / step;
                });
            });
        }, Promise.resolve());
    }).then(function() {
        var node = new AudioWorkletNode(ctx, "sp3-scratch", { numberOfInputs: 0, outputChannelCount: [2] });
        node.connect(d.eq.low);
        node.port.onmessage = function(e) { d.scratchPos = e.data.pos; };
        var transfer = [sums.inst.buffer];
        if (sums.vox) transfer.push(sums.vox.buffer);
        node.port.postMessage({ type: "load", inst: sums.inst, vox: sums.vox, sr: sr }, transfer);
        d.scratchNode = node;
        d.scratchReady = true;
        if (d.ui) d.ui.jog.classList.add("ready");
    }, function() { d.scratchLoading = null; });
}

function jogAngle(d, e) {
    var r = d.ui.jog.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
}

function grabJog(d, e) {
    if (!d.scratchReady) return false;
    ensureCtx();
    var wasPlaying = d.playing;
    d.scratchPos = songNow(d);
    if (wasPlaying) {
        d.parts.forEach(function(p) { p.el.pause(); });
        closeSpan(d);
    }
    d.scratching = true;
    d.wasPlaying = wasPlaying;
    d.handPos = d.scratchPos;
    d.lastAngle = jogAngle(d, e);
    clearTimeout(d.handBack);
    d.scratchNode.port.postMessage({ type: "gains", inst: d.on.inst ? 1 : 0, vox: d.on.vox ? 1 : 0 });
    d.scratchNode.port.postMessage({ type: "grab", pos: d.scratchPos, vel: wasPlaying ? d.rate : 0 });
    d.ui.jog.classList.add("scratching");
    return true;
}

function moveJog(d, e) {
    var a = jogAngle(d, e), da = a - d.lastAngle;
    if (da > 180) da -= 360;
    if (da < -180) da += 360;
    d.lastAngle = a;
    d.handPos += da / 360 * TURN_SECONDS * d.rate;
    d.scratchNode.port.postMessage({ type: "target", pos: d.handPos });
}

// Let go: a playing deck spins back up and hands over to the stems; a stopped
// one comes to rest where it was left
function releaseJog(d) {
    d.ui.jog.classList.remove("scratching");
    var node = d.scratchNode;
    node.port.postMessage({ type: d.wasPlaying ? "release" : "settle", vel: d.rate });
    d.handBack = setTimeout(function() {
        var t = ((d.scratchPos % d.length) + d.length) % d.length;
        d.scratching = false;
        d.pos = t;
        if (d.wasPlaying && d.playing) {
            d.parts.forEach(function(p) {
                try { p.el.currentTime = t; } catch (e) {}
                p.el.playbackRate = d.rate;
                p.el.play().catch(function() {});
            });
            openSpan(d);
        } else {
            seek(d, t);
        }
        node.port.postMessage({ type: "stop" });
    }, d.wasPlaying ? 160 : 120);
}

function openSpan(d) {
    if (d.on.vox && d.playing) d.voxSpans.push({ r0: nowReal(), s0: songNow(d), rate: d.rate, r1: null });
}
function closeSpan(d) {
    var s = d.voxSpans[d.voxSpans.length - 1];
    if (s && s.r1 === null) s.r1 = nowReal();
}

function play(d) {
    ensureCtx();
    if (!d.ready) { d.wantPlay = true; loadDeck(d); render(d); return; }
    d.parts.forEach(function(p) {
        try { p.el.currentTime = d.pos; } catch (e) {}
        p.el.playbackRate = d.rate;
        p.el.play().catch(function() {});
    });
    d.playing = true;
    if (d.sync) alignPhase(d);
    openSpan(d);
    render(d);
}

function pause(d) {
    d.wantPlay = false;
    d.pos = songNow(d);
    d.playing = false;
    d.parts.forEach(function(p) { p.el.pause(); });
    closeSpan(d);
    render(d);
}

function seek(d, t) {
    t = ((t % d.length) + d.length) % d.length;
    closeSpan(d);
    d.pos = t;
    if (d.ready) d.parts.forEach(function(p) { try { p.el.currentTime = t; } catch (e) {} });
    openSpan(d);
}

function setRate(d, r) {
    d.rate = clamp(r, 0.5, 2);
    closeSpan(d);
    d.parts.forEach(function(p) { p.el.playbackRate = d.rate; });
    openSpan(d);
    render(d);
}

function toggleStem(d, kind) {
    ensureCtx();
    d.on[kind] = !d.on[kind];
    d.parts.forEach(function(p) {
        if (p.kind === kind && p.gain) p.gain.gain.setTargetAtTime(d.on[kind] ? 1 : 0, graph.ctx.currentTime, 0.01);
    });
    if (kind === "vox") { if (d.on.vox) openSpan(d); else closeSpan(d); }
    if (d.scratchNode) d.scratchNode.port.postMessage({ type: "gains", inst: d.on.inst ? 1 : 0, vox: d.on.vox ? 1 : 0 });
    if (!d.playing && d.on[kind]) play(d);
    render(d);
}

function other(d) { return DECKS[d === DECKS[0] ? 1 : 0]; }

// SYNC: match the other deck's tempo (the browser keeps the pitch) and keep
// its bars lined up with the other deck's while it's on
function toggleSync(d) {
    d.sync = !d.sync;
    if (d.sync) {
        var o = other(d);
        o.sync = false;
        render(o);
        setRate(d, (o.bpm * o.rate) / d.bpm);
        alignPhase(d);
    } else {
        setRate(d, 1);
    }
    render(d);
}

function alignPhase(d) {
    var o = other(d);
    if (!d.playing || !o.playing || !d.ready || !o.ready) return 0;
    var barO = 240 / o.bpm, barD = 240 / d.bpm;
    var phase = (((songNow(o) - o.grid) / barO) % 1 + 1) % 1;
    var t = songNow(d), k = Math.round((t - d.grid) / barD - phase);
    var want = d.grid + (k + phase) * barD;
    var err = (want - t) / d.rate;
    if (Math.abs(err) > 0.025) seek(d, want);
    return err;
}

// Keep each deck's stems together, and synced decks on the beat
setInterval(function() {
    DECKS.forEach(function(d) {
        if (!d.playing || !d.ready || d.scratching) return;
        var t = inst(d).currentTime;
        d.parts.forEach(function(p, i) {
            if (i && Math.abs(p.el.currentTime - t) > 0.04) { try { p.el.currentTime = t; } catch (e) {} }
        });
        if (d.sync) {
            var o = other(d), want = (o.bpm * o.rate) / d.bpm;
            if (Math.abs(want - d.rate) > 0.001) setRate(d, want);
            alignPhase(d);
        }
    });
}, 300);

// ===== Vocal pads ============================================================
// Decoded on first open; each plays from its first sound, like the live player.
// A hit drops its waveform into the deck's acapella lane at the playhead.

var decoded = {};
function decode(src) {
    if (!decoded[src]) {
        var g = ensureCtx();
        decoded[src] = fetch(src + "?v=" + AUDIO_V).then(function(r) { return r.arrayBuffer(); }).then(function(b) {
            return new Promise(function(res, rej) { g.ctx.decodeAudioData(b, res, rej); });
        }).then(function(buf) {
            var ch = buf.getChannelData(0), sr = buf.sampleRate, i = 0, lim = Math.min(ch.length, sr / 2);
            while (i < lim && Math.abs(ch[i]) < 0.01) i++;
            var offset = i < lim ? Math.max(0, i / sr - 0.002) : 0;
            // its loudness, 100 times a second, for the lane
            var hop = Math.floor(sr / FPS), n = Math.ceil((ch.length - i) / hop), env = new Float32Array(n), peak = 1e-6;
            for (var k = 0; k < n; k++) {
                var m = 0;
                for (var j = i + k * hop, e = Math.min(ch.length, j + hop); j < e; j++) { var v = Math.abs(ch[j]); if (v > m) m = v; }
                env[k] = m;
                if (m > peak) peak = m;
            }
            for (k = 0; k < n; k++) env[k] = Math.pow(env[k] / peak, 0.6);
            var clip = { buffer: buf, offset: offset, env: env };
            decoded[src].clip = clip;
            return clip;
        });
        decoded[src].catch(function() { delete decoded[src]; });
    }
    return decoded[src];
}

function hitPad(d, pad) {
    var g = ensureCtx();
    if (!g || !pad) return;
    var src = pad.files[(pad.take = (pad.take || 0) + 1) % pad.files.length];
    var ready = decoded[src] && decoded[src].clip;
    (ready ? Promise.resolve(ready) : decode(src)).then(function(clip) {
        if (pad.voice) {
            try { pad.voice.g.gain.setTargetAtTime(0, g.ctx.currentTime, 0.008); pad.voice.s.stop(g.ctx.currentTime + 0.04); } catch (e) {}
        }
        var s = g.ctx.createBufferSource(), gn = g.ctx.createGain();
        s.buffer = clip.buffer;
        s.connect(gn);
        gn.connect(g.pads);
        var voice = { s: s, g: gn };
        pad.voice = voice;
        if (pad.btn) pad.btn.classList.add("on");
        s.onended = function() {
            if (pad.voice === voice) { pad.voice = null; if (pad.btn) pad.btn.classList.remove("on"); }
        };
        s.start(0, clip.offset);
        d.events.push({ r0: nowReal(), env: clip.env, label: pad.label });
    });
}

function stopPads() {
    DECKS.forEach(function(d) {
        d.pads.forEach(function(p) {
            if (p.voice) { try { p.voice.s.stop(); } catch (e) {} p.voice = null; }
            if (p.btn) p.btn.classList.remove("on");
        });
    });
}

// ===== Deck panels ===========================================================

function bind(code, btn, fn) {
    bindings[code] = { btn: btn, fn: fn };
    if (btn) {
        var t = el("span", "sp3-key", keyName(code));
        t.setAttribute("aria-hidden", "true");
        btn.appendChild(t);
        btn.setAttribute("aria-keyshortcuts", code);
    }
}
function press(node, fn) {
    var down = false;
    node.addEventListener("pointerdown", function(e) { if (e.button === 0) { down = true; fn(); } });
    node.addEventListener("click", function() { if (down) { down = false; return; } fn(); });
}

function buildDeck(d) {
    var p = el("div", "sp3-deck sp3-deck-" + d.id);
    p.style.setProperty("--deck", d.color);
    p.innerHTML =
        '<div class="sp3-head">' +
            '<span class="sp3-badge">' + d.id.toUpperCase() + '</span>' +
            '<div class="sp3-meta"><div class="sp3-title"></div><div class="sp3-artist"></div></div>' +
            '<div class="sp3-bpmbox"><div class="sp3-bpm"></div><div class="sp3-rate"></div></div>' +
        '</div>' +
        '<div class="sp3-times"><span class="sp3-elapsed">00:00.0</span><span class="sp3-state">STOP</span><span class="sp3-remain"></span></div>' +
        '<canvas class="sp3-overview" aria-label="Song overview, click to jump"></canvas>' +
        '<div class="sp3-main">' +
            '<div class="sp3-jog"><div class="sp3-ring"><i></i></div><div class="sp3-jogc"><b></b><span>BPM</span></div></div>' +
            '<div class="sp3-ctrls"></div>' +
        '</div>' +
        '<div class="sp3-padhead"><span>VOX PADS</span><span class="sp3-page"></span></div>' +
        '<div class="sp3-pads"></div>';
    body.querySelector('.sp3-slot[data-deck="' + d.id + '"]').appendChild(p);
    p.querySelector(".sp3-title").textContent = d.title;
    p.querySelector(".sp3-artist").textContent = d.artist;

    var ctrls = p.querySelector(".sp3-ctrls");
    function button(cls, label, aria, fn, key) {
        var b = el("button", "sp3-btn " + cls);
        b.type = "button";
        b.appendChild(el("span", "sp3-btn-label", label));
        b.setAttribute("aria-label", aria);
        press(b, fn);
        bind(key, b, fn);
        ctrls.appendChild(b);
        return b;
    }
    var ui = d.ui = { panel: p, loadPct: 0 };
    ui.play = button("sp3-play", "▶", "Play " + d.title, function() { d.playing || d.wantPlay ? pause(d) : play(d); }, d.keys.play);
    ui.sync = button("sp3-sync", "SYNC", "Sync " + d.title + " to the other deck", function() { toggleSync(d); }, d.keys.sync);
    ui.inst = button("sp3-stem", "INST", d.title + " instrumental", function() { toggleStem(d, "inst"); }, d.keys.inst);
    ui.vox = button("sp3-stem", "VOX", d.title + " acapella", function() { toggleStem(d, "vox"); }, d.keys.vox);

    // Pads, eight at a time, with pages
    var head = p.querySelector(".sp3-padhead");
    ui.pageLabel = p.querySelector(".sp3-page");
    var prev = el("button", "sp3-pagebtn", "‹"), next = el("button", "sp3-pagebtn", "›");
    prev.type = next.type = "button";
    prev.setAttribute("aria-label", "Previous pads");
    next.setAttribute("aria-label", "Next pads");
    var pages = Math.ceil(d.pads.length / 8);
    function turn(step) { d.page = (d.page + step + pages) % pages; renderPads(d); }
    press(prev, function() { turn(-1); });
    press(next, function() { turn(1); });
    bind(d.keys.prev, prev, function() { turn(-1); });
    bind(d.keys.next, next, function() { turn(1); });
    head.appendChild(prev);
    head.appendChild(next);
    var grid = p.querySelector(".sp3-pads");
    ui.slots = d.keys.pads.map(function(code, i) {
        var b = el("button", "sp3-pad");
        b.type = "button";
        b.appendChild(el("span", "sp3-pad-label"));
        press(b, function() { hitPad(d, d.pads[d.page * 8 + i]); });
        bind(code, b, function() { hitPad(d, d.pads[d.page * 8 + i]); });
        grid.appendChild(b);
        return b;
    });
    renderPads(d);

    // Overview: click anywhere to jump there
    ui.overview = p.querySelector(".sp3-overview");
    ui.overview.addEventListener("pointerdown", function(e) {
        e.stopPropagation();
        var r = ui.overview.getBoundingClientRect();
        seek(d, (e.clientX - r.left) / r.width * d.length);
    });
    ui.ring = p.querySelector(".sp3-ring");
    // Grab the platter to scratch
    ui.jog = p.querySelector(".sp3-jog");
    ui.jog.setAttribute("aria-label", d.title + " jog wheel: drag around to scratch");
    ui.jog.addEventListener("pointerdown", function(e) {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        if (!grabJog(d, e)) return;
        try { ui.jog.setPointerCapture(e.pointerId); } catch (err) {}
        function mv(ev) { moveJog(d, ev); }
        function up() {
            ui.jog.removeEventListener("pointermove", mv);
            ui.jog.removeEventListener("pointerup", up);
            ui.jog.removeEventListener("pointercancel", up);
            releaseJog(d);
        }
        ui.jog.addEventListener("pointermove", mv);
        ui.jog.addEventListener("pointerup", up);
        ui.jog.addEventListener("pointercancel", up);
    });
    ui.jogBpm = p.querySelector(".sp3-jogc b");
    ui.bpm = p.querySelector(".sp3-bpm");
    ui.rate = p.querySelector(".sp3-rate");
    ui.elapsed = p.querySelector(".sp3-elapsed");
    ui.remain = p.querySelector(".sp3-remain");
    ui.state = p.querySelector(".sp3-state");
    render(d);
}

function renderPads(d) {
    var pages = Math.ceil(d.pads.length / 8);
    d.ui.pageLabel.textContent = (d.page + 1) + "/" + pages;
    d.pads.forEach(function(p) { p.btn = null; });
    d.ui.slots.forEach(function(b, i) {
        var pad = d.pads[d.page * 8 + i];
        b.querySelector(".sp3-pad-label").textContent = pad ? pad.label : "";
        b.disabled = !pad;
        b.classList.toggle("on", !!(pad && pad.voice));
        if (pad) pad.btn = b;
    });
}

function render(d) {
    var ui = d.ui;
    if (!ui) return;
    var on = d.playing || d.wantPlay;
    ui.play.querySelector(".sp3-btn-label").textContent = on ? "❚❚" : "▶";
    ui.play.classList.toggle("on", on);
    ui.sync.classList.toggle("on", d.sync);
    ui.inst.classList.toggle("on", d.on.inst);
    ui.vox.classList.toggle("on", d.on.vox);
    var bpm = (d.bpm * d.rate).toFixed(1);
    ui.bpm.textContent = bpm;
    ui.jogBpm.textContent = bpm;
    var pct = (d.rate - 1) * 100;
    ui.rate.textContent = (pct >= 0 ? "+" : "") + pct.toFixed(1) + "%";
}

// ===== Mixer =================================================================

var mixer = (function() {
    var box = body.querySelector(".sp3-mixer");
    var vals = { "a-high": 0, "a-mid": 0, "a-low": 0, "b-high": 0, "b-mid": 0, "b-low": 0,
                 "a-fader": 0.85, "b-fader": 0.85, pads: 0.9, xf: 0.5 };
    var meters = {};

    function knob(id, label, min, max, def, fmtv) {
        var w = el("div", "sp3-knob-wrap");
        var k = el("div", "sp3-knob");
        k.setAttribute("role", "slider");
        k.setAttribute("tabindex", "0");
        k.setAttribute("aria-label", label);
        k.appendChild(el("i"));
        w.appendChild(k);
        w.appendChild(el("span", "sp3-knob-label", label.split(" ").pop()));
        function set(v) {
            vals[id] = clamp(v, min, max);
            var share = (vals[id] - min) / (max - min);
            k.style.setProperty("--turn", (share * 270 - 135) + "deg");
            k.setAttribute("aria-valuetext", fmtv(vals[id]));
            apply();
        }
        var y0, v0;
        k.addEventListener("pointerdown", function(e) {
            e.preventDefault(); e.stopPropagation();
            k.setPointerCapture(e.pointerId);
            y0 = e.clientY; v0 = vals[id];
            function mv(ev) { set(v0 + (y0 - ev.clientY) / 120 * (max - min)); }
            function up() { k.removeEventListener("pointermove", mv); k.removeEventListener("pointerup", up); }
            k.addEventListener("pointermove", mv);
            k.addEventListener("pointerup", up);
        });
        k.addEventListener("dblclick", function() { set(def); });
        k.addEventListener("keydown", function(e) {
            var s = (max - min) / 20;
            if (e.key === "ArrowUp" || e.key === "ArrowRight") set(vals[id] + s);
            else if (e.key === "ArrowDown" || e.key === "ArrowLeft") set(vals[id] - s);
            else return;
            e.preventDefault();
        });
        set(def);
        return w;
    }

    function fader(id, label) {
        var w = el("div", "sp3-fader-wrap");
        var t = el("div", "sp3-fader");
        t.setAttribute("role", "slider");
        t.setAttribute("tabindex", "0");
        t.setAttribute("aria-label", label);
        var cap = el("div", "sp3-fader-cap");
        t.appendChild(cap);
        var meter = el("div", "sp3-meter");
        meter.appendChild(el("i"));
        w.appendChild(meter);
        w.appendChild(t);
        meters[id] = meter.firstChild;
        function set(v) {
            vals[id] = clamp(v, 0, 1);
            cap.style.bottom = "calc(" + vals[id].toFixed(3) + " * (100% - 14px))";
            t.setAttribute("aria-valuenow", Math.round(vals[id] * 100));
            apply();
        }
        function fromY(e) { var r = t.getBoundingClientRect(); set(1 - (e.clientY - r.top - 7) / (r.height - 14)); }
        t.addEventListener("pointerdown", function(e) {
            e.preventDefault(); e.stopPropagation();
            t.setPointerCapture(e.pointerId); fromY(e);
            function mv(ev) { fromY(ev); }
            function up() { t.removeEventListener("pointermove", mv); t.removeEventListener("pointerup", up); }
            t.addEventListener("pointermove", mv);
            t.addEventListener("pointerup", up);
        });
        t.addEventListener("dblclick", function() { set(0.85); });
        t.addEventListener("keydown", function(e) {
            if (e.key === "ArrowUp") set(vals[id] + 0.05);
            else if (e.key === "ArrowDown") set(vals[id] - 0.05);
            else return;
            e.preventDefault();
        });
        set(vals[id]);
        return w;
    }

    var dbFmt = function(v) { return (v > 0 ? "+" : "") + v.toFixed(0) + " dB"; };
    var strips = el("div", "sp3-strips");
    DECKS.forEach(function(d) {
        var s = el("div", "sp3-strip sp3-strip-" + d.id);
        s.style.setProperty("--deck", d.color);
        s.appendChild(el("div", "sp3-strip-name", d.id.toUpperCase()));
        ["high", "mid", "low"].forEach(function(b) {
            s.appendChild(knob(d.id + "-" + b, d.id.toUpperCase() + " " + b.toUpperCase(), -26, 6, 0, dbFmt));
        });
        s.appendChild(fader(d.id + "-fader", "Channel " + d.id.toUpperCase()));
        strips.appendChild(s);
    });
    box.appendChild(strips);
    var padsRow = el("div", "sp3-padsvol");
    padsRow.appendChild(knob("pads", "VOX PADS", 0, 1, 0.9, function(v) { return Math.round(v * 100) + "%"; }));
    box.appendChild(padsRow);

    // the crossfader
    var xw = el("div", "sp3-xf-wrap");
    xw.innerHTML = '<span>A</span><div class="sp3-xf" role="slider" tabindex="0" aria-label="Crossfader"><div class="sp3-xf-cap"></div></div><span>B</span>';
    var xt = xw.querySelector(".sp3-xf"), xc = xw.querySelector(".sp3-xf-cap");
    function setX(v) {
        vals.xf = clamp(v, 0, 1);
        xc.style.left = "calc(" + vals.xf.toFixed(3) + " * (100% - 12px))";
        apply();
    }
    function xFrom(e) { var r = xt.getBoundingClientRect(); setX((e.clientX - r.left - 6) / (r.width - 12)); }
    xt.addEventListener("pointerdown", function(e) {
        e.preventDefault(); e.stopPropagation();
        xt.setPointerCapture(e.pointerId); xFrom(e);
        function mv(ev) { xFrom(ev); }
        function up() { xt.removeEventListener("pointermove", mv); xt.removeEventListener("pointerup", up); }
        xt.addEventListener("pointermove", mv);
        xt.addEventListener("pointerup", up);
    });
    xt.addEventListener("dblclick", function() { setX(0.5); });
    xt.addEventListener("keydown", function(e) {
        if (e.key === "ArrowLeft") setX(vals.xf - 0.05);
        else if (e.key === "ArrowRight") setX(vals.xf + 0.05);
        else return;
        e.preventDefault();
    });
    box.appendChild(xw);
    var hint = el("div", "sp3-hint", "[ ] crossfader");
    box.appendChild(hint);
    setX(0.5);

    function apply() {
        if (!graph) return;
        var a = Math.min(1, Math.cos(vals.xf * Math.PI / 2) * Math.SQRT2);
        var b = Math.min(1, Math.sin(vals.xf * Math.PI / 2) * Math.SQRT2);
        DECKS.forEach(function(d, i) {
            if (!d.eq) return;
            d.eq.high.gain.value = vals[d.id + "-high"];
            d.eq.mid.gain.value = vals[d.id + "-mid"];
            d.eq.low.gain.value = vals[d.id + "-low"];
            d.fader.gain.value = vals[d.id + "-fader"];
            d.xf.gain.value = i ? b : a;
        });
        graph.pads.gain.value = vals.pads;
    }

    function drawMeters() {
        DECKS.forEach(function(d) {
            var m = meters[d.id + "-fader"];
            if (!m) return;
            var level = 0;
            if (d.meter && d.playing) {
                d.meter.getFloatTimeDomainData(d.meterBuf);
                for (var i = 0; i < d.meterBuf.length; i++) level = Math.max(level, Math.abs(d.meterBuf[i]));
            }
            m.style.height = Math.round(clamp(level * 1.1, 0, 1) * 100) + "%";
        });
    }

    return { apply: apply, nudgeX: function(s) { setX(vals.xf + s); }, drawMeters: drawMeters };
})();

// ===== Drawing ===============================================================

var dpr = 1;
function sizeCanvas(c) {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(10, Math.round(c.clientWidth)), h = Math.max(10, Math.round(c.clientHeight));
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
        return true;
    }
    return false;
}

function drawOverviewBase(d) {
    var c = d.ui.overview;
    if (!waves || !c.clientWidth) return;
    sizeCanvas(c);
    var w = waves[d.wave.inst], x2 = c.getContext("2d"), W = c.width, H = c.height, s = [0, 0, 0];
    var base = document.createElement("canvas");
    base.width = W; base.height = H;
    var b = base.getContext("2d");
    for (var x = 0; x < W; x++) {
        sample(w, x / W * d.length, (x + 1) / W * d.length, s);
        var amp = Math.max(s[0], s[1], s[2]) / 255, h = Math.max(1, amp * H * 0.9);
        b.fillStyle = bandColor(s[0], s[1], s[2], 0.9);
        b.fillRect(x, (H - h) / 2, 1, h);
    }
    d.ui.overviewBase = base;
}

function drawOverview(d) {
    var c = d.ui.overview;
    if (sizeCanvas(c) || !d.ui.overviewBase) drawOverviewBase(d);
    var x2 = c.getContext("2d"), W = c.width, H = c.height;
    x2.clearRect(0, 0, W, H);
    if (d.ui.overviewBase) {
        x2.drawImage(d.ui.overviewBase, 0, 0);
        var px = songNow(d) / d.length * W;
        x2.fillStyle = "rgba(0,0,0,0.45)";
        x2.fillRect(0, 0, px, H);
        x2.fillStyle = "#fff";
        x2.fillRect(Math.round(px), 0, Math.max(1, dpr), H);
    }
}

var LANE_H = 50, LANE_GAP = 6, LABEL_W = 0;
function drawWaves() {
    sizeCanvas(waveCanvas);
    var W = waveCanvas.width, H = waveCanvas.height, k = dpr;
    wctx.setTransform(1, 0, 0, 1, 0, 0);
    wctx.clearRect(0, 0, W, H);
    var X = Math.round(W * 0.42), pps = zoom * k, now = nowReal(), s = [0, 0, 0];
    var lh = LANE_H * k, gap = LANE_GAP * k;
    var lanes = [
        { d: DECKS[0], kind: "inst" }, { d: DECKS[1], kind: "inst" },
        { d: DECKS[0], kind: "vox" }, { d: DECKS[1], kind: "vox" }
    ];
    var top = 4 * k;
    lanes.forEach(function(L, li) {
        var y0 = top + li * (lh + gap) + (li >= 2 ? gap * 2 : 0), mid = y0 + lh / 2, d = L.d;
        wctx.fillStyle = li < 2 ? "#0b0d12" : "#0d0b10";
        wctx.fillRect(0, y0, W, lh);
        if (waves) {
            // The lanes are worked out with time running right-to-left, then
            // drawn mirrored, so the music scrolls left to right: what's
            // coming is on the left, what's played drifts off to the right
            wctx.setTransform(-1, 0, 0, 1, W, 0);
            if (L.kind === "inst") drawInstLane(d, y0, lh, mid, W, X, pps, s, k);
            else drawVoxLane(d, y0, lh, mid, W, X, pps, now, s, k);
            wctx.setTransform(1, 0, 0, 1, 0, 0);
        }
        // lane name
        wctx.font = "bold " + (9 * k) + "px Tahoma, sans-serif";
        wctx.fillStyle = d.color;
        wctx.fillText(d.id.toUpperCase() + " " + (L.kind === "inst" ? "INSTRUMENTAL" : "ACAPELLA"), 6 * k, y0 + 11 * k);
    });
    // the "acapella" divider
    var yDiv = top + 2 * (lh + gap) + gap * 0.5;
    wctx.fillStyle = "rgba(255,255,255,0.12)";
    wctx.fillRect(0, yDiv, W, Math.max(1, k));
    // pad names, drawn unmirrored at the start of each clip
    wctx.font = (9 * k) + "px Tahoma, sans-serif";
    wctx.fillStyle = "#fff";
    padLabels.forEach(function(l) {
        var tw = wctx.measureText(l.text).width;
        wctx.fillText(l.text, Math.min(W - 2 * k, W - l.u) - tw, l.y);
    });
    padLabels = [];
    // playhead, where the mirror puts it
    var P = W - X;
    wctx.fillStyle = "#ff3b3b";
    wctx.fillRect(P - k, 0, 2 * k, H);
    wctx.beginPath();
    wctx.moveTo(P - 6 * k, 0); wctx.lineTo(P + 6 * k, 0); wctx.lineTo(P, 7 * k); wctx.closePath();
    wctx.fill();
}
var padLabels = [];

function drawInstLane(d, y0, lh, mid, W, X, pps, s, k) {
    var w = waves[d.wave.inst], t0 = songNow(d), rate = d.rate;
    var dim = d.on.inst ? 1 : 0.28;
    for (var x = 0; x < W; x += 1) {
        var ta = t0 + (x - X) / pps * rate, tb = t0 + (x + 1 - X) / pps * rate;
        sample(w, ta, tb, s);
        var amp = Math.max(s[0], s[1], s[2]) / 255, h = Math.max(1, amp * lh * 0.92);
        wctx.fillStyle = bandColor(s[0], s[1], s[2], (x < X ? 0.55 : 1) * dim);
        wctx.fillRect(x, mid - h / 2, 1, h);
    }
    // beat grid: a tick per beat, taller on the bar
    var beat = 60 / d.bpm, first = Math.ceil((t0 - X / pps * rate - d.grid) / beat);
    var last = Math.floor((t0 + (W - X) / pps * rate - d.grid) / beat);
    for (var b = first; b <= last; b++) {
        var x2 = X + ((d.grid + b * beat) - t0) / rate * pps, bar = ((b % 4) + 4) % 4 === 0;
        wctx.fillStyle = bar ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.18)";
        wctx.fillRect(Math.round(x2), y0, Math.max(1, k), bar ? lh : 6 * k);
        if (bar) wctx.fillRect(Math.round(x2) - 2 * k, y0 + lh - 3 * k, 5 * k, 3 * k);
    }
}

// The acapella lane only shows voice that's actually playing: stretches of
// the VOX stem (real time, mapped back to the song) and the pads' clips
function drawVoxLane(d, y0, lh, mid, W, X, pps, now, s, k) {
    var w = waves[d.wave.vox], col = d.color;
    // the VOX stem
    d.voxSpans.forEach(function(sp) {
        var open = sp.r1 === null;
        var xa = Math.max(0, Math.floor(X + (sp.r0 - now) * pps));
        var xb = open ? (d.playing ? W : X) : Math.min(W, Math.ceil(X + (sp.r1 - now) * pps));
        for (var x = xa; x < xb; x++) {
            var r = now + (x - X) / pps, t, t2;
            if (x >= X && open) { t = songNow(d) + (x - X) / pps * d.rate; t2 = t + d.rate / pps; }
            else { t = sp.s0 + (r - sp.r0) * sp.rate; t2 = t + sp.rate / pps; }
            sample(w, t, t2, s);
            var amp = Math.max(s[0], s[1], s[2]) / 255;
            if (amp < 0.04) continue;
            var h = amp * lh * 0.92;
            wctx.fillStyle = bandColor(s[0] * 0.4, s[1], s[2] * 1.4, x < X ? 0.6 : 0.95);
            wctx.fillRect(x, mid - h / 2, 1, h);
        }
    });
    // the pads
    d.events.forEach(function(ev) {
        var x0 = X + (ev.r0 - now) * pps, step = pps / FPS;
        wctx.fillStyle = col;
        for (var i = 0; i < ev.env.length; i++) {
            var x = x0 + i * step;
            if (x < -step || x > W) continue;
            var h = Math.max(1, ev.env[i] * lh * 0.88);
            wctx.globalAlpha = x < X ? 0.6 : 1;
            wctx.fillRect(x, mid - h / 2, Math.max(1, step), h);
        }
        wctx.globalAlpha = 1;
        if (x0 + 4 * k < W && x0 + ev.env.length * step > 0) {
            padLabels.push({ text: ev.label, u: Math.max(2 * k, x0 + 3 * k), y: y0 + lh - 5 * k });
        }
    });
    // forget what's scrolled off the left
    var cut = now - X / pps - 1;
    d.events = d.events.filter(function(ev) { return ev.r0 + ev.env.length / FPS > cut; });
    d.voxSpans = d.voxSpans.filter(function(sp) { return sp.r1 === null || sp.r1 > cut; });
}

function drawDecks() {
    DECKS.forEach(function(d) {
        var ui = d.ui, t = songNow(d);
        ui.elapsed.textContent = fmt(t);
        ui.remain.textContent = "-" + fmt(d.length - t);
        ui.state.textContent = d.wantPlay && !d.ready ? "LOADING " + Math.round(ui.loadPct * 100) + "%" :
            d.playing ? (d.sync ? "SYNC" : "PLAY") : (t > 0 ? "PAUSE" : "STOP");
        // a record turns at 33 1/3: 0.555 turns a second, at the deck's speed
        ui.ring.style.transform = "rotate(" + ((t / d.rate) * 0.5555 * 360 % 360) + "deg)";
        drawOverview(d);
    });
}

function frame() {
    if (win.getClientRects().length) {
        drawWaves();
        drawDecks();
        mixer.drawMeters();
    }
    requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Zoom
body.querySelectorAll(".sp3-zoom button").forEach(function(b) {
    b.addEventListener("click", function() {
        zoom = clamp(zoom * (b.getAttribute("data-z") === "1" ? 1.4 : 1 / 1.4), 30, 400);
    });
});

// ===== Keyboard ==============================================================
// Every button has a key in its corner; only while this window is open

document.addEventListener("keydown", function(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (!win.getClientRects().length) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.code === "BracketLeft" || e.code === "BracketRight") {
        e.preventDefault();
        mixer.nudgeX(e.code === "BracketLeft" ? -0.05 : 0.05);
        return;
    }
    var b = bindings[e.code];
    if (!b) return;
    e.preventDefault();
    if (e.repeat) return;
    if (b.btn) b.btn.classList.add("pressed");
    b.fn();
});
document.addEventListener("keyup", function() {
    body.querySelectorAll(".pressed").forEach(function(n) { n.classList.remove("pressed"); });
});

// ===== Opening and closing ===================================================
// Hidden (the X, or switching to another version) stops everything.

new MutationObserver(function() {
    if (!win.getClientRects().length) {
        DECKS.forEach(function(d) { if (d.playing || d.wantPlay) pause(d); });
        stopPads();
        DECKS.forEach(function(d) {
            if (d.scratchNode) d.scratchNode.port.postMessage({ type: "stop" });
            d.scratching = false;
        });
    }
}).observe(win, { attributes: true, attributeFilter: ["style"] });

PlayerVersions.register("stems", 3, { win: win, open: function() {
    ensureCtx();
    DECKS.forEach(function(d) {
        loadDeck(d);
        d.pads.forEach(function(p) { p.files.forEach(function(f) { decode(f).catch(function() {}); }); });
    });
    wavesReady.then(function() { DECKS.forEach(drawOverviewBase); });
} });

})();
