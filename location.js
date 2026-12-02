// location - a popup that plays a clip of the film (location-video.mp4).
//
//   click the icon -> the film starts at 0:25
//   3 seconds later -> a SKIP button fades in; it jumps to just before the dial
//   1:01.4          -> the CD seats in the dial (the film's own click) - the
//                      film freezes right there and Location (instrumental) starts
//
// After that the film is done, but the picture is still the film: the frozen
// frame stays, and the needle is cut out of it and swung back and forth with
// the music. Nothing is redrawn. The needle's pixels come from the frame; the
// patch of dial underneath where it used to sit comes from another frame of
// the same shot (location-dial-clean.png, 0:59.5, when the needle was
// pointing elsewhere), nudged into line first because the camera drifts a
// little. The music moves the needle on a spring; bass kicks shove it, the lit
// band fills up to it, and the whole picture thumps a little on the beat.
// PLAY pauses and resumes, SKIP picks another song at random.
//
// Loaded after main.js and built on its shell like cam.js: buildWindowChrome
// for the title bar, showPopup for the fly-in, windowIcons for the taskbar.
(function() {
"use strict";

var VIDEO_SRC = "location-video.mp4";
var VIDEO_START = 25;       // where the film begins
var SKIP_AFTER = 3;         // seconds of film before SKIP appears
var SKIP_TO = 57.8;         // SKIP lands just before the dial's cut-in at 0:58.5
var FREEZE_AT = 61.45;      // the CD seats (the film's click is at 61.40)
var STILL = "location-dial.png";        // the film at 61.42: the frozen frame
var STILL_CLEAN = "location-dial-clean.png"; // 59.5: needle elsewhere

var HUB = { x: 362, y: 150 };           // the needle's pivot, in the 640x268 frame
var REST_GUESS = -2.4;                  // roughly where the film leaves the needle (radians)
var CONE = 0.8;                         // how far either side of that to look for it
var BAND_FOOT = 2.7;                    // angle from the hub to the band's bottom, left end (radians)
var BAND_C = { x: 354, y: 186, inner: 82, outer: 117 };  // the ribbed band: a ring inside the green rim
// the speakers around the dial: x, y, radius, and which sound drives them
// (the big ones are woofers, the small ones tweeters)
var SPEAKERS = [
    [220, 76, 21, "bass"], [206, 120, 20, "bass"], [455, 74, 19, "bass"], [481, 117, 15, "bass"],
    [202, 156, 14, "mid"], [201, 188, 11, "high"], [262, 58, 13, "mid"], [420, 61, 12, "mid"],
    [497, 146, 8, "high"], [504, 170, 10, "high"]
];

var TRACKS = [
    { title: "PLAYBOI CARTI - LOCATION (INSTRUMENTAL)", src: "stems/location/instrumental.mp3" },
    { title: "HOWL (LIKE MONKEY)",  src: "Howl (like monkey).mp3" },
    { title: "COEURSICA",           src: "Coeursica.mp3" },
    { title: "PINK FLOYD - TIME",   src: "Pink Floyd - Time (No Intro⧸No Clocks).mp3" },
    { title: "HOWL (INSTRUMENTAL)", src: "stems/howl/instrumental.mp3" },
    { title: "N.W.A - STRAIGHT OUTTA COMPTON (INSTRUMENTAL)", src: "stems/dre/instrumental.mp3", pads: true }
];
var NWA_TRACK = TRACKS.length - 1;

// The pads across the back of the car (only on the N.W.A track): the best of
// drestem's HITS bank, as the same cut lines (stems/dre/line-NN.mp3), picked
// short and punchy. They fire on the press, from decoded buffers.
var PAD_DIR = "stems/dre/";
var PADS = [[2, "ICE CUBE"], [4, "SAWED OFF"], [26, "DUCK"], [30, "CRAZY"],
            [46, "AUTOMATIC"], [52, "VILLAIN"], [59, "EAZY"], [83, "DOPE"]];

function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

// ===== The window ============================================================

var win = el("div", "popup-window");
win.id = "location-window";
win.appendChild(buildWindowChrome(win, "NODDER"));
windowIcons["location-window"] = "nodder-icon.svg";

var body = el("div", "popup-inner-wrapper loc-inner");
body.innerHTML =
    '<div class="loc-stage">' +
        '<video class="loc-video" playsinline preload="none"></video>' +
        '<canvas class="loc-canvas" width="640" height="268" aria-label="The speedometer on the back of the car"></canvas>' +
        '<div class="loc-loading" hidden>LOADING...</div>' +
        '<button type="button" class="loc-skip">SKIP &#9656;&#9656;</button>' +
        '<div class="loc-pads" hidden></div>' +
    '</div>' +
    '<div class="loc-bar">' +
        '<button type="button" class="loc-btn loc-play" disabled>&#9654; PLAY</button>' +
        '<button type="button" class="loc-btn loc-next" disabled>SKIP &#9656;&#9656;</button>' +
        '<div class="loc-lcd">LOADING CD...</div>' +
    '</div>';
win.appendChild(body);
document.body.insertBefore(win, document.querySelector("footer"));

var stage = body.querySelector(".loc-stage");
var video = body.querySelector(".loc-video");
var canvas = body.querySelector(".loc-canvas");
var loading = body.querySelector(".loc-loading");
var skipBtn = body.querySelector(".loc-skip");
var playBtn = body.querySelector(".loc-play");
var nextBtn = body.querySelector(".loc-next");
var lcd = body.querySelector(".loc-lcd");
var ctx2d = canvas.getContext("2d");
var padsEl = body.querySelector(".loc-pads");

// ===== State =================================================================

var phase = "idle";          // idle -> video -> player
var loadToken = 0;
var rafId = 0;
var trackIndex = 0;
var startTrack = 0;          // which track the CD opens on (the chat opens it on N.W.A)

var audio = null;
var audioCtx = null;
var analyser = null;
var freq = null;
var silentFrames = 0;

// the needle: 0 is where the film left it, 1 is hard right
var needle = { pos: 0, vel: 0 };
var levels = { bass: 0, mid: 0, high: 0 };
var energy = { lo: 0, hi: 0.2, prev: 0, smooth: 0, lastKick: 0 };   // follows the track's own loudness
var kickFlash = 0;

function setPhase(next) {
    phase = next;
    var player = next === "player";
    stage.classList.toggle("is-player", player && !!dial);
    body.classList.toggle("is-player", player);
}

// ===== Cutting the needle out of the frozen frame ============================

var dial = null;             // { plate, sprite, sweep } once the stills are cut
var dialLoading = false;

function loadImage(src) {
    return new Promise(function(resolve, reject) {
        var img = new Image();
        img.onload = function() { resolve(img); };
        img.onerror = reject;
        img.src = src;
    });
}

function pixels(img) {
    var c = document.createElement("canvas");
    c.width = 640; c.height = 268;
    var g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, 640, 268);
    return g.getImageData(0, 0, 640, 268);
}

// The second still is from a moment earlier and the camera has crept since,
// so find the nudge that lines it back up, judged on a patch of dial well
// away from the needle (the right-hand side).
function alignment(a, b) {
    var best = { dx: 0, dy: 0, sad: Infinity };
    for (var dy = -8; dy <= 8; dy++) {
        for (var dx = -8; dx <= 8; dx++) {
            var sad = 0;
            for (var y = 70; y < 200; y += 2) {
                for (var x = 410; x < 530; x += 2) {
                    var i = (y * 640 + x) * 4;
                    var j = ((y + dy) * 640 + x + dx) * 4;
                    sad += Math.abs(a.data[i + 1] - b.data[j + 1]) + Math.abs(a.data[i + 2] - b.data[j + 2]);
                }
            }
            if (sad < best.sad) best = { dx: dx, dy: dy, sad: sad };
        }
    }
    return best;
}

function grow(mask, radius) {
    var out = new Uint8Array(mask.length);
    for (var y = 0; y < 268; y++) {
        for (var x = 0; x < 640; x++) {
            if (!mask[y * 640 + x]) continue;
            for (var yy = Math.max(0, y - radius); yy <= Math.min(267, y + radius); yy++) {
                for (var xx = Math.max(0, x - radius); xx <= Math.min(639, x + radius); xx++) {
                    out[yy * 640 + xx] = 1;
                }
            }
        }
    }
    return out;
}

function maskCanvas(mask, blur) {
    var c = document.createElement("canvas");
    c.width = 640; c.height = 268;
    var g = c.getContext("2d");
    var data = g.createImageData(640, 268);
    for (var i = 0; i < mask.length; i++) {
        if (mask[i]) { data.data[i * 4] = data.data[i * 4 + 1] = data.data[i * 4 + 2] = 255; data.data[i * 4 + 3] = 255; }
    }
    g.putImageData(data, 0, 0);
    if (!blur) return c;
    var soft = document.createElement("canvas");
    soft.width = 640; soft.height = 268;
    var sg = soft.getContext("2d");
    sg.filter = "blur(" + blur + "px)";
    sg.drawImage(c, 0, 0);
    return soft;
}

function buildDial() {
    if (dial || dialLoading) return;
    dialLoading = true;
    Promise.all([loadImage(STILL), loadImage(STILL_CLEAN)]).then(function(imgs) {
        var a = pixels(imgs[0]), b = pixels(imgs[1]);
        var al = alignment(a, b);

        // The needle is dark navy, the dome and band around it are green and
        // orange, so: pixels that are dark and bluish, that differ from the
        // other still (it isn't there), in a cone around where the film leaves
        // the needle resting. Only the piece that touches the hub is kept.
        var mine = new Uint8Array(640 * 268);
        for (var y = 10; y < 258; y++) {
            for (var x = 10; x < 630; x++) {
                var dx = x - HUB.x, dy = y - HUB.y, r = Math.sqrt(dx * dx + dy * dy);
                if (r < 30 || r > 90) continue;
                var off = Math.atan2(dy, dx) - REST_GUESS;
                off = Math.atan2(Math.sin(off), Math.cos(off));
                if (Math.abs(off) > CONE) continue;
                var i = (y * 640 + x) * 4, j = ((y + al.dy) * 640 + x + al.dx) * 4;
                var R = a.data[i], G = a.data[i + 1], Bl = a.data[i + 2];
                var d = Math.abs(R - b.data[j]) + Math.abs(G - b.data[j + 1]) + Math.abs(Bl - b.data[j + 2]);
                if (R + G + Bl < 260 && Bl >= G - 5 && d > 40) mine[y * 640 + x] = 1;
            }
        }
        var wide = grow(mine, 1);
        var diff = mine;
        var seen = new Uint8Array(wide.length), stack = [], blob = new Uint8Array(wide.length);
        for (var rad = 30; rad < 60 && !stack.length; rad += 1) {
            for (var ang = REST_GUESS - CONE; ang <= REST_GUESS + CONE && !stack.length; ang += 0.04) {
                var sx = Math.round(HUB.x + Math.cos(ang) * rad), sy = Math.round(HUB.y + Math.sin(ang) * rad);
                if (wide[sy * 640 + sx]) stack.push(sy * 640 + sx);
            }
        }
        var sumC = 0, sumS = 0, n = 0;
        while (stack.length) {
            var p = stack.pop();
            if (seen[p] || !wide[p]) continue;
            seen[p] = 1; blob[p] = 1;
            var px = p % 640, py = (p / 640) | 0;
            if (diff[p]) { var vx = px - HUB.x, vy = py - HUB.y, vl = Math.sqrt(vx * vx + vy * vy); sumC += vx / vl; sumS += vy / vl; n++; }
            if (px > 0) stack.push(p - 1);
            if (px < 639) stack.push(p + 1);
            if (py > 0) stack.push(p - 640);
            if (py < 267) stack.push(p + 640);
        }
        if (n < 40) throw new Error("no needle found");
        var rest = Math.atan2(sumS, sumC);          // where the film left the needle

        var tight = maskCanvas(grow(blob, 1), 1);   // the needle, for the sprite
        var patch = maskCanvas(grow(blob, 4), 2);   // the dial under it, to repair

        // plate: the frozen frame, with the needle's patch of dial taken from the other still
        var plate = document.createElement("canvas");
        plate.width = 640; plate.height = 268;
        var pg = plate.getContext("2d");
        pg.drawImage(imgs[0], 0, 0, 640, 268);
        var fix = document.createElement("canvas");
        fix.width = 640; fix.height = 268;
        var fg = fix.getContext("2d");
        fg.drawImage(imgs[1], -al.dx, -al.dy, 640, 268);
        fg.globalCompositeOperation = "destination-in";
        fg.drawImage(patch, 0, 0);
        pg.drawImage(fix, 0, 0);

        // sprite: the needle's own pixels from the frozen frame, hub end faded out
        // so the hub it grows from stays put underneath
        var sprite = document.createElement("canvas");
        sprite.width = 640; sprite.height = 268;
        var sg = sprite.getContext("2d");
        sg.drawImage(imgs[0], 0, 0, 640, 268);
        sg.globalCompositeOperation = "destination-in";
        sg.drawImage(tight, 0, 0);
        sg.globalCompositeOperation = "destination-out";
        var fade = sg.createRadialGradient(HUB.x, HUB.y, 26, HUB.x, HUB.y, 33);
        fade.addColorStop(0, "rgba(0,0,0,1)");
        fade.addColorStop(1, "rgba(0,0,0,0)");
        sg.fillStyle = fade;
        sg.fillRect(0, 0, 640, 268);

        // The ribbed band. Its stripes are what stand out from a blurred copy of
        // the picture, so cut out the stripy area that joins up with a seed on
        // the top of the band, and keep a brightened copy of just that to light.
        var blurred = document.createElement("canvas");
        blurred.width = 640; blurred.height = 268;
        var bg = blurred.getContext("2d", { willReadFrequently: true });
        bg.filter = "blur(2.5px)";
        bg.drawImage(imgs[0], 0, 0, 640, 268);
        var soft = bg.getImageData(0, 0, 640, 268);
        var stripes = new Uint8Array(640 * 268);
        for (var sy2 = 20; sy2 < 235; sy2++) {
            for (var sx2 = 170; sx2 < 540; sx2++) {
                var q = (sy2 * 640 + sx2) * 4;
                var dd = Math.abs(a.data[q] - soft.data[q]) + Math.abs(a.data[q + 1] - soft.data[q + 1]) + Math.abs(a.data[q + 2] - soft.data[q + 2]);
                if (dd > 38 && !(a.data[q + 1] > a.data[q] + 40 && a.data[q + 1] > a.data[q + 2] + 10)) stripes[sy2 * 640 + sx2] = 1;
            }
        }
        // ...and only inside the green half circle: the band is a ring around
        // BAND_C, and the speakers and the outer green rim are all further out
        var joined = grow(stripes, 2);
        var bandBlob = new Uint8Array(joined.length);
        for (var by = 0; by < 268; by++) {
            for (var bx = 0; bx < 640; bx++) {
                if (!joined[by * 640 + bx]) continue;
                var bdx = bx - BAND_C.x, bdy = by - BAND_C.y, br = Math.sqrt(bdx * bdx + bdy * bdy);
                if (br > BAND_C.inner && br < BAND_C.outer && by < BAND_C.y + 6) bandBlob[by * 640 + bx] = 1;
            }
        }
        var bandMask = maskCanvas(bandBlob, 1);
        var lit = document.createElement("canvas");
        lit.width = 640; lit.height = 268;
        var lg = lit.getContext("2d");
        lg.filter = "brightness(1.9) saturate(1.9)";
        lg.drawImage(plate, 0, 0);
        lg.filter = "none";
        lg.globalCompositeOperation = "destination-in";
        lg.drawImage(bandMask, 0, 0);

        // the speakers: a soft-edged round cut of each ring, to thump
        var speakers = SPEAKERS.map(function(s) {
            var d = (s[2] + 4) * 2;
            var c = document.createElement("canvas");
            c.width = d; c.height = d;
            var cg = c.getContext("2d");
            cg.drawImage(plate, s[0] - d / 2, s[1] - d / 2, d, d, 0, 0, d, d);
            cg.globalCompositeOperation = "destination-in";
            var m = cg.createRadialGradient(d / 2, d / 2, d / 2 - 5, d / 2, d / 2, d / 2);
            m.addColorStop(0, "rgba(0,0,0,1)");
            m.addColorStop(1, "rgba(0,0,0,0)");
            cg.fillStyle = m;
            cg.fillRect(0, 0, d, d);
            return { x: s[0], y: s[1], r: s[2], kind: s[3], d: d, img: c };
        });

        dial = { plate: plate, sprite: sprite, lit: lit, rest: rest, speakers: speakers, sweep: (-0.25 - rest + 6.283) % 6.283 };
        if (phase === "player") stage.classList.add("is-player");
    }).catch(function() {
        dialLoading = false;  // no dial: the film's own frozen frame stays up
    });
}

// ===== The film ==============================================================

function startFilm(from) {
    stopAll();
    setPhase("video");
    skipBtn.classList.remove("show");
    loading.hidden = false;
    needle.pos = 0; needle.vel = 0;
    buildDial();

    var go = function() {
        loading.hidden = true;
        video.currentTime = from != null ? from : VIDEO_START;
        var p = video.play();
        if (p && p.catch) p.catch(function() { /* blocked: a click on the film is the fallback */ });
    };
    // The clip is fetched whole and played from memory, so jumping to 0:25
    // (and SKIP's jump) works on any server, including ones that can't seek.
    if (video.readyState >= 1) go();
    else {
        var token = ++loadToken;
        fetch(VIDEO_SRC).then(function(r) { return r.blob(); }).then(function(blob) {
            if (token !== loadToken || phase !== "video") return;
            video.addEventListener("loadedmetadata", go, { once: true });
            video.src = URL.createObjectURL(blob);
        }).catch(function() {
            if (token !== loadToken) return;
            video.addEventListener("loadedmetadata", go, { once: true });
            video.src = VIDEO_SRC;
        });
    }
    loop();
}

// The two moments in the film that matter: SKIP appearing, and the freeze
function watchFilm() {
    if (phase !== "video" || video.paused) return;
    var t = video.currentTime;
    if (t - VIDEO_START >= SKIP_AFTER && t < SKIP_TO) skipBtn.classList.add("show");
    if (t >= SKIP_TO && t < FREEZE_AT) skipBtn.classList.remove("show");
    if (t >= FREEZE_AT) {
        video.pause();
        skipBtn.classList.remove("show");
        loadCD();
    }
}
// frame-accurate where the browser can say when a frame is shown; timeupdate
// backs it up if animation frames are being held back
video.addEventListener("timeupdate", watchFilm);
if (video.requestVideoFrameCallback) {
    (function onFrame() {
        watchFilm();
        video.requestVideoFrameCallback(onFrame);
    })();
}

// Runs every frame while the window is open: watches the film, and animates
// the dial once the film has frozen.
function loop() {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(function frame(now) {
        if (win.style.display === "none") { rafId = 0; return; }

        watchFilm();
        if (phase === "player") {
            step(now);
            if (dial) draw();
        }
        rafId = requestAnimationFrame(frame);
    });
}

// SKIP on the film: jump to just before the dial's cut and let it play on
skipBtn.addEventListener("click", function() {
    skipBtn.classList.remove("show");
    if (phase !== "video") return;
    video.currentTime = SKIP_TO;
    video.play();
});
// If the browser refused to autoplay, a click on the film starts it
video.addEventListener("click", function() {
    if (phase === "video" && video.paused) video.play();
});

// ===== The music =============================================================

function buildAudio() {
    if (audio) return;
    audio = new Audio();
    audio.preload = "auto";
    audio.addEventListener("ended", function() { nextTrack(); });
    audio.addEventListener("play", syncPlayBtn);
    audio.addEventListener("pause", syncPlayBtn);
    try {
        var AC = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AC();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.2;
        freq = new Uint8Array(analyser.frequencyBinCount);
        audioCtx.createMediaElementSource(audio).connect(analyser);
        analyser.connect(audioCtx.destination);
    } catch (e) {
        analyser = null; // no analyser: the dial falls back to a made-up beat
    }
}

// The film has frozen on the seated CD: the music starts on the same beat
function loadCD() {
    buildAudio();
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    needle.vel += 6;
    kickFlash = 1;
    setPhase("player");
    nextBtn.disabled = false;
    playBtn.disabled = false;
    playTrack(startTrack);
}

function playTrack(i) {
    trackIndex = i;
    var track = TRACKS[i];
    lcd.textContent = track.title;
    showPads(!!track.pads);
    audio.src = encodeURI(track.src);
    var p = audio.play();
    if (p && p.catch) p.catch(function() {
        lcd.textContent = track.title + "  (PRESS PLAY)";
        syncPlayBtn();
    });
    syncPlayBtn();
}

function nextTrack() {
    if (!audio) return;
    var i;
    do { i = Math.floor(Math.random() * TRACKS.length); } while (TRACKS.length > 1 && i === trackIndex);
    playTrack(i);
}

function syncPlayBtn() {
    var playing = audio && !audio.paused;
    playBtn.innerHTML = playing ? "&#10074;&#10074; PAUSE" : "&#9654; PLAY";
    playBtn.classList.toggle("pulse", !!audio && audio.paused && phase === "player" && !audio.currentTime);
}

playBtn.addEventListener("click", function() {
    if (!audio) return;
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    if (audio.paused) audio.play(); else audio.pause();
});
nextBtn.addEventListener("click", nextTrack);

// ===== The pads ==============================================================

var padBuffers = {};       // line number -> decoded AudioBuffer
var padsLoading = false;
var padGain = null;
var padVoice = null;
var lcdTimer = 0;

PADS.forEach(function(p, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "loc-pad";
    b.style.setProperty("--h", (150 + i * 28) % 360);
    b.title = p[1];
    b.innerHTML = '<span>' + (i + 1) + '</span>';
    // on the press, not the release: that is the fast part
    b.addEventListener("pointerdown", function(e) {
        if (e.button !== 0) return;
        e.preventDefault();
        hitPad(i);
    });
    b.addEventListener("keydown", function(e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hitPad(i); } });
    padsEl.appendChild(b);
});

