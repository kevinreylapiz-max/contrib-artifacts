# Rules for AI helpers: contrib-artifacts

Zero-dependency Node.js (>= 22, ESM) GitHub contribution SVG plugin engine, bounds verifier, and theme rotator. Read this before changing anything.

## Commands

```sh
npm run lint
npm test
npm run build
npm run verify
npm run rotate
```

## Rules

1. Read the files you are about to change, and one similar plugin or module for style. Do not guess.
2. Keep the project zero-dependency unless explicitly approved.
3. Make the smallest change that solves the task. No unrelated clean-up.
4. Add or update a test in `tests/` for changed behaviour. Run `npm run lint`, `npm test`, and `npm run verify` before saying it is done.
5. Report what really ran and what did not. Never hide a failing check.
6. Never write a secret or token into code, fixtures, logs, or chat.
7. Work on a feature branch. One topic per pull request.

## Known traps

- **Plugin contract**: Every `plugins/<slug>/render.mjs` must export `default function render(p, d)` returning `{ b, css, footL?, footR? }`.
- **Zero SMIL & reduced motion**: Never emit `<animate>`, `<animateTransform>`, or `<set>` tags. Any CSS `@keyframes` animation must include a `@media (prefers-reduced-motion: reduce)` guard.
- **Verifier invariants**: `scripts/verify.mjs` enforces strict XML balance, `<clipPath>`, `>= 11.5px` minimum font size, divider clearance, palette hex purity against `src/themes.mjs`, and `Q1-Q4` data parity.
- **Dual-theme parity**: Every plugin and theme preset must define both `dark` and `light` palettes with visibly distinct `LV1` contrast.
- **Preview sync**: Whenever plugin output changes, rebuild `assets/preview/` with `npm run build` and re-run `npm run verify`.
