const PRIMARY_MODEL = "@cf/zai-org/glm-4.7-flash";
const FALLBACK_MODEL = "@cf/google/gemma-4-26b-a4b-it";
const VISION_MODEL = "@cf/moondream/moondream3.1-9B-A2B";
const hits = new Map();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function allowedRequest(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const now = Date.now();
  const record = hits.get(ip) || { start: now, count: 0 };
  if (now - record.start > 60_000) {
    record.start = now;
    record.count = 0;
  }
  record.count += 1;
  hits.set(ip, record);
  for (const [key, value] of hits) if (now - value.start > 120_000) hits.delete(key);
  return record.count <= 8;
}

function extractText(value, depth = 0) {
  if (depth > 7 || value == null) return "";
  if (typeof value === "string") {
    const text = value.trim();
    if ((text.startsWith("{") && text.endsWith("}")) || (text.startsWith("[") && text.endsWith("]"))) {
      try { return extractText(JSON.parse(text), depth + 1) || value; } catch {}
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(item => extractText(item, depth + 1)).filter(Boolean).join("\n").trim();
  }
  if (typeof value !== "object") return "";
  const orderedKeys = [
    "response", "answer", "output_text", "generated_text", "completion",
    "text", "content", "reasoning_content", "reasoning", "result", "data", "output"
  ];
  for (const key of orderedKeys) {
    const item = value[key];
    if (typeof item === "string" && item.trim()) return item.trim();
    if (item && typeof item === "object") {
      const nested = extractText(item, depth + 1);
      if (nested) return nested;
    }
  }
  const message = value.choices?.[0]?.message ?? value.choices?.[0]?.delta;
  if (message) {
    const nested = extractText(message, depth + 1);
    if (nested) return nested;
  }
  if (Array.isArray(value.choices)) {
    const nested = extractText(value.choices, depth + 1);
    if (nested) return nested;
  }
  if (Array.isArray(value.content)) {
    const nested = extractText(value.content, depth + 1);
    if (nested) return nested;
  }
  return "";
}
function cleanTutorAnswer(value) {
  return String(value ?? "")
    .replace(/```[a-z]*\n?/gi, "").replace(/```/g, "")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/\*\*(.*?)\*\*/gs, "$1").replace(/__(.*?)__/gs, "$1")
    .replace(/~~(.*?)~~/gs, "$1")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .replace(/\\([*_{}\[\]()#+.!|>])/g, "$1")
    .replace(/[✦✧]/g, "")
    .replace(/\n{3,}/g, "\n\n").trim();
}

function answerQuality(answer) {
  const value = String(answer || "").trim();
  if (value.length < 25) return -100;
  if (!/[\u0600-\u06FF]/.test(value)) return -100;
  if (/^\s*[\[{]/.test(value) || /"(?:model|choices|reasoning|usage)"\s*:/i.test(value)) return -100;
  let score = Math.min(value.length, 1800) / 100;
  if (/(?:مرحله|گام|ابتدا|سپس|بنابراین|در نتیجه|پاسخ نهایی)/.test(value)) score += 3;
  if (/\b(?:undefined|null|NaN)\b/i.test(value)) score -= 20;
  if (/(?:به عنوان یک مدل زبانی|as an ai language model)/i.test(value)) score -= 8;
  return score;
}

async function answerWithModels(env, messages) {
  const failures = [];
  for (const [model, fallback] of [[PRIMARY_MODEL, false], [FALLBACK_MODEL, true]]) {
    try {
      const result = await env.AI.run(model, { messages, max_tokens: 1200, temperature: 0.2 });
      const answer = extractText(result);
      const quality = answerQuality(answer);
      if (answer.trim() && quality > 0) {
        return { answer: cleanTutorAnswer(answer), model, fallback, modelsResponded: 1 };
      }
      console.error("Workers AI returned an unusable response", model, { resultType: typeof result, resultKeys: result && typeof result === "object" ? Object.keys(result) : [], answerLength: answer.length, answerQuality: quality });
      failures.push(model + ": پاسخ خالی یا نامعتبر (طول " + answer.length + "، امتیاز " + quality + ")");
    } catch (error) {
      const detail = String(error?.message || error || "خطای نامشخص").slice(0, 220);
      failures.push(model + ": " + detail);
      console.error("Workers AI model failed", model, detail);
    }
  }
  throw new Error("مدل‌های معلم هوشمند پاسخ ندادند. جزئیات: " + failures.join(" | "));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders(request) });
    }
    if (url.pathname === "/api/health") {
      // Binding-only check; no inference request or model quota consumption.
      const connected = Boolean(env.AI && typeof env.AI.run === "function");
      return withCors(json({ ok: true, service: "riazi-asan-ai", connected, check: "binding-only" }), request);
    }
    if ((url.pathname === "/api/questions/summary" || (url.pathname === "/api/questions" && url.searchParams.get("summary") === "1")) && request.method === "GET") {
      if (!env.DB) return withCors(json({ error: "اتصال پایگاه سؤال تنظیم نشده است." }, 503), request);
      try {
        const counts = await env.DB.prepare(`
          SELECT COUNT(*) AS total,
            SUM(CASE WHEN status='draft' THEN 1 ELSE 0 END) AS drafts,
            SUM(CASE WHEN status='reviewed' THEN 1 ELSE 0 END) AS reviewed,
            SUM(CASE WHEN status='published' THEN 1 ELSE 0 END) AS published,
            SUM(CASE WHEN status='retired' THEN 1 ELSE 0 END) AS retired
          FROM question_bank
        `).first();
        const quality = await env.DB.prepare(`
          SELECT
            SUM(CASE WHEN question_type='multiple_choice' AND (
              options_json IS NULL OR json_valid(options_json)=0 OR
              CASE WHEN json_valid(options_json)=1 THEN json_type(options_json)!='array' OR json_array_length(options_json)<2 ELSE 1 END
            ) THEN 1 ELSE 0 END) AS invalid_choice_options,
            SUM(CASE WHEN question_type='multiple_choice' AND
              NOT EXISTS (
                SELECT 1 FROM json_each(
                  CASE WHEN json_valid(options_json)=1 AND json_type(options_json)='array' THEN options_json ELSE '[]' END
                ) item WHERE CAST(item.value AS TEXT)=correct_answer
              ) THEN 1 ELSE 0 END) AS choice_answer_missing_from_options,
            SUM(CASE WHEN trim(prompt)='' OR trim(solution)='' THEN 1 ELSE 0 END) AS blank_prompt_or_solution,
            SUM(CASE WHEN question_type IN ('constructed_response','integrated') AND
              (rubric_json IS NULL OR json_valid(rubric_json)=0) THEN 1 ELSE 0 END) AS missing_or_invalid_rubric
          FROM question_bank
        `).first();
        const byGrade = await env.DB.prepare(`
          SELECT grade, track, status, COUNT(*) AS total
          FROM question_bank GROUP BY grade, track, status ORDER BY grade, track, status
        `).all();
        const flaggedIds = await env.DB.prepare(`
          SELECT id, grade, chapter_number FROM question_bank q
          WHERE question_type='multiple_choice' AND NOT EXISTS (
            SELECT 1 FROM json_each(
              CASE WHEN json_valid(options_json)=1 AND json_type(options_json)='array' THEN options_json ELSE '[]' END
            ) item WHERE CAST(item.value AS TEXT)=correct_answer
          ) LIMIT 20
        `).all();
        return withCors(json({ ok: true, counts, quality, byGrade: byGrade.results || [], flaggedIds: flaggedIds.results || [], note: "این گزارش فقط کنترل ساختاری است و جایگزین بازبینی علمی پاسخ‌ها نیست." }), request);
      } catch (error) {
        return withCors(json({ error: "گزارش بانک سؤال از پایگاه داده دریافت نشد." }, 500), request);
      }
    }
    if (url.pathname === "/api/questions" && request.method === "GET") {
      if (!env.DB) return withCors(json({ error: "اتصال پایگاه سؤال تنظیم نشده است." }, 503), request);
      const gradeRaw = url.searchParams.get("grade");
      const chapterRaw = url.searchParams.get("chapter");
      const track = url.searchParams.get("track") || "general";
      const validTracks = new Set(["general"]);
      if (gradeRaw && (!/^\d+$/.test(gradeRaw) || Number(gradeRaw) < 7 || Number(gradeRaw) > 9)) {
        return withCors(json({ error: "پایه تحصیلی معتبر نیست." }, 400), request);
      }
      if (!validTracks.has(track)) return withCors(json({ error: "رشته تحصیلی معتبر نیست." }, 400), request);
      if (chapterRaw && (!/^\d+$/.test(chapterRaw) || Number(chapterRaw) < 1 || Number(chapterRaw) > 30)) {
        return withCors(json({ error: "شماره فصل معتبر نیست." }, 400), request);
      }
      const limitRaw = url.searchParams.get("limit") || "50";
      const limit = /^\d+$/.test(limitRaw) ? Math.min(100, Math.max(1, Number(limitRaw))) : 50;
      const topics = url.searchParams.getAll("topic").flatMap(value => value.split(",")).map(value => value.trim()).filter(Boolean).slice(0, 20);
      const type = url.searchParams.get("type");
      const validTypes = new Set(["multiple_choice", "constructed_response", "integrated"]);
      if (type && type !== "mixed" && !validTypes.has(type)) return withCors(json({ error: "نوع سؤال معتبر نیست." }, 400), request);
      const where = ["status = 'published'", "grade IN (7, 8, 9)"];
      const values = [];
      if (type && type !== "mixed") { where.push("question_type = ?"); values.push(type); }
      if (gradeRaw) { where.push("grade = ?"); values.push(Number(gradeRaw)); }
      if (gradeRaw && Number(gradeRaw) >= 10) { where.push("track = ?"); values.push(track); }
      if (gradeRaw && Number(gradeRaw) <= 9) { where.push("track = 'general'"); }
      if (chapterRaw) { where.push("chapter_number = ?"); values.push(Number(chapterRaw)); }
      if (topics.length) { where.push("topic IN (" + topics.map(() => "?").join(",") + ")"); values.push(...topics); }
      try {
        const result = await env.DB.prepare(
          "SELECT id, grade, track, chapter_number, chapter_title, topic, difficulty, question_type, prompt, options_json, correct_answer, solution, rubric_json, points FROM question_bank WHERE " + where.join(" AND ") + " ORDER BY RANDOM() LIMIT ?"
        ).bind(...values, limit).all();
        const questions = (result.results || []).map(row => ({
          ...row,
          options: row.options_json ? safeJson(row.options_json, []) : [],
          rubric: row.rubric_json ? safeJson(row.rubric_json, null) : null
        }));
        return withCors(json({ ok: true, count: questions.length, questions }), request);
      } catch (error) {
        return withCors(json({ error: "دریافت سؤال‌ها از پایگاه داده ممکن نشد." }, 500), request);
      }
    }
    if (url.pathname === "/api/ai" && request.method === "POST") {
      if (!allowedRequest(request)) return withCors(json({ error: "درخواست‌های زیادی فرستاده‌ای. یک دقیقه صبر کن و دوباره امتحان کن." }, 429), request);
      let body;
      try { body = await request.json(); } catch { return withCors(json({ error: "اطلاعات ارسالی معتبر نیست." }, 400), request); }
      const message = String(body.message || "").trim().slice(0, 5000);
      const imageData = typeof body.imageData === "string" ? body.imageData : "";
      if (!message && !imageData) return withCors(json({ error: "متن سؤال یا تصویر را ارسال کن." }, 400), request);
      if (imageData && (!imageData.startsWith("data:image/") || imageData.length > 5_500_000)) {
        return withCors(json({ error: "تصویر معتبر نیست یا حجم آن زیاد است. تصویر کوچک‌تری انتخاب کن." }, 413), request);
      }
      let imageText = "";
      if (imageData) {
        try {
          const vision = await env.AI.run(VISION_MODEL, {
            task: "query",
            image: imageData,
            question: "این تصویر مربوط به یک مسئله یا پاسخ ریاضی دانش‌آموز ایرانی است. متن فارسی، اعداد، نمادها و فرمول‌ها را تا حد ممکن دقیق استخراج کن. اگر دست‌خط ناخواناست، بخش نامطمئن را مشخص کن و چیزی را حدس نزن. سپس صورت مسئله یا پاسخ نوشته‌شده را به فارسی بازنویسی کن.",
            reasoning: false,
            max_tokens: 1200
          });
          imageText = extractText(vision);
        } catch {
          return withCors(json({ error: "خواندن تصویر فعلاً ممکن نشد. لطفاً عکس واضح‌تر و مستقیم از برگه بگیر یا سؤال را تایپ کن." }, 503), request);
        }
      }
      const system = [
        "تو معلم ریاضیِ فارسی‌زبان برای دانش‌آموزان مدارس ایران هستی.",
        "همیشه فارسی روان و راست‌به‌چپ پاسخ بده. پایه، رشته و فصل اعلام‌شده را رعایت کن.",
        "پاسخ را فقط با متن ساده و فارسی روان بنویس؛ از Markdown، تیترهای #، ستاره‌های بولد، کدبلاک، نشانه‌های تزئینی و کاراکترهای اضافی استفاده نکن.",
        "برای فرمول‌ها از نوشتار ساده و خوانا استفاده کن و هر مرحله را در یک خط جداگانه بنویس.",
        "راه‌حل را مرحله‌به‌مرحله و متناسب با سطح دانش‌آموز توضیح بده؛ فرمول و واحدها را روشن بنویس.",
        "اگر دادهٔ سؤال یا دست‌خط واضح نیست، سؤال روشن‌کننده بپرس و حدس نزن.",
        "محاسبه‌ای را که مطمئن نیستی قطعی اعلام نکن. در پایان پاسخ نهایی را جداگانه مشخص کن.",
        "از اطلاعات خارج از سؤال یا ادعای انطباق قطعی با کتاب درسی بدون منبع خودداری کن.",
        ...(body.mode === "quiz-answer-review" ? ["در حالت تصحیح آزمون، پاسخ را دقیقاً بر اساس صورت سؤال، پاسخ مورد انتظار و rubric ارزیابی کن. هیچ مرحله‌ای را که در تصویر دیده نمی‌شود فرض نکن. برای هر جزء امتیاز مستقل بده و مجموع امتیازها را محاسبه کن. اگر بخشی ناخواناست یا اطلاعات کافی نیست status را needs_review بگذار و نمره آن بخش را حدس نزن. خروجی باید فقط یک شیء JSON معتبر، بدون Markdown و بدون متن بیرون JSON باشد؛ کلیدها دقیقاً status, earned_points, total_points, parts, correct_answer, summary باشند. parts آرایه‌ای از اشیای دارای کلیدهای part, status, earned_points, total_points, feedback است. status هر جزء یکی از correct, partial, incorrect, unreadable باشد. اگر تمام بخش‌ها درست‌اند، summary را با آفرین عزیزم، همه رو درست نوشتی شروع کن."] : [])
      ].join(" ");
      const context = [
        body.grade ? "پایه: " + String(body.grade).slice(0, 40) : "",
        body.track ? "رشته: " + String(body.track).slice(0, 60) : "",
        body.chapter ? "فصل: " + String(body.chapter).slice(0, 100) : "",
        body.mode ? "نوع درخواست: " + String(body.mode).slice(0, 40) : ""
      ].filter(Boolean).join("\n");
      const userText = (context ? context + "\n" : "") + (message || "لطفاً پاسخ دانش‌آموز را از روی تصویر بررسی کن.") + (imageText ? "\n\nمتن و برداشت استخراج‌شده از تصویر:\n" + imageText : "");
      const history = Array.isArray(body.history) ? body.history.slice(-12).map(item => ({
        role: item && item.role === "assistant" ? "assistant" : "user",
        content: String(item && item.content || "").slice(0, 2500)
      })).filter(item => item.content) : [];
      const messages = [{ role: "system", content: system }, ...history, { role: "user", content: userText }];
      try {
        const result = await answerWithModels(env, messages);
        return withCors(json({ ok: true, answer: result.answer, model: result.model, fallback: result.fallback, modelsResponded: result.modelsResponded, imageProcessed: Boolean(imageData) }), request);
      } catch (error) {
        console.error("AI tutor request failed", error);
        return withCors(json({ error: error.message || "سرویس هوش مصنوعی موقتاً در دسترس نیست." }, 503), request);
      }
    }
    if (url.pathname.startsWith("/api/")) return withCors(json({ error: "مسیر API پیدا نشد." }, 404), request);
    const assetRequest = url.pathname === "/" ? new Request(new URL("/index.html", request.url), request) : request;
    return env.ASSETS.fetch(assetRequest);
  }
};

function safeJson(value, fallback) {
  try { return JSON.parse(value); } catch { return fallback; }
}

function corsHeaders(request) {
  // Public API; no cookies or credentialed requests are used.
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "access-control-max-age": "86400"
  };
}
function withCors(response, request) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders(request))) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
}
