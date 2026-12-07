#!/usr/bin/env python3
"""
Fetches CC/public-domain era portraits of Kanye West from Wikimedia Commons
(Category:Kanye West in <YEAR>) into ye-daily/data/raw/avatars/.
"""

from __future__ import annotations

import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "data" / "raw" / "avatars"

ERA_YEARS: list[tuple[str, list[int]]] = [
    ("graduation", [2007, 2006, 2005]),
    ("mbdtf", [2009, 2010, 2008]),
    ("yeezus", [2013, 2014, 2011, 2012]),
    ("tlop", [2015, 2016]),
    ("wyoming", [2018, 2017]),
    ("jik", [2019]),
    ("donda", [2020, 2021]),
]

HEADERS = {
    "User-Agent": "YeDailyAvatarFetcher/1.0 (https://github.com/ye-daily; contact@ye-daily.local)"
}


def api_get(params: dict[str, str]) -> dict:
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_candidates_for_year(year: int) -> list[dict]:
    data = api_get(
        {
            "action": "query",
            "format": "json",
            "generator": "categorymembers",
            "gcmtitle": f"Category:Kanye West in {year}",
            "gcmtype": "file",
            "gcmlimit": "25",
            "prop": "imageinfo",
            "iiprop": "url|size|mime",
            "iiurlwidth": "480",
        }
    )
    pages = (data.get("query") or {}).get("pages") or {}
    out = []
    for p in pages.values():
        title = p.get("title", "")
        ii_list = p.get("imageinfo") or []
        if not ii_list:
            continue
        ii = ii_list[0]
        mime = ii.get("mime", "")
        if mime not in ("image/jpeg", "image/png"):
            continue
        w = ii.get("width") or 0
        h = ii.get("height") or 0
        if w < 150 or h < 150:
            continue
        thumb = ii.get("thumburl") or ii.get("url")
        if not thumb:
            continue
        out.append(
            {
                "year": year,
                "title": title,
                "width": w,
                "height": h,
                "url": thumb,
            }
        )
    return out


def score_candidate(c: dict) -> float:
    title = c["title"].lower()
    score = 0.0
    # Prefer solo portraits & cropped headshots
    if "crop" in title or "portrait" in title or "headshot" in title or "closeup" in title:
        score += 35
    if "kanye west" in title:
        score += 10
    # Penalize group shots, distant concert wide shots, merchandise, buildings, logos
    for bad in (
        "kim", "kardashian", "jay-z", "jay z", "trump", "crowd", "stage", "concert",
        "logo", "poster", "shoe", "yeezy", "album", "cover", "signature", "autograph",
        "with ", " and ", " & ", "backstage", "wide", "performing", "tour",
    ):
        if bad in title:
            score -= 18
    # Prefer portrait or square aspect ratio (h >= 0.85 * w)
    ratio = c["height"] / max(1, c["width"])
    if 0.85 <= ratio <= 1.65:
        score += 22
    elif ratio < 0.7:
        score -= 15
    # Prefer decent resolution
    if min(c["width"], c["height"]) >= 400:
        score += 8
    return score


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest: dict[str, dict] = {}
    for era, years in ERA_YEARS:
        candidates: list[dict] = []
        for yr in years:
            try:
                candidates.extend(fetch_candidates_for_year(yr))
            except Exception as exc:
                print(f"[warn] {era} {yr}: {exc}", file=sys.stderr)
        if not candidates:
            print(f"[miss] No Wikimedia files for {era} ({years})")
            continue
        candidates.sort(key=score_candidate, reverse=True)
        # Try top 3 candidates in case one fails to download
        saved = False
        for c in candidates[:3]:
            try:
                req = urllib.request.Request(c["url"], headers=HEADERS)
                with urllib.request.urlopen(req, timeout=25) as resp:
                    raw = resp.read()
                if len(raw) < 2000:
                    continue
                out_path = OUT_DIR / f"{era}.jpg"
                out_path.write_bytes(raw)
                manifest[era] = {
                    "year": c["year"],
                    "title": c["title"],
                    "url": c["url"],
                    "bytes": len(raw),
                }
                print(f"[OK] {era} ({c['year']}): {c['title']} ({len(raw):,} bytes)")
                saved = True
                break
            except Exception as exc:
                print(f"[retry] {era} {c['title']}: {exc}", file=sys.stderr)
        if not saved:
            print(f"[fail] Could not download any portrait for {era}")

    (OUT_DIR / "manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"[done] Downloaded {len(manifest)}/{len(ERA_YEARS)} era avatars.")
    return 0 if manifest else 1


if __name__ == "__main__":
    raise SystemExit(main())
