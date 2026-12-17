// Live Slack sync (pnpm test:live). Needs SLACK_BOT_TOKEN and WAADA_SLACK_CHANNEL.
import { describe, expect, it } from "vitest";
import { getEnv } from "../src/config.ts";
import { fetchSlackInteractions } from "../src/connectors/slack.ts";

describe.skipIf(!getEnv().slackBotToken || !process.env.WAADA_SLACK_CHANNEL)(
  "Slack connector (live)",
  () => {
    it("fetches ended days from the test channel", async () => {
      const items = await fetchSlackInteractions("acme", {
        channel: process.env.WAADA_SLACK_CHANNEL as string,
      });
      console.info(
        "slack days:",
        items.map((i) => i.sourceId),
      );
      expect(Array.isArray(items)).toBe(true);
    });
  },
);
