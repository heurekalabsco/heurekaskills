// Self-test for the helper-publication census (writtenFiles in lib.js).
//
// These cases were written for PR #690, which made this a validator rule and was closed after
// three audit rounds found eleven false refusals. They are kept because they record what shapes
// actually occur in this registry, and because the census that replaced the rule reads exactly
// the same function — a wrong census line and a wrong refusal come from the same place, they
// just cost different amounts.
import { writtenFiles } from './lib.js';

const T = '`'.repeat(3);
let failed = 0;
const eq = (got, want, what) => {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) { console.log(`  ok   ${what}`); return; }
  failed++;
  console.log(`  FAIL ${what}\n       got  ${a}\n       want ${b}`);
};
console.log('\nwrittenFiles: the helper text a page publishes, by name (#671)');
// The accept direction is the whole risk: this rule is unscoped across all 237 skills, so one
// false refusal fails every unrelated PR in the repo. Two review rounds found SIX, every one
// of them a valid shell shape a permissive scanner mis-parsed — so the scanner now matches the
// WHOLE line against the one form this registry uses and says nothing about anything else.
// Measured: 255 of 255 candidate write lines in the registry match that form, in `bash` and
// `sh` fences only, reproducing exactly the same 51 duplicate-publication cases. The first six
// cases below are the six false refusals, each one now silence rather than an error.
const w = (md) => [...writtenFiles(md)].map(([n, p]) => [n, p.length, new Set(p.map((x) => x.body)).size]);
const sh = (lines, lang = 'bash') => `${T}${lang}\n${lines.join('\n')}\n${T}`;

// bash resolves `>'a'b` to `ab`; a permissive matcher read the quoted part alone and recorded
// two different files under `a`.
eq(w(sh(["cat >'a'b <<E", '', 'E', "cat >'a'c <<E", 'x', 'E'])), [], 'a quote-concatenated target is not this form');
// `cat >a >x+` truncates `a` and writes the payload to `x+`. Both payloads were attributed to `a`.
eq(w(sh(['cat >a >x+ <<E', 'p', 'E', 'cat >a >y+ <<E', 'q', 'E'])), [], 'two targets on one line are not this form');
// One command, whose write was discarded because of the `&` in the descriptor duplication.
eq(w(sh(['cat <<E 2>&1 >a', 'p', 'E'])), [], 'a descriptor duplication is not this form');
// Valid bash: the condition truncates `a` and `cat` sends the heredoc to stdout.
eq(w(sh(['if (: >a) then cat <<E', 'p', 'E', 'fi'])), [], 'a write inside a condition is not this form');
// A transcript quoting commands is not shell being run, and reading it as such refused a page
// for quoting its own output.
eq(w(sh(["cat > a.py <<'E'", 'p', 'E'], 'text')), [], 'a text fence is not shell');
eq(w(sh(["# cat > a.py <<'E'", 'p', 'E'])), [], 'a commented-out line is not this form');

// Dedent, in both directions. A blank line inside a list fence carries the list's indentation,
// so "x\n  " was compared against "x\n" and two copies pandoc and bash both read as the same
// payload were refused. And `<<-` strips leading tabs from the BODY as well as the terminator,
// which bash does and the first version did not, so a tab-indented copy and a plain one that
// bash reads identically were refused.
eq(w(`- x:\n\n  ${T}bash\n  cat > a.py <<E\n  x\n  \n  E\n  ${T}\n\n${sh(['cat > a.py <<E', 'x', '', 'E'])}`),
   [['a.py', 2, 1]], 'a blank line carrying the list indent is still a blank line');
eq(w(sh(['cat > a.py <<-E', '\tx', '\tE', 'cat > a.py <<-E', 'x', 'E'])),
   [['a.py', 2, 1]], 'a <<- body is compared with its tabs stripped, as bash reads it');
eq(w(`- s:\n\n  ${T}bash\n  cat > a.py <<E\n  x = 1\n  E\n  ${T}\n\n${sh(['cat > a.py <<E', 'x = 1', 'E'])}`),
   [['a.py', 2, 1]], 'the same helper in a list item and at the top level is one version');

// The form itself.
eq(w(sh(["cat > a.py <<'EOF'", 'x = 1', 'EOF'])), [['a.py', 1, 1]], 'one publication is one entry');
eq(w(sh(["cat > a.py <<'EOF'", 'x = 1', 'EOF', "cat > a.py <<'EOF'", 'x = 1', 'EOF'])),
   [['a.py', 2, 1]], 'two identical copies: two publications, one version');
eq(w(sh(["cat > a.py <<'EOF'", 'x = 1', 'EOF', "cat > a.py <<'EOF'", 'x = 2', 'EOF'])),
   [['a.py', 2, 2]], 'two differing copies: two publications, two versions');
