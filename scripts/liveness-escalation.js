import { createHash } from 'node:crypto';

// Whether a dataset finding has earned an alarm yet.
//
// #659 stayed open for four days naming a DIFFERENT dataset each day — all-of-us, ena,
// chebi-rhea, all-of-us again. Two of the four returned 200 and well-formed JSON when
// probed by hand afterwards; one timed out from a second vantage too; one was never
// re-probed. So the alarm was 0 for 4 on naming a dataset that was actually dead.
//
// That is worse than noise. The issue text the alarm files tells the reader to substitute
// another dataset or fall back to an inline generator — right for a dead dataset, wrong
// for a flaky host, and the same text warns against exactly the edit a transient invites
// ("Never swap in synthetic data quietly to make this go green"). And four days of a
// standing red signal trains the next reader to skim the run that finally matters.
//
// So: a finding escalates only when the PREVIOUS run flagged the SAME skill and the SAME
// url. The probe runs four times a day, so a real death is reported within about twelve
// hours, and a single-run blip never opens an issue. Every finding still reaches the
// machine-readable report either way, so a transient stays visible to anyone looking.
//
// Deliberately NOT applied to the publish-liveness alarm. That one is about our own deploy
// chain rather than a third party's host, nobody else's flakiness is in the path, and it
// has already been silently broken for two days once.

/** A finding's identity across runs: the skill and the exact url it declared. */
export function findingKey(f) {
  return `${f.slug}\t${f.url}`;
}

/**
 * @param {Array<{slug: string, url: string}>} current   this run's dead findings
 * @param {{dead: Array<{slug: string, url: string}>|null, why: string}} basis  what previousDead returned
 * @returns {{escalate: Array, firstSighting: Array, blind: boolean, reason: string}}
 *
 * `basis` is the OBJECT previousDead returns, not a bare array. Two arguments that have to
 * agree with each other is how the first version of this went wrong: the caller passed a
 * `null` meaning "we could not read the basis" and this function treated it exactly like an
 * empty previous run, so a broken basis and a clean one produced the same decision — hold —
 * and only the `reason` string differed. An external review reproduced that: with the report
 * body over GitHub's 65,536-character limit the update is rejected, the basis never becomes
 * readable, and a genuinely dead dataset is held every run, for ever, silently. Taking the
 * object makes it impossible to call this without saying which case you are in.
 */
export function corroborate(current, basis) {
  const cur = current ?? [];
  if (basis === null || typeof basis !== 'object' || !('why' in basis)) {
    // Not a tolerated shortcut. A caller that passes a bare array or a bare null has not
    // said whether the basis was readable, and that is the one thing this needs to know.
    throw new TypeError('corroborate(current, basis): basis must be the object previousDead returned');
  }
  if (basis.dead === null) {
    // BLIND. There is a basis we cannot read, or none where there should be one. Hold the
    // findings — escalating them all would reinstate exactly the first-sighting noise this
    // rule removes — but say `blind`, because the caller MUST make this loud rather than
    // log it. A rule that cannot run is not the same as a rule that ran and found nothing,
    // and the difference has to be visible outside this function.
    return {
      escalate: [],
      firstSighting: cur,
      blind: true,
      reason: `cannot corroborate (${basis.why}): ${cur.length} finding(s) held, and the two-strikes rule is NOT running`,
    };
  }
  const seen = new Set(basis.dead.map(findingKey));
  const escalate = cur.filter((f) => seen.has(findingKey(f)));
  const firstSighting = cur.filter((f) => !seen.has(findingKey(f)));
  return {
    escalate,
    firstSighting,
    blind: false,
    reason: escalate.length
      ? `${escalate.length} finding(s) flagged by this run AND the previous one`
      : cur.length
        ? `${cur.length} finding(s) this run, none of them flagged by the previous run — held as transient`
        : 'no findings',
  };
}

