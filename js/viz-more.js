/*
 * viz-more.js — motifs for the smaller "More" projects (projects page only,
 * so the home page does not load them). Uses the builders from viz.js.
 */
(function () {
  "use strict";
  var K = window.XW && window.XW.vizKit;
  if (!K) return;
  var el = K.el, R = K.R, L = K.L, C = K.C, P = K.P, T = K.T, r1 = K.r1, rng = K.rng, clamp = K.clamp, gauss = K.gauss, HL = K.HL;

  /* ---- 10. Barra-style risk model: covariance matrix, pipeline stages, factor exposures */
  function barra() {
    var o = "", rnd = rng("barra"), n = 12;
    o += T(22, 28, "FACTOR COV", "f-ink2", { "font-size": 6.5 });
    var noise = [];
    for (var i = 0; i < n; i++) { noise[i] = []; for (var j = 0; j <= i; j++) noise[i][j] = rnd() * 0.18; }
    for (var a = 0; a < n; a++) for (var b = 0; b < n; b++) {
      var v = a === b ? 1 : clamp(Math.exp(-Math.abs(a - b) / 2.4) * 0.6 + ((a < 5) === (b < 5) ? 0.12 : 0) + noise[Math.max(a, b)][Math.min(a, b)], 0, 1);
      o += R(22 + a * 10, 34 + b * 10, 9, 9, a === b ? "f-ink2" : "f-acc", { "fill-opacity": r1((0.06 + v * 0.8) * 100) / 100 });
    }
    o += R(21.5, 33.5, n * 10, n * 10, "f-none s-acc an on-play" + HL, { "stroke-width": 1 });
    var st = ["EXP", "REG", "COV", "SPEC", "BIAS"];
    o += L(176, 44, 288, 44, "s-line" + HL);
    st.forEach(function (s, k) {
      var x = 176 + k * 28;
      o += C(x, 44, 4.5, k < 3 ? "f-ink2" : "f-bg s-ink2", { "stroke-width": 1.1 });
      if (k >= 3) o += C(x, 44, 4.5, "f-acc an on-play d" + (k * 2 - 4));
      o += T(x, 60, s, "f-ink2", { "font-size": 6, "text-anchor": "middle" });
    });
    // 29 factor exposures: 13 price/volume, 16 financial
    o += L(166, 118, 300, 118, "s-line" + HL);
    for (var f = 0; f < 29; f++) {
      var h = (rnd() * 2 - 1) * 30, up = h < 0;
      o += R(167 + f * 4.6, up ? 118 + h : 118, 3.4, Math.abs(h) + 0.5, (f < 13 ? "f-ink2" : "f-acc") + " an play-y " + (up ? "grow-y" : ""), { style: "--sy:1;--sy2:" + r1(0.4 + rnd() * 0.6) + (up ? "" : ";transform-origin:50% 0") });
    }
    o += R(166, 166, 8, 4, "f-ink2") + T(178, 170, "price/volume", "f-ink2", { "font-size": 6.5 });
    o += R(234, 166, 8, 4, "f-acc") + T(246, 170, "financial", "f-ink2", { "font-size": 6.5 });
    return o;
  }

  /* ---- 11. Remote Control: a terminal prompt forwarded to a phone for approval */
  function remoteControl() {
    var o = "";
    o += R(18, 34, 178, 134, "f-bg s-line" + HL, { rx: 4 }) + L(18, 48, 196, 48, "s-faint" + HL);
    [28, 36, 44].forEach(function (x) { o += C(x, 41, 2, "f-line"); });
    o += T(28, 64, "$ agent run", "f-ink2");
    [[28, 74, 120], [28, 83, 96], [28, 92, 132], [28, 101, 74]].forEach(function (l) { o += R(l[0], l[1], l[2], 3, "f-faint", { rx: 1.5 }); });
    o += T(28, 126, "allow edit? [y/n]", "f-acc") + R(110, 119, 5, 9, "f-acc an off-play");
    o += P("M118 123C168 123 196 72 238 70", "s-line" + HL, { "stroke-dasharray": "2 3" });
    o += P("M118 123C168 123 196 72 238 70", "s-acc an play-draw", { "stroke-width": 1.6, style: "--len:140" });
    o += R(236, 22, 66, 156, "f-bg s-ink2", { rx: 10, "stroke-width": 1.2 });
    o += L(258, 30, 280, 30, "s-ink2", { "stroke-width": 1.6, "stroke-linecap": "round" });
    o += R(244, 52, 50, 36, "f-faint", { rx: 4 }) + R(250, 60, 34, 3, "f-line", { rx: 1.5 }) + R(250, 67, 26, 3, "f-line", { rx: 1.5 }) + T(250, 81, "approve?", "f-ink2", { "font-size": 6 });
    o += R(244, 134, 50, 14, "f-acc", { rx: 2 }) + T(269, 143.5, "approve", "f-bg", { "font-size": 6.5, "text-anchor": "middle" });
    o += R(244, 152, 50, 14, "f-none s-line" + HL, { rx: 2 }) + T(269, 161.5, "deny", "f-ink2", { "font-size": 6.5, "text-anchor": "middle" });
    o += R(241, 131, 56, 20, "f-none s-acc an on-play d3" + HL, { rx: 3 });
    return o;
  }

  /* ---- 12. US Unemployment EDA: small multiples by breakdown */
  function unemployment() {
    var o = "", rnd = rng("eda");
    var facets = ["STATE", "RACE", "SEX", "AGE", "EDUCATION", "ALL"];
    facets.forEach(function (f, i) {
      var x = 18 + (i % 3) * 98, y = 22 + Math.floor(i / 3) * 90, w = 90, h = 80;
      o += R(x, y, w, h, "f-bg") + R(x, y, w, 12, "f-faint") + T(x + 5, y + 8.6, f, "f-ink2", { "font-size": 6 });
      var px = x + 8, py = y + 18, pw = w - 16, ph = h - 26, base = py + ph;
      for (var g = 1; g < 4; g++) o += L(px, py + (g * ph) / 4, px + pw, py + (g * ph) / 4, "s-faint" + HL);
      if (f === "STATE") {
        for (var a = 0; a < 9; a++) for (var b = 0; b < 6; b++) {
          if ((a === 0 && b > 3) || (a === 8 && b < 1)) continue;
          o += R(px + a * 8.4, py + b * 9, 7.5, 8, "f-acc", { "fill-opacity": r1((0.1 + rnd() * 0.7) * 100) / 100 });
        }
      } else if (f === "AGE" || f === "ALL") {
        var pts = [];
        for (var k = 0; k <= 10; k++) pts.push(r1(px + (k * pw) / 10) + "," + r1(base - ph * (0.25 + rnd() * 0.55)));
        o += el("polyline", { points: pts.join(" "), class: (f === "ALL" ? "s-acc" : "s-ink2"), fill: "none", "stroke-width": 1.4, "stroke-linejoin": "round" });
      } else {
        var nb = f === "SEX" ? 2 : f === "RACE" ? 5 : 6, bw = pw / nb;
        for (var n = 0; n < nb; n++) {
          o += R(px + n * bw + bw * 0.18, py + 4, bw * 0.64, ph - 4, (n === 1 && f === "SEX" ? "f-acc" : "f-ink2") + " an play-y grow-y d" + n, { style: "--sy:" + r1(0.3 + rnd() * 0.7) + ";--sy2:" + r1(0.3 + rnd() * 0.7) });
        }
      }
      o += L(px, base, px + pw, base, "s-ink2" + HL);
    });
    return o;
  }

  /* ---- 13. Musica: spectrogram + waveform, OAuth key, playlist */
  function musica() {
    var o = "", rnd = rng("musica");
    for (var c = 0; c < 24; c++) for (var r = 0; r < 12; r++) {
      var v = clamp(gauss(r, c % 8, 8.5, 3, 2.5) * 0.7 + gauss(r, c, 3, 12, 6) * 0.4 + rnd() * 0.25, 0, 1);
      o += R(18 + c * 7, 30 + r * 7, 6, 6, "f-acc", { "fill-opacity": r1((0.05 + v * 0.85) * 100) / 100 });
    }
    for (var b = 0; b < 24; b++) {
      var hh = 6 + rnd() * 28;
      o += R(18 + b * 7, 158 - hh / 2, 5, hh, "f-ink2 an play-y", { style: "--sy:1;--sy2:" + r1(0.35 + rnd() * 0.65) + ";transform-origin:50% 50%" });
    }
    o += T(206, 30, "PLAYLIST", "f-ink2", { "font-size": 6.5 });
    o += C(286, 27, 3.6, "f-none s-acc", { "stroke-width": 1.3 }) + P("M289.6 27H298M295 27v3", "s-acc", { "stroke-width": 1.3 });
    for (var p = 0; p < 5; p++) {
      var y = 40 + p * 28;
      o += R(206, y, 18, 18, p === 0 ? "f-acc" : "f-faint", { rx: 1.5 }) + R(230, y + 3, 58 - p * 5, 3, "f-line", { rx: 1.5 }) + R(230, y + 11, 36, 3, "f-faint", { rx: 1.5 });
      if (p === 0) o += P("M212 " + (y + 5) + "l7 4l-7 4z", "f-bg", { fill: null });
    }
    o += R(203, 37, 98, 24, "f-none s-acc an on-play" + HL, { rx: 2 });
    return o;
  }

  K.motifs["barra-risk-model"] = barra;
  K.motifs["remote-control"] = remoteControl;
  K.motifs["unemployment-eda"] = unemployment;
  K.motifs["musica"] = musica;
})();
