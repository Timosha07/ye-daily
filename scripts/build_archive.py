#!/usr/bin/env python3
"""
Builds the complete, cleaned, date-indexed offline Kanye West quote & tweet archive
for YE DAILY (`ye-daily/data/ye_archive.json`).

Sources:
1. Local curated seed (`curated_seed.json`) — verified iconic tweets & interview quotes.
2. Public GitHub dated tweet archive (`la-mb/kanye-twitter-archive` -> tweets.json, ~3,500 tweets).
3. Public `ajzbc/kanye.rest` (`quotes.json`) — iconic Ye quotes.
4. Optional local raw cache (`data/raw/*.json`) so rebuilds work 100% offline.
"""

from __future__ import annotations

import hashlib
import html
import json
import re
import sys
import urllib.error
import urllib.request
from collections import Counter
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RAW_DIR = DATA_DIR / "raw"
SEED_PATH = ROOT / "scripts" / "curated_seed.json"
OUT_PATH = DATA_DIR / "ye_archive.json"

REMOTE_SOURCES = [
    (
        "kanye_twitter_archive.json",
        "https://raw.githubusercontent.com/la-mb/kanye-twitter-archive/main/tweets.json",
        "https://raw.githubusercontent.com/la-mb/kanye-twitter-archive/master/tweets.json",
    ),
    (
        "kanye_rest_quotes.json",
        "https://raw.githubusercontent.com/ajzbc/kanye.rest/master/quotes.json",
        "https://api.kanye.rest/quotes",
    ),
]

URL_RE = re.compile(r"https?://\S+|pic\.twitter\.com/\S+", re.IGNORECASE)
WHITESPACE_RE = re.compile(r"\s+")
ONLY_MENTIONS_RE = re.compile(r"^(@\w+\s*)+$")
NON_ALPHA_RE = re.compile(r"[^a-z0-9]+")

# Strict blocklist to exclude post-2021 hate-speech / offensive / spam / crypto noise
BLOCKED_SUBSTRINGS = (
    "hitler",
    "nazi",
    "swastika",
    "death con",
    "defcon 3",
    "jewish",
    "jews",
    "antisemit",
    "white lives matter",
    "slavery was a choice",
    "crypto",
    "bitcoin",
    "nft",
    "coinbase",
    "pornhub",
    "onlyfans",
    "fuck ",
    "f***",
    "nigg",
    "bitch",
    "pussy",
    "dick",
    "asshole",
)

# High-signal tag classification rules
TAG_RULES: dict[str, tuple[str, ...]] = {
    "exam": (
        "win", "winner", "winning", "great", "greatness", "champion", "test", "prove",
        "fear", "conquer", "fail", "failure", "ready", "best", "number one", "#1",
        "level", "pressure", "finish", "score", "standard", "impossible", "succeed",
        "success", "victory", "goal", "dream", "believe", "stars", "history", "top",
    ),
    "prep": (
        "work", "focus", "distraction", "discipline", "practice", "study", "learn",
        "craft", "build", "building", "process", "time", "hours", "effort", "start",
        "daily", "every day", "morning", "night", "grind", "detail", "perfect",
        "finish", "prepare", "harder", "faster", "stronger", "execute", "execution",
    ),
    "confidence": (
        "believe", "yourself", "myself", "confidence", "flyness", "shyness", "genius",
        "best", "great", "greatest", "nobody", "no one", "fan of yourself", "king",
        "god", "unstoppable", "lane", "real", "truth", "proud", "superpower", "talent",
        "talented", "amazing", "legend", "iconic", "limit", "ceiling", "overflowing",
    ),
    "creativity": (
        "create", "creative", "art", "artist", "design", "vision", "music", "album",
        "fashion", "culture", "idea", "ideas", "future", "invent", "innovation",
        "beauty", "beautiful", "inspire", "inspired", "inspiration", "studio",
        "style", "minimal", "architecture", "genius", "passion", "soul", "imagination",
    ),
    "resilience": (
        "pain", "fail", "failure", "mistake", "mistakes", "hard", "quit", "quitting",
        "fear", "doubt", "hate", "hated", "haters", "critics", "death", "promised",
        "fall", "rise", "rising", "stronger", "calm", "fight", "struggle", "survive",
        "setback", "never give up", "keep going", "tough", "pressure", "storm",
    ),
    "mindset": (
        "mind", "think", "thinking", "life", "god", "heart", "soul", "peace", "love",
        "truth", "present", "moment", "energy", "time", "perspective", "focus",
        "universe", "human", "world", "free", "freedom", "happy", "happiness",
        "gratitude", "appreciate", "clarity", "vision", "spirit", "ego", "calm",
    ),
    "hustle": (
        "work", "hustle", "money", "rich", "build", "make", "action", "now", "move",
        "push", "forward", "run", "running", "results", "execute", "grind", "dream",
        "dreams", "goal", "goals", "million", "billion", "empire", "company", "team",
        "harder", "faster", "want it", "finish", "history",
    ),
    "funny": (
        "naps", "nap", "freeze to death", "water bottle", "ping pong", "elevator",
        "pillow", "persian rug", "cherub", "bart simpson", "emoji", "emojis", "fonts",
        "marble", "fish tank", "bike", "drone", "sleep", "mirror", "lol", "haha",
        "croissant", "ice cream", "taco", "excel", "bladerunner", "manga", "couch",
        "will ferrell", "may bike", "consolation", "autograph", "book", "bored", "😂",
    ),
    "classic": (
        "water bottle", "ping pong", "elevator", "pillow", "persian rug", "cherub",
        "flight", "tweet", "ice cream", "croissant", "chair", "shoes", "yeezy",
        "kanye", "autograph", "book", "coffee", "taco", "smile", "lol", "haha",
        "drake", "taylor", "bowl", "couch", "hoodie", "shirt", "glasses", "naps",
    ),
}


