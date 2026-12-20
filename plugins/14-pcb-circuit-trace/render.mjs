import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const gm = gridMetrics(d, 58, 830, 92);
    const cells = baseGridCoords(d, gm);
    let b = monthTicksPal(d, p, gm.x0, gm.step, 84) + tx(48, 102, "Sun", p.mute, 11.5, 500, "end") + tx(48, 102 + gm.step * 3, "Wed", p.mute, 11.5, 500, "end") + tx(48, 102 + gm.step * 6, "Sat", p.mute, 11.5, 500, "end");
    b += "<g clip-path=\"url(#clip-14)\">";
    cells.forEach((c) => { const cl = cellColor(p, c.lv); b += "<rect x=\"" + f1(c.x) + "\" y=\"" + f1(c.y) + "\" width=\"" + f1(c.size) + "\" height=\"" + f1(c.size) + "\" rx=\"2.5\" fill=\"" + cl.f + "\" fill-opacity=\"" + (c.lv === 0 ? "0.7" : "0.86") + "\" stroke=\"" + (c.date === d.peak.date ? p.green : p.border) + "\" stroke-width=\"0.6\"/>"; });
    const nodes = [];
    d.weeks.forEach((w, wi) => {
      let best = null;
      w.days.forEach((dy) => { if (dy.count > 0 && (!best || dy.count > best.count)) best = dy; });
      if (best) nodes.push({ x: gm.x0 + wi * gm.step + gm.size / 2, y: gm.y0 + best.weekday * gm.step + gm.size / 2, count: best.count, date: best.date });
    });
    if (nodes.length > 1) {
      const tr = buildOrthogonalTrace(nodes);
      b += "<path d=\"" + tr + "\" fill=\"none\" stroke=\"" + p.bg + "\" stroke-width=\"4\" stroke-opacity=\"0.65\" stroke-linejoin=\"round\"/>";
      b += "<path d=\"" + tr + "\" fill=\"none\" stroke=\"" + p.ink2 + "\" stroke-width=\"1.4\" stroke-opacity=\"0.55\" stroke-linejoin=\"round\"/>";
      b += "<path class=\"ms\" pathLength=\"100\" d=\"" + tr + "\" fill=\"none\" stroke=\"" + p.cyan + "\" stroke-width=\"2.4\" stroke-dasharray=\"14 86\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>";
    }
    nodes.forEach((nd) => {
      if (nd.date === d.peak.date || nd.count >= d.q3) {
        b += "<circle class=\"m\" cx=\"" + f1(nd.x) + "\" cy=\"" + f1(nd.y) + "\" r=\"" + (nd.date === d.peak.date ? "4.6" : "2.8") + "\" fill=\"" + (nd.date === d.peak.date ? p.green : p.cyan) + "\" stroke=\"" + p.bg + "\" stroke-width=\"1.2\"/>";
      }
    });
    b += "</g>" + tx(58, 214, "Orthogonal trace routes through each active week peak (" + nodes.length + " / " + d.weeks.length + " weeks)", p.cyan, 11.5, 600, "start");
    const css = "@keyframes pcb{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}.ms{animation:pcb 4.8s linear infinite}@keyframes via{0%,100%{opacity:1}50%{opacity:0.45}}.m{animation:via 3s ease-in-out infinite}";
    return { b, css };
  }
