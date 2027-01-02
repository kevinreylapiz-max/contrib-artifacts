const STORAGE_THEME_KEY = "contrib-artifacts-studio-theme";

const SPOTLIGHT_SLUGS = [
  { slug: "22-live-engineering-dashboard", short: "Dashboard" },
  { slug: "16-hybrid-telemetry-pulse", short: "Telemetry" },
  { slug: "23-contribution-snake", short: "Snake" },
  { slug: "13-isometric-skyline", short: "Skyline" }
];

const state = {
  registry: null,
  mode: "dark",
  modalMode: "dark",
  modalPalette: null,
  modalTab: "yaml",
  spotlightSlug: SPOTLIGHT_SLUGS[0].slug,
  collection: "all",
  palette: "all",
  motion: "all",
  creator: "all",
  search: "",
  sort: "featured",
  activePlugin: null,
  lastFocused: null,
  pendingInspect: null
};

const svgTextCache = new Map();
let activeBlobUrl = null;

const els = {
  navVersion: document.getElementById("navVersion"),
  heroStats: document.getElementById("heroStats"),
  themeBtn: document.getElementById("themeBtn"),
  themeBtnLabel: document.getElementById("themeBtnLabel"),
  statPlugins: document.getElementById("statPlugins"),
  statThemes: document.getElementById("statThemes"),
  statCollections: document.getElementById("statCollections"),
  statCreators: document.getElementById("statCreators"),
  spotlightTabs: document.getElementById("spotlightTabs"),
  spotlightInspect: document.getElementById("spotlightInspect"),
  spotlightImg: document.getElementById("spotlightImg"),
  spotlightTitle: document.getElementById("spotlightTitle"),
  spotlightMeta: document.getElementById("spotlightMeta"),
  collectionTabs: document.getElementById("collectionTabs"),
  collectionActiveHint: document.getElementById("collectionActiveHint"),
  paletteStrip: document.getElementById("paletteStrip"),
  searchInput: document.getElementById("searchInput"),
  creatorSelect: document.getElementById("creatorSelect"),
  sortSelect: document.getElementById("sortSelect"),
  resetBtn: document.getElementById("resetBtn"),
  resultsCount: document.getElementById("resultsCount"),
  galleryGrid: document.getElementById("galleryGrid"),
  creatorsGrid: document.getElementById("creatorsGrid"),
  inspectModal: document.getElementById("inspectModal"),
  modalRank: document.getElementById("modalRank"),
  modalTitle: document.getElementById("modalTitle"),
  modalSlug: document.getElementById("modalSlug"),
  modalThemeToggle: document.getElementById("modalThemeToggle"),
  modalShareBtn: document.getElementById("modalShareBtn"),
  modalClose: document.getElementById("modalClose"),
  modalPreview: document.getElementById("modalPreview"),
  modalPaletteStrip: document.getElementById("modalPaletteStrip"),
  modalDesc: document.getElementById("modalDesc"),
  modalSpecs: document.getElementById("modalSpecs"),
  modalAuthor: document.getElementById("modalAuthor"),
  tabYaml: document.getElementById("tabYaml"),
  tabMd: document.getElementById("tabMd"),
  modalCode: document.getElementById("modalCode"),
  copyCodeBtn: document.getElementById("copyCodeBtn"),
  toast: document.getElementById("toast")
};

let toastTimer = null;

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

function resolveInitialMode() {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
    return "light";
  }
  return "dark";
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2000);
}

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderSwatches(levels) {
  return '<span class="swatches" aria-hidden="true">' +
    (levels || []).map((hex) => '<span class="swatch" style="background:' + esc(hex) + '"></span>').join("") +
    "</span>";
}

function previewSrc(plugin, mode) {
  return "./" + plugin.preview[mode === "light" ? "light" : "dark"];
}

function fallbackPreviewSrc(plugin, mode) {
  return "../assets/preview/" + plugin.slug + "-" + (mode === "light" ? "light" : "dark") + ".svg";
}

