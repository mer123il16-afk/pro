import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {spawn, spawnSync} from 'node:child_process';
import worker from './worker.js';
const PORT = process.env.PORT || 7860, F = process.env.DATA || './data.json';
let M = {}; try { M = JSON.parse(fs.readFileSync(F, 'utf8')); } catch {}
const save = () => { try { fs.writeFileSync(F, JSON.stringify(M)); } catch {} };
const DB = {get: async k => M[k] ?? null, put: async (k, v) => { M[k] = v; save(); }, delete: async k => { delete M[k]; save(); }};

/* ---------- تشغيل بايثون الفعلي (يُمرَّر للـ Worker باسم env.PY) ---------- */
const ROOT = path.resolve(process.env.PYROOT || '/tmp/pybots'), VENV = path.join(ROOT, 'venv');
const sysPy = ['python3', 'python'].find(c => spawnSync(c, ['--version']).status === 0);
let PYX = sysPy, PIPX = [];   // مفسّر التشغيل + خيارات pip الإضافية
if (sysPy) {
  fs.mkdirSync(ROOT, {recursive: true});
  const vp = path.join(VENV, 'bin', 'python');
  if (!fs.existsSync(vp)) spawnSync(sysPy, ['-m', 'venv', VENV], {timeout: 120000});
  if (fs.existsSync(vp)) PYX = vp; else PIPX = ['--user', '--break-system-packages']; // بدون venv: تثبيت بحساب المستخدم
}
const procs = new Map(); // id -> {p, logs, stop, tries}
const dirOf = id => path.join(ROOT, 'bots', String(id).replace(/\D/g, ''));
const safe = n => { const p = path.posix.normalize(String(n).replace(/\\/g, '/')); return p.startsWith('..') || path.isAbsolute(p) || !p || p === '.' ? null : p; };
function writeFiles(id, files, wipe) {
  const d = dirOf(id); if (wipe) fs.rmSync(d, {recursive: true, force: true}); fs.mkdirSync(d, {recursive: true});
  for (const f of files || []) { const n = safe(f.name); if (!n) continue; const fp = path.join(d, n); if (!fp.startsWith(d + path.sep)) continue; fs.mkdirSync(path.dirname(fp), {recursive: true}); fs.writeFileSync(fp, String(f.text || '')); }
  return d;
}
const tail = (a, n = 4000) => a.join('\n').slice(-n);
const PY = {
  async compile(id, files) {
    const d = writeFiles(id, files, true), errors = [];
    for (const f of (files || []).filter(f => /\.py$/i.test(f.name))) {
      const n = safe(f.name); if (!n) continue;
      const r = spawnSync(PYX, ['-I', '-c', 'import sys;compile(open(sys.argv[1],encoding="utf-8").read(),sys.argv[1],"exec")', n], {cwd: d, encoding: 'utf8', timeout: 20000});
      if (r.status !== 0) { const m = String(r.stderr || '').trim().split('\n'); errors.push(n + ': ' + m.slice(-3).join(' | ')); }
    }
    return {ok: !errors.length, errors};
  },
  async install(id, pkgs) {
    if (!pkgs || !pkgs.length) return {ok: true, log: ''};
    return new Promise(res => {
      const out = [], p = spawn(PYX, ['-m', 'pip', 'install', '--disable-pip-version-check', '--no-input', '-q', ...PIPX, ...pkgs], {cwd: ROOT, env: cleanEnv({})});
      const add = b => out.push(...String(b).split('\n').filter(Boolean)), t = setTimeout(() => p.kill('SIGKILL'), 600000);
      p.stdout.on('data', add); p.stderr.on('data', add);
      p.on('error', e => { clearTimeout(t); res({ok: false, log: String(e)}); });
      p.on('close', c => { clearTimeout(t); res({ok: c === 0, log: tail(out, 1500)}); });
    });
  },
  async start(id, o) {
    await PY.stop(id, true);
    const d = writeFiles(id, o.files, true), main = safe(o.main); if (!main) return {running: false, logs: 'اسم الملف الرئيسي غير صالح'};
    // ربط ذكي للتوكن: لو الملف فيه مكان فارغ/نموذجي للتوكن نحقن التوكن الحقيقي من البيئة (بدون تعديل ملفك المحفوظ)
    try { const fp = path.join(d, main); let s = fs.readFileSync(fp, 'utf8');
      s = s.replace(/^(\s*\w*(?:TOKEN|token)\w*\s*=\s*)(["'])(?:|YOUR[\w\s\-]*|TOKEN[\w\s\-]*|<[^>\n]*>|[Pp]ut[\w\s\-]*|[Hh]ere[\w\s\-]*)\2/gm, '$1__import__("os").environ["BOT_TOKEN"]');
      fs.writeFileSync(fp, s); } catch {}
    const rec = {p: null, logs: [], stop: false, tries: 0, o: {main, token: o.token, files: o.files}};
    procs.set(String(id), rec); launch(id, rec);
    await new Promise(r => setTimeout(r, 5000)); // نتأكد إنه ما انهار فوراً
    return {running: !!(rec.p && rec.p.exitCode === null && !rec.p.killed), logs: tail(rec.logs)};
  },
  async stop(id, quiet) { const r = procs.get(String(id)); if (!r) return; r.stop = true; try { r.p && r.p.kill('SIGKILL'); } catch {} if (!quiet) procs.delete(String(id)); },
  async status(id) { const r = procs.get(String(id)); return {running: !!(r && r.p && r.p.exitCode === null), logs: r ? tail(r.logs) : ''}; }
};
function cleanEnv(extra) { // لا نمرر أسرار الخادم للكود المرفوع
  return Object.assign({PATH: (PYX.includes('venv') ? path.dirname(PYX) + path.delimiter : '') + (process.env.PATH || ''), HOME: ROOT, LANG: 'C.UTF-8', PYTHONUNBUFFERED: '1', PYTHONIOENCODING: 'utf-8', PIP_NO_CACHE_DIR: '1'}, extra);
}
function launch(id, rec) {
  const d = dirOf(id), t = rec.o.token, started = Date.now();
  const p = spawn(PYX, ['-u', rec.o.main], {cwd: d, env: cleanEnv({PYTHONPATH: d, BOT_TOKEN: t, TOKEN: t, TELEGRAM_TOKEN: t, TELEGRAM_BOT_TOKEN: t, API_TOKEN: t, BOT_API_TOKEN: t})});
  rec.p = p; const add = b => { rec.logs.push(...String(b).split('\n').filter(Boolean)); if (rec.logs.length > 300) rec.logs.splice(0, rec.logs.length - 300); };
  p.stdout.on('data', add); p.stderr.on('data', add);
  p.on('error', e => add('خطأ تشغيل: ' + e));
  p.on('close', c => { add('— انتهت العملية (code ' + c + ')');
    if (!rec.stop && Date.now() - started > 15000 && rec.tries++ < 20) setTimeout(() => { if (!rec.stop) { add('— إعادة تشغيل تلقائية'); launch(id, rec); } }, 3000); });
}
// بعد إعادة تشغيل الخادم: أعد تشغيل البوتات التي كانت شغّالة
async function resume() {
  for (const k of Object.keys(M).filter(k => k.startsWith('bot:'))) {
    let b; try { b = JSON.parse(M[k]); } catch { continue; }
    if (!b || !b.py || !b.py.on) continue;
    try { writeFiles(b.id, b.files, true); await PY.install(b.id, b.py.pkgs); await PY.start(b.id, {main: b.py.main, token: b.token, files: b.files}); console.log('resumed', b.id); } catch (e) { console.log('resume failed', b.id, String(e)); }
  }
}

http.createServer(async (req, res) => {
  try {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
    const out = await worker.fetch(new Request('https://' + host + req.url, {method: req.method, headers: req.headers, body}), {DB, GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID, PY: sysPy ? PY : undefined}, {waitUntil: p => p.catch(() => {})});
    res.writeHead(out.status, Object.fromEntries(out.headers));
    if (!out.body) return res.end();
    const rd = out.body.getReader();           // بث حقيقي (مهم لردود الوكيل المتدفقة)
    for (;;) { const {done, value} = await rd.read(); if (done) break; res.write(Buffer.from(value)); }
    res.end();
  } catch (e) { if (!res.headersSent) res.writeHead(500); res.end('error'); }
}).listen(PORT, '0.0.0.0', () => { console.log('up', PORT, sysPy ? 'python: ' + PYX : 'python: غير متوفر'); if (sysPy) resume(); });
