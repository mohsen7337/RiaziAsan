# راهنمای ورود بسته ۱۰۰۰ سؤالی فصل اول پایه هفتم

این بسته در ۱۰ فایل SQL و هر فایل شامل ۱۰۰ سؤال آماده شده است.

## ترتیب اجرا
فایل‌ها را دقیقاً به ترتیب part_01 تا part_10 در Cloudflare D1 Console اجرا کنید. پس از اجرای هر فایل، پیام موفقیت را بررسی کنید و سپس سراغ فایل بعدی بروید.

## کنترل نهایی
پس از اجرای هر ۱۰ فایل، این دستور را اجرا کنید:

```sql
SELECT
  COUNT(*) AS pack_questions,
  SUM(CASE WHEN question_type = 'multiple_choice' THEN 1 ELSE 0 END) AS multiple_choice,
  SUM(CASE WHEN question_type = 'constructed_response' THEN 1 ELSE 0 END) AS constructed_response,
  SUM(CASE WHEN question_type = 'integrated' THEN 1 ELSE 0 END) AS integrated
FROM question_bank
WHERE id LIKE 'g7-ch1-pack1-%';
```

خروجی مورد انتظار: ۱۰۰۰ سؤال؛ ۴۰۰ چهارگزینه‌ای، ۳۰۰ تشریحی و ۳۰۰ کاربردی/ترکیبی.

## وضعیت انتشار
همه سؤال‌ها با `status='draft'` و `source_alignment='original_unverified_alignment'` وارد می‌شوند. بنابراین در API عمومی و آزمون دانش‌آموز نمایش داده نمی‌شوند تا بازبینی علمی و تطبیق فصل انجام شود.

## نکته
این بسته به‌صورت الگوریتمی از قالب‌های متنوع مسئله و اعداد متفاوت ساخته شده است. این به معنی بازبینی مستقل دبیر یا تأیید رسمی انطباق با کتاب نیست. پیش از انتشار، پاسخ‌ها، سطح دشواری و تناسب هر سؤال باید بازبینی شوند.
