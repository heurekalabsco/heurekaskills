#!/usr/bin/env node
// Exercise scripts/licence.js: the rules §8 of validate.js enforces on the licence notice every
// adapted skill ships.
//
// THE ACCEPT HALF WAS WRITTEN AND COMMITTED BEFORE THE GUARDS BELOW IT WERE TOUCHED, against the
// rules as they then stood, and every case in it passed. Three valid inputs joined it afterwards
// because the rules of the day REFUSED them, each in the commit that fixed it: a CRLF holder
// line, seven `(MIT OR BSD-2-Clause)` conjuncts, and `Copyright (c) 2013--, scikit-bio
// development team.`
//
// WHY THAT ORDER. The failure this registry keeps
// producing is not a check that misses something; it is a check that starts refusing input that
// was always fine, and is then loosened until it misses everything. So the first half of this
// file is a census of the VALID population — every notice this registry actually ships, plus the
// canonical SPDX text of all eight permitted licences, plus the holder spellings and SPDX
// expressions that have to keep working — asserted ACCEPTED. It was written and committed before
// the guards below it were touched, and it is the control that says a tightened guard has started
// refusing good input rather than only bad input.
//
// The second half is the refuse half: notices whose operative text has been tampered with, and
// expressions that cannot be read. Each asserts the MESSAGE, not the exit code, because every
// case here can fail for a reason that has nothing to do with what it is testing.
//
// `.github/fixtures/licence-text/<id>.txt` holds the canonical SPDX text of each permitted
// licence, fetched from the SPDX licence list (spdx/license-list-data, text/<id>.txt). It is
// there so the operative passages compiled into scripts/licence.js can be checked against the
// licence they claim to be, rather than against themselves.
//
// Usage:  node scripts/licence-selftest.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LICENCES, licenceId, licencePermitted, permittedBranches, licenceAcceptable,
  LICENCE_TEXT, NO_COPYRIGHT_HOLDER, licenceTextGaps, copyrightHolder, holderKey,
  normaliseNotice, spdxTree, anyPermittedAlternative, permittedAlternativeWith,
  permittedAlternatives, MAX_ALTERNATIVES, isPlaceholderHolder, passageDivergence,
} from './licence.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIX = path.join(ROOT, '.github', 'fixtures', 'licence-text');
const SKILLS = path.join(ROOT, 'skills');

let failed = 0;
let ran = 0;
const ok = (name, detail) => { ran += 1; console.log(`  ok   ${name.padEnd(52)} ${detail ?? ''}`); };
const bad = (name, detail) => { ran += 1; failed += 1; console.log(`  FAIL ${name.padEnd(52)} ${detail}`); };
const is = (name, cond, detail) => (cond ? ok(name, detail) : bad(name, detail));

// The notice a skill ships, read the way §8 reads it.
const notice = (slug) => fs.readFileSync(path.join(SKILLS, slug, 'LICENSE.txt'), 'utf8');
const canonical = (id) => fs.readFileSync(path.join(FIX, `${id}.txt`), 'utf8');

// Which licence each shipped notice is checked against. Read off the frontmatter rather than
// listed here, so a skill whose `license:` changes cannot drift out of this census silently.
const shipped = fs.readdirSync(SKILLS)
  .filter((s) => fs.existsSync(path.join(SKILLS, s, 'LICENSE.txt')))
  .sort()
  .map((slug) => {
    const md = fs.readFileSync(path.join(SKILLS, slug, 'SKILL.md'), 'utf8');
    return { slug, expr: (/^license:[ \t]*(.*)$/m.exec(md)?.[1] ?? '').trim() };
  });

// Whether a notice satisfies a licence's operative-text requirement at all. One alternative of
// the expression has to be satisfied in full, which is what §8 asks.
const textAccepted = (expr, text) => {
  const alts = permittedAlternatives(expr);
  if (!alts || !alts.length) return false;
  return alts.some((ids) => ids.every((id) => {
    const g = licenceTextGaps(id, normaliseNotice(text));
    return !g.missing.length && !g.wrong.length && !g.unknown;
  }));
};

console.log('\n== the valid population: it must all be ACCEPTED ==\n');

// 1. Every notice this registry ships, against the licence its own frontmatter declares.
if (shipped.length !== 19) {
  bad('19 skills ship a notice', `found ${shipped.length} — update this census deliberately`);
} else {
  ok('19 skills ship a notice', shipped.map((s) => s.slug).join(' ').slice(0, 60) + '…');
}
for (const { slug, expr } of shipped) {
  is(`shipped notice accepted: ${slug}`, textAccepted(expr, notice(slug)), `license: ${expr}`);
}

