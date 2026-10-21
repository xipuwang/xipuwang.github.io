/*
 * Shared helpers for the browser checks: which tree to test, a local server that behaves like
 * GitHub Pages, and a Chromium launcher.
 *
 *   (default)       test the working tree (the repo root)
 *   --index         test exactly what would be committed: the git index, exported to a temp dir
 *   --site <dir>    test another directory
 */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const OUT = path.join(REPO, "tests/browser/.output");
export const PAGES = ["/", "/projects.html", "/cv.html", "/missing-page", "/deep/nested/missing"];
export const VIEWPORTS = { desktop: { width: 1440, height: 900 }, mobile: { width: 375, height: 812 } };

export function siteRoot(argv = process.argv.slice(2)) {
  const i = argv.indexOf("--site");
  if (i !== -1) return path.resolve(argv[i + 1]);
  if (argv.includes("--index")) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "site-index-"));
    execFileSync("git", ["checkout-index", "-a", `--prefix=${dir}/`], { cwd: REPO });
    return dir;
  }
  return REPO;
}

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".woff2": "font/woff2", ".pdf": "application/pdf", ".xml": "application/xml", ".txt": "text/plain", ".json": "application/json",
};

// Like GitHub Pages: "dir/" -> dir/index.html, unknown path -> /404.html with status 404.
export async function serve(root) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(root, p);
    if (f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile()) {
      res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
      return fs.createReadStream(f).pipe(res);
    }
    res.writeHead(404, { "content-type": TYPES[".html"] });
    fs.createReadStream(path.join(root, "404.html")).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

// Installed Google Chrome if present, else Playwright's bundled Chromium (npx playwright install chromium).
export async function launch() {
  try { return await chromium.launch({ channel: process.env.PW_CHANNEL || "chrome" }); }
  catch { return await chromium.launch(); }
}

export function reporter() {
  const results = [];
  const expect = (cond, name, msg = "") => results.push({ ok: !!cond, name, msg });
  const finish = (label) => {
    const failed = results.filter((r) => !r.ok);
    for (const r of failed) console.log("FAIL", r.name, "::", r.msg);
    console.log(`\n${label}: ${results.length - failed.length}/${results.length} checks passed`);
    return failed.length ? 1 : 0;
  };
  return { expect, finish };
}

// Wait until smooth scrolling (html { scroll-behavior: smooth }) has settled.
export async function settleScroll(page) {
  for (let last = -1, i = 0; i < 40; i++) {
    await page.waitForTimeout(250);
    const y = await page.evaluate(() => scrollY);
    if (y === last && i > 2) return;
    last = y;
  }
}
