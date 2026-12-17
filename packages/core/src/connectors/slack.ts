// Slack connector (M08a): pull a deal channel's history into Interactions in
// the same per-day shape as the Slack export parser, so both dedupe together.
import { getEnv, requireEnv } from "../config.ts";
import { ExternalServiceError, WaadaError } from "../errors.ts";
import { groupSlackMessages, type SlackDayMessage } from "../ingest/slack-export.ts";
import { createLogger } from "../log.ts";
import type { Interaction } from "../models.ts";
import { getLastSync, setLastSync } from "./sync-state.ts";

const log = createLogger("slack");

export interface SlackMessageLike {
  text?: string;
  ts?: string;
  user?: string;
  subtype?: string;
  bot_id?: string;
}

export interface SlackClientLike {
  conversations: {
    list(args: { types: string; limit: number; cursor?: string }): Promise<{
      channels?: Array<{ id?: string; name?: string }>;
      response_metadata?: { next_cursor?: string };
    }>;
    history(args: { channel: string; oldest?: string; limit: number; cursor?: string }): Promise<{
      messages?: SlackMessageLike[];
      has_more?: boolean;
      response_metadata?: { next_cursor?: string };
    }>;
  };
  users: {
    info(args: { user: string }): Promise<{
      user?: { real_name?: string; name?: string; profile?: { display_name?: string } };
    }>;
  };
}

export interface SlackFetchOptions {
  channel: string;
  since?: string;
  /** Test seam: inject a fake client. Production builds one from SLACK_BOT_TOKEN. */
  client?: SlackClientLike;
  /** Test seam: clock for the sync marker and the ended-days cutoff. */
  now?: Date;
}

const SKIP_SUBTYPES = new Set([
  "bot_message",
  "channel_join",
  "channel_leave",
  "channel_topic",
  "channel_purpose",
  "channel_name",
  "channel_archive",
  "channel_unarchive",
  "pinned_item",
  "unpinned_item",
]);

async function defaultClient(): Promise<SlackClientLike> {
  requireEnv("SLACK_BOT_TOKEN");
  const token = getEnv().slackBotToken as string;
  const { WebClient } = await import("@slack/web-api");
  // The SDK retries rate-limited calls and honours Retry-After by default;
  // rejectRateLimitedCalls stays false so a 429 waits instead of failing.
  // VERIFY: retry defaults against the installed @slack/web-api version.
  return new WebClient(token, { rejectRateLimitedCalls: false }) as unknown as SlackClientLike;
}

function friendly(error: unknown, channel: string): ExternalServiceError {
  const code =
    typeof error === "object" && error !== null && "data" in error
      ? (error as { data?: { error?: string } }).data?.error
      : undefined;
  const hint =
    code === "not_in_channel" || code === "channel_not_found"
      ? `Invite the Waada bot to #${channel} and check the channel name.`
      : code === "invalid_auth" || code === "token_revoked" || code === "account_inactive"
        ? "Check SLACK_BOT_TOKEN in .env; the token was rejected."
        : code === "missing_scope"
          ? "The Slack app is missing a scope. See docs/connectors/slack.md."
          : "Check the Slack app installation and SLACK_BOT_TOKEN, then try again.";
  return new ExternalServiceError(`Slack sync failed for #${channel}. ${hint}`, {
    cause: error,
  });
}

async function resolveChannel(client: SlackClientLike, channel: string): Promise<string> {
  const wanted = channel.replace(/^#/, "").trim();
  if (/^[CG][A-Z0-9]+$/.test(wanted)) return wanted;
  let cursor: string | undefined;
  do {
    const page = await client.conversations.list({
      types: "public_channel,private_channel",
      limit: 200,
      cursor,
    });
    const match = page.channels?.find((c) => c.name === wanted);
    if (match?.id) return match.id;
    cursor = page.response_metadata?.next_cursor || undefined;
  } while (cursor);
  throw new WaadaError(
    `Slack channel #${wanted} not found. Invite the Waada bot to it, or pass the channel ID.`,
  );
}

/**
 * Fetches channel history as one Interaction per UTC day.
 *
 * Only days that have fully ended are returned: a day still in progress keeps
 * growing under the same sourceId, and ingest dedupe would skip its later
 * messages forever. The sync marker therefore advances to the start of today
 * (UTC), so today's messages are picked up by tomorrow's sync.
 */
export async function fetchSlackInteractions(
  account: string,
  opts: SlackFetchOptions,
): Promise<Interaction[]> {
  if (!opts.channel?.trim()) {
    throw new WaadaError("Slack sync needs a channel name or ID.");
  }
  const channelName = opts.channel.replace(/^#/, "").trim();
  const client = opts.client ?? (await defaultClient());
  const now = opts.now ?? new Date();
  const todayStartUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const syncKey = `${account}:${channelName}`;
  const since = opts.since ?? (await getLastSync("slack", syncKey));
  const sinceMs = since ? Date.parse(since) : Number.NaN;
  if (since && Number.isNaN(sinceMs)) {
    throw new WaadaError(`Invalid "since" date: ${since}. Use an ISO date-time.`);
  }

  let raw: SlackMessageLike[];
  try {
    const channelId = await resolveChannel(client, channelName);
    raw = [];
    let cursor: string | undefined;
    do {
      const page = await client.conversations.history({
        channel: channelId,
        oldest: Number.isNaN(sinceMs) ? undefined : String(sinceMs / 1000),
        limit: 200,
        cursor,
      });
      raw.push(...(page.messages ?? []));
      cursor = page.has_more ? page.response_metadata?.next_cursor || undefined : undefined;
    } while (cursor);
  } catch (error) {
    if (error instanceof WaadaError) throw error;
    throw friendly(error, channelName);
  }

  const names = new Map<string, string>();
  async function nameOf(userId: string | undefined): Promise<string> {
    if (!userId) return "unknown";
    const cached = names.get(userId);
    if (cached) return cached;
    let name = userId;
    try {
      const info = await client.users.info({ user: userId });
      name =
        info.user?.real_name?.trim() ||
        info.user?.profile?.display_name?.trim() ||
        info.user?.name?.trim() ||
        userId;
    } catch {
      log.warn("Slack user lookup failed; keeping the user ID", { user: userId });
    }
    names.set(userId, name);
    return name;
  }

  const messages: SlackDayMessage[] = [];
  for (const message of raw) {
    if (message.bot_id || (message.subtype && SKIP_SUBTYPES.has(message.subtype))) continue;
    const text = message.text?.trim() ?? "";
    const ms = message.ts ? Number.parseFloat(message.ts) * 1000 : Number.NaN;
    if (text === "" || Number.isNaN(ms)) continue;
    if (!Number.isNaN(sinceMs) && ms <= sinceMs) continue;
    if (ms >= todayStartUtc) continue; // day not ended yet; next sync gets it whole
    messages.push({ name: await nameOf(message.user), text, ms });
  }

  const interactions = groupSlackMessages(account, channelName, messages, "slack_api");
  await setLastSync("slack", syncKey, new Date(todayStartUtc).toISOString());
  log.info("Slack sync fetched", { account, channel: channelName, days: interactions.length });
  return interactions;
}

/** Contract name from AGENTS.md §6.7. */
export const fetchInteractions = fetchSlackInteractions;
