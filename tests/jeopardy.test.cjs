const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const page = require('./page.cjs');

const html = page('index.html');
const from = html.indexOf('  const rnd=n=>{const x=new Uint32Array(1)'), to = html.indexOf('  const all=()=>G.teams', from);
assert(from > 0 && to > from);
const TOPICS = ['arts_and_literature', 'film_and_tv', 'food_and_drink', 'general_knowledge', 'geography', 'history', 'music', 'science', 'society_and_culture', 'sport_and_leisure'];
const LETTERS = 'eeeeaaaaiiioootttnnnrrrsssllldducmpghbyfwkv';

// n random questions per topic, with answers of mixed length like real trivia
function deck(n, topics = TOPICS) {
  const pick = s => s[Math.floor(Math.random() * s.length)];
  const word = () => Array.from({ length: 4 + Math.floor(Math.random() * 6) }, () => pick(LETTERS)).join('');
  const answer = () => Math.random() < 0.4 ? word() + ' ' + word() : word();
  return topics.flatMap(t => Array.from({ length: n }, (_, i) => ({ n: t, q: `Sample ${t} clue number ${i}`, a: answer(), w: [answer(), answer(), answer()], d: 1 + i % 3 })));
}
function run(code, pool = []) {
  const c = vm.createContext({ crypto: webcrypto, load: (k, d) => k === 'jgn-pool' ? pool : d, save() {}, clearTimeout, setTimeout });
  return vm.runInContext(`(()=>{${html.slice(from, to)};return ${code}})()`, c);
}
const dealFrom = pool => run('deal()', pool);
const fit = (teams, n) => { const r = run(`fitTeams(${JSON.stringify(teams)},${n})`); return r && Array.from(r); };
const open = (score = 0) => ({ cid: null, score }), joined = (score = 0) => ({ cid: 'x', score });

test('a full board can be dealt from live trivia alone', () => {
  for (let i = 0; i < 60; i++) {
    const b = dealFrom(deck(30));
    assert(b, 'no board was dealt');
    assert.deepEqual(Array.from(b.r, r => r.length), [5, 5]);
    const cats = b.r.flat();
    assert.equal(new Set(cats.map(c => c.n)).size, 10, 'a category repeats');
    assert(cats.every(c => c.q.length === 5 && c.q.every(q => q[0] && q[1] && q[2].length === 3)));
    const answers = cats.flatMap(c => c.q.map(q => q[1])).concat(b.final.q[1]);
    assert.equal(new Set(answers).size, 51, 'an answer repeats');
  }
});

test('the board has no Georgia Tech or theme park categories', () => {
  assert(!/Go Jackets|Tech (History|Alumni|Campus Life)|More Georgia Tech|Walt Disney World|Coaster Country|Universal Orlando|Name the Park's State|Disneyland and Beyond/.test(html));
});

test('too few questions gives no board instead of a short one', () => {
  assert.equal(dealFrom(deck(4)), null);
});

test('changing the number of teams keeps everybody who joined', () => {
  assert.deepEqual(fit([open(), open(), open()], 5), [0, 1, 2, -1, -1]);
  assert.deepEqual(fit([open(), open(), open()], 1), [0]);
  assert.deepEqual(fit([open(), joined(), open(), joined()], 2), [1, 3], 'open slots go, joined teams stay in order');
  assert.deepEqual(fit([open(400), open(), open(200)], 2), [0, 2], 'open slots without points go first');
  assert.equal(fit([joined(), joined(), joined()], 2), null, 'a joined team is never dropped');
});

test('no part of the game assumes three teams', () => {
  const code = html.slice(html.indexOf('function host(){'));
  assert(!/\[0,1,2\](?!\.includes)/.test(code));
  for (let i = 0; i < 10; i++) assert(new RegExp(`\\.c${i}\\{--c:`).test(html), `team ${i + 1} has no color`);
});

test('no removed category is left, and a saved game from before the change gets a new board', () => {
  for (const name of ['Go Jackets', 'Tech History', 'Tech Campus Life', 'Georgia Tech', 'Walt Disney World', 'Coaster Country', "Name the Park's State", 'Disneyland and Beyond']) assert(!html.includes(name), name + ' is still there');
  assert(html.includes('else if(old.v!==4)again(old);'));
});
