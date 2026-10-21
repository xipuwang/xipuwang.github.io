#!/usr/bin/env node
/*
 * Lighthouse audit of every page, mobile and desktop presets, against the local Pages-like server.
 *
 *   cd tests/browser && npm run lighthouse [-- --index | --site <dir>]
 *
 * Uses installed Google Chrome, or Playwright's Chromium when Chrome is absent. Reports go to
 * tests/browser/.output/lighthouse/. Fails if accessibility, best practices or SEO score below
 * 0.9 (SEO is skipped for the 404 page, which is noindex on purpose). Performance is reported
 * only: local numbers are not what visitors on GitHub Pages' CDN will see.
 */
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { siteRoot, serve, OUT } from "./lib.mjs";

const CHROME = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable"]
  .find((p) => fs.existsSync(p)) || chromium.executablePath();
const LH = fileURLToPath(new URL("./node_modules/.bin/lighthouse", import.meta.url));
const DIR = path.join(OUT, "lighthouse");
fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });

const server = await serve(siteRoot());
// Lighthouse will not audit a 404 response, so the 404 page is audited at /404.html (status 200).
const PAGES = ["/", "/projects.html", "/cv.html", "/404.html"];
const CATS = ["performance", "accessibility", "best-practices", "seo"];
const rows = [];
let failed = 0;

for (const preset of ["mobile", "desktop"]) for (const url of PAGES) {
  const name = `${preset}-${url.replace(/\W+/g, "_") || "home"}`;
  const args = [server.base + url, "--quiet", "--output=json", "--output=html", `--output-path=${path.join(DIR, name)}`,
    `--only-categories=${CATS.join(",")}`, "--chrome-flags=--headless=new", "--throttling-method=simulate"];
  if (preset === "desktop") args.push("--preset=desktop");
  // Async on purpose: a sync child would block this process, and with it the test server.
  await promisify(execFile)(LH, args, { env: { ...process.env, CHROME_PATH: CHROME } });
  const r = JSON.parse(fs.readFileSync(path.join(DIR, `${name}.report.json`), "utf8"));
  const s = Object.fromEntries(CATS.map((c) => [c, r.categories[c].score]));
  const gated = CATS.filter((c) => c !== "performance" && !(c === "seo" && url === "/404.html"));
  const low = gated.filter((c) => s[c] < 0.9);
  if (low.length) failed++;
  const failedAudits = Object.values(r.audits).filter((a) => a.score !== null && a.score < 1 && a.scoreDisplayMode === "binary")
    .map((a) => a.id);
  rows.push({ page: `${preset} ${url}`, ...Object.fromEntries(CATS.map((c) => [c, Math.round(s[c] * 100)])),
    lcp: r.audits["largest-contentful-paint"].displayValue, cls: r.audits["cumulative-layout-shift"].displayValue,
    failing: failedAudits.join(", ") });
}
server.close();
console.table(rows.map(({ failing, ...r }) => r));
for (const r of rows) if (r.failing) console.log(`${r.page}: failing audits: ${r.failing}`);
console.log(`\nLighthouse: ${rows.length} runs, ${failed} below 90 in a gated category; reports in ${DIR}`);
process.exit(failed ? 1 : 0);
