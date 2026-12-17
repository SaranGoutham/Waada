// Gmail connector (M08b): read-only OAuth, pull threads with a prospect's
// domain into Interactions. Message-ID is the sourceId, so a Gmail sync and
// an .eml import of the same email dedupe against each other.
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { getEnv, requireEnv } from "../config.ts";
import { ConfigError, ExternalServiceError, WaadaError } from "../errors.ts";
import { htmlToText, stripQuotedReplies } from "../ingest/eml.ts";
import { createLogger } from "../log.ts";
import type { Interaction } from "../models.ts";
import { readJson, writeJson } from "../store.ts";

const log = createLogger("gmail");

export const GMAIL_READONLY_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
const STATE_FILE = "connectors/gmail.json";

const GmailState = z.object({
  tokens: z
    .object({
      access_token: z.string().optional(),
      refresh_token: z.string().optional(),
      scope: z.string().optional(),
      token_type: z.string().optional(),
      expiry_date: z.number().optional(),
    })
    .optional(),
  sync: z.record(z.string(), z.string()).default({}),
});
type GmailState = z.infer<typeof GmailState>;
export type GmailTokens = NonNullable<GmailState["tokens"]>;

export interface GmailAuthLike {
  generateAuthUrl(opts: { access_type: string; scope: string[]; prompt?: string }): string;
  getToken(code: string): Promise<{ tokens: GmailTokens }>;
  setCredentials(tokens: GmailTokens): void;
  getAccessToken(): Promise<{ token?: string | null }>;
  credentials: GmailTokens;
  on?(event: "tokens", listener: (tokens: GmailTokens) => void): void;
}

interface GmailHeader {
  name?: string | null;
  value?: string | null;
}
interface GmailPart {
  mimeType?: string | null;
  headers?: GmailHeader[] | null;
  body?: { data?: string | null } | null;
  parts?: GmailPart[] | null;
}
export interface GmailMessageLike {
  id?: string | null;
  internalDate?: string | null;
  payload?: GmailPart | null;
}

export interface GmailClientLike {
  users: {
    messages: {
      list(args: { userId: string; q: string; maxResults: number; pageToken?: string }): Promise<{
        data: {
          messages?: Array<{ id?: string | null }> | null;
          nextPageToken?: string | null;
        };
      }>;
      get(args: { userId: string; id: string; format: string }): Promise<{
        data: GmailMessageLike;
      }>;
    };
  };
}

export interface GmailFetchOptions {
  domain: string;
  since?: string;
  maxResults?: number;
  /** Test seams. Production builds both from GOOGLE_CREDENTIALS_PATH + stored tokens. */
  client?: GmailClientLike;
  auth?: GmailAuthLike;
  now?: Date;
}

const ClientCredentials = z.object({
  client_id: z.string().min(1),
  client_secret: z.string().min(1),
  redirect_uris: z.array(z.string()).optional(),
});
const CredentialsFile = z.union([
  z.object({ web: ClientCredentials }),
  z.object({ installed: ClientCredentials }),
]);

