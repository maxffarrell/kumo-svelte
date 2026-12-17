import type { ArtifactsDiffFile } from "./artifacts-types";
import { parseUnifiedPatch, formatUnifiedPatch } from "./artifacts-diff";
export const MAX_TABLE_ROWS = 1000;

/** Splits CSV or TSV into rows, with quoted cells (`"a, b"`, `""` for a quote). */
export function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  if (cell || row.length > 0) rows.push([...row, cell]);
  return rows;
}
export function patchFiles(text: string): ArtifactsDiffFile[] {
  const seen = new Map<string, number>();
  return parseUnifiedPatch(text).map((diff): ArtifactsDiffFile => {
    // A patch series can change one file twice; the list needs unique paths.
    const name = diff.path || "patch";
    const times = (seen.get(name) ?? 0) + 1;
    seen.set(name, times);
    return {
      path: times > 1 ? `${name} (${times})` : name,
      ...(diff.status === "renamed" &&
        diff.oldPath !== null && { oldPath: diff.oldPath }),
      status: diff.status,
      kind: diff.binary ? "binary" : "text",
      additions: diff.additions,
      deletions: diff.deletions,
      patch: formatUnifiedPatch(diff),
      oldMode: diff.oldMode,
      newMode: diff.newMode,
    };
  });
}
