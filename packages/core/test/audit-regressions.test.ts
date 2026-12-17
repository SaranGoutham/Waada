import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ask } from "../src/agent/index.ts";
import { mergeCommitments } from "../src/agent/ledger.ts";
import { htmlToText } from "../src/ingest/eml.ts";
import { ingest } from "../src/ingest/pipeline.ts";
import { truncateHeadForBudget } from "../src/llm/budget.ts";
import { redactedSettings, saveLlmSettings } from "../src/llm/settings.ts";
import type { Commitment, Interaction } from "../src/models.ts";
import { readJson, writeJson } from "../src/store.ts";
import { FakeLLM, FakeMemory } from "./fakes.ts";

const interaction = (account: string, sourceId: string): Interaction => ({
  account,
  sourceId,
  type: "email",
  date: "2026-09-01T00:00:00.000Z",
  title: "Hello",
  participants: ["A"],
  content: "Body",
  source: "eml",
});

describe("audit regressions", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "waada-audit-"));
    vi.stubEnv("WAADA_DATA_DIR", dir);
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(dir, { force: true, recursive: true });
  });

  it("rejects account traversal into llm.json", async () => {
    await writeFile(join(dir, "llm.json"), '{"keep":true}\n');
    const memory = new FakeMemory();
    const report = await ingest([interaction("../llm", "x1")], { memory });
    expect(report.added).toBe(0);
    expect(await readFile(join(dir, "llm.json"), "utf8")).toBe('{"keep":true}\n');
    await expect(writeJson("interactions/../llm.json", {})).rejects.toThrow();
    await expect(
      readJson("crm/../llm.json", z.record(z.string(), z.unknown()), {}),
    ).rejects.toThrow();
  });

  it("serialises concurrent ingests and counts skipped on re-import", async () => {
    const memory = new FakeMemory();
    const [a, b] = await Promise.all([
      ingest([interaction("acme", "a1")], { memory }),
      ingest([interaction("acme", "b1")], { memory }),
    ]);
    expect(a.added + b.added).toBe(2);
    const again = await ingest([interaction("acme", "a1")]);
    expect(again).toMatchObject({ added: 0, skipped: 1 });
  });

  it("keeps non-Latin commitments separate and unclear outranks delivered", () => {
    const base: Commitment = {
      text: "నివేదిక పంపండి",
      madeBy: "Us",
      madeTo: "Acme",
      date: "2026-09-01T00:00:00.000Z",
      dueDate: null,
      status: "delivered",
      evidence: "sent",
      source: "email",
    };
    const merged = mergeCommitments([
      base,
      { ...base, text: "ధర పంపండి" },
      { ...base, status: "unclear", evidence: "maybe" },
    ]);
    expect(merged).toHaveLength(2);
    expect(merged[0]?.status).toBe("unclear");
  });

  it("ask cites only included excerpts and does not chat without evidence", async () => {
    const hits = Array.from({ length: 20 }, (_, i) => ({
      text: "x".repeat(2000),
      context: `ctx-${i}`,
      date: "2026-09-01T00:00:00.000Z",
      documentId: `doc-${i}`,
    }));
    const memory = {
      ensureBank: async () => "bank",
      remember: async () => {},
      search: async () => hits,
      reflect: async () => "",
      deleteBank: async () => {},
    };
    const llm = new FakeLLM({ chat: ["answer"] });
    const answer = await ask("acme", "What happened?", { memory, llm });
    expect(answer.citations.length).toBeLessThan(20);
    expect(answer.citations[0]).toBe("ctx-0");

    const llm2 = new FakeLLM({ chat: ["should not be used"] });
    const empty = await ask("acme", "q".repeat(20000), { memory, llm: llm2 });
    expect(empty.citations).toEqual([]);
    expect(llm2.calls.filter((c) => c.method === "chat")).toHaveLength(0);
  });

  it("head truncation stays inside budget and keeps the best hit", () => {
    const text = `BEST ${"a".repeat(5000)} WORST`;
    const out = truncateHeadForBudget(text, 4000);
    expect(out.length).toBeLessThanOrEqual(4000);
    expect(out).toContain("BEST");
    expect(out).not.toContain("WORST");
  });

  it("redacts nested arrays and URL credentials; refuses redacted saves", async () => {
    const settings = {
      provider: "groq" as const,
      model: "m",
      credentials: {
        ollama: { baseUrl: "https://user:pass@example.test/v1?key=1" },
        chatgpt: { accounts: [{ apiKey: "secret", refresh: "secret2" }] },
      },
    };
    const redacted = redactedSettings(settings);
    expect(JSON.stringify(redacted)).not.toContain("secret");
    expect(JSON.stringify(redacted)).not.toContain("pass");
    await expect(saveLlmSettings(redacted)).rejects.toThrow();
  });

  it("html entities with invalid code points do not throw", () => {
    expect(htmlToText("<p>&#999999999; ok</p>")).toContain("ok");
  });
});
