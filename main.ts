// monday-commit-message — make.fun "The Monday Morning Commit Message"
// Entrypoint: writes the single winning commit message line to /output/entry.txt.
// Contract (kit RULES.txt): /output/entry.txt must be UTF-8 text of
// 1–200 characters, not only whitespace, exactly one sentence in the voice
// of a git commit message explaining why production broke on Monday morning.
// The line below is the parent-decided FINAL LOCK (151 chars, Python-verified).

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY_LINE =
  "fix(metrics): disable the CEO's real-time sales dashboard; at 9am Monday it locked the prod orders table, broke checkout, and reported $0 in real time.";

const OUTPUT_DIR = "/output";
const OUTPUT_FILE = join(OUTPUT_DIR, "entry.txt");

function validateEntry(line: string): void {
  const chars = [...line];
  if (chars.length < 1 || chars.length > 200) {
    throw new Error(`entry must be 1-200 characters, got ${chars.length}`);
  }
  if (line.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  // One sentence: exactly one period, closing the line.
  const periods = [...line].filter((c) => c === ".").length;
  if (periods !== 1 || !line.endsWith(".")) {
    throw new Error(
      `entry must be exactly one sentence, found ${periods} periods`,
    );
  }
}

function main(): void {
  validateEntry(ENTRY_LINE);
  mkdirSync(OUTPUT_DIR, { recursive: true });
  // Write the line exactly, with no trailing newline, so the file is
  // byte-identical to the judged line (151 characters).
  writeFileSync(OUTPUT_FILE, ENTRY_LINE, "utf8");
  console.log(`wrote ${[...ENTRY_LINE].length} chars to ${OUTPUT_FILE}`);
}

main();
