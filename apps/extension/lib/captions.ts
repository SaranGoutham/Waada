// Pure caption helpers shared by the content script and popup (M09).
export interface CaptionLine {
  speaker: string;
  text: string;
  ts: string;
  id?: string;
}

/** Stable key for a caption line that Meet revises in place. */
export function captionKey(line: CaptionLine): string {
  return line.id ?? `${line.speaker}\u0000${line.ts}`;
}

/** Keeps the latest revision of each caption line, in first-seen order. */
export function dedupeCaptions(lines: CaptionLine[]): CaptionLine[] {
  const byKey = new Map<string, CaptionLine>();
  for (const line of lines) byKey.set(captionKey(line), line);
  return [...byKey.values()];
}
