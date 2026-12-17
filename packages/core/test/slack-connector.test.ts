import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { fetchSlackInteractions, type SlackClientLike } from "../src/connectors/slack.ts";
import { readJson } from "../src/store.ts";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "waada-slack-"));
  vi.stubEnv("WAADA_DATA_DIR", dir);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true, force: true });
});

const ts = (iso: string) => String(Date.parse(iso) / 1000);

function fakeClient(): SlackClientLike & { historyCalls: unknown[]; userCalls: string[] } {
  const historyCalls: unknown[] = [];
  const userCalls: string[] = [];
  return {
    historyCalls,
    userCalls,
    conversations: {
      list: async () => ({
        channels: [{ id: "C123", name: "deal-acme" }],
        response_metadata: { next_cursor: "" },
      }),
      history: async (args) => {
        historyCalls.push(args);
        if (!args.cursor) {
          return {
            has_more: true,
            response_metadata: { next_cursor: "page2" },
            messages: [
              { user: "U1", text: "Legal approved the DPA", ts: ts("2026-09-02T10:00:00Z") },
              {
                user: "U2",
                text: "joined",
                ts: ts("2026-09-02T10:01:00Z"),
                subtype: "channel_join",
              },
              { user: "U9", text: "bot noise", ts: ts("2026-09-02T10:02:00Z"), bot_id: "B1" },
            ],
          };
        }
        return {
          has_more: false,
          messages: [
            { user: "U2", text: "SOC 2 still pending", ts: ts("2026-09-02T11:00:00Z") },
            { user: "U1", text: "Earlier day", ts: ts("2026-09-01T09:00:00Z") },
            { user: "U1", text: "Today, not ended", ts: ts("2026-09-03T08:00:00Z") },
          ],
        };
      },
    },
    users: {
      info: async ({ user }) => {
        userCalls.push(user);
        return { user: { real_name: user === "U1" ? "Alex Rivera" : "Bhavana Iyer" } };
      },
    },
  };
}

describe("slack connector", () => {
  it("paginates, resolves names, groups by ended UTC day and stores sync state", async () => {
    const client = fakeClient();
    const items = await fetchSlackInteractions("acme", {
      channel: "#deal-acme",
      client,
      now: new Date("2026-09-03T12:00:00Z"),
    });
    expect(client.historyCalls).toHaveLength(2);
    expect(items.map((i) => i.sourceId)).toEqual([
      "slack:deal-acme:2026-09-01",
      "slack:deal-acme:2026-09-02",
    ]);
    expect(items[1]?.participants).toEqual(["Alex Rivera", "Bhavana Iyer"]);
    expect(items[1]?.content).toContain("10:00 Alex Rivera: Legal approved the DPA");
    expect(items[1]?.content).not.toContain("bot noise");
    expect(items[1]?.source).toBe("slack_api");
    // Name cache: U1 appears on three kept messages, looked up once.
    expect(client.userCalls.filter((u) => u === "U1")).toHaveLength(1);
    const state = await readJson("connectors/slack.json", z.record(z.string(), z.string()), {});
    expect(state["acme:deal-acme"]).toBe("2026-09-03T00:00:00.000Z");
  });

  it("defaults since to the stored sync marker and filters older messages", async () => {
    const client = fakeClient();
    await fetchSlackInteractions("acme", {
      channel: "deal-acme",
      client,
      now: new Date("2026-09-03T12:00:00Z"),
    });
    const second = await fetchSlackInteractions("acme", {
      channel: "deal-acme",
      client,
      now: new Date("2026-09-04T12:00:00Z"),
    });
    // Marker was Sep 3 00:00; only the Sep 3 message is newer and its day has ended.
    expect(second.map((i) => i.sourceId)).toEqual(["slack:deal-acme:2026-09-03"]);
    const oldestArgs = client.historyCalls.at(-2) as { oldest?: string };
    expect(oldestArgs.oldest).toBe(ts("2026-09-03T00:00:00Z"));
  });

  it("fails friendly when the channel is not found", async () => {
    const client = fakeClient();
    client.conversations.list = async () => ({ channels: [] });
    await expect(fetchSlackInteractions("acme", { channel: "nope", client })).rejects.toThrow(
      /Invite the Waada bot/,
    );
  });

  it("maps not_in_channel to an invite hint without a stack trace", async () => {
    const client = fakeClient();
    client.conversations.history = async () => {
      throw Object.assign(new Error("slack error"), { data: { error: "not_in_channel" } });
    };
    await expect(fetchSlackInteractions("acme", { channel: "deal-acme", client })).rejects.toThrow(
      /Invite the Waada bot to #deal-acme/,
    );
  });
});
