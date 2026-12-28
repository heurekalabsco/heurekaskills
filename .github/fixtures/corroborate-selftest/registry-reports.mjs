#!/usr/bin/env node
// Build reports over EVERY dataset the registry declares today, for the #717 accept case.
//
//   node .github/fixtures/corroborate-selftest/registry-reports.mjs <outdir> <ours-checkedAt> <theirs-checkedAt>
//
// The join change in #717 must leave today's declarations corroborating exactly as they did, so the
// accept case runs against the real declarations rather than a hand-picked few. Built at test time,
// not committed, so a skill added tomorrow is covered tomorrow.
//
// The jobs are built the way check-datasets.js builds them -- the same frontmatter, the same
// DATASET_URL_RE, the same parseDatasetProbes, one job per (skill, url) -- and each row's request
// is named by the same requestIdentity check-datasets.js uses. Nothing is probed.
//
// Every dead row gets its OWN reason and no status, so the blanket-failure guard sees no two rows on
// one status. That guard is not what this case is about, and with nine hundred dead URLs over a few
// hundred hosts it would otherwise refuse on any shared status.
//
// Writes:
//   registry-ours-dead.json    every job dead
//   registry-theirs-dead.json  every job dead, the other vantage, an hour earlier
//   registry-theirs-ok.json    every job answered, with okRequests for the declared ones
//   registry-stats.json        counts the selftest asserts and prints
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { listSkillDirs, DATASET_URL_RE, parseDatasetProbes, normaliseEol, requestIdentity } from '../../../scripts/lib.js';

const [outdir, oursAt, theirsAt] = process.argv.slice(2);
if (!outdir || !oursAt || !theirsAt) {
  console.error('usage: registry-reports.mjs <outdir> <ours-checkedAt> <theirs-checkedAt>');
  process.exit(2);
}
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const skillsDir = path.join(repo, 'skills');

const jobs = [];
let probeErrors = 0;
for (const slug of listSkillDirs(skillsDir)) {
  let raw;
  try { raw = fs.readFileSync(path.join(skillsDir, slug, 'SKILL.md'), 'utf8'); } catch { continue; }
  const fm = yaml.load(normaliseEol(raw).match(/^---\s*\n([\s\S]*?)\n---/)?.[1] ?? '') ?? {};
  const declared = Array.isArray(fm.datasets) ? fm.datasets : [];
  const urls = declared.filter((d) => typeof d === 'string').map((d) => d.trim()).filter((u) => DATASET_URL_RE.test(u));
  const { probes, errors } = parseDatasetProbes(fm.dataset_probes, declared);
  probeErrors += errors.length;
  for (const url of urls) jobs.push({ slug, url, request: requestIdentity(probes.get(url) ?? null) });
}

const row = (j, i) => ({ slug: j.slug, url: j.url, reason: `unique failure ${i}`, ...(j.request ? { request: j.request } : {}) });
const base = (checkedAt) => ({ checkedAt, skills: new Set(jobs.map((j) => j.slug)).size, datasets: jobs.length,
  inconclusive: [], unprobed: [], recovered: [] });

const write = (name, obj) => fs.writeFileSync(path.join(outdir, name), JSON.stringify(obj));
write('registry-ours-dead.json', { ...base(oursAt), dead: jobs.map(row), okUrls: [], okRequests: [] });
write('registry-theirs-dead.json', { ...base(theirsAt), dead: jobs.map(row), okUrls: [], okRequests: [] });
write('registry-theirs-ok.json', { ...base(theirsAt), dead: [],
  okUrls: jobs.map((j) => j.url),
  okRequests: jobs.filter((j) => j.request).map((j) => ({ url: j.url, request: j.request })) });

const byUrl = new Map();
for (const j of jobs) byUrl.set(j.url, [...(byUrl.get(j.url) || []), j]);
const shared = [...byUrl.values()].filter((js) => js.length > 1);
write('registry-stats.json', {
  declarations: jobs.length,
  distinctUrls: byUrl.size,
  sharedUrls: shared.length,
  // A shared URL asked two different ways is the case #717 is about. None exists today; if one
  // appears, this count says so and the accept case's expectations no longer describe the registry.
  sharedWithMixedRequests: shared.filter((js) => new Set(js.map((j) => j.request)).size > 1).length,
  declaredProbes: jobs.filter((j) => j.request).length,
  probeErrors,
});
