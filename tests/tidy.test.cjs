const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const HOUR = 36e5, START = Date.UTC(2026, 0, 10);
// One browser tab. Tabs that share a store share their saved games.
function tab(store, clock) {
  const heard = {}, t = { reloads: 0, tick: null };
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const RealDate = Date;
  const ctx = { localStorage, JSON, Math, Date: { now: () => clock.now, UTC: RealDate.UTC }, location: { reload: () => { t.reloads++; } }, addEventListener: (e, f) => { heard[e] = f; }, setInterval: f => { t.tick = f; } };
  vm.runInNewContext(fs.readFileSync('tidy.js', 'utf8') + ';this.keep=keepGame', ctx);
  t.keep = ctx.keep; t.tap = () => heard.pointerdown();
  t.run = ms => { for (const end = clock.now + ms; clock.now < end;) { clock.now += 6e4; t.tick(); } };
  return t;
}
const game = ts => JSON.stringify({ v: 1, ts });

test('a game left alone for 24 hours is cleared, and nothing else is', () => {
  const clock = { now: START }, store = { 'jgn-game': game(START - 25 * HOUR), 'ek-game': game(START - 23 * HOUR), 'fo-best': '{"score":9}', 'fo-stats': '{"n":3}', 'geo-best': '{}', 'jgn-oseen': '[1]', 'jgn-pool': '[2]', 'jgn-teams': '5', 'tq-rec': '{"w":1}', 'geo-cid': '"x"' };
  const kept = Object.keys(store).filter(k => k !== 'jgn-game');
  tab(store, clock);
  assert.deepEqual(Object.keys(store).sort(), kept.sort());
});

test('a game saved before times were tracked gets a full day first', () => {
  const clock = { now: START }, store = { 'tq-round': '{"n":"Someone"}' };
  const t = tab(store, clock);
  t.run(23 * HOUR); assert(store['tq-round']);
  t.run(1.1 * HOUR); assert(!store['tq-round']);
});

test('a game somebody is playing is never cleared, however long it runs', () => {
  for (const how of ['tap', 'phone']) {
    const clock = { now: START }, store = { 'jgn-game': game(START) }, t = tab(store, clock);
    t.keep(() => 'jgn-game', () => how === 'phone');
    for (let i = 0; i < 5; i++) {
      t.run(20 * HOUR); if (how === 'tap') t.tap();
      tab(store, clock); // somebody opens the site in a second tab
      assert(store['jgn-game'], how); assert.equal(t.reloads, 0);
    }
  }
});

test('an open page nobody uses clears its game and starts over once', () => {
  const clock = { now: START }, store = { 'jgn-game': game(START) }, t = tab(store, clock);
  t.keep(() => 'jgn-game');
  t.run(23.9 * HOUR); assert.equal(t.reloads, 0); assert(store['jgn-game']);
  clock.now += 0.2 * HOUR; t.tick(); assert.equal(t.reloads, 0, 'waits a minute after the computer wakes up');
  t.run(6e4); assert.equal(t.reloads, 1); assert(!store['jgn-game']);
});

test('waking the computer and tapping keeps the game', () => {
  const clock = { now: START }, store = { 'jgn-game': game(START) }, t = tab(store, clock);
  t.keep(() => 'jgn-game');
  clock.now += 40 * HOUR; t.tick(); t.tap(); t.run(HOUR);
  assert(store['jgn-game']); assert.equal(t.reloads, 0);
});

test('a tab that was taken over leaves the game alone, and a wrong clock clears nothing', () => {
  const clock = { now: START }, store = { 'jgn-game': game(START + 90 * HOUR) }, t = tab(store, clock);
  assert(store['jgn-game']);
  t.keep(() => 'jgn-game', () => true, () => true); t.tap();
  assert.equal(JSON.parse(store['jgn-game-at']), START); assert.equal(t.reloads, 0);
});

test('every game uses the 24 hour rule and no page keeps its own', () => {
  for (const [page, app, n] of [['index.html', 'index-app.js', 3], ['geo.html', 'geo-app.js', 1], ['far-out.html', 'far-out-app.js', 1]]) {
    const html = fs.readFileSync(page, 'utf8'), code = fs.readFileSync(app, 'utf8');
    assert(html.indexOf('./tidy.js') > 0 && html.indexOf('./tidy.js') < html.indexOf('./' + app), page + ' must clear before its game loads');
    assert.equal(code.split('window.askOldGame?.(').length - 1, n);
    assert.equal(code.split('window.keepGame?.(').length - 1, n);
    assert(!/3\*36e5/.test(code));
  }
});

test('only an unfinished game left for more than 3 hours is asked about', () => {
  const ask = (hours, playing) => {
    const store = { 'jgn-game': game(START - hours * HOUR) }; let html = '';
    const ctx = { localStorage: { getItem: k => store[k] ?? null, setItem() {}, removeItem: k => { delete store[k]; } }, JSON, Math, Set, Date: { now: () => START }, setInterval() {}, document: { addEventListener() {} } };
    vm.runInNewContext(fs.readFileSync('tidy.js', 'utf8') + ';this.ask=askOldGame', ctx);
    return [ctx.ask('jgn-game', () => playing, h => { html = h; }, () => {}), html];
  };
  assert.equal(ask(2.9, true)[0], false); assert.equal(ask(10, false)[0], false); assert.equal(ask(25, true)[0], false);
  const [up, html] = ask(10, true); assert.equal(up, true); assert.match(html, /about 10 hours ago/);
});
