import type { ArtifactsDiffFile, ArtifactsDiffMode } from "./artifacts-types";
// =============================================================================
// Engine: patch parsing, line diffs and word diffs. Pure, so tests and
// benchmarks can call it without React.
// =============================================================================

/** Changed spans longer than this on either side show as removed and re-added lines. */
export const MAX_DIFF_LINES = 5000;
/** Most similarity checks when pairing removed and added lines, and most token pairs in a word diff. */
export const MAX_ALIGNMENT_COMPARISONS = 4096;
/** Lines longer than this skip word diffs and highlighting (minified bundles). */
export const MAX_DIFF_LINE_LENGTH = 1000;
// Lines split from a patch this large are copied so they don't keep the whole
// patch string alive in the JS heap after it is dropped.
const DETACH_PATCH_LENGTH = 1_048_576;
// Myers work units before computeFileDiff gives up and shows a coarse diff.
const LINE_DIFF_BUDGET = 8_000_000;

export type DiffLineType = "context" | "add" | "del";

export interface DiffLine {
  type: DiffLineType;
  text: string;
  /** 1-based line number before the change; `null` for added lines. */
  oldNumber: number | null;
  /** 1-based line number after the change; `null` for removed lines. */
  newNumber: number | null;
  /** The file ends on this line without a newline. */
  noNewline?: boolean;
}

export interface DiffHunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  /** The text after the second `@@`, often the enclosing function. */
  heading: string;
  lines: DiffLine[];
}

export interface ParsedFileDiff {
  /** The path before the change; `null` when the file was added. */
  oldPath: string | null;
  /** The path after the change; `null` when the file was deleted. */
  newPath: string | null;
  path: string;
  status: ArtifactsDiffFile["status"];
  oldMode?: string | undefined;
  newMode?: string | undefined;
  binary: boolean;
  hunks: DiffHunk[];
  additions: number;
  deletions: number;
  /** The span was too large to diff exactly and shows as removed and re-added lines. */
  approximate?: boolean | undefined;
}

/** A `[start, end)` range of UTF-16 offsets in a line. */
export type DiffRange = readonly [start: number, end: number];

export interface WordDiffRanges {
  oldRanges: DiffRange[];
  newRanges: DiffRange[];
}

// V8 keeps a sliced string's parent alive. Concatenating first makes a fresh
// flat string, so the slice only holds this line.
const detach = (value: string) => (" " + value).slice(1);
const keep = (value: string) => value;

const HUNK_HEADER = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@ ?(.*)$/;

