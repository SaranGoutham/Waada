import { describe, expect, it } from "vitest";
import { report } from "../src/agent/report.ts";
import { FakeLLM, FakeMemory, sampleInteractions } from "./fakes.ts";

describe("report", () => {
  it("returns the brief markdown plus reflect() learned patterns", async () => {
    const memory = new FakeMemory({
      reflectAnswer: "Pricing objections resolve with annual terms.",
    });
    for (const item of sampleInteractions()) await memory.remember(item);
    const llm = new FakeLLM({
      chat: ["# Brief\n\nOpen commitments first."],
      extract: { commitments: [{ commitments: [] }], landmines: [{ landmines: [] }] },
    });
    const text = await report("acme", { memory, llm });
    expect(text).toContain("Open commitments first.");
    expect(text).toContain("## Learned patterns");
    expect(text).toContain("Pricing objections resolve with annual terms.");
    expect(memory.calls.some((c) => c.method === "reflect")).toBe(true);
  });
});
