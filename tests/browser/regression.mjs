#!/usr/bin/env node
/*
 * Browser regression checks for the static site (Playwright + Chromium).
 *
 *   cd tests/browser && npm ci && npm test            # working tree
 *   npm test -- --index                               # exactly what would be committed
 *
 * Covers every page (and the 404 at two depths) at desktop and mobile width, light and dark,
 * with JavaScript on and off: status codes, console errors, failed requests, overflow, styles,
 * fonts and theme. Then navigation, theme toggle, resume links/download, project drawers and
 * hash aliases, the CV tabs, email links, no-JS fallbacks, favicons, and that served files name
 * no private GitHub repo. Full-page screenshots go to tests/browser/.output/shots.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { siteRoot, serve, launch, reporter, settleScroll, PAGES, VIEWPORTS, OUT } from "./lib.mjs";

const ROOT = siteRoot();
const SHOTS = path.join(OUT, "shots"); fs.rmSync(SHOTS, { recursive: true, force: true }); fs.mkdirSync(SHOTS, { recursive: true });
const server = await serve(ROOT);
const BASE = server.base;
const { expect, finish } = reporter();

const browser = await launch();

for (const js of [true, false]) for (const scheme of ["light", "dark"]) for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme, javaScriptEnabled: js, isMobile: vpName === "mobile", hasTouch: vpName === "mobile", deviceScaleFactor: 1 });
  for (const url of PAGES) {
    const page = await ctx.newPage(); page.setDefaultTimeout(20000);
    const errs = []; const bad = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error" && !(m.location().url === BASE + url && /status of 404/.test(m.text()))) errs.push(m.text() + " @ " + m.location().url); }); // the 404 page's own status is expected
    page.on("response", (r) => { if (r.status() >= 400 && r.request().resourceType() !== "document") bad.push(`${r.status()} ${r.url()}`); });
    page.on("requestfailed", (r) => bad.push(`failed ${r.url()} ${r.failure()?.errorText}`));
    const resp = await page.goto(BASE + url, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const tag = `${js ? "js" : "nojs"}/${scheme}/${vpName} ${url}`;
    const isMissing = url.includes("missing");
    expect(resp.status() === (isMissing ? 404 : 200), `${tag} status`, String(resp.status()));
    // Scroll through so reveal-on-scroll content renders, then measure.
    if (js) await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 60)); } await new Promise((r) => setTimeout(r, 300)); window.scrollTo({ top: 0, behavior: "instant" }); });
    await page.waitForTimeout(1200); // reveal transition is 0.6s
    const m = await page.evaluate(() => {
      const de = document.documentElement, cs = getComputedStyle(document.body);
      const hidden = [...document.querySelectorAll(".reveal")].filter((e) => getComputedStyle(e).opacity === "0").length;
      return { sw: de.scrollWidth, cw: de.clientWidth, bg: cs.backgroundColor, font: cs.fontFamily, h1: !!document.querySelector("h1"),
        text: document.body.innerText.length, hiddenReveal: hidden, theme: de.getAttribute("data-theme"),
        fontsOk: [...document.fonts].every((f) => f.status !== "error") };
    });
    expect(m.sw <= m.cw, `${tag} no horizontal overflow`, `${m.sw} vs ${m.cw}`);
    expect(errs.length === 0, `${tag} no console/page errors`, errs.join(" | "));
    expect(bad.length === 0, `${tag} no failed subresources`, bad.join(" | "));
    expect(m.bg !== "rgba(0, 0, 0, 0)" && !/Times/.test(m.font), `${tag} stylesheet applied`, `${m.bg} ${m.font}`);
    expect(m.h1 && m.text > 200, `${tag} has content`, `h1=${m.h1} chars=${m.text}`);
    expect(m.hiddenReveal === 0, `${tag} no content stuck invisible`, String(m.hiddenReveal));
    expect(m.fontsOk, `${tag} fonts load`, "");
    const dark = await page.evaluate(() => { const c = getComputedStyle(document.body).backgroundColor.match(/\d+/g).map(Number); return (c[0] + c[1] + c[2]) / 3 < 128; });
    expect(dark === (scheme === "dark"), `${tag} follows ${scheme} scheme`, "");
    if (isMissing) {
      const robots = await page.getAttribute('meta[name="robots"]', "content");
      expect(robots === "noindex", `${tag} 404 noindex`, robots);
      for (const a of await page.$$eval("main a[href]", (as) => as.map((a) => a.href))) {
        const r = await page.request.get(a); expect(r.status() === 200, `${tag} 404 link ${a}`, String(r.status()));
      }
    }
    const name = `${js ? "js" : "nojs"}-${scheme}-${vpName}-${url.replace(/\W+/g, "_") || "home"}.png`;
    await page.screenshot({ path: path.join(SHOTS, name), fullPage: true });
    await page.close();
  }
  await ctx.close();
}

/* ---- every internal link on every page returns 200 */
{
  const ctx = await browser.newContext(); const page = await ctx.newPage(); const seen = new Set();
  for (const url of ["/", "/projects.html", "/cv.html", "/missing"]) {
    await page.goto(BASE + url, { waitUntil: "networkidle" });
    for (const href of await page.$$eval("a[href]", (as) => as.map((a) => a.href))) {
      const u = new URL(href); if (u.origin !== BASE) continue; u.hash = ""; if (u.pathname === url) continue; if (seen.has(u.href)) continue; seen.add(u.href);
      const r = await page.request.get(u.href); expect(r.status() === 200, `link ${u.pathname} (from ${url})`, String(r.status()));
    }
  }
  expect(seen.size > 5, "internal links crawled", `${seen.size} unique`);
  await ctx.close();
}

