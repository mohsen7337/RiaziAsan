export async function askMathTeacher({ message, imageData, grade, track, chapter, mode = "tutor", history = [] }) {
  const response = await fetch("https://riazi-api.neshanchi.ir/api/ai", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message, imageData, grade, track, chapter, mode, history })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.error || "ارتباط با معلم هوشمند برقرار نشد.");
  return data;
}
