#!/usr/bin/env python3
"""Validate the v2 commit-message entry: exactly 147 chars, one line, one sentence."""
from pathlib import Path

ENTRY = Path(__file__).with_name("answer.txt")


def main() -> None:
    raw = ENTRY.read_bytes()
    text = raw.decode("utf-8")
    assert "\n" not in text and "\r" not in text, "entry must be a single line"
    assert len(text) == 147, f"expected 147 chars, got {len(text)}"
    assert text.startswith("fix(rate-limit):"), "must open with fix(rate-limit):"
    assert text.endswith("."), "must end with a period"
    assert text.count(".") == 1, "must be exactly one sentence"
    assert text.strip() == text, "no leading/trailing whitespace"
    print(f"PASS: answer.txt is {len(text)} chars, 1 line, 1 sentence")


if __name__ == "__main__":
    main()
