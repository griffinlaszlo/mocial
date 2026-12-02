// ticker - the @griffinlaszlo exchange: the channel's numbers on TikTok,
// YouTube and Instagram drawn as a green phosphor stock board.
//
//   tape     every platform's following and its move since the last reading,
//            the total reach and the biggest videos, rolling right to left
//   header   the baby photo from the Instagram profile, the handle, total
//            following across all three and its move
//   board    one quote per platform: following (the "price"), its move, a
//            chart of every video's views in the order they went up (log
//            scale, so a 30M breakout and a 50K post both read), counts, and
//            the newest video against the platform's median
//   movers   the ten biggest videos anywhere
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
function stamp(iso) {
    var m = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
    var p = iso.split("-");
    return m[+p[1] - 1] + " " + (+p[2]) + " " + p[0];
}

// A move between the last two readings of a count: direction, size, words
function move(series) {
    var a = series[series.length - 2], b = series[series.length - 1];
    if (!a) return { dir: "flat", text: "■ FIRST READING" };
    var d = b[1] - a[1];
    var pct = a[1] ? d / a[1] * 100 : 0;
    var dir = d > 0 ? "up" : d < 0 ? "down" : "flat";
    var arrow = dir === "up" ? "▲" : dir === "down" ? "▼" : "■";
    return {
        dir: dir,
        text: arrow + " " + (d === 0 ? "0" : compact(Math.abs(d))) + " (" + (d >= 0 ? "+" : "−") +
              Math.abs(pct).toFixed(1) + "%) SINCE " + stamp(a[0]).slice(0, 6)
    };
}

var plats = S.platforms;
var followerNow = function(p) { return p.followers[p.followers.length - 1][1]; };
var totalSeries = plats[0].followers.map(function(pt, i) {
    return [pt[0], plats.reduce(function(s, p) { return s + (p.followers[i] ? p.followers[i][1] : 0); }, 0)];
});
var totalNow = totalSeries[totalSeries.length - 1][1];
var totalViews = plats.reduce(function(s, p) { return s + p.views; }, 0);

// ===== Build the screen =====================================================

var crt = el("div", "tk-crt");
body.appendChild(crt);

// the tape, written twice so it can loop without a seam
var tape = el("div", "tk-tape");
tape.setAttribute("aria-hidden", "true");
var track = el("div", "tk-tape-track");
function tapeItems() {
    var items = [];
    items.push(["GRFN", "REACH " + compact(totalNow) + " " + move(totalSeries).text.split(" SINCE")[0]]);
    plats.forEach(function(p) {
        items.push([p.symbol, compact(followerNow(p)) + " " + move(p.followers).text.split(" SINCE")[0]]);
    });
    items.push(["VIEWS", compact(totalViews) + " ALL-TIME"]);
    S.top.slice(0, 5).forEach(function(v) {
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

// header
var head = el("div", "tk-head");
var port = el("div", "tk-porthole");
var avatar = el("img", "tk-avatar");
avatar.src = "griffinlaszlo-avatar.jpg";
avatar.alt = "Griffin's Instagram profile photo";
avatar.draggable = false;
port.appendChild(avatar);
head.appendChild(port);
var id = el("div", "tk-id");
id.appendChild(el("div", "tk-handle", S.handle));
id.appendChild(el("div", "tk-sub", "The Ski Man · TT / YT / IG"));
head.appendChild(id);
var total = el("div", "tk-total");
total.appendChild(el("div", "tk-label", "Total following"));
var big = el("div", "tk-big", compact(totalNow));
big.setAttribute("data-count", totalNow);
total.appendChild(big);
var tm = move(totalSeries);
total.appendChild(el("div", "tk-chg " + tm.dir, tm.text));
head.appendChild(total);
crt.appendChild(head);

// board
var board = el("div", "tk-board");
var charts = [];
plats.forEach(function(p) {
    var card = el("a", "tk-card");
    card.href = p.url;
    card.target = "_blank";
    card.rel = "noopener";
    card.setAttribute("aria-label", p.name + ", " + compact(followerNow(p)) + " followers. Opens the channel.");

    var top = el("div", "tk-card-top");
    top.appendChild(el("span", "tk-sym", p.symbol));
    top.appendChild(el("span", "tk-name", p.name.toUpperCase()));
    card.appendChild(top);

    var price = el("div", "tk-price", compact(followerNow(p)));
    price.setAttribute("data-count", followerNow(p));
    card.appendChild(price);
    var label = el("small", null, "FOLLOWERS");
    price.appendChild(label);
    var m = move(p.followers);
    card.appendChild(el("div", "tk-chg " + m.dir, m.text));

    var canvas = el("canvas", "tk-chart");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Views on each of " + p.counted + " " + p.name + " videos, oldest to newest");
    card.appendChild(canvas);
    charts.push({ canvas: canvas, series: p.series });

    var dl = el("dl", "tk-stats");
    [["POSTS", p.posts.toLocaleString("en")],
     ["VIEWS", compact(p.views)],
     ["MEDIAN", compact(p.median)],
     ["1M+ HITS", String(p.hits)],
     ["BEST", compact(p.best.v)]].forEach(function(row) {
        dl.appendChild(el("dt", null, row[0]));
        dl.appendChild(el("dd", null, row[1]));
    });
    card.appendChild(dl);

    var vs = p.last.v / p.median - 1;
    var last = el("div", "tk-last");
    last.appendChild(document.createTextNode("LAST "));
    last.appendChild(el("q", null, p.last.t));
    last.appendChild(document.createTextNode(" " + compact(p.last.v) + " "));
    last.appendChild(el("span", "tk-chg " + (vs >= 0 ? "up" : "down"),
        (vs >= 0 ? "▲ " : "▼ ") + Math.abs(vs * 100).toFixed(0) + "% VS MEDIAN"));
    card.appendChild(last);

    board.appendChild(card);
});
crt.appendChild(board);

// movers
var movers = el("div", "tk-movers");
movers.appendChild(el("h3", null, "Top movers · all platforms"));
var ol = el("ol");
S.top.slice(0, 6).forEach(function(v, i) {
    var li = el("li");
    var a = el("a");
    a.href = v.u;
    a.target = "_blank";
    a.rel = "noopener";
    a.appendChild(el("span", null, String(i + 1).padStart(2, "0")));
    a.appendChild(el("span", "tk-plat", PLATFORM_LABEL[v.p]));
    a.appendChild(el("span", "tk-cap", v.t));
    a.appendChild(el("span", null, compact(v.v)));
    li.appendChild(a);
    ol.appendChild(li);
});
movers.appendChild(ol);
crt.appendChild(movers);

var foot = el("div", "tk-foot");
foot.appendChild(document.createTextNode("Followers " + stamp(S.updated) + " · videos TT/YT " + stamp(S.videosRead.tiktok) +
    ", IG " + stamp(S.videosRead.instagram) + " · tap a quote to open the channel "));
foot.appendChild(el("span", "tk-cursor"));
crt.appendChild(foot);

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
