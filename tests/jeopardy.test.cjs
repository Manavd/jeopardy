const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const page = require('./page.cjs');

const html = page('index.html');
const from = html.indexOf('  const rnd=n=>{const x=new Uint32Array(1)'), to = html.indexOf('  const players=()=>', from);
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
function dealFrom(pool) {
  const c = vm.createContext({ crypto: webcrypto, load: (k, d) => k === 'jgn-pool' ? pool : d, save() {}, clearTimeout, setTimeout });
  return vm.runInContext(`(()=>{${html.slice(from, to)};return deal()})()`, c);
}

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