async function readCredentials(): Promise<z.infer<typeof ClientCredentials>> {
  requireEnv("GOOGLE_CREDENTIALS_PATH");
  const path = getEnv().googleCredentialsPath as string;
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch {
    throw new ConfigError(
      `Google credentials file not found at ${path}. See docs/connectors/gmail.md.`,
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new ConfigError(
      "Google credentials file is not valid JSON. Download it again from Google Cloud.",
    );
  }
  const result = CredentialsFile.safeParse(parsed);
  if (!result.success) {
    throw new ConfigError(
      "Google credentials file has an unexpected shape. Use the OAuth client JSON from Google Cloud (docs/connectors/gmail.md).",
    );
  }
  return "web" in result.data ? result.data.web : result.data.installed;
}

/** OAuth2 client for the web connect flow and for sync. Tokens are never logged. */
export async function createGmailOAuthClient(redirectUri: string): Promise<GmailAuthLike> {
  const credentials = await readCredentials();
  const { google } = await import("googleapis");
  const client = new google.auth.OAuth2(
    credentials.client_id,
    credentials.client_secret,
    redirectUri,
  );
  return client as unknown as GmailAuthLike;
}

export async function gmailAuthUrl(redirectUri: string): Promise<string> {
  const auth = await createGmailOAuthClient(redirectUri);
  return auth.generateAuthUrl({
    access_type: "offline",
    scope: [GMAIL_READONLY_SCOPE],
    // Force a refresh token on reconnect; Google only issues one on first consent otherwise.
    prompt: "consent",
  });
}

async function loadState(): Promise<GmailState> {
  return readJson(STATE_FILE, GmailState, { sync: {} });
}

async function saveTokens(tokens: GmailTokens): Promise<void> {
  const state = await loadState();
  await writeJson(STATE_FILE, {
    ...state,
    tokens: { ...state.tokens, ...tokens },
  });
}

/** Exchanges the OAuth callback code and stores tokens under .waada/ (gitignored). */
export async function exchangeGmailCode(
  code: string,
  redirectUri: string,
  deps?: { auth?: GmailAuthLike },
): Promise<void> {
  const auth = deps?.auth ?? (await createGmailOAuthClient(redirectUri));
  let tokens: GmailTokens;
  try {
    tokens = (await auth.getToken(code)).tokens;
  } catch (error) {
    throw new ExternalServiceError(
      "Google sign-in could not be completed. Try connecting Gmail again.",
      { cause: error },
    );
  }
  if (!tokens.refresh_token && !tokens.access_token) {
    throw new ExternalServiceError("Google did not return Gmail tokens. Try connecting again.");
  }
  await saveTokens(tokens);
  log.info("Gmail connected");
}

export async function gmailConnected(): Promise<boolean> {
  const state = await loadState();
  return Boolean(state.tokens?.refresh_token || state.tokens?.access_token);
}

/** Search query for a prospect domain, optionally bounded by the last sync. */
export function gmailQuery(domain: string, since?: string): string {
  const clean = domain.trim().toLowerCase().replace(/^@/, "");
  let query = `(from:@${clean} OR to:@${clean})`;
  if (since) {
    const ms = Date.parse(since);
    if (!Number.isNaN(ms)) query += ` after:${Math.floor(ms / 1000)}`;
  }
  return query;
}

function header(part: GmailPart | null | undefined, name: string): string {
  const found = part?.headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase());
  return found?.value?.trim() ?? "";
}

function displayNames(value: string): string[] {
  if (value.trim() === "") return [];
  // Split on commas that are not inside quotes; good enough for display names.
  return value
    .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
    .map((entry) => {
      const trimmed = entry.trim().replace(/^"|"$/g, "");
      const angle = trimmed.indexOf("<");
      const name = angle > 0 ? trimmed.slice(0, angle).trim().replace(/^"|"$/g, "") : "";
      const email =
        angle >= 0
          ? trimmed
              .slice(angle + 1)
              .replace(/>.*$/, "")
              .trim()
          : trimmed;
      return name || email;
    })
    .filter((name) => name !== "");
}

function decodeBody(data: string): string {
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
}

function bodyText(part: GmailPart | null | undefined): string {
  if (!part) return "";
  const plain: string[] = [];
  const html: string[] = [];
  const walk = (node: GmailPart): void => {
    const data = node.body?.data;
    if (data && node.mimeType === "text/plain") plain.push(decodeBody(data));
    else if (data && node.mimeType === "text/html") html.push(decodeBody(data));
    for (const child of node.parts ?? []) walk(child);
  };
  walk(part);
  const text = plain.join("\n").trim();
  return text !== "" ? text : html.length > 0 ? htmlToText(html.join("\n")) : "";
}

/** Maps one Gmail message to an Interaction, exactly like the .eml parser. */
export function gmailMessageToInteraction(
  account: string,
  message: GmailMessageLike,
): Interaction | null {
  const payload = message.payload ?? undefined;
  const dateHeader = header(payload, "Date");
  const headerMs = dateHeader ? Date.parse(dateHeader) : Number.NaN;
  const internalMs = message.internalDate ? Number(message.internalDate) : Number.NaN;
  const ms = !Number.isNaN(headerMs) ? headerMs : internalMs;
  if (Number.isNaN(ms)) return null;
  const messageId = header(payload, "Message-ID");
  const participants: string[] = [];
  for (const value of [header(payload, "From"), header(payload, "To"), header(payload, "Cc")]) {
    for (const name of displayNames(value)) {
      if (!participants.includes(name)) participants.push(name);
    }
  }
  return {
    account,
    sourceId: messageId !== "" ? messageId : `gmail:${message.id ?? "unknown"}`,
    type: "email",
    date: new Date(ms).toISOString(),
    title: header(payload, "Subject") || "(no subject)",
    participants,
    content: stripQuotedReplies(bodyText(payload)),
    source: "gmail",
  };
}

