#!/usr/bin/env node
// Corroborate two dataset-liveness reports taken from different networks.
//
// A dataset is dead only when two independent vantages AGREE it is dead. Either one alone is
// `inconclusive`, because a single vantage cannot tell "this resource is gone" from "my network
// cannot reach it", and we have measured both automated vantages failing in opposite directions
// on the same day:
//
//   2026-09-28, same URL, same User-Agent
//     public.api.researchallofus.org  GitHub Actions: HTML interstitial · sandbox + laptop: 200 JSON
//     HuggingFace Xet CDN             GitHub Actions: reachable        · sandbox: 403 at the hop
//
// The only vantage that saw both correctly is a laptop, which nothing runs from. So there is no
// network to move validation to; there is only agreement, and disagreement is the most useful
// signal either run produces. This is `check-egress.js --classify` reasoning one level up: that
// refuses to believe a report whose failures cluster suspiciously WITHIN a run; this refuses to
// believe one vantage ACROSS runs.
//
// TWO SHAPES ARE ACCEPTED AS `--theirs`, AND ONLY ONE AS `--ours`. See theirBasisOf below.
//
//   v1-report          a full `check-datasets.js --json` report: `dead[]` rows with slug, status
//                      and reason, plus `inconclusive[]` and `okUrls[]`. What the run artifact
//                      holds, and what this file was written against.
//   v2-liveness-basis  the bounded summary scripts/liveness-basis.js publishes to the scheduled
//                      liveness issue: `deadUrls`, a flat array of URL strings, complete unless
//                      `deadUrlsOmitted` is true. No `dead[]`, no `okUrls[]`, no `inconclusive[]`
//                      — those live in the run artifact, and downloading one needs a GitHub
//                      credential the consumer of the issue body does not hold.
//
// The v2 shape is accepted because it is what the only anonymous consumer can actually read. Until
// it was, this file refused the published basis outright and corroboration could not run at all
// against the scheduled vantage — a refusal that was correct about the shape and wrong about the
// consequence, because "no corroborator" means no dataset is ever adjudicated dead.
//
// Usage:
//   node scripts/corroborate.js --ours <report.json> --theirs <report.json> [--json]
//   node scripts/corroborate.js --ours - --theirs ci.json          # `-` reads stdin
//
// Exit 0 nothing to act on · 1 at least one corroborated dead, OR a declared dataset that was
// never probed · 2 refused to run.
import fs from 'node:fs';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i === -1 ? null : process.argv[i + 1] ?? null;
};
const JSON_OUT = process.argv.includes('--json');

// How old the other vantage's report may be. An hour apart is the designed cadence (CI at 07:00,
// the sweep at 08:00); a day allows for a missed CI run without silently vouching with a report
// from last week, which is the failure this whole file exists to prevent one layer down.
const MAX_AGE_HOURS = Number(process.env.CORROBORATE_MAX_AGE_HOURS || 24);
// How far apart the two reports may be taken. Corroboration is a claim about a moment, so this
// is what stops yesterday vouching for today.
//
// Twelve, not six, and not because six was too strict — because the cadence it assumed was
// fiction. The liveness workflow's cron said 07:00 and it actually fired between 12:13 and
// 14:43 on eight consecutive days: GitHub schedules are best-effort and were running five to
// seven hours late, always after the ~08:30 sweep they were meant to precede. A six-hour bound
// would have refused essentially every night. The workflow now runs every six hours so a recent
// report exists whatever the delay, and twelve is the honest bound for "near enough the same
// moment" given a scheduler that cannot promise a time.
const MAX_GAP_HOURS = Number(process.env.CORROBORATE_MAX_GAP_HOURS || 12);

function die(msg) {
  console.error(`corroborate: ${msg}`);
  process.exit(2);
}

