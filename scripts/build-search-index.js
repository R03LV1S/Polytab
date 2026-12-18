#!/usr/bin/env node
/**
 * Polytab slim search index builder.
 *
 * Reads docs/feed.json (full shelf) and writes docs/data/feed-search.json: the
 * same item envelope the client mapper consumes (docs/index.html
 * loadFullFeedIfNeeded), minus the heavy fields (content_html, untruncated
 * summaries) so first search no longer pulls the full ~45MB feed.
 *
 * Field rules:
 * - top-level `summary` = _polytab.summary truncated to SUMMARY_CHARS (the client
 *   mapper reads item.summary || item.content_text; feed items carry neither, so
 *   this also fixes search-merged cards rendering with empty summaries).
 * - _polytab.plainSummary truncated to SUMMARY_CHARS; _polytab.summary dropped
 *   (unused by the mapper).
 * - lat/lng pass through exactly as the feed carries them (null; INV-DATA-02 -
 *   never invented here).
 * - No numbers are added or altered (INV-DATA-01): honest feed fields only.
 *
 * Run: node scripts/build-search-index.js
 * Wired into: .github/workflows/pages.yml (deploy-time step, BEFORE the Pages
 * artifact upload). The artifact is gitignored by design: a ~32MB file that
 * regenerates daily must never enter git history.
 */
"use strict";
const fs = require("fs");
const path = require("path");

const DOCS = path.join(__dirname, "..", "docs");
const SRC = path.join(DOCS, "feed.json");
const OUT = path.join(DOCS, "data", "feed-search.json");
const SUMMARY_CHARS = 280;

const feed = JSON.parse(fs.readFileSync(SRC, "utf8"));
const items = Array.isArray(feed.items) ? feed.items : (Array.isArray(feed) ? feed : []);

const slim = items.map((it) => {
  const meta = (it && typeof it._polytab === "object" && it._polytab)
    ? Object.assign({}, it._polytab)
    : {};
  const fullSummary = String(meta.summary || it.summary || it.content_text || "");
  const fullPlain = String(meta.plainSummary || fullSummary);
  delete meta.summary;
  meta.plainSummary = fullPlain.slice(0, SUMMARY_CHARS);
  return {
    id: it.id,
    title: it.title,
    url: it.url,
    date_published: it.date_published,
    summary: fullSummary.slice(0, SUMMARY_CHARS),
    _polytab: meta,
  };
});

const out = {
  version: 1,
  generated_at: new Date().toISOString(),
  count: slim.length,
  note: "Slim search index mirror of docs/feed.json (summaries truncated to " + SUMMARY_CHARS + " chars). Source of truth remains docs/feed.json.",
  items: slim,
};

fs.writeFileSync(OUT, JSON.stringify(out) + "\n", "utf8");
const srcBytes = fs.statSync(SRC).size;
const outBytes = fs.statSync(OUT).size;
console.log(`[search-index] ${slim.length} items | ${srcBytes} -> ${outBytes} bytes (${(100 - (outBytes / srcBytes) * 100).toFixed(1)}% smaller on disk) | ${OUT}`);