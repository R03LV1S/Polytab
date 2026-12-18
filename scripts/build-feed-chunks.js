#!/usr/bin/env node
/**
 * Polytab feed chunker (deploy-time artifact).
 *
 * Splits docs/feed.json items into CHUNKS small chunk files plus a compact
 * id -> chunk map, so single-item consumers (docs/project.html) fetch ~100-150KB
 * instead of the full shelf (47MB disk / ~2.2MB wire compressed).
 *
 * Why chunks and not HTTP Range reads: the Pages CDN serves compressed
 * representations (Range 206 totals report ~2.2MB for the 47MB file), so
 * client-side byte offsets would slice the compressed stream at wrong positions.
 * Chunk files are independent objects - no compression-offset dependency.
 *
 * Artifacts (both gitignored by design - regenerated every deploy):
 *   docs/data/feed-chunk-map.json        { version, generated_at, count, chunks, byId }
 *   docs/data/feed-chunks/chunk-NNN.json { items: [...] }
 *
 * INV-DATA-01/02: items are passed through byte-for-byte from the source feed;
 * nothing is added, truncated, or normalized here.
 *
 * Run: node scripts/build-feed-chunks.js
 * Wired into: .github/workflows/pages.yml (deploy-time, before artifact upload).
 */
"use strict";
const fs = require("fs");
const path = require("path");

const DOCS = path.join(__dirname, "..", "docs");
const SRC = path.join(DOCS, "feed.json");
const OUTDIR = path.join(DOCS, "data", "feed-chunks");
const MAP = path.join(DOCS, "data", "feed-chunk-map.json");
const CHUNKS = 128;

const feed = JSON.parse(fs.readFileSync(SRC, "utf8"));
const items = Array.isArray(feed.items) ? feed.items : (Array.isArray(feed) ? feed : []);

fs.mkdirSync(OUTDIR, { recursive: true });
for (const f of fs.readdirSync(OUTDIR)) {
  if (f.endsWith(".json")) fs.unlinkSync(path.join(OUTDIR, f));
}

const buckets = Array.from({ length: CHUNKS }, () => []);
const byId = {};
items.forEach((it, i) => {
  const n = i % CHUNKS;
  buckets[n].push(it);
  byId[String(it.id)] = n;
});

const names = buckets.map((b, n) => {
  const name = "chunk-" + String(n).padStart(3, "0") + ".json";
  fs.writeFileSync(path.join(OUTDIR, name), JSON.stringify({ items: b }) + "\n", "utf8");
  return name;
});

fs.writeFileSync(MAP, JSON.stringify({
  version: 1,
  generated_at: new Date().toISOString(),
  count: items.length,
  chunks: names.length,
  note: "Deploy-time chunk index of docs/feed.json (source of truth). Single-item consumers fetch one chunk via byId; never committed (gitignored).",
  byId,
}) + "\n", "utf8");

const mapBytes = fs.statSync(MAP).size;
let chunkBytes = 0;
for (const n of names) chunkBytes += fs.statSync(path.join(OUTDIR, n)).size;
console.log(`[feed-chunks] ${items.length} items -> ${names.length} chunks | map ${(mapBytes / 1024).toFixed(0)} KB | chunks total ${(chunkBytes / 1024 / 1024).toFixed(2)} MB (avg ${(chunkBytes / names.length / 1024).toFixed(0)} KB each)`);