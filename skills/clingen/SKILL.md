---
name: clingen
description: Look up ClinGen expert curations (CC0) — gene–disease validity with MONDO id, inheritance and date; dosage sensitivity per gene and per region with GRCh38/37 intervals, so a CNV interval returns the genes it spans and their scores; the recurrent-CNV map; the clinical-actionability index; and Allele Registry CA ids. Not clinical advice.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.1.0
tags: [public-data, human-genetics, rare-disease, variant-effect, genomic-intervals]
covers: [clingen, clinical genome resource, gene-disease validity, gcep, expert panel, definitive, refuted, no known disease relationship, mondo, mode of inheritance, dosage sensitivity, haploinsufficiency, triplosensitivity, copy number variant, cnv, recurrent cnv, isca, dosage score, clinical actionability, allele registry, canonical allele id, hgvs, vcf, grch38, grch37, clinvar, cftr, brca1, scn1a, rare disease]
papers: [PMID:26014595, doi:10.1016/j.gim.2024.101228, PMID:28552198, PMID:31690835, PMID:30311374]
access: [open]
datasets: [https://search.clinicalgenome.org/kb/gene-validity/download, https://search.clinicalgenome.org/kb/gene-dosage/download, https://ftp.clinicalgenome.org/ClinGen_gene_curation_list_GRCh38.tsv, https://ftp.clinicalgenome.org/ClinGen_region_curation_list_GRCh38.tsv, https://ftp.clinicalgenome.org/ClinGen_haploinsufficiency_gene_GRCh38.bed, https://ftp.clinicalgenome.org/ClinGen_recurrent_CNV_V2.1-hg38.bed, https://actionability.clinicalgenome.org/ac/Adult/api/summ, https://reg.clinicalgenome.org/allele/CA000713, "https://reg.clinicalgenome.org/allele?hgvs=NC_000017.11:g.43094464del", "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=nuccore&id=NC_000017.11&seq_start=43094463&seq_stop=43094463&rettype=fasta&retmode=text"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: ClinGen gene-validity and dosage downloads with FILE CREATED 2026-12-19 (3,764 validity curations, 1,720 dosage genes) / ClinGen FTP index (32 files) and archive index (2,208 dated directories) and the GRCh38 and GRCh37 gene and region curation lists generated 19 Dec 2026 (1,553 and 1,555 gene rows, 516 region rows each build), all eight dosage BEDs (1,552 / 1,345 / 352 / 92 rows on GRCh38) and ClinGen_recurrent_CNV_V2.1-hg38.bed (181 rows) and -hg37.bed (190) / actionability summ feeds for Adult (156 documents) and Pediatric (136), their scored TSV exports, and the per-document routes / ClinGen Allele Registry API (x-car-version 5.1.1) / NCBI efetch on NC_000017.11 and NC_000017.10 / Python 3.14.6 standard library / macOS arm64, no key
  executed: 7
  unverified: 0
---

# ClinGen — expert gene–disease validity, dosage sensitivity, actionability and canonical allele ids

The Clinical Genome Resource (ClinGen) is an NIH-funded programme whose expert panels
publish structured judgements about genes and variants. This skill covers three of its
public resources:

- **Gene–disease validity:** how strong the evidence is that variation in a gene causes a
  disease, classified by a Gene Curation Expert Panel (GCEP) against a written standard
  operating procedure (SOP).
- **Dosage sensitivity:** whether losing one copy (haploinsufficiency) or gaining one
  (triplosensitivity) of a gene — or of a multi-gene region — is an established disease
  mechanism, with the interval each rating applies to on GRCh38 and GRCh37, and ClinGen's map of
  the recurrent CNVs and the breakpoints that flank them.
- **Clinical actionability:** which gene–condition pairs an expert panel has assessed for whether
  an intervention changes the outcome. This skill retrieves the index of those assessments, and
  the section below says why it stops there.
- **The Allele Registry:** a canonical allele id (`CA…`) for a nucleotide variant, with its
  HGVS on each reference sequence and links to ClinVar and dbSNP. It is the join key across
  variant resources.

**This skill retrieves published curations. It gives no clinical advice**, and a
classification here is not a diagnosis or a recommendation about a patient. Curations change
as evidence accumulates: always report the classification with its date and the file's
`FILE CREATED` date.

## Terms of use

**Curations.** ClinGen's [terms of use](https://clinicalgenome.org/docs/terms-of-use/) put all
curated content under the **CC0 1.0 Universal Public Domain Dedication**, which allows any use,
including commercial use. ClinGen asks for attribution and the date accessed, for example:
"The following curated content was obtained from the Clinical Genome Resource
(www.clinicalgenome.org): Gene-Disease Validity classifications, accessed 2026-12-19."
Cite the programme paper (Rehm et al. 2015, PMID:26014595) and, for each curation, its
expert panel.

**That page is the only place the CC0 statement appears.** On 2026-12-19 the FTP `README`, the
`#` metadata lines of both curation list TSVs, the title block of both download CSVs, the `track`
lines of the BEDs and the actionability JSON carried no licence text of any kind. So the grant
rests on the terms page, which names exactly the three data types this skill reads — "Curated
content (e.g. gene-disease validity, dosage sensitivity and clinical actionability)" — and
nothing in the download tree contradicts it.

**What ClinGen does not own.** The CC0 dedication covers *curated content*. ClinGen's
[data attribution page](https://clinicalgenome.org/tools/clingen-website-faq/attribution/)
lists the outside sources its website also displays — ClinPGx, DECIPHER's %HI, gnomAD's pLI and
LOEUF, HGNC, MONDO, MANE, NCBI and UniProt — and for one of them states: "The OMIM® database,
which has been obtained through a license from the Johns Hopkins University, owns the copyright
thereto." So every download this skill reads was checked column by column on 2026-12-19:

- The **validity** and **dosage** CSVs, and the FTP **TSVs** and **BEDs**, hold only the columns
  listed in the tables below: ClinGen's scores, its wording for them, dates, the PMIDs it cites,
  its report URLs, and gene and disease identifiers (HGNC, NCBI Gene, MONDO). None of them
  carries DECIPHER's %HI, gnomAD's pLI or LOEUF, or a UniProt description — those are on the
  gene pages, which this skill does not read.
- The **actionability** feed is the exception, and the one place this skill removes something
  rather than passing it on. All 334 disease entries in the Adult feed and all 340 in the
  Pediatric one carry an OMIM MIM number, and the `label` beside it, where there is one — 330 of
  the Adult 334 and all 340 Pediatric — is OMIM's preferred title: 322 and 332 of those entirely
  in capitals, the other 16 capitals around a `CoA` or a `cblA`. ClinGen's own title for the same
  document is none of those: not one of the 292 is in that form. The feed also carries `geneOmim`
  on every gene entry and `disOmim` inside every outcome scoring block.

  So `strip_omim()` removes `omim`, `geneOmim`, `disOmim` and the `label` beside them **before
  the body is parsed**, which puts the removal ahead of every output rather than only in front
  of the return value: the cached file is the stripped body, its sidecar says so, and no error
  message can quote a field that is no longer there. `actionability()` returns ClinGen's title
  and the MONDO id. If you need the OMIM title or MIM number, take it from OMIM under OMIM's
  terms. The gene curation list carries one OMIM identifier too — FUS's haploinsufficiency
  disease id is `OMIM:1` — and `dosage_list()` returns it as the bare prefix `OMIM:`.

The ClinGen logo is also excluded: it "cannot be used without prior approval of the ClinGen
Steering Committee". Don't embed it.

**Allele Registry.** The registry's own terms of use aren't stated anywhere we could find
(re-checked 2026-12-19; reg.clinicalgenome.org redirects to a landing page with no licence text,
and `/terms` is a 404), and ClinGen's terms
above name *curated content*, not registry records. So this skill treats registry records
as identifiers to look up, link and cite (Pawliczek et al. 2018, PMID:30311374), not as a
dataset to redistribute in bulk. Per-variant lookups, as shown here, are the registry's
documented public use.

**Reference bases.** NCBI efetch serves RefSeq sequence under NCBI's policy, which places no
restrictions on use or distribution.

## The data model

**Gene–disease validity** (one row per curation report):

| Field | Meaning |
|---|---|
| `hgnc_id` | The gene, as an HGNC id. **Join on this, never on the symbol**, since symbols change. |
| `mondo_id` | The disease as a MONDO id, with ClinGen's label for it. |
| `moi` | Mode of inheritance: `AD`, `AR`, `XL`, `SD` (semidominant), `MT` (mitochondrial), `UD` (undetermined). |
| `classification` | Exactly as published: `Definitive`, `Strong`, `Moderate`, `Limited`, `Disputed`, `Refuted`, or `No Known Disease Relationship`. |
| `sop` | The SOP version the curation followed (`SOP4` … `SOP12`). Classifications under different SOPs used different evidence rules. |
| `classification_date`, `gcep`, `report` | When it was classified, by which panel, and the public report. The report URL identifies the curation. |

A gene can have several curations: different diseases, different inheritance modes, or even
the same disease, mode and panel curated more than once. `validity()` returns them all; never
collapse them to one "verdict" per gene. Each report URL appears once.

**Dosage sensitivity** (one row per gene in the gene file). The two columns are ClinGen's
evidence statements, verbatim. The helper adds ClinGen's numeric score for each:

| Score | Haploinsufficiency (or the matching triplosensitivity) statement |
|---|---|
| 0 | No Evidence for … |
| 1 | Little Evidence for … |
| 2 | Emerging Evidence for … (ClinGen also calls this "some evidence") |
| 3 | Sufficient Evidence for … |
| 30 | Gene Associated with Autosomal Recessive Phenotype |
| 40 | Dosage Sensitivity Unlikely for … |

`Not yet evaluated` is a status, not a score, and its `haplo_score` or `triplo_score` is `None`.
A score of 0 means ClinGen *evaluated* the gene and found no evidence, which is different.

**Dosage sensitivity with coordinates** (`dosage_list`). The CSV above carries no interval and no
regions. ClinGen's FTP directory carries the same curation programme with both, on GRCh38 and
GRCh37:

| Field | Meaning |
|---|---|
| `key` | The gene symbol, or the region's `ISCA-…` id. |
| `ncbi_gene_id` (genes) | The gene's NCBI Gene id. **The stable key in these files is this, not the symbol.** |
| `region_name` (regions) | ClinGen's name for the region. |
| `cytoband` | ClinGen's band. It can be empty, it can name two bands for a pseudoautosomal gene, and on one region it names a different chromosome from the coordinates. |
| `location` | `(chrom, start0, end0)`, 0-based half-open, or `None` where ClinGen writes the literal `tbd`. |
| `haplo_score`, `triplo_score` | ClinGen's score on each axis, or `None`. |
| `haplo_evaluated`, `triplo_evaluated` | Whether ClinGen recorded a score on that axis at all. |
| `haplo_description`, `triplo_description` | ClinGen's wording, checked against the score. |
| `haplo_pmids`, `triplo_pmids` | Up to six PMIDs per axis — the evidence ClinGen cites. |
| `haplo_disease_id`, `triplo_disease_id` | A MONDO id, or `None` where ClinGen records none. One gene row is not a MONDO id — FUS's haploinsufficiency disease id is `OMIM:1` — and that one comes back as the bare prefix `OMIM:`, because the identifier is OMIM's and not ClinGen's to pass on. Check the prefix before using the value. |
| `date_evaluated`, `build` | When ClinGen last evaluated the row, and which build the interval is on. |

**The FTP files word the same scores differently from the CSV**, so the two cannot be compared as
strings — only as numbers:

| Score | FTP wording | CSV wording (haploinsufficiency) |
|---|---|---|
| 0 | No evidence available | No Evidence for Haploinsufficiency |
| 1 | Little evidence for dosage pathogenicity | Little Evidence for Haploinsufficiency |
| 2 | Some evidence for dosage pathogenicity | Emerging Evidence for Haploinsufficiency |
| 3 | Sufficient evidence for dosage pathogenicity | Sufficient Evidence for Haploinsufficiency |
| 30 | Gene associated with autosomal recessive phenotype | Gene Associated with Autosomal Recessive Phenotype |
| 40 | Dosage sensitivity unlikely | Dosage Sensitivity Unlikely for Haploinsufficiency |

**30 and 40 are sentinels, not magnitudes.** 30 says the gene's phenotype is recessive, so losing
one copy is not expected to matter; 40 says ClinGen looked and decided dosage sensitivity is
unlikely. Sorting or thresholding on the number puts both above "sufficient evidence" and
inverts the conclusion. The helper returns ClinGen's number unchanged and does not rank the
scores; if you need an ordering, write one that treats 30 and 40 as statuses rather than as
values above 3.

**Three facts, three different results.** Score 0 ("No evidence available") and score 40
("Dosage sensitivity unlikely") both mean ClinGen *evaluated* the gene, and `haplo_evaluated` is
`True` for both — but they are not the same answer, and calling either one "negative" loses the
difference: 0 records that no evidence has been reported, and 40 that ClinGen weighed what was
reported and judged dosage sensitivity unlikely. `None` with `evaluated` `False` means ClinGen
recorded no score on that axis. A
gene ClinGen has never curated is not in the file at all, so `overlapping()` cannot return it —
RBM8A, which has a `Definitive` validity curation for thrombocytopenia-absent radius syndrome, is
in neither dosage file. Collapsing any pair of the three into "no data" loses the finding.

Three unscored states are in the live files and none of them is in ClinGen's FTP `README`: the
literal `Not yet evaluated`, a score of `-1` with an empty description, and an empty score with
an empty description. All three parse to `score None, evaluated False`. A fourth value raises
`LayoutChanged` instead of being guessed at.

**The TSV and the BED differ by one base, by design.** The TSV's `Genomic Location` is 1-based
and inclusive on both ends; the BEDs give the same interval 0-based and half-open, so a BED start
is one less than the TSV start and the ends are equal. `dosage_list()` and `dosage_bed()` both
return the 0-based half-open form, and `overlapping()` takes the 1-based inclusive form, because
that is how ClinGen writes a location and how a CNV is reported. Passing a TSV string to a BED
tool shifts every interval by a base.

**The BEDs are not mirrors of the TSV.** A BED has one score column, so a gene ClinGen has not
evaluated on that axis has no row in that axis's BED, and the undocumented `-1` arrives as an
empty score. Use the TSV to tell "not evaluated" from "evaluated and negative"; use a BED when
you want a file for `bedtools` or a genome browser.

**The two gene BEDs are the same genes at the same coordinates with different scores**, so a
body read on the wrong axis returns a real-looking number that is the other axis's answer. AGRN
is `chr1 1020119 1056116 AGRN 30` in the haploinsufficiency file and
`chr1 1020119 1056116 AGRN 0` in the triplosensitivity one. Nothing in the rows tells them
apart; the track name does, so `dosage_bed()` requires each file to carry its own
(`ClinGen Gene Curation Haploinsufficiency Scores`, and three more) and refuses the others.

**Because they are the same curation set in two shapes, each file can see what the other is
missing.** `cross_check()` matches every BED row to a curation-list row with the same interval
and the same score, and requires every curation-list row with no BED row to be one ClinGen has
not evaluated on that axis. On 2026-12-19 that was 1,552 matched and 1 unevaluated (MAP1B) for
haploinsufficiency on GRCh38, and 1,345 matched and 208 unevaluated for triplosensitivity. It
is the only check here that can catch a complete row dropped from the middle of a file: see
"Get the files".

**Chromosome names are not consistently cased.** The unlikely-region BEDs carry `Chr14` and
`Chr2`, and the recurrent-CNV BED carries `chrx` on 14 of its 181 rows. A case-sensitive match
drops those rows silently, so the helper folds the case and then checks the chromosome against
the build.

**Most curated regions are benign population regions.** Of the 516 GRCh38 region rows, 429 are
named "… population region", 246 carrying a `gnomAD-SV` identifier and 183 a
`DGV_Gold_Standard_June_2021_gssv…` one, and 359 score 40 for haploinsufficiency. A region being
in the file says nothing; read its score.

**The recurrent-CNV BED holds two kinds of row.** Orange rows are the recurrent regions and
black rows (`itemRgb` `0,0,0`) are the segmental-duplication breakpoints that flank them — on
GRCh38, 80 and 101 of the 181 rows on 2026-12-19. The colour is the only thing that tells them
apart, and the helper reports it as `kind`: 35 of the 101 GRCh38 breakpoint rows are named "BP…"
and the rest "<band> proximal breakpoint", "LCR …" or "D-REP". The file's `score` and `strand`
columns carry nothing, and the helper refuses the file if either starts to.

**The version is in the filename and nowhere else.** `recurrent_cnvs()` resolves it from the
directory index, because releases prune files and a pinned URL eventually 404s — ClinGen's FTP
`README` says as much, and announced on 18 March 2026 that V2.0 would stay "for the short term".
Do not take the version from the track line inside the file: on 2026-12-19
`ClinGen_recurrent_CNV_V2.1-hg38.bed` announces itself as `ClinGen_recurrent_CNV_V2.0-hg38`, and
the GRCh37 file of the same version calls itself `ClinGen Recurrent CNV` with no version in it
at all. `listing()` caches the index like every other file, so a cached index keeps resolving to
the version that was newest when you fetched it: delete the cache, or pass a fresh `cache_dir`,
when you want to pick up a release.

**And the two builds' recurrent-CNV files are not the same shape.** GRCh38 puts the column header
on its own `#` line and names the track after the file. GRCh37 glues the header onto the track
line after a run of tabs, calls the track `ClinGen Recurrent CNV` with no version in it, sets
`db="hg19"` where the filename for that same file says `hg37`, and uses two shades of orange for
the regions where GRCh38 uses one — so a parser that hard-codes `255,111,0` loses four GRCh37
regions. Both files are CRLF, so split on lines rather than on `\n`. On 2026-12-19 the GRCh38
file held 80 regions and 101 breakpoints and the GRCh37 file 85 and 105.

A BED's `db=` is the other place the two builds are spelled inconsistently: every dosage BED says
`db=hg19` for GRCh37, while the recurrent-CNV *filenames* say `hg37` and the TSV build line says
`GRCh37 (hg19)`. And the two recurrent-CNV files name their build in different places and nowhere
in common — the GRCh38 file carries no `db=` at all and says `hg38` only inside its track name,
the GRCh37 file says `db="hg19"` and carries no build in its name. So `parse_cnv_bed()` checks
every build token on the track line rather than one attribute: at least one, and every one of
them a spelling of the build asked for. A line saying `db=hg19` with `hg38` in its description
names two builds and is refused; `db=hg380` is a token no build uses, so it names none.

**Chromosome bounds will not catch a build swap.** GRCh38 coordinates fit inside the GRCh37
chromosome lengths almost everywhere: of the 181 rows in the GRCh38 recurrent-CNV file, only the
14 on `chrx` fall outside GRCh37, and the other 167 read as a valid GRCh37 file. The track line
is the guard; the coordinates are not.

**The curation lists state their build in one `#` line, and it has to be the only one.** A file
carrying both builds' lines satisfies "one of them says GRCh38" whichever build it really holds,
so `parse_dosage_tsv()` requires exactly one `#Genomic Locations are reported on …` line and
requires it to name the build asked for.

**Clinical actionability** (`actionability`). One record per curation document per age group:

| Field | Meaning |
|---|---|
| `doc_id`, `age_group` | ClinGen's `AC…` id, and `Adult` or `Pediatric`. One document can be released in both, at different release numbers. |
| `status` | `Released` or `Retracted`. Both are in the feed. |
| `disease` | ClinGen's own title for the document. |
| `genes` | `[{symbol, mondo_ids}]`, or `None` where ClinGen records no gene list. `None` is not `[]`: the key is **absent** on those documents, never null and never empty, and an explicit `null` raises `LayoutChanged` rather than being read as the same thing. |
| `release_number`, `release_date`, `release_day` | The release. `release_number` is absent on 5 of the 156 Adult documents and 1 of the 136 Pediatric ones. `release_date` is the feed's own `Wed, 04 Nov 2026 00:00:00 -0000` form; `release_day` is that date parsed, and a date that will not parse or is in the future is refused. |
| `curation_type` | `Gene-Condition` or `Variant-Condition`. |
| `outcomes_present` | Whether the summary carries an outcome block. |
| `report` | The report page on ClinGen's site. |

The records come back **sorted by document id**. The feed does not serve them in a stable order:
two requests seconds apart returned the same 156 Adult documents arranged differently, so a
position in the reply means nothing, and a caller diffing two runs would read the reordering as
a change. The document *set* was identical on every request we compared.

Region-level dosage is in `dosage_list("region")`; the actionability *scores* are not covered,
for the reason under "Clinical actionability" below.

**Allele Registry records** carry a CA id and, for each build, an HGVS on that build's RefSeq
chromosome plus coordinates. The helper checks each build's accession against the build:
for example `NC_000017.11` is GRCh38 chr17 and `NC_000017.10` is GRCh37 chr17. It also requires
a chromosome, `0 ≤ start0 ≤ end0 ≤` the chromosome's length on that build (from NCBI's assembly
report), and that each allele's own HGVS states the same interval and alleles as its
coordinates. **Coordinates are interbase, 0-based half-open**: BRCA1
`c.1067del` is `start0=43094463, end0=43094464` on GRCh38, deleting the T at 1-based position
43094464.

**VCF form.** VCF anchors a deletion or insertion on the base *before* it. So `c.1067del` is
`17 43094463 CT C`, not position 43094464. `vcf()` fetches that padding base from NCBI efetch.
The result isn't left-normalised: the registry places an indel at its 3′ (HGVS) position while
VCF tools left-align, so run `bcftools norm -f <reference>` before joining on position.

**Three registry behaviours are traps:**

- **The registry rewrites HGVS.** `g.43094464delT` comes back as `g.43094464del`, `delinsA`
  becomes the SNV `T>A`, and a deletion written at a shifted position inside a repeat comes back
  at the canonical position. `allele()` accepts a rewritten reply only if it can prove it is the
  same allele:
  - an identical interval and alternate sequence; or
  - for genomic (`NC_…:g.`) deletions, insertions, delins and SNVs, applying the request and the
    reply to the reference sequence from NCBI gives the same result.

  It flags this with `normalised=True`. Duplications are checked the same way: the registry
  writes a 1-base insertion inside a run as `dup` at the run's 3′ end. A rewritten `c.` or other
  expression it can't check is refused, so query the genomic HGVS instead. An SNV never matches a
  deletion, and `c.1068del` never matches `c.1067del`.
- **A stated reference base is checked.** If the request names the reference bases
  (`g.43094464delT`, `T>C`), they're compared with the NCBI reference at that position, even when
  the registry returns the same interval. A mismatch raises `ReferenceMismatch` and is never
  reported as normalised. The registry itself answers a wrong base with a 400
  `IncorrectReferenceAllele`, which gives `InvalidInput`.
- **An unregistered allele still answers 200.** A valid HGVS that nobody has registered comes
  back with `"@id": "_:CA"`, a blank node rather than a CA id. For an HGVS lookup, `allele()`
  raises `NotRegistered`, but only after checking that the blank-node reply describes the
  allele asked for. A reply describing a different allele is a failure. For a CA id lookup,
  the reply must carry exactly the CA id asked for.
- **Bad input answers 400** with an `errorType` (`HgvsParsingError`, `IncorrectReferenceAllele`,
  `IncorrectHgvsPosition`, …). The registry checks the reference base for you. `allele()`
  raises `InvalidInput` carrying that errorType.

## Setup

The helper is standard-library Python. Every download is parsed and checked before it's
cached:

- exact title block and header;
- every row the same width;
- known vocabulary only, with an unknown classification raising `LayoutChanged`;
- ASCII HGNC and MONDO ids;
- dates that parse exactly;
- a dosage report URL that names its own row's gene;
- unique report URLs;
- a `FILE CREATED` date that isn't in the future;
- a row-count floor;
- the file's own statement of which build and which file it is, checked against the one asked
  for — exactly one build line in a curation list, the file's own track name in a dosage BED,
  and every build token on a recurrent-CNV track line;
- a `Content-Length` that matches, and, on the URLs that always serve one, that is there at all;
- the URL that answered, which must be the host asked, not wherever a redirect landed.

Files are written to a temporary name and moved into place, with a sidecar recording the URL
asked, the URL that answered, the time of access, the `Content-Length` served, and the size and
sha256 of the bytes on disk. A cached copy that fails any check is downloaded again.

Two of those need a caveat. The sha256 is computed here, from the bytes that arrived, so it
records what was received rather than proving it is what ClinGen meant to send — ClinGen
publishes no digest to compare it with. And the actionability cache holds the feed with OMIM's
fields removed, so it is smaller than the feed as served (517,953 against 646,020 bytes for Adult
on 2026-12-19) and its sha256 is the stripped copy's; the sidecar's `stored` field says so.

```bash
(set -o noclobber; cat > clingen.py <<'PYHELPER_EOF'
"""ClinGen gene-disease validity, dosage sensitivity, actionability and Allele Registry lookups.

Standard library only. ClinGen's curated content is CC0 1.0 (clinicalgenome.org/docs/terms-of-use).
"""
import csv, datetime, hashlib, http.client, io, json, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

UA = "heurekaskills-clingen/1.1 (+https://heurekaskills.com/clingen/)"
FILES = {
    "validity": "https://search.clinicalgenome.org/kb/gene-validity/download",
    "dosage": "https://search.clinicalgenome.org/kb/gene-dosage/download",
}
REGISTRY = "https://reg.clinicalgenome.org"
EFETCH = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"

VALIDITY_HEADER = ["GENE SYMBOL", "GENE ID (HGNC)", "DISEASE LABEL", "DISEASE ID (MONDO)",
                   "MOI", "SOP", "CLASSIFICATION", "ONLINE REPORT", "CLASSIFICATION DATE", "GCEP"]
DOSAGE_HEADER = ["GENE SYMBOL", "HGNC ID", "HAPLOINSUFFICIENCY", "TRIPLOSENSITIVITY",
                 "ONLINE REPORT", "DATE"]
TITLES = {"validity": "CLINGEN GENE DISEASE VALIDITY CURATIONS",
          "dosage": "CLINGEN DOSAGE SENSITIVITY CURATIONS"}
MIN_ROWS = {"validity": 3000, "dosage": 1500}

CLASSIFICATIONS = {"Definitive", "Strong", "Moderate", "Limited", "Disputed", "Refuted",
                   "No Known Disease Relationship"}
MOI = {"AD": "autosomal dominant", "AR": "autosomal recessive", "XL": "X-linked",
       "SD": "semidominant", "MT": "mitochondrial", "UD": "undetermined"}
# ClinGen dosage scores; "Not yet evaluated" is a status, not a score.
HAPLO = {"No Evidence for Haploinsufficiency": 0, "Little Evidence for Haploinsufficiency": 1,
         "Emerging Evidence for Haploinsufficiency": 2, "Sufficient Evidence for Haploinsufficiency": 3,
         "Gene Associated with Autosomal Recessive Phenotype": 30,
         "Dosage Sensitivity Unlikely for Haploinsufficiency": 40, "Not yet evaluated": None}
TRIPLO = {"No Evidence for Triplosensitivity": 0, "Little Evidence for Triplosensitivity": 1,
          "Emerging Evidence for Triplosensitivity": 2, "Sufficient Evidence for Triplosensitivity": 3,
          "Gene Associated with Autosomal Recessive Phenotype": 30,
          "Dosage Sensitivity Unlikely for Triplosensitivity": 40, "Not yet evaluated": None}

# ---- ClinGen's FTP dosage files ----
FTP = "https://ftp.clinicalgenome.org/"
BUILDS = ("GRCh38", "GRCh37")
# The recurrent-CNV filenames spell GRCh37 "hg37"; the TSV build line for the same build says
# "hg19". Both name GRCh37.
CNV_SUFFIX = {"GRCh38": "hg38", "GRCh37": "hg37"}
# A BED's own track line spells GRCh37 "hg19", so the filename and the file disagree.
BED_DB = {"GRCh38": "hg38", "GRCh37": "hg19"}
_DOSAGE_TAIL = (["Haploinsufficiency Score", "Haploinsufficiency Description"]
                + [f"Haploinsufficiency PMID{i}" for i in range(1, 7)]
                + ["Triplosensitivity Score", "Triplosensitivity Description"]
                + [f"Triplosensitivity PMID{i}" for i in range(1, 7)]
                + ["Date Last Evaluated", "Haploinsufficiency Disease ID",
                   "Triplosensitivity Disease ID"])
TSV_HEADERS = {"gene": ["Gene Symbol", "Gene ID", "cytoBand", "Genomic Location"] + _DOSAGE_TAIL,
               "region": ["ISCA ID", "ISCA Region Name", "cytoBand", "Genomic Location"] + _DOSAGE_TAIL}
TSV_FILES = {"gene": "ClinGen_gene_curation_list_{build}.tsv",
             "region": "ClinGen_region_curation_list_{build}.tsv"}
TSV_TITLES = {"gene": "#ClinGen Gene Curation Results",
              "region": "#ClinGen Region Curation Results"}
TSV_MIN_ROWS = {"gene": 1400, "region": 450}
BED_FILES = {"haplo_gene": ("ClinGen_haploinsufficiency_gene_{build}.bed", 1400),
             "triplo_gene": ("ClinGen_triplosensitivity_gene_{build}.bed", 1200),
             "haplo_unlikely_region": ("ClinGen_haploinsufficiency_unlikely_region_{build}.bed", 300),
             "triplo_unlikely_region": ("ClinGen_triplosensitivity_unlikely_region_{build}.bed", 80)}
# The four dosage BEDs hold the same shape and, between the two gene files, the same intervals
# with different scores. The track name is the only thing in the body that says which file it
# is, so each file is required to carry its own. Both builds of a file carry the same name.
BED_TRACK_NAMES = {"haplo_gene": "ClinGen Gene Curation Haploinsufficiency Scores",
                   "triplo_gene": "ClinGen Gene Curation Triplosensitivity Scores",
                   "haplo_unlikely_region":
                       "ClinGen Region Haploinsufficiency Dosage Sensitivity Unlikely Scores",
                   "triplo_unlikely_region":
                       "ClinGen Region Triplosensitivity Dosage Sensitivity Unlikely Scores"}
BED_TRACK_RE = re.compile(r"track name='([^']*)' db=(\S+)")
CNV_FILE_RE = re.compile(r"ClinGen_recurrent_CNV_V([0-9]+(?:\.[0-9]+)*)-(hg[0-9]+)\.bed")
CNV_MIN_ROWS = 150
# Every spelling of a build that appears anywhere in these files, and a token pattern that
# matches a whole token only: `hg380` is not `hg38`.
BUILD_TOKENS = {"GRCh38": frozenset({"hg38", "grch38"}),
                "GRCh37": frozenset({"hg19", "hg37", "grch37"})}
BUILD_TOKEN_RE = re.compile(r"\b(?:hg[0-9]+|grch[0-9]+)\b", re.IGNORECASE)
# The orange rows are recurrent regions and the black ones segmental-duplication breakpoints.
# The GRCh37 file uses two shades of orange for the regions; GRCh38 uses one.
CNV_KIND = {"255,111,0": "region", "255,102,0": "region", "0,0,0": "breakpoint"}
TRACK_ATTR_RE = re.compile(r'([A-Za-z]+)="([^"]*)"')
LISTING_MIN = 20

# The FTP score column. The FTP README documents 30 and 40; it does not document "Not yet
# evaluated", -1 or an empty score, and all three are in the live files.
FTP_SCORES = {"0": "No evidence available",
              "1": "Little evidence for dosage pathogenicity",
              "2": "Some evidence for dosage pathogenicity",
              "3": "Sufficient evidence for dosage pathogenicity",
              "30": "Gene associated with autosomal recessive phenotype",
              "40": "Dosage sensitivity unlikely"}
FTP_UNSCORED = {"Not yet evaluated": "Not yet evaluated", "-1": "", "": ""}
NO_LOCATION = "tbd"
LOC_RE = re.compile(r"[Cc][Hh][Rr]([0-9]{1,2}|[XxYy]):([0-9]+)-([0-9]+)")
TSV_DATE_RE = re.compile(r"#([0-9]{1,2}) ([A-Z][a-z]{2}),([0-9]{4})")
MONTHS = {m: i for i, m in enumerate(
    ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"), 1)}
LISTING_RE = re.compile(r'<a href="([^"?/][^"]*)">')
DISEASE_ID_RE = re.compile(r"[A-Za-z]+:[0-9]+")
ISCA_RE = re.compile(r"ISCA-[0-9]+")
DIGITS_RE = re.compile(r"[0-9]+")

# ---- clinical actionability ----
AC = "https://actionability.clinicalgenome.org/ac/{group}/api/summ"
AC_REPORT = "https://actionability.clinicalgenome.org/ac/{group}/ui/stg2SummaryRpt?doc={doc_id}"
AGE_GROUPS = ("Adult", "Pediatric")
AC_MIN_DOCS = {"Adult": 120, "Pediatric": 100}
AC_STATUS = ("Released", "Retracted")
AC_TYPES = ("Gene-Condition", "Variant-Condition")
DOC_RE = re.compile(r"AC[0-9]+")
# OMIM identifiers, at every depth the feed carries them: on a gene entry, on a disease entry,
# and inside the outcome scoring blocks. A `label` beside one of these is OMIM's preferred
# title. ClinGen's curated content is CC0; OMIM's is not ClinGen's to pass on.
AC_OMIM_KEYS = ("omim", "disOmim", "geneOmim")
AC_DATE_RE = re.compile(r"[A-Z][a-z]{2}, ([0-9]{2}) ([A-Z][a-z]{2}) ([0-9]{4}) "
                        r"[0-9]{2}:[0-9]{2}:[0-9]{2} [+-][0-9]{4}")

HGNC_RE = re.compile(r"HGNC:[1-9][0-9]*")
MONDO_RE = re.compile(r"MONDO:[0-9]{7}")
CA_RE = re.compile(r"CA[0-9]+")
STAMP_RE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{3})?(Z|[+-][0-9]{2}:[0-9]{2})?")
VALIDITY_URL = re.compile(r"https://search\.clinicalgenome\.org/kb/gene-validity/(CGGV|CGGCIEX):assertion_[A-Za-z0-9_.:-]+")
DOSAGE_URL = "https://search.clinicalgenome.org/kb/gene-dosage/"

# Primary-assembly RefSeq accessions (NCBI assembly reports GRCh38.p14 and GRCh37.p13).
GRCH38 = {"1": "NC_000001.11", "2": "NC_000002.12", "3": "NC_000003.12", "4": "NC_000004.12",
          "5": "NC_000005.10", "6": "NC_000006.12", "7": "NC_000007.14", "8": "NC_000008.11",
          "9": "NC_000009.12", "10": "NC_000010.11", "11": "NC_000011.10", "12": "NC_000012.12",
          "13": "NC_000013.11", "14": "NC_000014.9", "15": "NC_000015.10", "16": "NC_000016.10",
          "17": "NC_000017.11", "18": "NC_000018.10", "19": "NC_000019.10", "20": "NC_000020.11",
          "21": "NC_000021.9", "22": "NC_000022.11", "X": "NC_000023.11", "Y": "NC_000024.10",
          "MT": "NC_012920.1"}
GRCH37 = {c: (a if c == "MT" else a.rsplit(".", 1)[0] + "." + str(int(a.rsplit(".", 1)[1]) - 1))
          for c, a in GRCH38.items()}
ACCESSIONS = {"GRCh38": GRCH38, "GRCh37": GRCH37}
LENGTHS = {
    "GRCh38": {"1": 248956422, "2": 242193529, "3": 198295559, "4": 190214555, "5": 181538259,
               "6": 170805979, "7": 159345973, "8": 145138636, "9": 138394717, "10": 133797422,
               "11": 135086622, "12": 133275309, "13": 114364328, "14": 107043718, "15": 101991189,
               "16": 90338345, "17": 83257441, "18": 80373285, "19": 58617616, "20": 64444167,
               "21": 46709983, "22": 50818468, "X": 156040895, "Y": 57227415, "MT": 16569},
    "GRCh37": {"1": 249250621, "2": 243199373, "3": 198022430, "4": 191154276, "5": 180915260,
               "6": 171115067, "7": 159138663, "8": 146364022, "9": 141213431, "10": 135534747,
               "11": 135006516, "12": 133851895, "13": 115169878, "14": 107349540, "15": 102531392,
               "16": 90354753, "17": 81195210, "18": 78077248, "19": 59128983, "20": 63025520,
               "21": 48129895, "22": 51304566, "X": 155270560, "Y": 59373566, "MT": 16569}}


class ClinGenError(Exception):
    """A request failed, or a reply or file was not what ClinGen documents."""

class LayoutChanged(ClinGenError):
    """A download no longer has the documented layout or vocabulary."""

class NotFound(ClinGenError):
    """The Allele Registry's documented NotFound reply for the requested CA id."""

class NotRegistered(ClinGenError):
    """A valid HGVS expression that has no canonical allele (CA) id yet."""

class ReferenceMismatch(ClinGenError):
    """The request states a reference base that is not the reference at that position."""

class InvalidInput(ClinGenError):
    """The Allele Registry rejected the HGVS or id; .error_type is its errorType."""
    def __init__(self, error_type, message):
        super().__init__(f"{error_type}: {message}")
        self.error_type = error_type


def _arrived(url, final):
    """The URL that answered, having checked it is the one we asked. urllib follows redirects
    without telling the caller, so a 302 to another host answers 200 with a body this code
    would otherwise parse and cache under ClinGen's own URL. A guard on the URL sent proves
    nothing about where the bytes came from: the host that answered is the provenance."""
    if not isinstance(final, str):
        raise ClinGenError(f"{url}: the reply does not say which URL answered")
    asked, got = urllib.parse.urlsplit(url), urllib.parse.urlsplit(final)
    if (asked.scheme, asked.netloc) != (got.scheme, got.netloc):
        raise ClinGenError(f"{url}: asked {asked.scheme}://{asked.netloc}, answered by "
                           f"{got.scheme}://{got.netloc} ({final})")
    return final


def _open(url, accept):
    """Fetch one URL. Returns (headers or HTTPError, body, the URL that answered)."""
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
    last = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                status, headers, body, final = r.status, r.headers, r.read(), r.url
            final = _arrived(url, final)
            if status != 200:
                raise ClinGenError(f"{url}: HTTP {status}")
            expect = headers.get("Content-Length")
            if expect is not None and int(expect) != len(body):
                raise ClinGenError(f"{url}: got {len(body)} bytes, Content-Length {expect}")
            return headers, body, final
        except urllib.error.HTTPError as e:
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
            if e.code in (429, 500, 502, 503, 504):
                last = ClinGenError(f"{url}: HTTP {e.code}")
            else:
                # 4xx: the caller decides what it means, but only if ClinGen said it.
                return e, body, _arrived(url, e.url)
        except (OSError, http.client.HTTPException) as e:
            last = ClinGenError(f"{url}: {type(e).__name__}: {e}")
        time.sleep(2 * (attempt + 1))
    raise last


# ---------- curation files ----------

def _stamp(value, what):
    if not STAMP_RE.fullmatch(value):
        raise LayoutChanged(f"{what}: bad date {value!r}")
    try:
        datetime.date.fromisoformat(value[:10])
    except ValueError:
        raise LayoutChanged(f"{what}: impossible date {value!r}")


def parse(raw, kind):
    """Parse a downloaded curation file. Returns (file_created, records)."""
    header = {"validity": VALIDITY_HEADER, "dosage": DOSAGE_HEADER}[kind]
    text = _text(raw, kind)
    try:
        rows = list(csv.reader(io.StringIO(text, newline=""), strict=True))
    except csv.Error as e:
        raise LayoutChanged(f"{kind}: CSV error {e}")
    width = len(header)
    if len(rows) < 7 or any(len(r) != width for r in rows):
        raise LayoutChanged(f"{kind}: expected {width} fields on every line")
    if rows[0][0] != TITLES[kind] or not rows[1][0].startswith("FILE CREATED: "):
        raise LayoutChanged(f"{kind}: title block changed")
    created = rows[1][0][len("FILE CREATED: "):]
    try:
        day = datetime.date.fromisoformat(created)
    except ValueError:
        raise LayoutChanged(f"{kind}: bad FILE CREATED {created!r}")
    if day > datetime.date.today() + datetime.timedelta(days=1):
        raise LayoutChanged(f"{kind}: FILE CREATED {created} is in the future")
    if rows[4] != header or not all(set(c) <= {"+"} and c for c in rows[3] + rows[5]):
        raise LayoutChanged(f"{kind}: header changed: {rows[4]}")
    out, seen = [], set()
    for r in rows[6:]:
        if any(c != c.strip() or c == "" for c in r):
            raise LayoutChanged(f"{kind}: blank or padded field in {r[:2]}")
        if kind == "validity":
            rec = {"gene_symbol": r[0], "hgnc_id": r[1], "disease_label": r[2], "mondo_id": r[3],
                   "moi": r[4], "sop": r[5], "classification": r[6], "report": r[7],
                   "classification_date": r[8], "gcep": r[9]}
            if not MONDO_RE.fullmatch(rec["mondo_id"]):
                raise LayoutChanged(f"validity: bad MONDO id {rec['mondo_id']!r}")
            if rec["classification"] not in CLASSIFICATIONS:
                raise LayoutChanged(f"validity: unknown classification {rec['classification']!r}")
            if rec["moi"] not in MOI:
                raise LayoutChanged(f"validity: unknown MOI {rec['moi']!r}")
            if not re.fullmatch(r"SOP[0-9]+", rec["sop"]):
                raise LayoutChanged(f"validity: bad SOP {rec['sop']!r}")
            if not VALIDITY_URL.fullmatch(rec["report"]):
                raise LayoutChanged(f"validity: unexpected report URL {rec['report']!r}")
            _stamp(rec["classification_date"], "validity")
        else:
            rec = {"gene_symbol": r[0], "hgnc_id": r[1], "haploinsufficiency": r[2],
                   "triplosensitivity": r[3], "report": r[4], "date": r[5]}
            if rec["haploinsufficiency"] not in HAPLO or rec["triplosensitivity"] not in TRIPLO:
                raise LayoutChanged(f"dosage: unknown score text for {rec['hgnc_id']}")
            rec["haplo_score"] = HAPLO[rec["haploinsufficiency"]]
            rec["triplo_score"] = TRIPLO[rec["triplosensitivity"]]
            if rec["report"] != DOSAGE_URL + rec["hgnc_id"]:
                raise LayoutChanged(f"dosage: report URL {rec['report']!r} is not this row's gene")
            _stamp(rec["date"], "dosage")
        if not HGNC_RE.fullmatch(rec["hgnc_id"]):
            raise LayoutChanged(f"{kind}: bad HGNC id {rec['hgnc_id']!r}")
        # One curation per report (validity) or per gene (dosage). A gene can have several
        # validity curations for the same disease, mode and panel; they differ by report.
        key = rec["report"]
        if key in seen:
            raise LayoutChanged(f"{kind}: duplicate record {key}")
        seen.add(key)
        out.append(rec)
    if len(out) < MIN_ROWS[kind]:
        raise LayoutChanged(f"{kind}: only {len(out)} records; expected at least {MIN_ROWS[kind]}")
    return created, out


def _sidecar(path):
    return path + ".sha256.json"


def _cached(path, url, parse_fn):
    try:
        with open(_sidecar(path)) as f:
            meta = json.load(f)
        with open(path, "rb") as f:
            raw = f.read()
    except (OSError, ValueError):
        return None
    if not (isinstance(meta, dict) and meta.get("url") == url and meta.get("size") == len(raw)
            and meta.get("sha256") == hashlib.sha256(raw).hexdigest()):
        return None
    try:
        return parse_fn(raw)
    except ClinGenError:
        return None


def _download(url, accept, path, parse_fn, cache_dir, sanitise=None, length_required=False):
    """Fetch, verify, then cache. A cached copy that fails verification is fetched again, and
    nothing is written until the reply has parsed.

    `sanitise` rewrites the body before anything else reads it, so the bytes parsed, the bytes
    cached and the bytes digested are one and the same. `length_required` refuses a reply with
    no Content-Length from a URL that always serves one: without the header a body truncated
    on a row boundary is invisible, and the sha256 below is computed from the bytes that
    arrived, so it records a short body rather than catching one.
    """
    os.makedirs(cache_dir, exist_ok=True)
    hit = _cached(path, url, parse_fn)
    if hit is not None:
        return hit
    headers, raw, final = _open(url, accept)
    if isinstance(headers, urllib.error.HTTPError):
        raise ClinGenError(f"{url}: HTTP {headers.code}")
    served = headers.get("Content-Length")
    if length_required and served is None:
        raise ClinGenError(f"{url}: no Content-Length. This URL always serves one, and without "
                           f"it a body cut short on a row boundary cannot be detected")
    stored = raw if sanitise is None else sanitise(raw)
    result = parse_fn(stored)
    meta = {"url": url, "answered_by": final,
            "accessed": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
            "served_length": None if served is None else int(served),
            "size": len(stored), "sha256": hashlib.sha256(stored).hexdigest(),
            "stored": "the bytes served" if sanitise is None else
                      "the bytes served, with the OMIM-derived fields removed"}
    for target, data in ((path, stored), (_sidecar(path), json.dumps(meta).encode())):
        fd, tmp = tempfile.mkstemp(dir=cache_dir, prefix=".part-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return result


def curations(kind, cache_dir=".clingen"):
    """Return (file_created, records) for kind 'validity' or 'dosage', from a verified cache."""
    if kind not in FILES:
        raise ValueError("kind must be 'validity' or 'dosage'")
    return _download(FILES[kind], "text/csv, text/plain",
                     os.path.join(cache_dir, f"clingen_{kind}.csv"),
                     lambda raw: parse(raw, kind), cache_dir, length_required=True)


def _hgnc(hgnc_id):
    if not isinstance(hgnc_id, str) or not HGNC_RE.fullmatch(hgnc_id):
        raise ValueError(f"expected an HGNC id like 'HGNC:1100', got {hgnc_id!r}")
    return hgnc_id


def validity(hgnc_id, cache_dir=".clingen"):
    """Every gene-disease validity curation for one HGNC id; [] means ClinGen has none."""
    hgnc_id = _hgnc(hgnc_id)
    created, recs = curations("validity", cache_dir)
    return created, [r for r in recs if r["hgnc_id"] == hgnc_id]


def dosage(hgnc_id, cache_dir=".clingen"):
    """The dosage-sensitivity curation for one HGNC id, or None if the gene has none."""
    hgnc_id = _hgnc(hgnc_id)
    created, recs = curations("dosage", cache_dir)
    hits = [r for r in recs if r["hgnc_id"] == hgnc_id]
    return created, (hits[0] if hits else None)




# ---------- dosage on the genome (ClinGen FTP) ----------

def _track_build(line, build, what):
    """Refuse a file whose own track line does not name the build asked for, and only it.

    There is no one attribute to read. A dosage BED says `db=hg38` or `db=hg19`; the GRCh38
    recurrent-CNV file carries no `db` at all and names `hg38` only inside its track name; the
    GRCh37 one says `db="hg19"` and carries no build in its name. So the check is on every
    build token the line holds: at least one, and every one of them a spelling of this build.
    A line saying `db=hg19` with `hg38` in its description names two builds and is refused, and
    `db=hg380` is a token this build does not use, so it names none.
    """
    found = {t.lower() for t in BUILD_TOKEN_RE.findall(line)}
    if not found:
        raise LayoutChanged(f"{what}: track line names no genome build: {line!r}")
    if not found <= BUILD_TOKENS[build]:
        raise LayoutChanged(f"{what}: track line names {sorted(found)}, and {build} is written "
                            f"{sorted(BUILD_TOKENS[build])}: {line!r}")


def _chrom(name, build):
    """'chr7', 'Chr7', 'chrx' -> '7', 'X'. ClinGen's BED files disagree about case: the
    unlikely-region BEDs carry Chr14 and Chr2, and the recurrent-CNV BED carries chrx."""
    if not isinstance(name, str) or name[:3].lower() != "chr":
        raise LayoutChanged(f"not a chromosome name: {name!r}")
    c = name[3:].upper()
    if c not in LENGTHS[build]:
        raise LayoutChanged(f"unknown chromosome {name!r} on {build}")
    return c


def _location(value, build):
    """A 'Genomic Location' field as (chrom, start0, end0), or None for ClinGen's 'tbd'.

    The TSV writes 1-based inclusive coordinates. The BED files write the same interval
    0-based half-open, so a BED start is one less than the TSV start. This returns the
    0-based half-open form for both.
    """
    if value == NO_LOCATION:
        return None
    m = LOC_RE.fullmatch(value)
    if m is None:
        raise LayoutChanged(f"bad Genomic Location {value!r}")
    chrom = _chrom("chr" + m.group(1), build)
    start1, end1 = int(m.group(2)), int(m.group(3))
    if not 1 <= start1 <= end1 <= LENGTHS[build][chrom]:
        raise LayoutChanged(f"{value!r} is not inside {chrom} on {build}")
    return chrom, start1 - 1, end1


def _score(score_text, description, what):
    """(score, description, evaluated) for one dosage column.

    Score 0 ('No evidence available') and score 40 ('Dosage sensitivity unlikely') are both
    ClinGen's answers, so `evaluated` is True for both, but they are not the same answer: 0
    records that no evidence has been reported and 40 that ClinGen weighed the evidence and
    judged dosage sensitivity unlikely. `evaluated` is False only where ClinGen recorded no
    score at all.
    """
    if score_text in FTP_SCORES:
        if description != FTP_SCORES[score_text]:
            raise LayoutChanged(f"{what}: score {score_text} is described as {description!r}, "
                                f"expected {FTP_SCORES[score_text]!r}")
        return int(score_text), description, True
    if score_text in FTP_UNSCORED:
        if description != FTP_UNSCORED[score_text]:
            raise LayoutChanged(f"{what}: unscored {score_text!r} is described as {description!r}")
        return None, description, False
    raise LayoutChanged(f"{what}: unknown dosage score {score_text!r}")


def _disease_id(value, what):
    """A Disease ID column as a MONDO id, or None where ClinGen records none.

    One row in the gene list is not a MONDO id: FUS carries an OMIM identifier. An OMIM
    identifier is not ClinGen's to pass on — ClinGen's own attribution page says Johns Hopkins
    owns the OMIM copyright — so a non-MONDO CURIE comes back as its bare prefix with the local
    identifier dropped. The row is still reported; only OMIM's number is withheld.
    """
    if value == "":
        return None
    if MONDO_RE.fullmatch(value):
        return value
    if not DISEASE_ID_RE.fullmatch(value):
        raise LayoutChanged(f"{what}: bad disease id {value!r}")
    return value.split(":", 1)[0] + ":"


def _tsv_date(line, what):
    """ClinGen's '#19 Dec,2026' generated-date line as an ISO date."""
    m = TSV_DATE_RE.fullmatch(line)
    if m is None:
        raise LayoutChanged(f"{what}: bad generated date {line!r}")
    try:
        day = datetime.date(int(m.group(3)), MONTHS[m.group(2)], int(m.group(1)))
    except (KeyError, ValueError):
        raise LayoutChanged(f"{what}: impossible generated date {line!r}")
    if day > datetime.date.today() + datetime.timedelta(days=1):
        raise LayoutChanged(f"{what}: generated date {day} is in the future")
    return day.isoformat()


def _text(raw, what):
    """Decode a download as UTF-8, refusing an HTML error page served with a 200."""
    if raw[:3] == b"\xef\xbb\xbf":
        raw = raw[3:]
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise LayoutChanged(f"{what}: not UTF-8 ({e})")
    if text.lstrip().startswith("<"):
        raise ClinGenError(f"{what}: got HTML, not the download")
    return text


def parse_dosage_tsv(raw, kind, build):
    """Parse an FTP curation list. Returns (generated_date, records)."""
    header = TSV_HEADERS[kind]
    what = f"{kind} curation list"
    lines = _text(raw, f"{what} TSV").splitlines()
    meta = [line for line in lines if line.startswith("#")]
    if len(meta) < 3 or meta[0] != TSV_TITLES[kind]:
        raise LayoutChanged(f"{what}: title line is {meta[:1]}")
    if meta[-1][1:].split("\t") != header:
        raise LayoutChanged(f"{what}: header changed: {meta[-1][1:]!r}")
    # The file states its own build. Checking it is the only guard against having fetched the
    # other build's file, whose name differs by four characters. It has to be the only build
    # line in the file: a file carrying both builds' lines satisfies "one of them says GRCh38"
    # whichever build it really holds, and says nothing about the coordinates below.
    stated = [line for line in meta if line.startswith("#Genomic Locations are reported on ")]
    if len(stated) != 1:
        raise LayoutChanged(f"{what}: {len(stated)} build lines, expected exactly one: {stated}")
    if not stated[0].startswith(f"#Genomic Locations are reported on {build} ("):
        raise LayoutChanged(f"{what}: build line is {stated[0]!r}, asked for {build}")
    generated = _tsv_date(meta[1], what)
    rows = [line.split("\t") for line in lines if line and not line.startswith("#")]
    if any(len(r) != len(header) for r in rows):
        raise LayoutChanged(f"{what}: expected {len(header)} columns on every row")
    out, seen = [], set()
    for r in rows:
        key = r[0]
        if key == "" or key != key.strip():
            raise LayoutChanged(f"{what}: blank or padded key {key!r}")
        # A pseudoautosomal gene gets one row per chromosome on GRCh37, so the key alone is not
        # unique there. The key plus the interval is.
        if (key, r[3]) in seen:
            raise LayoutChanged(f"{what}: duplicate row for {key} at {r[3]}")
        seen.add((key, r[3]))
        hs, hd, hev = _score(r[4], r[5], f"{key} haploinsufficiency")
        ts, td, tev = _score(r[12], r[13], f"{key} triplosensitivity")
        try:
            datetime.date.fromisoformat(r[20])
        except ValueError:
            raise LayoutChanged(f"{what}: {key} has bad Date Last Evaluated {r[20]!r}")
        # Column 2 is a stable NCBI Gene id for a gene and free text for a region, so the two
        # kinds get different field names rather than one that means two things.
        if kind == "gene":
            if not DIGITS_RE.fullmatch(r[1]):
                raise LayoutChanged(f"{what}: {key} has NCBI Gene id {r[1]!r}")
            second = {"ncbi_gene_id": r[1]}
        else:
            if not ISCA_RE.fullmatch(key):
                raise LayoutChanged(f"{what}: bad region id {key!r}")
            second = {"region_name": r[1]}
        out.append({
            "key": key, **second, "cytoband": r[2], "location": _location(r[3], build),
            "build": build,
            "haplo_score": hs, "haplo_description": hd, "haplo_evaluated": hev,
            "triplo_score": ts, "triplo_description": td, "triplo_evaluated": tev,
            "haplo_pmids": [p for p in r[6:12] if p != ""],
            "triplo_pmids": [p for p in r[14:20] if p != ""],
            "date_evaluated": r[20],
            "haplo_disease_id": _disease_id(r[21], f"{key} haploinsufficiency"),
            "triplo_disease_id": _disease_id(r[22], f"{key} triplosensitivity")})
    if len(out) < TSV_MIN_ROWS[kind]:
        raise LayoutChanged(f"{what}: only {len(out)} rows; expected at least {TSV_MIN_ROWS[kind]}")
    return generated, out


def parse_dosage_bed(raw, kind, build):
    """Parse a 5-column ClinGen dosage BED. Coordinates are 0-based half-open, as BED is.

    The track line is the file's only statement of which file it is, and the four dosage BEDs
    are interchangeable in shape: the haploinsufficiency and triplosensitivity gene files hold
    the same genes at the same coordinates with different scores (AGRN is 30 in one and 0 in
    the other on 2026-12-19), so a body accepted on the wrong axis returns a real-looking score
    that is the other axis's answer. Both the track name and `db=` are therefore required to be
    exactly the ones this file carries, which is also why `db=hg380` is not `db=hg38`.
    """
    template, min_rows = BED_FILES[kind]
    lines = _text(raw, "dosage BED").splitlines()
    m = BED_TRACK_RE.fullmatch(lines[0]) if lines else None
    if m is None:
        raise LayoutChanged(f"dosage BED: first line is not a track line: {lines[:1]}")
    if m.group(1) != BED_TRACK_NAMES[kind]:
        raise LayoutChanged(f"dosage BED: track is {m.group(1)!r}, but {kind} is "
                            f"{BED_TRACK_NAMES[kind]!r}; wrong file?")
    if m.group(2) != BED_DB[build]:
        raise LayoutChanged(f"dosage BED: track says db={m.group(2)!r}, "
                            f"{build} is db={BED_DB[build]!r}")
    out, seen = [], set()
    for line in lines[1:]:
        if line == "":
            continue
        cells = line.split("\t")
        if len(cells) != 5:
            raise LayoutChanged(f"dosage BED: expected 5 columns, got {len(cells)}: {line!r}")
        chrom = _chrom(cells[0], build)
        start0, end0 = int(cells[1]), int(cells[2])
        if not 0 <= start0 <= end0 <= LENGTHS[build][chrom]:
            raise LayoutChanged(f"dosage BED: {cells[3]} is not inside {chrom} on {build}")
        if cells[4] in FTP_SCORES:
            score, evaluated = int(cells[4]), True
        elif cells[4] == "":
            # ClinGen writes an undocumented -1 score in the TSV as an empty BED score.
            score, evaluated = None, False
        else:
            raise LayoutChanged(f"dosage BED: unknown score {cells[4]!r} for {cells[3]}")
        # One row per name per interval. A repeated row would pass a one-way comparison against
        # the curation list while standing in for the row it displaced.
        if (chrom, start0, end0, cells[3]) in seen:
            raise LayoutChanged(f"dosage BED: duplicate row for {cells[3]} at "
                                f"chr{chrom}:{start0}-{end0}")
        seen.add((chrom, start0, end0, cells[3]))
        out.append({"chrom": chrom, "start0": start0, "end0": end0, "name": cells[3],
                    "score": score, "evaluated": evaluated, "build": build})
    if len(out) < min_rows:
        raise LayoutChanged(f"dosage BED: only {len(out)} rows; expected at least {min_rows}")
    return out


def parse_cnv_bed(raw, build):
    """Parse the recurrent-CNV BED. Returns (track_name, records).

    Each record is a recurrent region or a segmental-duplication breakpoint, told apart by
    `itemRgb` and nothing else: most breakpoint rows are not named "BP…".

    The two builds' files are not the same shape. GRCh38 puts the column header on its own `#`
    line and names the track after the file; GRCh37 glues the header to the track line after a
    run of tabs, names the track `ClinGen Recurrent CNV` with no version, and sets `db="hg19"`.
    So the two builds name the build in different places and nowhere in common: the GRCh38 file
    carries no `db` at all and says `hg38` only inside the track name, and the GRCh37 file says
    `db="hg19"` and carries no build in its name. The build check is therefore on every build
    token the track line holds, not on one attribute — see `_track_build`.
    """
    lines = _text(raw, "recurrent CNV BED").splitlines()
    if not lines or not lines[0].startswith("track"):
        raise LayoutChanged(f"recurrent CNV BED: first line is {lines[:1]}")
    attrs = dict(TRACK_ATTR_RE.findall(lines[0].split("\t")[0]))
    flag = attrs.get("itemRgb")
    if flag is None:
        flag = attrs.get("itemRGB")
    if flag != "On":
        raise LayoutChanged(f"recurrent CNV BED: track line does not set itemRgb: {lines[0]!r}")
    _track_build(lines[0], build, "recurrent CNV BED")
    track = attrs.get("name", "")
    out, seen = [], set()
    for line in lines[1:]:
        if line == "" or line.startswith("#"):
            continue
        cells = line.split("\t")
        if len(cells) != 9:
            raise LayoutChanged(f"recurrent CNV BED: expected 9 columns, got {len(cells)}")
        chrom = _chrom(cells[0], build)
        start0, end0 = int(cells[1]), int(cells[2])
        if not 0 <= start0 <= end0 <= LENGTHS[build][chrom]:
            raise LayoutChanged(f"recurrent CNV BED: {cells[3]} is not inside {chrom} on {build}")
        if cells[8] not in CNV_KIND:
            raise LayoutChanged(f"recurrent CNV BED: unknown itemRgb {cells[8]!r} for {cells[3]}")
        # The score and strand columns carry nothing in this file. If either ever does, the
        # reader needs to look at it rather than inherit this claim.
        if cells[4] != "0" or cells[5] != ".":
            raise LayoutChanged(f"recurrent CNV BED: {cells[3]} has score {cells[4]!r} "
                                f"strand {cells[5]!r}; the columns now carry something")
        name = cells[3].strip()
        if (chrom, start0, end0, name) in seen:
            raise LayoutChanged(f"recurrent CNV BED: duplicate row for {name} at "
                                f"chr{chrom}:{start0}-{end0}")
        seen.add((chrom, start0, end0, name))
        out.append({"chrom": chrom, "start0": start0, "end0": end0, "name": name,
                    "kind": CNV_KIND[cells[8]], "build": build})
    if len(out) < CNV_MIN_ROWS:
        raise LayoutChanged(f"recurrent CNV BED: only {len(out)} rows on {build}; expected at "
                            f"least {CNV_MIN_ROWS}")
    return track, out


def parse_listing(raw):
    """Filenames in ClinGen's FTP index. An error page is an HTML document too, so the index is
    identified by its own title and by holding the whole file set."""
    text = raw.decode("utf-8", "replace")
    if "Index of" not in text:
        raise ClinGenError("FTP index: not a directory index")
    names = [urllib.parse.unquote(n) for n in LISTING_RE.findall(text)]
    names = [n for n in names if not n.endswith("/")]
    if len(names) < LISTING_MIN:
        raise LayoutChanged(f"FTP index: only {len(names)} files; expected at least {LISTING_MIN}")
    return names


def listing(cache_dir=".clingen"):
    """The FTP file set today. Releases prune files and the version is in the filename, so
    resolve a recurrent-CNV version from here instead of pinning a URL."""
    return _download(FTP, "text/html", os.path.join(cache_dir, "ftp_index.html"),
                     parse_listing, cache_dir)        # a directory index is chunked: no length


def dosage_list(kind="gene", build="GRCh38", cache_dir=".clingen"):
    """ClinGen's FTP dosage curation list for 'gene' or 'region', on one build.

    Returns (generated_date, records). Every curated gene or region is in the list whatever its
    score, including the ones ClinGen scored 0 or 40.
    """
    if kind not in TSV_FILES:
        raise ValueError("kind must be 'gene' or 'region'")
    if build not in BUILDS:
        raise ValueError(f"build must be one of {BUILDS}")
    name = TSV_FILES[kind].format(build=build)
    return _download(FTP + name, "text/tab-separated-values", os.path.join(cache_dir, name),
                     lambda raw: parse_dosage_tsv(raw, kind, build), cache_dir,
                     length_required=True)


def dosage_bed(kind="haplo_gene", build="GRCh38", cache_dir=".clingen"):
    """One of ClinGen's dosage BED files. The BEDs are not mirrors of the TSV: a gene ClinGen
    has not yet evaluated on that axis has no BED row at all."""
    if kind not in BED_FILES:
        raise ValueError(f"kind must be one of {tuple(BED_FILES)}")
    if build not in BUILDS:
        raise ValueError(f"build must be one of {BUILDS}")
    name = BED_FILES[kind][0].format(build=build)
    return _download(FTP + name, "text/plain", os.path.join(cache_dir, name),
                     lambda raw: parse_dosage_bed(raw, kind, build), cache_dir,
                     length_required=True)


def cnv_versions(build="GRCh38", cache_dir=".clingen"):
    """Recurrent-CNV BED versions on the FTP today, newest first, as ('2.1', 'filename')."""
    if build not in BUILDS:
        raise ValueError(f"build must be one of {BUILDS}")
    found = []
    for name in listing(cache_dir):
        m = CNV_FILE_RE.fullmatch(name)
        if m is not None and m.group(2) == CNV_SUFFIX[build]:
            found.append((tuple(int(p) for p in m.group(1).split(".")), m.group(1), name))
    if not found:
        raise ClinGenError(f"no recurrent-CNV BED for {build} in the FTP index")
    return [(v, n) for _, v, n in sorted(found, reverse=True)]


def recurrent_cnvs(build="GRCh38", version=None, cache_dir=".clingen"):
    """Recurrent CNV regions and breakpoints. Returns (version, track_name, records).

    With no version, the newest on the FTP today. `track_name` is what the file calls itself
    and is not the version: on 2026-12-19 the GRCh38 V2.1 file announces itself as
    `ClinGen_recurrent_CNV_V2.0-hg38`, and the GRCh37 V2.1 file calls itself
    `ClinGen Recurrent CNV` with no version in it at all.
    """
    available = cnv_versions(build, cache_dir)
    if version is None:
        version, name = available[0]
    else:
        match = [n for v, n in available if v == version]
        if not match:
            raise ClinGenError(f"recurrent-CNV {version} for {build} is not on the FTP; "
                               f"available: {[v for v, _ in available]}")
        name = match[0]
    track, recs = _download(FTP + name, "text/plain", os.path.join(cache_dir, name),
                            lambda raw: parse_cnv_bed(raw, build), cache_dir,
                            length_required=True)
    return version, track, recs


def _interval(region, build):
    """A caller's region string as (chrom, start0, end0). 1-based and inclusive on both ends,
    as ClinGen writes a Genomic Location: the first base of a BED row at start 145686999 is
    145687000 here."""
    if build not in BUILDS:
        raise ValueError(f"build must be one of {BUILDS}")
    if not isinstance(region, str):
        raise ValueError(f"expected a region like 'chr1:145687000-147917509', got {region!r}")
    try:
        loc = _location(region.strip(), build)
    except LayoutChanged as e:
        raise ValueError(str(e)) from None
    if loc is None:
        raise ValueError(f"{region!r} is not a region")
    return loc


def overlapping(region, kind="gene", build="GRCh38", cache_dir=".clingen"):
    """Every dosage-curated gene (or region) overlapping `region`, in position order.

    `region` is 1-based and inclusive on both ends, written as ClinGen writes a Genomic
    Location: 'chr1:145687000-147917509'. Returns (generated_date, build, records), and the
    build is in the answer because an empty result carries no record to read it from: the same
    coordinates are a different place on each build, and a query in the other build's
    coordinates usually returns nothing rather than failing. CSF2RA is at
    chrX:1268814-1325218 on GRCh38 and chrX:1387707-1444111 on GRCh37.

    Score 0 means ClinGen evaluated the gene and recorded no evidence, and 40 means it
    evaluated it and judged dosage sensitivity unlikely; both are answers and both are in the
    result with that score. A gene ClinGen has never curated is not in the list at all, so
    `overlapping` cannot return it, and that absence is not a third kind of negative answer.
    """
    chrom, start0, end0 = _interval(region, build)
    generated, recs = dosage_list(kind, build, cache_dir)
    hits = [r for r in recs if r["location"] is not None and r["location"][0] == chrom
            and r["location"][1] < end0 and start0 < r["location"][2]]
    hits.sort(key=lambda r: (r["location"][1], r["location"][2], r["key"]))
    return generated, build, hits


def cross_check(build="GRCh38", cache_dir=".clingen"):
    """Check the gene curation list against both gene BEDs: one curation set in two shapes.

    A complete row dropped from the middle of one of these files leaves a file that passes
    every check inside it — the layout is intact, every row is the right width, the dates and
    vocabulary are ClinGen's, and the count is still above the floor. ClinGen publishes no
    per-file digest and no declared row count, and a locally computed sha256 records the bytes
    that arrived rather than the bytes that should have, so nothing in one file can see a row
    missing from it. The other file that carries the same row can.

    Every BED row must be a curation-list row with the same interval and the same score, and
    every curation-list row with no BED row must be one ClinGen has not evaluated on that axis
    (a BED has one score column, so an unevaluated gene has no row in it).

    Returns {'haplo': (matched, unevaluated), 'triplo': (matched, unevaluated)}.
    """
    _, rows = dosage_list("gene", build, cache_dir)
    placed = {(r["location"][0], r["location"][1], r["location"][2], r["key"]): r
              for r in rows if r["location"] is not None}
    if len(placed) != len(rows):
        raise LayoutChanged(f"{build} gene curation list: {len(rows) - len(placed)} rows have no "
                            f"interval, or two rows share one")
    out = {}
    for axis, kind in (("haplo", "haplo_gene"), ("triplo", "triplo_gene")):
        bed = dosage_bed(kind, build, cache_dir)
        seen = set()
        for b in bed:
            key = (b["chrom"], b["start0"], b["end0"], b["name"])
            row = placed.get(key)
            if row is None:
                raise LayoutChanged(f"{build} {axis}: BED row {b['name']} at chr{b['chrom']}:"
                                    f"{b['start0']}-{b['end0']} has no curation-list row")
            if (row[f"{axis}_score"], row[f"{axis}_evaluated"]) != (b["score"], b["evaluated"]):
                raise LayoutChanged(f"{build} {axis}: {b['name']} is {b['score']} in the BED and "
                                    f"{row[f'{axis}_score']} in the curation list")
            seen.add(key)
        missing = [r for k, r in placed.items() if k not in seen and r[f"{axis}_evaluated"]]
        if missing:
            raise LayoutChanged(f"{build} {axis}: {len(missing)} scored curation-list rows have "
                                f"no BED row, starting with {missing[0]['key']} "
                                f"({missing[0][f'{axis}_score']})")
        out[axis] = (len(seen), len(placed) - len(seen))
    return out


# ---------- clinical actionability ----------

def _brief(value, limit=80):
    """A feed value as it may appear in an error message. A string is truncated and anything
    else is named by its type rather than copied out: a malformed document can carry an
    OMIM-derived field under any key, and an error message is an output like any other."""
    if value is None or isinstance(value, (bool, int, float)):
        return repr(value)
    if isinstance(value, str):
        return repr(value if len(value) <= limit else value[:limit] + "...")
    return f"<{type(value).__name__}>"


def _without_omim(node):
    """Every OMIM-derived field removed, at any depth.

    ClinGen's curated content is CC0, but the actionability feed also carries OMIM's
    identifiers and preferred titles, and ClinGen's attribution page says Johns Hopkins owns
    the OMIM copyright. There is no grant covering a downstream user for those fields, so they
    are removed from the body before anything else reads it — before the result is built,
    before an error message quotes a document, and before the body is cached. A `label` beside
    one of the OMIM keys is OMIM's preferred title; a `label` anywhere else in the feed is
    ClinGen's own wording for an outcome or an intervention and is kept.
    """
    if isinstance(node, list):
        return [_without_omim(v) for v in node]
    if isinstance(node, dict):
        omim_here = any(k in node for k in AC_OMIM_KEYS)
        return {k: _without_omim(v) for k, v in node.items()
                if k not in AC_OMIM_KEYS and not (omim_here and k == "label")}
    return node


def strip_omim(raw):
    """The actionability body with the OMIM-derived fields removed. A body that is not JSON
    comes back unchanged, for `parse_actionability` to report."""
    try:
        docs = json.loads(raw)
    except ValueError:
        return raw
    return json.dumps(_without_omim(docs), indent=2).encode()


def _ac_date(value, what):
    """A release date in the feed's own RFC-822-ish form, as an ISO date."""
    m = AC_DATE_RE.fullmatch(value) if isinstance(value, str) else None
    if m is None:
        raise LayoutChanged(f"{what}: release date {_brief(value)}")
    try:
        day = datetime.date(int(m.group(3)), MONTHS[m.group(2)], int(m.group(1)))
    except (KeyError, ValueError):
        raise LayoutChanged(f"{what}: impossible release date {_brief(value)}")
    if day > datetime.date.today() + datetime.timedelta(days=1):
        raise LayoutChanged(f"{what}: release date {day} is in the future")
    return day.isoformat()


def parse_actionability(raw, group):
    """Parse one age group's actionability summary feed.

    The age group is a path segment, and an unrecognised one answers 200 with the Adult feed,
    so each document's own `context` key is checked against the group that was asked for.

    The OMIM-derived fields are removed first, so no result, message or cached copy can carry
    one. Nothing else is dropped: every clinical field is required to be present and of the
    documented type rather than read with a default, because a key that has gone missing and a
    condition ClinGen records nothing for are different facts.
    """
    if raw == b"":
        raise ClinGenError(f"actionability {group}: empty body")
    try:
        docs = _without_omim(json.loads(raw))
    except ValueError as e:
        raise ClinGenError(f"actionability {group}: not JSON ({e})")
    if not isinstance(docs, list):
        raise LayoutChanged(f"actionability {group}: expected a list, got {type(docs).__name__}")
    if len(docs) < AC_MIN_DOCS[group]:
        raise LayoutChanged(f"actionability {group}: only {len(docs)} documents; "
                            f"expected at least {AC_MIN_DOCS[group]}")
    out, seen = [], set()
    for d in docs:
        if not isinstance(d, dict):
            raise LayoutChanged(f"actionability {group}: a document is {type(d).__name__}")
        doc_id = d.get("docId")
        if not (isinstance(doc_id, str) and DOC_RE.fullmatch(doc_id)):
            raise LayoutChanged(f"actionability {group}: bad docId {_brief(doc_id)}")
        if doc_id in seen:
            raise LayoutChanged(f"actionability {group}: duplicate document {doc_id}")
        seen.add(doc_id)
        ctx = d.get("context")
        if not isinstance(ctx, dict) or list(ctx) != [group]:
            got = list(ctx) if isinstance(ctx, dict) else _brief(ctx)
            raise LayoutChanged(f"actionability: {doc_id} is keyed {got}, asked for {group}")
        c = ctx[group]
        if not isinstance(c, dict):
            raise LayoutChanged(f"actionability {group}: {doc_id} context is not an object")
        if d.get("curationType") not in AC_TYPES:
            raise LayoutChanged(f"actionability {group}: {doc_id} type "
                                f"{_brief(d.get('curationType'))}")
        # ClinGen's own title for the document. Not OMIM's: none of the 292 titles is in OMIM's
        # all-capitals preferred-title form, and the OMIM titles have been removed above.
        title = d.get("disease")
        if not (isinstance(title, str) and title.strip()):
            raise LayoutChanged(f"actionability {group}: {doc_id} title {_brief(title)}")
        status = c.get("status")
        if not isinstance(status, dict):
            raise LayoutChanged(f"actionability {group}: {doc_id} has no status object")
        if status.get("overall") not in AC_STATUS:
            raise LayoutChanged(f"actionability {group}: {doc_id} status "
                                f"{_brief(status.get('overall'))}")
        release = c.get("release")
        if not isinstance(release, dict):
            raise LayoutChanged(f"actionability {group}: {doc_id} has no release object")
        release_date = _ac_date(release.get("date"), f"actionability {group}: {doc_id}")
        # Absent on 5 of the 156 Adult documents and 1 of the 136 Pediatric ones. Absent is the
        # documented state; a present-but-empty or non-string number is a layout change.
        number = release.get("number")
        if "number" in release and not (isinstance(number, str) and number.strip()):
            raise LayoutChanged(f"actionability {group}: {doc_id} release number {_brief(number)}")
        meta = d.get("metadata")
        if not isinstance(meta, dict) or not isinstance(meta.get("lastUpdated"), str):
            raise LayoutChanged(f"actionability {group}: {doc_id} metadata is {_brief(meta)}")
        outcomes = c.get("outcomes")
        if outcomes is not None and not isinstance(outcomes, list):
            raise LayoutChanged(f"actionability {group}: {doc_id} outcomes is {_brief(outcomes)}")
        # The key is absent on the documents ClinGen records no gene list for — it is never
        # null and never []. Reading it with a default would make a key that had gone missing
        # from every document look like 292 documents with no genes.
        if "genes" not in c:
            genes = None                     # ClinGen records no gene list for this document
        elif isinstance(raw_genes := c["genes"], list):
            genes = []
            for g in raw_genes:
                if not isinstance(g, dict):
                    raise LayoutChanged(f"actionability {group}: {doc_id} gene entry is not an object")
                symbol = g.get("gene")
                if not (isinstance(symbol, str) and symbol != "" and symbol == symbol.strip()):
                    raise LayoutChanged(f"actionability {group}: {doc_id} gene {_brief(symbol)}")
                # Every gene entry in both feeds carries this key. Defaulting it to [] would
                # turn a schema change into a document with no conditions.
                if "diseases" not in g:
                    raise LayoutChanged(f"actionability {group}: {doc_id} gene {symbol} has no "
                                        f"diseases key")
                diseases = g["diseases"]
                if not isinstance(diseases, list):
                    raise LayoutChanged(f"actionability {group}: {doc_id} diseases is "
                                        f"{_brief(diseases)}")
                mondo = []
                for dis in diseases:
                    if not isinstance(dis, dict):
                        raise LayoutChanged(f"actionability {group}: {doc_id} disease is not an object")
                    digits = dis.get("preferredMondo")
                    if digits is None:
                        continue             # ClinGen has no MONDO id for this condition
                    if not (isinstance(digits, str) and MONDO_RE.fullmatch(f"MONDO:{digits}")):
                        raise LayoutChanged(f"actionability {group}: {doc_id} preferredMondo "
                                            f"{_brief(digits)}")
                    mondo.append(f"MONDO:{digits}")
                genes.append({"symbol": symbol, "mondo_ids": mondo})
        else:
            raise LayoutChanged(f"actionability {group}: {doc_id} genes is {_brief(c['genes'])}")
        out.append({
            "doc_id": doc_id, "age_group": group, "curation_type": d["curationType"],
            "disease": title, "status": status["overall"],
            "release_number": number, "release_date": release["date"],
            "release_day": release_date, "last_updated": meta["lastUpdated"],
            "genes": genes, "outcomes_present": isinstance(outcomes, list),
            "report": AC_REPORT.format(group=group, doc_id=doc_id)})
    # The feed does not serve the documents in a stable order: two requests seconds apart return
    # the same 156 documents arranged differently, so a position in the reply means nothing and a
    # caller diffing two runs would read a reordering as a change. Sorted by document id.
    return sorted(out, key=lambda r: (len(r["doc_id"]), r["doc_id"]))


def actionability(group, cache_dir=".clingen"):
    """Every actionability summary for one age group, Released and Retracted alike.

    Nothing is filtered: a Retracted document is returned with status 'Retracted' so a caller
    cannot mistake it for a withdrawn record that was never there.

    What is dropped is OMIM's: every disease entry in this feed carries a MIM number, and the
    `label` beside it is OMIM's preferred title. They are removed from the body before it is
    parsed, so the cached file holds the feed without them, and the file's sidecar says so.
    """
    if group not in AGE_GROUPS:
        raise ValueError(f"group must be one of {AGE_GROUPS}; an unrecognised group answers "
                         f"200 with the Adult feed")
    return _download(AC.format(group=group), "application/json",
                     os.path.join(cache_dir, f"clingen_actionability_{group}.json"),
                     lambda raw: parse_actionability(raw, group), cache_dir,
                     sanitise=strip_omim)      # the feed is cached without OMIM's fields


# ---------- reference bases (NCBI) ----------

def ref_bases(accession, start0, end0):
    """Reference bases [start0, end0) of a RefSeq sequence, from NCBI efetch."""
    if not (isinstance(start0, int) and isinstance(end0, int) and 0 <= start0 < end0
            and end0 - start0 <= 10000):
        raise ValueError(f"bad interval [{start0}, {end0})")
    q = urllib.parse.urlencode({"db": "nuccore", "id": accession, "seq_start": start0 + 1,
                                "seq_stop": end0, "rettype": "fasta", "retmode": "text"})
    resp, raw, _ = _open(f"{EFETCH}?{q}", "text/plain")
    if isinstance(resp, urllib.error.HTTPError):
        raise ClinGenError(f"NCBI efetch {accession}: HTTP {resp.code}")
    lines = raw.decode("ascii", "replace").strip().splitlines()
    if not lines or not lines[0].startswith(f">{accession}:{start0 + 1}-{end0} "):
        raise ClinGenError(f"NCBI efetch {accession}: unexpected reply {lines[:1]}")
    seq = "".join(lines[1:]).upper()
    if len(seq) != end0 - start0 or not re.fullmatch(r"[ACGTN]+", seq):
        raise ClinGenError(f"NCBI efetch {accession}: got {len(seq)} bases, expected {end0 - start0}")
    return seq


# ---------- Allele Registry ----------

_G = re.compile(r"(?P<acc>NC_[0-9]+\.[0-9]+):g\.(?P<s>[0-9]+)(?:_(?P<e>[0-9]+))?"
                r"(?:(?P<snv>[ACGT])>(?P<alt>[ACGT])|del(?P<delref>[ACGT]*)|delins(?P<ins>[ACGT]+)"
                r"|ins(?P<insseq>[ACGT]+)|(?P<dup>dup))")


def _parse_g(hgvs):
    """A genomic HGVS on an NC accession as (accession, start0, end0, ref-or-None, alt, dup-span), or None.

    alt is None for a dup, whose inserted sequence is the reference over dup-span.
    """
    m = _G.fullmatch(hgvs)
    if not m:
        return None
    s = int(m["s"]); e = int(m["e"]) if m["e"] else s
    if s < 1 or e < s:
        return None
    if m["snv"]:
        if m["e"]:
            return None
        return m["acc"], s - 1, s, m["snv"], m["alt"], None
    if m["dup"]:
        return m["acc"], e, e, "", None, (s - 1, e)  # inserts a copy of [s-1, e) after e
    if m["insseq"] is not None:
        if e != s + 1:
            return None
        return m["acc"], s, s, "", m["insseq"], None     # between s and s+1
    if m["ins"] is not None:
        return m["acc"], s - 1, e, None, m["ins"], None
    ref = m["delref"] or None
    if ref is not None and len(ref) != e - s + 1:
        return None
    return m["acc"], s - 1, e, ref, "", None


def _check_genomic(ca, entries):
    out = []
    for g in entries:
        build = g.get("referenceGenome")
        if build not in ACCESSIONS:
            continue
        chrom = g.get("chromosome")
        coords = g.get("coordinates")
        hg = g["hgvs"]
        nc = [h.split(":", 1)[0] for h in hg if h.startswith("NC_")]
        if not isinstance(chrom, str) or chrom not in ACCESSIONS[build]:
            raise ClinGenError(f"{ca}: {build} allele without a known chromosome")
        if not nc or set(nc) != {ACCESSIONS[build][chrom]}:
            raise ClinGenError(f"{ca}: {build} chr{chrom} allele on {nc}, expected {ACCESSIONS[build][chrom]}")
        if not (isinstance(coords, list) and len(coords) == 1 and isinstance(coords[0], dict)):
            raise ClinGenError(f"{ca}: expected one coordinate block")
        c = coords[0]
        s, e, ref, alt = c.get("start"), c.get("end"), c.get("referenceAllele"), c.get("allele")
        if not (type(s) is int and type(e) is int and 0 <= s <= e and isinstance(ref, str)
                and isinstance(alt, str) and len(ref) == e - s and re.fullmatch(r"[ACGTN]*", ref + alt)):
            raise ClinGenError(f"{ca}: malformed coordinates {c}")
        if e > LENGTHS[build][chrom]:
            raise ClinGenError(f"{ca}: {build} chr{chrom} interval ends past the chromosome")
        here = [_parse_g(h) for h in hg if h.startswith(nc[0] + ":")]
        if not here or any(p is None for p in here):
            raise ClinGenError(f"{ca}: cannot check {build} HGVS {hg[0]} against its interval")
        for _, ps, pe, pref, palt, dup in here:
            if (ps, pe) != (s, e) or (pref is not None and pref != ref) \
                    or (palt is not None and palt != alt) or (dup and len(alt) != dup[1] - dup[0]):
                raise ClinGenError(f"{ca}: {build} HGVS {hg[0]} disagrees with interval [{s},{e}) {ref}>{alt}")
        out.append({"build": build, "chromosome": chrom, "accession": nc[0],
                    "start0": s, "end0": e, "ref": ref, "alt": alt, "hgvs": hg})
    return out


def _links(ca, ext, key, field):
    items = ext.get(key, [])
    if not isinstance(items, list) or not all(isinstance(x, dict) and type(x.get(field)) is int for x in items):
        raise ClinGenError(f"{ca}: malformed {key} links")
    return [x[field] for x in items]


def _describes(ca, requested_hgvs, genomic, all_hgvs):
    """Check the reply describes the requested allele. Returns True if the registry rewrote it."""
    req = _parse_g(requested_hgvs)
    if requested_hgvs in all_hgvs and (req is None or req[3] is None):
        return False                 # its own expression, with no stated reference to check
    if req is None:
        raise ClinGenError(f"{ca}: reply describes a different allele, or the registry rewrote "
                           f"{requested_hgvs}; only genomic NC_ expressions can be checked. "
                           "Query the genomic HGVS")
    acc, s1, e1, r1, a1, dup1 = req
    mine = [g for g in genomic if g["accession"] == acc]
    if len(mine) != 1:
        raise ClinGenError(f"{ca}: reply describes a different allele (nothing on {acc})")
    g = mine[0]
    lo = max(0, min(s1, g["start0"], dup1[0] if dup1 else s1) - 1)
    hi = max(e1, g["end0"]) + 1
    window = ref_bases(acc, lo, hi)
    if r1 is not None and window[s1 - lo:e1 - lo] != r1:
        raise ReferenceMismatch(f"{requested_hgvs}: states {r1}, but the reference there is "
                                f"{window[s1 - lo:e1 - lo]}")
    if window[g["start0"] - lo:g["end0"] - lo] != g["ref"]:
        raise ClinGenError(f"{ca}: registry reference allele does not match NCBI")
    if dup1:
        a1 = window[dup1[0] - lo:dup1[1] - lo]
    def apply(s, e, alt):
        return window[:s - lo] + alt + window[e - lo:]
    if apply(s1, e1, a1) != apply(g["start0"], g["end0"], g["alt"]):
        raise ClinGenError(f"{ca}: reply describes a different allele ({g['hgvs'][0]}, asked "
                           f"{requested_hgvs})")
    return requested_hgvs not in all_hgvs


def _allele_reply(url, requested_ca=None, requested_hgvs=None):
    resp, raw, _ = _open(url, "application/json")
    status = resp.code if isinstance(resp, urllib.error.HTTPError) else 200
    try:
        doc = json.loads(raw.decode("utf-8-sig"))
    except (UnicodeDecodeError, ValueError):
        raise ClinGenError(f"{url}: HTTP {status}, body is not JSON")
    if not isinstance(doc, dict):
        raise ClinGenError(f"{url}: reply is not a JSON object")
    if status != 200:
        etype, msg = doc.get("errorType"), doc.get("message") or doc.get("description")
        if not isinstance(etype, str):
            raise ClinGenError(f"{url}: HTTP {status} without an errorType")
        if status == 404 and etype == "NotFound" and requested_ca:
            raise NotFound(f"{requested_ca}: not in the Allele Registry")
        if status == 400:
            raise InvalidInput(etype, str(msg))
        raise ClinGenError(f"{url}: HTTP {status} {etype}: {msg}")
    ident = doc.get("@id")
    blank = bool(requested_hgvs) and ident == "_:CA"
    m = re.fullmatch(r"https?://reg\.genome\.network/allele/(CA[0-9]+)", ident) if isinstance(ident, str) else None
    if not (m or blank):
        raise ClinGenError(f"{url}: unexpected @id {ident!r}")
    ca = m.group(1) if m else "_:CA"
    if requested_ca and ca != requested_ca:
        raise ClinGenError(f"asked for {requested_ca}, got {ca}")
    if doc.get("type") != "nucleotide":
        raise ClinGenError(f"{ca}: type {doc.get('type')!r}, expected 'nucleotide'")
    all_hgvs = {}
    for kind in ("genomicAlleles", "transcriptAlleles"):
        items = doc.get(kind, [])
        if not isinstance(items, list):
            raise ClinGenError(f"{ca}: {kind} is not a list")
        for g in items:
            hg = g.get("hgvs") if isinstance(g, dict) else None
            if not isinstance(hg, list) or not hg or not all(isinstance(h, str) for h in hg):
                raise ClinGenError(f"{ca}: {kind} entry without an hgvs list")
            for h in hg:
                all_hgvs[h] = kind
    genomic = _check_genomic(ca, doc.get("genomicAlleles", []))
    if not any(g["build"] == "GRCh38" for g in genomic):
        raise ClinGenError(f"{ca}: no GRCh38 genomic allele in the reply")
    ext = doc.get("externalRecords", {})
    if not isinstance(ext, dict):
        raise ClinGenError(f"{ca}: externalRecords is not an object")
    rs = _links(ca, ext, "dbSNP", "rs")
    vcv = _links(ca, ext, "ClinVarVariations", "variationId")
    titles = doc.get("communityStandardTitle", [])
    if not isinstance(titles, list) or not all(isinstance(t, str) for t in titles):
        raise ClinGenError(f"{ca}: malformed communityStandardTitle")
    normalised = _describes(ca, requested_hgvs, genomic, all_hgvs) if requested_hgvs else False
    if blank:
        raise NotRegistered(f"{requested_hgvs}: valid, but no CA id is registered")
    return {"ca_id": ca, "genomic": genomic, "rsids": [f"rs{v}" for v in rs],
            "clinvar_variation_ids": vcv, "titles": titles,
            "requested_hgvs": requested_hgvs, "normalised": normalised}


def allele(ca_id=None, hgvs=None):
    """Look up one canonical nucleotide allele by CA id or by HGVS (exactly one of the two)."""
    if (ca_id is None) == (hgvs is None):
        raise ValueError("give exactly one of ca_id or hgvs")
    if ca_id is not None:
        if not isinstance(ca_id, str) or not CA_RE.fullmatch(ca_id):
            raise ValueError(f"expected a nucleotide id like 'CA000713', got {ca_id!r}")
        return _allele_reply(f"{REGISTRY}/allele/{ca_id}", requested_ca=ca_id)
    if not isinstance(hgvs, str) or hgvs != hgvs.strip() or not hgvs:
        raise ValueError(f"bad HGVS {hgvs!r}")
    q = urllib.parse.urlencode({"hgvs": hgvs})
    return _allele_reply(f"{REGISTRY}/allele?{q}", requested_hgvs=hgvs)


def join_key(rec, build="GRCh38"):
    """(CA id, CHROM, POS, REF, ALT): the key to join on. An rsID alone is not a key: one RefSNP
    record can carry several alternate alleles, each with its own CA id."""
    return (rec["ca_id"],) + vcf(rec, build)


def vcf(rec, build="GRCh38"):
    """CHROM, POS, REF, ALT for one build. Indels get the preceding (padding) base from NCBI.

    Not left-normalised: the registry places indels at their 3' (HGVS) position, while VCF
    tools left-align. Run `bcftools norm -f <reference>` before joining to a VCF.
    """
    mine = [g for g in rec["genomic"] if g["build"] == build]
    if len(mine) != 1:
        raise ClinGenError(f"{rec['ca_id']}: no single {build} allele")
    g = mine[0]
    if len(g["ref"]) == len(g["alt"]) == 1:
        return g["chromosome"], g["start0"] + 1, g["ref"], g["alt"]
    if g["start0"] == 0:
        raise ClinGenError(f"{rec['ca_id']}: indel at the first base needs a trailing pad")
    pad = ref_bases(g["accession"], g["start0"] - 1, g["start0"])
    return g["chromosome"], g["start0"], pad + g["ref"], pad + g["alt"]
PYHELPER_EOF
) && python3 -c "import clingen; print('clingen.py ready')"
```

Running it twice refuses to overwrite an existing `clingen.py`.

## Look up a gene

```python
import collections
import clingen as cg

