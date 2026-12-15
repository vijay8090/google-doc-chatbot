/**
 * Small stand-ins for the Google services that src/Code.gs uses, so the same
 * script can run in a browser or in Node. Used only by the demo.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StandIns = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const STOP = new Set('a an and are at be by can do does for from have how i in is it me my of on or our shop store that the there they this to we what when where which will with you your'.split(' '));
  const SAME = { deliver: 'delivery', delivers: 'delivery', refund: 'returns', refunds: 'returns', return: 'returns', pay: 'payment', card: 'cards', park: 'parking', car: 'parking', time: 'hours', timing: 'hours', timings: 'hours', close: 'hours', closed: 'hours', open: 'hours', phone: 'contact', call: 'contact' };
  const words = text => (String(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => !STOP.has(w)).map(w => SAME[w] || w);

  /** Demo mode has no AI: it returns the line of the notes that best matches the question. */
  function matchLine(notes, question) {
    const lines = notes.split('\n').map(l => l.trim()).filter(Boolean);
    const sets = lines.map(l => new Set(words(l)));
    const asked = [...new Set(words(question))];
    let best = -1, top = 0;
    sets.forEach((set, i) => {
      const score = asked.reduce((sum, w) => {
        if (!set.has(w)) return sum;
        return sum + 1 / sets.filter(s => s.has(w)).length;
      }, 0);
      if (score > top) { top = score; best = i; }
    });
    return best < 0 ? "I don't know. Please contact us directly." : lines[best];
  }

  function demoGemini(request) {
    const notes = request.system_instruction.parts[0].text.split('\nNOTES:\n')[1] || '';
    const text = matchLine(notes, request.contents[0].parts[0].text);
    return { status: 200, body: JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) };
  }

  /** props persists between questions; callGemini(url, options) returns { status, body }. */
  function services({ notes, props, callGemini, sleep = () => {} }) {
    const cache = {};
    return {
      console,
      PropertiesService: { getScriptProperties: () => ({
        getProperty: k => (k in props ? props[k] : null),
        setProperty: (k, v) => { props[k] = String(v); }
      }) },
      CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
      LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
      Utilities: { formatDate: date => date.toISOString().slice(0, 10), sleep },
      Session: { getScriptTimeZone: () => 'UTC' },
      DocumentApp: { openById: () => ({ getBody: () => ({ getText: () => notes }) }) },
      UrlFetchApp: { fetch: (url, options) => {
        const reply = callGemini(url, options);
        return { getResponseCode: () => reply.status, getContentText: () => reply.body };
      } }
    };
  }

  /** Runs the real ask() from src/Code.gs against the stand-ins. */
  function ask(code, options, question) {
    const google = services(options);
    const names = Object.keys(google);
    return new Function(...names, code + '\nreturn ask;')(...names.map(n => google[n]))(question);
  }

  return { ask, demoGemini, matchLine };
});
