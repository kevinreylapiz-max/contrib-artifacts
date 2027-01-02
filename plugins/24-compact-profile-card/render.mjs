import { MONO, SANS, fmt, f1, tx, cellColor } from "../../src/core.mjs";

const M_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function render(p, d) {
  const allWeeks = d.weeks || [];
  const sliceCount = Math.min(26, allWeeks.length);
  const recentWeeks = allWeeks.slice(allWeeks.length - sliceCount);

  // Left panel: 26-week high-clarity heatmap (x: 30..570, y: 74..194)
  const lpX = 30, lpY = 74, lpW = 538, lpH = 120;
  let b = "";
  b += '<g clip-path="url(#clip-24)">';
  b += '<rect x="' + lpX + '" y="' + lpY + '" width="' + lpW + '" height="' + lpH + '" rx="8" fill="' + p.card + '" stroke="' + p.border + '" stroke-width="1"/>';

  const cols = Math.max(1, recentWeeks.length);
  const gx0 = lpX + 36;
  const gy0 = lpY + 24;
  const step = Math.min(18.6, (lpW - 48) / cols);
  const size = Math.max(9.5, Math.min(13.2, step - 3.6));
  const rowStep = 13.0;

  // Month ticks across the 26-week window
  let lastM = "", lastWi = -10;
  recentWeeks.forEach((wk, wi) => {
    if (!wk.days || !wk.days.length) return;
    const m = wk.days[0].date.slice(5, 7);
    if (m !== lastM) {
      if ((wi === 0 || wi - lastWi >= 3) && wi < cols - 1) {
        b += tx(gx0 + wi * step, lpY + 16, M_SHORT[Number(m) - 1], p.mute, 11.5, 500, "start", MONO);
        lastWi = wi;
      }
      lastM = m;
    }
  });

  // Weekday labels (Mon, Wed, Fri)
  b += tx(lpX + 28, gy0 + 1 * rowStep + size - 1, "Mon", p.mute, 11.5, 500, "end", MONO);
  b += tx(lpX + 28, gy0 + 3 * rowStep + size - 1, "Wed", p.mute, 11.5, 500, "end", MONO);
  b += tx(lpX + 28, gy0 + 5 * rowStep + size - 1, "Fri", p.mute, 11.5, 500, "end", MONO);

  // Cells
  recentWeeks.forEach((wk, wi) => {
    (wk.days || []).forEach((dy) => {
      const lv = d.level(dy.count);
      const col = cellColor(p, lv);
      const x = gx0 + wi * step;
      const y = gy0 + dy.weekday * rowStep;
      const isPeak = dy.date === d.peak.date && d.peak.count > 0;
      const stroke = isPeak ? p.green : (lv > 0 ? p.borderHi : p.border);
      b += '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(size) + '" height="' + f1(size) + '" rx="2.8" fill="' + (isPeak ? p.green : col.f) + '" fill-opacity="' + (isPeak ? "1" : col.o) + '" stroke="' + stroke + '" stroke-width="' + (isPeak ? "1.1" : "0.5") + '"/>';
    });
  });

  // Right panel: Top KPI row + Bottom Languages card (x: 582..890, y: 74..194)
  const rpX = 582, rpW = 308;
  const kpiGap = 8;
  const kpiW = (rpW - kpiGap * 2) / 3;
  const kpiY = 74, kpiH = 54;
  const kpis = [
    { label: "TOTAL", value: fmt(d.totals.total), color: p.cyan },
    { label: "STREAK", value: d.curStreak + "d", color: p.green },
    { label: d.totals.stars > 0 ? "STARS" : "PEAK", value: fmt(d.totals.stars > 0 ? d.totals.stars : d.peak.count), color: p.indigo }
  ];

  kpis.forEach((k, i) => {
    const x = rpX + i * (kpiW + kpiGap);
    b += '<rect x="' + f1(x) + '" y="' + kpiY + '" width="' + f1(kpiW) + '" height="' + kpiH + '" rx="8" fill="' + p.card + '" stroke="' + p.border + '" stroke-width="1"/>';
    b += tx(x + 10, kpiY + 20, k.label, p.mute, 11.5, 600, "start", MONO);
    b += tx(x + 10, kpiY + 42, k.value, k.color, 15.5, 700, "start", MONO);
  });

  // Bottom Languages card (y: 136..194)
  const langY = 136, langH = 58;
  b += '<rect x="' + rpX + '" y="' + langY + '" width="' + rpW + '" height="' + langH + '" rx="8" fill="' + p.card + '" stroke="' + p.border + '" stroke-width="1"/>';
  b += tx(rpX + 12, langY + 18, "TOP LANGUAGES", p.mute, 11.5, 600, "start", MONO);

  const langs = (d.topLangs || []).slice(0, 3);
  const barX = rpX + 12, barY = langY + 25, barW = rpW - 24, barH = 8;
  const segColors = [p.cyan, p.indigo, p.green];

  if (langs.length) {
    const totalPct = langs.reduce((s, l) => s + (l.pct > 0 ? l.pct : (l.repos || 1)), 0) || 1;
    let curX = barX;
    langs.forEach((l, i) => {
      const weight = l.pct > 0 ? l.pct : (l.repos || 1);
      const w = i === langs.length - 1 ? Math.max(4, barX + barW - curX) : Math.max(6, (weight / totalPct) * barW);
      b += '<rect x="' + f1(curX) + '" y="' + barY + '" width="' + f1(w) + '" height="' + barH + '" rx="3" fill="' + segColors[i % segColors.length] + '"/>';
      curX += w + 2;
    });

    const colW = barW / langs.length;
    langs.forEach((l, i) => {
      const lx = barX + i * colW;
      const ly = langY + 48;
      const shortName = l.name.length > 9 ? l.name.slice(0, 8) + "." : l.name;
      const stat = l.pct > 0 ? (Math.round(l.pct) + "%") : (l.repos + "r");
      b += '<circle cx="' + f1(lx + 4) + '" cy="' + f1(ly - 4) + '" r="3.5" fill="' + segColors[i % segColors.length] + '"/>';
      b += tx(lx + 12, ly, shortName + " " + stat, p.ink2, 11.5, 500, "start", SANS);
    });
  } else {
    b += '<rect x="' + barX + '" y="' + barY + '" width="' + barW + '" height="' + barH + '" rx="3" fill="' + p.grid + '"/>';
    b += tx(barX, langY + 48, "Public language stats unavailable", p.mute, 11.5, 500, "start", MONO);
  }

  b += "</g>";

  const footL = d.login + " · last " + sliceCount + " weeks · " + d.activeDays + " active days";
  const footR = fmt(d.totals.commits) + " commits · " + fmt(d.totals.prs) + " PRs · peak " + d.peak.count;
  return { b, css: "", footL, footR };
}
