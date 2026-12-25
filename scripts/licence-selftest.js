#!/usr/bin/env node
// A census of what scripts/licence.js ACCEPTS: every licence notice this registry ships, the
// canonical SPDX text of all eight permitted licences, the holder spellings those notices and
// their upstreams use, and the SPDX expressions that have to keep working.
//
// WHY THE ACCEPT HALF COMES FIRST, AND ALONE. §8 of validate.js is under repair: two independent
// reviews found it accepts a notice saying the opposite of what it declares. But the failure this
// registry keeps producing is not a check that misses something — it is a check that starts
// refusing input that was always fine, and is then loosened until it misses everything. Eleven of
// fifteen findings in one recent round were a guard refusing valid data.
//
// So this file exists before the repair, not after it. It records what the rules accept TODAY, so
// that a tightened rule which has begun refusing a real notice, a real holder spelling or a real
// licence text shows up here as a failing case rather than as a contributor's problem six months
// on. Every case below passes against the unchanged rules. Cases are added to it as the repair
// proceeds — including valid inputs the current rules wrongly REFUSE, each named in the commit
// that fixes it.
//
// `.github/fixtures/licence-text/<id>.txt` holds the canonical SPDX text of each permitted
// licence, fetched from the SPDX licence list (spdx/license-list-data, text/<id>.txt). Five of the
// nineteen shipped notices carry that text rather than a copy of an upstream file, because
// K-Dense publishes a licence file for MIT only (NOTICE, lines 18-23) — so a rule that refused the
// canonical text would refuse five shipped notices by a second route.
//
// Usage:  node scripts/licence-selftest.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LICENCES, licenceId, licencePermitted, permittedBranches, licenceAcceptable,
  LICENCE_TEXT, licenceTextGaps, copyrightHolder, holderKey, spdxDnf,
} from './licence.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIX = path.join(ROOT, '.github', 'fixtures', 'licence-text');
const SKILLS = path.join(ROOT, 'skills');

let failed = 0;
let ran = 0;
const ok = (name, detail) => { ran += 1; console.log(`  ok   ${name.padEnd(52)} ${detail ?? ''}`); };
const bad = (name, detail) => { ran += 1; failed += 1; console.log(`  FAIL ${name.padEnd(52)} ${detail ?? ''}`); };
const is = (name, cond, detail) => (cond ? ok(name, detail) : bad(name, detail));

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

// §8's operative-text verdict: one alternative of the expression satisfied in full.
const textAccepted = (expr, text) => {
  const alts = permittedBranches(expr);
  if (!alts || !alts.length) return false;
  const flat = text.replace(/\s+/g, ' ');
  return alts.some((ids) => ids.every((id) => {
    const g = licenceTextGaps(id, flat);
    return !g.missing.length && !g.wrong.length;
  }));
};

console.log('\n== every notice this registry ships ==\n');

if (shipped.length !== 19) {
  bad('19 skills ship a notice', `found ${shipped.length} — update this census deliberately`);
} else {
  ok('19 skills ship a notice', `${shipped.map((s) => s.slug).join(' ').slice(0, 58)}…`);
}
for (const { slug, expr } of shipped) {
  is(`shipped notice accepted: ${slug}`, textAccepted(expr, notice(slug)), `license: ${expr}`);
}

console.log('\n== the canonical SPDX text of all eight permitted licences ==\n');

for (const id of LICENCES) {
  is(`canonical SPDX text accepted: ${id}`, textAccepted(id, canonical(id)),
    `${canonical(id).length} chars`);
}
// And the phrases this table requires really are that licence's own wording, checked against the
// fixture rather than against themselves.
for (const id of LICENCES) {
  const flat = canonical(id).replace(/\s+/g, ' ');
  const miss = LICENCE_TEXT[licenceId(id)].requires.filter((re) => !re.test(flat)).length;
  is(`required phrases are ${id}'s own wording`, miss === 0,
    `${LICENCE_TEXT[licenceId(id)].requires.length} phrase(s), ${miss} absent from the SPDX text`);
}

console.log('\n== hard-wrapping and the upstream spelling variants ==\n');

// Every one of these appears in a real licence file somewhere, and a notice carrying one is not
// thereby a different licence.
const mitCanon = canonical('MIT');
const variants = {
  'rewrapped to 40 columns': (s) => s.replace(/\s+/g, ' ').replace(/(.{1,40})(\s|$)/g, '$1\n'),
  'rewrapped to one line': (s) => s.replace(/\s+/g, ' '),
  'CRLF line endings': (s) => s.replace(/\n/g, '\r\n'),
  'curly quotes': (s) => s.replace(/"([^"]*)"/g, '“$1”').replace(/'/g, '’'),
  'en-dash for hyphen': (s) => s.replace(/(\w)-(\w)/g, '$1–$2'),
  'British sublicence': (s) => s.replace(/sublicense/g, 'sublicence'),
  'leading form feed and tabs': (s) => `\f\n${s.replace(/\n/g, '\n\t')}`,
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

