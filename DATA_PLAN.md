# Data Plan

## Seed datasets

Synthetic, fictional data under `seed/` (example.com addresses only):

- **`seed/acme/`** — 33 interactions over 11 weeks: 14 emails, 8 call
  transcripts (2 without headers, exercising LLM metadata extraction), 11
  Slack channel-days, plus a thin `crm.json`. `EXPECTED.md` is the answer
  key: one open commitment (Sep 2 SOC 2 report), one delivered (pricing
  proposal), one unclear (onboarding lead), two landmines (monthly pricing,
  burned-by-previous-vendor), and the Q3 → Q4 go-live move.
- **`seed/nova/`** — 6 interactions with the same monthly-pricing pattern,
  for cross-deal reflection checks.

## Interaction shape

Every source becomes an `Interaction`: account slug, stable `sourceId`
(Message-ID, `slack:<channel>:<day>`, `file:<hash>`, `hubspot:<id>`,
`meet:<id>`), type, real UTC date, title, participants, content, and source
kind. The schema is defined once with Zod in
`packages/core/src/models.ts`.

## Storage

- Hindsight bank per account for recall/reflect.
- `.waada/manifest.json` for ingest dedupe.
- `.waada/interactions/<account>.json` and `.waada/crm/<account>.json` for
  the baselines, mirroring what the user imported.
- `.waada/llm.json` for provider settings and keys; connector tokens/state
  under `.waada/connectors/`. All gitignored; hosted deployments swap the
  JSON store for Upstash Redis behind the same API.

## Evaluation

`seed/acme/EXPECTED.md` grounds the live eval
(`packages/core/test/agent.eval.live.test.ts`) and the end-to-end live test.
Results, including failures, are recorded in
[docs/decisions/llm/evals.md](docs/decisions/llm/evals.md).