function showPads(on) {
    padsEl.hidden = !on;
    if (on) loadPads();
}

function loadPads() {
    if (padsLoading || !audioCtx) return;
    padsLoading = true;
    padGain = audioCtx.createGain();
    padGain.gain.value = 1;
    padGain.connect(analyser || audioCtx.destination);
    PADS.forEach(function(p) {
        fetch(PAD_DIR + "line-" + String(p[0]).padStart(2, "0") + ".mp3")
            .then(function(r) { return r.arrayBuffer(); })
            .then(function(buf) {
                return new Promise(function(ok, no) { audioCtx.decodeAudioData(buf, ok, no); });
            })
            .then(function(decoded) { padBuffers[p[0]] = decoded; })
            .catch(function() { padsLoading = false; });
    });
}

function hitPad(i) {
    if (padsEl.hidden || !audioCtx) return;
    if (audioCtx.state === "suspended") audioCtx.resume();
    var p = PADS[i];
    var buf = padBuffers[p[0]];
    var btn = padsEl.children[i];
    btn.classList.remove("hit"); void btn.offsetWidth; btn.classList.add("hit");
    if (!buf) return;
    var t = audioCtx.currentTime;
    if (padVoice) {          // one voice at a time: a new hit cuts the last
        try { padVoice.gain.gain.cancelScheduledValues(t); padVoice.gain.gain.setTargetAtTime(0, t, 0.008); padVoice.src.stop(t + 0.04); } catch (e) {}
    }
    var src = audioCtx.createBufferSource();
    var g = audioCtx.createGain();
    src.buffer = buf;
    src.connect(g); g.connect(padGain);
    src.start(t);
    padVoice = { src: src, gain: g };
    needle.vel += 5;
    kickFlash = 1;
    lcd.textContent = p[1];
    clearTimeout(lcdTimer);
    lcdTimer = setTimeout(function() { lcd.textContent = TRACKS[trackIndex].title; }, 900);
}

