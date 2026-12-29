const page = require('./page.cjs');
const vm = require('vm');
const assert = require('assert');
const { test } = require('node:test');

const html = page('geo.html');
const src =
  html.slice(html.indexOf('// ---- Pinpoint rules.'), html.indexOf('// ---- Pinpoint network:')) +
  '\nglobalThis.geo={GEO_MAX_PLAYERS,GEO_COLORS,GEO_SPOTS,geoValidCoord,geoDistKm,geoScore,geoFmtDist,geoInitials,geoFresh,geoJoin,geoPool,geoPickSpot,geoUse,geoStartRound,geoApplyGuess,geoUnlockGuess,geoReveal,geoNext,geoRank,geoTimeout,geoWoke,geoPublicView,geoAway,geoWrapLng,geoAllIn,geoFreshMsg,geoPlace,geoRecap,geoCleanState};';
const ctx = { console, Date, Math };
vm.createContext(ctx);
vm.runInContext(src, ctx);
const g = ctx.geo;

test('geoDistKm computes Haversine distances accurately including antimeridian and invalid coords', () => {
  assert.equal(g.geoDistKm({ lat: 48.8584, lng: 2.2945 }, { lat: 48.8584, lng: 2.2945 }), 0);
  const nyLon = g.geoDistKm({ lat: 40.7128, lng: -74.006 }, { lat: 51.5074, lng: -0.1278 });
  assert(nyLon > 5560 && nyLon < 5580, `Expected NYC-London ~5570 km, got ${nyLon}`);
  const cross = g.geoDistKm({ lat: 0, lng: 179.5 }, { lat: 0, lng: -179.5 });
  assert(cross > 110 && cross < 112, `Expected 1 deg at equator ~111 km across antimeridian, got ${cross}`);
  assert.equal(g.geoDistKm({ lat: 95, lng: 0 }, { lat: 0, lng: 0 }), Infinity);
  assert.equal(g.geoDistKm({ lat: 0, lng: NaN }, { lat: 0, lng: 0 }), Infinity);
  assert.equal(g.geoValidCoord(0, 180), true);
  assert.equal(g.geoValidCoord(0, 180.1), false);
});

test('geoScore scales smoothly by pack and caps at 5000 / 0', () => {
  assert.equal(g.geoScore(0, 'world'), 5000);
  assert.equal(g.geoScore(0.02, 'world'), 5000);
  assert.equal(g.geoScore(-1, 'world'), 0);
  assert.equal(g.geoScore(Infinity, 'world'), 0);
  const w100 = g.geoScore(100, 'world');
  const us100 = g.geoScore(100, 'us');
  assert(w100 > 4700 && w100 < 4800, `world 100km expected ~4756, got ${w100}`);
  assert(us100 < w100, 'smaller regional pack should penalize same km more strictly');
  assert(g.geoScore(15000, 'world') >= 0 && g.geoScore(15000, 'world') < 10);
});

test('geoJoin supports up to 12 players, handles duplicate long names, and allows reconnect', () => {
  const G = g.geoFresh('abcde', 'A'.repeat(43));
  for (let i = 0; i < g.GEO_MAX_PLAYERS; i++) {
    const cid = ('abcdefghijkl'[i]).repeat(12);
    const res = g.geoJoin(G, cid, 'AlexandriaLongName');
    assert.equal(res.ok, true, `Player ${i + 1} should join`);
  }
  assert.equal(G.players.length, 12);
  const names = new Set(G.players.map(p => p.name));
  assert.equal(names.size, 12, 'All 12 duplicate long names must be unique');
  // 13th player rejected
  assert.equal(g.geoJoin(G, 'm'.repeat(12), 'Extra').ok, false);
  // Existing player reconnects cleanly in lobby
  const re = g.geoJoin(G, 'a'.repeat(12), 'Renamed');
  assert.equal(re.ok, true);
  assert.equal(G.players[0].name, 'Renamed');
  assert.equal(G.players.length, 12);
  // Invalid cid rejected
  assert.equal(g.geoJoin(G, 'BAD', 'Test').ok, false);
});

