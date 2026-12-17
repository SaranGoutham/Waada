// HubSpot connector (M08c): deal CRM fields for the CRM-only baseline, plus
// logged notes/emails/calls/meetings as Interactions. Read-only private app.
import { getEnv, requireEnv } from "../config.ts";
import { ExternalServiceError, WaadaError } from "../errors.ts";
import { htmlToText } from "../ingest/eml.ts";
import { createLogger } from "../log.ts";
import type { Interaction } from "../models.ts";
import { getLastSync, setLastSync } from "./sync-state.ts";

const log = createLogger("hubspot");

type Props = Record<string, string | null | undefined>;
interface HubSpotObject {
  id: string;
  properties?: Props;
  createdAt?: string;
  updatedAt?: string;
}

/** Minimal surface used here; tests inject a fake. */
export interface HubSpotClientLike {
  crm: {
    deals: {
      basicApi: {
        getById(
          dealId: string,
          properties?: string[],
        ): Promise<HubSpotObject | { body: HubSpotObject }>;
      };
      searchApi: {
        doSearch(request: unknown): Promise<{
          results?: HubSpotObject[];
        }>;
      };
    };
    pipelines: {
      pipelinesApi: {
        getAll(objectType: string): Promise<{
          results?: Array<{
            id?: string;
            stages?: Array<{ id?: string; label?: string }>;
          }>;
        }>;
      };
    };
    owners: {
      ownersApi: {
        getPage(
          email?: string,
          after?: string,
          limit?: number,
        ): Promise<{
          results?: Array<{ id?: string; firstName?: string; lastName?: string; email?: string }>;
          paging?: { next?: { after?: string } };
        }>;
      };
    };
    associations: {
      v4: {
        basicApi: {
          getPage(
            objectType: string,
            objectId: string,
            toObjectType: string,
            after?: string,
            limit?: number,
          ): Promise<{
            results?: Array<{ toObjectId?: number | string }>;
            paging?: { next?: { after?: string } };
          }>;
        };
      };
    };
    objects: Record<
      string,
      {
        basicApi: {
          getById(
            id: string,
            properties?: string[],
          ): Promise<HubSpotObject | { body: HubSpotObject }>;
        };
      }
    >;
  };
}

export interface HubSpotOptions {
  dealId?: string;
  /** Exact deal name lookup when dealId is not known. */
  dealName?: string;
  since?: string;
  client?: HubSpotClientLike;
  now?: Date;
}

const DEAL_PROPERTIES = [
  "dealname",
  "dealstage",
  "pipeline",
  "amount",
  "closedate",
  "hubspot_owner_id",
  "hs_next_step",
];

const ENGAGEMENTS = [
  {
    objectType: "notes",
    type: "note" as const,
    title: "HubSpot note",
    properties: ["hs_note_body", "hs_timestamp", "hubspot_owner_id"],
    body: (p: Props) => p.hs_note_body ?? "",
  },
  {
    objectType: "emails",
    type: "email" as const,
    title: "HubSpot email",
    properties: [
      "hs_email_subject",
      "hs_email_text",
      "hs_email_html",
      "hs_email_from_email",
      "hs_email_to_email",
      "hs_timestamp",
    ],
    body: (p: Props) => p.hs_email_text ?? (p.hs_email_html ? htmlToText(p.hs_email_html) : ""),
  },
  {
    objectType: "calls",
    type: "call" as const,
    title: "HubSpot call",
    properties: ["hs_call_title", "hs_call_body", "hs_call_summary", "hs_timestamp"],
    body: (p: Props) => p.hs_call_body ?? p.hs_call_summary ?? "",
  },
  {
    objectType: "meetings",
    type: "meeting" as const,
    title: "HubSpot meeting",
    properties: ["hs_meeting_title", "hs_meeting_body", "hs_timestamp"],
    body: (p: Props) => p.hs_meeting_body ?? "",
  },
];

async function defaultClient(): Promise<HubSpotClientLike> {
  requireEnv("HUBSPOT_TOKEN");
  const { Client } = await import("@hubspot/api-client");
  // VERIFY: discovery wrappers return the response body; normalize() below
  // also accepts a { body } envelope in case a version changes that.
  return new Client({
    accessToken: getEnv().hubspotToken as string,
  }) as unknown as HubSpotClientLike;
}

function unwrap<T>(value: T | { body: T }): T {
  if (typeof value === "object" && value !== null && "body" in value) {
    return (value as { body: T }).body;
  }
  return value as T;
}

function friendly(error: unknown): ExternalServiceError {
  const status =
    typeof error === "object" && error !== null && "code" in error
      ? (error as { code?: number }).code
      : undefined;
  const hint =
    status === 401 || status === 403
      ? "Check HUBSPOT_TOKEN and the private app's read-only scopes (docs/connectors/hubspot.md)."
      : status === 404
        ? "Check the deal ID; HubSpot could not find it."
        : "Check HUBSPOT_TOKEN and the private app scopes, then try again.";
  return new ExternalServiceError(`HubSpot sync failed. ${hint}`, { cause: error });
}

async function resolveDealId(client: HubSpotClientLike, opts: HubSpotOptions): Promise<string> {
  if (opts.dealId?.trim()) return opts.dealId.trim();
  if (!opts.dealName?.trim()) {
    throw new WaadaError("HubSpot sync needs a dealId (or an exact dealName).");
  }
  const response = unwrap(
    await client.crm.deals.searchApi.doSearch({
      filterGroups: [
        {
          filters: [{ propertyName: "dealname", operator: "EQ", value: opts.dealName.trim() }],
        },
      ],
      properties: ["dealname"],
      limit: 2,
    }),
  );
  const results = response.results ?? [];
  const first = results[0];
  if (!first) throw new WaadaError(`No HubSpot deal named "${opts.dealName.trim()}".`);
  if (results.length > 1) {
    throw new WaadaError(
      `More than one HubSpot deal is named "${opts.dealName.trim()}". Pass the dealId instead.`,
    );
  }
  return first.id;
}

