// Shared helpers for the skill validator.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const CATEGORIES = ['data', 'models', 'analysis', 'utility', 'communication', 'grants'];

export const SLUG_RE = /^[a-z0-9-]+$/;

// `version` is MAJOR.MINOR.PATCH with no leading zeros: `1.02.0` and `1.2.0` are one release
// to a human and two different strings to everything else. Shared so validate.js and
// check-versions.js cannot drift into disagreeing about what a version is.
export const VERSION_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

// Fence languages that denote code a reader could execute, as opposed to a fence used for
// output, data or markup. `verified:` counts blocks in this set, and the "## Try it" gate
// scans them; both must agree on the set or a block slips between them.
//
// `r` is in the list because it was the one that got missed. An audit of declared coverage
// scanned python/bash/sh only, concluded `motrpac` claimed nine runnable blocks where seven
// existed, and reported an impossible number. `motrpac` has two `r` blocks and was exactly
// right. Counting a subset does not understate the count — it manufactures a contradiction,
// which is worse, because it reads as a defect in the skill rather than in the scanner.
export const RUNNABLE_LANGS = ['python', 'bash', 'sh', 'r'];

// Info strings that mean the same thing as one of the above. Matched case-insensitively,
// and an R Markdown chunk header (```{r setup, echo=FALSE}) counts as r. Undercounting is
// the direction that hurts: a missed block is silently skipped by the "## Try it"
// self-containment gate, and makes the verified: bound fire at an author who counted right.
const LANG_ALIASES = new Map([
  ['py', 'python'], ['python3', 'python'],
  ['shell', 'sh'], ['zsh', 'sh'], ['bash', 'bash'],
]);

