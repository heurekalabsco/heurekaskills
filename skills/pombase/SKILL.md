---
name: pombase
description: Look up fission yeast genes, alleles and allele-level FYPO phenotypes in PomBase (CC BY 4.0, no key) from the sha256-pinned 2026-12-01 monthly release — systematic ids matched case-sensitively ahead of standard names and synonyms, every phenotype kept on the allele and the condition that produced it, and GO rows carrying their relation qualifier, evidence code and assigning group
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, model-organisms, fission-yeast, phenotypes, alleles]
covers: [pombase, fission yeast, schizosaccharomyces pombe, s pombe, yeast genetics, systematic id, SPBC, SPAC, SPCC, cdc2, cdk1, cell cycle, cytokinesis, chromatin, rnai, allele, allele phenotype, fypo, phaf, penetrance, expressivity, temperature sensitive, restrictive temperature, fyeco, deletion viability, go annotation, evidence code, human ortholog, model organism]
papers: [PMID:41518600, PMID:23658422]
access: [open]
datasets: [https://www.pombase.org/data/releases/pombase-2026-12-01/misc/gene_IDs_names.tsv, https://www.pombase.org/data/releases/pombase-2026-12-01/exports/all-allele-details.tsv, https://www.pombase.org/data/releases/pombase-2026-12-01/pombase-2026-12-01.phaf.gz, https://www.pombase.org/data/releases/pombase-2026-12-01/misc/go_style_gaf.tsv, https://www.pombase.org/data/releases/pombase-2026-12-01/ontologies/fypo-simple-pombase.obo, https://www.pombase.org/data/releases/pombase-2026-12-01/ontologies/fyeco.obo, https://www.pombase.org/data/releases/pombase-2026-12-01/ontologies/go-basic.obo, https://www.pombase.org/data/releases/pombase-2026-12-01/pombase-2026-12-01.human-orthologs.txt.gz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: PomBase monthly release pombase-2026-12-01 (eight files, sha256-pinned) and the live v2 JSON API from www.pombase.org / Python 3.14.6 standard library / macOS 27.2.1
  executed: 7
  unverified: 0
---

# PomBase — fission yeast genes, alleles and allele-level phenotypes

PomBase is the model-organism knowledgebase for the fission yeast *Schizosaccharomyces pombe*.
Its curators record every gene, every allele anyone has published, and — the part no aggregator
reproduces — a phenotype against **the allele that produced it and the condition it was observed
under**, not against the gene. A temperature-sensitive point mutant, a deletion and an
overexpression construct of the same gene are three different answers, and PomBase keeps them
apart. This skill reads eight files from the **pombase-2026-12-01** release, pinned by size and
sha256, and joins them on PomBase's systematic ids. The curated data is **CC BY 4.0**,
commercial use included. No account or key.

What PomBase's own files add next to the registry's neighbours:

- **`alliance-genome`** carries a harmonised subset of PomBase: genes, orthologs and a phenotype
  summary. It flattens the allele. Use `alliance-genome` for cross-species comparison; use this
  skill when the question is what a *particular* fission yeast allele does, and when.
- **`mgi`**, **`zfin`** and **`flybase`** are the same kind of skill for mouse, zebrafish and
  fly, each reading its own database's files.
- **`gene-ontology`** serves the GO annotation corpus across species; this skill reads PomBase's
  own GAF export for *S. pombe*, which carries PomBase's curation plus 9,068 rows assigned by
  other groups, each labelled with who assigned it.
- **`ols4`** looks up the ontology terms used here (FYPO phenotypes, FYECO conditions, GO) if
  you need their hierarchy rather than their names, which this skill resolves itself.
- **`biogrid`** and **`uniprot`** cover interactions and protein sequence. PomBase's own
  interaction and modification files are named below but not read here.

## Terms of use

PomBase's terms page (https://www.pombase.org/about/terms-of-use), read in a rendered browser on
2026-12-19 — the site is a single-page app and a plain fetch returns only its shell:

> All data curated by PomBase, including data from Canto community curation, are licensed under
> the Creative Commons Attribution 4.0 International license (CC-BY; see the Creative Commons
> site for a summary and the full license).

The same page carves out data the skill does not touch:

> Datasets hosted in the genome browser and front-page Research Spotlight images are used with
> permission of the generating researchers. Specific copyright and licensing terms may apply;
> consult the relevant publications (listed on the Data Sources page) for details.

Three more surfaces, read the same day, so the single-page app is not the only evidence:

- two of the eight files carry the licence in their own header. `ontologies/go-basic.obo` holds
  `property_value: terms:license http://creativecommons.org/licenses/by/4.0/` and
  `ontologies/fypo-simple-pombase.obo` the same with `https`. The third ontology,
  `ontologies/fyeco.obo`, carries **no licence line**; PomBase's own documentation calls the
  conditions vocabulary "a small ontology maintained in-house by PomBase curators", which puts
  it under the terms page's "all data curated by PomBase" rather than under a separate grant.
- PomBase's datasets page says the monthly releases are also uploaded to Zenodo and links a
  DOI per release. One of those was read from the Zenodo API on 2026-12-19:
  `pombase-2026-06-01`, doi:10.5281/zenodo.20482767, carries `"license": {"id": "cc-by-4.0"}`
  and `"access_right": "open"`. The other deposits were not opened.
- Canto, the community curation tool, is GPL-3.0. That is the software, not the data, and this
  skill redistributes neither.

**PomBase redistributes other groups' GO rows, and they carry their own grant.** Of the 47,411
rows in `misc/go_style_gaf.tsv`, 38,343 are assigned by PomBase and 9,068 are not: GO_Central
5,876, InterPro 1,440, UniProt 1,166, GOC 432, RHEA 74, RNAcentral 52, CACAO 20, CAFA 8
(measured 2026-12-19). PomBase's own statement covers "all data curated by PomBase", which those
rows are not. The Gene Ontology Consortium's citation policy
(https://geneontology.org/docs/go-citation-policy/, read 2026-12-19) grants them directly:

> Gene Ontology Consortium data and data products are licensed under the Creative Commons
> Attribution 4.0 Unported License.

So every row this skill returns is CC BY 4.0 by one statement or the other, and
`go_annotations()` puts `assigned_by` on each row so the right group can be credited. `GOC`,
`RHEA`, `RNAcentral`, `CACAO` and `CAFA` are all contributors to that corpus, which is what
brings them under the same grant; `go-basic.obo` is the Consortium's own ontology and carries
the grant in its header. No other file here holds another group's rows: all 183,176 phenotype
rows carry `PomBase` in `Database name` and `4896` in `Taxon`, and the name, allele and
orthology files are PomBase curation. Nothing here reads the genome-browser tracks or the
Spotlight images that the carve-out names.

When you publish, PomBase asks for the paper and the release date: Carme P, Rutherford K,
Bähler J, Mata J, Wood V. PomBase in 2026: expanding knowledge, modeling connections.
*Genetics* 232:iyag001 (2026), PMID 41518600, and "pombase-2026-12-01".

## Releases are monthly, dated, and kept

PomBase publishes a release at the start of each month into
`https://www.pombase.org/data/releases/pombase-<date>/`. Listed on 2026-12-19: **60 monthly
releases** from `pombase-2022-01-02` to `pombase-2026-12-01`, ten yearly archives `2012/` to
`2021/`, and `latest/`. 56 of the 60 are dated the first of the month and four the second
(`2022-01-02`, `2022-12-02`, `2023-08-02`, `2023-12-02`), so read the date off the directory
name rather than assuming it.

What a release does after it is published was checked by `Last-Modified`, which is the only
evidence the server offers: `pombase-2022-01-02/pombase-2022-01-02.phaf.gz` still answers 200
with `Last-Modified: Wed, 05 Jan 2022 04:11:20 GMT`, and `pombase-2026-11-01.phaf.gz` with
`Sun, 01 Nov 2026 09:17:36 GMT`. Nearly five years on, nothing has rewritten the first of those
files. Two observations are not a retention policy — PomBase publishes none, and a header can
be wrong — so this skill does not rely on the directory being immutable: it checks the size and
the sha256 of every file against the pins on every read, and says which release an answer came
from. The yearly archives were not opened, so nothing here says what is pruned.

To find the current release, list `data/releases/latest/`: the files inside are named with the
release date (`pombase-2026-12-01.phaf.gz`), so one directory listing gives you both the latest
date and the file names. Do not parse the release index for the highest date — the yearly
archives sort between the monthly directories.

**The live JSON API is a different snapshot.** On 2026-12-19
`https://www.pombase.org/api/v2/dataset/latest/data/metadata` reported
`db_creation_datetime: 2026-12-18 19:54` and `date_version: 2026-12-19` — a build from the
previous evening, seventeen days past the release this skill reads. One metadata read says the
two snapshots differ, not how often the API is rebuilt, and nothing here depends on a cadence.
What matters is the difference: counts from the API and counts from a release will not agree, and
a difference between them is a date, not a bug. This skill answers from the release files and
uses the API only for a live existence check. Read `metadata` yourself if you need the build date.

**Two API paths fail open, and a 200 from either proves nothing.** The retired `api/v1/...`
answered **200 with the website's HTML** for all four gene paths tried — `SPBC11B10.09`,
`spbc11b10.09`, `SPBC11B10.9` and `SPAC1805.17c` — and `api/v2/...` did the same under both
dataset values tried other than `latest`, `2026-12-01` and `pombase-2026-12-01`. Measured
2026-12-19 with `SPAC1805.17c`, which is not a PomBase gene at all:

| path | answer |
|---|---|
| `api/v1/dataset/latest/data/gene/SPAC1805.17c` | `200 text/html` |
| `api/v2/dataset/2026-12-01/data/gene/SPAC1805.17c` | `200 text/html` |
| `api/v2/dataset/latest/data/gene/SPAC1805.17c` | `404 text/plain`, body `no page for: SPAC1805.17c` |

A status check alone passes the first two. `api_gene()` therefore fixes the path to
`api/v2/dataset/latest/` — it takes no dataset argument, so neither wrong path is reachable
through it — and requires `application/json` before it reads anything.

**The URL that matters is the one the reply came from, and only one 404 means absence.** A
redirect can land a 200 with a plausible body, or a 404, somewhere else entirely, so `api_gene()`
compares `response.url` with the URL it asked for on the success path *and* on the error path —
the same check the release downloader makes. And `Unknown`, which says this gene does not exist
in fission yeast, is raised only for PomBase's own missing-gene reply: **HTTP 404, `text/plain`,
and the body `no page for: <the id asked for>`**, measured on 2026-12-19 for `SPAC1805.17c`,
`SPBC11B10.9` and `spbc11b10.09`. An HTML 404 page, a 404 from another host, a 404 naming a
different gene and a 503 are all `PombaseError`: a service that is down must not be able to
say that a gene does not exist.

## The data model

**Two identifier systems, and the systematic one is case-sensitive.** Every gene has a
systematic id — `SPBC11B10.09` — and a minority have a short standard name — `cdc2`. In
`misc/gene_IDs_names.tsv` on 2026-12-01 there are 12,689 genes, 4,542 of them with a standard
name and 8,147 without, plus 2,670 synonym entries — 2,587 distinct spellings — of which 613
entries are systematic ids, 599 distinct. The API is case-sensitive on the systematic id:
`SPBC11B10.09` answers 200, `spbc11b10.09` and `Spbc11b10.09` both answer 404, and
`SPBC11B10.9` — the leading zero dropped — is a 404 as well, not a near miss.

Resolving a name is not a lookup, because the vocabularies overlap. `resolve()` tries an exact
systematic id, then an exact standard name, then an exact synonym, and only then one
case-insensitive pass; the counts below are what that order does, measured by running it over
every spelling in the file rather than by counting index entries:

- **133 current standard names are also some other gene's synonym.** `abc1` is the standard name
  of `SPAC9E9.12c` and a synonym of `SPBC2D10.18`. One index over both columns makes 197
  spellings look ambiguous; trying the standard names first and the synonyms only after settles
  133 of them, and no standard name reaches two genes. None of the 133 is shadowed by its own
  gene's synonym — the synonym always belongs to a different gene.
- **The other 64 reach more than one gene for real**, 8 of them retired systematic ids.
  `SPAC1834.12` reaches both `SPAC17D4.01` and `SPAC1834.13`. Those raise `Ambiguous` and name
  both genes rather than returning one. None of the 64 is a current systematic id, so the first
  step never settles one of them quietly.
- **A spelling can be both a current id and another gene's synonym**, twice here:
  `SPNCRNA.2001` is a gene and `SPNCRNA.1710`'s synonym, and `SPNCRNA.814` is a gene and
  `SPSNORNA.50`'s synonym. The current gene wins, and `matched` reads `systematic_id`.
- **Case matters for names too, in exactly one place.** Folding case merges one pair and splits
  nothing: `exo5` is the standard name of `SPBC685.02` while `Exo5` is a synonym of
  `SPAC13F5.06c` (sec10). Matched exactly, each reaches its own gene; `EXO5` matches neither
  exactly and raises `Ambiguous`. That is the only spelling in the file where case decides, and
  it is why the case-insensitive pass runs last and reports itself in `matched`.
- **The case rule differs between current and retired systematic ids**, because a retired id is
  carried as a synonym and the folded pass covers synonyms. `spbc11b10.09` is `Unknown` — a
  current id spelled wrongly stays wrong — but `spac1610.05` reaches `SPAC1002.01` and reports
  `case_insensitive_synonym` with the real spelling `SPAC1610.05`. Of the 599 id-shaped synonyms,
  591 resolve that way lower-cased and 8 raise `Ambiguous`. Read `matched`: it is the difference
  between a current identifier and a case-folded retired one.

**A phenotype belongs to an allele, under a condition.** PomBase's phenotype file is the PHAF, a
20-column table whose header names the columns. One row is one FYPO term observed in one allele,
and the columns that qualify it are what a flattened export loses:

| column | what it holds |
|---|---|
| `Allele name`, `Allele description`, `Allele type` | which mutation: `cdc2-33`, `A177T`, `amino_acid_mutation` |
| `Expression` | how the allele was expressed — `Not assayed or wild type`, `Overexpression`, `Knockdown`, `Null`, `Ectopic`, `Endogenous`, or empty |
| `Condition` | comma-separated FYECO ids: the temperature, medium and treatment the phenotype was seen under |
| `Penetrance` | what fraction of the population showed it |
| `Severity` | how strong it was — PomBase's own name for what used to be called expressivity |
| `Evidence` | the assay, from a 33-value vocabulary (`cell growth assay evidence` on 109,467 of 183,176 rows) |
| `Genotype description` | the genetic background, where one was recorded |

The top-level `pombase-2026-12-01.phaf.gz` is **single-locus haploid** annotations only:
decompressed it is 35,133,389 bytes, and those bytes are identical to the uncompressed
`misc/single_locus_haploid_phenotype_annotations_taxon_4896.phaf`, which is the same length and
the same sha256 (`b330dba18f2288ba…`, both measured 2026-12-19). The gzip is 2,505,641 bytes, so
the two files are not byte-identical as they sit on the server — their contents are. Diploid and
multi-locus phenotypes sit in separate files, named under *Not covered*. So an empty result from
this skill means "no single-locus haploid phenotype", which is a narrower statement than "no
phenotype", and the skill says which one it is making.

Three things in those columns will mislead code written against their names:

- **`Penetrance` is not a number, and its words are percentage bands.** PomBase's submission
  guidance (https://www.pombase.org/documentation/phenotype-data-bulk-upload-format, read
  2026-12-19) says: "Penetrance describes the proportion of a population that shows a cell-level
  phenotype. Use decimals, percents, or 'high' (above 80%), 'medium' (20-80%), or 'low' (less
  than 20%)." The same page says `Severity` was formerly called expressivity and takes `high`
  (strong), `medium` or `low` (weak). What arrives in the file is wider than that: of the 288
  distinct non-empty `Penetrance` spellings, 205 are plain numbers, 4 are words (`high`,
  `medium`, `low`, `complete`) and 79 are percentages that are not values — `>30`, `60-70`,
  `~10`, `<98.2`, `~90-95`. `float()` raises on all 83 of the non-numbers and, worse, a regex
  that strips the prefix turns `>30` into 30. `quantity()` returns a `kind` and leaves `percent`
  as `None` for every form that is not an exact number, so a mean over a column never silently
  mixes a band with a measurement. It is narrower than the upload guidance rather than wider: a
  bare `~` and a trailing `%` both raise, because neither occurs in this release and reading a
  number out of a spelling PomBase has not used would be a guess.
  `Penetrance` is recorded on 9,946 of the 183,176 rows and `Severity` on 16,214, two of which
  carry two comma-joined values in opposite orders (`variable severity,high` and
  `high,variable severity`).
- **An empty cell is a real value.** `Expression` is empty on 142,579 of 183,176 rows and
  `Condition` on 35,118. Empty means PomBase did not record it, not zero and not "standard".
- **The two columns named for strains are not where the background is.** `Parental strain` reads
  `972 h-` on all 183,176 rows and `Strain name (background)` is empty on all 183,176. The
  background, where there is one, is in `Genotype description` — 105,615 rows carry one.

**Alleles have stable ids; the PHAF does not carry them.** `exports/all-allele-details.tsv`
gives each allele a uniquename, `SPBC11B10.09:allele-6`, and that is what the website and the
API use. The PHAF names the allele instead, so the join is on `(gene, allele name)`. That key is
unique across all 16,815 alleles, and it reaches one for all but **4** of the 15,333
`(gene, allele name)` pairs the PHAF uses: `ght7delta`, `clu1delta`, `wtf6delta` and
`apn1delta`, whose genes are absent from the details file in this release. Those 37 rows keep
their place in the result with `allele_id: None` and a stated reason, because dropping them
would silently shrink four genes' phenotype lists.

A name is a weaker key than an id, so the join also checks that the rows it is about to merge
describe the same mutation. Every PHAF row's `Allele type` and `Allele description` must match
the catalog record the id came from, and rows whose allele is not in the catalog must agree with
each other. The rule is exact equality because exact equality is what this release shows: on
2026-12-19 not one of the 183,139 joinable rows differed from the catalog's description by so
much as a space, and not one of the 15,333 `(gene, allele name)` pairs carried two descriptions
or two types. Two rows naming `cdc2-33` with `A177T` and `G146D` are two mutations; without the
check they would land in one group under one allele id.

**GO comes in two files that do not agree.** `misc/go_style_gaf.tsv`, the file this skill reads,
is GAF 2.2: five `!` header lines, 47,411 rows, and a relation on every row — `enables` 17,111,
`is_active_in` 14,479, `involved_in` 11,619, `part_of` 3,485 and `contributes_to` 494, which is
47,188, plus 223 rows that prefix one of those relations with `NOT|`.

The advertised `pombase-2026-12-01.gaf.gz` is PomBase-style: no header lines, 45,647 rows, and
the qualifier column empty on 44,920 of them. The two were compared on 2026-12-19 by downloading
the advertised file and matching rows on gene, GO id, reference, evidence code, aspect and
assigner: the 1,764-row difference is exactly the `ND` annotations — 1,764 of them in the GAF 2.2
file, none in the other, nothing in the other that is not in this one, and 93 genes that appear
only here. The `Try it` block does not re-check that comparison, because the skill does not
download the advertised file; re-run it yourself if you need it.

This skill reads the GAF 2.2 file, because `enables` and `is_active_in` are different claims and
because **a `NOT|` qualifier inverts the annotation**: read the aspect and drop the qualifier and
223 rows say the opposite of what PomBase curated. `go_annotations()` returns `relation` with the
prefix stripped and `negated` as a separate flag, and it checks each term's GO namespace against
the row's aspect column.

**Orthology has three answers, not two.** `pombase-2026-12-01.human-orthologs.txt.gz` has 5,113
rows. 1,482 of them read `NONE`, which means PomBase looked for a human ortholog and found none
— a curated result. The other 7,576 of the release's 12,689 genes are not in the file at all,
which is a different thing: 7,524 of them carry an ncRNA, tRNA or rRNA identifier prefix and no
listed gene does, so the file is about protein-coding genes and the other 52 absences are
unexplained. `human_orthologs()` raises `NotAssessed` for all of them rather than returning an
empty list that would read like a curated NONE. Among the rest, `|` separates alternative
orthologs (1,066 rows, `CDK1|CDK2|CDK3` for cdc2) and `+` joins human genes that match different
regions of one pombe gene (9 rows, `CIAO1(C)+NUBP2(N)`). The pombe side carries a terminus
marker too, on six rows: `SPBC405.01(N)` and `SPCC569.08c(C)` are both orthologs of GART, one
per end.

## Set up the helper

Standard library only. It downloads the eight files into `pombase_2026-12-01/`:

1. It writes each download to a temporary file and checks the HTTP status, the URL it arrived
   at, the `Content-Length` and then the sha256 against the pins.
2. Only then does it move the file into place, with a `.json` sidecar recording the URL,
   release, size and sha256.
3. A cached copy whose sha256 no longer matches is downloaded again rather than trusted.

PomBase publishes no checksums; the pins are the sizes and sha256s measured on 2026-12-19, and
they are what keeps the column order fixed. The helper reads each file once and checks the size
and sha256 of those bytes before parsing them. It then checks that the text is LF-only and
newline-terminated, that the header line is byte-for-byte the pinned one, that every row has the
documented number of fields, and that the systematic-id column holds a systematic id. A
`PombaseError` never means "no data" — and a local-filesystem failure is one too, rather than an
`OSError` a caller would have to tell apart from an empty answer.

Every record the helper hands out is read-only. `tables()` is built once and every other door
reads it, so a record the caller holds would otherwise be the cache's own dict: editing the
`allele_id` or `gene` of a record `alleles()` returned would change what the next `phenotypes()`
call answers about a different question. `gene()` returns a fresh copy, `alleles()` returns
read-only records, and the four tables themselves refuse insertion and deletion.

```bash
cat > pombase.py <<'PYEOF'
"""PomBase monthly release 2026-12-01: pinned files, verified, parsed, joined on systematic ids."""
import gzip, hashlib, http.client, json, os, re, tempfile, types, urllib.error, urllib.request

RELEASE = "2026-12-01"
BASE = "https://www.pombase.org/data/releases/pombase-2026-12-01/"
UA = {"User-Agent": "heurekaskills-pombase/1.0"}
# name: (path under the release, bytes, sha256, fields per row, exact header line, systematic-id
# column) -- measured 2026-12-19. PomBase publishes no checksums, so these pins are checked on
# every read rather than assumed to hold: see fetch() and text(). None for the header means the
# file has none.
FILES = {
    "names": ("misc/gene_IDs_names.tsv", 223808,
              "9844b36b6fc02638841b16a769625a5cbd75478828e87ab028a108f13dcc05ea", 3,
              "gene_systematic_id\tgene_name\tsynonyms", 0),
    "alleles": ("exports/all-allele-details.tsv", 2030512,
                "41bc47ecced97966901835f3ceeb9fe6bc5b89ea4324a5531076d5a28470071b", 7,
                "gene_uniquename\tgene_name\tallele_uniquename\tallele_name\tallele_description"
                "\tallele_type\treferences", 0),
    "phaf": ("pombase-2026-12-01.phaf.gz", 2505641,
             "b615e8b9a0412794be27cf3d6d7314ebe6508262a6b5dcc40c3eb28941efda1f", 20,
             "#Database name\tGene systematic ID\tFYPO ID\tAllele description\tExpression"
             "\tParental strain\tStrain name (background)\tGenotype description\tGene symbol"
             "\tAllele name\tAllele synonym\tAllele type\tEvidence\tCondition\tPenetrance"
             "\tSeverity\tExtension\tReference\tTaxon\tDate", 1),
    "gaf": ("misc/go_style_gaf.tsv", 8546458,
            "88d0ae78b1918529320bc23d3f8511c24b626fae16ff427a2d8eadee21831f4c", 17,
            "!gaf-version: 2.2", 1),
    "fypo": ("ontologies/fypo-simple-pombase.obo", 7226214,
             "7e6e99aa44f6c488fa45d9af9ada3037735955b4bad8adbee1d684e7e54e3a82", None, None, None),
    "fyeco": ("ontologies/fyeco.obo", 184003,
              "7efc7f4d98dbf8532f65e8ef2ebad6c802995bb4803a4a63b3d7932554e09bfd", None, None, None),
    "go": ("ontologies/go-basic.obo", 31870299,
           "5664875d33ea1275a9705db7efcdef924b25217738764dc4f63d04f9302f7edc", None, None, None),
    "orthologs": ("pombase-2026-12-01.human-orthologs.txt.gz", 33054,
                  "bd41f4abfed42686e59a5ad0e569e28589cd485839fae3eac6dd58239cce2518", 2, None, 0),
}
# All 12,689 systematic ids in gene_IDs_names.tsv match this, and nothing spelled in lower case
# can, because the prefix is upper case. Systematic ids are CASE-SENSITIVE.
SYSID = re.compile(r"SP[A-Z0-9]*(?:\.[0-9]+[a-z]?|[0-9]+\.[0-9]+[a-z]?)")
ALLELE_ID = re.compile(r"SP[A-Z0-9.]+[a-z]?:allele-[0-9]+")
# In the human-orthologs file the POMBE id can carry a terminus marker too: six rows read
# SPBC405.01(N), SPCC569.08c(C) and so on, where one human gene matches two pombe genes.
TERMINUS_ID = re.compile(SYSID.pattern + r"(?:\([NC]\))?")
ID_RE = {"orthologs": TERMINUS_ID}
PMID = re.compile(r"PMID:[0-9]+")
EVIDENCE = re.compile(r"[A-Z]{2,3}")
ASPECT = {"C": "cellular_component", "P": "biological_process", "F": "molecular_function"}
# PHAF Penetrance and Severity are free text. These are the only words in either column in the
# 2026-12-01 file; every other Penetrance cell is a percentage, exact or not.
QUALITATIVE = ("high", "medium", "low", "complete", "variable severity")
# The whole body PomBase's API sends for a gene path it has no gene for, before the id.
MISSING_GENE = "no page for: "
DEST = "pombase_2026-12-01"


class PombaseError(Exception):
    """A download, checksum or file-format failure. Never means 'no data'."""


class Unknown(PombaseError):
    """Not a systematic id, standard name or synonym in this release."""


class Ambiguous(PombaseError):
    """A name or old systematic id that reaches more than one current gene."""

    def __init__(self, query, genes):
        super().__init__(f"{query} reaches {len(genes)} genes: {', '.join(genes)}")
        self.genes = tuple(genes)


class NotAssessed(PombaseError):
    """A known gene the orthology file does not list -- a different answer from the curated
    'NONE', which means PomBase looked for a human ortholog and found none."""


def _digest(f):
    sha, n = hashlib.sha256(), 0
    for block in iter(lambda: f.read(1 << 20), b""):
        sha.update(block); n += len(block)
    return n, sha.hexdigest()


def _arrived_at(url, got):
    """Refuse a reply that arrived somewhere other than where it was sent. Called on the success
    path AND the error path of every request: a redirect can carry a plausible 200 from another
    host, and a 404 from another host is not this host saying the thing does not exist."""
    if got != url:
        raise PombaseError(f"{url}: the reply arrived from {got!r}, not the URL requested")


def _sidecar(path, url, n, sha):
    want = {"url": url, "release": RELEASE, "bytes": n, "sha256": sha}
    try:
        with open(path + ".json") as f:
            if json.load(f) == want:
                return
    except (OSError, ValueError):
        pass                                        # missing or unreadable: rewrite it
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", suffix=".json.part")
    with os.fdopen(fd, "w") as f:
        json.dump(want, f, indent=1)
    os.replace(tmp, path + ".json")


def fetch(name, dest=DEST):
    """The local path of a pinned file, downloaded and verified if it is not already here. A
    local-filesystem failure comes back as a PombaseError too: an OSError reaching the caller
    would be one more thing they have to tell apart from 'no data'."""
    try:
        return _fetch(name, dest)
    except OSError as e:
        raise PombaseError(f"{FILES[name][0]}: {e}") from e


def _fetch(name, dest):
    rel, size, sha = FILES[name][:3]
    url, path = BASE + rel, os.path.join(dest, rel.replace("/", "__"))
    os.makedirs(dest, exist_ok=True)
    if os.path.exists(path):
        with open(path, "rb") as f:
            if _digest(f) == (size, sha):           # a bad cached copy is replaced, not trusted
                _sidecar(path, url, size, sha)
                return path
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            try:
                req = urllib.request.Request(url, headers=UA)
                with urllib.request.urlopen(req, timeout=600) as r:
                    length = r.headers.get("Content-Length")
                    if r.status != 200 or length != str(size):   # a 206 or 304 is not the file
                        raise PombaseError(
                            f"{url}: HTTP {r.status}, Content-Length {length}, pinned {size}")
                    _arrived_at(url, r.url)         # check where we ARRIVED, not what we sent
                    got = 0
                    while got <= size:
                        block = r.read(min(1 << 20, size + 1 - got))
                        if not block:
                            break
                        got += len(block); out.write(block)
            except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
                raise PombaseError(f"{url}: {e}") from e
        with open(tmp, "rb") as f:
            n, got_sha = _digest(f)
        if (n, got_sha) != (size, sha):
            raise PombaseError(f"{url}: {n} bytes, sha256 {got_sha}; pinned {size}, {sha}")
        os.replace(tmp, path)
        _sidecar(path, url, n, got_sha)
        return path
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def text(name, dest=DEST):
    """The verified text of a pinned file. The bytes checked are the bytes decoded."""
    rel, size, sha = FILES[name][:3]
    try:
        with open(fetch(name, dest), "rb") as f:
            data = f.read()
    except OSError as e:                            # a local read failure is not 'no data' either
        raise PombaseError(f"{rel}: {e}") from e
    if (len(data), hashlib.sha256(data).hexdigest()) != (size, sha):
        raise PombaseError(f"{rel}: the cached file changed after it was verified")
    if rel.endswith(".gz"):
        try:
            data = gzip.decompress(data)
        except (OSError, EOFError) as e:
            raise PombaseError(f"{rel}: {e}") from e
    try:
        out = data.decode("utf-8")
    except UnicodeDecodeError as e:
        raise PombaseError(f"{rel}: {e}") from e
    if not out.endswith("\n") or "\r" in out:
        raise PombaseError(f"{rel}: not newline-terminated LF text")
    return out


def rows(name, dest=DEST):
    """Rows of a pinned tabular file as field lists, after checking its header line verbatim,
    every row's width, and that the systematic-id column holds one."""
    rel, _, _, ncols, header, idcol = FILES[name]
    idre = ID_RE.get(name, SYSID)
    lines = text(name, dest)[:-1].split("\n")
    start = 0
    while start < len(lines) and lines[start][:1] in ("#", "!"):
        start += 1                                  # names has one such line, the GAF has five
    if header is not None:
        at = 0 if header[:1] in ("#", "!") else start
        seen = lines[at] if at < len(lines) else None   # a file of nothing but comments
        if seen != header:
            raise PombaseError(f"{rel}: line {at + 1} is {seen!r}, pinned {header!r}")
        if at == start:
            start += 1                              # a plain header line is not a comment
    for i, line in enumerate(lines[start:], start + 1):
        fields = line.split("\t")
        if len(fields) != ncols or not idre.fullmatch(fields[idcol]):
            seen = fields[idcol] if idcol < len(fields) else None
            raise PombaseError(f"{rel}:{i}: {len(fields)} fields, column {idcol} holds "
                               f"{seen!r}; expected {ncols} fields and a systematic id")
        yield fields


def obo(name, dest=DEST):
    """{term id: (name, namespace, obsolete)} from an OBO file's [Term] stanzas. `name` is None
    for a term that carries no name line -- two FYPO terms do -- and `namespace` is None for a
    file that sets one default-namespace for every term, as FYPO and FYECO do."""
    out = {}
    for stanza in text(name, dest).split("\n[")[1:]:
        kind, sep, body = stanza.partition("]\n")
        if not sep:
            raise PombaseError(f"{FILES[name][0]}: a stanza header is cut off")
        if kind != "Term":
            continue
        got = {}
        for line in body.split("\n"):
            key, sep, value = line.partition(": ")
            if sep and key in ("id", "name", "namespace", "is_obsolete") and key not in got:
                got[key] = value
        if "id" not in got:
            raise PombaseError(f"{FILES[name][0]}: a [Term] stanza has no id")
        if got["id"] in out:
            raise PombaseError(f"{FILES[name][0]}: {got['id']} appears twice")
        out[got["id"]] = (got.get("name"), got.get("namespace"),
                          got.get("is_obsolete") == "true")
    if not out:
        raise PombaseError(f"{FILES[name][0]}: no [Term] stanzas")
    return out


def _term(terms, termid, source):
    """A term's name, refusing a term that is absent or carries no name: both would otherwise
    reach the caller as a silent None beside a real identifier."""
    got = terms.get(termid)
    if got is None:
        raise PombaseError(f"{termid} is not a term in {source}")
    if got[0] is None:
        raise PombaseError(f"{termid} carries no name in {source}")
    return got[0]


_cache = {}


def _record(**fields):
    """One cache record, handed out read-only. tables() is built once and every door reads it, so
    a record a caller received must not be the cache's own dict: editing an allele's id or gene
    would otherwise change what the NEXT phenotype join or allele listing answers. Every value in
    a record is itself immutable -- a string, None, or a tuple."""
    return types.MappingProxyType(fields)


def tables(dest=DEST):
    """Genes, the name index and alleles, built once from the pinned files and handed out
    read-only, records and indexes alike."""
    if dest in _cache:
        return _cache[dest]
    genes, index = {}, {}
    for sysid, gene_name, synonyms in rows("names", dest):
        if sysid in genes:
            raise PombaseError(f"names: {sysid} appears twice")
        syns = tuple(s for s in synonyms.split(",") if s != "")
        for s in syns:
            if s != s.strip():
                raise PombaseError(f"names: {sysid} has the padded synonym {s!r}")
        genes[sysid] = _record(systematic_id=sysid,
                               name=gene_name if gene_name != "" else None, synonyms=syns)
        keys = ([(gene_name, "standard_name")] if gene_name != "" else [])
        for key, kind in keys + [(s, "synonym") for s in syns]:
            index.setdefault((key, kind), set()).add(sysid)
    alleles, by_gene = {}, {}
    for g, _gname, aid, aname, adesc, atype, refs in rows("alleles", dest):
        if not ALLELE_ID.fullmatch(aid) or not aid.startswith(g + ":allele-"):
            raise PombaseError(f"alleles: {aid!r} is not an allele id of {g}")
        if aid in alleles or (g, aname) in by_gene:
            raise PombaseError(f"alleles: {aid} or ({g}, {aname}) appears twice")
        if aname == "" or atype == "":
            raise PombaseError(f"alleles: {aid} has no name or no type")
        alleles[aid] = by_gene[(g, aname)] = _record(
            allele_id=aid, gene=g, allele_name=aname, allele_type=atype,
            allele_description=adesc,
            references=tuple(r for r in refs.split(",") if r != ""))
    index = {k: frozenset(v) for k, v in index.items()}   # a caller cannot add a gene to a name
    _cache[dest] = tuple(types.MappingProxyType(m)        # nor a name, allele or gene to a table
                         for m in (genes, index, alleles, by_gene))
    return _cache[dest]


def resolve(query, dest=DEST):
    """The systematic id a query reaches, and how. Case-sensitive first -- an exact systematic
    id, then an exact standard name, then an exact synonym -- and only then one case-insensitive
    pass over names and synonyms together. More than one gene at any step raises Ambiguous."""
    if not isinstance(query, str) or query == "" or query.strip() != query:
        raise ValueError(f"not a gene query: {query!r}")
    genes, index, _, _ = tables(dest)
    if query in genes:
        return {"systematic_id": query, "matched": "systematic_id", "spelling": query}
    for kind in ("standard_name", "synonym"):
        hit = index.get((query, kind))
        if hit is not None:
            if len(hit) > 1:
                raise Ambiguous(query, sorted(hit))
            return {"systematic_id": next(iter(hit)), "matched": kind, "spelling": query}
    folded = sorted((key, kind, sorted(ids)) for (key, kind), ids in index.items()
                    if key.lower() == query.lower())
    reached = sorted({g for _, _, ids in folded for g in ids})
    if len(reached) > 1:
        raise Ambiguous(query, reached)
    if folded:
        key, kind, ids = folded[0]
        return {"systematic_id": ids[0], "matched": "case_insensitive_" + kind, "spelling": key}
    raise Unknown(f"{query}: not a systematic id, standard name or synonym in release {RELEASE}")


def gene(query, dest=DEST):
    """The gene record a query reaches."""
    hit = resolve(query, dest)
    return dict(tables(dest)[0][hit["systematic_id"]], matched=hit["matched"],
                matched_spelling=hit["spelling"], requested=query)


def alleles(query, dest=DEST):
    """Every allele PomBase records for the gene, in allele-id order. An empty list means the
    gene exists and has no allele on record."""
    g = gene(query, dest)["systematic_id"]
    al = tables(dest)[2]
    return [al[k] for k in sorted((k for k in al if al[k]["gene"] == g),
                                 key=lambda k: int(k.rsplit("-", 1)[1]))]


def quantity(value):
    """What a PHAF Penetrance or Severity cell holds: nothing, one or more qualitative values,
    an exact percentage, or an inexact one. It never turns a cell that is not a number into one.
    Of the 288 non-empty Penetrance spellings in this release, 205 are plain numbers, 79 are
    inexact percentages like `>30`, `60-70` and `~10`, and 4 are words. The accepted forms are
    those 288 and nothing wider: a bare `~` and a trailing `%` both raise, because neither
    occurs here and reading a number out of a spelling PomBase has not used would be a guess."""
    if value == "":
        return {"raw": value, "kind": "not recorded", "percent": None, "words": ()}
    words = tuple(v for v in value.split(",") if v != "")
    if words and all(w in QUALITATIVE for w in words):
        return {"raw": value, "kind": "qualitative", "percent": None, "words": words}
    if re.fullmatch(r"[0-9]+(\.[0-9]+)?", value):
        return {"raw": value, "kind": "percent", "percent": float(value), "words": ()}
    if re.fullmatch(r"[~<>]?[0-9]+(\.[0-9]+)?(-[0-9]+(\.[0-9]+)?)?", value):
        return {"raw": value, "kind": "inexact percent", "percent": None, "words": ()}
    raise PombaseError(f"penetrance or severity {value!r} is in none of the known forms")


def phenotypes(query, dest=DEST):
    """Every single-locus haploid phenotype row for the gene, each tagged with the allele that
    carries it. An empty list means the gene exists and has no such row -- a real answer."""
    g = gene(query, dest)["systematic_id"]
    by_gene = tables(dest)[3]
    fypo, fyeco = obo("fypo", dest), obo("fyeco", dest)
    out, unresolved = [], {}
    for r in rows("phaf", dest):
        if r[1] != g:
            continue
        if (r[0] != "PomBase" or not PMID.fullmatch(r[17])
                or r[18] != "4896" or r[9] == "" or r[11] == "" or r[12] == ""):
            raise PombaseError(f"phaf: malformed row for {r[1]}: {r[0]!r} {r[9]!r} "
                               f"{r[11]!r} {r[12]!r} {r[17]!r} {r[18]!r}")
        # The FYPO column and the condition column carry no separate shape check, because the
        # term lookup is already stricter than one: every key in fypo.obo is an FYPO id and
        # every key in fyeco.obo is an FYECO id (8,562 and 448, checked), so anything that is
        # not one -- a GO id, a swapped column, free text -- is not a key either and _term
        # refuses it by name. A shape check here could never fire on a file with these pins.
        fypo_name = _term(fypo, r[2], FILES["fypo"][0])
        conditions = tuple(c for c in r[13].split(",") if c != "")
        condition_names = tuple(_term(fyeco, c, FILES["fyeco"][0]) for c in conditions)
        # The join key is (gene, allele name), so two rows that disagree about WHICH MUTATION
        # that allele is would be merged into one allele with one id. The allele type and the
        # allele description both have to agree -- with all-allele-details.tsv where the id came
        # from, and, where no id could be found, with the other rows sharing the name. Exact
        # equality is the rule because it holds exactly in this release: on 2026-12-19 none of
        # the 183,139 joinable rows differs from the catalog's description by so much as a
        # space, and none of the 15,333 (gene, allele name) pairs carries two descriptions or
        # two types.
        rec = by_gene.get((g, r[9]))
        want = ((rec["allele_type"], rec["allele_description"]) if rec is not None
                else unresolved.setdefault(r[9], (r[11], r[3])))
        if want != (r[11], r[3]):
            where = (FILES["alleles"][0] if rec is not None
                     else f"another PHAF row for ({g}, {r[9]})")
            raise PombaseError(
                f"phaf: allele {r[9]} of {g} is a {r[11]} described as {r[3]!r} here and a "
                f"{want[0]} described as {want[1]!r} in {where}")
        out.append({
            "gene": g, "gene_symbol": r[8],
            "allele_id": rec["allele_id"] if rec is not None else None,
            "allele_id_missing": None if rec is not None else
                f"({g}, {r[9]}) is in the PHAF and not in {FILES['alleles'][0]}",
            "allele_name": r[9], "allele_type": r[11], "allele_description": r[3],
            "allele_synonym": r[10] if r[10] != "" else None,
            "expression": r[4] if r[4] != "" else None,
            # Parental strain reads 972 h- on every row of this release and Strain name
            # (background) is empty on every row; the genetic background, where PomBase
            # recorded one, is in Genotype description.
            "parental_strain": r[5] if r[5] != "" else None,
            "strain_background": r[6] if r[6] != "" else None,
            "genotype_description": r[7] if r[7] != "" else None,
            "fypo_id": r[2], "fypo_name": fypo_name, "evidence": r[12],
            "conditions": conditions, "condition_names": condition_names,
            "penetrance": quantity(r[14]), "severity": quantity(r[15]),
            "extension": r[16] if r[16] != "" else None, "reference": r[17], "date": r[19]})
    return out


def phenotypes_by_allele(query, dest=DEST):
    """{allele name: its rows}, in first-seen PHAF order. One gene has many alleles and they do
    not agree: never merge these groups, and never report one allele as if it were the gene."""
    out = {}
    for p in phenotypes(query, dest):
        out.setdefault(p["allele_name"], []).append(p)
    return out


def go_annotations(query, dest=DEST):
    """GO annotations for the gene from PomBase's GAF 2.2 export, with the relation qualifier,
    whether it is negated, the evidence code and who assigned the row. An empty list means the
    gene exists and has no GO annotation."""
    g = gene(query, dest)["systematic_id"]
    terms = obo("go", dest)
    out = []
    for r in rows("gaf", dest):
        if r[1] != g:
            continue
        negated = r[3].startswith("NOT|")
        relation = r[3][4:] if negated else r[3]
        if (r[0] != "PomBase" or not EVIDENCE.fullmatch(r[6])
                or r[8] not in ASPECT or r[12] != "taxon:4896" or relation == "" or r[14] == ""):
            raise PombaseError(f"gaf: malformed row for {g}: {r[3]!r} {r[6]!r} "
                               f"{r[8]!r} {r[12]!r} {r[14]!r}")
        # The GO id column carries no shape check either, for the same reason: all 48,453 keys
        # in go-basic.obo are GO ids, so anything else in this column is not a key.
        go_name = _term(terms, r[4], FILES["go"][0])
        if terms[r[4]][1] != ASPECT[r[8]]:
            raise PombaseError(f"gaf: {r[4]} is in {terms[r[4]][1]}, annotated in aspect {r[8]}")
        out.append({"gene": g, "go_id": r[4], "go_name": go_name, "aspect": r[8],
                    "namespace": ASPECT[r[8]], "relation": relation, "negated": negated,
                    "evidence": r[6], "reference": r[5], "with_from": r[7] if r[7] != "" else None,
                    "assigned_by": r[14], "date": r[13],
                    "extension": r[15] if r[15] != "" else None})
    return out


def human_orthologs(query, dest=DEST):
    """PomBase's curated human orthologs. Three answers, never collapsed into one: a tuple of
    ortholog groups, the curated NONE meaning PomBase looked and found none, or NotAssessed for
    a gene the file does not list."""
    g = gene(query, dest)["systematic_id"]
    for sysid, value in rows("orthologs", dest):
        pombe_terminus = sysid[-2] if sysid.endswith(")") else None
        if (sysid[:-3] if pombe_terminus else sysid) != g:
            continue
        if value == "NONE":
            if pombe_terminus is not None:
                raise PombaseError(f"orthologs: {sysid} is both terminus-marked and NONE")
            return {"gene": g, "orthologs": (), "curated_none": True,
                    "pombe_terminus": None}
        groups = []
        for part in value.split("|"):               # | separates alternative orthologs
            pieces = []
            for piece in part.split("+"):           # + joins genes matching different regions
                m = re.fullmatch(r"([A-Za-z0-9.\-]+)(?:\(([NC])\))?", piece)
                if m is None:
                    raise PombaseError(f"orthologs: cannot read {piece!r} for {g}")
                pieces.append({"symbol": m.group(1), "terminus": m.group(2)})
            groups.append(tuple(pieces))
        return {"gene": g, "orthologs": tuple(groups), "curated_none": False,
                "pombe_terminus": pombe_terminus}
    raise NotAssessed(f"{g} is not listed in {FILES['orthologs'][0]}")


def api_gene(systematic_id):
    """The live JSON API. It is rebuilt DAILY and is ahead of the monthly release files, so
    never mix counts from the two. Two neighbouring paths answer 200 with the website's HTML
    for anything, including a gene that does not exist: the retired /api/v1/..., and /api/v2/
    under any dataset but `latest`. Neither is reachable from here -- the path is fixed -- and
    an application/json body is still required before anything is read.

    Only PomBase's own missing-gene reply becomes Unknown. Any other 404 -- a service failure,
    a captive portal, a path that moved -- is a PombaseError, because 'this gene does not exist'
    is a claim about fission yeast and a generic 404 does not support it."""
    if not SYSID.fullmatch(systematic_id):
        raise ValueError(f"not a systematic id: {systematic_id!r}")
    url = f"https://www.pombase.org/api/v2/dataset/latest/data/gene/{systematic_id}"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
            _arrived_at(url, r.url)                 # where we ARRIVED, not what we sent
            ctype = r.headers.get_content_type()
            if r.status != 200 or ctype != "application/json":
                raise PombaseError(f"{url}: HTTP {r.status}, Content-Type {ctype!r}")
            body = r.read()
    except urllib.error.HTTPError as e:
        _arrived_at(url, e.url)                     # an error is a reply, and it has a URL too
        ctype = e.headers.get_content_type() if e.headers is not None else None
        err = e.read()                              # HTTPError always has a readable body
        # PomBase's own answer for a gene path it has no gene for, measured 2026-12-19:
        # 404, text/plain, body `no page for: <the id asked for>` and nothing else.
        if (e.code, ctype, err) == (404, "text/plain",
                                    f"{MISSING_GENE}{systematic_id}".encode()):
            raise Unknown(f"{systematic_id}: PomBase answers "
                          f"'{MISSING_GENE}{systematic_id}' (HTTP 404)") from e
        raise PombaseError(f"{url}: HTTP {e.code}, Content-Type {ctype!r}, body {err[:120]!r} "
                           f"-- not PomBase's missing-gene reply") from e
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise PombaseError(f"{url}: {e}") from e
    try:
        d = json.loads(body)
    except ValueError as e:
        raise PombaseError(f"{url}: not JSON: {e}") from e
    got = d.get("uniquename") if isinstance(d, dict) else None
    if got != systematic_id:
        raise PombaseError(f"{url}: answered for {got!r}")
    # The API omits a key rather than sending an empty one: a gene with no allele carries no
    # alleles_by_uniquename and an unnamed gene carries no name. Absent is not present-and-zero,
    # so read these with .get and say which it was.
    return d
PYEOF
```

## Get the files

The eight files total 52,619,989 bytes — 50 MiB, most of it `go-basic.obo`. On 2026-12-19 they
downloaded and verified in 147 seconds.

```python
import json
import pombase as p

for name in p.FILES:
    path = p.fetch(name)
    meta = json.load(open(path + ".json"))
    print(f"{name:10} {meta['bytes']:>9} bytes  sha256 {meta['sha256'][:16]}…  {path}")
```

Output, 2026-12-19:

```text
names         223808 bytes  sha256 9844b36b6fc02638…  pombase_2026-12-01/misc__gene_IDs_names.tsv
alleles      2030512 bytes  sha256 41bc47ecced97966…  pombase_2026-12-01/exports__all-allele-details.tsv
phaf         2505641 bytes  sha256 b615e8b9a0412794…  pombase_2026-12-01/pombase-2026-12-01.phaf.gz
gaf          8546458 bytes  sha256 88d0ae78b1918529…  pombase_2026-12-01/misc__go_style_gaf.tsv
fypo         7226214 bytes  sha256 7e6e99aa44f6c488…  pombase_2026-12-01/ontologies__fypo-simple-pombase.obo
fyeco         184003 bytes  sha256 7efc7f4d98dbf853…  pombase_2026-12-01/ontologies__fyeco.obo
go          31870299 bytes  sha256 5664875d33ea1275…  pombase_2026-12-01/ontologies__go-basic.obo
orthologs      33054 bytes  sha256 bd41f4abfed42686…  pombase_2026-12-01/pombase-2026-12-01.human-orthologs.txt.gz
```

## Resolve a name or a systematic id

```python
import pombase as p

for q in ["cdc2", "SPBC11B10.09", "cdk1", "CDC2", "SPAC1610.05",
          "exo5", "Exo5", "EXO5", "SPAC1834.12", "spbc11b10.09"]:
    try:
        g = p.gene(q)
        name = g["name"] if g["name"] is not None else "(unnamed)"
        print(f"{q:14} -> {g['systematic_id']:14} {name:8} ({g['matched']})")
    except p.Ambiguous as e:
        print(f"{q:14} -> Ambiguous: {', '.join(e.genes)}")
    except p.PombaseError as e:
        print(f"{q:14} -> {type(e).__name__}")
```

Output, 2026-12-19:

```text
cdc2           -> SPBC11B10.09   cdc2     (standard_name)
SPBC11B10.09   -> SPBC11B10.09   cdc2     (systematic_id)
cdk1           -> SPBC11B10.09   cdc2     (synonym)
CDC2           -> SPBC11B10.09   cdc2     (case_insensitive_standard_name)
SPAC1610.05    -> SPAC1002.01    mrx11    (synonym)
exo5           -> SPBC685.02     exo5     (standard_name)
Exo5           -> SPAC13F5.06c   sec10    (synonym)
EXO5           -> Ambiguous: SPAC13F5.06c, SPBC685.02
SPAC1834.12    -> Ambiguous: SPAC17D4.01, SPAC1834.13
spbc11b10.09   -> Unknown
```

Keep `matched` in your output. It says whether the answer came from a systematic id, a current
standard name, a synonym, or a case-folded match, and a reader can then see which joins went
through PomBase's synonym list rather than its current nomenclature.

## Alleles and allele-level phenotypes

One gene, many alleles, and they disagree. Report the allele, never the gene alone.

```python
from collections import Counter
import pombase as p

al = p.alleles("cdc2")
print(len(al), "alleles on record for cdc2:", dict(Counter(a["allele_type"] for a in al)))

by_allele = p.phenotypes_by_allele("cdc2")
print(len(p.phenotypes("cdc2")), "phenotype rows over", len(by_allele), "alleles")

for name in ["cdc2delta", "cdc2-33", "cdc2-1w"]:
    rows = by_allele[name]
    head = rows[0]
    print(f"\n{head['allele_id']}  {name}  {head['allele_type']}  {head['allele_description']}"
          f"  ({len(rows)} rows, {len({r['fypo_id'] for r in rows})} FYPO terms)")
    for r in sorted(rows, key=lambda r: (r["fypo_id"], r["reference"]))[:3]:
        # Read the kind, not the truthiness: "not recorded" is a different answer from a value
        # that happens to be falsy, and only `kind` tells the two apart.
        pen = r["penetrance"]["raw"] if r["penetrance"]["kind"] != "not recorded" else "-"
        sev = r["severity"]["raw"] if r["severity"]["kind"] != "not recorded" else "-"
        print(f"   {r['fypo_id']}  {r['fypo_name'][:46]:46}  {r['evidence'][:26]:26}"
              f"  pen={pen:6} sev={sev:6}  {r['reference']}")
        if r["conditions"]:
            print(f"       under {', '.join(r['condition_names'])}")
```

Output, 2026-12-19:

```text
83 alleles on record for cdc2: {'deletion': 1, 'amino_acid_mutation': 64, 'nucleotide_mutation': 1, 'unknown': 9, 'partial_amino_acid_deletion': 1, 'wild_type': 1, 'fusion_or_chimera': 5, 'partial_nucleotide_deletion': 1}
415 phenotype rows over 72 alleles

SPBC11B10.09:allele-1  cdc2delta  deletion  deletion  (11 rows, 8 FYPO terms)
   FYPO:0000059  abnormal mitotic cell cycle                     microscopy evidence         pen=-      sev=-       PMID:23697806
       under standard temperature, YES
   FYPO:0000314  inviable after spore germination with elongate  microscopy evidence         pen=high   sev=-       PMID:23697806
       under standard temperature, YES
   FYPO:0000502  abnormally arrested mitotic cell cycle progres  microscopy evidence         pen=-      sev=-       PMID:3796591

SPBC11B10.09:allele-6  cdc2-33  amino_acid_mutation  A177T  (53 rows, 35 FYPO terms)
   FYPO:0000082  decreased cell population growth at high tempe  cell growth assay evidence  pen=-      sev=-       PMID:16453733
       under high temperature, restrictive temperature
   FYPO:0000097  sensitive to caffeine during vegetative growth  cell growth assay evidence  pen=-      sev=-       PMID:10036242
       under high temperature
   FYPO:0000333  mitotic G1/S phase transition delay             Flow cytometry data         pen=-      sev=-       PMID:10921876
       under high temperature

SPBC11B10.09:allele-10  cdc2-1w  amino_acid_mutation  G146D  (23 rows, 12 FYPO terms)
   FYPO:0000085  sensitive to camptothecin                       cell growth assay evidence  pen=-      sev=-       PMID:26131711
   FYPO:0000775  abnormal protein phosphorylation during vegeta  gel electrophoresis eviden  pen=-      sev=-       PMID:26131711
   FYPO:0000776  normal protein phosphorylation during vegetati  gel electrophoresis eviden  pen=high   sev=-       PMID:1703321
       under standard temperature, glucose MM
```

Three alleles, three different answers, and the conditions are part of each. `cdc2delta` is an
inviable vegetative cell population (FYPO:0002061). All three of `cdc2-33`'s G2/M-arrest rows
(FYPO:0000400) carry FYECO:0000229, restrictive temperature — the arrest is the conditional
phenotype of a temperature-sensitive allele, not a property of cdc2. And the one row in the
whole file that puts a cdc2 allele through the G1/S transition at a small cell size
(FYPO:0006909) belongs to `cdc2-1w` and to no other allele, observed at high temperature in
glucose minimal medium. Reducing those to "cdc2 phenotypes" loses all three findings.

Note also that FYPO carries *normal* terms. `cdc2-1w` has FYPO:0000776, normal protein
phosphorylation during vegetative growth, which records that somebody looked and found nothing
wrong. Read the term name, not just the id: a normal term among the abnormal ones is evidence,
not noise.

To summarise what a gene does: group by allele, keep the deletion apart from the point mutants,
read `Expression` before trusting an overexpression result, and carry the conditions into the
answer. A conditional phenotype stated without its condition is a different claim.

## GO annotations and who assigned them

```python
from collections import Counter
import pombase as p

go = p.go_annotations("cdc2")
print(len(go), "GO rows,", len({r["go_id"] for r in go}), "distinct terms")
print("evidence:", dict(Counter(r["evidence"] for r in go).most_common()))
print("relations:", dict(Counter(r["relation"] for r in go)))
print("assigned_by:", dict(Counter(r["assigned_by"] for r in go)))
for r in go:
    if r["negated"]:
        print(f"NOT {r['relation']} {r['go_id']} {r['go_name']}"
              f" ({r['evidence']}, {r['reference']}, assigned by {r['assigned_by']})")

# Read the phenotypes BEFORE saying anything about them: an absence you have not established is
# not an absence, and the read can fail.
tfb5, tfb5_ph, tfb5_al = p.go_annotations("tfb5"), p.phenotypes("tfb5"), p.alleles("tfb5")
print(f"\ntfb5 has {len(tfb5)} GO rows and {len(tfb5_ph)} phenotype rows in the PHAF:")
for r in tfb5:
    print(f"   {r['go_id']}  {r['aspect']}  {r['relation']:12} {r['go_name'][:40]:40}"
          f"  {r['evidence']:4} {r['assigned_by']}")
print("phenotypes:", tfb5_ph, "| alleles:", tfb5_al)
```

Output, 2026-12-19:

```text
384 GO rows, 61 distinct terms
evidence: {'EXP': 279, 'IDA': 53, 'IMP': 38, 'IPI': 10, 'IGI': 4}
relations: {'is_active_in': 36, 'part_of': 2, 'involved_in': 49, 'enables': 297}
assigned_by: {'PomBase': 384}
NOT involved_in GO:0051292 nuclear pore complex assembly (EXP, PMID:35354597, assigned by PomBase)

tfb5 has 7 GO rows and 0 phenotype rows in the PHAF:
   GO:0005829  C  is_active_in cytosol                                   HDA  PomBase
   GO:0005634  C  is_active_in nucleus                                   HDA  PomBase
   GO:0000439  C  part_of      transcription factor TFIIH core complex   IBA  GO_Central
   GO:0005675  C  part_of      transcription factor TFIIH holo complex   IBA  GO_Central
   GO:0006294  P  involved_in  nucleotide-excision repair, preincision   IBA  GO_Central
   GO:0006367  P  involved_in  transcription initiation at RNA polymera  EXP  PomBase
   GO:0016251  F  enables      RNA polymerase II general transcription   EXP  PomBase
phenotypes: [] | alleles: []
```

Three things to carry into any summary. `negated` is the `NOT|` qualifier and it inverts the
row — cdc2 is annotated as **not** involved in nuclear pore complex assembly. `relation`
distinguishes `enables` from `is_active_in` and `part_of`, which the advertised PomBase-style
GAF cannot. `assigned_by` says whose annotation it is: tfb5's three `IBA` rows come from
GO_Central's phylogenetic inference, not from fission yeast experiments, and they carry the Gene
Ontology Consortium's licence rather than PomBase's. Print `assigned_by` on every row you show,
the negated ones included — it is the licence basis for the 9,068 rows PomBase did not curate,
and a row shown without it cannot be credited.

tfb5 is also a worked example of a real negative. It is a gene, it has GO annotations, and it
has no phenotype annotation and no allele on record. `phenotypes()` returns `[]` and `alleles()`
returns `[]`; an unknown gene raises `Unknown` and a failed download raises `PombaseError`. The
three cases never look alike — which is why the example above reads the phenotypes before it
prints how many there are. An absence printed ahead of the read is a claim no read has backed:
if the PHAF fails, the line is already on the screen. Of the 12,689 genes in this release, 7,481
have no single-locus haploid phenotype row, so an empty list is the common answer rather than a
suspicious one.

## Human orthologs, and the live API

```python
import pombase as p

for q in ["cdc2", "tfb5", "SPAC1002.01", "SPBC405.01", "SPAC13D1.01c"]:
    try:
        o = p.human_orthologs(q)
        if o["curated_none"]:
            print(f"{q:14} -> curated NONE: PomBase found no human ortholog")
        else:
            groups = " | ".join("+".join(
                x["symbol"] + (f"({x['terminus']})" if x["terminus"] else "") for x in grp)
                for grp in o["orthologs"])
            end = f" (pombe {o['pombe_terminus']} terminus)" if o["pombe_terminus"] else ""
            print(f"{q:14} -> {groups}{end}")
    except p.NotAssessed as e:
        print(f"{q:14} -> NotAssessed: {e}")

d = p.api_gene("SPBC11B10.09")
mine = [k for k, v in d["alleles_by_uniquename"].items() if v["gene_uniquename"] == "SPBC11B10.09"]
# An entry's id and the gene it declares are two claims. Check they agree rather than trusting
# either alone: an id prefixed with another gene would be a foreign allele claiming to be cdc2's.
foreign = [k for k in mine if not k.startswith("SPBC11B10.09:allele-")]
print(f"\napi: {d['uniquename']} {d['name']} — {d['product']}")
print(f"api: deletion_viability={d['deletion_viability']},"
      f" {len(mine)} cdc2 alleles of {len(d['alleles_by_uniquename'])} in the payload,"
      f" {len(foreign)} of them carrying another gene's id")
try:
    p.api_gene("SPAC1805.17c")
except p.Unknown as e:
    print("api:", e)
```

Output, 2026-12-19:

```text
cdc2           -> CDK1 | CDK2 | CDK3
tfb5           -> GTF2H5
SPAC1002.01    -> curated NONE: PomBase found no human ortholog
SPBC405.01     -> GART (pombe N terminus)
SPAC13D1.01c   -> NotAssessed: SPAC13D1.01c is not listed in pombase-2026-12-01.human-orthologs.txt.gz

api: SPBC11B10.09 cdc2 — cyclin-dependent protein kinase Cdk1/Cdc2
api: deletion_viability=inviable, 83 cdc2 alleles of 265 in the payload, 0 of them carrying another gene's id
api: SPAC1805.17c: PomBase answers 'no page for: SPAC1805.17c' (HTTP 404)
```

The reverse direction is a scan of the same file: GART reaches `SPBC405.01` and `SPCC569.08c`,
one per terminus, so a human gene can map to several fission yeast genes as well as the other
way round.

The API call is the only live request this skill makes, and it is for existence and for the
current build's view of a gene — the product name, `deletion_viability`, the ortholog and
interaction payloads. Its `alleles_by_uniquename` holds every allele named anywhere in the gene's
annotations, including alleles of *other* genes that appear in multi-locus genotypes: 265 entries
for cdc2, of which 83 are cdc2's. Filter on `gene_uniquename`, and check that each entry's id is
prefixed with the gene it declares — the id and the declaration are two claims, and one of them
being right does not make the other right. All 83 agreed on 2026-12-19, and no entry outside the
83 carried a `SPBC11B10.09:` id.

Read the payload with `.get`: on the three genes checked here the API omits a key rather than
sending an empty one — cdc2 has `alleles_by_uniquename` and 83 alleles, tfb5 (SPBC32F12.15) has
no `alleles_by_uniquename` at all and no `*_phenotype` key under `cv_annotations`, and the
unnamed `SPAC1002.20` has no `name`. Three genes are not a documented contract, so treat an
absent key as "PomBase did not say", not as zero, and never the other way round.

## Not covered

Every size and row count below was measured on 2026-12-19 from the release directory; the
`Try it` block does not re-check them, because the skill never downloads these files.

- **Multi-locus and diploid phenotypes.** `misc/single_locus_diploid_phenotype_annotations.tsv`
  and `misc/dominant_diploid_annotations.tsv` hold them; the PHAF read here is single-locus
  haploid only. A double mutant describes the combination, not either gene.
- **Interactions and modifications.** `pombase-2026-12-01.interactions.tsv.gz` (59,078 bytes,
  6,744 rows plus a header) and `pombase-2026-12-01.modifications.gz` (471,263 bytes, 77,214
  rows plus a header). Use `biogrid` for interactions across species.
- **The ECO-coded PHAF.** `pombase-2026-12-01.eco.phaf.gz` (2,400,065 bytes) is the same 183,176
  rows with ECO ids in the `Evidence` column instead of PomBase's evidence names.
- **Budding yeast and *S. japonicus* orthologs.**
  `pombase-2026-12-01.cerevisiae-orthologs.txt.gz` (31,069 bytes) and
  `pombase-2026-12-01.japonicus-orthologs.txt.gz` (26,987 bytes), both 5,113 rows, same format
  as the human file.
- **Sequence and coordinates.** The `fasta/` and `gff/` directories, and the per-chromosome
  coordinate tables in `misc/`.
- **The bulk database.** `pombase-2026-12-01.chado_dump.gz` is 91,116,795 bytes,
  `api_maps.sqlite3.zst` is 160,100,330 and `pombase-web-2026-12-01-prod.docker_image.xz` is
  1,774,974,204. None of them is needed to answer a question about a gene; do not download them
  for one.
- **Genome-browser tracks and Research Spotlight images**, which the terms page excludes from
  CC BY. Nothing here reads them.

## Try it

Self-contained: it makes its own directory, writes the helper, downloads the eight pinned files
(50 MiB), checks the pombase-2026-12-01 release and the live v2 API, then feeds every guard a
stubbed bad download, bad file, bad row or bad reply so a broken guard fails here rather than in
a result.

The file-derived values below are of the pombase-2026-12-01 release, and the suite refuses any
file whose sha256 is not the pinned one, so a value that moves means a different file rather than
a drifting number. These are the checks:

- 12,689 genes, 4,542 of them with a standard name; 16,815 alleles; 183,176 phenotype rows over
  5,208 genes; 47,411 GAF rows over 5,326 genes; 5,113 orthology rows; the eight pins total
  52,619,989 bytes;
- 8,562 FYPO, 448 FYECO and 48,453 GO terms, two FYPO terms carrying no name;
- `cdc2` is SPBC11B10.09, `Exo5` is sec10 and `exo5` is not, `EXO5` and `SPAC1834.12` are
  refused as ambiguous, a lower-case current systematic id is Unknown rather than corrected, and
  a lower-case retired one resolves as `case_insensitive_synonym`;
- all 83 cdc2 allele records match `all-allele-details.tsv` field for field, allele-1 to
  allele-83; 415 phenotype rows over 72 of those alleles; every one of the 72 groups carries its
  catalog id on every row, and all 72 row counts are pinned — cdc2delta is allele-1 with 11,
  cdc2-33 is allele-6 (A177T) with 53, cdc2-1w is allele-10 (G146D) with 23 and cdc2-3w is
  allele-12 with 48;
- FYPO:0000400 belongs to cdc2-33 and not to cdc2-1w, all three of its rows carry FYECO:0000229,
  and 19 cdc2-33 rows in total were observed at that condition; FYPO:0006909 belongs to cdc2-1w
  and to no other allele;
- editing a record or a table a call returned changes nothing the next call answers;
- 197 spellings reach two genes over the two name columns pooled: the resolver settles 133 on a
  standard name and refuses 64, 8 of them retired ids and none a current one; no standard name
  reaches two genes;
- the PHAF column facts: `Expression` empty on 142,579 rows and `Condition` on 35,118,
  `Penetrance` on 9,946 and `Severity` on 16,214, `Genotype description` on 105,615,
  `Parental strain` reading `972 h-` and `Strain name (background)` empty on all 183,176 rows, a
  33-value `Evidence` vocabulary, and the 289 distinct `Penetrance` cells sorted into the four
  kinds `quantity()` names — 205 exact, 79 inexact, 4 words and one not recorded;
- the licence basis: all 183,176 PHAF rows are PomBase curation on taxon 4896, and `go-basic.obo`
  and `fypo-simple-pombase.obo` carry CC BY 4.0 in their own headers while `fyeco.obo` carries
  no licence line;
- cdc2 has 384 GO rows over 61 terms, exactly one of them negated (NOT involved_in GO:0051292);
- every GAF assigner, not just the total: PomBase 38,343, GO_Central 5,876, InterPro 1,440,
  UniProt 1,166, GOC 432, RHEA 74, RNAcentral 52, CACAO 20, CAFA 8, which is the 9,068 rows
  PomBase did not curate; 223 rows negated and 1,764 carrying `ND`;
- 37 PHAF rows name an allele that `all-allele-details.tsv` does not list;
- tfb5 (SPBC32F12.15) is a real gene with 7 GO rows, no allele and no phenotype row, and the
  live API agrees that it has no phenotype annotation of any kind.

The API checks are **observed values on a build that moves** and will change: cdc2's
`deletion_viability` of `inviable` and the shape of its payload are the claims, not a count. The
API assertions that do not move are that `api/v1`, and `api/v2` under a dated dataset, both
answer `200 text/html` for a gene that does not exist, while `api/v2/dataset/latest` answers
`404 text/plain` with the body `no page for: <id>` — and that only that reply becomes `Unknown`,
while an HTML 404, a 404 from another host, a 404 naming another gene, a 410 and a 503 are all
`PombaseError`.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > pombase.py <<'PYEOF'
"""PomBase monthly release 2026-12-01: pinned files, verified, parsed, joined on systematic ids."""
import gzip, hashlib, http.client, json, os, re, tempfile, types, urllib.error, urllib.request

RELEASE = "2026-12-01"
BASE = "https://www.pombase.org/data/releases/pombase-2026-12-01/"
UA = {"User-Agent": "heurekaskills-pombase/1.0"}
# name: (path under the release, bytes, sha256, fields per row, exact header line, systematic-id
# column) -- measured 2026-12-19. PomBase publishes no checksums, so these pins are checked on
# every read rather than assumed to hold: see fetch() and text(). None for the header means the
# file has none.
FILES = {
    "names": ("misc/gene_IDs_names.tsv", 223808,
              "9844b36b6fc02638841b16a769625a5cbd75478828e87ab028a108f13dcc05ea", 3,
              "gene_systematic_id\tgene_name\tsynonyms", 0),
    "alleles": ("exports/all-allele-details.tsv", 2030512,
                "41bc47ecced97966901835f3ceeb9fe6bc5b89ea4324a5531076d5a28470071b", 7,
                "gene_uniquename\tgene_name\tallele_uniquename\tallele_name\tallele_description"
                "\tallele_type\treferences", 0),
    "phaf": ("pombase-2026-12-01.phaf.gz", 2505641,
             "b615e8b9a0412794be27cf3d6d7314ebe6508262a6b5dcc40c3eb28941efda1f", 20,
             "#Database name\tGene systematic ID\tFYPO ID\tAllele description\tExpression"
             "\tParental strain\tStrain name (background)\tGenotype description\tGene symbol"
             "\tAllele name\tAllele synonym\tAllele type\tEvidence\tCondition\tPenetrance"
             "\tSeverity\tExtension\tReference\tTaxon\tDate", 1),
    "gaf": ("misc/go_style_gaf.tsv", 8546458,
            "88d0ae78b1918529320bc23d3f8511c24b626fae16ff427a2d8eadee21831f4c", 17,
            "!gaf-version: 2.2", 1),
    "fypo": ("ontologies/fypo-simple-pombase.obo", 7226214,
             "7e6e99aa44f6c488fa45d9af9ada3037735955b4bad8adbee1d684e7e54e3a82", None, None, None),
    "fyeco": ("ontologies/fyeco.obo", 184003,
              "7efc7f4d98dbf8532f65e8ef2ebad6c802995bb4803a4a63b3d7932554e09bfd", None, None, None),
    "go": ("ontologies/go-basic.obo", 31870299,
           "5664875d33ea1275a9705db7efcdef924b25217738764dc4f63d04f9302f7edc", None, None, None),
    "orthologs": ("pombase-2026-12-01.human-orthologs.txt.gz", 33054,
                  "bd41f4abfed42686e59a5ad0e569e28589cd485839fae3eac6dd58239cce2518", 2, None, 0),
}
# All 12,689 systematic ids in gene_IDs_names.tsv match this, and nothing spelled in lower case
# can, because the prefix is upper case. Systematic ids are CASE-SENSITIVE.
SYSID = re.compile(r"SP[A-Z0-9]*(?:\.[0-9]+[a-z]?|[0-9]+\.[0-9]+[a-z]?)")
ALLELE_ID = re.compile(r"SP[A-Z0-9.]+[a-z]?:allele-[0-9]+")
# In the human-orthologs file the POMBE id can carry a terminus marker too: six rows read
# SPBC405.01(N), SPCC569.08c(C) and so on, where one human gene matches two pombe genes.
TERMINUS_ID = re.compile(SYSID.pattern + r"(?:\([NC]\))?")
ID_RE = {"orthologs": TERMINUS_ID}
PMID = re.compile(r"PMID:[0-9]+")
EVIDENCE = re.compile(r"[A-Z]{2,3}")
ASPECT = {"C": "cellular_component", "P": "biological_process", "F": "molecular_function"}
# PHAF Penetrance and Severity are free text. These are the only words in either column in the
# 2026-12-01 file; every other Penetrance cell is a percentage, exact or not.
QUALITATIVE = ("high", "medium", "low", "complete", "variable severity")
# The whole body PomBase's API sends for a gene path it has no gene for, before the id.
MISSING_GENE = "no page for: "
DEST = "pombase_2026-12-01"


class PombaseError(Exception):
    """A download, checksum or file-format failure. Never means 'no data'."""


class Unknown(PombaseError):
    """Not a systematic id, standard name or synonym in this release."""


class Ambiguous(PombaseError):
    """A name or old systematic id that reaches more than one current gene."""

    def __init__(self, query, genes):
        super().__init__(f"{query} reaches {len(genes)} genes: {', '.join(genes)}")
        self.genes = tuple(genes)


class NotAssessed(PombaseError):
    """A known gene the orthology file does not list -- a different answer from the curated
    'NONE', which means PomBase looked for a human ortholog and found none."""


def _digest(f):
    sha, n = hashlib.sha256(), 0
    for block in iter(lambda: f.read(1 << 20), b""):
        sha.update(block); n += len(block)
    return n, sha.hexdigest()


def _arrived_at(url, got):
    """Refuse a reply that arrived somewhere other than where it was sent. Called on the success
    path AND the error path of every request: a redirect can carry a plausible 200 from another
    host, and a 404 from another host is not this host saying the thing does not exist."""
    if got != url:
        raise PombaseError(f"{url}: the reply arrived from {got!r}, not the URL requested")


def _sidecar(path, url, n, sha):
    want = {"url": url, "release": RELEASE, "bytes": n, "sha256": sha}
    try:
        with open(path + ".json") as f:
            if json.load(f) == want:
                return
    except (OSError, ValueError):
        pass                                        # missing or unreadable: rewrite it
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", suffix=".json.part")
    with os.fdopen(fd, "w") as f:
        json.dump(want, f, indent=1)
    os.replace(tmp, path + ".json")


def fetch(name, dest=DEST):
    """The local path of a pinned file, downloaded and verified if it is not already here. A
    local-filesystem failure comes back as a PombaseError too: an OSError reaching the caller
    would be one more thing they have to tell apart from 'no data'."""
    try:
        return _fetch(name, dest)
    except OSError as e:
        raise PombaseError(f"{FILES[name][0]}: {e}") from e


def _fetch(name, dest):
    rel, size, sha = FILES[name][:3]
    url, path = BASE + rel, os.path.join(dest, rel.replace("/", "__"))
    os.makedirs(dest, exist_ok=True)
    if os.path.exists(path):
        with open(path, "rb") as f:
            if _digest(f) == (size, sha):           # a bad cached copy is replaced, not trusted
                _sidecar(path, url, size, sha)
                return path
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            try:
                req = urllib.request.Request(url, headers=UA)
                with urllib.request.urlopen(req, timeout=600) as r:
                    length = r.headers.get("Content-Length")
                    if r.status != 200 or length != str(size):   # a 206 or 304 is not the file
                        raise PombaseError(
                            f"{url}: HTTP {r.status}, Content-Length {length}, pinned {size}")
                    _arrived_at(url, r.url)         # check where we ARRIVED, not what we sent
                    got = 0
                    while got <= size:
                        block = r.read(min(1 << 20, size + 1 - got))
                        if not block:
                            break
                        got += len(block); out.write(block)
            except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
                raise PombaseError(f"{url}: {e}") from e
        with open(tmp, "rb") as f:
            n, got_sha = _digest(f)
        if (n, got_sha) != (size, sha):
            raise PombaseError(f"{url}: {n} bytes, sha256 {got_sha}; pinned {size}, {sha}")
        os.replace(tmp, path)
        _sidecar(path, url, n, got_sha)
        return path
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def text(name, dest=DEST):
    """The verified text of a pinned file. The bytes checked are the bytes decoded."""
    rel, size, sha = FILES[name][:3]
    try:
        with open(fetch(name, dest), "rb") as f:
            data = f.read()
    except OSError as e:                            # a local read failure is not 'no data' either
        raise PombaseError(f"{rel}: {e}") from e
    if (len(data), hashlib.sha256(data).hexdigest()) != (size, sha):
        raise PombaseError(f"{rel}: the cached file changed after it was verified")
    if rel.endswith(".gz"):
        try:
            data = gzip.decompress(data)
        except (OSError, EOFError) as e:
            raise PombaseError(f"{rel}: {e}") from e
    try:
        out = data.decode("utf-8")
    except UnicodeDecodeError as e:
        raise PombaseError(f"{rel}: {e}") from e
    if not out.endswith("\n") or "\r" in out:
        raise PombaseError(f"{rel}: not newline-terminated LF text")
    return out


def rows(name, dest=DEST):
    """Rows of a pinned tabular file as field lists, after checking its header line verbatim,
    every row's width, and that the systematic-id column holds one."""
    rel, _, _, ncols, header, idcol = FILES[name]
    idre = ID_RE.get(name, SYSID)
    lines = text(name, dest)[:-1].split("\n")
    start = 0
    while start < len(lines) and lines[start][:1] in ("#", "!"):
        start += 1                                  # names has one such line, the GAF has five
    if header is not None:
        at = 0 if header[:1] in ("#", "!") else start
        seen = lines[at] if at < len(lines) else None   # a file of nothing but comments
        if seen != header:
            raise PombaseError(f"{rel}: line {at + 1} is {seen!r}, pinned {header!r}")
        if at == start:
            start += 1                              # a plain header line is not a comment
    for i, line in enumerate(lines[start:], start + 1):
        fields = line.split("\t")
        if len(fields) != ncols or not idre.fullmatch(fields[idcol]):
            seen = fields[idcol] if idcol < len(fields) else None
            raise PombaseError(f"{rel}:{i}: {len(fields)} fields, column {idcol} holds "
                               f"{seen!r}; expected {ncols} fields and a systematic id")
        yield fields


def obo(name, dest=DEST):
    """{term id: (name, namespace, obsolete)} from an OBO file's [Term] stanzas. `name` is None
    for a term that carries no name line -- two FYPO terms do -- and `namespace` is None for a
    file that sets one default-namespace for every term, as FYPO and FYECO do."""
    out = {}
    for stanza in text(name, dest).split("\n[")[1:]:
        kind, sep, body = stanza.partition("]\n")
        if not sep:
            raise PombaseError(f"{FILES[name][0]}: a stanza header is cut off")
        if kind != "Term":
            continue
        got = {}
        for line in body.split("\n"):
            key, sep, value = line.partition(": ")
            if sep and key in ("id", "name", "namespace", "is_obsolete") and key not in got:
                got[key] = value
        if "id" not in got:
            raise PombaseError(f"{FILES[name][0]}: a [Term] stanza has no id")
        if got["id"] in out:
            raise PombaseError(f"{FILES[name][0]}: {got['id']} appears twice")
        out[got["id"]] = (got.get("name"), got.get("namespace"),
                          got.get("is_obsolete") == "true")
    if not out:
        raise PombaseError(f"{FILES[name][0]}: no [Term] stanzas")
    return out


def _term(terms, termid, source):
    """A term's name, refusing a term that is absent or carries no name: both would otherwise
    reach the caller as a silent None beside a real identifier."""
    got = terms.get(termid)
    if got is None:
        raise PombaseError(f"{termid} is not a term in {source}")
    if got[0] is None:
        raise PombaseError(f"{termid} carries no name in {source}")
    return got[0]


_cache = {}


def _record(**fields):
    """One cache record, handed out read-only. tables() is built once and every door reads it, so
    a record a caller received must not be the cache's own dict: editing an allele's id or gene
    would otherwise change what the NEXT phenotype join or allele listing answers. Every value in
    a record is itself immutable -- a string, None, or a tuple."""
    return types.MappingProxyType(fields)


def tables(dest=DEST):
    """Genes, the name index and alleles, built once from the pinned files and handed out
    read-only, records and indexes alike."""
    if dest in _cache:
        return _cache[dest]
    genes, index = {}, {}
    for sysid, gene_name, synonyms in rows("names", dest):
        if sysid in genes:
            raise PombaseError(f"names: {sysid} appears twice")
        syns = tuple(s for s in synonyms.split(",") if s != "")
        for s in syns:
            if s != s.strip():
                raise PombaseError(f"names: {sysid} has the padded synonym {s!r}")
        genes[sysid] = _record(systematic_id=sysid,
                               name=gene_name if gene_name != "" else None, synonyms=syns)
        keys = ([(gene_name, "standard_name")] if gene_name != "" else [])
        for key, kind in keys + [(s, "synonym") for s in syns]:
            index.setdefault((key, kind), set()).add(sysid)
    alleles, by_gene = {}, {}
    for g, _gname, aid, aname, adesc, atype, refs in rows("alleles", dest):
        if not ALLELE_ID.fullmatch(aid) or not aid.startswith(g + ":allele-"):
            raise PombaseError(f"alleles: {aid!r} is not an allele id of {g}")
        if aid in alleles or (g, aname) in by_gene:
            raise PombaseError(f"alleles: {aid} or ({g}, {aname}) appears twice")
        if aname == "" or atype == "":
            raise PombaseError(f"alleles: {aid} has no name or no type")
        alleles[aid] = by_gene[(g, aname)] = _record(
            allele_id=aid, gene=g, allele_name=aname, allele_type=atype,
            allele_description=adesc,
            references=tuple(r for r in refs.split(",") if r != ""))
    index = {k: frozenset(v) for k, v in index.items()}   # a caller cannot add a gene to a name
    _cache[dest] = tuple(types.MappingProxyType(m)        # nor a name, allele or gene to a table
                         for m in (genes, index, alleles, by_gene))
    return _cache[dest]


def resolve(query, dest=DEST):
    """The systematic id a query reaches, and how. Case-sensitive first -- an exact systematic
    id, then an exact standard name, then an exact synonym -- and only then one case-insensitive
    pass over names and synonyms together. More than one gene at any step raises Ambiguous."""
    if not isinstance(query, str) or query == "" or query.strip() != query:
        raise ValueError(f"not a gene query: {query!r}")
    genes, index, _, _ = tables(dest)
    if query in genes:
        return {"systematic_id": query, "matched": "systematic_id", "spelling": query}
    for kind in ("standard_name", "synonym"):
        hit = index.get((query, kind))
        if hit is not None:
            if len(hit) > 1:
                raise Ambiguous(query, sorted(hit))
            return {"systematic_id": next(iter(hit)), "matched": kind, "spelling": query}
    folded = sorted((key, kind, sorted(ids)) for (key, kind), ids in index.items()
                    if key.lower() == query.lower())
    reached = sorted({g for _, _, ids in folded for g in ids})
    if len(reached) > 1:
        raise Ambiguous(query, reached)
    if folded:
        key, kind, ids = folded[0]
        return {"systematic_id": ids[0], "matched": "case_insensitive_" + kind, "spelling": key}
    raise Unknown(f"{query}: not a systematic id, standard name or synonym in release {RELEASE}")


def gene(query, dest=DEST):
    """The gene record a query reaches."""
    hit = resolve(query, dest)
    return dict(tables(dest)[0][hit["systematic_id"]], matched=hit["matched"],
                matched_spelling=hit["spelling"], requested=query)


def alleles(query, dest=DEST):
    """Every allele PomBase records for the gene, in allele-id order. An empty list means the
    gene exists and has no allele on record."""
    g = gene(query, dest)["systematic_id"]
    al = tables(dest)[2]
    return [al[k] for k in sorted((k for k in al if al[k]["gene"] == g),
                                 key=lambda k: int(k.rsplit("-", 1)[1]))]


def quantity(value):
    """What a PHAF Penetrance or Severity cell holds: nothing, one or more qualitative values,
    an exact percentage, or an inexact one. It never turns a cell that is not a number into one.
    Of the 288 non-empty Penetrance spellings in this release, 205 are plain numbers, 79 are
    inexact percentages like `>30`, `60-70` and `~10`, and 4 are words. The accepted forms are
    those 288 and nothing wider: a bare `~` and a trailing `%` both raise, because neither
    occurs here and reading a number out of a spelling PomBase has not used would be a guess."""
    if value == "":
        return {"raw": value, "kind": "not recorded", "percent": None, "words": ()}
    words = tuple(v for v in value.split(",") if v != "")
    if words and all(w in QUALITATIVE for w in words):
        return {"raw": value, "kind": "qualitative", "percent": None, "words": words}
    if re.fullmatch(r"[0-9]+(\.[0-9]+)?", value):
        return {"raw": value, "kind": "percent", "percent": float(value), "words": ()}
    if re.fullmatch(r"[~<>]?[0-9]+(\.[0-9]+)?(-[0-9]+(\.[0-9]+)?)?", value):
        return {"raw": value, "kind": "inexact percent", "percent": None, "words": ()}
    raise PombaseError(f"penetrance or severity {value!r} is in none of the known forms")


def phenotypes(query, dest=DEST):
    """Every single-locus haploid phenotype row for the gene, each tagged with the allele that
    carries it. An empty list means the gene exists and has no such row -- a real answer."""
    g = gene(query, dest)["systematic_id"]
    by_gene = tables(dest)[3]
    fypo, fyeco = obo("fypo", dest), obo("fyeco", dest)
    out, unresolved = [], {}
    for r in rows("phaf", dest):
        if r[1] != g:
            continue
        if (r[0] != "PomBase" or not PMID.fullmatch(r[17])
                or r[18] != "4896" or r[9] == "" or r[11] == "" or r[12] == ""):
            raise PombaseError(f"phaf: malformed row for {r[1]}: {r[0]!r} {r[9]!r} "
                               f"{r[11]!r} {r[12]!r} {r[17]!r} {r[18]!r}")
        # The FYPO column and the condition column carry no separate shape check, because the
        # term lookup is already stricter than one: every key in fypo.obo is an FYPO id and
        # every key in fyeco.obo is an FYECO id (8,562 and 448, checked), so anything that is
        # not one -- a GO id, a swapped column, free text -- is not a key either and _term
        # refuses it by name. A shape check here could never fire on a file with these pins.
        fypo_name = _term(fypo, r[2], FILES["fypo"][0])
        conditions = tuple(c for c in r[13].split(",") if c != "")
        condition_names = tuple(_term(fyeco, c, FILES["fyeco"][0]) for c in conditions)
        # The join key is (gene, allele name), so two rows that disagree about WHICH MUTATION
        # that allele is would be merged into one allele with one id. The allele type and the
        # allele description both have to agree -- with all-allele-details.tsv where the id came
        # from, and, where no id could be found, with the other rows sharing the name. Exact
        # equality is the rule because it holds exactly in this release: on 2026-12-19 none of
        # the 183,139 joinable rows differs from the catalog's description by so much as a
        # space, and none of the 15,333 (gene, allele name) pairs carries two descriptions or
        # two types.
        rec = by_gene.get((g, r[9]))
        want = ((rec["allele_type"], rec["allele_description"]) if rec is not None
                else unresolved.setdefault(r[9], (r[11], r[3])))
        if want != (r[11], r[3]):
            where = (FILES["alleles"][0] if rec is not None
                     else f"another PHAF row for ({g}, {r[9]})")
            raise PombaseError(
                f"phaf: allele {r[9]} of {g} is a {r[11]} described as {r[3]!r} here and a "
                f"{want[0]} described as {want[1]!r} in {where}")
        out.append({
            "gene": g, "gene_symbol": r[8],
            "allele_id": rec["allele_id"] if rec is not None else None,
            "allele_id_missing": None if rec is not None else
                f"({g}, {r[9]}) is in the PHAF and not in {FILES['alleles'][0]}",
            "allele_name": r[9], "allele_type": r[11], "allele_description": r[3],
            "allele_synonym": r[10] if r[10] != "" else None,
            "expression": r[4] if r[4] != "" else None,
            # Parental strain reads 972 h- on every row of this release and Strain name
            # (background) is empty on every row; the genetic background, where PomBase
            # recorded one, is in Genotype description.
            "parental_strain": r[5] if r[5] != "" else None,
            "strain_background": r[6] if r[6] != "" else None,
            "genotype_description": r[7] if r[7] != "" else None,
            "fypo_id": r[2], "fypo_name": fypo_name, "evidence": r[12],
            "conditions": conditions, "condition_names": condition_names,
            "penetrance": quantity(r[14]), "severity": quantity(r[15]),
            "extension": r[16] if r[16] != "" else None, "reference": r[17], "date": r[19]})
    return out


def phenotypes_by_allele(query, dest=DEST):
    """{allele name: its rows}, in first-seen PHAF order. One gene has many alleles and they do
    not agree: never merge these groups, and never report one allele as if it were the gene."""
    out = {}
    for p in phenotypes(query, dest):
        out.setdefault(p["allele_name"], []).append(p)
    return out


def go_annotations(query, dest=DEST):
    """GO annotations for the gene from PomBase's GAF 2.2 export, with the relation qualifier,
    whether it is negated, the evidence code and who assigned the row. An empty list means the
    gene exists and has no GO annotation."""
    g = gene(query, dest)["systematic_id"]
    terms = obo("go", dest)
    out = []
    for r in rows("gaf", dest):
        if r[1] != g:
            continue
        negated = r[3].startswith("NOT|")
        relation = r[3][4:] if negated else r[3]
        if (r[0] != "PomBase" or not EVIDENCE.fullmatch(r[6])
                or r[8] not in ASPECT or r[12] != "taxon:4896" or relation == "" or r[14] == ""):
            raise PombaseError(f"gaf: malformed row for {g}: {r[3]!r} {r[6]!r} "
                               f"{r[8]!r} {r[12]!r} {r[14]!r}")
        # The GO id column carries no shape check either, for the same reason: all 48,453 keys
        # in go-basic.obo are GO ids, so anything else in this column is not a key.
        go_name = _term(terms, r[4], FILES["go"][0])
        if terms[r[4]][1] != ASPECT[r[8]]:
            raise PombaseError(f"gaf: {r[4]} is in {terms[r[4]][1]}, annotated in aspect {r[8]}")
        out.append({"gene": g, "go_id": r[4], "go_name": go_name, "aspect": r[8],
                    "namespace": ASPECT[r[8]], "relation": relation, "negated": negated,
                    "evidence": r[6], "reference": r[5], "with_from": r[7] if r[7] != "" else None,
                    "assigned_by": r[14], "date": r[13],
                    "extension": r[15] if r[15] != "" else None})
    return out


def human_orthologs(query, dest=DEST):
    """PomBase's curated human orthologs. Three answers, never collapsed into one: a tuple of
    ortholog groups, the curated NONE meaning PomBase looked and found none, or NotAssessed for
    a gene the file does not list."""
    g = gene(query, dest)["systematic_id"]
    for sysid, value in rows("orthologs", dest):
        pombe_terminus = sysid[-2] if sysid.endswith(")") else None
        if (sysid[:-3] if pombe_terminus else sysid) != g:
            continue
        if value == "NONE":
            if pombe_terminus is not None:
                raise PombaseError(f"orthologs: {sysid} is both terminus-marked and NONE")
            return {"gene": g, "orthologs": (), "curated_none": True,
                    "pombe_terminus": None}
        groups = []
        for part in value.split("|"):               # | separates alternative orthologs
            pieces = []
            for piece in part.split("+"):           # + joins genes matching different regions
                m = re.fullmatch(r"([A-Za-z0-9.\-]+)(?:\(([NC])\))?", piece)
                if m is None:
                    raise PombaseError(f"orthologs: cannot read {piece!r} for {g}")
                pieces.append({"symbol": m.group(1), "terminus": m.group(2)})
            groups.append(tuple(pieces))
        return {"gene": g, "orthologs": tuple(groups), "curated_none": False,
                "pombe_terminus": pombe_terminus}
    raise NotAssessed(f"{g} is not listed in {FILES['orthologs'][0]}")


def api_gene(systematic_id):
    """The live JSON API. It is rebuilt DAILY and is ahead of the monthly release files, so
    never mix counts from the two. Two neighbouring paths answer 200 with the website's HTML
    for anything, including a gene that does not exist: the retired /api/v1/..., and /api/v2/
    under any dataset but `latest`. Neither is reachable from here -- the path is fixed -- and
    an application/json body is still required before anything is read.

    Only PomBase's own missing-gene reply becomes Unknown. Any other 404 -- a service failure,
    a captive portal, a path that moved -- is a PombaseError, because 'this gene does not exist'
    is a claim about fission yeast and a generic 404 does not support it."""
    if not SYSID.fullmatch(systematic_id):
        raise ValueError(f"not a systematic id: {systematic_id!r}")
    url = f"https://www.pombase.org/api/v2/dataset/latest/data/gene/{systematic_id}"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
            _arrived_at(url, r.url)                 # where we ARRIVED, not what we sent
            ctype = r.headers.get_content_type()
            if r.status != 200 or ctype != "application/json":
                raise PombaseError(f"{url}: HTTP {r.status}, Content-Type {ctype!r}")
            body = r.read()
    except urllib.error.HTTPError as e:
        _arrived_at(url, e.url)                     # an error is a reply, and it has a URL too
        ctype = e.headers.get_content_type() if e.headers is not None else None
        err = e.read()                              # HTTPError always has a readable body
        # PomBase's own answer for a gene path it has no gene for, measured 2026-12-19:
        # 404, text/plain, body `no page for: <the id asked for>` and nothing else.
        if (e.code, ctype, err) == (404, "text/plain",
                                    f"{MISSING_GENE}{systematic_id}".encode()):
            raise Unknown(f"{systematic_id}: PomBase answers "
                          f"'{MISSING_GENE}{systematic_id}' (HTTP 404)") from e
        raise PombaseError(f"{url}: HTTP {e.code}, Content-Type {ctype!r}, body {err[:120]!r} "
                           f"-- not PomBase's missing-gene reply") from e
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise PombaseError(f"{url}: {e}") from e
    try:
        d = json.loads(body)
    except ValueError as e:
        raise PombaseError(f"{url}: not JSON: {e}") from e
    got = d.get("uniquename") if isinstance(d, dict) else None
    if got != systematic_id:
        raise PombaseError(f"{url}: answered for {got!r}")
    # The API omits a key rather than sending an empty one: a gene with no allele carries no
    # alleles_by_uniquename and an unnamed gene carries no name. Absent is not present-and-zero,
    # so read these with .get and say which it was.
    return d
PYEOF
cat > tryit.py <<'PYEOF'
import collections, email.message, gzip, hashlib, io, json, os, re, sys, tempfile
import urllib.error, urllib.request
sys.path.insert(0, os.getcwd())
import pombase as p

n_ok = 0


def ok(cond, what):
    global n_ok
    if not cond:
        sys.exit(f"FAIL: {what}")
    n_ok += 1
    print("ok  ", what)


def raises(kind, fn, what):
    """The EXACT class, not a subclass: Unknown, Ambiguous and NotAssessed all pass an
    `except PombaseError`, and which of them a door raises is the answer, not a detail."""
    global n_ok
    try:
        fn()
    except Exception as e:                       # noqa: BLE001 - a wrong exception is a failure
        if type(e) is not kind:
            sys.exit(f"FAIL: {what}: raised {type(e).__name__}, not {kind.__name__}: {e}")
        n_ok += 1
        print("ok  ", what, "->", type(e).__name__)
        return e
    sys.exit(f"FAIL: {what}: did not raise {kind.__name__}")


CDC2 = "SPBC11B10.09"
# cdc2's PHAF row count per allele NUMBER, all 72 of them, measured on the 2026-12-01 release.
PER_ALLELE = {1: 11, 2: 19, 3: 2, 4: 6, 5: 7, 6: 53, 7: 24, 8: 18, 9: 6, 10: 23, 11: 31, 12: 48,
              13: 7, 14: 5, 15: 1, 16: 7, 17: 1, 18: 1, 19: 5, 20: 1, 21: 1, 22: 4, 23: 1, 24: 1,
              25: 1, 26: 1, 27: 4, 28: 1, 29: 4, 30: 1, 31: 7, 32: 5, 33: 5, 34: 1, 35: 1, 36: 1,
              37: 1, 38: 1, 39: 2, 45: 2, 46: 12, 47: 2, 48: 6, 49: 2, 50: 2, 51: 2, 52: 2, 53: 3,
              54: 3, 56: 3, 57: 1, 58: 1, 60: 2, 61: 2, 62: 2, 63: 1, 64: 2, 65: 1, 66: 3, 67: 5,
              68: 3, 70: 8, 71: 4, 72: 2, 73: 3, 74: 3, 75: 1, 76: 1, 77: 1, 78: 1, 81: 1, 83: 9}

# --- live, against the pinned 2026-12-01 release: every file's sha256 is checked on each read ---
genes, index, alleles, by_gene = p.tables()
ok((len(genes), len(alleles)) == (12689, 16815), "12,689 genes and 16,815 alleles in 2026-12-01")
ok(sum(1 for g in genes.values() if g["name"] is not None) == 4542, "4,542 genes carry a standard name")
fypo, fyeco, go = p.obo("fypo"), p.obo("fyeco"), p.obo("go")
ok((len(fypo), len(fyeco), len(go)) == (8562, 448, 48453), "8,562 FYPO, 448 FYECO and 48,453 GO terms")
ok(sum(1 for v in fypo.values() if v[0] is None) == 2, "two FYPO terms carry no name at all")

g = p.gene("cdc2")
ok((g["systematic_id"], g["name"], g["matched"]) == (CDC2, "cdc2", "standard_name"),
   "cdc2 is SPBC11B10.09, matched on its standard name")
ok(p.gene("cdk1")["systematic_id"] == CDC2, "the synonym cdk1 reaches cdc2")
ok(p.gene("SPAC1610.05")["systematic_id"] == "SPAC1002.01",
   "the retired systematic id SPAC1610.05 reaches SPAC1002.01 (mrx11)")
ok(p.gene("exo5")["systematic_id"] == "SPBC685.02" and
   p.gene("Exo5")["systematic_id"] == "SPAC13F5.06c",
   "exo5 is a standard name and Exo5 is sec10's synonym: case-sensitive matching keeps them apart")
e = raises(p.Ambiguous, lambda: p.gene("EXO5"), "EXO5 folds onto both and is refused")
ok(e.genes == ("SPAC13F5.06c", "SPBC685.02"), "the EXO5 refusal names both genes")
e = raises(p.Ambiguous, lambda: p.gene("SPAC1834.12"),
           "the retired id SPAC1834.12 reaches two current genes and is refused")
ok(e.genes == ("SPAC17D4.01", "SPAC1834.13"), "the SPAC1834.12 refusal names both genes")
ok(p.gene("CDC2")["matched"] == "case_insensitive_standard_name", "CDC2 folds to cdc2 and says so")
ok(p.gene("spac1610.05")["matched"] == "case_insensitive_synonym"
   and p.gene("spac1610.05")["systematic_id"] == "SPAC1002.01",
   "a lower-case RETIRED id reaches its gene through the case-folded synonym pass and says so")
ok(p.gene("SPNCRNA.2001")["matched"] == "systematic_id",
   "SPNCRNA.2001 is a current id and SPNCRNA.1710's synonym: the current gene wins")
# The two counts the page states are about the GENES a spelling reaches, so ask the resolver
# rather than the index: counting index entries would credit a name shadowed by its own gene's
# synonym, and would call a spelling ambiguous that the resolver reaches as a current id first.
keys = sorted({k for k, _ in index})
pooled = [k for k in keys if len(index.get((k, "standard_name"), frozenset())
                                 | index.get((k, "synonym"), frozenset())) > 1]
settled, still = [], []
for k in pooled:
    try:
        settled.append(p.resolve(k)["matched"])
    except p.Ambiguous:
        still.append(k)
ok(len(pooled) == 197 and len(settled) == 133 and set(settled) == {"standard_name"}
   and len(still) == 64 and sum(1 for k in still if p.SYSID.fullmatch(k)) == 8
   and not any(k in genes for k in still),
   "197 spellings reach two genes over the two columns pooled: the resolver settles 133 on a "
   "standard name and refuses 64, 8 of them retired ids and none a current one")
ok(len([k for k in keys if (k, "standard_name") in index and (k, "synonym") in index]) == 133
   and not any(index[(k, "standard_name")] >= index[(k, "synonym")]
               for k in keys if (k, "standard_name") in index and (k, "synonym") in index),
   "each of the 133 is shadowed by ANOTHER gene's synonym, never by its own gene's")
ok(not any(len(index.get((k, "standard_name"), ())) > 1 for k in keys),
   "no standard name reaches two genes, so standard-name-first is decidable")
raises(p.Unknown, lambda: p.gene("spbc11b10.09"),
       "a lower-case CURRENT systematic id is Unknown, not silently corrected")
raises(p.Unknown, lambda: p.gene("notagene"), "an unknown query is Unknown, never an empty result")
raises(ValueError, lambda: p.gene(" cdc2"), "a padded query is a caller error")

al = p.alleles("cdc2")
# Every id and every field of every allele, against the catalog file's own columns -- not four
# representatives. A wrong id in an allele nobody sampled is a wrong biological answer.
cat = sorted((r for r in p.rows("alleles") if r[0] == CDC2),
             key=lambda r: int(r[2].rsplit("-", 1)[1]))
ok(len(al) == 83
   and [r[2] for r in cat] == [f"{CDC2}:allele-{i}" for i in range(1, 84)]
   and [(a["allele_id"], a["allele_name"], a["allele_type"], a["allele_description"]) for a in al]
   == [(r[2], r[3], r[5], r[4]) for r in cat],
   "all 83 cdc2 allele records match exports/all-allele-details.tsv field for field, "
   "allele-1 through allele-83 with no gap and no repeat")
ph = p.phenotypes("cdc2")
by_allele = p.phenotypes_by_allele("cdc2")
ok(len(ph) == 415, "415 single-locus haploid phenotype rows for cdc2")
ok(len(by_allele) == 72, "those rows belong to 72 different alleles, not to cdc2 as a whole")
ok(len({x["fypo_id"] for x in ph}) == 161 and len({x["reference"] for x in ph}) == 110,
   "161 distinct FYPO terms over 110 publications")
ok(all(x["allele_id"] is not None for x in ph), "every cdc2 row carries its allele id")
# The 72 groups, each by its catalog id and its row count -- all of them. A group whose rows do
# not all carry that one id drops out of `got` and the comparison fails.
name_to_id = {r[3]: r[2] for r in cat}
got = {aid: len(rs) for name, rs in by_allele.items() for aid in [name_to_id.get(name)]
       if {x["allele_id"] for x in rs} == {aid}}
ok(got == {f"{CDC2}:allele-{i}": n for i, n in PER_ALLELE.items()},
   "each of the 72 cdc2 alleles with phenotype rows carries its catalog id on every row, "
   "and the 72 row counts are exactly the pinned ones")
ok((got[CDC2 + ":allele-1"], got[CDC2 + ":allele-6"], got[CDC2 + ":allele-10"],
    got[CDC2 + ":allele-12"]) == (11, 53, 23, 48)
   and [name_to_id[n] for n in ("cdc2delta", "cdc2-33", "cdc2-1w", "cdc2-3w")]
   == [f"{CDC2}:allele-{i}" for i in (1, 6, 10, 12)],
   "cdc2delta/cdc2-33/cdc2-1w/cdc2-3w are allele-1/-6/-10/-12 with 11/53/23/48 rows")
ok(by_allele["cdc2-33"][0]["allele_description"] == "A177T"
   and by_allele["cdc2-1w"][0]["allele_description"] == "G146D",
   "cdc2-33 is A177T and cdc2-1w is G146D")
ok({x["parental_strain"] for x in ph} == {"972 h-"} and {x["strain_background"] for x in ph} == {None},
   "Parental strain reads 972 h- on every row and Strain name (background) is empty on every row")
ok(sum(1 for x in ph if x["genotype_description"] is not None) == 98,
   "the genetic background, where there is one, is in Genotype description: 98 of cdc2's rows")
arrest = {x["allele_name"] for x in ph if x["fypo_id"] == "FYPO:0000400"}
ok("cdc2-33" in arrest and "cdc2-1w" not in arrest,
   "FYPO:0000400 (G2/M arrest) is cdc2-33's phenotype and not cdc2-1w's")
ok(sum(1 for x in by_allele["cdc2delta"] if x["fypo_id"] == "FYPO:0002061") == 3,
   "the deletion has three FYPO:0002061 rows, an inviable vegetative cell population")
g2m = [x for x in by_allele["cdc2-33"] if x["fypo_id"] == "FYPO:0000400"]
ok(len(g2m) == 3 and all("FYECO:0000229" in x["conditions"] for x in g2m),
   "all three of cdc2-33's G2/M-arrest rows carry FYECO:0000229, restrictive temperature")
small = {x["allele_name"] for x in ph if x["fypo_id"] == "FYPO:0006909"}
ok(small == {"cdc2-1w"} and [x["condition_names"] for x in by_allele["cdc2-1w"]
                             if x["fypo_id"] == "FYPO:0006909"] ==
   [("high temperature", "glucose MM", "synchronous culture")],
   "FYPO:0006909, G1/S at small cell size, belongs to cdc2-1w alone and carries its conditions")
ok(any(x["fypo_id"] == "FYPO:0000776" for x in by_allele["cdc2-1w"]),
   "cdc2-1w also carries a normal FYPO term, FYPO:0000776")
ts = [x for x in by_allele["cdc2-33"] if "FYECO:0000229" in x["conditions"]]
ok(len(ts) == 19 and ts[0]["condition_names"] == ("high temperature", "restrictive temperature"),
   "19 cdc2-33 rows were observed at FYECO:0000229, restrictive temperature")
ok(sum(1 for x in ph if x["penetrance"]["kind"] == "qualitative") == 78
   and sum(1 for x in ph if x["penetrance"]["kind"] == "percent") == 12
   and sum(1 for x in ph if x["penetrance"]["kind"] == "inexact percent") == 1,
   "78 cdc2 rows carry a qualitative penetrance, 12 an exact percentage and 1 an inexact one")

# --- what a caller holds is not the shared cache: edit it and the NEXT call is unmoved ---
a33 = next(a for a in al if a["allele_name"] == "cdc2-33")
for edit in (lambda: a33.__setitem__("allele_id", "SPAC24H6.05:allele-1"),
             lambda: a33.__setitem__("gene", "SPAC24H6.05"),
             lambda: a33.__setitem__("allele_type", "deletion")):
    try:
        edit()                                   # a plain dict record would take all three
    except (TypeError, AttributeError):
        pass                                     # a read-only record refuses them; re-read either way
ok(p.phenotypes_by_allele("cdc2")["cdc2-33"][0]["allele_id"] == CDC2 + ":allele-6"
   and len(p.alleles("cdc2")) == 83
   and p.alleles("cdc2")[5]["allele_type"] == "amino_acid_mutation",
   "an edited allele record changes neither the next phenotype join nor the next allele listing")
g_rec = p.gene("cdc2")
g_rec["systematic_id"], g_rec["name"] = "SPAC24H6.05", "cdc25"
ok((p.gene("cdc2")["systematic_id"], p.gene("cdc2")["name"]) == (CDC2, "cdc2"),
   "and an edited gene record does not change the next lookup")
for edit in (lambda: index.__setitem__(("cdc2", "standard_name"), frozenset({"SPAC24H6.05"})),
             lambda: alleles.__delitem__(CDC2 + ":allele-6"),
             lambda: by_gene.__setitem__((CDC2, "cdc2-33"), alleles[CDC2 + ":allele-1"])):
    try:
        edit()
    except (TypeError, AttributeError):
        pass
ok(p.gene("cdc2")["systematic_id"] == CDC2 and len(p.alleles("cdc2")) == 83
   and p.phenotypes_by_allele("cdc2")["cdc2-33"][0]["allele_id"] == CDC2 + ":allele-6",
   "nor can the shared tables themselves be edited into a later answer")

go_rows = p.go_annotations("cdc2")
ok(len(go_rows) == 384 and len({r["go_id"] for r in go_rows}) == 61,
   "384 GO rows over 61 distinct terms for cdc2")
ok(sum(1 for r in go_rows if r["negated"]) == 1, "exactly one cdc2 GO row is negated")
neg = next(r for r in go_rows if r["negated"])
ok((neg["go_id"], neg["relation"], neg["evidence"]) == ("GO:0051292", "involved_in", "EXP"),
   "the negated row is NOT involved_in GO:0051292, nuclear pore complex assembly")
ok({r["assigned_by"] for r in go_rows} == {"PomBase"}, "every cdc2 GO row was assigned by PomBase")
tfb5_go = p.go_annotations("tfb5")
ok(len(tfb5_go) == 7 and sum(1 for r in tfb5_go if r["assigned_by"] == "GO_Central") == 3,
   "tfb5 has 7 GO rows, 3 of them assigned by GO_Central rather than PomBase")

ok(p.phenotypes("tfb5") == [] and p.alleles("tfb5") == [],
   "tfb5 is a real gene with no phenotype row and no allele: an empty answer, not a failure")
ok(p.human_orthologs("cdc2")["orthologs"] ==
   (({"symbol": "CDK1", "terminus": None},), ({"symbol": "CDK2", "terminus": None},),
    ({"symbol": "CDK3", "terminus": None},)), "cdc2's human orthologs are CDK1, CDK2 and CDK3")
ok(p.human_orthologs("SPAC1002.01") == {"gene": "SPAC1002.01", "orthologs": (),
                                        "curated_none": True, "pombe_terminus": None},
   "mrx11 is a curated NONE: PomBase looked and found no human ortholog")
ok(p.human_orthologs("SPBC405.01")["pombe_terminus"] == "N"
   and p.human_orthologs("SPCC569.08c")["pombe_terminus"] == "C",
   "GART matches the N terminus of SPBC405.01 and the C terminus of SPCC569.08c")
raises(p.NotAssessed, lambda: p.human_orthologs("SPAC13D1.01c"),
       "a gene the orthology file omits is NotAssessed, not 'no ortholog'")
listed = {(r[0][:-3] if r[0].endswith(")") else r[0]) for r in p.rows("orthologs")}
nc = re.compile(r"SP(NCRNA|RRNA|SNORNA|SNRNA|MITNCRNA)\.|SP[ABCM]*TRNA|SPMITTRNA")
absent = [g for g in genes if g not in listed]
ok(len(absent) == 7576 and sum(1 for g in absent if nc.match(g)) == 7524
   and not any(nc.match(g) for g in listed),
   "7,576 genes are absent from the orthology file, 7,524 of them non-coding, and none listed is")

ok(sum(v[1] for v in p.FILES.values()) == 52619989, "the eight pins total 52,619,989 bytes")

rows_phaf = list(p.rows("phaf"))
ok(len(rows_phaf) == 183176 and len({r[1] for r in rows_phaf}) == 5208,
   "183,176 PHAF rows over 5,208 genes")
ok(len({(r[1], r[9]) for r in rows_phaf}) == 15333, "15,333 distinct (gene, allele) pairs")
ok(sum(1 for r in rows_phaf if (r[1], r[9]) not in by_gene) == 37,
   "37 PHAF rows name an allele that all-allele-details.tsv does not list")
# The column facts the page states about the PHAF, counted over every row rather than asserted.
ok((sum(1 for r in rows_phaf if r[4] == ""), sum(1 for r in rows_phaf if r[13] == ""),
    sum(1 for r in rows_phaf if r[14] != ""), sum(1 for r in rows_phaf if r[15] != ""),
    sum(1 for r in rows_phaf if r[7] != "")) == (142579, 35118, 9946, 16214, 105615),
   "Expression empty on 142,579 rows and Condition on 35,118; Penetrance recorded on 9,946, "
   "Severity on 16,214 and a Genotype description on 105,615")
ok({r[5] for r in rows_phaf} == {"972 h-"} and {r[6] for r in rows_phaf} == {""},
   "Parental strain reads 972 h- and Strain name (background) is empty on all 183,176 rows")
# The licence basis of the page: who curated these rows, and what the ontologies' headers say.
ok({r[0] for r in rows_phaf} == {"PomBase"} and {r[18] for r in rows_phaf} == {"4896"},
   "all 183,176 PHAF rows are PomBase curation on taxon 4896, so they are CC BY 4.0 by "
   "PomBase's own statement and hold no other group's data")
ok("property_value: terms:license http://creativecommons.org/licenses/by/4.0/" in p.text("go")
   and "property_value: terms:license https://creativecommons.org/licenses/by/4.0/"
   in p.text("fypo") and "terms:license" not in p.text("fyeco"),
   "go-basic.obo and fypo-simple-pombase.obo carry CC BY 4.0 in their own headers, and "
   "fyeco.obo carries no licence line at all")
ok(len({r[12] for r in rows_phaf}) == 33
   and sum(1 for r in rows_phaf if r[12] == "cell growth assay evidence") == 109467,
   "Evidence is a 33-value vocabulary, cell growth assay evidence on 109,467 of 183,176 rows")
pen = collections.Counter(p.quantity(v)["kind"] for v in {r[14] for r in rows_phaf})
ok(dict(pen) == {"not recorded": 1, "percent": 205, "inexact percent": 79, "qualitative": 4},
   "288 non-empty Penetrance spellings: 205 exact numbers, 79 inexact percentages and 4 words")
ok({r[15] for r in rows_phaf} == {"", "high", "medium", "low", "variable severity",
                                  "variable severity,high", "high,variable severity"},
   "Severity holds six spellings, two of them the same pair of values in opposite orders")

rows_gaf = list(p.rows("gaf"))
ok(len(rows_gaf) == 47411 and len({r[1] for r in rows_gaf}) == 5326,
   "47,411 GAF rows over 5,326 genes")
# Every assigner, not just the 9,068 aggregate: assigned_by is the licence basis of each row.
ok(dict(collections.Counter(r[14] for r in rows_gaf)) ==
   {"PomBase": 38343, "GO_Central": 5876, "InterPro": 1440, "UniProt": 1166, "GOC": 432,
    "RHEA": 74, "RNAcentral": 52, "CACAO": 20, "CAFA": 8},
   "the 9,068 non-PomBase GAF rows are GO_Central 5,876, InterPro 1,440, UniProt 1,166, "
   "GOC 432, RHEA 74, RNAcentral 52, CACAO 20 and CAFA 8")
ok(sum(n for a, n in collections.Counter(r[14] for r in rows_gaf).items() if a != "PomBase")
   == 9068, "9,068 GAF rows were assigned by someone other than PomBase")
ok(dict(collections.Counter(r[3] for r in rows_gaf if not r[3].startswith("NOT|"))) ==
   {"enables": 17111, "is_active_in": 14479, "involved_in": 11619, "part_of": 3485,
    "contributes_to": 494},
   "the 47,188 un-negated rows carry five relations: enables 17,111, is_active_in 14,479, "
   "involved_in 11,619, part_of 3,485 and contributes_to 494")
ok(sum(1 for r in rows_gaf if r[3].startswith("NOT|")) == 223
   and sum(1 for r in rows_gaf if r[6] == "ND") == 1764,
   "223 GAF rows are negated and 1,764 carry the ND evidence code")
rows_o = list(p.rows("orthologs"))
ok(len(rows_o) == 5113 and sum(1 for r in rows_o if r[1] == "NONE") == 1482,
   "5,113 orthology rows, 1,482 of them a curated NONE")

# --- the live API: a daily build, read only through v2 ---
api = p.api_gene(CDC2)
ok(api["name"] == "cdc2" and api["deletion_viability"] == "inviable",
   "the API calls cdc2 inviable when deleted")
mine = {k for k, v in api["alleles_by_uniquename"].items() if v["gene_uniquename"] == CDC2}
rest = set(api["alleles_by_uniquename"]) - mine
ok(len(api["alleles_by_uniquename"]) == 265 and len(mine) == 83
   and all(k.startswith(CDC2 + ":allele-") for k in mine)
   and not any(k.startswith(CDC2 + ":") for k in rest),
   "the API's alleles_by_uniquename holds 265 alleles, 83 of them cdc2's: filter by gene, and "
   "the id each entry carries agrees with the gene it declares")
t5 = p.api_gene("SPBC32F12.15")
ok("alleles_by_uniquename" not in t5 and "single_locus_phenotype" not in t5["cv_annotations"]
   and "multi_locus_phenotype" not in t5["cv_annotations"],
   "on tfb5 the API omits a key rather than sending an empty one: absent is not present-and-zero")
ok(not any(k.endswith("_phenotype") for k in t5["cv_annotations"]),
   "and tfb5 has no phenotype annotation of any kind on the live build either, not just no PHAF row")
ok("name" not in p.api_gene("SPAC1002.20"), "an unnamed gene carries no name key")
e = raises(p.Unknown, lambda: p.api_gene("SPAC1805.17c"), "a gene that does not exist is a 404")
ok("no page for: SPAC1805.17c" in str(e),
   "and it is PomBase's own missing-gene reply that was read, not the status code alone")
raises(p.Unknown, lambda: p.api_gene("SPBC11B10.9"), "SPBC11B10.9 is not SPBC11B10.09")
raises(ValueError, lambda: p.api_gene("cdc2"), "the API door takes systematic ids only")
raises(ValueError, lambda: p.api_gene("spbc11b10.09"),
       "and refuses a lower-case id before asking, because PomBase would answer 404")
for path, why in [("v1/dataset/latest", "the retired v1 path"),
                 ("v2/dataset/2026-12-01", "v2 under a dated dataset instead of latest")]:
    with urllib.request.urlopen(urllib.request.Request(
            f"https://www.pombase.org/api/{path}/data/gene/SPAC1805.17c",
            headers=p.UA), timeout=120) as r:
        ok((r.status, r.headers.get_content_type()) == (200, "text/html"),
           f"{why} answers 200 text/html for a gene that does not exist, so a 200 proves nothing")

# --- stubbed failures: every guard is fed the thing present and wrong ---
real_urlopen, real_files = urllib.request.urlopen, dict(p.FILES)
dest = tempfile.mkdtemp()


class Resp(io.BytesIO):
    taken = 0

    def __init__(self, body, length, status, url):
        super().__init__(body)
        self.status, self.url, self.headers = status, url, {"Content-Length": length}

    def read(self, n=-1):
        block = super().read(n)
        Resp.taken += len(block)
        return block

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.close()


def serve(body, length, status=200, url=p.BASE + p.FILES["names"][0]):
    urllib.request.urlopen = lambda *a, **k: Resp(body, length, status, url)


good = open(p.fetch("names"), "rb").read()
n = str(len(good))
serve(good, n, 206)
raises(p.PombaseError, lambda: p.fetch("names", dest), "a 206 reply carrying the right bytes")
serve(good, "1")
raises(p.PombaseError, lambda: p.fetch("names", dest), "a Content-Length other than the pin")
serve(good, n, 200, "https://example.invalid/gene_IDs_names.tsv")
raises(p.PombaseError, lambda: p.fetch("names", dest), "a reply that arrived from another URL")
serve(good[:-1] + b"X", n)
raises(p.PombaseError, lambda: p.fetch("names", dest), "the pinned size with the wrong sha256")
serve(good + b"X" * 500_000, n)
Resp.taken = 0
raises(p.PombaseError, lambda: p.fetch("names", dest), "a body longer than the pinned size")
ok(Resp.taken <= len(good) + 1, "the read stops one byte past the pinned size")
short = good[:-1]
p.FILES["names"] = real_files["names"][:1] + (len(short) + 1, hashlib.sha256(short).hexdigest()) \
    + real_files["names"][3:]
serve(short, str(len(short) + 1))
raises(p.PombaseError, lambda: p.fetch("names", dest),
       "a body one byte short whose sha256 matches the pin")
p.FILES["names"] = real_files["names"]
urllib.request.urlopen = lambda *a, **k: (_ for _ in ()).throw(urllib.error.URLError("down"))
raises(p.PombaseError, lambda: p.fetch("names", dest), "a network failure is an error, not no data")
ok(os.listdir(dest) == [], "no failed download left anything behind")
path = os.path.join(dest, "misc__gene_IDs_names.tsv")
open(path, "wb").write(good[:-1] + b"X")
serve(good, n)
ok(p.fetch("names", dest) == path and open(path, "rb").read() == good,
   "a cached copy whose sha256 is wrong is fetched again")
open(path + ".json", "w").write('{"url": ')
p.fetch("names", dest)
ok(json.load(open(path + ".json"))["sha256"] == p.FILES["names"][2],
   "a truncated sidecar is rewritten from verified values")
urllib.request.urlopen = real_urlopen

NAMES = ("# Chado database date: stub\ngene_systematic_id\tgene_name\tsynonyms\n"
         "SPBC11B10.09\tcdc2\tcdk1\nSPAC24H6.05\tcdc25\t\n")
ALLELES = ("gene_uniquename\tgene_name\tallele_uniquename\tallele_name\tallele_description"
           "\tallele_type\treferences\n"
           "SPBC11B10.09\tcdc2\tSPBC11B10.09:allele-1\tcdc2delta\tdeletion\tdeletion\tPMID:1\n"
           "SPBC11B10.09\tcdc2\tSPBC11B10.09:allele-6\tcdc2-33\tA177T\tamino_acid_mutation\tPMID:2\n")
PHAF_HEADER = real_files["phaf"][4] + "\n"
PH_DEL = ("PomBase\tSPBC11B10.09\tFYPO:0002061\tdeletion\t\t972 h-\t\t\tcdc2\tcdc2delta\t"
          "\tdeletion\tcell growth assay evidence\t\t\t\t\tPMID:1\t4896\t2020-01-01\n")
PH_TS = ("PomBase\tSPBC11B10.09\tFYPO:0002061\tA177T\tNot assayed or wild type\t972 h-\t\t\tcdc2"
         "\tcdc2-33\t\tamino_acid_mutation\tFlow cytometry data\tFYECO:0000229\thigh\tlow\t\t"
         "PMID:2\t4896\t2021-01-01\n")
GAF_HEADER = ("!gaf-version: 2.2\n!generated-by: stub\n!date-generated: stub\n!URL: stub\n"
              "!contact: stub\n")
GAF_ROW = ("PomBase\tSPBC11B10.09\tcdc2\tenables\tGO:0004693\tPMID:3\tIDA\t\tF\tkinase\tcdk1"
           "\tprotein\ttaxon:4896\t20200101\tPomBase\t\t\n")
FYPO = ("format-version: 1.2\n\n[Term]\nid: FYPO:0002061\n"
        "name: inviable vegetative cell population\n\n")
FYECO = "format-version: 1.2\n\n[Term]\nid: FYECO:0000229\nname: restrictive temperature\n\n"
GO = ("format-version: 1.2\n\n[Term]\nid: GO:0004693\nname: cyclin-dependent protein "
      "serine/threonine kinase activity\nnamespace: molecular_function\n\n")
ORTHO = "SPBC11B10.09\tCDK1|CDK2\n"


def files(**texts):
    """A stub release: each named file holds its text and FILES is pinned to exactly that."""
    d = tempfile.mkdtemp()
    for name, body in texts.items():
        rel, _, _, ncols, header, idcol = real_files[name]
        data = body.encode("utf-8") if isinstance(body, str) else body
        if rel.endswith(".gz"):
            data = gzip.compress(data)
        with open(os.path.join(d, rel.replace("/", "__")), "wb") as f:
            f.write(data)
        p.FILES[name] = (rel, len(data), hashlib.sha256(data).hexdigest(), ncols, header, idcol)
    p._cache.clear()
    return d


def snapshot(**over):
    base = {"names": NAMES, "alleles": ALLELES, "phaf": PHAF_HEADER + PH_DEL + PH_TS,
            "gaf": GAF_HEADER + GAF_ROW, "fypo": FYPO, "fyeco": FYECO, "go": GO,
            "orthologs": ORTHO}
    base.update(over)
    return files(**base)


d = snapshot()
ok(len(p.phenotypes("cdc2", d)) == 2 and len(p.phenotypes_by_allele("cdc2", d)) == 2,
   "a consistent stub release works, and two alleles sharing one FYPO term stay two alleles")
ok([x["allele_id"] for x in p.phenotypes("cdc2", d)] ==
   ["SPBC11B10.09:allele-1", "SPBC11B10.09:allele-6"], "each stub row carries its own allele id")
ok(p.phenotypes("cdc2", d)[1]["penetrance"] == {"raw": "high", "kind": "qualitative",
                                                "percent": None, "words": ("high",)},
   "a qualitative penetrance reads as qualitative")

# text() and rows()
raises(p.PombaseError, lambda: list(p.rows("names", files(names=NAMES.rstrip("\n")))),
       "a file cut mid-line (no final newline)")
raises(p.PombaseError, lambda: list(p.rows("names", files(names=NAMES.replace("\n", "\r\n")))),
       "CRLF line ends")
e = raises(p.PombaseError, lambda: list(p.rows("orthologs", files(orthologs=ORTHO.replace("\n", "\r\n")))),
           "CRLF in a file with no header line to catch it instead")
ok("not newline-terminated LF text" in str(e), "and it is the line-ending check that refused it")
e = raises(p.PombaseError, lambda: list(p.rows("orthologs", files(orthologs=ORTHO.rstrip("\n")))),
           "a file with no header line cut mid-row, which would otherwise parse as a short value")
ok("not newline-terminated LF text" in str(e), "and it is the newline-termination check that refused it")
e = raises(p.PombaseError, lambda: list(p.rows("names", files(
    names=NAMES.encode().replace(b"\tcdk1\n", b"\tcdk\xff\n")))),
           "a byte that is not UTF-8, inside a row that is otherwise the right width")
ok("utf-8" in str(e) or "codec" in str(e), "and it is the decode that refused it, not the row")
unreadable = files(names=NAMES)
os.remove(os.path.join(unreadable, "misc__gene_IDs_names.tsv"))
os.mkdir(os.path.join(unreadable, "misc__gene_IDs_names.tsv"))
e = raises(p.PombaseError, lambda: list(p.rows("names", unreadable)),
           "a cached path that cannot be read as a file")
ok("Is a directory" in str(e) or "directory" in str(e).lower(),
   "and a local-filesystem failure arrives as a PombaseError, not a bare OSError")
raises(p.PombaseError, lambda: p.fetch("names", unreadable),
       "fetch() called directly on that path, where text() is not there to catch it")
raises(p.PombaseError, lambda: list(p.rows("names", files(names=NAMES + "SPAC1.1\tx\n"))),
       "a row with 2 fields where 3 are pinned")
raises(p.PombaseError, lambda: list(p.rows("names", files(names=NAMES + "cdc2\tcdc2\t\n"))),
       "a row whose id column holds a gene name")
raises(p.PombaseError, lambda: list(p.rows("names", files(names=NAMES + "spac1.1\tx\t\n"))),
       "a row whose id column holds a lower-case systematic id")
raises(p.PombaseError, lambda: list(p.rows("names", files(
    names=NAMES.replace("gene_systematic_id\tgene_name\tsynonyms",
                        "gene_systematic_id\tsynonyms\tgene_name")))),
       "a plain header line with two columns swapped")
raises(p.PombaseError, lambda: list(p.rows("phaf", files(
    phaf=PHAF_HEADER.replace("\tPenetrance\tSeverity", "\tSeverity\tPenetrance") + PH_DEL))),
       "a '#' header line with Penetrance and Severity swapped")
raises(p.PombaseError, lambda: list(p.rows("gaf", files(
    gaf=GAF_HEADER.replace("2.2", "2.1") + GAF_ROW))), "a GAF declaring version 2.1")
raises(p.PombaseError, lambda: list(p.rows("orthologs", files(orthologs="SPBC11B10.09(X)\tCDK1\n"))),
       "an orthology row whose pombe id carries a terminus other than N or C")
ok([r[0] for r in p.rows("orthologs", files(orthologs="SPBC405.01(N)\tGART\n"))] ==
   ["SPBC405.01(N)"], "an N-terminus-marked pombe id is accepted")
gz = files(phaf=PHAF_HEADER + PH_DEL)
with open(os.path.join(gz, "pombase-2026-12-01.phaf.gz"), "rb") as f:
    blob = f.read()
p.FILES["phaf"] = real_files["phaf"][:1] + (len(blob), hashlib.sha256(b"x" * len(blob)).hexdigest()) \
    + real_files["phaf"][3:]
raises(p.PombaseError, lambda: list(p.rows("phaf", gz)), "a cached .gz whose sha256 is not the pin")
notgz = files(phaf=PHAF_HEADER + PH_DEL)
with open(os.path.join(notgz, "pombase-2026-12-01.phaf.gz"), "wb") as f:
    f.write(b"not gzip at all\n")
p.FILES["phaf"] = real_files["phaf"][:1] + (16, hashlib.sha256(b"not gzip at all\n").hexdigest()) \
    + real_files["phaf"][3:]
e = raises(p.PombaseError, lambda: list(p.rows("phaf", notgz)), "a .gz file that is not gzip")
ok("gzip" in str(e).lower(), "and the refusal names gzip rather than blaming the text")
p.FILES["phaf"] = real_files["phaf"]
d = snapshot()
gen = p.rows("names", d)
real_fetch, swapped = p.fetch, os.path.join(d, "misc__gene_IDs_names.tsv")


def _swap(name, dest=None):
    """Change one byte in place after fetch has verified the file: same size, different bytes."""
    with open(swapped, "r+b") as f:
        f.seek(-3, os.SEEK_END)
        f.write(b"9")
    return swapped


p.fetch = _swap
e = raises(p.PombaseError, lambda: next(gen),
           "a cached file whose bytes changed after it was verified, at the same size")
ok("changed after it was verified" in str(e), "and the error says the file changed, not that a row is bad")
os.mkdir(os.path.join(d, "vanished"))
p.fetch = lambda name, dest=None: os.path.join(d, "vanished")
e = raises(p.PombaseError, lambda: p.text("names", d),
           "a verified path that text() then cannot open as a file")
ok("directory" in str(e).lower(), "and that failure too arrives as a PombaseError")
p.fetch = real_fetch

# obo()
raises(p.PombaseError, lambda: p.obo("fypo", files(fypo=FYPO + "[Term]\nname: nameless\n\n")),
       "a [Term] stanza with no id")
raises(p.PombaseError, lambda: p.obo("fypo", files(fypo=FYPO + FYPO.split("\n\n", 1)[1])),
       "a term id that appears twice")
raises(p.PombaseError, lambda: p.obo("fypo", files(fypo="format-version: 1.2\n")),
       "an OBO file with no [Term] stanzas")
raises(p.PombaseError, lambda: p.obo("fypo", files(fypo=FYPO + "[Typedef\n")),
       "a stanza header cut off mid-line, in a stanza kind the parser would otherwise skip")
ok(p.obo("fypo", files(fypo=FYPO + "[Term]\nid: FYPO:0000001\nis_a: FYPO:0002061\n\n")
         )["FYPO:0000001"][0] is None, "a term with no name line reads as None, not as a name")

# tables()
raises(p.PombaseError, lambda: p.tables(snapshot(names=NAMES + "SPBC11B10.09\tcdc2\t\n")),
       "a systematic id listed twice in gene_IDs_names")
raises(p.PombaseError, lambda: p.tables(snapshot(names=NAMES.replace("\tcdk1", "\tcdk1, cdc28"))),
       "a synonym padded with a space")
raises(p.PombaseError, lambda: p.tables(snapshot(
    alleles=ALLELES.replace("SPBC11B10.09:allele-1\t", "SPAC24H6.05:allele-1\t"))),
       "an allele id whose gene prefix is not its gene")
raises(p.PombaseError, lambda: p.tables(snapshot(
    alleles=ALLELES + "SPBC11B10.09\tcdc2\tSPBC11B10.09:allele-6\tcdc2-33x\tA177T\tunknown\t\n")),
       "an allele id that appears twice")
raises(p.PombaseError, lambda: p.tables(snapshot(
    alleles=ALLELES + "SPBC11B10.09\tcdc2\tSPBC11B10.09:allele-9\tcdc2-33\tA177T\tunknown\t\n")),
       "two allele ids sharing one (gene, allele name)")
raises(p.PombaseError, lambda: p.tables(snapshot(
    alleles=ALLELES.replace("\tamino_acid_mutation\t", "\t\t"))), "an allele with no type")

# resolve()
d = snapshot(names=NAMES + "SPAC1.1\t\tcdk1\n")
e = raises(p.Ambiguous, lambda: p.gene("cdk1", d), "a synonym shared by two genes is refused")
ok(e.genes == ("SPAC1.1", "SPBC11B10.09"), "the shared-synonym refusal names both genes")
d = snapshot(names=NAMES + "SPAC1.1\tcdk1\t\n")
ok(p.gene("cdk1", d)["systematic_id"] == "SPAC1.1",
   "a standard name wins over another gene's identical synonym")
raises(ValueError, lambda: p.resolve(123), "a non-string query is a caller error")
raises(ValueError, lambda: p.resolve(""), "an empty query is a caller error")

# quantity()
ok(p.quantity("")["kind"] == "not recorded" and p.quantity("")["percent"] is None,
   "an empty penetrance cell is 'not recorded', not zero")
ok(p.quantity("50") == {"raw": "50", "kind": "percent", "percent": 50.0, "words": ()},
   "an exact percentage parses to a number")
ok(p.quantity(">30")["percent"] is None and p.quantity(">30")["kind"] == "inexact percent",
   ">30 is an inexact percentage and never becomes 30")
ok(p.quantity("60-70")["percent"] is None and p.quantity("~10")["percent"] is None,
   "a range and an approximation never become numbers either")
ok(p.quantity("variable severity,high")["words"] == ("variable severity", "high"),
   "a severity cell holding two values keeps both")
raises(p.PombaseError, lambda: p.quantity("mostly"),
       "a penetrance spelling in none of the known forms is an error, not a silent None")
raises(p.PombaseError, lambda: p.quantity("~"),
       "a bare ~ carries no number and is refused rather than read as one")
raises(p.PombaseError, lambda: p.quantity("30%"),
       "a trailing % is a spelling this release does not use, so it is refused, not stripped")

# phenotypes()
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_DEL.replace("PomBase\t", "SGD\t", 1))),
       "a PHAF row whose database name is not PomBase")
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_DEL.replace("\t4896\t", "\t4897\t"))),
       "a PHAF row for S. japonicus (taxon 4897) in the S. pombe file")
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_DEL.replace("\tPMID:1\t", "\tdoi:10.1000/x\t"))),
       "a PHAF row whose reference is not a PMID")
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_DEL.replace("FYPO:0002061", "FYPO:9999999"))),
       "a FYPO id that is not a term in the ontology file")
e = raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_DEL.replace("FYPO:0002061", "GO:0002061"))),
           "a GO id in the FYPO column")
ok("is not a term in " + p.FILES["fypo"][0] in str(e),
   "and the term lookup is what refused it, by name: a wrong-ontology id is not a key either")
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    fypo="format-version: 1.2\n\n[Term]\nid: FYPO:0002061\nis_a: FYPO:0000001\n\n")),
       "a FYPO term used by a row but carrying no name")
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_TS.replace("FYECO:0000229", "FYECO:9999999"))),
       "a condition that is not an FYECO term")
e = raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_TS.replace("FYECO:0000229", "GO:0005634"))),
           "a GO id in the condition column")
ok("is not a term in " + p.FILES["fyeco"][0] in str(e),
   "and that refusal names fyeco.obo, so a swapped column cannot pass as a condition")
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_TS.replace("FYECO:0000229", "FYECO:0000229 "))),
       "a condition padded with a trailing space")
raises(p.PombaseError, lambda: list(p.rows("names", files(names="# Chado database date: stub\n"))),
       "a file that is nothing but its comment line, with no header after it")
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_TS.replace("\tcdc2-33\t", "\t\t"))), "a PHAF row with a blank allele name")
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_TS.replace("\tFlow cytometry data\t", "\t\t"))),
       "a PHAF row with no evidence")
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_TS.replace("\tamino_acid_mutation\t", "\tdeletion\t"))),
       "an allele whose type disagrees with all-allele-details.tsv")
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_TS.replace("\thigh\tlow\t", "\tmostly\tlow\t"))),
       "an unreadable penetrance inside a real row")
