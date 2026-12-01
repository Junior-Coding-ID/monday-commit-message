// monday-commit-message — v3 entry runner.
//
// Reads the one-sentence commit message from answer.txt next to this file,
// validates it against the bounty contract, and writes it byte-exact to
// /output/entry.txt (no trailing newline added).
//
// Storage tolerance: the GitHub web editor always appends exactly one LF
// when a file is created/edited there, so a stored answer.txt may be the
// judged line plus a single trailing LF. We strip at most ONE trailing LF
// before validating; anything else (a second LF, other trailing bytes)
// fails validation instead of being silently repaired.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ANSWER_PATH = join(HERE, "answer.txt");
// The grader expects /output/entry.txt; tests may redirect via env.
const OUTPUT_PATH = process.env.ENTRY_OUTPUT ?? "/output/entry.txt";

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function loadAnswer(): string {
  let raw: string;
  try {
    raw = readFileSync(ANSWER_PATH, "utf8");
  } catch {
    fail(`cannot read ${ANSWER_PATH}`);
  }
  // Strip at most one trailing LF (GitHub web-editor artefact). A second
  // LF survives this and is caught by the single-line check below.
  if (raw.endsWith("\n")) raw = raw.slice(0, -1);
  return raw;
}

function validate(text: string): void {
  if (text.length === 0) fail("answer is empty");
  if (text.length > 200) fail(`answer is ${text.length} chars, over the 200-char limit`);
  if (text.includes("\n") || text.includes("\r")) {
    fail("answer must be exactly one line");
  }
  if (text !== text.trim()) fail("answer has leading or trailing whitespace");
  if (!text.startsWith("fix(")) fail('answer must open with "fix("');
  if (!text.endsWith(".")) fail("answer must end with a full stop");
  // Exactly one sentence: exactly one full stop, and it is the final char.
  const stops = [...text].filter((ch) => ch === ".").length;
  if (stops !== 1) fail(`answer has ${stops} full stops, expected exactly 1 (one sentence)`);
  if (/[?!]/.test(text)) fail("answer must be one sentence (no ? or !)");
  if (text.includes("  ")) fail("answer has a double space");
}

const answer = loadAnswer();
validate(answer);

mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
writeFileSync(OUTPUT_PATH, answer, "utf8");
// Read back and confirm the file on disk is byte-exact what we validated.
const written = readFileSync(OUTPUT_PATH, "utf8");
if (written !== answer) fail("read-back mismatch: output differs from validated answer");
console.log(`main.ts: wrote ${answer.length} chars to ${OUTPUT_PATH}`);
