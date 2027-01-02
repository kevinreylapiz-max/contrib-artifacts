import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { THEME_NAMES, resolveTheme, resolvePluginTheme, themeHexSet, paletteHexSet, allThemeHexSet } from "../src/themes.mjs";
import { cellColor, derive, svgWrap } from "../src/core.mjs";
import renderAiLab from "../plugins/16-hybrid-telemetry-pulse/render.mjs";
import renderSnake from "../plugins/23-contribution-snake/render.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const demo = JSON.parse(fs.readFileSync(path.join(ROOT, "fixtures", "demo-contributions.json"), "utf8"));
const aiLabMeta = JSON.parse(fs.readFileSync(path.join(ROOT, "plugins", "16-hybrid-telemetry-pulse", "meta.json"), "utf8"));

test("all 13 theme presets provide valid 5-step dark and light palettes", () => {
  assert.equal(THEME_NAMES.length, 13);
  const darkUnion = allThemeHexSet("dark");
  const lightUnion = allThemeHexSet("light");
  for (const name of THEME_NAMES) {
    for (const [mode, union] of [["dark", darkUnion], ["light", lightUnion]]) {
      const p = resolveTheme(name, mode);
      assert.ok(Array.isArray(p.levels) && p.levels.length === 5, name + " " + mode + " missing 5 levels");
      for (const lv of p.levels) assert.match(lv, /^#[0-9A-Fa-f]{6}$/);
      const set = themeHexSet(name, mode);
      assert.ok(set.size >= 10, name + " " + mode + " hex set too small");
      for (const h of set) assert.ok(union.has(h));
    }
  }
  assert.equal(resolveTheme("does-not-exist", "dark").bg, resolveTheme("ai-systems-lab", "dark").bg);
});

test("resolvePluginTheme supports per-plugin customPalette with preset override", () => {
  const customMeta = {
    palette: "github-classic",
    customPalette: {
      dark: { bg: "#101018", cyan: "#FF55AA", levels: ["#1B1B2A", "#662244", "#993366", "#CC4488", "#FF55AA"] },
      light: { bg: "#FFF8FB", cyan: "#B81D6B", levels: ["#F3DCE8", "#E6A8C8", "#D674A6", "#C74687", "#B81D6B"] }
    }
  };
  const customDark = resolvePluginTheme(customMeta, "dark");
  assert.equal(customDark.bg, "#101018");
  assert.equal(customDark.cyan, "#FF55AA");
  assert.ok(paletteHexSet(customDark).has("#FF55AA"));

  const overridden = resolvePluginTheme(customMeta, "dark", "tokyo-night");
  assert.equal(overridden.bg, resolveTheme("tokyo-night", "dark").bg);
});

test("cellColor keeps LV1 visibly distinct with monotonic ramp", () => {
  const aiDark = resolveTheme("ai-systems-lab", "dark");
  assert.equal(cellColor(aiDark, 0).f, "#1B2436");
  const dOps = [1, 2, 3, 4].map((lv) => {
    const c = cellColor(aiDark, lv);
    assert.equal(c.f, "#38BDF8");
    return Number(c.o);
  });
  assert.ok(dOps[0] < dOps[1] && dOps[1] < dOps[2] && dOps[2] < dOps[3] && dOps[3] === 1);

  const aiLight = resolveTheme("ai-systems-lab", "light");
  assert.equal(cellColor(aiLight, 0).f, "#E2E8F0");
  const lOps = [1, 2, 3, 4].map((lv) => {
    const c = cellColor(aiLight, lv);
    assert.equal(c.f, "#0284C7");
    return Number(c.o);
  });
  assert.ok(lOps[0] < lOps[1] && lOps[1] < lOps[2] && lOps[2] < lOps[3] && lOps[3] === 1);

  const gh = resolveTheme("github-classic", "dark");
  const ghHexes = [0, 1, 2, 3, 4].map((lv) => cellColor(gh, lv).f);
  assert.equal(new Set(ghHexes).size, 5);

  const noLevels = { grid: "#111111", cyan: "#22AAFF" };
  const fb = [1, 2, 3, 4].map((lv) => Number(cellColor(noLevels, lv).o));
  assert.ok(fb[0] < fb[1] && fb[1] < fb[2] && fb[2] < fb[3]);
});

test("derive calculates consistent buckets, streaks, and weekly totals", () => {
  const d = derive(demo);
  assert.ok(d.days.length > 0);
  assert.equal(d.lvCounts.reduce((a, b) => a + b, 0), d.days.length);
  assert.equal(d.activeDays, d.lvCounts[1] + d.lvCounts[2] + d.lvCounts[3] + d.lvCounts[4]);
  assert.ok(d.q1 >= 1 && d.q2 > d.q1 && d.q3 > d.q2);
  assert.ok(d.longestStreak >= d.curStreak && d.curStreak >= 0);
  assert.equal(d.weeklyTotals.length, d.weeks.length);
});

test("derive handles all-zero snapshots without NaN", () => {
  const zero = {
    login: "empty-user",
    totals: { total: 0, commits: 0, prs: 0, issues: 0, reposCreated: 0, restricted: 0, publicRepos: 0, stars: 0 },
    topLangs: [],
    weeks: [{
      days: [0, 1, 2, 3, 4, 5, 6].map((wd) => ({ date: "2026-12-0" + (wd + 1), count: 0, weekday: wd }))
    }]
  };
  const d = derive(zero);
  assert.equal(d.activeDays, 0);
  assert.equal(d.curStreak, 0);
  assert.equal(d.longestStreak, 0);
  assert.equal(d.peak.count, 0);
  assert.equal(d.lvCounts[0], 7);
  assert.equal(Number.isNaN(d.q1), false);
});

test("16-hybrid-telemetry-pulse clean SVG omits gallery chrome and old dim fill", () => {
  const d = derive(demo);
  const darkP = resolveTheme("ai-systems-lab", "dark");
  const lightP = resolveTheme("ai-systems-lab", "light");

  const rDark = renderAiLab(darkP, d);
  const sDark = svgWrap(aiLabMeta, darkP, d, rDark.b, rDark.css, aiLabMeta.height || 292, rDark.footL, rDark.footR, { clean: true, headerExtra: rDark.headerExtra });
  assert.equal(sDark.includes("#0C2438"), false);
  assert.equal(sDark.includes("16 · "), false);
  assert.equal(/ai systems lab|recommended #1|overflow-safe|edition\s*0?5/i.test(sDark), false);
  assert.ok(sDark.includes("Contribution Activity"));
  assert.ok(sDark.includes("PAST YEAR"));
  assert.ok(sDark.includes("synced daily"));
  assert.equal(sDark.includes("FLAGSHIPS"), false);
  assert.equal(sDark.includes("ZERO SMIL"), false);
  assert.equal(sDark.includes("<animate"), false);
  assert.ok(sDark.includes(">Less<") && sDark.includes(">More<") && sDark.includes(">Peak<"));
  assert.ok(sDark.includes("prefers-reduced-motion: reduce") && sDark.includes("<clipPath"));

  const rLight = renderAiLab(lightP, d);
  const sLight = svgWrap(aiLabMeta, lightP, d, rLight.b, rLight.css, aiLabMeta.height || 292, rLight.footL, rLight.footR, { clean: true, headerExtra: rLight.headerExtra });
  assert.ok(sLight.includes('fill="#0284C7" fill-opacity="0.32"'));
  assert.ok(sLight.includes(">Less<"));
});

test("23-contribution-snake head leads forward ahead of tail segments with directional rotation", () => {
  const d = derive(demo);
  const p = resolveTheme("synthwave-84", "dark");
  const res = renderSnake(p, d);
  assert.match(res.css, /@keyframes snkRot\{/);
  const headMatch = res.css.match(/\.snk-head\{animation-delay:-([0-9.]+)s\}/);
  const tailMatch = res.css.match(/\.snk-s6\{animation-delay:-([0-9.]+)s\}/);
  assert.ok(headMatch && tailMatch, "expected head and tail delay rules");
  assert.ok(Number(headMatch[1]) > Number(tailMatch[1]), "head must lead ahead of tail (larger negative delay)");
});
