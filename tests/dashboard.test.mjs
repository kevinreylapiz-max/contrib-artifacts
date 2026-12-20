import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { derive, svgWrap } from "../src/core.mjs";
import { resolveTheme, themeHexSet } from "../src/themes.mjs";
import _fsDash from "node:fs";
import { svgWrap as _svgWrapDash } from "../src/core.mjs";
import _rawRenderDash from "../plugins/22-live-engineering-dashboard/render.mjs";
const _dashMeta = JSON.parse(_fsDash.readFileSync(new URL("../plugins/22-live-engineering-dashboard/meta.json", import.meta.url), "utf8"));
function renderDash(p, d) {
  const res = _rawRenderDash(p, d);
  if (!res || typeof res !== "object" || typeof res.b !== "string" || res.b.length < 100) {
    throw new TypeError("Expected { b: non-empty string, css?: string } from dashboard render()");
  }
  const safeD = {
    login: (d && d.login) || "test",
    span: (d && d.span) || "",
    curStreak: (d && d.curStreak) || 0,
    ...(d || {}),
    totals: (d && d.totals) ? d.totals : { total: 0 },
    peak: (d && d.peak) ? d.peak : { count: 0 }
  };
  return _svgWrapDash(_dashMeta, p, safeD, res.b, res.css || "", _dashMeta.height || 408, "", "", { clean: true });
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, "plugins", "22-live-engineering-dashboard", "meta.json"), "utf8"));
const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, "fixtures", "demo-contributions.json"), "utf8"));

test("22-live-engineering-dashboard renders dual-theme palette-clean SVGs with byte and repo fallback", () => {
  for (const mode of ["dark", "light"]) {
    const pal = resolveTheme("ai-systems-lab", mode);
    const allowed = themeHexSet("ai-systems-lab", mode);
    const repoSample = derive({ ...fixture, topLangs: [{ name: "PowerShell", repos: 1 }, { name: "Python", repos: 1 }] });
    const byteSample = derive({ ...fixture, topLangs: [{ name: "TypeScript", bytes: 42000, repos: 2 }, { name: "Kotlin", bytes: 28000, repos: 1 }] });

    const svgRepo = renderDash(pal, repoSample);
    const svgByte = renderDash(pal, byteSample);

    assert.match(svgByte, /BY BYTES/);
    assert.match(svgRepo, /BY REPOS/);
    assert.match(svgRepo, /prefers-reduced-motion:\s*reduce/);
    assert.match(svgRepo, /pathLength="100"/);
    assert.match(svgRepo, /transform-box:fill-box/);
    assert.doesNotMatch(svgRepo, /<animate/i);
    assert.doesNotMatch(svgRepo, /<!--/);
    assert.doesNotMatch(svgRepo, /\brgba?\(|\bhsla?\(/i);

    for (const m of svgRepo.matchAll(/font-size="([0-9.]+)"/g)) {
      assert.ok(Number(m[1]) >= 11.5, "font-size below 11.5: " + m[1]);
    }
    for (const hm of svgByte.matchAll(/#[0-9A-Fa-f]{6}\b/g)) {
      assert.ok(allowed.has(hm[0].toUpperCase()), "stray hex " + hm[0] + " in " + mode);
    }
  }
});
