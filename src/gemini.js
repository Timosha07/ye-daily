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
