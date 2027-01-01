# contrib-artifacts

Zero-SMIL, dual-theme GitHub contribution SVG **plugin engine**, **bounds verifier**, and **theme rotator**.

Built to keep developer profiles crisp, honest, and easy to customize: every plugin renders strict dark & light SVGs from live GitHub GraphQL data, passes automated XML/bounds/`clipPath`/`pathLength` checks, and rotates cleanly via `github-actions[bot]` (including an optional **Standby / Rest Day** mode when today's count is `0`).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/preview/16-hybrid-telemetry-pulse-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/preview/16-hybrid-telemetry-pulse-light.svg" />
  <img width="100%" src="assets/preview/16-hybrid-telemetry-pulse-dark.svg" alt="Contribution Activity" />
</picture>

## Why This Exists
- **Zero SMIL, pure CSS keyframes** with `prefers-reduced-motion: reduce` guards and normalized `pathLength="100"` traces.
- **13 curated dual-mode theme palettes** in `src/themes.mjs` — arcade neon, GitHub classic emerald, PCB solder mask, CRT phosphor, RPG parchment, Swiss editorial, neural violet, slate cyan, Tokyo Night, Catppuccin, Nord Frost, Synthwave '84, and Monochrome Ink.
- **Automated verifier** checking balanced XML, `<clipPath>`, `transform-box`, font floors (`>= 11.5px`), divider clearance, and exact `Q1-Q4` data parity.
- **Honest rotation engine** supporting `data-reactive`, `weekday-weekend`, `daily-cycle`, and `pinned` strategies.

## Quick Start (2 Minutes)

Create `.github/workflows/contrib-artifacts.yml` in your profile repo (replace the tag with a verified release tag or full commit SHA for supply-chain safety):

```yaml
name: Refresh Contrib Artifacts

on:
  schedule:
    - cron: "17 2 * * *" # odd minute off-peak; public repos disable schedules after 60 days idle
  workflow_dispatch:

permissions:
  contents: write

jobs:
  update:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: kevinreylapiz-max/contrib-artifacts@v1.3.4
        with:
          owner: ${{ github.repository_owner }}
          mode: rotate
          strategy: data-reactive
          output-dir: assets/contrib
          data-file: data/contributions.json
          # Optional: add GH_STATS_TOKEN (classic PAT, read:user) if GITHUB_TOKEN omits private counts
          token: ${{ secrets.GH_STATS_TOKEN }}
      - name: Commit updated SVGs (bot author)
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add assets/contrib data/contributions.json
          git diff --cached --quiet || git commit -m "chore(artifacts): refresh contribution SVG"
          git push
```

Then embed `active-dark.svg` / `active-light.svg` in your `README.md`:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/contrib/active-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/contrib/active-light.svg" />
  <img width="100%" src="assets/contrib/active-dark.svg" alt="Contribution Activity" />
</picture>
```

> **Note on schedules:** GitHub Actions `schedule` triggers are best-effort and auto-disable on public repositories after 60 days with no repository activity. Always keep `workflow_dispatch:` enabled.

## Featured Previews (Rendered from Synthetic Demo Fixture)

### 13 · Centered Isometric Skyline
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/preview/13-isometric-skyline-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/preview/13-isometric-skyline-light.svg" />
  <img width="100%" src="assets/preview/13-isometric-skyline-dark.svg" alt="Centered Isometric Skyline" />
</picture>

### 14 · PCB Circuit Signal Trace
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/preview/14-pcb-circuit-trace-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/preview/14-pcb-circuit-trace-light.svg" />
  <img width="100%" src="assets/preview/14-pcb-circuit-trace-dark.svg" alt="PCB Circuit Signal Trace" />
</picture>

### 15 · Neural Weight Network
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/preview/15-neural-weight-network-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/preview/15-neural-weight-network-light.svg" />
  <img width="100%" src="assets/preview/15-neural-weight-network-dark.svg" alt="Neural Weight Network" />
</picture>

### 17 · Contribution Pac-Man Maze (Arcade Lab)
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/preview/17-pacman-maze-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/preview/17-pacman-maze-light.svg" />
  <img width="100%" src="assets/preview/17-pacman-maze-dark.svg" alt="Contribution Pac-Man Maze" />
</picture>

### 18 · Contribution Breakout Grid (Arcade Lab)
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/preview/18-breakout-grid-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/preview/18-breakout-grid-light.svg" />
  <img width="100%" src="assets/preview/18-breakout-grid-dark.svg" alt="Contribution Breakout Grid" />
</picture>

### 19 · RPG Character Sheet (Creative Pack)
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/preview/19-rpg-character-sheet-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/preview/19-rpg-character-sheet-light.svg" />
  <img width="100%" src="assets/preview/19-rpg-character-sheet-dark.svg" alt="RPG Character Sheet" />
</picture>

### 20 · System Boot-Log Terminal (Creative Pack)
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/preview/20-boot-log-terminal-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/preview/20-boot-log-terminal-light.svg" />
  <img width="100%" src="assets/preview/20-boot-log-terminal-dark.svg" alt="System Boot-Log Terminal" />
</picture>

### 21 · Brutalist Editorial Dispatch (Creative Pack)
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/preview/21-brutalist-dispatch-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/preview/21-brutalist-dispatch-light.svg" />
  <img width="100%" src="assets/preview/21-brutalist-dispatch-dark.svg" alt="Brutalist Editorial Dispatch" />
</picture>

### 22 · Live Engineering Dashboard
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/preview/22-live-engineering-dashboard-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/preview/22-live-engineering-dashboard-light.svg" />
  <img width="100%" src="assets/preview/22-live-engineering-dashboard-dark.svg" alt="Live Engineering Dashboard" />
</picture>

Browse all 23 verified dual-theme designs in the [Artifact Plugin Catalog](docs/CATALOG.md) or the interactive [Studio Dashboard](https://kevinreylapiz-max.github.io/contrib-artifacts/).

## Action Inputs & Outputs

| Input | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `owner` | Yes | `—` | GitHub username to fetch contribution stats for. |
| `mode` | No | `rotate` | Build mode: `rotate`, `plugin`, or `all`. |
| `strategy` | No | `data-reactive` | Rotation strategy: `data-reactive`, `weekday-weekend`, `daily-cycle`, or `pinned`. |
| `theme` | No | `""` | Optional explicit plugin slug override (e.g. `16-hybrid-telemetry-pulse`). |
| `palette` | No | `auto` | Palette preset (`auto` or any preset listed below). |
| `clean` | No | `"false"` | Minimal profile chrome (hides gallery index prefix and tier pill). |
| `active-only` | No | `"false"` | Write only `active-dark.svg` and `active-light.svg`. |
| `output-dir` | No | `assets/contrib` | Directory in caller workspace where SVGs are written. |
| `data-file` | No | `data/contributions.json` | Optional snapshot JSON path for fallback rendering. |
| `config-file` | No | `""` | Optional path to `profile-artifacts.config.json`. |
| `token` | No | `""` | Optional PAT with `read:user` scope for private contribution counts. |

| Output | Description |
| :--- | :--- |
| `active-theme` | Selected plugin slug or `all`. |
| `active-palette` | Selected palette preset name. |
| `reason` | Selection reason reported by the rotation engine. |
| `svg-dark` | Path to generated dark-mode SVG. |
| `svg-light` | Path to generated light-mode SVG. |
| `total` | Total contribution count rendered. |

## Built-In Theme Palettes
Every plugin declares its own fitting dark/light palette in `meta.json`. Override globally anytime with `--palette <name>` or `palette:` in `action.yml`.

| Preset | Default Designs | Style |
| :--- | :--- | :--- |
| `ai-systems-lab` | `16, 22` | Deep slate, monotonic sky-cyan ramp, emerald peaks |
| `github-classic` | `01, 04–10` | Classic GitHub emerald contribution scale |
| `arcade-neon` | `17, 18` | Indigo cabinet, neon cyan, magenta & gold |
| `pcb-emerald` | `12, 14` | FR-4 solder-mask green & copper-gold traces |
| `phosphor-tty` | `03, 20` | CRT phosphor green & amber telemetry |
| `rpg-parchment` | `19` | Obsidian/vellum, gold XP, arcane violet & emerald |
| `swiss-editorial` | `02, 21` | Warm newsprint paper, stark ink & vermilion |
| `neural-violet` | `11, 13, 15` | Deep tensor violet, cyan signals & mint highlights |
| `tokyo-night` | `override` | Deep storm navy, electric blue, violet & teal |
| `catppuccin` | `override` | Mocha dark / Latte light with sapphire & mauve |
| `nord-frost` | `override` | Arctic slate, frost cyan & aurora green |
| `synthwave-84` | `23` | Deep plum, neon cyan, hot pink & retro gold |
| `monochrome-ink` | `override` | High-contrast minimalist gallery grayscale |

## Rotation Strategies (`profile-artifacts.config.json`)
| Strategy | Behavior |
| :--- | :--- |
| `data-reactive` | Peak day -> `peakTheme`, zero commits today -> `standbyTheme`, streak milestone -> `flagshipTheme`, weekend -> `weekendTheme`, else `defaultTheme`. |
| `weekday-weekend` | Uses `defaultTheme` Mon-Fri and `weekendTheme` Sat-Sun (UTC). |
| `daily-cycle` | Deterministically rotates through `cyclePool` by UTC day of year. |
| `pinned` | Always renders `defaultTheme`. |

## Local Development
```bash
npm run build
npm run verify
npm run rotate
```

- **Playable Arcade (GitHub Pages):** Play Pac-Man, Snake, and Breakout on the demo calendar or upload your own JSON at [https://kevinreylapiz-max.github.io/contrib-artifacts/](https://kevinreylapiz-max.github.io/contrib-artifacts/) (source in `docs/arcade/`).

See [CONTRIBUTING.md](CONTRIBUTING.md) to pitch an idea or add a plugin under `plugins/<slug>/`.

## Stable v1.0 Contract
- **Plugin interface:** `plugins/<slug>/meta.json` + `render.mjs` exporting `default function render(p, d)` returning `{ b, css, footL, footR }`.
- **Config schema:** `profile-artifacts.config.json` (`strategy`, `defaultTheme`, `weekendTheme`, `standbyTheme`, `peakTheme`, `flagshipTheme`, `streakMilestone`, `enableStandbyOnZeroToday`, `cyclePool`).
- **Standalone & customizable:** Pass `palette: auto` (each design uses its own fitting theme), pick any preset (`github-classic`, `arcade-neon`, `ai-systems-lab`, etc.), and set `clean: "true"` + `active-only: "true"` to embed just one clean graph in your profile.
- See [CHANGELOG.md](CHANGELOG.md) and [SECURITY.md](SECURITY.md) for release notes and pinning guidance.

## License
[MIT](LICENSE)
