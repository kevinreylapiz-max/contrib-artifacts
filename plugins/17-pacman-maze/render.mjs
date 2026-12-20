import { MONO, SANS, fmt, f1, tx, cellColor } from "../../src/core.mjs";

function dijkstraPath(cols, rows, gridCount, start, goal) {
  const N = cols * rows;
  const idx = (w, r) => w * rows + r;
  const dist = new Float64Array(N);
  const prev = new Int32Array(N);
  const used = new Uint8Array(N);
  dist.fill(1e9);
  prev.fill(-1);
  const sIdx = idx(start.w, start.wd);
  const gIdx = idx(goal.w, goal.wd);
  dist[sIdx] = 0;

  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let step = 0; step < N; step++) {
    let u = -1, best = 1e9;
    for (let i = 0; i < N; i++) {
      if (!used[i] && dist[i] < best) { best = dist[i]; u = i; }
    }
    if (u < 0 || u === gIdx) break;
    used[u] = 1;
    const uw = Math.floor(u / rows);
    const ur = u % rows;
    for (let di = 0; di < 4; di++) {
      const nw = uw + dirs[di][0];
      const nr = ur + dirs[di][1];
      if (nw < 0 || nw >= cols || nr < 0 || nr >= rows) continue;
      const v = idx(nw, nr);
      const cost = gridCount[v] > 0 ? 1 : 4;
      const alt = dist[u] + cost;
      if (alt < dist[v]) { dist[v] = alt; prev[v] = u; }
    }
  }

  const out = [];
  let cur = gIdx;
  while (cur >= 0) {
    out.push({ w: Math.floor(cur / rows), wd: cur % rows });
    if (cur === sIdx) break;
    cur = prev[cur];
  }
  out.reverse();
  return out.length ? out : [start, goal];
}

function angleOf(a, b) {
  if (b.w > a.w) return 0;
  if (b.w < a.w) return 180;
  if (b.wd > a.wd) return 90;
  return 270;
}

function fmtNum(n) {
  const s = Number(n).toFixed(1);
  return s === "-0.0" ? "0.0" : s;
}

