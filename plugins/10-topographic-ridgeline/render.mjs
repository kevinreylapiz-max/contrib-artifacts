import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const ms = d.monthlyTotals.slice(-8);
    const mx = Math.max(1, d.peak.count);
    let b = "<g clip-path=\"url(#clip-10)\">";
    ms.forEach((m, mi) => {
      const by = 114 + mi * 12;
      const mDays = d.days.filter((dy) => dy.date.startsWith(m.key));
      const pts = mDays.map((dy, di) => [120 + (di / Math.max(1, mDays.length - 1)) * 740, by - Math.sqrt(dy.count / mx) * 32]);
      if (pts.length < 2) return;
      const pathD = "M120," + by + " " + pts.map((pt) => "L" + f1(pt[0]) + "," + f1(pt[1])).join(" ") + " L860," + by + " Z";
      b += "<path d=\"" + pathD + "\" fill=\"" + p.panel + "\" stroke=\"" + (mi === ms.length - 1 ? p.green : p.cyan) + "\" stroke-width=\"1.6\" fill-opacity=\"0.88\"/>";
      b += tx(108, by + 3, m.label, p.mute, 11.5, 600, "end");
    });
    b += tx(860, 82, "Last 8 Months · Sqrt Daily Intensity", p.indigo, 11.5, 700, "end") + "</g>";
    return { b, css: "" };
  }
