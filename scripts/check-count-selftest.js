#!/usr/bin/env node
// Cases for checkCounter in scripts/lib.js, the detector behind validate.js 4f-ter (#682 step 2):
// does a `## Try it` block print how many checks ran, and end non-zero when none did?
//
// Both directions matter, and they do not cost the same. A page refused when it complies costs
// the merge queue; a page passed when it does not costs a run that checked nothing and said
// nothing. So every shape accepted below was taken from a page in the registry that complies
// (named on the case), and every shape refused is one that really does exit 0 with no checks run.
//
// Rules this file follows, both inherited from fences-selftest.js:
//   1. Assert on the whole verdict -- python, reports, guard and the counter it read -- not on a
//      single boolean. A detector that reported a count for the wrong variable and then found a
//      "guard" on an unrelated one passed a boolean-only version of these cases.
//   2. Call the production function on markdown, through the same rawSection and pythonRegions
//      the validator uses, never a copy of its regexes.
//
// Usage:  node scripts/check-count-selftest.js
import { checkCounter, rawSection, hasSection, maskPython } from './lib.js';

let failed = 0;
let ran = 0;
const eq = (got, want, what) => {
  ran++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { console.error(`  FAIL ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`); failed++; }
  else console.log(`  ok   ${what}`);
};

const T = '`'.repeat(3);
const py = (...lines) => `${T}python\n${lines.join('\n')}\n${T}\n`;
// A page whose `## Try it` holds `block`, with a body section before it and one after, so the
// section extraction is exercised and a counter OUTSIDE the section cannot satisfy the rule.
const page = (block, { before = '', after = '' } = {}) =>
  `---\nname: x\n---\n\n## Usage\n\n${before}\n## Try it\n\n${block}\n## Limits\n\n${after}\n`;
const verdict = (md) => checkCounter(rawSection(md, 'Try it'));
const pass = (counter) => ({ python: true, reports: true, guard: true, counter });

console.log('accepted: a counted report and a zero test that ends the run');

eq(verdict(page(py(
  'checks = []',
  'def ok(cond, what):',
  '    print(("ok   " if cond else "FAIL ") + what)',
  '    checks.append((bool(cond), what))',
  'ok(1 == 1, "one")',
  'failed = [w for g, w in checks if not g]',
  'print(f"{len(checks)} checks ran, {len(failed)} failed")',
  'raise SystemExit(1 if failed or not checks else 0)'))),
  pass(['checks']), 'npcbench: f-string count, `not checks` inside SystemExit');

eq(verdict(page(py(
  'def ok(cond, what):',
  '    global ran',
  '    ran += 1',
  '    if not cond: fails.append(what)',
  'EXPECTED_CHECKS = 114',
  'ok(ran == EXPECTED_CHECKS - 1, "this block ran the checks it is specified to run")',
  'print("%d checks ran, %d failed" % (ran, len(fails)))',
  'sys.exit(1 if fails else 0)'))),
  pass(['ran']), 'scardock: %-format count, the count compared inside a check call');

eq(verdict(page(py(
  'print(f"{ran - len(failed)} of {ran} checks passed, {EXPECTED} expected")',
  'if failed or ran != EXPECTED:',
  '    raise SystemExit(f"FAILED: {len(failed)} failed, {ran} of {EXPECTED} ran")'))),
  pass(['ran']), 'complexmpnn: "N of M checks passed", the placeholder nearest the phrase is the count, `!=` then raise');

eq(verdict(page(py(
  'if not (checks == EXPECTED): raise AssertionError(f"{checks} checks reported, {EXPECTED} expected")',
  'print(f"all {checks} checks passed, {EXPECTED} expected")'))),
  pass(['checks']), 'cbioportal: guard BEFORE the print, `not (checks == ...)` then raise on one line');

eq(verdict(page(py(
  'print(f"{len(checks)} checks ran")',
  'raise SystemExit(',
  '    1 if failed or not checks',
  '    else 0)'))),
  pass(['checks']), 'an exit expression split over lines is read as one statement');

eq(verdict(page(py(
  'print(f"{n} checks ran")',
  'if n == 0:',
  '',
  '    raise SystemExit("no checks ran")'))),
  pass(['n']), '`if n == 0:` with the raise on the next non-blank line');

