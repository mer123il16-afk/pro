// مركز البوتات v2 — Worker واحد: اللوحة + تشغيل كل البوتات (بدون توكن Cloudflare).
// الربط المطلوب: KV باسم DB فقط. كل مستخدم يضع مفتاح الذكاء الخاص به. البناء: node build.mjs
const PANEL = __PANEL__;
const TGB = "https://api.telegram.org/bot";
const J = (o, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {"content-type": "application/json;charset=utf-8", "cache-control": "no-store"}});
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("bc2:" + s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const kget = async (env, k) => { const v = await env.DB.get(k); try { return v ? JSON.parse(v) : null; } catch (e) { return null; } };
const kput = (env, k, v, ttl) => env.DB.put(k, JSON.stringify(v), ttl ? {expirationTtl: ttl} : undefined);
const tg = async (token, m, b) => (await fetch(TGB + token + "/" + m, b ? {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(b)} : {})).json().catch(() => ({ok: false, description: "no response"}));

// ---------- الذكاء الاصطناعي: أي مفتاح ----------
const OAI = {
  openai: ["https://api.openai.com/v1", "gpt-4o-mini"],
  gemini: ["https://generativelanguage.googleapis.com/v1beta/openai", "gemini-2.5-flash"],
  groq: ["https://api.groq.com/openai/v1", "llama-3.3-70b-versatile"],
  openrouter: ["https://openrouter.ai/api/v1", "openai/gpt-4o-mini"],
  deepseek: ["https://api.deepseek.com/v1", "deepseek-chat"],
  mistral: ["https://api.mistral.ai/v1", "mistral-small-latest"],
  xai: ["https://api.x.ai/v1", "grok-3-mini"]};
const PRE = [["AIza", "gemini"], ["sk-ant-", "anthropic"], ["sk-or-", "openrouter"], ["gsk_", "groq"], ["xai-", "xai"], ["sk-proj-", "openai"]];
async function detect(key) {
  for (const [p, n] of PRE) if (key.startsWith(p)) return n;
  for (const n of ["openai", "deepseek", "mistral", "groq", "gemini", "openrouter", "xai"]) {
    try { if ((await fetch(OAI[n][0] + "/models", {headers: {Authorization: "Bearer " + key}})).ok) return n; } catch (e) {}
  }
  return null;
}
const txt = r => { r = r || {}; const t = r.response ?? (r.result && r.result.response) ?? (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content); return typeof t === "string" ? t.trim() : ""; };
// موديلات Cloudflare الحية (llama-3.1-8b القديم أُلغي) — تجرّب بالترتيب لين يرد واحد
const CFM = ["@cf/google/gemma-4-26b-a4b-it", "@cf/zai-org/glm-4.7-flash", "@cf/meta/llama-3.1-8b-instruct-fast", "@cf/moonshotai/kimi-k2.6"];
async function ai(env, cfg, msgs) {
  cfg = cfg || {};
  if (!cfg.key) {
    if (!env.AI) throw new Error("اربط Workers AI باسم AI من إعدادات الـ Worker، أو أضف مفتاحاً من الإعدادات");
    let e;
    for (const m of CFM) { try { const t = txt(await env.AI.run(m, {messages: msgs, max_tokens: 1500})); if (t) return t; } catch (x) { e = x; } }
    throw new Error("Cloudflare AI: " + (e ? e.message : "لا يوجد رد"));
  }
  if (cfg.provider === "anthropic") {
    const r = await fetch("https://api.anthropic.com/v1/messages", {method: "POST", headers: {"x-api-key": cfg.key, "anthropic-version": "2023-06-01", "content-type": "application/json"},
      body: JSON.stringify({model: cfg.model || "claude-haiku-5-5", max_tokens: 1500, system: msgs.filter(m => m.role === "system").map(m => m.content).join("\n"), messages: msgs.filter(m => m.role !== "system")})});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || ("HTTP " + r.status));
    return j.content.map(c => c.text || "").join("").trim();
  }
  const [b, dm] = OAI[cfg.provider] || OAI.openai;
  const call = async model => { const r = await fetch(b + "/chat/completions", {method: "POST", headers: {Authorization: "Bearer " + cfg.key, "content-type": "application/json"}, body: JSON.stringify({model, messages: msgs, max_tokens: 1500})}); return {r, j: await r.json().catch(() => ({}))}; };
  let {r, j} = await call(cfg.model || dm);
  if (!r.ok && ![401, 403, 429].includes(r.status) && !cfg.model) { // الموديل الافتراضي تغيّر؟ اختر واحد من قائمة المزود
    const l = await (await fetch(b + "/models", {headers: {Authorization: "Bearer " + cfg.key}})).json().catch(() => ({}));
    const id = (l.data || l.models || []).map(x => (x.id || x.name || "").replace(/^models\//, "")).find(x => /flash|mini|haiku|small|instant|chat|llama/i.test(x) && !/embed|image|tts|audio|whisper|vision|guard|moderation/i.test(x));
    if (id) ({r, j} = await call(id));
  }
  if (!r.ok) throw new Error((j.error && (j.error.message || j.error)) || ("HTTP " + r.status));
  return txt(j);
}

// ---------- آلة حاسبة آمنة (بدون eval) ----------
function calc(s) {
  let i = 0; s = s.replace(/×|x/gi, "*").replace(/÷/g, "/").replace(/\^/g, "**").replace(/,/g, ".").replace(/\s/g, "");
  const num = () => { const m = /^\d*\.?\d+/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
  const at = () => { if (s[i] === "(") { i++; const v = ex(); if (s[i] !== ")") throw 0; i++; return v; } if (s[i] === "-") { i++; return -at(); } return num(); };
  const pw = () => { const v = at(); if (s.startsWith("**", i)) { i += 2; return v ** pw(); } return v; };
  const tm = () => { let v = pw(); for (;;) { if (s[i] === "*" && s[i + 1] !== "*") { i++; v *= pw(); } else if (s[i] === "/") { i++; v /= pw(); } else if (s[i] === "%") { i++; v %= pw(); } else return v; } };
  const ex = () => { let v = tm(); for (;;) { if (s[i] === "+") { i++; v += tm(); } else if (s[i] === "-") { i++; v -= tm(); } else return v; } };
  const v = ex(); if (i !== s.length || !isFinite(v)) throw 0; return +v.toFixed(10);
}

// ---------- منطق البوت ----------
const clean = b => ({
  name: String(b.name || "").slice(0, 60), photo: String(b.photo || "").slice(0, 60000), start: String(b.start || "").slice(0, 1000), prompt: String(b.prompt || "").slice(0, 3000), fallback: String(b.fallback || "").slice(0, 1000),
  ai: b.ai !== false, tools: (b.tools || []).filter(t => ["calc"].includes(t)),
  rules: (b.rules || []).slice(0, 150).filter(r => r && r.k && r.r).map(r => ({k: String(r.k).slice(0, 100), r: String(r.r).slice(0, 2000)})),
  files: (b.files || []).slice(0, 12).map(f => ({name: String(f.name || "file").slice(0, 80), text: String(f.text || "").slice(0, 60000), summary: String(f.summary || "").slice(0, 300)}))});

async function answer(env, bot, text, chat) {
  const t = text.trim(), L = t.toLowerCase();
  if (/^\/start/.test(t)) return bot.start || "أهلاً بك 👋";
  for (const r of bot.rules || []) if (L.includes(r.k.toLowerCase())) return r.r;
  if ((bot.tools || []).includes("calc") && /^[\d\s+\-*\/().,%^x×÷]+$/i.test(t) && /\d\s*[-+*\/%^x×÷]\s*[\d(]/i.test(t)) { try { return "🧮 " + calc(t); } catch (e) {} }
  if (!bot.ai) return bot.fallback || "…";
  const cfg = await kget(env, "cfg:" + bot.owner);
  const kn = (bot.files || []).map(f => "### " + f.name + "\n" + f.text.slice(0, 12000)).join("\n").slice(0, 40000);
  const sys = (bot.prompt || "أنت مساعد ذكي تجيب بالعربية باختصار ووضوح.") + (kn ? "\n\nملفات البوت (التزم بأوامرها وردودها ومنطقها):\n" + kn : "");
  const hk = "h:" + (bot.id || "draft") + ":" + chat, h = (await kget(env, hk)) || [];
  let a;
  try { a = await ai(env, cfg, [{role: "system", content: sys}, ...h, {role: "user", content: t}]); }
  catch (e) { if (bot.id === "draft") throw e; return bot.fallback || "ما قدرت أرد الآن، جرّب بعد قليل."; }
  await kput(env, hk, [...h, {role: "user", content: t.slice(0, 500)}, {role: "assistant", content: a.slice(0, 800)}].slice(-8), 86400);
  return a || bot.fallback || "…";
}
async function handle(env, bot, up) {
  const m = up.message; if (!m || !m.text) return;
  try {
    await tg(bot.token, "sendChatAction", {chat_id: m.chat.id, action: "typing"});
    await tg(bot.token, "sendMessage", {chat_id: m.chat.id, text: String(await answer(env, bot, m.text, m.chat.id)).slice(0, 4000)});
  } catch (e) { try { await tg(bot.token, "sendMessage", {chat_id: m.chat.id, text: "⚠️ " + e.message}); } catch (_) {} }
}
const jparse = s => { const m = String(s).match(/\{[\s\S]*\}/); if (!m) throw new Error("ردّ الذكاء ما كان بصيغة صحيحة، جرّب مرة ثانية"); return JSON.parse(m[0]); };

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname;
    if (req.method === "GET") return p === "/" || p === "/index.html" ? new Response(PANEL, {headers: {"content-type": "text/html;charset=utf-8", "cache-control": "no-store"}}) : new Response("not found", {status: 404});
    if (req.method !== "POST") return new Response("not found", {status: 404});
    if (p.startsWith("/hook/")) {
      if (!env.DB) return new Response("no kv", {status: 500});
      const bot = await kget(env, "bot:" + p.slice(6));
      if (!bot || req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== bot.secret) return new Response("forbidden", {status: 403});
      ctx.waitUntil(handle(env, bot, await req.json())); return new Response("ok");
    }
    if (!p.startsWith("/api/")) return new Response("not found", {status: 404});
    try {
      const b = await req.json().catch(() => ({})), r = p.slice(5);
      if (!env.DB) return J({ok: r === "state", kv: false});
      if (r === "state") return J({ok: true, kv: true, ai: !!env.AI});
      if (r === "register" || r === "login") {
        const nm = String(b.user || "").trim().toLowerCase(), pwd = String(b.pw || "");
        let acc = await kget(env, "u:" + nm);
        if (r === "register") {
          if (!/^[a-z0-9_]{3,20}$/.test(nm)) throw new Error("اسم المستخدم: 3 إلى 20 حرف إنجليزي أو رقم");
          if (pwd.length < 6) throw new Error("كلمة السر 6 أحرف على الأقل");
          if (acc) throw new Error("اسم المستخدم مأخوذ");
          acc = {id: rnd(8), h: await sha(nm + pwd)}; await kput(env, "u:" + nm, acc);
        } else if (!acc || acc.h !== await sha(nm + pwd)) throw new Error("اسم المستخدم أو كلمة السر غلط");
        const t = rnd(24); await kput(env, "s:" + t, acc.id, 2592000); return J({ok: true, t});
      }
      const uid = await kget(env, "s:" + (req.headers.get("X-T") || "x"));
      if (!uid) return J({ok: false, auth: false, error: "سجّل الدخول"}, 401);
      const cfg = await kget(env, "cfg:" + uid);
      switch (r) {
        case "cfg": return J({ok: true, provider: cfg && cfg.provider || "", model: cfg && cfg.model || "", hasKey: !!(cfg && cfg.key)});
        case "cfg/set": {
          const key = String(b.key || "").trim();
          if (!key) { await kput(env, "cfg:" + uid, {}); return J({ok: true, provider: ""}); }
          const provider = b.provider || await detect(key);
          if (!provider) throw new Error("ما قدرت أعرف نوع المفتاح — اختر المزود من القائمة");
          const c = {key, provider, model: String(b.model || "").trim()};
          const out = await ai(env, c, [{role: "user", content: "قل: تم"}]);
          await kput(env, "cfg:" + uid, c); return J({ok: true, provider, test: out.slice(0, 80)});
        }
        case "bot/lookup": {
          if (!/^\d{6,}:[\w-]{30,}$/.test(b.botToken || "")) throw new Error("التوكن غير صحيح");
          const me = await tg(b.botToken, "getMe"); if (!me.ok) throw new Error("تيليجرام: " + me.description);
          let photo = "";
          try {
            const ph = await tg(b.botToken, "getUserProfilePhotos", {user_id: me.result.id, limit: 1});
            const f = await tg(b.botToken, "getFile", {file_id: ph.result.photos[0][0].file_id});
            const buf = new Uint8Array(await (await fetch("https://api.telegram.org/file/bot" + b.botToken + "/" + f.result.file_path)).arrayBuffer());
            let x = ""; for (const c of buf) x += String.fromCharCode(c); photo = "data:image/jpeg;base64," + btoa(x);
          } catch (e) {}
          return J({ok: true, name: me.result.first_name, username: me.result.username, id: me.result.id, photo});
        }
        case "bots": {
          const ids = (await kget(env, "ids:" + uid)) || [], bots = [];
          for (const id of ids) { const x = await kget(env, "bot:" + id); if (x) { const {token, secret, ...o} = x; bots.push(o); } }
          return J({ok: true, bots});
        }
        case "bot/save": {
          const token = b.botToken || (b.id && (await kget(env, "bot:" + b.id) || {}).token);
          if (!/^\d{6,}:[\w-]{30,}$/.test(token || "")) throw new Error("ابحث عن البوت بالتوكن أولاً (من @BotFather)");
          const me = await tg(token, "getMe"); if (!me.ok) throw new Error("تيليجرام: " + me.description);
          const id = String(me.result.id), old = await kget(env, "bot:" + id);
          if (old && old.owner !== uid) throw new Error("هذا البوت مربوط بحساب آخر");
          const bot = Object.assign({id, token, owner: uid, username: me.result.username, secret: (old && old.secret) || rnd(16)}, clean(b));
          if (!bot.name) bot.name = me.result.first_name;
          await kput(env, "bot:" + id, bot);
          const ids = (await kget(env, "ids:" + uid)) || []; if (!ids.includes(id)) await kput(env, "ids:" + uid, [...ids, id]);
          const w = await tg(token, "setWebhook", {url: u.origin + "/hook/" + id, secret_token: bot.secret, drop_pending_updates: true, allowed_updates: ["message"]});
          if (!w.ok) throw new Error("ربط تيليجرام: " + w.description);
          return J({ok: true, id, username: bot.username});
        }
        case "bot/del": {
          const x = await kget(env, "bot:" + b.id); if (!x || x.owner !== uid) throw new Error("غير موجود");
          await tg(x.token, "deleteWebhook", {}); await env.DB.delete("bot:" + b.id);
          await kput(env, "ids:" + uid, ((await kget(env, "ids:" + uid)) || []).filter(i => i !== b.id)); return J({ok: true});
        }
        case "test": return J({ok: true, reply: await answer(env, Object.assign(clean(b.bot || {}), {id: "draft", owner: uid}), String(b.text || ""), uid)});
        case "analyze": {
          const a = jparse(await ai(env, cfg, [{role: "system", content: 'أنت محلل ملفات لبوت تيليجرام. أرجع JSON فقط بلا أي نص خارجه: {"ok":true|false,"summary":"وصف عربي قصير لما يفعله الملف","issues":["مشاكل بالعربي إن وجدت"],"rules":[{"k":"أمر أو كلمة","r":"الرد"}]}. ok=false فقط إذا الملف معطوب أو فيه أخطاء برمجية واضحة أو لا يصلح لبوت. استخرج من الملف (مثل أوامر بايثون وردودها النصية) حتى 15 قاعدة.'},
            {role: "user", content: "اسم الملف: " + String(b.name) + "\n" + String(b.text).slice(0, 30000)}]));
          return J({ok: true, a});
        }
        case "fix": {
          let t = await ai(env, cfg, [{role: "system", content: "أنت مصلح ملفات لبوت تيليجرام. أصلح الأخطاء في الملف التالي وأرجع محتوى الملف الكامل المصحح فقط بلا شرح ولا علامات ```."},
            {role: "user", content: "المشاكل: " + JSON.stringify(b.issues || []) + "\nاسم الملف: " + String(b.name) + "\n" + String(b.text).slice(0, 30000)}]);
          t = t.replace(/^```\w*\n?/, "").replace(/\n?```\s*$/, ""); return J({ok: true, a: {text: t}});
        }
        case "build": {
          const a = jparse(await ai(env, cfg, [{role: "system", content: 'أنت مهندس بوتات تيليجرام. من وصف المستخدم أرجع JSON فقط: {"name":"اسم","start":"رسالة /start","prompt":"تعليمات مفصلة لشخصية البوت وكيف يتصرف","tools":[],"rules":[{"k":"كلمة","r":"رد ثابت"}],"fallback":"رد احتياطي","files":[{"name":"commands.py","text":"ملف يحوي أوامر البوت وردوده"}]}. tools تحتوي "calc" إذا يحتاج آلة حاسبة. اكتب بالعربية، واجعل rules مفيدة (حتى 12).'},
            {role: "user", content: String(b.prompt || "").slice(0, 3000)}]));
          return J({ok: true, a});
        }
      }
      return J({ok: false, error: "غير موجود"}, 404);
    } catch (e) { return J({ok: false, error: e.message || String(e)}); }
  }
};
