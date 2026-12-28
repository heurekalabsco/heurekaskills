#!/usr/bin/env node
// The cross-vantage comparison basis: what the liveness issue body carries, and what it does not.
//
// THE FULL ROWS ARE THE ARTIFACT. The issue body carries counts, a pointer to the artifact, and
// one actionable list — `deadUrls`, in full or not at all. Never "the rows when they fit": that
// distinction is the whole point of this file, so it is written down here rather than left to the
// workflow.
//
// WHY THE BODY STILL CARRIES A LIST AT ALL, when the rows moved out. The only consumer is
// anonymous. The nightshift routine holds no GitHub credential — it reaches GitHub solely through
// two scoped heureka-chat endpoints, neither of which touches artifacts — and it reads the issue
// without auth because this repository is public. Measured against the API: listing an artifact
// anonymously answers 200, DOWNLOADING one answers 401. So an artifact-only basis is no basis for
// the consumer that exists, and the marker bump below would have made the routine's loud fallback
// permanent rather than a single night.
//
// AND WHY THE BODY CAN NEVER BE THE COMPLETE BASIS. Also measured, over the 238 skills: 954
// declared https URLs, mean 82.9 characters, longest 216. Every one of them dead, as a bare
// `JSON.stringify(urls)` — no slugs, no statuses, no reasons, nothing else in the body at all —
// is 81,911 characters, over GitHub's 65,536 on its own. No field trimming fixes that. The issue
// body is provably insufficient as a complete basis in its most compact useful form, so the
// complete basis has to live somewhere else, and the body's job is to carry as much of it as a
// bound allows and to say loudly when it cannot.
//
// A GitHub issue body is refused over 65,536 characters. Measured against the real registry of
// 972 declared URLs, with `JSON.stringify(x, null, 2)` as the body uses:
//
//   dead         322 rows ->  66,122 characters  (over the cap on its own, with nothing else)
//   inconclusive 951 rows -> 152,660 characters
//   recovered    104 rows ->  73,555 characters  (reduced to a count in #691, after it landed)
//   okUrls       900 URLs ->  ~75,000 characters  (does not fit at any count that matters)
//
// Today those lists are short -- #282's body is 9,679 characters with 4 dead and 52 inconclusive,
// and those 52 inconclusive rows are already 6,708 characters of it. So the overflow is LATENT:
// it arrives on the one night a great many datasets fail at once, which is the night the basis
// matters most. Four things went wrong with embedding the rows:
//
//   (a) over the cap, the update is REJECTED outright and the basis does not change at all --
//       the previous run's body stays up and reads as current;
//   (b) a shrink/cap loop keeps the FRONT of the list, which is built in skills-directory order,
//       so the same entries are dropped on EVERY run. Over five runs with 300 dead URLs the same
//       ~240 were kept and the other ~60 never appeared once. That is permanent silencing, not a
//       one-run delay;
//   (c) `okUrls` cannot fit at any useful size -- 900 URLs at the measured mean of 82.9 characters
//       is ~75,000 on its own -- so the body has never carried it and never can. corroborate.js
//       computes `theirCoverageKnown = Array.isArray(theirs.okUrls)`, which is therefore always
//       false against the published body. That does not change a verdict -- `confirmed` turns on
//       `theirDead.get(url)` alone, and with `datasets` > 0 the same `downgraded` branch is taken
//       either way -- but it does mean the corroborator can never say "they reached this URL"
//       when a human asks which network to distrust, and its disagreement notes read "unknown"
//       where they could name what the other side saw. Coverage is available off the artifact,
//       where it reads `theirCoverageKnown: true`;
//   (d) a per-field cap corrupts row identity: a url cut to N characters is written truncated and
//       can never be matched against the live finding it came from (#686).
//
// So: counts and one bounded list here, the full rows in the artifact. `deadSample` is a capped
// excerpt for a human reading the issue and is never a basis for anything; `deadUrls` is the basis
// the anonymous consumer gets, complete or absent, never partial. The consequence to keep in mind
// when editing this file is (e): every new field added to the body re-opens the problem, which is
// how #691 hit it through `recovered`. A count is the default; a list is the exception that needs
// an argument, a bound, and an all-or-nothing rule.
//
// The summary deliberately has NO top-level `dead` key, and the sample is named `deadSample`.
// Two consumers depend on that:
//   - the nightshift routine requires the body to begin `<!-- ci-liveness v1` and reads `dead[]`
//     from it. Bumping the marker to v2 fails its provenance check, which routes it down its
//     documented loud fallback ("you have no corroborator ... record no dataset as dead tonight,
//     and say why in the run log") instead of reading `dead || []` as an empty list and recording
//     "nothing died tonight";
//   - corroborate.js decides which of the two bases it was handed from what this body DECLARES —
//     `rows.complete: false` with `rows.artifact` naming where the rows are, which the summary
//     below writes on every run and in every branch, and which a check-datasets.js report does not
//     carry at all. A body that declares that and then carries a `dead[]` is refused outright as
//     ambiguous provenance, so a rename to `dead` would not reach the v1 path: it would take the
//     corroborator out of service until the consumer was updated, which is loud and is not a wrong
//     verdict. (That dispatch used to key on which KEY IS AN ARRAY, which made it its own bypass:
//     adding `dead: []` to the published body selected the v1 path and skipped every check the v2
//     path applies. #725 round 3.)
//
//     Strip the declaration AND the list as well, and only then does the CAPPED EXCERPT become the
//     basis — ten rows at most, taken from the front of a list built in skills-directory order.
//     That is how much has to be removed, and it is the measure of what the declaration is worth.
//     Measured on real input, in corroborate-selftest.sh under "renaming the sample", three things
//     follow, and the first two are worse than the summary this comment used to give ("every death
//     downgraded"):
//       * where the sample holds every dead row, as on the live #282 body's three, the rename
//         CONFIRMS all three and quotes `status: 404` and `reason: "HTTP 404"` from the excerpt —
//         a per-row measurement published for human eyes becomes a quoted verdict;
//       * where the sample spans three unrelated hosts on one status, the blanket-failure guard
//         reads the excerpt's hosts and REFUSES the whole night, exit 2, off ten chosen rows;
//       * only past the cap is the downgrade claim true: with twelve dead and the other vantage
//         finding the eleventh, that death is downgraded as "two networks disagree" — off a body
//         that never claimed to carry rows, to the same entries on every run.
//     Reading this body as the basis it is, it refuses outright when `deadUrlsOmitted` says
//     no list was published for that run, checks the completeness identity this file publishes in
//     `rows.note`, bounds the list by MAX_DEAD_URLS and BODY_MAX below — a list over either is one
//     this file never emitted — and records null rather than a status for rows this body does not
//     carry. That is the second safety net now; it used to be a flat refusal of this whole shape,
//     which was safe and also meant no dataset could be adjudicated dead at all against the only
//     basis the anonymous consumer can read.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fullReportFault, isUrlSentinel } from './lib.js';