eq(w(sh(["cat > a.py <<'EOF'", 'x = 1', 'EOF', "cat >> a.py <<'EOF'", 'y = 2', 'EOF'])),
   [['a.py', 1, 1]], 'an append publishes a continuation, not a second version');
eq(w(sh(["cat > a.py <<'EOF'", 'x', 'EOF', "cat > b.py <<'EOF'", 'x', 'EOF'])),
   [['a.py', 1, 1], ['b.py', 1, 1]], 'different names are different helpers');
// The two spellings the registry actually uses: 9 of the 51 open with `(set -o noclobber; …`,
// and a name may be quoted. A line-anchored scanner missed the first of those entirely.
eq(w(sh(["(set -o noclobber; cat > a.py <<'EOF'", 'x = 1', 'EOF', ') || true',
         "cat > a.py <<'EOF'", 'x = 2', 'EOF'])),
   [['a.py', 2, 2]], 'a noclobber-guarded publication is the same publication (9 of the 51)');
eq(w(sh(['cat > "a.py" <<\'EOF\'', 'x = 1', 'EOF', "cat > a.py <<'EOF'", 'x = 2', 'EOF'])),
   [['a.py', 2, 2]], 'a quoted name is the same name as an unquoted one');
eq(w(sh(["tee > a.py <<'EOF'", 'x', 'EOF'])), [['a.py', 1, 1]], 'tee publishes too');
// A name built from a variable is a name this cannot resolve, so it is not this form.
eq(w(sh(['cat > "$d/a.py" <<\'EOF\'', 'x', 'EOF'])), [], 'a name holding a variable is not this form');
eq(w(sh(["cat > a.py <<'EOF' # make the helper", 'x', 'EOF'])), [], 'a trailing comment takes the line out of this form');
console.log('\nthe published payload is preserved exactly');
// Everything above compares copies with each other. These compare the CAPTURED TEXT with what
// bash would actually write, because a parser that mangles both copies identically reports
// agreement about files that differ.
eq([...writtenFiles(sh(["cat > a.fa <<'FASTA'", '>H', 'ACGT', '>L', 'TGCA', 'FASTA']))].map(([n, pubs]) => [n, pubs.map((p) => p.body)]),
   [['a.fa', ['>H\nACGT\n>L\nTGCA\n']]],
   'a leading > in a payload is content, not a blockquote marker');
// The real page this was found on. Deleting the `>` made two different FASTA files compare equal.
eq(w([sh(["cat > a.fa <<'FASTA'", '>entry', 'ACGT', 'FASTA']), sh(["cat > a.fa <<'FASTA'", 'entry', 'ACGT', 'FASTA'])].join('\n')),
   [['a.fa', 2, 2]], 'a payload differing only by a leading > is TWO versions');
eq([...writtenFiles(['> quoted prose', '>', '> ' + "```bash", "> cat > q.py <<'EOF'", '> x = 1', '> EOF', '> ' + "```"].join('\n'))].map(([n, pubs]) => [n, pubs.map((p) => p.body)]),
   [['q.py', ['x = 1\n']]], 'but inside a blockquoted fence the quote marker IS stripped');

console.log('\nwhat cannot be compared, and what used to collide');
// An empty heredoc and one holding a single blank line write 0 bytes and 1 byte. `buf.join()`
// gave '' for both, so the census reported them as the same text.
eq([...writtenFiles(sh(["cat > a.txt <<'E'", 'E', "cat > a.txt <<'E'", '', 'E']))].map(([n, p]) => [n, p.map((x) => x.body)]),
   [['a.txt', ['', '\n']]], 'an empty body and a single blank line are different bodies');
// An UNQUOTED tag is expanded by the shell before the file is written, so the captured text is
// not the bytes on disk: `$((1 + 1))` arrives as `2`. Marked, and the census skips comparing it.
eq([...writtenFiles(sh(["cat > a.txt <<E", '$((1 + 1))', 'E', "cat > a.txt <<'E'", '$((1 + 1))', 'E']))].map(([n, p]) => [n, p.map((x) => x.expands)]),
   [['a.txt', [true, false]]], 'an unquoted tag with an expansion is marked, a quoted one is not');
eq([...writtenFiles(sh(["cat > a.txt <<E", 'plain text', 'E']))].map(([n, p]) => [n, p.map((x) => x.expands)]),
   [['a.txt', [false]]], 'an unquoted tag with nothing to expand is not marked');
eq([...writtenFiles(sh(["cat > a.txt <<E", 'trailing \\', 'E']))].map(([n, p]) => [n, p.map((x) => x.expands)]),
   [['a.txt', [true]]], 'a line continuation in an unquoted body is marked too');
