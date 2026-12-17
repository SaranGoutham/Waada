// Live Gmail sync (pnpm test:live). Needs GOOGLE_CREDENTIALS_PATH, a completed
// Gmail connect, and WAADA_GMAIL_DOMAIN.
import { describe, expect, it } from "vitest";
import { getEnv } from "../src/config.ts";
import { fetchGmailInteractions, gmailConnected } from "../src/connectors/gmail.ts";

describe.skipIf(!getEnv().googleCredentialsPath || !process.env.WAADA_GMAIL_DOMAIN)(
  "Gmail connector (live)",
  () => {
    it("fetches messages for the test domain", async () => {
      expect(await gmailConnected()).toBe(true);
      const items = await fetchGmailInteractions("acme", {
        domain: process.env.WAADA_GMAIL_DOMAIN as string,
      });
      console.info(
        "gmail messages:",
        items.map((i) => i.sourceId),
      );
      expect(Array.isArray(items)).toBe(true);
    });
  },
);