// A margin under GitHub's 65,536. The counts-only body is a few hundred characters, so the gap
// is not there to be used -- it is there so a future field cannot creep up on the real cap.
export const BODY_MAX = 60000;
// How many dead URLs the body will carry. This is a POLICY bound, not a byte bound: above it a
// per-URL verdict is worthless anyway. 400 of the registry's 954 declared URLs failing at once is
// an infrastructure event -- one network, one CDN, one bad morning -- not 400 registry defects,
// and re-probing 400 URLs to confirm a network outage tells nobody anything. So the list is
// omitted WHOLE and the omission is stated, rather than published in part.
//
// It does not bound the bytes, and that is worth being explicit about because the number looks as
// if it should. Measured over the 238 skills: 954 declared https URLs, mean 82.9 characters,
// longest 216. A string in a pretty-printed array nested one level inside the summary costs
// len + 8 (indent, two quotes, comma, newline), so 400 URLs is ~40,000 characters at the mean and
// ~93,000 at the longest -- and the largest count that fits at maximum length is 250. 250 was the
// alternative, and it was rejected: it would refuse a perfectly publishable list on a night with
// 251 ordinary-length URLs dead (~26,000 characters), which is exactly a night the list is wanted.
// The bytes are held instead by the same all-or-nothing omission, one rung further down the
// reduction below, so both routes set the same flag and neither ever publishes half a list.
export const MAX_DEAD_URLS = 400;
// The one shape the body carries for re-probing. This is the regex the nightshift already applies
// to the list it reads, copied rather than paraphrased: if the two differed, a URL this body
// offered would be silently dropped at the far end, or one it rejected would be probed anyway.
export const HTTPS_URL = /^https:\/\/\S+$/;
// A lone surrogate is not transportable. It passes the declaration check and the shared regex, but
// the consumer reaches this list as UTF-8 text, and UTF-8 serialisation replaces an unpaired
// surrogate with U+FFFD -- so `--only-urls` then matches the declaration by exact string against a
// URL that is no longer the same string, and selects nothing. Publishing it would balance the
// accounting while handing over an address that cannot be probed, which is the one thing
// `deadUrlsFiltered` exists to make visible. A valid surrogate PAIR is fine and is listed: the
// first alternative matches a high surrogate with no low after it, the second a low with no high
// before it. No declaration in the registry contains one today (0 of 954).
export const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
// How many dead rows a human gets in the body. Ten, because this is an excerpt and not a list:
// a reader who needs the list needs the artifact, and a bigger number here would only make the
// excerpt look like one.
export const SAMPLE_MAX = 10;
// Per field, in characters. Same value and same expression as the `notify` job's `clean()`, which
// faces the same hostile input from the same report.
export const FIELD_MAX = 300;

