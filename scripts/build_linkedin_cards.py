#!/usr/bin/env python3
"""
Renders 25 ultra-crisp 1080x1080 HD Tweet Card JPEGs (with real yzy-twts.com era PFPs,
verified blue seal, and clean X Dark typography) for the Daily LinkedIn Autopilot workflow.
"""

from __future__ import annotations

import base64
import io
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PFP_DIR = ROOT / "data" / "raw" / "yzy_twts" / "pfps"
OUT_DIR = ROOT / "data" / "linkedin_cards"
OUT_TS = ROOT / "data" / "linkedin_cards.json"

W, H = 1080, 1080

QUOTES = [
    ("c_grammys_2005", "Everybody wanted to know what I would do if I didn't win. I guess we'll never know.", "2005", "Feb 13, 2005 · 47th Grammy Awards", "Kanye West", "mbdtf.jpg"),
    ("c_distraction_2018", "Distraction is the enemy of vision", "2018", "Apr 17, 2018 · Twitter for iPhone", "ye", "globe.jpg"),
    ("c_time_oxford_2015", "Time is the only luxury. It's the only thing you can't get back.", "2015", "Mar 2, 2015 · Oxford Guild Lecture", "KANYE WEST", "mbdtf.jpg"),
    ("c_fan_of_myself_2013", "If you're a Kanye West fan, you're not a fan of me. You're a fan of yourself. You will believe in yourself.", "2013", "Sep 23, 2013 · BBC Radio 1", "KANYE WEST", "mbdtf.jpg"),
    ("c_writing_history_2013", "I feel like I'm too busy writing history to read it.", "2013", "Sep 23, 2013 · BBC Radio 1", "KANYE WEST", "mbdtf.jpg"),
    ("c_pursuit_awesomeness", "I'm on the pursuit of awesomeness, excellence is the bare minimum.", "2013", "Jun 11, 2013 · Ye Archive", "KANYE WEST", "mbdtf.jpg"),
    ("c_protect_create_2018", "You have to protect your ability to create at all cost", "2018", "Apr 17, 2018 · Twitter for iPhone", "ye", "globe.jpg"),
    ("c_giving_up_harder", "For me giving up is way harder than trying.", "2018", "Apr 25, 2018 · Twitter for iPhone", "ye", "globe.jpg"),
    ("c_to_be_great_2018", "to be great is to be misunderstood", "2018", "Apr 24, 2018 · Twitter for iPhone", "ye", "globe.jpg"),
    ("c_foresight_2018", "If your foresight is incredible Stay stubborn to your vision", "2018", "Apr 24, 2018 · Twitter for iPhone", "ye", "globe.jpg"),
    ("c_greatest_award", "My greatest award is what I'm about to do.", "2015", "Mar 2, 2015 · Ye Archive", "KANYE WEST", "mbdtf.jpg"),
    ("c_success_inspiring", "For me, money is not my definition of success. Inspiring people is a definition of success", "2015", "Mar 2, 2015 · Ye Archive", "KANYE WEST", "mbdtf.jpg"),
    ("c_be_amazing", "People always tell you 'Be humble. Be humble.' When was the last time someone told you to be amazing? Be great! Be awesome! Be awesome!", "2013", "Sep 23, 2013 · BBC Radio 1", "KANYE WEST", "mbdtf.jpg"),
    ("c_calm_energized", "I feel calm but energized", "2018", "Apr 20, 2018 · Twitter for iPhone", "ye", "globe.jpg"),
    ("c_cross_the_point", "People say it's enough and I got my point across ... the point isn't across until we cross the point", "2020", "Sep 16, 2020 · Twitter for iPhone", "ye", "jik2.jpg"),
    ("c_shoot_for_stars_2007", "Shoot for the stars, so if you fall you land on a cloud.", "2007", "Sep 11, 2007 · Graduation Era", "Kanye West", "mbdtf.jpg"),
    ("c_everything_im_not_2007", "Everything I'm not made me everything I am.", "2007", "Sep 11, 2007 · Graduation Era", "Kanye West", "mbdtf.jpg"),
    ("c_fear_or_love_2018", "Everything you do in life stems from either fear or love", "2018", "Apr 17, 2018 · Twitter for iPhone", "ye", "globe.jpg"),
    ("c_glass_overflowing", "You can't look at a glass half full or empty if it's overflowing.", "2018", "Apr 21, 2018 · Twitter for iPhone", "ye", "globe.jpg"),
    ("c_comfortable_deserve", "We've gotten comfortable with not having what we deserve", "2020", "Sep 16, 2020 · Twitter for iPhone", "ye", "jik2.jpg"),
    ("c_rising_sun_2012", "Keep your nose out the sky, keep your heart to god, and keep your face to the rising sun.", "2012", "Mar 14, 2012 · Twitter for iPhone", "KANYE WEST", "mbdtf.jpg"),
    ("c_be_fearless_2018", "be fearless. Express what you feel not what you've been programmed to think.", "2018", "Apr 21, 2018 · Twitter for iPhone", "ye", "globe.jpg"),
    ("c_winning_only_option", "Winning is the only option", "2020", "Sep 16, 2020 · Twitter for iPhone", "ye", "jik2.jpg"),
    ("c_appreciate_moment", "If you have the opportunity to play this game of life you need to appreciate every moment. a lot of people don't appreciate the moment until it's passed.", "2016", "Feb 15, 2016 · Twitter for iPhone", "KANYE WEST", "mbdtf.jpg"),
    ("c_wont_stop", "Trust me ... I won't stop", "2020", "Sep 16, 2020 · Twitter for iPhone", "ye", "jik2.jpg"),
]


