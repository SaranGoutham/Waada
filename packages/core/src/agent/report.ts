// report (M05 should-have): the brief plus Hindsight reflect() learned patterns.
import { createLLM } from "../llm/index.ts";
import { createMemory } from "../memory/index.ts";
import { brief } from "./brief.ts";
import type { AgentDeps } from "./index.ts";

export async function report(account: string, deps?: AgentDeps): Promise<string> {
  const memory = deps?.memory ?? createMemory();
  const llm = deps?.llm ?? (await createLLM());
  const result = await brief(account, { memory, llm });
  const patterns = await memory.reflect(
    account,
    "What patterns has this account shown over time: how objections get resolved, " +
      "how promises are kept or missed, and what the next owner should watch for?",
  );
  const learned = patterns.trim();
  return learned
    ? `${result.markdown.trim()}\n\n## Learned patterns\n\n${learned}\n`
    : `${result.markdown.trim()}\n`;
}
