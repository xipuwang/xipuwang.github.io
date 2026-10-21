#!/usr/bin/env node
/*
 * Internal link check for the static site. No dependencies; run from anywhere:
 *
 *   node scripts/check-links.mjs                  # check files on disk
 *   node scripts/check-links.mjs --require-tracked  # also fail on files git would not publish
 *
 * Checks every local href/src/srcset/data/content URL in the root *.html pages, url() in
 * css/*.css, path-like string literals in js/*.js, the links in js/data.js, sitemap.xml and
 * robots.txt. A #fragment must match an id in the target page; on projects.html it may also be
 * a project slug or alias from js/data.js (the explorer opens those from the hash).
 * Exits 1 on any problem.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://xipuwang.github.io/";
const requireTracked = process.argv.includes("--require-tracked");
const problems = [];
let checked = 0;

const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const decode = (s) =>
  s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
   .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
   .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
   .replace(/&lt;/g, "<").replace(/&gt;/g, ">");

/* ---- site content from js/data.js */
const sandbox = { window: {} };
vm.runInNewContext(read("js/data.js"), sandbox);
const D = sandbox.window.SITE_DATA;
const projectHashes = new Set();
for (const p of D.projects || []) {
  projectHashes.add(p.slug);
  (p.aliases || []).forEach((a) => projectHashes.add(a));
}

/* ---- files git will publish (tracked or staged) */
let tracked = null;
if (requireTracked) {
  const out = execFileSync("git", ["ls-files", "--cached", "-z"], { cwd: ROOT, encoding: "utf8" });
  tracked = new Set(out.split("\0").filter(Boolean));
}

/* ---- ids per HTML page */
const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html")).sort();
const idCache = new Map();
function idsOf(file) {
  if (!idCache.has(file)) {
    const ids = new Set();
    for (const m of read(file).matchAll(/\sid\s*=\s*["']([^"']+)["']/g)) ids.add(decode(m[1]));
    if (file === "projects.html") projectHashes.forEach((h) => ids.add(h));
    idCache.set(file, ids);
  }
  return idCache.get(file);
}

/* ---- case-exact existence: macOS ignores case, GitHub Pages does not */
function exists(rel) {
  let dir = ROOT;
  for (const seg of rel.split("/")) {
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory() || !fs.readdirSync(dir).includes(seg)) return false;
    dir = path.join(dir, seg);
  }
  return true;
}

/* ---- resolve and check one URL */
function check(url, fromFile, where) {
  url = decode(url.trim());
  if (!url || /^(mailto|tel|javascript|data):/i.test(url)) return;
  if (url.startsWith(SITE)) url = "/" + url.slice(SITE.length);
  else if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("//")) return; // external
  checked++;
  const [beforeHash, hash] = url.split("#");
  const pathPart = beforeHash.split("?")[0];
  let target;
  if (!pathPart) target = fromFile;
  else if (pathPart.startsWith("/")) target = pathPart.slice(1);
  else target = path.posix.join(path.posix.dirname(fromFile), pathPart);
  target = path.posix.normalize(decodeURIComponent(target || "."));
  if (target === "." || target.endsWith("/")) target = path.posix.join(target, "index.html");
  else if (exists(target) && fs.statSync(path.join(ROOT, target)).isDirectory())
    target = path.posix.join(target, "index.html");

  const label = `${where}: ${url}`;
  if (target.startsWith("..")) return problems.push(`${label} -> points outside the site`);
  if (!exists(target)) return problems.push(`${label} -> missing file ${target}`);
  if (tracked && !tracked.has(target)) problems.push(`${label} -> ${target} is not tracked by git (would 404 on Pages)`);
  if (hash && target.endsWith(".html") && !idsOf(target).has(decodeURIComponent(hash)))
    problems.push(`${label} -> no id or project "#${hash}" in ${target}`);
}

/* ---- HTML pages */
for (const file of pages) {
  const html = read(file);
  const lineOf = (i) => html.slice(0, i).split("\n").length;
  for (const m of html.matchAll(/\s(href|src|data|poster|action)\s*=\s*["']([^"']*)["']/gi))
    check(m[2], file, `${file}:${lineOf(m.index)}`);
  for (const m of html.matchAll(/\ssrcset\s*=\s*["']([^"']*)["']/gi))
    for (const part of m[1].split(",")) check(part.trim().split(/\s+/)[0], file, `${file}:${lineOf(m.index)} srcset`);
  for (const m of html.matchAll(/<meta\s[^>]*content\s*=\s*["'](https?:[^"']+)["']/gi))
    check(m[1], file, `${file}:${lineOf(m.index)} meta`);
  // Inline scripts that build tags from strings, e.g. 404.html: root + 'js/data.js'
  for (const m of html.matchAll(/\+\s*(["'])((?:[\w-]+\/)*[\w.-]+\.(?:css|js|svg|ico|png|jpe?g|webp|woff2|pdf|html))(?=["'?#])/g))
    check("/" + m[2], file, `${file}:${lineOf(m.index)} inline script`);
  for (const m of html.matchAll(/"(?:url|image|@id)"\s*:\s*"([^"]+)"/g)) check(m[1], file, `${file}:${lineOf(m.index)} JSON-LD`);
}

/* ---- CSS url() */
for (const f of fs.readdirSync(path.join(ROOT, "css")).filter((f) => f.endsWith(".css"))) {
  const css = read(`css/${f}`);
  for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) check(m[1], `css/${f}`, `css/${f}`);
}

/* ---- path-like string literals in JS (resolved against the root pages that load them) */
const ASSET = /^\/?(?:[\w.-]+\/)*[\w.-]+\.(?:html|pdf|woff2|jpe?g|webp|png|svg|ico|xml|txt)(?:#[\w-]+)?$/; // no .js/.css: "Node.js" is prose
for (const f of fs.readdirSync(path.join(ROOT, "js")).filter((f) => f.endsWith(".js"))) {
  const js = read(`js/${f}`);
  for (const m of js.matchAll(/(["'])((?:(?!\1)[^\\\n])+)\1/g)) {
    if (ASSET.test(m[2])) check(m[2], "index.html", `js/${f}:${js.slice(0, m.index).split("\n").length}`);
  }
}

/* ---- data.js links object */
for (const [k, v] of Object.entries(D.links || {})) if (typeof v === "string") check(v, "index.html", `data.js links.${k}`);

/* ---- sitemap.xml and robots.txt */
for (const m of read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)) {
  if (!m[1].startsWith(SITE)) problems.push(`sitemap.xml: ${m[1]} is not on ${SITE}`);
  check(m[1], "index.html", "sitemap.xml");
}
for (const m of read("robots.txt").matchAll(/^Sitemap:\s*(\S+)/gim)) check(m[1], "index.html", "robots.txt");

/* ---- an alias that is also a slug would open the wrong case study */
const slugs = new Set((D.projects || []).map((p) => p.slug));
for (const p of D.projects || [])
  for (const a of p.aliases || []) if (slugs.has(a)) problems.push(`data.js: alias "${a}" of ${p.slug} is also a slug`);

if (problems.length) {
  console.error(`Link check FAILED: ${problems.length} problem(s) in ${checked} links\n`);
  problems.forEach((p) => console.error("  " + p));
  process.exit(1);
}
console.log(`Link check passed: ${checked} internal links across ${pages.length} pages, css, js, sitemap and robots.txt` +
  (requireTracked ? " (all targets tracked by git)" : ""));
