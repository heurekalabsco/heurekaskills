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
// TWO SHAPES ARE ACCEPTED AS `--theirs`, AND ONLY ONE AS `--ours`.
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
// HOW THE TWO SHAPES ARE KEPT APART, and why it is a data structure rather than a set of guards.
// The first version of the v2 work chose a path and left the rest of the file reading full-report
// fields off whichever object arrived: `theirs.okUrls` decided whether coverage was known,
// `theirs.inconclusive` was spread into the seen-set, `theirs.dead` fed the blanket-failure guard.
// A v2 basis that happened to carry one of those keys — by a future publisher change, or by an
// edited issue body — was then read as evidence it cannot be, and three separate defects fell out
// of that one shape: an injected `okUrls` flipped `theirCoverageKnown` to true on a basis that has
// no such list; an `inconclusive: [null]` reached the spread and threw, exiting 1, which is this
// script's "a dataset is confirmed dead" signal; and a basis contradicting its own published
// completeness arithmetic downgraded three real deaths and exited 0.
//
// So the shape is detected ONCE and immediately normalised into a view — `v1View` or `v2View` —
// that exposes only what that shape can support. Everything after that point reads the view and
// never the raw object, which makes reading a v1-only field off a v2 basis unexpressible rather
// than merely wrong. Each view also validates its OWN fields, so a field one shape does not use
// cannot refuse the other (see v2 basis fields vs. #725 round 2, finding 4).
//
// AND THE DETECTION ITSELF READS A DECLARATION, not which keys exist. Keying it on
// `Array.isArray(theirs.dead)` made the dispatch its own bypass: adding `dead: []` to the published
// basis selected the v1 path and skipped every v2 check in one move. The v2 basis is a GitHub issue
// body that anyone with write access can edit, so "no producer emits both keys" says nothing about
// what arrives. See the dispatch in adjudicate().
//
// Usage:
//   node scripts/corroborate.js --ours <report.json> --theirs <report.json> [--json]
//   node scripts/corroborate.js --ours - --theirs ci.json          # `-` reads stdin
//
// Exit 0 nothing to act on · 1 at least one corroborated dead, OR a declared dataset that was
// never probed · 2 refused to run.
import fs from 'node:fs';
// The publisher's own rules for what it will put in `deadUrls`, IMPORTED rather than copied. A
// reader that accepts a string the publisher would have filtered is reading something no publisher
// produced, and two copies of a regex are two regexes: liveness-basis.js already learned that the
// `--only-urls` line limits had to be pinned by a test because a paraphrase drifts. Importing is
// one step better than copying — there is only one object. Safe to import: that file runs its CLI
// only when it IS the entry point.
//
// `MAX_DEAD_URLS` and `BODY_MAX` are the publisher's bounds on the LIST rather than on a member,
// and they are read here for the same reason: past either one the publisher publishes no list at
// all, so a list over either bound is a list no run of it emitted. See validateDeadUrls.
import { HTTPS_URL, MAX_URL_CHARS, LONE_SURROGATE, MAX_DEAD_URLS, BODY_MAX } from './liveness-basis.js';
// The request-identity rules (#717), shared with the basis publisher so the two cannot disagree about
// what a well-formed report is; and what the registry declares, for the v2 join (see declaredProbeUrls).
import { reportIdentityFault, listSkillDirs, parseDatasetProbes, normaliseEol } from './lib.js';
import yaml from 'js-yaml';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

// Read and parse. NOTHING about shape is decided here, deliberately. It used to pre-validate the
// union of both shapes' array fields before anything chose a shape, which made a field belonging to
// one shape refuse a report of the other: a v1 report carrying a stray non-array `deadUrls` — a key
// a full report has no use for — was confirmed before this change and refused after it, a change in
// the v1 ACCEPT direction that this file had promised not to make. Validation now lives in the
// view that uses the field.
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
  if (report === null || typeof report !== 'object' || Array.isArray(report)) {
    die(`${label} report at ${path} is not a JSON object — refusing rather than guessing at a malformed report`);
  }
  return report;
}

const describe = (v) => (Array.isArray(v) ? `an array of ${v.length}` : v === null ? 'null' : `a ${typeof v}`);

// Positive integers only, and NaN must not degrade to "no limit". Same rule as check-egress.js:
// a guard that silently becomes a no-op on a bad value is worse than no guard.
if (!Number.isFinite(MAX_AGE_HOURS) || MAX_AGE_HOURS <= 0) {
  die(`CORROBORATE_MAX_AGE_HOURS must be a positive number; got "${process.env.CORROBORATE_MAX_AGE_HOURS}"`);
}
if (!Number.isFinite(MAX_GAP_HOURS) || MAX_GAP_HOURS <= 0) {
  die(`CORROBORATE_MAX_GAP_HOURS must be a positive number; got "${process.env.CORROBORATE_MAX_GAP_HOURS}"`);
}

// ---------------------------------------------------------------------------
// Validation, per shape. Each function validates exactly the fields the view built from it reads.

// Every array a full report contributes, AND the members inside the row arrays. `|| []` defends
// against null and undefined but NOT against a wrong type, so `inconclusive: {}` used to reach a
// spread and throw an unhandled TypeError — which exits 1, and 1 is this script's "corroborated
// dead" signal. The member check is the same failure one level in: `inconclusive: [null]` IS an
// array, so the type check passed it, and `.map((d) => d.url)` then threw on the null member. Both
// are malformed reports and both must refuse, because a caller reading only the exit code cannot
// tell a crash from a verdict.
// `recovered` joined this list with #693, when the blanket-failure guard began reading it. Before
// that this file only passed it through, and the issue that left it unread said so: if a future
// change reads it, validate it, because `recovered: {}` or `[null]` threw and exited 1.
const ROW_ARRAYS = ['dead', 'inconclusive', 'unprobed', 'recovered'];
function validateFullReport(r, label) {
  for (const field of [...ROW_ARRAYS, 'okUrls']) {
    if (r[field] !== undefined && !Array.isArray(r[field])) {
      die(`${label} report has a ${field} that is not an array — refusing rather than guessing at a malformed report`);
    }
  }
  // A row is read for `url`, `slug`, `status` and `reason`. Anything that is not an object has
  // none of them, and reading one off it either throws or silently yields undefined.
  for (const field of ROW_ARRAYS) {
    (r[field] || []).forEach((row, i) => {
      if (row === null || typeof row !== 'object' || Array.isArray(row)) {
        die(`${label} report has a ${field} entry at index ${i} that is not a row object (got ${describe(row)})`
          + ' — refusing rather than guessing at a malformed report');
      }
    });
  }
  // `okUrls` members are deliberately NOT type-checked. The set they build is only ever read with
  // `.has(url)` against a string, so a non-string member cannot match, cannot throw, and cannot
  // produce a wrong answer — it behaves exactly as if it were absent. Refusing on it would change
  // what this file accepts on the v1 path to buy a guard with nothing behind it, which is the
  // trade finding 4 of #725 round 2 was about.
  //
  // A RECOVERED ROW IS READ FOR THREE FIELDS, and each is checked rather than coerced. Its `url`
  // names the host the blanket guard counts, so it must be a string — a row with no host would be
  // counted under some made-up one or not at all, and either moves the count. `firstStatus` and
  // `firstReason` name the status it first failed with, which is the status it is counted under;
  // check-datasets.js writes a number or nothing for the first and a string or nothing for the
  // second (see applySettle in lib.js).
  (r.recovered || []).forEach((row, i) => {
    const bad = typeof row.url !== 'string' ? 'a url that is not a string'
      : (row.firstStatus !== undefined && row.firstStatus !== null && !Number.isInteger(row.firstStatus))
        ? 'a firstStatus that is not an integer'
        : (row.firstReason !== undefined && row.firstReason !== null && typeof row.firstReason !== 'string')
          ? 'a firstReason that is not a string' : null;
    if (bad) {
      die(`${label} report has a recovered entry at index ${i} with ${bad}`
        + ' — refusing rather than counting a row the blanket-failure guard cannot place');
    }
  });

  // A DEAD ROW WITH NO URL IS REFUSED. The URL is the join key: two rows with no `url` on two sides
  // joined on `undefined` and confirmed each other with exit 1 — the code for a confirmed death — and
  // two empty strings, two blank strings, or two equal numbers, would do the same. Pre-existing on
  // main, and refused here because exit 1 is reserved for a verdict.
  //
  // `status` AND `reason` ARE CHECKED TOO, because a confirmation quotes them and the blanket test
  // keys on them: a row whose reason is a nested object could flip `--json` between a verdict and a
  // serialiser fault depending on which duplicate row was quoted (#736 audit round 2).
  (r.dead || []).forEach((row, i) => {
    if (typeof row.url !== 'string' || row.url.trim() === '') {
      die(`${label} report has a dead entry at index ${i} with no url string (got ${describe(row.url)})`
        + ' — refusing: a death with no URL has nothing to corroborate against, and joining on an absent'
        + ' key confirms one absent key with another');
    }
    if (row.status !== undefined && row.status !== null && !Number.isInteger(row.status)) {
      die(`${label} report has a dead entry at index ${i} whose status is not an integer (got ${describe(row.status)})`
        + ' — refusing rather than quoting or counting a status no checker wrote');
    }
    if (row.reason !== undefined && row.reason !== null && typeof row.reason !== 'string') {
      die(`${label} report has a dead entry at index ${i} whose reason is not a string (got ${describe(row.reason)})`
        + ' — refusing rather than quoting a reason no checker wrote');
    }
  });
  // AN UNPROBED ROW FAILS THE RUN ON ITS OWN (exit 1), so it must at least name a skill and a reason.
  // `unprobed: [{}]` exited 1 with nothing to name — a verdict about no dataset. `value` is not
  // checked: the renderer cases below rely on a value the prose cannot print, and a bad value is
  // still a named failure.
  (r.unprobed || []).forEach((row, i) => {
    if (typeof row.slug !== 'string' || row.slug === '' || typeof row.reason !== 'string' || row.reason === '') {
      die(`${label} report has an unprobed entry at index ${i} without a slug and a reason`
        + ' — refusing rather than failing the run for a declaration it cannot name');
    }
  });

  // THE REQUEST-IDENTITY FIELDS (#717): `request` on any row in the producer's exact format (not the
  // string "default", which is this file's name for an absent field), `okRequests` well formed, and no
  // row naming a request in a report that does not declare identity. One function in lib.js, which
  // the basis publisher runs too, so a report refused here cannot be published as a basis that
  // confirms.
  const identityFault = reportIdentityFault(r);
  if (identityFault) die(`${label} report ${identityFault}`);
}

