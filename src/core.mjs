export { THEMES, THEME_NAMES, resolveTheme } from "./themes.mjs";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";

export const PAL = {
  dark: {
    bg: "#080B12", panel: "#0E1420", card: "#141C2B", grid: "#1B2436",
    border: "#222E44", borderHi: "#334566", ink: "#F0F6FC", ink2: "#C6D3E3",
    mute: "#8A9BB5", cyan: "#38BDF8", cyanBg: "#0C2438", indigo: "#818CF8", green: "#34D399"
  },
  light: {
    bg: "#F7F9FC", panel: "#FFFFFF", card: "#EEF2F8", grid: "#E2E8F0",
    border: "#CBD5E1", borderHi: "#94A3B8", ink: "#0F172A", ink2: "#334155",
    mute: "#475569", cyan: "#0284C7", cyanBg: "#E0F2FE", indigo: "#4F46E5", green: "#059669"
  }
};

export const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
export const SANS = "Inter,-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif";

const GRAPHQL_QUERY = "query($login:String!) { user(login:$login) { login repositories(ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC, first:100) { totalCount nodes { name stargazerCount primaryLanguage { name } languages(first: 8, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } } } } contributionsCollection { totalCommitContributions totalPullRequestContributions totalIssueContributions totalRepositoryContributions restrictedContributionsCount contributionCalendar { totalContributions weeks { contributionDays { date contributionCount weekday } } } } } }";

export function normalizePayload(usr) {
  const cc = usr.contributionsCollection;
  const cal = cc.contributionCalendar;
  const langCounts = {};
  const langBytes = {};
  let stars = 0;
  for (const nd of usr.repositories.nodes || []) {
    stars += Number(nd.stargazerCount || 0);
    const ln = nd.primaryLanguage && nd.primaryLanguage.name;
    if (ln) langCounts[ln] = (langCounts[ln] || 0) + 1;
    const _langEdges = (nd.languages && Array.isArray(nd.languages.edges)) ? nd.languages.edges : [];
    for (const _ed of _langEdges) {
      const _en = _ed && _ed.node && _ed.node.name;
      const _es = Number((_ed && _ed.size) || 0);
      if (_en && _es > 0) langBytes[_en] = (langBytes[_en] || 0) + _es;
    }
  }
  const totalLangBytes = Object.values(langBytes).reduce((s, v) => s + v, 0);
  const langNames = Array.from(new Set([...Object.keys(langBytes), ...Object.keys(langCounts)]));
  const topLangs = langNames
    .map((name) => ({
      name,
      repos: langCounts[name] || 0,
      bytes: langBytes[name] || 0,
      pct: totalLangBytes > 0 ? Number(((langBytes[name] || 0) / totalLangBytes * 100).toFixed(1)) : 0
    }))
    .sort((a, b) => (totalLangBytes > 0 ? (b.bytes - a.bytes) : 0) || (b.repos - a.repos) || a.name.localeCompare(b.name))
    .slice(0, 6);
  return {
    login: usr.login,
    fetchedAt: new Date().toISOString(),
    totals: {
      total: Number(cal.totalContributions || 0),
      commits: Number(cc.totalCommitContributions || 0),
      prs: Number(cc.totalPullRequestContributions || 0),
      issues: Number(cc.totalIssueContributions || 0),
      reposCreated: Number(cc.totalRepositoryContributions || 0),
      restricted: Number(cc.restrictedContributionsCount || 0),
      publicRepos: Number(usr.repositories.totalCount || 0),
      stars
    },
    topLangs,
    weeks: cal.weeks.map((w) => ({
      days: w.contributionDays.map((d) => ({
        date: d.date,
        count: Number(d.contributionCount || 0),
        weekday: Number(d.weekday)
      }))
    }))
  };
}