def download_sources(force: bool = False) -> dict[str, Path]:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    downloaded: dict[str, Path] = {}
    for filename, *urls in REMOTE_SOURCES:
        target = RAW_DIR / filename
        if target.exists() and target.stat().st_size > 100 and not force:
            downloaded[filename] = target
            continue
        for url in urls:
            try:
                req = urllib.request.Request(
                    url,
                    headers={"User-Agent": "YeDailyArchiveBuilder/1.0"},
                )
                with urllib.request.urlopen(req, timeout=20) as resp:
                    raw = resp.read()
                if len(raw) > 100:
                    target.write_bytes(raw)
                    downloaded[filename] = target
                    print(f"[download] OK {filename} ({len(raw):,} bytes) from {url}")
                    break
            except (urllib.error.URLError, TimeoutError, OSError) as exc:
                print(f"[download] Skip {url}: {exc}", file=sys.stderr)
    return downloaded


def clean_text(text: str) -> str:
    if not isinstance(text, str):
        return ""
    s = html.unescape(text)
    s = URL_RE.sub("", s)
    s = s.replace("\u2019", "'").replace("\u2018", "'")
    s = s.replace("\u201c", '"').replace("\u201d", '"')
    s = s.replace("\u00a0", " ")
    s = WHITESPACE_RE.sub(" ", s).strip()
    # Strip leading dot-reply convention like ".@someone ..."
    s = re.sub(r"^\.(?=@)", "", s).strip()
    return s


def normalize_fingerprint(text: str) -> str:
    return NON_ALPHA_RE.sub("", text.lower())


MONTH_MAP = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
}

AP_DATE_RE = re.compile(
    r"(?:Posted\s+)?([A-Za-z]+)\.?\s+(\d{1,2}),\s*(\d{4})",
    re.IGNORECASE,
)