function buildYamlSnippet(plugin, paletteOverride) {
  const version = (state.registry && state.registry.version) || "1.4.0";
  const pal = paletteOverride || plugin.palette;
  return [
    "- uses: kevinreylapiz-max/contrib-artifacts@v" + version,
    "  with:",
    "    owner: ${{ github.repository_owner }}",
    "    mode: plugin",
    "    theme: " + plugin.slug,
    "    palette: " + pal,
    "    clean: \"true\"",
    "    active-only: \"true\"",
    "    output-dir: assets/contrib"
  ].join("\n");
}

function buildMdSnippet(plugin) {
  return [
    "<picture>",
    "  <source media=\"(prefers-color-scheme: dark)\" srcset=\"assets/contrib/active-dark.svg\" />",
    "  <source media=\"(prefers-color-scheme: light)\" srcset=\"assets/contrib/active-light.svg\" />",
    "  <img width=\"100%\" src=\"assets/contrib/active-dark.svg\" alt=\"" + plugin.title + "\" />",
    "</picture>"
  ].join("\n");
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    showToast("Copied " + label);
  } catch {
    showToast("Copy blocked by browser — select text manually");
  }
}

function getThemeById(id) {
  return state.registry.themes.find((t) => t.id === id) || state.registry.themes[0];
}

function renderSpotlight() {
  const reg = state.registry;
  if (!reg) return;
  const available = SPOTLIGHT_SLUGS
    .map((s) => ({ ...s, plugin: reg.plugins.find((p) => p.slug === s.slug) }))
    .filter((s) => s.plugin);
  const current = available.find((s) => s.slug === state.spotlightSlug) || available[0];
  if (!current) return;
  state.spotlightSlug = current.slug;

  els.spotlightTabs.innerHTML = available.map((s) => {
    const active = s.slug === current.slug;
    return '<button class="stage-tab' + (active ? " active" : "") + '" role="tab" aria-selected="' + active + '" data-spotlight="' + esc(s.slug) + '" type="button">' + esc(s.short) + "</button>";
  }).join("");

  const pl = current.plugin;
  const modeKey = state.mode === "light" ? "light" : "dark";
  els.spotlightImg.dataset.triedFallback = "";
  els.spotlightImg.width = 920;
  els.spotlightImg.height = pl.height;
  els.spotlightImg.src = previewSrc(pl, modeKey);
  els.spotlightImg.dataset.fallback = fallbackPreviewSrc(pl, modeKey);
  els.spotlightImg.alt = pl.title + " (" + modeKey + " preview)";
  els.spotlightTitle.textContent = pl.title;
  els.spotlightMeta.textContent = pl.collectionLabel + " · " + pl.palette;
}

function renderCollectionTabs() {
  const reg = state.registry;
  const allActive = state.collection === "all";
  const featActive = state.collection === "featured";

  const allBtn = [
    '<button class="tier-pill' + (allActive ? " active" : "") + '" role="tab" aria-selected="' + allActive + '" data-collection="all" type="button" style="--tier-color:var(--accent)">',
    '  <span class="tier-dot" aria-hidden="true"></span>',
    "  <span>All</span>",
    '  <span class="tier-count">' + reg.totalPlugins + "</span>",
    "</button>"
  ].join("");

  const featBtn = [
    '<button class="tier-pill' + (featActive ? " active" : "") + '" role="tab" aria-selected="' + featActive + '" data-collection="featured" type="button" style="--tier-color:var(--amber)">',
    '  <span class="tier-dot" aria-hidden="true"></span>',
    "  <span>Featured</span>",
    '  <span class="tier-count">' + reg.featuredCount + "</span>",
    "</button>"
  ].join("");

  const colBtns = reg.collections.map((c) => {
    const active = state.collection === c.id;
    return [
      '<button class="tier-pill' + (active ? " active" : "") + '" role="tab" aria-selected="' + active + '" data-collection="' + esc(c.id) + '" type="button" style="--tier-color:' + esc(c.color) + '" title="' + esc(c.desc) + '">',
      '  <span class="tier-dot" aria-hidden="true"></span>',
      "  <span>" + esc(c.label) + "</span>",
      '  <span class="tier-count">' + c.count + "</span>",
      "</button>"
    ].join("");
  }).join("");

  els.collectionTabs.innerHTML = allBtn + featBtn + colBtns;
  if (featActive) {
    els.collectionActiveHint.textContent = "Curated flagship designs ready for immediate GitHub profile embedding.";
  } else {
    const activeCol = reg.collections.find((c) => c.id === state.collection);
    els.collectionActiveHint.textContent = activeCol
      ? (activeCol.label + " — " + activeCol.desc)
      : "Browse equal-status collections from quiet minimal calendars to live engineering dashboards.";
  }
}