/** Git's C-style quoting: `"caf\303\251.txt"` is UTF-8 octal escapes. */
function unquoteGitPath(value: string): string {
  if (value.length < 2 || !value.startsWith('"') || !value.endsWith('"')) {
    return value;
  }
  const bytes: number[] = [];
  const encoder = new TextEncoder();
  const escapes: Record<string, number> = {
    a: 7,
    b: 8,
    t: 9,
    n: 10,
    v: 11,
    f: 12,
    r: 13,
    '"': 34,
    "\\": 92,
  };
  for (let i = 1; i < value.length - 1; i++) {
    const char = value[i]!;
    if (char !== "\\") {
      bytes.push(...encoder.encode(char));
      continue;
    }
    const next = value[++i] ?? "";
    const octal = /^[0-7]{3}/.exec(value.slice(i, i + 3));
    if (octal) {
      bytes.push(parseInt(octal[0], 8));
      i += 2;
    } else {
      bytes.push(escapes[next] ?? next.charCodeAt(0));
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

/** `a/src/x.ts` → `src/x.ts`; `/dev/null` → `null`. Also git's mnemonic prefixes. */
function stripPrefix(path: string): string | null {
  if (path === "/dev/null") return null;
  return /^[abciwo]\//.test(path) ? path.slice(2) : path;
}

/** The two paths after `diff --git `, which may be quoted or contain spaces. */
function gitHeaderPaths(rest: string): [string, string] {
  if (rest.startsWith('"')) {
    let end = 1;
    while (end < rest.length && rest[end] !== '"') {
      end += rest[end] === "\\" ? 2 : 1;
    }
    return [
      unquoteGitPath(rest.slice(0, end + 1)),
      unquoteGitPath(rest.slice(end + 2)),
    ];
  }
  if (rest.endsWith('"')) {
    const split = rest.lastIndexOf(' "');
    return [rest.slice(0, split), unquoteGitPath(rest.slice(split + 1))];
  }
  // Without a rename both sides name the same path, so split in the middle.
  const middle = (rest.length - 1) / 2;
  if (Number.isInteger(middle) && rest[middle] === " ") {
    const before = rest.slice(0, middle);
    const after = rest.slice(middle + 1);
    if (stripPrefix(before) === stripPrefix(after)) return [before, after];
  }
  const split = rest.indexOf(" b/");
  if (split >= 0) return [rest.slice(0, split), rest.slice(split + 1)];
  const space = rest.indexOf(" ");
  return space < 0
    ? [rest, rest]
    : [rest.slice(0, space), rest.slice(space + 1)];
}

/** A `---` or `+++` path, without its prefix or a plain diff's timestamp. */
function headerPath(value: string): string | null {
  const path = value.startsWith('"')
    ? unquoteGitPath(value.slice(0, value.lastIndexOf('"') + 1))
    : value.split("\t", 1)[0]!;
  return stripPrefix(path);
}

interface FileDraft extends ParsedFileDiff {
  added: boolean;
  deleted: boolean;
  renamed: boolean;
  copied: boolean;
  sawOld: boolean;
}

function draftFile(oldPath: string | null, newPath: string | null): FileDraft {
  return {
    oldPath,
    newPath,
    path: "",
    status: "modified",
    binary: false,
    hunks: [],
    additions: 0,
    deletions: 0,
    added: false,
    deleted: false,
    renamed: false,
    copied: false,
    sawOld: false,
  };
}

function settleFile(draft: FileDraft): ParsedFileDiff {
  const oldPath = draft.added && !draft.copied ? null : draft.oldPath;
  const newPath = draft.deleted ? null : draft.newPath;
  const status: ParsedFileDiff["status"] =
    draft.copied || oldPath === null
      ? "added"
      : newPath === null
        ? "deleted"
        : draft.renamed || oldPath !== newPath
          ? "renamed"
          : "modified";
  return {
    oldPath,
    newPath,
    path: newPath ?? oldPath ?? "",
    status,
    ...(draft.oldMode !== undefined && { oldMode: draft.oldMode }),
    ...(draft.newMode !== undefined && { newMode: draft.newMode }),
    binary: draft.binary,
    hunks: draft.hunks,
    additions: draft.additions,
    deletions: draft.deletions,
  };
}

/**
 * Reads a unified diff: `git diff` output (renames, modes, binary markers,
 * quoted paths) or a plain `---`/`+++` diff. Text that is not a diff is
 * skipped, so a patch with no files returns `[]`.
 */
export function parseUnifiedPatch(patch: string): ParsedFileDiff[] {
  const own = patch.length > DETACH_PATCH_LENGTH ? detach : keep;
  const files: ParsedFileDiff[] = [];
  const at: {
    file: FileDraft | null;
    hunk: DiffHunk | null;
    last: DiffLine | null;
  } = { file: null, hunk: null, last: null };
  let oldLeft = 0;
  let newLeft = 0;
  let oldNumber = 0;
  let newNumber = 0;

  const start = (oldPath: string | null, newPath: string | null) => {
    if (at.file) files.push(settleFile(at.file));
    at.hunk = null;
    at.last = null;
    at.file = draftFile(oldPath, newPath);
    return at.file;
  };
  const push = (line: DiffLine) => {
    at.hunk?.lines.push(line);
    at.last = line;
  };

  for (const raw of patch.split("\n")) {
    if (at.hunk && at.file && (oldLeft > 0 || newLeft > 0)) {
      const sign = raw[0];
      if (sign === "+" && newLeft > 0) {
        push({
          type: "add",
          text: own(raw.slice(1)),
          oldNumber: null,
          newNumber: newNumber++,
        });
        newLeft--;
        at.file.additions++;
        continue;
      }
      if (sign === "-" && oldLeft > 0) {
        push({
          type: "del",
          text: own(raw.slice(1)),
          oldNumber: oldNumber++,
          newNumber: null,
        });
        oldLeft--;
        at.file.deletions++;
        continue;
      }
      // Some tools strip the space from empty context lines.
      if ((sign === " " || raw === "") && oldLeft > 0 && newLeft > 0) {
        push({
          type: "context",
          text: own(raw.slice(1)),
          oldNumber: oldNumber++,
          newNumber: newNumber++,
        });
        oldLeft--;
        newLeft--;
        continue;
      }
      if (sign !== "\\") {
        // A hunk shorter than its header said: read the line as a header.
        at.hunk = null;
        oldLeft = 0;
        newLeft = 0;
      }
    }

    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    if (line.startsWith("\\")) {
      if (at.last) at.last.noNewline = true;
      continue;
    }
    if (line.startsWith("diff --git ")) {
      const [before, after] = gitHeaderPaths(line.slice(11));
      start(stripPrefix(before), stripPrefix(after));
      continue;
    }
    if (line.startsWith("@@ ")) {
      const match = HUNK_HEADER.exec(line);
      if (!match) continue;
      const file = at.file ?? start("", "");
      const hunk: DiffHunk = {
        oldStart: Number(match[1]),
        oldLines: match[2] === undefined ? 1 : Number(match[2]),
        newStart: Number(match[3]),
        newLines: match[4] === undefined ? 1 : Number(match[4]),
        heading: own(match[5] ?? ""),
        lines: [],
      };
      file.hunks.push(hunk);
      at.hunk = hunk;
      at.last = null;
      oldNumber = hunk.oldStart;
      newNumber = hunk.newStart;
      oldLeft = hunk.oldLines;
      newLeft = hunk.newLines;
      continue;
    }
    if (line.startsWith("--- ")) {
      // In a plain diff, `---` after a file's hunks starts the next file.
      const file =
        at.file && !at.file.sawOld && !at.file.hunks.length
          ? at.file
          : start(null, null);
      file.oldPath = headerPath(line.slice(4));
      file.sawOld = true;
      if (file.oldPath === null) file.added = true;
      continue;
    }
    if (line.startsWith("+++ ")) {
      const file = at.file ?? start(null, null);
      file.newPath = headerPath(line.slice(4));
      if (file.newPath === null) file.deleted = true;
      continue;
    }
    const file = at.file;
    if (!file || file.hunks.length) continue;
    if (line.startsWith("new file mode ")) {
      file.added = true;
      file.newMode = line.slice(14).trim();
    } else if (line.startsWith("deleted file mode ")) {
      file.deleted = true;
      file.oldMode = line.slice(18).trim();
    } else if (line.startsWith("old mode ")) {
      file.oldMode = line.slice(9).trim();
    } else if (line.startsWith("new mode ")) {
      file.newMode = line.slice(9).trim();
    } else if (line.startsWith("rename from ")) {
      file.renamed = true;
      file.oldPath = unquoteGitPath(line.slice(12));
    } else if (line.startsWith("rename to ")) {
      file.renamed = true;
      file.newPath = unquoteGitPath(line.slice(10));
    } else if (line.startsWith("copy from ")) {
      file.copied = true;
      file.oldPath = unquoteGitPath(line.slice(10));
    } else if (line.startsWith("copy to ")) {
      file.copied = true;
      file.newPath = unquoteGitPath(line.slice(8));
    } else if (line.startsWith("index ")) {
      const mode = /^index \S+ (\d+)$/.exec(line)?.[1];
      if (mode && file.oldMode === undefined && file.newMode === undefined) {
        file.oldMode = mode;
        file.newMode = mode;
      }
    } else if (
      line.startsWith("Binary files ") ||
      line.startsWith("GIT binary patch")
    ) {
      file.binary = true;
    }
  }
  if (at.file) files.push(settleFile(at.file));
  return files;
}

/**
 * Writes one parsed or computed file diff back out as a `git diff` patch,
 * the shape `ArtifactsDiffFile.patch` takes. `parseUnifiedPatch` reads it
 * back unchanged.
 */
export function formatUnifiedPatch(diff: ParsedFileDiff): string {
  const before = diff.oldPath ?? diff.path;
  const after = diff.newPath ?? diff.path;
  const out = [`diff --git a/${before} b/${after}`];
  if (diff.status === "added")
    out.push(`new file mode ${diff.newMode ?? "100644"}`);
  else if (diff.status === "deleted") {
    out.push(`deleted file mode ${diff.oldMode ?? "100644"}`);
  } else if (diff.oldMode && diff.newMode && diff.oldMode !== diff.newMode) {
    out.push(`old mode ${diff.oldMode}`, `new mode ${diff.newMode}`);
  }
  if (diff.status === "renamed") {
    out.push(`rename from ${before}`, `rename to ${after}`);
  }
  const oldName = diff.oldPath === null ? "/dev/null" : `a/${before}`;
  const newName = diff.newPath === null ? "/dev/null" : `b/${after}`;
  if (diff.binary) {
    out.push(`Binary files ${oldName} and ${newName} differ`);
  } else if (diff.hunks.length) {
    out.push(`--- ${oldName}`, `+++ ${newName}`);
    for (const hunk of diff.hunks) {
      out.push(hunkHeader(hunk));
      for (const line of hunk.lines) {
        out.push(
          (line.type === "add" ? "+" : line.type === "del" ? "-" : " ") +
            line.text,
        );
        if (line.noNewline) out.push("\\ No newline at end of file");
      }
    }
  }
  return out.join("\n") + "\n";
}

const EQUAL = 0;
const DELETE = 1;
const INSERT = 2;

/**
 * Myers' O(ND) diff in linear space (bisect at the middle snake, as in
 * diff-match-patch). Returns the edit script, or `null` once `budget` work
 * units are spent.
 */
function diffSequences(
  a: Int32Array,
  b: Int32Array,
  budget: number,
): number[] | null {
  const ops: number[] = [];
  let cost = 0;

  const bisect = (
    aLo: number,
    aHi: number,
    bLo: number,
    bHi: number,
  ): [number, number] | "none" | null => {
    const n = aHi - aLo;
    const m = bHi - bLo;
    const maxD = Math.ceil((n + m) / 2);
    const offset = maxD;
    const length = 2 * maxD + 2;
    const forward = new Int32Array(length).fill(-1);
    const reverse = new Int32Array(length).fill(-1);
    forward[offset + 1] = 0;
    reverse[offset + 1] = 0;
    const delta = n - m;
    const front = delta % 2 !== 0;
    let k1start = 0;
    let k1end = 0;
    let k2start = 0;
    let k2end = 0;
    for (let d = 0; d < maxD; d++) {
      for (let k1 = -d + k1start; k1 <= d - k1end; k1 += 2) {
        const i1 = offset + k1;
        let x1 =
          k1 === -d || (k1 !== d && forward[i1 - 1]! < forward[i1 + 1]!)
            ? forward[i1 + 1]!
            : forward[i1 - 1]! + 1;
        let y1 = x1 - k1;
        const x0 = x1;
        while (x1 < n && y1 < m && a[aLo + x1] === b[bLo + y1]) {
          x1++;
          y1++;
        }
        cost += 1 + x1 - x0;
        forward[i1] = x1;
        if (x1 > n) k1end += 2;
        else if (y1 > m) k1start += 2;
        else if (front) {
          const i2 = offset + delta - k1;
          if (i2 >= 0 && i2 < length && reverse[i2] !== -1) {
            if (x1 >= n - reverse[i2]!) return [aLo + x1, bLo + y1];
          }
        }
      }
      for (let k2 = -d + k2start; k2 <= d - k2end; k2 += 2) {
        const i2 = offset + k2;
        let x2 =
          k2 === -d || (k2 !== d && reverse[i2 - 1]! < reverse[i2 + 1]!)
            ? reverse[i2 + 1]!
            : reverse[i2 - 1]! + 1;
        let y2 = x2 - k2;
        const x0 = x2;
        while (x2 < n && y2 < m && a[aHi - 1 - x2] === b[bHi - 1 - y2]) {
          x2++;
          y2++;
        }
        cost += 1 + x2 - x0;
        reverse[i2] = x2;
        if (x2 > n) k2end += 2;
        else if (y2 > m) k2start += 2;
        else if (!front) {
          const i1 = offset + delta - k2;
          if (i1 >= 0 && i1 < length && forward[i1] !== -1) {
            const x1 = forward[i1]!;
            const y1 = x1 - (i1 - offset);
            if (x1 >= n - x2) return [aLo + x1, bLo + y1];
          }
        }
      }
      if (cost > budget) return null;
    }
    return "none";
  };

  const walk = (
    aLo: number,
    aHi: number,
    bLo: number,
    bHi: number,
  ): boolean => {
    while (aLo < aHi && bLo < bHi && a[aLo] === b[bLo]) {
      ops.push(EQUAL);
      aLo++;
      bLo++;
    }
    let suffix = 0;
    while (aLo < aHi && bLo < bHi && a[aHi - 1] === b[bHi - 1]) {
      aHi--;
      bHi--;
      suffix++;
    }
    if (aLo === aHi || bLo === bHi) {
      for (let i = aLo; i < aHi; i++) ops.push(DELETE);
      for (let i = bLo; i < bHi; i++) ops.push(INSERT);
    } else {
      const split = bisect(aLo, aHi, bLo, bHi);
      if (split === null) return false;
      const stuck =
        split === "none" ||
        (split[0] === aLo && split[1] === bLo) ||
        (split[0] === aHi && split[1] === bHi);
      if (stuck) {
        for (let i = aLo; i < aHi; i++) ops.push(DELETE);
        for (let i = bLo; i < bHi; i++) ops.push(INSERT);
      } else if (
        !walk(aLo, split[0], bLo, split[1]) ||
        !walk(split[0], aHi, split[1], bHi)
      ) {
        return false;
      }
    }
    for (let i = 0; i < suffix; i++) ops.push(EQUAL);
    return true;
  };

  return walk(0, a.length, 0, b.length) ? ops : null;
}

function splitText(text: string): { lines: string[]; missingNewline: boolean } {
  if (text === "") return { lines: [], missingNewline: false };
  const lines = text.split("\n");
  const missingNewline = lines[lines.length - 1] !== "";
  if (!missingNewline) lines.pop();
  return { lines, missingNewline };
}

/** Lines of a file's full text, without the empty line a final newline adds. */
export function diffSourceLines(text: string): string[] {
  return splitText(text).lines;
}

/** Group an edit script into hunks with `context` unchanged lines around each change. */
function buildHunks(
  ops: Uint8Array,
  a: string[],
  b: string[],
  aMissingNewline: boolean,
  bMissingNewline: boolean,
  context: number,
): Pick<ParsedFileDiff, "hunks" | "additions" | "deletions"> {
  const count = ops.length;
  const oldAt = new Int32Array(count + 1);
  const newAt = new Int32Array(count + 1);
  for (let i = 0; i < count; i++) {
    oldAt[i + 1] = oldAt[i]! + (ops[i] === INSERT ? 0 : 1);
    newAt[i + 1] = newAt[i]! + (ops[i] === DELETE ? 0 : 1);
  }
  const hunks: DiffHunk[] = [];
  let additions = 0;
  let deletions = 0;
  let i = 0;
  while (i < count) {
    if (ops[i] === EQUAL) {
      i++;
      continue;
    }
    // Extend the group while the next change is within twice the context.
    let end = i;
    let scan = i;
    while (scan < count) {
      if (ops[scan] !== EQUAL) {
        end = scan + 1;
        scan++;
      } else if (scan - end < 2 * context) {
        scan++;
      } else break;
    }
    const from = Math.max(0, i - context);
    const to = Math.min(count, end + context);
    const lines: DiffLine[] = [];
    for (let at = from; at < to; at++) {
      const op = ops[at];
      const o = oldAt[at]!;
      const n = newAt[at]!;
      let line: DiffLine;
      if (op === EQUAL) {
        line = {
          type: "context",
          text: b[n]!,
          oldNumber: o + 1,
          newNumber: n + 1,
        };
        if (bMissingNewline && n === b.length - 1) line.noNewline = true;
      } else if (op === DELETE) {
        deletions++;
        line = { type: "del", text: a[o]!, oldNumber: o + 1, newNumber: null };
        if (aMissingNewline && o === a.length - 1) line.noNewline = true;
      } else {
        additions++;
        line = { type: "add", text: b[n]!, oldNumber: null, newNumber: n + 1 };
        if (bMissingNewline && n === b.length - 1) line.noNewline = true;
      }
      lines.push(line);
    }
    const oldLines = oldAt[to]! - oldAt[from]!;
    const newLines = newAt[to]! - newAt[from]!;
    hunks.push({
      // Git numbers an empty side from the line before it.
      oldStart: oldLines ? oldAt[from]! + 1 : oldAt[from]!,
      oldLines,
      newStart: newLines ? newAt[from]! + 1 : newAt[from]!,
      newLines,
      heading: "",
      lines,
    });
    i = to;
  }
  return { hunks, additions, deletions };
}

/**
 * Line diff of two texts, grouped into hunks like `git diff`. A changed
 * span over `MAX_DIFF_LINES` lines on either side, or one that takes too
 * long, shows as removed and re-added lines with `approximate: true`.
 */
export function computeFileDiff(
  oldText: string,
  newText: string,
  contextLines = 3,
): ParsedFileDiff {
  const a = splitText(oldText);
  const b = splitText(newText);
  // Lines become numbers so comparisons are cheap. A last line without a
  // newline differs from the same text with one, as in git.
  const ids = new Map<string, number>();
  const toIds = ({ lines, missingNewline }: typeof a) => {
    const out = new Int32Array(lines.length);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      let id = ids.get(line);
      if (id === undefined) {
        id = ids.size + 1;
        ids.set(line, id);
      }
      out[i] = missingNewline && i === lines.length - 1 ? -id : id;
    }
    return out;
  };
  const left = toIds(a);
  const right = toIds(b);
  let start = 0;
  while (
    start < left.length &&
    start < right.length &&
    left[start] === right[start]
  ) {
    start++;
  }
  let endA = left.length;
  let endB = right.length;
  while (endA > start && endB > start && left[endA - 1] === right[endB - 1]) {
    endA--;
    endB--;
  }
  const middle =
    endA - start <= MAX_DIFF_LINES && endB - start <= MAX_DIFF_LINES
      ? diffSequences(
          left.subarray(start, endA),
          right.subarray(start, endB),
          LINE_DIFF_BUDGET,
        )
      : null;
  const ops = new Uint8Array(
    start +
      (left.length - endA) +
      (middle?.length ?? endA - start + endB - start),
  );
  let at = start;
  if (middle) {
    ops.set(middle, at);
    at += middle.length;
  } else {
    ops.fill(DELETE, at, at + endA - start);
    at += endA - start;
    ops.fill(INSERT, at, at + endB - start);
    at += endB - start;
  }
  const result = buildHunks(
    ops,
    a.lines,
    b.lines,
    a.missingNewline,
    b.missingNewline,
    contextLines,
  );
  return {
    oldPath: null,
    newPath: null,
    path: "",
    status: "modified",
    binary: false,
    ...result,
    ...(!middle && { approximate: true }),
  };
}

const WORD = /\w+|\s+|[^\w\s]+/g;

function tokenOffsets(tokens: readonly string[]) {
  const offsets = new Int32Array(tokens.length + 1);
  for (let i = 0; i < tokens.length; i++) {
    offsets[i + 1] = offsets[i]! + tokens[i]!.length;
  }
  return offsets;
}

/** Join ranges that touch or are separated only by whitespace. */
function mergeRanges(ranges: DiffRange[], line: string): DiffRange[] {
  const merged: [number, number][] = [];
  for (const [start, end] of ranges) {
    const previous = merged[merged.length - 1];
    if (previous && /^\s*$/.test(line.slice(previous[1], start))) {
      previous[1] = end;
    } else merged.push([start, end]);
  }
  return merged;
}

/** The characters of tokens `from` to `to`, as one range. */
const tokenSpan = (
  offsets: Int32Array,
  from: number,
  to: number,
): DiffRange[] => (to > from ? [[offsets[from]!, offsets[to]!]] : []);

/**
 * Which words changed between a removed line and the added line paired with
 * it. Lines over `MAX_DIFF_LINE_LENGTH` get no ranges. When the changed
 * middle has over `MAX_ALIGNMENT_COMPARISONS` token pairs, the whole middle
 * is one range.
 */
export function computeWordDiffRanges(
  oldLine: string,
  newLine: string,
): WordDiffRanges {
  if (
    oldLine === newLine ||
    oldLine.length > MAX_DIFF_LINE_LENGTH ||
    newLine.length > MAX_DIFF_LINE_LENGTH
  ) {
    return { oldRanges: [], newRanges: [] };
  }
  const a = oldLine.match(WORD) ?? [];
  const b = newLine.match(WORD) ?? [];
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const offsetsA = tokenOffsets(a);
  const offsetsB = tokenOffsets(b);
  if ((endA - start) * (endB - start) > MAX_ALIGNMENT_COMPARISONS) {
    return {
      oldRanges: tokenSpan(offsetsA, start, endA),
      newRanges: tokenSpan(offsetsB, start, endB),
    };
  }
  const ids = new Map<string, number>();
  const toIds = (tokens: readonly string[], from: number, to: number) => {
    const out = new Int32Array(to - from);
    for (let i = from; i < to; i++) {
      let id = ids.get(tokens[i]!);
      if (id === undefined) {
        id = ids.size;
        ids.set(tokens[i]!, id);
      }
      out[i - from] = id;
    }
    return out;
  };
  const ops = diffSequences(
    toIds(a, start, endA),
    toIds(b, start, endB),
    Number.POSITIVE_INFINITY,
  )!;
  const oldRanges: DiffRange[] = [];
  const newRanges: DiffRange[] = [];
  let i = start;
  let j = start;
  for (const op of ops) {
    if (op === EQUAL) {
      i++;
      j++;
    } else if (op === DELETE) {
      oldRanges.push([offsetsA[i]!, offsetsA[i + 1]!]);
      i++;
    } else {
      newRanges.push([offsetsB[j]!, offsetsB[j + 1]!]);
      j++;
    }
  }
  return {
    oldRanges: mergeRanges(oldRanges, oldLine),
    newRanges: mergeRanges(newRanges, newLine),
  };
}

/** Shared leading and trailing characters, ignoring indentation. */
function similarity(a: string, b: string) {
  const left = a.trimStart();
  const right = b.trimStart();
  const max = Math.min(left.length, right.length, MAX_DIFF_LINE_LENGTH);
  let prefix = 0;
  while (prefix < max && left.charCodeAt(prefix) === right.charCodeAt(prefix)) {
    prefix++;
  }
  let suffix = 0;
  while (
    suffix < max - prefix &&
    left.charCodeAt(left.length - 1 - suffix) ===
      right.charCodeAt(right.length - 1 - suffix)
  ) {
    suffix++;
  }
  return prefix + suffix;
}

/**
 * Pairs removed and added lines of one change block for side-by-side rows
 * and word diffs. Equal counts pair in order. Otherwise each line of the
 * shorter side goes to its most similar line on the longer side, keeping
 * order, unless that takes over `MAX_ALIGNMENT_COMPARISONS` comparisons.
 * Returns `[removed index, added index]` rows; `null` is an empty cell.
 */
export function alignChangeBlock(
  removed: readonly string[],
  added: readonly string[],
): Array<readonly [number | null, number | null]> {
  const m = removed.length;
  const n = added.length;
  const rows: Array<readonly [number | null, number | null]> = [];
  const fewer = Math.min(m, n);
  const surplus = Math.abs(m - n);
  if (
    m === n ||
    fewer === 0 ||
    fewer * (surplus + 1) > MAX_ALIGNMENT_COMPARISONS
  ) {
    for (let i = 0; i < Math.max(m, n); i++) {
      rows.push([i < m ? i : null, i < n ? i : null]);
    }
    return rows;
  }
  const removedShorter = m < n;
  const short = removedShorter ? removed : added;
  const long = removedShorter ? added : removed;
  const width = surplus + 1;
  // score[i][j]: best total when short line i pairs with long line i + j.
  const score = new Float64Array(fewer * width);
  const from = new Int32Array(fewer * width);
  for (let i = 0; i < fewer; i++) {
    let best = Number.NEGATIVE_INFINITY;
    let bestJ = 0;
    for (let j = 0; j < width; j++) {
      if (i > 0 && score[(i - 1) * width + j]! > best) {
        best = score[(i - 1) * width + j]!;
        bestJ = j;
      }
      score[i * width + j] =
        (i > 0 ? best : 0) + similarity(short[i]!, long[i + j]!);
      from[i * width + j] = bestJ;
    }
  }
  let j = 0;
  for (let k = 1; k < width; k++) {
    if (score[(fewer - 1) * width + k]! > score[(fewer - 1) * width + j]!)
      j = k;
  }
  const shifts = new Int32Array(fewer);
  for (let i = fewer - 1; i >= 0; i--) {
    shifts[i] = j;
    j = from[i * width + j]!;
  }
  const single = (index: number) =>
    removedShorter ? ([null, index] as const) : ([index, null] as const);
  let next = 0;
  for (let i = 0; i < fewer; i++) {
    const target = i + shifts[i]!;
    while (next < target) rows.push(single(next++));
    rows.push(removedShorter ? [i, next] : [next, i]);
    next++;
  }
  while (next < long.length) rows.push(single(next++));
  return rows;
}

// =============================================================================
// Rows: hunks and expanded context, laid out for one mode
// =============================================================================

/** Lines shown per click on Expand up or Expand down. */
const EXPAND_STEP = 20;
/** Gaps this small open automatically. */
const COLLAPSE_THRESHOLD = 2;
const LINE_HEIGHT = 20;
const GAP_HEIGHT = 32;

export interface Expansion {
  fromStart: number;
  fromEnd: number;
}

type DiffRow =
  | {
      kind: "gap";
      gap: number;
      hidden: number;
      /** Can reveal lines above the next hunk. */
      up: boolean;
      /** Can reveal lines below the previous hunk. */
      down: boolean;
      header: string | null;
    }
  | { kind: "line"; line: DiffLine; pair: DiffLine | null }
  | { kind: "split"; left: DiffLine | null; right: DiffLine | null };

function hunkHeader(hunk: DiffHunk) {
  return `@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@${hunk.heading ? ` ${hunk.heading}` : ""}`;
}

/** Old line numbers or new, whichever full text is known, give the hidden context lines. */
interface ContextSource {
  oldLines: readonly string[] | null;
  newLines: readonly string[] | null;
}

export function buildRows(
  diff: ParsedFileDiff,
  mode: ArtifactsDiffMode,
  expansions: ReadonlyMap<number, Expansion>,
  { oldLines, newLines }: ContextSource,
): DiffRow[] {
  const rows: DiffRow[] = [];
  const canExpand = Boolean(oldLines || newLines);
  const pushContext = (oldNumber: number, newNumber: number) => {
    const text = oldLines?.[oldNumber - 1] ?? newLines?.[newNumber - 1] ?? "";
    const line: DiffLine = { type: "context", text, oldNumber, newNumber };
    rows.push(
      mode === "split"
        ? { kind: "split", left: line, right: line }
        : { kind: "line", line, pair: null },
    );
  };
  const pushGap = (
    gap: number,
    from: number,
    to: number,
    offset: number,
    header: string | null,
    up: boolean,
    down: boolean,
  ) => {
    const size = Math.max(0, to - from + 1);
    if (!canExpand) {
      if (header !== null) {
        rows.push({
          kind: "gap",
          gap,
          hidden: size,
          up: false,
          down: false,
          header,
        });
      }
      return;
    }
    if (size === 0) return;
    const expansion = expansions.get(gap);
    let top = down ? Math.min(size, expansion?.fromStart ?? 0) : 0;
    let bottom = up ? Math.min(size - top, expansion?.fromEnd ?? 0) : 0;
    const all = expansion?.fromStart === Number.POSITIVE_INFINITY;
    if (all || size - top - bottom <= COLLAPSE_THRESHOLD) {
      top = size;
      bottom = 0;
    }
    for (let i = 0; i < top; i++) pushContext(from + i, from + i + offset);
    const hidden = size - top - bottom;
    if (hidden > 0) rows.push({ kind: "gap", gap, hidden, up, down, header });
    for (let i = to - bottom + 1; i <= to; i++) pushContext(i, i + offset);
  };
  const pushBlock = (block: DiffLine[]) => {
    const removed = block.filter((line) => line.type === "del");
    const added = block.filter((line) => line.type === "add");
    const pairs = alignChangeBlock(
      removed.map((line) => line.text),
      added.map((line) => line.text),
    );
    if (mode === "split") {
      for (const [r, a] of pairs) {
        rows.push({
          kind: "split",
          left: r === null ? null : removed[r]!,
          right: a === null ? null : added[a]!,
        });
      }
      return;
    }
    const partner = new Map<DiffLine, DiffLine>();
    for (const [r, a] of pairs) {
      if (r !== null && a !== null) {
        partner.set(removed[r]!, added[a]!);
        partner.set(added[a]!, removed[r]!);
      }
    }
    for (const line of block) {
      rows.push({ kind: "line", line, pair: partner.get(line) ?? null });
    }
  };

  let previousOldEnd = 0;
  let offset = 0;
  diff.hunks.forEach((hunk, index) => {
    const oldFirst = hunk.oldLines ? hunk.oldStart : hunk.oldStart + 1;
    const newFirst = hunk.newLines ? hunk.newStart : hunk.newStart + 1;
    offset = newFirst - oldFirst;
    pushGap(
      index,
      previousOldEnd + 1,
      oldFirst - 1,
      offset,
      hunkHeader(hunk),
      true,
      index > 0,
    );
    let block: DiffLine[] = [];
    for (const line of hunk.lines) {
      if (line.type === "context") {
        if (block.length) pushBlock(block);
        block = [];
        if (mode === "split")
          rows.push({ kind: "split", left: line, right: line });
        else rows.push({ kind: "line", line, pair: null });
      } else block.push(line);
    }
    if (block.length) pushBlock(block);
    previousOldEnd = oldFirst + hunk.oldLines - 1;
    // Lines after this hunk are shifted by what it added and removed.
    offset = newFirst + hunk.newLines - (oldFirst + hunk.oldLines);
  });
  if (canExpand && diff.hunks.length) {
    const oldTotal = oldLines ? oldLines.length : newLines!.length - offset;
    pushGap(
      diff.hunks.length,
      previousOldEnd + 1,
      oldTotal,
      offset,
      null,
      false,
      true,
    );
  }
  return rows;
}
