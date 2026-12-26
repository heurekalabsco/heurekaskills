// Cases for scripts/liveness-escalation.js.
//
// The accept direction FIRST, and it is the whole point: a dataset that is genuinely dead
// must still reach the alarm. A two-strikes rule that quietly never escalates would be a
// worse failure than the noise it replaces, because nothing in the output would say so.
// Then the refuse direction, built from the four real runs on #659.
import { corroborate, previousDead, findingKey, alarmMarker, alreadyReported, MARKER_TRUNCATED } from './liveness-escalation.js';

let failed = 0;
const eq = (got, want, what) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { console.error(`  FAIL ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`); failed++; }
  else console.log(`  ok   ${what}`);
};

// Every call goes through previousDead's own return shape, never a hand-built object, so a
// change to that shape cannot leave these cases passing against a value the workflow would
// never produce. `seen()` renders a real report body; `blind()` renders a broken one.
const report = (dead) => `<!-- ci-liveness v1 -->\n\`\`\`json\n${JSON.stringify({ dead })}\n\`\`\``;
const stamped = (obj) => `<!-- ci-liveness v1 -->\n\`\`\`json\n${JSON.stringify(obj)}\n\`\`\``;
const seen = (dead) => previousDead(report(dead));
const BLIND = previousDead('a body that is not a report');
const ABSENT = previousDead(undefined);

const AOU = { slug: 'all-of-us', url: 'https://public.api.researchallofus.org/v1/cdrVersions' };
const ENA = { slug: 'ena', url: 'https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR197/006/SRR1972616/SRR1972616_2.fastq.gz' };
const CHEBI = { slug: 'chebi-rhea', url: 'https://www.ebi.ac.uk/chebi/backend/api/public/es_search/' };

console.log('accept: a dataset that is really dead must still escalate');
eq(corroborate([AOU], seen([AOU])).escalate, [AOU], 'the same skill and url twice running escalates');
eq(corroborate([AOU, ENA], seen([AOU, ENA])).escalate, [AOU, ENA], 'two findings repeated both escalate');
eq(corroborate([AOU, ENA], seen([ENA])).escalate, [ENA],
   'one repeated and one new: the repeated one escalates, and the new one does not block it');
// A url that moves between runs is a different finding, which is correct: a redirect or a
// path change is not the same claim about the same resource.
eq(corroborate([{ slug: 'ena', url: 'https://x/a' }], seen([{ slug: 'ena', url: 'https://x/b' }])).escalate, [],
   'same skill, different url, is not corroboration');

console.log('\nrefuse: the four real runs on #659, none of which repeated');
eq(corroborate([AOU], seen([CHEBI])).escalate, [], 'all-of-us after chebi-rhea does not escalate');
eq(corroborate([CHEBI], seen([ENA])).escalate, [], 'chebi-rhea after ena does not escalate');
eq(corroborate([ENA], seen([AOU])).escalate, [], 'ena after all-of-us does not escalate');
eq(corroborate([AOU], seen([])).escalate, [], 'a first sighting after a clean run does not escalate');
eq(corroborate([AOU], seen([CHEBI])).firstSighting, [AOU], 'the held finding is reported as a first sighting');

console.log('\nthe basis: three answers, because the decision differs for each');
// This is the distinction that makes the rule safe to turn on, and the first version did not
// have it: `null` meant both "no basis" and "basis unreadable", and `corroborate` gave both
// the SAME decision as a clean previous run — hold — differing only in a log string. An
// external review reproduced the consequence: with the report body over GitHub's 65,536-char
// limit the update is refused, the basis never becomes readable, and a genuinely dead dataset
// is held every run for ever with nothing in the output saying so.
eq(previousDead(undefined).why, 'absent', 'no body at all is absent');
eq(previousDead('').why, 'absent', 'an empty body is absent');
eq(previousDead('some unrelated issue text').why.startsWith('unreadable'), true, 'a body with no marker is unreadable');
eq(previousDead('<!-- ci-liveness v1 -->\nbody truncated before the json').why.startsWith('unreadable'), true,
   'a report truncated before its json block is unreadable, not empty');
eq(previousDead('<!-- ci-liveness v1 -->\n```json\n{not json}\n```').why.startsWith('unreadable'), true, 'unparseable json is unreadable');
eq(previousDead('<!-- ci-liveness v1 -->\n```json\n{"checkedAt":"x"}\n```').why.startsWith('unreadable'), true, 'a report with no dead array is unreadable');
eq(previousDead('<!-- ci-liveness v1 -->\n```json\n{"dead":[]}\n```'), { dead: [], why: 'ok', partial: false }, 'an empty dead array IS a readable empty report');
eq(previousDead(report([{ slug: 'ena', url: 'u', status: 404, reason: 'r' }])).dead,
   [{ slug: 'ena', url: 'u' }], 'a real report yields its slug/url pairs, dropping the rest');
