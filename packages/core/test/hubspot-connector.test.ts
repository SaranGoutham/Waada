import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  crmFields,
  fetchHubSpotInteractions,
  type HubSpotClientLike,
} from "../src/connectors/hubspot.ts";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "waada-hubspot-"));
  vi.stubEnv("WAADA_DATA_DIR", dir);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true, force: true });
});

function fakeClient(): HubSpotClientLike {
  const objects: Record<
    string,
    Record<string, { id: string; properties: Record<string, string> }>
  > = {
    notes: {
      "101": {
        id: "101",
        properties: {
          hs_note_body: "<p>Priya wants <b>annual billing</b> confirmed.</p>",
          hs_timestamp: "2026-08-14T10:00:00Z",
        },
      },
    },
    emails: {
      "102": {
        id: "102",
        properties: {
          hs_email_subject: "Security docs",
          hs_email_text: "We will send the SOC 2 report Friday.",
          hs_email_from_email: "alex@waada.example",
          hs_email_to_email: "david@acme.example",
          hs_timestamp: "2026-09-03T10:00:00Z",
        },
      },
    },
    calls: {
      "103": {
        id: "103",
        properties: {
          hs_call_title: "Pricing call",
          hs_call_body: "Monthly pricing pushed back; annual accepted.",
          hs_timestamp: "2026-08-12T10:00:00Z",
        },
      },
    },
    meetings: {},
  };
  return {
    crm: {
      deals: {
        basicApi: {
          getById: async (id) => ({
            id,
            properties: {
              dealname: "Acme Corp",
              dealstage: "qualifiedtobuy",
              pipeline: "default",
              amount: "86000",
              closedate: "2026-12-15T00:00:00Z",
              hubspot_owner_id: "77",
              hs_next_step: "Follow up next week",
            },
          }),
        },
        searchApi: {
          doSearch: async () => ({
            results: [{ id: "555", properties: { dealname: "Acme Corp" } }],
          }),
        },
      },
      pipelines: {
        pipelinesApi: {
          getAll: async () => ({
            results: [
              {
                id: "default",
                stages: [{ id: "qualifiedtobuy", label: "Qualified to Buy" }],
              },
            ],
          }),
        },
      },
      owners: {
        ownersApi: {
          getPage: async () => ({
            results: [
              { id: "77", firstName: "Alex", lastName: "Rivera", email: "alex@waada.example" },
            ],
          }),
        },
      },
      associations: {
        v4: {
          basicApi: {
            getPage: async (_from, _id, to) => ({
              results: Object.keys(objects[to] ?? {}).map((id) => ({ toObjectId: id })),
            }),
          },
        },
      },
      objects: Object.fromEntries(
        Object.entries(objects).map(([kind, byId]) => [
          kind,
          {
            basicApi: {
              getById: async (id: string) => byId[id] as never,
            },
          },
        ]),
      ),
    },
  };
}

describe("hubspot connector", () => {
  it("crmFields resolves stage and owner labels", async () => {
    const fields = await crmFields("acme", { dealId: "555", client: fakeClient() });
    expect(fields).toEqual({
      dealname: "Acme Corp",
      dealstage: "Qualified to Buy",
      amount: "86000",
      closedate: "2026-12-15T00:00:00Z",
      owner: "Alex Rivera",
      "next step": "Follow up next week",
    });
  });

  it("looks a deal up by exact name", async () => {
    const fields = await crmFields("acme", { dealName: "Acme Corp", client: fakeClient() });
    expect(fields.dealname).toBe("Acme Corp");
  });

  it("maps engagements to interactions, strips HTML, oldest first", async () => {
    const items = await fetchHubSpotInteractions("acme", {
      dealId: "555",
      client: fakeClient(),
      now: new Date("2026-09-10T00:00:00Z"),
    });
    expect(items.map((i) => i.sourceId)).toEqual(["hubspot:103", "hubspot:101", "hubspot:102"]);
    expect(items.map((i) => i.type)).toEqual(["call", "note", "email"]);
    expect(items[1]?.content).toContain("annual billing");
    expect(items[1]?.content).not.toContain("<p>");
    expect(items[2]?.participants).toEqual(["alex@waada.example", "david@acme.example"]);
    expect(items.every((i) => i.source === "hubspot")).toBe(true);
  });

  it("since filter skips older engagements", async () => {
    const items = await fetchHubSpotInteractions("acme", {
      dealId: "555",
      client: fakeClient(),
      since: "2026-09-01T00:00:00Z",
    });
    expect(items.map((i) => i.sourceId)).toEqual(["hubspot:102"]);
  });

  it("requires a deal identifier", async () => {
    await expect(crmFields("acme", { client: fakeClient() })).rejects.toThrow(/dealId/);
  });
});
