// Self-test for what the settle pass ASKS a host, and what it accepts as a recovery.
//
// The answer to both is "exactly what the first pass asks and accepts". That is the point, and
// it is what this file pins: three audit rounds went into making the settle probe STRONGER than
// the first pass, and each attempt was either too weak in a new way or unbounded in cost. The
// first pass does not prove a file is fetchable — it sends HEAD, or at most a one-byte ranged
// GET, and never reads a body — so a stronger second test holds a URL that failed once to a
// higher standard than one that never failed at all.
//
// Reaches `probeOnce` the way scripts/gh-token-selftest.mjs does, by slicing check-datasets.js
// and evaluating it with `new Function` with `fetch` and `rejectIfInternal` stubbed. That is the
// only way in: the checker refuses private addresses, so there is no local host to make flap.
//
// Run: node scripts/settle-probe-selftest.mjs   (no network)
import fs from 'node:fs';
import { DATASET_URL_RE } from './lib.js';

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
  `${impl}const TIMEOUT_MS=100;const MAX_REDIRECTS=5;const UA="t";const LOGIN_RE=/(^|\\/)(login|signin|auth|session)(\\/|$)/i;const LOGIN_QUERY_RE=/(?:login)/i;return probeOnce;`
)(async () => null);

let bad = 0;
const check = (name, cond, extra) => {
  if (cond) return;
  bad++;
  console.log(`FAIL ${name}${extra === undefined ? '' : ` — ${JSON.stringify(extra)}`}`);
};
const U = 'https://data.test/file.csv';
let seen = [];
// `runFrom` exists for the authentication cases below, which have to start on api.github.com --
// that host is the only one `ghAuthHeader` will attach a token to. Every other case starts at U,
// so `run` keeps its old one-argument shape and nothing above had to change. The responder gains
// the request headers as a fourth argument, which lets a case answer differently to a
// credential-bearing request; responders that ignore it are unaffected.
const runFrom = async (start, responder) => {
  seen = [];
  globalThis.fetch = async (u, o) => {
    const h = new Headers(o.headers);
    seen.push({ u, method: o.method, range: h.get('range'), auth: h.get('authorization') });
    return responder(o.method, h.get('range'), u, h);
  };
  return probeOnce(start);
};
const run = (responder) => runFrom(U, responder);
const body = (s, init) => new Response(s, init);


// ---- ONE request shape. There is no settle-specific probe. ----

let r = await run((m) => (m === 'HEAD' ? body(null, { status: 200 }) : body('x', { status: 200 })));
check('starts with HEAD', seen[0].method === 'HEAD', seen);
check('a HEAD 200 needs nothing more', seen.length === 1 && r.state === 'ok', [seen, r]);

r = await run((m) => (m === 'HEAD' ? body(null, { status: 404 }) : body('x', { status: 200 })));
check('a HEAD in the fallback list retries as a RANGED GET',
  seen.some((s) => s.method === 'GET' && s.range === 'bytes=0-0'), seen);
check('and that GET succeeding means ok', r.state === 'ok', r);

r = await run((m) => (m === 'HEAD' ? body(null, { status: 404 }) : body(null, { status: 404 })));
check('404 to both verbs is dead', r.state === 'dead' && r.status === 404, r);

// Every status in the fallback list must still fall back, and only those.
for (const st of [400, 403, 404, 405, 406, 501]) {
  r = await run((m) => (m === 'HEAD' ? body(null, { status: st }) : body('x', { status: 200 })));
  check(`HEAD ${st} falls back to GET`, seen.some((s) => s.method === 'GET'), seen);
}
for (const st of [402, 410, 418, 451]) {
  r = await run((m) => (m === 'HEAD' ? body(null, { status: st }) : body('x', { status: 200 })));
  check(`HEAD ${st} does NOT fall back`, !seen.some((s) => s.method === 'GET'), seen);
}