function renderPaletteStrip() {
  const reg = state.registry;
  const modeKey = state.mode === "light" ? "light" : "dark";
  const allActive = state.palette === "all";
  const allPill = '<button class="pal-pill' + (allActive ? " active" : "") + '" aria-pressed="' + allActive + '" data-palette="all" type="button">All Palettes</button>';
  const pills = reg.themes.map((t) => {
    const active = state.palette === t.id;
    return [
      '<button class="pal-pill' + (active ? " active" : "") + '" aria-pressed="' + active + '" data-palette="' + esc(t.id) + '" type="button">',
      "  " + renderSwatches(t[modeKey].levels),
      "  <span>" + esc(t.label) + "</span>",
      "</button>"
    ].join("");
  }).join("");
  els.paletteStrip.innerHTML = allPill + pills;
}

function renderCreatorOptions() {
  const reg = state.registry;
  const opts = [
    '<option value="all">All Creators (' + reg.totalCreators + ")</option>",
    '<option value="__core__">Core Maintainer</option>',
    '<option value="__community__">Community Creators</option>'
  ];
  for (const c of reg.creators) {
    opts.push('<option value="' + esc(c.handle) + '">@' + esc(c.handle) + " (" + c.count + ")</option>");
  }
  els.creatorSelect.innerHTML = opts.join("");
  els.creatorSelect.value = state.creator;
}

function hasActiveFilters() {
  return state.collection !== "all" || state.palette !== "all" || state.motion !== "all" || state.creator !== "all" || Boolean(state.search.trim());
}

