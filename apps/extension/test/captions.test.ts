import { describe, expect, it } from "vitest";
import { dedupeCaptions } from "../lib/captions.ts";

describe("dedupeCaptions", () => {
  it("keeps the latest revision per line id", () => {
    const lines = dedupeCaptions([
      { id: "a", speaker: "Priya", text: "We will", ts: "2026-09-02T10:00:00.000Z" },
      { id: "a", speaker: "Priya", text: "We will send it Friday", ts: "2026-09-02T10:00:01.000Z" },
      { id: "b", speaker: "Alex", text: "Thanks", ts: "2026-09-02T10:00:02.000Z" },
    ]);
    expect(lines).toHaveLength(2);
    expect(lines[0]?.text).toBe("We will send it Friday");
  });
});
