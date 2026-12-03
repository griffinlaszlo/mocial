// ticker - the @griffinlaszlo exchange: the channel's numbers on TikTok,
// YouTube and Instagram as a small green phosphor stock board.
//
//   tape     total following, each platform's following and its move since
//            the last reading, and the three biggest videos, rolling past
//   header   the Instagram baby photo, the handle, total following
//   board    one quote per platform: following and its move, a chart of every
//            video's views in posting order (log scale), total views
//
// Every number comes from griffinlaszlo-stats.js; nothing here is typed in.
// Loaded after main.js: buildWindowChrome for the title bar, showPopup for the
// fly-in, windowIcons for the taskbar.
(function() {
"use strict";

var S = window.GRIFFIN_STATS;
if (!S) return;

var PLATFORM_LABEL = { tiktok: "TT", youtube: "YT", instagram: "IG" };

var win = document.createElement("div");
win.className = "popup-window";
win.id = "ticker-window";
win.appendChild(buildWindowChrome(win, "GRFN EXCHANGE"));
windowIcons["ticker-window"] = "ticker-icon.svg";

var body = document.createElement("div");
body.className = "popup-inner-wrapper tk-inner";
win.appendChild(body);
document.body.insertBefore(win, document.querySelector("footer"));

function el(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
}

function compact(v) {
    if (v >= 1e9) return trim(v / 1e9) + "B";
    if (v >= 1e6) return trim(v / 1e6) + "M";
    if (v >= 1e3) return trim(v / 1e3) + "K";
    return String(Math.round(v));
}
function trim(x) {
    // drop trailing zeros after the point only: 2.30 -> 2.3, 10.0 -> 10, 840 stays 840
    return (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2)).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}

// A move between the last two readings of a count, as an arrow and an amount
function move(series) {
    var a = series[series.length - 2], b = series[series.length - 1];
    var d = a ? b[1] - a[1] : 0;
    var dir = d > 0 ? "up" : d < 0 ? "down" : "flat";
    var arrow = dir === "up" ? "▲" : dir === "down" ? "▼" : "■";
    return { dir: dir, text: arrow + (d === 0 ? "0" : compact(Math.abs(d))) };
}

var plats = S.platforms;
var followerNow = function(p) { return p.followers[p.followers.length - 1][1]; };
var totalSeries = plats[0].followers.map(function(pt, i) {
    return [pt[0], plats.reduce(function(s, p) { return s + (p.followers[i] ? p.followers[i][1] : 0); }, 0)];
});
var totalNow = totalSeries[totalSeries.length - 1][1];

// ===== Build the screen =====================================================

var crt = el("div", "tk-crt");
body.appendChild(crt);

// the tape, written twice so it can loop without a seam
var tape = el("div", "tk-tape");
tape.setAttribute("aria-hidden", "true");
var track = el("div", "tk-tape-track");
function tapeItems() {
    var items = [["GRFN", compact(totalNow) + " " + move(totalSeries).text]];
    plats.forEach(function(p) {
        items.push([p.symbol, compact(followerNow(p)) + " " + move(p.followers).text]);
    });
    S.top.slice(0, 3).forEach(function(v) {
        items.push([PLATFORM_LABEL[v.p], "“" + v.t + "” " + compact(v.v)]);
    });
    return items;
}
for (var pass = 0; pass < 2; pass++) {
    tapeItems().forEach(function(it) {
        var s = el("span", "tk-tape-item");
        s.appendChild(el("b", null, it[0]));
        s.appendChild(document.createTextNode(" " + it[1]));
        track.appendChild(s);
    });
}
tape.appendChild(track);
crt.appendChild(tape);

// header: photo, handle, total following
var head = el("div", "tk-head");
var port = el("div", "tk-porthole");
var avatar = el("img", "tk-avatar");
avatar.src = "griffinlaszlo-avatar.jpg";
avatar.alt = "Griffin's Instagram profile photo";
avatar.draggable = false;
port.appendChild(avatar);
head.appendChild(port);
var handle = el("div", "tk-handle", S.handle);
handle.appendChild(el("span", "tk-cursor"));
head.appendChild(handle);
var total = el("div", "tk-total");
var big = el("div", "tk-big", compact(totalNow));
big.setAttribute("data-count", totalNow);
total.appendChild(big);
var tm = move(totalSeries);
total.appendChild(el("div", "tk-chg " + tm.dir, tm.text));
head.appendChild(total);
crt.appendChild(head);

// board: one quote per platform
var board = el("div", "tk-board");
var charts = [];
plats.forEach(function(p) {
    var card = el("a", "tk-card");
    card.href = p.url;
    card.target = "_blank";
    card.rel = "noopener";
    card.setAttribute("aria-label", p.name + ", " + compact(followerNow(p)) + " followers, " + compact(p.views) + " views");

    var m = move(p.followers);
    var top = el("div", "tk-card-top");
    top.appendChild(el("span", "tk-name", p.name.toUpperCase()));
    top.appendChild(el("span", "tk-chg " + m.dir, m.text));
    card.appendChild(top);

    var price = el("div", "tk-price", compact(followerNow(p)));
    price.setAttribute("data-count", followerNow(p));
    card.appendChild(price);

    var canvas = el("canvas", "tk-chart");
    canvas.setAttribute("aria-hidden", "true");
    card.appendChild(canvas);
    charts.push({ canvas: canvas, series: p.series });

    card.appendChild(el("div", "tk-views", compact(p.views) + " views"));
    board.appendChild(card);
});
crt.appendChild(board);

// ===== Charts ===============================================================
//
// Views per video in posting order on a log scale, as a stepped phosphor line
// with a glow and a fill fading to the floor; the newest video gets a dot.

function drawChart(c) {
    var canvas = c.canvas;
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var g = canvas.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);

    var css = getComputedStyle(body);
    var ink = css.getPropertyValue("--tk-ink").trim() || "#39ff88";
    var faint = css.getPropertyValue("--tk-ink-faint").trim() || "#0f4a2a";

    var vals = c.series.map(function(d) { return Math.log10(Math.max(1, d[1])); });
    var lo = Math.floor(Math.min.apply(null, vals)), hi = Math.ceil(Math.max.apply(null, vals));
    if (hi === lo) hi = lo + 1;
    var pad = 4;
    var x = function(i) { return pad + (w - pad * 2) * (vals.length === 1 ? 0.5 : i / (vals.length - 1)); };
    var y = function(v) { return h - pad - (h - pad * 2) * (v - lo) / (hi - lo); };

    // a gridline at every power of ten
    g.strokeStyle = faint;
    g.lineWidth = 1;
    for (var p = lo; p <= hi; p++) {
        var gy = Math.round(y(p)) + 0.5;
        g.beginPath(); g.moveTo(0, gy); g.lineTo(w, gy); g.stroke();
    }

    g.beginPath();
    vals.forEach(function(v, i) {
        if (i === 0) g.moveTo(x(i), y(v));
        else { g.lineTo(x(i), y(vals[i - 1])); g.lineTo(x(i), y(v)); }
    });
    g.lineTo(x(vals.length - 1), h);
    g.lineTo(x(0), h);
    g.closePath();
    var fill = g.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, "rgba(57, 255, 136, 0.28)");
    fill.addColorStop(1, "rgba(57, 255, 136, 0)");
    g.fillStyle = fill;
    g.fill();

    g.beginPath();
    vals.forEach(function(v, i) {
        if (i === 0) g.moveTo(x(i), y(v));
        else { g.lineTo(x(i), y(vals[i - 1])); g.lineTo(x(i), y(v)); }
    });
    g.strokeStyle = ink;
    g.lineWidth = 1.25;
    g.shadowColor = ink;
    g.shadowBlur = 6;
    g.stroke();

    var lx = x(vals.length - 1), ly = y(vals[vals.length - 1]);
    g.beginPath();
    g.arc(lx - 1, ly, 2.5, 0, Math.PI * 2);
    g.fillStyle = "#d9ffe8";
    g.fill();
    g.shadowBlur = 0;
}
function drawCharts() { charts.forEach(drawChart); }

