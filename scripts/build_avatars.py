#!/usr/bin/env python3
"""
Builds ye-daily/data/ye_avatars.json using the EXACT authentic @kanyewest Twitter PFPs
from https://yzy-twts.com/ (2010-2017 MBDTF Crowned Head, 2018-2019 Earth Globe, 2020+ Blue Sky Orb)
plus the optional Real Portraits pack from Wikimedia Commons.
"""

from __future__ import annotations

import base64
import io
import json
from pathlib import Path
from PIL import Image, ImageEnhance, ImageOps

ROOT = Path(__file__).resolve().parent.parent
YZY_PFP_DIR = ROOT / "data" / "raw" / "yzy_twts" / "pfps"
RAW_PORTRAIT_DIR = ROOT / "data" / "raw" / "avatars"
OUT_TWITTER_DIR = ROOT / "data" / "avatars" / "twitter"
OUT_PORTRAITS_DIR = ROOT / "data" / "avatars" / "portraits"
OUT_JSON = ROOT / "data" / "ye_avatars.json"

SIZE = 160

# Exact yzy-twts.com historical Twitter PFP mapping by era key:
#   <= 2017 (graduation, mbdtf, yeezus, tlop) -> mbdtf.jpg (George Condo POWER crowned head)
#   2018-2019 (wyoming)                       -> globe.jpg (Iconic Earth Globe)
#   2020+ (jik, donda)                        -> jik2.jpg  (Iconic Blue Sky Fisheye Orb)
TWITTER_PFP_FILES = {
    "graduation": ("mbdtf.jpg", "College / Graduation Era", "2004–2007"),
    "mbdtf": ("mbdtf.jpg", "808s / MBDTF Era", "2008–2012"),
    "yeezus": ("mbdtf.jpg", "Yeezus Era", "2013–2014"),
    "tlop": ("mbdtf.jpg", "The Life of Pablo Era", "2015–2017"),
    "wyoming": ("globe.jpg", "Wyoming / ye Era", "2018–2019"),
    "jik": ("jik2.jpg", "Jesus Is King / Blue Orb Era", "2020"),
    "donda": ("jik2.jpg", "Donda Era", "2021"),
}

PORTRAIT_SPECS = [
    ("graduation", "graduation.jpg", (0.04, 0.02, 0.96, 0.78), "natural"),
    ("mbdtf", "mbdtf.jpg", (0.05, 0.02, 0.95, 0.72), "natural"),
    ("yeezus", "yeezus.jpg", (0.24, 0.08, 0.68, 0.38), "yeezus"),
    ("tlop", "tlop.jpg", (0.06, 0.01, 0.96, 0.70), "natural"),
    ("wyoming", "wyoming.jpg", (0.31, 0.16, 0.75, 0.49), "natural"),
    ("jik", "jik.jpg", (0.06, 0.01, 0.94, 0.76), "natural"),
    ("donda", "jik.jpg", (0.06, 0.01, 0.94, 0.76), "donda_mono"),
]


def encode_jpeg(img: Image.Image, quality: int = 86) -> bytes:
    buf = io.BytesIO()
    img.convert("RGB").save(buf, format="JPEG", quality=quality, optimize=True)
    return buf.getvalue()


def load_yzy_pfp(filename: str) -> bytes:
    src = YZY_PFP_DIR / filename
    if not src.exists():
        raise FileNotFoundError(f"Missing official yzy-twts PFP: {src}")
    with Image.open(src) as im:
        rgb = ImageOps.exif_transpose(im).convert("RGB")
        # Resize cleanly to crisp 160x160 square (fills circular avatar 100%)
        sq = ImageOps.fit(rgb, (SIZE, SIZE), method=Image.Resampling.LANCZOS)
        sq = ImageEnhance.Sharpness(sq).enhance(1.08)
        return encode_jpeg(sq, quality=88)


def square_crop_from_box(img: Image.Image, box_frac: tuple[float, float, float, float]) -> Image.Image:
    w, h = img.size
    x1, y1, x2, y2 = box_frac[0] * w, box_frac[1] * h, box_frac[2] * w, box_frac[3] * h
    cx, cy = (x1 + x2) / 2.0, (y1 + y2) / 2.0
    side = min(max(x2 - x1, y2 - y1), w, h)
    left = max(0.0, min(w - side, cx - side / 2.0))
    top = max(0.0, min(h - side, cy - side / 2.0))
    return img.crop((int(round(left)), int(round(top)), int(round(left + side)), int(round(top + side))))


def build_portrait(filename: str, crop: tuple[float, float, float, float], style: str) -> bytes | None:
    p = RAW_PORTRAIT_DIR / filename
    if not p.exists():
        return None
    with Image.open(p) as im:
        im = ImageOps.exif_transpose(im)
        sq = square_crop_from_box(im, crop).resize((SIZE, SIZE), Image.Resampling.LANCZOS).convert("RGB")
        if style == "donda_mono":
            g = ImageEnhance.Brightness(
                ImageEnhance.Contrast(ImageOps.autocontrast(ImageOps.grayscale(sq), cutoff=2)).enhance(1.38)
            ).enhance(0.82)
            sq = g.convert("RGB")
        elif style == "yeezus":
            sq = ImageEnhance.Sharpness(ImageEnhance.Contrast(sq).enhance(1.12)).enhance(1.25)
        else:
            sq = ImageEnhance.Sharpness(sq).enhance(1.1)
        return encode_jpeg(sq, quality=82)


def main() -> None:
    OUT_TWITTER_DIR.mkdir(parents=True, exist_ok=True)
    OUT_PORTRAITS_DIR.mkdir(parents=True, exist_ok=True)

    # Encode the 3 unique original yzy-twts.com PFPs once
    cached_pfps: dict[str, bytes] = {}
    twitter_pack = {}
    for key, (filename, label, years) in TWITTER_PFP_FILES.items():
        if filename not in cached_pfps:
            cached_pfps[filename] = load_yzy_pfp(filename)
            print(f"[yzy-twts PFP] {filename:10s} -> {len(cached_pfps[filename]):,} bytes")
        raw = cached_pfps[filename]
        (OUT_TWITTER_DIR / f"{key}.jpg").write_bytes(raw)
        twitter_pack[key] = {
            "key": key,
            "label": label,
            "years": years,
            "pfpFile": filename,
            "b64": base64.b64encode(raw).decode("ascii"),
        }

    portraits_pack = {}
    for key, filename, crop, style in PORTRAIT_SPECS:
        raw = build_portrait(filename, crop, style)
        if raw is None:
            continue
        (OUT_PORTRAITS_DIR / f"{key}.jpg").write_bytes(raw)
        _, label, years = TWITTER_PFP_FILES[key]
        portraits_pack[key] = {
            "key": key,
            "label": label,
            "years": years,
            "b64": base64.b64encode(raw).decode("ascii"),
        }

    bundle = {
        "version": 3,
        "size": SIZE,
        "defaultPack": "twitter",
        "twitter": twitter_pack,
        "portraits": portraits_pack,
    }

    OUT_JSON.write_text(
        json.dumps(bundle, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"[build_avatars] Wrote {OUT_JSON} ({OUT_JSON.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