function filteredPlugins() {
  const q = state.search.trim().toLowerCase();
  const list = state.registry.plugins.filter((pl) => {
    if (state.collection === "featured" && !pl.featured) return false;
    if (state.collection !== "all" && state.collection !== "featured" && pl.collection !== state.collection) return false;
    if (state.palette !== "all" && pl.palette !== state.palette) return false;
    if (state.motion === "motion" && !pl.motion) return false;
    if (state.motion === "static" && pl.motion) return false;
    if (state.creator === "__core__" && !pl.author.isCore) return false;
    if (state.creator === "__community__" && pl.author.isCore) return false;
    if (state.creator !== "all" && state.creator !== "__core__" && state.creator !== "__community__") {
      if (pl.author.handle.toLowerCase() !== state.creator.toLowerCase()) return false;
    }
    if (q) {
      const hay = [
        pl.id, pl.slug, pl.title, pl.desc, pl.collectionLabel, pl.tier,
        pl.origin, pl.palette, pl.author.handle, pl.author.name, ...(pl.tags || [])
      ].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...list];
  if (state.sort === "featured") {
    sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || a.collectionOrder - b.collectionOrder || b.slug.localeCompare(a.slug));
  } else if (state.sort === "collection") {
    sorted.sort((a, b) => a.collectionOrder - b.collectionOrder || a.slug.localeCompare(b.slug));
  } else if (state.sort === "motion-first") {
    sorted.sort((a, b) => Number(b.motion) - Number(a.motion) || Number(b.featured) - Number(a.featured) || a.slug.localeCompare(b.slug));
  } else if (state.sort === "title-asc") {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    sorted.sort((a, b) => a.slug.localeCompare(b.slug));
  }
  return sorted;
}

function renderGallery() {
  const items = filteredPlugins();
  const modeKey = state.mode === "light" ? "light" : "dark";
  els.resultsCount.textContent = items.length + " of " + state.registry.totalPlugins + " designs";
  els.resetBtn.classList.toggle("hidden", !hasActiveFilters());

  if (!items.length) {
    els.galleryGrid.innerHTML = [
      '<div class="empty-state">',
      "  <p>No designs match the current filters.</p>",
      '  <button class="btn btn-primary btn-sm" id="emptyResetBtn" type="button">Reset Filters</button>',
      "</div>"
    ].join("");
    const emptyReset = document.getElementById("emptyResetBtn");
    if (emptyReset) emptyReset.addEventListener("click", resetFilters);
    return;
  }

  els.galleryGrid.innerHTML = items.map((pl, idx) => {
    const theme = getThemeById(pl.palette);
    const src = previewSrc(pl, modeKey);
    const fb = fallbackPreviewSrc(pl, modeKey);
    const imgLoad = idx < 2
      ? 'loading="eager" fetchpriority="high"'
      : 'loading="lazy" decoding="async"';
    return [
      '<article class="card' + (pl.featured ? " is-featured" : "") + '" data-slug="' + esc(pl.slug) + '">',
      '  <button class="preview-stage" type="button" data-inspect="' + esc(pl.slug) + '" aria-label="Inspect ' + esc(pl.title) + ' and copy embed code">',
      '    <img src="' + esc(src) + '" data-fallback="' + esc(fb) + '" width="920" height="' + pl.height + '" alt="' + esc(pl.title) + ' (' + modeKey + ' preview)" ' + imgLoad + " />",
      '    <span class="stage-hover-pill" aria-hidden="true">Inspect &amp; Copy →</span>',
      "  </button>",
      '  <div class="card-footer">',
      '    <div class="card-row-1">',
      '      <div class="card-title-wrap">',
      '        <h3 class="card-title">' + esc(pl.title) + "</h3>",
      "      </div>",
      '      <div class="card-badges">',
      (pl.featured ? '<span class="featured-tag">★ Featured</span>' : ""),
      (pl.motion ? '<span class="motion-tag">● Motion</span>' : ""),
      '        <span class="rank-pill" style="--tier-color:' + esc(pl.collectionColor) + '"><span class="tier-dot" aria-hidden="true"></span>' + esc(pl.collectionLabel) + "</span>",
      "      </div>",
      "    </div>",
      '    <p class="card-desc">' + esc(pl.desc) + "</p>",
      '    <div class="card-row-2">',
      '      <div class="card-meta-left">',
      '        <span title="Native palette: ' + esc(pl.palette) + '">' + renderSwatches(theme[modeKey].levels) + "</span>",
      '        <button class="author-chip" data-filter-creator="' + esc(pl.author.handle) + '" type="button" aria-label="Filter designs by @' + esc(pl.author.handle) + '">',
      '          <img class="avatar" src="' + esc(pl.author.avatar) + '" width="20" height="20" alt="" loading="lazy" decoding="async" />',
      "          <span>@" + esc(pl.author.handle) + "</span>",
      "        </button>",
      "      </div>",
      '      <button class="btn btn-ghost btn-sm" data-copy-yaml="' + esc(pl.slug) + '" type="button">Copy YAML</button>',
      "    </div>",
      "  </div>",
      "</article>"
    ].join("");
  }).join("");

  els.galleryGrid.querySelectorAll("img[data-fallback]").forEach((img) => {
    img.addEventListener("error", () => {
      if (img.dataset.triedFallback) return;
      img.dataset.triedFallback = "1";
      img.src = img.dataset.fallback;
    });
  });
  if (!els.inspectModal.open) syncUrlState();
}

function renderCreators() {
  const reg = state.registry;
  const cards = reg.creators.map((c) => [
    '<div class="creator-card">',
    '  <div class="creator-head">',
    '    <img class="creator-avatar" src="' + esc(c.avatar) + '" width="48" height="48" alt="" loading="lazy" decoding="async" />',
    "    <div>",
    '      <div class="creator-name">' + esc(c.name) + "</div>",
    '      <div class="creator-role">' + esc(c.role) + " · @" + esc(c.handle) + "</div>",
    "    </div>",
    "  </div>",
    '  <div class="creator-foot">',
    "    <span>" + c.count + " verified " + (c.count === 1 ? "design" : "designs") + "</span>",
    '    <div class="card-badges">',
    '      <button class="btn btn-secondary btn-sm" data-filter-creator="' + esc(c.handle) + '" type="button">View Designs</button>',
    '      <a class="btn btn-ghost btn-sm" href="' + esc(c.url) + '" target="_blank" rel="noopener">GitHub ↗</a>',
    "    </div>",
    "  </div>",
    "</div>"
  ].join("")).join("");

  const inviteCard = [
    '<div class="creator-card">',
    "  <div>",
    '    <div class="creator-name">Publish Your Own Plugin</div>',
    '    <p class="section-sub">Add a 2-file folder under <code>plugins/&lt;slug&gt;/</code> with your GitHub handle. Once merged, your identity and designs appear here automatically.</p>',
    '    <pre class="code-mini"><code>plugins/24-your-design/\n  meta.json   # title, collection, palette, author\n  render.mjs  # export default (p, d) =&gt; ({ b, css })</code></pre>',
    "  </div>",
    '  <div class="creator-foot">',
    "    <span>Zero-dependency ESM · Auto-verified in CI</span>",
    '    <a class="btn btn-primary btn-sm" href="https://github.com/kevinreylapiz-max/contrib-artifacts/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">Open Guide →</a>',
    "  </div>",
    "</div>"
  ].join("");

  els.creatorsGrid.innerHTML = cards + inviteCard;
}

function readUrlState() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("collection")) state.collection = params.get("collection");
  if (params.get("palette")) state.palette = params.get("palette");
  if (params.get("motion")) state.motion = params.get("motion");
  if (params.get("creator")) state.creator = params.get("creator");
  if (params.get("q")) {
    state.search = params.get("q");
    els.searchInput.value = state.search;
  }
  if (params.get("sort")) {
    state.sort = params.get("sort");
    els.sortSelect.value = state.sort;
  }
  if (params.get("inspect")) state.pendingInspect = params.get("inspect");
}

