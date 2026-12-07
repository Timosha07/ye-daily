"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");

const ROOT = path.resolve(__dirname, "..");
const Engine = require(path.join(ROOT, "src", "engine.js"));
const Parser = require(path.join(ROOT, "src", "schedule_parser.js"));
const Gemini = require(path.join(ROOT, "src", "gemini.js"));
const Insights = require(path.join(ROOT, "src", "insights.js"));
const ShareStudio = require(path.join(ROOT, "src", "share_studio.js"));
const Widget = require(path.join(ROOT, "src", "widget.js"));
const { createServer } = require(path.join(ROOT, "scripts", "serve_install.js"));

const archiveData = JSON.parse(
  fs.readFileSync(path.join(ROOT, "dist", "YeDaily", "ye_archive.json"), "utf8")
);
const quotes = archiveData.quotes;

test("Archive integrity: clean, deduplicated, authentic, high coverage", () => {
  assert.ok(Array.isArray(quotes) && quotes.length >= 1500, `Expected >= 1500 quotes, got ${quotes.length}`);
  const ids = new Set();
  const mmdd = new Set();
  const tagCounts = new Map();

  for (const q of quotes) {
    assert.ok(q.i && !ids.has(q.i), `Duplicate or missing id: ${q.i}`);
    ids.add(q.i);
    assert.ok(typeof q.t === "string" && q.t.trim().length >= 10, `Invalid text for ${q.i}`);
    assert.ok(!q.t.toLowerCase().startsWith("rt @"), `Retweet leaked: ${q.t}`);
    assert.ok(!q.t.endsWith("…"), `Truncated tweet leaked: ${q.t}`);
    if (q.d) {
      assert.match(q.d, /^\d{4}-\d{2}-\d{2}$/, `Bad date: ${q.d}`);
      const yr = Number(q.d.slice(0, 4));
      assert.ok(yr >= 2004 && yr <= 2021, `Unexpected year ${yr} in ${q.i}`);
      mmdd.add(q.d.slice(5, 10));
    }
    for (const tag of q.g || []) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }

  assert.ok(mmdd.size >= 250, `Expected >= 250 MM-DD calendar days, got ${mmdd.size}`);
  for (const reqTag of ["exam", "prep", "confidence", "creativity", "resilience", "mindset", "hustle", "classic", "funny"]) {
    assert.ok((tagCounts.get(reqTag) || 0) >= 30, `Tag '${reqTag}' underpopulated`);
  }
  assert.ok(quotes.some((q) => q.t.toLowerCase() === "i be taking naps"), "Missing iconic 'I be taking naps'");
  assert.ok(quotes.some((q) => q.t.toLowerCase().includes("freeze to death")), "Missing 'freeze to death'");
  assert.ok(quotes.some((q) => q.t.toLowerCase().includes("responsible for this water bottle")), "Missing water bottle tweet");
});

test("Engine priority: Pinned > AI Event > Offline Event > Exam Eve > On This Day", () => {
  const base = Engine.defaultState();

  // 1. On This Day (April 17 has iconic 2018 Ye tweets!)
  const otd = Engine.resolveQuoteForDate(quotes, base, "2026-04-17", []);
  assert.equal(otd.mode, "on-this-day");
  assert.equal(otd.quote.d.slice(5, 10), "04-17");
  assert.ok(otd.onThisDayList.length >= 1);

  // 2. Exam Eve (tomorrow 2026-12-15 is an exam -> 2026-12-14 becomes EXAM EVE)
  const withExam = Engine.normalizeState({
    ...base,
    events: [
      {
        id: "ev1",
        date: "2026-12-15",
        title: "Calculus Final Exam",
        category: "exam",
        intensity: 3,
        assignedQuoteId: "c_grammys_2005",
        reason: "Pure championship confidence for exam day.",
      },
    ],
  });
  const eve = Engine.resolveQuoteForDate(quotes, withExam, "2026-12-14", []);
  assert.equal(eve.mode, "exam-eve");
  assert.equal(eve.badge, "EXAM EVE · LOCK IN");
  assert.ok(eve.subtitle.includes("Calculus Final Exam"));

  // 3. AI-assigned quote on exam day
  const examDay = Engine.resolveQuoteForDate(quotes, withExam, "2026-12-15", []);
  assert.equal(examDay.mode, "event-ai");
  assert.equal(examDay.quote.i, "c_grammys_2005");
  assert.equal(examDay.badge, "EXAM DAY");

  // 4. Shuffle on exam day rotates to another authentic exam-matched quote
  const shuffled = Engine.resolveQuoteForDate(
    quotes,
    { ...withExam, rerollByDate: { "2026-12-15": 1 } },
    "2026-12-15",
    []
  );
  assert.equal(shuffled.mode, "event");
  assert.ok(shuffled.quote && shuffled.quote.t.length > 0);

  // 5. Pinned overrides everything including AI event
  const pinned = Engine.resolveQuoteForDate(
    quotes,
    { ...withExam, pinnedByDate: { "2026-12-15": "c_flyness_2010" } },
    "2026-12-15",
    []
  );
  assert.equal(pinned.mode, "pinned");
  assert.equal(pinned.quote.i, "c_flyness_2010");

  // 6. Anti-hallucination guardrail: invalid assignedQuoteId falls back cleanly
  const badAi = Engine.normalizeState({
    ...base,
    events: [
      {
        id: "ev_bad",
        date: "2026-12-16",
        title: "Physics Midterm",
        category: "exam",
        intensity: 3,
        assignedQuoteId: "non_existent_hallucinated_id",
      },
    ],
  });
  const recovered = Engine.resolveQuoteForDate(quotes, badAi, "2026-12-16", []);
  assert.equal(recovered.mode, "event");
  assert.ok(quotes.some((q) => q.i === recovered.quote.i));
});

