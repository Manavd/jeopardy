const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { webcrypto } = require('crypto');
const { test } = require('node:test');

const html = fs.readFileSync('index.html', 'utf8');
const netStart = html.indexOf('// ---- network:');
const netEnd = html.indexOf('// replace the page but keep whatever somebody is typing');
assert(netStart >= 0 && netEnd > netStart);
const routeStart = html.indexOf('const jh=location.hash.match(');
const routeEnd = html.indexOf('// ================= LAUNCHER');
assert(routeStart >= 0 && routeEnd > routeStart);

function makeCtx(hash = '') {
  const brokers = [];
  const subs = new Map(); // topic -> Set<client>
  const published = [];
  const ctx = {
    crypto: webcrypto,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    Uint8Array,
    Map,
    Set,
    Array,
    Object,
    JSON,
    Promise,
    Error,
    btoa: s => Buffer.from(s, 'latin1').toString('base64'),
    atob: s => Buffer.from(s, 'base64').toString('latin1'),
    location: { search: '', hostname: 'example.com', hash, reload() {} },
    console,
    rid: n => Array.from(webcrypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''),
    mqtt: {
      connect() {
        const handlers = {};
        const client = {
          connected: true,
          on(ev, fn) {
            handlers[ev] = fn;
            if (ev === 'connect') setImmediate(fn);
          },
          subscribe(topics) {
            for (const t of [].concat(topics)) {
              if (!subs.has(t)) subs.set(t, new Set());
              subs.get(t).add(client);
            }
          },
          unsubscribe(topic) {
            subs.get(topic)?.delete(client);
          },
          publish(topic, payload) {
            published.push({ topic, payload });
            const buf = Buffer.from(payload);
            for (const c of subs.get(topic) || []) c._deliver(topic, buf);
          },
          _deliver(topic, buf) {
            handlers.message?.(topic, buf);
          },
          end() {
            client.connected = false;
          },
        };
        brokers.push(client);
        return client;
      },
    },
  };
  vm.createContext(ctx);
  vm.runInContext(
    html.slice(netStart, netEnd) + '\nglobalThis.e2e={mkKey,isKey,topicOf,seal,openBox,connect,send,b64uEnc,b64uDec};',
    ctx
  );
  return { e2e: ctx.e2e, published, subs, brokers };
}

test('AES-256-GCM key generation, round-trip, Unicode, large payloads, and IV uniqueness', async () => {
  const { e2e } = makeCtx();
  const k = e2e.mkKey();
  assert.equal(e2e.isKey(k), true);
  assert.equal(k.length, 43);
  assert.equal(e2e.b64uDec(k).length, 32);
  assert.equal(e2e.isKey('abcde'), false);
  assert.equal(e2e.isKey('short'), false);

  const msg = { mid: 'abc1234567', name: 'Alice', ans: 'Beyoncé 🎤', big: 'x'.repeat(20000) };
  const c1 = await e2e.seal(k, msg);
  const c2 = await e2e.seal(k, msg);
  assert.notEqual(c1, c2, 'Fresh IV should produce different ciphertexts');
  assert(!c1.includes('Alice') && !c1.includes('Beyonc'));
  assert.deepEqual(await e2e.openBox(k, c1), msg);
  assert.deepEqual(await e2e.openBox(k, c2), msg);
});

test('openBox rejects wrong key, tampered bytes, plaintext, and truncated inputs', async () => {
  const { e2e } = makeCtx();
  const k1 = e2e.mkKey();
  const k2 = e2e.mkKey();
  const ct = await e2e.seal(k1, { mid: '1234567890', secret: 'swordfish' });

  await assert.rejects(() => e2e.openBox(k2, ct));
  const raw = e2e.b64uDec(ct);
  raw[raw.length - 1] ^= 0xff;
  await assert.rejects(() => e2e.openBox(k1, e2e.b64uEnc(raw)));
  const badIv = e2e.b64uDec(ct);
  badIv[0] ^= 1;
  await assert.rejects(() => e2e.openBox(k1, e2e.b64uEnc(badIv)));
  await assert.rejects(() => e2e.openBox(k1, JSON.stringify({ mid: '1', secret: 'plain' })));
  await assert.rejects(() => e2e.openBox(k1, 'AAAA'));
});