// 2. The canonical SPDX text of all eight permitted licences. A notice assembled from the SPDX
//    text rather than copied from an upstream file is the documented fallback (NOTICE §18-23),
//    so refusing one would refuse five of the notices above by a different route.
for (const id of LICENCES) {
  is(`canonical SPDX text accepted: ${id}`, textAccepted(id, canonical(id)),
    `${canonical(id).length} chars`);
}

// 3. The operative passages compiled into licence.js really are that licence's own wording.
//    Checked against the fixture, so a passage retyped rather than copied shows up here rather
//    than as a notice that silently cannot pass.
for (const id of LICENCES) {
  const canon = normaliseNotice(canonical(id));
  const miss = LICENCE_TEXT[licenceId(id)].requires
    .filter(({ re }) => !re.test(canon))
    .length;
  is(`passages are ${id}'s own wording`, miss === 0,
    `${LICENCE_TEXT[licenceId(id)].requires.length} passage(s), ${miss} absent from the SPDX text`);
}

// 4. Hard-wrapping and the upstream spelling variants. Every one of these appears in a real
//    licence file somewhere, and a notice carrying one is not thereby a different licence.
const mitCanon = canonical('MIT');
const variants = {
  'rewrapped to 40 columns': (s) => s.replace(/\s+/g, ' ').replace(/(.{1,40})(\s|$)/g, '$1\n'),
  'rewrapped to one line': (s) => s.replace(/\s+/g, ' '),
  'CRLF line endings': (s) => s.replace(/\n/g, '\r\n'),
  'curly quotes': (s) => s.replace(/"([^"]*)"/g, '“$1”').replace(/'/g, '’'),
  'en-dash for hyphen': (s) => s.replace(/(\w)-(\w)/g, '$1–$2'),
  'British sublicence': (s) => s.replace(/sublicense/g, 'sublicence'),
  'British licence throughout': (s) => s.replace(/license/gi, (m) => (m[0] === 'L' ? 'Licence' : 'licence')),
  'COPYRIGHT HOLDER singular': (s) => s.replace(/COPYRIGHT HOLDERS/g, 'COPYRIGHT HOLDER'),
  'leading form feed and tabs': (s) => '\f\n' + s.replace(/\n/g, '\n\t'),
};
for (const [name, f] of Object.entries(variants)) {
  is(`MIT variant accepted: ${name}`, textAccepted('MIT', f(mitCanon)));
}
is('BSD-3 variant accepted: named organisation in clause 3',
  textAccepted('BSD-3-Clause',
    canonical('BSD-3-Clause').replace('the copyright holder', 'Example Institute of Technology')));
is('BSD-2 variant accepted: COPYRIGHT HOLDER singular',
  textAccepted('BSD-2-Clause',
    canonical('BSD-2-Clause').replace(/COPYRIGHT HOLDERS/g, 'COPYRIGHT HOLDER')));
is('ISC variant accepted: ISC DISCLAIMS for THE AUTHOR DISCLAIMS',
  textAccepted('ISC', canonical('ISC').replace('THE AUTHOR DISCLAIMS', 'ISC DISCLAIMS')));

// 5. Holder spellings that must keep parsing. The first three are shipped; the rest are the
//    upstream files those skills' notices were read against.
const holders = [
  ['Copyright (c) 2025 K-Dense Inc.', 'K-Dense Inc.'],
  ['Copyright (c) 2024, Pachter Lab', 'Pachter Lab'],
  ['Copyright 2024 Pachter Lab', 'Pachter Lab'],
  ['Copyright (c) 2025 NVIDIA CORPORATION & AFFILIATES. All rights reserved.', 'NVIDIA CORPORATION & AFFILIATES'],
  ['Copyright (c) 2026 Lorena A. Barba', 'Lorena A. Barba'],
  ['Copyright (c) 2026 Stephen D. Turner', 'Stephen D. Turner'],
  ['Copyright (c) 2013--, scikit-bio development team.', 'scikit-bio development team.'],
  ['Copyright (c) 2013-, scikit-bio development team.', 'scikit-bio development team.'],
  ['Copyright (c) 2017-2018, P. Angerer, F. Alexander Wolf, Theis Lab', 'P. Angerer, F. Alexander Wolf, Theis Lab'],
  ['Copyright (c) 2025, scverse®', 'scverse®'],
  ['   Copyright 2021 - 2023 datamol.io', 'datamol.io'],
  ['Copyright © 2020 - present Example Foundation', 'Example Foundation'],
  ['Copyright (c) 2013–2024 Example Lab, All rights reserved.', 'Example Lab'],
];
for (const [line, want] of holders) {
  const got = copyrightHolder(line);
  is(`holder parsed: ${line.trim().slice(0, 44)}`, got === want, `-> ${JSON.stringify(got)}`);
}
is('holderKey folds a trailing period',
  holderKey('NVIDIA CORPORATION & AFFILIATES.') === holderKey('NVIDIA CORPORATION & AFFILIATES'));

