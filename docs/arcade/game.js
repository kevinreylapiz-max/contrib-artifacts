const W = 920;
const H = 340;
const ROWS = 7;

const PALETTES = {
  dark: {
    bg: "#080B12", panel: "#0E1420", card: "#141C2B", grid: "#1B2436",
    border: "#222E44", borderHi: "#334566", ink: "#F0F6FC", ink2: "#C6D3E3",
    mute: "#8A9BB5", cyan: "#38BDF8", cyanBg: "#0C2438", indigo: "#818CF8", green: "#34D399"
  },
  light: {
    bg: "#F7F9FC", panel: "#FFFFFF", card: "#EEF2F8", grid: "#E2E8F0",
    border: "#CBD5E1", borderHi: "#94A3B8", ink: "#0F172A", ink2: "#334155",
    mute: "#475569", cyan: "#0284C7", cyanBg: "#E0F2FE", indigo: "#4F46E5", green: "#059669"
  }
};

const canvas = document.getElementById("arcadeCanvas");
const ctx = canvas.getContext("2d");

const els = {
  themeBtn: document.getElementById("themeBtn"),
  autoBtn: document.getElementById("autoBtn"),
  pauseBtn: document.getElementById("pauseBtn"),
  restartBtn: document.getElementById("restartBtn"),
  speedSel: document.getElementById("speedSel"),
  jsonInput: document.getElementById("jsonInput"),
  hudLogin: document.getElementById("hudLogin"),
  hudScore: document.getElementById("hudScore"),
  hudBest: document.getElementById("hudBest"),
  hudCleared: document.getElementById("hudCleared"),
  hudStreak: document.getElementById("hudStreak"),
  hudStatus: document.getElementById("hudStatus"),
  banner: document.getElementById("banner"),
  bannerTitle: document.getElementById("bannerTitle"),
  bannerSub: document.getElementById("bannerSub"),
  bannerBtn: document.getElementById("bannerBtn"),
  tabs: Array.from(document.querySelectorAll(".tab")),
  dpadBtns: Array.from(document.querySelectorAll(".dpad-btn"))
};

const state = {
  theme: "dark",
  mode: "pacman",
  autoPilot: true,
  paused: false,
  speed: 1,
  data: null,
  score: 0,
  best: loadBest(),
  cleared: 0,
  totalActive: 0,
  status: "PLAYING",
  gameOver: false,
  won: false,
  keys: new Set(),
  particles: [],
  sim: null
};

function loadBest() {
  try {
    return JSON.parse(localStorage.getItem("contribArcadeBest") || "{}");
  } catch {
    return {};
  }
}

function saveBest(mode, score) {
  if (score > (state.best[mode] || 0)) {
    state.best[mode] = score;
    try {
      localStorage.setItem("contribArcadeBest", JSON.stringify(state.best));
    } catch {
      // ignore storage restrictions
    }
  }
}

function palette() {
  return PALETTES[state.theme] || PALETTES.dark;
}

function levelColor(p, lv) {
  if (lv <= 0) return { f: p.grid, a: 0.7 };
  if (lv === 1) return { f: p.cyanBg, a: 1 };
  if (lv === 2) return { f: p.indigo, a: 0.62 };
  if (lv === 3) return { f: p.cyan, a: 0.8 };
  return { f: p.cyan, a: 1 };
}

function normalizeInput(raw) {
  if (raw && raw.data && raw.data.user && raw.data.user.contributionsCollection) {
    const u = raw.data.user;
    const cal = u.contributionsCollection.contributionCalendar;
    return buildDataset(
      u.login || "github-user",
      cal.weeks.map((wk) => wk.contributionDays.map((d) => ({
        date: d.date,
        count: Number(d.contributionCount || 0),
        weekday: Number(d.weekday)
      })))
    );
  }
  if (raw && raw.contributionCalendar && Array.isArray(raw.contributionCalendar.weeks)) {
    return buildDataset(
      raw.login || "github-user",
      raw.contributionCalendar.weeks.map((wk) => wk.contributionDays.map((d) => ({
        date: d.date,
        count: Number(d.contributionCount || 0),
        weekday: Number(d.weekday)
      })))
    );
  }
  if (raw && Array.isArray(raw.weeks)) {
    return buildDataset(
      raw.login || "demo-builder",
      raw.weeks.map((wk) => (wk.days || wk.contributionDays || []).map((d) => ({
        date: d.date || "",
        count: Number(d.count ?? d.contributionCount ?? 0),
        weekday: Number(d.weekday ?? 0)
      })))
    );
  }
  throw new Error("Unsupported JSON format. Expected contrib-artifacts contributions.json or GitHub GraphQL calendar JSON.");
}