created, recs = cg.validity("HGNC:10585")          # SCN1A
for r in sorted(recs, key=lambda r: r["classification_date"]):
    print(f'{r["classification"]:<10} {r["moi"]}  {r["mondo_id"]}  {r["disease_label"]}  ({r["classification_date"][:10]})')
_, d = cg.dosage("HGNC:10585")
print("dosage:", d["haploinsufficiency"], f'(score {d["haplo_score"]})', "|", d["triplosensitivity"], "|", d["date"][:10])
_, allv = cg.curations("validity")
print("file created", created, "|", len(allv), "curations |",
      dict(collections.Counter(r["classification"] for r in allv).most_common()))
```

Output on 2026-12-19:

```text
Definitive AD  MONDO:0100135  Dravet syndrome  (2019-08-20)
Definitive AD  MONDO:0018214  generalized epilepsy with febrile seizures plus  (2019-09-06)
Moderate   AD  MONDO:0000700  familial hemiplegic migraine  (2021-09-14)
Definitive AD  MONDO:0100062  genetic developmental and epileptic encephalopathy  (2025-12-16)
dosage: Sufficient Evidence for Haploinsufficiency (score 3) | No Evidence for Triplosensitivity | 2012-07-06
file created 2026-12-19 | 3764 curations | {'Definitive': 2353, 'Limited': 560, 'Moderate': 463, 'Disputed': 204, 'Strong': 85, 'No Known Disease Relationship': 50, 'Refuted': 49}
```

`validity()` returns `[]`, and `dosage()` returns `None`, when ClinGen has no curation for that
gene in the file of that date. That is a documented empty result, not a failure. Any failure
to download or parse raises `ClinGenError` instead. A symbol such as `"SCN1A"` is refused:
pass the HGNC id, which `ncbi-gene` or HGNC itself resolves.

**`Refuted` and `No Known Disease Relationship` go the other way.** They are curations, so they
come back in the list like any other classification, with a MONDO id, a mode of inheritance, a
date, an expert panel and a report URL. On 2026-12-19 the file held 49 `Refuted` and 50
`No Known Disease Relationship` curations across 91 genes, and for 56 of those 91 there is no
other curation. A gene whose only curation is one of those has a **non-empty** `validity()`
result, and it is the opposite of unstudied: a panel read the literature and wrote down what it
found. Reporting it as "not found" throws away the most decision-relevant answer ClinGen
publishes, and no code path here collapses the two — the empty list means ClinGen has not curated
the gene, and that is the only thing it means.

**The two are not the same finding, though**, and ClinGen's
[classification definitions](https://www.clinicalgenome.org/docs/gene-disease-validity-classification-information/)
keep them apart:

- `Refuted` sits under *contradictory evidence*: "Evidence refuting the initial reported evidence
  for the role of the gene in the specified disease has been reported and significantly outweighs
  any evidence supporting the role." A panel weighed both sides and came down against.
- `No Known Disease Relationship` is a searched absence: "Evidence for a causal role in the
  monogenic disease of interest … has not been reported within the literature". ClinGen renamed it
  from `No Reported Evidence` in August 2019 at the Gene Curation Coalition's suggestion, and the
  older name is the clearer one. These can be candidate genes from linkage, animal models or
  pathway membership — the definition says so — and a claim with minimal evidence goes to
  `Limited`, `Disputed` or `Refuted` instead.

So "a panel concluded the association does not hold" is `Refuted`. For
`No Known Disease Relationship`, report that nobody has reported evidence for it.

## Dosage across an interval

Given a CNV, which dosage-curated genes and regions does it span, and what did ClinGen conclude
about each?

```python
import clingen as cg

