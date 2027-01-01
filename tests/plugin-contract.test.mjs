import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { derive, svgWrap } from "../src/core.mjs";
import { resolveTheme } from "../src/themes.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLUGINS_DIR = path.join(ROOT, "plugins");
const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, "fixtures", "demo-contributions.json"), "utf8"));

const pluginDirs = fs.readdirSync(PLUGINS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

test("all plugins satisfy the { b, css } return contract, zero-SMIL, and reduced-motion rules", async () => {
  assert.ok(pluginDirs.length >= 22, "expected at least 22 plugins, found " + pluginDirs.length);

  for (const slug of pluginDirs) {
    const metaPath = path.join(PLUGINS_DIR, slug, "meta.json");
    const renderPath = path.join(PLUGINS_DIR, slug, "render.mjs");
    assert.ok(fs.existsSync(metaPath), slug + ": missing meta.json");
    assert.ok(fs.existsSync(renderPath), slug + ": missing render.mjs");

    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    const mod = await import(pathToFileURL(renderPath).href);
    assert.equal(typeof mod.default, "function", slug + ": default export must be a function");

    for (const mode of ["dark", "light"]) {
      const pal = resolveTheme("ai-systems-lab", mode);
      const data = derive(JSON.parse(JSON.stringify(fixture)));
      const res = mod.default(pal, data);

      assert.ok(res && typeof res === "object" && !Array.isArray(res), `${slug} (${mode}): render() must return { b, css? } object`);
      assert.equal(typeof res.b, "string", `${slug} (${mode}): res.b must be a string`);
      assert.ok(res.b.trim().length >= 100, `${slug} (${mode}): res.b unexpectedly short (${res.b.length})`);

      if (meta.motion === true) {
        assert.equal(typeof res.css, "string", `${slug} (${mode}): motion plugin must return css string`);
        assert.match(res.css, /@keyframes\s+[A-Za-z0-9_-]+/, `${slug} (${mode}): motion plugin css missing @keyframes`);
      }

      const svg = svgWrap(meta, pal, data, res.b, res.css || "", meta.height || 360, res.footL || "", res.footR || "", { clean: true, headerExtra: res.headerExtra || "" });
      assert.ok(svg.length >= 2000, `${slug} (${mode}): wrapped SVG unexpectedly small (${svg.length})`);
      assert.doesNotMatch(svg, /<animate/i, `${slug} (${mode}): SMIL <animate> is forbidden`);
      assert.doesNotMatch(svg, /<text[^>]*>[^<]*(\bundefined\b|\bNaN\b|\[object Object\])/, `${slug} (${mode}): placeholder text detected`);
      assert.doesNotMatch(svg, /zero SMIL/i, `${slug} (${mode}): internal 'zero SMIL' jargon must not appear in SVG text`);
      assert.equal(svg.includes(meta.id + " · " + meta.title), false, `${slug} (${mode}): clean SVG must omit gallery index prefix`);
      assert.doesNotMatch(svg, /(FOUNDATIONS|TELEMETRY|ANALYTICAL|FLAGSHIPS)\s+·\s+(MOTION|STATIC)/, `${slug} (${mode}): clean SVG must omit tier pill`);

      if (meta.motion === true) {
        assert.match(svg, /prefers-reduced-motion:\s*reduce/, `${slug} (${mode}): missing prefers-reduced-motion guard`);
      }

      for (const m of svg.matchAll(/font-size="([0-9.]+)"/g)) {
        assert.ok(Number(m[1]) >= 11.5, `${slug} (${mode}): font-size below 11.5 (${m[1]})`);
      }
    }
  }
});
