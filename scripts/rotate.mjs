import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { derive } from "../src/core.mjs";

export const DEFAULT_CONFIG = {
  strategy: "data-reactive",
  defaultTheme: "16-hybrid-telemetry-pulse",
  weekendTheme: "13-isometric-skyline",
  standbyTheme: "02-minimal-dot-matrix",
  peakTheme: "14-pcb-circuit-trace",
  flagshipTheme: "16-hybrid-telemetry-pulse",
  streakMilestone: 30,
  enableStandbyOnZeroToday: true,
  cyclePool: [
    "16-hybrid-telemetry-pulse",
    "14-pcb-circuit-trace",
    "15-neural-weight-network",
    "13-isometric-skyline",
    "12-oscilloscope-trace",
    "06-cumulative-curve"
  ]
};

export function selectTheme(config, derived, opts = {}) {
  const cfg = { ...DEFAULT_CONFIG, ...(config || {}) };
  const available = opts.available || [];
  const has = (slug) => (!available.length || available.includes(slug));
  const fallback = (slug) => (has(slug) ? slug : (available[0] || cfg.defaultTheme));

  const strategy = opts.strategy || cfg.strategy || "data-reactive";
  if (opts.theme) {
    return { slug: fallback(opts.theme), strategy: "pinned", reason: "manual-override:" + opts.theme };
  }

  const now = opts.now ? new Date(opts.now) : new Date();
  const dow = now.getUTCDay();
  const isWeekend = dow === 0 || dow === 6;
  const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const dayOfYear = Math.floor((now - startOfYear) / 86400000);

  if (strategy === "pinned") {
    return { slug: fallback(cfg.defaultTheme), strategy, reason: "pinned-default" };
  }
  if (strategy === "daily-cycle") {
    const pool = (cfg.cyclePool || []).filter(has);
    const list = pool.length ? pool : available;
    const picked = list[dayOfYear % Math.max(1, list.length)] || cfg.defaultTheme;
    return { slug: picked, strategy, reason: "daily-cycle:doy-" + dayOfYear };
  }
  if (strategy === "weekday-weekend") {
    const picked = isWeekend ? cfg.weekendTheme : cfg.defaultTheme;
    return { slug: fallback(picked), strategy, reason: isWeekend ? "weekend-mode" : "weekday-mode" };
  }

  // data-reactive (default): honest standby on quiet days, peak/streak celebration, weekend arcade
  const lastDay = derived.days.length ? derived.days[derived.days.length - 1] : null;
  if (lastDay && lastDay.date === derived.peak.date && derived.peak.count > 0) {
    return { slug: fallback(cfg.peakTheme), strategy: "data-reactive", reason: "peak-day:" + derived.peak.count };
  }
  if (cfg.enableStandbyOnZeroToday && lastDay && lastDay.count === 0) {
    return { slug: fallback(cfg.standbyTheme), strategy: "data-reactive", reason: "standby-rest-day" };
  }
  if (derived.curStreak >= Number(cfg.streakMilestone || 30)) {
    return { slug: fallback(cfg.flagshipTheme), strategy: "data-reactive", reason: "streak-" + derived.curStreak + "d" };
  }
  if (isWeekend) {
    return { slug: fallback(cfg.weekendTheme), strategy: "data-reactive", reason: "weekend-showcase" };
  }
  return { slug: fallback(cfg.defaultTheme), strategy: "data-reactive", reason: "default-active" };
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const k = argv[i].slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) out[k] = true;
      else { out[k] = next; i++; }
    }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv.slice(2));
  const cfgPath = args.config ? path.resolve(String(args.config)) : path.resolve("profile-artifacts.config.json");
  const fixPath = args.fixture ? path.resolve(String(args.fixture)) : path.resolve("fixtures/demo-contributions.json");
  const cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, "utf8")) : DEFAULT_CONFIG;
  const data = JSON.parse(fs.readFileSync(fixPath, "utf8"));
  const result = selectTheme(cfg, derive(data), { strategy: args.strategy, theme: args.theme });
  console.log(JSON.stringify(result, null, 2));
}
