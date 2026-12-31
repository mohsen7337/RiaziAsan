# راه‌اندازی رایگان ریاضی آسان روی Cloudflare

این پروژه برای میزبانی رایگان از Cloudflare Workers و Workers AI استفاده می‌کند.

## یک‌بار راه‌اندازی
1. وارد داشبورد Cloudflare شوید و حساب موردنظر را باز کنید.
2. از بخش Manage Account > Account API Tokens یک API Token بسازید.
3. قالب Edit Cloudflare Workers را انتخاب و دسترسی را فقط به همین حساب محدود کنید.
4. شناسهٔ حساب (Account ID) را از صفحهٔ Overview کپی کنید.
5. در GitHub به مخزن mohsen7337/RiaziAsan بروید: Settings > Secrets and variables > Actions.
6. دو Repository Secret بسازید: CLOUDFLARE_API_TOKEN و CLOUDFLARE_ACCOUNT_ID.
7. به زبانهٔ Actions بروید و workflow با نام Deploy Riazi Asan to Cloudflare Workers را اجرا کنید.

توکن را در فایل‌های پروژه، پیام‌ها یا کدهای برنامه قرار ندهید؛ فقط در GitHub Secrets ذخیره کنید.

## مدل‌های رایگان
- مدل اصلی: @cf/qwen/qwen3-30b-a3b-fp8
- مدل پشتیبان: @cf/google/gemma-4-26b-a4b-it
- تحلیل عکس: @cf/moondream/moondream3.1-9B-A2B

## بررسی سلامت
پس از انتشار، مسیر /api/health را در دامنهٔ Worker باز کنید؛ پاسخ باید شامل ok: true باشد.

## محدودیت‌های فعلی
- سهمیهٔ رایگان Workers AI روزانه ۱۰٬۰۰۰ Neurons است و نامحدود نیست.
- بانک آزمایشی فعلی ۱۰۰ سؤال برای مبحث عددهای صحیح پایه هفتم دارد؛ بانک فصل‌های دیگر باید تکمیل شود.
- عکس سؤال در صفحهٔ معلم هوشمند ارسال می‌شود؛ تصحیح نهایی دست‌خط در صفحهٔ آزمون هنوز نیازمند مرحلهٔ جداگانه است.
- دسترسی از اینترنت داخل ایران باید روی چند اپراتور واقعی آزمایش شود.