export async function fetchLiveData({ owner, mode, dataPath }) {
  const payload = JSON.stringify({ query: GRAPHQL_QUERY, variables: { login: owner } });
  let data;
  if (mode === "env") {
    const tok = process.env.GH_STATS_TOKEN || process.env.GITHUB_TOKEN || "";
    if (!tok) throw new Error("Missing GH_STATS_TOKEN or GITHUB_TOKEN for --fetch-env.");
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: "bearer " + tok,
        "Content-Type": "application/json",
        "User-Agent": "contrib-artifacts"
      },
      body: payload
    });
    if (!res.ok) throw new Error("GraphQL HTTP " + res.status);
    const j = await res.json();
    if (j.errors && j.errors.length) throw new Error("GraphQL errors: " + JSON.stringify(j.errors));
    data = normalizePayload(j.data.user);
  } else if (mode === "gh") {
    const tmp = path.join(os.tmpdir(), "contrib-artifacts-" + Date.now() + ".json");
    fs.writeFileSync(tmp, payload, "utf8");
    try {
      const raw = execFileSync("gh", ["api", "graphql", "--input", tmp], {
        encoding: "utf8",
        maxBuffer: 8 * 1024 * 1024
      });
      const idx = raw.indexOf("{");
      const j = JSON.parse(raw.slice(idx));
      if (j.errors && j.errors.length) throw new Error("GraphQL errors: " + JSON.stringify(j.errors));
      data = normalizePayload(j.data.user);
    } finally {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    }
  } else {
    throw new Error("Unsupported fetch mode: " + mode);
  }

  if (dataPath && fs.existsSync(dataPath)) {
    const prev = JSON.parse(fs.readFileSync(dataPath, "utf8"));
    if (data.totals.restricted === 0 && prev.totals.restricted > 0 && data.totals.total < prev.totals.total) {
      console.log("KEEP_SNAPSHOT: fetched token lacks restricted visibility (" + data.totals.total + " < " + prev.totals.total + "). Reusing previous snapshot.");
      return prev;
    }
  }
  if (dataPath) {
    fs.mkdirSync(path.dirname(dataPath), { recursive: true });
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2) + "\n", "utf8");
  }
  return data;
}

export function derive(data) {
  const weeks = data.weeks || [];
  const days = [];
  weeks.forEach((w, wi) => w.days.forEach((d) => days.push({ ...d, wi })));
  const nonZero = days.filter((d) => d.count > 0).map((d) => d.count).sort((a, b) => a - b);
  const pct = (arr, q) => (arr.length ? arr[Math.min(arr.length - 1, Math.floor(arr.length * q))] : 1);
  const q1 = Math.max(1, pct(nonZero, 0.25));
  const q2 = Math.max(q1 + 1, pct(nonZero, 0.55));
  const q3 = Math.max(q2 + 1, pct(nonZero, 0.85));
  const level = (c) => (c <= 0 ? 0 : c <= q1 ? 1 : c <= q2 ? 2 : c <= q3 ? 3 : 4);

  const lvCounts = [0, 0, 0, 0, 0];
  let activeDays = 0, run = 0, longestStreak = 0, runStart = 0;
  let peak = { date: "", count: 0, wi: 0, weekday: 0, idx: 0 };
  const streakRuns = [];
  days.forEach((d, idx) => {
    lvCounts[level(d.count)]++;
    if (d.count > 0) {
      activeDays++;
      if (run === 0) runStart = idx;
      run++;
      if (run > longestStreak) longestStreak = run;
      if (d.count >= peak.count) peak = { date: d.date, count: d.count, wi: d.wi, weekday: d.weekday, idx };
    } else if (run > 0) {
      streakRuns.push({ start: days[runStart].date, end: days[idx - 1].date, len: run, sIdx: runStart, eIdx: idx - 1 });
      run = 0;
    }
  });
  if (run > 0) streakRuns.push({ start: days[runStart].date, end: days[days.length - 1].date, len: run, sIdx: runStart, eIdx: days.length - 1 });

  let curStreak = 0;
  let endIdx = days.length - 1;
  if (endIdx >= 0 && days[endIdx].count === 0) endIdx--;
  for (let i = endIdx; i >= 0; i--) { if (days[i].count > 0) curStreak++; else break; }

  const weeklyTotals = weeks.map((w) => w.days.reduce((s, d) => s + d.count, 0));
  const weeklyMax = Math.max(1, ...weeklyTotals);
  const rolling4 = weeklyTotals.map((_, i) => {
    const lo = Math.max(0, i - 3);
    let sum = 0; for (let j = lo; j <= i; j++) sum += weeklyTotals[j];
    return sum / (i - lo + 1);
  });
  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];
  const weekdayActive = [0, 0, 0, 0, 0, 0, 0];
  days.forEach((d) => { weekdayTotals[d.weekday] += d.count; if (d.count > 0) weekdayActive[d.weekday]++; });

  const mNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const mMap = new Map();
  days.forEach((d) => {
    const key = d.date.slice(0, 7);
    const mm = Number(key.slice(5, 7));
    const yy = key.slice(2, 4);
    const cur = mMap.get(key) || { key, mm, yy, label: mNames[mm - 1] + " " + yy, short: mNames[mm - 1], count: 0, days: 0, active: 0 };
    cur.count += d.count; cur.days++; if (d.count > 0) cur.active++;
    mMap.set(key, cur);
  });
  const monthlyTotals = Array.from(mMap.values());
  const cumWeekly = []; let acc = 0;
  weeklyTotals.forEach((v) => { acc += v; cumWeekly.push(acc); });

  return {
    login: data.login,
    fetchedAt: data.fetchedAt,
    span: (days[0] ? days[0].date : "") + " to " + (days[days.length - 1] ? days[days.length - 1].date : ""),
    totals: data.totals,
    topLangs: data.topLangs || [],
    weeks, days, level, lvCounts, q1, q2, q3,
    activeDays, curStreak, longestStreak, peak, streakRuns,
    weeklyTotals, weeklyMax, rolling4, cumWeekly,
    weekdayTotals, weekdayActive, monthlyTotals
  };
}

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const fmt = (n) => Number(n).toLocaleString("en-US");
export const f1 = (n) => Number(n).toFixed(1);

