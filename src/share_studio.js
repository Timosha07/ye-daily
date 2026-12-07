/* YE DAILY — HD Social Media Share Card Studio (Instagram, TikTok, Telegram)
 * Pure HTML5 Canvas renderer — 100% offline, up to 1080x1920 crisp PNG export.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.YeShareStudio = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const FORMATS = [
    { id: "story", label: "9:16 Story / TikTok", shortLabel: "9:16", w: 1080, h: 1920 },
    { id: "portrait", label: "4:5 IG Post", shortLabel: "4:5", w: 1080, h: 1350 },
    { id: "square", label: "1:1 Square", shortLabel: "1:1", w: 1080, h: 1080 },
    { id: "telegram", label: "16:10 LinkedIn / TG", shortLabel: "16:10", w: 1280, h: 800 },
  ];

  const STYLES = [
    { id: "x-dark", label: "X Dark" },
    { id: "twitter-light", label: "Twitter Light" },
    { id: "paper", label: "Paper Print" },
    { id: "aura", label: "Yeezy Aura" },
    { id: "donda", label: "Donda Poster" },
  ];

  const ERA_AURA_COLORS = {
    graduation: ["rgba(168, 85, 247, 0.34)", "rgba(245, 158, 11, 0.22)"],
    mbdtf: ["rgba(185, 28, 28, 0.42)", "rgba(217, 119, 6, 0.20)"],
    yeezus: ["rgba(239, 68, 68, 0.35)", "rgba(148, 163, 184, 0.20)"],
    tlop: ["rgba(245, 139, 87, 0.38)", "rgba(180, 83, 9, 0.22)"],
    wyoming: ["rgba(37, 99, 235, 0.36)", "rgba(16, 185, 129, 0.24)"],
    jik: ["rgba(29, 78, 216, 0.46)", "rgba(56, 189, 248, 0.28)"],
    donda: ["rgba(255, 255, 255, 0.14)", "rgba(113, 118, 123, 0.10)"],
  };

  const FONT_SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif';
  const FONT_MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

  function getFormat(id) {
    return FORMATS.find((f) => f.id === id) || FORMATS[0];
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src || typeof Image === "undefined") return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [""];
    const lines = [];
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawVerifiedSeal(ctx, cx, cy, radius, fillHex) {
    // 10-lobe crisp scalloped verified seal
    ctx.save();
    ctx.beginPath();
    const spikes = 10;
    const outerR = radius;
    const innerR = radius * 0.84;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fillHex;
    ctx.fill();

    // White checkmark
    ctx.beginPath();
    ctx.moveTo(cx - radius * 0.36, cy + radius * 0.04);
    ctx.lineTo(cx - radius * 0.1, cy + radius * 0.30);
    ctx.lineTo(cx + radius * 0.38, cy - radius * 0.28);
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = Math.max(2.5, radius * 0.19);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }

  function drawPaperGrain(ctx, w, h) {
    ctx.save();
    // Deterministic lightweight subtle editorial speckle
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.fillStyle = "rgba(30, 24, 18, 0.032)";
    for (let i = 0; i < 1800; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const s = 1 + rand() * 2;
      ctx.fillRect(x, y, s, s);
    }
    ctx.restore();
  }

  function pickQuoteFontSize(textLen, isWide, isDonda) {
    const boost = isDonda ? 1.18 : 1.0;
    const wideScale = isWide ? 0.92 : 1.0;
    let base;
    if (textLen <= 32) base = 64;
    else if (textLen <= 75) base = 54;
    else if (textLen <= 135) base = 46;
    else if (textLen <= 210) base = 40;
    else base = 35;
    return Math.round(base * boost * wideScale);
  }

  async function renderShareCard(canvas, opts) {
    const {
      quote,
      era,
      formatId = "story",
      styleId = "x-dark",
      avatarDataUrl = "",
      badge = "",
      showBadge = true,
      showFooter = true,
      meaningText = "",
      formatHumanDate,
    } = opts || {};

    const fmt = getFormat(formatId);
    const W = fmt.w;
    const H = fmt.h;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const isWide = W > H;
    const isLight = styleId === "twitter-light" || styleId === "paper";
    const isPaper = styleId === "paper";
    const isDonda = styleId === "donda";
    const isAura = styleId === "aura";

    // === 1. BACKGROUND CANVAS ===
    if (isPaper) {
      ctx.fillStyle = "#F3EFE6";
      ctx.fillRect(0, 0, W, H);
      drawPaperGrain(ctx, W, H);
    } else if (styleId === "twitter-light") {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, "#F7F8FA");
      bgGrad.addColorStop(1, "#ECEFF3");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);
    } else if (isAura) {
      ctx.fillStyle = "#040406";
      ctx.fillRect(0, 0, W, H);
      const colors = ERA_AURA_COLORS[(era && era.key) || "wyoming"] || ERA_AURA_COLORS.wyoming;
      const g1 = ctx.createRadialGradient(W * 0.28, H * 0.34, 40, W * 0.28, H * 0.34, Math.max(W, H) * 0.56);
      g1.addColorStop(0, colors[0]);
      g1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, H);

      const g2 = ctx.createRadialGradient(W * 0.78, H * 0.68, 30, W * 0.78, H * 0.68, Math.max(W, H) * 0.48);
      g2.addColorStop(0, colors[1]);
      g2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);
    } else {
      // x-dark or donda
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, W, H);
      if (styleId === "x-dark") {
        const glow = ctx.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.45, Math.max(W, H) * 0.55);
        glow.addColorStop(0, "rgba(255, 255, 255, 0.045)");
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);
      }
    }

    const qText = (quote && quote.t) || "";
    const dateLabel =
      quote && quote.d && typeof formatHumanDate === "function"
        ? formatHumanDate(quote.d)
        : (quote && quote.d) || "";
    const sourceLabel = quote && quote.s === "interview" ? (quote.l || "Interview") : "Twitter for iPhone";
    const metaLine = [dateLabel, sourceLabel].filter(Boolean).join("  ·  ");

    // === 2. DONDA POSTER LAYOUT (stark editorial typography) ===
    if (isDonda) {
      const padX = Math.round(W * 0.11);
      const maxTextW = W - padX * 2;
      const fontSize = pickQuoteFontSize(qText.length, isWide, true);
      const lineHeight = Math.round(fontSize * 1.26);

      ctx.font = `700 ${fontSize}px ${FONT_SANS}`;
      const lines = wrapLines(ctx, qText, maxTextW);
      const textBlockH = lines.length * lineHeight;

      let meaningLines = [];
      const mFontSize = isWide ? 24 : 26;
      const mLineH = Math.round(mFontSize * 1.42);
      if (meaningText) {
        ctx.font = `400 ${mFontSize}px ${FONT_SANS}`;
        meaningLines = wrapLines(ctx, meaningText, maxTextW);
      }

      const totalH =
        (showBadge && badge ? 64 : 0) +
        textBlockH +
        82 +
        (meaningLines.length ? 48 + meaningLines.length * mLineH : 0);
      let y = Math.round((H - totalH) / 2);

      if (showBadge && badge) {
        ctx.font = `700 22px ${FONT_MONO}`;
        ctx.fillStyle = "#8E8E93";
        ctx.textAlign = "left";
        ctx.fillText(String(badge).toUpperCase(), padX, y + 22);
        y += 64;
      }

      ctx.font = `700 ${fontSize}px ${FONT_SANS}`;
      ctx.fillStyle = "#F5F5F5";
      ctx.textAlign = "left";
      for (const line of lines) {
        ctx.fillText(line, padX, y + fontSize);
        y += lineHeight;
      }

      y += 42;
      ctx.font = `600 24px ${FONT_MONO}`;
      ctx.fillStyle = "#71767B";
      ctx.fillText(`— ${(era && era.displayName) || "ye"}${dateLabel ? "   ·   " + dateLabel : ""}`, padX, y + 24);
      y += 40;

      if (meaningLines.length) {
        y += 28;
        ctx.fillStyle = "#242428";
        ctx.fillRect(padX, y, 72, 3);
        y += 26;
        ctx.font = `400 ${mFontSize}px ${FONT_SANS}`;
        ctx.fillStyle = "#A1A1AA";
        for (const ml of meaningLines) {
          ctx.fillText(ml, padX, y + mFontSize);
          y += mLineH;
        }
      }

      if (showFooter) {
        ctx.font = `600 20px ${FONT_MONO}`;
        ctx.fillStyle = "#3F3F46";
        ctx.textAlign = "center";
        ctx.fillText("YE DAILY", W / 2, H - Math.round(H * 0.055));
      }
      return canvas;
    }

    // === 3. TWEET CARD LAYOUT (X Dark / Twitter Light / Paper Print / Yeezy Aura) ===
    const cardW = isWide ? Math.round(W * 0.84) : Math.round(W * 0.86);
    const cardPadX = isWide ? 64 : 62;
    const cardPadY = isWide ? 54 : 60;
    const innerW = cardW - cardPadX * 2;

    const quoteFontSize = pickQuoteFontSize(qText.length, isWide, false);
    const quoteLineH = Math.round(quoteFontSize * 1.36);

    ctx.font = `400 ${quoteFontSize}px ${FONT_SANS}`;
    const quoteLines = wrapLines(ctx, qText, innerW);

    let meaningLines = [];
    const mFontSize = isWide ? 22 : 25;
    const mLineH = Math.round(mFontSize * 1.42);
    if (meaningText) {
      ctx.font = `400 ${mFontSize}px ${FONT_SANS}`;
      meaningLines = wrapLines(ctx, meaningText, innerW - 36);
    }

    const avatarDia = isWide ? 82 : 88;
    const headerH = avatarDia;
    const gapAfterHeader = isWide ? 36 : 44;
    const quoteBlockH = quoteLines.length * quoteLineH;
    const gapAfterQuote = isWide ? 36 : 44;
    const footerH = 44;
    const meaningBoxH = meaningLines.length > 0 ? meaningLines.length * mLineH + 46 : 0;
    const gapBeforeMeaning = meaningBoxH > 0 ? 32 : 0;

    const cardH = cardPadY * 2 + headerH + gapAfterHeader + quoteBlockH + gapAfterQuote + footerH;
    const totalStackH = cardH + gapBeforeMeaning + meaningBoxH;
    const cardX = Math.round((W - cardW) / 2);
    const cardY = Math.round((H - totalStackH) / 2);

    // Card surface + subtle shadow
    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
    if (isLight) {
      ctx.shadowColor = isPaper ? "rgba(38, 28, 16, 0.12)" : "rgba(15, 20, 25, 0.10)";
      ctx.shadowBlur = 64;
      ctx.shadowOffsetY = 24;
      ctx.fillStyle = isPaper ? "#FBF8F1" : "#FFFFFF";
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.lineWidth = 2;
      ctx.strokeStyle = isPaper ? "#DFD7C8" : "#E2E8F0";
      ctx.stroke();
    } else {
      ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      ctx.shadowBlur = 70;
      ctx.shadowOffsetY = 26;
      ctx.fillStyle = isAura ? "rgba(10, 11, 14, 0.84)" : "#08090B";
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.lineWidth = 2;
      ctx.strokeStyle = isAura ? "rgba(255, 255, 255, 0.16)" : "#26292E";
      ctx.stroke();
    }
    ctx.restore();

    const textColor = isLight ? "#0F1419" : "#E7E9EA";
    const mutedColor = isLight ? "#536471" : "#71767B";
    const dividerColor = isLight ? (isPaper ? "#E7DFCF" : "#EFF3F4") : "#202327";

    // Header: Era Avatar + Name + Verified Badge + Handle + Optional Context Pill
    const hx = cardX + cardPadX;
    const hy = cardY + cardPadY;
    const avatarImg = await loadImage(avatarDataUrl);

    ctx.save();
    ctx.beginPath();
    ctx.arc(hx + avatarDia / 2, hy + avatarDia / 2, avatarDia / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    if (avatarImg) {
      ctx.drawImage(avatarImg, hx, hy, avatarDia, avatarDia);
    } else {
      ctx.fillStyle = isLight ? "#0F1419" : "#16181C";
      ctx.fillRect(hx, hy, avatarDia, avatarDia);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 34px ${FONT_SANS}`;
      ctx.textAlign = "center";
      ctx.fillText("ye", hx + avatarDia / 2, hy + avatarDia / 2 + 12);
    }
    ctx.restore();

    // Subtle crisp avatar ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(hx + avatarDia / 2, hy + avatarDia / 2, avatarDia / 2, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = isLight ? "rgba(15, 20, 25, 0.12)" : "rgba(255, 255, 255, 0.14)";
    ctx.stroke();
    ctx.restore();

    const nameX = hx + avatarDia + 22;
    const displayName = (era && era.displayName) || "ye";
    ctx.font = `700 32px ${FONT_SANS}`;
    ctx.fillStyle = textColor;
    ctx.textAlign = "left";
    ctx.fillText(displayName, nameX, hy + 36);
    const nameWidth = ctx.measureText(displayName).width;

    drawVerifiedSeal(ctx, nameX + nameWidth + 22, hy + 25, 14, "#1D9BF0");

    ctx.font = `400 26px ${FONT_SANS}`;
    ctx.fillStyle = mutedColor;
    ctx.fillText((era && era.handle) || "@kanyewest", nameX, hy + 72);

    // Optional top-right context pill
    if (showBadge && badge) {
      const pillText = String(badge).toUpperCase();
      ctx.font = `700 20px ${FONT_MONO}`;
      const pw = ctx.measureText(pillText).width + 36;
      const ph = 40;
      const px = cardX + cardW - cardPadX - pw;
      const py = hy + 18;
      drawRoundedRect(ctx, px, py, pw, ph, 20);
      ctx.fillStyle = isLight ? "#0F1419" : "#16181C";
      ctx.fill();
      if (!isLight) {
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#2F3336";
        ctx.stroke();
      }
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.fillText(pillText, px + pw / 2, py + 27);
      ctx.textAlign = "left";
    }

    // Quote Body
    let qy = hy + headerH + gapAfterHeader;
    ctx.font = `400 ${quoteFontSize}px ${FONT_SANS}`;
    ctx.fillStyle = textColor;
    for (const line of quoteLines) {
      ctx.fillText(line, hx, qy + quoteFontSize * 0.88);
      qy += quoteLineH;
    }

    // Footer Divider + Date / Twitter for iPhone
    const fy = hy + headerH + gapAfterHeader + quoteBlockH + gapAfterQuote;
    ctx.fillStyle = dividerColor;
    ctx.fillRect(hx, fy - 18, innerW, 2);

    ctx.font = `400 24px ${FONT_SANS}`;
    ctx.fillStyle = mutedColor;
    ctx.fillText(metaLine, hx, fy + 22);

    // Optional Meaning / Translation Card underneath
    if (meaningLines.length > 0) {
      const my = cardY + cardH + gapBeforeMeaning;
      drawRoundedRect(ctx, cardX, my, cardW, meaningBoxH, 24);
      ctx.fillStyle = isLight ? "rgba(15, 20, 25, 0.05)" : "rgba(255, 255, 255, 0.06)";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = isLight ? "rgba(15, 20, 25, 0.10)" : "rgba(255, 255, 255, 0.10)";
      ctx.stroke();

      ctx.font = `400 ${mFontSize}px ${FONT_SANS}`;
      ctx.fillStyle = isLight ? "#334155" : "#D4D4D8";
      let ly = my + 24;
      for (const ml of meaningLines) {
        ctx.fillText(ml, cardX + 28, ly + mFontSize * 0.88);
        ly += mLineH;
      }
    }

    // Minimal editorial micro-mark at bottom
    if (showFooter) {
      ctx.font = `600 20px ${FONT_MONO}`;
      ctx.fillStyle = isLight ? "rgba(15, 20, 25, 0.36)" : "rgba(255, 255, 255, 0.28)";
      ctx.textAlign = "center";
      ctx.fillText("YE DAILY", W / 2, H - Math.round(H * 0.048));
    }

    return canvas;
  }

  return {
    FORMATS,
    STYLES,
    getFormat,
    wrapLines,
    pickQuoteFontSize,
    renderShareCard,
  };
});
