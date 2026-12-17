# Gmail connector setup

Waada pulls email threads with a prospect's domain from Gmail, read-only.
The RFC `Message-ID` is the interaction ID, so a Gmail sync and an `.eml`
import of the same email dedupe against each other.

## Create Google OAuth credentials

1. Open <https://console.cloud.google.com/> and create (or pick) a project.
2. Enable the **Gmail API** for the project.
3. Configure the **OAuth consent screen**:
   - User type: External.
   - Keep publishing status **Testing** and add your own Gmail address as a
     **test user**. Testing mode is enough for personal use; no Google
     verification is needed while only test users sign in.
4. Create an **OAuth client ID** of type **Web application** with this
   authorized redirect URI (adjust the port if your dev server differs):

   ```text
   http://localhost:3000/api/oauth/google/callback
   ```

5. Download the client JSON and point Waada at it:

   ```bash
   # .env
   GOOGLE_CREDENTIALS_PATH=/path/to/credentials.json
   ```

<!-- VERIFY: console steps against Google's current docs before publishing. -->

## Connect and sync

1. The web connect flow is on hold. In code, `gmailAuthUrl(redirectUri)`
   builds the Google consent URL (read-only scope
   `https://www.googleapis.com/auth/gmail.readonly` — Waada cannot send,
   delete, or modify mail) and `exchangeGmailCode(code, redirectUri)` stores
   the tokens from the callback.
2. Tokens are stored in `.waada/connectors/gmail.json` (gitignored) and
   refreshed automatically. They are never logged.
3. Sync a prospect domain in code:

   ```ts
   import { fetchGmailInteractions, ingest } from "@waada/core";
   await ingest(await fetchGmailInteractions("acme", { domain: "acme.com" }));
   ```

## Behaviour worth knowing

- The search is `(from:@domain OR to:@domain)`, bounded by the last sync for
  that account and domain (stored beside the tokens).
- Quoted reply chains are stripped, matching the `.eml` importer.
- If access is revoked in your Google account, reconnect by running the consent flow again.
