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
import yaml from 'js-yaml';
import { parseDatasetProbes, ALLOWED_PROBES, DATASET_URL_RE, describeEndpoint, normaliseEol, hasSection, publicUrl, classificationMoved, isClientErrorStatus, attemptOf, isHeld, applySettle, requestIdentity } from './lib.js';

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
// The guard is a parameter so a case can supply one that REFUSES. Almost every case wants the
// default, which accepts everything and lets the stubbed fetch decide; the cases that join #688's
// declared probe to #709's refusal classification need a real `rejectIfInternal` behind it, and
// building a second probeOnce with its own copy of this evaluation string is how two harnesses
// start disagreeing about one function.
// `publicUrl` is injected rather than redefined: the probe's own "not a valid URL" reason runs it
// over a URL the parser refused, and a stand-in here would be a second redaction rule tested
// against the real one's name.
//
// `pinnedRequest` (#718) is the one transport, and it sits above the slice. Here it is a stand-in
// that records the pin it was handed and then calls the stubbed global `fetch`, so every case in
// this file still sees the request shape `once()` builds. What the REAL transport does with the
// pin -- connect only there -- is pinned separately, against a real socket, in the #718 block.
let pinsSeen = [];
const pinRecorder = (u, init, pin) => { pinsSeen.push(pin); return fetch(u, init); };
const makeProbeOnce = (guard = async () => null) => new Function('rejectIfInternal', 'publicUrl', 'pinnedRequest',
  `${impl}const TIMEOUT_MS=100;const MAX_REDIRECTS=5;const UA="t";const LOGIN_RE=/(^|\\/)(login|signin|auth|session)(\\/|$)/i;const LOGIN_QUERY_RE=/(?:login)/i;return probeOnce;`
)(guard, publicUrl, pinRecorder);
const probeOnce = makeProbeOnce();

let bad = 0;
let ran = 0;
const check = (name, cond, extra) => {
  ran++;
  if (cond) return;
  bad++;
  console.log(`FAIL ${name}${extra === undefined ? '' : ` — ${JSON.stringify(extra)}`}`);
};
// THE NUMBER OF CASES THIS FILE HOLDS, asserted at the bottom of it. It is the same defect as
// `[].every(p)` one level up: a deleted block, or a `for` whose list came out empty, runs no cases,
// leaves `bad` at zero, and prints "all cases pass". Nothing here could see that.
//
// EXACT, AND IN BOTH DIRECTIONS. This was first written as a floor eight below the real count, on
// the reasoning that a margin avoids friction when cases are added. Two things were wrong with
// that. The margin is eight cases that can be deleted without a word -- the very failure the count
// exists to catch, in smaller print. And a FLOOR makes adding free: only deletion fails, so the
// count never records that the population grew.
//
// So it is an equality. Adding a case fails here until the number is bumped, and that bump is the
// author stating the new population on the record, in the diff, where a reviewer sees it. The
// friction is the feature.
//
// If this fires after you ADDED cases, put the new count here. If it fires after you did not, read
// what went quiet.
const EXPECTED_CASES = 419;
const U = 'https://data.test/file.csv';
let seen = [];
// `runFrom` exists for the authentication cases below, which have to start on api.github.com --
// that host is the only one `ghAuthHeader` will attach a token to. Every other case starts at U,
// so `run` keeps its old one-argument shape and nothing above had to change. The responder gains
// the request headers as a fourth argument, which lets a case answer differently to a
// credential-bearing request; responders that ignore it are unaffected.
// `redirect` IS RECORDED, and that is not cosmetic. `redirect: 'manual'` is what makes every hop a
// fresh decision -- the address guard, the userinfo refusal and the declared-probe scope all run per
// hop, and `fetch`'s default `follow` would do the whole chain inside one call where none of them
// run. A stub cannot follow a redirect, so no case could SEE the difference: deleting that option
// survived a 30-mutation sweep. It is observable in the init object, so it is asserted there.
const runFrom = async (start, responder) => {
  seen = [];
  globalThis.fetch = async (u, o) => {
    const h = new Headers(o.headers);
    seen.push({ u, method: o.method, range: h.get('range'), auth: h.get('authorization'), redirect: o.redirect });
    return responder(o.method, h.get('range'), u, h);
  };
  return probeOnce(start);
};
const run = (responder) => runFrom(U, responder);
// Same harness, with a `dataset_probes` entry attached (#688). `probeOnce`'s second parameter is
// optional, so every case above still calls it with one argument and is unaffected.
const runDeclared = async (start, declaredProbe, responder) => {
  seen = [];
  globalThis.fetch = async (u, o) => {
    const h = new Headers(o.headers);
    seen.push({ u, method: o.method, range: h.get('range'), ct: h.get('content-type'), body: o.body ?? null, auth: h.get('authorization'), redirect: o.redirect });
    return responder(o.method, h.get('range'), u, h);
  };
  return probeOnce(start, declaredProbe);
};
const body = (s, init) => new Response(s, init);


// ---- ONE request shape. There is no settle-specific probe. ----

let r = await run((m) => (m === 'HEAD' ? body(null, { status: 200 }) : body('x', { status: 200 })));
check('starts with HEAD', seen[0].method === 'HEAD', seen);
check('a HEAD 200 needs nothing more', seen.length === 1 && r.state === 'ok', [seen, r]);
// EVERY REQUEST IS `redirect: 'manual'`. See the note at runFrom: with `fetch`'s default the whole
// chain happens inside one call, and the per-hop address guard, the per-hop userinfo refusal and
// the "is this still the declared URL" comparison all stop running. Asserted on every request this
// file makes rather than once, because it is set in `once()` for all verbs at a time.
check('every request leaves redirect handling to this file, not to fetch',
  seen.length > 0 && seen.every((s) => s.redirect === 'manual'), seen);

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
  // THE POPULATION, then the absence. `![].some(p)` is `true`, so this held for any mutation that
  // sent no request at all -- including one that returned before `once()` was ever reached.
  check(`HEAD ${st} asked something, or the next case is vacuous`, seen.length === 1, seen);
  check(`HEAD ${st} does NOT fall back`, seen.length > 0 && !seen.some((s) => s.method === 'GET'), seen);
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
    r.state === 'ok' && r.authenticated === undefined
      // Non-empty first: `[].every(p)` is `true`, so "no request carried a credential" was also
      // satisfied by having sent no request.
      && seen.length > 0 && seen.every((s) => s.auth === null), [r, seen]);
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



// ---- #688: `dataset_probes`, the optional sibling key that says how to ask one URL ----
//
// The parser is shared with validate.js (see parseDatasetProbes in lib.js) so the validator and
// the prober cannot drift into disagreeing about what a declaration means. These cases are that
// rule, both directions.

const GNOMAD = 'https://gnomad.broadinstitute.org/api';
const DECLARED = [GNOMAD, 'https://example.org/a.csv'];
const parse = (raw, declared = DECLARED) => parseDatasetProbes(raw, declared);
// Read from the production list, never restated. A case carrying its own copy of the tuple would
// keep passing after the list changed underneath it.
const [ALLOWED] = ALLOWED_PROBES;
check('#688 the allow-list is not empty, or every case below is vacuous',
  ALLOWED_PROBES.length >= 1 && typeof ALLOWED.endpoint === 'string' && typeof ALLOWED.method === 'string'
    && typeof ALLOWED.contentType === 'string' && typeof ALLOWED.body === 'string',
  ALLOWED_PROBES);
check('#688 the one approved probe is the gnomad POST, at exactly the URL the page declares',
  ALLOWED.endpoint === GNOMAD && ALLOWED.method === 'POST', ALLOWED);
// A TUPLE WRITTEN IN A FORM NO DECLARATION CAN MATCH is a guard that cannot fire, and those cost
// the most to find. `describeEndpoint` is the function the comparison runs on the declaration side,
// so running it on the tuple's own endpoint is the same question asked of the other side: an
// uppercase host, an explicit `:443`, a trailing slash or a stray query in a tuple fails HERE
// rather than silently matching nothing for a year.
for (const a of ALLOWED_PROBES) {
  const { endpoint, fault } = describeEndpoint(a.endpoint);
  check(`#720 the approved endpoint is itself canonical: ${a.endpoint}`,
    endpoint === a.endpoint, { endpoint, fault });
}
// The endpoints are distinct, or `nearest` below would be reporting fields against an arbitrary one
// of two identical tuples. Vacuously true at length 1 and that is fine -- it becomes load-bearing
// the moment a second tuple is added, which is exactly when nobody will think to add this case.
check('#720 no two tuples name the same endpoint, method and content type',
  new Set(ALLOWED_PROBES.map((a) => `${a.endpoint}\u0000${a.method}\u0000${a.contentType}`)).size === ALLOWED_PROBES.length,
  ALLOWED_PROBES.map((a) => a.endpoint));

// THE ACCEPT DIRECTION FIRST, and the first case is the whole existing registry: 237 of 238
// skills declare no dataset_probes at all and must be completely unaffected.
{
  const { probes, errors } = parse(undefined);
  check('#688 accept: a page with NO dataset_probes parses clean and asks for nothing',
    errors.length === 0 && probes.size === 0, [errors, [...probes]]);
}
{
  const { probes, errors } = parse([{ url: GNOMAD, method: 'POST', content_type: ALLOWED.contentType, body: ALLOWED.body }]);
  check('#688 accept: the gnomad declaration parses with no errors', errors.length === 0, errors);
  check('#688 accept: ...and yields exactly the request it describes',
    probes.size === 1 && probes.get(GNOMAD)?.method === 'POST'
      && probes.get(GNOMAD)?.contentType === ALLOWED.contentType
      && probes.get(GNOMAD)?.body === ALLOWED.body,
    [...probes]);
}
{
  // A YAML block scalar is an honest way to write a JSON body and leaves a trailing newline.
  // Refusing it would be a guard refusing valid input, which is the defect class this repo keeps
  // paying for; it is trimmed instead.
  const { probes, errors } = parse([{ url: GNOMAD, method: 'POST', content_type: `${ALLOWED.contentType}\n`, body: `${ALLOWED.body}\n` }]);
  check('#688 accept: a block-scalar body (trailing newline) is trimmed before the list check',
    errors.length === 0 && probes.get(GNOMAD)?.body === ALLOWED.body, [errors, [...probes]]);
}
{
  // The whole tuple, so the only thing in question is the case of the method.
  const { probes, errors } = parse([{ url: GNOMAD, method: ALLOWED.method.toLowerCase(), content_type: ALLOWED.contentType, body: ALLOWED.body }]);
  check('#688 accept: a lowercase method is normalised rather than refused',
    errors.length === 0 && probes.get(GNOMAD)?.method === ALLOWED.method, [errors, [...probes]]);
}
// There is no second accept case for two entries, and that is the point: with one tuple in the
// list, only one declaration in the whole registry can be accepted. A second entry for a URL on
// any other host is refused by the destination rule below.
{
  const { probes, errors } = parse([]);
  check('#688 accept: an empty list is legal and describes nothing',
    errors.length === 0 && probes.size === 0, [errors, [...probes]]);
}

// THE REFUSE DIRECTION. Each of these is a way a declaration could silently become a no-op or
// could send something this registry's CI should not send. `errs` asserts that SOMETHING was
// refused and that nothing was handed to the prober alongside it.
// A refuse case must be refused FOR THE REASON IT NAMES. Asserting only "something was refused"
// scores a mutation as equivalent whenever a different rule happens to catch the same input --
// which has now happened three times on this branch (688-5, 688-8, and the audit's finding 9).
// So every call passes a pattern its own message has to match.
const refuses = (what, raw, reason, declared) => {
  const { probes, errors } = parse(raw, declared);
  const joined = errors.join(' | ');
  check(`#688 refuse: ${what}`,
    errors.length > 0 && probes.size === 0 && reason.test(joined), [joined, [...probes]]);
};
refuses('a scalar where a list belongs', 'POST', /must be a list/);
refuses('a mapping where a list belongs', { url: GNOMAD, method: 'POST' }, /must be a list/);
refuses('an entry that is a string', ['https://gnomad.broadinstitute.org/api'], /must be a mapping/);
refuses('an entry that is null', [null], /must be a mapping/);
refuses('an entry that is a list', [[GNOMAD, 'POST']], /must be a mapping/);
refuses('an unknown key (a typo must not read as nothing to do)', [{ url: GNOMAD, method: 'POST', metod: 'POST' }], /unknown key/);
refuses('no url', [{ method: 'POST' }], /needs a url/);
refuses('a url that is not a string', [{ url: 7, method: 'POST' }], /needs a url/);
refuses('a url not present in datasets:', [{ url: 'https://elsewhere.test/x', method: 'POST' }], /not in this skill's datasets/);
// Two copies of the one APPROVED probe, so the duplicate rule is the only thing that can fire and
// the case is refused for the reason it names.
refuses('two entries for the same url',
  [{ url: GNOMAD, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body },
   { url: GNOMAD, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }],
  /second entry for/);
refuses('no method', [{ url: GNOMAD }], /needs a method/);
// Asserted on the MESSAGE, not only on the refusal, and that is what this case is for. A missing
// method is refused twice over -- by this branch and, since `includes(null)` is false, by the
// allow-list below it -- so deleting the branch changes no verdict and a verdict-only case scores
// it as equivalent. What the branch actually does is tell the author what is wrong instead of
// saying `method "undefined" is not allowed`, so the message is the thing to pin. Found by
// mutating it: the verdict-only version of this case was the one mutation that survived.
check('#688 refuse: a missing method says so, rather than quoting "undefined"',
  parse([{ url: GNOMAD }]).errors.some((e) => /needs a method/.test(e)),
  parse([{ url: GNOMAD }]).errors);
refuses('a method outside the allowed set', [{ url: GNOMAD, method: 'PUT' }], /is not allowed/);
refuses('DELETE, which changes state on the host', [{ url: GNOMAD, method: 'DELETE' }], /is not allowed/);
// GET is no longer an allowed method at all -- DATASET_PROBE_METHODS is derived from the tuples
// and they are all POST -- so a declared GET is refused whether or not it carries a body. The
// separate "a body on a non-POST" rule is gone with it: a GET with a body matches no tuple, so
// the rule it replaced could not fire and a guard that cannot fire is worse than none.
refuses('a body on a GET', [{ url: GNOMAD, method: 'GET', content_type: ALLOWED.contentType, body: ALLOWED.body }], /is not allowed/);
refuses('a bare declared GET, now that no tuple permits one', [{ url: GNOMAD, method: 'GET' }], /is not allowed/);
{
  // A declaration wrong in TWO ways names both, and this is the only way the method half of the
  // tuple match is distinguishable today: with one tuple, and a method allow-list derived from it,
  // every method that reaches the tuple check is already the tuple's method, so dropping
  // `a.method === method` changes no verdict -- only the messages. Measured, not assumed: over 450
  // generated declarations the mutant differed on 18, all of them by emitting one error instead of
  // two. It becomes a verdict-level rule the moment a second tuple names a different method, which
  // is why the check stays; this case is what keeps it honest meanwhile.
  const { errors } = parse([{ url: GNOMAD, method: 'GET', content_type: ALLOWED.contentType, body: ALLOWED.body }]);
  const joined = errors.join(' | ');
  check('#709 a wrong method at an approved host reports BOTH the method and the destination',
    /is not allowed/.test(joined) && /not in ALLOWED_PROBES/.test(joined), errors);
}
refuses('a body that is not a string', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: { query: 1 } }], /must both be strings/);
refuses('a body with no content_type', [{ url: GNOMAD, method: 'POST', body: ALLOWED.body }], /body with no content_type/);
refuses('a content_type with no body', [{ url: GNOMAD, method: 'POST', content_type: ALLOWED.contentType }], /content_type with no body/);
refuses('a content_type that is not a string', [{ url: GNOMAD, method: 'POST', content_type: 1, body: ALLOWED.body }], /must both be strings/);
// The allow-list is the whole body rule now, so these are the cases that matter. Each was a
// separate shape check before -- a length cap, a control-character test, a type/subtype pattern --
// and membership in a maintainer-authored set subsumes all of them with less code. The trust
// boundary is "a maintainer edits lib.js", not "a contributor writes a payload and a reviewer
// reads the skill page".
refuses('an off-list body, however well-formed',
  [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"query":"{viewer{login}}"}' }], /not in ALLOWED_PROBES/);
refuses('an empty body under a content type', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '   ' }], /not in ALLOWED_PROBES/);
refuses('a long body', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: 'x'.repeat(5000) }], /not in ALLOWED_PROBES/);
refuses('a body holding a control character', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"q":"a\u0000b"}' }], /not in ALLOWED_PROBES/);
refuses('a body with an interior newline', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"a":1}\n{"b":2}' }], /not in ALLOWED_PROBES/);
refuses('an allowed body under the WRONG content type',
  [{ url: GNOMAD, method: 'POST', content_type: 'text/plain', body: ALLOWED.body }], /not in ALLOWED_PROBES/);
