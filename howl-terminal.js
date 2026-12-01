// howl.exe - a hacker-typer game for Howl (Like Monkey) by WARMLECHE.
// Mash keys and the terminal "writes code". The first key starts the
// instrumental and BUILD 1 of 3: fill the compile bar by mashing, then hit
// Enter before the deadline (16 beats of the song) runs out. Each successful
// build cues the next stem (lead vox, harms, click) on the next downbeat;
// ship all three and a monkey dances on the beat.
//
// Built on main.js's shell like radio.js and stems.js: buildWindowChrome for
// the title bar, showPopup/hidePopup for the fly-in, windowIcons for the
// taskbar. The window is built as the script runs, before main.js's
// $(document).ready starts watching .popup-window elements.
(function() {
"use strict";

var DIR = "stems/howl/";
var AUDIO_VERSION = 4;              // matches stems.js's STEMS_AUDIO_VERSION
var LINES = 42;                     // line-01.mp3 .. line-42.mp3, one-shots
var CHARS_PER_KEY = 3;
var PROMPT = "C:\\HOWL> ";

// The song's grid: 118.1 BPM, first downbeat 0.34 s in
var BPM = 118.1;
var BEAT = 60 / BPM;
var BAR = BEAT * 4;
var GRID = 0.34;
var SONG_LENGTH = 190.8;            // until the <audio> knows its duration

// The game: each build gets 16 beats; keystrokes needed per build. Fail a
// build twice and its target quietly drops ~12% per further try.
var WINDOW_BEATS = 16;
var TARGETS = [40, 48, 56];
var EASE = 0.88;
var MIN_TARGET = 16;
var BAR_CELLS = 24;

// stems[0] plays from the first key; builds 1-3 bring in stems 1-3
var STEMS = [
    { id: "instrumental", label: "instrumental", tag: "INS" },
    { id: "lead", label: "lead vox", tag: "VOX", file: "lead_vox.so",
      msg: "lead vox patched in. the monkey has the mic." },
    { id: "harms", label: "harms", tag: "HRM", file: "harms.so",
      msg: "harms online. the whole troop is singing." },
    { id: "click", label: "click", tag: "CLK", file: "click.so",
      msg: "click locked in. tight like a vine." }
];

// What the keys "type". Fake code, monkey business, nothing that compiles.
var SOURCE = [
    "// howl.c -- tree-level audio kernel v0.42",
    "#include <banana.h>",
    "#include <canopy/vines.h>",
    "",
    "int main(int argc, char **argv) {",
    "    tree_t *tree = tree_climb(ROOT, BRANCH_HIGH);",
    "    while (moon_is_up()) {",
    "        howl(tree, VOLUME_MAX);",
    "        banana_count += peel(bunch[i++ % 12]);",
    "    }",
    "    return OOK;",
    "}",
    "",
    "function swingBranch(vine, grip) {",
    "  if (!vine.strong) throw new MonkeyError(\"vine snapped\");",
    "  return grip * Math.sin(vine.angle) + MONKEY_CONST;",
    "}",
    "",
    "async function forageCanopy(depth) {",
    "  const fruit = await Promise.all(leaves.map(l => sniff(l)));",
    "  return fruit.filter(f => f.ripe && f.color === 'yellow');",
    "}",
    "",
    "for (let bar = 0; bar < 16; bar++) {",
    "  stems[bar % 4].gain.rampTo(1.0, 0.03);",
    "  if (bar % 2 === 0) chest.thump();",
    "}",
    "",
    "class Monkey extends Primate {",
    "  constructor() { super('ooh ooh'); this.bananas = 0; }",
    "  howl(n) { return 'AW' + 'O'.repeat(n); }",
    "  climb(tree) { while (!tree.top) tree = tree.branch(); }",
    "}",
    "",
    "$ sudo apt-get install banana-utils",
    "$ make jungle -j16",
    "$ git commit -m \"fix: monkey no longer eats the keyboard\"",
    "",
    "SELECT name, bananas FROM troop",
    "  WHERE tree = 'tallest' ORDER BY howl_volume DESC;",
    "",
    "if (moon.phase === FULL && troop.awake) {",
    "    canopy.echo(howl.loudest());",
    "    vines.forEach(v => v.sway(BPM / 60));",
    "}",
    "",
    "def groom(friend):",
    "    for flea in friend.fur:",
    "        snack(flea)  # don't ask",
    "    return friend.mood + 1",
    "",
    "mov  ax, BANANA",
    "push ax",
    "call PEEL",
    "jnz  .climb_again",
    "",
    "export const jungle = {",
    "  trees: 4096, monkeys: Infinity, wifi: 'one bar',",
    "  vibes: () => 'immaculate',",
    "};",
    ""
].join("\n");

function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

// ===== The window ============================================================

var win = el("div", "popup-window");
win.id = "howlterm-window";
win.appendChild(buildWindowChrome(win, "HOWL.EXE"));
windowIcons["howlterm-window"] = "howl-terminal-icon.svg";
win.style.setProperty("--howl-beat", BEAT.toFixed(4) + "s");
win.style.setProperty("--howl-delay", "0s");

var body = el("div", "popup-inner-wrapper howlterm-inner");

// The CRT: the scrolling screen, with the party stage over it
var crt = el("div", "howlterm-crt");
var screen = el("div", "howlterm-screen");
screen.setAttribute("role", "log");
screen.setAttribute("aria-live", "off");
var stage = el("div", "howlterm-stage");
stage.setAttribute("aria-hidden", "true");
stage.innerHTML =
    '<div class="howlterm-rain"></div>' +
    '<div class="howlterm-shipped">*** SHIPPED TO PROD ***</div>' +
    '<div class="howlterm-monkey">' +
        '<div class="hm-sway"><div class="hm-dancer">' +
            '<div class="hm-tail"></div>' +
            '<div class="hm-arm hm-arm-l"><i></i></div>' +
            '<div class="hm-arm hm-arm-r"><i></i></div>' +
            '<div class="hm-leg hm-leg-l"></div>' +
            '<div class="hm-leg hm-leg-r"></div>' +
            '<div class="hm-body"><div class="hm-belly"></div></div>' +
            '<div class="hm-head">' +
                '<div class="hm-ear hm-ear-l"></div><div class="hm-ear hm-ear-r"></div>' +
                '<div class="hm-skull"><div class="hm-face"><i class="hm-eye hm-eye-l"></i><i class="hm-eye hm-eye-r"></i><i class="hm-mouth"></i></div></div>' +
            '</div>' +
        '</div></div>' +
    '</div>';
var rain = stage.querySelector(".howlterm-rain");
for (var b = 0; b < 9; b++) {
    var nana = el("i", "hm-banana");
    nana.style.left = (4 + b * 11 + Math.random() * 5).toFixed(1) + "%";
    nana.style.animationDuration = (2.2 + Math.random() * 1.6).toFixed(2) + "s";
    nana.style.animationDelay = (-Math.random() * 3).toFixed(2) + "s";
    rain.appendChild(nana);
}
var monkey = stage.querySelector(".howlterm-monkey");
crt.appendChild(screen);
crt.appendChild(stage);

// The build panel: what's compiling, the bar, and the deadline
var panel = el("div", "howlterm-build");
var panelTitle = el("div", "howlterm-build-title");
var panelBar = el("div", "howlterm-build-bar");
var panelCount = el("div", "howlterm-build-count");
var countNum = el("b", "", "--");
var countLabel = el("span", "", "BEATS");
panelCount.appendChild(countNum);
panelCount.appendChild(countLabel);
var dotsBox = el("div", "howlterm-build-dots");
var dots = [];
for (var d = 0; d < WINDOW_BEATS; d++) dots.push(dotsBox.appendChild(el("i")));
panel.appendChild(panelTitle);
panel.appendChild(panelCount);
panel.appendChild(panelBar);
panel.appendChild(dotsBox);

var statusBar = el("div", "howlterm-status");
var statusText = el("span", "howlterm-status-text");
var statusRight = el("span", "howlterm-status-right");
var leds = STEMS.map(function(s) {
    var led = el("span", "howlterm-led", s.tag);
    led.title = s.label;
    statusRight.appendChild(led);
    return led;
});
var clockEl = el("span", "howlterm-clock", "--:--");
statusRight.appendChild(clockEl);
statusBar.appendChild(statusText);
statusBar.appendChild(statusRight);

// The keys land in a hidden textarea: it takes focus, brings up a phone's
// keyboard, and keeps stems.js's key bindings out of it
var input = el("textarea", "howlterm-input");
input.setAttribute("autocomplete", "off");
input.setAttribute("autocorrect", "off");
input.setAttribute("autocapitalize", "off");
input.setAttribute("spellcheck", "false");
input.setAttribute("aria-label", "Terminal input");

body.appendChild(crt);
body.appendChild(panel);
body.appendChild(statusBar);
body.appendChild(input);
win.appendChild(body);
document.body.insertBefore(win, document.querySelector("footer"));
$(win).draggable({ handle: ".windows-header-wrapper" });

// ===== The screen ============================================================

var codeSpan = null;                // where typed "code" goes
var cursor = el("span", "howlterm-cursor", " ");
var srcPos = 0;
var typed = "";                     // what was really typed on this line

function scrollDown() {
    screen.scrollTop = screen.scrollHeight;
}

function trimScrollback() {
    while (screen.childNodes.length > 300) screen.removeChild(screen.firstChild);
}

function print(text, className) {
    var line = el("div", "howlterm-line " + (className || ""), text);
    screen.appendChild(line);
    trimScrollback();
    scrollDown();
    return line;
}

function newPrompt(withPrompt) {
    var line = el("div", "howlterm-line");
    if (withPrompt !== false) line.appendChild(el("span", "howlterm-prompt", PROMPT));
    codeSpan = el("span", "howlterm-code");
    line.appendChild(codeSpan);
    line.appendChild(cursor);
    screen.appendChild(line);
    trimScrollback();
    scrollDown();
}

// Something happened mid-line: say it on its own line, then a fresh prompt
function announce(text, className) {
    print(text, className);
    newPrompt();
}

function emitCode(n) {
    var out = "";
    // A fresh line doesn't open on a blank one
    if (!codeSpan.textContent) {
        while (SOURCE.charAt(srcPos) === "\n") srcPos = (srcPos + 1) % SOURCE.length;
    }
    for (var i = 0; i < n; i++) {
        out += SOURCE.charAt(srcPos);
        srcPos = (srcPos + 1) % SOURCE.length;
    }
    codeSpan.textContent += out;
    // One endless line would get slow; carry on in a fresh block instead
    if (codeSpan.textContent.length > 2000) newPrompt(false);
    scrollDown();
}

function boot() {
    screen.textContent = "";
    srcPos = 0;
    typed = "";
    print("HOWL.EXE v2.0  (c) 1998 warmleche systems  //  Howl (Like Monkey)", "howlterm-banner");
    print("3 builds. mash keys to fill the bar, ENTER before the deadline.", "howlterm-dim");
    print(PROMPT + "howl --play", "howlterm-echo");
    print("[howl] 4 stems found. press any key to start BUILD 1/3.", "howlterm-dim");
    newPrompt();
}

// Play a one-off CSS effect again, and clear it after so it can't outrank
// the party's animations
function retrigger(node, className, ms) {
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
    clearTimeout(node["howl_" + className]);
    node["howl_" + className] = setTimeout(function() {
        node.classList.remove(className);
    }, ms || 800);
}

// ===== Sound =================================================================
// each stem <audio> (from a blob) -> its own gain -> master -> out. All four
// start together with only the instrumental's gain up, so they stay in step;
// a successful build turns the next one up on a downbeat.

STEMS.forEach(function(s) {
    s.audio = new Audio();
    s.audio.loop = true;
    s.audio.preload = "auto";
    s.got = 0;
    s.total = 0;
    s.loaded = false;
});

var graph = null;
var loading = null;
var loadFailed = false;
var level = 0;                      // how many stems are up: 0 = stopped
var wantPlay = false;
var started = false;                // the elements have been told to play
var oneShot = null;

function fetchStem(s) {
    if (s.loaded) return Promise.resolve();
    s.got = 0;
    return fetch(DIR + s.id + ".mp3?v=" + AUDIO_VERSION).then(function(r) {
        if (!r.ok) throw new Error(r.status);
        s.total = +r.headers.get("content-length") || 0;
        if (!r.body || !r.body.getReader) return r.blob();
        var reader = r.body.getReader();
        var chunks = [];
        function pump() {
            return reader.read().then(function(res) {
                if (res.done) return new Blob(chunks, { type: "audio/mpeg" });
                chunks.push(res.value);
                s.got += res.value.length;
                return pump();
            });
        }
        return pump();
    }).then(function(blob) {
        // A blob is seekable whatever the server (python's http.server
        // ignores range requests), so the stems can be lined up exactly
        if (blob) s.audio.src = URL.createObjectURL(blob);
        s.loaded = true;
    });
}

function load() {
    if (!loading) {
        loadFailed = false;
        loading = Promise.all(STEMS.map(fetchStem)).then(null, function(err) {
            loading = null;
            loadFailed = true;
            if (wantPlay) {
                announce("[err] couldn't load the stems. the monkey dropped them. type to retry.", "howlterm-err");
                stop();
            }
            throw err;
        });
    }
    return loading;
}

function loadShare() {
    var got = 0, total = 0;
    STEMS.forEach(function(s) {
        got += s.loaded ? (s.total || s.got) : s.got;
        total += s.total || 3817056;
    });
    return Math.min(99, Math.floor(got / total * 100));
}

// Made on the first key, since browsers only allow audio after a gesture
function ensureGraph() {
    if (graph) {
        if (graph.ctx.state === "suspended") graph.ctx.resume();
        return graph;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
        var ctx = new Ctx();
        var master = ctx.createGain();
        master.gain.value = 0.9;
        master.connect(ctx.destination);
        STEMS.forEach(function(s) {
            s.gain = ctx.createGain();
            s.gain.gain.value = 0;
            s.node = ctx.createMediaElementSource(s.audio);
            s.node.connect(s.gain);
            s.gain.connect(master);
        });
        graph = { ctx: ctx, master: master };
    } catch (e) {
        graph = null;
    }
    return graph;
}

function setLevel(s, on) {
    if (graph && s.gain) {
        var p = s.gain.gain, t = graph.ctx.currentTime;
        p.cancelScheduledValues(t);
        p.setValueAtTime(p.value, t);
        p.linearRampToValueAtTime(on ? 1 : 0, t + 0.005);
    } else {
        s.audio.volume = on ? 1 : 0;
    }
    clearTimeout(s.timer);
}

function playAll() {
    var t = STEMS[0].audio.currentTime || 0;
    STEMS.forEach(function(s) {
        if (Math.abs(s.audio.currentTime - t) > 0.02) {
            try { s.audio.currentTime = t; } catch (e) {}
        }
        if (s.audio.paused) s.audio.play().catch(function() {});
    });
    started = true;
}

function startSong() {
    level = 1;
    wantPlay = true;
    ensureGraph();
    STEMS.forEach(function(s, i) { setLevel(s, i === 0); });
    load().then(function() {
        if (wantPlay) playAll();
    }, function() {});
}

// Line a stem up with the instrumental now (it's silent, so the nudge can't
// be heard), then fade it in `delay` seconds from now: on the downbeat
function bringIn(s, delay) {
    var lead = STEMS[0].audio;
    if (started && s.loaded && Math.abs(s.audio.currentTime - lead.currentTime) > 0.04) {
        try { s.audio.currentTime = lead.currentTime; } catch (e) {}
    }
    delay = Math.max(0, delay);
    if (graph && s.gain) {
        var p = s.gain.gain, now = graph.ctx.currentTime;
        p.cancelScheduledValues(now);
        p.setValueAtTime(0, now);
        p.setValueAtTime(0, now + delay);
        p.linearRampToValueAtTime(1, now + delay + 0.03);
    } else {
        clearTimeout(s.timer);
        s.timer = setTimeout(function() { if (wantPlay) s.audio.volume = 1; }, delay * 1000);
    }
}

function stop() {
    wantPlay = false;
    started = false;
    level = 0;
    STEMS.forEach(function(s) {
        setLevel(s, false);
        s.audio.pause();
        if (s.loaded) {
            try { s.audio.currentTime = 0; } catch (e) {}
        }
    });
    if (oneShot) {
        oneShot.pause();
        oneShot = null;
    }
    loops = 0;
    lastLocal = 0;
    resetGame();
    renderStatus();
}

// Keep the stems in step: the quiet ones are nudged freely, the audible ones
// only if they've really wandered (a nudge is a tiny skip)
setInterval(function() {
    if (!wantPlay || !started) return;
    var lead = STEMS[0].audio;
    var t = lead.currentTime;
    STEMS.forEach(function(s, i) {
        if (s.audio.paused) s.audio.play().catch(function() {});
        if (i === 0) return;
        var drift = Math.abs(s.audio.currentTime - t);
        if (drift > (i < level ? 0.2 : 0.05)) {
            try { s.audio.currentTime = t; } catch (e) {}
        }
    });
}, 1000);

function fireLine() {
    var n = 1 + Math.floor(Math.random() * LINES);
    var name = "line-" + (n < 10 ? "0" : "") + n;
    if (oneShot) oneShot.pause();
    oneShot = new Audio(DIR + name + ".mp3?v=" + AUDIO_VERSION);
    oneShot.play().catch(function() {});
    return name;
}

// ===== The song clock ========================================================
// The instrumental's currentTime, made continuous across loops, so deadlines
// and downbeats can be compared as plain numbers.

var loops = 0;
var lastLocal = 0;

function songLength() {
    var d = STEMS[0].audio.duration;
    return isFinite(d) && d > 0 ? d : SONG_LENGTH;
}

function songNow() {
    if (!started) return 0;
    var t = STEMS[0].audio.currentTime || 0;
    if (t < lastLocal - 1) loops++;
    lastLocal = t;
    return loops * songLength() + t;
}

// The first downbeat at least `gap` seconds after T
function nextDownbeat(T, gap) {
    var D = songLength();
    var k = Math.floor(T / D);
    var earliest = T - k * D + (gap || 0);
    var at = GRID + Math.max(0, Math.ceil((earliest - GRID) / BAR)) * BAR;
    if (at > D - 0.05) return (k + 1) * D + GRID;
    return k * D + at;
}

// Beats since the song's first downbeat (in this pass through the loop)
function beatPos(T) {
    var D = songLength();
    return (T - Math.floor(T / D) * D - GRID) / BEAT;
}

// ===== The game ==============================================================

var game = {
    phase: "idle",          // idle | ready (waiting for the downbeat) | run | done
    build: 0,               // 0-2: the build in progress (3 when all shipped)
    count: 0,               // keystrokes into this build
    fails: [0, 0, 0],
    start: 0,               // song time the window opens / closes
    end: 0,
    partyAt: -1,
    move: 0
};

function target() {
    var f = game.fails[game.build] || 0;
    var t = TARGETS[game.build];
    if (f >= 2) t = t * Math.pow(EASE, f - 1);
    return Math.max(MIN_TARGET, Math.round(t));
}

function isFull() {
    return game.phase === "run" && game.count >= target();
}

function openWindow(at) {
    game.phase = "ready";
    game.count = 0;
    game.start = at;
    game.end = at + WINDOW_BEATS * BEAT;
}

function resetGame() {
    game.phase = "idle";
    game.build = 0;
    game.count = 0;
    game.fails = [0, 0, 0];
    game.partyAt = -1;
    stopParty();
    panel.className = "howlterm-build";
}

// One real keystroke (not auto-repeat, not a paste)
function hit() {
    if (game.phase === "run" && game.count < target()) {
        game.count++;
    }
}

function spareText(T) {
    var sec = game.end - T, beats = sec / BEAT;
    if (beats < 1) return "with " + Math.max(0.01, sec).toFixed(2) + " s left!!";
    if (beats < 4) return beats.toFixed(1) + " beats to spare!";
    return Math.floor(beats) + " beats to spare. show-off.";
}

function buildSucceeded(T) {
    var s = STEMS[game.build + 1];
    print("BUILD SUCCESSFUL - " + spareText(T), "howlterm-win");
    retrigger(crt, "howlterm-win-flash");
    var at = nextDownbeat(T, 0.1);
    level = game.build + 2;
    bringIn(s, at - T);
    print("[ok] " + s.file + " linked. " + s.msg, "howlterm-sys");
    game.build++;
    if (game.build === STEMS.length - 1) {
        game.phase = "done";
        game.partyAt = at;
        print("*** ALL 3 BUILDS GREEN. deploying monkey... ***", "howlterm-ok");
    } else {
        openWindow(at);
        print("[howl] BUILD " + (game.build + 1) + "/3 (" + STEMS[game.build + 1].file + ") starts on the downbeat.", "howlterm-dim");
    }
    newPrompt();
}

function buildFailed(T) {
    var t = target();
    game.fails[game.build]++;
    print("BUILD FAILED: deadline exceeded (" + Math.min(game.count, t) + "/" + t + " bananas" +
          (game.count >= t ? ", never hit ENTER" : "") + ")", "howlterm-fail");
    retrigger(win, "howlterm-shake");
    openWindow(nextDownbeat(T, BEAT / 2));
    print("[howl] retrying BUILD " + (game.build + 1) + "/3 on the next bar...", "howlterm-dim");
    newPrompt();
}

// ===== The party =============================================================
// The monkey's moves are CSS animations 1, 2 or 8 beats long, all given
// the same negative delay so they start mid-bar exactly where the song is.
// If the song and the animation drift apart (a loop, a stall) they're
// restarted from the song's clock.

var dance = { wall: 0, beat: 0, checked: 0 };

function syncDance(T, force) {
    var now = performance.now();
    var bp = beatPos(T);
    if (!force) {
        if (now - dance.checked < 1000) return;
        dance.checked = now;
        var expected = dance.beat + (now - dance.wall) / 1000 / BEAT;
        var diff = (((bp - expected) % 8) + 12) % 8 - 4;
        if (Math.abs(diff) * BEAT < 0.06) return;
    }
    dance.wall = now;
    dance.beat = bp;
    dance.checked = now;
    var into = ((bp % 8) + 8) % 8;
    win.style.setProperty("--howl-delay", (-into * BEAT).toFixed(3) + "s");
    win.classList.remove("howlterm-dancing");
    void win.offsetWidth;
    win.classList.add("howlterm-dancing");
}

function startParty(T) {
    win.classList.add("howlterm-party");
    syncDance(T, true);
    print("*** SHIPPED TO PROD ***  ENTER = special move", "howlterm-win");
    newPrompt();
}

function stopParty() {
    win.classList.remove("howlterm-party", "howlterm-dancing");
    monkey.className = "howlterm-monkey";
}

var MOVES = [
    ["spin", "monkey.spin(360)"],
    ["jump", "monkey.jump({ height: 'tree' })"],
    ["flip", "monkey.flip() // show-off"],
    ["split", "monkey.split() // ow"]
];

function specialMove() {
    var move = MOVES[game.move++ % MOVES.length];
    monkey.className = "howlterm-monkey";
    void monkey.offsetWidth;
    monkey.classList.add("move-" + move[0]);
    var line = ">> " + move[1];
    if (Math.random() < 0.5) line += "  + sample.exe " + fireLine();
    print(line, "howlterm-sys");
}
monkey.addEventListener("animationend", function(e) {
    if (e.target === monkey) monkey.className = "howlterm-monkey";
});

// ===== The panel and status line =============================================

var lastBeat = null;
var shown = {};

function setText(node, key, text) {
    if (shown[key] !== text) {
        node.textContent = text;
        shown[key] = text;
    }
}

function barText(share) {
    var n = Math.round(Math.max(0, Math.min(1, share)) * BAR_CELLS);
    return "[" + new Array(n + 1).join("#") + new Array(BAR_CELLS - n + 1).join(".") + "]";
}

function renderPanel(T) {
    var cls = "howlterm-build";
    var left = 0;
    var file = STEMS[Math.min(game.build + 1, STEMS.length - 1)].file;
    var tag = "BUILD " + Math.min(game.build + 1, 3) + "/3";
    if (game.phase === "idle") {
        setText(panelTitle, "t", loading && !STEMS.every(function(s) { return s.loaded; })
            ? tag + "  LOADING STEMS " + loadShare() + "%"
            : tag + "  " + file + "  // press any key to start");
        setText(panelBar, "b", barText(0) + "   0%");
        setText(countNum, "n", "16");
        left = WINDOW_BEATS;
        cls += " is-idle";
    } else if (game.phase === "ready" || !started) {
        var until = Math.max(0, (game.start - T) / BEAT);
        setText(panelTitle, "t", !started ? tag + "  BUFFERING " + loadShare() + "%"
            : tag + "  NEXT: " + file + "  // starts in " + Math.ceil(until) + (Math.ceil(until) === 1 ? " beat" : " beats"));
        setText(panelBar, "b", barText(0) + "   0%");
        setText(countNum, "n", "16");
        left = WINDOW_BEATS;
        cls += " is-waiting";
    } else if (game.phase === "run") {
        var t = target();
        var beatsLeft = Math.max(0, (game.end - T) / BEAT);
        left = beatsLeft;
        setText(panelTitle, "t", tag + "  COMPILING " + file);
        if (game.count >= t) {
            setText(panelBar, "b", barText(1) + " READY - HIT ENTER");
            cls += " is-full";
        } else {
            var pct = Math.floor(game.count / t * 100);
            setText(panelBar, "b", barText(game.count / t) + " " + (pct < 10 ? "  " : " ") + pct + "%");
        }
        setText(countNum, "n", String(Math.ceil(beatsLeft)));
        if (beatsLeft <= 3) cls += " is-danger";
        else if (beatsLeft <= 6) cls += " is-warn";
    } else {
        setText(panelTitle, "t", "ALL BUILDS SHIPPED  // 4/4 stems  // ENTER = special move");
        setText(panelBar, "b", barText(1) + " 100%");
        setText(countNum, "n", ":)");
        cls += " is-done";
    }
    setText(countLabel, "l", game.phase === "done" ? "SHIPPED" : "BEATS");
    // keep the one-shot animation classes while swapping the state ones
    ["is-beat-a", "is-beat-b"].forEach(function(c) {
        if (panel.classList.contains(c)) cls += " " + c;
    });
    if (panel.className !== cls) panel.className = cls;
    var lit = Math.ceil(left - 1e-6);
    dots.forEach(function(dot, i) {
        var on = i < lit;
        if (dot.classList.contains("on") !== on) dot.classList.toggle("on", on);
    });
    // the count pulses on every beat (two classes, so each beat restarts it)
    if (started && game.phase !== "idle") {
        var beat = Math.floor(beatPos(T));
        if (beat !== lastBeat) {
            lastBeat = beat;
            var a = beat % 2 === 0;
            panel.classList.toggle("is-beat-a", a);
            panel.classList.toggle("is-beat-b", !a);
        }
    }
}

function clock(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
}

function renderStatus() {
    var txt;
    if (loadFailed && !loading) txt = "[stems: offline :( ]";
    else if (level === 0) txt = "[BUILD 1/3] " + (loading && !STEMS.every(function(s) { return s.loaded; })
        ? "loading " + loadShare() + "%" : "press any key");
    else if (!started) txt = "[BUILD 1/3] buffering " + loadShare() + "%...";
    else if (game.phase === "done") txt = "[SHIPPED] 4/4 full song";
    else txt = "[BUILD " + (game.build + 1) + "/3] " + STEMS[Math.min(level, STEMS.length) - 1].label + " ON";
    if (document.activeElement !== input) txt += "  (click to type)";
    setText(statusText, "s", txt);
    leds.forEach(function(led, i) { led.classList.toggle("on", i < level); });
    setText(clockEl, "c", started ? clock(STEMS[0].audio.currentTime) : "--:--");
}

// ===== The loop ==============================================================

// Drawn every frame; also run on a timer, so deadlines and the party still
// land when frames are throttled (a background tab, a hidden pane)
function tick() {
    if (!win.getClientRects().length) return;
    var T = songNow();
    if (wantPlay && started) {
        if (game.phase === "ready" && T >= game.start) game.phase = "run";
        if (game.phase === "run" && T >= game.end) buildFailed(T);
        if (game.phase === "done") {
            if (game.partyAt >= 0 && T >= game.partyAt) {
                game.partyAt = -1;
                startParty(T);
            } else if (game.partyAt < 0) {
                syncDance(T, false);
            }
        }
    }
    renderPanel(T);
    renderStatus();
}
function frame() {
    tick();
    requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
setInterval(tick, 100);

// ===== Keys ==================================================================

// The first key: the instrumental, and BUILD 1/3 opens on its first downbeat
function begin() {
    startSong();
    openWindow(nextDownbeat(0, 0));
}

function key(ch) {
    if (typed.length < 40) typed += ch;
    if (level === 0) {
        begin();
    } else if (wantPlay && started && STEMS[0].audio.paused) {
        playAll();
    }
    emitCode(CHARS_PER_KEY);
}

function backspace() {
    typed = typed.slice(0, -1);
    codeSpan.textContent = codeSpan.textContent.slice(0, -CHARS_PER_KEY);
}

function interrupt() {
    codeSpan.textContent += "^C";
    typed = "";
    stop();
    print("[howl] interrupted. press any key to start over.", "howlterm-dim");
    newPrompt();
}

function enter() {
    // The screen shows code, not what was typed, so a command counts if the
    // line ends with it (after however much mashing)
    var line = typed.trim().toLowerCase();
    typed = "";
    function cmd() {
        return Array.prototype.some.call(arguments, function(word) {
            return line.slice(-word.length) === word;
        });
    }
    var T = songNow();
    if (cmd("help", "?")) {
        print("  mash keys to fill the compile bar, then hit ENTER before the", "howlterm-dim");
        print("  deadline (16 beats). 3 builds, each one brings in a stem.", "howlterm-dim");
        print("  ctrl+c = start over   cls = clear   exit = log off", "howlterm-dim");
    } else if (cmd("cls", "clear")) {
        screen.textContent = "";
    } else if (cmd("exit", "quit", "logout")) {
        print("logging off... the monkey goes back up the tree.", "howlterm-sys");
        stop();
        setTimeout(function() {
            hidePopup("howlterm-window", document.getElementById("howlterm-icon-group"));
        }, 700);
    } else if (level === 0) {
        begin();
        print("[howl] instrumental mounted. BUILD 1/3 starts on the downbeat.", "howlterm-dim");
    } else if (game.phase === "run") {
        if (isFull()) {
            buildSucceeded(T);
            return;
        }
        var file = STEMS[game.build + 1].file.replace(".so", ".c");
        print(file + ":" + (1 + Math.floor(Math.random() * 99)) + ": error: " +
              (target() - game.count) + " bananas missing", "howlterm-err");
    } else if (game.phase === "ready") {
        print("warning: BUILD " + (game.build + 1) + "/3 hasn't started. it kicks off on the downbeat.", "howlterm-dim");
    } else if (game.phase === "done") {
        if (game.partyAt < 0) specialMove();
        else print(">> hold on, the monkey is still putting its shoes on", "howlterm-dim");
    }
    newPrompt();
}

// What the keydown said about the keystroke the next input event carries:
// "counted" (a real press, already counted), "repeat" (held down: prints but
// doesn't count) or "soft" (a phone keyboard, which only says what it typed
// on the input event)
var pressed = null;
var composing = false;
input.addEventListener("compositionstart", function() { composing = true; });
input.addEventListener("compositionend", function() {
    composing = false;
    takeInput();
});

input.addEventListener("keydown", function(e) {
    if (e.isComposing || e.keyCode === 229) {
        pressed = "soft";
        return;
    }
    if (e.ctrlKey && !e.metaKey && !e.altKey && (e.key === "c" || e.key === "C")) {
        e.preventDefault();
        interrupt();
    } else if (e.ctrlKey && (e.key === "l" || e.key === "L")) {
        e.preventDefault();
        screen.textContent = "";
        newPrompt();
    } else if (e.key === "Enter") {
        e.preventDefault();
        if (!e.repeat) enter();
    } else if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        if (e.repeat) {
            pressed = "repeat";
        } else {
            pressed = "counted";
            hit();
        }
    }
});

function takeInput(e) {
    if (composing) return;
    var v = input.value;
    input.value = "";
    var how = pressed;
    pressed = null;
    if (e && e.inputType === "deleteContentBackward") {
        backspace();
        return;
    }
    var paste = e && /paste|drop/i.test(e.inputType || "");
    // A soft keyboard's keystroke is counted here, once per input event
    if (!paste && v.length && (how === "soft" || how === null) && v !== "\n") hit();
    for (var i = 0; i < Math.min(v.length, 40); i++) {
        if (v[i] === "\n" || v[i] === "\r") enter();
        else key(v[i]);
    }
}
input.addEventListener("input", takeInput);

input.addEventListener("focus", function() {
    body.classList.add("is-focused");
});
input.addEventListener("blur", function() {
    body.classList.remove("is-focused");
});

// Anywhere on the terminal puts the keyboard there (but leave a text
// selection alone, so the output can still be copied)
body.addEventListener("click", function() {
    var sel = window.getSelection && window.getSelection();
    if (sel && String(sel).length) return;
    input.focus({ preventScroll: true });
});

// ===== Opening and closing ===================================================
// The X stops the song and wipes the screen; minimising leaves it playing.
var needsBoot = false;
new MutationObserver(function() {
    if (win.getClientRects().length === 0 && (wantPlay || oneShot || !needsBoot)) {
        stop();
        needsBoot = true;
    }
}).observe(win, { attributes: true, attributeFilter: ["style"] });

makeElementDraggable("howlterm-icon-group", function() {
    var origin = document.getElementById("howlterm-icon-group");
    if (!$(win).is(":hidden")) {
        hidePopup("howlterm-window", origin);
        return;
    }
    if (needsBoot) {
        boot();
        needsBoot = false;
    }
    showPopup("howlterm-window", origin);
    // Start fetching now so the first key doesn't wait on the network
    load().catch(function() {});
    // On a phone, wait for a tap on the terminal before raising the keyboard
    if (!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches)) {
        setTimeout(function() { input.focus({ preventScroll: true }); }, 0);
    }
});

boot();
renderStatus();

})();
