import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const ALLOWED_DARK = new Set([
  "#080B12","#0E1420","#141C2B","#1B2436","#222E44","#334566",
  "#F0F6FC","#C6D3E3","#8A9BB5","#38BDF8","#0C2438","#818CF8","#34D399"
]);
const ALLOWED_LIGHT = new Set([
  "#F7F9FC","#FFFFFF","#EEF2F8","#E2E8F0","#CBD5E1","#94A3B8",
  "#0F172A","#334155","#475569","#0284C7","#E0F2FE","#4F46E5","#059669"
]);

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const k = argv[i].slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) out[k] = true;
      else { out[k] = next; i++; }
    }
  }
  return out;
}

function countInstalledPlugins(rootDir) {
  const pluginsDir = path.join(rootDir, "plugins");
  if (!fs.existsSync(pluginsDir)) return 0;
  return fs.readdirSync(pluginsDir, { withFileTypes: true }).filter((e) => {
    if (!e.isDirectory()) return false;
    const d = path.join(pluginsDir, e.name);
    return fs.existsSync(path.join(d, "meta.json")) && fs.existsSync(path.join(d, "render.mjs"));
  }).length;
}

function getAttr(attrStr, name) {
  const rx = new RegExp("\\b" + name + '="([^"]*)"');
  const m = attrStr.match(rx);
  return m ? m[1] : null;
}

function checkBalancedXml(raw) {
  const cleaned = raw
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "<style></style>");
  const stack = [];
  const tagRx = /<\/?([A-Za-z_][\w:.-]*)([^>]*)>/g;
  let m;
  while ((m = tagRx.exec(cleaned)) !== null) {
    const full = m[0];
    const tag = m[1];
    if (full.startsWith("</")) {
      const top = stack.pop();
      if (top !== tag) return "Mismatched closing tag </" + tag + "> (expected </" + (top || "EOF") + ">)";
    } else if (!full.endsWith("/>")) {
      stack.push(tag);
    }
  }
  if (stack.length) return "Unclosed tag(s): " + stack.join(", ");
  return null;
}

const args = parseArgs(process.argv.slice(2));
const dir = path.resolve(String(args.dir || "assets/preview"));
const partial = Boolean(args.partial);
const fixturePath = path.resolve(String(args.fixture || "fixtures/demo-contributions.json"));
const pluginCount = countInstalledPlugins(ROOT);
const expectedSvgs = args.expected ? Number(args.expected) : (pluginCount * 2);

const errors = [];
let minFont = 999;
let motionGuards = 0;
let clipCount = 0;

if (!fs.existsSync(dir)) {
  console.error("VERIFY: FAIL (missing dir " + dir + ")");
  process.exit(1);
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith(".svg")).sort();
if (!partial && files.length !== expectedSvgs) {
  errors.push("Expected " + expectedSvgs + " SVGs (" + pluginCount + " plugins x 2) in " + dir + ", found " + files.length);
} else if (partial && files.length < 2) {
  errors.push("Expected at least 2 SVGs in " + dir + ", found " + files.length);
}

