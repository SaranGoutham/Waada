# HubSpot connector setup

Waada reads a deal's CRM fields (for the CRM-only baseline) and its logged
notes, emails, calls and meetings, using a read-only private app token.

## Create a private app

1. In HubSpot, go to **Settings → Integrations → Private Apps** and create a
   private app (a developer test account works for trying this out:
   <https://developers.hubspot.com/>).
2. Add these **read-only** scopes:
   - `crm.objects.deals.read`
   - `crm.objects.notes.read`
   - `crm.objects.emails.read` <!-- VERIFY: engagement object scope names -->
   - `crm.objects.calls.read`
   - `crm.objects.meetings.read`
   - `crm.objects.owners.read`
   - `crm.schemas.deals.read` (pipeline stage labels)
3. Create the app and copy its access token.

<!-- VERIFY: scope names against HubSpot's private app docs before publishing. -->

## Configure Waada

```bash
# .env
HUBSPOT_TOKEN=pat-...
```

Sync engagements in code:

```ts
import { fetchHubSpotInteractions, ingest, crmFields } from "@waada/core";
await ingest(await fetchHubSpotInteractions("acme", { dealId: "123456" }));
const fields = await crmFields("acme", { dealId: "123456" });
```

A deal can also be found by exact name: `{ dealName: "Acme Corp" }`.

## CRM baseline

Add `"hubspot_deal_id": "123456"` to the account's imported `crm.json`. When
`HUBSPOT_TOKEN` is set, the Compare page's CRM-only baseline then uses live
HubSpot fields (stage and owner resolved to labels) instead of the file.

## Sample deal from the seed data

Create a deal named **Acme Corp**, amount **86000**, close date
**2026-12-15**, next step **Follow up next week**, then log a note, an email
and a call on it. That mirrors `seed/acme/crm.json`.

## Behaviour worth knowing

- Engagements become interactions with `sourceId = hubspot:<engagementId>`,
  HTML stripped to text, oldest first.
- The last sync time per account and deal is kept in
  `.waada/connectors/hubspot.json`.
