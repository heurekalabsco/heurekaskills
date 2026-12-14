---
name: chip-atlas
description: Retrieve uniformly reprocessed public ChIP-seq, ATAC-seq, DNase-seq and Bisulfite-seq data from ChIP-Atlas (CC BY 4.0) — curated antigen and cell-type metadata per SRX, MACS2 peak calls at three q-value thresholds, target-gene tables and bulk files, with the genome assembly explicit throughout
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, epigenomics, gene-regulation, chip-seq, atac-seq]
covers: [chip-atlas, chipatlas, chip-seq, atac-seq, dnase-seq, bisulfite-seq, wgbs, peak calling, macs2, narrowpeak, transcription factor binding, histone modification, chromatin accessibility, dna methylation, srx, sra experiment, target genes, colocalization, enrichment analysis, diff analysis, antigen, cell type, hg38, mm10, dbcls, peak browser, bigwig]
papers: [PMID:30413482, PMID:35325188, PMID:38749504]
access: [open]
datasets: ["https://chip-atlas.org/data/exp_metadata.json?expid=SRX018625", https://chip-atlas.dbcls.jp/data/hg38/eachData/bed05/SRX018625.05.bed, https://chip-atlas.dbcls.jp/data/hg38/eachData/bed20/SRX018625.20.bed, https://chip-atlas.dbcls.jp/data/hg38/target/HNF4A.1.tsv, https://chip-atlas.dbcls.jp/data/metadata/antigenList.tab, https://hgdownload.soe.ucsc.edu/goldenPath/hg38/bigZips/hg38.chrom.sizes]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: ChIP-Atlas live site and data host (metadata tables dated 2026-12-05) / ChIP-Atlas documentation wiki / Python 3.14.6 standard library / macOS
  executed: 6
  unverified: 0
---

# ChIP-Atlas — reprocessed public ChIP-seq, ATAC-seq, DNase-seq and Bisulfite-seq

ChIP-Atlas (DBCLS and Kyushu University, Japan) downloads every public ChIP-seq, ATAC-seq,
DNase-seq and Bisulfite-seq run in NCBI SRA, ENA and DDBJ, reprocesses it with one pipeline,
and has curators annotate each experiment's antigen and cell type. It covers far more than the
consortium projects: on the 2026-12-05 metadata, 247,224 experiment entries against hg38 alone.
**All data and analysis tools are licensed CC BY 4.0**; cite the ChIP-Atlas publications. No
account or key.

What ChIP-Atlas adds next to the registry's neighbours:

- **Uniform reprocessing.** Every experiment is aligned with Bowtie2 and called with MACS2 the
  same way, so peaks from different labs are comparable. `geo` and `ena` hold the raw
  submissions; ChIP-Atlas is what you use when you want their peaks without re-running a
  pipeline.
- **Curated metadata keyed on the experiment id.** Each SRX/ERX/DRX carries an antigen class and
  antigen (gene symbols normalised: OCT3/4 → POU5F1) and a cell-type class and cell type.
  Free-text GEO titles become joinable fields.
- **Peak calls at three thresholds** (MACS2 q < 1e-5, 1e-10, 1e-20) per experiment, plus BigWig
  coverage. `deeptools` works on those BigWigs; `encode` is the curated alternative for the
  experiments ENCODE itself ran.
- **Precomputed analyses**: target genes per antigen (MACS2 scores near each TSS, per
  experiment) and colocalization tables, and the Enrichment and Diff Analysis services.

## Terms of use

ChIP-Atlas states on its home page that "all data and analysis tools provided by ChIP-Atlas are
licensed under CC-BY 4.0" and that attribution should be made to its publication. The source code
is MIT. The underlying reads remain the submitters' public SRA, ENA and DDBJ deposits. The
target-gene tables embed STRING v10 scores; if you use that column, also cite STRING (see the
`string` skill for its terms and citation).

## The data model

- **The genome assembly is part of every identity.** An experiment is processed against each
  supported assembly separately, and its metadata, peak count and files differ by assembly. SRX018625
  has an hg38 and an hg19 record with different mapping rates. Assemblies: hg38, hg19, mm10, mm9,
  rn6, dm6, dm3, ce11, ce10, sacCer3, TAIR12. Never compare coordinates across assemblies.
- **Experiment ids** are SRA, ENA or DDBJ experiment accessions (`SRX…`, `ERX…`, `DRX…`). The web
  page also accepts a GEO `GSM…` id and redirects to its SRX. The data routes below do not;
  resolve a GSM to its SRX with `geo` first.
- **Antigen class and antigen** — `TFs and others`, `Histone`, `RNA polymerase`,
  `Input control`, `ATAC-Seq`, `DNase-seq`, `Bisulfite-Seq`, plus `Unclassified`,
  `No description` and `Annotation tracks`. The last three are not in the documentation's list
  but are in the data. Antigen names are exact and case-sensitive (`HNF4A`, not `hnf4a`).
- **Thresholds** are file suffixes: `05`, `10` and `20` mean MACS2 q < 1e-5, 1e-10 and 1e-20,
  strictly: MACS2 2.1 keeps positions whose score is strictly above the cutoff, so every peak's
  −log10 q is greater than 5, 10 or 20. No peak at exactly the boundary was seen in the files
  checked (SRX018625: lowest −log10 q 6.12, 12.00, 24.25), and the helper rejects one. The
  Enrichment Analysis API uses MACS2 scores instead (50, 100, 200, 500, where score = −10 ×
  log10 q).
- **Per-experiment peak files are 10-column MACS2 narrowPeak**, measured 2026-12-14: chrom,
  start, end, name (`SRX018625.05_peak_1`), score (int(−10 × log10 q)), `.`, fold enrichment,
  −log10 p, −log10 q, summit offset. The documentation still describes them as BED4, so
  validate the columns rather than trusting either. The helper also requires finite numbers, a
  `.` strand, a summit inside the interval, and an end no greater than the chromosome's length in
  UCSC's `chrom.sizes` for that assembly. TAIR12 has no UCSC `chrom.sizes`, so its coordinates are
  not bounds-checked.
- **`readInfo`** for ChIP/ATAC/DNase-seq is reads, % mapped, % duplicates, and the number of
  peaks at q < 1e-5. That count equals the line count of the experiment's `05` peak file, which
  makes it a free completeness check: pass it as `expected=`. The metadata gives no count for the
  `10` and `20` files; for those the helper relies on the `Content-Length` check below. A peak file
  with no peak lines (zero bytes, blank, or only a `track` line) is treated as a failed download
  unless you pass `expected=0`.
- **Completeness.** Every host used here (chip-atlas.org, the data host, UCSC) sends
  `Content-Length`, and the helper refuses a response without it or with a shorter body. Cached
  files carry a sidecar with their source URL, size and sha256, and are reused only when all
  three match the request and the file still parses. A cached antigen list that lacks the antigen
  you ask for is downloaded again once before the helper reports `NotFound`.
- **Not found looks like an empty answer.** The metadata route answers an unrecorded id with
  HTTP 200 and `[]`; the data host answers a missing file with 404. The site's `/data/search`
  route returned zero hits for every query tried on 2026-12-14 (`GATA2`, `HNF4A`, `SRX018625`),
  so do not read an empty search as absence. Find experiments through the antigen list instead.

## Set up

The helper is standard library only. Every lookup returns a validated result, raises `NotFound`
(ChIP-Atlas has no such record or file), or raises `RequestFailed` (no usable answer). A failure
is never reported as "none found". Downloads are cached with their size and re-fetched if a cached
copy is short or fails validation.

```bash
if [ -e chipatlas.py ]; then
  echo "chipatlas.py already exists; not overwriting it"
else
cat > chipatlas.py <<'PYEOF'
"""ChIP-Atlas client: experiment metadata, peak calls, target genes, antigen lists.

Standard library only. Every lookup ends one of three ways: a validated result, NotFound
(ChIP-Atlas has no such record or file), or RequestFailed (no usable answer).
"""
import hashlib, http.client, json, math, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

SITE = "https://chip-atlas.org"
DATA = "https://chip-atlas.dbcls.jp/data"
UA = "heurekaskills-chip-atlas/1.0 (+https://heurekaskills.com/chip-atlas/)"
UCSC = "https://hgdownload.soe.ucsc.edu/goldenPath/{g}/bigZips/{g}.chrom.sizes"

UCSC_GENOMES = {"hg38", "hg19", "mm10", "mm9", "rn6", "dm6", "dm3", "ce11", "ce10", "sacCer3"}
GENOMES = UCSC_GENOMES | {"TAIR12"}      # TAIR12 has no UCSC chrom.sizes: coordinates not bounds-checked
THRESHOLDS = {"05": 5, "10": 10, "20": 20}          # file suffix -> -log10(MACS2 q) must exceed this
DISTANCES = {1, 5, 10}                              # target genes: kb either side of the TSS
EXP_ID = re.compile(r"^[SED]RX\d+$")
TRACK_ID = re.compile(r"^(?:[SED]RX\d+|ATT[0-9A-Za-z]+)$")   # antigenList also lists annotation tracks (ATT...)
META_FIELDS = ("expid", "genome", "agClass", "agSubClass", "clClass", "clSubClass",
               "title", "attributes", "readInfo", "clSubClassInfo")


class NotFound(Exception):
    """ChIP-Atlas has no record or file for this query."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated body, or a body of the wrong shape."""


def _check(exp_id=None, genome=None, threshold=None):
    if exp_id is not None and not EXP_ID.match(exp_id):
        raise ValueError(f"not an SRA/ENA/DDBJ experiment id: {exp_id!r}")
    if genome is not None and genome not in GENOMES:
        raise ValueError(f"unknown genome assembly {genome!r}; one of {sorted(GENOMES)}")
    if threshold is not None and threshold not in THRESHOLDS:
        raise ValueError(f"threshold must be one of {sorted(THRESHOLDS)}, got {threshold!r}")


def fetch(url, data=None, tries=3, timeout=120, need_length=True):
    """Body of a 200 response. A 404 raises NotFound; anything else unusable raises RequestFailed.

    Every host used here sends Content-Length, so a response without one, or a shorter body,
    is treated as incomplete rather than accepted.
    """
    last = "no attempt"
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                if r.status != 200:
                    raise RequestFailed(f"{url}: HTTP {r.status}")
                body = r.read()
                size = r.headers.get("Content-Length")
                if size is None and need_length:
                    raise RequestFailed(f"{url}: no Content-Length, so truncation cannot be detected")
                if size is not None and int(size) != len(body):
                    raise http.client.IncompleteRead(body, int(size) - len(body))
                return body
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise NotFound(url) from None
            last = f"HTTP {e.code}"
            if e.code < 500 and e.code != 429:
                break
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = repr(e)
        time.sleep(2 ** attempt)
    raise RequestFailed(f"{url}: {last}")


def experiment(exp_id, genome):
    """The curated metadata of one experiment as processed against one genome assembly."""
    _check(exp_id, genome)
    body = fetch(f"{SITE}/data/exp_metadata.json?expid={urllib.parse.quote(exp_id)}")
    try:
        rows = json.loads(body)
    except ValueError:
        raise RequestFailed(f"{exp_id}: metadata is not JSON") from None
    if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
        raise RequestFailed(f"{exp_id}: metadata is not a list of records")
    if not rows:
        raise NotFound(f"{exp_id}: ChIP-Atlas has no record (it answers an unrecorded id with [])")
    for r in rows:
        missing = [k for k in META_FIELDS if not isinstance(r.get(k), str)]
        if missing:
            raise RequestFailed(f"{exp_id}: record lacks {missing}")
        if r["expid"] != exp_id:
            raise RequestFailed(f"asked for {exp_id}, got a record for {r['expid']}")
        if r["genome"] not in GENOMES:
            raise RequestFailed(f"{exp_id}: record has assembly {r['genome']!r}")
    match = [r for r in rows if r["genome"] == genome]
    if not match:
        raise NotFound(f"{exp_id} has no {genome} processing; it has {sorted(r['genome'] for r in rows)}")
    if len(match) > 1:
        raise RequestFailed(f"{exp_id}: {len(match)} records for {genome}")
    return match[0]


def read_info(record):
    """readInfo for ChIP/ATAC/DNase-seq: reads, % mapped, % duplicates, peaks at q < 1e-5."""
    parts = record["readInfo"].split(",")
    if len(parts) != 4:
        raise RequestFailed(f"readInfo has {len(parts)} fields: {record['readInfo']!r}")
    try:
        return {"reads": int(parts[0]), "mapped_pct": float(parts[1]),
                "duplicate_pct": float(parts[2]), "peaks_q05": int(parts[3])}
    except ValueError:
        raise RequestFailed(f"readInfo is not numeric: {record['readInfo']!r}") from None


def chrom_sizes(genome, cache="chip-atlas-cache"):
    """UCSC chromosome lengths for an assembly ChIP-Atlas shares with UCSC."""
    _check(genome=genome)
    if genome not in UCSC_GENOMES:
        raise ValueError(f"{genome} has no UCSC chrom.sizes")
    def parse(body):
        sizes = {}
        for line in body.decode("ascii").splitlines():
            f = line.split("\t")
            if len(f) != 2 or not f[1].isdigit():
                raise RequestFailed(f"{genome}.chrom.sizes: malformed line {line[:60]!r}")
            sizes[f[0]] = int(f[1])
        if len(sizes) < 3:
            raise RequestFailed(f"{genome}.chrom.sizes: only {len(sizes)} chromosomes")
        return sizes
    os.makedirs(cache, exist_ok=True)
    return _cached(UCSC.format(g=genome), os.path.join(cache, f"{genome}.chrom.sizes"), parse)


def _parse_peaks(body, exp_id, threshold, sizes=None, expected=None):
    """Validate a per-experiment MACS2 narrowPeak file; return its rows."""
    try:
        text = body.decode("ascii")
    except UnicodeDecodeError:
        raise RequestFailed(f"{exp_id}: peak file is not text") from None
    floor, prefix, out = THRESHOLDS[threshold], f"{exp_id}.{threshold}_peak_", []
    for n, line in enumerate(text.split("\n"), 1):
        if not line or line.startswith(("track", "browser", "#")):
            continue
        f = line.split("\t")
        if len(f) != 10:
            raise RequestFailed(f"peak line {n}: {len(f)} columns, expected 10")
        try:
            start, end, score, summit = int(f[1]), int(f[2]), int(f[4]), int(f[9])
            fold, p, q = float(f[6]), float(f[7]), float(f[8])
        except ValueError:
            raise RequestFailed(f"peak line {n}: non-numeric field") from None
        if not all(math.isfinite(x) for x in (fold, p, q)):
            raise RequestFailed(f"peak line {n}: non-finite value")
        if not f[0] or not 0 <= start < end or not f[3].startswith(prefix) or f[5] != ".":
            raise RequestFailed(f"peak line {n}: bad interval, name {f[3]!r} or strand {f[5]!r}")
        if not 0 <= summit < end - start:
            raise RequestFailed(f"peak line {n}: summit offset {summit} outside the interval")
        if sizes is not None and (f[0] not in sizes or end > sizes[f[0]]):
            raise RequestFailed(f"peak line {n}: {f[0]}:{end} is not inside this assembly")
        if q <= floor:                          # MACS2 keeps scores strictly above the cutoff
            raise RequestFailed(f"peak line {n}: -log10 q {q} not above the {threshold} threshold")
        out.append((f[0], start, end, score, fold, p, q, summit))
    if not out and expected != 0:
        raise RequestFailed(f"{exp_id}: no peak lines (pass expected=0 only if the metadata says no peaks)")
    if expected is not None and len(out) != expected:
        raise RequestFailed(f"{exp_id}: {len(out)} peaks, metadata reports {expected}")
    return out


def _cached(url, path, parse, timeout=120, refresh=False):
    """Reuse the cached copy only if its size and sha256 match the record made at download and it parses."""
    meta = path + ".json"
    if not refresh and os.path.exists(path) and os.path.exists(meta):
        try:
            with open(meta) as fh:
                rec = json.load(fh)
            with open(path, "rb") as fh:
                body = fh.read()
            if (rec["url"] == url and len(body) == rec["size"]
                    and hashlib.sha256(body).hexdigest() == rec["sha256"]):
                return parse(body)
        except (RequestFailed, ValueError, KeyError, TypeError, OSError):
            pass
    for stale in (path, meta):                  # missing, altered or unparsable: fetch again
        if os.path.exists(stale):
            os.remove(stale)
    body = fetch(url, timeout=timeout)
    rows = parse(body)
    d = os.path.dirname(path) or "."
    fd, tmp = tempfile.mkstemp(dir=d, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(body)
        os.replace(tmp, path)
        with open(meta, "w") as fh:
            json.dump({"url": url, "size": len(body), "sha256": hashlib.sha256(body).hexdigest()}, fh)
    except BaseException:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise
    return rows


def peaks(exp_id, genome, threshold="05", expected=None, cache="chip-atlas-cache"):
    """MACS2 peaks of one experiment at one q-value threshold, checked against the assembly.

    expected: the peak count the metadata reports (readInfo's last field is the 05 count);
    when given, a different count raises RequestFailed.
    """
    _check(exp_id, genome, threshold)
    sizes = chrom_sizes(genome, cache) if genome in UCSC_GENOMES else None
    os.makedirs(cache, exist_ok=True)
    return _cached(f"{DATA}/{genome}/eachData/bed{threshold}/{exp_id}.{threshold}.bed",
                   os.path.join(cache, f"{genome}.{exp_id}.{threshold}.bed"),
                   lambda body: _parse_peaks(body, exp_id, threshold, sizes, expected))


def target_genes(antigen, genome, distance=5, cache="chip-atlas-cache"):
    """Target-gene table: genes x experiments of MACS2 scores within +/- distance kb of each TSS."""
    _check(genome=genome)
    if distance not in DISTANCES:
        raise ValueError(f"distance must be one of {sorted(DISTANCES)}")
    body = fetch(f"{DATA}/{genome}/target/{urllib.parse.quote(antigen)}.{distance}.tsv")
    try:
        lines = body.decode("utf-8").splitlines()
    except UnicodeDecodeError:
        raise RequestFailed(f"{antigen}: target table is not text") from None
    if not lines:
        raise RequestFailed(f"{antigen}: empty target table")
    head = lines[0].split("\t")
    if head[:2] != ["Target_genes", f"{antigen}|Average"] or head[-1] != "STRING":
        raise RequestFailed(f"{antigen}: unexpected header {head[:2]} ... {head[-1:]}")
    experiments = head[2:-1]
    if not experiments or not all(EXP_ID.match(c.split("|")[0]) for c in experiments):
        raise RequestFailed(f"{antigen}: experiment columns are not experiment ids")
    rows = {}
    if len(lines) < 2:
        raise RequestFailed(f"{antigen}: target table has a header and no genes")
    for n, line in enumerate(lines[1:], 2):
        f = line.split("\t")
        if len(f) != len(head):
            raise RequestFailed(f"{antigen}: line {n} has {len(f)} of {len(head)} columns")
        try:
            rows[f[0]] = {"average": float(f[1]), "scores": [float(x) for x in f[2:-1]],
                          "string": float(f[-1])}
        except ValueError:
            raise RequestFailed(f"{antigen}: line {n} is not numeric") from None
    try:                                        # the file names neither assembly nor window
        listed = {i for ids in antigen_experiments(antigen, genome, cache).values() for i in ids}
    except NotFound:
        raise RequestFailed(f"{antigen}: target table downloaded, but the antigen list has no "
                            f"{genome} experiments for it, so its assembly cannot be confirmed") from None
    stray = [c for c in experiments if c.split("|")[0] not in listed]
    if stray:
        raise RequestFailed(f"{antigen}: columns not listed for {genome}: {stray[:3]}")
    return experiments, rows


ANTIGEN_HEADER = ["Genome", "Antigen_class", "Antigen", "Num_data", "ID"]


def _parse_antigen_list(body):
    try:
        lines = body.decode("utf-8").splitlines()
    except UnicodeDecodeError:
        raise RequestFailed("antigenList.tab is not UTF-8") from None
    if not lines or lines[0].split("\t") != ANTIGEN_HEADER:
        raise RequestFailed("antigenList.tab: unexpected header")
    rows = []
    for n, line in enumerate(lines[1:], 2):
        f = line.split("\t")
        if len(f) != 5 or f[0] not in GENOMES:
            raise RequestFailed(f"antigenList.tab line {n}: malformed")
        ids = f[4].split(",")
        if not f[3].isdigit() or int(f[3]) != len(ids) or not all(TRACK_ID.match(i) for i in ids):
            raise RequestFailed(f"antigenList.tab line {n}: count or ids do not agree")
        rows.append((f[0], f[1], f[2], ids))
    if len(rows) < 1000:
        raise RequestFailed(f"antigenList.tab: only {len(rows)} rows")
    return rows


def antigen_experiments(antigen, genome, cache="chip-atlas-cache"):
    """Experiment ids for one antigen (exact, case-sensitive) on one genome, per antigen class."""
    _check(genome=genome)
    os.makedirs(cache, exist_ok=True)
    rows = _cached(f"{DATA}/metadata/antigenList.tab", os.path.join(cache, "antigenList.tab"),
                   _parse_antigen_list, timeout=600)
    hits = {cls: ids for g, cls, ag, ids in rows if g == genome and ag == antigen}
    if not hits:                                # a cached list may predate the antigen: refetch once
        rows = _cached(f"{DATA}/metadata/antigenList.tab", os.path.join(cache, "antigenList.tab"),
                       _parse_antigen_list, timeout=600, refresh=True)
        hits = {cls: ids for g, cls, ag, ids in rows if g == genome and ag == antigen}
    if not hits:
        raise NotFound(f"no {genome} experiments for antigen {antigen!r} (names are exact and case-sensitive)")
    return hits
PYEOF
fi
python3 -c "import chipatlas; print('chipatlas helper ready')"
```

## Look up an experiment

```python
import chipatlas as ca

rec = ca.experiment("SRX018625", "hg38")
print(rec["agClass"], "|", rec["agSubClass"], "|", rec["clClass"], "|", rec["clSubClass"])
print(rec["title"])
print(ca.read_info(rec))
try:
    ca.experiment("SRX018625", "mm10")
except ca.NotFound as e:
    print("NotFound:", e)
```

```text
TFs and others | HNF4A | Liver | Hep G2
GSM469863: HNF4a Fdomain ChIPSeq
{'reads': 9231367, 'mapped_pct': 94.3, 'duplicate_pct': 3.1, 'peaks_q05': 6122}
NotFound: SRX018625 has no mm10 processing; it has ['hg19', 'hg38']
```

`attributes` holds the submitter's original key=value pairs, tab-separated; `clSubClassInfo`
holds the curated cell-type description. Join on `expid` and `genome`, never on `title`.

## Peak calls

```python
import chipatlas as ca

info = ca.read_info(ca.experiment("SRX018625", "hg38"))
p05 = ca.peaks("SRX018625", "hg38", "05", expected=info["peaks_q05"])
p20 = ca.peaks("SRX018625", "hg38", "20")
print(len(p05), "peaks at q<1e-5 (readInfo says", info["peaks_q05"], ")")
print(len(p20), "peaks at q<1e-20; weakest -log10 q:", min(r[6] for r in p20))   # no metadata count for 20
print(p05[0])
```

```text
6122 peaks at q<1e-5 (readInfo says 6122 )
710 peaks at q<1e-20; weakest -log10 q: 24.24629
('chr1', 10047, 10238, 125, 9.88701, 16.44158, 12.57274, 111)
```

Each row is (chrom, start, end, score, fold enrichment, −log10 p, −log10 q, summit offset).
Coordinates are 0-based half-open, in the named assembly. The three thresholds are separate MACS2
calls; a q < 1e-20 peak is not guaranteed to have the same boundaries as its q < 1e-5 counterpart.

## Target genes and colocalization

A target-gene table lists, for one antigen and assembly, each protein-coding gene (UCSC refFlat
TSSs) against every `TFs and others` experiment for that antigen, using peaks at q < 1e-5. Each
cell is the highest MACS2 score among that experiment's peaks within ±1, ±5 or ±10 kb of the TSS,
and 0 when it has none there (ChIP-Atlas documentation, section 5). `Average` is the mean of those
cells over all the experiments, zeros included; this was checked on all 13,902 genes of the hg38
HNF4A ±1 kb table. The last column, `STRING`, is a STRING v10 action score: it is non-zero only
when STRING records the antigen's protein acting on the gene's expression (mode `expression`,
antigen as the acting partner). It is a protein-association score, not a binding measurement, and
it is not part of `Average`.

The file names neither its assembly nor its window, which come only from the URL. The helper
checks that the table has gene rows and that every experiment column is listed for this antigen on
this assembly in the antigen list (which it downloads once and caches). It cannot check the window
from the content.

```python
import chipatlas as ca

experiments, genes = ca.target_genes("HNF4A", "hg38", distance=1)
print(len(genes), "genes x", len(experiments), "experiments")
print("SRX018625|Hep_G2" in experiments)
top = sorted(genes.items(), key=lambda kv: -kv[1]["average"])[:5]
print([(g, round(v["average"], 1)) for g, v in top])
```

```text
13902 genes x 80 experiments
True
[('MIA2', 1051.3), ('HAAO', 811.6), ('IQANK1', 733.8), ('FAM83H', 733.8), ('PKP4', 710.3)]
```

Colocalization tables follow the same pattern at
`https://chip-atlas.dbcls.jp/data/<genome>/colo/<antigen>.<cell type class>.tsv`, with spaces in the
class name replaced by underscores. `analysisList.tab` lists which antigens have target-gene and
colocalization tables. This skill does not parse colocalization tables.

## Enrichment Analysis and Diff Analysis

Both run as jobs on DDBJ's supercomputer through its WABI service
(`https://dtn1.ddbj.nig.ac.jp/wabi/chipatlas/`), as documented in the ChIP-Atlas wiki pages
"Perform Enrichment Analysis programmatically" and "Perform Diff Analysis Programmatically". A POST
returns a `requestId`; status is at `<requestId>?info=status&format=text`, and results are at
`<requestId>?info=result&format=tsv`.

**Not verified here.** On 2026-12-14 two submissions were accepted with a `requestId`. One was the
maintainers' own smoke-test payload. Both stayed at `status: not-found` for ten minutes and never
produced a result, although `https://chip-atlas.org/wabi_endpoint_status` answered `chipatlas`.
The service has scheduled outages, which the home page announces. This skill ships no code for it.
To use it, follow the wiki, poll status rather than the result URL, and treat a missing result as
"not run", never as "no enrichment".

## Get the files

Per-experiment files, where `<genome>` is an assembly and `<id>` an experiment id:

| File | URL |
|---|---|
| Peaks, q < 1e-5 / 1e-10 / 1e-20 | `https://chip-atlas.dbcls.jp/data/<genome>/eachData/bed05/<id>.05.bed` (`bed10`/`.10`, `bed20`/`.20`) |
| Coverage, ChIP/ATAC/DNase-seq (RPM BigWig) | `https://chip-atlas.dbcls.jp/data/<genome>/eachData/bw/<id>.bw` |
| Bisulfite-seq methylation rate / coverage | `…/eachData/bs/methyl/<id>.methyl.bw`, `…/eachData/bs/cover/<id>.cover.bw` |
| Target genes | `https://chip-atlas.dbcls.jp/data/<genome>/target/<antigen>.<1,5,10>.tsv` |

Metadata tables, in `https://chip-atlas.dbcls.jp/data/metadata/`. Sizes measured 2026-12-14; all
were last modified 2026-12-05.

| Table | Size | Contents |
|---|---|---|
| `antigenList.tab` | 11 MB | assembly, antigen class, antigen, count, experiment ids |
| `celltypeList.tab` | 11 MB | assembly, cell-type class, cell type, count, experiment ids |
| `analysisList.tab` | 0.2 MB | antigens with target-gene and colocalization tables |
| `fileList.tab` | 136 MB | assembled Peak Browser files and the experiments in each |
| `experimentList.tab` | 390 MB | one row per experiment and assembly, all metadata |

The "lighter" all-peaks files (`…/<genome>/allPeaks_light/allPeaks_light.<genome>.05.bed.gz`, five
columns: chrom, start, end, experiment id, score) are large: 27.9 GB for hg38 at q < 1e-5. Prefer
per-experiment files selected through the lists.

To find experiments for an antigen, use the antigen list. The helper downloads it once (85 s at the
data host's speed on 2026-12-14), checks every row's count against its id list, and caches it.

```python
import chipatlas as ca

hits = ca.antigen_experiments("HNF4A", "hg38")
print({cls: len(ids) for cls, ids in hits.items()})
print("SRX018625" in hits["TFs and others"])
try:
    ca.antigen_experiments("hnf4a", "hg38")
except ca.NotFound as e:
    print("NotFound:", e)
```

```text
{'TFs and others': 80}
True
NotFound: no hg38 experiments for antigen 'hnf4a' (names are exact and case-sensitive)
```

The 80 HNF4A experiments in the antigen list are the same 80 columns as the hg38 target-gene table.
Rows for `Annotation tracks` list track ids (`ATT…`), not experiments.

## Joining to other skills

- **`geo`**: resolve a GSM to its SRX before querying here, or go from an SRX back to its series.
  ChIP-Atlas titles start with the GSM.
- **`ena`**: raw reads for an experiment id, if you need to re-process.
- **`encode`**: ENCODE's own curated peaks. ChIP-Atlas also reprocesses ENCODE's SRA-deposited
  runs, so expect overlap and join on the experiment id.
- **`deeptools`**: profile and heatmap plots from the per-experiment BigWigs. Keep the assembly
  the same as the regions file.

## Try it

**Data:** live ChIP-Atlas (CC BY 4.0): the HNF4A ChIP-seq experiment SRX018625 in Hep G2 cells
(hg38), its peak files at two thresholds, the hg38 HNF4A target-gene table, the antigen list
(11 MB), and UCSC's hg38 `chrom.sizes`. Also an id that
was never issued, and stubbed responses for the failure paths. **Run:** the block writes its own
copy of the helper in a fresh directory and checks it; it takes a few minutes at the data host's
speed. **Expect:** the invariants hold across releases. The two dated counts are observed values;
a change there is drift to investigate, not a failure.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > chipatlas.py <<'PYEOF'
"""ChIP-Atlas client: experiment metadata, peak calls, target genes, antigen lists.

Standard library only. Every lookup ends one of three ways: a validated result, NotFound
(ChIP-Atlas has no such record or file), or RequestFailed (no usable answer).
"""
import hashlib, http.client, json, math, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

SITE = "https://chip-atlas.org"
DATA = "https://chip-atlas.dbcls.jp/data"
UA = "heurekaskills-chip-atlas/1.0 (+https://heurekaskills.com/chip-atlas/)"
UCSC = "https://hgdownload.soe.ucsc.edu/goldenPath/{g}/bigZips/{g}.chrom.sizes"

UCSC_GENOMES = {"hg38", "hg19", "mm10", "mm9", "rn6", "dm6", "dm3", "ce11", "ce10", "sacCer3"}
GENOMES = UCSC_GENOMES | {"TAIR12"}      # TAIR12 has no UCSC chrom.sizes: coordinates not bounds-checked
THRESHOLDS = {"05": 5, "10": 10, "20": 20}          # file suffix -> -log10(MACS2 q) must exceed this
DISTANCES = {1, 5, 10}                              # target genes: kb either side of the TSS
EXP_ID = re.compile(r"^[SED]RX\d+$")
TRACK_ID = re.compile(r"^(?:[SED]RX\d+|ATT[0-9A-Za-z]+)$")   # antigenList also lists annotation tracks (ATT...)
META_FIELDS = ("expid", "genome", "agClass", "agSubClass", "clClass", "clSubClass",
               "title", "attributes", "readInfo", "clSubClassInfo")


class NotFound(Exception):
    """ChIP-Atlas has no record or file for this query."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated body, or a body of the wrong shape."""


def _check(exp_id=None, genome=None, threshold=None):
    if exp_id is not None and not EXP_ID.match(exp_id):
        raise ValueError(f"not an SRA/ENA/DDBJ experiment id: {exp_id!r}")
    if genome is not None and genome not in GENOMES:
        raise ValueError(f"unknown genome assembly {genome!r}; one of {sorted(GENOMES)}")
    if threshold is not None and threshold not in THRESHOLDS:
        raise ValueError(f"threshold must be one of {sorted(THRESHOLDS)}, got {threshold!r}")


def fetch(url, data=None, tries=3, timeout=120, need_length=True):
    """Body of a 200 response. A 404 raises NotFound; anything else unusable raises RequestFailed.

    Every host used here sends Content-Length, so a response without one, or a shorter body,
    is treated as incomplete rather than accepted.
    """
    last = "no attempt"
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                if r.status != 200:
                    raise RequestFailed(f"{url}: HTTP {r.status}")
                body = r.read()
                size = r.headers.get("Content-Length")
                if size is None and need_length:
                    raise RequestFailed(f"{url}: no Content-Length, so truncation cannot be detected")
                if size is not None and int(size) != len(body):
                    raise http.client.IncompleteRead(body, int(size) - len(body))
                return body
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise NotFound(url) from None
            last = f"HTTP {e.code}"
            if e.code < 500 and e.code != 429:
                break
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = repr(e)
        time.sleep(2 ** attempt)
    raise RequestFailed(f"{url}: {last}")


def experiment(exp_id, genome):
    """The curated metadata of one experiment as processed against one genome assembly."""
    _check(exp_id, genome)
    body = fetch(f"{SITE}/data/exp_metadata.json?expid={urllib.parse.quote(exp_id)}")
    try:
        rows = json.loads(body)
    except ValueError:
        raise RequestFailed(f"{exp_id}: metadata is not JSON") from None
    if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
        raise RequestFailed(f"{exp_id}: metadata is not a list of records")
    if not rows:
        raise NotFound(f"{exp_id}: ChIP-Atlas has no record (it answers an unrecorded id with [])")
    for r in rows:
        missing = [k for k in META_FIELDS if not isinstance(r.get(k), str)]
        if missing:
            raise RequestFailed(f"{exp_id}: record lacks {missing}")
        if r["expid"] != exp_id:
            raise RequestFailed(f"asked for {exp_id}, got a record for {r['expid']}")
        if r["genome"] not in GENOMES:
            raise RequestFailed(f"{exp_id}: record has assembly {r['genome']!r}")
    match = [r for r in rows if r["genome"] == genome]
    if not match:
        raise NotFound(f"{exp_id} has no {genome} processing; it has {sorted(r['genome'] for r in rows)}")
    if len(match) > 1:
        raise RequestFailed(f"{exp_id}: {len(match)} records for {genome}")
    return match[0]


def read_info(record):
    """readInfo for ChIP/ATAC/DNase-seq: reads, % mapped, % duplicates, peaks at q < 1e-5."""
    parts = record["readInfo"].split(",")
    if len(parts) != 4:
        raise RequestFailed(f"readInfo has {len(parts)} fields: {record['readInfo']!r}")
    try:
        return {"reads": int(parts[0]), "mapped_pct": float(parts[1]),
                "duplicate_pct": float(parts[2]), "peaks_q05": int(parts[3])}
    except ValueError:
        raise RequestFailed(f"readInfo is not numeric: {record['readInfo']!r}") from None


def chrom_sizes(genome, cache="chip-atlas-cache"):
    """UCSC chromosome lengths for an assembly ChIP-Atlas shares with UCSC."""
    _check(genome=genome)
    if genome not in UCSC_GENOMES:
        raise ValueError(f"{genome} has no UCSC chrom.sizes")
    def parse(body):
        sizes = {}
        for line in body.decode("ascii").splitlines():
            f = line.split("\t")
            if len(f) != 2 or not f[1].isdigit():
                raise RequestFailed(f"{genome}.chrom.sizes: malformed line {line[:60]!r}")
            sizes[f[0]] = int(f[1])
        if len(sizes) < 3:
            raise RequestFailed(f"{genome}.chrom.sizes: only {len(sizes)} chromosomes")
        return sizes
    os.makedirs(cache, exist_ok=True)
    return _cached(UCSC.format(g=genome), os.path.join(cache, f"{genome}.chrom.sizes"), parse)


def _parse_peaks(body, exp_id, threshold, sizes=None, expected=None):
    """Validate a per-experiment MACS2 narrowPeak file; return its rows."""
    try:
        text = body.decode("ascii")
    except UnicodeDecodeError:
        raise RequestFailed(f"{exp_id}: peak file is not text") from None
    floor, prefix, out = THRESHOLDS[threshold], f"{exp_id}.{threshold}_peak_", []
    for n, line in enumerate(text.split("\n"), 1):
        if not line or line.startswith(("track", "browser", "#")):
            continue
        f = line.split("\t")
        if len(f) != 10:
            raise RequestFailed(f"peak line {n}: {len(f)} columns, expected 10")
        try:
            start, end, score, summit = int(f[1]), int(f[2]), int(f[4]), int(f[9])
            fold, p, q = float(f[6]), float(f[7]), float(f[8])
        except ValueError:
            raise RequestFailed(f"peak line {n}: non-numeric field") from None
        if not all(math.isfinite(x) for x in (fold, p, q)):
            raise RequestFailed(f"peak line {n}: non-finite value")
        if not f[0] or not 0 <= start < end or not f[3].startswith(prefix) or f[5] != ".":
            raise RequestFailed(f"peak line {n}: bad interval, name {f[3]!r} or strand {f[5]!r}")
        if not 0 <= summit < end - start:
            raise RequestFailed(f"peak line {n}: summit offset {summit} outside the interval")
        if sizes is not None and (f[0] not in sizes or end > sizes[f[0]]):
            raise RequestFailed(f"peak line {n}: {f[0]}:{end} is not inside this assembly")
        if q <= floor:                          # MACS2 keeps scores strictly above the cutoff
            raise RequestFailed(f"peak line {n}: -log10 q {q} not above the {threshold} threshold")
        out.append((f[0], start, end, score, fold, p, q, summit))
    if not out and expected != 0:
        raise RequestFailed(f"{exp_id}: no peak lines (pass expected=0 only if the metadata says no peaks)")
    if expected is not None and len(out) != expected:
        raise RequestFailed(f"{exp_id}: {len(out)} peaks, metadata reports {expected}")
    return out


def _cached(url, path, parse, timeout=120, refresh=False):
    """Reuse the cached copy only if its size and sha256 match the record made at download and it parses."""
    meta = path + ".json"
    if not refresh and os.path.exists(path) and os.path.exists(meta):
        try:
            with open(meta) as fh:
                rec = json.load(fh)
            with open(path, "rb") as fh:
                body = fh.read()
            if (rec["url"] == url and len(body) == rec["size"]
                    and hashlib.sha256(body).hexdigest() == rec["sha256"]):
                return parse(body)
        except (RequestFailed, ValueError, KeyError, TypeError, OSError):
            pass
    for stale in (path, meta):                  # missing, altered or unparsable: fetch again
        if os.path.exists(stale):
            os.remove(stale)
    body = fetch(url, timeout=timeout)
    rows = parse(body)
    d = os.path.dirname(path) or "."
    fd, tmp = tempfile.mkstemp(dir=d, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(body)
        os.replace(tmp, path)
        with open(meta, "w") as fh:
            json.dump({"url": url, "size": len(body), "sha256": hashlib.sha256(body).hexdigest()}, fh)
    except BaseException:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise
    return rows


def peaks(exp_id, genome, threshold="05", expected=None, cache="chip-atlas-cache"):
    """MACS2 peaks of one experiment at one q-value threshold, checked against the assembly.

    expected: the peak count the metadata reports (readInfo's last field is the 05 count);
    when given, a different count raises RequestFailed.
    """
    _check(exp_id, genome, threshold)
    sizes = chrom_sizes(genome, cache) if genome in UCSC_GENOMES else None
    os.makedirs(cache, exist_ok=True)
    return _cached(f"{DATA}/{genome}/eachData/bed{threshold}/{exp_id}.{threshold}.bed",
                   os.path.join(cache, f"{genome}.{exp_id}.{threshold}.bed"),
                   lambda body: _parse_peaks(body, exp_id, threshold, sizes, expected))


def target_genes(antigen, genome, distance=5, cache="chip-atlas-cache"):
    """Target-gene table: genes x experiments of MACS2 scores within +/- distance kb of each TSS."""
    _check(genome=genome)
    if distance not in DISTANCES:
        raise ValueError(f"distance must be one of {sorted(DISTANCES)}")
    body = fetch(f"{DATA}/{genome}/target/{urllib.parse.quote(antigen)}.{distance}.tsv")
    try:
        lines = body.decode("utf-8").splitlines()
    except UnicodeDecodeError:
        raise RequestFailed(f"{antigen}: target table is not text") from None
    if not lines:
        raise RequestFailed(f"{antigen}: empty target table")
    head = lines[0].split("\t")
    if head[:2] != ["Target_genes", f"{antigen}|Average"] or head[-1] != "STRING":
        raise RequestFailed(f"{antigen}: unexpected header {head[:2]} ... {head[-1:]}")
    experiments = head[2:-1]
    if not experiments or not all(EXP_ID.match(c.split("|")[0]) for c in experiments):
        raise RequestFailed(f"{antigen}: experiment columns are not experiment ids")
    rows = {}
    if len(lines) < 2:
        raise RequestFailed(f"{antigen}: target table has a header and no genes")
    for n, line in enumerate(lines[1:], 2):
        f = line.split("\t")
        if len(f) != len(head):
            raise RequestFailed(f"{antigen}: line {n} has {len(f)} of {len(head)} columns")
        try:
            rows[f[0]] = {"average": float(f[1]), "scores": [float(x) for x in f[2:-1]],
                          "string": float(f[-1])}
        except ValueError:
            raise RequestFailed(f"{antigen}: line {n} is not numeric") from None
    try:                                        # the file names neither assembly nor window
        listed = {i for ids in antigen_experiments(antigen, genome, cache).values() for i in ids}
    except NotFound:
        raise RequestFailed(f"{antigen}: target table downloaded, but the antigen list has no "
                            f"{genome} experiments for it, so its assembly cannot be confirmed") from None
    stray = [c for c in experiments if c.split("|")[0] not in listed]
    if stray:
        raise RequestFailed(f"{antigen}: columns not listed for {genome}: {stray[:3]}")
    return experiments, rows


ANTIGEN_HEADER = ["Genome", "Antigen_class", "Antigen", "Num_data", "ID"]


def _parse_antigen_list(body):
    try:
        lines = body.decode("utf-8").splitlines()
    except UnicodeDecodeError:
        raise RequestFailed("antigenList.tab is not UTF-8") from None
    if not lines or lines[0].split("\t") != ANTIGEN_HEADER:
        raise RequestFailed("antigenList.tab: unexpected header")
    rows = []
    for n, line in enumerate(lines[1:], 2):
        f = line.split("\t")
        if len(f) != 5 or f[0] not in GENOMES:
            raise RequestFailed(f"antigenList.tab line {n}: malformed")
        ids = f[4].split(",")
        if not f[3].isdigit() or int(f[3]) != len(ids) or not all(TRACK_ID.match(i) for i in ids):
            raise RequestFailed(f"antigenList.tab line {n}: count or ids do not agree")
        rows.append((f[0], f[1], f[2], ids))
    if len(rows) < 1000:
        raise RequestFailed(f"antigenList.tab: only {len(rows)} rows")
    return rows


def antigen_experiments(antigen, genome, cache="chip-atlas-cache"):
    """Experiment ids for one antigen (exact, case-sensitive) on one genome, per antigen class."""
    _check(genome=genome)
    os.makedirs(cache, exist_ok=True)
    rows = _cached(f"{DATA}/metadata/antigenList.tab", os.path.join(cache, "antigenList.tab"),
                   _parse_antigen_list, timeout=600)
    hits = {cls: ids for g, cls, ag, ids in rows if g == genome and ag == antigen}
    if not hits:                                # a cached list may predate the antigen: refetch once
        rows = _cached(f"{DATA}/metadata/antigenList.tab", os.path.join(cache, "antigenList.tab"),
                       _parse_antigen_list, timeout=600, refresh=True)
        hits = {cls: ids for g, cls, ag, ids in rows if g == genome and ag == antigen}
    if not hits:
        raise NotFound(f"no {genome} experiments for antigen {antigen!r} (names are exact and case-sensitive)")
    return hits
PYEOF
python3 -I - <<'EOF'
import email.message, io, sys, urllib.error
sys.path.insert(0, ".")
import chipatlas as ca

def check(ok, msg):
    if not ok:
        sys.exit(f"FAIL: {msg}")
    print("ok  ", msg)

def raises(exc, fn, msg, text=None):
    try:
        fn()
    except exc as e:
        check(text is None or text in str(e), f"{msg} ({type(e).__name__})")
        return
    except Exception as e:
        sys.exit(f"FAIL: {msg}: raised {type(e).__name__}: {e}")
    sys.exit(f"FAIL: {msg}: nothing raised")

# --- live invariants ---
rec = ca.experiment("SRX018625", "hg38")
check((rec["expid"], rec["genome"], rec["agClass"], rec["agSubClass"], rec["clSubClass"])
      == ("SRX018625", "hg38", "TFs and others", "HNF4A", "Hep G2"), "SRX018625 is HNF4A in Hep G2 on hg38")
raises(ca.NotFound, lambda: ca.experiment("SRX018625", "mm10"), "an assembly it was not processed against", "['hg19', 'hg38']")
raises(ca.NotFound, lambda: ca.experiment("SRX999999999", "hg38"), "an id ChIP-Atlas never recorded", "has no record")
raises(ValueError, lambda: ca.peaks("SRX018625", "GRCh38", "05"), "an assembly name ChIP-Atlas does not use")
raises(ValueError, lambda: ca.peaks("SRX018625", "hg38", "07"), "a threshold that does not exist")
p05 = ca.peaks("SRX018625", "hg38", "05", expected=ca.read_info(rec)["peaks_q05"])
p20 = ca.peaks("SRX018625", "hg38", "20")
check(len(p05) > 1000, "q<1e-5 peak count equals readInfo's count, and is non-trivial")
check(0 < len(p20) < len(p05) and min(r[6] for r in p20) > 20, "q<1e-20 peaks are fewer and all have -log10 q > 20")
raises(ca.RequestFailed, lambda: ca.peaks("SRX018625", "hg38", "05", expected=len(p05) + 1), "a peak count that disagrees with the metadata")
raises(ca.NotFound, lambda: ca.peaks("SRX999999999", "hg38", "05"), "a peak file that does not exist")
exps, genes = ca.target_genes("HNF4A", "hg38", 1)
check("SRX018625|Hep_G2" in exps, "SRX018625 is a column of the HNF4A target-gene table")
check(len(genes) > 10000, "the target-gene table has more than 10,000 genes")
check(all(abs(sum(v["scores"]) / len(v["scores"]) - v["average"]) < 0.005 for v in genes.values()),
      "every gene's Average is the mean of its experiment scores, zeros included")
check(any(v["average"] > 0 for v in genes.values()) and any(0 in v["scores"] for v in genes.values()),
      "the table has bound genes and experiments with no peak near a gene")
hits = ca.antigen_experiments("HNF4A", "hg38")
check(set(hits) == {"TFs and others"} and "SRX018625" in hits["TFs and others"], "the antigen list has SRX018625 under HNF4A")
check(set(hits["TFs and others"]) == {c.split("|")[0] for c in exps},
      "the antigen list's HNF4A experiments are exactly the target table's columns")
print(f"observed 2026-12-14: {len(p05)} peaks at 05 and {len(p20)} at 20 for SRX018625; "
      f"{len(genes)} genes x {len(exps)} experiments for HNF4A (6122, 710, 13902 x 80 then)")

# --- failure paths, with stubbed responses ---
real_urlopen = ca.urllib.request.urlopen
class Reply(io.BytesIO):
    def __init__(self, body, status=200, length=None):
        super().__init__(body); self.status = status
        self.headers = email.message.Message()
        if length != "omit":
            self.headers["Content-Length"] = str(len(body) if length is None else length)
    def __enter__(self): return self
    def __exit__(self, *a): self.close()
def stub(body=b"", status=200, length=None, http_error=None):
    def fake(req, timeout=None):
        if http_error:
            raise urllib.error.HTTPError(req.full_url, http_error, "stub", None, io.BytesIO(b""))
        return Reply(body, status, length)
    ca.urllib.request.urlopen = fake
ca.time.sleep = lambda s: None
good = (b'[{"expid":"SRX018625","genome":"hg38","agClass":"TFs and others","agSubClass":"HNF4A",'
        b'"clClass":"Liver","clSubClass":"Hep G2","title":"t","attributes":"a","readInfo":"1,2,3,4",'
        b'"clSubClassInfo":"c"}]')
stub(good); check(ca.experiment("SRX018625", "hg38")["agSubClass"] == "HNF4A", "stub: a well-formed record is accepted")
stub(http_error=503); raises(ca.RequestFailed, lambda: ca.experiment("SRX018625", "hg38"), "stub: HTTP 503 after retries")
stub(good, length=len(good) + 50); raises(ca.RequestFailed, lambda: ca.experiment("SRX018625", "hg38"), "stub: a truncated body")
stub(good, length="omit"); raises(ca.RequestFailed, lambda: ca.experiment("SRX018625", "hg38"), "stub: a body without Content-Length", "Content-Length")
stub(b"<html>maintenance</html>"); raises(ca.RequestFailed, lambda: ca.experiment("SRX018625", "hg38"), "stub: an HTML page instead of JSON")
stub(b"{}"); raises(ca.RequestFailed, lambda: ca.experiment("SRX018625", "hg38"), "stub: an object instead of a list")
stub(good.replace(b"SRX018625", b"SRX018626")); raises(ca.RequestFailed, lambda: ca.experiment("SRX018625", "hg38"), "stub: a record for another experiment")
stub(good.replace(b'"readInfo":"1,2,3,4",', b"")); raises(ca.RequestFailed, lambda: ca.experiment("SRX018625", "hg38"), "stub: a record missing a field")
row = "chr1\t10\t20\tSRX018625.05_peak_1\t125\t.\t9.8\t16.4\t12.5\t5"
check(len(ca._parse_peaks(row.encode(), "SRX018625", "05")) == 1, "stub: a well-formed peak line is accepted")
raises(ca.RequestFailed, lambda: ca._parse_peaks(row.rsplit("\t", 1)[0].encode(), "SRX018625", "05"), "stub: a 9-column peak line")
raises(ca.RequestFailed, lambda: ca._parse_peaks(row.replace("12.5", "4.2").encode(), "SRX018625", "05"), "stub: a peak below the file's threshold")
raises(ca.RequestFailed, lambda: ca._parse_peaks(row.replace("SRX018625.05", "SRX018626.05").encode(), "SRX018625", "05"), "stub: a peak named for another experiment")
raises(ca.RequestFailed, lambda: ca._parse_peaks(row.replace("12.5", "5.0").encode(), "SRX018625", "05"), "stub: a peak exactly at the threshold")
raises(ca.RequestFailed, lambda: ca._parse_peaks(row.replace("12.5", "nan").encode(), "SRX018625", "05"), "stub: a non-finite -log10 q")
raises(ca.RequestFailed, lambda: ca._parse_peaks(row.replace("\t.\t", "\t+\t").encode(), "SRX018625", "05"), "stub: a strand other than '.'")
raises(ca.RequestFailed, lambda: ca._parse_peaks(row.replace("\t5", "\t50").encode(), "SRX018625", "05"), "stub: a summit outside the interval")
sizes = ca.chrom_sizes("hg38")
raises(ca.RequestFailed, lambda: ca._parse_peaks(row.replace("\t20\t", f"\t{sizes['chr1'] + 10}\t").encode(), "SRX018625", "05", sizes), "stub: a peak past the end of hg38 chr1")
check(len(ca._parse_peaks(("track type=narrowPeak\n" + row).encode(), "SRX018625", "05", sizes)) == 1, "stub: a UCSC track line is skipped")
raises(ca.RequestFailed, lambda: ca._parse_peaks(b"", "SRX018625", "05"), "stub: a zero-byte peak file")
check(ca._parse_peaks(b"", "SRX018625", "05", expected=0) == [], "stub: a zero-byte file is accepted only when the metadata says no peaks")
raises(ca.RequestFailed, lambda: ca._parse_peaks(b"\n\n", "SRX018625", "05"), "stub: a blank peak file")
raises(ca.RequestFailed, lambda: ca._parse_peaks(b"track type=narrowPeak\n", "SRX018625", "05"), "stub: a peak file with only a track line")
stub(good.replace(b'"genome":"hg38"', b'"genome":""')); raises(ca.RequestFailed, lambda: ca.experiment("SRX018625", "hg38"), "stub: a record with a blank assembly")
stub(b"Target_genes\tHNF4A|Average\tSRX018625|Hep_G2\tSTRING\n"); raises(ca.RequestFailed, lambda: ca.target_genes("HNF4A", "hg38", 1), "stub: a header-only target table", "no genes")
stub(b"Target_genes\tHNF4A|Average\tSRX018625|Hep_G2\tSRX0000001|Other\tSTRING\nALB\t5\t10\t0\t0\n")
raises(ca.RequestFailed, lambda: ca.target_genes("HNF4A", "hg38", 1), "stub: a target-table column not listed for this assembly", "not listed for hg38")
real_ae = ca.antigen_experiments
def no_antigen(*a, **k): raise ca.NotFound("stub")
ca.antigen_experiments = no_antigen
stub(b"Target_genes\tHNF4A|Average\tSRX018625|Hep_G2\tSTRING\nALB\t10\t10\t0\n")
raises(ca.RequestFailed, lambda: ca.target_genes("HNF4A", "hg38", 1), "stub: a table whose assembly cannot be confirmed is not NotFound", "cannot be confirmed")
ca.antigen_experiments = real_ae
lst = "Genome\tAntigen_class\tAntigen\tNum_data\tID\n" + "hg38\tHistone\tH3K4me3\t2\tSRX1,SRX2\n" * 1000
check(len(ca._parse_antigen_list(lst.encode())) == 1000, "stub: a well-formed antigen list is accepted")
raises(ca.RequestFailed, lambda: ca._parse_antigen_list(lst.replace("\t2\t", "\t3\t").encode()), "stub: an antigen-list count that disagrees with its ids")
ca.urllib.request.urlopen = real_urlopen
ca.peaks("SRX018625", "hg38", "05")        # the mismatched-count check above evicted the cached copy
path = "chip-atlas-cache/hg38.SRX018625.05.bed"
body = open(path, "rb").read(); lines = body.splitlines(keepends=True)
open(path, "wb").write(b"".join(lines[: len(lines) // 2]))   # cut at a line boundary: still parses
check(len(ca.peaks("SRX018625", "hg38", "05")) == len(p05) and len(open(path, "rb").read()) == len(body),
      "a cached peak file cut short at a line boundary is fetched again")
first = lines[0].split(b"\t"); altered = b"\t".join([first[0], str(int(first[1]) + 1).encode()] + first[2:])
open(path, "wb").write(altered + body[len(lines[0]):])           # same size, one coordinate changed
check(len(open(path, "rb").read()) == len(body) and ca.peaks("SRX018625", "hg38", "05")[0] == p05[0],
      "a same-size altered cache is caught by its sha256 and fetched again")
import json, os, shutil, hashlib
h19 = ca.chrom_sizes("hg19")                 # keep only hg38 peaks that would also parse as hg19
kept = b"".join(l for l in open(path, "rb").read().splitlines(keepends=True)
                if l.split(b"\t")[0].decode() in h19 and int(l.split(b"\t")[2]) <= h19[l.split(b"\t")[0].decode()])
open("chip-atlas-cache/hg19.SRX018625.05.bed", "wb").write(kept)
json.dump({"url": ca.DATA + "/hg38/eachData/bed05/SRX018625.05.bed", "size": len(kept), "sha256": hashlib.sha256(kept).hexdigest()},
          open("chip-atlas-cache/hg19.SRX018625.05.bed.json", "w"))   # an intact pair, filed under the wrong name
ca.peaks("SRX018625", "hg19", "05")
check(json.load(open("chip-atlas-cache/hg19.SRX018625.05.bed.json"))["url"].endswith("/hg19/eachData/bed05/SRX018625.05.bed"),
      "an hg38 file misplaced under the hg19 name is not served; hg19 is fetched")
os.makedirs("stale-cache", exist_ok=True)
stale = ("Genome\tAntigen_class\tAntigen\tNum_data\tID\n" + "hg38\tHistone\tH3K4me3\t1\tSRX1\n" * 1000).encode()
open("stale-cache/antigenList.tab", "wb").write(stale)
json.dump({"url": ca.DATA + "/metadata/antigenList.tab", "size": len(stale), "sha256": hashlib.sha256(stale).hexdigest()},
          open("stale-cache/antigenList.tab.json", "w"))
check("SRX018625" in ca.antigen_experiments("HNF4A", "hg38", cache="stale-cache")["TFs and others"],
      "a cached antigen list that lacks the antigen is downloaded again before NotFound")
print("all checks passed")
EOF
```

## Sources

- Oki S, et al. ChIP-Atlas: a data-mining suite powered by full integration of public ChIP-seq
  data. *EMBO Rep* 2018. PMID 30413482.
- Zou Z, et al. ChIP-Atlas 2021 update. *Nucleic Acids Res* 2022. PMID 35325188.
- Zou Z, et al. ChIP-Atlas 3.0. *Nucleic Acids Res* 2024. PMID 38749504.
- ChIP-Atlas documentation: https://github.com/inutano/chip-atlas/wiki
- ChIP-Atlas source (MIT): https://github.com/inutano/chip-atlas