generated, build, genes = cg.overlapping("chr1:145687000-147917509")   # 1q21.1, BP2 to BP4
print(f"gene curations on {build}, file of", generated)
for r in genes:
    c, s0, e0 = r["location"]
    print(f'  {r["key"]:<6} chr{c}:{s0 + 1}-{e0:<10} haplo {str(r["haplo_score"]):>4}  '
          f'triplo {str(r["triplo_score"]):>4}  {r["haplo_description"]}')
_, _, regions = cg.overlapping("chr1:145687000-147917509", "region")
for r in regions:
    print(f'  {r["key"]:<11} haplo {str(r["haplo_score"]):>4}  '
          f'triplo {str(r["triplo_score"]):>4}  {r["region_name"]}')
version, track, cnv = cg.recurrent_cnvs()
print(f'recurrent CNV {version} (the file calls itself {track}): '
      f'{sum(1 for r in cnv if r["kind"] == "region")} regions, '
      f'{sum(1 for r in cnv if r["kind"] == "breakpoint")} breakpoints')
```

Output on 2026-12-19:

```text
gene curations on GRCh38, file of 2026-12-19
  HJV    chr1:146017470-146021735  haplo   30  triplo None  Gene associated with autosomal recessive phenotype
  CHD1L  chr1:147172747-147295762  haplo    0  triplo    0  No evidence available
  GJA5   chr1:147756199-147773351  haplo    1  triplo    0  Little evidence for dosage pathogenicity
  GJA8   chr1:147902795-147914486  haplo    0  triplo    0  No evidence available
  ISCA-37428  haplo    0  triplo    1  1q21.1 recurrent (TAR syndrome) region (proximal, BP1-BP3 or BP2-BP3) (includes RBM8A)
  ISCA-46324  haplo   40  triplo    0  1q21.1 population region (gnomAD-SV_v2.1_DEL_1_7699)
  ISCA-37421  haplo    3  triplo    2  1q21.1 recurrent region (distal, BP3-BP4) (includes GJA5)
recurrent CNV 2.1 (the file calls itself ClinGen_recurrent_CNV_V2.0-hg38): 80 regions, 101 breakpoints
```

Five things in that answer are easy to get wrong:

- **The query is 1-based, and the BED row it comes from is 0-based.** ClinGen's recurrent-CNV BED
  writes the proximal 1q21.1 region as `chr1 145686999 146048495`, and 145686999 is a 0-based
  half-open start: the region's first base is 145687000. `overlapping()` takes the interval the
  way ClinGen writes a `Genomic Location` and the way a CNV is reported — 1-based and inclusive on
  both ends — so the example passes 145687000. Passing the BED's own number instead returns the
  same seven rows here, which is exactly why it is worth saying: the mistake is silent.
- **The two files name this region differently.** The recurrent-CNV BED calls it
  "1q21.1 recurrent (TAR syndrome) region (proximal, BP2-BP3) (includes RBM8A)" and the region
  curation list, which is what `overlapping("…", "region")` reads and what is printed above,
  calls it "(proximal, BP1-BP3 or BP2-BP3)". Both are ClinGen's, measured on 2026-12-19. Quote
  the file you read.
- **The gene-level and region-level answers disagree, and both are right.** The best
  haploinsufficiency evidence on any gene here is GJA5's "little evidence" (score 1), while the
  distal region `ISCA-37421` has "sufficient evidence" (score 3). ClinGen curates a recurrent CNV
  as a region when the evidence is for the interval rather than for a gene in it. Query both.
- **HJV's `triplo_score` is `None`, not 0.** ClinGen has not evaluated its triplosensitivity.
  CHD1L's 0 means it did and found no evidence.
- **RBM8A is not in the answer at all**, even though the TAR region is named for it: ClinGen has
  curated its gene–disease validity (`Definitive`, AR, thrombocytopenia-absent radius syndrome)
  and not its dosage sensitivity. The gene is absent from both dosage files, which is why
  `overlapping()` cannot report it — and why "not in the result" must not be read as "ClinGen
  found nothing".
- **`ISCA-46324` is a gnomAD-SV population region scored 40**, i.e. ClinGen's finding is that
  dosage sensitivity there is unlikely. Four of every five rows in the region file are population
  regions like it.

`overlapping()` refuses a region outside the chromosome's length on that build. Pass
`build="GRCh37"` for the other build; a GRCh37 answer can have more rows than a GRCh38 one for the
same curations (see below). **The build is the second value it returns**, because the records are
the only other place it appears and an empty answer has none: the same coordinates are a different
place on each build, and a query in the other build's coordinates usually comes back empty rather
than failing. `chrX:1387707-1387707` returns CSF2RA on GRCh37 and nothing on GRCh38.

```python
import clingen as cg

_, g38 = cg.dosage_list("gene", "GRCh38")
_, g37 = cg.dosage_list("gene", "GRCh37")
print(len(g38), len(g37))
print([(r["key"], r["location"]) for r in g37 if r["key"] == "CSF2RA"])
print([(r["key"], r["location"]) for r in g38 if r["key"] == "CSF2RA"])
```

Output on 2026-12-19:

```text
1553 1555
[('CSF2RA', ('Y', 1268813, 1325218)), ('CSF2RA', ('X', 1387706, 1444111))]
[('CSF2RA', ('X', 1268813, 1325218))]
```

The two extra GRCh37 rows are the pseudoautosomal genes `CSF2RA` and `VAMP7`, each curated once
and listed on both X and Y. **So the gene symbol is not a key in the GRCh37 files**, and the
helper keys a row on the symbol plus its interval. Note also that CSF2RA's GRCh37 chrY interval
is the same pair of numbers the GRCh38 file gives for chrX, while VAMP7's three intervals all
differ as a lift-over would; check a pseudoautosomal gene's coordinates against the build you
are working on, and name the build in every answer.

## Clinical actionability

ClinGen's actionability panels assess gene–condition pairs for whether an intervention changes
the outcome. **This skill retrieves the index of those assessments, not their scores.**

The scores are public, and this page said otherwise until 2026-12-19. ClinGen's
[downloads page](https://search.clinicalgenome.org/kb/downloads) links scored TSV exports for
both age groups, and they work: `…/ac/Adult/api/summ/scoring?format=tsv&excludeNotScored=true`
returned 1,770,006 bytes and 3,885 rows on 2026-12-19, with the five dimensions in
`prelim-severity`, `prelim-likelihood`, `prelim-natureOfIntervention`, `prelim-effectiveness`
and their `final-` counterparts, plus `…/summ/assertion?format=tsv&assertionType=all` and
`…/summ?format=tsv`. There is also a JSON-LD route whose own metadata reads "AC-Sepio.Beta-1
(Unofficial)" and "an initial prototype … has not been reviewed nor finalized … We expect it to
differ significantly from the final schema".

The skill still stops at the index, for two reasons it can state rather than one it got wrong.
The scoring TSV is one row per scorer per intervention — 3,885 rows for 156 documents, with
preliminary and final columns that disagree — so a reader who wants a document's score needs the
scoring SOP, not a parser. And those exports carry `geneOmim` and `omim` columns, so they land a
downstream user in exactly the question this skill answers for the index. Fetch them yourself if
you want the scores; the `report` field gives you the page.

```python
import collections
import clingen as cg

