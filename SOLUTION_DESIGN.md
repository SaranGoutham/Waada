# Solution Design

## Problem

When a sales rep leaves, the CRM keeps fields — stage, amount, close date —
but the deal's working memory leaves with the person: promises made and
whether they were kept, objections already resolved, stakeholder dynamics,
and what changed when. The new owner restarts discovery, re-asks answered
questions, and can re-open settled topics.

## Design

- **Per-account memory, not per-rep.** Interactions are retained in a
  Hindsight bank per account, so continuity survives any single person's
  departure and accounts never bleed into each other.
- **Promise ledger as the lead surface.** Commitments are extracted with
  status (open / delivered / unclear), maker, recipient, dates, evidence,
  and source — the brief leads with what is still owed.
- **Landmines as explicit warnings.** Resolved objections are extracted with
  their resolution and guidance, so "don't re-open monthly pricing" is a
  first-class output, not a paragraph in a summary.
- **Change-aware recall.** Real timestamps on every interaction let temporal
  questions ("What changed since July?") work against history instead of a
  flattened summary.
- **Honest baselines.** Compare runs the same brief prompt over CRM fields
  only and over raw imported text, beside Waada, so the value of memory is
  measurable — including when the baseline wins
  ([evals](docs/decisions/llm/evals.md)).
- **Complement, not replacement.** Waada sits beside the CRM; `crm.json`
  (or HubSpot fields, when configured) feeds the CRM baseline.
- **Local-first data.** App data and keys live in `.waada/`; Hindsight can
  run locally in Docker. No account system in the MVP.

## Non-goals

Replacing the CRM, bulk outreach, call recording/dialing, and multi-user
permissions are out of scope. Live Meet capture and connector web wiring are
designed but on hold.
