const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { webcrypto } = require('crypto');
const { test } = require('node:test');

const html = fs.readFileSync('index.html', 'utf8');
const src =
  html.slice(html.indexOf('// ---- Exploding Kittens rules.'), html.indexOf('// ---- network:')) +
  '\nglobalThis.rules={ekDeal,ekDraw,ekAct,ekResolve,ekCombo,ekHit,ekNext,ekTimeout,ekOdds};';
const ctx = { crypto: webcrypto };
vm.createContext(ctx);
vm.runInContext(src, ctx);
const { ekDeal, ekDraw, ekAct, ekResolve, ekCombo, ekHit, ekTimeout, ekOdds } = ctx.rules;
const R = () => 0;

function freshGame(names = ['A', 'B', 'C'], exp = true) {
  const g = { players: names.map(name => ({ name })), exp };
  ekDeal(g, R);
  return g;
}

test('ekDeal sets up hands, Defuses, Exploding Kittens, and Imploding Kitten', () => {
  const g = freshGame(['A', 'B', 'C'], true);
  assert(g.players.every(p => p.hand.length === 8 && p.hand.some(c => c.t === 'unplug')));
  assert.equal(g.deck.filter(c => c.t === 'hole').length, 1);
  assert.equal(g.deck.filter(c => c.t === 'boom').length, 1);

  const base = freshGame(['A', 'B', 'C', 'D', 'E'], false);
  assert.equal(base.deck.filter(c => c.t === 'hole').length, 0);
  assert.equal(base.deck.filter(c => c.t === 'boom').length, 4);
});

test('ekCombo validates pairs, triples, five-different, and Feral Cat wildcards', () => {
  assert.equal(ekCombo(['tape', 'spork']), 'pair');
  assert.equal(ekCombo(['tape', 'spork', 'whisk']), null);
  assert.equal(ekCombo(['tape', 'spork', 'spork']), 'triple');
  assert.equal(ekCombo(['push', 'push']), 'pair');
  assert.equal(ekCombo(['skip', 'flip', 'push', 'blend', 'peek']), 'five');
  assert.equal(ekCombo(['skip', 'skip', 'push', 'blend', 'peek']), null);
  assert.equal(ekCombo(['boom']), null);
  assert.equal(ekCombo(['hole']), null);
});

test('Defuse, Imploding Kitten face-down/face-up, and ekOdds', () => {
  const g = freshGame(['A', 'B', 'C'], true);
  g.cur = 0; g.turns = 1; g.deck = [{ id: 900, t: 'boom' }, { id: 902, t: 'skip' }];
  assert.equal(ekOdds(g), 50);
  ekDraw(g, false);
  assert.equal(g.pend.k, 'boom');
  assert(ekAct(g, 0, { a: 'unplug' }, R));
  assert(ekAct(g, 0, { a: 'put', pos: 0 }, R));
  assert.equal(g.deck[0].t, 'boom');
  assert.equal(g.cur, 1);

  g.cur = 0; g.deck = [{ id: 901, t: 'hole' }, { id: 903, t: 'skip' }];
  ekDraw(g, false);
  assert.equal(g.pend.k, 'put');
  assert(ekAct(g, 0, { a: 'put', pos: 0 }, R));
  assert.equal(g.deck[0].up, true);
  assert.equal(ekOdds(g), 100);
  ekDraw(g, false);
  assert.equal(g.players[1].out, true);
  assert.equal(g.cur, 2);
});

test('Attack, Targeted Attack, Reverse, Skip, and Draw from Bottom', () => {
  const g = freshGame(['A', 'B', 'C'], true);
  g.cur = 0; g.turns = 1; g.attacked = false;
  ekHit(g, 2);
  assert.equal(g.turns, 2);
  ekHit(g, 0);
  assert.equal(g.turns, 4);

  // Reverse flips order and ends one turn
  g.dir = 1; g.cur = 0; g.turns = 1; g.attacked = false; g.pend = null;
  g.players[0].hand = [{ id: 10, t: 'flip' }];
  assert(ekAct(g, 0, { a: 'play', ids: [10] }, R));
  assert(ekResolve(g, R));
  assert.equal(g.dir, -1);
  assert.equal(g.cur, 2);

  // Skip ends only 1 turn of stacked attacks
  g.turns = 2; g.pend = null; g.players[2].hand = [{ id: 11, t: 'skip' }];
  assert(ekAct(g, 2, { a: 'play', ids: [11] }, R));
  assert(ekResolve(g, R));
  assert.equal(g.cur, 2);
  assert.equal(g.turns, 1);

  // Targeted Attack jumps to chosen player
  g.players[2].hand = [{ id: 12, t: 'aim' }];
  assert(ekAct(g, 2, { a: 'play', ids: [12], target: 0 }, R));
  assert(ekResolve(g, R));
  assert.equal(g.cur, 0);
  assert.equal(g.turns, 2);

  // Draw from Bottom pops deck tail
  g.deck = [{ id: 20, t: 'boom' }, { id: 21, t: 'skip' }];
  g.players[0].hand = [{ id: 22, t: 'crumb' }];
  assert(ekAct(g, 0, { a: 'play', ids: [22] }, R));
  assert(ekResolve(g, R));
  assert(g.players[0].hand.some(c => c.id === 21));
  assert.equal(g.deck.length, 1);
  assert.equal(g.deck[0].t, 'boom');
});

