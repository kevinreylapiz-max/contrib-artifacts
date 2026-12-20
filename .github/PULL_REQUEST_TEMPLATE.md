## Summary
- Plugin slug / feature changed:
- Tier (`Foundations` / `Telemetry` / `Analytical` / `Flagships`):

## Verification
- [ ] Every plugin lives in `plugins/<slug>/` with `meta.json` and `render.mjs`
- [ ] Strict 13-token dark & light palettes only (no raw `rgb()`/`hsl()`)
- [ ] Zero SMIL `<animate>`, `prefers-reduced-motion: reduce` guard, `transform-box` on transforms, `pathLength="100"` on animated dashes
- [ ] `npm run build && npm run verify` passes locally