function buildDataset(login, weeksArr) {
  const cols = Math.max(10, weeksArr.length);
  const counts = [];
  const flat = [];
  for (let w = 0; w < cols; w++) {
    const row = Array(ROWS).fill(0);
    const days = weeksArr[w] || [];
    for (const d of days) {
      if (d.weekday >= 0 && d.weekday < ROWS) {
        const c = Math.max(0, Number(d.count || 0));
        row[d.weekday] = c;
        if (c > 0) counts.push(c);
        flat.push({ w, wd: d.weekday, c, date: d.date || "" });
      }
    }
    weeksArr[w] = row;
  }
  counts.sort((a, b) => a - b);
  const pct = (q) => (counts.length ? counts[Math.min(counts.length - 1, Math.floor(counts.length * q))] : 1);
  const q1 = Math.max(1, pct(0.25));
  const q2 = Math.max(q1 + 1, pct(0.55));
  const q3 = Math.max(q2 + 1, pct(0.85));
  const level = (c) => (c <= 0 ? 0 : c <= q1 ? 1 : c <= q2 ? 2 : c <= q3 ? 3 : 4);

  let peak = { w: 0, wd: 0, c: 0, date: "" };
  let activeCount = 0;
  let total = 0;
  flat.sort((a, b) => a.w - b.w || a.wd - b.wd);
  for (const d of flat) {
    total += d.c;
    if (d.c > 0) {
      activeCount++;
      if (d.c >= peak.c) peak = d;
    }
  }
  let curStreak = 0;
  let idx = flat.length - 1;
  if (idx >= 0 && flat[idx].c === 0) idx--;
  for (let i = idx; i >= 0; i--) {
    if (flat[i].c > 0) curStreak++;
    else break;
  }
  return { login, cols, rows: ROWS, grid: weeksArr, level, peak, activeCount, total, curStreak };
}

function makeFallbackData() {
  const weeks = [];
  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let wd = 0; wd < ROWS; wd++) {
      const c = ((w * 7 + wd * 3) % 5 === 0) ? 0 : ((w * 11 + wd * 5) % 14) + 1;
      days.push({ date: "2026-01-01", count: (w === 42 && wd === 3) ? 42 : c, weekday: wd });
    }
    weeks.push({ days });
  }
  return normalizeInput({ login: "fallback-demo", weeks });
}

function spawnParticles(x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const spd = 45 + Math.random() * 90;
    state.particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.45, max: 0.45, color });
  }
}

function updateParticles(dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
}

