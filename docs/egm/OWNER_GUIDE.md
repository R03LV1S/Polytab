# Owner Guide — How Polytab Gets Improved (you need zero computer skills)

**Your role in one sentence:** you say yes/no to plain-English proposals; the agent does every technical step and verifies it before anything goes live.

This guide explains the process the agent runs for you. It is borrowed from Google's open-source "Elephant-Goldfish Model" (EGM) workflow. You never need to run a command, install anything, or read code.

## The loop, and who does what

| Step | Who | What happens |
|---|---|---|
| 1. Idea | Agent | Spots an improvement or you mention one in plain words ("the site looks dated", "lock this down") |
| 2. Plan | Agent | Writes a short plain-English plan: what changes, what stays the same, what could go wrong, how it gets undone |
| 3. Fresh-eyes check | Agent | Re-reads the plan with "reviewer eyes" (only the plan + the code it mentions, no memory of writing it) to catch blind spots; writes a findings report |
| 4. **Your approval** | **You** | Says "approve plan #N?" — you reply yes / no / "change X". Nothing happens before your yes |
| 5. Build + verify | Agent | Implements, runs every automated check, verifies the live site, reports back with proof |
| 6. Paper trail | Agent | Saves the plan, the review, and the result in `docs/egm/` so anyone can audit what changed and why |

## Your only three jobs

1. **Approve or decline** proposals (a yes/no message, like the one you're reading now's follow-up).
2. **Answer plain questions** when the plan genuinely needs your taste or your money decision ("light or dark?", "spend your click on this?").
3. **Rarely, do a 10-second human task** the agent cannot do for you (for example: click "Like" once on the live site so the captcha test completes with a real human browser; or follow a click-by-click walkthrough to rotate a password-like key in the Cloudflare website). The agent will walk you through any of these click by click, one step per message.

## Words you might hear (plain meanings)

- **Spec / plan** — the written plan for a change, before any building.
- **Goldfish review** — the fresh-eyes re-read in step 3. Named after the idea that a small fish with no memory of the conversation sees what the author missed.
- **Drift report** — a check that the documentation still matches reality; catches old claims that went stale.
- **Gate** — an automatic check that must pass before anything is published (like a smoke alarm: it stops bad publishes, never blocks good ones silently).
- **Approve** — your yes. The only key that unlocks building.
- **Rollback** — the exact, pre-written way to undo a change if it misbehaves. Every change ships with one.

## Rules that never change (regardless of who approves what)

- No fake numbers, ever — counts stay zero until real activity exists.
- No home locations or coordinates of people, ever.
- No gambling, betting, or reward mechanics — support goes 100% to the verified project.
- Everything costs $0 to run (free tiers only, local-first).
- Every publish passes the automated gates; a failed gate means nothing publishes.
- Your approval comes before building. Always.

## Where the paper trail lives

`docs/egm/` in the repository — plans, reviews, drift reports, and this guide. You never need to open these; they exist so any future helper (or auditor) can see exactly what was decided and when.

## Optional, never required

The upstream EGM project offers slash-command versions of this loop inside some AI tools. The agent can install and configure those for you if you ever want them. They add nothing you need — the loop above runs without them.