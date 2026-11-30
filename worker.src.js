// مركز البوتات v2 — Worker واحد: اللوحة + تشغيل كل البوتات (بدون توكن Cloudflare).
// الربط المطلوب: KV باسم DB فقط. كل مستخدم يضع مفتاح الذكاء الخاص به. البناء: node build.mjs
const PANEL = __PANEL__;
const TGB = "https://api.telegram.org/bot";
const J = (o, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {"content-type": "application/json;charset=utf-8", "cache-control": "no-store"}});
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("bc2:" + s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const kget = async (env, k) => { const v = await env.DB.get(k); try { return v ? JSON.parse(v) : null; } catch (e) { return null; } };
const kput = (env, k, v, ttl) => env.DB.put(k, JSON.stringify(v), ttl ? {expirationTtl: ttl} : undefined);
const hm = async (env, s) => { let k = await kget(env, "hmk"); if (!k) { k = rnd(32); await kput(env, "hmk", k); }
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(k), {name: "HMAC", hash: "SHA-256"}, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join(""); };
const mint = async (env, uid) => { const p = uid + "." + (Date.now() + 2592000000); return p + "." + await hm(env, p); };
const who = async (env, t) => { const [u, e, g] = String(t).split("."); return u && g && +e > Date.now() && g === await hm(env, u + "." + e) ? u : null; };
const gidOf = async env => env.GOOGLE_CLIENT_ID || (await kget(env, "gid")) || "";
const claimAdmin = async (env, id) => { if (!(await kget(env, "admin"))) await kput(env, "admin", id); };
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
const fe = (st, j) => st === 401 || st === 403 ? "المفتاح غير صالح أو منتهي" : st === 429 ? "المفتاح صحيح لكن حصته المجانية انتهت — انتظر قليلاً أو جرّب مفتاحاً آخر"
  : String((j && j.error && (j.error.message || j.error)) || "HTTP " + st).slice(0, 200);
async function listModels(p, key) {
  const r = p === "anthropic" ? await fetch("https://api.anthropic.com/v1/models?limit=100", {headers: {"x-api-key": key, "anthropic-version": "2023-06-01"}})
    : await fetch(OAI[p][0] + "/models", {headers: {Authorization: "Bearer " + key}});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(fe(r.status, j));
  return (j.data || j.models || []).map(x => String(x.id || x.name || "").replace(/^models\//, "")).filter(Boolean);
}
const pick = ids => { const c = ids.filter(x => !/embed|image|tts|audio|whisper|vision|guard|moderation|transcribe|realtime|search|imagen|veo|dall|lite|8b-instant|preview|exp|thinking/i.test(x));
  for (const re of [/flash/i, /haiku/i, /mini/i, /small/i, /instant/i, /chat/i, /llama/i, /./]) { const m = c.filter(x => re.test(x)).sort().reverse()[0]; if (m) return m; } return ""; };
async function detect(key) {
  for (const [p, n] of PRE) if (key.startsWith(p)) return n;
  for (const n of ["openai", "deepseek", "mistral", "groq", "gemini", "openrouter", "xai"]) {
    try { if ((await fetch(OAI[n][0] + "/models", {headers: {Authorization: "Bearer " + key}})).ok) return n; } catch (e) {}
  }
  return null;
}
const txt = r => { r = r || {}; let t = r.response ?? (r.result && r.result.response) ?? (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content);
  if (typeof t !== "string" && Array.isArray(r.output)) t = r.output.flatMap(o => Array.isArray(o.content) ? o.content.map(c => c.text || "") : []).join("");
  if (typeof t !== "string" && Array.isArray(t)) t = t.map(c => c.text || "").join("");
  return typeof t === "string" ? t.trim() : ""; };
// موديلات Cloudflare الحية (llama-3.1-8b القديم أُلغي) — تجرّب بالترتيب لين يرد واحد
const CFM = ["@cf/google/gemma-4-26b-a4b-it", "@cf/zai-org/glm-4.7-flash", "@cf/meta/llama-3.1-8b-instruct-fast", "@cf/moonshotai/kimi-k2.6"];
async function ai(env, cfg, msgs, mx = 1500) {
  cfg = cfg || {};
  if (!cfg.key) {
    if (!env.AI) throw new Error("اربط Workers AI باسم AI من إعدادات الـ Worker، أو أضف مفتاحاً من الإعدادات");
    let e;
    for (const m of CFM) { try { const t = txt(await env.AI.run(m, {messages: msgs, max_tokens: mx})); if (t) return t; } catch (x) { e = x; } }
    throw new Error("Cloudflare AI: " + (e ? e.message : "لا يوجد رد"));
  }
  if (cfg.provider === "anthropic") {
    const r = await fetch("https://api.anthropic.com/v1/messages", {method: "POST", headers: {"x-api-key": cfg.key, "anthropic-version": "2023-06-01", "content-type": "application/json"},
      body: JSON.stringify({model: cfg.model || "claude-haiku-5-5", max_tokens: mx, system: msgs.filter(m => m.role === "system").map(m => m.content).join("\n"), messages: msgs.filter(m => m.role !== "system")})});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(fe(r.status, j));
    return j.content.map(c => c.text || "").join("").trim();
  }
  const [b, dm] = OAI[cfg.provider] || OAI.openai;
  const call = async model => { const r = await fetch(b + "/chat/completions", {method: "POST", headers: {Authorization: "Bearer " + cfg.key, "content-type": "application/json"}, body: JSON.stringify({model, messages: msgs, max_tokens: mx})}); return {r, j: await r.json().catch(() => ({}))}; };
  let {r, j} = await call(cfg.model || dm);
  if (!r.ok && ![401, 403, 429].includes(r.status) && !cfg.model) { // الموديل الافتراضي تغيّر؟ اختر واحد من قائمة المزود
    const l = await (await fetch(b + "/models", {headers: {Authorization: "Bearer " + cfg.key}})).json().catch(() => ({}));
    const id = (l.data || l.models || []).map(x => (x.id || x.name || "").replace(/^models\//, "")).find(x => /flash|mini|haiku|small|instant|chat|llama/i.test(x) && !/embed|image|tts|audio|whisper|vision|guard|moderation/i.test(x));
    if (id) ({r, j} = await call(id));
  }
  if (!r.ok) throw new Error(fe(r.status, j));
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
const fname = n => String(n || "file").replace(/\\/g, "/").split("/").filter(x => x && x !== "." && x !== "..").join("/").slice(0, 120) || "file";
const clean = b => ({
  name: String(b.name || "").slice(0, 60), photo: String(b.photo || "").slice(0, 60000), start: String(b.start || "").slice(0, 1000), prompt: String(b.prompt || "").slice(0, 3000), fallback: String(b.fallback || "").slice(0, 1000),
  ai: b.ai !== false, tools: (b.tools || []).filter(t => ["calc"].includes(t)),
  rules: (b.rules || []).slice(0, 150).filter(r => r && r.k && r.r).map(r => ({k: String(r.k).slice(0, 100), r: String(r.r).slice(0, 2000)})),
  files: (b.files || []).slice(0, 40).map(f => ({name: fname(f.name), text: String(f.text || "").slice(0, 150000), summary: String(f.summary || "").slice(0, 300)}))});


// ---------- بايثون: ربط ذكي (يعمل على أي منصة) + تشغيل فعلي عبر env.PY (خادم Node/Docker فقط) ----------
const STD = new Set(("__future__ abc argparse array ast asyncio atexit base64 binascii bisect builtins bz2 calendar cgi cmath cmd codecs collections colorsys concurrent configparser contextlib contextvars copy csv ctypes curses dataclasses datetime decimal difflib dis email encodings enum errno faulthandler fcntl filecmp fnmatch fractions ftplib functools gc getopt getpass gettext glob graphlib gzip hashlib heapq hmac html http imaplib importlib inspect io ipaddress itertools json keyword linecache locale logging lzma mailbox math mimetypes mmap multiprocessing netrc numbers operator optparse os pathlib pdb pickle pkgutil platform plistlib poplib pprint profile pstats pty pwd queue quopri random re readline reprlib resource runpy sched secrets select selectors shelve shlex shutil signal site smtplib socket socketserver sqlite3 ssl stat statistics string stringprep struct subprocess sys sysconfig syslog tarfile telnetlib tempfile termios textwrap threading time timeit tkinter token tokenize tomllib trace traceback tracemalloc tty turtle types typing unicodedata unittest urllib uuid venv warnings wave weakref webbrowser winreg xml xmlrpc zipapp zipfile zipimport zlib zoneinfo").split(" "));
const PYMAP = {telebot: "pyTelegramBotAPI", telegram: "python-telegram-bot", cv2: "opencv-python-headless", PIL: "pillow", yaml: "pyyaml", bs4: "beautifulsoup4", dotenv: "python-dotenv", sklearn: "scikit-learn", skimage: "scikit-image",
  Crypto: "pycryptodome", Cryptodome: "pycryptodomex", dateutil: "python-dateutil", jwt: "pyjwt", magic: "python-magic", docx: "python-docx", pptx: "python-pptx", fitz: "pymupdf", discord: "discord.py", socks: "pysocks",
  mysql: "mysql-connector-python", psycopg2: "psycopg2-binary", flask_cors: "flask-cors", flask_sqlalchemy: "flask-sqlalchemy", serial: "pyserial", attr: "attrs", googletrans: "googletrans==4.0.0rc1", speech_recognition: "SpeechRecognition",
  gtts: "gTTS", pytube: "pytube", yt_dlp: "yt-dlp", moviepy: "moviepy", pydub: "pydub", requests_html: "requests-html", telethon: "telethon", pyrogram: "pyrogram", aiogram: "aiogram", openai: "openai", anthropic: "anthropic", google_genai: "google-genai", numpy: "numpy", pandas: "pandas", matplotlib: "matplotlib", qrcode: "qrcode[pil]", arabic_reshaper: "arabic-reshaper", bidi: "python-bidi", rembg: "rembg", instaloader: "instaloader"};
const MAINS = ["main.py", "bot.py", "app.py", "run.py", "start.py", "index.py", "server.py", "__main__.py"];
const SPEC = /^[A-Za-z0-9][A-Za-z0-9._\-]*(\[[\w,\-]+\])?(\s*(==|>=|<=|~=|!=|<|>)\s*[\w.*]+(\s*,\s*(==|>=|<=|~=|!=|<|>)\s*[\w.*]+)*)?$/;
const pkgKey = x => x.toLowerCase().replace(/\[.*$/, "").replace(/[<>=!~\s].*$/, "").replace(/[-_.]+/g, "-");
function pyPlan(files) {
  const py = files.filter(f => /\.py$/i.test(f.name));
  if (!py.length) throw new Error("ما في ملف بايثون (.py) — ارفع ملف البوت");
  const local = new Set(); for (const f of py) { const p = f.name.replace(/\.py$/i, "").split("/"); local.add(p[0]); local.add(p[p.length - 1]); }
  const hasMain = f => /run_polling|infinity_polling|\.polling\(|start_polling|run_until_disconnected|executor\.start|\.run\(\s*\)|if\s+__name__\s*==/.test(f.text);
  const main = (MAINS.map(n => py.find(f => f.name === n)).find(Boolean) || py.find(hasMain) || py[0]).name;
  const imp = new Map(), all = py.map(f => f.text).join("\n");
  for (const f of py) for (const l of f.text.split("\n")) {
    let m = /^\s*from\s+([A-Za-z_][\w]*)[\w.]*\s+import\s/.exec(l); if (m) { imp.set(m[1], 1); continue; }
    m = /^\s*import\s+([\w.,\s]+?)(?:\s+#.*)?$/.exec(l); if (m) for (const x of m[1].split(",")) { const n = x.trim().split(/\s+as\s+/)[0].split(".")[0]; if (/^[A-Za-z_]\w*$/.test(n)) imp.set(n, 1); }
  }
  const std = [], loc = [], pk = new Map(), notes = [];
  for (const n of imp.keys()) { if (STD.has(n)) std.push(n); else if (local.has(n)) loc.push(n); else {
    let sp = PYMAP[n] || n;
    if (n === "telegram") sp = /\bUpdater\s*\(|\bFilters\b|use_context|\.dispatcher\b/.test(all) ? "python-telegram-bot==13.15" : "python-telegram-bot>=20";
    pk.set(pkgKey(sp), {spec: sp, by: n}); } }
  for (const f of files.filter(f => /(^|\/)requirements[\w.\-]*\.txt$/i.test(f.name))) for (let l of f.text.split("\n")) {
    l = l.replace(/\s+#.*$/, "").trim(); if (!l || l[0] === "#" || l[0] === "-") continue;
    if (SPEC.test(l)) pk.set(pkgKey(l), {spec: l, by: f.name}); else notes.push("سطر متطلبات تم تجاهله: " + l.slice(0, 60)); }
  const pkgs = [...pk.values()], bad = pkgs.filter(x => !SPEC.test(x.spec)); if (bad.length) notes.push("اسم مكتبة غير صالح: " + bad.map(x => x.spec).join(", "));
  return {main, std, local: loc, pkgs: pkgs.filter(x => SPEC.test(x.spec)), notes, files: py.length};
}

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
// يستخرج كل كائنات JSON من نص الذكاء (يتحمل ```json، نص زائد، كائنين متتاليين، وأسطر جديدة داخل النصوص)
function objs(s) {
  s = String(s); const out = []; let i = 0;
  while ((i = s.indexOf("{", i)) >= 0) {
    let d = 0, q = false, e = false, j = i, c = "";
    for (; j < s.length; j++) {
      const ch = s[j];
      if (q) { if (e) { e = false; c += ch; } else if (ch === "\\") { e = true; c += ch; } else if (ch === '"') { q = false; c += ch; }
        else if (ch === "\n") c += "\\n"; else if (ch === "\r") c += ""; else if (ch === "\t") c += "\\t"; else c += ch; }
      else { c += ch; if (ch === '"') q = true; else if (ch === "{") d++; else if (ch === "}" && --d === 0) break; }
    }
    if (d === 0 && j < s.length) { let o = null; try { o = JSON.parse(c); } catch (x) { try { o = JSON.parse(c.replace(/,\s*([}\]])/g, "$1")); } catch (y) {} } if (o && typeof o === "object") { out.push(o); i = j + 1; continue; } }
    i++;
  }
  return out;
}
const jparse = s => { const o = objs(s); if (!o.length) throw new Error("ردّ الذكاء ما كان بصيغة صحيحة، جرّب مرة ثانية");
  if (o.length === 1) return o[0];
  return Object.assign({}, ...o, {say: o.map(x => x.say).filter(Boolean).join("\n"), actions: o.flatMap(x => Array.isArray(x.actions) ? x.actions : [])}); };

// ---------- وكيل الدردشة: ينفّذ كل شيء فعلياً بأدوات حقيقية ----------
async function lookupBot(token) {
  if (!/^\d{6,}:[\w-]{30,}$/.test(token)) throw new Error("التوكن غير صحيح");
  const me = await tg(token, "getMe"); if (!me.ok) throw new Error("تيليجرام: " + me.description);
  let photo = "";
  try {
    const ph = await tg(token, "getUserProfilePhotos", {user_id: me.result.id, limit: 1});
    const f = await tg(token, "getFile", {file_id: ph.result.photos[0][0].file_id});
    const buf = new Uint8Array(await (await fetch("https://api.telegram.org/file/bot" + token + "/" + f.result.file_path)).arrayBuffer());
    let x = ""; for (const c of buf) x += String.fromCharCode(c); photo = "data:image/jpeg;base64," + btoa(x);
  } catch (e) {}
  return {name: me.result.first_name, username: me.result.username, id: me.result.id, photo};
}
async function saveBot(env, uid, origin, b) {
  const token = b.botToken || (b.id && ((await kget(env, "bot:" + b.id)) || {}).token);
  if (!/^\d{6,}:[\w-]{30,}$/.test(token || "")) throw new Error("لا يوجد توكن مربوط — الصق توكن البوت في الدردشة");
  const me = await tg(token, "getMe"); if (!me.ok) throw new Error("تيليجرام: " + me.description);
  const id = String(me.result.id), old = await kget(env, "bot:" + id);
  // التوكن الصحيح = إثبات ملكية (من يملكه يتحكم بالبوت أصلاً من تيليجرام) → ينتقل البوت لحسابك بدل الرفض
  let moved = false;
  if (old && old.owner !== uid) {
    if (!b.botToken) throw new Error("هذا البوت ليس لحسابك — الصق توكنه لتربطه");
    moved = true; const oi = (await kget(env, "ids:" + old.owner)) || []; await kput(env, "ids:" + old.owner, oi.filter(x => x !== id));
  }
  const bot = Object.assign({id, token, owner: uid, username: me.result.username, secret: (!moved && old && old.secret) || rnd(16)}, clean(b));
  if (!moved && old && old.py) bot.py = old.py; // حالة تشغيل البايثون يتحكم بها الخادم فقط
  if (!bot.name) bot.name = me.result.first_name;
  await kput(env, "bot:" + id, bot);
  const ids = (await kget(env, "ids:" + uid)) || []; if (!ids.includes(id)) await kput(env, "ids:" + uid, [...ids, id]);
  if (bot.py && bot.py.on) return {id, username: bot.username, moved}; // سكربت بايثون يشتغل بـ polling — لا نرجّع الـ webhook
  const w = await tg(token, "setWebhook", {url: origin + "/hook/" + id, secret_token: bot.secret, drop_pending_updates: true, allowed_updates: ["message"]});
  if (!w.ok) throw new Error("ربط تيليجرام: " + w.description);
  return {id, username: bot.username, moved};
}
function pyCheck(t) {
  const out = [], s = t.replace(/("""|\'\'\')[\s\S]*?\1/g, '""').replace(/#.*$/gm, "").replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '""');
  const st = [], pr = {")": "(", "]": "[", "}": "{"};
  for (const ch of s) { if ("([{".includes(ch)) st.push(ch); else if (pr[ch] && st.pop() !== pr[ch]) { out.push("أقواس غير متطابقة"); break; } }
  if (st.length && !out.length) out.push("قوس غير مغلق");
  if (/^\t+ /m.test(t) || /^ +\t/m.test(t)) out.push("خلط بين Tab والمسافات في المحاذاة");
  return out;
}
async function analyzeFile(env, cfg, name, text) {
  const pre = [];
  if (/\.json$/i.test(name)) try { JSON.parse(text); } catch (e) { pre.push("JSON غير صالح: " + e.message); }
  if (/\.py$/i.test(name)) pre.push(...pyCheck(text));
  const a = jparse(await ai(env, cfg, [{role: "system", content: 'أنت محلل ملفات لبوت تيليجرام. أرجع JSON فقط: {"ok":true|false,"summary":"وصف عربي قصير لما يفعله الملف","issues":["مشاكل بالعربي"],"rules":[{"k":"أمر أو كلمة","r":"الرد"}]}. ok=false فقط إذا الملف معطوب أو فيه أخطاء واضحة. استخرج حتى 15 قاعدة (أوامر وردود نصية).'},
    {role: "user", content: "اسم الملف: " + name + "\n" + text.slice(0, 30000)}], 2500));
  a.issues = [...pre, ...(a.issues || [])].map(String).slice(0, 6); if (pre.length) a.ok = false; return a;
}
const norm = b => { const c = clean(b); c.files = (b.files || []).slice(0, 40).map((f, i) => Object.assign(c.files[i], {ok: f.ok, issues: (f.issues || []).slice(0, 5).map(String)}));
  return Object.assign(c, {id: String(b.id || ""), botToken: String(b.botToken || ""), username: String(b.username || ""), found: b.found || null}); };
const brief = st => ({name: st.name, start: st.start.slice(0, 200), prompt: st.prompt.slice(0, 600), ai: st.ai, calc: st.tools.includes("calc"), fallback: st.fallback.slice(0, 200),
  rules: st.rules.slice(0, 40).map(r => ({k: r.k, r: r.r.slice(0, 80)})), files: st.files.map(f => ({name: f.name, chars: f.text.length, ok: f.ok, summary: f.summary})), tokenLinked: !!(st.botToken || st.id), published: !!st.id});
const fget = (st, n) => { const f = st.files.find(x => x.name === n); if (!f) throw new Error("لا يوجد ملف بهذا الاسم: " + n); return f; };
const addRule = (st, k, r) => { k = String(k || "").trim().slice(0, 100); r = String(r || "").slice(0, 2000); if (!k || !r) throw new Error("k و r مطلوبان");
  const x = st.rules.find(y => y.k === k); if (x) x.r = r; else if (st.rules.length < 150) st.rules.push({k, r}); else throw new Error("وصلت حد الردود"); };
const dirty = f => Object.assign(f, {ok: undefined, summary: "", issues: []});
const TOOLS = {
  set_start: (st, a) => { st.start = String(a.text || "").slice(0, 1000); return "تم تحديث رسالة /start"; },
  set_prompt: (st, a) => { st.prompt = String(a.text || "").slice(0, 3000); return "تم تحديث تعليمات الذكاء"; },
  set_fallback: (st, a) => { st.fallback = String(a.text || "").slice(0, 1000); return "تم تحديث الرد الاحتياطي"; },
  set_options: (st, a) => { if (typeof a.ai === "boolean") st.ai = a.ai; if (typeof a.calc === "boolean") st.tools = a.calc ? ["calc"] : []; return "الذكاء=" + st.ai + " الحاسبة=" + st.tools.includes("calc"); },
  write_file: (st, a) => { const n = String(a.name || "").trim().slice(0, 80); if (!n || typeof a.text !== "string") throw new Error("name و text مطلوبان");
    let f = st.files.find(x => x.name === n); if (!f) { if (st.files.length >= 40) throw new Error("حد الملفات 40"); f = {name: n}; st.files.push(f); }
    f.text = a.text.slice(0, 60000); dirty(f); return "كُتب " + n + " (" + f.text.length + " حرف)"; },
  edit_file: (st, a) => { const f = fget(st, a.name); if (!a.find || !f.text.includes(a.find)) throw new Error("النص المراد استبداله غير موجود في الملف");
    f.text = a.all ? f.text.split(a.find).join(String(a.replace ?? "")) : f.text.replace(a.find, () => String(a.replace ?? "")); dirty(f); return "تم التعديل"; },
  delete_file: (st, a) => { fget(st, a.name); st.files = st.files.filter(x => x.name !== a.name); return "حُذف " + a.name; },
  read_file: (st, a) => fget(st, a.name).text.slice(0, 6000),
  add_rule: (st, a) => { addRule(st, a.k, a.r); return "«" + a.k + "» ← «" + String(a.r).slice(0, 80) + "»"; },
  remove_rule: (st, a) => { const n = st.rules.length; st.rules = st.rules.filter(r => r.k !== a.k); if (st.rules.length === n) throw new Error("لا توجد قاعدة بهذه الكلمة"); return "حُذفت القاعدة"; },
  check_file: async (st, a, c) => { const f = fget(st, a.name), x = await analyzeFile(c.env, c.cfg, f.name, f.text);
    f.ok = !!x.ok; f.summary = String(x.summary || "").slice(0, 300); f.issues = x.issues; let n = 0;
    if (x.ok) for (const r of x.rules || []) if (r && r.k && r.r) { addRule(st, r.k, r.r); n++; }
    return JSON.stringify({ok: f.ok, summary: f.summary, issues: f.issues, rulesLinked: n}); },
  test_bot: async (st, a, c) => String(await answer(c.env, Object.assign(clean(st), {id: "draft", owner: c.uid}), String(a.text || ""), "ag" + rnd(4))),
  publish: async (st, a, c) => { const o = await saveBot(c.env, c.uid, c.origin, st); st.id = o.id; st.username = o.username; return "نُشر @" + o.username; }
};
const SYS = `أنت «مهندس البوت»، وكيل ذكي داخل لوحة بوتات تيليجرام. المستخدم يكلمك بالدردشة فقط، وأنت تنفّذ كل شيء فعلياً بالأدوات.
كيف يعمل البوت عند وصول رسالة: 1) /start يرد برسالة الترحيب. 2) القواعد (rules): إذا احتوت الرسالة على الكلمة k يرد بـ r. 3) الآلة الحاسبة إن فُعّلت. 4) الذكاء (إن كان ai=true) بتعليمات prompt ومحتوى الملفات كمعرفة. 5) الرد الاحتياطي. الملفات نصوص يقرؤها الذكاء كمعرفة وأوامر؛ البوت لا يشغّل بايثون فعلياً، فإذا طلب المستخدم ملف بايثون اكتبه ثم استخرج أوامره وردوده كقواعد بـ check_file أو add_rule.
في كل خطوة أرجع كائن JSON واحداً فقط بلا أي نص خارجه:
{"say":"رسالة قصيرة للمستخدم بالعربية (اختيارية)","actions":[{"tool":"...", ...}]}
الأدوات: set_start{text} · set_prompt{text} · set_fallback{text} · set_options{ai?,calc?} · write_file{name,text} · edit_file{name,find,replace,all?} · delete_file{name} · read_file{name} · add_rule{k,r} · remove_rule{k} · check_file{name} (يحلل الملف فعلياً ويربط أوامره) · test_bot{text} (يجرب البوت فعلياً ويرجع رده الحقيقي) · publish{} (ينشر على تيليجرام؛ يحتاج توكن مربوط).
قواعد صارمة: لا تدّعِ أنك أنجزت شيئاً قبل أن تظهر نتيجته في نتائج التنفيذ. لا تكتب رسائل مثل «جاري التنفيذ». بعد التعديلات المهمة اختبر بـ test_bot وإذا ظهر خلل أصلحه. عندما تنتهي اجعل actions فارغة واكتب في say ملخصاً صادقاً بما تم فعلاً وما فشل. إذا لزم النشر ولا يوجد توكن اطلب من المستخدم لصقه في الدردشة. اكتب بلهجة المستخدم وباختصار.`;
async function agent(env, cfg, uid, origin, b, emit) {
  const st = norm(b.bot || {}), ctx = {env, cfg, uid, origin}, TK = /\d{6,}:[\w-]{30,}/;
  const ms = (b.msgs || []).slice(-14).map(m => ({role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "").slice(0, 3000)}));
  if (!ms.length || ms[ms.length - 1].role !== "user") throw new Error("لا توجد رسالة");
  const tk = ms[ms.length - 1].content.match(TK);
  if (tk) { try { const o = await lookupBot(tk[0]); Object.assign(st, {botToken: tk[0], found: o, username: o.username, photo: o.photo || st.photo}); st.name = st.name || o.name;
      emit({t: "act", tool: "link_bot", name: "@" + o.username, ok: true, res: "تم ربط البوت بنجاح (" + o.name + ")"}); emit({t: "state", bot: st}); }
    catch (e) { emit({t: "act", tool: "link_bot", ok: false, res: e.message}); } }
  const only = tk && ms[ms.length - 1].content.replace(TK, "").replace(/[\s\p{P}]/gu, "").length < 4;
  if (only) { emit({t: "say", text: "تم ربط البوت @" + st.username + " ✅\nقل لي شنو تريده يسوي (شخصيته، ردوده، ملفاته) وأنا أبنيه وأجرّبه وأنشره."}); emit({t: "state", bot: st}); return; }
  for (const m of ms) m.content = m.content.replace(new RegExp(TK, "g"), "[توكن]");
  for (let step = 0; step < 8; step++) {
    const sys = SYS + "\n\nالحالة الحالية:\n" + JSON.stringify(brief(st)); let j = null;
    for (let k = 0; k < 3 && !j; k++) { const raw = await ai(env, cfg, [{role: "system", content: sys}, ...ms], 3500);
      try { j = jparse(raw); } catch (e) { ms.push({role: "assistant", content: raw.slice(0, 500)}, {role: "user", content: "ردك ليس JSON صحيحاً. أرجع كائن JSON واحداً فقط."}); } }
    if (!j) { j = {say: String(ms[ms.length - 2] && ms[ms.length - 2].content || "").slice(0, 1200) || "ما قدرت أفهم رد الذكاء، أعد صياغة طلبك.", actions: []}; }
    if (j.say) emit({t: "say", text: String(j.say).slice(0, 3000)});
    const acts = Array.isArray(j.actions) ? j.actions.slice(0, 6) : [], obs = [];
    if (!acts.length) { emit({t: "state", bot: st}); return; }
    for (const a of acts) { let ok = true, res;
      try { if (!a || !Object.hasOwn(TOOLS, a.tool)) throw new Error("أداة غير معروفة"); res = await TOOLS[a.tool](st, a, ctx); } catch (e) { ok = false; res = e.message || String(e); }
      res = String(res); emit({t: "act", tool: a && a.tool, name: String((a && (a.name || a.k || (a.tool === "test_bot" && a.text))) || "").slice(0, 80), ok, res: res.slice(0, 400)}); obs.push({tool: a && a.tool, ok, result: res.slice(0, 1500)}); }
    emit({t: "state", bot: st});
    ms.push({role: "assistant", content: JSON.stringify(j).slice(0, 6000)}, {role: "user", content: "نتائج التنفيذ الحقيقية:\n" + JSON.stringify(obs) + "\nأكمل، أو اجعل actions فارغة واكتب الملخص النهائي الصادق."});
  }
  emit({t: "say", text: "توقفت عند الحد الأقصى للخطوات. اكتب «أكمل» للمتابعة."});
}


// «تشغيل»: فحص ← ربط ذكي ← تثبيت المكتبات ← تشغيل فعلي ← «تم». أي فشل يُعرض بسببه الحقيقي ولا يُكتب «تم».
async function runPy(env, uid, origin, id, emit) {
  const x = await kget(env, "bot:" + id); if (!x || x.owner !== uid) throw new Error("احفظ/انشر البوت أولاً (الصق التوكن)");
  const adm = await kget(env, "admin"); if (adm && adm !== uid) throw new Error("تشغيل بايثون يُنفّذ كوداً على الخادم، فهو للمدير فقط (أول حساب)");
  const step = (k, label, ok, detail) => emit({t: "step", k, label, ok, detail: detail || ""});
  step("scan", "فحص الملفات", null);
  let plan; try { plan = pyPlan(x.files || []); } catch (e) { step("scan", "فحص الملفات", false, e.message); throw e; }
  const errs = [];
  if (env.PY) { const c = await env.PY.compile(x.id, x.files); if (!c.ok) errs.push(...c.errors); }
  else for (const f of x.files.filter(f => /\.py$/i.test(f.name))) for (const m of pyCheck(f.text)) errs.push(f.name + ": " + m);
  if (errs.length) { step("scan", "فحص الملفات", false, errs.slice(0, 6).join("\n")); throw new Error("في أخطاء بالكود — صلّحها ثم اضغط تشغيل"); }
  step("scan", "فحص الملفات", true, plan.files + " ملف بايثون · الرئيسي: " + plan.main);
  step("link", "الربط الذكي", true, [plan.local.length ? "مكتبات محلية مربوطة: " + plan.local.join(", ") : "", plan.pkgs.length ? "مكتبات pip: " + plan.pkgs.map(p => p.spec).join(", ") : "لا مكتبات خارجية", plan.std.length ? "مدمجة: " + plan.std.length : "", ...plan.notes].filter(Boolean).join("\n"));
  if (!env.PY) {
    step("install", "التشغيل الفعلي", false, "هذا الخادم (Cloudflare Worker) لا يقدر يشغّل بايثون. انشر المشروع بـ Docker على Render/HuggingFace (أو node server.mjs) وسيشتغل بنفس الزر.");
    throw new Error("الفحص والربط تمّا، لكن التشغيل يحتاج خادم يدعم بايثون");
  }
  step("install", "تثبيت المكتبات", null);
  const ins = await env.PY.install(x.id, plan.pkgs.map(p => p.spec));
  if (!ins.ok) { step("install", "تثبيت المكتبات", false, ins.log); throw new Error("فشل تثبيت المكتبات"); }
  step("install", "تثبيت المكتبات", true, plan.pkgs.length ? "تم تثبيت " + plan.pkgs.length : "لا حاجة");
  step("start", "تشغيل البوت", null);
  await tg(x.token, "deleteWebhook", {drop_pending_updates: false}); // سكربت بايثون يستخدم polling، فلازم الـ webhook يتوقف
  const st = await env.PY.start(x.id, {main: plan.main, token: x.token, files: x.files});
  if (!st.running) {
    await tg(x.token, "setWebhook", {url: origin + "/hook/" + x.id, secret_token: x.secret, drop_pending_updates: true, allowed_updates: ["message"]});
    step("start", "تشغيل البوت", false, String(st.logs || "").slice(-1200) || "توقف فوراً بدون رسالة"); throw new Error("البوت توقف بعد التشغيل — شوف السجل");
  }
  x.py = {on: true, main: plan.main, pkgs: plan.pkgs.map(p => p.spec), at: Date.now()}; await kput(env, "bot:" + x.id, x);
  step("start", "تشغيل البوت", true, String(st.logs || "").slice(-400));
  emit({t: "done", ok: true, text: "تم", py: x.py});
}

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
      if (r === "state") return J({ok: true, kv: true, ai: !!env.AI, py: !!env.PY, gid: await gidOf(env)});
      if (r === "auth") {
        const em = String(b.user || "").trim().toLowerCase(), pwd = String(b.pw || "");
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) throw new Error("اكتب بريداً إلكترونياً صحيحاً");
        let acc = await kget(env, "u:" + em);
        if (!acc) { if (pwd.length < 6) throw new Error("كلمة السر 6 أحرف على الأقل"); acc = {id: rnd(8), h: await sha(em + pwd)}; await kput(env, "u:" + em, acc); await claimAdmin(env, acc.id); }
        else if (acc.h !== await sha(em + pwd)) throw new Error("كلمة السر غلط");
        return J({ok: true, t: await mint(env, acc.id), u: em});
      }
      if (r === "google") {
        const gid = await gidOf(env); if (!gid) throw new Error("تسجيل Google غير مفعّل بعد");
        const at = String(b.at || ""), cr = String(b.cred || ""); if (!at && !cr) throw new Error("لم يصل رمز Google");
        const g = await (await fetch("https://oauth2.googleapis.com/tokeninfo?" + (at ? "access_token=" : "id_token=") + encodeURIComponent(at || cr))).json().catch(() => ({}));
        const live = g.exp ? +g.exp * 1000 > Date.now() : +g.expires_in > 0;
        if (g.aud !== gid || String(g.email_verified) !== "true" || !g.email || !live) throw new Error("تعذّر التحقق من حساب Google — تأكد أن الـ Client ID صحيح وأن رابط الموقع مضاف في Authorized JavaScript origins");
        const gk = "g:" + g.email.toLowerCase(); let acc = await kget(env, gk); if (!acc) { acc = {id: rnd(8)}; await kput(env, gk, acc); await claimAdmin(env, acc.id); }
        return J({ok: true, t: await mint(env, acc.id), u: g.email});
      }
      const uid = await who(env, req.headers.get("X-T") || "");
      if (!uid) return J({ok: false, auth: false, error: "سجّل الدخول"}, 401);
      const cfg = await kget(env, "cfg:" + uid);
      switch (r) {
        case "cfg": return J({ok: true, provider: cfg && cfg.provider || "", model: cfg && cfg.model || "", hasKey: !!(cfg && cfg.key)});
        case "cfg/set": {
          const key = String(b.key || "").trim();
          if (!key) { await kput(env, "cfg:" + uid, {}); return J({ok: true, provider: ""}); }
          const provider = b.provider || await detect(key);
          if (!provider) throw new Error("ما قدرت أتعرف على المفتاح — إما غير صالح أو من مزود نادر، اختر المزود من القائمة");
          const model = pick(await listModels(provider, key)) || (OAI[provider] || ["", "claude-haiku-5-5"])[1];
          const c = {key, provider, model}; await kput(env, "cfg:" + uid, c);
          try { await ai(env, c, [{role: "user", content: "قل: تم"}]); return J({ok: true, provider, model}); }
          catch (e) { return J({ok: true, provider, model, warn: e.message}); }
        }
        case "gid": { const adm = await kget(env, "admin"); return J({ok: true, gid: await gidOf(env), fromEnv: !!env.GOOGLE_CLIENT_ID, admin: !adm || adm === uid}); }
        case "gid/set": {
          if (env.GOOGLE_CLIENT_ID) throw new Error("الـ Client ID مضبوط من متغيرات الـ Worker ولا يتغير من هنا");
          const adm = await kget(env, "admin"); if (adm && adm !== uid) throw new Error("فقط مدير النظام (أول حساب) يقدر يغيّره"); if (!adm) await kput(env, "admin", uid);
          const g = String(b.gid || "").trim();
          if (g && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(g)) throw new Error("الـ Client ID غير صحيح — شكله: 1234-abcd.apps.googleusercontent.com");
          if (g) await kput(env, "gid", g); else await env.DB.delete("gid"); return J({ok: true, gid: g});
        }
        case "bot/connect": {
          const token = String(b.botToken || "").trim(), f = await lookupBot(token), id = String(f.id), old = await kget(env, "bot:" + id);
          const o = await saveBot(env, uid, u.origin, old ? Object.assign({}, old, {botToken: token}) : {botToken: token, name: f.name, photo: f.photo, start: "أهلاً! أنا " + f.name + " 👋 كيف أقدر أساعدك؟"});
          const {token: _t, secret: _s, ...pub} = await kget(env, "bot:" + id); return J({ok: true, existing: !!old && !o.moved, moved: o.moved, bot: pub, found: f});
        }
        case "bot/lookup": return J(Object.assign({ok: true}, await lookupBot(String(b.botToken || ""))));
        case "bots": {
          const ids = (await kget(env, "ids:" + uid)) || [], bots = [];
          for (const id of ids) { const x = await kget(env, "bot:" + id); if (x) { const {token, secret, ...o} = x; bots.push(o); } }
          return J({ok: true, bots});
        }
        case "bot/save": return J(Object.assign({ok: true}, await saveBot(env, uid, u.origin, b)));
        case "bot/py": {
          const x = await kget(env, "bot:" + b.id); if (!x || x.owner !== uid) throw new Error("غير موجود");
          const st = env.PY ? await env.PY.status(x.id) : {running: false, logs: ""};
          return J({ok: true, available: !!env.PY, running: !!st.running, logs: String(st.logs || "").slice(-4000), py: x.py || null});
        }
        case "bot/stop": {
          const x = await kget(env, "bot:" + b.id); if (!x || x.owner !== uid) throw new Error("غير موجود");
          if (env.PY) await env.PY.stop(x.id);
          x.py = Object.assign({}, x.py, {on: false}); await kput(env, "bot:" + x.id, x);
          const w = await tg(x.token, "setWebhook", {url: u.origin + "/hook/" + x.id, secret_token: x.secret, drop_pending_updates: true, allowed_updates: ["message"]});
          return J({ok: true, webhook: !!w.ok});
        }
        case "bot/run": {
          const enc = new TextEncoder(), {readable, writable} = new TransformStream(), w = writable.getWriter();
          const emit = ev => w.write(enc.encode(JSON.stringify(ev) + "\n")).catch(() => {});
          ctx.waitUntil((async () => { try { await runPy(env, uid, u.origin, b.id, emit); } catch (e) { await emit({t: "done", ok: false, text: e.message || String(e)}); } await emit({t: "end"}); await w.close().catch(() => {}); })());
          return new Response(readable, {headers: {"content-type": "application/x-ndjson;charset=utf-8", "cache-control": "no-store"}});
        }
        case "bot/del": {
          const x = await kget(env, "bot:" + b.id); if (!x || x.owner !== uid) throw new Error("غير موجود");
          if (env.PY) await env.PY.stop(x.id).catch(() => {});
          await tg(x.token, "deleteWebhook", {}); await env.DB.delete("bot:" + b.id);
          await kput(env, "ids:" + uid, ((await kget(env, "ids:" + uid)) || []).filter(i => i !== b.id)); return J({ok: true});
        }
        case "agent": {
          const enc = new TextEncoder(), {readable, writable} = new TransformStream(), w = writable.getWriter();
          const emit = ev => w.write(enc.encode(JSON.stringify(ev) + "\n")).catch(() => {});
          ctx.waitUntil((async () => {
            try { await agent(env, cfg, uid, u.origin, b, emit); } catch (e) { await emit({t: "err", text: e.message || String(e)}); }
            await emit({t: "end"}); await w.close().catch(() => {});
          })());
          return new Response(readable, {headers: {"content-type": "application/x-ndjson;charset=utf-8", "cache-control": "no-store"}});
        }
      }
      return J({ok: false, error: "غير موجود"}, 404);
    } catch (e) { return J({ok: false, error: e.message || String(e)}); }
  }
};
