// Self-test for the GitHub token rules in check-datasets.js (#482): the token goes only to
// api.github.com, only as a retry after an anonymous rate limit, and never into a report.
// Run: node scripts/gh-token-selftest.mjs   (no network; fetch is stubbed)
import assert from 'node:assert/strict'; import fs from 'node:fs';
const source = fs.readFileSync(new URL("./check-datasets.js", import.meta.url), 'utf8');
// Each anchor is required. `indexOf` returns -1 for a marker that has moved, and `slice(start,
// -1)` then quietly returns almost the whole file -- including its top-level `await`, which
// `new Function` cannot parse, so the harness died with a SyntaxError about a line it was never
// meant to read. That is what adding a parameter to `probe()` did; the anchor no longer matched
// and the failure pointed somewhere else entirely. The end anchor also stops at the parameter
// list now, so adding another option cannot repeat it.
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
// `pinnedRequest` is the transport (#718) and sits above the slice; it is stood in for by the stubbed
// global `fetch`, which is what every case here drives. The pin itself is tested in
// settle-probe-selftest.mjs.
const probeOnce = new Function('rejectIfInternal', 'pinnedRequest', impl + 'const TIMEOUT_MS=100;const MAX_REDIRECTS=5;const UA="t";const LOGIN_RE=/(?:login)/i;const LOGIN_QUERY_RE=/(?:login)/i;return probeOnce;')(async () => null, (u, init) => fetch(u, init));
let sent = [];
const run = async (url, responder) => { sent = []; globalThis.fetch = async (u, o) => { const h = new Headers(o.headers); sent.push({ u, auth: h.get('authorization') }); return responder(u, h); }; return probeOnce(url); };
const J = { 'content-type': 'application/json' };
const GH = 'https://api.github.com/repos/a/b/tags';
process.env.GITHUB_TOKEN = 'tok123';
let r, bad = 0; const check = (name, cond) => { if (!cond) { bad++; console.log('FAIL', name, JSON.stringify(r), JSON.stringify(sent)); } };
r = await run(GH, () => new Response('[]', { status: 200, headers: J }));
check('A anon 200 ok, no auth', r.state === 'ok' && sent.every(s => !s.auth) && !r.authenticated);
r = await run(GH, (u, h) => new Response('{}', { status: h.get('authorization') ? 200 : 401, headers: J }));
check('B login-gated endpoint stays dead, token never sent', r.state === 'dead' && sent.every(s => !s.auth));
r = await run(GH, (u, h) => h.get('authorization') ? new Response('[]', { status: 200, headers: J }) : new Response('{}', { status: 403, headers: { ...J, 'x-ratelimit-remaining': '0' } }));
check('C rate limit -> authenticated retry ok, marked', r.state === 'ok' && r.authenticated === true && sent.filter(s => s.auth).length === 1 && sent.at(-1).auth === 'Bearer tok123');
r = await run('https://example.org/x', (u, h) => new Response('{}', { status: 403, headers: { ...J, 'x-ratelimit-remaining': '0' } }));
check('D other host rate-limit-shaped 403: no token', sent.every(s => !s.auth));
r = await run(GH, (u, h) => h.get('authorization') ? Response.redirect('https://example.org/elsewhere', 302) : new Response('{}', { status: 403, headers: { ...J, 'retry-after': '60' } }));
// `.every()` over an empty list is true, and three api.github.com requests already satisfy the
// length check, so this passed even when the redirect was never followed at all -- a mutant that
// stopped at the authenticated 302 scored a clean run. It now requires a request to actually
// reach the off-host target before asserting anything about it.
const offHost = () => sent.filter(s => !s.u.startsWith('https://api.github.com'));
check('E authenticated retry redirects off-host: next hop anonymous', offHost().length >= 1 && offHost().every(s => !s.auth));
process.env.GITHUB_TOKEN = 'bad\ntoken';
r = await run(GH, () => { throw new TypeError('Invalid header value: "Bearer bad\ntoken"'); });
check('F malformed token: no header, redacted', sent.every(s => !s.auth) && !JSON.stringify(r).includes('bad\\ntoken') && !JSON.stringify(r).includes('bad\ntoken'));
console.log(bad ? `${bad} FAILED` : 'all 6 cases pass');
process.exit(bad ? 1 : 0);
