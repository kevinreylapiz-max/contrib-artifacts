import { MONO, fmt, f1, tx, cellColor } from "../../src/core.mjs";

function fmtNum(n) {
  const s = Number(n).toFixed(1);
  return s === "-0.0" ? "0.0" : s;
}

function predictX(bx, by, vx, vy, targetY, minX, maxX) {
  if (vy <= 1) return (minX + maxX) / 2;
  const t = (targetY - by) / vy;
  if (t <= 0) return bx;
  let px = bx + vx * t;
  const span = maxX - minX;
  if (span <= 0) return bx;
  let rel = px - minX;
  const period = span * 2;
  rel = ((rel % period) + period) % period;
  return rel <= span ? (minX + rel) : (maxX - (rel - span));
}

export default function render(p, d) {
  const cols = Math.max(1, d.weeks.length);
  const rows = 7;

  // Arena bounds inside 920x280 safe panel (x:42..878, y:94..232)
  const arX = 42, arY = 94, arW = 836, arH = 138;
  const wallL = arX + 8, wallR = arX + arW - 8;
  const wallT = arY + 6;
  const padW = 72, padH = 7, padY = arY + arH - 16; // y=216
  const ballR = 3.6;
  const minX = wallL + ballR, maxX = wallR - ballR;
  const minY = wallT + ballR;
  const bounceY = padY - ballR;

  // Map every day (cols x 7) to brick coordinates along top wall (y:104..174)
  const brickZoneW = wallR - wallL - 12;
  const stepX = Math.min(15.2, brickZoneW / Math.max(52, cols));
  const bw = Math.max(9.0, stepX - 2.6);
  const stepY = 10.0;
  const bh = 7.4;
  const gx0 = wallL + 6 + (brickZoneW - cols * stepX) / 2;
  const gy0 = wallT + 6;

  const bricks = [];
  d.weeks.forEach((wk, w) => {
    wk.days.forEach((dy) => {
      if (dy.weekday >= 0 && dy.weekday < rows) {
        const cnt = Number(dy.count || 0);
        const lv = d.level(cnt);
        bricks.push({
          w, wd: dy.weekday, count: cnt, lv,
          x: gx0 + w * stepX,
          y: gy0 + dy.weekday * stepY,
          alive: cnt > 0,
          hitTime: null
        });
      }
    });
  });
  const activeTotal = bricks.filter((br) => br.alive).length;

  // Deterministic fixed-timestep physics simulation
  const basePadX = arX + (arW - padW) / 2;
  const baseBallX = basePadX + padW / 2;
  const baseBallY = bounceY - 2;

  let bx = baseBallX, by = baseBallY;
  let vx = 148, vy = -132;
  let px = basePadX;
  const dt = 1 / 60;
  const simEnd = 13.0;
  const maxHits = 26;
  const hits = [];

  const ballKeys = [{ t: 0, x: bx, y: by }];
  const padKeys = [{ t: 0, x: px }];
  let lastPadKeyT = 0;

  const pushBall = (t) => {
    const prev = ballKeys[ballKeys.length - 1];
    if (t - prev.t >= 0.03) ballKeys.push({ t, x: bx, y: by });
  };
  const pushPad = (t, force = false) => {
    if (force || t - lastPadKeyT >= 0.16) {
      padKeys.push({ t, x: px });
      lastPadKeyT = t;
    }
  };

  let simT = 0;
  let score = 0;
  for (let tick = 1; tick <= Math.round(simEnd / dt); tick++) {
    simT = tick * dt;
    bx += vx * dt;
    by += vy * dt;

    let bounced = false;
    if (bx <= minX) { bx = minX; vx = Math.abs(vx); bounced = true; }
    else if (bx >= maxX) { bx = maxX; vx = -Math.abs(vx); bounced = true; }
    if (by <= minY) { by = minY; vy = Math.abs(vy); bounced = true; }

    // Brick AABB collision
    for (let i = 0; i < bricks.length; i++) {
      const br = bricks[i];
      if (!br.alive) continue;
      if (bx + ballR >= br.x && bx - ballR <= br.x + bw && by + ballR >= br.y && by - ballR <= br.y + bh) {
        br.alive = false;
        br.hitTime = simT;
        const oL = (bx + ballR) - br.x;
        const oR = (br.x + bw) - (bx - ballR);
        const oT = (by + ballR) - br.y;
        const oB = (br.y + bh) - (by - ballR);
        const minO = Math.min(oL, oR, oT, oB);
        if (minO === oL || minO === oR) vx = -vx;
        else vy = -vy;
        // Slight deterministic horizontal spin from hit offset
        const offset = (bx - (br.x + bw / 2)) / (bw / 2);
        vx = Math.max(-210, Math.min(210, vx + offset * 18));
        if (Math.abs(vy) < 95) vy = vy < 0 ? -95 : 95;
        score += br.lv * 10;
        hits.push({ t: simT, x: br.x + bw / 2, y: br.y + bh / 2, lv: br.lv });
        bounced = true;
        break;
      }
    }

    // Tracking paddle moves smoothly toward predicted intercept when ball descends
    const aimX = vy > 0 ? predictX(bx, by, vx, vy, bounceY, minX, maxX) : (arX + arW / 2 + (bx - baseBallX) * 0.25);
    const targetPadX = Math.max(wallL, Math.min(wallR - padW, aimX - padW / 2));
    const maxStep = 430 * dt;
    const diff = targetPadX - px;
    if (Math.abs(diff) <= maxStep) px = targetPadX;
    else px += Math.sign(diff) * maxStep;

    if (vy > 0 && by >= bounceY) {
      by = bounceY;
      // Snap guard so paddle visually catches cleanly inside wall bounds
      px = Math.max(wallL, Math.min(wallR - padW, bx - padW / 2));
      const padCenter = px + padW / 2;
      const rel = (bx - padCenter) / (padW / 2);
      vx = Math.max(-210, Math.min(210, vx + rel * 75));
      if (Math.abs(vx) < 70) vx = (tick % 2 === 0 ? 1 : -1) * 95;
      vy = -Math.max(125, Math.abs(vy));
      pushPad(simT, true);
      bounced = true;
    }

    if (bounced) pushBall(simT);
    else if (simT - lastPadKeyT >= 0.25) pushPad(simT, false);

    if (hits.length >= maxHits && by >= bounceY - 4) break;
  }

  const endRallyT = Math.max(4, simT);
  pushBall(endRallyT);
  pushPad(endRallyT, true);
  const loopDur = endRallyT + 1.4; // hold + smooth reset

  const pctOf = (t) => Math.max(0, Math.min(100, (t / loopDur) * 100));
  const dedupe = (items, mapFn) => {
    const seen = new Set();
    const out = [];
    for (const it of items) {
      const k = it.pct.toFixed(1);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(k + "%{" + mapFn(it) + "}");
    }
    return out.join("");
  };

  const bStops = ballKeys.map((k) => ({ pct: pctOf(k.t), dx: k.x - baseBallX, dy: k.y - baseBallY }));
  const endPct = pctOf(endRallyT);
  bStops.push({ pct: Math.min(97.5, endPct + 2.5), dx: 0, dy: 0 });
  bStops.push({ pct: 100, dx: 0, dy: 0 });

  const pStops = padKeys.map((k) => ({ pct: pctOf(k.t), dx: k.x - basePadX }));
  pStops.push({ pct: Math.min(97.5, endPct + 2.5), dx: 0 });
  pStops.push({ pct: 100, dx: 0 });

  const durStr = loopDur.toFixed(1);
  let css = "";
  css += "@keyframes ballMove{" + dedupe(bStops, (s) => "transform:translate(" + fmtNum(s.dx) + "px," + fmtNum(s.dy) + "px)") + "}";
  css += "@keyframes padMove{" + dedupe(pStops, (s) => "transform:translate(" + fmtNum(s.dx) + "px,0px)") + "}";

  // Bucketed brick break keyframes (zero transform-box overhead on 365 bricks)
  const brickBuckets = 18;
  for (let i = 0; i < brickBuckets; i++) {
    const hp = Math.max(1, Math.min(92, Math.round(((i + 0.5) / brickBuckets) * (endPct || 90))));
    const bf = Math.max(0.4, hp - 0.6);
    css += "@keyframes bb" + i + "{0%," + bf + "%{opacity:1}" + hp + "%,95%{opacity:0.06}98.5%,100%{opacity:1}}";
  }

  // Hit-pop ring keyframes for first 8 hits (hidden in reduced-motion mode)
  const fxHits = hits.slice(0, 8);
  fxHits.forEach((h, i) => {
    const hp = pctOf(h.t);
    const p0 = Math.max(0.2, hp - 0.4).toFixed(1);
    const p1 = hp.toFixed(1);
    const p2 = Math.min(97, hp + 3.2).toFixed(1);
    css += "@keyframes fx" + i + "{0%," + p0 + "%{opacity:0;transform:scale(0.3)}" + p1 + "%{opacity:0.95;transform:scale(0.8)}" + p2 + "%,100%{opacity:0;transform:scale(1.9)}}";
  });

  css += ".ball{animation:ballMove " + durStr + "s linear infinite;transform-box:view-box}";
  css += ".paddle{animation:padMove " + durStr + "s linear infinite;transform-box:view-box}";
  css += ".fx{opacity:0;transform-box:fill-box;transform-origin:50% 50%}";
  for (let i = 0; i < brickBuckets; i++) {
    css += ".bb" + i + "{animation:bb" + i + " " + durStr + "s linear infinite}";
  }
  fxHits.forEach((_, i) => {
    css += ".fx" + i + "{animation:fx" + i + " " + durStr + "s linear infinite}";
  });
  css += "@media (prefers-reduced-motion: reduce){.fx{animation:none!important;opacity:0!important}}";

  let b = "";
  // HUD strip (y: 70..88)
  b += tx(44, 84, "BREAKOUT SIM  ·  PHYSICS SOLVED (" + durStr + "s LOOP)", p.cyan, 11.5, 700, "start", MONO);
  b += tx(510, 84, "BRICKS: " + activeTotal + " ACTIVE", p.ink2, 11.5, 600, "middle", MONO);
  b += tx(876, 84, "CLEARED: " + hits.length + "  ·  SCORE " + score, p.green, 11.5, 700, "end", MONO);

  // Arena box + side rails
  b += '<rect x="' + arX + '" y="' + arY + '" width="' + arW + '" height="' + arH + '" rx="8" fill="' + p.bg + '" stroke="' + p.borderHi + '" stroke-width="1.2"/>';
  b += '<line x1="' + wallL + '" y1="' + wallT + '" x2="' + wallR + '" y2="' + wallT + '" stroke="' + p.border + '" stroke-width="1"/>';
  b += '<line x1="' + wallL + '" y1="' + (arY + arH - 6) + '" x2="' + wallR + '" y2="' + (arY + arH - 6) + '" stroke="' + p.border + '" stroke-width="1"/>';

  b += '<g clip-path="url(#clip-18)">';

  // Bricks grid (every day of the year)
  for (let i = 0; i < bricks.length; i++) {
    const br = bricks[i];
    if (br.count <= 0) {
      b += '<rect x="' + f1(br.x) + '" y="' + f1(br.y) + '" width="' + f1(bw) + '" height="' + f1(bh) + '" rx="1.6" fill="' + p.card + '" fill-opacity="0.35" stroke="' + p.border + '" stroke-width="0.4"/>';
      continue;
    }
    const col = cellColor(p, br.lv);
    const isPeak = (br.w === d.peak.wi && br.wd === d.peak.weekday);
    let cls = "";
    if (br.hitTime !== null) {
      const bi = Math.min(brickBuckets - 1, Math.floor((br.hitTime / Math.max(0.1, endRallyT)) * brickBuckets));
      cls = ' class="m bb' + bi + '"';
    }
    const fill = isPeak ? p.green : col.f;
    const fOp = isPeak ? "1" : col.o;
    b += '<rect' + cls + ' x="' + f1(br.x) + '" y="' + f1(br.y) + '" width="' + f1(bw) + '" height="' + f1(bh) + '" rx="1.8" fill="' + fill + '" fill-opacity="' + fOp + '"/>';
  }

  // Hit-burst rings (purely visual during animation; hidden under reduced motion)
  fxHits.forEach((h, i) => {
    b += '<circle class="fx fx' + i + '" cx="' + f1(h.x) + '" cy="' + f1(h.y) + '" r="6" fill="none" stroke="' + p.green + '" stroke-width="1.3"/>';
  });

  // Static resting trajectory hint (subtle dotted line)
  b += '<line x1="' + f1(baseBallX) + '" y1="' + f1(baseBallY) + '" x2="' + f1(baseBallX + 86) + '" y2="' + f1(baseBallY - 76) + '" stroke="' + p.borderHi + '" stroke-width="1" stroke-dasharray="3 3" stroke-opacity="0.5"/>';

  // Paddle anchored at center (static/reduced-motion safe)
  b += '<g class="m paddle">';
  b += '<rect x="' + f1(basePadX) + '" y="' + f1(padY) + '" width="' + padW + '" height="' + padH + '" rx="3.5" fill="' + p.green + '" stroke="' + p.bg + '" stroke-width="0.6"/>';
  b += '<rect x="' + f1(basePadX + 10) + '" y="' + f1(padY + 1.5) + '" width="' + (padW - 20) + '" height="1.6" rx="0.8" fill="' + p.ink + '" fill-opacity="0.7"/>';
  b += "</g>";

  // Ball anchored above center paddle (static/reduced-motion safe)
  b += '<g class="m ball">';
  b += '<circle cx="' + f1(baseBallX) + '" cy="' + f1(baseBallY) + '" r="' + ballR + '" fill="' + p.cyan + '" stroke="' + p.ink + '" stroke-width="0.9"/>';
  b += "</g>";

  b += "</g>";

  const footL = d.login + " · " + hits.length + " brick collisions solved at dt=1/60s · zero SMIL";
  const footR = fmt(d.totals.total) + " total · " + d.curStreak + "d streak · peak " + d.peak.count;
  return { b, css, footL, footR };
}
