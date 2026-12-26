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
import { listSkillDirs, listSkillFiles, writtenFiles } from './lib.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS_DIR = path.join(ROOT, 'skills');
const JSON_OUT = process.argv.includes('--json');

// Exactly the set that gets published: listSkillFiles' rules, which skip dotfiles and anything
// that is not a regular file. The census had its own walk, and it counted a `.draft.md` and a
// symlinked `alias.md` -- neither of which ships, both of which added a divergence that no
// reader could ever meet.
const mdFiles = (dir) => listSkillFiles(dir).filter((f) => f.toLowerCase().endsWith('.md'));

// Strict UTF-8. The default replaces an invalid byte with U+FFFD, so two payloads differing
// only by one bad byte decoded to the same string and were reported as agreeing -- a report
// that says "identical" about files that are not.
const decoder = new TextDecoder('utf-8', { fatal: true });

let files = 0;
let publications = 0;
const duplicates = [];
const divergences = [];
const skipped = [];

for (const slug of listSkillDirs(SKILLS_DIR)) {
  let rels;
  // Per directory AND per file. An unreadable subdirectory used to abort the whole run with no
  // report at all, and an unreadable file used to vanish from the count while the total still
  // claimed every page had been scanned. A census that cannot say what it did not read is not a
  // census; both now name the path and are reported at the end.
  try { rels = mdFiles(path.join(SKILLS_DIR, slug)); }
  catch (e) { skipped.push({ path: `skills/${slug}`, reason: String(e.code || e.message || e) }); continue; }
  for (const rel of rels) {
    const abs = path.join(SKILLS_DIR, slug, rel);
    let text;
    try { text = decoder.decode(fs.readFileSync(abs)); }
    catch (e) { skipped.push({ path: `skills/${slug}/${rel}`, reason: String(e.code || e.message || e) }); continue; }
    files++;
    for (const [name, bodies] of writtenFiles(text)) {
      publications += bodies.length;
      if (bodies.length < 2) continue;
      const distinct = new Set(bodies);
      // Bytes, not UTF-16 code units: String.length under-reported 11 current groups, by 88
      // bytes for cropont.py alone. Plus one for the newline the heredoc writes after the body.
      const row = { slug, file: rel, name, copies: bodies.length, distinct: distinct.size,
        bytes: bodies.map((b) => Buffer.byteLength(b, 'utf8') + 1) };
      duplicates.push(row);
      if (distinct.size > 1) divergences.push(row);
    }
  }
}

const summary = { markdownFiles: files, publications, duplicateGroups: duplicates.length, divergences: divergences.length, skipped: skipped.length };

if (JSON_OUT) {
  console.log(JSON.stringify({ ...summary, duplicates, divergent: divergences, skippedPaths: skipped }, null, 2));
} else {
  console.log(`helper publications: ${publications} across ${files} markdown files — `
    + `${duplicates.length} published more than once, ${divergences.length} divergent`
    + (skipped.length ? ` -- ${skipped.length} path(s) UNREAD, so this count is a floor` : ''));
  for (const sk of skipped) console.log(`  ? ${sk.path}: unread (${sk.reason}) -- not counted either way`);
  for (const d of divergences) {
    console.log(`  ! ${d.slug}/${d.file}: ${d.name} — ${d.copies} copies, ${d.distinct} different versions (${d.bytes.join(', ')} bytes). `
      + `A reader following one gets different code from a reader following the other. `
      + `Make them byte-identical, or have Try it import the helper instead of restating it (see skills/mibig).`);
  }
  if (!divergences.length && duplicates.length) {
    console.log(`  all ${duplicates.length} duplicate publications agree byte for byte`);
  }
}
