import { MONO, fmt, f1, tx, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
  const recent = d.weeklyTotals.slice(-16);
  while (recent.length < 16) recent.unshift(0);
  const recMax = Math.max(1, ...recent);
  const recSum = recent.reduce((a, c) => a + c, 0);
  const recAvg = Math.round(recSum / recent.length);
  const peakIdx = recent.indexOf(Math.max(...recent));

  const css = [
    "@keyframes blinkCur{0%,48%{opacity:1}50%,100%{opacity:0}}",
    "@keyframes liveDot{0%,100%{opacity:0.45}50%{opacity:1}}",
    ".term-cur{animation:blinkCur 1.1s step-end infinite}",
    ".term-dot{animation:liveDot 2.2s ease-in-out infinite}"
  ].join("");

  const logRows = [
    { tag: "[ OK ]", tc: p.green, msg: "init contrib-kernel  span=" + d.span },
    { tag: "[ OK ]", tc: p.green, msg: "mount calendar  total=" + fmt(d.totals.total) + " active=" + d.activeDays + "/" + d.days.length + "d" },
    { tag: "[INFO]", tc: p.cyan, msg: "streak check  cur=" + d.curStreak + "d best=" + d.longestStreak + "d" },
    { tag: "[PEAK]", tc: p.cyan, msg: "top burst  count=" + d.peak.count + " date=" + d.peak.date },
    { tag: "[SYNC]", tc: p.indigo, msg: "mix  pub=" + fmt(d.totals.commits) + " priv=" + fmt(d.totals.restricted) + " pr=" + d.totals.prs + " iss=" + d.totals.issues },
    { tag: "[LANG]", tc: p.indigo, msg: "stack=" + safeLangLabel(d.topLangs) + "  repos=" + d.totals.publicRepos + " stars=" + d.totals.stars }
  ];

  let b = '<g clip-path="url(#clip-20)">';

  // Terminal Window Shell (x:34..886, y:72..236)
  b += '<rect x="34" y="72" width="852" height="164" rx="10" fill="' + p.bg + '" stroke="' + p.borderHi + '" stroke-width="1.2"/>';
  b += '<rect x="34" y="72" width="852" height="24" rx="10" fill="' + p.card + '" stroke="' + p.border + '" stroke-width="1"/>';
  b += '<rect x="34" y="86" width="852" height="10" fill="' + p.card + '"/>';
  b += '<line x1="34" y1="96" x2="886" y2="96" stroke="' + p.border + '" stroke-width="1"/>';

  // Titlebar dots & host label
  b += '<circle cx="52" cy="84" r="4" fill="' + p.mute + '"/>';
  b += '<circle cx="67" cy="84" r="4" fill="' + p.cyan + '"/>';
  b += '<circle class="m term-dot" cx="82" cy="84" r="4" fill="' + p.green + '"/>';
  b += tx(460, 88, (d.login || "builder") + "@github: ~/contrib-telemetry --live", p.ink2, 11.5, 600, "middle", MONO);
  b += tx(870, 88, "tty0 · 0-smil", p.mute, 11.5, 500, "end", MONO);

  // Left Boot Log rows
  logRows.forEach((r, i) => {
    const ry = 117 + i * 17.5;
    b += tx(50, ry, r.tag, r.tc, 11.5, 700, "start", MONO);
    b += tx(102, ry, r.msg, i <= 1 ? p.ink : p.ink2, 11.5, 500, "start", MONO);
  });

  // Active shell prompt line + blinking cursor
  b += tx(50, 224, "$ status --ready", p.green, 11.5, 700, "start", MONO);
  b += tx(174, 224, "OK", p.cyan, 11.5, 700, "start", MONO);
  b += '<rect class="m term-cur" x="196" y="213" width="8" height="12.5" rx="1" fill="' + p.green + '"/>';
  b += tx(584, 224, "16w avg " + recAvg + "/wk", p.mute, 11.5, 500, "end", MONO);

  // Vertical divider
  b += '<line x1="600" y1="106" x2="600" y2="226" stroke="' + p.border + '" stroke-width="1"/>';

  // Right 16-week Velocity Histogram (x:616..870)
  b += tx(616, 117, "LAST 16 WEEKS (VELOCITY)", p.mute, 11.5, 700, "start", MONO);
  const bx0 = 616;
  const barW = 11.6;
  const gap = 4.2;
  const baseY = 201;
  const maxH = 70;

  recent.forEach((v, i) => {
    const x = bx0 + i * (barW + gap);
    const bh = v <= 0 ? 3 : Math.max(5, (v / recMax) * maxH);
    const by = baseY - bh;
    let fill = p.cyanBg;
    if (i === peakIdx && v > 0) fill = p.green;
    else if (i === recent.length - 1 && v > 0) fill = p.cyan;
    else if (v >= recAvg && v > 0) fill = p.indigo;
    else if (v <= 0) fill = p.grid;
    b += '<rect x="' + f1(x) + '" y="' + f1(by) + '" width="' + f1(barW) + '" height="' + f1(bh) + '" rx="2" fill="' + fill + '" stroke="' + p.border + '" stroke-width="0.4"/>';
    if (i === peakIdx && v > 0) {
      b += '<circle cx="' + f1(x + barW / 2) + '" cy="' + f1(by - 5) + '" r="2.2" fill="' + p.green + '"/>';
    }
  });

  b += '<line x1="616" y1="' + baseY + '" x2="866" y2="' + baseY + '" stroke="' + p.borderHi + '" stroke-width="1"/>';
  b += tx(616, 220, "w-16", p.mute, 11.5, 500, "start", MONO);
  b += tx(741, 220, "max " + recMax, p.green, 11.5, 600, "middle", MONO);
  b += tx(866, 220, "now", p.cyan, 11.5, 600, "end", MONO);

  b += "</g>";

  const footL = d.login + " · tty0 boot telemetry · zero SMIL";
  const footR = fmt(d.totals.total) + " total · " + d.curStreak + "d streak · peak " + d.peak.count;
  return { b, css, footL, footR };
}