async function defaultClient(auth: GmailAuthLike): Promise<GmailClientLike> {
  const { google } = await import("googleapis");
  return google.gmail({ version: "v1", auth: auth as never }) as unknown as GmailClientLike;
}

async function authorizedClient(
  opts: GmailFetchOptions,
): Promise<{ client: GmailClientLike; auth?: GmailAuthLike }> {
  if (opts.client) return { client: opts.client, auth: opts.auth };
  const state = await loadState();
  if (!state.tokens?.refresh_token && !state.tokens?.access_token) {
    throw new WaadaError(
      "Gmail is not connected yet. Run the Gmail consent flow first (docs/connectors/gmail.md).",
    );
  }
  // Redirect URI is only needed for the consent flow, not for refresh.
  const auth = opts.auth ?? (await createGmailOAuthClient("http://localhost"));
  auth.setCredentials(state.tokens);
  auth.on?.("tokens", (tokens) => {
    void saveTokens(tokens).catch(() => log.warn("Could not save refreshed Gmail tokens"));
  });
  try {
    // Triggers a refresh when the access token has expired.
    await auth.getAccessToken();
  } catch (error) {
    throw new ExternalServiceError(
      "Gmail access expired or was revoked. Reconnect Gmail (docs/connectors/gmail.md).",
      { cause: error },
    );
  }
  if (auth.credentials && Object.keys(auth.credentials).length > 0) {
    await saveTokens(auth.credentials);
  }
  return { client: await defaultClient(auth), auth };
}

/** Pulls messages to/from the prospect domain, oldest first. */
export async function fetchGmailInteractions(
  account: string,
  opts: GmailFetchOptions,
): Promise<Interaction[]> {
  const domain = opts.domain?.trim().toLowerCase().replace(/^@/, "") ?? "";
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
    throw new WaadaError(`"${opts.domain}" does not look like an email domain, e.g. acme.com.`);
  }
  const now = opts.now ?? new Date();
  const state = await loadState();
  const syncKey = `${account}:${domain}`;
  const since = opts.since ?? state.sync[syncKey];
  if (since && Number.isNaN(Date.parse(since))) {
    throw new WaadaError(`Invalid "since" date: ${since}. Use an ISO date-time.`);
  }
  const { client } = await authorizedClient(opts);
  const query = gmailQuery(domain, since);
  const cap = Math.min(Math.max(opts.maxResults ?? 200, 1), 1000);

  const ids: string[] = [];
  try {
    let pageToken: string | undefined;
    do {
      const page = await client.users.messages.list({
        userId: "me",
        q: query,
        maxResults: Math.min(100, cap - ids.length),
        pageToken,
      });
      for (const message of page.data.messages ?? []) {
        if (message.id) ids.push(message.id);
      }
      pageToken = page.data.nextPageToken ?? undefined;
    } while (pageToken && ids.length < cap);
  } catch (error) {
    throw new ExternalServiceError(
      "Gmail sync failed while listing messages. Reconnect Gmail if access was revoked.",
      { cause: error },
    );
  }

  const interactions: Interaction[] = [];
  for (const id of ids.slice(0, cap)) {
    let message: GmailMessageLike;
    try {
      message = (await client.users.messages.get({ userId: "me", id, format: "full" })).data;
    } catch (error) {
      throw new ExternalServiceError(
        "Gmail sync failed while reading a message. Try syncing again.",
        { cause: error },
      );
    }
    const interaction = gmailMessageToInteraction(account, message);
    if (interaction) interactions.push(interaction);
  }
  interactions.sort((a, b) => a.date.localeCompare(b.date));

  const fresh = await loadState();
  await writeJson(STATE_FILE, {
    ...fresh,
    sync: { ...fresh.sync, [syncKey]: now.toISOString() },
  });
  log.info("Gmail sync fetched", { account, domain, interactions: interactions.length });
  return interactions;
}

/** Contract name from AGENTS.md §6.7. */
export const fetchInteractions = fetchGmailInteractions;
