const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const StandIns = require('../demo/stand-ins.js');
const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'src/Code.gs'), 'utf8');
const notes = fs.readFileSync(path.join(root, 'demo/sample-faq.txt'), 'utf8');
const ask = q => StandIns.ask(code, { notes, props: { GEMINI_API_KEY: 'demo', DOC_ID: 'demo' }, callGemini: (u, o) => StandIns.demoGemini(JSON.parse(o.payload)) }, q);

for (const [question, expected] of [
  ['Are you open on Sunday?', /Sunday hours: 9 am to 2 pm/],
  ['What time do you open?', /Opening hours/],
  ['Do you deliver?', /Home delivery/],
  ['Can I get a refund?', /within 7 days/],
  ['Can I pay by card?', /cash, cards and UPI/],
  ['Where can I park?', /two spaces/],
  ['Who won the cricket match?', /I don't know/]
]) test('demo answers: ' + question, () => assert.match(ask(question), expected));

test('npm start serves the app and answers a question', async t => {
  const env = { ...process.env, PORT: '0' };
  delete env.GEMINI_API_KEY;
  const app = spawn(process.execPath, [path.join(root, 'demo/server.js')], { env });
  t.after(() => app.kill());
  const base = await new Promise((resolve, reject) => {
    app.stdout.on('data', d => { const m = String(d).match(/http:\/\/localhost:\d+/); if (m) resolve(m[0]); });
    app.on('exit', () => reject(new Error('server stopped')));
  });
  assert.match(await (await fetch(base)).text(), /Google Doc chatbot demo/);
  assert.equal((await fetch(base + '/package.json')).status, 404);
  const post = type => fetch(base + '/ask', { method: 'POST', headers: { 'Content-Type': type }, body: JSON.stringify({ question: 'Open Sunday?', notes }) });
  assert.match((await (await post('application/json')).json()).answer, /9 am to 2 pm/);
  assert.equal((await post('text/plain')).status, 415);
});
