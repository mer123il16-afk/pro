import http from 'node:http';
import worker from './worker.js';
const PORT = process.env.PORT || 7860;
http.createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
    const r = new Request('http://localhost' + req.url, {method: req.method, headers: req.headers, body});
    const out = await worker.fetch(r, {}, {waitUntil() {}});
    res.writeHead(out.status, Object.fromEntries(out.headers));
    res.end(Buffer.from(await out.arrayBuffer()));
  } catch (e) { res.writeHead(500); res.end('error'); }
}).listen(PORT, '0.0.0.0', () => console.log('up', PORT));
