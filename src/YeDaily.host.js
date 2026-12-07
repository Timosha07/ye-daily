// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: quote-right;
/*
 * YE DAILY — Native iOS Home Screen Widget & Full App Host for Scriptable
 * Zero sideloading · Zero 7-day re-signing · 100% offline archive · Optional Gemini AI
 *
 * Build artifact: bundled automatically by `node ye-daily/scripts/build_dist.js`.
 */

/* __INLINED_MODULES__ */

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