function load(flag, label) {
  const path = arg(flag);
  if (!path) die(`${flag} <report.json> is required — refusing to run. Corroboration with one report is not corroboration.`);
  let raw;
  try {
    raw = path === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(path, 'utf8');
  } catch (e) {
    die(`cannot read ${label} report at ${path}: ${e.message}`);
  }
  let report;
  try {
    report = JSON.parse(raw);
  } catch (e) {
    die(`${label} report at ${path} is not valid JSON: ${e.message}`);
  }
  // Every array this file later spreads or reads, including `dead` itself and v2's `deadUrls`.
  // `|| []` defends against null and undefined but NOT against a wrong type, so `inconclusive: {}`
  // used to reach the spread and throw an unhandled TypeError — which exits 1, and 1 is this
  // script's "corroborated dead" signal. A malformed report was indistinguishable from a real death
  // to any caller reading the exit code, which is the precise failure this file exists to prevent
  // one layer down.
  //
  // `dead` is in the list so a wrong-typed `dead` still refuses rather than falling through to the
  // v2 branch and being read as "this side carries no rows". A shape is chosen below from what IS
  // an array; a field that is the wrong type is a malformed report either way.
  for (const field of ['dead', 'inconclusive', 'unprobed', 'okUrls', 'deadUrls']) {
    if (report[field] !== undefined && !Array.isArray(report[field])) {
      die(`${label} report has a ${field} that is not an array — refusing rather than guessing at a malformed report`);
    }
  }
  return report;
}

// Positive integers only, and NaN must not degrade to "no limit". Same rule as check-egress.js:
// a guard that silently becomes a no-op on a bad value is worse than no guard.
if (!Number.isFinite(MAX_AGE_HOURS) || MAX_AGE_HOURS <= 0) {
  die(`CORROBORATE_MAX_AGE_HOURS must be a positive number; got "${process.env.CORROBORATE_MAX_AGE_HOURS}"`);
}
if (!Number.isFinite(MAX_GAP_HOURS) || MAX_GAP_HOURS <= 0) {
  die(`CORROBORATE_MAX_GAP_HOURS must be a positive number; got "${process.env.CORROBORATE_MAX_GAP_HOURS}"`);
}

const ours = load('--ours', 'ours');
const theirs = load('--theirs', 'theirs');

// THE `--ours` SIDE IS ALWAYS A FULL REPORT. Every verdict this file issues originates in an
// `ours.dead` row and is published with that row's slug, status and reason; a v2 basis carries URL
// strings and nothing else, so there would be nothing to adjudicate and nothing to name in the
// output. Refusing here is the same refusal as before for the same input — only the message now
// says which of the two shapes was wanted.
if (!Array.isArray(ours.dead)) {
  die('ours report has no dead[] array — that is not a check-datasets.js --json report.'
    + ' The --ours side must carry the full rows: a ci-liveness v2 basis publishes URL strings only,'
    + ' with no slug, status or reason to adjudicate.');
}

/**
 * Which basis is the other vantage offering? DECIDED, never guessed, and recorded in the output
 * so a human can see which shape adjudicated.
 *
 * @returns {'v1-report'|'v2-liveness-basis'}
 */
function theirBasisOf(t) {
  // v1 first. A full report's `dead[]` carries the status and reason a confirmation quotes, so when
  // both keys are somehow present the richer one wins and the v1 path runs exactly as it did
  // before this function existed. It is also what keeps `deadUrlsOmitted` below scoped to the v2
  // path: a full report is a complete basis whatever a summary flag alongside it says.
  if (Array.isArray(t.dead)) return 'v1-report';
  // AN OMITTED LIST IS NOT AN EMPTY LIST. When the publisher cannot fit the dead URLs it sets this
  // flag and publishes NO list — `deadUrls` absent, or present and empty. Reading either as
  // "nothing died" is the silent all-clear the whole two-vantage design exists to prevent, and it
  // arrives on exactly the night the basis matters most: the flag is set when hundreds of URLs are
  // dead at once. Checked BEFORE the array test below, because the absent-list case would
  // otherwise refuse for the generic reason and tell a reader the body was malformed when it was
  // deliberate and self-describing.
  if (t.deadUrlsOmitted === true) {
    die('theirs basis says deadUrlsOmitted: true, so it published no dead-URL list for that run'
      + ' — refusing. An omitted list is not an empty list; reading it as "nothing died" is the'
      + ' silent all-clear two vantages exist to prevent. Use the run artifact, or treat this run'
      + ' as giving you no corroborator and say so.');
  }
  if (!Array.isArray(t.deadUrls)) {
    die('theirs report has neither a dead[] array (a check-datasets.js --json report)'
      + ' nor a deadUrls[] array (a ci-liveness v2 basis) — refusing rather than reading an absent'
      + ' list as "nothing died"');
  }
  // Each member is the join key, so a non-string member is not a URL that fails to match — it is a
  // basis whose integrity is unknown. Refuse rather than drop it: a dropped member downgrades a
  // real death to inconclusive without anyone being told the list was short.
  t.deadUrls.forEach((u, i) => {
    if (typeof u !== 'string') {
      die(`theirs basis has a deadUrls entry at index ${i} that is not a string (a ${u === null ? 'null' : typeof u})`
        + ' — refusing rather than guessing at a malformed basis');
    }
  });
  return 'v2-liveness-basis';
}
const theirBasis = theirBasisOf(theirs);

