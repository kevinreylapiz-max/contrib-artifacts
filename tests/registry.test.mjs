import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COLLECTIONS, resolveCollection, isFeaturedPlugin, normalizeAuthor, buildRegistry } from "../src/registry.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("resolveCollection maps plugins into purpose-based collections", () => {
  assert.equal(resolveCollection({ tier: "Foundations" }).id, "minimal");
  assert.equal(resolveCollection({ tier: "Telemetry" }).id, "analytics");
  assert.equal(resolveCollection({ tier: "Analytical" }).id, "analytics");
  assert.equal(resolveCollection({ tier: "Flagships", slug: "13-isometric-skyline" }).id, "signal");
  assert.equal(resolveCollection({ tier: "Flagships", slug: "23-contribution-snake", origin: "Arcade Lab" }).id, "arcade");
  assert.equal(resolveCollection({ tier: "Flagships", tags: ["dashboard"] }).id, "dashboards");
  assert.equal(resolveCollection({ collection: "arcade", tier: "Foundations" }).id, "arcade");
});

test("isFeaturedPlugin respects explicit flag and curated defaults", () => {
  assert.equal(isFeaturedPlugin({ slug: "22-live-engineering-dashboard" }), true);
  assert.equal(isFeaturedPlugin({ slug: "01-signal-heatmap" }), false);
  assert.equal(isFeaturedPlugin({ slug: "01-signal-heatmap", featured: true }), true);
  assert.equal(isFeaturedPlugin({ slug: "22-live-engineering-dashboard", featured: false }), false);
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

test("buildRegistry aggregates all plugins, collections, themes, and creators consistently", () => {
  const reg = buildRegistry({ rootDir: ROOT });
  assert.equal(reg.collections.length, COLLECTIONS.length);
  assert.ok(reg.totalPlugins >= 23, "expected at least 23 plugins");
  assert.equal(reg.plugins.length, reg.totalPlugins);
  assert.ok(reg.totalThemes >= 13, "expected at least 13 themes");
  assert.ok(reg.featuredCount >= 4, "expected at least 4 featured plugins");
  assert.ok(reg.creators.length >= 1, "expected at least 1 creator");

  const colSum = reg.collections.reduce((acc, c) => acc + c.count, 0);
  assert.equal(colSum, reg.totalPlugins);

  const dashboard = reg.plugins.find((p) => p.slug === "22-live-engineering-dashboard");
  assert.ok(dashboard, "expected plugin 22 in registry");
  assert.equal(dashboard.collection, "dashboards");
  assert.equal(dashboard.featured, true);
});
