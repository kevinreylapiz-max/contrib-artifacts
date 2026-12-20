# Contributing to contrib-artifacts

Thank you for helping grow this open-source catalog of high-trust GitHub profile artifacts.

## 1. Pitch an Idea (No Code Required)
Open an issue using the **Artifact / Theme Idea** template and describe how real contribution data (counts, streaks, peaks, quiet days) drives the visual.

## 2. Submit a New Plugin
Every design lives in its own self-contained folder:

```text
plugins/<slug>/
  meta.json     # id, slug, title, tier, motion, origin, desc, height, author, tags
  render.mjs    # export default function render(p, d) { return { b, css, footL, footR }; }
```

### Design & CI Contract
1. Import shared helpers from `../../src/core.mjs` (`tx`, `f1`, `fmt`, `cellColor`, `gridMetrics`, `monthTicksPal`, etc.).
2. Use **only** the strict 13-token dark (`#080B12` base) and light (`#F7F9FC` base) palettes passed in `p`.
3. Keep typography at **11.5px or larger**, clip inside `<clipPath>`, and avoid `filter: brightness` or SMIL `<animate>`.
4. Wrap CSS animations with `prefers-reduced-motion: reduce` (handled automatically by `svgWrap`), include `transform-box` for CSS transforms, and use `pathLength="100"` for animated `stroke-dasharray` traces (`class="ms"`).
5. Run locally before opening a PR:

```bash
npm run build
npm run verify
```
