/**
 * scripts/lib/iso-gate.js
 * Shared ISO-3166-1 withhold gate for the charity ingest scripts.
 *
 * Live sources (IATI/HDX) still emit deprecated ISO-3166-1 codes like AN
 * (Netherlands Antilles). Records carrying an invalid code are WITHHELD at
 * canonicalization instead of recreating invalid shard dirs (verify-integrity S5).
 *
 * Shared by scripts/ingest-global-verified-orgs.js and
 * scripts/ingest-commonwealth-charities.js so the gate logic lives in exactly one
 * place and is unit-tested (tests/integrity.test.js).
 *
 * CJS so both the ESM ingest scripts (via createRequire) and the CJS test suite
 * (require) can consume the same implementation.
 */
"use strict";

const { ISO_CODES } = require("../verify-integrity.js");

/** Normalize a raw country code: trim surrounding whitespace + uppercase. */
function normalizeIsoCode(rawCc) {
  return String(rawCc == null ? "" : rawCc).trim().toUpperCase();
}

/**
 * True if rawCc is an invalid/deprecated ISO-3166-1 code that must be withheld.
 * Empty and the "GLOBAL" pseudo-code are allowed; anything not in the valid set is withheld.
 */
function isWithheldIso(rawCc) {
  const code = normalizeIsoCode(rawCc);
  return Boolean(code) && code !== "GLOBAL" && !ISO_CODES.has(code);
}

module.exports = { normalizeIsoCode, isWithheldIso };
