#!/usr/bin/env node
// The cross-vantage comparison basis: what the liveness issue body carries, and what it does not.
//
// THE ROWS ARE THE ARTIFACT. The issue body is a bounded summary of them, always — not "the rows
// when they fit". That distinction is the whole point of this file, so it is written down here
// rather than left to the workflow.
//
// A GitHub issue body is refused over 65,536 characters. Measured against the real registry of
// 972 declared URLs, with `JSON.stringify(x, null, 2)` as the body uses:
//
//   dead         322 rows ->  66,122 characters  (over the cap on its own, with nothing else)
//   inconclusive 951 rows -> 152,660 characters
//   recovered    104 rows ->  73,555 characters  (reduced to a count in #691, after it landed)
//   okUrls      ~900 URLs -> does not fit at all, at any count that matters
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
//   (c) `okUrls` cannot fit at any useful size, so the body has never carried it. corroborate.js
//       computes `theirCoverageKnown = Array.isArray(theirs.okUrls)`, which is therefore always
//       false against the published body. That does not change a verdict -- `confirmed` turns on
//       `theirDead.get(url)` alone, and with `datasets` > 0 the same `downgraded` branch is taken
//       either way -- but it does mean the corroborator can never say "they reached this URL"
//       when a human asks which network to distrust. The artifact carries okUrls in full;
//   (d) a per-field cap corrupts row identity: a url cut to N characters is written truncated and
//       can never be matched against the live finding it came from (#686).
//
// So: counts here, rows in the artifact. `deadSample` is a capped excerpt for a human reading the
// issue and is never a basis for anything. The consequence to keep in mind when editing this file
// is (e): every new field added to the body re-opens the problem, which is how #691 hit it through
// `recovered`. A count is the default; a row is the exception that needs an argument.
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
  const sample = deadRows.slice(0, SAMPLE_MAX).map((f) => ({
    slug: cleanField(f && f.slug),
    url: cleanField(f && (f.url ?? f.value)),
    status: cleanStatus(f && f.status),
    reason: cleanField(f && f.reason),
    via: cleanField(f && f.via),
  }));

  const build = (deadSample, deadSampleComplete) => {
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
        note: `The authoritative rows are in the ${artifact.name} artifact of this run; deadSample here is a capped excerpt for human eyes and is never a corroboration basis.`,
      },
      deadSample,
      deadSampleComplete,
    };
    return { summary, body: render(summary, { runUrl }) };
  };

  // Build with the sample, measure, and if the body is still over the bound drop the sample
  // WHOLE. Never cut a row in half: a truncated url cannot be matched to the finding it came
  // from, which is defect (d) above. The sample is the only part of this body that scales with
  // the report, so dropping it is the only reduction available -- and a reader who needs rows
  // needs the artifact in either case.
  const withSample = build(sample, deadRows.length <= SAMPLE_MAX);
  if (withSample.body.length <= BODY_MAX) return withSample;

  // Reachable on hostile input, not on volume: JSON escaping expands a control character to six
  // characters (\u0000), so ten rows of capped fields can still exceed the bound even though the
  // caps hold. The fallback is a correct body with no excerpt, not a cut one.
  const withoutSample = build([], false);
  if (withoutSample.body.length <= BODY_MAX) return withoutSample;

  // Unreachable by data: the counts-only body is a few hundred characters, and nothing in it
  // scales with the report. Reaching here means the template itself grew past the bound, which is
  // a programming error -- throw rather than post a body GitHub will refuse, or quietly publish
  // a basis nobody can read.
  throw new Error(
    `liveness-basis: a counts-only body is ${withoutSample.body.length} characters, over the ${BODY_MAX} bound. `
    + 'That is a defect in the template, not in the report; refusing to publish.',
  );
}

// The markdown. The first three lines are load-bearing: the marker is the consumer's provenance
// check, and the two sentences after it are the two-vantage rule, carried over verbatim from the
// v1 body because a human reading this issue needs them before anything else.
function render(summary, { runUrl }) {
  const c = summary.counts;
  const a = summary.rows.artifact;
  const runLine = runUrl ? String(runUrl) : '(run URL unavailable)';
  const kept = a.retentionDays === null ? '' : `, kept ${a.retentionDays} days`;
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
    `**The rows are not in this body.** They are in the \`${a.name}\` artifact of run ${a.runId ?? '?'} `
      + `(\`${a.path}\`${kept}) — that is the comparison basis, and it carries every row plus every URL `
      + 'this vantage fetched fine. A GitHub issue body is refused over 65,536 characters, which the full '
      + 'lists exceed on their own, so embedding them dropped the same front-of-list entries on every run. '
      + '`deadSample` below is a capped excerpt for human eyes and is never read for a verdict.',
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
