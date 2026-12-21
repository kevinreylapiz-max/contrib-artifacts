import { fmt, f1, tx, cellColor, gridMetrics, baseGridCoords, monthTicksPal, buildOrthogonalTrace } from "../../src/core.mjs";

function escXml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function pctLabel(val, denom) {
  if (!denom || denom <= 0) return "0.0%";
  const pct = (val / denom) * 100;
  if (pct > 0 && pct < 0.1) return "<0.1%";
  return pct.toFixed(1) + "%";
}

function fmtBytes(n) {
  const v = Number(n || 0);
  if (v >= 1000000) return (v / 1000000).toFixed(1) + " MB";
  if (v >= 1000) return Math.round(v / 1000) + " KB";
  return v + " B";
}

export default function render(p, d) {
  const gm = gridMetrics(d, 58, 830, 92);
  const cells = baseGridCoords(d, gm);
  const t = d.totals || d;
  const total = Number(t.total || 0);
  const restricted = Number(t.restricted || 0);
  const commits = Number(t.commits || 0);
  const prs = Number(t.prs || 0);
  const issues = Number(t.issues || 0);
  const reposCreated = Number(t.reposCreated || 0);
  const publicRepos = Number(t.publicRepos || 0);
  const stars = Number(t.stars || 0);
  const peakDate = (d.peak && d.peak.date) ? String(d.peak.date) : "";
  const peakCount = (d.peak && d.peak.count) ? Number(d.peak.count) : 0;
  const _allDays = (Array.isArray(d.weeks) ? d.weeks : []).flatMap((w) => Array.isArray(w.days) ? w.days : (Array.isArray(w.contributionDays) ? w.contributionDays : []));
  let _fbActive = 0, _fbBest = 0, _fbCur = 0;
  for (const _dy of _allDays) { const _c = Number(_dy.count !== undefined ? _dy.count : (_dy.contributionCount || 0)); if (_c > 0) { _fbActive++; _fbCur++; if (_fbCur > _fbBest) _fbBest = _fbCur; } else { _fbCur = 0; } }
  const activeDays = (typeof d.activeDays === "number") ? d.activeDays : _fbActive;
  const longestStreak = (typeof d.longestStreak === "number") ? d.longestStreak : _fbBest;

  let b = "";
  b += "<defs>";
  b += '<clipPath id="dash-heat-clip"><rect x="54" y="88" width="840" height="114" rx="4" /></clipPath>';
  b += '<clipPath id="dash-mix-clip"><rect x="32" y="272" width="272" height="10" rx="5" /></clipPath>';
  b += '<clipPath id="dash-spark-clip"><rect x="622" y="268" width="270" height="54" rx="4" /></clipPath>';
  b += "</defs>";

  let css = "";
  css += "@keyframes d22Pulse{0%,100%{opacity:1}50%{opacity:.72}}";
  css += "@keyframes d22Via{0%,100%{opacity:1}50%{opacity:.42}}";
  css += "@keyframes d22Breath{0%,100%{opacity:1}50%{opacity:.82}}";
  css += "@keyframes d22Laser{0%{stroke-dashoffset:100}100%{stroke-dashoffset:0}}";
  css += "@keyframes d22Comet{0%{stroke-dashoffset:100}100%{stroke-dashoffset:0}}";
  css += "@keyframes d22Ring{0%{transform:scale(1);opacity:.82}100%{transform:scale(2.35);opacity:0}}";
  css += ".d22-shimmer{animation:d22Pulse 3.2s ease-in-out infinite}";
  css += ".d22-via{animation:d22Via 3s ease-in-out infinite}";
  css += ".d22-bar{transform-box:fill-box;transform-origin:left center;animation:d22Breath 5.2s ease-in-out infinite}";
  css += ".d22-laser{animation:d22Laser 4.8s linear infinite}";
  css += ".d22-comet{stroke-dasharray:22 78;stroke-dashoffset:0;animation:d22Comet 5s linear infinite}";
  css += ".d22-ring{transform-box:fill-box;transform-origin:center;animation:d22Ring 2.6s ease-out infinite}";
  css += "@media (prefers-reduced-motion: reduce){.d22-shimmer,.d22-via,.d22-bar,.d22-laser,.d22-comet,.d22-ring{animation:none!important}.d22-laser,.d22-comet,.d22-ring{opacity:0!important}}";

  b += monthTicksPal(d, p, gm.x0, gm.step, 84);
  b += tx(48, 102, "Sun", p.mute, 11.5, 500, "end");
  b += tx(48, 102 + gm.step * 2, "Tue", p.mute, 11.5, 500, "end");
  b += tx(48, 102 + gm.step * 4, "Thu", p.mute, 11.5, 500, "end");
  b += tx(48, 102 + gm.step * 6, "Sat", p.mute, 11.5, 500, "end");

  b += '<g clip-path="url(#dash-heat-clip)">';
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    const cl = cellColor(p, c.lv);
    const isPeak = peakDate !== "" && c.date === peakDate && peakCount > 0;
    const col = isPeak ? p.green : cl.f;
    const op = isPeak ? "1" : cl.o;
    const strokeCol = isPeak ? p.ink : (c.lv >= 3 ? p.cyan : (c.lv >= 1 ? p.borderHi : p.border));
    const strokeW = isPeak ? "1.35" : (c.lv >= 4 ? "0.9" : (c.lv >= 1 ? "0.65" : "0.5"));
    const isLive = (c.lv >= 4 || isPeak);
    const del = ((c.wi + c.wd) % 14) * 0.16;
    const styleAttr = isLive ? (' style="animation-delay:' + del.toFixed(2) + 's"') : "";
    b += '<rect' + (isLive ? ' class="d22-shimmer"' : "") +
      ' x="' + f1(c.x) + '" y="' + f1(c.y) +
      '" width="' + f1(c.size) + '" height="' + f1(c.size) +
      '" rx="2.8" fill="' + col + '" fill-opacity="' + op +
      '" stroke="' + strokeCol + '" stroke-width="' + strokeW + '"' + styleAttr + ' />';
  }
  const wkNodes = [];
  const _weeksArr = Array.isArray(d.weeks) ? d.weeks : [];
  for (let wi = 0; wi < _weeksArr.length; wi++) {
    const _wDays = Array.isArray(_weeksArr[wi].days) ? _weeksArr[wi].days : (Array.isArray(_weeksArr[wi].contributionDays) ? _weeksArr[wi].contributionDays : []);
    let best = null;
    for (let di = 0; di < _wDays.length; di++) {
      const dy = _wDays[di];
      const cnt = Number(dy.count !== undefined ? dy.count : (dy.contributionCount || 0));
      const wd = typeof dy.weekday === "number" ? dy.weekday : di;
      if (cnt > 0 && (!best || cnt > best.count)) {
        best = { count: cnt, weekday: wd, date: String(dy.date || "") };
      }
    }
    if (best) {
      wkNodes.push({
        x: gm.x0 + wi * gm.step + gm.size / 2,
        y: gm.y0 + best.weekday * gm.step + gm.size / 2,
        count: best.count,
        date: best.date,
        wi
      });
    }
  }
  const _sortedCnt = wkNodes.map((n) => n.count).sort((a, z) => a - z);
  const q3Val = (typeof d.q3 === "number" && d.q3 > 0) ? d.q3 : (_sortedCnt.length > 0 ? _sortedCnt[Math.floor(_sortedCnt.length * 0.75)] : 1);
  if (wkNodes.length > 1) {
    const tr = buildOrthogonalTrace(wkNodes);
    b += '<path d="' + tr + '" fill="none" stroke="' + p.bg + '" stroke-width="2.8" stroke-opacity="0.45" stroke-linejoin="round" />';
    b += '<path d="' + tr + '" fill="none" stroke="' + p.ink2 + '" stroke-width="1.2" stroke-opacity="0.38" stroke-linejoin="round" />';
    b += '<path class="d22-laser" pathLength="100" d="' + tr + '" fill="none" stroke="' + p.cyan + '" stroke-width="4.4" stroke-opacity="0.30" stroke-dasharray="16 84" stroke-dashoffset="0" stroke-linecap="round" stroke-linejoin="round" />';
    b += '<path class="d22-laser" pathLength="100" d="' + tr + '" fill="none" stroke="' + p.cyan + '" stroke-width="2.1" stroke-dasharray="16 84" stroke-dashoffset="0" stroke-linecap="round" stroke-linejoin="round" />';
  }
  for (let i = 0; i < wkNodes.length; i++) {
    const nd = wkNodes[i];
    if (peakDate !== "" && nd.date === peakDate && peakCount > 0) {
      b += '<circle class="d22-ring" cx="' + f1(nd.x) + '" cy="' + f1(nd.y) + '" r="4.4" fill="none" stroke="' + p.green + '" stroke-width="1.4" />';
      b += '<circle class="d22-peak" cx="' + f1(nd.x) + '" cy="' + f1(nd.y) + '" r="4.2" fill="' + p.green + '" stroke="' + p.ink + '" stroke-width="1.2" />';
    } else if (nd.count >= q3Val) {
      b += '<circle class="d22-via" cx="' + f1(nd.x) + '" cy="' + f1(nd.y) + '" r="2.8" fill="' + p.cyan + '" stroke="' + p.bg + '" stroke-width="1.1" style="animation-delay:' + ((nd.wi % 6) * 0.25).toFixed(2) + 's" />';
    } else {
      b += '<circle class="d22-wpeak" cx="' + f1(nd.x) + '" cy="' + f1(nd.y) + '" r="2.0" fill="' + p.cyan + '" fill-opacity="0.85" stroke="' + p.bg + '" stroke-width="0.9" />';
    }
  }
  b += "</g>";

  b += tx(58, 214, "Less", p.mute, 11.5, 500, "start");
  for (let lv = 0; lv < 5; lv++) {
    const lcl = cellColor(p, lv);
    b += '<rect x="' + f1(94 + lv * 14) + '" y="205" width="10" height="10" rx="2.5" fill="' +
      lcl.f + '" fill-opacity="' + lcl.o + '" stroke="' + (lv === 0 ? p.border : p.borderHi) + '" stroke-width="0.6" />';
  }
  b += tx(170, 214, "More", p.mute, 11.5, 500, "start");
  b += '<line x1="210" y1="204" x2="210" y2="216" stroke="' + p.borderHi + '" stroke-width="1" />';
  b += '<circle cx="224" cy="210" r="2.6" fill="' + p.cyan + '" stroke="' + p.bg + '" stroke-width="0.9" />';
  b += tx(232, 214, "Week peak (" + wkNodes.length + ")", p.mute, 11.5, 500, "start");
  b += '<circle cx="354" cy="210" r="3.6" fill="' + p.green + '" stroke="' + p.ink + '" stroke-width="1.0" />';
  b += tx(363, 214, "Peak", p.mute, 11.5, 500, "start");
  const peakText = peakDate && peakCount > 0 ? ("Peak: " + peakDate + " (" + fmt(peakCount) + ")") : "No peak recorded";
  b += tx(888, 214, peakText + " \u00b7 Active: " + fmt(activeDays) + "d", p.ink2, 11.5, 500, "end");

  b += '<line x1="32" y1="229" x2="888" y2="229" stroke="' + p.grid + '" stroke-width="1" />';
  b += '<line x1="322" y1="244" x2="322" y2="360" stroke="' + p.grid + '" stroke-width="1" />';
  b += '<line x1="606" y1="244" x2="606" y2="360" stroke="' + p.grid + '" stroke-width="1" />';

  // Column 1: Activity Mix
  b += tx(32, 253, "ACTIVITY MIX", p.mute, 11.5, 700, "start");
  b += tx(304, 253, fmt(total) + " total", p.ink2, 11.5, 600, "end");
  b += '<rect x="32" y="259" width="24" height="2.5" rx="1.25" fill="' + p.cyan + '" />';

  const otherCount = Math.max(0, total - restricted - commits - prs - issues - reposCreated);
  const mixRows = restricted > 0
    ? [
        { label: "Private", val: restricted, col: p.indigo },
        { label: "Commits", val: commits, col: p.cyan },
        { label: "Pull Requests", val: prs, col: p.green },
        { label: "Issues & Other", val: issues + reposCreated + otherCount, col: p.borderHi }
      ]
    : [
        { label: "Commits", val: commits, col: p.cyan },
        { label: "Pull Requests", val: prs, col: p.green },
        { label: "Issues", val: issues, col: p.indigo },
        { label: "Repos & Other", val: reposCreated + otherCount, col: p.borderHi }
      ];
  const mixDenom = total > 0 ? total : 1;
  b += '<rect x="32" y="272" width="272" height="10" rx="5" fill="' + p.grid + '" />';
  b += '<g clip-path="url(#dash-mix-clip)">';
  let curX = 32;
  for (let i = 0; i < mixRows.length; i++) {
    const segW = mixRows[i].val > 0 ? Math.max(3, (mixRows[i].val / mixDenom) * 272) : 0;
    if (segW > 0) {
      b += '<rect class="d22-bar" x="' + f1(curX) + '" y="272" width="' + f1(segW) +
        '" height="10" fill="' + mixRows[i].col + '" style="animation-delay:' + f1(i * 0.4) + 's" />';
      curX += segW;
    }
  }
  b += "</g>";

  for (let i = 0; i < mixRows.length; i++) {
    const rowY = 302 + i * 18;
    b += '<circle cx="36" cy="' + (rowY - 4) + '" r="3.2" fill="' + mixRows[i].col + '" />';
    b += tx(47, rowY, mixRows[i].label, p.ink2, 11.5, 500, "start");
    b += tx(304, rowY, fmt(mixRows[i].val) + " (" + pctLabel(mixRows[i].val, mixDenom) + ")", p.ink, 11.5, 600, "end");
  }

  // Column 2: Top Languages (byte-weighted with safe repo-count fallback)
  const rawLangs = Array.isArray(d.topLangs) ? d.topLangs : [];
  const hasBytes = rawLangs.some((x) => Number(x && x.bytes) > 0);
  const langUnit = hasBytes ? "BY BYTES" : "BY REPOS";
  b += tx(340, 253, "TOP LANGUAGES", p.mute, 11.5, 700, "start");
  b += tx(588, 253, langUnit, p.indigo, 11.5, 700, "end");
  b += '<rect x="340" y="259" width="24" height="2.5" rx="1.25" fill="' + p.indigo + '" />';

  const langColors = [p.cyan, p.indigo, p.green, p.borderHi];
  const langItems = rawLangs.slice(0, 3);
  const langSum = rawLangs.reduce((s, x) => s + Number(hasBytes ? (x.bytes || 0) : (x.repos || 0)), 0) || 1;
  if (langItems.length === 0) {
    b += tx(340, 306, "No public language data yet", p.mute, 11.5, 500, "start");
  } else {
    for (let i = 0; i < langItems.length; i++) {
      const it = langItems[i];
      const name = escXml(String(it.name || "Other"));
      const val = Number(hasBytes ? (it.bytes || 0) : (it.repos || 0));
      const ratio = Math.max(0.03, Math.min(1, val / langSum));
      const rowY = 281 + i * 24;
      const rightTxt = hasBytes ? (pctLabel(val, langSum) + " \u00b7 " + fmtBytes(val)) : (fmt(val) + (val === 1 ? " repo" : " repos"));
      b += tx(340, rowY, name, p.ink, 11.5, 600, "start");
      b += tx(588, rowY, rightTxt, p.ink2, 11.5, 500, "end");
      b += '<rect x="340" y="' + (rowY + 5) + '" width="248" height="6" rx="3" fill="' + p.grid + '" />';
      b += '<rect class="d22-bar" x="340" y="' + (rowY + 5) + '" width="' + f1(ratio * 248) +
        '" height="6" rx="3" fill="' + langColors[i % langColors.length] + '" style="animation-delay:' + f1(i * 0.5) + 's" />';
    }
  }
  b += tx(340, 356, "Public repos: " + fmt(publicRepos) + " \u00b7 Stars: " + fmt(stars), p.mute, 11.5, 500, "start");

  // Column 3: Weekly Cadence Sparkline
  const wkList = Array.isArray(d.weeks) ? d.weeks : [];
  const wkTotals = wkList.map((w) => {
    const days = Array.isArray(w.days) ? w.days : (Array.isArray(w.contributionDays) ? w.contributionDays : []);
    return days.reduce((s, x) => s + Number(x.count !== undefined ? x.count : (x.contributionCount || 0)), 0);
  });
  const winSize = Math.min(20, wkTotals.length);
  const series = winSize >= 2 ? wkTotals.slice(wkTotals.length - winSize) : [0, total];
  const sMax = Math.max(1, ...series);
  const sAvg = series.reduce((s, v) => s + v, 0) / series.length;
  const x0 = 626;
  const xW = 258;
  const yBase = 316;
  const yH = 42;
  const pts = series.map((v, i) => {
    const px = x0 + (i / (series.length - 1)) * xW;
    const py = yBase - (v / sMax) * yH;
    return [px, py];
  });
  const linePath = pts.map((pt, i) => (i === 0 ? "M " : " L ") + f1(pt[0]) + " " + f1(pt[1])).join("");
  const areaPath = linePath + " L " + f1(pts[pts.length - 1][0]) + " " + yBase + " L " + f1(pts[0][0]) + " " + yBase + " Z";
  const lastPt = pts[pts.length - 1];

  b += tx(624, 253, "WEEKLY CADENCE", p.mute, 11.5, 700, "start");
  b += tx(888, 253, "LAST " + series.length + " WK", p.green, 11.5, 700, "end");
  b += '<rect x="624" y="259" width="24" height="2.5" rx="1.25" fill="' + p.green + '" />';
  b += '<line x1="624" y1="' + yBase + '" x2="888" y2="' + yBase + '" stroke="' + p.border + '" stroke-width="1" stroke-dasharray="3 3" />';

  b += '<g clip-path="url(#dash-spark-clip)">';
  b += '<path d="' + areaPath + '" fill="' + p.green + '" fill-opacity="0.12" />';
  b += '<path d="' + linePath + '" fill="none" stroke="' + p.green + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />';
  b += '<path class="d22-comet" pathLength="100" d="' + linePath + '" fill="none" stroke="' + p.ink + '" stroke-opacity="0.82" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />';
  b += '<circle class="d22-ring" cx="' + f1(lastPt[0]) + '" cy="' + f1(lastPt[1]) + '" r="4" fill="none" stroke="' + p.green + '" stroke-width="1.5" />';
  b += '<circle cx="' + f1(lastPt[0]) + '" cy="' + f1(lastPt[1]) + '" r="3.4" fill="' + p.green + '" stroke="' + p.ink + '" stroke-width="1" />';
  b += "</g>";

  b += tx(624, 338, "LONGEST", p.mute, 11.5, 600, "start");
  b += tx(624, 356, fmt(longestStreak) + "d", p.ink, 13.5, 700, "start");
  b += tx(746, 338, "ACTIVE", p.mute, 11.5, 600, "middle");
  b += tx(746, 356, fmt(activeDays) + "d", p.ink, 13.5, 700, "middle");
  b += tx(888, 338, "AVG / WK", p.mute, 11.5, 600, "end");
  b += tx(888, 356, sAvg.toFixed(1), p.cyan, 13.5, 700, "end");

  return { b, css };
}
