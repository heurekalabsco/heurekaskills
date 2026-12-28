#!/usr/bin/env node
// Apply each mutation in mutations.tsv to scripts/corroborate.js, one at a time, and run
// scripts/corroborate-selftest.sh against it. The suite must go RED for every one.
//
//   node .github/fixtures/corroborate-selftest/mutate.mjs            # all of them
//   node .github/fixtures/corroborate-selftest/mutate.mjs <label>…   # only these
//
// NOT part of the `validate` workflow, and deliberately so: it rewrites a tracked file in place and
// takes minutes. It exists so the mutation count quoted in a PR body is reproducible rather than
// asserted — a count nobody can re-run is a claim about a program, not a measurement of one.
//
// A MUTATION THAT DID NOT APPLY IS NOT A SURVIVOR, and the two are indistinguishable from a green
// suite: both look exactly like a guard with no case behind it. So a `find` that matches zero times
// or more than once is refused as `unapplied` and reported separately, never counted either way.
//
// The file is restored from the ORIGINAL bytes read at the start, in a finally, so an interrupted
// run does not leave the tree mutated. Check `git diff` after a run that you killed.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const target = path.join(repo, 'scripts/corroborate.js');
// The report-shape rules corroborate.js enforces live in lib.js (fullReportFault, shared with the
// basis publisher since #717). A label beginning `lib:` mutates that file instead; everything else
// mutates corroborate.js. Both are restored from their original bytes in the finally.
const libTarget = path.join(repo, 'scripts/lib.js');
const suite = path.join(repo, 'scripts/corroborate-selftest.sh');
const listing = path.join(here, 'mutations.tsv');

const want = new Set(process.argv.slice(2));
const original = fs.readFileSync(target, 'utf8');
const libOriginal = fs.readFileSync(libTarget, 'utf8');

// `\n` in the TSV is a line break, which is how a multi-line mutation is expressed on one line of a
// tab-separated file. `\\n` is a LITERAL backslash-n, which the source itself contains in
// `join('\n')` — without that spelling those two mutations silently matched nothing, and a mutation
// that matches nothing is exactly what this script refuses to count.
const unescape = (s) => s
  .replace(/\\\\n/g, '\u0000')
  .replace(/\\n/g, '\n')
  .replace(/\u0000/g, '\\n');

const mutations = fs.readFileSync(listing, 'utf8')
  .split('\n')
  .filter((l) => l.trim() !== '' && !l.startsWith('#'))
  .map((l) => {
    const [label, find, replace = ''] = l.split('\t');
    return { label, find: unescape(find), replace: unescape(replace) };
  })
  .filter((m) => want.size === 0 || want.has(m.label));

const caught = [];
const survived = [];
const unapplied = [];

try {
  for (const m of mutations) {
    const onLib = m.label.startsWith('lib:');
    const file = onLib ? libTarget : target;
    const base = onLib ? libOriginal : original;
    const hits = base.split(m.find).length - 1;
    if (hits !== 1) {
      unapplied.push(`${m.label} (matched ${hits} times, needs exactly 1)`);
      process.stdout.write(`  ??   ${m.label.padEnd(32)} did not apply: ${hits} matches\n`);
      continue;
    }
    fs.writeFileSync(file, base.replace(m.find, m.replace));
    let red = false;
    let note = '';
    try {
      execFileSync(suite, { cwd: repo, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
      // Any non-zero exit is the suite refusing the mutant, including a syntax error from the
      // mutation itself — which is still a caught mutation, not a passed one.
      red = true;
      note = e.status === 0 ? '' : ` (suite exit ${e.status})`;
    }
    fs.writeFileSync(file, base);
    if (red) {
      caught.push(m.label);
      process.stdout.write(`  ok   ${m.label.padEnd(32)} caught${note}\n`);
    } else {
      survived.push(m.label);
      process.stdout.write(`  FAIL ${m.label.padEnd(32)} SURVIVED — no case covers it\n`);
    }
  }
} finally {
  fs.writeFileSync(target, original);
  fs.writeFileSync(libTarget, libOriginal);
}

process.stdout.write(`\n  ${caught.length} of ${caught.length + survived.length} applied mutations caught`
  + `${unapplied.length ? `, ${unapplied.length} did not apply` : ''}\n`);
for (const s of survived) process.stdout.write(`  SURVIVED: ${s}\n`);
for (const u of unapplied) process.stdout.write(`  UNAPPLIED: ${u}\n`);
process.exitCode = survived.length || unapplied.length ? 1 : 0;
