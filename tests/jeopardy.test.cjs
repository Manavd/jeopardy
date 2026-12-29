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

// The lobby's team box and Undo, run against a stand-in page. Returns the game and its buttons.
function lobby(teams) {
  const cut = (a, b) => { const i = html.indexOf(a); assert(i > 0, a); return html.slice(i, html.indexOf(b, i)); };
  const undo = cut('    undo(){const s=undo.pop()', '\n    full(){').replace(/,\s*$/, '');
  const c = vm.createContext({ crypto: webcrypto, load: (k, d) => d, save() {}, box: { value: '' }, TEAMS: teams });
  return vm.runInContext(`(()=>{let last=[],tnote='',undo=[],gone={},G=null;const upKey=()=>'',upd=()=>{},render=()=>{},$=()=>box;
    ${html.slice(from, to)}
    ${cut('  const all=()=>G.teams', "  const B={get cats()")}
    const snap=()=>{undo.push(JSON.stringify(G))};
    ${cut('  function useTeams(', '  // Waits a moment')}
    const acts={${undo}};
    G={v:4,phase:'lobby',begun:true,turn:0,q:null,teams:TEAMS.map((t,i)=>({...newTeam(i),...t}))};last=G.teams.map((_,i)=>i+100);
    return {set(n){box.value=String(n);return setTeams()},undo:()=>acts.undo(),snap,play(){gone={}},get g(){return G},get last(){return [...last]},list:()=>G.teams.map(t=>t.name+':'+t.score).join()}})()`, c);
}
const phone = (name, score = 0) => ({ name, cid: name.toLowerCase(), score });

test('teams with points come back when the old number is typed again, or with Undo', () => {
  const start = 'Team 1:0,Team 2:100,Team 3:0,Team 4:0,Team 5:300', L = lobby([{}, { score: 100 }, {}, {}, { score: 300 }]);
  L.set(1); assert.equal(L.list(), 'Team 1:100');
  L.set(5); assert.equal(L.list(), start);
  L.set(1); L.play(); L.undo(); assert.equal(L.list(), start);
  assert.equal(L.g.phase, 'board', 'Undo does not send a running game to the lobby');
});

test('phones and the turn stay with their team through any mix of team changes and Undo', () => {
  for (let run = 0; run < 400; run++) {
    const r = n => Math.floor(Math.random() * n), L = lobby([phone('Ann'), {}, phone('Bob'), {}]), seen = { ann: 100, bob: 102 };
    let late = 0;
    for (let step = 0; step < 12; step++) {
      const k = r(5);
      if (k < 2) L.set(1 + r(12));
      else if (k === 2) { L.snap(); L.g.teams[r(L.g.teams.length)].score += 100; }
      else if (k === 3) L.undo();
      else { const t = L.g.teams.find(t => !t.cid); if (t && late < 3) { t.cid = t.name = 'late' + ++late; } }
      const T = L.g.teams, ids = Array.from(T, t => t.id);
      assert(T.length >= 1 && T.length <= 10); assert.equal(new Set(ids).size, ids.length, 'two teams share an id');
      assert(T[L.g.turn], 'nobody has the turn');
      for (const [cid, at] of Object.entries(seen)) { const i = T.findIndex(t => t.cid === cid); assert(i >= 0, cid + ' was dropped'); assert.equal(L.last[i], at); assert.equal(T[i].name.toLowerCase(), cid); }
      for (let n = 1; n <= late; n++) assert.equal(T.filter(t => t.cid === 'late' + n).length, 1);
    }
  }
});