# Two rows that name one allele but describe two different mutations would be merged into one
# allele carrying one id. Both the catalog and the other rows are consulted.
raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    phaf=PHAF_HEADER + PH_TS.replace("\tA177T\t", "\tG146D\t", 1))),
       "a PHAF row describing cdc2-33 as G146D where the catalog says A177T")
NO_CAT = ALLELES.replace(
    "SPBC11B10.09\tcdc2\tSPBC11B10.09:allele-6\tcdc2-33\tA177T\tamino_acid_mutation\tPMID:2\n", "")
e = raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    alleles=NO_CAT,
    phaf=PHAF_HEADER + PH_TS + PH_TS.replace("\tA177T\t", "\tG146D\t", 1))),
           "two rows naming one allele the catalog does not list, describing two mutations")
ok("another PHAF row" in str(e),
   "and the refusal says it was the other row it disagreed with, not the catalog")
e = raises(p.PombaseError, lambda: p.phenotypes("cdc2", snapshot(
    alleles=NO_CAT,
    phaf=PHAF_HEADER + PH_TS + PH_TS.replace("\tamino_acid_mutation\t", "\tunknown\t", 1))),
           "two rows naming one unlisted allele with two different allele types")
ok(len(p.phenotypes("cdc2", snapshot(alleles=NO_CAT, phaf=PHAF_HEADER + PH_TS + PH_TS))) == 2,
   "while two rows that agree on the mutation stay two rows of one allele")
