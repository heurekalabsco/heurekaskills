// Validate every skill under skills/ against the registry's format rules.
// Exit non-zero on any error. Run by CI on PRs and locally via `npm run validate`.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import {
  listSkillDirs, listSkillFiles, listSkillSymlinks, parseFrontmatterNaive, runnableBlocks,
  pythonRegions, checkPythonRegions, bareAssertLines, checkCounter,
  CATEGORIES, SLUG_RE, VERSION_RE, ALLOWED_EXTENSIONS,
  MAX_COVERS, MAX_PAPERS, ACCESS_LEVELS, PAPER_ID_RE, CLIENT_READ_KEYS,
  hasSection, sectionBody, rawSection, DATASET_URL_RE, parseDatasetProbes, normaliseEol, publicUrl,
} from './lib.js';
// The licence rules, in their own module so scripts/licence-selftest.js can put inputs through
// them without running a whole validation. See the header of scripts/licence.js.
import {
  LICENCES, licenceId, LICENCE_TEXT, NO_COPYRIGHT_HOLDER, licenceTextGaps,
  copyrightHolder, holderKey, isPlaceholderHolder, normaliseNotice,
  spdxTree, anyPermittedAlternative, permittedAlternatives, permittedAlternativeWith,
  passageDivergence,
  MAX_ALTERNATIVES,
} from './licence.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SKILLS = path.join(ROOT, 'skills');

const MAX_FILE_BYTES = 1024 * 1024;       // 1 MB per file
const MAX_TOTAL_BYTES = 5 * 1024 * 1024;  // 5 MB per skill
const MAX_FILES = 50;
const MAX_TAGS = 5;
const TAG_RE = /^[a-z0-9-]+$/;

// Floor on executed share of RUNNABLE blocks. Raise it as coverage improves; never
// silently lower it to make a skill pass.
const MIN_VERIFIED = 0.5;

// Instructions that hand a reader's HOST to whatever they run. A skill may document a
// container — that is an ordinary reader requirement, like a GPU — but it may never tell
// somebody to dissolve the boundary the container exists to provide. These four are
// unambiguous: each one is host root, or arbitrary unreviewed remote code. Anything
// genuinely needing them belongs upstream in the project's own docs, not in a skill an
// agent executes.
const DANGEROUS_INSTRUCTIONS = [
  [/--privileged\b/, 'container run with --privileged is host root'],
  [/\/var\/run\/docker\.sock/, 'mounting the Docker socket into a container is host root'],
  [/(?:-v|--volume)\s+\/:(?:\/|\s)/, 'mounting the host root filesystem into a container'],
  [/\b(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+)?(?:ba)?sh\b/, 'piping a download straight into a shell runs unreviewed remote code'],
];

const MAX_DESCRIPTION = 400;

// The upstream licence notice every adapted skill ships. Named here because two unrelated
// places need the exact path: §8, which requires and checks the file, and the CHANGED set
// below, which subtracts it.
const SKILL_LICENCE_FILE = 'LICENSE.txt';

const errors = [];
const err = (slug, msg) => errors.push(`${slug}: ${msg}`);

