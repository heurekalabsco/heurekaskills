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
import { codeFences, pythonRegions, bareAssertLines, runnableBlocks } from './lib.js';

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
// CommonMark: a fence needs at least three markers, and a CLOSING fence may not carry an info
// string. Both rules were in the original opener regex and survived its rewrite as a scanner,
// but nothing tested either -- two deliberate mutations of them passed this suite and the whole
// validator. Added when that was measured, not assumed.
eq(codeFences('``python\nassert two == 1\n``\n').length, 0, 'a two-backtick run does not open a fence');
// The statement is AFTER the false closer on purpose: with the rule broken the fence ends early
// and this line falls outside it, so it is not scanned. A case with the statement before the
// false closer cannot tell the two apart -- it was written that way first, and passed the
// mutation.
eq(found('```python\nx = 1\n``` python\nassert y == 2\n```\n'), ['assert y == 2'],
   'a closing fence carrying an info string does not close (CommonMark), so the fence runs on');
// A fence indented with a TAB inside a list item, closed by MORE markers than it opened with.
// Both are CommonMark: a closer may be longer than its opener, and a tab indents a list's
// content. Two mutations -- requiring the closer to match exactly, and dropping tab support --
// passed this suite and the validator until this case existed.
eq(found('1. Item\n\n\t```python\n\tassert x == 1\n\t````\n\n   assert this is prose.\n'),
   ['assert x == 1'],
   'a tab-indented fence in a list closes on a LONGER marker run, and the prose after it is prose');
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


// A `~~~` line inside a backtick fence is content, not a closer. Removing the marker-type check
// hid the statement after it, and both suites still passed until this case existed.
eq(found('```python\nmessage = \x22\x22\x22\n~~~\n\x22\x22\x22\nassert condition == 1\n```\n'),
   ['assert condition == 1'],
   'a tilde line inside a backtick fence does not close it');
// NBSP is in `\s`, and a closing marker indented with one was load-bearing: a hand-written
// scanner skipping only space and tab left this fence open and swallowed the prose after it.
eq(found('- Item\n\n  ```python\n  x = 1\n ```\n\nassert this is prose.\n'), [],
   'a closing marker indented with NBSP still closes the fence');
// CommonMark forbids a backtick in a backtick fence's info string, so this opens nothing.
// The statement is NOT inside a python fence: the first line opens nothing, so `assert x` is
// prose. (The trailing marker does open a fence, which CommonMark closes at end of document --
// that is why this asserts on the statements found, not on the fence count.)
eq(found('```python title=a`b\nassert x\n```\n'), [],
   'a backtick in a backtick-fence info string opens no python fence');


// runnableBlocks has its own scan and its own closer check, and nothing exercised the
// marker-type half of it: dropping `c[2][0] === open.char` truncated this block at the `~~~`
// line and both suites still passed. It shares the fence regex with codeFences now, so a change
// to that regex reaches the block counter too, and the counter gates every PR via the #388 floor.
eq(runnableBlocks('```python\nmessage = \x22\x22\x22\n~~~\n\x22\x22\x22\nx = 1\n```\n'),
   ['message = \x22\x22\x22\n~~~\n\x22\x22\x22\nx = 1'],
   'runnableBlocks: a tilde line inside a backtick block does not close it');
eq(runnableBlocks('```python\nx = 1\n``` python\nx = 2\n```\n'),
   ['x = 1\n``` python\nx = 2'],
   'runnableBlocks: a closer carrying an info string does not close');
eq(runnableBlocks('- Item\n\n  ```python\n  x = 1\n ```\n\n  prose\n').length, 1,
   'runnableBlocks: an NBSP-indented closer still closes');


// Leading whitespace between marker and info is consumed, as the old `\s*` did: otherwise
// fenceLang reads the first word as `python` where the old code read `title`.
eq(codeFences('``` python\nx = 1\n```\n').map((f) => f.lang), ['python'],
   'NBSP between the marker and the info string is consumed, not kept');


// #695. The CommonMark spec, §2.1: a line ending is a line feed, "a carriage return (U+000D)
// not followed by a line feed", or the pair. The renderer agrees — run against the site's own
// installed markdown-it 14.3.0, every shape below behaves as these cases assert, including
// "# Heading\rtext" rendering as <h1>Heading</h1> plus <p>text</p>.
//
// The issue credits pandoc with the same reading and that is wrong: pandoc 3.1.8's `commonmark`
// and `gfm` readers DELETE a lone CR rather than ending a line on it, so it disagrees with both
// the spec and the renderer. Recorded because the two really do differ, not because pandoc is
// the thing to match — a reader's page goes through markdown-it.
//
// Nothing in the registry is CR-bearing: all 341 markdown files are CR-free and the corpus
// output is identical before and after, so these fixtures are the only place any of this is
// exercised.
console.log('\nline endings (#695): a lone CR ends a line, as the CommonMark spec says');

