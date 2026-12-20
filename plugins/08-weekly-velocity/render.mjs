import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const x0 = 56, y0 = 194, cw = 830, ch = 98;
    const step = cw / Math.max(1, d.weeklyTotals.length);
    let b = "<g clip-path=\"url(#clip-08)\">";
    b += "<rect x=\"648\" y=\"71\" width=\"16\" height=\"3\" rx=\"1.5\" fill=\"" + p.indigo + "\"/>";
    b += tx(670, 77, "4-week rolling avg", p.indigo, 11.5, 600, "start");
    b += "<rect x=\"816\" y=\"70\" width=\"10\" height=\"8\" rx=\"2\" fill=\"" + p.green + "\"/>";
    b += tx(832, 77, "Peak wk", p.green, 11.5, 600, "start");
    b += "<line x1=\"" + x0 + "\" y1=\"" + y0 + "\" x2=\"" + (x0 + cw) + "\" y2=\"" + y0 + "\" stroke=\"" + p.border + "\"/>";
    b += "<line x1=\"" + x0 + "\" y1=\"" + (y0 - ch) + "\" x2=\"" + (x0 + cw) + "\" y2=\"" + (y0 - ch) + "\" stroke=\"" + p.grid + "\"/>";
    b += tx(x0 - 8, y0 - ch + 5, String(d.weeklyMax), p.mute, 11.5, 500, "end") + tx(x0 - 8, y0 + 4, "0", p.mute, 11.5, 500, "end");
    d.weeklyTotals.forEach((v, i) => {
      const bh = v === 0 ? 2 : Math.max(4, (v / d.weeklyMax) * ch);
      b += "<rect x=\"" + f1(x0 + i * step + 1) + "\" y=\"" + f1(y0 - bh) + "\" width=\"" + f1(Math.max(4, step - 3)) + "\" height=\"" + f1(bh) + "\" rx=\"2\" fill=\"" + (v === d.weeklyMax ? p.green : p.cyan) + "\" fill-opacity=\"" + (v === 0 ? "0.25" : "0.74") + "\"/>";
    });
    const rPts = d.rolling4.map((v, i) => (i === 0 ? "M" : "L") + f1(x0 + i * step + step / 2) + "," + f1(y0 - (v / d.weeklyMax) * ch)).join(" ");
    b += "<path d=\"" + rPts + "\" fill=\"none\" stroke=\"" + p.indigo + "\" stroke-width=\"2.4\"/>";
    b += monthTicksPal(d, p, x0, step, 212) + "</g>";
    return { b, css: "" };
  }
