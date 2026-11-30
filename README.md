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
