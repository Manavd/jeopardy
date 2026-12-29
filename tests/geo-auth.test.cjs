const fs = require('fs');
const assert = require('assert');
const path = require('path');
const { pathToFileURL } = require('url');
const { test } = require('node:test');

async function loadMod() {
  return import(pathToFileURL(path.resolve('geo-auth.js')).href);
}

test('cleanNick, makeMatchId, and round2 enforce Firestore rule contracts', async () => {
  const { cleanNick, makeMatchId, round2 } = await loadMod();
  assert.equal(cleanNick('  Alice  '), 'Alice');
  assert.equal(cleanNick('1234567890123 X'), '1234567890123'); // no trailing space after slice(0,14)
  assert.equal(cleanNick('a@b.co'), 'ab.co');
  assert.equal(cleanNick('hi\nthere\t!'), 'hithere!');
  assert.equal(cleanNick('@@@\r\n'), 'Player');
  assert.equal(makeMatchId('ab23c', 1798490000123), 'ab23c-1798490000123');
  assert.equal(makeMatchId('BAD', 1798490000123), '');
  assert.equal(makeMatchId('ab23c', 123), '');
  assert.equal(round2(12.3456), 12.35);
  assert.equal(round2(-5), 0);
});

test('buildMatchDoc builds exact 13-field match doc and rejects invalid payloads', async () => {
  const { buildMatchDoc } = await loadMod();
  const doc = buildMatchDoc({
    matchId: 'ab23c-1798490000123',
    mode: 'solo',
    pack: 'world',
    rounds: 3,
    playerCount: 9,
    place: 4,
    totalKm: 1234.567,
    roundScores: [4800.4, 5200, -10],
  }, 'uid123', 'SERVER_TS');
  assert.equal(doc.ownerId, 'uid123');
  assert.equal(doc.game, 'pinpoint');
  assert.equal(doc.playerCount, 1);
  assert.equal(doc.place, 1);
  assert.deepEqual(doc.roundScores, [4800, 5000, 0]);
  assert.equal(doc.score, 9800);
  assert.equal(doc.maxScore, 15000);
  assert.equal(doc.totalKm, 1234.57);
  assert.equal(Object.keys(doc).length, 13);

  assert.equal(buildMatchDoc({ matchId: 'bad', mode: 'solo', pack: 'world', rounds: 3, roundScores: [1, 2, 3] }, 'uid'), null);
  assert.equal(buildMatchDoc({ matchId: 'ab23c-1798490000123', mode: 'solo', pack: 'world', rounds: 3, roundScores: [1, 2] }, 'uid'), null);
  assert.equal(buildMatchDoc({ matchId: 'ab23c-1798490000123', mode: 'solo', pack: 'mars', rounds: 3, roundScores: [1, 2, 3] }, 'uid'), null);
});

test('nextUserStats tracks solo vs multi wins, packs, bests, and rounding accurately', async () => {
  const { buildMatchDoc, nextUserStats } = await loadMod();
  const zero = nextUserStats(null, null, 'u1', '  Manav  ', 'T0');
  assert.equal(zero.gamesPlayed, 0);
  assert.equal(zero.lastMatchId, '');
  assert.equal(zero.lastMatchAt, null);
  assert.equal(Object.keys(zero).length, 13);

  const solo = buildMatchDoc({
    matchId: 'ab23c-1798490000001', mode: 'solo', pack: 'world', rounds: 3, totalKm: 100.12, roundScores: [3000, 4000, 2000],
  }, 'u1', 'T1');
  const s1 = nextUserStats(null, solo, 'u1', 'Manav', 'T1');
  assert.equal(s1.gamesPlayed, 1);
  assert.equal(s1.wins, 0); // solo never counts as room win
  assert.equal(s1.totalScore, 9000);
  assert.equal(s1.bestGameScore, 9000);
  assert.equal(s1.bestRoundScore, 4000);
  assert.deepEqual(s1.byPack.world, { games: 1, bestScore: 9000 });

  const multi1p = buildMatchDoc({
    matchId: 'ab23c-1798490000002', mode: 'multi', pack: 'world', rounds: 3, playerCount: 1, place: 1, totalKm: 50.33, roundScores: [4500, 1000, 1000],
  }, 'u1', 'T2');
  const s2 = nextUserStats(s1, multi1p, 'u1', 'Manav', 'T2');
  assert.equal(s2.wins, 0); // 1-player room does not count as room win
  assert.equal(s2.bestRoundScore, 4500);
  assert.equal(s2.totalKm, 150.45);
  assert.deepEqual(s2.byPack.world, { games: 2, bestScore: 9000 });

  const multiWin = buildMatchDoc({
    matchId: 'ab23c-1798490000003', mode: 'multi', pack: 'eu', rounds: 3, playerCount: 4, place: 1, totalKm: 20.55, roundScores: [4900, 4200, 3900],
  }, 'u1', 'T3');
  const s3 = nextUserStats(s2, multiWin, 'u1', 'Manav', 'T3');
  assert.equal(s3.gamesPlayed, 3);
  assert.equal(s3.wins, 1);
  assert.equal(s3.totalScore, 28500);
  assert.equal(s3.bestGameScore, 13000);
  assert.equal(s3.bestRoundScore, 4900);
  assert.equal(s3.totalKm, 171);
  assert.deepEqual(s3.byPack.eu, { games: 1, bestScore: 13000 });
});

