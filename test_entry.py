#!/usr/bin/env python3
"""Validate the v2 commit-message entry: exactly 147 chars, one line, one sentence.

The judged text is the single 147-character line. Storage may carry ONE
trailing LF (the GitHub web editor appends one on save — the GitHub copy is
148 bytes), so the check strips at most one trailing "\\n" and then requires
the remainder to equal the FINAL LOCK byte-for-byte. Any other newline, any
CR, or any other difference fails. The PASS line prints the sha256 of the
judged text so the output itself proves byte-identity.
"""
import hashlib
import sys
from pathlib import Path

ENTRY = Path(__file__).with_name("answer.txt")

FINAL_LOCK = (
    "fix(rate-limit): exempt readiness probes from the shared bucket; "
    "Monday's first 500 requests made every healthy prod pod fail its own "
    "health check."
)

EXPECTED_SHA256 = (
    "ae49d920b5e9f81f61f9d8627152c555411ffa54fa579dee08b6b55e50f2a822"
)


def check(path: Path) -> str:
    raw = path.read_bytes()
    trailing_lf = raw.endswith(b"\n")
    body = raw[:-1] if trailing_lf else raw
    assert b"\r" not in raw, "CR found: file must use LF only"
    assert b"\n" not in body, "more than one trailing newline or an embedded newline"
    text = body.decode("utf-8")
    assert text == FINAL_LOCK, "entry text is not the FINAL LOCK verbatim"
    assert len(text) == 147, f"expected 147 chars, got {len(text)}"
    assert hashlib.sha256(body).hexdigest() == EXPECTED_SHA256, "sha256 mismatch"
    assert text.startswith("fix(rate-limit):"), "must open with fix(rate-limit):"
    assert text.endswith("."), "must end with a period"
    assert text.count(".") == 1, "must be exactly one sentence"
    assert text.strip() == text, "no leading/trailing whitespace"
    status = "1 trailing LF tolerated" if trailing_lf else "no trailing newline"
    return (
        f"PASS: {path.name} is {len(text)} chars, 1 line, 1 sentence "
        f"({len(raw)} bytes on disk, {status}, "
        f"sha256 {hashlib.sha256(body).hexdigest()[:12]})"
    )


def main() -> None:
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else ENTRY
    print(check(target))


if __name__ == "__main__":
    main()