// The language a fence's info string denotes, or null if it is not runnable.
export function fenceLang(info) {
  const s = String(info || '').trim();
  // An R Markdown chunk header is `{r}`, `{r setup}` or `{r setup, echo=FALSE}`. Read the
  // whole info string, not its first whitespace-delimited word, or `{r setup` loses the `}`.
  const rmd = /^\{\s*([A-Za-z0-9_+-]+)/.exec(s);
  const word = (rmd ? rmd[1] : (s.split(/\s+/)[0] || '')).toLowerCase();
  if (RUNNABLE_LANGS.includes(word)) return word;
  return LANG_ALIASES.get(word) ?? null;
}

// Every runnable block in one markdown document, as source strings.
//
// Scanned line by line rather than with one regex, because both things a regex gets wrong
// here are load-bearing. Fences indent: a block inside a numbered list item — which is how
// the registry writes its numbered pitfalls — starts at four spaces, and an anchored
// /^```/ silently skips it. And a fence may carry an info string beyond the language. A
// first cut using /^```(python|bash|sh)/ undercounted the registry by 34 blocks, all of
// them inside list items, which is the population this count most needs to see.
//
// KNOWN LIMIT, deliberate. This is a scanner, not a CommonMark parser, so it has no idea
// what container a line sits in. It accepts any indentation, which is what makes list-item
// fences work — and means a four-space-indented block at top level, which CommonMark reads
// as an indented code block of literal text, is counted here as a fence. Someone writing a
// literal *example* of a fence at top level therefore inflates the count. Closing that
// needs real block parsing; until then the verified: bound is a guard against drift, not a
// defence against a determined author, and AGENTS.md says so. Checked against markdown-it
// over all 125 markdown files in the registry: 1302 blocks, zero disagreements.
//
// Non-runnable fences are tracked too, not ignored, so that a ``` inside a ```text block
// cannot be mistaken for the close of something else.
export function runnableBlocks(md) {
  const out = [];
  let open = null;
  let buf = [];
  // A blockquoted fence is a real fence to CommonMark; `>` is not whitespace, so without
  // this the scanner is blind from the opening fence to the closing one.
  //
  // ONE SPACE after the marker, not one whitespace character. `\s?` also ate a TAB, so
  // `>\tassert x == 1` yielded the body `assert x == 1` here while codeFences yielded
  // `\tassert x == 1` -- two scanners disagreeing about one document, which is what the audit of
  // #709 found (finding 3). markdown-it 14.3.0 settles it: `> \x60\x60\x60python` then
  // `>\tassert x == 1` renders as `<code>\tassert x == 1</code>`, tab intact. The space is the
  // quote's separator; a tab is content. codeFences was already right, so this side changed.
  const unquote = (line) => line.replace(/^(\s*>)+ ?/, '');
  // Line endings are normalised first (see normaliseEol), so splitting on \n is splitting on
  // every line ending CommonMark recognises -- a CRLF file no longer leaves a trailing \r on
  // every line, and a CR in the middle of one ends a line here as it does in pandoc.
  for (const raw of normaliseEol(md).split('\n')) {
    const line = unquote(raw);
    if (open === null) {
      const o = FENCE.exec(line);
      // Groups are (leading whitespace, marker, info). A backtick fence may hold no backtick in
      // its info string -- CommonMark, so that inline code is not read as an opener.
      const oInfo = o ? fenceInfo(o[3]) : null;
      if (!o || oInfo === null || (o[2][0] === '`' && oInfo.includes('`'))) continue;
      open = { char: o[2][0], len: o[2].length, keep: fenceLang(oInfo) !== null };
      buf = [];
    } else {
      const c = FENCE.exec(line);
      const cInfo = c ? fenceInfo(c[3]) : null;
      if (c && cInfo !== null && cInfo.trim() === '' && c[2][0] === open.char && c[2].length >= open.len) {
        if (open.keep) out.push(buf.join('\n'));
        open = null;
      } else if (open.keep) {
        buf.push(line);
      }
    }
  }
  // CommonMark closes an unterminated fence at end of document. Dropping it here would hide
  // the last block of any file that forgets its closing marker — from the Try it gate as
  // well as from the count.
  if (open !== null && open.keep) out.push(buf.join('\n'));
  return out;
}


// CommonMark's three line endings folded to one, before anything below splits a document into
// lines (#695). The spec, §2.1: a line ending is a line feed, "a carriage return (U+000D) not
// followed by a line feed", or a carriage return and a following line feed. Both scanners used
// to split on \n and strip a TRAILING \r, so a lone CR in the middle of a line was an ordinary
// character, and two shapes followed from that:
//
//   "```python\nx = 1\r```\nassert this..."   the CR ends a line, so the `\`\`\`` after it is a
//                                             CLOSER. Before: the closer sat mid-line, the fence
//                                             stayed open to end of document, and the prose
//                                             after it was handed to the bare-assert rule as
//                                             python -- a correct page refused.
//   "intro\r```python\nassert x\n```"         the CR ends a line, so the `\`\`\`python` after it
//                                             is an OPENER. Before: it sat mid-line, so the
//                                             fence was missed and its python went unscanned.
//
// And one that was already harmless and changes only a count:
//
//   "```python\r```\nassert this is prose."   an empty python fence, then prose. Before:
//                                             `fenceInfo` refused the line as an opener, because
//                                             an info string may not cross a line terminator, so
//                                             no fence existed and the count was one short. The
//                                             prose was prose either way.
//
// WHICH PARSER THIS AGREES WITH, measured rather than assumed, because the issue that asked for
// this got it wrong.
//
// THE RENDERER. The site renders these pages with markdown-it; there is no pandoc anywhere in
// that repo. Run against the site's own installed copy, markdown-it 14.3.0 treats a lone CR as a
// line ending in every shape above: the empty fence opens AND closes and the prose after it is a
// separate paragraph; a closer after a CR closes; an opener after text-plus-CR opens. The
// sharpest case is not a fence at all -- "# Heading\rtext" renders as <h1>Heading</h1> followed
// by <p>text</p>. So this scanner and the renderer now agree, which is what AGENTS.md claims
// when it says the fence count is checked against a real CommonMark parser.
//
// PANDOC DISAGREES WITH BOTH, and it is worth recording that it does. pandoc 3.1.8's `commonmark`
// and `gfm` readers DELETE a lone CR rather than ending a line on it: the same input is one
// heading, "Headingtext", and "alpha\r\rbeta" is one paragraph, "alphabeta". The old behaviour
// here happened to match pandoc; it matched neither the spec nor the renderer. Nothing renders
// this registry with pandoc: in the site repo the string does not occur at all, and here it
// occurs in these comments and in four SKILL.md pages that document pandoc as a tool a reader
// runs. It is not what a reader's page goes through.
//
// Nothing in the registry is affected either way: zero of the 341 markdown files contain a CR, so
// the corpus output is byte-identical before and after -- 4,567 fences, 3,318 runnable blocks,
// 280 assert lines, 0 files differing.
//
// NOT applied to scanFences() below, which is a separate scanner behind hasSection/proseOf and
// still splits on \n only. A deliberate bound, not an oversight: those feed the section gates
// rather than the python rule, and folding there would move `## Try it` detection on input
// nobody has measured.
// Exported because both entry points now fold line endings BEFORE they cut the frontmatter out of
// a page, and a second copy of this one-liner in each of them is two rules again. See the note at
// the frontmatter regex in check-datasets.js for why that matters.
export const normaliseEol = (md) => md.replace(/\r\n?/g, '\n');

// See the note inside codeFences: the same regex as the original, with `[^]*` in place of
// `\s*(.*)$` so it cannot backtrack. Shared with runnableBlocks, which had its own copy of the
// quadratic form -- `codeFences` finished a 32k-space opener in under 1 ms while the block
// counter still took 1.8 s on the same input, and the counter runs on every skill in CI.
const FENCE = /^(\s*)(`{3,}|~{3,})([^]*)$/;
// The info string, with the OLD regex's two constraints reproduced exactly: leading whitespace
// is consumed (its `\s*` sat between the marker and the capture), and the remainder may contain
// no line terminator (its `(.*)$` could not cross one, so such a line matched nothing at all and
// opened no fence).
//
// Both mattered. Dropping the first made `fenceLang` read "python" where the old code read
// "title". Dropping the second made "```python\rtitle" OPEN a fence where the old code opened
// none — 243 of 6,561 whitespace combinations changed `runnableBlocks`, and that count gates
// every PR through the #388 block floor, so a page with a stray CR would have been refused for
// declaring too few blocks.
//
// The \r half of the second constraint is now unreachable and that is the point: normaliseEol
// has already turned every CR into a newline, so "```python\rtitle" arrives here as two lines
// and the first of them opens a fence with the info string "python", which is what the
// CommonMark spec says (#695). What remains load-bearing is U+2028 and U+2029, which `\s` matches
// and `.` did not: the CommonMark spec does NOT list either as a line ending, so a fence whose
// info string holds one is reproduced as the old regex left it — opening nothing. That is the old
// behaviour kept deliberately, because changing it moves `runnableBlocks` counts on input nobody
// has measured, and #695 asked only about CR. Whether the renderer agrees is answerable the same
// way the CR question was -- run the two shapes through the site's installed markdown-it and read
// the HTML -- and is worth doing before anyone changes this line, not here.
// WHY THERE IS NO INDENTATION RULE HERE, and what that costs. CommonMark allows an OPENING fence
// up to three spaces of indentation; four or more is an indented code block. This scanner accepts
// any indentation, and that is a deliberate, documented bound (AGENTS.md says so): it does not
// know what container a line sits in, and inside a list item the content column is itself
// indented, so `    ```python` after `1. a step` is a real fenced block that any depth rule would
// have to let through.
//
// Two attempts at a line-local rule were measured and both refused valid pages, which is why the
// third attempt is not to write one. Bounding the opener to three spaces breaks a four-space fence
// inside a list item -- skills/polars-bio has five such markers, and markdown-it 14.3.0 renders
// them as code blocks. Gating a deeper opener on a preceding blank line instead breaks tight
// lists: the audit of #709 appended
//
//     - Step
//         ````text
//       ```python
//       assert example prose.
//       ```
//         ````
//
// to a real reference page and `validate.js` went from exit 0 to exit 1, flagging an English
// sentence, because the gate dropped the outer `text` fence and read the example inside it as
// python. A plain four-space python fence after `1. Step` fell from one runnable block to zero,
// which the #388 floor would have refused. A line containing only U+00A0 counted as blank through
// `.trim()` and reopened the same false refusal.
//
// The shapes differ; the cause does not. A line-local predicate cannot reproduce container-block
// semantics, and each rule that looked right closed one shape by opening another. So the
// over-count stays: a four-space block at TOP level, which the renderer reads as literal text, is
// counted here as a fence. It has never affected a page in this registry, it is stated in
// AGENTS.md, and the honest fix is not a third heuristic -- it is to parse with markdown-it, which
// the site repo already depends on, rather than to keep a hand-written scanner in step with a
// container grammar.
//
const fenceInfo = (raw) => {
  const info = raw.replace(/^\s+/, '');
  return /[\n\r\u2028\u2029]/.test(info) ? null : info;
};

// Every fence in one markdown document, with its language, including non-runnable ones.
// Same scanner as runnableBlocks — list-item indentation, blockquotes, CRLF, `~~~`, 4+
// backticks, unterminated final fence — so a rule built on this sees exactly the blocks
// the count does. Returns [{ lang, body }], lang null for a fence with no info string or
// one that is not a known language.
export function codeFences(md) {
  const out = [];
  let open = null;
  let buf = [];
  // Exactly as many `>` markers as the fence opened with, not greedily all of them. `(\s*>)+`
  // ate both markers of `  > >entry` in a blockquoted fence inside a list item, deleting the
  // `>` that is the FASTA header's first character. The depth the fence opened at is the depth
  // its container has; anything beyond that is content.
  const depthOf = (line) => (line.match(/^(?:[ \t]*>)+/) || [''])[0].split('>').length - 1;
  const unquote = (line, depth = Infinity) => {
    let out = line;
    for (let i = 0; i < depth; i++) {
      const m = /^[ \t]*>/.exec(out);
      if (!m) break;
      out = out.slice(m[0].length);
    }
    // ONE SPACE, never a tab. The space is the `>` marker's separator; a tab after it is content,
    // which markdown-it 14.3.0 confirms -- `>\tassert x == 1` inside a quoted fence renders as
    // `<code>\tassert x == 1</code>`. runnableBlocks' `\s?` ate the tab and so read a different
    // body from this scanner for the same document (audit of #709, finding 3); that side changed to
    // match this one.
    //
    // Applied to an unquoted line too, which is a space this scanner has always eaten and which
    // nothing observes: FENCE's `\s*` absorbs any indent, fence BODIES come from the raw line, and
    // `quoted`/`depthOf` test the raw line. An earlier round scoped the strip to lines that really
    // carried a `>`, because the indentation gate then being tried read this value; the gate was
    // withdrawn and the scoping went with it, measured as making no difference to any output over
    // the whole corpus and 1,536 generated fence documents. Keeping an unobservable refinement is
    // how a scanner accumulates machinery no test can pin.
    return out.replace(/^ /, '');
  };
  const quoted = (line) => /^[ \t]*>/.test(line);
  // The opener and closer regex, made linear rather than rewritten by hand.
  //
  // The original `/^\s*(`{3,}|~{3,})\s*(.*)$/` backtracks quadratically when the info string
  // holds a character `.` cannot cross -- a U+2028 line separator, which `\s` matches and `.`
  // does not -- so N leading spaces cost N^2: 99 ms at 8k, 1.6 s at 32k, 97 s at 250k, on input
  // pandoc accepts as an ordinary fence. `[^]*` matches to end of line INCLUDING separators, so
  // there is nothing to backtrack over: the same three inputs take 1 ms, 0 ms and 0 ms.
  //
  // It is otherwise the SAME regex, deliberately. Replacing it with a hand-written scanner that
  // skipped only space and tab looked equivalent -- it agreed across the whole 322-page corpus
  // and 68,600 generated fence combinations -- and still broke three valid pages, because `\s`
  // also matches NBSP, vertical tab and U+2028, and a closing marker indented with one of those
  // was load-bearing. A regex's character classes are part of its meaning; port it by copying.
  const fenceAt = (line) => {
    const m = FENCE.exec(line);
    if (!m) return null;
    // CommonMark forbids a backtick anywhere in a BACKTICK fence's info string, so that inline
    // code cannot be read as a fence opener. The old regex rejected such a line as a side effect
    // of `.` not crossing a separator; this says it outright. A TILDE fence is different --
    // CommonMark allows a backtick in a `~~~` info string -- so the test reads the marker.
    const info = fenceInfo(m[3]);
    if (info === null) return null;
    if (m[2][0] === '`' && info.includes('`')) return null;
    return { char: m[2][0], len: m[2].length, info };
  };
  // Line endings folded first, so a CR ends a line here as it does in pandoc (#695). See
  // normaliseEol.
  for (const rawLine of normaliseEol(md).split('\n')) {
    // A blockquote prefix is stripped only where there IS one: inside a quoted fence, or on a
    // line being tested as an opener. Stripping it from every line removed a literal `>` from
    // the body of an ordinary top-level fence -- `immunebuilder` publishes a FASTA whose `>H`
    // and `>L` headers were being deleted, so two genuinely different FASTA files compared
    // equal. The body of an unquoted fence is content, and `>` is one of its characters.
    const line = open === null ? unquote(rawLine)
      : open.quoted ? unquote(rawLine, open.depth)
      : rawLine;
    // CommonMark ends a block at the end of its container, so a fence opened inside a
    // blockquote closes when the quote does. Without this the scanner ran on into the
    // following paragraph and the rule flagged ordinary prose — a correct page refused.
    if (open !== null && open.quoted && !quoted(rawLine)) {
      out.push({ lang: open.lang, body: buf.join('\n') });
      open = null;
    }
    if (open === null) {
      const o = fenceAt(line);
      if (!o) continue;
      open = { char: o.char, len: o.len, lang: fenceLang(o.info.trim()), quoted: quoted(rawLine), depth: depthOf(rawLine) };
      buf = [];
    } else {
      const c = fenceAt(line);
      if (c && c.info.trim() === '' && c.char === open.char && c.len >= open.len) {
        out.push({ lang: open.lang, body: buf.join('\n') });
        open = null;
      } else {
        buf.push(line);
      }
    }
  }
  if (open !== null) out.push({ lang: open.lang, body: buf.join('\n') });
  return out;
}

// The python a reader actually runs from a page: python fences, plus the body of every
// heredoc inside any other fence (`python3 - <<'PY' ... PY`, `cat > x.py <<'EOF' ... EOF`),
// which is how most pages here ship their code. The heredoc opener may carry trailing
// shell on the same line — `<<'TESTS_EOF' || exit 1` — so the tag match stops at the tag
// and the rest of that line is ignored; missing that hid 19 statements on one page.
// Heredoc bodies inside one shell source, scanned line by line.
//
// This was a regex, and the regex was wrong twice over. It was quadratic: `[\s\S]*?`
// hunting a terminator that never appears, restarted at every opener-looking position,
// measured at 110 ms / 436 ms / 1759 ms as the input doubled from 32 KB -- about 54 s at
// the 1 MB per-file cap. And it could not see several real forms an external review
// reproduced by running them through bash: two heredocs opened on ONE command line, a
// terminator written with trailing whitespace, a `<<-` body indented with tabs.
//
// A line scanner has none of those problems and is the same shape as the fence scanner
// above. Openers are collected per line, in order, because `cmd <<A <<B` is legal and the
// bodies follow in that order; `<<-` strips leading tabs from the terminator, which is
// what bash does; an unterminated heredoc yields its body to end of input, because bash
// warns and runs it rather than discarding it.
// One shell line with its comments and quoted spans blanked, length preserved. The quoting
// rules that matter here are only bash's own: a single-quoted span ends at the next quote
// and nothing inside it is special; a double-quoted span honours backslash; a `#` starts a
// comment only at the start of a word. Anything subtler than that (`$'...'`, nested
// command substitution) degrades to leaving the text visible, which is the direction that
// keeps a real heredoc findable rather than hiding one.
function maskShell(line) {
  let out = '';
  let i = 0;
  while (i < line.length) {
    const c = line[i];
    if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) { out += ' '.repeat(line.length - i); break; }
    if (c === "'" || c === '"') {
      out += ' ';
      i++;
      while (i < line.length) {
        if (c === '"' && line[i] === '\\') { out += '  '; i += 2; continue; }
        if (line[i] === c) { out += ' '; i++; break; }
        out += ' ';
        i++;
      }
      continue;
    }
    out += c;
    i++;
  }
  return out.length >= line.length ? out.slice(0, line.length) : out + ' '.repeat(line.length - out.length);
}

function heredocBodies(src) {
  const lines = src.split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    // A `<<TAG` written inside a shell comment, or inside a quoted string that a page is
    // merely PRINTING, is not a heredoc — bash does not open one, and treating it as one
    // made the prose after it read as python and a correct page be refused. So the shell
    // line is masked the same way python source is before openers are looked for.
    // Matched on the RAW line, then kept only when the `<<` itself survived masking. The
    // tag of `<<'PY'` is quoted, so a mask would blank the tag along with everything else;
    // what has to be unmasked is the operator, not its argument.
    const shellMask = maskShell(lines[i]);
    const openers = [...lines[i].matchAll(/<<(-?)[ \t]*(?:'([^'\n]+)'|"([^"\n]+)"|([A-Za-z_][A-Za-z0-9_]*))/g)]
      .filter((m) => shellMask[m.index] === '<')
      .map((m) => ({ dash: m[1] === '-', tag: m[2] ?? m[3] ?? m[4] }));
    i++;
    for (const { dash, tag } of openers) {
      const buf = [];
      while (i < lines.length) {
        const raw = lines[i];
        const candidate = dash ? raw.replace(/^\t+/, '') : raw;
        if (candidate.trim() === tag) { i++; break; }
        buf.push(raw);
        i++;
      }
      out.push(buf.join('\n'));
    }
  }
  return out;
}

export function pythonRegions(md) {
  const out = [];
  for (const f of codeFences(md)) {
    if (f.lang === 'python') { out.push(f.body); continue; }
    // Pushed one at a time, not spread: `out.push(...xs)` passes every element as an
    // argument, and a fence holding ~130k heredocs -- which is under the 1 MB file cap --
    // overflowed the stack with RangeError, taking the whole validator down on input a
    // contributor could legitimately have.
    for (const b of heredocBodies(f.body)) out.push(b);
    // `python3 -c 'assert ...'` and a here-string are python a reader runs too, and neither
    // is a heredoc. Both were found unscanned by an external review of this very rule.
    // Per line, and only on lines whose comments are masked, for the same reason as above:
    // a `-c` or `<<<` inside a comment or a printed example is not a program being run.
    // `python3.14`, `-X dev` and an attached argument are all real spellings an external
    // review ran successfully, so the executable and its options are matched loosely.
    for (const raw of f.body.split('\n')) {
      const m2 = maskShell(raw);
      for (const c of raw.matchAll(/\bpython[\d.]*\s+(?:-[-\w]+(?:[ \t]+[\w.]+)?\s+)*-c[ \t]*(?:'([^']*)'|"([^"]*)")/g)) {
        if (m2[c.index] !== undefined && m2[c.index] !== ' ') out.push(c[1] ?? c[2] ?? '');
      }
      for (const h of raw.matchAll(/<<<[ \t]*(?:'([^']*)'|"([^"]*)")/g)) {
        if (m2[h.index] === '<') out.push(h[1] ?? h[2] ?? '');
      }
    }
  }
  return out;
}


// Discovery vocabulary for `data` skills. `covers` is deliberately free text — tissue,
// assay, organism, modality, whatever a reader would actually type. It is NOT rendered as
// filter chips (that is what `tags` is for) and it is NOT loaded into session context, so
// unlike `description` its length costs nothing per session. The cap is a sanity bound, not
// a budget. It was 30 until 2026-12-28, when 101 of the 173 pages that declare `covers` sat
// exactly at 30 and authors were dropping one term to add another (#701). No client caps it;
// the registry site's search matches each query word as a substring of the joined terms.
export const MAX_COVERS = 50;
export const MAX_PAPERS = 20;

// What a reader must do to obtain the data by the route the skill documents.
// This is the §3b access test made mechanical rather than a new policy: `controlled` alone
// on a data skill is the "access granted case by case" rejection, and validate.js refuses it.
export const ACCESS_LEVELS = ['open', 'registered', 'controlled'];

// Provenance ids. Both forms are accepted: papers indexed in PubMed carry a PMID, and
// dataset deposits (Zenodo, Dryad) have a DOI and no PMID.
export const PAPER_ID_RE = /^(PMID:\d{1,8}|doi:10\.\d{4,9}\/\S+)$/;

// The client's frontmatter parser has no nesting model (see parseFrontmatterNaive), so a
// nested mapping flattens into the top level. A nested key named one of these would
// overwrite what every client actually installs.
export const CLIENT_READ_KEYS = ['name', 'description', 'allowed-tools'];

// Skills are documentation the agent reads, not programs it runs. Clients write
// skill files non-executable and refuse a manifest containing anything outside
// this list, so a skill shipping one would publish and then fail to install.
export const ALLOWED_EXTENSIONS = ['.md', '.txt', '.json', '.yaml', '.yml', '.csv', '.tsv', '.bib'];

// Mirror the client's line-based frontmatter parser exactly, so validation
// reflects what will actually be read. Single-line scalars only.
export function parseFrontmatterNaive(content) {
  const m = content.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  if (!m) return { frontmatter: {}, body: content };
  const frontmatter = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) {
      frontmatter[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  return { frontmatter, body: m[2] };
}

// Section checks must read the PROSE, and only the prose.
//
// `## Try it`, `## Get the files` and `## Requesting access` were each tested with
// /^##\s+Heading\s*$/m against the whole file. Four ways that passed without the section
// existing, all reproduced:
//
//   - the heading inside a fenced code block — a skill that SHOWS the heading in an example
//     satisfied the gate;
//   - the heading inside an HTML comment;
//   - the heading as a line in the FRONTMATTER, where `## Requesting access` is a valid YAML
//     comment. One line, and the cheapest of the four;
//   - `##` and the text on separate lines, because `\s+` spans newlines — matching something
//     that is not a heading at all. Hence `[ \t]+` below.
//
// This is what `## Try it` — the registry's claim that skills are runnable — was resting on.
// Line endings folded here too, for the same reason as the fence scanners above and with a
// consequence the audit of #709 reproduced (finding 5). JavaScript's `m` flag treats a lone CR as
// a line terminator, so `^##[ \t]+Try it` MATCHED across a bare CR and `hasSection` returned true,
// while everything that splits on \n -- this scanner, and `rawSection`'s own line indexing -- did
// not see a line break there and returned an empty section. The page then declared `## Try it`,
// satisfied the gate that the section exists, and had none of the section's own runnable-block
// checks applied to it, silently. One line model for the regexes and the splitters closes that.
function scanFences(md, blank) {
  const out = [];
  let fence = null;                       // the opening run, e.g. ``` or ~~~~
  for (const line of normaliseEol(md).split('\n')) {
    const m = /^[ \t]{0,3}(`{3,}|~{3,})/.exec(line);
    if (fence) {
      // A closing fence is the same character, at least as long, and carries no info string.
      // The closer is matched at any indentation, not only 0-3 spaces: inside a list item a
      // fence is indented with the item, and a closer at four spaces is still a closer there.
      // Missing it left the fence open to end of file, hiding every later heading.
      const close = /^[ \t]*(`{3,}|~{3,})/.exec(line);
      if (close && close[1][0] === fence[0] && close[1].length >= fence.length && !line.slice(close[0].length).trim()) {
        fence = null;
      }
      if (blank) out.push('');
      continue;                           // drop everything inside, including the fences
    }
    if (m) { fence = m[1]; if (blank) out.push(''); continue; }
    out.push(line);
  }
  return out.join('\n');
}

export const stripFences = (md) => scanFences(md, false);

// The same, but each fenced line becomes an empty line instead of disappearing, so a
// position in the result is a line number in the file.
export const blankFences = (md) => scanFences(md, true);

// The body a reader actually sees: frontmatter gone, fenced blocks gone, HTML comments gone.
export const proseOf = (md) => stripFences(md.replace(/^---\s*\n[\s\S]*?\n---\s*\n/, ''))
  .replace(/<!--[\s\S]*?-->/g, '');

// Return the body under an `## <name>` heading, or null when the section is absent.
// Trailing text after the name is allowed — `## Requesting access: dbGaP` is an honest author
// writing an honest heading, and an anchored `$` rejected it.
export function sectionBody(md, name) {
  const prose = proseOf(md);
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`^##[ \\t]+${esc}\\b.*$`, 'm').exec(prose);
  if (!m) return null;
  const after = prose.slice(m.index + m[0].length);
  const next = /^#{1,2}[ \t]+\S/m.exec(after);   // next section at the same level or above
  return next ? after.slice(0, next.index) : after;
}

