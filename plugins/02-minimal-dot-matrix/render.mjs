import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const gm = gridMetrics(d, 58, 830, 92);
    const cells = baseGridCoords(d, gm);
    let b = monthTicksPal(d, p, gm.x0, gm.step, 84) + tx(48, 102, "Sun", p.mute, 11.5, 500, "end") + tx(48, 102 + gm.step * 3, "Wed", p.mute, 11.5, 500, "end") + tx(48, 102 + gm.step * 6, "Sat", p.mute, 11.5, 500, "end");
    b += "<g clip-path=\"url(#clip-02)\">";
    cells.forEach((c) => {
      const maxR = Math.min(6.0, gm.size * 0.49);
      const r = c.count === 0 ? 1.6 : Math.min(maxR, 2.2 + Math.sqrt(c.count / Math.max(1, d.peak.count)) * (maxR - 2.0));
      const fl = c.date === d.peak.date ? p.green : (c.count === 0 ? p.borderHi : (c.lv >= 3 ? p.cyan : p.indigo));
      b += "<circle cx=\"" + f1(c.x + gm.size / 2) + "\" cy=\"" + f1(c.y + gm.size / 2) + "\" r=\"" + f1(r) + "\" fill=\"" + fl + "\" fill-opacity=\"" + (c.count === 0 ? "0.45" : "0.94") + "\"/>";
    });
    b += "</g>" + tx(58, 214, "Radius scales with sqrt(daily count) · Aligned to exact column center · Peak: " + d.peak.date, p.mute, 11.5, 500, "start");
    return { b, css: "" };
  }