def parse_date(raw_date: object) -> str | None:
    if not raw_date:
        return None
    s = str(raw_date).strip()
    if not s:
        return None
    # ISO YYYY-MM-DD...
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})", s)
    if m:
        return f"{m.group(1)}-{m.group(2)}-{m.group(3)}"
    # AP / PolitiTweet format: "Posted Sept. 24, 2013" or "Posted July 22, 2013"
    m_ap = AP_DATE_RE.search(s)
    if m_ap:
        mon = MONTH_MAP.get(m_ap.group(1).lower().rstrip("."))
        if mon:
            day = int(m_ap.group(2))
            year = int(m_ap.group(3))
            if 1 <= day <= 31 and 2004 <= year <= 2030:
                return f"{year:04d}-{mon:02d}-{day:02d}"
    # Twitter RFC format: "Wed Apr 25 14:22:10 +0000 2018"
    for fmt in (
        "%a %b %d %H:%M:%S %z %Y",
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%dT%H:%M:%S.%fZ",
        "%Y-%m-%dT%H:%M:%SZ",
        "%m/%d/%Y",
        "%b %d, %Y",
    ):
        try:
            dt = datetime.strptime(s, fmt)
            return dt.strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def is_usable_quote(text: str, date_str: str | None) -> bool:
    if not text:
        return False
    low = text.lower()
    if low.startswith("rt @") or low.startswith("rt:"):
        return False
    if ONLY_MENTIONS_RE.match(text):
        return False
    # Exclude direct @replies (almost always lacking context on a widget)
    if text.startswith("@"):
        return False
    if len(text) < 12 or len(text) > 280:
        return False
    # Need enough actual English letters (skip pure numbers / promo codes / emojis)
    letters = sum(ch.isalpha() for ch in text)
    if letters < 10 or (letters / max(len(text), 1)) < 0.55:
        return False
    # Exclude post-2021 controversial era if dated
    if date_str:
        try:
            yr = int(date_str[:4])
            if yr > 2021 or yr < 2004:
                return False
        except ValueError:
            pass
    for bad in BLOCKED_SUBSTRINGS:
        if bad in low:
            return False
    # Skip mundane promo / tour-ticket / street-viewing location spam
    if any(
        noise in low
        for noise in (
            "tickets on sale",
            "available now on",
            "stream now",
            "link in bio",
            "download now",
            "watch live at",
            "tidal.com",
            "yeezysupply",
            "shop.kanyewest",
            "sundayservice.com",
            "pre-order on itunes",
            "in-store today",
            "enter for a chance to win",
            "now available at",
            "available at",
            "on sale now",
            "famous viewings in",
            "starting at ",
            "popup",
            "pop-up",
            "pop up",
            "livestream",
        )
    ):
        return False
    # Skip street-address projection announcements (e.g. "BROADWAY AND 4TH AVE @ 12:00AM")
    if re.search(r"@\s*\d{1,2}:\d{2}\s*(?:am|pm)", low) and any(
        st in low for st in ("street", "avenue", "ave", "blvd", "road", "drive", "plaza", "str ")
    ):
        return False
    # Skip truncated feed-snippet artifacts ending in '...' or ellipsis
    if text.endswith("…"):
        return False
    return True


def classify_tags(text: str, existing: list[str] | None = None) -> list[str]:
    low = text.lower()
    tags: list[str] = list(existing or [])
    for tag, keywords in TAG_RULES.items():
        if tag in tags:
            continue
        for kw in keywords:
            if " " in kw or kw.startswith("#"):
                if kw in low:
                    tags.append(tag)
                    break
            else:
                if re.search(rf"\b{re.escape(kw)}\b", low):
                    tags.append(tag)
                    break
    if not tags:
        tags.append("classic")
    # Preserve deterministic order & deduplicate
    seen: set[str] = set()
    ordered: list[str] = []
    for t in tags:
        if t not in seen:
            seen.add(t)
            ordered.append(t)
    return ordered[:4]


def compute_score(text: str, tags: list[str], source: str, has_date: bool, base_score: int | None = None) -> int:
    if base_score is not None:
        return max(1, min(100, int(base_score)))
    score = 58
    n = len(text)
    # Sweet spot for crisp Medium & Large Home Screen widgets
    if 30 <= n <= 145:
        score += 14
    elif 15 <= n <= 200:
        score += 8
    elif n > 235:
        score -= 6

    # Reward thematic richness (motivational / mindset / creativity / exam signal)
    high_value = {"exam", "confidence", "resilience", "mindset", "prep", "creativity", "hustle"}
    matched_high = len(high_value.intersection(tags))
    score += min(matched_high * 7, 21)

    if source == "tweet" and has_date:
        score += 5
    # Penalize tweets full of @mentions or hashtags
    mentions = text.count("@")
    hashtags = text.count("#")
    score -= mentions * 8
    score -= max(0, hashtags - 1) * 5
    # Slight penalty for ALL CAPS shouting unless short & punchy
    upper_ratio = sum(c.isupper() for c in text) / max(1, sum(c.isalpha() for c in text))
    if upper_ratio > 0.85 and n > 65:
        score -= 8
    return max(25, min(95, score))