// A 5xx or 429 is transient, not dead — probe() retries those, and the settle pass is for the
// statuses it does NOT retry.
for (const st of [429, 500, 503]) {
  r = await run(() => body(null, { status: st }));
  check(`HEAD ${st} is transient, not dead`, r.state === 'transient', r);
}

// ---- no credential may reach a reported field ----

// The redirect has to TERMINATE for these to reach the provenance path at all. Answering 302 to
// every request loops to MAX_REDIRECTS and returns a reason with no provenance in it, so an
// earlier version of these cases passed whatever the code did.
const redirectThenEnd = (loc, finalStatus, finalBody) => {
  let hop = 0;
  return () => (hop++ === 0
    ? body(null, { status: 302, headers: { location: loc } })
    : body(finalBody, { status: finalStatus, headers: { 'content-type': 'text/csv' } }));
};
r = await run(redirectThenEnd('https://cdn.test/get?ticket=QUERY_CANARY', 404, 'nope'));
check('a redirect target is reported by HOST only, never with its query',
  !JSON.stringify(r).includes('QUERY_CANARY'), r);
check('...and the host IS reported', r.via === 'cdn.test', r);

r = await run(redirectThenEnd('https://cdn.test/login/session/PATH_CANARY?ticket=QUERY_CANARY', 200, 'x'));
check('a login redirect carries neither its path nor its query',
  !JSON.stringify(r).includes('PATH_CANARY') && !JSON.stringify(r).includes('QUERY_CANARY'), r);
check('...and the login redirect is still detected', /login/.test(String(r.reason)), r);

const redirectThenEndCt = (loc, finalStatus, finalBody, ct) => {
  let hop = 0;
  return () => (hop++ === 0
    ? body(null, { status: 302, headers: { location: loc } })
    : body(finalBody, { status: finalStatus, headers: { 'content-type': ct } }));
};
r = await run(() => body(null, { status: 302, headers: { location: 'https://[' } }));
// The REASON, not just the verdict and the status. Changing this message to the
// no-Location-header one left this case green (audit of #709, finding 6): both are dead 302s, and
// the three unrelated statuses a probe can report do not distinguish them. The two are different
// host faults and a reader of the report acts on them differently, so the message is the assertion.
check('an unparseable Location reports the status, not the header',
  r.state === 'dead' && r.status === 302 && /unparseable Location/.test(String(r.reason))
    && !String(r.reason).includes('['), r);


// A 3xx with no Location at all is a DIFFERENT host fault from an unparseable one, and each must
// say which it was -- swapping the two messages is the mutation that found these cases wanting.
r = await run(() => body(null, { status: 302 }));
check('a 3xx with no Location header says so',
  r.state === 'dead' && r.status === 302 && /with no Location header/.test(String(r.reason)), r);


// ---- the response body is released, and the bound on how ----
//
// Removing `res.body?.cancel()` passed this suite until this case existed (finding 6). The stub
// records whether the stream was cancelled; the probe never reads a body, so leaving it open lets
// it outlive the timeout that was already cleared when the headers arrived.
{
  let cancelled = false;
  const stream = new ReadableStream({ cancel() { cancelled = true; } });
  seen = [];
  globalThis.fetch = async () => new Response(stream, { status: 200, headers: { 'content-type': 'text/csv' } });
  const rr = await probeOnce(U);
  // Microtask turn: `cancel()` is deliberately not awaited (see check-datasets.js), so the flag is
  // set on the next tick rather than before probeOnce returns.
  await new Promise((res) => setTimeout(res, 0));
  check('the response body is cancelled rather than left open', cancelled === true, [rr, cancelled]);
  check('...and the verdict is still read from the status', rr.state === 'ok' && rr.status === 200, rr);
}