// THE REQUEST A ROW ANSWERS, for the join (#717). Validated above, so this is a string or undefined.
// The default probe has no identity string in a report, by design — see requestIdentity in lib.js —
// so it is named here, once.
const DEFAULT_REQUEST = 'default';
const requestOf = (row) => (row.request === undefined ? DEFAULT_REQUEST : row.request);

// WHETHER A REPORT CARRIES REQUEST IDENTITY AT ALL (#717, and the transition it needs). A report from
// before #717 has no `okRequests` key, and its rows carry no `request` — but that does NOT mean every
// row was a default probe: the checker already sent gnomad's approved POST and stripped its identity
// before writing the row. So such a report is request-UNKNOWN, not request-default.
//
// When either side is request-unknown, the join is on the URL alone, exactly as it was before #717 —
// otherwise an old record of the POST and a new record of the same POST read as "different
// requests" and a real death is downgraded. This is transitional: once both vantages run a checker
// that writes `okRequests`, every comparison joins on (url, request) and #717's protection holds.
const carriesIdentity = (r) => Array.isArray(r.okRequests);

// EVERY URL THE CURRENT REGISTRY ASKS WITH A NON-DEFAULT REQUEST, read from the skills themselves —
// the same frontmatter, DATASET_URL_RE filter and parser check-datasets.js uses. Needed only against a
// v2 basis, which names no request: a URL listed there could be a failure of any request any skill
// asks of it, so it can confirm nothing at a URL some skill asks with a declared probe (#736 audit,
// round 2: a published POST failure confirmed a local default-probe failure). Read lazily, once.
//
// Fails closed. A registry this script cannot read is not a registry with no declared probes.
let declaredProbeUrlsCache = null;
function declaredProbeUrls() {
  if (declaredProbeUrlsCache) return declaredProbeUrlsCache;
  // CORROBORATE_SKILLS_DIR exists for the selftest's unreadable-registry case; nothing else sets it.
  const skillsDir = process.env.CORROBORATE_SKILLS_DIR
    || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills');
  const slugs = listSkillDirs(skillsDir);
  if (!slugs.length) {
    die(`cannot read the registry at ${skillsDir} — refusing. A v2 basis names no request, so whether a listed`
      + ' URL is asked with a declared probe has to be read from the skills, and none were found.');
  }
  const urls = new Set();
  for (const slug of slugs) {
    let raw;
    try { raw = fs.readFileSync(path.join(skillsDir, slug, 'SKILL.md'), 'utf8'); } catch { continue; }
    let fm;
    try { fm = yaml.load(normaliseEol(raw).match(/^---\s*\n([\s\S]*?)\n---/)?.[1] ?? '') ?? {}; } catch { continue; }
    if (fm.dataset_probes === undefined) continue;
    // ANY entry naming a URL counts, valid or not: a declaration the parser refuses is still a skill
    // saying this URL is asked some other way, and the cost of over-counting is an inconclusive.
    const declared = Array.isArray(fm.datasets) ? fm.datasets : [];
    for (const [url] of parseDatasetProbes(fm.dataset_probes, declared).probes) urls.add(url);
    for (const e of Array.isArray(fm.dataset_probes) ? fm.dataset_probes : []) {
      if (e && typeof e === 'object' && typeof e.url === 'string') urls.add(e.url.trim());
    }
  }
  declaredProbeUrlsCache = urls;
  return urls;
}
const sayRequest = (req) => (req === DEFAULT_REQUEST ? 'the default probe' : req);

// Every (url -> set of requests) a full report says it asked: dead, inconclusive, and answered.
// An `okUrls` entry is the default probe unless an `okRequests` entry accounts for it, which is
// what makes a report from before `okRequests` existed read exactly as it always did.
function requestsAsked(r, known = carriesIdentity(r)) {
  const reqOf = known ? requestOf : () => DEFAULT_REQUEST;
  const ways = new Map();
  const add = (url, req) => {
    if (!ways.has(url)) ways.set(url, new Set());
    ways.get(url).add(req);
  };
  for (const row of [...(r.dead || []), ...(r.inconclusive || [])]) add(row.url, reqOf(row));
  const declaredOk = new Map();
  for (const e of known ? (r.okRequests || []) : []) {
    add(e.url, e.request);
    declaredOk.set(e.url, (declaredOk.get(e.url) || 0) + 1);
  }
  const okCount = new Map();
  for (const u of r.okUrls || []) okCount.set(u, (okCount.get(u) || 0) + 1);
  for (const [u, n] of okCount) if (n > (declaredOk.get(u) || 0)) add(u, DEFAULT_REQUEST);
  return ways;
}

// SAFE integers: past 2**53 an integer is not exact, and the completeness identity below then
// compares rounded sums — one listed URL plus `deadUrlsFiltered: 2**53` "equalled" `counts.dead:
// 2**53` and the listed URL confirmed (#736 audit round 2, also on main).
const isCount = (v) => Number.isSafeInteger(v) && v >= 0;

