// GitHub Action script: discover mission-relevant current events from FREE
// public feeds and PROPOSE pairings with verified organizations in feed.json.
// Writes PROPOSED blocks to the Event Radar queue (docs/data/event-queue.json) -
// it NEVER writes to feed.json (Projects). Promotion out of the queue is a
// human/governance decision (spec: docs/egm/specs/discover-orgs-propose-only/).
// Runs on free tier (unlimited minutes on public repos) - zero cost.

const fs = require("fs");
const path = require("path");
const de = require("./discover-events.js");

const FEED_PATH = path.join(__dirname, "..", "docs", "feed.json");
const QUEUE_PATH = path.join(__dirname, "..", "docs", "data", "event-queue.json");

// Mirrors discover-events.js (shared queue contract; keep in sync by review).
const ID_START = 601;              // radar ID series (never collides with curated 1-420 / org-discovery 501+)
const MAX_QUEUE_ITEMS = 60;
const MAX_PROCESSED_HASHES = 2000;

const FOCUS_KEYWORDS = [
  "disability", "disabled", "accessibility", "assistive", "wheelchair",
  "cancer", "leukemia", "oncology", "pediatric", "children", "child",
  "hospital", "medical", "health", "rehabilitation", "therapy",
  "blind", "deaf", "autism", "cerebral palsy", "amputee", "prosthetic",
  "orphan", "foster", "special needs", "rare disease", "chronic illness",
  "service dog", "guide dog", "mobility", "hearing loss", "vision impairment",
  "sick", "illness", "disease", "treatment", "care", "support", "hospice"
];

const CRITERIA = {
  minCharityNavRating: 3,        // 3+ stars
  require990Filing: true,        // must have filed IRS Form 990
  requireCryptoAcceptance: true, // must accept crypto payouts
  maxOverheadRatio: 0.25,        // max 25% overhead
  minProgramRatio: 0.70          // min 70% program spending
};

async function discoverOrgs() {
  // Wire the FREE public sources (GDELT, FEMA OpenFEMA, GDACS, USGS) — the same
  // verified, no-key, public feeds the Event Radar uses — to find mission-relevant
  // current events, then pair them deterministically to VERIFIED orgs already in
  // the curated feed. This is the autonomous discovery path: no fabricated data,
  // no coordinates, pairing stays "proposed" for human review.
  const events = [];
  events.push(...await de.collectGdelt());
  events.push(...await de.collectFema());
  events.push(...await de.collectGdacs());
  events.push(...await de.collectUsgs());

  const candidates = [];
  const seen = new Set();
  const feed = JSON.parse(fs.readFileSync(FEED_PATH, "utf8"));
  const now = Date.now();
  for (const ev of events) {
    const hay = ((ev.headline || "") + " " + (ev.location || "")).toLowerCase();
    if (!de.FOCUS_KEYWORDS.some(k => hay.includes(k))) continue;
    if (!de.isRecent(ev.date, now)) continue;
    const pairing = de.proposePairing(hay, feed);
    if (!pairing) continue;
    const key = (ev.sourceName || "") + "|" + (ev.url || "") + "|" + (ev.headline || "");
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push({ score: pairing.score, organization: pairing.organization, bountyId: pairing.bountyId, event: ev });
  }
  return candidates;
}

// Pure planning step (offline-tested): turn discovered candidates into Proposed
// queue blocks with dedupe + monotonic ids. No I/O; never mutates the queue.
function planQueueBlocks(discovered, queue, maxNew) {
  const items = Array.isArray(queue.items) ? queue.items : [];
  const processed = new Set(Array.isArray(queue.processedHashes) ? queue.processedHashes : []);
  const queued = new Set(items.map(i => i.radar && i.radar.dedupeHash).filter(Boolean));
  let nextId = Math.max(ID_START, Number(queue.nextId) || 0, ...items.map(i => (parseInt(i.id) || 0) + 1));
  const cap = maxNew === undefined ? de.MAX_NEW_PER_RUN : maxNew;
  const blocks = [];
  if (cap > 0) {
    for (const c of discovered) {
      const ev = c.event || {};
      const hash = de.sha256(de.normalizeTitle(ev.headline) + "|" + de.normalizeTitle(ev.location || ""));
      if (processed.has(hash) || queued.has(hash)) continue;
      processed.add(hash);
      queued.add(hash);
      const pairing = { bountyId: c.bountyId, organization: c.organization, score: c.score };
      blocks.push(de.toQueueBlock({ ...ev, hash, pairing }, nextId++));
      if (blocks.length >= cap) break;
    }
  }
  return { blocks, nextId, processedHashes: [...processed].slice(-MAX_PROCESSED_HASHES) };
}

async function main() {
  // Load the radar queue. Seed ONLY when absent: a corrupt read must never
  // silently reset the queue that the radar pipeline shares with us.
  let queue;
  if (fs.existsSync(QUEUE_PATH)) {
    queue = JSON.parse(fs.readFileSync(QUEUE_PATH, "utf8")); // throws loudly on corrupt JSON
  } else {
    queue = { version: 1, description: "", items: [], processedHashes: [], nextId: ID_START };
  }
  if (!Array.isArray(queue.items)) queue.items = [];
  if (!Array.isArray(queue.processedHashes)) queue.processedHashes = [];

  const discovered = await discoverOrgs();
  const plan = planQueueBlocks(discovered, queue);

  if (plan.blocks.length > 0) {
    // HONEST-ZERO GUARD (mirrors discover-events.js main): hard fail before writing
    for (const b of plan.blocks) {
      if (b.fundedUSD !== 0 || b.votesCount !== 0 || b.status !== "Proposed" || b.lat !== null || b.lng !== null) {
        throw new Error("Honest-zero violation in " + b.id + " (metrics/coords/status must be zero/null/Proposed)");
      }
    }
    queue.items = plan.blocks.concat(queue.items).slice(0, MAX_QUEUE_ITEMS);
    queue.nextId = plan.nextId;
    queue.processedHashes = plan.processedHashes;
    fs.writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2));
    console.log("Added " + plan.blocks.length + " paired proposal(s). Queue: " + queue.items.length + " items. Promotion to Projects remains manual.");
  } else {
    console.log("No new paired events for the queue.");
  }
}

if (require.main === module) {
  main().catch(e => { console.error(e); process.exit(1); });
}

module.exports = { planQueueBlocks, discoverOrgs, QUEUE_PATH, FEED_PATH, ID_START, MAX_QUEUE_ITEMS };
