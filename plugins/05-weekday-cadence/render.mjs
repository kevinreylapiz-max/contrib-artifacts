import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const names = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const mx = Math.max(1, ...d.weekdayTotals);
    let b = "<g clip-path=\"url(#clip-05)\">";
    names.forEach((nm, i) => {
      const y = 78 + i * 20.5;
      const val = d.weekdayTotals[i];
      const w = Math.max(3, (val / mx) * 520);
      const share = d.totals.total ? ((val / d.totals.total) * 100).toFixed(1) : "0.0";
      const fl = val === mx ? p.green : (i === 0 || i === 6 ? p.indigo : p.cyan);
      b += tx(70, y + 12, nm, p.ink2, 11.5, 700, "end");
      b += "<rect x=\"84\" y=\"" + f1(y) + "\" width=\"520\" height=\"14\" rx=\"4\" fill=\"" + p.card + "\" stroke=\"" + p.border + "\" stroke-width=\"0.8\"/>";
      b += "<rect x=\"84\" y=\"" + f1(y) + "\" width=\"" + f1(w) + "\" height=\"14\" rx=\"4\" fill=\"" + fl + "\" fill-opacity=\"0.88\"/>";
      b += tx(618, y + 12, fmt(val) + " (" + share + "%) · " + d.weekdayActive[i] + "d active", p.ink2, 11.5, 600, "start");
    });
    b += "</g>";
    return { b, css: "" };
  }
