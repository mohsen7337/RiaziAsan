export function apiUrl(path) {
  // Keep AI and other API requests on the same origin as the app.
  // This avoids cross-host connectivity and CORS issues in restricted networks.
  const normalized = path.startsWith("/") ? path : "/" + path;
  return normalized;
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