// A report the publisher had to cut to fit GitHub's 65,536-character body limit parses
// perfectly and holds only SOME of the dead entries, so nothing else here can catch it — and
// read as the whole list, every entry the cut removed looks like a first sighting on every
// run, for ever. Measured: a run with all 949 declared urls dead produced a 202,946-character
// body, the update was rejected, and the previous clean report stayed in place as the basis.
// A report the publisher had to cut is a PARTIAL basis, and a partial basis is still a basis.
// Returning null here — which the round before this did — was worse than the defect it was
// meant to fix: with 300 real urls dead the publisher keeps 192, so the report truncates every
// run, every run is blind, notify fails every run and nothing escalates. A registry in its
// worst state would be exactly when the alarm went silent; an external review reproduced that
// over three runs. A finding present in the retained set still corroborates; one the cut
// dropped is held, which is what a first sighting gets anyway — one interval, not silence.
eq(previousDead(stamped({ truncated: true, deadTotal: 949, dead: [{ slug: 'ena', url: 'u' }] })).dead,
   [{ slug: 'ena', url: 'u' }], 'a truncated report is still a basis for what it retained');
eq(previousDead(stamped({ truncated: true, deadTotal: 949, dead: [] })).partial, true, 'and says it is partial');
eq(corroborate([{ slug: 'ena', url: 'u' }], previousDead(stamped({ truncated: true, deadTotal: 949, dead: [{ slug: 'ena', url: 'u' }] }))).escalate,
   [{ slug: 'ena', url: 'u' }], 'a death the cut report retained still escalates');
eq(corroborate([AOU], previousDead(stamped({ truncated: true, deadTotal: 949, dead: [{ slug: 'ena', url: 'u' }] }))).escalate,
   [], 'and one it dropped is held rather than escalated');
// A re-run keeps its run id, so the report already on the issue is this run's own: comparing
// against it makes every finding corroborate itself and files on a single sighting. There is no
// 24-hour staleness rule beside this any more — the schedule's 6-hour cadence makes 24h
// reachable by three missed slots, so it turned notify red for an ordinary delay, while a
// stale-but-readable basis costs at most one interval of delay or one early alarm.
eq(previousDead(stamped({ dead: [], runId: 7 }), 7).dead, null, "a report this run published is not a previous run");
eq(previousDead(stamped({ dead: [], runId: 7 }), 8).why, 'ok', 'a report from another run is');
eq(previousDead(stamped({ dead: [], runId: 7 })).why, 'ok', 'and with no run id to compare, it is taken as given');
eq(previousDead(stamped({ dead: [], checkedAt: new Date(Date.now() - 48 * 3600e3).toISOString() })).why, 'ok',
   'a 48h-old report is no longer refused: the cost is one interval, not a red run');

// The decision, which is what actually matters. Holding is right in both blind cases — an
// unreadable basis is no reason to reinstate the first-sighting noise — but `blind` must be
// set, because the caller has to make it loud instead of logging it and returning.
eq(corroborate([AOU], BLIND).escalate, [], 'an unreadable basis holds rather than escalating everything');
eq(corroborate([AOU], BLIND).blind, true, 'and says it is blind, so the caller can fail the run');
eq(corroborate([AOU], ABSENT).blind, true, 'an absent basis is blind too: closing the report issue must not silence the alarm');
eq(corroborate([AOU], seen([])).blind, false, 'a readable clean report is NOT blind');
eq(corroborate([AOU], seen([AOU])).blind, false, 'nor is a readable report that corroborates');
eq(corroborate([], BLIND).escalate, [], 'blind with no findings escalates nothing');
// The shape itself is load-bearing: a caller that passes a bare array or a bare null has not
// said which case it is in, and that ambiguity is the defect above. Refuse it outright.
eq((() => { try { corroborate([AOU], [AOU]); return 'accepted'; } catch (e) { return e.constructor.name; } })(),
   'TypeError', 'a bare array is refused — the caller must say whether the basis was readable');
eq((() => { try { corroborate([AOU], null); return 'accepted'; } catch (e) { return e.constructor.name; } })(),
   'TypeError', 'a bare null is refused for the same reason');