test('See/Alter the Future, Favor, Triple, Five-different, and Nope chains', () => {
  const g = freshGame(['A', 'B', 'C'], true);
  g.cur = 0; g.turns = 1; g.pend = null;
  g.deck = [{ id: 1, t: 'skip' }, { id: 2, t: 'peek' }, { id: 3, t: 'push' }, { id: 4, t: 'blend' }];
  g.players[0].hand = [{ id: 50, t: 'peek' }, { id: 51, t: 'rig' }];
  assert(ekAct(g, 0, { a: 'play', ids: [50] }, R));
  assert(ekResolve(g, R));
  assert.deepEqual(g.players[0].view, ['skip', 'peek', 'push']);

  assert(ekAct(g, 0, { a: 'play', ids: [51] }, R));
  assert(ekResolve(g, R));
  assert.equal(g.pend.k, 'rig');
  assert(ekAct(g, 0, { a: 'rig', order: [3, 1, 2] }, R));
  assert.deepEqual(g.deck.slice(0, 3).map(c => c.id), [3, 1, 2]);

  // Favor
  g.players[0].hand = [{ id: 60, t: 'borrow' }];
  g.players[1].hand = [{ id: 61, t: 'skip' }];
  assert(ekAct(g, 0, { a: 'play', ids: [60], target: 1 }, R));
  assert(ekResolve(g, R));
  assert.equal(g.pend.k, 'give');
  assert(ekAct(g, 1, { a: 'give', id: 61 }, R));
  assert(g.players[0].hand.some(c => c.id === 61));

  // Triple hit & miss
  g.players[1].hand = [{ id: 70, t: 'blend' }];
  g.players[0].hand = [{ id: 71, t: 'spork' }, { id: 72, t: 'spork' }, { id: 73, t: 'tape' }];
  assert(ekAct(g, 0, { a: 'play', ids: [71, 72, 73], target: 1, want: 'blend' }, R));
  assert(ekResolve(g, R));
  assert(g.players[0].hand.some(c => c.id === 70));

  // Five different takes chosen card from discard
  g.discard = [{ id: 88, t: 'push' }];
  g.players[0].hand = [
    { id: 81, t: 'skip' }, { id: 82, t: 'flip' }, { id: 83, t: 'blend' }, { id: 84, t: 'peek' }, { id: 85, t: 'crumb' },
  ];
  assert(ekAct(g, 0, { a: 'play', ids: [81, 82, 83, 84, 85], pick: 88 }, R));
  assert(ekResolve(g, R));
  assert(g.players[0].hand.some(c => c.id === 88));

  // Odd Nope cancels; double (even) Nope restores
  g.cur = 0; g.turns = 1; g.pend = null;
  g.players[0].hand = [{ id: 100, t: 'skip' }, { id: 103, t: 'nuh' }];
  g.players[2].hand = [{ id: 101, t: 'nuh' }];
  assert(ekAct(g, 0, { a: 'play', ids: [100] }, R));
  assert(ekAct(g, 2, { a: 'nuh', pid: g.pend.id }, R));
  assert(ekAct(g, 0, { a: 'nuh', pid: g.pend.id }, R));
  assert(ekResolve(g, R));
  assert.equal(g.cur, 1);
});

test('ekTimeout auto-resolves pending actions and boom auto-defuses', () => {
  const g = freshGame(['A', 'B'], false);
  g.cur = 0; g.turns = 1; g.pend = null;
  g.deck = [{ id: 200, t: 'boom' }, { id: 201, t: 'skip' }];
  ekDraw(g, false);
  assert.equal(g.pend.k, 'boom');
  assert(ekTimeout(g, R));
  assert.equal(g.pend.k, 'put');
  assert(ekTimeout(g, R));
  assert.equal(g.pend, null);
  assert.equal(g.cur, 1);
});
