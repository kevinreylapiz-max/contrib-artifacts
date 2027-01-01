import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CONFIG, selectTheme } from "../scripts/rotate.mjs";

const available = [
  "02-minimal-dot-matrix",
  "06-cumulative-curve",
  "12-oscilloscope-trace",
  "13-isometric-skyline",
  "14-pcb-circuit-trace",
  "15-neural-weight-network",
  "16-hybrid-telemetry-pulse"
];

function makeDerived({ lastCount = 5, lastDate = "2026-12-20", peakCount = 20, peakDate = "2026-11-01", curStreak = 5 } = {}) {
  return {
    days: [{ date: lastDate, count: lastCount }],
    peak: { date: peakDate, count: peakCount },
    curStreak
  };
}

test("selectTheme honors manual theme override and falls back safely when missing", () => {
  const manual = selectTheme(DEFAULT_CONFIG, makeDerived(), { theme: "14-pcb-circuit-trace", available });
  assert.equal(manual.slug, "14-pcb-circuit-trace");
  assert.equal(manual.strategy, "pinned");
  assert.match(manual.reason, /manual-override/);

  const missing = selectTheme(DEFAULT_CONFIG, makeDerived(), { theme: "99-does-not-exist", available });
  assert.equal(missing.slug, available[0]);
});

test("selectTheme handles pinned, weekday-weekend, and daily-cycle strategies", () => {
  const pinned = selectTheme(DEFAULT_CONFIG, makeDerived(), { strategy: "pinned", available });
  assert.equal(pinned.slug, DEFAULT_CONFIG.defaultTheme);
  assert.equal(pinned.reason, "pinned-default");

  // 2026-12-21 is Monday (UTC weekday), 2026-12-20 is Sunday (UTC weekend)
  const weekday = selectTheme(DEFAULT_CONFIG, makeDerived(), { strategy: "weekday-weekend", now: "2026-12-21T12:00:00Z", available });
  assert.equal(weekday.slug, DEFAULT_CONFIG.defaultTheme);
  assert.equal(weekday.reason, "weekday-mode");

  const weekend = selectTheme(DEFAULT_CONFIG, makeDerived(), { strategy: "weekday-weekend", now: "2026-12-20T12:00:00Z", available });
  assert.equal(weekend.slug, DEFAULT_CONFIG.weekendTheme);
  assert.equal(weekend.reason, "weekend-mode");

  const cycle1 = selectTheme(DEFAULT_CONFIG, makeDerived(), { strategy: "daily-cycle", now: "2026-01-01T12:00:00Z", available });
  const cycle2 = selectTheme(DEFAULT_CONFIG, makeDerived(), { strategy: "daily-cycle", now: "2026-01-02T12:00:00Z", available });
  assert.equal(cycle1.slug, DEFAULT_CONFIG.cyclePool[0]);
  assert.equal(cycle2.slug, DEFAULT_CONFIG.cyclePool[1]);
});

test("selectTheme data-reactive prioritizes peak day, standby rest day, streak milestone, weekend, then default", () => {
  const peak = selectTheme(DEFAULT_CONFIG, makeDerived({ lastDate: "2026-12-20", peakDate: "2026-12-20", peakCount: 42 }), {
    strategy: "data-reactive",
    now: "2026-12-21T12:00:00Z",
    available
  });
  assert.equal(peak.slug, DEFAULT_CONFIG.peakTheme);
  assert.match(peak.reason, /^peak-day:42/);

  const standby = selectTheme(DEFAULT_CONFIG, makeDerived({ lastCount: 0 }), {
    strategy: "data-reactive",
    now: "2026-12-21T12:00:00Z",
    available
  });
  assert.equal(standby.slug, DEFAULT_CONFIG.standbyTheme);
  assert.equal(standby.reason, "standby-rest-day");

  const streak = selectTheme(DEFAULT_CONFIG, makeDerived({ lastCount: 3, curStreak: 35 }), {
    strategy: "data-reactive",
    now: "2026-12-21T12:00:00Z",
    available
  });
  assert.equal(streak.slug, DEFAULT_CONFIG.flagshipTheme);
  assert.equal(streak.reason, "streak-35d");

  const weekend = selectTheme(DEFAULT_CONFIG, makeDerived({ lastCount: 3, curStreak: 5 }), {
    strategy: "data-reactive",
    now: "2026-12-20T12:00:00Z",
    available
  });
  assert.equal(weekend.slug, DEFAULT_CONFIG.weekendTheme);
  assert.equal(weekend.reason, "weekend-theme");

  const normal = selectTheme(DEFAULT_CONFIG, makeDerived({ lastCount: 3, curStreak: 5 }), {
    strategy: "data-reactive",
    now: "2026-12-21T12:00:00Z",
    available
  });
  assert.equal(normal.slug, DEFAULT_CONFIG.defaultTheme);
  assert.equal(normal.reason, "default-active");
});