// ---- the known bound, now MEASURED rather than only stated ----
//
// A HEAD 200 is accepted without ever issuing a GET, so a host answering HEAD 200 and GET 404
// would be reported healthy. That is #696, it is the FIRST pass's behaviour, and the settle pass
// inherits it rather than adding to it -- which is the whole reason it runs the same probe.
//
// THE SIZE OF THE EXPOSURE, swept 2026-12-27 over all 954 declared https:// URLs across 214
// skills (HEAD then a ranged GET at the declared URL, concurrency 6):
//
//   715 answered HEAD 200 -- the population where this short-circuit fires at all;
//     0 of those 715 answered the GET with a definitive non-2xx/3xx status.
//
// Nine looked like disagreements and none was: three biogrid URLs answered GET 429 and six EBI
// and zenodo URLs failed at the network. All nine returned 200 or 206 to a GET issued ALONE four
// seconds later, so what disagreed was the sweep's own back-to-back pair, not the host. Issuing
// the extra GET would therefore buy nothing measurable and cost 715 requests per run, four runs
// a day -- and this sweep shows a paired HEAD+GET is itself enough to trip a rate limiter, so it
// would turn clean rows into retries.
//
// The bound, stated rather than guarded: measured at the DECLARED URL only. A host answering
// HEAD 2xx and a failing GET at a REDIRECT TARGET is not covered by that sweep, and neither is
// any URL added since. Re-measure before relying on the zero.
r = await run((m) => (m === 'HEAD' ? body(null, { status: 200 }) : body(null, { status: 404 })));
check('KNOWN BOUND (#696): a HEAD 200 is accepted without a GET', r.state === 'ok' && seen.length === 1, [seen, r]);



