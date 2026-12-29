const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const policy = file => {
  const html = fs.readFileSync(file, 'utf8');
  const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
  assert(m, `${file} has no security policy`);
  assert(m.index < html.search(/<(link|script|style)\b/), `${file}: the policy must come before anything loads`);
  const rules = Object.fromEntries(m[1].split(';').map(r => r.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));
  return { html, rules };
};

for (const file of ['index.html', 'geo.html', 'about.html']) {
  test(`${file} blocks everything that is not listed`, () => {
    const { html, rules } = policy(file);
    assert.deepEqual(rules['default-src'], ["'none'"]);
    assert.deepEqual(rules['object-src'], ["'none'"]);
    assert.deepEqual(rules['base-uri'], ["'none'"]);
    assert(!rules['script-src'].some(s => ["'unsafe-eval'", 'https:', 'http:', '*'].includes(s)), 'script-src is too open');
    // A new or updated script must be added to the policy too, or the browser refuses it.
    for (const [, url] of html.matchAll(/<(?:script|link rel="modulepreload")\b[^>]*?(?:src|href)="(https:[^"]+)"/g)) {
      assert(rules['script-src'].some(s => s.startsWith('https:') && url.startsWith(s)), `${url} is not allowed by the policy`);
    }
  });
}

test('every message service is allowed by the policy', () => {
  for (const file of ['index.html', 'geo.html']) {
    const { html, rules } = policy(file);
    const urls = [...html.matchAll(/'(wss:\/\/[^/']+)\/mqtt'/g)].map(m => m[1]);
    assert.equal(urls.length, 3);
    for (const u of urls) assert(rules['connect-src'].includes(u), `${file}: ${u} is not allowed`);
  }
});

test('sign-in may open the Firebase project it is set up for', () => {
  const domain = fs.readFileSync('geo-auth.js', 'utf8').match(/authDomain: '([^']+)'/)[1];
  assert.deepEqual(policy('geo.html').rules['frame-src'], ['https://' + domain]);
});

test('the map worker may load, or the map has no countries, borders or sea', () => {
  const html = fs.readFileSync('geo.html', 'utf8');
  const lib = html.match(/from '(https:\/\/unpkg\.com\/maplibre-gl@[\d.]+\/)dist/)[1];
  const allowed = html.match(/worker-src ([^;]+);/)[1].split(' ');
  assert(allowed.includes('blob:'), 'the worker starts from a blob');
  assert(allowed.includes(lib), 'the blob imports the worker file from the map library');
});