if (window.ResizeObserver) {
    new ResizeObserver(function() {
        if (win.style.display !== "none") drawCharts();
    }).observe(board);
}

// ===== Opening ==============================================================
//
// The screen warms up and the big numbers count up to their readings, once
// per opening. Reduced motion skips straight to the numbers.

var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var countTimer = 0;

function countUp() {
    var nodes = [].slice.call(crt.querySelectorAll("[data-count]"));
    clearInterval(countTimer);
    if (reduced) return;
    var t0 = Date.now(), DUR = 900;
    countTimer = setInterval(function() {
        var k = Math.min(1, (Date.now() - t0) / DUR);
        var e = 1 - Math.pow(1 - k, 3);
        nodes.forEach(function(n) {
            var target = +n.getAttribute("data-count");
            n.firstChild.nodeValue = compact(target * e);
        });
        if (k >= 1) clearInterval(countTimer);
    }, 30);
}

function boot() {
    crt.classList.remove("is-booting");
    void crt.offsetWidth;
    if (!reduced) crt.classList.add("is-booting");
    countUp();
    requestAnimationFrame(drawCharts);
}

makeElementDraggable("ticker-icon-group", function() {
    var origin = document.getElementById("ticker-icon-group");
    if (!$(win).is(":hidden")) {
        hidePopup("ticker-window", origin);
        return;
    }
    showPopup("ticker-window", origin);
    boot();
});

})();
