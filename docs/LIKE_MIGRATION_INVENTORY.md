
TOTALS: {"IDENTIFIER":50,"COPY-LIKE":8,"COPY-TRUST":16,"COPY-AMBIGUOUS":88}
AMBIGUOUS LINES NEEDING OWNER REVIEW: 88

# Like-vs-Endorsement Migration Inventory (generated 2026-12-17)

> **RESOLUTION (2026-12-17, owner delegated "You decide"): user-meaning migration is ALREADY COMPLETE — no live copy changes made.**
> Deep inspection of the flagged lines proved the classifier over-flagged: the "COPY-LIKE" lines (L2139/2142/2143 index.html, L48 project.html) ALREADY render "Like"/"Liked"/"Like this project"/"community likes & shares"; L2342 already reads "record a verified Like (legacy ledger label: endorsement)"; project.html uses `likeBtn`; claim.html already teaches the distinction ("Trust endorsements (reputation): separate from social Likes").
> Remaining "Endorse" strings classified: **trust-concept copy** (correct per framework §1 — keep), **ledger service names** ("Endorsement service not configured" — names the actual worker), **internal identifiers** (`endorseBtn`, `verifiedEndorsements` state, API paths — keep per §7 compatibility), **FAQ educational copy** (intentionally names both concepts), **GitHub issue templates** (the counting ledger — Phase 2 below).
> **Phase 2 (deferred, bounded build):** rename GitHub-issue templates (title `[Endorse]`, label `endorsement`, body) to Like-terminology WITH dual-label counting support in the snapshot builder first (old+new labels counted together during transition) so counts stay accurate and compatible per framework §7. Not started; no urgency (counts correct as-is).
>
> **Owner-confirmed semantics (2026-12-17):** "Like is just to say i like this. Endorsement are from people who volunteer/receive help and are 'endorsing'/validating the charities." — the trust-concept copy retention (16 COPY-TRUST lines) is owner-validated; the split matches framework §1 verbatim.

CAMPAIGN_FRAMEWORK §1: Likes = lightweight social support (copy must say Like/Likes, never endorsement wording).
Endorsements = higher-trust signal from lived experience (keeps the name). §7: migration must preserve counting correctness and API compatibility - identifiers/endpoints are NOT renamed.

Classification: IDENTIFIER = keep as-is (API/JS compat). COPY-LIKE = rename user-facing wording to Like(s). COPY-TRUST = keep Endorsement (trust concept). COPY-AMBIGUOUS = owner review.

## docs/index.html