// The blockquote prefix is stripped to the depth the fence OPENED at, not greedily: a `>` beyond
// that depth is content. Found on a FASTA header inside a blockquoted fence in a list item.
eq([...writtenFiles(['1. Item', '', '   > ' + T + 'bash', "   > cat > a.fa <<'F'", '   > >entry', '   > ACGT', '   > F', '   > ' + T].join('\n'))].map(([n, p]) => [n, p.map((x) => x.body)]),
   [['a.fa', ['>entry\nACGT\n']]], 'a > beyond the fence\'s own quote depth is payload, not a quote marker');

// A space-only payload line is not an empty line: bash writes 20 20 0a for one and 0a for the
// other. `dedent` used to flatten every whitespace-only line to '' and the two compared equal.
eq([...writtenFiles(sh(["cat > a.txt <<'E'", '  ', 'E', "cat > a.txt <<'E'", '', 'E']))].map(([n, p]) => [n, p.map((x) => x.body)]),
   [['a.txt', ['  \n', '\n']]], 'a space-only payload line differs from a blank one');
// Adjacent backslashes are rewritten by an unquoted heredoc and not by a quoted one, so the
// captured text matching proves nothing about the bytes on disk.
eq([...writtenFiles(sh(['cat > a.txt <<E', 'left\\\\right', 'E']))].map(([n, p]) => [n, p.map((x) => x.expands)]),
   [['a.txt', [true]]], 'adjacent backslashes in an unquoted body are marked');
eq([...writtenFiles(sh(["cat > a.txt <<'E'", 'left\\\\right', 'E']))].map(([n, p]) => [n, p.map((x) => x.expands)]),
   [['a.txt', [false]]], 'adjacent backslashes in a QUOTED body are literal, so not marked');

console.log('\nknown mis-reads: shapes this detector gets WRONG (recorded, not endorsed)');
// These five were found by the round-3 audit of PR #690, each reproduced against real `bash`
// and `pandoc` output. They are why that PR was closed rather than merged: as a validator rule
// each one failed every PR in the repository; as a census each one is a wrong line in a nightly
// report. None occurs in the registry today.
//
// They are asserted at their CURRENT, WRONG output on purpose. A case asserting the right
// answer would just fail, and a comment alone becomes folklore. This way, if anyone ever fixes
// the parse, these cases fail and point straight at this note.

// 1. A fence inside an HTML comment is invisible to pandoc but not to this.
eq(w(['<!--', sh(["cat > a.py <<'EOF'", 'x = 1', 'EOF']), '-->', sh(["cat > a.py <<'EOF'", 'x = 2', 'EOF'])].join('\n')),
   [['a.py', 2, 2]], 'WRONG: a commented-out fence counts as a published version');

// 2. A heredoc nested inside another heredoc is input, not a command. Bash runs one write here.
eq(w(sh([": <<'EXAMPLE'", "cat > a.py <<'EOF'", 'x = 1', 'EOF', 'EXAMPLE', '', "cat > a.py <<'EOF'", 'x = 2', 'EOF'])),
   [['a.py', 2, 2]], 'WRONG: a write quoted inside another heredoc counts as a command');

// 3. A terminator with a leading space does not end a heredoc in bash; `.trim()` ends it here.
// Asserted on the captured BODY, not on the counts: counting alone, this case passed even when
// the trim was corrected, because one publication with one version is the answer either way.
// What the bug does is truncate the payload, so the payload is what has to be compared.
eq([...writtenFiles(sh(["cat > a.txt <<'END'", 'row one', ' END', 'row two', 'END']))].map(([n, pubs]) => [n, pubs.map((p) => p.body)]),
   [['a.txt', ['row one\n']]],
   'WRONG: a space-prefixed delimiter truncates the body to its first line (bash keeps reading)');

// 4. Backticks inside a double-quoted target are command substitution, so these are two files.
eq(w([sh(['cat > "`true`a.py" <<\'EOF\'', 'x = 1', 'EOF']), sh(["cat > '`true`a.py' <<'EOF'", 'x = 2', 'EOF'])].join('\n')),
   [['`true`a.py', 2, 2]], 'WRONG: command substitution in a quoted name is read as a literal name');

// 5. A less-indented terminator lowers the minimum indent for the whole block, so two blocks
// pandoc renders identically compare unequal.
eq(w(['- Install', '', "    ```bash", "    cat > a.sh <<'EOF'", '    echo ok', '  EOF', '    ```', '',
      sh(["cat > a.sh <<'EOF'", 'echo ok', 'EOF'])].join('\n')),
   [['a.sh', 2, 2]], 'WRONG: dedent by minimum indent makes identical helpers differ');

console.log(failed ? `\n${failed} census case(s) failed` : '\nall census cases pass');
process.exit(failed ? 1 : 0);
