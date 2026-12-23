const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { test } = require('node:test');

const html = fs.readFileSync('index.html', 'utf8');
const src =
  html.slice(html.indexOf('// ---- 20 Questions:'), html.indexOf('// ---- Exploding Kittens rules.')) +
  '\nglobalThis.tq={PEOPLE,tqAnswer,tqIsName,TQ_REFUSE};';
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(src, ctx);
const { PEOPLE, tqAnswer, TQ_REFUSE } = ctx.tq;

// Invented singer whose Wikipedia article mentions a film role involving crime/etc.
const singer = {
  name: 'Alex Sample',
  male: true,
  female: false,
  born: { y: 1990, m: 5, d: 10 },
  died: null,
  by: 1990,
  dy: null,
  alive: true,
  countries: ['united states'],
  occ: ['singer'],
  sport: [],
  place: ['chicago'],
  schools: [],
  teams: [],
  spouses: 1,
  kids: 0,
  cm: 180,
  desc: 'american singer',
  lead: 'alex sample is an american singer who played a role in a film about a murder and a prison break.',
  first: 'alex sample is an american singer',
  cats: ['living people', 'american singers'],
  catText: 'living people ; american singers',
  text: ' alex sample starred in a film where his character was arrested, sent to jail, used drugs, went bankrupt, and had an affair in a scandal. ',
};

const REFUSAL = "I can't tell that one. It was free.";

const sensitive = [
  // crime
  'Are they a criminal?',
  'Did they commit a crime?',
  'Were they convicted of fraud?',
  'Did they rob a bank?',
  'Are they facing a lawsuit?',
  'Were they charged with tax evasion?',
  'Did they get caught stealing money?',
  'Did they drive drunk?',
  // arrest
  'Were they arrested?',
  'Were they never arrested?',
  'Have they been detained by police?',
  'Do they have a mugshot?',
  // prison
  'Have they been to jail?',
  'Did they spend time in prison?',
  'Were they locked up?',
  'Have they ever been behind bars?',
  // violence
  'Did they kill someone?',
  'Did they murder someone?',
  'Did they murder someone in a film?',
  'Are they violent?',
  'Did they assault someone?',
  'Did they beat someone up?',
  // abuse
  'Did they abuse anyone?',
  'Were they accused of harassment?',
  'Did they have a restraining order?',
  // drugs
  'Do they do drugs?',
  'Have they used cocaine?',
  'Did they overdose?',
  'Were they caught doping?',
  // addiction
  'Did they go to rehab?',
  'Do they have an addiction?',
  'Are they addicted to alcohol?',
  'Did they have a gambling problem?',
  // health
  'Do they have cancer?',
  'Were they hospitalized?',
  'Do they have mental health issues?',
  'Did they have a stroke?',
  'Are they pregnant?',
  'Did they suffer from depression?',
  // affairs
  'Did they have an affair?',
  'Did they cheat on their spouse?',
  'Did they have a secret relationship?',
  // scandals
  'Were they involved in a scandal?',
  'Were they impeached?',
  'Did they face allegations?',
  'Was there a controversy about them?',
  // money trouble
  'Did they go bankrupt?',
  'Are they in debt?',
  'Do they have money trouble?',
  'Have they ever been homeless?',
  'Are they broke?',
];

test('tqAnswer refuses sensitive topics before word matching runs', () => {
  for (const q of sensitive) {
    assert.deepEqual(tqAnswer(singer, q), { free: REFUSAL }, `Expected refusal for: ${q}`);
  }
});

test('tqAnswer still answers normal trivia questions and does not refuse PEOPLE names', () => {
  assert.deepEqual(tqAnswer(singer, 'Are they alive?'), { a: 'Yes' });
  assert.deepEqual(tqAnswer(singer, 'Are they a singer?'), { a: 'Yes' });
  assert.deepEqual(tqAnswer(singer, 'Are they American?'), { a: 'Yes' });
  assert.equal(tqAnswer(singer, 'Did they break a record?').free, undefined);
  assert.equal(tqAnswer(singer, 'Did they steal bases?').free, undefined);
  assert.equal(tqAnswer(singer, 'Are they in a drama movie?').free, undefined);
  assert.equal(tqAnswer(singer, 'Are they divorced?').free, undefined);
  assert.equal(tqAnswer(singer, 'Are they rich?').free, undefined);
  assert.equal(tqAnswer(singer, 'Were they alive in 2005?').a, 'Yes');
  for (const p of PEOPLE) {
    assert.equal(TQ_REFUSE.test(' ' + p.n.toLowerCase() + ' '), false, `PEOPLE name hit TQ_REFUSE: ${p.n}`);
  }
});

test('nickname labels, relay notices, and about.html link are present', () => {
  const notice = 'Use a nickname. Names and answers pass through public relays, so other people could read them.';
  assert(!html.includes('aria-label="Your name"'));
  assert(!html.includes('placeholder="Your name"'));
  assert(html.includes('aria-label="Nickname"'));
  assert(html.includes('placeholder="Nickname"'));
  assert.equal(html.split(notice).length - 1, 2, 'Expected relay notice under both nickname and team name inputs');
  assert(html.includes('<a href="about.html" style="color:var(--soft)">About, privacy and credits</a>'));
  assert(fs.existsSync('about.html'));
});
