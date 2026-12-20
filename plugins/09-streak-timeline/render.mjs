import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const x0 = 40, cw = 840, totalD = Math.max(1, d.days.length - 1);
    const maxRuns = d.streakRuns.filter((sr) => sr.len === d.longestStreak);
    const labelRun = maxRuns.length ? maxRuns[maxRuns.length - 1] : null;
    let b = "<g clip-path=\"url(#clip-09)\"><line x1=\"" + x0 + "\" y1=\"138\" x2=\"" + (x0 + cw) + "\" y2=\"138\" stroke=\"" + p.borderHi + "\" stroke-width=\"2\"/>";
    d.streakRuns.forEach((sr) => {
      const sx = x0 + (sr.sIdx / totalD) * cw;
      const ex = x0 + (sr.eIdx / totalD) * cw;
      const isMax = sr.len === d.longestStreak;
      b += "<rect x=\"" + f1(sx) + "\" y=\"" + (isMax ? 116 : 128) + "\" width=\"" + f1(Math.max(4, ex - sx)) + "\" height=\"" + (isMax ? 44 : 20) + "\" rx=\"6\" fill=\"" + (isMax ? p.green : p.cyan) + "\" fill-opacity=\"" + (isMax ? "0.95" : "0.65") + "\"/>";
    });
    if (labelRun) {
      const lx = Math.max(110, Math.min(810, x0 + ((labelRun.sIdx + labelRun.eIdx) / 2 / totalD) * cw));
      const tieNote = maxRuns.length > 1 ? " (x" + maxRuns.length + ")" : "";
      b += tx(lx, 106, "LONGEST: " + labelRun.len + "d" + tieNote, p.green, 11.5, 700, "middle");
    }
    const px = x0 + (d.peak.idx / totalD) * cw;
    b += "<line x1=\"" + f1(px) + "\" y1=\"86\" x2=\"" + f1(px) + "\" y2=\"174\" stroke=\"" + p.indigo + "\" stroke-width=\"1.6\" stroke-dasharray=\"4 3\"/>";
    const pAnchor = px < 220 ? "start" : (px > 700 ? "end" : "middle");
    const pTx = px < 220 ? Math.max(44, px + 6) : (px > 700 ? Math.min(876, px - 6) : px);
    b += tx(pTx, 189, "PEAK " + d.peak.count + " (" + d.peak.date + ")", p.indigo, 11.5, 700, pAnchor);
    b += monthTicksPal(d, p, x0, cw / Math.max(1, d.weeks.length), 213) + "</g>";
    return { b, css: "" };
  }
