// Cases for codeFences / pythonRegions / bareAssertLines in scripts/lib.js.
//
// Every case here is a defect that was actually reproduced, not a hypothetical: three were
// hit while converting the registry off bare `assert` (#682), and the rest came from an
// external review of the first version of that rule, which reproduced each one by
// execution. They matter because all of them make an extractor or a detector report clean
// on a file that is not — the same shape of failure the conversion itself exists to remove.
//
// Two rules this file follows, both learned from that review finding them broken here:
//   1. Assert on CONTENT, never only on a count. Its first version checked that two
//      heredocs produced two regions; an extractor that returned the FIRST body twice,
//      discarding the one holding the statement, passed.
//   2. Call the production predicate, never a copy of it. Its first version inlined the
//      validator's regex; changing the real rule to match at line start left this green
//      while the validator started accepting `x = 1; assert False`.
import { codeFences, pythonRegions, bareAssertLines, writtenFiles } from './lib.js';

let failed = 0;
const eq = (got, want, what) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { console.error(`  FAIL ${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`); failed++; }
  else console.log(`  ok   ${what}`);
};
// The production path, end to end: markdown in, offending lines out.
const found = (md) => pythonRegions(md).flatMap((s) => bareAssertLines(s));

const T = '`'.repeat(3);
const Q = '`'.repeat(4);

console.log('markdown extraction');

// Four-backtick fences, both directions. CommonMark reads a ```` fence's content as
// literal text, so a ```python inside one is an EXAMPLE of a fence and holds no python a
// reader runs. One AFTER it closes is real. A regex that could not count backticks read
// the wrapper as the opener and reported zero where a page held six statements.
eq(found(`${Q}markdown\n${T}python\nassert x == 1\n${T}\n${Q}\n`), [],
   'a ```python shown inside a ````markdown wrapper is literal text, not code');
eq(found(`${Q}markdown\n${T}python\nassert x == 1\n${T}\n${Q}\n\n${T}python\nassert y == 2\n${T}\n`),
   ['assert y == 2'], 'a real ```python fence after a ````markdown wrapper closes is scanned');

// Fence forms the review disabled one at a time to see whether anything here noticed.
// Nothing did; these are the cases that would have.
eq(found('~~~python\nassert tilde == 1\n~~~\n'), ['assert tilde == 1'], '~~~ fences are scanned');
eq(found(`${Q}python\nassert four == 1\n${Q}\n`), ['assert four == 1'], 'a four-backtick python fence is scanned');
eq(found(`${T}python\nassert crlf == 1\r\n${T}\n`), ['assert crlf == 1'], 'CRLF does not hide a statement');
eq(found(`1. a step\n\n    ${T}python\n    assert listitem == 1\n    ${T}\n`), ['assert listitem == 1'],
   'a fence indented inside a list item is scanned');
eq(found(`> ${T}python\n> assert quoted == 1\n> ${T}\n`), ['assert quoted == 1'], 'a blockquoted fence is scanned');
eq(found(`${T}python\nassert unterminated == 1\n`), ['assert unterminated == 1'],
   'an unterminated final fence is still scanned (CommonMark closes it at end of document)');
eq(found(`${T}{python}\nassert rmd == 1\n${T}\n`), ['assert rmd == 1'], 'an {python} info string is recognised');
eq(found(`${T}python title=x\nassert info == 1\n${T}\n`), ['assert info == 1'], 'an extended info string is recognised');
eq(found(`${T}py\nassert alias == 1\n${T}\n`), ['assert alias == 1'], 'the py alias is recognised');

// The accept direction. Two pages use "assert" as an ordinary English verb at the start of
// a line inside a narrative fence -- brain-researcher ("assert that the hosted endpoint
// still refuses") and geo ("assert the count, and never assume the order"). Both are
// correct prose and nothing may flag them.
eq(found(`${T}\nassert the count, and never assume the order.\n${T}\n`), [],
   'prose in an unlabelled fence is not mistaken for code');
