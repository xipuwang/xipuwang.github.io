/*
 * cv.js — renders the web CV from SITE_DATA and wires the Web / PDF tabs.
 * The PDF is only fetched when its tab is opened, and the tab is hidden
 * where the browser has no inline PDF viewer (most phones).
 */
(function () {
  "use strict";
  var D = window.SITE_DATA, XW = window.XW;
  var doc = XW && XW.$("#cv-doc");
  if (!D || !doc) return;
  var esc = XW.esc;

  function item(top, when, sub, where, bullets) {
    return '<div class="cv-item"><div class="cv-item__top"><b>' + top + '</b><span class="when">' + esc(when) + "</span></div>" +
      (sub || where ? '<div class="cv-item__sub"><span>' + sub + '</span><span class="where">' + esc(where || "") + "</span></div>" : "") +
      (bullets && bullets.length ? "<ul>" + bullets.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("") + "</ul>" : "") +
      "</div>";
  }
  function section(title, inner) { return "<section><h3>" + esc(title) + "</h3>" + inner + "</section>"; }
  function host(url) { return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""); }

  var edu = D.education.map(function (e) {
    var notes = e.notes.slice();
    if (e.school === "Emory University") notes.push("Relevant courses: " + D.courses.join(", "));
    return item(esc(e.school), XW.fmtRange(e.start, e.end, e.expected), "<i>" + esc(e.degree) + "</i>", e.location, notes);
  }).join("");

  function roles(kind) {
    return D.experience.filter(function (r) { return r.kind === kind; }).map(function (r) {
      // Research: project first, then role; internships: role first, then employer.
      var top = esc(kind === "research" ? r.project : r.role);
      var sub = "<i>" + (kind === "research" ? esc(r.role) + " · " : "") + esc(r.org) + (r.with ? ", with " + esc(r.with) : "") + "</i>";
      return item(top, XW.fmtRange(r.start, r.end), sub, r.location, r.bullets);
    }).join("");
  }

  var projects = D.projects.filter(function (p) { return p.cv; }).map(function (p) {
    var when = p.period ? XW.fmtRange(p.period.start, p.period.end) : "";
    return item(esc(p.title) + ' <span class="muted">· ' + esc(p.stack.slice(0, 4).join(", ")) + "</span>", when, "", "",
      [p.tagline].concat((p.highlights || []).slice(0, 2)));
  }).join("");

  var skills = '<dl class="cv-kv">' + [
    ["Languages", D.skills.languages.join(", ")],
    ["Frameworks & tools", D.skills.tools.join(", ")],
    ["Also used", D.skills.alsoUsed.join(", ")],
    ["Spoken", D.profile.languages.map(function (l) { return l.name + " (" + l.level + ")"; }).join(", ")]
  ].map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>";

  var email = XW.email();
  doc.innerHTML =
    "<header><h2>" + esc(D.profile.name) + "</h2>" +
    '<p class="contact">' +
    '<a href="mailto:' + esc(email) + '">' + esc(email) + "</a>" +
    "<span>" + esc(D.profile.location) + "</span>" +
    '<a href="' + esc(D.links.linkedin) + '">' + esc(host(D.links.linkedin)) + "</a>" +
    '<a href="' + esc(D.links.github) + '">' + esc(host(D.links.github)) + "</a>" +
    '<a href="' + esc(D.site) + '">' + esc(host(D.site)) + "</a></p></header>" +
    section("Education", edu) +
    section("Research experience", roles("research")) +
    section("Professional experience", roles("internship")) +
    section("Projects", projects) +
    section("Tools & languages", skills);

  /* ---- tabs ------------------------------------------------------------- */
  var tabs = XW.$$('[role="tab"]');
  var pdfTab = XW.$('[role="tab"][data-tab="pdf"]');
  var pdfPanel = XW.$('[data-panel="pdf"]');
  if (navigator.pdfViewerEnabled === false && pdfTab) {
    pdfTab.hidden = true;
  }
  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      XW.$('[data-panel="' + t.getAttribute("data-tab") + '"]').hidden = !on;
    });
    if (focus) tab.focus();
    if (tab === pdfTab && pdfPanel && !pdfPanel.querySelector("object")) {
      pdfPanel.innerHTML =
        '<div class="cv-pdf"><object data="' + esc(D.links.resume) + '#view=FitH" type="application/pdf" aria-label="Resume, PDF">' +
        '<div class="fallback"><p>This browser cannot show the PDF inline.</p><a class="btn btn--primary" href="' + esc(D.links.resume) + '" download>' + XW.icon("download") + "Download PDF</a></div></object></div>";
    }
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { select(t, false); });
    t.addEventListener("keydown", function (e) {
      var vis = tabs.filter(function (x) { return !x.hidden; });
      var at = vis.indexOf(t), next = null;
      if (e.key === "ArrowRight") next = vis[(at + 1) % vis.length];
      else if (e.key === "ArrowLeft") next = vis[(at - 1 + vis.length) % vis.length];
      else if (e.key === "Home") next = vis[0];
      else if (e.key === "End") next = vis[vis.length - 1];
      if (next) { e.preventDefault(); select(next, true); }
    });
  });

  XW.$$("[data-print]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (tabs[0]) select(tabs[0], false);
      window.print();
    });
  });
})();
