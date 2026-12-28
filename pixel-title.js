// Header transition: the title breaks into square pixels, drifts, goes black
// and reforms as a new title while the teal fades to white.
// window.pixelTitleTransition(fromText, toText, onDone)
(function () {
    var CELL = 3, DURATION = 2200;

    function sample(text, rect, cs) {
        var c = document.createElement("canvas");
        c.width = Math.ceil(window.innerWidth); c.height = Math.ceil(rect.bottom + 20);
        var x = c.getContext("2d");
        x.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
        x.textBaseline = "alphabetic";
        x.fillStyle = "#000";
        var fm = x.measureText(text);
        var base = rect.top + (rect.height + (fm.actualBoundingBoxAscent - fm.actualBoundingBoxDescent)) / 2;
        x.fillText(text, rect.left, base);
        var d = x.getImageData(0, 0, c.width, c.height).data, pts = [];
        for (var py = Math.floor(rect.top - 10); py < c.height; py += CELL)
            for (var px = Math.floor(rect.left - 2); px < rect.right + 2; px += CELL) {
                var cx = Math.min(c.width - 1, px + 1), cy = Math.min(c.height - 1, py + 1);
                if (py >= 0 && d[(cy * c.width + cx) * 4 + 3] > 110) pts.push({ x: px, y: py });
            }
        return pts;
    }

    function textRect(el, text) {
        var old = el.textContent;
        el.textContent = text;
        var r = document.createRange(); r.selectNodeContents(el);
        var b = r.getBoundingClientRect();
        el.textContent = old;
        return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, height: b.height };
    }

    function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

    window.pixelTitleTransition = function (fromText, toText, onDone) {
        var title = document.getElementById("title");
        var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!title || reduce) { onDone && onDone(); return; }
        var cs = getComputedStyle(title);
        var fromRect = textRect(title, fromText), toRect = textRect(title, toText);
        var A = sample(fromText, fromRect, cs), B = sample(toText, toRect, cs);
        if (!A.length || !B.length) { onDone && onDone(); return; }
        A.sort(function (p, q) { return p.x - q.x || p.y - q.y; });
        B.sort(function (p, q) { return p.x - q.x || p.y - q.y; });
        var n = Math.max(A.length, B.length), P = [], W = window.innerWidth, H = window.innerHeight;
        for (var i = 0; i < n; i++) {
            var a = A[Math.floor(i * A.length / n)], b = B[Math.floor(i * B.length / n)];
            var ang = Math.random() * Math.PI * 2, dist = 30 + Math.random() * 140;
            P.push({
                ax: a.x, ay: a.y, bx: b.x, by: b.y,
                mx: (a.x + b.x) / 2 + Math.cos(ang) * dist * 1.6,
                my: (a.y + b.y) / 2 + Math.sin(ang) * dist * .7,
                d: Math.random() * .18
            });
        }
        // teal fades to white under the particles; the real title is hidden meanwhile.
        var veil = document.createElement("div");
        veil.style.cssText = "position:fixed;inset:0;background:#fff;opacity:0;z-index:99998;pointer-events:none;transition:opacity .9s ease " + (DURATION * .45) + "ms";
        var cv = document.createElement("canvas");
        cv.width = W; cv.height = H;
        cv.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99999;pointer-events:none;image-rendering:pixelated";
        document.body.appendChild(veil); document.body.appendChild(cv);
        var prevVis = title.style.visibility; title.style.visibility = "hidden";
        // header is teal, so repaint it under the veil as the page whitens
        var ctx = cv.getContext("2d"); ctx.imageSmoothingEnabled = false;
        requestAnimationFrame(function () { veil.style.opacity = "1"; });
        var t0 = performance.now(), done = false;
        function frame(now) {
            var t = Math.min(1, (performance.now() - t0) / DURATION);
            ctx.clearRect(0, 0, W, H);
            for (var i = 0; i < P.length; i++) {
                var p = P[i], x, y, g;
                if (t < .12) { x = p.ax; y = p.ay; }
                else if (t < .55) {
                    var s = ease(Math.min(1, Math.max(0, (t - .12 - p.d * .5) / .43)));
                    x = p.ax + (p.mx - p.ax) * s; y = p.ay + (p.my - p.ay) * s;
                } else {
                    var s2 = ease(Math.min(1, Math.max(0, (t - .55 - p.d * .6) / .35)));
                    x = p.mx + (p.bx - p.mx) * s2; y = p.my + (p.by - p.my) * s2;
                }
                g = t < .12 ? 255 : Math.round(255 * Math.max(0, 1 - (t - .12) / .25));
                ctx.fillStyle = "rgb(" + g + "," + g + "," + g + ")";
                ctx.fillRect(Math.round(x), Math.round(y), CELL, CELL);
            }
            if (t < 1) requestAnimationFrame(frame);
            else if (!done) {
                done = true;
                setTimeout(function () { onDone && onDone(); }, 120);
            }
        }
        requestAnimationFrame(frame);
    };
})();
