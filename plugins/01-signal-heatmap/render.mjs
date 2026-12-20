import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const gm = gridMetrics(d, 58, 830, 92);
    const cells = baseGridCoords(d, gm);
    let b = monthTicksPal(d, p, gm.x0, gm.step, 84) + tx(48, 102, "Sun", p.mute, 11.5, 500, "end") + tx(48, 102 + gm.step * 2, "Tue", p.mute, 11.5, 500, "end") + tx(48, 102 + gm.step * 4, "Thu", p.mute, 11.5, 500, "end") + tx(48, 102 + gm.step * 6, "Sat", p.mute, 11.5, 500, "end");
    b += "<g clip-path=\"url(#clip-01)\">";
    cells.forEach((c) => { const cl = cellColor(p, c.lv); b += "<rect x=\"" + f1(c.x) + "\" y=\"" + f1(c.y) + "\" width=\"" + f1(c.size) + "\" height=\"" + f1(c.size) + "\" rx=\"3\" fill=\"" + cl.f + "\" fill-opacity=\"" + cl.o + "\" stroke=\"" + (c.date === d.peak.date ? p.green : p.border) + "\" stroke-width=\"" + (c.date === d.peak.date ? "1.6" : "0.5") + "\"/>"; });
    b += "</g>" + tx(58, 214, "Adaptive cutoffs: q1=" + d.q1 + " · q2=" + d.q2 + " · q3=" + d.q3 + " · green border = peak (" + d.peak.date + ")", p.mute, 11.5, 500, "start");
    b += renderGridLegend(p, 728, 204);
    return { b, css: "" };
  }
