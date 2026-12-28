// Self-test for the liveness comparison basis (basisSummary in liveness-basis.js).
//
// The ACCEPT direction is first and is the larger half. That order is deliberate and it is
// written down because this repository keeps getting it wrong in the same way: every guard added
// here to stop something overflowing has, on its first attempt, also refused or mangled valid
// input. So the population this must keep carrying intact -- a healthy report, a handful of real
// dead rows, a long-but-ordinary URL, a report missing a field -- is asserted BEFORE any bound.
//
// Two properties are load-bearing and each has its own section:
//   (A) the body is NEVER longer than BODY_MAX, whatever the report says, and it gets there by
//       dropping the excerpt whole rather than by cutting a row in half (a truncated url cannot
//       be matched to the finding it came from -- #686);
//   (B) the body is v2 and carries no top-level `dead`, so a v1 consumer fails loudly instead of
//       reading `dead || []` as "nothing died tonight".
import { basisSummary, BODY_MAX, SAMPLE_MAX, FIELD_MAX, MAX_DEAD_URLS, MAX_URL_CHARS, MAX_URL_LINES, HTTPS_URL, MalformedReport } from './liveness-basis.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
// The only non-node: import, and it is a declared dependency. The validate job runs `npm ci`, so
// it is present there; liveness-basis.js itself stays dependency-free because publish-report does
// not install anything.
import yaml from 'js-yaml';

let failed = 0, checked = 0;
// Values here are deliberately enormous -- a 56,000-character reason, 5,000 rows -- so a failure
// message is truncated. An untruncated one printed 128 KB of escaped NULs, which is a report
// nobody reads and which buries the other failures in the same run.
const brief = (s) => (s.length > 240 ? `${s.slice(0, 240)}… (${s.length} chars)` : s);
const eq = (what, got, want) => {
  checked++;
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) return;
  failed++;
  console.log(`FAIL ${what}\n  got  ${brief(String(a))}\n  want ${brief(String(b))}`);
};
const ok = (what, cond) => { checked++; if (!cond) { failed++; console.log(`FAIL ${what}`); } };

const HERE = path.dirname(fileURLToPath(import.meta.url));
const T = '`'.repeat(3);

// The bounds, written out as literals rather than read from the module under test. A bar taken
// from the thing it measures rises with it: asserting `body.length <= BODY_MAX` passes however
// far BODY_MAX is raised, so raising it would be a mutation this suite could not see. 60,000 is
// a margin under GitHub's own 65,536, which is the number that actually refuses a body.
const BOUND = 60000, SAMPLE = 10, FIELD = 300, URLS = 400;
eq('the module publishes the body bound this suite measures against', BODY_MAX, BOUND);
eq('the module publishes the sample cap this suite measures against', SAMPLE_MAX, SAMPLE);
eq('the module publishes the field cap this suite measures against', FIELD_MAX, FIELD);
eq('the module publishes the dead-URL bound this suite measures against', MAX_DEAD_URLS, URLS);
ok('and the bound leaves a margin under GitHub\'s 65,536', BOUND < 65536);

// The options the workflow passes, so every case is measured against the body that ships.
const OPTS = {
  repo: 'heurekalabsco/heurekaskills',
  runId: 12345678901,
  runUrl: 'https://github.com/heurekalabsco/heurekaskills/actions/runs/12345678901',
  artifactName: 'ci-liveness-report',
  artifactPath: 'ci-liveness.json',
  retentionDays: 7,
};
const build = (report, opts = {}) => basisSummary(report, { ...OPTS, ...opts });

