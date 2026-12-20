import { MONO, SANS, fmt, f1, tx, safeLangLabel } from "../../src/core.mjs";

function classFor(topLangs) {
  const top = (topLangs && topLangs[0] && topLangs[0].name) ? topLangs[0].name : "";
  const map = {
    TypeScript: "SYS ARCHITECT",
    JavaScript: "WEB ARTIFICER",
    PowerShell: "AUTO MAGE",
    Python: "ML ALCHEMIST",
    Rust: "CORE KNIGHT",
    Go: "CLOUD RANGER",
    "C++": "ENGINE SMITH",
    "C#": "DOTNET PALADIN",
    C: "KERNEL WARDEN",
    Java: "JVM SENTINEL"
  };
  return map[top] || "CODE ARTIFICER";
}

function rankFor(total) {
  if (total >= 2500) return "S";
  if (total >= 1500) return "A";
  if (total >= 700) return "B";
  return "C";
}

export default function render(p, d) {
  const total = Math.max(0, Number(d.totals.total || 0));
  const lvl = Math.max(1, Math.floor(Math.sqrt(total) / 1.5));
  const rank = rankFor(total);
  const xpStep = 250;
  const xpCur = total % xpStep;
  const xpPct = Math.max(0.05, xpCur / xpStep);
  const activePct = Math.round((d.activeDays / Math.max(1, d.days.length)) * 100);
  const initials = (d.login || "DB").replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "DB";
  const loginDisp = (d.login || "builder").length > 15 ? d.login.slice(0, 14) + "…" : d.login;
  const clsTitle = classFor(d.topLangs);

  const strScore = Math.min(99, Math.max(8, Math.round(total / 25)));
  const dexScore = Math.min(99, Math.max(8, Math.round((d.curStreak / Math.max(1, d.longestStreak || 30)) * 88 + Math.min(11, d.curStreak / 8))));
  const ops = Number(d.totals.prs || 0) + Number(d.totals.issues || 0);
  const intScore = Math.min(99, Math.max(10, Math.round(ops * 1.15 + Math.min(28, Number(d.totals.publicRepos || 0) * 2.5))));
  const vitScore = Math.min(99, Math.max(8, activePct));
  const wisScore = Math.min(99, Math.max(10, Math.round(Number(d.totals.publicRepos || 0) * 7 + Number(d.totals.reposCreated || 0) * 5)));
  const chaScore = Math.min(99, Math.max(8, Math.round(Number(d.totals.stars || 0) * 2.4 + (Number(d.totals.restricted || 0) > 0 ? 18 : 0))));

  const attrs = [
    { k: "STR", score: strScore, raw: fmt(total), col: p.cyan },
    { k: "DEX", score: dexScore, raw: d.curStreak + "d", col: p.green },
    { k: "INT", score: intScore, raw: ops + " ops", col: p.indigo },
    { k: "VIT", score: vitScore, raw: activePct + "%", col: p.green },
    { k: "WIS", score: wisScore, raw: Number(d.totals.publicRepos || 0) + "r", col: p.cyan },
    { k: "CHA", score: chaScore, raw: Number(d.totals.stars || 0) + "*", col: p.indigo }
  ];

  const quests = [
    { label: "Streak Run", cur: d.curStreak, goal: 30, txt: d.curStreak + "/30d", col: p.green },
    { label: "Year Output", cur: total, goal: 1500, txt: (total >= 1000 ? (total / 1000).toFixed(1) + "k" : String(total)) + "/1.5k", col: p.cyan },
    { label: "PR + Issues", cur: ops, goal: 100, txt: ops + "/100", col: p.indigo }
  ];

  const css = [
    "@keyframes rpgAura{0%,100%{opacity:0.35;transform:scale(0.95)}50%{opacity:0.9;transform:scale(1.06)}}",
    "@keyframes xpBreath{0%,100%{opacity:0.86}50%{opacity:1}}",
    ".rpg-aura{animation:rpgAura 3.2s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 50%}",
    ".xp-fill{animation:xpBreath 2.8s ease-in-out infinite}"
  ].join("");

  let b = '<g clip-path="url(#clip-19)">';

  // Left Identity Card (x:34..300, y:74..232)
  b += '<rect x="34" y="74" width="266" height="158" rx="10" fill="' + p.card + '" stroke="' + p.borderHi + '" stroke-width="1.2"/>';
  // Hex Crest centered at (76, 118)
  b += '<polygon class="m rpg-aura" points="76,88 102,103 102,133 76,148 50,133 50,103" fill="none" stroke="' + p.green + '" stroke-width="1.4"/>';
  b += '<polygon points="76,93 98,105.5 98,130.5 76,143 54,130.5 54,105.5" fill="' + p.cyanBg + '" stroke="' + p.cyan + '" stroke-width="1.4"/>';
  b += tx(76, 123, initials, p.ink, 14, 800, "middle", MONO);

  b += tx(114, 108, loginDisp, p.ink, 14.5, 700, "start", SANS);
  b += tx(114, 126, clsTitle, p.cyan, 11.5, 700, "start", MONO);
  b += '<rect x="114" y="134" width="76" height="18" rx="4" fill="' + p.bg + '" stroke="' + p.green + '" stroke-width="1"/>';
  b += tx(152, 147, "LVL " + lvl, p.green, 11.5, 700, "middle", MONO);
  b += '<rect x="196" y="134" width="66" height="18" rx="4" fill="' + p.bg + '" stroke="' + p.indigo + '" stroke-width="1"/>';
  b += tx(229, 147, "RANK " + rank, p.indigo, 11.5, 700, "middle", MONO);

  b += '<line x1="50" y1="160" x2="284" y2="160" stroke="' + p.border + '" stroke-width="1"/>';

  b += tx(50, 176, "XP TO LVL " + (lvl + 1), p.mute, 11.5, 600, "start", MONO);
  b += tx(284, 176, xpCur + " / " + xpStep, p.ink2, 11.5, 600, "end", MONO);
  b += '<rect x="50" y="182" width="234" height="11" rx="5.5" fill="' + p.grid + '" stroke="' + p.border + '" stroke-width="0.8"/>';
  b += '<rect class="m xp-fill" x="50" y="182" width="' + f1(234 * xpPct) + '" height="11" rx="5.5" fill="' + p.green + '"/>';

  b += tx(50, 210, "CRIT: " + d.peak.count + " (" + d.peak.date + ")", p.ink2, 11.5, 600, "start", MONO);
  b += tx(50, 224, "GEAR: " + safeLangLabel(d.topLangs), p.mute, 11.5, 500, "start", MONO);

  // Center Attributes Panel (x:314..646, y:74..232)
  b += '<rect x="314" y="74" width="332" height="158" rx="10" fill="' + p.bg + '" stroke="' + p.border + '" stroke-width="1.2"/>';
  b += tx(330, 94, "CORE ATTRIBUTES", p.mute, 11.5, 700, "start", MONO);
  b += tx(630, 94, "ACTIVE " + activePct + "%", p.cyan, 11.5, 700, "end", MONO);
  b += '<line x1="330" y1="101" x2="630" y2="101" stroke="' + p.border + '" stroke-width="1"/>';

  attrs.forEach((a, i) => {
    const ry = 117 + i * 19.5;
    b += tx(330, ry, a.k, p.ink2, 11.5, 700, "start", MONO);
    b += '<rect x="366" y="' + f1(ry - 8.5) + '" width="166" height="8" rx="4" fill="' + p.grid + '"/>';
    const fw = Math.max(6, (166 * a.score) / 100);
    b += '<rect x="366" y="' + f1(ry - 8.5) + '" width="' + f1(fw) + '" height="8" rx="4" fill="' + a.col + '"/>';
    b += tx(562, ry, String(a.score), p.ink, 11.5, 700, "end", MONO);
    b += tx(630, ry, a.raw, p.mute, 11.5, 500, "end", MONO);
  });

  // Right Quest Log Panel (x:660..886, y:74..232)
  b += '<rect x="660" y="74" width="226" height="158" rx="10" fill="' + p.card + '" stroke="' + p.border + '" stroke-width="1.2"/>';
  b += tx(676, 94, "ACTIVE QUESTS", p.green, 11.5, 700, "start", MONO);
  b += '<line x1="676" y1="101" x2="870" y2="101" stroke="' + p.border + '" stroke-width="1"/>';

  quests.forEach((q, i) => {
    const qy = 120 + i * 35;
    const done = q.cur >= q.goal;
    const pct = Math.max(0.04, Math.min(1, q.cur / q.goal));
    b += '<rect x="676" y="' + (qy - 10) + '" width="12" height="12" rx="2.5" fill="' + (done ? p.green : p.bg) + '" stroke="' + (done ? p.green : p.borderHi) + '" stroke-width="1"/>';
    if (done) {
      b += '<polyline points="679,' + (qy - 4) + ' 681.5,' + (qy - 1.5) + ' 685.5,' + (qy - 7) + '" fill="none" stroke="' + p.bg + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    b += tx(696, qy, q.label, p.ink, 11.5, 600, "start", SANS);
    b += tx(870, qy, q.txt, p.ink2, 11.5, 600, "end", MONO);
    b += '<rect x="696" y="' + (qy + 6) + '" width="174" height="6" rx="3" fill="' + p.grid + '"/>';
    b += '<rect x="696" y="' + (qy + 6) + '" width="' + f1(174 * pct) + '" height="6" rx="3" fill="' + q.col + '"/>';
  });

  b += tx(676, 222, "BEST STREAK: " + d.longestStreak + "d", p.mute, 11.5, 500, "start", MONO);
  b += tx(870, 222, d.curStreak > 0 ? "BUFFED" : "REST", d.curStreak > 0 ? p.green : p.cyan, 11.5, 700, "end", MONO);
  b += "</g>";

  const footL = d.login + " · LVL " + lvl + " " + clsTitle + " · " + d.span;
  const footR = fmt(total) + " XP · " + d.curStreak + "d streak · peak " + d.peak.count;
  return { b, css, footL, footR };
}