eq(found(`${T}text\nassert something in sample output\n${T}\n`), [],
   'a ```text fence is not scanned');

eq(codeFences(`${T}text\nnot code\n${T}\n\n${T}python\nx = 1\n${T}\n`).map((f) => f.lang),
   [null, 'python'], 'codeFences reports non-runnable fences too, with lang null');

console.log('\nhow pages actually ship python');

// Content, not count: the statement is in the SECOND heredoc, so an extractor that
// returns the first body twice fails here where a length check passed.
eq(found(`${T}bash\ncat > helper.py <<'PY'\ndef f(): return 1\nPY\npython3 - <<'RUN'\nfrom helper import f\nassert f() == 1\nRUN\n${T}\n`),
   ['assert f() == 1'], 'the statement in the second of two heredocs is found');

// A heredoc opener may carry trailing shell. `<<'TESTS_EOF' || exit 1` is how one page
// starts its test block; requiring end-of-line after the tag hid all nineteen in it.
eq(found(`${T}bash\npython3 -I -B - <<'TESTS_EOF' || exit 1\nassert y == 2\nTESTS_EOF\n${T}\n`),
   ['assert y == 2'], "a heredoc whose opener carries `|| exit 1` is scanned");
eq(found(`${T}bash\npython3 - <<-PY\nassert dash == 1\nPY\n${T}\n`), ['assert dash == 1'],
   'a <<- heredoc with an unquoted tag is scanned');
eq(found(`${T}bash\npython3 - <<"PY"\nassert dq == 1\nPY\n${T}\n`), ['assert dq == 1'],
   'a double-quoted heredoc tag is scanned');
eq(found(`${T}bash\npython3 - <<'PY'\nassert first == 1\nPY\npython3 - <<'PY'\nassert second == 1\nPY\n${T}\n`),
   ['assert first == 1', 'assert second == 1'], 'two heredocs sharing a tag are both scanned');
// Forms an external review reproduced by running them through bash, none of which the
// regex this replaced could see.
eq(found(`${T}bash\ncat > a.py <<'A' <<'B'\nassert first == 1\nA\nassert second == 1\nB\n${T}\n`),
   ['assert first == 1', 'assert second == 1'], 'two heredocs opened on ONE command line');
eq(found(`${T}bash\npython3 - <<'PY'\nassert trailing == 1\n  PY  \n${T}\n`), ['assert trailing == 1'],
   'a terminator written with surrounding whitespace ends the body');
eq(found(`${T}bash\npython3 - <<-PY\n\tassert tabbed == 1\n\tPY\n${T}\n`), ['assert tabbed == 1'],
   'a <<- body and terminator indented with tabs');
eq(found(`${T}bash\npython3 - <<'PY'\nassert unterminated == 1\n${T}\n`), ['assert unterminated == 1'],
   'a heredoc reaching end of input without its terminator still yields its body (bash runs it)');

eq(found(`${T}bash\npython3 -c 'assert inline == 1'\n${T}\n`), ['assert inline == 1'],
   'python3 -c with an inline program is scanned');
eq(found(`${T}bash\npython3 - <<< "assert herestring == 1"\n${T}\n`), ['assert herestring == 1'],
   'a here-string feeding python is scanned');

console.log('\nthe accept direction: things that are NOT python a reader runs');

// Every case below was a FALSE POSITIVE reproduced by an external review of the version
// before this one — a correct page refused, which is the costlier of the two errors.
eq(found(`${T}bash\n# python3 - <<PY\nassert the output paths exist\nPY\necho hi\n${T}\n`), [],
   'a heredoc written inside a shell comment opens nothing');
eq(found(`${T}bash\necho "run: python3 - <<PY"\nassert that the result is stable.\nPY\n${T}\n`), [],
   'a heredoc printed inside a quoted string opens nothing');
eq(found(`> ${T}python\n> x = 1\n\nassert that the result is stable.\n`), [],
   'a blockquoted fence ends with the blockquote, so the prose after it is not python');
eq(found(`> ${T}python\n> assert inside == 1\n> ${T}\n`), ['assert inside == 1'],
   'and a real statement inside that blockquoted fence is still found');
