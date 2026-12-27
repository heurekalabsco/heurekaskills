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
import { basisSummary, BODY_MAX, SAMPLE_MAX, FIELD_MAX, MAX_DEAD_URLS, HTTPS_URL } from './liveness-basis.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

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
  const { summary } = build({ ...synth({ dead: 1 }), dead: [{ slug: 'ena', url, status: 404, reason: 'HTTP 404' }] });
  eq('long url: carried whole, not cut', summary.deadSample[0]?.url, url);
}

{ // A ROW WITH NO `via` AND NO `status`. Most dead rows have neither. The fields are still named,
  // because a named field with no value tells a reader more than a missing key.
  const { summary } = build({ ...synth({}), dead: [{ slug: 'a', url: 'https://h/x', reason: 'not a valid URL: https://[' }] });
  eq('absent status reads null, absent via reads empty', [summary.deadSample[0]?.status, summary.deadSample[0]?.via], [null, '']);
  eq('and the reason survives', summary.deadSample[0]?.reason, 'not a valid URL: https://[');
}

{ // `value` STANDS IN FOR `url`. unprobed-style rows carry `value`; the notify step reads
  // `f.url || f.value` and this reads the same field, so a malformed declaration still names
  // itself in the excerpt rather than appearing as an empty string.
  const { summary } = build({ ...synth({}), dead: [{ slug: 'a', value: '(frontmatter)', reason: 'frontmatter is not valid YAML' }] });
  eq('value stands in for url', summary.deadSample[0]?.url, '(frontmatter)');
}

{ // A REPORT MISSING FIELDS. A report that lost `dead` or `okUrls` still has to publish: the
  // alternative is no basis at all for that run. Counts read 0 and nothing throws.
  const { summary, body } = build({ checkedAt: '2026-12-26T12:00:00.000Z', skills: 243, datasets: 972 });
  eq('missing arrays: counts all read 0', summary.counts, { dead: 0, inconclusive: 0, recovered: 0, unprobed: 0, okUrls: 0 });
  eq('missing arrays: sample is empty', summary.deadSample, []);
  // Nothing was dropped, so the excerpt does hold every dead row it was given -- the same reading
  // as `counts.dead: 0`, and the same caveat: zero here can mean the field was lost.
  eq('missing arrays: sample is complete', summary.deadSampleComplete, true);
  ok('missing arrays: the json block still parses', jsonBlock(body) !== null);
}

{ // A MALFORMED FIELD, not just an absent one. `|| []` defends against null and undefined but not
  // against a wrong type, and corroborate.js has already been bitten by exactly that.
  for (const bad of [null, {}, 'dead', 42, true]) {
    const { summary } = build({ ...synth({}), dead: bad, okUrls: bad });
    eq(`dead: ${JSON.stringify(bad)} reads as 0, not a throw`, [summary.counts.dead, summary.counts.okUrls], [0, 0]);
  }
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
    const { summary } = build({ ...synth({}), dead: [{ slug: 'a', url, status: 404, reason: 'HTTP 404' }] });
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
  eq('400 dead: counted', at.summary.counts.dead, 400);
  ok(`400 dead: body ${at.body.length} is under the bound`, at.body.length <= BOUND);
  ok('400 dead: the human line says the list is complete', at.body.includes('carries all 400 dead URL(s)'));

  const over = build(synth({ dead: URLS + 1, inconclusive: 951, okUrls: 900 }));
  eq('401 dead: the list is omitted whole', over.summary.deadUrls, []);
  eq('401 dead: and says so', over.summary.deadUrlsOmitted, true);
  eq('401 dead: the count is still exact', over.summary.counts.dead, 401);
  ok(`401 dead: body ${over.body.length} is under the bound`, over.body.length <= BOUND);
  ok('401 dead: the human line names the omission and the bound',
     over.body.includes('`deadUrls` is omitted') && over.body.includes('401 dead exceeds the 400-URL bound'));
  ok('401 dead: and says a partial list is never published', over.body.includes('A partial list is never published'));
}

