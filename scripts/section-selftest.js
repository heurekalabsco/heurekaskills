#!/usr/bin/env node
// Exercise rawSection, the extractor the `## Try it` cold-run gate scans (validate.js 4g).
//
// The gate fails open: if the extractor returns a fragment, the blocks it dropped are never
// checked and the gate reports success. So each case asserts the EXACT extracted body. An
// earlier version asserted only a block count and the last line, and an extractor that kept
// the fence markers but dropped every command inside them still passed all of it.
//
// Run with LEGACY=1 to swap in the regex rawSection replaced. The fence cases must fail there,
// which shows they can tell the two apart.
//
// Usage:  node scripts/section-selftest.js
import { rawSection } from './lib.js';

const legacy = (md) => ((md.match(/^##\s+Try it\s*$([\s\S]*?)(?=^##\s|$(?![\s\S]))/m) || [])[1] || '').replace(/^\n/, '');
const extract = process.env.LEGACY ? legacy : (md) => rawSection(md, 'Try it');

const T = '```';
const L = (...lines) => lines.join('\n');
const cases = [
  {
    name: '#222: a "## " line inside a fence does not end the section',
    md: L('# s', '## Try it', `${T}bash`, "cat > r.md <<'EOF'", '## Results', 'EOF', T, '', `${T}python`, 'print(1)', T, '## Limits', 'x'),
    want: L(`${T}bash`, "cat > r.md <<'EOF'", '## Results', 'EOF', T, '', `${T}python`, 'print(1)', T),
  },
  {
    name: 'tilde fences are fences too',
    md: L('## Try it', '~~~bash', '## not a heading', 'echo hi', '~~~', '## Next'),
    want: L('~~~bash', '## not a heading', 'echo hi', '~~~'),
  },
  {
    name: 'a "## Try it" line inside a fence is not the section',
    md: L('## Usage', `${T}md`, '## Try it', T, '## Try it', `${T}bash`, 'echo real', T),
    want: L(`${T}bash`, 'echo real', T),
  },
  {
    name: 'a fence-like line in YAML frontmatter does not hide the heading',
    md: L('---', 'name: s', 'note: |', '  ~~~', '  not a fence', '---', '## Try it', `${T}bash`, 'python run.py', T),
    want: L(`${T}bash`, 'python run.py', T),
  },
  {
    name: 'a list-item fence closed at four spaces still closes',
    md: L('## Try it', `${T}bash`, 'echo a', T, '- Expected output:', '  ~~~text', '  a', '    ~~~', '## Advanced', `${T}bash`, 'python other.py', T),
    want: L(`${T}bash`, 'echo a', T, '- Expected output:', '  ~~~text', '  a', '    ~~~'),
  },
  {
    name: 'the last section runs to end of file',
    md: L('## Intro', 'a', '## Try it', `${T}bash`, 'echo end', T),
    want: L(`${T}bash`, 'echo end', T),
  },
  {
    name: 'no section gives empty',
    md: L('## Intro', `${T}bash`, 'echo x', T),
    want: '',
  },
  {
    // A bare CR between the heading and the fence. JavaScript's `m` flag treats a lone CR as a
    // line terminator, so `hasSection` matched the heading across it and returned true, while
    // everything that splits on \n -- this extractor's own line indexing -- did not and returned
    // an empty string. The page then satisfied the gate that `## Try it` exists and had none of
    // the section's runnable-block checks applied to it, silently (audit of #709, finding 5). Both
    // sides now fold line endings first, so the two agree. markdown-it 14.3.0 reads one python
    // fence here, which is what this asserts.
    name: 'a heading and a fence separated by bare CRs still yield the section',
    md: `---\nname: x\n---\n\nIntro.${String.fromCharCode(13)}## Try it${String.fromCharCode(13)}\`\`\`python\nassert x == 1\n\`\`\``,
    want: '```python\nassert x == 1\n```',
  },
  {
    // The control: the same page written with newlines. If folding ever regresses, these two stop
    // agreeing, and the pair is what makes that visible rather than one of them alone.
    name: 'and the newline spelling of the same page yields the same section',
    md: '---\nname: x\n---\n\nIntro.\n## Try it\n```python\nassert x == 1\n```',
    want: '```python\nassert x == 1\n```',
  },
  // Audit of #734: rawSection and hasSection must agree on what the section is. hasSection has
  // always accepted trailing text after the name; this extractor matched the exact heading, so
  // a suffixed heading was present to one and empty to the other, and every gate scanning the
  // section's code scanned nothing.
  {
    name: 'a heading with trailing text after the name is the section, as hasSection says',
    md: L('## Try it: smoke test', `${T}python`, 'print(1)', T, '## Limits', 'x'),
    want: L(`${T}python`, 'print(1)', T),
  },
  {
    name: 'a heading inside an HTML comment does not start the section',
    md: L('<!--', '## Try it', `${T}python`, 'print("decoy")', T, '-->', '## Try it', `${T}python`, 'print("real")', T),
    want: L(`${T}python`, 'print("real")', T),
  },
  {
    name: 'a heading inside an HTML comment does not end the section either',
    md: L('## Try it', `${T}python`, 'print(1)', T, '<!-- ## Notes -->', `${T}python`, 'print(2)', T, '## Limits'),
    want: L(`${T}python`, 'print(1)', T, '<!-- ## Notes -->', `${T}python`, 'print(2)', T),
  },
  {
    name: 'an H1 ends the section, so code under it is not part of Try it',
    md: L('## Try it', `${T}python`, 'print(1)', T, '# Appendix', `${T}python`, 'print("outside")', T),
    want: L(`${T}python`, 'print(1)', T),
  },
  {
    name: 'an H3 inside the section does not end it',
    md: L('## Try it', '### Run', `${T}python`, 'print(1)', T, '## Limits'),
    want: L('### Run', `${T}python`, 'print(1)', T),
  },
];

let failed = 0;
for (const c of cases) {
  const got = extract(c.md).replace(/\s+$/, '');
  const ok = got === c.want;
  if (!ok) failed++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${c.name}`);
  if (!ok) console.log(`       want: ${JSON.stringify(c.want)}\n       got:  ${JSON.stringify(got)}`);
}
if (failed) {
  console.error(`${failed} of ${cases.length} case(s) failed`);
  process.exit(1);
}
console.log(`all ${cases.length} cases passed`);
