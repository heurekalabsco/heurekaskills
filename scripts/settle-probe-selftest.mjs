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
import { parseDatasetProbes, ALLOWED_PROBE_BODIES } from './lib.js';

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
// Same harness, with a `dataset_probes` entry attached (#688). `probeOnce`'s second parameter is
// optional, so every case above still calls it with one argument and is unaffected.
const runDeclared = async (start, declaredProbe, responder) => {
  seen = [];
  globalThis.fetch = async (u, o) => {
    const h = new Headers(o.headers);
    seen.push({ u, method: o.method, range: h.get('range'), ct: h.get('content-type'), body: o.body ?? null });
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
check('an unparseable Location reports the status, not the header',
  r.state === 'dead' && r.status === 302 && !String(r.reason).includes('['), r);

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
check('a userinfo redirect is DEAD, not transient', r.state === 'dead' && r.status === 302, r);
check('and carries no part of the URL but the host',
  !JSON.stringify(r).includes('USERINFO_CANARY') && !JSON.stringify(r).includes('PATH_CANARY') && !JSON.stringify(r).includes('QUERY_CANARY'), r);
check('and only one request was made, not three retries', seen.length === 1, seen);

// Password with no username, and username with no password. Checking only one of the two let a
// mutation through: the case above carries both, so it cannot tell them apart.
r = await run(() => body(null, { status: 302, headers: { location: 'https://:PASSWORD_CANARY@cdn.test/f' } }));
check('a password-only userinfo redirect is dead too', r.state === 'dead' && r.status === 302, r);
check('and leaks no password', !JSON.stringify(r).includes('PASSWORD_CANARY'), r);
r = await run(() => body(null, { status: 302, headers: { location: 'https://USERNAME_CANARY@cdn.test/f' } }));
check('a username-only userinfo redirect is dead too', r.state === 'dead' && r.status === 302, r);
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
// Read from the production list, never restated. A case carrying its own copy of the payload
// would keep passing after the list changed underneath it.
const [ALLOWED] = ALLOWED_PROBE_BODIES;
check('#688 the allow-list is not empty, or every body case below is vacuous',
  ALLOWED_PROBE_BODIES.length >= 1 && typeof ALLOWED.body === 'string' && typeof ALLOWED.contentType === 'string',
  ALLOWED_PROBE_BODIES);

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
  const { probes, errors } = parse([{ url: GNOMAD, method: 'post' }]);
  check('#688 accept: a lowercase method is normalised rather than refused',
    errors.length === 0 && probes.get(GNOMAD)?.method === 'POST', [errors, [...probes]]);
}
{
  const { probes, errors } = parse([{ url: GNOMAD, method: 'GET' }, { url: 'https://example.org/a.csv', method: 'POST', content_type: ALLOWED.contentType, body: ALLOWED.body }]);
  check('#688 accept: two entries for two different declared URLs',
    errors.length === 0 && probes.size === 2, [errors, [...probes]]);
}
{
  const { probes, errors } = parse([]);
  check('#688 accept: an empty list is legal and describes nothing',
    errors.length === 0 && probes.size === 0, [errors, [...probes]]);
}

// THE REFUSE DIRECTION. Each of these is a way a declaration could silently become a no-op or
// could send something this registry's CI should not send. `errs` asserts that SOMETHING was
// refused and that nothing was handed to the prober alongside it.
const refuses = (what, raw, declared) => {
  const { probes, errors } = parse(raw, declared);
  check(`#688 refuse: ${what}`, errors.length > 0 && probes.size === 0, [errors, [...probes]]);
};
refuses('a scalar where a list belongs', 'POST');
refuses('a mapping where a list belongs', { url: GNOMAD, method: 'POST' });
refuses('an entry that is a string', ['https://gnomad.broadinstitute.org/api']);
refuses('an entry that is null', [null]);
refuses('an entry that is a list', [[GNOMAD, 'POST']]);
refuses('an unknown key (a typo must not read as nothing to do)', [{ url: GNOMAD, method: 'POST', metod: 'POST' }]);
refuses('no url', [{ method: 'POST' }]);
refuses('a url that is not a string', [{ url: 7, method: 'POST' }]);
refuses('a url not present in datasets:', [{ url: 'https://elsewhere.test/x', method: 'POST' }]);
refuses('two entries for the same url', [{ url: GNOMAD, method: 'GET' }, { url: GNOMAD, method: 'POST' }]);
refuses('no method', [{ url: GNOMAD }]);
// Asserted on the MESSAGE, not only on the refusal, and that is what this case is for. A missing
// method is refused twice over -- by this branch and, since `includes(null)` is false, by the
// allow-list below it -- so deleting the branch changes no verdict and a verdict-only case scores
// it as equivalent. What the branch actually does is tell the author what is wrong instead of
// saying `method "undefined" is not allowed`, so the message is the thing to pin. Found by
// mutating it: the verdict-only version of this case was the one mutation that survived.
check('#688 refuse: a missing method says so, rather than quoting "undefined"',
  parse([{ url: GNOMAD }]).errors.some((e) => /needs a method/.test(e)),
  parse([{ url: GNOMAD }]).errors);
refuses('a method outside the allowed set', [{ url: GNOMAD, method: 'PUT' }]);
refuses('DELETE, which changes state on the host', [{ url: GNOMAD, method: 'DELETE' }]);
// The ALLOWED pair on purpose: with an off-list body this case would be refused by the
// membership rule and would say nothing about the method rule it names. A refuse case has to be
// refused for the reason in its own description, or it scores a mutation as equivalent -- which
// is exactly what happened to this one before the body rules became a list.
refuses('a body on a GET', [{ url: GNOMAD, method: 'GET', content_type: ALLOWED.contentType, body: ALLOWED.body }]);
refuses('a body that is not a string', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: { query: 1 } }]);
refuses('a body with no content_type', [{ url: GNOMAD, method: 'POST', body: ALLOWED.body }]);
refuses('a content_type with no body', [{ url: GNOMAD, method: 'POST', content_type: ALLOWED.contentType }]);
refuses('a content_type that is not a string', [{ url: GNOMAD, method: 'POST', content_type: 1, body: ALLOWED.body }]);
// The allow-list is the whole body rule now, so these are the cases that matter. Each was a
// separate shape check before -- a length cap, a control-character test, a type/subtype pattern --
// and membership in a maintainer-authored set subsumes all of them with less code. The trust
// boundary is "a maintainer edits lib.js", not "a contributor writes a payload and a reviewer
// reads the skill page".
refuses('an off-list body, however well-formed',
  [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"query":"{viewer{login}}"}' }]);
refuses('an empty body under a content type', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '   ' }]);
refuses('a long body', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: 'x'.repeat(5000) }]);
refuses('a body holding a control character', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"q":"a\u0000b"}' }]);
refuses('a body with an interior newline', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"a":1}\n{"b":2}' }]);
refuses('an allowed body under the WRONG content type',
  [{ url: GNOMAD, method: 'POST', content_type: 'text/plain', body: ALLOWED.body }]);