{ // EVERY DECLARED URL DEAD, AT MAXIMUM LENGTH: 954 rows of 216 characters. The total registry
  // outage. Omitted, bounded, no crash.
  const dead = Array.from({ length: 954 }, (_, i) => ({ slug: `s-${i}`, url: `https://h/${String(i).padStart(6, '0')}${'u'.repeat(200)}`, status: 404, reason: 'HTTP 404' }));
  eq('954 fixture urls are 216 characters', [...new Set(dead.map((d) => d.url.length))], [216]);
  const { summary, body } = build({ ...synth({}), dead });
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
  const { summary, body } = build({ ...synth({}), dead });
  ok(`400 long urls: body ${body.length} is under the bound`, body.length <= BOUND);
  eq('400 long urls: the list is omitted whole, never cut', summary.deadUrls, []);
  eq('400 long urls: and says so', summary.deadUrlsOmitted, true);
  eq('400 long urls: counted in full', summary.counts.dead, 400);
  ok('400 long urls: the human line names the length, not the count bound',
     body.includes('did not fit a 60000-character body'));
}

{ // A ROW WITH NO `url`, AND ONE THAT IS NOT `https://`. `deadUrls` reads `url` only and applies
  // the consumer's own regex, so neither reaches the list — and both are still counted. Reading
  // `url` alone rather than `url ?? value` is the faithful choice twice over: in check-datasets.js
  // a `dead` row always carries `url` while `value` belongs to `unprobed` (a declaration that could
  // not be made into a URL at all, so there is nothing to re-probe), and the nightshift reads
  // `d.url` alone — a list built from `value` would offer it addresses it drops on arrival.
  const dead = [
    { slug: 'ok', url: 'https://h/live', status: 404, reason: 'HTTP 404' },
    { slug: 'novalue', value: '(frontmatter)', reason: 'frontmatter is not valid YAML' },
    { slug: 'httpsinvalue', value: 'https://h/in-value', reason: 'not probed' },
    { slug: 'plainhttp', url: 'http://h/insecure', status: 404, reason: 'HTTP 404' },
    { slug: 'spaces', url: 'https://h/with space', status: 404, reason: 'HTTP 404' },
    { slug: 'notaurl', url: 'ftp://h/x', status: 404, reason: 'HTTP 404' },
    { slug: 'empty', url: '', status: 404, reason: 'HTTP 404' },
    { slug: 'nonstring', url: 42, status: 404, reason: 'HTTP 404' },
  ];
  const { summary, body } = build({ ...synth({}), dead });
  eq('only the re-probable https URL is listed', summary.deadUrls, ['https://h/live']);
  eq('the excluded rows are still counted', summary.counts.dead, 8);
  eq('a filtered list is not an omitted one', summary.deadUrlsOmitted, false);
  ok('and the human line says the list is shorter than the count',
     body.includes('carries 1 of the 8 dead row(s)') && body.includes('declare no `https://` URL to re-probe'));
  // The display excerpt DOES show `value`, because a reader needs to see which declaration broke —
  // the two fields answer different questions and are allowed to differ.
  eq('the excerpt still names a value-only row', summary.deadSample[1]?.url, '(frontmatter)');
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
  const { summary, body } = build({ ...synth({}), dead: [{ slug: 'a', value: '(frontmatter)', reason: 'bad yaml' }] });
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

// ---------- (B) v2, and no top-level `dead` ----------

{ // THE MARKER. The nightshift requires `<!-- ci-liveness v1` and reads `dead[]`; v2 fails that
  // check and routes it down its loud fallback instead of recording "nothing died tonight".
  const { body } = build(synth({ dead: 5 }));
  ok('the body begins with the v2 marker', body.startsWith('<!-- ci-liveness v2'));
  ok('and not with v1', !body.startsWith('<!-- ci-liveness v1'));
}

{ // NO TOP-LEVEL `dead`. The second safety net: corroborate.js `load()` dies on a report with no
  // `dead[]`, so a consumer that skipped the marker check and fed this body in as `--theirs` gets
  // a refusal rather than a silent all-clear. A rename that satisfied `Array.isArray(report.dead)`
  // would throw that away.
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
}

{ // AN ABSURD REPORT: 5,000 dead rows, each url 2,000 characters. No crash, no overflow, and the
  // per-field cap is what holds it -- asserted directly, because the body length alone passes
  // here even with the cap removed.
  const dead = Array.from({ length: 5000 }, (_, i) => ({ slug: `s-${i}`, url: `https://h/${'q'.repeat(1990)}`, status: 404, reason: 'HTTP 404' }));
  const { summary, body } = build({ ...synth({}), dead });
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
  const { summary, body } = build({ ...synth({}), dead: [{ slug: 'a', url: 'https://h/x', status: 500, reason }] });
  ok(`56k reason: body ${body.length} is under the bound`, body.length <= BOUND);
  eq('56k reason: the field is capped', summary.deadSample[0]?.reason.length, FIELD);
  eq('56k reason: and keeps its front, not a hash or a placeholder', summary.deadSample[0]?.reason.slice(0, 15), 'upstream said: ');
  eq('56k reason: the row is still counted', summary.counts.dead, 1);
  ok('56k reason: the json block still parses', jsonBlock(body) !== null);
}

{ // A HOSTILE `status`. It is a number from `fetch` in every real report, so a string there is
  // either a hand-edited report or a bug -- either way it is capped like any other text and
  // cannot close the fence.
  const { summary } = build({ ...synth({}), dead: [{ slug: 'a', url: 'https://h/x', status: `${T}json\n${'y'.repeat(5000)}`, reason: 'HTTP 500' }] });
  eq('hostile status: capped', summary.deadSample[0]?.status.length, FIELD);
  ok('hostile status: no backtick survives', !summary.deadSample[0]?.status.includes('`'));
  ok('hostile status: no newline survives', !/[\r\n]/.test(summary.deadSample[0]?.status));
}

{ // A URL CARRYING A BACKTICK RUN, A NEWLINE AND A FENCE. Every field here can come from a
  // dataset host. Nothing in it may close the ```json block, start a line of its own, or render.
  const url = `https://h/\n${T}\nx\r\n${'`'.repeat(40)}end`;
  const { summary, body } = build({ ...synth({}), dead: [{ slug: `a${T}b`, url, status: 404, reason: `${T}\nreason` }] });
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
  // The SUMMARY field keeps what the report said, byte for byte: a consumer that cannot parse it
  // as a date should see the unparseable thing, not a laundered version of it.
  eq('hostile checkedAt: the summary field is unaltered', summary.checkedAt, forged);
}

{ // A CUT THROUGH AN ASTRAL CHARACTER. Capping by character can split a surrogate pair and leave
  // a lone surrogate; `JSON.stringify` escapes it, so the block must still parse.
  const url = `https://h/${'a'.repeat(FIELD - 11)}\u{1F9EC}`;
  const { summary, body } = build({ ...synth({}), dead: [{ slug: 'a', url, status: 404, reason: 'HTTP 404' }] });
  eq('astral cut: the field is capped', summary.deadSample[0]?.url.length, FIELD);
  ok('astral cut: the json block still parses', jsonBlock(body) !== null);
  eq('astral cut: and round-trips', jsonBlock(body)?.deadSample?.[0]?.url, summary.deadSample[0]?.url);
}

{ // CONTROL CHARACTERS, where the caps hold and the body still does not fit. `JSON.stringify`
  // expands one NUL to six characters, so ten rows of four capped fields is ~72,000 -- over the
  // bound with every cap intact. The excerpt is then dropped WHOLE, which is the designed
  // outcome: a correct body with no excerpt, never a body with half a url in it.
  const dead = Array.from({ length: 10 }, (_, i) => ({ slug: '\u0000'.repeat(400), url: '\u0000'.repeat(400), status: 404, reason: '\u0000'.repeat(400), via: '\u0000'.repeat(400) }));
  const { summary, body } = build({ ...synth({}), dead });
  ok(`control chars: body ${body.length} is under the bound`, body.length <= BOUND);
  eq('control chars: the excerpt is dropped whole', summary.deadSample, []);
  eq('control chars: and says so', summary.deadSampleComplete, false);
  eq('control chars: the rows are still counted', summary.counts.dead, 10);
  ok('control chars: the json block still parses', jsonBlock(body) !== null);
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
  ok('and the message names the bound and calls it a template defect', threw !== null && threw.includes(String(BOUND)) && threw.includes('template'));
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
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(failed === 0 ? `basis self-test: all ${checked} cases ok` : `basis self-test: ${failed} of ${checked} FAILED`);
process.exit(failed === 0 ? 0 : 1);