// A report with no timestamp cannot be aged, and an un-ageable corroborator is exactly the thing
// that vouches for a network it never measured. Refuse rather than assume it is fresh.
// Both reports are aged, not just `theirs`. An earlier version checked only the corroborator,
// which had it exactly backwards: every confirmed-dead entry originates in `ours.dead`, so a
// stale `ours` produces stale *verdicts*, while a stale `theirs` only produces stale
// corroboration. A 40-day-old `ours` was accepted and issued verdicts.
const ageOf = (report, label) => {
  const stamp = Date.parse(report.checkedAt ?? '');
  if (!Number.isFinite(stamp)) {
    die(`the ${label} report has no readable checkedAt — refusing to reason about a report of unknown age`);
  }
  const hours = (Date.now() - stamp) / 3_600_000;
  if (hours > MAX_AGE_HOURS) {
    die(`the ${label} report is ${hours.toFixed(1)}h old (limit ${MAX_AGE_HOURS}h) — refusing. A stale report vouches for a network nobody measured today.`);
  }
  // A report from the future is a clock problem, and a clock problem is exactly what makes an
  // age check meaningless. Allow a few minutes of skew and refuse beyond it.
  if (hours < -0.25) {
    die(`the ${label} report is dated ${Math.abs(hours).toFixed(1)}h in the future — refusing on a clock mismatch`);
  }
  return hours;
};
const ourAgeHours = ageOf(ours, 'ours');
const ageHours = ageOf(theirs, "other vantage's");

// Two reports far apart in time are not two views of the same moment, and corroboration is a
// claim about a moment. The designed cadence is an hour (CI at 07:00, the sweep at 08:00);
// this bounds how far that may drift before the comparison stops meaning anything.
const gapHours = Math.abs(ourAgeHours - ageHours);
if (gapHours > MAX_GAP_HOURS) {
  die(`the two reports are ${gapHours.toFixed(1)}h apart (limit ${MAX_GAP_HOURS}h) — refusing. Corroboration is a claim about one moment, and these are two.`);
}

// Two identically-broken vantages used to confirm each other. Reproduced: three unrelated hosts,
// identical HTTP 403, both reports agreeing — three "BOTH vantages agree" verdicts, which is
// precisely the blanket-egress signature this whole file was written about. Agreement between two
// networks is only evidence if both were WORKING; two failures do not make a fact.
//
// Same test check-egress.js --classify applies within a run, and the same threshold: three or more
// unrelated hosts failing on one status is past coincidence. Unrelated operators do not fail in
// lockstep.
//
// 404 and 410 need more hosts before they count as a signature. Each is normally a host answering
// about one path, and independent removals do land together: on 2026-12-12 three real ones (an
// eQTL beta release taken down, a PubChem option withdrawn, a GitHub file deleted with the
// release), all 404 on three unrelated hosts, refused corroboration for the night. But a shared
// CDN or an egress proxy can also answer 404 for every name, so they are not exempt outright:
// at PATH_LEVEL_HOSTS unrelated hosts they count like any other status. Real decay arrives a few
// at a time; the blanket refusals on record hit twelve to fifteen hosts at once.
const PATH_LEVEL_STATUSES = new Set([404, 410]);
const PATH_LEVEL_HOSTS = 6;
function blanketFailureSignature(report) {
  const byStatus = new Map();
  for (const d of report.dead || []) {
    const status = d.status ? `HTTP ${d.status}` : (d.reason || 'unknown');
    let host;
    try { host = new URL(d.url).host; } catch { host = String(d.url); }
    if (!byStatus.has(status)) byStatus.set(status, new Set());
    byStatus.get(status).add(host);
  }
  for (const [status, hosts] of byStatus) {
    const pathLevel = PATH_LEVEL_STATUSES.has(Number(status.replace(/^HTTP /, '')));
    if (hosts.size >= (pathLevel ? PATH_LEVEL_HOSTS : 3)) return { status, hosts: [...hosts] };
  }
  return null;
}

