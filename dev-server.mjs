// Offline stand-in for Netlify, so you can play the game locally without deploying.
// Serves public/ and emulates /api/room with an in-memory store (rooms vanish on restart).
//   node dev-server.mjs      then open http://localhost:8899
//
// This mirrors netlify/functions/room.mjs. If you ever change that file, change this
// one too - or just use `npx netlify-cli dev`, which runs the real function.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = 8899;
const rooms = new Map();
const KEY = /^[a-z]+:[A-Z0-9]{4}$/;
const send = (res, body, status = 200) => {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/api/room') {
    if (req.method === 'GET') {
      const key = url.searchParams.get('key') || '';
      if (!KEY.test(key)) return send(res, { error: 'bad_key' }, 400);
      const rec = rooms.get(key);
      return rec ? send(res, rec) : send(res, { error: 'not_found' }, 404);
    }
    if (req.method === 'POST') {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      let body; try { body = JSON.parse(raw); } catch { return send(res, { error: 'bad_body' }, 400); }
      const { key, v, state } = body || {};
      if (!KEY.test(key || '')) return send(res, { error: 'bad_key' }, 400);
      const cur = rooms.get(key);
      if (!cur && v !== 0) return send(res, { error: 'not_found' }, 404);
      if (cur && cur.v !== v) return send(res, { conflict: true, v: cur.v, state: cur.state }, 409);
      const next = { v: (cur ? cur.v : 0) + 1, state, at: Date.now() };
      rooms.set(key, next);
      return send(res, { v: next.v });
    }
    return send(res, { error: 'method_not_allowed' }, 405);
  }

  const file = path.join(process.cwd(), 'public', 'index.html');
  if (!fs.existsSync(file)) {
    res.writeHead(500, { 'content-type': 'text/plain' });
    return res.end('Run this from the project folder (the one containing public/).');
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(fs.readFileSync(file));
}).listen(PORT, () => {
  console.log('\n  The Water Cooler - local test server');
  console.log('  http://localhost:' + PORT);
  console.log('  Open it in a few tabs or windows to play as several people.');
  console.log('  Ctrl+C to stop. Rooms are wiped when you stop it.\n');
});