async function stageLabel(
  client: HubSpotClientLike,
  pipelineId: string | undefined,
  stageId: string | undefined,
): Promise<string> {
  if (!stageId) return "";
  try {
    const response = unwrap(await client.crm.pipelines.pipelinesApi.getAll("deals"));
    for (const pipeline of response.results ?? []) {
      if (pipelineId && pipeline.id !== pipelineId) continue;
      const stage = pipeline.stages?.find((s) => s.id === stageId);
      if (stage?.label) return stage.label;
    }
  } catch {
    log.warn("HubSpot pipeline lookup failed; keeping the stage ID");
  }
  return stageId;
}

async function ownerName(client: HubSpotClientLike, ownerId: string | undefined): Promise<string> {
  if (!ownerId) return "";
  let after: string | undefined;
  do {
    const response = unwrap(await client.crm.owners.ownersApi.getPage(undefined, after, 100));
    const owner = response.results?.find((o) => String(o.id) === String(ownerId));
    if (owner) {
      const name = [owner.firstName, owner.lastName].filter(Boolean).join(" ").trim();
      return name || owner.email || ownerId;
    }
    after = response.paging?.next?.after;
  } while (after);
  return ownerId;
}

/** CRM fields for the baseline: stage and owner resolved to human labels. */
export async function crmFields(
  _account: string,
  opts: HubSpotOptions,
): Promise<Record<string, string>> {
  const client = opts.client ?? (await defaultClient());
  try {
    const dealId = await resolveDealId(client, opts);
    const deal = unwrap(await client.crm.deals.basicApi.getById(dealId, DEAL_PROPERTIES));
    const p = deal.properties ?? {};
    return {
      dealname: p.dealname ?? "",
      dealstage: await stageLabel(client, p.pipeline ?? undefined, p.dealstage ?? undefined),
      amount: p.amount ?? "",
      closedate: p.closedate ?? "",
      owner: await ownerName(client, p.hubspot_owner_id ?? undefined),
      "next step": p.hs_next_step ?? "",
    };
  } catch (error) {
    if (error instanceof WaadaError) throw error;
    throw friendly(error);
  }
}

function engagementTitle(kind: (typeof ENGAGEMENTS)[number], p: Props): string {
  return (
    p.hs_email_subject?.trim() ||
    p.hs_call_title?.trim() ||
    p.hs_meeting_title?.trim() ||
    kind.title
  );
}

function engagementParticipants(p: Props): string[] {
  return [p.hs_email_from_email, p.hs_email_to_email]
    .map((value) => value?.trim() ?? "")
    .filter((value, index, all) => value !== "" && all.indexOf(value) === index);
}

/** Associated notes/emails/calls/meetings as Interactions, oldest first. */
export async function fetchHubSpotInteractions(
  account: string,
  opts: HubSpotOptions,
): Promise<Interaction[]> {
  const client = opts.client ?? (await defaultClient());
  const now = opts.now ?? new Date();
  let dealId: string;
  try {
    dealId = await resolveDealId(client, opts);
  } catch (error) {
    if (error instanceof WaadaError) throw error;
    throw friendly(error);
  }
  const syncKey = `${account}:${dealId}`;
  const since = opts.since ?? (await getLastSync("hubspot", syncKey));
  const sinceMs = since ? Date.parse(since) : Number.NaN;
  if (since && Number.isNaN(sinceMs)) {
    throw new WaadaError(`Invalid "since" date: ${since}. Use an ISO date-time.`);
  }

  const interactions: Interaction[] = [];
  try {
    for (const kind of ENGAGEMENTS) {
      const ids: string[] = [];
      let after: string | undefined;
      do {
        const page = unwrap(
          await client.crm.associations.v4.basicApi.getPage(
            "deals",
            dealId,
            kind.objectType,
            after,
            100,
          ),
        );
        for (const result of page.results ?? []) {
          if (result.toObjectId !== undefined) ids.push(String(result.toObjectId));
        }
        after = page.paging?.next?.after;
      } while (after);

      const objectsApi = client.crm.objects[kind.objectType];
      if (!objectsApi) continue;
      for (const id of ids) {
        const object = unwrap(await objectsApi.basicApi.getById(id, kind.properties));
        const p = object.properties ?? {};
        const rawDate = p.hs_timestamp ?? object.createdAt ?? "";
        const ms = Date.parse(rawDate);
        if (Number.isNaN(ms)) continue;
        if (!Number.isNaN(sinceMs) && ms <= sinceMs) continue;
        const body = kind.body(p).trim();
        const content = /<[a-z][\s\S]*>/i.test(body) ? htmlToText(body) : body;
        if (content === "") continue;
        interactions.push({
          account,
          sourceId: `hubspot:${id}`,
          type: kind.type,
          date: new Date(ms).toISOString(),
          title: engagementTitle(kind, p),
          participants: engagementParticipants(p),
          content,
          source: "hubspot",
        });
      }
    }
  } catch (error) {
    if (error instanceof WaadaError) throw error;
    throw friendly(error);
  }

  interactions.sort((a, b) => a.date.localeCompare(b.date));
  await setLastSync("hubspot", syncKey, now.toISOString());
  log.info("HubSpot sync fetched", { account, dealId, interactions: interactions.length });
  return interactions;
}

/** Contract name from AGENTS.md §6.7. */
export const fetchInteractions = fetchHubSpotInteractions;