d = snapshot(alleles=ALLELES.replace(
    "SPBC11B10.09\tcdc2\tSPBC11B10.09:allele-6\tcdc2-33\tA177T\tamino_acid_mutation\tPMID:2\n", ""))
out = p.phenotypes("cdc2", d)
ok(len(out) == 2 and out[1]["allele_id"] is None and "all-allele-details" in out[1]["allele_id_missing"],
   "an allele the details file omits keeps its row and says why it has no id")
raises(p.Unknown, lambda: p.phenotypes("notagene", snapshot()),
       "phenotypes of an unknown gene raise, they do not come back empty")
ok(p.phenotypes("cdc25", snapshot()) == [],
   "phenotypes of a known gene with no row come back empty")

# go_annotations()
raises(p.PombaseError, lambda: p.go_annotations("cdc2", snapshot(
    gaf=GAF_HEADER + GAF_ROW.replace("GO:0004693", "GO:9999999"))),
       "a GO id that is not a term in go-basic.obo")
e = raises(p.PombaseError, lambda: p.go_annotations("cdc2", snapshot(
    gaf=GAF_HEADER + GAF_ROW.replace("GO:0004693", "FYPO:0002061"))),
           "an FYPO id in the GO id column")
ok("is not a term in " + p.FILES["go"][0] in str(e),
   "and that refusal names go-basic.obo rather than letting a wrong-ontology id through")
