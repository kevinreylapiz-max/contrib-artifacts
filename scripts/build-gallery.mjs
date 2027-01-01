import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry } from "../src/registry.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const args = new Set(process.argv.slice(2));
const copyPreviews = args.has("--copy-previews");

const docsDir = path.join(ROOT, "docs");
const outJson = path.join(docsDir, "registry.json");
const outCatalog = path.join(docsDir, "CATALOG.md");

const registry = buildRegistry({ rootDir: ROOT, previewsRelDir: "previews" });
fs.mkdirSync(docsDir, { recursive: true });
fs.writeFileSync(outJson, JSON.stringify(registry, null, 2) + "\n", "utf8");

function renderCatalogMarkdown(reg) {
  const paletteList = reg.themes.map((t) => "`" + t.id + "`").join(", ");
  const lines = [
    "# Artifact Plugin Catalog",
    "",
    "All **" + reg.totalPlugins + " plugins** rendered in their own dark/light palettes from `fixtures/demo-contributions.json`.",
    "",
    "Browse interactively in the [Studio Dashboard](https://kevinreylapiz-max.github.io/contrib-artifacts/) or override any design's colors anytime with `--palette <preset>` (" + paletteList + ").",
    "",
    "Back to [README](../README.md).",
    ""
  ];

  for (const col of reg.collections) {
    const group = reg.plugins.filter((p) => p.collection === col.id);
    if (!group.length) continue;
    lines.push("## " + col.label + " (" + group.length + ")");
    lines.push("");
    for (const pl of group) {
      const modeTag = pl.motion ? "`MOTION`" : "`STATIC`";
      const featTag = pl.featured ? " · `FEATURED`" : "";
      lines.push("### " + pl.id + " · " + pl.title + " (`" + pl.slug + "`)");
      lines.push("");
      lines.push(pl.desc + " · " + modeTag + featTag + " · Palette: `" + pl.palette + "` · Height `" + pl.height + "px`");
      lines.push("");
      lines.push("<picture>");
      lines.push('  <source media="(prefers-color-scheme: dark)" srcset="../assets/preview/' + pl.slug + '-dark.svg" />');
      lines.push('  <source media="(prefers-color-scheme: light)" srcset="../assets/preview/' + pl.slug + '-light.svg" />');
      lines.push('  <img width="100%" src="../assets/preview/' + pl.slug + '-dark.svg" alt="' + pl.title + '" />');
      lines.push("</picture>");
      lines.push("");
    }
  }
  return lines.join("\n");
}

fs.writeFileSync(outCatalog, renderCatalogMarkdown(registry), "utf8");

let copied = 0;
if (copyPreviews) {
  const srcDir = path.join(ROOT, "assets", "preview");
  const dstDir = path.join(docsDir, "previews");
  fs.mkdirSync(dstDir, { recursive: true });
  if (fs.existsSync(srcDir)) {
    for (const file of fs.readdirSync(srcDir)) {
      if (!file.endsWith(".svg")) continue;
      fs.copyFileSync(path.join(srcDir, file), path.join(dstDir, file));
      copied++;
    }
  }
}

console.log(
  "GALLERY: OK | plugins=" + registry.totalPlugins +
  " | themes=" + registry.totalThemes +
  " | creators=" + registry.totalCreators +
  (copyPreviews ? " | copied_svgs=" + copied : "")
);
