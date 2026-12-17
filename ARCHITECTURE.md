# Architecture

Waada is a TypeScript pnpm workspace. One core package holds all product
logic; the web app and the MCP server are thin surfaces over it. Stack
decisions and module contracts live in [AGENTS.md](AGENTS.md) §5–§6; this
file describes the built system.

```text
apps/web        TanStack Start app: landing, dashboard, account tabs,
                integrations, pipeline, settings (server functions)
packages/mcp    MCP stdio server: 7 tools over @waada/core
packages/core   @waada/core
  models        Zod schemas: Interaction, Commitment, Landmine, Brief, ...
  config/store  .env reading; JSON data in .waada/ (or Upstash Redis hosted)
  memory/       Hindsight client wrapper (only importer of the SDK)
  llm/          Vercel AI SDK providers, settings, structured extract
  ingest/       .eml, Slack export, transcript, audio parsers + pipeline
  connectors/   Slack / Gmail / HubSpot cores (web wiring on hold)
  agent/        ledger, landmines, brief, ask, report, baselines, compare
seed/           synthetic Acme (33 interactions) + Nova datasets, EXPECTED.md
apps/extension  Meet capture scaffold (on hold)
```

## Data flow

```text
exports (.eml / Slack .json / transcripts / audio / crm.json)
  -> parseFiles()          Interactions with stable sourceIds
  -> ingest()              dedupe via .waada/manifest.json
  -> memory.remember()     Hindsight retain, one bank per account,
                           real timestamps, document_id = sourceId
  -> agent                 targeted recalls + structured extraction
     commitmentLedger()    open / delivered / unclear, with evidence
     landmines()           resolved objections + do-not-reopen guidance
     brief()               ledger + landmines + stakeholders + recent change
     ask()                 high-budget recall, cited answer
     compare()             CRM-only vs summary-only vs Waada briefs
  -> surfaces              web tabs and MCP tools render the same results
```

Imported interactions and `crm.json` are also saved under `.waada/` so the
two baselines read exactly what the user imported, without Hindsight.

## Boundaries

- Only `packages/core/src/memory/` imports `@vectorize-io/hindsight-client`.
- Only `packages/core/src/llm/` imports `ai` / `@ai-sdk/*` / provider SDKs.
- Connector SDKs (`@slack/web-api`, `googleapis`, `@hubspot/api-client`) are
  loaded lazily inside their connector modules, so importing `@waada/core`
  stays light.
- Dates cross module boundaries as ISO-8601 UTC strings.
- Core throws `WaadaError` subclasses with user-safe messages; web, MCP, and
  API surfaces show the message, never a stack trace.
- Unit tests use fakes (`FakeMemory`, `FakeLLM`, injected connector clients)
  and never touch the network; live tests are `*.live.test.ts` only.

## LLM handling

Providers: Groq (default), OpenAI, Anthropic, Google, OpenRouter, Ollama.
Structured extraction validates against Zod schemas, retries once with a
repair prompt, then falls back to plain JSON parsing, and returns `null`
rather than throwing on malformed model output. Prompts are character-capped
and brief/compare LLM calls run sequentially so the flow fits free-tier
rate limits; 429s wait out `retry-after` (capped) before falling back to the
configured fallback model.

## Storage

Local: JSON files in `.waada/` (accounts, manifest, interactions, CRM
records, LLM settings, connector state), written atomically. Hosted
(Vercel): the same store API backed by Upstash Redis. Hindsight holds the
memory banks themselves, in Cloud or local Docker — only
`HINDSIGHT_BASE_URL` / `HINDSIGHT_API_KEY` change.

## Known limits

- No user auth in the MVP; the web app is a local/single-workspace tool and
  MCP is stdio only.
- Connector web wiring and Meet live capture are on hold; import is the
  supported ingestion path.
- Ledger judgement quality depends on the configured model; see
  [docs/decisions/llm/evals.md](docs/decisions/llm/evals.md).
