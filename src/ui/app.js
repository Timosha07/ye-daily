/* YE DAILY — Minimalist App Controller (Works in Scriptable iOS WebView & Browser/Azure) */
(function () {
  "use strict";

  const Engine = window.YeEngine;
  const Parser = window.YeScheduleParser;
  const Gemini = window.YeGemini;
  const Insights = window.YeInsights;
  const ShareStudio = window.YeShareStudio;
  const Avatars = window.YeAvatars || { twitter: {} };

  const VERIFIED_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#1D9BF0"/><path d="M8.5 12.5l2.3 2.3 4.8-5.1" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const STORAGE_KEY = "ye_daily_state_v1";
  const ARCHIVE_CHIPS = [
    { id: "all", label: "All" },
    { id: "favorites", label: "Favorites" },
    { id: "funny", label: "Funny" },
    { id: "on-this-day", label: "On This Day" },
    { id: "exam", label: "Exam" },
    { id: "prep", label: "Prep" },
    { id: "confidence", label: "Confidence" },
    { id: "creativity", label: "Creativity" },
    { id: "resilience", label: "Resilience" },
    { id: "mindset", label: "Mindset" },
    { id: "hustle", label: "Hustle" },
    { id: "classic", label: "Classic" },
    { id: "tweets", label: "Tweets" },
    { id: "interviews", label: "Interviews" },
  ];
  const WEEKDAYS_SHORT = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  // === Native Scriptable Bridge (Queue + Ping URL) ===
  const isScriptable = Boolean(window.__YE_SCRIPTABLE__);
  const bridgeQueue = [];
  const bridgePending = new Map();
  let bridgeSeq = 0;
  let pingScheduled = false;

  window.__yePopBridgeQueue = function () {
    const copy = bridgeQueue.splice(0, bridgeQueue.length);
    return JSON.stringify(copy);
  };

  window.__yeResolveBridge = function (respJson) {
    try {
      const msg = typeof respJson === "string" ? JSON.parse(respJson) : respJson;
      const entry = bridgePending.get(msg.id);
      if (!entry) return;
      bridgePending.delete(msg.id);
      if (msg.error) entry.reject(new Error(msg.error));
      else entry.resolve(msg.result);
    } catch (_) {}
  };

  function callNative(action, payload) {
    return new Promise((resolve, reject) => {
      const id = ++bridgeSeq;
      bridgePending.set(id, { resolve, reject });
      bridgeQueue.push({ id, action, payload: payload || {} });
      if (!pingScheduled) {
        pingScheduled = true;
        setTimeout(() => {
          pingScheduled = false;
          window.location.href = `yedaily://ping?n=${id}`;
        }, 0);
      }
    });
  }

  async function browserPostJson(url, headers, bodyObj) {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(bodyObj),
    });
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch (_) {
      throw new Error(`HTTP ${res.status}: ${text.slice(0, 180)}`);
    }
    if (!res.ok && !data.error) {
      throw new Error(`HTTP ${res.status}: ${text.slice(0, 180)}`);
    }
    return data;
  }

  // === Runtime Abstraction ===
  const Runtime = {
    async bootstrap() {
      if (isScriptable) {
        return await callNative("bootstrap");
      }
      const res = await fetch("/api/archive");
      if (!res.ok) throw new Error("Failed to load offline archive");
      const data = await res.json();
      let saved = null;
      try {
        saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      } catch (_) {}
      return {
        platform: "browser",
        todayISO: Engine.formatDateISO(new Date()),
        quotes: data.quotes || [],
        state: Engine.normalizeState(saved),
        externalEvents: [],
      };
    },

    async saveState(state) {
      if (isScriptable) {
        return await callNative("saveState", state);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return { ok: true };
    },

    async copyText(text) {
      if (isScriptable) {
        await callNative("copyText", { text });
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
    },

    async geminiAnalyze(opts) {
      if (isScriptable) {
        return await callNative("geminiAnalyze", opts);
      }
      const validIds = new Set(appData.quotes.map((q) => q.i));
      const candidates = Engine.selectCandidatePoolForAI(appData.quotes, 64);
      return await Gemini.analyzeScheduleWithGemini(
        {
          ...opts,
          candidateQuotes: candidates,
          validQuoteIdSet: validIds,
        },
        browserPostJson
      );
    },

    async geminiTest(apiKey, model) {
      if (isScriptable) {
        return await callNative("geminiTest", { apiKey, model });
      }
      return await Gemini.testGeminiConnection(apiKey, model, browserPostJson);
    },

    async geminiExplain(opts) {
      if (isScriptable) {
        return await callNative("geminiExplain", opts);
      }
      return await Gemini.explainQuoteWithGemini(opts, browserPostJson);
    },

    async pickPhoto() {
      if (isScriptable) {
        return await callNative("pickPhoto");
      }
      return null; // browser uses <input type="file">
    },

    async syncAppleCalendar() {
      if (isScriptable) {
        return await callNative("syncAppleCalendar");
      }
      return { events: [] };
    },

    async previewWidget(size, dateISO) {
      if (isScriptable) {
        return await callNative("previewWidget", { size, dateISO });
      }
    },

    async savePhotoBase64(dataUrl, filename) {
      if (isScriptable) {
        return await callNative("savePhotoBase64", { base64: dataUrl });
      }
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename || "ye-daily-card.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      return { ok: true };
    },

    async sharePhotoBase64(dataUrl, filename) {
      if (isScriptable) {
        return await callNative("sharePhotoBase64", { base64: dataUrl });
      }
      try {
        if (navigator.share && navigator.canShare) {
          const blob = await (await fetch(dataUrl)).blob();
          const file = new File([blob], filename || "ye-daily-card.png", { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: "YE DAILY" });
            return { ok: true };
          }
        }
      } catch (_) {}
      return await Runtime.savePhotoBase64(dataUrl, filename);
    },

    async postLinkedInWebhook(webhookUrl, body) {
      if (isScriptable) {
        return await callNative("postLinkedInWebhook", { webhookUrl, body });
      }
      if (!webhookUrl || !webhookUrl.startsWith("https://")) {
        throw new Error("Missing valid Zapier LinkedIn Webhook URL in Settings.");
      }
      try {
        const res = await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return { ok: true };
      } catch (_) {
        // Zapier catch hooks accept simple cross-origin POSTs even when CORS headers are omitted
        await fetch(webhookUrl, {
          method: "POST",
          mode: "no-cors",
          body: JSON.stringify(body),
        });
        return { ok: true };
      }
    },
  };

  // === App State ===
  const appData = {
    platform: isScriptable ? "scriptable" : "browser",
    todayISO: Engine.formatDateISO(new Date()),
    selectedDateISO: Engine.formatDateISO(new Date()),
    quotes: [],
    quoteById: new Map(),
    state: Engine.defaultState(),
    externalEvents: [],
    activeTab: "today",
    archiveFilter: "all",
    archiveQuery: "",
    archiveLimit: 50,
    pendingPhoto: null, // { base64, mimeType, dataUrl }
    pendingParsed: null, // { events, weeklyClasses, summary, sourceLabel }
    assignQuoteId: null,
    detailQuoteId: null,
    detailEvent: null,
    shareQuoteId: null,
    shareBadge: "",
    shareEvent: null,
    shareFormat: "story",
    shareStyle: "x-dark",
    shareMeaning: "off", // "off" | "ru" | "en"
    shareShowBadge: true,
    shareShowFooter: true,
    shareDataUrl: "",
    linkedinQuoteId: null,
    linkedinEvent: null,
    linkedinAttachPhoto: true,
    linkedinShowBadge: false,
    linkedinShowFooter: false,
    linkedinFormat: "telegram",
    linkedinStyle: "x-dark",
    linkedinImageDataUrl: "",
  };

  const $ = (id) => document.getElementById(id);

  function getEraAvatarDataUrl(eraKey) {
    const packKey =
      appData.state && appData.state.avatarPack === "portraits" && Avatars.portraits
        ? "portraits"
        : "twitter";
    const pack = (Avatars && (Avatars[packKey] || Avatars.twitter || Avatars.eras)) || {};
    const entry = pack[eraKey] || pack.wyoming;
    return entry && entry.b64 ? `data:image/jpeg;base64,${entry.b64}` : "";
  }

  function renderAvatarInner(era) {
    const src = getEraAvatarDataUrl(era.key);
    if (src) {
      return `<img src="${src}" alt="${esc(era.displayName || "ye")} (${esc(era.years)})" />`;
    }
    return "ye";
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2200);
  }

  async function persistState() {
    try {
      await Runtime.saveState(appData.state);
    } catch (err) {
      showToast("Save error: " + err.message);
    }
  }

  // === Shared Tweet Card Renderer (matches iOS Widget themes 1:1 with Era Avatars) ===
  function renderTweetCardHTML(resolved, themeKey, showBadge, opts) {
    const options = opts || {};
    const quote = resolved.quote;
    const era = Engine.getEraForQuote(quote);
    const isHighStakes =
      resolved.mode === "event-ai" ||
      resolved.mode === "event" ||
      resolved.mode === "exam-eve";
    const metaParts = [];
    if (quote.d) metaParts.push(Engine.formatHumanDate(quote.d));
    metaParts.push(quote.s === "interview" ? (quote.l || "Interview") : "Twitter for iPhone");
    const clickCls = options.clickable ? " clickable" : "";
    const clickAttr = options.clickable ? ` data-open-detail="${esc(quote.i)}"` : "";
    const hintHtml = options.showMeaningHint
      ? `<span class="tweet-meaning-hint">Meaning (EN / RU) →</span>`
      : "";

    if (themeKey === "donda") {
      return `
        <article class="tweet-card theme-donda${clickCls}"${clickAttr}>
          ${showBadge && resolved.badge ? `
            <div class="donda-top ${isHighStakes ? "alert" : ""}">
              <span>${esc(resolved.badge)}</span>
              ${isHighStakes && resolved.subtitle ? `<span>${esc(resolved.subtitle)}</span>` : `<span>${esc(era.years)}</span>`}
            </div>` : ""}
          <p class="tweet-body">${esc(quote.t)}</p>
          <div class="tweet-footer">
            <span>— ${esc(era.displayName || "ye")} · ${esc(quote.d ? Engine.formatHumanDate(quote.d) : era.years)}</span>
            ${hintHtml}
          </div>
        </article>
      `;
    }

    const themeCls = themeKey === "twitter-light" ? "theme-twitter-light" : "theme-x-dark";
    return `
      <article class="tweet-card ${themeCls}${clickCls}"${clickAttr}>
        <div class="tweet-header">
          <div class="tweet-author">
            <div class="tweet-avatar">${renderAvatarInner(era)}</div>
            <div>
              <div class="tweet-name-row"><span>${esc(era.displayName || "ye")}</span>${VERIFIED_SVG}</div>
              <div class="tweet-handle">${esc(era.handle || "@kanyewest")} · ${esc(era.years)}</div>
            </div>
          </div>
          ${showBadge && resolved.badge ? `<span class="context-pill ${isHighStakes ? "alert" : ""}">${esc(resolved.badge)}</span>` : ""}
        </div>
        <p class="tweet-body">${esc(quote.t)}</p>
        <div class="tweet-footer">
          <span>${esc(metaParts.join(" · "))}</span>
          ${hintHtml || (isHighStakes && resolved.subtitle ? `<strong style="color:inherit">${esc(resolved.subtitle)}</strong>` : "")}
        </div>
      </article>
    `;
  }

  // === Render Tab 1: TODAY ===
  function renderToday() {
    const dateISO = appData.selectedDateISO;
    const resolved = Engine.resolveQuoteForDate(
      appData.quotes,
      appData.state,
      dateISO,
      appData.externalEvents
    );
    const quote = resolved.quote;

    // Date bar
    const isToday = dateISO === appData.todayISO;
    $("btn-date-label").textContent = isToday
      ? `Today · ${Engine.formatShortMonthDay(dateISO)}`
      : Engine.formatHumanDate(dateISO);
    $("input-jump-date").value = dateISO;
    $("btn-jump-today").classList.toggle("hidden", isToday);

    // Hero tweet card (tap to open EN/RU meaning sheet)
    $("hero-card-container").innerHTML = renderTweetCardHTML(
      resolved,
      appData.state.theme,
      appData.state.showBadgeOnWidget,
      { clickable: true, showMeaningHint: true }
    );
    const heroCard = $("hero-card-container").querySelector("[data-open-detail]");
    if (heroCard) {
      heroCard.onclick = () => openDetailModal(quote.i, resolved.activeEvent);
    }

    // Context strip
    const ctxEl = $("hero-context-strip");
    if (resolved.subtitle || resolved.reason) {
      ctxEl.classList.remove("hidden");
      ctxEl.innerHTML = `
        ${resolved.subtitle ? `<strong>${esc(resolved.subtitle)}</strong>` : ""}
        ${resolved.reason ? `<span class="reason">${esc(resolved.reason)}</span>` : ""}
      `;
    } else {
      ctxEl.classList.add("hidden");
    }

    // Favorite & Widget Pin states
    const isFav = appData.state.favorites.includes(quote.i);
    $("btn-fav-hero").classList.toggle("active", isFav);
    $("lbl-fav-hero").textContent = isFav ? "Saved" : "Save";

    const isOnTodayWidget = appData.state.pinnedByDate[appData.todayISO] === quote.i;
    $("btn-pin-hero").classList.toggle("active", isOnTodayWidget);
    $("lbl-pin-hero").textContent = isOnTodayWidget ? "On Widget ✓" : "Widget";

    // Upcoming key event banner
    const upcomingEl = $("upcoming-banner");
    const allEvents = [...appData.state.events, ...appData.externalEvents]
      .filter((e) => e.date >= appData.todayISO)
      .sort((a, b) => a.date.localeCompare(b.date));
    if (allEvents.length > 0) {
      const next = allEvents[0];
      const diffDays = Math.round(
        (Engine.parseISODateUTC(next.date) - Engine.parseISODateUTC(appData.todayISO)) / 86400000
      );
      const whenLabel = diffDays === 0 ? "TODAY" : diffDays === 1 ? "TOMORROW" : `IN ${diffDays} DAYS`;
      upcomingEl.classList.remove("hidden");
      $("upcoming-banner-body").innerHTML = `
        <button class="mini-quote" id="btn-jump-next-ev">
          <div class="mini-quote-meta" style="margin-bottom:4px">
            <strong style="color:#fff">${esc(whenLabel)} · ${esc((Engine.CATEGORY_BADGES[next.category] || "KEY DAY"))}</strong>
            <span>${esc(Engine.formatHumanDate(next.date))}</span>
          </div>
          <div class="mini-quote-text" style="margin-bottom:0;font-weight:600">${esc(next.title)}</div>
        </button>
      `;
      $("btn-jump-next-ev").onclick = () => {
        appData.selectedDateISO = next.date;
        renderToday();
      };
    } else {
      upcomingEl.classList.add("hidden");
    }

    // Also On This Day shelf
    const otdShelf = $("otd-shelf");
    const others = (resolved.onThisDayList || []).filter((q) => q.i !== quote.i);
    if (others.length > 0) {
      otdShelf.classList.remove("hidden");
      $("otd-shelf-title").textContent = `ON THIS DAY (${Engine.formatShortMonthDay(dateISO).toUpperCase()})`;
      $("otd-shelf-count").textContent = `${resolved.onThisDayList.length} tweets`;
      $("otd-shelf-list").innerHTML = others
        .slice(0, 6)
        .map(
          (q) => `
          <button class="mini-quote" data-otd-open="${esc(q.i)}">
            <div class="mini-quote-text">${esc(q.t)}</div>
            <div class="mini-quote-meta">
              <span>${esc(q.d ? Engine.formatHumanDate(q.d) : "")}</span>
              <span>Meaning (EN / RU) →</span>
            </div>
          </button>
        `
        )
        .join("");
      $("otd-shelf-list").querySelectorAll("[data-otd-open]").forEach((btn) => {
        btn.onclick = () => {
          openDetailModal(btn.getAttribute("data-otd-open"), resolved.activeEvent);
        };
      });
    } else {
      otdShelf.classList.add("hidden");
    }
  }

  // === Render Tab 2: SCHEDULE ===
  function renderSchedule() {
    if (!$("manual-date").value) {
      $("manual-date").value = appData.selectedDateISO;
    }

    const events = [...appData.state.events].sort((a, b) => a.date.localeCompare(b.date));
    $("events-count").textContent = `${events.length} event${events.length === 1 ? "" : "s"}`;

    if (events.length === 0) {
      $("events-list").innerHTML = `<div class="empty-state">No exams or key dates yet. Paste your schedule above, drop a screenshot for Gemini AI, or add one manually.</div>`;
    } else {
      $("events-list").innerHTML = events
        .map((ev) => {
          const matchedQ = ev.assignedQuoteId
            ? appData.quoteById.get(ev.assignedQuoteId)
            : Engine.resolveQuoteForDate(appData.quotes, appData.state, ev.date, []).quote;
          const badge = Engine.CATEGORY_BADGES[ev.category] || "KEY DAY";
          return `
            <div class="event-item">
              <div class="event-top">
                <span class="event-date">${esc(Engine.formatHumanDate(ev.date))}</span>
                <span class="tag-pill">${esc(badge)}</span>
              </div>
              <div class="event-title">${esc(ev.title)}</div>
              ${matchedQ ? `<div class="event-quote-snip clickable" data-ev-quote="${esc(matchedQ.i)}" data-ev-id="${esc(ev.id)}">“${esc(matchedQ.t)}”</div>` : ""}
              <div class="event-actions">
                <button class="text-link" data-preview-date="${esc(ev.date)}">Preview day</button>
                ${matchedQ ? `<button class="text-link" data-ev-quote="${esc(matchedQ.i)}" data-ev-id="${esc(ev.id)}">Meaning (EN/RU)</button>` : ""}
                <button class="text-link danger-text" data-del-ev="${esc(ev.id)}">Delete</button>
              </div>
            </div>
          `;
        })
        .join("");

      $("events-list").querySelectorAll("[data-preview-date]").forEach((btn) => {
        btn.onclick = () => {
          appData.selectedDateISO = btn.getAttribute("data-preview-date");
          switchTab("today");
        };
      });
      $("events-list").querySelectorAll("[data-ev-quote]").forEach((el) => {
        el.onclick = () => {
          const qid = el.getAttribute("data-ev-quote");
          const eid = el.getAttribute("data-ev-id");
          const evObj = appData.state.events.find((e) => e.id === eid) || null;
          openDetailModal(qid, evObj);
        };
      });
      $("events-list").querySelectorAll("[data-del-ev]").forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.getAttribute("data-del-ev");
          appData.state.events = appData.state.events.filter((e) => e.id !== id);
          await persistState();
          renderSchedule();
          renderToday();
          showToast("Event removed");
        };
      });
    }

    // Weekly rhythm
    const weekly = appData.state.weeklyClasses || [];
    const wSec = $("weekly-section");
    if (weekly.length > 0) {
      wSec.classList.remove("hidden");
      $("weekly-list").innerHTML = weekly
        .map(
          (w) => `
          <div class="weekly-row">
            <span class="weekly-day">${WEEKDAYS_SHORT[w.weekday] || "DAY"}</span>
            <span class="weekly-subj">${esc((w.subjects || []).join(" · "))}</span>
            <span class="tag-pill">${w.intensity >= 3 ? "HEAVY" : w.intensity === 2 ? "MED" : "LIGHT"}</span>
          </div>
        `
        )
        .join("");
    } else {
      wSec.classList.add("hidden");
    }
  }

  function renderParsedPreview() {
    const p = appData.pendingParsed;
    const card = $("parse-preview-card");
    if (!p) {
      card.classList.add("hidden");
      return;
    }
    card.classList.remove("hidden");
    $("parse-preview-source").textContent = p.sourceLabel || "PARSED";
    $("parse-preview-summary").textContent =
      p.summary || `Found ${p.events.length} dated events and ${p.weeklyClasses.length} weekly study days.`;

    const itemsHtml = p.events
      .map((ev) => {
        const q = ev.assignedQuoteId ? appData.quoteById.get(ev.assignedQuoteId) : null;
        return `
          <div class="event-item">
            <div class="event-top">
              <span class="event-date">${esc(Engine.formatHumanDate(ev.date))}</span>
              <span class="tag-pill">${esc(Engine.CATEGORY_BADGES[ev.category] || ev.category.toUpperCase())}</span>
            </div>
            <div class="event-title">${esc(ev.title)}</div>
            ${q ? `<div class="event-quote-snip">“${esc(q.t)}”${ev.reason ? `<br/><span style="opacity:.75">${esc(ev.reason)}</span>` : ""}</div>` : ""}
          </div>
        `;
      })
      .join("");

    const weeklyNote =
      p.weeklyClasses.length > 0
        ? `<div class="status-line">+ ${p.weeklyClasses.length} recurring weekly study days extracted</div>`
        : "";
    $("parse-preview-list").innerHTML =
      itemsHtml || (weeklyNote ? "" : `<div class="empty-state">No dated events detected.</div>`);
    if (weeklyNote) $("parse-preview-list").insertAdjacentHTML("beforeend", weeklyNote);
  }

  // === Render Tab 3: ARCHIVE ===
  function renderArchiveChips() {
    $("archive-chips").innerHTML = ARCHIVE_CHIPS.map(
      (c) => `<button class="chip ${appData.archiveFilter === c.id ? "active" : ""}" data-chip="${c.id}">${c.label}</button>`
    ).join("");
    $("archive-chips").querySelectorAll("[data-chip]").forEach((btn) => {
      btn.onclick = () => {
        appData.archiveFilter = btn.getAttribute("data-chip");
        appData.archiveLimit = 50;
        renderArchiveChips();
        renderArchiveList();
      };
    });
  }

  function getFilteredArchive() {
    const q = appData.archiveQuery.trim().toLowerCase();
    const filter = appData.archiveFilter;
    const favSet = new Set(appData.state.favorites);
    const todayMmdd = appData.selectedDateISO.slice(5, 10);

    return appData.quotes.filter((item) => {
      if (filter === "favorites" && !favSet.has(item.i)) return false;
      if (filter === "on-this-day" && (!item.d || item.d.slice(5, 10) !== todayMmdd)) return false;
      if (filter === "tweets" && item.s !== "tweet") return false;
      if (filter === "interviews" && item.s !== "interview") return false;
      if (
        !["all", "favorites", "on-this-day", "tweets", "interviews"].includes(filter) &&
        !(item.g || []).includes(filter)
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.t} ${item.d || ""} ${item.l || ""} ${(item.g || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderArchiveList() {
    const matches = getFilteredArchive();
    $("archive-count").textContent = String(matches.length);
    const favSet = new Set(appData.state.favorites);
    const slice = matches.slice(0, appData.archiveLimit);

    if (slice.length === 0) {
      $("archive-list").innerHTML = `<div class="empty-state">No quotes match your search.</div>`;
    } else {
      $("archive-list").innerHTML = slice
        .map((item) => {
          const isFav = favSet.has(item.i);
          const era = Engine.getEraForQuote(item);
          const meta = [
            item.d ? Engine.formatHumanDate(item.d) : "Archive",
            item.s === "interview" ? (item.l || "Interview") : era.label,
          ].join(" · ");
          return `
            <article class="archive-item">
              <div class="archive-head">
                <div class="archive-avatar">${renderAvatarInner(era)}</div>
                <span class="archive-era-tag">${esc(era.displayName)} · ${esc(era.years)}</span>
              </div>
              <div class="archive-text clickable" data-arch-open="${esc(item.i)}">${esc(item.t)}</div>
              <div class="archive-meta">
                <span>${esc(meta)}</span>
                <div class="archive-btns">
                  <button class="text-link" data-arch-widget="${esc(item.i)}">${appData.state.pinnedByDate[appData.todayISO] === item.i ? "Widget ✓" : "Widget"}</button>
                  <button class="text-link" data-arch-share="${esc(item.i)}">Share</button>
                  <button class="text-link" data-arch-open="${esc(item.i)}">Meaning</button>
                  <button class="text-link" data-arch-fav="${esc(item.i)}">${isFav ? "♥" : "♡"}</button>
                  <button class="text-link" data-arch-pin="${esc(item.i)}">Date</button>
                </div>
              </div>
            </article>
          `;
        })
        .join("");

      $("archive-list").querySelectorAll("[data-arch-open]").forEach((el) => {
        el.onclick = () => openDetailModal(el.getAttribute("data-arch-open"), null);
      });
      $("archive-list").querySelectorAll("[data-arch-widget]").forEach((btn) => {
        btn.onclick = async () => {
          await setQuoteOnTodayWidget(btn.getAttribute("data-arch-widget"));
          renderArchiveList();
        };
      });
      $("archive-list").querySelectorAll("[data-arch-share]").forEach((btn) => {
        btn.onclick = () => openShareStudio(btn.getAttribute("data-arch-share"), "", null);
      });

      $("archive-list").querySelectorAll("[data-arch-fav]").forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.getAttribute("data-arch-fav");
          toggleFavorite(id);
          await persistState();
          renderArchiveList();
          renderToday();
        };
      });
      $("archive-list").querySelectorAll("[data-arch-pin]").forEach((btn) => {
        btn.onclick = () => openAssignModal(btn.getAttribute("data-arch-pin"));
      });
      $("archive-list").querySelectorAll("[data-arch-copy]").forEach((btn) => {
        btn.onclick = async () => {
          const item = appData.quoteById.get(btn.getAttribute("data-arch-copy"));
          if (item) {
            await Runtime.copyText(item.t);
            showToast("Copied to clipboard");
          }
        };
      });
    }

    const moreBtn = $("btn-archive-more");
    if (matches.length > appData.archiveLimit) {
      moreBtn.classList.remove("hidden");
      moreBtn.textContent = `Load More (${matches.length - appData.archiveLimit} remaining)`;
    } else {
      moreBtn.classList.add("hidden");
    }
  }

  // === Render Tab 4: SETTINGS ===
  function renderSettings() {
    $("theme-selector").querySelectorAll("[data-theme]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-theme") === appData.state.theme);
    });
    const curPack = appData.state.avatarPack || "twitter";
    $("avatar-pack-selector").querySelectorAll("[data-avatar-pack]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-avatar-pack") === curPack);
    });

    const resolved = Engine.resolveQuoteForDate(
      appData.quotes,
      appData.state,
      appData.selectedDateISO,
      appData.externalEvents
    );
    $("settings-widget-preview").innerHTML = renderTweetCardHTML(
      resolved,
      appData.state.theme,
      appData.state.showBadgeOnWidget
    );

    $("toggle-otd").checked = Boolean(appData.state.onThisDayDefault);
    $("toggle-eve").checked = Boolean(appData.state.examEveMode);
    $("toggle-badge").checked = Boolean(appData.state.showBadgeOnWidget);
    $("toggle-cal").checked = Boolean(appData.state.useAppleCalendar);

    $("input-gemini-key").value = appData.state.geminiApiKey || "";
    $("select-gemini-model").value = appData.state.geminiModel || Gemini.DEFAULT_MODEL;
    $("input-linkedin-webhook").value = appData.state.linkedinWebhookUrl || "";
    const liLang = appData.state.linkedinLang || "both";
    $("linkedin-lang-selector").querySelectorAll("[data-li-lang]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-li-lang") === liLang);
    });

    const datedCount = appData.quotes.filter((q) => q.d).length;
    const mmddSet = new Set(appData.quotes.filter((q) => q.d && q.s === "tweet").map((q) => q.d.slice(5, 10)));
    $("archive-stats-grid").innerHTML = `
      <div class="stat-box"><div class="stat-num">${appData.quotes.length}</div><div class="stat-lbl">Quotes</div></div>
      <div class="stat-box"><div class="stat-num">${datedCount}</div><div class="stat-lbl">Dated</div></div>
      <div class="stat-box"><div class="stat-num">${mmddSet.size}</div><div class="stat-lbl">Days / 366</div></div>
    `;
  }

  // === Helpers ===
  function toggleFavorite(quoteId) {
    const idx = appData.state.favorites.indexOf(quoteId);
    if (idx >= 0) {
      appData.state.favorites.splice(idx, 1);
      showToast("Removed from favorites");
    } else {
      appData.state.favorites.unshift(quoteId);
      showToast("Saved to favorites");
    }
  }

  function openAssignModal(quoteId) {
    const q = appData.quoteById.get(quoteId);
    if (!q) return;
    appData.assignQuoteId = quoteId;
    $("assign-modal-quote").textContent = `“${q.t}”`;
    $("assign-modal-date").value = appData.selectedDateISO;
    $("assign-modal").classList.remove("hidden");
  }

  function closeAssignModal() {
    appData.assignQuoteId = null;
    $("assign-modal").classList.add("hidden");
  }

  function renderBilingualCopy(enText, ruText, lang) {
    const parts = [];
    if (lang === "both" || lang === "en") {
      parts.push(`<p class="insight-copy">${lang === "both" ? '<span class="insight-lang-badge">EN</span>' : ""}${esc(enText)}</p>`);
    }
    if (lang === "both" || lang === "ru") {
      parts.push(`<p class="insight-copy">${lang === "both" ? '<span class="insight-lang-badge">RU</span>' : ""}${esc(ruText)}</p>`);
    }
    return parts.join("");
  }

  function renderDetailSheet() {
    const q = appData.quoteById.get(appData.detailQuoteId);
    if (!q) return;
    const era = Engine.getEraForQuote(q);
    const insight = Insights.getQuoteInsight(q, era, appData.state, appData.detailEvent);
    const lang = appData.state.insightLang || "both";

    $("detail-era-label").textContent = `${era.label.toUpperCase()} · ${era.years}`;
    const srcLabel =
      insight.source === "gemini-ai"
        ? "GEMINI AI"
        : insight.source === "curated"
        ? "CURATED"
        : "OFFLINE";
    $("detail-source-pill").textContent = srcLabel;

    $("detail-tweet-card").innerHTML = renderTweetCardHTML(
      { quote: q, mode: "detail", badge: q.d ? q.d.slice(0, 4) : era.years, subtitle: "" },
      appData.state.theme,
      true,
      { clickable: false, showMeaningHint: false }
    );

    $("detail-lang-selector").querySelectorAll("[data-lang]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === lang);
    });

    $("detail-insights-body").innerHTML = `
      <div class="insight-block">
        <div class="insight-heading">WHAT YE MEANT · ЧТО ОН ИМЕЛ В ВИДУ</div>
        ${renderBilingualCopy(insight.meaningEn, insight.meaningRu, lang)}
      </div>
      <div class="insight-block">
        <div class="insight-heading">ERA &amp; CONTEXT · КОНТЕКСТ ЭПОХИ</div>
        ${renderBilingualCopy(insight.eraContextEn, insight.eraContextRu, lang)}
      </div>
      <div class="insight-block">
        <div class="insight-heading">APPLY TODAY · КАК ПРИМЕНИТЬ СЕГОДНЯ</div>
        ${renderBilingualCopy(insight.applyEn, insight.applyRu, lang)}
      </div>
    `;

    const isFav = appData.state.favorites.includes(q.i);
    $("btn-detail-fav").textContent = isFav ? "♥ Saved" : "♡ Save";
    const isOnWidget = appData.state.pinnedByDate[appData.todayISO] === q.i;
    $("btn-detail-widget").textContent = isOnWidget ? "On Widget ✓ (Tap to Reset)" : "Set on Widget";
    const isCachedAi = Boolean(appData.state.insightsCache && appData.state.insightsCache[q.i]);
    $("btn-detail-ai").textContent = isCachedAi
      ? "Refresh Deep Dive with Gemini AI"
      : "Deep Dive with Gemini AI (EN + RU)";
  }

  function openDetailModal(quoteId, activeEvent) {
    const q = appData.quoteById.get(quoteId);
    if (!q) return;
    appData.detailQuoteId = quoteId;
    appData.detailEvent = activeEvent || null;
    setStatus("detail-ai-status", "", "");
    renderDetailSheet();
    $("detail-modal").classList.remove("hidden");
  }

  function closeDetailModal() {
    appData.detailQuoteId = null;
    appData.detailEvent = null;
    $("detail-modal").classList.add("hidden");
  }

  async function setQuoteOnTodayWidget(quoteId) {
    if (!quoteId || !appData.quoteById.has(quoteId)) return;
    if (appData.state.pinnedByDate[appData.todayISO] === quoteId) {
      delete appData.state.pinnedByDate[appData.todayISO];
      await persistState();
      renderToday();
      showToast("Widget back to auto mode");
      return;
    }
    appData.state.pinnedByDate[appData.todayISO] = quoteId;
    await persistState();
    renderToday();
    showToast("Set on Home Screen Widget ✓");
  }

  // === HD Share Studio Controller ===
  function renderShareStudioControls() {
    $("share-format-chips").innerHTML = ShareStudio.FORMATS.map(
      (f) =>
        `<button class="chip ${appData.shareFormat === f.id ? "active" : ""}" data-sfmt="${f.id}">${esc(f.label)}</button>`
    ).join("");
    $("share-format-chips").querySelectorAll("[data-sfmt]").forEach((btn) => {
      btn.onclick = () => {
        appData.shareFormat = btn.getAttribute("data-sfmt");
        renderShareStudioControls();
        renderSharePreview();
      };
    });

    $("share-style-chips").innerHTML = ShareStudio.STYLES.map(
      (s) =>
        `<button class="chip ${appData.shareStyle === s.id ? "active" : ""}" data-ssty="${s.id}">${esc(s.label)}</button>`
    ).join("");
    $("share-style-chips").querySelectorAll("[data-ssty]").forEach((btn) => {
      btn.onclick = () => {
        appData.shareStyle = btn.getAttribute("data-ssty");
        renderShareStudioControls();
        renderSharePreview();
      };
    });

    $("share-meaning-selector").querySelectorAll("[data-share-meaning]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-share-meaning") === appData.shareMeaning);
    });
    $("share-toggle-badge").checked = appData.shareShowBadge;
    $("share-toggle-footer").checked = appData.shareShowFooter;

    const fmt = ShareStudio.getFormat(appData.shareFormat);
    $("share-dim-pill").textContent = `${fmt.w}×${fmt.h}`;
  }

  async function renderSharePreview() {
    const q = appData.quoteById.get(appData.shareQuoteId);
    if (!q) return;
    const era = Engine.getEraForQuote(q);
    let meaningText = "";
    if (appData.shareMeaning === "ru" || appData.shareMeaning === "en") {
      const ins = Insights.getQuoteInsight(q, era, appData.state, appData.shareEvent);
      meaningText = appData.shareMeaning === "ru" ? ins.meaningRu : ins.meaningEn;
    }

    const canvas = $("share-canvas");
    await ShareStudio.renderShareCard(canvas, {
      quote: q,
      era,
      formatId: appData.shareFormat,
      styleId: appData.shareStyle,
      avatarDataUrl: getEraAvatarDataUrl(era.key),
      badge: appData.shareBadge || (q.d ? q.d.slice(0, 4) : era.years),
      showBadge: appData.shareShowBadge,
      showFooter: appData.shareShowFooter,
      meaningText,
      formatHumanDate: Engine.formatHumanDate,
    });
    appData.shareDataUrl = canvas.toDataURL("image/png");
    $("share-preview-img").src = appData.shareDataUrl;
  }

  function openShareStudio(quoteId, badgeText, activeEvent) {
    const q = appData.quoteById.get(quoteId);
    if (!q) return;
    appData.shareQuoteId = quoteId;
    appData.shareBadge = badgeText || "";
    appData.shareEvent = activeEvent || null;
    // Match current widget theme initially
    if (["x-dark", "twitter-light", "donda"].includes(appData.state.theme)) {
      appData.shareStyle = appData.state.theme;
    }
    renderShareStudioControls();
    $("share-modal").classList.remove("hidden");
    renderSharePreview();
  }

  function closeShareStudio() {
    appData.shareQuoteId = null;
    $("share-modal").classList.add("hidden");
  }

  // === LinkedIn Post Preview & Zapier Webhook ===
  function buildLinkedInDraftCaption(q, era, ins, lang, attachPhoto) {
    const mode = (lang || "both").toLowerCase();
    const blocks = [];
    if (!attachPhoto) {
      const yr = q.d ? q.d.slice(0, 4) : "";
      const attrParts = [];
      if (yr) attrParts.push(yr);
      if (era && era.label) attrParts.push(era.label);
      const attr = attrParts.length ? `— Ye (${attrParts.join(" · ")})` : "— Ye";
      blocks.push(`“${q.t}”\n${attr}`);
    }
    if (mode === "both" || mode === "en") {
      blocks.push(`${ins.meaningEn}\n\n→ ${ins.applyEn}`);
    }
    if (mode === "both") {
      blocks.push("—");
    }
    if (mode === "both" || mode === "ru") {
      blocks.push(`${ins.meaningRu}\n\n→ ${ins.applyRu}`);
    }
    blocks.push("#mindset #creativity #focus");
    return blocks.join("\n\n");
  }

  async function renderLinkedInPhotoPreview() {
    const q = appData.quoteById.get(appData.linkedinQuoteId);
    if (!q) return;
    const era = Engine.getEraForQuote(q);
    const canvas = $("share-canvas");
    await ShareStudio.renderShareCard(canvas, {
      quote: q,
      era,
      formatId: appData.linkedinFormat || "telegram",
      styleId: appData.linkedinStyle || "x-dark",
      avatarDataUrl: getEraAvatarDataUrl(era.key),
      badge: q.d ? q.d.slice(0, 4) : era.years,
      showBadge: Boolean(appData.linkedinShowBadge),
      showFooter: Boolean(appData.linkedinShowFooter),
      meaningText: "",
      formatHumanDate: Engine.formatHumanDate,
    });
    appData.linkedinImageDataUrl = canvas.toDataURL("image/jpeg", 0.88);
    $("linkedin-preview-img").src = appData.linkedinImageDataUrl;
  }

  function renderLinkedInStyleAndFormatChips() {
    $("linkedin-format-chips").querySelectorAll("[data-li-fmt]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-li-fmt") === appData.linkedinFormat);
    });
    $("linkedin-style-chips").innerHTML = ShareStudio.STYLES.map(
      (s) =>
        `<button class="chip ${appData.linkedinStyle === s.id ? "active" : ""}" data-li-sty="${s.id}">${esc(s.label)}</button>`
    ).join("");
    $("linkedin-style-chips").querySelectorAll("[data-li-sty]").forEach((btn) => {
      btn.onclick = () => {
        appData.linkedinStyle = btn.getAttribute("data-li-sty");
        renderLinkedInStyleAndFormatChips();
        renderLinkedInPhotoPreview();
      };
    });
  }

  function renderLinkedInModal(keepCaption) {
    const q = appData.quoteById.get(appData.linkedinQuoteId);
    if (!q) return;
    const era = Engine.getEraForQuote(q);
    const ins = Insights.getQuoteInsight(q, era, appData.state, appData.linkedinEvent);
    const lang = appData.state.linkedinLang || "both";
    const attach = appData.linkedinAttachPhoto !== false;
    $("linkedin-toggle-photo").checked = attach;
    $("linkedin-toggle-badge").checked = Boolean(appData.linkedinShowBadge);
    $("linkedin-toggle-footer").checked = Boolean(appData.linkedinShowFooter);
    $("linkedin-preview-stage").classList.toggle("hidden", !attach);
    $("linkedin-format-chips").classList.toggle("hidden", !attach);
    $("linkedin-style-chips").classList.toggle("hidden", !attach);
    renderLinkedInStyleAndFormatChips();
    $("linkedin-modal-lang").querySelectorAll("[data-li-modal-lang]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-li-modal-lang") === lang);
    });
    if (!keepCaption) {
      $("linkedin-caption-text").value = buildLinkedInDraftCaption(q, era, ins, lang, attach);
    }
  }

  function openLinkedInModal(quoteId, activeEvent) {
    const q = appData.quoteById.get(quoteId);
    if (!q) return;
    appData.linkedinQuoteId = quoteId;
    appData.linkedinEvent = activeEvent || null;
    appData.linkedinAttachPhoto = true;
    appData.linkedinShowBadge = false;
    appData.linkedinShowFooter = false;
    appData.linkedinFormat = "telegram";
    appData.linkedinStyle =
      appData.shareStyle ||
      (["x-dark", "twitter-light", "donda"].includes(appData.state.theme) ? appData.state.theme : "x-dark");
    appData.linkedinImageDataUrl = "";
    setStatus("linkedin-post-status", "", "");
    renderLinkedInModal(false);
    $("linkedin-modal").classList.remove("hidden");
    renderLinkedInPhotoPreview();
  }

  function closeLinkedInModal() {
    appData.linkedinQuoteId = null;
    appData.linkedinEvent = null;
    appData.linkedinImageDataUrl = "";
    $("linkedin-modal").classList.add("hidden");
  }

  function setStatus(elId, text, type) {
    const el = $(elId);
    if (!text) {
      el.classList.add("hidden");
      return;
    }
    el.textContent = text;
    el.className = "status-line" + (type ? " " + type : "");
    el.classList.remove("hidden");
  }

  function switchTab(tabName) {
    appData.activeTab = tabName;
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${tabName}`);
    });
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-tab") === tabName);
    });
    if (tabName === "today") renderToday();
    if (tabName === "schedule") renderSchedule();
    if (tabName === "archive") {
      renderArchiveChips();
      renderArchiveList();
    }
    if (tabName === "settings") renderSettings();
  }

  // === Event Binding ===
  function bindEvents() {
    // Tab bar
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.onclick = () => switchTab(btn.getAttribute("data-tab"));
    });
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.onclick = () => switchTab(btn.getAttribute("data-nav"));
    });

    // Today navigation
    $("btn-prev-day").onclick = () => {
      appData.selectedDateISO = Engine.addDaysISO(appData.selectedDateISO, -1);
      renderToday();
    };
    $("btn-next-day").onclick = () => {
      appData.selectedDateISO = Engine.addDaysISO(appData.selectedDateISO, 1);
      renderToday();
    };
    $("btn-jump-today").onclick = () => {
      appData.selectedDateISO = appData.todayISO;
      renderToday();
    };
    $("input-jump-date").onchange = (e) => {
      if (e.target.value) {
        appData.selectedDateISO = e.target.value;
        renderToday();
      }
    };

    // Hero actions
    $("btn-reroll").onclick = async () => {
      const d = appData.selectedDateISO;
      // If currently pinned, unpin so Shuffle cycles cleanly
      if (appData.state.pinnedByDate[d]) {
        delete appData.state.pinnedByDate[d];
      }
      appData.state.rerollByDate[d] = (Number(appData.state.rerollByDate[d]) || 0) + 1;
      await persistState();
      renderToday();
    };

    $("btn-fav-hero").onclick = async () => {
      const resolved = Engine.resolveQuoteForDate(appData.quotes, appData.state, appData.selectedDateISO, appData.externalEvents);
      toggleFavorite(resolved.quote.i);
      await persistState();
      renderToday();
    };

    $("btn-pin-hero").onclick = async () => {
      const resolved = Engine.resolveQuoteForDate(appData.quotes, appData.state, appData.selectedDateISO, appData.externalEvents);
      await setQuoteOnTodayWidget(resolved.quote.i);
    };

    $("btn-share-hero").onclick = () => {
      const resolved = Engine.resolveQuoteForDate(appData.quotes, appData.state, appData.selectedDateISO, appData.externalEvents);
      openShareStudio(resolved.quote.i, resolved.badge, resolved.activeEvent);
    };

    // Photo attach (Scriptable native library OR browser file input)
    $("btn-attach-photo").onclick = async () => {
      if (isScriptable) {
        try {
          const picked = await Runtime.pickPhoto();
          if (picked && picked.base64) {
            appData.pendingPhoto = {
              base64: picked.base64,
              mimeType: picked.mimeType || "image/jpeg",
              dataUrl: `data:${picked.mimeType || "image/jpeg"};base64,${picked.base64}`,
            };
            $("photo-preview-img").src = appData.pendingPhoto.dataUrl;
            $("photo-preview-box").classList.remove("hidden");
            showToast("Photo attached");
          }
        } catch (err) {
          showToast("Photo picker error: " + err.message);
        }
      } else {
        $("input-photo-file").click();
      }
    };

    $("input-photo-file").onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || "");
        const base64 = dataUrl.split(",")[1] || "";
        appData.pendingPhoto = {
          base64,
          mimeType: file.type || "image/jpeg",
          dataUrl,
        };
        $("photo-preview-img").src = dataUrl;
        $("photo-preview-box").classList.remove("hidden");
        showToast("Photo attached");
      };
      reader.readAsDataURL(file);
    };

    $("btn-clear-photo").onclick = () => {
      appData.pendingPhoto = null;
      $("input-photo-file").value = "";
      $("photo-preview-box").classList.add("hidden");
    };

    // ICS import
    $("btn-import-ics").onclick = () => $("input-ics-file").click();
    $("input-ics-file").onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = Parser.parseICS(String(reader.result || ""));
        appData.pendingParsed = {
          ...res,
          summary: `Imported ${res.events.length} events from ${file.name}`,
          sourceLabel: "ICS CALENDAR",
        };
        renderParsedPreview();
        setStatus("import-status", `Parsed ${res.events.length} events from .ics file.`, "ok");
      };
      reader.readAsText(file);
    };

    // Offline Parse
    $("btn-parse-offline").onclick = () => {
      const text = $("input-schedule-text").value.trim();
      if (!text) {
        setStatus("import-status", "Paste schedule text first (or attach a photo for Gemini AI).", "error");
        return;
      }
      const res = Parser.parseFreeformSchedule(text, appData.todayISO);
      if (res.events.length === 0 && res.weeklyClasses.length === 0) {
        setStatus("import-status", "No dates detected offline. Try formats like '15.12 Calculus Exam' or use Gemini AI.", "error");
        return;
      }
      appData.pendingParsed = {
        ...res,
        summary: `Offline parser found ${res.events.length} dated events and ${res.weeklyClasses.length} weekly days.`,
        sourceLabel: "OFFLINE PARSER",
      };
      renderParsedPreview();
      setStatus("import-status", appData.pendingParsed.summary, "ok");
    };

    // Gemini AI Analyze
    $("btn-analyze-ai").onclick = async () => {
      const text = $("input-schedule-text").value.trim();
      const photo = appData.pendingPhoto;
      if (!text && !photo) {
        setStatus("import-status", "Paste schedule text or attach a schedule screenshot first.", "error");
        return;
      }
      if (!appData.state.geminiApiKey) {
        setStatus("import-status", "Add your free Gemini API key in Settings first, or tap Parse Offline.", "error");
        return;
      }
      const btn = $("btn-analyze-ai");
      btn.disabled = true;
      btn.textContent = "Analyzing...";
      setStatus("import-status", "Calling Gemini API to parse schedule & match authentic Ye quotes...", "");
      try {
        const res = await Runtime.geminiAnalyze({
          apiKey: appData.state.geminiApiKey,
          model: appData.state.geminiModel || Gemini.DEFAULT_MODEL,
          scheduleText: text,
          imageBase64: photo ? photo.base64 : "",
          imageMimeType: photo ? photo.mimeType : "image/jpeg",
          referenceDateISO: appData.todayISO,
        });
        appData.pendingParsed = {
          ...res,
          sourceLabel: "GEMINI AI",
        };
        renderParsedPreview();
        setStatus("import-status", res.summary || `Matched ${res.events.length} events.`, "ok");
      } catch (err) {
        setStatus("import-status", err.message, "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "Analyze with Gemini AI";
      }
    };

    // Commit / Discard Parsed
    $("btn-commit-parsed").onclick = async () => {
      const p = appData.pendingParsed;
      if (!p) return;
      // Merge deduplicating by date+title
      const existingKeys = new Set(appData.state.events.map((e) => `${e.date}::${e.title.toLowerCase()}`));
      for (const ev of p.events) {
        const k = `${ev.date}::${ev.title.toLowerCase()}`;
        if (existingKeys.has(k)) {
          appData.state.events = appData.state.events.filter((e) => `${e.date}::${e.title.toLowerCase()}` !== k);
        }
        appData.state.events.push(ev);
      }
      if (p.weeklyClasses && p.weeklyClasses.length > 0) {
        const byDay = new Map(appData.state.weeklyClasses.map((w) => [w.weekday, w]));
        for (const w of p.weeklyClasses) byDay.set(w.weekday, w);
        appData.state.weeklyClasses = Array.from(byDay.values()).sort((a, b) => a.weekday - b.weekday);
      }
      appData.pendingParsed = null;
      appData.pendingPhoto = null;
      $("photo-preview-box").classList.add("hidden");
      $("input-schedule-text").value = "";
      renderParsedPreview();
      await persistState();
      renderSchedule();
      renderToday();
      showToast("Schedule saved");
    };

    $("btn-discard-parsed").onclick = () => {
      appData.pendingParsed = null;
      renderParsedPreview();
    };

    // Manual Add
    $("btn-add-manual").onclick = async () => {
      const date = $("manual-date").value;
      const title = $("manual-title").value.trim();
      const category = $("manual-category").value;
      if (!date || !title) {
        showToast("Enter both date and title");
        return;
      }
      appData.state.events.push({
        id: `ev_man_${Date.now()}`,
        date,
        title,
        category,
        intensity: Engine.HIGH_STAKES_CATEGORIES.has(category) ? 3 : 2,
        assignedQuoteId: null,
        reason: "",
        source: "manual",
      });
      $("manual-title").value = "";
      await persistState();
      renderSchedule();
      renderToday();
      showToast("Key date added");
    };

    $("btn-clear-weekly").onclick = async () => {
      appData.state.weeklyClasses = [];
      await persistState();
      renderSchedule();
      showToast("Weekly timetable cleared");
    };

    // Archive Search
    $("archive-search").oninput = (e) => {
      appData.archiveQuery = e.target.value || "";
      appData.archiveLimit = 50;
      renderArchiveList();
    };
    $("btn-archive-more").onclick = () => {
      appData.archiveLimit += 60;
      renderArchiveList();
    };

    // Quote Detail Sheet bindings
    $("btn-close-detail").onclick = closeDetailModal;
    $("detail-modal").onclick = (e) => {
      if (e.target === $("detail-modal")) closeDetailModal();
    };
    $("detail-lang-selector").querySelectorAll("[data-lang]").forEach((btn) => {
      btn.onclick = async () => {
        appData.state.insightLang = btn.getAttribute("data-lang");
        await persistState();
        renderDetailSheet();
      };
    });
    $("btn-detail-widget").onclick = async () => {
      if (!appData.detailQuoteId) return;
      await setQuoteOnTodayWidget(appData.detailQuoteId);
      renderDetailSheet();
    };
    $("btn-detail-share").onclick = () => {
      const qid = appData.detailQuoteId;
      const ev = appData.detailEvent;
      if (!qid) return;
      closeDetailModal();
      openShareStudio(qid, "", ev);
    };
    $("btn-detail-linkedin").onclick = () => {
      const qid = appData.detailQuoteId;
      const ev = appData.detailEvent;
      if (!qid) return;
      closeDetailModal();
      openLinkedInModal(qid, ev);
    };
    $("btn-detail-fav").onclick = async () => {
      if (!appData.detailQuoteId) return;
      toggleFavorite(appData.detailQuoteId);
      await persistState();
      renderDetailSheet();
      renderToday();
      if (appData.activeTab === "archive") renderArchiveList();
    };
    $("btn-detail-pin").onclick = () => {
      const qid = appData.detailQuoteId;
      if (!qid) return;
      closeDetailModal();
      openAssignModal(qid);
    };
    $("btn-detail-copy").onclick = async () => {
      const q = appData.quoteById.get(appData.detailQuoteId);
      if (!q) return;
      await Runtime.copyText(q.t);
      showToast("Copied tweet");
    };
    $("btn-detail-ai").onclick = async () => {
      const q = appData.quoteById.get(appData.detailQuoteId);
      if (!q) return;
      if (!appData.state.geminiApiKey) {
        setStatus("detail-ai-status", "Add your free Gemini API key in Settings to unlock AI Deep Dives (offline EN+RU analysis is already shown above).", "error");
        return;
      }
      const btn = $("btn-detail-ai");
      btn.disabled = true;
      btn.textContent = "Analyzing with Gemini AI...";
      setStatus("detail-ai-status", "Generating deep EN + RU breakdown...", "");
      try {
        const era = Engine.getEraForQuote(q);
        const res = await Runtime.geminiExplain({
          apiKey: appData.state.geminiApiKey,
          model: appData.state.geminiModel || Gemini.DEFAULT_MODEL,
          quote: q,
          era,
          eventContext: appData.detailEvent ? appData.detailEvent.title : "",
        });
        appData.state.insightsCache[q.i] = res;
        await persistState();
        renderDetailSheet();
        setStatus("detail-ai-status", "Saved Gemini AI breakdown locally for offline access.", "ok");
      } catch (err) {
        setStatus("detail-ai-status", err.message, "error");
      } finally {
        btn.disabled = false;
      }
    };

    // Share Studio bindings
    $("btn-close-share").onclick = closeShareStudio;
    $("share-modal").onclick = (e) => {
      if (e.target === $("share-modal")) closeShareStudio();
    };
    $("share-meaning-selector").querySelectorAll("[data-share-meaning]").forEach((btn) => {
      btn.onclick = () => {
        appData.shareMeaning = btn.getAttribute("data-share-meaning");
        renderShareStudioControls();
        renderSharePreview();
      };
    });
    $("share-toggle-badge").onchange = (e) => {
      appData.shareShowBadge = e.target.checked;
      renderSharePreview();
    };
    $("share-toggle-footer").onchange = (e) => {
      appData.shareShowFooter = e.target.checked;
      renderSharePreview();
    };
    $("btn-share-native").onclick = async () => {
      if (!appData.shareDataUrl) await renderSharePreview();
      const fname = `ye-daily-${appData.shareFormat}-${appData.shareStyle}.png`;
      try {
        await Runtime.sharePhotoBase64(appData.shareDataUrl, fname);
        showToast(isScriptable ? "Opened iOS Share Sheet" : "Downloaded HD PNG");
      } catch (err) {
        showToast("Share error: " + err.message);
      }
    };
    $("btn-share-save").onclick = async () => {
      if (!appData.shareDataUrl) await renderSharePreview();
      const fname = `ye-daily-${appData.shareFormat}-${appData.shareStyle}.png`;
      try {
        await Runtime.savePhotoBase64(appData.shareDataUrl, fname);
        showToast(isScriptable ? "Saved HD card to Photos ✓" : "Downloaded HD PNG ✓");
      } catch (err) {
        showToast("Save error: " + err.message);
      }
    };
    $("btn-share-linkedin").onclick = () => {
      const qid = appData.shareQuoteId;
      const ev = appData.shareEvent;
      if (!qid) return;
      closeShareStudio();
      openLinkedInModal(qid, ev);
    };

    // LinkedIn Modal bindings
    $("btn-close-linkedin").onclick = closeLinkedInModal;
    $("btn-cancel-linkedin").onclick = closeLinkedInModal;
    $("linkedin-modal").onclick = (e) => {
      if (e.target === $("linkedin-modal")) closeLinkedInModal();
    };
    $("linkedin-toggle-photo").onchange = (e) => {
      appData.linkedinAttachPhoto = e.target.checked;
      renderLinkedInModal(false);
      if (appData.linkedinAttachPhoto && !appData.linkedinImageDataUrl) {
        renderLinkedInPhotoPreview();
      }
    };
    $("linkedin-toggle-badge").onchange = (e) => {
      appData.linkedinShowBadge = e.target.checked;
      renderLinkedInPhotoPreview();
    };
    $("linkedin-toggle-footer").onchange = (e) => {
      appData.linkedinShowFooter = e.target.checked;
      renderLinkedInPhotoPreview();
    };
    $("linkedin-format-chips").querySelectorAll("[data-li-fmt]").forEach((btn) => {
      btn.onclick = () => {
        appData.linkedinFormat = btn.getAttribute("data-li-fmt");
        renderLinkedInStyleAndFormatChips();
        renderLinkedInPhotoPreview();
      };
    });
    $("linkedin-modal-lang").querySelectorAll("[data-li-modal-lang]").forEach((btn) => {
      btn.onclick = async () => {
        appData.state.linkedinLang = btn.getAttribute("data-li-modal-lang");
        await persistState();
        renderLinkedInModal(false);
      };
    });
    $("btn-confirm-linkedin").onclick = async () => {
      const q = appData.quoteById.get(appData.linkedinQuoteId);
      const customCaption = $("linkedin-caption-text").value.trim();
      const webhookUrl = (appData.state.linkedinWebhookUrl || "").trim();
      if (!customCaption) {
        setStatus("linkedin-post-status", "Caption cannot be empty.", "error");
        return;
      }
      if (!webhookUrl) {
        setStatus("linkedin-post-status", "Set your Zapier LinkedIn Webhook URL in Settings first.", "error");
        return;
      }
      const btn = $("btn-confirm-linkedin");
      btn.disabled = true;
      btn.textContent = "Publishing...";
      setStatus("linkedin-post-status", "Uploading tweet card & publishing to LinkedIn...", "");
      try {
        if (appData.linkedinAttachPhoto && !appData.linkedinImageDataUrl) {
          await renderLinkedInPhotoPreview();
        }
        const era = q ? Engine.getEraForQuote(q) : null;
        await Runtime.postLinkedInWebhook(webhookUrl, {
          quote: q ? q.t : "",
          date: q ? q.d : "",
          era: era ? era.label : "",
          lang: appData.state.linkedinLang || "both",
          customCaption,
          imageBase64: appData.linkedinAttachPhoto ? appData.linkedinImageDataUrl : "",
          imageMimeType: "image/jpeg",
        });
        setStatus("linkedin-post-status", "Published with photo to LinkedIn via Zapier ✓", "ok");
        showToast("Posted to LinkedIn ✓");
        setTimeout(() => closeLinkedInModal(), 900);
      } catch (err) {
        setStatus("linkedin-post-status", err.message, "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "Publish to LinkedIn";
      }
    };

    // Settings LinkedIn bindings
    $("input-linkedin-webhook").onchange = async (e) => {
      appData.state.linkedinWebhookUrl = e.target.value.trim();
      await persistState();
      showToast("LinkedIn webhook saved");
    };
    $("linkedin-lang-selector").querySelectorAll("[data-li-lang]").forEach((btn) => {
      btn.onclick = async () => {
        appData.state.linkedinLang = btn.getAttribute("data-li-lang");
        await persistState();
        renderSettings();
        showToast("LinkedIn language updated");
      };
    });

    // Modal
    $("btn-close-modal").onclick = closeAssignModal;
    $("btn-cancel-assign").onclick = closeAssignModal;
    $("btn-confirm-assign").onclick = async () => {
      const date = $("assign-modal-date").value;
      if (!date || !appData.assignQuoteId) return;
      appData.state.pinnedByDate[date] = appData.assignQuoteId;
      await persistState();
      closeAssignModal();
      appData.selectedDateISO = date;
      showToast("Pinned to " + Engine.formatHumanDate(date));
      switchTab("today");
    };

    // Settings
    $("theme-selector").querySelectorAll("[data-theme]").forEach((btn) => {
      btn.onclick = async () => {
        appData.state.theme = btn.getAttribute("data-theme");
        await persistState();
        renderSettings();
        renderToday();
        showToast("Widget theme updated");
      };
    });

    $("avatar-pack-selector").querySelectorAll("[data-avatar-pack]").forEach((btn) => {
      btn.onclick = async () => {
        appData.state.avatarPack = btn.getAttribute("data-avatar-pack");
        await persistState();
        renderSettings();
        renderToday();
        if (appData.activeTab === "archive") renderArchiveList();
        showToast(appData.state.avatarPack === "twitter" ? "Twitter Era PFPs active" : "Real Portraits active");
      };
    });

    $("toggle-otd").onchange = async (e) => {
      appData.state.onThisDayDefault = e.target.checked;
      await persistState();
      renderToday();
    };
    $("toggle-eve").onchange = async (e) => {
      appData.state.examEveMode = e.target.checked;
      await persistState();
      renderToday();
    };
    $("toggle-badge").onchange = async (e) => {
      appData.state.showBadgeOnWidget = e.target.checked;
      await persistState();
      renderSettings();
      renderToday();
    };
    $("toggle-cal").onchange = async (e) => {
      appData.state.useAppleCalendar = e.target.checked;
      await persistState();
      if (e.target.checked && isScriptable) {
        const res = await Runtime.syncAppleCalendar();
        appData.externalEvents = (res && res.events) || [];
        showToast(`Synced ${appData.externalEvents.length} calendar events`);
      }
      renderToday();
    };

    $("input-gemini-key").onchange = async (e) => {
      appData.state.geminiApiKey = e.target.value.trim();
      await persistState();
      showToast("API key saved locally");
    };
    $("select-gemini-model").onchange = async (e) => {
      appData.state.geminiModel = e.target.value;
      await persistState();
      showToast("Model updated");
    };
    $("btn-toggle-key").onclick = () => {
      const inp = $("input-gemini-key");
      const show = inp.type === "password";
      inp.type = show ? "text" : "password";
      $("btn-toggle-key").textContent = show ? "Hide" : "Show";
    };
    $("btn-test-gemini").onclick = async () => {
      const key = $("input-gemini-key").value.trim();
      const model = $("select-gemini-model").value;
      appData.state.geminiApiKey = key;
      appData.state.geminiModel = model;
      await persistState();
      setStatus("gemini-test-status", "Testing connection...", "");
      try {
        const res = await Runtime.geminiTest(key, model);
        setStatus("gemini-test-status", `Connected to ${res.model}. Ready for photo & text parsing.`, "ok");
      } catch (err) {
        setStatus("gemini-test-status", err.message, "error");
      }
    };

    $("btn-export-state").onclick = async () => {
      const safeCopy = { ...appData.state, geminiApiKey: "[REDACTED]" };
      await Runtime.copyText(JSON.stringify(safeCopy, null, 2));
      showToast("Backup JSON copied");
    };
    $("btn-clear-events").onclick = async () => {
      appData.state.events = [];
      appData.state.weeklyClasses = [];
      await persistState();
      renderSchedule();
      renderToday();
      showToast("Schedule cleared");
    };
  }

  // === Boot ===
  async function init() {
    bindEvents();
    try {
      const boot = await Runtime.bootstrap();
      appData.platform = boot.platform || appData.platform;
      appData.todayISO = boot.todayISO || appData.todayISO;
      appData.selectedDateISO = appData.todayISO;
      appData.quotes = boot.quotes || [];
      appData.quoteById = new Map(appData.quotes.map((q) => [q.i, q]));
      appData.state = Engine.normalizeState(boot.state);
      appData.externalEvents = boot.externalEvents || [];

      $("topbar-meta").textContent = `${appData.quotes.length} QUOTES · ${isScriptable ? "IOS" : "WEB"}`;
      renderToday();
      renderArchiveChips();
    } catch (err) {
      $("topbar-meta").textContent = "ERROR";
      $("hero-card-container").innerHTML = `<div class="empty-state">Failed to initialize: ${esc(err.message)}</div>`;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