// ---- #694: the authenticated flag must not outlive the hop that earned it ----
//
// `probeOnce` marks a verdict `authenticated` as soon as any hop sends a token, and the mark is
// sticky across the rest of the chain. That is deliberate and `applySettle` depends on it: a
// reader following the page has no token, so a URL answering 404 to the world and 200 to a
// credential is still unreachable for them, and such a result may not clear a finding.
//
// The flag outliving the hop is the defect. An authenticated 302 back to the DECLARED URL,
// followed by an anonymous success THERE, is a chain a tokenless reader can follow start to
// finish -- but it was still marked authenticated, so the first pass's 404 was kept and the run
// exited 1 on a reachable dataset, every night.
//
// Blast radius, confirmed from the frontmatter rather than inherited: `ghAuthHeader` attaches a
// token only when the host is exactly api.github.com, and of the 954 declared URLs exactly ONE
// is on that host (`human-gem`).
//
// THE ACCEPT CASE FIRST. It fails on the unfixed probe, which is how the issue was re-confirmed.
process.env.GITHUB_TOKEN = 'tok694';
const GH = 'https://api.github.com/repos/a/b/tags';
{
  // hop 0: anonymous HEAD is rate-limited -> authenticated GET -> 302 back to the SAME url.
  // hop 1: anonymous HEAD 405 -> the fallback's anonymous ranged GET -> 206. Nothing a reader
  //        could not do themselves.
  let hop = 0;
  r = await runFrom(GH, (m, range, u, h) => {
    if (hop === 0 && !h.get('authorization')) {
      return body('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ratelimit-remaining': '0' } });
    }
    if (hop === 0 && h.get('authorization')) {
      hop = 1;
      return body(null, { status: 302, headers: { location: GH } });
    }
    return m === 'HEAD' ? body(null, { status: 405 }) : body('x', { status: 206, headers: { 'content-type': 'text/csv' } });
  });
  check('#694 a chain returning to the declared URL and succeeding ANONYMOUSLY there is ok',
    r.state === 'ok', r);
  check('#694 ...and is NOT marked authenticated, so applySettle can clear a finding with it',
    r.authenticated === undefined, r);
  check('#694 ...and the final, verdict-bearing request carried no credential',
    seen.at(-1).auth === null, seen);
}
{
  // THE REFUSE CASE, unchanged: an authenticated redirect to a DIFFERENT download host. A
  // tokenless reader never gets past hop 0, so the 200 at the far end is not evidence for them
  // and the mark has to survive. This is the case the stickiness exists for; it must not regress.
  let hop = 0;
  r = await runFrom(GH, (m, range, u, h) => {
    if (hop === 0 && !h.get('authorization')) {
      return body('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ratelimit-remaining': '0' } });
    }
    if (hop === 0 && h.get('authorization')) {
      hop = 1;
      return body(null, { status: 302, headers: { location: 'https://cdn.test/f.csv' } });
    }
    return body('x', { status: 200, headers: { 'content-type': 'text/csv' } });
  });
  check('#694 an authenticated redirect to a DIFFERENT host stays marked authenticated',
    r.state === 'ok' && r.authenticated === true, r);
  check('#694 ...and still names the host it ended at', r.via === 'cdn.test', r);
}
{
  // A redirect AWAY and back again. The token was earned at hop 0 on the declared URL; the chain
  // leaves, comes back, and answers anonymously at the declared URL. Same reasoning as the accept
  // case, one hop longer, and it is the case that fails if the reset is written as "clear on the
  // first redirect" rather than "clear on returning to the start".
  let hop = 0;
  r = await runFrom(GH, (m, range, u, h) => {
    if (hop === 0 && !h.get('authorization')) {
      return body('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ratelimit-remaining': '0' } });
    }
    if (hop === 0 && h.get('authorization')) { hop = 1; return body(null, { status: 302, headers: { location: 'https://mirror.test/x' } }); }
    if (hop === 1) { hop = 2; return body(null, { status: 302, headers: { location: GH } }); }
    return body('x', { status: 200, headers: { 'content-type': 'text/csv' } });
  });
  check('#694 a chain that leaves and RETURNS to the declared URL is not marked authenticated',
    r.state === 'ok' && r.authenticated === undefined, r);
}
{
  // The control that says the reset is not simply deleting the flag: a chain that NEVER returns
  // and never sends a token is unmarked for the ordinary reason, and one that answers only to a
  // credential at a host that is not the start is marked. Without this, a mutation replacing the
  // reset with `authenticated = false` on every hop passes the three cases above.
  r = await runFrom(GH, () => body('[]', { status: 200, headers: { 'content-type': 'application/json' } }));
  check('#694 control: a plain anonymous 200 is ok and unmarked',
    r.state === 'ok' && r.authenticated === undefined && seen.every((s) => s.auth === null), [r, seen]);
}
{
  // THE DISCRIMINATING CONTROL. No redirect at all: the declared URL rate-limits the anonymous
  // request and answers the authenticated one. The verdict IS the credential's answer, so it must
  // stay marked -- and it does, because the reset runs at the TOP of a hop, before the request,
  // not after it. A reset written at the bottom of the loop body instead would clear the mark
  // here and launder a credential into a clean report. Every other #694 case passes either way.
  r = await runFrom(GH, (m, range, u, h) => (h.get('authorization')
    ? body('[]', { status: 200, headers: { 'content-type': 'application/json' } })
    : body('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ratelimit-remaining': '0' } })));
  check('#694 an authenticated answer AT the declared URL is still marked authenticated',
    r.state === 'ok' && r.authenticated === true, r);
}
{
  // The reset compares the WHOLE url, not the host, and this is the case that says so. An
  // authenticated 302 to a different PATH on api.github.com, answered anonymously there, is not
  // the declared URL and keeps the mark. Without this case, loosening the comparison to host
  // equality -- which looks equivalent and is a widening nobody measured -- passes everything.
  let hop = 0;
  r = await runFrom(GH, (m, range, u, h) => {
    if (hop === 0 && !h.get('authorization')) {
      return body('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ratelimit-remaining': '0' } });
    }
    if (hop === 0 && h.get('authorization')) { hop = 1; return body(null, { status: 302, headers: { location: 'https://api.github.com/repos/a/b/releases' } }); }
    return body('[]', { status: 200, headers: { 'content-type': 'application/json' } });
  });
  check('#694 a redirect to a different PATH on the same host keeps the mark (exact url, not host)',
    r.state === 'ok' && r.authenticated === true, r);
}
delete process.env.GITHUB_TOKEN;