// A published `deadUrls` list, checked against the rules its own publisher applied when building
// it. Returns the distinct URL set.
//
// Each member is the join key, so a member the publisher would have filtered is not a URL that
// fails to match — it is a basis whose integrity is unknown. Refuse rather than drop it: a dropped
// member downgrades a real death to inconclusive without anyone being told the list was short, and
// `deadUrlsFiltered` is the field that exists to make exactly that visible.
function validateDeadUrls(list) {
  // THE LIST MUST BE ONE THE PUBLISHER COULD HAVE PUBLISHED, not merely one whose arithmetic adds
  // up. The completeness identity below is necessary and NOT sufficient, measured twice: a list of
  // 401 distinct URLs, and a list whose URLs alone run past 60,000 characters, each satisfied the
  // identity and each confirmed a death — and `basisSummary` omits both, because it publishes no
  // list at all past MAX_DEAD_URLS distinct URLs and again when the body will not fit BODY_MAX.
  // The arithmetic says the list accounts for every dead row; it cannot say the list was publishable.
  if (list.length > MAX_DEAD_URLS) {
    die(`theirs basis lists ${list.length} dead URLs, over the ${MAX_DEAD_URLS} distinct URLs the publisher`
      + ' will list — past that bound it publishes no list at all and sets deadUrlsOmitted, so refusing'
      + ' rather than joining on a list no publisher produced');
  }
  const seen = new Set();
  let chars = 0;
  list.forEach((u, i) => {
    if (typeof u !== 'string') {
      die(`theirs basis has a deadUrls entry at index ${i} that is not a string (a ${u === null ? 'null' : typeof u})`
        + ' — refusing rather than guessing at a malformed basis');
    }
    // HTTPS_URL is the publisher's filter and rejects '' and anything with whitespace or a
    // non-https scheme. A URL the publisher would not have listed did not come from the publisher.
    if (!HTTPS_URL.test(u)) {
      die(`theirs basis has a deadUrls entry at index ${i} that is not a re-probable https URL`
        + ` (${u === '' ? 'the empty string' : `${u.length} characters`}) — the publisher filters these into`
        + ' deadUrlsFiltered and never lists one, so refusing rather than joining on a key no publisher produced');
    }
    if (u.length > MAX_URL_CHARS) {
      die(`theirs basis has a deadUrls entry at index ${i} of ${u.length} characters, over the ${MAX_URL_CHARS}`
        + ' the publisher will list — refusing rather than joining on a key no publisher produced');
    }
    if (LONE_SURROGATE.test(u)) {
      die(`theirs basis has a deadUrls entry at index ${i} holding an unpaired surrogate, which the publisher`
        + ' filters as not transportable — refusing rather than joining on a key no publisher produced');
    }
    // The publisher de-duplicates into `seen` and counts the rest in `deadUrlsDuplicate`, so a
    // published list never repeats a URL. A repeat matters beyond tidiness: the join collapses it
    // into a Set while the completeness arithmetic below counts the array, so one duplicate buys
    // one row of slack in an identity whose whole job is to have none.
    if (seen.has(u)) {
      die(`theirs basis lists the deadUrls entry at index ${i} twice — the publisher de-duplicates and counts`
        + ' repeats in deadUrlsDuplicate, so a repeated entry is not a basis this reader can check for completeness');
    }
    seen.add(u);
    chars += u.length;
  });
  // The published body embeds every listed URL verbatim inside its own JSON block, so the body is
  // at least as long as the URLs in it — a list whose URLs alone exceed BODY_MAX cannot have fitted
  // a body the publisher would send, and the publisher drops the list and sets `deadUrlsOmitted`
  // rather than exceed it. Bounding the CHARACTERS rather than re-rendering the body keeps this a
  // necessary condition only, which is what stops it ever refusing a list that was published: every
  // published list satisfies it, because body.length >= chars and body.length <= BODY_MAX.
  if (chars > BODY_MAX) {
    die(`theirs basis lists dead URLs running to ${chars} characters, more than the whole ${BODY_MAX}-character`
      + ' body the publisher will publish — it drops the list and sets deadUrlsOmitted rather than exceed'
      + ' that bound, so refusing rather than joining on a list no publisher produced');
  }
  return seen;
}

// ---------------------------------------------------------------------------
// The two views. Each carries ONLY what its shape can support, and downstream code reads nothing
// else. Same keys on both except `keyedBy`, which only a full report can supply and which the join
// reads behind `requestsKnown`.
//
//   basis          which shape adjudicated, for the output and the log
//   checkedAt      the other vantage's timestamp, as published
//   deadUrls       Set of URL strings that vantage found dead, whatever it asked
//   requestsKnown  whether it has per-row evidence at all. v1: true. v2: false — URL strings only
//   identity       whether it carries request identity (an `okRequests` array). v2: false
//   keyedBy(known) v1 only: { deadRow: Map url -> Map request -> [rows], seen: Map url -> Set of
//                  requests reached or unreadable }, keyed on requests when `known`, else on the
//                  URL alone. The join key (#717), and the rows a confirmation quotes
//   deadRows       the rows themselves, for the blanket-failure guard. v2: null (it has none)
//   recoveredRows  recovered rows at the status they first failed with (#693). v2: null
//   coverageKnown  whether it can say WHICH URLs answered. v2: false, unconditionally
//   probed         how many datasets it probed, or null
//   deadReported   how many dead rows it FOUND — not how many it listed
//   unlistedDead   dead rows it counted and could not list. v1: null (it lists every row)
//   duplicateDead  dead rows whose URL another row already listed. v1: null

function v1View(t) {
  validateFullReport(t, 'theirs');
  const rows = t.dead;
  // JOINED ON (url, request), NOT ON THE URL ALONE (#717). Keyed on the URL, a declared-probe POST
  // failure was "confirmed" by a default-probe failure at the same URL, and by another skill's GET
  // failure there — two vantages agreeing about a URL without having asked it the same question.
  //
  // Built for a MODE because whether requests are compared depends on both reports, not on this one:
  // when either side predates request identity the join is on the URL alone (see carriesIdentity).
  //
  // EVERY ROW AT A KEY IS KEPT, in an array. Two skills sharing a URL are two rows at one key, and a
  // Map holding only the last of them made the verdict depend on the order of the rows: one 404 and
  // one 410 at one key gave exit 1 in one order and exit 2 in the other. The join reads all of them
  // and decides by a rule that does not depend on order — see `counterpart` and the blanket test.
  const keyedBy = (known) => {
    const reqOf = known ? requestOf : () => DEFAULT_REQUEST;
    const deadRow = new Map();
    for (const d of rows) {
      if (!deadRow.has(d.url)) deadRow.set(d.url, new Map());
      const atUrl = deadRow.get(d.url);
      const req = reqOf(d);
      if (!atUrl.has(req)) atUrl.set(req, []);
      atUrl.get(req).push(d);
    }
    return { deadRow, seen: requestsAsked(t, known) };
  };
  return {
    basis: 'v1-report',
    checkedAt: t.checkedAt,
    deadUrls: new Set(rows.map((d) => d.url)),
    requestsKnown: true,
    identity: carriesIdentity(t),
    keyedBy,
    deadRows: rows,
    // Deaths its settle pass cleared, at the status they first failed with: what the blanket guard
    // adds to `deadRows` to see a blanket the settle pass partly cleared (#693).
    recoveredRows: recoveredAsRows(t),
    // Every URL the other vantage looked at and did NOT call dead. Needed to tell "they saw it and
    // it was fine" from "they never saw it at all" — those are different, and only the first is
    // evidence. `okUrls` is the load-bearing entry, and check-datasets.js only began emitting it
    // alongside this file. Before that this set could hold nothing but dead-and-inconclusive URLs
    // — the one category it exists to exclude — so a URL the other vantage had fetched
    // successfully came back as "not in their report": the exact inverse of the truth, in the
    // field a human uses to decide which network to distrust.
    //
    // Per request since #717, and built by `keyedBy` above for the same reason: "they reached it" is
    // only a disagreement with our failure when they reached it with the request we failed on.
    // Whether the other report can speak to coverage at all. Without `okUrls` it cannot, and
    // saying "they did not probe this" on that basis would be a guess dressed as a finding.
    coverageKnown: Array.isArray(t.okUrls),
    probed: typeof t.datasets === 'number' && Number.isFinite(t.datasets) ? t.datasets : null,
    deadReported: rows.length,
    unlistedDead: null,
    duplicateDead: null,
  };
}

