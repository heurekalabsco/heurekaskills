// Self-test for what the SETTLE PASS asks a host, and what it accepts as a recovery.
//
// Reaches `probeOnce` the way scripts/gh-token-selftest.mjs does — by slicing check-datasets.js
// and evaluating it with `new Function`, with `fetch` and `rejectIfInternal` stubbed. That is
// the only way in: the checker refuses private addresses, so there is no local host to make
// flap, and three silencing paths lived in exactly this region.
//
// Run: node scripts/settle-probe-selftest.mjs   (no network)
import fs from 'node:fs';

const source = fs.readFileSync(new URL('./check-datasets.js', import.meta.url), 'utf8');
const at = (needle) => {
  const i = source.indexOf(needle);
  if (i < 0) {
    console.log(`FAIL anchor missing from check-datasets.js: ${needle}`);
    console.log('This harness slices the file by text. Update the anchor, do not widen the slice.');
    process.exit(1);
  }
  return i;
};
const impl = source.slice(at('function looksLikeLogin('), at('async function probe('));
const probeOnce = new Function('rejectIfInternal',
  `${impl}const TIMEOUT_MS=100;const MAX_REDIRECTS=5;const UA="t";const LOGIN_RE=/(?:login)/i;const LOGIN_QUERY_RE=/(?:login)/i;return probeOnce;`
)(async () => null);

let bad = 0;
const check = (name, cond, extra) => {
  if (cond) return;
  bad++;
  console.log(`FAIL ${name}${extra === undefined ? '' : ` — ${JSON.stringify(extra)}`}`);
};
const U = 'https://data.test/file.csv';
let seen = [];
const run = async (responder, opts) => {
  seen = [];
  globalThis.fetch = async (u, o) => {
    const h = new Headers(o.headers);
    seen.push({ method: o.method, range: h.get('range') });
    return responder(o.method, h.get('range'));
  };
  return probeOnce(U, opts);
};
const body = (s, init) => new Response(s, init);
const SETTLE = { verb: 'GET', requireBody: true };

// ---- what the settle pass must ASK ----

let r = await run((m) => body('x', { status: 200 }), SETTLE);
check('settle sends GET', seen.every((s) => s.method === 'GET'), seen);
check('settle sends NO Range header', seen.every((s) => s.range === null), seen);
check('settle never sends HEAD', !seen.some((s) => s.method === 'HEAD'), seen);

r = await run((m) => (m === 'HEAD' ? body(null, { status: 200 }) : body('x', { status: 200 })));
check('the FIRST pass still starts with HEAD', seen[0].method === 'HEAD', seen);
r = await run((m) => (m === 'HEAD' ? body(null, { status: 404 }) : body('x', { status: 200 })));
check('the first pass still falls back to a RANGED GET',
  seen.some((s) => s.method === 'GET' && s.range === 'bytes=0-0'), seen);

// ---- what the settle pass must ACCEPT as a recovery ----

r = await run(() => body('x', { status: 200 }), SETTLE);
check('200 with a body recovers', r.state === 'ok', r);
r = await run(() => body('x', { status: 206 }), SETTLE);
check('206 with a body recovers', r.state === 'ok', r);

// A host that has come back but does not implement Range. The whole reason the settle request
// drops the header: with it, every one of these answered an error and the finding never cleared.
for (const st of [400, 403, 404, 405, 406, 416, 501]) {
  r = await run((m, range) => (range ? body(null, { status: st }) : body('x', { status: 200 })), SETTLE);
  check(`a host that rejects Range still recovers (ranged ${st})`, r.state === 'ok', r);
}

// ---- what it must REFUSE ----

r = await run(() => body(null, { status: 204 }), SETTLE);
check('204 is not a recovery', r.state === 'dead' && /no body/.test(r.reason), r);
r = await run(() => body(null, { status: 205 }), SETTLE);
check('205 is not a recovery', r.state === 'dead' && /no body/.test(r.reason), r);
r = await run(() => body(new ReadableStream({ start(c) { c.error(new Error('reset')); } }), { status: 200 }), SETTLE);
check('200 with an errored body stream is not a recovery', r.state === 'dead' && /no body/.test(r.reason), r);
r = await run(() => body('', { status: 200 }), SETTLE);
check('200 with an empty body is not a recovery', r.state === 'dead' && /no body/.test(r.reason), r);
r = await run(() => body('x', { status: 404 }), SETTLE);
check('404 is still dead on the settle pass', r.state === 'dead' && r.status === 404, r);

// ---- the first pass must NOT require a body: that would be a new false alarm ----

r = await run((m) => (m === 'HEAD' ? body(null, { status: 200 }) : body('x', { status: 200 })));
check('the first pass accepts a HEAD 200 with no body', r.state === 'ok', r);
r = await run(() => body(null, { status: 204 }), { verb: 'GET' });
check('the first pass accepts 204 without requireBody', r.state === 'ok', r);

// ---- no credential may reach a reported field ----

// The redirect has to TERMINATE for these to reach the provenance path at all. Answering 302 to
// every request loops to MAX_REDIRECTS and returns a reason with no provenance in it, so the
// first version of these two cases passed whatever the code did — both mutations of the fields
// they name survived until the responder was made to stop redirecting.
const redirectThenEnd = (loc, finalStatus, finalBody) => {
  let hop = 0;
  return () => (hop++ === 0
    ? body(null, { status: 302, headers: { location: loc } })
    : body(finalBody, { status: finalStatus }));
};
r = await run(redirectThenEnd('https://cdn.test/get?ticket=SENTINEL', 404, 'nope'));
check('a redirect target is reported by HOST only, never with its query',
  !JSON.stringify(r).includes('SENTINEL'), r);
check('...and the host IS reported', r.via === 'cdn.test', r);
r = await run(redirectThenEnd('https://cdn.test/login?ticket=SENTINEL', 200, 'x'));
check('a login redirect reason carries no query either', !JSON.stringify(r).includes('SENTINEL'), r);
check('...and the login redirect is still detected', /login/.test(String(r.reason)), r);

console.log(bad ? `${bad} FAILED` : `settle probe self-test: all cases pass`);
process.exit(bad ? 1 : 0);