console.log('\n== the holder spellings these notices and their upstreams use ==\n');

const holders = [
  ['Copyright (c) 2025 K-Dense Inc.', 'K-Dense Inc.'],
  ['Copyright (c) 2024, Pachter Lab', 'Pachter Lab'],
  ['Copyright 2024 Pachter Lab', 'Pachter Lab'],
  ['Copyright (c) 2025 NVIDIA CORPORATION & AFFILIATES. All rights reserved.', 'NVIDIA CORPORATION & AFFILIATES'],
  ['Copyright (c) 2026 Lorena A. Barba', 'Lorena A. Barba'],
  ['Copyright (c) 2026 Stephen D. Turner', 'Stephen D. Turner'],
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
for (const line of [
  'The above copyright notice and this permission notice shall be included',
  '  you may not use this file except in compliance with the License',
  "b. Adapter's License means the license You apply to Your Copyright",
  'Copyright K-Dense Inc.',
]) {
  is(`not read as a holder line: ${line.trim().slice(0, 44)}`, copyrightHolder(line) === null);
}

// Every shipped notice's own copyright line against the holder NOTICE credits for that skill's
// source. Nothing above reaches the holder path, and a holder rule is exactly the kind that
// starts refusing.
const credited = new Map();
{
  const text = fs.readFileSync(path.join(ROOT, 'NOTICE'), 'utf8');
  const isListLine = (line) => /^\s{2,}(?:skills\/[a-z0-9-]+\s*)+$/.test(line);
  for (const stanza of text.split(/^[-=]{5,}[ \t]*$/m)) {
    const lines = stanza.split('\n');
    const inStanza = lines.filter(isListLine)
      .flatMap((l) => [...l.matchAll(/skills\/([a-z0-9-]+)/g)].map((m) => m[1]));
    const hs = lines.map(copyrightHolder).filter(Boolean);
    for (const slug of inStanza) {
      const set = credited.get(slug) ?? new Set();
      for (const h of hs) set.add(holderKey(h));
      credited.set(slug, set);
    }
  }
}
for (const { slug } of shipped) {
  const want = credited.get(slug) ?? new Set();
  const hs = [...new Set(notice(slug).split('\n').map(copyrightHolder).filter(Boolean))];
  is(`holder agrees with NOTICE: ${slug}`,
    want.size > 0 && hs.some((h) => want.has(holderKey(h))),
    `${JSON.stringify(hs)} vs ${JSON.stringify([...want])}`);
}

console.log('\n== the SPDX expressions that have to keep working ==\n');

for (const expr of [
  'MIT', 'mit', 'Apache-2.0', 'CC-BY-4.0 AND Apache-2.0', 'Apache-2.0 OR CC-BY-4.0',
  'MIT OR BSD-2-Clause', 'BSD-2-Clause OR MIT', '(MIT)', '((MIT OR ISC))',
  'MIT AND (Apache-2.0 OR BSD-3-Clause)', 'Apache-2.0+',
  // One permitted alternative satisfies the grant, so an expression offering a licence this
  // registry does not permit ALONGSIDE one it does is accepted, and §8 then checks the notice
  // against the permitted side. That is deliberate, and it is what §3b's message already says.
  'GPL-3.0-only OR MIT', 'MIT OR GPL-3.0-only',
]) {
  is(`expression permitted: ${expr.slice(0, 44)}`, licenceAcceptable(expr) === true);
}
is('every permitted licence id is permitted on its own',
  LICENCES.every((l) => licencePermitted(l) && licenceAcceptable(l)));
// The stanza-label pairing §7a does.
for (const [expr, label] of [
  ['MIT', 'MIT'], ['CC-BY-4.0 AND Apache-2.0', 'CC-BY-4.0'], ['CC-BY-4.0 AND Apache-2.0', 'Apache-2.0'],
  ['MIT OR BSD-2-Clause', 'BSD-2-Clause'], ['MIT AND (Apache-2.0 OR ISC)', 'ISC'],
]) {
  const dnf = spdxDnf(expr);
  is(`stanza label pairs: ${label} in ${expr}`,
    dnf !== null && dnf.flat().some((x) => licenceId(x) === licenceId(label)));
}

// The census is only a control if it ran. A rule that accepts everything would also pass every
// case above, so assert the one thing an accept-only census can assert about itself.
is('control: an empty notice is not accepted', textAccepted('MIT', '') === false);
is('control: the census really ran', ran > 80, `${ran} cases`);

console.log(`\n${failed ? `${failed} of ${ran} cases FAILED` : `all ${ran} cases pass`}\n`);
process.exit(failed ? 1 : 0);
