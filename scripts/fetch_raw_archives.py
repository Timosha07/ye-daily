#!/usr/bin/env python3
"""Downloads public Kanye West tweet & quote archives into ye-daily/data/raw/."""

from __future__ import annotations

import sys
import urllib.error
import urllib.request
from pathlib import Path

RAW_DIR = Path(__file__).resolve().parent.parent / "data" / "raw"

SOURCES = [
    (
        "kanye_twitter_archive.json",
        [
            "https://raw.githubusercontent.com/la-mb/kanye-twitter-archive/main/tweets.json",
            "https://raw.githubusercontent.com/la-mb/kanye-twitter-archive/master/tweets.json",
        ],
    ),
    (
        "kanye_rest_quotes.json",
        [
            "https://raw.githubusercontent.com/ajzbc/kanye.rest/master/quotes.json",
            "https://api.kanye.rest/quotes",
        ],
    ),
]


def main() -> int:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    ok_count = 0
    for filename, urls in SOURCES:
        target = RAW_DIR / filename
        fetched = False
        for url in urls:
            try:
                req = urllib.request.Request(
                    url,
                    headers={"User-Agent": "YeDailyArchiveFetcher/1.0"},
                )
                with urllib.request.urlopen(req, timeout=30) as resp:
                    data = resp.read()
                if len(data) > 100:
                    target.write_bytes(data)
                    print(f"[OK] {filename}: {len(data):,} bytes <- {url}")
                    fetched = True
                    ok_count += 1
                    break
            except (urllib.error.URLError, TimeoutError, OSError) as exc:
                print(f"[MISS] {url}: {exc}", file=sys.stderr)
        if not fetched:
            print(f"[WARN] Could not fetch {filename}", file=sys.stderr)
    return 0 if ok_count > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
