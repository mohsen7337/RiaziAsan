const fa = value => Number(value).toLocaleString("fa-IR");
const integer = (n, min, max) => min + ((n * 37 + 11) % (max - min + 1));

function makeIntegerQuestion(i) {
  const kind = i % 4;
  let a = integer(i + 3, -20, 20);
  let b = integer(i + 17, -15, 15);
  let result;
  let prompt;
  let explanation;
  if (kind === 0) {
    result = a + b;
    prompt = "حاصل " + fa(a) + " + (" + fa(b) + ") کدام است؟";
    explanation = "برای جمع دو عدد صحیح، علامت‌ها را در نظر می‌گیریم و مقدارها را جمع یا تفریق می‌کنیم. حاصل برابر " + fa(result) + " است.";
  } else if (kind === 1) {
    result = a - b;
    prompt = "حاصل " + fa(a) + " − (" + fa(b) + ") کدام است؟";
    explanation = "تفریق عدد صحیح را می‌توان به جمع قرینهٔ آن تبدیل کرد: " + fa(a) + " + (" + fa(-b) + ") = " + fa(result) + ".";
  } else if (kind === 2) {
    a = integer(i + 9, -12, 12);
    b = integer(i + 29, -9, 9);
    result = a * b;
    prompt = "حاصل " + fa(a) + " × (" + fa(b) + ") کدام است؟";
    explanation = "قدر مطلق‌ها را ضرب می‌کنیم و چون علامت‌ها " + (a * b < 0 ? "مخالف" : "یکسان") + " هستند، حاصل " + (a * b < 0 ? "منفی" : "مثبت") + " است: " + fa(result) + ".";
  } else {
    result = Math.max(a, b);
    prompt = "کدام عدد بزرگ‌تر است: " + fa(a) + " یا " + fa(b) + "؟";
    explanation = "روی محور اعداد، عددی که سمت راست‌تر قرار دارد بزرگ‌تر است؛ پس پاسخ " + fa(result) + " است.";
  }
  const candidates = [result, result + 1, result - 1, result + (result >= 0 ? 3 : -3), -result, result + 2, result - 2];
  const options = [];
  for (const candidate of candidates) if (!options.includes(candidate) && options.length < 4) options.push(candidate);
  let step = 4;
  while (options.length < 4) {
    const candidate = result + step++;
    if (!options.includes(candidate)) options.push(candidate);
  }
  const correct = options.indexOf(result);
  return { id: "g7-integers-" + (i + 1), topic: "عددهای صحیح", q: prompt, a: options.map(fa), values: options, correct, answer: String(result), why: explanation, type: "choice" };
}

export const questionBanks = {
  "عددهای صحیح": Array.from({ length: 100 }, (_, i) => makeIntegerQuestion(i))
};

export const availableQuestionTopics = Object.keys(questionBanks);
