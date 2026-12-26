// Cases for scripts/liveness-escalation.js.
//
// The accept direction FIRST, and it is the whole point: a dataset that is genuinely dead
// must still reach the alarm. A two-strikes rule that quietly never escalates would be a
// worse failure than the noise it replaces, because nothing in the output would say so.
// Then the refuse direction, built from the four real runs on #659.
import { corroborate, previousDead, findingKey } from './liveness-escalation.js';

let failed = 0;
const eq = (got, want, what) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { console.error(`  FAIL ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`); failed++; }
  else console.log(`  ok   ${what}`);
};

const AOU = { slug: 'all-of-us', url: 'https://public.api.researchallofus.org/v1/cdrVersions' };
const ENA = { slug: 'ena', url: 'https://ftp.sra.ebi.ac.uk/vol1/fastq/SRR197/006/SRR1972616/SRR1972616_2.fastq.gz' };
const CHEBI = { slug: 'chebi-rhea', url: 'https://www.ebi.ac.uk/chebi/backend/api/public/es_search/' };

console.log('accept: a dataset that is really dead must still escalate');
eq(corroborate([AOU], [AOU]).escalate, [AOU], 'the same skill and url twice running escalates');
eq(corroborate([AOU, ENA], [AOU, ENA]).escalate, [AOU, ENA], 'two findings repeated both escalate');
eq(corroborate([AOU, ENA], [ENA]).escalate, [ENA],
   'one repeated and one new: the repeated one escalates, and the new one does not block it');
// A url that moves between runs is a different finding, which is correct: a redirect or a
// path change is not the same claim about the same resource.
eq(corroborate([{ slug: 'ena', url: 'https://x/a' }], [{ slug: 'ena', url: 'https://x/b' }]).escalate, [],
   'same skill, different url, is not corroboration');

console.log('\nrefuse: the four real runs on #659, none of which repeated');
eq(corroborate([AOU], [CHEBI]).escalate, [], 'all-of-us after chebi-rhea does not escalate');
eq(corroborate([CHEBI], [ENA]).escalate, [], 'chebi-rhea after ena does not escalate');
eq(corroborate([ENA], [AOU]).escalate, [], 'ena after all-of-us does not escalate');
eq(corroborate([AOU], []).escalate, [], 'a first sighting after a clean run does not escalate');
eq(corroborate([AOU], [CHEBI]).firstSighting, [AOU], 'the held finding is reported as a first sighting');

console.log('\nunknown previous state is not a clean previous run');
// This is the distinction that makes the rule safe to turn on. If an unreadable report read
// as "the last run saw nothing", every first sighting would escalate immediately and the
// rule would do nothing at all — green, and useless.
eq(previousDead(undefined), null, 'a missing body is unknown, not empty');
eq(previousDead('some unrelated issue text'), null, 'an unrelated body is unknown');
eq(previousDead('<!-- ci-liveness v1 -->\n```json\n{not json}\n```'), null, 'unparseable json is unknown');
eq(previousDead('<!-- ci-liveness v1 -->\n```json\n{"checkedAt":"x"}\n```'), null, 'a report with no dead array is unknown');
eq(previousDead('<!-- ci-liveness v1 -->\n```json\n{"dead":[]}\n```'), [], 'a report with an empty dead array IS empty');
eq(previousDead(`<!-- ci-liveness v1 -->\n\`\`\`json\n${JSON.stringify({ dead: [{ slug: 'ena', url: 'u', status: 404, reason: 'r' }] })}\n\`\`\``),
   [{ slug: 'ena', url: 'u' }], 'a real report yields its slug/url pairs, dropping the rest');

eq(corroborate([AOU], null).escalate, [], 'unknown previous state holds rather than escalates');
eq(corroborate([AOU], null).firstSighting, [AOU], 'and says so as a first sighting');
eq(corroborate([], null).reason, 'no findings', 'no findings with no previous report is not an alarm');

console.log('\nidentity');
eq(findingKey({ slug: 'a', url: 'b' }), 'a\tb', 'the key is slug and url');
// A tab cannot appear in either field, so no pair of distinct findings can collide.
eq(findingKey({ slug: 'a', url: 'b\tc' }) === findingKey({ slug: 'a\tb', url: 'c' }), true,
   'documented limit: a tab inside a url would collide, which no url contains');

console.log(failed ? `\n${failed} case(s) failed` : '\nall escalation cases pass');
process.exit(failed ? 1 : 0);