function syncUrlState() {
  if (!window.history || !window.history.replaceState) return;
  const params = new URLSearchParams();
  if (state.collection !== "all") params.set("collection", state.collection);
  if (state.palette !== "all") params.set("palette", state.palette);
  if (state.motion !== "all") params.set("motion", state.motion);
  if (state.creator !== "all") params.set("creator", state.creator);
  if (state.search.trim()) params.set("q", state.search.trim());
  if (state.sort !== "featured") params.set("sort", state.sort);
  if (state.activePlugin && els.inspectModal.open) {
    params.set("inspect", state.activePlugin.slug);
    if (state.modalPalette && state.modalPalette !== state.activePlugin.palette) {
      params.set("try", state.modalPalette);
    }
  }
  const qs = params.toString();
  const next = window.location.pathname + (qs ? "?" + qs : "") + window.location.hash;
  window.history.replaceState(null, "", next);
}

function blendHex(fgHex, bgHex, alpha) {
  const parse = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const [fr, fg, fb] = parse(fgHex);
  const [br, bg, bb] = parse(bgHex);
  const mix = (a, b) => Math.round(a * alpha + b * (1 - alpha)).toString(16).padStart(2, "0");
  return "#" + mix(fr, br) + mix(fg, bg) + mix(fb, bb);
}

function remapSvgPalette(svgText, fromPal, toPal) {
  const keys = ["bg", "panel", "card", "grid", "border", "borderHi", "ink", "ink2", "mute", "cyan", "cyanBg", "indigo", "green"];
  const map = new Map();
  for (const k of keys) {
    if (fromPal[k] && toPal[k]) map.set(String(fromPal[k]).toUpperCase(), String(toPal[k]));
  }
  if (Array.isArray(fromPal.levels) && Array.isArray(toPal.levels)) {
    const hasOpacityRamp = Array.isArray(toPal.lvOpacity) && toPal.lvOpacity.length >= 5;
    for (let i = 0; i < Math.min(fromPal.levels.length, toPal.levels.length); i++) {
      const f = String(fromPal.levels[i]).toUpperCase();
      if (!map.has(f)) {
        const targetHex = (hasOpacityRamp && i > 0 && toPal.grid)
          ? blendHex(String(toPal.levels[i]), String(toPal.grid), Number(toPal.lvOpacity[i]) || 1)
          : String(toPal.levels[i]);
        map.set(f, targetHex);
      }
    }
  }
  return svgText.replace(/#[0-9A-Fa-f]{6}/g, (hex) => map.get(hex.toUpperCase()) || hex);
}

async function fetchSvgSource(plugin, modeKey) {
  const key = plugin.slug + ":" + modeKey;
  if (svgTextCache.has(key)) return svgTextCache.get(key);
  for (const url of [previewSrc(plugin, modeKey), fallbackPreviewSrc(plugin, modeKey)]) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const text = await res.text();
        if (text.includes("<svg")) {
          svgTextCache.set(key, text);
          return text;
        }
      }
    } catch {}
  }
  return null;
}