// AGAINST A v2 BASIS THIS GUARD CANNOT RUN ON THE OTHER VANTAGE, and that is a real weakening
// rather than a thing this change fixes. The signature is "N unrelated hosts failing on ONE
// status", and a v2 basis publishes no statuses at all: `deadUrls` is URL strings, and `deadSample`
// is capped at ten rows and is documented by its own publisher as never a corroboration basis. A
// host count without statuses is a different test with no measured threshold, and inventing one
// here is how a guard starts refusing good nights. So `ours` is still checked — which is what stops
// a confirmation from a run whose own network was blanket-failing — and the other side is checked
// only when it arrives as a full report. Filed with its measurements and the cheapest fix (#724)
// rather than half-fixed here.
for (const [report, label] of [[theirs, "the other vantage's"], [ours, 'the ours']]) {
  const blanket = blanketFailureSignature(report);
  if (blanket) {
    die(`${label} report has ${blanket.hosts.length} unrelated hosts (${blanket.hosts.join(', ')}) all failing with ${blanket.status} — that is the signature of that run's network, not of several datasets dying at once. Refusing: agreement between two networks is only evidence if both were working.`);
  }
}

// The join. Two structures rather than one, because the two bases carry different amounts:
// membership is the verdict and is available from both, while the row behind it exists only in a
// v1 report. `has` decides; `get` only decorates.
//
// A v2 basis is joined on `deadUrls` and on nothing else. NOT on `deadSample`: its own publisher
// writes in the body that the sample "is a capped excerpt for human eyes and is never a
// corroboration basis", and the cap is the reason — ten rows out of up to four hundred, taken from
// the front of a list built in skills-directory order, so reading it for a verdict would confirm
// the first ten deaths and silently downgrade the rest on every run.
const theirDeadUrls = theirBasis === 'v1-report'
  ? new Set((theirs.dead || []).map((d) => d.url))
  : new Set(theirs.deadUrls);
const theirDeadRow = theirBasis === 'v1-report'
  ? new Map((theirs.dead || []).map((d) => [d.url, d]))
  : new Map();
// Every URL the other vantage looked at and did NOT call dead. Needed to tell "they saw it and it
// was fine" from "they never saw it at all" — those are different, and only the first is evidence.
//
// `okUrls` is the load-bearing entry, and check-datasets.js only began emitting it alongside this
// file. Before that this set could hold nothing but dead-and-inconclusive URLs — the one category
// it exists to exclude — so a URL the other vantage had fetched successfully came back as "not in
// their report": the exact inverse of the truth, in the field a human uses to decide which network
// to distrust.
// Under a v2 basis this set is EMPTY by construction, and deliberately so: that basis publishes no
// `okUrls` and no `inconclusive[]`, so it names no URL as reached and none as unreadable. Adding
// `deadUrls` to it would change nothing — a URL in `deadUrls` is confirmed above and never reaches
// the branches that read this set — and would read as if the basis had said something about
// coverage. It said nothing.
const theirSeen = new Set([
  ...(theirs.dead || []).map((d) => d.url),
  ...(theirs.inconclusive || []).map((d) => d.url),
  ...(theirs.okUrls || []),
]);
const theyProbed = typeof theirs.datasets === 'number' ? theirs.datasets : null;
// Whether the other report can speak to coverage at all. Without `okUrls` it cannot, and saying
// "they did not probe this" on that basis would be a guess dressed as a finding.
//
// FALSE FOR EVERY v2 BASIS, and that is the honest answer rather than a gap to fill. `counts.okUrls`
// is published and says how MANY URLs answered; it can never say WHICH, and a verdict about one URL
// needs which. Coverage is in the run artifact, where this reads true.
const theirCoverageKnown = Array.isArray(theirs.okUrls);

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
// Dead rows the other vantage counted but could not list: no `url`, a URL its body cannot carry, or
// one that cannot survive the text the consumer reads. They matter here because their absence from
// `deadUrls` is NOT evidence that the other vantage reached the URL — it is evidence that the other
// vantage could not publish what it found. Only `deadUrlsFiltered` has that effect;
// `deadUrlsDuplicate` rows are each represented by a URL that IS listed.
const theirUnlistedDead = theirBasis === 'v1-report' ? null : num(theirs.deadUrlsFiltered);

