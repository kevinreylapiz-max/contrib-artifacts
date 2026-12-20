import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const cards = [
      { lbl: "TOTAL YTD", val: fmt(d.totals.total), sub: "contributions", c: p.cyan },
      { lbl: "STREAK", val: d.curStreak + "d", sub: "max " + d.longestStreak + "d", c: p.green },
      { lbl: "ACTIVE", val: String(d.activeDays), sub: "of " + d.days.length + " days", c: p.indigo },
      { lbl: "PEAK DAY", val: String(d.peak.count), sub: d.peak.date.slice(5), c: p.cyan },
      { lbl: "PRs / PUBLIC", val: d.totals.prs + " / " + d.totals.publicRepos, sub: d.totals.stars + " stars", c: p.green }
    ];
    let b = "<g clip-path=\"url(#clip-11)\">";
    cards.forEach((cd, i) => {
      const x = 34 + i * 172;
      b += "<rect x=\"" + x + "\" y=\"88\" width=\"164\" height=\"114\" rx=\"10\" fill=\"" + p.card + "\" stroke=\"" + p.borderHi + "\" stroke-width=\"1.1\"/>";
      b += "<rect x=\"" + x + "\" y=\"88\" width=\"164\" height=\"4\" rx=\"2\" fill=\"" + cd.c + "\" fill-opacity=\"0.85\"/>";
      b += "<circle class=\"m\" cx=\"" + (x + 148) + "\" cy=\"108\" r=\"3.5\" fill=\"" + cd.c + "\" style=\"animation-delay:" + (i * 0.3).toFixed(2) + "s\"/>";
      b += tx(x + 14, 112, cd.lbl, p.mute, 11.5, 700, "start");
      b += tx(x + 82, 152, cd.val, cd.c, 26, 700, "middle");
      b += "<line x1=\"" + (x + 14) + "\" y1=\"168\" x2=\"" + (x + 150) + "\" y2=\"168\" stroke=\"" + p.border + "\" stroke-width=\"1\"/>";
      b += tx(x + 82, 188, cd.sub, p.ink2, 11.5, 500, "middle");
    });
    b += "</g>";
    const css = "@keyframes led{0%,100%{opacity:1}50%{opacity:0.25}}.m{animation:led 2.6s ease-in-out infinite}";
    return { b, css };
  }
