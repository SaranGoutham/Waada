# Demo Script

## A. 60-second live flow (web app)

Preload: account "Acme Corp" with `seed/acme/` imported, Hindsight and LLM
configured, Brief tab open in a second tab as backup.

| Time | Say | Show |
|---|---|---|
| 0:00 | "Our best rep just quit. The CRM kept the stage and amount — everything else was in their head." | Dashboard, open Acme |
| 0:10 | "Waada imported their emails, Slack, and call transcripts into a memory bank for this account." | Sources tab, imported list |
| 0:20 | "The brief leads with what we still owe: the SOC 2 report promised Sep 2, still open." | Brief tab, Open promises |
| 0:35 | "And what not to say: monthly pricing was settled — annual billing, 8% discount. Don't re-open it." | Brief tab, Don't reopen |
| 0:45 | "Ask it what changed since July — go-live moved Q3 to Q4, with sources." | Ask tab, suggested question |
| 0:55 | "Same brief, pulled through MCP into an AI client. Memory that survives the handoff." | MCP client calling `brief` / `list_commitments` |

Optional if time: Compare tab — CRM-only vs summary-only vs Waada.

Rules: keep it conversational; if a live call is slow, say so and switch to
the preloaded tab; never claim measured results beyond
[docs/decisions/llm/evals.md](docs/decisions/llm/evals.md).

## B. 2–5 minute video outline

1. **Intro (30s)** — "Sales deals die when reps leave, because context lives
   in their heads. Waada gives every deal a memory that survives the
   handoff."
2. **Problem (30s)** — CRM fields vs the invisible loss: promises,
   objections, stakeholder dynamics.
3. **Live demo (2–3 min)** — import seed exports, Brief (open promise
   first, landmine), Promises ledger, Ask "What changed since July?",
   Compare baselines, then the same brief through MCP. Show one
   retain/recall call in `packages/core/src/memory/hindsight.ts`.
4. **Wrap (30s)** — "The CRM remembers fields. Waada remembers what
   happened, what you owe, and what not to say."
