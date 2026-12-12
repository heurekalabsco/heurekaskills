#!/usr/bin/env node
// Exercise rawSection, the extractor the `## Try it` cold-run gate scans (validate.js 4g).
//
// The gate fails open: if the extractor returns a fragment, the blocks it dropped are never
// checked and the gate reports success. So each case below asserts the WHOLE expected body,
// not merely that something came back. The first case is #222 itself, and it is also the
// control: run with LEGACY=1 and the regex this replaced must fail it, which proves the case
// can tell the two apart.
//
// Usage:  node scripts/section-selftest.js
import { rawSection, runnableBlocks } from './lib.js';

const legacy = (md) => (md.match(/^##\s+Try it\s*$([\s\S]*?)(?=^##\s|$(?![\s\S]))/m) || [])[1] || '';
const extract = process.env.LEGACY ? (md) => legacy(md).replace(/^\n/, '') : (md) => rawSection(md, 'Try it');

const T = '```';
const cases = [
  {
    name: '#222: a "## " line inside a fence does not end the section',
    md: ['# s', '## Try it', `${T}bash`, "cat > r.md <<'EOF'", '## Results', 'EOF', T, '', `${T}python`, 'print(1)', T, '## Limits', 'x'].join('\n'),
    blocks: 2,
    last: T,
  },
  {
    name: 'tilde fences are fences too',
    md: ['## Try it', '~~~bash', '## not a heading', 'echo hi', '~~~', `${T}python`, 'print(2)', T, '## Next'].join('\n'),
    blocks: 2,
    last: T,
  },
  {
    name: 'a "## Try it" line inside a fence is not the section',
    md: ['## Usage', `${T}md`, '## Try it', T, '## Try it', `${T}bash`, 'echo real', T].join('\n'),
    blocks: 1,
    last: T,
  },
  {
    name: 'the last section runs to end of file',
    md: ['## Intro', 'a', '## Try it', `${T}bash`, 'echo end', T].join('\n'),
    blocks: 1,
    last: T,
  },
  {
    name: 'no section gives empty',
    md: ['## Intro', `${T}bash`, 'echo x', T].join('\n'),
    blocks: 0,
    last: undefined,
  },
];

let failed = 0;
for (const c of cases) {
  const body = extract(c.md);
  const got = runnableBlocks(body).length;
  const lines = body.split('\n').filter((l) => l.trim());
  const ok = got === c.blocks && lines[lines.length - 1] === c.last;
  if (!ok) failed++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${c.name}  (blocks ${got}/${c.blocks})`);
}
if (failed) {
  console.error(`${failed} of ${cases.length} case(s) failed`);
  process.exit(1);
}
console.log(`all ${cases.length} cases passed`);
