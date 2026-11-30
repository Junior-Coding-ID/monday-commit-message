// Local contract test for monday-commit-message.
// Runs main.ts, then verifies /output/entry.txt against the kit contract
// (RULES.txt: UTF-8, 1–200 chars, not only whitespace, one sentence)
// and byte-identity with the parent-decided FINAL LOCK.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const EXPECTED =
  "fix(metrics): disable the CEO's real-time sales dashboard; at 9am Monday it locked the prod orders table, broke checkout, and reported $0 in real time.";

const here = dirname(fileURLToPath(import.meta.url));
const OUTPUT_FILE = "/output/entry.txt";

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

execFileSync("node", [join(here, "main.ts")], { stdio: "inherit" });

const data = readFileSync(OUTPUT_FILE);
const text = data.toString("utf8");

check("file is valid UTF-8 (round-trips)", Buffer.from(text, "utf8").equals(data));
check("char count is 151", [...text].length === 151, `got ${[...text].length}`);
check("byte length is 151", data.length === 151, `got ${data.length}`);
check("single line (no CR/LF)", !text.includes("\n") && !text.includes("\r"));
check("not only whitespace", text.trim().length > 0);
check(
  "exactly one sentence (one period, at the end)",
  [...text].filter((c) => c === ".").length === 1 && text.endsWith("."),
);
check("byte-identical to FINAL LOCK", text === EXPECTED);
check(
  "sha256 matches expected",
  createHash("sha256").update(data).digest("hex") ===
    createHash("sha256").update(EXPECTED, "utf8").digest("hex"),
);
check("no trailing newline", !text.endsWith("\n"));

if (failures > 0) {
  console.error(`${failures} check(s) FAILED`);
  process.exit(1);
}
console.log("ALL CHECKS PASSED");
