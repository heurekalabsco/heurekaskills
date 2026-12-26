// Report, for every markdown file in the registry, where a helper is published more than once
// under one name and whether the copies agree. Reporting only — it never exits non-zero for a
// divergence, because the detector behind it is known to mis-read some valid markdown. See the
// census note above `writtenFiles` in lib.js for why this is a report and not a gate.
//
//   node scripts/helper-census.js            # one summary line, then any divergences
//   node scripts/helper-census.js --json
//
// Exits 0 unless it cannot read the registry at all. A divergence is a thing for a person to
// look at, not a thing that stops a merge.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listSkillDirs, writtenFiles } from './lib.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_DIR = path.join(ROOT, 'skills');
const JSON_OUT = process.argv.includes('--json');

const mdFiles = (dir) => {
  const out = [];
  const walk = (d, rel) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p, path.join(rel, e.name));
      else if (e.name.toLowerCase().endsWith('.md')) out.push([rel ? path.join(rel, e.name) : e.name, p]);
    }
  };
  walk(dir, '');
  return out;
};

let files = 0;
let publications = 0;
const duplicates = [];
const divergences = [];

for (const slug of listSkillDirs(SKILLS_DIR)) {
  for (const [rel, abs] of mdFiles(path.join(SKILLS_DIR, slug))) {
    files++;
    let text;
    try { text = fs.readFileSync(abs, 'utf8'); } catch { continue; }
    for (const [name, bodies] of writtenFiles(text)) {
      publications += bodies.length;
      if (bodies.length < 2) continue;
      const distinct = new Set(bodies);
      const row = { slug, file: rel, name, copies: bodies.length, distinct: distinct.size, bytes: bodies.map((b) => b.length) };
      duplicates.push(row);
      if (distinct.size > 1) divergences.push(row);
    }
  }
}

const summary = { markdownFiles: files, publications, duplicateGroups: duplicates.length, divergences: divergences.length };

if (JSON_OUT) {
  console.log(JSON.stringify({ ...summary, duplicates, divergent: divergences }, null, 2));
} else {
  console.log(`helper publications: ${publications} across ${files} markdown files — `
    + `${duplicates.length} published more than once, ${divergences.length} divergent`);
  for (const d of divergences) {
    console.log(`  ! ${d.slug}/${d.file}: ${d.name} — ${d.copies} copies, ${d.distinct} different versions (${d.bytes.join(', ')} bytes). `
      + `A reader following one gets different code from a reader following the other. `
      + `Make them byte-identical, or have Try it import the helper instead of restating it (see skills/mibig).`);
  }
  if (!divergences.length && duplicates.length) {
    console.log(`  all ${duplicates.length} duplicate publications agree byte for byte`);
  }
}
