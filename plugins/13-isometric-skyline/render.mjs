import { MONO, SANS, esc, fmt, f1, tx, cellColor, tierAccent, gridMetrics, baseGridCoords, monthTicksPal, renderGridLegend, buildOrthogonalTrace, safeLangLabel } from "../../src/core.mjs";

export default function render(p, d) {
    const cols = Math.ceil(d.weeks.length / 2);
    const ox = 186, oy = 160, ux = 23, vx = -10, vy = 6.2, utx = 19.5, vtx = -8.5, vty = 4.8;
    let maxCnt = 1;
    for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) {
      const a = d.weeks[c * 2] && d.weeks[c * 2].days[r] ? d.weeks[c * 2].days[r].count : 0;
      const z = d.weeks[c * 2 + 1] && d.weeks[c * 2 + 1].days[r] ? d.weeks[c * 2 + 1].days[r].count : 0;
      if (a + z > maxCnt) maxCnt = a + z;
    }
    let b = "<g clip-path=\"url(#clip-13)\">";
    b += tx(36, 81, "27x7 bi-weekly blocks · height ~ sqrt(volume) · max capped clear of header", p.mute, 11.5, 500, "start");
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < cols; c++) {
        const a = d.weeks[c * 2] && d.weeks[c * 2].days[r] ? d.weeks[c * 2].days[r].count : 0;
        const z = d.weeks[c * 2 + 1] && d.weeks[c * 2 + 1].days[r] ? d.weeks[c * 2 + 1].days[r].count : 0;
        const cnt = a + z;
        const ht = cnt === 0 ? 3 : Math.min(60, 7 + Math.sqrt(cnt / maxCnt) * 53);
        const bx = ox + c * ux + r * vx, by = oy + r * vy;
        const p0x = bx, p0y = by, p1x = bx + utx, p1y = by, p2x = bx + utx + vtx, p2y = by + vty, p3x = bx + vtx, p3y = by + vty;
        const topCol = cnt === 0 ? p.grid : (ht > 38 ? p.green : (ht > 20 ? p.cyan : p.indigo));
        const pulseCls = ht > 38 ? " class=\"m\"" : "";
        b += "<polygon points=\"" + f1(p3x) + "," + f1(p3y - ht) + " " + f1(p2x) + "," + f1(p2y - ht) + " " + f1(p2x) + "," + f1(p2y) + " " + f1(p3x) + "," + f1(p3y) + "\" fill=\"" + p.card + "\" stroke=\"" + p.bg + "\" stroke-width=\"0.4\"/>";
        b += "<polygon points=\"" + f1(p1x) + "," + f1(p1y - ht) + " " + f1(p2x) + "," + f1(p2y - ht) + " " + f1(p2x) + "," + f1(p2y) + " " + f1(p1x) + "," + f1(p1y) + "\" fill=\"" + p.border + "\" stroke=\"" + p.bg + "\" stroke-width=\"0.4\"/>";
        b += "<polygon" + pulseCls + " points=\"" + f1(p0x) + "," + f1(p0y - ht) + " " + f1(p1x) + "," + f1(p1y - ht) + " " + f1(p2x) + "," + f1(p2y - ht) + " " + f1(p3x) + "," + f1(p3y - ht) + "\" fill=\"" + topCol + "\" stroke=\"" + p.bg + "\" stroke-width=\"0.4\"/>";
      }
    }
    b += "</g>";
    const css = "@keyframes cap{0%,100%{opacity:1}50%{opacity:0.55}}.m{animation:cap 3s ease-in-out infinite}";
    return { b, css };
  }