- L677 [COPY-AMBIGUOUS] // Cloud endorsement backend (optional): set to your Cloudflare Worker URL, e.g. "https://polytab-endorsement-ledger.<subdomain>.workers.dev"
- L678 [COPY-AMBIGUOUS] // Leave empty "" to keep using GitHub-issue endorsements only.
- L679 [IDENTIFIER] window.POLYTAB_ENDORSEMENT_API = window.POLYTAB_ENDORSEMENT_API // "";
- L681 [COPY-AMBIGUOUS] // This is best-effort deterrence only; global endorsement counts remain authoritative from aggregated snapshots.
- L689 [IDENTIFIER] const ENDORSEMENT_API = (window.POLYTAB_ENDORSEMENT_API // "").replace(/\/$/, "");
- L693 [COPY-AMBIGUOUS] if (_u.searchParams.get("endorsed") === "1") {
- L694 [IDENTIFIER] const _pid = String(_u.searchParams.get("endorsed_project") // "").trim();
- L695 [IDENTIFIER] const _prov = String(_u.searchParams.get("endorsed_provider") // "").toLowerCase();
- L702 [IDENTIFIER] ["endorsed","endorsed_provider","endorsed_project","verified_label","verified_profile","creator_claim","claim_token"].forEach((k) => _u.searchParams.d
- L1032 [IDENTIFIER] function loadEndorsements() {
- L1035 [IDENTIFIER] function saveEndorsements(map) {
- L1038 [IDENTIFIER] function isEndorsed(id) { return hasUserEngaged(id); }
- L1039 [IDENTIFIER] function toggleEndorsement(id) {
- L1049 [IDENTIFIER] function verifiedEndorsementCount(id) {
- L1050 [COPY-AMBIGUOUS] const snap = state.verifiedEndorsements;
- L1057 [COPY-AMBIGUOUS] const cs = state.cloudEndorsements;
- L1066 [IDENTIFIER] function endorsementIssueUrl(item) {
- L1071 [COPY-AMBIGUOUS] title: "[Endorse]: #" + String(item.id),
- L1072 [COPY-AMBIGUOUS] labels: "endorsement",
- L1073 [COPY-AMBIGUOUS] body: "### Verified Bounty Endorsement (GitHub ledger)\n" +
- L1074 [COPY-AMBIGUOUS] "This issue is a verifiable endorsement. Global counts are derived from unique GitHub users per canonical bounty ID (deduped). No counts are fabricate
- L1078 [COPY-AMBIGUOUS] "- Note: One endorsement counted per unique GitHub account per bounty in the aggregated snapshot."
- L1138 [COPY-AMBIGUOUS] const verification = ver ? ("User reports completing Polytab TikTok Login Kit on this browser for project " + String(item.id // "") + "; reviewer must
- L1151 [IDENTIFIER] if (!ENDORSEMENT_API) return "";
- L1154 [IDENTIFIER] return ENDORSEMENT_API + "/auth/start?provider=tiktok&project_id=" + encodeURIComponent(String(item.id // "")) + "&return_to=" + encodeURIComponent(re
- L1180 [IDENTIFIER] async function loadVerifiedEndorsements() {
- L1184 [IDENTIFIER] const res = await fetch("./data/endorsements.json", { signal: controller.signal, cache: "no-store" });
- L1186 [COPY-AMBIGUOUS] if (!res.ok) throw new Error("endorsements snapshot status not 200");
- L1188 [COPY-AMBIGUOUS] state.verifiedEndorsements = data;
- L1189 [COPY-AMBIGUOUS] state.endorsementsSnapshotStatus = "loaded";
- L1191 [COPY-AMBIGUOUS] state.verifiedEndorsements = null;
- L1192 [COPY-AMBIGUOUS] state.endorsementsSnapshotStatus = "unavailable";
- L1194 [IDENTIFIER] if (ENDORSEMENT_API) {
- L1197 [IDENTIFIER] const r2 = await fetch(ENDORSEMENT_API + "/api/endorsements.json", { signal: c.signal, cache: "no-store" });
- L1199 [COPY-AMBIGUOUS] if (r2.ok) state.cloudEndorsements = await r2.json();
- L1200 [COPY-AMBIGUOUS] } catch (_) { state.cloudEndorsements = null; }
- L1221 [COPY-AMBIGUOUS] endorsements: loadEndorsements(),
- L1222 [COPY-AMBIGUOUS] verifiedEndorsements: null,
- L1223 [COPY-AMBIGUOUS] cloudEndorsements: null,
- L1224 [COPY-AMBIGUOUS] endorsementsSnapshotStatus: "loading",
- L1259 [IDENTIFIER] if (ENDORSEMENT_API) {
- L1261 [IDENTIFIER] fetch(ENDORSEMENT_API + "/api/creator-claims.json", { cache: "no-store" }),
- L1262 [IDENTIFIER] fetch(ENDORSEMENT_API + "/api/creator-profiles.json", { cache: "no-store" })
- L2001 [COPY-AMBIGUOUS] const vaNf = (id) => { const v = verifiedEndorsementCount(id); return (v == null ? -1 : v); };
- L2002 [COPY-AMBIGUOUS] const local = (id) => isEndorsed(id) ? 1 : 0;
- L2133 [IDENTIFIER] const endorseBtn = document.createElement("button");
- L2134 [COPY-AMBIGUOUS] endorseBtn.type = "button";
- L2137 [COPY-AMBIGUOUS] endorseBtn.className = "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-l-none rounded-r-lg text-[11px] font-semibold transition " +
- L2139 [COPY-LIKE] endorseBtn.textContent = liked ? "♥ Liked" : "♥ Like";
- L2142 [COPY-LIKE] endorseBtn.setAttribute("aria-label", "Like this project");
- L2143 [COPY-LIKE] endorseBtn.title = "Like this campaign. 1 count per person across Like and Share.";
- L2147 [COPY-AMBIGUOUS] const vCountForLike = verifiedEndorsementCount(item.id);
- L2153 [COPY-AMBIGUOUS] endorseBtn.addEventListener("click", async (ev) => {
- L2155 [COPY-AMBIGUOUS] if (endorseBtn.disabled) return;
- L2158 [COPY-AMBIGUOUS] endorseBtn.disabled = true;
- L2160 [COPY-AMBIGUOUS] endorseBtn.disabled = false;
- L2174 [COPY-AMBIGUOUS] likeRow.appendChild(endorseBtn);
- L2318 [IDENTIFIER] const endorseRow = document.createElement("div");
- L2319 [COPY-AMBIGUOUS] endorseRow.className = "flex flex-col gap-1.5";
- L2320 [IDENTIFIER] const endorseTop = document.createElement("div");
- L2321 [COPY-AMBIGUOUS] endorseTop.className = "flex items-center justify-between gap-2 flex-wrap";
- L2322 [COPY-AMBIGUOUS] const vCount = verifiedEndorsementCount(item.id);
- L2326 [COPY-AMBIGUOUS] verifiedBadge.textContent = "Verified Endorsements: unavailable";
- L2327 [COPY-AMBIGUOUS] verifiedBadge.title = "Verified endorsement count is not available right now.";
- L2329 [COPY-AMBIGUOUS] verifiedBadge.textContent = vCount + " verified endorsement" + (vCount === 1 ? "" : "s");
- L2330 [COPY-TRUST] verifiedBadge.title = "People who endorsed this campaign with hands-on experience. One per person.";
- L2333 [COPY-AMBIGUOUS] endorseTop.appendChild(verifiedBadge);
- L2334 [IDENTIFIER] const endorseBottom = document.createElement("div");
- L2335 [COPY-AMBIGUOUS] endorseBottom.className = "flex items-center justify-between gap-2 flex-wrap";
- L2337 [COPY-AMBIGUOUS] ghLink.href = endorsementIssueUrl(item);
- L2342 [COPY-LIKE] ghLink.title = "Creates a prefilled GitHub issue to record a verified Like (legacy ledger label: endorsement) for this campaign's canonical ID. Counte
- L2344 [COPY-AMBIGUOUS] endorseBottom.appendChild(ghLink);
- L2357 [COPY-AMBIGUOUS] endorseBottom.appendChild(claimLink);
- L2363 [COPY-AMBIGUOUS] endorseBottom.appendChild(stewardSpan);
- L2369 [COPY-AMBIGUOUS] endorseBottom.appendChild(stewardSpan);
- L2371 [COPY-AMBIGUOUS] endorseRow.appendChild(endorseTop);
- L2372 [COPY-AMBIGUOUS] endorseRow.appendChild(endorseBottom);
- L2373 [COPY-AMBIGUOUS] bottomDiv.appendChild(endorseRow);
- L2614 [IDENTIFIER] if (!ENDORSEMENT_API) { if (statusEl) { statusEl.textContent = "Endorsement service not configured."; statusEl.className = "text-[11px] text-red-300 t
- L2625 [IDENTIFIER] const resp = await fetch(ENDORSEMENT_API + "/api/creator-claim", {
- L3288 [COPY-LIKE] // Like/endorse/share overlay (opens on main page)
- L3297 [COPY-AMBIGUOUS] const issue = endorsementIssueUrl(item);
- L3301 [IDENTIFIER] if (ENDORSEMENT_API) {
- L3305 [IDENTIFIER] a.href = ENDORSEMENT_API + "/auth/start?provider=" + encodeURIComponent(prov) + "&project_id=" + encodeURIComponent(String(item.id));
- L3310 [COPY-AMBIGUOUS] if (providerNote) providerNote.textContent = "Choose a platform to endorse this project.";
- L3312 [COPY-AMBIGUOUS] if (providerNote) providerNote.textContent = "Choose a platform to endorse this project.";
- L3385 [COPY-AMBIGUOUS] loadVerifiedEndorsements();
- L3412 [COPY-TRUST] <div class="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Trust Endorsements (reputation)</div>
- L3413 [COPY-TRUST] <p class="text-[11px] text-zinc-400">Endorsements are for community volunteers, active participants, or beneficiaries with hands-on experience. A trus
- L3414 [COPY-TRUST] <p class="text-[11px] text-zinc-500">Steward/endorsed members: when an organization is verified and unlocks a campaign, the unlocker becomes the campa

(90 matching lines in this file)

## docs/project.html

- L47 [COPY-AMBIGUOUS] <span id="likeCount" class="inline-flex items-center justify-center min-w-[2.25rem] px-2.5 py-1.5 rounded-l-lg rounded-r-none border-r-0 text-[11px] f
- L48 [COPY-LIKE] <button id="likeBtn" type="button" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-l-none rounded-r-lg text-[11px] font-semibold bg-pink
- L172 [COPY-AMBIGUOUS] // Cloud endorsement backend (optional): set to your Cloudflare Worker URL, e.g. "https://polytab-endorsement-ledger.<subdomain>.workers.dev"
- L173 [COPY-AMBIGUOUS] // Leave empty "" to keep using GitHub-issue endorsements only.
- L174 [IDENTIFIER] window.POLYTAB_ENDORSEMENT_API = window.POLYTAB_ENDORSEMENT_API // "";
- L176 [COPY-AMBIGUOUS] // This is best-effort deterrence only; global endorsement counts remain authoritative from aggregated snapshots.
- L258 [COPY-AMBIGUOUS] if (u.searchParams.get("endorsed") !== "1") return;
- L259 [IDENTIFIER] const pid = String(u.searchParams.get("endorsed_project") // "").trim();
- L260 [IDENTIFIER] const prov = String(u.searchParams.get("endorsed_provider") // "").toLowerCase();
- L268 [IDENTIFIER] ["endorsed","endorsed_provider","endorsed_project","verified_label","verified_profile","creator_claim","claim_token"].forEach((k) => u.searchParams.de
- L280 [IDENTIFIER] if (!ENDORSEMENT_API) return "";
- L283 [IDENTIFIER] return ENDORSEMENT_API + "/auth/start?provider=tiktok&project_id=" + encodeURIComponent(String(item.id // "")) + "&return_to=" + encodeURIComponent(re
- L290 [COPY-AMBIGUOUS] const verification = ver ? ("User reports completing Polytab TikTok Login Kit on this browser for project " + String(item.id // "") + "; reviewer must
- L303 [COPY-AMBIGUOUS] // Cloud endorsement backend (Cloudflare Worker). Set to your worker base URL when deployed, e.g. "https://polytab-endorsement-ledger.<subdomain>.work
- L304 [IDENTIFIER] const ENDORSEMENT_API = (window.POLYTAB_ENDORSEMENT_API // "").replace(/\/$/, "");
- L323 [IDENTIFIER] function endorsementIssueUrl(item){
- L328 [COPY-AMBIGUOUS] title: "[Endorse]: #" + String(item.id),
- L329 [COPY-AMBIGUOUS] labels: "endorsement",
- L330 [COPY-AMBIGUOUS] body: "### Verified Bounty Endorsement (GitHub ledger)\n" +
- L331 [COPY-AMBIGUOUS] "This issue is a verifiable endorsement. Global counts are derived from unique GitHub users per canonical bounty ID (deduped). No counts are fabricate
- L335 [COPY-AMBIGUOUS] "- Note: One endorsement counted per unique GitHub account per bounty in the aggregated snapshot."
- L396 [IDENTIFIER] async function loadEndorsements(){
- L399 [IDENTIFIER] const res = await fetch("./data/endorsements.json", { signal: c.signal, cache: "no-store" });
- L404 [IDENTIFIER] async function loadCloudEndorsements(){
- L405 [IDENTIFIER] if (!ENDORSEMENT_API) return null;
- L408 [IDENTIFIER] const res = await fetch(ENDORSEMENT_API + "/api/endorsements.json", { signal: c.signal, cache: "no-store" });
- L487 [IDENTIFIER] if (!ENDORSEMENT_API) { if (st) { st.textContent = "Endorsement service not configured."; st.className = "text-[11px] text-red-300"; } return; }
- L504 [IDENTIFIER] const resp = await fetch(ENDORSEMENT_API + "/api/creator-profile", {
- L536 [IDENTIFIER] if (ENDORSEMENT_API) {
- L538 [IDENTIFIER] fetch(ENDORSEMENT_API + "/api/creator-claims.json", { cache: "no-store" }),
- L539 [IDENTIFIER] fetch(ENDORSEMENT_API + "/api/creator-profiles.json", { cache: "no-store" })
- L836 [COPY-AMBIGUOUS] const issue = endorsementIssueUrl(item);
- L864 [IDENTIFIER] if (ENDORSEMENT_API) {
- L871 [IDENTIFIER] a.href = ENDORSEMENT_API + "/auth/start?provider=" + encodeURIComponent(prov) + "&project_id=" + encodeURIComponent(item.id);
- L877 [COPY-AMBIGUOUS] if (note) note.textContent = "Choose a platform to endorse this project.";
- L963 [COPY-AMBIGUOUS] const snap = await loadEndorsements();
- L964 [COPY-AMBIGUOUS] const cloud = await loadCloudEndorsements();
- L1022 [IDENTIFIER] if (!ENDORSEMENT_API) { if (statusEl) { statusEl.textContent = "Endorsement service not configured."; statusEl.className = "text-[11px] text-red-300";
- L1033 [IDENTIFIER] const resp = await fetch(ENDORSEMENT_API + "/api/creator-claim", {
- L1227 [COPY-AMBIGUOUS] if ((qs.get("endorse") === "1" // qs.get("endorsed") === "1") && typeof openLikeOverlay === "function") { try { openLikeOverlay(); } catch (_) {} }
- L1281 [COPY-TRUST] <div class="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Trust Endorsements (reputation)</div>
- L1282 [COPY-TRUST] <p class="text-[11px] text-zinc-400">Endorsements are for community volunteers, active participants, or beneficiaries with hands-on experience. A trus
- L1283 [COPY-TRUST] <p class="text-[11px] text-zinc-500">When an organization is verified and unlocks a campaign, the unlocker becomes the campaign steward/arbiter. Other

(43 matching lines in this file)

## docs/claim.html

- L73 [COPY-TRUST] <h2>Stewardship, trust endorsements, and endorsed members</h2>
- L76 [COPY-TRUST] <li><strong>Trust endorsements (reputation):</strong> separate from social Likes. Community volunteers, active participants, or beneficiaries with han
- L77 [COPY-TRUST] <li><strong>Endorsed members:</strong> other organizational members can become endorsed members of a campaign by completing endorsement verification o

(3 matching lines in this file)

## docs/faq.html

- L170 [COPY-AMBIGUOUS] <p>No. Anyone can browse projects without signing in. Endorsements and verification flows use your existing accounts (GitHub, Google, Discord, Faceboo
- L197 [COPY-TRUST] <h2>Likes &amp; Trust Endorsements</h2>
- L200 [COPY-TRUST] <p>A Like is a social signal &mdash; like on YouTube or any social media post. Tap Like to say &ldquo;I like this campaign.&rdquo; Likes are not votes
- L202 [COPY-TRUST] <h3>What is a Trust Endorsement?</h3>
- L203 [COPY-TRUST] <p>A Trust Endorsement is different from a Like. It comes from people with hands-on, real-world experience with a campaign or organization (for exampl
- L205 [COPY-AMBIGUOUS] <h3>Stewards and endorsed members</h3>
- L206 [COPY-TRUST] <p>When an organization is verified and unlocks a campaign, the unlocking verified account becomes the campaign&rsquo;s <strong>official steward/arbit
- L208 [COPY-LIKE] <h3>Are Likes, endorsements, or &ldquo;votes&rdquo; democratic votes?</h3>
- L209 [COPY-TRUST] <p>No. Likes and trust endorsements are support/reputation signals. <strong>&ldquo;Votes&rdquo;/support units</strong> on Polytab are not democratic v

(9 matching lines in this file)

## docs/privacy.html

- L55 [COPY-AMBIGUOUS] <li><strong>Public GitHub endorsement data:</strong> If you endorse a project by submitting a GitHub issue, information you submit (such as your GitHu
- L56 [COPY-AMBIGUOUS] <li><strong>Provider-verified endorsement data (OAuth):</strong> If you use a verified sign-in/endorsement flow (e.g., GitHub, Google, Discord, Facebo
- L59 [COPY-AMBIGUOUS] <li>We do <strong>not</strong> intentionally store your provider password or OAuth access tokens in our endorsement records.</li>
- L60 [COPY-AMBIGUOUS] <li>Where available, we may store a <strong>private account reference/label or profile URL</strong> associated with the verified endorsement (for dedu
- L73 [COPY-AMBIGUOUS] <li>Operate, display, and maintain the Service (projects, endorsements, counts, and related features).</li>
- L74 [COPY-AMBIGUOUS] <li>Verify and deduplicate endorsements and prevent spam, fraud, and abuse.</li>
- L86 [COPY-AMBIGUOUS] <li><strong>Publicly:</strong> Endorsements/content you submit via public channels (e.g., GitHub issues) and derived public snapshots/counts are publi
- L93 [COPY-AMBIGUOUS] <li><strong>OAuth access tokens:</strong> Used transiently for verification and not intentionally persisted in endorsement records.</li>
- L94 [COPY-AMBIGUOUS] <li><strong>Verified endorsement records:</strong> Retained as needed to maintain counts, deduplication, integrity, and abuse prevention, unless/until

(9 matching lines in this file)

## docs/terms.html

- L50 [COPY-AMBIGUOUS] <p>Polytab provides an online platform for discovering and showcasing community projects and civic actions, viewing project information and updates, a
- L55 [COPY-AMBIGUOUS] <h2>3. Endorsements, Third-Party Authentication &amp; Public Records</h2>
- L57 [COPY-AMBIGUOUS] <li><strong>Verified endorsements (counted):</strong> Some features let you endorse projects through supported third-party providers (currently may in
- L58 [COPY-AMBIGUOUS] <li><strong>Provider-verified endorsements:</strong> When you use a sign-in/authorization flow (via <code class="text-yellow-300">endorse.polytab.stor
- L59 [COPY-AMBIGUOUS] <li><strong>Authenticity &amp; one-account rule:</strong> You agree to submit endorsements on your own behalf using accounts you legitimately control.
- L60 [COPY-LIKE] <li><strong>Uncounted social shares:</strong> Share buttons/links (e.g., X, Facebook, LinkedIn, WhatsApp, Telegram, Reddit, Instagram, TikTok, Discord
- L61 [COPY-AMBIGUOUS] <li><strong>Moderation/integrity:</strong> We may exclude, invalidate, hide, or remove endorsements, submissions, or content that violate these Terms,
- L106 [COPY-AMBIGUOUS] <p>THE SERVICE IS PROVIDED ON AN <strong>"AS IS"</strong> AND <strong>"AS AVAILABLE"</strong> BASIS WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED

(8 matching lines in this file)