/**
 * Pull the previous run's dead findings out of the machine-readable report issue body.
 *
 * Three answers, not two, because the decision differs for each:
 *   { dead: [...],  why: 'ok' }          a report was read; compare against it
 *   { dead: null,   why: 'absent' }      no report body at all
 *   { dead: null,   why: 'unreadable' }  a body exists and is not a report we can parse
 *
 * 'absent' is not the harmless case it looks like. The caller finds the report by label
 * among OPEN issues, so closing or relabelling that issue produces 'absent' every run, and
 * a basis that is permanently absent silences the alarm exactly as thoroughly as one that
 * is permanently unparseable. Both are therefore `dead: null`, and the caller treats both
 * as blind; they differ only in what the operator is told to go and look at.
 * @returns {{dead: Array<{slug: string, url: string}>|null, why: 'ok'|'absent'|'unreadable'}}
 */
export function previousDead(issueBody, ownRunId = null) {
  if (issueBody === undefined || issueBody === null || issueBody === '') {
    return { dead: null, why: 'absent' };
  }
  if (typeof issueBody !== 'string') return { dead: null, why: 'unreadable' };
  if (!issueBody.includes('ci-liveness v1')) {
    return { dead: null, why: 'unreadable: no ci-liveness v1 marker' };
  }
  const m = /```json\n([\s\S]*?)\n```/.exec(issueBody);
  if (!m) return { dead: null, why: 'unreadable: no json block (a body over 65,536 chars is truncated or refused)' };
  try {
    const r = JSON.parse(m[1]);
    if (!Array.isArray(r.dead)) return { dead: null, why: 'unreadable: report has no dead array' };
    // A re-run of a workflow keeps its run id, so on a re-run the report already on the issue
    // is THIS run's own: comparing against it makes every finding corroborate itself and files
    // an alarm on a single sighting. Reproduced by an external review. There is no 24-hour
    // staleness rule beside it any more — the review showed the schedule's own 6-hour cadence
    // makes 24h reachable by three missed slots, so it turned notify red for an ordinary delay,
    // while a stale-but-readable basis costs at most one interval of delay or one early alarm.
    if (ownRunId !== null && r.runId !== undefined && String(r.runId) === String(ownRunId)) {
      return { dead: null, why: `unreadable: the report on the issue is this run's own (run ${r.runId})` };
    }
    // A report the publisher had to cut to fit GitHub's body limit is a PARTIAL basis, and a
    // partial basis is still a basis. The round before this returned null here, which was
    // worse than the defect it was meant to fix: with 300 real urls dead the publisher keeps
    // 192, so the report truncates on every run, every run is blind, notify fails every run
    // and nothing escalates at all — a registry in its worst state is exactly when it would
    // go silent. An external review reproduced that over three runs.
    //
    // What a cut report cannot do is distinguish "this finding was not dead last run" from
    // "this finding was cut". It does not have to: a finding PRESENT in the retained set is
    // corroborated and escalates, and one absent from it is held, which is what a first
    // sighting gets anyway. The cost of the cut is one probe interval of delay on the
    // findings it dropped, not silence, and `partial` says so for the log.
    const partial = r.truncated === true;
    return {
      dead: r.dead.map(({ slug, url }) => ({ slug, url })),
      why: partial ? `ok (partial: ${r.dead.length} of ${r.deadTotal ?? '?'} dead entries survived the body limit)` : 'ok',
      partial,
    };
  } catch (e) {
    return { dead: null, why: `unreadable: ${e.message.slice(0, 80)}` };
  }
}

