import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const x0 = 56, yBase = 192, cw = 824, ch = 98;
    const pk = Math.max(1, d.peak.count);
    let b = "<g clip-path=\"url(#clip-12)\"><rect x=\"" + x0 + "\" y=\"" + (yBase - ch) + "\" width=\"" + cw + "\" height=\"" + ch + "\" rx=\"4\" fill=\"" + p.card + "\" stroke=\"" + p.border + "\"/>";
    for (let gx = x0 + 103; gx < x0 + cw; gx += 103) b += "<line x1=\"" + gx + "\" y1=\"" + (yBase - ch) + "\" x2=\"" + gx + "\" y2=\"" + yBase + "\" stroke=\"" + p.grid + "\" stroke-width=\"1\"/>";
    for (let g = 1; g <= 2; g++) { const gy = yBase - (g / 3) * ch; b += "<line x1=\"" + x0 + "\" y1=\"" + f1(gy) + "\" x2=\"" + (x0 + cw) + "\" y2=\"" + f1(gy) + "\" stroke=\"" + p.grid + "\" stroke-width=\"1\"/>"; }
    b += tx(x0 - 8, yBase - ch + 5, String(pk), p.mute, 11.5, 500, "end") + tx(x0 - 8, yBase - ch / 2 + 4, String(Math.round(pk / 4)), p.mute, 11.5, 500, "end") + tx(x0 - 8, yBase + 4, "0", p.mute, 11.5, 500, "end");
    const pts = d.days.map((dy, i) => (i === 0 ? "M" : "L") + f1(x0 + (i / Math.max(1, d.days.length - 1)) * cw) + "," + f1(yBase - Math.sqrt(dy.count / pk) * (ch - 6))).join(" ");
    b += "<path d=\"" + pts + "\" fill=\"none\" stroke=\"" + p.borderHi + "\" stroke-width=\"1.4\"/>";
    b += "<path class=\"ms\" pathLength=\"100\" d=\"" + pts + "\" fill=\"none\" stroke=\"" + p.green + "\" stroke-width=\"2.3\" stroke-dasharray=\"18 82\" stroke-linecap=\"round\"/>";
    b += tx(x0, 81, "SQRT SCALE · " + d.days.length + " DAYS", p.mute, 11.5, 600, "start");
    b += tx(x0 + cw, 81, "CH1: " + fmt(d.totals.total) + " / yr · PEAK " + pk + " (" + d.peak.date + ")", p.green, 11.5, 700, "end");
    b += monthTicksPal(d, p, x0, cw / Math.max(1, d.weeks.length), 211) + "</g>";
    const css = "@keyframes ecg{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}.ms{animation:ecg 5.5s linear infinite}";
    return { b, css };
  }