// A redirect target carrying credentials in its userinfo. `new URL` accepts it, Node's `Request`
// constructor refuses it, and that throw used to escape as a transient: three retries later the
// run exited 0 having reported nothing, with the credential in the artifact and the log.
r = await run(() => body(null, { status: 302, headers: { location: 'https://u:USERINFO_CANARY@cdn.test/f/PATH_CANARY?ticket=QUERY_CANARY' } }));
check('a userinfo redirect is DEAD, not transient, and names the credential as the reason',
  r.state === 'dead' && r.status === 302 && /credentials in its userinfo/.test(String(r.reason)), r);
check('and carries no part of the URL but the host',
  !JSON.stringify(r).includes('USERINFO_CANARY') && !JSON.stringify(r).includes('PATH_CANARY') && !JSON.stringify(r).includes('QUERY_CANARY'), r);
check('and only one request was made, not three retries', seen.length === 1, seen);

// Password with no username, and username with no password. Checking only one of the two let a
// mutation through: the case above carries both, so it cannot tell them apart.
r = await run(() => body(null, { status: 302, headers: { location: 'https://:PASSWORD_CANARY@cdn.test/f' } }));
check('a password-only userinfo redirect is dead too, for the same reason',
  r.state === 'dead' && r.status === 302 && /credentials in its userinfo/.test(String(r.reason)), r);
check('and leaks no password', !JSON.stringify(r).includes('PASSWORD_CANARY'), r);
r = await run(() => body(null, { status: 302, headers: { location: 'https://USERNAME_CANARY@cdn.test/f' } }));
check('a username-only userinfo redirect is dead too, for the same reason',
  r.state === 'dead' && r.status === 302 && /credentials in its userinfo/.test(String(r.reason)), r);
check('and leaks no username', !JSON.stringify(r).includes('USERNAME_CANARY'), r);

// A content-type PARAMETER is host-supplied text and the reason is published.
r = await run(redirectThenEndCt('https://cdn.test/f', 200, '<html>x</html>',
  'text/html; profile="https://cdn.test/login/session/PATH_CANARY?ticket=QUERY_CANARY"'));
check('the HTML diagnostic quotes no part of the header',
  !JSON.stringify(r).includes('PATH_CANARY') && !JSON.stringify(r).includes('QUERY_CANARY'), r);
check('...and still reports the gating', r.state === 'dead' && /text\/html/.test(String(r.reason)), r);



// ---- #688, second half: an unreachable prober is not a dead dataset ----
//
// `rejectIfInternal` sits above the slice the harness evaluates, so it is sliced separately here
// with `net`, `dns` and DNS_ATTEMPTS injected. It is tested directly because its verdict is what
// `probeOnce` now returns whole, and because the distinction it draws -- a defect in the page
// versus a fact about our resolver -- is the entire fix.
const netmod = await import('node:net');
const guardImpl = source.slice(at('function isPrivateAddress('), at('function looksLikeLogin('));
// DNS_ATTEMPTS is 1 here so a throwing lookup is not retried three times with backoff; the retry
// itself is not what these cases are about.
const makeGuard = (lookup) => new Function('net', 'dns', 'DNS_ATTEMPTS',
  `${guardImpl}return rejectIfInternal;`)(netmod, { lookup }, 1);
const asUrl = (u) => new URL(u);

