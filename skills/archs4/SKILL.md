---
name: archs4
description: Read uniformly aligned human and mouse RNA-seq gene counts from ARCHS4 (GEO/SRA samples, one kallisto pipeline) by GEO sample id, without downloading the 50–64 GB HDF5 files — remote range reads of a pinned release, plus the metadata search API. Data are CC BY-NC-SA 4.0 (non-commercial; commercial use needs a licence from Mount Sinai).
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [rna-seq, transcriptomics, public-data, geo, sra]
covers: [archs4, maayan lab, gene expression, bulk rna-seq, gene counts, read counts, kallisto, geo, sra, gsm, gse, human, mouse, hdf5, h5py, remote hdf5, range requests, ensembl gene id, gene symbol, sample metadata, expression matrix, uniform reprocessing, recount3 alternative]
papers: [PMID:29636450]
access: [open]
datasets: [https://archs4.org/api/versionfile, "https://maayanlab.cloud/sigpy/meta/quicksearch?query=liver&species=human", https://s3.amazonaws.com/mssm-data/human_gene_v2.6.h5]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: ARCHS4 human gene-level release 2.6 (human_gene_v2.6.h5, ETag 2b056308b0986f1a26d5dca4d85d9045-5963, 50,012,896,427 bytes, created 12/19/2024) read remotely from s3.amazonaws.com/mssm-data / archs4.org/api/versionfile and maayanlab.cloud/sigpy quicksearch on 2026-12-14 / Python 3.14 with h5py 3.16, fsspec 2026.9, aiohttp, numpy 2.5 / macOS
  executed: 7
  unverified: 0
---

# ARCHS4 — uniformly aligned GEO RNA-seq, read by sample

ARCHS4 realigns the human and mouse bulk RNA-seq samples deposited in GEO/SRA with one
pipeline (kallisto against Ensembl 107) and publishes the gene and transcript counts as
large HDF5 files, one per species and level, together with each sample's GEO metadata. The
value is the same as recount3's: counts from a 2012 study and a 2026 study come out of the
same aligner and annotation, so they can sit in one matrix.

**Data terms: CC BY-NC-SA 4.0, non-commercial only.** The ARCHS4 terms of use (archs4.org,
"Terms of use") say the expression files are available under Creative Commons
Attribution-NonCommercial-ShareAlike 4.0 — the link points to `by-nc-sa/4.0` even though the
link text reads "Attribution 4.0" — that "all data is free to use for non-commercial
purposes", and that commercial use needs a licence from Mount Sinai Innovation Partners
(https://www.ip.mountsinai.org/). Take the stricter reading: **non-commercial, share-alike,
attribution**. The source code (archs4py, the pipeline) is Apache-2.0. No account or key is
needed to read the files. Cite Lachmann et al. 2018 (PMID 29636450).

**When to use this rather than a neighbour:**

- `recount3` — the other uniform reprocessing of SRA (STAR coverage sums, also GTEx and
  TCGA). Public domain. Prefer it when the licence matters or you need junctions and exons.
  ARCHS4 adds kallisto gene counts for a larger and more recent set of GEO samples, with GEO
  metadata in the same file.
- `geo` — the deposits themselves: series matrices, supplementary files, the submitters' own
  processed counts in whatever pipeline they used.
- `gtex` — normal-tissue expression from one consortium with controlled donor metadata.
- `cellxgene-census` — single-cell data. ARCHS4's files are bulk RNA-seq; they carry a
  `singlecellprobability` per sample so you can exclude likely single-cell runs.

## The files and their size

| release | human gene file | samples | mouse gene file | samples |
|---|---|---|---|---|
| 2.6 (pinned here, created 2024-12-19) | 50.0 GB | 922,906 | — | — |
| latest (2026-11-06) | 64.4 GB | 1,133,451 | 51.5 GB | 1,241,716 |

Transcript-level files are 120–200 GB; the TPM files up to 396 GB. Figures are from
`https://archs4.org/api/versionfile` and HTTP `HEAD` on 2026-12-14.

**Do not download a whole file to look at a few samples.** On 2026-12-14 a 50 MB range from
`s3.amazonaws.com/mssm-data` arrived at about 0.1 MB/s, which puts the full 50 GB file at
days. The skill reads only what it needs through HTTP range requests instead; see the next
section for the costs.

**Pin a release by URL and ETag.** `human_gene_v2.latest.h5` is replaced every few months
under the same name, and on 2026-12-14 the version API listed 11 successive human
`2.latest` gene files since January 2025. This page pins `human_gene_v2.6.h5` (ETag
`2b056308b0986f1a26d5dca4d85d9045-5963`, 50,012,896,427 bytes), so the values below stay
true. The helper refuses a file whose ETag, size or internal `meta/info/version` differs from
what you pinned.

### What is inside one gene-level file

| path | shape (v2.6) | what it is |
|---|---|---|
| `data/expression` | 67,186 genes × 922,906 samples, uint32 | read counts, gzip chunks of 2,000 genes × 1 sample |
| `meta/genes/ensembl_gene` | 67,186 | Ensembl gene id (no version suffix) — **join on this** |
| `meta/genes/symbol` | 67,186 | gene symbol (not unique; do not join on it) |
| `meta/samples/geo_accession` | 922,906 | GSM id, unique per file — **select samples on this** |
| `meta/samples/series_id` | 922,906 | GSE id(s) |
| `meta/samples/*` | 922,906 each | 30 GEO fields: title, source_name_ch1, characteristics_ch1, singlecellprobability, … |
| `meta/info/version` | scalar | the release, e.g. `2.6` |

The chunk shape decides what is cheap: **one sample (a column) is ~34 small chunks; one gene
across all samples is 922,906 chunks.** Read by sample, never by gene, over the network.

## Read counts for GEO samples

The helper is standard Python plus `h5py`, `fsspec`, `aiohttp` and `numpy`.

```bash
python3 -m pip install --quiet "h5py>=3.10" "fsspec>=2024.1" aiohttp "numpy>=1.24"
python3 -c "import h5py, fsspec, aiohttp, numpy; print('h5py', h5py.__version__, '| fsspec', fsspec.__version__)"
```

Save the helper as `archs4.py`:

```bash
cat > archs4.py <<'PYEOF'
"""ARCHS4: the version list, the metadata search API, and remote reads of a pinned gene-level HDF5 file."""
import http.client, json, re, socket, time, urllib.error, urllib.parse, urllib.request

VERSIONS = "https://archs4.org/api/versionfile"
SEARCH = "https://maayanlab.cloud/sigpy/meta/quicksearch"
UA = {"User-Agent": "heurekaskills-archs4/1.0 (python urllib)"}
GSM = re.compile(r"GSM\d+\Z")

# The pinned release. Change all four together, or not at all.
HUMAN_V26 = dict(url="https://s3.amazonaws.com/mssm-data/human_gene_v2.6.h5",
                 etag='"2b056308b0986f1a26d5dca4d85d9045-5963"', size=50012896427, version="2.6")


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated or malformed body, or a file that is not the pinned one."""


def _open(req, tries=3):
    last = None
    for attempt in range(tries):
        try:
            r = urllib.request.urlopen(req, timeout=120)
            if r.status != 200:
                raise RequestFailed(f"HTTP {r.status} for {req.full_url}")
            return r
        except urllib.error.HTTPError as e:
            last = RequestFailed(f"HTTP {e.code} for {req.full_url}")
            if e.code < 500:
                raise last
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError) as e:
            last = RequestFailed(f"{type(e).__name__} for {req.full_url}: {e}")
        time.sleep(2 * (attempt + 1))
    raise last


def get_json(url):
    with _open(urllib.request.Request(url, headers=UA)) as r:
        try:
            body = r.read()
            n = r.headers.get("Content-Length")
            if n is not None and len(body) != int(n):
                raise RequestFailed(f"short body for {url}")
            return json.loads(body.decode("utf-8"))
        except (ValueError, UnicodeDecodeError, http.client.HTTPException) as e:
            raise RequestFailed(f"bad JSON from {url}: {e}") from None


def versions():
    """Every published file: species, level, version, sample count, size, sha1, date."""
    d = get_json(VERSIONS)
    rows = d.get("versionfiles") if isinstance(d, dict) else None
    need = {"species", "data_level", "version_major", "version_minor", "samples", "file_size", "checksum", "timestamp"}
    if not isinstance(rows, list) or not rows or not all(isinstance(x, dict) and need <= x.keys() for x in rows):
        raise RequestFailed("versionfile: unexpected shape")
    return rows


def search(query, species):
    """GSM ids whose GEO metadata matches a free-text query, in the *latest* release.
    Returns (gsms, series_count). An empty list is a real 'no match'; anything malformed raises."""
    if species not in ("human", "mouse"):
        raise ValueError("species must be 'human' or 'mouse'")
    d = get_json(SEARCH + "?" + urllib.parse.urlencode({"query": query, "species": species}))
    s = d.get("samples") if isinstance(d, dict) else None
    if (not isinstance(s, list) or not all(isinstance(x, str) and GSM.match(x) for x in s)
            or not isinstance(d.get("series_count"), int) or d.get("species") != species):
        raise RequestFailed("quicksearch: unexpected shape")
    if len(set(s)) != len(s):
        raise RequestFailed("quicksearch: duplicate GSM ids")
    if bool(s) != (d["series_count"] > 0):
        raise RequestFailed("quicksearch: samples and series_count disagree")
    return s, d["series_count"]


class Matrix:
    """A pinned ARCHS4 gene-level file, read remotely. Two file handles: large blocks for the
    metadata arrays, 64 KB blocks for expression columns (one column is ~34 small chunks)."""

    def __init__(self, pin=HUMAN_V26):
        import aiohttp, fsspec, h5py
        head = _open(urllib.request.Request(pin["url"], method="HEAD", headers=UA))
        etag, size = head.headers.get("ETag"), head.headers.get("Content-Length")
        head.close()
        if etag != pin["etag"] or size is None or int(size) != pin["size"]:
            raise RequestFailed(f"not the pinned file: ETag {etag}, size {size}")
        fs = fsspec.filesystem("http", client_kwargs={"timeout": aiohttp.ClientTimeout(total=180)})
        try:
            self._mh = fs.open(pin["url"], "rb", block_size=8 * 2**20, cache_type="blockcache")
            self._dh = fs.open(pin["url"], "rb", block_size=64 * 2**10, cache_type="blockcache")
            self.meta, self.data = h5py.File(self._mh, "r"), h5py.File(self._dh, "r")
            v = self.meta["meta/info/version"][()]
            v = v.decode() if isinstance(v, bytes) else str(v)
            if v != pin["version"]:
                raise RequestFailed(f"file says version {v}, pinned {pin['version']}")
            self.genes = [g.decode() for g in self.meta["meta/genes/ensembl_gene"][:]]
            self.symbols = [g.decode() for g in self.meta["meta/genes/symbol"][:]]
            gsm = [g.decode() for g in self.meta["meta/samples/geo_accession"][:]]
        except (OSError, KeyError, http.client.HTTPException, ValueError) as e:
            raise RequestFailed(f"reading {pin['url']}: {type(e).__name__}: {e}") from None
        n_genes, n_samples = self.data["data/expression"].shape
        if len(self.genes) != n_genes or len(self.symbols) != n_genes or len(gsm) != n_samples:
            raise RequestFailed("gene or sample axis does not match data/expression")
        self.index = {g: i for i, g in enumerate(gsm)}
        if len(self.index) != n_samples:
            raise RequestFailed("geo_accession is not unique")

    def locate(self, gsms):
        """Split GSM ids into {gsm: column} found in this release and a list not in it."""
        found = {g: self.index[g] for g in gsms if g in self.index}
        return found, [g for g in gsms if g not in self.index]

    def counts(self, gsms):
        """Counts for GSMs that are in the release: {gsm: numpy uint32 vector over self.genes}.
        Raises on any GSM not in this release (call locate() first to split them)."""
        import numpy as np
        found, missing = self.locate(gsms)
        if missing:
            raise KeyError(f"not in this release: {missing}")
        out = {}
        for g, i in found.items():
            try:
                col = self.data["data/expression"][:, i]
                check = self.meta["meta/samples/geo_accession"][i].decode()
            except (OSError, http.client.HTTPException, ValueError) as e:
                raise RequestFailed(f"reading column {i} ({g}): {e}") from None
            if check != g or col.shape != (len(self.genes),):
                raise RequestFailed(f"column {i} is not {g}")
            out[g] = np.asarray(col, dtype=np.uint32)
        return out

    def field(self, gsm, name):
        """One GEO metadata field for one sample (e.g. 'title', 'source_name_ch1', 'series_id')."""
        v = self.meta["meta/samples/" + name][self.index[gsm]]
        return v.decode() if isinstance(v, bytes) else v
PYEOF
python3 -c "import archs4; print('archs4.py ok')"
```

### What exists, and in which release

```python
import archs4
rows = archs4.versions()
latest = max((r for r in rows if r["species"] == "human" and r["data_level"] == "gene"),
             key=lambda r: archs4.time.strptime(r["timestamp"], "%a, %d %b %Y %H:%M:%S %Z"))
print("human gene files listed:", sum(r["species"] == "human" and r["data_level"] == "gene" for r in rows))
print("newest:", latest["version_major"] + "." + latest["version_minor"], latest["samples"], "samples",
      round(latest["file_size"] / 1e9, 1), "GB", latest["timestamp"])
```

On 2026-12-14 this printed:

```text
human gene files listed: 15
newest: 2.latest 1133451 samples 64.4 GB Fri, 06 Nov 2026 13:31:26 GMT
```

The list holds the named releases 2.2–2.5 and the current `2.latest` plus earlier replacements of it. Release 2.6
is served from S3 but is not in the API's list; its version is read from the file itself.

### Find samples by metadata

```python
import archs4
gsms, n_series = archs4.search("liver", "human")
print(len(gsms), "samples in", n_series, "series; first:", gsms[:3])
print(archs4.search("zzqqx-no-such-term", "human"))
```

On 2026-12-14: `24396 samples in 1130 series`, and `([], 0)` for the nonsense term.

**The search is free text over GEO metadata, in the latest release.** It is a starting list,
not a curated selection: `liver` also returns Universal Human Reference RNA (GSM1206234,
"Strategene Universal Human Reference RNA") because a field mentions liver. Check each
sample's `title`, `source_name_ch1` and `characteristics_ch1` before using it. A sample found
here may not be in a pinned older release; `Matrix.locate` tells you which.

An unsupported species returns HTTP 500 from the service; the helper refuses it before
asking.

### Read the counts

```python
import archs4
m = archs4.Matrix()                     # pinned human 2.6; ~20 s to load the gene and sample axes
found, missing = m.locate(["GSM1076108", "GSM1206234", "GSM99999999"])
print("in 2.6:", found, "| not in 2.6:", missing)
cols = m.counts(list(found))            # ~15–80 s per sample over the network
for g, c in cols.items():
    top = c.argsort()[::-1][:4]
    print(g, m.field(g, "source_name_ch1")[:40], "| total", int(c.sum()),
          "|", [(m.symbols[i], m.genes[i], int(c[i])) for i in top])
```

On 2026-12-14:

```text
in 2.6: {'GSM1076108': 147, 'GSM1206234': 3636} | not in 2.6: ['GSM99999999']
GSM1076108 LSEC | total 16255185 | [('MT-CO1', 'ENSG00000198804', 215521), ('MT-ND4', 'ENSG00000198886', 196744), ('STAB1', 'ENSG00000010327', 141006), ('MT-ATP6', 'ENSG00000198899', 131421)]
GSM1206234 Strategene Universal Human Reference RNA | total 63984735 | [('MT-CO1', 'ENSG00000198804', 1181720), ('EEF1A1', 'ENSG00000156508', 955209), ('MT-ND4', 'ENSG00000198886', 606358), ('MT-RNR2', 'ENSG00000210082', 604821)]
```

GSM1076108 is liver sinusoidal endothelial cells; STAB1, a sinusoidal endothelial marker,
is its top nuclear gene. **These are raw kallisto read counts** (summed per gene). Normalise
before comparing samples (CPM, or TPM from the separate TPM files), and drop samples with
high `singlecellprobability` if you want bulk tissue only.

Joins: genes by `ensembl_gene` (to `ensembl`, `gtex`, `recount3`), samples by GSM/GSE (to
`geo`). Gene symbols repeat in this file; never join on them.

## Get the files

**A counts table for chosen samples** — the usual deliverable. It reads only the columns
asked for and writes a tab-separated genes × samples table, with the release and ETag in a
header line. Written to a temporary file first and renamed only when complete:

```python
import os, tempfile
import archs4
want = ["GSM1076108", "GSM1206234"]
m = archs4.Matrix()
found, missing = m.locate(want)
if missing:
    print("not in release 2.6, left out:", missing)
cols = m.counts(list(found))
out = "archs4_human_gene_v2.6_counts.tsv"
fd, tmp = tempfile.mkstemp(dir=".", suffix=".part")
try:
    with os.fdopen(fd, "w") as fh:
        fh.write(f"# ARCHS4 human gene-level release 2.6, {archs4.HUMAN_V26['url']}, ETag {archs4.HUMAN_V26['etag']}; raw kallisto read counts; data CC BY-NC-SA 4.0\n")
        fh.write("ensembl_gene\tsymbol\t" + "\t".join(cols) + "\n")
        for i, (g, sym) in enumerate(zip(m.genes, m.symbols)):
            fh.write(f"{g}\t{sym}\t" + "\t".join(str(int(c[i])) for c in cols.values()) + "\n")
    os.replace(tmp, out)
finally:
    if os.path.exists(tmp):
        os.remove(tmp)
print(out, os.path.getsize(out), "bytes,", len(m.genes), "genes x", len(cols), "samples")
```

On 2026-12-14: `archs4_human_gene_v2.6_counts.tsv 2141131 bytes, 67186 genes x 2 samples`.

**The whole file**, for work across many thousands of samples. It is 50,012,896,427 bytes
for release 2.6 (64.4 GB for the current human `latest`), and it arrived at about 0.1 MB/s
from `s3.amazonaws.com/mssm-data` on 2026-12-14. The mirror `s3.k8s.maayanlab.cloud/archs4/files/`
serves the same names. Download with resume, then check the size and the ETag you pinned
(the ETag of a multipart upload is not an MD5 of the file, so compare it to the server's
`HEAD`, not to a hash). This was not run here:

```text
curl -C - -fL -o human_gene_v2.6.h5 https://s3.amazonaws.com/mssm-data/human_gene_v2.6.h5
stat -f %z human_gene_v2.6.h5        # macOS; expect 50012896427
```

A local copy opens with `h5py.File("human_gene_v2.6.h5", "r")` and has the same layout as
above. For the named releases 2.2–2.5 and the current `latest`, the version list gives a SHA-1
checksum (`checksum`) to verify against.

## Try it

**Data:** ARCHS4 human gene-level release 2.6 on `s3.amazonaws.com/mssm-data` (pinned by
ETag), the version list and the metadata search API (CC BY-NC-SA 4.0 data, read
non-commercially here; no account). **Run:** the block writes its own copy of the helper in a
fresh directory, checks the failure paths with stubs, then reads two real samples. It took
about 5 minutes on 2026-12-14, almost all of it the two remote column reads. **Expect:** exact values,
because the file is pinned; a different value means the file changed.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
python3 -m pip install --quiet "h5py>=3.10" "fsspec>=2024.1" aiohttp "numpy>=1.24" || exit 1
cat > archs4.py <<'PYEOF'
"""ARCHS4: the version list, the metadata search API, and remote reads of a pinned gene-level HDF5 file."""
import http.client, json, re, socket, time, urllib.error, urllib.parse, urllib.request

VERSIONS = "https://archs4.org/api/versionfile"
SEARCH = "https://maayanlab.cloud/sigpy/meta/quicksearch"
UA = {"User-Agent": "heurekaskills-archs4/1.0 (python urllib)"}
GSM = re.compile(r"GSM\d+\Z")

# The pinned release. Change all four together, or not at all.
HUMAN_V26 = dict(url="https://s3.amazonaws.com/mssm-data/human_gene_v2.6.h5",
                 etag='"2b056308b0986f1a26d5dca4d85d9045-5963"', size=50012896427, version="2.6")


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated or malformed body, or a file that is not the pinned one."""


def _open(req, tries=3):
    last = None
    for attempt in range(tries):
        try:
            r = urllib.request.urlopen(req, timeout=120)
            if r.status != 200:
                raise RequestFailed(f"HTTP {r.status} for {req.full_url}")
            return r
        except urllib.error.HTTPError as e:
            last = RequestFailed(f"HTTP {e.code} for {req.full_url}")
            if e.code < 500:
                raise last
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError) as e:
            last = RequestFailed(f"{type(e).__name__} for {req.full_url}: {e}")
        time.sleep(2 * (attempt + 1))
    raise last


def get_json(url):
    with _open(urllib.request.Request(url, headers=UA)) as r:
        try:
            body = r.read()
            n = r.headers.get("Content-Length")
            if n is not None and len(body) != int(n):
                raise RequestFailed(f"short body for {url}")
            return json.loads(body.decode("utf-8"))
        except (ValueError, UnicodeDecodeError, http.client.HTTPException) as e:
            raise RequestFailed(f"bad JSON from {url}: {e}") from None


def versions():
    """Every published file: species, level, version, sample count, size, sha1, date."""
    d = get_json(VERSIONS)
    rows = d.get("versionfiles") if isinstance(d, dict) else None
    need = {"species", "data_level", "version_major", "version_minor", "samples", "file_size", "checksum", "timestamp"}
    if not isinstance(rows, list) or not rows or not all(isinstance(x, dict) and need <= x.keys() for x in rows):
        raise RequestFailed("versionfile: unexpected shape")
    return rows


def search(query, species):
    """GSM ids whose GEO metadata matches a free-text query, in the *latest* release.
    Returns (gsms, series_count). An empty list is a real 'no match'; anything malformed raises."""
    if species not in ("human", "mouse"):
        raise ValueError("species must be 'human' or 'mouse'")
    d = get_json(SEARCH + "?" + urllib.parse.urlencode({"query": query, "species": species}))
    s = d.get("samples") if isinstance(d, dict) else None
    if (not isinstance(s, list) or not all(isinstance(x, str) and GSM.match(x) for x in s)
            or not isinstance(d.get("series_count"), int) or d.get("species") != species):
        raise RequestFailed("quicksearch: unexpected shape")
    if len(set(s)) != len(s):
        raise RequestFailed("quicksearch: duplicate GSM ids")
    if bool(s) != (d["series_count"] > 0):
        raise RequestFailed("quicksearch: samples and series_count disagree")
    return s, d["series_count"]


class Matrix:
    """A pinned ARCHS4 gene-level file, read remotely. Two file handles: large blocks for the
    metadata arrays, 64 KB blocks for expression columns (one column is ~34 small chunks)."""

    def __init__(self, pin=HUMAN_V26):
        import aiohttp, fsspec, h5py
        head = _open(urllib.request.Request(pin["url"], method="HEAD", headers=UA))
        etag, size = head.headers.get("ETag"), head.headers.get("Content-Length")
        head.close()
        if etag != pin["etag"] or size is None or int(size) != pin["size"]:
            raise RequestFailed(f"not the pinned file: ETag {etag}, size {size}")
        fs = fsspec.filesystem("http", client_kwargs={"timeout": aiohttp.ClientTimeout(total=180)})
        try:
            self._mh = fs.open(pin["url"], "rb", block_size=8 * 2**20, cache_type="blockcache")
            self._dh = fs.open(pin["url"], "rb", block_size=64 * 2**10, cache_type="blockcache")
            self.meta, self.data = h5py.File(self._mh, "r"), h5py.File(self._dh, "r")
            v = self.meta["meta/info/version"][()]
            v = v.decode() if isinstance(v, bytes) else str(v)
            if v != pin["version"]:
                raise RequestFailed(f"file says version {v}, pinned {pin['version']}")
            self.genes = [g.decode() for g in self.meta["meta/genes/ensembl_gene"][:]]
            self.symbols = [g.decode() for g in self.meta["meta/genes/symbol"][:]]
            gsm = [g.decode() for g in self.meta["meta/samples/geo_accession"][:]]
        except (OSError, KeyError, http.client.HTTPException, ValueError) as e:
            raise RequestFailed(f"reading {pin['url']}: {type(e).__name__}: {e}") from None
        n_genes, n_samples = self.data["data/expression"].shape
        if len(self.genes) != n_genes or len(self.symbols) != n_genes or len(gsm) != n_samples:
            raise RequestFailed("gene or sample axis does not match data/expression")
        self.index = {g: i for i, g in enumerate(gsm)}
        if len(self.index) != n_samples:
            raise RequestFailed("geo_accession is not unique")

    def locate(self, gsms):
        """Split GSM ids into {gsm: column} found in this release and a list not in it."""
        found = {g: self.index[g] for g in gsms if g in self.index}
        return found, [g for g in gsms if g not in self.index]

    def counts(self, gsms):
        """Counts for GSMs that are in the release: {gsm: numpy uint32 vector over self.genes}.
        Raises on any GSM not in this release (call locate() first to split them)."""
        import numpy as np
        found, missing = self.locate(gsms)
        if missing:
            raise KeyError(f"not in this release: {missing}")
        out = {}
        for g, i in found.items():
            try:
                col = self.data["data/expression"][:, i]
                check = self.meta["meta/samples/geo_accession"][i].decode()
            except (OSError, http.client.HTTPException, ValueError) as e:
                raise RequestFailed(f"reading column {i} ({g}): {e}") from None
            if check != g or col.shape != (len(self.genes),):
                raise RequestFailed(f"column {i} is not {g}")
            out[g] = np.asarray(col, dtype=np.uint32)
        return out

    def field(self, gsm, name):
        """One GEO metadata field for one sample (e.g. 'title', 'source_name_ch1', 'series_id')."""
        v = self.meta["meta/samples/" + name][self.index[gsm]]
        return v.decode() if isinstance(v, bytes) else v
PYEOF
python3 - <<'EOF'
import io, json, sys, urllib.error
import archs4

def fail(msg):
    print("FAIL", msg); sys.exit(1)

def ok(msg):
    print("ok  ", msg)

# --- stubbed failures: none of these may read as an answer ---
class Resp(io.BytesIO):
    def __init__(self, body, status=200, headers=None):
        super().__init__(body); self.status = status; self.headers = headers or {}
real = archs4.urllib.request.urlopen
def stub(body, status=200, headers=None, exc=None):
    def f(req, timeout=None):
        if exc: raise exc
        return Resp(body, status, headers)
    archs4.urllib.request.urlopen = f
archs4.time.sleep = lambda s: None
cases = [
    ("HTML error page", dict(body=b"<html>500</html>")),
    ("samples not a list", dict(body=b'{"samples": {}, "series_count": 0, "species": "human"}')),
    ("non-GSM id", dict(body=b'{"samples": ["SRR1"], "series_count": 1, "species": "human"}')),
    ("wrong species echoed", dict(body=b'{"samples": [], "series_count": 0, "species": "mouse"}')),
    ("duplicate GSM", dict(body=b'{"samples": ["GSM1","GSM1"], "series_count": 1, "species": "human"}')),
    ("hits without series", dict(body=b'{"samples": ["GSM1"], "series_count": 0, "species": "human"}')),
    ("short body", dict(body=b'{"samples": [], "series_count": 0, "species": "human"}', headers={"Content-Length": "999"})),
    ("HTTP 206", dict(body=b'{"samples": [], "series_count": 0, "species": "human"}', status=206)),
    ("HTTP 500", dict(body=b"", exc=urllib.error.HTTPError("u", 500, "x", {}, None))),
    ("timeout", dict(body=b"", exc=archs4.socket.timeout("t"))),
]
for name, kw in cases:
    stub(**kw)
    try:
        archs4.search("liver", "human")
        fail(f"stub '{name}' was accepted as a search result")
    except archs4.RequestFailed:
        pass
stub(b'{"samples": [], "series_count": 0, "species": "human"}')
if archs4.search("x", "human") != ([], 0):
    fail("a well-formed empty answer was not returned as ([], 0)")
stub(b'{"versionfiles": [{"species": "human"}]}')
try:
    archs4.versions(); fail("a version row missing fields was accepted")
except archs4.RequestFailed:
    pass
try:
    archs4.search("liver", "zebrafish"); fail("an unsupported species was sent")
except ValueError:
    pass
archs4.urllib.request.urlopen = real
ok(f"{len(cases)} malformed or failed responses raise; a well-formed empty search is ([], 0)")

# --- live: version list and search ---
rows = archs4.versions()
v25 = [r for r in rows if r["species"] == "human" and r["data_level"] == "gene"
       and r["version_major"] == "2" and r["version_minor"] == "5"]
if len(v25) != 1 or v25[0]["file_size"] != 47865298452 or v25[0]["samples"] != 888821:
    fail(f"human gene 2.5 entry changed: {v25}")
ok("version list: human gene 2.5 is 47,865,298,452 bytes, 888,821 samples")
gsms, n = archs4.search("liver", "human")
if not gsms or n < 1 or "GSM1076108" not in gsms:
    fail("search 'liver' should list GSM1076108 (liver sinusoidal endothelial cells)")
if archs4.search("zzqqx-no-such-term", "human") != ([], 0):
    fail("a nonsense term should give ([], 0)")
ok(f"search: 'liver' -> {len(gsms)} samples in {n} series, including GSM1076108")

# --- a different file must be refused ---
try:
    archs4.Matrix(dict(archs4.HUMAN_V26, etag='"0-0"'))
    fail("a file with the wrong ETag was opened")
except archs4.RequestFailed:
    ok("a file that is not the pinned one is refused")

# --- live: the pinned 2.6 file, two samples ---
m = archs4.Matrix()
if len(m.genes) != 67186 or len(m.index) != 922906:
    fail(f"axes changed: {len(m.genes)} genes, {len(m.index)} samples")
if m.genes[:3] != ["ENSG00000000003", "ENSG00000000005", "ENSG00000000419"]:
    fail(f"gene axis changed: {m.genes[:3]}")
found, missing = m.locate(["GSM1076108", "GSM1206234", "GSM99999999"])
if found != {"GSM1076108": 147, "GSM1206234": 3636} or missing != ["GSM99999999"]:
    fail(f"locate gave {found} / {missing}")
try:
    m.counts(["GSM99999999"]); fail("counts() accepted a GSM not in the release")
except KeyError:
    pass
ok("2.6 axes: 67,186 genes x 922,906 samples; GSM1076108 -> column 147, GSM1206234 -> 3636")
cols = m.counts(["GSM1076108", "GSM1206234"])
lsec, uhrr = cols["GSM1076108"], cols["GSM1206234"]
stab1 = m.genes.index("ENSG00000010327")
if int(lsec.sum()) != 16255185 or int(uhrr.sum()) != 63984735:
    fail(f"column totals changed: {int(lsec.sum())}, {int(uhrr.sum())}")
if int(lsec[stab1]) != 141006 or m.symbols[stab1] != "STAB1":
    fail(f"STAB1 in GSM1076108 is {int(lsec[stab1])}")
if list(lsec.argsort()[::-1][:3]) != [m.genes.index(g) for g in ("ENSG00000198804", "ENSG00000198886", "ENSG00000010327")]:
    fail("GSM1076108 top three genes changed")
if not m.field("GSM1076108", "source_name_ch1").startswith("LSEC"):
    fail("GSM1076108 metadata changed")
ok("GSM1076108 (LSEC): total 16,255,185, STAB1 = 141,006 and third-highest; GSM1206234 total 63,984,735")
print("all checks passed")
EOF
```

## Sources

- Lachmann A, et al. Massive mining of publicly available RNA-seq data from human and mouse.
  *Nat Commun* 9:1366 (2018). doi:10.1038/s41467-018-03751-6. PMID 29636450.
- ARCHS4 site and terms of use: https://archs4.org (Terms of use: data CC BY-NC-SA 4.0,
  non-commercial; code Apache-2.0).
- Version list: https://archs4.org/api/versionfile.
- archs4py (Apache-2.0), the lab's own reader, which uses the same remote-HDF5 route:
  https://github.com/MaayanLab/archs4py.
