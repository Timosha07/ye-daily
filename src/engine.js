/* YE DAILY — Core Quote Selection & Context Engine (Universal JS: Node / Browser / Scriptable) */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.YeEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const CATEGORY_PRIORITY = {
    exam: 100,
    defense: 95,
    deadline: 85,
    interview: 80,
    presentation: 75,
    workout: 60,
    study: 50,
    other: 30,
  };

  const CATEGORY_TAGS = {
    exam: ["exam", "confidence", "resilience", "hustle"],
    defense: ["exam", "confidence", "creativity", "hustle"],
    deadline: ["hustle", "prep", "exam", "resilience"],
    interview: ["confidence", "exam", "mindset", "hustle"],
    presentation: ["confidence", "creativity", "exam", "mindset"],
    workout: ["hustle", "resilience", "prep", "confidence"],
    study: ["prep", "mindset", "hustle", "creativity"],
    other: ["mindset", "confidence", "creativity", "classic"],
  };

  const CATEGORY_BADGES = {
    exam: "EXAM DAY",
    defense: "DEFENSE DAY",
    deadline: "DEADLINE",
    interview: "INTERVIEW",
    presentation: "PRESENTATION",
    workout: "WORKOUT",
    study: "STUDY FOCUS",
    other: "KEY DAY",
  };

  const HIGH_STAKES_CATEGORIES = new Set(["exam", "defense", "deadline", "interview", "presentation"]);

  const ERAS = [
    { key: "graduation", minYear: 2004, maxYear: 2007, label: "College / Graduation Era", years: "2004–2007", displayName: "Kanye West", handle: "@kanyewest" },
    { key: "mbdtf", minYear: 2008, maxYear: 2012, label: "808s / MBDTF Era", years: "2008–2012", displayName: "KANYE WEST", handle: "@kanyewest" },
    { key: "yeezus", minYear: 2013, maxYear: 2014, label: "Yeezus Era", years: "2013–2014", displayName: "KANYE WEST", handle: "@kanyewest" },
    { key: "tlop", minYear: 2015, maxYear: 2017, label: "The Life of Pablo Era", years: "2015–2017", displayName: "KANYE WEST", handle: "@kanyewest" },
    { key: "wyoming", minYear: 2018, maxYear: 2019, label: "Wyoming / ye Era", years: "2018–2019", displayName: "ye", handle: "@kanyewest" },
    { key: "jik", minYear: 2020, maxYear: 2020, label: "Blue Orb / 2020 Era", years: "2020", displayName: "ye", handle: "@kanyewest" },
    { key: "donda", minYear: 2021, maxYear: 2025, label: "Donda Era", years: "2021", displayName: "ye", handle: "@kanyewest" },
  ];

  function getEraForQuote(quote) {
    const d = quote && quote.d ? String(quote.d) : "";
    const yr = d.length >= 4 ? Number(d.slice(0, 4)) : 0;
    if (yr >= 2004) {
      for (const era of ERAS) {
        if (yr >= era.minYear && yr <= era.maxYear) return era;
      }
      if (yr < 2004) return ERAS[0];
      return ERAS[ERAS.length - 1];
    }
    // Undated classic archive entry -> Wyoming / ye era default
    return ERAS[4];
  }

  function defaultState() {
    return {
      version: 1,
      theme: "x-dark", // "x-dark" | "twitter-light" | "donda"
      avatarPack: "twitter", // "twitter" | "portraits"
      onThisDayDefault: true,
      examEveMode: true,
      showBadgeOnWidget: true,
      useAppleCalendar: false,
      insightLang: "both", // "both" | "en" | "ru"
      linkedinWebhookUrl: "https://hooks.zapier.com/hooks/catch/29672073/hiNsTsU91E8r8x1E/",
      linkedinLang: "both", // "both" | "en" | "ru"
      geminiApiKey: "",
      geminiModel: "gemini-4-hydrogen",
      favorites: [],
      pinnedByDate: {},
      rerollByDate: {},
      events: [],
      weeklyClasses: [],
      insightsCache: {}, // { [quoteId]: { eraContextEn, eraContextRu, meaningEn, meaningRu, applyEn, applyRu, source } }
    };
  }

  function normalizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== "object") return base;
    return {
      ...base,
      ...raw,
      favorites: Array.isArray(raw.favorites) ? raw.favorites : [],
      pinnedByDate: raw.pinnedByDate && typeof raw.pinnedByDate === "object" ? raw.pinnedByDate : {},
      rerollByDate: raw.rerollByDate && typeof raw.rerollByDate === "object" ? raw.rerollByDate : {},
      events: Array.isArray(raw.events) ? raw.events : [],
      weeklyClasses: Array.isArray(raw.weeklyClasses) ? raw.weeklyClasses : [],
      insightsCache: raw.insightsCache && typeof raw.insightsCache === "object" ? raw.insightsCache : {},
    };
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatDateISO(date) {
    const d = date instanceof Date ? date : new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function parseISODateUTC(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "").trim());
    if (!m) return null;
    return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  }

  function addDaysISO(iso, deltaDays) {
    const dt = parseISODateUTC(iso);
    if (!dt) return iso;
    dt.setUTCDate(dt.getUTCDate() + deltaDays);
    return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
  }

  // Returns 0 = Sun, 1 = Mon ... 6 = Sat
  function getWeekdayFromISO(iso) {
    const dt = parseISODateUTC(iso);
    return dt ? dt.getUTCDay() : new Date().getDay();
  }

  function formatHumanDate(iso) {
    const dt = parseISODateUTC(iso);
    if (!dt) return "";
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
  }

  function formatShortMonthDay(iso) {
    const dt = parseISODateUTC(iso);
    if (!dt) return "";
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[dt.getUTCMonth()]} ${dt.getUTCDate()}`;
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function buildIndex(quotes) {
    const byId = new Map();
    const byMmdd = new Map();
    for (const q of quotes) {
      byId.set(q.i, q);
      if (q.d && q.d.length === 10 && q.s === "tweet") {
        const mmdd = q.d.slice(5, 10);
        if (!byMmdd.has(mmdd)) byMmdd.set(mmdd, []);
        byMmdd.get(mmdd).push(q);
      }
    }
    for (const list of byMmdd.values()) {
      list.sort((a, b) => (b.r || 0) - (a.r || 0) || (b.d || "").localeCompare(a.d || ""));
    }
    return { byId, byMmdd };
  }

  function rankQuotesByTags(quotes, targetTags, minScore) {
    const tagWeights = new Map();
    targetTags.forEach((t, idx) => tagWeights.set(t, targetTags.length - idx));
    const scored = [];
    for (const q of quotes) {
      const qTags = Array.isArray(q.g) ? q.g : [];
      let matchWeight = 0;
      for (const t of qTags) {
        if (tagWeights.has(t)) matchWeight += tagWeights.get(t);
      }
      if (matchWeight > 0 && (q.r || 0) >= (minScore || 65)) {
        scored.push({
          q,
          rank: matchWeight * 18 + (q.r || 0),
        });
      }
    }
    scored.sort((a, b) => b.rank - a.rank || a.q.i.localeCompare(b.q.i));
    return scored.map((x) => x.q);
  }

  function pickDeterministic(pool, seedKey, offset) {
    if (!pool || pool.length === 0) return null;
    const baseIdx = hashString(seedKey) % pool.length;
    const idx = (baseIdx + Math.max(0, Number(offset) || 0)) % pool.length;
    return pool[idx];
  }

  function pickEventForDate(allEvents, dateISO) {
    const dayEvents = allEvents.filter((e) => e && e.date === dateISO);
    if (dayEvents.length === 0) return null;
    dayEvents.sort((a, b) => {
      const pa = CATEGORY_PRIORITY[a.category] || 30;
      const pb = CATEGORY_PRIORITY[b.category] || 30;
      if (pb !== pa) return pb - pa;
      const ia = Number(a.intensity) || 2;
      const ib = Number(b.intensity) || 2;
      if (ib !== ia) return ib - ia;
      return (b.assignedQuoteId ? 1 : 0) - (a.assignedQuoteId ? 1 : 0);
    });
    return { primary: dayEvents[0], all: dayEvents };
  }

  function resolveQuoteForDate(quotes, rawState, dateISO, externalEvents) {
    if (!Array.isArray(quotes) || quotes.length === 0) {
      return {
        quote: {
          i: "fallback_empty",
          t: "Believe in your flyness... conquer your shyness.",
          d: "2010-08-18",
          s: "tweet",
          g: ["confidence"],
          r: 99,
        },
        mode: "fallback",
        badge: "YE DAILY",
        subtitle: "",
        reason: "",
        onThisDayList: [],
        activeEvent: null,
        dateISO,
      };
    }

    const state = normalizeState(rawState);
    const { byId, byMmdd } = buildIndex(quotes);
    const mmdd = String(dateISO || "").slice(5, 10);
    const onThisDayList = byMmdd.get(mmdd) || [];
    const reroll = Math.max(0, Number(state.rerollByDate[dateISO]) || 0);

    const mergedEvents = [...state.events, ...(Array.isArray(externalEvents) ? externalEvents : [])];
    const todayEvGroup = pickEventForDate(mergedEvents, dateISO);
    const tomorrowISO = addDaysISO(dateISO, 1);
    const tomorrowEvGroup = pickEventForDate(mergedEvents, tomorrowISO);

    // 1. User-Pinned Quote for this exact date
    const pinnedId = state.pinnedByDate[dateISO];
    if (pinnedId && byId.has(pinnedId)) {
      return {
        quote: byId.get(pinnedId),
        mode: "pinned",
        badge: "PINNED",
        subtitle: todayEvGroup ? todayEvGroup.primary.title : "",
        reason: "Pinned by you for this day",
        onThisDayList,
        activeEvent: todayEvGroup ? todayEvGroup.primary : null,
        dayEvents: todayEvGroup ? todayEvGroup.all : [],
        dateISO,
      };
    }

    // 2 & 3. Scheduled Event Today (AI-assigned ID if valid & reroll === 0, else Offline Tag Match)
    if (todayEvGroup) {
      const ev = todayEvGroup.primary;
      const badge = CATEGORY_BADGES[ev.category] || "KEY DAY";
      if (reroll === 0 && ev.assignedQuoteId && byId.has(ev.assignedQuoteId)) {
        return {
          quote: byId.get(ev.assignedQuoteId),
          mode: "event-ai",
          badge,
          subtitle: ev.title || "",
          reason: ev.reason || "Matched by Gemini AI to your schedule",
          onThisDayList,
          activeEvent: ev,
          dayEvents: todayEvGroup.all,
          dateISO,
        };
      }
      const tags = CATEGORY_TAGS[ev.category] || CATEGORY_TAGS.exam;
      const topPool = rankQuotesByTags(quotes, tags, 78).slice(0, 45);
      const pool = topPool.length > 0 ? topPool : quotes.slice(0, 50);
      // If AI quote was at index 0 and user pressed Shuffle, rotate past it cleanly
      const quote = pickDeterministic(pool, `ev:${dateISO}:${ev.category}:${ev.title || ""}`, reroll);
      return {
        quote,
        mode: "event",
        badge,
        subtitle: ev.title || "",
        reason: `Matched for ${badge.toLowerCase()}`,
        onThisDayList,
        activeEvent: ev,
        dayEvents: todayEvGroup.all,
        dateISO,
      };
    }

    // 4. Exam Eve Mode (tomorrow is a high-stakes event)
    if (state.examEveMode && tomorrowEvGroup && HIGH_STAKES_CATEGORIES.has(tomorrowEvGroup.primary.category)) {
      const tom = tomorrowEvGroup.primary;
      const prepPool = rankQuotesByTags(quotes, ["prep", "hustle", "mindset", "exam"], 78).slice(0, 40);
      const quote = pickDeterministic(prepPool.length ? prepPool : quotes.slice(0, 40), `eve:${dateISO}:${tom.title || ""}`, reroll);
      return {
        quote,
        mode: "exam-eve",
        badge: "EXAM EVE · LOCK IN",
        subtitle: `Tomorrow: ${tom.title || tom.category}`,
        reason: "Night-before focus & execution mode",
        onThisDayList,
        activeEvent: tom,
        dayEvents: [],
        dateISO,
      };
    }

    // 5. On This Day in Ye History (default mode for regular days)
    if (state.onThisDayDefault && onThisDayList.length > 0) {
      const idx = reroll % onThisDayList.length;
      const quote = onThisDayList[idx];
      const yr = quote.d ? quote.d.slice(0, 4) : "";
      return {
        quote,
        mode: "on-this-day",
        badge: yr ? `ON THIS DAY · ${yr}` : "ON THIS DAY",
        subtitle: onThisDayList.length > 1 ? `${idx + 1} of ${onThisDayList.length} tweets on ${formatShortMonthDay(dateISO)}` : `Tweeted on ${formatShortMonthDay(dateISO)}`,
        reason: "",
        onThisDayList,
        activeEvent: null,
        dayEvents: [],
        dateISO,
      };
    }

    // 6. Weekly Study Rhythm (heavy class day when On This Day had no historical tweet or is toggled off)
    const weekday = getWeekdayFromISO(dateISO);
    const weekly = state.weeklyClasses.find((w) => Number(w.weekday) === weekday);
    if (weekly && (Number(weekly.intensity) || 1) >= 2) {
      const studyPool = rankQuotesByTags(quotes, ["prep", "mindset", "creativity", "hustle"], 76).slice(0, 45);
      const quote = pickDeterministic(studyPool.length ? studyPool : quotes.slice(0, 50), `weekly:${dateISO}`, reroll);
      const subjLabel = Array.isArray(weekly.subjects) && weekly.subjects.length ? weekly.subjects.slice(0, 3).join(" · ") : "Heavy study schedule";
      return {
        quote,
        mode: "weekly-study",
        badge: "STUDY DAY",
        subtitle: subjLabel,
        reason: "Adapted to your weekly class schedule",
        onThisDayList,
        activeEvent: null,
        dayEvents: [],
        dateISO,
      };
    }

    // 7. Deterministic Daily Classic Fallback (never blank)
    const dailyPool = quotes.filter((q) => (q.r || 0) >= 75);
    const pool = dailyPool.length >= 20 ? dailyPool : quotes;
    const quote = pickDeterministic(pool, `daily:${dateISO}`, reroll);
    return {
      quote,
      mode: "daily",
      badge: "YE DAILY",
      subtitle: "Daily rotation from the archive",
      reason: "",
      onThisDayList,
      activeEvent: null,
      dayEvents: [],
      dateISO,
    };
  }

  /**
   * Builds a compact, high-impact shortlist of authentic quotes for Gemini AI
   * so Gemini selects strictly by real archive ID without inflating token usage.
   */
  function selectCandidatePoolForAI(quotes, maxCount) {
    const limit = maxCount || 64;
    const buckets = ["exam", "prep", "confidence", "resilience", "hustle", "creativity", "mindset"];
    const perBucket = Math.max(6, Math.ceil(limit / buckets.length));
    const chosen = [];
    const seen = new Set();

    for (const tag of buckets) {
      const ranked = rankQuotesByTags(quotes, [tag], 72);
      let taken = 0;
      for (const q of ranked) {
        if (seen.has(q.i)) continue;
        seen.add(q.i);
        chosen.push({ id: q.i, text: q.t, tags: q.g, date: q.d || "" });
        taken++;
        if (taken >= perBucket || chosen.length >= limit) break;
      }
      if (chosen.length >= limit) break;
    }
    return chosen;
  }

  return {
    CATEGORY_PRIORITY,
    CATEGORY_TAGS,
    CATEGORY_BADGES,
    HIGH_STAKES_CATEGORIES,
    ERAS,
    getEraForQuote,
    defaultState,
    normalizeState,
    formatDateISO,
    parseISODateUTC,
    addDaysISO,
    getWeekdayFromISO,
    formatHumanDate,
    formatShortMonthDay,
    buildIndex,
    rankQuotesByTags,
    resolveQuoteForDate,
    selectCandidatePoolForAI,
  };
});
