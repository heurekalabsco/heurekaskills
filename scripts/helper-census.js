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

// Its own walk, with listSkillFiles' RULES but a catch at every directory. Reusing
// listSkillFiles meant one unreadable subdirectory discarded the whole skill, readable siblings
// included -- a page with two divergent copies vanished from the report because a sibling
// `references/` was unreadable. Dotfiles and anything that is not a regular file are skipped,
// because neither ships; the census had counted a `.draft.md` and a symlinked `alias.md`, each
// of which added a divergence no reader could meet.
const skipped = [];
const mdFiles = (root, slug) => {
  const out = [];
  (function walk(d, rel) {
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); }
    catch (e) { skipped.push({ path: rel ? `skills/${slug}/${rel}` : `skills/${slug}`, reason: String(e.code || e.message || e) }); return; }
    for (const e of entries) {
      if (e.name.startsWith('.')) continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(d, e.name), r);
      else if (e.isFile() && e.name.toLowerCase().endsWith('.md')) out.push(r);
    }
  })(path.join(root, slug), '');
  return out;
};

// Strict UTF-8. The default replaces an invalid byte with U+FFFD, so two payloads differing
// only by one bad byte decoded to the same string and were reported as agreeing.
const decoder = new TextDecoder('utf-8', { fatal: true });

let files = 0;
let publications = 0;
const duplicates = [];
const divergences = [];
const notComparable = [];

// An absent registry root is a read failure, not a clean zero. Without this the census printed
// "0 divergent" for a tree it never found, which is the most confident wrong answer available.
// ONE guarded read, not existsSync followed by a separate walk. The two-call form reported a
// clean empty census when the root vanished between them, and an ENOTDIR or EACCES on the root
// came out as an uncaught exception rather than a refusal.
let roots;
try {
  roots = listSkillDirs(SKILLS_DIR);
  if (!roots.length) throw new Error('no skill directories found');
} catch (e) {
  console.error(`cannot read ${SKILLS_DIR} (${e.code || e.message}) -- nothing was scanned, so this is not a result`);
  process.exit(2);
}

for (const slug of roots) {
  for (const rel of mdFiles(SKILLS_DIR, slug)) {
    const abs = path.join(SKILLS_DIR, slug, rel);
    let text;
    try { text = decoder.decode(fs.readFileSync(abs)); }
    catch (e) { skipped.push({ path: `skills/${slug}/${rel}`, reason: String(e.code || e.message || e) }); continue; }
    files++;
    for (const [name, pubs] of writtenFiles(text)) {
      publications += pubs.length;
      if (pubs.length < 2) continue;
      // A publication the shell rewrites before writing (an unquoted heredoc tag holding `$`, a
      // backtick or a trailing backslash) cannot be compared by its text: `$((1 + 1))` reaches
      // the file as `2`. Named, and left out of the comparison rather than silently agreeing.
      if (pubs.some((p) => p.expands)) {
        notComparable.push({ slug, file: rel, name, copies: pubs.length });
        continue;
      }
      const bodies = pubs.map((p) => p.body);
      const distinct = new Set(bodies);
      const row = { slug, file: rel, name, copies: bodies.length, distinct: distinct.size,
        bytes: bodies.map((b) => Buffer.byteLength(b, 'utf8')) };
      duplicates.push(row);
      if (distinct.size > 1) divergences.push(row);
    }
  }
}

const summary = { markdownFiles: files, publications, duplicateGroups: duplicates.length, divergences: divergences.length, notComparable: notComparable.length, skipped: skipped.length };

if (JSON_OUT) {
  console.log(JSON.stringify({ ...summary, duplicates, divergent: divergences, notComparable, skippedPaths: skipped }, null, 2));
} else {
  console.log(`helper publications: ${publications} across ${files} markdown files — `
    + `${duplicates.length} published more than once, ${divergences.length} divergent`
    + (skipped.length ? ` -- ${skipped.length} path(s) UNREAD, so this count is a floor` : ''));
  for (const nc of notComparable) console.log(`  ~ ${nc.slug}/${nc.file}: ${nc.name} -- ${nc.copies} copies, but an unquoted heredoc tag means the shell rewrites the body before it is written, so the copies cannot be compared by their text`);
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