export const hasSection = (md, name) => sectionBody(md, name) !== null;

// The raw text under an exact `## <name>` heading, fenced blocks INCLUDED, or '' when the
// section is absent. sectionBody above returns prose with the code taken out; a gate that
// scans the section's code needs the code. Both boundaries, the heading and the next `## `,
// are found on blankFences(md), which keeps one line per line, so a `## ` line inside a fence
// (a heredoc writing Markdown, a printed report) cannot start or end the section. The regex
// this replaced was fence-blind: such a line cut the section short and the cold-run gate
// scanned the fragment, so whatever followed it was never checked (#222).
export function rawSection(md, name) {
  // Frontmatter first, as proseOf does: a `~~~` or ``` line inside a YAML block scalar would
  // otherwise open a fence that swallows the real heading, and the gate would scan nothing.
  // Normalised BEFORE both splits, not inside one of them: `lines` and `blank` are indexed against
  // each other, so they have to be built from the same line model or the start/end indices refer
  // to different lines. See scanFences.
  const body = normaliseEol(md).replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '');
  const lines = body.split('\n');
  const blank = blankFences(body).split('\n');
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const head = new RegExp(`^##\\s+${esc}\\s*$`);
  const start = blank.findIndex((l) => head.test(l));
  if (start === -1) return '';
  let end = blank.findIndex((l, i) => i > start && /^##\s/.test(l));
  if (end === -1) end = lines.length;
  return lines.slice(start + 1, end).join('\n');
}

// List immediate skill slugs (directories) under skills/.
export function listSkillDirs(skillsRoot) {
  if (!fs.existsSync(skillsRoot)) return [];
  return fs.readdirSync(skillsRoot, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}

// Recursively list a skill's files as relative POSIX paths, skipping dotfiles,
// with SKILL.md first then lexicographic. This is the set that gets published.
export function listSkillFiles(dir) {
  const out = [];
  (function walk(d, rel) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      const abs = path.join(d, e.name);
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(abs, r);
      else if (e.isFile()) out.push(r);
    }
  })(dir, '');
  out.sort((a, b) => (a === 'SKILL.md' ? -1 : b === 'SKILL.md' ? 1 : a.localeCompare(b)));
  return out;
}

// Symlinks under a skill, as relative paths.
//
// Separate from listSkillFiles because that function's callers — the site renderer, the
// checksum, the private scan — all want files they can read, and a Dirent for a symlink
// answers false to BOTH isFile() and isDirectory(), so listSkillFiles drops them silently.
// That was fine for those callers and quietly fatal for one: validate.js's
// `symlink not allowed` check iterated the same list and could therefore never fire.
// Widening listSkillFiles would have handed every other caller a path whose target is
// outside the skill; this surfaces the links to the one check that wants them and leaves
// the read paths alone. Tracked symlinks are also caught repo-wide by the mode-120000
// check in validate.js's repoHygiene; this one fires earlier, per skill, and on links that
// are not committed yet.
export function listSkillSymlinks(dir) {
  const out = [];
  (function walk(d, rel) {
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name.startsWith('.')) continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isSymbolicLink()) out.push(r);
      else if (e.isDirectory()) walk(path.join(d, e.name), r);
    }
  })(dir, '');
  return out.sort();
}

