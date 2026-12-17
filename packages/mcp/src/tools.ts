// MCP tool handlers (M07). Handlers are plain functions over injected core
// functions so unit tests need no transport and no network.
import { readdir, readFile, stat } from "node:fs/promises";
import { basename, extname, join, relative, resolve, sep } from "node:path";
import {
  type Account,
  type Answer,
  type Brief,
  type Commitment,
  type CommitmentStatus,
  type FileInput,
  type IngestReport,
  type Landmine,
  WaadaError,
} from "@waada/core";

export interface ToolDeps {
  listAccounts: () => Promise<Account[]>;
  brief: (account: string) => Promise<Brief>;
  commitmentLedger: (account: string) => Promise<Commitment[]>;
  landmines: (account: string) => Promise<Landmine[]>;
  ask: (account: string, question: string) => Promise<Answer>;
  compare: (account: string) => Promise<{ crm: string; summary: string; waada: string }>;
  parseFiles: (
    files: FileInput[],
    account: string,
  ) => Promise<{ interactions: unknown[]; errors: string[] }>;
  ingest: (items: never[]) => Promise<IngestReport>;
  readPath?: (path: string) => Promise<FileInput[]>;
}

export interface ToolResult {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
  [key: string]: unknown;
}

function text(value: string): ToolResult {
  return { content: [{ type: "text", text: value }] };
}

function jsonText(summary: string, value: unknown): ToolResult {
  return text(`${summary}\n\n${JSON.stringify(value, null, 2)}`);
}

/** WaadaError messages are user-safe; anything else stays generic (no stack traces). */
export async function runTool(run: () => Promise<ToolResult>): Promise<ToolResult> {
  try {
    return await run();
  } catch (error) {
    const message =
      error instanceof WaadaError
        ? error.message
        : "Something went wrong in Waada. Check the server log (stderr) and try again.";
    return { content: [{ type: "text", text: message }], isError: true };
  }
}

const SUPPORTED_EXTS = new Set([
  ".eml",
  ".json",
  ".txt",
  ".md",
  ".vtt",
  ".mp3",
  ".m4a",
  ".wav",
  ".webm",
]);
const SKIP_DIRS = new Set(["node_modules", ".git", ".waada", "dist", ".output", ".tanstack"]);
const MAX_FILES = 500;

/** Reads a local file or folder the user pointed at. Read-only; never follows into skipped dirs. */
export async function readImportPath(path: string): Promise<FileInput[]> {
  const root = resolve(path);
  let info: Awaited<ReturnType<typeof stat>>;
  try {
    info = await stat(root);
  } catch {
    throw new WaadaError(`Path not found: ${path}. Give a local file or folder that exists.`);
  }
  const files: FileInput[] = [];
  async function walk(dir: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (files.length >= MAX_FILES) return;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) await walk(full);
      } else if (entry.isFile() && SUPPORTED_EXTS.has(extname(entry.name).toLowerCase())) {
        const rel = relative(root, full).split(sep).join("/");
        files.push({ name: rel === "" ? entry.name : rel, data: await readFile(full) });
      }
    }
  }
  if (info.isDirectory()) {
    await walk(root);
  } else if (info.isFile()) {
    files.push({ name: basename(root), data: await readFile(root) });
  } else {
    throw new WaadaError(`Path is not a file or folder: ${path}.`);
  }
  if (files.length === 0) {
    throw new WaadaError(
      `No importable files under ${path}. Supported: .eml, Slack .json, .txt/.md/.vtt transcripts, audio.`,
    );
  }
  return files;
}

export function createToolHandlers(deps: ToolDeps) {
  return {
    list_accounts: () =>
      runTool(async () => {
        const accounts = await deps.listAccounts();
        if (accounts.length === 0) {
          return text("No accounts yet. Import data in the Waada web app or with import_path.");
        }
        return jsonText(
          `${accounts.length} account(s): ${accounts.map((a) => a.slug).join(", ")}`,
          accounts.map((a) => ({ slug: a.slug, name: a.name })),
        );
      }),

    brief: ({ account }: { account: string }) =>
      runTool(async () => text((await deps.brief(account)).markdown)),

    list_commitments: ({ account, status }: { account: string; status?: CommitmentStatus }) =>
      runTool(async () => {
        const all = await deps.commitmentLedger(account);
        const items = status ? all.filter((c) => c.status === status) : all;
        const open = all.filter((c) => c.status === "open").length;
        const summary =
          items.length === 0
            ? `No ${status ?? ""} commitments recorded for ${account}.`.replace("  ", " ")
            : `${items.length} commitment(s) for ${account} (${open} open). Open ones need action before contacting the customer.`;
        return jsonText(summary, items);
      }),

    list_landmines: ({ account }: { account: string }) =>
      runTool(async () => {
        const items = await deps.landmines(account);
        const summary =
          items.length === 0
            ? `No landmines recorded for ${account}.`
            : `${items.length} landmine(s) for ${account}: resolved topics that must not be re-opened.`;
        return jsonText(summary, items);
      }),

    ask: ({ account, question }: { account: string; question: string }) =>
      runTool(async () => {
        const answer = await deps.ask(account, question);
        const citations =
          answer.citations.length > 0
            ? `\n\nSources:\n${answer.citations.map((c) => `- ${c}`).join("\n")}`
            : "";
        return text(`${answer.text}${citations}`);
      }),

    compare: ({ account }: { account: string }) =>
      runTool(async () => {
        const result = await deps.compare(account);
        return text(
          `# Compare — ${account}\n\n## CRM only\n\n${result.crm}\n\n## Summary only\n\n${result.summary}\n\n## Waada\n\n${result.waada}`,
        );
      }),

    import_path: ({ account, path }: { account: string; path: string }) =>
      runTool(async () => {
        const files = await (deps.readPath ?? readImportPath)(path);
        const parsed = await deps.parseFiles(files, account);
        const report = await deps.ingest(parsed.interactions as never[]);
        const errors = [...parsed.errors, ...report.errors];
        return jsonText(
          `Imported ${report.added} new interaction(s) for ${account}; skipped ${report.skipped} already-known; ${errors.length} error(s).`,
          { ...report, errors },
        );
      }),
  };
}

export type ToolHandlers = ReturnType<typeof createToolHandlers>;