function drawParticles() {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function gridLayout(cols, topPad = 48, botPad = 48) {
  const availW = W - 56;
  const availH = H - topPad - botPad;
  const step = Math.min(availW / cols, availH / ROWS);
  const ox = (W - cols * step) / 2;
  const oy = topPad + (availH - ROWS * step) / 2;
  return { step, ox, oy };
}

function showBanner(title, sub) {
  els.bannerTitle.textContent = title;
  els.bannerSub.textContent = sub;
  els.banner.classList.remove("hidden");
}

function hideBanner() {
  els.banner.classList.add("hidden");
}

function setMode(mode) {
  state.mode = mode;
  els.tabs.forEach((t) => {
    const active = t.dataset.mode === mode;
    t.classList.toggle("active", active);
    t.setAttribute("aria-selected", active ? "true" : "false");
  });
  resetGame();
}

function resetGame() {
  hideBanner();
  state.score = 0;
  state.cleared = 0;
  state.gameOver = false;
  state.won = false;
  state.paused = false;
  state.particles = [];
  state.status = "PLAYING";
  els.pauseBtn.textContent = "Pause";

  if (!state.data) return;
  state.totalActive = state.data.activeCount;
  if (state.mode === "pacman") state.sim = initPacman(state.data);
  else if (state.mode === "snake") state.sim = initSnake(state.data);
  else state.sim = initBreakout(state.data);
  syncHud();
}

function syncHud() {
  if (!state.data) return;
  els.hudLogin.textContent = state.data.login;
  els.hudScore.textContent = state.score.toLocaleString("en-US");
  els.hudBest.textContent = (state.best[state.mode] || 0).toLocaleString("en-US");
  els.hudCleared.textContent = state.cleared + " / " + state.totalActive;
  els.hudStreak.textContent = state.data.curStreak + "d";
  els.hudStatus.textContent = state.paused ? "PAUSED" : state.status;
  els.autoBtn.textContent = "Auto-Pilot: " + (state.autoPilot ? "ON" : "OFF");
  els.autoBtn.classList.toggle("active", state.autoPilot);
}

// --- PAC-MAN ---
function initPacman(data) {
  const pellets = [];
  for (let w = 0; w < data.cols; w++) {
    const col = [];
    for (let r = 0; r < ROWS; r++) col.push(data.grid[w][r] > 0);
    pellets.push(col);
  }
  return {
    px: 2, py: 3, tx: 2, ty: 3, dir: [1, 0], nextDir: [1, 0], progress: 1,
    mouth: 0, frightTimer: 0, lives: 3, pellets,
    ghosts: [
      { x: Math.floor(data.cols * 0.45), y: 1, tx: Math.floor(data.cols * 0.45), ty: 1, dir: [1, 0], p: 1, kind: "indigo", homeX: Math.floor(data.cols * 0.45), homeY: 1 },
      { x: data.cols - 4, y: 5, tx: data.cols - 4, ty: 5, dir: [-1, 0], p: 1, kind: "cyan", homeX: data.cols - 4, homeY: 5 }
    ]
  };
}

function choosePacAutoDir(sim, data) {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const cx = sim.tx, cy = sim.ty;
  let target = null, bestD = 1e9;
  for (let w = 0; w < data.cols; w++) {
    for (let r = 0; r < ROWS; r++) {
      if (!sim.pellets[w][r]) continue;
      const dist = Math.abs(w - cx) + Math.abs(r - cy);
      const isPeak = (w === data.peak.w && r === data.peak.wd);
      const score = isPeak ? dist * 0.55 : dist;
      if (score < bestD) { bestD = score; target = { w, r }; }
    }
  }
  let bestDir = sim.dir, bestVal = -1e9;
  for (const d of dirs) {
    const nx = cx + d[0], ny = cy + d[1];
    if (nx < 0 || nx >= data.cols || ny < 0 || ny >= ROWS) continue;
    let v = 0;
    if (target) v -= (Math.abs(target.w - nx) + Math.abs(target.r - ny)) * 2;
    if (sim.pellets[nx][ny]) v += 3;
    if (d[0] === -sim.dir[0] && d[1] === -sim.dir[1]) v -= 1.2;
    for (const g of sim.ghosts) {
      const gd = Math.abs(g.x - nx) + Math.abs(g.y - ny);
      if (sim.frightTimer > 0) v += Math.max(0, 6 - gd) * 2.5;
      else if (gd < 3) v -= (4 - gd) * 9;
    }
    if (v > bestVal) { bestVal = v; bestDir = d; }
  }
  return bestDir;
}

function updatePacman(dt) {
  const s = state.sim;
  const d = state.data;
  const lay = gridLayout(d.cols);
  const pacRate = 6.8 * state.speed;
  const gRate = (s.frightTimer > 0 ? 3.2 : 4.2) * state.speed;
  s.mouth += dt * 11 * state.speed;
  if (s.frightTimer > 0) s.frightTimer = Math.max(0, s.frightTimer - dt);

  s.progress += dt * pacRate;
  if (s.progress >= 1) {
    s.px = s.tx; s.py = s.ty; s.progress = 0;
    if (s.pellets[s.px] && s.pellets[s.px][s.py]) {
      s.pellets[s.px][s.py] = false;
      state.cleared++;
      const isPeak = (s.px === d.peak.w && s.py === d.peak.wd);
      const pts = isPeak ? 120 : d.level(d.grid[s.px][s.py]) * 10;
      state.score += pts;
      saveBest("pacman", state.score);
      const gx = lay.ox + (s.px + 0.5) * lay.step;
      const gy = lay.oy + (s.py + 0.5) * lay.step;
      spawnParticles(gx, gy, isPeak ? palette().green : palette().cyan, isPeak ? 14 : 4);
      if (isPeak) s.frightTimer = 7.0;
      if (state.cleared >= state.totalActive) {
        state.won = true; state.status = "CLEARED";
        showBanner("MAZE CLEARED", "Score " + state.score.toLocaleString("en-US") + " across " + state.totalActive + " active days");
        return;
      }
    }
    if (state.autoPilot) s.nextDir = choosePacAutoDir(s, d);
    const tryDirs = [s.nextDir, s.dir, [1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const nd of tryDirs) {
      const nx = s.px + nd[0], ny = s.py + nd[1];
      if (nx >= 0 && nx < d.cols && ny >= 0 && ny < ROWS) {
        s.dir = nd; s.tx = nx; s.ty = ny; break;
      }
    }
  }

  const curPx = s.px + (s.tx - s.px) * s.progress;
  const curPy = s.py + (s.ty - s.py) * s.progress;

  for (const g of s.ghosts) {
    g.p += dt * gRate;
    if (g.p >= 1) {
      g.x = g.tx; g.y = g.ty; g.p = 0;
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter((dr) => {
        const nx = g.x + dr[0], ny = g.y + dr[1];
        return nx >= 0 && nx < d.cols && ny >= 0 && ny < ROWS;
      });
      dirs.sort((a, b) => {
        const da = Math.abs((g.x + a[0]) - curPx) + Math.abs((g.y + a[1]) - curPy);
        const db = Math.abs((g.x + b[0]) - curPx) + Math.abs((g.y + b[1]) - curPy);
        return s.frightTimer > 0 ? db - da : da - db;
      });
      const pick = (Math.random() < 0.72) ? dirs[0] : dirs[Math.floor(Math.random() * dirs.length)];
      g.dir = pick; g.tx = g.x + pick[0]; g.ty = g.y + pick[1];
    }
    const gx = g.x + (g.tx - g.x) * g.p;
    const gy = g.y + (g.ty - g.y) * g.p;
    if (Math.hypot(gx - curPx, gy - curPy) < 0.6) {
      if (s.frightTimer > 0) {
        state.score += 150;
        saveBest("pacman", state.score);
        g.x = g.tx = g.homeX; g.y = g.ty = g.homeY; g.p = 1;
        spawnParticles(lay.ox + (curPx + 0.5) * lay.step, lay.oy + (curPy + 0.5) * lay.step, palette().green, 12);
      } else {
        s.lives--;
        if (s.lives <= 0) {
          state.gameOver = true; state.status = "GAME OVER";
          showBanner("CAUGHT BY GHOST", "Final score " + state.score.toLocaleString("en-US") + " · Cleared " + state.cleared + "/" + state.totalActive);
          return;
        }
        s.px = s.tx = 2; s.py = s.ty = 3; s.progress = 1;
        g.x = g.tx = g.homeX; g.y = g.ty = g.homeY; g.p = 1;
      }
    }
  }
  state.status = s.frightTimer > 0 ? ("POWER " + s.frightTimer.toFixed(1) + "s") : ("LIVES " + s.lives);
}

function drawPacman() {
  const p = palette();
  const s = state.sim;
  const d = state.data;
  const lay = gridLayout(d.cols);

  // Arena frame
  ctx.fillStyle = p.panel;
  ctx.strokeStyle = p.borderHi;
  ctx.lineWidth = 1.4;
  roundRect(22, 34, W - 44, H - 68, 10, true, true);

  for (let w = 0; w < d.cols; w++) {
    for (let r = 0; r < ROWS; r++) {
      const cx = lay.ox + (w + 0.5) * lay.step;
      const cy = lay.oy + (r + 0.5) * lay.step;
      if (d.grid[w][r] <= 0) {
        ctx.fillStyle = p.card;
        roundRect(cx - lay.step * 0.28, cy - lay.step * 0.28, lay.step * 0.56, lay.step * 0.56, 2, true, false);
      } else if (s.pellets[w][r]) {
        const isPeak = (w === d.peak.w && r === d.peak.wd);
        const lv = d.level(d.grid[w][r]);
        const col = levelColor(p, lv);
        const rad = isPeak ? lay.step * 0.34 : lay.step * (0.13 + lv * 0.035);
        if (isPeak) {
          ctx.strokeStyle = p.green;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, rad + 2.5 + Math.sin(s.mouth) * 1.4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = p.green;
        } else {
          ctx.globalAlpha = col.a;
          ctx.fillStyle = col.f;
        }
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  // Ghosts
  for (const g of s.ghosts) {
    const gx = lay.ox + (g.x + (g.tx - g.x) * g.p + 0.5) * lay.step;
    const gy = lay.oy + (g.y + (g.ty - g.y) * g.p + 0.5) * lay.step;
    const rad = Math.max(6.5, lay.step * 0.44);
    ctx.fillStyle = s.frightTimer > 0 ? p.borderHi : (g.kind === "indigo" ? p.indigo : p.cyan);
    ctx.beginPath();
    ctx.arc(gx, gy - rad * 0.1, rad, Math.PI, 0, false);
    ctx.lineTo(gx + rad, gy + rad * 0.85);
    ctx.lineTo(gx + rad * 0.35, gy + rad * 0.5);
    ctx.lineTo(gx, gy + rad * 0.85);
    ctx.lineTo(gx - rad * 0.35, gy + rad * 0.5);
    ctx.lineTo(gx - rad, gy + rad * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.ink;
    ctx.beginPath(); ctx.arc(gx - rad * 0.32, gy - rad * 0.15, rad * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + rad * 0.32, gy - rad * 0.15, rad * 0.24, 0, Math.PI * 2); ctx.fill();
  }

  // Pac-Man
  const curPx = lay.ox + (s.px + (s.tx - s.px) * s.progress + 0.5) * lay.step;
  const curPy = lay.oy + (s.py + (s.ty - s.py) * s.progress + 0.5) * lay.step;
  const ang = Math.atan2(s.dir[1], s.dir[0]);
  const open = 0.08 + Math.abs(Math.sin(s.mouth)) * 0.55;
  ctx.fillStyle = p.green;
  ctx.beginPath();
  ctx.moveTo(curPx, curPy);
  ctx.arc(curPx, curPy, Math.max(7.2, lay.step * 0.48), ang + open, ang + Math.PI * 2 - open);
  ctx.closePath();
  ctx.fill();

  drawMetaStrip(p, "PAC-MAN  ·  POWER PELLET ON PEAK (" + d.peak.c + " ON " + (d.peak.date || "PEAK") + ")");
}

// --- SNAKE ---
function initSnake(data) {
  const food = [];
  for (let w = 0; w < data.cols; w++) {
    const col = [];
    for (let r = 0; r < ROWS; r++) col.push(data.grid[w][r] > 0);
    food.push(col);
  }
  const midX = Math.floor(data.cols / 2);
  const body = [];
  for (let i = 0; i < 5; i++) body.push({ x: midX - i, y: 3 });
  return { body, dir: [1, 0], nextDir: [1, 0], acc: 0, food, grow: 0 };
}

function chooseSnakeAutoDir(s, d) {
  const head = s.body[0];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter((dr) => !(dr[0] === -s.dir[0] && dr[1] === -s.dir[1]));
  let target = null, bestT = 1e9;
  for (let w = 0; w < d.cols; w++) {
    for (let r = 0; r < ROWS; r++) {
      if (!s.food[w][r]) continue;
      const dx = Math.min(Math.abs(w - head.x), d.cols - Math.abs(w - head.x));
      const dy = Math.min(Math.abs(r - head.y), ROWS - Math.abs(r - head.y));
      const dist = dx + dy;
      if (dist < bestT) { bestT = dist; target = { w, r }; }
    }
  }
  const occ = new Set(s.body.slice(0, -1).map((b) => b.x + ":" + b.y));
  let pick = dirs[0], best = -1e9;
  for (const dr of dirs) {
    const nx = (head.x + dr[0] + d.cols) % d.cols;
    const ny = (head.y + dr[1] + ROWS) % ROWS;
    if (occ.has(nx + ":" + ny)) continue;
    let score = s.food[nx][ny] ? 10 : 0;
    if (target) {
      const dx = Math.min(Math.abs(target.w - nx), d.cols - Math.abs(target.w - nx));
      const dy = Math.min(Math.abs(target.r - ny), ROWS - Math.abs(target.r - ny));
      score -= (dx + dy);
    }
    if (score > best) { best = score; pick = dr; }
  }
  return pick;
}

function updateSnake(dt) {
  const s = state.sim;
  const d = state.data;
  const lay = gridLayout(d.cols);
  const stepDur = 1 / (9.2 * state.speed);
  s.acc += dt;
  if (s.acc < stepDur) return;
  s.acc -= stepDur;

  if (state.autoPilot) s.nextDir = chooseSnakeAutoDir(s, d);
  if (!(s.nextDir[0] === -s.dir[0] && s.nextDir[1] === -s.dir[1])) s.dir = s.nextDir;

  const head = s.body[0];
  const nx = (head.x + s.dir[0] + d.cols) % d.cols;
  const ny = (head.y + s.dir[1] + ROWS) % ROWS;
  const hitSelf = s.body.slice(0, -1).some((b) => b.x === nx && b.y === ny);
  if (hitSelf) {
    state.gameOver = true; state.status = "CRASHED";
    showBanner("TAIL COLLISION", "Score " + state.score.toLocaleString("en-US") + " · Length " + s.body.length);
    return;
  }

  s.body.unshift({ x: nx, y: ny });
  if (s.food[nx] && s.food[nx][ny]) {
    s.food[nx][ny] = false;
    state.cleared++;
    const isPeak = (nx === d.peak.w && ny === d.peak.wd);
    state.score += isPeak ? 100 : d.level(d.grid[nx][ny]) * 10;
    saveBest("snake", state.score);
    spawnParticles(lay.ox + (nx + 0.5) * lay.step, lay.oy + (ny + 0.5) * lay.step, isPeak ? palette().green : palette().cyan, isPeak ? 12 : 4);
    if (s.body.length < 38) s.grow += 1;
    if (state.cleared >= state.totalActive) {
      state.won = true; state.status = "CLEARED";
      showBanner("CALENDAR CONSUMED", "Score " + state.score.toLocaleString("en-US") + " · Length " + s.body.length);
      return;
    }
  }
  if (s.grow > 0) s.grow--;
  else s.body.pop();
  state.status = "LEN " + s.body.length;
}

function drawSnake() {
  const p = palette();
  const s = state.sim;
  const d = state.data;
  const lay = gridLayout(d.cols);

  ctx.fillStyle = p.panel;
  ctx.strokeStyle = p.borderHi;
  ctx.lineWidth = 1.4;
  roundRect(22, 34, W - 44, H - 68, 10, true, true);

  for (let w = 0; w < d.cols; w++) {
    for (let r = 0; r < ROWS; r++) {
      const x = lay.ox + w * lay.step + 2;
      const y = lay.oy + r * lay.step + 2;
      const sz = lay.step - 4;
      if (s.food[w][r]) {
        const isPeak = (w === d.peak.w && r === d.peak.wd);
        const col = levelColor(p, d.level(d.grid[w][r]));
        ctx.globalAlpha = isPeak ? 1 : col.a;
        ctx.fillStyle = isPeak ? p.green : col.f;
        roundRect(x, y, sz, sz, 3, true, false);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = p.card;
        roundRect(x, y, sz, sz, 2.5, true, false);
      }
    }
  }

  for (let i = s.body.length - 1; i >= 0; i--) {
    const seg = s.body[i];
    const x = lay.ox + seg.x * lay.step + 1;
    const y = lay.oy + seg.y * lay.step + 1;
    const sz = lay.step - 2;
    ctx.fillStyle = i === 0 ? p.green : (i % 2 === 0 ? p.cyan : p.indigo);
    roundRect(x, y, sz, sz, 4, true, false);
  }
  drawMetaStrip(p, "SNAKE  ·  TOROIDAL WRAP  ·  EAT EVERY ACTIVE CELL");
}

// --- BREAKOUT ---
function initBreakout(data) {
  const lay = gridLayout(data.cols, 46, 128);
  const bw = Math.max(8, lay.step - 3);
  const bh = Math.max(10, lay.step - 4);
  const bricks = [];
  for (let w = 0; w < data.cols; w++) {
    for (let r = 0; r < ROWS; r++) {
      if (data.grid[w][r] > 0) {
        bricks.push({
          w, r,
          x: lay.ox + w * lay.step + 1.5,
          y: lay.oy + r * lay.step + 2,
          bw, bh,
          lv: data.level(data.grid[w][r]),
          isPeak: (w === data.peak.w && r === data.peak.wd),
          alive: true
        });
      }
    }
  }
  return {
    bricks,
    padW: 102, padH: 10, padX: (W - 102) / 2, padY: H - 52,
    bx: W / 2, by: H - 64, br: 5.5,
    vx: 195, vy: -245, lives: 3
  };
}

function updateBreakout(dt) {
  const s = state.sim;
  const spd = 310 * state.speed;
  const curMag = Math.hypot(s.vx, s.vy) || 1;
  s.vx = (s.vx / curMag) * spd;
  s.vy = (s.vy / curMag) * spd;

  const padSpeed = 520 * state.speed;
  if (state.autoPilot) {
    const target = s.vy > 0 ? s.bx - s.padW / 2 : (W - s.padW) / 2 + (s.bx - W / 2) * 0.35;
    const diff = target - s.padX;
    s.padX += Math.sign(diff) * Math.min(Math.abs(diff), padSpeed * dt);
  } else {
    if (state.keys.has("ArrowLeft") || state.keys.has("a") || state.keys.has("A")) s.padX -= padSpeed * dt;
    if (state.keys.has("ArrowRight") || state.keys.has("d") || state.keys.has("D")) s.padX += padSpeed * dt;
  }
  s.padX = Math.max(26, Math.min(W - 26 - s.padW, s.padX));

  s.bx += s.vx * dt;
  s.by += s.vy * dt;

  if (s.bx - s.br < 26) { s.bx = 26 + s.br; s.vx = Math.abs(s.vx); }
  if (s.bx + s.br > W - 26) { s.bx = W - 26 - s.br; s.vx = -Math.abs(s.vx); }
  if (s.by - s.br < 38) { s.by = 38 + s.br; s.vy = Math.abs(s.vy); }

  if (s.vy > 0 && s.by + s.br >= s.padY && s.by - s.br <= s.padY + s.padH && s.bx >= s.padX - s.br && s.bx <= s.padX + s.padW + s.br) {
    s.by = s.padY - s.br;
    const rel = Math.max(-0.92, Math.min(0.92, (s.bx - (s.padX + s.padW / 2)) / (s.padW / 2)));
    const ang = rel * (Math.PI * 0.36);
    s.vx = Math.sin(ang) * spd;
    s.vy = -Math.max(spd * 0.42, Math.cos(ang) * spd);
  }

  for (const br of s.bricks) {
    if (!br.alive) continue;
    if (s.bx + s.br >= br.x && s.bx - s.br <= br.x + br.bw && s.by + s.br >= br.y && s.by - s.br <= br.y + br.bh) {
      br.alive = false;
      state.cleared++;
      state.score += br.isPeak ? 120 : br.lv * 10;
      saveBest("breakout", state.score);
      const oL = (s.bx + s.br) - br.x;
      const oR = (br.x + br.bw) - (s.bx - s.br);
      const oT = (s.by + s.br) - br.y;
      const oB = (br.y + br.bh) - (s.by - s.br);
      const m = Math.min(oL, oR, oT, oB);
      if (m === oL || m === oR) s.vx = -s.vx;
      else s.vy = -s.vy;
      spawnParticles(br.x + br.bw / 2, br.y + br.bh / 2, br.isPeak ? palette().green : palette().cyan, br.isPeak ? 14 : 6);
      if (state.cleared >= state.totalActive) {
        state.won = true; state.status = "CLEARED";
        showBanner("ALL BRICKS CLEARED", "Final score " + state.score.toLocaleString("en-US") + " across " + state.totalActive + " bricks");
        return;
      }
      break;
    }
  }

  if (s.by > H - 24) {
    s.lives--;
    if (s.lives <= 0) {
      state.gameOver = true; state.status = "OUT OF BALLS";
      showBanner("GAME OVER", "Score " + state.score.toLocaleString("en-US") + " · Cleared " + state.cleared + "/" + state.totalActive);
      return;
    }
    s.bx = s.padX + s.padW / 2; s.by = s.padY - 14;
    s.vx = 180; s.vy = -245;
  }
  state.status = "LIVES " + s.lives;
}

function drawBreakout() {
  const p = palette();
  const s = state.sim;
  ctx.fillStyle = p.panel;
  ctx.strokeStyle = p.borderHi;
  ctx.lineWidth = 1.4;
  roundRect(22, 34, W - 44, H - 56, 10, true, true);

  for (const br of s.bricks) {
    if (!br.alive) continue;
    const col = levelColor(p, br.lv);
    ctx.globalAlpha = br.isPeak ? 1 : col.a;
    ctx.fillStyle = br.isPeak ? p.green : col.f;
    roundRect(br.x, br.y, br.bw, br.bh, 2, true, false);
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = p.green;
  roundRect(s.padX, s.padY, s.padW, s.padH, 5, true, false);
  ctx.fillStyle = p.ink;
  ctx.globalAlpha = 0.65;
  roundRect(s.padX + 14, s.padY + 2.5, s.padW - 28, 2.2, 1.5, true, false);
  ctx.globalAlpha = 1;

  ctx.fillStyle = p.cyan;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(s.bx, s.by, s.br, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawMetaStrip(p, "BREAKOUT  ·  DRAG OR LEFT/RIGHT TO CONTROL PADDLE");
}

function drawMetaStrip(p, label) {
  ctx.fillStyle = p.mute;
  ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  ctx.textAlign = "left";
  ctx.fillText(label, 28, 22);
  ctx.textAlign = "right";
  ctx.fillStyle = p.ink2;
  ctx.fillText((state.data ? state.data.total.toLocaleString("en-US") : "0") + " CONTRIBUTIONS · PEAK " + (state.data ? state.data.peak.c : 0), W - 28, 22);
}

function roundRect(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

function applyDir(dirName) {
  const map = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const vec = map[dirName];
  if (!vec || !state.sim) return;
  if (state.autoPilot) state.autoPilot = false;
  if (state.mode === "pacman" || state.mode === "snake") state.sim.nextDir = vec;
  if (state.mode === "breakout" && (dirName === "left" || dirName === "right")) {
    state.sim.padX = Math.max(26, Math.min(W - 26 - state.sim.padW, state.sim.padX + vec[0] * 38));
  }
  syncHud();
}

// Event listeners
els.tabs.forEach((tab) => tab.addEventListener("click", () => setMode(tab.dataset.mode)));
els.autoBtn.addEventListener("click", () => { state.autoPilot = !state.autoPilot; syncHud(); });
els.pauseBtn.addEventListener("click", () => {
  state.paused = !state.paused;
  els.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
  syncHud();
});
els.restartBtn.addEventListener("click", resetGame);
els.bannerBtn.addEventListener("click", resetGame);
els.speedSel.addEventListener("change", () => { state.speed = Number(els.speedSel.value) || 1; });
const STORAGE_THEME_KEY = "contrib-artifacts-studio-theme";

function applyArcadeTheme(mode, persist = true) {
  state.theme = mode === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", state.theme);
  els.themeBtn.textContent = state.theme === "dark" ? "Light Mode" : "Dark Mode";
  if (persist) {
    try { localStorage.setItem(STORAGE_THEME_KEY, state.theme); } catch {}
  }
}

function initArcadeTheme() {
  let initial = "dark";
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === "light" || saved === "dark") initial = saved;
  } catch {}
  applyArcadeTheme(initial, false);
}

els.themeBtn.addEventListener("click", () => {
  applyArcadeTheme(state.theme === "dark" ? "light" : "dark", true);
});
initArcadeTheme();
els.dpadBtns.forEach((btn) => btn.addEventListener("click", () => applyDir(btn.dataset.dir)));

els.jsonInput.addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    state.data = normalizeInput(parsed);
    resetGame();
  } catch (err) {
    showBanner("INVALID JSON", err.message || "Could not parse uploaded file.");
  } finally {
    els.jsonInput.value = "";
  }
});

window.addEventListener("keydown", (e) => {
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
  const dirKey = {
    ArrowUp: "up", w: "up", W: "up",
    ArrowDown: "down", s: "down", S: "down",
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right"
  }[e.key];
  state.keys.add(e.key);
  if (dirKey) {
    e.preventDefault();
    applyDir(dirKey);
  } else if (e.key === " " && (state.gameOver || state.won)) {
    e.preventDefault();
    resetGame();
  }
});

window.addEventListener("keyup", (e) => state.keys.delete(e.key));

canvas.addEventListener("pointermove", (e) => {
  if (state.mode !== "breakout" || !state.sim || state.paused || state.gameOver) return;
  if (e.buttons === 1 || e.pointerType === "mouse") {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    if (e.buttons === 1 && state.autoPilot) state.autoPilot = false;
    if (!state.autoPilot) {
      state.sim.padX = Math.max(26, Math.min(W - 26 - state.sim.padW, x - state.sim.padW / 2));
    }
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && !state.paused) {
    state.paused = true;
    els.pauseBtn.textContent = "Resume";
    syncHud();
  }
});

let lastTs = 0;
function loop(ts) {
  const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
  lastTs = ts;

  ctx.fillStyle = palette().bg;
  ctx.fillRect(0, 0, W, H);

  if (state.sim) {
    if (!state.paused && !state.gameOver && !state.won) {
      if (state.mode === "pacman") updatePacman(dt);
      else if (state.mode === "snake") updateSnake(dt);
      else updateBreakout(dt);
      updateParticles(dt);
      syncHud();
    }
    if (state.mode === "pacman") drawPacman();
    else if (state.mode === "snake") drawSnake();
    else drawBreakout();
    drawParticles();
  }

  requestAnimationFrame(loop);
}

async function boot() {
  try {
    const res = await fetch("./demo-contributions.json");
    if (!res.ok) throw new Error("HTTP " + res.status);
    state.data = normalizeInput(await res.json());
  } catch {
    state.data = makeFallbackData();
  }
  resetGame();
  requestAnimationFrame(loop);
}

boot();