test('topicOf is deterministic, key-specific, and hides room codes', async () => {
  const { e2e } = makeCtx();
  const k1 = e2e.mkKey();
  const k2 = e2e.mkKey();
  const t1a = await e2e.topicOf(k1);
  const t1b = await e2e.topicOf(k1);
  const t2 = await e2e.topicOf(k2);
  assert.equal(t1a, t1b);
  assert.notEqual(t1a, t2);
  assert.equal(t1a.length, 22);
});

test('encrypted pub/sub hides payloads, deduplicates across relays, isolates judge vs team, and rotates judge key', async () => {
  const busSubs = new Map(); // topic -> Set<client>
  const published = [];
  const makeNode = () => {
    const ctx = {
      crypto: webcrypto, URLSearchParams, TextEncoder, TextDecoder, Uint8Array, Map, Set, Array, Object, JSON, Promise, Error,
      btoa: s => Buffer.from(s, 'latin1').toString('base64'),
      atob: s => Buffer.from(s, 'base64').toString('latin1'),
      location: { search: '', hostname: 'example.com', hash: '', reload() {} },
      console,
      rid: n => Array.from(webcrypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''),
      mqtt: {
        connect() {
          const handlers = {};
          const client = {
            connected: true,
            on(ev, fn) { handlers[ev] = fn; if (ev === 'connect') setImmediate(fn); },
            subscribe(topics) { for (const t of [].concat(topics)) { if (!busSubs.has(t)) busSubs.set(t, new Set()); busSubs.get(t).add(client); } },
            unsubscribe(topic) { busSubs.get(topic)?.delete(client); },
            publish(topic, payload) {
              published.push({ topic, payload });
              const buf = Buffer.from(payload);
              for (const c of busSubs.get(topic) || []) c._deliver(topic, buf);
            },
            _deliver(topic, buf) { handlers.message?.(topic, buf); },
            end() { client.connected = false; },
          };
          return client;
        },
      },
    };
    vm.createContext(ctx);
    vm.runInContext(html.slice(netStart, netEnd) + '\nglobalThis.e2e={mkKey,topicOf,openBox,connect,send};', ctx);
    return ctx.e2e;
  };

  const host = makeNode(), phone = makeNode(), judge = makeNode();
  const teamKey = host.mkKey();
  let judgeKey = host.mkKey();
  const oldJudgeKey = judgeKey;
  const hostGot = [], phoneGot = [], judgeGot = [];

  const wait3 = fn => new Promise(res => { let n = 0; fn(() => { if (++n === 3) res(); }); });
  let rebind;
  await wait3(cb => { rebind = host.connect(() => [{ key: teamKey, ch: 't' }, { key: judgeKey, ch: 'jt' }], (m, k) => hostGot.push({ m, k }), cb); });
  await wait3(cb => phone.connect(() => [{ key: teamKey, ch: 's' }], m => phoneGot.push(m), cb));
  await wait3(cb => judge.connect(() => [{ key: judgeKey, ch: 'js' }], m => judgeGot.push(m), cb));
  // Let async syncSubs finish on all connected clients
  await new Promise(r => setTimeout(r, 20));

  const teamTid = await host.topicOf(teamKey);
  const judgeTid = await host.topicOf(judgeKey);
  assert.notEqual(teamTid, judgeTid);

  await host.send(teamKey, 's', { name: 'SecretTeam', ans: 'HiddenAnswer' });
  await host.send(judgeKey, 'js', { clue: 'JudgeOnlyClue', ans: 'JudgeOnlyAnswer' });
  await phone.send(teamKey, 't', { t: 'ans', v: 'PhoneAnswer' });
  await judge.send(oldJudgeKey, 'jt', { t: 'judge', a: 'ok' });
  await new Promise(r => setTimeout(r, 20));

  assert.equal(published.length, 12); // 4 messages x 3 relays
  for (const p of published) {
    assert(!p.payload.includes('SecretTeam') && !p.payload.includes('HiddenAnswer'));
    assert(!p.payload.includes('JudgeOnlyClue') && !p.payload.includes('PhoneAnswer'));
  }

  // Deduplicated across 3 relays & isolated between team and judge
  assert.equal(phoneGot.length, 1);
  assert.equal(phoneGot[0].name, 'SecretTeam');
  assert.equal(judgeGot.length, 1);
  assert.equal(judgeGot[0].clue, 'JudgeOnlyClue');
  assert.equal(hostGot.length, 2);
  assert.equal(hostGot.find(x => x.k === teamKey).m.v, 'PhoneAnswer');
  assert.equal(hostGot.find(x => x.k === oldJudgeKey).m.a, 'ok');

  // Cross-key decryption fails
  const teamPub = published.find(p => p.topic.endsWith('/s')).payload;
  const judgePub = published.find(p => p.topic.endsWith('/js')).payload;
  await assert.rejects(() => host.openBox(teamKey, judgePub));
  await assert.rejects(() => host.openBox(judgeKey, teamPub));

  // Rotate judge key and verify old judge messages are ignored while new judge key works
  judgeKey = host.mkKey();
  await rebind();
  await judge.send(oldJudgeKey, 'jt', { t: 'judge', a: 'stale' });
  await new Promise(r => setTimeout(r, 20));
  assert(!hostGot.some(x => x.m.a === 'stale'), 'Old judge key must be rejected after rebind');

  const newJudge = makeNode();
  await wait3(cb => newJudge.connect(() => [{ key: judgeKey, ch: 'js' }], () => {}, cb));
  await newJudge.send(judgeKey, 'jt', { t: 'judge', a: 'fresh' });
  await new Promise(r => setTimeout(r, 20));
  assert(hostGot.some(x => x.k === judgeKey && x.m.a === 'fresh'), 'New judge key should be accepted');
});