function v2View(t) {
  // `deadUrlsOmitted` is the one boolean a consumer branches on, so it is a boolean or it is
  // nothing. `"true"`, the string, is neither true nor false: it slipped past the `=== true` test
  // below and the basis was then read as though a complete list had been published. Same failure
  // and same fix as `ok` in liveness-basis.js — a field this load-bearing is not a field to coerce.
  if (t.deadUrlsOmitted !== undefined && typeof t.deadUrlsOmitted !== 'boolean') {
    die(`theirs basis has a deadUrlsOmitted that is not a boolean (got ${describe(t.deadUrlsOmitted)})`
      + ' — refusing rather than reading it as neither true nor false. It is the one flag that says'
      + ' whether a list was published at all.');
  }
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
  // A `dead[]` HERE MEANS THE BODY CONTRADICTS ITS OWN DECLARATION, and that is the only way to
  // arrive holding one: dispatch sends a body carrying a `dead[]` to the full-report view unless the
  // body declares itself a summary, so this branch is reachable from a declared body and nothing
  // else. `rows.complete: false` with `rows.artifact` says the rows are NOT in this body; a `dead[]`
  // beside that statement is ambiguous provenance, and ambiguous provenance is not knowledge.
  // Reading the rows would skip every check this view applies; reading the list would ignore rows
  // the body offers. Fail closed, which is what every other "I cannot do this safely" here does.
  if (Array.isArray(t.dead)) {
    die(`theirs body declares itself a v2 liveness basis (rows.complete: false, with rows.artifact naming`
      + ` the artifact that holds the rows) and also carries a dead[] of ${t.dead.length} row(s) — refusing.`
      + ' No publisher emits both: basisSummary states that the rows are NOT in this body, so a body'
      + ' contradicting its own statement about what it carries has ambiguous provenance. Use the run'
      + ' artifact, or treat this run as giving you no corroborator and say so.');
  }
  // Otherwise `dead` is not an array. If it is PRESENT and not an array, that is a malformed report
  // whichever shape it claims to be, and reading it as "this side carries no rows" would be reading
  // a type error as an absence.
  if (t.dead !== undefined) {
    die(`theirs report has a dead that is not an array (got ${describe(t.dead)})`
      + ' — refusing rather than reading a malformed full report as a v2 basis carrying no rows');
  }
  // Present and the wrong type refuses ON TYPE rather than falling through to "neither shape": a
  // reader told "no deadUrls[] array" about a body that HAS the key learns the wrong thing, and the
  // two cases are indistinguishable by exit code.
  if (t.deadUrls !== undefined && !Array.isArray(t.deadUrls)) {
    die(`theirs report has a deadUrls that is not an array (got ${describe(t.deadUrls)})`
      + ' — refusing rather than guessing at a malformed basis');
  }
  if (!Array.isArray(t.deadUrls)) {
    die('theirs report has neither a dead[] array (a check-datasets.js --json report)'
      + ' nor a deadUrls[] array (a ci-liveness v2 basis) — refusing rather than reading an absent'
      + ' list as "nothing died"');
  }
  const deadUrls = validateDeadUrls(t.deadUrls);

  // THE PUBLISHER'S OWN COMPLETENESS INVARIANT, CHECKED. The body states it in `rows.note`:
  // "When a list is published, deadUrls.length + deadUrlsFiltered + deadUrlsDuplicate equals
  // counts.dead." basis-selftest.js asserts it on the producing side; nothing asserted it on the
  // reading side, so a basis that contradicted itself was believed. Measured: with `counts.dead: 1`,
  // an empty `deadUrls` and both counters zero, three genuinely dead URLs were downgraded and the
  // run exited 0 — a clean night off a body whose own arithmetic said a death was missing from its
  // list. A list that does not account for every dead row is not a complete list, and "complete"
  // is the only reason absence from it is allowed to mean anything.
  const counts = t.counts !== null && typeof t.counts === 'object' && !Array.isArray(t.counts) ? t.counts : null;
  const counted = counts ? counts.dead : undefined;
  for (const [name, value] of [['counts.dead', counted], ['deadUrlsFiltered', t.deadUrlsFiltered], ['deadUrlsDuplicate', t.deadUrlsDuplicate]]) {
    if (!isCount(value)) {
      die(`theirs basis publishes a dead-URL list but its ${name} is not a count (got ${describe(value)})`
        + ' — refusing. Without all three this reader cannot check the completeness identity the basis'
        + ' itself states, and an unchecked list is not a complete one.');
    }
  }
  const accounted = t.deadUrls.length + t.deadUrlsFiltered + t.deadUrlsDuplicate;
  if (!Number.isSafeInteger(accounted)) {
    die(`theirs basis counts add up past ${Number.MAX_SAFE_INTEGER}, where integers are not exact — refusing`
      + ' rather than checking the completeness identity on a rounded sum');
  }
  if (accounted !== counted) {
    die(`theirs basis contradicts its own completeness identity: deadUrls.length ${t.deadUrls.length}`
      + ` + deadUrlsFiltered ${t.deadUrlsFiltered} + deadUrlsDuplicate ${t.deadUrlsDuplicate} = ${accounted},`
      + ` but counts.dead is ${counted} — refusing. The basis publishes that identity in its own rows.note,`
      + ` and ${Math.abs(counted - accounted)} dead row(s) are ${counted > accounted ? 'unaccounted for' : 'accounted for twice'}.`
      + ' Absence from the list only means something when the list accounts for every dead row.');
  }
  // A DUPLICATE IMPLIES A LISTED ORIGINAL, and the identity above cannot see that. The publisher
  // counts a repeat only when the URL is already in its own `seen` set, which means that URL IS in
  // the list — so a duplicate count above zero with an empty list is a pair of numbers no run of it
  // produces. Measured: `deadUrls: []`, `deadUrlsDuplicate: 1`, `counts.dead: 1` satisfies the
  // identity exactly and downgraded three real deaths to exit 0, off a list that accounts for its
  // one missing row with a repeat of nothing.
  if (t.deadUrlsDuplicate > 0 && t.deadUrls.length === 0) {
    die(`theirs basis reports ${t.deadUrlsDuplicate} duplicate dead URL(s) and lists none — the publisher`
      + ' counts a repeat only of a URL it has already listed, so an empty list cannot have duplicates.'
      + ' Refusing: the completeness identity holds here and the list still accounts for nothing.');
  }

  return {
    basis: 'v2-liveness-basis',
    checkedAt: t.checkedAt,
    deadUrls,
    // A v2 basis is joined on `deadUrls` and on nothing else. NOT on `deadSample`: its own
    // publisher writes in the body that the sample "is a capped excerpt for human eyes and is
    // never a corroboration basis", and the cap is the reason — ten rows out of up to four
    // hundred, taken from the front of a list built in skills-directory order, so reading it for a
    // verdict would confirm the first ten deaths and silently downgrade the rest on every run.
    // There is no field here that could carry it.
    //
    // NOR DOES IT NAME A REQUEST. `deadUrls` is URL strings, so this basis cannot say which request
    // found a URL dead. The join below handles that from OUR side: see `oursAsked`.
    requestsKnown: false,
    identity: false,
    // No rows at all, so the blanket-failure guard has nothing to test on this side. Said as a
    // null rather than an empty array, because an empty array reads as "tested, nothing found".
    deadRows: null,
    // No recovered rows either: `counts.recovered` is a number. Null for the same reason as above.
    recoveredRows: null,
    // EMPTY BY CONSTRUCTION, and deliberately so: this basis publishes no `okUrls` and no
    // `inconclusive[]`, so it names no URL as reached and none as unreadable. Adding `deadUrls` to
    // it would change nothing — a URL in `deadUrls` is confirmed below and never reaches the
    // branches that read this set — and would read as if the basis had said something about
    // coverage. It said nothing. (The per-request `seen` a full report builds with `keyedBy` has no
    // equivalent here for the same reason.)
    // FALSE FOR EVERY v2 BASIS, UNCONDITIONALLY, and that is the honest answer rather than a gap to
    // fill. This was `Array.isArray(theirs.okUrls)` on whichever object arrived, so injecting a
    // top-level `okUrls` into a v2 basis flipped it to true — a claim about which URLs that
    // vantage reached, off a shape that has no such list. `counts.okUrls` is published and says
    // how MANY URLs answered; it can never say WHICH, and a verdict about one URL needs which.
    // Coverage is in the run artifact, where the v1 view reads it true.
    coverageKnown: false,
    probed: typeof t.datasets === 'number' && Number.isFinite(t.datasets) ? t.datasets : null,
    // What that vantage FOUND dead, which is not what it listed. The log's all-clear used to turn
    // on the listed count, so a basis reporting one death it could not list read as a clean night
    // on both networks.
    deadReported: counted,
    // Dead rows the other vantage counted but could not list: no `url`, a URL its body cannot
    // carry, or one that cannot survive the text the consumer reads. They matter here because
    // their absence from `deadUrls` is NOT evidence that the other vantage reached the URL — it is
    // evidence that the other vantage could not publish what it found. Only `deadUrlsFiltered` has
    // that effect; `deadUrlsDuplicate` rows are each represented by a URL that IS listed.
    unlistedDead: t.deadUrlsFiltered,
    duplicateDead: t.deadUrlsDuplicate,
  };
}

