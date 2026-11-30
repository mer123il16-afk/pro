# مركز البوتات v2

Worker واحد = لوحة + تشغيل كل بوتاتك. لا يحتاج توكن Cloudflare ولا خيارات استضافة.

## النشر على Cloudflare
1. ارفع المشروع (زر Deploy to Cloudflare أو `wrangler deploy`) — يربط KV باسم `DB` وAI باسم `AI` تلقائياً من wrangler.toml (الذكاء المجاني، بدون أي مفتاح).
2. إذا لصقت worker.js يدوياً: Settings ← Bindings ← أضف **KV** باسم `DB` و**Workers AI** باسم `AI`.
3. افتح الرابط، أنشئ حساباً، والمفتاح اختياري (من الإعدادات) لذكاء أقوى. كل مستخدم له حسابه وبوتاته ومفتاحه.

## على سيرفر عادي
`node server.mjs` .

## تعديل الكود
المصدر في `src/` ثم `cd src && node build.mjs` ينتج worker.js.

## تسجيل الدخول بـ Google (اختياري)
البريد وكلمة السر يشتغلان مباشرة. لتفعيل زر Google مرة واحدة:
1. console.cloud.google.com ← APIs & Services ← Credentials ← Create OAuth client ID ← Web application.
2. في Authorized JavaScript origins ضع رابط الـ Worker (https://اسمك.workers.dev).
3. انسخ Client ID وضعه في Worker ← Settings ← Variables باسم `GOOGLE_CLIENT_ID` (أو في wrangler.toml تحت [vars]).