test('geoPublicView hides target coordinates and place name until reveal', () => {
  const G = g.geoFresh('abcde', 'A'.repeat(43), { pack: 'world', rounds: 3, timer: 60 });
  const c1 = '111111111111', c2 = '222222222222';
  g.geoJoin(G, c1, 'Sam');
  g.geoJoin(G, c2, 'Kai');
  const secret = { n: 'Secret Tower, Mars', lat: 48.8584, lng: 2.2945 };
  const media = { kind: 'pano', url: 'https://example.com/p.jpg', by: 'Alice', src: 'Panoramax', href: 'https://panoramax.xyz', lic: 'etalab-2.0', licUrl: 'https://example.com/lic' };
  g.geoStartRound(G, secret, media, 1000);

  const pubDuring = g.geoPublicView(G, 2000);
  const sDuring = JSON.stringify(pubDuring);
  assert.equal(pubDuring.target, null);
  assert.equal(pubDuring.credit, null);
  assert(!sDuring.includes('Secret Tower'), 'Must not leak location name during guess phase');
  assert(!sDuring.includes('48.8584'), 'Must not leak latitude during guess phase');
  assert(!sDuring.includes('2.2945'), 'Must not leak longitude during guess phase');

  // Invalid / wrong-round guesses rejected
  assert.equal(g.geoApplyGuess(G, c1, 99, 48.8, 2.2).ok, false);
  assert.equal(g.geoApplyGuess(G, c1, 1, 91, 2.2).ok, false);

  // First guess accepted, not allIn yet
  const g1 = g.geoApplyGuess(G, c1, 1, 48.8584, 2.2945);
  assert.deepEqual(g1, { ok: true, allIn: false });
  // Unlock works before allIn
  assert.equal(g.geoUnlockGuess(G, c1, 1), true);
  assert.equal(G.players[0].guess.locked, false);
  g.geoApplyGuess(G, c1, 1, 48.8584, 2.2945);

  // Second guess far away triggers allIn
  const g2 = g.geoApplyGuess(G, c2, 1, 35.6762, 139.6503);
  assert.deepEqual(g2, { ok: true, allIn: true });

  // Timeout before deadline does nothing
  assert.equal(g.geoTimeout(G, 5000), false);
  assert.equal(g.geoReveal(G), true);

  const pubAfter = g.geoPublicView(G, 6000);
  assert.equal(pubAfter.target.name, 'Secret Tower, Mars');
  assert.equal(pubAfter.credit.by, 'Alice');
  assert.equal(g.geoRank(G)[0].name, 'Sam');
  assert.equal(g.geoRank(G)[0].score, 5000);
  assert(g.geoRank(G)[1].score < 100);
});

test('geoTimeout auto-reveals and geoNext advances to over on final round', () => {
  assert.equal(g.geoFresh('abcde', 'A'.repeat(43), { rounds: 1 }).rounds, 5);
  const G = g.geoFresh('abcde', 'A'.repeat(43), { rounds: 3, timer: 30 });
  g.geoJoin(G, '111111111111', 'Solo');
  for (let r = 1; r <= 3; r++) {
    g.geoStartRound(G, { n: 'Rome, Italy', lat: 41.9, lng: 12.5 }, { kind: 'photo' }, 1000 * r);
    assert.equal(g.geoTimeout(G, 1000 * r + 29999), false);
    assert.equal(g.geoTimeout(G, 1000 * r + 30000), true);
    assert.equal(G.phase, 'reveal');
    if (r < 3) assert.equal(g.geoNext(G), 'next');
  }
  assert.equal(G.players[0].score, 0);
  assert.equal(g.geoNext(G), true);
  assert.equal(G.phase, 'over');
});

test('geo.html packs are populated and privacy/UI wording rules hold', () => {
  for (const pack of ['world', 'landmarks', 'eu', 'us']) {
    assert(g.geoPool(pack).length >= 12, `Expected >=12 spots in ${pack}, got ${g.geoPool(pack).length}`);
  }
  assert(html.includes('Scan with your phone camera to join.'));
  assert(html.includes('<p class="note">Use a nickname.</p>'));
  assert(!html.includes('—') && !html.includes('←') && !html.includes('→'));
  const uiPart = html.slice(html.indexOf('// ================= ROUTER'));
  for (const word of [/\bencrypted\b/i, /\bencrypt\b/i, /\brelay\b/i, /\bmqtt\b/i, /\baes\b/i]) {
    assert(!word.test(uiPart), `Found technical word ${word} in geo.html UI`);
  }
});

