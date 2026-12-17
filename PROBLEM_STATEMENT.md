# Problem Statement

Replacing a sales rep is expensive, but the larger loss is invisible:
objections overcome, promises made, stakeholder dynamics, and the prospect's
own words live in the departing rep's head, not in CRM fields. New owners
restart discovery, re-raise resolved objections, drop open commitments, and
deals stall.

Existing categories each cover part of this — AI-native CRMs, handoff
documents, meeting intelligence, CRM-native activity capture, conversation
intelligence (see [MARKET_ANALYSIS.md](MARKET_ANALYSIS.md)). In the public
sources checked, promise-status tracking over time, explicit
"resolved — don't re-open" warnings, and change-aware recall were not found
as advertised features. That is a limited-search finding, not proof that no
product does them.

Waada's target: a new owner imports the departed rep's exports and, within a
minute, sees a brief that leads with open commitments and landmines, stored
in and recalled from per-account memory. On the seed data that means the
open Sep 2 SOC 2 commitment first, the monthly-pricing landmine present,
and "What changed since July?" answered with the Q3 → Q4 move.

Measured status is recorded honestly in
[docs/decisions/llm/evals.md](docs/decisions/llm/evals.md): ask and
landmines pass in live runs; ledger judgement on free-tier models does not
yet reliably meet the target, and one recorded run had the summary-only
baseline scoring higher than Waada. The "questions re-asked" figure used in
early material is a design target, not a measured result.