refuses('an allowed content type carrying parameters, which is not the listed pair',
  [{ url: GNOMAD, method: 'POST', content_type: 'application/json; charset=utf-8', body: ALLOWED.body }], /not in ALLOWED_PROBES/);
refuses('an off-list body carrying a canary', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"query":"CANARY"}' }], /not in ALLOWED_PROBES/);
{
  // Non-empty first. An absence asserted over a list that may be empty is not an assertion: a
  // parser that refused nothing at all would pass "the payload is not echoed" trivially.
  const canary = parse([{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"query":"CANARY"}' }]).errors;
  check('#688 refuse: ...and it really does not echo the rejected payload',
    canary.length > 0 && !canary.join(' ').includes('CANARY'), canary);
}
// A page that declares a probe but no datasets at all: the url cannot be in an empty list.
refuses('a probe on a page declaring no datasets', [{ url: GNOMAD, method: 'POST' }], /not in this skill's datasets/, []);
// One bad entry must not let a good one through beside it. A parser that returned the entries it
// understood would have the prober asking a partly-declared question while CI refused the page.
refuses('a valid entry alongside an invalid one',
  [{ url: GNOMAD, method: 'POST', content_type: ALLOWED.contentType, body: ALLOWED.body }, { url: 'https://elsewhere.test/x', method: 'GET' }], /not in this skill's datasets/);


// ---- "declared" means the same thing to both readers, which is DATASET_URL_RE ----
//
// check-datasets.js probes only the entries that satisfy DATASET_URL_RE, so a probe naming a
// declared-but-unusable URL describes a request nothing sends. The parser applies that predicate
// itself rather than trusting its caller to have filtered: validate.js hands it the raw
// `datasets:` strings and check-datasets.js hands it the same raw list, so there is one rule and
// one message instead of a different refusal depending on who asked.
{
  const spacey = 'https://gnomad.broadinstitute.org/a b.csv';
  const raw = [{ url: spacey, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }];
  const { probes, errors } = parse(raw, [GNOMAD, spacey]);
  check('a probe naming a declared URL that fails the shared predicate is refused',
    errors.length > 0 && probes.size === 0, [errors, [...probes]]);
  check('...and the message names WHICH element was wrong, not "not in datasets:"',
    errors.some((e) => /not an https:\/\/ URL without whitespace/.test(e))
      && !errors.some((e) => /not in this skill's datasets/.test(e)), errors);
  // The two faults are distinguishable, which is why the caller must not pre-filter: a list that
  // omits the URL altogether is a probe for something nobody declared, and says so. That is the
  // message check-datasets.js used to emit for the case above, because it passed its filtered
  // `urls`, while validate.js passed the raw list and emitted the other one.
  const absent = parse(raw, [GNOMAD]);
  check('a probe for a URL absent from datasets: is a different fault, and says so',
    absent.errors.some((e) => /not in this skill's datasets/.test(e))
      && !absent.errors.some((e) => /without whitespace/.test(e)), absent.errors);
}
{
  // THE ACCEPT CONTROL, and the one that matters most: the predicate must not start refusing the
  // declaration that exists. A guard that refused this would take the one declared probe with it.
  const { probes, errors } = parse([{ url: GNOMAD, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }]);
  check('accept: the shared predicate admits the real declaration unchanged',
    errors.length === 0 && probes.get(GNOMAD)?.method === ALLOWED.method, [errors, [...probes]]);
  // And a URL whose only oddity is surrounding whitespace is still the same URL: `datasets:` is
  // read with trim() on both sides, so a probe may be written the same way.
  const padded = parse([{ url: `  ${GNOMAD}  `, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }], [`  ${GNOMAD}  `]);
  check('accept: a url with surrounding whitespace matches the trimmed declaration',
    padded.errors.length === 0 && padded.probes.get(GNOMAD)?.method === ALLOWED.method, [padded.errors, [...padded.probes]]);
}




// ---- #688: what a declared probe actually SENDS ----

// ACCEPT FIRST: no declared probe means the request shape above, unchanged. This is the whole
// registry bar one page, and it is asserted here as well as inferred from the cases above.
r = await runDeclared(U, null, (m) => (m === 'HEAD' ? body(null, { status: 200 }) : body('x', { status: 200 })));
check('#688 accept: no declared probe -> HEAD first, exactly as before',
  seen.length === 1 && seen[0].method === 'HEAD' && r.state === 'ok', [seen, r]);

const GQL = { method: 'POST', contentType: ALLOWED.contentType, body: ALLOWED.body };

// The gnomad case. Measured 2026-12-27: a bare GET with any cache-busting query string answers
// `400 Must provide query string`, and this POST answers 200. One request, no HEAD, no Range.
r = await runDeclared(U, GQL, (m) => (m === 'POST'
  ? body('{"data":{"__typename":"Query"}}', { status: 200, headers: { 'content-type': 'application/json' } })
  : body(null, { status: 400 })));
check('#688 a declared POST sends exactly one request, and it is the POST',
  seen.length === 1 && seen[0].method === 'POST', seen);
check('#688 ...carrying the declared body and content type',
  seen[0].body === GQL.body && seen[0].ct === 'application/json', seen);
check('#688 ...and no Range header, which a POST body would make meaningless',
  seen[0].range === null, seen);
check('#688 ...and a 200 to it is ok', r.state === 'ok' && r.status === 200, r);

// It must not launder a real failure. The whole objection to "treat a 400 from a GraphQL path as
// alive" was that it masks a broken endpoint; a declared probe asks the right question and then
// reports the answer, whatever it is.
r = await runDeclared(U, GQL, () => body('{"errors":[]}', { status: 400, headers: { 'content-type': 'application/json' } }));
check('#688 a declared POST answered 400 is DEAD, not excused',
  r.state === 'dead' && r.status === 400, r);
r = await runDeclared(U, GQL, () => body(null, { status: 503 }));
check('#688 a declared POST answered 503 is transient, as any other 503 is', r.state === 'transient', r);

{
  // THE RESPONSE BODY IS RELEASED ON THIS PATH TOO. `once()` cancels on its single return, and the
  // case above that pins the cancel only ever sends a HEAD -- so a release written on the default
  // branch alone would pass it while leaving every declared POST's body open. That is the defect
  // the other branch fixed, reappearing on the one verb this key exists for, and this is the case
  // that refuses it.
  let cancelled = false;
  const stream = new ReadableStream({ cancel() { cancelled = true; } });
  seen = [];
  globalThis.fetch = async (u, o) => {
    seen.push({ method: o.method, body: o.body ?? null });
    return new Response(stream, { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const rr = await probeOnce(U, GQL);
  // Microtask turn: `cancel()` is deliberately not awaited (see check-datasets.js).
  await new Promise((res) => setTimeout(res, 0));
  check('#688 a declared POST releases its response body too', cancelled === true, [rr, cancelled]);
  check('#688 ...and it really was the declared POST that was sent',
    seen.length === 1 && seen[0].method === 'POST' && seen[0].body === GQL.body, seen);
  check('#688 ...and the verdict is still read from the status', rr.state === 'ok' && rr.status === 200, rr);
}

// A declared GET is still a ranged GET, and it skips the HEAD. That is the other reason to
// declare one: a host whose HEAD misleads.
r = await runDeclared(U, { method: 'GET', contentType: null, body: null },
  (m) => (m === 'GET' ? body('x', { status: 206, headers: { 'content-type': 'text/csv' } }) : body(null, { status: 500 })));
check('#688 a declared GET sends one ranged GET and no HEAD',
  seen.length === 1 && seen[0].method === 'GET' && seen[0].range === 'bytes=0-0' && r.state === 'ok', [seen, r]);

// ---- #717 (#736 audit round 3): the request identity names the request that ANSWERED ----
//
// A declared POST that redirects ends in a default probe at another URL, so a 404 there is not the
// failure a direct POST 404 is. probeOnce records where the answer came from as `answeredAt` (only
// for a declared probe, only when it left the declared URL), and requestIdentity folds it in.
{
  r = await runDeclared(U, GQL, () => body(null, { status: 404 }));
  check('#717 a direct declared POST 404 records no answeredAt', r.state === 'dead' && !('answeredAt' in r), r);
  const direct = requestIdentity(GQL, r.answeredAt);
  let hop = 0;
  r = await runDeclared(U, GQL, () => (hop++ === 0
    ? body(null, { status: 302, headers: { location: 'https://data.test/elsewhere?ticket=SECRET' } })
    : body(null, { status: 404 })));
  check('#717 a declared POST that redirected and died records where it was answered',
    r.state === 'dead' && r.status === 404 && r.answeredAt === 'https://data.test/elsewhere?ticket=SECRET', r);
  const redirected = requestIdentity(GQL, r.answeredAt);
  check('#717 ...and its request identity differs from a direct POST 404',
    redirected !== direct && /^POST sha256:[0-9a-f]{16}$/.test(redirected), [direct, redirected]);
  check('#717 ...and the identity does not quote the answering URL', !redirected.includes('SECRET'), redirected);
  // The default probe has no identity to qualify: no answeredAt, whatever the chain did.
  hop = 0;
  r = await runDeclared(U, null, () => (hop++ === 0
    ? body(null, { status: 302, headers: { location: 'https://data.test/elsewhere' } })
    : body(null, { status: 404 })));
  check('#717 a default probe that redirected records no answeredAt', r.state === 'dead' && !('answeredAt' in r), r);
  // A chain that never stops is a declared probe's answer from nowhere in particular.
  r = await runDeclared(U, GQL, (m, rg, u) => body(null, { status: 302, headers: { location: `${u}x` } }));
  check('#717 a declared probe past the redirect limit is marked as such',
    r.state === 'dead' && r.answeredAt === '(redirect limit)', r);
}

// ---- #717 (#736 audit round 4): a chain that stops short of a terminal answer ----
//
// A declared POST whose redirect target is refused by our own guard never got an answer, and it
// shared the identity of a direct POST 404 — so the two confirmed each other. Every declared probe
// that stops short (redirect refused, not followed, or the declared URL never sent) is marked.
{
  const refusing = makeProbeOnce(async (u) => (u.protocol === 'http:' ? { state: 'dead', reason: 'refused: not https' } : null));
  globalThis.fetch = async () => body(null, { status: 302, headers: { location: 'http://data.test/plain' } });
  const v = await refusing(U, GQL);
  check('#717 a declared POST whose redirect is refused is marked, not read as a direct answer',
    v.state === 'dead' && v.answeredAt === '(redirect refused) http://data.test/plain', v);
  check('#717 ...so its identity differs from a direct POST 404',
    requestIdentity(GQL, v.answeredAt) !== requestIdentity(GQL, undefined), v.answeredAt);
  const d = await refusing(U, null);
  check('#717 ...and a default probe refused the same way carries no marker', d.state === 'dead' && !('answeredAt' in d), d);
  const never = makeProbeOnce(async () => ({ state: 'dead', reason: 'refused: internal' }));
  const n = await never(U, GQL);
  check('#717 a declared URL refused before anything was sent is marked "not sent"',
    n.state === 'dead' && n.answeredAt === `(not sent) ${U}`, n);
  // A FRAGMENT-ONLY REDIRECT returns to the declared URL with a request already sent, so a refusal
  // on the next hop is "redirect refused", not "not sent" (#736 audit round 5) — chosen by hop count.
  {
    let calls = 0;
    const secondRefused = makeProbeOnce(async () => (calls++ === 0 ? null : { state: 'transient', reason: 'DNS refused' }));
    globalThis.fetch = async () => body(null, { status: 302, headers: { location: '#again' } });
    const fr = await secondRefused(U, GQL);
    check('#717 a refusal after a fragment-only redirect is "redirect refused", not "not sent"',
      String(fr.answeredAt).startsWith('(redirect refused) ') && fr.answeredAt !== `(not sent) ${U}`, fr);
    check('#717 ...so it does not share the identity of a declared URL never sent to',
      requestIdentity(GQL, fr.answeredAt) !== requestIdentity(GQL, `(not sent) ${U}`), fr.answeredAt);
  }
  r = await runDeclared(U, GQL, () => body(null, { status: 302 }));
  check('#717 a declared POST answered by a 3xx with no Location is marked as not followed',
    r.state === 'dead' && r.answeredAt === `(redirect not followed) ${U}`, r);
  r = await runDeclared(U, GQL, () => body(null, { status: 302, headers: { location: 'https://[' } }));
  check('#717 ...and one with an unparseable Location', r.state === 'dead' && r.answeredAt === `(redirect not followed) ${U}`, r);
  r = await runDeclared(U, GQL, () => body(null, { status: 302, headers: { location: 'https://u:p@data.test/x' } }));
  check('#717 ...and one redirecting to a URL with userinfo', r.state === 'dead' && r.answeredAt === `(redirect not followed) ${U}`, r);
}

// ---- #717 (#736 audit round 4): a recovery is credited to the request that RECOVERED ----
//
// applySettle spread the failed first-pass row into the recovered row, `answeredAt` included, so
// `okRequests` credited the failed request with the success — in both directions.
{
  const spec = { method: 'POST', contentType: ALLOWED.contentType, body: ALLOWED.body };
  const failedRedirected = [{ slug: 'gnomad', url: GNOMAD, declaredProbe: spec, state: 'dead', status: 404, reason: 'HTTP 404', answeredAt: 'https://cdn.test/x' }];
  let { merged } = applySettle(failedRedirected, [{ row: 0, state: 'ok', status: 200 }]);
  check('#717 a redirected failure then a direct success: the recovered row carries no answeredAt',
    merged[0].state === 'recovered' && !('answeredAt' in merged[0]), merged[0]);
  const failedDirect = [{ slug: 'gnomad', url: GNOMAD, declaredProbe: spec, state: 'dead', status: 404, reason: 'HTTP 404' }];
  ({ merged } = applySettle(failedDirect, [{ row: 0, state: 'ok', status: 200, answeredAt: 'https://cdn.test/y' }]));
  check('#717 a direct failure then a redirected success: the recovered row carries the success\'s answeredAt',
    merged[0].state === 'recovered' && merged[0].answeredAt === 'https://cdn.test/y', merged[0]);
}

// The declaration names ONE url. After a redirect the prober is at a URL the page said nothing
// about, so it falls back to the default HEAD/GET rather than POSTing a GraphQL query at it.
{
  let hop = 0;
  r = await runDeclared(U, GQL, (m) => (hop++ === 0
    ? body(null, { status: 302, headers: { location: 'https://cdn.test/f.csv' } })
    : body('x', { status: 200, headers: { 'content-type': 'text/csv' } })));
  check('#688 a declared probe does NOT follow the chain to a URL nobody declared',
    seen[0].method === 'POST' && seen[1].method === 'HEAD' && seen[1].body === null, seen);
  check('#688 ...and the hop that answered is still named', r.state === 'ok' && r.via === 'cdn.test', r);
}


// ---- #709 finding 1: a payload allow-list does not authorise a DESTINATION ----
//
// The audit's three legs, each as a case. A tuple carries the host, so all three are refused at
// parse time -- but the third is ALSO enforced structurally in probeOnce, below, because a parse
// rule can be relaxed by adding a tuple and a credentialed POST must not become reachable that way.
refuses('a bodyless POST, which never consulted a payload list at all',
  [{ url: GNOMAD, method: 'POST' }], /not in ALLOWED_PROBES/);
refuses('the approved payload sent to a DIFFERENT host',
  [{ url: 'https://elsewhere.test/graphql', method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }],
  /not in ALLOWED_PROBES/, ['https://elsewhere.test/graphql']);
refuses('a POST at api.github.com, the one host that receives a credential',
  [{ url: 'https://api.github.com/repos/a/b/tags', method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }],
  /not in ALLOWED_PROBES/, ['https://api.github.com/repos/a/b/tags']);

// ---- #720 round 2, finding 1: a HOST is not a destination either ----
//
// The tuple used to carry `host` and the comparison used to be `new URL(url).host === a.host`,
// while check-datasets.js sent the FULL contributor-supplied URL. So the one tuple authorised the
// approved POST, body and all, to every path and every query string on gnomad.broadinstitute.org,
// and the suite's own accept case -- the block these cases replace -- recorded that as intended.
// It is not: a reviewer adding a tuple is approving the URL they wrote down.
//
// The match is now the NORMALISED ENDPOINT: lowercase scheme and host, default port removed, path
// compared exactly, and no query, fragment or userinfo present at all. The spelling of that rule
// lives in `describeEndpoint` (lib.js) and is read from there by both sides.
//
// The replacement case, and the one the audit asked for: a different path on the approved host is
// REFUSED, and the refusal names the path rather than the host.
{
  const other = `https://gnomad.broadinstitute.org/api/v2`;
  const { probes, errors } = parse([{ url: other, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }], [other]);
  const joined = errors.join(' | ');
  check('#720 refuse: the approved probe at another PATH on the approved host',
    errors.length > 0 && probes.size === 0, [errors, [...probes]]);
  check('#720 ...and the refusal names the endpoint it read, path included',
    /its endpoint "https:\/\/gnomad\.broadinstitute\.org\/api\/v2" is not one this registry approves/.test(joined), joined);
  // The endpoint's PATH is what distinguishes this from the approved probe, so the message must
  // not read as a host refusal -- a reader who sees "host" goes and checks the host, which is fine.
  check('#720 ...and does not blame the host, which is approved',
    !/host/.test(joined), joined);
}
// Every other way a URL can sit on the approved origin and not be the approved endpoint. Each is
// refused for the reason it names; a shared "not in ALLOWED_PROBES" plus its own clause.
for (const [what, url, clause] of [
  ['a deeper path', 'https://gnomad.broadinstitute.org/api/v2', /endpoint ".*\/api\/v2" is not one this registry approves/],
  ['a trailing slash, which is a different path', 'https://gnomad.broadinstitute.org/api/', /endpoint ".*\/api\/" is not one this registry approves/],
  ['a different case in the PATH, which servers may distinguish', 'https://gnomad.broadinstitute.org/API', /endpoint ".*\/API" is not one this registry approves/],
  ['the origin root', 'https://gnomad.broadinstitute.org/', /endpoint ".*\.org\/" is not one this registry approves/],
  ['a query string on the approved path', 'https://gnomad.broadinstitute.org/api?query=%7B__typename%7D', /carries a query string/],
  // The bare delimiters, and they are the reason the verdict is an exact href comparison rather
  // than a list of parts to refuse: `u.search` and `u.hash` are BOTH the empty string for these,
  // so a parts-list rule accepted them while the href still carried the character.
  ['a bare `?` on the approved path', 'https://gnomad.broadinstitute.org/api?', /carries a query string/],
  ['a bare `#` on the approved path', 'https://gnomad.broadinstitute.org/api#', /carries a fragment/],
  ['a fragment on the approved path', 'https://gnomad.broadinstitute.org/api#frag', /carries a fragment/],
  ['userinfo before the approved host', 'https://evil@gnomad.broadinstitute.org/api', /carries credentials in its userinfo/],
  ['userinfo with a password', 'https://u:secret@gnomad.broadinstitute.org/api', /carries credentials in its userinfo/],
  ['an alternate port', 'https://gnomad.broadinstitute.org:8443/api', /endpoint ".*:8443\/api" is not one this registry approves/],
  ['a trailing dot, which does not normalise away', 'https://gnomad.broadinstitute.org./api', /endpoint ".*\.org\.\/api" is not one this registry approves/],
  ['a host the approved one is a substring of', 'https://gnomad.broadinstitute.org.evil.test/api', /is not one this registry approves/],
  ['a genuine homograph (Greek omicron for the o of org)', 'https://gnomad.broadinstitute.οrg/api', /is not one this registry approves/],
  ['the same homograph written as punycode', 'https://xn--gnomad-5va.broadinstitute.org/api', /is not one this registry approves/],
  ['an IP literal', 'https://1.2.3.4/api', /is not one this registry approves/],
  ['a different host entirely', 'https://elsewhere.test/api', /is not one this registry approves/],
  ['api.github.com, the one host that receives a credential', 'https://api.github.com/repos/a/b/tags', /is not one this registry approves/],
]) {
  refuses(`#720 ${what}`, [{ url, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }],
    clause, [url]);
}
// THE ACCEPT DIRECTION FOR THE SAME RULE, and it is the half that can silently take the one real
// declaration with it. `new URL` is what normalises here, not hand-written lowercasing, so these
// are the shapes the audit confirmed the host-only rule accepted and which must still be accepted:
// a URL that canonicalises to the approved endpoint IS the approved endpoint.
//
// `secret-leak` is checked alongside, because a refusal that quotes the URL back would put a
// password in a public issue -- the message prints the endpoint, and an endpoint has no userinfo.
for (const [what, url] of [
  ['an uppercase host', 'https://GNOMAD.BROADINSTITUTE.ORG/api'],
  ['a mixed-case host', 'https://GnoMAD.Broadinstitute.ORG/api'],
  ['an explicit default port', 'https://gnomad.broadinstitute.org:443/api'],
  ['an uppercase host AND an explicit default port', 'https://GNOMAD.BROADINSTITUTE.ORG:443/api'],
  ['a fullwidth character that IDNA folds to the same ascii hostname', 'https://ｇnomad.broadinstitute.org/api'],
]) {
  const { probes, errors } = parse([{ url, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }], [url]);
  check(`#720 accept: ${what} canonicalises to the approved endpoint`,
    errors.length === 0 && probes.size === 1, [url, errors]);
  // And it is the approved request that comes back, not merely "no error".
  check(`#720 accept: ...and ${what} yields the approved POST`,
    probes.get(url.trim())?.method === ALLOWED.method
      && probes.get(url.trim())?.contentType === ALLOWED.contentType
      && probes.get(url.trim())?.body === ALLOWED.body, [...probes]);
}
{
  const pw = parse([{ url: 'https://u:secret@gnomad.broadinstitute.org/api', method: ALLOWED.method,
    content_type: ALLOWED.contentType, body: ALLOWED.body }], ['https://u:secret@gnomad.broadinstitute.org/api']).errors;
  check('#720 the userinfo refusal does not echo the password',
    pw.length > 0 && !pw.join(' ').includes('secret'), pw.length);
}

// `describeEndpoint` directly, both directions, because the cases above reach it through the
// parser and a parser rule could mask a wrong answer here.
for (const [url, want] of [
  ['https://gnomad.broadinstitute.org/api', 'https://gnomad.broadinstitute.org/api'],
  ['https://GNOMAD.BROADINSTITUTE.ORG:443/api', 'https://gnomad.broadinstitute.org/api'],
  ['https://gnomad.broadinstitute.org:8443/api', 'https://gnomad.broadinstitute.org:8443/api'],
  ['https://gnomad.broadinstitute.org/api?x=1', null],
  ['https://gnomad.broadinstitute.org/api#f', null],
  ['https://a@gnomad.broadinstitute.org/api', null],
  ['https://a:b@gnomad.broadinstitute.org/api', null],
  ['not a url at all', null],
]) {
  const { endpoint, fault } = describeEndpoint(url);
  check(`#720 describeEndpoint(${url}) -> ${want === null ? 'a fault' : want}`,
    endpoint === want && (want === null ? typeof fault === 'string' && fault.length > 0 : fault === null),
    { endpoint, fault });
}


// ---- #720 round 2, finding 3: a tuple refusal names WHICH element disagreed ----
//
// A wrong content_type and a wrong body produced the IDENTICAL generic message, and the two cases
// covering them each matched that same message -- so each passed for the other's reason and
// neither pinned anything. A wrong host was printed only in the same generic sentence. Each
// element now has its own clause and each case asserts its own clause's text, and asserts that the
// OTHER elements' clauses are absent, which is what makes them distinguishable rather than merely
// present.
for (const [what, over, present, absent] of [
  ['a wrong content_type', { content_type: 'text/plain' }, /its content_type does not match/, /\bbody does not match|\bmethod does not match/],
  ['a wrong body', { body: '{"query":"{viewer{login}}"}' }, /its body does not match/, /content_type does not match|\bmethod does not match/],
  ['a wrong content_type AND a wrong body', { content_type: 'text/plain', body: '{"query":"{x}"}' },
    /its content_type and body do not match/, /does not match/],
]) {
  const { probes, errors } = parse([{ url: GNOMAD, method: ALLOWED.method,
    content_type: ALLOWED.contentType, body: ALLOWED.body, ...over }]);
  const joined = errors.join(' | ');
  check(`#720 refuse: ${what} is refused`, errors.length > 0 && probes.size === 0, [errors, [...probes]]);
  check(`#720 ...and the message names it: ${what}`, present.test(joined), joined);
  check(`#720 ...and names ONLY it: ${what}`, !absent.test(joined), joined);
  // The endpoint is approved in all three, and the message says so rather than implying the
  // destination was the problem. This is the clause that was missing entirely before.
  check(`#720 ...and still says the endpoint itself is approved: ${what}`,
    /is approved, but its/.test(joined), joined);
}
{
  // "NEAREST" MEANS FEWEST MISMATCHES, and with one tuple in the list that is unobservable: the
  // loop runs once and `wrong` is whatever the only tuple gave, so flipping `<` to `>` changes
  // nothing. A mutation sweep scored it equivalent, correctly. It stops being equivalent the
  // moment a second tuple exists -- which is precisely when nobody will think to write this case.
  //
  // So the case supplies one. A second tuple is appended to the production list, exercised, and
  // removed, with the removal asserted: a leaked entry would quietly widen what CI may send for
  // every case after this one. The method is POST, the same as the only real tuple, because
  // DATASET_PROBE_METHODS is derived at module load and would not see a new one.
  const second = { endpoint: 'https://second.test/graphql', method: 'POST',
    contentType: 'application/graphql', body: '{__typename}' };
  ALLOWED_PROBES.push(second);
  try {
    // A declaration at the SECOND endpoint, with the FIRST tuple's content type and body. Against
    // the second tuple that is two mismatches; against the first it is three (endpoint as well).
    // Nearest therefore names content_type and body and says the endpoint is approved. Worst would
    // name all three and say the endpoint is not approved -- the opposite claim about the same URL.
    const { errors } = parse([{ url: second.endpoint, method: 'POST',
      content_type: ALLOWED.contentType, body: ALLOWED.body }], [second.endpoint]);
    const joined = errors.join(' | ');
    check('#720 with two tuples, the refusal is measured against the NEAREST one',
      /its endpoint "https:\/\/second\.test\/graphql" is approved, but its content_type and body do not match/.test(joined), joined);
    check('#720 ...and does not claim the endpoint is unapproved, which the worst match would',
      !/is not one this registry approves/.test(joined), joined);
    // And the accept direction with two tuples: each one still admits its own declaration, so
    // adding a tuple cannot take an existing probe with it.
    const a = parse([{ url: GNOMAD, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }]);
    const b = parse([{ url: second.endpoint, method: second.method,
      content_type: second.contentType, body: second.body }], [second.endpoint]);
    check('#720 ...and both tuples still admit their own declaration',
      a.errors.length === 0 && a.probes.size === 1 && b.errors.length === 0 && b.probes.size === 1,
      [a.errors, b.errors]);
  } finally {
    ALLOWED_PROBES.pop();
  }
  check('#720 ...and the synthetic tuple was removed again',
    ALLOWED_PROBES.length === 1 && ALLOWED_PROBES[0].endpoint === GNOMAD, ALLOWED_PROBES);
}
{
  // TWO TUPLES AT ONE ENDPOINT, which is the only arrangement in which "fewest mismatches" is
  // observable at all. The case above put its second tuple at a second endpoint, so the partition
  // reduced the list to one and the ranking never ran -- flipping `<` to `>` still changed nothing,
  // and the sweep said so. Measured rather than assumed, which is the point of running the sweep.
  //
  // The two differ in content type, so a declaration can name one of them unambiguously.
  const alt = { endpoint: GNOMAD, method: 'POST', contentType: 'application/graphql', body: '{__typename}' };
  ALLOWED_PROBES.push(alt);
  try {
    // content_type is `alt`'s; the body matches neither. Against `alt` that is ONE mismatch
    // (body); against the real tuple it is TWO (content_type and body). Nearest names `body` alone.
    // Worst would name both -- sending the author to change a content type that is already one of
    // the two approved ones.
    const { errors } = parse([{ url: GNOMAD, method: 'POST',
      content_type: alt.contentType, body: '{"query":"{nope}"}' }]);
    const joined = errors.join(' | ');
    check('#720 two tuples at one endpoint: the nearest names only the element that disagrees',
      /but its body does not match the probe approved there/.test(joined), joined);
    check('#720 ...and not the content_type, which is one of the two approved there',
      !/content_type/.test(joined), joined);
    // Both payloads are admitted at that endpoint, so adding a tuple widens rather than replaces.
    const a = parse([{ url: GNOMAD, method: 'POST', content_type: ALLOWED.contentType, body: ALLOWED.body }]);
    const b = parse([{ url: GNOMAD, method: 'POST', content_type: alt.contentType, body: alt.body }]);
    check('#720 ...and either approved payload at that endpoint is accepted',
      a.errors.length === 0 && b.errors.length === 0, [a.errors, b.errors]);
  } finally {
    ALLOWED_PROBES.pop();
  }
  check('#720 ...and that tuple was removed again too',
    ALLOWED_PROBES.length === 1 && ALLOWED_PROBES[0].contentType === 'application/json', ALLOWED_PROBES);
}
// The method's own clause. A wrong method is refused twice over -- by the derived allow-list and
// by the tuple -- so the tuple's clause is asserted here rather than inferred from the verdict.
{
  const { errors } = parse([{ url: GNOMAD, method: 'GET', content_type: ALLOWED.contentType, body: ALLOWED.body }]);
  const joined = errors.join(' | ');
  check('#720 refuse: a wrong method gets its own clause from the tuple check too',
    /its method does not match the probe approved there/.test(joined), joined);
  check('#720 ...as well as the derived allow-list\'s own message',
    /is not allowed — only POST appears in ALLOWED_PROBES/.test(joined), joined);
}
// Every diagnostic this rule can emit stays inside the bound the rest of the suite asserts. The
// userinfo clause was 403 characters on its first draft, which is over it.
{
  const long = `https://gnomad.broadinstitute.org/${'a'.repeat(5000)}`;
  const worst = [
    [{ url: 'https://u:secret@gnomad.broadinstitute.org/api' }, ['https://u:secret@gnomad.broadinstitute.org/api']],
    [{ url: long }, [long]],
    [{ url: GNOMAD, content_type: 'text/plain', body: '{"query":"{x}"}' }, undefined],
  ].flatMap(([over, declared]) => parse([{ url: GNOMAD, method: ALLOWED.method,
    content_type: ALLOWED.contentType, body: ALLOWED.body, ...over }], declared).errors);
  check('#720 every endpoint diagnostic is non-empty and under the 400-character bound',
    worst.length > 0 && worst.every((e) => e.length < 400 && !/[\r\n]/.test(e)),
    worst.map((e) => e.length));
}


// ---- #709 finding 3: a diagnostic must not be able to kill the run ----
//
// `String(x)` calls x.toString. A YAML mapping with a non-callable own `toString` made it throw
// TypeError while the parser built an error message, and BOTH entry points died with it --
// validation aborted and the liveness checker exited before writing a report, so one contributor
// file could suppress the whole report. Nothing contributor-written is coerced now; it is
// described. Each shape below reaches a different message.
const hostile = () => Object.create(null, { toString: { value: 1, enumerable: true } });
for (const [what, raw] of [
  ['as the whole key', hostile()],
  ['as a list entry', [hostile()]],
  ['as a url', [{ url: hostile(), method: 'POST' }]],
  ['as a method', [{ url: GNOMAD, method: hostile() }]],
  ['as a body', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: hostile() }]],
  ['as a content_type', [{ url: GNOMAD, method: 'POST', content_type: hostile(), body: 'x' }]],
]) {
  let threw = null, out = null;
  try { out = parse(raw); } catch (e) { threw = e; }
  check(`#709 a value whose toString is not callable does not throw, ${what}`,
    threw === null && out.errors.length > 0 && out.probes.size === 0, threw ? String(threw.message) : out);
}


// ---- #709 finding 2: a diagnostic is one bounded line ----
//
// These messages reach a CI log and a public issue. A harmless multiline YAML method arrived in
// the human log as three lines.
{
  const multiline = 'POST\nX-Injected: yes\nmore';
  const { errors } = parse([{ url: GNOMAD, method: multiline }]);
  const joined = errors.join(' | ');
  check('#709 a multiline method does not become multiple log lines',
    errors.length > 0 && !/[\r\n]/.test(joined), joined);
  check('#709 ...and every diagnostic stays bounded',
    errors.length > 0 && errors.every((e) => e.length < 400), errors.map((e) => e.length));
}
{
  // A very long URL and a very long unknown key are both bounded too.
  //
  // THE HOST COMES FROM THE APPROVED ENDPOINT, not from a field called `host`. When the tuple
  // carried `host` this read `ALLOWED.host`; renaming the field left it interpolating `undefined`,
  // and the case went on passing because `https://undefined/aaa…` is refused too -- for the wrong
  // reason. Derived from the endpoint, so a rename cannot leave it measuring something else.
  const longUrl = `https://${new URL(ALLOWED.endpoint).host}/${'a'.repeat(5000)}`;
  const { errors } = parse([{ url: longUrl, method: 'POST', ['k'.repeat(900)]: 1 }], [longUrl]);
  check('#709 a long url and a long unknown key are both truncated in the message',
    errors.length > 0 && errors.every((e) => e.length < 400 && !/[\r\n]/.test(e)), errors.map((e) => e.length));
}


// ---- #709 finding 1, third leg, enforced in probeOnce rather than by the list ----
process.env.GITHUB_TOKEN = 'tok709';
{
  // A declared POST handed straight to probeOnce, bypassing the parser, at the one host that gets
  // a credential. No tuple permits this today -- the case above proves that -- so this is the
  // control for "someone later adds one": the retry must still be a GET and must never carry the
  // token on a POST.
  const GHU = 'https://api.github.com/repos/a/b/tags';
  const spec = { method: 'POST', contentType: 'application/json', body: '{"query":"{__typename}"}' };
  const r2 = await runDeclared(GHU, spec, (m, range, u, h) => (h.get('authorization')
    ? body('[]', { status: 200, headers: { 'content-type': 'application/json' } })
    : body('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ratelimit-remaining': '0' } })));
  // THE POPULATION FIRST, then the predicate over it. `[].every(p)` is `true`, so every assertion
  // below used to hold when the thing it checks NEVER HAPPENED: the round-2 audit removed the
  // credentialed retry entirely and these three cases stayed green, because the filtered list was
  // empty. An assertion about "the authenticated requests" is only an assertion if there was one.
  const authed = seen.filter((x) => x.auth);
  check('#709 an authenticated retry was actually SENT, or the three cases below are vacuous',
    authed.length === 1, seen);
  check('#709 the credentialed retry is a GET, never the declared POST',
    authed.length > 0 && authed.every((x) => x.method === 'GET'), seen);
  // An absence over the WHOLE list, so its population guard is that the list is non-empty and
  // that a POST was in fact attempted -- otherwise "no POST carries the token" is satisfied by
  // having sent no POST, which is not what this pins.
  check('#709 ...and the declared POST was attempted at all, or the next case is vacuous',
    seen.some((x) => x.method === 'POST'), seen);
  check('#709 ...and no POST ever carries the token',
    seen.length > 0 && seen.every((x) => x.method !== 'POST' || x.auth === null), seen);
  check('#709 ...and the retry sends no body',
    authed.length > 0 && authed.every((x) => x.body === null), seen);
  check('#709 ...and the verdict is still marked authenticated', r2.authenticated === true, r2);
}
delete process.env.GITHUB_TOKEN;


// ---- #688, second half: an unreachable prober is not a dead dataset ----
//
// `rejectIfInternal` sits above the slice the harness evaluates, so it is sliced separately here
// with `net`, `dns` and DNS_ATTEMPTS injected. It is tested directly because its verdict is what
// `probeOnce` now returns whole, and because the distinction it draws -- a defect in the page
// versus a fact about our resolver -- is the entire fix.
const netmod = await import('node:net');
const guardImpl = source.slice(at('// Every address a probe may not reach'), at('function looksLikeLogin('));
// DNS_ATTEMPTS is 1 here so a throwing lookup is not retried three times with backoff; the retry
// itself is not what these cases are about.
const makeGuard = (lookup) => new Function('net', 'dns', 'DNS_ATTEMPTS',
  `${guardImpl}return rejectIfInternal;`)(netmod, { lookup }, 1);
const asUrl = (u) => new URL(u);

{
  // THE ACCEPT CASE FIRST: an ordinary public host resolving to an ordinary public address is
  // not refused at all. A guard that refused this would take the whole registry down.
  const guard = makeGuard(async () => [{ address: '93.184.216.34' }]);
  // Not refused means a verdict with no `state` -- and since #718 it carries the vetted answer set,
  // which is what the request is then pinned to. Asserted whole, so a guard that returned the set
  // with a member dropped or rewritten fails here.
  const v = await guard(asUrl('https://data.test/f.csv'));
  check('#688 accept: a public host resolving publicly is not refused',
    v && !v.state && JSON.stringify(v.addresses) === JSON.stringify([{ address: '93.184.216.34' }]), v);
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


// ---- the address guard runs on EVERY hop, not only the declared URL ----
//
// "Re-checked on every hop, not just the first — otherwise a public URL redirects inward" is what
// the code says, and nothing tested it: restricting the guard to hop 0 survived a 30-mutation
// sweep, because every guard case above calls it directly rather than through a redirect.
{
  // A public declared URL that redirects to a name our resolver maps privately. The guard has to
  // fire at hop 1, and its verdict -- transient, because this is our resolver and not the dataset
  // -- has to be the one that comes back.
  const guard = makeGuard(async (host) => [{ address: host === 'inward.test' ? '127.0.0.2' : '93.184.216.34' }]);
  const asked = [];
  globalThis.fetch = async (u, o) => {
    asked.push(String(u));
    return asked.length === 1
      ? body(null, { status: 302, headers: { location: 'https://inward.test/f.csv' } })
      : body('x', { status: 200, headers: { 'content-type': 'text/csv' } });
  };
  const v = await makeProbeOnce(guard)('https://data.test/f.csv');
  check('#720 the address guard runs at the REDIRECT TARGET, not only at hop 0',
    v.state === 'transient' && /resolves to the private address/.test(String(v.reason)), v);
  check('#720 ...and the inward hop was never fetched',
    asked.length === 1 && asked[0] === 'https://data.test/f.csv', asked);
  // THE ACCEPT CONTROL, or the case above also passes for a guard that refuses everything.
  const okGuard = makeGuard(async () => [{ address: '93.184.216.34' }]);
  const asked2 = [];
  globalThis.fetch = async (u, o) => {
    asked2.push(String(u));
    return asked2.length === 1
      ? body(null, { status: 302, headers: { location: 'https://outward.test/f.csv' } })
      : body('x', { status: 200, headers: { 'content-type': 'text/csv' } });
  };
  const ok = await makeProbeOnce(okGuard)('https://data.test/f.csv');
  check('#720 control: a redirect to a PUBLIC host is followed and answers normally',
    ok.state === 'ok' && asked2.length === 2 && ok.via === 'outward.test', [ok, asked2]);
}


// ---- #720 round 2, finding 2: userinfo in the DECLARED url, refused before it is sent ----
//
// `parseDatasetProbes` refuses userinfo in a `dataset_probes` url, and that is the check an author
// sees. It cannot be the only one: a `datasets:` entry reaches the prober with no probe declared at
// all, and DATASET_URL_RE accepts userinfo. What used to happen then was not a missing check but a
// silent green -- Node's `Request` constructor throws, the catch turned it into `transient`,
// `probe()` retried and reported `inconclusive`, and the run exited 0. The TypeError's own message
// also quotes the whole URL, and `redactToken` only knows about GITHUB_TOKEN.
//
// The redirect-target half of this is covered above; this is hop 0.
for (const [what, url] of [
  ['a username', 'https://USERINFO_CANARY@data.test/f/PATH_CANARY'],
  ['a password', 'https://u:PASSWORD_CANARY@data.test/f/PATH_CANARY'],
  ['a password with no username', 'https://:PASSWORD_CANARY@data.test/f/PATH_CANARY'],
]) {
  const asked = [];
  globalThis.fetch = async (u, o) => { asked.push(String(u)); return body(null, { status: 200 }); };
  const v = await probeOnce(url);
  check(`#720 a declared URL carrying ${what} is DEAD, not inconclusive`,
    v.state === 'dead' && /credentials in its userinfo/.test(String(v.reason)), v);
  check(`#720 ...and nothing was sent at all: ${what}`, asked.length === 0, asked);
  check(`#720 ...and no part of the URL reaches the report: ${what}`,
    !JSON.stringify(v).includes('USERINFO_CANARY') && !JSON.stringify(v).includes('PASSWORD_CANARY')
      && !JSON.stringify(v).includes('PATH_CANARY'), v);
  // `dead` with NO numeric status, which is how this script marks a fault that is ours rather than
  // a host's: it is announced on the first pass and never deferred to the settle pass, because
  // asking again cannot change it.
  check(`#720 ...and it is final, not a settle candidate: ${what}`, typeof v.status !== 'number', v);
}
{
  // THE ACCEPT CONTROL. The guard must not refuse an ordinary URL -- an `@` is legal in a path and
  // in a query string, and neither is userinfo.
  for (const url of ['https://data.test/f.csv', 'https://data.test/a@b.csv', 'https://data.test/f?to=a@b.com']) {
    const asked = [];
    globalThis.fetch = async (u, o) => { asked.push(String(u)); return body(null, { status: 200 }); };
    const v = await probeOnce(url);
    check(`#720 accept: no userinfo, so it is probed normally: ${url}`,
      v.state === 'ok' && asked.length === 1, [v, asked]);
  }
}


// ---- where the two branches meet: a DECLARED probe lands in the same bucket a GET would ----
//
// #709 made an environment-attributable refusal `transient` rather than `dead`. #688 added a
// request shape that does not go through HEAD/GET at all. Nothing tested the join, and the join is
// where a merge of the two could quietly go wrong: if a declared POST were classified any
// differently, the one page in the registry that declares a probe would be the one page whose
// flaps are reported as deaths.
//
// `probe()` is the function that turns a retried transient into `inconclusive`, and it sits below
// the slice above, so it is sliced too rather than restated -- with `RETRIES` injected so a case
// can choose whether a retry happens, and without the 500ms backoff that RETRIES 0 avoids.
const probeImpl = source.slice(at('async function probe('), at('function collect('));
const makeProbe = (once, retries = 0) => new Function('RETRIES', 'probeOnce', 'classificationMoved', 'isClientErrorStatus', 'attemptOf',
  `${probeImpl}return probe;`)(retries, once, classificationMoved, isClientErrorStatus, attemptOf);
{
  // The guard's own verdict, on a URL that carries a declared probe. The guard runs BEFORE the
  // declared request, so the POST is never sent, and the verdict that comes back whole is the
  // guard's -- transient, because our resolver is not evidence about gnomAD.
  const guard = makeGuard(async () => [{ address: '127.0.0.2' }]);
  const spec = { method: 'POST', contentType: ALLOWED.contentType, body: ALLOWED.body };
  const sent = [];
  globalThis.fetch = async (u, o) => { sent.push(o.method); return body(null, { status: 200 }); };
  const v = await makeProbeOnce(guard)(GNOMAD, spec);
  check('#688+#709 a declared probe at a privately-resolving host is TRANSIENT, not dead',
    v.state === 'transient' && /resolves to the private address/.test(String(v.reason)), v);
  check('#688+#709 ...and the declared POST was never sent', sent.length === 0, sent);
  const final = await makeProbe(makeProbeOnce(guard))(GNOMAD, spec);
  check('#688+#709 ...and probe() reports it INCONCLUSIVE, which does not fail the build',
    final.state === 'inconclusive', final);
}
{
  // One layer out: the declared POST itself fails at the network. That is this prober's vantage
  // too, so it is transient, and `probe()` reports inconclusive after its retries.
  const spec = { method: 'POST', contentType: ALLOWED.contentType, body: ALLOWED.body };
  const asked = [];
  globalThis.fetch = async (u, o) => { asked.push(o.method); throw new Error('ECONNRESET'); };
  const final = await makeProbe(probeOnce, 1)(GNOMAD, spec);
  check('#688+#709 a declared POST failing at the network is inconclusive, not dead',
    final.state === 'inconclusive' && final.status === 0, final);
  check('#688+#709 ...and the RETRY asked with the declaration, never a bare GET or HEAD',
    asked.length === 2 && asked.every((m) => m === 'POST'), asked);

  // THE CONTROL, the default path in the same situation. Without it these cases measure `probe()`
  // and say nothing about where the declared path sits inside it.
  const askedPlain = [];
  globalThis.fetch = async (u, o) => { askedPlain.push(o.method); throw new Error('ECONNRESET'); };
  const plain = await makeProbe(probeOnce, 1)(U);
  check('#688+#709 control: an undeclared URL in the same situation is inconclusive too',
    plain.state === 'inconclusive' && plain.status === 0, plain);
  check('#688+#709 control: ...and asked with HEAD, the default shape',
    askedPlain.length === 2 && askedPlain.every((m) => m === 'HEAD'), askedPlain);
}
{
  // And the direction that must NOT move: a declared POST answered 404 by a host that is plainly
  // reachable is still a finding. `inconclusive` is for not knowing; this is knowing.
  const spec = { method: 'POST', contentType: ALLOWED.contentType, body: ALLOWED.body };
  globalThis.fetch = async () => body('{"errors":[]}', { status: 404, headers: { 'content-type': 'application/json' } });
  const final = await makeProbe(probeOnce)(GNOMAD, spec);
  check('#688+#709 control: a declared POST answered 404 is still DEAD',
    final.state === 'dead' && final.status === 404, final);
}




// ---- #718: the address that was vetted is the address that is connected to ----
//
// The guard used to return null and leave `fetch()` to resolve the name a second time, so a name
// whose answer changed between the two lookups was probed at an address the guard never saw. The
// guard now hands back its checked answer set, every request at that hop is pinned to it, and the
// transport connects only there. Three layers, each tested where it lives.
{
  // LAYER 1, the wiring. A resolver whose FIRST answer is public and every later answer private --
  // rebinding in its simplest shape. The name must be resolved exactly once for the hop, and every
  // request at the hop (here a HEAD and its GET fallback) must carry the first, vetted answer.
  let lookups = 0;
  const rebinding = makeGuard(async () => (lookups++ === 0 ? [{ address: '93.184.216.34', family: 4 }] : [{ address: '127.0.0.1', family: 4 }]));
  pinsSeen = [];
  globalThis.fetch = async (u, o) => body(null, { status: o.method === 'HEAD' ? 404 : 200 });
  const v = await makeProbeOnce(rebinding)('https://rebind.test/f.csv');
  check('#718 a hop is resolved ONCE, however many requests it makes', lookups === 1 && pinsSeen.length === 2, [lookups, pinsSeen]);
  check('#718 ...and every request at the hop is pinned to the vetted answer, never a later one',
    pinsSeen.length === 2 && pinsSeen.every((p) => JSON.stringify(p) === JSON.stringify([{ address: '93.184.216.34', family: 4 }])), pinsSeen);
  check('#718 ...and the probe answers normally', v.state === 'ok', v);
}
{
  // LAYER 1, across a redirect: each hop is vetted and pinned AFRESH. A pin carried over from hop 0
  // would connect the redirect target to the declared host's address.
  const sets = { 'data.test': [{ address: '93.184.216.34', family: 4 }], 'cdn.test': [{ address: '93.184.216.35', family: 4 }, { address: '2606:4700::1111', family: 6 }] };
  const guard = makeGuard(async (host) => sets[host]);
  pinsSeen = [];
  let n = 0;
  globalThis.fetch = async () => (n++ === 0
    ? body(null, { status: 302, headers: { location: 'https://cdn.test/f.csv' } })
    : body('x', { status: 200, headers: { 'content-type': 'text/csv' } }));
  const v = await makeProbeOnce(guard)('https://data.test/f.csv');
  check('#718 a redirect target is pinned to ITS OWN vetted set, the whole set',
    v.state === 'ok' && pinsSeen.length === 2
      && JSON.stringify(pinsSeen[0]) === JSON.stringify(sets['data.test'])
      && JSON.stringify(pinsSeen[1]) === JSON.stringify(sets['cdn.test']), [v, pinsSeen]);
}
{
  // LAYER 1, the refusal: a redirect hop whose answer set has a private member -- even alongside a
  // public one -- is refused whole and never requested. Measured before choosing the whole-name
  // rule: no declared host has a mixed answer set (see rejectIfInternal).
  const guard = makeGuard(async (host) => (host === 'mixed.test'
    ? [{ address: '93.184.216.36', family: 4 }, { address: '10.0.0.7', family: 4 }]
    : [{ address: '93.184.216.34', family: 4 }]));
  const asked = [];
  pinsSeen = [];
  globalThis.fetch = async (u) => {
    asked.push(String(u));
    return body(null, { status: 302, headers: { location: 'https://mixed.test/f.csv' } });
  };
  const v = await makeProbeOnce(guard)('https://data.test/f.csv');
  check('#718 a redirect hop resolving to a private address (with a public one beside it) is REFUSED',
    v.state === 'transient' && /private address 10\.0\.0\.7/.test(String(v.reason)), v);
  check('#718 ...and that hop was never requested', asked.length === 1 && asked[0] === 'https://data.test/f.csv' && pinsSeen.length === 1, [asked, pinsSeen]);
}
{
  // LAYER 2, the transport, against a REAL socket. `rebind.test` cannot resolve anywhere (.test is
  // reserved), so if pinnedRequest consulted DNS at all the request would die with ENOTFOUND and no
  // connection would arrive. One arriving at the pinned loopback address, carrying the hostname as
  // its TLS server name, is the transport connecting to the vetted address and nowhere else. The
  // handshake is then dropped; the request failing afterwards is expected and is not what is tested.
  const net2 = await import('node:net');
  const https2 = await import('node:https');
  const transportSrc = source.slice(at('function pinnedRequest('), at('function looksLikeLogin('));
  const pinnedRequest = new Function('https', 'net', `${transportSrc}return pinnedRequest;`)(https2.default, net2.default);
  const hello = await new Promise((resolve) => {
    const srv = net2.createServer((sock) => {
      sock.once('data', (d) => { resolve({ sni: d.includes(Buffer.from('rebind.test')), alpn: d.includes(Buffer.from('http/1.1')), at: sock.localAddress }); sock.destroy(); srv.close(); });
    });
    srv.listen(0, '127.0.0.1', async () => {
      const port = srv.address().port;
      try { await pinnedRequest(`https://rebind.test:${port}/f.csv`, { method: 'HEAD', headers: {} }, [{ address: '127.0.0.1', family: 4 }]); }
      catch (e) { if (e.code === 'ENOTFOUND') { resolve({ sni: false, at: null, enotfound: true }); srv.close(); } }
    });
  });
  check('#718 the transport connects to the pinned address without resolving the name',
    hello.at === '127.0.0.1' && !hello.enotfound, hello);
  check('#718 ...and still sends the hostname as the TLS server name', hello.sni === true, hello);
  // The hello must look like the one `fetch` sent, which offered http/1.1 by ALPN. Without it two
  // hosts answered the GitHub runner 403 with an HTML page on the first CI run of this transport.
  check('#718 ...and offers http/1.1 by ALPN, as fetch did', hello.alpn === true, hello);
  // THE HEADERS ON THE WIRE match what `fetch` sent, in its order. Checked by handing the same
  // function node:http in place of node:https, so a plain local server can read the request; the
  // header block is built before the module is touched, so this is the block a host receives.
  const http2 = await import('node:http');
  // `protocol` is the one option node:http refuses for an https: value; everything else is passed
  // through untouched.
  const plain = { request: (o, cb) => http2.default.request({ ...o, protocol: 'http:' }, cb) };
  const viaHttp = new Function('https', 'net', `${transportSrc}return pinnedRequest;`)(plain, net2.default);
  const raw = await new Promise((resolve) => {
    const srv = http2.createServer((q, res) => { resolve(q.rawHeaders); res.end(); srv.close(); });
    srv.listen(0, '127.0.0.1', () => {
      viaHttp(`https://rebind.test:${srv.address().port}/f.csv`, { method: 'HEAD', headers: { 'User-Agent': 'ua', Accept: '*/*' } },
        [{ address: '127.0.0.1', family: 4 }]).then((r) => r.body.cancel(), (e) => resolve([`request failed: ${e.message}`]));
    });
  });
  const names = raw.filter((_, i) => i % 2 === 0).map((n) => n.toLowerCase());
  check('#718 the request carries fetch\'s header set, in fetch\'s order, with the hostname as Host',
    JSON.stringify(names) === JSON.stringify(['host', 'connection', 'user-agent', 'accept', 'accept-language', 'sec-fetch-mode', 'accept-encoding'])
      && /^rebind\.test:\d+$/.test(raw[1]), raw);
  // ---- audit of #735, P2-5: accept-encoding per request, as fetch sends it over HTTPS ----
  // Read off Node's own fetch against a local HTTPS server on 2026-12-28: `br, gzip, deflate` on a
  // request with no Range, `identity` on the ranged GET.
  const askedWith = async (headers, method) => new Promise((resolve) => {
    const srv = http2.createServer((q, res) => { resolve(q.headers['accept-encoding']); res.end(); srv.close(); });
    srv.listen(0, '127.0.0.1', () => {
      viaHttp(`https://rebind.test:${srv.address().port}/f.csv`, { method, headers }, [{ address: '127.0.0.1', family: 4 }])
        .then((r) => r.body.cancel(), (e) => resolve(`request failed: ${e.message}`));
    });
  });
  const aeHead = await askedWith({ 'User-Agent': 'ua', Accept: '*/*' }, 'HEAD');
  const aeRange = await askedWith({ 'User-Agent': 'ua', Accept: '*/*', Range: 'bytes=0-0' }, 'GET');
  check('#735 P2-5 accept-encoding is fetch\'s: br, gzip, deflate without a Range', aeHead === 'br, gzip, deflate', aeHead);
  check('#735 P2-5 ...and identity on the ranged GET, as fetch sends it', aeRange === 'identity', aeRange);

  // ---- round 3: Connection per method, as fetch sends it -- close on HEAD, keep-alive otherwise ----
  // And keep-alive must not leave a socket open: the server records the socket closing after the
  // transport has read the headers and cancelled the body.
  const within = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r({ hung: true }), ms))]);
  const connWith = async (headers, method, body) => new Promise((resolve) => {
    const srv = http2.createServer((q, res) => {
      const conn = q.headers.connection;
      q.socket.on('close', () => { srv.close(); resolve({ conn, closed: true }); });
      res.end('payload');
    });
    srv.listen(0, '127.0.0.1', () => {
      viaHttp(`https://rebind.test:${srv.address().port}/f.csv`, { method, headers, body }, [{ address: '127.0.0.1', family: 4 }])
        .then((r) => r.body.cancel(), (e) => resolve({ err: e.message }));
    });
  });
  const cHead = await within(connWith({ Accept: '*/*' }, 'HEAD'), 3000);
  const cGet = await within(connWith({ Accept: '*/*', Range: 'bytes=0-0' }, 'GET'), 3000);
  const cPost = await within(connWith({ Accept: '*/*', 'Content-Type': 'application/json' }, 'POST', '{"q":1}'), 3000);
  check('R3 Connection: close on HEAD, as fetch sends it', cHead.conn === 'close' && cHead.closed, cHead);
  check('R3 Connection: keep-alive on the ranged GET, and the socket is still closed after', cGet.conn === 'keep-alive' && cGet.closed, cGet);
  check('R3 Connection: keep-alive on a declared POST, and the socket is still closed after', cPost.conn === 'keep-alive' && cPost.closed, cPost);

  // ---- P2-5: a header sent twice is JOINED, as fetch's Headers joins it, not truncated to the first ----
  const dup = await new Promise((resolve) => {
    const srv = net2.createServer((sock) => {
      sock.once('data', () => {
        sock.end('HTTP/1.1 302 Found\r\nLocation: /first\r\nLocation: /second\r\nContent-Type: text/csv\r\n'
          + 'Content-Type: text/html\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
      });
    });
    srv.listen(0, '127.0.0.1', () => {
      viaHttp(`https://rebind.test:${srv.address().port}/f.csv`, { method: 'HEAD', headers: {} }, [{ address: '127.0.0.1', family: 4 }])
        .then((r) => { r.body.cancel(); srv.close(); resolve({ loc: r.headers.get('location'), ct: r.headers.get('content-type') }); },
          (e) => { srv.close(); resolve({ err: e.message }); });
    });
  });
  check('#735 P2-5 duplicate Location and Content-Type are joined the way fetch joins them',
    dup.loc === '/first, /second' && dup.ct === 'text/csv, text/html', dup);

  // ---- P1-2: an unrequested 101 upgrade SETTLES, and the socket is closed ----
  // With no `upgrade` listener Node closes the socket and emits neither `response` nor `error`, so
  // the probe hung forever and the report was never written. Bounded here by a race, so a
  // regression fails this case instead of hanging the suite.
  {
    let closedAtServer = false;
    const srv = net2.createServer((sock) => {
      sock.on('close', () => { closedAtServer = true; });
      sock.once('data', () => sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n'));
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const out = await within(viaHttp(`https://rebind.test:${srv.address().port}/f.csv`, { method: 'HEAD', headers: {} },
      [{ address: '127.0.0.1', family: 4 }]).then(() => ({ resolved: true }), (e) => ({ err: e.message })), 3000);
    await new Promise((r) => setTimeout(r, 100));
    srv.close();
    check('#735 P1-2 an unrequested 101 upgrade REJECTS rather than hanging', /upgrade that was not asked for/.test(String(out.err)), out);
    check('#735 P1-2 ...and the socket is closed', closedAtServer, closedAtServer);
  }
  {
    // Any close before a response settles too: the server accepts, reads, and hangs up.
    const srv = net2.createServer((sock) => sock.once('data', () => sock.destroy()));
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const out = await within(viaHttp(`https://rebind.test:${srv.address().port}/f.csv`, { method: 'HEAD', headers: {} },
      [{ address: '127.0.0.1', family: 4 }]).then(() => ({ resolved: true }), (e) => ({ err: e.message })), 3000);
    srv.close();
    check('#735 P1-2 a connection closed before any response REJECTS', typeof out.err === 'string' && !out.hung, out);
  }

  // ---- P1-1: a literal private address in any spelling is refused BEFORE a connection ----
  // Node does not call the pinned `lookup` for an IP literal, so the guard is the whole defence
  // there. Real guard, real transport, a real listener on 127.0.0.1: nothing may arrive.
  {
    let arrived = 0;
    const srv = net2.createServer((sock) => { arrived++; sock.destroy(); });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const port = srv.address().port;
    const realGuard = makeGuard(async () => { throw new Error('no lookup should happen for a literal'); });
    const realProbeOnce = new Function('rejectIfInternal', 'publicUrl', 'pinnedRequest',
      `${impl}const TIMEOUT_MS=500;const MAX_REDIRECTS=5;const UA="t";const LOGIN_RE=/(?:login)/i;const LOGIN_QUERY_RE=/(?:login)/i;return probeOnce;`
    )(realGuard, publicUrl, pinnedRequest);
    const v = await realProbeOnce(`https://[::ffff:127.0.0.1]:${port}/f.csv`);
    await new Promise((r) => setTimeout(r, 50));
    srv.close();
    check('#735 P1-1 [::ffff:127.0.0.1] (which the URL parser writes as ::ffff:7f00:1) is refused as private',
      v.state === 'dead' && /private or link-local/.test(String(v.reason)), v);
    check('#735 P1-1 ...and nothing reached the loopback listener', arrived === 0, arrived);
  }
  {
  // P1-1, the table, for URL literals and DNS answers alike. Every spelling here was either missed
  // outright before (hex mapped, mapped non-loopback ranges, fe90::-febf::) or never listed.
  const refusedLiterals = ['[::ffff:7f00:1]', '[::ffff:a00:1]', '[::ffff:c0a8:1]', '[::ffff:a9fe:a9fe]', '[::ffff:6440:1]',
    '[fe90::1]', '[febf::1]', '[fc00::1]', '[fd12::1]', '[::]', '[::1]', '[64:ff9b::7f00:1]', '[64:ff9b:1::1]', '[2002:a9fe:a9fe::1]',
    '[ff02::1]', '[2001:db8::1]', '[fec0::1]', '0.0.0.1', '224.0.0.1', '239.255.255.250', '240.0.0.1', '255.255.255.255',
    '198.18.0.1', '192.0.2.1', '198.51.100.7', '203.0.113.9', '192.0.0.8', '100.127.255.254',
    // audit round 2: benchmarking 2001:2::/48, and both halves of 100::/63 (discard /64, dummy /64).
    '[2001:2::1]', '[2001:2:0:ffff::1]', '[100::1]', '[100::ffff:1]', '[100:0:0:1::1]',
    // audit round 3: 5f00::/16, forwardable only within an administrative domain.
    '[5f00::1]', '[5f00:ffff::1]'];
  const noLookup = makeGuard(async () => { throw new Error('no lookup should happen for a literal'); });
  const missedLit = [];
  for (const lit of refusedLiterals) {
    const v = await noLookup(asUrl(`https://${lit}/f.csv`));
    if (!(v && v.state === 'dead' && /private or link-local/.test(v.reason))) missedLit.push([lit, v]);
  }
  check('#735 P1-1 every private/reserved literal spelling is refused as a declaration defect', missedLit.length === 0, missedLit);
  const missedDns = [];
  for (const lit of refusedLiterals) {
    const addr = lit.replace(/^\[|\]$/g, '');
    const v = await makeGuard(async () => [{ address: addr, family: addr.includes(':') ? 6 : 4 }])(asUrl('https://public.test/f.csv'));
    if (!(v && v.state === 'transient' && /resolves to the private address/.test(v.reason))) missedDns.push([addr, v]);
  }
  check('#735 P1-1 ...and the same addresses as DNS answers are refused as our resolver', missedDns.length === 0, missedDns);
  // THE ACCEPT CONTROL, or a guard that refuses everything passes the two cases above.
  const okLiterals = ['[2606:4700::1111]', '8.8.8.8', '93.184.216.34', '[::ffff:808:808]', '[64:ff9b::808:808]', '[2002:808:808::1]'];
  const wronglyRefused = [];
  for (const lit of okLiterals) {
    const addr = lit.replace(/^\[|\]$/g, '');
    const v = await makeGuard(async () => [{ address: addr, family: addr.includes(':') ? 6 : 4 }])(asUrl(`https://${lit}/f.csv`));
    if (!v || v.state) wronglyRefused.push([lit, v]);
  }
  check('#735 P1-1 control: public addresses, including public IPv4 inside a mapped/NAT64/6to4 form, are accepted',
    wronglyRefused.length === 0, wronglyRefused);
  }
  // FAIL CLOSED. A caller that forgot to vet must not fall through to resolving the name: no pin, no
  // connection. The server here would record any connection at all.
  let connected = false;
  const srv = net2.createServer((sock) => { connected = true; sock.destroy(); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const errs = [];
  for (const pin of [null, undefined, []]) {
    try { await pinnedRequest(`https://localhost:${srv.address().port}/f.csv`, { method: 'HEAD', headers: {} }, pin); errs.push('resolved'); }
    catch (e) { errs.push(String(e.message)); }
  }
  await new Promise((r) => setTimeout(r, 50));
  srv.close();
  check('#718 the transport REFUSES to run with no vetted address, and connects nowhere',
    errs.length === 3 && errs.every((m) => /no vetted address for this request/.test(m)) && !connected, [errs, connected]);
}


// ---- audit round 2: fetch's blocked ports, root-dotted internal names, credential and resolver provenance ----
{
  // 1: a blocked port is refused before anything is resolved or sent, at hop 0 and at a redirect hop.
  const noLookup = makeGuard(async () => { throw new Error('no lookup should happen'); });
  for (const port of [25, 6000, 10080]) {
    const v = await noLookup(asUrl(`https://data.test:${port}/f.csv`));
    check(`R2-1 port ${port} is refused before resolving, as fetch refused it`, v && v.state === 'dead' && /blocked-port list/.test(v.reason), v);
  }
  const okPort = await makeGuard(async () => [{ address: '93.184.216.34', family: 4 }])(asUrl('https://data.test:8443/f.csv'));
  check('R2-1 control: an ordinary non-default port is not refused', okPort && !okPort.state, okPort);
  const asked = [];
  globalThis.fetch = async (u) => { asked.push(String(u)); return body(null, { status: 302, headers: { location: 'https://smtp.test:25/' } }); };
  const v = await makeProbeOnce(makeGuard(async () => [{ address: '93.184.216.34', family: 4 }]))('https://data.test/f.csv');
  check('R2-1 a redirect to a blocked port is refused, and that hop is never requested',
    v.state === 'dead' && /blocked-port list/.test(String(v.reason)) && asked.length === 1, [v, asked]);
  // And the transport refuses on its own, so a caller that skipped the guard still cannot reach it.
  const net3 = await import('node:net');
  const https3 = await import('node:https');
  const tSrc = source.slice(at('function pinnedRequest('), at('function looksLikeLogin('));
  const pr = new Function('https', 'net', `${tSrc}return pinnedRequest;`)(https3.default, net3.default);
  let e1 = null;
  try { await pr('https://smtp.test:25/', { method: 'HEAD', headers: {} }, [{ address: '127.0.0.1', family: 4 }]); } catch (e) { e1 = e; }
  check('R2-1 the transport itself refuses a blocked port', e1 && /blocked-port list/.test(e1.message), String(e1));
}
{
  // 2: a trailing root dot does not get an internal name past the suffix test.
  const noLookup = makeGuard(async () => { throw new Error('no lookup should happen'); });
  const missed = [];
  for (const h of ['foo.internal.', 'localhost.', 'a.localhost..', 'FOO.INTERNAL.', 'internal', 'internal.', 'INTERNAL..']) {
    const v = await noLookup(asUrl(`https://${h}/f.csv`));
    if (!(v && v.state === 'dead' && /is an internal name/.test(v.reason))) missed.push([h, v]);
  }
  check('R2-2 root-dotted and upper-case internal names are refused', missed.length === 0, missed);
}
{
  // 4: a resolver refusal is marked as sending nothing, so it is never read as the host's outage.
  const v = await makeProbeOnce(makeGuard(async () => [{ address: '10.1.2.3', family: 4 }]))('https://data.test/f.csv');
  check('R2-4 a resolver refusal carries noRequest', v.state === 'transient' && v.noRequest === true, v);
  // 4: an authenticated retry that THROWS is still marked authenticated.
  process.env.GITHUB_TOKEN = 'tokR2';
  const r = await runFrom('https://api.github.com/repos/a/b/tags', (m, range, u, h) => {
    if (h.get('authorization')) throw new Error('ECONNRESET');
    return body('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ratelimit-remaining': '0' } });
  });
  delete process.env.GITHUB_TOKEN;
  check('R2-4 an authenticated retry that throws is marked authenticated', r.state === 'transient' && r.authenticated === true, r);
}

// ---- #726: a host whose answers move between unavailable and client error is held ----
//
// `probe()` is where a URL's attempts meet. A 503 and then a 400 in one probe is the PubTator3
// shape: maintenance served as 503, then as 400. Held as inconclusive with both statuses quoted,
// in order. The controls matter as much: a first-attempt 4xx is still a death, a 429 is not
// "unavailable", and a recovery is still a recovery.
{
  const seq = (statuses) => {
    let i = 0;
    return async (u, o) => {
      // One answer per ATTEMPT: a HEAD that falls back to GET is one attempt, so the GET gets the
      // same status the HEAD did.
      const st = statuses[Math.min(o.method === 'GET' ? i - 1 : i++, statuses.length - 1)];
      if (st === 'throw') throw new Error('ECONNRESET');
      return body(null, { status: st });
    };
  };
  globalThis.fetch = seq([503, 400]);
  let v = await makeProbe(probeOnce, 2)(U);
  check('#726 a 503 then a 400 in one probe is HELD as inconclusive, not dead',
    v.state === 'inconclusive' && /HTTP 503, then HTTP 400/.test(String(v.reason)), v);
  check('#726 ...and both answers are recorded, in the order they arrived',
    JSON.stringify((v.classificationMoved || []).map((a) => a.status)) === '[503,400]', v);

  globalThis.fetch = seq(['throw', 404]);
  v = await makeProbe(probeOnce, 2)(U);
  check('#726 no answer at all (a reset) and then a 404 is held too, quoting the network failure',
    v.state === 'inconclusive' && /ECONNRESET, then HTTP 404/.test(String(v.reason)), v);

  globalThis.fetch = seq([400]);
  v = await makeProbe(probeOnce, 2)(U);
  check('#726 control: a 400 on the FIRST attempt is still dead -- option 1, accepted',
    v.state === 'dead' && v.status === 400 && v.classificationMoved === undefined, v);

  globalThis.fetch = seq([429, 404]);
  v = await makeProbe(probeOnce, 2)(U);
  check('#726 control: a 429 then a 404 is still dead -- a rate limit is the host answering',
    v.state === 'dead' && v.status === 404, v);

  globalThis.fetch = seq([503, 200]);
  v = await makeProbe(probeOnce, 2)(U);
  check('#726 control: a 503 then a 200 is ok, not held', v.state === 'ok', v);

  globalThis.fetch = seq([503, 503, 503]);
  v = await makeProbe(probeOnce, 2)(U);
  check('#726 control: three 503s are inconclusive exactly as before, with no moved trail',
    v.state === 'inconclusive' && v.status === 503 && v.classificationMoved === undefined, v);

  // #735 P2-4: probe() carries EVERY attempt, so the settle merge can see a 503 that a probe ending
  // on a 429 would otherwise have hidden.
  globalThis.fetch = seq([503, 429, 429]);
  v = await makeProbe(probeOnce, 2)(U);
  check('#735 P2-4 probe() records every attempt, not only the last',
    JSON.stringify((v.attempts || []).map((a) => a.status)) === '[503,429,429]', v);

  // #735 P2-4: a network failure at a REDIRECT TARGET names that host, so a hold can tell it apart
  // from the declared host.
  let hop = 0;
  globalThis.fetch = async () => { if (hop++ === 0) return body(null, { status: 302, headers: { location: 'https://cdn.test/f' } }); throw new Error('ECONNRESET'); };
  v = await probeOnce(U);
  check('#735 P2-4 a network failure after a redirect carries the hop it happened at', v.state === 'transient' && v.via === 'cdn.test', v);
}
{
  // ROUND 3 P1, through the REAL probe(): the first pass holds a 503-then-404 at a redirect target;
  // the recheck gets three 403s at that target, which probeOnce calls unattributable (transient) and
  // probe() reports inconclusive. The merge must read that classification, not the raw 403, and the
  // row must stay held -- the second ask never creates a death.
  const chain = (cdnStatuses) => {
    let i = 0;
    return async (u) => (String(u).startsWith('https://cdn.test/')
      ? body(null, { status: cdnStatuses[Math.min(i++, cdnStatuses.length - 1)] })
      : body(null, { status: 302, headers: { location: 'https://cdn.test/f' } }));
  };
  globalThis.fetch = chain([503, 404]);
  const first = await makeProbe(probeOnce, 2)(U);
  check('R3 P1 setup: 503 then 404 at the redirect target is held on the first pass', isHeld(first) && first.via === 'cdn.test', first);
  globalThis.fetch = chain([403, 403, 403]);
  const second = await makeProbe(probeOnce, 2)(U);
  check('R3 P1 setup: three 403s at a redirect target are inconclusive, not dead', second.state === 'inconclusive' && second.status === 403, second);
  const { merged } = applySettle([first], [{ row: 0, ...second }]);
  check('R3 P1 held, then three unattributable 403s -> still held, not dead', merged[0].state === 'inconclusive' && isHeld(merged[0]), merged[0]);

  // The anonymous api.github.com rate limit, no token: transient, inconclusive, and the held row stays held.
  const GH = 'https://api.github.com/repos/a/b/tags';
  let n = 0;
  globalThis.fetch = async () => (n++ === 0 ? body(null, { status: 503 }) : body(null, { status: 404 }));
  const ghFirst = await makeProbe(probeOnce, 2)(GH);
  globalThis.fetch = async () => body('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ratelimit-remaining': '0' } });
  const ghSecond = await makeProbe(probeOnce, 2)(GH);
  const gm = applySettle([ghFirst], [{ row: 0, ...ghSecond }]).merged[0];
  check('R3 P1 held, then an anonymous GitHub rate limit -> still held, not dead',
    isHeld(ghFirst) && ghSecond.state === 'inconclusive' && isHeld(gm), [ghFirst, ghSecond, gm]);
}
{
  // #735 P2-3: the CLI never says every dataset is reachable while a held row remains, and names it.
  const summarySrc = source.slice(at('  if (held.length) {'), at('}\n\n// process.exitCode'));
  const lines = [];
  const run = (held, failed) => {
    lines.length = 0;
    new Function('console', 'held', 'failed', 'jobs', summarySrc)({ log: (x) => lines.push(x) }, held, failed, [{}]);
    return lines.join('\n');
  };
  const out = run([{ slug: 'pubtator3', url: 'https://h/x' }], 0);
  check('#735 P2-3 with a held row the run does NOT print that every dataset is reachable',
    !/every probed dataset is reachable/.test(out), out);
  check('#735 P2-3 ...and counts and names the held row', /1 dataset\(s\) held/.test(out) && /pubtator3 https:\/\/h\/x/.test(out), out);
  check('#735 P2-3 control: with nothing held or dead, it still says so', /every probed dataset is reachable/.test(run([], 0)), lines);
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


// ---- a fragment is not a different target, for the DECLARED PROBE ----
//
// The authentication half of this is the #694 block above: ONE `sameTarget` comparison in
// check-datasets.js answers both questions, so these cases and those pin the same line from two
// directions. A mutation that widens or narrows it has to fail in both places.
{
  // A fragment-only 307. A fragment is never sent to a server, so this is the SAME target: the
  // declared probe must keep applying. Before the fix the comparison used `href`, the probe
  // stopped applying, and the HEAD's 200 was accepted as the verdict.
  const spec = { method: 'POST', contentType: ALLOWED.contentType, body: ALLOWED.body };
  let hop = 0;
  const r3 = await runDeclared(GNOMAD, spec, (m) => (hop++ === 0
    ? body(null, { status: 307, headers: { location: `${GNOMAD}#section` } })
    : body('{"data":{}}', { status: 200, headers: { 'content-type': 'application/json' } })));
  check('#709 a fragment-only redirect keeps the declared probe applying',
    seen.length === 2 && seen.every((x) => x.method === 'POST'), seen);
  check('#709 ...and does not silently become a HEAD whose 200 is accepted',
    seen.length > 0 && !seen.some((x) => x.method === 'HEAD') && r3.state === 'ok', [seen, r3]);
}

// ---- the settle pass's hand-off, the SHIPPED line rather than a stand-in for it ----
//
// `probeFn` lives in top-level code below the region the harness above evaluates, so it was
// reasoned about and not tested. That is a property of the harness, not of the line: it is a
// single expression and can be sliced and evaluated with `pool`, `CONCURRENCY` and `probe`
// injected, which is what this does. Two properties, and both have bitten this file before.
//
//   1. The DECLARED PROBE is carried into the second ask. Without it the settle pass would ask a
//      GraphQL endpoint a bare GET -- exactly #688 -- so a declared-probe URL could never recover
//      from a flap, and the failure would look like the dataset rather than like the wiring.
//   2. NOTHING from the first pass's answer is carried. Spreading the whole candidate once put
//      its first-pass `status` into the second result, so a second pass that threw came back as a
//      checker error wearing the first pass's 404.
const settleProbeFnSrc = source.slice(at('probeFn: (cands) =>'), at('onWait: (cands, ms) =>'));
{
  const asked = [];
  const poolStub = async (items, n, fn) => Promise.all(items.map(fn));
  const probeStub = async (u, declaredProbe) => {
    asked.push({ u, declaredProbe });
    return { state: 'ok', status: 206 };
  };
  const { probeFn } = new Function('pool', 'CONCURRENCY', 'probe',
    `return { ${settleProbeFnSrc} };`)(poolStub, 1, probeStub);

  // A candidate as settleCandidates builds one: the whole first-pass row plus `row`. So it
  // carries the first pass's state, status and reason as well as the declared probe.
  const spec = { method: 'POST', contentType: ALLOWED.contentType, body: ALLOWED.body };
  const rows = await probeFn([{
    slug: 'gnomad', url: GNOMAD, row: 3, declaredProbe: spec,
    state: 'dead', status: 404, reason: 'HTTP 404',
  }]);

  check('settle hand-off: the declared probe reaches the second ask',
    asked.length === 1 && asked[0].declaredProbe === spec && asked[0].u === GNOMAD, asked);
  check('settle hand-off: the row keeps its identity',
    rows[0].slug === 'gnomad' && rows[0].url === GNOMAD && rows[0].row === 3, rows);
  check('settle hand-off: the row carries the SECOND answer, not the first',
    rows[0].state === 'ok' && rows[0].status === 206 && rows[0].reason === undefined, rows);
  check('settle hand-off: and no declaredProbe leaks into the reported row',
    rows[0].declaredProbe === undefined, rows);
}
{
  // A candidate with no declared probe asks with null, not undefined, and not the whole row.
  const asked = [];
  const poolStub = async (items, n, fn) => Promise.all(items.map(fn));
  const probeStub = async (u, declaredProbe) => { asked.push(declaredProbe); return { state: 'dead', status: 404 }; };
  const { probeFn } = new Function('pool', 'CONCURRENCY', 'probe',
    `return { ${settleProbeFnSrc} };`)(poolStub, 1, probeStub);
  await probeFn([{ slug: 's', url: U, row: 0, state: 'dead', status: 404 }]);
  check('settle hand-off: a row with no declared probe asks with null', asked[0] === null, asked);
}


// ---- collect() hands the parser the RAW declaration, not its own filtered copy ----
//
// One parser given two different inputs is two rules again. check-datasets.js filters `datasets:`
// through DATASET_URL_RE to build the URLs it probes; handing that filtered list to the parser made
// a probe for a declared-but-unusable URL read as "not in datasets:" here and as something else in
// validate.js, which hands over the raw strings. The parser applies the predicate itself, so both
// callers pass the raw list -- and nothing else in this suite can see which list was passed,
// because collect() sits below the slice above and because no declared URL in the registry fails
// the predicate today (955 checked). So it is sliced and run against one synthetic page, with
// everything it reads injected.
const collectImpl = source.slice(at('function collect()'), at('async function pool('));
// One builder, so the cases below differ only in the page they are given and in what they stub.
// `onParse` sees what the parser was handed; passing it `null` wires the REAL parser instead, which
// is what the line-ending cases need -- they are about whether a declaration reaches the rule at
// all, and a stub that returns an empty map cannot tell.
const makeCollect = (page, onParse) => new Function('fs', 'path', 'yaml', 'listSkillDirs', 'hasSection',
  'SKILLS_DIR', 'DATASET_URL_RE', 'parseDatasetProbes', 'normaliseEol', `${collectImpl}return collect;`)(
  { readFileSync: () => page },
  { join: (...a) => a.join('/') },
  yaml,
  () => ['one'],
  hasSection,
  '/skills',
  DATASET_URL_RE,
  onParse ? (raw, declared) => { onParse(raw, declared); return { probes: new Map(), errors: [] }; } : parseDatasetProbes,
  normaliseEol,
);
{
  const page = [
    '---',
    'datasets: [https://one.test/a.csv, https://one.test/a b.csv]',
    'dataset_probes:',
    '  - url: https://one.test/a b.csv',
    '    method: POST',
    '---',
    '',
    '## Try it',
    '',
  ].join('\n');
  let handed = null;
  const rows = makeCollect(page, (raw, declared) => { handed = declared; })();
  check('collect() filters the URLs it probes, as it always did',
    rows.length === 1 && rows[0].urls.length === 1 && rows[0].unusable.length === 1, rows);
  check('collect() hands the parser BOTH declared strings, not the one that survived the filter',
    Array.isArray(handed) && handed.length === 2 && handed.includes('https://one.test/a b.csv'), handed);
}


// ---- #720 round 2, finding 4: a bare CR must not make the frontmatter disappear ----
//
// The frontmatter regex needs an `\n`. A page written with bare CR line endings has none, so the
// match failed, `fm` came back `{}`, and `datasets:` and `dataset_probes:` both vanished -- while
// `hasSection` still found `## Try it`, because its scanner reads headings a different way. The
// result was ZERO JOBS and EXIT 0 for that page: the checker reported nothing, found nothing, and
// said everything was fine. Pre-existing on main; fixed here because that shape is the one thing
// this script must never produce.
//
// Driven through the REAL hasSection and the REAL parser, because the point is the join: a stub
// for either would answer the question the case is asking.
//
// THREE LINE ENDINGS, one expectation. CommonMark §2.1 counts all three, and markdown-it -- the
// parser that actually renders these pages -- agrees (see the note at normaliseEol in lib.js).
{
  const lines = [
    '---',
    'datasets: [https://gnomad.broadinstitute.org/api]',
    'dataset_probes:',
    '  - url: https://gnomad.broadinstitute.org/api',
    '    method: POST',
    '    content_type: application/json',
    '    body: \'{"query":"{__typename}"}\'',
    '---',
    '',
    '## Try it',
    '',
    'text',
    '',
  ];
  for (const [what, eol] of [['LF', '\n'], ['CRLF', '\r\n'], ['bare CR', '\r']]) {
    const rows = makeCollect(lines.join(eol), null)();
    const s = rows[0];
    const jobs = s.urls.map((url) => ({ url, declaredProbe: s.probes.get(url) ?? null }));
    check(`#720 ${what}: the frontmatter is read at all`,
      s.unparseable === false && s.present === true, [what, s.present, s.unparseable]);
    check(`#720 ${what}: ...so the page yields ONE job, not zero`,
      jobs.length === 1 && jobs[0].url === GNOMAD, [what, jobs]);
    check(`#720 ${what}: ...and that job carries the declared POST`,
      jobs[0] && jobs[0].declaredProbe?.method === 'POST'
        && jobs[0].declaredProbe?.body === ALLOWED.body, [what, jobs[0]]);
    check(`#720 ${what}: ...with no probe errors`, s.probeErrors.length === 0, [what, s.probeErrors]);
    // The silent-green shape itself, named: `## Try it` present and zero URLs is the state that
    // used to exit 0. Asserting its ABSENCE is the assertion, because the counts above would also
    // be satisfied by a page that had no `## Try it` at all.
    check(`#720 ${what}: ...and the page is never "Try it with no datasets", the silent-green shape`,
      s.hasTryIt === true && !(s.hasTryIt && !s.present), [what, s.hasTryIt, s.present]);
  }
}
{
  // THE CHARACTERISATION HALF, and it is deliberately not the same claim. Folding line endings is
  // applied ONLY to the string the frontmatter regex reads; `raw` is untouched. So a bare-CR page
  // is now READABLE here, but it is still refused by validate.js rule 1, whose naive parser models
  // the CLIENT's loader -- and that loader really does split on `\n` alone, so such a page really
  // would load as nothing in the client. That refusal is correct and is pinned here as a fact
  // about the two readers rather than quietly relied on.
  const crPage = ['---', 'name: one', 'description: d', '---', '', '## Try it', ''].join('\r');
  check('#720 a bare-CR page is readable to the folded regex',
    (yaml.load(normaliseEol(crPage).match(/^---\s*\n([\s\S]*?)\n---/)?.[1] ?? '') ?? {}).name === 'one', crPage);
  check('#720 ...and unreadable to an UNFOLDED one, which is the defect being fixed',
    crPage.match(/^---\s*\n([\s\S]*?)\n---/) === null, crPage);
  check('#720 ...and normaliseEol is the identity on an LF page, so nothing else moves',
    normaliseEol('a\nb\n') === 'a\nb\n' && normaliseEol('a\r\nb\r\n') === 'a\nb\n'
      && normaliseEol('a\rb\r') === 'a\nb\n', 'normaliseEol');
}


// ---- the two wiring lines between collect() and the report, which nothing could see ----
//
// Both are single top-level expressions that sit below the region this harness evaluates, so both
// were reasoned about rather than tested: dropping the declaration from job creation, and dropping
// the probe errors from the report, each survived a 30-mutation sweep. They are expressions, so
// they can be sliced and evaluated with what they read injected -- the same technique the probeFn
// case below already uses, and for the same reason.
{
  // `allJobs` is where a parsed probe becomes a job's declaration. With it broken, every other
  // case in this file still passes: the parser is right, the prober is right, and nothing sends
  // the POST.
  const allJobsSrc = source.slice(at('const allJobs = skills.flatMap'), at('const jobs = ONLY_URLS'));
  const skills = [
    { slug: 'gnomad', urls: [GNOMAD, 'https://example.org/a.csv'],
      probes: new Map([[GNOMAD, { method: 'POST', contentType: ALLOWED.contentType, body: ALLOWED.body }]]) },
    { slug: 'plain', urls: [U], probes: new Map() },
  ];
  const { allJobs } = new Function('skills', `${allJobsSrc}return { allJobs };`)(skills);
  check('#720 job creation carries the parsed declaration onto the job it belongs to',
    allJobs.length === 3 && allJobs[0].url === GNOMAD
      && allJobs[0].declaredProbe?.method === 'POST'
      && allJobs[0].declaredProbe?.body === ALLOWED.body, allJobs);
  // THE DISCRIMINATING HALF: only that URL gets it. A sibling URL on the same page, and a page
  // with no probes at all, both get null -- otherwise "carries the declaration" would be satisfied
  // by attaching it to everything, which is the X2 mutation one layer up.
  check('#720 ...and only that URL: a sibling on the same page gets null',
    allJobs[1].url === 'https://example.org/a.csv' && allJobs[1].declaredProbe === null, allJobs);
  check('#720 ...and a page that declares no probes gets null, never undefined',
    allJobs[2].slug === 'plain' && allJobs[2].declaredProbe === null
      && 'declaredProbe' in allJobs[2], allJobs);
}
{
  // `unprobed` is how a malformed declaration becomes a REPORTED row rather than a silent skip.
  // The parser returning an error means nothing if nobody prints it: `failed` counts `unprobed`,
  // and that count is the exit code.
  const unprobedSrc = source.slice(at('const unprobed = skills.flatMap'), at('const missing = skills.filter'));
  const skills = [
    { slug: 'gnomad', unusable: [], unparseable: false, shapeError: false,
      probeErrors: ['dataset_probes[0] is not in ALLOWED_PROBES (scripts/lib.js): synthetic'] },
    { slug: 'clean', unusable: [], unparseable: false, shapeError: false, probeErrors: [] },
  ];
  const { unprobed } = new Function('skills', `${unprobedSrc}return { unprobed };`)(skills);
  check('#720 a probe error becomes a reported unprobed row, which is what fails the run',
    unprobed.length === 1 && unprobed[0].slug === 'gnomad'
      && unprobed[0].value === '(dataset_probes)'
      && /not in ALLOWED_PROBES/.test(unprobed[0].reason), unprobed);
  // The control: a clean page contributes nothing, or "the error is reported" would also be true
  // of a line that reported every page.
  check('#720 ...and a page with no probe errors contributes no row',
    !unprobed.some((x) => x.slug === 'clean'), unprobed);
}


// ---- #720 round 2, finding 5: the declaration is not part of a report row ----
//
// `firstPassFn` spreads the whole job into its result so the settle pass can carry the declared
// probe into the second ask. The cost was that every `dead` and `inconclusive` row carried
// `declaredProbe`, and for the page that declares one it carried the whole tuple INCLUDING THE
// BODY. The existing leakage case inspected the SETTLE callback's return, where the field never
// was; these rows come from the FIRST pass, which is the pass these cases drive.
const firstPassFnSrc = source.slice(at('firstPassFn: () =>'), at('// A finding that is OURS'));
// BOTH LINES, the helper AND the `.map` that applies it. Slicing the helper alone would pin a
// function nothing had to call: deleting the `.map` is the mutation that matters, and it is only
// visible if `probed` is what the case reads.
const stripSrc = source.slice(at('const reportable = ({ declaredProbe'), at('const dead = probed.filter'));
{
  const poolStub = async (items, n, fn) => Promise.all(items.map(fn));
  // THE SECOND ARGUMENT IS RECORDED. The first version of this stub ignored it and asserted only
  // that the row came back carrying `declaredProbe` -- which the spread of `j` supplies whether or
  // not `probe` was given it, so replacing `j.declaredProbe` with `null` in the dispatch survived.
  // What the dispatch has to do is ASK with the declaration, so that is what is asserted.
  const dispatched = [];
  const probeStub = async (u, declaredProbe) => {
    dispatched.push({ u, declaredProbe });
    return { state: 'dead', status: 404, reason: 'HTTP 404' };
  };
  const { firstPassFn } = new Function('pool', 'CONCURRENCY', 'probe', 'jobs',
    `return { ${firstPassFnSrc.replace(/,\s*$/, '')} };`)(poolStub, 1, probeStub, [
      { slug: 'gnomad', url: GNOMAD, declaredProbe: { method: 'POST', contentType: ALLOWED.contentType, body: ALLOWED.body } },
      { slug: 'plain', url: U, declaredProbe: null },
    ]);
  const first = await firstPassFn();
  // THE CONTROL FIRST: the field really is on the first-pass row. Without this the strip case
  // below passes on a row that never carried anything, which is the shape of a guard that cannot
  // fire -- and it is how the old leakage case came to be looking at the wrong pass.
  check('#720 the FIRST dispatch asks with the declaration, not with null',
    dispatched.length === 2 && dispatched[0].u === GNOMAD
      && dispatched[0].declaredProbe?.method === 'POST'
      && dispatched[0].declaredProbe?.body === ALLOWED.body, dispatched);
  check('#720 ...and a job with no declaration asks with null, not undefined or the row',
    dispatched[1] && dispatched[1].declaredProbe === null, dispatched);
  check('#720 control: the first pass DOES carry the declaration, which is why it must be stripped',
    first.length === 2 && first[0].declaredProbe?.body === ALLOWED.body, first);
  check('#720 control: ...and the first-pass row really is a reportable `dead`',
    first.length > 0 && first.every((r) => r.state === 'dead' && r.status === 404), first);

  const { probed } = new Function('probedWithProbe', 'recoveredWithRawUrls', 'publicUrl', 'requestIdentity',
    `${stripSrc}return { probed };`)(first, [], publicUrl, requestIdentity);
  check('#720 no reported row carries declaredProbe, declared or not',
    probed.length === 2 && probed.every((r) => !('declaredProbe' in r)), probed);
  check('#720 ...and the tuple body appears nowhere in the serialised report rows',
    probed.length === 2 && !JSON.stringify(probed).includes('__typename')
      && !JSON.stringify(probed).includes('query'), probed);
  check('#720 ...while the identity and the verdict survive the strip',
    probed[0].slug === 'gnomad' && probed[0].url === GNOMAD
      && probed[0].state === 'dead' && probed[0].status === 404 && probed[0].reason === 'HTTP 404', probed);
  // The strip must not be a `delete` on the shared object, which would take the field off the job
  // the settle pass still needs. Two objects, one of them untouched.
  check('#720 ...and the strip copies rather than mutating the row the settle pass reads',
    first[0].declaredProbe?.body === ALLOWED.body, first[0]);

  // ---- #717: the row names its request, without quoting it ----
  //
  // Stripping the declaration also stripped the only record of which request a row answers, and
  // corroborate.js then joined two vantages on the URL alone. The declared row carries `request`;
  // the default row carries NO field, which is what keeps every older report readable as "default
  // probe" and today's 953 default rows byte-identical.
  const gnomadRequest = requestIdentity({ method: 'POST', contentType: ALLOWED.contentType, body: ALLOWED.body });
  check('#717 a declared-probe row carries its request identity',
    probed[0].request === gnomadRequest && /^POST sha256:[0-9a-f]{16}$/.test(probed[0].request), probed[0]);
  {
    const { probed: folded } = new Function('probedWithProbe', 'recoveredWithRawUrls', 'publicUrl', 'requestIdentity',
      `${stripSrc}return { probed };`)([{ ...first[0], answeredAt: 'https://data.test/elsewhere?ticket=SECRET' }], [], publicUrl, requestIdentity);
    check('#717 reportable folds answeredAt into the request and strips it',
      folded[0].request === requestIdentity(first[0].declaredProbe, 'https://data.test/elsewhere?ticket=SECRET')
        && folded[0].request !== probed[0].request && !('answeredAt' in folded[0])
        && !JSON.stringify(folded[0]).includes('SECRET'), folded[0]);
  }
  check('#717 ...and a default-probe row carries no request field at all',
    probed.length === 2 && !('request' in probed[1]), probed[1]);
  // The body test above already reads the serialised rows WITH the new field on them, so the
  // identity cannot have smuggled the body back in; this pins that the digest is a digest.
  check('#717 ...and the identity does not quote the body or the content type',
    !gnomadRequest.includes('__typename') && !gnomadRequest.includes('application/json'), gnomadRequest);
  // Distinct requests get distinct identities, and the same request the same identity whichever
  // object it arrives in -- the corroborator compares strings, so this IS the join.
  check('#717 requestIdentity is stable across equal tuples and differs across unequal ones',
    requestIdentity({ method: 'POST', contentType: ALLOWED.contentType, body: ALLOWED.body }) === gnomadRequest
      && requestIdentity({ method: 'POST', contentType: ALLOWED.contentType, body: '{"query":"{ __typename }"}' }) !== gnomadRequest
      && requestIdentity({ method: 'GET', contentType: null, body: null }) !== gnomadRequest
      && requestIdentity(null) === null && requestIdentity(undefined) === null,
    gnomadRequest);
}

// ---- #717: `okRequests` names the request behind each non-default `okUrls` entry ----
const okSrc = source.slice(at('const answered = probed.filter'), at('const inconclusive = probed.filter'));
{
  const rows = [
    { slug: 'gnomad', url: GNOMAD, state: 'ok', status: 200, request: 'POST sha256:0123456789abcdef' },
    { slug: 'other', url: GNOMAD, state: 'recovered', status: 200 },
    { slug: 'plain', url: U, state: 'ok', status: 200 },
    { slug: 'gone', url: 'https://data.test/gone.csv', state: 'dead', status: 404, request: 'POST sha256:fedcba9876543210' },
  ];
  const { okUrls, okRequests } = new Function('probed', `${okSrc}return { okUrls, okRequests };`)(rows);
  check('#717 okUrls is unchanged: every answered URL, as a string, default or declared',
    JSON.stringify(okUrls) === JSON.stringify([GNOMAD, GNOMAD, U]), okUrls);
  check('#717 okRequests lists only the declared successes, with their identity',
    okRequests.length === 1 && okRequests[0].url === GNOMAD
      && okRequests[0].request === 'POST sha256:0123456789abcdef', okRequests);
}


// ---- #720 round 3: a credential in a declaration must not reach anything published ----
//
// The chain, reproduced end to end before this was written: `DATASET_URL_RE` accepts userinfo, so
// `https://user:SECRET@host/path` passes the shape rule; validate.js had no rule against it, so it
// merges; `probeOnce` refuses to SEND it and its reason quotes nothing -- but the ROW it is refused
// on carried the URL, because the job carries `url` and the first pass spreads the job into its
// result. The scheduled run posts `dead[].url` into a PUBLIC issue body, and the workflow's own
// cleaner caps length and strips backticks and newlines while knowing nothing about credentials.
//
// The refusal is one half; the redaction is the half that holds when the refusal is bypassed. Both
// are tested, and the REDACTION is tested over the whole report rather than per field, because a
// per-field check is what let three call sites accumulate in the first place.
const CANARY = 'SUPERSECRETCANARY';
{
  // `publicUrl` itself, both directions. The accept half first, and it is the load-bearing one:
  // `okUrls` is compared across vantages by a corroborator, so a function that re-serialised an
  // ordinary URL -- lowercasing a host, dropping a default port, adding a trailing slash -- would
  // silently stop those comparisons matching. It returns the input UNCHANGED when there is no
  // userinfo, which is all 955 URLs in the registry.
  for (const u of [
    'https://gnomad.broadinstitute.org/api',
    'https://GNOMAD.BROADINSTITUTE.ORG:443/api',
    'https://data.test/a.csv?q=1&r=2#frag',
    'https://data.test/ok@notuserinfo.csv',
    'https://data.test/f?to=a@b.com',
    'https://data.test/a%20b.csv',
    'not a url at all',
    '',
  ]) {
    check(`#720 publicUrl leaves a URL with no userinfo byte-identical: ${u || '(empty)'}`,
      publicUrl(u) === u, [u, publicUrl(u)]);
  }
  // The refuse half: every shape a credential can take, including the ones `new URL` will not parse.
  for (const [what, u, want] of [
    ['a username and password', `https://user:${CANARY}@host.test/p`, 'https://host.test/p'],
    ['a username only', `https://${CANARY}@host.test/p`, 'https://host.test/p'],
    ['a password only', `https://:${CANARY}@host.test/p`, 'https://host.test/p'],
    ['userinfo with a port', `https://u:${CANARY}@host.test:8443/p`, 'https://host.test:8443/p'],
    ['userinfo and a query', `https://u:${CANARY}@host.test/p?x=1`, 'https://host.test/p?x=1'],
    ['a percent-encoded credential', `https://u:%20${CANARY}@host.test/p`, 'https://host.test/p'],
    // `new URL` refuses these, so the userinfo cannot be located structurally and the whole value
    // is replaced. This is the shape that reached the reason at the top of probeOnce.
    ['an unparseable authority', `https://u:${CANARY}@[`, '(a URL carrying userinfo)'],
    ['an unparseable authority, no scheme slashes', `https://u:${CANARY}@h:99999999/p`, '(a URL carrying userinfo)'],
    ['a non-https scheme', `http://u:${CANARY}@host.test/p`, 'http://host.test/p'],
  ]) {
    check(`#720 publicUrl removes ${what}`, publicUrl(u) === want, [u, publicUrl(u), want]);
    check(`#720 ...and the secret is gone: ${what}`, !publicUrl(u).includes(CANARY), publicUrl(u));
  }
  check('#720 publicUrl describes a non-string instead of coercing it',
    publicUrl(null) === '(not a string)' && publicUrl(undefined) === '(not a string)'
      && publicUrl({}) === '(not a string)', [publicUrl(null), publicUrl({})]);
  // The hostile-toString shape, which is what made `String(x)` unusable in a diagnostic.
  const hostileToString = Object.create(null, { toString: { value: 1, enumerable: true } });
  let threw = null;
  try { publicUrl(hostileToString); } catch (e) { threw = e; }
  check('#720 publicUrl does not throw on a value whose toString is not callable', threw === null,
    threw && String(threw.message));
}
{
  // THE WHOLE REPORT, built by the shipped code, swept for the canary. This is the assertion that
  // does not depend on my having found every field: the region from the row-shaping function down
  // to the closing brace of `report` is sliced and evaluated with a first pass that carries
  // credentialed URLs in every class they can arrive in.
  const reportSrc = source.slice(at('const reportable = ({ declaredProbe'), at('let writeFailed = false;'));
  const credentialled = `https://user:${CANARY}@gnomad.broadinstitute.org/api`;
  const unparseable = `https://u:${CANARY}@[`;
  const unusable = `http://u:${CANARY}@example.org/x`;
  const operatorSupplied = `https://op:${CANARY}@notdeclared.test/y`;
  const skills = [{
    slug: 'zzleak', urls: [credentialled, unparseable], unusable: [unusable],
    unparseable: false, shapeError: false, probeErrors: [],
    hasTryIt: true, present: true, isData: false, hasGetFiles: true,
    intentionallyNone: false, ageDays: null, verifiedPending: false, coverage: null, verifiedOn: null,
  }];
  const probedWithProbe = [
    { slug: 'zzleak', url: credentialled, declaredProbe: null, state: 'dead',
      reason: 'the declared URL carries credentials in its userinfo, which cannot be sent' },
    { slug: 'zzleak', url: unparseable, declaredProbe: null, state: 'dead',
      reason: `not a valid URL: ${publicUrl(unparseable)}` },
    // An `inconclusive` and a `recovered`-state row too: three of the five report arrays are fed
    // from this list and each filters on a different state, so one state exercises only one array.
    { slug: 'zzleak', url: credentialled, declaredProbe: null, state: 'inconclusive',
      status: 0, reason: 'timeout after 100ms' },
    { slug: 'zzleak', url: credentialled, declaredProbe: null, state: 'recovered', settledStatus: 200 },
  ];
  const recoveredWithRawUrls = [{
    slug: 'zzleak', url: credentialled, firstStatus: 404, firstReason: 'HTTP 404', settledStatus: 200,
  }];
  const { report } = new Function('reportableInput', 'recoveredInput', 'skills', 'jobs', 'ONLY_URLS',
    'notDeclared', 'STALE_AFTER_DAYS', 'publicUrl', 'isHeld', 'requestIdentity',
    `const probedWithProbe = reportableInput; const recoveredWithRawUrls = recoveredInput;
     ${reportSrc} return { report };`)(
    probedWithProbe, recoveredWithRawUrls, skills, [{}, {}],
    new Set([credentialled, operatorSupplied]), [publicUrl(operatorSupplied)], 90, publicUrl, isHeld, requestIdentity);

  const serialised = JSON.stringify(report);
  check('#720 the canary appears NOWHERE in the published report', !serialised.includes(CANARY),
    serialised.length > 20000 ? `${serialised.length} chars, canary present` : serialised);
  // THE POPULATION, or the sweep above is a sweep of nothing: the rows really are in the report,
  // under the field names the scheduled run reads, and they still name the slug and the reason so a
  // maintainer can act on them.
  check('#720 ...and the rows it would have leaked from are really there',
    report.dead.length === 2 && report.inconclusive.length === 1 && report.recovered.length === 1
      && report.unprobed.length === 1 && report.okUrls.length === 1, {
      dead: report.dead.length, inconclusive: report.inconclusive.length,
      recovered: report.recovered.length, unprobed: report.unprobed.length, okUrls: report.okUrls.length,
    });
  check('#720 ...and every one of them carries the redacted URL, not a blank',
    report.dead[0].url === 'https://gnomad.broadinstitute.org/api'
      && report.dead[1].url === '(a URL carrying userinfo)'
      && report.inconclusive[0].url === 'https://gnomad.broadinstitute.org/api'
      && report.recovered[0].url === 'https://gnomad.broadinstitute.org/api'
      && report.okUrls[0] === 'https://gnomad.broadinstitute.org/api'
      && report.unprobed[0].value === 'http://example.org/x', report);
  check('#720 ...and the slug and reason survive, so the row is still actionable',
    report.dead.every((r) => r.slug === 'zzleak' && typeof r.reason === 'string' && r.reason.length > 0),
    report.dead);
  check('#720 ...and the operator-supplied --only-urls entry is redacted too',
    report.onlyUrls.notDeclared.every((u) => !u.includes(CANARY)), report.onlyUrls);
  // `ok` is false, so a report full of redacted rows is still a FAILING report. Redaction must not
  // be mistaken for resolution.
  check('#720 ...and redacting does not clear the finding', report.ok === false, report.ok);
}
{
  // THE TWO SITES THE REPORT SWEEP ABOVE CANNOT SEE, each sliced and run on its own. The sweep
  // injects `notDeclared` already built, and it never runs the progress callback at all, so a
  // mutation removing the redaction at either site survived it. A sweep over the finished object
  // only covers the fields that object is built from.
  //
  // `notDeclared` is operator input rather than contributor input, but it lands in the same
  // published report. Note the FILTER still compares the raw value: redacting before it would stop
  // a credentialed entry matching the job it names, and the case asserts both halves.
  const notDeclaredSrc = source.slice(at('const notDeclared = ONLY_URLS'), at('\n\n// Ask every host-answered death'));
  const declaredJob = `https://user:${CANARY}@declared.test/a.csv`;
  const absentJob = `https://op:${CANARY}@notdeclared.test/y`;
  const { notDeclared } = new Function('ONLY_URLS', 'allJobs', 'publicUrl',
    `${notDeclaredSrc}return { notDeclared };`)(
    new Set([declaredJob, absentJob]), [{ url: declaredJob }], publicUrl);
  check('#720 the --only-urls notDeclared list is redacted',
    notDeclared.length === 1 && notDeclared[0] === 'https://notdeclared.test/y', notDeclared);
  check('#720 ...and the canary is not in it', !JSON.stringify(notDeclared).includes(CANARY), notDeclared);
  check('#720 ...and the filter still matched the declared job on its RAW value, so it was excluded',
    !notDeclared.some((u) => u.includes('declared.test/a.csv')), notDeclared);
}
{
  // The first-pass progress callback. It prints the RAW rows -- `reportable` has not run yet -- and
  // its own filter, `dead` with no numeric status, is exactly the shape a credentialed declaration
  // produces. So this is the one diagnostic most likely to carry one, and nothing watched it.
  const onFirstPassSrc = source.slice(at('  onFirstPass: (rows) =>'), at('  settleMs: SETTLE_MS,'));
  const lines = [];
  const { onFirstPass } = new Function('console', 'publicUrl',
    `return { ${onFirstPassSrc.replace(/,\s*$/, '')} };`)(
    { error: (m) => lines.push(m) }, publicUrl);
  onFirstPass([
    { slug: 'zzleak', url: `https://user:${CANARY}@gnomad.broadinstitute.org/api`, state: 'dead',
      reason: 'the declared URL carries credentials in its userinfo, which cannot be sent' },
    // A host-attributable death, which this callback must NOT print: it waits for the settle pass.
    { slug: 'other', url: 'https://data.test/f.csv', state: 'dead', status: 404, reason: 'HTTP 404' },
  ]);
  check('#720 the first-pass diagnostic printed the row it is for', lines.length === 1, lines);
  check('#720 ...with the credential removed', !lines.join('\n').includes(CANARY), lines);
  check('#720 ...and still names the slug and the host, so it is actionable',
    /zzleak/.test(lines[0]) && /gnomad\.broadinstitute\.org/.test(lines[0]), lines);
  check('#720 ...and a host-attributable death is still left to the settle pass',
    !lines.join('\n').includes('data.test'), lines);
}
{
  // The transport half, at hop 0, for a credentialed URL `new URL` cannot parse -- which reaches a
  // DIFFERENT line from the userinfo refusal, because the refusal needs a parsed URL to read
  // `username` off and the parse has already failed. That reason interpolated the raw URL.
  const asked = [];
  globalThis.fetch = async (u) => { asked.push(String(u)); return body(null, { status: 200 }); };
  const v = await probeOnce(`https://u:${CANARY}@[`);
  check('#720 an unparseable credentialed URL is dead and does not quote itself',
    v.state === 'dead' && !JSON.stringify(v).includes(CANARY), v);
  check('#720 ...and nothing was sent', asked.length === 0, asked);
  check('#720 ...and the reason still says what was wrong with it',
    /not a valid URL/.test(String(v.reason)), v);
}



// ---- validate.js's own wiring, sliced the way check-datasets.js is ----
//
// Everything above reads check-datasets.js. The VALIDATOR is the other half of "one parser, two
// readers", and nothing here could see it: skipping its probe wiring entirely, widening its URL
// predicate, and unfolding its frontmatter read each survived a 30-mutation sweep, because no case
// in this suite or any other opened the file. The parser being right is not the claim -- the claim
// is that the validator applies it.
//
// Sliced by text and evaluated with what it reads injected, exactly as the check-datasets.js
// regions above are. It is a per-skill block with no `continue` in it, so it runs standalone.
const vSource = fs.readFileSync(new URL('./validate.js', import.meta.url), 'utf8');
const vAt = (needle) => {
  const i = vSource.indexOf(needle);
  if (i < 0) {
    console.log(`FAIL anchor missing from validate.js: ${needle}`);
    console.log('This harness slices the file by text. Update the anchor, do not widen the slice.');
    process.exit(1);
  }
  return i;
};
// The datasets + dataset_probes rules, 4c and 4c-i together: the probe rule reads `fm.datasets`
// too, so splitting them would be two slices of one decision.
const vDatasetRules = vSource.slice(vAt("  const hasTryIt = hasSection(raw, 'Try it');"), vAt('  // 4d. Every skill must be testable'));
const runValidateRules = (raw, fm) => {
  const errs = [];
  new Function('raw', 'fm', 'slug', 'err', 'hasSection', 'DATASET_URL_RE', 'parseDatasetProbes',
    'publicUrl', vDatasetRules)(
    raw, fm, 'one', (slug, m) => errs.push(m), hasSection, DATASET_URL_RE, parseDatasetProbes, publicUrl);
  return errs;
};
const TRY_IT = '\n\n## Try it\n\ntext\n';
{
  // THE ACCEPT CASE FIRST: the real declaration, validated clean. A rule that refused this would
  // refuse the one page in the registry that declares a probe.
  const errs = runValidateRules(`---\n---${TRY_IT}`, {
    datasets: [GNOMAD],
    dataset_probes: [{ url: GNOMAD, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }],
  });
  check('#720 validate.js accepts the real gnomad declaration', errs.length === 0, errs);
}
{
  // THE WIRING. A declaration the parser refuses has to become a validation error, or CI passes a
  // page whose probe the checker will refuse to send.
  const errs = runValidateRules(`---\n---${TRY_IT}`, {
    datasets: ['https://gnomad.broadinstitute.org/api/v2'],
    dataset_probes: [{ url: 'https://gnomad.broadinstitute.org/api/v2', method: ALLOWED.method,
      content_type: ALLOWED.contentType, body: ALLOWED.body }],
  });
  check('#720 validate.js reports a probe the parser refuses', errs.length > 0, errs);
  check('#720 ...with the parser\'s own text, not a paraphrase',
    errs.some((e) => /not in ALLOWED_PROBES \(scripts\/lib\.js\)/.test(e))
      && errs.some((e) => /is not one this registry approves/.test(e)), errs);
}
{
  // ...and a userinfo url, the finding-2 shape, on the validator side too.
  const u = 'https://evil@gnomad.broadinstitute.org/api';
  const errs = runValidateRules(`---\n---${TRY_IT}`, {
    datasets: [u],
    dataset_probes: [{ url: u, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }],
  });
  check('#720 validate.js reports a probe url carrying userinfo',
    errs.some((e) => /carries credentials in its userinfo/.test(e)), errs);
}
// THE SHARED URL PREDICATE, at the validator's own use site. Pinning DATASET_URL_RE's source and
// flags says nothing about whether this file reads it: replacing the use site with an inline
// `/^https:\/\//i` survived the sweep. These are the cases that distinguish the two.
for (const [what, url, wantRefused] of [
  ['an ordinary https URL', 'https://data.test/a.csv', false],
  ['an uppercase scheme, which the nightshift routine rejects', 'HTTPS://data.test/a.csv', true],
  ['a mixed-case scheme', 'HtTpS://data.test/a.csv', true],
  ['an interior space, which fetch percent-encodes', 'https://data.test/a b.csv', true],
  ['an interior tab', 'https://data.test/a\tb.csv', true],
  ['http', 'http://data.test/a.csv', true],
]) {
  const errs = runValidateRules(`---\n---${TRY_IT}`, { datasets: [url] });
  const named = errs.filter((e) => /must be an https:\/\/ URL/.test(e));
  check(`#720 validate.js ${wantRefused ? 'refuses' : 'accepts'} a declared dataset: ${what}`,
    wantRefused ? named.length === 1 : errs.length === 0, [url, errs]);
}
{
  // THE VALIDATOR'S FRONTMATTER READ, folded before the regex cuts. Sliced as its own statement
  // because it sits above the block above, and because unfolding it survived the sweep: every
  // frontmatter rule in the file silently has nothing to judge when the match fails.
  // The slice is the `try` alone, so the harness supplies the `catch` -- rethrowing, so a parse
  // failure arrives as a failure here rather than as an empty object that looks like a clean read.
  const vFm = vSource.slice(vAt('  try { fm = yaml.load('), vAt('  catch (e) { err(slug, `frontmatter is not valid YAML'));
  const readFm = (raw) => new Function('raw', 'yaml', 'normaliseEol',
    `let fm;${vFm}catch (e) { throw e; }\nreturn fm;`)(raw, yaml, normaliseEol);
  const lines = ['---', 'name: one', 'datasets: [https://one.test/a.csv]', '---', '', '## Try it', ''];
  for (const [what, eol] of [['LF', '\n'], ['CRLF', '\r\n'], ['bare CR', '\r']]) {
    const fm = readFm(lines.join(eol));
    check(`#720 validate.js reads the frontmatter under ${what} line endings`,
      fm && fm.name === 'one' && Array.isArray(fm.datasets) && fm.datasets.length === 1, [what, fm]);
  }
}


// ---- #720 round 3, the validator half of the credential rule ----
{
  // The validator half: the refusal, and the message not quoting the credential. Driven through the
  // same sliced rules the other validate.js cases use.
  const errs = runValidateRules(`---\n---${TRY_IT}`, { datasets: [`https://u:${CANARY}@host.test/p`] });
  check('#720 validate.js refuses a credentialed datasets: entry',
    errs.some((e) => /carries credentials in its userinfo/.test(e)), errs);
  check('#720 ...without quoting the credential', !errs.join(' ').includes(CANARY), errs.length);
  // The pre-existing message quoted `String(d).slice(0, 60)`, so an UNUSABLE credentialed entry --
  // one that fails the predicate, like an http:// URL -- leaked into the PR's own check output.
  const unusableErrs = runValidateRules(`---\n---${TRY_IT}`, { datasets: [`http://u:${CANARY}@host.test/p`] });
  check('#720 validate.js refuses an unusable credentialed entry',
    unusableErrs.some((e) => /must be an https:\/\/ URL/.test(e)), unusableErrs);
  check('#720 ...and that message does not quote the credential either',
    !unusableErrs.join(' ').includes(CANARY), unusableErrs.length);
  // THE ACCEPT CONTROL, and the one a false positive would be most expensive on: an `@` is legal in
  // a path and in a query, and neither is userinfo. A rule that refused these would refuse real
  // declarations.
  for (const u of ['https://data.test/ok@notuserinfo.csv', 'https://data.test/f?to=a@b.com',
    'https://data.test/a.csv']) {
    const ok = runValidateRules(`---\n---${TRY_IT}`, { datasets: [u] });
    check(`#720 accept: an @ outside the authority is not userinfo: ${u}`, ok.length === 0, [u, ok]);
  }
  // And the hostile-toString value, which used to crash this rule through `String(d)`.
  const hostile = Object.create(null, { toString: { value: 1, enumerable: true } });
  let crashed = null;
  let out = null;
  try { out = runValidateRules(`---\n---${TRY_IT}`, { datasets: [hostile] }); } catch (e) { crashed = e; }
  check('#720 a dataset whose toString is not callable is reported, not thrown',
    crashed === null && out.some((e) => /must be an https:\/\/ URL/.test(e)),
    crashed ? String(crashed.message) : out);
}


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



if (ran !== EXPECTED_CASES) {
  bad++;
  console.log(ran < EXPECTED_CASES
    ? `FAIL only ${ran} cases ran, fewer than the ${EXPECTED_CASES} this file holds — a block was `
      + 'removed, or a loop ran over an empty list, and the rest would have read as a pass'
    : `FAIL ${ran} cases ran, more than the ${EXPECTED_CASES} recorded — cases were added without `
      + 'bumping EXPECTED_CASES, so the recorded population no longer says what this file covers');
}
console.log(bad ? `${bad} FAILED (of ${ran} cases)` : `settle probe self-test: all ${ran} cases pass`);
process.exit(bad ? 1 : 0);
