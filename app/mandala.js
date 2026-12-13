// Hand-built SVG art: the taal mandala (16 beads = one tintal cycle), mood glyphs,
// the check-in "mood bloom", the completion lotus and small ornaments. No images, no innerHTML.
(function (root) {
  "use strict";
  var NS = "http://www.w3.org/2000/svg", doc = root.document, uid = 0;

  function s(tag, attrs) {
    var el = doc.createElementNS(NS, tag);
    for (var k in (attrs || {})) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) el.appendChild(arguments[i]);
    return el;
  }
  function f(n) { return Math.round(n * 100) / 100; }
  function polar(r, deg) { var a = (deg - 90) * Math.PI / 180; return [f(r * Math.cos(a)), f(r * Math.sin(a))]; }

  // A lotus petal pointing up, from radius r0 to r1, half-width w.
  function petal(r0, r1, w) {
    var L = r1 - r0;
    return "M0 " + -r0 + " C" + f(w) + " " + f(-r0 - L * 0.22) + " " + f(w * 0.92) + " " + f(-r1 + L * 0.34) + " 0 " + -r1 +
      " C" + f(-w * 0.92) + " " + f(-r1 + L * 0.34) + " " + f(-w) + " " + f(-r0 - L * 0.22) + " 0 " + -r0 + "Z";
  }
  function ring(n, d, cls, offset) {
    var g = s("g", { class: cls });
    for (var i = 0; i < n; i++) {
      var p = s("path", { d: d, pathLength: "1", transform: "rotate(" + f(i * 360 / n + (offset || 0)) + ")" });
      p.style.setProperty("--i", i);
      g.appendChild(p);
    }
    return g;
  }
  // A kolam-like loop woven around a circle.
  function loop(R, amp, k, phase) {
    var d = "", N = 360;
    for (var i = 0; i <= N; i++) {
      var t = i / N * 360, r = R + amp * Math.sin((t * k + phase) * Math.PI / 180), p = polar(r, t);
      d += (i ? "L" : "M") + p[0] + " " + p[1];
    }
    return d + "Z";
  }
  function layer(cls) { return s("svg", { class: "orb__layer " + cls, viewBox: "-200 -200 400 400", "aria-hidden": "true", focusable: "false" }); }
  function hash(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; }

  /**
   * The breathing mandala. Layers are separate <svg>s so rotation and scaling stay on the compositor.
   * opts: seed (string) varies the geometry; beads (default true) draws the 16-beat ring.
   */
  function orb(opts) {
    opts = opts || {};
    var h = hash(opts.seed || "taal"), id = "g" + (++uid);
    var nOuter = [16, 16, 24, 12][h % 4], nMid = [12, 8, 10, 16][(h >>> 3) % 4], nIn = [8, 8, 6, 9][(h >>> 6) % 4];
    var wrap = doc.createElement("div"); wrap.className = "orb " + (opts.className || ""); wrap.setAttribute("aria-hidden", "true");

    var halo = layer("orb__halo");
    halo.appendChild(s("defs", {},
      s("radialGradient", { id: id + "h" },
        s("stop", { offset: "0", class: "st-core", "stop-opacity": ".55" }),
        s("stop", { offset: ".45", class: "st-silk", "stop-opacity": ".22" }),
        s("stop", { offset: "1", class: "st-silk", "stop-opacity": "0" }))));
    halo.appendChild(s("circle", { r: 198, fill: "url(#" + id + "h)" }));
    wrap.appendChild(halo);

    var outer = layer("orb__outer");
    outer.appendChild(ring(nOuter, petal(104, 156, f(620 / nOuter * 0.72)), "p-outer"));
    outer.appendChild(ring(nOuter, petal(116, 140, f(280 / nOuter * 0.6)), "p-outer p-faint"));
    outer.appendChild(s("path", { class: "kolam", d: loop(150, 8, nOuter, 90), pathLength: "1" }));
    wrap.appendChild(outer);

    var mid = layer("orb__mid");
    mid.appendChild(s("defs", {},
      s("radialGradient", { id: id + "m", gradientUnits: "userSpaceOnUse", cx: 0, cy: 0, r: 125 },
        s("stop", { offset: ".3", class: "st-silk", "stop-opacity": ".45" }),
        s("stop", { offset: "1", class: "st-silk", "stop-opacity": ".04" }))));
    var m = ring(nMid, petal(52, 120, f(330 / nMid)), "p-mid", 180 / nMid);
    m.setAttribute("fill", "url(#" + id + "m)");
    mid.appendChild(m);
    mid.appendChild(s("path", { class: "kolam", d: loop(96, 15, nMid, 0), pathLength: "1" }));
    mid.appendChild(s("path", { class: "kolam p-faint", d: loop(96, -15, nMid, 0), pathLength: "1" }));
    wrap.appendChild(mid);

    var inner = layer("orb__inner");
    inner.appendChild(s("defs", {},
      s("radialGradient", { id: id + "i", gradientUnits: "userSpaceOnUse", cx: 0, cy: 0, r: 80 },
        s("stop", { offset: "0", class: "st-core", "stop-opacity": ".75" }),
        s("stop", { offset: "1", class: "st-silk", "stop-opacity": ".18" }))));
    var pin = ring(nIn, petal(14, 78, f(190 / nIn)), "p-inner");
    pin.setAttribute("fill", "url(#" + id + "i)");
    inner.appendChild(pin);
    var dots = s("g", { class: "p-dots" });
    for (var i = 0; i < nIn * 2; i++) { var q = polar(i % 2 ? 66 : 86, i * 180 / nIn); dots.appendChild(s("circle", { cx: q[0], cy: q[1], r: i % 2 ? 1.8 : 2.8 })); }
    inner.appendChild(dots);
    inner.appendChild(s("circle", { class: "p-core", r: 20 }));
    inner.appendChild(s("circle", { class: "p-core-ring", r: 28 }));
    wrap.appendChild(inner);

    if (opts.beads !== false) {
      var beads = layer("orb__beads"), bg = s("g", { class: "p-beads" });
      beads.appendChild(s("circle", { class: "thread", r: 176 }));
      for (var b = 0; b < 16; b++) {
        var c = polar(176, b * 22.5), sam = b === 0, khali = b === 8, head = b % 4 === 0;
        var dot = s("circle", { cx: c[0], cy: c[1], r: sam ? 7 : head ? 5 : 3.4, class: "bead" + (sam ? " sam" : "") + (khali ? " khali" : "") });
        dot.style.setProperty("--i", b); bg.appendChild(dot);
        if (sam) bg.appendChild(s("circle", { class: "samring", cx: c[0], cy: c[1], r: 13 }));
      }
      beads.appendChild(bg); wrap.appendChild(beads);
    }
    return wrap;
  }

  // The session dial: 16 ghungroo beads that light up, and a progress arc.
  function dial() {
    var svg = s("svg", { class: "dial", viewBox: "-200 -200 400 400", "aria-hidden": "true", focusable: "false" });
    svg.appendChild(s("circle", { class: "dial__track", r: 174 }));
    var arc = s("circle", { class: "dial__arc", r: 174, pathLength: "100", transform: "rotate(-90)" });
    arc.style.strokeDasharray = "0 100"; svg.appendChild(arc);
    var beads = [];
    for (var i = 0; i < 16; i++) {
      var c = polar(191, (i + 1) * 22.5);
      var g = s("g", { class: "dial__bead" + (i === 15 ? " last" : ""), transform: "translate(" + c[0] + " " + c[1] + ")" });
      g.appendChild(s("circle", { r: i % 4 === 3 ? 6 : 4.2 }));
      beads.push(g); svg.appendChild(g);
    }
    var head = s("g", { class: "dial__head" });
    head.appendChild(s("circle", { cx: 0, cy: -174, r: 13, class: "dial__glow" }));
    head.appendChild(s("circle", { cx: 0, cy: -174, r: 6.5 }));
    svg.appendChild(head);
    return {
      el: svg,
      set: function (frac) {
        frac = Math.max(0, Math.min(1, frac));
        arc.style.strokeDasharray = f(frac * 100) + " 100";
        arc.style.opacity = frac > 0.001 ? "1" : "0";
        head.style.transform = "rotate(" + f(frac * 360) + "deg)";
        for (var i = 0; i < beads.length; i++) beads[i].classList.toggle("lit", frac >= (i + 1) / 16 - 0.0005);
      }
    };
  }

  // ---------- mood glyphs: one hand-drawn emblem per mood ----------
  function glyph(tag) {
    var svg = s("svg", { class: "glyph", viewBox: "-24 -24 48 48", "aria-hidden": "true", focusable: "false" }), i, p, q;
    function path(d, cls) { svg.appendChild(s("path", { d: d, class: cls })); }
    function circ(x, y, r, cls) { svg.appendChild(s("circle", { cx: x, cy: y, r: r, class: cls })); }
    if (tag === "anger") { // a struck ghungroo bell and its ringing
      circ(0, 2, 7.5); path("M-5 3.5Q0 6.5 5 3.5"); circ(0, -8, 2.2); circ(0, 6.2, 1.2, "fill");
      for (i = 0; i < 10; i++) { p = polar(14, i * 36 + 18); q = polar(i % 2 ? 18 : 21, i * 36 + 18); path("M" + p[0] + " " + (p[1] + 1) + "L" + q[0] + " " + (q[1] + 1)); }
    } else if (tag === "grief") { // slow water and a falling drop
      path("M0 -19C5 -12 7 -9 7 -6A7 7 0 0 1 -7 -6C-7 -9 -5 -12 0 -19Z");
      path("M-19 6Q-12.5 1 -6 6T6 6T19 6"); path("M-15 12Q-10 8 -5 12T5 12T15 12"); path("M-8 18Q-4 15 0 18T8 18");
    } else if (tag === "anxious") { // a spiral winding inward
      var d = "";
      for (i = 0; i <= 150; i++) { var t = i / 150 * 3.4 * 360; p = polar(20 - 18.5 * i / 150, t); d += (i ? "L" : "M") + p[0] + " " + p[1]; }
      path(d);
    } else if (tag === "isolation") { // one dot held by a circle with a gap
      circ(0, 0, 3.6, "fill");
      for (i = 1; i < 10; i++) { p = polar(16, i * 36); circ(p[0], p[1], 2.7); }
      p = polar(16, 0); circ(p[0], p[1], 1, "fill");
    } else { // identity: nine petals, one for each rasa
      for (i = 0; i < 9; i++) svg.appendChild(s("path", { d: petal(5, 20, 5.4), transform: "rotate(" + i * 40 + ")" }));
      circ(0, 0, 2.4, "fill");
    }
    return svg;
  }

  // ---------- check-in bloom: restless and tight at 0, open and even at 10 ----------
  function moodBloom(score, animate) {
    var svg = s("svg", { class: "bloom", viewBox: "-100 -100 200 200", "aria-hidden": "true", focusable: "false" });
    var layers = [0, 1, 2, 3].map(function (i) { var p = s("path", { class: "bloom__l bloom__l" + i }); svg.appendChild(p); return p; });
    var core = s("circle", { class: "bloom__core", r: 9 }); svg.appendChild(core);
    var cur = score, target = score, t = 0, raf = 0, last = 0;
    function draw() {
      var calm = cur / 10, rest = 1 - calm;
      for (var l = 0; l < layers.length; l++) {
        var R = 88 - l * 19, d = "", N = 120;
        for (var i = 0; i <= N; i++) {
          var a = i / N * Math.PI * 2;
          var petals = Math.pow(Math.abs(Math.cos(a * 4 + l * 0.39)), 0.7) * (5 + calm * 11) * (1 - l * 0.14);
          var jag = rest * rest * 11 * Math.sin(a * (13 + l * 3) + t * (2.4 + l * 0.5)) * Math.sin(a * 3 - t * 1.3 + l);
          var sway = Math.sin(a * 2 + t * (0.5 + l * 0.2) + l) * (1.2 + rest * 3);
          var r = R - 12 + petals + jag + sway;
          d += (i ? "L" : "M") + f(r * Math.cos(a - Math.PI / 2)) + " " + f(r * Math.sin(a - Math.PI / 2));
        }
        layers[l].setAttribute("d", d + "Z");
      }
      core.setAttribute("r", f(6 + calm * 7));
    }
    function tick(ts) {
      raf = root.requestAnimationFrame(tick);
      if (ts - last < 40) return;
      var dt = Math.min(0.1, (ts - last) / 1000 || 0.04); last = ts;
      cur += (target - cur) * Math.min(1, dt * 5);
      t += dt * (0.35 + (1 - cur / 10) * 1.1);
      draw();
    }
    function start() { if (!raf && animate() && !doc.hidden) raf = root.requestAnimationFrame(tick); }
    function stop() { if (raf) root.cancelAnimationFrame(raf); raf = 0; }
    function vis() { stop(); if (animate()) start(); else { cur = target; draw(); } }
    doc.addEventListener("visibilitychange", vis);
    doc.addEventListener("taal:motion", vis);
    draw(); start();
    return {
      el: svg,
      set: function (v) { target = v; if (!raf) { cur = v; draw(); } },
      destroy: function () { stop(); doc.removeEventListener("visibilitychange", vis); doc.removeEventListener("taal:motion", vis); }
    };
  }

  // ---------- completion: a lotus opening on still water ----------
  function lotus() {
    var wrap = doc.createElement("div"); wrap.className = "lotus"; wrap.setAttribute("aria-hidden", "true");
    var svg = s("svg", { viewBox: "-160 -150 320 210", focusable: "false" });
    var id = "l" + (++uid);
    svg.appendChild(s("defs", {},
      s("linearGradient", { id: id, x1: 0, y1: 1, x2: 0, y2: 0 },
        s("stop", { offset: "0", class: "st-silk", "stop-opacity": ".9" }),
        s("stop", { offset: "1", class: "st-core", "stop-opacity": ".9" })),
      s("radialGradient", { id: id + "r" },
        s("stop", { offset: "0", class: "st-core", "stop-opacity": ".5" }),
        s("stop", { offset: "1", class: "st-core", "stop-opacity": "0" }))));
    svg.appendChild(s("circle", { class: "lotus__glow", cy: -40, r: 105, fill: "url(#" + id + "r)" }));
    for (var w = 0; w < 4; w++) { var e = s("ellipse", { class: "ripple", cx: 0, cy: 30, rx: 64 + w * 30, ry: 7 + w * 5.5 }); e.style.setProperty("--i", w); svg.appendChild(e); }
    var g = s("g", { transform: "translate(0 24)" });
    [[-76, 92, 25], [76, 92, 25], [-52, 112, 28], [52, 112, 28], [-27, 126, 29], [27, 126, 29], [0, 134, 30], [-64, 66, 24], [64, 66, 24], [-30, 84, 24], [30, 84, 24], [0, 90, 22]].forEach(function (p, i) {
      var path = s("path", { class: "lotus__petal", d: petal(0, p[1], p[2]), fill: "url(#" + id + ")" });
      path.style.setProperty("--a", p[0] + "deg"); path.style.setProperty("--i", i); g.appendChild(path);
    });
    svg.appendChild(g);
    wrap.appendChild(svg);
    return wrap;
  }

  // A rangoli divider: dots and a woven line.
  function divider() {
    var svg = s("svg", { class: "divider", viewBox: "0 0 200 16", "aria-hidden": "true", focusable: "false" });
    svg.appendChild(s("path", { d: "M18 8C30 8 34 2 44 2S58 14 70 14 84 8 92 8M182 8C170 8 166 2 156 2S142 14 130 14 116 8 108 8", pathLength: "1" }));
    svg.appendChild(s("path", { d: "M100 1L107 8L100 15L93 8Z", pathLength: "1" }));
    [[6, 8], [57, 4.5], [57, 11.5], [143, 4.5], [143, 11.5], [194, 8], [100, 8]].forEach(function (p) { svg.appendChild(s("circle", { cx: p[0], cy: p[1], r: 1.6 })); });
    return svg;
  }

  // Empty progress: a kolam waiting to be drawn around its dots.
  function emptyKolam() {
    var svg = s("svg", { class: "kolamart", viewBox: "-110 -110 220 220", "aria-hidden": "true", focusable: "false" });
    for (var x = -2; x <= 2; x++) for (var y = -2; y <= 2; y++) if (Math.abs(x) + Math.abs(y) <= 2) svg.appendChild(s("circle", { cx: x * 36, cy: y * 36, r: 3 }));
    // two interlaced four-lobed loops
    [0, 45].forEach(function (rot) {
      var d = "";
      for (var i = 0; i <= 240; i++) { var t = i * 1.5, r = 58 + 34 * Math.cos((t) * 4 * Math.PI / 180), p = polar(r, t + rot); d += (i ? "L" : "M") + p[0] + " " + p[1]; }
      svg.appendChild(s("path", { d: d + "Z", pathLength: "1" }));
    });
    return svg;
  }

  // One bead per session, laid out like seeds in a flower head.
  function mala(history, colors) {
    var items = history.slice(-120), n = items.length;
    var R = 15 * Math.sqrt(Math.max(n, 40)) + 14;
    var svg = s("svg", { class: "mala", viewBox: f(-R) + " " + f(-R) + " " + f(R * 2) + " " + f(R * 2), "aria-hidden": "true", focusable: "false" });
    for (var i = 0; i < Math.max(n, 40); i++) {
      var p = polar(15 * Math.sqrt(i + 0.7), i * 137.508), done = i < n;
      var c = s("circle", { cx: p[0], cy: p[1], r: done ? 8.5 : 2, class: done ? "seed" : "seed seed--empty" });
      if (done) c.style.fill = colors[items[i].mood_tag] || colors.dusk;
      c.style.setProperty("--i", i); svg.appendChild(c);
    }
    return svg;
  }

  root.TaalMandala = { s: s, orb: orb, dial: dial, glyph: glyph, moodBloom: moodBloom, lotus: lotus, divider: divider, emptyKolam: emptyKolam, mala: mala };
})(window);
