# Slack connector setup

Waada reads one deal channel's history with a Slack bot token and stores one
interaction per UTC day, in the same shape as a Slack export import.

## Create the Slack app

1. Go to <https://api.slack.com/apps> and create an app **from scratch** in
   your workspace.
2. Under **OAuth & Permissions**, add these **Bot Token Scopes** (read-only):
   - `channels:history` — read public channel history
   - `channels:read` — resolve a channel name to its ID
   - `groups:history` — read private channel history (only if the deal
     channel is private)
   - `groups:read` — resolve private channel names
   - `users:read` — turn user IDs into real names
3. Install the app to the workspace and copy the **Bot User OAuth Token**
   (`xoxb-...`).
4. Invite the bot to the deal channel: `/invite @Waada` in that channel.

<!-- VERIFY: scope names against https://api.slack.com/scopes before publishing. -->

## Configure Waada

Add the token to `.env` in the repo root:

```bash
SLACK_BOT_TOKEN=xoxb-...
```

Sync in code (web UI wiring is on hold):

```ts
import { fetchSlackInteractions, ingest } from "@waada/core";
await ingest(await fetchSlackInteractions("acme", { channel: "deal-acme" }));
```

## Behaviour worth knowing

- Only days that have **fully ended (UTC)** are synced. Today's messages are
  picked up whole by tomorrow's sync, so a growing day is never half-stored.
- Bot messages and join/leave/topic events are skipped.
- The last sync time per account and channel is kept in
  `.waada/connectors/slack.json`; later syncs only fetch newer messages.
- Rate limits are retried by the Slack SDK, honouring `Retry-After`.
