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
export function previousDead(issueBody) {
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
    return { dead: r.dead.map(({ slug, url }) => ({ slug, url })), why: 'ok' };
  } catch (e) {
    return { dead: null, why: `unreadable: ${e.message.slice(0, 80)}` };
  }
}

// A finding key inside the marker, percent-encoded. findingKey joins on a TAB, and the
// marker is read back by splitting on whitespace: left raw, every key would split in two and
// `alreadyReported` would answer about halves of keys. Both helpers below go through this
// one function so the two spellings cannot drift apart.
function markerToken(key) {
  return encodeURIComponent(key);
}

/** The marker a filed alarm carries so a later run can tell what has already been named. */
export function alarmMarker(keys) {
  const toks = [...new Set((keys ?? []).map(markerToken))].sort();
  return `<!-- ci-liveness-alarm ${toks.join(' ')} -->`;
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
export function alreadyReported(comments, keys) {
  const want = [...new Set((keys ?? []).map(markerToken))];
  if (!want.length) return false;
  const named = new Set();
  for (const c of comments ?? []) {
    if (c?.user?.type !== 'Bot' || typeof c.body !== 'string') continue;
    const m = /<!-- ci-liveness-alarm ([^>]*)-->/.exec(c.body);
    if (!m) continue;
    for (const k of m[1].trim().split(/\s+/)) if (k) named.add(k);
  }
  return want.every((k) => named.has(k));
}