refuses('an allowed content type carrying parameters, which is not the listed pair',
  [{ url: GNOMAD, method: 'POST', content_type: 'application/json; charset=utf-8', body: ALLOWED.body }]);
refuses('an off-list body carrying a canary', [{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"query":"CANARY"}' }]);
check('#688 refuse: ...and it really does not echo the rejected payload',
  !parse([{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"query":"CANARY"}' }])
    .errors.join(' ').includes('CANARY'),
  parse([{ url: GNOMAD, method: 'POST', content_type: 'application/json', body: '{"query":"CANARY"}' }]).errors);
// A page that declares a probe but no datasets at all: the url cannot be in an empty list.
refuses('a probe on a page declaring no datasets', [{ url: GNOMAD, method: 'POST' }], []);
// One bad entry must not let a good one through beside it. A parser that returned the entries it
// understood would have the prober asking a partly-declared question while CI refused the page.
refuses('a valid entry alongside an invalid one',
  [{ url: GNOMAD, method: 'POST', content_type: ALLOWED.contentType, body: ALLOWED.body }, { url: 'https://elsewhere.test/x', method: 'GET' }]);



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
    v && v.state === 'transient', v);
  check('#688 ...and says whose resolver it was', v && /resolver/.test(v.reason), v);
}
{
  // THE CONTROL that keeps the change narrow. A private address written INTO the declaration was
  // never a fact about our resolver -- no lookup happens -- and is still a finding. Without this,
  // downgrading every private-address refusal would pass.
  const guard = makeGuard(async () => { throw new Error('no lookup should happen'); });
  const v = await guard(asUrl('https://127.0.0.1/f.csv'));
  check('#688 control: a literal private address in the declaration is still DEAD',
    v && v.state === 'dead', v);
  const v2 = await guard(asUrl('https://thing.internal/f.csv'));
  check('#688 control: an internal name is still DEAD', v2 && v2.state === 'dead', v2);
  const v3 = await guard(asUrl('http://data.test/f.csv'));
  check('#688 control: a non-https scheme is still DEAD', v3 && v3.state === 'dead', v3);
}
{
  // Also unchanged by #688, and deliberately: a name that will not resolve at all may be a name
  // that is genuinely gone, which is a real finding. Downgrading it would give up that detection.
  const guard = makeGuard(async () => { const e = new Error('nope'); e.code = 'ENOTFOUND'; throw e; });
  const v = await guard(asUrl('https://gone.test/f.csv'));
  check('#688 control: a failed DNS lookup is still DEAD', v && v.state === 'dead', v);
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


console.log(bad ? `${bad} FAILED` : `settle probe self-test: all cases pass`);
process.exit(bad ? 1 : 0);
