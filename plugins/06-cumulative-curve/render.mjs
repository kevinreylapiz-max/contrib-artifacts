import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const x0 = 60, y0 = 196, cw = 820, ch = 100;
    const mx = Math.max(1, d.cumWeekly[d.cumWeekly.length - 1] || 1);
    const pts = d.cumWeekly.map((v, i) => [x0 + (i / Math.max(1, d.cumWeekly.length - 1)) * cw, y0 - (v / mx) * ch]);
    const lineD = pts.map((pt, i) => (i === 0 ? "M" : "L") + f1(pt[0]) + "," + f1(pt[1])).join(" ");
    const areaD = lineD + " L" + f1(x0 + cw) + "," + y0 + " L" + x0 + "," + y0 + " Z";
    let b = "<defs><linearGradient id=\"s06g\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0%\" stop-color=\"" + p.cyan + "\" stop-opacity=\"0.38\"/><stop offset=\"100%\" stop-color=\"" + p.cyan + "\" stop-opacity=\"0.03\"/></linearGradient></defs>";
    b += "<g clip-path=\"url(#clip-06)\">";
    for (let g = 0; g <= 3; g++) { const gy = y0 - (g / 3) * ch; b += "<line x1=\"" + x0 + "\" y1=\"" + f1(gy) + "\" x2=\"" + (x0 + cw) + "\" y2=\"" + f1(gy) + "\" stroke=\"" + p.grid + "\" stroke-width=\"1\"/>" + tx(x0 - 8, gy + 4, fmt(Math.round((mx * g) / 3)), p.mute, 11.5, 500, "end"); }
    b += "<path d=\"" + areaD + "\" fill=\"url(#s06g)\"/><path d=\"" + lineD + "\" fill=\"none\" stroke=\"" + p.cyan + "\" stroke-width=\"2.6\"/>";
    const last = pts[pts.length - 1];
    b += "<circle cx=\"" + f1(last[0]) + "\" cy=\"" + f1(last[1]) + "\" r=\"5\" fill=\"" + p.green + "\" stroke=\"" + p.panel + "\" stroke-width=\"1.8\"/>";
    b += tx(last[0], last[1] - 13, fmt(mx) + " YTD", p.green, 12, 700, "end");
    b += monthTicksPal(d, p, x0, cw / Math.max(1, d.weeks.length), 214) + "</g>";
    return { b, css: "" };
  }
