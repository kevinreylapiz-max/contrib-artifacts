import { MONO, fmt, f1, tx, cellColor } from "../../src/core.mjs";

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

  // Select up to 18 high-signal targets across the year, always including peak
  const peakKey = d.peak.wi + ":" + d.peak.weekday;
  const targets = [];
  const chosenKeys = new Set();
  if (active.length) {
    const byWeek = [...active].sort((a, b) => a.w - b.w || b.count - a.count);
    const maxTargets = Math.min(18, byWeek.length);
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
    const wMax = Math.max(1, cols - 1);
    for (let w = 0; w <= wMax; w++) route.push({ w, wd: 2 });
    for (let w = wMax; w >= 0; w--) route.push({ w, wd: 4 });
    route.push({ w: 0, wd: 3 }, { w: 0, wd: 2 });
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

  const eatFrac = new Map();
  for (let i = 0; i < route.length; i++) {
    const key = route[i].w + ":" + route[i].wd;
    if (!eatFrac.has(key) && gridCount[route[i].w * rows + route[i].wd] > 0) {
      eatFrac.set(key, i / totalSteps);
    }
  }

  const moveStops = [{ pct: 0, dx: 0, dy: 0 }];
  for (let i = 1; i < route.length; i++) {
    const isLast = i === route.length - 1;
    const prev = route[i - 1];
    const cur = route[i];
    const next = !isLast ? route[i + 1] : null;
    const dirChanged = !next || (cur.w - prev.w !== next.w - cur.w) || (cur.wd - prev.wd !== next.wd - cur.wd);
    if (isLast || dirChanged) {
      moveStops.push({
        pct: (i / totalSteps) * 100,
        dx: cx(cur.w) - sx,
        dy: cy(cur.wd) - sy
      });
    }
  }
  if (moveStops[moveStops.length - 1].pct < 100) {
    moveStops.push({ pct: 100, dx: 0, dy: 0 });
  }

  const seenPct = new Set();
  const kfLines = [];
  for (const s of moveStops) {
    const k = s.pct.toFixed(1);
    if (seenPct.has(k)) continue;
    seenPct.add(k);
    kfLines.push(k + "%{transform:translate(" + fmtNum(s.dx) + "px," + fmtNum(s.dy) + "px)}");
  }

  const cycle = Math.max(14, Math.min(26, Math.round(totalSteps * 0.13)));
  const segDelay = Number((cycle / Math.max(40, totalSteps) * 1.15).toFixed(2));
  const bucketCount = 16;

  let css = "";
  css += "@keyframes snkMove{" + kfLines.join("") + "}";
  css += "@keyframes snkPulse{0%,100%{opacity:0.35;transform:scale(0.86)}50%{opacity:0.95;transform:scale(1.22)}}";
  css += "@keyframes snkTrace{0%{stroke-dashoffset:100}100%{stroke-dashoffset:0}}";
  for (let i = 0; i < bucketCount; i++) {
    const hitPct = Math.max(1, Math.min(93, Math.round(((i + 0.5) / bucketCount) * 95)));
    const before = Math.max(0.5, hitPct - 0.6);
    css += "@keyframes se" + i + "{0%," + before + "%{opacity:1}" + hitPct + "%,95%{opacity:0.12}98.5%,100%{opacity:1}}";
  }

  css += ".snk-seg{animation:snkMove " + cycle + "s linear infinite;transform-box:view-box}";
  for (let s = 1; s <= 5; s++) {
    css += ".snk-s" + s + "{animation-delay:-" + (segDelay * s).toFixed(2) + "s}";
  }
  css += ".snk-ring{animation:snkPulse 1.5s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 50%}";
  css += ".snk-trace{stroke-dasharray:14 86;animation:snkTrace " + cycle + "s linear infinite}";
  for (let i = 0; i < bucketCount; i++) {
    css += ".se" + i + "{animation:se" + i + " " + cycle + "s linear infinite}";
  }

  let b = "";
  b += tx(44, 86, "ARCADE 03  ·  WEIGHTED SNAKE SOLVER", p.cyan, 11.5, 700, "start", MONO);
  b += tx(460, 86, "EATEN/LOOP: " + eatFrac.size + " / " + active.length + " CELLS", p.ink2, 11.5, 600, "middle", MONO);
  b += tx(876, 86, "PEAK APPLE: " + d.peak.count + " (" + d.peak.date + ")", p.green, 11.5, 700, "end", MONO);

  b += '<rect x="' + arX + '" y="' + arY + '" width="' + arW + '" height="' + arH + '" rx="8" fill="' + p.bg + '" stroke="' + p.borderHi + '" stroke-width="1.2"/>';

  b += '<g clip-path="url(#clip-23)">';

  const trailPts = route.map((pt) => f1(cx(pt.w)) + "," + f1(cy(pt.wd))).join(" ");
  b += '<polyline points="' + trailPts + '" fill="none" stroke="' + p.border + '" stroke-width="1" stroke-opacity="0.6" stroke-linejoin="round" stroke-linecap="round"/>';
  b += '<polyline class="m ms snk-trace" pathLength="100" points="' + trailPts + '" fill="none" stroke="' + p.cyan + '" stroke-width="2" stroke-opacity="0.7" stroke-linejoin="round" stroke-linecap="round"/>';

  const cellSize = Math.max(8, step - 3.2);
  for (let w = 0; w < cols; w++) {
    for (let wd = 0; wd < rows; wd++) {
      const cnt = gridCount[w * rows + wd];
      const x = cx(w);
      const y = cy(wd);
      if (cnt <= 0) {
        b += '<rect x="' + f1(x - cellSize / 2) + '" y="' + f1(y - cellSize / 2) + '" width="' + f1(cellSize) + '" height="' + f1(cellSize) + '" rx="2" fill="' + p.card + '" stroke="' + p.border + '" stroke-width="0.6"/>';
      } else {
        const lv = d.level(cnt);
        const col = cellColor(p, lv);
        const isPeak = (w === d.peak.wi && wd === d.peak.weekday);
        const ef = eatFrac.get(w + ":" + wd);
        const cls = ef !== undefined ? (' class="m se' + Math.min(bucketCount - 1, Math.floor(ef * bucketCount)) + '"') : "";
        if (isPeak) {
          b += '<circle class="m snk-ring" cx="' + f1(x) + '" cy="' + f1(y) + '" r="6.4" fill="none" stroke="' + p.green + '" stroke-width="1.2"/>';
          b += '<rect' + cls + ' x="' + f1(x - cellSize / 2) + '" y="' + f1(y - cellSize / 2) + '" width="' + f1(cellSize) + '" height="' + f1(cellSize) + '" rx="2.4" fill="' + p.green + '"/>';
        } else {
          b += '<rect' + cls + ' x="' + f1(x - cellSize / 2) + '" y="' + f1(y - cellSize / 2) + '" width="' + f1(cellSize) + '" height="' + f1(cellSize) + '" rx="2" fill="' + col.f + '" fill-opacity="' + col.o + '"/>';
        }
      }
    }
  }

  // Multi-segment snake anchored at start cell (tail drawn first, head on top)
  const segSpecs = [
    { cls: "snk-s5", r: 2.8, fill: p.indigo, op: "0.55" },
    { cls: "snk-s4", r: 3.3, fill: p.indigo, op: "0.70" },
    { cls: "snk-s3", r: 3.8, fill: p.cyan, op: "0.80" },
    { cls: "snk-s2", r: 4.3, fill: p.cyan, op: "0.90" },
    { cls: "snk-s1", r: 4.8, fill: p.cyan, op: "0.96" }
  ];
  for (const seg of segSpecs) {
    b += '<g transform="translate(' + f1(sx) + ',' + f1(sy) + ')"><g class="m snk-seg ' + seg.cls + '">';
    b += '<circle cx="0" cy="0" r="' + seg.r + '" fill="' + seg.fill + '" fill-opacity="' + seg.op + '"/>';
    b += "</g></g>";
  }

  // Snake head with crisp eyes
  b += '<g transform="translate(' + f1(sx) + ',' + f1(sy) + ')"><g class="m snk-seg">';
  b += '<circle cx="0" cy="0" r="5.6" fill="' + p.green + '" stroke="' + p.bg + '" stroke-width="0.9"/>';
  b += '<circle cx="2" cy="-2" r="1.3" fill="' + p.bg + '"/>';
  b += '<circle cx="2" cy="2" r="1.3" fill="' + p.bg + '"/>';
  b += "</g></g>";

  b += "</g>";

  const footL = d.login + " · snake path: " + route.length + " steps · " + targets.length + " targets · zero SMIL";
  const footR = fmt(d.totals.total) + " total · " + d.curStreak + "d streak · peak " + d.peak.count;
  return { b, css, footL, footR };
}