// Pull the ```json block back out and parse it, the way a consumer does. Nothing is asserted
// about the summary object alone that is not also asserted about the block, because the object is
// not what ships -- the rendered body is.
const jsonBlock = (body) => {
  const m = body.match(/```json\n([\s\S]*?)\n```/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
};

// A row shaped like the real ones: an EBI-style path, which is where the 66,122-character
// measurement for 322 dead rows comes from.
const deadRow = (i) => ({
  slug: `skill-${String(i).padStart(4, '0')}`,
  url: `https://ftp.ebi.ac.uk/pub/databases/examples/collection-${String(i).padStart(4, '0')}/sample-${String(i).padStart(4, '0')}/file.fastq.gz`,
  status: 404,
  reason: 'HTTP 404',
  state: 'dead',
});
const inconclusiveRow = (i) => ({ slug: `skill-${i}`, url: `https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE${100000 + i}`, status: 503, reason: 'HTTP 503', state: 'inconclusive' });
// A report carrying exactly these dead rows, with `ok` consistent with them. Every case that
// supplies its own rows goes through this: `{...synth({}), dead: rows}` left `ok: true` beside a
// non-empty list, and while the builder only refuses the reassuring direction (ok: false with
// nothing failing), a fixture that contradicts itself for no reason is a fixture that will one day
// fail for the wrong one.
const withDead = (rows, extra = {}) => ({ ...synth({}), dead: rows, ok: rows.length === 0, ...extra });
const synth = ({ dead = 0, inconclusive = 0, okUrls = 0, recovered = 0, unprobed = 0 }) => ({
  checkedAt: '2026-12-26T12:37:04.112Z',
  skills: 243,
  datasets: 972,
  dead: Array.from({ length: dead }, (_, i) => deadRow(i)),
  inconclusive: Array.from({ length: inconclusive }, (_, i) => inconclusiveRow(i)),
  recovered: Array.from({ length: recovered }, (_, i) => ({ slug: `r-${i}`, url: `https://h/${i}`, firstStatus: 404, settledStatus: 200 })),
  unprobed: Array.from({ length: unprobed }, (_, i) => ({ slug: `u-${i}`, value: '(frontmatter)', reason: 'frontmatter is not valid YAML' })),
  okUrls: Array.from({ length: okUrls }, (_, i) => `https://ftp.ebi.ac.uk/pub/databases/examples/collection-${i}/sample-${i}/file.fastq.gz`),
  ok: dead === 0 && unprobed === 0,
});

// ---------- ACCEPT: what a valid report must still produce ----------

{ // A HEALTHY RUN. The common case by a wide margin: nothing dead, and the body still publishes,
  // because "we reached everything" is the evidence that downgrades the other vantage's dead
  // result. An empty sample here is COMPLETE -- it holds every one of the zero dead rows.
  const { summary, body } = build(synth({ okUrls: 912, inconclusive: 0 }));
  ok('healthy: body is well under the bound', body.length < 5000);
  eq('healthy: counts', summary.counts, { dead: 0, inconclusive: 0, recovered: 0, unprobed: 0, okUrls: 912 });
  eq('healthy: sample is empty', summary.deadSample, []);
  eq('healthy: and the empty sample is complete', summary.deadSampleComplete, true);
  eq('healthy: ok is carried through', summary.ok, true);
  eq('healthy: skills and datasets are carried through', [summary.skills, summary.datasets], [243, 972]);
  eq('healthy: checkedAt is carried through', summary.checkedAt, '2026-12-26T12:37:04.112Z');
  eq('healthy: the json block round-trips to the same summary', jsonBlock(body), JSON.parse(JSON.stringify(summary)));
}

{ // A REAL NIGHT'S FINDINGS. Three dead rows is the shape #282 actually carries most nights (4
  // dead, 52 inconclusive, 9,679 characters), and all of them must appear, unaltered, and be
  // reported as the whole set. If this case ever fails the excerpt has stopped being an excerpt
  // of anything.
  const { summary, body } = build(synth({ dead: 3, inconclusive: 52, okUrls: 912 }));
  eq('3 dead: all three are in the sample', summary.deadSample.length, 3);
  eq('3 dead: and the sample is complete', summary.deadSampleComplete, true);
  eq('3 dead: counts', summary.counts, { dead: 3, inconclusive: 52, recovered: 0, unprobed: 0, okUrls: 912 });
  eq('3 dead: the row is carried intact', summary.deadSample[0],
     { slug: 'skill-0000', url: deadRow(0).url, status: 404, reason: 'HTTP 404', via: '' });
  ok('3 dead: a numeric status stays a number', typeof jsonBlock(body)?.deadSample?.[0]?.status === 'number');
  ok('3 dead: body is well under the bound', body.length < 6000);
  eq('3 dead: the json block round-trips', jsonBlock(body)?.counts, summary.counts);
}

{ // A LONG BUT ORDINARY URL IS CARRIED WHOLE. The field cap must not fire on real data. Declared
  // URLs in this registry run to ~150 characters with query strings; 299 is the widest thing the
  // cap still passes untouched, and it has to pass untouched.
  const prefix = 'https://www.ebi.ac.uk/x?';
  const url = prefix + 'a'.repeat(299 - prefix.length);
  eq('long url: the fixture is 299 characters', url.length, 299);
  const { summary } = build(withDead([{ slug: 'ena', url, status: 404, reason: 'HTTP 404' }]));
  eq('long url: carried whole, not cut', summary.deadSample[0]?.url, url);
}

{ // A ROW WITH NO `via` AND NO `status`. Most dead rows have neither. The fields are still named,
  // because a named field with no value tells a reader more than a missing key.
  const { summary } = build(withDead([{ slug: 'a', url: 'https://h/x', reason: 'not a valid URL: https://[' }]));
  eq('absent status reads null, absent via reads empty', [summary.deadSample[0]?.status, summary.deadSample[0]?.via], [null, '']);
  eq('and the reason survives', summary.deadSample[0]?.reason, 'not a valid URL: https://[');
}

{ // AN OLDER REPORT, MISSING THE FIELDS THAT CAME LATER. `recovered` and `okUrls` postdate parts
  // of this pipeline, so their absence is a report with no recoveries and unrecorded coverage, not
  // a malformed one. It publishes, with `dead` present and `ok` saying what the probe concluded.
  const { summary, body } = build({ checkedAt: '2026-12-26T12:00:00.000Z', skills: 243, datasets: 972, dead: [], inconclusive: [], ok: true });
  eq('older report: counts read 0 for the fields it lacks', summary.counts, { dead: 0, inconclusive: 0, recovered: 0, unprobed: 0, okUrls: 0 });
  eq('older report: sample is empty and complete', [summary.deadSample, summary.deadSampleComplete], [[], true]);
  ok('older report: the json block still parses', jsonBlock(body) !== null);
}

{ // `dead` ABSENT AND `ok: true` — the genuine healthy case, and the ONE shape where a missing
  // `dead` still publishes. check-datasets.js always emits the field, so absence means the report
  // was edited or truncated; `ok: true` is the probe's own statement that nothing failed, and
  // without it there is nothing to stand on.
  const { summary, body } = build({ checkedAt: '2026-12-26T12:00:00.000Z', skills: 243, datasets: 972, ok: true, okUrls: ['https://h/a'] });
  eq('no dead + ok:true: publishes zero dead', summary.counts.dead, 0);
  eq('no dead + ok:true: coverage is still counted', summary.counts.okUrls, 1);
  eq('no dead + ok:true: the list is empty, not omitted', [summary.deadUrls, summary.deadUrlsOmitted], [[], false]);
  ok('no dead + ok:true: and the prose is the healthy one', body.includes('nothing answered as dead'));
}

// ---------- REFUSE: a report that cannot be summarised is not a report that says all is well ----
//
// THE FALSE GREEN. An earlier version of this file was told to make malformed types "count 0, no
// throw" and did: with `ok: false` and `dead` supplied as an object it published zero counts,
// `deadUrlsOmitted: false`, and "nothing answered as dead at this vantage — which is itself the
// evidence that downgrades the other vantage's dead result". That is worse than the overflow this
// whole file exists to fix: the overflow published something WRONG, this published something
// REASSURING, and a reassuring basis is the one output the two-vantage rule cannot survive.

const refuses = (what, report, expect) => {
  let msg = null;
  try { build(report); } catch (e) { msg = e instanceof MalformedReport ? e.message : `WRONG ERROR TYPE: ${e.message}`; }
  ok(`refuses: ${what}`, msg !== null);
  if (msg !== null) ok(`refuses: ${what} — and says why (${expect})`, msg.includes(expect));
};

{ // Every array whose type says whether this is a check-datasets.js report at all. Same list and
  // the same reading as corroborate.js `load()`, which was bitten by exactly this: `|| []` defends
  // against null and undefined but not against a wrong type.
  // `null` is refused with the rest, and that is not an oversight: the predicate is `!== undefined
  // && !Array.isArray(...)`, read off corroborate.js:78, where `null` refuses too. I first wrote
  // this case asserting that null read as 0 "the way corroborate.js reads it" and the suite caught
  // me — I had described that file from memory instead of the line. ABSENT is the tolerated shape;
  // explicitly null is a producer saying something went wrong with the field.
  for (const field of ['dead', 'inconclusive', 'recovered', 'unprobed', 'okUrls']) {
    for (const bad of [{}, 'dead', 42, true, null]) {
      refuses(`${field}: ${JSON.stringify(bad)}`, { ...synth({ dead: 1 }), [field]: bad }, `${field} that is not an array`);
    }
  }
  // And the control, so the rule above is "a wrong type" and not "any report with these fields":
  // absent reads as 0 and publishes.
  const { summary } = build({ checkedAt: '2026-12-26T12:00:00.000Z', skills: 1, datasets: 1, dead: [], inconclusive: [], ok: true });
  eq('absent arrays read as 0 and publish', [summary.counts.recovered, summary.counts.okUrls, summary.counts.unprobed], [0, 0, 0]);
}

{ // THE REQUEST-IDENTITY FIELDS (#717) are refused here exactly as the corroborator refuses them, by
  // the same function. Audit of #736 round 2: `okRequests: {}` was refused (exit 2) as a full report
  // and, once this publisher turned it into a basis, confirmed a death (exit 1).
  const base = synth({ dead: 1, okUrls: 1 });
  refuses('okRequests: {}', { ...base, okRequests: {} }, 'okRequests that is not an array');
  refuses('okRequests entry null', { ...base, okRequests: [null] }, 'okRequests entry at index 0 that is not a row');
  refuses('okRequests orphan', { ...base, okRequests: [{ url: 'https://h9.test/never', request: 'POST sha256:0123456789abcdef' }] },
    'for a URL its okUrls lists fewer times');
  refuses('a dead row request "default"', { ...base, okRequests: [], dead: [{ ...base.dead[0], request: 'default' }] },
    "whose request is not in the producer's format");
  refuses('a request with no okRequests', { ...base, dead: [{ ...base.dead[0], request: 'POST sha256:0123456789abcdef' }] },
    'carrying a request, but no okRequests array');
  // The controls: a report carrying well-formed identity, and one carrying none, both publish.
  const ok1 = build({ ...base, okRequests: [{ url: base.okUrls[0], request: 'POST sha256:0123456789abcdef' }],
    dead: [{ ...base.dead[0], request: 'POST sha256:fedcba9876543210' }] });
  eq('well-formed request identity publishes', ok1.summary.counts.dead, 1);
  eq('a report with no identity fields still publishes', build(base).summary.counts.dead, 1);
}

{ // A FULL REPORT THAT IS ALSO A BASIS is refused here as the corroborator refuses it (#736 audit
  // round 4): a stray `deadUrls: []` beside the rows, or a `rows` block declaring itself a basis.
  // Each was refused (exit 2) as the artifact and, published, confirmed a death (exit 1).
  const base = synth({ dead: 1 });
  refuses('a stray deadUrls: [] beside dead rows', { ...base, deadUrls: [] }, 'offers two dead-URL sources');
  refuses('a rows block declaring a basis', { ...base, rows: { complete: false, artifact: { name: 'ci-liveness-report' } } },
    'declares itself a v2 liveness basis');
  // The controls: a non-array deadUrls, and a rows block that does not declare a basis, still publish
  // — the corroborator accepts both as full reports.
  eq('a non-array deadUrls still publishes', build({ ...base, deadUrls: 'x' }).summary.counts.dead, 1);
  eq('a rows block without complete:false still publishes', build({ ...base, rows: { artifact: { name: 'a' } } }).summary.counts.dead, 1);
}

{ // `dead` absent while the report does not say it is fine. The exact reproducer from the audit.
  refuses('dead removed, ok: false', { checkedAt: '2026-12-26T12:00:00.000Z', skills: 1, datasets: 1, ok: false }, 'no dead[] and does not say ok: true');
  refuses('dead removed, ok absent', { checkedAt: '2026-12-26T12:00:00.000Z', skills: 1, datasets: 1 }, 'no dead[] and does not say ok: true');
  // The `ok` TYPE check fires first and is the better diagnosis: the problem is not the missing
  // list, it is that `ok` cannot be read at all.
  refuses('dead removed, ok a string', { checkedAt: '2026-12-26T12:00:00.000Z', skills: 1, datasets: 1, ok: 'true' }, 'ok that is not a boolean');
  refuses('dead as an object, ok: false', { checkedAt: '2026-12-26T12:00:00.000Z', skills: 1, datasets: 1, ok: false, dead: { slug: 'a', url: 'https://h/x' } }, 'dead that is not an array');
}

{ // A report that declares failure while carrying nothing that failed. `ok === (failed === 0)` in
  // check-datasets.js with `failed = dead.length + unprobed.length`, so this shape is
  // self-contradictory — and it is what is left behind when a field is dropped between the probe
  // and here, which is the same accident by a different route.
  refuses('ok: false with no dead and no unprobed', { ...synth({ inconclusive: 5 }), ok: false }, 'carries no dead and no unprobed entries');
  // Its accept side, both ways round: ok: false earns its keep from EITHER list.
  eq('ok: false with a dead row publishes', build({ ...synth({ dead: 1 }), ok: false }).summary.counts.dead, 1);
  eq('ok: false with only an unprobed row publishes', build({ ...synth({ unprobed: 1 }), ok: false }).summary.counts.unprobed, 1);
  // And the ASYMMETRY, stated rather than left to be discovered: `ok: true` beside dead rows is
  // equally self-contradictory but is NOT refused. It is not reassuring — the counts and the list
  // both still say what died, and nothing downstream reads `ok` — so refusing it would add a
  // refusal for a shape the probe never emits, with no silencing to justify it.
  const contradictory = build({ ...synth({ dead: 2 }), ok: true });
  eq('ok: true beside dead rows still publishes, with the deaths visible',
     [contradictory.summary.counts.dead, contradictory.summary.deadUrls.length], [2, 2]);
}

{ // `checkedAt` ABSENT. The field is still named in the summary so a consumer reads null rather
  // than a missing key, and the body still parses as JSON.
  const { summary, body } = build({ ...synth({ dead: 2 }), checkedAt: undefined });
  ok('no checkedAt: the field is present', 'checkedAt' in summary);
  eq('no checkedAt: it reads null', summary.checkedAt, null);
  ok('no checkedAt: the json block still parses', jsonBlock(body) !== null);
  ok('no checkedAt: the human line says so rather than printing undefined', body.includes('Checked **unknown**'));
}

{ // THE ARTIFACT POINTER. This is the only thing in the body that tells a reader where the rows
  // are, so it is asserted field by field rather than by presence.
  const { summary, body } = build(synth({ dead: 1 }));
  eq('artifact pointer', summary.rows.artifact,
     { repo: 'heurekalabsco/heurekaskills', runId: '12345678901', name: 'ci-liveness-report', path: 'ci-liveness.json', retentionDays: 7 });
  eq('rows are declared incomplete', summary.rows.complete, false);
  ok('the note says the full rows are in the artifact', /full rows, and okUrls, are in the ci-liveness-report artifact/.test(summary.rows.note));
  ok('the note says the sample is not a basis', /never a corroboration basis/.test(summary.rows.note));
  ok('the note states the all-or-nothing rule for the list',
     /deadUrls is the actionable list and is complete unless deadUrlsOmitted is true/.test(summary.rows.note));
  ok('the run URL is in the body', body.includes(OPTS.runUrl));
}

{ // THE TWO-VANTAGE RULE, carried over verbatim from v1. A human opening this issue needs it
  // before anything else, and it is the one sentence here that is not about plumbing.
  const { body } = build(synth({}));
  ok('preamble: the vantage is named', body.includes('The GitHub Actions vantage, published so the nightshift can corroborate against it.'));
  ok('preamble: the two-vantage rule is stated',
     body.includes('**A dataset is dead only when this report and the sweep agree** — neither vantage is entitled to a verdict alone.'));
  ok('the body says where the rows are', body.includes('**The full rows are not in this body.**'));
  ok('and that reading them needs a credential', body.includes('needs a GitHub credential'));
  ok('and that a body can never hold the complete basis', body.includes('81,911 characters as a bare list of URLs alone'));
}

// ---------- ACCEPT: `deadUrls`, the one list the anonymous consumer can act on ----------
//
// The routine holds no GitHub credential and an anonymous artifact download answers 401, so this
// list is the whole basis for the consumer that exists. Every case below the accept line is about
// one property: the list is COMPLETE or it is ABSENT, and a reader can always tell which.

{ // ONE, THREE, AND 322 DEAD URLS, carried byte-identical. The accept direction, and the largest
  // of the three is the measured real shape. If any of these ever truncates a URL, the consumer
  // re-probes an address that does not exist and reports it dead — which is how a basis invents a
  // finding rather than losing one.
  for (const n of [1, 3, 322]) {
    const report = synth({ dead: n, inconclusive: 951, okUrls: 900 });
    const { summary, body } = build(report);
    eq(`${n} dead: every URL is listed`, summary.deadUrls.length, n);
    eq(`${n} dead: not omitted`, summary.deadUrlsOmitted, false);
    eq(`${n} dead: byte-identical to the report`, summary.deadUrls, report.dead.map((d) => d.url));
    ok(`${n} dead: body ${body.length} is under the bound`, body.length <= BOUND);
    eq(`${n} dead: and the json block round-trips the list`, jsonBlock(body)?.deadUrls, summary.deadUrls);
  }
}

{ // A URL AT THE REGISTRY'S MEASURED MAXIMUM, 216 characters, and well past it. `deadUrls` is NOT
  // field-capped — a capped URL is a wrong URL, and 300 characters would silently mangle any
  // declaration longer than that. The 300-character field cap applies to `deadSample`, which is
  // display, and to nothing a consumer re-probes.
  for (const len of [216, 400, 1200]) {
    const url = `https://h/${'u'.repeat(len - 10)}`;
    eq(`url length fixture is ${len}`, url.length, len);
    const { summary } = build(withDead([{ slug: 'a', url, status: 404, reason: 'HTTP 404' }]));
    eq(`a ${len}-character URL is listed whole`, summary.deadUrls, [url]);
    eq(`a ${len}-character URL is not omitted`, summary.deadUrlsOmitted, false);
  }
}

{ // EXACTLY AT THE BOUND. 400 is the policy cap, so 400 is published and 401 is not. Both sides of
  // the boundary, because a bound asserted on one side is a bound in one direction. The fixtures
  // are sized from the LITERAL, not from MAX_DEAD_URLS: a fixture built out of the constant it
  // tests moves when the constant moves, and then raising the cap changes the question instead of
  // failing the answer.
  const at = build(synth({ dead: URLS, inconclusive: 951, okUrls: 900 }));
  eq('400 dead: all 400 listed', at.summary.deadUrls.length, 400);
  eq('400 dead: not omitted', at.summary.deadUrlsOmitted, false);
  // THE CONTENTS, not just the count. A duplicate in the 400th output slot leaves the length
  // unchanged, so a length assertion cannot see it -- that mutation passed the whole suite. The
  // list must be the input's distinct URLs, in first-seen order, with no repeats.
  const atInput = synth({ dead: URLS, inconclusive: 951, okUrls: 900 }).dead.map((d) => d.url);
  eq('400 dead: the list is exactly the input, in order', at.summary.deadUrls, atInput);
  eq('400 dead: every listed URL is distinct', new Set(at.summary.deadUrls).size, at.summary.deadUrls.length);
  eq('400 dead: and the last slot is the last distinct input URL', at.summary.deadUrls[399], atInput[399]);
  eq('400 dead: nothing was counted as a duplicate', at.summary.deadUrlsDuplicate, 0);
  eq('400 dead: counted', at.summary.counts.dead, 400);
  ok(`400 dead: body ${at.body.length} is under the bound`, at.body.length <= BOUND);
  ok('400 dead: the human line says the list is complete', at.body.includes('carries all 400 dead URL(s)'));

  const over = build(synth({ dead: URLS + 1, inconclusive: 951, okUrls: 900 }));
  eq('401 dead: the list is omitted whole', over.summary.deadUrls, []);
  eq('401 dead: and says so', over.summary.deadUrlsOmitted, true);
  eq('401 dead: the count is still exact', over.summary.counts.dead, 401);
  ok(`401 dead: body ${over.body.length} is under the bound`, over.body.length <= BOUND);
  ok('401 dead: the human line names the omission and the bound',
     over.body.includes('`deadUrls` is omitted') && over.body.includes('401 distinct dead URLs exceeds the 400-URL bound'));
  ok('401 dead: and says a partial list is never published', over.body.includes('A partial list is never published'));
}

{ // EVERY DECLARED URL DEAD, AT MAXIMUM LENGTH: 954 rows of 216 characters. The total registry
  // outage. Omitted, bounded, no crash.
  const dead = Array.from({ length: 954 }, (_, i) => ({ slug: `s-${i}`, url: `https://h/${String(i).padStart(6, '0')}${'u'.repeat(200)}`, status: 404, reason: 'HTTP 404' }));
  eq('954 fixture urls are 216 characters', [...new Set(dead.map((d) => d.url.length))], [216]);
  const { summary, body } = build(withDead(dead));
  eq('954 dead: the list is omitted', summary.deadUrls, []);
  eq('954 dead: and says so', summary.deadUrlsOmitted, true);
  eq('954 dead: counted in full', summary.counts.dead, 954);
  ok(`954 dead: body ${body.length} is under the bound`, body.length <= BOUND);
  ok('954 dead: the json block still parses', jsonBlock(body) !== null);
}

{ // 400 URLS AT MAXIMUM LENGTH — under the policy cap but over the byte bound. 400 x (216 + 8) is
  // ~93,000 characters, so the count cap alone does NOT bound the body; the all-or-nothing
  // omission one rung down is what holds it, on the same flag. This case is the reason the cap was
  // not simply lowered to 250: it proves the byte route works, so 400 can stay the honest policy
  // number and a night with 251 ordinary URLs dead still gets its list.
  const dead = Array.from({ length: 400 }, (_, i) => ({ slug: `s-${i}`, url: `https://h/${String(i).padStart(6, '0')}${'u'.repeat(200)}`, status: 404, reason: 'HTTP 404' }));
  const { summary, body } = build(withDead(dead));
  ok(`400 long urls: body ${body.length} is under the bound`, body.length <= BOUND);
  eq('400 long urls: the list is omitted whole, never cut', summary.deadUrls, []);
  eq('400 long urls: and says so', summary.deadUrlsOmitted, true);
  eq('400 long urls: counted in full', summary.counts.dead, 400);
  ok('400 long urls: the human line names the length, not the count bound',
     body.includes('did not fit a 60000-character body'));
}

{ // A ROW WITH NO `url`, OR ONE THAT IS NOT AN https URL AT ALL, IS REFUSED — the corroborator refuses
  // the same report (fullReportFault in lib.js; audit of #736, round 3). These rows used to be counted
  // as filtered and the list published; check-datasets.js never writes one, and a report malformed
  // enough that the corroborator will not read it is not one to publish a basis from.
  for (const [what, row] of [
    ['a value-only row', { slug: 'novalue', value: '(frontmatter)', reason: 'frontmatter is not valid YAML' }],
    ['a plain http url', { slug: 'plainhttp', url: 'http://h/insecure', status: 404, reason: 'HTTP 404' }],
    ['an ftp url', { slug: 'notaurl', url: 'ftp://h/x', status: 404, reason: 'HTTP 404' }],
    ['an empty url', { slug: 'empty', url: '', status: 404, reason: 'HTTP 404' }],
    ['a non-string url', { slug: 'nonstring', url: 42, status: 404, reason: 'HTTP 404' }],
  ]) {
    refuses(`dead row with ${what}`, withDead([{ slug: 'ok', url: 'https://h/live', status: 404, reason: 'HTTP 404' }, row]),
      'dead entry at index 1 with no https url');
  }
  // An https URL this body cannot offer is still FILTERED, not refused: it is a real checker row (a
  // literal space; validate.js and the probe accept more than the re-probe step does).
  const { summary, body } = build(withDead([
    { slug: 'ok', url: 'https://h/live', status: 404, reason: 'HTTP 404' },
    { slug: 'spaces', url: 'https://h/with space', status: 404, reason: 'HTTP 404' },
  ]));
  eq('only the re-probable https URL is listed', summary.deadUrls, ['https://h/live']);
  eq('the excluded row is still counted', summary.counts.dead, 2);
  eq('a filtered list is not an omitted one', summary.deadUrlsOmitted, false);
  ok('and the human line gives the real count and the real reason',
     body.includes('carries 1 URL(s) for the 2 dead row(s)') && body.includes('1 row(s) are counted but not listed')
     && body.includes('cannot offer'));
}

{ // A DECLARED-PROBE ROW IS LISTED, AND NAMED AGAIN (#717). `deadUrls` is the nightshift's re-probe
  // queue and stays exactly as main built it: every dead URL, declared probe or not (#736 audit round
  // 5 — a declared death dropped from it was never re-probed). A request-aware report names, in
  // `deadUrlsDeclaredOnly`, the listed URLs whose every dead row came from a declared probe, so a
  // corroborator can tell which request failed without the rows.
  const req = 'POST sha256:0123456789abcdef';
  const { summary, body } = build(withDead([
    { slug: 'gnomad', url: 'https://gnomad.test/api', status: 404, reason: 'HTTP 404', request: req },
    { slug: 'plain', url: 'https://h/live', status: 404, reason: 'HTTP 404' },
    { slug: 'both-a', url: 'https://h/both', status: 404, reason: 'HTTP 404', request: req },
    { slug: 'both-b', url: 'https://h/both', status: 404, reason: 'HTTP 404' },
  ], { okRequests: [] }));
  eq('declared: every dead URL is listed, as on main', summary.deadUrls, ['https://gnomad.test/api', 'https://h/live', 'https://h/both']);
  eq('declared: the declared-only URL is named by its index into deadUrls', summary.deadUrlsDeclaredOnly, [0]);
  eq('declared: main\'s identity holds', summary.deadUrls.length + summary.deadUrlsFiltered + summary.deadUrlsDuplicate, summary.counts.dead);
  eq('declared: nothing is filtered for being declared', summary.deadUrlsFiltered, 0);
  eq('declared: and the json block carries the indexes', jsonBlock(body)?.deadUrlsDeclaredOnly, [0]);
  // A request-aware report with no declared rows publishes an empty list.
  const plain = build({ ...synth({ dead: 2 }), okRequests: [] });
  eq('declared: none declared -> an empty list', plain.summary.deadUrlsDeclaredOnly, []);
  // A LEGACY REPORT (no `okRequests`) cannot say which rows were declared probes — it recorded a
  // declared POST's failure with no `request` — so no list is published and the corroborator joins on
  // the URL alone (#736 audit round 4).
  const legacy = build(synth({ dead: 2 }));
  ok('legacy: no deadUrlsDeclaredOnly', !('deadUrlsDeclaredOnly' in legacy.summary) && !('deadUrlsDeclaredOnly' in (jsonBlock(legacy.body) || {})));
  eq('legacy: every row is still listed', legacy.summary.deadUrls.length, 2);
  // OMITTED WITH THE LIST: past the URL bound no list is published, and the declared-only list is
  // empty with it, so it can never name a URL the basis did not list.
  const many = build({ ...withDead(Array.from({ length: MAX_DEAD_URLS + 1 }, (_, i) => ({ slug: `s${i}`, url: `https://h/${i}`, status: 404, reason: 'HTTP 404', request: req }))), okRequests: [] });
  eq('declared: omitted with the list', [many.summary.deadUrlsOmitted, many.summary.deadUrlsDeclaredOnly], [true, []]);
  // THE METADATA NEVER COSTS THE LIST (#736 audit round 6). 250 dead URLs and one declared probe,
  // sized so the list fits only without the declared-only indexes: main published all 250, and so
  // must this. The indexes are dropped (the key left out, so the basis reads as legacy), never the list. The size is FOUND, not guessed — the smallest padding at which the indexes no longer
  // fit — so the case sits on the boundary whatever the template's length becomes.
  // Every URL carries `pad` characters, and row 1 `extra` more: `pad` gets near the bound in steps of
  // ~260 characters, and `extra` walks the last steps one character at a time.
  const rowsAt = (pad, extra) => Array.from({ length: 250 }, (_, i) => ({
    slug: `s${i}`, url: `https://h/${'p'.repeat(pad + (i === 1 ? extra : 0))}/${i}`, status: 404, reason: 'HTTP 404',
    ...(i === 0 ? { request: req } : {}),
  }));
  const at = (pad, extra) => build(withDead(rowsAt(pad, extra), { okRequests: [] }));
  let pad = 150;
  while (!at(pad + 1, 0).summary.deadUrlsOmitted) pad++;
  let boundary = null;
  for (let extra = 0; extra < 400 && boundary === null; extra++) {
    const out = at(pad, extra);
    if (!('deadUrlsDeclaredOnly' in out.summary) && !out.summary.deadUrlsOmitted) boundary = { extra, out };
  }
  ok('boundary: a size exists where the list fits only without the declared indexes', boundary !== null);
  if (boundary) {
    eq('boundary: all 250 URLs are still listed', boundary.out.summary.deadUrls.length, 250);
    eq('boundary: the list is not omitted', boundary.out.summary.deadUrlsOmitted, false);
    ok(`boundary: body ${boundary.out.body.length} is under the bound`, boundary.out.body.length <= BOUND);
    // One character less and the indexes fit, so the case is a boundary rather than a size that
    // drops them always.
    const below = at(pad, boundary.extra - 1);
    eq('boundary: one size smaller, the indexes are published', below.summary.deadUrlsDeclaredOnly, [0]);
    // And the same rows from a legacy report — main's shape — list all 250 too.
    const legacyAt = build(withDead(rowsAt(pad, boundary.extra).map(({ request, ...r }) => r)));
    eq('boundary: a legacy report of the same rows lists all 250, as main did', legacyAt.summary.deadUrls.length, 250);
  }
}

{ // A CHECKER PLACEHOLDER IN PLACE OF A URL (#736 audit round 5). check-datasets.js writes
  // `(a URL carrying userinfo)` for a credential-bearing declaration it will not publish. That is a
  // real checker row: it is counted and not listed, and the report — with its unrelated deaths — still
  // publishes, as it did on main. Only the exact strings the writer uses are accepted.
  const { summary, body } = build(withDead([
    { slug: 'cred', url: '(a URL carrying userinfo)', reason: 'the declared URL carries credentials in its userinfo, which cannot be sent' },
    { slug: 'gone', url: 'https://h/gone', status: 404, reason: 'HTTP 404' },
  ]));
  eq('placeholder: the unrelated death is listed', summary.deadUrls, ['https://h/gone']);
  eq('placeholder: the placeholder row is counted, not listed', [summary.counts.dead, summary.deadUrlsFiltered], [2, 1]);
  ok('placeholder: and the prose names it', body.includes('carry a placeholder the checker wrote'));
  refuses('a placeholder-like string the checker never writes', withDead([{ slug: 'x', url: '(a url carrying userinfo)', reason: 'r' }]),
    'dead entry at index 0 with no https url');
}

{ // NOTHING DEAD. An empty list is not an omitted one, and the body says which.
  const { summary, body } = build(synth({ okUrls: 912 }));
  eq('healthy: deadUrls is empty', summary.deadUrls, []);
  eq('healthy: and not omitted', summary.deadUrlsOmitted, false);
  ok('healthy: the human line says nothing is dead, not that a list was withheld',
     body.includes('`deadUrls` is empty because nothing answered as dead'));
  ok('healthy: and does not claim an omission', !body.includes('`deadUrls` is omitted'));
}

{ // EVERY ROW FILTERED OUT. Dead rows exist, none is re-probable: an empty list with a non-zero
  // count, which must not read as "nothing is dead".
  const { summary, body } = build(withDead([{ slug: 'a', url: 'https://h/a b', status: 404, reason: 'HTTP 404' }]));
  eq('all filtered: the list is empty', summary.deadUrls, []);
  eq('all filtered: but not omitted', summary.deadUrlsOmitted, false);
  eq('all filtered: and the count stands', summary.counts.dead, 1);
  ok('all filtered: the human line distinguishes it from a healthy run',
     body.includes('is empty although 1 row(s) are dead'));
}

{ // THE REGEX IS THE CONSUMER'S, COPIED NOT PARAPHRASED. Asserted against the literal the
  // nightshift applies, so a future edit to one has to fail here rather than diverge quietly.
  eq('the exported regex is the consumer\'s', HTTPS_URL.source, /^https:\/\/\S+$/.source);
  eq('and its flags', HTTPS_URL.flags, '');
}

{ // AND THE RE-PROBE CLI'S OWN LIMITS, PINNED TO ITS SOURCE. `check-datasets.js` cannot be
  // imported — it is a script, and importing it runs a 972-URL sweep — so the two numbers are
  // repeated in liveness-basis.js and checked against the file here. The limits matter because
  // `--only-urls` applies them to the WHOLE FILE and exits 2 before probing anything: one
  // over-long line discards every other URL in the list.
  // FIRST, the literals, pinned independently of the source. A reader that only compares this file
  // against that one passes when BOTH are changed together -- the reviewer moved both line limits
  // to 5,001 and the suite stayed green. These two assertions are what make the comparison below a
  // comparison and not a tautology, and they are the same fix as pinning BOUND/SAMPLE/FIELD above:
  // a bar read out of the thing it measures is no bar. Third instance of that shape in this file.
  eq('MAX_URL_CHARS is 2048', MAX_URL_CHARS, 2048);
  eq('MAX_URL_LINES is 5000', MAX_URL_LINES, 5000);

  // THEN the operative code, with comments removed and exactly one match required. The reader used
  // to accept any occurrence anywhere: the reviewer left the old condition in a comment, lowered
  // the real limit to 2,047, and the suite stayed green because the stale copy still matched. A
  // commented-out copy is not what runs.
  const rawSrc = fs.readFileSync(path.join(HERE, 'check-datasets.js'), 'utf8');
  const operative = rawSrc.split('\n').filter((l) => !l.trimStart().startsWith('//')).join('\n');
  const RE = /lines\.length > (\d+) \|\| lines\.some\(\(l\) => l\.length > (\d+)\)/g;
  const hits = [...operative.matchAll(RE)];
  eq('the re-probe input guard appears exactly once in the code that runs', hits.length, 1);
  if (hits.length === 1) {
    eq('MAX_URL_CHARS matches the re-probe CLI\'s per-line limit', MAX_URL_CHARS, Number(hits[0][2]));
    eq('MAX_URL_LINES matches the re-probe CLI\'s line-count limit', MAX_URL_LINES, Number(hits[0][1]));
  }
  // The comment-stripped reading is itself asserted, so the stripping cannot quietly stop working:
  // a copy of the condition inside a comment must NOT be counted.
  const planted = `// ${hits.length === 1 ? hits[0][0] : ''}\n${operative}`;
  eq('a copy of the guard in a comment is not counted',
     [...planted.split('\n').filter((l) => !l.trimStart().startsWith('//')).join('\n').matchAll(RE)].length, 1);

  // And the bound this body publishes under has to stay inside that line count, or a list we call
  // complete is one the consumer refuses whole.
  ok('the published list can never exceed the re-probe line limit', MAX_DEAD_URLS <= MAX_URL_LINES);
}

{ // A URL AT, AND ONE OVER, THE RE-PROBE LIMIT. 2,048 passes; 2,049 is counted and not listed,
  // because offering it would make the consumer reject the WHOLE list — including the short URL
  // beside it, which is the audit's reproducer.
  const at = `https://h/${'u'.repeat(MAX_URL_CHARS - 10)}`;
  const over = `https://h/${'u'.repeat(MAX_URL_CHARS - 9)}`;
  eq('fixtures sit either side of the limit', [at.length, over.length], [2048, 2049]);
  const okCase = build(withDead([{ slug: 'a', url: at, status: 404, reason: 'HTTP 404' }]));
  eq('a 2048-character URL is listed', okCase.summary.deadUrls, [at]);
  eq('and nothing is filtered', okCase.summary.deadUrlsFiltered, 0);

  const overCase = build(withDead([
    { slug: 'short', url: 'https://h/live', status: 404, reason: 'HTTP 404' },
    { slug: 'long', url: over, status: 404, reason: 'HTTP 404' },
  ]));
  eq('a 2049-character URL is not listed', overCase.summary.deadUrls, ['https://h/live']);
  eq('it is counted as filtered', overCase.summary.deadUrlsFiltered, 1);
  eq('and the short URL beside it survives', overCase.summary.deadUrls.length, 1);
  eq('the list is not omitted for it', overCase.summary.deadUrlsOmitted, false);
  ok('and the prose names the real reason',
     overCase.body.includes(`1 declare a URL over ${MAX_URL_CHARS} characters`)
     && overCase.body.includes('refuse the WHOLE list'));
}

{ // A URL WITH A LITERAL SPACE — the audit's first reproducer. `validate.js` accepts it (it tests
  // `/^https:\/\//` on the trimmed value only) and the probe fetches it (Node encodes the space as
  // %20), so a dead row can carry one. HTTPS_URL's `\S+` rejects it, and before this round that
  // row vanished from a list still reported complete.
  const { summary, body } = build(withDead([
    { slug: 'ok', url: 'https://h/live', status: 404, reason: 'HTTP 404' },
    { slug: 'spaced', url: 'https://h/with space', status: 404, reason: 'HTTP 404' },
  ]));
  eq('the spaced URL is not listed', summary.deadUrls, ['https://h/live']);
  eq('it is counted as filtered, not lost', summary.deadUrlsFiltered, 1);
  eq('the list is not reported complete-and-equal', summary.counts.dead, 2);
  ok('and the prose says the URL was rejected here, not that none was declared',
     body.includes('1 declare a URL this body cannot offer') && body.includes('containing whitespace'));
  ok('the old false wording is gone', !body.includes('declare no `https://` URL to re-probe'));
}

{ // DUPLICATE DECLARATIONS ARE NOT FILTERED ROWS. This registry really does declare one URL three
  // times and eleven more than once — 954 declarations, 942 distinct — so a dead night carries
  // duplicates. The consumer de-duplicates into a Set and `--only-urls` then matches EVERY
  // declaration of a listed URL, so one line re-probes all of them: nothing is lost, and counting
  // them as filtered would claim otherwise.
  const { summary, body } = build(withDead([
    { slug: 'a', url: 'https://h/same', status: 404, reason: 'HTTP 404' },
    { slug: 'b', url: 'https://h/same', status: 404, reason: 'HTTP 404' },
    { slug: 'c', url: 'https://h/same', status: 410, reason: 'HTTP 410' },
    { slug: 'd', url: 'https://h/other', status: 404, reason: 'HTTP 404' },
  ]));
  eq('one line per distinct URL, first-seen order', summary.deadUrls, ['https://h/same', 'https://h/other']);
  eq('repeats are counted as duplicates', summary.deadUrlsDuplicate, 2);
  eq('and not as filtered', summary.deadUrlsFiltered, 0);
  eq('every row is still counted', summary.counts.dead, 4);
  ok('and the prose says re-probing once covers them all',
     body.includes('2 further row(s) repeat a URL already listed'));
}

{ // THE IDENTITY. On every published list: listed + filtered + duplicate === counts.dead. This is
  // what makes "no row was silently dropped" checkable rather than claimed, and it is what makes a
  // future filter added without its counter fail here instead of quietly shortening the basis.
  const cases = {
    'all listed': [{ slug: 'a', url: 'https://h/1' }, { slug: 'b', url: 'https://h/2' }],
    'with duplicates': [{ slug: 'a', url: 'https://h/1' }, { slug: 'b', url: 'https://h/1' }],
    'with filtered': [{ slug: 'a', url: 'https://h/1' }, { slug: 'b', url: 'https://h/a b' }],
    'with both': [{ slug: 'a', url: 'https://h/1' }, { slug: 'b', url: 'https://h/1' }, { slug: 'c', url: 'https://h/not listable' }, { slug: 'd', url: 'https://h/2' }],
    'with declared': [{ slug: 'a', url: 'https://h/1' }, { slug: 'b', url: 'https://h/1', request: 'POST sha256:0123456789abcdef' }],
    'nothing listable': [{ slug: 'a', url: 'https://h/a b' }, { slug: 'b', url: 'https://h/2', request: 'POST sha256:0123456789abcdef' }],
  };
  for (const [what, rows] of Object.entries(cases)) {
    const { summary } = build(withDead(rows, { okRequests: [] }));
    eq(`identity holds, ${what}`,
       summary.deadUrls.length + summary.deadUrlsFiltered + summary.deadUrlsDuplicate, summary.counts.dead);
  }
  // 401 rows over 389 distinct URLs: the audit's case 4. The count bound is on DISTINCT URLs, so
  // this publishes rather than omitting a list that fits in 40,309 characters.
  const rows = Array.from({ length: 401 }, (_, i) => ({ slug: `s${i}`, url: `https://h/${i % 389}`, status: 404, reason: 'HTTP 404' }));
  const { summary, body } = build(withDead(rows));
  eq('401 rows over 389 distinct URLs: published, not omitted', summary.deadUrlsOmitted, false);
  eq('401 rows over 389 distinct URLs: 389 listed', summary.deadUrls.length, 389);
  eq('401 rows over 389 distinct URLs: 12 duplicates', summary.deadUrlsDuplicate, 12);
  eq('401 rows over 389 distinct URLs: identity holds',
     summary.deadUrls.length + summary.deadUrlsFiltered + summary.deadUrlsDuplicate, 401);
  ok(`401 rows over 389 distinct URLs: body ${body.length} is under the bound`, body.length <= BOUND);
  // And 5,000 rows all naming ONE url is one line to re-probe, not an outage.
  const same = build(withDead(Array.from({ length: 5000 }, (_, i) => ({ slug: `s${i}`, url: 'https://h/one', status: 404 }))));
  eq('5,000 rows naming one URL publish one line', same.summary.deadUrls, ['https://h/one']);
  eq('and are not omitted as an outage', same.summary.deadUrlsOmitted, false);
}

{ // A FIELD THAT CANNOT BE TURNED INTO TEXT. `{"toString": null}` is valid JSON and then throws
  // `TypeError: Cannot convert object to primitive value` — it took the whole publish down with an
  // uncaught stack, exiting 1, which in these workflows is the code that means "a dataset is dead".
  // The row is still counted and the artifact still has it verbatim.
  const hostile = JSON.parse('{"toString": null}');
  // `reason` and `url` are now refused outright (fullReportFault: a string reason, an https url), so
  // the publish is still not crashed by them — it refuses, with exit 2.
  for (const field of ['reason', 'url']) {
    refuses(`an unstringifiable ${field}`, withDead([{ slug: 'a', url: 'https://h/x', status: 404, reason: 'HTTP 404', [field]: hostile }]),
      field === 'url' ? 'with no https url' : 'whose reason is not a string');
  }
  for (const field of ['slug', 'via']) {
    const row = { slug: 'a', url: 'https://h/x', status: 404, reason: 'HTTP 404', [field]: hostile };
    let out = null, threw = null;
    try { out = build(withDead([row])); } catch (e) { threw = e.message; }
    ok(`an unstringifiable ${field} does not crash the publish`, threw === null);
    if (out) {
      eq(`an unstringifiable ${field}: the row is still counted`, out.summary.counts.dead, 1);
      ok(`an unstringifiable ${field}: the json block still parses`, jsonBlock(out.body) !== null);
    }
  }
}

{ // A `checkedAt` LONG ENOUGH TO SURVIVE EVERY REDUCTION. 60,000 characters used to reach the
  // throw and blame the template. It is parsed now, and unparseable text stores as null.
  const { summary, body } = build({ ...synth({ dead: 1 }), checkedAt: 'x'.repeat(60000) });
  eq('a 60,000-character checkedAt stores as null, not as a prefix', summary.checkedAt, null);
  ok(`and the body (${body.length}) is under the bound`, body.length <= BOUND);
  ok('and the json block still parses', jsonBlock(body) !== null);
  ok('and the human line says unknown', body.includes('Checked **unknown**'));
}

// ---------- A TRUNCATED DATE IS A DIFFERENT DATE ----------
//
// `checkedAt` was capped like a display field. A 305-character value whose invalid suffix fell
// beyond the 300-character cap then BECAME a date: Date.parse rejected the original, accepted the
// stored prefix as a day in 2030, and the publishing step's ordering guard believed it and skipped
// a valid 2026 update. The fix that bounded the field manufactured the wrong answer.
{
  // The reproducer, built to the same shape: a parseable prefix, then an invalid suffix that the
  // cap would have removed.
  // V8's legacy date parser ignores most trailing junk, so the suffix has to be something it
  // actually chokes on. A bare 'T12' after the padding does it: the whole string is NaN, the first
  // 300 characters are a day in 2030.
  const forged = 'Jan 1 2030' + ' '.repeat(FIELD - 10) + 'T12';
  ok('the fixture is longer than the old cap', forged.length > FIELD);
  ok('and Date.parse rejects the whole thing', !Number.isFinite(Date.parse(forged)));
  ok('while it accepts the first 300 characters', Number.isFinite(Date.parse(forged.slice(0, FIELD))));
  const { summary, body } = build({ ...synth({ dead: 1 }), checkedAt: forged });
  eq('an unparseable timestamp stores as null, never as a parseable prefix', summary.checkedAt, null);
  ok('and the prose says unknown rather than a date nobody reported', body.includes('Checked **unknown**'));
  ok('and 2030 appears nowhere in the body', !body.includes('2030'));
}

{ // THE ACCEPT DIRECTION, which is the only input that actually occurs: the probe writes
  // `new Date().toISOString()`, and that must round-trip byte for byte.
  const stamp = new Date().toISOString();
  eq('a real probe timestamp is byte-identical', build({ ...synth({ dead: 1 }), checkedAt: stamp }).summary.checkedAt, stamp);
  eq('and so is the fixture used throughout this suite', build(synth({ dead: 1 })).summary.checkedAt, '2026-12-26T12:37:04.112Z');
  // A valid timestamp in another form is canonicalised rather than refused -- still the same
  // instant, and now in the one form the ordering guard parses.
  eq('an offset timestamp is canonicalised to the same instant',
     build({ ...synth({ dead: 1 }), checkedAt: '2026-12-26T13:37:04.112+01:00' }).summary.checkedAt, '2026-12-26T12:37:04.112Z');
  // And every unparseable shape stores null rather than something a guard could trust.
  for (const bad of ['soon', '', 'not a date', '2026-13-45T99:99:99Z', 42, null, undefined, {}, []]) {
    eq(`checkedAt ${JSON.stringify(bad) ?? 'undefined'} stores as null`,
       build({ ...synth({ dead: 1 }), checkedAt: bad }).summary.checkedAt, null);
  }
}

// ---------- `ok` MUST BE A BOOLEAN OR ABSENT ----------
//
// Everything the body says about a healthy run rests on `ok`, and the two consistency checks
// compare against the boolean, so any other type slips past both. The string "false" read as
// neither true nor false and published the healthy prose with `ok: null` -- finding 2 again through
// a new door, in the reassuring direction.
{
  refuses('ok: the string "false"', { ...synth({}), dead: [], ok: 'false' }, 'ok that is not a boolean');
  refuses('ok: the string "true"', { ...synth({}), dead: [], ok: 'true' }, 'ok that is not a boolean');
  for (const bad of [0, 1, null, {}, [], 'yes']) {
    refuses(`ok: ${JSON.stringify(bad)}`, { ...synth({ dead: 1 }), ok: bad }, 'ok that is not a boolean');
  }
  // And the accept side: both booleans, and absent, all publish.
  eq('ok: true publishes', build({ ...synth({}), dead: [], ok: true }).summary.ok, true);
  eq('ok: false publishes when something failed', build({ ...synth({ dead: 1 }), ok: false }).summary.ok, false);
  eq('ok absent publishes, reading null', build({ ...synth({ dead: 1 }), ok: undefined }).summary.ok, null);
}

{ // A REFUSAL DIAGNOSTIC MUST NOT DEPEND ON THE REPORT BEING WELL FORMED. A deeply nested array in
  // `ok` blew the stack while the message was being formatted, and the RangeError escaped as exit
  // 1 -- the code that means "a dataset is dead" here, which is the confusion exit 2 exists to
  // avoid. The message names the TYPE now, never the value.
  let nested = [];
  for (let i = 0; i < 200000; i++) nested = [nested];
  let caught = null;
  try { build({ checkedAt: '2026-12-26T12:00:00.000Z', skills: 1, datasets: 1, ok: nested }); } catch (e) { caught = e; }
  ok('a deeply nested ok refuses rather than blowing the stack', caught instanceof MalformedReport);
  ok('and the message names the type and length, not the value',
     caught instanceof MalformedReport && caught.message.includes('an array of 1'));
}

{ // A LONE SURROGATE CANNOT BE RE-PROBED. It passes the declaration check and the shared regex, but
  // the consumer reads this list as UTF-8 text and an unpaired surrogate becomes U+FFFD there, so
  // `--only-urls` matches the declaration by exact string against a URL that is no longer the same
  // string and selects nothing. Listing it balanced the accounting while handing over an address
  // that cannot be probed.
  const lone = 'https://h/\uD800broken';
  ok('the fixture passes the shared regex', HTTPS_URL.test(lone));
  ok('and UTF-8 does not survive it', Buffer.from(lone, 'utf8').toString('utf8') !== lone);
  const { summary, body } = build(withDead([
    { slug: 'good', url: 'https://h/live', status: 404, reason: 'HTTP 404' },
    { slug: 'lone', url: lone, status: 404, reason: 'HTTP 404' },
  ]));
  eq('the unpaired surrogate is not listed', summary.deadUrls, ['https://h/live']);
  eq('it is counted as filtered', summary.deadUrlsFiltered, 1);
  eq('identity still holds', summary.deadUrls.length + summary.deadUrlsFiltered + summary.deadUrlsDuplicate, summary.counts.dead);
  ok('and the prose names the transport, not a missing URL',
     body.includes('unpaired surrogate') && body.includes('UTF-8'));
  // THE ACCEPT DIRECTION: a valid surrogate PAIR is transportable and is listed. Rejecting every
  // URL containing a high or low code unit would refuse ordinary emoji and astral characters.
  const paired = 'https://h/\u{1F9EC}fine';
  ok('a valid pair survives UTF-8', Buffer.from(paired, 'utf8').toString('utf8') === paired);
  const okCase = build(withDead([{ slug: 'pair', url: paired, status: 404, reason: 'HTTP 404' }]));
  eq('a valid surrogate pair is listed', okCase.summary.deadUrls, [paired]);
  eq('and nothing is filtered', okCase.summary.deadUrlsFiltered, 0);
  // Both ends of the pair, and a trailing lone low surrogate, each way round.
  for (const [what, url] of [
    ['a lone high surrogate at the end', 'https://h/x\uD800'],
    ['a lone low surrogate at the start of the path', 'https://h/\uDC00x'],
    ['a lone low surrogate at the end', 'https://h/x\uDC00'],
    ['two highs in a row', 'https://h/\uD800\uD801x'],
  ]) {
    eq(`${what} is filtered`, build(withDead([{ slug: 'a', url, status: 404 }])).summary.deadUrlsFiltered, 1);
  }
}

// ---------- (B) v2, and no top-level `dead` ----------

{ // THE MARKER. The nightshift requires `<!-- ci-liveness v1` and reads `dead[]`; v2 fails that
  // check and routes it down its loud fallback instead of recording "nothing died tonight".
  const { body } = build(synth({ dead: 5 }));
  ok('the body begins with the v2 marker', body.startsWith('<!-- ci-liveness v2'));
  ok('and not with v1', !body.startsWith('<!-- ci-liveness v1'));
}

{ // NO TOP-LEVEL `dead`. corroborate.js reads this body as the v2 basis it is from what it
  // DECLARES — `rows.complete: false` with `rows.artifact` — and refuses a body that declares that
  // and carries a `dead[]` anyway, as ambiguous provenance (#725 round 3; it used to pick its basis
  // from which key is an array, which made adding `dead: []` to this body a one-move bypass of every
  // v2 check). So a rename to `dead` would not quietly become a basis: it would refuse the night
  // until the consumer was updated. Strip the declaration AND `deadUrls` as well and the CAPPED
  // EXCERPT does become the basis, and what follows is not one outcome but three, each measured in
  // corroborate-selftest.sh under "renaming the sample": where the sample holds every dead row it
  // CONFIRMS them and quotes the excerpt's status and reason as a verdict; where it spans three
  // unrelated hosts on one status the blanket-failure guard refuses the night off ten chosen rows;
  // and only past the ten-row cap is a death downgraded, to the same entries on every run because
  // the list is built in skills-directory order. The absence is the signal, not an omission.
  const { summary, body } = build(synth({ dead: 5 }));
  ok('the summary has no top-level dead', !('dead' in summary));
  ok('and the published json block has none either', jsonBlock(body) !== null && !('dead' in jsonBlock(body)));
  ok('the sample is named deadSample', Array.isArray(jsonBlock(body)?.deadSample));
}

// ---------- (A) the bound, and how it is reached ----------

{ // THE MEASURED REAL SHAPE: 322 dead, 951 inconclusive, 900 answered. Embedded, those rows were
  // 66,122 and 152,660 characters; as counts plus a ten-row excerpt the whole body fits with room
  // to spare, and the counts are exact.
  const { summary, body } = build(synth({ dead: 322, inconclusive: 951, okUrls: 900, recovered: 104 }));
  ok(`real shape: body ${body.length} is under the bound`, body.length <= BOUND);
  eq('real shape: the sample is capped at ten rows', summary.deadSample.length, SAMPLE);
  eq('real shape: and is declared incomplete', summary.deadSampleComplete, false);
  eq('real shape: counts are exact', summary.counts, { dead: 322, inconclusive: 951, recovered: 104, unprobed: 0, okUrls: 900 });
  eq('real shape: the json block round-trips', jsonBlock(body)?.counts, summary.counts);
  // The front-of-list entries are the ones an embedded list kept on every run; they are still
  // here, but now they are labelled as an excerpt rather than passing for the set.
  eq('real shape: the excerpt starts at the front of the list', summary.deadSample[0]?.slug, 'skill-0000');
  eq('real shape: the published list is distinct', new Set(summary.deadUrls).size, summary.deadUrls.length);
  eq('real shape: and is the input in first-seen order',
     summary.deadUrls, [...new Set(synth({ dead: 322, inconclusive: 951, okUrls: 900, recovered: 104 }).dead.map((d) => d.url))]);
}

{ // AN ABSURD REPORT: 5,000 dead rows, each url 2,000 characters. No crash, no overflow, and the
  // per-field cap is what holds it -- asserted directly, because the body length alone passes
  // here even with the cap removed.
  const dead = Array.from({ length: 5000 }, (_, i) => ({ slug: `s-${i}`, url: `https://h/${'q'.repeat(1990)}`, status: 404, reason: 'HTTP 404' }));
  const { summary, body } = build(withDead(dead));
  ok(`absurd: body ${body.length} is under the bound`, body.length <= BOUND);
  eq('absurd: counts the whole list', summary.counts.dead, 5000);
  eq('absurd: samples ten of them', summary.deadSample.length, SAMPLE);
  eq('absurd: every url is capped', [...new Set(summary.deadSample.map((r) => r.url.length))], [FIELD]);
  ok('absurd: the json block still parses', jsonBlock(body) !== null);
}

{ // ONE ROW, A 56,000-CHARACTER REASON. This exact shape made an earlier shrink loop spin forever:
  // `Math.max(1, ...)` never cuts a field to zero, so the loop could not get under the cap and
  // never terminated. Here there is no loop -- the field cap is a constant.
  const reason = `upstream said: ${'x'.repeat(56000)}`;
  const { summary, body } = build(withDead([{ slug: 'a', url: 'https://h/x', status: 500, reason }]));
  ok(`56k reason: body ${body.length} is under the bound`, body.length <= BOUND);
  eq('56k reason: the field is capped', summary.deadSample[0]?.reason.length, FIELD);
  eq('56k reason: and keeps its front, not a hash or a placeholder', summary.deadSample[0]?.reason.slice(0, 15), 'upstream said: ');
  eq('56k reason: the row is still counted', summary.counts.dead, 1);
  ok('56k reason: the json block still parses', jsonBlock(body) !== null);
}

{ // A HOSTILE `status`. It is a number from `fetch` in every real report, so a string there is
  // either a hand-edited report or a bug. It used to be capped and published; the corroborator
  // refuses a non-integer status, so the publisher now does too (audit of #736, round 3).
  refuses('a hostile string status', withDead([{ slug: 'a', url: 'https://h/x', status: `${T}json\n${'y'.repeat(5000)}`, reason: 'HTTP 500' }]),
    'whose status is not an integer');
}

{ // A URL CARRYING A BACKTICK RUN, A NEWLINE AND A FENCE. Every field here can come from a
  // dataset host. Nothing in it may close the ```json block, start a line of its own, or render.
  const url = `https://h/\n${T}\nx\r\n${'`'.repeat(40)}end`;
  const { summary, body } = build(withDead([{ slug: `a${T}b`, url, status: 404, reason: `${T}\nreason` }]));
  eq('hostile row: exactly two fence lines in the body', (body.match(/^```/gm) || []).length, 2);
  ok('hostile row: no backtick in the sample at all', !JSON.stringify(summary.deadSample).includes('`'));
  ok('hostile row: no raw newline in any sampled field', !summary.deadSample.some((r) => /[\r\n]/.test(`${r.slug}${r.url}${r.reason}${r.via}`)));
  ok('hostile row: the json block still round-trips', jsonBlock(body) !== null);
  eq('hostile row: and the round-trip is the same sample', jsonBlock(body)?.deadSample, JSON.parse(JSON.stringify(summary.deadSample)));
}

{ // A HOSTILE `checkedAt`. It is the one report-derived value rendered as prose rather than
  // inside the JSON, so it is the only one that could open a fence of its own and swallow the
  // json block below it. Our own probe writes it from `new Date().toISOString()`, so this is
  // belt and braces -- and it is asserted because an unexercised precaution is not known to work.
  // A fence only opens at the START of a line, so the shape that matters is a newline followed
  // by one -- not a bare backtick run. Uncleaned, this plants a COMPLETE json block above the
  // real one, and a consumer that reads the first ```json block reads the forgery.
  const forged = `2026-12-26T00:00:00.000Z\n${T}json\n{"counts": {"dead": 0}, "deadSample": []}\n${T}`;
  const { summary, body } = build({ ...synth({ dead: 1 }), checkedAt: forged });
  eq('hostile checkedAt: exactly two fence lines in the body', (body.match(/^```/gm) || []).length, 2);
  ok('hostile checkedAt: the json block still parses', jsonBlock(body) !== null);
  // And it is the REAL summary that comes back, not a block the report planted above it.
  eq('hostile checkedAt: the first json block is this run\'s summary', jsonBlock(body)?.counts?.dead, 1);
  // The stored field is a canonical ISO string or null, so a fence planted in it cannot reach the
  // body at all: it does not parse as a date, so it stores as null and the prose says "unknown".
  // An earlier version stored it raw and cleaned it only in the prose; the version after that
  // cleaned it where it was stored, which bounded the length and manufactured a date. Parsing is
  // what settles both.
  eq('hostile checkedAt: stores as null, so nothing of it reaches the body', summary.checkedAt, null);
  ok('hostile checkedAt: and none of its text appears in the body', !body.includes('deadSample\": []'));
  // And the accept control that matters: a real timestamp passes untouched.
  eq('a valid ISO timestamp is byte-identical', build(synth({ dead: 1 })).summary.checkedAt, '2026-12-26T12:37:04.112Z');
}

{ // A CUT THROUGH AN ASTRAL CHARACTER. Capping by character can split a surrogate pair and leave
  // a lone surrogate; `JSON.stringify` escapes it, so the block must still parse.
  const url = `https://h/${'a'.repeat(FIELD - 11)}\u{1F9EC}`;
  const { summary, body } = build(withDead([{ slug: 'a', url, status: 404, reason: 'HTTP 404' }]));
  eq('astral cut: the field is capped', summary.deadSample[0]?.url.length, FIELD);
  ok('astral cut: the json block still parses', jsonBlock(body) !== null);
  eq('astral cut: and round-trips', jsonBlock(body)?.deadSample?.[0]?.url, summary.deadSample[0]?.url);
}

{ // CONTROL CHARACTERS, where the caps hold and the body still does not fit. `JSON.stringify`
  // expands one NUL to six characters, so ten rows of four capped fields is ~72,000 -- over the
  // bound with every cap intact. The excerpt is then dropped WHOLE, which is the designed
  // outcome: a correct body with no excerpt, never a body with half a url in it.
  const dead = Array.from({ length: 10 }, (_, i) => ({ slug: '\u0000'.repeat(400), url: `https://${'\u0000'.repeat(392)}`, status: 404, reason: '\u0000'.repeat(400), via: '\u0000'.repeat(400) }));
  const { summary, body } = build(withDead(dead));
  ok(`control chars: body ${body.length} is under the bound`, body.length <= BOUND);
  eq('control chars: the excerpt is dropped whole', summary.deadSample, []);
  eq('control chars: and says so', summary.deadSampleComplete, false);
  eq('control chars: the rows are still counted', summary.counts.dead, 10);
  ok('control chars: the json block still parses', jsonBlock(body) !== null);
}

// ---------- the reduction ladder, at the exact character where each rung fires ----------
//
// Three mutations survived all 154 assertions of the previous round: removing the rung that drops
// the sample while keeping the URLs, changing `<=` to `<` at the body limit, and replacing the last
// of 400 URLs with a duplicate. Every bound had a case somewhere NEAR it and none had one AT it, so
// the suite could not see which rung fired — and a rung that cannot be distinguished from the next
// one is not tested, it is just usually right.

// A report whose body lands on an exact length.
//
// Padding is many legal URLs, not one long one: a single giant URL would exceed MAX_URL_CHARS and
// be FILTERED rather than listed, so the fixture would quietly stop testing the rung it names. (It
// did, on the first attempt here, and the identity assertions caught it.) Each filler URL is under
// the re-probe limit and distinct, and the count stays well under MAX_DEAD_URLS.
//
// The length is solved, not searched: the built body stops growing at the bound -- it collapses to
// the next rung -- so a search that measures the built body can never reach a target above it,
// which is exactly where the interesting fixture is. Body length is linear in both knobs because
// the padding is ordinary characters that JSON does not escape.
const padRows = (fillers, tail) => {
  // The first ten rows are the excerpt, kept short so the sample's own size is constant.
  const rows = Array.from({ length: SAMPLE }, (_, i) => ({ slug: `s-${String(i).padStart(4, '0')}`, url: `https://h/${String(i).padStart(4, '0')}`, status: 404, reason: 'HTTP 404' }));
  for (let i = 0; i < fillers; i++) rows.push({ slug: `f${i}`, url: `https://h/f${String(i).padStart(4, '0')}${'p'.repeat(980)}`, status: 404, reason: 'HTTP 404' });
  rows.push({ slug: 'tail', url: `https://h/${'q'.repeat(tail)}`, status: 404, reason: 'HTTP 404' });
  return withDead(rows);
};
const padLen = (fillers, tail) => build(padRows(fillers, tail)).body.length;
// Calibrated ONLY in the region where nothing is reduced, then extrapolated by arithmetic. The
// first attempt measured `padLen` while solving, and above the bound `padLen` returns the REDUCED
// length -- so the solver fed itself a collapsed number and produced a fixture whose real length
// was nothing like the one it named. Measuring the thing you are trying to exceed cannot work.
const PAD_0 = padLen(0, 10);
const PAD_PER_FILLER = padLen(1, 10) - PAD_0;
ok('the padding fixture is calibrated below the bound', PAD_0 < BOUND && padLen(1, 10) < BOUND);
eq('one tail character is one body character', padLen(0, 11) - PAD_0, 1);
ok('a filler row is about a kilobyte', PAD_PER_FILLER > 900 && PAD_PER_FILLER < 1100);
// Linear in the filler count too, across more than one step, since the whole extrapolation rests
// on it. (Filler slugs and URLs are fixed-width to 9,999, so the rows really are equal length.)
eq('ten filler rows cost ten times one', padLen(11, 10) - padLen(1, 10), PAD_PER_FILLER * 10);
const atLength = (target) => {
  let fillers = Math.floor((target - PAD_0) / PAD_PER_FILLER);
  let tail = 10 + (target - PAD_0 - fillers * PAD_PER_FILLER);
  while (tail > 2048) { fillers++; tail -= PAD_PER_FILLER; }
  while (tail < 10) { fillers--; tail += PAD_PER_FILLER; }
  return padRows(fillers, tail);
};

{ // EXACTLY AT THE BOUND, and one character either side. At BOUND and below, nothing is reduced —
  // the sample is intact and the URLs are listed. At BOUND + 1 the FIRST rung fires: the sample is
  // dropped and the URLs survive, because the excerpt is decoration and the list is the basis.
  for (const target of [BOUND - 1, BOUND]) {
    const { summary, body } = build(atLength(target));
    eq(`${target} characters: published as built, to the character`, body.length, target);
    eq(`${target} characters: the sample is NOT dropped`, summary.deadSample.length, SAMPLE);
    eq(`${target} characters: and every URL is listed`, summary.deadUrls.length, summary.counts.dead);
    eq(`${target} characters: nothing is omitted`, summary.deadUrlsOmitted, false);
  }

  { // One character more than the fixture that measured EXACTLY the bound. That ties the two
    // together: the case above proves the unreduced length is BOUND at this padding, so this one
    // is BOUND + 1 unreduced, and whatever comes back here is the first rung's output.
    const { summary, body } = build(atLength(BOUND + 1));
    ok(`${BOUND + 1} characters: the result is brought under the bound`, body.length <= BOUND);
    // THE RUNG. The sample goes and the list stays — this is the assertion that the mutation
    // removing this rung could not survive, and the one that tells `<=` from `<` at the limit.
    eq(`${BOUND + 1} characters: the SAMPLE is dropped`, summary.deadSample, []);
    eq(`${BOUND + 1} characters: and says so`, summary.deadSampleComplete, false);
    eq(`${BOUND + 1} characters: the URLs are kept, all of them`, summary.deadUrls.length, summary.counts.dead);
    eq(`${BOUND + 1} characters: the list is NOT omitted`, summary.deadUrlsOmitted, false);
    // And the list really is the one the report gave, not a shortened one.
    eq(`${BOUND + 1} characters: identity still holds`,
       summary.deadUrls.length + summary.deadUrlsFiltered + summary.deadUrlsDuplicate, summary.counts.dead);
  }
}

{ // THE SECOND RUNG'S OWN BOUNDARY. The first rung has already fired and the no-sample body lands
  // on exactly BOUND, which is where `<=` and `<` differ for the SECOND comparison — the surviving
  // mutation from the last round. With `<=` the URLs are published; with `<` the whole list is
  // thrown away one character early, which is a basis lost to an off-by-one.
  //
  // The sample's cost is measured, not assumed: it is the difference between the length the
  // BOUND + 1 fixture was built to have and the length that actually came back after the sample
  // was dropped.
  const sampleCost = (BOUND + 1) - build(atLength(BOUND + 1)).body.length;
  ok(`the excerpt costs a measurable ${sampleCost} characters`, sampleCost > 0);
  const { summary, body } = build(atLength(BOUND + sampleCost));
  eq('second rung at exactly the bound: the body is exactly BOUND', body.length, BOUND);
  eq('second rung at exactly the bound: the sample is gone', summary.deadSample, []);
  eq('second rung at exactly the bound: and the URLs are PUBLISHED, not thrown away',
     summary.deadUrls.length, summary.counts.dead);
  eq('second rung at exactly the bound: nothing is omitted', summary.deadUrlsOmitted, false);
  // One character further and the list does go, whole.
  const past = build(atLength(BOUND + sampleCost + 1));
  ok(`one character past it: body ${past.body.length} is still under the bound`, past.body.length <= BOUND);
  eq('one character past it: the list is omitted whole', past.summary.deadUrls, []);
  eq('one character past it: and says so', past.summary.deadUrlsOmitted, true);
}

{ // THE SECOND RUNG, isolated: the sample is already gone and the list itself cannot fit. The list
  // goes WHOLE — this is the only rung that may drop it for length, and it must set the same flag a
  // consumer already reads.
  const rows = Array.from({ length: 300 }, (_, i) => ({ slug: `s${i}`, url: `https://h/${String(i).padStart(4, '0')}${'u'.repeat(1800)}`, status: 404, reason: 'HTTP 404' }));
  const { summary, body } = build(withDead(rows));
  ok(`300 URLs of 1,814 characters: body ${body.length} is under the bound`, body.length <= BOUND);
  eq('300 long URLs: the list is omitted whole', summary.deadUrls, []);
  eq('300 long URLs: and says so', summary.deadUrlsOmitted, true);
  eq('300 long URLs: the sample went first', summary.deadSample, []);
  eq('300 long URLs: every row is still counted', summary.counts.dead, 300);
  ok('300 long URLs: the prose blames the length, not the count bound',
     body.includes(`did not fit a ${BOUND}-character body`));
}

{ // THE THIRD COMPARISON'S OWN BOUNDARY: a counts-only body of exactly BOUND. `<=` publishes it;
  // `<` throws it away and publishes nothing at all, which is the worst outcome available here --
  // no basis, for one character. That mutation passed the whole suite, because every boundary
  // fixture so far lands on one of the first two comparisons.
  //
  // Reached the only way it can be: a list too long to fit at the rung above, so the list is
  // dropped, plus a caller-supplied run URL padded until the remaining body is exactly the bound.
  // (The report's own fields cannot do it -- the counts are five numbers and `checkedAt` is a
  // 24-character ISO string or null -- which is why the throw's message blames the caller.)
  const rows = Array.from({ length: 300 }, (_, i) => ({ slug: `s${i}`, url: `https://h/${String(i).padStart(4, '0')}${'u'.repeat(1800)}`, status: 404, reason: 'HTTP 404' }));
  const report = withDead(rows);
  const withRunUrl = (pad) => build(report, { runUrl: `https://run/${'r'.repeat(pad)}` });
  const C0 = withRunUrl(1).body.length;
  eq('the counts-only baseline drops the list', withRunUrl(1).summary.deadUrlsOmitted, true);
  eq('one run-URL character is one body character', withRunUrl(2).body.length - C0, 1);
  const exact = withRunUrl(1 + (BOUND - C0));
  eq('third comparison: a counts-only body of exactly BOUND is PUBLISHED', exact.body.length, BOUND);
  eq('third comparison: with the list omitted', exact.summary.deadUrlsOmitted, true);
  eq('third comparison: and nothing listed', exact.summary.deadUrls, []);
  // One character more and there is nothing left to drop, so it throws rather than publishing a
  // body GitHub would refuse. The message blames the caller-supplied options, which is where the
  // excess actually is.
  let threw = null;
  try { withRunUrl(2 + (BOUND - C0)); } catch (e) { threw = e; }
  ok('third comparison: one character past BOUND throws', threw instanceof MalformedReport);
  ok('third comparison: and blames the caller-supplied options',
     threw instanceof MalformedReport && threw.message.includes('caller-supplied options'));
}

{ // AND WHEN THE LIST WAS ALREADY EMPTY, THERE IS NO THIRD RUNG. With `overCount` true the list is
  // empty at every rung, so the second rung IS the counts-only body; rebuilding it a third time
  // produced a byte-identical body and compared it against the bound again, which cannot return
  // anything the line above did not. That branch is gone, and this records what happens instead:
  // the function throws, correctly, because the excess is entirely caller-supplied.
  const over = withDead(Array.from({ length: URLS + 1 }, (_, i) => ({ slug: `s${i}`, url: `https://h/${i}`, status: 404 })));
  eq('over the count bound, an ordinary run URL publishes', build(over).summary.deadUrlsOmitted, true);
  let threw = null;
  try { build(over, { artifactName: 'n'.repeat(70000) }); } catch (e) { threw = e; }
  ok('over the count bound, an over-long caller option throws rather than looping a rung',
     threw instanceof MalformedReport);
}

{ // THE UNREACHABLE BRANCH, MADE REACHABLE. A counts-only body is a few hundred characters and
  // nothing in it scales with the report, so no report can reach the throw -- which would leave
  // it unexercised and unknown to work. Inflating a caller-supplied field proves it fires rather
  // than publishing a body GitHub will refuse.
  let threw = null;
  try {
    build(synth({ dead: 1 }), { artifactName: 'n'.repeat(70000) });
  } catch (e) { threw = e.message; }
  ok('an over-long template throws', threw !== null);
  // The message must point at the real cause. It used to say "a defect in the template", which sent
  // a reader hunting the wrong thing when a 60,000-character `checkedAt` reached here; now the
  // report's own fields are capped, so the only way in is a caller-supplied option, and it says so
  // with their lengths.
  ok('the message names the bound', threw !== null && threw.includes(String(BOUND)));
  ok('and blames the caller-supplied options, with their sizes',
     threw !== null && threw.includes('caller-supplied options') && threw.includes('artifactName 70000 chars'));
  // The control: the same call with an ordinary artifact name does NOT throw, so the case above
  // is about the length and not about the field existing.
  let fine = true;
  try { build(synth({ dead: 1 }), { artifactName: 'ci-liveness-report' }); } catch { fine = false; }
  ok('an ordinary artifact name does not throw', fine);
}

// ---------- the CLI: the path the workflow actually takes ----------

{ // The workflow does not import this module -- it runs the file and reads what it wrote. So the
  // entry-point guard, the flags and the write are exercised through that door, not around it.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'basis-cli-'));
  const script = path.join(HERE, 'liveness-basis.js');
  const reportPath = path.join(dir, 'ci-liveness.json');
  const outPath = path.join(dir, 'basis.md');
  const report = synth({ dead: 322, inconclusive: 951, okUrls: 900 });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  const run = (args) => {
    try {
      execFileSync(process.execPath, [script, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
      return 0;
    } catch (e) { return e.status ?? -1; }
  };

  eq('cli: exits 0 on a real report', run([
    '--report', reportPath, '--out', outPath,
    '--repo', OPTS.repo, '--run-id', String(OPTS.runId), '--run-url', OPTS.runUrl,
    '--artifact-name', OPTS.artifactName, '--artifact-path', OPTS.artifactPath,
    '--retention-days', String(OPTS.retentionDays),
  ]), 0);
  const written = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : null;
  ok('cli: wrote a body', written !== null);
  eq('cli: and it is byte-identical to the exported function\'s', written, build(report).body);

  // An absent report is not an error: download-artifact is continue-on-error, and the workflow's
  // own guard is what decides to publish nothing and says why. Failing here would replace that
  // warning with a red run.
  const missingOut = path.join(dir, 'none.md');
  eq('cli: an absent report exits 0', run(['--report', path.join(dir, 'nope.json'), '--out', missingOut]), 0);
  ok('cli: and writes no body', !fs.existsSync(missingOut));

  // Unparseable JSON IS an error. A report we cannot read is not evidence that this vantage
  // reached everything, and a zero-count body built from one would be exactly that claim.
  const brokenPath = path.join(dir, 'broken.json');
  fs.writeFileSync(brokenPath, '{"dead": [');
  eq('cli: unparseable json refuses with 2', run(['--report', brokenPath, '--out', path.join(dir, 'b.md')]), 2);
  eq('cli: no --report refuses with 2', run(['--out', path.join(dir, 'c.md')]), 2);
  eq('cli: no --out refuses with 2', run(['--report', reportPath]), 2);

  // A FLAG WHOSE VALUE IS THE NEXT FLAG. `--report --out /dev/stdout` took "--out" as the
  // filename, found no such file, and exited 0 printing "no report at --out" — so a typo in the
  // workflow was indistinguishable by exit code from a deliberately absent artifact, which is the
  // one case that must stay quiet. Every flag goes through the same parser, so every flag is tried.
  const swallow = path.join(dir, 'swallow.md');
  eq('cli: --report swallowing --out refuses with 2', run(['--report', '--out', swallow]), 2);
  ok('cli: and writes no body when it refuses', !fs.existsSync(swallow));
  eq('cli: --out swallowing --report refuses with 2', run(['--out', '--report', reportPath]), 2);
  for (const flag of ['--repo', '--run-id', '--run-url', '--artifact-name', '--artifact-path', '--retention-days', '--vantage']) {
    eq(`cli: ${flag} swallowing the next flag refuses with 2`,
       run(['--report', reportPath, flag, '--out', path.join(dir, 'x.md')]), 2);
  }
  // A trailing flag with nothing after it at all.
  eq('cli: a trailing --report with no value refuses with 2', run(['--out', outPath, '--report']), 2);
  // And the accept control: the same flags WITH values still work, so the rule above is "a value
  // that is a flag" and not "a value that contains a dash".
  eq('cli: ordinary values are still accepted', run([
    '--report', reportPath, '--out', path.join(dir, 'ok.md'),
    '--repo', 'heurekalabsco/heurekaskills', '--run-id', '12345678901',
    '--run-url', 'https://github.com/heurekalabsco/heurekaskills/actions/runs/12345678901',
    '--artifact-name', 'ci-liveness-report', '--artifact-path', 'ci-liveness.json',
    '--retention-days', '7', '--vantage', 'github-actions/ubuntu-latest',
  ]), 0);
  ok('cli: and that run wrote its body', fs.existsSync(path.join(dir, 'ok.md')));

  // A MALFORMED REPORT REFUSES AT THE CLI TOO, with no body written: the audit's reproducer, run
  // through the door the workflow actually uses rather than around it.
  const falseGreen = path.join(dir, 'false-green.json');
  const fgOut = path.join(dir, 'false-green.md');
  fs.writeFileSync(falseGreen, JSON.stringify({ checkedAt: '2026-12-26T12:00:00.000Z', skills: 1, datasets: 1, ok: false, dead: { slug: 'a', url: 'https://h/x' } }));
  eq('cli: a malformed dead refuses with 2', run(['--report', falseGreen, '--out', fgOut]), 2);
  ok('cli: and publishes nothing rather than a clean basis', !fs.existsSync(fgOut));
  fs.rmSync(dir, { recursive: true, force: true });
}

// ---------- the publishing step itself, as the workflow actually spells it ----------
//
// This block runs the REAL `script:` text out of dataset-liveness.yml, with `require`, `github`,
// `context` and `core` stubbed, so no file is touched and no API is called. It is here because the
// ordering guard below lives in YAML, and a guard nobody has watched fire is not known to work —
// the lesson this workflow's own comments keep recording. Copying its logic into the suite instead
// would be two definitions of one decision, which is the drift this PR exists to remove.
{
  const wf = yaml.load(fs.readFileSync(path.join(HERE, '..', '.github', 'workflows', 'dataset-liveness.yml'), 'utf8'));
  const steps = wf.jobs['publish-report'].steps.filter((s) => (s.uses || '').startsWith('actions/github-script'));
  eq('publish-report has exactly one github-script step', steps.length, 1);
  const script = steps[0].with.script;

  // THE GUARD BELOW IS CHECK-THEN-ACT and cannot close the race on its own: two overlapping runs
  // both read the same older body and the last writer wins. Measured with two stubbed copies of
  // this step — both read 00:00, 12:00 wrote first, 06:00 wrote second, final body 06:00. The
  // concurrency group is the other half, and it is asserted here because a missing one is
  // invisible: every test below still passes without it.
  const conc = wf.jobs['publish-report'].concurrency;
  ok('publish-report serialises its writes with a concurrency group', conc && typeof conc.group === 'string' && conc.group.length > 0);
  // Not cancelling: a cancelled run publishes no basis at all, and the point is to queue the
  // second write behind the first rather than drop it.
  eq('and does not cancel the run it queues behind', conc && conc['cancel-in-progress'], false);

  const JSON_BLOCK = (stamp) => '```json\n' + JSON.stringify({ checkedAt: stamp, counts: { dead: 0 } }, null, 2) + '\n```';
  const runStep = async ({ reportExists = true, newStamp = '2026-12-26T12:00:00.000Z', issues = [] }) => {
    const calls = { update: [], create: [], warnings: [], infos: [] };
    const fakeFs = {
      existsSync: (p) => (p === '/tmp/report/ci-liveness.json' ? reportExists : true),
      readFileSync: (p) => {
        if (p === '/tmp/basis.md') return `<!-- ci-liveness v2 -->\n${JSON_BLOCK(newStamp)}`;
        throw new Error(`unexpected read of ${p}`);
      },
    };
    const github = {
      rest: {
        issues: {
          listForRepo: async () => ({ data: issues }),
          update: async (a) => { calls.update.push(a); },
          create: async (a) => { calls.create.push(a); },
        },
      },
    };
    const core = {
      warning: (m) => calls.warnings.push(m),
      info: (m) => calls.infos.push(m),
      error: (m) => calls.warnings.push(m),
    };
    const req = (m) => { if (m === 'fs') return fakeFs; throw new Error(`unexpected require(${m})`); };
    // eslint-disable-next-line no-new-func
    const fn = new Function('github', 'context', 'core', 'require', `return (async () => {\n${script}\n})()`);
    await fn(github, { repo: { owner: 'heurekalabsco', repo: 'heurekaskills' }, runId: 1, serverUrl: 'https://github.com' }, core, req);
    return calls;
  };

  // No artifact: publish nothing, say why, touch no issue. Deliberate and documented — a reader of
  // the issue cannot tell a stale body from a current one, which is recorded in the PR body.
  let c = await runStep({ reportExists: false });
  eq('step: no artifact -> no issue written', [c.update.length, c.create.length], [0, 0]);
  ok('step: no artifact -> warns, naming the reason', c.warnings.some((w) => w.includes('no report artifact')));

  // No existing issue: create it.
  c = await runStep({ issues: [] });
  eq('step: no existing issue -> creates one', c.create.length, 1);
  ok('step: and labels it so the next run finds it', c.create[0].labels.includes('ci-liveness-report'));

  // An OLDER published basis is replaced. This is the ordinary path and it must not be blocked by
  // the guard below — that is the accept direction, and the guard is new.
  c = await runStep({ newStamp: '2026-12-26T12:00:00.000Z', issues: [{ number: 282, body: `x\n${JSON_BLOCK('2026-12-26T06:00:00.000Z')}` }] });
  eq('step: an older basis is replaced', c.update.length, 1);
  eq('step: and the right issue', c.update[0].issue_number, 282);

  // A NEWER published basis is LEFT ALONE. Scheduled runs have measurably fired five to seven
  // hours late here, so four a day on a delayed queue can finish out of order; without this the
  // later writer wins and the basis says a dataset was reachable hours after a newer run found it
  // dead.
  c = await runStep({ newStamp: '2026-12-26T06:00:00.000Z', issues: [{ number: 282, body: `x\n${JSON_BLOCK('2026-12-26T12:00:00.000Z')}` }] });
  eq('step: a newer basis is not replaced', c.update.length, 0);
  ok('step: and the warning names both timestamps',
     c.warnings.some((w) => w.includes('2026-12-26T12:00:00.000Z') && w.includes('2026-12-26T06:00:00.000Z')));

  // The same instant is not older, so it is replaced — a re-run of one report must not be refused.
  c = await runStep({ newStamp: '2026-12-26T12:00:00.000Z', issues: [{ number: 282, body: `x\n${JSON_BLOCK('2026-12-26T12:00:00.000Z')}` }] });
  eq('step: an equal timestamp is replaced', c.update.length, 1);

  // An unreadable existing basis is not worth protecting, by any of the three ways it can be
  // unreadable. Each is asserted, because "we fall back to replacing" is only true if every path
  // reaches the fallback.
  for (const [what, existingBody] of [
    ['no json block at all', 'hand-edited by somebody'],
    ['an unparseable json block', '```json\n{not json\n```'],
    ['a json block with no checkedAt', '```json\n{"counts": {"dead": 0}}\n```'],
    ['a json block whose checkedAt is not a date', '```json\n{"checkedAt": "soon"}\n```'],
    ['an empty body', ''],
  ]) {
    c = await runStep({ issues: [{ number: 282, body: existingBody }] });
    eq(`step: ${what} is replaced`, c.update.length, 1);
  }

  // And the other direction: a NEW body whose stamp we cannot read is still published, because it
  // is this run's and refusing would leave the older one standing.
  c = await runStep({ newStamp: 'not a date', issues: [{ number: 282, body: `x\n${JSON_BLOCK('2026-12-26T12:00:00.000Z')}` }] });
  eq('step: an unreadable new stamp still publishes', c.update.length, 1);
}

console.log(failed === 0 ? `basis self-test: all ${checked} cases ok` : `basis self-test: ${failed} of ${checked} FAILED`);
process.exit(failed === 0 ? 0 : 1);
