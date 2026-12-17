# Waada (वादा)

> *Waada* — Hindi for "promise." **When a sales rep leaves, the deal's memory
> shouldn't leave with them. Every promise remembered, every handoff seamless.**

Waada is a **deal-continuity agent**. A departed rep's exported emails, Slack
channel history, and call transcripts are stored in a **per-account
[Hindsight](https://github.com/vectorize-io/hindsight) memory bank**. The new
owner opens the web app and gets a brief that leads with **open commitments**
(the promise ledger) and **landmines** — resolved objections that must not be
re-opened — plus an Ask page that answers questions from the account history
with citations, including temporal ones like "What changed since July?"

Summaries tell you what happened. Waada tells you what you owe — and what not
to say. It complements a CRM instead of replacing it: the Compare page shows
the CRM-only view, a plain-summary view, and Waada's memory-based brief side
by side, so the difference is visible rather than claimed.

## Quickstart

Prerequisites: Node.js 22+, pnpm, a Hindsight endpoint (Cloud or local), and
one LLM key (Groq by default). Full steps: [SETUP.md](SETUP.md).

```bash
pnpm install
cp .env.example .env   # set HINDSIGHT_BASE_URL (+ HINDSIGHT_API_KEY for Cloud)
pnpm --filter web dev  # http://localhost:3000
```

Then: create an account, import the departed rep's exports on the Sources tab
(`seed/acme/` is a synthetic 33-interaction dataset to try), and open the
Brief. Add your Groq key in Settings → LLM, or set `GROQ_API_KEY` in `.env`.

## How Hindsight memory is used

One bank per account (`waada-<account-slug>`), created with a mission that
tells Hindsight to track promises, objections and resolutions, stakeholder
roles, and change over time
([`packages/core/src/memory/hindsight.ts`](packages/core/src/memory/hindsight.ts)).

- **Retain** — every imported interaction (email, Slack day, transcript,
  audio) is retained with its real timestamp, a `type — title` context, and a
  stable `document_id` (the email Message-ID, `slack:<channel>:<day>`, …), so
  re-imports dedupe instead of duplicating
  ([`packages/core/src/ingest/pipeline.ts`](packages/core/src/ingest/pipeline.ts)).
- **Recall** — the promise ledger and landmine extraction run targeted
  recalls ("promises our team made…", "objections raised and how they were
  resolved…") and extract structured, evidence-cited items from the hits
  ([`packages/core/src/agent/ledger.ts`](packages/core/src/agent/ledger.ts),
  [`landmines.ts`](packages/core/src/agent/landmines.ts)). Ask recalls at high
  budget and answers only from the recalled excerpts, with citations
  ([`ask.ts`](packages/core/src/agent/ask.ts)).
- **Temporal queries** — because interactions keep their real dates,
  "What changed since July?" can surface the Q3 → Q4 go-live move from the
  seed data instead of flattening history into one summary.
- **Reflect** — `report()` appends Hindsight's consolidated "learned
  patterns" for the account to the brief
  ([`report.ts`](packages/core/src/agent/report.ts)).

Only `packages/core/src/memory/` talks to the Hindsight SDK; everything else
uses the `Memory` contract in [AGENTS.md](AGENTS.md) §6.

## Surfaces

- **Web app** (`apps/web`, TanStack Start): landing page, account dashboard,
  Brief / Promises / Ask / Sources / Compare tabs, Integrations, Pipeline,
  Settings → LLM.
- **MCP server** (`packages/mcp`, stdio): `list_accounts`, `brief`,
  `list_commitments`, `list_landmines`, `ask`, `compare`, `import_path` for
  MCP clients. Setup: [docs/mcp.md](docs/mcp.md).
- **Core** (`packages/core`, `@waada/core`): models, config/store, memory,
  LLM, ingest parsers, connectors, and the agent functions both surfaces use.

## Status, honestly

The import → brief → ask → compare loop works end to end. Live evaluation on
the seed data ([docs/decisions/llm/evals.md](docs/decisions/llm/evals.md)) is
mixed: ask and landmines pass, while ledger judgement on a free-tier model
is still the weak point, and in one recorded run the summary-only baseline
scored higher than Waada. That is reported, not hidden.

Connector cores for Slack, Gmail, and HubSpot exist in
`packages/core/src/connectors/` with setup guides in
[docs/connectors/](docs/connectors/), but their web connect/sync wiring is
**on hold**; file import is the supported path today. Live Meet capture is
also on hold. See [docs/PROGRESS.md](docs/PROGRESS.md).

## Docs

- [SETUP.md](SETUP.md) — install, Hindsight, LLM, run, test
- [ARCHITECTURE.md](ARCHITECTURE.md) — how the pieces fit
- [DEMO_SCRIPT.md](DEMO_SCRIPT.md) — 60-second demo flow
- [AGENTS.md](AGENTS.md) — stack decisions and module contracts
- [MARKET_ANALYSIS.md](MARKET_ANALYSIS.md) — positioning and honest risks

## License

MIT
