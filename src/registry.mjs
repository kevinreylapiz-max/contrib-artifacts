import fs from "node:fs";
import path from "node:path";
import { THEMES, THEME_NAMES } from "./themes.mjs";

export const CORE_MAINTAINER = "kevinreylapiz-max";

export const FEATURED_SLUGS = new Set([
  "22-live-engineering-dashboard",
  "16-hybrid-telemetry-pulse",
  "23-contribution-snake",
  "13-isometric-skyline",
  "14-pcb-circuit-trace"
]);

export const COLLECTIONS = [
  {
    id: "dashboards",
    order: 1,
    label: "Dashboards",
    color: "#F59E0B",
    desc: "Unified multi-panel live engineering dashboards"
  },
  {
    id: "signal",
    order: 2,
    label: "3D & Signal",
    color: "#38BDF8",
    desc: "Isometric skylines, PCB traces, neural DAGs & telemetry pulses"
  },
  {
    id: "arcade",
    order: 3,
    label: "Arcade & Creative",
    color: "#A78BFA",
    desc: "Arcade solvers, snake, breakout, and RPG character sheets"
  },
  {
    id: "analytics",
    order: 4,
    label: "Analytics",
    color: "#34D399",
    desc: "Cadence, velocity, streaks, waveforms, terminal & editorial"
  },
  {
    id: "minimal",
    order: 5,
    label: "Minimal",
    color: "#94A3B8",
    desc: "Clean, timeless contribution calendars and quiet baselines"
  }
];

const COLLECTION_BY_ID = new Map(COLLECTIONS.map((c) => [c.id, c]));

export function resolveCollection(meta) {
  if (meta && typeof meta.collection === "string") {
    const direct = COLLECTION_BY_ID.get(meta.collection.toLowerCase());
    if (direct) return direct;
  }
  const slug = String((meta && meta.slug) || "").toLowerCase();
  const origin = String((meta && meta.origin) || "").toLowerCase();
  const tier = String((meta && meta.tier) || "").toLowerCase();
  const tags = Array.isArray(meta && meta.tags) ? meta.tags.map((t) => String(t).toLowerCase()) : [];

  if (tags.includes("dashboard") || tier === "masterpiece" || tier === "dashboards") {
    return COLLECTION_BY_ID.get("dashboards");
  }
  if (
    origin.includes("arcade") ||
    tags.includes("arcade") ||
    tags.includes("snake") ||
    tags.includes("rpg") ||
    slug.includes("pacman") ||
    slug.includes("breakout") ||
    slug.includes("snake") ||
    slug.includes("rpg")
  ) {
    return COLLECTION_BY_ID.get("arcade");
  }
  if (tier === "flagships") {
    return COLLECTION_BY_ID.get("signal");
  }
  if (tier === "foundations") {
    return COLLECTION_BY_ID.get("minimal");
  }
  return COLLECTION_BY_ID.get("analytics");
}

export function isFeaturedPlugin(meta) {
  if (meta && typeof meta.featured === "boolean") return meta.featured;
  return FEATURED_SLUGS.has(String((meta && meta.slug) || ""));
}

export function normalizeAuthor(author, coreHandle = CORE_MAINTAINER) {
  const coreLower = String(coreHandle || CORE_MAINTAINER).toLowerCase();
  if (author && typeof author === "object") {
    const handle = String(author.github || author.handle || author.name || coreHandle).replace(/^@/, "").trim();
    const isCore = handle.toLowerCase() === coreLower;
    return {
      handle,
      name: String(author.name || handle).trim(),
      github: handle,
      url: String(author.url || ("https://github.com/" + handle)),
      avatar: "https://github.com/" + encodeURIComponent(handle) + ".png?size=96",
      isCore,
      role: String(author.role || (isCore ? "Core Maintainer" : "Community Creator"))
    };
  }
  const handle = String(author || coreHandle).replace(/^@/, "").trim();
  const isCore = handle.toLowerCase() === coreLower;
  return {
    handle,
    name: handle,
    github: handle,
    url: "https://github.com/" + handle,
    avatar: "https://github.com/" + encodeURIComponent(handle) + ".png?size=96",
    isCore,
    role: isCore ? "Core Maintainer" : "Community Creator"
  };
}