// 6. SPDX expressions that must keep parsing and keep being permitted.
const acceptExpr = [
  'MIT', 'mit', 'Apache-2.0', 'CC-BY-4.0 AND Apache-2.0', 'Apache-2.0 OR CC-BY-4.0',
  'MIT OR BSD-2-Clause', 'BSD-2-Clause OR MIT', '(MIT)', '((MIT OR ISC))',
  'MIT AND (Apache-2.0 OR BSD-3-Clause)', 'GPL-3.0-only OR MIT', 'MIT OR GPL-3.0-only',
  'Apache-2.0+',
  // Six conjuncts passed before this round and seven did not; both are well-formed and both
  // name only permitted licences, so both have to pass.
  ...[6, 7, 8].map((n) => Array.from({ length: n }, () => '(MIT OR BSD-2-Clause)').join(' AND ')),
];
for (const expr of acceptExpr) {
  is(`expression permitted: ${expr.slice(0, 44)}`, licenceAcceptable(expr) === true);
}
is('every permitted licence id is permitted on its own',
  LICENCES.every((l) => licencePermitted(l) && licenceAcceptable(l)));

// 7. The stanza-label pairing §7a does, over expressions that must keep pairing.
for (const [expr, label] of [
  ['MIT', 'MIT'], ['CC-BY-4.0 AND Apache-2.0', 'CC-BY-4.0'], ['CC-BY-4.0 AND Apache-2.0', 'Apache-2.0'],
  ['MIT OR BSD-2-Clause', 'BSD-2-Clause'], ['MIT AND (Apache-2.0 OR ISC)', 'ISC'],
]) {
  is(`stanza label pairs: ${label} in ${expr}`, permittedAlternativeWith(expr, label) === true);
}

// 8. The whole of §8's shipped-notice verdict, holder and all, for every adapted skill. Nothing
//    above checks the holder path, and a holder rule is exactly the kind that starts refusing.
const credited = new Map();   // slug -> the holder keys NOTICE credits, read the way §7 reads them
{
  const text = normaliseNotice.lines(fs.readFileSync(path.join(ROOT, 'NOTICE'), 'utf8'));
  const isListLine = (line) => /^\s{2,}(?:skills\/[a-z0-9-]+\s*)+$/.test(line);
  for (const stanza of text.split(/^[-=]{5,}[ \t]*$/m)) {
    const lines = stanza.split('\n');
    const inStanza = lines.filter(isListLine)
      .flatMap((l) => [...l.matchAll(/skills\/([a-z0-9-]+)/g)].map((m) => m[1]));
    const hs = lines.map(copyrightHolder).filter(Boolean).filter((h) => !isPlaceholderHolder(h));
    for (const slug of inStanza) {
      const set = credited.get(slug) ?? new Set();
      for (const h of hs) set.add(holderKey(h));
      credited.set(slug, set);
    }
  }
}
for (const { slug } of shipped) {
  const want = credited.get(slug) ?? new Set();
  const hs = [...new Set(normaliseNotice.lines(notice(slug)).split('\n')
    .map(copyrightHolder).filter(Boolean).filter((h) => !isPlaceholderHolder(h)))];
  is(`holder agrees with NOTICE: ${slug}`,
    want.size > 0 && hs.length > 0 && hs.every((h) => want.has(holderKey(h))),
    `${JSON.stringify(hs)} vs ${JSON.stringify([...want])}`);
}

console.log('\n== tampered and unreadable input: it must all be REFUSED ==\n');

