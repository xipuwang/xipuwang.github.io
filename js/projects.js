/*
 * projects.js — project explorer + case-study drawer.
 * State (search, tags, stack, sort) lives in the query string so filtered
 * views can be shared; the open case study lives in the hash (#job-helper).
 */
(function () {
  "use strict";
  var D = window.SITE_DATA, XW = window.XW;
  var mount = XW && XW.$("#explorer");
  if (!D || !mount) return;
  var esc = XW.esc, $ = XW.$, $$ = XW.$$;

  /* ---- index ----------------------------------------------------------- */
  // Lookups take ids from the URL, so they have no prototype ("#constructor" must not match).
  var bySlug = Object.create(null), alias = Object.create(null);
  var projects = D.projects.map(function (p, i) {
    bySlug[p.slug] = p;
    (p.aliases || []).forEach(function (a) { alias[a] = p.slug; });
    p._i = i;
    p._tags = p.tags.map(XW.slug);
    p._hay = [p.title, p.subtitle, p.tagline, p.summary, p.credit, p.tags.join(" "), p.stack.join(" "), (p.highlights || []).join(" ")].join(" ").toLowerCase();
    p._period = XW.projectPeriod(p); // shown as the project's dates
    // Sort key for "newest": the project's dates, else the role it was part of (ordering only).
    var r = XW.role(p.experience);
    var per = p._period || (r ? { start: r.start, end: r.end } : null);
    p._sort = per ? XW.ymIndex(per.end) * 1e5 + XW.ymIndex(per.start) : -1; // end first, then start
    return p;
  });
  var tagNames = Object.create(null);
  projects.forEach(function (p) { p.tags.forEach(function (t, i) { tagNames[p._tags[i]] = t; }); });
  // Tag chips: most-used first, ties in order of first appearance.
  var firstSeen = Object.keys(tagNames);
  var tagIds = firstSeen.slice().sort(function (a, b) {
    return count({ tags: [b] }) - count({ tags: [a] }) || firstSeen.indexOf(a) - firstSeen.indexOf(b);
  });
  function count(st) { return projects.filter(function (p) { return match(p, st); }).length; }

  /* ---- state <-> URL ---------------------------------------------------- */
  var state = { q: "", tags: [], sort: "featured", stack: "" };
  function readURL() {
    var u = new URLSearchParams(location.search);
    state.q = u.get("q") || "";
    state.tags = (u.get("tags") || "").split(",").filter(function (t, i, all) { return tagNames[t] && all.indexOf(t) === i; });
    state.sort = u.get("sort") === "newest" ? "newest" : "featured";
    state.stack = u.get("stack") || "";
  }
  function writeURL() {
    var parts = [];
    if (state.q) parts.push("q=" + encodeURIComponent(state.q));
    if (state.tags.length) parts.push("tags=" + state.tags.join(","));
    if (state.stack) parts.push("stack=" + encodeURIComponent(state.stack));
    if (state.sort !== "featured") parts.push("sort=newest");
    setURL((parts.length ? "?" + parts.join("&") : "") + location.hash);
  }
  function setURL(searchAndHash) {
    try { history.replaceState(null, "", location.pathname + searchAndHash); } catch (e) { /* file:// may refuse */ }
  }
  function setHash(slug) { setURL(location.search + (slug ? "#" + slug : "")); }

  function terms(q) { return q.toLowerCase().split(/\s+/).filter(Boolean); }
  function match(p, st) {
    st = st || state;
    if (st.tags && st.tags.some(function (t) { return p._tags.indexOf(t) < 0; })) return false;
    if (st.stack) { var re = XW.stackRe(st.stack); if (!p.stack.some(function (s) { return re.test(s); })) return false; }
    return terms(st.q || "").every(function (t) { return p._hay.indexOf(t) >= 0; });
  }
  function results() {
    var list = projects.filter(function (p) { return match(p); });
    if (state.sort === "newest") list = list.slice().sort(function (a, b) { return b._sort - a._sort || a._i - b._i; });
    return list;
  }

  /* ---- markup ----------------------------------------------------------- */
  // Wrap search hits in <mark>, escaping everything else.
  function mark(text) {
    var ts = terms(state.q);
    if (!ts.length || !text) return esc(text);
    var low = text.toLowerCase(), hits = [];
    ts.forEach(function (t) {
      for (var i = low.indexOf(t); i >= 0; i = low.indexOf(t, i + t.length)) hits.push([i, i + t.length]);
    });
    if (!hits.length) return esc(text);
    hits.sort(function (a, b) { return a[0] - b[0]; });
    var out = "", at = 0;
    hits.forEach(function (h) {
      if (h[0] < at) return;
      out += esc(text.slice(at, h[0])) + "<mark>" + esc(text.slice(h[0], h[1])) + "</mark>";
      at = h[1];
    });
    return out + esc(text.slice(at));
  }

  function metaLine(p) {
    var bits = [];
    if (p.status) bits.push(p.status);
    if (p._period) bits.push(XW.fmtRange(p._period.start, p._period.end));
    return bits.map(esc).join(" · ");
  }

  function card(p, compact) {
    var meta = (metaLine(p) ? '<span class="status mono">' + metaLine(p) + "</span>" : "") + XW.repoBadge(p);
    // id is prefixed: a hash that matched a non-focusable element would make Chrome clear focus from the drawer.
    return '<li class="pcard' + (compact ? " pcard--compact" : "") + '" id="p-' + p.slug + '">' +
      '<div class="viz" aria-hidden="true">' + XW.viz(p.slug) + "</div>" +
      '<div class="pcard__body">' +
      '<ul class="tags" aria-label="Tags">' + p.tags.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
      '<h3 class="pcard__title"><button type="button" class="pcard__open" data-open="' + p.slug + '" aria-haspopup="dialog">' + mark(p.title) + "</button>" +
      (p.subtitle ? '<span class="pcard__sub">' + mark(p.subtitle) + "</span>" : "") + "</h3>" +
      '<p class="pcard__tagline">' + mark(p.tagline) + "</p>" +
      // The call to action is always the last line, so it lines up across a row of cards.
      '<div class="pcard__foot">' + (meta ? '<div class="pcard__meta">' + meta + "</div>" : "") +
      '<span class="pcard__cta" aria-hidden="true">Case study' + XW.icon("arrow") + "</span></div>" +
      "</div></li>";
  }

  /* ---- controls --------------------------------------------------------- */
  mount.innerHTML =
    '<div class="explorer__bar">' +
    '<div class="explorer__row">' +
    '<div class="search">' + XW.icon("search") + '<label class="vh" for="pq">Filter projects by name, tool or topic</label>' +
    '<input id="pq" type="search" placeholder="Filter by name, tool or topic" autocomplete="off" spellcheck="false"></div>' +
    '<div class="sort" role="group" aria-label="Sort projects"><button type="button" data-sort="featured">Featured</button><button type="button" data-sort="newest">Newest</button></div>' +
    "</div>" +
    '<div role="group" aria-label="Filter by tag"><ul class="chips" id="pchips"></ul></div>' +
    "</div>" +
    '<div class="explorer__status"><p class="mono" id="pcount" role="status"></p><button type="button" class="clear mono" id="pclear">Clear filters</button></div>' +
    '<div id="presults"></div>';

  var input = $("#pq"), chips = $("#pchips"), countEl = $("#pcount"), clearBtn = $("#pclear"), out = $("#presults");

  // Tags used by a single project stay behind "More tags" unless selected.
  var showAllTags = false;
  function renderChips() {
    var html = "", hiddenCount = 0;
    if (state.stack) {
      html += '<li><button type="button" class="chip" aria-pressed="true" data-stack-clear aria-label="Uses ' + esc(state.stack) + ', remove filter">Uses: ' + esc(state.stack) + " " + XW.icon("close") + "</button></li>";
    }
    html += tagIds.map(function (t) {
      var on = state.tags.indexOf(t) >= 0;
      if (!on && !showAllTags && count({ tags: [t] }) < 2) { hiddenCount++; return ""; }
      var n = on ? count(state) : count({ q: state.q, stack: state.stack, tags: state.tags.concat(t) });
      return '<li><button type="button" class="chip' + (n ? "" : " is-empty") + '" data-tag="' + t + '" aria-pressed="' + on + '">' +
        esc(tagNames[t]) + ' <span class="n">' + n + '</span><span class="vh"> projects</span></button></li>';
    }).join("");
    if (hiddenCount || showAllTags) {
      html += '<li><button type="button" class="chip chip--more" data-more-tags aria-expanded="' + showAllTags + '">' +
        (showAllTags ? "Fewer tags" : "More tags +" + hiddenCount) + "</button></li>";
    }
    chips.innerHTML = html;
    chips.querySelectorAll("svg").forEach(function (s) { s.style.width = "12px"; s.style.height = "12px"; });
  }

  var announceTimer;
  function renderResults(fromTyping) {
    var list = results();
    var filtered = !!(state.q || state.tags.length || state.stack);
    var html = "";
    if (!list.length) {
      html = '<div class="empty"><p>No projects match these filters.</p><button type="button" class="btn" data-clear>Clear filters</button></div>';
    } else if (state.sort === "featured") {
      D.projectGroups.forEach(function (g) {
        var items = list.filter(function (p) { return p.group === g.id; });
        if (!items.length) return;
        var cls = g.id === "featured" ? "grid" : g.id === "research" ? "grid grid--3" : "grid grid--more";
        html += '<section class="group" aria-labelledby="g-' + g.id + '"><div class="group__head"><h2 id="g-' + g.id + '">' + esc(g.label) + '</h2><span class="mono muted">' + items.length + "</span></div>" +
          '<ul class="' + cls + '">' + items.map(function (p) { return card(p, g.id === "more"); }).join("") + "</ul></section>";
      });
    } else {
      html = '<section class="group" aria-labelledby="g-newest"><div class="group__head"><h2 id="g-newest">Newest first</h2><span class="mono muted">' + list.length + "</span></div>" +
        '<ul class="grid grid--3">' + list.map(function (p) { return card(p, false); }).join("") + "</ul></section>";
    }
    out.innerHTML = html;
    clearBtn.hidden = !filtered;
    var msg = "Showing " + list.length + " of " + projects.length + " projects";
    clearTimeout(announceTimer);
    // Typing updates the count after a short pause so screen readers are not flooded.
    if (fromTyping) announceTimer = setTimeout(function () { countEl.textContent = msg; }, 450);
    else countEl.textContent = msg;
  }

  function syncControls() {
    if (input.value !== state.q) input.value = state.q;
    $$(".sort button", mount).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-sort") === state.sort)); });
  }

  function update(fromTyping) {
    syncControls();
    renderChips();
    renderResults(fromTyping);
    writeURL();
  }

  input.addEventListener("input", function () { state.q = input.value.trim(); update(true); });
  mount.addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t) return;
    if (t.hasAttribute("data-tag")) {
      var id = t.getAttribute("data-tag"), at = state.tags.indexOf(id);
      if (at >= 0) state.tags.splice(at, 1); else state.tags.push(id);
      update();
      var again = chips.querySelector('[data-tag="' + id + '"]');
      if (again) again.focus();
    } else if (t.hasAttribute("data-more-tags")) {
      showAllTags = !showAllTags;
      renderChips();
      chips.querySelector("[data-more-tags]").focus();
    } else if (t.hasAttribute("data-stack-clear")) {
      state.stack = "";
      update();
      input.focus();
    } else if (t.hasAttribute("data-sort")) {
      state.sort = t.getAttribute("data-sort");
      update();
    } else if (t.id === "pclear" || t.hasAttribute("data-clear")) {
      state.q = ""; state.tags = []; state.stack = "";
      update();
      input.focus();
    } else if (t.hasAttribute("data-open")) {
      openProject(t.getAttribute("data-open"));
    }
  });

  /* ---- drawer ----------------------------------------------------------- */
  var dlg = document.createElement("dialog");
  dlg.className = "drawer";
  dlg.setAttribute("aria-labelledby", "dr-title");
  dlg.innerHTML =
    '<div class="drawer__bar"><span class="drawer__pos mono" id="dr-pos"></span>' +
    '<button type="button" class="icon-btn" data-nav="-1" aria-label="Previous project">' + XW.icon("prev") + "</button>" +
    '<button type="button" class="icon-btn" data-nav="1" aria-label="Next project">' + XW.icon("next") + "</button>" +
    '<button type="button" class="icon-btn" data-close aria-label="Close case study">' + XW.icon("close") + "</button></div>" +
    '<div class="drawer__scroll" id="dr-body"></div>';
  document.body.appendChild(dlg);
  var body = $("#dr-body", dlg), pos = $("#dr-pos", dlg), current = null;

  function order() {
    var vis = results().map(function (p) { return p.slug; });
    return current && vis.indexOf(current) >= 0 ? vis : projects.map(function (p) { return p.slug; });
  }

  function drawerHTML(p, seq) {
    var i = seq.indexOf(p.slug);
    var prev = bySlug[seq[(i - 1 + seq.length) % seq.length]], next = bySlug[seq[(i + 1) % seq.length]];
    var r = XW.role(p.experience);
    var facts = [];
    if (p.status) facts.push(["Status", esc(p.status)]);
    if (p._period) facts.push([r ? "When" : "Period", esc(XW.fmtRange(p._period.start, p._period.end))]);
    if (p.credit) facts.push(["Role", esc(p.credit)]);
    if (r) {
      // A project done within a longer role shows the role's dates as the role's, not its own.
      var roleLink = '<a href="' + XW.homeHref("#exp-" + r.id) + '">' + esc(r.role + ", " + r.org) + "</a>";
      facts.push(p._period ? ["Context", roleLink] : ["Part of", roleLink + ' <span class="muted">(role, ' + esc(XW.fmtRange(r.start, r.end)) + ")</span>"]);
    }
    if (XW.repoBadge(p)) facts.push(["Code", XW.repoBadge(p)]);
    var nums = (p.numbers || []).map(function (n) { return "<div><dt>" + esc(n.value) + "</dt><dd>" + esc(n.label) + "</dd></div>"; }).join("");
    return '<div class="drawer__vizwrap"><div class="viz" aria-hidden="true">' + XW.viz(p.slug) + "</div></div>" +
      '<ul class="tags" aria-label="Tags">' + p.tags.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
      '<h2 id="dr-title" tabindex="-1">' + esc(p.title) + "</h2>" +
      (p.subtitle ? '<span class="sub">' + esc(p.subtitle) + "</span>" : "") +
      '<p class="lede">' + esc(p.tagline) + "</p>" +
      '<dl class="drawer__facts">' + facts.map(function (f) { return "<div><dt>" + f[0] + "</dt><dd>" + f[1] + "</dd></div>"; }).join("") + "</dl>" +
      "<h3>Overview</h3><p>" + esc(p.summary) + "</p>" +
      (p.highlights && p.highlights.length ? '<h3>Highlights</h3><ul class="drawer__list">' + p.highlights.map(function (h) { return "<li>" + esc(h) + "</li>"; }).join("") + "</ul>" : "") +
      (nums ? '<h3>By the numbers</h3><dl class="nums">' + nums + "</dl>" + (p.numbersNote ? '<p class="nums-note">' + esc(p.numbersNote) + "</p>" : "") : "") +
      '<h3>Stack</h3><ul class="stack">' + p.stack.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" +
      (seq.length > 1
        ? '<nav class="drawer__nav" aria-label="More projects">' +
          '<button type="button" class="btn btn--ghost" data-nav="-1">' + XW.icon("prev") + '<span class="t"><span class="vh">Previous: </span>' + esc(prev.title) + "</span></button>" +
          '<button type="button" class="btn btn--ghost" data-nav="1"><span class="t"><span class="vh">Next: </span>' + esc(next.title) + "</span>" + XW.icon("next") + "</button></nav>" +
          '<p class="drawer__hint mono">← → move between projects · Esc closes</p>'
        : "");
  }

  function openProject(slug, keepFocus) {
    var p = bySlug[slug];
    if (!p) return;
    var focusInBody = body.contains(document.activeElement);
    current = slug;
    var seq = order();
    body.innerHTML = drawerHTML(p, seq);
    body.scrollTop = 0;
    pos.textContent = "Project " + (seq.indexOf(slug) + 1) + " of " + seq.length;
    // Let the motif play once the drawer has painted.
    var wrap = body.querySelector(".drawer__vizwrap");
    requestAnimationFrame(function () { requestAnimationFrame(function () { wrap.classList.add("drawer__viz"); }); });
    setHash(slug);
    if (!dlg.open) {
      dlg.showModal();
      $("#dr-title", dlg).focus();
    } else if (!keepFocus || focusInBody) {
      $("#dr-title", dlg).focus();
    } else {
      XW.announce(p.title + ", project " + (seq.indexOf(slug) + 1) + " of " + seq.length);
    }
  }

  function step(dir, keepFocus) {
    var seq = order(), i = seq.indexOf(current);
    openProject(seq[(i + dir + seq.length) % seq.length], keepFocus);
  }

  function closeProject() {
    if (!dlg.open) return;
    dlg.close();
    setHash("");
    var btn = current && mount.querySelector('[data-open="' + current + '"]');
    if (btn) {
      btn.closest(".pcard").scrollIntoView({ block: "nearest" });
      btn.focus({ preventScroll: true });
    }
    current = null;
  }

  dlg.addEventListener("click", function (e) {
    if (e.target === dlg) return closeProject();
    var b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-close")) closeProject();
    else if (b.hasAttribute("data-nav")) step(+b.getAttribute("data-nav"), true);
  });
  dlg.addEventListener("cancel", function (e) { e.preventDefault(); closeProject(); });
  dlg.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight") { e.preventDefault(); step(1, false); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1, false); }
  });

  /* ---- hash routing: #slug opens a case study; old anchors map to new slugs */
  function fromHash() {
    var h = location.hash.slice(1);
    try { h = decodeURIComponent(h); } catch (e) { /* malformed escape: match the raw text */ }
    var slug = bySlug[h] ? h : alias[h];
    if (slug) {
      if (slug !== h) setHash(slug);
      if (current !== slug || !dlg.open) openProject(slug);
    } else if (dlg.open) {
      closeProject();
    }
  }
  window.addEventListener("hashchange", fromHash);

  /* ---- page intro counts ------------------------------------------------ */
  $$("[data-count]").forEach(function (n) {
    var g = n.getAttribute("data-count");
    n.textContent = String(g === "all" ? projects.length : projects.filter(function (p) { return p.group === g; }).length);
  });

  readURL();
  update();
  fromHash();
})();
