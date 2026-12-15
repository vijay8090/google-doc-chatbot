/**
 * Runs the sample app on your own computer: npm start
 * Set GEMINI_API_KEY to get real Gemini answers. Without it, the app runs in demo mode.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const StandIns = require('./stand-ins.js');

const root = path.join(__dirname, '..');
const key = process.env.GEMINI_API_KEY || '';
const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
const props = { GEMINI_API_KEY: key, DOC_ID: 'sample' };
if (process.env.MODEL) props.MODEL = process.env.MODEL;
if (process.env.DAILY_LIMIT) props.DAILY_LIMIT = process.env.DAILY_LIMIT;

const FILES = {
  '/demo/': ['demo/index.html', 'text/html'],
  '/demo/stand-ins.js': ['demo/stand-ins.js', 'text/javascript'],
  '/demo/sample-faq.txt': ['demo/sample-faq.txt', 'text/plain'],
  '/src/Code.gs': ['src/Code.gs', 'text/plain'],
  '/src/Index.html': ['src/Index.html', 'text/html']
};

// Apps Script's UrlFetchApp waits for the reply, so make the call in a child process and wait too.
const CALL = `let s='';process.stdin.on('data',d=>s+=d).on('end',async()=>{const{url,o}=JSON.parse(s);
  const r=await fetch(url,{method:o.method,headers:{...o.headers,'Content-Type':o.contentType},body:o.payload});
  process.stdout.write(JSON.stringify({status:r.status,body:await r.text()}))})`;
function callGemini(url, o) {
  const run = spawnSync(process.execPath, ['-e', CALL], { input: JSON.stringify({ url, o }), encoding: 'utf8', timeout: 60000 });
  if (run.status !== 0) throw new Error('Could not reach the Gemini API');
  return JSON.parse(run.stdout);
}

const server = http.createServer((req, res) => {
  const send = (status, type, body) => { res.writeHead(status, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(body); };
  const url = new URL(req.url, 'http://localhost').pathname;
  if (req.method === 'GET') {
    if (url === '/') { res.writeHead(302, { Location: '/demo/' }); return res.end(); }
    if (url === '/mode') return send(200, 'text/plain', key ? 'gemini' : 'demo');
    if (FILES[url]) return send(200, FILES[url][1], fs.readFileSync(path.join(root, FILES[url][0])));
    return send(404, 'text/plain', 'Not found');
  }
  if (req.method === 'POST' && url === '/ask') {
    // JSON only, so another website can't spend your quota through this server.
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return send(415, 'text/plain', 'JSON only');
    let body = '';
    req.on('data', d => { body += d; if (body.length > 300000) req.destroy(); });
    req.on('end', () => {
      try {
        const { question, notes } = JSON.parse(body);
        const answer = StandIns.ask(fs.readFileSync(path.join(root, 'src/Code.gs'), 'utf8'), {
          notes: String(notes || ''), props: key ? props : { ...props, GEMINI_API_KEY: 'demo' },
          sleep: ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms),
          callGemini: key ? callGemini : (u, o) => StandIns.demoGemini(JSON.parse(o.payload))
        }, question);
        send(200, 'application/json', JSON.stringify({ answer }));
      } catch (err) { send(400, 'text/plain', 'Bad request'); }
    });
    return;
  }
  send(405, 'text/plain', 'Not allowed');
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Google Doc chatbot: http://localhost:${server.address().port}`);
  console.log(key ? 'Gemini mode: using GEMINI_API_KEY.' : 'Demo mode: set GEMINI_API_KEY for real Gemini answers.');
});
