const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const page = require('./page.cjs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { FO_ALIAS, FO_BANK, FO_PLACES } = require('../far-out-bank.js');

const html = page('far-out.html');
const part = (from, to) => {
  const a = html.indexOf(from), b = html.indexOf(to);
  assert(a >= 0 && b > a, `Missing markers: ${from}`);
  return html.slice(a, b);
};
const names = ['foNorm', 'foCompile', 'foLexicon', 'foExact', 'foCheck', 'foDay', 'foDaily', 'foPick', 'foStreak', 'foBars', 'foStop', 'foExamples', 'foFresh', 'foJoin', 'foAsk', 'foAnswer', 'foAllIn', 'foReveal', 'foTimeout', 'foWoke', 'foRank', 'foPlace', 'foPublicView', 'foCleanState', 'FO_TIERS', 'FO_GRACE', 'FO_MAX_PLAYERS'];
const ctx = vm.createContext({ console });
vm.runInContext(part('// ---- Far Out rules.', '// ---- Far Out network:') + `;globalThis.F={${names}}`, ctx);
const F = ctx.F;
const plain = x => JSON.parse(JSON.stringify(x));
const Q = Object.fromEntries(FO_BANK.map(r => [r[0], F.foCompile(r, FO_ALIAS)]));
const lex = F.foLexicon(Object.values(Q));
const said = (id, text) => { const i = F.foCheck(Q[id], text, lex); return i < 0 ? null : Q[id].ans[i].a; };
const cid = n => String.fromCharCode(97 + n).repeat(12);

test('every question is complete and has an answer at each level', () => {
  assert(FO_BANK.length >= 200);
  assert.equal(new Set(FO_BANK.map(r => r[0])).size, FO_BANK.length);
  for (const q of Object.values(Q)) {
    assert(/^Name .+\.$/.test(q.q), q.id);
    assert(q.ans.length >= 9, `${q.id} is too short`);
    for (let t = 0; t < 5; t++) assert(q.ans.some(a => a.t === t), `${q.id} has nothing at level ${t}`);
    assert(!/[—←→·]/.test(q.q + q.ans.map(a => a.a).join('')), q.id);
  }
});

test('no spelling belongs to two answers, and every answer finds itself', () => {
  for (const r of FO_BANK) {
    const seen = new Map();
    r.slice(2, 7).join('|').split('|').forEach((item, i) => {
      const [name, only] = item.split('==');
      for (const n of (only || name).split('=')) {
        const k = F.foNorm(n);
        assert(k, `${r[0]}: empty answer`);
        assert(!seen.has(k) || seen.get(k) === i, `${r[0]}: "${n}" is listed twice`);
        seen.set(k, i);
      }
    });
    for (const a of Q[r[0]].ans) { assert(a.a.length <= 60); assert.equal(said(r[0], a.a), a.a, `${r[0]}: ${a.a}`); }
  }
});

test('closed lists have the right number of answers', () => {
  const want = { africa: 54, namerica: 23, elements: 118, 'one-letter': 14, constellations: 88, 'us-capitals': 50, colonies: 13, mississippi: 10, 'border-canada': 13, eu: 27, nato: 32, presidents: 45, nba: 30, nfl: 32, mlb: 30, 'greek-letters': 24, 'nato-alphabet': 26, india: 23, equator: 13, samerica: 12, oceania: 14, ussr: 15, 'border-russia': 14, 'border-drc': 9, commonwealth: 56, provinces: 13, 'national-parks': 63, 'atlantic-states': 14, 'two-word-states': 10, 'states-end-a': 21, 'a-country': 11, 'g-country': 11, 'i-country': 9, 'l-country': 9, 'p-country': 10, moonwalkers: 12, 'best-picture': 98, nhl: 32, 'premier-league': 51, sec: 16, poker: 10, monopoly: 28, zodiac: 12, 'chinese-zodiac': 12, pokemon: 150 };
  for (const [id, n] of Object.entries(want)) assert.equal(Q[id].ans.length, n, id);
});

test('answers are matched the way people type them', () => {
  const ok = [['africa', 'the gambia', 'Gambia'], ['africa', "Côte d'Ivoire", 'Ivory Coast'], ['nba', 'lakers', 'Los Angeles Lakers'], ['nba', 'boston', 'Boston Celtics'], ['mlb', 'red sox', 'Boston Red Sox'], ['mlb', 'st. louis', 'Saint Louis Cardinals'], ['presidents', 'lincoln', 'Abraham Lincoln'], ['languages-code', 'c++', 'C++'], ['languages-code', 'c#', 'C#'], ['languages-code', 'c', 'C'], ['trees', 'oak tree', 'Oak'], ['rivers', 'the river thames', 'Thames'], ['fruit', 'STRAWBERRIES', 'Strawberry'], ['elements', 'sulpher', 'Sulfur'], ['elements', 'aluminium', 'Aluminum'], ['trees', 'oka', 'Oak'], ['potter', 'snape', 'Severus Snape'], ['nhl', 'leafs', 'Toronto Maple Leafs'], ['composers', 'bach', 'Johann Sebastian Bach']];
  for (const [id, text, want] of ok) assert.equal(said(id, text), want, text);
});

test('real but wrong answers and vague typos are refused', () => {
  for (const [id, text] of [['landlocked', 'Gambia'], ['landlocked', 'Slovenia'], ['africa', 'Nigera'], ['nba', 'Los Angeles'], ['b-country', 'Myanmar'], ['africa', ''], ['africa', '   '], ['africa', 'x'], ['africa', '<b>']]) assert.equal(said(id, text), null, text);
});

test('a misspelling finds its answer but does not count as naming it', () => {
  assert.equal(said('coffee', 'late'), 'Latte');
  for (const [id, text] of [['africa', 'Lesoto'], ['nba', 'lakrs'], ['elements', 'einstienium']]) { assert(said(id, text), text); assert.equal(F.foExact(Q[id], text), -1); }
  assert(F.foExact(Q.nba, 'lakers') >= 0);
});

test('there is a new daily flight every day and nothing comes back for two weeks', () => {
  const ids = Object.keys(Q), span = Math.floor(ids.length / 7), first = Math.ceil(20000 / span) * span, last = new Map();
  assert.equal(FO_PLACES.filter(i => !Q[i]).length, 0);
  for (let d = first; d < first + span * 6; d++) {
    const a = F.foDaily(d, ids, FO_PLACES), maps = a.filter(i => FO_PLACES.includes(i)).length;
    assert.deepEqual(plain(a), plain(F.foDaily(d, [...ids].reverse(), FO_PLACES)));
    assert.equal(new Set(a).size, 7);
    assert(maps >= 1 && maps <= 4, `${maps} place questions in one day`);
    for (const i of a) { assert(!last.has(i) || d - last.get(i) >= 14, `${i} came back after ${d - last.get(i)} days`); last.set(i, d); }
    if (d === first + span - 1) assert(last.size >= span * 7);
  }
  assert(last.size > ids.length - 7);
  assert.equal(F.foDay(new Date(2026, 11, 29, 23, 59)) + 1, F.foDay(new Date(2026, 11, 30, 0, 1)));
});

test('picking never repeats early and keeps the daily questions back', () => {
  const ids = Object.keys(Q), hold = ids.slice(0, 7), used = [], out = [];
  for (let i = 0; i < ids.length - 7; i++) out.push(F.foPick(ids, used, hold, n => (i * 13) % n));
  assert.equal(new Set(out).size, ids.length - 7);
  assert(!out.some(i => hold.includes(i)));
  for (let i = 0; i < 100; i++) assert(F.foPick(ids, used, hold, () => 0));
});

test('streaks count days in a row and a day only counts once', () => {
  let s = F.foStreak({}, 100, 300);
  s = F.foStreak(s, 100, 700);
  assert.deepEqual(plain(s), { streak: 1, last: 100, played: 1, best: 300 });
  s = F.foStreak(s, 101, 200);
  assert.equal(s.streak, 2); assert.equal(s.best, 300);
  assert.equal(F.foStreak(s, 103, 10).streak, 1);
});

test('example answers are rare ones that nobody gave', () => {
  const eg = F.foExamples(Q.africa, n => n - 1, 5, [Q.africa.ans.findIndex(a => a.a === 'Lesotho')]);
  assert.equal(eg.length, 5);
  assert(eg.every(a => a.t >= 3 && a.a !== 'Lesotho'));
});

test('the score decides how far you get', () => {
  assert.equal(F.foStop(0, 700), 'Earth');
  assert.equal(F.foStop(70, 700), 'the Moon');
  assert.equal(F.foStop(699, 700), 'Pluto');
  assert.equal(F.foStop(700, 700), 'deep space');
});

function room() {
  const G = F.foFresh('abcde', 'k', { rounds: 5, timer: 30 });
  ['Ann', 'ann', 'Bo'].forEach((n, i) => assert(F.foJoin(G, cid(i), n)));
  F.foAsk(G, Q.africa, 1000);
  return G;
}
const send = (G, i, text, n = 1, at = 2000, go = G.go) => F.foAnswer(G, Q.africa, cid(i), { go, n, text }, lex, at);

test('joining checks ids, names and room size', () => {
  const G = room();
  assert.deepEqual(plain(G.players.map(p => p.name)), ['Ann', 'ann 2', 'Bo']);
  assert.equal(F.foJoin(G, 'bad id', 'X'), false);
  for (let i = 3; i < 20; i++) F.foJoin(G, cid(i), '');
  assert.equal(G.players.length, F.FO_MAX_PLAYERS);
  assert.equal(new Set(G.players.map(p => p.color)).size, F.FO_MAX_PLAYERS);
});

test('a wrong answer can be tried again, a right one is final', () => {
  const G = room();
  assert.equal(send(G, 0, 'France', 1), 'miss');
  assert.equal(G.players[0].miss, 1);
  assert.equal(send(G, 0, 'Chad', 1), '', 'an old message is ignored');
  assert.equal(send(G, 0, 'Chad', 2), 'in');
  send(G, 0, 'Lesotho', 3);
  assert.equal(G.players[0].ans.a, 'Chad');
  assert.equal(send(G, 1, 'Chad', 1, 2000, G.go - 1), '', 'an answer to an earlier question is ignored');
  assert.equal(send(G, 1, 'Chad', 1, G.deadline + F.FO_GRACE + 1), '', 'too late');
  assert.equal(send(G, 1, { a: 1 }, 1), '');
});

test('a misspelling is sent back to confirm, and counts when time is nearly up', () => {
  const G = room();
  assert.equal(send(G, 0, 'Lesoto', 1), 'fix');
  assert.deepEqual(plain(G.players[0].fix), { n: 1, a: 'Lesotho' });
  assert.equal(send(G, 0, 'Lesoto', 1), 'fix', 'a lost reply can be asked for again');
  assert(!G.players[0].ans && !F.foAllIn(G));
  assert.equal(send(G, 0, 'Lesotho', 2), 'in');
  assert.equal(send(G, 1, 'Senegl', 1, G.deadline - 200), 'in');
  assert.equal(send(G, 2, 'Senegl', 1), 'fix');
  assert.equal(send(G, 2, 'Senegl', 1, G.deadline), 'in', 'an unconfirmed one still counts at the end');
  assert.equal(send(G, 2, 'Chad', 2), 'in'); assert.equal(G.players[2].ans.a, 'Senegal');
});

test('the same answer is worth half to each person', () => {
  const G = room();
  send(G, 0, 'Lesotho'); send(G, 1, 'lesotho');
  assert(!F.foAllIn(G));
  assert.equal(F.foTimeout(G, G.deadline), false);
  assert.equal(F.foTimeout(G, G.deadline + F.FO_GRACE), true);
  assert.deepEqual(plain(G.players.map(p => p.score)), [50, 50, 0]);
  assert.equal(F.foReveal(G), false, 'scores only count once');
  assert.equal(F.foPlace(G.players, G.players[2]), 3);
});

test('phones are not told any answer before the reveal', () => {
  const G = room();
  send(G, 0, 'Lesotho'); send(G, 1, 'Senegl');
  const before = JSON.stringify(F.foPublicView(G, 2000));
  assert(!/Lesotho|Senegal|"t":|"i":|africa"/.test(before), before);
  assert.equal(JSON.parse(before).players[0].in, true);
  F.foReveal(G);
  assert(JSON.stringify(F.foPublicView(G, 3000)).includes('Lesotho'));
});

test('phones drop bad or hostile messages', () => {
  for (const m of [null, {}, { phase: 'x', players: [] }, { phase: 'ask' }]) assert.equal(F.foCleanState(m), null);
  const s = F.foCleanState({ phase: 'reveal', seq: 'x', players: [null, { cid: 'a', name: 'x'.repeat(99), color: 'red;}', score: 'x', last: { t: 99, p: Infinity, a: {} } }] });
  assert.equal(s.seq, 0); assert.equal(s.players.length, 1);
  assert.equal(s.players[0].name.length, 14); assert.match(s.players[0].color, /^#/);
  assert.equal(s.players[0].last.t, null); assert.equal(s.players[0].last.p, 0);
});

test('phones never load the answers', () => {
  assert(!/<script[^>]+far-out-bank/.test(html));
  assert(!part('// ================= PHONE', '// ================= ROUTER').includes('FO_BANK'));
});

test('room messages are locked with the key in the link', async () => {
  const c = vm.createContext({ crypto: webcrypto, URLSearchParams, TextEncoder, TextDecoder, Uint8Array, btoa, atob, location: { search: '', hostname: 'x', protocol: 'https:', href: 'https://x/far-out.html' }, load: () => null, rid: () => 'x', navigator: {}, document: {} });
  vm.runInContext(part('// ---- Far Out network:', '// ---- Far Out screens') + ';globalThis.N={seal,openBox,mkKey,topicOf}', c);
  const a = c.N.mkKey(), b = c.N.mkKey(), box = await c.N.seal(a, { text: 'Lesotho' });
  assert(!Buffer.from(box, 'base64url').toString('latin1').includes('Lesotho'));
  assert.equal((await c.N.openBox(a, box)).text, 'Lesotho');
  await assert.rejects(c.N.openBox(b, box));
  assert(!(await c.N.topicOf(a)).includes(a));
  assert(html.includes("'jgn-far/'") && !html.includes('jgn-geo/'));
});

test('a question whose clock ran out while nobody was here starts its clock again', () => {
  const G = room(), end = G.deadline;
  assert.equal(F.foWoke(G, end + 2000), false, 'a normal timeout is left alone');
  assert.equal(F.foWoke(G, end + 5 * 36e5), true);
  assert.equal(G.deadline, end + 5 * 36e5 + G.dur * 1000);
  assert.equal(F.foTimeout(G, end + 5 * 36e5), false);
  F.foReveal(G); assert.equal(F.foWoke(G, end + 9 * 36e5), false);
});