raises(p.PombaseError, lambda: p.go_annotations("cdc2", snapshot(
    gaf=GAF_HEADER + GAF_ROW.replace("PomBase\t", "SGD\t", 1))),
       "a GAF row whose database name is not PomBase")
raises(p.PombaseError, lambda: p.go_annotations("cdc2", snapshot(
    gaf=GAF_HEADER + GAF_ROW.replace("\tIDA\t", "\tida\t"))),
       "a GAF row whose evidence code is not an upper-case code")
raises(p.PombaseError, lambda: p.go_annotations("cdc2", snapshot(
    gaf=GAF_HEADER + GAF_ROW.replace("\tF\t", "\tX\t"))),
       "a GAF row whose aspect letter is none of C, P or F")
raises(p.PombaseError, lambda: p.go_annotations("cdc2", snapshot(
    gaf=GAF_HEADER + GAF_ROW.replace("\tF\t", "\tP\t"))),
       "a molecular_function term annotated in aspect P")
raises(p.PombaseError, lambda: p.go_annotations("cdc2", snapshot(
    gaf=GAF_HEADER + GAF_ROW.replace("\tenables\t", "\t\t"))),
       "a GAF 2.2 row with an empty relation qualifier")
raises(p.PombaseError, lambda: p.go_annotations("cdc2", snapshot(
    gaf=GAF_HEADER + GAF_ROW.replace("\tPomBase\t\t\n", "\t\t\t\n"))),
       "a GAF row with no assigned_by")
