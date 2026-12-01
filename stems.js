// stem player - two songs on one desk. Each song is a deck with a button per
// stem (the instrumental, plus every part we have) that loops until you press
// it again, and a grid of vocal pads, trimmed so the voice lands the instant
// you hit one, like the bell in the Yeat player: Howl's acapella line by line
// from the lyrics, in a tab per part of the song, and short shots of Carti
// plus his ad-libs. The mixer
// sits between the decks: a fader per deck, one for the pads, and a
// crossfader.
//
// Built like radio.js: loaded after main.js, on its shell (buildWindowChrome,
// showPopup, windowIcons), before main.js's document.ready, so the taskbar
// tracks the window. The audio lives in stems/, bounced from the mixes and
// stems in playboi/ (see the README's "stem player" section).
(function() {
"use strict";

// Every button has a key, by physical position (KeyboardEvent.code), so it
// works whatever the keyboard layout. Pads: Howl under the left hand, Carti
// under the right. Shift + the number row switches stems; 5 and 6 play/pause
// each deck, with Shift to stop; [ and ] slide the crossfader.
var KEYS_A = ["Digit1", "Digit2", "Digit3", "Digit4", "KeyQ", "KeyW", "KeyE", "KeyR",
              "KeyA", "KeyS", "KeyD", "KeyF", "KeyZ", "KeyX", "KeyC", "KeyV"];
var KEYS_B = ["Digit7", "Digit8", "Digit9", "Digit0", "KeyU", "KeyI", "KeyO", "KeyP",
              "KeyJ", "KeyK", "KeyL", "Semicolon", "KeyM", "Comma", "Period", "Slash"];

var DECKS = [
    { id: "a", song: "HOWL (LIKE MONKEY)", artist: "WARMLECHE", bpm: 118, length: 190.8, dir: "stems/howl/",
      stems: [
        { id: "instrumental", label: "INSTRUMENTAL", key: "Shift+Digit1" },
        { id: "lead", label: "LEAD VOX", key: "Shift+Digit2" },
        { id: "harms", label: "HARMS", key: "Shift+Digit3" },
        { id: "click", label: "CLICK", key: "Shift+Digit4" }
      ],
      playKey: "Digit5", stopKey: "Shift+Digit5",
      // The acapella cut line by line from the lyrics (line-01.mp3 on, in
      // this order), a tab per part of the song. The pads' keys play
      // whichever tab is open.
      sections: [
        { name: "VERSE 1", key: "Shift+KeyQ", lines: [
            "way up in a tree", "looking down on me", "fat cats say", "i sound like howling monkey",
            "but i'm a little mole", "working on his soul", "digging up some holes", "for my dogs to crawl in",
            "like spiders in a net", "weaving up a thread", "that's the worldwide web", "and it's spinning around",
            "in the underground", "what's lost is never found", "orpheus still searching", "for his lost lover"] },
        { name: "HOOK", key: "Shift+KeyW", lines: [
            "following in footsteps", "bigger than our own", "rewriting history", "from our telephones",
            "i've been called an outlaw", "just for crossing in", "i ain't playing games, boy", "i'm ready for a win",
            "but you can get lost for so long"] },
        { name: "VERSE 2", key: "Shift+KeyE", lines: [
            "oedipus still searching", "for his lost mother", "they call me a criminal", "they call me alien",
            "but i know i'm big time", "i got a big dream", "with my hombres", "heat up the leche",
            "let it get warm", "pour it on my skin, baby", "let's make some porn", "i am just an animal"] },
        { name: "OUTRO", key: "Shift+KeyR", lines: [
            "so i'ma howl like mon", "key-ey ah ah", "ee ee aha aha", "oo-oo aha aha", "ah ah aha aha"] }
      ],
      keys: KEYS_A },
    { id: "b", song: "LOCATION", artist: "PLAYBOI CARTI", bpm: 84, length: 168.6, dir: "stems/location/",
      stems: [
        { id: "instrumental", label: "INSTRUMENTAL", key: "Shift+Digit7" },
        { id: "drums", label: "DRUMS", key: "Shift+Digit8" },
        { id: "bass", label: "BASS", key: "Shift+Digit9" },
        { id: "other", label: "OTHER", key: "Shift+Digit0" },
        { id: "guitar", label: "GUITAR", key: "Shift+Minus" },
        { id: "vocals", label: "VOCALS", key: "Shift+Equal" }
      ],
      playKey: "Digit6", stopKey: "Shift+Digit6",
      shots: 16, keys: KEYS_B,
      // Short names for the 16 lines (vox-01.mp3 on), by what each one is -
      // a nickname, not the lyric
      titles: ["intro", "car", "stars", "cop", "drop", "diamonds", "neck", "crazy",
               "baby1", "baby2", "lady", "shawty", "kitchen", "stage", "location", "dope"],
      // takes > 1 round-robins through name-1.mp3 ... name-N.mp3
      adlibs: [
        { id: "haha", label: "HAHAHA", key: "KeyT" },
        { id: "what", label: "WHAT", key: "KeyY" },
        { id: "fweh", label: "FWEH", key: "KeyG", takes: 7 },
        { id: "filthy", label: "FILTHY", key: "KeyH" },
        // four different "yuh"s from the vocal stem, on Shift + the same keys
        { id: "yuhh-1", label: "yuhh1", key: "Shift+KeyT" },
        { id: "yuhh-2", label: "yuhh2", key: "Shift+KeyY" },
        { id: "yuhh-3", label: "yuhh3", key: "Shift+KeyG" },
        { id: "yuhh-4", label: "yuhh4", key: "Shift+KeyH" }
      ] }
];

// Bump when any audio is re-bounced, so browsers don't play a cached copy
// (2: Howl's instrumental re-separated with Demucs; 3: Howl lines re-cut to
// full length, Carti's shots re-picked as 16 different whole lines;
// 4: the yuhh ad-libs)
var STEMS_AUDIO_VERSION = 4;

var FADERS = [
    { id: "a", label: "HOWL", min: 0, max: 100, value: 80 },
    { id: "pads", label: "PADS", min: 0, max: 100, value: 90 },
    { id: "b", label: "CARTI", min: 0, max: 100, value: 80 }
];

var faderValues = {};
var xfade = 0.5;           // 0 = all Howl, 1 = all Carti
var graph = null;          // made on the first press: browsers only allow audio after a click
var allPads = [];
var bindings = {};         // "Shift+Digit1" -> { btn, fn }

var KEY_NAMES = { Semicolon: ";", Comma: ",", Period: ".", Slash: "/", Minus: "-", Equal: "=",
                  BracketLeft: "[", BracketRight: "]" };
function keyName(combo) {
    var shift = combo.indexOf("Shift+") === 0;
    var code = shift ? combo.slice(6) : combo;
    var name = KEY_NAMES[code] || code.replace(/^(Digit|Key)/, "");
    return (shift ? "⇧" : "") + name;
}

// Gives a button its key, and prints the key in the button's corner
function bind(combo, btn, fn) {
    keyTag(btn, combo);
    bindKey(combo, function() { return btn; }, fn);
}
function keyTag(btn, combo) {
    var tag = el("span", "stems-key", keyName(combo));
    tag.setAttribute("aria-hidden", "true");
    btn.appendChild(tag);
    btn.setAttribute("aria-keyshortcuts", combo);
}
// For a key whose button changes (Howl's pads follow the open tab)
function bindKey(combo, getBtn, fn) {
    bindings[combo] = { getBtn: getBtn, fn: fn };
}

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

// Buttons act on the press, not the release - a click only fires once the
// finger comes back up, which is a beat late for a drum pad. Keyboard
// presses (Enter / Space) still arrive as clicks with no pointer behind them.
function onPress(node, fn) {
    var pressed = false;
    node.addEventListener("pointerdown", function(e) {
        if (e.button !== 0) return;
        pressed = true;
        fn(e);
    });
    node.addEventListener("click", function(e) {
        if (pressed) {
            pressed = false;
            return;
        }
        fn(e);
    });
}

// ===== The window ============================================================

var win = el("div", "popup-window");
win.id = "stems-window";
win.appendChild(buildWindowChrome(win, "STEM PLAYER"));
windowIcons["stems-window"] = "stem-player-icon.svg";

var body = el("div", "popup-inner-wrapper radio-inner stems-inner");
body.innerHTML =
    '<div class="radio-lcd stems-lcd">' +
        '<div class="stems-lcd-deck" data-deck="a"></div>' +
        '<canvas class="radio-spectrum" width="300" height="44"></canvas>' +
        '<div class="stems-lcd-deck" data-deck="b"></div>' +
    '</div>' +
    '<div class="stems-desk">' +
        '<div class="stems-deck-slot" data-deck="a"></div>' +
        '<div class="stems-mixer">' +
            '<div class="radio-mixer-label"><span>MIXER</span></div>' +
            '<div class="radio-faders stems-faders"></div>' +
            '<div class="stems-xfade-ends"><span>A <i class="stems-key">[</i></span><span class="stems-xfade-value">50/50</span><span><i class="stems-key">]</i> B</span></div>' +
            '<div class="stems-xfade" role="slider" tabindex="0" aria-label="Crossfader, Howl to Carti" aria-valuemin="0" aria-valuemax="100">' +
                '<div class="stems-xfade-knob"></div>' +
            '</div>' +
            '<div class="radio-fader-label stems-xfade-label">CROSSFADER</div>' +
            '<div class="radio-mixer-label stems-rec-label"><span>RECORD</span></div>' +
            '<div class="stems-rec-row">' +
                '<button type="button" class="radio-btn stems-rec-btn" aria-label="Record"><i class="stems-rec-dot"></i><span class="stems-rec-text">REC</span></button>' +
                '<span class="stems-rec-time">0:00</span>' +
            '</div>' +
            '<button type="button" class="radio-btn stems-save-btn" disabled>SAVE MP3</button>' +
            '<div class="stems-rec-status" aria-live="polite">hit REC, play, hit it again to stop</div>' +
        '</div>' +
        '<div class="stems-deck-slot" data-deck="b"></div>' +
    '</div>';
win.appendChild(body);
document.body.insertBefore(win, document.querySelector("footer"));
$(win).draggable({ handle: ".windows-header-wrapper" });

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
    var ctx = new Ctx({ latencyHint: "interactive" });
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

// Equal-power crossfade, scaled so the middle is full level for both decks,
// times each deck's own fader
function applyMix() {
    var a = Math.min(1, Math.cos(xfade * Math.PI / 2) * Math.SQRT2);
    var b = Math.min(1, Math.sin(xfade * Math.PI / 2) * Math.SQRT2);
    if (!graph) return;
    graph.buses.a.gain.value = a * faderValues.a / 100;
    graph.buses.b.gain.value = b * faderValues.b / 100;
    graph.pads.gain.value = faderValues.pads / 100;
}

// ===== Loading ===============================================================
// Everything is fetched as soon as the window opens, a few files at a time:
// the pads first (small, and they have to be instant), then each deck's
// instrumental, then the other stems.
var queue = [];
var inFlight = 0;
function enqueue(job) {
    queue.push(job);
    pump();
}
function pump() {
    while (inFlight < 3 && queue.length) {
        inFlight++;
        queue.shift()().catch(function() {}).then(function() {
            inFlight--;
            pump();
        });
    }
}
var preloaded = false;
function preloadAll() {
    if (preloaded) return;
    preloaded = true;
    allPads.forEach(function(pad) {
        pad.files.forEach(function(f) { enqueue(function() { return decodeFile(f); }); });
    });
    DECKS.forEach(function(d) { enqueue(function() { return d.loadStem(d.stems[0]); }); });
    DECKS.forEach(function(d) {
        d.stems.slice(1).forEach(function(s) { enqueue(function() { return d.loadStem(s); }); });
    });
}

// ===== Decks =================================================================
// A deck's stems are <audio> elements playing from blob URLs; the ones
// switched on play together and get nudged back into line if they drift.

function makeDeck(deck) {
    deck.pos = 0;
    deck.playing = false;
    deck.duration = deck.length;

    var col = el("div", "stems-deck stems-deck-" + deck.id);
    var head = el("div", "stems-deck-head");
    head.appendChild(el("span", "stems-deck-title", deck.song));
    head.appendChild(el("span", "stems-deck-artist", deck.artist + " · " + deck.bpm + " BPM"));
    col.appendChild(head);

    // The deck's corner of the LCD: name, state, time, and a seek bar
    var lcd = body.querySelector('.stems-lcd-deck[data-deck="' + deck.id + '"]');
    var top = el("div", "radio-lcd-row");
    top.appendChild(el("span", "stems-lcd-name", deck.id.toUpperCase() + " · " + deck.song));
    var lcdState = el("span", "radio-state", "STOP");
    top.appendChild(lcdState);
    lcd.appendChild(top);
    var seekRow = el("div", "stems-seek-row");
    var seek = el("div", "radio-seek stems-seek");
    seek.setAttribute("role", "slider");
    seek.setAttribute("tabindex", "0");
    seek.setAttribute("aria-label", deck.song + " position");
    var seekFill = el("div", "radio-seek-fill");
    seek.appendChild(seekFill);
    var lcdTime = el("span", "stems-lcd-time", "0:00");
    seekRow.appendChild(seek);
    seekRow.appendChild(lcdTime);
    lcd.appendChild(seekRow);

    // STEMS, with the deck's play / stop on the same line
    var stemsHead = el("div", "stems-section");
    stemsHead.appendChild(el("span", null, "STEMS"));
    var playBtn = el("button", "radio-btn stems-play");
    playBtn.type = "button";
    var stopBtn = el("button", "radio-btn stems-stop");
    stopBtn.type = "button";
    stopBtn.setAttribute("aria-label", "Stop " + deck.song);
    stopBtn.appendChild(el("i", "stems-stop-icon"));
    var transport = el("span", "stems-transport");
    transport.appendChild(playBtn);
    transport.appendChild(stopBtn);
    stemsHead.appendChild(transport);
    col.appendChild(stemsHead);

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
        onPress(btn, function() { toggleStem(stem); });
        if (stem.key) bind(stem.key, btn, function() { toggleStem(stem); });
        wrap.appendChild(btn);
        stemRow.appendChild(wrap);
        stem.btn = btn;
    });
    col.appendChild(stemRow);

    if (deck.sections) {
        // Lyric pads, a tab per part of the song
        var head2 = el("div", "stems-section");
        head2.appendChild(el("span", null, "VOCALS"));
        var tabs = el("span", "stems-tabs");
        tabs.setAttribute("role", "tablist");
        head2.appendChild(tabs);
        col.appendChild(head2);
        var lineNo = 0;
        deck.sections.forEach(function(sec, si) {
            var grid = el("div", "stems-pads stems-lyric-pads");
            grid.setAttribute("role", "tabpanel");
            sec.pads = sec.lines.map(function(line, i) {
                lineNo++;
                var pad = { files: [deck.dir + "line-" + String(lineNo).padStart(2, "0") + ".mp3"], label: line, slotKey: deck.keys[i] };
                grid.appendChild(makePad(pad, deck));
                return pad;
            });
            sec.grid = grid;
            col.appendChild(grid);
            var tab = el("button", "stems-tab", sec.name);
            tab.type = "button";
            tab.setAttribute("role", "tab");
            onPress(tab, function() { showSection(si); });
            bind(sec.key, tab, function() { showSection(si); });
            tabs.appendChild(tab);
            sec.tab = tab;
        });
        deck.keys.forEach(function(code, i) {
            bindKey(code, function() {
                var p = deck.sections[deck.section].pads[i];
                return p && p.btn;
            }, function() {
                var p = deck.sections[deck.section].pads[i];
                if (p) hitPad(p);
            });
        });
        var showSection = function(si) {
            deck.section = si;
            deck.sections.forEach(function(sec, j) {
                sec.grid.hidden = j !== si;
                sec.tab.classList.toggle("on", j === si);
                sec.tab.setAttribute("aria-selected", j === si ? "true" : "false");
            });
        };
        showSection(0);
    } else {
        col.appendChild(el("div", "stems-section", "VOCALS"));
        var grid = el("div", "stems-pads");
        for (var i = 0; i < deck.shots; i++) {
            var n = String(i + 1).padStart(2, "0");
            grid.appendChild(makePad({ files: [deck.dir + "vox-" + n + ".mp3"], label: deck.titles ? deck.titles[i] : "VOX " + n, key: deck.keys[i] }, deck));
        }
        col.appendChild(grid);
    }

    if (deck.adlibs) {
        col.appendChild(el("div", "stems-section", "AD-LIBS"));
        var adGrid = el("div", "stems-pads stems-adlibs");
        deck.adlibs.forEach(function(a) {
            var files = [];
            if (a.takes) for (var t = 1; t <= a.takes; t++) files.push(deck.dir + a.id + "-" + t + ".mp3");
            else files.push(deck.dir + a.id + ".mp3");
            adGrid.appendChild(makePad({ files: files, label: a.label, key: a.key }, deck));
        });
        col.appendChild(adGrid);
    }

    body.querySelector('.stems-deck-slot[data-deck="' + deck.id + '"]').appendChild(col);

    function active() {
        return deck.stems.filter(function(s) { return s.on; });
    }

    // The deck's clock: the first switched-on stem that's actually playing.
    // Until one is (the first is still loading), the deck holds where it was.
    function now() {
        var c = deck.playing && active().filter(function(s) { return s.loaded && !s.audio.paused; })[0];
        return c ? c.audio.currentTime : deck.pos;
    }

    // Each stem is fetched whole and played from a blob URL. A blob is
    // seekable whatever the server, so stems joining mid-song land in the
    // right place (a server that ignores range requests, like
    // `python -m http.server`, would put them back at 0:00).
    function loadStem(stem) {
        if (!stem.ready) {
            stem.ready = fetch(deck.dir + stem.id + ".mp3?v=" + STEMS_AUDIO_VERSION).then(function(r) {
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
        if (!stem.loaded) stem.btn.classList.add("loading");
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
        // nothing picked yet: the play button starts the instrumental
        if (!active().length) deck.stems[0].on = true;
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
        deck.pos = Math.max(0, Math.min(deck.duration - 0.05, t));
        active().forEach(function(s) {
            if (s.loaded) try { s.audio.currentTime = deck.pos; } catch (e) {}
        });
        render();
    }

    function playPause() {
        if (deck.playing) pause();
        else play();
    }
    onPress(playBtn, playPause);
    onPress(stopBtn, stop);
    bind(deck.playKey, playBtn, playPause);
    bind(deck.stopKey, stopBtn, stop);
    seek.addEventListener("pointerdown", function(e) {
        e.stopPropagation();
        var r = seek.getBoundingClientRect();
        seekTo((e.clientX - r.left) / r.width * deck.duration);
    });
    seek.addEventListener("keydown", function(e) {
        if (e.key === "ArrowRight") seekTo(now() + 5);
        else if (e.key === "ArrowLeft") seekTo(now() - 5);
        else return;
        e.preventDefault();
    });
    deck.stems[0].audio.addEventListener("loadedmetadata", function() {
        if (deck.stems[0].audio.duration) deck.duration = deck.stems[0].audio.duration;
    });

    function render() {
        deck.stems.forEach(function(s) {
            s.btn.classList.toggle("on", s.on);
            s.btn.setAttribute("aria-pressed", s.on ? "true" : "false");
        });
        var n = active().length;
        lcdState.textContent = deck.playing ? "▶ " + n + (n === 1 ? " STEM" : " STEMS") : (deck.pos > 0 ? "PAUSE" : "STOP");
        lcd.classList.toggle("is-playing", deck.playing);
        playBtn.innerHTML = deck.playing ? '<i class="radio-pause-icon"></i>' : "&#9654;";
        playBtn.setAttribute("aria-label", (deck.playing ? "Pause " : "Play ") + deck.song);
        renderTime();
    }

    function renderTime() {
        var t = now();
        lcdTime.textContent = clock(t) + " / " + clock(deck.duration);
        seekFill.style.width = (t / deck.duration * 100) + "%";
    }

    // Keep the playing stems together: the first one switched on is the
    // clock, and any other that's drifted more than 60 ms is pulled back
    function sync() {
        var on = active().filter(function(s) { return s.loaded && !s.audio.paused; });
        if (!deck.playing || on.length < 2) return;
        var t = on[0].audio.currentTime;
        on.slice(1).forEach(function(s) {
            if (Math.abs(s.audio.currentTime - t) > 0.06) {
                try { s.audio.currentTime = t; } catch (e) {}
            }
        });
    }

    deck.loadStem = loadStem;
    deck.renderTime = renderTime;
    deck.sync = sync;
    deck.pause = pause;
    render();
}

// ===== Pads ==================================================================
// One-shots from decoded buffers, all decoded as the window opens. Each
// buffer is played from its first sound, so whatever silence the file starts
// with (mp3 encoders add a little) never sits between the hit and the voice.
// Hitting a pad that's still sounding restarts it, like a sampler.

var decoded = {};

function decodeFile(src) {
    if (!decoded[src]) {
        var g = ensureGraph();
        decoded[src] = fetch(src + "?v=" + STEMS_AUDIO_VERSION).then(function(r) {
            if (!r.ok) throw new Error(r.status);
            return r.arrayBuffer();
        }).then(function(bytes) {
            return new Promise(function(res, rej) { g.ctx.decodeAudioData(bytes, res, rej); });
        }).then(function(buffer) {
            var data = buffer.getChannelData(0);
            var limit = Math.min(data.length, Math.floor(buffer.sampleRate * 0.5));
            var i = 0;
            while (i < limit && Math.abs(data[i]) < 0.01) i++;
            var clip = { buffer: buffer, offset: i < limit ? Math.max(0, i / buffer.sampleRate - 0.002) : 0 };
            decoded[src].clip = clip;
            return clip;
        });
        decoded[src].catch(function() { delete decoded[src]; });
    }
    return decoded[src];
}

function makePad(pad, deck) {
    var btn = el("button", "stems-pad stems-pad-" + deck.id);
    btn.type = "button";
    btn.appendChild(el("span", "stems-pad-label", pad.label));
    btn.setAttribute("aria-label", deck.song + " " + pad.label);
    pad.btn = btn;
    pad.deck = deck;
    pad.take = 0;
    pad.voice = null;
    onPress(btn, function() { hitPad(pad); });
    if (pad.key) bind(pad.key, btn, function() { hitPad(pad); });
    else if (pad.slotKey) keyTag(btn, pad.slotKey);
    allPads.push(pad);
    return btn;
}

function play(pad, clip) {
    var g = graph;
    if (pad.voice) choke(pad.voice);
    var src = g.ctx.createBufferSource();
    var gain = g.ctx.createGain();
    src.buffer = clip.buffer;
    src.connect(gain);
    gain.connect(g.pads);
    var voice = { src: src, gain: gain };
    pad.voice = voice;
    pad.btn.classList.add("on");
    src.onended = function() {
        if (pad.voice === voice) {
            pad.voice = null;
            pad.btn.classList.remove("on");
        }
    };
    src.start(0, clip.offset);
}

function choke(voice) {
    try {
        voice.gain.gain.setTargetAtTime(0, graph.ctx.currentTime, 0.008);
        voice.src.stop(graph.ctx.currentTime + 0.04);
    } catch (e) {}
}

function hitPad(pad) {
    if (!ensureGraph()) return;
    preloadAll();
    flash(pad.deck);
    var src = pad.files[pad.take % pad.files.length];
    pad.take++;
    var ready = decoded[src] && decoded[src].clip;
    if (ready) {
        play(pad, ready);
        return;
    }
    // Not decoded yet (only if it's hit in the first moment after opening)
    pad.btn.classList.add("loading");
    decodeFile(src).then(function(clip) {
        pad.btn.classList.remove("loading");
        play(pad, clip);
    }, function() {
        pad.btn.classList.remove("loading");
    });
}

function stopAllPads() {
    allPads.forEach(function(pad) {
        if (pad.voice) choke(pad.voice);
        pad.voice = null;
        pad.btn.classList.remove("on");
    });
}

// The keyboard, while the window is open (minimised counts as closed, so
// typing elsewhere on the desktop doesn't set off pads)
document.addEventListener("keydown", function(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if ($(win).is(":hidden")) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    // [ and ] slide the crossfader, and keep sliding while held
    if (!e.shiftKey && (e.code === "BracketLeft" || e.code === "BracketRight")) {
        e.preventDefault();
        setXfade(xfade + (e.code === "BracketLeft" ? -0.05 : 0.05));
        return;
    }
    var b = bindings[(e.shiftKey ? "Shift+" : "") + e.code];
    if (!b) return;
    e.preventDefault();
    if (e.repeat) return;
    var btn = b.getBtn();
    if (btn) btn.classList.add("pressed");
    b.fn();
});
document.addEventListener("keyup", function() {
    // whichever pad a key pressed may have moved tabs since, so clear them all
    body.querySelectorAll(".pressed").forEach(function(n) { n.classList.remove("pressed"); });
});

// The bell treatment: a little shake and a flash on the LCD in the deck's colour
var flashLevel = 0;
var flashDeck = "a";
function flash(deck) {
    win.classList.remove("stems-shake");
    void win.offsetWidth;
    win.classList.add("stems-shake");
    flashLevel = 1;
    flashDeck = deck.id;
}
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

// ===== Recording =============================================================
// REC taps the master - both decks and the pads, after the faders - and
// encodes it to MP3 as it goes, so stopping is instant and a long take never
// piles up raw audio in memory. Then SAVE MP3 hands the visitor the file:
// a save dialog that opens on the desktop where the browser can do that
// (Chrome, Edge), a download everywhere else.
//
// The encoder is lamejs, loaded from cdnjs the first time anyone hits REC.

var LAME_SRC = "https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js";
var LAME_SRI = "sha384-xuasJXVcyv3hZq0eYpelEkBC8l4yufatZXDsKuyCU2rqfhDCb+ftuE/mSfZAteiK";
var REC_KBPS = 192;
var REC_MAX = 30 * 60;     // a take stops itself after half an hour

// The tap: an AudioWorklet that copies what reaches it into 4096-frame
// blocks and posts them over. When nothing upstream is playing the browser
// hands it no channels at all, so it writes silence for that stretch -
// otherwise the pauses would vanish from the recording.
var TAP_CODE =
    "class StemsTap extends AudioWorkletProcessor {" +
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
    "registerProcessor('stems-tap', StemsTap);";

var recBtn = body.querySelector(".stems-rec-btn");
var recText = body.querySelector(".stems-rec-text");
var recTime = body.querySelector(".stems-rec-time");
var saveBtn = body.querySelector(".stems-save-btn");
var recStatus = body.querySelector(".stems-rec-status");
var rec = { state: "idle", take: null };
var lameReady = null;
var tapReady = null;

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

function renderRec() {
    var on = rec.state === "recording";
    recBtn.classList.toggle("on", on);
    recBtn.setAttribute("aria-label", on ? "Stop recording" : "Record");
    recText.textContent = on ? "STOP" : "REC";
    recBtn.disabled = rec.state === "starting" || rec.state === "stopping";
    saveBtn.disabled = !(rec.take && rec.state !== "recording");
    win.classList.toggle("is-recording", on);
}

function recSeconds() {
    return rec.frames / (graph ? graph.ctx.sampleRate : 44100);
}

function startRec() {
    var g = ensureGraph();
    if (!g || !g.ctx.audioWorklet) {
        recStatus.textContent = "this browser can't record";
        return;
    }
    rec.state = "starting";
    recStatus.textContent = "getting the recorder ready…";
    renderRec();
    Promise.all([loadLame(), loadTap(g.ctx)]).then(function() {
        var tap = new AudioWorkletNode(g.ctx, "stems-tap", {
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
            recTime.textContent = clock(recSeconds());
            if (recSeconds() >= REC_MAX) stopRec();
        };
        // The tap writes nothing to its output; it's wired to the speakers
        // only so the browser keeps running it
        g.master.connect(tap);
        tap.connect(g.ctx.destination);
        rec.tap = tap;
        rec.encoder = encoder;
        rec.state = "recording";
        recTime.textContent = "0:00";
        recStatus.textContent = "recording - everything you play goes in";
        renderRec();
    }, function() {
        rec.state = rec.take ? "done" : "idle";
        recStatus.textContent = "couldn't load the mp3 encoder - try again";
        renderRec();
    });
}

function stopRec() {
    if (rec.state !== "recording") return;
    rec.state = "stopping";
    renderRec();
    var tap = rec.tap;
    // Collect the last partial block before closing the file
    rec.onFlushed = function() {
        rec.onFlushed = null;
        try { graph.master.disconnect(tap); } catch (e) {}
        tap.disconnect();
        tap.port.onmessage = null;
        var tail = rec.encoder.flush();
        if (tail.length) rec.parts.push(tail);
        var blob = new Blob(rec.parts, { type: "audio/mpeg" });
        rec.parts = null;
        rec.take = { blob: blob, seconds: recSeconds(), at: new Date() };
        rec.state = "done";
        recStatus.textContent = "take ready: " + clock(rec.take.seconds) + " · " + fmtSize(blob.size);
        renderRec();
    };
    tap.port.postMessage("flush");
}

function takeName(at) {
    var p = function(n) { return String(n).padStart(2, "0"); };
    return "howl-x-carti-" + at.getFullYear() + p(at.getMonth() + 1) + p(at.getDate()) +
        "-" + p(at.getHours()) + p(at.getMinutes()) + p(at.getSeconds()) + ".mp3";
}

function saveTake() {
    var take = rec.take;
    if (!take || rec.state === "recording") return;
    var name = takeName(take.at);
    if (window.showSaveFilePicker) {
        window.showSaveFilePicker({
            suggestedName: name,
            startIn: "desktop",
            types: [{ description: "MP3 audio", accept: { "audio/mpeg": [".mp3"] } }]
        }).then(function(handle) {
            return handle.createWritable().then(function(w) {
                return w.write(take.blob).then(function() { return w.close(); });
            }).then(function() {
                recStatus.textContent = "saved " + handle.name;
            });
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

function toggleRec() {
    if (rec.state === "recording") stopRec();
    else if (rec.state === "idle" || rec.state === "done") startRec();
}

onPress(recBtn, toggleRec);
onPress(saveBtn, saveTake);
bind("KeyB", recBtn, toggleRec);
bind("KeyN", saveBtn, saveTake);
renderRec();

// ===== The LCD's spectrum ====================================================
// The radio's blocky bars, whole-mix; a pad hit lights them up in that deck's
// colour for a moment.
var ctx2d = canvas.getContext("2d");
var BARS = 18, SEGMENTS = 7;
var levels = new Array(BARS).fill(0);
var peaks = new Array(BARS).fill(0);
var COLORS = { a: ["#3a8dff", "#8fd3ff", "#d8f2ff"], b: ["#ff8a3d", "#ffc07a", "#ffe9c8"] };

function drawSpectrum() {
    var w = canvas.width, h = canvas.height;
    ctx2d.clearRect(0, 0, w, h);
    var busy = DECKS.some(function(d) { return d.playing; }) || allPads.some(function(p) { return p.voice; });
    var live = graph && busy;
    if (live) graph.analyser.getByteFrequencyData(graph.bins);
    flashLevel *= 0.88;
    var barW = w / BARS, segH = h / SEGMENTS;
    var pal = COLORS[flashLevel > 0.05 ? flashDeck : "a"];
    for (var i = 0; i < BARS; i++) {
        var target = live ? graph.bins[Math.min(graph.bins.length - 1, Math.floor(i * 1.3) + 1)] / 255 : 0;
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
        stopRec();
        stopAllPads();
    }
}).observe(win, { attributes: true, attributeFilter: ["style"] });

makeElementDraggable("stems-icon-group", function() {
    var origin = document.getElementById("stems-icon-group");
    if (!$(win).is(":hidden")) {
        hidePopup("stems-window", origin);
        return;
    }
    showPopup("stems-window", origin);
    // The icon click is the gesture that lets audio start; get everything
    // loading now so the first hits don't wait on the network
    ensureGraph();
    preloadAll();
});

})();
