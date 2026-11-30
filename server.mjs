import http from 'node:http';
import fs from 'node:fs';
import worker from './worker.js';
const PORT = process.env.PORT || 7860, F = process.env.DATA || './data.json';
let M = {}; try { M = JSON.parse(fs.readFileSync(F, 'utf8')); } catch {}
const DB = {get: async k => M[k] ?? null, put: async (k, v) => { M[k] = v; fs.writeFileSync(F, JSON.stringify(M)); }, delete: async k => { delete M[k]; fs.writeFileSync(F, JSON.stringify(M)); }};
http.createServer(async (req, res) => {
  try {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
    const out = await worker.fetch(new Request('https://' + host + req.url, {method: req.method, headers: req.headers, body}), {DB}, {waitUntil: p => p.catch(() => {})});
    res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer()));
  } catch (e) { res.writeHead(500); res.end('error'); }
}).listen(PORT, '0.0.0.0', () => console.log('up', PORT));
