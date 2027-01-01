import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { execFileSync } from "node:child_process";

const JS_DIRS = ["src", "scripts", "plugins", "tests"];
const JSON_FILES = ["package.json", "profile-artifacts.config.json", "fixtures/demo-contributions.json"];

function walk(dir, ext, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, ext, out);
    else if (extname(entry) === ext) out.push(full);
  }
  return out;
}

let checkedJs = 0;
let checkedJson = 0;

for (const dir of JS_DIRS) {
  for (const file of walk(dir, ".mjs")) {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
    checkedJs++;
  }
}

const jsonTargets = [...JSON_FILES, ...walk("plugins", ".json")];
for (const file of jsonTargets) {
  JSON.parse(readFileSync(file, "utf8"));
  checkedJson++;
}

console.log(`LINT: PASS | mjs=${checkedJs} | json=${checkedJson}`);
