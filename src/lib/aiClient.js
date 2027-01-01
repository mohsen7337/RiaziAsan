const WORKER_ORIGIN = "https://riaziasan-api.pages.dev";

export function apiUrl(path) {
  const normalized = path.startsWith("/") ? path : "/" + path;
  if (typeof window !== "undefined" && window.location.hostname === "riaziasan-api.pages.dev") return normalized;
  return WORKER_ORIGIN + normalized;
}

export async function askMathTeacher({ message, imageData, grade, track, chapter, mode = "tutor", history = [] }) {
  let response;
  try {
    response = await fetch(apiUrl("/api/ai"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message, imageData, grade, track, chapter, mode, history }),
      signal: AbortSignal.timeout(90000)
    });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") throw new Error("پاسخ‌گویی بیش از حد طول کشید. لطفاً دوباره تلاش کن.");
    throw new Error("ارتباط با سرور معلم هوشمند برقرار نشد. لطفاً دوباره تلاش کن.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.error || "ارتباط با معلم هوشمند برقرار نشد.");
  return data;
}
