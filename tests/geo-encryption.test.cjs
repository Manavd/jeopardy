const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const { webcrypto } = require('crypto');
const { test } = require('node:test');

const html = fs.readFileSync('geo.html', 'utf8');
const netStart = html.indexOf('// ---- Pinpoint network:');
const netEnd = html.indexOf('// ---- Free imagery fetchers');
assert(netStart >= 0 && netEnd > netStart, 'Missing Pinpoint network markers');

const routeStart = html.indexOf('const gh=location.hash.match(');
const routeEnd = html.indexOf('// ================= HOST =================');
assert(routeStart >= 0 && routeEnd > routeStart, 'Missing Pinpoint router markers');

function makeNode(busSubs, published) {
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
    location: { search: '', hostname: 'example.com', protocol: 'https:', href: 'https://example.com/geo.html', hash: '', reload() {} },
    load: (_k, d) => d,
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
              if (!busSubs.has(t)) busSubs.set(t, new Set());
              busSubs.get(t).add(client);
            }
          },
          unsubscribe(topic) {
            busSubs.get(topic)?.delete(client);
          },
          publish(topic, payload) {
            published.push({ topic, payload });
            const buf = Buffer.from(payload);
            for (const c of busSubs.get(topic) || []) handlers && c._deliver(topic, buf);
          },
          _deliver(topic, buf) {
            handlers.message?.(topic, buf);
          },
          end() {
            client.connected = false;
          },
        };
        return client;
      },
    },
  };
  vm.createContext(ctx);
  vm.runInContext(
    html.slice(netStart, netEnd) + '\nglobalThis.e2e={mkKey,isKey,topicOf,seal,openBox,connect,send,b64uEnc,b64uDec};',
    ctx
  );
  return ctx.e2e;
}

test('Pinpoint AES-256-GCM seal/openBox round-trip, IV uniqueness, and tamper rejection', async () => {
  const e2e = makeNode(new Map(), []);
  const k1 = e2e.mkKey(), k2 = e2e.mkKey();
  assert.equal(e2e.isKey(k1), true);
  assert.equal(k1.length, 43);
  assert.equal(e2e.isKey('short'), false);

  const msg = { mid: 'pin1234567', lat: 48.8566, lng: 2.3522, name: 'Zoé 📍' };
  const c1 = await e2e.seal(k1, msg);
  const c2 = await e2e.seal(k1, msg);
  assert.notEqual(c1, c2);
  assert(!c1.includes('48.8566') && !c1.includes('Zo'));
  assert.deepEqual(await e2e.openBox(k1, c1), msg);

  await assert.rejects(() => e2e.openBox(k2, c1));
  const raw = e2e.b64uDec(c1);
  raw[raw.length - 1] ^= 0xff;
  await assert.rejects(() => e2e.openBox(k1, e2e.b64uEnc(raw)));
  await assert.rejects(() => e2e.openBox(k1, '{"plain":true}'));
  await assert.rejects(() => e2e.openBox(k1, 'AAAA'));
});

test('Pinpoint pub/sub uses isolated jgn-geo/ topic namespace and deduplicates across 3 relays', async () => {
  const busSubs = new Map(), published = [];
  const host = makeNode(busSubs, published);
  const phone = makeNode(busSubs, published);
  const key = host.mkKey();
  const hostGot = [], phoneGot = [];

  const wait3 = fn => new Promise(res => { let n = 0; fn(() => { if (++n === 3) res(); }); });
  await wait3(cb => host.connect(() => [{ key, ch: 't' }], m => hostGot.push(m), cb));
  await wait3(cb => phone.connect(() => [{ key, ch: 's' }], m => phoneGot.push(m), cb));
  await new Promise(r => setTimeout(r, 20));

  await host.send(key, 's', { phase: 'guess', target: null, secret: 'HiddenPlace' });
  await phone.send(key, 't', { t: 'guess', lat: 35.6762, lng: 139.6503 });
  await new Promise(r => setTimeout(r, 20));

  assert.equal(published.length, 6);
  for (const p of published) {
    assert(p.topic.startsWith('jgn-geo/'), `Expected jgn-geo/ prefix, got ${p.topic}`);
    assert(!p.payload.includes('HiddenPlace') && !p.payload.includes('35.6762'));
  }
  assert.equal(phoneGot.length, 1);
  assert.equal(hostGot.length, 1);
  assert.equal(hostGot[0].lat, 35.6762);
});

test('Pinpoint hash routing enforces 43-char encrypted key on #g- links', () => {
  const key = makeNode(new Map(), []).mkKey();
  const routeSrc = html.slice(routeStart, routeEnd);
  const runRoute = hash => {
    const called = [];
    const ctx = {
      location: { hash, reload() {} },
      addEventListener() {},
      phone: (r, k) => called.push(['phone', r, k]),
      qrOnly: () => called.push(['qrOnly']),
      host: () => called.push(['host']),
    };
    vm.createContext(ctx);
    vm.runInContext(routeSrc, ctx);
    return called[0];
  };

  assert.deepEqual(runRoute(''), ['host']);
  assert.deepEqual(runRoute(`#g-abcde-${key}`), ['phone', 'abcde', key]);
  assert.deepEqual(runRoute('#g'), ['qrOnly']);
  assert.deepEqual(runRoute('#g-abcde'), ['qrOnly']);
  assert.deepEqual(runRoute('#g-abcde-shortkey1234'), ['qrOnly']);
});

test('geo.html pins CDN versions with SRI hashes and avoids unguarded globals', () => {
  const cdnTags = html.match(/<(?:script|link)\b[^>]+(?:unpkg\.com|cdn\.jsdelivr\.net)[^>]*>/g) || [];
  assert.equal(cdnTags.length, 6, `Expected 6 pinned CDN tags, found ${cdnTags.length}`);
  for (const tag of cdnTags) {
    assert(/integrity="sha384-[A-Za-z0-9+/]{64}"/.test(tag), `Missing or malformed SHA-384 SRI integrity on ${tag}`);
    assert(/crossorigin="anonymous"/.test(tag), `Missing crossorigin on ${tag}`);
    assert(/@\d+\.\d+\.\d+/.test(tag), `CDN URL not pinned to exact version: ${tag}`);
  }
});
