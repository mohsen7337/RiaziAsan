const ASSET_BASE = 'https://raw.githubusercontent.com/gyroing/Persian-Piper-TTS-WebAssembly/218ba1ace7d82f67f9f5e34aadeb2ed085f38831/';
let enginePromise;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-persian-tts="${src}"]`);
    if (existing?.dataset.loaded === 'true') return resolve();
    if (existing) {
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', () => reject(new Error('بارگذاری موتور گفتار ناموفق بود.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.dataset.persianTts = src;
    script.onload = () => { script.dataset.loaded = 'true'; resolve(); };
    script.onerror = () => reject(new Error('دریافت فایل‌های موتور گفتار از مخزن متن‌باز ممکن نشد.'));
    document.head.appendChild(script);
  });
}

function loadEngine() {
  if (enginePromise) return enginePromise;
  enginePromise = new Promise(async (resolve, reject) => {
    let settled = false;
    const timeout = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('راه‌اندازی موتور گفتار بیش از حد طول کشید. اتصال اینترنت را بررسی و دوباره امتحان کن.'));
      }
    }, 180000);

    try {
      window.Module = {
        locateFile: path => ASSET_BASE + path,
        print: (...args) => console.log('[Persian TTS]', ...args),
        printErr: (...args) => console.warn('[Persian TTS]', ...args),
        onAbort: () => {
          if (!settled) {
            settled = true;
            window.clearTimeout(timeout);
            reject(new Error('موتور گفتار نتوانست اجرا شود.'));
          }
        },
        onRuntimeInitialized: () => {
          if (settled) return;
          try {
            if (typeof window.initSherpaOnnxOfflineTts !== 'function') {
              throw new Error('تابع راه‌اندازی مدل گفتار پیدا نشد.');
            }
            const engine = window.initSherpaOnnxOfflineTts();
            settled = true;
            window.clearTimeout(timeout);
            resolve(engine);
          } catch (error) {
            settled = true;
            window.clearTimeout(timeout);
            reject(error);
          }
        }
      };
      await loadScript(ASSET_BASE + 'sherpa-onnx.js');
      await loadScript(ASSET_BASE + 'sherpa-onnx-wasm-main.js');
    } catch (error) {
      if (!settled) {
        settled = true;
        window.clearTimeout(timeout);
        reject(error);
      }
    }
  });
  return enginePromise;
}

function splitPersianText(value, limit = 220) {
  const sentences = String(value).replace(/\u200c/g, ' ').split(/(?<=[.!?؟؛۔])\s*/u);
  const chunks = [];
  for (const sentence of sentences) {
    let rest = sentence.trim();
    while (rest.length > limit) {
      let cut = rest.lastIndexOf(' ', limit);
      if (cut < Math.floor(limit * 0.55)) cut = limit;
      chunks.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) chunks.push(rest);
  }
  return chunks.filter(Boolean);
}

function makeWav(parts, sampleRate) {
  const sampleCount = parts.reduce((sum, part) => sum + part.length, 0);
  const bytes = new ArrayBuffer(44 + sampleCount * 2);
  const view = new DataView(bytes);
  const write = (offset, value) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  write(0, 'RIFF');
  view.setUint32(4, 36 + sampleCount * 2, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, 'data');
  view.setUint32(40, sampleCount * 2, true);
  let offset = 44;
  for (const part of parts) {
    for (let i = 0; i < part.length; i++, offset += 2) {
      const sample = Math.max(-1, Math.min(1, part[i]));
      view.setInt16(offset, sample < 0 ? sample * 32768 : sample * 32767, true);
    }
  }
  return new Blob([bytes], { type: 'audio/wav' });
}

export async function synthesizePersianWav(text, { style = 'friendly' } = {}) {
  const cleanText = String(text || '').trim().slice(0, 9000);
  if (!cleanText) throw new Error('متنی برای خواندن وجود ندارد.');
  const engine = await loadEngine();
  const chunks = splitPersianText(cleanText);
  const samples = [];
  let sampleRate = engine.sampleRate || 22050;

  for (const chunk of chunks) {
    const audio = engine.generate({
      text: chunk,
      sid: 0,
      speed: style === 'formal' ? 0.94 : 1.06
    });
    sampleRate = audio.sampleRate || sampleRate;
    samples.push(audio.samples);
    await new Promise(resolve => window.setTimeout(resolve, 0));
  }
  return makeWav(samples, sampleRate);
}