raises(p.PombaseError, lambda: p.go_annotations("cdc2", snapshot(
    gaf=GAF_HEADER + GAF_ROW.replace("taxon:4896", "taxon:4897"))),
       "a GAF row for the wrong taxon")
neg = p.go_annotations("cdc2", snapshot(gaf=GAF_HEADER + GAF_ROW.replace("\tenables\t", "\tNOT|enables\t")))
ok(neg[0]["negated"] is True and neg[0]["relation"] == "enables",
   "NOT|enables is read as a negated 'enables', not as a relation called NOT|enables")
ok(p.go_annotations("cdc25", snapshot()) == [], "a known gene with no GO row comes back empty")

# human_orthologs()
raises(p.PombaseError, lambda: p.human_orthologs("cdc2", snapshot(orthologs="SPBC11B10.09\tCDK1!\n")),
       "an ortholog symbol with a character the format does not allow")
raises(p.PombaseError, lambda: p.human_orthologs("cdc2", snapshot(orthologs="SPBC11B10.09(N)\tNONE\n")),
       "a terminus-marked row that is also NONE")
multi = p.human_orthologs("cdc2", snapshot(orthologs="SPBC11B10.09\tCIAO1(C)+NUBP2(N)\n"))
ok(multi["orthologs"] == (({"symbol": "CIAO1", "terminus": "C"},
                           {"symbol": "NUBP2", "terminus": "N"}),),
   "CIAO1(C)+NUBP2(N) is one ortholog group of two human genes, not two groups")