// ---------------------------------------------------------------------------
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
const statusKey = (status, reason) => (status ? `HTTP ${status}` : (reason || 'unknown'));

// Every status on which these rows fail across enough unrelated hosts to be a signature, in the
// order first seen: Map status -> hosts.
const hostOf = (url) => {
  try { return new URL(url).host; } catch { return String(url); }
};
// The hostname alone, lower-cased and without a port: alternate ports on one host are one host.
const hostnameOf = (url) => {
  try { return new URL(url).hostname.toLowerCase(); } catch { return String(url).toLowerCase(); }
};
const thresholdFor = (status) => (PATH_LEVEL_STATUSES.has(Number(status.replace(/^HTTP /, ''))) ? PATH_LEVEL_HOSTS : 3);
// Map status -> Set of hosts these rows fail on with that status.
function hostsByStatus(rows) {
  const byStatus = new Map();
  for (const d of rows || []) {
    const status = statusKey(d.status, d.reason);
    if (!byStatus.has(status)) byStatus.set(status, new Set());
    byStatus.get(status).add(hostOf(d.url));
  }
  return byStatus;
}
function blanketStatuses(rows) {
  const firing = new Map();
  for (const [status, hosts] of hostsByStatus(rows)) {
    if (hosts.size >= thresholdFor(status)) firing.set(status, [...hosts]);
  }
  return firing;
}
function blanketFailureSignature(rows) {
  const [first] = blanketStatuses(rows);
  return first ? { status: first[0], hosts: first[1] } : null;
}

// A recovered row as the row it was on the first pass: same URL, the status it first failed with.
function recoveredAsRows(r) {
  return (r.recovered || []).map((x) => ({ url: x.url, status: x.firstStatus, reason: x.firstReason, request: x.request }));
}