def extract_records_from_twitter_archive(path: Path) -> list[dict]:
    raw = json.loads(path.read_text(encoding="utf-8", errors="replace"))
    records: list[dict] = []
    if isinstance(raw, dict) and "tweets" not in raw:
        iterable = list(raw.items())
    elif isinstance(raw, dict):
        iterable = list(enumerate(raw.get("tweets", [])))
    elif isinstance(raw, list):
        iterable = list(enumerate(raw))
    else:
        iterable = []

    for idx, item in iterable:
        if not isinstance(item, dict):
            continue
        # Handle nested {"tweet": {...}} or flat dict formats
        obj = item.get("tweet") if isinstance(item.get("tweet"), dict) else item
        text = (
            obj.get("post_text")
            or obj.get("full_text")
            or obj.get("text")
            or obj.get("content")
            or ""
        )
        date_str = parse_date(
            obj.get("post_date")
            or obj.get("created_at")
            or obj.get("date")
            or obj.get("timestamp")
        )
        tid = str(obj.get("id_str") or obj.get("id") or f"arch_{idx}")
        records.append(
            {
                "id": f"tw_{tid}",
                "text": text,
                "date": date_str,
                "source": "tweet",
            }
        )
    return records


def extract_records_from_yzy_twts(yzy_dir: Path) -> list[dict]:
    """Extracts full dated tweets (with likes/retweets) from downloaded yzy-twts.com year HTML pages."""
    if not yzy_dir.exists():
        return []
    records: list[dict] = []
    decoder = json.JSONDecoder()
    for html_path in sorted(yzy_dir.glob("year_*.html")):
        html_text = html_path.read_text(encoding="utf-8", errors="replace")
        # Reconstruct Next.js RSC flight chunks pushed via self.__next_f.push([1, "..."])
        flight_chunks = re.findall(r'self\.__next_f\.push\(\[1,"((?:\\.|[^"\\])*)"\]\)', html_text)
        joined_parts: list[str] = []
        for raw_chunk in flight_chunks:
            try:
                joined_parts.append(json.loads(f'"{raw_chunk}"'))
            except Exception:
                continue
        stream = "".join(joined_parts)
        idx = stream.find('"tweets":[')
        if idx < 0:
            continue
        arr_start = stream.find("[", idx)
        if arr_start < 0:
            continue
        try:
            tweets_list, _ = decoder.raw_decode(stream, arr_start)
        except Exception as exc:
            print(f"[yzy_twts] Parse warning in {html_path.name}: {exc}", file=sys.stderr)
            continue
        if not isinstance(tweets_list, list):
            continue
        for item in tweets_list:
            if not isinstance(item, dict):
                continue
            text = item.get("text") or ""
            date_str = parse_date(item.get("created_at"))
            tid = str(item.get("id") or "")
            likes = int(item.get("likes") or 0)
            rts = int(item.get("retweets") or 0)
            records.append(
                {
                    "id": f"yz_{tid}" if tid else None,
                    "text": text,
                    "date": date_str,
                    "source": "tweet",
                    "likes": likes,
                    "retweets": rts,
                }
            )
    return records


def extract_records_from_kanye_rest(path: Path) -> list[dict]:
    raw = json.loads(path.read_text(encoding="utf-8", errors="replace"))
    if not isinstance(raw, list):
        return []
    records: list[dict] = []
    for idx, text in enumerate(raw):
        if isinstance(text, str):
            records.append(
                {
                    "id": f"kr_{idx:03d}",
                    "text": text,
                    "date": None,
                    "source": "tweet",
                    "sourceLabel": "Ye Archive",
                }
            )
    return records