export function tx(x, y, txt, fill, size = 12, weight = 600, anchor = "start", font = MONO, extra = "") {
  const sz = Math.max(11.5, size);
  return '<text x="' + f1(x) + '" y="' + f1(y) + '" fill="' + fill + '" font-family="' + font + '" font-size="' + sz + '" font-weight="' + weight + '" text-anchor="' + anchor + '"' + (extra ? " " + extra : "") + ">" + esc(txt) + "</text>";
}

export function cellColor(p, lv) {
  const idx = Math.max(0, Math.min(4, Number(lv) || 0));
  if (Array.isArray(p.levels) && p.levels.length >= 5) {
    const op = (Array.isArray(p.lvOpacity) && p.lvOpacity[idx] !== undefined) ? String(p.lvOpacity[idx]) : "1";
    return { f: p.levels[idx], o: op };
  }
  if (idx === 0) return { f: p.grid, o: "1" };
  if (idx === 1) return { f: p.cyan, o: "0.38" };
  if (idx === 2) return { f: p.cyan, o: "0.60" };
  if (idx === 3) return { f: p.cyan, o: "0.82" };
  return { f: p.cyan, o: "1" };
}

export function tierAccent(p, tier) {
  if (tier === "Foundations") return p.mute;
  if (tier === "Telemetry") return p.cyan;
  if (tier === "Analytical") return p.indigo;
  if (tier === "Flagships") return p.green;
  return p.cyan;
}

export function gridMetrics(d, x0 = 58, maxW = 830, y0 = 92) {
  const cols = Math.max(52, d.weeks.length);
  const step = Math.min(15.6, maxW / cols);
  const size = Math.max(9.5, Math.min(12.2, step - 3.2));
  return { x0, y0, step, size, right: x0 + (d.weeks.length - 1) * step + size };
}

export function baseGridCoords(d, gm) {
  const out = [];
  d.weeks.forEach((w, wi) => w.days.forEach((dy) => {
    out.push({ x: gm.x0 + wi * gm.step, y: gm.y0 + dy.weekday * gm.step, wi, wd: dy.weekday, count: dy.count, date: dy.date, lv: d.level(dy.count), size: gm.size });
  }));
  return out;
}

export function monthTicksPal(d, p, x0, step, y) {
  const mShort = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  let lastM = "", lastWi = -10;
  const parts = [];
  d.weeks.forEach((w, wi) => {
    if (!w.days.length) return;
    const m = w.days[0].date.slice(5, 7);
    if (m !== lastM) {
      if ((wi === 0 || wi - lastWi >= 3) && wi < d.weeks.length - 2) {
        parts.push(tx(x0 + wi * step, y, mShort[Number(m) - 1], p.mute, 11.5, 500, "start", MONO));
        lastWi = wi;
      }
      lastM = m;
    }
  });
  return parts.join("");
}

export function renderGridLegend(p, x, y) {
  let s = tx(x, y + 10, "Less", p.mute, 11.5, 500, "start", MONO);
  for (let i = 0; i < 5; i++) {
    const c = cellColor(p, i);
    s += '<rect x="' + (x + 36 + i * 16) + '" y="' + y + '" width="12" height="12" rx="3" fill="' + c.f + '" fill-opacity="' + c.o + '" stroke="' + p.border + '" stroke-width="0.6"/>';
  }
  s += tx(x + 120, y + 10, "More", p.mute, 11.5, 500, "start", MONO);
  return s;
}

