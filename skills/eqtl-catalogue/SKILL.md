---
name: eqtl-catalogue
description: Query the eQTL Catalogue's uniformly processed molQTL summary statistics over FTP — the REST API is retired, release 7 is bgzip+tabix while release 8 is parquet, a QTD dataset id can mean different data in each, and tabix carries no column names.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.1.1
tags: [eqtl, sqtl, gene-expression, human-genetics, public-data]
covers: [eqtl, sqtl, molqtl, expression quantitative trait locus, splicing qtl, transcript qtl, exon qtl, summary statistics, fine mapping, credible set, susie, colocalisation, cis-qtl, lead variant, permutation p-value, gtex, blueprint, immune cell, monocyte, macrophage, t cell, lcl, brain, adipose, tabix, parquet, grch38, ensembl gene, rsid, molecular trait]
papers: [PMID:34493866, PMID:37721944, PMID:26708335, PMID:29379200, PMID:27863251, PMID:32913098]
access: [open]
platform: ebi-ftp
datasets: [https://raw.githubusercontent.com/eQTL-Catalogue/eQTL-Catalogue-resources/master/data_tables/dataset_metadata_r7.tsv, https://raw.githubusercontent.com/eQTL-Catalogue/eQTL-Catalogue-resources/master/data_tables/dataset_metadata_r8.tsv, https://raw.githubusercontent.com/eQTL-Catalogue/eQTL-Catalogue-resources/master/tabix/Columns.md, https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/sumstats/QTS000002/QTD000021/QTD000021.all.tsv.gz, https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/sumstats/QTS000002/QTD000021/QTD000021.all.tsv.gz.tbi, https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/sumstats/QTS000002/QTD000021/QTD000021.permuted.tsv.gz, https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/sumstats/QTS000015/QTD000116/QTD000116.all.tsv.gz, https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/sumstats/QTS000015/QTD000116/QTD000116.all.tsv.gz.tbi, https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/susie/QTS000002/QTD000021/QTD000021.credible_sets.tsv.gz, https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/r8/sumstats/QTS000015/QTD000116/QTD000116.permuted.parquet, https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/r8/susie/QTS000002/QTD000021/QTD000021.credible_sets.parquet, https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/r8/sumstats/QTS000002/QTD000021/QTD000021.all.parquet]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-12
  against: eQTL Catalogue release 7 (758 datasets, 42 studies, files dated 2023-04-06) and final release 8 (1,210 datasets, 59 studies, announced December 2026, files read dated 2026-09-09 to 2026-11-15) read over https from the EMBL-EBI public FTP / dataset metadata tables at eQTL-Catalogue-resources master (r8_beta table removed 2026-12-07) / pysam 0.24.1 (htslib 1.24) / pyarrow 26.0.1 / duckdb 2.0.1 / Python 3.14.6 / curl 8.7.1
  executed: 13
  unverified: 0
---
# eQTL Catalogue — uniformly processed molQTL summary statistics

The eQTL Catalogue re-maps QTLs from dozens of published studies through one pipeline, so
effect sizes from BLUEPRINT monocytes and GTEx adipose are comparable without you
re-processing anything. Release 7 covers five molecular-trait levels — gene
expression (`ge`), exon (`exon`), transcript (`tx`), txrevise promoter/splicing/3′-end
events (`txrev`) and Leafcutter intron excision (`leafcutter`) — plus two
platform-specific quantifications (`microarray`, and `aptamer` for SomaScan protein
levels), across 99 tissue and cell-type terms. Where
`gtex` gives you one study deeply, this gives you many studies on one footing, including
immune cell types GTEx does not sample.

What it is **not** is a lookup service. There is no API any more, the per-dataset nominal
file is a few gigabytes, and the two live releases do not share a file format. Almost every
mistake with this resource is a pathing or identifier mistake made before a single number
is read, so this page is mostly about those.

**What you need:** nothing to register for and no key. The data is distributed under
CC-BY-4.0 (<https://www.ebi.ac.uk/eqtl/License/>) over anonymous HTTPS. For the region
queries below you need `pysam` (`pip install pysam`, bundles htslib — the `tabix` CLI from
htslib works equally well), and for release 8 a parquet reader (`pip install pyarrow`) and,
for remote queries on the large nominal files, DuckDB (`pip install duckdb`). All three
come from PyPI with no system packages.

## Start here — the REST API is retired, and it says so with 410

Every code sample written against `https://www.ebi.ac.uk/eqtl/api/...` before 2026 is dead.
The host still answers, which is what makes this worth checking first: you get a `410 Gone`
with a plain-text body, not a connection error and not a 404, so a wrapper that only
branches on `>= 500` or on `404` will sail past it and report "no associations found".

```bash
# 410 Gone with a text/plain body -- a deliberate retirement, not an outage.
curl -s -o /dev/null -w '%{http_code}\n' 'https://www.ebi.ac.uk/eqtl/api/v2/datasets?size=2'
curl -s 'https://www.ebi.ac.uk/eqtl/api/v2/datasets?size=2'; echo

# The FTP root is what replaced it, and it answers 200.
curl -s -o /dev/null -w '%{http_code}\n' 'https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/'
```

Everything from here on is plain HTTPS against `ftp.ebi.ac.uk` plus two TSV tables held in
the project's own resources repository. `ftp://` URLs appear throughout the upstream
documentation; the same paths over `https://` work and are what range requests and tabix
need, so prefer them.

## The two live releases are different file formats, not different directories

This is the one that wastes a day. Release 7 and release 8 are both served, and
interchangeable in neither path nor parser. Release 8 is the final December 2026 release;
the 2026 pre-release under `r8_beta/` was removed when it landed, and its paths now
return 404. The project says release 7 "remains available for the time being" and asks
users to migrate (<https://www.ebi.ac.uk/eqtl/Release_notes/>).

| | release 7 | release 8 |
|---|---|---|
| sumstats prefix | `/pub/databases/spot/eQTL/sumstats/` | `/pub/databases/spot/eQTL/r8/sumstats/` |
| fine mapping | `/pub/databases/spot/eQTL/susie/` | `/pub/databases/spot/eQTL/r8/susie/` |
| nominal file | `<QTD>.all.tsv.gz` + `.tbi` | `<QTD>.all.parquet` |
| permutations | `<QTD>.permuted.tsv.gz` | `<QTD>.permuted.parquet` |
| credible sets | `<QTD>.credible_sets.tsv.gz` | `<QTD>.credible_sets.parquet` |
| region query | tabix on the `.tbi` | parquet row-group/predicate pushdown |
| datasets | 758 across 42 studies | 1,210 across 59 studies |

There is no `.tbi` under `r8/`, so tabix cannot be pointed at release 8 at all. Read from
the two metadata tables, release 8 is a superset of release 7's studies but not of its
datasets:

- **All 42 release-7 `study_id`s are in release 8.** Forty-one keep their label;
  `QTS000015` changes from `GTEx` (v8) to `GTEx_v10`, new data under the old id (Trap 1).
- **17 studies are new** (`QTS000043`–`QTS000062`, with gaps; release 7 stops at
  `QTS000042`): eleven new cohorts such as `MAGE`, `AFR_LCL`, `MacroMap`, `GAinS` and
  `DICE`, and six `*_reannotated` versions of single-cell studies that are also present in
  their original form.
- **34 release-7 dataset ids are not in release 8**, all from single-cell studies plus
  five `Quach_2016` `tx` datasets (Cytoimmgen 15, OneK1K 7, Jerber_2021 5, Quach_2016 5,
  Nathan_2022 1, Perez_2022 1).

So release 8 is the default, and release 7 is the source only for GTEx v8, those 34
datasets, or reproducing an analysis done on release 7. Where a dataset is in both, say which release you
used: the numbers differ even where the id and label do not (Trap 1).

```python
"""Confirm the layout of both releases before trusting any path. Stdlib only."""
import re
import urllib.error
import urllib.request

BASE = "https://ftp.ebi.ac.uk/pub/databases/spot/eQTL"


def listing(url):
    """Return (HTTP status, file names). A removed directory is a status, not a crash."""
    try:
        with urllib.request.urlopen(url, timeout=120) as fh:
            html = fh.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as exc:
        return exc.code, []
    return 200, re.findall(r'href="([^"?/][^"]*)"', html)


s7, r7 = listing(f"{BASE}/sumstats/QTS000002/QTD000021/")
s8, r8 = listing(f"{BASE}/r8/sumstats/QTS000002/QTD000021/")
beta, _ = listing(f"{BASE}/r8_beta/sumstats/")
print("release 7 :", s7, r7)
print("release 8 :", s8, r8)
print("r8_beta   :", beta)

if not (any(f.endswith(".all.tsv.gz") for f in r7)): raise AssertionError("release 7 should ship bgzip TSV")
if not (any(f.endswith(".tbi") for f in r7)): raise AssertionError("release 7 should ship a tabix index")
if not (any(f.endswith(".all.parquet") for f in r8)): raise AssertionError("release 8 should ship parquet")
if not (not any(f.endswith(".tbi") for f in r8)):
    raise AssertionError("release 8 has no tabix index -- confirmed")
if not (beta == 404): raise AssertionError("the pre-release directory was removed when release 8 landed")
```

`GET /sumstats/` does return a listing — 42 `QTS…/` directories in release 7 — but the
names are all it carries: nothing in the tree says which study a `QTS` id is or what a
`QTD` id under it contains. Resolve study and dataset ids from the metadata table below
instead of walking the tree.

Each dataset directory also holds a `*.cc` file (`.cc.tsv.gz` in release 7, `.cc.parquet`
in release 8) with the same nineteen columns. The project's column reference defines it as
the nominal statistics restricted to molecular traits with at least one fine-mapped
credible set. Only `ge`, `microarray` and `aptamer` datasets have an `*.all` file at all;
`exon`, `tx`, `txrev`, `leafcutter` and `majiq` datasets ship only `*.cc` and `*.permuted`
(checked on Alasoo_2018: `QTD000002`, `QTD000005`, `QTD001026`). In release 7 that is 306 of
758 datasets with an `*.all` file (280 `ge`, 25 `microarray`, one `aptamer`, counted in
`tabix/tabix_ftp_paths.tsv`). So "every tested variant" exists only for those three
quantification methods.

## Trap 1 — a `QTD` id is not a stable key across releases

`dataset_id` looks like an accession and behaves like a row number. The same `QTD000116`
names GTEx v8 adipose subcutaneous in release 7 (581 samples) and GTEx **v10** adipose
subcutaneous in release 8 (711 samples): same tissue, different genotypes, different
expression matrix, different numbers. That is not one id: 245 of the 724 ids the two
releases share move from GTEx v8 to v10, and five `Lepik_2017` datasets keep their label
but drop from 471 to 443 samples.

Even an id whose metadata row is identical in both releases is not the same result.
`QTD000021` (BLUEPRINT monocyte, 191 samples in both) was reprocessed for release 8: it has
the same 16,060 tested genes and the same top eGene, but 7,530 of them have `p_beta` < 0.01
against 6,648 in release 7.

So a `QTD` id is meaningful only together with the release it came from. Record both, and
re-resolve ids from the metadata table of the release you are actually reading rather than
carrying a list of ids forward.

```python
"""dataset_id is release-scoped. Resolve it, never hardcode it across releases."""
import csv
import io
import urllib.request

RES = ("https://raw.githubusercontent.com/eQTL-Catalogue/"
       "eQTL-Catalogue-resources/master/data_tables")


def metadata(name):
    with urllib.request.urlopen(f"{RES}/{name}", timeout=120) as fh:
        text = fh.read().decode()
    rows = list(csv.DictReader(io.StringIO(text), delimiter="\t"))
    return {r["dataset_id"]: r for r in rows}


r7 = metadata("dataset_metadata_r7.tsv")
r8 = metadata("dataset_metadata_r8.tsv")
print(f"release 7: {len(r7)} datasets / {len({r['study_id'] for r in r7.values()})} studies")
print(f"release 8: {len(r8)} datasets / {len({r['study_id'] for r in r8.values()})} studies")

shared = sorted(set(r7) & set(r8))
moved = [d for d in shared if r7[d]["study_label"] != r8[d]["study_label"]]
print(f"ids in both releases: {len(shared)}; of those, "
      f"{len(moved)} point at a different study version")

for field in ("study_label", "sample_size"):
    print(f"  QTD000116 {field:12s} r7={r7['QTD000116'][field]:10s} "
          f"r8={r8['QTD000116'][field]}")
print("  QTD000021 r7 == r8 row:", r7["QTD000021"] == r8["QTD000021"])

# Quantification methods are release-scoped too: majiq splicing exists only in release 8.
print("  r7 quant_method:", sorted({r["quant_method"] for r in r7.values()}))
print("  r8 quant_method:", sorted({r["quant_method"] for r in r8.values()}))
```

The metadata table is the entry point for everything else: `study_id` and `dataset_id`
together give you the FTP path, and nothing else in the tree tells you what a `QTD` id
contains.

## Trap 2 — tabix hands you nineteen unlabelled columns

`pysam.TabixFile(...).header` is **empty** on these files. The index was built skipping the
header line, so htslib does not treat it as a comment and does not return it. The rows come
back as bare tab-separated strings and nothing in the handle tells you which field is `beta`
and which is `se`.

Two further details make guessing worse than it looks:

- **The upstream column documentation now describes release 8.** `Columns.md` was
  rewritten on 2026-12-07 for the parquet files. The nineteen nominal columns and their
  order are the same in release 7, but the credible-set files are not (below), so read
  names from each file's own header rather than from the documentation.
- **The header line is CRLF-terminated in `*.all.tsv.gz`** — and LF-terminated in
  `*.permuted.tsv.gz`, `*.cc.tsv.gz` and the credible-set files, so it is not even uniform
  within a dataset directory. Split it on `\t` without stripping and your last column is
  named `rsid\r`, so every later `row["rsid"]` raises `KeyError`. Strip `\r\n`, per file.

Read the header out of the first bgzip block with a range request and strip it:

```python
"""Recover the column names a tabix handle does not carry. Stdlib only."""
import gzip
import io
import urllib.request

URL = ("https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/sumstats/"
       "QTS000002/QTD000021/QTD000021.all.tsv.gz")


def columns(url):
    """First line of a bgzip file, without downloading the file."""
    req = urllib.request.Request(url, headers={"Range": "bytes=0-65535"})
    with urllib.request.urlopen(req, timeout=180) as fh:
        head = fh.read()
    line = gzip.GzipFile(fileobj=io.BytesIO(head)).readline().decode()
    return line.rstrip("\r\n").split("\t")      # rstrip BOTH, or you get 'rsid\r'

cols = columns(URL)
print(len(cols), cols)
if not (cols[:3] == ["molecular_trait_id", "chromosome", "position"]): raise AssertionError
if not (cols[-1] == "rsid"): raise AssertionError("strip \\r or the last column is named 'rsid\\r'")
if not (len(cols) == 19): raise AssertionError
```

One 64 KiB range request (`bytes=0-65535`, enough for the first bgzip block) is the whole
cost, and it makes the result a dict instead of a positional guess. Do this once per dataset; the column set is uniform within a release.

## Trap 3 — region strings carry no `chr`, and `X` is per-dataset

Coordinates are **GRCh38** (reads aligned to GRCh38, GENCODE v39
annotation, per <https://www.ebi.ac.uk/eqtl/Methods/>). A GRCh37 position from an older GWAS
lands on the wrong locus or on nothing, and an empty fetch looks exactly like "no eQTL here".
Lift over first.

The `chromosome` column — and therefore the tabix index — uses `1`…`22`, `X`. The `variant`
column in the same row uses `chr20_46120612_T_C`. Pass the `variant`-style name to a region
query and htslib raises `ValueError: could not create iterator for region 'chr20:...'`.

And **the X chromosome is present in some datasets and not others.** In release 7,
`QTD000116` (GTEx adipose) indexes 23 contigs including `X`; `QTD000021` (BLUEPRINT
monocyte) indexes 22 and has no X at all. Checking `tb.contigs` costs one round trip and is
the only reliable answer — "X chromosome QTLs were added in release 5" (Data access page) is
true of the project and not of every dataset in it.

One more coordinate convention: `TabixFile.fetch(contig, start, stop)` is **0-based and
half-open**, like the rest of pysam, while the `tabix` CLI takes 1-based inclusive regions.
`fetch("20", 46120612, 46120613)` returns nothing for a variant at position 46120612;
`fetch("20", 46120611, 46120613)` returns it.

```python
"""Region queries: contig naming, X coverage, and the coordinate base."""
import pysam

BASE = "https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/sumstats"
BLUEPRINT = f"{BASE}/QTS000002/QTD000021/QTD000021.all.tsv.gz"
GTEX = f"{BASE}/QTS000015/QTD000116/QTD000116.all.tsv.gz"

tb = pysam.TabixFile(BLUEPRINT)
print("header carried by tabix:", tb.header)          # [] -- see Trap 2
print("contigs:", len(tb.contigs), tb.contigs)
if not (tb.header == []): raise AssertionError("tabix carries no column names on these files")
if not ("X" not in tb.contigs): raise AssertionError("QTD000021 indexes autosomes only")
if not ("chr1" not in tb.contigs): raise AssertionError("contigs are unprefixed")

print("GTEx adipose contigs:", len(pysam.TabixFile(GTEX).contigs))   # 23, X included

# 0-based half-open, so the start must be one less than the variant position.
print("fetch(20, 46120612, 46120613):", len(list(tb.fetch("20", 46120612, 46120613))))
print("fetch(20, 46120611, 46120613):", len(list(tb.fetch("20", 46120611, 46120613))))
if not (list(tb.fetch("20", 46120612, 46120613)) == []): raise AssertionError

try:
    list(tb.fetch("chr20", 46120611, 46120613))
    raise AssertionError("a chr-prefixed region should not resolve")
except ValueError as exc:
    print("chr-prefixed region rejected:", exc)
```

Opening a remote `TabixFile` downloads the whole `.tbi` — 1.9 MB for `QTD000021`, 2.2 MB
for `QTD000116` — and htslib caches it as `<name>.tsv.gz.tbi` in the working directory, so
the second query against a dataset is cheap and a script run in a clean directory pays for
the index again. That is also the only thing these region queries write.

The upstream documentation asks for roughly one tabix request every couple of seconds; a
tight loop over thousands of regions gets the client IP blocked by the EBI firewall, which
looks exactly like the dataset having gone away. Batch by region, sleep between datasets.

## Trap 4 — one row is not one association

A single genomic position returns one row **per molecular trait whose cis window contains
it**, and the rows are then duplicated again for every dbSNP rsid mapped to that variant.
Both are intended; both break naive counting.

`chr11_8600556_TAA_T` against `ENSG00000166394` appears three times in release 7 BLUEPRINT
monocytes — `rs60307962`, `rs754402784`, `rs397770102` — with identical `pvalue`, `beta`
and `se`, because one indel carries three rsids. A 100 kb window there yields 6,303 rows
from 339 distinct variants.

So: count associations as distinct `(variant, molecular_trait_id)` pairs, never as rows, and
never de-duplicate on `rsid` — that keeps one arbitrary row per rsid instead of collapsing
them. If you need an rsid at all, aggregate them into a list per variant.

```python
"""Rows inflate two ways. Count (variant, molecular_trait_id) pairs instead."""
import collections

import pysam

URL = ("https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/sumstats/"
       "QTS000002/QTD000021/QTD000021.all.tsv.gz")
COLS = ["molecular_trait_id", "chromosome", "position", "ref", "alt", "variant",
        "ma_samples", "maf", "pvalue", "beta", "se", "type", "ac", "an", "r2",
        "molecular_trait_object_id", "gene_id", "median_tpm", "rsid"]

rows = [dict(zip(COLS, line.rstrip("\r\n").split("\t")))
        for line in pysam.TabixFile(URL).fetch("11", 8600000, 8700000)]

pairs = collections.Counter((r["variant"], r["molecular_trait_id"]) for r in rows)
print(f"rows={len(rows)}  variants={len({r['variant'] for r in rows})}  "
      f"traits={len({r['molecular_trait_id'] for r in rows})}  pairs={len(pairs)}")
print(f"pairs duplicated by multiple rsids: {sum(1 for n in pairs.values() if n > 1)}")

dup = ("chr11_8600556_TAA_T", "ENSG00000166394")
same = [r for r in rows if (r["variant"], r["molecular_trait_id"]) == dup]
print("  rsids:", [r["rsid"] for r in same])
if not (len(same) == 3): raise AssertionError
if not (len({(r["pvalue"], r["beta"], r["se"]) for r in same}) == 1):
    raise AssertionError("duplicated rows carry identical statistics -- the rsid is the only difference")

# an/2 is the sample size behind this one autosomal variant. The metadata table's
# sample_size is per dataset (BLUEPRINT ge: 191 monocyte, 196 neutrophil, 167 T-cell) and
# can differ from the allele count at a given variant.
print("  an/2 at this variant:", int(same[0]["an"]) / 2)
```

`maf` is the minor-allele frequency *within the QTL-mapping context* — one cell type in one
study — not a population frequency. `r2` is the imputation quality where the study reported
one and `NA` where it did not, and `median_tpm` is `NA` for microarray and aptamer datasets.
Treat every one of those as a string until you have decided what `NA` should become.

## Trap 5 — `p_beta`, not `pvalue`, is what makes a gene significant

`*.permuted.tsv.gz` has one row per `molecular_trait_object_id`: the object's single best
variant–trait pair plus two empirical p-values from 1,000 permutations. For `ge` the object
is the gene and the trait is the gene, so that is one row per gene. For `exon`, `tx`, `txrev`
and `leafcutter` the object groups many traits and only the winning one appears (Alasoo_2018
exon, `QTD000002`: 13,615 rows, one per object, out of objects holding up to 232 exons). `pvalue` on that row is the *nominal*
p-value of the lead variant, uncorrected for the thousands of variants tested in the cis
window, so filtering on it declares most of the genome significant. `p_perm` is the raw
permutation p-value and floors at `1/1001 ≈ 0.000999` — it cannot distinguish the strongest
signals from each other. `p_beta`, the beta-approximation of the permutation p-value, is the
column to filter and to rank on (FastQTL, PMID:26708335). It corrects for the search over
one object's cis window, not for the thousands of objects in a dataset: to call eGenes,
control the false discovery rate across rows (Storey's q-value or Benjamini–Hochberg on
`p_beta`). The `p_beta < 0.01` count below is a description of the file, not a list of
significant genes.

The permuted file is small — under a megabyte per dataset — so this is the one file to
download whole.

```python
"""Permutation results: one row per molecular trait object, ranked on p_beta."""
import gzip
import urllib.request

URL = ("https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/sumstats/"
       "QTS000002/QTD000021/QTD000021.permuted.tsv.gz")

with urllib.request.urlopen(URL, timeout=300) as fh:
    lines = gzip.decompress(fh.read()).decode().splitlines()
cols = lines[0].rstrip("\r").split("\t")
rows = [dict(zip(cols, ln.rstrip("\r").split("\t"))) for ln in lines[1:] if ln.strip()]
print(len(cols), cols)
print(f"{len(rows)} rows / {len({r['molecular_trait_object_id'] for r in rows})} objects")
if not (len(rows) == len({r["molecular_trait_object_id"] for r in rows})):
    raise AssertionError("one row per object")

lead = sorted(rows, key=lambda r: float(r["p_beta"]))[0]
print("top eGene:", {k: lead[k] for k in
                     ("molecular_trait_id", "variant", "pvalue", "p_perm", "p_beta",
                      "n_variants", "n_traits")})

floor = min(float(r["p_perm"]) for r in rows)
tied = sum(1 for r in rows if float(r["p_perm"]) == floor)
print(f"p_perm floors at {floor:.6f}; {tied} rows are tied there")
if not (abs(floor - 1 / 1001) < 1e-6): raise AssertionError("p_perm cannot resolve below 1/(permutations+1)")
if not (float(lead["p_beta"]) < float(lead["p_perm"])):
    raise AssertionError("p_beta resolves past that floor")

sig = [r for r in rows if float(r["p_beta"]) < 0.01]
print(f"rows with p_beta < 0.01: {len(sig)} of {len(rows)}")
```

`n_traits` is how many alternatives were permuted together under one
`molecular_trait_object_id` — 1 for `ge`, many for `tx`, `exon` and `txrev`, where the
object is the gene and the traits are its transcripts, exons or events. The permutation is
performed across that set and reported for the best pair, so a `tx` row's `p_beta` is a
statement about the gene, and `molecular_trait_id` tells you which transcript carried it.

## Identifiers: three trait columns, and tissue labels are not keys

`molecular_trait_id` is the thing tested, `molecular_trait_object_id` is the unit the
permutation ran over, and `gene_id` is the Ensembl gene either maps to. For `ge` all three
coincide and it is easy to assume they always do; for `tx` the trait is `ENST…`, the object
and gene are `ENSG…`, and joining the wrong one collapses transcripts or fans out genes.
Ensembl ids in release 7 are unversioned (`ENSG00000166436`, no `.14` suffix) — do not
compare them against versioned ids without stripping.

On the tissue side, join on `dataset_id`, or on the whole tuple
(`study_label`, `sample_group`, `condition_label`, `quant_method`) — never on
`tissue_label`. Release 7 has 758 dataset rows against 99 distinct `tissue_label` values
and 284 distinct `sample_group` values, so neither is a key: `CD4+ T cell` alone covers 109
datasets spanning different studies, quantification methods and conditions.
`tissue_id` is an ontology CURIE drawn from four vocabularies — 375 Cell Ontology (`CL_`),
337 Uber-anatomy (`UBERON_`), 45 EFO and one BTO term in release 7 — so code that parses
`UBERON_` out of it keeps 337 of 758 rows and drops the other 421. Release 8 adds one row
whose `tissue_id` is `NA`. `condition_label` carries the treatment
arm (`naive`, `IFNg`, `LPS_24h`, …) and two rows differing only there are different
experiments, not replicates.

```python
"""Tissue labels are not keys, and tissue_id spans four ontologies."""
import collections
import csv
import io
import urllib.request

RES = ("https://raw.githubusercontent.com/eQTL-Catalogue/"
       "eQTL-Catalogue-resources/master/data_tables/dataset_metadata_r7.tsv")
with urllib.request.urlopen(RES, timeout=120) as fh:
    rows = list(csv.DictReader(io.StringIO(fh.read().decode()), delimiter="\t"))

print(f"{len(rows)} datasets, {len({r['tissue_label'] for r in rows})} tissue labels, "
      f"{len({r['sample_group'] for r in rows})} sample groups")
print("ontology prefixes:",
      dict(collections.Counter(r["tissue_id"].split("_")[0] for r in rows)))

worst = collections.Counter(r["tissue_label"] for r in rows).most_common(1)[0]
print(f"busiest label {worst[0]!r} covers {worst[1]} datasets")
if not (worst[1] > 1): raise AssertionError("a tissue_label is not a dataset key")

mono = [r for r in rows if r["sample_group"] == "monocyte" and r["quant_method"] == "ge"]
for r in sorted(mono, key=lambda r: r["dataset_id"]):
    print(f"  {r['dataset_id']}  {r['study_label']:14s} {r['condition_label']:10s} "
          f"n={r['sample_size']:>4s}  {r['tissue_id']}")
```

## Fine-mapped credible sets: thirteen columns in release 7, twenty-four in release 8

SuSiE credible sets live under `susie/<QTS>/<QTD>/<QTD>.credible_sets.tsv.gz` in release 7
(about 10 MB per dataset) and `r8/susie/<QTS>/<QTD>/<QTD>.credible_sets.parquet` in
release 8 (21 MB for `QTD000021`). Neither has an index, so download the one you want.
These are the files to use for colocalisation: a credible set is the set of variants that
could be causal. Each row's `pip` is SuSiE's posterior probability that the variant is the
causal variant of that set's single effect (the alpha of effect `L<n>` in `cs_id`), not a
variant's overall inclusion probability across every effect.

The two releases do not share a schema. Release 7's file has thirteen columns. Release 8's
has twenty-four: the same thirteen plus every nominal column except `an` (`chromosome`,
`position`, `ref`, `alt`, `maf`, `ac`, `r2` and so on), so a credible set can be filtered by
position without a join. `Columns.md` documents the release 8 set exactly since its
2026-12-07 rewrite. An earlier version documented seventeen columns, including
`finemapped_region` and `cs_log10bf`, that neither release's files contain; code written
against that version breaks on both. Read the schema from the file.

```python
"""Credible-set schemas in both releases, read with range requests only.

Release 7: the header from the first gzip block. Release 8: the parquet footer, which
holds the schema, from the end of the file. Neither file is downloaded.
"""
import gzip
import io
import re
import struct
import urllib.request

import pyarrow.parquet as pq

FTP = "https://ftp.ebi.ac.uk/pub/databases/spot/eQTL"
R7 = f"{FTP}/susie/QTS000002/QTD000021/QTD000021.credible_sets.tsv.gz"
R8 = f"{FTP}/r8/susie/QTS000002/QTD000021/QTD000021.credible_sets.parquet"
DOCS = ("https://raw.githubusercontent.com/eQTL-Catalogue/"
        "eQTL-Catalogue-resources/master/tabix/Columns.md")


def fetch(url, byte_range=None):
    """GET, and with a range insist on 206: a server that ignores Range sends the whole file."""
    headers = {"Range": byte_range} if byte_range else {}
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers),
                                timeout=180) as fh:
        if byte_range and (fh.status != 206 or not fh.headers.get("Content-Range")):
            raise RuntimeError(f"{url}: Range ignored (HTTP {fh.status}); refusing to read on")
        return fh.read()


stream = gzip.GzipFile(fileobj=io.BytesIO(fetch(R7, "bytes=0-200000")))
cols7 = stream.readline().decode().rstrip("\r\n").split("\t")
first = dict(zip(cols7, stream.readline().decode().rstrip("\r\n").split("\t")))
print("release 7:", len(cols7), cols7)
print("first row:", first)

# A parquet file ends with <footer><4-byte footer length>PAR1. Prefixing the magic
# bytes makes the footer alone a file pyarrow can read the schema from.
trailer = fetch(R8, "bytes=-8")
if not (len(trailer) == 8 and trailer[4:] == b"PAR1"): raise AssertionError("not a parquet trailer")
footer_len = struct.unpack("<I", trailer[:4])[0]
meta = pq.read_metadata(io.BytesIO(b"PAR1" + fetch(R8, f"bytes=-{footer_len + 8}")))
cols8 = meta.schema.to_arrow_schema().names
print("release 8:", len(cols8), cols8, f"({meta.num_rows} rows)")

docs = fetch(DOCS).decode()
section = docs[docs.index("(*.credible_sets.parquet)"):docs.index("(*.lbf_variable.parquet)")]
documented = re.findall(r"^\* \*\*([a-z0-9_]+)\*\*", section, re.M)

if not (set(cols7) < set(cols8)): raise AssertionError("release 8 adds columns; it drops none")
if not (cols8 == documented): raise AssertionError("Columns.md now documents the release 8 file, in order")
if not ("region" in cols7 and "finemapped_region" not in cols7 + cols8): raise AssertionError
print("release 8 only:", [c for c in cols8 if c not in cols7])
```

Rows repeat when a variant has several rsids, as in the nominal files, so deduplicate on
`cs_id` and `variant` before counting a set's variants or summing its `pip`s.

`cs_id` is unique per credible set within a dataset and `cs_size` is how many variants it
holds, repeated on every row of the set. A `cs_size` in the hundreds with a low maximum
`pip` means fine mapping did not localise the signal — report that rather than taking the
top-`pip` variant as causal. `cs_min_r2` is the floor on pairwise LD within the set and is
the quickest check that a set is one signal rather than two merged.

Release 8 serves the same credible sets per dataset as `r8/susie/<QTS>/<QTD>/<QTD>.credible_sets.parquet`,
next to a `<QTD>.lbf_variable.parquet` of per-variant log Bayes factors. Merged credible
sets for release 8 are on Zenodo under CC-BY-4.0 at <https://doi.org/10.5281/zenodo.24940333>
(published 2026-12-07): one parquet each for `ge`, `exon`, `tx`, `txrev`, `leafcutter` and
`majiq`, plus a `dataset_metadata.tsv` of all 1,210 datasets. There is no separate file for
the 25 `microarray` datasets or the one `aptamer` dataset; take those from the per-dataset
files. The earlier
version of the same record, <https://doi.org/10.5281/zenodo.22846842>, holds the September
pre-release (`r8-beta` in its file names); the concept DOI
<https://doi.org/10.5281/zenodo.22846841> always resolves to the newest version.

## Get the files

A complete retrieval, from a tissue name to a tab-separated file plus a manifest, using only
the resource's own tables. The Catalogue tests every variant within ±1 Mb of the gene's
Ensembl start (<https://www.ebi.ac.uk/eqtl/Methods/>), and that start is not in any of these
files. The lead variant from the permuted file lies inside the window, so the lead ±2 Mb
always contains all of it; filtering on `molecular_trait_id` then leaves exactly the
variants that were tested. The permuted row's `n_variants` says how many that is, so the
recipe checks it — a window copied from somewhere else (±200 kb around the lead returns
1,401 of TRIM66's 8,389 variants here) fails loudly instead of writing a partial file.

The 4 Mb region is about 350,000 rows across every gene in it and takes a couple of
minutes over HTTPS; only the rows for the one gene are kept.

```python
"""eQTL Catalogue release 7 -> cis associations for one gene in one dataset, + manifest."""
import csv
import gzip
import io
import json
import urllib.request
from datetime import date, timezone

import pysam

RELEASE = "r7"
FTP = "https://ftp.ebi.ac.uk/pub/databases/spot/eQTL"
RES = ("https://raw.githubusercontent.com/eQTL-Catalogue/"
       "eQTL-Catalogue-resources/master/data_tables")
STUDY, GROUP, QUANT = "BLUEPRINT", "monocyte", "ge"
GENE = "ENSG00000166436"          # TRIM66
# The cis window is +/-1 Mb of the gene start, and the lead variant is inside it, so the
# lead +/-2 Mb is a guaranteed superset. Do not shrink this: n_variants is asserted below.
WINDOW = 2_000_000


def read_text(url, timeout=300):
    with urllib.request.urlopen(url, timeout=timeout) as fh:
        return fh.read()


# 1. Resolve the dataset. Never hardcode a QTD id -- it is release-scoped (Trap 1).
meta = list(csv.DictReader(
    io.StringIO(read_text(f"{RES}/dataset_metadata_{RELEASE}.tsv", 120).decode()),
    delimiter="\t"))
hits = [r for r in meta if (r["study_label"], r["sample_group"], r["quant_method"])
        == (STUDY, GROUP, QUANT)]
if len(hits) != 1:
    raise SystemExit(f"{len(hits)} datasets match -- narrow on condition_label: "
                     f"{[r['condition_label'] for r in hits]}")
ds = hits[0]
qts, qtd = ds["study_id"], ds["dataset_id"]
print(f"{RELEASE} {qtd}: {ds['study_label']} / {ds['sample_group']} / "
      f"{ds['condition_label']} / n={ds['sample_size']} / {ds['tissue_id']}")

# 2. Lead variant and tested-variant count for the gene, from the permuted file (<1 MB).
perm = gzip.decompress(
    read_text(f"{FTP}/sumstats/{qts}/{qtd}/{qtd}.permuted.tsv.gz")).decode().splitlines()
pcols = perm[0].rstrip("\r").split("\t")
prow = next((dict(zip(pcols, ln.rstrip("\r").split("\t"))) for ln in perm[1:]
             if ln.startswith(GENE + "\t") or f"\t{GENE}\t" in ln), None)
if prow is None:
    raise SystemExit(f"{GENE} was not tested in {qtd}")
chrom, pos = prow["chromosome"], int(prow["position"])
print(f"lead variant {prow['variant']}  p_beta={prow['p_beta']}  "
      f"n_variants={prow['n_variants']}")

# 3. Column names, which tabix does not carry (Trap 2).
nominal = f"{FTP}/sumstats/{qts}/{qtd}/{qtd}.all.tsv.gz"
req = urllib.request.Request(nominal, headers={"Range": "bytes=0-65535"})
with urllib.request.urlopen(req, timeout=180) as fh:
    cols = gzip.GzipFile(fileobj=io.BytesIO(fh.read())).readline().decode()
cols = cols.rstrip("\r\n").split("\t")

# 4. Region query. Unprefixed contig, 0-based half-open start (Trap 3).
tb = pysam.TabixFile(nominal)
if chrom not in tb.contigs:
    raise SystemExit(f"contig {chrom} is not indexed in {qtd}: {tb.contigs}")
start = max(0, pos - WINDOW - 1)
rows = [dict(zip(cols, ln.rstrip("\r\n").split("\t")))
        for ln in tb.fetch(chrom, start, pos + WINDOW)
        if ln.startswith(GENE + "\t")]          # molecular_trait_id is column 1

# 5. Collapse the rsid duplication (Trap 4): one row per variant, rsids gathered.
by_variant = {}
for r in rows:
    cur = by_variant.setdefault(r["variant"], dict(r, rsid=[]))
    if r["rsid"] not in cur["rsid"]:
        cur["rsid"].append(r["rsid"])
assoc = sorted(by_variant.values(), key=lambda r: float(r["pvalue"]))
print(f"{len(rows)} rows -> {len(assoc)} distinct variants for {GENE}")
if not (len(assoc) == int(prow["n_variants"])):
    raise AssertionError(f"got {len(assoc)} variants, the permutation tested {prow['n_variants']}")
span = sorted(int(r["position"]) for r in assoc)

out = [c for c in cols if c != "rsid"] + ["rsids"]
with open(f"{qtd}_{GENE}_cis.tsv", "w", newline="") as fh:
    w = csv.writer(fh, delimiter="\t", lineterminator="\n")
    w.writerow(out)
    for r in assoc:
        w.writerow([r[c] for c in out[:-1]] + [",".join(r["rsid"])])

# 6. The manifest. Without it these numbers cannot be compared to a later pull.
manifest = {
    "retrieved": date.today().isoformat(),
    "resource": "eQTL Catalogue",
    "release": RELEASE,
    "licence": "CC-BY-4.0",
    "study_id": qts, "dataset_id": qtd,
    "dataset": {k: ds[k] for k in ("study_label", "sample_group", "condition_label",
                                   "tissue_id", "quant_method", "sample_size", "pmid")},
    "gene_id": GENE,
    "region_queried": f"{chrom}:{start + 1}-{pos + WINDOW}",
    "variant_span": f"{chrom}:{span[0]}-{span[-1]}",
    "n_variants_tested": int(prow["n_variants"]),
    "lead_variant": prow["variant"], "p_beta": prow["p_beta"],
    "source_files": [nominal, f"{FTP}/sumstats/{qts}/{qtd}/{qtd}.permuted.tsv.gz"],
    "variants": len(assoc), "rows_before_rsid_collapse": len(rows),
}
with open(f"{qtd}_{GENE}_manifest.json", "w") as fh:
    json.dump(manifest, fh, indent=2, sort_keys=True)
print(json.dumps(manifest, indent=2, sort_keys=True)[:400])
print("top association:", {k: assoc[0][k] for k in
                           ("variant", "rsid", "maf", "pvalue", "beta", "se")})
```

Scaling up from there: the per-dataset nominal files are 1–5 GB each and there are 758 of
them in release 7, so whole-release work means either the permuted files (under a megabyte
each, the right choice for "which genes have a QTL anywhere") or the merged Zenodo credible
sets. Download a `.all.tsv.gz` only when you need every variant in a locus for one dataset,
and when you do, fetch the `.tbi` alongside it so later queries are local.

The licence is CC-BY-4.0, which requires attribution of the source. Separately, the
Catalogue's Studies page (Acknowledgements, <https://www.ebi.ac.uk/eqtl/Studies/>) asks you
to cite the eQTL Catalogue paper — Kerimov *et al.* 2021 (PMID:34493866); the 2023 paper
(PMID:37721944) was published with release 6 — plus the original publication behind every
dataset you used, and to acknowledge their funding. `pmid` is a column in the metadata
table, which makes the per-dataset citation mechanical.

## Release 8: parquet, and the X chromosome

Release 8 carries no tabix index, so region selection happens in the parquet reader.
The permuted files are small enough to read whole (about 1 MB). The nominal files are
several gigabytes (3.4 GB for `QTD000021`, 4.8 GB for `QTD000116`, 5.5 GB for the
upstream tutorial's `QTD000414`), so query them remotely instead of downloading them.
`pyarrow.dataset` cannot do that on its own: given an `https://` URL, pyarrow 26.0.1 raises
`ArrowInvalid: Unrecognized filesystem type in URI`. DuckDB's `httpfs` extension can, and it
is what the project's own tutorial uses (`tutorials/querying_parquet_files_remotely.md` in
the resources repository); the second block below does it.

Two more things differ beyond the format. The schema is typed for most columns —
`position` is `int32`, `pvalue` a `double` — but not all: `r2` is still a string, and it is
`NA` on every row of `QTD000021` in the region below, as in release 7. And datasets whose
genotypes cover chromosome X include X-chromosome QTLs. `data_tables/chrX_genotypes.tsv` in
the resources repository records X genotype status for 31 studies, not all 59 in release 8,
so for any other study check the data itself. BLUEPRINT is listed as "chrX missing", and
its release 8 permuted file covers the 22 autosomes only.

```python
"""Release 8 is parquet. Same columns, typed, and X is there for GTEx v10."""
import urllib.request

import pyarrow.parquet as pq

URL = ("https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/r8/sumstats/"
       "QTS000015/QTD000116/QTD000116.permuted.parquet")

with urllib.request.urlopen(URL, timeout=300) as fh:
    open("QTD000116.permuted.parquet", "wb").write(fh.read())

pf = pq.ParquetFile("QTD000116.permuted.parquet")
print(f"{pf.metadata.num_rows} rows x {pf.metadata.num_columns} columns")
print(pf.schema_arrow)

tbl = pf.read(columns=["molecular_trait_id", "chromosome", "position", "p_beta"])
chroms = set(tbl.column("chromosome").to_pylist())
print("chromosomes:", len(chroms), "X present:", "X" in chroms)
if not ("X" in chroms): raise AssertionError("GTEx v10 in release 8 includes X-chromosome QTLs")
if not (str(tbl.schema.field("position").type) == "int32"): raise AssertionError("typed, not strings")

import pyarrow.compute as pc
x = tbl.filter(pc.equal(tbl.column("chromosome"), "X"))
best = x.sort_by([("p_beta", "ascending")]).slice(0, 3).to_pylist()
print("strongest X-chromosome eGenes:", best)
```

A remote region query on a nominal file, reading only the row groups that hold the region.
Needs `pip install duckdb`; the `httpfs` extension downloads on first use.

```python
"""Release 8 nominal parquet, queried over HTTPS without downloading the 3.4 GB file."""
import duckdb

URL = ("https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/r8/sumstats/"
       "QTS000002/QTD000021/QTD000021.all.parquet")

con = duckdb.connect()
con.execute("INSTALL httpfs; LOAD httpfs;")
rows = con.execute(
    "SELECT molecular_trait_id, variant, rsid, pvalue, beta, se, r2 "
    f"FROM read_parquet('{URL}') "
    "WHERE chromosome = ? AND position BETWEEN ? AND ?",
    ["11", 8600000, 8700000],
).fetchall()
print(f"{len(rows)} rows in 11:8600000-8700000")

# Trap 4 holds in release 8 too: one indel, three rsids, three identical rows.
same = [r for r in rows if r[:2] == ("ENSG00000166394", "chr11_8600556_TAA_T")]
print(same)
if not (sorted(r[2] for r in same) == ["rs397770102", "rs60307962", "rs754402784"]): raise AssertionError
if not (len({r[3:6] for r in same}) == 1): raise AssertionError
print("r2 values in this region:", sorted({r[6] for r in rows}))
```

The same column names appear in both releases, so a reader that selects by name rather than
by position works against either once the file format is handled. That is the practical
argument for reading the header in release 7 rather than hardcoding indices.

## Try it

**Data.** eQTL Catalogue release 7 and release 8, over anonymous HTTPS from the
EMBL-EBI public FTP, CC-BY-4.0, no key or account. Four artefacts, each chosen because it
exercises a trap: the retired REST API endpoint (410 Gone), the two dataset metadata tables
(a `QTD` id meaning different data in each), release 7 BLUEPRINT monocyte `ge`
(`QTS000002/QTD000021` — unlabelled tabix columns, a CRLF header, autosomes only, and the
three-rsid indel `chr11_8600556_TAA_T`), and release 7 GTEx adipose subcutaneous
(`QTS000015/QTD000116` — the same id, X-chromosome contig present). All last confirmed
reachable 2026-12-12.

**Run.** Needs `pysam` (`pip install pysam`). It downloads about 5 MB and, because
htslib caches a remote tabix index next to the working directory, leaves two `.tbi` files
behind — `QTD000021.all.tsv.gz.tbi` (1.9 MB) and `QTD000116.all.tsv.gz.tbi` (2.2 MB).
Nothing else is written, and neither multi-gigabyte `.tsv.gz` is fetched.

```python
"""eQTL Catalogue -- self-check. pysam + the standard library.

Downloads ~5 MB. htslib caches each remote .tbi in the working directory; those two
files are the only thing written.
"""
import collections
import csv
import gzip
import io
import urllib.error
import urllib.request

import pysam

FTP = "https://ftp.ebi.ac.uk/pub/databases/spot/eQTL"
RES = ("https://raw.githubusercontent.com/eQTL-Catalogue/"
       "eQTL-Catalogue-resources/master/data_tables")
BLUEPRINT = f"{FTP}/sumstats/QTS000002/QTD000021/QTD000021.all.tsv.gz"
GTEX = f"{FTP}/sumstats/QTS000015/QTD000116/QTD000116.all.tsv.gz"
ok = []
drift = []


def check(label, got, want):
    ok.append(got == want)
    print(f"  [{'PASS' if got == want else 'FAIL'}] {label}: {got!r}"
          + ("" if got == want else f"  (expected {want!r})"))


def observe(label, got, seen):
    """Record a value observed on 2026-12-12. A change is drift to report, not a failure."""
    drift.append(got != seen)
    print(f"  [{'SAME' if got == seen else 'DRIFT'}] {label}: {got!r}"
          + ("" if got == seen else f"  (was {seen!r} on 2026-12-12)"))


def get(url, timeout=300, byte_range=None):
    headers = {"Range": byte_range} if byte_range else {}
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as fh:
        return fh.read()


print("1. SHAPE -- the REST API is retired, and says so with 410 rather than 404.")
try:
    get("https://www.ebi.ac.uk/eqtl/api/v2/datasets?size=2", 120)
    check("GET /eqtl/api/v2/datasets", 200, 410)
except urllib.error.HTTPError as exc:
    check("GET /eqtl/api/v2/datasets", exc.code, 410)

print("\n2. INVARIANT -- a QTD id is release-scoped, not an accession.")
tables = {}
for rel in ("r7", "r8"):
    text = get(f"{RES}/dataset_metadata_{rel}.tsv", 120).decode()
    tables[rel] = {r["dataset_id"]: r
                   for r in csv.DictReader(io.StringIO(text), delimiter="\t")}
r7, r8 = tables["r7"], tables["r8"]
print(f"     release 7: {len(r7)} datasets; release 8: {len(r8)} datasets")
check("QTD000116 study in r7", r7["QTD000116"]["study_label"], "GTEx")
check("QTD000116 study in r8", r8["QTD000116"]["study_label"], "GTEx_v10")
check("  ... and its sample size moved",
      (r7["QTD000116"]["sample_size"], r8["QTD000116"]["sample_size"]), ("581", "711"))
check("QTD000021 keeps its study in r8", r8["QTD000021"]["study_label"], "BLUEPRINT")
check("tissue_label is not a dataset key",
      max(collections.Counter(r["tissue_label"] for r in r7.values()).values()) > 1, True)

print("\n3. INVARIANT -- tabix carries no column names, and the header is CRLF.")
raw = get(BLUEPRINT, 180, "bytes=0-65535")
line = gzip.GzipFile(fileobj=io.BytesIO(raw)).readline().decode()
check("header line ends CRLF", line.endswith("\r\n"), True)
check("un-stripped split names the last column 'rsid\\r'",
      line.rstrip("\n").split("\t")[-1], "rsid\r")
cols = line.rstrip("\r\n").split("\t")
check("19 columns, molecular_trait_id first", (len(cols), cols[0], cols[-1]),
      (19, "molecular_trait_id", "rsid"))
check("file order starts molecular_trait_id, chromosome, position",
      cols[:3], ["molecular_trait_id", "chromosome", "position"])

tb = pysam.TabixFile(BLUEPRINT)
check("TabixFile.header is empty", tb.header, [])

print("\n4. INVARIANT -- contigs are unprefixed, and X coverage is per-dataset.")
check("BLUEPRINT monocyte indexes autosomes only", sorted(tb.contigs, key=int), 
      [str(c) for c in range(1, 23)])
check("GTEx adipose adds X", "X" in pysam.TabixFile(GTEX).contigs, True)
try:
    list(tb.fetch("chr20", 46120611, 46120613))
    check("a chr-prefixed region resolves", True, False)
except ValueError:
    check("a chr-prefixed region is rejected", "ValueError", "ValueError")
check("fetch is 0-based half-open: start == position returns nothing",
      list(tb.fetch("20", 46120612, 46120613)), [])
check("  ... start == position - 1 returns the variant",
      len(list(tb.fetch("20", 46120611, 46120613))) > 0, True)

print("\n5. INVARIANT -- one row is not one association.")
rows = [dict(zip(cols, ln.rstrip("\r\n").split("\t")))
        for ln in tb.fetch("11", 8600000, 8700000)]
pairs = collections.Counter((r["variant"], r["molecular_trait_id"]) for r in rows)
print(f"     {len(rows)} rows, {len({r['variant'] for r in rows})} variants, "
      f"{len(pairs)} variant-trait pairs")
check("rows exceed variant-trait pairs", len(rows) > len(pairs), True)
same = [r for r in rows
        if (r["variant"], r["molecular_trait_id"]) == ("chr11_8600556_TAA_T",
                                                       "ENSG00000166394")]
check("one indel carries three rsids", sorted(r["rsid"] for r in same),
      ["rs397770102", "rs60307962", "rs754402784"])
check("  ... with identical statistics",
      len({(r["pvalue"], r["beta"], r["se"]) for r in same}), 1)

print("\n6. INVARIANT -- p_perm floors at 1/(permutations+1); p_beta does not.")
perm = gzip.decompress(
    get(f"{FTP}/sumstats/QTS000002/QTD000021/QTD000021.permuted.tsv.gz")
).decode().splitlines()
pcols = perm[0].rstrip("\r").split("\t")
prows = [dict(zip(pcols, ln.rstrip("\r").split("\t"))) for ln in perm[1:] if ln.strip()]
check("one permuted row per molecular trait object",
      len(prows) == len({r["molecular_trait_object_id"] for r in prows}), True)
check("p_perm floor is 1/1001",
      abs(min(float(r["p_perm"]) for r in prows) - 1 / 1001) < 1e-6, True)
lead = min(prows, key=lambda r: float(r["p_beta"]))
check("the top eGene's p_beta resolves past that floor",
      float(lead["p_beta"]) < float(lead["p_perm"]), True)

print("\n7. OBSERVED 2026-12-12, release 7 (file dates 2023-04-06) -- drift, not failure.")
print(f"     release 7 {len(r7)} datasets / "
      f"{len({r['study_id'] for r in r7.values()})} studies")
observe("QTD000021 permuted rows", len(prows), 16060)
observe("  top eGene", lead["molecular_trait_id"], "ENSG00000166436")
observe("  its lead variant", lead["variant"], "chr11_8683418_C_T")
observe("  rows with p_beta < 0.01",
      sum(1 for r in prows if float(r["p_beta"]) < 0.01), 6648)
observe("rows in 11:8600000-8700000", len(rows), 6303)
s7, s8 = ({r["study_id"] for r in t.values()} for t in (r7, r8))
observe("r8 study ids: carried from r7, new", (len(s8 & s7), len(s8 - s7)), (42, 17))

print(f"\n{sum(ok)}/{len(ok)} checks passed; {sum(drift)} of {len(drift)} observations drifted")
if not (all(ok)): raise AssertionError("eQTL Catalogue self-check failed")
```

**Expect.** All checks `PASS` and a final `22/22 checks passed; 0 of 6 observations
drifted`. Sections 1–6 are invariants: a failure there means this page is wrong about the
resource, and the script exits non-zero. Section 7 is observed on release 7 as of
2026-12-12, plus the study-id overlap between releases 7 and 8. Those values move only when
a release is re-processed or the metadata tables are revised, so a `DRIFT` line is
reported without failing the run: it means the dataset ids and counts on this page need
re-checking, not that the skill is broken.

## Limits worth stating in a write-up

- **An eQTL is an association in one tissue in one cohort, not a mechanism.** The
  Catalogue's value is that effect sizes are comparable across studies; it says nothing
  about which gene a variant acts through, and the nearest gene to a lead variant is often
  not the mediated one.
- **Absence of a QTL is not absence of regulation.** `n_variants` on the permuted row
  bounds what was testable, sample sizes run from a few dozen to several hundred, and a
  gene not expressed in a tissue is not tested there at all. A missing row and a tested
  null look identical downstream unless you carry `n_variants` and `median_tpm`.
- **Do not compare `beta` across quantification methods.** `ge` betas are on normalised
  expression, `leafcutter` on intron excision ratios, `txrev` on event usage. The sign and
  the ranking transfer; the magnitude does not.
- **Release 7 is an older processing.** It was announced in June 2024, the files this page
  reads from it are dated 2023-04-06, and its rsids are dbSNP v151. Say which release you used and when you pulled it;
  release 8 carries all 42 studies forward, reprocessed (GTEx as v10 data under the same
  id), so numbers change even for datasets whose metadata did not.
- **Credible sets are per-dataset, not consensus.** The same locus fine-mapped in two
  tissues gives two credible sets, and their overlap is evidence about sharing, not a
  single answer. Report `cs_size` and `cs_min_r2` alongside any top-`pip` variant.

## Sources

- Data access, after the REST API retirement — <https://www.ebi.ac.uk/eqtl/Data_access/>
- Licence (CC-BY-4.0) — <https://www.ebi.ac.uk/eqtl/License/>
- FTP root, release 7 and `r8/` — <https://ftp.ebi.ac.uk/pub/databases/spot/eQTL/>
- Release notes, including the final release 8 — <https://www.ebi.ac.uk/eqtl/Release_notes/>
- Dataset metadata tables and column documentation —
  <https://github.com/eQTL-Catalogue/eQTL-Catalogue-resources> (`data_tables/`, `tabix/`).
  `tabix/tabix_ftp_paths.tsv` is a release 7 manifest (758 rows, no `r8/` paths): the
  metadata joined to ready-made paths for the nominal (`.all` or `.cc`), credible-set and
  log-Bayes-factor files. Its URLs are `ftp://`, so rewrite the scheme to `https://` before
  handing them to tabix or a range request. For release 8, build paths from
  `dataset_metadata_r8.tsv` as in the table above.
- The `imported/` tree of externally harmonised studies, under the same FTP root and not
  used by this page
- Merged release 8 credible sets — <https://doi.org/10.5281/zenodo.24940333> (pre-release
  version: <https://doi.org/10.5281/zenodo.22846842>)
- Resource papers: Kerimov *et al.* 2021 (PMID:34493866) and 2023 (PMID:37721944).
  `p_beta` and the permutation scheme: Ongen *et al.* 2016 (PMID:26708335). The worked
  datasets are BLUEPRINT (PMID:27863251), Alasoo *et al.* 2018 (PMID:29379200) and GTEx
  (PMID:32913098) — the Catalogue's Studies page asks you to cite the originating study
  of every dataset you use.