eq(verdict(page(py(
  'print("{} checks ran, {} failed".format(n, len(fails)))',
  'sys.exit(0 if n and not fails else 1)'))),
  pass(['n']), '.format with empty placeholders; a truthy test of the count in the exit expression');

eq(verdict(page(py(
  'print("{} failed of {} checks ran".format(len(fails), n))',
  'if not n: raise SystemExit(1)'))),
  pass(['n']), 'the SECOND empty placeholder is the count when it is the one before the phrase');

eq(verdict(page(py(
  'print("%d failed, %d checks ran" % (len(fails), ran))',
  'if ran < 1: sys.exit("none ran")'))),
  pass(['ran']), 'the SECOND %-conversion maps to the second argument');

eq(verdict(page(py(
  'print(len(checks), "checks ran")',
  'if not checks: raise SystemExit("zero")'))),
  pass(['checks']), 'print(n, "checks ran"): the value printed before the string');

eq(verdict(page(py(
  'print(f"all checks passed ({n_ok})")',
  'if not n_ok: raise SystemExit(1)'))),
  pass(['n_ok']), 'the count AFTER the phrase, the shape oma-browser and unichem print');

eq(verdict(page(py(
  'print(f"{len(checks):d} checks ran")',
  'raise SystemExit(1 if not checks else 0)'))),
  pass(['checks']), 'a format spec inside the placeholder is not part of the counted name');

eq(verdict(page(`${T}bash\ncat > t.py <<'PY'\nprint(f"{n} checks ran")\nif not n: raise SystemExit(1)\nPY\npython3 t.py\n${T}\n`)),
  pass(['n']), 'a heredoc inside a bash fence is python a reader runs, and is read');

console.log('refused: no count, or a count that cannot fail at zero');

eq(verdict(page(py(
  'fails = []',
  'def ok(cond, what):',
  '    if not cond: fails.append(what)',
  'print("FAILED: " + "; ".join(fails) if fails else "all checks passed")',
  'raise SystemExit(1 if fails else 0)'))),
  { python: true, reports: false, guard: false, counter: [] },
  'crop-ontology on 2026-12-28: "all checks passed" carries no count');

eq(verdict(page(py('print("23 checks ran")', 'raise SystemExit(0)'))),
  { python: true, reports: false, guard: false, counter: [] },
  'a literal number is not a count: it prints 23 whether or not anything ran');

eq(verdict(page(py('ok(n > 0, f"the per-set checks ran over {n} regions")'))),
  { python: true, reports: false, guard: false, counter: [] },
  'mobidb: "checks ran" as prose inside a message, with no count in front of it');

eq(verdict(page(py('# {n} checks ran', 'raise SystemExit(1 if not n else 0)'))),
  { python: true, reports: false, guard: false, counter: [] },
  'the phrase in a comment is not a report');

eq(verdict(page(py('print(f"all {n} checks passed")'))),
  { python: true, reports: true, guard: false, counter: ['n'] },
  'hgnc, ord, silva: a count printed, but zero checks prints "all 0 checks passed" and exits 0');

eq(verdict(page(py('print(f"{sum(ok)}/{len(ok)} checks passed")', 'raise SystemExit(0 if all(ok) else 1)'))),
  { python: true, reports: true, guard: false, counter: ['ok'] },
  'gwas-catalog: all([]) is True, so an empty run exits 0 -- not a zero test');

eq(verdict(page(py('print(f"{n} checks ran")', 'if not rows: raise SystemExit(1)'))),
  { python: true, reports: true, guard: false, counter: ['n'] },
  'a zero test on a DIFFERENT variable does not guard the count');

eq(verdict(page(py(
  'def get(n):',
  '    if not n:',
  '        raise SystemExit("bad record")',
  'print(f"all {n} checks passed")'))),
  { python: true, reports: true, guard: false, counter: ['n'] },
  'cellosaurus: a same-named `n` tested deeper than the count line is a different variable');

eq(verdict(page(py('print(f"{n} checks ran")'), { before: py('if not n: raise SystemExit(1)') })),
  { python: true, reports: true, guard: false, counter: ['n'] },
  'a guard outside `## Try it` does not count');

console.log('out of scope');

eq(verdict(page(`${T}bash\nset -e\ncurl -sf https://x.test/a | grep -q ok\n${T}\n`)),
  { python: false, reports: false, guard: false, counter: [] },
  'mutscan: a Try it with no python is not judged by this rule');

