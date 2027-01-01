import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TIERS, resolveTier, normalizeAuthor, buildRegistry } from "../src/registry.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("resolveTier maps progression tiers from common to mythic", () => {
  assert.equal(resolveTier({ tier: "Foundations" }).id, "common");
  assert.equal(resolveTier({ tier: "Telemetry" }).id, "uncommon");
  assert.equal(resolveTier({ tier: "Analytical" }).id, "rare");
  assert.equal(resolveTier({ tier: "Flagships" }).id, "epic");
  assert.equal(resolveTier({ tier: "Flagships", tags: ["dashboard"] }).id, "mythic");
  assert.equal(resolveTier({ rank: "mythic", tier: "Foundations" }).id, "mythic");
});

test("normalizeAuthor supports string handles and rich community creator objects", () => {
  const core = normalizeAuthor("kevinreylapiz-max");
  assert.equal(core.isCore, true);
  assert.equal(core.role, "Core Maintainer");
  assert.equal(core.handle, "kevinreylapiz-max");

  const community = normalizeAuthor({
    name: "Jane Builder",
    github: "@janebuilder",
    role: "Guest Designer"
  });
  assert.equal(community.isCore, false);
  assert.equal(community.handle, "janebuilder");
  assert.equal(community.name, "Jane Builder");
  assert.equal(community.role, "Guest Designer");
  assert.match(community.avatar, /github\.com\/janebuilder\.png/);
});

test("buildRegistry aggregates all plugins, tiers, themes, and creators consistently", () => {
  const reg = buildRegistry({ rootDir: ROOT });
  assert.equal(reg.tiers.length, TIERS.length);
  assert.ok(reg.totalPlugins >= 22, "expected at least 22 plugins");
  assert.equal(reg.plugins.length, reg.totalPlugins);
  assert.ok(reg.totalThemes >= 8, "expected at least 8 themes");
  assert.ok(reg.creators.length >= 1, "expected at least 1 creator");

  const tierSum = reg.tiers.reduce((acc, t) => acc + t.count, 0);
  assert.equal(tierSum, reg.totalPlugins);

  const dashboard = reg.plugins.find((p) => p.slug === "22-live-engineering-dashboard");
  assert.ok(dashboard, "expected plugin 22 in registry");
  assert.equal(dashboard.rank, "mythic");
  assert.equal(dashboard.rankLevel, 5);
});