export function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

// Deterministic content id over the sorted (path, sha256) pairs.
export function skillChecksum(files) {
  const h = crypto.createHash('sha256');
  for (const f of [...files].sort((a, b) => a.path.localeCompare(b.path))) {
    h.update(`${f.path}\0${f.sha256}\n`);
  }
  return 'sha256:' + h.digest('hex');
}


// Python source with its comments blanked, two ways, length and newlines preserved. `code`
// blanks every string body too, so a keyword matched there is code; `text` keeps the strings,
// so a phrase matched there is something the program prints or passes, not a comment about it.
// One scanner for both, so the two can never disagree about where a string or a comment ends.
// Shared by bareAssertLines and checkCounter below.
export function maskPython(src) {
  const n = src.length;
  const mask = new Array(n);
  const text = new Array(n);
  let i = 0;
  while (i < n) {
    const c = src[i];
    if (c === '#') {                                   // comment to end of line
      while (i < n && src[i] !== '\n') { mask[i] = ' '; text[i] = ' '; i++; }
      continue;
    }
    if (c === '"' || c === "'") {
      const triple = src.startsWith(c.repeat(3), i);
      const close = triple ? c.repeat(3) : c;
      // A raw string still ends at its quote; only backslash ESCAPING differs, and a raw
      // string cannot end on a backslash, so tracking the prefix is unnecessary here.
      // The prefix, read as a prefix: a string literal's `r` must be part of the literal's
      // own prefix (r, b, u, f and their combinations), not the tail of a preceding word.
      // `/[rR]/.test(src[i-1])` read the `r` of `or "x"` as a raw-string marker, which
      // stopped backslash handling and let a `\\"` end the string early — a correct page
      // refused. Walk back over at most two prefix letters and require a boundary.
      let pfx = '';
      let j = i - 1;
      while (j >= 0 && pfx.length < 2 && /[rRbBuUfF]/.test(src[j])) { pfx = src[j] + pfx; j--; }
      const boundary = j < 0 || !/[A-Za-z0-9_]/.test(src[j]);
      const raw = boundary && /[rR]/.test(pfx);
      const from = i;
      mask[i] = ' ';
      i += close.length;
      for (let k = 0; k < close.length - 1; k++) mask[i - 1 - k] = ' ';
      while (i < n) {
        if (!raw && src[i] === '\\') { mask[i] = ' '; if (i + 1 < n) mask[i + 1] = src[i + 1] === '\n' ? '\n' : ' '; i += 2; continue; }
        if (src.startsWith(close, i)) { for (let k = 0; k < close.length; k++) mask[i + k] = ' '; i += close.length; break; }
        mask[i] = src[i] === '\n' ? '\n' : ' ';
        i++;
      }
      for (let k = from; k < i; k++) text[k] = src[k];
      continue;
    }
    mask[i] = c;
    text[i] = c;
    i++;
  }
  return {
    code: mask.map((x) => x ?? ' ').join(''),
    text: text.map((x) => x ?? ' ').join(''),
  };
}

// Bare `assert` statements in one python source, as the lines they sit on.
//
// A regex over raw source gets this wrong in BOTH directions, and an external review of
// the first version of this rule reproduced both. It flagged `s = '; assert False'`, a
// line starting with "assert" inside a triple-quoted string, and a comment containing
// "; assert False" — a correct page refused, which is the costlier error. And it missed
// `if True: assert False`, a one-line `def`/`else` suite, `assert(False)`, `assert[]`,
// `assert""`, and a backslash continuation immediately after the keyword.
//
// So the source is masked first: every comment and every string body becomes spaces, with
// length and newlines preserved, and only then is the keyword matched. A statement may
// begin at the start of a line, after a `;`, or after the `:` of a one-line suite — and
// `assert` as a one-line suite is the only thing a `:` can legally precede here, because
// every other `:` context (dict, slice, annotation, lambda) is a syntax error before the
// keyword. `\bassert\b` already rejects `assert_called_once` and `assertions`, and already
// accepts `assert(`, `assert[` and `assert"` because the boundary sits before the symbol.
export function bareAssertLines(src) {
  const masked = maskPython(src).code;
  const lines = src.split('\n');
  const maskedLines = masked.split('\n');
  const out = [];
  maskedLines.forEach((ml, idx) => {
    // `\b` is ASCII-only in JavaScript, so `asserté = 1` -- a legal python identifier --
    // looked like the keyword followed by a boundary, and a correct page was refused. The
    // lookahead below rejects any identifier character python accepts, ASCII or not.
    if (/(^|[;:])[ \t]*assert(?![\p{L}\p{N}_])/u.test(ml)) out.push((lines[idx] ?? '').trim());
  });
  return out;
}
// Does a `## Try it` block report how many checks ran, and fail when none did? (#682 step 2)
//
// A block whose checks never execute -- a loop over an empty response, a helper that returns
// before its first `ok`, a section of the script skipped by an early branch -- prints its
// output and exits 0, and nothing in that output says so. A block that ends by printing
// `N checks ran` and exits non-zero when N is 0 announces the failure itself. Both halves are
// read here, from the python regions of the section (the same extraction the block count and
// the bare-assert rule use):
//
//   reports  a string in code -- not a comment -- holding "checks ran", "checks passed" or
//            "checks executed" (singular too) next to a counted value: an f-string or .format
//            placeholder before it (`{n} checks ran`, `{n} of {m} checks passed` -- the
//            placeholder nearest the phrase is the count), a %-conversion before it
//            (`%d checks ran`), a value printed before the string (`print(n, "checks ran")`),
//            or a placeholder straight after it (`all checks passed ({n_ok})`). A literal
//            number (`"23 checks ran"`) is not a count, and neither is prose such as "the
//            per-set checks ran over ..." with nothing counted in front of it.
//   guard    the value that count printed, tested so that zero ends the run non-zero:
//              - in an exit expression: `raise SystemExit(1 if failed or not checks else 0)`
//                (npcbench), `sys.exit(0 if ran and not fails else 1)`;
//              - in an `if` whose own line or next non-blank line raises or exits:
//                `if not checks: raise SystemExit("no checks ran")`, `if ran != EXPECTED:`
//                (complexmpnn), `if not (checks == EXPECTED): raise ...` (cbioportal);
//              - as the first argument of a call, compared: `ok(ran == EXPECTED_CHECKS - 1,
//                ...)` (scardock), `ok(ran > 0, ...)`. That call is itself a check, so a run
//                that reaches it with the wrong count fails through the ordinary route.
//            A zero test counts only on a line indented no deeper than the count line. Without
//            that, cellosaurus "passed": a helper's own `if not n: raise` about a record
//            called `n`, eight spaces deep, read as a guard on the module-level counter `n`.
//            Statements split across lines inside brackets are joined first. When no counted
//            name can be read off the line, the shapes above on ANY identifier are accepted,
//            rather than refusing a page this reader cannot follow.
//
// Deliberately generous toward pages, because the rule it backs is a refusal. Every accepted
// shape above was taken from a page that complies, and the refusal message names two lines
// that satisfy it, so a page written in a shape this misses costs its author one added line.
// Measured on 2026-12-28 over the 236 pages whose `## Try it` holds python: 18 print a count,
// 4 of those also fail at zero (cbioportal, complexmpnn, npcbench, scardock), and each of the
// other 14 was read by hand and does exit 0 when no check runs -- `all([])` is True, or the
// count is printed and nothing tests it. scripts/check-count-selftest.js holds those cases.
//
// What it cannot see: a counter kept in shell (only python is read), and which of several
// python blocks the count belongs to -- one count and one guard anywhere in the section
// satisfy it. Both are bounds a determined author can step around; the rule is there to make
// the honest path the documented one, not to defeat an adversary.
//
// Returns { python, reports, guard, counter } -- `python` false when the section holds no
// python at all, which the rule does not apply to.
const COUNT_PHRASE = /checks?[ \t]+(?:ran|passed|executed)\b/gi;
const NOT_COUNTER = new Set(['print', 'len', 'str', 'int', 'sum', 'format', 'sorted', 'list', 'sys',
  'stdout', 'write', 'flush', 'and', 'or', 'not', 'if', 'else', 'in', 'for', 'True', 'False', 'None',
  'f', 'r', 'b', 'u', 'rf', 'fr']);
const identsIn = (s) => (s.match(/[A-Za-z_]\w*/g) || []).filter((w) => !NOT_COUNTER.has(w));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The top-level comma-separated arguments of the parenthesised group opening at `open`.
function topLevelArgs(s, open) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if ('([{'.includes(c)) { depth++; if (depth === 1) continue; }
    if (')]}'.includes(c)) { depth--; if (depth === 0) { out.push(cur); return out; } }
    if (c === ',' && depth === 1) { out.push(cur); cur = ''; continue; }
    if (depth >= 1) cur += c;
  }
  out.push(cur);
  return out;
}

