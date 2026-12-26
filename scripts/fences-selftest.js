// Cases for codeFences / pythonRegions in scripts/lib.js.
//
// Every case here is a bug that was actually hit while converting the registry off bare
// `assert` (#682), not a hypothetical. Three of the four made a cruder extractor report
// zero statements in a file that held nineteen, which is the shape of failure this whole
// change exists to remove: a check that reports clean because it looked in the wrong place.
import { codeFences, pythonRegions } from './lib.js';

let failed = 0;
const eq = (got, want, what) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { console.error(`  FAIL ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`); failed++; }
  else console.log(`  ok   ${what}`);
};
const asserts = (md) => pythonRegions(md)
  .flatMap((s) => s.split('\n'))
  .filter((l) => /(^|;)\s*assert(\s|$)/.test(l)).length;

// 1. Four-backtick fences, both directions. CommonMark reads the content of a ```` fence
//    as literal text, so a ```python inside one is an EXAMPLE of a fence, not a fence --
//    nothing in it is python a reader runs. A ```python AFTER that wrapper closes is real,
//    and that is the shape on scientific-critical-thinking, where a regex that could not
//    count backticks treated the wrapper as the opener, swallowed everything to the next
//    bare ``` line, and reported zero where the page held six statements.
eq(asserts('````markdown\n```python\nassert x == 1\n```\n````\n'), 0,
   'a ```python shown inside a ````markdown wrapper is literal text, not code');
eq(asserts('````markdown\n```python\nassert x == 1\n```\n````\n\n```python\nassert y == 2\n```\n'), 1,
   'a real ```python fence after a ````markdown wrapper closes is scanned');

// 2. A heredoc opener may carry trailing shell on the same line. `<<'TESTS_EOF' || exit 1`
//    is how sciwrite starts its test block; requiring end-of-line after the tag hid all
//    nineteen statements in it.
eq(asserts("```bash\npython3 -I -B - <<'TESTS_EOF' || exit 1\nassert y == 2\nTESTS_EOF\n```\n"), 1,
   "a heredoc whose opener carries `|| exit 1` is still scanned");

// 3. A compound statement. The line-start regex that first measured this registry could
//    not see `stmt; assert X`, and undercounted pdbe-sifts by five.
eq(asserts("```python\nstub(200); assert len(rows) == 1\n```\n"), 1,
   'an assert after a semicolon is found');

// 4. The accept direction. Two pages use "assert" as an ordinary English verb at the start
//    of a line inside a narrative fence — brain-researcher ("assert that the hosted
//    endpoint still refuses") and geo ("assert the count, and never assume the order").
//    Both are correct prose. An unlabelled fence with no heredoc holds no python a reader
//    runs, so nothing in it is scanned.
eq(asserts('```\nassert the count, and never assume the order.\n```\n'), 0,
   'prose in an unlabelled fence is not mistaken for code');
eq(asserts('```text\nassert something in sample output\n```\n'), 0,
   'a ```text fence is not scanned');

// 5. The fence scanner still reports every fence, runnable or not, so a ``` inside a
//    ```text block cannot be mistaken for the close of something else.
eq(codeFences('```text\nnot code\n```\n\n```python\nx = 1\n```\n').map((f) => f.lang),
   [null, 'python'], 'codeFences reports non-runnable fences too, with lang null');

// 6. A page that ships its helper through `cat > x.py <<'PY'` and then runs a second
//    heredoc: both bodies are python a reader runs.
eq(pythonRegions("```bash\ncat > helper.py <<'PY'\ndef f(): return 1\nPY\npython3 - <<'RUN'\nfrom helper import f\nassert f() == 1\nRUN\n```\n").length, 2,
   'two heredocs in one bash fence are both returned');

console.log(failed ? `\n${failed} case(s) failed` : '\nall fence cases pass');
process.exit(failed ? 1 : 0);
