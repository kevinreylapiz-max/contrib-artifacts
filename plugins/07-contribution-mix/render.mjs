import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const items = [
      { k: "Private", v: d.totals.restricted, c: p.cyan },
      { k: "Commits", v: d.totals.commits, c: p.indigo },
      { k: "Pull Requests", v: d.totals.prs, c: p.green },
      { k: "Repos Created", v: d.totals.reposCreated, c: p.ink2 },
      { k: "Issues", v: d.totals.issues, c: p.mute }
    ];
    const sum = Math.max(1, items.reduce((s, it) => s + it.v, 0));
    const barW = 852;
    const segs = items.map((it) => ({ ...it, w: (it.v / sum) * barW }));
    let stolen = 0, maxIdx = 0;
    segs.forEach((sg, idx) => {
      if (sg.w > segs[maxIdx].w) maxIdx = idx;
      if (sg.v > 0 && sg.w < 3) { stolen += (3 - sg.w); sg.w = 3; }
    });
    if (stolen > 0 && segs[maxIdx].w > stolen + 3) segs[maxIdx].w -= stolen;
    let cx = 34, b = "<g clip-path=\"url(#clip-07)\"><rect x=\"34\" y=\"88\" width=\"852\" height=\"34\" rx=\"5\" fill=\"" + p.grid + "\"/>";
    segs.forEach((sg) => {
      if (sg.w <= 0) return;
      const sw = Math.min(sg.w, 886 - cx);
      if (sw > 0) { b += "<rect x=\"" + f1(cx) + "\" y=\"88\" width=\"" + f1(sw) + "\" height=\"34\" rx=\"2\" fill=\"" + sg.c + "\" fill-opacity=\"0.92\"/>"; cx += sw; }
    });
    const cw = 164, gap = 8;
    items.forEach((it, i) => {
      const x = 34 + i * (cw + gap);
      const pct = ((it.v / sum) * 100).toFixed(1);
      b += "<rect x=\"" + x + "\" y=\"138\" width=\"" + cw + "\" height=\"68\" rx=\"8\" fill=\"" + p.card + "\" stroke=\"" + p.border + "\" stroke-width=\"1\"/>";
      b += "<rect x=\"" + (x + 12) + "\" y=\"150\" width=\"10\" height=\"10\" rx=\"2\" fill=\"" + it.c + "\"/>";
      b += tx(x + 28, 159, it.k, p.mute, 11.5, 500, "start");
      b += tx(x + 12, 188, fmt(it.v), p.ink, 19, 700, "start");
      b += tx(x + cw - 12, 188, pct + "%", it.c, 11.5, 700, "end");
    });
    b += "</g>";
    return { b, css: "" };
  }
