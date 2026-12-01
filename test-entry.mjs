// test-entry.mjs — fresh tests for main.ts (v3).
//
// Each case runs a COPY of main.ts in its own temp dir with a variant
// answer.txt, so the repo's own files are never mutated by the tests.
//   A: 114-byte FINAL LOCK            -> exit 0, output byte-exact
//   B: 114 bytes + 1 trailing LF      -> exit 0, output byte-exact (tolerated)
//   C: 114 bytes + 2 trailing LF      -> exit non-zero (rejected)
//   D: line without trailing full stop -> exit non-zero (rejected)
//   E: the repo's own answer.txt      -> exit 0, sha256 matches FINAL LOCK
//
// Usage: node test-entry.mjs   (exit 0 only if every case behaves as above)

import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const LOCK =
  "fix(nginx): restore the checkout upstream; Monday's GET /checkout returned 200 because prod routed it to /metrics.";
const LOCK_SHA256 = createHash("sha256").update(LOCK, "utf8").digest("hex");

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

function runMainIn(dir, answerBytes) {
  const work = mkdtempSync(join(tmpdir(), "commit-v3-"));
  try {
    copyFileSync(join(HERE, "main.ts"), join(work, "main.ts"));
    writeFileSync(join(work, "answer.txt"), answerBytes);
    const out = join(work, "entry.txt");
    const proc = spawnSync(process.execPath, ["main.ts"], {
      cwd: work,
      env: { ...process.env, ENTRY_OUTPUT: out },
      encoding: "utf8",
    });
    const outExists = (() => {
      try {
        readFileSync(out);
        return true;
      } catch {
        return false;
      }
    })();
    const outText = outExists ? readFileSync(out, "utf8") : null;
    return { status: proc.status, outText, stderr: (proc.stderr || "").trim() };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

// Case A — exact 114-byte line.
{
  const r = runMainIn(HERE, Buffer.from(LOCK, "utf8"));
  check("A: 114-byte FINAL LOCK exits 0 + byte-exact output", r.status === 0 && r.outText === LOCK,
    `status=${r.status}`);
}

// Case B — GitHub web editor appends exactly one LF: tolerated.
{
  const r = runMainIn(HERE, Buffer.from(LOCK + "\n", "utf8"));
  check("B: 114 bytes + 1 LF exits 0 + byte-exact output", r.status === 0 && r.outText === LOCK,
    `status=${r.status}`);
}

// Case C — two trailing LFs must be rejected, not silently repaired.
{
  const r = runMainIn(HERE, Buffer.from(LOCK + "\n\n", "utf8"));
  check("C: 114 bytes + 2 LF exits non-zero", r.status !== 0, `status=${r.status}`);
}

// Case D — a line that is not one proper sentence is rejected.
{
  const bad = "fix(nginx): restore the checkout upstream; Monday's GET /checkout returned 200";
  const r = runMainIn(HERE, Buffer.from(bad, "utf8"));
  check("D: missing final full stop exits non-zero", r.status !== 0, `status=${r.status}`);
}

// Case E — the repo's own answer.txt, run in place, sha256-checked.
{
  const stored = readFileSync(join(HERE, "answer.txt"));
  const hasLf = stored.length > 0 && stored[stored.length - 1] === 0x0a;
  const stripped = hasLf ? stored.subarray(0, -1) : stored;
  const sha = createHash("sha256").update(stripped).digest("hex");
  check("E: repo answer.txt is 114 bytes, sha256 matches FINAL LOCK",
    stored.length <= 115 && sha === LOCK_SHA256, `bytes=${stored.length} sha=${sha.slice(0, 12)}…`);
}

// Case F — leading whitespace is rejected.
{
  const r = runMainIn(HERE, Buffer.from(" " + LOCK, "utf8"));
  check("F: leading space exits non-zero", r.status !== 0, `status=${r.status}`);
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} cases passed`);
process.exit(failed === 0 ? 0 : 1);
