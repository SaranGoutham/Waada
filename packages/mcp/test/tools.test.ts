import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WaadaError } from "@waada/core";
import { describe, expect, it, vi } from "vitest";
import { createToolHandlers, readImportPath, type ToolDeps } from "../src/tools.ts";

function deps(overrides: Partial<ToolDeps> = {}): ToolDeps {
  return {
    listAccounts: async () => [
      { slug: "acme", name: "Acme Corp", createdAt: "2026-09-01T00:00:00.000Z" },
    ],
    brief: async (account) => ({
      account,
      markdown: "# Brief\n\nOpen: send SOC 2 report.",
      commitments: [],
      landmines: [],
    }),
    commitmentLedger: async () => [
      {
        text: "Send SOC 2 report",
        madeBy: "Alex",
        madeTo: "David",
        date: "2026-09-02T00:00:00.000Z",
        dueDate: null,
        status: "open",
        evidence: "promised on call",
        source: "Call #6",
      },
      {
        text: "Send pricing proposal",
        madeBy: "Alex",
        madeTo: "Priya",
        date: "2026-08-13T00:00:00.000Z",
        dueDate: null,
        status: "delivered",
        evidence: "sent Aug 15",
        source: "Email",
      },
    ],
    landmines: async () => [
      {
        topic: "Monthly pricing",
        whatHappened: "Pushed for monthly",
        resolution: "Annual + 8%",
        date: "2026-08-14T00:00:00.000Z",
        guidance: "Do not re-open",
        source: "Call #3",
      },
    ],
    ask: async () => ({ text: "Go-live moved to Q4.", citations: ["Call #8"] }),
    compare: async () => ({ crm: "crm text", summary: "summary text", waada: "waada text" }),
    parseFiles: async () => ({ interactions: [{ sourceId: "x" }], errors: [] }),
    ingest: async () => ({ added: 1, skipped: 0, errors: [] }),
    ...overrides,
  };
}

const textOf = (r: { content: Array<{ text: string }> }) => r.content[0]?.text ?? "";

describe("mcp tools", () => {
  it("list_accounts returns slugs and names", async () => {
    const result = await createToolHandlers(deps()).list_accounts();
    expect(textOf(result)).toContain("acme");
    expect(textOf(result)).toContain("Acme Corp");
    expect(result.isError).toBeUndefined();
  });

  it("brief returns markdown", async () => {
    const result = await createToolHandlers(deps()).brief({ account: "acme" });
    expect(textOf(result)).toContain("Open: send SOC 2 report.");
  });

  it("list_commitments filters by status", async () => {
    const handlers = createToolHandlers(deps());
    const open = await handlers.list_commitments({ account: "acme", status: "open" });
    expect(textOf(open)).toContain("Send SOC 2 report");
    expect(textOf(open)).not.toContain("Send pricing proposal");
    const all = await handlers.list_commitments({ account: "acme" });
    expect(textOf(all)).toContain("2 commitment(s)");
  });

  it("list_landmines returns guidance", async () => {
    const result = await createToolHandlers(deps()).list_landmines({ account: "acme" });
    expect(textOf(result)).toContain("Do not re-open");
  });

  it("ask returns answer with citations", async () => {
    const result = await createToolHandlers(deps()).ask({
      account: "acme",
      question: "What changed since July?",
    });
    expect(textOf(result)).toContain("Q4");
    expect(textOf(result)).toContain("Call #8");
  });

  it("compare returns three sections", async () => {
    const result = await createToolHandlers(deps()).compare({ account: "acme" });
    expect(textOf(result)).toContain("## CRM only");
    expect(textOf(result)).toContain("## Summary only");
    expect(textOf(result)).toContain("## Waada");
  });

  it("import_path reads, parses and ingests", async () => {
    const readPath = vi.fn(async () => [{ name: "a.eml", data: new Uint8Array([1]) }]);
    const result = await createToolHandlers(deps({ readPath })).import_path({
      account: "acme",
      path: "/tmp/exports",
    });
    expect(readPath).toHaveBeenCalledWith("/tmp/exports");
    expect(textOf(result)).toContain("Imported 1 new");
  });

  it("maps WaadaError to a tool error with its message", async () => {
    const handlers = createToolHandlers(
      deps({
        brief: async () => {
          throw new WaadaError("No LLM key configured. Add one in Settings.");
        },
      }),
    );
    const result = await handlers.brief({ account: "acme" });
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain("No LLM key configured");
  });

  it("maps unexpected errors to a generic message without a stack trace", async () => {
    const handlers = createToolHandlers(
      deps({
        ask: async () => {
          throw new Error("secret internals at /home/x/y.ts:1");
        },
      }),
    );
    const result = await handlers.ask({ account: "acme", question: "q" });
    expect(result.isError).toBe(true);
    expect(textOf(result)).not.toContain("secret internals");
    expect(textOf(result)).not.toContain("at /home");
  });

  it("readImportPath reads supported files and skips the rest", async () => {
    const dir = await mkdtemp(join(tmpdir(), "waada-mcp-"));
    await writeFile(join(dir, "call.txt"), "hello");
    await writeFile(join(dir, "notes.exe"), "nope");
    const files = await readImportPath(dir);
    expect(files.map((f) => f.name)).toEqual(["call.txt"]);
  });

  it("readImportPath fails friendly for a missing path", async () => {
    await expect(readImportPath(join(tmpdir(), "waada-missing-xyz"))).rejects.toBeInstanceOf(
      WaadaError,
    );
  });
});