document.addEventListener("keydown", function(e) {
    if (padsEl.hidden || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= PADS.length) hitPad(n - 1);
});

// ===== The needle ============================================================
// A spring with a kick. The music sets where the needle wants to be, scaled
// against the loudest and quietest this song has been so a quiet track swings
// as far as a loud one; a sudden jump in the bass shoves it; and it's
// underdamped, so it overshoots and settles like a real gauge that's been
// startled.

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function band(from, to) {
    var sum = 0;
    for (var i = from; i < to; i++) sum += freq[i];
    return sum / ((to - from) * 255);
}

var lastStep = 0;
var punch = { bass: 0, mid: 0, high: 0 };    // how hard each part of the sound is hitting right now
var agc = { loud: { lo: 0, hi: 0.2 } };

// 0..1 against the quietest and loudest this song has been lately, so a
// quiet track moves everything as far as a loud one
function normalise(key, v, dt) {
    var a = agc[key];
    a.lo += (v - a.lo) * (v < a.lo ? 0.3 : 0.002);
    a.hi += (v - a.hi) * (v > a.hi ? 0.4 : 0.006);
    return clamp((v - a.lo) / (a.hi - a.lo + 0.03), 0, 1);
}

var prevFreq = new Uint8Array(512);
var fluxHi = { bass: 0.02, mid: 0.02, high: 0.02 };