// ---------------------------------------------------------------------------
// EVERYTHING IS COMPUTED BEFORE ANYTHING IS PRINTED, and the exit code is set last. The log used to
// be written as it was decided, so a throw after the headline left a half-written log and an exit
// of 1 — the code that means "a dataset is confirmed dead" in these workflows. The nightshift and
// the liveness workflow both read that code alone, so a crash was indistinguishable from a verdict.
// Now a throw cannot reach the printing step at all, and the catch at the bottom turns an
// unexpected one into the exit 2 every other "I cannot do this safely" uses.
//
// THE EMITTING STEP IS INSIDE THAT CATCH TOO, which is the half this comment used to leave out:
// buffering only moves the hazard to whatever runs after the buffer, and `JSON.stringify` and the
// prose renderer both ran there, both outside the handler. See the try at the bottom of the file.
function adjudicate() {
  const ours = load('--ours', 'ours');
  const theirs = load('--theirs', 'theirs');

  // THE `--ours` SIDE IS ALWAYS A FULL REPORT. Every verdict this file issues originates in an
  // `ours.dead` row and is published with that row's slug, status and reason; a v2 basis carries
  // URL strings and nothing else, so there would be nothing to adjudicate and nothing to name in
  // the output.
  if (!Array.isArray(ours.dead)) {
    die('ours report has no dead[] array — that is not a check-datasets.js --json report.'
      + ' The --ours side must carry the full rows: a ci-liveness v2 basis publishes URL strings only,'
      + ' with no slug, status or reason to adjudicate.');
  }
  validateFullReport(ours, 'ours');

  // WHICH BASIS IS THE OTHER VANTAGE OFFERING? ANCHORED ON WHAT THE BODY DECLARES, not on which
  // keys happen to exist.
  //
  // This used to be `Array.isArray(theirs.dead) ? v1View : v2View`, chosen so the v1 accept path
  // would be provably unchanged. That was a bypass, and the reason is that the v2 basis lives in a
  // GitHub ISSUE BODY that anyone with write access can edit — defending against exactly that is why
  // the consumer has a provenance check at all. "No producer emits both keys" is a statement about
  // producers, not about inputs. Measured on the committed published basis: adding nothing but
  // `dead: []` turned exit 1 with three confirmations into exit 0 with three downgrades, and adding
  // one matching `dead` row to a clean basis produced a confirmation whose own `deadUrls` was empty
  // and whose `counts.dead` was zero. Presence of one key silently selected a path that skips every
  // v2 validation: `deadUrlsOmitted`, the URL filters, the publisher's bounds, the completeness
  // identity.
  //
  // So dispatch now reads the publisher's own statement about what the body carries. `basisSummary`
  // writes `rows.complete: false` with `rows.artifact` naming where the rows actually are, on every
  // run and in every branch; check-datasets.js emits no `rows` key at all. That is a declaration
  // rather than a side effect of which fields a hand-edit left behind.
  const declaresSummary = (t) => {
    const rows = t.rows;
    if (rows === null || typeof rows !== 'object' || Array.isArray(rows)) return false;
    const a = rows.artifact;
    return rows.complete === false && a !== null && typeof a === 'object' && !Array.isArray(a);
  };
  const declared = declaresSummary(theirs);

  // AMBIGUOUS PROVENANCE IS NOT KNOWLEDGE, so two dead-row sources fail closed rather than one of
  // them winning. It arrives two ways and gets the same answer to both. The first — a body that
  // declares it carries no rows and then carries a `dead[]` — is refused inside v2View, which is
  // where the declaration's meaning lives and the only view that body can reach. The second is here:
  // a full report's `dead[]` beside a basis's `deadUrls[]`, with nothing declaring either. Fail-closed
  // is the rule everywhere else in this script, and exit 2 is where every "I cannot do this safely"
  // goes.
  if (!declared && Array.isArray(theirs.dead) && Array.isArray(theirs.deadUrls)) {
    die(`theirs report carries both a dead[] of ${theirs.dead.length} row(s) and a deadUrls[] of`
      + ` ${theirs.deadUrls.length} URL(s) — refusing. A full report has no use for deadUrls and a basis`
      + ' has no rows, so a body with both offers two dead-URL sources that can disagree, and picking'
      + ' either one is a guess about which the sender meant.');
  }

  // THE DECLARATION DECIDES, and it decides first. A declared body goes to the v2 view whatever keys
  // it carries — which is the whole fix: `dead: []` can no longer select a path. A body that declares
  // nothing goes by what it carries, exactly as before. Reverting this line to
  // `Array.isArray(theirs.dead) ? v1View : v2View` sends a declared body carrying rows to the
  // full-report view and confirms off them, which is what three cases in the selftest now catch.
  const their = declared || !Array.isArray(theirs.dead) ? v2View(theirs) : v1View(theirs);

  // A report with no timestamp cannot be aged, and an un-ageable corroborator is exactly the thing
  // that vouches for a network it never measured. Refuse rather than assume it is fresh.
  // Both reports are aged, not just `theirs`. An earlier version checked only the corroborator,
  // which had it exactly backwards: every confirmed-dead entry originates in `ours.dead`, so a
  // stale `ours` produces stale *verdicts*, while a stale `theirs` only produces stale
  // corroboration. A 40-day-old `ours` was accepted and issued verdicts.
  const ageOf = (checkedAt, label) => {
    const stamp = Date.parse(checkedAt ?? '');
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
  const ourAgeHours = ageOf(ours.checkedAt, 'ours');
  const ageHours = ageOf(their.checkedAt, "other vantage's");

  // Two reports far apart in time are not two views of the same moment, and corroboration is a
  // claim about a moment. The designed cadence is an hour (CI at 07:00, the sweep at 08:00);
  // this bounds how far that may drift before the comparison stops meaning anything.
  const gapHours = Math.abs(ourAgeHours - ageHours);
  if (gapHours > MAX_GAP_HOURS) {
    die(`the two reports are ${gapHours.toFixed(1)}h apart (limit ${MAX_GAP_HOURS}h) — refusing. Corroboration is a claim about one moment, and these are two.`);
  }

  // AGAINST A v2 BASIS THIS GUARD CANNOT RUN ON THE OTHER VANTAGE, and that is a real weakening
  // rather than a thing the v2 change fixes. The signature is "N unrelated hosts failing on ONE
  // status", and a v2 basis publishes no statuses at all: `deadUrls` is URL strings, and
  // `deadSample` is capped at ten rows and is documented by its own publisher as never a
  // corroboration basis. A host count without statuses is a different test with no measured
  // threshold, and inventing one here is how a guard starts refusing good nights. So `ours` is
  // still checked — which is what stops a confirmation from a run whose own network was
  // blanket-failing — and the other side is checked only when it arrives as a full report.
  //
  // THE GAP IS REACHABLE WITH PUBLISHER-GENERATED INPUT, not only in principle. Measured: a
  // three-host HTTP 403 report refuses with exit 2 as a full report, and after liveness-basis.js
  // converts that same report to a v2 basis the overlapping URL is CONFIRMED and the run exits 1.
  // So the real scheduled workflow can produce a basis that walks past this guard. Filed with its
  // measurements and the cheapest fix (#724) rather than half-fixed here, because the fix needs a
  // threshold nobody has measured.
  for (const [rows, label] of [[their.deadRows, "the other vantage's"], [ours.dead, 'the ours']]) {
    if (rows === null) continue;
    const blanket = blanketFailureSignature(rows);
    if (blanket) {
      die(`${label} report has ${blanket.hosts.length} unrelated hosts (${blanket.hosts.join(', ')}) all failing with ${blanket.status} — that is the signature of that run's network, not of several datasets dying at once. Refusing: agreement between two networks is only evidence if both were working.`);
    }
  }

  // A BLANKET THE SETTLE PASS PARTLY CLEARED (#693). The guard above counts `dead` rows, and the
  // settle pass removes from `dead` every URL that answers on a second ask two minutes later. A
  // blanket failure is exactly what that partly clears: three 403s on unrelated hosts, one of which
  // answers the second time, leave two — under the threshold — and the guard above sees nothing.
  //
  // COUNTING THE RECOVERED ROWS INTO THE GUARD ABOVE WAS TRIED AND WITHDRAWN, because that guard
  // refuses the whole night. With both vantages showing three persistent 404s, three unrelated
  // 404 -> 200 flaps on one side moved the run from three confirmed deaths to no verdict at all: it
  // threw away deaths BOTH vantages had independently found.
  //
  // So the recovered rows are counted HERE, and what they decide is narrower: which confirmations
  // are independent. A confirmation is withheld only on positive evidence of a blanket COMMON to both
  // vantages, measured on the SAME FAILURES: other URLs (with the same request) that BOTH sides failed
  // with the same status as this one — dead, or recovered at the status they first failed with — on
  // at least the signature's threshold minus one distinct hostnames other than this URL's own. Put
  // the other way: this failure and the identical failures the two reports share are themselves a
  // blanket signature at the guard's own threshold (3 hostnames, 6 for 404 and 410).
  //
  // Why that threshold: it is the one the whole-night guard already uses for "past coincidence", asked
  // of the part the two reports share. Why the same failures and not the same hosts: two vantages
  // probe the same registry, so a shared egress failure fails the same URLs on both sides; flaps do
  // not repeat. Each looser measure was tried and refused deaths both vantages confirmed:
  //   - each side's blanket alone: one shared 404 plus five recovered 404s on hosts the two did not
  //     share refused the night, and a 404 here against a 410 there did too (#736 audit, round 1);
  //   - overlapping HOSTS: ours recovering /left and reaching /right on five hosts, theirs the
  //     reverse, counted as five shared hosts; and alternate ports on this URL's own host counted as
  //     unrelated hosts (round 2). Hostnames are now compared without port, and only identical
  //     failures count.
  //
  // A blanket on one side only is the flap case and always confirms: the other vantage's network was
  // not failing that way, it found the URL dead too, and that is the independent evidence
  // corroboration asks for.
  //
  // OFF FOR A LEGACY REPORT. When either side predates request identity (no `okRequests`), recovered
  // rows cannot be matched to the request that failed, and the comparison runs exactly as it did on
  // main. A v2 BASIS HAS NO RECOVERED ROWS AND NO STATUSES, so it shares no blanket with anything here,
  // and a confirmation against one stands as it did before. That is #724's gap, not a new one.
  const blanketRefused = [];

  // WHY THE OTHER VANTAGE COULD NOT HAVE LISTED *OUR* URL, if it could not. The same imported rules
  // its publisher applies when building `deadUrls`, run against the row this side is about to
  // downgrade — one function, both sides. A 2,049-character https URL passes validate.js's
  // declaration regex and is probed and found dead here, while `basisSummary` drops it into
  // `deadUrlsFiltered`: measured, the reader exited 0 with one downgrade that disclosed the filtered
  // COUNT and said nothing about which row it was. For a row our own side can see is unlistable,
  // absence from that list is not weak evidence, it is no evidence at all, and the row is nameable
  // — it is right here in `ours.dead`.
  const unlistableBy = (url) => {
    if (typeof url !== 'string' || url === '') return 'is not a URL string at all';
    if (!HTTPS_URL.test(url)) return 'is not a re-probable https URL';
    if (url.length > MAX_URL_CHARS) return `is ${url.length} characters, over the ${MAX_URL_CHARS} that basis lists`;
    if (LONE_SURROGATE.test(url)) return 'holds an unpaired surrogate that basis cannot transport';
    return null;
  };

  const confirmed = [];
  const downgraded = [];

  // EVERY REQUEST OUR SIDE ASKED, per URL. Needed only against a v2 basis, which lists URLs and no
  // requests: a URL match there identifies the request only when this side asked that URL one way.
  // Both vantages run the same registry within MAX_GAP_HOURS of each other, so one way here is one
  // way there. Asked two ways here — two skills sharing a URL, one with a declared probe — a listed
  // URL could be either failure, and nothing in that basis says which.
  const oursAsked = requestsAsked(ours);

  // THE JOIN MODE, decided once from both reports. Requests are compared when both carry request
  // identity; when either predates it the join is on the URL alone, as it was before #717 — see
  // carriesIdentity for why that is transitional rather than a weakening.
  const joinOnRequest = their.requestsKnown && their.identity && carriesIdentity(ours);
  const { deadRow: theirDead, seen: theirSeen } = their.requestsKnown
    ? their.keyedBy(joinOnRequest)
    : { deadRow: new Map(), seen: new Map() };

  // WHICH OF THEIR ROWS AT ONE KEY A CONFIRMATION QUOTES, decided without reference to row order: the
  // row from the same skill if there is one, else the first by (slug, status, reason). Two skills
  // sharing a URL are two rows at one key, and either is a real counterpart.
  //
  // In a LEGACY comparison the quoted row is the last at the URL, which is what main's Map kept, so
  // legacy output is unchanged. With identity on both sides it is decided without reference to row
  // order: the same skill's rows if there are any, else all of them, sorted by status then reason.
  // Every row was validated first (status an integer or absent, reason a string or absent), so the
  // choice cannot land on a row the serialiser or the prose then fails on.
  const byStatusThenReason = (a, b) => {
    const sa = Number.isInteger(a.status) ? a.status : Infinity;
    const sb = Number.isInteger(b.status) ? b.status : Infinity;
    if (sa !== sb) return sa < sb ? -1 : 1;
    const ra = a.reason ?? '';
    const rb = b.reason ?? '';
    return ra < rb ? -1 : ra > rb ? 1 : 0;
  };
  const counterpart = (rows, d) => {
    if (!joinOnRequest) return rows[rows.length - 1];
    const same = rows.filter((r) => r.slug === d.slug);
    return [...(same.length ? same : rows)].sort(byStatusThenReason)[0];
  };

  // THE COMMON-BLANKET TEST (#693), built once. Each side's failures keyed on (url, request), with
  // every status that side failed it with.
  const withholding = joinOnRequest && their.recoveredRows !== null;
  const failuresOf = (rows) => {
    const out = new Map();
    for (const f of rows) {
      const key = JSON.stringify([f.url, requestOf(f)]);
      if (!out.has(key)) out.set(key, { url: f.url, statuses: new Set() });
      out.get(key).statuses.add(statusKey(f.status, f.reason));
    }
    return out;
  };
  const ourFailures = withholding ? failuresOf([...ours.dead, ...recoveredAsRows(ours)]) : null;
  const theirFailures = withholding ? failuresOf([...their.deadRows, ...their.recoveredRows]) : null;
  const commonBlanket = (url, status) => {
    if (!withholding) return null;
    const own = hostnameOf(url);
    const hosts = new Set();
    for (const [key, mine] of ourFailures) {
      if (!mine.statuses.has(status)) continue;
      const yours = theirFailures.get(key);
      if (!yours || !yours.statuses.has(status)) continue;
      const h = hostnameOf(mine.url);
      if (h !== own) hosts.add(h);
    }
    return hosts.size >= thresholdFor(status) - 1 ? [own, ...hosts] : null;
  };

  for (const d of ours.dead) {
    const req = joinOnRequest ? requestOf(d) : DEFAULT_REQUEST;
    // Every row the other vantage has at this key, when it is a full report.
    let theirRows = null;
    let match = null;
    let sameQuestion = false;
    // Requests the other vantage asked this URL, none of them ours: a different question (#717).
    let otherRequests = null;
    // Requests OUR side asked this URL, when a v2 basis lists it and cannot say which it found dead.
    let ambiguousOurs = null;
    if (their.requestsKnown) {
      const atUrl = theirDead.get(d.url);
      if (atUrl && atUrl.has(req)) {
        sameQuestion = true;
        theirRows = atUrl.get(req);
        match = counterpart(theirRows, d);
      } else {
        const theirWays = theirSeen.get(d.url);
        if (theirWays && !theirWays.has(req)) otherRequests = [...theirWays];
      }
    } else if (their.deadUrls.has(d.url)) {
      // A v2 BASIS NAMES NO REQUEST, and the only request it has ever been taken to mean is the
      // default probe. So it confirms only a row of ours that asked the default probe, and only when
      // this side asked that URL no other way. A declared-probe row against it is inconclusive: one
      // request here says nothing about which request the scheduled run made, least of all across a
      // registry revision between the two runs. When ours predates request identity its rows are all
      // read as default, which is how this compared before #717.
      const ourReq = carriesIdentity(ours) ? requestOf(d) : DEFAULT_REQUEST;
      const ways = oursAsked.get(d.url);
      const registryDeclares = declaredProbeUrls().has(d.url);
      if (ourReq === DEFAULT_REQUEST && ways.size === 1 && !registryDeclares) sameQuestion = true;
      else ambiguousOurs = { ourReq, ways: [...ways], registryDeclares };
    }
    if (sameQuestion) {
      const ourStatus = statusKey(d.status, d.reason);
      // Withheld only when EVERY row the other vantage has at this key failed with our status — a row
      // there on another status is evidence no common blanket explains — and the two blankets share
      // hosts. Reading all the rows is what makes this independent of their order.
      const common = theirRows && theirRows.every((t) => statusKey(t.status, t.reason) === ourStatus)
        ? commonBlanket(d.url, ourStatus)
        : null;
      if (common) {
        const refused = {
          ...d,
          state: 'inconclusive',
          reason: `${d.reason} — the other vantage also found it dead (checked ${their.checkedAt}), but both`
            + ` vantages failed the same URLs with ${ourStatus} at ${common.length} unrelated hosts once the rows`
            + ` their settle passes cleared are counted (${common.join(', ')}). That is one blanket failure`
            + ' seen from two networks, not independent evidence, so this is not knowledge',
          disagreement: {
            oursSaid: d.reason ?? null,
            theirsSaid: 'also dead, but both vantages failed the same URLs with this status on unrelated hosts',
            blanket: { status: ourStatus, commonHosts: common },
          },
        };
        blanketRefused.push(refused);
        downgraded.push(refused);
        continue;
      }
      // A v1 row brings its own status and reason. A v2 basis brings the URL and nothing else, so
      // both are null AND the basis is named alongside them — a bare null here would be
      // indistinguishable from a full report that happened to carry no status, and a status
      // invented from `deadSample` would be a measurement this vantage never published.
      confirmed.push({
        ...d,
        alsoDeadAt: {
          checkedAt: their.checkedAt,
          status: match ? (match.status ?? null) : null,
          reason: match ? (match.reason ?? null) : null,
          basis: their.basis,
          note: match
            ? null
            : 'the other vantage published only the URL — its v2 basis carries no per-row status or'
              + ' reason, so neither is recorded here rather than one it never published',
        },
      });
      continue;
    }
    // THE OTHER VANTAGE ASKED A DIFFERENT QUESTION (#717). Its answer about this URL — dead or
    // reached — was to another request, so it neither confirms nor contradicts ours. Inconclusive,
    // which is what this file says whenever two vantages cannot be compared; and NOT "two networks
    // disagree", because they did not answer the same thing.
    if (otherRequests || ambiguousOurs) {
      const why = otherRequests
        ? `but the other vantage asked this URL ${otherRequests.map(sayRequest).join(' and ')}, and this`
          + ` vantage asked ${sayRequest(req)} (checked ${their.checkedAt}); a different request is a`
          + ' different question, so its answer neither confirms nor contradicts this one'
        : ambiguousOurs.ourReq !== DEFAULT_REQUEST || ambiguousOurs.registryDeclares
          ? `and the other vantage's v2 basis lists this URL among its dead (checked ${their.checkedAt}), but a skill`
            + ' in the registry asks this URL with a declared probe and that basis names no request, so the'
            + ' request it found dead is unknown in v2 and cannot confirm this one'
          : `and the other vantage's v2 basis lists this URL among its dead (checked ${their.checkedAt}), but`
            + ` this vantage asked it ${ambiguousOurs.ways.length} different ways (${ambiguousOurs.ways.map(sayRequest).join(', ')})`
            + ' and that basis names no request, so it cannot say which of them it found dead';
      downgraded.push({
        ...d,
        state: 'inconclusive',
        reason: `${d.reason} — ${why}`,
        disagreement: {
          oursSaid: d.reason ?? null,
          theirsSaid: otherRequests
            ? 'asked this URL a different request, so its answer is not comparable'
            : 'listed the URL, with no request to say which failure it means',
          ourRequest: req,
          theirRequests: otherRequests,
        },
      });
      continue;
    }
    // They probed this URL and did not call it dead — a real disagreement, and the case this exists
    // for. Downgrade and say who saw what, so a human can tell which network to distrust.
    //
    // A v2 BASIS CANNOT TELL "THEY REACHED IT FINE" FROM "THEY COULD NOT TELL" FROM "THEY NEVER
    // LOOKED". It publishes `counts.inconclusive` and no inconclusive list, no `okUrls`, and no
    // per-URL record of what it probed: on the run this was written against, 32 of 955 URLs were
    // inconclusive at that vantage and are named nowhere the consumer can read. So under v2 the
    // absence of a URL from `deadUrls` is not a disagreement — it is one of THREE things this
    // basis does not distinguish — and the text below must name all three rather than two. The
    // verdict is the same either way (downgraded, never confirmed); only what a human is told
    // about WHY differs.
    // `theySaw` is per request: by this point any request the other vantage asked this URL is ours,
    // because a different one was answered above.
    const theySaw = theirSeen.get(d.url)?.has(req) === true;
    if (theySaw || !their.coverageKnown || (their.probed !== null && their.probed > 0)) {
      // A FILTERED DEATH IS THE FOURTH POSSIBILITY, not an aside. The three this text named are all
      // about coverage — reached it, could not tell, never looked — and a dead row that vantage
      // FOUND and could not publish is none of them: it is the one case where absence from the list
      // is evidence against our own verdict being wrong. It is only possible when
      // `deadUrlsFiltered` is above zero, so it is named only then, and the count is what says so.
      const unlistable = their.basis === 'v1-report' ? null : unlistableBy(d.url);
      const absence = their.basis === 'v1-report'
        ? `but the other vantage did not find it dead (checked ${their.checkedAt}); two networks disagree, so this is not knowledge`
        : `but the other vantage's v2 basis does not list it among its dead URLs (checked ${their.checkedAt}).`
          + ' That basis names no URL as reached, none as inconclusive and none as probed, so it cannot'
          + ' say whether that vantage fetched this one fine, tried and could not tell, or never'
          + ' probed it at all'
          + (their.unlistedDead
            ? `, and a fourth: ${their.unlistedDead} dead row(s) there are counted but not listed, so it may`
              + ' have found this one dead and been unable to publish it'
            : '')
          + (unlistable
            ? `. This URL ${unlistable}, so that vantage could not have listed it whatever it found —`
              + ' its absence from the list is not weak evidence here, it is none'
            : '')
          + '; either way nothing corroborates it';
      downgraded.push({
        ...d,
        state: 'inconclusive',
        reason: `${d.reason} — ${absence}`,
        disagreement: {
          oursSaid: d.reason ?? null,
          theirsSaid: theySaw
            ? 'reached it, or could not attribute a failure to it'
            : (their.coverageKnown ? 'not in their report' : 'unknown — their report does not record which URLs answered'),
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

  // NOTHING SURVIVED, AND A BLANKET IS WHY: refuse, exactly as the guard above does. A night on
  // which every confirmation was two failing networks agreeing is not a clean night, and exit 0 would
  // say it was. When independent confirmations DO survive they are reported, and the refused rows
  // sit in `inconclusive` with the reason above.
  if (blanketRefused.length && !confirmed.length) {
    const b = blanketRefused[0].disagreement.blanket;
    die(`both reports failed the same URLs with ${b.status} at ${b.commonHosts.length} unrelated hosts once the rows`
      + ` their settle passes cleared are counted (${b.commonHosts.join(', ')}), and every confirmation`
      + ` (${blanketRefused.length}) is explained by a blanket the two share. Refusing: agreement between two`
      + ' networks is only evidence if both were working.');
  }

  const out = {
    ...ours,
    corroboration: {
      ourCheckedAt: ours.checkedAt ?? null,
      theirCheckedAt: their.checkedAt,
      theirAgeHours: Number(ageHours.toFixed(2)),
      ourDead: ours.dead.length,
      theirDead: their.deadUrls.size,
      confirmedDead: confirmed.length,
      downgraded: downgraded.length,
      unprobed: (ours.unprobed || []).length,
      theirCoverageKnown: their.coverageKnown,
      ourAgeHours: Number(ourAgeHours.toFixed(2)),
      gapHours: Number(gapHours.toFixed(2)),
      // Which shape adjudicated, and how much of the other vantage's dead set this run could see.
      // `theirDead` above counts what was COMPARABLE — distinct dead URLs — and under v2 that can
      // be fewer than what the other vantage actually found, so the counted total is published
      // beside it rather than left for a reader to infer from a number that looks complete.
      theirBasis: their.basis,
      theirDeadCounted: their.deadReported,
      theirDeadUrlsFiltered: their.unlistedDead,
      theirDeadUrlsDuplicate: their.duplicateDead,
    },
    dead: confirmed,
    inconclusive: [...(ours.inconclusive || []), ...downgraded],
  };
  out.ok = confirmed.length === 0 && (out.unprobed || []).length === 0;

  // THE PROSE IS BUILT ONLY WHEN IT IS ASKED FOR, which is why this is a function and not a value.
  // It used to be built unconditionally, so a `--json` run that had already reached a correct
  // verdict was destroyed by a formatting failure on a row the JSON would have carried verbatim:
  // one otherwise-confirmed death plus an unrelated `unprobed` row whose `value` was
  // `{"toString": null}` exited 2 with no JSON at all, where the same input before the output was
  // buffered printed the confirmation and exited 1. Discarding a finished verdict because the prose
  // renderer choked is a worse outcome than printing it plainly, and emitting a verdict must not be
  // able to fail for a reason unrelated to the verdict.
  const render = () => {
    const lines = [];
    // Name the basis in the line a person reads first. "Corroborated against a vantage" says nothing
    // about how much that vantage published, and under v2 the difference decides what the rest of
    // this log can and cannot mean.
    const basisSaid = their.basis === 'v1-report'
      ? 'their full report'
      : `their v2 basis (${their.deadUrls.size} dead URL(s) listed of ${their.deadReported} counted; no statuses, no coverage)`;
    lines.push(`Corroborated ${ours.dead.length} dead result(s) against a vantage checked ${their.checkedAt} (${ageHours.toFixed(1)}h ago) — basis: ${basisSaid}.`);
    const agree = their.basis === 'v1-report'
      ? 'BOTH vantages agree'
      : 'BOTH vantages agree (their basis lists the URL only)';
    for (const d of confirmed) lines.push(`  ✗ ${d.slug}: ${d.url} — ${d.reason} · ${agree}`);
    for (const d of downgraded) lines.push(`  ? ${d.slug}: ${d.url} — ${d.reason}`);
    // `unprobed` also fails the run, and printing nothing for it produced a log that read ✓ on a
    // run exiting 1 — a false green in the surface a person actually reads, in a repo whose stated
    // rule is that a false green is far worse than a false red. Corroboration cannot speak to these
    // either way: a URL that was never probed has no second opinion to compare against.
    for (const u of ours.unprobed || []) {
      lines.push(`  ✗ ${u.slug}: declared "${u.value}" — ${u.reason}, so it was never probed and cannot be corroborated`);
    }
    const unprobedCount = (ours.unprobed || []).length;
    // A dead row the other vantage counted but could not list leaves its list short, and every ✓
    // below has to say so where it applies. Absence from a short list is not evidence that vantage
    // reached the URL — it is evidence that vantage could not publish what it found.
    const short = their.unlistedDead
      ? ` The other vantage counted ${their.unlistedDead} dead row(s) it could not list, so its list being short is not evidence it reached them.`
      : '';
    if (!confirmed.length && !downgraded.length && !unprobedCount) {
      // "Neither vantage reported a dead dataset" was printed whenever OURS reported none, whatever
      // the other side said — so a run where the other vantage listed dead URLs this one did not
      // reach read as a clean night on both networks. It then survived one round of that fix,
      // because the fix branched on how many URLs the other side LISTED: a publisher-generated basis
      // reporting one death it could not list has an empty list, and printed the all-clear again.
      // The branch is on what that vantage FOUND.
      if (their.deadReported > 0) {
        const listedOfCounted = their.deadUrls.size === their.deadReported
          ? `${their.deadReported} dead URL(s)`
          : `${their.deadReported} dead row(s), of which it listed ${their.deadUrls.size},`;
        lines.push(`  ✓ nothing this vantage probed came back dead; the other vantage reported ${listedOfCounted} that this one did not.${short}`);
      } else {
        lines.push('  ✓ neither vantage reported a dead dataset');
      }
    } else if (!confirmed.length && !unprobedCount) {
      lines.push(`  ✓ nothing survives corroboration — ${downgraded.length} downgraded to inconclusive.${short}`);
    } else if (!confirmed.length) {
      lines.push(`  ✗ nothing survives corroboration, but ${unprobedCount} declared dataset(s) were never probed — that is its own failure`);
    }
    return lines;
  };

  return { out, render, exitCode: (confirmed.length || (out.unprobed || []).length) ? 1 : 0 };
}

// SERIALISING AND WRITING ARE INSIDE THE HANDLER TOO. Buffering the output closed "prints a
// headline, then crashes" and opened two paths in its place, both measured:
//
//   * `JSON.stringify` ran out here, outside the catch. A report carrying a deeply nested
//     `recovered` field — then a field this script only passed through — threw a RangeError on a run
//     that had already reached a correct verdict: zero bytes of stdout and exit 1, which is this
//     script's "a dataset is confirmed dead" code, from a serialiser.
//   * anything thrown in the emitting step at all exited 1 for the same reason, which is why the
//     selftest could not tell a crash from a verdict: a mutation throwing after the headline, and
//     one throwing after valid JSON, both supplied the exit 1 the cases expected.
//
// So the payload is built and written where a throw becomes exit 2, and `process.exitCode` is set
// only once the verdict has actually left the process. A write that fails is a verdict nobody
// received, and that is a refusal, not a death.
// A WRITE THAT FAILS LATER IS A REFUSAL TOO. `process.stdout.write` to a closed pipe does not throw:
// it emits `error` (EPIPE) after this block has finished, which was an unhandled error and exit 1 —
// the "confirmed dead" code — with zero bytes of verdict delivered (#736 audit round 2, also on main).
process.stdout.on('error', (e) => {
  console.error(`corroborate: could not write the verdict (${e && e.code ? e.code : 'write error'}) — refusing.`
    + ' A verdict nobody received is not a verdict.');
  process.exit(2);
});
try {
  const result = adjudicate();
  const payload = JSON_OUT ? JSON.stringify(result.out, null, 2) : result.render().join('\n');
  process.stdout.write(`${payload}\n`);
  process.exitCode = result.exitCode;
} catch (e) {
  // A refusal above exits 2 directly, so anything arriving here is a fault in this script or an
  // input shape no validator named. It must still be exit 2: 1 means "a dataset is confirmed dead"
  // and both consumers read the code alone. Name the type, never the content — a diagnostic that
  // serialises what it was given can fail on what it was given.
  die(`failed while adjudicating: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : String(e)}`
    + ' — refusing. This is a fault in the corroborator, not a verdict about a dataset.');
}