// 9. THE ONE THIS ROUND EXISTS FOR. Text inserted into the middle of a grant, and an operative
//    sentence deleted. Both passed before, because the required phrases were matched
//    independently and anywhere, so the gap between two of them accepted anything at all.
//     Every tamper below is written against the WRAPPED file rather than a normalised copy of
//     it, because that is the file an editor touches — and `\s+` between the words, because a
//     literal that silently failed to match would leave the notice intact and score as a pass.
const re = (words) => new RegExp(words.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'));
const sub = (text, words, to) => {
  const r = re(words);
  if (!r.test(text)) throw new Error(`selftest: "${words.slice(0, 40)}" is not in the text it was to be spliced into`);
  return text.replace(r, to);
};
const insertions = [
  ['a restriction spliced into the MIT grant',
    (s) => sub(s, 'obtaining a copy',
      'obtaining a copy FOR NONCOMMERCIAL ACADEMIC USE ONLY, and no rights are granted to any commercial entity,')],
  ['two words spliced into the MIT grant',
    (s) => sub(s, 'to deal in the Software', 'to deal NONCOMMERCIALLY in the Software')],
  ['the MIT limitation of liability deleted',
    (s) => sub(s, 'IN NO EVENT SHALL THE AUTHORS', 'IN NO EVENT SHALL NOBODY AT ALL')],
  ['the MIT permission-notice condition deleted',
    (s) => sub(s, 'The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.', '')],
  ['a sentence spliced into the MIT disclaimer',
    (s) => sub(s, 'WITHOUT WARRANTY OF ANY KIND', 'WITHOUT WARRANTY OF ANY KIND AND ONLY FOR EVALUATION')],
];
for (const [name, f] of insertions) {
  is(`refused: ${name}`, textAccepted('MIT', f(notice('biopython'))) === false);
}
is('refused: a restriction spliced into the BSD-3 disclaimer',
  textAccepted('BSD-3-Clause',
    sub(canonical('BSD-3-Clause'), 'ARE DISCLAIMED.', 'ARE DISCLAIMED. COMMERCIAL USE IS PROHIBITED.')) === false);
is('refused: the Apache patent grant deleted',
  textAccepted('Apache-2.0',
    canonical('Apache-2.0').replace(/3\. Grant of Patent License\.[\s\S]*?filed\./, '')) === false);
is('refused: a restriction spliced into the CC-BY attribution condition',
  textAccepted('CC-BY-4.0',
    sub(canonical('CC-BY-4.0'), 'a. Attribution.', 'a. Attribution. Commercial reuse is excluded.')) === false);
is('refused: the CC-BY limitation of liability deleted',
  textAccepted('CC-BY-4.0',
    sub(canonical('CC-BY-4.0'), 'To the extent possible, in no event will the Licensor be liable to You', '')) === false);

// 9a. And the failure has to say WHERE, or the next contributor loosens the check rather than
//     fixing the notice. The splice above sits 13 words into a 162-word passage.
{
  const tampered = normaliseNotice(sub(notice('biopython'), 'obtaining a copy',
    'obtaining a copy FOR NONCOMMERCIAL ACADEMIC USE ONLY,'));
  const [{ text }] = LICENCE_TEXT.mit.requires;
  const d = passageDivergence(text, tampered);
  is('the divergence point is reported', d.words === 13 && d.of === 162 && /obtaining a copy/.test(d.context),
    `${d.words} of ${d.of}: "${d.context}"`);
  const whole = passageDivergence(text, normaliseNotice(notice('biopython')));
  is('an intact notice diverges nowhere', whole.words === whole.of, `${whole.words} of ${whole.of}`);
}

// 10. The two-line stub and the title-only notice, which an earlier audit passed.
is('refused: a two-line MIT stub',
  textAccepted('MIT', 'MIT License\n\nCopyright (c) 2025 K-Dense Inc.\n') === false);
is('refused: the heading alone',
  textAccepted('Apache-2.0', 'Apache License\nVersion 2.0, January 2004\n') === false);

// 11. One licence's text under another's declaration, both directions.
for (const [declared, carried] of [
  ['MIT', 'Apache-2.0'], ['Apache-2.0', 'MIT'], ['BSD-2-Clause', 'BSD-3-Clause'],
  ['BSD-3-Clause', 'BSD-2-Clause'], ['CC-BY-4.0', 'CC0-1.0'], ['ISC', 'MIT'], ['Unlicense', 'CC0-1.0'],
]) {
  is(`refused: ${carried} text under license: ${declared}`,
    textAccepted(declared, canonical(carried)) === false);
}

// 12. Expressions that cannot be read. `MIT++` crashed the validator outright before this round;
//     the rest were accepted with the unreadable half silently discarded.
const refuseExpr = [
  'MIT++', 'MIT+ +', 'MIT OR %', 'MIT AND', 'AND MIT', 'MIT OR OR BSD-2-Clause',
  'MIT WITH', 'MIT WITH Not-An-SPDX-Exception', 'MIT WITH AdditionRef-Local-Terms',
  'MIT WITH Classpath-exception-2.0 WITH Classpath-exception-2.0',
  'GPL-3.0-only OR ()', '(MIT', 'MIT)', '()', '', '   ',
  'GPL-3.0-only AND (MIT OR BSD-2-Clause)', 'GPL-3.0-only', 'Proprietary',
  'MIT; BSD-2-Clause', 'MIT,BSD-2-Clause',
];
for (const expr of refuseExpr) {
  is(`expression refused: ${JSON.stringify(expr).slice(0, 48)}`, licenceAcceptable(expr) === false);
}
// Deeply nested input must be REPORTED, not thrown and not stack-overflowed.
for (const depth of [40, 500, 5000, 50000]) {
  let verdict;
  try { verdict = permittedBranches('('.repeat(depth) + 'MIT' + ')'.repeat(depth)); }
  catch (e) { verdict = `THREW ${e.constructor.name}`; }
  is(`${depth} nested parens reported, not thrown`, verdict === null, String(verdict));
}
// And a genuinely huge but well-formed expression must be refused with a reason rather than
// crawling: more alternatives than §8 can check is a refusal, not a pass.
{
  const wide = Array.from({ length: 24 }, () => '(MIT OR BSD-2-Clause)').join(' AND ');
  let verdict;
  try { verdict = permittedAlternatives(wide); } catch (e) { verdict = `THREW ${e.constructor.name}`; }
  is('2^24 alternatives refused, not enumerated', verdict === null, String(verdict));
}

// 13. The stanza-label hole: a label that only appears in a branch §3b rejects.
for (const [expr, label] of [
  ['MIT OR (CC-BY-4.0 AND GPL-3.0-only)', 'CC-BY-4.0'],
  ['MIT AND BSD-2-Clause', 'Apache-2.0'],
  ['GPL-3.0-only AND CC-BY-4.0', 'CC-BY-4.0'],
]) {
  is(`stanza label refused: ${label} only in a rejected branch of ${expr.slice(0, 36)}`,
    permittedAlternativeWith(expr, label) === false);
}

// 14. Holder rules. The placeholder is the one the Apache appendix carries in four shipped
//     notices, and a notice whose ONLY copyright line is that template names nobody.
for (const p of ['[name of copyright owner]', '<copyright holders>', '<owner>', '[fullname]', '<name of author>', '[yyyy] [name of copyright owner]']) {
  is(`placeholder refused as a holder: ${p}`, isPlaceholderHolder(p) === true);
}
for (const h of ['K-Dense Inc.', 'Pachter Lab', 'NVIDIA CORPORATION & AFFILIATES', 'scverse®', 'Lorena A. Barba']) {
  is(`real holder is not a placeholder: ${h}`, isPlaceholderHolder(h) === false);
}
for (const line of [
  'The above copyright notice and this permission notice shall be included',
  '  you may not use this file except in compliance with the License',
  'Copyright and related rights are waived',
  'b. Adapter\'s License means the license You apply to Your Copyright',
  'Copyright K-Dense Inc.',
]) {
  is(`not read as a holder line: ${line.trim().slice(0, 44)}`, copyrightHolder(line) === null);
}

// 15. An unknown phrase key must be a reported failure, never a throw. It cannot happen while
//     LICENCES and LICENCE_TEXT agree — licence.js refuses to load otherwise — but §8 indexes
//     that table with an id that came from an expression, and the crash this round fixed was
//     exactly that index missing.
{
  let g;
  try { g = licenceTextGaps('not-a-licence', 'anything at all'); }
  catch (e) { g = `THREW ${e.constructor.name}`; }
  is('unknown licence id reported, not thrown', typeof g === 'object' && g?.unknown === true, String(g?.unknown ?? g));
}

// 16. The guard has to be able to fire. A check that passes everything and a check that refuses
//     everything both report "ok" on the accept half above only if it is really running, so
//     assert the two mutation controls directly.
is('control: an empty notice is refused', textAccepted('MIT', '') === false);
is('control: the accept path really ran', ran > 100, `${ran} cases`);

console.log(`\n${failed ? `${failed} of ${ran} cases FAILED` : `all ${ran} cases pass`}\n`);
process.exit(failed ? 1 : 0);
