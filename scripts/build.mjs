import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { derive, fetchLiveData, svgWrap } from "../src/core.mjs";
import { resolvePluginTheme, THEME_NAMES } from "../src/themes.mjs";
import { DEFAULT_CONFIG, selectTheme } from "./rotate.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PLUGINS_DIR = path.join(ROOT, "plugins");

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

async function loadPlugins() {
  const entries = fs.readdirSync(PLUGINS_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  const list = [];
  for (const slug of entries) {
    const dir = path.join(PLUGINS_DIR, slug);
    const metaPath = path.join(dir, "meta.json");
    const renderPath = path.join(dir, "render.mjs");
    if (!fs.existsSync(metaPath) || !fs.existsSync(renderPath)) continue;
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    const mod = await import(pathToFileURL(renderPath).href);
    if (typeof mod.default !== "function") throw new Error("Plugin missing default export render(p, d): " + slug);
    list.push({ meta, render: mod.default });
  }
  return list;
}

function writeOutput(name, val) {
  const ghOut = process.env.GITHUB_OUTPUT;
  if (ghOut) fs.appendFileSync(ghOut, name + "=" + String(val).replace(/[\r\n]/g, " ") + "\n", "utf8");
}

function pickPaletteName(meta, override, cfg) {
  if (override && override !== "auto") {
    if (!THEME_NAMES.includes(override)) throw new Error("Unknown palette preset '" + override + "'. Available: " + THEME_NAMES.join(", "));
    return override;
  }
  if (cfg && cfg.palette && cfg.palette !== "auto" && THEME_NAMES.includes(cfg.palette)) {
    return cfg.palette;
  }
  return (meta.palette && THEME_NAMES.includes(meta.palette)) ? meta.palette : "ai-systems-lab";
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const outDir = path.resolve(String(args.out || "assets/preview"));
  const dataPath = args.data ? path.resolve(String(args.data)) : "";
  const cfgPath = args.config ? path.resolve(String(args.config)) : path.join(ROOT, "profile-artifacts.config.json");
  const cleanMode = Boolean(args.clean);
  const activeOnly = Boolean(args["active-only"]);
  const paletteOverride = args.palette ? String(args.palette) : "";

  let data;
  if (args["fetch-env"]) {
    const owner = String(args.owner || process.env.GH_OWNER || process.env.GITHUB_REPOSITORY_OWNER || "");
    if (!owner) throw new Error("Missing --owner or GH_OWNER for --fetch-env.");
    data = await fetchLiveData({ owner, mode: "env", dataPath });
  } else if (args["fetch-gh"]) {
    const owner = String(args.owner || process.env.GH_OWNER || "");
    if (!owner) throw new Error("Missing --owner for --fetch-gh.");
    data = await fetchLiveData({ owner, mode: "gh", dataPath });
  } else {
    const srcJson = args.fixture ? path.resolve(String(args.fixture)) : (dataPath || path.join(ROOT, "fixtures", "demo-contributions.json"));
    data = JSON.parse(fs.readFileSync(srcJson, "utf8"));
  }

  const plugins = await loadPlugins();
  if (!plugins.length) throw new Error("No plugins found in " + PLUGINS_DIR);
  const d = derive(data);
  fs.mkdirSync(outDir, { recursive: true });

  if (args.rotate || args.plugin) {
    const cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, "utf8")) : DEFAULT_CONFIG;
    const available = plugins.map((pl) => pl.meta.slug);
    const chosen = args.plugin
      ? { slug: String(args.plugin), strategy: "pinned", reason: "cli-plugin" }
      : selectTheme(cfg, d, { strategy: args.strategy ? String(args.strategy) : undefined, theme: args.theme ? String(args.theme) : undefined, available });
    const target = plugins.find((pl) => pl.meta.slug === chosen.slug);
    if (!target) throw new Error("Unknown plugin slug: " + chosen.slug);

    const palName = pickPaletteName(target.meta, paletteOverride, cfg);
    const useClean = cleanMode || Boolean(cfg && cfg.cleanChrome && !args["no-clean"]);
    const writeActive = Boolean(args.rotate || activeOnly);
    const writeNamed = !activeOnly;

    const written = [];
    for (const mode of ["dark", "light"]) {
      const p = resolvePluginTheme(target.meta, mode, paletteOverride || (cfg && cfg.palette) || "");
      const res = target.render(p, d);
      const footL = res.footL || (d.login + " · " + d.span);
      const footR = res.footR || (fmt(d.totals.total) + " total · peak " + d.peak.count);
      const svg = svgWrap(target.meta, p, d, res.b, res.css || "", target.meta.height || 260, footL, footR, { clean: useClean, headerExtra: res.headerExtra || "" });
      if (writeNamed) {
        const fname = target.meta.slug + "-" + mode + ".svg";
        fs.writeFileSync(path.join(outDir, fname), svg, "utf8");
        written.push(fname);
      }
      if (writeActive) {
        const af = "active-" + mode + ".svg";
        fs.writeFileSync(path.join(outDir, af), svg, "utf8");
        if (!writeNamed) written.push(af);
      }
    }

    const darkOut = path.join(outDir, writeActive ? "active-dark.svg" : written[0]);
    const lightOut = path.join(outDir, writeActive ? "active-light.svg" : written[1]);
    writeOutput("active-theme", target.meta.slug);
    writeOutput("active-palette", palName);
    writeOutput("reason", chosen.reason);
    writeOutput("svg-dark", darkOut);
    writeOutput("svg-light", lightOut);
    writeOutput("total", d.totals.total);
    console.log("BUILD: OK | mode=" + (args.rotate ? "rotate" : "single") + " | theme=" + target.meta.slug + " | palette=" + palName + " | clean=" + useClean + " | reason=" + chosen.reason + " | total=" + d.totals.total);
    return;
  }

  let count = 0;
  for (const pl of plugins) {
    for (const mode of ["dark", "light"]) {
      const p = resolvePluginTheme(pl.meta, mode, paletteOverride);
      const res = pl.render(p, d);
      const svg = svgWrap(pl.meta, p, d, res.b, res.css || "", pl.meta.height || 260, res.footL || "", res.footR || "", { clean: cleanMode, headerExtra: res.headerExtra || "" });
      fs.writeFileSync(path.join(outDir, pl.meta.slug + "-" + mode + ".svg"), svg, "utf8");
      count++;
    }
  }
  writeOutput("active-theme", "all");
  writeOutput("active-palette", paletteOverride || "auto");
  writeOutput("reason", "all-plugins");
  writeOutput("total", d.totals.total);
  console.log("BUILD: OK | plugins=" + plugins.length + " | svgs=" + count + " | total=" + d.totals.total + " | streak=" + d.curStreak + "d | peak=" + d.peak.count + " (" + d.peak.date + ")");
}

function fmt(n) { return Number(n || 0).toLocaleString("en-US"); }

main().catch((err) => { console.error("BUILD ERROR:", err.message || err); process.exit(1); });
