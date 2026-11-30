// مركز البوتات v2 — Worker واحد: اللوحة + تشغيل كل البوتات (بدون توكن Cloudflare).
// الربط المطلوب: KV باسم DB فقط. كل مستخدم يضع مفتاح الذكاء الخاص به. البناء: node build.mjs
const PANEL = "\u003c!DOCTYPE html>\n\u003chtml lang=\"ar\" dir=\"rtl\">\u003chead>\u003cmeta charset=\"utf-8\">\n\u003cmeta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">\n\u003cmeta name=\"theme-color\" content=\"#0b0f1a\">\u003ctitle>مركز البوتات\u003c/title>\n\u003cstyle>\n:root{--bg:#0b0f1a;--sf:#121829;--sf2:#182036;--bd:#232d48;--tx:#e8ecf8;--mut:#8b95b3;--ac:#6366f1;--ac2:#8b5cf6;--ok:#22c55e;--bad:#ef4444;--warn:#f59e0b}\n*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}\nbody{background:var(--bg);color:var(--tx);font:15px/1.7 system-ui,-apple-system,\"Segoe UI\",Tahoma,sans-serif;min-height:100vh;padding-bottom:84px}\n.i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}\nheader{position:sticky;top:0;z-index:5;background:rgba(11,15,26,.88);backdrop-filter:blur(14px);border-bottom:1px solid var(--bd)}\n.hd{max-width:760px;margin:auto;padding:12px 16px;display:flex;align-items:center;gap:12px}\n.logo{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff}\n.hd b{font-size:16px}.hd small{display:block;color:var(--mut);font-size:12px;line-height:1.3}.sp{flex:1}\nmain{max-width:760px;margin:auto;padding:16px}\n.card{background:var(--sf);border:1px solid var(--bd);border-radius:16px;padding:18px;margin-bottom:14px}\nh2{font-size:18px;margin-bottom:2px}.mut,small{color:var(--mut);font-size:13px}label{display:block;margin:14px 0 2px;font-weight:600;font-size:13.5px}\ninput,textarea,select{width:100%;background:var(--bg);border:1px solid var(--bd);color:var(--tx);border-radius:11px;padding:11px 13px;font:inherit;outline:none;margin-top:5px}\ninput:focus,textarea:focus,select:focus{border-color:var(--ac);box-shadow:0 0 0 3px rgba(99,102,241,.2)}textarea{min-height:92px;resize:vertical}select option{color:#000}.ltr{direction:ltr;text-align:left}\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:0;border-radius:11px;padding:11px 16px;font:600 14px inherit;color:#fff;background:linear-gradient(135deg,var(--ac),var(--ac2));cursor:pointer;white-space:nowrap}\n.btn:active{transform:scale(.97)}.btn:disabled{opacity:.5}.btn.gh{background:var(--sf2);border:1px solid var(--bd);color:var(--tx)}.btn.ok{background:var(--ok)}.btn.rd{background:rgba(239,68,68,.14);color:var(--bad)}.btn.sm{padding:7px 11px;font-size:13px}.btn.w{width:100%}\n.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.row>input{flex:1;min-width:0}\n.tabs{display:flex;gap:6px;overflow-x:auto;margin-bottom:14px;padding-bottom:2px}.tabs button{flex:none;display:flex;align-items:center;gap:7px;padding:9px 14px;border-radius:11px;border:1px solid var(--bd);background:var(--sf);color:var(--mut);font:600 13.5px inherit;cursor:pointer}.tabs button.on{background:rgba(99,102,241,.16);border-color:var(--ac);color:#fff}\n.badge{display:inline-flex;align-items:center;gap:5px;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:600;background:var(--sf2);color:var(--mut)}.badge.g{background:rgba(34,197,94,.14);color:var(--ok)}.badge.b{background:rgba(239,68,68,.14);color:var(--bad)}.badge .i{width:14px;height:14px}\n.note{display:flex;gap:10px;align-items:center;padding:12px 14px;border-radius:12px;margin:12px 0;font-size:14px;background:rgba(245,158,11,.1);color:var(--warn)}.note.g{background:rgba(34,197,94,.12);color:var(--ok);font-weight:600}.note.b{background:rgba(239,68,68,.12);color:var(--bad)}\n.av{width:52px;height:52px;border-radius:50%;background:var(--sf2);display:grid;place-items:center;color:var(--mut);object-fit:cover;flex:none}\n.bot{display:flex;align-items:center;gap:14px}.bot h2{font-size:16px}\n.file{border:1px solid var(--bd);border-radius:13px;padding:12px;margin-top:10px;background:var(--bg)}.file textarea{font:12.5px/1.6 ui-monospace,Menlo,monospace;direction:ltr;text-align:left;min-height:170px}\n.rule{display:grid;grid-template-columns:1fr 2fr auto;gap:8px;margin-top:8px}.rule input,.rule button{margin:0}\n.chat{height:280px;overflow:auto;background:var(--bg);border:1px solid var(--bd);border-radius:13px;padding:12px;display:flex;flex-direction:column;gap:8px;margin:10px 0}\n.m{max-width:85%;padding:9px 13px;border-radius:14px;white-space:pre-wrap;word-break:break-word}.m.u{align-self:flex-start;background:linear-gradient(135deg,var(--ac),var(--ac2));color:#fff}.m.a{align-self:flex-end;background:var(--sf2)}\n.sw{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--bd)}.sw input{width:auto;margin:0;accent-color:var(--ac);transform:scale(1.2)}\nnav{position:fixed;bottom:0;left:0;right:0;background:rgba(18,24,41,.95);backdrop-filter:blur(14px);border-top:1px solid var(--bd);display:flex;justify-content:center;gap:8px;padding:8px 12px calc(8px + env(safe-area-inset-bottom))}\nnav button{flex:1;max-width:200px;display:flex;flex-direction:column;align-items:center;gap:2px;background:none;border:0;color:var(--mut);font:600 12px inherit;padding:6px;border-radius:11px;cursor:pointer}nav button.on{color:#fff;background:rgba(99,102,241,.16)}\n.seg{display:flex;background:var(--bg);border-radius:12px;padding:4px;margin:14px 0 4px}.seg button{flex:1;border:0;background:none;color:var(--mut);padding:9px;border-radius:9px;font:600 14px inherit;cursor:pointer}.seg button.on{background:var(--sf2);color:#fff}\n#toast{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:20;padding:11px 18px;border-radius:12px;background:var(--sf2);border:1px solid var(--bd);display:none;max-width:90vw}\n.cv{display:flex;flex-direction:column;height:calc(100dvh - 92px)}.ct{display:flex;align-items:center;gap:10px;padding-bottom:10px}.ct .av{width:42px;height:42px}.ct b{display:block;line-height:1.3}\n.msgs{flex:1;overflow:auto;display:flex;flex-direction:column;gap:9px;padding:4px 2px 10px}.msgs .m{max-width:88%;line-height:1.8}\n.act{display:flex;gap:9px;align-items:flex-start;align-self:flex-end;max-width:92%;padding:8px 12px;border-radius:12px;font-size:13px;background:var(--sf);border:1px solid var(--bd)}.act.ok{border-color:rgba(34,197,94,.4)}.act.ok>.i{color:var(--ok)}.act.bad{border-color:rgba(239,68,68,.45)}.act.bad>.i{color:var(--bad)}.act small{display:block;color:var(--mut);white-space:pre-wrap;word-break:break-word}\n.cmp{display:flex;gap:8px;align-items:flex-end;padding-top:8px;border-top:1px solid var(--bd)}.cmp textarea{margin:0;min-height:48px;max-height:130px;resize:none}.cmp .btn{height:48px}\n.busy{color:var(--mut);font-size:12.5px;padding:2px 4px}.busy:before{content:\"\";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--ac);margin-left:8px;animation:pl 1s infinite}@keyframes pl{50%{opacity:.2}}\n#cont{margin-bottom:10px}#cont .file{margin-top:6px}\n.gm{max-width:420px;padding-top:7vh}.hero{text-align:center;margin-bottom:18px}.hero h1{font-size:24px;margin-top:6px}.logo.big{width:68px;height:68px;border-radius:22px;margin:0 auto 12px;box-shadow:0 14px 44px rgba(99,102,241,.5)}.logo.big .i{width:34px;height:34px}.or{display:flex;align-items:center;gap:10px;color:var(--mut);font-size:12.5px;margin:16px 0}.or:before,.or:after{content:\"\";flex:1;height:1px;background:var(--bd)}.ic{position:relative;display:block;margin:0}.ic .i{position:absolute;right:13px;top:50%;transform:translateY(-50%);color:var(--mut)}.ic input{padding-right:42px}#gbtn{display:flex;justify-content:center;min-height:44px}\n[hidden]{display:none!important}\n\u003c/style>\u003c/head>\u003cbody>\n\u003csvg width=\"0\" height=\"0\" style=\"position:absolute\">\u003cdefs>\n\u003csymbol id=\"bot\" viewBox=\"0 0 24 24\">\u003crect x=\"4\" y=\"8\" width=\"16\" height=\"12\" rx=\"3\"/>\u003cpath d=\"M12 8V4M9 14h.01M15 14h.01\"/>\u003c/symbol>\n\u003csymbol id=\"file\" viewBox=\"0 0 24 24\">\u003cpath d=\"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z\"/>\u003cpath d=\"M14 3v5h5\"/>\u003c/symbol>\n\u003csymbol id=\"chat\" viewBox=\"0 0 24 24\">\u003cpath d=\"M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z\"/>\u003c/symbol>\n\u003csymbol id=\"spark\" viewBox=\"0 0 24 24\">\u003cpath d=\"M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z\"/>\u003cpath d=\"M19 17v4M17 19h4\"/>\u003c/symbol>\n\u003csymbol id=\"play\" viewBox=\"0 0 24 24\">\u003cpath d=\"M7 4l13 8-13 8z\"/>\u003c/symbol>\n\u003csymbol id=\"key\" viewBox=\"0 0 24 24\">\u003ccircle cx=\"8\" cy=\"15\" r=\"4\"/>\u003cpath d=\"M11 12l9-9M16 7l3 3\"/>\u003c/symbol>\n\u003csymbol id=\"plus\" viewBox=\"0 0 24 24\">\u003cpath d=\"M12 5v14M5 12h14\"/>\u003c/symbol>\n\u003csymbol id=\"trash\" viewBox=\"0 0 24 24\">\u003cpath d=\"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3\"/>\u003c/symbol>\n\u003csymbol id=\"edit\" viewBox=\"0 0 24 24\">\u003cpath d=\"M4 20h4L19 9l-4-4L4 16z\"/>\u003c/symbol>\n\u003csymbol id=\"search\" viewBox=\"0 0 24 24\">\u003ccircle cx=\"11\" cy=\"11\" r=\"7\"/>\u003cpath d=\"M20 20l-4-4\"/>\u003c/symbol>\n\u003csymbol id=\"check\" viewBox=\"0 0 24 24\">\u003cpath d=\"M5 12l5 5 9-10\"/>\u003c/symbol>\n\u003csymbol id=\"x\" viewBox=\"0 0 24 24\">\u003cpath d=\"M6 6l12 12M18 6L6 18\"/>\u003c/symbol>\n\u003csymbol id=\"home\" viewBox=\"0 0 24 24\">\u003cpath d=\"M4 11l8-7 8 7v9H4z\"/>\u003c/symbol>\n\u003csymbol id=\"gear\" viewBox=\"0 0 24 24\">\u003ccircle cx=\"12\" cy=\"12\" r=\"3\"/>\u003cpath d=\"M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2\"/>\u003c/symbol>\n\u003csymbol id=\"out\" viewBox=\"0 0 24 24\">\u003cpath d=\"M9 4H5v16h4M16 8l4 4-4 4M20 12H9\"/>\u003c/symbol>\n\u003csymbol id=\"send\" viewBox=\"0 0 24 24\">\u003cpath d=\"M4 12l16-8-6 16-3-7z\"/>\u003c/symbol>\n\u003csymbol id=\"back\" viewBox=\"0 0 24 24\">\u003cpath d=\"M9 5l7 7-7 7\"/>\u003c/symbol>\n\u003csymbol id=\"mail\" viewBox=\"0 0 24 24\">\u003crect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"3\"/>\u003cpath d=\"M4 7l8 6 8-6\"/>\u003c/symbol>\n\u003csymbol id=\"lock\" viewBox=\"0 0 24 24\">\u003crect x=\"5\" y=\"11\" width=\"14\" height=\"9\" rx=\"3\"/>\u003cpath d=\"M8 11V8a4 4 0 0 1 8 0v3\"/>\u003c/symbol>\n\u003csymbol id=\"up\" viewBox=\"0 0 24 24\">\u003cpath d=\"M12 16V4M7 9l5-5 5 5M5 20h14\"/>\u003c/symbol>\n\u003c/defs>\u003c/svg>\n\u003cdiv id=\"toast\">\u003c/div>\n\u003cdiv id=\"warn\" class=\"note b\" hidden style=\"margin:16px\">التخزين غير مربوط: من إعدادات الـ Worker ← Bindings أضف KV باسم DB ثم حدّث الصفحة.\u003c/div>\n\u003cdiv id=\"gate\" hidden>\u003cmain class=\"gm\">\u003cdiv class=\"hero\">\u003cdiv class=\"logo big\">\u003csvg class=\"i\">\u003cuse href=\"#bot\"/>\u003c/svg>\u003c/div>\u003ch1>مركز البوتات\u003c/h1>\u003cp class=\"mut\">ابنِ بوت تيليجرام بالدردشة فقط\u003c/p>\u003c/div>\n\u003cdiv class=\"card\">\u003cdiv id=\"gbtn\">\u003c/div>\u003cbutton class=\"btn gh w\" id=\"gg\">\u003csvg width=\"18\" height=\"18\" viewBox=\"0 0 48 48\">\u003cpath fill=\"#EA4335\" d=\"M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z\"/>\u003cpath fill=\"#4285F4\" d=\"M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.5-4.1 7-10.2 7-17.6z\"/>\u003cpath fill=\"#FBBC05\" d=\"M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z\"/>\u003cpath fill=\"#34A853\" d=\"M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.8 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z\"/>\u003c/svg>المتابعة مع Google\u003c/button>\u003csmall id=\"gh\" style=\"display:block;text-align:center;margin-top:6px\" hidden>يحتاج إعداد GOOGLE_CLIENT_ID مرة واحدة\u003c/small>\n\u003cdiv class=\"or\">أو بالبريد\u003c/div>\n\u003clabel class=\"ic\">\u003csvg class=\"i\">\u003cuse href=\"#mail\"/>\u003c/svg>\u003cinput id=\"un\" type=\"email\" class=\"ltr\" placeholder=\"البريد الإلكتروني\" autocomplete=\"email\">\u003c/label>\n\u003clabel class=\"ic\" style=\"margin-top:8px\">\u003csvg class=\"i\">\u003cuse href=\"#lock\"/>\u003c/svg>\u003cinput id=\"pw\" type=\"password\" class=\"ltr\" placeholder=\"كلمة السر\" autocomplete=\"current-password\">\u003c/label>\n\u003cbutton class=\"btn w\" id=\"gb\" style=\"margin-top:12px\">متابعة\u003c/button>\u003csmall style=\"display:block;text-align:center;margin-top:8px\">ما عندك حساب؟ ينشأ تلقائياً بنفس الضغطة.\u003c/small>\u003c/div>\u003c/main>\u003c/div>\n\u003cdiv id=\"app\" hidden>\n\u003cheader>\u003cdiv class=\"hd\">\u003cdiv class=\"logo\">\u003csvg class=\"i\">\u003cuse href=\"#bot\"/>\u003c/svg>\u003c/div>\u003cdiv>\u003cb>مركز البوتات\u003c/b>\u003csmall id=\"who\">\u003c/small>\u003c/div>\u003cdiv class=\"sp\">\u003c/div>\u003cbutton class=\"btn gh sm\" id=\"lo\">\u003csvg class=\"i\">\u003cuse href=\"#out\"/>\u003c/svg>خروج\u003c/button>\u003c/div>\u003c/header>\n\u003cmain>\n\u003csection id=\"v-home\">\u003cdiv id=\"nokey\" class=\"note\" hidden>\u003csvg class=\"i\">\u003cuse href=\"#key\"/>\u003c/svg>\u003cspan class=\"sp\">لا يوجد ذكاء متاح: اربط Workers AI باسم AI أو أضف مفتاحاً اختيارياً.\u003c/span>\u003cbutton class=\"btn sm\" id=\"gk\">الإعدادات\u003c/button>\u003c/div>\n \u003cdiv class=\"row\" style=\"margin-bottom:12px\">\u003ch2 class=\"sp\">بوتاتي\u003c/h2>\u003cbutton class=\"btn\" id=\"nw\">\u003csvg class=\"i\">\u003cuse href=\"#plus\"/>\u003c/svg>بوت جديد\u003c/button>\u003c/div>\u003cdiv id=\"list\">\u003c/div>\u003c/section>\n\u003csection id=\"v-chat\" hidden>\u003cdiv class=\"cv\">\u003cdiv class=\"ct\">\u003cbutton class=\"btn gh sm\" id=\"bk\">\u003csvg class=\"i\">\u003cuse href=\"#back\"/>\u003c/svg>\u003c/button>\u003cdiv id=\"av\">\u003c/div>\u003cdiv class=\"sp\">\u003cb id=\"cn\">\u003c/b>\u003csmall id=\"cs2\">\u003c/small>\u003c/div>\u003cbutton class=\"btn gh sm\" id=\"tg2\">المحتوى\u003c/button>\u003cbutton class=\"btn ok sm\" id=\"pb\">\u003csvg class=\"i\">\u003cuse href=\"#up\"/>\u003c/svg>نشر\u003c/button>\u003cbutton class=\"btn rd sm\" id=\"dl\" hidden>\u003csvg class=\"i\">\u003cuse href=\"#trash\"/>\u003c/svg>\u003c/button>\u003c/div>\n \u003cdiv id=\"cont\" class=\"card\" hidden>\u003c/div>\u003cdiv class=\"msgs\" id=\"msgs\">\u003c/div>\u003cdiv class=\"busy\" id=\"busy\" hidden>الوكيل يعمل…\u003c/div>\n \u003cdiv class=\"cmp\">\u003ctextarea id=\"ci\" rows=\"1\" placeholder=\"اكتب طلبك أو الصق توكن البوت…\">\u003c/textarea>\u003cbutton class=\"btn\" id=\"cs\">\u003csvg class=\"i\">\u003cuse href=\"#send\"/>\u003c/svg>\u003c/button>\u003c/div>\u003c/div>\u003c/section>\n\u003csection id=\"v-set\" hidden>\u003cdiv class=\"card\">\u003ch2>مفتاح الذكاء\u003c/h2>\u003cp class=\"mut\">اختياري. الصق أي مفتاح (Gemini، OpenAI، Claude، Groq، OpenRouter…) واضغط موافق — يتعرف على نوعه ويختار الموديل لحاله. بدونه يشتغل كل شي بذكاء Cloudflare المجاني.\u003c/p>\n\u003clabel class=\"ic\" style=\"margin-top:12px\">\u003csvg class=\"i\">\u003cuse href=\"#key\"/>\u003c/svg>\u003cinput id=\"k-key\" class=\"ltr\" type=\"password\" placeholder=\"الصق المفتاح هنا\">\u003c/label>\n\u003cselect id=\"k-p\" hidden>\u003coption value=\"\">اختر المزود\u003c/option>\u003coption>gemini\u003c/option>\u003coption>openai\u003c/option>\u003coption>anthropic\u003c/option>\u003coption>groq\u003c/option>\u003coption>openrouter\u003c/option>\u003coption>deepseek\u003c/option>\u003coption>mistral\u003c/option>\u003coption>xai\u003c/option>\u003c/select>\n\u003cdiv class=\"row\" style=\"margin-top:14px\">\u003cbutton class=\"btn ok sp\" id=\"ks\">\u003csvg class=\"i\">\u003cuse href=\"#check\"/>\u003c/svg>موافق\u003c/button>\u003cbutton class=\"btn rd\" id=\"kc\">\u003csvg class=\"i\">\u003cuse href=\"#trash\"/>\u003c/svg>\u003c/button>\u003c/div>\u003cdiv id=\"kst\" class=\"note\" style=\"margin-top:14px\">\u003c/div>\u003c/div>\u003c/section>\n\u003c/main>\n\u003cnav>\u003cbutton class=\"on\" data-v=\"home\">\u003csvg class=\"i\">\u003cuse href=\"#home\"/>\u003c/svg>بوتاتي\u003c/button>\u003cbutton data-v=\"set\">\u003csvg class=\"i\">\u003cuse href=\"#gear\"/>\u003c/svg>الإعدادات\u003c/button>\u003c/nav>\n\u003c/div>\n\u003cscript>\nconst $=s=>document.querySelector(s),I=n=>`\u003csvg class=\"i\">\u003cuse href=\"#${n}\"/>\u003c/svg>`,esc=s=>String(s==null?\"\":s).replace(/[&\u003c>\"]/g,c=>({\"&\":\"&amp;\",\"\u003c\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\"}[c]));\nlet T=localStorage.getItem(\"t\")||\"\",U=localStorage.getItem(\"u\")||\"\",D=null,S={},busy=0,reg=0,CH=[];\nconst TK=/\\d{6,}:[\\w-]{30,}/g;\nfunction toast(m,bad){const t=$(\"#toast\");t.textContent=m;t.style.display=\"block\";t.style.borderColor=bad?\"#ef4444\":\"#22c55e\";clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display=\"none\",4200)}\nasync function api(p,b){const r=await fetch(\"/api/\"+p,{method:\"POST\",headers:{\"content-type\":\"application/json\",\"X-T\":T},body:JSON.stringify(b||{})});const j=await r.json().catch(()=>({}));\n if(j.auth===false){T=\"\";localStorage.removeItem(\"t\");boot();throw new Error(\"سجّل الدخول\")}if(!j.ok)throw new Error(j.error||\"خطأ\");return j}\nasync function run(btn,fn){if(busy)return;busy=1;btn&&(btn.disabled=true);try{await fn()}catch(e){toast(e.message,1)}busy=0;btn&&(btn.disabled=false)}\nasync function boot(){S=await (await fetch(\"/api/state\",{method:\"POST\",body:\"{}\"})).json();$(\"#warn\").hidden=S.kv!==false;if(S.kv===false)return;\n if(T){try{const c=await api(\"cfg\");S.hasKey=c.hasKey;$(\"#gate\").hidden=true;$(\"#app\").hidden=false;$(\"#who\").textContent=U;load();keyst(c);return}catch(e){}}\n $(\"#app\").hidden=true;$(\"#gate\").hidden=false;gsi()}\nasync function enter(j){T=j.t;U=j.u;localStorage.setItem(\"t\",T);localStorage.setItem(\"u\",U);$(\"#pw\").value=\"\";boot()}\n$(\"#gb\").onclick=()=>run($(\"#gb\"),async()=>enter(await api(\"auth\",{user:$(\"#un\").value,pw:$(\"#pw\").value})));\n$(\"#pw\").onkeydown=e=>e.key===\"Enter\"&&$(\"#gb\").click();\n$(\"#gg\").onclick=()=>{$(\"#gh\").hidden=false};\nfunction gsi(){if(!S.gid||gsi.d)return;gsi.d=1;$(\"#gg\").hidden=true;const s=document.createElement(\"script\");s.src=\"https://accounts.google.com/gsi/client\";s.onload=()=>{google.accounts.id.initialize({client_id:S.gid,callback:r=>run(null,async()=>enter(await api(\"google\",{cred:r.credential})))});google.accounts.id.renderButton($(\"#gbtn\"),{theme:\"filled_black\",size:\"large\",width:340,text:\"continue_with\",locale:\"ar\"})};document.head.append(s)}\n$(\"#lo\").onclick=()=>{T=\"\";localStorage.removeItem(\"t\");boot()};\nfunction view(v){document.querySelectorAll(\"nav button\").forEach(b=>b.classList.toggle(\"on\",b.dataset.v===v));$(\"#v-home\").hidden=v!==\"home\";$(\"#v-set\").hidden=v!==\"set\";$(\"#v-chat\").hidden=true;$(\"nav\").hidden=false}\ndocument.querySelectorAll(\"nav button\").forEach(b=>b.onclick=()=>view(b.dataset.v));$(\"#gk\").onclick=()=>view(\"set\");\nasync function load(){const {bots}=await api(\"bots\");S.bots=bots;$(\"#nokey\").hidden=S.hasKey||S.ai;\n $(\"#list\").innerHTML=bots.map(b=>`\u003cdiv class=\"card bot\">${b.photo?`\u003cimg class=\"av\" src=\"${b.photo}\">`:`\u003cdiv class=\"av\">${I(\"bot\")}\u003c/div>`}\u003cdiv class=\"sp\">\u003ch2>${esc(b.name)}\u003c/h2>\u003csmall class=\"ltr\" style=\"display:block;text-align:right\">@${esc(b.username)}\u003c/small>\u003cdiv class=\"row\" style=\"margin-top:6px\">\u003cspan class=\"badge g\">${I(\"check\")}يعمل\u003c/span>\u003cspan class=\"badge\">${b.files.length} ملف\u003c/span>\u003cspan class=\"badge\">${b.rules.length} رد\u003c/span>\u003c/div>\u003c/div>\u003cbutton class=\"btn gh sm\" data-e=\"${b.id}\">${I(\"chat\")}فتح\u003c/button>\u003c/div>`).join(\"\")||`\u003cdiv class=\"card mut\" style=\"text-align:center;padding:30px\">لا توجد بوتات بعد. اضغط «بوت جديد» وكلّم الوكيل.\u003c/div>`;\n document.querySelectorAll(\"[data-e]\").forEach(x=>x.onclick=()=>openChat(S.bots.find(b=>b.id===x.dataset.e)))}\n$(\"#nw\").onclick=()=>openChat();\n/* ---------- الدردشة مع الوكيل ---------- */\nconst LB={link_bot:\"ربط البوت\",set_start:\"رسالة الترحيب\",set_prompt:\"تعليمات الذكاء\",set_fallback:\"الرد الاحتياطي\",set_options:\"الإعدادات\",write_file:\"كتابة ملف\",edit_file:\"تعديل ملف\",delete_file:\"حذف ملف\",read_file:\"قراءة ملف\",add_rule:\"إضافة رد\",remove_rule:\"حذف رد\",check_file:\"فحص ملف\",test_bot:\"تجربة البوت\",publish:\"نشر البوت\",error:\"خطأ\"};\nconst GREET=\"أهلاً! أنا مهندس البوت. الصق توكن بوتك من @BotFather هنا في الدردشة، وقل لي شنو تريد البوت يسوي — وأنا أبنيه وأجرّبه وأنشره فعلياً.\";\nconst ck=()=>\"c:\"+(D.id||\"new\");\nfunction openChat(d){D=Object.assign({id:\"\",name:\"\",start:\"\",prompt:\"\",fallback:\"\",photo:\"\",username:\"\",ai:true,tools:[],rules:[],files:[],botToken:\"\",found:null},d||{});\n try{CH=JSON.parse(localStorage.getItem(ck())||\"[]\")}catch(e){CH=[]}if(!CH.length)CH=[{r:\"a\",c:GREET}];\n $(\"#v-home\").hidden=true;$(\"#v-set\").hidden=true;$(\"nav\").hidden=true;$(\"#v-chat\").hidden=false;$(\"#cont\").hidden=true;$(\"#msgs\").innerHTML=\"\";CH.forEach(show);top2()}\nfunction top2(){$(\"#av\").innerHTML=D.photo?`\u003cimg class=\"av\" src=\"${D.photo}\">`:`\u003cdiv class=\"av\">${I(\"bot\")}\u003c/div>`;$(\"#cn\").textContent=D.name||\"بوت جديد\";\n $(\"#cs2\").textContent=(D.username?\"@\"+D.username+\" · \":\"\")+(D.id?\"منشور\":D.botToken?\"مربوط، غير منشور\":\"غير مربوط\");$(\"#dl\").hidden=!D.id;\n $(\"#cont\").innerHTML=`\u003cb>الملفات (${D.files.length})\u003c/b>`+(D.files.map(f=>`\u003cdiv class=\"file\">\u003cdiv class=\"row\">\u003cb class=\"sp ltr\">${esc(f.name)}\u003c/b>${f.ok===true?`\u003cspan class=\"badge g\">${I(\"check\")}موافق\u003c/span>`:f.ok===false?`\u003cspan class=\"badge b\">${I(\"x\")}غير صحيح\u003c/span>`:`\u003cspan class=\"badge\">لم يُفحص\u003c/span>`}\u003c/div>${f.summary?`\u003csmall>${esc(f.summary)}\u003c/small>`:\"\"}${(f.issues||[]).map(x=>`\u003csmall style=\"color:var(--bad)\">• ${esc(x)}\u003c/small>`).join(\"\")}\u003c/div>`).join(\"\")||`\u003csmall style=\"display:block\">لا توجد ملفات\u003c/small>`)+`\u003cdiv style=\"margin-top:12px\">\u003cb>الردود (${D.rules.length})\u003c/b>\u003c/div>`+(D.rules.slice(0,12).map(r=>`\u003csmall class=\"ltr\" style=\"display:block;text-align:right\">«${esc(r.k)}» ← ${esc(r.r.slice(0,60))}\u003c/small>`).join(\"\")||`\u003csmall style=\"display:block\">لا توجد ردود\u003c/small>`)}\nfunction show(m){const e=document.createElement(\"div\");\n if(m.r===\"x\"){e.className=\"act \"+(m.ok?\"ok\":\"bad\");e.innerHTML=`${I(m.ok?\"check\":\"x\")}\u003cdiv>\u003cb>${esc(LB[m.tool]||m.tool||\"\")}${m.name?` · \u003cspan class=\"ltr\">${esc(m.name)}\u003c/span>`:\"\"}\u003c/b>${m.res?`\u003csmall>${esc(m.res)}\u003c/small>`:\"\"}\u003c/div>`}\n else{e.className=\"m \"+(m.r===\"u\"?\"u\":\"a\");e.textContent=m.c}$(\"#msgs\").append(e);$(\"#msgs\").scrollTop=1e9}\nfunction push(m){CH.push(m);show(m);try{localStorage.setItem(ck(),JSON.stringify(CH.slice(-60)))}catch(e){}}\nfunction ev(e){if(e.t===\"say\")push({r:\"a\",c:e.text});else if(e.t===\"act\")push({r:\"x\",tool:e.tool,name:e.name,ok:e.ok,res:e.res});\n else if(e.t===\"err\")push({r:\"x\",tool:\"error\",ok:false,res:e.text});\n else if(e.t===\"state\"){const had=D.id;Object.assign(D,e.bot);if(D.id&&!had){localStorage.setItem(\"c:\"+D.id,JSON.stringify(CH.slice(-60)));localStorage.removeItem(\"c:new\");load()}top2()}}\nasync function send(){const t=$(\"#ci\").value.trim();if(!t||busy)return;$(\"#ci\").value=\"\";push({r:\"u\",c:t.replace(TK,\"•••• (توكن)\")});\n const msgs=CH.filter(m=>m.r!==\"x\").map(m=>({role:m.r===\"u\"?\"user\":\"assistant\",content:m.c}));msgs[msgs.length-1].content=t;\n busy=1;$(\"#cs\").disabled=true;$(\"#busy\").hidden=false;\n try{const r=await fetch(\"/api/agent\",{method:\"POST\",headers:{\"content-type\":\"application/json\",\"X-T\":T},body:JSON.stringify({bot:D,msgs:msgs.slice(-14)})});\n  if((r.headers.get(\"content-type\")||\"\").includes(\"json\")){const j=await r.json();if(j.auth===false){T=\"\";boot();return}throw new Error(j.error||\"خطأ\")}\n  const rd=r.body.getReader(),dec=new TextDecoder();let buf=\"\";\n  for(;;){const {done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;while((i=buf.indexOf(\"\\n\"))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);if(l)try{ev(JSON.parse(l))}catch(e){}}}\n }catch(e){push({r:\"x\",tool:\"error\",ok:false,res:e.message})}\n busy=0;$(\"#cs\").disabled=false;$(\"#busy\").hidden=true}\n$(\"#cs\").onclick=send;$(\"#ci\").onkeydown=e=>{if(e.key===\"Enter\"&&!e.shiftKey){e.preventDefault();send()}};\n$(\"#bk\").onclick=()=>{view(\"home\");load()};$(\"#tg2\").onclick=()=>{$(\"#cont\").hidden=!$(\"#cont\").hidden};\n$(\"#pb\").onclick=()=>run($(\"#pb\"),async()=>{const j=await api(\"bot/save\",{...D,found:undefined});const had=D.id;D.id=j.id;D.username=j.username;if(!had){localStorage.setItem(\"c:\"+D.id,JSON.stringify(CH.slice(-60)));localStorage.removeItem(\"c:new\")}top2();toast(\"تم النشر — @\"+j.username)});\n$(\"#dl\").onclick=()=>confirm(\"حذف هذا البوت نهائياً؟\")&&run($(\"#dl\"),async()=>{await api(\"bot/del\",{id:D.id});localStorage.removeItem(\"c:\"+D.id);view(\"home\");load()});\nfunction keyst(c){$(\"#kst\").className=\"note\"+(c.hasKey?\" g\":\"\");$(\"#kst\").innerHTML=c.hasKey?`${I(\"check\")}المفتاح محفوظ — ${esc(c.provider)} · ${esc(c.model||\"\")}`:`${I(\"check\")}بدون مفتاح — يستخدم ذكاء Cloudflare المجاني`}\n$(\"#ks\").onclick=()=>run($(\"#ks\"),async()=>{try{const j=await api(\"cfg/set\",{key:$(\"#k-key\").value,provider:$(\"#k-p\").value});$(\"#k-key\").value=\"\";S.hasKey=true;keyst({hasKey:true,provider:j.provider,model:j.model});toast(j.warn?\"تم حفظ المفتاح، لكن: \"+j.warn:\"تم ✓ — \"+j.provider,!!j.warn)}catch(e){if(/اختر/.test(e.message))$(\"#k-p\").hidden=false;throw e}});\n$(\"#kc\").onclick=()=>run($(\"#kc\"),async()=>{await api(\"cfg/set\",{key:\"\"});S.hasKey=false;keyst({hasKey:false})});\nboot();\n\u003c/script>\u003c/body>\u003c/html>\n";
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
const txt = r => { r = r || {}; const t = r.response ?? (r.result && r.result.response) ?? (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content); return typeof t === "string" ? t.trim() : ""; };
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
  if (old && old.owner !== uid) throw new Error("هذا البوت مربوط بحساب آخر");
  const bot = Object.assign({id, token, owner: uid, username: me.result.username, secret: (old && old.secret) || rnd(16)}, clean(b));
  if (!bot.name) bot.name = me.result.first_name;
  await kput(env, "bot:" + id, bot);
  const ids = (await kget(env, "ids:" + uid)) || []; if (!ids.includes(id)) await kput(env, "ids:" + uid, [...ids, id]);
  const w = await tg(token, "setWebhook", {url: origin + "/hook/" + id, secret_token: bot.secret, drop_pending_updates: true, allowed_updates: ["message"]});
  if (!w.ok) throw new Error("ربط تيليجرام: " + w.description);
  return {id, username: bot.username};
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
const norm = b => { const c = clean(b); c.files = (b.files || []).slice(0, 12).map((f, i) => Object.assign(c.files[i], {ok: f.ok, issues: (f.issues || []).slice(0, 5).map(String)}));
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
    let f = st.files.find(x => x.name === n); if (!f) { if (st.files.length >= 12) throw new Error("حد الملفات 12"); f = {name: n}; st.files.push(f); }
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
  for (const m of ms) m.content = m.content.replace(new RegExp(TK, "g"), "[توكن]");
  for (let step = 0; step < 8; step++) {
    const sys = SYS + "\n\nالحالة الحالية:\n" + JSON.stringify(brief(st)); let j = null;
    for (let k = 0; k < 3 && !j; k++) { const raw = await ai(env, cfg, [{role: "system", content: sys}, ...ms], 3500);
      try { j = jparse(raw); } catch (e) { ms.push({role: "assistant", content: raw.slice(0, 500)}, {role: "user", content: "ردك ليس JSON صحيحاً. أرجع كائن JSON واحداً فقط."}); } }
    if (!j) { emit({t: "err", text: "الذكاء أرجع صيغة غير صالحة، أعد المحاولة"}); return; }
    if (j.say) emit({t: "say", text: String(j.say)});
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
      if (r === "state") return J({ok: true, kv: true, ai: !!env.AI, gid: env.GOOGLE_CLIENT_ID || ""});
      if (r === "auth") {
        const em = String(b.user || "").trim().toLowerCase(), pwd = String(b.pw || "");
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) throw new Error("اكتب بريداً إلكترونياً صحيحاً");
        let acc = await kget(env, "u:" + em);
        if (!acc) { if (pwd.length < 6) throw new Error("كلمة السر 6 أحرف على الأقل"); acc = {id: rnd(8), h: await sha(em + pwd)}; await kput(env, "u:" + em, acc); }
        else if (acc.h !== await sha(em + pwd)) throw new Error("كلمة السر غلط");
        return J({ok: true, t: await mint(env, acc.id), u: em});
      }
      if (r === "google") {
        if (!env.GOOGLE_CLIENT_ID) throw new Error("تسجيل Google غير مفعّل");
        const g = await (await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(String(b.cred || "")))).json().catch(() => ({}));
        if (g.aud !== env.GOOGLE_CLIENT_ID || g.email_verified !== "true" || !g.email || +g.exp * 1000 < Date.now()) throw new Error("تعذّر التحقق من حساب Google");
        let acc = await kget(env, "g:" + g.email.toLowerCase()); if (!acc) { acc = {id: rnd(8)}; await kput(env, "g:" + g.email.toLowerCase(), acc); }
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
        case "bot/lookup": return J(Object.assign({ok: true}, await lookupBot(String(b.botToken || ""))));
        case "bots": {
          const ids = (await kget(env, "ids:" + uid)) || [], bots = [];
          for (const id of ids) { const x = await kget(env, "bot:" + id); if (x) { const {token, secret, ...o} = x; bots.push(o); } }
          return J({ok: true, bots});
        }
        case "bot/save": return J(Object.assign({ok: true}, await saveBot(env, uid, u.origin, b)));
        case "bot/del": {
          const x = await kget(env, "bot:" + b.id); if (!x || x.owner !== uid) throw new Error("غير موجود");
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