// positive change between this frame's spectrum and the last, 0..1-ish
function flux(from, to) {
    var sum = 0;
    for (var i = from; i < to; i++) {
        var d = freq[i] - prevFreq[i];
        if (d > 0) sum += d;
    }
    return sum / ((to - from) * 255);
}

// a hit's strength against the biggest hits this song has had lately
function fluxNorm(key, v, dt) {
    var h = fluxHi[key];
    h += (v - h) * (1 - Math.exp(-dt * (v > h ? 40 : 0.7)));
    fluxHi[key] = h;
    return clamp(v / (h * 0.85 + 0.004), 0, 1);
}

function step(now) {
    var dt = Math.min(0.05, (now - (lastStep || now)) / 1000);
    lastStep = now;
    var sec = now / 1000;
    var target = 0;
    var playing = audio && !audio.paused;

    if (playing) {
        var fb, fm, fh, loud;
        if (analyser) {
            analyser.getByteFrequencyData(freq);
            // flux: how much each band has just gone UP - drum hits, not
            // sustained notes, which is what a held bass line would drown in
            fb = flux(1, 8); fm = flux(8, 48); fh = flux(48, 180);
            loud = band(1, 60);
            if (loud < 0.002) silentFrames++; else silentFrames = 0;
            prevFreq.set(freq);
        }
        // no analyser, or it's reading silence from a track that is clearly playing
        if (!analyser || silentFrames > 90) {
            var beat = Math.pow(Math.max(0, Math.sin(audio.currentTime * Math.PI * (140 / 60))), 8);
            fb = 0.05 * beat; fm = 0.04 * Math.pow(Math.max(0, Math.sin(audio.currentTime * Math.PI * (140 / 60) + 1.5)), 8); fh = 0.03 * Math.abs(Math.sin(sec * 11));
            loud = 0.3 + 0.2 * beat;
        }
        var bn = fluxNorm("bass", fb, dt);
        var mn = fluxNorm("mid", fm, dt);
        var hn = fluxNorm("high", fh, dt);
        var ln = normalise("loud", loud, dt);

        // the speakers: jump straight to the hit, then let go
        punch.bass = Math.max(punch.bass * Math.exp(-dt * 8), bn);
        punch.mid = Math.max(punch.mid * Math.exp(-dt * 10), mn);
        punch.high = Math.max(punch.high * Math.exp(-dt * 12), hn);
        levels.bass = punch.bass; levels.mid = punch.mid; levels.high = punch.high;

        // the arm: it rides the overall loudness and swings up on every hit
        // only the real peaks count: the rest is the track's constant fizz
        var peak = function(v) { return Math.pow(clamp((v - 0.6) / 0.4, 0, 1), 1.2); };
        var hit = Math.max(peak(bn), peak(mn) * 0.5, peak(hn) * 0.25);
        var rate = hit > energy.smooth ? 50 : 14;
        energy.smooth += (hit - energy.smooth) * (1 - Math.exp(-dt * rate));
        if (bn > 0.55 && energy.prev <= 0.55 && sec - energy.lastKick > 0.1) {
            kickFlash = 1;
            energy.lastKick = sec;
        }
        energy.prev = bn;
        var raw = 0.04 + 0.12 * ln + 0.9 * energy.smooth;
        target = clamp((raw - 0.28) / 0.52, 0, 1);   // stretch the busy middle to the whole dial
    } else {
        // paused: sag to where the film left it
        target = 0;
        energy.smooth *= 0.9; energy.prev *= 0.9;
        punch.bass *= 0.9; punch.mid *= 0.9; punch.high *= 0.9;
        levels.bass = punch.bass; levels.mid = punch.mid; levels.high = punch.high;
    }

    // stiff and nearly critically damped: it gets to the target in about a
    // tenth of a second, overshoots a touch, and doesn't ring
    var k = 520, c = 31;
    var acc = k * (target - needle.pos) - c * needle.vel;
    needle.vel += acc * dt;
    needle.pos += needle.vel * dt;
    if (needle.pos < 0) { needle.pos = 0; needle.vel = 0; }
    if (needle.pos > 1) { needle.pos = 1; needle.vel = Math.min(0, needle.vel) * 0.3; }
    kickFlash = Math.max(0, kickFlash - dt * 5);
}