def build_archive(download: bool = True) -> dict:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    raw_files = download_sources() if download else {}
    # Also pick up any pre-cached raw files even when --offline is passed
    for filename, *_ in REMOTE_SOURCES:
        p = RAW_DIR / filename
        if p.exists() and p.stat().st_size > 100:
            raw_files[filename] = p

    entries: list[dict] = []
    seen_fp: dict[str, int] = {}

    def add_entry(rec: dict, priority: bool = False) -> None:
        raw_text = rec.get("text", "")
        if not priority and isinstance(raw_text, str):
            if re.search(r"(?:…|\.\.\.)\s*https?://t\.co/", raw_text, re.IGNORECASE):
                return
        text = clean_text(raw_text)
        date_str = parse_date(rec.get("date"))
        if not priority and not is_usable_quote(text, date_str):
            return
        fp = normalize_fingerprint(text)
        if len(fp) < 8:
            return

        source = rec.get("source") or "tweet"
        tags = classify_tags(text, rec.get("tags"))
        score = compute_score(
            text=text,
            tags=tags,
            source=source,
            has_date=bool(date_str),
            base_score=rec.get("score"),
        )
        # Boost iconic high-engagement tweets from yzy-twts.com
        if rec.get("score") is None:
            likes = int(rec.get("likes") or 0)
            rts = int(rec.get("retweets") or 0)
            if likes >= 50000 or rts >= 15000:
                score = min(96, score + 10)
            elif likes >= 10000 or rts >= 3000:
                score = min(95, score + 6)
            elif likes >= 2000 or rts >= 500:
                score = min(94, score + 3)

        compact = {
            "i": rec.get("id") or f"y_{hashlib.sha1(fp.encode()).hexdigest()[:10]}",
            "t": text,
            "d": date_str or "",
            "s": source,
            "g": tags,
            "r": score,
        }
        if rec.get("sourceLabel"):
            compact["l"] = rec["sourceLabel"]

        if fp in seen_fp:
            existing_idx = seen_fp[fp]
            existing = entries[existing_idx]
            # Upgrade undated entry with real date if available
            if not existing["d"] and compact["d"]:
                existing["d"] = compact["d"]
            # Merge tags & keep higher score
            merged_tags = list(dict.fromkeys(existing["g"] + compact["g"]))[:4]
            existing["g"] = merged_tags
            if compact["r"] > existing["r"]:
                existing["r"] = compact["r"]
            return

        seen_fp[fp] = len(entries)
        entries.append(compact)

    # 1. Curated seed first (highest priority, verified dates & scores)
    seed_items = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    for rec in seed_items:
        add_entry(rec, priority=True)

    # 2. Full yzy-twts.com 2010-2020 archive (exact dates + engagement metrics!)
    yzy_records = extract_records_from_yzy_twts(RAW_DIR / "yzy_twts")
    if yzy_records:
        print(f"[build_archive] Loaded {len(yzy_records):,} raw tweets from yzy-twts.com (2010-2020)")
        for rec in yzy_records:
            add_entry(rec, priority=False)

    # 3. Dated Twitter archive (la-mb/kanye-twitter-archive)
    tw_path = raw_files.get("kanye_twitter_archive.json")
    if tw_path:
        for rec in extract_records_from_twitter_archive(tw_path):
            add_entry(rec, priority=False)

    # 4. kanye.rest iconic quotes
    kr_path = raw_files.get("kanye_rest_quotes.json")
    if kr_path:
        for rec in extract_records_from_kanye_rest(kr_path):
            add_entry(rec, priority=False)

    # Sort deterministically: highest score first, then newest date, then id
    entries.sort(key=lambda e: (-e["r"], e["d"] or "0000-00-00", e["i"]))

    # Stats
    dated_count = sum(1 for e in entries if e["d"])
    mmdd_days = {e["d"][5:10] for e in entries if len(e["d"]) == 10}
    tag_counts = Counter(t for e in entries for t in e["g"])
    years = Counter(e["d"][:4] for e in entries if len(e["d"]) == 10)

    payload = {
        "version": 1,
        "generatedAt": datetime.now().strftime("%Y-%m-%d"),
        "count": len(entries),
        "datedCount": dated_count,
        "mmddCoverage": len(mmdd_days),
        "quotes": entries,
    }

    OUT_PATH.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    print(f"[build_archive] Wrote {OUT_PATH} ({OUT_PATH.stat().st_size:,} bytes)")
    print(f"[build_archive] Total quotes: {len(entries)} | Dated: {dated_count} | MM-DD days covered: {len(mmdd_days)}/366")
    print(f"[build_archive] Tags: {dict(tag_counts.most_common())}")
    print(f"[build_archive] Years: {dict(sorted(years.items()))}")
    return payload


if __name__ == "__main__":
    offline_only = "--offline" in sys.argv
    build_archive(download=not offline_only)
