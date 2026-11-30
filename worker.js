// مركز البوتات v2 — Worker واحد: اللوحة + تشغيل كل البوتات (بدون توكن Cloudflare).
// الربط المطلوب: KV باسم DB، و AI باسم AI (اختياري). البناء: node build.mjs
const PANEL = "\u003c!DOCTYPE html>\n\u003chtml lang=\"ar\" dir=\"rtl\">\u003chead>\u003cmeta charset=\"utf-8\">\n\u003cmeta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">\n\u003cmeta name=\"theme-color\" content=\"#0a0618\">\u003ctitle>مركز البوتات\u003c/title>\n\u003cstyle>\n:root{--tx:#f4f1ff;--mut:#b9b2dd;--ok:#35e3a0;--bad:#ff6b8b;--g1:#7c5cff;--g2:#ff5ca8;--g3:#33d1ff}\n*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}\nbody{min-height:100vh;background:#0a0618;color:var(--tx);font:15px system-ui,-apple-system,\"Segoe UI\",Tahoma,sans-serif;padding:0 0 96px;overflow-x:hidden}\n.bg{position:fixed;inset:0;z-index:-1;overflow:hidden}.bg i{position:absolute;border-radius:50%;filter:blur(70px);opacity:.5}\n.bg i:nth-child(1){width:60vmax;height:60vmax;background:#6a3dff;top:-20%;right:-15%}.bg i:nth-child(2){width:50vmax;height:50vmax;background:#ff3d9a;bottom:-20%;left:-15%}\n.glass{background:rgba(255,255,255,.09);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.2);border-radius:22px;box-shadow:0 10px 40px rgba(0,0,0,.35)}\n.top{margin:12px;padding:12px 16px;display:flex;align-items:center;gap:12px}\n.logo{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;font-size:22px;background:linear-gradient(135deg,var(--g1),var(--g2))}\n.top h1{font-size:17px}small,.mut{color:var(--mut);font-size:12.5px;line-height:1.9}\nmain{padding:0 12px;max-width:640px;margin:auto}.tab{display:none}.tab.on{display:block;animation:in .3s}@keyframes in{from{opacity:0;transform:translateY(8px)}}\n.card{padding:16px;margin-bottom:12px}h2{font-size:17px;margin-bottom:4px}h3{font-size:14.5px;margin:14px 0 4px}\ninput,textarea,select{width:100%;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.18);color:var(--tx);border-radius:14px;padding:12px 13px;font:inherit;margin:5px 0;outline:none}\ninput:focus,textarea:focus,select:focus{border-color:var(--g3)}textarea{min-height:84px}select option{color:#000}.ltr{direction:ltr;text-align:left}\n.btn{border:0;border-radius:14px;padding:12px 18px;font:700 14.5px inherit;font-family:inherit;color:#fff;background:linear-gradient(135deg,var(--g1),var(--g2));cursor:pointer}\n.btn:active{transform:scale(.96)}.btn:disabled{opacity:.5}.btn.ok{background:linear-gradient(135deg,#17c98a,#33d1ff)}.btn.gl{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2)}.btn.rd{background:linear-gradient(135deg,#ff4d6d,#ff8a5c)}.btn.sm{padding:8px 12px;font-size:13px}\n.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.sp{flex:1}.rule{display:flex;gap:6px}.rule input{margin:3px 0}\n.chip{display:inline-block;padding:3px 10px;border-radius:99px;font-size:12px;background:rgba(255,255,255,.12)}.chip.g{background:rgba(53,227,160,.2);color:var(--ok)}.chip.b{background:rgba(255,107,139,.2);color:var(--bad)}\n.file{padding:10px 12px;border-radius:14px;background:rgba(0,0,0,.25);margin:6px 0}\n.chat{height:230px;overflow:auto;background:rgba(0,0,0,.28);border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:6px}\n.m{max-width:85%;padding:8px 12px;border-radius:14px;white-space:pre-wrap;line-height:1.7;word-break:break-word}.m.u{align-self:flex-start;background:linear-gradient(135deg,var(--g1),var(--g2))}.m.a{align-self:flex-end;background:rgba(255,255,255,.14)}\nnav{position:fixed;bottom:12px;left:12px;right:12px;max-width:616px;margin:auto;display:flex;padding:6px;gap:4px;z-index:5}\nnav button{flex:1;border:0;background:none;color:var(--mut);padding:10px 4px;border-radius:16px;font:600 13px inherit;font-family:inherit;cursor:pointer}nav button.on{background:linear-gradient(135deg,var(--g1),var(--g2));color:#fff}\n#toast{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:9;padding:11px 18px;border-radius:14px;background:#1b1238;border:1px solid rgba(255,255,255,.25);max-width:90vw;display:none}\n.warn{padding:12px;border-radius:14px;background:rgba(255,107,139,.18);margin:12px;font-size:13.5px;line-height:1.9}\n\u003c/style>\u003c/head>\u003cbody>\n\u003cdiv class=\"bg\">\u003ci>\u003c/i>\u003ci>\u003c/i>\u003c/div>\u003cdiv id=\"toast\">\u003c/div>\n\u003cdiv id=\"warn\" class=\"warn\" hidden>⚠️ التخزين غير مربوط. من إعدادات الـ Worker ← Bindings أضف \u003cb>KV\u003c/b> باسم \u003cb class=\"ltr\">DB\u003c/b> (وللذكاء المجاني \u003cb>Workers AI\u003c/b> باسم \u003cb class=\"ltr\">AI\u003c/b>) ثم حدّث الصفحة.\u003c/div>\n\u003cdiv id=\"gate\" hidden>\u003cmain>\u003cdiv class=\"glass card\" style=\"margin-top:20vh\">\u003ch2 id=\"gt\">🔐 كلمة سر اللوحة\u003c/h2>\u003cp class=\"mut\" id=\"gs\">\u003c/p>\u003cinput id=\"pw\" type=\"password\" placeholder=\"كلمة السر\">\u003cbutton class=\"btn full\" id=\"gb\" style=\"width:100%;margin-top:6px\">دخول\u003c/button>\u003c/div>\u003c/main>\u003c/div>\n\u003cdiv id=\"app\" hidden>\n\u003cdiv class=\"glass top\">\u003cdiv class=\"logo\">🤖\u003c/div>\u003cdiv>\u003ch1>مركز البوتات\u003c/h1>\u003csmall>ابنِ بوتك، ارفع ملفاتك، وجرّبه\u003c/small>\u003c/div>\u003c/div>\n\u003cmain>\n\u003csection class=\"tab on\" id=\"t-bots\">\n \u003cdiv id=\"list\">\u003c/div>\n \u003cdiv id=\"ed\" class=\"glass card\" hidden>\n  \u003ch2 id=\"edt\">بوت جديد\u003c/h2>\n  \u003cinput id=\"f-tok\" class=\"ltr\" placeholder=\"توكن البوت من @BotFather\">\n  \u003cinput id=\"f-name\" placeholder=\"اسم البوت\">\n  \u003ctextarea id=\"f-start\" placeholder=\"رسالة /start (الترحيب)\">\u003c/textarea>\n  \u003ch3>🧠 تعليمات الذكاء (شخصية البوت وشنو يسوي)\u003c/h3>\n  \u003ctextarea id=\"f-prompt\" placeholder=\"مثال: أنت مساعد مبيعات لطيف، ترد باللهجة العراقية…\">\u003c/textarea>\n  \u003cdiv class=\"row\">\u003clabel>\u003cinput type=\"checkbox\" id=\"f-ai\" style=\"width:auto\"> الذكاء يرد على الرسائل\u003c/label>\u003clabel>\u003cinput type=\"checkbox\" id=\"f-calc\" style=\"width:auto\"> 🧮 آلة حاسبة\u003c/label>\u003clabel>\u003cinput type=\"checkbox\" id=\"f-img\" style=\"width:auto\"> 🎨 صور /img\u003c/label>\u003c/div>\n  \u003ch3>💬 قسم الردود\u003c/h3>\u003csmall>إذا كتب المستخدم الكلمة (يا اليسار) يرد البوت بالرد (يا اليمين).\u003c/small>\n  \u003cdiv id=\"rules\">\u003c/div>\u003cbutton class=\"btn gl sm\" id=\"addr\">+ رد جديد\u003c/button>\n  \u003ch3>📎 قسم رفع الملفات\u003c/h3>\u003csmall>ارفع بايثون (.py) أو أي ملف نصي. الذكاء يحلله ويقول صح/غلط ويربط أوامره بالبوت لحاله.\u003c/small>\n  \u003cinput type=\"file\" id=\"fl\" multiple accept=\".py,.txt,.md,.json,.js,.csv,.html,.yml,.yaml,.ini,.env.example,.xml,.sql\">\n  \u003cdiv id=\"files\">\u003c/div>\n  \u003ch3>🧪 جرّب البوت\u003c/h3>\u003cdiv class=\"chat\" id=\"chat\">\u003c/div>\n  \u003cdiv class=\"row\">\u003cinput id=\"ti\" class=\"sp\" placeholder=\"اكتب رسالة للتجربة…\">\u003cbutton class=\"btn sm\" id=\"ts\">إرسال\u003c/button>\u003c/div>\n  \u003cdiv class=\"row\" style=\"margin-top:12px\">\u003cbutton class=\"btn ok sp\" id=\"save\">حفظ وتشغيل ✅\u003c/button>\u003cbutton class=\"btn gl\" id=\"cx\">إغلاق\u003c/button>\u003cbutton class=\"btn rd\" id=\"del\" hidden>حذف\u003c/button>\u003c/div>\n \u003c/div>\n \u003cbutton class=\"btn full\" id=\"nw\" style=\"width:100%\">+ بوت جديد\u003c/button>\n\u003c/section>\n\u003csection class=\"tab\" id=\"t-build\">\u003cdiv class=\"glass card\">\u003ch2>✨ ابنِ بالذكاء\u003c/h2>\u003cp class=\"mut\">اوصف الشي: «بوت آلة حاسبة»، «بوت متجر»، «بوت يجاوب أسئلة طلاب»… والذكاء يجهزه كله وتكدر تعدله وتجربه.\u003c/p>\u003ctextarea id=\"bp\" placeholder=\"شنو تريد البوت يسوي؟\">\u003c/textarea>\u003cbutton class=\"btn full\" id=\"bb\" style=\"width:100%\">ابنِ البوت\u003c/button>\u003c/div>\u003c/section>\n\u003csection class=\"tab\" id=\"t-key\">\u003cdiv class=\"glass card\">\u003ch2>🔑 مفتاح الذكاء\u003c/h2>\u003cp class=\"mut\">حط أي مفتاح (Gemini، OpenAI، Claude، Groq، OpenRouter، DeepSeek، Mistral، xAI…) والنظام يعرف نوعه لحاله. بدون مفتاح يستخدم ذكاء Cloudflare المجاني إذا مربوط.\u003c/p>\n\u003cinput id=\"k-key\" class=\"ltr\" type=\"password\" placeholder=\"الصق المفتاح هنا\">\u003cselect id=\"k-p\">\u003coption value=\"\">النوع: تلقائي\u003c/option>\u003coption>gemini\u003c/option>\u003coption>openai\u003c/option>\u003coption>anthropic\u003c/option>\u003coption>groq\u003c/option>\u003coption>openrouter\u003c/option>\u003coption>deepseek\u003c/option>\u003coption>mistral\u003c/option>\u003coption>xai\u003c/option>\u003c/select>\n\u003cinput id=\"k-m\" class=\"ltr\" placeholder=\"الموديل (اختياري)\">\u003cdiv class=\"row\">\u003cbutton class=\"btn ok sp\" id=\"ks\">حفظ واختبار\u003c/button>\u003cbutton class=\"btn gl\" id=\"kc\">استخدم المجاني\u003c/button>\u003c/div>\u003cp class=\"mut\" id=\"kst\" style=\"margin-top:8px\">\u003c/p>\u003c/div>\u003c/section>\n\u003c/main>\n\u003cnav class=\"glass\">\u003cbutton class=\"on\" data-t=\"bots\">🤖 بوتاتي\u003c/button>\u003cbutton data-t=\"build\">✨ ابنِ بالذكاء\u003c/button>\u003cbutton data-t=\"key\">🔑 المفتاح\u003c/button>\u003c/nav>\n\u003c/div>\n\u003cscript>\nconst $=s=>document.querySelector(s),esc=s=>String(s==null?\"\":s).replace(/[&\u003c>\"]/g,c=>({\"&\":\"&amp;\",\"\u003c\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\"}[c]));\nlet T=localStorage.getItem(\"t\")||\"\",D=null,S={},busy=false;\nfunction toast(m,bad){const t=$(\"#toast\");t.textContent=m;t.style.display=\"block\";t.style.borderColor=bad?\"#ff6b8b\":\"#35e3a0\";clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display=\"none\",4200)}\nasync function api(p,b){const r=await fetch(\"/api/\"+p,{method:\"POST\",headers:{\"content-type\":\"application/json\",\"X-T\":T},body:JSON.stringify(b||{})});const j=await r.json().catch(()=>({}));\n if(j.auth===false){T=\"\";localStorage.removeItem(\"t\");boot();throw new Error(\"سجّل الدخول\")}if(!j.ok)throw new Error(j.error||\"خطأ\");return j}\nasync function run(btn,fn){if(busy)return;busy=true;btn&&(btn.disabled=true);try{await fn()}catch(e){toast(e.message,1)}busy=false;btn&&(btn.disabled=false)}\nasync function boot(){S=await (await fetch(\"/api/state\",{method:\"POST\",body:\"{}\"})).json();$(\"#warn\").hidden=S.kv!==false;\n if(S.kv===false){$(\"#gate\").hidden=true;$(\"#app\").hidden=true;return}\n if(T){try{await api(\"cfg\");$(\"#gate\").hidden=true;$(\"#app\").hidden=false;load();keyst();return}catch(e){}}\n $(\"#app\").hidden=true;$(\"#gate\").hidden=false;$(\"#gt\").textContent=S.setup?\"🔐 دخول\":\"🔐 أنشئ كلمة سر للوحة\";$(\"#gs\").textContent=S.setup?\"\":\"أول مرة فقط — تحمي لوحتك ومفتاحك من أي شخص يفتح الرابط.\"}\n$(\"#gb\").onclick=()=>run($(\"#gb\"),async()=>{const j=await api(S.setup?\"login\":\"setup\",{pw:$(\"#pw\").value});T=j.t;localStorage.setItem(\"t\",T);$(\"#pw\").value=\"\";boot()});\n$(\"#pw\").onkeydown=e=>e.key===\"Enter\"&&$(\"#gb\").click();\ndocument.querySelectorAll(\"nav button\").forEach(b=>b.onclick=()=>{document.querySelectorAll(\"nav button,.tab\").forEach(x=>x.classList.remove(\"on\"));b.classList.add(\"on\");$(\"#t-\"+b.dataset.t).classList.add(\"on\")});\nfunction showTab(t){document.querySelector('nav [data-t=\"'+t+'\"]').click()}\nasync function load(){const {bots}=await api(\"bots\");S.bots=bots;$(\"#list\").innerHTML=bots.map(b=>`\u003cdiv class=\"glass card\">\u003cdiv class=\"row\">\u003cdiv class=\"sp\">\u003ch2>${esc(b.name)}\u003c/h2>\u003csmall class=\"ltr\">@${esc(b.username)}\u003c/small>\u003cdiv style=\"margin-top:6px\">\u003cspan class=\"chip g\">يعمل\u003c/span> ${b.ai?'\u003cspan class=\"chip\">🧠 ذكاء\u003c/span> ':''}\u003cspan class=\"chip\">💬 ${b.rules.length} رد\u003c/span> \u003cspan class=\"chip\">📎 ${b.files.length} ملف\u003c/span>\u003c/div>\u003c/div>\u003cbutton class=\"btn sm gl\" data-e=\"${b.id}\">تعديل\u003c/button>\u003c/div>\u003c/div>`).join(\"\")||'\u003cdiv class=\"glass card mut\">ما عندك بوتات بعد. اضغط «بوت جديد» أو جرّب «ابنِ بالذكاء».\u003c/div>';\n document.querySelectorAll(\"[data-e]\").forEach(x=>x.onclick=()=>edit(S.bots.find(b=>b.id===x.dataset.e)))}\nfunction edit(d){D=Object.assign({id:\"\",name:\"\",start:\"\",prompt:\"\",fallback:\"\",ai:true,tools:[],rules:[],files:[]},d||{});D.rules=D.rules.map(r=>({...r}));D.files=D.files.map(f=>({...f}));\n $(\"#ed\").hidden=false;$(\"#nw\").hidden=true;$(\"#edt\").textContent=D.id?\"تعديل: \"+D.name:\"بوت جديد\";$(\"#del\").hidden=!D.id;$(\"#chat\").innerHTML=\"\";\n $(\"#f-tok\").value=\"\";$(\"#f-tok\").placeholder=D.id?\"التوكن محفوظ — اتركه فارغ للإبقاء عليه\":\"توكن البوت من @BotFather\";\n $(\"#f-name\").value=D.name;$(\"#f-start\").value=D.start;$(\"#f-prompt\").value=D.prompt;$(\"#f-ai\").checked=D.ai;$(\"#f-calc\").checked=D.tools.includes(\"calc\");$(\"#f-img\").checked=D.tools.includes(\"img\");rr();fr();showTab(\"bots\");$(\"#ed\").scrollIntoView({behavior:\"smooth\"})}\nfunction sync(){D.botToken=$(\"#f-tok\").value.trim();D.name=$(\"#f-name\").value;D.start=$(\"#f-start\").value;D.prompt=$(\"#f-prompt\").value;D.ai=$(\"#f-ai\").checked;D.tools=[$(\"#f-calc\").checked&&\"calc\",$(\"#f-img\").checked&&\"img\"].filter(Boolean);\n D.rules=[...document.querySelectorAll(\".rule\")].map(e=>({k:e.children[0].value.trim(),r:e.children[1].value})).filter(r=>r.k&&r.r);return D}\nfunction rr(){$(\"#rules\").innerHTML=D.rules.map(r=>`\u003cdiv class=\"rule\">\u003cinput placeholder=\"إذا كتب…\" value=\"${esc(r.k)}\">\u003cinput placeholder=\"يرد…\" value=\"${esc(r.r)}\">\u003cbutton class=\"btn rd sm\" type=\"button\">✕\u003c/button>\u003c/div>`).join(\"\");\n document.querySelectorAll(\".rule button\").forEach((b,i)=>b.onclick=()=>{sync();D.rules.splice(i,1);rr()})}\n$(\"#addr\").onclick=()=>{sync();D.rules.push({k:\"\",r:\"\"});rr();const e=document.querySelectorAll(\".rule\");e[e.length-1].children[0].focus()};\nfunction fr(){$(\"#files\").innerHTML=D.files.map((f,i)=>`\u003cdiv class=\"file\">\u003cdiv class=\"row\">\u003cb class=\"sp ltr\">${esc(f.name)}\u003c/b>${f.ok===false?'\u003cspan class=\"chip b\">❌ غير صحيح\u003c/span>':f.ok===true||f.summary?'\u003cspan class=\"chip g\">✅ صحيح\u003c/span>':'\u003cspan class=\"chip\">⏳ يحلل…\u003c/span>'}\u003cbutton class=\"btn rd sm\" data-d=\"${i}\">✕\u003c/button>\u003c/div>${f.summary?`\u003csmall>${esc(f.summary)}\u003c/small>`:\"\"}${(f.issues||[]).map(x=>`\u003csmall style=\"color:var(--bad);display:block\">• ${esc(x)}\u003c/small>`).join(\"\")}${f.ok===true?\"\u003csmall style='color:var(--ok)'>تم الربط بالبوت — جرّبه تحت 👇\u003c/small>\":\"\"}\u003c/div>`).join(\"\");\n document.querySelectorAll(\"[data-d]\").forEach(b=>b.onclick=()=>{sync();D.files.splice(+b.dataset.d,1);fr()})}\n$(\"#fl\").onchange=async e=>{sync();for(const f of e.target.files){if(f.size>200000){toast(f.name+\" أكبر من 200KB\",1);continue}\n const text=await f.text(),it={name:f.name,text:text.slice(0,60000)};D.files.push(it);fr();\n try{if(/\\.json$/i.test(f.name))JSON.parse(text);const {a}=await api(\"analyze\",{name:f.name,text});it.ok=!!a.ok;it.summary=a.summary||\"\";it.issues=a.issues||[];\n  if(a.ok)for(const r of a.rules||[])if(r&&r.k&&r.r&&!D.rules.some(x=>x.k===String(r.k)))D.rules.push({k:String(r.k),r:String(r.r)});\n  toast(a.ok?\"تم ✅ جرّب البوت\":\"الملف فيه مشكلة ❌\",!a.ok)}catch(x){it.ok=false;it.issues=[x.message]}\n fr();rr()}e.target.value=\"\"};\nfunction bub(c,t){const m=document.createElement(\"div\");m.className=\"m \"+c;m.textContent=t;$(\"#chat\").append(m);$(\"#chat\").scrollTop=1e9}\nasync function send(){const t=$(\"#ti\").value.trim();if(!t)return;$(\"#ti\").value=\"\";bub(\"u\",t);sync();\n try{const j=await api(\"test\",{bot:{...D,files:D.files.filter(f=>f.ok!==false)},text:t});bub(\"a\",j.reply)}catch(e){bub(\"a\",\"⚠️ \"+e.message)}}\n$(\"#ts\").onclick=send;$(\"#ti\").onkeydown=e=>e.key===\"Enter\"&&send();\n$(\"#save\").onclick=()=>run($(\"#save\"),async()=>{sync();const j=await api(\"bot/save\",{...D,files:D.files.filter(f=>f.ok!==false)});toast(\"تم ✅ البوت شغال @\"+j.username);$(\"#cx\").click();load()});\n$(\"#cx\").onclick=()=>{$(\"#ed\").hidden=true;$(\"#nw\").hidden=false};$(\"#nw\").onclick=()=>edit();\n$(\"#del\").onclick=()=>confirm(\"حذف البوت؟\")&&run($(\"#del\"),async()=>{await api(\"bot/del\",{id:D.id});$(\"#cx\").click();load()});\n$(\"#bb\").onclick=()=>run($(\"#bb\"),async()=>{const j=await api(\"build\",{prompt:$(\"#bp\").value});edit(j.a);toast(\"جهزته ✨ أضف التوكن وجرّب\")});\nasync function keyst(){const c=await api(\"cfg\");$(\"#kst\").textContent=c.hasKey?\"✅ المفتاح محفوظ — النوع: \"+c.provider:(c.cf?\"يستخدم ذكاء Cloudflare المجاني\":\"⚠️ لا يوجد مفتاح ولا ذكاء Cloudflare\")}\n$(\"#ks\").onclick=()=>run($(\"#ks\"),async()=>{const j=await api(\"cfg/set\",{key:$(\"#k-key\").value,provider:$(\"#k-p\").value,model:$(\"#k-m\").value});$(\"#k-key\").value=\"\";toast(\"تم ✅ النوع: \"+j.provider+\" — رد: \"+j.test);keyst()});\n$(\"#kc\").onclick=()=>run($(\"#kc\"),async()=>{await api(\"cfg/set\",{key:\"\"});toast(\"رجعنا للمجاني\");keyst()});\nboot();\n\u003c/script>\u003c/body>\u003c/html>\n";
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
