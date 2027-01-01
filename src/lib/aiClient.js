const WORKER_ORIGIN = "https://riaziasan.drpanda-joon.workers.dev";

export function apiUrl(path) {
  const normalized = path.startsWith("/") ? path : "/" + path;
  if (typeof window !== "undefined" && window.location.hostname === "riaziasan.drpanda-joon.workers.dev") return normalized;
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
    throw new Error("ارتباط مرورگر با سرور برقرار نشد (خطای شبکه یا محدودیت دسترسی). صفحه را تازه‌سازی کن و دوباره امتحان کن.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.error || "ارتباط با معلم هوشمند برقرار نشد.");
  return data;
}
