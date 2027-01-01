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
2. Assign a matching `"palette"` preset from `src/themes.mjs` in your plugin `meta.json` (or propose a new dual-mode preset with monotonic `levels[0..4]`) and use only tokens passed in `p`.
3. **Creator Identity**: Set `"author"` in `meta.json` to your GitHub handle (`"your-handle"`) or an object (`{ "name": "Your Name", "github": "your-handle", "role": "Community Creator", "url": "https://github.com/your-handle" }`). Once merged, your avatar, role, and designs automatically appear in the Studio Dashboard's **Creators & Community** showcase.
4. **Tier Progression**: Set `"tier"` (`Foundations`, `Telemetry`, `Analytical`, `Flagships`, or `Masterpiece`) or an explicit `"rank"` (`common`, `uncommon`, `rare`, `epic`, `mythic`) to place your design on the Studio progression ladder.
5. Keep typography at **11.5px or larger**, clip inside `<clipPath>`, and avoid `filter: brightness` or SMIL `<animate>`.
6. Wrap CSS animations with `prefers-reduced-motion: reduce` (handled automatically by `svgWrap`), include `transform-box` for CSS transforms, and use `pathLength="100"` for animated `stroke-dasharray` traces (`class="ms"`).
7. Run locally before opening a PR:

```bash
npm run lint
npm test
npm run build
npm run gallery
npm run verify
```
