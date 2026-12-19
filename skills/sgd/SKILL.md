---
name: sgd
description: Look up budding yeast genes in SGD, the Saccharomyces Genome Database (CC BY 4.0, no key), from sha256-pinned dated archive snapshots — SGDID, systematic name, standard name, alias and secondary id resolved together, so a name reaching two genes raises rather than picking one; phenotypes with experiment and mutant type, allele and strain; GO with evidence codes and both spellings of a negation
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, model-organisms, yeast, phenotypes, gene-ontology]
covers: [sgd, saccharomyces genome database, yeast, budding yeast, saccharomyces cerevisiae, s288c, yeastgenome, sgdid, systematic name, standard gene name, orf, yeast gene, yeast phenotype, deletion phenotype, mutant type, experiment type, allele, strain background, gene ontology, go annotation, evidence code, gaf, dubious orf, verified orf, merged feature, deleted feature, gene nomenclature, yeast genetics, model organism]
papers: [PMID:43121213, PMID:39530598, PMID:36607068]
access: [open]
datasets: [https://downloads.yeastgenome.org/curation/chromosomal_feature/archive/SGD_features.tab_20261218, https://downloads.yeastgenome.org/curation/chromosomal_feature/archive/deleted_merged_features.tab_20261218, https://downloads.yeastgenome.org/curation/literature/archive/phenotype_data.tab_20261218, https://downloads.yeastgenome.org/curation/literature/archive/gene_association.sgd.20261215.gaf.gz, https://www.yeastgenome.org/backend/locus/S000001855]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: SGD dated archive snapshots - curation build 20261218 and GO build 20261215, every byte matching a sha256 measured on 2026-12-19 / 85 single-point guard mutations, all 85 caught / Python 3.14.6 standard library / macOS 27.2.1
  executed: 7
  unverified: 0
---

# SGD — budding yeast genes, three-way names, phenotypes and GO

The *Saccharomyces* Genome Database is the reference knowledgebase for budding yeast. Its curators read
the yeast literature and record every chromosomal feature of the S288C reference genome, every mutant
phenotype with the allele, strain and condition that produced it, and every GO annotation with its
evidence code. The coverage is close to complete: in the snapshot read here, every one of the 5,783
Verified ORFs carries at least one GO annotation, and 5,659 of them carry at least one curated
phenotype. SGD publishes all of it as tab-separated files, rebuilt weekly, **and keeps a dated copy of
each weekly build**. This skill reads four of those dated copies — pinned by size and sha256 — and joins
them on SGD identifiers. The data is **CC BY 4.0**, commercial use included. No account or key.

What SGD's own files add next to the registry's neighbours:

- **`alliance-genome`** carries a harmonised subset of SGD and is the place to go for yeast–human
  orthology and Disease Ontology associations, which this skill does not cover at all. What it cannot
  carry is the shape of an SGD phenotype row — the experiment type, the mutant type, the named allele,
  the strain background, the chemical and the condition, each of which narrows the claim. For ACT1 on
  2026-12-19 the Alliance's phenotype endpoint declared 38 annotations where SGD's own file holds 114.
  Use `alliance-genome` to cross species; use this skill for what a yeast mutant did, in which strain.
- **`mgi`**, **`zfin`**, **`flybase`** and **`impc`** are the same kind of skill for mouse, zebrafish,
  fly and the mouse knockout pipeline. Those databases give a phenotype its own genotype or fish object,
  with allele ids you can join on. SGD gives it one SGDID plus a free-text allele string — 1,264 rows
  write a second allele in parentheses, as in `ats1-(kti13-1)` — so there is no genotype key here, and
  the allele column is text to read, not an identifier to join.
- **`gene-ontology`** and **`ols4`** serve the GO terms themselves. This skill gives you SGD's
  annotations to them; roll the terms up the ontology there.
- **`complex-portal`** owns macromolecular complexes. SGD's GAF carries 3,138 rows on 649 ids whose
  object type is `protein_complex` and whose symbol is a Complex Portal `CPX-` accession. Those are
  not genes, and this skill keeps the object type on every row so you can tell.
- **`biogrid`** covers physical and genetic interactions, which SGD also publishes
  (`curation/literature/interaction_data.tab.gz`) and this skill does not read.

## Terms of use

SGD states its licence on its own help site, not on `yeastgenome.org` — `https://www.yeastgenome.org/license`
is a 404, confirmed 2026-12-19. Read under "Project Funding and Location" on
`https://sites.google.com/view/yeastgenome-help/about`, 2026-12-19:

> SGD operates under the Creative Commons Attribution 4.0 International license (CC BY 4.0). SGD
> software is made available on GitHub (https://github.com/yeastgenome/) under the MIT License.

The same page names the funder, NHGRI grant U24HG001315, and says "All of the data in SGD are freely
accessible to researchers and educators worldwide."

**Checked on the download surface itself.** The archive index at `https://downloads.yeastgenome.org/`
carries, in its own page footer, `<a rel="license" href="http://creativecommons.org/licenses/by/4.0/">`
with the CC BY 4.0 badge, beside `© Stanford University`, and links the about page quoted above. That
badge is markup rather than a sentence, so the quotation is what to cite; the badge is what says the
licence applies to the files and not only to the help site. There is no `LICENSE`, `COPYING` or terms
file anywhere in the archive: a full listing of the bucket on 2026-12-19 returned 26,274 keys, of
which the only licence-shaped match was that footer link. The per-directory `README` files describe
columns and say nothing about terms.

Cite SGD (Weng et al. 2026, *Genetics*, PMID 43121213) and the snapshot dates, 20261218 and 20261215.
GO terms carry the Gene Ontology's own licence, and the `CPX-` complex names in the GAF are Complex
Portal's.

## Snapshots, not releases

SGD has no numbered data releases. Every curation file is regenerated in place on Friday night and the
previous copy is gone from its live path — **but SGD writes that previous copy into a dated archive
directory beside it**, and those dated copies do not change. This skill reads only the dated copies, so
every byte it reads can be pinned:

| what it pins | why it is the guard that matters |
|---|---|
| the exact byte count and sha256 of each file | a missing key on `downloads.yeastgenome.org` answers **HTTP 404 with a 283,985-byte `text/html` body** — the archive's own JavaScript file browser, served as the error document, with a valid `Content-Length`, `ETag` and `Last-Modified` of its own. Length and header checks pass on it. The digest does not. |
| the exact data-row count of each file | a cut transfer that ends on a line break passes a length check. The row count is pinned, not floored, because an archived file never gains rows. |
| the GAF's own `!date-generated` line | the file states which build it is, independently of the path it was fetched from. |

**Two build streams, three days apart.** The curation files were all written within ten seconds of each
other, 2026-12-18 09:11:49 to 09:11:59 UTC — a Friday. The Gene Ontology exports were written
2026-12-15 04:30:04 to 04:30:06 UTC — the Tuesday before. They are different pipelines on different
schedules, so a cross-file check that demands one timestamp refuses every real snapshot. This skill
pins each stream's date separately and reports both.

**The S3 `ETag` is only sometimes an md5.** Three of the four files are single-part uploads whose ETag
equals their md5. `phenotype_data.tab_20261218` is a five-part upload: its ETag is
`852e4a14a026edd826415883dab09106-5` and its md5 is `92dd1b92d6f689f67ce9286d0546a9cd`. A skill that
took the ETag for a checksum would refuse that file on every fetch. The pins here are sha256 computed
locally, which has no such edge.

**What this cannot catch.** A dated file that SGD silently rewrote would fail the digest and be
reported as a bad transfer rather than as a changed snapshot; the fix is to re-pin deliberately, not to
loosen the check. And the snapshot ages: to move on, see *Moving to a new snapshot*.

## The data model

SGD names one gene in five ways at once, so the three-way confusion readers hit is really a five-way
one.

| name space | example for ACT1 | how many in the 20261218 snapshot |
|---|---|---|
| primary SGDID — the only durable key | `S000001855` | 8,021, one per named feature |
| systematic name, encoding chromosome and position | `YFL039C` | 8,021 |
| standard gene name | `ACT1` | 5,592 features have one; 2,429 do not |
| alias, which SGD also uses for protein names and old symbols | `ABY1`, `END7`, `actin` | 4,926 features carry at least one |
| secondary SGDID, an id SGD has folded into a feature | `L000000025` | 3,853 features carry at least one; 4,142 are `L`-form and 241 are `S`-form |

`SGD_features.tab` has no header line. Its 16,459 data rows include 8,021 rows for named features and
the rest for subfeatures — CDS, intron, UTR, ARS consensus sequence — which repeat their parent's
SGDID and leave the name column empty. **Two of those 16,461 lines are blank**, inside the file rather
than at the end. A line-based parser that does not skip them produces two one-field rows.

Of the 6,613 ORFs, 5,783 are `Verified`, 147 `Uncharacterized` and 683 `Dubious`. The qualifier is
load-bearing below: it decides whether SGD's files carry annotations for the feature at all.

### Resolve to an SGDID, and assert the value you got

The trap is not that the name spaces exist. It is that **a string can be valid in two of them at
once and mean two different genes**, so a check that an identifier has the right *shape* passes while
the answer is the wrong gene. In the 20261218 snapshot, 588 strings reach more than one feature — 443
of them look like a symbol or an id rather than a protein name:

| what collides | how many | worked example |
|---|---|---|
| one alias on two or more features | 322 | `CUP1` is an alias of both `CUP1-1` (S000001095) and `CUP1-2` (S000001097) |
| an alias that is another gene's standard name | 112 | `SIT1` is the standard name of S000000791 (`YEL065W`) **and** an alias of S000002299 (`YDL140C`, RPO21) |
| an alias that is another feature's systematic name | 9 | `YLR154W-A` is the systematic name of the Dubious ORF S000028675 **and** an alias of S000028422, the Verified ORF `YLR154W-C` (TAR1) |

So `resolve()` searches all four name spaces at once, matches exactly and case-sensitively, and raises
`Ambiguous` naming every candidate with the space that reached it. It never returns a first match.
SGD's own API does: `locus/CUP1` returns S000001097 alone, with nothing to say that `CUP1` also names
S000001095.

**Assert the value, not the shape.** `S000002812`, `YDL140C` and `RPO21` are all well-formed, and the
first does not belong with the other two: `S000002812` is `YDR404C`/`RPB7`, while `YDL140C`/`RPO21` is
`S000002299`. Both are RNA polymerase II subunits, so the mistake reads as plausible and no shape check
touches it. Resolve the name you were given, then compare the record's `systematic` and `standard`
against the paper.

### Retired names outlive the features they named

`deleted_merged_features.tab` holds 102 records: 59 `Deleted` and 43 `Merged`. It is small and awkward.
Two records span more than one line, because the annotation note contains a newline (one of them
contains a literal `<p>`), so 105 lines carry 102 records and a parser has to accumulate until a row has
13 fields. Three fields the README calls mandatory are empty on real rows — 19 records carry no date,
19 no note — and 8 records carry several dates in the single "Date of action" field. One record,
`YCLX01W`, carries an `L`-form id in the primary-SGDID column.

What matters for a lookup is this: **45 of the 102 retired names still resolve, as an alias of a current
feature.** For the 43 merged ones the alias is on the recorded successor, which is right — but the SGDID
you get back is the successor's, not the one the paper cited. For two deleted ones there is no successor
at all and the name survives as an alias of a neighbour: `YCR070W` was deleted as S000000666 and now
resolves to S000000665, `YCR069W`/CPR4. So `resolve()` returns the current feature and attaches the
retirement record as `retired_as`, whose `sgdid` is the id that was retired. Report both.

**Never normalise a systematic name.** Strip hyphens and upper-case the 102 retired names and exactly
one collides with a current feature: `YCR097WA`, deleted as S000000693 on 2006-12-14, against the
current Dubious ORF `YCR097W-A`, S000007632. SGD's own annotation note on the deleted record says it
plainly — a new ORF with the same name was added later, and "these two ORFs (the original vs the new
YCR097W-A) are not the same". Spelled as SGD spells them the two are distinct strings, and that is the
only thing keeping them apart.

### Phenotypes belong to an allele in a strain under a condition

`phenotype_data.tab` has 203,044 rows and 14 columns, no header. A row names the feature, the SGDID,
the reference, the **experiment type**, the **mutant type**, the allele, the strain background, the
phenotype, and optionally a chemical, a condition, details and a reporter. The snapshot uses 13
experiment types (`systematic mutation set` 80,091 rows, `classical genetics` 47,555, down to
`phenotype assays` 20) and 10 mutant types (`null` 167,410, `overexpression` 11,054, `conditional`
10,568, down to `misexpression` 41).

Read a row as "yeast carrying this allele, in this strain, under this condition, showed this", never as
"the gene does this". Dropping the experiment type turns a competitive-growth screen into a curated
result; dropping the mutant type turns an overexpression phenotype into a loss-of-function one. One
`act1-2` phenotype makes the point on its own: `heat sensitivity: increased` is two rows, XJ24-24a at
36 °C from PMID 2656402 and S288C at 37 °C from PMID 6379652. One allele, one phenotype string, two
strains, two temperatures, two papers.

Empty columns are SGD's values, not parsing gaps: 16,651 rows name no allele, 93,166 no chemical,
146,785 no condition and 190,494 no reporter, while every row names a strain. 28 rows carry an SGD
reference and no PubMed id. Five rows leave the "mandatory" feature type empty — all five are
non-reference genes. And 10 of the 712 phenotype strings carry no direction at all and no colon to split
on (`viable`, `inviable`, `auxotrophy`, `petite`, `sterile`, `haploinsufficient` among them), so code
that splits every phenotype on `: ` loses them.

**An empty result is an answer.** 124 of the 5,783 Verified ORFs have no phenotype row in this
snapshot — `TAR1` (S000028422) is one. A failed fetch is not that, and nothing in this skill returns an
empty list for a failure.

### GO annotations carry an evidence code, a relation, and sometimes a refusal

`gene_association.sgd.gaf.gz` is a GAF 2.2 file — 7 header lines and 202,490 data rows of 17 columns,
44,719,838 bytes uncompressed. Its own README, last touched 2019-10-25, describes a 15-column GAF 1.0
file under a different name and calls column 4 an optional `NOT` flag. **Follow the file, not that
README.** In GAF 2.2 column 4 is a mandatory relation, and the snapshot uses twelve of them —
`enables` 63,684, `involved_in` 61,283, `is_active_in` 36,315, `located_in` 24,098, `part_of` 15,035,
`contributes_to` 1,586 and six rarer ones.

Three things to get right:

- **Negation has two spellings.** Ten rows are negated, and only six of them start with `NOT|`. The
  other four read `does_NOT_enable`. `ECM14` (S000001174) carries both. A guard written as
  `qualifier.startswith("NOT")` silently turns four refusals into assertions, and it is the rarest rows
  that matter most — a negated annotation is the one that says the obvious guess is wrong.
- **`ND` is a statement, not an annotation.** 3,386 rows carry evidence code `ND`, always against one of
  the three ontology roots, and 1,945 named features have at least one. It means SGD looked and has no
  data. `ERP2` (S000000005) has 83 rows over 10 terms, and its entire molecular function is a single
  `ND` row — a reader who counts rows sees a well-annotated gene and a reader who checks the function
  aspect sees a declared blank.
- **Rows are not annotations.** 202,490 rows collapse to 63,751 distinct gene–term–relation triples.
  Almost all of the inflation is `IBA`: 104,872 rows carry 15,835 triples, because GO Central emits one
  row per PANTHER family in the With/From column. Count triples, or say that you counted rows.

Evidence is dominated by inference: `IBA` contributes 104,872 rows and `IEA` 33,429, with `RCA` adding
7,912. The experimental codes are smaller — `IDA` 18,874, `IMP` 14,405, `HDA` 7,137, `IGI` 5,365 and
`IPI` 3,153. 21 codes in all. Every row is `taxon:559292`, and `assigned_by` is `GO_Central` on 104,872
rows against SGD's own 61,957.

**The GAF excludes every Dubious ORF.** None of the 683 has a row, and `gene_association.README` says
why — "ORFs classified as 'Dubious' are not included in this file, as there is currently no experimental
evidence that a gene product is produced in S. cerevisiae". The phenotype file does not follow that
rule: 438 of those same 683 Dubious ORFs have phenotype rows. So "no GO annotation" for a Dubious ORF is
a property of the file and says nothing about the feature, while "no phenotype row" is a real absence of
curated phenotype.

## Set up the helper

Standard library only. It downloads four files, about 47 MB, into `sgd_snapshot/` — 20 to 60 seconds on
2026-12-19.

```bash
cat > sgd.py <<'PYEOF'
"""SGD weekly snapshots: dated archive copies pinned by sha256, resolved across all four of SGD's
name spaces at once, phenotypes kept with their experiment and mutant type, GO with evidence codes."""
import fcntl, gzip, hashlib, http.client, json, os, re, tempfile, urllib.error, urllib.parse, urllib.request

from typing import NamedTuple

BASE = "https://downloads.yeastgenome.org/"
BUCKET = "https://s3-us-west-2.amazonaws.com/sgd-archive.yeastgenome.org/"
API = "https://www.yeastgenome.org/backend/"
UA = {"User-Agent": "heurekaskills-sgd/1.0"}
DEST = "sgd_snapshot"
ATTEMPTS = 3
# name: (path under BASE, bytes, sha256, fields per row, data rows). The dated archive copies never
# change, so rows and bytes are exact, not floors. Measured 2026-12-19.
FILES = {
    "features": ("curation/chromosomal_feature/archive/SGD_features.tab_20261218", 3390077,
                 "48a331e540851d86575365f8c9612d842a90f9750329a4c1010a4b28a13a2e1b", 16, 16459),
    "deleted": ("curation/chromosomal_feature/archive/deleted_merged_features.tab_20261218", 50549,
                "df979ff33732eb90220ef93c7ec38f817578dffbd31ebe3eb7978c98dd3f35b2", 13, 102),
    "phenotypes": ("curation/literature/archive/phenotype_data.tab_20261218", 39864631,
                   "3711fab7b3975b05aac9edd7b5f9c948bebc3b67c3a8126892edb88acafc41a3", 14, 203044),
    "go": ("curation/literature/archive/gene_association.sgd.20261215.gaf.gz", 4038236,
           "f1c6cc2ef98760a23c0389eb024d584b0d08bd9f73e75a894dab5012d516efc3", 17, 202490),
}
BUILDS = {"curation": "20261218", "go": "20261215"}   # two separate build streams; see the page
SGDID = re.compile(r"S[0-9]{9}")
SECONDARY = re.compile(r"[LS][0-9]{9}")   # 4,142 L-form and 241 S-form in the 20261218 build
GO = re.compile(r"GO:[0-9]{7}")
EVIDENCE = re.compile(r"[A-Z]{2,4}")
TAXON = re.compile(r"taxon:[0-9]+")
DIGITS = re.compile(r"[0-9]{1,15}")                   # ASCII only: \d would match Arabic-Indic digits


class SGDError(Exception):
    """A download, format or consistency failure. Never means 'no annotations'."""


class Unresolved(SGDError):
    """No current SGD feature carries this name or id, and SGD's own records do not redirect it."""


class Retired(SGDError):
    """A feature SGD deleted or merged. Carries the record, including the successor of a merge."""

    def __init__(self, message, record):
        super().__init__(message)
        self.record = record


class Ambiguous(SGDError):
    """A query that SGD's own tables tie to more than one current feature."""

    def __init__(self, query, candidates):
        super().__init__(f"{query!r} reaches {len(candidates)} current features: "
                         + "; ".join(f"{k} as {', '.join(v)}" for k, v in sorted(candidates.items())))
        self.candidates = candidates


class _Short(SGDError):
    """A transfer that ended early or arrived with the wrong bytes; retried whole."""


def _text(name, raw):
    """A file's bytes as lines, refusing anything that is not the plain text SGD serves."""
    if name == "go":
        try:
            raw = gzip.decompress(raw)
        except (OSError, EOFError) as e:
            raise SGDError(f"{name}: not a complete gzip file: {e}") from e
    if raw.startswith(b"\xef\xbb\xbf") or raw.lstrip()[:1] == b"<":
        raise SGDError(f"{name}: starts with a BOM or HTML, not an SGD file")
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise SGDError(f"{name}: not UTF-8: {e}") from e
    if not text.endswith("\n"):
        raise SGDError(f"{name}: the last line is cut off")
    return text.split("\n")[:-1]


def _row_ok(name, f):
    """Every field SGD actually fills on every row. Fields its README calls mandatory but leaves
    empty on real rows (phenotype feature type, empty on 5 rows of the 20261218 build) are not checked."""
    if name == "features":
        return bool(SGDID.fullmatch(f[0])) and f[1] != "" and all(
            SECONDARY.fullmatch(x) for x in f[7].split("|") if x)
    if name == "deleted":
        # one record of the 20261218 build, YCLX01W, carries an L-form id in the primary-SGDID column
        return (bool(SECONDARY.fullmatch(f[6])) and f[0] != "" and f[1].count("|") == 1
                and f[1].split("|")[1] in ("Deleted", "Merged")
                and (f[8] != "" and bool(SGDID.fullmatch(f[9])) if f[1].endswith("Merged")
                     else f[8] == "" and f[9] == ""))
    if name == "phenotypes":
        return (bool(SGDID.fullmatch(f[3])) and f[0] != "" and f[5] != "" and f[6] != "" and f[9] != ""
                and any(p.startswith("SGD_REF:") for p in f[4].split("|")))
    return (f[0] == "SGD" and bool(SGDID.fullmatch(f[1])) and f[2] != "" and f[3] != ""
            and bool(GO.fullmatch(f[4])) and f[5] != "" and bool(EVIDENCE.fullmatch(f[6]))
            and f[8] in ("P", "C", "F") and f[11] != "" and bool(TAXON.fullmatch(f[12].split("|")[0])))


def parse(name, raw):
    """Every data row of a file's bytes, or SGDError. Checks every row, not a sample."""
    _, _, _, ncols, nrows = FILES[name]
    lines, rows = _text(name, raw), []
    if name == "go":
        head = [l for l in lines if l.startswith("!")]
        if f"!gaf-version: 2.2" not in head:
            raise SGDError("go: not a GAF 2.2 file; its header is " + repr(head[:2]))
        if f"!date-generated: {BUILDS['go']}" not in head:
            raise SGDError(f"go: generated on {[h for h in head if 'date-generated' in h]}, "
                           f"not the pinned {BUILDS['go']}")
        lines = [l for l in lines if not l.startswith("!")]
    buf = None
    for i, line in enumerate(lines, 1):
        if name == "features" and line == "":
            continue                                   # two blank lines sit inside the 20261218 build
        if name == "deleted":                          # an annotation note can hold a newline
            buf = line if buf is None else buf + "\n" + line
            if buf.count("\t") + 1 < ncols:
                continue
            line, buf = buf, None
        f = line.split("\t")
        if len(f) != ncols or not _row_ok(name, f):
            raise SGDError(f"{name}: row {i} is malformed: {line[:140]!r}")
        rows.append(f)
    if buf is not None:
        raise SGDError(f"{name}: the file ends inside a record: {buf[:140]!r}")
    if len(rows) != nrows:
        raise SGDError(f"{name}: {len(rows)} rows, not the {nrows} this pinned snapshot has")
    return rows


def _sidecar(path):
    try:
        with open(path + ".json") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def _cached(name, dest):
    """Bytes of the cached copy if they hash to the pin, else None. The pin is the only test."""
    path, _, sha, _, _ = FILES[name]
    meta = _sidecar(os.path.join(dest, os.path.basename(path)))
    if not isinstance(meta, dict) or not isinstance(meta.get("file"), str):
        return None
    try:
        with open(os.path.join(dest, os.path.basename(meta["file"])), "rb") as f:
            raw = f.read()
    except OSError:
        return None
    return raw if hashlib.sha256(raw).hexdigest() == sha else None


def _download(name):
    """One complete transfer of a pinned file: 200, declared length, same host, pinned sha256."""
    path, size, sha, _, _ = FILES[name]
    url = BASE + path
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=600) as r:
        length = r.headers.get("Content-Length")
        if r.status != 200:                            # urlopen raises outside 2xx; 203/206 reach here
            raise SGDError(f"{url}: HTTP {r.status}, not 200")
        if not (length is not None and DIGITS.fullmatch(length)):
            raise SGDError(f"{url}: Content-Length {length!r} is not an ASCII byte count")
        if urllib.parse.urlsplit(r.url).netloc != urllib.parse.urlsplit(BASE).netloc:
            raise SGDError(f"{url}: redirected to {r.url}, off {BASE}")
        chunks, got, cap = [], 0, int(length) + (1 << 20)
        while got <= cap:                              # read to EOF, bounded, never stopping at a header
            block = r.read(1 << 20)
            if not block:
                break
            chunks.append(block)
            got += len(block)
        raw = b"".join(chunks)
    if len(raw) != int(length):
        raise _Short(f"{url}: {len(raw)} bytes received, Content-Length {length}")
    if len(raw) != size:
        raise _Short(f"{url}: {len(raw)} bytes, not the pinned {size}")
    digest = hashlib.sha256(raw).hexdigest()
    if digest != sha:                                  # the guard an HTML error page cannot pass
        raise _Short(f"{url}: sha256 {digest}, not the pinned {sha}")
    return raw


def fetch(name, dest=DEST, refresh=False):
    """Local path of a copy whose sha256 equals the pin. A cached copy is used only while it hashes
    to the pin; new bytes are written under a content-addressed name and the sidecar swapped in one
    os.replace, so an interrupted refresh leaves the previous good pair in place."""
    path, _, sha, _, _ = FILES[name]
    side = os.path.join(dest, os.path.basename(path))
    os.makedirs(dest, exist_ok=True)
    if not refresh and _cached(name, dest) is not None:
        return os.path.join(dest, os.path.basename(_sidecar(side)["file"]))
    for attempt in range(1, ATTEMPTS + 1):             # a bad transfer is retried whole, never resumed
        try:
            raw = _download(name)
            break
        except (_Short, urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt == ATTEMPTS:
                if isinstance(e, SGDError):
                    raise
                raise SGDError(f"{BASE + path}: {e}") from e
    rows = parse(name, raw)                            # the whole file must parse before it is kept
    meta = {"url": BASE + path, "file": f"{sha[:16]}-{os.path.basename(path)}", "bytes": len(raw),
            "sha256": sha, "rows": len(rows)}
    tmps = []
    try:
        fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
        tmps.append(tmp)
        with os.fdopen(fd, "wb") as out:
            out.write(raw)
        os.replace(tmp, os.path.join(dest, meta["file"]))
        fd, tmp = tempfile.mkstemp(dir=dest, suffix=".json.part")
        tmps.append(tmp)
        with os.fdopen(fd, "w") as out:
            json.dump(meta, out, indent=1)
        os.replace(tmp, side + ".json")                # the single step that switches to the new copy
    finally:
        for t in tmps:
            if os.path.exists(t):
                os.remove(t)
    return os.path.join(dest, meta["file"])


class Snapshot(NamedTuple):
    """One pinned snapshot, read once. Every lookup takes a Snapshot and never rereads the cache."""
    curation_build: str
    go_build: str
    sha256: dict
    features: dict          # primary SGDID -> record
    names: dict             # query string -> {SGDID: [name space, ...]}
    retired: dict           # systematic name -> deleted/merged record
    phenotypes: tuple
    go: tuple


def _index(loaded):
    """Tables from the four parsed files, with the cross-file checks SGD's own data can pass."""
    features, names = {}, {}
    def add(key, sgdid, space):
        if key:
            names.setdefault(key, {}).setdefault(sgdid, []).append(space)
    for f in loaded["features"]:
        if not f[3]:
            continue                                   # a subfeature row: CDS, intron, ARS, UTR
        if f[0] in features:
            raise SGDError(f"features: {f[0]} carries two named features, {features[f[0]]['systematic']} "
                           f"and {f[3]}")
        features[f[0]] = {"sgdid": f[0], "feature_type": f[1], "qualifier": f[2], "systematic": f[3],
                          "standard": f[4], "aliases": [a for a in f[5].split("|") if a],
                          "secondary_sgdids": [s for s in f[7].split("|") if s],
                          "chromosome": f[8], "start": f[9], "end": f[10], "strand": f[11],
                          "description": f[15]}
        add(f[0], f[0], "primary SGDID")
        add(f[3], f[0], "systematic name")
        add(f[4], f[0], "standard name")
        for a in features[f[0]]["aliases"]:
            add(a, f[0], "alias")
        for s in features[f[0]]["secondary_sgdids"]:
            add(s, f[0], "secondary SGDID")
    retired = {}
    for f in loaded["deleted"]:
        if f[0] in retired:
            raise SGDError(f"deleted: {f[0]} is listed twice")
        if f[6] in features:
            raise SGDError(f"deleted: {f[0]} carries id {f[6]}, which is a current primary SGDID")
        if f[1].endswith("Merged"):
            if f[9] not in features:
                raise SGDError(f"deleted: {f[0]} was merged into {f[9]}, which is not a current feature")
            if features[f[9]]["systematic"] != f[8]:
                raise SGDError(f"deleted: {f[0]} names successor {f[8]} ({f[9]}), but SGD_features calls "
                               f"{f[9]} {features[f[9]]['systematic']}: the files disagree")
            # 43 of 43 merged names of the 20261218 build survive as an alias of their successor and of
            # nothing else. A merged name aliased to any other feature would send a reader to a gene
            # SGD did not merge it into.
            holders = set(names.get(f[0], {}))
            if holders - {f[9]}:
                raise SGDError(f"deleted: {f[0]} was merged into {f[9]} but is a name of "
                               f"{', '.join(sorted(holders - {f[9]}))}: the files disagree")
        retired[f[0]] = {"systematic": f[0], "action": f[1].split("|")[1], "sgdid": f[6],
                         "successor_systematic": f[8], "successor_sgdid": f[9], "description": f[10],
                         "note": f[11], "date": f[12]}
    for f in loaded["phenotypes"]:
        if f[3] in features and f[0] != features[f[3]]["systematic"]:
            raise SGDError(f"phenotypes: row for {f[3]} names feature {f[0]}, but SGD_features calls it "
                           f"{features[f[3]]['systematic']}: the files disagree")
    for f in loaded["go"]:
        if f[1] in features and f[11] == "protein_complex":
            raise SGDError(f"go: {f[1]} is typed protein_complex and is also a named feature")
    return Snapshot(BUILDS["curation"], BUILDS["go"],
                    {n: FILES[n][2] for n in FILES}, features, names, retired,
                    tuple(map(tuple, loaded["phenotypes"])), tuple(map(tuple, loaded["go"])))


def load(dest=DEST, refresh=False):
    """Fetch the four pinned files and index them as one Snapshot, under a lock on the cache directory
    so no concurrent refresh can swap a file between the hash check and the read."""
    os.makedirs(dest, exist_ok=True)
    with open(os.path.join(dest, ".lock"), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        loaded = {}
        for n in FILES:
            fetch(n, dest, refresh)
            raw = _cached(n, dest)
            if raw is None:
                raise SGDError(f"{n}: the cached file no longer hashes to its pin")
            loaded[n] = parse(n, raw)
        return _index(loaded)


def resolve(s, query):
    """The one current feature SGD's own tables tie to an exact string, searching all four name spaces
    at once: primary SGDID, systematic name, standard gene name, alias, secondary SGDID.

    Matching is exact and case-sensitive, because the files hold exact strings and SGD reuses a
    standard gene name as another gene's alias. A query reaching two features raises Ambiguous and
    names every candidate with the space that reached it -- never a first match.

    A systematic name SGD has deleted or merged raises Retired, carrying the successor of a merge. 45
    of the 102 retired names of the 20261218 build also survive as an alias of a current feature, so
    they resolve instead; `retired_as` then carries the retirement record, whose `sgdid` is the id the
    paper meant and is not the id returned."""
    if not isinstance(query, str) or query == "":
        raise ValueError(f"not a query string: {query!r}")
    hit, gone = s.names.get(query), s.retired.get(query)
    if hit is None:
        if gone is not None:
            where = (f"merged into {gone['successor_systematic']} ({gone['successor_sgdid']})"
                     if gone["action"] == "Merged" else "deleted with no successor recorded")
            raise Retired(f"{query} ({gone['sgdid']}) was {where} on "
                          f"{gone['date'] if gone['date'] != '' else 'a date SGD leaves empty'}; SGD may "
                          "since have given a feature a name differing from this one only in "
                          "punctuation", gone)
        raise Unresolved(f"{query!r}: no current SGD feature carries this id or name "
                         f"(matching is exact and case-sensitive) in the {s.curation_build} build")
    if len(hit) > 1:
        raise Ambiguous(query, hit)
    sgdid, spaces = next(iter(hit.items()))
    r = s.features[sgdid]
    return dict(r, aliases=tuple(r["aliases"]), secondary_sgdids=tuple(r["secondary_sgdids"]),
                requested=query, matched_as=tuple(spaces), retired_as=gone)


def phenotypes(s, sgdid):
    """Every curated phenotype row for one SGDID, each kept with the experiment type and mutant type
    that qualify it. An empty list is SGD's answer, not a failure: 124 Verified ORFs of the 20261218
    build have no phenotype row at all."""
    if not isinstance(sgdid, str) or not SGDID.fullmatch(sgdid):
        raise ValueError(f"not an SGDID: {sgdid!r}")
    if sgdid not in s.features and not any(r[3] == sgdid for r in s.phenotypes):
        raise Unresolved(f"{sgdid}: not a named feature of SGD_features and not an SGDID any phenotype "
                         "row carries; resolve a name with resolve() first")
    out = []
    for f in s.phenotypes:
        if f[3] != sgdid:
            continue
        refs = f[4].split("|")
        out.append({"sgdid": f[3], "feature": f[0], "standard": f[2],
                    "experiment_type": f[5], "mutant_type": f[6], "allele": f[7], "strain": f[8],
                    "phenotype": f[9], "chemical": f[10], "condition": f[11], "details": f[12],
                    "reporter": f[13],
                    "sgd_ref": next(p[8:] for p in refs if p.startswith("SGD_REF:")),
                    "pmid": next((p[5:] for p in refs if p.startswith("PMID:")), ""),
                    "in_feature_table": sgdid in s.features})
    return out


def go(s, sgdid):
    """Every GAF row for one SGDID, with its evidence code, GAF 2.2 qualifier and aspect. `negated`
    covers both spellings SGD uses -- `NOT|<relation>` and `does_NOT_<relation>`. The GAF carries no
    row at all for a Dubious ORF; that is an exclusion, not an absence of knowledge."""
    if not isinstance(sgdid, str) or not SGDID.fullmatch(sgdid):
        raise ValueError(f"not an SGDID: {sgdid!r}")
    if sgdid not in s.features and not any(r[1] == sgdid for r in s.go):
        raise Unresolved(f"{sgdid}: not a named feature of SGD_features and not an SGDID any GAF row "
                         "carries; resolve a name with resolve() first")
    aspects = {"P": "biological process", "C": "cellular component", "F": "molecular function"}
    out = []
    for f in s.go:
        if f[1] != sgdid:
            continue
        out.append({"sgdid": f[1], "symbol": f[2], "qualifier": f[3],
                    "negated": f[3].startswith("NOT|") or "_NOT_" in f[3],
                    "go_id": f[4], "reference": f[5], "evidence": f[6], "with_from": f[7],
                    "aspect": aspects[f[8]], "object_type": f[11], "assigned_by": f[14],
                    "date": f[13], "no_data": f[6] == "ND"})
    return out


def api(path, attempts=ATTEMPTS):
    """One JSON document from SGD's /backend/ surface, or SGDError. 404 means SGD has no such locus
    and is raised as Unresolved; a 5xx is the server failing and is retried, then raised -- never
    returned as an empty answer. An empty list under HTTP 200 is SGD's answer and is returned."""
    url = API + path
    for attempt in range(1, attempts + 1):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                body = r.read()
                if r.status != 200:
                    raise SGDError(f"{url}: HTTP {r.status}, not 200")
                if urllib.parse.urlsplit(r.url).netloc != urllib.parse.urlsplit(API).netloc:
                    raise SGDError(f"{url}: redirected to {r.url}, off {API}")
                try:
                    return json.loads(body)
                except ValueError as e:
                    raise SGDError(f"{url}: HTTP 200 with a body that is not JSON: {body[:120]!r}") from e
        except urllib.error.HTTPError as e:
            code, detail = e.code, e.read()[:120]
            if code == 404:
                raise Unresolved(f"{url}: HTTP 404, SGD has no such locus (body {detail!r})") from e
            if attempt == attempts:
                raise SGDError(f"{url}: HTTP {code} on {attempts} attempts (body {detail!r}); "
                               "the server failed, which is not an empty answer") from e
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt == attempts:
                raise SGDError(f"{url}: {type(e).__name__}: {e} on {attempts} attempts") from e


def archive_keys(prefix, suffix):
    """Every key under a bucket prefix ending in suffix, following every continuation token.

    One unpaginated page caps at 1000 keys and ends on a complete <Contents> element, so the newest
    key on page one is not the newest key: for gene_association.sgd. that page's last .gz is from
    2015. IsTruncated is the only tell, and this follows it."""
    out, token = [], None
    while True:
        q = {"list-type": "2", "prefix": prefix, "max-keys": "1000"}
        if token is not None:
            q["continuation-token"] = token
        url = BUCKET + "?" + urllib.parse.urlencode(q)
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
            if r.status != 200:
                raise SGDError(f"{url}: HTTP {r.status}, not 200")
            body = r.read().decode("utf-8")
        if "<ListBucketResult" not in body:
            raise SGDError(f"{url}: not an S3 listing: {body[:160]!r}")
        out += [k for k in re.findall(r"<Key>([^<]*)</Key>", body) if k.endswith(suffix)]
        m = re.search(r"<IsTruncated>(true|false)</IsTruncated>", body)
        if m is None:
            raise SGDError(f"{url}: the listing does not say whether it is truncated")
        if m.group(1) == "false":
            return sorted(out)
        token = re.search(r"<NextContinuationToken>([^<]*)</NextContinuationToken>", body)
        if token is None:
            raise SGDError(f"{url}: truncated with no continuation token")
        token = token.group(1)
PYEOF
```

## Get the files

```python
import json, os
import sgd

s = sgd.load()                                       # fetches, verifies and indexes one snapshot
print("curation build", s.curation_build, "| GO build", s.go_build)
for name in sgd.FILES:
    meta = json.load(open(os.path.join(sgd.DEST, os.path.basename(sgd.FILES[name][0]) + ".json")))
    print(f"{name:11} {meta['bytes']:>9} bytes {meta['rows']:>7} rows  {meta['sha256'][:16]}  {meta['file']}")
```

Output, 2026-12-19:

```text
curation build 20261218 | GO build 20261215
features      3390077 bytes   16459 rows  48a331e540851d86  48a331e540851d86-SGD_features.tab_20261218
deleted         50549 bytes     102 rows  df979ff33732eb90  df979ff33732eb90-deleted_merged_features.tab_20261218
phenotypes   39864631 bytes  203044 rows  3711fab7b3975b05  3711fab7b3975b05-phenotype_data.tab_20261218
go            4038236 bytes  202490 rows  f1c6cc2ef98760a2  f1c6cc2ef98760a2-gene_association.sgd.20261215.gaf.gz
```

The local file names begin with the first 16 hex digits of each file's pinned sha256. A cached copy is
reused only while its bytes still hash to the pin, so the bytes that were checked are the bytes that get
parsed. `load(refresh=True)` fetches all four again. Keep the two build dates and the digests with
anything you publish — they are the whole record of which snapshot you read.

## Resolve a name or an id

```python
import sgd

s = sgd.load()
for q in ["ACT1", "YFL039C", "S000001855", "L000000025", "S000002812", "SIT1", "YLR154W-A",
          "YAR044W", "YCR070W", "YCR097WA", "YCR097W-A", "act1"]:
    try:
        r = sgd.resolve(s, q)
        old = "" if r["retired_as"] is None else (
            f"  [SGD {r['retired_as']['action'].lower()} {r['retired_as']['sgdid']}]")
        print(f"{q:12} -> {r['sgdid']} {r['systematic']:11} {r['standard']:7} {r['qualifier']:14}"
              f" via {', '.join(r['matched_as'])}{old}")
    except sgd.Ambiguous as e:
        print(f"{q:12} -> Ambiguous: {e}")
    except (sgd.Retired, sgd.Unresolved) as e:
        print(f"{q:12} -> {type(e).__name__}: {e}")
```

Output, 20261218 snapshot:

```text
ACT1         -> S000001855 YFL039C     ACT1    Verified       via standard name
YFL039C      -> S000001855 YFL039C     ACT1    Verified       via systematic name
S000001855   -> S000001855 YFL039C     ACT1    Verified       via primary SGDID
L000000025   -> S000001855 YFL039C     ACT1    Verified       via secondary SGDID
S000002812   -> S000002812 YDR404C     RPB7    Verified       via primary SGDID
SIT1         -> Ambiguous: 'SIT1' reaches 2 current features: S000000791 as standard name; S000002299 as alias
YLR154W-A    -> Ambiguous: 'YLR154W-A' reaches 2 current features: S000028422 as alias; S000028675 as systematic name
YAR044W      -> S000000081 YAR042W     SWH1    Verified       via alias  [SGD merged S000000082]
YCR070W      -> S000000665 YCR069W     CPR4    Verified       via alias  [SGD deleted S000000666]
YCR097WA     -> Retired: YCR097WA (S000000693) was deleted with no successor recorded on 2006-12-14; SGD may since have given a feature a name differing from this one only in punctuation
YCR097W-A    -> S000007632 YCR097W-A           Dubious        via systematic name
act1         -> Unresolved: 'act1': no current SGD feature carries this id or name (matching is exact and case-sensitive) in the 20261218 build
```

Three things to carry forward from that output. `S000002812` is `RPB7`, not the `RPO21` the shape of the
query might suggest. `YAR044W` and `YCR070W` resolve to a *different* SGDID from the one in the paper
that used the name, and only `retired_as` says so. And `act1` fails here while SGD's own API answers it —
`sgd.api("locus/act1")` returns S000001855, because the API folds case and the files do not. Choose
between `Ambiguous` candidates from the paper's context — the chromosome, the allele named, the
co-reported genes — never by taking the first.

## Phenotypes of a gene

```python
from collections import Counter
import sgd

s = sgd.load()
g = sgd.resolve(s, "ACT1")
rows = sgd.phenotypes(s, g["sgdid"])
print(f"{g['standard']} {g['systematic']} {g['sgdid']}: {len(rows)} phenotype rows, "
      f"{len({r['allele'] for r in rows})} distinct alleles, "
      f"{len({r['sgd_ref'] for r in rows})} references")
print("experiment types:", dict(Counter(r["experiment_type"] for r in rows).most_common(3)))
print("mutant types:    ", dict(Counter(r["mutant_type"] for r in rows).most_common(3)))
for r in rows:
    if r["allele"] == "act1-2" and r["phenotype"] == "heat sensitivity: increased":
        print(f"  {r['phenotype']:28} {r['mutant_type']:12} {r['experiment_type']:20} "
              f"{r['allele']:8} {r['strain']:10} {r['condition']:28} PMID {r['pmid']}")
print("TAR1 (S000028422):", sgd.phenotypes(s, "S000028422"), "<- SGD has none, and says so")
```

Output, 20261218 snapshot:

```text
ACT1 YFL039C S000001855: 114 phenotype rows, 38 distinct alleles, 41 references
experiment types: {'classical genetics': 70, 'systematic mutation set': 18, 'heterozygous diploid, systematic mutation set': 15}
mutant types:     {'conditional': 46, 'reduction of function': 32, 'null': 20}
  heat sensitivity: increased  conditional  classical genetics   act1-2   XJ24-24a   elevated temperature (36°C)  PMID 2656402
  heat sensitivity: increased  conditional  classical genetics   act1-2   S288C      elevated temperature (37°C)  PMID 6379652
TAR1 (S000028422): [] <- SGD has none, and says so
```

The 38 distinct alleles include the empty string, which 11 of the 114 rows carry: SGD recorded a
phenotype without naming an allele. Count rows as rows, not as experiments — one paper usually
contributes several, and the same allele reappears under several conditions.

## GO annotations of a gene

```python
from collections import Counter
import sgd

s = sgd.load()
for sgdid in ["S000001855", "S000001174", "S000000005", "S000028675"]:
    g = s.features[sgdid]
    rows = sgd.go(s, sgdid)
    triples = {(r["go_id"], r["qualifier"]) for r in rows}
    label = f"{g['standard'] if g['standard'] else g['systematic']} ({g['qualifier']})"
    print(f"{label:22} {len(rows):>3} rows -> {len(triples):>2} term-relation pairs, "
          f"{sum(1 for r in rows if r['negated'])} negated, {sum(1 for r in rows if r['no_data'])} ND")
    for r in rows:
        if r["negated"] or (r["no_data"] and r["aspect"] == "molecular function"):
            print(f"    {r['go_id']} {r['qualifier']:20} {r['evidence']:4} {r['aspect']}")
```

Output, 20261215 GO build:

```text
ACT1 (Verified)         77 rows -> 21 term-relation pairs, 0 negated, 0 ND
ECM14 (Verified)        21 rows ->  8 term-relation pairs, 4 negated, 0 ND
    GO:0006508 NOT|involved_in      IBA  biological process
    GO:0006508 NOT|involved_in      IBA  biological process
    GO:0004181 does_NOT_enable      IBA  molecular function
    GO:0004181 does_NOT_enable      IBA  molecular function
ERP2 (Verified)         83 rows -> 12 term-relation pairs, 0 negated, 1 ND
    GO:0003674 enables              ND   molecular function
YLR154W-A (Dubious)      0 rows ->  0 term-relation pairs, 0 negated, 0 ND
```

ECM14's four negated rows are two annotations seen twice, once per PANTHER family in the With/From
column, and they use a different spelling in each aspect — `NOT|involved_in` for the process and
`does_NOT_enable` for the function. ERP2's molecular function is the `ND` row and nothing else. And
`YLR154W-A` returns an empty list because it is Dubious and the GAF excludes Dubious ORFs — ask the API
for that one.

## Where the API and the files disagree

`https://www.yeastgenome.org/backend/` is what the SGD website itself calls. It is not a published,
versioned API, it is not documented, and it may move; the files are the stable surface and the citable
one. Three measured facts about it, 2026-12-19:

- **404 and empty are different, and the API keeps them apart.** An unknown locus answers HTTP 404 with
  the four-byte body `null` under `Content-Type: text/html`. A known locus with nothing to report answers
  HTTP 200 with `[]` — `locus/S000028422/phenotype_details` does exactly that. `api()` raises
  `Unresolved` on the 404 and returns the empty list, and never confuses the two.
- **It intermittently fails.** Three requests answered HTTP 500 with
  `Internal Server Error ... (generated by waitress)` — `locus/S000001855`, `locus/act1` and `locus/TAR1`
  — and each of the three returned 200 when the identical URL was retried, while 30 consecutive requests
  to `locus/S000002299` all returned 200. The day's total request count was not recorded, so there is no
  failure rate here; what is established is that a 500 happens and does not reproduce. So `api()` retries
  a 5xx three times and then raises, and never reports one as an absence.
- **The GAF and the API disagree on Dubious ORFs, by design.** Over twelve genes chosen to span the
  awkward cases, the API's `phenotype_details` count equalled the file's row count for all twelve, and
  its `go_details` count equalled the GAF's for eleven. The twelfth was the Dubious ORF S000028675 — 3 GO
  annotations in the API, 0 in the GAF. Across 20 randomly drawn Dubious ORFs, all 20 had at least one GO
  annotation in the API and none had a GAF row; 11 of the 20 carried only `ND`, and 9 carried a real code
  (`IEA` or `HMP`).

**Which to trust.** For anything you will publish, the files — they are dated, digest-pinned and
re-readable, so a reviewer can fetch the same bytes. Use the API for a Dubious ORF's GO annotations,
because the GAF has none, and as a live cross-check when a file-derived count looks wrong. If the two
disagree for a Verified ORF, that is drift worth reporting, not a result.

## Moving to a new snapshot

```python
import sgd

for prefix, suffix in [("curation/chromosomal_feature/archive/SGD_features.tab_", ""),
                       ("curation/literature/archive/phenotype_data.tab_", ""),
                       ("curation/literature/archive/gene_association.sgd.", ".gaf.gz")]:
    keys = sgd.archive_keys(prefix, suffix)
    print(f"{len(keys):>4} archived  newest {keys[-1].rsplit('/', 1)[1]}")
```

Output, 2026-12-19:

```text
 129 archived  newest SGD_features.tab_20261218
 102 archived  newest phenotype_data.tab_20261218
 280 archived  newest gene_association.sgd.20261215.gaf.gz
```

The GAF needs the `.gaf.gz` suffix filter and the others do not, because the same prefix also holds
1,103 older files archived under plain `.gz`, the newest of them from 2015.

Then download the newer file, compute its sha256 and row count, and edit `FILES` and `BUILDS`. Two
things about that listing are worth knowing before you trust it. It is the S3 REST listing of SGD's own
bucket, on `s3-us-west-2.amazonaws.com` rather than on `downloads.yeastgenome.org`, because the website
endpoint serves only objects — the helper uses it for discovery and never for data. And **one page caps
at 1,000 keys and ends on a complete `<Contents>` element**: under the `gene_association.sgd.` prefix
there are 1,383 keys, and the newest on page one is `gene_association.sgd.20151101.gz`, a GAF 1.0 file
from 2015. `IsTruncated` is the only thing that says so, and `archive_keys()` follows it to the end.

## Joining to other skills

Join on the primary SGDID, bare as SGD writes it. `alliance-genome` keys yeast genes as `SGD:` CURIEs,
so prefix it there. `complex-portal` owns the `CPX-` accessions the GAF carries in its symbol column for
complex objects. `uniprot` accessions appear in the GAF's last column (`UniProtKB:P60010` for ACT1), and
`ncbi-gene` records cross-reference SGD. Look GO terms up in `gene-ontology` or `ols4` to roll them up
the ontology. Never join on a gene symbol: resolve it first, and keep the rows that come back `Ambiguous`
or `Retired` with their reason rather than dropping them.

## Not covered

SGD publishes much more in the same archive, none of which this skill reads or validates — physical and
genetic interactions (`interaction_data.tab.gz`, covered by `biogrid`), regulation, biochemical pathways,
protein properties and domains, post-translational modifications, the GFF3 and FASTA of each genome
release under `sequence/S288C_reference/genome_releases/`, the pan-genome strain assemblies, and the
`yeastHumanDisease.tab` mapping. Orthology and disease associations are `alliance-genome`'s. Genome
coordinates differ between releases, so pin a release before using any of the sequence tree; this
snapshot's features file is built on **R64-5-1**, which its README states.

## Try it

Self-contained: it makes its own directory, writes the helper, downloads the four pinned files (about
47 MB), checks values that an archived snapshot fixes exactly, calls the live API and the live bucket
listing, then feeds every guard a stubbed bad reply, file or row so a broken guard fails here.

Because the snapshot is a dated archive copy rather than a live file, the counts are **invariants of
this snapshot**, not floors: 8,021 named features, 203,044 phenotype rows, 202,490 GAF rows, 588
ambiguous strings. A mismatch means the file changed under its pin, which would be news. Separately
version-stamped and expected to drift are the three live checks — the API's answers, the 280 archived
GAF files, and the 129 archived features files.

```bash
COLD=$(mktemp -d) || exit 1; cd "$COLD" || exit 1
cat > sgd.py <<'PYEOF'
"""SGD weekly snapshots: dated archive copies pinned by sha256, resolved across all four of SGD's
name spaces at once, phenotypes kept with their experiment and mutant type, GO with evidence codes."""
import fcntl, gzip, hashlib, http.client, json, os, re, tempfile, urllib.error, urllib.parse, urllib.request

from typing import NamedTuple

BASE = "https://downloads.yeastgenome.org/"
BUCKET = "https://s3-us-west-2.amazonaws.com/sgd-archive.yeastgenome.org/"
API = "https://www.yeastgenome.org/backend/"
UA = {"User-Agent": "heurekaskills-sgd/1.0"}
DEST = "sgd_snapshot"
ATTEMPTS = 3
# name: (path under BASE, bytes, sha256, fields per row, data rows). The dated archive copies never
# change, so rows and bytes are exact, not floors. Measured 2026-12-19.
FILES = {
    "features": ("curation/chromosomal_feature/archive/SGD_features.tab_20261218", 3390077,
                 "48a331e540851d86575365f8c9612d842a90f9750329a4c1010a4b28a13a2e1b", 16, 16459),
    "deleted": ("curation/chromosomal_feature/archive/deleted_merged_features.tab_20261218", 50549,
                "df979ff33732eb90220ef93c7ec38f817578dffbd31ebe3eb7978c98dd3f35b2", 13, 102),
    "phenotypes": ("curation/literature/archive/phenotype_data.tab_20261218", 39864631,
                   "3711fab7b3975b05aac9edd7b5f9c948bebc3b67c3a8126892edb88acafc41a3", 14, 203044),
    "go": ("curation/literature/archive/gene_association.sgd.20261215.gaf.gz", 4038236,
           "f1c6cc2ef98760a23c0389eb024d584b0d08bd9f73e75a894dab5012d516efc3", 17, 202490),
}
BUILDS = {"curation": "20261218", "go": "20261215"}   # two separate build streams; see the page
SGDID = re.compile(r"S[0-9]{9}")
SECONDARY = re.compile(r"[LS][0-9]{9}")   # 4,142 L-form and 241 S-form in the 20261218 build
GO = re.compile(r"GO:[0-9]{7}")
EVIDENCE = re.compile(r"[A-Z]{2,4}")
TAXON = re.compile(r"taxon:[0-9]+")
DIGITS = re.compile(r"[0-9]{1,15}")                   # ASCII only: \d would match Arabic-Indic digits


class SGDError(Exception):
    """A download, format or consistency failure. Never means 'no annotations'."""


class Unresolved(SGDError):
    """No current SGD feature carries this name or id, and SGD's own records do not redirect it."""


class Retired(SGDError):
    """A feature SGD deleted or merged. Carries the record, including the successor of a merge."""

    def __init__(self, message, record):
        super().__init__(message)
        self.record = record


class Ambiguous(SGDError):
    """A query that SGD's own tables tie to more than one current feature."""

    def __init__(self, query, candidates):
        super().__init__(f"{query!r} reaches {len(candidates)} current features: "
                         + "; ".join(f"{k} as {', '.join(v)}" for k, v in sorted(candidates.items())))
        self.candidates = candidates


class _Short(SGDError):
    """A transfer that ended early or arrived with the wrong bytes; retried whole."""


def _text(name, raw):
    """A file's bytes as lines, refusing anything that is not the plain text SGD serves."""
    if name == "go":
        try:
            raw = gzip.decompress(raw)
        except (OSError, EOFError) as e:
            raise SGDError(f"{name}: not a complete gzip file: {e}") from e
    if raw.startswith(b"\xef\xbb\xbf") or raw.lstrip()[:1] == b"<":
        raise SGDError(f"{name}: starts with a BOM or HTML, not an SGD file")
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise SGDError(f"{name}: not UTF-8: {e}") from e
    if not text.endswith("\n"):
        raise SGDError(f"{name}: the last line is cut off")
    return text.split("\n")[:-1]


def _row_ok(name, f):
    """Every field SGD actually fills on every row. Fields its README calls mandatory but leaves
    empty on real rows (phenotype feature type, empty on 5 rows of the 20261218 build) are not checked."""
    if name == "features":
        return bool(SGDID.fullmatch(f[0])) and f[1] != "" and all(
            SECONDARY.fullmatch(x) for x in f[7].split("|") if x)
    if name == "deleted":
        # one record of the 20261218 build, YCLX01W, carries an L-form id in the primary-SGDID column
        return (bool(SECONDARY.fullmatch(f[6])) and f[0] != "" and f[1].count("|") == 1
                and f[1].split("|")[1] in ("Deleted", "Merged")
                and (f[8] != "" and bool(SGDID.fullmatch(f[9])) if f[1].endswith("Merged")
                     else f[8] == "" and f[9] == ""))
    if name == "phenotypes":
        return (bool(SGDID.fullmatch(f[3])) and f[0] != "" and f[5] != "" and f[6] != "" and f[9] != ""
                and any(p.startswith("SGD_REF:") for p in f[4].split("|")))
    return (f[0] == "SGD" and bool(SGDID.fullmatch(f[1])) and f[2] != "" and f[3] != ""
            and bool(GO.fullmatch(f[4])) and f[5] != "" and bool(EVIDENCE.fullmatch(f[6]))
            and f[8] in ("P", "C", "F") and f[11] != "" and bool(TAXON.fullmatch(f[12].split("|")[0])))


def parse(name, raw):
    """Every data row of a file's bytes, or SGDError. Checks every row, not a sample."""
    _, _, _, ncols, nrows = FILES[name]
    lines, rows = _text(name, raw), []
    if name == "go":
        head = [l for l in lines if l.startswith("!")]
        if f"!gaf-version: 2.2" not in head:
            raise SGDError("go: not a GAF 2.2 file; its header is " + repr(head[:2]))
        if f"!date-generated: {BUILDS['go']}" not in head:
            raise SGDError(f"go: generated on {[h for h in head if 'date-generated' in h]}, "
                           f"not the pinned {BUILDS['go']}")
        lines = [l for l in lines if not l.startswith("!")]
    buf = None
    for i, line in enumerate(lines, 1):
        if name == "features" and line == "":
            continue                                   # two blank lines sit inside the 20261218 build
        if name == "deleted":                          # an annotation note can hold a newline
            buf = line if buf is None else buf + "\n" + line
            if buf.count("\t") + 1 < ncols:
                continue
            line, buf = buf, None
        f = line.split("\t")
        if len(f) != ncols or not _row_ok(name, f):
            raise SGDError(f"{name}: row {i} is malformed: {line[:140]!r}")
        rows.append(f)
    if buf is not None:
        raise SGDError(f"{name}: the file ends inside a record: {buf[:140]!r}")
    if len(rows) != nrows:
        raise SGDError(f"{name}: {len(rows)} rows, not the {nrows} this pinned snapshot has")
    return rows


def _sidecar(path):
    try:
        with open(path + ".json") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def _cached(name, dest):
    """Bytes of the cached copy if they hash to the pin, else None. The pin is the only test."""
    path, _, sha, _, _ = FILES[name]
    meta = _sidecar(os.path.join(dest, os.path.basename(path)))
    if not isinstance(meta, dict) or not isinstance(meta.get("file"), str):
        return None
    try:
        with open(os.path.join(dest, os.path.basename(meta["file"])), "rb") as f:
            raw = f.read()
    except OSError:
        return None
    return raw if hashlib.sha256(raw).hexdigest() == sha else None


def _download(name):
    """One complete transfer of a pinned file: 200, declared length, same host, pinned sha256."""
    path, size, sha, _, _ = FILES[name]
    url = BASE + path
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=600) as r:
        length = r.headers.get("Content-Length")
        if r.status != 200:                            # urlopen raises outside 2xx; 203/206 reach here
            raise SGDError(f"{url}: HTTP {r.status}, not 200")
        if not (length is not None and DIGITS.fullmatch(length)):
            raise SGDError(f"{url}: Content-Length {length!r} is not an ASCII byte count")
        if urllib.parse.urlsplit(r.url).netloc != urllib.parse.urlsplit(BASE).netloc:
            raise SGDError(f"{url}: redirected to {r.url}, off {BASE}")
        chunks, got, cap = [], 0, int(length) + (1 << 20)
        while got <= cap:                              # read to EOF, bounded, never stopping at a header
            block = r.read(1 << 20)
            if not block:
                break
            chunks.append(block)
            got += len(block)
        raw = b"".join(chunks)
    if len(raw) != int(length):
        raise _Short(f"{url}: {len(raw)} bytes received, Content-Length {length}")
    if len(raw) != size:
        raise _Short(f"{url}: {len(raw)} bytes, not the pinned {size}")
    digest = hashlib.sha256(raw).hexdigest()
    if digest != sha:                                  # the guard an HTML error page cannot pass
        raise _Short(f"{url}: sha256 {digest}, not the pinned {sha}")
    return raw


def fetch(name, dest=DEST, refresh=False):
    """Local path of a copy whose sha256 equals the pin. A cached copy is used only while it hashes
    to the pin; new bytes are written under a content-addressed name and the sidecar swapped in one
    os.replace, so an interrupted refresh leaves the previous good pair in place."""
    path, _, sha, _, _ = FILES[name]
    side = os.path.join(dest, os.path.basename(path))
    os.makedirs(dest, exist_ok=True)
    if not refresh and _cached(name, dest) is not None:
        return os.path.join(dest, os.path.basename(_sidecar(side)["file"]))
    for attempt in range(1, ATTEMPTS + 1):             # a bad transfer is retried whole, never resumed
        try:
            raw = _download(name)
            break
        except (_Short, urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt == ATTEMPTS:
                if isinstance(e, SGDError):
                    raise
                raise SGDError(f"{BASE + path}: {e}") from e
    rows = parse(name, raw)                            # the whole file must parse before it is kept
    meta = {"url": BASE + path, "file": f"{sha[:16]}-{os.path.basename(path)}", "bytes": len(raw),
            "sha256": sha, "rows": len(rows)}
    tmps = []
    try:
        fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
        tmps.append(tmp)
        with os.fdopen(fd, "wb") as out:
            out.write(raw)
        os.replace(tmp, os.path.join(dest, meta["file"]))
        fd, tmp = tempfile.mkstemp(dir=dest, suffix=".json.part")
        tmps.append(tmp)
        with os.fdopen(fd, "w") as out:
            json.dump(meta, out, indent=1)
        os.replace(tmp, side + ".json")                # the single step that switches to the new copy
    finally:
        for t in tmps:
            if os.path.exists(t):
                os.remove(t)
    return os.path.join(dest, meta["file"])


class Snapshot(NamedTuple):
    """One pinned snapshot, read once. Every lookup takes a Snapshot and never rereads the cache."""
    curation_build: str
    go_build: str
    sha256: dict
    features: dict          # primary SGDID -> record
    names: dict             # query string -> {SGDID: [name space, ...]}
    retired: dict           # systematic name -> deleted/merged record
    phenotypes: tuple
    go: tuple


def _index(loaded):
    """Tables from the four parsed files, with the cross-file checks SGD's own data can pass."""
    features, names = {}, {}
    def add(key, sgdid, space):
        if key:
            names.setdefault(key, {}).setdefault(sgdid, []).append(space)
    for f in loaded["features"]:
        if not f[3]:
            continue                                   # a subfeature row: CDS, intron, ARS, UTR
        if f[0] in features:
            raise SGDError(f"features: {f[0]} carries two named features, {features[f[0]]['systematic']} "
                           f"and {f[3]}")
        features[f[0]] = {"sgdid": f[0], "feature_type": f[1], "qualifier": f[2], "systematic": f[3],
                          "standard": f[4], "aliases": [a for a in f[5].split("|") if a],
                          "secondary_sgdids": [s for s in f[7].split("|") if s],
                          "chromosome": f[8], "start": f[9], "end": f[10], "strand": f[11],
                          "description": f[15]}
        add(f[0], f[0], "primary SGDID")
        add(f[3], f[0], "systematic name")
        add(f[4], f[0], "standard name")
        for a in features[f[0]]["aliases"]:
            add(a, f[0], "alias")
        for s in features[f[0]]["secondary_sgdids"]:
            add(s, f[0], "secondary SGDID")
    retired = {}
    for f in loaded["deleted"]:
        if f[0] in retired:
            raise SGDError(f"deleted: {f[0]} is listed twice")
        if f[6] in features:
            raise SGDError(f"deleted: {f[0]} carries id {f[6]}, which is a current primary SGDID")
        if f[1].endswith("Merged"):
            if f[9] not in features:
                raise SGDError(f"deleted: {f[0]} was merged into {f[9]}, which is not a current feature")
            if features[f[9]]["systematic"] != f[8]:
                raise SGDError(f"deleted: {f[0]} names successor {f[8]} ({f[9]}), but SGD_features calls "
                               f"{f[9]} {features[f[9]]['systematic']}: the files disagree")
            # 43 of 43 merged names of the 20261218 build survive as an alias of their successor and of
            # nothing else. A merged name aliased to any other feature would send a reader to a gene
            # SGD did not merge it into.
            holders = set(names.get(f[0], {}))
            if holders - {f[9]}:
                raise SGDError(f"deleted: {f[0]} was merged into {f[9]} but is a name of "
                               f"{', '.join(sorted(holders - {f[9]}))}: the files disagree")
        retired[f[0]] = {"systematic": f[0], "action": f[1].split("|")[1], "sgdid": f[6],
                         "successor_systematic": f[8], "successor_sgdid": f[9], "description": f[10],
                         "note": f[11], "date": f[12]}
    for f in loaded["phenotypes"]:
        if f[3] in features and f[0] != features[f[3]]["systematic"]:
            raise SGDError(f"phenotypes: row for {f[3]} names feature {f[0]}, but SGD_features calls it "
                           f"{features[f[3]]['systematic']}: the files disagree")
    for f in loaded["go"]:
        if f[1] in features and f[11] == "protein_complex":
            raise SGDError(f"go: {f[1]} is typed protein_complex and is also a named feature")
    return Snapshot(BUILDS["curation"], BUILDS["go"],
                    {n: FILES[n][2] for n in FILES}, features, names, retired,
                    tuple(map(tuple, loaded["phenotypes"])), tuple(map(tuple, loaded["go"])))


def load(dest=DEST, refresh=False):
    """Fetch the four pinned files and index them as one Snapshot, under a lock on the cache directory
    so no concurrent refresh can swap a file between the hash check and the read."""
    os.makedirs(dest, exist_ok=True)
    with open(os.path.join(dest, ".lock"), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        loaded = {}
        for n in FILES:
            fetch(n, dest, refresh)
            raw = _cached(n, dest)
            if raw is None:
                raise SGDError(f"{n}: the cached file no longer hashes to its pin")
            loaded[n] = parse(n, raw)
        return _index(loaded)


def resolve(s, query):
    """The one current feature SGD's own tables tie to an exact string, searching all four name spaces
    at once: primary SGDID, systematic name, standard gene name, alias, secondary SGDID.

    Matching is exact and case-sensitive, because the files hold exact strings and SGD reuses a
    standard gene name as another gene's alias. A query reaching two features raises Ambiguous and
    names every candidate with the space that reached it -- never a first match.

    A systematic name SGD has deleted or merged raises Retired, carrying the successor of a merge. 45
    of the 102 retired names of the 20261218 build also survive as an alias of a current feature, so
    they resolve instead; `retired_as` then carries the retirement record, whose `sgdid` is the id the
    paper meant and is not the id returned."""
    if not isinstance(query, str) or query == "":
        raise ValueError(f"not a query string: {query!r}")
    hit, gone = s.names.get(query), s.retired.get(query)
    if hit is None:
        if gone is not None:
            where = (f"merged into {gone['successor_systematic']} ({gone['successor_sgdid']})"
                     if gone["action"] == "Merged" else "deleted with no successor recorded")
            raise Retired(f"{query} ({gone['sgdid']}) was {where} on "
                          f"{gone['date'] if gone['date'] != '' else 'a date SGD leaves empty'}; SGD may "
                          "since have given a feature a name differing from this one only in "
                          "punctuation", gone)
        raise Unresolved(f"{query!r}: no current SGD feature carries this id or name "
                         f"(matching is exact and case-sensitive) in the {s.curation_build} build")
    if len(hit) > 1:
        raise Ambiguous(query, hit)
    sgdid, spaces = next(iter(hit.items()))
    r = s.features[sgdid]
    return dict(r, aliases=tuple(r["aliases"]), secondary_sgdids=tuple(r["secondary_sgdids"]),
                requested=query, matched_as=tuple(spaces), retired_as=gone)


def phenotypes(s, sgdid):
    """Every curated phenotype row for one SGDID, each kept with the experiment type and mutant type
    that qualify it. An empty list is SGD's answer, not a failure: 124 Verified ORFs of the 20261218
    build have no phenotype row at all."""
    if not isinstance(sgdid, str) or not SGDID.fullmatch(sgdid):
        raise ValueError(f"not an SGDID: {sgdid!r}")
    if sgdid not in s.features and not any(r[3] == sgdid for r in s.phenotypes):
        raise Unresolved(f"{sgdid}: not a named feature of SGD_features and not an SGDID any phenotype "
                         "row carries; resolve a name with resolve() first")
    out = []
    for f in s.phenotypes:
        if f[3] != sgdid:
            continue
        refs = f[4].split("|")
        out.append({"sgdid": f[3], "feature": f[0], "standard": f[2],
                    "experiment_type": f[5], "mutant_type": f[6], "allele": f[7], "strain": f[8],
                    "phenotype": f[9], "chemical": f[10], "condition": f[11], "details": f[12],
                    "reporter": f[13],
                    "sgd_ref": next(p[8:] for p in refs if p.startswith("SGD_REF:")),
                    "pmid": next((p[5:] for p in refs if p.startswith("PMID:")), ""),
                    "in_feature_table": sgdid in s.features})
    return out


def go(s, sgdid):
    """Every GAF row for one SGDID, with its evidence code, GAF 2.2 qualifier and aspect. `negated`
    covers both spellings SGD uses -- `NOT|<relation>` and `does_NOT_<relation>`. The GAF carries no
    row at all for a Dubious ORF; that is an exclusion, not an absence of knowledge."""
    if not isinstance(sgdid, str) or not SGDID.fullmatch(sgdid):
        raise ValueError(f"not an SGDID: {sgdid!r}")
    if sgdid not in s.features and not any(r[1] == sgdid for r in s.go):
        raise Unresolved(f"{sgdid}: not a named feature of SGD_features and not an SGDID any GAF row "
                         "carries; resolve a name with resolve() first")
    aspects = {"P": "biological process", "C": "cellular component", "F": "molecular function"}
    out = []
    for f in s.go:
        if f[1] != sgdid:
            continue
        out.append({"sgdid": f[1], "symbol": f[2], "qualifier": f[3],
                    "negated": f[3].startswith("NOT|") or "_NOT_" in f[3],
                    "go_id": f[4], "reference": f[5], "evidence": f[6], "with_from": f[7],
                    "aspect": aspects[f[8]], "object_type": f[11], "assigned_by": f[14],
                    "date": f[13], "no_data": f[6] == "ND"})
    return out


def api(path, attempts=ATTEMPTS):
    """One JSON document from SGD's /backend/ surface, or SGDError. 404 means SGD has no such locus
    and is raised as Unresolved; a 5xx is the server failing and is retried, then raised -- never
    returned as an empty answer. An empty list under HTTP 200 is SGD's answer and is returned."""
    url = API + path
    for attempt in range(1, attempts + 1):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                body = r.read()
                if r.status != 200:
                    raise SGDError(f"{url}: HTTP {r.status}, not 200")
                if urllib.parse.urlsplit(r.url).netloc != urllib.parse.urlsplit(API).netloc:
                    raise SGDError(f"{url}: redirected to {r.url}, off {API}")
                try:
                    return json.loads(body)
                except ValueError as e:
                    raise SGDError(f"{url}: HTTP 200 with a body that is not JSON: {body[:120]!r}") from e
        except urllib.error.HTTPError as e:
            code, detail = e.code, e.read()[:120]
            if code == 404:
                raise Unresolved(f"{url}: HTTP 404, SGD has no such locus (body {detail!r})") from e
            if attempt == attempts:
                raise SGDError(f"{url}: HTTP {code} on {attempts} attempts (body {detail!r}); "
                               "the server failed, which is not an empty answer") from e
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt == attempts:
                raise SGDError(f"{url}: {type(e).__name__}: {e} on {attempts} attempts") from e


def archive_keys(prefix, suffix):
    """Every key under a bucket prefix ending in suffix, following every continuation token.

    One unpaginated page caps at 1000 keys and ends on a complete <Contents> element, so the newest
    key on page one is not the newest key: for gene_association.sgd. that page's last .gz is from
    2015. IsTruncated is the only tell, and this follows it."""
    out, token = [], None
    while True:
        q = {"list-type": "2", "prefix": prefix, "max-keys": "1000"}
        if token is not None:
            q["continuation-token"] = token
        url = BUCKET + "?" + urllib.parse.urlencode(q)
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
            if r.status != 200:
                raise SGDError(f"{url}: HTTP {r.status}, not 200")
            body = r.read().decode("utf-8")
        if "<ListBucketResult" not in body:
            raise SGDError(f"{url}: not an S3 listing: {body[:160]!r}")
        out += [k for k in re.findall(r"<Key>([^<]*)</Key>", body) if k.endswith(suffix)]
        m = re.search(r"<IsTruncated>(true|false)</IsTruncated>", body)
        if m is None:
            raise SGDError(f"{url}: the listing does not say whether it is truncated")
        if m.group(1) == "false":
            return sorted(out)
        token = re.search(r"<NextContinuationToken>([^<]*)</NextContinuationToken>", body)
        if token is None:
            raise SGDError(f"{url}: truncated with no continuation token")
        token = token.group(1)
PYEOF
cat > tryit.py <<'PYEOF'
import gzip, hashlib, io, json, os, sys, tempfile, urllib.error, urllib.request
sys.path.insert(0, os.getcwd())
import sgd

def ok(cond, what):
    if not cond:
        sys.exit(f"FAIL: {what}")
    print("ok  ", what)

def raises(kind, fn, what, text=""):
    try:
        fn()
    except kind as e:
        if text not in str(e):
            sys.exit(f"FAIL: {what}: {type(e).__name__} without {text!r}: {e}")
        print("ok  ", what, "->", type(e).__name__)
        return e
    except Exception as e:
        sys.exit(f"FAIL: {what}: raised {type(e).__name__}: {e}")
    sys.exit(f"FAIL: {what}: did not raise {kind.__name__}")

# --- live: the pinned snapshot. Archive copies never change, so these are exact, not floors. ---
s = sgd.load()
ok((s.curation_build, s.go_build) == ("20261218", "20261215"),
   "the snapshot is the 20261218 curation build and the 20261215 GO build")
ok(len(s.features) == 8021 and len(s.retired) == 102 and len(s.phenotypes) == 203044
   and len(s.go) == 202490,
   "8,021 named features, 102 retired, 203,044 phenotype rows, 202,490 GAF rows")
ok(len(s.names) == 33554, "33,554 distinct strings reach a feature across SGD's four name spaces")

# the three-way mapping, asserted on values
act = sgd.resolve(s, "ACT1")
ok((act["sgdid"], act["systematic"], act["standard"], act["matched_as"])
   == ("S000001855", "YFL039C", "ACT1", ("standard name",)), "ACT1 is YFL039C, S000001855")
for q, space in [("YFL039C", "systematic name"), ("S000001855", "primary SGDID"),
                 ("L000000025", "secondary SGDID"), ("ABY1", "alias")]:
    r = sgd.resolve(s, q)
    ok((r["sgdid"], r["matched_as"]) == ("S000001855", (space,)),
       f"{q} reaches S000001855 as a {space}")
raises(sgd.Unresolved, lambda: sgd.resolve(s, "act1"), "a lower-case gene name", "case-sensitive")
raises(sgd.Unresolved, lambda: sgd.resolve(s, "YFL039c"), "a lower-case systematic name", "case-sensitive")
rpb7 = sgd.resolve(s, "S000002812")
ok((rpb7["systematic"], rpb7["standard"]) == ("YDR404C", "RPB7"),
   "S000002812 is YDR404C/RPB7 -- not YDL140C/RPO21, which is S000002299")
ok(sgd.resolve(s, "YDL140C")["sgdid"] == "S000002299" and sgd.resolve(s, "RPO21")["sgdid"] == "S000002299",
   "YDL140C and RPO21 both reach S000002299")

# ambiguity, with every candidate named
e = raises(sgd.Ambiguous, lambda: sgd.resolve(s, "SIT1"),
           "a standard gene name that is another gene's alias")
ok(e.candidates == {"S000000791": ["standard name"], "S000002299": ["alias"]},
   "SIT1 is the standard name of S000000791 and an alias of S000002299")
e = raises(sgd.Ambiguous, lambda: sgd.resolve(s, "YLR154W-A"),
           "a systematic name that is another feature's alias")
ok(e.candidates == {"S000028422": ["alias"], "S000028675": ["systematic name"]},
   "YLR154W-A is the systematic name of S000028675 and an alias of S000028422 (TAR1)")
e = raises(sgd.Ambiguous, lambda: sgd.resolve(s, "CUP1"), "an alias two features share")
ok(e.candidates == {"S000001095": ["alias"], "S000001097": ["alias"]},
   "CUP1 is an alias of both CUP1-1 and CUP1-2")
amb = {q: v for q, v in s.names.items() if len(v) > 1}
ok(len(amb) == 588, "588 strings of the snapshot reach more than one feature")
ok(sum(1 for v in amb.values() if any("standard name" in sp for sp in v.values())) == 112
   and sum(1 for v in amb.values() if any("systematic name" in sp for sp in v.values())) == 9,
   "112 of them collide with a standard name and 9 with a systematic name")

# retired names: the id in the paper is not the id you get back
y44 = sgd.resolve(s, "YAR044W")
ok((y44["sgdid"], y44["matched_as"]) == ("S000000081", ("alias",))
   and y44["retired_as"]["action"] == "Merged" and y44["retired_as"]["sgdid"] == "S000000082",
   "YAR044W resolves to S000000081 and carries its own retired id S000000082")
y70 = sgd.resolve(s, "YCR070W")
ok((y70["sgdid"], y70["systematic"]) == ("S000000665", "YCR069W")
   and y70["retired_as"]["action"] == "Deleted" and y70["retired_as"]["sgdid"] == "S000000666"
   and y70["retired_as"]["successor_sgdid"] == "",
   "YCR070W was deleted, has no successor, and still resolves as an alias of YCR069W")
ok(sum(1 for k in s.retired if k in s.names) == 45,
   "45 of the 102 retired names still resolve through a current feature's alias")
e = raises(sgd.Retired, lambda: sgd.resolve(s, "YCR097WA"), "a deleted name with no alias", "S000000693")
ok(e.record["action"] == "Deleted" and sgd.resolve(s, "YCR097W-A")["sgdid"] == "S000007632",
   "deleted YCR097WA is S000000693; current YCR097W-A is S000007632, a different feature")
ok(len({k.replace("-", "") for k in s.retired} & {f["systematic"].replace("-", "") for f in s.features.values()})
   == 1, "stripping hyphens makes exactly one retired name collide with a current one")
ok(isinstance(act["aliases"], tuple) and isinstance(act["secondary_sgdids"], tuple)
   and act["aliases"] == ("ABY1", "actin", "END7")
   and act["aliases"] is not s.features["S000001855"]["aliases"],
   "a record carries its name lists as tuples of its own, so a caller cannot edit the Snapshot")
raises(ValueError, lambda: sgd.resolve(s, ""), "an empty query")
raises(ValueError, lambda: sgd.resolve(s, None), "a query that is not a string")

# phenotypes: experiment type and mutant type kept, empty is an answer
ph = sgd.phenotypes(s, "S000001855")
ok(len(ph) == 114, "ACT1 has 114 phenotype rows")
hit = sorted((r["strain"], r["condition"], r["pmid"], r["mutant_type"], r["experiment_type"])
             for r in ph if r["allele"] == "act1-2" and r["phenotype"] == "heat sensitivity: increased")
ok(hit == [("S288C", "elevated temperature (37°C)", "6379652", "conditional", "classical genetics"),
           ("XJ24-24a", "elevated temperature (36°C)", "2656402", "conditional", "classical genetics")],
   "one act1-2 phenotype is two rows: S288C at 37C and XJ24-24a at 36C, from two papers")
ok(sgd.phenotypes(s, "S000028422") == [], "TAR1 has no phenotype row at all: an empty list, not a failure")
ok(sum(1 for r in ph if r["allele"] == "") == 11,
   "11 of ACT1's 114 rows name no allele -- SGD's value, not a parsing gap")
ok(all(r["in_feature_table"] for r in ph), "every ACT1 row is flagged as present in the feature table")
endo = [r for r in ph if r["allele"] == "act1-1" and r["phenotype"] == "endocytosis: decreased"]
ok(len(endo) == 1 and (endo[0]["reporter"], endo[0]["chemical"], endo[0]["condition"],
                       endo[0]["sgd_ref"], endo[0]["pmid"])
   == ("\u03b1-factor", "", "", "S000044275", "8335001")
   and endo[0]["details"].startswith("uptake partially defective"),
   "the act1-1 endocytosis row carries a reporter and details, a reference pair, and no chemical")
cfw = sorted((r["chemical"], r["condition"], r["strain"], r["mutant_type"], r["details"])
             for r in ph if r["allele"] == "act1-119" and r["chemical"] != "")
ok(cfw == [("Calcofluor White (1mg/ml)", "permissive temperature (24\u00b0C)", "XJ24-24a",
            "conditional", ""),
           ("sulfometuron methyl (1\u03bcg/mL)", "elevated temperature (34\u00b0C)", "S288C",
            "reduction of function", "")],
   "act1-119 is conditional in one strain and reduction of function in another, against two chemicals")
ok(len({r[5] for r in s.phenotypes}) == 13 and len({r[6] for r in s.phenotypes}) == 10,
   "the snapshot uses 13 experiment types and 10 mutant types")
ok(sum(1 for r in s.phenotypes if r[1] == "") == 5,
   "5 rows leave the feature type empty, which phenotype_data.README calls mandatory")
ok(sum(1 for r in s.phenotypes if not any(p.startswith("PMID:") for p in r[4].split("|"))) == 28,
   "28 rows carry an SGD_REF and no PMID")
ok(len({r[3] for r in s.phenotypes} - set(s.features)) == 10,
   "10 SGDIDs with phenotypes are absent from SGD_features: 2-micron and non-reference genes")
bio1 = sgd.phenotypes(s, "S000125018")
ok(len(bio1) == 1 and bio1[0]["in_feature_table"] is False,
   "BIO1 has a phenotype row and is flagged as absent from the feature table, not dropped")
raises(ValueError, lambda: sgd.phenotypes(s, "YFL039C"), "a systematic name where an SGDID is required")
raises(sgd.Unresolved, lambda: sgd.phenotypes(s, "S000999999"), "an SGDID in no table", "resolve a name")
raises(ValueError, lambda: sgd.go(s, "ACT1"), "a standard name where a GO lookup needs an SGDID")
raises(sgd.Unresolved, lambda: sgd.go(s, "S000999999"), "a GO lookup on an SGDID in no table", "resolve a name")

# GO: evidence codes, both negation spellings, the Dubious exclusion
go = sgd.go(s, "S000001855")
ok(len(go) == 77 and len({x["go_id"] for x in go}) == 21, "ACT1 has 77 GAF rows over 21 distinct GO terms")
ok(sorted({x["aspect"] for x in go}) == ["biological process", "cellular component", "molecular function"],
   "all three aspects are spelled out")
atp = [x for x in go if x["go_id"] == "GO:0016887"]
ok(len(atp) == 1 and (atp[0]["aspect"], atp[0]["evidence"], atp[0]["qualifier"], atp[0]["reference"],
                      atp[0]["assigned_by"], atp[0]["object_type"], atp[0]["date"],
                      atp[0]["negated"], atp[0]["no_data"])
   == ("molecular function", "IDA", "enables", "PMID:8245125", "SGD", "protein", "20200520", False, False),
   "ACT1 enables ATP hydrolysis activity by IDA from PMID 8245125, assigned by SGD on 2020-05-20")
ok(len(s.go) == 202490 and len({(r[1], r[4], r[3]) for r in s.go}) == 63751,
   "202,490 GAF rows carry 63,751 distinct gene-term-qualifier triples: rows are not annotations")
iba = [r for r in s.go if r[6] == "IBA"]
ok(len(iba) == 104872 and len({(r[1], r[4], r[3]) for r in iba}) == 15835,
   "104,872 IBA rows carry 15,835 triples -- one row per PANTHER family in the With/From column")
erp2 = sgd.go(s, "S000000005")
ok(len(erp2) == 83 and len({x["go_id"] for x in erp2}) == 10
   and [(x["go_id"], x["evidence"], x["no_data"]) for x in erp2 if x["aspect"] == "molecular function"]
   == [("GO:0003674", "ND", True)]
   and sum(1 for x in erp2 if x["no_data"]) == 1 and sum(1 for x in erp2 if x["evidence"] == "IEA") == 2,
   "ERP2 has 83 rows over 10 terms, and its whole molecular function is one ND row")
ok(len({r[1] for r in s.go if r[6] == "ND"} & set(s.features)) == 1945,
   "1,945 named features carry at least one ND row")
neg = [x for x in s.go if x[3].startswith("NOT|") or "_NOT_" in x[3]]
ok(len(neg) == 10 and sum(1 for x in neg if x[3].startswith("NOT|")) == 6,
   "10 negated annotations: 6 spelled NOT|<relation> and 4 spelled does_NOT_<relation>")
ecm14 = [x for x in sgd.go(s, "S000001174") if x["negated"]]
ok(len(ecm14) == 4 and {x["qualifier"] for x in ecm14} == {"NOT|involved_in", "does_NOT_enable"},
   "ECM14 carries both spellings, and both are flagged negated")
ok(sum(1 for x in s.go if x[6] == "ND") == 3386,
   "3,386 GAF rows carry ND -- SGD stating it has no data, not a function")
dub = [f["sgdid"] for f in s.features.values()
       if f["feature_type"] == "ORF" and f["qualifier"] == "Dubious"]
goids, phids = {r[1] for r in s.go}, {r[3] for r in s.phenotypes}
ok(len(dub) == 683 and not any(d in goids for d in dub) and sum(1 for d in dub if d in phids) == 438,
   "none of the 683 Dubious ORFs has a GAF row, while 438 of them have phenotype rows")
ok(sgd.go(s, "S000028675") == [], "the Dubious ORF YLR154W-A has no GAF row")
ok(sum(1 for r in s.go if r[11] == "protein_complex") == 3138
   and len({r[1] for r in s.go if r[11] == "protein_complex"}) == 649,
   "3,138 GAF rows on 649 ids are protein complexes, not genes")
tar1 = sgd.go(s, "S000028422")
ok(len(tar1) == 5 and all(x["object_type"] == "protein" for x in tar1),
   "TAR1 has 5 GAF rows and no phenotype rows: the two files answer differently and both are answers")

# --- live: the API, where a 404 and an empty list are different facts ---
ok(sgd.api("locus/S000028422/phenotype_details") == [],
   "the API answers HTTP 200 with [] for a locus that has no phenotype")
raises(sgd.Unresolved, lambda: sgd.api("locus/S000099999"), "an SGDID SGD does not have", "404")
raises(sgd.Unresolved, lambda: sgd.api("locus/S000099999/go_details"), "detail of a locus SGD does not have", "404")
live = sgd.api("locus/S000002812")
ok((live["sgdid"], live["format_name"], live["display_name"]) == ("S000002812", "YDR404C", "RPB7"),
   "the API agrees that S000002812 is YDR404C/RPB7")
ok(sgd.api("locus/act1")["sgdid"] == "S000001855",
   "the API resolves names case-insensitively, where the files do not")
api_go = sgd.api("locus/S000028675/go_details")
ok(len(api_go) == 3 and all(x["experiment"]["display_name"] == "ND" for x in api_go) and sgd.go(s, "S000028675") == [],
   "the API carries 3 ND annotations for YLR154W-A that the GAF omits: the counts disagree by design")

# --- live: following the archive listing to its end ---
keys = sgd.archive_keys("curation/literature/archive/gene_association.sgd.", ".gaf.gz")
ok(len(keys) == 280 and keys[-1] == "curation/literature/archive/gene_association.sgd.20261215.gaf.gz",
   "280 archived GAF files, the newest being the pinned 20261215")
ok(sgd.archive_keys("curation/chromosomal_feature/archive/SGD_features.tab_", "20261218")
   == ["curation/chromosomal_feature/archive/SGD_features.tab_20261218"],
   "the features archive lists the pinned snapshot")

# --- stubbed failures: each guard must fire ---
F = {n: sgd.FILES[n] for n in sgd.FILES}
H = "!gaf-version: 2.2\n!date-generated: 20261215\n"
frow = ("S000001855\tORF\tVerified\tYFL039C\tACT1\tABY1\tchromosome 6\tL000000025\t6\t54696\t53260\tC"
        "\t-59.0\t2011-02-03\t2011-02-03\tActin\n")
drow = ("YAR044W\tORF|Merged\t1\t193600\t196179\tW\tS000000082\t\tYFL039C\tS000001855\tMerged ORF\t\t\n")
# a Deleted record: same shape, no successor. Its only defect below is the action word itself,
# so the action check is the one thing that can refuse it.
ddel = drow.replace("ORF|Merged", "ORF|Deleted").replace("\tYFL039C\tS000001855\t", "\t\t\t")
prow = ("YFL039C\tORF\tACT1\tS000001855\tSGD_REF:S000039603|PMID:2656402\tclassical genetics\tconditional"
        "\tact1-2\tXJ24-24a\theat sensitivity: increased\t\t\t\t\n")
grow = ("SGD\tS000001855\tACT1\tenables\tGO:0016887\tPMID:8245125\tIDA\t\tF\tActin\tYFL039C\tprotein"
        "\ttaxon:559292\t20200520\tSGD\t\tUniProtKB:P60010\n")
def pin(name, body, rows=None):
    """Re-pin one file to a stub so parse() can be exercised on a single row."""
    raw = gzip.compress(body.encode()) if name == "go" else body.encode()
    p, _, _, nc, _ = F[name]
    sgd.FILES[name] = (p, len(raw), hashlib.sha256(raw).hexdigest(), nc,
                       body.count("\n") if rows is None else rows)
    return raw
def restore():
    for n, v in F.items():
        sgd.FILES[n] = v

ok(len(sgd.parse("features", pin("features", frow))) == 1, "a well-formed features row parses")
ok(len(sgd.parse("features", pin("features", frow + "\n" + frow, rows=2))) == 2,
   "a blank line inside the features file is skipped, not counted as a row")
ok(len(sgd.parse("go", pin("go", H + grow, rows=1))) == 1, "a well-formed GAF row parses")
ok(len(sgd.parse("deleted", pin("deleted", drow))) == 1, "a well-formed deleted row parses")
ok(len(sgd.parse("deleted", pin("deleted", ddel))) == 1, "a well-formed deleted row with no successor parses")
ok(len(sgd.parse("deleted", pin("deleted", drow.replace("Merged ORF", "Merged ORF\nsee note"), rows=1))) == 1,
   "a newline inside an annotation note is joined back into one record")
raises(sgd.SGDError, lambda: sgd.parse("deleted", pin("deleted", drow.rsplit("\t", 3)[0] + "\n", rows=1)),
       "a deleted file that ends inside a record", "ends inside a record")
raises(sgd.SGDError, lambda: sgd.parse("go", pin("go", H.replace("2.2", "2.1") + grow, rows=1)),
       "a GAF that is not version 2.2", "GAF 2.2")
raises(sgd.SGDError, lambda: sgd.parse("go", pin("go", H.replace("20261215", "20261208") + grow, rows=1)),
       "a GAF generated on another date", "not the pinned")
raises(sgd.SGDError, lambda: sgd.parse("go", pin("go", grow, rows=1)), "a GAF with no header at all", "GAF 2.2")
raises(sgd.SGDError, lambda: sgd.parse("features", pin("features", frow, rows=2)),
       "a file with fewer rows than the pin", "not the 2")
raises(sgd.SGDError, lambda: sgd.parse("features", b"<html>busy</html>\n"), "an HTML page in a plain file", "HTML")
raises(sgd.SGDError, lambda: sgd.parse("features", b"\xef\xbb\xbf" + frow.encode()), "a byte-order mark", "BOM")
raises(sgd.SGDError, lambda: sgd.parse("features", frow.encode()[:-20]), "a cut-off last line", "cut off")
raises(sgd.SGDError, lambda: sgd.parse("features", b"S000001855\tORF\xff\n"), "bytes that are not UTF-8", "not UTF-8")
raises(sgd.SGDError, lambda: sgd.parse("go", b"not gzip at all\n"), "a GAF that is not gzip", "gzip")
raises(sgd.SGDError, lambda: sgd.parse("go", gzip.compress((H + grow).encode())[:-8]),
       "a gzip stream cut short", "gzip")
restore()
for name, row, bad, what in [
        ("features", frow, frow.replace("S000001855", "SGD:S000001855"), "a features row with a prefixed SGDID"),
        ("features", frow, frow.replace("\tORF\t", "\t\t", 1), "a features row with no feature type"),
        ("features", frow, frow.replace("L000000025", "X000000025"), "a bad secondary SGDID"),
        ("deleted", ddel, ddel.replace("ORF|Deleted", "ORF|Renamed"), "an action SGD does not use"),
        ("deleted", drow, drow.replace("\tS000001855\t", "\t\t"), "a merge with no successor id"),
        ("deleted", drow, drow.replace("ORF|Merged", "ORF|Deleted"), "a deletion that still names a successor"),
        ("phenotypes", prow, prow.replace("SGD_REF:S000039603|", ""), "a phenotype row with no SGD_REF"),
        ("phenotypes", prow, prow.replace("\tconditional\t", "\t\t"), "a phenotype row with no mutant type"),
        ("phenotypes", prow, prow.replace("\tclassical genetics\t", "\t\t"), "a phenotype row with no experiment type"),
        ("phenotypes", prow, prow.replace("heat sensitivity: increased", ""), "a phenotype row with no phenotype"),
        ("go", H + grow, H + grow.replace("GO:0016887", "GO:16887"), "a GAF row with a short GO id"),
        ("go", H + grow, H + grow.replace("\tenables\t", "\t\t"), "a GAF row with no qualifier"),
        ("go", H + grow, H + grow.replace("\tIDA\t", "\t\t"), "a GAF row with no evidence code"),
        ("go", H + grow, H + grow.replace("\tF\t", "\tX\t"), "a GAF row with an aspect outside P, C and F"),
        ("go", H + grow, H + grow.replace("taxon:559292", "559292"), "a GAF row with an unprefixed taxon"),
        ("go", H + grow, H + grow.replace("\tprotein\t", "\t\t"), "a GAF row with no object type"),
        ("go", H + grow, H + grow.replace("SGD\t", "FB\t", 1), "a GAF row from another database")]:
    pin(name, row, rows=1)
    raw = pin(name, bad, rows=1)
    raises(sgd.SGDError, lambda n=name, r=raw: sgd.parse(n, r), what, "malformed")
restore()
pin("features", frow + frow.rstrip("\n").replace("\tORF\t", "\textra\t") + "\textra\n", rows=2)
raises(sgd.SGDError, lambda: sgd.parse("features", (frow + frow.rstrip("\n") + "\textra\n").encode()),
       "a row with an extra column", "malformed")
restore()

# the download door
class Resp(io.BytesIO):
    def __init__(self, body, headers, status=200, url=None):
        super().__init__(body)
        self.status, self.headers, self.url = status, headers, url
    def __enter__(self):
        return self
    def __exit__(self, *a):
        self.close()
real_urlopen = urllib.request.urlopen
calls = []
def serve(body, status=200, length=True, url=None):
    h = {}
    if length is not False:
        h["Content-Length"] = str(len(body)) if length is True else length
    def fake(req, timeout=None):
        calls.append(req.full_url)
        return Resp(body, h, status, url if url is not None else req.full_url)
    urllib.request.urlopen = fake
class Seq:
    def __init__(self, bodies):
        self.bodies = list(bodies)
    def __call__(self, req, timeout=None):
        calls.append(req.full_url)
        body, n = self.bodies.pop(0)
        return Resp(body, {"Content-Length": str(n)}, 200, req.full_url)

good = pin("features", frow)
path, size, sha, _, _ = sgd.FILES["features"]
url = sgd.BASE + path
err = b"<!DOCTYPE html>\n<html><head><title>JS Bin</title></head><body></body></html>\n"
# the same error page padded to exactly the pinned size, so both length checks pass and only the
# digest is left to catch it -- which is what the real 283,985-byte page would do to a pinned file
# of that size
padded = err[:-1] + b" " * (size - len(err)) + b"\n"
for args, what, text in [
        ((good, 206), "a 206 reply, which urlopen does not raise on", "HTTP 206"),
        ((good, 200, False), "a reply with no Content-Length", "Content-Length"),
        ((good, 200, "٣"), "a Content-Length written in Arabic-Indic digits", "ASCII byte count"),
        ((good, 200, True, "https://example.org/x"), "a redirect off the download host", "redirected to"),
        ((good, 200, str(len(good) + 5)), "a body shorter than its Content-Length", "bytes received"),
        ((good + good, 200, str(len(good))), "a body longer than its Content-Length", "bytes received"),
        ((err, 200), "an HTML error page served with its own correct Content-Length", "bytes, not the pinned"),
        ((padded, 200), "an HTML error page padded to exactly the pinned size", "sha256")]:
    serve(*args)
    raises(sgd.SGDError, lambda: sgd.fetch("features", tempfile.mkdtemp(dir=".")), what, text)
serve(good[:-1] + b"X")
raises(sgd.SGDError, lambda: sgd.fetch("features", tempfile.mkdtemp(dir=".")),
       "a body of the right length whose bytes differ from the pin", "sha256")
calls.clear()
urllib.request.urlopen = Seq([(good[:10], len(good)), (good, len(good))])
d = tempfile.mkdtemp(dir=".")
ok(open(sgd.fetch("features", d), "rb").read() == good and len(calls) == 2,
   "a transfer cut short is retried whole and then kept")
big = pin("features", frow * 20000, rows=20000)       # 2.3 MB: more than one 1 MiB read
serve(big)
ok(len(big) > (1 << 21) and open(sgd.fetch("features", tempfile.mkdtemp(dir=".")), "rb").read() == big,
   "a body spanning several read blocks is read to the end, not to the first block")
good = pin("features", frow)
path, size, sha, _, _ = sgd.FILES["features"]
calls.clear()
urllib.request.urlopen = Seq([(good[:10], len(good))] * 3)
raises(sgd.SGDError, lambda: sgd.fetch("features", tempfile.mkdtemp(dir=".")),
       "a transfer cut short three times", "bytes received")
ok(len(calls) == 3, "it gives up after three attempts")
serve(good)
d2 = tempfile.mkdtemp(dir=".")
p = sgd.fetch("features", d2)
meta = json.load(open(os.path.join(d2, os.path.basename(path) + ".json")))
ok(meta["sha256"] == sha and meta["bytes"] == len(good) and meta["rows"] == 1
   and os.path.basename(p) == meta["file"],
   "a kept download has a sidecar naming its file, size, rows and pinned sha256")
calls.clear()
sgd.fetch("features", d2)
ok(calls == [], "a cached copy that hashes to the pin is reused without a download")
with open(p, "r+b") as f:
    f.write(b"X")
ok(open(sgd.fetch("features", d2), "rb").read() == good and len(calls) == 1,
   "a cached copy that no longer hashes to the pin is fetched again")
real_replace = os.replace
def fail_on_sidecar(src, dst):
    if dst.endswith(".json"):
        raise OSError("interrupted")
    return real_replace(src, dst)
os.replace = fail_on_sidecar
raises(OSError, lambda: sgd.fetch("features", d2, refresh=True), "a refresh interrupted before the sidecar swap")
os.replace = real_replace
calls.clear()
ok(open(sgd.fetch("features", d2), "rb").read() == good and calls == [],
   "the previous good copy is still what the cache serves")
urllib.request.urlopen = real_urlopen
restore()

# the index door
def loaded(features=None, deleted=None, phenotypes=None, go=None):
    return {"features": features if features is not None else [frow.rstrip("\n").split("\t")],
            "deleted": deleted if deleted is not None else [],
            "phenotypes": phenotypes if phenotypes is not None else [prow.rstrip("\n").split("\t")],
            "go": go if go is not None else [grow.rstrip("\n").split("\t")]}
stub = sgd._index(loaded())
ok(sgd.resolve(stub, "ACT1")["sgdid"] == "S000001855", "a one-row snapshot indexes")
raises(sgd.SGDError, lambda: sgd._index(loaded(features=[frow.rstrip("\n").split("\t")] * 2)),
       "one SGDID carrying two named features", "two named features")
dm = drow.rstrip("\n").split("\t")
ok(len(sgd._index(loaded(deleted=[dm])).retired) == 1, "a merged record whose successor checks out indexes")
raises(sgd.SGDError, lambda: sgd._index(loaded(deleted=[dm, list(dm)])), "a retired name listed twice", "twice")
raises(sgd.SGDError, lambda: sgd._index(loaded(deleted=[[*dm[:6], "S000001855", *dm[7:]]])),
       "a retired id that is a current primary SGDID", "current primary SGDID")
raises(sgd.SGDError, lambda: sgd._index(loaded(deleted=[[*dm[:9], "S000009999", *dm[10:]]])),
       "a merge into a feature that is not current", "not a current feature")
raises(sgd.SGDError, lambda: sgd._index(loaded(deleted=[[*dm[:8], "YDL140C", *dm[9:]]])),
       "a merge whose successor name disagrees with SGD_features", "the files disagree")
aliased = frow.replace("\tABY1\t", "\tABY1|YAR044W\t").rstrip("\n").split("\t")
other = frow.replace("S000001855", "S000002299").replace("YFL039C", "YDL140C").replace("\tACT1\t", "\tRPO21\t") \
            .replace("\tABY1\t", "\tYAR044W\t").replace("L000000025", "L000001744").rstrip("\n").split("\t")
ok(sgd._index({"features": [aliased], "deleted": [dm], "phenotypes": [], "go": []}).retired["YAR044W"]["action"]
   == "Merged", "a merged name aliased to exactly its successor is accepted")
raises(sgd.SGDError,
       lambda: sgd._index({"features": [frow.rstrip("\n").split("\t"), other], "deleted": [dm],
                           "phenotypes": [], "go": []}),
       "a merged name aliased to a feature it was not merged into", "the files disagree")
raises(sgd.SGDError,
       lambda: sgd._index(loaded(phenotypes=[prow.replace("YFL039C", "YDL140C").rstrip("\n").split("\t")])),
       "a phenotype row whose feature name disagrees with SGD_features", "the files disagree")
raises(sgd.SGDError,
       lambda: sgd._index(loaded(go=[grow.replace("\tprotein\t", "\tprotein_complex\t").rstrip("\n").split("\t")])),
       "a GAF complex id that is also a named feature", "protein_complex")

# the API door
def api_serve(body, status=200, url=None, code=None):
    def fake(req, timeout=None):
        calls.append(req.full_url)
        if code is not None:
            raise urllib.error.HTTPError(req.full_url, code, "x", {}, io.BytesIO(body))
        return Resp(body, {}, status, url if url is not None else req.full_url)
    urllib.request.urlopen = fake
calls.clear()
api_serve(b"[]")
ok(sgd.api("locus/x/go_details") == [], "an empty JSON list under HTTP 200 is returned as the answer")
api_serve(b"null", code=404)
raises(sgd.Unresolved, lambda: sgd.api("locus/x"), "a 404 with a null body", "404")
ok(len(calls) == 2, "a 404 is not retried")
calls.clear()
api_serve(b"Internal Server Error", code=500)
raises(sgd.SGDError, lambda: sgd.api("locus/x"), "a 500 on every attempt", "not an empty answer")
ok(len(calls) == 3, "a 500 is retried three times before it is raised")
calls.clear()
api_serve(b"<html>error</html>")
raises(sgd.SGDError, lambda: sgd.api("locus/x"), "HTTP 200 carrying HTML instead of JSON", "not JSON")
api_serve(b"{}", 206)
raises(sgd.SGDError, lambda: sgd.api("locus/x"), "a 206 from the API", "HTTP 206")
api_serve(b"{}", 200, "https://example.org/x")
raises(sgd.SGDError, lambda: sgd.api("locus/x"), "an API redirect off yeastgenome.org", "redirected to")
urllib.request.urlopen = real_urlopen

# the listing door
PAGE1 = ('<?xml version="1.0"?><ListBucketResult><IsTruncated>true</IsTruncated>'
         '<Contents><Key>p/a.gaf.gz</Key></Contents>'
         '<NextContinuationToken>T</NextContinuationToken></ListBucketResult>')
PAGE2 = ('<?xml version="1.0"?><ListBucketResult><IsTruncated>false</IsTruncated>'
         '<Contents><Key>p/z.gaf.gz</Key></Contents><Contents><Key>p/z.txt</Key></Contents>'
         '</ListBucketResult>')
class Pages:
    def __init__(self, pages, status=200):
        self.pages, self.status = list(pages), status
    def __call__(self, req, timeout=None):
        calls.append(req.full_url)
        return Resp(self.pages.pop(0).encode(), {}, self.status, req.full_url)
calls.clear()
urllib.request.urlopen = Pages([PAGE1, PAGE2])
ok(sgd.archive_keys("p/", ".gaf.gz") == ["p/a.gaf.gz", "p/z.gaf.gz"]
   and len(calls) == 2 and "continuation-token=T" in calls[1],
   "a truncated listing is followed to its end and filtered by suffix")
urllib.request.urlopen = Pages([PAGE1.replace("<NextContinuationToken>T</NextContinuationToken>", "")])
raises(sgd.SGDError, lambda: sgd.archive_keys("p/", ".gaf.gz"), "a truncated listing with no token", "continuation token")
urllib.request.urlopen = Pages([PAGE1.replace("<IsTruncated>true</IsTruncated>", "")])
raises(sgd.SGDError, lambda: sgd.archive_keys("p/", ".gaf.gz"), "a listing that does not say if it is truncated", "truncated")
urllib.request.urlopen = Pages(["<html>denied</html>"])
raises(sgd.SGDError, lambda: sgd.archive_keys("p/", ".gaf.gz"), "an HTML page instead of a listing", "not an S3 listing")
urllib.request.urlopen = Pages([PAGE2], 206)
raises(sgd.SGDError, lambda: sgd.archive_keys("p/", ".gaf.gz"), "a 206 from the bucket listing", "HTTP 206")
urllib.request.urlopen = real_urlopen
print("all checks passed")
PYEOF
python3 -I tryit.py
```

Expect 144 `ok` lines ending in `all checks passed`. On 2026-12-19 a cold run took 133 seconds, most of
it downloading; with the four files already cached it takes about 12. The 118 assertion sites in the
block were checked against 85 single-point mutations of the helper, applied one at a time, and every one
of the 85 made the run fail. Some fail at a named assertion and some by raising mid-run, which fails the
run too.

## Sources

- SGD licence and funding: https://sites.google.com/view/yeastgenome-help/about
- The archive index and its CC BY 4.0 footer: https://downloads.yeastgenome.org/
- File column definitions: the `.README` beside each file in the archive, for example
  `curation/chromosomal_feature/SGD_features.README` and `curation/literature/phenotype_data.README`
- GAF 2.2 specification: https://geneontology.org/docs/go-annotation-file-gaf-format-2.2/
- Weng S et al. (2026) The Saccharomyces Genome Database — expanded gene, complex, and chemical pages
  with new functional networks and enhanced analysis tools. *Genetics* iyag285. PMID 43121213.
- Engel SR et al. (2025) Saccharomyces Genome Database — advances in genome annotation, expanded
  biochemical pathways, and other key enhancements. *Genetics* 229:iyae185. PMID 39530598.
- Wong ED et al. (2023) Saccharomyces genome database update — server architecture, pan-genome
  nomenclature, and external resources. *Genetics* 224:iyac191. PMID 36607068.