/* ---- JS behaviour */
{
  const ctx = await browser.newContext({ viewport: VIEWPORTS.desktop, acceptDownloads: true }); const page = await ctx.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(String(e)));
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  // nav anchors
  for (const id of ["work", "experience", "contact"]) {
    await page.click(`.nav a[href="#${id}"]`);
    await settleScroll(page);
    const r = await page.evaluate((id) => ({ top: document.getElementById(id).getBoundingClientRect().top, atBottom: Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2 }), id);
    expect(Math.abs(r.top) < 200 || (r.top > 0 && r.atBottom), `nav #${id} scrolls to section`, JSON.stringify(r));
  }
  // email built at runtime
  const addr = await page.textContent(".contact__addr.needs-js");
  const href = await page.getAttribute("a[data-email]:not(.contact__addr)", "href");
  expect(addr === "philipwang@uchicago.edu" && href === "mailto:philipwang@uchicago.edu", "JS email link", `${addr} ${href}`);
  // theme toggle cycles and persists
  const before = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  const modes = [];
  for (let i = 0; i < 3; i++) { await page.click(".theme-btn"); modes.push(await page.evaluate(() => document.documentElement.getAttribute("data-theme") || "system")); }
  expect(new Set(modes).size === 3, "theme toggle cycles light/dark/system", `${before} -> ${modes.join(",")}`);
  await page.click(".theme-btn"); const chosen = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  await page.reload({ waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.getAttribute("data-theme")) === chosen, "theme persists across reload", chosen);
  // resume downloads (all buttons)
  const resumeLinks = await page.$$eval('a[href$="resume.pdf"]', (as) => as.map((a) => ({ d: a.getAttribute("download"), v: a.offsetParent !== null })));
  expect(resumeLinks.length > 0, "home resume links present", JSON.stringify(resumeLinks));
  const pdf = await page.request.get(BASE + "/resume.pdf");
  const body = await pdf.body();
  expect(pdf.status() === 200 && body.subarray(0, 5).toString() === "%PDF-" && body.length === fs.statSync(path.join(ROOT, "resume.pdf")).size, "resume.pdf served intact", `${pdf.status()} ${body.length}`);
  // home links open the PDF in the browser
  const [nav] = await Promise.all([page.waitForResponse((r) => r.url().endsWith("/resume.pdf")), page.locator('a[href$="resume.pdf"]:visible').first().click()]);
  expect(nav.status() === 200 && (nav.headers()["content-type"] || "").includes("pdf"), "home resume link opens PDF", `${nav.status()} ${nav.headers()["content-type"]}`);
  // cv.html download button saves a file
  await page.goto(BASE + "/cv.html", { waitUntil: "networkidle" });
  const btn = page.locator('a[href$="resume.pdf"][download]:visible').first();
  if (await btn.count()) {
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 10000 }), btn.click()]);
    const saved = await dl.path();
    expect(dl.suggestedFilename() === "XiPu_Wang_Resume.pdf" && fs.statSync(saved).size === fs.statSync(path.join(ROOT, "resume.pdf")).size, "cv resume download saves full PDF", dl.suggestedFilename());
  } else expect(false, "cv resume download saves full PDF", "no visible download button");
  // projects explorer: slug + alias hashes, atlas count
  await page.goto(BASE + "/projects.html#chicago-atlas", { waitUntil: "networkidle" }); await page.waitForTimeout(600);
  const dr = await page.evaluate(() => { const d = document.querySelector(".drawer"); return { open: d && (d.open || d.hasAttribute("open")), text: d ? d.innerText : "" }; });
  expect(dr.open && dr.text.includes("Chicago Vehicle Atlas"), "projects.html#chicago-atlas opens drawer", "");
  expect(dr.text.includes("447k+") && !/448k/.test(dr.text), "atlas shows 447k+", dr.text.match(/\d+k\+?/g)?.join(","));
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  expect(!(await page.evaluate(() => document.querySelector(".drawer").open)), "Esc closes drawer", "");
  for (const [alias, title] of [["lihtc", "LIHTC Scoring Replication"], ["mimic", "Off-label"], ["displacement", "Atlanta Displacement"], ["traffic", "Traffic Safety"]]) {
    await page.goto(BASE + "/projects.html#" + alias, { waitUntil: "networkidle" }); await page.waitForTimeout(500);
    const t = await page.evaluate(() => document.querySelector(".drawer")?.open ? document.querySelector(".drawer").innerText : "");
    expect(t.includes(title), `alias #${alias} opens ${title}`, "");
  }
  // every project card opens a drawer
  await page.goto(BASE + "/projects.html", { waitUntil: "networkidle" });
  const slugs = await page.evaluate(() => window.SITE_DATA.projects.map((p) => p.slug));
  for (const s of slugs) {
    await page.evaluate((s) => { location.hash = s; }, s); await page.waitForTimeout(350);
    const ok = await page.evaluate(() => document.querySelector(".drawer")?.open);
    expect(ok, `drawer #${s}`, "");
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  }
  // home project links reach projects page drawers
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const homeProj = await page.$$eval('a[href*="projects.html#"]', (as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
  for (const h of homeProj) {
    await page.goto(BASE + "/" + h, { waitUntil: "networkidle" }); await page.waitForTimeout(450);
    expect(await page.evaluate(() => document.querySelector(".drawer")?.open), `home link ${h} opens drawer`, "");
  }
  // CV web/pdf tabs
  await page.goto(BASE + "/cv.html", { waitUntil: "networkidle" });
  expect((await page.evaluate(() => document.body.innerText)).includes("philipwang@uchicago.edu"), "cv shows email (JS)", "");
  const tabs = await page.$$eval('[role="tab"]', (ts) => ts.map((t) => t.textContent.trim()));
  expect(tabs.length >= 2, "cv tabs present", tabs.join("|"));
  if (tabs.length >= 2) {
    await page.locator('[role="tab"]').nth(1).click(); await page.waitForTimeout(300);
    const obj = await page.evaluate(() => { const o = document.querySelector('object[data*="resume.pdf"], iframe[src$="resume.pdf"], embed[src$="resume.pdf"]'); return o ? o.offsetParent !== null || o.getBoundingClientRect().height > 0 : false; });
    expect(obj, "cv PDF tab shows embedded resume", "");
  }
  expect(errs.length === 0, "no page errors in JS flows", errs.join(" | "));
  await ctx.close();
}

/* ---- no-JS email and fallbacks */
{
  const ctx = await browser.newContext({ javaScriptEnabled: false }); const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const a = await page.$$eval("a.contact__addr", (as) => as.filter((a) => a.offsetParent !== null).map((a) => [a.textContent, a.href]));
  expect(a.length === 1 && a[0][0] === "philipwang@uchicago.edu" && a[0][1] === "mailto:philipwang@uchicago.edu", "no-JS home email is readable and clickable", JSON.stringify(a));
  const work = await page.$$eval('a[href^="projects.html#"]', (as) => as.filter((a) => a.offsetParent !== null).length);
  expect(work >= 9, "no-JS home lists project links", String(work));
  await page.goto(BASE + "/cv.html", { waitUntil: "networkidle" });
  const cv = await page.$$eval('a[href^="mailto:"]', (as) => as.filter((a) => a.offsetParent !== null).map((a) => a.textContent));
  expect(cv.includes("philipwang@uchicago.edu"), "no-JS CV email is readable and clickable", cv.join(","));
  await page.goto(BASE + "/projects.html#chicago-atlas", { waitUntil: "networkidle" });
  const arts = await page.$$eval(".nojs article", (x) => x.filter((a) => a.offsetParent !== null).length);
  expect(arts === 13, "no-JS projects lists 13 projects", String(arts));
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const cap = await page.$$eval(".fig__cap p", (ps) => ps.filter((p) => p.offsetParent !== null).map((p) => p.textContent));
  expect(cap.length === 1 && /needs JavaScript/.test(cap[0]), "no-JS figure caption says the figure needs JavaScript", cap.join(" | "));
  await ctx.close();
  // raw HTML does not contain the plain address
  for (const f of ["index.html", "cv.html", "projects.html", "404.html"]) {
    const raw = fs.readFileSync(path.join(ROOT, f), "utf8");
    expect(!raw.includes("philipwang@uchicago.edu") && !raw.includes("mailto:philipwang"), `${f} raw HTML has no plain-text address`, "");
  }
}

/* ---- JS-on caption, favicon, private repo identifiers */
{
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const cap = await page.$$eval(".fig__cap p", (ps) => ps.filter((p) => p.offsetParent !== null).map((p) => p.textContent));
  expect(cap.length === 1 && /read two ways/.test(cap[0]), "JS figure caption describes the animation", cap.join(" | "));
  const ico = await page.request.get(BASE + "/favicon.ico");
  const icoBody = await ico.body();
  expect(ico.status() === 200 && icoBody.readUInt16LE(2) === 1 && icoBody.readUInt16LE(4) >= 2, "favicon.ico is a multi-size icon", `${ico.status()} ${icoBody.length} bytes`);
  const icons = await page.$$eval('link[rel~="icon"]', (ls) => ls.map((l) => l.getAttribute("href")));
  expect(icons.includes("favicon.ico") && icons.includes("favicon.svg"), "pages link both favicons", icons.join(","));
  await ctx.close();
  // Only public repos may be named in served files; private ones show a badge without a URL.
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "js/data.js"), "utf8"), sandbox);
  const projects = sandbox.window.SITE_DATA.projects;
  const allowed = new Set(projects.filter((p) => p.repo?.visibility === "public").map((p) => p.repo.url.replace(/\/$/, "")));
  expect(projects.filter((p) => p.repo?.visibility === "private").every((p) => !p.repo.url), "private repos carry no URL in data.js", "");
  const served = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html")).concat(fs.readdirSync(path.join(ROOT, "js")).map((f) => "js/" + f));
  for (const f of served) {
    const hits = [...fs.readFileSync(path.join(ROOT, f), "utf8").matchAll(/https?:\/\/github\.com\/[\w.-]+\/[\w.-]+/g)].map((m) => m[0]).filter((u) => !allowed.has(u));
    expect(hits.length === 0, `${f} names no non-public GitHub repo`, hits.join(", "));
  }
}

await browser.close(); server.close();
process.exit(finish(`Browser regression (${ROOT}); screenshots in ${SHOTS}`));