// The longest line `check-datasets.js --only-urls` will accept, and the most lines. They are
// repeated here, not imported, because that file is a script: importing it runs a 972-URL sweep.
// basis-selftest.js reads both numbers back out of its source and asserts they still agree, so a
// change there fails here rather than drifting quietly.
//
// The limit matters because the consumer applies it to the WHOLE FILE: one over-long line and
// `--only-urls` exits 2 before probing anything, discarding every other URL in the list. So a URL
// this body cannot offer safely is not offered at all.
export const MAX_URL_CHARS = 2048;
export const MAX_URL_LINES = 5000;

// The arrays whose type says whether this is a check-datasets.js report at all, and — because
// `counts` is built from this same list below — every array this file ever counts. Same list, and
// the same reading, as corroborate.js `load()`: `|| []` defends against null and undefined but NOT
// against a wrong type, so a wrong type has to be refused rather than guessed at.
//
// One list, used for both jobs, deliberately. They were two: a `TYPED_ARRAYS` to validate and a
// hand-written `counts` object. Two lists that must agree is a field added to one and not the
// other, and the field that slips through is then counted WITHOUT its type ever being checked —
// which is the same false-green shape as F2, arriving by a different route.
const TYPED_ARRAYS = ['dead', 'inconclusive', 'recovered', 'unprobed', 'okUrls'];

// Absent reads as 0 — an older report with no `recovered` field is a report with no recoveries,
// not a malformed one. Anything else present is already an array: `refuseMalformed` rejects every
// other type for every field in TYPED_ARRAYS, and TYPED_ARRAYS is what `counts` is built from, so
// there is no third case to defend against. An `Array.isArray(v) ? ... : 0` here would be a branch
// no input can reach and no test can distinguish, which is worse than no branch at all: it reads
// as protection while protecting nothing.
const count = (v) => (v === undefined ? 0 : v.length);

/** Thrown when the report cannot be summarised. The caller publishes nothing and goes red. */
export class MalformedReport extends Error {}

// WHY THIS REFUSES RATHER THAN COUNTING ZERO. An earlier version of this file read a malformed or
// absent `dead` as "0 dead" and published the healthy-run body for it: zero counts,
// `deadUrlsOmitted: false`, and the prose "nothing answered as dead at this vantage — which is
// itself the evidence that downgrades the other vantage's dead result". That is a FALSE GREEN, and
// it is worse than the overflow this file exists to fix: the overflow published something wrong,
// this published something reassuring. A basis that cannot be built is not a basis that says
// everything is fine.
// Name a value's TYPE, never its content. A refusal diagnostic that serialises what it was given
// is a diagnostic that can fail on what it was given: `JSON.stringify` on a deeply nested array
// threw a RangeError here, which escaped as exit 1 — the code that means "a dataset is dead" in
// these workflows, and the precise confusion exit 2 exists to avoid. A message about a malformed
// report must not itself depend on the report being well formed.
const describe = (v) => (Array.isArray(v) ? `an array of ${v.length}` : v === null ? 'null' : `a ${typeof v}`);

function refuseMalformed(r) {
  for (const field of TYPED_ARRAYS) {
    if (r[field] !== undefined && !Array.isArray(r[field])) {
      throw new MalformedReport(
        `report has a ${field} that is not an array (got ${describe(r[field])})`
        + ' — refusing rather than guessing at a malformed report',
      );
    }
  }
  // EVERY RULE THE CORROBORATOR HOLDS A FULL REPORT TO, checked by the SAME function (fullReportFault
  // in lib.js). A report the corroborator refuses as the run artifact must not reach it, through this
  // publisher, as a basis it believes: `okRequests: {}`, and then a dead row whose `reason` was an
  // object, were each refused (exit 2) as the artifact and, published, confirmed a death (exit 1)
  // — audit of #736, rounds 2 and 3. This publisher used to count such rows as filtered and publish;
  // a report malformed enough that the corroborator refuses it is not one to publish anything from.
  const fault = fullReportFault(r);
  if (fault) throw new MalformedReport(`report ${fault}`);
  // `ok` MUST be a boolean or absent. Everything the body says about a healthy run rests on it —
  // "nothing answered as dead at this vantage" is printed on its word — and the two checks below
  // compare against the boolean, so any other type slips past both. `ok: "false"`, a string, read
  // as neither true nor false and published the healthy prose with `ok: null`: finding 2 again
  // through a new door, in the reassuring direction. A field this load-bearing is not a field to
  // coerce.
  if (r.ok !== undefined && typeof r.ok !== 'boolean') {
    throw new MalformedReport(
      `report has an ok that is not a boolean (got ${describe(r.ok)})`
      + ' — refusing rather than reading it as neither true nor false',
    );
  }
  // `dead` absent. check-datasets.js always emits it, so absence means the report was edited,
  // truncated, or built by something else. It is the genuine healthy case ONLY when the report
  // also says so: `ok: true` is the probe's own statement that nothing failed.
  if (r.dead === undefined && r.ok !== true) {
    throw new MalformedReport(
      `report has no dead[] and does not say ok: true (ok is ${r.ok === undefined ? 'absent' : describe(r.ok)})`
      + ' — refusing rather than publishing "nothing answered as dead" for a report that never said so',
    );
  }
  // And the consistency check that catches the subtler shape: a report that declares failure while
  // carrying nothing that failed. In check-datasets.js `ok === failed === 0` where
  // `failed = dead.length + unprobed.length`, so `ok: false` with neither is self-contradictory —
  // the shape left behind when a field is dropped between the probe and here.
  const failed = count(r.dead) + count(r.unprobed);
  if (r.ok === false && failed === 0) {
    throw new MalformedReport(
      'report says ok: false but carries no dead and no unprobed entries'
      + ' — refusing rather than publishing a clean basis for a run that reported a failure',
    );
  }
}