test('formatFirestoreError returns valid JSON matching FirestoreErrorInfo', async () => {
  const { formatFirestoreError } = await loadMod();
  const parsed = JSON.parse(formatFirestoreError(new Error('Missing or insufficient permissions'), 'write', 'users/u1', {
    uid: 'u1', email: 'x@example.com', emailVerified: true, isAnonymous: false, providerData: [{ providerId: 'google.com', email: 'x@example.com' }],
  }));
  assert.equal(parsed.operationType, 'write');
  assert.equal(parsed.path, 'users/u1');
  assert.equal(parsed.authInfo.userId, 'u1');
  assert.equal(parsed.authInfo.providerInfo[0].providerId, 'google.com');
  assert(!JSON.stringify(parsed).includes('@'), 'email addresses must stay out of the console');
});

test('geo.html pins all 3 Firebase 11.10.0 modulepreloads with exact SHA-384 SRI and clean UI wording', () => {
  const html = fs.readFileSync('geo.html', 'utf8');
  const fbTags = html.match(/<link\b[^>]+www\.gstatic\.com\/firebasejs\/11\.10\.0\/[^>]*>/g) || [];
  assert.equal(fbTags.length, 3, `Expected 3 Firebase modulepreload tags, got ${fbTags.length}`);
  for (const tag of fbTags) {
    assert(/integrity="sha384-[A-Za-z0-9+/]{64}"/.test(tag), `Malformed SRI on ${tag}`);
    assert(/crossorigin="anonymous"/.test(tag), `Missing crossorigin on ${tag}`);
  }
  const uiPart = html.slice(html.indexOf('// ================= HOST ================='));
  for (const w of [/\bfirebase\b/i, /\bfirestore\b/i, /\boauth\b/i, /\buid\b/i, /\btoken\b/i]) {
    assert(!w.test(uiPart), `Found technical term ${w} in geo.html UI chrome`);
  }
  assert(!html.includes('—') && !html.includes('←') && !html.includes('→') && !html.includes('·'));
});

test('the home page fetches the same Firebase files that geo.html and geo-auth.js use', () => {
  const geo = fs.readFileSync('geo.html', 'utf8');
  const index = fs.readFileSync('index.html', 'utf8');
  const tags = [...geo.matchAll(/firebasejs\/([\d.]+)\/([\w-]+)\.js" integrity="(sha384-[^"]+)"/g)];
  assert.equal(tags.length, 3);
  for (const [, ver, name, sri] of tags) {
    assert(index.includes(`'${name}':'${sri}'`), `index.html hash for ${name} differs from geo.html`);
    assert(index.includes(`firebasejs/${ver}/`), 'index.html Firebase version differs from geo.html');
    assert(new RegExp(`FIREBASE_VER = '${ver.replace(/\./g, '\\.')}'`).test(fs.readFileSync('geo-auth.js', 'utf8')), 'geo-auth.js version differs');
  }
});