console.log('\nthe day guard names findings, not the day');
// The old guard asked only whether an alarm had been posted today. Under two strikes a
// finding seen first on run 2 and corroborated on run 3 arrives after run 2 commented, and
// was dropped: an external review ran A, then A and B, and B never appeared.
const kAOU = findingKey(AOU), kENA = findingKey(ENA);
const botComment = (keys, kind) => ({ user: { type: 'Bot' }, body: `Still failing as of 2026-12-26 — url\n\n${alarmMarker(keys, kind)}` });
eq(alreadyReported([botComment([kAOU])], [kAOU]), true, 'the same finding twice in a day is reported once');
eq(alreadyReported([botComment([kAOU])], [kAOU, kENA]), false,
   'a finding corroborated later the same day still gets through');
eq(alreadyReported([botComment([kAOU, kENA])], [kENA]), true, 'a subset of what was already named is suppressed');
eq(alreadyReported([], [kAOU]), false, 'nothing posted today means report it');
eq(alreadyReported([{ user: { type: 'User' }, body: alarmMarker([kAOU]) }], [kAOU]), false,
   'a human comment quoting the marker does not suppress the alarm');
eq(alreadyReported([{ user: { type: 'Bot' }, body: 'Still failing as of 2026-12-26 — url' }], [kAOU]), false,
   'an old-style comment with no marker suppresses nothing');
// No keys at all: a publish-chain alarm, or a dataset run whose report artifact never
// arrived. Both say only "still failing" and link the run, so there is nothing to compare and
// the old date guard is the right one. The first version returned false here and an external
// review got four identical comments out of a single day.
eq(alreadyReported([botComment([kAOU])], []), true, 'with no keys, any comment of this kind today is enough');
eq(alreadyReported([], []), false, 'with no keys and nothing today, report it');
eq(alreadyReported([{ user: { type: 'Bot' }, body: alarmMarker([], 'publish') }], [], 'publish'), true,
   'a publish alarm is deduplicated against publish comments');

console.log('\nthe marker is bounded, and scoped to its own alarm');
// Its first version percent-encoded each key, so the marker grew with the urls while the
// visible rows had two budgets and it had none. Against the registry's own 949 declared urls
// the marker alone measured 106,397 characters and the body 112,599, past GitHub's 65,536
// limit — so on the night a great many datasets fail at once the alarm would not post at all.
const huge = Array.from({ length: 2000 }, (_, i) => findingKey({ slug: 's' + i, url: 'https://host.example.org/' + 'p'.repeat(200) + '/' + i }));
eq(alarmMarker(huge).length < 21000, true, 'a marker over 2,000 long keys stays inside its budget');
eq(alarmMarker(huge).includes(MARKER_TRUNCATED), true, 'and says it had to truncate');
// Checked against a key the truncated marker DOES name, found through alarmMarker itself
// rather than by hashing here — a first version used huge[0], whose token the budget happened
// to drop, so the case passed because the key was absent rather than because truncation was
// honoured, and mutation showed it could not fail.
const hugeMarker = alarmMarker(huge);
const tokenOf = (k) => /<!-- ci-liveness-alarm [a-z-]+ (\S+)/.exec(alarmMarker([k]))[1];
const survivor = huge.find((k) => hugeMarker.includes(tokenOf(k)));
const dropped = huge.find((k) => !hugeMarker.includes(tokenOf(k)));
eq(typeof survivor, 'string', 'the truncated marker still names some of its keys');
eq(typeof dropped, 'string', 'and had to drop others');
// A key the marker DOES name was reported, truncation or not, so it is deduplicated. A key it
// dropped is simply absent from the set and fails on its own — which is why the blanket veto
// that used to sit here was redundant, and harmful: it also stopped a complete comment from
// the same day deduplicating anything.
eq(alreadyReported([{ user: { type: 'Bot' }, body: hugeMarker }], [survivor]), true,
   'a key a truncated marker names is still deduplicated');
eq(alreadyReported([{ user: { type: 'Bot' }, body: hugeMarker }], [dropped]), false,
   'a key it had to drop is not');
eq(alreadyReported([{ user: { type: 'Bot' }, body: hugeMarker },
                    { user: { type: 'Bot' }, body: alarmMarker([dropped]) }], [dropped]), true,
   'and a complete comment from the same day still deduplicates beside a truncated one');
eq(alarmMarker([findingKey({ slug: 'a', url: 'https://x/' + 'y'.repeat(500) })]).length < 60, true,
   'one very long key still produces a short, fixed-width token');
