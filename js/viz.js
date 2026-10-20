/*
 * viz.js — abstract, theme-aware SVG motifs for each project.
 * XW.viz(slug) returns an <svg> string drawn on a 320x200 canvas.
 * Colors come from CSS classes (f-* fills, s-* strokes) bound to theme
 * variables, so both themes work without redrawing. Hover/focus states use
 * the .an / play-* / on-play classes defined in site.css; idle frames are
 * complete pictures, hover only adds a light flourish.
 */
(function () {
  "use strict";
  var XW = window.XW;
  if (!XW) return;

  /* ---- tiny SVG builders ------------------------------------------------ */
  function el(tag, a, inner) {
    var s = "<" + tag;
    for (var k in a) if (a[k] != null && a[k] !== "") s += " " + k + '="' + a[k] + '"';
    return inner == null ? s + "/>" : s + ">" + inner + "</" + tag + ">";
  }
  function ext(base, extra) { for (var k in extra) base[k] = extra[k]; return base; }
  function R(x, y, w, h, c, e) { return el("rect", ext({ x: r1(x), y: r1(y), width: r1(w), height: r1(h), class: c }, e || {})); }
  function L(x1, y1, x2, y2, c, e) { return el("line", ext({ x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), class: c }, e || {})); }
  function C(cx, cy, r, c, e) { return el("circle", ext({ cx: r1(cx), cy: r1(cy), r: r1(r), class: c }, e || {})); }
  function P(d, c, e) { return el("path", ext({ d: d, class: c, fill: "none" }, e || {})); }
  function T(x, y, s, c, e) { return el("text", ext({ x: r1(x), y: r1(y), class: c, "font-size": 7.5 }, e || {}), XW.esc(s)); }
  function r1(n) { return Math.round(n * 10) / 10; }

  // Deterministic PRNG so every render of a motif is identical.
  function rng(seed) {
    var a = 0;
    for (var i = 0; i < seed.length; i++) a = (a * 31 + seed.charCodeAt(i)) | 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function gauss(x, y, cx, cy, s) { var dx = x - cx, dy = y - cy; return Math.exp(-(dx * dx + dy * dy) / (2 * s * s)); }
  // Quadratic "bowed" edge between two points.
  function bow(a, b, k) {
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    return "M" + r1(a[0]) + " " + r1(a[1]) + "Q" + r1(mx - (dy / len) * k) + " " + r1(my + (dx / len) * k) + " " + r1(b[0]) + " " + r1(b[1]);
  }
  function dist(a, b) { return Math.sqrt(Math.pow(b[0] - a[0], 2) + Math.pow(b[1] - a[1], 2)); }
  var HL = " hl"; // non-scaling hairline
  var CHECK = function (x, y, c) { return P("M" + x + " " + y + "l3.4 3.4l6.6 -7.6", "s-acc " + (c || ""), { "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" }); };

  /* ---- 1. Job Application Helper: fields fill, read back, Submit stays locked */
  function jobHelper() {
    var o = "";
    o += T(28, 26, "Greenhouse", "f-ink") + T(96, 26, "Lever", "f-ink2") + T(132, 26, "Workday", "f-ink2");
    o += L(20, 33, 300, 33, "s-faint" + HL) + L(28, 33, 73, 33, "s-acc", { "stroke-width": 2 });
    o += R(20, 42, 280, 144, "f-bg s-faint" + HL, { rx: 3 });
    var lw = [34, 52, 28, 44], fw = [138, 92, 160, 118];
    [54, 80, 106, 132].forEach(function (y, i) {
      var done = i < 2, d = " d" + (i * 2 - 2);
      o += R(34, y, lw[i], 3, "f-line", { rx: 1.5 });
      o += R(34, y + 7, 176, 14, "f-none s-line" + HL, { rx: 2 });
      o += R(38, y + 11, fw[i], 6, "f-ink2 an play-x grow-x" + (done ? "" : d), { rx: 1, "fill-opacity": 0.6, style: "--sx:" + (done ? 1 : 0) });
      // read-back loop
      o += P("M220.5 " + (y + 12) + "A4.2 4.2 0 1 1 220.5 " + (y + 16.5), "s-line" + HL, { "stroke-width": 1 });
      o += CHECK(234, y + 13, done ? "" : "an on-play" + (" d" + (i * 2 - 1)));
      o += T(254, y + 18, done ? "filled" : "·", "f-ink2 an " + (done ? "" : "off-play"), { "font-size": 6.5 });
      if (!done) o += T(254, y + 18, "filled", "f-ink2 an on-play" + d, { "font-size": 6.5 });
    });
    // locked Submit
    o += R(194, 160, 92, 17, "f-none s-line" + HL, { rx: 2, "stroke-dasharray": "3 2" });
    o += R(203, 166.5, 8, 6.5, "f-acc", { rx: 1 }) + P("M204.8 166.5v-2.2a2.2 2.2 0 0 1 4.4 0v2.2", "s-acc", { "stroke-width": 1.3 });
    o += T(218, 171.6, "Submit", "f-ink2");
    o += T(34, 171.6, "never submits", "f-ink2", { "font-size": 6.5 });
    return o;
  }

  /* ---- 2. Chicago Vehicle Atlas: heat tiles on a grid, lakefront, pins, ingestion bar */
  function chicagoAtlas() {
    var o = "", x0 = 18, y0 = 14, cs = 12, st = 14, cols = 18, rows = 11, rnd = rng("atlas");
    function shoreCol(r) { return 13.6 + 1.4 * Math.sin(r * 0.55 + 0.4) - r * 0.16; }
    var hot = [[4, 3, 2.6, 1], [9, 7, 2.2, 0.9], [11.4, 2.4, 1.6, 0.75], [5.5, 8.6, 1.8, 0.55]];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (c > shoreCol(r)) continue;
        var v = rnd() * 0.12;
        hot.forEach(function (h) { v += h[3] * gauss(c, r, h[0], h[1], h[2]); });
        v = clamp(v, 0, 1);
        var fo = 0.07 + 0.83 * Math.pow(v, 1.4);
        o += R(x0 + c * st, y0 + r * st, cs, cs, "f-acc an play-fade", { "fill-opacity": r1(fo * 100) / 100, style: "--fo:" + r1(Math.min(1, fo * 1.35 + 0.04) * 100) / 100 });
      }
    }
    // diagonal avenues cut through the grid
    var hub = [x0 + 12.4 * st, y0 + 4.6 * st];
    o += L(hub[0], hub[1], x0 + 5 * st, y0 - 4, "s-panel", { "stroke-width": 1.4 }) + L(hub[0], hub[1], x0 + 6.5 * st, y0 + rows * st + 2, "s-panel", { "stroke-width": 1.4 });
    // lakefront + water hatching
    var pts = [], hatch = "";
    for (var y = y0 - 2; y <= y0 + rows * st + 2; y += 4) {
      var sx = x0 + (shoreCol((y - y0) / st) + 1) * st - 1;
      pts.push(r1(sx) + "," + y);
      if ((y - y0) % 8 === 0) hatch += L(sx + 5, y, 308, y, "s-faint" + HL);
    }
    o += hatch + el("polyline", { points: pts.join(" "), class: "s-ink2" + HL, fill: "none", "stroke-width": 1.2 });
    // pins at hot spots
    hot.slice(0, 3).forEach(function (h, i) {
      var px = x0 + h[0] * st + 6, py = y0 + h[1] * st + 4;
      o += el("g", { class: "an play-move d" + i, style: "--from:translateY(0);--to:translateY(-3px)" },
        P("M" + px + " " + py + "c-3.6 0-6.4-2.8-6.4-6.3c0-3.6 2.9-6.3 6.4-6.3s6.4 2.7 6.4 6.3c0 3.5-2.8 6.3-6.4 6.3z", "f-ink s-bg", { fill: null, "stroke-width": 1.2 }) +
        C(px, py - 6.3, 2.1, "f-bg"));
    });
    // resumable ingestion: checkpoints + progress
    o += R(18, 186, 284, 3, "f-faint") + R(18, 186, 284, 3, "f-ink an play-x grow-x", { style: "--sx:.64" });
    for (var k = 1; k < 8; k++) o += L(18 + k * 35.5, 182, 18 + k * 35.5, 193, "s-line" + HL);
    return o;
  }

  /* ---- 3. Learning OS: weekly planner with an AI proposal awaiting review */
  function learningOS() {
    var o = "", x0 = 22, cw = 39.4, y0 = 36, rh = 25;
    "MTWTFSS".split("").forEach(function (d, i) { o += T(x0 + i * cw + cw / 2, 27, d, "f-ink2", { "text-anchor": "middle" }); });
    for (var i = 0; i <= 7; i++) o += L(x0 + i * cw, y0, x0 + i * cw, y0 + 6 * rh, "s-faint" + HL);
    for (var j = 0; j <= 6; j++) o += L(x0, y0 + j * rh, x0 + 7 * cw, y0 + j * rh, "s-faint" + HL);
    [[0, 0.15, 1.6], [0, 2.4, 1.2], [1, 0.9, 1], [1, 3.2, 1.5], [2, 0.2, 0.9], [2, 1.6, 2, 1], [3, 0.5, 1.3],
      [4, 0.1, 1.9], [5, 2.2, 1], [5, 4.3, 1.2], [6, 0.6, 1.1], [0, 4.4, 1.1], [6, 3.4, 1.3]].forEach(function (b) {
      var x = x0 + b[0] * cw + 3, y = y0 + b[1] * rh + 2, h = b[2] * rh - 4;
      o += R(x, y, cw - 6, h, "f-faint", { rx: 1.5 }) + R(x, y, 2, h, b[3] ? "f-acc" : "f-ink2");
    });
    // target slot (Thu–Fri) and the proposal card
    var sx = x0 + 3 * cw + 3, sy = y0 + 3.2 * rh + 2, sw = 2 * cw - 6, sh = 1.6 * rh - 4;
    o += R(sx, sy, sw, sh, "f-none s-acc" + HL, { rx: 2, "stroke-dasharray": "3 2", "stroke-opacity": 0.7 });
    o += el("g", { class: "an play-move", style: "--from:translate(14px,24px) rotate(-4deg);--to:translate(0,0)" },
      R(sx, sy, sw, sh, "f-bg s-acc", { rx: 2, "stroke-width": 1.2 }) +
      T(sx + 5, sy + 10, "proposal", "f-acc", { "font-size": 6.5 }) +
      R(sx + 5, sy + 16, 38, 3, "f-line", { rx: 1.5 }) + R(sx + 5, sy + 23, 26, 3, "f-line", { rx: 1.5 }) +
      C(sx + sw - 21, sy + sh - 9, 5.5, "f-acc") + P("M" + r1(sx + sw - 23.6) + " " + r1(sy + sh - 9) + "l1.9 1.9l3.4 -3.8", "s-bg", { "stroke-width": 1.3, "stroke-linecap": "round" }) +
      C(sx + sw - 8, sy + sh - 9, 5.5, "f-bg s-line" + HL) + P("M" + r1(sx + sw - 10) + " " + r1(sy + sh - 11) + "l4 4m0 -4l-4 4", "s-ink2", { "stroke-width": 1.1 }) +
      C(sx + sw - 21, sy + sh - 9, 8.5, "f-none s-acc an on-play d4" + HL));
    return o;
  }

  /* ---- 4. pointer: leg graph, explored branches, cheapest path, draining balance */
  function pointer() {
    var o = "";
    var N = { A: [30, 92], B: [92, 44], C: [96, 142], D: [160, 94], E: [222, 40], F: [228, 146], G: [290, 92] };
    var edges = ["AB", "AC", "BD", "CD", "BE", "DE", "DF", "CF", "EG", "FG", "DG"];
    var dead = { BE: 1, CF: 1, DE: 1 };
    edges.forEach(function (e, i) {
      var d = bow(N[e[0]], N[e[1]], i % 2 ? 7 : -7);
      o += P(d, dead[e] ? "s-line" + HL : "s-ink2" + HL, dead[e] ? { "stroke-dasharray": "2 3" } : { "stroke-opacity": 0.75 });
    });
    // cheapest path A-C-D-G: drawn to D at rest, completes on hover
    var path = ["AC", "CD", "DG"], len = 0, dd = "";
    path.forEach(function (e, i) {
      var seg = bow(N[e[0]], N[e[1]], edges.indexOf(e) % 2 ? 7 : -7);
      dd += i ? seg.replace(/^M[^Q]+/, "") : seg;
      len += dist(N[e[0]], N[e[1]]) * 1.02;
    });
    var idle = r1(len - dist(N.A, N.C) * 1.02 - dist(N.C, N.D) * 1.02);
    o += P(dd, "s-acc an play-draw idle-shown", { "stroke-width": 2.4, "stroke-linecap": "round", style: "--len:" + r1(len) + ";--idle:" + idle });
    Object.keys(N).forEach(function (k) {
      var p = N[k], end = k === "A" || k === "G", on = k === "C" || k === "D";
      o += C(p[0], p[1], end ? 5.5 : 4.5, end ? "f-ink" : on ? "f-acc" : "f-bg s-ink2", { "stroke-width": 1.2 });
      if (k === "G") o += C(p[0], p[1], 5.5, "f-acc an on-play d5");
    });
    o += T(30, 110, "origin", "f-ink2", { "font-size": 6.5, "text-anchor": "middle" }) + T(290, 110, "dest.", "f-ink2", { "font-size": 6.5, "text-anchor": "middle" });
    // shared balance meter
    o += T(18, 186, "PTS", "f-ink2", { "font-size": 6.5 });
    o += R(42, 180, 258, 7, "f-faint") + R(42, 180, 258, 7, "f-ink2 an play-x grow-x", { style: "--sx:.78;--sx2:.34" });
    for (var s = 1; s < 12; s++) o += R(42 + s * 21.5 - 0.75, 179, 1.5, 9, "f-panel");
    return o;
  }

  /* ---- 5. LIHTC prototype: distance bands around a transit hub, site, criteria */
  function lihtcPrototype() {
    var o = "", hub = [116, 104], site = [158, 64];
    for (var x = 11; x < 320; x += 22) o += L(x, 0, x, 200, "s-faint" + HL);
    for (var y = 5; y < 200; y += 22) o += L(0, y, 320, y, "s-faint" + HL);
    o += C(hub[0], hub[1], 72, "f-acc", { "fill-opacity": 0.06 }) + C(hub[0], hub[1], 36, "f-acc", { "fill-opacity": 0.1 });
    o += C(hub[0], hub[1], 72, "f-none s-acc" + HL, { "stroke-dasharray": "3 3" }) + C(hub[0], hub[1], 36, "f-none s-acc" + HL);
    o += C(hub[0], hub[1], 72, "f-none s-acc an on-play play-move tc" + HL, { style: "--from:scale(.6);--to:scale(1)" });
    o += P("M-4 152L" + hub[0] + " " + hub[1] + "L324 36", "s-ink2", { "stroke-width": 1.6 });
    [[40, 134], [78, 120], [176, 83], [232, 63], [286, 46]].forEach(function (s) { o += C(s[0], s[1], 2.4, "f-bg s-ink2", { "stroke-width": 1.1 }); });
    o += R(hub[0] - 5, hub[1] - 5, 10, 10, "f-ink", { transform: "rotate(45 " + hub[0] + " " + hub[1] + ")" });
    o += T(hub[0], hub[1] - 39, "5", "f-acc", { "text-anchor": "middle" }) + T(hub[0], hub[1] - 75, "4", "f-acc", { "text-anchor": "middle" });
    o += T(hub[0] + 76, hub[1] + 3, "1 mi", "f-ink2", { "font-size": 6.5 });
    var dl = r1(dist(site, hub));
    o += L(site[0], site[1], hub[0], hub[1], "s-acc an play-draw idle-shown", { "stroke-width": 1.2, style: "--len:" + dl + ";--idle:0", "stroke-dasharray": "2 2" });
    o += R(site[0] - 4, site[1] - 4, 8, 8, "f-acc s-bg", { "stroke-width": 1.5 });
    // four scoring criteria
    o += R(208, 116, 96, 72, "f-bg s-faint" + HL, { rx: 2 }) + T(215, 128, "QAP SCORE", "f-ink2", { "font-size": 6.5 });
    [[46, 0], [32, 0], [58, 1], [24, 0]].forEach(function (b, i) {
      var y = 136 + i * 12;
      o += R(215, y, 14, 3, "f-line") + R(234, y - 1, b[0], 5, (b[1] ? "f-acc" : "f-ink2") + " an play-x grow-x d" + i, { style: "--sx:.82" });
    });
    return o;
  }

  /* ---- 6. LIHTC pipeline: yearly workbooks -> tables -> heatmap */
  function lihtcPipeline() {
    var o = "", rnd = rng("pipeline");
    for (var i = 0; i < 5; i++) {
      var x = 20 + i * 7, y = 34 + i * 9;
      var g = R(x, y, 86, 62, "f-bg s-line" + HL, { rx: 1.5 }) + R(x, y, 86, 8, "f-faint");
      for (var r = 1; r < 5; r++) g += L(x, y + 8 + r * 11, x + 86, y + 8 + r * 11, "s-faint" + HL);
      for (var c = 1; c < 4; c++) g += L(x + c * 21.5, y + 8, x + c * 21.5, y + 62, "s-faint" + HL);
      if (i === 4) g += R(x + 43, y + 8, 21.5, 54, "f-acc", { "fill-opacity": 0.14 });
      o += el("g", { class: "an play-move", style: "--from:translate(0,0);--to:translate(" + (i - 4) * 3 + "px," + (i - 4) * 2 + "px)" }, g);
    }
    o += T(20, 28, "2005", "f-ink2", { "font-size": 6.5 }) + T(48, 176, "2023", "f-ink2", { "font-size": 6.5 });
    function arrow(x1, x2, y, d) {
      return P("M" + x1 + " " + y + "H" + x2, "s-ink2 an play-draw idle-shown " + d, { "stroke-width": 1.2, style: "--len:" + (x2 - x1) + ";--idle:0" }) +
        P("M" + (x2 - 4) + " " + (y - 3.5) + "l4 3.5l-4 3.5", "s-ink2", { "stroke-width": 1.2 });
    }
    o += arrow(132, 152, 98, "d1");
    o += R(158, 62, 58, 72, "f-bg s-line" + HL, { rx: 1.5 }) + R(158, 62, 58, 9, "f-ink2");
    for (var k = 1; k < 7; k++) o += L(158, 71 + k * 9, 216, 71 + k * 9, "s-faint" + HL);
    o += L(178, 71, 178, 134, "s-faint" + HL) + L(197, 71, 197, 134, "s-faint" + HL);
    o += arrow(222, 240, 98, "d3");
    for (var a = 0; a < 7; a++) for (var b = 0; b < 7; b++) {
      var v = clamp(gauss(a, b, 2, 4.5, 2) * 0.8 + gauss(a, b, 5, 1.5, 1.4) * 0.7 + rnd() * 0.18, 0, 1);
      o += R(246 + a * 8, 70 + b * 8, 7, 7, "f-acc an play-fade d" + (a % 6), { "fill-opacity": r1((0.08 + 0.85 * v) * 100) / 100, style: "--fo:" + r1(Math.min(1, 0.16 + 0.9 * v) * 100) / 100 });
    }
    return o;
  }

  /* ---- 7. MIMIC-IV: EHR tables + notes -> embedding -> classifier, IPW weights */
  function mimic() {
    var o = "", rnd = rng("mimic");
    o += T(22, 30, "EHR", "f-ink2", { "font-size": 6.5 });
    for (var r = 0; r < 8; r++) for (var c = 0; c < 6; c++) {
      var v = rnd();
      o += R(22 + c * 11.5, 36 + r * 9, 10, 7, v > 0.35 ? "f-ink2" : "f-faint", { "fill-opacity": v > 0.35 ? r1(0.15 + v * 0.5) : 1 });
    }
    o += T(22, 126, "NOTES", "f-ink2", { "font-size": 6.5 });
    [64, 52, 68, 40, 58].forEach(function (w, i) { o += R(22, 134 + i * 8, w, 3, "f-line", { rx: 1.5 }); });
    // connectors into the embedding
    [[92, 66], [92, 150]].forEach(function (s, i) {
      for (var k = 0; k < 3; k++) {
        var ty = 52 + (i * 5 + k * 2) * 10;
        o += P("M" + s[0] + " " + (s[1] + (k - 1) * 8) + "C122 " + (s[1] + (k - 1) * 8) + " 124 " + ty + " 150 " + ty, "s-line an play-draw idle-shown d" + k + HL, { style: "--len:70;--idle:0" });
      }
    });
    o += T(150, 30, "EMB", "f-ink2", { "font-size": 6.5 });
    for (var e = 0; e < 11; e++) {
      var w = rnd();
      o += R(152, 36 + e * 12, 12, 10, "f-acc an play-fade d" + (e % 6), { "fill-opacity": r1((0.12 + w * 0.8) * 100) / 100, style: "--fo:" + r1((0.12 + (1 - w) * 0.8) * 100) / 100 });
    }
    // classifier
    var out = [[232, 72], [232, 124]];
    for (var q = 0; q < 11; q += 2) out.forEach(function (n) { o += L(165, 41 + q * 12, n[0] - 10, n[1], "s-faint" + HL); });
    o += C(out[0][0], out[0][1], 10, "f-acc") + C(out[1][0], out[1][1], 10, "f-bg s-ink2", { "stroke-width": 1.2 });
    o += T(248, 75, "off-label", "f-ink", { "font-size": 6.5 }) + T(248, 127, "on-label", "f-ink2", { "font-size": 6.5 });
    // inverse propensity weights
    [2, 3.6, 1.6, 4.4, 2.6, 1.4, 3.2, 2.2].forEach(function (rad, i) { o += C(200 + i * 13, 164, rad, "f-ink2", { "fill-opacity": 0.55 }); });
    o += T(200, 186, "IPW", "f-ink2", { "font-size": 6.5 });
    return o;
  }

  /* ---- 8. Atlanta displacement: tessellated neighborhoods shaded by risk near transit */
  function displacement() {
    var o = "", rnd = rng("displace"), rad = 12, w = Math.sqrt(3) * rad;
    var line = [[-10, 176], [80, 128], [160, 100], [238, 58], [330, 34]];
    function dSeg(p, a, b) {
      var dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
      return dist(p, [a[0] + t * dx, a[1] + t * dy]);
    }
    for (var row = -1; row < 13; row++) for (var col = -1; col < 18; col++) {
      var cx = col * w + (row % 2 ? w / 2 : 0), cy = row * rad * 1.5;
      var d = Infinity;
      for (var s = 0; s < line.length - 1; s++) d = Math.min(d, dSeg([cx, cy], line[s], line[s + 1]));
      var risk = clamp(Math.exp(-(d * d) / (2 * 34 * 34)) * 0.85 + rnd() * 0.2, 0, 1);
      var pts = [];
      for (var k = 0; k < 6; k++) { var an = Math.PI / 180 * (60 * k - 30); pts.push(r1(cx + rad * Math.cos(an)) + "," + r1(cy + rad * Math.sin(an))); }
      var fo = 0.05 + 0.7 * Math.pow(risk, 1.6);
      o += el("polygon", { points: pts.join(" "), class: "f-acc s-panel an play-fade", "stroke-width": 1.4, "fill-opacity": r1(fo * 100) / 100, style: "--fo:" + r1(Math.min(1, fo * (d < 50 ? 1.6 : 1) + 0.02) * 100) / 100 });
    }
    for (var i = 0; i < 110; i++) o += C(rnd() * 320, rnd() * 200, 0.9, "f-ink", { "fill-opacity": 0.5 });
    o += el("polyline", { points: line.map(function (p) { return p.join(","); }).join(" "), class: "s-ink", fill: "none", "stroke-width": 2.6, "stroke-linejoin": "round" });
    line.slice(1, -1).forEach(function (p) { o += C(p[0], p[1], 3.6, "f-bg s-ink", { "stroke-width": 1.5 }); });
    return o;
  }

  /* ---- 9. Traffic safety: roads, crash clusters at intersections, a Q&A bubble */
  function traffic() {
    var o = "", rnd = rng("traffic");
    var roads = ["M-5 62H325", "M-5 136H325", "M94 -5V205", "M210 -5V205", "M-5 196L325 6"];
    roads.forEach(function (d) { o += P(d, "s-faint", { "stroke-width": 11 }); });
    roads.forEach(function (d) { o += P(d, "s-panel", { "stroke-width": 1, "stroke-dasharray": "5 5" }); });
    [[94, 62, 10], [210, 62, 22], [94, 136, 14], [210, 136, 8], [158, 99, 12]].forEach(function (x, i) {
      for (var n = 0; n < x[2]; n++) {
        var a = rnd() * Math.PI * 2, r = Math.abs((rnd() + rnd() + rnd() - 1.5) * 12);
        o += C(x[0] + Math.cos(a) * r, x[1] + Math.sin(a) * r, 1.7, "f-acc", { "fill-opacity": 0.85 });
      }
      if (x[2] > 12) o += C(x[0], x[1], 17, "f-none s-acc" + HL) + C(x[0], x[1], 17, "f-none s-acc an on-play play-move tc" + HL, { style: "--from:scale(.7);--to:scale(1.35)" });
    });
    o += R(226, 150, 82, 18, "f-bg s-line" + HL, { rx: 9 }) + T(236, 162, "turn on red?", "f-ink2", { "font-size": 6.5 });
    o += el("g", { class: "an play-move", style: "--from:translate(0,0);--to:translate(0,-2px)" },
      R(190, 172, 118, 20, "f-ink", { rx: 10 }) + R(202, 180, 62, 3, "f-panel", { rx: 1.5 }) + R(268, 180, 28, 3, "f-panel", { rx: 1.5 }));
    return o;
  }

  var MOTIFS = {
    "job-helper": jobHelper,
    "chicago-atlas": chicagoAtlas,
    "learning-os": learningOS,
    "pointer": pointer,
    "lihtc-prototype": lihtcPrototype,
    "lihtc-pipeline": lihtcPipeline,
    "mimic-offlabel": mimic,
    "atlanta-displacement": displacement,
    "traffic-safety": traffic
  };
  // viz-more.js (projects page only) registers the small-card motifs here.
  XW.vizKit = { el: el, R: R, L: L, C: C, P: P, T: T, r1: r1, rng: rng, clamp: clamp, gauss: gauss, HL: HL, motifs: MOTIFS };

  var cache = {};
  XW.viz = function (slug) {
    if (!MOTIFS[slug]) return "";
    if (!cache[slug]) {
      cache[slug] = '<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + MOTIFS[slug]() + "</svg>";
    }
    return cache[slug];
  };
})();
