#!/usr/bin/env node
/*
 * Accessibility and color-contrast audit with axe-core.
 *
 *   cd tests/browser && npm run a11y [-- --index | --site <dir>]
 *
 * Runs axe on every page (and the 404) at desktop and mobile width, in light and dark, with
 * JavaScript on and off (see noJs() below), plus the interactive states: an open project drawer, the command
 * palette and the CV's PDF tab. WCAG 2.0–2.2 A/AA violations (color contrast included) fail
 * the run; best-practice findings and "needs review" contrast items are reported only.
 * Full results: tests/browser/.output/a11y.json
 */
import fs from "node:fs";
import path from "node:path";
import { AxeBuilder } from "@axe-core/playwright";
import { siteRoot, serve, launch, PAGES, VIEWPORTS, OUT } from "./lib.mjs";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const ROOT = siteRoot();
const server = await serve(ROOT);
const browser = await launch();
const runs = [];

async function audit(page, label) {
  const r = await new AxeBuilder({ page }).withTags([...WCAG, "best-practice"]).analyze();
  const isWcag = (v) => v.tags.some((t) => WCAG.includes(t));
  runs.push({
    label,
    violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, wcag: isWcag(v), help: v.help,
      nodes: v.nodes.map((n) => ({ target: n.target.join(" "), summary: n.failureSummary })) })),
    contrastChecked: (r.passes.find((p) => p.id === "color-contrast")?.nodes.length) || 0,
    contrastIncomplete: (r.incomplete.find((p) => p.id === "color-contrast")?.nodes || []).map((n) => n.target.join(" ")),
  });
}

/* axe needs JavaScript to run, so "JS off" is emulated: site scripts are blocked, inline
   scripts are removed and <noscript> content is unwrapped, which is what a browser with
   scripting disabled renders. */
async function noJs(ctx) {
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    if (req.resourceType() === "script") return route.abort();
    if (req.resourceType() !== "document") return route.continue();
    const res = await route.fetch();
    const html = (await res.text())
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<\/?noscript\b[^>]*>/gi, "");
    return route.fulfill({ response: res, body: html });
  });
}

for (const js of [true, false]) for (const scheme of ["light", "dark"]) for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme, reducedMotion: "reduce" });
  if (!js) await noJs(ctx);
  const page = await ctx.newPage();
  const tag = `${js ? "js" : "nojs"}/${scheme}/${vpName}`;
  for (const url of PAGES) {
    await page.goto(server.base + url, { waitUntil: "networkidle" });
    await audit(page, `${tag} ${url}`);
  }
  if (js) {
    await page.goto(server.base + "/projects.html#chicago-atlas", { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    await audit(page, `${tag} project drawer open`);
    await page.goto(server.base + "/", { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(400);
    await audit(page, `${tag} command palette open`);
    await page.goto(server.base + "/cv.html", { waitUntil: "networkidle" });
    await page.click("#tab-pdf");
    await page.waitForTimeout(400);
    await audit(page, `${tag} cv PDF tab`);
  }
  await ctx.close();
}
await browser.close(); server.close();

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "a11y.json"), JSON.stringify(runs, null, 2));

let wcagFails = 0;
const byRule = new Map();
for (const r of runs) for (const v of r.violations) {
  if (v.wcag) wcagFails += v.nodes.length;
  const k = `${v.wcag ? "WCAG" : "best-practice"} ${v.id} (${v.impact})`;
  if (!byRule.has(k)) byRule.set(k, new Set());
  v.nodes.forEach((n) => byRule.get(k).add(`${r.label} :: ${n.target}`));
}
for (const [k, s] of byRule) {
  console.log(`${k}: ${s.size} node(s)`);
  [...s].slice(0, 8).forEach((x) => console.log("   " + x));
  if (s.size > 8) console.log(`   ... ${s.size - 8} more in .output/a11y.json`);
}
const checked = runs.reduce((a, r) => a + r.contrastChecked, 0);
const review = new Set(runs.flatMap((r) => r.contrastIncomplete));
console.log(`\nColor contrast: ${checked} text nodes passed across ${runs.length} audits; ${review.size} distinct node(s) axe could not judge (text over images/gradients):`);
[...review].slice(0, 10).forEach((x) => console.log("   " + x));
console.log(`\nAccessibility: ${runs.length} audits, ${wcagFails} WCAG A/AA violation node(s)`);
process.exit(wcagFails ? 1 : 0);