const slugs = listSkillDirs(SKILLS);
const attributed = new Set();
// slug -> the frontmatter `license` expression, for the per-skill notice check in §8. Read
// from the same parse §3b judged, so the notice is checked against the value that shipped
// rather than a second read of the file.
const licenceExpr = new Map();
const tagUses = new Map();
const coversUses = new Map();
// Declared-vs-actual verification counts, one row per skill that declares a numeric
// `executed`. Collected for the end-of-run report, which is the only thing in this file
// that compares the declaration against the fences. See the note at the floor below.
const coverage = [];
// Skills this change touches, from the merge base with BASE_REF (default origin/main), the same
// way check-versions.js finds them. null when no base resolves (a shallow or detached clone):
// then the #388 floor is reported for every skill instead of enforced, and the summary says so.
//
// Once a base resolves, a failed git listing does not mean "nothing changed": it enforces the
// floor on every skill (CHANGED = ALL) rather than none. Paths are read NUL-delimited, so git
// does not quote non-ASCII names past the slug matcher, and with --no-renames, so a file moved
// out of a skill still counts against the skill it left.
//
// "Touches" means ANY file under the skill changed — a reference page in any format, a data
// file, a script — with exactly three things subtracted, which together are one edit: adding
// or amending the upstream licence notice, the SKILL.md `license:` field that notice must
// agree with, and the `version:` bump the pair owes. #545 found why: adding LICENSE.txt to 18
// adapted skills, plus their patch bumps, made four skills already under the #388 floor fail
// a PR that neither created their debt nor could pay it.
//
// The exemption is that one file and those two frontmatter lines, and nothing else. An
// earlier draft skipped every non-Markdown path, which let a substantive edit to a published
// `.txt` or `.json` reference
// out of the floor entirely; the audit demonstrated it by adding workflow instructions to a
// skill's `references/*.txt` and watching the floor go quiet. A format is not a proxy for
// "not content" — this registry publishes `.txt` and `.json` references that readers act on.
//
// This is deliberately NOT check-versions.js's definition, and an earlier comment claiming it
// was is wrong: that script counts a LICENSE.txt addition as a content change, because it is
// asking whether a reader received something new and the answer is yes — the notice is
// published bytes and it owes a bump. This set answers a different question: did the skill's
// instructional content move, such that debts measured against it are this PR's to pay. The
// licence notice and the field naming it add no runnable block and change no verification
// record, so they move neither thing either reader of this set measures.
//
// This is not an escape hatch. What the floor tests is a property of SKILL.md alone, so a
// skill whose SKILL.md did not really change is still under the floor afterwards and still
// printed in the queue at the end of this run.
const ALL = { has: () => true };
const BASE_SHA = (() => {
  try {
    return execFileSync('git', ['merge-base', process.env.BASE_REF || 'origin/main', 'HEAD'],
      { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
  } catch { return null; }
})();
// Any tracked file's content at the merge base, '' when it did not exist there. An absent
// path and a deleted one both read as '', which is what the comparisons below want: either
// way the file's content differs from whatever is on disk now.
const fileAtBase = (file) => {
  if (!BASE_SHA) return '';
  try {
    return execFileSync('git', ['show', `${BASE_SHA}:${file}`],
      { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch { return ''; }
};
const CHANGED = (() => {
  if (!BASE_SHA) return null;
  const run = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    const files = [...run('diff', '--name-only', '-z', '--no-renames', BASE_SHA).split('\0'),
      ...run('ls-files', '-z', '--others', '--exclude-standard', 'skills').split('\0')];
    const out = new Set();
    for (const f of files) {
      const slug = /^skills\/([^/]+)\//.exec(f)?.[1];
      if (!slug || out.has(slug)) continue;
      // The whole exemption, by exact path: the upstream licence notice.
      if (f === `skills/${slug}/${SKILL_LICENCE_FILE}`) continue;
      // Stripped for SKILL.md only, because that is the one file whose version line this
      // repo moves; a `version:` at column 0 of a reference page would be its own content.
      // `license:` joins it for the same reason, not a second one: §8 refuses a skill whose
      // `license:` and LICENSE.txt disagree, so amending the notice IS amending `license:`
      // whenever the licence named changes. The collision is structural — an exemption for
      // the notice that did not also cover the field would be no exemption at all for the
      // case that motivates it, which is #545's: a skill already under the floor, whose
      // licence this PR corrects, failing on a debt it neither created nor can pay.
      //
      // WHAT THIS CAN HIDE, exactly and only: a `license:`-only change to the SKILL.md of a
      // skill that ALREADY carries #388 floor debt. Such a PR passes without paying it. It
      // hides nothing on a skill with no debt — the floor has nothing to fire on there — and
      // it hides no other edit, because the two lines are taken out of the FRONTMATTER BLOCK
      // and nowhere else. A `license:` or `version:` line at column 0 of the body — this
      // registry publishes skills that document skill files, so one is a matter of time — is
      // compared, as is every other byte of the file and every other file under the skill.
      // (Scoping it to the frontmatter changes no verdict on today's tree: in every SKILL.md
      // the frontmatter line is also the file's first match, which is what the previous
      // first-occurrence replace relied on. It is scoped so that stays true by construction
      // rather than by the body never having carried such a line yet.) The skill stays under
      // the floor afterwards and stays printed in the queue at the end of this run.
      const stripFrontmatter = (s) => s.replace(/^(---\r?\n)([\s\S]*?)(\r?\n---)/,
        (whole, open, fm, close) => open + fm.replace(/^version:.*$/m, '').replace(/^license:.*$/m, '') + close);
      const strip = (s) => (f === `skills/${slug}/SKILL.md` ? stripFrontmatter(s) : s);
      let now = '';
      try { now = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch { now = ''; }
      if (strip(fileAtBase(f)) !== strip(now)) out.add(slug);
    }
    return out;
  } catch {
    return ALL;
  }
})();
// The SKILL.md a skill had at the base, for refusing a verification record replaced by `pending`.
const atBase = (slug) => fileAtBase(`skills/${slug}/SKILL.md`);
const uncountedQueue = [];
const uncountedUnknown = [];
// #682 step 2, the check-count REPORT (4f-ter): pages that comply, unchanged pages that do not
// (the queue), changed pages whose Try-it python moved without a detected count, changed pages
// whose Try-it python did not move, and pages unjudged because no merge base resolved.
const checkCountComplies = [];
const checkCountQueue = [];
const checkCountAdvisory = [];
const checkCountChanged = [];
const checkCountUnknown = [];
// Skills whose frontmatter could not be read at all. They already reported a real
// error; the NOTICE pairing below cannot say anything true about them, so it stays
// quiet rather than adding a second, misleading one.
const unreadable = new Set();

for (const slug of slugs) {
  const dir = path.join(SKILLS, slug);
  const skillMd = path.join(dir, 'SKILL.md');

  if (!SLUG_RE.test(slug)) err(slug, `directory name must match ${SLUG_RE}`);
  if (!fs.existsSync(skillMd)) { err(slug, 'missing SKILL.md'); unreadable.add(slug); continue; }

  const raw = fs.readFileSync(skillMd, 'utf8');

  // Full YAML parse (what the site consumes).
  //
  // LINE ENDINGS FOLDED FIRST, the same one line check-datasets.js applies for the same reason:
  // this regex needs an `\n`, and a page written with bare CR line endings has none, so `fm` came
  // back `{}` and every frontmatter rule below silently had nothing to judge. CommonMark §2.1
  // counts a lone CR as a line ending and markdown-it, which renders these pages, agrees -- the
  // long note at normaliseEol in lib.js has the measurements.
  //
  // ONLY the string this regex reads. `raw` itself is untouched, so `parseFrontmatterNaive` below
  // still sees the bytes on disk -- which is the point of that check: it models the CLIENT's line
  // parser, which really does split on `\n` alone, so a bare-CR page really would load as nothing
  // there and rule 1 really should refuse it. Folding `raw` wholesale would hide that, and would
  // also move `hasSection` on input nobody has measured. Checked over all 238 skills: the parsed
  // frontmatter is identical either way, because no page in the registry contains a CR.
  let fm;
  try { fm = yaml.load(normaliseEol(raw).match(/^---\s*\n([\s\S]*?)\n---/)?.[1] ?? '') ?? {}; }
  catch (e) { err(slug, `frontmatter is not valid YAML: ${e.message}`); unreadable.add(slug); continue; }

  // 1. Loader compatibility: the client's naive line parser must read the SAME
  //    name + description as real YAML. Block scalars (`>`/`|`), quoting, or
  //    multi-line values make the two diverge, so the client would load garbage.
  const naive = parseFrontmatterNaive(raw).frontmatter;
  if ((naive.name ?? '') !== String(fm.name ?? '')) {
    err(slug, `name must be a single-line scalar — the loader would read "${naive.name ?? ''}", not "${fm.name ?? ''}"`);
  }
  if ((naive.description ?? '') !== String(fm.description ?? '')) {
    err(slug, `description must be a single-line scalar (no block scalars \`>\`/\`|\` or quoting) — the loader would read "${(naive.description ?? '').slice(0, 40)}…"`);
  }

  // 1a. Client/YAML agreement on every key the client reads. That same parser has no nesting
  //     model — it splits every line on its first colon — so the children of a multi-line
  //     mapping land in the TOP-level namespace, and it is last-write-wins. `verified:` does
  //     this harmlessly: its date/against/executed keys are visible to the client and unused.
  //
  //     The invariant that matters is not "is there a nested key" but **the client must read
  //     the same value as YAML**. Checks 1 above enforce exactly that for `name` and
  //     `description`; this extends it to `allowed-tools`, which had no such comparison and
  //     is the one that grants capability.
  //
  //     Written first as a presence test (`flat && !top`) and that was backwards: it fired
  //     only when the top-level key was ABSENT — the harmless direction — and stayed silent
  //     when a nested occurrence overwrote a real one. 18 of the corpus carry a top-level
  //     `allowed-tools`, so that silent case was the normal one. A skill could ship
  //     `allowed-tools: Read` to reviewers and install `Bash, Write, Edit`.
  for (const key of CLIENT_READ_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(naive, key)) continue;
    const asClient = String(naive[key] ?? '');
    const asYaml = fm[key] === undefined ? '' : String(fm[key]);
    if (asClient !== asYaml) {
      err(slug, `the client would read ${key} as "${asClient.slice(0, 40)}" but YAML says "${asYaml.slice(0, 40)}" — a nested or repeated \`${key}:\` line is overwriting it`);
    }
  }

  // 1b. Frontmatter every YAML reader can parse, not only ours. js-yaml is YAML 1.2, which
  //     allows `?` inside an unquoted flow-sequence item; YAML 1.1 parsers — PyYAML, libyaml
  //     (Ruby, serde_yaml) — do not, and refuse the WHOLE frontmatter. On 2026-10-20 that was
  //     16 of 101 skills, every one a query-string URL in `datasets: [...]`, so any Python
  //     consumer of the registry could read none of their fields. Quoting the item reads the
  //     same to every parser.
  for (const line of (raw.match(/^---\s*\n([\s\S]*?)\n---/)?.[1] ?? '').split('\n')) {
    const flow = /^([A-Za-z_-]+):\s*\[(.*)\]\s*$/.exec(line);
    if (!flow) continue;
    const bare = flow[2].split(',').map((x) => x.trim()).find((x) => x.includes('?') && !/^["']/.test(x));
    if (bare) {
      err(slug, `${flow[1]}: quote ${JSON.stringify(bare.slice(0, 60))} — an unquoted "?" inside [...] is valid YAML 1.2 but PyYAML and libyaml refuse the whole frontmatter. Write it as '${bare.slice(0, 40)}…'`);
    }
  }

  // 2. Identity.
  if (fm.name !== slug) err(slug, `frontmatter name "${fm.name}" must equal directory name "${slug}"`);
  if (!String(fm.description || '').trim()) err(slug, 'description is required');

  // 3. Category.
  if (!CATEGORIES.includes(fm.category)) {
    err(slug, `category must be one of ${CATEGORIES.join(', ')} (got "${fm.category ?? 'none'}")`);
  }

  // Adapted-skill detection gates a licence obligation, so a malformed value must
  // fail loudly rather than read as "not adapted". `attribution: []` stringifies to
  // '' and would otherwise silently suppress the NOTICE requirement below.
  if (fm.attribution !== undefined) {
    if (typeof fm.attribution !== 'string' || !fm.attribution.trim()) {
      err(slug, 'attribution must be a non-empty string (the source URL) when present');
    } else if (!/^https?:\/\//.test(fm.attribution.trim())) {
      // The site renders this straight into an href. Escaping protects the attribute but
      // not the scheme, so `javascript:…` here produced a live link on a public page.
      // Found by audit, pre-dates the discovery keys; fixed at the gate because the
      // renderer should not be the only thing standing between frontmatter and an href.
      err(slug, `attribution must be an http(s) URL — "${String(fm.attribution).slice(0, 40)}" is rendered as a link, and a non-http scheme becomes a live one`);
    } else {
      attributed.add(slug);
    }
  }

  // 3b. Licence. Permissive and positively identified, or it does not ship.
  const licence = String(fm.license ?? '').trim();
  licenceExpr.set(slug, licence);
  if (!licence) {
    err(slug, 'license is required');
  } else if (spdxTree(licence) === null) {
    // Refused, not guessed at. An expression this parser cannot read is one whose terms
    // nobody here has established, and the gate exists to refuse exactly that. `MIT++` is such
    // an expression, and so is any `WITH` whose exception nobody here has read — both used to
    // arrive at §8 with the unreadable half silently removed, one of them as a crash.
    err(slug, `license "${licence}" is not a well-formed SPDX expression — write it as `
             + 'identifiers joined by AND/OR, with parentheses balanced, at most one trailing '
             + '`+`, and no `WITH` exception, so the terms it imposes can be read rather than '
             + 'guessed');
  } else if (!anyPermittedAlternative(licence)) {
    err(slug, `license "${licence}" is not permitted — no alternative in it is fully covered by ${LICENCES.join(', ')}`);
  }

  // 3b-ii. Version. Required, and MAJOR.MINOR.PATCH so it sorts and compares.
  //     `version` is the only signal a reader or an installing client has that a published
  //     page changed underneath them, which makes an absent or malformed one worse than a
  //     stale one: stale is wrong, absent is unanswerable. `pathway-cca-coessentiality`
  //     shipped with no `version` key at all and nothing noticed, because nothing looked.
  //     What this cannot check is whether the number was bumped when the body changed —
  //     that needs the diff, and lives in scripts/check-versions.js.
  const version = String(fm.version ?? '').trim();
  if (!version) {
    err(slug, 'version is required — it is the only signal a reader has that this page changed');
  } else if (!VERSION_RE.test(version)) {
    err(slug, `version "${version.slice(0, 20)}" must be MAJOR.MINOR.PATCH without leading zeros (e.g. 1.2.0)`);
  }

  // 3c. Description budget. Every installed skill's description is loaded into every
  //     session whether or not the skill is used, so length is a shared cost — roughly
  //     a quarter of a token per character, per installed skill, per session.
  //     Raised 250 -> 400 on 2026-08-16: descriptions were running at a median of 223 of
  //     250, so authors were truncating rather than choosing. A data skill has more to say
  //     than a tool skill — source, modality, tissue, organism, what you get back.
  //     The long-tail search vocabulary belongs in `covers`, which is not loaded per
  //     session and so costs nothing here; this budget is for routing and for humans.
  const desc = String(fm.description ?? '');
  if (desc.length > MAX_DESCRIPTION) {
    err(slug, `description is ${desc.length} characters, over the ${MAX_DESCRIPTION} budget`);
  }

  // 4. Body non-empty.
  const body = raw.replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '');
  if (!body.trim()) err(slug, 'SKILL.md body is empty');

  // Most of the corpus is references/, and SKILL.md tells the agent to load them, so a
  // dead cross-reference hides there just as well as in the body. Scan both.
  const refBodies = listSkillFiles(dir)
    .filter((rel) => rel.startsWith('references/') && rel.endsWith('.md') && !rel.includes('..'))
    .map((rel) => path.join(dir, rel))
    .filter((abs) => fs.existsSync(abs) && fs.lstatSync(abs).isFile())
    .map((abs) => fs.readFileSync(abs, 'utf8'));

  // 4a. Body traps. Both send an agent somewhere that does not exist: a cross-reference
  //     to a skill outside this registry, or a scripts/ directory this repo never ships.
  //     Slugs are lowercase, so compare lowercased — prose capitalises names.
  const deadRef = (name, where) => {
    if (!slugs.includes(name.toLowerCase())) {
      err(slug, `${where} references "${name}", which is not a skill in this registry`);
    }
  };

  // Prose capitalises names, and slugs are lowercase — compare lowercased. A bare word
  // is only treated as a skill name if it is hyphenated or already a slug: "see the same
  // skill triggered twice" is ordinary English, not a reference. A delimited name is
  // always a reference, whatever it looks like.
  const looksLikeSkill = (n) => n.includes('-') || slugs.includes(n.toLowerCase());
  for (const text of [body, ...refBodies]) {
    for (const m of text.matchAll(/\b(?:see|use|refer to) the (?:`([A-Za-z0-9-]+)`|([A-Za-z0-9-]+)) skill\b/gi)) {
      const name = m[1] ?? m[2];
      if (m[1] || looksLikeSkill(name)) deadRef(name, 'body');
    }
    // The same pointer without the verb: "the registry's `alphafold` skill", "`x` skills".
    // Backticks only, for the reason above. `\s+` spans a line break, since prose wraps.
    for (const m of text.matchAll(/`([A-Za-z0-9-]+)`\s+skills?\b/g)) {
      deadRef(m[1], 'body');
    }

    // AGENTS.md names "any related skills section" as the other place this hides. Every
    // name bulleted under that heading reads as a registry skill, so a library listed
    // there is a dead reference too.
    const heading = text.match(/^#{2,4}[ \t]*Related skills[ \t]*\r?\n([\s\S]*)/mi);
    if (heading) {
      for (const line of heading[1].split(/^#{1,4}[ \t]/m)[0].split('\n').filter((l) => /^\s*[-*]\s/.test(l))) {
        for (const m of line.matchAll(/(?:\*\*([A-Za-z0-9-]{2,})\*\*|`([A-Za-z0-9-]{2,})`)/g)) {
          deadRef(m[1] ?? m[2], 'the Related skills section');
        }
      }
    }
  }

  // 4b. Tags. Optional, but the site reads them with Array.isArray — so a plain
  //     string parses fine here and then silently renders nothing. Fail loudly
  //     instead, and keep the vocabulary lowercase-hyphenated so the registry
  //     filter doesn't accumulate three spellings of the same tag.
  if (fm.tags !== undefined) {
    if (!Array.isArray(fm.tags)) {
      err(slug, `tags must be a list (e.g. [a, b]) — "${String(fm.tags).slice(0, 40)}" would be ignored entirely`);
    } else {
      if (fm.tags.length > MAX_TAGS) err(slug, `${fm.tags.length} tags exceeds cap of ${MAX_TAGS}`);
      if (new Set(fm.tags).size !== fm.tags.length) err(slug, 'tags contains duplicates');
      for (const t of fm.tags) {
        if (typeof t !== 'string' || !TAG_RE.test(t)) {
          err(slug, `tag "${t}" must be lowercase letters, digits and hyphens`);
        } else {
          tagUses.set(t, (tagUses.get(t) ?? 0) + 1);
        }
      }
    }
  }

  // 4b-i. Discovery and provenance keys. Optional everywhere, expected on `category: data`.
  //
  //     Why these exist rather than a longer description: a skill's whole searchable surface
  //     on the site is name + slug + description + tags + category, AND-matched. Body text is
  //     invisible. So "liver rna-seq" could never reach a project skill whose description
  //     spends its budget naming the project. `covers` carries that vocabulary instead, and
  //     unlike `description` it is never loaded into session context — search reach at no
  //     per-session cost.
  //
  //     `covers` is free text on purpose. Tissue, assay, organism, platform, whatever a
  //     reader would actually type. The singleton report at the end of this run surfaces
  //     fragmentation (liver/hepatic/hepatocyte) without forbidding it.
  if (fm.covers !== undefined) {
    if (!Array.isArray(fm.covers)) {
      err(slug, `covers must be a list (e.g. [liver, rna-seq]) — "${String(fm.covers).slice(0, 40)}" would be ignored entirely`);
    } else {
      if (fm.covers.length > MAX_COVERS) err(slug, `${fm.covers.length} covers terms exceeds cap of ${MAX_COVERS}`);
      const seen = new Set();
      for (const c of fm.covers) {
        if (typeof c !== 'string' || !c.trim()) {
          err(slug, `covers entry "${c}" must be a non-empty string`);
        } else {
          const k = c.trim().toLowerCase();
          if (seen.has(k)) err(slug, `covers contains a duplicate: "${c}"`);
          seen.add(k);
          coversUses.set(k, (coversUses.get(k) ?? 0) + 1);
        }
      }
    }
  }

  //     `papers` is the provenance a dataset card needs — the paper defining the resource,
  //     and papers that used it. Both id forms are real: PubMed-indexed work has a PMID,
  //     deposits on Zenodo or Dryad have a DOI and no PMID.
  if (fm.papers !== undefined) {
    if (!Array.isArray(fm.papers)) {
      err(slug, `papers must be a list (e.g. [PMID:31597973]) — "${String(fm.papers).slice(0, 40)}" would be ignored entirely`);
    } else {
      if (fm.papers.length > MAX_PAPERS) err(slug, `${fm.papers.length} papers exceeds cap of ${MAX_PAPERS}`);
      if (new Set(fm.papers).size !== fm.papers.length) err(slug, 'papers contains duplicates');
      for (const p of fm.papers) {
        if (typeof p !== 'string' || !PAPER_ID_RE.test(p)) {
          err(slug, `paper id "${p}" must be PMID:<digits> or doi:10.<registrant>/<suffix>`);
        }
      }
    }
  }

  //     `access` records the route THIS skill documents. It is the §3b access test made
  //     mechanical, not a relaxation of it: a skill whose only route is approval-only is the
  //     "access granted case by case" rejection and does not ship. Sources with tiers list
  //     both — GTEx is [open, controlled], documents the open summary tier, and names the
  //     controlled tier so a reader learns which side their question sits on.
  //     Required on `data`, because a gate you can skip by not declaring it is not a gate.
  //     Written first as optional-if-present, which meant the controlled-only rejection was
  //     opt-in: the author who would fail it simply omitted the key.
  if (fm.category === 'data' && fm.access === undefined) {
    err(slug, 'a data skill must declare access: [open|registered|controlled] — state the route a reader takes to the data');
  }
  if (fm.access !== undefined) {
    if (!Array.isArray(fm.access)) {
      err(slug, `access must be a list (e.g. [open]) — "${String(fm.access).slice(0, 40)}" would be ignored entirely`);
    } else if (fm.access.length === 0) {
      err(slug, 'access is an empty list — state the route the skill documents, or omit the key');
    } else {
      for (const a of fm.access) {
        if (!ACCESS_LEVELS.includes(a)) {
          err(slug, `access "${a}" must be one of ${ACCESS_LEVELS.join(', ')}`);
        }
      }
      if (fm.access.every((a) => a === 'controlled')) {
        err(slug, 'access is controlled-only — no reader has a lawful route, which is the settled §3b rejection. Document an open or registered route, or do not ship this skill');
      }
    }
  }

  //     `platform` records shared infrastructure (snovault, hive-elasticsearch). One skill
  //     per project means several skills over one platform, and when that platform's query
  //     grammar drifts nothing else records the kinship — it gets fixed in one and rots in
  //     the others. This is what makes that sweepable.
  if (fm.platform !== undefined) {
    if (typeof fm.platform !== 'string' || !TAG_RE.test(fm.platform)) {
      err(slug, `platform "${fm.platform}" must be a single lowercase-hyphenated token`);
    }
  }

  // 4c. Datasets. `## Try it` (§7a of adding-skills.md) declares the data a reader runs the
  //     skill against, and scripts/check-datasets.js probes those URLs nightly. It reads
  //     this key with real YAML, so anything that parses to a non-list — or to a list
  //     holding something that is not an https URL — would never be probed. Gate the shape
  //     here, on every PR, rather than discovering it at 07:00 UTC. Same reasoning as tags
  //     above: silently ignored is the failure mode worth failing loudly on.
  //     An explicit empty list is legal and meaningful: "generated inline, nothing to fetch".
  const hasTryIt = hasSection(raw, 'Try it');
  if (fm.datasets !== undefined) {
    if (!Array.isArray(fm.datasets)) {
      err(slug, `datasets must be a list (e.g. [https://…]) — "${String(fm.datasets).slice(0, 40)}" would never be probed`);
    } else {
      for (const d of fm.datasets) {
        // DATASET_URL_RE, shared with check-datasets.js and matching the nightshift routine's
        // own test. `/^https:\/\//` alone accepted a URL with internal whitespace, which fetch
        // percent-encodes and the routine rejects, so a URL could pass review and be refused
        // there (#709 finding 7). All 954 declared URLs satisfy it today.
        //
        // QUOTED THROUGH `publicUrl`, never through `String(d)`. Two reasons, and the first is the
        // one that matters: a declared `http://user:SECRET@host/x` fails the predicate and this
        // message quoted it, so the credential reached the PR's own check output. The second is
        // that `String(x)` calls x.toString, and a YAML mapping carrying a non-callable own
        // `toString` makes it throw -- the defect #709 fixed in the probe parser, still live in
        // this line. `publicUrl` is total and describes a non-string instead of coercing it.
        if (typeof d !== 'string' || !DATASET_URL_RE.test(d.trim())) {
          err(slug, `dataset "${publicUrl(d).slice(0, 60)}" must be an https:// URL — anything else is silently skipped by the liveness check`);
        } else if (publicUrl(d.trim()) !== d.trim()) {
          // THE SAME PREDICATE THAT DOES THE REDACTION, asked as a question. A separate
          // `hasUserinfo` here would be a second opinion about one string, and the two would drift:
          // the interesting inputs are the ones `new URL` refuses, where the two implementations
          // would have to agree about a grammar the URL parser itself would not accept. "Did
          // `publicUrl` change it?" cannot disagree with what `publicUrl` does. It returns a
          // parseable URL with no userinfo UNCHANGED -- not re-serialised -- precisely so this
          // comparison has no false positives on host case or a default port.
          //
          // DEFENCE IN DEPTH, and deliberately not the fix. `DATASET_URL_RE` accepts userinfo, so
          // such an entry passes the predicate above and merges; the prober then refuses to send it
          // and files it dead every night. Refusing it here stops that at the PR, which is where a
          // credential in a declaration should be caught -- it is never intended, and a published
          // declaration is a bad place to learn it was.
          //
          // The redaction in check-datasets.js is what actually protects the output, because it
          // holds for an entry that bypassed this rule -- one written before it existed, or in a
          // form it does not recognise. This rule is the earlier, narrower half.
          //
          // The URL is NOT quoted back. The slug and the fault are what an author acts on, and this
          // message is printed by CI on a public repository.
          err(slug, 'a declared dataset URL carries credentials in its userinfo, before the @ — '
            + 'remove them: the prober cannot send such a URL, and a credential in a published '
            + 'declaration is exposed whether or not it still works');
        }
      }
    }
    if (!hasTryIt) err(slug, 'declares datasets but has no "## Try it" section — nothing tells a reader what the data is for');
  } else if (hasTryIt) {
    err(slug, 'has "## Try it" but declares no datasets: — add `datasets: [https://…]`, or `datasets: []` if the data is generated inline');
  }

  // 4c-i. `dataset_probes`. Optional and additive: it says HOW to ask one URL that is already in
  //     `datasets:`, for an endpoint where HEAD/GET is the wrong question — a GraphQL API answers
  //     a bare GET with 400, correctly. `datasets:` keeps its flat list-of-strings shape, so
  //     validate.js, check-datasets.js, corroborate.js and the nightshift routine all keep reading
  //     it unchanged, and a page declaring no probes behaves exactly as before.
  //
  //     The rule is `parseDatasetProbes` in lib.js, shared with check-datasets.js so the validator
  //     and the prober cannot disagree about what a declaration means. Reported here rather than
  //     ignored: a declaration the prober cannot read would leave the probe asking the wrong
  //     question while the page looked fine, which is a guard quietly becoming a no-op.
  //
  //     Every declared string goes in, bad ones included: the parser applies DATASET_URL_RE itself,
  //     the same predicate check-datasets.js filters its probe jobs with, so filtering here as well
  //     would be a second copy of the rule in the caller. A dataset that fails that predicate is
  //     already reported by 4c above; what this adds is that a probe naming it is reported too.
  {
    const declaredForProbes = Array.isArray(fm.datasets) ? fm.datasets.filter((d) => typeof d === 'string') : [];
    for (const e of parseDatasetProbes(fm.dataset_probes, declaredForProbes).errors) err(slug, e);
  }

  // 4d. Every skill must be testable (§7a). A skill that predates the rule carries
  //     `try-it: pending` in its OWN frontmatter rather than sitting in a list here.
  //     That is deliberate: the nightshift publishes one skill's files at a time, so an
  //     exemption stored anywhere else makes backfilling a two-file change the routine
  //     cannot make, and the whole queue deadlocks. Backfilling is now: delete the marker,
  //     add the section. One file.
  // Strict, not stringified. `String(['pending'])` is the bare word `pending`, so
  // `try-it: [pending]` — a list — bought the exemption and, once 4d-i below started reading
  // this flag, bypassed the `## Get the files` requirement too.
  const exempt = fm['try-it'] === 'pending';
  if (exempt && hasTryIt) {
    err(slug, 'has "## Try it" but still declares `try-it: pending` — drop that line, it is only for skills awaiting backfill');
  }
  if (!hasTryIt && !exempt) {
    err(slug, 'missing a "## Try it" section — every new skill must be runnable and checkable (§7a). A skill awaiting backfill declares `try-it: pending`, but a new one may not');
  }
  if (fm['try-it'] !== undefined && !exempt) {
    err(slug, `try-it must be \`pending\` or absent — got "${String(fm['try-it']).slice(0, 30)}"`);
  }

  // 4d-i. A `data` skill has to end in files on disk. The point of the category is that an
  //     agent can obtain data, and the likeliest failure is a skill that teaches a query
  //     grammar beautifully and stops at a printed result — the API is the interesting part
  //     to write, and the download is the part the reader actually needed. Requiring the
  //     section makes that omission visible at review instead of at use.
  //
  //     Reuses the `try-it: pending` backfill marker rather than inventing a second one: a
  //     skill that has not been made testable at all cannot be expected to document a
  //     verified download, and both clear together when the routine touches it.
  if (fm.category === 'data' && !exempt && !hasSection(raw, 'Get the files')) {
    err(slug, 'a data skill must have a "## Get the files" section — retrieving the data is the point of the category, and a skill that stops at a query result has not delivered it');
  }

  // 4d-ii. A skill documenting a controlled tier owes the reader the way through it.
  //
  //     `access` records what a reader meets. Declaring `controlled` is a statement that some
  //     of what this skill describes sits behind an application — committee review, an
  //     institutional agreement, a data use certification. That is allowed, and it is not the
  //     §3b rejection, because what the SKILL instructs is still open: query a public
  //     catalogue, read the terms, report the requirements. The controlled tier is described,
  //     never used. `access: [controlled]` alone remains rejected above — that is a skill that
  //     can deliver nothing.
  //
  //     What turns that from a dead end into something useful is telling the reader what
  //     applying involves, so a person can decide before spending months. Hence the section.
  //     Unconditional, with no `try-it: pending` escape: declaring `controlled` is an active
  //     choice made while writing the skill, not a state inherited from before the rule.
  //
  //     The section is also where the boundary gets stated. A skill may draft a research use
  //     statement, checklist requirements, and name the timelines. It may not fill in
  //     attestations — those are legal claims about IRB approval, data security and
  //     re-identification, published under a named applicant, and an agent that makes them
  //     easy to produce makes them easy to produce carelessly.
  if (Array.isArray(fm.access) && fm.access.includes('controlled')) {
    const body = sectionBody(raw, 'Requesting access');
    if (body === null) {
      err(slug, 'declares access: controlled but has no "## Requesting access" section — a level-2 heading in SKILL.md, outside any code block. Say who may apply, what the application requires and how long it takes, or do not claim the controlled tier');
    } else if (!body.trim()) {
      err(slug, '"## Requesting access" is empty — a heading over nothing tells a reader less than omitting the controlled tier would');
    }
  }

  // 4e. Verification coverage (§7). The registry's claim is that skills are executed, not
  //     merely written — but "every block ran" has never been literally true, and the
  //     disclosure lived in PR bodies no reader sees: `biopython` shipped 43 unexecuted
  //     Entrez/BLAST blocks, `polars-bio` its whole `s3://` surface. This makes the claim
  //     checkable instead of aspirational.
  //
  //     Declared, not computed. Of 1037 code blocks in the registry, most are narrative
  //     fragments that continue from earlier context and cannot run standalone by
  //     construction — so a computed denominator would punish good skills for prose style.
  //     The author states how many RUNNABLE blocks they ran; we check the shape, the floor,
  //     and the age. Trusting the author is the deliberate trade: a wrong number is visible
  //     and re-auditable, an absent one is not.
  //
  //     Trusting the numerator is not the same as accepting any denominator. However the
  //     author draws the line between a runnable block and a fragment, both are fences that
  //     exist, so the declared total can never exceed the number of fences present. That
  //     bound holds under every reading of "runnable" and so cannot punish prose style —
  //     it is the half of the claim arithmetic can check. It is a regression guard: every
  //     skill satisfies it today, and the point is that a hand-maintained pair of integers
  //     stays inside the file it describes as that file is edited.
  const V = fm.verified;
  if (V === undefined) {
    err(slug, 'missing `verified:` — state when this skill was last executed and what fraction of its runnable blocks ran (§7)');
  } else if (V === 'pending') {
    // Predates the rule. The nightshift fills it in when it next touches the skill, the
    // same way `try-it: pending` clears. This list can only shrink, so a changed skill may
    // not trade a real record for `pending`: that would also step around the #388 floor.
    if (CHANGED !== null && CHANGED.has(slug) && /^verified:[ \t]*\n[ \t]+\w+:/m.test(atBase(slug))) {
      err(slug, 'replaces a verified: record with `pending` — the pending list only shrinks; keep the record and update it');
    }
  } else if (typeof V !== 'object' || Array.isArray(V)) {
    err(slug, 'verified must be a mapping (date/against/executed/unverified) or the literal `pending`');
  } else {
    // YAML turns an unquoted 2026-08-09 into a Date, so accept both rather than making
    // every author remember to quote it.
    const vdate = V.date instanceof Date
      ? V.date.toISOString().slice(0, 10)
      : String(V.date ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(vdate)) {
      err(slug, `verified.date must be YYYY-MM-DD — got "${vdate.slice(0, 20)}"`);
    } else if (vdate > new Date().toISOString().slice(0, 10)) {
      err(slug, `verified.date is in the future (${vdate}) — it records when the run happened`);
    }
    if (!String(V.against ?? '').trim()) {
      err(slug, 'verified.against is required — the versions the run was made against, so a later pass knows what to re-run');
    }
    const ran = Number(V.executed), skipped = Number(V.unverified ?? 0);
    if (!Number.isInteger(ran) || ran < 0) {
      err(slug, 'verified.executed must be a non-negative integer (runnable blocks actually executed)');
    } else if (!Number.isInteger(skipped) || skipped < 0) {
      err(slug, 'verified.unverified must be a non-negative integer');
    } else {
      const runnable = ran + skipped;
      if (runnable === 0) {
        err(slug, 'verified.executed + verified.unverified is 0 — a skill with no runnable block cannot claim verification');
      } else {
        // BOTH TERMS OF THIS RATIO COME FROM THE FRONTMATTER, so the floor bounds the
        // ratio an author reports and not the share of the skill that ran. With
        // `unverified: 0` the ratio is 1.0 at every value of `executed` — measured on
        // 2026-12-02 by mutating a skill with 77 fences, where `executed: 1,
        // unverified: 0` passes and `executed: 1, unverified: 7` fails at 13%. On that
        // date the floor could not fire on 117 of 169 skills (69%), all at `unverified: 0`.
        //
        // Rearranging says it more exactly than any prose can, and cannot drift from the
        // line below: `ran/(ran+skipped) < MIN_VERIFIED` holds iff
        // `skipped > ran * (1 - MIN_VERIFIED) / MIN_VERIFIED`, which at the current 0.5 is
        // just `skipped > ran`. **To fail this floor you must declare more unverified
        // blocks than executed ones.** Disclosing *a* gap is free — `1, 1` passes at
        // exactly 50% — and the floor bites only on admitting the unverified half is the
        // larger one. (The rearrangement is exact; evaluating it in floats disagrees only
        // where pct === MIN_VERIFIED, e.g. 3/7 at a floor of 0.3. The 0.5 form is an
        // integer comparison, checked against all 3,721 pairs up to 60.)
        //
        // #388 settled the question this comment used to leave open (Matt, 2026-11-11):
        // SKILL.md is the floor for the denominator. A skill must declare at least as many
        // runnable blocks as its own SKILL.md holds, or name the ones it leaves out in
        // `verified.uncounted_reason` (a continuation fragment, a block needing inputs no
        // block creates). Reference pages stay outside the floor, because that is where the
        // narrative fragments live. Enforced below, on the skills a PR changes only.
        const pct = ran / runnable;
        if (pct < MIN_VERIFIED) {
          err(slug, `only ${ran}/${runnable} runnable blocks executed (${Math.round(pct * 100)}%) — the floor is ${Math.round(MIN_VERIFIED * 100)}%. Execute more, or drop what cannot be verified`);
        }
        // An unverified block must say why, or nobody can act on it later.
        if (skipped > 0 && !String(V.unverified_reason ?? '').trim()) {
          err(slug, `${skipped} block(s) unverified but no verified.unverified_reason — say what blocked them and what would unblock it`);
        }
        // The bound described above: you cannot have run blocks that are not there.
        const present = listSkillFiles(dir)
          .filter((f) => f.toLowerCase().endsWith('.md'))
          .reduce((n, f) => n + runnableBlocks(fs.readFileSync(path.join(dir, f), 'utf8')).length, 0);
        if (runnable > present) {
          err(slug, `verified claims ${runnable} runnable block(s) (${ran} executed + ${skipped} unverified) but the skill contains ${present} — a count that outran its own file, so re-count rather than trusting either number`);
        }
        // #388's floor. Enforced only on skills this change touches, so the skills already
        // under it (18 on 2026-12-12) do not fail every unrelated PR at once; they are listed
        // in the summary as a queue and come into line as they are next edited.
        // Counted in the body only: a fence-like line inside a YAML block scalar must not add
        // a block, or an unmatched one hide every block after it.
        const front = runnableBlocks(raw.replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '')).length;
        // A reason is text. `uncounted_reason: true` is YAML for a boolean, and stringifying it
        // would let a bare `true` stand in for naming the blocks.
        const reason = typeof V.uncounted_reason === 'string' ? V.uncounted_reason.trim() : '';
        if (V.uncounted_reason !== undefined && !reason) {
          err(slug, 'verified.uncounted_reason must be text that names the SKILL.md blocks left out');
        }
        if (runnable < front && !reason) {
          const msg = `declares ${runnable} runnable block(s) but SKILL.md alone holds ${front} — count them, or name the ones left out in verified.uncounted_reason (#388)`;
          if (CHANGED === null || CHANGED.has(slug)) {
            if (CHANGED === null) uncountedUnknown.push(slug);
            else err(slug, msg);
          } else {
            uncountedQueue.push({ slug, runnable, front });
          }
        }
        coverage.push({ slug, ran, skipped, declared: runnable, present });
      }
    }
  }

  // 4f. Container and shell safety. Skills document tools; a container-based tool is fine
  //     (§3b treats a runtime like a GPU). What is never fine is instructing a reader — or
  //     an agent acting for them — to give away the host. Checked across every markdown
  //     file in the skill, code block or prose, because a copyable line is a copyable line.
  for (const rel of listSkillFiles(dir).filter((f) => f.toLowerCase().endsWith('.md'))) {
    let text;
    try { text = fs.readFileSync(path.join(dir, rel), 'utf8'); } catch { continue; }
    for (const [re, why] of DANGEROUS_INSTRUCTIONS) {
      const hit = text.match(re);
      if (hit) {
        err(slug, `${rel} instructs "${hit[0].trim().slice(0, 48)}" — ${why}. Skills never tell a reader to escalate privilege; document the tool, not a way around its sandbox`);
      }
    }
  }

  // 4f-bis. No bare `assert` in the python a reader runs.
  //
  //     `python -O` and `PYTHONOPTIMIZE=1` remove every `assert` statement at compile time.
  //     A page whose checks are bare asserts therefore runs its fetches, prints its output,
  //     checks nothing, and exits 0 — it looks verified and is not. Two independent audits
  //     reproduced exactly that: a genuine failure printed `OK` and exited 0 (#631 `pride`,
  //     #679 `complexmpnn`), and a third found it again in a page under review (#683).
  //
  //     The reader's own shell is the smaller risk. The sharper case is ours: the nightly
  //     routine runs these blocks when it refreshes a skill, and the dataset check runs them
  //     in CI. If either environment ever acquired that variable, every refresh and every
  //     check would pass vacuously and nothing in the output would show it. Rather than
  //     audit those environments forever, remove the dependency.
  //
  //     Scope: python fences, plus the body of every heredoc inside any other fence, which
  //     is how most pages here ship their code. `pythonRegions` is the same scanner the
  //     block count uses, so this sees exactly the blocks `verified:` is bounded by. Prose
  //     outside a fence is not scanned — two pages use "assert" as an ordinary verb at the
  //     start of a line inside a narrative fence, and both are correct English.
  //
  //     Written to catch a compound statement too (`stmt; assert X`), because the line-start
  //     regex that first measured this registry could not see them and undercounted by five.
  //     Scoped to the skills a PR changes, the same scope as the #388 block-count gate it
  //     sits beside, and for the same reason: 15 pages carry a pre-existing #388 violation
  //     that gate has never been able to see, because it only ever ran on changed skills.
  //     Converting those 15 means first settling their block declarations, which is a
  //     different piece of work (#684). Scoping here keeps CI green on main while making
  //     the rule binding on anything anyone edits — including, when their turn comes, those
  //     15, which cannot be touched without clearing both gates.
  //     Reference pages are scanned too. They are python a reader runs just as much as the
  //     body is, and an external review of the first version of this rule — which read the
  //     body only — found 13 live assert statements across 5 published reference files.
  const assertLines = [];
  if (CHANGED === null || CHANGED.has(slug)) {
    //     Case-insensitively, because the extension and block-count checks accept `.MD` as
    //     markdown and a rule that did not would be silently narrower than its neighbours.
    //     Each read is guarded: an unreadable reference file is a problem with the checkout,
    //     not a finding about the registry, and an uncaught ENOENT here would take down the
    //     validation of all 237 skills.
    const sources = [body];
    for (const f of listSkillFiles(dir)) {
      if (!/\.md$/i.test(f) || f === 'SKILL.md') continue;
      try {
        sources.push(fs.readFileSync(path.join(dir, f), 'utf8'));
      } catch (e) {
        err(slug, `could not read ${f} to check it for bare \`assert\` statements: ${e.message}`);
      }
    }
    for (const md of sources) {
      // Pushed one at a time: `push(...xs)` passes every element as an argument, and a page
      // with ~116k statements — under the 1 MB file cap — overflowed the stack.
      for (const src of pythonRegions(md)) for (const l of bareAssertLines(src)) assertLines.push(l);
    }
  }
  if (assertLines.length) {
    const shown = assertLines.slice(0, 3).map((l) => l.slice(0, 80));
    err(slug, `uses ${assertLines.length} bare \`assert\` statement(s) in runnable python — `
      + `these vanish under \`python -O\`/PYTHONOPTIMIZE=1, so the block would print its `
      + `output and exit 0 having checked nothing. Use an explicit check that runs either `
      + `way: \`if not (cond): raise AssertionError(msg)\`, or an \`ok(cond, what)\` helper `
      + `that counts and reports (see skills/crop-ontology). First: ${shown.join(' | ')}`);
  }

  // 4f-ter. `## Try it` reports how many checks ran, and fails when none did (#682 step 2).
  //
  //     A block whose checks never execute — a loop over an empty response, a branch that
  //     skips the section holding them — prints its output and exits 0, and nothing in that
  //     output says so. `checkCounter` in lib.js looks for both halves: a printed count
  //     (`N checks ran`, `N checks passed`, `N of M checks passed`) and a test of that count
  //     that ends the run non-zero at zero.
  //
  //     A REPORT, NOT A GATE, and it can never make this script exit non-zero. It shipped as a
  //     refusal in the first draft of #734, and two independent audits then reproduced fourteen
  //     defects in the detector by execution — valid pages refused, zero-check runs passed, a
  //     7.6 KB page that stalled validation. Each round of fixes exposed new edge cases, because
  //     "this program exits non-zero when it ran no checks" is a property of running the program,
  //     and a static reading of its text can only approximate it. #682 allows exactly this
  //     ("until then it can warn"), and helper-census set the precedent: a wrong line in a report
  //     costs a reader ten seconds, a wrong refusal costs the merge queue. The verdict is a
  //     floor, and the shapes it misreads are listed in AGENTS.md and held in
  //     scripts/check-count-selftest.js.
  //
  //     What it reports, all in the summary at the end of the run:
  //       - a changed skill whose Try-it python changed (or a new skill) and has no detected
  //         count and zero-guard: named on its own line, labelled advisory. The edit already owes
  //         a re-run, so this is the moment to add the count;
  //       - a changed skill whose Try-it python did not move: named, softer;
  //       - unchanged skills: counted in the queue line;
  //       - no merge base: counted as unjudged.
  if (hasTryIt) {
    const tryNow = rawSection(raw, 'Try it');
    const cc = checkCounter(tryNow);
    if (cc.python) {
      if (cc.reports && cc.guard) {
        checkCountComplies.push(slug);
      } else if (CHANGED === null) {
        checkCountUnknown.push(slug);
      } else if (!CHANGED.has(slug)) {
        checkCountQueue.push(slug);
      } else {
        // The same python checkCounter reads, so an edit to a data heredoc (a TSV fixture, an R
        // script) is not a change to the python.
        const pyOf = (md) => checkPythonRegions(rawSection(md, 'Try it')).join('\n\0\n');
        if (pyOf(raw) !== pyOf(atBase(slug))) {
          checkCountChanged.push({ slug, why: cc.reports
            ? `prints a check count (of ${cc.counter.slice(0, 3).join(', ') || 'a value not named'}) but no test of it was found that exits non-zero at zero`
            : 'no printed check count was found' });
        } else {
          checkCountAdvisory.push(slug);
        }
      }
    }
  }

  // 4g. `## Try it` has to run cold. The section exists so a reader — or a re-audit months
  //     from now — can check the skill without reading the rest of it, and that only works
  //     if the block provisions whatever it invokes.
  //
  //     The failure is invisible to the routine that validates skills, which is why this is
  //     a gate and not advice: it executes EVERY fenced block, in order, in ONE working
  //     directory. An earlier block writes `foo.py`; `## Try it` then shells out to it and
  //     passes — truthfully, in a directory the earlier steps primed. Run the same block in
  //     a fresh directory and it fails, and `verified:` has already counted it as executed.
  if (hasTryIt) {
    // `$(?![\s\S])` is end-of-input. It replaced `\Z`, which JavaScript does not have:
    // `\Z` is an identity escape for a literal capital Z, so this lookahead used to read
    // "stop at the next `## ` heading, or at the next capital Z". A `## Try it` that was
    // the file's last section and contained no capital Z matched nothing at all, and
    // tryBody fell back to '' — the gate then scanned an empty string and passed, while
    // `hasTryIt` (a different extraction) reported the section present. 13 of 32 skills
    // with a `## Try it` were affected and 18 of 40 blocks were never scanned, including
    // every block in the five most recently added skills.
    // The regex this used to be was also fence-blind: a `## ` line inside a fenced block
    // ended the section there, and everything after it went unscanned (#222). rawSection
    // finds both boundaries with the fences blanked out.
    const tryBody = rawSection(raw, 'Try it');
    for (const code of runnableBlocks(tryBody)) {
      // A block that clones a repository provisions that repository's scripts — but only
      // those. This used to be a whole-block exemption: any `git clone` switched the check
      // off, so a block that cloned repo A and then ran a script nothing created passed.
      // Now the block is walked in order, tracking the working directory through each `cd`,
      // and a script is exempt only if it resolves inside a directory this block cloned
      // before invoking it — `omega/code/x.py`, or `cd omega` and then `code/x.py`. A `cd`
      // to an absolute or variable path (`cd "$COLD"`) starts a fresh directory nothing is
      // known to be in, so a clone made there still counts but nothing earlier does.
      //
      // Unpacking an archive provisions the same way: `unzip a.zip -d d` and `tar -xf a.tgz
      // -C d` provision `d`, and without a target directory the archive's stem (`a.zip` ->
      // `a/`), a heuristic for the usual one-top-folder release. So does an installer told
      // where to write (`pip install --target d`, `setup.py --prefix d`, SESCA's `@prefix d`).
      // Provisioning the working directory itself (`git clone url .`, `unzip a.zip -d .`) is
      // an explicit statement and is trusted like any clone. A parent of it (`unzip -d ..`
      // after a `cd`) provisions nothing: every later relative path would sit under it.
      //
      // Only real commands count. Line continuations are joined, and comments and heredoc
      // bodies blanked (offsets kept), before looking for setup steps; scripts are looked
      // for with comments blanked but heredoc bodies kept, since a heredoc can write a
      // script that runs later. `git clone`, `unzip` and `tar` must start a
      // command; an install prefix counts only on an install or `setup.py` command. Quoted
      // text is blanked too before parentheses are paired, so a `(` in a string or a Python
      // comment cannot open a subshell. Without this, `# unzip a.zip -d vendor` or
      // `echo "--prefix lib"` exempted scripts nothing provided.
      //
      // A script reached through a variable is resolved through it. `$PWD` is the working
      // directory; a variable this block assigns earlier expands to what it named — at the
      // assignment when its value is `$PWD`- or variable-based, at the point of use when it
      // is a plain relative path, as the shell does — and `$(mktemp -d)` is a fresh
      // directory. `python "$SCRIPT"` is followed to the script the variable names. These
      // were a blind spot: the path patterns stopped at the `$`, so `"$PWD/x.py"` was never
      // examined and a block running a script nothing created passed. A variable the block
      // never sets resolves to nothing, like an absolute path, and the script must be
      // created in the block.
      const joined = code.replace(/\\\n/g, '  ');
      const shellText = [...joined];
      const bare = [...joined];
      const noComments = [...joined];
      {
        let q = null;
        let heredoc = null;
        let at = 0;
        for (const line of joined.split('\n')) {
          const blankLine = () => { for (let k = at; k < at + line.length; k++) shellText[k] = bare[k] = ' '; };
          if (heredoc) {
            blankLine();
            if ((heredoc.tabs ? line.replace(/^\t+/, '') : line) === heredoc.word) heredoc = null;
          } else {
            for (let j = 0; j < line.length; j++) {
              const c = line[j];
              if (q) {
                if (c === '\\' && q === '"') { bare[at + j] = ' '; j++; bare[at + j] = ' '; continue; }
                if (c === q) { q = null; continue; }
                bare[at + j] = ' ';
                continue;
              }
              if (c === '\\') { j++; continue; }
              if (c === '"' || c === "'") { q = c; continue; }
              if (c === '#' && (j === 0 || /\s/.test(line[j - 1]))) {
                for (let k = at + j; k < at + line.length; k++) shellText[k] = bare[k] = noComments[k] = ' ';
                break;
              }
              const h = line.slice(j).match(/^<<(-?)\s*(["']?)([A-Za-z_]\w*)\2/);
              if (h && line[j + 2] !== '<') heredoc = { word: h[3], tabs: h[1] === '-' };
            }
          }
          at += line.length + 1;
        }
      }
      const shell = shellText.join('');
      const runText = noComments.join('');
      const CMD = String.raw`(?:^|[;&|(!{]|\bthen|\bdo|\belse)[ \t]*`;

      const events = [];
      const unquote = a => a.replace(/^["']|["']$/g, '');
      const words = str => str.trim().split(/\s+/).filter(Boolean).map(unquote);
      for (const m of shell.matchAll(new RegExp(String.raw`${CMD}git\s+clone\b([^\n;&|]*)`, 'gm'))) {
        const args = words(m[1]);
        const u = args.findIndex(a => /:\/\/|^git@/.test(a));
        if (u === -1) continue;
        const dir = args[u + 1] && !args[u + 1].startsWith('-')
          ? args[u + 1]
          : args[u].replace(/\/+$/, '').replace(/\.git$/, '').split(/[/:]/).pop();
        events.push({ at: m.index, clone: dir });
      }
      const stem = a => a.split('/').pop().replace(/\.(zip|tgz|tbz2?|txz|tar(\.\w+)?)$/, '');
      for (const m of shell.matchAll(new RegExp(String.raw`${CMD}unzip\b([^\n;&|]*)`, 'gm'))) {
        const args = words(m[1]);
        const zip = args.find(a => /\.zip$/i.test(a));
        if (!zip) continue;
        const d = args.indexOf('-d');
        events.push({ at: m.index, clone: d !== -1 && args[d + 1] ? args[d + 1] : stem(zip) });
      }
      for (const m of shell.matchAll(new RegExp(String.raw`${CMD}tar\b([^\n;&|]*)`, 'gm'))) {
        const args = words(m[1]);
        // Extract mode is an `x` in the bundled first word (`xzf`, `-xzf`) or in a short
        // option (`-x`), or `--extract`/`--get`. Not any word with an x in it: `-czf a.tgz
        // index` creates, and `-tzf` only lists.
        const extract = /^-?[AcdrtuxfzjJvpkmoOPSWlhZ]+$/.test(args[0] || '') && args[0].includes('x')
          || args.some(a => /^-[A-Za-z]+$/.test(a) && a.includes('x') || a === '--extract' || a === '--get');
        const archive = args.find(a => /\.(tgz|tbz2?|txz|tar(\.\w+)?)$/.test(a));
        if (!extract || !archive) continue;
        const c = args.findIndex(a => a === '-C' || a === '--directory');
        const eq = args.find(a => a.startsWith('--directory='));
        const dir = c !== -1 && args[c + 1] ? args[c + 1] : eq ? eq.slice(12) : stem(archive);
        events.push({ at: m.index, clone: dir });
      }
      for (const m of shell.matchAll(new RegExp(String.raw`${CMD}([^\n;&|]*)`, 'gm'))) {
        if (!/\b(?:install|setup\.py)\b/.test(m[1])) continue;
        for (const t of m[1].matchAll(/(^|\s)(--prefix|--target|--root|@prefix)(?:=|\s+)("[^"\n]*"|'[^'\n]*'|[^\s;&|)]+)/g)) {
          const at = m.index + m[0].length - m[1].length + t.index + t[1].length;
          // The option itself must be outside quotes: `echo "--prefix x"` installs nothing.
          if (bare.slice(at, at + t[2].length).join('') !== t[2]) continue;
          events.push({ at, clone: unquote(t[3]) });
        }
      }
      // A `cd` inside a subshell — `(cd x && make)`, `$(cd x; pwd)` — does not outlive it.
      // Parentheses are paired over the quote-blanked text, and a pair opened at a command
      // position restores the working directory when it closes.
      const parens = [];
      for (let i = 0; i < bare.length; i++) {
        if (bare[i] === '(') {
          parens.push(i === 0 || /[\s;&|$(]/.test(bare[i - 1]) ? i : -1);
          if (parens[parens.length - 1] !== -1) events.push({ at: i, enter: true });
        } else if (bare[i] === ')' && parens.length && parens.pop() !== -1) {
          events.push({ at: i, leave: true });
        }
      }
      for (const m of shell.matchAll(new RegExp(String.raw`${CMD}cd[ \t]+([^\s;&|)]+)`, 'gm'))) {
        events.push({ at: m.index, cd: unquote(m[1]) });
      }
      for (const m of shell.matchAll(new RegExp(String.raw`(?:^|[;&|(]|\bthen|\bdo|\bexport)[ \t]*([A-Za-z_]\w*)=("[^"\n]*"|'[^'\n]*'|\$\([^)\n]*\)|[^\s;&|]*)`, 'gm'))) {
        events.push({ at: m.index, assign: m[1], value: unquote(m[2]) });
      }
      // A local script named as a string arg, or run by an interpreter — including one held
      // in a variable. `PY=./.venv/bin/python; "$PY" code/x.py` is house style, and matched
      // neither pattern while only literal interpreter names were recognised, so those blocks
      // were never checked at all. Either pattern now also takes a variable prefix on the
      // path itself (`"$PWD/x.py"`, `${S}/x.py`, `"$S"/x.py`), and an interpreter given a
      // bare variable (`python "$SCRIPT"`) is followed to what the variable names.
      const VAR = String.raw`"?\$\{?[A-Za-z_]\w*\}?"?`;
      const INTERP = String.raw`(?:python3?|bash|sh|Rscript|${VAR})\s+`;
      for (const m of runText.matchAll(new RegExp(String.raw`["']((?:\$\{?[A-Za-z_]\w*\}?/)?[\w./-]+\.(?:py|sh|R|rb|pl))["']`, 'g'))) {
        events.push({ at: m.index, run: m[1] });
      }
      for (const m of runText.matchAll(new RegExp(String.raw`${INTERP}"?((?:${VAR}/)?[\w./-]+\.(?:py|sh|R))`, 'g'))) {
        events.push({ at: m.index, run: m[1] });
      }
      for (const m of runText.matchAll(new RegExp(String.raw`${INTERP}"?\$\{?([A-Za-z_]\w*)\}?"?(?=[\s;&|)]|$)`, 'gm'))) {
        events.push({ at: m.index, runVar: m[1] });
      }
      events.sort((a, b) => a.at - b.at);

      let fresh = 0;
      let cwd = ['@0'];
      const vars = new Map();   // name -> { dir: [...] } fixed when assigned, or { rel } resolved at use
      const resolve = p => {
        let base = cwd;
        const v = p.match(/^"?\$\{?([A-Za-z_]\w*)\}?"?(?:\/|$)/);
        if (v) {
          const val = v[1] === 'PWD' ? { dir: cwd } : vars.get(v[1]);
          base = val && (val.dir || (val.rel !== undefined ? resolve(val.rel) : null));
          if (!base) return null;
          p = p.slice(v[0].length);
        } else if (/^[/~$]/.test(p)) return null;
        const out = [...base];
        for (const seg of p.split('/')) {
          if (seg === '' || seg === '.') continue;
          if (seg === '..') { if (out.length > 1) out.pop(); else return null; } else out.push(seg);
        }
        return out;
      };
      const above = (a, b) => a.length < b.length && a.every((seg, i) => b[i] === seg);
      const cloned = [];
      const invoked = new Map();   // name as written -> names it may be created under
      const saved = [];
      for (const e of events) {
        if (e.enter) {
          saved.push(cwd);
        } else if (e.leave) {
          if (saved.length) cwd = saved.pop();
        } else if (e.assign !== undefined) {
          const v = e.value;
          vars.set(e.assign, /^\$\(\s*mktemp\s+-d\b/.test(v) ? { dir: [`@${++fresh}`], raw: v }
            : /^[$/~]/.test(v) ? { dir: resolve(v), raw: v }
            : { rel: v, raw: v });
        } else if (e.clone !== undefined) {
          const d = resolve(e.clone);
          if (d && !above(d, cwd)) cloned.push(d.join('/'));
        } else if (e.cd !== undefined) {
          cwd = resolve(e.cd) || [`@${++fresh}`];
        } else {
          let run = e.run;
          if (e.runVar !== undefined) {
            const v = vars.get(e.runVar);
            if (!v || !/\.(?:py|sh|R)$/.test(v.raw)) continue;
            run = `$${e.runVar}`;
          }
          const r = resolve(run);
          const path = r && r.join('/');
          if (path && cloned.some(c => path.startsWith(c + '/'))) continue;
          const name = run.replace(/"/g, '');
          const names = invoked.get(name) || new Set([name.replace(/^\.\//, '')]);
          if (e.runVar !== undefined) names.add(vars.get(e.runVar).raw.replace(/^\.\//, ''));
          // `"$PWD/t.py"` is created as `t.py`: also accept the path relative to where it ran.
          if (r && r.length > cwd.length && cwd.every((seg, i) => r[i] === seg)) {
            names.add(r.slice(cwd.length).join('/'));
          }
          invoked.set(name, names);
        }
      }
      for (const [f, names] of invoked) {
        const base = f.replace(/^\.\//, '');
        // Does this same block create it? open(...,"w"), Path.write_text, a heredoc, cp/mv.
        const creates = [...names].some(n => {
          const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          return new RegExp(
            `(open\\(\\s*["']${esc}["']\\s*,\\s*["'][wax]|` +
            `Path\\(\\s*["']${esc}["']\\s*\\)\\s*\\.write_|` +
            `["']${esc}["']\\s*\\)?\\s*\\.write_text|` +
            `cat\\s*>\\s*["']?(?:\\./)?${esc}|cp\\s+\\S+\\s+["']?(?:\\./)?${esc}|mv\\s+\\S+\\s+["']?(?:\\./)?${esc})`
          ).test(code);
        });
        if (!creates) {
          err(slug, `"## Try it" invokes ${base} but never creates it — the block must run in a fresh directory. Write it inline, or drop the section's self-contained claim and have it fail with a message naming the missing file`);
        }
      }
    }
  }

  // 5. Path safety + file types.
  // Symlinks are enumerated separately: listSkillFiles cannot return them (a Dirent for a
  // link is neither isFile() nor isDirectory()), which left the check below unreachable.
  for (const rel of listSkillSymlinks(dir)) {
    err(slug, `symlink not allowed: ${rel} — a link's blob is its target's path, and this repository is public`);
  }

  const files = listSkillFiles(dir);
  for (const rel of files) {
    if (rel.includes('..') || path.isAbsolute(rel)) { err(slug, `unsafe file path: ${rel}`); continue; }
    const abs = path.join(dir, rel);
    const lst = fs.lstatSync(abs);
    if (lst.isSymbolicLink()) { err(slug, `symlink not allowed: ${rel}`); continue; }
    if (lst.size > MAX_FILE_BYTES) err(slug, `${rel} exceeds ${MAX_FILE_BYTES} bytes`);

    // Skills ship documentation only — clients refuse anything else, so a
    // non-doc file would publish here and fail to install everywhere.
    if (!ALLOWED_EXTENSIONS.includes(path.extname(rel).toLowerCase())) {
      err(slug, `${rel} is not an allowed file type (skills ship documentation only: ${ALLOWED_EXTENSIONS.join(', ')})`);
    }
  }

  // 6. Size / count caps.
  if (files.length > MAX_FILES) err(slug, `${files.length} files exceeds cap of ${MAX_FILES}`);
  const total = files.reduce((n, rel) => n + fs.statSync(path.join(dir, rel)).size, 0);
  if (total > MAX_TOTAL_BYTES) err(slug, `total size ${total} exceeds ${MAX_TOTAL_BYTES} bytes`);
}

// 7. Attribution ⇄ NOTICE. An adapted skill redistributes someone else's work, so
//    its NOTICE stanza is a licence obligation rather than bookkeeping. Checked
//    both ways: a missing stanza publishes uncredited, and a stale one credits a
//    skill that no longer exists or was never adapted. The routine that opens
//    skill PRs cannot write NOTICE — it is outside skills/<slug>/ — so without
//    this check an adapted skill merges green with its attribution missing.
const noticePath = path.join(ROOT, 'NOTICE');
// slug -> the copyright holder(s) NOTICE credits for the source that skill came from, for
// §8. A stanza runs between the rule lines and carries both its `  skills/<slug>` list and
// its credit block's `Copyright (c) <year> <holder>` line, so the two can be read together.
const noticeHolders = new Map();
// Which slugs NOTICE credits at all. §8's holder cross-check is silent on a skill that is
// not in here, because "NOTICE does not credit this skill" is already reported, once, by
// §7 — repeating it as "its stanza names no copyright line" would describe a stanza that
// does not exist.
const noticeListed = new Set();
if (!fs.existsSync(noticePath)) {
  err('NOTICE', 'missing — every adapted skill is credited there');
} else {
  // Line endings normalised first. Every rule below reads this file a line at a time, and a
  // `\r` left at the end of each one voided all of them at once: a NOTICE converted to CRLF
  // lost all eight stanza labels and all nineteen holder credits, because JavaScript's `.` does
  // not match a carriage return. One contributor on Windows was enough.
  const notice = normaliseNotice.lines(fs.readFileSync(noticePath, 'utf8'));

  // Read only the indented `  skills/<slug>` list lines of a stanza. Scanning the
  // whole file would treat any matching substring as a credit, so a URL such as
  // github.com/org/skills/tree/main/foo would invent the slug "tree" and fail the
  // build. Stanza lines carry two columns, hence matchAll per line.
  const isListLine = (line) => /^\s{2,}(?:skills\/[a-z0-9-]+\s*)+$/.test(line);
  const listed = new Set(
    notice.split('\n')
      .filter(isListLine)
      .flatMap((line) => [...line.matchAll(/skills\/([a-z0-9-]+)/g)].map((m) => m[1])),
  );
  for (const slug of listed) noticeListed.add(slug);

  // 7a. The licence a stanza NAMES, paired against the frontmatter of the skills it lists.
  //
  //     Without this, the three-way K-Dense split reads as a classification and is prose.
  //     Moving skills/anndata's slug out of the BSD-3-Clause stanza and into the MIT one
  //     changed nothing any check could see: all three stanzas credit the same holder, so
  //     §8's holder pairing compares K-Dense against K-Dense and agrees either way, and
  //     §8's text check reads only the skill's own LICENSE.txt against its own frontmatter
  //     and never consults NOTICE at all. A reader would have been told MIT by the file
  //     that exists to tell them.
  //
  //     WHAT THIS ESTABLISHES: that the licence a stanza says it redistributes its listed
  //     skills under is one the skill's own `license:` field names. WHAT IT DOES NOT: that
  //     either statement is the upstream's actual licence — nothing inside this repository
  //     can establish that, and §8 says the same of its own pairing. Nor does it pin a
  //     skill to ONE stanza: the test is containment, so a skill declaring
  //     `CC-BY-4.0 AND Apache-2.0` satisfies a stanza naming either conjunct. What it
  //     removes is the silent contradiction, where NOTICE and the frontmatter name
  //     different licences for the same skill.
  //
  //     The label vocabulary is closed and add-only ON PURPOSE. An unreadable label is an
  //     error naming the line, never a skip: a prose spelling this map has not seen would
  //     otherwise read as "no licence declared" and take the stanza's skills out of the
  //     check without saying so.
  const NOTICE_LICENCE_LABEL = new Map([
    ['the MIT License', 'MIT'],
    ['the BSD 2-Clause License', 'BSD-2-Clause'],
    ['the BSD 3-Clause License', 'BSD-3-Clause'],
    ['the Apache License, Version 2.0', 'Apache-2.0'],
    ['CC-BY-4.0', 'CC-BY-4.0'],
    ['CC0-1.0', 'CC0-1.0'],
    ['the ISC License', 'ISC'],
    ['the Unlicense', 'Unlicense'],
  ]);
  // Indented, like isListLine, so this reads the stanza's credit BLOCK and not its prose.
  // The BSD-3-Clause stanza's body says "published under the BSD 3-Clause License by
  // scverse" at column 0; that sentence is about the libraries the skills document, not a
  // grant this repository makes, and must not be read as the stanza's label.
  const stanzaLicenceLabel = (line) => {
    const m = /^[ \t]{2,}Licensed under[ \t]+(.+)$/.exec(line);
    if (!m) return null;
    const raw = m[1].replace(/\s*\(https?:\/\/[^)]*\)\s*$/, '').trim();
    return { raw, id: NOTICE_LICENCE_LABEL.get(raw) };
  };

  // Stanza boundaries are the rule lines this file already uses to separate sources. The
  // preamble above the first rule carries this repository's own copyright and no skill
  // list, so it contributes nothing.
  for (const stanza of notice.split(/^[-=]{5,}[ \t]*$/m)) {
    const lines = stanza.split('\n');
    const inStanza = lines.filter(isListLine)
      .flatMap((line) => [...line.matchAll(/skills\/([a-z0-9-]+)/g)].map((m) => m[1]));
    if (!inStanza.length) continue;
    // An unfilled template names nobody, so it is not a credit. Dropped here as well as in §8,
    // because this is the set §8 checks the shipped notice against and a placeholder on both
    // sides would agree with itself.
    const holders = lines.map(copyrightHolder).filter(Boolean).filter((h) => !isPlaceholderHolder(h));
    for (const slug of inStanza) {
      const set = noticeHolders.get(slug) ?? new Set();
      for (const h of holders) set.add(h);
      noticeHolders.set(slug, set);
    }

    // 7a, per stanza. A stanza that lists skills makes a grant, so it has to name one.
    const labels = lines.map(stanzaLicenceLabel).filter(Boolean);
    if (!labels.length) {
      err('NOTICE', `the stanza listing skills/${inStanza[0]} carries no indented `
                  + '"Licensed under <licence>" line — that line is what pairs the stanza '
                  + "against its skills' license: fields, so without it the stanza's grant "
                  + 'is unchecked prose');
      continue;
    }
    for (const { raw, id } of labels) {
      if (!id) {
        err('NOTICE', `cannot read "Licensed under ${raw.slice(0, 48)}" as a licence — write it `
                    + `as one of: ${[...NOTICE_LICENCE_LABEL.keys()].join('; ')}, or add this `
                    + 'spelling to NOTICE_LICENCE_LABEL in scripts/validate.js. An unrecognised '
                    + "label is refused rather than skipped, so the stanza's skills stay checked");
        continue;
      }
      for (const slug of inStanza) {
        if (unreadable.has(slug) || !slugs.includes(slug)) continue;   // already reported
        const expr = licenceExpr.get(slug) ?? '';
        if (spdxTree(expr) === null) continue;                         // §3b reported it
        // Drawn from the PERMITTED alternatives only. Flattening every identifier in the
        // expression accepted a label that appears nowhere a reader could take the skill:
        // `MIT OR (CC-BY-4.0 AND GPL-3.0-only)` paired with a `CC-BY-4.0` stanza and passed,
        // although the only CC-BY alternative in it carries the GPL conjunct §3b rejects. The
        // stanza would have told a reader CC-BY-4.0 for a grant this repository cannot make.
        if (!permittedAlternativeWith(expr, id)) {
          err('NOTICE', `lists skills/${slug} under the stanza licensed under ${id}, but that `
                      + `skill's frontmatter says license: ${expr} — no alternative in it that `
                      + 'this registry permits names that licence, and a reader who reads '
                      + "NOTICE is told the stanza's licence");
        }
      }
    }
  }

  for (const slug of attributed) {
    if (!listed.has(slug)) {
      err(slug, 'has an attribution: field but no NOTICE entry — adapted skills must be credited in NOTICE');
    }
  }
  for (const slug of listed) {
    if (!slugs.includes(slug)) err('NOTICE', `credits skills/${slug}, which does not exist`);
    else if (!attributed.has(slug) && !unreadable.has(slug)) err('NOTICE', `credits skills/${slug}, which has no attribution: field`);
  }
}

// 8. Attribution ⇄ a licence notice INSIDE the skill. NOTICE above is a repository file,
//    and a repository is not what people install: copying skills/<slug>/ into a skills
//    folder, or fetching that one skill through its manifest, takes the adapted text and
//    leaves the credit behind. MIT and BSD both condition redistribution on the permission
//    notice travelling WITH the copy, so §7 passing says nothing about them (#545). Every
//    adapted skill therefore carries LICENSE.txt holding the upstream licence TEXT and its
//    copyright line — not a pointer to either, which is what §7 already is. The shape is
//    the one citation-checker set when its audit found this.
//
//    Checked against the same permitted alternatives §3b took the skill under, via
//    permittedAlternatives, so the gate and this check cannot disagree about which licence
//    governs. Checked both ways, like §7: a missing file ships uncredited, and a file on a
//    skill with no attribution either marks an adapted skill whose frontmatter forgot to
//    say so, or claims someone else's licence over text we wrote.
//
//    WHAT THE TEXT CHECK ESTABLISHES: that the file carries the operative wording of a
//    licence the frontmatter offers, as CONTIGUOUS SECTIONS — the grant, the conditions and
//    the disclaimer each end to end, not a title line and not a set of phrases found
//    separately. WHAT IT DOES NOT: that the text is byte-identical to the upstream's file,
//    or that the upstream really published under that licence. Both of those are read off
//    the upstream by a person and recorded in NOTICE.
//
//    WHAT THE HOLDER CHECK ESTABLISHES: that EVERY copyright line in the notice names a
//    holder this repository credits for that skill's source in NOTICE. WHAT IT DOES NOT:
//    that either name is the upstream's actual holder. Nothing inside this repository can
//    establish that — NOTICE is itself written here. What the check removes is the gap the
//    audit found, where a complete MIT notice carrying someone else's name passed: the two
//    statements this repository makes about who holds the copyright now have to agree, so
//    a wrong name in one of them is a build failure rather than a silent contradiction.
//
//    Every alternative is judged on its TEXT AND ITS HOLDER TOGETHER, and the one reported is
//    whichever is closest to satisfied. Judging the text first and then the chosen branch's
//    holder made the verdict depend on operand order: on one file `CC0-1.0 OR MIT` passed,
//    because the CC0 alternative is holder-exempt, while `MIT OR CC0-1.0` reported "carries no
//    copyright line" — the same file, the same two grants, two answers.
for (const slug of [...attributed].sort()) {
  const rel = `skills/${slug}/${SKILL_LICENCE_FILE}`;
  const abs = path.join(SKILLS, slug, SKILL_LICENCE_FILE);
  if (!fs.existsSync(abs)) {
    err(slug, `has an attribution: field but no ${SKILL_LICENCE_FILE} — NOTICE is not part of an `
             + 'installed skill, so the upstream licence text has to travel inside the skill');
    continue;
  }
  // A directory, a socket or a dangling link at this path is not a notice. `existsSync` said
  // yes to a directory and the read then aborted the whole run with an uncaught EISDIR, so 229
  // other skills went unchecked because one of them had a folder where its licence should be.
  let st;
  try { st = fs.statSync(abs); } catch (e) {
    err(slug, `${rel} cannot be read (${e.code || e.message}) — it must be a regular file holding `
             + 'the upstream licence text');
    continue;
  }
  if (!st.isFile()) {
    err(slug, `${rel} is not a regular file — it must be a file holding the upstream licence text, `
             + 'not a directory or a link');
    continue;
  }
  // Line endings normalised, because the holder check below reads this file a line at a time and
  // a trailing `\r` made every copyright line in a CRLF notice unreadable.
  const text = normaliseNotice.lines(fs.readFileSync(abs, 'utf8'));
  if (!text.trim()) { err(slug, `${rel} is empty — it must carry the upstream licence text`); continue; }
  const flat = normaliseNotice(text);

  // The licence the file carries must be a licence the frontmatter claims. A notice naming
  // different licences is worse than none: it is a false statement of the terms a reader
  // receives the text under.
  const expr = licenceExpr.get(slug) ?? '';
  const branches = permittedAlternatives(expr);
  if (branches === null) {
    // Two reasons the alternatives are unavailable, and only one of them is already reported.
    if (spdxTree(expr) === null) continue;           // §3b reported the syntax
    err(slug, `license: ${expr} denotes more than ${MAX_ALTERNATIVES} alternatives, so the notice `
             + 'cannot be checked against each of them — write the licence as the alternatives a '
             + 'reader is actually offered');
    continue;
  }
  if (!branches.length) continue;                    // §3b already reported it; nothing true to add

  // Deduped, because these texts repeat the holder line (the NVIDIA notice carries it three
  // times). Apache's APPENDIX adds its own `Copyright [yyyy] [name of copyright owner]`, which is
  // boilerplate showing how to apply the licence and names nobody, so it is not a holder — four
  // of the notices here carry it correctly and it used to read as a holder called
  // "[name of copyright owner]".
  const holders = [...new Set(text.split('\n').map(copyrightHolder).filter(Boolean)
    .filter((h) => !isPlaceholderHolder(h)))];
  const credited = [...(noticeHolders.get(slug) ?? [])];
  const want = new Set(credited.map(holderKey));

  // What is wrong with taking the skill under one alternative: its text gaps and its holder, as
  // one list. Both halves together, because the holder requirement depends on WHICH licences the
  // alternative names — CC0 and the Unlicense waive copyright and carry no holder line — so
  // choosing the alternative on text alone and then demanding a holder of it made the verdict
  // depend on the order the alternatives were written in.
  const faultsFor = (ids) => {
    const faults = [];
    for (const id of ids) {
      const g = licenceTextGaps(id, flat);
      if (g.unknown) {
        faults.push([slug, `${rel} is declared ${id}, which this registry has no operative text on `
                         + 'file for — scripts/licence.js must carry that licence\'s own wording '
                         + 'before a skill can ship under it']);
      } else if (g.wrong.length) {
        faults.push([slug, `${rel} is not the text of ${id} — ${g.wrong[0][1]}. Frontmatter says `
                         + `license: ${expr}`]);
      } else if (g.missing.length) {
        const d = passageDivergence(g.missing[0].text, flat);
        faults.push([slug, `${rel} does not contain the operative text of ${id} — frontmatter says `
                         + `license: ${expr}, so the file must carry that licence's own wording, `
                         + `whole and unbroken (${g.missing.length} of `
                         + `${LICENCE_TEXT[id].requires.length} required passage(s) absent or `
                         + `interrupted; the first follows the licence for ${d.words} of ${d.of} `
                         + `words and then diverges, around "…${d.context}…")`]);
      }
    }
    // MIT's and BSD's condition is "the above copyright notice AND this permission notice", so
    // the holder line is half of what has to travel, and a template without it satisfies neither.
    if (ids.every((id) => NO_COPYRIGHT_HOLDER.has(id))) return faults;
    if (!holders.length) {
      faults.push([slug, `${rel} carries no copyright line — the upstream holder's name is half of `
                       + 'the notice these licences require, and it is why the file has to be the '
                       + "upstream's own. An unfilled `Copyright [yyyy] [name of copyright owner]` "
                       + 'template is not one']);
      return faults;
    }
    if (!noticeListed.has(slug)) return faults;      // §7 reported the missing credit already
    if (!credited.length) {
      faults.push(['NOTICE', `credits skills/${slug} but its stanza names no "Copyright (c) <year> `
                           + `<holder>" line — ${rel} is checked against that name, so without it `
                           + 'nothing says who the holder is supposed to be']);
      return faults;
    }
    // EVERY copyright line, not merely one of them. "Some line somewhere names the right holder"
    // established only that the two sets overlap: the audit put `Acme Corporation` on the notice's
    // own copyright line, appended `Copyright (c) 2025 K-Dense Inc.` as a separate line at the
    // end of the file, and the check passed a notice attributing the work to the wrong party.
    const stray = holders.filter((h) => !want.has(holderKey(h)));
    if (stray.length) {
      faults.push([slug, `${rel} attributes copyright to ${stray.slice(0, 4).map((h) => JSON.stringify(h)).join(', ')}`
                       + `${stray.length > 4 ? ` and ${stray.length - 4} more` : ''}, `
                       + `but NOTICE credits that skill's source to ${credited.map((h) => JSON.stringify(h)).join(', ')} `
                       + '— one of the two is wrong, and a notice naming the wrong holder is not the '
                       + 'notice MIT and BSD require to travel with the copy. Every copyright line in '
                       + 'the notice has to name a credited holder, so add the other holder to '
                       + "NOTICE's stanza if the notice is right"]);
    }
    return faults;
  };

  // The alternative closest to satisfied is the one reported, so the message names real gaps.
  // `MIT OR BSD-2-Clause` and `BSD-2-Clause OR MIT` offer the same two grants, so a notice
  // carrying either satisfies either spelling.
  let best = null;
  for (const ids of branches) {
    const faults = faultsFor(ids);
    if (!faults.length) { best = null; break; }
    if (!best || faults.length < best.length) best = faults;
  }
  for (const [who, msg] of best ?? []) err(who, msg);
}
for (const slug of slugs) {
  if (attributed.has(slug) || unreadable.has(slug)) continue;
  if (fs.existsSync(path.join(SKILLS, slug, SKILL_LICENCE_FILE))) {
    err(slug, `ships ${SKILL_LICENCE_FILE} but has no attribution: field — either the skill is `
             + 'adapted and must say so, or the file claims a licence over text written here');
  }
}

// Repo hygiene, over the whole tracked tree rather than just skills/.
//
// `skills/` already refused symlinks. That rule was right and its scope was wrong: the
// node_modules link sat at the repo root, outside it, for three days.
//
// The symlink half is a proof — a tracked mode of 120000 IS a symlink, and no amount of path
// formatting hides it. The home-path half is a TRIPWIRE, not a proof: it catches the shape
// that has actually leaked here and misses others (no trailing slash, a file:// URL, a tilde,
// backslashes, UTF-16, anything encoded). Read a pass as "the obvious form is absent", never
// as "there is no path in here".
//
// Reads the git index, not the filesystem, so untracked scratch and ignored build output are
// none of its business.
const HYGIENE_ALLOW = 'hygiene-allow';

function repoHygiene() {
  let tracked, top;
  try {
    top = execFileSync('git', ['rev-parse', '--show-toplevel'],
                       { cwd: ROOT, encoding: 'utf8' }).trim();
    // -z, because `ls-files -s` C-quotes any path with non-ASCII, a tab or a newline
    // ("caf\303\251.md"), which then fails to resolve on disk and was silently skipped.
    // One mis-named directory would have exempted every file under it.
    tracked = execFileSync('git', ['ls-files', '-sz'],
                           { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    console.warn(`[hygiene] tracked-tree checks skipped: ${e.code || e.message}`);
    return;
  }
  // `git ls-files` inside an unrelated PARENT repo succeeds and returns nothing, so the loop
  // would pass a leak in silence. Only a real toplevel match means we scanned what we think.
  if (path.resolve(top) !== path.resolve(ROOT)) {
    console.warn(`[hygiene] git toplevel is ${top}, not ${ROOT} — tracked-tree checks skipped`);
    return;
  }

  const HOME_PATH = /(^|[\s"'`(=:<>{|,])\/(?:Users|home)\/[A-Za-z0-9._-]+\//;
  for (const line of tracked.split('\0')) {
    if (!line.trim()) continue;
    const tab = line.indexOf('\t');
    if (tab < 0) continue;
    const mode = line.slice(0, line.indexOf(' '));
    const file = line.slice(tab + 1);
    if (mode === '120000') {
      err('repo', `tracked symlink: ${file} — a link's blob is its target's path, and this history is public`);
      continue;
    }
    if (mode === '160000') continue;                     // gitlink; nothing to read
    const abs = path.join(ROOT, file);
    let st;
    try { st = fs.statSync(abs); } catch { continue; }
    if (!st.isFile() || st.size > MAX_FILE_BYTES) continue;
    const buf = fs.readFileSync(abs);
    if (buf.includes(0)) continue;                       // binary
    const text = buf.toString('utf8');
    if (text.includes(HYGIENE_ALLOW)) continue;          // deliberate, and visible in review
    const m = HOME_PATH.exec(text);
    if (m) {
      err('repo', `tracked file ${file} contains an absolute home path (${m[0].trim().slice(0, 44)}…) — `
                + `elide the username, or add the marker ${HYGIENE_ALLOW} if the path is genuinely `
                + `part of the documentation`);
    }
  }
}
repoHygiene();

if (errors.length) {
  console.error(`✗ validation failed (${errors.length}):`);
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log(`✓ ${slugs.length} skill(s) valid (${attributed.size} adapted, all credited in NOTICE `
            + `and each shipping ${SKILL_LICENCE_FILE})`);

// Not a failure. A tag only one skill uses renders as a filter chip that returns that
// one skill, so vocabulary growth is worth seeing at review time rather than a year on.
const singletons = [...tagUses.entries()].filter(([, n]) => n === 1).map(([t]) => t);
if (singletons.length) {
  console.log(`  ${tagUses.size} unique tags; ${singletons.length} used by a single skill — prefer an existing tag over a new synonym`);
}

// Same reasoning, weaker rule. `covers` is free text by design, so a singleton is often
// correct — one project really is the only source of a given assay. What this catches is
// drift between spellings of the same idea (liver / hepatic / hepatocyte), which nothing
// else would surface until search quietly stopped working.
const coversSingletons = [...coversUses.entries()].filter(([, n]) => n === 1).length;
if (coversUses.size) {
  console.log(`  ${coversUses.size} unique covers terms; ${coversSingletons} used by a single skill — free text by design, but check for spelling drift`);
}

// Not a failure, and that is the point: #388's option (3). The floor above cannot see the
// gap between what a skill declares runnable and what it contains, so nothing in CI would
// ever mention a 10-of-168 declaration. This does, as a queue to work through rather than
// a gate to clear — it changes no PR's fate. A skill declaring fewer blocks than it holds
// is not thereby wrong: most registry fences are narrative fragments that cannot run
// standalone, which is exactly why the judgement cannot be automated and is reported here
// instead. What the numbers answer is "which pages should a human look at first".
if (coverage.length) {
  const unreachable = coverage.filter((c) => c.skipped === 0).length;
  const under = coverage
    .filter((c) => c.declared < c.present)
    .sort((a, b) => a.declared / a.present - b.declared / b.present);
  console.log(`  ${coverage.length} skill(s) declare a numeric verified.executed; `
            + `the ${Math.round(MIN_VERIFIED * 100)}% floor cannot fire on ${unreachable} of them `
            + `(unverified: 0 reads as 100% at any executed count — #388)`);
  if (under.length) {
    console.log(`  ${under.length} declare fewer runnable blocks than the skill contains, widest gaps first:`);
    for (const c of under.slice(0, 8)) {
      console.log(`    ${c.slug}: declares ${c.declared} (${c.ran} executed + ${c.skipped} unverified) of ${c.present} fences`);
    }
    if (under.length > 8) console.log(`    …and ${under.length - 8} more`);
  }
}

// #388's floor, as a queue. These skills declare fewer runnable blocks than their own SKILL.md
// holds and give no verified.uncounted_reason. A PR that edits one must fix it; the rest wait.
if (uncountedQueue.length) {
  console.log(`  ${uncountedQueue.length} unchanged skill(s) under the SKILL.md floor (#388), fixed when next edited: `
            + uncountedQueue.map((q) => `${q.slug} ${q.runnable}/${q.front}`).join(', '));
}
if (uncountedUnknown.length) {
  console.log(`  could not resolve a merge base, so the #388 floor was reported, not enforced, for: ${uncountedUnknown.join(', ')}`);
}

// #682 step 2, as a report. Never an error: see 4f-ter for why. Printed as counts while nearly
// every page is on the queue — a 230-name line is read by nobody — with the pages that comply
// named as the examples to copy, and the pages THIS change touched named one per line.
{
  const judged = checkCountComplies.length + checkCountQueue.length + checkCountAdvisory.length
    + checkCountChanged.length + checkCountUnknown.length;
  if (judged) {
    console.log(`  ${checkCountComplies.length} of ${judged} python "## Try it" blocks report how many checks ran and fail when none did (#682, a report, not a gate)`
              + (checkCountComplies.length ? `: ${checkCountComplies.join(', ')}` : ''));
  }
  for (const { slug, why } of checkCountChanged) {
    console.log(`  advisory (#682): ${slug} changed its Try-it python and ${why} — `
              + 'end the block with `print(f"{len(checks)} checks ran, {len(failed)} failed")` and '
              + '`raise SystemExit(1 if failed or not checks else 0)` (see skills/npcbench) while you re-run it. '
              + 'The detector is a floor: if the block already does this, say so in the PR');
  }
  if (checkCountAdvisory.length) {
    console.log(`  advisory (#682): changed here with Try-it python untouched — add a check count when it is next run: ${checkCountAdvisory.join(', ')}`);
  }
  if (checkCountQueue.length) {
    console.log(`  ${checkCountQueue.length} unchanged skill(s) do not, to be converted as their Try it is next edited`);
  }
  if (checkCountUnknown.length) {
    console.log(`  could not resolve a merge base, so the check-count report (#682) did not judge ${checkCountUnknown.length} skill(s)`);
  }
}