ok(p.human_orthologs("cdc2", snapshot(orthologs="SPBC11B10.09\tCDK1|CDK2\n"))["orthologs"] ==
   (({"symbol": "CDK1", "terminus": None},), ({"symbol": "CDK2", "terminus": None},)),
   "CDK1|CDK2 is two alternative ortholog groups")
raises(p.NotAssessed, lambda: p.human_orthologs("cdc25", snapshot()),
       "a gene the stub orthology file omits is NotAssessed")

# api_gene()
real_urlopen2 = urllib.request.urlopen


API_URL = f"https://www.pombase.org/api/v2/dataset/latest/data/gene/{CDC2}"
ELSEWHERE = f"https://pombase.example.invalid/api/v2/dataset/latest/data/gene/{CDC2}"


class ApiResp(io.BytesIO):
    def __init__(self, body, status, ctype, url):
        super().__init__(body)
        self.status, self.url = status, url

        class H:
            def get_content_type(self_inner):
                return ctype
        self.headers = H()

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.close()


def api_serve(body, status=200, ctype="application/json", url=API_URL):
    urllib.request.urlopen = lambda *a, **k: ApiResp(body, status, ctype, url)


def api_fail(code, body, ctype="text/plain", url=API_URL):
    """PomBase's reply when it is not a 200: a status, a body and the URL it came from."""
    headers = None
    if ctype is not None:
        headers = email.message.Message()
        headers["Content-Type"] = ctype
    urllib.request.urlopen = lambda *a, **k: (_ for _ in ()).throw(
        urllib.error.HTTPError(url, code, "stub", headers, io.BytesIO(body)))


