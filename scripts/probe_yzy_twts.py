#!/usr/bin/env python3
"""Probes public HTML/assets of https://yzy-twts.com/ (stops cleanly on any block/challenge)."""

from __future__ import annotations

import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "data" / "raw" / "yzy_twts"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/json,*/*",
}


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read()


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    try:
        html = fetch("https://yzy-twts.com/").decode("utf-8", errors="replace")
    except Exception as exc:
        print(f"[ERR] Failed to fetch homepage: {exc}", file=sys.stderr)
        return 1

    if "cf-turnstile" in html.lower() or "just a moment" in html.lower() or "captcha" in html.lower():
        print("[BLOCKED] Anti-bot challenge detected; stopping cleanly.", file=sys.stderr)
        return 2

    (OUT_DIR / "index.html").write_text(html, encoding="utf-8")
    print(f"[OK] Fetched homepage ({len(html):,} chars)")

    # Print image/script/data links found in index.html
    imgs = sorted(set(re.findall(r"""(?:src|href)=["']([^"']+\.(?:png|jpg|jpeg|webp|svg|json|js))["']""", html, re.I)))
    print("[ASSETS]", imgs[:40])
    links = sorted(set(re.findall(r"""href=["']([^"']+)["']""", html, re.I)))
    print("[LINKS]", links[:40])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