eq(verdict(page('Prose only, no fence.\n')),
  { python: false, reports: false, guard: false, counter: [] },
  'a Try it holding no code at all is not python');

console.log('audit of #734: each finding, reproduced as a case');

const NO = { python: true, reports: false, guard: false, counter: [] };
const sh = (...lines) => `${T}bash\n${lines.join('\n')}\n${T}\n`;

// 1. Only heredocs that are python are python. dimsum's Try it is shell and R; a heredoc of
// TSV or R fed to anything but python was read as python and the section was refusable.
eq(verdict(page(sh(
  "cat > runs.tsv <<'EOF'",
  'SRR8713496  bTDP1-IN-5A',
  'EOF',
  "Rscript - <<'R'",
  'library(data.table); print(fread("runs.tsv"))',
  'R'))),
  { python: false, reports: false, guard: false, counter: [] },
  'dimsum: a TSV heredoc and an R heredoc are not python, so the section is not judged');
eq(verdict(page(sh(
  "cat > check.py <<'EOF'",
  'print(f"{n} checks ran")',
  'if not n: raise SystemExit(1)',
  'EOF'))).guard, true, 'a heredoc written to a .py file is python');
eq(verdict(page(sh(
  'python3 - <<EOF',
  'print(f"{n} checks ran")',
  'if not n: raise SystemExit(1)',
  'EOF'))).guard, true, 'a heredoc fed to python is python, whatever its tag');
eq(verdict(page(sh(
  "cat > check <<'PYEOF'",
  'print(f"{n} checks ran")',
  'if not n: raise SystemExit(1)',
  'PYEOF',
  'python3 check'))).guard, true, 'a heredoc tagged PY... is python');

// 2. The section is whatever hasSection says it is.
{
  const md = `## Try it: smoke test\n\n${py('print("no count here")')}\n## Limits\n`;
  eq([hasSection(md, 'Try it'), verdict(md)], [true, NO],
     'a suffixed `## Try it: smoke test` is judged, not skipped');
}
eq(verdict(`<!--\n## Try it\n${py('print(f"{n} checks ran")', 'if not n: raise SystemExit(1)')}-->\n\n## Try it\n\n${py('print("no count")')}`),
   NO, 'a commented-out heading does not shadow the real section');
eq(verdict(`## Try it\n\n${py('print("no count")')}\n# Appendix\n\n${py('print(f"{n} checks ran")', 'if not n: raise SystemExit(1)')}`),
   NO, 'a count under a following H1 is outside the section');

// 3. The exit can be anywhere in the guarded block, not only on the next line.
eq(verdict(page(py(
  'print(f"{n} checks ran")',
  'if n == 0:',
  '    print("nothing was checked; the response was probably empty")',
  '    raise SystemExit(1)'))),
  pass(['n']), 'a log line before the raise inside `if n == 0:`');
eq(verdict(page(py(
  'print(f"{n} checks ran")',
  'if n == 0:',
  '    if verbose:',
  '        raise SystemExit(1)',
  '    print("nothing ran")'))).guard,
  false, 'an exit nested one level deeper inside the suite is conditional, and does not count');
eq(verdict(page(py(
  'print(f"{n} checks ran")',
  'if n == 0:',
  '    raise SystemExit(0)'))).guard,
  false, 'a suite that exits 0 is not a guard');

// 4. The zero branch has to be the one that exits non-zero.
eq(verdict(page(py('print(f"{n} checks ran")', 'raise SystemExit(0 if not n else 1)'))).guard,
   false, '`SystemExit(0 if not n else 1)` exits 0 at zero');
eq(verdict(page(py('print(f"{n} checks ran")', 'print(n > 0)'))).guard,
   false, '`print(n > 0)` is not a check: print is not a helper the section defines');
eq(verdict(page(py(
  'def ok(c, w):',
  '    pass',
  'print(f"{n} checks ran")',
  'ok(n >= 0, "count")'))).guard,
  false, '`ok(n >= 0, ...)` passes at zero');
eq(verdict(page(py('print(f"{n} checks ran")', 'sys.exit(1 if n else 0)'))).guard,
   false, '`sys.exit(1 if n else 0)` exits 0 at zero');
eq(verdict(page(py('print(f"{n} checks ran")', 'if n != 0: raise SystemExit(1)'))).guard,
   false, '`if n != 0:` is false at zero');