def load_font(bold: bool, size: int) -> ImageFont.FreeTypeFont:
    candidates = (
        ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf"]
        if bold
        else ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"]
    )
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def wrap_lines(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    cur = ""
    for w in words:
        test = f"{cur} {w}".strip()
        bbox = draw.textbbox((0, 0), test, font=font)
        if bbox[2] - bbox[0] <= max_w:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines or [""]


def draw_verified_badge(draw: ImageDraw.ImageDraw, cx: float, cy: float, r: float) -> None:
    pts = []
    spikes = 10
    for i in range(spikes * 2):
        rad = r if i % 2 == 0 else r * 0.84
        ang = (i * math.pi) / spikes - math.pi / 2
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    draw.polygon(pts, fill=(29, 155, 240))
    draw.line(
        [
            (cx - r * 0.35, cy + r * 0.04),
            (cx - r * 0.10, cy + r * 0.28),
            (cx + r * 0.36, cy - r * 0.26),
        ],
        fill=(255, 255, 255),
        width=max(3, int(round(r * 0.22))),
        joint="curve",
    )


def render_card(text: str, year: str, meta_line: str, display_name: str, pfp_file: str) -> bytes:
    img = Image.new("RGB", (W, H), (0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Subtle centered ambient dark glow
    card_w = 924
    pad_x = 64
    pad_y = 60
    inner_w = card_w - pad_x * 2

    n = len(text)
    q_size = 56 if n <= 45 else 48 if n <= 95 else 42 if n <= 145 else 38
    q_font = load_font(False, q_size)
    name_font = load_font(True, 32)
    handle_font = load_font(False, 26)
    meta_font = load_font(False, 24)
    pill_font = load_font(True, 20)
    mark_font = load_font(True, 20)

    lines = wrap_lines(draw, text, q_font, inner_w)
    line_h = int(q_size * 1.35)
    avatar_d = 88
    gap_h = 44
    gap_q = 44
    footer_h = 44

    card_h = pad_y * 2 + avatar_d + gap_h + len(lines) * line_h + gap_q + footer_h
    card_x = (W - card_w) // 2
    card_y = (H - card_h) // 2

    # Crisp elevated X Dark tweet card
    draw.rounded_rectangle(
        (card_x, card_y, card_x + card_w, card_y + card_h),
        radius=36,
        fill=(9, 10, 13),
        outline=(42, 46, 52),
        width=2,
    )

    hx = card_x + pad_x
    hy = card_y + pad_y

    # Circular real yzy-twts.com era PFP
    pfp_path = PFP_DIR / pfp_file
    with Image.open(pfp_path) as av:
        av = av.convert("RGB").resize((avatar_d, avatar_d), Image.Resampling.LANCZOS)
        mask = Image.new("L", (avatar_d, avatar_d), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, avatar_d - 1, avatar_d - 1), fill=255)
        img.paste(av, (hx, hy), mask)
    draw.ellipse((hx, hy, hx + avatar_d, hy + avatar_d), outline=(52, 56, 62), width=2)

    nx = hx + avatar_d + 22
    draw.text((nx, hy + 8), display_name, font=name_font, fill=(231, 233, 234))
    nb = draw.textbbox((nx, hy + 8), display_name, font=name_font)
    draw_verified_badge(draw, nb[2] + 20, hy + 26, 14)
    draw.text((nx, hy + 46), "@kanyewest", font=handle_font, fill=(113, 118, 123))

    # Year pill top-right
    pill_txt = year
    pb = draw.textbbox((0, 0), pill_txt, font=pill_font)
    pw = (pb[2] - pb[0]) + 36
    ph = 40
    px = card_x + card_w - pad_x - pw
    py = hy + 20
    draw.rounded_rectangle((px, py, px + pw, py + ph), radius=20, fill=(22, 24, 28), outline=(47, 51, 54), width=1)
    draw.text((px + 18, py + 7), pill_txt, font=pill_font, fill=(231, 233, 234))

    # Quote text
    qy = hy + avatar_d + gap_h
    for line in lines:
        draw.text((hx, qy), line, font=q_font, fill=(235, 237, 239))
        qy += line_h

    # Divider + metadata
    fy = hy + avatar_d + gap_h + len(lines) * line_h + gap_q
    draw.line([(hx, fy - 18), (hx + inner_w, fy - 18)], fill=(32, 35, 39), width=2)
    draw.text((hx, fy), meta_line, font=meta_font, fill=(113, 118, 123))

    # Subtle bottom mark
    mb = draw.textbbox((0, 0), "YE DAILY", font=mark_font)
    mw = mb[2] - mb[0]
    draw.text(((W - mw) // 2, H - 62), "YE DAILY", font=mark_font, fill=(72, 76, 82))

    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=82, optimize=True)
    return buf.getvalue()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    cards: dict[str, str] = {}
    total = 0
    for qid, text, year, meta, dname, pfp in QUOTES:
        raw = render_card(text, year, meta, dname, pfp)
        (OUT_DIR / f"{qid}.jpg").write_bytes(raw)
        cards[qid] = base64.b64encode(raw).decode("ascii")
        total += len(raw)
    OUT_TS.write_text(json.dumps(cards, separators=(",", ":")), encoding="utf-8")
    print(f"[build_linkedin_cards] Rendered {len(cards)} HD 1080x1080 cards | raw={total/1024:.1f} KB | json={OUT_TS.stat().st_size/1024:.1f} KB")


if __name__ == "__main__":
    main()
