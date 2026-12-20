import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const x0 = 36, cw = 848, bw = cw / Math.max(1, d.days.length);
    const barW = Math.max(1.2, bw - 0.55);
    let b = "<rect x=\"36\" y=\"92\" width=\"848\" height=\"82\" rx=\"5\" fill=\"" + p.card + "\" stroke=\"" + p.border + "\" stroke-width=\"1\"/>";
    b += "<g clip-path=\"url(#clip-03)\">";
    d.days.forEach((dy, i) => {
      const lv = d.level(dy.count);
      if (lv === 0) return;
      const hh = 22 + lv * 13;
      const fl = dy.date === d.peak.date ? p.green : (lv >= 3 ? p.cyan : p.indigo);
      b += "<rect x=\"" + f1(x0 + i * bw + 0.25) + "\" y=\"" + f1(172 - hh) + "\" width=\"" + f1(barW) + "\" height=\"" + hh + "\" fill=\"" + fl + "\" fill-opacity=\"" + (0.48 + lv * 0.13).toFixed(2) + "\"/>";
    });
    b += "</g>" + monthTicksPal(d, p, x0, cw / Math.max(1, d.weeks.length), 192);
    const density = ((d.activeDays / Math.max(1, d.days.length)) * 100).toFixed(1);
    b += tx(36, 214, "ACTIVE DAYS: " + d.activeDays + " / " + d.days.length + " (" + density + "%)", p.ink2, 11.5, 700, "start");
    b += tx(884, 214, "CURRENT: " + d.curStreak + "d · LONGEST: " + d.longestStreak + "d", p.cyan, 11.5, 700, "end");
    return { b, css: "" };
  }
