import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const nW = d.weeks.length;
    const qs = [0, 1, 2, 3].map((q) => {
      const lo = Math.floor((q * nW) / 4);
      const hi = Math.floor(((q + 1) * nW) / 4);
      return d.weeklyTotals.slice(lo, hi).reduce((a, x) => a + x, 0);
    });
    const cols = [
      { x: 110, w: 108, nodes: ["Q1:" + qs[0], "Q2:" + qs[1], "Q3:" + qs[2], "Q4:" + qs[3]], c: p.indigo },
      { x: 342, w: 108, nodes: ["Idle:" + d.lvCounts[0], "Low:" + d.lvCounts[1], "Mid:" + d.lvCounts[2], "Hi:" + (d.lvCounts[3] + d.lvCounts[4])], c: p.cyan },
      { x: 574, w: 114, nodes: ["Priv:" + d.totals.restricted, "Pub:" + d.totals.commits, "PR+Is:" + (d.totals.prs + d.totals.issues)], c: p.cyan },
      { x: 806, w: 120, nodes: [fmt(d.totals.total) + " Total", d.curStreak + "d Streak"], c: p.green }
    ];
    const layers = cols.map((col) => col.nodes.map((lbl, i) => ({ x: col.x, w: col.w, y: 92 + (i + 0.5) * (112 / col.nodes.length), lbl, c: col.c })));
    let b = "<g clip-path=\"url(#clip-15)\">";
    for (let li = 0; li < layers.length - 1; li++) {
      layers[li].forEach((a, ai) => layers[li + 1].forEach((z, zi) => {
        const x1 = a.x + a.w / 2, x2 = z.x - z.w / 2;
        b += "<line x1=\"" + f1(x1) + "\" y1=\"" + f1(a.y) + "\" x2=\"" + f1(x2) + "\" y2=\"" + f1(z.y) + "\" stroke=\"" + p.borderHi + "\" stroke-width=\"1\"/>";
        if ((ai + zi) % 2 === 0) b += "<line class=\"ms\" pathLength=\"100\" x1=\"" + f1(x1) + "\" y1=\"" + f1(a.y) + "\" x2=\"" + f1(x2) + "\" y2=\"" + f1(z.y) + "\" stroke=\"" + p.cyan + "\" stroke-width=\"1.8\" stroke-dasharray=\"16 84\" style=\"animation-delay:" + ((ai + li) * 0.25).toFixed(2) + "s\"/>";
      }));
    }
    layers.forEach((ly) => ly.forEach((n) => {
      b += "<rect x=\"" + f1(n.x - n.w / 2) + "\" y=\"" + f1(n.y - 12) + "\" width=\"" + n.w + "\" height=\"24\" rx=\"12\" fill=\"" + p.card + "\" stroke=\"" + n.c + "\" stroke-width=\"1.3\"/>";
      b += tx(n.x, n.y + 4, n.lbl, p.ink, 11.5, 700, "middle");
    }));
    b += tx(110, 81, "QUARTERS", p.mute, 11.5, 600, "middle") + tx(342, 81, "DAY BUCKETS", p.mute, 11.5, 600, "middle") + tx(574, 81, "ACTIVITY MIX", p.mute, 11.5, 600, "middle") + tx(806, 81, "LIVE KPIs", p.mute, 11.5, 600, "middle");
    b += "</g>";
    const css = "@keyframes sig{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}.ms{animation:sig 3s linear infinite}";
    return { b, css };
  }