test("Offline Schedule Parser: RU/EN dates, year rollover, weekly timetable, and .ics", () => {
  const sample = [
    "15.12 10:00 Экзамен по матану",
    "18 декабря — Защита курсового проекта",
    "14.01 Экзамен по алгоритмам",
    "Dec 22 System Design Interview",
    "Пн: Матан, Физика, Алгоритмы",
    "Wed: Databases, OS",
  ].join("\n");

  const parsed = Parser.parseFreeformSchedule(sample, "2026-12-03");
  assert.equal(parsed.events.length, 4);
  assert.equal(parsed.events[0].date, "2026-12-15");
  assert.equal(parsed.events[0].category, "exam");
  assert.equal(parsed.events[1].date, "2026-12-18");
  assert.equal(parsed.events[1].category, "defense");
  // Year rollover from Dec 2026 -> Jan 2027
  assert.equal(parsed.events[2].date, "2027-01-14");
  assert.equal(parsed.events[2].category, "exam");
  assert.equal(parsed.events[3].date, "2026-12-22");
  assert.equal(parsed.events[3].category, "interview");

  assert.equal(parsed.weeklyClasses.length, 2);
  const mon = parsed.weeklyClasses.find((w) => w.weekday === 1);
  assert.ok(mon && mon.subjects.length === 3 && mon.intensity === 3);

  const ics = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "DTSTART:20261219T090000Z",
    "SUMMARY:Operating Systems Final",
    " Exam",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const icsParsed = Parser.parseICS(ics);
  assert.equal(icsParsed.events.length, 1);
  assert.equal(icsParsed.events[0].date, "2026-12-19");
  assert.equal(icsParsed.events[0].category, "exam");
  assert.equal(icsParsed.events[0].title, "Operating Systems FinalExam");
});

