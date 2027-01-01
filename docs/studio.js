const STORAGE_THEME_KEY = "contrib-artifacts-studio-theme";

const state = {
  registry: null,
  mode: "dark",
  modalMode: "dark",
  rank: "all",
  palette: "all",
  motion: "all",
  creator: "all",
  search: "",
  sort: "id-asc",
  activePlugin: null,
  lastFocused: null
};

const els = {
  themeBtn: document.getElementById("themeBtn"),
  statPlugins: document.getElementById("statPlugins"),
  statThemes: document.getElementById("statThemes"),
  statTiers: document.getElementById("statTiers"),
  statCreators: document.getElementById("statCreators"),
  statMode: document.getElementById("statMode"),
  tierLadder: document.getElementById("tierLadder"),
  tierActiveHint: document.getElementById("tierActiveHint"),
  paletteStrip: document.getElementById("paletteStrip"),
  searchInput: document.getElementById("searchInput"),
  creatorSelect: document.getElementById("creatorSelect"),
  sortSelect: document.getElementById("sortSelect"),
  resetBtn: document.getElementById("resetBtn"),
  resultsCount: document.getElementById("resultsCount"),
  activeFilters: document.getElementById("activeFilters"),
  galleryGrid: document.getElementById("galleryGrid"),
  creatorsGrid: document.getElementById("creatorsGrid"),
  inspectModal: document.getElementById("inspectModal"),
  modalRank: document.getElementById("modalRank"),
  modalTitle: document.getElementById("modalTitle"),
  modalSlug: document.getElementById("modalSlug"),
  modalThemeToggle: document.getElementById("modalThemeToggle"),
  modalClose: document.getElementById("modalClose"),
  modalPreview: document.getElementById("modalPreview"),
  modalDesc: document.getElementById("modalDesc"),
  modalSpecs: document.getElementById("modalSpecs"),
  modalAuthor: document.getElementById("modalAuthor"),
  modalYaml: document.getElementById("modalYaml"),
  modalMd: document.getElementById("modalMd"),
  copyYamlBtn: document.getElementById("copyYamlBtn"),
  copyMdBtn: document.getElementById("copyMdBtn"),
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

function renderPips(level, color) {
  let html = '<span class="pips" aria-label="Tier level ' + level + ' of 5">';
  for (let i = 1; i <= 5; i++) {
    html += '<span class="pip' + (i <= level ? " on" : "") + '" style="--tier-color:' + color + '" aria-hidden="true"></span>';
  }
  html += "</span>";
  return html;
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

function buildYamlSnippet(plugin) {
  const version = (state.registry && state.registry.version) || "1.4.0";
  return [
    "- uses: kevinreylapiz-max/contrib-artifacts@v" + version,
    "  with:",
    "    owner: ${{ github.repository_owner }}",
    "    mode: plugin",
    "    theme: " + plugin.slug,
    "    palette: " + plugin.palette,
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

function renderTierLadder() {
  const reg = state.registry;
  const allActive = state.rank === "all";
  const allBtn = [
    '<button class="tier-btn' + (allActive ? " active" : "") + '" role="tab" aria-selected="' + allActive + '" data-rank="all" type="button" style="--tier-color:var(--cyan)">',
    '  <div class="tier-top"><span class="tier-name">All Tiers</span><span class="tier-count">' + reg.totalPlugins + "</span></div>",
    '  <div class="tier-group">Full Catalog</div>',
    '  <div class="pips" aria-hidden="true">' + '<span class="pip on"></span>'.repeat(5) + "</div>",
    "</button>"
  ].join("");

  const tierBtns = reg.tiers.map((t) => {
    const active = state.rank === t.id;
    return [
      '<button class="tier-btn' + (active ? " active" : "") + '" role="tab" aria-selected="' + active + '" data-rank="' + esc(t.id) + '" type="button" style="--tier-color:' + esc(t.color) + '" title="' + esc(t.desc) + '">',
      '  <div class="tier-top"><span class="tier-name">' + esc(t.label) + '</span><span class="tier-count">' + t.count + "</span></div>",
      '  <div class="tier-group">' + esc(t.group) + "</div>",
      "  " + renderPips(t.level, t.color),
      "</button>"
    ].join("");
  }).join("");

  els.tierLadder.innerHTML = allBtn + tierBtns;
  const activeTier = reg.tiers.find((t) => t.id === state.rank);
  els.tierActiveHint.textContent = activeTier
    ? ("Tier " + activeTier.level + " · " + activeTier.label + " — " + activeTier.desc)
    : "Showing all 5 progression tiers";
}

function renderPaletteStrip() {
  const reg = state.registry;
  const modeKey = state.mode === "light" ? "light" : "dark";
  const allActive = state.palette === "all";
  const allPill = '<button class="pal-pill' + (allActive ? " active" : "") + '" aria-pressed="' + allActive + '" data-palette="all" type="button">All Palettes (' + reg.totalThemes + ")</button>";
  const pills = reg.themes.map((t) => {
    const active = state.palette === t.id;
    return [
      '<button class="pal-pill' + (active ? " active" : "") + '" aria-pressed="' + active + '" data-palette="' + esc(t.id) + '" type="button">',
      "  " + renderSwatches(t[modeKey].levels),
      "  <span>" + esc(t.label) + "</span>",
      '  <span class="mono-hint">(' + t.count + ")</span>",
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

function filteredPlugins() {
  const q = state.search.trim().toLowerCase();
  const list = state.registry.plugins.filter((pl) => {
    if (state.rank !== "all" && pl.rank !== state.rank) return false;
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
        pl.id, pl.slug, pl.title, pl.desc, pl.tier, pl.rankLabel,
        pl.origin, pl.palette, pl.author.handle, pl.author.name, ...(pl.tags || [])
      ].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...list];
  if (state.sort === "rank-desc") {
    sorted.sort((a, b) => b.rankLevel - a.rankLevel || a.slug.localeCompare(b.slug));
  } else if (state.sort === "rank-asc") {
    sorted.sort((a, b) => a.rankLevel - b.rankLevel || a.slug.localeCompare(b.slug));
  } else if (state.sort === "motion-first") {
    sorted.sort((a, b) => Number(b.motion) - Number(a.motion) || b.rankLevel - a.rankLevel || a.slug.localeCompare(b.slug));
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
  els.resultsCount.textContent = "Showing " + items.length + " of " + state.registry.totalPlugins + " designs";

  const activeTags = [];
  if (state.rank !== "all") activeTags.push("tier:" + state.rank);
  if (state.palette !== "all") activeTags.push("palette:" + state.palette);
  if (state.motion !== "all") activeTags.push("type:" + state.motion);
  if (state.creator !== "all") activeTags.push("creator:" + state.creator);
  if (state.search.trim()) activeTags.push('search:"' + state.search.trim() + '"');
  els.activeFilters.textContent = activeTags.length ? ("Active: " + activeTags.join(" · ")) : "";

  if (!items.length) {
    els.galleryGrid.innerHTML = [
      '<div class="empty-state">',
      "  <p>No designs match the current filters.</p>",
      '  <button class="btn btn-accent" id="emptyResetBtn" type="button">Reset Filters</button>',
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
      '<article class="card" data-slug="' + esc(pl.slug) + '">',
      '  <div class="card-top">',
      '    <span class="rank-pill" style="--tier-color:' + esc(pl.rankColor) + '">' + esc(pl.rankLabel.toUpperCase()) + " " + renderPips(pl.rankLevel, pl.rankColor) + "</span>",
      '    <div class="card-badges">',
      '      <span class="tag-pill' + (pl.motion ? " motion" : "") + '">' + (pl.motion ? "MOTION" : "STATIC") + "</span>",
      '      <span class="tag-pill">#' + esc(pl.id) + "</span>",
      "    </div>",
      "  </div>",
      '  <button class="preview-stage" type="button" data-inspect="' + esc(pl.slug) + '" aria-label="Inspect ' + esc(pl.title) + ' and copy embed code">',
      '    <img src="' + esc(src) + '" data-fallback="' + esc(fb) + '" width="920" height="' + pl.height + '" alt="' + esc(pl.title) + ' (' + modeKey + ' preview)" ' + imgLoad + " />",
      "  </button>",
      '  <div class="card-body">',
      '    <div class="card-title-row">',
      '      <h3 class="card-title">' + esc(pl.title) + "</h3>",
      '      <span class="mono-slug">' + esc(pl.origin) + "</span>",
      "    </div>",
      '    <p class="card-desc">' + esc(pl.desc) + "</p>",
      '    <div class="card-meta-row">',
      '      <span class="mono-hint" title="Native palette">' + renderSwatches(theme[modeKey].levels) + " " + esc(pl.palette) + "</span>",
      '      <button class="author-chip" data-filter-creator="' + esc(pl.author.handle) + '" type="button" aria-label="Filter designs by @' + esc(pl.author.handle) + '">',
      '        <img class="avatar" src="' + esc(pl.author.avatar) + '" width="20" height="20" alt="" loading="lazy" decoding="async" />',
      "        <span>@" + esc(pl.author.handle) + "</span>",
      "      </button>",
      "    </div>",
      '    <div class="card-actions">',
      '      <button class="btn btn-accent btn-sm" data-inspect="' + esc(pl.slug) + '" type="button">Inspect &amp; Embed</button>',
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
}

function renderCreators() {
  const reg = state.registry;
  const cards = reg.creators.map((c) => [
    '<div class="creator-card">',
    '  <div class="creator-head">',
    '    <img class="creator-avatar" src="' + esc(c.avatar) + '" width="42" height="42" alt="" loading="lazy" decoding="async" />',
    "    <div>",
    '      <div class="creator-name">' + esc(c.name) + "</div>",
    '      <div class="creator-role">' + esc(c.role) + " · @" + esc(c.handle) + "</div>",
    "    </div>",
    "  </div>",
    '  <div class="creator-foot">',
    "    <span>" + c.count + " verified " + (c.count === 1 ? "design" : "designs") + "</span>",
    '    <div class="card-badges">',
    '      <button class="btn btn-sm btn-ghost" data-filter-creator="' + esc(c.handle) + '" type="button">Filter</button>',
    '      <a class="btn btn-sm btn-ghost" href="' + esc(c.url) + '" target="_blank" rel="noopener">Profile</a>',
    "    </div>",
    "  </div>",
    "</div>"
  ].join("")).join("");

  const inviteCard = [
    '<div class="creator-card invite">',
    "  <div>",
    '    <div class="creator-name">Contribute Your Own Design</div>',
    '    <p class="section-sub">Add <code>plugins/&lt;slug&gt;/meta.json</code> + <code>render.mjs</code> with your GitHub handle. Once merged, your identity and portfolio appear here automatically.</p>',
    "  </div>",
    '  <div class="creator-foot">',
    "    <span>Zero-dependency ESM contract</span>",
    '    <a class="btn btn-sm btn-accent" href="https://github.com/kevinreylapiz-max/contrib-artifacts/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">Open Guide →</a>',
    "  </div>",
    "</div>"
  ].join("");

  els.creatorsGrid.innerHTML = cards + inviteCard;
}

function updateModalPreview() {
  const pl = state.activePlugin;
  if (!pl) return;
  const modeKey = state.modalMode === "light" ? "light" : "dark";
  els.modalPreview.dataset.triedFallback = "";
  els.modalPreview.width = 920;
  els.modalPreview.height = pl.height;
  els.modalPreview.src = previewSrc(pl, modeKey);
  els.modalPreview.dataset.fallback = fallbackPreviewSrc(pl, modeKey);
  els.modalPreview.alt = pl.title + " (" + modeKey + " preview)";
  els.modalThemeToggle.textContent = modeKey === "dark" ? "Switch Light" : "Switch Dark";
}

function openInspector(slug) {
  const pl = state.registry.plugins.find((item) => item.slug === slug);
  if (!pl) return;
  state.lastFocused = document.activeElement;
  state.activePlugin = pl;
  state.modalMode = state.mode;
  const theme = getThemeById(pl.palette);

  els.modalRank.style.setProperty("--tier-color", pl.rankColor);
  els.modalRank.innerHTML = esc(pl.rankLabel.toUpperCase()) + " " + renderPips(pl.rankLevel, pl.rankColor);
  els.modalTitle.textContent = pl.title;
  els.modalSlug.textContent = pl.slug;
  els.modalDesc.textContent = pl.desc;
  els.modalSpecs.innerHTML = [
    "<span><strong>Tier:</strong> " + esc(pl.rankLabel) + " (" + esc(pl.tier) + ")</span>",
    "<span><strong>Type:</strong> " + (pl.motion ? "Animated (CSS)" : "Static") + " · " + esc(pl.origin) + "</span>",
    "<span><strong>Canvas:</strong> 920 × " + pl.height + "px</span>",
    "<span><strong>Palette:</strong> " + esc(pl.palette) + " " + renderSwatches(theme[state.mode].levels) + "</span>"
  ].join("");

  els.modalAuthor.innerHTML = [
    '<img class="creator-avatar" src="' + esc(pl.author.avatar) + '" width="42" height="42" alt="" />',
    "<div>",
    '  <div class="creator-name">' + esc(pl.author.name) + "</div>",
    '  <div class="creator-role">' + esc(pl.author.role) + "</div>",
    '  <a class="mono-hint" href="' + esc(pl.author.url) + '" target="_blank" rel="noopener">github.com/' + esc(pl.author.handle) + " ↗</a>",
    "</div>"
  ].join("");

  els.modalYaml.textContent = buildYamlSnippet(pl);
  els.modalMd.textContent = buildMdSnippet(pl);
  updateModalPreview();
  els.inspectModal.showModal();
  els.modalClose.focus();
}

function resetFilters() {
  state.rank = "all";
  state.palette = "all";
  state.motion = "all";
  state.creator = "all";
  state.search = "";
  state.sort = "id-asc";
  els.searchInput.value = "";
  els.creatorSelect.value = "all";
  els.sortSelect.value = "id-asc";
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
  els.themeBtn.textContent = state.mode === "dark" ? "Light Mode" : "Dark Mode";
  els.themeBtn.setAttribute("aria-pressed", String(state.mode === "light"));
  els.statMode.textContent = state.mode.toUpperCase();
  if (persist) {
    try { localStorage.setItem(STORAGE_THEME_KEY, state.mode); } catch {}
  }
  if (state.registry) {
    renderPaletteStrip();
    renderGallery();
  }
}

function renderAll() {
  renderTierLadder();
  renderPaletteStrip();
  renderGallery();
}

function bindEvents() {
  els.themeBtn.addEventListener("click", () => {
    applyThemeMode(state.mode === "dark" ? "light" : "dark", true);
  });

  els.tierLadder.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-rank]");
    if (!btn) return;
    state.rank = btn.dataset.rank;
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

  els.modalClose.addEventListener("click", () => els.inspectModal.close());
  els.inspectModal.addEventListener("click", (e) => {
    if (e.target === els.inspectModal) els.inspectModal.close();
  });
  els.inspectModal.addEventListener("close", () => {
    if (state.lastFocused && typeof state.lastFocused.focus === "function") {
      state.lastFocused.focus();
    }
    state.lastFocused = null;
  });

  els.copyYamlBtn.addEventListener("click", () => {
    if (state.activePlugin) copyText(els.modalYaml.textContent, "GitHub Actions YAML");
  });

  els.copyMdBtn.addEventListener("click", () => {
    if (state.activePlugin) copyText(els.modalMd.textContent, "README HTML snippet");
  });
}

async function loadRegistry() {
  try {
    const res = await fetch("./registry.json", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    state.registry = await res.json();
    els.statPlugins.textContent = String(state.registry.totalPlugins);
    els.statThemes.textContent = String(state.registry.totalThemes);
    els.statTiers.textContent = String(state.registry.tiers.length);
    els.statCreators.textContent = String(state.registry.totalCreators);
    renderCreatorOptions();
    renderCreators();
    renderAll();
  } catch (err) {
    els.resultsCount.textContent = "Could not load catalog";
    els.galleryGrid.innerHTML = [
      '<div class="empty-state">',
      "  <p>Failed to load <code>registry.json</code> (" + esc(err.message) + "). Run <code>npm run gallery</code> locally or retry.</p>",
      '  <button class="btn btn-accent" id="retryLoadBtn" type="button">Retry</button>',
      "</div>"
    ].join("");
    const retryBtn = document.getElementById("retryLoadBtn");
    if (retryBtn) retryBtn.addEventListener("click", loadRegistry);
  }
}

function init() {
  applyThemeMode(resolveInitialMode(), false);
  bindEvents();
  loadRegistry();
}

init();