test('hash routing requires 43-char encrypted key for phone and judge links', () => {
  const { e2e } = makeCtx();
  const key = e2e.mkKey();
  const routeSrc = html.slice(routeStart, routeEnd);
  const runRoute = hash => {
    const called = [];
    const ctx = {
      location: { hash, reload() {} },
      addEventListener() {},
      setTimeout: fn => fn(),
      ephone: (r, k) => called.push(['ephone', r, k]),
      kittens: () => called.push(['kittens']),
      twenty: () => called.push(['twenty']),
      judge: (r, k) => called.push(['judge', r, k]),
      phone: (r, k) => called.push(['phone', r, k]),
      host: () => called.push(['host']),
      launcher: () => called.push(['launcher']),
      qrOnly: msg => called.push(['qrOnly', msg]),
    };
    vm.createContext(ctx);
    vm.runInContext(routeSrc, ctx);
    return called[0];
  };

  assert.deepEqual(runRoute(''), ['launcher']);
  assert.deepEqual(runRoute('#jeopardy'), ['host']);
  assert.deepEqual(runRoute('#20-questions'), ['twenty']);
  assert.deepEqual(runRoute('#exploding-kittens'), ['kittens']);
  assert.deepEqual(runRoute(`#j-abcde-${key}`), ['phone', 'abcde', key]);
  assert.deepEqual(runRoute(`#e-abcde-${key}`), ['ephone', 'abcde', key]);
  assert.deepEqual(runRoute(`#judge-abcde-${key}`), ['judge', 'abcde', key]);
  assert.deepEqual(runRoute('#j'), ['phone', '', '']);
  assert.deepEqual(runRoute('#j-abcde'), ['phone', '', '']);
  assert.deepEqual(runRoute('#e'), ['ephone', '', '']);
  assert.deepEqual(runRoute('#e-abcde'), ['ephone', '', '']);
  assert.equal(runRoute('#judge-abcde-shortkey1234')[0], 'qrOnly');
});