{
  // THE ACCEPT CASE FIRST: an ordinary public host resolving to an ordinary public address is
  // not refused at all. A guard that refused this would take the whole registry down.
  const guard = makeGuard(async () => [{ address: '93.184.216.34' }]);
  check('#688 accept: a public host resolving publicly is not refused',
    (await guard(asUrl('https://data.test/f.csv'))) === null);
}
{
  // The fix. A PUBLIC name that our resolver maps to a private address says nothing about the
  // dataset: api.github.com resolved to 127.0.0.2 on the runner on 2026-12-26 while the same URL
  // answered 200 and 23,162 bytes elsewhere. Transient, so probe() retries and then reports it
  // inconclusive -- which does not fail the build.
  const guard = makeGuard(async () => [{ address: '127.0.0.2' }]);
  const v = await guard(asUrl('https://api.github.com/repos/a/b/tags'));
  check('#688 a public name resolving to a private address is TRANSIENT, not dead',
    v && v.state === 'transient' && /resolves to the private address/.test(v.reason), v);
  check('#688 ...and says whose resolver it was', v && /resolver/.test(v.reason), v);
}
{
  // THE CONTROL that keeps the change narrow. A private address written INTO the declaration was
  // never a fact about our resolver -- no lookup happens -- and is still a finding. Without this,
  // downgrading every private-address refusal would pass.
  // THE REASON, not only the verdict. The audit removed all three of these refusals and this
  // suite stayed green: with them gone the code falls through to the DNS loop, the throwing stub
  // makes the lookup fail, and the lookup-failure branch also returns `dead` -- so each case
  // passed for a reason other than the one in its own name (#709 finding 9). Each now has to see
  // its own message, and the stub still throws so that reaching DNS at all is a visible failure.
  const guard = makeGuard(async () => { throw new Error('no lookup should happen'); });
  const v = await guard(asUrl('https://127.0.0.1/f.csv'));
  check('#688 control: a literal private address in the declaration is still DEAD, and says so',
    v && v.state === 'dead' && /private or link-local/.test(v.reason), v);
  const v2 = await guard(asUrl('https://thing.internal/f.csv'));
  check('#688 control: an internal name is still DEAD, and says so',
    v2 && v2.state === 'dead' && /is an internal name/.test(v2.reason), v2);
  const v3 = await guard(asUrl('http://data.test/f.csv'));
  check('#688 control: a non-https scheme is still DEAD, and says so',
    v3 && v3.state === 'dead' && /https only/.test(v3.reason), v3);
}
{
  // Also unchanged by #688, and deliberately: a name that will not resolve at all may be a name
  // that is genuinely gone, which is a real finding. Downgrading it would give up that detection.
  const guard = makeGuard(async () => { const e = new Error('nope'); e.code = 'ENOTFOUND'; throw e; });
  const v = await guard(asUrl('https://gone.test/f.csv'));
  check('#688 control: a failed DNS lookup is still DEAD, and says which it was',
    v && v.state === 'dead' && /DNS lookup failed/.test(v.reason), v);
}




