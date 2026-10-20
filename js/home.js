/*
 * home.js — renders the home page sections from SITE_DATA:
 * "now" strip, facts, featured work, research, experience timeline,
 * education and skills.
 */
(function () {
  "use strict";
  var D = window.SITE_DATA, XW = window.XW;
  if (!D || !XW) return;
  var esc = XW.esc, $ = XW.$;

  var bySlug = Object.create(null);
  D.projects.forEach(function (p) { bySlug[p.slug] = p; });

  function list(items, sep, last) {
    if (items.length < 2) return items.join("");
    return items.slice(0, -1).join(sep) + last + items[items.length - 1];
  }

  /* ---- "Now" strip: current program + projects marked Active */
  function renderNow() {
    var el = $("[data-render-now]");
    if (!el) return;
    var active = D.projects.filter(function (p) { return p.status === "Active"; }).map(function (p) {
      return '<a href="' + XW.projectHref(p.slug) + '">' + esc(p.title) + "</a>";
    });
    var html = esc(D.profile.now) + (active.length ? " · Building " + list(active, ", ", " and ") : "");
    if (el.innerHTML !== html) el.innerHTML = html;
  }

  /* ---- About facts */
  function renderFacts() {
    var el = $("#facts");
    if (!el) return;
    var ms = D.education[0], bs = D.education[1];
    var rows = [
      ["Based in", esc(D.profile.location)],
      ["Studying", esc(ms.school) + " · " + esc(ms.degree) + ' <span class="muted">' + esc(XW.fmtRange(ms.start, ms.end, ms.expected)) + "</span>"],
      ["Previously", esc(bs.school) + " · " + esc(bs.degree) + ' <span class="muted">' + esc(XW.fmtRange(bs.start, bs.end)) + "</span>"],
      ["Open to", esc(D.profile.seeking.replace(/^Open to /, "").replace(/\.$/, ""))]
    ];
    el.innerHTML = rows.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join("");
  }

  /* ---- Featured work */
  function renderWork() {
    var el = $("#work-list");
    if (!el) return;
    el.innerHTML = D.projects.filter(function (p) { return p.group === "featured"; }).map(function (p) {
      var nums = (p.numbers || []).map(function (n) {
        return "<li><b>" + esc(n.value) + "</b><span>" + esc(n.label) + "</span></li>";
      }).join("");
      return '<li class="work__item" data-reveal>' +
        '<div class="viz" aria-hidden="true">' + XW.viz(p.slug) + "</div>" +
        "<div>" +
        '<ul class="tags" aria-label="Tags">' + p.tags.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
        '<h3 class="work__title"><a href="' + XW.projectHref(p.slug) + '">' + esc(p.title) + "</a></h3>" +
        '<p class="work__tagline">' + esc(p.tagline) + "</p>" +
        // Columns follow the count, so four figures sit 2 x 2 instead of 3 + 1.
        (nums ? '<ul class="work__nums" style="--cols:' + (p.numbers.length === 4 ? 2 : Math.min(p.numbers.length, 3)) + '">' + nums + "</ul>" : "") +
        (p.numbersNote ? '<p class="work__note">' + esc(p.numbersNote) + "</p>" : "") +
        '<div class="work__foot"><span class="arrow-link" aria-hidden="true">Case study' + XW.icon("arrow") + "</span>" + XW.repoBadge(p) + "</div>" +
        "</div></li>";
    }).join("");
    XW.$$("[data-project-count]").forEach(function (n) { n.textContent = String(D.projects.length); });
  }

  /* ---- Research highlights */
  function renderResearch() {
    var el = $("#research-list");
    if (!el) return;
    el.innerHTML = D.projects.filter(function (p) { return p.group === "research"; }).map(function (p) {
      // Organisation, plus dates only when they are the project's own (supervisors stay on the role).
      var r = XW.role(p.experience) || {}, per = XW.projectPeriod(p);
      var ctx = [r.org, per ? XW.fmtRange(per.start, per.end) : ""].filter(Boolean).map(esc).join(" · ");
      return '<li data-reveal><a href="' + XW.projectHref(p.slug) + '">' +
        '<div class="viz" aria-hidden="true">' + XW.viz(p.slug) + "</div>" +
        "<div><h3>" + esc(p.title) + "</h3><p>" + esc(p.tagline) + "</p>" +
        (ctx ? '<p class="ctx mono">' + ctx + "</p>" : "") + "</div></a></li>";
    }).join("");
  }

  /* ---- Experience timeline: filter, disclosure, durations, mini time bars */
  function renderTimeline() {
    var el = $("#timeline");
    if (!el) return;
    var lo = Math.min.apply(null, D.experience.map(function (r) { return XW.ymIndex(r.start); }));
    var hi = XW.ymIndex(null);
    var span = hi - lo + 1;
    var pct = function (i) { return ((i - lo) / span) * 100; };

    var axis = "";
    for (var y = Math.floor(lo / 12) + 1; y * 12 <= hi; y++) {
      axis += '<span style="left:' + pct(y * 12).toFixed(2) + '%">' + y + "</span>";
    }
    var axisRow = $("#timeline-axis");
    if (axisRow) axisRow.innerHTML = axis;

    el.innerHTML = D.experience.map(function (r, idx) {
      var months = XW.months(r.start, r.end);
      var left = pct(XW.ymIndex(r.start)), width = (months / span) * 100;
      var related = (r.projects || []).map(function (s) {
        return bySlug[s] ? '<a href="' + XW.projectHref(s) + '">' + esc(bySlug[s].title) + "</a>" : "";
      }).filter(Boolean);
      var open = idx === 0;
      var sub = [r.org, r.project, r.location].filter(Boolean).map(esc).join(" · ");
      return '<li class="role" id="exp-' + r.id + '" data-kind="' + r.kind + '">' +
        "<h3>" +
        '<button class="role__btn" type="button" aria-expanded="' + open + '" aria-controls="exp-' + r.id + '-panel">' +
        '<span class="role__when mono"><span>' + esc(XW.fmtRange(r.start, r.end)) + "</span><span>" + esc(XW.duration(months)) + "</span></span>" +
        '<span class="role__main"><span class="role__title">' + esc(r.role) + '</span><span class="role__org">' + sub + "</span></span>" +
        '<span class="role__track" aria-hidden="true"><span class="role__bar" style="left:' + left.toFixed(2) + "%;width:" + width.toFixed(2) + '%"></span></span>' +
        '<span class="role__chev" aria-hidden="true">' + XW.icon("plus") + "</span>" +
        "</button></h3>" +
        '<div class="role__panel" id="exp-' + r.id + '-panel"' + (open ? "" : " hidden") + ">" +
        "<ul>" + r.bullets.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("") + "</ul>" +
        (r.with || related.length
          ? '<p class="role__extra mono">' + (r.with ? "<span>With " + esc(r.with) + "</span>" : "") +
            (related.length ? "<span>Related: " + related.join(", ") + "</span>" : "") + "</p>"
          : "") +
        "</div></li>";
    }).join("");

    function setOpen(li, on) {
      var b = li.querySelector(".role__btn");
      b.setAttribute("aria-expanded", String(on));
      li.querySelector(".role__panel").hidden = !on;
    }
    el.addEventListener("click", function (e) {
      var b = e.target.closest(".role__btn");
      if (!b) return;
      setOpen(b.closest(".role"), b.getAttribute("aria-expanded") !== "true");
      syncAll();
    });

    // Expand / collapse all visible roles
    var allBtn = $("#timeline-all");
    function visibleRoles() { return XW.$$(".role", el).filter(function (li) { return !li.hidden; }); }
    function syncAll() {
      if (!allBtn) return;
      var anyClosed = visibleRoles().some(function (li) { return li.querySelector(".role__panel").hidden; });
      allBtn.textContent = anyClosed ? "Expand all" : "Collapse all";
      allBtn.setAttribute("aria-expanded", String(!anyClosed));
    }
    if (allBtn) {
      allBtn.addEventListener("click", function () {
        var expand = allBtn.textContent === "Expand all";
        visibleRoles().forEach(function (li) { setOpen(li, expand); });
        syncAll();
      });
    }

    // Research / internship filter
    var filters = XW.$$("[data-kind-filter]");
    var count = function (k) { return D.experience.filter(function (r) { return !k || r.kind === k; }).length; };
    filters.forEach(function (b) {
      var k = b.getAttribute("data-kind-filter");
      var n = b.querySelector(".n");
      if (n) n.textContent = count(k);
      b.addEventListener("click", function () {
        filters.forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        XW.$$(".role", el).forEach(function (li) { li.hidden = !!k && li.getAttribute("data-kind") !== k; });
        syncAll();
        XW.announce("Showing " + count(k) + " " + (k ? (k === "research" ? "research roles" : "internships") : "roles"));
      });
    });
    syncAll();

    // Deep links like #exp-qax expand and reveal a role.
    function fromHash() {
      var m = /^#exp-(.+)$/.exec(location.hash);
      var li = m && document.getElementById("exp-" + m[1]);
      if (!li) return;
      if (li.hidden && filters[0]) filters[0].click();
      setOpen(li, true);
      syncAll();
      li.scrollIntoView({ block: "start", behavior: XW.reducedMotion() ? "auto" : "smooth" });
    }
    window.addEventListener("hashchange", fromHash);
    fromHash();
  }

  /* ---- Education */
  function renderEducation() {
    var el = $("#edu-list");
    if (el) {
      el.innerHTML = D.education.map(function (e) {
        return "<li><div><h3>" + esc(e.school) + '</h3><p class="deg">' + esc(e.degree) + "</p>" +
          (e.notes.length ? '<ul class="notes">' + e.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" : "") +
          '</div><p class="when mono">' + esc(XW.fmtRange(e.start, e.end, e.expected)) + "<br>" + esc(e.location) + "</p></li>";
      }).join("");
    }
    var c = $("#courses");
    if (c) c.innerHTML = D.courses.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
  }

  /* ---- Skills: each tool links to the projects that use it */
  function renderSkills() {
    var el = $("#skills-list");
    if (!el) return;
    function items(arr) {
      return arr.map(function (s) {
        var re = XW.stackRe(s);
        var n = D.projects.filter(function (p) { return p.stack.some(function (x) { return re.test(x); }); }).length;
        if (!n) return "<li>" + esc(s) + "</li>";
        return '<li><a href="projects.html?stack=' + encodeURIComponent(s) + '">' + esc(s) +
          '</a><sup aria-hidden="true">' + n + '</sup><span class="vh"> (' + n + (n === 1 ? " project" : " projects") + ")</span></li>";
      }).join("");
    }
    var groups = [
      ["Languages", D.skills.languages],
      ["Frameworks & tools", D.skills.tools],
      ["Also used in projects", D.skills.alsoUsed]
    ];
    el.innerHTML = groups.map(function (g) {
      return "<div><h3>" + esc(g[0]) + '</h3><ul class="inline-list">' + items(g[1]) + "</ul></div>";
    }).join("") +
      "<div><h3>Spoken</h3><ul class=\"inline-list\">" + D.profile.languages.map(function (l) {
        return "<li>" + esc(l.name) + ' <span class="muted">' + esc(l.level) + "</span></li>";
      }).join("") + "</ul></div>";
  }

  renderNow();
  renderFacts();
  renderWork();
  renderResearch();
  renderTimeline();
  renderEducation();
  renderSkills();
})();