function renderModalPaletteStrip() {
  const reg = state.registry;
  const modeKey = state.modalMode === "light" ? "light" : "dark";
  const chosen = state.modalPalette || (state.activePlugin && state.activePlugin.palette);
  els.modalPaletteStrip.innerHTML = reg.themes.map((t) => {
    const active = t.id === chosen;
    const isNative = state.activePlugin && t.id === state.activePlugin.palette;
    return [
      '<button class="pal-pill' + (active ? " active" : "") + '" aria-pressed="' + active + '" data-modal-palette="' + esc(t.id) + '" type="button">',
      "  " + renderSwatches(t[modeKey].levels),
      "  <span>" + esc(t.label) + (isNative ? " (native)" : "") + "</span>",
      "</button>"
    ].join("");
  }).join("");
}

function updateModalCode() {
  const pl = state.activePlugin;
  if (!pl) return;
  const isYaml = state.modalTab === "yaml";
  els.tabYaml.classList.toggle("active", isYaml);
  els.tabYaml.setAttribute("aria-selected", String(isYaml));
  els.tabMd.classList.toggle("active", !isYaml);
  els.tabMd.setAttribute("aria-selected", String(!isYaml));
  els.modalCode.textContent = isYaml ? buildYamlSnippet(pl, state.modalPalette || pl.palette) : buildMdSnippet(pl);
}

function updateModalSpecs() {
  const pl = state.activePlugin;
  if (!pl) return;
  const palId = state.modalPalette || pl.palette;
  const theme = getThemeById(palId);
  const modeKey = state.modalMode === "light" ? "light" : "dark";
  els.modalSpecs.innerHTML = [
    '<span class="spec-chip">' + (pl.motion ? "Animated CSS" : "Static SVG") + "</span>",
    '<span class="spec-chip">920 × ' + pl.height + "px</span>",
    '<span class="spec-chip">' + esc(pl.origin) + "</span>",
    '<span class="spec-chip">' + renderSwatches(theme[modeKey].levels) + " " + esc(palId) + "</span>"
  ].join("");
}

async function updateModalPreview() {
  const pl = state.activePlugin;
  if (!pl) return;
  const modeKey = state.modalMode === "light" ? "light" : "dark";
  const targetPalId = state.modalPalette || pl.palette;
  els.modalPreview.width = 920;
  els.modalPreview.height = pl.height;
  els.modalPreview.alt = pl.title + " (" + modeKey + " · " + targetPalId + " preview)";
  els.modalThemeToggle.textContent = modeKey === "dark" ? "Light Preview" : "Dark Preview";
  renderModalPaletteStrip();
  updateModalSpecs();
  updateModalCode();
  syncUrlState();

  if (targetPalId === pl.palette) {
    if (activeBlobUrl) { URL.revokeObjectURL(activeBlobUrl); activeBlobUrl = null; }
    els.modalPreview.dataset.triedFallback = "";
    els.modalPreview.src = previewSrc(pl, modeKey);
    els.modalPreview.dataset.fallback = fallbackPreviewSrc(pl, modeKey);
    return;
  }

  const raw = await fetchSvgSource(pl, modeKey);
  if (!raw || state.activePlugin !== pl) return;
  const fromTheme = getThemeById(pl.palette)[modeKey];
  const toTheme = getThemeById(targetPalId)[modeKey];
  const remapped = remapSvgPalette(raw, fromTheme, toTheme);
  if (activeBlobUrl) URL.revokeObjectURL(activeBlobUrl);
  activeBlobUrl = URL.createObjectURL(new Blob([remapped], { type: "image/svg+xml" }));
  els.modalPreview.src = activeBlobUrl;
}

