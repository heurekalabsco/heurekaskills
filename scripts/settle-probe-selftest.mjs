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
import { parseDatasetProbes, ALLOWED_PROBES, DATASET_URL_RE } from './lib.js';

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
const makeProbeOnce = (guard = async () => null) => new Function('rejectIfInternal',
  `${impl}const TIMEOUT_MS=100;const MAX_REDIRECTS=5;const UA="t";const LOGIN_RE=/(^|\\/)(login|signin|auth|session)(\\/|$)/i;const LOGIN_QUERY_RE=/(?:login)/i;return probeOnce;`
)(guard);
const probeOnce = makeProbeOnce();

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
// Same harness, with a `dataset_probes` entry attached (#688). `probeOnce`'s second parameter is
// optional, so every case above still calls it with one argument and is unaffected.
const runDeclared = async (start, declaredProbe, responder) => {
  seen = [];
  globalThis.fetch = async (u, o) => {
    const h = new Headers(o.headers);
    seen.push({ u, method: o.method, range: h.get('range'), ct: h.get('content-type'), body: o.body ?? null, auth: h.get('authorization') });
    return responder(o.method, h.get('range'), u, h);
  };
  return probeOnce(start, declaredProbe);
};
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
  ALLOWED_PROBES.length >= 1 && typeof ALLOWED.host === 'string' && typeof ALLOWED.method === 'string'
    && typeof ALLOWED.contentType === 'string' && typeof ALLOWED.body === 'string',
  ALLOWED_PROBES);
check('#688 the one approved probe is the gnomad POST, and GNOMAD below is on its host',
  ALLOWED.host === new URL(GNOMAD).host && ALLOWED.method === 'POST', ALLOWED);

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
check('#688 refuse: ...and it really does not echo the rejected payload',
  !parse([{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"query":"CANARY"}' }])
    .errors.join(' ').includes('CANARY'),
  parse([{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"query":"CANARY"}' }]).errors);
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
refuses('the approved payload at the right host but a different scheme-port',
  [{ url: `https://${ALLOWED.host}:8443/api`, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }],
  /not in ALLOWED_PROBES/, [`https://${ALLOWED.host}:8443/api`]);
// And the accept direction for the host rule: the same tuple at a DIFFERENT PATH on the approved
// host is fine. The host is what is authorised, not one URL -- otherwise the rule would refuse the
// page the moment gnomAD moved its API root.
{
  const other = `https://${ALLOWED.host}/api/v2`;
  const { probes, errors } = parse([{ url: other, method: ALLOWED.method, content_type: ALLOWED.contentType, body: ALLOWED.body }], [other]);
  check('#709 accept: the approved probe at another path on the approved host',
    errors.length === 0 && probes.get(other)?.method === ALLOWED.method, [errors, [...probes]]);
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
    errors.every((e) => e.length < 400), errors.map((e) => e.length));
}
{
  // A very long URL and a very long unknown key are both bounded too.
  const longUrl = `https://${ALLOWED.host}/${'a'.repeat(5000)}`;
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
  check('#709 the credentialed retry is a GET, never the declared POST',
    seen.filter((x) => x.auth).every((x) => x.method === 'GET'), seen);
  check('#709 ...and no POST ever carries the token',
    seen.every((x) => x.method !== 'POST' || x.auth === null), seen);
  check('#709 ...and the retry sends no body',
    seen.filter((x) => x.auth).every((x) => x.body === null), seen);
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
const makeProbe = (once, retries = 0) => new Function('RETRIES', 'probeOnce',
  `${probeImpl}return probe;`)(retries, once);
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
    !seen.some((x) => x.method === 'HEAD') && r3.state === 'ok', [seen, r3]);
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
  const collect = new Function('fs', 'path', 'yaml', 'listSkillDirs', 'hasSection', 'SKILLS_DIR',
    'DATASET_URL_RE', 'parseDatasetProbes', `${collectImpl}return collect;`)(
    { readFileSync: () => page },
    { join: (...a) => a.join('/') },
    yaml,
    () => ['one'],
    () => true,
    '/skills',
    DATASET_URL_RE,
    (raw, declared) => { handed = declared; return { probes: new Map(), errors: [] }; },
  );
  const rows = collect();
  check('collect() filters the URLs it probes, as it always did',
    rows.length === 1 && rows[0].urls.length === 1 && rows[0].unusable.length === 1, rows);
  check('collect() hands the parser BOTH declared strings, not the one that survived the filter',
    Array.isArray(handed) && handed.length === 2 && handed.includes('https://one.test/a b.csv'), handed);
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



console.log(bad ? `${bad} FAILED` : `settle probe self-test: all cases pass`);
process.exit(bad ? 1 : 0);