for (const fname of files) {
  const raw = fs.readFileSync(path.join(dir, fname), "utf8");
  const xmlErr = checkBalancedXml(raw);
  if (xmlErr) { errors.push(fname + ": " + xmlErr); continue; }

  const pal = fname.endsWith("-dark.svg") ? ALLOWED_DARK : (fname.endsWith("-light.svg") ? ALLOWED_LIGHT : null);
  if (!pal) {
    errors.push(fname + ": expected -dark.svg or -light.svg suffix");
  } else {
    const hexes = raw.match(/#[0-9A-Fa-f]{6}/g) || [];
    for (const h of hexes) {
      const up = h.toUpperCase();
      if (!pal.has(up)) errors.push(fname + ": stray hex " + up);
    }
  }

  if (/\brgb\s*\(|\brgba\s*\(|\bhsl\s*\(|\bhsla\s*\(/.test(raw)) errors.push(fname + ": disallowed rgb()/hsl()");
  if (/<animate\b/.test(raw)) errors.push(fname + ": disallowed SMIL <animate>");
  if (/filter\s*:\s*brightness/.test(raw)) errors.push(fname + ": disallowed CSS brightness filter");
  if (/@keyframes/.test(raw)) {
    if (!/prefers-reduced-motion:\s*reduce/.test(raw)) errors.push(fname + ": missing prefers-reduced-motion guard");
    else motionGuards++;
  }
  if (/(scaleY|scale\(|rotate\()/.test(raw) && !/transform-box/.test(raw)) {
    errors.push(fname + ": missing transform-box on CSS transform");
  }
  if (!/<clipPath\b/.test(raw)) errors.push(fname + ": missing <clipPath>");
  else clipCount++;

  for (const fm of raw.matchAll(/font-size="([0-9.]+)"/g)) {
    const sz = Number(fm[1]);
    if (sz < minFont) minFont = sz;
    if (sz < 11.5) errors.push(fname + ": font-size " + sz + " below 11.5px");
  }

  for (const tm of raw.matchAll(/<(path|line)\b([^>]*)>/g)) {
    const at = tm[2];
    const cls = getAttr(at, "class") || "";
    if (cls.split(/\s+/).includes("ms") && getAttr(at, "stroke-dasharray") !== null && getAttr(at, "pathLength") === null) {
      errors.push(fname + ": animated stroke-dasharray missing pathLength");
    }
  }

  const vbMatch = raw.match(/viewBox="([^"]+)"/);
  let vbW = 920, vbH = 260;
  if (vbMatch) {
    const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4) { vbW = parts[2]; vbH = parts[3]; }
  }
  const footerY = vbH - 36;
  for (const rm of raw.matchAll(/<rect\b([^>]*)>/g)) {
    const at = rm[1];
    const x = Number(getAttr(at, "x") || 0);
    const y = Number(getAttr(at, "y") || 0);
    const w = Number(getAttr(at, "width") || 0);
    const h = Number(getAttr(at, "height") || 0);
    if (w >= vbW - 80 && h >= vbH - 80) continue;
    if (x < -0.5 || y < -0.5 || x + w > vbW + 0.5 || y + h > vbH + 0.5) {
      errors.push(fname + ": rect outside viewBox (" + x + "," + y + "," + w + "," + h + ")");
    }
    if (y > 48 && y < 63 && y + h > 65) errors.push(fname + ": rect crosses header divider");
    if (y < footerY && y + h > footerY + 1 && h < 150) errors.push(fname + ": rect crosses footer divider");
    if (x > 880 && x + w > 892.5 && y > 64 && y < footerY && w < 100) errors.push(fname + ": rect past x=892 lane");
  }

  if (fname.startsWith("04-monthly-pill-ribbon-")) {
    const labels = [];
    for (const txm of raw.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)) {
      const gy = Number(getAttr(txm[1], "y") || 0);
      if (Math.abs(gy - 206) < 2) labels.push(txm[2].trim());
    }
    if (new Set(labels).size !== labels.length) errors.push(fname + ": duplicate month labels");
  }

  if (fname.startsWith("11-kpi-telemetry-board-")) {
    const lines = Array.from(raw.matchAll(/<line\b([^>]*)>/g)).map((lm) => ({
      y1: Number(getAttr(lm[1], "y1") || 0),
      y2: Number(getAttr(lm[1], "y2") || 0)
    }));
    for (const txm of raw.matchAll(/<text\b([^>]*)>/g)) {
      const fsSz = Number(getAttr(txm[1], "font-size") || 12);
      const gy = Number(getAttr(txm[1], "y") || 0);
      if (fsSz >= 20) {
        for (const ln of lines) {
          if (Math.abs(ln.y1 - ln.y2) <= 1 && ln.y1 <= gy && ln.y1 >= gy - fsSz * 0.9) {
            errors.push(fname + ": horizontal line slices KPI text");
          }
        }
      }
    }
  }
}

if (fs.existsSync(fixturePath)) {
  const data = JSON.parse(fs.readFileSync(fixturePath, "utf8"));
  const daySum = (data.weeks || []).reduce((s, w) => s + w.days.reduce((a, d) => a + Number(d.count || 0), 0), 0);
  const totFmt = Number(data.totals.total).toLocaleString("en-US");
  const nnFile = files.find((f) => f === "15-neural-weight-network-dark.svg");
  if (nnFile) {
    const nnRaw = fs.readFileSync(path.join(dir, nnFile), "utf8");
    const qs = Array.from(nnRaw.matchAll(/>Q[1-4]:(\d+)</g)).map((m) => Number(m[1]));
    const qSum = qs.reduce((a, b) => a + b, 0);
    if (qs.length !== 4 || qSum !== daySum) errors.push(nnFile + ": Q1-Q4 sum mismatch (" + qSum + " != " + daySum + ")");
  }
  const flFile = files.find((f) => f === "16-hybrid-telemetry-pulse-dark.svg");
  if (flFile) {
    const flRaw = fs.readFileSync(path.join(dir, flFile), "utf8");
    if (!flRaw.includes(totFmt)) errors.push(flFile + ": missing live total " + totFmt);
  }
}

if (errors.length) {
  console.error("VERIFY: FAIL (" + errors.length + " issues)");
  for (const e of errors.slice(0, 30)) console.error("  - " + e);
  process.exit(1);
}
console.log("VERIFY: PASS | plugins=" + pluginCount + " | svgs=" + files.length + " | clip=" + clipCount + "/" + files.length + " | min_font=" + minFont + "px | motion_guards=" + motionGuards);