function openInspector(slug, tryPalette) {
  const pl = state.registry.plugins.find((item) => item.slug === slug);
  if (!pl) return;
  state.lastFocused = document.activeElement;
  state.activePlugin = pl;
  state.modalMode = state.mode;
  state.modalPalette = (tryPalette && state.registry.themes.some((t) => t.id === tryPalette)) ? tryPalette : pl.palette;
  state.modalTab = "yaml";

  els.modalRank.style.setProperty("--tier-color", pl.collectionColor);
  els.modalRank.innerHTML = '<span class="tier-dot" aria-hidden="true"></span>' + esc(pl.collectionLabel);
  els.modalTitle.textContent = pl.title;
  els.modalSlug.textContent = pl.slug;
  els.modalDesc.textContent = pl.desc;

  els.modalAuthor.innerHTML = [
    '<img class="creator-avatar" src="' + esc(pl.author.avatar) + '" width="40" height="40" alt="" />',
    "<div>",
    '  <div class="creator-name">' + esc(pl.author.name) + "</div>",
    '  <a class="creator-role" href="' + esc(pl.author.url) + '" target="_blank" rel="noopener">@' + esc(pl.author.handle) + " ↗</a>",
    "</div>"
  ].join("");

  els.inspectModal.showModal();
  updateModalPreview();
  els.modalClose.focus();
}

function resetFilters() {
  state.collection = "all";
  state.palette = "all";
  state.motion = "all";
  state.creator = "all";
  state.search = "";
  state.sort = "featured";
  els.searchInput.value = "";
  els.creatorSelect.value = "all";
  els.sortSelect.value = "featured";
  document.querySelectorAll(".seg[data-motion]").forEach((b) => {
    const isAll = b.dataset.motion === "all";
    b.classList.toggle("active", isAll);
    b.setAttribute("aria-pressed", String(isAll));
  });
  renderAll();
}

function applyThemeMode(mode, persist = true) {
  state.mode = mode === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", state.mode);
  els.themeBtnLabel.textContent = state.mode === "dark" ? "Light" : "Dark";
  els.themeBtn.setAttribute("aria-pressed", String(state.mode === "light"));
  if (persist) {
    try { localStorage.setItem(STORAGE_THEME_KEY, state.mode); } catch {}
  }
  if (state.registry) {
    renderSpotlight();
    renderPaletteStrip();
    renderGallery();
  }
}

function renderAll() {
  renderCollectionTabs();
  renderPaletteStrip();
  renderGallery();
  syncUrlState();
}

