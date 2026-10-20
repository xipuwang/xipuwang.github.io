/*
 * site.js — shared runtime for every page.
 * Utilities (window.XW), theme switching, nav state, command palette,
 * clipboard + toast, reveal-on-scroll. Classic script: works over file://.
 */
(function () {
  "use strict";

  var D = window.SITE_DATA || {};
  var doc = document;
  var root = doc.documentElement;
  var page = doc.body.getAttribute("data-page") || "";
  var XW = (window.XW = {});

  /* ---------------------------------------------------------------- utils */

  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  XW.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ESC[c]; });
  };
  XW.$ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  XW.$$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };
  XW.slug = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
  XW.reducedMotion = function () { return matchMedia("(prefers-reduced-motion: reduce)").matches; };
  XW.isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  XW.store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) {
      try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* storage blocked */ }
    }
  };

  XW.email = function () {
    var e = (D.profile && D.profile.email) || {};
    return e.user && e.domain ? e.user + "@" + e.domain : "";
  };

  // Inline icons (stroke-based, 24px grid). Decorative: always aria-hidden.
  var ICONS = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    code: '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="1.5"/><path d="M5 15V5.5A1.5 1.5 0 0 1 6.5 4H15"/>',
    file: '<path d="M14 3H7a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V7.5z"/><path d="M14 3v4.5h4.5M9 13h6M9 17h6"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    page: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
    hash: '<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
    project: '<rect x="3.5" y="3.5" width="7" height="7"/><rect x="13.5" y="3.5" width="7" height="7"/><rect x="3.5" y="13.5" width="7" height="7"/><rect x="13.5" y="13.5" width="7" height="7"/>',
    role: '<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M9 7V4.5h6V7M3 12.5h18"/>',
    bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
    out: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    prev: '<path d="M15 6l-6 6 6 6"/>',
    next: '<path d="M9 6l6 6-6 6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    play: '<path d="M7 5l12 7-12 7z"/>'
  };
  XW.icon = function (name, cls) {
    return '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || "") + "</svg>";
  };

  /* ---- dates: "YYYY-MM" strings; end null = present */
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  XW.parseYM = function (s) {
    if (!s) { var d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1 }; }
    var p = s.split("-");
    return { y: +p[0], m: +p[1] };
  };
  XW.ymIndex = function (s) { var p = XW.parseYM(s); return p.y * 12 + (p.m - 1); };
  XW.fmtYM = function (s) { var p = XW.parseYM(s); return MONTHS[p.m - 1] + " " + p.y; };
  XW.fmtRange = function (start, end, expected) {
    var a = XW.fmtYM(start);
    var b = end ? XW.fmtYM(end) + (expected ? " (expected)" : "") : "present";
    return start === end ? a : a + " – " + b;
  };
  // Inclusive month count, so Jun–Aug is 3 months.
  XW.months = function (start, end) { return XW.ymIndex(end) - XW.ymIndex(start) + 1; };
  XW.duration = function (n) {
    var y = Math.floor(n / 12), m = n % 12, out = [];
    if (y) out.push(y + (y === 1 ? " yr" : " yrs"));
    if (m) out.push(m + (m === 1 ? " mo" : " mos"));
    return out.join(" ");
  };

  // Whole-word, case-insensitive match of a tool name inside a stack entry ("React" matches "React 19", "R" does not match "ORM").
  XW.stackRe = function (skill) {
    return new RegExp("(^|[^a-z0-9])" + String(skill).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-z0-9]|$)", "i");
  };

  /* ---- links. 404.html is served for missing URLs at any depth, so its links start at the
     site root; opened from disk (file://) the root is the folder the file sits in. */
  XW.root = page === "404" && location.protocol !== "file:" ? "/" : "";
  XW.url = function (path) { return /^([a-z][a-z0-9+.-]*:|\/|#)/i.test(path) ? path : XW.root + path; };
  XW.projectHref = function (slug) { return (page === "projects" ? "" : XW.url("projects.html")) + "#" + slug; };
  XW.homeHref = function (hash) { return (page === "home" ? "" : XW.url("index.html")) + hash; };

  /* ---- lookups keyed by data ids (no prototype, so "constructor" etc. never match) */
  var roleById = Object.create(null);
  (D.experience || []).forEach(function (r) { roleById[r.id] = r; });
  XW.role = function (id) { return (id && roleById[id]) || null; };
  // A project's own dates: its period, or its role's dates when the project is that role's work.
  XW.projectPeriod = function (p) {
    if (p.period) return p.period;
    var r = p.datesFromRole && XW.role(p.experience);
    return r ? { start: r.start, end: r.end } : null;
  };

  // Repo badge per link policy: public -> Source link, private -> lock badge, none -> nothing.
  XW.repoBadge = function (p) {
    var r = p.repo || {};
    if (r.visibility === "public" && r.url) {
      return '<a class="repo repo--public" href="' + XW.esc(r.url) + '" rel="noopener">' + XW.icon("code") +
        "<span>Source</span><span class=\"vh\"> code for " + XW.esc(p.title) + " on GitHub</span></a>";
    }
    if (r.visibility === "private") {
      return '<span class="repo repo--private">' + XW.icon("lock") + "Private repo · public soon</span>";
    }
    return "";
  };

  // Tiny markup: *text* -> <em>text</em>, everything else escaped.
  XW.rich = function (s) {
    return XW.esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>");
  };

  /* ---- live region + toast */
  var live = doc.createElement("div");
  live.className = "vh";
  live.setAttribute("aria-live", "polite");
  live.setAttribute("aria-atomic", "true");
  doc.body.appendChild(live);
  XW.announce = function (msg) {
    live.textContent = "";
    setTimeout(function () { live.textContent = msg; }, 60);
  };

  var toastEl, toastTimer;
  XW.toast = function (msg) {
    if (!toastEl) {
      toastEl = doc.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      doc.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2600);
  };

  /* ---- clipboard with fallback */
  XW.copyEmail = function () {
    var text = XW.email();
    function done(ok) {
      XW.toast(ok ? "Email copied: " + text : "Could not copy. The address is " + text);
    }
    function legacy() {
      var ta = doc.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      doc.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = doc.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove();
      done(ok);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, legacy);
    } else {
      legacy();
    }
  };

  /* ---- data binding for pre-rendered copy: <el data-bind="profile.lede"> */
  function lookup(path) {
    return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, D);
  }
  XW.bind = function (ctx) {
    XW.$$("[data-bind]", ctx).forEach(function (el) {
      var v = lookup(el.getAttribute("data-bind"));
      if (typeof v !== "string") return;
      // Compare normalized markup so identical pre-rendered copy is left untouched.
      var tpl = doc.createElement("template");
      tpl.innerHTML = XW.rich(v);
      if (el.innerHTML !== tpl.innerHTML) el.innerHTML = tpl.innerHTML;
    });
  };

  /* ---- email links: <a data-email> gets a mailto; data-email="text" also shows the address */
  function wireEmail() {
    var addr = XW.email();
    if (!addr) return;
    XW.$$("[data-email]").forEach(function (a) {
      a.setAttribute("href", "mailto:" + addr);
      if (a.getAttribute("data-email") === "text") a.textContent = addr;
    });
    XW.$$("[data-copy-email]").forEach(function (b) {
      b.addEventListener("click", XW.copyEmail);
    });
  }

  /* ---------------------------------------------------------------- theme */

  var THEME_KEY = "theme";
  var mqDark = matchMedia("(prefers-color-scheme: dark)");
  XW.themeMode = function () {
    var t = root.getAttribute("data-theme");
    return t === "light" || t === "dark" ? t : "system";
  };
  // Cycle so that the first click always changes what you see.
  function nextMode(mode) {
    var sys = mqDark.matches ? "dark" : "light";
    var other = sys === "dark" ? "light" : "dark";
    return mode === "system" ? other : mode === other ? sys : "system";
  }
  var MODE_LABEL = { system: "match system", light: "light", dark: "dark" };

  var metas = XW.$$('meta[name="theme-color"]');
  metas.forEach(function (m) { m.setAttribute("data-default", m.getAttribute("content")); });

  function syncThemeUI() {
    var mode = XW.themeMode();
    XW.$$(".theme-btn").forEach(function (b) {
      var label = "Theme: " + MODE_LABEL[mode] + ". Switch to " + MODE_LABEL[nextMode(mode)];
      b.setAttribute("aria-label", label);
      b.setAttribute("title", label);
    });
    var paper = getComputedStyle(doc.body).backgroundColor;
    metas.forEach(function (m) {
      m.setAttribute("content", mode === "system" ? m.getAttribute("data-default") : paper);
    });
  }

  XW.setTheme = function (mode) {
    if (mode === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", mode);
    XW.store.set(THEME_KEY, mode === "system" ? null : mode);
    syncThemeUI();
    XW.announce("Theme: " + MODE_LABEL[mode]);
    window.dispatchEvent(new CustomEvent("xw:theme"));
  };
  XW.cycleTheme = function () { XW.setTheme(nextMode(XW.themeMode())); };

  XW.$$(".theme-btn").forEach(function (b) { b.addEventListener("click", XW.cycleTheme); });
  var onSystemChange = function () { syncThemeUI(); window.dispatchEvent(new CustomEvent("xw:theme")); };
  if (mqDark.addEventListener) mqDark.addEventListener("change", onSystemChange);
  // Keep tabs in sync when the theme changes in another window.
  window.addEventListener("storage", function (e) {
    if (e.key !== THEME_KEY) return;
    if (e.newValue === "light" || e.newValue === "dark") root.setAttribute("data-theme", e.newValue);
    else root.removeAttribute("data-theme");
    onSystemChange();
  });

  /* ------------------------------------------------------- nav + scrollspy */

  function scrollSpy() {
    if (page !== "home" || !("IntersectionObserver" in window)) return;
    var links = XW.$$('.nav a[href^="#"]');
    var map = {};
    links.forEach(function (a) {
      var el = doc.getElementById(a.getAttribute("href").slice(1));
      if (el) map[el.id] = a;
    });
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var active = null;
      // The last section (in document order) crossing the reading line wins.
      Object.keys(map).forEach(function (id) { if (visible[id]) active = id; });
      links.forEach(function (a) {
        if (active && map[active] === a) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    Object.keys(map).forEach(function (id) { io.observe(doc.getElementById(id)); });
  }

  // In-page navigation that also moves keyboard focus to the target.
  XW.focusTarget = function (id) {
    var el = doc.getElementById(id);
    if (!el) return;
    var h = el.matches("h1,h2,h3,[tabindex]") ? el : el.querySelector("h2, h3") || el;
    if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
  };

  /* --------------------------------------------------------------- reveal */

  function reveal() {
    if (XW.reducedMotion() || !("IntersectionObserver" in window)) return;
    var els = XW.$$("[data-reveal]");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    var vh = innerHeight;
    els.forEach(function (el) {
      // Anything already on screen stays put; only content below the fold animates in.
      if (el.getBoundingClientRect().top < vh) return;
      el.classList.add("reveal");
      io.observe(el);
    });
  }

  /* ------------------------------------------------------ command palette */

  var SHORTCUT_KEY = "slash-shortcut";
  var slashOn = function () { return XW.store.get(SHORTCUT_KEY) !== "off"; };

  function paletteItems() {
    var items = [];
    var P = function (o) { items.push(o); };
    P({ group: "Pages", icon: "page", title: "Home", hint: "index.html", href: XW.url("index.html") });
    P({ group: "Pages", icon: "page", title: "Projects", hint: (D.projects || []).length + " projects", href: XW.url("projects.html") });
    P({ group: "Pages", icon: "page", title: "CV", hint: "Web version and PDF", href: XW.url("cv.html") });
    [["about", "About"], ["work", "Selected work"], ["research", "Research"], ["experience", "Experience"],
      ["education", "Education"], ["skills", "Skills"], ["contact", "Contact"]].forEach(function (s) {
      P({ group: "Sections", icon: "hash", title: s[1], hint: "Home", href: XW.homeHref("#" + s[0]) });
    });
    (D.projects || []).forEach(function (p) {
      P({
        group: "Projects", icon: "project", title: p.title, hint: p.tags.slice(0, 2).join(" · "),
        keys: [p.tagline, p.tags.join(" "), p.stack.join(" "), p.subtitle || ""].join(" "),
        href: XW.projectHref(p.slug)
      });
    });
    (D.experience || []).forEach(function (r) {
      P({
        group: "Experience", icon: "role", title: r.role + " · " + r.org, hint: XW.fmtRange(r.start, r.end),
        keys: [r.project || "", r.location].join(" "), href: XW.homeHref("#exp-" + r.id)
      });
    });
    var mode = XW.themeMode();
    P({ group: "Actions", icon: "theme", title: "Switch to " + nextMode(mode).replace("system", "the system") + " theme", hint: "Now: " + MODE_LABEL[mode], keys: "dark light system mode toggle", run: XW.cycleTheme });
    P({ group: "Actions", icon: "copy", title: "Copy email address", hint: XW.email(), keys: "contact mail", run: XW.copyEmail });
    P({ group: "Actions", icon: "file", title: "Open resume (PDF)", hint: "resume.pdf", keys: "cv download", href: XW.url(D.links.resume), newTab: true });
    P({ group: "Actions", icon: "out", title: "GitHub", hint: "github.com/emoryPW", keys: "code source", href: D.links.github, newTab: true });
    P({ group: "Actions", icon: "out", title: "LinkedIn", hint: "in/xipu-wang", keys: "profile", href: D.links.linkedin, newTab: true });
    P({
      group: "Actions", icon: "bolt", title: slashOn() ? "Turn off the / shortcut" : "Turn on the / shortcut",
      hint: "Cmd/Ctrl+K always works", keys: "keyboard slash",
      run: function () {
        var on = slashOn();
        XW.store.set(SHORTCUT_KEY, on ? "off" : null);
        XW.toast(on ? "The / shortcut is off" : "The / shortcut is on");
      }
    });
    return items;
  }

  // Fuzzy subsequence score; rewards word starts and consecutive runs.
  function fuzzy(q, text) {
    var t = text.toLowerCase(), pos = [], score = 0, ti = 0, prev = -2;
    var sub = t.indexOf(q);
    if (sub >= 0) {
      for (var k = 0; k < q.length; k++) pos.push(sub + k);
      return { score: 100 - sub + (sub === 0 || /\W/.test(t[sub - 1]) ? 40 : 0), pos: pos, sub: true };
    }
    for (var i = 0; i < q.length; i++) {
      var c = q[i];
      if (c === " ") continue;
      var j = t.indexOf(c, ti);
      if (j < 0) return null;
      var s = 1;
      if (j === prev + 1) s += 4;
      if (j === 0 || /[\s\-/.(·]/.test(t[j - 1])) s += 6;
      s -= Math.min(j - ti, 12) * 0.25;
      score += s; pos.push(j); prev = j; ti = j + 1;
    }
    // Scattered letters are noise: keep only runs and word-start matches.
    return score >= q.replace(/ /g, "").length * 2.5 ? { score: score, pos: pos } : null;
  }

  function highlight(text, pos) {
    if (!pos || !pos.length) return XW.esc(text);
    var set = {}, out = "";
    pos.forEach(function (p) { set[p] = 1; });
    for (var i = 0; i < text.length; i++) {
      var ch = XW.esc(text[i]);
      out += set[i] ? "<b>" + ch + "</b>" : ch;
    }
    return out.replace(/<\/b><b>/g, "");
  }

  var pal = null;
  function buildPalette() {
    var d = doc.createElement("dialog");
    d.className = "palette";
    d.setAttribute("aria-label", "Command palette");
    d.innerHTML =
      '<div class="palette__field">' + XW.icon("search") +
      '<label class="vh" for="pal-input">Search pages, projects, experience and actions</label>' +
      '<input id="pal-input" type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Search pages, projects, actions…">' +
      '<kbd aria-hidden="true">esc</kbd></div>' +
      '<div class="palette__list" id="pal-list" role="listbox" aria-label="Results"></div>' +
      '<div class="palette__foot mono" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>enter</kbd> open</span><span><kbd>esc</kbd> close</span></div>';
    doc.body.appendChild(d);

    var input = d.querySelector("input");
    var list = d.querySelector(".palette__list");
    var results = [], active = 0, opener = null;

    function render() {
      var q = input.value.trim().toLowerCase();
      var all = paletteItems();
      if (!q) {
        results = all;
      } else {
        results = all.map(function (it) {
          var m = fuzzy(q, it.title);
          var k = fuzzy(q, (it.keys || "") + " " + (it.hint || "") + " " + it.group);
          var s = m ? m.score + 20 : k && k.sub ? k.score * 0.5 : null;
          return s == null ? null : { it: it, s: s, pos: m ? m.pos : null };
        }).filter(Boolean).sort(function (a, b) { return b.s - a.s; }).slice(0, 40).map(function (r) {
          r.it._pos = r.pos; return r.it;
        });
      }
      active = Math.min(active, Math.max(results.length - 1, 0));
      if (!results.length) {
        list.innerHTML = '<p class="palette__empty">No matches. Try “map”, “React” or “resume”.</p>';
        input.removeAttribute("aria-activedescendant");
        return;
      }
      var html = "", group = null, gi = 0;
      results.forEach(function (it, i) {
        if (!q && it.group !== group) {
          if (group !== null) html += "</div>";
          group = it.group; gi++;
          html += '<div role="group" aria-labelledby="pal-g' + gi + '"><div class="palette__group" id="pal-g' + gi + '" role="presentation">' + XW.esc(group) + "</div>";
        }
        html += '<div class="palette__opt" role="option" id="pal-o' + i + '" data-i="' + i + '" aria-selected="' + (i === active) + '">' +
          '<span class="k">' + XW.icon(it.icon) + "</span>" +
          '<span class="t">' + highlight(it.title, q ? it._pos : null) + (q ? '<span class="vh">, ' + XW.esc(it.group) + "</span>" : "") + "</span>" +
          (it.hint ? '<span class="d">' + XW.esc(q ? it.group : it.hint) + "</span>" : q ? '<span class="d">' + XW.esc(it.group) + "</span>" : "") +
          "</div>";
      });
      if (!q) html += "</div>";
      list.innerHTML = html;
      setActive(active, true);
    }

    function setActive(i, noScroll) {
      if (!results.length) return;
      active = (i + results.length) % results.length;
      XW.$$('[role="option"]', list).forEach(function (o) {
        o.setAttribute("aria-selected", String(+o.getAttribute("data-i") === active));
      });
      var el = doc.getElementById("pal-o" + active);
      input.setAttribute("aria-activedescendant", "pal-o" + active);
      if (el && !noScroll) el.scrollIntoView({ block: "nearest" });
    }

    function run(it) {
      if (!it) return;
      if (it.run) {
        close(true);
        it.run();
        return;
      }
      if (it.newTab) {
        close(true);
        window.open(it.href, "_blank", "noopener");
        return;
      }
      close(false);
      var hashAt = it.href.indexOf("#");
      if (hashAt === 0) {
        // Same-page target: update the hash (fires hashchange) and move focus there.
        var id = it.href.slice(1);
        if (location.hash === it.href) window.dispatchEvent(new HashChangeEvent("hashchange"));
        else location.hash = id;
        if (page === "home") XW.focusTarget(id);
      } else {
        location.href = it.href;
      }
    }

    function close(restore) {
      if (!d.open) return;
      d.close();
      if (restore && opener && opener.focus) opener.focus();
    }

    input.addEventListener("input", function () { active = 0; render(); list.scrollTop = 0; });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
      else if (e.key === "Enter") { e.preventDefault(); run(results[active]); }
    });
    list.addEventListener("mousemove", function (e) {
      var o = e.target.closest('[role="option"]');
      if (o && +o.getAttribute("data-i") !== active) setActive(+o.getAttribute("data-i"), true);
    });
    list.addEventListener("click", function (e) {
      var o = e.target.closest('[role="option"]');
      if (o) run(results[+o.getAttribute("data-i")]);
    });
    // Esc (native cancel) and backdrop clicks close and return focus.
    d.addEventListener("cancel", function (e) { e.preventDefault(); close(true); });
    d.addEventListener("click", function (e) { if (e.target === d) close(true); });

    return {
      open: function () {
        if (d.open) { input.select(); return; }
        opener = doc.activeElement;
        input.value = "";
        active = 0;
        render();
        d.showModal();
        input.focus();
      }
    };
  }

  XW.openPalette = function () {
    if (!pal) pal = buildPalette();
    pal.open();
  };

  function isTyping(el) {
    return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  }
  doc.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      XW.openPalette();
    } else if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && slashOn() && !isTyping(doc.activeElement)) {
      e.preventDefault();
      XW.openPalette();
    }
  });
  XW.$$(".palette-btn").forEach(function (b) { b.addEventListener("click", XW.openPalette); });

  // Platform-appropriate shortcut labels.
  var MOD = XW.isMac ? "⌘K" : "Ctrl K";
  XW.$$("[data-kbd-mod]").forEach(function (k) { k.textContent = MOD; });
  // The accessible name matches the visible label ("Search" + shortcut).
  XW.$$(".palette-btn").forEach(function (b) { b.setAttribute("aria-label", "Search " + MOD); });

  /* ----------------------------------------------------------------- boot */
  // 404.html links from the site root ("/projects.html"). Opened from disk, "/" is the
  // filesystem root, so point those links at the files next to this page instead.
  if (page === "404" && location.protocol === "file:") {
    XW.$$('a[href^="/"]').forEach(function (a) {
      a.setAttribute("href", a.getAttribute("href").replace(/^\/(#|$)/, "index.html$1").replace(/^\//, ""));
    });
  }
  XW.bind();
  wireEmail();
  syncThemeUI();
  scrollSpy();
  // Page scripts run after this file; reveal once they have rendered.
  doc.addEventListener("DOMContentLoaded", function () { reveal(); });
})();
