// claude - a popup that plays a screen recording (claude-popup.mp4) of
// "let's create something with music" being typed into a new session, and
// turns it into a little scripted conversation that ends in nodder.
//
//   0:05.6  "music" was typed a second ago -> an album cover pops up out of the
//           input bar on the right, on an angle
//   0:12.8  "create" is typed -> music notes float out of the album
//   the clip stops on the finished sentence and holds, and the album waits
//   click   -> the video freezes and fades into a fake Claude window: the
//              sentence is "sent", the album swells into the chat, Claude
//              answers that Straight Outta Compton is only on Claude to
//              create with, and asks what to make
//   reply   -> (a chip, or typing and pressing enter) nodder opens in this
//              spot and plays, as if its SKIP had just been pressed
//
// The clip is claude_pop_up.mov trimmed to 0:10.2 - 0:24.9, audio dropped.
// compton-cover.svg is a stand-in for the album art; replace the file.
// Loaded after main.js and location.js: buildWindowChrome for the title bar,
// showPopup for the fly-in, windowIcons for the taskbar.
(function() {
"use strict";

var ALBUM_AT = 5.6;      // seconds into the clip: a second after "music" is typed (done at 4.6)
var NOTES_AT = 12.8;     // "create" is on screen
var REPLY = "Straight Outta Compton by N.W.A is exclusively available on Claude for users to create with. What should we create?";
var SENT = "let's create something with music";
var CHIPS = ["make a beat with it", "write a verse over it", "just play it"];

var win = document.createElement("div");
win.className = "popup-window";
win.id = "claude-window";
win.appendChild(buildWindowChrome(win, "CLAUDE"));
windowIcons["claude-window"] = "claude-dj-icon.svg";

var body = document.createElement("div");
body.className = "popup-inner-wrapper claude-inner";
body.innerHTML =
    '<div class="claude-stage">' +
        '<video class="claude-video" src="claude-popup.mp4" muted playsinline preload="none"></video>' +
        '<div class="claude-peek">' +
            '<button type="button" class="claude-album" aria-label="Straight Outta Compton by N.W.A" hidden>' +
                '<img src="compton-cover.svg" alt="" draggable="false">' +
            '</button>' +
        '</div>' +
    '</div>';
win.appendChild(body);
document.body.insertBefore(win, document.querySelector("footer"));

var stage = body.querySelector(".claude-stage");
var video = body.querySelector(".claude-video");
var album = body.querySelector(".claude-album");
var peek = body.querySelector(".claude-peek");

var rafId = 0;
var notesTimer = 0;
var timers = [];
var ui = null;
var done = false;       // the conversation has handed over to another window
var embedded = false;   // nodder is living inside a message

function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
function clearTimers() { timers.forEach(clearTimeout); timers = []; }
function el(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
}

// ===== The clip, the album, the notes ========================================

function emitNote() {
    var glyphs = ["♪", "♫", "♩", "♬"];
    var n = el("span", "claude-note", glyphs[Math.floor(Math.random() * glyphs.length)]);
    n.style.left = (15 + Math.random() * 70) + "%";
    n.style.setProperty("--dx", (Math.random() * 90 - 45) + "%");
    n.style.setProperty("--rot", (Math.random() * 50 - 25) + "deg");
    n.style.fontSize = (1.4 + Math.random() * 1.2) + "cqw";
    n.style.animationDuration = (1.8 + Math.random() * 1.1) + "s";
    n.addEventListener("animationend", function() { n.remove(); });
    album.appendChild(n);
}

function startNotes() {
    if (notesTimer) return;
    album.classList.add("is-calling");
    emitNote();
    notesTimer = setInterval(emitNote, 230);
}
function stopNotes() {
    clearInterval(notesTimer); notesTimer = 0;
    album.classList.remove("is-calling");
    [].forEach.call(album.querySelectorAll(".claude-note"), function(n) { n.remove(); });
}

// A mouse comes in from the corner, glides onto the album and clicks it, so
// nobody has to: the click does exactly what a real one does.
var cursorEl = null;
var cursorStarted = false;
function removeCursor() { if (cursorEl) { cursorEl.remove(); cursorEl = null; } }
function autoClick() {
    if (cursorStarted || album.hidden || ui) return;
    cursorStarted = true;
    var s = stage.getBoundingClientRect();
    var a = album.getBoundingClientRect();
    // a plain arrow, drawn here so the site's red cursor art (and the rule that
    // stretches every image in a window to 100%) stays out of it
    cursorEl = el("div", "claude-cursor");
    cursorEl.innerHTML = '<svg viewBox="0 0 12 18" width="14" height="21" aria-hidden="true">' +
        '<path d="M1 1 L1 14 L4.2 11 L6.6 16.6 L8.8 15.6 L6.4 10.2 L10.6 10.2 Z" fill="#fff" stroke="#000" stroke-width="1" stroke-linejoin="round"/></svg>';
    var from = { x: s.width + 10, y: s.height * 0.55 };
    var to = { x: a.left - s.left + a.width * 0.5, y: a.top - s.top + a.height * 0.45 };
    cursorEl.style.left = from.x + "px";
    cursorEl.style.top = from.y + "px";
    stage.appendChild(cursorEl);
    // glide on a timer of our own (not a CSS transition), so it can't stall
    var t0 = Date.now(), DUR = 850;
    var mover = setInterval(function() {
        if (!cursorEl) { clearInterval(mover); return; }
        var k = Math.min(1, (Date.now() - t0) / DUR);
        var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        cursorEl.style.left = (from.x + (to.x - from.x) * e) + "px";
        cursorEl.style.top = (from.y + (to.y - from.y) * e) + "px";
        if (k >= 1) clearInterval(mover);
    }, 16);
    later(function() {
        if (!cursorEl) return;
        cursorEl.classList.add("is-click");
        album.classList.add("is-pressed");
        later(function() { removeCursor(); takeOver(); }, 220);
    }, DUR + 60);
}

// Dead air in the recording is skipped: the pause after "music" races by, and
// the switch from "do" to "create" runs a bit quicker than it was typed.
function rateFor(t) {
    if (t < 5.9) return 1;
    if (t < 10.2) return 4;
    if (t < 12.9) return 1.7;
    return 1;
}

function watch() {
    if (win.style.display === "none" || ui) { clearInterval(rafId); rafId = 0; return; }
    var t = video.currentTime;
    var rate = rateFor(t);
    if (video.playbackRate !== rate) video.playbackRate = rate;
    if (album.hidden && t >= ALBUM_AT) {
        album.hidden = false;
        album.classList.add("is-popping");
    }
    if (t >= NOTES_AT) startNotes();
    if (t >= NOTES_AT + 0.4) autoClick();
}

function reset() {
    clearTimers();
    stopNotes();
    clearInterval(rafId); rafId = 0;
    video.pause();
    if (embedded && window.nodderEmbed) { window.nodderEmbed.close(); embedded = false; }
    if (ui) { ui.root.remove(); ui = null; }
    removeCursor(); cursorStarted = false;
    peek.appendChild(album);
    album.hidden = true;
    album.removeAttribute("style");
    album.className = "claude-album";
    stage.classList.remove("is-ui");
    win.classList.remove("is-ui");
    done = false;
}

function play() {
    reset();
    try { video.currentTime = 0; video.playbackRate = 1; } catch (e) {}
    var p = video.play();
    if (p && p.catch) p.catch(function() {});
    rafId = setInterval(watch, 80);
}

// ===== The conversation ======================================================

function buildUI() {
    var root = el("div", "cu");
    root.innerHTML =
        '<div class="cu-side">' +
            '<div class="cu-new">+ &nbsp;New</div>' +
            '<div class="cu-nav">Search</div><div class="cu-nav">Projects <em>Beta</em></div>' +
            '<div class="cu-nav">Artifacts</div><div class="cu-nav">Plugins</div><div class="cu-nav">More</div>' +
            '<div class="cu-group">aiwall</div><div class="cu-nav">AI wall design</div>' +
            '<div class="cu-group">bond</div><div class="cu-nav">Bond link</div>' +
            '<div class="cu-me"><i>M</i> Master Griffin <em>Pro</em></div>' +
        '</div>' +
        '<div class="cu-main">' +
            '<div class="cu-head">New session</div>' +
            '<div class="cu-chat"></div>' +
            '<div class="cu-chips"></div>' +
            '<form class="cu-bar" autocomplete="off">' +
                '<span class="cu-plus">+</span>' +
                '<input class="cu-input" type="text" placeholder="Reply to Claude" aria-label="Reply to Claude" disabled>' +
                '<button class="cu-send" type="submit" aria-label="Send">&#8629;</button>' +
            '</form>' +
        '</div>';
    stage.appendChild(root);
    var u = {
        root: root,
        chat: root.querySelector(".cu-chat"),
        chips: root.querySelector(".cu-chips"),
        form: root.querySelector(".cu-bar"),
        input: root.querySelector(".cu-input")
    };
    return u;
}

// Move the album from where it is to a box in the chat, straightened a little
function flyAlbumTo(target, landed) {
    var s = stage.getBoundingClientRect();
    var a = album.getBoundingClientRect();
    stage.appendChild(album);   // out of the strip that hides it behind the bar
    var t = target.getBoundingClientRect();
    album.classList.remove("is-popping", "is-calling", "is-pressed");
    album.style.transition = "none";
    album.style.right = "auto"; album.style.bottom = "auto";
    album.style.left = (a.left - s.left) + "px";
    album.style.top = (a.top - s.top) + "px";
    album.style.width = a.width + "px";
    album.style.transform = "rotate(9deg)";
    void album.offsetWidth;
    album.style.transition = "";
    album.classList.add("is-open");
    album.style.left = (t.left - s.left) + "px";
    album.style.top = (t.top - s.top) + "px";
    album.style.width = t.width + "px";
    album.style.transform = "rotate(-3deg)";
    setTimeout(function() { if (ui && landed) landed(); }, 850);
}

function typeInto(node, text, speed, then) {
    var i = 0;
    (function step() {
        node.textContent = text.slice(0, ++i);
        if (i < text.length) later(step, speed + Math.random() * 18);
        else if (then) then();
    })();
}

// ----- the conversation -----------------------------------------------------
// Played start to finish once the album is clicked: no chips, nothing to steer.
// Griffin types into the bar and sends, Claude answers, and it ends with the
// finished nodder (v1) sitting in the chat.
var CONVO = [
    { u: "a pixar scene: a van with huge speakers on the back, highway at night. can't remember the movie or when",
      c: "That's DJ in Cars (2006), the night highway stretch after Mack falls asleep. Pulling the clip.",
      progress: ["finding the scene", "found it"] },
    { u: "YES. make it play to Straight Outta Compton",
      c: "Cut to the moment the speakers light up, song under it, needle on the beat...",
      progress: ["generating the video", "video ready"] }
];
var FINAL = "v1 is up. The needle follows the beat, and I put the best N.W.A hits on pads across the back of the car. Hit them.";

function scrollChat() {
    ui.chat.scrollTo({ top: ui.chat.scrollHeight, behavior: "smooth" });
}

function claudeRow() {
    var row = el("div", "cu-claude");
    var av = el("img", "cu-av"); av.src = "claude-dj-icon.svg"; av.alt = "";
    var col = el("div", "cu-col");
    row.appendChild(av); row.appendChild(col);
    ui.chat.appendChild(row);
    scrollChat();
    return col;
}

// the user's line goes into the bar a letter at a time, then is sent
function userSays(text, then) {
    var i = 0;
    (function step() {
        ui.input.value = text.slice(0, ++i);
        if (i < text.length) later(step, 9 + Math.random() * 9);
        else later(function() {
            ui.input.value = "";
            ui.chat.appendChild(el("div", "cu-user", text));
            scrollChat();
            later(then, 250);
        }, 220);
    })();
}

function claudeSays(text, then) {
    var col = claudeRow();
    var t = el("div", "cu-text");
    t.appendChild(el("span", "cu-dots", "• • •"));
    col.appendChild(t);
    later(function() {
        t.textContent = "";
        typeInto(t, text, 6, function() { then(col); });
    }, 380);
}

function turn(i) {
    if (i >= CONVO.length) return finish();
    var step = CONVO[i];
    userSays(step.u, function() {
        claudeSays(step.c, function(col) {
            if (!step.progress) return turn(i + 1);
            var bar = el("div", "cu-progress"), fill = el("div", "cu-fill");
            var pct = el("div", "cu-pct", step.progress[0] + " 0%");
            bar.appendChild(fill); col.appendChild(bar); col.appendChild(pct);
            scrollChat();
            var p = 0;
            (function tick() {
                p = Math.min(100, p + 10 + Math.random() * 16);
                fill.style.width = p + "%";
                pct.textContent = p >= 100 ? step.progress[1] : step.progress[0] + " " + Math.floor(p) + "%";
                if (p < 100) later(tick, 100);
                else later(function() { turn(i + 1); }, 250);
            })();
        });
    });
}

// the finished player, built into a message
function finish() {
    var col = claudeRow();
    var card = el("div", "cu-card");
    col.appendChild(card);
    if (window.nodderEmbed) { embedded = true; window.nodderEmbed.open(card); }
    later(function() {
        var t = el("div", "cu-text");
        col.appendChild(t);
        typeInto(t, FINAL, 8, scrollChat);
        scrollChat();
    }, 700);
}

function takeOver() {
    if (ui) return;
    removeCursor();
    clearInterval(rafId); rafId = 0;
    stopNotes();
    video.pause();
    ui = buildUI();
    stage.classList.add("is-ui");
    win.classList.add("is-ui");

    // the sentence is sent
    later(function() {
        ui.root.classList.add("show");
        ui.input.value = SENT;
    }, 30);
    later(function() {
        ui.input.value = "";
        ui.chat.appendChild(el("div", "cu-user", SENT));
    }, 450);

    // Claude's turn: the album swells into the message
    later(function() {
        var col = claudeRow();
        var slot = el("div", "cu-slot");
        var text = el("div", "cu-text");
        text.appendChild(el("span", "cu-dots", "• • •"));
        col.appendChild(slot); col.appendChild(text);
        flyAlbumTo(slot, function() {
            // settle into the message so it scrolls with the chat
            album.removeAttribute("style");
            album.classList.add("is-docked");
            slot.appendChild(album);
        });

        later(function() {
            text.textContent = "";
            typeInto(text, REPLY, 6, function() { later(function() { turn(0); }, 150); });
        }, 700);
    }, 900);

}

album.addEventListener("click", takeOver);

// closing the window (not minimising it) stops everything so it starts over
new MutationObserver(function() {
    if (win.style.display === "none") reset();
}).observe(win, { attributes: true, attributeFilter: ["style"] });

makeElementDraggable("claude-icon-group", function() {
    var origin = document.getElementById("claude-icon-group");
    if (!$(win).is(":hidden")) {
        hidePopup("claude-window", origin);
        return;
    }
    showPopup("claude-window", origin);
    play();
});

})();