function bindEvents() {
  els.themeBtn.addEventListener("click", () => {
    applyThemeMode(state.mode === "dark" ? "light" : "dark", true);
  });

  els.spotlightTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-spotlight]");
    if (!btn) return;
    state.spotlightSlug = btn.dataset.spotlight;
    renderSpotlight();
  });

  els.spotlightInspect.addEventListener("click", () => {
    if (state.spotlightSlug) openInspector(state.spotlightSlug);
  });

  els.spotlightImg.addEventListener("error", () => {
    if (els.spotlightImg.dataset.triedFallback) return;
    els.spotlightImg.dataset.triedFallback = "1";
    els.spotlightImg.src = els.spotlightImg.dataset.fallback;
  });

  els.collectionTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-collection]");
    if (!btn) return;
    state.collection = btn.dataset.collection;
    renderAll();
  });

  els.paletteStrip.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-palette]");
    if (!btn) return;
    state.palette = btn.dataset.palette;
    renderAll();
  });

  document.querySelectorAll(".seg[data-motion]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.motion = btn.dataset.motion;
      document.querySelectorAll(".seg[data-motion]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderGallery();
    });
  });

  els.searchInput.addEventListener("input", () => {
    state.search = els.searchInput.value;
    renderGallery();
  });

  els.creatorSelect.addEventListener("change", () => {
    state.creator = els.creatorSelect.value;
    renderGallery();
  });

  els.sortSelect.addEventListener("change", () => {
    state.sort = els.sortSelect.value;
    renderGallery();
  });

  els.resetBtn.addEventListener("click", resetFilters);

  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT" && !els.inspectModal.open) {
        e.preventDefault();
        els.searchInput.focus();
      }
    }
  });

  document.addEventListener("click", (e) => {
    const creatorBtn = e.target.closest("[data-filter-creator]");
    if (creatorBtn) {
      state.creator = creatorBtn.dataset.filterCreator;
      els.creatorSelect.value = state.creator;
      renderGallery();
      els.galleryGrid.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start"
      });
      return;
    }
    const inspectBtn = e.target.closest("[data-inspect]");
    if (inspectBtn) {
      openInspector(inspectBtn.dataset.inspect);
      return;
    }
    const copyBtn = e.target.closest("[data-copy-yaml]");
    if (copyBtn) {
      const pl = state.registry.plugins.find((item) => item.slug === copyBtn.dataset.copyYaml);
      if (pl) copyText(buildYamlSnippet(pl), "YAML for " + pl.title);
    }
  });

  els.modalPreview.addEventListener("error", () => {
    if (els.modalPreview.dataset.triedFallback) return;
    els.modalPreview.dataset.triedFallback = "1";
    els.modalPreview.src = els.modalPreview.dataset.fallback;
  });

  els.modalThemeToggle.addEventListener("click", () => {
    state.modalMode = state.modalMode === "dark" ? "light" : "dark";
    updateModalPreview();
  });

  els.modalPaletteStrip.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-modal-palette]");
    if (!btn) return;
    state.modalPalette = btn.dataset.modalPalette;
    updateModalPreview();
  });

  els.modalShareBtn.addEventListener("click", () => {
    syncUrlState();
    copyText(window.location.href, "shareable link");
  });

  els.tabYaml.addEventListener("click", () => {
    state.modalTab = "yaml";
    updateModalCode();
  });

  els.tabMd.addEventListener("click", () => {
    state.modalTab = "md";
    updateModalCode();
  });

  els.copyCodeBtn.addEventListener("click", () => {
    if (!state.activePlugin) return;
    copyText(els.modalCode.textContent, state.modalTab === "yaml" ? "GitHub Actions YAML" : "README HTML snippet");
  });

  els.modalClose.addEventListener("click", () => els.inspectModal.close());
  els.inspectModal.addEventListener("click", (e) => {
    if (e.target === els.inspectModal) els.inspectModal.close();
  });
  els.inspectModal.addEventListener("close", () => {
    if (activeBlobUrl) { URL.revokeObjectURL(activeBlobUrl); activeBlobUrl = null; }
    state.activePlugin = null;
    state.modalPalette = null;
    syncUrlState();
    if (state.lastFocused && typeof state.lastFocused.focus === "function") {
      state.lastFocused.focus();
    }
    state.lastFocused = null;
  });
}

async function loadRegistry() {
  try {
    const res = await fetch("./registry.json", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    state.registry = await res.json();
    els.navVersion.textContent = "v" + state.registry.version;
    els.heroStats.textContent = state.registry.totalPlugins + " verified designs · " + state.registry.totalThemes + " dual-mode palettes · zero SMIL";
    els.statPlugins.textContent = String(state.registry.totalPlugins);
    els.statThemes.textContent = String(state.registry.totalThemes);
    els.statCollections.textContent = String(state.registry.collections.length);
    els.statCreators.textContent = String(state.registry.totalCreators);
    renderSpotlight();
    renderCreatorOptions();
    renderCreators();
    document.querySelectorAll(".seg[data-motion]").forEach((b) => {
      const active = b.dataset.motion === state.motion;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    renderAll();
    if (state.pendingInspect) {
      const params = new URLSearchParams(window.location.search);
      openInspector(state.pendingInspect, params.get("try"));
      state.pendingInspect = null;
    }
  } catch (err) {
    els.resultsCount.textContent = "Could not load catalog";
    els.galleryGrid.innerHTML = [
      '<div class="empty-state">',
      "  <p>Failed to load <code>registry.json</code> (" + esc(err.message) + "). Run <code>npm run gallery</code> locally or retry.</p>",
      '  <button class="btn btn-primary btn-sm" id="retryLoadBtn" type="button">Retry</button>',
      "</div>"
    ].join("");
    const retryBtn = document.getElementById("retryLoadBtn");
    if (retryBtn) retryBtn.addEventListener("click", loadRegistry);
  }
}

function init() {
  readUrlState();
  applyThemeMode(resolveInitialMode(), false);
  bindEvents();
  loadRegistry();
}

init();