for group in ("Adult", "Pediatric"):
    recs = cg.actionability(group)
    by_status = collections.Counter(r["status"] for r in recs)
    genes = {g["symbol"] for r in recs if r["genes"] is not None for g in r["genes"]}
    print(f'{group}: {len(recs)} documents {dict(by_status)}, {len(genes)} genes, '
          f'{sum(1 for r in recs if r["genes"] is None)} with no gene list, '
          f'{sum(1 for r in recs if not r["outcomes_present"])} with no outcome block')
for r in cg.actionability("Adult"):
    if r["genes"] is not None and any(g["symbol"] == "SDHB" for g in r["genes"]):
        print(f'  {r["doc_id"]}  {r["status"]:<9} release {r["release_number"]}  '
              f'{r["release_day"]}  {r["disease"]}')
```

Output on 2026-12-19:

```text
Adult: 156 documents {'Released': 151, 'Retracted': 5}, 269 genes, 2 with no gene list, 29 with no outcome block
Pediatric: 136 documents {'Released': 136}, 283 genes, 1 with no gene list, 22 with no outcome block
  AC130  Retracted release 2.0.0  2019-04-04  Hereditary Paragangliomas- Pheochromocytoma Syndrome (Paragangliomas 4)
  AC150  Released  release 2.0.0  2026-10-22  Hereditary Paraganglioma-Pheochromocytoma Syndromes
```

SDHB is in two Adult documents, and one of them is retracted. **`actionability()` filters
nothing**: a retracted document is returned with `status` `Retracted` rather than dropped, so it
cannot be mistaken for a document that was never there. Filter on `status` yourself, and expect
more than one document per gene — the four retracted SDHx paraganglioma documents are single-gene
and dated 2019, and the released `AC150` covers seven genes and is dated 2026.

Three other things the feed does:

- **An unrecognised age group answers 200 with the Adult feed.** `/ac/Nonsense/api/summ` returns
  the same 156 documents as `/ac/Adult/api/summ`, keyed `Adult`. Checking the URL you sent proves
  nothing; the helper refuses a group outside `("Adult", "Pediatric")` *and* checks each
  document's own `context` key against the group it asked for. Omitting the group entirely 404s,
  so a missing group fails loudly and a misspelt one does not.
- **`genes` is an absent key, not a null and not `[]`.** Two Adult documents and one Pediatric
  one record no gene list, and on those the key is simply not there. The helper returns `None`
  for that, so it cannot be iterated by accident, keeps `[]` as `[]` if ClinGen ever writes one
  (that would be ClinGen's own empty answer), and raises `LayoutChanged` on an explicit `null` —
  a fourth state that does not occur today and should be looked at rather than guessed at.
- **`status.assertion` is `Incomplete` on all 292 documents** in both feeds, so it is not a
  verdict about anything. `status.overall` is the field that distinguishes them.

The per-document routes are worse behaved than the feed, and the helper does not use them:
`/ac/<group>/api/doc/<id>` answers **200 with an empty body** for a document that exists;
`/ac/<group>/api/doc/<unknown id>` answers **500 with a JSON `error` naming the missing
document**; and `/ac/<group>/api/sepio/doc/<unknown id>` returns nothing at all and times out.
The report page, which `report` gives you, 404s cleanly on an unknown id.

## Look up a variant's canonical allele

```python
import clingen as cg

a = cg.allele(ca_id="CA000713")
print(a["ca_id"], a["titles"][0], a["rsids"], "ClinVar", a["clinvar_variation_ids"])
for g in a["genomic"]:
    print(f'  {g["build"]} {g["accession"]} [{g["start0"]},{g["end0"]}) {g["ref"] or "-"}>{g["alt"] or "-"}  {g["hgvs"][0]}')
print("VCF GRCh38:", *cg.vcf(a))
for h in ["NM_007294.4:c.1067del", "NC_000017.11:g.43094464delT", "NC_000017.11:g.43124026_43124027del"]:
    b = cg.allele(hgvs=h)
    print(h, "->", b["ca_id"], *(["(normalised)"] if b["normalised"] else []))
try:
    cg.allele(hgvs="NC_000001.11:g.123456789T>C")
except cg.NotRegistered as e:
    print("not registered:", e)
```

Output on 2026-12-19:

```text
CA000713 NM_007294.4(BRCA1):c.1067del (p.Gln356ArgfsTer18) ['rs80357796'] ClinVar [54115]
  GRCh38 NC_000017.11 [43094463,43094464) T>-  NC_000017.11:g.43094464del
  GRCh37 NC_000017.10 [41246480,41246481) T>-  NC_000017.10:g.41246481del
VCF GRCh38: 17 43094463 CT C
NM_007294.4:c.1067del -> CA000713
NC_000017.11:g.43094464delT -> CA000713 (normalised)
NC_000017.11:g.43124026_43124027del -> CA10590041 (normalised)
not registered: NC_000001.11:g.123456789T>C: valid, but no CA id is registered
```

The third lookup is a 2-base deletion written one base earlier inside a repeat. The registry
returns it at its canonical position, and the helper confirmed it is the same allele by
applying both to the GRCh38 reference. `NotFound` is raised only for the registry's documented
`NotFound` reply to a CA id. A 404 on an HGVS lookup, any 5xx, or a reply that isn't the
documented JSON raises `ClinGenError`.

## Get the files

| File | URL | Size on 2026-12-19 |
|---|---|---|
| Gene–disease validity | `https://search.clinicalgenome.org/kb/gene-validity/download` | 1,149,506 B, 3,764 curations |
| Dosage sensitivity (genes) | `https://search.clinicalgenome.org/kb/gene-dosage/download` | 327,654 B, 1,720 genes |
| Dosage genes with intervals | `https://ftp.clinicalgenome.org/ClinGen_gene_curation_list_GRCh38.tsv` | 251,991 B, 1,553 rows (GRCh37: 1,555) |
| Dosage regions with intervals | `https://ftp.clinicalgenome.org/ClinGen_region_curation_list_GRCh38.tsv` | 99,856 B, 516 rows |
| Haploinsufficiency BED | `https://ftp.clinicalgenome.org/ClinGen_haploinsufficiency_gene_GRCh38.bed` | 50,068 B, 1,552 rows |
| Triplosensitivity BED | `https://ftp.clinicalgenome.org/ClinGen_triplosensitivity_gene_GRCh38.bed` | 42,873 B, 1,345 rows |
| Recurrent CNV map | `https://ftp.clinicalgenome.org/ClinGen_recurrent_CNV_V2.1-hg38.bed` | 15,822 B, 181 rows (80 regions) |
| Actionability index | `https://actionability.clinicalgenome.org/ac/Adult/api/summ` | 646,020 B, 156 documents |

Swap `GRCh38` for `GRCh37` in the FTP names, and `Adult` for `Pediatric` in the feed. The FTP
index listed 32 files on 2026-12-19: those above, unlikely-region BEDs for both axes, the
recurrent CNVs as `.aed` for ChAS, V2.0 of the recurrent-CNV BED and `.aed` alongside V2.1, a
`mondo_titles.tsv` and two BigBeds. `listing()` returns the set as it is today.

Everything but the recurrent-CNV map is **regenerated daily** — the FTP `README` says so — and
`https://ftp.clinicalgenome.org/archive/` keeps a **dated directory per day**: 2,208 of them on
2026-12-19, from `20201201/` to `20261218/`. The newest held 32 files, the oldest 13, so the file
set has grown and an old date is not a drop-in substitute for a new one. Neither the `README` nor
the index says the archive is there. The helper reads only the current directory; the archived
copies are ordinary files served the same way — `archive/20261218/ClinGen_gene_curation_list_GRCh38.tsv`
is 251,991 bytes, 1,553 rows, dated `#18 Dec,2026` — so a dated copy can be parsed with
`parse_dosage_tsv()` directly.

Each file states its own date — `FILE CREATED: <date>` on the CSVs, `#19 Dec,2026` on the TSVs —
and the helper returns it with the records. Record it alongside any result. The CSVs have a
4-line title block, the header on line 5, and `+++` separator rows on lines 4 and 6. The TSVs put
their metadata and header in `#` lines, including the one line that states the build; the BEDs
lead with a `track` line.

**What catches a truncated file, and what does not.** Measured on 2026-12-19: the two download
CSVs and every FTP file serve a `Content-Length`, and the FTP directory index and both
actionability feeds do not. So the transport catches a short body on the files that declare their
length, and `_download` now refuses a file from one of those URLs if the header is missing
altogether — without it a short body is undetectable, and the sha256 in the sidecar is computed
from the bytes that arrived, so it would record the short body rather than catch it. The sidecar
says which length was served.

That leaves the case a length cannot see: **a complete row dropped from the middle of a file**,
with the rest well-formed. Such a file passes the title and header checks, the per-row width
check, the vocabulary and date checks and the row-count floor, and if the server's own length
matches what it sent, the transport too. ClinGen publishes no per-file digest and no declared row
count, so nothing inside one file can see it.

- For the **gene curation list and the two gene BEDs**, `cross_check()` can: they are one
  curation set in two shapes, and a row missing from either is a row the other still has. Drop
  one and it names the gene.
- For the **two download CSVs and the region list** there is no sibling file, and we have not
  found anything that catches it. A dropped row there is a gene that silently has no curation:
  the example above would return `[]` for a gene whose only `No Known Disease Relationship`
  curation had gone. If that matters to you, fetch yesterday's copy from `archive/` and compare
  the counts.
- The **actionability feed** serves no length at all, so a truncated reply is caught by the JSON
  failing to parse plus a document-count floor, and a dropped document is caught by neither.

## Joining to other skills

- **`clinvar`:** an allele's `clinvar_variation_ids` are ClinVar VCV ids. ClinGen expert-panel
  *variant* classifications appear in ClinVar as 3-star (expert panel) submissions.
- **`gnomad` and any VCF:** join on `join_key()`, which is the CA id plus the `vcf()` form
  (CHROM, POS, REF, ALT on GRCh38), after left-normalising it. **Never join on an rsID alone.**
  An rsID names a dbSNP RefSNP record that can hold several alternate alleles at one position,
  each a different CA id, so an rsID match must also match the alternate allele. For dosage,
  gnomAD's LOEUF is population evidence and ClinGen's haploinsufficiency score is an expert
  curation; keep the two apart.
- **`hpo-monarch` and `orphanet`:** join diseases on `mondo_id`. Orphanet maps ORPHAcodes to
  MONDO through its own cross-references.
- **`hgnc`, between ClinGen's own two dosage surfaces.** The web CSV keys genes by HGNC id and
  the FTP files key them by NCBI Gene id; neither carries the other's. `hgnc`'s `entrez_id`
  column is the crosswalk, and on 2026-12-19 it mapped all 1,553 FTP rows to an HGNC id. Joining
  on the symbol instead loses genes: by symbol, 18 FTP genes look absent from the CSV; by HGNC
  id, 9 are, and the other 9 are genes the FTP still names by a retired symbol the CSV has
  already renamed (`GBA`→`GBA1`, `TTC37`→`SKIC3`, `LRRC6`→`DNAAF11` and six more). 176 genes in
  the CSV have no FTP row at all.

## Try it

Builds the helper in a fresh directory, then checks live data and stubbed failures.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > clingen.py <<'PYHELPER_EOF'
"""ClinGen gene-disease validity, dosage sensitivity, actionability and Allele Registry lookups.

Standard library only. ClinGen's curated content is CC0 1.0 (clinicalgenome.org/docs/terms-of-use).
"""
import csv, datetime, hashlib, http.client, io, json, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

UA = "heurekaskills-clingen/1.1 (+https://heurekaskills.com/clingen/)"
FILES = {
    "validity": "https://search.clinicalgenome.org/kb/gene-validity/download",
    "dosage": "https://search.clinicalgenome.org/kb/gene-dosage/download",
}
REGISTRY = "https://reg.clinicalgenome.org"
EFETCH = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"

VALIDITY_HEADER = ["GENE SYMBOL", "GENE ID (HGNC)", "DISEASE LABEL", "DISEASE ID (MONDO)",
                   "MOI", "SOP", "CLASSIFICATION", "ONLINE REPORT", "CLASSIFICATION DATE", "GCEP"]
DOSAGE_HEADER = ["GENE SYMBOL", "HGNC ID", "HAPLOINSUFFICIENCY", "TRIPLOSENSITIVITY",
                 "ONLINE REPORT", "DATE"]
TITLES = {"validity": "CLINGEN GENE DISEASE VALIDITY CURATIONS",
          "dosage": "CLINGEN DOSAGE SENSITIVITY CURATIONS"}
MIN_ROWS = {"validity": 3000, "dosage": 1500}

CLASSIFICATIONS = {"Definitive", "Strong", "Moderate", "Limited", "Disputed", "Refuted",
                   "No Known Disease Relationship"}
MOI = {"AD": "autosomal dominant", "AR": "autosomal recessive", "XL": "X-linked",
       "SD": "semidominant", "MT": "mitochondrial", "UD": "undetermined"}
# ClinGen dosage scores; "Not yet evaluated" is a status, not a score.
HAPLO = {"No Evidence for Haploinsufficiency": 0, "Little Evidence for Haploinsufficiency": 1,
         "Emerging Evidence for Haploinsufficiency": 2, "Sufficient Evidence for Haploinsufficiency": 3,
         "Gene Associated with Autosomal Recessive Phenotype": 30,
         "Dosage Sensitivity Unlikely for Haploinsufficiency": 40, "Not yet evaluated": None}
TRIPLO = {"No Evidence for Triplosensitivity": 0, "Little Evidence for Triplosensitivity": 1,
          "Emerging Evidence for Triplosensitivity": 2, "Sufficient Evidence for Triplosensitivity": 3,
          "Gene Associated with Autosomal Recessive Phenotype": 30,
          "Dosage Sensitivity Unlikely for Triplosensitivity": 40, "Not yet evaluated": None}

# ---- ClinGen's FTP dosage files ----
FTP = "https://ftp.clinicalgenome.org/"
BUILDS = ("GRCh38", "GRCh37")
# The recurrent-CNV filenames spell GRCh37 "hg37"; the TSV build line for the same build says
# "hg19". Both name GRCh37.
CNV_SUFFIX = {"GRCh38": "hg38", "GRCh37": "hg37"}
# A BED's own track line spells GRCh37 "hg19", so the filename and the file disagree.
BED_DB = {"GRCh38": "hg38", "GRCh37": "hg19"}
_DOSAGE_TAIL = (["Haploinsufficiency Score", "Haploinsufficiency Description"]
                + [f"Haploinsufficiency PMID{i}" for i in range(1, 7)]
                + ["Triplosensitivity Score", "Triplosensitivity Description"]
                + [f"Triplosensitivity PMID{i}" for i in range(1, 7)]
                + ["Date Last Evaluated", "Haploinsufficiency Disease ID",
                   "Triplosensitivity Disease ID"])
TSV_HEADERS = {"gene": ["Gene Symbol", "Gene ID", "cytoBand", "Genomic Location"] + _DOSAGE_TAIL,
               "region": ["ISCA ID", "ISCA Region Name", "cytoBand", "Genomic Location"] + _DOSAGE_TAIL}
TSV_FILES = {"gene": "ClinGen_gene_curation_list_{build}.tsv",
             "region": "ClinGen_region_curation_list_{build}.tsv"}
TSV_TITLES = {"gene": "#ClinGen Gene Curation Results",
              "region": "#ClinGen Region Curation Results"}
TSV_MIN_ROWS = {"gene": 1400, "region": 450}
BED_FILES = {"haplo_gene": ("ClinGen_haploinsufficiency_gene_{build}.bed", 1400),
             "triplo_gene": ("ClinGen_triplosensitivity_gene_{build}.bed", 1200),
             "haplo_unlikely_region": ("ClinGen_haploinsufficiency_unlikely_region_{build}.bed", 300),
             "triplo_unlikely_region": ("ClinGen_triplosensitivity_unlikely_region_{build}.bed", 80)}
# The four dosage BEDs hold the same shape and, between the two gene files, the same intervals
# with different scores. The track name is the only thing in the body that says which file it
# is, so each file is required to carry its own. Both builds of a file carry the same name.
BED_TRACK_NAMES = {"haplo_gene": "ClinGen Gene Curation Haploinsufficiency Scores",
                   "triplo_gene": "ClinGen Gene Curation Triplosensitivity Scores",
                   "haplo_unlikely_region":
                       "ClinGen Region Haploinsufficiency Dosage Sensitivity Unlikely Scores",
                   "triplo_unlikely_region":
                       "ClinGen Region Triplosensitivity Dosage Sensitivity Unlikely Scores"}
BED_TRACK_RE = re.compile(r"track name='([^']*)' db=(\S+)")
CNV_FILE_RE = re.compile(r"ClinGen_recurrent_CNV_V([0-9]+(?:\.[0-9]+)*)-(hg[0-9]+)\.bed")
CNV_MIN_ROWS = 150
# Every spelling of a build that appears anywhere in these files, and a token pattern that
# matches a whole token only: `hg380` is not `hg38`.
BUILD_TOKENS = {"GRCh38": frozenset({"hg38", "grch38"}),
                "GRCh37": frozenset({"hg19", "hg37", "grch37"})}
BUILD_TOKEN_RE = re.compile(r"\b(?:hg[0-9]+|grch[0-9]+)\b", re.IGNORECASE)
# The orange rows are recurrent regions and the black ones segmental-duplication breakpoints.
# The GRCh37 file uses two shades of orange for the regions; GRCh38 uses one.
CNV_KIND = {"255,111,0": "region", "255,102,0": "region", "0,0,0": "breakpoint"}
TRACK_ATTR_RE = re.compile(r'([A-Za-z]+)="([^"]*)"')
LISTING_MIN = 20

# The FTP score column. The FTP README documents 30 and 40; it does not document "Not yet
# evaluated", -1 or an empty score, and all three are in the live files.
FTP_SCORES = {"0": "No evidence available",
              "1": "Little evidence for dosage pathogenicity",
              "2": "Some evidence for dosage pathogenicity",
              "3": "Sufficient evidence for dosage pathogenicity",
              "30": "Gene associated with autosomal recessive phenotype",
              "40": "Dosage sensitivity unlikely"}
