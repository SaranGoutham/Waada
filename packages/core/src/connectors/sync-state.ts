// Per-connector last-sync markers in .waada/connectors/<name>.json (S13).
import { z } from "zod";
import { readJson, writeJson } from "../store.ts";

const SyncState = z.record(z.string(), z.string());

export async function getLastSync(connector: string, key: string): Promise<string | undefined> {
  const state = await readJson(`connectors/${connector}.json`, SyncState, {});
  return state[key];
}

export async function setLastSync(connector: string, key: string, iso: string): Promise<void> {
  const state = await readJson(`connectors/${connector}.json`, SyncState, {});
  await writeJson(`connectors/${connector}.json`, { ...state, [key]: iso });
}