eq(bareAssertLines('s = a or"\\""; assert False').length, 1,
   'the r of `or"` is not a raw-string prefix (reading it as one ends the string early and hides the statement)');
eq(bareAssertLines('assert\u00e9 = 1'), [],
   'a unicode identifier beginning with the keyword is not the keyword');
eq(bareAssertLines('assert\u00e9()'), [], 'nor when it is called');

console.log('\nspellings of an inline program an external review ran successfully');
eq(found(`${T}bash\npython3.14 -c "assert versioned == 1"\n${T}\n`), ['assert versioned == 1'],
   'a versioned interpreter, python3.14 -c');
eq(found(`${T}bash\npython3 -X dev -c "assert xdev == 1"\n${T}\n`), ['assert xdev == 1'],
   'an option taking a value before -c');

console.log('\nstatement detection (both directions)');

// Found. A statement may start a line, follow a `;`, or follow the `:` of a one-line
// suite. `assert` is the only thing a `:` can legally precede here -- every other `:`
// context is a syntax error before the keyword.
for (const [src, what] of [
  ['assert False', 'a plain statement'],
  ['x = 1; assert False', 'after a semicolon'],
  ['if True: assert False', 'a one-line if suite'],
  ['def f(): assert False', 'a one-line def suite'],
  ['if x:\n    pass\nelse: assert False', 'a one-line else suite'],
  ['assert(False)', 'assert( with no space'],
  ['assert[]', 'assert['],
  ['assert""', 'assert"'],
  ['assert+0', 'assert+'],
  ['assert \\\n  False', 'a backslash continuation right after the keyword'],
]) eq(bareAssertLines(src).length >= 1, true, `found: ${what}`);

// Not found. The first three were FALSE POSITIVES in the first version of the rule -- a
// correct page refused, which is the costlier error of the two.
for (const [src, what] of [
  [`s = '; assert False'`, 'a semicolon and the word inside a string literal'],
  // The interior `"` is what makes this case discriminating. Without triple-quote
  // handling the quotes still pair up and mask the line by accident, so the case passed
  // against an implementation that did not understand triple quotes at all; with an odd
  // quote inside, only real triple-quote handling keeps the line masked.
  ['"""a " b\n; assert False\n"""', 'a statement inside a triple-quoted string holding an odd quote'],
  ['"""\nassert False\n"""', 'a line beginning with the word inside a triple-quoted string'],
  ['x = 1  # ; assert False', 'a semicolon and the word inside a comment'],
  ['# assert False', 'a commented-out statement'],
  ['mock.assert_called_once()', 'assert_called_once'],
  ['assertions = 3', 'an identifier beginning with assert'],
]) eq(bareAssertLines(src), [], `not found: ${what}`);

console.log('\nwrittenFiles: which heredocs write which file (#671)');
// ACCEPT FIRST. The population was measured before this rule was written: across all 322
// markdown files in the registry, 51 files are written twice and every one of the 51 pairs is
// byte-identical, and nothing appends to a file at all. So these accept cases are not
// hypothetical politeness — they are the shapes the registry actually contains, and the rule
// has to keep taking all of them. Writing the guard first and the accept test after is how
// the preceding rules each came back with a round of false refusals.
const w = (md) => [...writtenFiles(md)].map(([n, b]) => [n, b.length, new Set(b).size]);
const sh = (lines) => `${T}bash\n${lines.join('\n')}\n${T}`;

eq(w(sh(["cat > a.py <<'EOF'", 'x = 1', 'EOF'])), [['a.py', 1, 1]], 'one write is one entry');
eq(w(sh(["cat > a.py <<'EOF'", 'x = 1', 'EOF', "cat > a.py <<'EOF'", 'x = 1', 'EOF'])),
   [['a.py', 2, 1]], 'two identical copies: two writes, one distinct body');