test("Gemini Interactions API v1 client: multimodal payload, steps parsing, and ID guardrail", async () => {
  const candidates = Engine.selectCandidatePoolForAI(quotes, 40);
  const validIds = new Set(quotes.map((q) => q.i));
  let capturedUrl = "";
  let capturedHeaders = null;
  let capturedBody = null;

  const mockPost = async (url, headers, body) => {
    capturedUrl = url;
    capturedHeaders = headers;
    capturedBody = body;
    return {
      id: "v1_mock_123",
      status: "completed",
      model: "gemini-4-hydrogen",
      steps: [
        { type: "user_input", content: [{ type: "text", text: "..." }] },
        {
          type: "model_output",
          content: [
            {
              type: "text",
              text: JSON.stringify({
                events: [
                  {
                    date: "2026-12-15",
                    title: "Calculus Final",
                    category: "exam",
                    intensity: 3,
                    assignedQuoteId: "c_grammys_2005",
                    reason: "Walk into the final knowing victory is already yours.",
                  },
                  {
                    date: "2026-12-18",
                    title: "Linear Algebra Quiz",
                    category: "exam",
                    intensity: 2,
                    assignedQuoteId: "hallucinated_fake_id_999",
                    reason: "Fake quote should be rejected.",
                  },
                ],
                weeklyClasses: [{ weekday: 1, subjects: ["Calculus", "Physics"], intensity: 2 }],
                summary: "Parsed 2 exams and 1 weekly study day.",
              }),
            },
          ],
        },
      ],
    };
  };

  const res = await Gemini.analyzeScheduleWithGemini(
    {
      apiKey: "test-key-123",
      model: "gemini-4-hydrogen",
      scheduleText: "15.12 Calculus Final",
      imageBase64: "data:image/png;base64,iVBORw0KGgo=",
      imageMimeType: "image/png",
      referenceDateISO: "2026-12-03",
      candidateQuotes: candidates,
      validQuoteIdSet: validIds,
    },
    mockPost
  );

  assert.equal(capturedUrl, "https://generativelanguage.googleapis.com/v1/interactions");
  assert.equal(capturedHeaders["x-goog-api-key"], "test-key-123");
  assert.equal(capturedBody.model, "gemini-4-hydrogen");
  assert.equal(capturedBody.store, false);
  assert.equal(capturedBody.input.length, 2);
  assert.equal(capturedBody.input[1].type, "image");
  assert.equal(capturedBody.input[1].data, "iVBORw0KGgo=");
  assert.equal(capturedBody.response_format.mime_type, "application/json");

  assert.equal(res.events.length, 2);
  assert.equal(res.events[0].assignedQuoteId, "c_grammys_2005");
  // Hallucinated quote ID stripped cleanly to null
  assert.equal(res.events[1].assignedQuoteId, null);
  assert.equal(res.weeklyClasses.length, 1);
});

test("Scriptable Widget Renderer renders all 3 themes x 3 sizes cleanly WITHOUT ctx.clip()", () => {
  // Strict Scriptable API mock (DrawContext intentionally has NO clip() method!)
  class MockColor { constructor(hex) { this.hex = hex; } }
  class MockSize { constructor(w, h) { this.width = w; this.height = h; } }
  class MockRect { constructor(x, y, w, h) { this.x = x; this.y = y; this.w = w; this.h = h; } }
  class MockDrawContext {
    setFillColor() {}
    fillEllipse() {}
    setStrokeColor() {}
    setLineWidth() {}
    strokeEllipse() {}
    setTextAlignedCenter() {}
    setTextColor() {}
    setFont() {}
    drawTextInRect() {}
    getImage() { return { __img: true }; }
  }
  class MockNode {
    constructor(kind, val) { this.kind = kind; this.val = val; this.children = []; }
    layoutHorizontally() {}
    layoutVertically() {}
    centerAlignContent() {}
    setPadding() {}
    addSpacer(n) { this.children.push({ kind: "spacer", n }); }
    addStack() { const s = new MockNode("stack"); this.children.push(s); return s; }
    addText(t) { const n = new MockNode("text", t); this.children.push(n); return n; }
    addImage(i) { const n = new MockNode("image", i); this.children.push(n); return n; }
  }
  const MockFont = {
    heavySystemFont: (s) => ({ w: "heavy", s }),
    boldSystemFont: (s) => ({ w: "bold", s }),
    semiboldSystemFont: (s) => ({ w: "semibold", s }),
    semiboldMonospacedSystemFont: (s) => ({ w: "mono", s }),
    mediumSystemFont: (s) => ({ w: "medium", s }),
    regularSystemFont: (s) => ({ w: "regular", s }),
  };

  globalThis.Color = MockColor;
  globalThis.Size = MockSize;
  globalThis.Rect = MockRect;
  globalThis.DrawContext = MockDrawContext;
  globalThis.ListWidget = MockNode;
  globalThis.Font = MockFont;
  globalThis.SFSymbol = { named: (name) => ({ image: { __sf: name } }) };

  const state = Engine.defaultState();
  const resolved = Engine.resolveQuoteForDate(quotes, state, "2026-04-17", []);
  const mockAvatarImg = { __realEraAvatar: true };

  for (const theme of ["x-dark", "twitter-light", "donda"]) {
    for (const family of ["small", "medium", "large"]) {
      globalThis.config = { widgetFamily: family };
      // Test BOTH with real era avatar image AND with fallback monogram
      const w1 = Widget.createWidget(resolved, { ...state, theme }, Engine, mockAvatarImg);
      const w2 = Widget.createWidget(resolved, { ...state, theme }, Engine, null);
      assert.equal(w1.url, "scriptable:///run/YeDaily");
      assert.ok(w1.children.length > 0 && w2.children.length > 0, `Empty widget for ${theme}/${family}`);
    }
  }
  const errW = Widget.createErrorWidget("Test fallback");
  assert.ok(errW.children.length > 0);
});

