const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../src/Code.gs'), 'utf8');

function load({ props = {}, status = 200, statuses = [], body, doc = 'Sunday: 9 to 2', fetchThrows = false } = {}) {
  const store = { GEMINI_API_KEY: 'test-key', DOC_ID: 'doc1', ...props };
  const calls = { fetch: [] };
  const ctx = {
    console: { error() {}, warn() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => store[k] ?? null, setProperty: (k, v) => { store[k] = v; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: { formatDate: () => '2026-12-15', sleep() {} },
    Session: { getScriptTimeZone: () => 'Asia/Kolkata' },
    DocumentApp: { openById: () => ({ getBody: () => ({ getText: () => doc }) }) },
    UrlFetchApp: { fetch: (url, options) => {
      if (fetchThrows) throw new Error('network');
      calls.fetch.push({ url, options });
      const code = statuses.length ? statuses.shift() : status;
      return { getResponseCode: () => code, getContentText: () => body ?? JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Yes, 9 to 2.' }] } }] }) };
    } }
  };
  vm.runInNewContext(source, ctx);
  return { ask: ctx.ask, calls, store, setDoc: text => { doc = text; } };
}

test('answers from the Doc and keeps the key out of the URL', () => {
  const { ask, calls } = load();
  assert.equal(ask('Open Sunday?'), 'Yes, 9 to 2.');
  const { url, options } = calls.fetch[0];
  assert.match(url, /models\/gemini-3\.5-flash-lite:generateContent$/);
  assert.equal(options.headers['x-goog-api-key'], 'test-key');
  const sent = JSON.parse(options.payload);
  assert.match(sent.system_instruction.parts[0].text, /Sunday: 9 to 2/);
  assert.equal(sent.contents[0].parts[0].text, 'Open Sunday?');
});
test('an edit to the Doc shows up in the next question', () => {
  const { ask, calls, setDoc } = load({ doc: 'Sunday: 9 to 2' });
  ask('a'); setDoc('Sunday: 9 to 12'); ask('b');
  assert.match(JSON.parse(calls.fetch[1].options.payload).system_instruction.parts[0].text, /Sunday: 9 to 12/);
});
test('empty questions cost nothing', () => {
  const { ask, calls, store } = load();
  assert.equal(ask('   '), 'Please type a question.'); ask(null);
  assert.equal(calls.fetch.length, 0); assert.equal(store.USAGE, undefined);
});
test('long questions are cut to 500 characters', () => {
  const { ask, calls } = load(); ask('x'.repeat(5000));
  assert.equal(JSON.parse(calls.fetch[0].options.payload).contents[0].parts[0].text.length, 500);
});
test('stops at the daily limit and resets on a new day', () => {
  const { ask, calls, store } = load({ props: { DAILY_LIMIT: '2' } });
  ask('1'); ask('2');
  assert.match(ask('3'), /limit is reached/);
  assert.equal(calls.fetch.length, 2);
  store.USAGE = '2026-12-14:2';
  assert.equal(ask('4'), 'Yes, 9 to 2.');
});
test('missing setup is explained without details', () => {
  assert.equal(load({ props: { GEMINI_API_KEY: null } }).ask('hi'), 'This chatbot is not set up yet.');
});
test('API errors never leak to the visitor', () => {
  assert.match(load({ status: 429 }).ask('hi'), /free limit is reached/);
  const r = load({ status: 400, body: 'secret detail' }).ask('hi');
  assert.doesNotMatch(r, /secret/);
  assert.match(load({ fetchThrows: true }).ask('hi'), /Something went wrong/);
});
test('blocked or empty model replies get a friendly message', () => {
  assert.match(load({ body: JSON.stringify({ candidates: [] }) }).ask('hi'), /could not answer/);
});
test('retries when Gemini is busy', () => {
  const { ask, calls, store } = load({ statuses: [503, 200] });
  assert.equal(ask('hi'), 'Yes, 9 to 2.');
  assert.equal(calls.fetch.length, 2);
  assert.equal(store.USAGE, '2026-12-15:1');
});
test('uses the fallback model when the first one stays busy', () => {
  const { ask, calls } = load({ statuses: [503, 503, 200] });
  assert.equal(ask('hi'), 'Yes, 9 to 2.');
  assert.match(calls.fetch[2].url, /gemini-3\.1-flash-lite/);
});
test('says so when every model is busy', () => {
  const { ask, calls } = load({ status: 503 });
  assert.match(ask('hi'), /busy right now/);
  assert.equal(calls.fetch.length, 4);
});
test('does not retry or switch model when a limit is reached', () => {
  const { ask, calls } = load({ status: 429 }); ask('hi');
  assert.equal(calls.fetch.length, 1);
});
