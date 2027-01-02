const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const page = require('./page.cjs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { FO_ALIAS, FO_BANK, FO_SETS } = require('../far-out-bank.js');

const html = page('far-out.html');
const part = (from, to) => {
  const a = html.indexOf(from), b = html.indexOf(to);
  assert(a >= 0 && b > a, `Missing markers: ${from}`);
  return html.slice(a, b);
};
const names = ['foNorm', 'foCompile', 'foBook', 'foFits', 'foExact', 'foCheck', 'foDay', 'foDaily', 'foPick', 'foStreak', 'foBars', 'foStop', 'foExamples', 'foFresh', 'foJoin', 'foAsk', 'foAnswer', 'foAllIn', 'foReveal', 'foTimeout', 'foWoke', 'foRank', 'foPlace', 'foPublicView', 'foCleanState', 'FO_TIERS', 'FO_THEMES', 'FO_GRACE', 'FO_MAX_PLAYERS'];
const ctx = vm.createContext({ console });
vm.runInContext(part('// ---- Far Out rules.', '// ---- Far Out network:') + `;globalThis.F={${names}}`, ctx);
const F = ctx.F;
const plain = x => JSON.parse(JSON.stringify(x));
const book = F.foBook(FO_BANK, FO_ALIAS, FO_SETS);
const Q = Object.fromEntries(book.ids.map(id => [id, book.get(id)]));
const opt = r => r[r.length - 1];
const said = (id, text, late) => { const i = F.foCheck(Q[id], text, late); return i < 0 ? null : Q[id].ans[i].a; };
const cid = n => String.fromCharCode(97 + n).repeat(12);

test('every question is broad and has an answer at each level', () => {
  assert(FO_BANK.length >= 200);
  assert.equal(new Set(FO_BANK.map(r => r[0])).size, FO_BANK.length);
  const count = Object.values(Q).map(q => q.ans.length).sort((a, b) => a - b);
  assert(count[count.length >> 1] >= 250, `half of the questions take ${count[count.length >> 1]} answers or fewer`);
  for (const q of Object.values(Q)) {
    assert(/^Name .+\.$/.test(q.q), q.id);
    assert(q.ans.length >= 50, `${q.id} only takes ${q.ans.length} answers`);
    for (let t = 0; t < 5; t++) assert(q.ans.some(a => a.t === t), `${q.id} has nothing at level ${t}`);
    assert(q.ans.filter(a => !a.h).length >= 12, `${q.id} has too few answers to show`);
    assert(!/[—←→·~|=]/.test(q.q + q.ans.map(a => a.a).join('')), q.id);
  }
});

test('every list a question points to exists, and themes have enough for a round', () => {
  for (const r of FO_BANK) for (const k of ['set', 'more', 'lex']) for (const n of (opt(r)[k] || '').split(',').filter(Boolean)) assert(FO_SETS[n], `${r[0]}: no list ${n}`);
  for (const r of FO_BANK) assert(F.FO_THEMES[opt(r).g], `${r[0]}: no theme`);
  for (const g of Object.keys(F.FO_THEMES)) assert(new Set(book.ids.filter(i => book.theme(i) === g).map(i => book.kind(i))).size >= 7, g);
});

test('no spelling is listed twice, and every answer finds itself', () => {
  for (const r of FO_BANK) {
    if (!opt(r).set) {
      const seen = new Map();
      r.slice(2, 7).join('|').split('|').forEach((item, i) => {
        const [name, only] = item.replace(/^~/, '').split('==');
        for (const n of (only || name).split('=')) {
          const k = F.foNorm(n);
          assert(k, `${r[0]}: empty answer`);
          assert(!seen.has(k) || seen.get(k) === i, `${r[0]}: "${n}" is listed twice`);
          seen.set(k, i);
        }
      });
    }
    for (const a of Q[r[0]].ans) { assert(a.a.length <= 60); assert(F.foExact(Q[r[0]], a.a) >= 0, `${r[0]}: ${a.a}`); }
  }
});

test('questions with a rule only take answers that fit it', () => {
  assert(F.foFits('Xi\'an', { max: 4 }) && !F.foFits('Oslo', { starts: 'aeiu' }) && F.foFits('Côte', { ends: 'e' }) && F.foFits('The Matrix', { pre: 'the ' }) && !F.foFits('The Matrix', { words: 1 }));
  for (const a of Q['animal-v'].ans) assert(/^[aeiou]/i.test(F.foNorm(a.a)), a.a);
  for (const a of Q['country-a'].ans) assert(/a$/.test(F.foNorm(a.a)), a.a);
  for (const a of Q['name-4'].ans) assert(a.a.length <= 4, a.a);
  for (const a of Q['word-q'].ans) assert(/q/i.test(a.a), a.a);
  assert.equal(said('animal-v', 'dog'), null);
});

test('closed lists have the right number of answers', () => {
  const want = { africa: 54, elements: 118, 'us-capitals': 50, ustate: 50, 'national-parks': 63, pokemon: 1024 };
  for (const [id, n] of Object.entries(want)) assert.equal(Q[id].ans.length, n, id);
});

test('every European country people would say counts', () => {
  for (const c of ['England', 'Scotland', 'Wales', 'Northern Ireland', 'UK', 'Great Britain', 'Ireland', 'Republic of Ireland', 'France', 'Spain', 'Portugal', 'Germany', 'Italy', 'Switzerland', 'Austria', 'Belgium', 'Netherlands', 'Holland', 'Luxembourg', 'Denmark', 'Sweden', 'Norway', 'Finland', 'Iceland', 'Poland', 'Czechia', 'Czech Republic', 'Slovakia', 'Slovenia', 'Hungary', 'Romania', 'Bulgaria', 'Greece', 'Croatia', 'Serbia', 'Bosnia', 'Montenegro', 'Kosovo', 'Albania', 'Macedonia', 'North Macedonia', 'Estonia', 'Latvia', 'Lithuania', 'Ukraine', 'Belarus', 'Moldova', 'Russia', 'Turkey', 'Cyprus', 'Malta', 'Monaco', 'Andorra', 'San Marino', 'Vatican', 'Liechtenstein', 'Georgia', 'Armenia', 'Azerbaijan', 'Gibraltar', 'Faroe Islands']) {
    assert(F.foExact(Q.europe, c) >= 0, c); assert(F.foExact(Q.country, c) >= 0 || /Gibraltar|Faroe/.test(c), c);
  }
});

test('answers are matched the way people type them', () => {
  const ok = [['africa', 'the gambia', 'Gambia'], ['africa', "Côte d'Ivoire", 'Ivory Coast'], ['team', 'lakers', 'Los Angeles Lakers'], ['team', 'red sox', 'Boston Red Sox'], ['leader', 'lincoln', 'Abraham Lincoln'], ['tree', 'oak', 'Oak'], ['water', 'the river thames', 'Thames'], ['fruit', 'STRAWBERRIES', 'Strawberry'], ['elements', 'aluminium', 'Aluminum'], ['potter', 'snape', 'Severus Snape'], ['composers', 'bach', 'Johann Sebastian Bach'], ['movie', 'spiderman', 'Spider-Man'], ['hobby', 'run', 'Running'], ['camping', 'a tent', 'Tent'], ['music', 'jayz', 'Jay-Z'], ['animal', 'dogs', 'Dog']];
  for (const [id, text, want] of ok) { assert.equal(said(id, text), want, text); assert(F.foExact(Q[id], text) >= 0, text); }
});

test('half a name or extra words bring up the answer to confirm', () => {
  for (const [id, text, want] of [['movie', 'shawshank', 'The Shawshank Redemption'], ['tvshow', 'stranger', 'Stranger Things'], ['animal', 'a big dog', 'Dog'], ['animal', 'elefant', 'Elephant'], ['europe', 'Lichtenstein', 'Liechtenstein']]) {
    assert.equal(said(id, text), want, text); assert.equal(F.foExact(Q[id], text), -1, text);
  }
  assert.equal(said('movie', 'shawshank', true), null, 'nobody can confirm when time is up');
});

test('real but wrong answers and nonsense are refused', () => {
  for (const [id, text] of [['africa', 'France'], ['africa', 'Iran'], ['europe', 'Iran'], ['europe', 'Brazil'], ['ustate', 'Miami'], ['us-capitals', 'New York'], ['animal', 'asdf'], ['animal', 'table lamp'], ['africa', ''], ['africa', '   '], ['africa', 'x'], ['africa', '<b>']]) assert.equal(said(id, text), null, text);
});

test('a misspelling finds its answer but does not count as naming it', () => {
  assert.equal(said('coffee', 'late'), 'Latte');
  for (const [id, text] of [['africa', 'Lesoto'], ['team', 'lakrs'], ['elements', 'einstienium']]) { assert(said(id, text), text); assert.equal(F.foExact(Q[id], text), -1); }
  assert(F.foExact(Q.team, 'lakers') >= 0);
});

test('there is a new daily flight every day and nothing comes back for two weeks', () => {
  const ids = Object.keys(Q), span = Math.floor(ids.length / 7), first = Math.ceil(20000 / span) * span, last = new Map();
  const keys = [book.theme, book.kind];
  for (let d = first; d < first + span * 6; d++) {
    const a = F.foDaily(d, ids, keys), themes = {}, kinds = new Set(a.map(book.kind));
    for (const i of a) themes[book.theme(i)] = (themes[book.theme(i)] || 0) + 1;
    assert.deepEqual(plain(a), plain(F.foDaily(d, [...ids].reverse(), keys)));
    assert(Object.keys(themes).length >= 4 && Math.max(...Object.values(themes)) <= 3, JSON.stringify(themes));
    assert.equal(kinds.size, 7, `two questions from one list on one day: ${a}`);
    assert.equal(new Set(a).size, 7);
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
  assert(eg.every(a => a.t >= 3 && !a.h && a.a !== 'Lesotho'));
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
const send = (G, i, text, n = 1, at = 2000, go = G.go) => F.foAnswer(G, Q.africa, cid(i), { go, n, text }, at);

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
