import { MONO, SANS, fmt, f1, tx } from "../../src/core.mjs";

export default function render(p, d) {
  const days = d.days || [];
  const totalDays = Math.max(1, days.length);
  const activePct = Math.round((d.activeDays / totalDays) * 100);
  const qs = [0, 0, 0, 0];
  days.forEach((dy, i) => {
    const q = Math.min(3, Math.floor((i * 4) / totalDays));
    qs[q] += Number(dy.count || 0);
  });
  const qMax = Math.max(1, ...qs);
  const yearTag = (d.span || "2026").slice(-10, -6) || "2026";

  const weeks = d.weeklyTotals || [];
  const wCount = Math.max(1, weeks.length);
  const wMax = Math.max(1, d.weeklyMax);

  let b = '<g clip-path="url(#clip-21)">';

  // Outer Swiss Wireframe Box (x:34..886, y:72..236)
  b += '<rect x="34" y="72" width="852" height="164" rx="2" fill="' + p.bg + '" stroke="' + p.borderHi + '" stroke-width="1.4"/>';

  // Masthead Band (y:72..97)
  b += '<rect x="34" y="72" width="852" height="25" fill="' + p.card + '" stroke="' + p.border + '" stroke-width="0.6"/>';
  b += '<line x1="34" y1="97" x2="886" y2="97" stroke="' + p.borderHi + '" stroke-width="1.3"/>';
  b += tx(48, 89, "DISPATCH // ANNUAL ENGINEERING LEDGER", p.ink, 11.5, 700, "start", MONO);
  b += tx(872, 89, "ISSUE " + yearTag + " · " + (d.login || "BUILDER").toUpperCase(), p.mute, 11.5, 600, "end", MONO);

  // Upper 3-column grid dividers (y:97..185)
  b += '<line x1="34" y1="185" x2="886" y2="185" stroke="' + p.borderHi + '" stroke-width="1.2"/>';
  b += '<line x1="316" y1="97" x2="316" y2="185" stroke="' + p.border + '" stroke-width="1.2"/>';
  b += '<line x1="604" y1="97" x2="604" y2="185" stroke="' + p.border + '" stroke-width="1.2"/>';
  b += '<line x1="316" y1="141" x2="604" y2="141" stroke="' + p.border + '" stroke-width="1"/>';

  // Col 1: Hero Total (x:34..316)
  b += tx(48, 115, "TOTAL CONTRIBUTIONS", p.mute, 11.5, 700, "start", MONO);
  b += tx(48, 155, fmt(d.totals.total), p.ink, 36, 800, "start", SANS);
  b += tx(48, 175, d.activeDays + " active days · " + activePct + "% coverage", p.cyan, 11.5, 600, "start", MONO);

  // Col 2 Top: Streak (x:316..604, y:97..141)
  b += tx(332, 115, "CURRENT STREAK", p.mute, 11.5, 700, "start", MONO);
  b += tx(332, 134, d.curStreak + "d", p.green, 19, 800, "start", SANS);
  b += tx(588, 134, "BEST " + d.longestStreak + "d", p.ink2, 11.5, 600, "end", MONO);

  // Col 2 Bottom: Peak (x:316..604, y:141..185)
  b += tx(332, 157, "SINGLE-DAY PEAK", p.mute, 11.5, 700, "start", MONO);
  b += tx(332, 177, d.peak.count + " hits", p.cyan, 19, 800, "start", SANS);
  b += tx(588, 177, d.peak.date, p.ink2, 11.5, 600, "end", MONO);

  // Col 3: Quarterly Ledger (x:604..886)
  b += tx(620, 115, "QUARTERLY LEDGER (Q1-Q4)", p.mute, 11.5, 700, "start", MONO);
  qs.forEach((qv, qi) => {
    const qy = 131 + qi * 15.5;
    b += tx(620, qy, "Q" + (qi + 1), p.ink2, 11.5, 700, "start", MONO);
    b += '<rect x="646" y="' + f1(qy - 8.5) + '" width="166" height="8" rx="1" fill="' + p.grid + '"/>';
    const bw = qv <= 0 ? 0 : Math.max(4, (166 * qv) / qMax);
    if (bw > 0) {
      b += '<rect x="646" y="' + f1(qy - 8.5) + '" width="' + f1(bw) + '" height="8" rx="1" fill="' + (qv === qMax ? p.green : p.cyan) + '"/>';
    }
    b += tx(870, qy, String(qv), p.ink, 11.5, 700, "end", MONO);
  });

  // Bottom Cadence Barcode (y:185..236)
  b += tx(48, 200, "WEEKLY CADENCE BARCODE (" + weeks.length + " WEEKS)", p.mute, 11.5, 700, "start", MONO);
  b += tx(872, 200, "MAX " + d.weeklyMax + "/WK", p.ink2, 11.5, 600, "end", MONO);

  const stripX = 48;
  const stripW = 824;
  const step = stripW / wCount;
  const barW = Math.max(4, step - 3.2);
  const baseY = 229;
  const maxH = 22;

  weeks.forEach((wv, wi) => {
    const x = stripX + wi * step;
    const h = wv <= 0 ? 2 : Math.max(3, (wv / wMax) * maxH);
    const y = baseY - h;
    let fill = p.grid;
    if (wv === d.weeklyMax && wv > 0) fill = p.green;
    else if (wv >= d.weeklyMax * 0.65 && wv > 0) fill = p.cyan;
    else if (wv > 0) fill = p.indigo;
    b += '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(barW) + '" height="' + f1(h) + '" rx="0.8" fill="' + fill + '"/>';
  });
  b += '<line x1="48" y1="' + baseY + '" x2="872" y2="' + baseY + '" stroke="' + p.border + '" stroke-width="0.8"/>';

  b += "</g>";

  const footL = d.login + " · static editorial dispatch · " + d.span;
  const footR = "Q1-Q4 SUM: " + fmt(qs.reduce((a, c) => a + c, 0)) + " · peak " + d.peak.count;
  return { b, css: "", footL, footR };
}
