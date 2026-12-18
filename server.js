// Tavla Online: statik dosya sunucusu + oda eşleştirme (WebSocket).
// Odalar bellekte tutulur, sunucu yeniden başlarsa kaybolur.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ico': 'image/x-icon' };

const server = http.createServer((req, res) => {
  let u = '/';
  try { u = decodeURIComponent(req.url.split('?')[0]); } catch (e) {}
  if (u === '/' || u === '') u = '/index.html';
  const f = path.normalize(path.join(PUB, u));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Bulunamadi'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
});

const wss = new WebSocketServer({ server, maxPayload: 64 * 1024 });
const rooms = new Map();   // "rooms/ABCDE" -> { data, t }
const subs = new Map();    // yol -> Set(ws)
const PATH_OK = /^rooms\/[A-Z0-9]{5}$/;
const KEYS = new Set(['code', 'host', 'guest', 'status', 'created', 'st', 'cur', 'phase', 'rollN', 'moveN', 'dice', 'moves', 'by', 'winner']);

function clean(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  if (JSON.stringify(obj).length > 20000) return null;
  const out = {};
  for (const k of Object.keys(obj)) if (KEYS.has(k)) out[k] = obj[k];
  return out;
}
function broadcast(p) {
  const r = rooms.get(p);
  const msg = JSON.stringify({ t: 'snap', path: p, data: r ? r.data : null });
  for (const w of subs.get(p) || []) if (w.readyState === 1) w.send(msg);
}

wss.on('connection', (ws) => {
  ws.rl = { n: 0, t: Date.now() };
  ws.mine = new Set();
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (raw) => {
    const now = Date.now();
    if (now - ws.rl.t > 1000) ws.rl = { n: 0, t: now };
    if (++ws.rl.n > 20) return;
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    const reply = (o) => ws.readyState === 1 && ws.send(JSON.stringify(Object.assign({ id: m.id }, o)));
    const p = m.path;
    if (typeof p !== 'string' || !PATH_OK.test(p)) return reply({ err: { code: 'invalid_argument', message: 'Gecersiz oda kodu' } });
    const r = rooms.get(p);

    if (m.t === 'sub') {
      if (!subs.has(p)) subs.set(p, new Set());
      subs.get(p).add(ws); ws.mine.add(p);
      ws.send(JSON.stringify({ t: 'snap', path: p, data: r ? r.data : null }));
    } else if (m.t === 'unsub') {
      const s = subs.get(p); if (s) s.delete(ws); ws.mine.delete(p);
    } else if (m.t === 'get') {
      reply({ data: r ? r.data : null });
    } else if (m.t === 'set') {
      const data = clean(m.data);
      if (r) return reply({ err: { code: 'forbidden', message: 'Bu kod kullanimda, tekrar dene' } });
      if (!data || data.host !== m.cid) return reply({ err: { code: 'invalid_argument', message: 'Gecersiz istek' } });
      rooms.set(p, { data, t: now });
      reply({}); broadcast(p);
    } else if (m.t === 'update') {
      if (!r) return reply({ err: { code: 'not_found', message: 'Oda bulunamadi' } });
      const patch = clean(m.data);
      const d = r.data;
      const member = m.cid === d.host || m.cid === d.guest;
      const claiming = !d.guest && patch && patch.guest === m.cid;
      if (!patch || !(member || claiming)) return reply({ err: { code: 'forbidden', message: 'Bu odada degilsin' } });
      Object.assign(d, patch); r.t = now;
      reply({}); broadcast(p);
    } else if (m.t === 'delete') {
      if (r && m.cid === r.data.host) { rooms.delete(p); broadcast(p); }
      reply({});
    }
  });
  ws.on('close', () => { for (const p of ws.mine) { const s = subs.get(p); if (s) s.delete(ws); } });
});

// Bağlantıları canlı tut (barındırma servisleri boşta kalan bağlantıyı keser)
setInterval(() => {
  wss.clients.forEach((w) => { if (!w.isAlive) return w.terminate(); w.isAlive = false; w.ping(); });
}, 25000);
// 6 saat hareketsiz odaları sil
setInterval(() => {
  const now = Date.now();
  for (const [p, r] of rooms) if (now - r.t > 6 * 3600 * 1000) { rooms.delete(p); broadcast(p); }
}, 10 * 60 * 1000);

server.listen(PORT, () => console.log('Tavla sunucusu hazir: http://localhost:' + PORT));