export default function render(p, d) {
  const cols = Math.max(1, d.weeks.length);
  const rows = 7;
  const gridCount = new Int32Array(cols * rows);
  const active = [];
  d.weeks.forEach((wk, w) => {
    wk.days.forEach((dy) => {
      if (dy.weekday >= 0 && dy.weekday < rows) {
        const c = Number(dy.count || 0);
        gridCount[w * rows + dy.weekday] = c;
        if (c > 0) active.push({ w, wd: dy.weekday, count: c, date: dy.date, lv: d.level(c) });
      }
    });
  });

  // Select up to 16 well-spaced high-signal targets across the year, always including peak
  const peakKey = d.peak.wi + ":" + d.peak.weekday;
  const targets = [];
  const chosenKeys = new Set();
  if (active.length) {
    const byWeek = [...active].sort((a, b) => a.w - b.w || b.count - a.count);
    const maxTargets = Math.min(16, byWeek.length);
    const stride = byWeek.length / maxTargets;
    for (let i = 0; i < maxTargets; i++) {
      const lo = Math.floor(i * stride);
      const hi = Math.max(lo + 1, Math.floor((i + 1) * stride));
      let best = byWeek[lo];
      for (let j = lo; j < Math.min(hi, byWeek.length); j++) {
        if (byWeek[j].count > best.count) best = byWeek[j];
      }
      const key = best.w + ":" + best.wd;
      if (!chosenKeys.has(key)) { chosenKeys.add(key); targets.push(best); }
    }
    if (!chosenKeys.has(peakKey)) {
      const pk = active.find((a) => (a.w + ":" + a.wd) === peakKey);
      if (pk) { targets.push(pk); chosenKeys.add(peakKey); }
    }
    targets.sort((a, b) => a.w - b.w || a.wd - b.wd);
  }

  // Build closed weighted BFS path visiting all selected targets (zero wall-skipping)
  let route = [];
  if (targets.length >= 2) {
    route.push({ w: targets[0].w, wd: targets[0].wd });
    for (let i = 0; i < targets.length - 1; i++) {
      const seg = dijkstraPath(cols, rows, gridCount, targets[i], targets[i + 1]);
      for (let k = 1; k < seg.length; k++) route.push(seg[k]);
    }
    const back = dijkstraPath(cols, rows, gridCount, targets[targets.length - 1], targets[0]);
    for (let k = 1; k < back.length; k++) route.push(back[k]);
  } else {
    const rowMid = 3;
    const wMax = Math.max(1, cols - 1);
    for (let w = 0; w <= wMax; w++) route.push({ w, wd: rowMid });
    for (let w = wMax - 1; w >= 0; w--) route.push({ w, wd: rowMid });
  }

  // Arena layout inside 920x280 safe frame (x:42..878, y:96..230)
  const arX = 42, arY = 96, arW = 836, arH = 134;
  const innerPadX = 14;
  const step = Math.min(15.0, (arW - innerPadX * 2) / Math.max(52, cols));
  const gx0 = arX + (arW - cols * step) / 2;
  const gy0 = arY + (arH - rows * step) / 2;
  const cx = (w) => gx0 + w * step + step / 2;
  const cy = (wd) => gy0 + wd * step + step / 2;

  const startPt = route[0];
  const sx = cx(startPt.w);
  const sy = cy(startPt.wd);
  const totalSteps = Math.max(1, route.length - 1);

  // Record first arrival fraction per visited cell so pellets vanish cleanly on touch
  const eatFrac = new Map();
  for (let i = 0; i < route.length; i++) {
    const key = route[i].w + ":" + route[i].wd;
    if (!eatFrac.has(key) && gridCount[route[i].w * rows + route[i].wd] > 0) {
      eatFrac.set(key, i / totalSteps);
    }
  }

  // Compress route to corner waypoints for sleek CSS keyframes
  const moveStops = [];
  const rotStops = [];
  let prevDir = route.length > 1 ? angleOf(route[0], route[1]) : 0;
  moveStops.push({ pct: 0, dx: 0, dy: 0 });
  rotStops.push({ pct: 0, deg: prevDir });
  for (let i = 1; i < route.length; i++) {
    const isLast = i === route.length - 1;
    const pct = (i / totalSteps) * 100;
    const dIn = angleOf(route[i - 1], route[i]);
    const dOut = !isLast ? angleOf(route[i], route[i + 1]) : dIn;
    if (isLast || dOut !== dIn) {
      moveStops.push({ pct, dx: cx(route[i].w) - sx, dy: cy(route[i].wd) - sy });
      if (!isLast && dOut !== prevDir) {
        rotStops.push({ pct, deg: dOut });
        prevDir = dOut;
      }
    }
  }
  if (moveStops[moveStops.length - 1].pct < 100) {
    moveStops.push({ pct: 100, dx: 0, dy: 0 });
  }

  const dedupeStops = (arr, fmtFn) => {
    const seen = new Set();
    const lines = [];
    for (const s of arr) {
      const k = s.pct.toFixed(1);
      if (seen.has(k)) continue;
      seen.add(k);
      lines.push(k + "%{" + fmtFn(s) + "}");
    }
    return lines.join("");
  };

  const pacCycle = Math.max(14, Math.min(26, Math.round(totalSteps * 0.14))).toFixed(0);
  let css = "";
  css += "@keyframes pacMove{" + dedupeStops(moveStops, (s) => "transform:translate(" + fmtNum(s.dx) + "px," + fmtNum(s.dy) + "px)") + "}";
  css += "@keyframes pacRot{" + dedupeStops(rotStops, (s) => "transform:rotate(" + s.deg + "deg)") + "}";
  css += "@keyframes jawTop{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-32deg)}}";
  css += "@keyframes jawBot{0%,100%{transform:rotate(0deg)}50%{transform:rotate(32deg)}}";
  css += "@keyframes powPulse{0%,100%{opacity:0.35;transform:scale(0.85)}50%{opacity:0.95;transform:scale(1.22)}}";

  // 16 pellet-eat keyframes so cleared pellets disappear at arrival and respawn at cycle end
  const bucketCount = 16;
  for (let b = 0; b < bucketCount; b++) {
    const hitPct = Math.max(1, Math.min(93, Math.round(((b + 0.5) / bucketCount) * 95)));
    const before = Math.max(0.5, hitPct - 0.6);
    css += "@keyframes pe" + b + "{0%," + before + "%{opacity:1}" + hitPct + "%,95%{opacity:0.08}98.5%,100%{opacity:1}}";
  }

  // Two lane-bound ghosts along safe open corridors
  const g1w0 = Math.max(2, Math.floor(cols * 0.15));
  const g1w1 = Math.min(cols - 3, Math.floor(cols * 0.52));
  const g1x0 = cx(g1w0), g1y0 = cy(1);
  const g1dx = cx(g1w1) - g1x0;
  css += "@keyframes g1Move{0%,100%{transform:translate(0px,0px)}50%{transform:translate(" + fmtNum(g1dx) + "px,0px)}}";

  const g2w0 = Math.max(4, Math.floor(cols * 0.62));
  const g2w1 = Math.min(cols - 2, Math.floor(cols * 0.90));
  const g2x0 = cx(g2w0), g2y0 = cy(2);
  const g2dx = cx(g2w1) - g2x0;
  const g2dy = cy(5) - g2y0;
  css += "@keyframes g2Move{0%,100%{transform:translate(0px,0px)}30%{transform:translate(" + fmtNum(g2dx) + "px,0px)}50%{transform:translate(" + fmtNum(g2dx) + "px," + fmtNum(g2dy) + "px)}80%{transform:translate(0px," + fmtNum(g2dy) + "px)}}";

  css += ".pac-move{animation:pacMove " + pacCycle + "s linear infinite;transform-box:view-box}";
  css += ".pac-rot{animation:pacRot " + pacCycle + "s step-end infinite;transform-box:fill-box;transform-origin:50% 50%}";
  css += ".pac-top{animation:jawTop 0.34s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 50%}";
  css += ".pac-bot{animation:jawBot 0.34s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 50%}";
  css += ".pow-ring{animation:powPulse 1.4s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 50%}";
  css += ".g1{animation:g1Move 9s ease-in-out infinite;transform-box:view-box}";
  css += ".g2{animation:g2Move 11s linear infinite;transform-box:view-box}";
  for (let b = 0; b < bucketCount; b++) {
    css += ".pe" + b + "{animation:pe" + b + " " + pacCycle + "s linear infinite}";
  }

  let b = "";
  // HUD strip (y: 72..90)
  b += tx(44, 86, "STAGE 01  ·  BFS CORRIDOR SOLVER", p.green, 11.5, 700, "start", MONO);
  b += tx(460, 86, "CLEARED/LOOP: " + eatFrac.size + " / " + active.length + " CELLS", p.ink2, 11.5, 600, "middle", MONO);
  b += tx(876, 86, "POWER: " + d.peak.count + " (" + d.peak.date + ")", p.cyan, 11.5, 700, "end", MONO);

  // Arena frame + subtle inner rails
  b += '<rect x="' + arX + '" y="' + arY + '" width="' + arW + '" height="' + arH + '" rx="8" fill="' + p.bg + '" stroke="' + p.borderHi + '" stroke-width="1.2"/>';
  b += '<line x1="' + (arX + 12) + '" y1="' + f1(arY + 7) + '" x2="' + (arX + arW - 12) + '" y2="' + f1(arY + 7) + '" stroke="' + p.border + '" stroke-width="1"/>';
  b += '<line x1="' + (arX + 12) + '" y1="' + f1(arY + arH - 7) + '" x2="' + (arX + arW - 12) + '" y2="' + f1(arY + arH - 7) + '" stroke="' + p.border + '" stroke-width="1"/>';

  // Grid slots & pellets clipped cleanly inside SVG panel clipPath
  b += '<g clip-path="url(#clip-17)">';

  // Subtle route bread-crumb trail so viewers can read the real solved path even in static mode
  const trailPts = route.map((pt) => f1(cx(pt.w)) + "," + f1(cy(pt.wd))).join(" ");
  b += '<polyline points="' + trailPts + '" fill="none" stroke="' + p.borderHi + '" stroke-width="1.1" stroke-opacity="0.45" stroke-linejoin="round" stroke-linecap="round"/>';

  for (let w = 0; w < cols; w++) {
    for (let wd = 0; wd < rows; wd++) {
      const cnt = gridCount[w * rows + wd];
      const x = cx(w);
      const y = cy(wd);
      if (cnt <= 0) {
        const bs = 5.4;
        b += '<rect x="' + f1(x - bs / 2) + '" y="' + f1(y - bs / 2) + '" width="' + bs + '" height="' + bs + '" rx="1.4" fill="' + p.card + '" stroke="' + p.border + '" stroke-width="0.6"/>';
      } else {
        const lv = d.level(cnt);
        const col = cellColor(p, lv);
        const isPeak = (w === d.peak.wi && wd === d.peak.weekday);
        const rad = isPeak ? 4.3 : (lv === 1 ? 1.9 : lv === 2 ? 2.6 : lv === 3 ? 3.2 : 3.7);
        const key = w + ":" + wd;
        const ef = eatFrac.get(key);
        const cls = ef !== undefined ? (' class="m pe' + Math.min(bucketCount - 1, Math.floor(ef * bucketCount)) + '"') : "";
        if (isPeak) {
          b += '<circle class="m pow-ring" cx="' + f1(x) + '" cy="' + f1(y) + '" r="6.4" fill="none" stroke="' + p.green + '" stroke-width="1.2"/>';
          b += '<circle' + cls + ' cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + rad + '" fill="' + p.green + '"/>';
        } else {
          b += '<circle' + cls + ' cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + rad + '" fill="' + col.f + '" fill-opacity="' + col.o + '"/>';
        }
      }
    }
  }

  // Helper for classic scalloped ghost sprite centered at (0,0)
  const ghostBody = (color) =>
    '<path d="M-5.8,5.8 L-5.8,-1 A5.8,5.8 0 0,1 5.8,-1 L5.8,5.8 L3.8,4 L1.9,5.8 L0,4 L-1.9,5.8 L-3.8,4 Z" fill="' + color + '" stroke="' + p.bg + '" stroke-width="0.7"/>' +
    '<circle cx="-2.1" cy="-1.2" r="1.6" fill="' + p.ink + '"/>' +
    '<circle cx="2.1" cy="-1.2" r="1.6" fill="' + p.ink + '"/>' +
    '<circle cx="-1.6" cy="-1.2" r="0.8" fill="' + p.bg + '"/>' +
    '<circle cx="2.6" cy="-1.2" r="0.8" fill="' + p.bg + '"/>';

  b += '<g transform="translate(' + f1(g1x0) + ',' + f1(g1y0) + ')"><g class="m g1">' + ghostBody(p.indigo) + "</g></g>";
  b += '<g transform="translate(' + f1(g2x0) + ',' + f1(g2y0) + ')"><g class="m g2">' + ghostBody(p.cyan) + "</g></g>";

  // Pac-Man anchored at real start cell (static/reduced-motion safe)
  b += '<g transform="translate(' + f1(sx) + ',' + f1(sy) + ')">';
  b += '<g class="m pac-move"><g class="m pac-rot">';
  b += '<circle cx="0" cy="0" r="7" fill="' + p.bg + '" fill-opacity="0"/>';
  b += '<g class="m pac-top"><circle cx="0" cy="0" r="7" fill="' + p.green + '" fill-opacity="0"/><path d="M0,0 L7,0 A7,7 0 1,0 -6.06,3.5 Z" fill="' + p.green + '"/></g>';
  b += '<g class="m pac-bot"><circle cx="0" cy="0" r="7" fill="' + p.green + '" fill-opacity="0"/><path d="M0,0 L7,0 A7,7 0 1,1 -6.06,-3.5 Z" fill="' + p.green + '"/></g>';
  b += "</g></g></g>";
  b += "</g>";

  const footL = d.login + " · BFS path: " + route.length + " steps · " + targets.length + " target nodes · zero SMIL";
  const footR = fmt(d.totals.total) + " total · " + d.curStreak + "d streak · peak " + d.peak.count;
  return { b, css, footL, footR };
}