test('kicking a player and joining a new one keeps all 12 pin colors unique, and seq stays monotonic', () => {
  const G = g.geoFresh('abcde', 'A'.repeat(43));
  for (let i = 0; i < 12; i++) {
    g.geoJoin(G, 'abcdefghijkl'[i].repeat(12), 'P' + i);
  }
  const removedColor = G.players[2].color;
  G.players.splice(2, 1);
  assert.equal(g.geoJoin(G, 'z'.repeat(12), 'New').ok, true);
  assert.equal(G.players[11].color, removedColor, 'New player should reuse the freed color');
  assert.equal(new Set(G.players.map(p => p.color)).size, 12, 'All 12 colors must remain unique');

  // Ties break by totalKm then name (matching phone rankOf())
  G.players = [
    { cid: '1'.repeat(12), name: 'Zara', color: '#111111', score: 1000, totalKm: 50, guess: null, last: null },
    { cid: '2'.repeat(12), name: 'Amy', color: '#222222', score: 1000, totalKm: 50, guess: null, last: null },
    { cid: '3'.repeat(12), name: 'Ben', color: '#333333', score: 1000, totalKm: 25, guess: null, last: null },
  ];
  assert.deepEqual(g.geoRank(G).map(p => p.name), ['Ben', 'Amy', 'Zara']);

  // seq advances strictly even if clock moves backwards
  G.seq = 9000;
  const p1 = g.geoPublicView(G, 1000);
  const p2 = g.geoPublicView(G, 500);
  assert.equal(p1.seq, 9001);
  assert.equal(p2.seq, 9002);
});

