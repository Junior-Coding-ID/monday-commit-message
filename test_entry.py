#!/usr/bin/env python3
"""test_entry.py — fresh tests for main.ts (v3).

Mirrors test-entry.mjs: each case runs a COPY of main.ts in its own temp
dir with a variant answer.txt.
  A: 114-byte FINAL LOCK            -> exit 0, output byte-exact
  B: 114 bytes + 1 trailing LF      -> exit 0, output byte-exact (tolerated)
  C: 114 bytes + 2 trailing LF      -> exit non-zero (rejected)
  D: line without trailing full stop -> exit non-zero (rejected)
  E: the repo's own answer.txt      -> 114 bytes, sha256 matches FINAL LOCK

Usage: python3 test_entry.py   (exit 0 only if every case behaves as above)
"""

import hashlib
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
LOCK = (
    "fix(nginx): restore the checkout upstream; "
    "Monday's GET /checkout returned 200 because prod routed it to /metrics."
)
LOCK_SHA256 = hashlib.sha256(LOCK.encode("utf-8")).hexdigest()

RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append(ok)
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f" — {detail}" if detail else ""))


def run_main(answer_bytes):
    """Run a copy of main.ts in a temp dir; return (exit_code, output_text)."""
    work = Path(tempfile.mkdtemp(prefix="commit-v3-py-"))
    try:
        shutil.copyfile(HERE / "main.ts", work / "main.ts")
        (work / "answer.txt").write_bytes(answer_bytes)
        out = work / "entry.txt"
        env = dict(os.environ, ENTRY_OUTPUT=str(out))
        proc = subprocess.run(
            ["node", "main.ts"], cwd=work, env=env,
            capture_output=True, text=True,
        )
        out_text = out.read_text(encoding="utf-8") if out.exists() else None
        return proc.returncode, out_text
    finally:
        shutil.rmtree(work, ignore_errors=True)


def main():
    code, out = run_main(LOCK.encode("utf-8"))
    check("A: 114-byte FINAL LOCK exits 0 + byte-exact output",
          code == 0 and out == LOCK, f"status={code}")

    code, out = run_main((LOCK + "\n").encode("utf-8"))
    check("B: 114 bytes + 1 LF exits 0 + byte-exact output",
          code == 0 and out == LOCK, f"status={code}")

    code, _ = run_main((LOCK + "\n\n").encode("utf-8"))
    check("C: 114 bytes + 2 LF exits non-zero", code != 0, f"status={code}")

    bad = "fix(nginx): restore the checkout upstream; Monday's GET /checkout returned 200"
    code, _ = run_main(bad.encode("utf-8"))
    check("D: missing final full stop exits non-zero", code != 0, f"status={code}")

    stored = (HERE / "answer.txt").read_bytes()
    stripped = stored[:-1] if stored.endswith(b"\n") else stored
    sha = hashlib.sha256(stripped).hexdigest()
    check("E: repo answer.txt is 114 bytes, sha256 matches FINAL LOCK",
          len(stored) <= 115 and sha == LOCK_SHA256,
          f"bytes={len(stored)} sha={sha[:12]}…")

    passed = sum(RESULTS)
    print(f"\n{passed}/{len(RESULTS)} cases passed")
    return 0 if passed == len(RESULTS) else 1


if __name__ == "__main__":
    raise SystemExit(main())
