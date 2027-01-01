# Changelog

All notable changes to **contrib-artifacts** follow Semantic Versioning starting at `v1.0.0`.

## [1.4.0] - 2027-01-01 (Studio Dashboard, 5-Tier Progression, 5 New Themes & Snake)
- Launches the **Contrib Artifacts Studio Dashboard** (`docs/index.html`) on GitHub Pages alongside the Playable Arcade (`docs/arcade/`), driven by auto-generated `docs/registry.json` (`npm run gallery`).
- Adds a **5-tier progression system** (`Common` -> `Uncommon` -> `Rare` -> `Epic` -> `Mythic`) and normalized **Creator Identity & Community Showcase** (`src/registry.mjs`), supporting both string handles and rich creator objects in `meta.json`.
- Adds **5 new dual-mode theme palettes** in `src/themes.mjs` (13 total): `tokyo-night`, `catppuccin`, `nord-frost`, `synthwave-84`, and `monochrome-ink`.
- Adds plugin **`23-contribution-snake`** (zero-SMIL multi-segment CSS snake with staggered trail, peak target, and `synthwave-84` native palette), completing the Arcade Lab trio (23 plugins / 46 SVGs).
- Adds `AGENTS.md`, cross-platform `npm run lint` (`scripts/lint.mjs`), `.editorconfig`, `.github/dependabot.yml`, `docs/adr/0001-record-decisions.md`, and unit tests (`tests/registry.test.mjs`).

## v1.2.0 - 2026-12-20 (Clean Labels & CI Unit Tests)
- Replaces internal/template plugin titles, origins, and descriptions (including `16-hybrid-telemetry-pulse` -> `Contribution Activity` with clean `aria-label` text).
- Renames `ai-systems-lab` display label to `Slate Cyan` while keeping the preset key backwards-compatible.
- Updates `16-hybrid-telemetry-pulse` metric label to `PAST YEAR` (accurate for rolling 365-day windows) and footer copy to `synced daily`.
- Updates CI workflow to run `npm test` and reflect all 21 plugins.
## v1.1.0 - 2026-12-20 (Native Theme Presets & Active-Cell Contrast Fix)
- Adds `src/themes.mjs` with 8 curated dual-mode dark/light palettes (`ai-systems-lab`, `github-classic`, `arcade-neon`, `pcb-emerald`, `phosphor-tty`, `rpg-parchment`, `swiss-editorial`, `neural-violet`) so every design uses colors that fit its style instead of sharing one fixed palette.
- Assigns each plugin its native `"palette"` in `meta.json` and updates `scripts/verify.mjs` to validate hex purity per plugin preset.
- Fixes `cellColor()` so `LV1` (low-count active days) never blends into idle `LV0` cells (`ai-systems-lab` uses a crisp monotonic opacity scale while preserving the 13-token palette).
- Polishes `16-hybrid-telemetry-pulse` with a lighter signal trace halo, crisp active-cell borders, real-data footer copy, and a built-in `Less -> More | Peak` legend when rendered with `--clean`.
- Adds `--palette`, `--clean`, and `--active-only` flags (and matching `action.yml` inputs) so profile repos can embed one clean graph without duplicate gallery SVGs.
## v1.0.0 - 2026-12-20 (Stable Contract Freeze)
- Freezes the plugin contract: `plugins/<slug>/meta.json` and `render(p, d)` returning `{ b, css, footL, footR }`.
- Freezes the `profile-artifacts.config.json` rotation schema (`data-reactive`, `weekday-weekend`, `daily-cycle`, `pinned`).
- Adds live production showcase reference (`kevinreylapiz-max`) verified end-to-end via composite GitHub Action.
- Updates `SECURITY.md` support policy and Quick Start pin to `@v1.0.0`.

## v0.4.0 - 2026-12-20
- Adds zero-dependency playable GitHub Pages Arcade under `docs/arcade/` (Pac-Man, Snake, Breakout).
- Adds `.github/workflows/pages.yml` deploy workflow and custom contribution JSON upload (standard & raw GraphQL).

## v0.3.0 - 2026-12-20
- Adds Creative Pack plugins `19-rpg-character-sheet`, `20-boot-log-terminal`, and `21-brutalist-dispatch` (21 plugins / 42 SVGs).
- Adds `SECURITY.md` and enables GitHub Discussions.

## v0.2.0 - 2026-12-20
- Updates `scripts/verify.mjs` to count installed plugins dynamically (`pluginCount * 2`).
- Adds Arcade Lab plugins `17-pacman-maze` (weighted BFS solver) and `18-breakout-grid` (fixed-timestep bounce physics).
- Generates `docs/CATALOG.md` visual gallery across all tiers.

## v0.1.0 - 2026-12-20
- Initial open-source extraction: 16 dual-theme zero-SMIL SVG plugins, verifier gate, `data-reactive` rotator, composite `action.yml`, and CI workflow.

## [1.3.4] - 2026-12-21

- Replaced the horizontal scan sweep in `22-live-engineering-dashboard` with the orthogonal laser trace from `16-hybrid-telemetry-pulse` (`buildOrthogonalTrace`, dual-layer `p.cyan` beam with subtle `p.ink2` PCB rail, `pathLength="100"`, `prefers-reduced-motion: reduce`).
- Added weekly peak indicators inspired by `14-pcb-circuit-trace`: every active week peak gets a cyan via marker, `>= q3` weeks pulse (`d22-via`), and the overall peak day wears a green pulsing ring (`d22-ring`), plus compact `Week peak (N)` and `Peak` legend keys.
- Synced the Quick Start Action pin in `README.md` from `@v1.2.0` to `@v1.3.4`.

## [1.3.3] - 2026-12-21

- Upgraded `22-live-engineering-dashboard` heatmap motion so all active cells (`lv >= 1`) ripple in a staggered column wave (`d22-wave`), `lv >= 4`/peak cells breathe cleanly (`d22-shimmer`), and a palette-only cyan telemetry sweep (`d22-scan`) crosses the grid with full `prefers-reduced-motion: reduce` support.
- Tuned weekly cadence comet (`4.2s`) and pulsing node ring (`2.4s`) timing for cohesive pacing.

## [1.3.2] - 2026-12-20

- Fixed `plugins/22-live-engineering-dashboard/render.mjs` returning a bare string instead of `{ b, css }`, which caused `svgWrap` to emit empty 1,548-byte frames with no body or reduced-motion guard.
- Added fallback calculation for `activeDays` and `longestStreak` when omitted from derived payloads.

## [1.3.1] - 2026-12-20

- Fixed `ReferenceError: stars is not defined` in `src/core.mjs` caused by the v1.3.0 language patch overwriting the repository star accumulator.
- Preserved full byte-weighted language collection (`bytes`, `pct`) alongside `repos` fallback.

## [1.3.0] - 2026-12-20

- Added `22-live-engineering-dashboard` flagship plugin combining 52-week heatmap, activity mix, top languages, and rolling 20-week cadence sparkline with calm reduced-motion-safe CSS animations.
- Upgraded GraphQL language fetching in `src/core.mjs` to collect byte-weighted repository language sizes (`bytes`, `pct`) while keeping `repos` for backward compatibility.