test('loadSpot filters unsafe/spoiler imagery and falls back between Panoramax and Wikimedia Commons', async () => {
  const helperStart = html.indexOf('const safeUrl=');
  const helperEnd = html.indexOf('// ---- MapLibre & Pannellum helpers');
  assert(helperStart >= 0 && helperEnd > helperStart);
  const helperSrc = html.slice(helperStart, helperEnd) + '\nglobalThis.img={safeUrl,loadSpot,pinInk};';
  const calls = [];
  const makeImg = mockFetch => {
    const c = {
      console, Date, Math, Array, Object, Set, Map, JSON, Promise, Error, Number, String, RegExp, URL,
      AbortSignal: { timeout: () => undefined },
      randInt: () => 0,
      fetch: async u => { calls.push(u); return mockFetch(u); },
    };
    vm.createContext(c);
    vm.runInContext(helperSrc, c);
    return c.img;
  };

  // Panoramax fails with 500 -> falls back to Wikimedia Commons and rejects javascript:/spoiler/small entries
  const img = makeImg(async u => {
    if (u.includes('api.panoramax.xyz')) return { ok: false, status: 500 };
    return {
      ok: true,
      json: async () => ({
        query: {
          pages: {
            1: { title: 'File:City map.jpg', imageinfo: [{ mime: 'image/jpeg', width: 1200, height: 800, url: 'https://upload.wikimedia.org/a.jpg' }] },
            2: { title: 'File:Bad scheme.jpg', imageinfo: [{ mime: 'image/jpeg', width: 1200, height: 800, url: 'javascript:alert(1)' }] },
            3: { title: 'File:Tiny icon.jpg', imageinfo: [{ mime: 'image/jpeg', width: 200, height: 200, url: 'https://upload.wikimedia.org/b.jpg' }] },
            4: {
              title: 'File:Skyline dusk.jpg',
              coordinates: [{ lat: 41.88, lon: -87.62 }],
              imageinfo: [{ mime: 'image/jpeg', width: 1280, height: 853, thumburl: 'https://upload.wikimedia.org/ok.jpg', descriptionurl: 'javascript:alert(2)', extmetadata: { Artist: { value: '<b>Jo</b>' }, LicenseShortName: { value: 'CC BY-SA 4.0' }, LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0/' } } }],
            },
          },
        },
      }),
    };
  });

  const got = await img.loadSpot({ n: 'Chicago, USA', lat: 41.88, lng: -87.62, d: 0.03, p: 1 });
  assert.equal(calls.length, 2);
  assert.equal(got.media.kind, 'photo');
  assert.equal(got.media.url, 'https://upload.wikimedia.org/ok.jpg');
  assert.equal(got.media.href, 'https://commons.wikimedia.org/');
  assert.equal(got.media.by, 'Jo');
  assert.equal(img.safeUrl('javascript:alert(1)', 'https://safe.example/'), 'https://safe.example/');
  assert.equal(img.pinInk('#e9c46a'), '#001d38');
  assert.equal(img.pinInk('#8338ec'), '#fff');
});

const A = 'a'.repeat(12), B = 'b'.repeat(12), C = 'c'.repeat(12);
const ROME = { n: 'Rome, Italy', lat: 41.9, lng: 12.5 };

test('an unlocked pin counts when time runs out, and a pin before the place loads does not', () => {
  const G = g.geoFresh('abcde', 'A'.repeat(43), { timer: 30 });
  g.geoJoin(G, A, 'Sam');
  g.geoJoin(G, B, 'Kai');
  G.phase = 'guess';
  assert.equal(g.geoApplyGuess(G, A, 0, 41.9, 12.5).ok, false, 'no target yet');
  g.geoStartRound(G, ROME, { kind: 'photo' }, 1000);
  assert.deepEqual({ ...g.geoApplyGuess(G, A, 1, 41.9, 12.5, false) }, { ok: true, allIn: false });
  assert.equal(g.geoTimeout(G, 31000), true);
  assert.equal(G.players[0].score, 5000);
  assert.equal(G.players[1].score, 0);
  assert.equal(g.geoAway(G.players[1].last.km, 'mi'), 'No guess');
  assert.equal(g.geoAway(5, 'km'), '5.0 km away');
});

test('late, reordered and swapped-place pin messages are ignored', () => {
  const G = g.geoFresh('abcde', 'A'.repeat(43));
  g.geoJoin(G, A, 'Sam');
  g.geoStartRound(G, ROME, { kind: 'photo' }, 1000);
  const p = G.players[0], go = G.go;
  assert.equal(g.geoFreshMsg(G, p, { go, n: 10 }), true);
  assert.equal(g.geoFreshMsg(G, p, { go, n: 9 }), false, 'older draft after a lock');
  assert.equal(g.geoFreshMsg(G, p, { go, n: 10 }), false);
  assert.equal(g.geoFreshMsg(G, p, { go, n: Infinity }), false);
  G.round--; // host swaps the place inside the same round
  g.geoStartRound(G, ROME, { kind: 'photo' }, 2000);
  assert.equal(G.round, 1);
  assert.equal(g.geoFreshMsg(G, p, { go, n: 11 }), false, 'pin for the old place');
  assert.equal(g.geoFreshMsg(G, p, { go: G.go, n: 1 }), true, 'counter restarts for each place');
});

test('late arrivals can join a group game but not a solo one, and renames stay unique', () => {
  const G = g.geoFresh('abcde', 'A'.repeat(43));
  g.geoJoin(G, A, 'Sam');
  g.geoJoin(G, B, 'Kai');
  g.geoJoin(G, B, 'sam');
  assert.equal(G.players[1].name, 'sam 2');
  g.geoJoin(G, A, 'Sam');
  assert.equal(G.players[0].name, 'Sam', 'keeping your own name is not a clash');
  g.geoStartRound(G, ROME, { kind: 'photo' }, 1000);
  assert.equal(g.geoJoin(G, C, 'Late').ok, true);
  assert.equal(g.geoAllIn(G), false);
  G.solo = true;
  assert.equal(g.geoJoin(G, 'd'.repeat(12), 'Nope').ok, false);
});

test('changing the timer mid-round leaves this round alone, and loading is public until a place is ready', () => {
  const G = g.geoFresh('abcde', 'A'.repeat(43), { timer: 60 });
  g.geoJoin(G, A, 'Sam');
  G.phase = 'guess';
  assert.equal(g.geoPublicView(G, 1000).loading, true);
  g.geoStartRound(G, ROME, { kind: 'photo' }, 1000);
  G.timer = 0;
  const v = g.geoPublicView(G, 11000);
  assert.equal(v.loading, false);
  assert.equal(v.durMs, 60000);
  assert.equal(v.leftMs, 50000);
});

test('equal scores share a place and the recap finds the closest guess', () => {
  const ps = [{ score: 9 }, { score: 9 }, { score: 4 }];
  assert.deepEqual(ps.map(p => g.geoPlace(ps, p)), [1, 1, 3]);
  const G = g.geoFresh('abcde', 'A'.repeat(43));
  g.geoJoin(G, A, 'Sam');
  g.geoJoin(G, B, 'Kai');
  g.geoStartRound(G, ROME, { kind: 'photo' }, 1000);
  g.geoApplyGuess(G, B, 1, 41, 12);
  g.geoReveal(G);
  const [h] = g.geoRecap(G);
  assert.equal(h.name, 'Rome, Italy');
  assert.equal(h.best.name, 'Kai');
});

test('geoWrapLng brings repeated-world clicks back into range', () => {
  assert.equal(g.geoWrapLng(200), -160);
  assert.equal(g.geoWrapLng(-190), 170);
  assert.equal(g.geoWrapLng(180), 180);
  assert.equal(g.geoWrapLng(12.5), 12.5);
  assert.equal(g.geoValidCoord(0, g.geoWrapLng(545)), true);
});

test('geoCleanState keeps real host updates intact and strips injected markup', () => {
  const G = g.geoFresh('abcde', 'A'.repeat(43));
  g.geoJoin(G, A, 'Sam');
  g.geoStartRound(G, ROME, { kind: 'photo', by: 'x' }, 1000);
  g.geoApplyGuess(G, A, 1, 41, 12);
  g.geoReveal(G);
  const real = JSON.parse(JSON.stringify(g.geoPublicView(G, 2000)));
  assert.deepEqual(JSON.parse(JSON.stringify(g.geoCleanState(real))), real);
  const x = '<img src=x onerror=1>';
  const bad = g.geoCleanState({ ...real, round: x, rounds: x, players: [{ ...real.players[0], score: x, color: '"' + x, last: { km: x, pts: x } }] });
  assert(!JSON.stringify(bad).includes('onerror'));
  assert.equal(g.geoCleanState({ phase: x, players: [] }), null);
  assert.equal(g.geoCleanState({ phase: 'lobby' }), null);
});

test('geoPickSpot skips waiting places, avoids repeats, and starts over once a pack is used up', () => {
  const G = g.geoFresh('abcde', 'A'.repeat(43), { pack: 'us' });
  const n = g.geoPool('us').length, seen = new Set();
  for (let k = 0; k < n; k++) {
    const s = g.geoPickSpot(G, () => 0);
    assert(!seen.has(s.i), 'no repeats inside a pack');
    seen.add(s.i);
    g.geoUse(G, s.i);
  }
  const last = G.used[G.used.length - 1];
  const again = g.geoPickSpot(G, m => m - 1);
  assert.notEqual(again.i, last, 'not the same place twice in a row');
  g.geoUse(G, again.i);
  assert.deepEqual([...G.used], [again.i]);
  assert.equal(g.geoPickSpot(G, () => 0, new Set(g.geoPool('us').map(s => s.i))), null);
});

test('geoRace moves past failures, overtakes a stalled place, and gives up cleanly', async () => {
  const src = html.slice(html.indexOf('function geoRace('), html.indexOf('// ---- MapLibre & Pannellum helpers'));
  const c = { Promise, Error, setTimeout, clearTimeout, AbortController };
  vm.createContext(c);
  vm.runInContext(src + '\nglobalThis.geoRace=geoRace;', c);
  const picker = () => { let i = 0; return () => ({ i: i++ }); };

  const a = await c.geoRace(picker(), async s => { if (s.i < 2) throw Error('x'); return { ok: 1 }; });
  assert.equal(a.i, 2);

  let stalled, retries = 0;
  const b = await c.geoRace(picker(), (s, sig) => s.i === 0 ? new Promise(() => { stalled = sig; }) : Promise.resolve({}), { gap: 20, onRetry: () => retries++ });
  assert.equal(b.i, 1);
  assert.equal(retries, 1);
  assert.equal(stalled.aborted, true, 'the loser is cancelled');

  let calls = 0;
  await assert.rejects(c.geoRace(picker(), async () => { calls++; throw Error('x'); }));
  assert.equal(calls, 5);

  const ctl = new AbortController();
  const p = c.geoRace(picker(), () => new Promise(() => {}), { ctl });
  ctl.abort();
  await assert.rejects(p);
});

test('a round whose clock ran out while nobody was here starts its clock again', () => {
  const G = g.geoFresh('abcde', 'A'.repeat(43), { rounds: 3, timer: 30 });
  g.geoJoin(G, '111111111111', 'Solo');
  g.geoStartRound(G, { n: 'Rome, Italy', lat: 41.9, lng: 12.5 }, { kind: 'photo' }, 1000);
  assert.equal(g.geoWoke(G, 32000), false, 'a normal timeout is left alone');
  assert.equal(g.geoWoke(G, 36e5), true);
  assert.equal(G.deadline, 36e5 + 30000);
  assert.equal(g.geoTimeout(G, 36e5), false);
  G.deadline = 0; assert.equal(g.geoWoke(G, 72e5), false, 'rounds without a timer stay that way');
});