// 5. The count has to be printed, and really interpolated.
eq(verdict(page(py('summary = f"{n} checks ran"', 'if not n: raise SystemExit(1)'))),
   NO, 'a count assigned to a variable and never printed is not a report');
eq(verdict(page(py('print("{n} checks ran")', 'if not n: raise SystemExit(1)'))),
   NO, 'a non-f-string prints its braces literally');
eq(verdict(page(py('print("%d checks ran")', 'if not n: raise SystemExit(1)'))),
   NO, 'a %d with no % operator prints literally');
eq(verdict(page(py('log(f"{n} checks ran")', 'if not n: raise SystemExit(1)'))),
   NO, 'a string passed to anything but print or a std-stream write is not a report');
eq(verdict(page(py('sys.stdout.write(f"{n} checks ran\\n")', 'if not n: raise SystemExit(1)'))),
   pass(['n']), 'sys.stdout.write is a report');
eq(verdict(page(py('print("{n} checks ran".format(n=len(checks)))', 'if not checks: raise SystemExit(1)'))),
   pass(['checks']), 'a named .format placeholder reads the keyword argument');

// 6. No crash, and no quadratic time, on a page under the 1 MiB cap.
{
  // 130,000 DISTINCT names in one placeholder: the shape that overflowed `counter.push(...idents)`.
  const many = Array.from({ length: 130000 }, (_, i) => `v${i.toString(36)}`).join('+');   // ~730 KB
  const deep = 'not '.repeat(40000) + 'n';                                        // ~160 KB
  const md = page(py(`print(f"{${many}} checks ran")`, `if ${deep}: raise SystemExit(1)`,
    ...Array.from({ length: 3000 }, () => 'print(f"{n} checks ran")')));
  const t0 = Date.now();
  let r;
  try { r = verdict(md); } catch (e) { r = String(e); }
  eq([typeof r === 'object', Date.now() - t0 < 10000, md.length < 1024 * 1024], [true, true, true],
     `a ${Math.round(md.length / 1024)} KB page is judged without throwing, in bounded time`);
}

{
  // Many count lines, each naming a different counter: names times lines must not be the cost.
  const md = page(py(...Array.from({ length: 20000 }, (_, i) => `print(f"{v${i}} checks ran")`)));
  const t0 = Date.now();
  const r = verdict(md);
  eq([r.reports, r.guard, Date.now() - t0 < 10000], [true, false, true],
     `${Math.round(md.length / 1024)} KB of count lines with 20,000 distinct counters, judged in bounded time`);
}

// Not rated, fixed: the text mask stays the length of its source when an unterminated string
// ends in a backslash.
for (const src of ['x = "abc\\', "y = '\\", 's = """a\\']) {
  const m = maskPython(src);
  eq([m.text.length, m.code.length], [src.length, src.length], `masks of ${JSON.stringify(src)} keep its length`);
}

console.log('second audit of #734: fixed');

// B1. A shell comment on the opener is not the command.
eq(verdict(page(sh(
  "while read a b; do echo \"$a\"; done <<'RUNS'   # compare with the python version",
  'SRR8713496  bTDP1-IN-5A',
  'RUNS'))).python, false, 'dimsum: "python" in a shell comment on the opener does not make TSV python');
eq(verdict(page(sh(
  "cat > 'check.py' <<'EOF'   # quoted target",
  'print(f"{n} checks ran")',
  'if not n: raise SystemExit(1)',
  'EOF'))).guard, true, 'a quoted .py target survives comment stripping');

// B6. Restored after round 1 narrowed the extractor.
eq(verdict(page(sh(`python3 - <<<'print(f"{n} checks ran")'`))).python, true,
   'a here-string fed to python is python');
eq(verdict(page(sh(`cat <<<'print(f"{n} checks ran")'`))).python, false,
   'a here-string fed to cat is not');
eq(verdict(page(sh('python3 - \\', "  <<'EOF'", 'print(f"{n} checks ran")', 'if not n: raise SystemExit(1)', 'EOF'))).guard,
   true, 'a heredoc whose python command is on the backslash-continued line above');

// B7. Heading variants, judged as hasSection judges them (CommonMark: up to 3 spaces of indent).
{
  const md = `## Try<!-- note --> it\n\n${py('print("no count")')}\n## Limits\n`;
  eq([hasSection(md, 'Try it'), verdict(md)], [true, NO], 'a comment inside the heading text: still the section');
}
eq(verdict(`## Try it\n\n${py('print("no count")')}\n  # Appendix\n\n${py('print(f"{n} checks ran")', 'if not n: raise SystemExit(1)')}`),
   NO, 'an H1 indented two spaces still ends the section');