test("HTTP Server & iOS Installer endpoints serve complete bundle", async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  const get = (p) =>
    new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${port}${p}`, (res) => {
        let body = "";
        res.on("data", (c) => (body += c));
        res.on("end", () => resolve({ status: res.statusCode, body }));
      }).on("error", reject);
    });

  try {
    const health = await get("/health");
    assert.equal(health.status, 200);
    assert.equal(JSON.parse(health.body).ok, true);

    const appPage = await get("/");
    assert.equal(appPage.status, 200);
    assert.ok(appPage.body.includes("YE DAILY"));

    const installPage = await get("/install");
    assert.equal(installPage.status, 200);
    assert.ok(installPage.body.includes(`http://127.0.0.1:${port}`));

    const installerJs = await get("/ios/YeDaily_Install.js");
    assert.equal(installerJs.status, 200);
    assert.ok(installerJs.body.includes(`http://127.0.0.1:${port}`));

    const hostJs = await get("/ios/YeDaily.js");
    assert.equal(hostJs.status, 200);
    assert.ok(hostJs.body.includes("YeWidget"));

    const arch = await get("/ios/ye_archive.json");
    assert.equal(arch.status, 200);
    assert.ok(JSON.parse(arch.body).quotes.length >= 1500);

    const av = await get("/ios/ye_avatars.json");
    assert.equal(av.status, 200);
    const avJson = JSON.parse(av.body);
    assert.equal(Object.keys(avJson.twitter).length, 7);
    assert.equal(Object.keys(avJson.portraits).length, 7);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("Era Avatars: all 7 Twitter PFPs & 7 Real Portraits map cleanly and decode to valid JPEGs", () => {
  const avBundle = JSON.parse(
    fs.readFileSync(path.join(ROOT, "dist", "YeDaily", "ye_avatars.json"), "utf8")
  );
  const expectedEras = ["graduation", "mbdtf", "yeezus", "tlop", "wyoming", "jik", "donda"];
  for (const packName of ["twitter", "portraits"]) {
    assert.ok(avBundle[packName], `Missing pack ${packName}`);
    for (const key of expectedEras) {
      const entry = avBundle[packName][key];
      assert.ok(entry && entry.b64 && entry.b64.length > 500, `Missing ${packName}.${key}`);
      const bytes = Buffer.from(entry.b64, "base64");
      assert.equal(bytes[0], 0xff, `Invalid JPEG header byte 0 for ${packName}.${key}`);
      assert.equal(bytes[1], 0xd8, `Invalid JPEG header byte 1 for ${packName}.${key}`);
    }
  }

  assert.equal(Engine.getEraForQuote({ d: "2005-02-13" }).key, "graduation");
  assert.equal(Engine.getEraForQuote({ d: "2011-10-18" }).key, "mbdtf");
  assert.equal(Engine.getEraForQuote({ d: "2013-09-23" }).key, "yeezus");
  assert.equal(Engine.getEraForQuote({ d: "2016-02-15" }).key, "tlop");
  assert.equal(Engine.getEraForQuote({ d: "2018-06-12" }).key, "wyoming");
  assert.equal(Engine.getEraForQuote({ d: "2020-09-16" }).key, "jik");
  assert.equal(Engine.getEraForQuote({ d: "2021-08-29" }).key, "donda");
});

test("Bilingual EN/RU Insights: curated, offline archive, and Gemini AI deep dive", async () => {
  const baseState = Engine.defaultState();

  // 1. Curated quote
  const grammys = quotes.find((q) => q.i === "c_grammys_2005");
  const curIns = Insights.getQuoteInsight(grammys, Engine.getEraForQuote(grammys), baseState, { title: "Calculus Final" });
  assert.equal(curIns.source, "curated");
  assert.ok(curIns.meaningEn.length > 30 && curIns.meaningRu.length > 30);
  assert.ok(curIns.applyEn.includes("Calculus Final"));
  assert.ok(curIns.applyRu.includes("Calculus Final"));

  // 2. Arbitrary archive tweet from 2018 Wyoming era
  const tw = quotes.find((q) => q.i.startsWith("tw_") && q.d && q.d.startsWith("2018-04"));
  const offIns = Insights.getQuoteInsight(tw, Engine.getEraForQuote(tw), baseState, null);
  assert.equal(offIns.source, "offline");
  assert.ok(offIns.eraContextEn.includes("2018") && offIns.eraContextRu.includes("2018"));
  assert.ok(offIns.meaningEn.length > 30 && offIns.meaningRu.length > 30);

  // 3. Gemini AI Deep Dive explainQuoteWithGemini + caching
  const aiRes = await Gemini.explainQuoteWithGemini(
    {
      apiKey: "test-key",
      model: "gemini-4-hydrogen",
      quote: tw,
      era: Engine.getEraForQuote(tw),
      eventContext: "Algorithms Midterm",
    },
    async () => ({
      steps: [
        {
          type: "model_output",
          content: [
            {
              type: "text",
              text: JSON.stringify({
                eraContextEn: "Spring 2018 Wyoming clarity period.",
                eraContextRu: "Весна 2018, период Вайоминга.",
                meaningEn: "Ye is pushing pure independent thinking.",
                meaningRu: "Канье говорит о независимом мышлении.",
                applyEn: "Trust your logic during Algorithms Midterm.",
                applyRu: "Доверяй своей логике на экзамене.",
              }),
            },
          ],
        },
      ],
    })
  );
  assert.equal(aiRes.source, "gemini-ai");
  const cachedState = { ...baseState, insightsCache: { [tw.i]: aiRes } };
  const fromCache = Insights.getQuoteInsight(tw, Engine.getEraForQuote(tw), cachedState, null);
  assert.equal(fromCache.source, "gemini-ai");
  assert.equal(fromCache.meaningRu, "Канье говорит о независимом мышлении.");
});

test("Built UI HTML has every DOM element ID referenced by app.js", () => {
  const html = fs.readFileSync(path.join(ROOT, "dist", "YeDaily", "ye_app.html"), "utf8");
  const js = fs.readFileSync(path.join(ROOT, "src", "ui", "app.js"), "utf8");
  const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  // Dynamically rendered IDs inside innerHTML templates
  htmlIds.add("btn-jump-next-ev");
  const refs = [...new Set([...js.matchAll(/\$\("([^"]+)"\)/g)].map((m) => m[1]))];
  assert.ok(refs.length >= 40, `Expected >= 40 DOM ID references, got ${refs.length}`);
  const missing = refs.filter((id) => !htmlIds.has(id));
  assert.deepEqual(missing, [], `Missing DOM IDs in ye_app.html: ${missing.join(", ")}`);
  // Ensure runtime bootstrap placeholder survived into built HTML for Scriptable host injection
  assert.ok(html.includes("/*__RUNTIME_BOOTSTRAP__*/"), "Missing Scriptable bootstrap hook");
});

test("Share Studio renders all 4 social formats x 5 styles without errors", async () => {
  assert.equal(ShareStudio.FORMATS.length, 4);
  assert.equal(ShareStudio.STYLES.length, 5);

  // Mock HTML5 Canvas 2D context
  const mockCtx = {
    save() {}, restore() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arcTo() {}, arc() {}, clip() {},
    fill() {}, stroke() {}, fillRect() {}, fillText() {}, drawImage() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    measureText(str) { return { width: String(str || "").length * 18 }; },
  };
  const mockCanvas = { width: 0, height: 0, getContext: () => mockCtx };
  const sampleQuote = quotes.find((q) => q.i === "c_grammys_2005") || quotes[0];
  const era = Engine.getEraForQuote(sampleQuote);

  for (const fmt of ShareStudio.FORMATS) {
    for (const st of ShareStudio.STYLES) {
      await ShareStudio.renderShareCard(mockCanvas, {
        quote: sampleQuote,
        era,
        formatId: fmt.id,
        styleId: st.id,
        avatarDataUrl: "",
        badge: "EXAM DAY",
        showBadge: true,
        showFooter: true,
        meaningText: "Test meaning caption on card.",
        formatHumanDate: Engine.formatHumanDate,
      });
      assert.equal(mockCanvas.width, fmt.w);
      assert.equal(mockCanvas.height, fmt.h);
    }
  }
});

