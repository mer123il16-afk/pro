// مركز البوتات v2 — Worker واحد: اللوحة + تشغيل كل البوتات (بدون توكن Cloudflare).
// الربط المطلوب: KV باسم DB، و AI باسم AI (اختياري). البناء: node build.mjs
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
// موديلات Cloudflare الحية (llama-3.1-8b القديم أُلغي) — تجرّب بالترتيب لين يرد واحد
const CFM = ["@cf/google/gemma-4-26b-a4b-it", "@cf/zai-org/glm-4.7-flash", "@cf/meta/llama-3.1-8b-instruct-fast", "@cf/moonshotai/kimi-k2.6"];
const txt = r => { r = r || {}; const t = r.response ?? (r.result && r.result.response) ?? (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content); return typeof t === "string" ? t.trim() : ""; };
async function ai(env, cfg, msgs) {
  cfg = cfg || {};
  if (!cfg.key) {
    if (!env.AI) throw new Error("ضع مفتاح ذكاء اصطناعي من تبويب «المفتاح»");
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
  name: String(b.name || "").slice(0, 60), start: String(b.start || "").slice(0, 1000), prompt: String(b.prompt || "").slice(0, 3000), fallback: String(b.fallback || "").slice(0, 1000),
  ai: b.ai !== false, tools: (b.tools || []).filter(t => ["calc", "img"].includes(t)),
  rules: (b.rules || []).slice(0, 150).filter(r => r && r.k && r.r).map(r => ({k: String(r.k).slice(0, 100), r: String(r.r).slice(0, 2000)})),
  files: (b.files || []).slice(0, 12).map(f => ({name: String(f.name || "file").slice(0, 80), text: String(f.text || "").slice(0, 60000), summary: String(f.summary || "").slice(0, 300)}))});