// A TIMESTAMP IS PARSED, NOT TRUNCATED. This was capped like any other display field, and a
// 305-character value whose invalid suffix fell beyond the 300-character cap then became a date:
// `Date.parse` rejected the original and accepted the stored prefix as a day in 2030, and the
// publishing step's ordering guard believed it and skipped a valid 2026 update. A truncated date is
// not a shorter date, it is a different one.
//
// So: parse first, and store either a canonical ISO string derived from that parse or null. Never a
// prefix of something unparseable. The probe's own `new Date().toISOString()` round-trips
// byte-identically, which is the only input that actually occurs.
const isoOrNull = (v) => {
  if (typeof v !== 'string') return null;
  const t = Date.parse(v);
  if (!Number.isFinite(t)) return null;
  try {
    return new Date(t).toISOString();
  } catch {
    // Date.parse can yield a finite number outside the range toISOString accepts.
    return null;
  }
};

// Every field below can come from a dataset host: `reason` quotes an upstream Content-Type and a
// url is contributor-declared. Backtick runs are flattened so no field can close the ```json
// fence, newlines are flattened so no field can start a line of its own, and each field is capped.
//
// `String(v)` is not safe on arbitrary JSON: `{"toString": null}` parses fine and then throws
// `TypeError: Cannot convert object to primitive value`, which took the builder down with an
// uncaught stack. A field that cannot be turned into text is named as such rather than crashing
// the publish — the row is still counted, and the artifact still holds it verbatim.
const text = (v) => {
  try {
    return String(v ?? '');
  } catch {
    return '[unstringifiable value]';
  }
};
const cleanField = (v) => text(v).replace(/`+/g, "'").replace(/[\r\n]+/g, ' ').slice(0, FIELD_MAX);
// A status is a number from `fetch`, and a number is worth keeping as one. Anything else is
// treated as the hostile string it would be; absent reads as null rather than vanishing, because
// a named field with no value says more than a missing key.
const cleanStatus = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : (v == null ? null : cleanField(v)));
const numOrNull = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/**
 * Build the issue body and the summary object embedded in it.
 *
 * @param {object} report  a check-datasets.js --json report, or anything shaped like one
 * @returns {{ summary: object, body: string }}
 */
export function basisSummary(report, opts = {}) {
  const r = report && typeof report === 'object' ? report : {};
  const {
    repo = null,
    runId = null,
    runUrl = null,
    artifactName = 'ci-liveness-report',
    artifactPath = 'ci-liveness.json',
    retentionDays = null,
    vantage = 'github-actions/ubuntu-latest',
  } = opts;

  // FIRST, before anything is counted or rendered: is this a report at all? A summary built from
  // a malformed one reads as a clean run, which is the one output this whole system exists to
  // prevent. See refuseMalformed above.
  refuseMalformed(r);

  // Built from TYPED_ARRAYS, so every counted field is a field whose type was checked above and
  // vice versa. Adding a field to the list gives it a count and a type check together.
  const counts = Object.fromEntries(TYPED_ARRAYS.map((f) => [f, count(r[f])]));

  const artifact = {
    repo: repo === null ? null : text(repo),
    runId: runId === null ? null : text(runId),
    name: text(artifactName),
    path: text(artifactPath),
    retentionDays: numOrNull(retentionDays),
  };

  const deadRows = Array.isArray(r.dead) ? r.dead : [];

  // The one actionable thing in this body: the URL strings to re-probe, and nothing else about
  // them. `url` only, never `value`. Two reasons, and they agree: in check-datasets.js a `dead`
  // row always carries `url` while `value` belongs to `unprobed` rows (a declaration that could
  // not be turned into a URL at all), and the nightshift reads `d.url` alone.
  //
  // A row can leave the list for exactly two kinds of reason, and they are DIFFERENT FACTS that a
  // consumer has to be able to tell apart:
  //
  //   FILTERED  — nothing re-probable: no `url` at all, or one this body cannot safely offer.
  //               Evidence the consumer cannot act on, so it is counted in `deadUrlsFiltered` and
  //               named in the prose with the actual reason. The earlier version said these rows
  //               "declare no https:// URL to re-probe", which is a lie for a URL that is declared
  //               and that OURS rejects -- a literal space in a path is accepted by validate.js
  //               and by the probe (Node sends it as %20) and refused by HTTPS_URL's \S+.
  //   DUPLICATE — the same URL already listed by another dead row. NOT lost evidence: the consumer
  //               de-duplicates into a Set and `--only-urls` then matches every declaration of that
  //               URL, so one line re-probes all of them. Counted separately in `deadUrlsDuplicate`.
  //
  // Those two counts exist so that, whenever a list is published,
  //   deadUrls.length + deadUrlsFiltered + deadUrlsDuplicate === counts.dead
  // exactly. basis-selftest.js asserts that identity on every published list, which is what makes
  // "no row was silently dropped" a checkable property rather than a claim -- and what makes any
  // future filter added without its counter fail immediately instead of quietly shortening the
  // basis.
  const listed = [];
  const seen = new Set();
  let filtered = 0, duplicate = 0;
  const filterReasons = { nourl: 0, notReprobable: 0, tooLong: 0, notTransportable: 0, redacted: 0 };
  // WHICH LISTED URLs FAILED ONLY UNDER A DECLARED PROBE (#717). `deadUrls` lists every dead URL
  // exactly as before — it is the nightshift's re-probe queue, and a declared probe's death must stay
  // in it — so a URL there may be a default-probe failure, a declared-probe failure, or both. A URL
  // every one of whose dead rows carries a `request` is named again in `deadUrlsDeclaredOnly`, so a
  // corroborator can tell a default-probe failure from a declared one without reading the rows.
  const hasDefaultRow = new Set();
  for (const f of deadRows) {
    const u = f && typeof f.url === 'string' ? f.url : null;
    // A placeholder the checker wrote in place of a URL it would not publish (see URL_SENTINELS in
    // lib.js). Not a URL, so not re-probable, and named for what it is.
    if (isUrlSentinel(u)) { filtered++; filterReasons.redacted++; continue; }
    if (u === null || u === '') { filtered++; filterReasons.nourl++; continue; }
    if (!HTTPS_URL.test(u)) { filtered++; filterReasons.notReprobable++; continue; }
    if (u.length > MAX_URL_CHARS) { filtered++; filterReasons.tooLong++; continue; }
    if (LONE_SURROGATE.test(u)) { filtered++; filterReasons.notTransportable++; continue; }
    if (f.request === undefined) hasDefaultRow.add(u);
    if (seen.has(u)) { duplicate++; continue; }
    seen.add(u);
    listed.push(u);
  }
  // ONLY FOR A REPORT THAT CARRIES REQUEST IDENTITY (`okRequests`). A report from a checker before
  // #717 recorded a declared probe's failure with no `request`, so its rows cannot be sorted into
  // default and declared; without the list, a corroborator joins on the URL alone, as it always did.
  const requestAware = Array.isArray(r.okRequests);
  //
  // AS INDEXES into `deadUrls`, not as URLs, so the metadata costs a few characters per declared URL
  // rather than a second copy of each (#736 audit round 6: 250 URLs that main published whole were
  // omitted once the list carried a URL copy). And it is dropped before the list is: see the ladder.
  const declaredOnlyOf = (urls) => urls.flatMap((u, i) => (hasDefaultRow.has(u) ? [] : [i]));

  const sample = deadRows.slice(0, SAMPLE_MAX).map((f) => ({
    slug: cleanField(f && f.slug),
    url: cleanField(f && (f.url ?? f.value)),
    status: cleanStatus(f && f.status),
    reason: cleanField(f && f.reason),
    via: cleanField(f && f.via),
  }));

  // `declaredMode`: 'list' publishes the indexes; 'dropped' leaves the key out, so the basis reads
  // exactly as one from before #717 (any marker saying it was dropped would cost characters too).
  const build = (deadUrls, deadUrlsOmitted, omitWhy, deadSample, deadSampleComplete, declaredMode = 'list') => {
    const summary = {
      vantage,
      // Canonical ISO or null — see isoOrNull. Bounded by construction (24 characters), so it can
      // neither survive a reduction nor become a date it was not.
      checkedAt: isoOrNull(r.checkedAt),
      skills: numOrNull(r.skills),
      datasets: numOrNull(r.datasets),
      ok: typeof r.ok === 'boolean' ? r.ok : null,
      counts,
      rows: {
        complete: false,
        artifact,
        note: `deadUrls is the actionable list and is complete unless deadUrlsOmitted is true, in which case no list is published for this run. When a list is published, deadUrls.length + deadUrlsFiltered + deadUrlsDuplicate equals counts.dead. deadUrlsDeclaredOnly, when present, gives the indexes into deadUrls of the URLs whose every dead row came from a declared probe rather than the default one. The full rows, and okUrls, are in the ${artifact.name} artifact of this run; deadSample here is a capped excerpt for human eyes and is never a corroboration basis.`,
      },
      deadUrls,
      deadUrlsOmitted,
      // Dead rows with nothing re-probable, and dead rows whose URL another row already listed.
      // Both describe the whole report, not the published list, so they are the same whether or
      // not the list was omitted.
      deadUrlsFiltered: filtered,
      deadUrlsDuplicate: duplicate,
      // The listed URLs that failed only under a declared probe (#717): always a subset of
      // `deadUrls`, and omitted with it. Only for a request-aware report; see `requestAware`.
      ...(requestAware && declaredMode === 'list' ? { deadUrlsDeclaredOnly: declaredOnlyOf(deadUrls) } : {}),
      deadSample,
      deadSampleComplete,
    };
    // `omitWhy` is rendered as prose and deliberately kept OUT of the summary. A consumer needs
    // one boolean to branch on; a second machine-readable field whose values nobody has agreed
    // would be a shape the far end starts matching on.
    return { summary, body: render(summary, { runUrl, omitWhy, filterReasons }) };
  };

  // ALL OR NOTHING, on both routes. The count bound comes first because it is about meaning: past
  // MAX_DEAD_URLS the night is an outage and a per-URL list of it is noise.
  //
  // The bound counts DISTINCT URLs, which is what the consumer probes -- not dead rows. Measured on
  // this registry: 954 declared URLs are 942 distinct, one of them declared three times. So 401
  // dead rows can be 389 distinct URLs, which fit a 40,309-character body comfortably, and counting
  // rows threw that whole list away. The same reasoning says 5,000 rows all naming one URL is one
  // line to re-probe, not an outage.
  const overCount = listed.length > MAX_DEAD_URLS;
  const urls = overCount ? [] : listed;
  const countWhy = overCount
    ? `${listed.length} distinct dead URLs exceeds the ${MAX_DEAD_URLS}-URL bound, so no per-URL list is published for this run`
    : null;

  // Then the byte bound, by construction, reducing decoration before basis: the excerpt is for a
  // human and the list is what a consumer acts on, so the excerpt goes first. Nothing is ever cut
  // in half at any rung -- a url truncated to fit can never be matched against the finding it came
  // from (#686), and a list cut to fit keeps the FRONT of a list built in skills-directory order,
  // which silences the same entries on every run.
  const full = build(urls, overCount, countWhy, sample, deadRows.length <= SAMPLE_MAX);
  if (full.body.length <= BODY_MAX) return full;

  const noSample = build(urls, overCount, countWhy, [], false);
  if (noSample.body.length <= BODY_MAX) return noSample;

  // THE REQUEST METADATA GOES BEFORE THE LIST DOES. `deadUrls` is the nightshift's re-probe queue and
  // what every default-probe confirmation rests on; the declared-only indexes are a refinement of it,
  // and must never be what costs it (#736 audit round 6). Dropped, the basis is one from before #717,
  // and the corroborator joins on the URL alone — the transitional reading every legacy basis gets.
  // Reachable only within the few characters the indexes cost of the bound.
  if (requestAware && urls.length > 0) {
    const noDeclared = build(urls, overCount, countWhy, [], false, 'dropped');
    if (noDeclared.body.length <= BODY_MAX) return noDeclared;
  }

  // The list did not fit even alone, so it goes whole and says why, on the same flag a consumer
  // already reads. Reachable two ways: URLs far longer than the registry's measured 216-character
  // maximum, and hostile input, where JSON escaping expands a control character to six characters
  // so even capped fields can exceed the bound.
  //
  // ONLY WHEN THERE IS A LIST TO DROP. If `overCount` already emptied it, the rung above IS the
  // counts-only body — rebuilding it here produced a byte-identical body and compared it against
  // the bound a second time, which cannot return anything the line above did not already return.
  // Written as an `if`, the branch is gone: with `overCount` true and the counts-only body still
  // over the bound, the function throws, which is correct because the excess is then entirely
  // caller-supplied.
  let minimal = noSample;
  if (urls.length > 0) {
    const lengthWhy = `the ${urls.length} dead URL(s) did not fit a ${BODY_MAX}-character body, so no per-URL list is published for this run`;
    const noList = build([], true, lengthWhy, [], false);
    if (noList.body.length <= BODY_MAX) return noList;
    minimal = noList;
  }

  // Unreachable from the REPORT: nothing left in a counts-only body scales with it -- the counts
  // are five numbers and `checkedAt` is a canonical ISO string or null. What is left is
  // caller-supplied: the artifact name and path, the vantage, the run URL. So the message names
  // those rather than blaming "the template", which is what it used to say when a
  // 60,000-character `checkedAt` reached here and sent a reader hunting the wrong defect.
  throw new MalformedReport(
    `a counts-only body is ${minimal.body.length} characters, over the ${BODY_MAX} bound, with the report's`
    + ' own fields already capped. The excess is in the caller-supplied options'
    + ` (artifactName ${artifact.name.length} chars, artifactPath ${artifact.path.length}, vantage ${text(vantage).length},`
    + ` runUrl ${text(runUrl).length}); refusing to publish.`,
  );
}

