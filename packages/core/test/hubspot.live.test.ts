// Live HubSpot sync (pnpm test:live). Needs HUBSPOT_TOKEN and WAADA_HUBSPOT_DEAL_ID.
import { describe, expect, it } from "vitest";
import { getEnv } from "../src/config.ts";
import { crmFields, fetchHubSpotInteractions } from "../src/connectors/hubspot.ts";

describe.skipIf(!getEnv().hubspotToken || !process.env.WAADA_HUBSPOT_DEAL_ID)(
  "HubSpot connector (live)",
  () => {
    it("reads CRM fields and engagements", async () => {
      const dealId = process.env.WAADA_HUBSPOT_DEAL_ID as string;
      const fields = await crmFields("acme", { dealId });
      console.info("hubspot fields:", fields);
      expect(fields.dealname).toBeTruthy();
      const items = await fetchHubSpotInteractions("acme", { dealId });
      console.info(
        "hubspot engagements:",
        items.map((i) => i.sourceId),
      );
      expect(Array.isArray(items)).toBe(true);
    });
  },
);
