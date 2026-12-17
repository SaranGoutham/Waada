# Setup

Fresh clone to a working brief: install, point Waada at Hindsight, add one
LLM key, import the seed data. Target: under 30 minutes.

## Prerequisites

- Node.js 22 or newer
- pnpm (`corepack enable`, or install pnpm 12)
- A Hindsight endpoint: [Hindsight Cloud](https://hindsight.vectorize.io/)
  or a local Hindsight in Docker
- One LLM API key. Groq is the default; OpenAI, Anthropic, Google,
  OpenRouter, and local Ollama are also supported by the core, with Groq
  exposed in Settings today.

## Install

```bash
git clone https://github.com/SaranGoutham/Waada.git
cd Waada
pnpm install
cp .env.example .env
```

## Configure Hindsight

In `.env`:

```bash
# Hindsight Cloud URL from the dashboard, or http://localhost:8888 for local Docker
HINDSIGHT_BASE_URL=
# Cloud API key; leave empty for a local install without auth
HINDSIGHT_API_KEY=
```

## Configure the LLM

Either set `GROQ_API_KEY` in `.env`, or start the app and paste the key in
**Settings → LLM** (stored in `.waada/llm.json`, gitignored; a Settings key
wins over the env fallback). Default model `openai/gpt-oss-120b`, fallback
`openai/gpt-oss-20b`.

## Run

```bash
pnpm --filter web dev
```

Open <http://localhost:3000>, choose **Open dashboard**, create an account
(e.g. "Acme Corp"), and on the **Sources** tab import the files under
`seed/acme/` (emails, `slack/deal-acme/*.json`, transcripts, and `crm.json`).
Then open **Brief**, **Promises**, **Ask** ("What changed since July?"), and
**Compare**.

Production build:

```bash
pnpm --filter web build
```

## MCP server

```bash
node packages/mcp/src/index.ts
```

Client configuration for Claude Code, Claude Desktop, Codex, and OpenCode:
[docs/mcp.md](docs/mcp.md).

## Connectors (on hold)

Slack, Gmail, and HubSpot connector cores exist with setup guides —
[Slack](docs/connectors/slack.md), [Gmail](docs/connectors/gmail.md),
[HubSpot](docs/connectors/hubspot.md) — but web connect/sync wiring is on
hold. File import is the supported path.

## Data and secrets

- `.env` holds Hindsight and optional connector secrets. Never commit it.
- `.waada/` (gitignored) holds local app data: accounts, dedupe manifest,
  imported interactions, LLM settings/keys, connector sync state.
- The hosted deployment can use Upstash Redis instead of `.waada/` files
  (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`).

## Tests

```bash
pnpm check       # Biome + typecheck for every package
pnpm test        # unit tests, no network
pnpm test:live   # live tests; need real Hindsight/LLM/connector credentials
```

Live tests skip themselves when their credentials are absent. The end-to-end
live test ingests `seed/acme` into a throwaway bank and checks the brief,
ask, and compare against `seed/acme/EXPECTED.md`.