// The markdown. The first three lines are load-bearing: the marker is the consumer's provenance
// check, and the two sentences after it are the two-vantage rule, carried over verbatim from the
// v1 body because a human reading this issue needs them before anything else.
function render(summary, { runUrl, omitWhy, filterReasons }) {
  const c = summary.counts;
  const a = summary.rows.artifact;
  const runLine = runUrl ? text(runUrl) : '(run URL unavailable)';
  const kept = a.retentionDays === null ? '' : `, kept ${a.retentionDays} days`;
  const listed = summary.deadUrls.length;
  // Say what was actually rejected, and why, per reason. This used to say the missing rows
  // "declare no `https://` URL to re-probe", which is false for a URL that IS declared and that
  // ours rejects -- a literal space, or a length only the re-probe CLI refuses. A reader deciding
  // whether to trust the basis needs the real reason, not a plausible one.
  const why = [];
  const fr = filterReasons;
  if (fr.nourl) why.push(`${fr.nourl} carry no \`url\` at all`);
  if (fr.notReprobable) why.push(`${fr.notReprobable} declare a URL this body cannot offer (not \`https://\`, or containing whitespace, which the re-probe step drops)`);
  if (fr.tooLong) why.push(`${fr.tooLong} declare a URL over ${MAX_URL_CHARS} characters, which makes the re-probe step refuse the WHOLE list`);
  if (fr.redacted) why.push(`${fr.redacted} carry a placeholder the checker wrote instead of a URL it would not publish`);
  if (fr.notTransportable) why.push(`${fr.notTransportable} declare a URL holding an unpaired surrogate, which cannot survive the UTF-8 text the re-probe step reads`);
  const dup = summary.deadUrlsDuplicate
    ? ` ${summary.deadUrlsDuplicate} further row(s) repeat a URL already listed; re-probing it once covers every declaration of it.`
    : '';
  // One sentence about the list, saying which of five things happened, because a reader who cannot
  // tell "nothing is dead" from "the list was withheld" has no basis either way.
  const urlLine = summary.deadUrlsOmitted
    ? `**\`deadUrls\` is omitted** — ${cleanField(omitWhy ?? 'the list could not be published for this run')}. `
      + 'A partial list is never published: a cap keeps the front of a list built in skills-directory '
      + 'order, so the same entries would be withheld on every run. Read the artifact, or treat this '
      + 'run as giving you no corroborator and say so.'
    : listed === 0
      ? (c.dead === 0
        ? '`deadUrls` is empty because nothing answered as dead at this vantage — which is itself the evidence that downgrades the other vantage\'s dead result.'
        : `\`deadUrls\` is empty although ${c.dead} row(s) are dead: ${why.join('; ')}. They are in the artifact.`)
      : listed + summary.deadUrlsFiltered + summary.deadUrlsDuplicate === c.dead && !summary.deadUrlsFiltered && !summary.deadUrlsDuplicate
        ? `\`deadUrls\` carries all ${listed} dead URL(s) — the complete list to re-probe from your own network.`
        : `\`deadUrls\` carries ${listed} URL(s) for the ${c.dead} dead row(s).`
          + (why.length ? ` ${summary.deadUrlsFiltered} row(s) are counted but not listed: ${why.join('; ')}.` : '')
          + dup;
  return [
    '<!-- ci-liveness v2 — replaced on every scheduled run; do not edit by hand -->',
    'The GitHub Actions vantage, published so the nightshift can corroborate against it.',
    '**A dataset is dead only when this report and the sweep agree** — neither vantage is entitled to a verdict alone.',
    '',
    // Already cleaned and capped where it is stored, so prose and JSON carry the same value. It is
    // the one report-derived value rendered as PROSE rather than inside the JSON, so without that
    // cleaning it could open a fence of its own and swallow the json block below it.
    `Checked **${summary.checkedAt === null ? 'unknown' : summary.checkedAt}** — ${summary.datasets ?? '?'} datasets across ${summary.skills ?? '?'} skills · `
      + `${c.dead} dead here · ${c.inconclusive} inconclusive here · ${c.recovered} recovered · ${c.unprobed} unprobed · `
      + `${c.okUrls} URLs answered.`,
    '',
    urlLine,
    '',
    `**The full rows are not in this body.** They are in the \`${a.name}\` artifact of run ${a.runId ?? '?'} `
      + `(\`${a.path}\`${kept}), together with every URL this vantage fetched fine — that is the complete `
      + 'basis, and reading it needs a GitHub credential. A GitHub issue body is refused over 65,536 '
      + 'characters, and every declared URL dead is 81,911 characters as a bare list of URLs alone, so '
      + 'a body can never hold the complete basis whatever is trimmed. `deadSample` below is a capped '
      + 'excerpt for human eyes and is never read for a verdict; `deadUrls` above is.',
    '',
    `Run: ${runLine}`,
    '',
    '```json',
    JSON.stringify(summary, null, 2),
    '```',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// CLI. The workflow runs this as a plain step and has `github-script` read the file it writes:
// a shell step is testable from a terminal and an inline `await import()` of an ESM module from
// CommonJS `github-script` is not.
//
//   node scripts/liveness-basis.js --report <in.json> --out <body.md> [--repo o/r] [--run-id N]
//        [--run-url URL] [--artifact-name N] [--artifact-path P] [--retention-days N]
//
// Exit 0 wrote the body, or the report is absent and nothing was written · 2 refused.
function main(argv) {
  const die = (msg) => {
    console.error(`liveness-basis: ${msg}`);
    process.exit(2);
  };
  // A flag's value is the next argv UNLESS that is itself a flag. Without this,
  // `--report --out /dev/stdout` read "--out" as the filename, found no such file, and exited 0
  // with "no report at --out" -- a typo in the workflow would have been indistinguishable from a
  // deliberately absent artifact, which is the one case that must stay quiet. Same rule and same
  // wording as `--only-urls` in check-datasets.js.
  const arg = (name, fallback = null) => {
    const i = argv.indexOf(name);
    if (i === -1) return fallback;
    const v = argv[i + 1];
    if (v === undefined || v.startsWith('-')) die(`${name} needs a value, and "${v ?? ''}" is not one`);
    return v;
  };
  const reportPath = arg('--report');
  const outPath = arg('--out');
  if (!reportPath) die('--report <report.json> is required');
  if (!outPath) die('--out <body.md> is required');

  // An absent report is not an error here: `download-artifact` is continue-on-error, so the file
  // is simply missing when the probe produced nothing. Write nothing and exit 0 -- the workflow's
  // own guard is what decides to publish nothing and says why. Exiting non-zero would fail the
  // job and replace that warning with a red run.
  if (!fs.existsSync(reportPath)) {
    console.error(`no report at ${reportPath}; wrote no body`);
    return;
  }
  let raw;
  try {
    raw = fs.readFileSync(reportPath, 'utf8');
  } catch (e) {
    die(`cannot read the report at ${reportPath}: ${e.message}`);
  }
  let report;
  try {
    report = JSON.parse(raw);
  } catch (e) {
    // Refuse loudly. A report we cannot parse is not evidence that this vantage reached
    // everything, and publishing a zero-count body from one would be exactly that claim.
    die(`the report at ${reportPath} is not valid JSON: ${e.message}`);
  }

  const retention = arg('--retention-days');
  let summary, body;
  try {
    ({ summary, body } = basisSummary(report, {
      repo: arg('--repo'),
      runId: arg('--run-id'),
      runUrl: arg('--run-url'),
      artifactName: arg('--artifact-name', 'ci-liveness-report'),
      artifactPath: arg('--artifact-path', 'ci-liveness.json'),
      retentionDays: retention === null ? null : Number(retention),
      vantage: arg('--vantage', 'github-actions/ubuntu-latest'),
    }));
  } catch (e) {
    // A refusal, not a crash: same exit code as every other "I cannot do this safely" above, no
    // body written, and the workflow's step fails so nothing is published. An uncaught throw here
    // exited 1 with a stack, which in this repo's workflows is the code that means "a dataset is
    // dead" -- a builder fault would have been read as a registry fault.
    if (e instanceof MalformedReport) die(e.message);
    throw e;
  }
  try {
    fs.writeFileSync(outPath, body);
  } catch (e) {
    die(`cannot write the body to ${outPath}: ${e.message}`);
  }
  console.error(
    `wrote ${body.length} characters to ${outPath} — ${summary.counts.dead} dead, `
    + `${summary.counts.inconclusive} inconclusive, ${summary.counts.okUrls} answered; `
    + `sample ${summary.deadSample.length} row(s), complete=${summary.deadSampleComplete}`,
  );
}

// Run only when this file IS the entry point, so the self-test can import it. Compared through
// realpath because /tmp is a symlink on macOS and a raw string compare silently made the CLI a
// no-op there.
const real = (p) => {
  try {
    return fs.realpathSync(p);
  } catch {
    return null;
  }
};
if (process.argv[1] && real(path.resolve(process.argv[1])) === real(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2));
}
