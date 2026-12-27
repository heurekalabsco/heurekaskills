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
//   - corroborate.js `load()` dies with "report has no dead[] array -- that is not a
//     check-datasets.js --json report" when `dead` is absent. So even a consumer that skipped the
//     marker check and fed this summary straight in as `--theirs` gets a loud refusal rather than
//     a silent all-clear. Any rename that satisfied `Array.isArray(report.dead)` would throw that
//     second safety net away.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
// How many dead rows a human gets in the body. Ten, because this is an excerpt and not a list:
// a reader who needs the list needs the artifact, and a bigger number here would only make the
// excerpt look like one.
export const SAMPLE_MAX = 10;
// Per field, in characters. Same value and same expression as the `notify` job's `clean()`, which
// faces the same hostile input from the same report.
export const FIELD_MAX = 300;

const count = (v) => (Array.isArray(v) ? v.length : 0);

// Every field below can come from a dataset host: `reason` quotes an upstream Content-Type and a
// url is contributor-declared. Backtick runs are flattened so no field can close the ```json
// fence, newlines are flattened so no field can start a line of its own, and each field is capped.
const cleanField = (v) => String(v ?? '').replace(/`+/g, "'").replace(/[\r\n]+/g, ' ').slice(0, FIELD_MAX);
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

  // Counts read 0 for an absent or malformed array rather than throwing. A report that lost a
  // field still has to publish, because the alternative is no basis at all for that run.
  const counts = {
    dead: count(r.dead),
    inconclusive: count(r.inconclusive),
    recovered: count(r.recovered),
    unprobed: count(r.unprobed),
    okUrls: count(r.okUrls),
  };

  const artifact = {
    repo: repo === null ? null : String(repo),
    runId: runId === null ? null : String(runId),
    name: String(artifactName),
    path: String(artifactPath),
    retentionDays: numOrNull(retentionDays),
  };

  const deadRows = Array.isArray(r.dead) ? r.dead : [];

  // The one actionable thing in this body: the URL strings to re-probe, and nothing else about
  // them. `url` only, never `value`. Two reasons, and they agree: in check-datasets.js a `dead`
  // row always carries `url` while `value` belongs to `unprobed` rows (a declaration that could
  // not be turned into a URL at all), and the nightshift reads `d.url` alone. A row carrying only
  // `value` has nothing to re-probe, so it is counted in `counts.dead` and left out of the list.
  // Anything failing HTTPS_URL is left out the same way, rather than offered to a consumer that
  // would reject it a moment later.
  const reprobable = deadRows
    .map((f) => (f && typeof f.url === 'string' ? f.url : ''))
    .filter((u) => HTTPS_URL.test(u));

  const sample = deadRows.slice(0, SAMPLE_MAX).map((f) => ({
    slug: cleanField(f && f.slug),
    url: cleanField(f && (f.url ?? f.value)),
    status: cleanStatus(f && f.status),
    reason: cleanField(f && f.reason),
    via: cleanField(f && f.via),
  }));

  const build = (deadUrls, deadUrlsOmitted, omitWhy, deadSample, deadSampleComplete) => {
    const summary = {
      vantage,
      checkedAt: r.checkedAt ?? null,
      skills: numOrNull(r.skills),
      datasets: numOrNull(r.datasets),
      ok: typeof r.ok === 'boolean' ? r.ok : null,
      counts,
      rows: {
        complete: false,
        artifact,
        note: `deadUrls is the actionable list and is complete unless deadUrlsOmitted is true, in which case no list is published for this run. The full rows, and okUrls, are in the ${artifact.name} artifact of this run; deadSample here is a capped excerpt for human eyes and is never a corroboration basis.`,
      },
      deadUrls,
      deadUrlsOmitted,
      deadSample,
      deadSampleComplete,
    };
    // `omitWhy` is rendered as prose and deliberately kept OUT of the summary. A consumer needs
    // one boolean to branch on; a second machine-readable field whose values nobody has agreed
    // would be a shape the far end starts matching on.
    return { summary, body: render(summary, { runUrl, omitWhy }) };
  };

  // ALL OR NOTHING, on both routes. The count bound comes first because it is about meaning: past
  // MAX_DEAD_URLS the night is an outage and a per-URL list of it is noise.
  const overCount = deadRows.length > MAX_DEAD_URLS;
  const urls = overCount ? [] : reprobable;
  const countWhy = overCount
    ? `${deadRows.length} dead exceeds the ${MAX_DEAD_URLS}-URL bound, so no per-URL list is published for this run`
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

  // The list did not fit even alone. Reachable two ways: URLs far longer than the registry's
  // measured 216-character maximum, and hostile input, where JSON escaping expands a control
  // character to six characters so even capped fields can exceed the bound. Either way the list
  // goes whole and says why, on the same flag a consumer already reads.
  const lengthWhy = overCount ? countWhy
    : `the ${urls.length} dead URL(s) did not fit a ${BODY_MAX}-character body, so no per-URL list is published for this run`;
  const noList = build([], true, lengthWhy, [], false);
  if (noList.body.length <= BODY_MAX) return noList;

  // Unreachable by data: a counts-only body is a few hundred characters and nothing left in it
  // scales with the report. Reaching here means the template itself grew past the bound, which is
  // a programming error -- throw rather than post a body GitHub will refuse, or quietly publish
  // a basis nobody can read.
  throw new Error(
    `liveness-basis: a counts-only body is ${noList.body.length} characters, over the ${BODY_MAX} bound. `
    + 'That is a defect in the template, not in the report; refusing to publish.',
  );
}

// The markdown. The first three lines are load-bearing: the marker is the consumer's provenance
// check, and the two sentences after it are the two-vantage rule, carried over verbatim from the
// v1 body because a human reading this issue needs them before anything else.
function render(summary, { runUrl, omitWhy }) {
  const c = summary.counts;
  const a = summary.rows.artifact;
  const runLine = runUrl ? String(runUrl) : '(run URL unavailable)';
  const kept = a.retentionDays === null ? '' : `, kept ${a.retentionDays} days`;
  const listed = summary.deadUrls.length;
  // One sentence about the list, and it says which of four things happened, because a reader who
  // cannot tell "nothing is dead" from "the list was withheld" has no basis either way.
  const urlLine = summary.deadUrlsOmitted
    ? `**\`deadUrls\` is omitted** — ${cleanField(omitWhy ?? 'the list could not be published for this run')}. `
      + 'A partial list is never published: a cap keeps the front of a list built in skills-directory '
      + 'order, so the same entries would be withheld on every run. Read the artifact, or treat this '
      + 'run as giving you no corroborator and say so.'
    : listed === 0
      ? (c.dead === 0
        ? '`deadUrls` is empty because nothing answered as dead at this vantage — which is itself the evidence that downgrades the other vantage\'s dead result.'
        : `\`deadUrls\` is empty although ${c.dead} row(s) are dead: none of them declares an \`https://\` URL to re-probe. They are in the artifact.`)
      : listed === c.dead
        ? `\`deadUrls\` carries all ${listed} dead URL(s) — the complete list to re-probe from your own network.`
        : `\`deadUrls\` carries ${listed} of the ${c.dead} dead row(s); the other ${c.dead - listed} declare no \`https://\` URL to re-probe and are counted only.`;
  return [
    '<!-- ci-liveness v2 — replaced on every scheduled run; do not edit by hand -->',
    'The GitHub Actions vantage, published so the nightshift can corroborate against it.',
    '**A dataset is dead only when this report and the sweep agree** — neither vantage is entitled to a verdict alone.',
    '',
    // The only report-derived value rendered as PROSE rather than inside the JSON, so it is the
    // only one that could open a fence of its own and swallow the json block below it. It comes
    // from `new Date().toISOString()` in our own probe, so this is belt and braces, not a live
    // hole -- but it costs one call and the cost of being wrong is a body no consumer can read.
    `Checked **${summary.checkedAt === null ? 'unknown' : cleanField(summary.checkedAt)}** — ${summary.datasets ?? '?'} datasets across ${summary.skills ?? '?'} skills · `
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
  const arg = (name, fallback = null) => {
    const i = argv.indexOf(name);
    return i === -1 ? fallback : (argv[i + 1] ?? fallback);
  };
  const die = (msg) => {
    console.error(`liveness-basis: ${msg}`);
    process.exit(2);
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
  const { summary, body } = basisSummary(report, {
    repo: arg('--repo'),
    runId: arg('--run-id'),
    runUrl: arg('--run-url'),
    artifactName: arg('--artifact-name', 'ci-liveness-report'),
    artifactPath: arg('--artifact-path', 'ci-liveness.json'),
    retentionDays: retention === null ? null : Number(retention),
    vantage: arg('--vantage', 'github-actions/ubuntu-latest'),
  });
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
