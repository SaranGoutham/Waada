#!/usr/bin/env node
// Waada MCP server (M07): stdio only (S8). Stdout carries the protocol and
// nothing else; all logging goes to stderr.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ask,
  brief,
  commitmentLedger,
  compare,
  createLLM,
  ingest,
  landmines,
  listAccounts,
  log,
  parseFiles,
} from "@waada/core";
import { z } from "zod";
import { createToolHandlers, type ToolDeps } from "./tools.ts";

export function defaultDeps(): ToolDeps {
  return {
    listAccounts,
    brief: (account) => brief(account),
    commitmentLedger: (account) => commitmentLedger(account),
    landmines: (account) => landmines(account),
    ask: (account, question) => ask(account, question),
    compare: (account) => compare(account),
    parseFiles: async (files, account) => parseFiles(files, account, { llm: await createLLM() }),
    ingest: (items) => ingest(items),
  };
}

const account = z
  .string()
  .min(1)
  .describe('Account slug, e.g. "acme". Use list_accounts to see valid slugs.');

export function createServer(deps: ToolDeps = defaultDeps()): McpServer {
  const handlers = createToolHandlers(deps);
  const server = new McpServer({ name: "waada", version: "0.1.0" });

  server.registerTool(
    "list_accounts",
    {
      title: "List accounts",
      description:
        "Lists Waada accounts (customer deals) with slugs and names. Call this first to find the account slug other tools need.",
      annotations: { readOnlyHint: true },
    },
    () => handlers.list_accounts(),
  );
  server.registerTool(
    "brief",
    {
      title: "Account brief",
      description:
        "Returns the handoff brief for an account: open commitments first, then landmines (resolved objections not to re-open), stakeholders and recent changes. Use when taking over a deal or before contacting the customer.",
      inputSchema: { account },
      annotations: { readOnlyHint: true },
    },
    ({ account: slug }) => handlers.brief({ account: slug }),
  );
  server.registerTool(
    "list_commitments",
    {
      title: "List commitments",
      description:
        "Returns commitments our team made to the customer on this account, with status open/delivered/unclear, who promised what to whom, and evidence. Use before contacting the customer so no promise is dropped.",
      inputSchema: {
        account,
        status: z
          .enum(["open", "delivered", "unclear"])
          .optional()
          .describe("Only return commitments with this status."),
      },
      annotations: { readOnlyHint: true },
    },
    ({ account: slug, status }) => handlers.list_commitments({ account: slug, status }),
  );
  server.registerTool(
    "list_landmines",
    {
      title: "List landmines",
      description:
        "Returns resolved objections and sensitive topics on this account that must not be re-opened, with what happened and the agreed resolution. Check before raising pricing, terms, or past problems with the customer.",
      inputSchema: { account },
      annotations: { readOnlyHint: true },
    },
    ({ account: slug }) => handlers.list_landmines({ account: slug }),
  );
  server.registerTool(
    "ask",
    {
      title: "Ask account memory",
      description:
        'Answers a question from this account\'s stored interactions (emails, Slack, calls, meetings), with citations. Supports temporal questions like "What changed since July?". Use instead of guessing deal history.',
      inputSchema: {
        account,
        question: z.string().min(1).describe("The question to answer from account memory."),
      },
      annotations: { readOnlyHint: true },
    },
    ({ account: slug, question }) => handlers.ask({ account: slug, question }),
  );
  server.registerTool(
    "compare",
    {
      title: "Compare baselines",
      description:
        "Returns three briefs for the account side by side: CRM fields only, raw-summary only, and Waada memory. Use to show what deal memory adds over the CRM record.",
      inputSchema: { account },
      annotations: { readOnlyHint: true },
    },
    ({ account: slug }) => handlers.compare({ account: slug }),
  );
  server.registerTool(
    "import_path",
    {
      title: "Import local files",
      description:
        "Imports a local file or folder the user points at (.eml emails, Slack export .json, .txt/.md/.vtt transcripts, audio) into the account's memory. Already-imported items are skipped. Read-only on disk; nothing is deleted.",
      inputSchema: {
        account,
        path: z.string().min(1).describe("Local file or folder path to import."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    ({ account: slug, path }) => handlers.import_path({ account: slug, path }),
  );
  return server;
}

async function main(): Promise<void> {
  const server = createServer();
  await server.connect(new StdioServerTransport());
  log.info("waada-mcp ready on stdio");
}

// Run only when executed directly, not when imported by tests.
const invoked = process.argv[1] ?? "";
if (invoked.endsWith("index.ts") || invoked.endsWith("waada-mcp")) {
  main().catch((error: unknown) => {
    log.error("waada-mcp failed to start", {
      message: error instanceof Error ? error.message : String(error),
    });
    process.exitCode = 1;
  });
}
