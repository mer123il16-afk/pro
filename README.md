# مركز البوتات v2

Worker واحد = لوحة + تشغيل كل بوتاتك. لا يحتاج توكن Cloudflare ولا خيارات استضافة.

## النشر على Cloudflare
1. ارفع المشروع (زر Deploy to Cloudflare أو `wrangler deploy`) — يربط KV باسم `DB` تلقائياً من wrangler.toml.
2. إذا لصقت worker.js يدوياً: Settings ← Bindings ← أضف **KV** باسم `DB`.
3. افتح الرابط، أنشئ حساباً، وضع مفتاح الذكاء الخاص بك من الإعدادات. كل مستخدم له حسابه وبوتاته ومفتاحه.

## على سيرفر عادي
`node server.mjs` .

## تعديل الكود
المصدر في `src/` ثم `cd src && node build.mjs` ينتج worker.js.
