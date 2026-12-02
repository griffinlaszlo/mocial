// player-versions - a V0 / V1 / V2 switch in the title bar of the stem player
// and of drestem, to flip between the designs each went through. Loaded after
// main.js, before stems.js and drestem.js.
//
// The newest version of each is the live file (stems.js, drestem.js) and loads
// with the page, like every other window. The older ones sit in stems-versions/
// and drestem-versions/ and load the first time you pick them. Each version
// builds its own window with its own id and registers it here
// (PlayerVersions.register); the desktop icon belongs to this file, so it opens
// whichever version you used last (the newest the first time).
//
// Switching hides the open version - which stops its audio, like its X - and
// opens the other where the first one was.
(function() {
"use strict";

var GROUPS = {
    stems: {
        icon: "stems-icon-group",
        versions: [
            { label: "V0", name: "first desk", win: "stems-v0-window", src: "stems-versions/v0-first-desk.js?v=3" },
            { label: "V1", name: "short shots", win: "stems-v1-window", src: "stems-versions/v1-short-shots.js?v=2" },
            { label: "V2", name: "lyric pads + REC", win: "stems-window" },
            { label: "V3", name: "decks", win: "stems-v3-window", src: "stems-versions/v3-decks.js?v=5",
              css: "stems-versions/v3-decks.css?v=2" }
        ]
    },
    drestem: {
        icon: "drestem-icon-group",
        versions: [
            { label: "V0", name: "lyric list", win: "drestem-v0-window", src: "drestem-versions/v0-lyric-list.js?v=1",
              css: "drestem-versions/v0-lyric-list.css?v=1" },
            { label: "V1", name: "pad game", win: "drestem-window" }
        ]
    }
};

function pref(group, val) {
    try {
        if (val === undefined) return localStorage.getItem("player-version-" + group);
        localStorage.setItem("player-version-" + group, String(val));
    } catch (e) {}
    return null;
}
function latest(group) { return GROUPS[group].versions.length - 1; }
function chosen(group) {
    var n = parseInt(pref(group), 10);
    return n >= 0 && n <= latest(group) ? n : latest(group);
}
function visible(win) { return win && $(win).is(":visible"); }

var waiting = {};          // "group:idx" -> callbacks, for a version still loading

// Called by each version once its window is built
function register(group, idx, api) {
    var v = GROUPS[group].versions[idx];
    v.api = api;
    v.winEl = api.win;
    attachSwitch(group, idx);
    var key = group + ":" + idx;
    (waiting[key] || []).forEach(function(fn) { fn(); });
    delete waiting[key];
}

// The switch, in the title bar between the title and the window's buttons
function attachSwitch(group, idx) {
    var v = GROUPS[group].versions[idx];
    var header = v.winEl.querySelector(".windows-header-wrapper");
    if (!header) return;
    var title = header.querySelector(".window-title");
    // a lazy window is built after main.js gave the others their title-bar icon
    if (title && !title.querySelector(".window-title-icon") && windowIcons[v.winEl.id]) {
        var img = document.createElement("img");
        img.src = windowIcons[v.winEl.id];
        img.className = "window-title-icon";
        img.draggable = false;
        img.alt = "";
        title.insertBefore(img, title.firstChild);
    }
    var box = document.createElement("div");
    box.className = "pv-switch";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Version");
    GROUPS[group].versions.forEach(function(other, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "pv-btn" + (i === idx ? " on" : "");
        b.textContent = other.label;
        b.title = other.label + ": " + other.name;
        b.setAttribute("aria-label", "Version " + other.label + ", " + other.name);
        b.setAttribute("aria-pressed", i === idx ? "true" : "false");
        // pointerdown on a title bar would start a drag
        b.addEventListener("pointerdown", function(e) { e.stopPropagation(); });
        b.addEventListener("click", function(e) {
            e.stopPropagation();
            if (i !== idx) switchTo(group, i);
        });
        box.appendChild(b);
    });
    header.appendChild(box);
}

// Resolves with the version's api once it's built, loading it if it isn't
function ensure(group, idx, done) {
    var v = GROUPS[group].versions[idx];
    if (v.api) { done(v); return; }
    var key = group + ":" + idx;
    (waiting[key] = waiting[key] || []).push(function() { done(v); });
    if (v.loading || !v.src) return;
    v.loading = true;
    if (v.css) {
        var link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = v.css;
        document.head.appendChild(link);
    }
    var s = document.createElement("script");
    s.src = v.src;
    s.onerror = function() { v.loading = false; };
    document.body.appendChild(s);
}

function openedVersion(group) {
    var found = -1;
    GROUPS[group].versions.forEach(function(v, i) { if (visible(v.winEl)) found = i; });
    return found;
}

function switchTo(group, idx) {
    var cur = openedVersion(group);
    var from = cur >= 0 ? GROUPS[group].versions[cur].winEl : null;
    ensure(group, idx, function(v) {
        // the other one may have been closed while this loaded
        if (from && !visible(from)) from = null;
        if (v.winEl === from) return;
        if (from) {
            v.winEl.style.left = from.style.left || (from.offsetLeft + "px");
            v.winEl.style.top = from.style.top || (from.offsetTop + "px");
            $(from).hide();
        }
        $(v.winEl).show();
        bringToFront(v.winEl);
        keepOnScreen(v.winEl);
        pref(group, idx);
        v.api.open();
    });
}

// The desktop icon: close whichever version is open, or open the one you used last
function iconClick(group) {
    var origin = document.getElementById(GROUPS[group].icon);
    var cur = openedVersion(group);
    if (cur >= 0) {
        hidePopup(GROUPS[group].versions[cur].win, origin);
        return;
    }
    var idx = chosen(group);
    ensure(group, idx, function(v) {
        showPopup(v.win, origin);
        v.api.open();
    });
}

window.PlayerVersions = { register: register };

Object.keys(GROUPS).forEach(function(group) {
    makeElementDraggable(GROUPS[group].icon, function() { iconClick(group); });
});

})();
