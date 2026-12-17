# M10 Integration Report

Date: 2026-12-17

## Done

- MCP stdio server (`packages/mcp`): `list_accounts`, `brief`,
  `list_commitments`, `list_landmines`, `ask`, `compare`, `import_path`,
  with friendly error mapping and unit tests. Setup in `docs/mcp.md`.
- Connector cores for Slack, Gmail, and HubSpot in
  `packages/core/src/connectors/`, unit-tested with injected fakes, setup
  guides in `docs/connectors/`. **Web connect/sync wiring is held** and no
  live connector run has been done.
- Meet capture **held**: `apps/extension` is a scaffold with a caption
  dedupe helper and test; no entrypoints or capture route.
- Core audit fixes: `report()` implemented (brief + Hindsight reflect),
  OpenRouter OAuth-obtained keys accepted, audio transcription defaults
  derived from the configured provider/key. A deeper audit then fixed:
  data-path traversal into `llm.json`, concurrent-ingest serialisation and
  partial-failure reporting, stakeholder head-truncation, Unicode-safe
  commitment merging, ask citations matching included excerpts, friendly
  error passthrough, credential redaction gaps, extract fallback on
  malformed output, Redis invalid-data rejection, and parser guards.
  Remaining audit notes (prompt budget caps on very large accounts, Slack
  channel collisions on basename-only uploads, transcript front-matter
  merging, memory bank cache invalidation) are listed as known limits.
- UI/UX audit fixes across `apps/web`: loading/error/empty states, slug
  validation, contrast and focus fixes, real import drag-and-drop, dialog
  keyboard handling, removal of a discarded token field and dead buttons,
  honest labels for planned connections, mobile stacking.
- Docs rewritten for the TypeScript system: README, SETUP, ARCHITECTURE,
  WORKFLOW, PIPELINE, SOLUTION_DESIGN, DATA_PLAN, PROBLEM_STATEMENT,
  DEMO_SCRIPT. Eval limits are stated honestly.
- Live e2e test now seeds `crm/acme.json` into its temp data dir and asserts
  the CRM compare column is real content, not an error string.

## Verification

- `npx pnpm@12.6.0 check` — pass (2 Biome warnings for `!important` in the
  reduced-motion CSS rule).
- `npx pnpm@12.6.0 test` — 221 unit tests pass (core 201, MCP 11, web 8,
  extension 1). No network in unit tests.
- `npx pnpm@12.6.0 --filter web build` — production build pass.
- Dev-server smoke: landing, dashboard, integrations, pipeline, settings,
  and account tabs return 200; empty-account brief redirects to import.
- MCP stdio smoke: initialize + tools/list returns all 7 tools.

## Not verified

- Live e2e (`pnpm test:live`) not run: no Hindsight or LLM credentials in
  this environment. Connector live tests skip without credentials.
- Fresh-clone setup timing not measured; SETUP steps were followed only as
  far as install, check, test, build, and dev smoke.
- MCP client config snippets in `docs/mcp.md` need checking against current
  client documentation.
- Connector scope names and API response shapes carry `// VERIFY:` notes in
  code and docs until a live run confirms them.
- Visual UI check was via dev-server responses and code audit, not
  screenshots.
