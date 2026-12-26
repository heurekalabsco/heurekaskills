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
 * @param {Array<{slug: string, url: string}>|null} previous  last run's, or null if unavailable
 * @returns {{escalate: Array, firstSighting: Array, reason: string}}
 */
export function corroborate(current, previous) {
  const cur = current ?? [];
  if (previous === null || previous === undefined) {
    // No previous report to compare against. Hold rather than escalate: a first sighting
    // is exactly the case this exists to not act on, and the next run settles it. The cost
    // is bounded — one probe interval, about six hours — and it is stated in the log.
    return {
      escalate: [],
      firstSighting: cur,
      reason: cur.length
        ? `no previous report to corroborate against, so ${cur.length} finding(s) are held as first sightings`
        : 'no findings',
    };
  }
  const seen = new Set(previous.map(findingKey));
  const escalate = cur.filter((f) => seen.has(findingKey(f)));
  const firstSighting = cur.filter((f) => !seen.has(findingKey(f)));
  return {
    escalate,
    firstSighting,
    reason: escalate.length
      ? `${escalate.length} finding(s) flagged by this run AND the previous one`
      : cur.length
        ? `${cur.length} finding(s) this run, none of them flagged by the previous run — held as transient`
        : 'no findings',
  };
}

/**
 * Pull the previous run's dead findings out of the machine-readable report issue body.
 * Returns null — not [] — when the body cannot be read as a report, because "we do not
 * know what the last run saw" and "the last run saw nothing" must not be the same answer:
 * the second would escalate a first sighting immediately.
 */
export function previousDead(issueBody) {
  if (typeof issueBody !== 'string' || !issueBody.includes('ci-liveness v1')) return null;
  const m = /```json\n([\s\S]*?)\n```/.exec(issueBody);
  if (!m) return null;
  try {
    const r = JSON.parse(m[1]);
    if (!Array.isArray(r.dead)) return null;
    return r.dead.map(({ slug, url }) => ({ slug, url }));
  } catch {
    return null;
  }
}