// encodeURIComponent throws URIError on a lone surrogate, which YAML and JSON both preserve
// and which the old alarm filed happily; a hash of the same string does not.
eq((() => { try { return alarmMarker([findingKey({ slug: 'a', url: 'https://x/\uD800' })]).length > 0; } catch (e) { return e.constructor.name; } })(),
   true, 'a lone surrogate in a url does not throw');
// A publish-chain comment must never suppress a dataset alarm. Reproduced on an issue
// carrying both labels.
eq(alreadyReported([{ user: { type: 'Bot' }, body: alarmMarker([kAOU], 'publish') }], [kAOU], 'dataset'), false,
   'a publish comment does not suppress a dataset finding');
eq(alreadyReported([{ user: { type: 'Bot' }, body: alarmMarker([kAOU], 'dataset') }], [kAOU], 'dataset'), true,
   'a dataset comment does suppress the same dataset finding');
// An older marker, written before `kind` existed, carries no kind and must not match: it
// cannot say which alarm it belonged to, and failing toward one extra comment is the safe
// direction.
eq(alreadyReported([{ user: { type: 'Bot' }, body: '<!-- ci-liveness-alarm abc123 -->' }], [kAOU]), false,
   'a marker from before this change suppresses nothing');
// A url holds spaces and slashes and findingKey joins on a TAB, while the marker is read back
// by splitting on whitespace. Left raw, every key would split in two.
const SPACEY = { slug: 'x', url: 'https://h/a b?q=1 2' };
eq(alreadyReported([botComment([findingKey(SPACEY)])], [findingKey(SPACEY)]), true,
   'a url with spaces survives the marker round trip');
// The token itself, read out of the marker past the kind, must hold no whitespace: the
// marker is parsed by splitting on it, so a raw key would become two tokens.
eq(/^[0-9a-f]{12}$/.test(/<!-- ci-liveness-alarm [a-z-]+ (\S+) -->/.exec(alarmMarker([findingKey(SPACEY)]))?.[1] ?? ''), true,
   'and the token it writes is 12 hex digits with no whitespace of its own');

console.log('\nthe cases round three found missing');
// A mutation comparing urls alone, ignoring the slug, survived every case: nothing here had
// two findings sharing a url across different skills. Two skills can and do declare the same
// public dataset.
eq(corroborate([{ slug: 'a', url: 'https://shared/x' }], seen([{ slug: 'b', url: 'https://shared/x' }])).escalate, [],
   'the same url under a different skill is not corroboration');
// And one returning every finding as a first sighting survived too: the two lists must
// partition the input, not merely contain the right things.
const part = corroborate([AOU, ENA], seen([AOU]));
eq([part.escalate, part.firstSighting], [[AOU], [ENA]], 'escalate and firstSighting partition the findings');
eq(corroborate([AOU], seen([AOU])).firstSighting, [], 'an escalated finding is not also a first sighting');
// A body quoting a marker in a fenced example before the real footer: the parser took the
// FIRST match, so the quoted one won and the real footer stopped deduplicating.
eq(alreadyReported([{ user: { type: 'Bot' },
    body: `here is what a marker looks like:\n\n${alarmMarker([findingKey({ slug: 'z', url: 'q' })])}\n\nStill failing\n\n${alarmMarker([kAOU])}` }],
   [kAOU]), true, 'the footer marker is read, not one quoted earlier in the body');
// encodeURIComponent is not the only way to lose a distinction: converting to UTF-8 replaces
// a lone surrogate with U+FFFD, so two urls differing only in which surrogate they carry
// hashed identically and the first comment suppressed the second finding.
const S1 = findingKey({ slug: 'a', url: 'https://x/\uD800' });
const S2 = findingKey({ slug: 'a', url: 'https://x/\uD801' });
eq(alreadyReported([{ user: { type: 'Bot' }, body: alarmMarker([S1]) }], [S2]), false,
   'two urls differing only in a lone surrogate are different findings');

console.log('\nidentity');
eq(findingKey({ slug: 'a', url: 'b' }), 'a\tb', 'the key is slug and url');
// A tab cannot appear in either field, so no pair of distinct findings can collide.
eq(findingKey({ slug: 'a', url: 'b\tc' }) === findingKey({ slug: 'a\tb', url: 'c' }), true,
   'documented limit: a tab inside a url would collide, which no url contains');

console.log(failed ? `\n${failed} case(s) failed` : '\nall escalation cases pass');
process.exit(failed ? 1 : 0);