// A finding key inside the marker: the first 12 hex digits of its SHA-256, so every token is
// the same 12 characters however long the url is.
//
// The first version percent-encoded the key instead, and that was the single worst defect in
// either review round. findingKey joins on a TAB and the marker is read back by splitting on
// whitespace, so the key has to be encoded somehow — but an encoded url is as long as the
// url, and the marker had no budget while the visible rows had two (25 rows, 20,000 chars).
// Measured against the registry's own 949 declared urls: the marker alone came to 106,397
// characters and the body to 112,599, and GitHub refuses a body over 65,536. So on the one
// night when a great many datasets fail at once — the night the alarm matters most — it
// would not post at all. Twelve hex digits is 48 bits; across a thousand keys the chance of
// any collision is about 1 in 500 million, and a collision costs one suppressed repeat.
// Hashing also disposes of a URIError that encodeURIComponent throws on a lone surrogate,
// which YAML and JSON both preserve and which the old alarm filed happily.
function markerToken(key) {
  // JSON.stringify, not the raw string: converting to UTF-8 replaces a lone surrogate with
  // U+FFFD, so two urls differing only in which lone surrogate they carry hashed to the same
  // token and one suppressed the other. JSON escapes each as a distinct \uXXXX.
  return createHash('sha256').update(JSON.stringify(String(key)), 'utf8').digest('hex').slice(0, 12);
}

// Enough for ~1,500 findings and still far inside GitHub's body limit beside the row budget.
const MARKER_BUDGET = 20000;

/** Marks a marker that could not name everything, so nothing may be suppressed against it. */
export const MARKER_TRUNCATED = 'truncated';

/**
 * The marker a filed alarm carries so a later run can tell what has already been named.
 * `kind` separates the two alarms this workflow files: a publish-liveness comment must never
 * suppress a dataset-liveness one, and an external review reproduced exactly that on an issue
 * carrying both labels.
 */
export function alarmMarker(keys, kind = 'dataset') {
  const toks = [...new Set((keys ?? []).map(markerToken))].sort();
  const fit = [];
  let used = 0;
  for (const t of toks) {
    if (used + t.length + 1 > MARKER_BUDGET) { fit.push(MARKER_TRUNCATED); break; }
    fit.push(t);
    used += t.length + 1;
  }
  return `<!-- ci-liveness-alarm ${kind} ${fit.join(' ')} -->`;
}

/**
 * Has every one of `keys` already been named in a bot comment today?
 *
 * The once-a-day guard used to ask only whether ANY alarm had been posted today, which was
 * right while a comment listed every failing dataset. Under two strikes it is not: a finding
 * seen first on run 2 and corroborated on run 3 arrives after run 2 has already commented,
 * and the day's guard then suppressed it — so a dataset that failed twice was never named.
 * An external review reproduced exactly that sequence. Matching on the keys instead means a
 * repeat is still one comment a day, and something NEW always gets through.
 */
export function alreadyReported(comments, keys, kind = 'dataset') {
  const want = [...new Set((keys ?? []).map(markerToken))];
  // No keys to compare: a publish-chain alarm, or a dataset run whose report artifact never
  // arrived, both of which say only "still failing" and link the run. Fall back to the old
  // date guard — ANY of this alarm's comments today is enough — because the first version
  // returned false here and an external review got four identical comments in a day out of
  // it, which is how an alarm becomes wallpaper.
  const named = new Set();
  let sawKind = false;
  let truncated = false;
  for (const c of comments ?? []) {
    if (c?.user?.type !== 'Bot' || typeof c.body !== 'string') continue;
    // The LAST marker in the body, not the first: the marker is a footer, and a body quoting
    // one in a fenced example earlier on made the real footer stop deduplicating.
    const all = [...c.body.matchAll(/<!-- ci-liveness-alarm ([a-z-]+) ([^>]*)-->/g)];
    const m = all.length ? all[all.length - 1] : null;
    if (!m || m[1] !== kind) continue;
    sawKind = true;
    for (const k of m[2].trim().split(/\s+/)) {
      if (k === MARKER_TRUNCATED) truncated = true;
      else if (k) named.add(k);
    }
  }
  if (!want.length) return sawKind;
  // No veto on a truncated marker. The round before this refused to suppress ANYTHING against
  // one, which an external review showed also stopped a separate complete comment from the
  // same day deduplicating. It was redundant as well as harmful: a token the marker had to
  // drop is simply not in `named`, so it fails the test below on its own. `truncated` is kept
  // only because the marker writes it and this has to not read it as a token.
  void truncated;
  return want.every((k) => named.has(k));
}
