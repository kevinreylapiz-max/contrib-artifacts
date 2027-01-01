import fs from "node:fs";
import path from "node:path";
import { THEMES, THEME_NAMES } from "./themes.mjs";

export const CORE_MAINTAINER = "kevinreylapiz-max";

export const TIERS = [
  {
    id: "common",
    level: 1,
    label: "Common",
    group: "Foundations",
    color: "#94A3B8",
    desc: "Clean, timeless static contribution baselines"
  },
  {
    id: "uncommon",
    level: 2,
    label: "Uncommon",
    group: "Telemetry",
    color: "#34D399",
    desc: "Statistical distributions, cadence, and log views"
  },
  {
    id: "rare",
    level: 3,
    label: "Rare",
    group: "Analytical",
    color: "#38BDF8",
    desc: "Multi-signal waveforms, terrain, and editorial layouts"
  },
  {
    id: "epic",
    level: 4,
    label: "Epic",
    group: "Flagships",
    color: "#A78BFA",
    desc: "Isometric 3D, PCB routing, neural DAGs, arcade & RPG"
  },
  {
    id: "mythic",
    level: 5,
    label: "Mythic",
    group: "Masterpiece",
    color: "#F59E0B",
    desc: "Unified multi-panel live engineering dashboards"
  }
];

const TIER_BY_ID = new Map(TIERS.map((t) => [t.id, t]));
const TIER_BY_GROUP = new Map(TIERS.map((t) => [t.group.toLowerCase(), t]));

export function resolveTier(meta) {
  if (meta && typeof meta.rank === "string") {
    const direct = TIER_BY_ID.get(meta.rank.toLowerCase());
    if (direct) return direct;
  }
  const tags = Array.isArray(meta && meta.tags) ? meta.tags.map((t) => String(t).toLowerCase()) : [];
  if (tags.includes("dashboard") || tags.includes("mythic") || tags.includes("masterpiece")) {
    return TIER_BY_ID.get("mythic");
  }
  const groupKey = String((meta && meta.tier) || "Foundations").toLowerCase();
  return TIER_BY_GROUP.get(groupKey) || TIER_BY_ID.get("common");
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
  const tierCounts = Object.fromEntries(TIERS.map((t) => [t.id, 0]));
  const themeCounts = Object.fromEntries(THEME_NAMES.map((k) => [k, 0]));
  const creatorMap = new Map();

  for (const slug of entries) {
    const dir = path.join(pluginsDir, slug);
    const metaPath = path.join(dir, "meta.json");
    const renderPath = path.join(dir, "render.mjs");
    if (!fs.existsSync(metaPath) || !fs.existsSync(renderPath)) continue;

    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    const tier = resolveTier(meta);
    const author = normalizeAuthor(meta.author);
    const palette = (meta.palette && THEMES[meta.palette]) ? meta.palette : "ai-systems-lab";

    tierCounts[tier.id] = (tierCounts[tier.id] || 0) + 1;
    themeCounts[palette] = (themeCounts[palette] || 0) + 1;

    if (!creatorMap.has(author.handle.toLowerCase())) {
      creatorMap.set(author.handle.toLowerCase(), { ...author, plugins: [] });
    }
    creatorMap.get(author.handle.toLowerCase()).plugins.push(meta.slug || slug);

    plugins.push({
      id: String(meta.id || ""),
      slug: String(meta.slug || slug),
      title: String(meta.title || slug),
      desc: String(meta.desc || ""),
      tier: tier.group,
      rank: tier.id,
      rankLevel: tier.level,
      rankLabel: tier.label,
      rankColor: tier.color,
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

  const tiers = TIERS.map((t) => ({ ...t, count: tierCounts[t.id] || 0 }));

  return {
    version: pkg.version || "1.0.0",
    totalPlugins: plugins.length,
    totalThemes: themes.length,
    totalCreators: creators.length,
    tiers,
    themes,
    creators,
    plugins
  };
}
