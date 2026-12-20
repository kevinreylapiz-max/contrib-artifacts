# Changelog

All notable changes to **contrib-artifacts** follow Semantic Versioning starting at `v1.0.0`.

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
