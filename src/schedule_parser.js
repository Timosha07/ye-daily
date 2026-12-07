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
