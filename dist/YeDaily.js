// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: quote-right;
/*
 * YE DAILY — Native iOS Home Screen Widget & Full App Host for Scriptable
 * Zero sideloading · Zero 7-day re-signing · 100% offline archive · Optional Gemini AI
 *
 * Build artifact: bundled automatically by `node ye-daily/scripts/build_dist.js`.
 */

// --- [module: engine.js] ---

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


// --- [module: schedule_parser.js] ---

/* YE DAILY — Offline Bilingual (RU/EN) Schedule & .ics Parser */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.YeScheduleParser = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MONTH_NAMES = {
    // English
    jan: 1, january: 1,
    feb: 2, february: 2,
    mar: 3, march: 3,
    apr: 4, april: 4,
    may: 5,
    jun: 6, june: 6,
    jul: 7, july: 7,
    aug: 8, august: 8,
    sep: 9, sept: 9, september: 9,
    oct: 10, october: 10,
    nov: 11, november: 11,
    dec: 12, december: 12,
    // Russian (nominative & genitive forms)
    "янв": 1, "январь": 1, "января": 1,
    "фев": 2, "февраль": 2, "февраля": 2,
    "мар": 3, "март": 3, "марта": 3,
    "апр": 4, "апрель": 4, "апреля": 4,
    "май": 5, "мая": 5,
    "июн": 6, "июнь": 6, "июня": 6,
    "июл": 7, "июль": 7, "июля": 7,
    "авг": 8, "август": 8, "августа": 8,
    "сен": 9, "сент": 9, "сентябрь": 9, "сентября": 9,
    "окт": 10, "октябрь": 10, "октября": 10,
    "ноя": 11, "ноябрь": 11, "ноября": 11,
    "дек": 12, "декабрь": 12, "декабря": 12,
  };

  const WEEKDAY_PATTERNS = [
    { day: 1, re: /^(?:mon(?:day)?|пн|пон(?:едельник)?)(?=$|[\s:.\-–—])[\s:.\-–—]*/i },
    { day: 2, re: /^(?:tue(?:s|sday)?|вт|вторник)(?=$|[\s:.\-–—])[\s:.\-–—]*/i },
    { day: 3, re: /^(?:wed(?:nesday)?|ср|среда)(?=$|[\s:.\-–—])[\s:.\-–—]*/i },
    { day: 4, re: /^(?:thu(?:r|rs|rsday)?|чт|четверг)(?=$|[\s:.\-–—])[\s:.\-–—]*/i },
    { day: 5, re: /^(?:fri(?:day)?|пт|пятница)(?=$|[\s:.\-–—])[\s:.\-–—]*/i },
    { day: 6, re: /^(?:sat(?:urday)?|сб|суббота)(?=$|[\s:.\-–—])[\s:.\-–—]*/i },
    { day: 0, re: /^(?:sun(?:day)?|вс|воскресенье)(?=$|[\s:.\-–—])[\s:.\-–—]*/i },
  ];

  const CATEGORY_KEYWORDS = [
    {
      category: "exam",
      intensity: 3,
      words: [
        "exam", "midterm", "final", "finals", "test", "quiz", "sat", "ielts", "toefl", "gmat", "gre",
        "экзамен", "экз", "зачет", "зачёт", "коллоквиум", "контрольная", "к/р", "кр", "тест", "сессия", "рубежка", "рк", "ента", "егэ", "огэ",
      ],
    },
    {
      category: "defense",
      intensity: 3,
      words: ["defense", "thesis", "diploma", "защита", "диплом", "курсовая", "курсач", "проект"],
    },
    {
      category: "deadline",
      intensity: 3,
      words: ["deadline", "due", "submission", "submit", "дедлайн", "сдача", "сдать", "лаба", "лабораторная", "дз"],
    },
    {
      category: "interview",
      intensity: 3,
      words: ["interview", "собеседование", "собес", "оффер", "pitch", "питч"],
    },
    {
      category: "presentation",
      intensity: 2,
      words: ["presentation", "demo", "talk", "speech", "презентация", "выступление", "доклад", "демо"],
    },
    {
      category: "workout",
      intensity: 2,
      words: ["gym", "workout", "training", "match", "race", "run", "тренировка", "зал", "спорт", "матч", "соревнование"],
    },
    {
      category: "study",
      intensity: 2,
      words: ["lecture", "seminar", "class", "lab", "study", "пара", "пары", "лекция", "семинар", "практика", "учеба", "учёба"],
    },
  ];

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function classifyEventText(text) {
    const low = String(text || "").toLowerCase();
    for (const rule of CATEGORY_KEYWORDS) {
      for (const w of rule.words) {
        if (low.includes(w)) {
          return { category: rule.category, intensity: rule.intensity };
        }
      }
    }
    return { category: "other", intensity: 2 };
  }

  function inferYear(month, day, refDateISO) {
    const ref = /^(\d{4})-(\d{2})-(\d{2})$/.exec(refDateISO || "");
    const nowYear = ref ? Number(ref[1]) : new Date().getFullYear();
    const nowMonth = ref ? Number(ref[2]) : new Date().getMonth() + 1;
    // If we're in Nov/Dec and user pastes a Jan/Feb exam date without year, roll into next year
    if (nowMonth >= 11 && month <= 2) return nowYear + 1;
    return nowYear;
  }

  function extractDateFromLine(line, refDateISO) {
    // 1. ISO: 2026-12-15
    let m = /\b(20\d{2})[-./](\d{1,2})[-./](\d{1,2})\b/.exec(line);
    if (m) {
      const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
        return { date: `${y}-${pad2(mo)}-${pad2(d)}`, matched: m[0] };
      }
    }

    // 2. DD.MM.YYYY or DD/MM/YYYY
    m = /\b(\d{1,2})[./](\d{1,2})[./](20\d{2})\b/.exec(line);
    if (m) {
      const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
        return { date: `${y}-${pad2(mo)}-${pad2(d)}`, matched: m[0] };
      }
    }

    // 3. DD.MM (very common in RU schedules: "15.12 Экзамен по матану")
    m = /(?:^|[\s,(])(\d{1,2})\.(\d{1,2})(?=$|[\s,):\-–—])/.exec(line);
    if (m) {
      const d = Number(m[1]), mo = Number(m[2]);
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
        const y = inferYear(mo, d, refDateISO);
        return { date: `${y}-${pad2(mo)}-${pad2(d)}`, matched: `${m[1]}.${m[2]}` };
      }
    }

    // 4. "15 декабря 2026" or "15 дек" or "18 Dec"
    m = /(?:^|[\s,(])(\d{1,2})\s+([A-Za-zА-Яа-яЁё]+)\.?(?:\s+(20\d{2}))?(?=$|[\s,):\-–—])/.exec(line);
    if (m) {
      const d = Number(m[1]);
      const monKey = m[2].toLowerCase();
      const mo = MONTH_NAMES[monKey];
      if (mo && d >= 1 && d <= 31) {
        const y = m[3] ? Number(m[3]) : inferYear(mo, d, refDateISO);
        return { date: `${y}-${pad2(mo)}-${pad2(d)}`, matched: m[0].trim() };
      }
    }

    // 5. "Dec 18" or "December 18, 2026"
    m = /(?:^|[\s,(])([A-Za-zА-Яа-яЁё]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(20\d{2}))?(?=$|[\s,):\-–—])/.exec(line);
    if (m) {
      const monKey = m[1].toLowerCase();
      const mo = MONTH_NAMES[monKey];
      const d = Number(m[2]);
      if (mo && d >= 1 && d <= 31) {
        const y = m[3] ? Number(m[3]) : inferYear(mo, d, refDateISO);
        return { date: `${y}-${pad2(mo)}-${pad2(d)}`, matched: m[0].trim() };
      }
    }

    return null;
  }

  function cleanEventTitle(rawLine, matchedDate) {
    let s = rawLine;
    if (matchedDate) {
      s = s.replace(matchedDate, " ");
    }
    // Remove leading time tokens like "10:00", "09:30 - 11:00"
    s = s.replace(/\b\d{1,2}:\d{2}(?:\s*[-–—]\s*\d{1,2}:\d{2})?\b/g, " ");
    s = s.replace(/^[\s\-–—:|•*]+|[\s\-–—:|•*]+$/g, "");
    s = s.replace(/\s+/g, " ").trim();
    return s || "Scheduled Event";
  }

  function parseFreeformSchedule(rawText, refDateISO) {
    const events = [];
    const weeklyMap = new Map();
    const lines = String(rawText || "")
      .replace(/\r\n/g, "\n")
      .split(/\n|;/)
      .map((l) => l.trim())
      .filter(Boolean);

    let seq = 0;
    for (const line of lines) {
      const dateMatch = extractDateFromLine(line, refDateISO);
      if (dateMatch) {
        const title = cleanEventTitle(line, dateMatch.matched);
        const cls = classifyEventText(title);
        seq++;
        events.push({
          id: `ev_off_${dateMatch.date}_${seq}`,
          date: dateMatch.date,
          title,
          category: cls.category,
          intensity: cls.intensity,
          assignedQuoteId: null,
          reason: "",
          source: "offline-parser",
        });
        continue;
      }

      // Check weekly schedule format ("Mon: Calculus, Algorithms" or "Пн: матан, физика")
      for (const wp of WEEKDAY_PATTERNS) {
        const wm = wp.re.exec(line);
        if (wm) {
          const rest = line.slice(wm[0].length).trim();
          if (rest) {
            const subjects = rest
              .split(/[,/·|]+/)
              .map((s) => s.replace(/\b\d{1,2}:\d{2}\b/g, "").trim())
              .filter(Boolean);
            const prev = weeklyMap.get(wp.day) || [];
            const merged = [...prev, ...subjects];
            weeklyMap.set(wp.day, merged);
          }
          break;
        }
      }
    }

    const weeklyClasses = [];
    for (const [weekday, subjects] of weeklyMap.entries()) {
      weeklyClasses.push({
        weekday,
        subjects,
        intensity: subjects.length >= 3 ? 3 : subjects.length >= 2 ? 2 : 1,
      });
    }
    weeklyClasses.sort((a, b) => a.weekday - b.weekday);

    return { events, weeklyClasses };
  }

  function parseICS(icsText) {
    // Unfold RFC 5545 folded lines (CRLF + space/tab)
    const unfolded = String(icsText || "").replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "");
    const lines = unfolded.replace(/\r\n/g, "\n").split("\n");
    const events = [];
    let inEvent = false;
    let cur = null;
    let seq = 0;

    for (const line of lines) {
      if (line.trim() === "BEGIN:VEVENT") {
        inEvent = true;
        cur = { date: "", title: "" };
        continue;
      }
      if (line.trim() === "END:VEVENT") {
        if (inEvent && cur && cur.date && cur.title) {
          const cls = classifyEventText(cur.title);
          seq++;
          events.push({
            id: `ev_ics_${cur.date}_${seq}`,
            date: cur.date,
            title: cur.title,
            category: cls.category,
            intensity: cls.intensity,
            assignedQuoteId: null,
            reason: "",
            source: "ics",
          });
        }
        inEvent = false;
        cur = null;
        continue;
      }
      if (!inEvent || !cur) continue;

      if (line.startsWith("DTSTART")) {
        const val = line.split(":").slice(1).join(":").trim();
        const m = /^(\d{4})(\d{2})(\d{2})/.exec(val);
        if (m) {
          cur.date = `${m[1]}-${m[2]}-${m[3]}`;
        }
      } else if (line.startsWith("SUMMARY")) {
        const val = line.split(":").slice(1).join(":").trim();
        cur.title = val
          .replace(/\\,/g, ",")
          .replace(/\\;/g, ";")
          .replace(/\\n/gi, " ")
          .trim();
      }
    }

    return { events, weeklyClasses: [] };
  }

  return {
    classifyEventText,
    extractDateFromLine,
    parseFreeformSchedule,
    parseICS,
  };
});


