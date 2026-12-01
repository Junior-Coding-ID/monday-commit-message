// monday-commit-message — make.fun "The Monday Morning Commit Message"
// Entrypoint: reads answer.txt (the single 147-character commit message),
// validates it against the kit contract, and writes it byte-identical to
// /output/entry.txt with no trailing newline.
//
// Contract: exactly one line, 147 characters, opening with
// "fix(rate-limit):" and ending with a period. The judged text is the
// entry itself, so the file is written byte-exact: no newline is added.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ENTRY_PATH = fileURLToPath(new URL("./answer.txt", import.meta.url));
const OUTPUT_DIR = "/output";
const OUTPUT_FILE = join(OUTPUT_DIR, "entry.txt");

const EXPECTED_CHARS = 147;
const EXPECTED_SHA256 =
  "ae49d920b5e9f81f61f9d8627152c555411ffa54fa579dee08b6b55e50f2a822";

// Checks the one-line, one-sentence shape of the decoded entry and returns
// it unchanged. Kept separate from the byte/hash checks so a shape drift is
// reported on its own, before any hash comparison.
function checkLineShape(text: string): string {
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("entry must be exactly one line (no CR or LF allowed)");
  }
  if (text.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  if (text.trim() !== text) {
    throw new Error("entry must have no leading or trailing whitespace");
  }
  if (!text.startsWith("fix(rate-limit):")) {
    throw new Error("entry must open with fix(rate-limit):");
  }
  if (!text.endsWith(".")) {
    throw new Error("entry must end with a period");
  }
  if (text.split(".").length - 1 !== 1) {
    throw new Error("entry must be exactly one sentence");
  }
  return text;
}

// Storage note (fix4): the GitHub web editor always appends ONE trailing
// newline on save, so the GitHub copy of answer.txt is 148 bytes while the
// local file is 147 bytes. The judged entry is the same 147-character
// text in both. This entrypoint therefore strips AT MOST ONE trailing LF
// before validating, and writes exactly the stripped 147 bytes. Two
// trailing newlines, any CR, or any other difference is still a hard
// failure — the tolerance is for the editor's single LF only.

// Strips at most one trailing LF (0x0a) from the stored buffer and reports
// whether one was stripped, so the caller can log the storage status.
// Throws if a second trailing LF remains — that is two newlines, not the
// editor's single one — or if any CR byte is present anywhere.
function stripSingleTrailingLF(stored: Buffer): {
  body: Buffer;
  trailingLF: boolean;
} {
  if (stored.includes(0x0d)) {
    throw new Error("entry must use LF only (no CR byte)");
  }
  let body = stored;
  let trailingLF = false;
  if (body.length > 0 && body[body.length - 1] === 0x0a) {
    body = body.subarray(0, body.length - 1);
    trailingLF = true;
  }
  if (body.length > 0 && body[body.length - 1] === 0x0a) {
    throw new Error(
      "entry must not end with two trailing newlines (at most one tolerated)",
    );
  }
  return { body, trailingLF };
}

function validateEntry(raw: Buffer): string {
  if (raw.includes(0x0d)) {
    throw new Error("entry must use LF only (no CR byte)");
  }
  if (raw.length !== EXPECTED_CHARS) {
    throw new Error(
      `entry must be ${EXPECTED_CHARS} bytes, got ${raw.length}`,
    );
  }
  const text = raw.toString("utf8");
  if (text.endsWith("\n")) {
    throw new Error("entry must not end with a trailing newline");
  }
  if ([...text].length !== EXPECTED_CHARS) {
    throw new Error(
      `entry must be ${EXPECTED_CHARS} characters, got ${[...text].length}`,
    );
  }
  checkLineShape(text);
  const sha = createHash("sha256").update(raw).digest("hex");
  if (sha !== EXPECTED_SHA256) {
    throw new Error(`entry sha256 mismatch: got ${sha}`);
  }
  return text;
}

function main(): void {
  const stored = readFileSync(ENTRY_PATH);
  const { body, trailingLF } = stripSingleTrailingLF(stored);
  const text = validateEntry(body);
  const sha = createHash("sha256").update(body).digest("hex");
  mkdirSync(OUTPUT_DIR, { recursive: true });
  // Write the validated bytes exactly, with no trailing newline, so the
  // file is byte-identical to the judged line (147 characters). The kit
  // grades the file byte-for-byte, so write exactly the line and nothing
  // else: no trailing newline, no BOM, no extra whitespace.
  writeFileSync(OUTPUT_FILE, body);
  // Verification summary: the log must show which exact line was written,
  // so a later read-back can be matched against the FINAL LOCK — plus the
  // storage status of the source file (the editor's single trailing LF,
  // if present, is tolerated and reported here, never silently swallowed).
  const storage = trailingLF
    ? `${stored.length} bytes on disk, 1 trailing LF tolerated`
    : `${stored.length} bytes on disk, no trailing newline`;
  console.log(
    `wrote ${[...text].length} chars (${body.length} bytes, sha256 ${sha.slice(0, 12)}…) to ${OUTPUT_FILE} — storage: ${storage}`,
  );
}

main();