// What is counted, read off one line holding the phrase. `text` keeps strings, `code` blanks
// them; both are the same length, so an index into one is an index into the other.
// Returns { counted: bool, idents: [] } for the first occurrence of the phrase that is counted.
function countOnLine(text, code) {
  for (const m of text.matchAll(COUNT_PHRASE)) {
    const before = text.slice(0, m.index).replace(/[ \t]+$/, '');
    // Where the string holding the phrase opens: `code` blanks strings and their quotes, so it
    // is just past the last non-blank character of `code` before the phrase.
    const strStart = code.slice(0, m.index).search(/\S\s*$/) + 1;
    const inString = before.slice(strStart);
    // f-string or .format placeholder immediately before the phrase.
    const brace = /\{([^{}]*)\}$/.exec(before);
    if (brace) {
      const inner = brace[1].replace(/[!:][^{}]*$/, '');
      if (inner.trim()) return { counted: true, idents: identsIn(inner) };
      // `"{} checks ran".format(n)`: count the empty placeholders before this one.
      const k = (inString.match(/\{\}/g) || []).length - 1;
      const fmt = code.indexOf('.format', m.index);
      if (fmt !== -1) {
        const args = topLevelArgs(code, code.indexOf('(', fmt));
        return { counted: true, idents: identsIn(args[k] ?? '') };
      }
      return { counted: true, idents: [] };
    }
    // %-format: the k-th conversion in the string is the k-th argument after `%`.
    const pct = /%[-+ 0#]*\d*(?:\.\d+)?[dis]$/.exec(before);
    if (pct) {
      const k = (inString.match(/%[-+ 0#]*\d*(?:\.\d+)?[dis]/g) || []).length - 1;
      const after = code.slice(m.index);
      const op = /%[ \t]*(\(|[A-Za-z_])/.exec(after);
      if (op) {
        const at = m.index + op.index + op[0].length - 1;
        const args = code[at] === '(' ? topLevelArgs(code, at) : [code.slice(at).split(/[^\w.]/)[0]];
        return { counted: true, idents: identsIn(args[k] ?? '') };
      }
      return { counted: true, idents: [] };
    }
    // The count right AFTER the phrase: `f"all checks passed ({n_ok})"`, `"checks ran: %d" % n`.
    const tail = text.slice(m.index + m[0].length);
    const tbrace = /^[ \t:=(]*\{([^{}]*?)(?:[!:][^{}]*)?\}/.exec(tail);
    if (tbrace && tbrace[1].trim()) return { counted: true, idents: identsIn(tbrace[1]) };
    const tpct = /^[ \t:=(]*%[-+ 0#]*\d*[dis]/.exec(tail);
    if (tpct) {
      const k = ((inString + m[0]).match(/%[-+ 0#]*\d*(?:\.\d+)?[dis]/g) || []).length;
      const after = code.slice(m.index);
      const op = /%[ \t]*(\(|[A-Za-z_])/.exec(after);
      if (op) {
        const at = m.index + op.index + op[0].length - 1;
        const args = code[at] === '(' ? topLevelArgs(code, at) : [code.slice(at).split(/[^\w.]/)[0]];
        return { counted: true, idents: identsIn(args[k] ?? '') };
      }
      return { counted: true, idents: [] };
    }
    // `print(n, "checks ran")`: the string opens right after a comma, with the phrase first.
    const lead = /,[ \t]*[rRbBuUfF]{0,2}(["'])[ \t]*$/.exec(before);
    if (lead) {
      const call = code.slice(0, lead.index);
      const open = call.lastIndexOf('(');
      const args = open === -1 ? [] : call.slice(open + 1).split(',');
      return { counted: true, idents: identsIn(args[args.length - 1] ?? '') };
    }
  }
  return { counted: false, idents: [] };
}

const EXIT = /\b(?:raise|SystemExit|sys\.exit|os\._exit|exit|quit)\b/;

// A zero test on `v` (a regex source for one identifier, or any identifier).
const zeroTest = (v) => new RegExp(
  String.raw`\bnot[ \t]*\(?[ \t]*(?:len[ \t]*\([ \t]*)?${v}\b`
  + String.raw`|(?:\blen[ \t]*\([ \t]*${v}[ \t]*\)|(?<![\w.])${v}\b)[ \t]*(?:==[ \t]*0\b|<[ \t]*1\b|<=[ \t]*0\b|!=)`);
// A truthy test on `v` inside an exit expression: `sys.exit(0 if ran and not fails else 1)`.
const truthyInExit = (v) => new RegExp(String.raw`\bif[ \t]+(?:len[ \t]*\([ \t]*)?${v}\b[ \t]*\)?[ \t]*(?:and|else)\b|\band[ \t]+(?:len[ \t]*\([ \t]*)?${v}\b[ \t]*\)?[ \t]*else\b`);
// A call whose first argument compares `v`: `ok(ran == EXPECTED, ...)`, `ok(len(checks) > 0, ...)`.
const comparedInCall = (v) => new RegExp(String.raw`\b[A-Za-z_]\w*[ \t]*\([ \t]*(?:len[ \t]*\([ \t]*)?${v}\b[ \t]*\)?[ \t]*(?:==|>=|>)`);

// Physical lines joined into logical ones wherever a bracket is still open or a line ends in a
// backslash, so `raise SystemExit(\n    1 if failed or not checks else 0)` reads as one
// statement. Safe on `code` only, where strings and comments are already blank.
function logicalLines(lines) {
  const out = [];
  let cur = '';
  let depth = 0;
  for (const l of lines) {
    cur = cur ? `${cur} ${l.trim()}` : l;
    for (const c of l) { if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth = Math.max(0, depth - 1); }
    if (depth === 0 && !/\\[ \t]*$/.test(l)) { out.push(cur); cur = ''; }
  }
  if (cur) out.push(cur);
  return out;
}

const indentOf = (l) => l.length - l.replace(/^[ \t]+/, '').length;

function guards(lines, v, maxIndent) {
  const zero = zeroTest(v);
  const truthy = truthyInExit(v);
  const cmp = comparedInCall(v);
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l.trim() || indentOf(l) > maxIndent) continue;
    if (EXIT.test(l) && (zero.test(l) || truthy.test(l))) return true;
    if (/^[ \t]*(?:if|elif)\b/.test(l) && zero.test(l)) {
      const rest = l.slice(l.lastIndexOf(':') + 1);
      let next = '';
      for (let j = i + 1; j < lines.length; j++) if (lines[j].trim()) { next = lines[j]; break; }
      if (EXIT.test(rest) || EXIT.test(next)) return true;
    }
    if (cmp.test(l)) return true;
  }
  return false;
}

export function checkCounter(section) {
  const regions = pythonRegions(section).filter((r) => r.trim());
  if (!regions.length) return { python: false, reports: false, guard: false, counter: [] };
  let reports = false;
  let guard = false;
  const counter = [];
  const codeLines = [];
  const found = [];
  let maxIndent = 0;
  for (const r of regions) {
    const { code, text } = maskPython(r);
    const cl = code.split('\n');
    const tl = text.split('\n');
    codeLines.push(cl);
    for (let i = 0; i < tl.length; i++) {
      const c = countOnLine(tl[i], cl[i] ?? '');
      if (c.counted) { reports = true; found.push(c.idents); maxIndent = Math.max(maxIndent, indentOf(cl[i] ?? '')); }
    }
  }
  if (reports) {
    const all = codeLines.flatMap(logicalLines);
    const idents = [...new Set(found.flat())];
    counter.push(...idents);
    guard = idents.length
      ? idents.some((v) => guards(all, reEsc(v), maxIndent))
      : guards(all, String.raw`[A-Za-z_]\w*`, maxIndent);
  }
  return { python: true, reports, guard, counter };
}
// The flattening matters: a blank line inside a list fence carries the list's two spaces, and
// comparing "x\n  " against "x\n" refused two copies that pandoc and bash both read as the
// same payload. A review reproduced that.
// --- Helper-publication census (reporting only; see #671) -------------------------------
//
// Many skill pages publish a helper script twice: once in the body, where a reader copies it,
// and again inside `## Try it`, where the page's own test runs it. Nothing checks that the two
// copies agree, so a page could in principle document one helper and test another.
//
// This was first written as a VALIDATOR RULE (PR #690) and that was the wrong shape. Three
// audit rounds found eleven false refusals, every one from hand-parsing shell and markdown:
// a `bash` fence inside an HTML comment, a heredoc nested inside another heredoc, a terminator
// with a leading space, a backtick inside a quoted filename, a list fence whose indentation
// lowered the minimum indent for the whole block. The rule was unscoped, so one false refusal
// failed every PR in the repository. Against that: measured over all 322 markdown files, 51
// pages publish a helper twice and ZERO of them diverge. It policed a condition that has never
// occurred, and the cost of being wrong was the whole queue.
//
// So it reports instead of refusing. A wrong line in a nightly report costs a reader ten
// seconds; a wrong refusal costs everyone the merge queue. The shapes above are still
// mis-read — they do not occur in the registry today, and if one is ever written the census
// will name a divergence that is not there. That is the trade, stated so the line is
// recognisable rather than mysterious.
//
// The matcher deliberately UNDER-MATCHES. It takes a whole line — `cat` or `tee`, optionally
// wrapped in `( set -o noclobber; … )`, exactly one `>`, a literal filename with no `$`, one
// heredoc opener — in a fence whose language is exactly `bash` or `sh`, and ignores every other
// line entirely. Measured: 255 of 255 candidate write lines in the registry match it.

function dedent(text) {
  const lines = text.split('\n');
  let min = Infinity;
  for (const l of lines) {
    if (!l.trim()) continue;
    min = Math.min(min, l.length - l.replace(/^[ \t]+/, '').length);
  }
  const cut = Number.isFinite(min) ? min : 0;
  // Every line loses exactly the computed indent and KEEPS what is left. Flattening a
  // whitespace-only line to '' made a payload of "  \n" compare equal to "\n" -- bash writes
  // 20 20 0a for the first and 0a for the second, so the census called two different files
  // identical. A line shorter than the cut (a blank line in an indented block) slices to ''
  // anyway, which is the same answer the old code gave for it.
  return lines.map((l) => l.slice(cut)).join('\n');
}

// One publication of a helper, written exactly the way this registry writes them. Matched on
// the WHOLE line, deliberately, and anything else is not a publication at all.
//
// The first version scanned permissively — any `>` target paired with any `<<` opener on the
// line — and three rounds of review kept finding valid shell it mis-parsed: `>'a'b` resolves
// to `ab` and was recorded as `a`; `cat >a >x+` truncates `a` and writes to `x+`, and both
// payloads were attributed to `a`; `cat <<E 2>&1 >a` is one command whose write was discarded
// because of the `&`; `if (: >a) then cat <<E` sends the heredoc to stdout. Shell redirection
// is not decidable from a line, so the permissive direction cannot be made safe — and this
// rule is unscoped across all 237 skills, where one false refusal fails every unrelated PR.
//
// A whitelist loses nothing here. Measured over the registry: 255 of 255 candidate write lines
// match this form, in `bash` and `sh` fences only, and it reproduces exactly the same 51
// duplicate-publication cases the permissive scanner found. What it gives up is divergence
// inside unusual shell, which this registry does not contain — a bound, not a guard.
const PUBLICATION = /^[ \t]*(?:\([ \t]*set -o noclobber;[ \t]*)?(?:cat|tee)[ \t]+>[ \t]*(?:'([^'\n$]+)'|"([^"\n$]+)"|([^\s;|&<>()'"$]+))[ \t]*<<(-?)[ \t]*(?:'([^'\n]+)'|"([^"\n]+)"|([A-Za-z_][A-Za-z0-9_]*))[ \t]*$/;

// Shell fences only. A `text` fence showing a transcript of two commands is not shell being
// run, and reading it as such refused a page for quoting its own output.
const SHELL_LANGS = new Set(['bash', 'sh']);

// The helper text a page publishes, grouped by the name it is published under.
//
// 51 of the registry's 237 pages publish their helper module twice: once under a heading a
// reader can see, and again inside the `## Try it` heredoc so that block runs cold. All 51
// pairs are byte-identical today and nothing has ever checked that they stay so. What that
// protects is visible on `mibig` at 5423989, where the Try it block restated `get`, the
// download and the extract instead of importing the helper, and all 14 helper functions
// could be replaced with functions that raise on invocation while Try it still passed (#671).
//
// THIS IS ABOUT PUBLISHED TEXT, NOT ABOUT A FILE. The first version said two writes of one
// filename are two copies of one file, and a review showed that premise is false for every
// case it covers: all 51 pages `cd` into a fresh `mktemp -d` before the second write, so the
// two writes land on different files that never collide. The filename is only how a reader
// tells which helper is which. So what is checked is that a page does not publish two
// different helpers under one name — a claim needing no shell semantics, which a `cd`, a
// subshell or a loop cannot falsify.
//
// Only truncating writes, never appends: an append publishes a continuation, not a second
// version. Nothing in the registry appends today, so that exclusion is for the first page
// that legitimately does.
// Returns Map<filename, Array<{ body, expands }>> -- one entry per publication, in document
// order. `body` is the text as written, one LF per line. `expands` is true when the heredoc tag
// was unquoted AND the body holds `$`, a backtick or a trailing backslash, meaning the shell
// rewrites it before it reaches the file: the captured text is then not the bytes on disk and
// must not be compared with another publication's.
export function writtenFiles(md) {
  const out = new Map();
  for (const f of codeFences(md)) {
    if (!SHELL_LANGS.has(f.lang)) continue;
    const lines = dedent(f.body).split('\n');
    let i = 0;
    while (i < lines.length) {
      const m = PUBLICATION.exec(lines[i]);
      i++;
      if (!m) continue;
      const name = m[1] ?? m[2] ?? m[3];
      const dash = m[4] === '-';
      const tag = m[5] ?? m[6] ?? m[7];
      // A quoted tag (<<'EOF') is literal; an unquoted one (<<EOF) is expanded by the shell, so
      // `$((1 + 1))` is written as `2` and the captured text is not the bytes on disk. Two
      // publications whose text differs can then write identical files, and two whose text
      // matches can write different ones. Such a publication is recorded but marked, and the
      // census does not compare it.
      const literal = m[5] !== undefined || m[6] !== undefined;
      const buf = [];
      while (i < lines.length) {
        const raw = lines[i];
        // `<<-` strips leading tabs from the BODY as well as the terminator, which is what
        // bash does; the first version stripped them only from the terminator and so refused
        // a tab-indented copy and a plain one that bash reads identically.
        const stripped = dash ? raw.replace(/^\t+/, '') : raw;
        if (stripped.trim() === tag) { i++; break; }
        buf.push(stripped);
        i++;
      }
      if (!out.has(name)) out.set(name, []);
      // One LF per captured line, which is what the heredoc writes. `buf.join('\n')` gave ''
      // for a heredoc with no lines AND for one holding a single blank line -- 0 bytes and 1
      // byte, reported as the same text.
      const body = buf.map((l) => `${l}\n`).join('');
      // `$`, a backtick, a trailing backslash, OR adjacent backslashes: an unquoted heredoc
      // writes `left\\right` as `left\right` and the quoted form writes it unchanged, so two
      // publications with identical captured text put different bytes on disk.
      out.get(name).push({ body, expands: !literal && /[$`]|\\$|\\\\/m.test(body) });
    }
  }
  return out;
}

// A dataset check that reports a brief outage as a dead dataset trains people to ignore it.
// Four of the first five alarms this check raised were EBI or NIH hosts answering HTTP 404
// for a few minutes; every one returned 200 on a manual retry, and two more turned out to be
// defects in the probe rather than outages at all. `probe()`'s own retry does not help here,
// because it only retries `transient` — 429 and 5xx. A 404 becomes `dead` on the first answer
// and is never asked again.
//
// So a host-answered dead result is asked once more, after a delay long enough to outlast the
// outages actually observed. Only a URL dead on BOTH passes is reported as dead.
//
// Which results qualify: a dead result carrying a numeric `status` is one a host answered, and
// a host can answer differently a minute later. A dead result with no status is deterministic
// — a malformed declaration, a redirect loop, a checker crash — so asking again cannot change
// it, and it is reported at once rather than holding the run open for a delay that buys
// nothing. This also keeps the two classes of fault apart: ours and the host's.
export function settleCandidates(probed) {
  // `row` is the index in the first pass, and it is how the second answer finds its way back.
  // An earlier version keyed on the (slug, url) pair, which is NOT unique over rows: a skill
  // declaring the same URL twice produces two rows with one key, so a single clean answer
  // cleared both -- including a row that was never a candidate, which breaks the rule that our
  // own faults are reported on the first pass. An index is unique by construction and nothing
  // in a URL or a slug can forge one.
  return probed
    .map((r, row) => ({ ...r, row }))
    .filter((r) => r.state === 'dead' && typeof r.status === 'number');
}

// Merge a settle pass back over the first pass.
//
// The settle pass can ONLY EXONERATE. If the second answer is `ok` the finding is a flap and
// becomes `recovered`; any other second answer leaves the first pass's finding exactly as it
// was, reason and all. That is deliberate: the first pass is the claim the report makes, and
// letting a second 503 rewrite a first 404 would mean the reported reason is whichever
// failure happened to land last. It also makes this function total — there is no third
// outcome to decide — and keeps the rule that governs this whole script: a false green is
// worse than a false red, so a second answer that is not a clean fetch clears nothing.
//
// The pass itself, with its probe and its clock injected.
//
// This exists as a function rather than a handful of lines inside check-datasets.js so that the
// WIRING can be tested, not just the two pure helpers it calls. The helpers are covered by
// their own cases; the risk that remains is the join between them -- whether the merged list is
// what the rest of the script goes on to read, whether a second pass that throws loses the
// first pass's findings, whether the delay is actually awaited rather than merely started.
// None of that is reachable from outside with a real network, because the checker refuses
// private addresses, so there is no local host to make flap. Injecting `probeFn` and `sleepFn`
// makes it reachable.
//
// `probeFn` throwing for one URL is caught per URL by the caller's pool, so a throw arrives
// here as a `dead` row and simply clears nothing. A `probeFn` that rejects outright propagates,
// because a settle pass that failed as a whole must not read as "all clear".
//
// It runs the FIRST pass too, rather than being handed its results, and that is the point. When
// the caller held both lists, every line downstream had a choice of which to read, and reading
// the pre-settle one was a silent regression no test could see -- an audit found the suite still
// green with the script wired that way. Taking the first pass as a thunk means the caller never
// holds it: there is one list afterwards, and "read the pre-settle list" is not a thing the
// calling code can express. The composition is also now drivable end to end from a test, which
// it was not before, because reaching it through the CLI would need DNS and fetch stubbed.
export async function settlePass({ firstPassFn, probeFn, settleMs, sleepFn = (ms) => new Promise((r) => setTimeout(r, ms)), onWait, onFirstPass } = {}) {
  const firstPass = await firstPassFn();
  // Before the wait, not after it: a finding with no HTTP status is never deferred, so holding
  // its diagnostic behind a two-minute sleep tells the operator nothing while they wait.
  //
  // Isolated, because it is a diagnostic. A throwing callback rejected this whole function
  // before the sleep or the second probe, so a bug in a print statement discarded the report —
  // the one outcome this check exists to prevent.
  if (onFirstPass) {
    try { onFirstPass(firstPass); } catch (e) { console.error(`first-pass diagnostic failed: ${e && e.message}`); }
  }
  const candidates = settleCandidates(firstPass);
  if (!(settleMs > 0) || !candidates.length) return { merged: firstPass, recovered: [], candidates };
  // Isolated for the same reason as onFirstPass below: a throwing diagnostic must not be able to
  // discard the report. A throw here exited before the sleep and produced nothing at all.
  if (onWait) {
    try { onWait(candidates, settleMs); } catch (e) { try { console.error(`settle notice failed: ${e && e.message}`); } catch {} }
  }
  await sleepFn(settleMs);
  const second = await probeFn(candidates);
  return { ...applySettle(firstPass, second), candidates };
}

// A clean answer clears the row it came from, found by the `row` index settleCandidates
// attached. Identity is positional, not textual, so nothing a URL or a slug contains can send
// a second answer to the wrong row -- and a second answer with no usable `row` clears nothing,
// which is the right outcome if a probe wrapper ever drops the field.
//
// AN AUTHENTICATED 200 DOES NOT CLEAR AN ANONYMOUS FAILURE. `probe()` retries api.github.com
// with a token when an anonymous request is rate-limited, and marks any such verdict
// `authenticated`. A reader following the page has no token, so a URL that answers 404 to the
// world and 200 to a credential is still unreachable for them. This is the rule the script
// already states for its first pass; it has to hold on the second too, or the pass becomes a
// way to launder a credential into a clean report.
export function applySettle(probed, settled) {
  const cleared = new Map();
  for (const s of settled) {
    if (s.state !== 'ok' || s.authenticated) continue;
    // No integer check on `s.row`. Map keys compare strictly, so a missing, fractional or
    // string row simply never matches an index and clears nothing -- which is already the
    // right answer. A guard here could not change the outcome for any value, and a guard that
    // cannot fire is one more thing to read and nothing to rely on. The self-test asserts the
    // outcome instead, for undefined, null, '0', 0.5 and NaN.
    cleared.set(s.row, s);
  }
  const recovered = [];
  const merged = probed.map((r, row) => {
    if (r.state !== 'dead') return r;
    const s = cleared.get(row);
    if (!s) return r;
    // `firstStatus` is carried, not just the reason, because a corroborator asks whether this
    // vantage saw a BLANKET failure -- one status repeated across unrelated hosts, which is how
    // an egress proxy looks. A recovered row was part of that blanket, so dropping its first
    // status would let the settle pass hide the very pattern that guard exists to catch.
    recovered.push({ slug: r.slug, url: r.url, firstStatus: r.status, firstReason: r.reason, settledStatus: s.status });
    return { ...r, state: 'recovered', settledStatus: s.status };
  });
  return { merged, recovered };
}


// One predicate for what counts as a declared dataset URL, because the validator, this checker and
// the nightshift routine all ask that question and disagreed about the answer: the first two
// accepted `https://a b/c`, which fetch quietly percent-encodes and the routine's own
// /^https:\/\/\S+$/ rejects, so a URL could pass review here and be refused there (#709 finding 7).
//
// THE CONSUMER'S REGEX, COPIED NOT PARAPHRASED -- including its flags. The first version of this
// added `/i`, which looks like harmless leniency and is not: `HTTPS://data.test/f` then passed the
// validator and produced a checker job while the routine still rejected it, which is the same
// disagreement one layer along. Pinned by source AND flags in the self-test against the routine's
// literal, so a future edit to either has to fail there rather than diverge quietly.
//
// All 954 declared URLs satisfy this today -- every one a lowercase scheme -- so it refuses
// nothing that exists.
//
// `parseDatasetProbes` below reads this one too, rather than keeping a second copy: "declared" has
// to mean in the validator what it means in the prober, and the prober only ever probes the
// entries that satisfy this.
export const DATASET_URL_RE = /^https:\/\/\S+$/;


// ---- `dataset_probes`: how to ask a specific declared URL, when HEAD/GET is the wrong question
//
// `gnomad` declares https://gnomad.broadinstitute.org/api, a GraphQL endpoint. A bare GET is
// SUPPOSED to be rejected there, and measured on 2026-12-27 it is: with any cache-busting query
// string it answers `400 {"errors":[{"message":"Must provide query string."}]}`, while a POST of
// `{"query":"{__typename}"}` answers 200. The bare URL answers 200 only because nginx is serving a
// cached response to someone else's POST under that key (`x-cached: HIT`), which makes the probe's
// verdict for that dataset depend on an unrelated cache rather than on the endpoint -- ok while
// the cache is warm, 400 when it is cold. A false green that flaps (#688).
//
// WHY A SIBLING KEY AND NOT A RICHER `datasets:`. `datasets:` is a flat list of URL strings read
// by validate.js, check-datasets.js, corroborate.js and the nightshift routine. Turning 954
// declarations into objects would break all four at once to describe one endpoint. An optional
// sibling leaves every existing consumer correct, and a page that declares none behaves exactly as
// it does today.
//
// WHY ONE PARSER FOR BOTH READERS. validate.js has to refuse a malformed declaration and
// check-datasets.js has to not silently probe the wrong thing. Two implementations of one rule
// drift, so this is the rule, and both call it.


// ---- a URL on its way into something published
//
// EVERY URL THAT REACHES A REPORT ROW OR A DIAGNOSTIC GOES THROUGH HERE. The scheduled run posts
// its findings to a PUBLIC GitHub issue, and the issue body quotes the row's `url` field verbatim;
// the workflow's own `clean()` caps length and strips backticks and newlines, and knows nothing
// about credentials. `redactToken` knows only `GITHUB_TOKEN`. So a `datasets:` entry written as
// `https://user:SECRET@host/path` completed the whole chain: it passes `DATASET_URL_RE`, which
// accepts userinfo; validate.js had no rule against it; `probeOnce` refuses to SEND it and says so
// without quoting it -- but the row it is refused on still carried the URL, because `allJobs`
// carries `url` and the first pass spreads the job into its result. Reproduced end to end on this
// branch: the secret reached `dead[].url` and would have reached the issue.
//
// Refusing the declaration is the other half and both are wanted, but redaction is the half that
// holds when the refusal is bypassed -- by a URL form the refusal does not recognise, by a future
// caller that builds a row some other way, or by a field nobody thought of. A refusal protects one
// path; this protects the output.
//
// RETURNS THE VALUE UNCHANGED when there is no userinfo, which is every URL in the registry (955
// checked). It is not a sanitiser and not a shortener: control characters, length and backticks are
// other concerns with their own call sites, and folding them in here would silently change 955 rows
// to fix none of them.
export function publicUrl(value) {
  if (typeof value !== 'string') return '(not a string)';
  try {
    const u = new URL(value);
    if (!u.username && !u.password) return value;
    u.username = '';
    u.password = '';
    return u.href;
  } catch { /* not parseable; see below */ }
  // `new URL` has refused it, so the userinfo cannot be located structurally -- and a hand-written
  // strip of a string the URL parser would not accept is a second URL grammar, which is how two
  // readers of one string start disagreeing. So this does not EDIT an unparseable value: it detects
  // the shape an authority-section credential has -- an `@` before the first `/`, `?` or `#` after
  // the scheme -- and replaces the whole value when it matches. Fail-closed, and the row still
  // names the slug and the reason, which is what a reader needs to find the declaration.
  return /^[a-z][a-z0-9+.-]*:\/\/[^/?#]*@/i.test(value) ? '(a URL carrying userinfo)' : value;
}


// ---- what "the approved endpoint" means, as one function both sides read
//
// A tuple authorises an ENDPOINT, not a host. The round-2 audit of #720 found the host-only match
// authorised a POST carrying the approved body to ANY path or query on gnomad.broadinstitute.org:
// a declaration naming a different path with a query string reached the transport as that POST.
// The host is not the trust boundary a reviewer thinks they are approving when they add a tuple;
// the URL they wrote down is.
//
// NORMALISED means, exactly: lowercase scheme and host, the default port removed, the path
// compared whole and exactly, and NOTHING ELSE PRESENT. A query string, a fragment and userinfo
// are each refused by name rather than ignored, because each is a different mistake:
//
//   query     — `/api?x=1` is a different request to the server, and for a GraphQL endpoint the
//               query string is the thing a bare GET is missing. It is not part of the endpoint
//               and no tuple may be selected with one.
//   fragment  — never sent to a server, so it names no endpoint at all. Refused rather than
//               stripped: a declaration should name the endpoint, and silently ignoring a
//               fragment means two declarations that differ on the page select one probe.
//   userinfo  — `https://evil@host/api` matched on host, and then Node's `Request` constructor
//               refused the URL before sending; check-datasets.js turned that TypeError into
//               `inconclusive` and exited 0, so a malformed declaration was indistinguishable
//               from a healthy run (#720 round 2, finding 2). Worse, the TypeError's own message
//               quotes the whole URL, and `redactToken` only knows about GITHUB_TOKEN — so
//               `https://u:secret@host/api` would have copied `secret` into a public issue.
//
// Scheme and host case, and the default port, normalise through `new URL` rather than by hand:
// `HTTPS://GNOMAD.BROADINSTITUTE.ORG:443/api` canonicalises to the approved endpoint and is
// accepted, which is what the audit confirmed of the host-only rule and what must not change.
// A trailing dot does NOT normalise away (`gnomad.broadinstitute.org.` stays distinct) and is
// therefore refused, also unchanged. The PATH is compared byte-for-byte after `new URL`'s own
// percent-encoding, so `/API` and `/api/` are both different endpoints and both refused.
//
// Returns { endpoint, fault }. Exactly one is non-null. `fault` is a clause naming WHICH part of
// the URL put it outside any endpoint, for a message a contributor has to act on.
// ONE COMPARISON IS THE VERDICT: the canonical URL this script would send must BE the endpoint,
// character for character. The clauses below only explain a failure; they do not decide one. That
// ordering matters. Written the other way -- a list of things to refuse, then accept -- the rule is
// only as complete as the list, and the list was already wrong once: `u.search` is the empty string
// for a bare `https://host/api?`, so a query-delimiter test alone accepted a URL whose href still
// carries the `?`. The generous branch is the untested one, so the generous branch is the one that
// has to be a single exact equality.
export function describeEndpoint(url) {
  let u;
  try { u = new URL(url); } catch { return { endpoint: null, fault: 'is not a parseable URL' }; }
  const endpoint = `${u.protocol}//${u.host}${u.pathname}`;
  if (u.href === endpoint) return { endpoint, fault: null };
  // Not an endpoint. Name which part made it something else, most actionable first. A literal `?`
  // or `#` in a canonical href is always the delimiter -- `new URL` percent-encodes either one
  // appearing in a path -- so these tests catch the bare-delimiter forms that `u.search` and
  // `u.hash` report as empty.
  if (u.username || u.password) {
    // Short on purpose: every clause here has to leave the whole message under the 400-character
    // bound the self-test asserts, and this one was the longest. The reasoning is in the note
    // above, which is where a maintainer reads it; the author needs the field and the fault.
    return { endpoint: null, fault: 'carries credentials in its userinfo, before the @ — Node '
      + 'refuses to send such a URL, so this would be reported inconclusive rather than checked' };
  }
  if (u.href.includes('?')) {
    return { endpoint: null, fault: 'carries a query string, which is a different request to the '
      + 'server and is not part of any approved endpoint' };
  }
  if (u.href.includes('#')) {
    return { endpoint: null, fault: 'carries a fragment, which is never sent to a server and so '
      + 'names no endpoint' };
  }
  // No shape reaches this today and that is the point of it being here rather than being the
  // verdict: it is the fail-closed tail of an exact comparison, not a fourth rule. A URL form that
  // `new URL` canonicalises some other way is refused and says so, instead of being accepted
  // because nobody had thought to name it.
  return { endpoint: null, fault: 'has a part beyond its scheme, host and path' };
}


// Every request this registry's CI will send that is not a plain HEAD or ranged GET: a complete
// (endpoint, method, content_type, body) tuple, with exactly one entry.
//
// THE TRUST BOUNDARY IS HERE, in code a maintainer edits. It got here in three steps and all
// three are worth recording. First this took a free-text body and policed its shape; a fixed
// payload list replaced that. The audit of #709 then found that a payload list does not authorise
// a DESTINATION: a contributor could select a bodyless POST — which never consulted the list at
// all — or send the one allowed payload to any URL that passed the destination checks, and a
// rate-limited api.github.com reply made the retry re-send as POST carrying the runner's token.
// The round-2 audit of #720 found that a HOST is not a destination either: with `host` as the
// match, the tuple authorised the approved POST to every path and query on that origin.
//
// A whole tuple closes all four. There is no bodyless POST, because no tuple has a null body.
// There is no POST to another endpoint, because the normalised endpoint — scheme, host, port and
// path, with no query, fragment or userinfo — is part of the match. And the credentialed retry is
// held to GET regardless of what any tuple says (see probeOnce), so no tuple can ever put a token
// on a request a contributor chose.
//
// Adding a probe is therefore a one-line code change reviewed as an egress decision, not a
// frontmatter line reviewed as part of a skill page. That is the point, and it is cheap to impose
// with one consumer.
//
// THE ENDPOINT IS WRITTEN IN ITS OWN CANONICAL FORM, and settle-probe-selftest.mjs asserts that
// for every tuple by running `describeEndpoint` over it. A tuple written any other way — an
// uppercase host, an explicit `:443`, a trailing slash — would match no declaration at all, which
// is a guard that cannot fire rather than a guard that is wrong, and those are the expensive kind
// to find.
export const ALLOWED_PROBES = [
  {
    // GraphQL introspection of the query root: the smallest request that proves a GraphQL endpoint
    // is answering. A bare GET here answers `400 Must provide query string` by design — the 200 it
    // sometimes returns is nginx replaying a cached POST (`x-cached: HIT`), which made the probe's
    // verdict depend on an unrelated cache rather than on the endpoint (#688).
    //
    // WHAT THIS PROBE DOES NOT PROVE, measured 2026-12-27 rather than assumed. The POST is answered
    // from the same nginx cache: it came back `x-cached: HIT`. The cache is keyed on the REQUEST
    // BODY -- `{"query":"{__typename}"}` and `{"query":"{ __typename }"}` were both HIT while
    // `{"query":"{__typename }"}` was MISS -- so unlike the bare GET, a HIT here can only be a
    // reply to this exact query, never another client's. That is the whole defect #688 was about
    // and it is closed. What remains is narrower and is stated rather than guarded, as the HEAD/GET
    // bound above is: if gnomAD's GraphQL backend stopped answering while nginx kept serving this
    // key, the probe would report 200. Cache-busting is not available -- the only way to change the
    // key is to change the body, and a different body is a different tuple, which is a maintainer
    // decision and not something this probe may do to get a fresher answer.
    endpoint: 'https://gnomad.broadinstitute.org/api',
    method: 'POST',
    contentType: 'application/json',
    body: '{"query":"{__typename}"}',
  },
];

// Derived, never restated: the tuples ARE the method allow-list, so the two cannot drift. Today
// that is POST alone — a declared GET has no consumer, and a capability nothing uses is one more
// thing to reason about. Add a tuple if one is ever needed.
export const DATASET_PROBE_METHODS = [...new Set(ALLOWED_PROBES.map((a) => a.method))];

const DATASET_PROBE_KEYS = ['url', 'method', 'content_type', 'body'];

// NEVER `String(contributorValue)` in a diagnostic. `String(x)` calls x.toString, and a YAML
// mapping carrying a non-callable own `toString` raises `TypeError: Cannot convert object to
// primitive value` — which took down BOTH entry points: validation aborted and the liveness
// checker exited before writing a report, so a single contributor file could suppress the whole
// report (#709 finding 3, the same defect #699 fixed elsewhere). Describe the value instead of
// coercing it; a type and a size is what a reader of the error actually needs.
const describe = (v) => {
  if (v === null) return 'null';
  if (Array.isArray(v)) return `a list of ${v.length} item(s)`;
  if (typeof v === 'string') return `a string of ${v.length} character(s)`;
  if (typeof v === 'object') return 'a mapping';
  if (typeof v === 'undefined') return 'nothing';
  return `a ${typeof v}`;
};
// For a value already known to be a string. Bounded and single-line, because these messages go to
// a CI log and to a public issue, and a harmless multiline YAML scalar reached the human log as
// three lines (#709 finding 2).
const oneLine = (v, max) => v.replace(/[\u0000-\u001f\u007f-\u009f]/g, '?').slice(0, max);

// Returns { probes: Map<url, {method, contentType, body}>, errors: string[] }.
//
// An empty map with no errors is the answer for a page that declares nothing, which is every page
// but one. Errors are returned rather than thrown so that check-datasets.js can report them as
// unprobed rows and validate.js can report them as validation errors, from the same text.
export function parseDatasetProbes(raw, declaredUrls) {
  const probes = new Map();
  const errors = [];
  if (raw === undefined) return { probes, errors };
  if (!Array.isArray(raw)) {
    errors.push(`dataset_probes must be a list of entries — got ${describe(raw)}, which describes no URL`);
    return { probes, errors };
  }
  // The same trimmed strings check-datasets.js probes, so "declared" here means what it means
  // there -- including DATASET_URL_RE, the one predicate both readers use. check-datasets.js
  // filters its `urls` through it before probing anything, so an entry it refuses is probed by
  // nothing; without the same filter here, validate.js would accept a probe for a URL the prober
  // never sends, which is the disagreement the single parser exists to prevent. Separating the two
  // sets is what lets the refusal below name WHICH of the two things went wrong.
  const trimmed = (declaredUrls || []).filter((u) => typeof u === 'string').map((u) => u.trim());
  const declared = new Set(trimmed.filter((u) => DATASET_URL_RE.test(u)));
  const unusable = new Set(trimmed.filter((u) => !DATASET_URL_RE.test(u)));
  raw.forEach((entry, i) => {
    const at = `dataset_probes[${i}]`;
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      errors.push(`${at} must be a mapping with a url: and a method: — got ${describe(entry)}`);
      return;
    }
    for (const k of Object.keys(entry)) {
      if (!DATASET_PROBE_KEYS.includes(k)) {
        // A mistyped key must not read as "nothing to do here": that is how a declaration silently
        // becomes a no-op and the probe goes on asking the wrong question.
        errors.push(`${at} has unknown key "${oneLine(k, 30)}" — allowed: ${DATASET_PROBE_KEYS.join(', ')}`);
      }
    }
    const url = typeof entry.url === 'string' ? entry.url.trim() : null;
    if (!url) {
      errors.push(`${at} needs a url: naming which declared dataset it describes — got ${describe(entry.url)}`);
    } else if (unusable.has(url)) {
      errors.push(`${at} names "${oneLine(url, 80)}", which is in this skill's datasets: but is not an `
        + 'https:// URL without whitespace — it is reported unprobed there, so a probe describing '
        + 'it describes a request nothing sends');
    } else if (!declared.has(url)) {
      errors.push(`${at} names "${oneLine(url, 80)}", which is not in this skill's datasets: — `
        + 'a probe for a URL nobody declares is probed by nothing and drifts silently');
    } else if (probes.has(url)) {
      errors.push(`${at} is a second entry for "${oneLine(url, 80)}" — one URL, one probe, or which applies is undefined`);
    }
    // Required, not defaulted. An entry with no method describes no request, and the point of the
    // key is to say what to ask instead of the default.
    const method = typeof entry.method === 'string' ? entry.method.trim().toUpperCase() : null;
    if (!method) {
      errors.push(`${at} needs a method: — one of ${DATASET_PROBE_METHODS.join(', ')}; got ${describe(entry.method)}`);
    } else if (!DATASET_PROBE_METHODS.includes(method)) {
      errors.push(`${at} method "${oneLine(method, 20)}" is not allowed — only `
        + `${DATASET_PROBE_METHODS.join(' and ')} appears in ALLOWED_PROBES (scripts/lib.js)`);
    }
    // A body and its content type travel together. A YAML block scalar (`body: |`) ends in a
    // newline, which is an honest way to write a JSON body; it is trimmed before the comparison
    // rather than refused.
    const hasBody = entry.body !== undefined;
    const hasType = entry.content_type !== undefined;
    let body = null;
    let contentType = null;
    if (hasBody !== hasType) {
      errors.push(`${at} declares ${hasBody ? 'a body with no content_type' : 'a content_type with no body'} — `
        + 'the two go together, as one allowed payload');
    } else if (hasBody) {
      if (typeof entry.body !== 'string' || typeof entry.content_type !== 'string') {
        errors.push(`${at} body and content_type must both be strings — got ${describe(entry.body)} `
          + `and ${describe(entry.content_type)}`);
      } else {
        body = entry.body.trim();
        contentType = entry.content_type.trim();
      }
    }
    // THE DESTINATION CHECK. Endpoint, method, content type and body must together be one tuple.
    // A declaration that matches no tuple is refused whole: this is the only place that authorises
    // a request this script would not otherwise make.
    //
    // EACH ELEMENT GETS ITS OWN NAMED CLAUSE, which it did not before. A wrong content_type and a
    // wrong body produced the identical generic message, so the two cases that cover them each
    // passed for the other's reason and neither pinned anything (#720 round 2, finding 3). This
    // repo has lost two PRs to guards that refuse without saying why. The clause names the FIELD;
    // it still never quotes the body or the content type back, because the declaration is
    // contributor-written and this message is printed by CI and copied into a public issue.
    //
    // THE ENDPOINT IS ANSWERED FIRST and separately, because "no probe is approved here" and "a
    // probe is approved here but not this one" are exclusive and a reader acts on them in different
    // places. See the note at the partition below for the message this got wrong before.
    if (url && method && declared.has(url)) {
      const { endpoint, fault } = describeEndpoint(url);
      const where = `What CI may send, and where, is a maintainer decision, so adding one is a code `
        + `change rather than a frontmatter line. Currently approved: ${ALLOWED_PROBES.length} probe(s).`;
      if (endpoint === null) {
        errors.push(`${at} is not in ALLOWED_PROBES (scripts/lib.js): its url ${fault}. ${where}`);
      } else {
        // THE ENDPOINT IS THE PRIMARY KEY, and the two cases below it are exclusive: either this
        // registry approves some probe at this endpoint or it approves none. Partitioning on it
        // first is not a nicety, it is the difference between a true message and a false one. The
        // first version of this ranked tuples by FEWEST mismatching elements across all four, and a
        // case with a second tuple in the list caught it saying `its endpoint "…" is not one this
        // registry approves` about an endpoint that WAS approved -- because the far tuple, wrong
        // only in its endpoint, scored one mismatch while the right tuple, wrong in its payload,
        // scored two. A reader sent to check the endpoint would have found nothing wrong with it.
        const atEndpoint = ALLOWED_PROBES.filter((a) => a.endpoint === endpoint);
        if (!atEndpoint.length) {
          errors.push(`${at} is not in ALLOWED_PROBES (scripts/lib.js): its endpoint `
            + `"${oneLine(endpoint, 80)}" is not one this registry approves. ${where}`);
        } else {
          // Among the probes approved AT this endpoint, the nearest is the one with the fewest
          // mismatching elements, first on a tie. With one it is the only one; with several it is
          // what keeps the clause meaningful, since naming the fields that disagree with the worst
          // match would name all of them every time.
          const mismatches = (a) => [
            ...(a.method === method ? [] : ['method']),
            ...(a.contentType === contentType ? [] : ['content_type']),
            ...(a.body === body ? [] : ['body']),
          ];
          let wrong = mismatches(atEndpoint[0]);
          for (const a of atEndpoint.slice(1)) {
            const m = mismatches(a);
            if (m.length < wrong.length) wrong = m;
            if (!wrong.length) break;
          }
          if (wrong.length) {
            const named = `${wrong.join(' and ')} ${wrong.length > 1 ? 'do' : 'does'} not match`;
            errors.push(`${at} is not in ALLOWED_PROBES (scripts/lib.js): its endpoint `
              + `"${oneLine(endpoint, 80)}" is approved, but its ${named} the probe approved `
              + `there. ${where}`);
          }
        }
      }
    }
    if (!errors.length && url && method) {
      probes.set(url, { method, contentType, body });
    }
  });
  // Nothing is returned alongside an error. A half-parsed map would have the probe asking a
  // partly-declared question while the validator refused the page, which is the drift the single
  // parser exists to prevent.
  return errors.length ? { probes: new Map(), errors } : { probes, errors };
}
