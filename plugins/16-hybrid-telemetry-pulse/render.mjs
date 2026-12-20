import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const gm = gridMetrics(d, 58, 830, 92);
    const cells = baseGridCoords(d, gm);
    let b = monthTicksPal(d, p, gm.x0, gm.step, 84) + tx(48, 102, "Sun", p.mute, 11.5, 500, "end") + tx(48, 102 + gm.step * 2, "Tue", p.mute, 11.5, 500, "end") + tx(48, 102 + gm.step * 4, "Thu", p.mute, 11.5, 500, "end") + tx(48, 102 + gm.step * 6, "Sat", p.mute, 11.5, 500, "end");
    b += "<g clip-path=\"url(#clip-16)\">";
    cells.forEach((c) => {
      const cl = cellColor(p, c.lv);
      const isPeak = c.date === d.peak.date;
      const col = isPeak ? p.green : cl.f;
      const del = ((c.wi + c.wd) % 14) * 0.16;
      b += "<rect class=\"" + (c.lv >= 4 || isPeak ? "m" : "") + "\" x=\"" + f1(c.x) + "\" y=\"" + f1(c.y) + "\" width=\"" + f1(c.size) + "\" height=\"" + f1(c.size) + "\" rx=\"3\" fill=\"" + col + "\" fill-opacity=\"" + cl.o + "\" stroke=\"" + (isPeak ? p.ink : (c.lv >= 4 ? p.cyan : p.border)) + "\" stroke-width=\"" + (isPeak ? "1.3" : "0.5") + "\" style=\"animation-delay:" + del.toFixed(2) + "s\"/>";
    });
    const nodes = [];
    d.weeks.forEach((w, wi) => {
      let best = null;
      w.days.forEach((dy) => { if (dy.count > 0 && (!best || dy.count > best.count)) best = dy; });
      if (best) nodes.push({ x: gm.x0 + wi * gm.step + gm.size / 2, y: gm.y0 + best.weekday * gm.step + gm.size / 2, count: best.count, date: best.date });
    });
    if (nodes.length > 1) {
      const tr = buildOrthogonalTrace(nodes);
      b += "<path d=\"" + tr + "\" fill=\"none\" stroke=\"" + p.bg + "\" stroke-width=\"3.2\" stroke-opacity=\"0.55\" stroke-linejoin=\"round\"/>";
      b += "<path class=\"ms\" pathLength=\"100\" d=\"" + tr + "\" fill=\"none\" stroke=\"" + p.cyan + "\" stroke-width=\"2\" stroke-dasharray=\"16 84\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>";
    }
    nodes.forEach((nd) => {
      if (nd.date === d.peak.date) b += "<circle cx=\"" + f1(nd.x) + "\" cy=\"" + f1(nd.y) + "\" r=\"4\" fill=\"" + p.green + "\" stroke=\"" + p.ink + "\" stroke-width=\"1.2\"/>";
    });
    b += "</g>";
    const kpis = [
      { l: "TOTAL YTD", v: fmt(d.totals.total), s: d.totals.restricted + " priv · " + d.totals.commits + " pub", c: p.cyan },
      { l: "STREAK", v: d.curStreak + " days", s: "longest " + d.longestStreak + " days", c: p.green },
      { l: "ACTIVE DAYS", v: String(d.activeDays), s: Math.round((d.activeDays / Math.max(1, d.days.length)) * 100) + "% of year", c: p.indigo },
      { l: "PEAK DAY", v: String(d.peak.count), s: d.peak.date, c: p.green },
      { l: "PRs / PUBLIC", v: d.totals.prs + " / " + d.totals.publicRepos, s: safeLangLabel(d.topLangs), c: p.cyan }
    ];
    kpis.forEach((k, i) => {
      const kx = 30 + i * 173;
      b += "<rect x=\"" + kx + "\" y=\"208\" width=\"164\" height=\"40\" rx=\"7\" fill=\"" + p.card + "\" stroke=\"" + p.border + "\" stroke-width=\"1\"/>";
      b += tx(kx + 10, 224, k.l, p.mute, 11.5, 600, "start");
      b += tx(kx + 154, 224, k.v, k.c, 12.5, 700, "end");
      b += tx(kx + 10, 240, k.s, p.ink2, 11.5, 500, "start");
    });
    const css = "@keyframes hPulse{0%,100%{opacity:1}50%{opacity:0.65}}.m{animation:hPulse 3.2s ease-in-out infinite}@keyframes hTrace{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}.ms{animation:hTrace 5s linear infinite}";
    return { b, css, footL: "LIVE TELEMETRY · " + d.login + " (" + d.span + ")", footR: "PURE CSS · REDUCED-MOTION SAFE · ZERO SMIL" };
  }