eq(verdict(`   ## Try it\n\n${py('print(f"{n} checks ran")', 'if not n: raise SystemExit(1)')}`).guard,
   true, 'a heading indented three spaces is a heading');

// B8. Linear time. A long identifier before a parenthesised string of repeated phrases stalled
// the round-1 detector past 10 s on a 7.6 KB page.
{
  const id = 'a'.repeat(4000);
  const md = page(py('n = 0', `if n: unused = ${id} + ("${'checks ran '.repeat(300)}")`,
    'print(f"{n} checks ran")', 'if not n: raise SystemExit(1)'));
  const t0 = Date.now();
  const r = verdict(md);
  eq([r.guard, Date.now() - t0 < 1000], [true, true],
     `a ${Math.round(md.length / 1024)} KB page with a long name before repeated phrases, judged in under a second`);
}
{
  const id = 'a'.repeat(15000);
  const md = page(py(`unused = ${id} + ("${'checks ran '.repeat(400)}")`));
  const t0 = Date.now();
  verdict(md);
  eq(Date.now() - t0 < 2000, true, 'the same at the longest line the detector reads, still bounded');
}

// B2/B3. Valid reports and guards the round-1 detector refused.
eq(verdict(page(py('print(', '    f"{n} checks ran"', ')', 'if not n: raise SystemExit(1)'))),
   pass(['n']), 'the string on its own line inside print(...)');
eq(verdict(page(py('summary = f"{n} checks ran"', 'print(summary)', 'if not n: raise SystemExit(1)'))),
   pass(['n']), 'a report assigned to a name and that name printed');
eq(verdict(page(py('summary = f"{n} checks ran"', 'log(summary)', 'if not n: raise SystemExit(1)'))),
   NO, 'a report assigned to a name that is never printed is still not a report');
eq(verdict(page(py('print(f"{n} checks ran")', 'sys.exit(0 if n else "no checks ran")'))),
   pass(['n']), 'a string in the failing branch of the exit exits 1');

console.log('known mis-reads: shapes this detector gets WRONG (recorded, not endorsed)');
// Found by the second audit of #734, each reproduced by running python. They are why the rule is
// a report and not a gate. Asserted at their CURRENT, WRONG verdict on purpose, as
// census-selftest does: if anyone fixes one, its case fails and points here.

eq(verdict(page(py('verbose = False', 'print(f"{n} checks ran")', 'if n == 0:', '    print("none")',
  '    if verbose: raise SystemExit(1)'))).guard,
   true, 'WRONG: an exit behind a further condition in the guarded block (verbose is False, so it exits 0)');
eq(verdict(page(py('def main():', '    print(f"{n} checks ran")', '    if n == 0:', '        return', '        raise SystemExit(1)', 'main()'))).guard,
   true, 'WRONG: an unreachable exit after `return` counts');
eq(verdict(page(py('def ok(c, w=""):', '    print("ok" if c else "FAIL", w)', 'print(f"{n} checks ran")', 'ok(n)'))).guard,
   true, 'WRONG: a helper that only logs is trusted to fail the run');
eq(verdict(page(py('minimum = 0', 'print(f"{n} checks ran")', 'if n < minimum: raise SystemExit(1)'))).guard,
   true, 'WRONG: a comparison against a name assumes the name is a positive count (minimum = 0 here)');
{
  const names = Array.from({ length: 17 }, (_, i) => `c${i}`);
  eq(verdict(page(py(...names.map((c) => `print(f"{${c}} checks ran")`), 'if not available_rows: raise SystemExit(1)'))).guard,
     true, 'WRONG: past 16 counted names any identifier is accepted, so a guard on an unrelated name counts');
}
eq(verdict(page(sh('cat > t.txt <<EOF', 'print(f"{n} checks ran")', 'EOF', 'python3 t.txt'))).python,
   false, 'WRONG: a heredoc written to a non-.py file and then run by python is not read as python');

// This file follows the rule it tests: it says how many cases ran, and an empty run fails.
console.log(`\n${ran} check-count cases ran, ${failed} failed`);
process.exit(failed || !ran ? 1 : 0);
