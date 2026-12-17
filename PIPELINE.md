# Pipeline

The ingestion and recall pipeline, as built. The web app's Pipeline page
shows the same stages with live counts for the selected account.

| Stage | What happens | Where |
|---|---|---|
| Sources | File uploads today: `.eml`, Slack export `.json`, transcripts, audio, `crm.json`. Slack/Gmail/HubSpot connector cores exist; web wiring on hold. | `apps/web` Sources tab, `packages/core/src/connectors/` |
| Ingest | Parse to `Interaction`s with real dates, participants, and stable source IDs; dedupe via manifest; save imported copies for the baselines. | `packages/core/src/ingest/` |
| Memory | Hindsight retain into one bank per account, with mission, context, timestamp, and `document_id`. | `packages/core/src/memory/` |
| Agent | Targeted recalls + structured extraction: promise ledger, landmines, brief, ask, report, baselines, compare. Sequential, budget-capped LLM calls. | `packages/core/src/agent/` |
| Surfaces | Web tabs (Brief, Promises, Ask, Sources, Compare) and MCP stdio tools render the same core results. | `apps/web`, `packages/mcp` |

Failure handling: a bad file is reported in the import preview without
blocking the rest; a failing Compare leg shows its error in that column;
Hindsight and LLM failures surface as friendly messages, never stack traces.