FTP_UNSCORED = {"Not yet evaluated": "Not yet evaluated", "-1": "", "": ""}
NO_LOCATION = "tbd"
LOC_RE = re.compile(r"[Cc][Hh][Rr]([0-9]{1,2}|[XxYy]):([0-9]+)-([0-9]+)")
TSV_DATE_RE = re.compile(r"#([0-9]{1,2}) ([A-Z][a-z]{2}),([0-9]{4})")
MONTHS = {m: i for i, m in enumerate(
    ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"), 1)}
LISTING_RE = re.compile(r'<a href="([^"?/][^"]*)">')
DISEASE_ID_RE = re.compile(r"[A-Za-z]+:[0-9]+")
ISCA_RE = re.compile(r"ISCA-[0-9]+")
DIGITS_RE = re.compile(r"[0-9]+")

# ---- clinical actionability ----
AC = "https://actionability.clinicalgenome.org/ac/{group}/api/summ"
AC_REPORT = "https://actionability.clinicalgenome.org/ac/{group}/ui/stg2SummaryRpt?doc={doc_id}"
AGE_GROUPS = ("Adult", "Pediatric")
AC_MIN_DOCS = {"Adult": 120, "Pediatric": 100}
AC_STATUS = ("Released", "Retracted")
AC_TYPES = ("Gene-Condition", "Variant-Condition")
DOC_RE = re.compile(r"AC[0-9]+")
# OMIM identifiers, at every depth the feed carries them: on a gene entry, on a disease entry,
# and inside the outcome scoring blocks. A `label` beside one of these is OMIM's preferred
# title. ClinGen's curated content is CC0; OMIM's is not ClinGen's to pass on.
AC_OMIM_KEYS = ("omim", "disOmim", "geneOmim")
AC_DATE_RE = re.compile(r"[A-Z][a-z]{2}, ([0-9]{2}) ([A-Z][a-z]{2}) ([0-9]{4}) "
                        r"[0-9]{2}:[0-9]{2}:[0-9]{2} [+-][0-9]{4}")

HGNC_RE = re.compile(r"HGNC:[1-9][0-9]*")
MONDO_RE = re.compile(r"MONDO:[0-9]{7}")
CA_RE = re.compile(r"CA[0-9]+")
STAMP_RE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{3})?(Z|[+-][0-9]{2}:[0-9]{2})?")
VALIDITY_URL = re.compile(r"https://search\.clinicalgenome\.org/kb/gene-validity/(CGGV|CGGCIEX):assertion_[A-Za-z0-9_.:-]+")
DOSAGE_URL = "https://search.clinicalgenome.org/kb/gene-dosage/"

# Primary-assembly RefSeq accessions (NCBI assembly reports GRCh38.p14 and GRCh37.p13).
GRCH38 = {"1": "NC_000001.11", "2": "NC_000002.12", "3": "NC_000003.12", "4": "NC_000004.12",
          "5": "NC_000005.10", "6": "NC_000006.12", "7": "NC_000007.14", "8": "NC_000008.11",
          "9": "NC_000009.12", "10": "NC_000010.11", "11": "NC_000011.10", "12": "NC_000012.12",
          "13": "NC_000013.11", "14": "NC_000014.9", "15": "NC_000015.10", "16": "NC_000016.10",
          "17": "NC_000017.11", "18": "NC_000018.10", "19": "NC_000019.10", "20": "NC_000020.11",
          "21": "NC_000021.9", "22": "NC_000022.11", "X": "NC_000023.11", "Y": "NC_000024.10",
          "MT": "NC_012920.1"}
GRCH37 = {c: (a if c == "MT" else a.rsplit(".", 1)[0] + "." + str(int(a.rsplit(".", 1)[1]) - 1))
          for c, a in GRCH38.items()}
ACCESSIONS = {"GRCh38": GRCH38, "GRCh37": GRCH37}
LENGTHS = {
    "GRCh38": {"1": 248956422, "2": 242193529, "3": 198295559, "4": 190214555, "5": 181538259,
               "6": 170805979, "7": 159345973, "8": 145138636, "9": 138394717, "10": 133797422,
               "11": 135086622, "12": 133275309, "13": 114364328, "14": 107043718, "15": 101991189,
               "16": 90338345, "17": 83257441, "18": 80373285, "19": 58617616, "20": 64444167,
               "21": 46709983, "22": 50818468, "X": 156040895, "Y": 57227415, "MT": 16569},
    "GRCh37": {"1": 249250621, "2": 243199373, "3": 198022430, "4": 191154276, "5": 180915260,
               "6": 171115067, "7": 159138663, "8": 146364022, "9": 141213431, "10": 135534747,
               "11": 135006516, "12": 133851895, "13": 115169878, "14": 107349540, "15": 102531392,
               "16": 90354753, "17": 81195210, "18": 78077248, "19": 59128983, "20": 63025520,
               "21": 48129895, "22": 51304566, "X": 155270560, "Y": 59373566, "MT": 16569}}


class ClinGenError(Exception):
    """A request failed, or a reply or file was not what ClinGen documents."""

class LayoutChanged(ClinGenError):
    """A download no longer has the documented layout or vocabulary."""

class NotFound(ClinGenError):
    """The Allele Registry's documented NotFound reply for the requested CA id."""

class NotRegistered(ClinGenError):
    """A valid HGVS expression that has no canonical allele (CA) id yet."""

class ReferenceMismatch(ClinGenError):
    """The request states a reference base that is not the reference at that position."""

class InvalidInput(ClinGenError):
    """The Allele Registry rejected the HGVS or id; .error_type is its errorType."""
    def __init__(self, error_type, message):
        super().__init__(f"{error_type}: {message}")
        self.error_type = error_type


def _arrived(url, final):
    """The URL that answered, having checked it is the one we asked. urllib follows redirects
    without telling the caller, so a 302 to another host answers 200 with a body this code
    would otherwise parse and cache under ClinGen's own URL. A guard on the URL sent proves
    nothing about where the bytes came from: the host that answered is the provenance."""
    if not isinstance(final, str):
        raise ClinGenError(f"{url}: the reply does not say which URL answered")
    asked, got = urllib.parse.urlsplit(url), urllib.parse.urlsplit(final)
    if (asked.scheme, asked.netloc) != (got.scheme, got.netloc):
        raise ClinGenError(f"{url}: asked {asked.scheme}://{asked.netloc}, answered by "
                           f"{got.scheme}://{got.netloc} ({final})")
    return final


def _open(url, accept):
    """Fetch one URL. Returns (headers or HTTPError, body, the URL that answered)."""
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
    last = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                status, headers, body, final = r.status, r.headers, r.read(), r.url
            final = _arrived(url, final)
            if status != 200:
                raise ClinGenError(f"{url}: HTTP {status}")
            expect = headers.get("Content-Length")
            if expect is not None and int(expect) != len(body):
                raise ClinGenError(f"{url}: got {len(body)} bytes, Content-Length {expect}")
            return headers, body, final
        except urllib.error.HTTPError as e:
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
            if e.code in (429, 500, 502, 503, 504):
                last = ClinGenError(f"{url}: HTTP {e.code}")
            else:
                # 4xx: the caller decides what it means, but only if ClinGen said it.
                return e, body, _arrived(url, e.url)
        except (OSError, http.client.HTTPException) as e:
            last = ClinGenError(f"{url}: {type(e).__name__}: {e}")
        time.sleep(2 * (attempt + 1))
    raise last


# ---------- curation files ----------

def _stamp(value, what):
    if not STAMP_RE.fullmatch(value):
        raise LayoutChanged(f"{what}: bad date {value!r}")
    try:
        datetime.date.fromisoformat(value[:10])
    except ValueError:
        raise LayoutChanged(f"{what}: impossible date {value!r}")


def parse(raw, kind):
    """Parse a downloaded curation file. Returns (file_created, records)."""
    header = {"validity": VALIDITY_HEADER, "dosage": DOSAGE_HEADER}[kind]
    text = _text(raw, kind)
    try:
        rows = list(csv.reader(io.StringIO(text, newline=""), strict=True))
    except csv.Error as e:
        raise LayoutChanged(f"{kind}: CSV error {e}")
    width = len(header)
    if len(rows) < 7 or any(len(r) != width for r in rows):
        raise LayoutChanged(f"{kind}: expected {width} fields on every line")
    if rows[0][0] != TITLES[kind] or not rows[1][0].startswith("FILE CREATED: "):
        raise LayoutChanged(f"{kind}: title block changed")
    created = rows[1][0][len("FILE CREATED: "):]
    try:
        day = datetime.date.fromisoformat(created)
    except ValueError:
        raise LayoutChanged(f"{kind}: bad FILE CREATED {created!r}")
    if day > datetime.date.today() + datetime.timedelta(days=1):
        raise LayoutChanged(f"{kind}: FILE CREATED {created} is in the future")
    if rows[4] != header or not all(set(c) <= {"+"} and c for c in rows[3] + rows[5]):
        raise LayoutChanged(f"{kind}: header changed: {rows[4]}")
    out, seen = [], set()
    for r in rows[6:]:
        if any(c != c.strip() or c == "" for c in r):
            raise LayoutChanged(f"{kind}: blank or padded field in {r[:2]}")
        if kind == "validity":
            rec = {"gene_symbol": r[0], "hgnc_id": r[1], "disease_label": r[2], "mondo_id": r[3],
                   "moi": r[4], "sop": r[5], "classification": r[6], "report": r[7],
                   "classification_date": r[8], "gcep": r[9]}
            if not MONDO_RE.fullmatch(rec["mondo_id"]):
                raise LayoutChanged(f"validity: bad MONDO id {rec['mondo_id']!r}")
            if rec["classification"] not in CLASSIFICATIONS:
                raise LayoutChanged(f"validity: unknown classification {rec['classification']!r}")
            if rec["moi"] not in MOI:
                raise LayoutChanged(f"validity: unknown MOI {rec['moi']!r}")
            if not re.fullmatch(r"SOP[0-9]+", rec["sop"]):
                raise LayoutChanged(f"validity: bad SOP {rec['sop']!r}")
            if not VALIDITY_URL.fullmatch(rec["report"]):
                raise LayoutChanged(f"validity: unexpected report URL {rec['report']!r}")
            _stamp(rec["classification_date"], "validity")
        else:
            rec = {"gene_symbol": r[0], "hgnc_id": r[1], "haploinsufficiency": r[2],
                   "triplosensitivity": r[3], "report": r[4], "date": r[5]}
            if rec["haploinsufficiency"] not in HAPLO or rec["triplosensitivity"] not in TRIPLO:
                raise LayoutChanged(f"dosage: unknown score text for {rec['hgnc_id']}")
            rec["haplo_score"] = HAPLO[rec["haploinsufficiency"]]
            rec["triplo_score"] = TRIPLO[rec["triplosensitivity"]]
            if rec["report"] != DOSAGE_URL + rec["hgnc_id"]:
                raise LayoutChanged(f"dosage: report URL {rec['report']!r} is not this row's gene")
            _stamp(rec["date"], "dosage")
        if not HGNC_RE.fullmatch(rec["hgnc_id"]):
            raise LayoutChanged(f"{kind}: bad HGNC id {rec['hgnc_id']!r}")
        # One curation per report (validity) or per gene (dosage). A gene can have several
        # validity curations for the same disease, mode and panel; they differ by report.
        key = rec["report"]
        if key in seen:
            raise LayoutChanged(f"{kind}: duplicate record {key}")
        seen.add(key)
        out.append(rec)
    if len(out) < MIN_ROWS[kind]:
        raise LayoutChanged(f"{kind}: only {len(out)} records; expected at least {MIN_ROWS[kind]}")
    return created, out


def _sidecar(path):
    return path + ".sha256.json"


def _cached(path, url, parse_fn):
    try:
        with open(_sidecar(path)) as f:
            meta = json.load(f)
        with open(path, "rb") as f:
            raw = f.read()
    except (OSError, ValueError):
        return None
    if not (isinstance(meta, dict) and meta.get("url") == url and meta.get("size") == len(raw)
            and meta.get("sha256") == hashlib.sha256(raw).hexdigest()):
        return None
    try:
        return parse_fn(raw)
    except ClinGenError:
        return None


def _download(url, accept, path, parse_fn, cache_dir, sanitise=None, length_required=False):
    """Fetch, verify, then cache. A cached copy that fails verification is fetched again, and
    nothing is written until the reply has parsed.

    `sanitise` rewrites the body before anything else reads it, so the bytes parsed, the bytes
    cached and the bytes digested are one and the same. `length_required` refuses a reply with
    no Content-Length from a URL that always serves one: without the header a body truncated
    on a row boundary is invisible, and the sha256 below is computed from the bytes that
    arrived, so it records a short body rather than catching one.
    """
    os.makedirs(cache_dir, exist_ok=True)
    hit = _cached(path, url, parse_fn)
    if hit is not None:
        return hit
    headers, raw, final = _open(url, accept)
    if isinstance(headers, urllib.error.HTTPError):
        raise ClinGenError(f"{url}: HTTP {headers.code}")
    served = headers.get("Content-Length")
    if length_required and served is None:
        raise ClinGenError(f"{url}: no Content-Length. This URL always serves one, and without "
                           f"it a body cut short on a row boundary cannot be detected")
    stored = raw if sanitise is None else sanitise(raw)
    result = parse_fn(stored)
    meta = {"url": url, "answered_by": final,
            "accessed": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
            "served_length": None if served is None else int(served),
            "size": len(stored), "sha256": hashlib.sha256(stored).hexdigest(),
            "stored": "the bytes served" if sanitise is None else
                      "the bytes served, with the OMIM-derived fields removed"}
    for target, data in ((path, stored), (_sidecar(path), json.dumps(meta).encode())):
        fd, tmp = tempfile.mkstemp(dir=cache_dir, prefix=".part-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return result


def curations(kind, cache_dir=".clingen"):
    """Return (file_created, records) for kind 'validity' or 'dosage', from a verified cache."""
    if kind not in FILES:
        raise ValueError("kind must be 'validity' or 'dosage'")
    return _download(FILES[kind], "text/csv, text/plain",
                     os.path.join(cache_dir, f"clingen_{kind}.csv"),
                     lambda raw: parse(raw, kind), cache_dir, length_required=True)


def _hgnc(hgnc_id):
    if not isinstance(hgnc_id, str) or not HGNC_RE.fullmatch(hgnc_id):
        raise ValueError(f"expected an HGNC id like 'HGNC:1100', got {hgnc_id!r}")
    return hgnc_id


def validity(hgnc_id, cache_dir=".clingen"):
    """Every gene-disease validity curation for one HGNC id; [] means ClinGen has none."""
    hgnc_id = _hgnc(hgnc_id)
    created, recs = curations("validity", cache_dir)
    return created, [r for r in recs if r["hgnc_id"] == hgnc_id]


def dosage(hgnc_id, cache_dir=".clingen"):
    """The dosage-sensitivity curation for one HGNC id, or None if the gene has none."""
    hgnc_id = _hgnc(hgnc_id)
    created, recs = curations("dosage", cache_dir)
    hits = [r for r in recs if r["hgnc_id"] == hgnc_id]
    return created, (hits[0] if hits else None)




# ---------- dosage on the genome (ClinGen FTP) ----------

def _track_build(line, build, what):
    """Refuse a file whose own track line does not name the build asked for, and only it.

    There is no one attribute to read. A dosage BED says `db=hg38` or `db=hg19`; the GRCh38
    recurrent-CNV file carries no `db` at all and names `hg38` only inside its track name; the
    GRCh37 one says `db="hg19"` and carries no build in its name. So the check is on every
    build token the line holds: at least one, and every one of them a spelling of this build.
    A line saying `db=hg19` with `hg38` in its description names two builds and is refused, and
    `db=hg380` is a token this build does not use, so it names none.
    """
    found = {t.lower() for t in BUILD_TOKEN_RE.findall(line)}
    if not found:
        raise LayoutChanged(f"{what}: track line names no genome build: {line!r}")
    if not found <= BUILD_TOKENS[build]:
        raise LayoutChanged(f"{what}: track line names {sorted(found)}, and {build} is written "
                            f"{sorted(BUILD_TOKENS[build])}: {line!r}")


def _chrom(name, build):
    """'chr7', 'Chr7', 'chrx' -> '7', 'X'. ClinGen's BED files disagree about case: the
    unlikely-region BEDs carry Chr14 and Chr2, and the recurrent-CNV BED carries chrx."""
    if not isinstance(name, str) or name[:3].lower() != "chr":
        raise LayoutChanged(f"not a chromosome name: {name!r}")
    c = name[3:].upper()
    if c not in LENGTHS[build]:
        raise LayoutChanged(f"unknown chromosome {name!r} on {build}")
    return c


def _location(value, build):
    """A 'Genomic Location' field as (chrom, start0, end0), or None for ClinGen's 'tbd'.

    The TSV writes 1-based inclusive coordinates. The BED files write the same interval
    0-based half-open, so a BED start is one less than the TSV start. This returns the
    0-based half-open form for both.
    """
    if value == NO_LOCATION:
        return None
    m = LOC_RE.fullmatch(value)
    if m is None:
        raise LayoutChanged(f"bad Genomic Location {value!r}")
    chrom = _chrom("chr" + m.group(1), build)
    start1, end1 = int(m.group(2)), int(m.group(3))
    if not 1 <= start1 <= end1 <= LENGTHS[build][chrom]:
        raise LayoutChanged(f"{value!r} is not inside {chrom} on {build}")
    return chrom, start1 - 1, end1


def _score(score_text, description, what):
    """(score, description, evaluated) for one dosage column.

    Score 0 ('No evidence available') and score 40 ('Dosage sensitivity unlikely') are both
    ClinGen's answers, so `evaluated` is True for both, but they are not the same answer: 0
    records that no evidence has been reported and 40 that ClinGen weighed the evidence and
    judged dosage sensitivity unlikely. `evaluated` is False only where ClinGen recorded no
    score at all.
    """
    if score_text in FTP_SCORES:
        if description != FTP_SCORES[score_text]:
            raise LayoutChanged(f"{what}: score {score_text} is described as {description!r}, "
                                f"expected {FTP_SCORES[score_text]!r}")
        return int(score_text), description, True
    if score_text in FTP_UNSCORED:
        if description != FTP_UNSCORED[score_text]:
            raise LayoutChanged(f"{what}: unscored {score_text!r} is described as {description!r}")
        return None, description, False
    raise LayoutChanged(f"{what}: unknown dosage score {score_text!r}")


def _disease_id(value, what):
    """A Disease ID column as a MONDO id, or None where ClinGen records none.

    One row in the gene list is not a MONDO id: FUS carries an OMIM identifier. An OMIM
    identifier is not ClinGen's to pass on — ClinGen's own attribution page says Johns Hopkins
    owns the OMIM copyright — so a non-MONDO CURIE comes back as its bare prefix with the local
    identifier dropped. The row is still reported; only OMIM's number is withheld.
    """
    if value == "":
        return None
    if MONDO_RE.fullmatch(value):
        return value
    if not DISEASE_ID_RE.fullmatch(value):
        raise LayoutChanged(f"{what}: bad disease id {value!r}")
    return value.split(":", 1)[0] + ":"


def _tsv_date(line, what):
    """ClinGen's '#19 Dec,2026' generated-date line as an ISO date."""
    m = TSV_DATE_RE.fullmatch(line)
    if m is None:
        raise LayoutChanged(f"{what}: bad generated date {line!r}")
    try:
        day = datetime.date(int(m.group(3)), MONTHS[m.group(2)], int(m.group(1)))
    except (KeyError, ValueError):
        raise LayoutChanged(f"{what}: impossible generated date {line!r}")
    if day > datetime.date.today() + datetime.timedelta(days=1):
        raise LayoutChanged(f"{what}: generated date {day} is in the future")
    return day.isoformat()


def _text(raw, what):
    """Decode a download as UTF-8, refusing an HTML error page served with a 200."""
    if raw[:3] == b"\xef\xbb\xbf":
        raw = raw[3:]
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise LayoutChanged(f"{what}: not UTF-8 ({e})")
    if text.lstrip().startswith("<"):
        raise ClinGenError(f"{what}: got HTML, not the download")
    return text


def parse_dosage_tsv(raw, kind, build):
    """Parse an FTP curation list. Returns (generated_date, records)."""
    header = TSV_HEADERS[kind]
    what = f"{kind} curation list"
    lines = _text(raw, f"{what} TSV").splitlines()
    meta = [line for line in lines if line.startswith("#")]
    if len(meta) < 3 or meta[0] != TSV_TITLES[kind]:
        raise LayoutChanged(f"{what}: title line is {meta[:1]}")
    if meta[-1][1:].split("\t") != header:
        raise LayoutChanged(f"{what}: header changed: {meta[-1][1:]!r}")
    # The file states its own build. Checking it is the only guard against having fetched the
    # other build's file, whose name differs by four characters. It has to be the only build
    # line in the file: a file carrying both builds' lines satisfies "one of them says GRCh38"
    # whichever build it really holds, and says nothing about the coordinates below.
    stated = [line for line in meta if line.startswith("#Genomic Locations are reported on ")]
    if len(stated) != 1:
        raise LayoutChanged(f"{what}: {len(stated)} build lines, expected exactly one: {stated}")
    if not stated[0].startswith(f"#Genomic Locations are reported on {build} ("):
        raise LayoutChanged(f"{what}: build line is {stated[0]!r}, asked for {build}")
    generated = _tsv_date(meta[1], what)
    rows = [line.split("\t") for line in lines if line and not line.startswith("#")]
    if any(len(r) != len(header) for r in rows):
        raise LayoutChanged(f"{what}: expected {len(header)} columns on every row")
    out, seen = [], set()
    for r in rows:
        key = r[0]
        if key == "" or key != key.strip():
            raise LayoutChanged(f"{what}: blank or padded key {key!r}")
        # A pseudoautosomal gene gets one row per chromosome on GRCh37, so the key alone is not
        # unique there. The key plus the interval is.
        if (key, r[3]) in seen:
            raise LayoutChanged(f"{what}: duplicate row for {key} at {r[3]}")
        seen.add((key, r[3]))
        hs, hd, hev = _score(r[4], r[5], f"{key} haploinsufficiency")
        ts, td, tev = _score(r[12], r[13], f"{key} triplosensitivity")
        try:
            datetime.date.fromisoformat(r[20])
        except ValueError:
            raise LayoutChanged(f"{what}: {key} has bad Date Last Evaluated {r[20]!r}")
        # Column 2 is a stable NCBI Gene id for a gene and free text for a region, so the two
        # kinds get different field names rather than one that means two things.
        if kind == "gene":
            if not DIGITS_RE.fullmatch(r[1]):
                raise LayoutChanged(f"{what}: {key} has NCBI Gene id {r[1]!r}")
            second = {"ncbi_gene_id": r[1]}
        else:
            if not ISCA_RE.fullmatch(key):
                raise LayoutChanged(f"{what}: bad region id {key!r}")
            second = {"region_name": r[1]}
        out.append({
            "key": key, **second, "cytoband": r[2], "location": _location(r[3], build),
            "build": build,
            "haplo_score": hs, "haplo_description": hd, "haplo_evaluated": hev,
            "triplo_score": ts, "triplo_description": td, "triplo_evaluated": tev,
            "haplo_pmids": [p for p in r[6:12] if p != ""],
            "triplo_pmids": [p for p in r[14:20] if p != ""],
            "date_evaluated": r[20],
            "haplo_disease_id": _disease_id(r[21], f"{key} haploinsufficiency"),
            "triplo_disease_id": _disease_id(r[22], f"{key} triplosensitivity")})
    if len(out) < TSV_MIN_ROWS[kind]:
        raise LayoutChanged(f"{what}: only {len(out)} rows; expected at least {TSV_MIN_ROWS[kind]}")
    return generated, out


def parse_dosage_bed(raw, kind, build):
    """Parse a 5-column ClinGen dosage BED. Coordinates are 0-based half-open, as BED is.

    The track line is the file's only statement of which file it is, and the four dosage BEDs
    are interchangeable in shape: the haploinsufficiency and triplosensitivity gene files hold
    the same genes at the same coordinates with different scores (AGRN is 30 in one and 0 in
    the other on 2026-12-19), so a body accepted on the wrong axis returns a real-looking score
    that is the other axis's answer. Both the track name and `db=` are therefore required to be
    exactly the ones this file carries, which is also why `db=hg380` is not `db=hg38`.
    """
    template, min_rows = BED_FILES[kind]
    lines = _text(raw, "dosage BED").splitlines()
    m = BED_TRACK_RE.fullmatch(lines[0]) if lines else None
    if m is None:
        raise LayoutChanged(f"dosage BED: first line is not a track line: {lines[:1]}")
    if m.group(1) != BED_TRACK_NAMES[kind]:
        raise LayoutChanged(f"dosage BED: track is {m.group(1)!r}, but {kind} is "
                            f"{BED_TRACK_NAMES[kind]!r}; wrong file?")
    if m.group(2) != BED_DB[build]:
        raise LayoutChanged(f"dosage BED: track says db={m.group(2)!r}, "
                            f"{build} is db={BED_DB[build]!r}")
    out, seen = [], set()
    for line in lines[1:]:
        if line == "":
            continue
        cells = line.split("\t")
        if len(cells) != 5:
            raise LayoutChanged(f"dosage BED: expected 5 columns, got {len(cells)}: {line!r}")
        chrom = _chrom(cells[0], build)
        start0, end0 = int(cells[1]), int(cells[2])
        if not 0 <= start0 <= end0 <= LENGTHS[build][chrom]:
            raise LayoutChanged(f"dosage BED: {cells[3]} is not inside {chrom} on {build}")
        if cells[4] in FTP_SCORES:
            score, evaluated = int(cells[4]), True
        elif cells[4] == "":
            # ClinGen writes an undocumented -1 score in the TSV as an empty BED score.
            score, evaluated = None, False
        else:
            raise LayoutChanged(f"dosage BED: unknown score {cells[4]!r} for {cells[3]}")
        # One row per name per interval. A repeated row would pass a one-way comparison against
        # the curation list while standing in for the row it displaced.
        if (chrom, start0, end0, cells[3]) in seen:
            raise LayoutChanged(f"dosage BED: duplicate row for {cells[3]} at "
                                f"chr{chrom}:{start0}-{end0}")
        seen.add((chrom, start0, end0, cells[3]))
        out.append({"chrom": chrom, "start0": start0, "end0": end0, "name": cells[3],
                    "score": score, "evaluated": evaluated, "build": build})
    if len(out) < min_rows:
        raise LayoutChanged(f"dosage BED: only {len(out)} rows; expected at least {min_rows}")
    return out


def parse_cnv_bed(raw, build):
    """Parse the recurrent-CNV BED. Returns (track_name, records).

    Each record is a recurrent region or a segmental-duplication breakpoint, told apart by
    `itemRgb` and nothing else: most breakpoint rows are not named "BP…".

    The two builds' files are not the same shape. GRCh38 puts the column header on its own `#`
    line and names the track after the file; GRCh37 glues the header to the track line after a
    run of tabs, names the track `ClinGen Recurrent CNV` with no version, and sets `db="hg19"`.
    So the two builds name the build in different places and nowhere in common: the GRCh38 file
    carries no `db` at all and says `hg38` only inside the track name, and the GRCh37 file says
    `db="hg19"` and carries no build in its name. The build check is therefore on every build
    token the track line holds, not on one attribute — see `_track_build`.
    """
    lines = _text(raw, "recurrent CNV BED").splitlines()
    if not lines or not lines[0].startswith("track"):
        raise LayoutChanged(f"recurrent CNV BED: first line is {lines[:1]}")
    attrs = dict(TRACK_ATTR_RE.findall(lines[0].split("\t")[0]))
    flag = attrs.get("itemRgb")
    if flag is None:
        flag = attrs.get("itemRGB")
    if flag != "On":
        raise LayoutChanged(f"recurrent CNV BED: track line does not set itemRgb: {lines[0]!r}")
    _track_build(lines[0], build, "recurrent CNV BED")
    track = attrs.get("name", "")
    out, seen = [], set()
    for line in lines[1:]:
        if line == "" or line.startswith("#"):
            continue
        cells = line.split("\t")
        if len(cells) != 9:
            raise LayoutChanged(f"recurrent CNV BED: expected 9 columns, got {len(cells)}")
        chrom = _chrom(cells[0], build)
        start0, end0 = int(cells[1]), int(cells[2])
        if not 0 <= start0 <= end0 <= LENGTHS[build][chrom]:
            raise LayoutChanged(f"recurrent CNV BED: {cells[3]} is not inside {chrom} on {build}")
        if cells[8] not in CNV_KIND:
            raise LayoutChanged(f"recurrent CNV BED: unknown itemRgb {cells[8]!r} for {cells[3]}")
        # The score and strand columns carry nothing in this file. If either ever does, the
        # reader needs to look at it rather than inherit this claim.
        if cells[4] != "0" or cells[5] != ".":
            raise LayoutChanged(f"recurrent CNV BED: {cells[3]} has score {cells[4]!r} "
                                f"strand {cells[5]!r}; the columns now carry something")
        name = cells[3].strip()
        if (chrom, start0, end0, name) in seen:
            raise LayoutChanged(f"recurrent CNV BED: duplicate row for {name} at "
                                f"chr{chrom}:{start0}-{end0}")
        seen.add((chrom, start0, end0, name))
        out.append({"chrom": chrom, "start0": start0, "end0": end0, "name": name,
                    "kind": CNV_KIND[cells[8]], "build": build})
    if len(out) < CNV_MIN_ROWS:
        raise LayoutChanged(f"recurrent CNV BED: only {len(out)} rows on {build}; expected at "
                            f"least {CNV_MIN_ROWS}")
    return track, out


def parse_listing(raw):
    """Filenames in ClinGen's FTP index. An error page is an HTML document too, so the index is
    identified by its own title and by holding the whole file set."""
    text = raw.decode("utf-8", "replace")
    if "Index of" not in text:
        raise ClinGenError("FTP index: not a directory index")
    names = [urllib.parse.unquote(n) for n in LISTING_RE.findall(text)]
    names = [n for n in names if not n.endswith("/")]
    if len(names) < LISTING_MIN:
        raise LayoutChanged(f"FTP index: only {len(names)} files; expected at least {LISTING_MIN}")
    return names


def listing(cache_dir=".clingen"):
    """The FTP file set today. Releases prune files and the version is in the filename, so
    resolve a recurrent-CNV version from here instead of pinning a URL."""
    return _download(FTP, "text/html", os.path.join(cache_dir, "ftp_index.html"),
                     parse_listing, cache_dir)        # a directory index is chunked: no length


def dosage_list(kind="gene", build="GRCh38", cache_dir=".clingen"):
    """ClinGen's FTP dosage curation list for 'gene' or 'region', on one build.

    Returns (generated_date, records). Every curated gene or region is in the list whatever its
    score, including the ones ClinGen scored 0 or 40.
    """
    if kind not in TSV_FILES:
        raise ValueError("kind must be 'gene' or 'region'")
    if build not in BUILDS:
        raise ValueError(f"build must be one of {BUILDS}")
    name = TSV_FILES[kind].format(build=build)
    return _download(FTP + name, "text/tab-separated-values", os.path.join(cache_dir, name),
                     lambda raw: parse_dosage_tsv(raw, kind, build), cache_dir,
                     length_required=True)


def dosage_bed(kind="haplo_gene", build="GRCh38", cache_dir=".clingen"):
    """One of ClinGen's dosage BED files. The BEDs are not mirrors of the TSV: a gene ClinGen
    has not yet evaluated on that axis has no BED row at all."""
    if kind not in BED_FILES:
        raise ValueError(f"kind must be one of {tuple(BED_FILES)}")
    if build not in BUILDS:
        raise ValueError(f"build must be one of {BUILDS}")
    name = BED_FILES[kind][0].format(build=build)
    return _download(FTP + name, "text/plain", os.path.join(cache_dir, name),
                     lambda raw: parse_dosage_bed(raw, kind, build), cache_dir,
                     length_required=True)


def cnv_versions(build="GRCh38", cache_dir=".clingen"):
    """Recurrent-CNV BED versions on the FTP today, newest first, as ('2.1', 'filename')."""
    if build not in BUILDS:
        raise ValueError(f"build must be one of {BUILDS}")
    found = []
    for name in listing(cache_dir):
        m = CNV_FILE_RE.fullmatch(name)
        if m is not None and m.group(2) == CNV_SUFFIX[build]:
            found.append((tuple(int(p) for p in m.group(1).split(".")), m.group(1), name))
    if not found:
        raise ClinGenError(f"no recurrent-CNV BED for {build} in the FTP index")
    return [(v, n) for _, v, n in sorted(found, reverse=True)]


def recurrent_cnvs(build="GRCh38", version=None, cache_dir=".clingen"):
    """Recurrent CNV regions and breakpoints. Returns (version, track_name, records).

    With no version, the newest on the FTP today. `track_name` is what the file calls itself
    and is not the version: on 2026-12-19 the GRCh38 V2.1 file announces itself as
    `ClinGen_recurrent_CNV_V2.0-hg38`, and the GRCh37 V2.1 file calls itself
    `ClinGen Recurrent CNV` with no version in it at all.
    """
    available = cnv_versions(build, cache_dir)
    if version is None:
        version, name = available[0]
    else:
        match = [n for v, n in available if v == version]
        if not match:
            raise ClinGenError(f"recurrent-CNV {version} for {build} is not on the FTP; "
                               f"available: {[v for v, _ in available]}")
        name = match[0]
    track, recs = _download(FTP + name, "text/plain", os.path.join(cache_dir, name),
                            lambda raw: parse_cnv_bed(raw, build), cache_dir,
                            length_required=True)
    return version, track, recs


def _interval(region, build):
    """A caller's region string as (chrom, start0, end0). 1-based and inclusive on both ends,
    as ClinGen writes a Genomic Location: the first base of a BED row at start 145686999 is
    145687000 here."""
    if build not in BUILDS:
        raise ValueError(f"build must be one of {BUILDS}")
    if not isinstance(region, str):
        raise ValueError(f"expected a region like 'chr1:145687000-147917509', got {region!r}")
    try:
        loc = _location(region.strip(), build)
    except LayoutChanged as e:
        raise ValueError(str(e)) from None
    if loc is None:
        raise ValueError(f"{region!r} is not a region")
    return loc


def overlapping(region, kind="gene", build="GRCh38", cache_dir=".clingen"):
    """Every dosage-curated gene (or region) overlapping `region`, in position order.

    `region` is 1-based and inclusive on both ends, written as ClinGen writes a Genomic
    Location: 'chr1:145687000-147917509'. Returns (generated_date, build, records), and the
    build is in the answer because an empty result carries no record to read it from: the same
    coordinates are a different place on each build, and a query in the other build's
    coordinates usually returns nothing rather than failing. CSF2RA is at
    chrX:1268814-1325218 on GRCh38 and chrX:1387707-1444111 on GRCh37.

    Score 0 means ClinGen evaluated the gene and recorded no evidence, and 40 means it
    evaluated it and judged dosage sensitivity unlikely; both are answers and both are in the
    result with that score. A gene ClinGen has never curated is not in the list at all, so
    `overlapping` cannot return it, and that absence is not a third kind of negative answer.
    """
    chrom, start0, end0 = _interval(region, build)
    generated, recs = dosage_list(kind, build, cache_dir)
    hits = [r for r in recs if r["location"] is not None and r["location"][0] == chrom
            and r["location"][1] < end0 and start0 < r["location"][2]]
    hits.sort(key=lambda r: (r["location"][1], r["location"][2], r["key"]))
    return generated, build, hits


def cross_check(build="GRCh38", cache_dir=".clingen"):
    """Check the gene curation list against both gene BEDs: one curation set in two shapes.

    A complete row dropped from the middle of one of these files leaves a file that passes
    every check inside it — the layout is intact, every row is the right width, the dates and
    vocabulary are ClinGen's, and the count is still above the floor. ClinGen publishes no
    per-file digest and no declared row count, and a locally computed sha256 records the bytes
    that arrived rather than the bytes that should have, so nothing in one file can see a row
    missing from it. The other file that carries the same row can.

    Every BED row must be a curation-list row with the same interval and the same score, and
    every curation-list row with no BED row must be one ClinGen has not evaluated on that axis
    (a BED has one score column, so an unevaluated gene has no row in it).

    Returns {'haplo': (matched, unevaluated), 'triplo': (matched, unevaluated)}.
    """
    _, rows = dosage_list("gene", build, cache_dir)
    placed = {(r["location"][0], r["location"][1], r["location"][2], r["key"]): r
              for r in rows if r["location"] is not None}
    if len(placed) != len(rows):
        raise LayoutChanged(f"{build} gene curation list: {len(rows) - len(placed)} rows have no "
                            f"interval, or two rows share one")
    out = {}
    for axis, kind in (("haplo", "haplo_gene"), ("triplo", "triplo_gene")):
        bed = dosage_bed(kind, build, cache_dir)
        seen = set()
        for b in bed:
            key = (b["chrom"], b["start0"], b["end0"], b["name"])
            row = placed.get(key)
            if row is None:
                raise LayoutChanged(f"{build} {axis}: BED row {b['name']} at chr{b['chrom']}:"
                                    f"{b['start0']}-{b['end0']} has no curation-list row")
            if (row[f"{axis}_score"], row[f"{axis}_evaluated"]) != (b["score"], b["evaluated"]):
                raise LayoutChanged(f"{build} {axis}: {b['name']} is {b['score']} in the BED and "
                                    f"{row[f'{axis}_score']} in the curation list")
            seen.add(key)
        missing = [r for k, r in placed.items() if k not in seen and r[f"{axis}_evaluated"]]
        if missing:
            raise LayoutChanged(f"{build} {axis}: {len(missing)} scored curation-list rows have "
                                f"no BED row, starting with {missing[0]['key']} "
                                f"({missing[0][f'{axis}_score']})")
        out[axis] = (len(seen), len(placed) - len(seen))
    return out


# ---------- clinical actionability ----------

def _brief(value, limit=80):
    """A feed value as it may appear in an error message. A string is truncated and anything
    else is named by its type rather than copied out: a malformed document can carry an
    OMIM-derived field under any key, and an error message is an output like any other."""
    if value is None or isinstance(value, (bool, int, float)):
        return repr(value)
    if isinstance(value, str):
        return repr(value if len(value) <= limit else value[:limit] + "...")
    return f"<{type(value).__name__}>"


def _without_omim(node):
    """Every OMIM-derived field removed, at any depth.

    ClinGen's curated content is CC0, but the actionability feed also carries OMIM's
    identifiers and preferred titles, and ClinGen's attribution page says Johns Hopkins owns
    the OMIM copyright. There is no grant covering a downstream user for those fields, so they
    are removed from the body before anything else reads it — before the result is built,
    before an error message quotes a document, and before the body is cached. A `label` beside
    one of the OMIM keys is OMIM's preferred title; a `label` anywhere else in the feed is
    ClinGen's own wording for an outcome or an intervention and is kept.
    """
    if isinstance(node, list):
        return [_without_omim(v) for v in node]
    if isinstance(node, dict):
        omim_here = any(k in node for k in AC_OMIM_KEYS)
        return {k: _without_omim(v) for k, v in node.items()
                if k not in AC_OMIM_KEYS and not (omim_here and k == "label")}
    return node


def strip_omim(raw):
    """The actionability body with the OMIM-derived fields removed. A body that is not JSON
    comes back unchanged, for `parse_actionability` to report."""
    try:
        docs = json.loads(raw)
    except ValueError:
        return raw
    return json.dumps(_without_omim(docs), indent=2).encode()


def _ac_date(value, what):
    """A release date in the feed's own RFC-822-ish form, as an ISO date."""
    m = AC_DATE_RE.fullmatch(value) if isinstance(value, str) else None
    if m is None:
        raise LayoutChanged(f"{what}: release date {_brief(value)}")
    try:
        day = datetime.date(int(m.group(3)), MONTHS[m.group(2)], int(m.group(1)))
    except (KeyError, ValueError):
        raise LayoutChanged(f"{what}: impossible release date {_brief(value)}")
    if day > datetime.date.today() + datetime.timedelta(days=1):
        raise LayoutChanged(f"{what}: release date {day} is in the future")
    return day.isoformat()


def parse_actionability(raw, group):
    """Parse one age group's actionability summary feed.

    The age group is a path segment, and an unrecognised one answers 200 with the Adult feed,
    so each document's own `context` key is checked against the group that was asked for.

    The OMIM-derived fields are removed first, so no result, message or cached copy can carry
    one. Nothing else is dropped: every clinical field is required to be present and of the
    documented type rather than read with a default, because a key that has gone missing and a
    condition ClinGen records nothing for are different facts.
    """
    if raw == b"":
        raise ClinGenError(f"actionability {group}: empty body")
    try:
        docs = _without_omim(json.loads(raw))
    except ValueError as e:
        raise ClinGenError(f"actionability {group}: not JSON ({e})")
    if not isinstance(docs, list):
        raise LayoutChanged(f"actionability {group}: expected a list, got {type(docs).__name__}")
    if len(docs) < AC_MIN_DOCS[group]:
        raise LayoutChanged(f"actionability {group}: only {len(docs)} documents; "
                            f"expected at least {AC_MIN_DOCS[group]}")
    out, seen = [], set()
    for d in docs:
        if not isinstance(d, dict):
            raise LayoutChanged(f"actionability {group}: a document is {type(d).__name__}")
        doc_id = d.get("docId")
        if not (isinstance(doc_id, str) and DOC_RE.fullmatch(doc_id)):
            raise LayoutChanged(f"actionability {group}: bad docId {_brief(doc_id)}")
        if doc_id in seen:
            raise LayoutChanged(f"actionability {group}: duplicate document {doc_id}")
        seen.add(doc_id)
        ctx = d.get("context")
        if not isinstance(ctx, dict) or list(ctx) != [group]:
            got = list(ctx) if isinstance(ctx, dict) else _brief(ctx)
            raise LayoutChanged(f"actionability: {doc_id} is keyed {got}, asked for {group}")
        c = ctx[group]
        if not isinstance(c, dict):
            raise LayoutChanged(f"actionability {group}: {doc_id} context is not an object")
        if d.get("curationType") not in AC_TYPES:
            raise LayoutChanged(f"actionability {group}: {doc_id} type "
                                f"{_brief(d.get('curationType'))}")
        # ClinGen's own title for the document. Not OMIM's: none of the 292 titles is in OMIM's
        # all-capitals preferred-title form, and the OMIM titles have been removed above.
        title = d.get("disease")
        if not (isinstance(title, str) and title.strip()):
            raise LayoutChanged(f"actionability {group}: {doc_id} title {_brief(title)}")
        status = c.get("status")
        if not isinstance(status, dict):
            raise LayoutChanged(f"actionability {group}: {doc_id} has no status object")
        if status.get("overall") not in AC_STATUS:
            raise LayoutChanged(f"actionability {group}: {doc_id} status "
                                f"{_brief(status.get('overall'))}")
        release = c.get("release")
        if not isinstance(release, dict):
            raise LayoutChanged(f"actionability {group}: {doc_id} has no release object")
        release_date = _ac_date(release.get("date"), f"actionability {group}: {doc_id}")
        # Absent on 5 of the 156 Adult documents and 1 of the 136 Pediatric ones. Absent is the
        # documented state; a present-but-empty or non-string number is a layout change.
        number = release.get("number")
        if "number" in release and not (isinstance(number, str) and number.strip()):
            raise LayoutChanged(f"actionability {group}: {doc_id} release number {_brief(number)}")
        meta = d.get("metadata")
        if not isinstance(meta, dict) or not isinstance(meta.get("lastUpdated"), str):
            raise LayoutChanged(f"actionability {group}: {doc_id} metadata is {_brief(meta)}")
        outcomes = c.get("outcomes")
        if outcomes is not None and not isinstance(outcomes, list):
            raise LayoutChanged(f"actionability {group}: {doc_id} outcomes is {_brief(outcomes)}")
        # The key is absent on the documents ClinGen records no gene list for — it is never
        # null and never []. Reading it with a default would make a key that had gone missing
        # from every document look like 292 documents with no genes.
        if "genes" not in c:
            genes = None                     # ClinGen records no gene list for this document
        elif isinstance(raw_genes := c["genes"], list):
            genes = []
            for g in raw_genes:
                if not isinstance(g, dict):
                    raise LayoutChanged(f"actionability {group}: {doc_id} gene entry is not an object")
                symbol = g.get("gene")
                if not (isinstance(symbol, str) and symbol != "" and symbol == symbol.strip()):
                    raise LayoutChanged(f"actionability {group}: {doc_id} gene {_brief(symbol)}")
                # Every gene entry in both feeds carries this key. Defaulting it to [] would
                # turn a schema change into a document with no conditions.
                if "diseases" not in g:
                    raise LayoutChanged(f"actionability {group}: {doc_id} gene {symbol} has no "
                                        f"diseases key")
                diseases = g["diseases"]
                if not isinstance(diseases, list):
                    raise LayoutChanged(f"actionability {group}: {doc_id} diseases is "
                                        f"{_brief(diseases)}")
                mondo = []
                for dis in diseases:
                    if not isinstance(dis, dict):
                        raise LayoutChanged(f"actionability {group}: {doc_id} disease is not an object")
                    digits = dis.get("preferredMondo")
                    if digits is None:
                        continue             # ClinGen has no MONDO id for this condition
                    if not (isinstance(digits, str) and MONDO_RE.fullmatch(f"MONDO:{digits}")):
                        raise LayoutChanged(f"actionability {group}: {doc_id} preferredMondo "
                                            f"{_brief(digits)}")
                    mondo.append(f"MONDO:{digits}")
                genes.append({"symbol": symbol, "mondo_ids": mondo})
        else:
            raise LayoutChanged(f"actionability {group}: {doc_id} genes is {_brief(c['genes'])}")
        out.append({
            "doc_id": doc_id, "age_group": group, "curation_type": d["curationType"],
            "disease": title, "status": status["overall"],
            "release_number": number, "release_date": release["date"],
            "release_day": release_date, "last_updated": meta["lastUpdated"],
            "genes": genes, "outcomes_present": isinstance(outcomes, list),
            "report": AC_REPORT.format(group=group, doc_id=doc_id)})
    # The feed does not serve the documents in a stable order: two requests seconds apart return
    # the same 156 documents arranged differently, so a position in the reply means nothing and a
    # caller diffing two runs would read a reordering as a change. Sorted by document id.
    return sorted(out, key=lambda r: (len(r["doc_id"]), r["doc_id"]))


def actionability(group, cache_dir=".clingen"):
    """Every actionability summary for one age group, Released and Retracted alike.

    Nothing is filtered: a Retracted document is returned with status 'Retracted' so a caller
    cannot mistake it for a withdrawn record that was never there.

    What is dropped is OMIM's: every disease entry in this feed carries a MIM number, and the
    `label` beside it is OMIM's preferred title. They are removed from the body before it is
    parsed, so the cached file holds the feed without them, and the file's sidecar says so.
    """
    if group not in AGE_GROUPS:
        raise ValueError(f"group must be one of {AGE_GROUPS}; an unrecognised group answers "
                         f"200 with the Adult feed")
    return _download(AC.format(group=group), "application/json",
                     os.path.join(cache_dir, f"clingen_actionability_{group}.json"),
                     lambda raw: parse_actionability(raw, group), cache_dir,
                     sanitise=strip_omim)      # the feed is cached without OMIM's fields


# ---------- reference bases (NCBI) ----------

def ref_bases(accession, start0, end0):
    """Reference bases [start0, end0) of a RefSeq sequence, from NCBI efetch."""
    if not (isinstance(start0, int) and isinstance(end0, int) and 0 <= start0 < end0
            and end0 - start0 <= 10000):
        raise ValueError(f"bad interval [{start0}, {end0})")
    q = urllib.parse.urlencode({"db": "nuccore", "id": accession, "seq_start": start0 + 1,
                                "seq_stop": end0, "rettype": "fasta", "retmode": "text"})
    resp, raw, _ = _open(f"{EFETCH}?{q}", "text/plain")
    if isinstance(resp, urllib.error.HTTPError):
        raise ClinGenError(f"NCBI efetch {accession}: HTTP {resp.code}")
    lines = raw.decode("ascii", "replace").strip().splitlines()
    if not lines or not lines[0].startswith(f">{accession}:{start0 + 1}-{end0} "):
        raise ClinGenError(f"NCBI efetch {accession}: unexpected reply {lines[:1]}")
    seq = "".join(lines[1:]).upper()
    if len(seq) != end0 - start0 or not re.fullmatch(r"[ACGTN]+", seq):
        raise ClinGenError(f"NCBI efetch {accession}: got {len(seq)} bases, expected {end0 - start0}")
    return seq


# ---------- Allele Registry ----------

_G = re.compile(r"(?P<acc>NC_[0-9]+\.[0-9]+):g\.(?P<s>[0-9]+)(?:_(?P<e>[0-9]+))?"
                r"(?:(?P<snv>[ACGT])>(?P<alt>[ACGT])|del(?P<delref>[ACGT]*)|delins(?P<ins>[ACGT]+)"
                r"|ins(?P<insseq>[ACGT]+)|(?P<dup>dup))")


def _parse_g(hgvs):
    """A genomic HGVS on an NC accession as (accession, start0, end0, ref-or-None, alt, dup-span), or None.

    alt is None for a dup, whose inserted sequence is the reference over dup-span.
    """
    m = _G.fullmatch(hgvs)
    if not m:
        return None
    s = int(m["s"]); e = int(m["e"]) if m["e"] else s
    if s < 1 or e < s:
        return None
    if m["snv"]:
        if m["e"]:
            return None
        return m["acc"], s - 1, s, m["snv"], m["alt"], None
    if m["dup"]:
        return m["acc"], e, e, "", None, (s - 1, e)  # inserts a copy of [s-1, e) after e
    if m["insseq"] is not None:
        if e != s + 1:
            return None
        return m["acc"], s, s, "", m["insseq"], None     # between s and s+1
    if m["ins"] is not None:
        return m["acc"], s - 1, e, None, m["ins"], None
    ref = m["delref"] or None
    if ref is not None and len(ref) != e - s + 1:
        return None
    return m["acc"], s - 1, e, ref, "", None


def _check_genomic(ca, entries):
    out = []
    for g in entries:
        build = g.get("referenceGenome")
        if build not in ACCESSIONS:
            continue
        chrom = g.get("chromosome")
        coords = g.get("coordinates")
        hg = g["hgvs"]
        nc = [h.split(":", 1)[0] for h in hg if h.startswith("NC_")]
        if not isinstance(chrom, str) or chrom not in ACCESSIONS[build]:
            raise ClinGenError(f"{ca}: {build} allele without a known chromosome")
        if not nc or set(nc) != {ACCESSIONS[build][chrom]}:
            raise ClinGenError(f"{ca}: {build} chr{chrom} allele on {nc}, expected {ACCESSIONS[build][chrom]}")
        if not (isinstance(coords, list) and len(coords) == 1 and isinstance(coords[0], dict)):
            raise ClinGenError(f"{ca}: expected one coordinate block")
        c = coords[0]
        s, e, ref, alt = c.get("start"), c.get("end"), c.get("referenceAllele"), c.get("allele")
        if not (type(s) is int and type(e) is int and 0 <= s <= e and isinstance(ref, str)
                and isinstance(alt, str) and len(ref) == e - s and re.fullmatch(r"[ACGTN]*", ref + alt)):
            raise ClinGenError(f"{ca}: malformed coordinates {c}")
        if e > LENGTHS[build][chrom]:
            raise ClinGenError(f"{ca}: {build} chr{chrom} interval ends past the chromosome")
        here = [_parse_g(h) for h in hg if h.startswith(nc[0] + ":")]
        if not here or any(p is None for p in here):
            raise ClinGenError(f"{ca}: cannot check {build} HGVS {hg[0]} against its interval")
        for _, ps, pe, pref, palt, dup in here:
            if (ps, pe) != (s, e) or (pref is not None and pref != ref) \
                    or (palt is not None and palt != alt) or (dup and len(alt) != dup[1] - dup[0]):
                raise ClinGenError(f"{ca}: {build} HGVS {hg[0]} disagrees with interval [{s},{e}) {ref}>{alt}")
        out.append({"build": build, "chromosome": chrom, "accession": nc[0],
                    "start0": s, "end0": e, "ref": ref, "alt": alt, "hgvs": hg})
    return out


def _links(ca, ext, key, field):
    items = ext.get(key, [])
    if not isinstance(items, list) or not all(isinstance(x, dict) and type(x.get(field)) is int for x in items):
        raise ClinGenError(f"{ca}: malformed {key} links")
    return [x[field] for x in items]


def _describes(ca, requested_hgvs, genomic, all_hgvs):
    """Check the reply describes the requested allele. Returns True if the registry rewrote it."""
    req = _parse_g(requested_hgvs)
    if requested_hgvs in all_hgvs and (req is None or req[3] is None):
        return False                 # its own expression, with no stated reference to check
    if req is None:
        raise ClinGenError(f"{ca}: reply describes a different allele, or the registry rewrote "
                           f"{requested_hgvs}; only genomic NC_ expressions can be checked. "
                           "Query the genomic HGVS")
    acc, s1, e1, r1, a1, dup1 = req
    mine = [g for g in genomic if g["accession"] == acc]
    if len(mine) != 1:
        raise ClinGenError(f"{ca}: reply describes a different allele (nothing on {acc})")
    g = mine[0]
    lo = max(0, min(s1, g["start0"], dup1[0] if dup1 else s1) - 1)
    hi = max(e1, g["end0"]) + 1
    window = ref_bases(acc, lo, hi)
    if r1 is not None and window[s1 - lo:e1 - lo] != r1:
        raise ReferenceMismatch(f"{requested_hgvs}: states {r1}, but the reference there is "
                                f"{window[s1 - lo:e1 - lo]}")
    if window[g["start0"] - lo:g["end0"] - lo] != g["ref"]:
        raise ClinGenError(f"{ca}: registry reference allele does not match NCBI")
    if dup1:
        a1 = window[dup1[0] - lo:dup1[1] - lo]
    def apply(s, e, alt):
        return window[:s - lo] + alt + window[e - lo:]
    if apply(s1, e1, a1) != apply(g["start0"], g["end0"], g["alt"]):
        raise ClinGenError(f"{ca}: reply describes a different allele ({g['hgvs'][0]}, asked "
                           f"{requested_hgvs})")
    return requested_hgvs not in all_hgvs


def _allele_reply(url, requested_ca=None, requested_hgvs=None):
    resp, raw, _ = _open(url, "application/json")
    status = resp.code if isinstance(resp, urllib.error.HTTPError) else 200
    try:
        doc = json.loads(raw.decode("utf-8-sig"))
    except (UnicodeDecodeError, ValueError):
        raise ClinGenError(f"{url}: HTTP {status}, body is not JSON")
    if not isinstance(doc, dict):
        raise ClinGenError(f"{url}: reply is not a JSON object")
    if status != 200:
        etype, msg = doc.get("errorType"), doc.get("message") or doc.get("description")
        if not isinstance(etype, str):
            raise ClinGenError(f"{url}: HTTP {status} without an errorType")
        if status == 404 and etype == "NotFound" and requested_ca:
            raise NotFound(f"{requested_ca}: not in the Allele Registry")
        if status == 400:
            raise InvalidInput(etype, str(msg))
        raise ClinGenError(f"{url}: HTTP {status} {etype}: {msg}")
    ident = doc.get("@id")
    blank = bool(requested_hgvs) and ident == "_:CA"
    m = re.fullmatch(r"https?://reg\.genome\.network/allele/(CA[0-9]+)", ident) if isinstance(ident, str) else None
    if not (m or blank):
        raise ClinGenError(f"{url}: unexpected @id {ident!r}")
    ca = m.group(1) if m else "_:CA"
    if requested_ca and ca != requested_ca:
        raise ClinGenError(f"asked for {requested_ca}, got {ca}")
    if doc.get("type") != "nucleotide":
        raise ClinGenError(f"{ca}: type {doc.get('type')!r}, expected 'nucleotide'")
    all_hgvs = {}
    for kind in ("genomicAlleles", "transcriptAlleles"):
        items = doc.get(kind, [])
        if not isinstance(items, list):
            raise ClinGenError(f"{ca}: {kind} is not a list")
        for g in items:
            hg = g.get("hgvs") if isinstance(g, dict) else None
            if not isinstance(hg, list) or not hg or not all(isinstance(h, str) for h in hg):
                raise ClinGenError(f"{ca}: {kind} entry without an hgvs list")
            for h in hg:
                all_hgvs[h] = kind
    genomic = _check_genomic(ca, doc.get("genomicAlleles", []))
    if not any(g["build"] == "GRCh38" for g in genomic):
        raise ClinGenError(f"{ca}: no GRCh38 genomic allele in the reply")
    ext = doc.get("externalRecords", {})
    if not isinstance(ext, dict):
        raise ClinGenError(f"{ca}: externalRecords is not an object")
    rs = _links(ca, ext, "dbSNP", "rs")
    vcv = _links(ca, ext, "ClinVarVariations", "variationId")
    titles = doc.get("communityStandardTitle", [])
    if not isinstance(titles, list) or not all(isinstance(t, str) for t in titles):
        raise ClinGenError(f"{ca}: malformed communityStandardTitle")
    normalised = _describes(ca, requested_hgvs, genomic, all_hgvs) if requested_hgvs else False
    if blank:
        raise NotRegistered(f"{requested_hgvs}: valid, but no CA id is registered")
    return {"ca_id": ca, "genomic": genomic, "rsids": [f"rs{v}" for v in rs],
            "clinvar_variation_ids": vcv, "titles": titles,
            "requested_hgvs": requested_hgvs, "normalised": normalised}


def allele(ca_id=None, hgvs=None):
    """Look up one canonical nucleotide allele by CA id or by HGVS (exactly one of the two)."""
    if (ca_id is None) == (hgvs is None):
        raise ValueError("give exactly one of ca_id or hgvs")
    if ca_id is not None:
        if not isinstance(ca_id, str) or not CA_RE.fullmatch(ca_id):
            raise ValueError(f"expected a nucleotide id like 'CA000713', got {ca_id!r}")
        return _allele_reply(f"{REGISTRY}/allele/{ca_id}", requested_ca=ca_id)
    if not isinstance(hgvs, str) or hgvs != hgvs.strip() or not hgvs:
        raise ValueError(f"bad HGVS {hgvs!r}")
    q = urllib.parse.urlencode({"hgvs": hgvs})
    return _allele_reply(f"{REGISTRY}/allele?{q}", requested_hgvs=hgvs)


def join_key(rec, build="GRCh38"):
    """(CA id, CHROM, POS, REF, ALT): the key to join on. An rsID alone is not a key: one RefSNP
    record can carry several alternate alleles, each with its own CA id."""
    return (rec["ca_id"],) + vcf(rec, build)


def vcf(rec, build="GRCh38"):
    """CHROM, POS, REF, ALT for one build. Indels get the preceding (padding) base from NCBI.

    Not left-normalised: the registry places indels at their 3' (HGVS) position, while VCF
    tools left-align. Run `bcftools norm -f <reference>` before joining to a VCF.
    """
    mine = [g for g in rec["genomic"] if g["build"] == build]
    if len(mine) != 1:
        raise ClinGenError(f"{rec['ca_id']}: no single {build} allele")
    g = mine[0]
    if len(g["ref"]) == len(g["alt"]) == 1:
        return g["chromosome"], g["start0"] + 1, g["ref"], g["alt"]
    if g["start0"] == 0:
        raise ClinGenError(f"{rec['ca_id']}: indel at the first base needs a trailing pad")
    pad = ref_bases(g["accession"], g["start0"] - 1, g["start0"])
    return g["chromosome"], g["start0"], pad + g["ref"], pad + g["alt"]
PYHELPER_EOF
cat > tryit.py <<'TRYIT_EOF'
import collections, copy, datetime, io, json, os, sys, tempfile, urllib.error
import clingen as cg

ok = lambda m: print("ok  ", m)
def fail(m):
    print("FAIL", m); sys.exit(1)

def raises(exc, fn, *a, **k):
    try:
        fn(*a, **k)
    except exc as e:
        return e
    except Exception as e:
        fail(f"expected {exc.__name__}, got {type(e).__name__}: {e}")
    fail(f"expected {exc.__name__}, nothing raised")

def exactly(exc, fn, *a, **k):
    e = raises(exc, fn, *a, **k)
    if type(e) is not exc:
        fail(f"expected exactly {exc.__name__}, got {type(e).__name__}: {e}")
    return e

cache = os.path.join(os.getcwd(), "cache")
real_open = cg._open
today = datetime.date.today()

# Every OMIM-derived field the actionability feed carries, plus OMIM's all-capitals
# preferred-title form. Nothing this skill returns, caches, prints or says in an error may hold
# one, so every result, every cache file and every error message below is collected and swept
# at the end rather than spot-checked.
OMIM_KEYS = ("geneOmim", "omim", "disOmim")
emitted = []
def emit(*values):
    emitted.extend(values)

def served(body, **extra):
    """A stub reply, with the Content-Length a real server sends."""
    headers = {"Content-Length": str(len(body))}
    headers.update(extra)
    return headers

def raises(exc, fn, *a, **k):        # redefined to record every message for the OMIM sweep
    try:
        fn(*a, **k)
    except exc as e:
        emitted.append(str(e))
        return e
    except Exception as e:
        fail(f"expected {exc.__name__}, got {type(e).__name__}: {e}")
    fail(f"expected {exc.__name__}, nothing raised")

# ---- live: curation files ----
created, vrec = cg.curations("validity", cache)
dcreated, drec = cg.curations("dosage", cache)
for c in (created, dcreated):
    if datetime.date.fromisoformat(c) > today + datetime.timedelta(days=1):
        fail(f"FILE CREATED {c} is in the future")
if len(vrec) < 3000 or not {r["classification"] for r in vrec} <= cg.CLASSIFICATIONS:
    fail("validity file too small or unknown classifications")
_, cftr = cg.validity("HGNC:1884", cache)
want = [r for r in cftr if r["mondo_id"] == "MONDO:0009061"]
if not (len(want) == 1 and want[0]["classification"] == "Definitive" and want[0]["moi"] == "AR"
        and want[0]["disease_label"] == "cystic fibrosis"):
    fail(f"CFTR / cystic fibrosis curation not as expected: {want}")
ok(f"validity file of {created}: {len(vrec)} curations; CFTR-cystic fibrosis Definitive, AR")
_, d = cg.dosage("HGNC:1100", cache)
if not (d and d["gene_symbol"] == "BRCA1" and d["haplo_score"] == 3 and d["triplo_score"] == 0
        and d["report"] == "https://search.clinicalgenome.org/kb/gene-dosage/HGNC:1100"):
    fail(f"BRCA1 dosage not as expected: {d}")
ok("BRCA1 (HGNC:1100) dosage: haploinsufficiency score 3, triplosensitivity 0")
if cg.validity("HGNC:999999", cache)[1] != [] or cg.dosage("HGNC:999999", cache)[1] is not None:
    fail("an uncurated HGNC id should give [] and None")
ok("an uncurated gene gives [] / None (documented empty)")
raises(ValueError, cg.validity, "BRCA1", cache)
raises(ValueError, cg.curations, "validities", cache)
ok("a symbol instead of an HGNC id, and a curation kind that is neither 'validity' nor "
   "'dosage', are refused")

neg = [r for r in vrec if r["classification"] in ("Refuted", "No Known Disease Relationship")]
neg_genes = {r["hgnc_id"] for r in neg}
only_neg = [h for h in neg_genes
            if all(r["classification"] in ("Refuted", "No Known Disease Relationship")
                   for r in vrec if r["hgnc_id"] == h)]
counts = collections.Counter(r["classification"] for r in neg)
if not (len(neg_genes) > 1 and only_neg):
    fail(f"expected several genes curated Refuted / No Known Disease Relationship: {counts}")
for h in only_neg[:20]:
    if cg.validity(h, cache)[1] == []:
        fail(f"{h}'s only curations are negative and validity() returned []")
ok(f"{counts['Refuted']} Refuted and {counts['No Known Disease Relationship']} No Known Disease "
   f"Relationship curations across {len(neg_genes)} genes, {len(only_neg)} of which have no "
   f"other curation; validity() returns all of them rather than []")

def no_network(*a, **k):
    raise AssertionError("network used")
cg._open = no_network
try:
    cg.curations("validity", cache)
finally:
    cg._open = real_open
ok("a verified cache is reused without a request")

with open(os.path.join(cache, "clingen_validity.csv.sha256.json")) as f:
    side = json.load(f)
if side["url"] != cg.FILES["validity"] or side["answered_by"] != side["url"]:
    fail(f"the sidecar does not record the URL that answered: {side}")
if side["served_length"] != side["size"] or side["stored"] != "the bytes served":
    fail(f"the sidecar does not record the served length against the stored size: {side}")
ok(f"the cache sidecar records the URL asked, the URL that answered, the Content-Length served "
   f"({side['served_length']}) and the sha256 of what is on disk")

# ---- live: dosage on the genome ----
gen38, genes38 = cg.dosage_list("gene", "GRCh38", cache)
gen37, genes37 = cg.dosage_list("gene", "GRCh37", cache)
genR, reg = cg.dosage_list("region", "GRCh38", cache)
for g in (gen38, gen37, genR):
    if datetime.date.fromisoformat(g) > today + datetime.timedelta(days=1):
        fail(f"FTP generated date {g} is in the future")
if len(genes37) < len(genes38):
    fail(f"GRCh37 has fewer gene rows ({len(genes37)}) than GRCh38 ({len(genes38)})")
par = sorted(k for k, n in collections.Counter(r["key"] for r in genes37).items() if n > 1)
if par != ["CSF2RA", "VAMP7"]:
    fail(f"GRCh37 genes listed more than once: {par}")
if any(n > 1 for n in collections.Counter(r["key"] for r in genes38).values()):
    fail("a gene is listed twice on GRCh38")
ok(f"FTP lists of {gen38}: {len(genes38)} genes on GRCh38, {len(genes37)} on GRCh37 ({par} twice, once "
   f"per chromosome), {len(reg)} regions")

zero = [r for r in genes38 if r["haplo_score"] == 0]
unlikely = [r for r in genes38 if r["haplo_score"] == 40]
unscored = [r for r in genes38 if r["haplo_score"] is None]
if not (zero and unlikely and unscored):
    fail(f"expected genes scored 0, 40 and unscored: {len(zero)}, {len(unlikely)}, {len(unscored)}")
if not all(r["haplo_evaluated"] for r in zero + unlikely):
    fail("a score of 0 or 40 must read as evaluated")
if any(r["haplo_evaluated"] for r in unscored):
    fail("an unscored gene must not read as evaluated")
if {r["haplo_description"] for r in zero} != {"No evidence available"}:
    fail(f"score 0 wording: {sorted({r['haplo_description'] for r in zero})}")
ok(f"{len(zero)} genes scored 0 and {len(unlikely)} scored 40 all read as evaluated, and the "
   f"{len(unscored)} with no score read as not evaluated")

tbd = [r for r in reg if r["location"] is None]
if not tbd:
    fail("expected regions whose Genomic Location is ClinGen's literal 'tbd'")
if any(r["location"] is None for r in genes38):
    fail("a gene row has no interval; the section says every gene row has one")
ok(f"{len(tbd)} of {len(reg)} regions have no interval and are kept with location None")

bed = cg.dosage_bed("haplo_gene", "GRCh38", cache)
loc = {}
for r in genes38:
    loc.setdefault(r["key"], []).append(r["location"])
off = [b["name"] for b in bed if (b["chrom"], b["start0"], b["end0"]) not in loc.get(b["name"], [])]
if off:
    fail(f"{len(off)} BED rows disagree with the TSV interval: {off[:5]}")
# Read the one-base difference out of the two files' raw text, not out of the two parsers: a
# check that takes both numbers from code that already applied the conversion would agree with
# itself whichever direction the conversion went.
with open(os.path.join(cache, "ClinGen_gene_curation_list_GRCh38.tsv")) as f:
    tsv_chd = [l for l in f.read().splitlines() if l.startswith("CHD1L\t")]
with open(os.path.join(cache, "ClinGen_haploinsufficiency_gene_GRCh38.bed")) as f:
    bed_chd = [l for l in f.read().splitlines() if "\tCHD1L\t" in l]
if len(tsv_chd) != 1 or len(bed_chd) != 1:
    fail(f"expected one CHD1L row in each file: {len(tsv_chd)}, {len(bed_chd)}")
if "chr1:147172747-147295762" not in tsv_chd[0]:
    fail(f"the curation list no longer writes CHD1L as chr1:147172747-147295762: {tsv_chd[0]}")
if not bed_chd[0].startswith("chr1\t147172746\t147295762\t"):
    fail(f"the BED no longer writes CHD1L as chr1 147172746 147295762: {bed_chd[0]}")
ok(f"all {len(bed)} haploinsufficiency BED rows carry the TSV's interval once the TSV's 1-based "
   f"inclusive form is converted to 0-based half-open, and the two files' raw text for CHD1L "
   f"shows the one-base difference the conversion exists for: the curation list writes "
   f"chr1:147172747-147295762 and the BED writes chr1 147172746 147295762, same end, start one "
   f"lower")

# The cross-file check: the only thing that can see a complete row dropped from the middle of
# one of these files is the other file that carries the same row.
xc = {b: cg.cross_check(b, cache) for b in ("GRCh38", "GRCh37")}
if xc["GRCh38"]["haplo"][0] != len(bed):
    fail(f"cross_check matched {xc['GRCh38']['haplo'][0]} of {len(bed)} BED rows")
ok(f"gene curation list against both gene BEDs: GRCh38 {xc['GRCh38']}, GRCh37 {xc['GRCh37']} "
   f"(matched, unevaluated-and-therefore-absent-from-the-BED) with no row on either side that "
   f"the other does not carry")

unl = cg.dosage_bed("haplo_unlikely_region", "GRCh38", cache)
with open(os.path.join(cache, "ClinGen_haploinsufficiency_unlikely_region_GRCh38.bed"), "rb") as f:
    unl_lines = [line for line in f.read().decode().splitlines()[1:] if line != ""]
odd = [line.split("\t")[0] for line in unl_lines if not line.startswith("chr")]
if len(unl) != len(unl_lines):
    fail(f"the unlikely-region BED parsed {len(unl)} of {len(unl_lines)} rows")
if not odd:
    fail("expected some oddly-cased chromosome names in the unlikely-region BED")
ok(f"all {len(unl)} unlikely-region rows parse, including {len(odd)} with a capital 'Chr' "
   f"({sorted(set(odd))})")

gen, gbuild, hits = cg.overlapping("chr1:145687000-147917509", "gene", "GRCh38", cache)
got_scores = {r["key"]: (r["haplo_score"], r["triplo_score"]) for r in hits}
if got_scores != {"HJV": (30, None), "CHD1L": (0, 0), "GJA5": (1, 0), "GJA8": (0, 0)}:
    fail(f"1q21.1 BP2-BP4 genes not as expected: {got_scores}")
if any(r["location"][0] != "1" for r in hits):
    fail("a chr1 query returned another chromosome")
if [r["location"][1] for r in hits] != sorted(r["location"][1] for r in hits):
    fail("results are not in position order")
if "ncbi_gene_id" not in hits[0] or "region_name" in hits[0]:
    fail(f"a gene record carries the wrong fields: {sorted(hits[0])}")
if gbuild != "GRCh38":
    fail(f"overlapping() reported build {gbuild!r}")
ok("chr1:145687000-147917509 spans HJV (30), CHD1L (0/0), GJA5 (1/0) and GJA8 (0/0), in order "
   "(observed 2026-12-19)")

rbm = ([r for r in genes38 + genes37 if r["key"] == "RBM8A"]
       + [b for k in ("haplo_gene", "triplo_gene") for bu in ("GRCh38", "GRCh37")
          for b in cg.dosage_bed(k, bu, cache) if b["name"] == "RBM8A"])
if rbm or cg.dosage("HGNC:9905", cache)[1] is not None:
    fail(f"RBM8A should have no dosage curation in any file: {rbm[:3]}")
if not any("RBM8A" in r["region_name"] for r in reg):
    fail("no curated region names RBM8A; the point of the example is that the region does")
if [r["classification"] for r in cg.validity("HGNC:9905", cache)[1]] != ["Definitive"]:
    fail("RBM8A should have one Definitive validity curation")
ok("RBM8A is Definitive for gene-disease validity and absent from the gene curation list and "
   "all four gene BEDs on both builds, while a curated region is named after it: an absence, "
   "not a negative score")

# Measured on 2026-12-19, GRCh38, 0-based half-open, from ClinGen_gene_curation_list_GRCh38.tsv
# (chr1:147172747-147295762 in the TSV's 1-based inclusive form). The literal is the point: an
# endpoint check that reads the coordinates out of the same file it is testing passes just as
# happily when every coordinate in the file has moved a base.
CHD1L = ("1", 147172746, 147295762)
chd = [r["location"] for r in genes38 if r["key"] == "CHD1L"][0]
if chd != CHD1L:
    fail(f"CHD1L is at {chd}, not the {CHD1L} this block's boundary queries assume")
bed_chd = [(b["chrom"], b["start0"], b["end0"]) for b in bed if b["name"] == "CHD1L"]
if bed_chd != [CHD1L]:
    fail(f"the haploinsufficiency BED puts CHD1L at {bed_chd}, not {CHD1L}")
chd_c, chd_s0, chd_e0 = CHD1L
last = cg.overlapping(f"chr{chd_c}:{chd_e0}-{chd_e0}", "gene", "GRCh38", cache)[2]
nxt = cg.overlapping(f"chr{chd_c}:{chd_e0 + 1}-{chd_e0 + 1}", "gene", "GRCh38", cache)[2]
if not any(r["key"] == "CHD1L" for r in last) or any(r["key"] == "CHD1L" for r in nxt):
    fail("the overlap is not half-open at the end of a gene")
first = cg.overlapping(f"chr{chd_c}:{chd_s0 + 1}-{chd_s0 + 1}", "gene", "GRCh38", cache)[2]
prev = cg.overlapping(f"chr{chd_c}:{chd_s0}-{chd_s0}", "gene", "GRCh38", cache)[2]
if not any(r["key"] == "CHD1L" for r in first) or any(r["key"] == "CHD1L" for r in prev):
    fail("the overlap is not closed at the start of a gene")
on1 = cg.overlapping("chr1:61392587-61398846", "gene", "GRCh38", cache)[2]
on11 = cg.overlapping("chr11:61392587-61398846", "gene", "GRCh38", cache)[2]
if not on1 or not on11:
    fail("expected curated genes at chr1:61392587-61398846 and chr11:61392587-61398846")
if {r["key"] for r in on1} & {r["key"] for r in on11}:
    fail("chr1 and chr11 share a gene; the chromosome is matched as a substring")
ok(f"the interval is 1-based inclusive on both ends, and chr1:61392587-61398846 gives "
   f"{[r['key'] for r in on1]} where chr11:61392587-61398846 gives {[r['key'] for r in on11]}")

# The build is in the answer, including the empty answer, because the same coordinates are a
# different place on each build and the other build's coordinates usually return nothing.
par38 = [r["location"] for r in genes38 if r["key"] == "CSF2RA"]
par37 = sorted(r["location"] for r in genes37 if r["key"] == "CSF2RA")
if par38 != [("X", 1268813, 1325218)] or par37 != [("X", 1387706, 1444111), ("Y", 1268813, 1325218)]:
    fail(f"CSF2RA has moved: GRCh38 {par38}, GRCh37 {par37}")
if par38[0][1:] != [p for p in par37 if p[0] == "Y"][0][1:]:
    fail("CSF2RA's GRCh37 chrY interval is no longer the GRCh38 chrX pair of numbers")
g37, b37, hit37 = cg.overlapping("chrX:1387707-1387707", "gene", "GRCh37", cache)
g38, b38, hit38 = cg.overlapping("chrX:1387707-1387707", "gene", "GRCh38", cache)
if [r["key"] for r in hit37] != ["CSF2RA"] or hit38 != []:
    fail(f"GRCh37 chrX:1387707 should be CSF2RA and GRCh38 nothing: {hit37}, {hit38}")
if (b37, b38) != ("GRCh37", "GRCh38"):
    fail("overlapping() does not name the build it used")
ok(f"CSF2RA is chrX:1268814-1325218 on GRCh38 and chrX:1387707-1444111 (plus chrY:1268814-1325218) "
   f"on GRCh37, so chrX:1387707 returns CSF2RA on GRCh37 and nothing on GRCh38 — and the empty "
   f"answer still names {b38}, which is the only thing in it that could")

_, _, regs = cg.overlapping("chr1:145687000-147917509", "region", "GRCh38", cache)
if {r["key"] for r in regs} != {"ISCA-37428", "ISCA-46324", "ISCA-37421"}:
    fail(f"1q21.1 regions not as expected: {sorted(r['key'] for r in regs)}")
if "region_name" not in regs[0] or "ncbi_gene_id" in regs[0]:
    fail(f"a region record carries the wrong fields: {sorted(regs[0])}")
distal = [r for r in regs if r["key"] == "ISCA-37421"][0]
if distal["haplo_score"] != 3 or max(r["haplo_score"] for r in hits if r["haplo_score"] < 30) != 1:
    fail("the distal region should score 3 where no gene in it scores above 1")
ok("the same interval holds three curated regions, one of them scored 3 where no gene in it "
   "scores above 1 (observed 2026-12-19)")

raises(ValueError, cg.overlapping, "chr1:1-999999999", "gene", "GRCh38", cache)
raises(ValueError, cg.overlapping, "chr1:200-100", "gene", "GRCh38", cache)
raises(ValueError, cg.overlapping, "chr23:1-1000", "gene", "GRCh38", cache)
raises(ValueError, cg.overlapping, "1:100-200", "gene", "GRCh38", cache)
raises(ValueError, cg.overlapping, "tbd", "gene", "GRCh38", cache)
raises(ValueError, cg.dosage_list, "gene", "hg38", cache)
raises(ValueError, cg.dosage_list, "genes", "GRCh38", cache)
ok("a region past the chromosome, a reversed one, an unknown chromosome, a bare chromosome "
   "number, 'tbd', and a bad build or kind are all refused as ValueError")

versions = cg.cnv_versions("GRCh38", cache)
version, track, cnv = cg.recurrent_cnvs("GRCh38", None, cache)
if version != versions[0][0] or f"V{version}-" not in versions[0][1]:
    fail(f"the default version must be the newest in the index: {version} vs {versions}")
kinds = collections.Counter(r["kind"] for r in cnv)
if set(kinds) != {"region", "breakpoint"}:
    fail(f"recurrent CNV kinds: {dict(kinds)}")
bp_prefix = sum(1 for r in cnv if r["kind"] == "breakpoint" and r["name"].startswith("BP"))
if bp_prefix == kinds["breakpoint"]:
    fail("every breakpoint is now named BP...; itemRgb is no longer the only discriminator")
named_region = sum(1 for r in cnv if r["kind"] == "region" and "region" in r["name"].lower())
ok(f"recurrent CNV {version} on GRCh38 from {versions[0][1]}: {kinds['region']} regions and "
   f"{kinds['breakpoint']} breakpoints by itemRgb, of which {bp_prefix} breakpoints are named "
   f"'BP...' and {named_region} regions say 'region'; the file's own track line reads {track!r}")
v37, track37, cnv37 = cg.recurrent_cnvs("GRCh37", None, cache)
if track37 == track:
    fail("the two builds' track lines are the same; the section says they are not")
ok(f"the GRCh37 file of the same version parses too, with {len(cnv37)} rows and track {track37!r}")
raises(cg.ClinGenError, cg.recurrent_cnvs, "GRCh38", "9.9", cache)
ok("a recurrent-CNV version that is not in the index is refused, not guessed at")

# ---- live: clinical actionability ----
adult = cg.actionability("Adult", cache)
ped = cg.actionability("Pediatric", cache)
if {r["age_group"] for r in adult} != {"Adult"} or {r["age_group"] for r in ped} != {"Pediatric"}:
    fail("a feed carried another age group")
if {r["status"] for r in adult} != {"Released", "Retracted"}:
    fail(f"Adult statuses: {sorted({r['status'] for r in adult})}")
sdhb = sorted((r["doc_id"], r["status"]) for r in adult
              if r["genes"] is not None and any(g["symbol"] == "SDHB" for g in r["genes"]))
if sdhb != [("AC130", "Retracted"), ("AC150", "Released")]:
    fail(f"SDHB documents not as expected: {sdhb}")
if not any(r["genes"] is None for r in adult):
    fail("expected an Adult document whose gene list is null")
no_list = [r["doc_id"] for r in adult + ped if r["genes"] is None]
if not no_list:
    fail("expected documents for which ClinGen records no gene list")
if any(m.startswith("MONDO:MONDO") for r in adult if r["genes"] for g in r["genes"]
       for m in g["mondo_ids"]):
    fail("a MONDO prefix was added twice")
emit(adult, ped)
ok(f"actionability: {len(adult)} Adult documents "
   f"({sum(1 for r in adult if r['status'] == 'Retracted')} retracted and returned, not dropped) "
   f"and {len(ped)} Pediatric; SDHB is in {sdhb}")

# The feed's own claims, as stated in the sections above.
for group, recs in (("Adult", adult), ("Pediatric", ped)):
    with open(os.path.join(cache, f"clingen_actionability_{group}.json"), "rb") as f:
        cached_feed = json.loads(f.read())
    if {d["context"][group]["status"]["assertion"] for d in cached_feed} != {"Incomplete"}:
        fail(f"{group}: status.assertion is no longer Incomplete on every document")
    if len(cached_feed) != len(recs):
        fail(f"{group}: the cached feed has {len(cached_feed)} documents, parsed {len(recs)}")
unnumbered = {g: sum(1 for r in rs if r["release_number"] is None)
              for g, rs in (("Adult", adult), ("Pediatric", ped))}
if not all(unnumbered.values()):
    fail(f"expected documents with no release number in both feeds: {unnumbered}")
genes_adult = {g["symbol"] for r in adult if r["genes"] is not None for g in r["genes"]}
ok(f"status.assertion is 'Incomplete' on all {len(adult) + len(ped)} documents, so it is not a "
   f"verdict; {unnumbered} documents carry no release number; {len(no_list)} carry no gene "
   f"list; {len(genes_adult)} distinct genes in the Adult feed")

# The per-document routes the sections say the helper avoids, and why.
def probe(url):
    """One request, no retries: _open retries a 5xx four times, and the point here is the 5xx."""
    req = cg.urllib.request.Request(url, headers={"User-Agent": cg.UA})
    try:
        with cg.urllib.request.urlopen(req, timeout=60) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()
status, body = probe("https://actionability.clinicalgenome.org/ac/Adult/api/doc/AC11085")
if (status, body) != (200, b""):
    fail(f"/api/doc/<known id> no longer answers 200 with an empty body: {status} {body[:80]!r}")
status, body = probe("https://actionability.clinicalgenome.org/ac/Adult/api/doc/AC999999")
if status != 500 or b"AC999999" not in body:
    fail(f"/api/doc/<unknown id> no longer answers 500 naming the document: {status}")
ok("the per-document route answers 200 with an empty body for a document that exists and 500 "
   "naming the id for one that does not, which is why the helper reads the feed instead")

raises(ValueError, cg.actionability, "Nonsense", cache)
raises(ValueError, cg.actionability, "adult", cache)
raises(ValueError, cg.actionability, "", cache)
ok("an unrecognised, lower-cased or empty age group is refused before a request is made")

hdrs, nonsense, _ = real_open("https://actionability.clinicalgenome.org/ac/Nonsense/api/summ",
                              "application/json")
if isinstance(hdrs, urllib.error.HTTPError):
    fail(f"an unrecognised age group now answers HTTP {hdrs.code}. Good news, and the section "
         f"saying it answers 200 with the Adult feed needs rewriting")
# Against a body fetched now, not against the cached snapshot: ClinGen edits this feed during
# the day, and two parses minutes apart are not required to be equal for the claim to hold.
_, now_adult, _ = real_open(cg.AC.format(group="Adult"), "application/json")
if cg.parse_actionability(nonsense, "Adult") != cg.parse_actionability(now_adult, "Adult"):
    fail("an unrecognised age group no longer returns the whole Adult record set")
if [r["doc_id"] for r in adult] != sorted((r["doc_id"] for r in adult), key=lambda i: (len(i), i)):
    fail("the records are not in document-id order")
if [d["docId"] for d in json.loads(now_adult)] == [r["doc_id"] for r in adult]:
    print("note: the feed happened to serve this request in document-id order")
e = raises(cg.LayoutChanged, cg.parse_actionability, nonsense, "Pediatric")
if "asked for Pediatric" not in str(e):
    fail(f"expected a complaint about the context key, got_scores: {e}")
ok("/ac/Nonsense/api/summ answers 200 with the Adult documents, and parsing that body as "
   "Pediatric is refused on the documents' own context key")

# ---- live: Allele Registry ----
a = cg.allele(ca_id="CA000713")
want = {"GRCh38": ("17", "NC_000017.11", 43094463, 43094464, "T", "", "NC_000017.11:g.43094464del"),
        "GRCh37": ("17", "NC_000017.10", 41246480, 41246481, "T", "", "NC_000017.10:g.41246481del")}
got = {g["build"]: (g["chromosome"], g["accession"], g["start0"], g["end0"], g["ref"], g["alt"], g["hgvs"][0])
       for g in a["genomic"]}
if got != want:
    fail(f"CA000713 alleles not as expected: {got}")
if a["rsids"] != ["rs80357796"] or a["clinvar_variation_ids"] != [54115]:
    fail(f"CA000713 links not as expected: {a['rsids']} {a['clinvar_variation_ids']}")
ok("CA000713: exact GRCh38 and GRCh37 accession, interval, alleles and HGVS; rs80357796; ClinVar 54115")
if cg.vcf(a) != ("17", 43094463, "CT", "C") or cg.vcf(a, "GRCh37") != ("17", 41246480, "CT", "C"):
    fail(f"VCF conversion wrong: {cg.vcf(a)} {cg.vcf(a, 'GRCh37')}")
ok("VCF: the deletion is anchored on the preceding base, 17:43094463 CT>C (GRCh38)")
b = cg.allele(hgvs="NC_000017.11:g.43094464del")
c = cg.allele(hgvs="NM_007294.4:c.1067del")
n = cg.allele(hgvs="NC_000017.11:g.43094464delT")
if not (b["ca_id"] == c["ca_id"] == n["ca_id"] == "CA000713" and not b["normalised"] and not c["normalised"]
        and n["normalised"]):
    fail("HGVS lookups did not all resolve to CA000713 with the right normalised flags")
ok("genomic, transcript and normalised HGVS all resolve to CA000713")
s = cg.allele(hgvs="NC_000017.11:g.43124026_43124027del")
if not (s["ca_id"] == "CA10590041" and s["normalised"]):
    fail(f"shifted deletion not resolved: {s['ca_id']}")
ok("a repeat-shifted deletion is accepted only after the reference proves it is the same allele")
exactly(cg.NotRegistered, cg.allele, hgvs="NC_000001.11:g.123456789T>C")
ok("a valid but unregistered allele raises NotRegistered (the registry's '_:CA')")
e = exactly(cg.InvalidInput, cg.allele, hgvs="NC_000001.11:g.123456789A>C")
if e.error_type != "IncorrectReferenceAllele":
    fail(f"wrong errorType {e.error_type}")
e = exactly(cg.InvalidInput, cg.allele, hgvs="garbage")
if e.error_type != "HgvsParsingError":
    fail(f"wrong errorType {e.error_type}")
ok("a wrong reference base and unparseable HGVS raise InvalidInput with the registry's errorType")
exactly(cg.NotFound, cg.allele, ca_id="CA999999999999")
ok("an unknown CA id raises NotFound")

# ---- stubbed: Allele Registry replies ----
_, raw713, _ = real_open(f"{cg.REGISTRY}/allele/CA000713", "application/json")
base = json.loads(raw713)

def stub_allele(status, doc, **kw):
    def fake(url, accept):
        if "efetch" in url:
            return real_open(url, accept)           # real reference bases
        body = doc if isinstance(doc, bytes) else json.dumps(doc).encode()
        if status == 200:
            return served(body), body, url
        return urllib.error.HTTPError(url, status, "x", {}, io.BytesIO()), body, url
    cg._open = fake
    try:
        return cg.allele(**kw)
    finally:
        cg._open = real_open

def edited(fn):
    d = copy.deepcopy(base); fn(d); return d

def g38(d):
    return [g for g in d["genomicAlleles"] if g.get("referenceGenome") == "GRCh38"][0]

def snv_doc(ca, alt):
    d = copy.deepcopy(base)
    d["@id"] = f"http://reg.genome.network/allele/{ca}"
    d["genomicAlleles"] = [{"referenceGenome": "GRCh38", "chromosome": "17",
        "hgvs": [f"NC_000017.11:g.43094464T>{alt}"],
        "coordinates": [{"start": 43094463, "end": 43094464, "referenceAllele": "T", "allele": alt}]}]
    d["transcriptAlleles"] = []
    d["externalRecords"] = {"dbSNP": [{"rs": 999999999}]}
    return d

cases = [
    ("an SNV answered with the deletion at that position", base, dict(hgvs="NC_000017.11:g.43094464T>A")),
    ("c.1068del answered with the c.1067del record", base, dict(hgvs="NM_007294.4:c.1068del")),
    ("a reply for a different CA id", edited(lambda d: d.update({"@id": "http://reg.genome.network/allele/CA1"})), dict(ca_id="CA000713")),
    ("'_:CA' on a CA id lookup", {"@id": "_:CA", "type": "nucleotide"}, dict(ca_id="CA000713")),
    ("a body with only the matching @id", {"@id": "http://reg.genome.network/allele/CA000713"}, dict(ca_id="CA000713")),
    ("a GRCh38 allele on the GRCh37 accession", edited(lambda d: g38(d).update({"hgvs": ["NC_000017.10:g.43094464del"]})), dict(ca_id="CA000713")),
    ("a GRCh38 allele without a chromosome", edited(lambda d: g38(d).pop("chromosome")), dict(ca_id="CA000713")),
    ("negative coordinates", edited(lambda d: g38(d)["coordinates"][0].update({"start": -1, "end": -2})), dict(ca_id="CA000713")),
    ("dbSNP as an object", edited(lambda d: d["externalRecords"].update({"dbSNP": {"rs": 80357796}})), dict(ca_id="CA000713")),
    ("dbSNP as null", edited(lambda d: d["externalRecords"].update({"dbSNP": None})), dict(ca_id="CA000713")),
    ("a non-JSON 200", b"<html>busy</html>", dict(ca_id="CA000713")),
    ("an HGVS that disagrees with its interval",
     edited(lambda d: g38(d)["coordinates"][0].update({"start": 43094464, "end": 43094465})), dict(ca_id="CA000713")),
    ("an interval past the end of chr17",
     edited(lambda d: g38(d).update({"hgvs": ["NC_000017.11:g.83257442del"],
            "coordinates": [{"start": 83257441, "end": 83257442, "referenceAllele": "T", "allele": ""}]})), dict(ca_id="CA000713")),
]
for label, doc, kw in cases:
    exactly(cg.ClinGenError, stub_allele, 200, doc, **kw)
    ok(f"allele: {label} is refused")
exactly(cg.ClinGenError, stub_allele, 404, {"errorType": "NotFound", "description": "x"}, hgvs="NC_000017.11:g.43094464del")
ok("allele: a 404 on an HGVS lookup is a failure, not NotFound")
_, rawblank, _ = real_open(f"{cg.REGISTRY}/allele?hgvs=NC_000001.11%3Ag.123456789T%3EC",
                           "application/json")
blank = json.loads(rawblank)
if blank.get("@id") != "_:CA":
    fail("the chr1 control allele is now registered; pick another unregistered allele")
exactly(cg.ClinGenError, stub_allele, 200, blank, hgvs="NC_000017.11:g.43094464del")
ok("allele: a '_:CA' reply describing a different allele is a failure, not NotRegistered")
exactly(cg.ReferenceMismatch, stub_allele, 200, base, hgvs="NC_000017.11:g.43094464delA")
ok("allele: delA against a T is a reference mismatch, never 'normalised'")

for label, doc, kw in [
    ("two coordinate blocks on one allele",
     edited(lambda d: g38(d).__setitem__("coordinates", g38(d)["coordinates"] * 2)), dict(ca_id="CA000713")),
    ("an HGVS this code cannot parse against its interval",
     edited(lambda d: g38(d).update({"hgvs": ["NC_000017.11:g.43094464delinsNN"]})), dict(ca_id="CA000713")),
    ("a reference allele NCBI does not agree with",
     edited(lambda d: g38(d)["coordinates"][0].update({"referenceAllele": "A"})),
     dict(hgvs="NC_000017.11:g.43094464delT")),
    ("a reply that is a JSON list", [1, 2], dict(ca_id="CA000713")),
    ("genomicAlleles as an object", edited(lambda d: d.update({"genomicAlleles": {}})), dict(ca_id="CA000713")),
    ("a genomicAlleles entry with no hgvs list",
     edited(lambda d: d["genomicAlleles"].append({"referenceGenome": "GRCh38"})), dict(ca_id="CA000713")),
    ("a record with no GRCh38 allele",
     edited(lambda d: d.update({"genomicAlleles": [g for g in d["genomicAlleles"]
                                                   if g.get("referenceGenome") != "GRCh38"]})),
     dict(ca_id="CA000713")),
    ("externalRecords as a list", edited(lambda d: d.update({"externalRecords": []})), dict(ca_id="CA000713")),
    ("communityStandardTitle as a string",
     edited(lambda d: d.update({"communityStandardTitle": "x"})), dict(ca_id="CA000713")),
]:
    raises(cg.ClinGenError, stub_allele, 200, doc, **kw)
    ok(f"allele: {label} is refused")
raises(cg.ClinGenError, stub_allele, 400, {"message": "x"}, ca_id="CA000713")
ok("allele: a 400 with no errorType is refused rather than read as InvalidInput")

raises(ValueError, cg.allele)
raises(ValueError, cg.allele, "CA000713", "NC_000017.11:g.43094464del")
raises(ValueError, cg.allele, "rs80357796")
raises(ValueError, cg.allele, None, " NC_000017.11:g.43094464del ")
ok("allele: neither argument, both, an rsID in place of a CA id, and a padded HGVS are all "
   "refused as ValueError before a request is made")

snv_only = stub_allele(200, snv_doc("CA1", "A"), ca_id="CA1")
raises(cg.ClinGenError, cg.vcf, snv_only, "GRCh37")
first_base = copy.deepcopy(base)
for g in first_base["genomicAlleles"]:
    if g.get("referenceGenome") == "GRCh38":
        g["coordinates"][0].update({"start": 0, "end": 1})
        g["hgvs"] = ["NC_000017.11:g.1del"]
raises(cg.ClinGenError, cg.vcf, stub_allele(200, first_base, ca_id="CA000713"))
ok("vcf(): a build the record has no allele on, and a deletion at the first base of a "
   "chromosome, are refused rather than padded with nothing")

raises(ValueError, cg.ref_bases, "NC_000017.11", 10, 10)
raises(ValueError, cg.ref_bases, "NC_000017.11", 0, 20000)
def bad_efetch(status, body):
    def fake(url, accept):
        if status == 200:
            return served(body), body, url
        return urllib.error.HTTPError(url, status, "x", {}, io.BytesIO()), body, url
    cg._open = fake
    try:
        return raises(cg.ClinGenError, cg.ref_bases, "NC_000017.11", 43094463, 43094464)
    finally:
        cg._open = real_open
bad_efetch(404, b"")
bad_efetch(200, b">NC_000017.11:1-1 Homo sapiens\nT\n")
bad_efetch(200, b">NC_000017.11:43094464-43094464 Homo sapiens\nTT\n")
bad_efetch(200, b">NC_000017.11:43094464-43094464 Homo sapiens\nX\n")
ok("ref_bases: an empty interval, one over 10 kb, an HTTP error, a FASTA header for another "
   "interval, the wrong number of bases and a base that is not ACGTN are all refused")

# rsID joins: one rsID, two alternate alleles, two CA ids
recs = [stub_allele(200, snv_doc("CA1", "A"), ca_id="CA1"),
        stub_allele(200, snv_doc("CA2", "G"), ca_id="CA2")]
by_rs = [r for r in recs if "rs999999999" in r["rsids"]]
by_key = [r for r in recs if "rs999999999" in r["rsids"] and cg.join_key(r)[1:] == ("17", 43094464, "T", "A")]
if len(by_rs) != 2 or [r["ca_id"] for r in by_key] != ["CA1"]:
    fail(f"rsID join: {len(by_rs)} by rsID, {[r['ca_id'] for r in by_key]} by key")
ok("one rsID with two alternate alleles: the rsID matches both, the join key picks CA1 only")

# ---- stubbed: curation files ----
with open(os.path.join(cache, "clingen_validity.csv"), "rb") as f:
    good = f.read()
with open(os.path.join(cache, "clingen_dosage.csv"), "rb") as f:
    goodd = f.read()
lines = good.decode().splitlines(keepends=True)
dlines = goodd.decode().splitlines(keepends=True)

def stub_curations(body, kind="validity"):
    cg._open = lambda url, accept: (served(body), body, url)
    try:
        return cg.curations(kind, tempfile.mkdtemp())
    finally:
        cg._open = real_open

for label, body, kind in [
    ("changed title", "".join(lines).replace("CLINGEN GENE DISEASE VALIDITY CURATIONS", "CLINGEN CURATIONS", 1).encode(), "validity"),
    ("short row", "".join(lines).replace(',"General Gene Curation Expert Panel"', '', 1).encode(), "validity"),
    ("unknown classification", "".join(lines).replace('"Moderate"', '"Plausible"', 1).encode(), "validity"),
    ("changed header", "".join(lines).replace('"GCEP"', '"EXPERT PANEL"', 1).encode(), "validity"),
    ("truncated file", "".join(lines[:500]).encode(), "validity"),
    ("a repeated report", "".join(lines + lines[6:7]).encode(), "validity"),
    ("padded field", "".join(lines).replace('"cystic fibrosis"', '"cystic fibrosis "', 1).encode(), "validity"),
    ("a non-ASCII digit in an HGNC id", "".join(lines).replace('"HGNC:1884"', '"HGNC:188٤"', 1).encode(), "validity"),
    ("a date with trailing junk", "".join(lines).replace('2022-06-01T04:00:00.000Z', '2022-06-01T04:00:00.000Zjunk', 1).encode(), "validity"),
    ("an impossible date", "".join(lines).replace('2022-06-01T04:00:00.000Z', '2022-02-31T04:00:00.000Z', 1).encode(), "validity"),
    ("FILE CREATED in the future", "".join(lines).replace(f"FILE CREATED: {created}", "FILE CREATED: 2099-01-01", 1).encode(), "validity"),
    ("a dosage report URL for another gene", "".join(dlines).replace("gene-dosage/HGNC:1100", "gene-dosage/HGNC:1884", 1).encode(), "dosage"),
    ("an unbalanced quote", "".join(lines).replace('"cystic fibrosis"', '"cystic "fibrosis"', 1).encode(), "validity"),
    ("a FILE CREATED that is not a date", "".join(lines).replace(f"FILE CREATED: {created}", "FILE CREATED: 19 Dec 2026", 1).encode(), "validity"),
    ("a MONDO id with the wrong number of digits", "".join(lines).replace('"MONDO:0009061"', '"MONDO:009061"', 1).encode(), "validity"),
    ("an unknown mode of inheritance", "".join(lines).replace('"AR","SOP', '"AX","SOP', 1).encode(), "validity"),
    ("an SOP that is not SOPn", "".join(lines).replace('"SOP11"', '"SOPv11"', 1).encode(), "validity"),
    ("a report URL on another host", "".join(lines).replace("https://search.clinicalgenome.org/kb/gene-validity/CGGV", "https://mirror.example.net/kb/gene-validity/CGGV", 1).encode(), "validity"),
    ("an unknown dosage score wording", "".join(dlines).replace('"Sufficient Evidence for Haploinsufficiency"', '"Compelling Evidence for Haploinsufficiency"', 1).encode(), "dosage"),
]:
    raises(cg.ClinGenError, stub_curations, body, kind)
    ok(f"curations: {label} is refused")
e = raises(cg.ClinGenError, stub_curations, b"<!doctype html><html><body>maintenance</body></html>")
if "HTML" not in str(e):
    fail(f"an HTML page should be reported as HTML, got: {e}")
ok("curations: an HTML page is refused as HTML")
cftr_row = [l for l in lines if '"HGNC:1884","cystic fibrosis"' in l][0]
second = cftr_row.replace("CGGV:assertion_", "CGGV:assertion_x", 1).replace('"Definitive"', '"Limited"', 1)
_, recs = stub_curations("".join(lines + [second]).encode())
if sum(1 for r in recs if r["hgnc_id"] == "HGNC:1884" and r["mondo_id"] == "MONDO:0009061") != 2:
    fail("two curations of the same gene, disease, mode and panel should both be kept")
ok("curations: two curations of one gene-disease pair with different reports are both kept")

# transport: a short body (Content-Length mismatch) is a failure, not data
class _Resp:
    status = 200
    url = cg.FILES["validity"]
    def __init__(self, body, length):
        self._b = body; self.headers = {"Content-Length": str(length)}
    def read(self): return self._b
    def __enter__(self): return self
    def __exit__(self, *a): return False
real_urlopen, real_sleep = cg.urllib.request.urlopen, cg.time.sleep
cg.urllib.request.urlopen = lambda req, timeout=0: _Resp(good, len(good) + 10)
cg.time.sleep = lambda s: None
try:
    e = raises(cg.ClinGenError, cg.curations, "validity", tempfile.mkdtemp())
    if "Content-Length" not in str(e):
        fail(f"expected a Content-Length error, got: {e}")
finally:
    cg.urllib.request.urlopen, cg.time.sleep = real_urlopen, real_sleep
ok("a body shorter than its Content-Length is refused")

# cache: same-size corruption is detected and re-fetched
path = os.path.join(cache, "clingen_validity.csv")
with open(path, "r+b") as f:
    f.seek(len(good) - 30); f.write(b"X")
calls = []
def counting(url, accept):
    calls.append(url); return real_open(url, accept)
cg._open = counting
try:
    cg.curations("validity", cache)
finally:
    cg._open = real_open
if len(calls) != 1:
    fail("a corrupted cache was reused")
ok("a same-size corrupted cache is detected and re-fetched")

# ---- stubbed: the FTP files ----
with open(os.path.join(cache, "ClinGen_gene_curation_list_GRCh38.tsv"), "rb") as f:
    gtsv = f.read().decode()
with open(os.path.join(cache, "ClinGen_region_curation_list_GRCh38.tsv"), "rb") as f:
    rtsv = f.read().decode()
with open(os.path.join(cache, "ClinGen_haploinsufficiency_gene_GRCh38.bed"), "rb") as f:
    gbed = f.read().decode()
with open(os.path.join(cache, "ClinGen_triplosensitivity_gene_GRCh38.bed"), "rb") as f:
    tbed = f.read().decode()
with open(os.path.join(cache, "ClinGen_recurrent_CNV_V2.1-hg38.bed"), "rb") as f:
    cbed = f.read().decode()
with open(os.path.join(cache, "ftp_index.html"), "rb") as f:
    findex = f.read().decode()
grow = gtsv.splitlines()[6]            # A4GALT, the first data row

# What each of these mutations must be refused BY, not merely that it is refused: a mutation
# caught by the guard next door looks identical to the guard it was aimed at firing.
AIMED_TSV = {
    "the other build's file": "build line is",
    "both builds' lines, one of them this build's": "2 build lines",
    "an unknown score": "unknown dosage score",
    "a score that disagrees with its own description": "is described as",
    "an interval past the end of the chromosome": "is not inside",
    "a reversed interval": "is not inside",
    "an unknown chromosome": "unknown chromosome",
    "a repeated row": "duplicate row",
}
AIMED_BED = {
    "the other build's track line": "db='hg19'",
    "a db that starts with this build's": "db='hg380'",
    "another dosage file's track name": "Triplosensitivity Scores",
    "a repeated row": "duplicate row",
    "an unknown score": "unknown score",
    "an interval past the end of the chromosome": "is not inside",
    "a reversed interval": "is not inside",
    "an unknown chromosome": "unknown chromosome",
}
AIMED_CNV = {
    "the other build's track db": "names ['hg19']",
    "a track line naming two builds": "names ['hg19', 'hg38']",
    "a track line naming no build": "names no genome build",
    "a repeated row": "duplicate row",
    "an unknown itemRgb": "unknown itemRgb",
    "an interval past the end of the chromosome": "is not inside",
}

def stub(fn, body, *a):
    cg._open = lambda url, accept: (served(body), body, url)
    try:
        return fn(*a, tempfile.mkdtemp())
    finally:
        cg._open = real_open

for label, body in [
    ("the other build's file", gtsv.replace("on GRCh38 (hg38): GCF_000001405.36",
                                            "on GRCh37 (hg19): GCF_000001405.13", 1)),
    ("both builds' lines, one of them this build's",
     gtsv.replace("#Genomic Locations are reported on GRCh38 (hg38): GCF_000001405.36",
                  "#Genomic Locations are reported on GRCh37 (hg19): GCF_000001405.13\n"
                  "#Genomic Locations are reported on GRCh38 (hg38): GCF_000001405.36", 1)),
    ("a changed title line", gtsv.replace("#ClinGen Gene Curation Results",
                                          "#ClinGen Gene Curations", 1)),
    ("a changed header", gtsv.replace("\tDate Last Evaluated\t", "\tDate Evaluated\t", 1)),
    ("a short row", gtsv.replace(grow, grow[:-1], 1)),
    ("an unknown score", gtsv.replace("\t30\tGene associated", "\t35\tGene associated", 1)),
    ("a score that disagrees with its own description",
     gtsv.replace("\t30\tGene associated with autosomal recessive phenotype",
                  "\t3\tGene associated with autosomal recessive phenotype", 1)),
    ("a described but unscored row",
     gtsv.replace("\tNot yet evaluated\tNot yet evaluated", "\tNot yet evaluated\tLittle evidence", 1)),
    ("a truncated file", "\n".join(gtsv.splitlines()[:500])),
    ("a repeated row", gtsv + grow + "\n"),
    ("an NCBI Gene id that is not a number", gtsv.replace("\t53947\t", "\tENSG00000128274\t", 1)),
    ("a non-ASCII digit in an NCBI Gene id", gtsv.replace("\t53947\t", "\t5394٧\t", 1)),
    ("an interval past the end of the chromosome",
     gtsv.replace("chr22:42692121-42721301", "chr22:42692121-99999999", 1)),
    ("a reversed interval", gtsv.replace("chr22:42692121-42721301", "chr22:42721301-42692121", 1)),
    ("an unknown chromosome", gtsv.replace("chr22:42692121-42721301", "chr23:42692121-42721301", 1)),
    ("a location that is neither coordinates nor 'tbd'",
     gtsv.replace("chr22:42692121-42721301", "22q13.2", 1)),
    ("a malformed disease id", gtsv.replace("\tMONDO:0007858\t", "\tMONDO0007858\t", 1)),
    ("an impossible Date Last Evaluated", gtsv.replace("\t2014-12-11\t", "\t2014-02-31\t", 1)),
    ("a generated date in the future", gtsv.replace(gtsv.splitlines()[1], "#01 Jan,2099", 1)),
    ("an HTML page", "<!doctype html><html><body>maintenance</body></html>"),
]:
    e = raises(cg.ClinGenError, stub, cg.dosage_list, body.encode(), "gene", "GRCh38")
    if label in AIMED_TSV and AIMED_TSV[label] not in str(e):
        fail(f"gene curation list: {label} was refused by another guard: {e}")
    ok(f"gene curation list: {label} is refused")

e = raises(cg.ClinGenError, stub, cg.dosage_list,
           b"<!doctype html><html><body>maintenance</body></html>", "gene", "GRCh38")
if "HTML" not in str(e):
    fail(f"an HTML page should be reported as HTML, got: {e}")
ok("gene curation list: an HTML page is reported as HTML")

for label, body in [
    ("a region id that is not ISCA-n", rtsv.replace("ISCA-46760", "46760", 1)),
    ("a truncated file", "\n".join(rtsv.splitlines()[:200])),
]:
    raises(cg.ClinGenError, stub, cg.dosage_list, body.encode(), "region", "GRCh38")
    ok(f"region curation list: {label} is refused")

# A score of 0 or 40 must survive every one of those checks: the file is mutated to put one on a
# row that had a positive score, and the row must come back scored, not missing.
mutated = gtsv.replace("\t3\tSufficient evidence for dosage pathogenicity",
                       "\t40\tDosage sensitivity unlikely", 1)
if mutated == gtsv:
    fail("the dosage-score mutation did not apply")
_, flip40 = stub(cg.dosage_list, mutated.encode(), "gene", "GRCh38")
flipped = [r for r in flip40 if r["haplo_score"] == 40 and r["haplo_evaluated"]]
if len(flipped) != len(unlikely) + 1:
    fail(f"a row flipped to 40 did not come back scored: {len(flipped)} vs {len(unlikely) + 1}")
mutated0 = gtsv.replace("\t3\tSufficient evidence for dosage pathogenicity",
                        "\t0\tNo evidence available", 1)
_, flip0 = stub(cg.dosage_list, mutated0.encode(), "gene", "GRCh38")
if len([r for r in flip0 if r["haplo_score"] == 0]) != len(zero) + 1:
    fail("a row flipped to 0 did not come back scored")
if len(flip0) != len(genes38) or len(flip40) != len(genes38):
    fail("flipping a score changed the number of rows")
ok("a row flipped to score 40 or score 0 comes back evaluated with that score, and the row "
   "count does not change")

for label, body in [
    ("the other build's track line", gbed.replace("db=hg38", "db=hg19", 1)),
    ("a db that starts with this build's", gbed.replace("db=hg38", "db=hg380", 1)),
    ("another dosage file's track name",
     gbed.replace("ClinGen Gene Curation Haploinsufficiency Scores",
                  "ClinGen Gene Curation Triplosensitivity Scores", 1)),
    ("a repeated row", gbed + "chr1\t1020119\t1056116\tAGRN\t30\n"),
    ("no track line", "\n".join(gbed.splitlines()[1:])),
    ("an unknown score", gbed.replace("\tAGRN\t30", "\tAGRN\t4", 1)),
    ("a sixth column", gbed.replace("\tAGRN\t30", "\tAGRN\t30\textra", 1)),
    ("a truncated file", "\n".join(gbed.splitlines()[:300])),
    ("an interval past the end of the chromosome",
     gbed.replace("chr1\t1020119\t1056116", "chr1\t1020119\t999999999", 1)),
    ("a reversed interval", gbed.replace("chr1\t1020119\t1056116", "chr1\t1056116\t1020119", 1)),
    ("an unknown chromosome", gbed.replace("chr1\t1020119\t1056116", "chr99\t1020119\t1056116", 1)),
]:
    e = raises(cg.ClinGenError, stub, cg.dosage_bed, body.encode(), "haplo_gene", "GRCh38")
    if label in AIMED_BED and AIMED_BED[label] not in str(e):
        fail(f"haploinsufficiency BED: {label} was refused by another guard: {e}")
    ok(f"haploinsufficiency BED: {label} is refused")
raises(cg.ClinGenError, cg.parse_dosage_bed, gbed.encode(), "triplo_gene", "GRCh38")
ok("haploinsufficiency BED: a haploinsufficiency body offered as triplosensitivity is refused "
   "on the track name — the two files hold the same genes at the same coordinates with "
   "different scores, so the result would have been the other axis's answer")
raises(ValueError, cg.dosage_bed, "haplo", "GRCh38", cache)
ok("haploinsufficiency BED: an unknown file kind is refused as ValueError")

cnv_track = cbed.splitlines()[0]
for label, body in [
    ("an unknown itemRgb", cbed.replace("\t0,0,0", "\t1,2,3", 1)),
    ("a score column that now carries something", cbed.replace("\tBP1\t0\t.", "\tBP1\t500\t.", 1)),
    ("a strand column that now carries something", cbed.replace("\tBP1\t0\t.", "\tBP1\t0\t+", 1)),
    ("a track line that does not set itemRgb", cbed.replace('itemRGB="On"', 'itemRGB="Off"', 1)),
    ("the other build's track db", cbed.replace(cnv_track, 'track db="hg19" name="x" itemRgb="On"', 1)),
    ("a track line naming two builds",
     cbed.replace(cnv_track, 'track db="hg19" name="x" description="hg38 regions" itemRgb="On"', 1)),
    ("a track line naming no build", cbed.replace(cnv_track, 'track name="x" itemRgb="On"', 1)),
    ("a repeated row", cbed + "\n" + [l for l in cbed.splitlines() if l.startswith("chr1\t")][0]),
    ("a truncated file", "\n".join(cbed.splitlines()[:80])),
]:
    e = raises(cg.ClinGenError, cg.parse_cnv_bed, body.encode(), "GRCh38")
    if label in AIMED_CNV and AIMED_CNV[label] not in str(e):
        fail(f"recurrent CNV BED: {label} was refused by another guard: {e}")
    ok(f"recurrent CNV BED: {label} is refused")

# Each build's whole file offered as the other. The GRCh38 file carries no db= at all, so the
# only thing that names its build is `hg38` inside the track name; and chromosome bounds do not
# catch it, because every GRCh38 row but the chrX ones also fits inside GRCh37.
with open(os.path.join(cache, f"ClinGen_recurrent_CNV_V{v37}-hg37.bed"), "rb") as f:
    cbed37 = f.read().decode()
raises(cg.ClinGenError, cg.parse_cnv_bed, cbed37.encode(), "GRCh38")
raises(cg.ClinGenError, cg.parse_cnv_bed, cbed.encode(), "GRCh37")
trimmed = [l for l in cbed.splitlines() if not l.lower().startswith("chrx\t")]
if len(trimmed) >= len(cbed.splitlines()):
    fail("the GRCh38 recurrent file no longer has chrx rows to trim")
e = raises(cg.ClinGenError, cg.parse_cnv_bed, "\n".join(trimmed).encode(), "GRCh37")
if "hg38" not in str(e):
    fail(f"the trimmed GRCh38 file should be refused on its track line, not its rows: {e}")
ok(f"each build's recurrent-CNV file is refused as the other, and so is the GRCh38 file with "
   f"its {len(cbed.splitlines()) - len(trimmed)} chrx rows removed — the {len(trimmed) - 2} that "
   f"remain all fit inside GRCh37, so only the track line can tell")

# Complete-record omission. One whole row out of a file leaves the layout, the widths, the
# vocabulary, the dates and the row-count floor intact; the cache digest then records the short
# body. Only the sibling file notices.
def drop_row(text, prefix, nth=0):
    kept, seen = [], 0
    for line in text.splitlines():
        if line.startswith(prefix) and seen == nth:
            seen += 1
            continue
        kept.append(line)
    if seen != 1:
        fail(f"the row starting {prefix!r} is not in the file to drop")
    return "\n".join(kept) + "\n"

short_tsv = drop_row(gtsv, "CHD1L\t")
short_bed = drop_row(gbed, "chr1\t147172746\t147295762\tCHD1L\t")
for label, tsv_body, bed_body in [
    ("a row dropped from the curation list", short_tsv, gbed),
    ("a row dropped from the BED", gtsv, short_bed),
]:
    d = tempfile.mkdtemp()
    bodies = {"ClinGen_gene_curation_list_GRCh38.tsv": tsv_body.encode(),
              "ClinGen_haploinsufficiency_gene_GRCh38.bed": bed_body.encode(),
              "ClinGen_triplosensitivity_gene_GRCh38.bed": tbed.encode()}
    def serve(url, accept, _b=bodies):
        body = _b[url.rsplit("/", 1)[1]]
        return served(body), body, url
    cg._open = serve
    try:
        # Both files still parse on their own: that is the whole problem.
        cg.dosage_list("gene", "GRCh38", d)
        cg.dosage_bed("haplo_gene", "GRCh38", d)
        e = raises(cg.LayoutChanged, cg.cross_check, "GRCh38", d)
    finally:
        cg._open = real_open
    if "CHD1L" not in str(e):
        fail(f"cross_check should name the missing row: {e}")
    ok(f"{label} parses, passes the floor and is caught only by the other file ({e})")

# cross_check's own guards: a score that disagrees between the two files, and a gene row with
# no interval to match on.
for label, tsv_body, bed_body, want in [
    ("a score changed in the BED", gtsv, gbed.replace("\tAGRN\t30", "\tAGRN\t3", 1), "AGRN"),
    ("a gene row with no interval",
     gtsv.replace("chr1\t1020119\t1056116", "chr1\t1020119\t1056116", 1).replace(
         "\tchr1:1020120-1056116\t", "\ttbd\t", 1), gbed, "no interval"),
]:
    d = tempfile.mkdtemp()
    bodies = {"ClinGen_gene_curation_list_GRCh38.tsv": tsv_body.encode(),
              "ClinGen_haploinsufficiency_gene_GRCh38.bed": bed_body.encode(),
              "ClinGen_triplosensitivity_gene_GRCh38.bed": tbed.encode()}
    def serve(url, accept, _b=bodies):
        body = _b[url.rsplit("/", 1)[1]]
        return served(body), body, url
    cg._open = serve
    try:
        e = raises(cg.LayoutChanged, cg.cross_check, "GRCh38", d)
    finally:
        cg._open = real_open
    if want not in str(e):
        fail(f"cross_check should say {want!r}: {e}")
    ok(f"cross_check: {label} is refused ({e})")

# A one-base shift at each end of the interval, which is what the pinned literal above exists to
# catch. A shifted file parses, stays inside the chromosome, and — when both files are shifted
# together — still agrees with its sibling row by row, so every check that reads the coordinates
# out of the file it is testing passes. The consequence is at the boundary: a query at the gene's
# real first base misses it, and one past its real end finds it.
TSV_CHD1L = "chr1:147172747-147295762"
BED_CHD1L = "chr1\t147172746\t147295762"
# Four one-base probes around CHD1L's real interval: one before its first base, its first base,
# its last base, and one past its end. On the file as published those must read miss, hit, hit,
# miss, and every one-base shift changes at least one of them.
PROBES = (CHD1L[1], CHD1L[1] + 1, CHD1L[2], CHD1L[2] + 1)

def probes(cache_dir):
    return tuple(any(r["key"] == "CHD1L" for r in
                     cg.overlapping(f"chr1:{p}-{p}", "gene", "GRCh38", cache_dir)[2])
                 for p in PROBES)

if probes(cache) != (False, True, True, False):
    fail(f"CHD1L's own boundary does not read miss/hit/hit/miss: {probes(cache)}")
for label, tsv_to, bed_to, want in [
    ("one base left", "chr1:147172746-147295761", "chr1\t147172745\t147295761",
     (True, True, False, False)),
    ("one base right", "chr1:147172748-147295763", "chr1\t147172747\t147295763",
     (False, False, True, True)),
    ("its start one base left", "chr1:147172746-147295762", "chr1\t147172745\t147295762",
     (True, True, True, False)),
    ("its end one base right", "chr1:147172747-147295763", "chr1\t147172746\t147295763",
     (False, True, True, True)),
]:
    moved_tsv = gtsv.replace(TSV_CHD1L, tsv_to, 1)
    moved_bed = gbed.replace(BED_CHD1L, bed_to, 1)
    moved_bed_t = tbed.replace(BED_CHD1L, bed_to, 1)
    if moved_tsv == gtsv or moved_bed == gbed or moved_bed_t == tbed:
        fail(f"the {label} shift did not apply; CHD1L has moved in the live files")
    d = tempfile.mkdtemp()
    bodies = {"ClinGen_gene_curation_list_GRCh38.tsv": moved_tsv.encode(),
              "ClinGen_haploinsufficiency_gene_GRCh38.bed": moved_bed.encode(),
              "ClinGen_triplosensitivity_gene_GRCh38.bed": moved_bed_t.encode()}
    def serve(url, accept, _b=bodies):
        body = _b[url.rsplit("/", 1)[1]]
        return served(body), body, url
    cg._open = serve
    try:
        _, rows = cg.dosage_list("gene", "GRCh38", d)
        cg.dosage_bed("haplo_gene", "GRCh38", d)
        cg.cross_check("GRCh38", d)      # all three files moved together: they still agree
        where = [r["location"] for r in rows if r["key"] == "CHD1L"][0]
        got = probes(d)
    finally:
        cg._open = real_open
    if where == CHD1L:
        fail(f"the {label} shift left CHD1L where it was")
    if got != want:
        fail(f"CHD1L shifted {label}: boundary reads {got}, expected {want}")
    ok(f"CHD1L shifted {label} to {where}: the file parses, stays in bounds and still agrees "
       f"with both BEDs, so only the pinned literal catches it. Its boundary now reads {got} "
       f"where the published file reads (False, True, True, False)")

# The same shift applied to one file and not the other, which is the case the two files can see.
for label, moved_tsv, moved_bed in [
    ("the curation list only", gtsv.replace(TSV_CHD1L, "chr1:147172746-147295761", 1), gbed),
    ("the haploinsufficiency BED only", gtsv,
     gbed.replace(BED_CHD1L, "chr1\t147172745\t147295761", 1)),
]:
    d = tempfile.mkdtemp()
    bodies = {"ClinGen_gene_curation_list_GRCh38.tsv": moved_tsv.encode(),
              "ClinGen_haploinsufficiency_gene_GRCh38.bed": moved_bed.encode(),
              "ClinGen_triplosensitivity_gene_GRCh38.bed": tbed.encode()}
    def serve(url, accept, _b=bodies):
        body = _b[url.rsplit("/", 1)[1]]
        return served(body), body, url
    cg._open = serve
    try:
        e = raises(cg.LayoutChanged, cg.cross_check, "GRCh38", d)
    finally:
        cg._open = real_open
    if "CHD1L" not in str(e):
        fail(f"cross_check should name CHD1L: {e}")
    ok(f"CHD1L shifted one base left in {label} is caught by the other file ({e})")

# Redirect. urllib follows one silently, so the guard has to be on the URL that answered.
class _Redirected:
    status = 200
    def __init__(self, body, url):
        self._b = body; self.headers = served(body); self.url = url
    def read(self): return self._b
    def __enter__(self): return self
    def __exit__(self, *a): return False
real_urlopen2 = cg.urllib.request.urlopen
cg.urllib.request.urlopen = lambda req, timeout=0: _Redirected(
    gtsv.encode(), "https://mirror.example.net/ClinGen_gene_curation_list_GRCh38.tsv")
try:
    e = raises(cg.ClinGenError, cg.dosage_list, "gene", "GRCh38", tempfile.mkdtemp())
finally:
    cg.urllib.request.urlopen = real_urlopen2
if "mirror.example.net" not in str(e):
    fail(f"a redirect to another host should be refused by name: {e}")
ok("a 302 to another host, answering 200 with a body that parses, is refused on the URL that "
   "answered rather than parsed and cached under ClinGen's")

for label, body in [
    ("a 404 page", "<!doctype html><html><title>404 Not Found</title></html>"),
    ("an index holding almost nothing", '<html><body>Index of /<a href="README">README</a></body></html>'),
]:
    raises(cg.ClinGenError, cg.parse_listing, body.encode())
    ok(f"FTP index: {label} is refused")
if "mondo_titles.tsv" not in cg.parse_listing(findex.encode()):
    fail("the cached FTP index did not parse")
if any(n.startswith("?") or n.endswith("/") for n in cg.parse_listing(findex.encode())):
    fail("the FTP index parse kept a sort link or a directory")
ok(f"FTP index: {len(cg.parse_listing(findex.encode()))} files parsed, sort links and "
   f"directories dropped, percent-encoded names decoded")

# ---- stubbed: the actionability feed ----
with open(os.path.join(cache, "clingen_actionability_Adult.json"), "rb") as f:
    araw = f.read()
atext = araw.decode()

for label, body in [
    ("an unknown overall status", atext.replace('"overall": "Released"', '"overall": "Draft"', 1)),
    ("a docId that is not AC-n", atext.replace('"docId": "AC11085"', '"docId": "11085"', 1)),
    ("an unknown curation type",
     atext.replace('"curationType": "Gene-Condition"', '"curationType": "Gene-Drug"', 1)),
    ("a preferredMondo that is not seven digits",
     atext.replace('"preferredMondo": "0017790"', '"preferredMondo": "17790"', 1)),
    ("a MONDO id already carrying its prefix",
     atext.replace('"preferredMondo": "0017790"', '"preferredMondo": "MONDO:0017790"', 1)),
    ("a release with no date", atext.replace('"date": "Wed, 04 Nov 2026 00:00:00 -0000"', '"x": 1', 1)),
    ("a gene with no symbol", atext.replace('"gene": "APC"', '"gene": ""', 1)),
    ("a truncated body", atext[:len(atext) // 2]),
    ("an empty body", ""),
    ("an object instead of a list", '{"docId": "AC1"}'),
    ("too few documents", json.dumps(json.loads(atext)[:10])),
    ("a repeated document", json.dumps(json.loads(atext) + json.loads(atext)[:1])),
]:
    raises(cg.ClinGenError, cg.parse_actionability, body.encode(), "Adult")
    ok(f"actionability: {label} is refused")

# A retracted document must survive parsing: it is an answer, not an absence.
one = json.loads(atext)
retracted = [d for d in one if d["context"]["Adult"]["status"]["overall"] == "Retracted"]
if not retracted:
    fail("the cached Adult feed holds no retracted document to test with")
flip = copy.deepcopy(one)
for d in flip:
    if d["docId"] == "AC150":
        d["context"]["Adult"]["status"]["overall"] = "Retracted"
reparsed = cg.parse_actionability(json.dumps(flip).encode(), "Adult")
if len(reparsed) != len(adult):
    fail("flipping a status changed the number of documents")
if [r["status"] for r in reparsed if r["doc_id"] == "AC150"] != ["Retracted"]:
    fail("a document flipped to Retracted did not come back Retracted")
ok("a document flipped to Retracted comes back with that status and is not dropped")

# Every remaining guard in the new code, each reached by a value that is present and wrong.
ac_base = json.loads(atext)

def tweak(path, value):
    d = copy.deepcopy(ac_base)
    node = d
    for k in path[:-1]:
        node = node[k]
    node[path[-1]] = value
    return json.dumps(d).encode()

for label, body in [
    ("a document that is not an object", json.dumps([1] * 200).encode()),
    ("a context that is not an object", tweak([0, "context", "Adult"], "x")),
    ("a status that is not an object", tweak([0, "context", "Adult", "status"], "Released")),
    ("a gene entry that is not an object", tweak([0, "context", "Adult", "genes", 0], "APC")),
    ("a diseases field that is not a list",
     tweak([0, "context", "Adult", "genes", 0, "diseases"], {})),
    ("a disease that is not an object",
     tweak([0, "context", "Adult", "genes", 0, "diseases", 0], "x")),
    ("a genes field that is a string", tweak([0, "context", "Adult", "genes"], "APC")),
    ("a genes field that is explicitly null", tweak([0, "context", "Adult", "genes"], None)),
    ("a title that is an object", tweak([0, "disease"], {"label": "x"})),
    ("an empty title", tweak([0, "disease"], "")),
    ("an empty release date", tweak([0, "context", "Adult", "release", "date"], "")),
    ("a release date in another format",
     tweak([0, "context", "Adult", "release", "date"], "2026-11-04")),
    ("an impossible release date",
     tweak([0, "context", "Adult", "release", "date"], "Wed, 31 Feb 2026 00:00:00 -0000")),
    ("a release date in the future",
     tweak([0, "context", "Adult", "release", "date"], "Wed, 04 Nov 2099 00:00:00 -0000")),
    ("an empty release number", tweak([0, "context", "Adult", "release", "number"], "")),
    ("a release number that is a number", tweak([0, "context", "Adult", "release", "number"], 2)),
    ("metadata as an empty list", tweak([0, "metadata"], [])),
    ("metadata as a non-empty list", tweak([0, "metadata"], [1])),
    ("metadata without lastUpdated", tweak([0, "metadata"], {"lastAuthor": "x"})),
    ("outcomes as a string", tweak([0, "context", "Adult", "outcomes"], "none")),
    ("a gene entry with no diseases key", tweak([0, "context", "Adult", "genes", 0], {"gene": "SDHD"})),
    ("a release that is a string", tweak([0, "context", "Adult", "release"], "1.0.0")),
    ("a preferredMondo that is a number",
     tweak([0, "context", "Adult", "genes", 0, "diseases", 0, "preferredMondo"], 17790)),
]:
    raises(cg.ClinGenError, cg.parse_actionability, body, "Adult")
    ok(f"actionability: {label} is refused")

# The distinction those guards exist for: an absent gene list is not an empty one, and an empty
# one would be ClinGen's answer rather than a schema change.
no_key = copy.deepcopy(ac_base)
del no_key[0]["context"]["Adult"]["genes"]
empty = copy.deepcopy(ac_base)
empty[0]["context"]["Adult"]["genes"] = []
first_id = ac_base[0]["docId"]
got = [[r["genes"] for r in cg.parse_actionability(json.dumps(x).encode(), "Adult")
        if r["doc_id"] == first_id][0] for x in (no_key, empty, ac_base)]
if got[0] is not None or got[1] != [] or not got[2]:
    fail(f"absent, empty and populated gene lists came back as {got[0]!r}, {got[1]!r}, "
         f"{len(got[2]) if got[2] else got[2]}")
ok("a document with no `genes` key comes back None, one with `genes: []` comes back [] — "
   "ClinGen's own empty answer, which is not a layout change — and an explicit null is refused")

for label, body in [
    ("a blank gene symbol", gtsv.replace("\nA4GALT\t", "\n \t", 1)),
    ("a generated date in another format", gtsv.replace(gtsv.splitlines()[1], "#19 Dec 2026", 1)),
    ("an impossible generated date", gtsv.replace(gtsv.splitlines()[1], "#31 Feb,2026", 1)),
]:
    raises(cg.ClinGenError, stub, cg.dosage_list, body.encode(), "gene", "GRCh38")
    ok(f"gene curation list: {label} is refused")
raises(cg.ClinGenError, stub, cg.dosage_list,
       gtsv.encode().replace(b"A4GALT", b"A4G\xffLT", 1), "gene", "GRCh38")
ok("gene curation list: a byte that is not UTF-8 is refused")

raises(cg.ClinGenError, stub, cg.dosage_bed,
       gbed.replace("\nchr1\t1020119", "\n1\t1020119", 1).encode(), "haplo_gene", "GRCh38")
ok("haploinsufficiency BED: a chromosome name without 'chr' is refused")

for label, body in [
    ("no track line", "\n".join(cbed.splitlines()[1:])),
    ("an eight-column row", cbed.replace("\tBP1\t0\t.", "\tBP1\t0", 1)),
    ("an interval past the end of the chromosome",
     cbed.replace("chr1\t143184587\t145686998", "chr1\t143184587\t999999999", 1)),
]:
    raises(cg.ClinGenError, cg.parse_cnv_bed, body.encode(), "GRCh38")
    ok(f"recurrent CNV BED: {label} is refused")

noc = findex
for _v, _name in versions:
    noc = noc.replace(_name, "OTHER_" + _name)
raises(cg.ClinGenError, stub, cg.cnv_versions, noc.encode(), "GRCh38")
ok("FTP index: an index with no recurrent-CNV BED for the build is refused")

for fn, args in [(cg.cnv_versions, ("hg38",)), (cg.dosage_bed, ("haplo_gene", "hg38")),
                 (cg.overlapping, ("chr1:1-2", "gene", "hg38")),
                 (cg.overlapping, (None, "gene", "GRCh38"))]:
    raises(ValueError, fn, *args, cache)
ok("an unknown build on any entry point, and a region that is not a string, are ValueError")

cg._open = lambda url, accept: (urllib.error.HTTPError(url, 503, "nope", {}, None), b"", url)
try:
    e = raises(cg.ClinGenError, cg.dosage_list, "gene", "GRCh38", tempfile.mkdtemp())
finally:
    cg._open = real_open
if "503" not in str(e):
    fail(f"expected the HTTP status in the message, got: {e}")
ok("an HTTP error handed back by the transport is a failure, not an empty answer")

# ---- transport: the guards inside _open itself ----
class _Reply:
    def __init__(self, body, status=200, url=None, length=None):
        self._b = body; self.status = status; self.url = url
        self.headers = {} if length is None else {"Content-Length": str(length)}
    def read(self): return self._b
    def __enter__(self): return self
    def __exit__(self, *a): return False

def with_urlopen(fn, exc=cg.ClinGenError):
    real = cg.urllib.request.urlopen
    nap = cg.time.sleep
    cg.urllib.request.urlopen, cg.time.sleep = fn, lambda s: None
    try:
        return raises(exc, cg.curations, "validity", tempfile.mkdtemp())
    finally:
        cg.urllib.request.urlopen, cg.time.sleep = real, nap

url_v = cg.FILES["validity"]
e = with_urlopen(lambda req, timeout=0: _Reply(good, 206, url_v, len(good)))
if "206" not in str(e):
    fail(f"a 206 must reach the status guard, not pass as a 200: {e}")
ok("HTTP 206 reaches the status guard and is refused: urlopen only raises outside 2xx, so a "
   "`status != 200` check that is never tested is a guard that has never run")
e = with_urlopen(lambda req, timeout=0: _Reply(good, 200, None, len(good)))
if "which URL answered" not in str(e):
    fail(f"a reply with no effective URL must be refused: {e}")
ok("a reply that does not say which URL answered is refused rather than trusted")
def boom(req, timeout=0):
    raise OSError("connection reset by peer")
e = with_urlopen(boom)
if "OSError" not in str(e):
    fail(f"a transport error after every retry should name itself: {e}")
ok("a connection error on all four attempts is raised, not swallowed")
real_replace = cg.os.replace
def no_write(src, dst):
    raise OSError("read-only file system")
cg.os.replace = no_write
try:
    raises(OSError, cg.curations, "validity", tempfile.mkdtemp())
finally:
    cg.os.replace = real_replace
if not os.path.isdir(cache):
    fail("the cache directory went missing")
ok("a cache write that fails is re-raised and leaves no part file behind")

# The Content-Length claim in the sections above, measured rather than assumed, and the refusal
# a missing one now produces on a URL that always serves one.
lengths = {}
for url in (cg.FILES["validity"], cg.FTP + "ClinGen_gene_curation_list_GRCh38.tsv",
            cg.FTP, cg.AC.format(group="Adult")):
    hdr, body, _ = real_open(url, "*/*")
    if isinstance(hdr, urllib.error.HTTPError):
        fail(f"{url}: HTTP {hdr.code}")
    lengths[url] = hdr.get("Content-Length")
    if lengths[url] is not None and int(lengths[url]) != len(body):
        fail(f"{url}: Content-Length {lengths[url]} but {len(body)} bytes")
if lengths[cg.FILES["validity"]] is None or lengths[cg.FTP + "ClinGen_gene_curation_list_GRCh38.tsv"] is None:
    fail(f"a file that is required to serve a Content-Length did not: {lengths}")
if lengths[cg.FTP] is not None or lengths[cg.AC.format(group="Adult")] is not None:
    fail(f"the directory index or the feed now serves a Content-Length: {lengths}")
cg._open = lambda url, accept: ({}, gtsv.encode(), url)
try:
    e = raises(cg.ClinGenError, cg.dosage_list, "gene", "GRCh38", tempfile.mkdtemp())
finally:
    cg._open = real_open
if "Content-Length" not in str(e):
    fail(f"a missing Content-Length on an FTP file should be refused: {e}")
ok("the download CSVs and the FTP files serve a Content-Length and the directory index and the "
   "actionability feed do not; a file that should serve one and does not is refused")

# ---- no OMIM-derived field in anything a reader receives ----
# The control first: the OMIM identifiers and preferred titles that are in the body as served.
# A sweep for a pattern would also fire on ClinGen's own all-capitals column headers, so the
# sweep is for these exact values, and it has to find them in the served body to count.
_, now_ped, _ = real_open(cg.AC.format(group="Pediatric"), "application/json")
mim, titles = set(), set()
def harvest(node):
    if isinstance(node, list):
        for v in node:
            harvest(v)
    elif isinstance(node, dict):
        if any(k in node for k in OMIM_KEYS):
            for k in OMIM_KEYS:
                if isinstance(node.get(k), str):
                    mim.add(node[k])
            if isinstance(node.get("label"), str):
                titles.add(node["label"])
        for v in node.values():
            harvest(v)
for served_body in (now_adult, now_ped):
    harvest(json.loads(served_body))
if len(mim) < 100 or len(titles) < 100:
    fail(f"the control is too small to prove anything: {len(mim)} MIM numbers, {len(titles)} titles")
served_text = (now_adult + now_ped).decode()
if not (all(t in served_text for t in titles) and sum(1 for k in OMIM_KEYS if f'"{k}"' in served_text) == 3):
    fail("the sweep does not find the OMIM fields in the body as served; it would prove nothing")

for name in sorted(os.listdir(cache)):
    with open(os.path.join(cache, name), "rb") as f:
        emit(f"{name}: " + f.read().decode("utf-8", "replace"))
emit(cg.actionability("Adult", cache), cg.actionability("Pediatric", cache),
     cg.dosage_list("gene", "GRCh38", cache), cg.dosage_list("gene", "GRCh37", cache),
     cg.dosage_list("region", "GRCh38", cache), cg.validity("HGNC:10585", cache),
     cg.dosage("HGNC:10585", cache), cg.overlapping("chr1:145687000-147917509", "gene",
                                                    "GRCh38", cache),
     cg.recurrent_cnvs("GRCh38", None, cache), cg.listing(cache), cg.allele(ca_id="CA000713"))
blob = json.dumps(emitted, default=repr)
hits = [k for k in OMIM_KEYS if f'"{k}"' in blob or f"'{k}'" in blob]
leaked = sorted(t for t in titles if t in blob)
values = set()
for name in os.listdir(cache):
    if name.startswith("clingen_actionability_") and name.endswith(".json"):
        with open(os.path.join(cache, name), "rb") as f:
            stack = [json.load(f)]
        while stack:
            node = stack.pop()
            if isinstance(node, dict):
                stack.extend(node.values())
            elif isinstance(node, list):
                stack.extend(node)
            elif isinstance(node, str):
                values.add(node)
fus = [r for r in cg.dosage_list("gene", "GRCh38", cache)[1]
       if r["haplo_disease_id"] is not None and not r["haplo_disease_id"].startswith("MONDO:")]
if hits:
    fail(f"an OMIM-derived key reached an output: {hits}")
if leaked:
    fail(f"an OMIM preferred title reached an output: {leaked[:3]}")
if values & mim:
    fail(f"an OMIM MIM number is still a value in the cached feed: {sorted(values & mim)[:5]}")
if [r["key"] for r in fus] != ["FUS"] or fus[0]["haplo_disease_id"] != "OMIM:":
    fail(f"the one non-MONDO disease id should be FUS, reported as the bare prefix: "
         f"{[(r['key'], r['haplo_disease_id']) for r in fus]}")
ok(f"none of the {len(mim)} OMIM MIM numbers or {len(titles)} OMIM preferred titles in the two "
   f"feeds as served, and no `geneOmim`, `omim` or `disOmim` key, is in any of {len(emitted)} "
   f"collected outputs: every return value, every one of the {len(os.listdir(cache))} files in "
   f"the cache, and every refusal message raised above. FUS's OMIM disease id comes back as the "
   f"bare prefix 'OMIM:'")
print("all checks passed")
TRYIT_EOF
python3 tryit.py
```

It checks:

- **Live curation files:** CFTR–cystic fibrosis is `Definitive`, `AR`; BRCA1 has
  haploinsufficiency score 3; an uncurated gene gives an empty result; the `FILE CREATED` date
  isn't in the future; the 49 `Refuted` and 50 `No Known Disease Relationship` curations across
  91 genes, including the 56 genes that have no other curation, all come back non-empty; a
  verified cache is reused without a request, and its sidecar records the URL asked, the URL
  that answered and the `Content-Length` served.
- **Live Allele Registry:**
  - CA000713's exact accession, interval, alleles and HGVS on both builds, its links, and its
    padded VCF form;
  - genomic, transcript, normalised and repeat-shifted HGVS lookups;
  - the registry's unregistered, bad-input and not-found answers.
- **Live dosage on the genome:** the GRCh38 and GRCh37 gene lists and the GRCh38 region list, with
  the two pseudoautosomal genes that make GRCh37 longer and their coordinates on each chromosome;
  that every gene scored 0 or 40 reads as evaluated and every unscored one does not; that regions
  written `tbd` are kept with no interval; that every haploinsufficiency BED row carries the
  TSV's interval once converted, and that the two files' raw text for CHD1L shows the one-base
  difference the conversion exists for — read from the bytes, not from the two parsers;
  `cross_check()` on both builds and both axes; that the oddly-cased `Chr…` rows parse; the four
  genes and three regions over 1q21.1 BP2–BP4, with CHD1L's absolute coordinates pinned as
  literals rather than read out of the file being tested; that RBM8A is `Definitive` for validity
  and in neither gene list nor any gene BED on either build; that the interval is inclusive at
  both ends and the chromosome is matched exactly; that `overlapping()` names its build even when
  the answer is empty; and that the recurrent-CNV version comes from the directory index, with
  both builds' files parsing.
- **Live actionability:** both age groups, with retracted documents returned rather than dropped;
  SDHB's two Adult documents, one of them retracted; the documents with no gene list and no
  release number; `status.assertion` `Incomplete` on all 292; the records in document-id order;
  the per-document routes' 200-with-empty-body and 500-naming-the-id; and a live fetch of
  `/ac/Nonsense/api/summ`, which must still answer 200 with the whole Adult record set and must be
  refused when parsed as Pediatric.
- **Live transport:** which URLs serve a `Content-Length` and which do not, re-measured rather
  than assumed.
- **Stubbed failures, each of which must be refused:**
  - an SNV answered with the deletion at the same position, and `c.1068del` answered with the
    `c.1067del` record;
  - the wrong CA id, `_:CA` on a CA lookup, and a body holding only the `@id`;
  - a GRCh38 allele on a GRCh37 accession, a missing chromosome, negative coordinates, two
    coordinate blocks, a record with no GRCh38 allele, an HGVS that disagrees with its interval
    or that cannot be checked against it, a reference allele NCBI does not agree with, and an
    interval past the end of chr17;
  - a `_:CA` reply that describes a different allele, and `delA` stated against a T;
  - a malformed or null `dbSNP`, `externalRecords` as a list, `communityStandardTitle` as a
    string, a reply that is a JSON list, a non-JSON 200, a 404 on an HGVS lookup and a 400 with
    no `errorType`;
  - `ref_bases` on an empty interval, one over 10 kb, an HTTP error, a FASTA header for another
    interval, the wrong number of bases, and a base that is not ACGTN;
  - `vcf()` on a build the record has no allele on, and on a deletion at the first base;
  - in the files: HTML, a changed title or header, a short row, an unknown classification or mode
    of inheritance, a malformed MONDO id or SOP, a report URL on another host, an unbalanced
    quote, a truncated file, a repeated report, a padded field, a non-ASCII digit, a malformed or
    impossible date, a future or unparseable `FILE CREATED`, and a dosage report URL or score
    wording that is not this row's;
  - a body shorter than its `Content-Length`, a file with no `Content-Length` from a URL that
    always serves one, a 206, a reply that does not say which URL answered, a connection error on
    all four attempts, and a cache write that fails;
  - a same-size corrupted cache, which must be fetched again.
- **Stubbed FTP failures, each of which must be refused:** the other build's file, a file carrying
  both builds' lines, a changed title or header, a short row, an unknown score, a score that
  disagrees with its own description, a described row with no score, a truncated file, a repeated
  row, a non-numeric or non-ASCII NCBI Gene id, an interval past the end of or reversed on its
  chromosome, an unknown chromosome, a location that is neither coordinates nor `tbd`, a
  malformed disease id, an impossible or future date, a region id that is not `ISCA-n`, an
  unknown `itemRgb`, a recurrent-CNV score or strand column that has started to carry something,
  a track line that does not set `itemRgb`, an HTML page, a 404 page in place of the directory
  index, and a directory index holding almost nothing.
- **Stubbed build and file identity, which is where a wrong answer looks like a right one:**
  `db=hg380` in place of `db=hg38`; a track line naming two builds or none; a haploinsufficiency
  body offered as triplosensitivity, which would have returned the other axis's score for the
  same gene at the same coordinates; each build's recurrent-CNV file offered as the other; and
  the GRCh38 recurrent-CNV file with its 14 `chrx` rows removed, whose remaining 167 rows all fit
  inside GRCh37 and are refused only by the track line. Each of these asserts **which** guard
  refused it, by the text of the message, because a mutation caught by the guard next door looks
  identical to the one it was aimed at firing.
- **Stubbed complete-record omission:** one whole row dropped from the gene curation list, and one
  from the haploinsufficiency BED. Both files still parse on their own, both pass the row floor,
  and `cross_check()` names the missing gene — which is the point: nothing inside one file can
  see it.
- **A stubbed redirect:** a 302 to another host answering 200 with a body that parses, refused on
  the host that answered rather than parsed and cached under ClinGen's URL.
- **Stubbed actionability failures:** an unknown status or curation type, a `docId` that is not
  `AC-n`, a `preferredMondo` that is not seven digits or already carries its prefix or is a
  number, a release that is a string or has no date, a date in another format or impossible or in
  the future, an empty or non-string release number, `metadata` as `[]`, `[1]` or without
  `lastUpdated`, `outcomes` as a string, a gene with no symbol or no `diseases` key, an explicit
  `genes: null`, a missing or non-string title, a truncated or empty body, an object instead of a
  list, too few documents, and a repeated document.
- **Three mutations that must *not* be refused**, because the value is an answer rather than an
  absence: a dosage row flipped to score 40 or score 0 comes back evaluated with that score and
  the row count does not change; an actionability document flipped to `Retracted` comes back with
  that status rather than disappearing; and a document with `genes: []` keeps `[]`, where one
  with the key absent gives `None`.
- **The licence constraint, swept rather than asserted.** Every return value, every one of the 30
  files written to the cache, and every refusal message raised anywhere in the run is collected
  and searched for the 657 OMIM MIM numbers and 356 OMIM preferred titles that are in the two
  feeds **as served**, and for the keys `geneOmim`, `omim` and `disOmim`. The control is checked
  first: the sweep has to find all of them in the served bodies, or it proves nothing. None of
  them is in any output, and FUS's `OMIM:1` comes back as the bare prefix `OMIM:`.

Between them the checks reach **all 153 `raise` statements** in the helper, each by a value that
is present and wrong rather than removed. That count and that coverage were measured by parsing
`clingen.py` for `ast.Raise` nodes and tracing which of those lines executed during the run, not
by reading the list above. The one guard that needed a non-data mutation to reach is the
re-raise on a failed cache write, reached by making `os.replace` fail.

It also checks that two curations of one gene–disease pair with different reports are both kept,
and that one rsID with two alternate alleles matches both while `join_key()` picks the right one.

## Sources

- ClinGen terms of use: https://clinicalgenome.org/docs/terms-of-use/
- ClinGen external data attribution: https://clinicalgenome.org/tools/clingen-website-faq/attribution/
- ClinGen file downloads and APIs, including the actionability scored TSV exports:
  https://search.clinicalgenome.org/kb/downloads
- Gene–disease validity classification definitions (the wording quoted for `Refuted` and
  `No Known Disease Relationship`):
  https://www.clinicalgenome.org/docs/gene-disease-validity-classification-information/
- Gene–disease validity: https://search.clinicalgenome.org/kb/gene-validity
- Dosage sensitivity: https://search.clinicalgenome.org/kb/gene-dosage
- Dosage files and their release notes: https://ftp.clinicalgenome.org/ and
  https://ftp.clinicalgenome.org/README, with dated copies under
  https://ftp.clinicalgenome.org/archive/
- Dosage scoring documents, including the curation SOP v2:
  https://clinicalgenome.org/curation-activities/dosage-sensitivity/documents/ (the FTP `README`
  points at `dosage.clinicalgenome.org/help.shtml` instead, which redirects to a 404)
- Recurrent CNV browser: https://search.clinicalgenome.org/kb/gene-dosage/cnv
- Clinical actionability: https://actionability.clinicalgenome.org/ac/
- Allele Registry: https://reg.clinicalgenome.org (API guide:
  https://reg.clinicalgenome.org/doc/AlleleRegistry_1.01.xx_api_v1.pdf)
- NCBI assembly reports for GRCh38.p14 and GRCh37.p13 (accessions per chromosome):
  https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/001/405/
- Rehm HL et al. ClinGen — the Clinical Genome Resource. N Engl J Med 2015. PMID:26014595
- ClinGen Consortium. The Clinical Genome Resource (ClinGen) — advancing genomic knowledge
  through global curation. Genet Med 2025. doi:10.1016/j.gim.2024.101228. ClinGen's terms page
  asks for this one as well as the 2015 paper when the work is about its curation activities.
- Strande NT et al. Evaluating the clinical validity of gene-disease associations. Am J Hum
  Genet 2017. PMID:28552198
- Riggs ER et al. Technical standards for the interpretation and reporting of constitutional
  copy-number variants. Genet Med 2020. PMID:31690835
- Pawliczek P et al. ClinGen Allele Registry links information about genetic variants. Hum
  Mutat 2018. PMID:30311374