// ===== Drawing the dial ======================================================
// The frozen frame, with its own needle swung by the music and its speakers
// thumping.

function draw() {
    var g = ctx2d;
    var pos = clamp(needle.pos, 0, 1);
    var kick = kickFlash;

    g.clearRect(0, 0, 640, 268);
    g.drawImage(dial.plate, 0, 0);

    // the ribbed band lights up inside the green circle, from its very bottom
    // (the left foot) up to the arm, and stays lit from there on: only the
    // band's own pixels, in the fan between the foot and wherever the arm is
    var armAngle = dial.rest + pos * dial.sweep;
    if (armAngle < 0) armAngle += Math.PI * 2;
    g.save();
    g.beginPath();
    g.moveTo(HUB.x, HUB.y);
    g.arc(HUB.x, HUB.y, 260, BAND_FOOT, armAngle);
    g.closePath();
    g.clip();
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.45 + 0.3 * punch.bass;
    g.drawImage(dial.lit, 0, 0);
    g.restore();

    // the speakers thump: each is a copy of its own ring from the frame,
    // blown up a touch on a hit and flashed
    for (var i = 0; i < dial.speakers.length; i++) {
        var sp = dial.speakers[i];
        var lv = punch[sp.kind];
        if (lv < 0.02) continue;
        var s = 1 + (0.06 + 0.12 * (sp.r / 21)) * lv;
        g.save();
        g.translate(sp.x, sp.y);
        g.scale(s, s);
        g.drawImage(sp.img, -sp.d / 2, -sp.d / 2);
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = 0.4 * lv;
        g.drawImage(sp.img, -sp.d / 2, -sp.d / 2);
        g.restore();
    }

    // the needle itself, swung about the hub
    g.save();
    g.translate(HUB.x, HUB.y);
    g.rotate(pos * dial.sweep);
    g.translate(-HUB.x, -HUB.y);
    g.drawImage(dial.sprite, 0, 0);
    g.restore();
}