const confirmed = [];
const downgraded = [];

for (const d of ours.dead || []) {
  if (theirDeadUrls.has(d.url)) {
    // A v1 row brings its own status and reason. A v2 basis brings the URL and nothing else, so
    // both are null AND the basis is named alongside them — a bare null here would be
    // indistinguishable from a full report that happened to carry no status, and a status invented
    // from `deadSample` would be a measurement this vantage never published.
    const match = theirDeadRow.get(d.url);
    confirmed.push({
      ...d,
      alsoDeadAt: {
        checkedAt: theirs.checkedAt,
        status: match ? (match.status ?? null) : null,
        reason: match ? (match.reason ?? null) : null,
        basis: theirBasis,
        note: match
          ? null
          : 'the other vantage published only the URL — its v2 basis carries no per-row status or'
            + ' reason, so neither is recorded here rather than one it never published',
      },
    });
    continue;
  }
  // They probed this URL and did not call it dead — a real disagreement, and the case this exists
  // for. Downgrade and say who saw what, so a human can tell which network to distrust.
  //
  // A v2 BASIS CANNOT TELL "THEY REACHED IT FINE" FROM "THEY COULD NOT TELL". It publishes
  // `counts.inconclusive` and no inconclusive list: on the run this was written against, 32 of 955
  // URLs were inconclusive at that vantage and are named nowhere the consumer can read. So under v2
  // the absence of a URL from `deadUrls` is not a disagreement — it is one of three things this
  // basis does not distinguish — and the text below must not call it one. The verdict is the same
  // either way (downgraded, never confirmed); only what a human is told about WHY differs.
  if (theirSeen.has(d.url) || !theirCoverageKnown || (theyProbed !== null && theyProbed > 0)) {
    const absence = theirBasis === 'v1-report'
      ? `but the other vantage did not find it dead (checked ${theirs.checkedAt}); two networks disagree, so this is not knowledge`
      : `but the other vantage's v2 basis does not list it among its dead URLs (checked ${theirs.checkedAt}).`
        + ' That basis names no URL as reached and none as inconclusive, so it cannot say whether'
        + ' that vantage fetched this one fine or could not tell'
        + (theirUnlistedDead ? `, and ${theirUnlistedDead} dead row(s) there are counted but not listed` : '')
        + '; either way nothing corroborates it';
    downgraded.push({
      ...d,
      state: 'inconclusive',
      reason: `${d.reason} — ${absence}`,
      disagreement: {
        oursSaid: d.reason ?? null,
        theirsSaid: theirSeen.has(d.url)
          ? 'reached it, or could not attribute a failure to it'
          : (theirCoverageKnown ? 'not in their report' : 'unknown — their report does not record which URLs answered'),
      },
    });
    continue;
  }
  downgraded.push({
    ...d,
    state: 'inconclusive',
    reason: `${d.reason} — the other vantage did not probe this URL, so nothing corroborates it`,
    disagreement: { oursSaid: d.reason ?? null, theirsSaid: 'not probed' },
  });
}