// THE ACCEPT DIRECTION FIRST. These are the cases a CR fix must not break, and the first of
// them is the one that would bite: if a lone CR were folded without folding CRLF as a PAIR,
// every CRLF line would gain a blank line after it and every block body would change. The
// registry has no CR in any of its 341 markdown files, so nothing here is exercised by the
// corpus -- which is exactly why it is exercised here.
eq(runnableBlocks('```python\r\nx = 1\r\n```\r\n'), ['x = 1'],
   'a CRLF document yields the same block body as an LF one -- the pair folds to ONE newline');
eq(codeFences('```python\r\nx = 1\r\n```\r\n'), [{ lang: 'python', body: 'x = 1' }],
   'and codeFences reads the same single python fence from it');
eq(found(`${T}python\nassert crlf2 == 1\r\n${T}\n`), ['assert crlf2 == 1'],
   'a statement on a CRLF line is still found');
eq(found(`${T}text\nnot code\n${T}\n`), [],
   'a document with no CR at all is untouched: a ```text fence is still not python');

// #695 shape 1. `fenceInfo` refused "```python\r```" as an opener, because an info string may
// not cross a line terminator, so NO fence existed at all and the fence count was one short.
// Under the spec it is an EMPTY python fence followed by prose. Asserted on content, not only
// on a count: the body has to be empty, or the prose has been swallowed into it. The prose was
// prose before this fix too -- only the fence and block COUNTS move here.
eq(codeFences('```python\r```\nassert this is prose.\n'), [{ lang: 'python', body: '' }],
   'a CR between the info string and the closer closes the fence, leaving it empty');
eq(found('```python\r```\nassert this is prose.\n'), [],
   '...and the prose after that fence is prose, not python');
eq(runnableBlocks('```python\r```\nassert this is prose.\n'), [''],
   '...and runnableBlocks counts the empty block (the count this fix moves)');

// #695 shape 2, the costly direction: the fence's CLOSER sat after a CR, so the scanner never
// saw it, the fence ran on to end of document, and the bare-assert rule was handed an ordinary
// English sentence as python. A correct page refused.
eq(found('```python\nx = 1\r```\nassert this is prose.\n'), [],
   'a closer preceded by a CR closes the fence, so the prose after it is not scanned');
eq(codeFences('```python\nx = 1\r```\nassert this is prose.\n'),
   [{ lang: 'python', body: 'x = 1' }],
   '...and the block body stops at that closer rather than swallowing the prose');

// #695 shape 3, the reverse direction: a fence the spec recognises and the scanner missed. The
// OPENER sat after a CR, so `^(\s*)(`{3,})` never matched and the python inside went unscanned.
// The issue writes this shape as "\r```python..."; a LEADING CR already worked, because `\s`
// matches CR and the marker was still the first non-whitespace on the line. Text before the CR
// is what actually hid the opener, so that is the case asserted first. Both are checked.
eq(found('intro\r```python\nassert x\n```'), ['assert x'],
   'an opener after a CR that follows text opens a fence, and its python is scanned');
eq(found('\r```python\nassert x\n```'), ['assert x'],
   'and a document starting with a bare CR still opens its fence (unchanged by this fix)');

// A backtick is forbidden in a BACKTICK fence's info string and ALLOWED in a tilde one. Only
// the first half was tested above, so applying the rule to both markers would have passed. The
// tilde case is the accept direction, and it is the one that breaks if the rule is widened.
eq(found('~~~python title=a`b\nassert tilde == 1\n~~~\n'), ['assert tilde == 1'],
   'a backtick in a ~~~ fence info string is legal, and the fence is still scanned');
eq(codeFences('~~~python title=a`b\nassert tilde == 1\n~~~\n').map((f) => f.lang), ['python'],
   '...and that tilde fence is reported as python, not skipped');
// runnableBlocks has its OWN copy of the backtick-in-info rule, and both assertions above reach
// only codeFences -- `found` goes through pythonRegions, which calls codeFences. Broadening the
// ban to tilde fences inside runnableBlocks alone therefore left this suite green while the block
// count silently dropped to zero (audit of #709, finding 9). This is the case that fails for it.
eq(runnableBlocks('~~~python title=a`b\nassert tilde == 1\n~~~\n'), ['assert tilde == 1'],
   'runnableBlocks: a backtick in a ~~~ info string still counts the block');


console.log('\nopening-fence indentation (#709 finding 6)');

// CommonMark allows an OPENING fence up to three spaces; four or more is an indented code block.
// This scanner cannot apply that as written -- it does not know what container a line sits in --
// so it accepts any indentation, which is what makes list-item fences count. #695's CR fix turned
// that latitude into a FALSE REFUSAL: prose, a bare CR, then a four-space marker became a fence
// and the bare-assert rule was handed an English sentence, failing validate.js on a valid page.
//
// The rule now is: 0-3 spaces opens as always, deeper opens only after a blank line. Every case
// below was checked against the site's installed markdown-it 14.3.0, and the comment on each says
// what the renderer does, because that is the thing being matched.
const CR = String.fromCharCode(13);