process.env.GITHUB_TOKEN = 'tok709b';
{
  // The same comparison governs the authentication reset. An authenticated redirect differing only
  // by fragment is a return to the declared URL, so an anonymous success there is anonymous.
  const GHU = 'https://api.github.com/repos/a/b/tags';
  let hop = 0;
  const r4 = await runFrom(GHU, (m, range, u, h) => {
    if (hop === 0 && !h.get('authorization')) {
      return body('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ratelimit-remaining': '0' } });
    }
    if (hop === 0 && h.get('authorization')) { hop = 1; return body(null, { status: 302, headers: { location: `${GHU}#frag` } }); }
    return body('[]', { status: 200, headers: { 'content-type': 'application/json' } });
  });
  check('#709 a fragment-only authenticated redirect still counts as returning to the start',
    r4.state === 'ok' && r4.authenticated === undefined, r4);
}
{
  // THE CONTROL. A redirect differing by PATH is a real move and must keep the mark — otherwise
  // "ignore the fragment" has quietly become "ignore the URL".
  const GHU = 'https://api.github.com/repos/a/b/tags';
  let hop = 0;
  const r5 = await runFrom(GHU, (m, range, u, h) => {
    if (hop === 0 && !h.get('authorization')) {
      return body('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ratelimit-remaining': '0' } });
    }
    if (hop === 0 && h.get('authorization')) { hop = 1; return body(null, { status: 302, headers: { location: 'https://api.github.com/repos/a/b/releases' } }); }
    return body('[]', { status: 200, headers: { 'content-type': 'application/json' } });
  });
  check('#709 control: a path-only redirect is still a move and keeps the mark',
    r5.state === 'ok' && r5.authenticated === true, r5);
}
{
  // THE SECOND CONTROL, and the one a mutation found missing: a QUERY-only redirect is also a real
  // move. Stripping the query along with the fragment looks like the same simplification and is
  // not -- a query names a different resource and is sent to the server. Nothing caught that until
  // this case existed.
  const GHU = 'https://api.github.com/repos/a/b/tags';
  let hop = 0;
  const r6 = await runFrom(GHU, (m, range, u, h) => {
    if (hop === 0 && !h.get('authorization')) {
      return body('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ratelimit-remaining': '0' } });
    }
    if (hop === 0 && h.get('authorization')) { hop = 1; return body(null, { status: 302, headers: { location: `${GHU}?page=2` } }); }
    return body('[]', { status: 200, headers: { 'content-type': 'application/json' } });
  });
  check('#709 control: a query-only redirect is a move too and keeps the mark',
    r6.state === 'ok' && r6.authenticated === true, r6);
}
delete process.env.GITHUB_TOKEN;




// ---- #709 finding 7: ONE predicate for what a declared dataset URL is ----
//
// validate.js, check-datasets.js and the nightshift routine all ask this and disagreed: the first
// two tested `/^https:\/\//` and accepted `https://a b/c`, which fetch quietly percent-encodes and
// the routine's own /^https:\/\/\S+$/ rejects. So a URL could pass review here and be refused
// there. All three now read DATASET_URL_RE. No declared URL fails it today (954 checked), so these
// cases are the only place the rule is exercised.
// THE CONSUMER'S REGEX, COPIED NOT PARAPHRASED -- source and flags both. `/i` looked like
// harmless leniency and let `HTTPS://data.test/f` pass the validator and produce a checker job
// while the routine still rejected it (#709 finding 4). Pinned against the literal the nightshift
// applies, the way liveness-basis.js pins HTTPS_URL on main, so a future edit to either has to
// fail here rather than diverge quietly.
check('#709 the shared predicate IS the routine\'s regex', DATASET_URL_RE.source === /^https:\/\/\S+$/.source, DATASET_URL_RE.source);
check('#709 ...and carries its flags, which is to say none', DATASET_URL_RE.flags === '', JSON.stringify(DATASET_URL_RE.flags));

for (const [what, u, want] of [
  ['an ordinary https URL', 'https://data.test/a.csv', true],
  ['an uppercase scheme, which the routine rejects', 'HTTPS://data.test/a.csv', false],
  ['a mixed-case scheme', 'HtTpS://data.test/a.csv', false],
  ['a query string', 'https://data.test/a?b=c&d=e', true],
  ['an already percent-encoded path', 'https://data.test/a%20b.csv', true],
  ['an interior space', 'https://data.test/a b.csv', false],
  ['an interior tab', 'https://data.test/a\tb.csv', false],
  ['a trailing space', 'https://data.test/a.csv ', false],
  ['http', 'http://data.test/a.csv', false],
  ['a bare host with no scheme', 'data.test/a.csv', false],
  ['the scheme alone', 'https://', false],
]) {
  check(`#709 DATASET_URL_RE ${want ? 'accepts' : 'refuses'}: ${what}`,
    DATASET_URL_RE.test(u) === want, u);
}



console.log(bad ? `${bad} FAILED` : `settle probe self-test: all cases pass`);
process.exit(bad ? 1 : 0);
