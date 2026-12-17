# Progress Board

Maintained by the project owner. All work happens on branch `dev`. Plain-language history: [orchestration/LOG.md](orchestration/LOG.md). Status values: `not started` · `planning` · `in progress` · `blocked` · `review` · `done`.

| Module | Worker | Status | Plan | Note (one line, latest first) | Updated |
|---|---|---|---|---|---|
| M00 Foundation | Claude Code | done | [plan](superpowers/plans/2026-09-27-m00-foundation.md) | done; report docs/reports/m00-foundation.md. Human: install pnpm 12 globally (corepack on Node 22.15 fails) | 2026-09-27 |
| M01 Memory | Claude Code | review | [plan](superpowers/plans/2026-09-27-m01-memory.md) | Memory over Hindsight 0.10.1 done; 19 unit + 2 live tests (Hindsight Cloud) pass; [report](reports/m01-memory.md) | 2026-09-27 |
| M02 LLM core | Codex | review | [plan](superpowers/plans/2026-09-27-m02-llm-core.md) | cards 006/011/013: fallback gpt-oss-20b; extract repairs invalid-JSON 400s + falls back; plain daily-limit message; budget 2.5 chars/token (7b1cdbf) | 2026-09-28 |
| M02b LLM sign-in | — | not started | — | paused; ChatGPT deferred (ADR 0001); OpenRouter OAuth not implemented (core accepts an OAuth-obtained key if saved) | 2026-12-17 |
| M03 Ingest | OpenCode | review | [plan](superpowers/plans/2026-09-27-m03-ingest.md) | card 009 + master fix: saves imported interactions and crm.json; Slack channel names; transcript metadata works live (required-nullable schema, year inferred) | 2026-09-28 |
| M04 Synthetic data | OpenCode | review | [plan](superpowers/plans/2026-09-27-m04-synthetic-data.md) | 33 Acme + 6 Nova interactions done, verified; [report](reports/m04-synthetic-data.md); needs human data review | 2026-09-27 |
| M05 Agent core | — | review | [plan](superpowers/plans/2026-09-27-m05-agent-core.md) | report() implemented over brief + reflect; live eval still mixed (evals.md): ask/landmines pass, ledger judgement is the weak point | 2026-12-17 |
| M06 Web app | — | review | [plan](superpowers/plans/2026-09-27-m06-web-app.md) | UI/UX audit fixes: loading/error/empty states, contrast, import drag-and-drop, dialog keyboard handling, honest labels; production build green | 2026-12-17 |
| M07 MCP server | — | done | — | stdio server, 7 tools, unit tests, docs/mcp.md; stdio smoke verified, live brief needs Hindsight/LLM data | 2026-12-17 |
| M08a Slack connector | — | blocked | — | held: core implemented and unit-tested, web wiring and live verification not started | 2026-12-17 |
| M08b Gmail connector | — | blocked | — | held: core implemented and unit-tested, web OAuth wiring and live verification not started | 2026-12-17 |
| M08c HubSpot connector | — | blocked | — | held: core implemented and unit-tested, web wiring and live verification not started | 2026-12-17 |
| M09 Live capture | — | not started | — | held: extension scaffold and caption helper only, no entrypoints or capture route | 2026-12-17 |
| M10 Integration & docs | — | review | — | README/SETUP/ARCHITECTURE and supporting docs rewritten for the TypeScript system; e2e CRM seeding fixed; live e2e and fresh-clone timing not run (no credentials) | 2026-12-17 |
