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

const registry = buildRegistry({ rootDir: ROOT, previewsRelDir: "previews" });
fs.mkdirSync(docsDir, { recursive: true });
fs.writeFileSync(outJson, JSON.stringify(registry, null, 2) + "\n", "utf8");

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
