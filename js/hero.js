/*
 * hero.js — Fig. 1: one set of points read two ways. Points on a
 * Chicago-style street grid (lakefront east, two diagonal avenues) glide in a
 * left-to-right wave into a clustered network graph and back; a route is
 * highlighted in both readings. Edges are batched into alpha buckets (<1 ms
 * per frame). Pauses off-screen / in hidden tabs; prefers-reduced-motion gets
 * one static frame (Play opts in).
 */
(function () {
  "use strict";
  var XW = window.XW;
  var canvas = document.getElementById("fig-canvas");
  if (!XW || !canvas || !canvas.getContext) return;

  var ctx = canvas.getContext("2d");
  var frame = canvas.parentNode;
  var btn = document.querySelector(".fig__toggle");
  var HOLD = 2600, MORPH = 2600, CYCLE = 2 * (HOLD + MORPH), WAVE = 0.4, BUCKETS = 8;

  var W = 0, H = 0, DPR = 1;
  var nodes = [], gridE = [], graphE = [], gridRoute = [], graphRoute = [], gridRouteE = [], graphRouteE = [], lake = [];
  var col = {};
  var clock = HOLD * 0.6, last = 0, raf = 0;
  var visible = true, paused = XW.reducedMotion();

  /* ---- colors: resolve theme variables to rgb for the canvas.
     One fresh probe per value: Chrome can return a stale color if a single
     probe's inline var() is changed between reads. The probe opts out of forced
     colors, or high-contrast mode would report CanvasText for every value and
     the figure would draw as one solid block. In that mode the figure uses the
     user's system colors instead of the theme's. */
  var forced = matchMedia("(forced-colors: active)");
  function readColors() {
    function c(v) {
      var probe = document.createElement("i");
      probe.style.forcedColorAdjust = "none";
      probe.style.color = v;
      frame.appendChild(probe);
      var out = getComputedStyle(probe).color;
      probe.remove();
      return out;
    }
    col = forced.matches
      ? { bg: c("Canvas"), line: c("CanvasText"), faint: c("GrayText"), ink: c("CanvasText"), accent: c("Highlight") }
      : { bg: c("var(--paper)"), line: c("var(--line-2)"), faint: c("var(--line)"), ink: c("var(--ink-2)"), accent: c("var(--accent)") };
  }

  /* ---- layout */
  function build() {
    var rect = frame.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var sp = W < 640 ? 24 : 30;
    var cols = Math.max(8, Math.floor((W - 12) / sp) + 1);
    var rows = Math.max(4, Math.floor((H - 12) / sp) + 1);
    var ox = (W - (cols - 1) * sp) / 2, oy = (H - (rows - 1) * sp) / 2;
    // Lakefront: land ends at a gently curving shoreline on the east side.
    var shore = function (j) { return cols - 2.2 - 1.1 * Math.sin((j / rows) * 2.6 + 0.5) - j * 0.18; };

    nodes = []; gridE = []; graphE = []; lake = [];
    var at = {};
    for (var j = 0; j < rows; j++) {
      for (var i = 0; i < cols; i++) {
        if (i > shore(j)) continue;
        at[i + "," + j] = nodes.length;
        nodes.push({ gx: ox + i * sp, gy: oy + j * sp, i: i, j: j, x: 0, y: 0, p: 0, hub: false });
      }
    }
    for (var y = 0; y <= H; y += 6) lake.push([ox + (shore(((y - oy) / sp)) + 0.55) * sp, y]);

    var id = function (i, j) { var k = at[i + "," + j]; return k == null ? -1 : k; };
    nodes.forEach(function (n, k) {
      var r = id(n.i + 1, n.j), d = id(n.i, n.j + 1);
      if (r >= 0) gridE.push([k, r]);
      if (d >= 0) gridE.push([k, d]);
    });
    // Two diagonal avenues meeting near the lake, like Milwaukee and Ogden.
    var ci = Math.round(cols * 0.7), cj = Math.round(rows * 0.45);
    [-1, 1].forEach(function (dir) {
      for (var s = 0; s < cols; s++) {
        var a = id(ci - s, cj + dir * s), b = id(ci - s - 1, cj + dir * (s + 1));
        if (a >= 0 && b >= 0) gridE.push([a, b]);
      }
    });

    // Graph: vertical bands of the grid gather into clusters (phyllotaxis packing).
    var K = Math.max(3, Math.min(7, Math.round(W / 190)));
    var bands = [];
    for (var c = 0; c < K; c++) bands.push([]);
    nodes.forEach(function (n, k) { bands[Math.min(K - 1, Math.floor((n.gx / W) * K))].push(k); });
    var hubs = [];
    bands.forEach(function (m, c) {
      var cx = (W * (c + 0.5)) / K, cy = H * (c % 2 ? 0.58 : 0.42);
      var R = Math.min(H * 0.44, (W / K) * 0.44);
      m.sort(function (a, b) {
        var A = nodes[a], B = nodes[b];
        return Math.pow(A.gx - cx, 2) + Math.pow(A.gy - H / 2, 2) - Math.pow(B.gx - cx, 2) - Math.pow(B.gy - H / 2, 2);
      });
      var s = R / Math.sqrt(m.length + 0.5);
      m.forEach(function (k, n) {
        var r = s * Math.sqrt(n + 0.5), th = n * 2.39996 + c * 1.3;
        nodes[k].tx = cx + r * Math.cos(th);
        nodes[k].ty = cy + r * Math.sin(th) * 0.92;
        // Spanning tree: link to the nearest already-placed member, sometimes the second nearest.
        if (n === 0) return;
        var best = [], bi;
        for (bi = 0; bi < n; bi++) {
          var o = nodes[m[bi]], d2 = Math.pow(o.tx - nodes[k].tx, 2) + Math.pow(o.ty - nodes[k].ty, 2);
          best.push([d2, m[bi]]);
        }
        best.sort(function (a, b) { return a[0] - b[0]; });
        graphE.push([k, best[0][1]]);
        if (n % 4 === 0 && best[1]) graphE.push([k, best[1][1]]);
      });
      nodes[m[0]].hub = true;
      hubs.push(m[0]);
    });
    for (var h = 0; h < hubs.length - 1; h++) graphE.push([hubs[h], hubs[h + 1]]);
    for (h = 0; h < hubs.length - 2; h += 2) graphE.push([hubs[h], hubs[h + 2]]);

    // Grid route: a Manhattan path from the west edge toward the lake.
    gridRoute = [];
    var path = [[0, Math.round(rows * 0.72)], [Math.round(cols * 0.28), null], [null, 1], [Math.round(cols * 0.6), null], [null, Math.round(rows * 0.6)], [cols, null]];
    var pi = path[0][0], pj = path[0][1];
    gridRoute.push(id(pi, pj));
    path.slice(1).forEach(function (step) {
      var ti = step[0] == null ? pi : step[0], tj = step[1] == null ? pj : step[1];
      while (pi !== ti || pj !== tj) {
        var ni = pi + Math.sign(ti - pi), nj = pj + (pi === ti ? Math.sign(tj - pj) : 0);
        if (id(ni, nj) < 0) return;
        pi = ni; pj = nj;
        gridRoute.push(id(pi, pj));
      }
    });
    gridRoute = gridRoute.filter(function (k) { return k >= 0; });

    // Graph route: shortest path (BFS) between the far ends of the first and last clusters.
    var adj = nodes.map(function () { return []; });
    graphE.forEach(function (e) { adj[e[0]].push(e[1]); adj[e[1]].push(e[0]); });
    var from = bands[0][bands[0].length - 1], to = bands[K - 1][bands[K - 1].length - 1];
    var prev = {}, q = [from], seen = {};
    seen[from] = 1;
    while (q.length) {
      var u = q.shift();
      if (u === to) break;
      adj[u].forEach(function (v) { if (!seen[v]) { seen[v] = 1; prev[v] = u; q.push(v); } });
    }
    graphRoute = [];
    for (var cur = to; cur != null; cur = prev[cur]) graphRoute.unshift(cur);
    gridRouteE = pairs(gridRoute);
    graphRouteE = pairs(graphRoute);
  }
  function pairs(r) { var out = []; for (var i = 1; i < r.length; i++) out.push([r[i - 1], r[i]]); return out; }

  /* ---- timing: returns raw morph progress u (0 = grid, 1 = graph) and the phase */
  function phase(t) {
    t = t % CYCLE;
    if (t < HOLD) return { u: 0, hold: t / HOLD, route: gridRoute };
    if (t < HOLD + MORPH) return { u: (t - HOLD) / MORPH };
    if (t < 2 * HOLD + MORPH) return { u: 1, hold: (t - HOLD - MORPH) / HOLD, route: graphRoute };
    return { u: 1 - (t - 2 * HOLD - MORPH) / MORPH };
  }
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  /* ---- drawing */
  function strokeBuckets(edges, alphaOf, color, width) {
    var b = [], k;
    for (k = 0; k < BUCKETS; k++) b.push([]);
    edges.forEach(function (e) {
      var a = alphaOf(e);
      if (a > 0.02) b[Math.min(BUCKETS - 1, Math.floor(a * BUCKETS))].push(e);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (k = 0; k < BUCKETS; k++) {
      if (!b[k].length) continue;
      ctx.globalAlpha = (k + 0.5) / BUCKETS;
      ctx.beginPath();
      b[k].forEach(function (e) {
        var A = nodes[e[0]], B = nodes[e[1]];
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
      });
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function pointOnRoute(route, f) {
    var segs = [], total = 0;
    for (var i = 1; i < route.length; i++) {
      var A = nodes[route[i - 1]], B = nodes[route[i]], d = Math.hypot(B.x - A.x, B.y - A.y);
      segs.push([A, B, d]);
      total += d;
    }
    var target = f * total;
    for (var s = 0; s < segs.length; s++) {
      if (target <= segs[s][2]) {
        var t = segs[s][2] ? target / segs[s][2] : 0;
        return [segs[s][0].x + (segs[s][1].x - segs[s][0].x) * t, segs[s][0].y + (segs[s][1].y - segs[s][0].y) * t];
      }
      target -= segs[s][2];
    }
    return null;
  }

  function draw() {
    if (!nodes.length) return;
    var ph = phase(clock);
    var m = 0;
    nodes.forEach(function (n) {
      var p = ease(Math.max(0, Math.min(1, (ph.u - WAVE * (n.gx / W)) / (1 - WAVE))));
      n.p = p;
      n.x = n.gx + (n.tx - n.gx) * p;
      n.y = n.gy + (n.ty - n.gy) * p;
      m += p;
    });
    m /= nodes.length;

    ctx.globalAlpha = 1;
    ctx.fillStyle = col.bg;
    ctx.fillRect(0, 0, W, H);

    // lake hatching fades as the grid dissolves
    if (m < 0.98) {
      ctx.globalAlpha = 0.9 * (1 - m);
      ctx.strokeStyle = col.faint;
      ctx.lineWidth = 1;
      ctx.beginPath();
      lake.forEach(function (p, i) { if (i % 2 === 0) { ctx.moveTo(p[0] + 6, p[1] + 0.5); ctx.lineTo(W, p[1] + 0.5); } });
      ctx.stroke();
      ctx.beginPath();
      lake.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.strokeStyle = col.line;
      ctx.stroke();
    }

    // An edge shows only while both of its ends are (nearly) in that reading,
    // so half-moved points never drag long lines across the figure.
    var inGrid = function (e) { return Math.pow(1 - Math.max(nodes[e[0]].p, nodes[e[1]].p), 2); };
    var inGraph = function (e) { return Math.pow(Math.min(nodes[e[0]].p, nodes[e[1]].p), 2); };
    strokeBuckets(gridE, inGrid, col.line, 1);
    strokeBuckets(graphE, inGraph, col.line, 1);

    strokeBuckets(gridRouteE, inGrid, col.accent, 2);
    strokeBuckets(graphRouteE, inGraph, col.accent, 2);

    // nodes: small squares on the grid, round dots in the graph
    ctx.fillStyle = col.ink;
    ctx.beginPath();
    nodes.forEach(function (n) {
      var r = n.hub ? 1.4 + 2.6 * n.p : 1.3 + 0.9 * n.p;
      ctx.moveTo(n.x + r, n.y);
      ctx.arc(n.x, n.y, r, 0, 6.2832);
    });
    ctx.fill();
    // route endpoints, for whichever reading each point is closer to
    ctx.fillStyle = col.accent;
    ctx.beginPath();
    [[gridRoute, 0], [graphRoute, 1]].forEach(function (r) {
      [r[0][0], r[0][r[0].length - 1]].forEach(function (k) {
        var n = nodes[k];
        if (!n || (n.p > 0.5) !== !!r[1]) return;
        ctx.moveTo(n.x + 3.2, n.y);
        ctx.arc(n.x, n.y, 3.2, 0, 6.2832);
      });
    });
    ctx.fill();

    // a pulse travels the route while a reading holds
    if (ph.route && !paused) {
      var pt = pointOnRoute(ph.route, ease(Math.min(1, ph.hold * 1.15)));
      if (pt) {
        ctx.globalAlpha = 0.18;
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 8, 0, 6.2832);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 3.4, 0, 6.2832);
        ctx.fill();
      }
    }
  }

  /* ---- loop control */
  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(now - last, 50) : 16;
    last = now;
    clock += dt;
    draw();
    schedule();
  }
  function schedule() {
    if (!raf && !paused && visible && !document.hidden) raf = requestAnimationFrame(tick);
    if (paused || !visible || document.hidden) last = 0;
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }

  function syncButton() {
    if (!btn) return;
    btn.innerHTML = XW.icon(paused ? "play" : "pause") + (paused ? "Play" : "Pause");
    btn.setAttribute("aria-label", paused ? "Play the figure animation" : "Pause the figure animation");
  }

  function init() {
    readColors();
    build();
    // Reduced motion: a single static frame mid-morph, which shows both readings at once.
    if (paused) clock = HOLD + MORPH * 0.52;
    draw();
    syncButton();
    schedule();

    if (btn) btn.addEventListener("click", function () {
      paused = !paused;
      syncButton();
      if (paused) { stop(); draw(); } else schedule();
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible) schedule(); else stop();
      }).observe(frame);
    }
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else schedule(); });
    var recolor = function () { readColors(); draw(); };
    window.addEventListener("xw:theme", recolor);
    if (forced.addEventListener) forced.addEventListener("change", recolor);
    var pending = 0;
    if ("ResizeObserver" in window) {
      new ResizeObserver(function () {
        if (pending) return;
        pending = requestAnimationFrame(function () {
          pending = 0;
          var r = frame.getBoundingClientRect();
          if (Math.round(r.width) === W && Math.round(r.height) === H) return;
          build();
          draw();
        });
      }).observe(frame);
    }
  }

  // Start after load so the figure never competes with the portrait (LCP).
  function start() { (window.requestIdleCallback || function (f) { setTimeout(f, 1); })(init, { timeout: 600 }); }
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
