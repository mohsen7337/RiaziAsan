const TTS_ENDPOINT = 'https://riaziasan-tts.drpanda-joon.workers.dev/tts';

export async function synthesizePersianAudio(text, { voice = 'fa-IR-DilaraNeural', style = 'friendly' } = {}) {
  const cleanText = String(text || '').trim().slice(0, 9000);
  if (!cleanText) throw new Error('متنی برای خواندن وجود ندارد.');
  const response = await fetch(TTS_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: cleanText, voice, style })
  });
  if (!response.ok) {
    let message = 'ساخت صدای معلم ممکن نشد. کمی بعد دوباره تلاش کن.';
    try {
      const data = await response.json();
      message = data?.error?.message || data?.error || message;
    } catch {}
    throw new Error(message);
  }
  const type = response.headers.get('content-type') || '';
  if (!type.includes('audio/mpeg')) throw new Error('پاسخ سرویس، فایل صوتی معتبر نبود.');
  const blob = await response.blob();
  if (!blob.size) throw new Error('فایل صوتی خالی دریافت شد.');
  return blob;
}