export function buildOrthogonalTrace(pts) {
  if (!pts.length) return "";
  let s = "M" + f1(pts[0].x) + "," + f1(pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const mx = (a.x + b.x) / 2;
    s += " L" + f1(mx) + "," + f1(a.y) + " L" + f1(mx) + "," + f1(b.y) + " L" + f1(b.x) + "," + f1(b.y);
  }
  return s;
}

export function safeLangLabel(topLangs) {
  if (!topLangs || !topLangs.length) return "Active";
  const abbr = { TypeScript: "TS", JavaScript: "JS", PowerShell: "PS1", Markdown: "MD", Python: "Py", Kotlin: "Kt", ObjectiveC: "ObjC", "C++": "C++", "C#": "C#" };
  const names = topLangs.slice(0, 2).map((x) => x.name);
  const full = names.join(" · ");
  if (full.length <= 19) return full;
  const short = names.map((n) => abbr[n] || n.slice(0, 7)).join(" · ");
  if (short.length <= 19) return short;
  return names[0].slice(0, 19);
}

export function svgWrap(spec, p, d, body, css = "", h = 260, footL = "", footR = "", opts = {}) {
  const W = 920;
  const clipId = "clip-" + spec.id;
  const hasMotion = css.includes("@keyframes");
  const reduced = hasMotion ? "@media (prefers-reduced-motion: reduce){.m,.ms{animation:none!important;stroke-dashoffset:0!important;opacity:1!important}}" : "";
  const styleBlock = (css || reduced) ? ("<style>" + css + reduced + "</style>") : "";
  const accent = tierAccent(p, spec.tier);
  const pillTxt = spec.tier.toUpperCase() + "  ·  " + (spec.motion ? "MOTION" : "STATIC");
  const pillW = Math.max(138, pillTxt.length * 7.6 + 22);
  const fl = footL || (d.login + " · " + d.span);
  const fr = footR || (fmt(d.totals.total) + " total · " + d.curStreak + "d streak · peak " + d.peak.count);
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + h + '" width="' + W + '" height="' + h + '" role="img" aria-label="' + esc(spec.title + " - " + spec.desc) + '">',
    styleBlock,
    '<defs><clipPath id="' + clipId + '"><rect x="28" y="66" width="864" height="' + (h - 104) + '" rx="4"/></clipPath></defs>',
    '<rect x="1" y="1" width="' + (W - 2) + '" height="' + (h - 2) + '" rx="14" fill="' + p.bg + '" stroke="' + p.border + '" stroke-width="1.5"/>',
    '<rect x="14" y="12" width="' + (W - 28) + '" height="' + (h - 24) + '" rx="10" fill="' + p.panel + '" stroke="' + p.border + '" stroke-width="1"/>',
    tx(30, 36, opts.clean ? spec.title : (spec.id + " · " + spec.title), p.ink, 14.5, 700, "start", SANS),
    tx(30, 54, opts.clean ? (d.login + " · " + d.span) : (spec.origin + " — " + spec.desc), p.mute, 11.5, 500, "start", SANS),
    ...(opts.clean ? (opts.headerExtra ? [opts.headerExtra] : []) : [
      '<rect x="' + (W - 30 - pillW) + '" y="22" width="' + f1(pillW) + '" height="24" rx="12" fill="' + p.card + '" stroke="' + accent + '" stroke-width="1"/>',
      tx(W - 30 - pillW / 2, 38, pillTxt, accent, 11.5, 700, "middle", MONO)
    ]),
    '<line x1="28" y1="64" x2="' + (W - 28) + '" y2="64" stroke="' + p.border + '" stroke-width="1"/>',
    body,
    '<line x1="28" y1="' + (h - 36) + '" x2="' + (W - 28) + '" y2="' + (h - 36) + '" stroke="' + p.border + '" stroke-width="1"/>',
    tx(30, h - 19, fl, p.mute, 11.5, 500, "start", MONO),
    tx(W - 30, h - 19, fr, p.ink2, 11.5, 600, "end", MONO),
    "</svg>"
  ].filter(Boolean).join("\n") + "\n";
}