export function buildRegistry({ rootDir, previewsRelDir = "previews" }) {
  const pluginsDir = path.join(rootDir, "plugins");
  const pkgPath = path.join(rootDir, "package.json");
  const pkg = fs.existsSync(pkgPath) ? JSON.parse(fs.readFileSync(pkgPath, "utf8")) : { version: "1.0.0" };

  const entries = fs.existsSync(pluginsDir)
    ? fs.readdirSync(pluginsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
    : [];

  const plugins = [];
  const colCounts = Object.fromEntries(COLLECTIONS.map((c) => [c.id, 0]));
  const themeCounts = Object.fromEntries(THEME_NAMES.map((k) => [k, 0]));
  const creatorMap = new Map();
  let featuredCount = 0;

  for (const slug of entries) {
    const dir = path.join(pluginsDir, slug);
    const metaPath = path.join(dir, "meta.json");
    const renderPath = path.join(dir, "render.mjs");
    if (!fs.existsSync(metaPath) || !fs.existsSync(renderPath)) continue;

    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    const col = resolveCollection(meta);
    const featured = isFeaturedPlugin(meta);
    const author = normalizeAuthor(meta.author);
    const palette = (meta.palette && THEMES[meta.palette]) ? meta.palette : "ai-systems-lab";

    colCounts[col.id] = (colCounts[col.id] || 0) + 1;
    themeCounts[palette] = (themeCounts[palette] || 0) + 1;
    if (featured) featuredCount++;

    if (!creatorMap.has(author.handle.toLowerCase())) {
      creatorMap.set(author.handle.toLowerCase(), { ...author, plugins: [] });
    }
    creatorMap.get(author.handle.toLowerCase()).plugins.push(meta.slug || slug);

    plugins.push({
      id: String(meta.id || ""),
      slug: String(meta.slug || slug),
      title: String(meta.title || slug),
      desc: String(meta.desc || ""),
      tier: String(meta.tier || "Foundations"),
      collection: col.id,
      collectionOrder: col.order,
      collectionLabel: col.label,
      collectionColor: col.color,
      featured,
      motion: Boolean(meta.motion),
      origin: String(meta.origin || "Custom"),
      height: Number(meta.height || 260),
      palette,
      tags: Array.isArray(meta.tags) ? meta.tags.map(String) : [],
      author,
      preview: {
        dark: previewsRelDir + "/" + (meta.slug || slug) + "-dark.svg",
        light: previewsRelDir + "/" + (meta.slug || slug) + "-light.svg"
      }
    });
  }

  const creators = Array.from(creatorMap.values())
    .map((c) => ({ ...c, count: c.plugins.length }))
    .sort((a, b) => Number(b.isCore) - Number(a.isCore) || b.count - a.count || a.handle.localeCompare(b.handle));

  const themes = THEME_NAMES.map((id) => ({
    id,
    label: THEMES[id].label,
    count: themeCounts[id] || 0,
    dark: {
      bg: THEMES[id].dark.bg,
      cyan: THEMES[id].dark.cyan,
      indigo: THEMES[id].dark.indigo,
      green: THEMES[id].dark.green,
      levels: THEMES[id].dark.levels
    },
    light: {
      bg: THEMES[id].light.bg,
      cyan: THEMES[id].light.cyan,
      indigo: THEMES[id].light.indigo,
      green: THEMES[id].light.green,
      levels: THEMES[id].light.levels
    }
  }));

  const collections = COLLECTIONS.map((c) => ({ ...c, count: colCounts[c.id] || 0 }));

  return {
    version: pkg.version || "1.0.0",
    totalPlugins: plugins.length,
    totalThemes: themes.length,
    totalCreators: creators.length,
    featuredCount,
    collections,
    themes,
    creators,
    plugins
  };
}