eq(w(sh(["cat > a.py <<'EOF'", 'x = 1', 'EOF', "cat > a.py <<'EOF'", 'x = 2', 'EOF'])),
   [['a.py', 2, 2]], 'two differing copies: two writes, two distinct bodies');
// An append writes DIFFERENT content by design. Nothing in the registry appends today, so
// this is the direction that keeps the first page that legitimately does from being refused.
eq(w(sh(["cat > a.py <<'EOF'", 'x = 1', 'EOF', "cat >> a.py <<'EOF'", 'y = 2', 'EOF'])),
   [['a.py', 1, 1]], 'an append is not a second copy');
eq(w(sh(["python3 run.py 2> errors.py <<'EOF'", 'x', 'EOF'])), [], 'a 2> redirect is not a write');
eq(w(sh(["python3 run.py &> out.py <<'EOF'", 'x', 'EOF'])), [], 'an &> redirect is not a write');
// Both of the next two are written so that masking is the ONLY thing that saves them, and
// what they protect is the ACCEPT direction. A first version of each passed with the masking
// deleted: one had no heredoc at all, so the single-opener requirement skipped it, and the
// other was caught by the sibling filter rather than its own. Mutation found both.
// A commented opener, left unmasked, swallows the real write's body looking for its own
// terminator — so the real file is not recorded at all.
eq(w(sh(["# cat > decoy.py <<'EOF'", "cat > real.py <<'EOF'", 'x = 1', 'EOF'])),
   [['real.py', 1, 1]], 'a commented-out opener does not swallow the write below it');
// A quoted `>` on the same line as a real write, left unmasked, makes two targets where
// there is one, and the line is then skipped as ambiguous — losing the real write.
eq(w(sh(['echo "writing: cat > decoy.py" ; cat > real.py <<\'EOF\'', 'x = 1', 'EOF'])),
   [['real.py', 1, 1]], 'a redirect inside a printed string does not hide the real one');
// Two openers on one line gives no way to say which body lands in the file. Skipped, not
// guessed: that loses a finding, where guessing would invent one.
eq(w(sh(["cat > a.py <<'A' <<'B'", '1', 'A', '2', 'B'])), [], 'two openers on one line are skipped, not guessed');
eq(w(sh(["cat > a.py <<'EOF'", 'x', 'EOF', "cat > b.py <<'EOF'", 'x', 'EOF'])),
   [['a.py', 1, 1], ['b.py', 1, 1]], 'different names are different files');

// The two spellings the registry actually uses, both of which a line-anchored scanner missed:
// 9 of the 51 cases open with `(set -o noclobber; cat > …`, and a filename may be quoted.
eq(w(sh(["(set -o noclobber; cat > a.py <<'EOF'", 'x = 1', 'EOF', ') || true',
         "cat > a.py <<'EOF'", 'x = 2', 'EOF'])),
   [['a.py', 2, 2]], 'a noclobber-guarded write is the same write (9 of the registry\'s 51)');
eq(w(sh(['cat > "a.py" <<\'EOF\'', 'x = 1', 'EOF', "cat > a.py <<'EOF'", 'x = 2', 'EOF'])),
   [['a.py', 2, 2]], 'a quoted filename is the same file as an unquoted one');
// A `<<-` write is found. NOT a test of the `dash` branch: the terminator is compared after
// `.trim()`, which strips the tabs anyway, so deleting the `dash` replace changes nothing and
// mutation confirmed no case here can fail on it. Stated rather than quietly asserted,
// because a case that cannot fail reads exactly like one that holds.
eq(w(sh(['cat > a.py <<-EOF', '\tx = 1', '\tEOF'])), [['a.py', 1, 1]], 'a <<- write is found');
// Two unmasked targets on one line: bash writes to the LAST, and guessing the first would
// attribute the body to a file that was never written. Skipped, like two openers.
eq(w(sh(["cat > a.py > b.py <<'EOF'", 'x = 1', 'EOF'])), [],
   'two redirect targets on one line are skipped, not guessed');

console.log(failed ? `\n${failed} case(s) failed` : '\nall fence and detector cases pass');
process.exit(failed ? 1 : 0);
