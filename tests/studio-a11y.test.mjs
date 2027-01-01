import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const html = fs.readFileSync(path.join(ROOT, "docs", "index.html"), "utf8");
const css = fs.readFileSync(path.join(ROOT, "docs", "studio.css"), "utf8");
const js = fs.readFileSync(path.join(ROOT, "docs", "studio.js"), "utf8");

test("Studio Dashboard satisfies accessibility, motion-polish, and UX invariants", () => {
  // Accessibility: skip link, sr-only search label, native dialog, ARIA states
  assert.ok(html.includes('class="skip-link"'), "missing skip link in docs/index.html");
  assert.ok(html.includes('for="searchInput"'), "missing visible/sr-only label for searchInput");
  assert.ok(html.includes("<dialog id=\"inspectModal\""), "missing native <dialog> modal");
  assert.ok(css.includes(":focus-visible"), "missing :focus-visible ring in docs/studio.css");

  // Motion polish: reduced motion guard in CSS & JS
  assert.ok(css.includes("@media (prefers-reduced-motion: reduce)"), "missing reduced-motion guard in docs/studio.css");
  assert.ok(js.includes("prefers-reduced-motion: reduce"), "missing reduced-motion check in docs/studio.js");

  // Keyboard accessibility: preview stage is a native <button> and modal restores focus on close
  assert.ok(js.includes('<button class="preview-stage" type="button"'), "preview stage must be a native <button>");
  assert.ok(js.includes('addEventListener("close"'), "modal must restore focus on close");
  assert.ok(js.includes("aria-selected="), "tier tabs must expose aria-selected");
  assert.ok(js.includes("aria-pressed="), "toggle pills must expose aria-pressed");

  // Performance: explicit width/height for zero CLS and eager LCP on above-the-fold cards
  assert.ok(js.includes('width="920" height="'), "card preview images must set explicit width and height");
  assert.ok(js.includes('fetchpriority="high"'), "above-the-fold preview images should prioritize LCP");

  // UI/UX: minimum 12px font floor in studio.css
  const fontSizes = [...css.matchAll(/font-size:\s*([0-9.]+)px/g)].map((m) => Number(m[1]));
  assert.ok(fontSizes.length > 0, "expected font-size declarations");
  for (const px of fontSizes) {
    assert.ok(px >= 12, "found font-size below 12px: " + px + "px");
  }

  // Live 13-palette switcher, shareable URL state, and Arcade parity
  assert.ok(html.includes('id="modalPaletteStrip"'), "missing live palette switcher strip in modal");
  assert.ok(js.includes("function remapSvgPalette("), "missing live SVG palette remapper in studio.js");
  assert.ok(js.includes("function syncUrlState("), "missing shareable URL query state sync in studio.js");

  const arcadeHtml = fs.readFileSync(path.join(ROOT, "docs", "arcade", "index.html"), "utf8");
  const arcadeJs = fs.readFileSync(path.join(ROOT, "docs", "arcade", "game.js"), "utf8");
  assert.ok(arcadeHtml.includes('class="navbar"'), "arcade page should share Studio navbar");
  assert.ok(arcadeJs.includes("contrib-artifacts-studio-theme"), "arcade should sync theme preference with Studio");
});