// --- [module: gemini.js] ---

/* YE DAILY — Gemini Interactions API (v1) Multimodal Schedule & Quote Matcher */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.YeGemini = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const INTERACTIONS_ENDPOINT = "https://generativelanguage.googleapis.com/v1/interactions";
  const DEFAULT_MODEL = "gemini-4-hydrogen";

  const SCHEDULE_RESPONSE_SCHEMA = {
    type: "object",
    properties: {
      events: {
        type: "array",
        description: "Specific dated exams, defenses, deadlines, interviews, presentations, or key study dates.",
        items: {
          type: "object",
          properties: {
            date: { type: "string", description: "Date in YYYY-MM-DD format." },
            title: { type: "string", description: "Short clear title of the exam/event in English or concise original." },
            category: {
              type: "string",
              enum: ["exam", "defense", "deadline", "interview", "presentation", "workout", "study", "other"],
            },
            intensity: { type: "integer", description: "1 = light, 2 = medium, 3 = high stakes exam/deadline." },
            assignedQuoteId: {
              type: "string",
              description: "Exact quote id chosen ONLY from the provided candidate list that best motivates for this specific event.",
            },
            reason: {
              type: "string",
              description: "One short punchy English sentence (max 12 words) explaining why this Kanye quote fits the event.",
            },
          },
          required: ["date", "title", "category", "intensity", "assignedQuoteId", "reason"],
        },
      },
      weeklyClasses: {
        type: "array",
        description: "Optional recurring weekly class/study schedule if present.",
        items: {
          type: "object",
          properties: {
            weekday: { type: "integer", description: "0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat" },
            subjects: { type: "array", items: { type: "string" } },
            intensity: { type: "integer", description: "1=light, 2=moderate, 3=heavy study day" },
          },
          required: ["weekday", "subjects", "intensity"],
        },
      },
      summary: {
        type: "string",
        description: "One short English confirmation summary of what was parsed.",
      },
    },
    required: ["events", "weeklyClasses", "summary"],
  };

  function buildScheduleRequestPayload(options) {
    const {
      model = DEFAULT_MODEL,
      scheduleText = "",
      imageBase64 = "",
      imageMimeType = "image/jpeg",
      referenceDateISO = new Date().toISOString().slice(0, 10),
      candidateQuotes = [],
    } = options || {};

    const candidatesBlock = candidateQuotes
      .map((q) => `[${q.id}] (${(q.tags || []).join(",")}) "${q.text}"`)
      .join("\n");

    const promptText = [
      `Today's date is ${referenceDateISO}.`,
      "You are the schedule parser & quote curator for YE DAILY, a Kanye West motivation app.",
      "TASK:",
      "1. Extract every dated exam, defense, deadline, quiz, presentation, interview, workout, or study event from the user's schedule (text and/or image, which may be in Russian, English, or messy university portal formatting).",
      "2. If a recurring weekly timetable (Mon-Sun / Пн-Вс) is shown, extract it into weeklyClasses.",
      "3. For EVERY extracted dated event, pick the SINGLE most fitting authentic Kanye West quote STRICTLY by its exact ID from the CANDIDATE QUOTES list below.",
      "   - NEVER invent or modify a quote.",
      "   - Prefer distinct quote IDs across different events so consecutive exam days feel fresh.",
      "   - For exams/defenses/deadlines, choose high-conviction winning, self-belief, lock-in, or resilience quotes.",
      "   - Infer missing years relative to today's date (if today is late in the year and an event is Jan/Feb, use next year).",
      "",
      scheduleText ? `USER SCHEDULE TEXT:\n${scheduleText}\n` : "USER SCHEDULE TEXT: (see attached schedule image)\n",
      `CANDIDATE QUOTES (use ONLY these exact IDs for assignedQuoteId):\n${candidatesBlock}`,
    ].join("\n");

    const input = [{ type: "text", text: promptText }];
    if (imageBase64) {
      const cleanB64 = String(imageBase64).replace(/^data:[^;]+;base64,/, "").trim();
      if (cleanB64) {
        input.push({
          type: "image",
          data: cleanB64,
          mime_type: imageMimeType || "image/jpeg",
        });
      }
    }

    return {
      model: model || DEFAULT_MODEL,
      store: false,
      input,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: SCHEDULE_RESPONSE_SCHEMA,
      },
    };
  }

  function extractOutputTextFromInteraction(responseJson) {
    if (!responseJson || typeof responseJson !== "object") return "";
    if (typeof responseJson.output_text === "string" && responseJson.output_text.trim()) {
      return responseJson.output_text.trim();
    }

    // Standard Interactions API v1 REST response: steps[] with type === "model_output"
    if (Array.isArray(responseJson.steps)) {
      const chunks = [];
      for (const step of responseJson.steps) {
        if (step && step.type === "model_output" && Array.isArray(step.content)) {
          for (const part of step.content) {
            if (part && part.type === "text" && typeof part.text === "string") {
              chunks.push(part.text);
            }
          }
        }
      }
      if (chunks.length > 0) return chunks.join("\n").trim();
    }

    // Fallback: outputs[] array shape if present
    if (Array.isArray(responseJson.outputs)) {
      const chunks = [];
      for (const out of responseJson.outputs) {
        if (out && out.type === "text" && typeof out.text === "string") {
          chunks.push(out.text);
        }
      }
      if (chunks.length > 0) return chunks.join("\n").trim();
    }

    return "";
  }

  function stripCodeFences(text) {
    const s = String(text || "").trim();
    const m = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(s);
    return m ? m[1].trim() : s;
  }

  function sanitizeParsedSchedule(rawObj, validQuoteIdSet) {
    const allowedCategories = new Set([
      "exam", "defense", "deadline", "interview", "presentation", "workout", "study", "other",
    ]);
    const events = [];
    const rawEvents = Array.isArray(rawObj && rawObj.events) ? rawObj.events : [];
    let seq = 0;

    for (const item of rawEvents) {
      if (!item || typeof item !== "object") continue;
      const date = String(item.date || "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      const title = String(item.title || "").trim() || "Scheduled Event";
      const category = allowedCategories.has(item.category) ? item.category : "other";
      const intensity = Math.max(1, Math.min(3, Number(item.intensity) || 2));
      const candidateId = String(item.assignedQuoteId || "").trim();
      // Hard anti-hallucination guardrail: ONLY keep quote IDs verified in our offline archive
      const assignedQuoteId =
        validQuoteIdSet && validQuoteIdSet.has(candidateId) ? candidateId : null;
      const reason = assignedQuoteId ? String(item.reason || "").trim().slice(0, 140) : "";

      seq++;
      events.push({
        id: `ev_ai_${date}_${seq}`,
        date,
        title,
        category,
        intensity,
        assignedQuoteId,
        reason,
        source: "gemini-ai",
      });
    }

    const weeklyClasses = [];
    const rawWeekly = Array.isArray(rawObj && rawObj.weeklyClasses) ? rawObj.weeklyClasses : [];
    for (const w of rawWeekly) {
      if (!w || typeof w !== "object") continue;
      const weekday = Number(w.weekday);
      if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) continue;
      const subjects = Array.isArray(w.subjects)
        ? w.subjects.map((s) => String(s || "").trim()).filter(Boolean)
        : [];
      if (subjects.length === 0) continue;
      weeklyClasses.push({
        weekday,
        subjects,
        intensity: Math.max(1, Math.min(3, Number(w.intensity) || 2)),
      });
    }

    return {
      events,
      weeklyClasses,
      summary: String((rawObj && rawObj.summary) || `Parsed ${events.length} events`).trim(),
    };
  }

  async function analyzeScheduleWithGemini(options, httpPostJson) {
    const { apiKey, validQuoteIdSet } = options || {};
    if (!apiKey || !String(apiKey).trim()) {
      throw new Error("Missing Gemini API key. Add it in Settings or use Parse Offline.");
    }
    const payload = buildScheduleRequestPayload(options);
    const responseJson = await httpPostJson(INTERACTIONS_ENDPOINT, {
      "Content-Type": "application/json",
      "x-goog-api-key": String(apiKey).trim(),
    }, payload);

    if (responseJson && responseJson.error) {
      const msg = responseJson.error.message || JSON.stringify(responseJson.error);
      throw new Error(`Gemini API error: ${msg}`);
    }

    const outputText = extractOutputTextFromInteraction(responseJson);
    if (!outputText) {
      throw new Error("Gemini API returned an empty response.");
    }

    let parsed;
    try {
      parsed = JSON.parse(stripCodeFences(outputText));
    } catch (err) {
      throw new Error(`Could not parse structured JSON from Gemini: ${err.message}`);
    }

    return sanitizeParsedSchedule(parsed, validQuoteIdSet);
  }

  async function testGeminiConnection(apiKey, model, httpPostJson) {
    if (!apiKey || !String(apiKey).trim()) {
      throw new Error("Enter a Gemini API key first.");
    }
    const payload = {
      model: model || DEFAULT_MODEL,
      store: false,
      input: 'Reply with strictly JSON: {"ok": true, "model": "ready"}',
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            ok: { type: "boolean" },
            model: { type: "string" },
          },
          required: ["ok", "model"],
        },
      },
    };
    const responseJson = await httpPostJson(INTERACTIONS_ENDPOINT, {
      "Content-Type": "application/json",
      "x-goog-api-key": String(apiKey).trim(),
    }, payload);
    if (responseJson && responseJson.error) {
      throw new Error(responseJson.error.message || "Gemini API rejected the key.");
    }
    const text = extractOutputTextFromInteraction(responseJson);
    if (!text) throw new Error("Connected, but response was empty.");
    return { ok: true, model: model || DEFAULT_MODEL, raw: text };
  }

  const EXPLAIN_RESPONSE_SCHEMA = {
    type: "object",
    properties: {
      eraContextEn: { type: "string", description: "1-2 sentences in English about when/why Kanye said this and the historical era context." },
      eraContextRu: { type: "string", description: "1-2 sentences in natural Russian about when/why Kanye said this and the historical era context." },
      meaningEn: { type: "string", description: "2-3 sharp insightful sentences in English explaining what Kanye really meant — his mindset, philosophy, and subtext." },
      meaningRu: { type: "string", description: "2-3 sharp insightful sentences in natural Russian explaining what Kanye really meant — his mindset, philosophy, and subtext." },
      applyEn: { type: "string", description: "1 concrete motivating sentence in English on how the user can apply this mindset today." },
      applyRu: { type: "string", description: "1 concrete motivating sentence in natural Russian on how the user can apply this mindset today." },
    },
    required: ["eraContextEn", "eraContextRu", "meaningEn", "meaningRu", "applyEn", "applyRu"],
  };

  async function explainQuoteWithGemini(options, httpPostJson) {
    const { apiKey, model, quote, era, eventContext } = options || {};
    if (!apiKey || !String(apiKey).trim()) {
      throw new Error("Add your Gemini API key in Settings to run an AI Deep Dive.");
    }
    if (!quote || !quote.t) {
      throw new Error("Missing quote text.");
    }

    const prompt = [
      "You are a hip-hop historian and mindset analyst for YE DAILY.",
      "Explain what Kanye West (Ye) meant in the following authentic tweet/quote, in BOTH English and natural Russian.",
      "Keep the tone sharp, respectful, insightful, and grounded — never cringe or overly generic.",
      "",
      `QUOTE: "${quote.t}"`,
      `DATE: ${quote.d || "Undated archive"}`,
      `SOURCE: ${quote.s === "interview" ? (quote.l || "Interview") : "Twitter (@kanyewest)"}`,
      `ERA: ${(era && era.label) || "Ye Archive"} (${(era && era.years) || ""})`,
      eventContext ? `USER'S CONTEXT TODAY: ${eventContext}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const payload = {
      model: model || DEFAULT_MODEL,
      store: false,
      input: prompt,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: EXPLAIN_RESPONSE_SCHEMA,
      },
    };

    const responseJson = await httpPostJson(
      INTERACTIONS_ENDPOINT,
      {
        "Content-Type": "application/json",
        "x-goog-api-key": String(apiKey).trim(),
      },
      payload
    );

    if (responseJson && responseJson.error) {
      throw new Error(responseJson.error.message || "Gemini API error");
    }

    const text = extractOutputTextFromInteraction(responseJson);
    if (!text) throw new Error("Gemini returned an empty explanation.");

    const parsed = JSON.parse(stripCodeFences(text));
    return {
      eraContextEn: String(parsed.eraContextEn || "").trim(),
      eraContextRu: String(parsed.eraContextRu || "").trim(),
      meaningEn: String(parsed.meaningEn || "").trim(),
      meaningRu: String(parsed.meaningRu || "").trim(),
      applyEn: String(parsed.applyEn || "").trim(),
      applyRu: String(parsed.applyRu || "").trim(),
      source: "gemini-ai",
    };
  }

  return {
    INTERACTIONS_ENDPOINT,
    DEFAULT_MODEL,
    SCHEDULE_RESPONSE_SCHEMA,
    EXPLAIN_RESPONSE_SCHEMA,
    buildScheduleRequestPayload,
    extractOutputTextFromInteraction,
    sanitizeParsedSchedule,
    analyzeScheduleWithGemini,
    testGeminiConnection,
    explainQuoteWithGemini,
  };
});


// --- [module: widget.js] ---

/* YE DAILY — Native Scriptable iOS Home Screen Widget Renderer (Small / Medium / Large)
 * 100% verified Scriptable iOS APIs:
 * - Native WidgetImage.cornerRadius + borderWidth for circular era avatars (ZERO ctx.clip()!)
 * - Native SFSymbol.named("checkmark.seal.fill") for crisp vector Twitter verified badge
 * - Minimal memory footprint well within iOS WidgetKit's ~30MB ceiling
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.YeWidget = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const THEMES = {
    "x-dark": {
      bg: "#000000",
      text: "#E7E9EA",
      muted: "#71767B",
      pillBg: "#16181C",
      pillText: "#E7E9EA",
      alertPillBg: "#FFFFFF",
      alertPillText: "#000000",
      avatarBg: "#16181C",
      avatarBorder: "#2F3336",
      avatarText: "#FFFFFF",
      verified: "#1D9BF0",
      divider: "#2F3336",
    },
    "twitter-light": {
      bg: "#FFFFFF",
      text: "#0F1419",
      muted: "#536471",
      pillBg: "#EFF3F4",
      pillText: "#0F1419",
      alertPillBg: "#0F1419",
      alertPillText: "#FFFFFF",
      avatarBg: "#0F1419",
      avatarBorder: "#CFD9DE",
      avatarText: "#FFFFFF",
      verified: "#1D9BF0",
      divider: "#EFF3F4",
    },
    donda: {
      bg: "#000000",
      text: "#F5F5F5",
      muted: "#6E6E73",
      pillBg: "#141414",
      pillText: "#D1D1D6",
      alertPillBg: "#FFFFFF",
      alertPillText: "#000000",
      avatarBg: "#000000",
      avatarBorder: "#2C2C2E",
      avatarText: "#FFFFFF",
      verified: "#FFFFFF",
      divider: "#1C1C1E",
    },
  };

  // Fallback monogram avatar using ONLY verified Scriptable DrawContext APIs (no clip())
  function drawFallbackMonogram(theme) {
    const size = 80;
    const ctx = new DrawContext();
    ctx.size = new Size(size, size);
    ctx.opaque = false;
    ctx.respectScreenScale = true;

    const rect = new Rect(2, 2, size - 4, size - 4);
    ctx.setFillColor(new Color(theme.avatarBg));
    ctx.fillEllipse(rect);
    ctx.setStrokeColor(new Color(theme.avatarBorder));
    ctx.setLineWidth(2);
    ctx.strokeEllipse(rect);

    ctx.setTextAlignedCenter();
    ctx.setTextColor(new Color(theme.avatarText));
    ctx.setFont(Font.heavySystemFont(30));
    ctx.drawTextInRect("ye", new Rect(0, 22, size, 40));
    return ctx.getImage();
  }

  function addVerifiedBadge(stack, badgeSize, hexColor) {
    if (typeof SFSymbol !== "undefined") {
      try {
        const sym = SFSymbol.named("checkmark.seal.fill");
        if (sym && sym.image) {
          const vImg = stack.addImage(sym.image);
          vImg.imageSize = new Size(badgeSize, badgeSize);
          vImg.tintColor = new Color(hexColor);
          return;
        }
      } catch (_) {}
    }
    // Fallback if SFSymbol unavailable
    const dot = stack.addText("✓");
    dot.font = Font.boldSystemFont(badgeSize);
    dot.textColor = new Color(hexColor);
  }

  function computeQuoteFontSize(textLength, family, isDonda) {
    if (family === "small") {
      if (textLength <= 45) return isDonda ? 15 : 14;
      if (textLength <= 90) return 12;
      if (textLength <= 145) return 11;
      return 10;
    }
    if (family === "large") {
      if (textLength <= 65) return isDonda ? 26 : 23;
      if (textLength <= 130) return isDonda ? 22 : 20;
      if (textLength <= 200) return 17;
      return 15;
    }
    // medium (default 4x2)
    if (textLength <= 55) return isDonda ? 18 : 17;
    if (textLength <= 110) return isDonda ? 16 : 15;
    if (textLength <= 170) return 13;
    return 12;
  }

  function buildTweetFooterMeta(quote, Engine) {
    const parts = [];
    if (quote.d) {
      parts.push(Engine.formatHumanDate(quote.d));
    }
    if (quote.s === "interview") {
      parts.push(quote.l || "Interview");
    } else {
      parts.push("Twitter for iPhone");
    }
    return parts.join(" · ");
  }

  function createWidget(resolved, state, Engine, avatarImage) {
    const family =
      typeof config !== "undefined" && config.widgetFamily
        ? config.widgetFamily
        : "medium";
    const safeState = state || {};
    const themeKey = THEMES[safeState.theme] ? safeState.theme : "x-dark";
    const theme = THEMES[themeKey];
    const isDonda = themeKey === "donda";
    const quote = (resolved && resolved.quote) || {
      i: "fallback",
      t: "Believe in your flyness... conquer your shyness.",
      d: "2010-08-18",
      s: "tweet",
    };
    const era =
      Engine && typeof Engine.getEraForQuote === "function"
        ? Engine.getEraForQuote(quote)
        : { displayName: "ye", handle: "@kanyewest" };
    const isHighStakes =
      resolved &&
      (resolved.mode === "event-ai" ||
        resolved.mode === "event" ||
        resolved.mode === "exam-eve");
    const showBadge = safeState.showBadgeOnWidget !== false;

    const widget = new ListWidget();
    widget.backgroundColor = new Color(theme.bg);
    widget.url = "scriptable:///run/YeDaily";

    // Refresh every 60 min (and at 00:05 next morning)
    const now = new Date();
    const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 5, 0);
    widget.refreshAfterDate = inOneHour < nextMidnight ? inOneHour : nextMidnight;

    if (family === "small") {
      widget.setPadding(12, 13, 12, 13);
    } else if (family === "large") {
      widget.setPadding(18, 20, 18, 20);
    } else {
      widget.setPadding(14, 16, 13, 16);
    }

    // === DONDA MINIMAL THEME ===
    if (isDonda) {
      if (showBadge && resolved && resolved.badge) {
        const topRow = widget.addStack();
        topRow.layoutHorizontally();
        topRow.centerAlignContent();
        const badgeText = topRow.addText(String(resolved.badge).toUpperCase());
        badgeText.font = Font.semiboldMonospacedSystemFont(family === "small" ? 9 : 10);
        badgeText.textColor = new Color(isHighStakes ? "#FFFFFF" : theme.muted);
        badgeText.lineLimit = 1;
        topRow.addSpacer();
        if (family !== "small" && resolved.subtitle && isHighStakes) {
          const sub = topRow.addText(resolved.subtitle);
          sub.font = Font.mediumSystemFont(10);
          sub.textColor = new Color(theme.muted);
          sub.lineLimit = 1;
        }
        widget.addSpacer(family === "large" ? 16 : 8);
      }

      widget.addSpacer();
      const body = widget.addText(quote.t);
      body.font = Font.boldSystemFont(computeQuoteFontSize(quote.t.length, family, true));
      body.textColor = new Color(theme.text);
      body.minimumScaleFactor = 0.72;
      body.lineLimit = family === "small" ? 6 : family === "large" ? 11 : 5;
      widget.addSpacer();

      const footer = widget.addStack();
      footer.layoutHorizontally();
      footer.centerAlignContent();
      const sig = footer.addText("— ye");
      sig.font = Font.semiboldSystemFont(family === "small" ? 10 : 12);
      sig.textColor = new Color(theme.muted);
      footer.addSpacer();
      if (quote.d) {
        const dt = footer.addText(family === "small" ? quote.d.slice(0, 4) : Engine.formatHumanDate(quote.d));
        dt.font = Font.regularSystemFont(family === "small" ? 10 : 11);
        dt.textColor = new Color(theme.muted);
      }
      return widget;
    }

    // === X DARK / TWITTER LIGHT AUTHENTIC TWEET CARD ===
    const header = widget.addStack();
    header.layoutHorizontally();
    header.centerAlignContent();

    const avatarSize = family === "small" ? 24 : family === "large" ? 38 : 32;
    const rawImg = avatarImage || drawFallbackMonogram(theme);
    const avatarNode = header.addImage(rawImg);
    avatarNode.imageSize = new Size(avatarSize, avatarSize);
    avatarNode.cornerRadius = Math.round(avatarSize / 2);
    avatarNode.borderWidth = 1;
    avatarNode.borderColor = new Color(theme.avatarBorder);

    header.addSpacer(family === "small" ? 6 : 9);

    const authorCol = header.addStack();
    authorCol.layoutVertically();

    const nameRow = authorCol.addStack();
    nameRow.layoutHorizontally();
    nameRow.centerAlignContent();
    const displayName = nameRow.addText(era.displayName || "ye");
    displayName.font = Font.boldSystemFont(family === "small" ? 12 : family === "large" ? 15 : 14);
    displayName.textColor = new Color(theme.text);
    displayName.lineLimit = 1;

    nameRow.addSpacer(4);
    const badgeSize = family === "small" ? 12 : 14;
    addVerifiedBadge(nameRow, badgeSize, theme.verified);

    if (family !== "small") {
      const handle = authorCol.addText(era.handle || "@kanyewest");
      handle.font = Font.regularSystemFont(family === "large" ? 12 : 11);
      handle.textColor = new Color(theme.muted);
    }

    header.addSpacer();

    if (showBadge && resolved && resolved.badge && family !== "small") {
      const pill = header.addStack();
      pill.backgroundColor = new Color(isHighStakes ? theme.alertPillBg : theme.pillBg);
      pill.cornerRadius = 10;
      pill.setPadding(3, 8, 3, 8);
      const pillLabel = pill.addText(resolved.badge);
      pillLabel.font = Font.boldSystemFont(9);
      pillLabel.textColor = new Color(isHighStakes ? theme.alertPillText : theme.pillText);
      pillLabel.lineLimit = 1;
    }

    widget.addSpacer(family === "small" ? 7 : family === "large" ? 14 : 9);

    // Tweet body text
    const tweetText = widget.addText(quote.t);
    tweetText.font = Font.regularSystemFont(computeQuoteFontSize(quote.t.length, family, false));
    tweetText.textColor = new Color(theme.text);
    tweetText.minimumScaleFactor = 0.72;
    tweetText.lineLimit = family === "small" ? 5 : family === "large" ? 10 : 5;

    widget.addSpacer();

    // Context subtitle banner on Large widget
    if (resolved && resolved.subtitle && isHighStakes && family === "large") {
      const ctxStack = widget.addStack();
      ctxStack.backgroundColor = new Color(theme.pillBg);
      ctxStack.cornerRadius = 8;
      ctxStack.setPadding(6, 10, 6, 10);
      const ctxText = ctxStack.addText(resolved.subtitle);
      ctxText.font = Font.mediumSystemFont(12);
      ctxText.textColor = new Color(theme.text);
      ctxText.lineLimit = 1;
      widget.addSpacer(8);
    }

    // Footer metadata line
    const footer = widget.addStack();
    footer.layoutHorizontally();
    footer.centerAlignContent();

    const metaStr =
      family === "small"
        ? (isHighStakes && showBadge && resolved.badge
            ? resolved.badge
            : (quote.d ? Engine.formatHumanDate(quote.d) : "@kanyewest"))
        : buildTweetFooterMeta(quote, Engine);

    const meta = footer.addText(metaStr);
    meta.font = Font.regularSystemFont(family === "small" ? 10 : 11);
    meta.textColor = new Color(theme.muted);
    meta.lineLimit = 1;

    if (family === "medium" && resolved && resolved.subtitle && isHighStakes) {
      footer.addSpacer();
      const evShort = footer.addText(resolved.subtitle);
      evShort.font = Font.semiboldSystemFont(10);
      evShort.textColor = new Color(theme.text);
      evShort.lineLimit = 1;
    }

    return widget;
  }

  function createErrorWidget(message) {
    const w = new ListWidget();
    w.backgroundColor = new Color("#000000");
    w.setPadding(14, 16, 14, 16);
    w.url = "scriptable:///run/YeDaily";
    const title = w.addText("YE DAILY");
    title.font = Font.boldSystemFont(13);
    title.textColor = new Color("#FFFFFF");
    w.addSpacer(6);
    const body = w.addText(String(message || "Tap to open YE DAILY"));
    body.font = Font.regularSystemFont(11);
    body.textColor = new Color("#A1A1AA");
    body.lineLimit = 4;
    return w;
  }

  return {
    THEMES,
    computeQuoteFontSize,
    createWidget,
    createErrorWidget,
  };
});


async function runYeDaily() {
  "use strict";

  const Engine = globalThis.YeEngine;
  const Parser = globalThis.YeScheduleParser;
  const Gemini = globalThis.YeGemini;
  const Widget = globalThis.YeWidget;

  // Built-in emergency fallback quotes so the widget ALWAYS renders even before YeDaily/ folder syncs
  const BUILTIN_FALLBACK_QUOTES = [
    { i: "c_grammys_2005", t: "Everybody wanted to know what I would do if I didn't win. I guess we'll never know.", d: "2005-02-13", s: "interview", l: "47th Grammy Awards", g: ["exam", "confidence"], r: 100 },
    { i: "c_flyness_2010", t: "Believe in your flyness... conquer your shyness.", d: "2010-08-18", s: "tweet", g: ["exam", "confidence"], r: 99 },
    { i: "c_distraction_2018", t: "Distraction is the enemy of vision", d: "2018-04-17", s: "tweet", g: ["prep", "mindset"], r: 99 },
    { i: "c_taking_naps_2018", t: "I be taking naps", d: "2018-06-12", s: "tweet", g: ["funny", "classic"], r: 98 },
    { i: "c_freeze_death_2018", t: "If I got any cooler I would freeze to death", d: "2018-12-31", s: "tweet", g: ["funny", "confidence"], r: 98 },
    { i: "c_water_bottle_2011", t: "I hate when I'm on a flight and I wake up with a water bottle next to me like oh great now I gotta be responsible for this water bottle", d: "2011-10-18", s: "tweet", g: ["funny", "classic"], r: 98 },
  ];

  // Smart storage resolver: checks whichever FileManager actually holds YeDaily/ye_archive.json
  function resolveStorage() {
    let iCloudFm = null;
    try {
      const c = FileManager.iCloud();
      c.documentsDirectory();
      iCloudFm = c;
    } catch (_) {}
    const localFm = FileManager.local();

    if (iCloudFm) {
      const iDir = iCloudFm.joinPath(iCloudFm.documentsDirectory(), "YeDaily");
      if (iCloudFm.fileExists(iCloudFm.joinPath(iDir, "ye_archive.json"))) {
        return { fm: iCloudFm, baseDir: iDir, isICloud: true };
      }
    }
    const lDir = localFm.joinPath(localFm.documentsDirectory(), "YeDaily");
    if (localFm.fileExists(localFm.joinPath(lDir, "ye_archive.json"))) {
      return { fm: localFm, baseDir: lDir, isICloud: false };
    }

    const chosen = iCloudFm || localFm;
    const baseDir = chosen.joinPath(chosen.documentsDirectory(), "YeDaily");
    try {
      if (!chosen.fileExists(baseDir)) chosen.createDirectory(baseDir, true);
    } catch (_) {}
    return { fm: chosen, baseDir, isICloud: Boolean(iCloudFm) };
  }

  const storage = resolveStorage();
  const fm = storage.fm;
  const baseDir = storage.baseDir;

  const ARCHIVE_PATH = fm.joinPath(baseDir, "ye_archive.json");
  const AVATARS_PATH = fm.joinPath(baseDir, "ye_avatars.json");
  const STATE_PATH = fm.joinPath(baseDir, "state.json");
  const APP_HTML_PATH = fm.joinPath(baseDir, "ye_app.html");
  const AVATAR_PATH = fm.joinPath(baseDir, "avatar.jpg");

  // Never hang WidgetKit waiting forever on iCloud sync
  async function ensureDownloadedFast(path, timeoutMs) {
    if (!storage.isICloud) return true;
    try {
      if (!fm.fileExists(path)) return false;
      if (fm.isFileDownloaded(path)) return true;
      await Promise.race([
        fm.downloadFileFromiCloud(path),
        new Promise((resolve) => Timer.schedule(timeoutMs || 2500, false, resolve)),
      ]);
      return fm.isFileDownloaded(path);
    } catch (_) {
      return false;
    }
  }

  async function readJsonSafe(path, fallback, timeoutMs) {
    try {
      if (!fm.fileExists(path)) return fallback;
      const ok = await ensureDownloadedFast(path, timeoutMs || 2500);
      if (!ok) return fallback;
      const raw = fm.readString(path);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJsonSafe(path, obj) {
    try {
      if (!fm.fileExists(baseDir)) fm.createDirectory(baseDir, true);
      fm.writeString(path, JSON.stringify(obj, null, 2));
    } catch (_) {}
  }

  async function loadArchiveQuotes() {
    const data = await readJsonSafe(ARCHIVE_PATH, null, 2500);
    if (data && Array.isArray(data.quotes) && data.quotes.length > 0) {
      return data.quotes;
    }
    return BUILTIN_FALLBACK_QUOTES;
  }

  async function loadState() {
    const raw = await readJsonSafe(STATE_PATH, null, 2000);
    return Engine.normalizeState(raw);
  }

  async function loadAvatarForQuote(quote, curState) {
    // 1. Optional manual override avatar.jpg
    try {
      if (fm.fileExists(AVATAR_PATH)) {
        const ok = await ensureDownloadedFast(AVATAR_PATH, 1500);
        if (ok) {
          const manual = fm.readImage(AVATAR_PATH);
          if (manual) return manual;
        }
      }
    } catch (_) {}

    // 2. Era-accurate Twitter PFP (default) or Real Portrait from ye_avatars.json
    try {
      const avatarsData = await readJsonSafe(AVATARS_PATH, null, 2000);
      if (avatarsData) {
        const era = Engine.getEraForQuote(quote);
        const packKey =
          curState && curState.avatarPack === "portraits" && avatarsData.portraits
            ? "portraits"
            : "twitter";
        const pack = avatarsData[packKey] || avatarsData.twitter || avatarsData.eras || {};
        const entry = pack[era.key] || pack.wyoming;
        if (entry && entry.b64) {
          const data = Data.fromBase64String(entry.b64);
          const img = Image.fromData(data);
          if (img) return img;
        }
      }
    } catch (_) {}

    return null;
  }

  async function loadAppleCalendarEvents(centerISO) {
    try {
      const start = Engine.parseISODateUTC(Engine.addDaysISO(centerISO, -1));
      const end = Engine.parseISODateUTC(Engine.addDaysISO(centerISO, 14));
      if (!start || !end) return [];
      const calEvents = await CalendarEvent.between(start, end);
      const out = [];
      let seq = 0;
      for (const ce of calEvents) {
        if (!ce || !ce.title || !ce.startDate) continue;
        const iso = Engine.formatDateISO(ce.startDate);
        const cls = Parser.classifyEventText(ce.title);
        if (cls.category === "other") continue;
        seq++;
        out.push({
          id: `ev_cal_${iso}_${seq}`,
          date: iso,
          title: ce.title,
          category: cls.category,
          intensity: cls.intensity,
          assignedQuoteId: null,
          reason: "Synced from Apple Calendar",
          source: "apple-calendar",
        });
      }
      return out;
    } catch (_) {
      return [];
    }
  }

  async function scriptablePostJson(url, headers, bodyObj) {
    const req = new Request(url);
    req.method = "POST";
    req.headers = headers;
    req.body = JSON.stringify(bodyObj);
    req.timeoutInterval = 45;
    return await req.loadJSON();
  }

  async function pickAndResizePhotoBase64() {
    const img = await Photos.fromLibrary();
    if (!img) return null;
    const maxDim = 1500;
    let targetImg = img;
    if (img.size && (img.size.width > maxDim || img.size.height > maxDim)) {
      const scale = Math.min(maxDim / img.size.width, maxDim / img.size.height);
      const w = Math.round(img.size.width * scale);
      const h = Math.round(img.size.height * scale);
      const ctx = new DrawContext();
      ctx.size = new Size(w, h);
      ctx.opaque = true;
      ctx.drawImageInRect(img, new Rect(0, 0, w, h));
      targetImg = ctx.getImage();
    }
    const jpegData = Data.fromJPEG(targetImg, 0.82);
    return {
      base64: jpegData.toBase64String(),
      mimeType: "image/jpeg",
    };
  }

  const quotes = await loadArchiveQuotes();
  const state = await loadState();
  const todayISO = Engine.formatDateISO(new Date());

  // === 1. WIDGET EXECUTION PATH (rock-solid, try/catch guarded) ===
  if (config.runsInWidget) {
    try {
      const extEvents = state.useAppleCalendar ? await loadAppleCalendarEvents(todayISO) : [];
      const resolved = Engine.resolveQuoteForDate(quotes, state, todayISO, extEvents);
      const eraAvatar = await loadAvatarForQuote(resolved.quote, state);
      const widget = Widget.createWidget(resolved, state, Engine, eraAvatar);
      Script.setWidget(widget);
    } catch (err) {
      Script.setWidget(Widget.createErrorWidget(err && err.message ? err.message : String(err)));
    }
    Script.complete();
    return;
  }

  // Optional direct widget preview via URL scheme: scriptable:///run/YeDaily?preview=medium
  const previewParam =
    (typeof args !== "undefined" && args.queryParameters && args.queryParameters.preview) || "";
  if (previewParam) {
    const extEvents = state.useAppleCalendar ? await loadAppleCalendarEvents(todayISO) : [];
    const resolved = Engine.resolveQuoteForDate(quotes, state, todayISO, extEvents);
    const eraAvatar = await loadAvatarForQuote(resolved.quote, state);
    const w = Widget.createWidget(resolved, state, Engine, eraAvatar);
    if (previewParam === "small") await w.presentSmall();
    else if (previewParam === "large") await w.presentLarge();
    else await w.presentMedium();
    Script.complete();
    return;
  }

  // === 2. FULL INTERACTIVE APP (WEBVIEW + NATIVE BRIDGE) ===
  if (!fm.fileExists(APP_HTML_PATH)) {
    const alert = new Alert();
    alert.title = "YE DAILY Setup Incomplete";
    alert.message =
      "Missing YeDaily/ye_app.html in Scriptable folder.\n\nRun YeDaily_Install.js from Windows or copy the YeDaily folder into iCloud Drive/Scriptable/.";
    alert.addAction("Preview Widget Anyway");
    alert.addCancelAction("Close");
    const choice = await alert.presentAlert();
    if (choice === 0) {
      const resolved = Engine.resolveQuoteForDate(quotes, state, todayISO, []);
      const eraAvatar = await loadAvatarForQuote(resolved.quote, state);
      const widget = Widget.createWidget(resolved, state, Engine, eraAvatar);
      await widget.presentMedium();
    }
    Script.complete();
    return;
  }

  await ensureDownloadedFast(APP_HTML_PATH, 5000);
  const rawHtml = fm.readString(APP_HTML_PATH);
  const html = rawHtml.replace("/*__RUNTIME_BOOTSTRAP__*/", "window.__YE_SCRIPTABLE__ = true;");

  const wv = new WebView();
  let bridgeBusy = false;

  async function processBridgeQueue() {
    if (bridgeBusy) return;
    bridgeBusy = true;
    try {
      while (true) {
        const rawBatch = await wv.evaluateJavaScript(
          "typeof window.__yePopBridgeQueue === 'function' ? window.__yePopBridgeQueue() : '[]'"
        );
        const batch = JSON.parse(rawBatch || "[]");
        if (!Array.isArray(batch) || batch.length === 0) break;

        for (const msg of batch) {
          let result = null;
          let error = null;
          try {
            result = await handleNativeAction(msg.action, msg.payload);
          } catch (err) {
            error = err && err.message ? err.message : String(err);
          }
          const respJson = JSON.stringify({ id: msg.id, result, error });
          await wv.evaluateJavaScript(
            `window.__yeResolveBridge && window.__yeResolveBridge(${JSON.stringify(respJson)})`
          );
        }
      }
    } finally {
      bridgeBusy = false;
    }
  }

  async function handleNativeAction(action, payload) {
    if (action === "bootstrap") {
      const freshState = await loadState();
      const extEvents = freshState.useAppleCalendar ? await loadAppleCalendarEvents(todayISO) : [];
      return {
        platform: "scriptable",
        todayISO,
        quotes,
        state: freshState,
        externalEvents: extEvents,
      };
    }

    if (action === "saveState") {
      const next = Engine.normalizeState(payload);
      writeJsonSafe(STATE_PATH, next);
      return { ok: true };
    }

    if (action === "copyText") {
      Pasteboard.copyString(String((payload && payload.text) || ""));
      return { ok: true };
    }

    if (action === "pickPhoto") {
      return await pickAndResizePhotoBase64();
    }

    if (action === "geminiAnalyze") {
      const curState = await loadState();
      const apiKey = (payload && payload.apiKey) || curState.geminiApiKey;
      const model = (payload && payload.model) || curState.geminiModel || Gemini.DEFAULT_MODEL;
      const validIds = new Set(quotes.map((q) => q.i));
      const candidates = Engine.selectCandidatePoolForAI(quotes, 64);
      return await Gemini.analyzeScheduleWithGemini(
        {
          apiKey,
          model,
          scheduleText: (payload && payload.scheduleText) || "",
          imageBase64: (payload && payload.imageBase64) || "",
          imageMimeType: (payload && payload.imageMimeType) || "image/jpeg",
          referenceDateISO: (payload && payload.referenceDateISO) || todayISO,
          candidateQuotes: candidates,
          validQuoteIdSet: validIds,
        },
        scriptablePostJson
      );
    }

    if (action === "geminiTest") {
      const curState = await loadState();
      const apiKey = (payload && payload.apiKey) || curState.geminiApiKey;
      const model = (payload && payload.model) || curState.geminiModel || Gemini.DEFAULT_MODEL;
      return await Gemini.testGeminiConnection(apiKey, model, scriptablePostJson);
    }

    if (action === "geminiExplain") {
      const curState = await loadState();
      const apiKey = (payload && payload.apiKey) || curState.geminiApiKey;
      const model = (payload && payload.model) || curState.geminiModel || Gemini.DEFAULT_MODEL;
      return await Gemini.explainQuoteWithGemini(
        {
          apiKey,
          model,
          quote: payload && payload.quote,
          era: payload && payload.era,
          eventContext: (payload && payload.eventContext) || "",
        },
        scriptablePostJson
      );
    }

    if (action === "syncAppleCalendar") {
      const ext = await loadAppleCalendarEvents(todayISO);
      return { events: ext };
    }

    if (action === "savePhotoBase64") {
      const clean = String((payload && payload.base64) || "").replace(/^data:[^;]+;base64,/, "");
      if (!clean) throw new Error("Empty image data.");
      const data = Data.fromBase64String(clean);
      const img = data ? Image.fromData(data) : null;
      if (!img) throw new Error("Failed to decode PNG image.");
      Photos.save(img);
      return { ok: true };
    }

    if (action === "sharePhotoBase64") {
      const clean = String((payload && payload.base64) || "").replace(/^data:[^;]+;base64,/, "");
      if (!clean) throw new Error("Empty image data.");
      const data = Data.fromBase64String(clean);
      const img = data ? Image.fromData(data) : null;
      if (!img) throw new Error("Failed to decode PNG image.");
      await ShareSheet.present([img]);
      return { ok: true };
    }

    if (action === "postLinkedInWebhook") {
      const curState = await loadState();
      const url = String((payload && payload.webhookUrl) || curState.linkedinWebhookUrl || "").trim();
      if (!url || !url.startsWith("https://")) {
        throw new Error("Missing valid Zapier LinkedIn Webhook URL in Settings.");
      }
      const req = new Request(url);
      req.method = "POST";
      req.headers = { "Content-Type": "application/json" };
      req.body = JSON.stringify((payload && payload.body) || {});
      req.timeoutInterval = 30;
      const resp = await req.loadString();
      return { ok: true, response: resp };
    }

    throw new Error(`Unknown native action: ${action}`);
  }

  wv.shouldAllowRequest = (req) => {
    if (req && req.url && req.url.startsWith("yedaily://")) {
      processBridgeQueue();
      return false;
    }
    return true;
  };

  await wv.loadHTML(html);
  await wv.present(true);

  // Push fresh widget state right when user closes the app so Home Screen reflects new quote immediately
  try {
    const latestState = await loadState();
    const ext = latestState.useAppleCalendar ? await loadAppleCalendarEvents(todayISO) : [];
    const resolved = Engine.resolveQuoteForDate(quotes, latestState, todayISO, ext);
    const eraAvatar = await loadAvatarForQuote(resolved.quote, latestState);
    const updatedWidget = Widget.createWidget(resolved, latestState, Engine, eraAvatar);
    Script.setWidget(updatedWidget);
  } catch (_) {}

  Script.complete();
}

(async function bootstrapYeDaily() {
  try {
    await runYeDaily();
  } catch (fatalErr) {
    if (typeof config !== "undefined" && config.runsInWidget && globalThis.YeWidget) {
      Script.setWidget(
        globalThis.YeWidget.createErrorWidget(
          fatalErr && fatalErr.message ? fatalErr.message : String(fatalErr)
        )
      );
    }
    if (typeof Script !== "undefined") Script.complete();
  }
})();