async function answer(env, bot, text, chat) {
  const t = text.trim(), L = t.toLowerCase();
  if (/^\/start/.test(t)) return bot.start || "أهلاً بك 👋";
  for (const r of bot.rules || []) if (L.includes(r.k.toLowerCase())) return r.r;
  if ((bot.tools || []).includes("calc") && /^[\d\s+\-*\/().,%^x×÷]+$/i.test(t) && /\d\s*[-+*\/%^x×÷]\s*[\d(]/i.test(t)) { try { return "🧮 " + calc(t); } catch (e) {} }
  if (!bot.ai) return bot.fallback || "…";
  const cfg = await kget(env, "cfg");
  const kn = (bot.files || []).map(f => "### " + f.name + "\n" + f.text.slice(0, 12000)).join("\n").slice(0, 40000);
  const sys = (bot.prompt || "أنت مساعد ذكي تجيب بالعربية باختصار ووضوح.") + (kn ? "\n\nملفات البوت (التزم بأوامرها وردودها ومنطقها):\n" + kn : "");
  const hk = "h:" + (bot.id || "draft") + ":" + chat, h = (await kget(env, hk)) || [];
  const a = await ai(env, cfg, [{role: "system", content: sys}, ...h, {role: "user", content: t}]);
  await kput(env, hk, [...h, {role: "user", content: t.slice(0, 500)}, {role: "assistant", content: a.slice(0, 800)}].slice(-8), 86400);
  return a || bot.fallback || "…";
}
async function sendImg(env, bot, chat, p) {
  if (!env.AI) return tg(bot.token, "sendMessage", {chat_id: chat, text: "الصور تحتاج ربط Cloudflare AI"});
  await tg(bot.token, "sendChatAction", {chat_id: chat, action: "upload_photo"});
  if (/[؀-ۿ]/.test(p)) p = (await ai(env, await kget(env, "cfg"), [{role: "system", content: "Translate to a short vivid English image prompt. Output only the prompt."}, {role: "user", content: p}])) || p;
  const res = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", {prompt: p});
  const bytes = typeof res.image === "string" ? Uint8Array.from(atob(res.image), c => c.charCodeAt(0)) : new Uint8Array(await new Response(res).arrayBuffer());
  const fd = new FormData(); fd.append("chat_id", String(chat)); fd.append("photo", new Blob([bytes], {type: "image/png"}), "i.png");
  return fetch(TGB + bot.token + "/sendPhoto", {method: "POST", body: fd});
}
async function handle(env, bot, up) {
  const m = up.message; if (!m || !m.text) return;
  try {
    const mm = /^\/img(@\w+)?\s*([\s\S]*)/.exec(m.text.trim());
    if (mm && (bot.tools || []).includes("img")) return mm[2] ? await sendImg(env, bot, m.chat.id, mm[2]) : tg(bot.token, "sendMessage", {chat_id: m.chat.id, text: "اكتب وصف الصورة بعد /img"});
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
      if (!env.DB) return J({ok: r === "state", kv: false, ai: !!env.AI});
      const pw = await kget(env, "pw");
      if (r === "state") return J({ok: true, kv: true, ai: !!env.AI, setup: !!pw});
      if (r === "setup") { if (pw || String(b.pw || "").length < 4) throw new Error("كلمة السر لازم 4 أحرف على الأقل"); await kput(env, "pw", await sha(b.pw)); }
      if (r === "setup" || r === "login") {
        if (r === "login" && (!pw || (await sha(String(b.pw || ""))) !== pw)) throw new Error("كلمة السر غلط");
        const t = rnd(24); await kput(env, "s:" + t, 1, 2592000); return J({ok: true, t});
      }
      if (!(await env.DB.get("s:" + (req.headers.get("X-T") || "x")))) return J({ok: false, auth: false, error: "سجّل الدخول"}, 401);
      const cfg = await kget(env, "cfg");
      switch (r) {
        case "cfg": return J({ok: true, provider: cfg && cfg.provider || "", model: cfg && cfg.model || "", hasKey: !!(cfg && cfg.key), cf: !!env.AI});
        case "cfg/set": {
          const key = String(b.key || "").trim();
          if (!key) { await kput(env, "cfg", {}); return J({ok: true, provider: "", cf: !!env.AI}); }
          const provider = b.provider || await detect(key);
          if (!provider) throw new Error("ما قدرت أعرف نوع المفتاح — اختر المزود من القائمة");
          const c = {key, provider, model: String(b.model || "").trim()};
          const out = await ai(env, c, [{role: "user", content: "قل: تم"}]);
          await kput(env, "cfg", c); return J({ok: true, provider, test: out.slice(0, 80)});
        }
        case "bots": {
          const ids = (await kget(env, "ids")) || [], bots = [];
          for (const id of ids) { const x = await kget(env, "bot:" + id); if (x) { const {token, secret, ...o} = x; bots.push(o); } }
          return J({ok: true, bots});
        }
        case "bot/save": {
          const old = b.id ? await kget(env, "bot:" + b.id) : null, token = b.botToken || (old && old.token);
          if (!/^\d{6,}:[\w-]{30,}$/.test(token || "")) throw new Error("توكن البوت غير صحيح (من @BotFather)");
          const me = await tg(token, "getMe"); if (!me.ok) throw new Error("تيليجرام: " + me.description);
          const id = String(me.result.id), bot = Object.assign({id, token, username: me.result.username, secret: (old && old.secret) || rnd(16)}, clean(b));
          if (!bot.name) bot.name = me.result.first_name;
          await kput(env, "bot:" + id, bot);
          const ids = (await kget(env, "ids")) || []; if (!ids.includes(id)) await kput(env, "ids", [...ids, id]);
          const s = await tg(token, "setWebhook", {url: u.origin + "/hook/" + id, secret_token: bot.secret, drop_pending_updates: true, allowed_updates: ["message"]});
          if (!s.ok) throw new Error("ربط تيليجرام: " + s.description);
          return J({ok: true, id, username: bot.username});
        }
        case "bot/del": {
          const x = await kget(env, "bot:" + b.id); if (x) await tg(x.token, "deleteWebhook", {});
          await env.DB.delete("bot:" + b.id); await kput(env, "ids", ((await kget(env, "ids")) || []).filter(i => i !== b.id)); return J({ok: true});
        }
        case "test": return J({ok: true, reply: await answer(env, Object.assign({id: b.bot && b.bot.id || "draft"}, clean(b.bot || {})), String(b.text || ""), "test")});
        case "analyze": {
          const a = jparse(await ai(env, cfg, [{role: "system", content: 'أنت محلل ملفات لبوت تيليجرام. أرجع JSON فقط بلا أي نص خارجه: {"ok":true|false,"summary":"وصف عربي قصير لما يفعله الملف","issues":["مشاكل بالعربي إن وجدت"],"rules":[{"k":"أمر أو كلمة","r":"الرد"}]}. ok=false فقط إذا الملف معطوب أو فيه أخطاء برمجية واضحة أو لا يصلح لبوت. استخرج من الملف (مثل أوامر بايثون وردودها النصية) حتى 15 قاعدة.'},
            {role: "user", content: "اسم الملف: " + String(b.name) + "\n" + String(b.text).slice(0, 30000)}]));
          return J({ok: true, a});
        }
        case "build": {
          const a = jparse(await ai(env, cfg, [{role: "system", content: 'أنت مهندس بوتات تيليجرام. من وصف المستخدم أرجع JSON فقط: {"name":"اسم","start":"رسالة /start","prompt":"تعليمات مفصلة لشخصية البوت وكيف يتصرف","tools":[],"rules":[{"k":"كلمة","r":"رد ثابت"}],"fallback":"رد احتياطي"}. tools تحتوي "calc" إذا يحتاج آلة حاسبة و"img" إذا يحتاج توليد صور. اكتب بالعربية، واجعل rules مفيدة (حتى 12).'},
            {role: "user", content: String(b.prompt || "").slice(0, 3000)}]));
          return J({ok: true, a});
        }
      }
      return J({ok: false, error: "غير موجود"}, 404);
    } catch (e) { return J({ok: false, error: e.message || String(e)}); }
  }
};
