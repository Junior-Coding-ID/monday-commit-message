// Local test for the Commit-Message v2 entry (written in-session).
//
// Runs main.ts, then checks /output/entry.txt is byte-identical to
// answer.txt: exactly 147 bytes, one line, 147 characters, sha256
// ae49d920b5e9f81f61f9d8627152c555411ffa54fa579dee08b6b55e50f2a822.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const EXPECTED_BYTES = 147;
const EXPECTED_SHA256 =
  "ae49d920b5e9f81f61f9d8627152c555411ffa54fa579dee08b6b55e50f2a822";

const failures = [];

function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) {
    failures.push(name);
  }
}

// Storage may carry ONE trailing LF (the GitHub web editor appends one on
// save — the GitHub copy of answer.txt is 148 bytes), so strip at most one
// trailing "\n" and judge the remaining 147 bytes. Two trailing newlines,
// any CR, or any other difference still fails.
const storedAnswer = readFileSync(`${ROOT}answer.txt`);
const answerTrailingLF =
  storedAnswer.length > 0 && storedAnswer[storedAnswer.length - 1] === 0x0a;
const answer = answerTrailingLF
  ? storedAnswer.subarray(0, storedAnswer.length - 1)
  : storedAnswer;
const storage = answerTrailingLF
  ? `${storedAnswer.length} bytes on disk, 1 trailing LF tolerated`
  : `${storedAnswer.length} bytes on disk, no trailing newline`;
execFileSync("node", ["main.ts"], { cwd: ROOT, stdio: "inherit" });
const out = readFileSync("/output/entry.txt");
const text = out.toString("utf8");
const entrySha = createHash("sha256").update(out).digest("hex");

check("judged text is 147 bytes", answer.length === EXPECTED_BYTES, `got ${answer.length} (${storage})`);
check("at most one trailing newline", !answer.toString("utf8").endsWith("\n"), storage);
check("no CR in stored answer", !storedAnswer.includes(0x0d));
check("entry file is 147 bytes", out.length === EXPECTED_BYTES, `got ${out.length}`);
check("entry file byte-identical to answer.txt", out.equals(answer));
check("no CR in entry", !out.includes(0x0d));
check("no trailing newline", !text.endsWith("\n"));
check("entry is one line", !text.includes("\n"));
check(
  "entry is 147 characters",
  [...text].length === EXPECTED_BYTES,
  `got ${[...text].length}`,
);
check(
  "entry sha256 matches expected",
  entrySha === EXPECTED_SHA256,
  `got ${entrySha}`,
);
check("entry opens with fix(rate-limit):", text.startsWith("fix(rate-limit):"));
check("entry ends with a period", text.endsWith("."));

// Summary: the verdict line must show which exact entry was verified,
// so a later read-back can be matched against the FINAL LOCK.
console.log(
  failures.length === 0
    ? `ALL CHECKS PASSED (${out.length} bytes, sha256 ${entrySha.slice(0, 12)}…, ${storage})`
    : `${failures.length} CHECK(S) FAILED`,
);
process.exit(failures.length === 0 ? 0 : 1);