const out = {
  ...ours,
  corroboration: {
    ourCheckedAt: ours.checkedAt ?? null,
    theirCheckedAt: theirs.checkedAt,
    theirAgeHours: Number(ageHours.toFixed(2)),
    ourDead: (ours.dead || []).length,
    theirDead: theirDeadUrls.size,
    confirmedDead: confirmed.length,
    downgraded: downgraded.length,
    unprobed: (ours.unprobed || []).length,
    theirCoverageKnown,
    ourAgeHours: Number(ourAgeHours.toFixed(2)),
    gapHours: Number(gapHours.toFixed(2)),
    // Which shape adjudicated, and how much of the other vantage's dead set this run could see.
    // `theirDead` above counts what was COMPARABLE — distinct dead URLs — and under v2 that can be
    // fewer than what the other vantage actually found, so the counted total is published beside it
    // rather than left for a reader to infer from a number that looks complete.
    theirBasis,
    theirDeadCounted: theirBasis === 'v1-report'
      ? (theirs.dead || []).length
      : num(theirs.counts && typeof theirs.counts === 'object' ? theirs.counts.dead : null),
    theirDeadUrlsFiltered: theirUnlistedDead,
    theirDeadUrlsDuplicate: theirBasis === 'v1-report' ? null : num(theirs.deadUrlsDuplicate),
  },
  dead: confirmed,
  inconclusive: [...(ours.inconclusive || []), ...downgraded],
};
out.ok = confirmed.length === 0 && (out.unprobed || []).length === 0;

if (JSON_OUT) {
  console.log(JSON.stringify(out, null, 2));
} else {
  // Name the basis in the line a person reads first. "Corroborated against a vantage" says nothing
  // about how much that vantage published, and under v2 the difference decides what the rest of
  // this log can and cannot mean.
  const basisSaid = theirBasis === 'v1-report'
    ? 'their full report'
    : `their v2 basis (${theirDeadUrls.size} dead URL(s) listed of ${out.corroboration.theirDeadCounted ?? '?'} counted; no statuses, no coverage)`;
  console.log(`Corroborated ${(ours.dead || []).length} dead result(s) against a vantage checked ${theirs.checkedAt} (${ageHours.toFixed(1)}h ago) — basis: ${basisSaid}.`);
  const agree = theirBasis === 'v1-report'
    ? 'BOTH vantages agree'
    : 'BOTH vantages agree (their basis lists the URL only)';
  for (const d of confirmed) console.log(`  ✗ ${d.slug}: ${d.url} — ${d.reason} · ${agree}`);
  for (const d of downgraded) console.log(`  ? ${d.slug}: ${d.url} — ${d.reason}`);
  // `unprobed` also fails the run, and printing nothing for it produced a log that read ✓ on a
  // run exiting 1 — a false green in the surface a person actually reads, in a repo whose stated
  // rule is that a false green is far worse than a false red. Corroboration cannot speak to these
  // either way: a URL that was never probed has no second opinion to compare against.
  for (const u of ours.unprobed || []) {
    console.log(`  ✗ ${u.slug}: declared "${u.value}" — ${u.reason}, so it was never probed and cannot be corroborated`);
  }
  const unprobedCount = (ours.unprobed || []).length;
  if (!confirmed.length && !downgraded.length && !unprobedCount) {
    // "Neither vantage reported a dead dataset" was printed whenever OURS reported none, whatever
    // the other side said — so a run where the other vantage listed dead URLs this one did not
    // reach read as a clean night on both networks. Predates the v2 work and is wrong under either
    // basis; the only asymmetry v2 adds is that the other side's count is all there is to quote.
    console.log(theirDeadUrls.size
      ? `  ✓ nothing this vantage probed came back dead; the other vantage reported ${theirDeadUrls.size} dead URL(s) that this one did not`
      : '  ✓ neither vantage reported a dead dataset');
  } else if (!confirmed.length && !unprobedCount) {
    console.log(`  ✓ nothing survives corroboration — ${downgraded.length} downgraded to inconclusive`);
  } else if (!confirmed.length) {
    console.log(`  ✗ nothing survives corroboration, but ${unprobedCount} declared dataset(s) were never probed — that is its own failure`);
  }
}

process.exitCode = (confirmed.length || (out.unprobed || []).length) ? 1 : 0;