api_serve(b'{"uniquename": "SPBC11B10.09"}', 200, "text/html")
raises(p.PombaseError, lambda: p.api_gene(CDC2),
       "a 200 labelled text/html whose body is nonetheless the right JSON")
api_serve(b"<!doctype html>", 200, "text/html")
raises(p.PombaseError, lambda: p.api_gene(CDC2), "a 200 that is HTML rather than JSON")
api_serve(b'{"uniquename": "SPBC11B10.09"}', 203)
raises(p.PombaseError, lambda: p.api_gene(CDC2), "a 203 carrying a correct-looking body")
api_serve(b'{"uniquename": "SPBC11B10.09"}', url=ELSEWHERE)
e = raises(p.PombaseError, lambda: p.api_gene(CDC2),
           "a 200 whose JSON answers for the right gene but arrived from another host")
ok("arrived from" in str(e), "and the refusal names the URL it arrived from")
api_serve(b'{"uniquename": "SPAC24H6.05"}')
raises(p.PombaseError, lambda: p.api_gene(CDC2), "a JSON body answering for another gene")
api_serve(b'["SPBC11B10.09"]')
raises(p.PombaseError, lambda: p.api_gene(CDC2), "a JSON list where an object is expected")
api_serve(b"{not json")
raises(p.PombaseError, lambda: p.api_gene(CDC2), "a body that is not JSON")
# Only PomBase's own missing-gene reply is absence. Everything else labelled 404 is a failure.
api_fail(404, f"{p.MISSING_GENE}{CDC2}".encode())
raises(p.Unknown, lambda: p.api_gene(CDC2), "PomBase's own 404 body is the gene being absent")
api_fail(404, b"<!doctype html><title>404 Not Found</title>", "text/html")
raises(p.PombaseError, lambda: p.api_gene(CDC2), "an HTML 404 page is a failure, not an absence")
api_fail(404, f"{p.MISSING_GENE}{CDC2}".encode(), url=ELSEWHERE)
raises(p.PombaseError, lambda: p.api_gene(CDC2),
       "and PomBase's own 404 body from another host is a failure too")
api_fail(404, f"{p.MISSING_GENE}SPAC24H6.05".encode())
raises(p.PombaseError, lambda: p.api_gene(CDC2), "a 404 naming a gene we did not ask about")
api_fail(404, f"{p.MISSING_GENE}{CDC2}".encode(), "application/json")
raises(p.PombaseError, lambda: p.api_gene(CDC2),
       "a 404 carrying the right text under the wrong Content-Type")
api_fail(404, b"", None)
raises(p.PombaseError, lambda: p.api_gene(CDC2), "a 404 with no Content-Type and no body")
api_fail(503, b"busy")
raises(p.PombaseError, lambda: p.api_gene(CDC2), "a 503 is an error, never an empty gene")
api_fail(410, f"{p.MISSING_GENE}{CDC2}".encode())
raises(p.PombaseError, lambda: p.api_gene(CDC2),
       "a 410 carrying PomBase's missing-gene text is still not a 404")
urllib.request.urlopen = real_urlopen2

p.FILES.clear()
p.FILES.update(real_files)
p._cache.clear()
print(f"\nall {n_ok} checks passed")
PYEOF
python3 -I tryit.py
```
Expect 202 `ok` lines ending in `all 202 checks passed`. Two cold runs in an empty directory on
2026-12-19 took 161 and 193 seconds, most of it the 50 MiB download. Each of 97 single-change
mutations of the helper — one guard weakened, re-aimed or removed at a time — makes this suite
fail.

## Sources

- PomBase: https://www.pombase.org
- Terms of use: https://www.pombase.org/about/terms-of-use
- Datasets and release index: https://www.pombase.org/datasets and
  https://www.pombase.org/data/releases/
- PHAF column definitions, including Penetrance and Severity:
  https://www.pombase.org/documentation/phenotype-data-bulk-upload-format
- Release read here: https://www.pombase.org/data/releases/pombase-2026-12-01/
- Gene Ontology citation policy and licence: https://geneontology.org/docs/go-citation-policy/
- Carme P, Rutherford K, Bähler J, Mata J, Wood V (2026) PomBase in 2026: expanding knowledge,
  modeling connections. *Genetics* 232:iyag001. doi:10.1093/genetics/iyag001. PMID 41518600.
- Harris MA, Lock A, Bähler J, Oliver SG, Wood V (2013) FYPO: the fission yeast phenotype
  ontology. *Bioinformatics* 29:1671-1678. doi:10.1093/bioinformatics/btt266. PMID 23658422.