// renderer: <p>Some prose. <code>python …</code></p> — no code block at all.
eq(found(`Some prose.${CR}    ${T}python\nassert this is prose\n    ${T}\n`), [],
   'prose, a bare CR, then a four-space marker is paragraph text, not a fence');
eq(codeFences(`Some prose.${CR}    ${T}python\nassert this is prose\n    ${T}\n`), [],
   '...and no fence is counted for it either');
// The same shape with an ordinary newline. The base scanner opened a fence here too, so this is a
// pre-existing false opener the CR work merely made reachable; both are closed now.
eq(found(`Some prose.\n    ${T}python\nassert this is prose\n    ${T}\n`), [],
   'the same shape written with a newline is also paragraph text');

// renderer: a real python code block inside the list item. This is the case the any-indentation
// latitude exists for, and the five four-space markers in skills/polars-bio are this shape.
eq(found(`1. a step\n\n    ${T}python\n    assert listitem == 1\n    ${T}\n`), ['assert listitem == 1'],
   'a four-space fence after a BLANK line still opens (a list item indents its content)');
// renderer: a fence. Three spaces is within CommonMark's allowance whatever precedes it.
eq(found(`Some prose.\n   ${T}python\nassert three == 1\n   ${T}\n`), ['assert three == 1'],
   'a three-space marker still opens even straight after prose');
eq(found(`Intro.\n\n   ${T}python\nassert blank3 == 1\n   ${T}\n`), ['assert blank3 == 1'],
   'and after a blank line');

// A fence on the very first line of a document has no preceding line; start of document counts as
// blank, or a page opening with an indented block inside a list would go unscanned.
eq(found(`    ${T}python\nassert first == 1\n    ${T}\n`), ['assert first == 1'],
   'a deeply indented fence on line 1 opens: start of document counts as a blank line');

// CLOSERS are deliberately NOT gated. A closer follows content by definition, so requiring a blank
// line before one would leave every indented fence open and swallow the prose after it — which is
// the bug #695 fixed. The closers here are four-space indented and preceded by code.
eq(found(`1. a step\n\n    ${T}python\n    x = 1\n    ${T}\n\n    Then prose.\n\n    assert this is prose.\n`), [],
   'a four-space closer after code still closes, so the prose after it is prose');
eq(runnableBlocks(`1. a step\n\n    ${T}python\n    x = 1\n    ${T}\n\n    assert this is prose.\n`), ['    x = 1'],
   'runnableBlocks: the same, and the block stops at that closer');

// The KNOWN over-count, unchanged and asserted so it is visible: at TOP level a four-space block
// after a blank line is an indented code block to the renderer (verified: <pre><code>```python…),
// and this scanner still counts it as a fence. Closing that needs container tracking, which is
// what AGENTS.md already says. Stated, not guarded.
eq(codeFences(`Intro.\n\n    ${T}python\n    assert top == 1\n    ${T}\n`).length, 1,
   'KNOWN over-count: a top-level four-space block after a blank line is still counted as a fence');

// A TAB and an NBSP are not "up to three spaces". CommonMark counts a tab as four columns, and
// `\s` matches NBSP, vertical tab and U+2028 -- so testing the indent with /^\s{0,3}$/ instead of
// /^ {0,3}$/ would call a single tab shallow and open a fence after prose again. Checked against
// markdown-it 14.3.0: a tab-indented and an NBSP-indented marker after prose both render as inline
// code inside the paragraph, no block. Found by mutating shallowIndent; nothing here caught it.
eq(found(`Some prose.\n\t${T}python\nassert this is prose\n\t${T}\n`), [],
   'a TAB-indented marker after prose is not a shallow indent, so it opens nothing');
eq(found(`Some prose.\n\u00a0${T}python\nassert this is prose\n\u00a0${T}\n`), [],
   'nor an NBSP-indented one');
// ...and the accept direction for both: after a blank line they still open, as they always did.
eq(found(`1. Item\n\n\t${T}python\n\tassert tabbed == 1\n\t${T}\n`), ['assert tabbed == 1'],
   'a TAB-indented fence after a blank line still opens');

// Both scanners, one rule. The audit's finding 9 was a rule applied to codeFences and not to
// runnableBlocks; opensHere is shared, and these pin it on the other side.
eq(runnableBlocks(`Some prose.${CR}    ${T}python\nassert this is prose\n    ${T}\n`), [],
   'runnableBlocks: prose then a four-space marker counts no block');
eq(runnableBlocks(`1. a step\n\n    ${T}python\n    x = 1\n    ${T}\n`), ['    x = 1'],
   'runnableBlocks: a four-space fence after a blank line still counts');
// Start of document counts as blank on BOTH sides. Only codeFences had a case for it, so
// initialising runnableBlocks' prevBlank to false passed the whole suite.
eq(runnableBlocks(`    ${T}python\n    x = 1\n    ${T}\n`), ['    x = 1'],
   'runnableBlocks: a deeply indented fence on line 1 counts (start of document is blank)');


console.log(failed ? `\n${failed} case(s) failed` : '\nall fence and detector cases pass');
process.exit(failed ? 1 : 0);
