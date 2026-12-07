#!/usr/bin/env python3
"""Downloads 2010-2020 year pages and original PFPs from https://yzy-twts.com/."""

from __future__ import annotations

import sys
import urllib.request
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "data" / "raw" / "yzy_twts"
PFP_DIR = OUT_DIR / "pfps"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
}


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as resp:
        return resp.read()


def main() -> int:
    PFP_DIR.mkdir(parents=True, exist_ok=True)
    for name in ("mbdtf.jpg", "globe.jpg", "jik2.jpg", "blank.jpg"):
        dest = PFP_DIR / name
        if not dest.exists() or dest.stat().st_size < 100:
            raw = fetch(f"https://yzy-twts.com/images/pfps/{name}")
            dest.write_bytes(raw)
            print(f"[PFP OK] {name}: {len(raw):,} bytes")

    for yr in range(2010, 2021):
        dest = OUT_DIR / f"year_{yr}.html"
        if dest.exists() and dest.stat().st_size > 5000:
            print(f"[SKIP cached] year_{yr}.html ({dest.stat().st_size:,} bytes)")
            continue
        try:
            html = fetch(f"https://yzy-twts.com/{yr}").decode("utf-8", errors="replace")
            dest.write_text(html, encoding="utf-8")
            print(f"[OK] year_{yr}.html: {len(html):,} chars")
        except Exception as exc:
            print(f"[WARN] year_{yr}: {exc}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
