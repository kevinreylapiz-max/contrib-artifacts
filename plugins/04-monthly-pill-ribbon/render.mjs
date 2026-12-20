import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const ms = d.monthlyTotals.slice(-13);
    const mx = Math.max(1, ...ms.map((m) => m.count));
    const gap = 8, cw = (856 - gap * Math.max(0, ms.length - 1)) / Math.max(1, ms.length);
    const capY = 90, capH = 92, pad = 4, innerMax = capH - pad * 2;
    let b = "<g clip-path=\"url(#clip-04)\">";
    ms.forEach((m, i) => {
      const x = 32 + i * (cw + gap);
      const fh = m.count === 0 ? 4 : Math.max(8, Math.min(innerMax, (m.count / mx) * innerMax));
      const fl = m.count === mx ? p.green : (m.count > 0 ? p.cyan : p.border);
      const lbl = (i === 0 || i === ms.length - 1 || m.mm === 1) ? (m.short + String.fromCharCode(39) + m.yy) : m.short;
      b += "<rect x=\"" + f1(x) + "\" y=\"" + capY + "\" width=\"" + f1(cw) + "\" height=\"" + capH + "\" rx=\"10\" fill=\"" + p.card + "\" stroke=\"" + p.border + "\" stroke-width=\"1\"/>";
      b += "<rect x=\"" + f1(x + pad) + "\" y=\"" + f1(capY + capH - pad - fh) + "\" width=\"" + f1(cw - pad * 2) + "\" height=\"" + f1(fh) + "\" rx=\"7\" fill=\"" + fl + "\" fill-opacity=\"" + (m.count === 0 ? "0.22" : "0.88") + "\"/>";
      b += tx(x + cw / 2, 206, lbl, p.mute, 11.5, 600, "middle");
      b += tx(x + cw / 2, 82, fmt(m.count), m.count === mx ? p.green : p.ink2, 11.5, 700, "middle");
    });
    b += "</g>";
    return { b, css: "" };
  }