// ===== Opening, closing ======================================================

function stopAll() {
    cancelAnimationFrame(rafId); rafId = 0;
    video.pause();
    if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); }
    skipBtn.classList.remove("show");
    playBtn.disabled = true; nextBtn.disabled = true;
    playBtn.classList.remove("pulse");
    playBtn.innerHTML = "&#9654; PLAY";
    lcd.textContent = "LOADING CD...";
    levels.bass = levels.mid = levels.high = 0;
    energy.lo = 0; energy.hi = 0.2; energy.prev = 0; energy.smooth = 0; energy.lastKick = 0;
    punch.bass = punch.mid = punch.high = 0;
    agc.loud.lo = 0; agc.loud.hi = 0.2; fluxHi.bass = fluxHi.mid = fluxHi.high = 0.02; prevFreq.fill(0);
    kickFlash = 0; lastStep = 0; silentFrames = 0;
    showPads(false);
    setPhase("idle");
}

// Closing the window (not minimising it) stops the film and the music, so
// opening it again starts the film over from 0:25.
new MutationObserver(function() {
    if (win.style.display === "none" && phase !== "idle") stopAll();
}).observe(win, { attributes: true, attributeFilter: ["style"] });

// Another window can open nodder as if SKIP had just been pressed: the film
// jumps to just before the dial and plays into the player. `at` is where the
// window should appear ({ left, top } in page pixels).
window.openNodderSkipped = function(at) {
    if (at) { win.style.left = at.left + "px"; win.style.top = at.top + "px"; }
    showPopup("location-window", document.getElementById("location-icon-group"));
    startFilm(SKIP_TO);
};

// The chat in claude-popup.js builds nodder into a message: the player's body
// moves into `container`, the film jumps to the dial and the CD opens on
// N.W.A. close() puts it all back.
window.nodderEmbed = {
    open: function(container) {
        win.style.display = "";
        container.appendChild(body);
        startTrack = NWA_TRACK;
        startFilm(SKIP_TO);
    },
    close: function() {
        stopAll();
        startTrack = 0;
        win.appendChild(body);
    }
};

makeElementDraggable("location-icon-group", function() {
    var origin = document.getElementById("location-icon-group");
    if (!$(win).is(":hidden")) {
        hidePopup("location-window", origin);
        return;
    }
    showPopup("location-window", origin);
    startFilm();
});

})();
