---
name: lincs-l1000
description: Get LINCS L1000 Connectivity Map perturbation signatures (compounds, knockdowns, overexpression across cell lines) from the frozen GEO releases GSE92742 and GSE70138, joining on InChIKey and pert_id, never drug names. No account.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [transcriptomics, drug-discovery, public-data]
covers: [lincs, l1000, connectivity map, cmap, clue.io, perturbation, perturbagen, compound signature, drug signature, gene knockdown, shrna, crispr, overexpression, mechanism of action, drug repurposing, gctx, cmappy, moderated z-score, level 5, landmark genes, inchikey, brd id, geo, gse92742, gse70138, cell line, mcf7, a375, human]
papers: [PMID:29195078, PMID:30203022]
access: [open]
datasets: [https://ftp.ncbi.nlm.nih.gov/geo/series/GSE92nnn/GSE92742/suppl/GSE92742_SHA512SUMS.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE92nnn/GSE92742/suppl/GSE92742_Broad_LINCS_pert_info.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE92nnn/GSE92742/suppl/GSE92742_Broad_LINCS_sig_info.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE92nnn/GSE92742/suppl/GSE92742_Broad_LINCS_gene_info.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE92nnn/GSE92742/suppl/GSE92742_Broad_LINCS_cell_info.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_SHA512SUMS.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_Broad_LINCS_pert_info_2017-03-06.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_Broad_LINCS_sig_info_2017-03-06.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_Broad_LINCS_gene_info_2017-03-06.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_Broad_LINCS_cell_info_2017-04-28.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_Broad_LINCS_Level5_COMPZ_n118050x12328_2017-03-06.gctx.gz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: GEO GSE92742 and GSE70138 metadata files (checked against both series SHA512SUMS) / cmapPy 4.0.1 with h5py 3.16.0 and pandas 3.1.2 / Python 3.14.6 standard library / pubchem PUG REST for the vorinostat InChIKey
  executed: 4
  unverified: 2
  unverified_reason: The Level 5 download and the cmapPy read of it. GEO served the 5.4 GB file at about 1 MB/s, so a full fetch was not completed; the download block ran twice on a partial file and resumed correctly, and the read was exercised on GSE92742's Level 2 GCTX, which has the same layout. Re-run both after one complete download.
---
# LINCS L1000 — the Connectivity Map perturbation signatures

L1000 is the answer to *what does this compound, knockdown or overexpression do to a cell's
transcriptome*. The Broad Institute's LINCS Center measured 978 "landmark" genes by a
bead-based assay, inferred the rest of 12,328 genes, and collapsed replicates into one
**signature** per perturbation, cell line, dose and time: a column of moderated z-scores.
That is the Connectivity Map: signatures you can compare with your own, or with each other,
to find perturbations that mimic or oppose a state.

**Where the data lives, and on what terms (checked 2026-12-13).** This skill reads the two
frozen deposits on NCBI GEO: **GSE92742** (Phase I, 2017: 473,647 signatures) and **GSE70138**
(Phase II, 2017: 118,050 signatures). Both download over `https` with no account, no key and
no click-through. Neither GEO record states a licence or a use restriction; cite Subramanian
et al. 2017 (*Cell*, PMID 29195078) when you use them. Every file is listed in the series'
own `SHA512SUMS`, and the blocks below check each download against it.

What this skill does **not** use, and why:

- **clue.io** (the CMap web app and its API). The API answers `401 "User Key must be
  specified"`; accounts are free for academic and non-profit users and commercial access is
  "contact us". That is access granted case by case, so it is not a route a skill can promise.
- **The newer CMap LINCS 2020 release** on clue.io. Its files are publicly readable, but no
  terms for them were found on a page this skill could cite, so it is left out rather than
  guessed at.
- **Connectivity queries** (submitting your own up/down gene sets for ranked matches) are a
  clue.io and SigCom LINCS service, not something in the GEO files. This skill gets you the
  signatures; scoring them against a query is your analysis.

Related skills: `geo` for GEO in general, `depmap` for genetic dependency in the same cell
lines, `chembl` and `pubchem` for a compound's targets and identifiers (`pubchem` resolves a
drug name to the InChIKey this skill joins on).

## The files, and which one answers which question

Each deposit has four small metadata tables and one large matrix per processing level. Level 5
is the one you want: one column per signature, replicates already combined (`COMPZ`, moderated
z-scores), rows are genes by Entrez id.

| file | size | what is in it |
|---|---|---|
| `*_sig_info*.txt.gz` | 11 MB / 1.9 MB | one row per Level 5 signature: `sig_id`, `pert_id`, `pert_type`, `cell_id`, dose, time |
| `*_pert_info*.txt.gz` | 1.1 MB / 82 KB | one row per perturbagen: `pert_id`, `pert_iname`, `pert_type`, `inchi_key`, SMILES |
| `*_gene_info*.txt.gz` | 212 KB | the 12,328 genes: `pr_gene_id` (Entrez), symbol, `pr_is_lm` (1 = one of the 978 measured landmarks) |
| `*_cell_info*.txt.gz` | 2.5 KB | cell lines: lineage, primary site, donor sex and age |
| `*_Level5_*.gctx.gz` | 20 GB / 5.4 GB | the signature matrix, gzipped HDF5 (GCTX) |

`pert_type` says what kind of perturbation a signature is: `trt_cp` compound, `trt_sh` shRNA
(`trt_sh.cgs` the consensus across hairpins for one gene), `trt_oe` overexpression, `trt_lig`
ligand, `trt_xpr` CRISPR (Phase II only), and `ctl_*` for vehicle, vector and untreated
controls.

## Get the files

The metadata tables first; the Level 5 matrix is in the next section. Python 3.11 or later,
standard library only. The block writes into `./lincs/` and refuses a
file whose SHA-512 differs from the series' `SHA512SUMS`, so a truncated or replaced download
stops here instead of reading as fewer rows. GEO's missing-value sentinel is the string `-666`;
`read_table` turns it into `None`, and refuses any row whose field count differs from the header.

```python
import gzip, hashlib, os, urllib.error, urllib.request

GEO = "https://ftp.ncbi.nlm.nih.gov/geo/series"
RELEASES = {   # the two frozen GEO deposits of the L1000 Connectivity Map
    "phase1": ("GSE92nnn/GSE92742/suppl", "GSE92742", {
        "pert": "GSE92742_Broad_LINCS_pert_info.txt.gz",
        "sig": "GSE92742_Broad_LINCS_sig_info.txt.gz",
        "gene": "GSE92742_Broad_LINCS_gene_info.txt.gz",
        "cell": "GSE92742_Broad_LINCS_cell_info.txt.gz"}),
    "phase2": ("GSE70nnn/GSE70138/suppl", "GSE70138", {
        "pert": "GSE70138_Broad_LINCS_pert_info_2017-03-06.txt.gz",
        "sig": "GSE70138_Broad_LINCS_sig_info_2017-03-06.txt.gz",
        "gene": "GSE70138_Broad_LINCS_gene_info_2017-03-06.txt.gz",
        "cell": "GSE70138_Broad_LINCS_cell_info_2017-04-28.txt.gz"}),
}


def fetch(url, path):
    """Download url to path; raise with the reason on any HTTP or network failure."""
    tmp = path + ".part"
    try:
        with urllib.request.urlopen(url, timeout=120) as r, open(tmp, "wb") as out:
            while chunk := r.read(1 << 20):
                out.write(chunk)
    except (urllib.error.URLError, OSError) as e:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise RuntimeError(f"download failed: {url}: {e}") from None
    os.replace(tmp, path)


def checksums(release):
    folder, acc, _ = RELEASES[release]
    path = f"lincs/{acc}_SHA512SUMS.txt.gz"
    if not os.path.exists(path):
        fetch(f"{GEO}/{folder}/{acc}_SHA512SUMS.txt.gz", path)
    return {name: digest for digest, name in
            (line.split() for line in gzip.open(path, "rt") if line.strip())}


def get_metadata(release):
    """Fetch the four metadata tables for a release and check each against GEO's SHA-512."""
    folder, _, files = RELEASES[release]
    os.makedirs("lincs", exist_ok=True)
    sums = checksums(release)
    paths = {}
    for kind, name in files.items():
        path = f"lincs/{name}"
        if not os.path.exists(path):
            fetch(f"{GEO}/{folder}/{name}", path)
        with open(path, "rb") as fh:
            digest = hashlib.file_digest(fh, "sha512").hexdigest()
        if digest != sums.get(name):
            os.remove(path)
            raise RuntimeError(f"{name}: SHA-512 does not match {RELEASES[release][1]}_SHA512SUMS")
        paths[kind] = path
    return paths


def read_table(path, required):
    """Rows of a LINCS metadata table as dicts; the sentinel -666 becomes None."""
    with gzip.open(path, "rt", encoding="utf-8") as fh:
        header = fh.readline().rstrip("\n").split("\t")
        missing = [c for c in required if c not in header]
        if missing:
            raise ValueError(f"{path}: missing columns {missing}; header is {header}")
        rows = []
        for n, line in enumerate(fh, start=2):
            cells = line.rstrip("\n").split("\t")
            if len(cells) != len(header):
                raise ValueError(f"{path} line {n}: {len(cells)} fields, header has {len(header)}")
            rows.append({k: (None if v == "-666" else v) for k, v in zip(header, cells)})
    return rows


for release in RELEASES:
    paths = get_metadata(release)
    sigs = read_table(paths["sig"], ["sig_id", "pert_id", "pert_type", "cell_id", "pert_idose", "pert_itime"])
    perts = read_table(paths["pert"], ["pert_id", "pert_iname", "pert_type", "inchi_key"])
    genes = read_table(paths["gene"], ["pr_gene_id", "pr_gene_symbol", "pr_is_lm"])
    print(release, "| signatures", len(sigs), "| compounds", sum(p["pert_type"] == "trt_cp" for p in perts),
          "| genes", len(genes), "landmark", sum(g["pr_is_lm"] == "1" for g in genes))
```

Output on 2026-12-13:

```text
phase1 | signatures 473647 | compounds 20413 | genes 12328 landmark 978
phase2 | signatures 118050 | compounds 1796 | genes 12328 landmark 978
```

The two phases do not share a schema. Phase I's `sig_info` splits dose and time into number and
unit columns (`pert_dose`, `pert_dose_unit`) as well as the combined `pert_idose`; Phase II has
only `pert_idose`, and writes the unit differently (`10 µM` in Phase I, `10.0 um` in Phase II).
Phase I's `pert_info` has `pubchem_cid` and `is_touchstone`; Phase II's does not. Compare doses
across phases only after parsing both forms yourself, and check the unit.

## Find a compound's signatures: join on InChIKey, never the name

`pert_iname` is a display name, not an identifier. In Phase I, **447 compound names map to more
than one `pert_id`**, and in Phase II 26 do. Some of those are different structures under one
name: Phase II's two `afatinib` entries carry different InChIKeys. The reverse also happens:
30 InChIKeys in Phase I sit on more than one `pert_id` (the same structure registered more than
once), so a lookup by a single `pert_id` misses signatures. Resolve the compound to a full
InChIKey first (the `pubchem` skill does this from a name), then collect every `pert_id` with
that key, then every signature with those ids.

```python
from collections import defaultdict

def compound_ids(perts, inchi_key):
    """pert_ids whose full InChIKey matches: the structure, not the name, is the join key."""
    return sorted({p["pert_id"] for p in perts if p["pert_type"] == "trt_cp" and p["inchi_key"] == inchi_key})

def signatures_for(sigs, pert_ids):
    ids = set(pert_ids)
    return [s for s in sigs if s["pert_id"] in ids]

VORINOSTAT = "WAEXFXRVDQXREF-UHFFFAOYSA-N"     # resolve a name to an InChIKey with the pubchem skill
for release in RELEASES:
    paths = get_metadata(release)
    perts = read_table(paths["pert"], ["pert_id", "pert_iname", "pert_type", "inchi_key"])
    sigs = read_table(paths["sig"], ["sig_id", "pert_id", "pert_type", "cell_id", "pert_idose", "pert_itime"])
    ids = compound_ids(perts, VORINOSTAT)
    hits = signatures_for(sigs, ids)
    cells = sorted({s["cell_id"] for s in hits})
    doses = sorted({s["pert_idose"] for s in hits if s["pert_idose"]})
    print(f"{release}: {ids} -> {len(hits)} signatures in {len(cells)} cell lines; doses {doses[:6]}"
          f"{' ...' if len(doses) > 6 else ''}; dose missing on {sum(s['pert_idose'] is None for s in hits)}")

    by_name = defaultdict(set)
    by_key = defaultdict(set)
    for p in perts:
        if p["pert_type"] == "trt_cp":
            by_name[p["pert_iname"]].add(p["pert_id"])
            if p["inchi_key"]:
                by_key[p["inchi_key"]].add(p["pert_id"])
    clash = {n: ids for n, ids in by_name.items() if len(ids) > 1}
    print(f"   names on more than one pert_id: {len(clash)}; InChIKeys on more than one pert_id: "
          f"{sum(len(v) > 1 for v in by_key.values())}; compounds with no InChIKey: "
          f"{sum(p['pert_type'] == 'trt_cp' and not p['inchi_key'] for p in perts)}")
```

Output on 2026-12-13 (run after the block above, in the same session):

```text
phase1: ['BRD-K81418486'] -> 1323 signatures in 60 cell lines; doses ['0.04 µM', '0.12 µM', '0.37 µM', '1 nM', '1 µM', '1.11 µM'] ...; dose missing on 0
   names on more than one pert_id: 447; InChIKeys on more than one pert_id: 30; compounds with no InChIKey: 63
phase2: ['BRD-K81418486'] -> 210 signatures in 22 cell lines; doses ['0.04 um', '0.12 um', '0.37 um', '1.0 um', '1.11 um', '10.0 um'] ...; dose missing on 0
   names on more than one pert_id: 26; InChIKeys on more than one pert_id: 4; compounds with no InChIKey: 0
```

63 Phase I compounds have no InChIKey (`-666`); for those the `pert_id` is the only safe key.
Genetic perturbations (`trt_sh`, `trt_oe`, `trt_xpr`) are named by gene symbol in `pert_iname`;
join those on the Entrez id in `gene_info`, not the symbol, because symbols are renamed.

## Get the Level 5 matrix

The matrix is gzipped HDF5, and HDF5 cannot be read while compressed, so there is no partial
download: the whole file comes down and is unzipped once. Phase II's is 5.4 GB gzipped (about
5.8 GB unzipped); Phase I's is 20 GB. GEO served about 0.6 to 0.9 MB/s on 2026-12-13, whether
over one connection or four, and answered `503` to sixteen at once, so plan on one to two hours
for Phase II. The block uses one connection, resumes from the partial file on a re-run, backs
off on `429`/`503`, and checks the SHA-512 before unzipping. Run it after the metadata block
(it reuses `lincs/GSE70138_SHA512SUMS.txt.gz`).

```python
import gzip, hashlib, os, shutil, time, urllib.error, urllib.request

NAME = "GSE70138_Broad_LINCS_Level5_COMPZ_n118050x12328_2017-03-06.gctx.gz"   # 5.4 GB; Phase I's is 20 GB
URL = f"https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/{NAME}"
gz, gctx = f"lincs/{NAME}", f"lincs/{NAME[:-3]}"


def download(url, path, size):
    """Fetch url to path, resuming from whatever is already there; retry on 429/503 and drops."""
    part = path + ".part"
    for attempt in range(20):
        have = os.path.getsize(part) if os.path.exists(part) else 0
        if have == size:
            os.replace(part, path)
            return
        req = urllib.request.Request(url, headers={"Range": f"bytes={have}-"})
        try:
            with urllib.request.urlopen(req, timeout=300) as r, open(part, "ab") as out:
                if r.status != 206:
                    raise RuntimeError(f"expected 206 Partial Content, got {r.status}")
                shutil.copyfileobj(r, out, 1 << 20)
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503):
                raise RuntimeError(f"{url}: HTTP {e.code}") from None
            time.sleep(min(300, 15 * (attempt + 1)))           # GEO throttling: back off, then resume
        except (urllib.error.URLError, OSError):
            time.sleep(min(300, 15 * (attempt + 1)))           # dropped connection: resume
    raise RuntimeError(f"{path}: still incomplete after retries; re-run to resume")


os.makedirs("lincs", exist_ok=True)
if not os.path.exists(gctx):
    if not os.path.exists(gz):
        with urllib.request.urlopen(urllib.request.Request(URL, method="HEAD"), timeout=60) as r:
            size = int(r.headers["Content-Length"])
        download(URL, gz, size)
    sums = {n: d for d, n in (l.split() for l in gzip.open("lincs/GSE70138_SHA512SUMS.txt.gz", "rt") if l.strip())}
    with open(gz, "rb") as fh:
        digest = hashlib.file_digest(fh, "sha512").hexdigest()
    if digest != sums[NAME]:
        os.remove(gz)
        raise RuntimeError(f"{NAME}: SHA-512 mismatch; deleted, download again")
    with gzip.open(gz, "rb") as src, open(gctx + ".tmp", "wb") as out:   # GCTX is HDF5: it must be unzipped
        shutil.copyfileobj(src, out, 1 << 24)
    os.replace(gctx + ".tmp", gctx)
    os.remove(gz)
print(gctx, f"{os.path.getsize(gctx) / 1e9:.1f} GB")
```

## Read only the signatures you need

`cmapPy` (BSD-3-Clause, the Broad's own reader) reads a GCTX by column and row id without
loading the matrix. Install it once:

```bash
python3 -m venv lincs-env && . lincs-env/bin/activate && python3 -m pip install "cmapPy==4.0.1"
```

Column ids are `sig_id`s; row ids are Entrez gene ids **as strings**. Ask for the 978 landmark
rows unless you need the inferred genes: those are imputed from the landmarks, so they add
dimensions without adding independent measurements. Run this after the metadata block, in the
same session, with the environment active.

```python
from cmapPy.pandasGEXpress.parse import parse

gctx = "lincs/GSE70138_Broad_LINCS_Level5_COMPZ_n118050x12328_2017-03-06.gctx"
paths = get_metadata("phase2")
sigs = read_table(paths["sig"], ["sig_id", "pert_id", "cell_id", "pert_idose", "pert_itime"])
genes = read_table(paths["gene"], ["pr_gene_id", "pr_gene_symbol", "pr_is_lm"])
symbol = {g["pr_gene_id"]: g["pr_gene_symbol"] for g in genes}
landmark = [g["pr_gene_id"] for g in genes if g["pr_is_lm"] == "1"]          # the 978 measured genes

wanted = [s["sig_id"] for s in sigs if s["pert_id"] == "BRD-K81418486"
          and s["cell_id"] == "MCF7" and s["pert_itime"] == "24 h"]
# read only these columns and rows; ids are strings, Entrez gene ids on the rows
gct = parse(gctx, cid=wanted, rid=landmark)
z = gct.data_df                                      # rows: genes, columns: signatures, values: moderated z
if list(z.columns) != wanted and set(z.columns) != set(wanted):
    raise RuntimeError("parse returned different signatures than requested")
print(z.shape, "| doses", sorted({s["pert_idose"] for s in sigs if s["sig_id"] in set(wanted)}))
mean = z.mean(axis=1).sort_values()
print("most down:", [symbol[g] for g in mean.index[:8]])
print("most up:  ", [symbol[g] for g in mean.index[-8:][::-1]])
```

This block was checked against GSE92742's Level 2 GCTX, which has the same layout (ids
under `0/META/COL/id` and `0/META/ROW/id`, data under `0/DATA/0/matrix`), not against the
Level 5 file itself; see `verified` below.

## Try it

**Data.** GEO series GSE70138 (Phase II of the LINCS L1000 Connectivity Map, deposited 2017,
frozen): its `SHA512SUMS`, `pert_info` and `sig_info` files, 2 MB together, no account, no
licence stated on the record. Last confirmed reachable 2026-12-13.

**Run.** The block works in a fresh temporary directory and writes nothing elsewhere.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
python3 - <<'EOF'
import gzip, hashlib, os, urllib.error, urllib.request
from collections import defaultdict

BASE = "https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/"
FILES = ["GSE70138_SHA512SUMS.txt.gz", "GSE70138_Broad_LINCS_pert_info_2017-03-06.txt.gz",
         "GSE70138_Broad_LINCS_sig_info_2017-03-06.txt.gz"]

def fetch(name):
    try:
        with urllib.request.urlopen(BASE + name, timeout=120) as r:
            data = r.read()
    except (urllib.error.URLError, OSError) as e:
        raise SystemExit(f"FAILED to fetch {name}: {e} (a network or GEO problem, not a skill failure; re-run)")
    with open(name, "wb") as out:
        out.write(data)
    return data

def read_table(path, required):
    with gzip.open(path, "rt", encoding="utf-8") as fh:
        header = fh.readline().rstrip("\n").split("\t")
        missing = [c for c in required if c not in header]
        if missing:
            raise ValueError(f"{path}: missing columns {missing}")
        rows = []
        for n, line in enumerate(fh, start=2):
            cells = line.rstrip("\n").split("\t")
            if len(cells) != len(header):
                raise ValueError(f"{path} line {n}: {len(cells)} fields, header has {len(header)}")
            rows.append({k: (None if v == "-666" else v) for k, v in zip(header, cells)})
    return rows

sums_raw, pert_raw, sig_raw = (fetch(f) for f in FILES)
sums = {n: d for d, n in (l.split() for l in gzip.decompress(sums_raw).decode().splitlines() if l.strip())}
problems = []
def check(ok, what):
    if not ok:
        problems.append(what)

# invariants: these hold for any correct reading of this frozen 2017 deposit
for name, raw in zip(FILES[1:], (pert_raw, sig_raw)):
    check(hashlib.sha512(raw).hexdigest() == sums.get(name), f"{name} does not match GEO's SHA-512")
perts = read_table(FILES[1], ["pert_id", "pert_iname", "pert_type", "inchi_key"])
sigs = read_table(FILES[2], ["sig_id", "pert_id", "pert_type", "cell_id", "pert_idose", "pert_itime"])
check(len({s["sig_id"] for s in sigs}) == len(sigs), "sig_id is not unique")
check(all(s["pert_id"] for s in sigs), "a signature has no pert_id")
check(not any(v == "-666" for s in sigs for v in s.values()), "the -666 missing-value sentinel survived")
check(any(s["pert_idose"] is None for s in sigs if s["pert_type"] == "ctl_vehicle"),
      "vehicle controls should carry no dose")

by_key, by_name = defaultdict(set), defaultdict(set)
for p in perts:
    if p["pert_type"] == "trt_cp":
        by_key[p["inchi_key"]].add(p["pert_id"])
        by_name[p["pert_iname"]].add(p["pert_id"])
vorinostat = sorted(by_key["WAEXFXRVDQXREF-UHFFFAOYSA-N"])
check(vorinostat == ["BRD-K81418486"], f"vorinostat by InChIKey gave {vorinostat}")
afatinib = sorted(by_name["afatinib"])
keys = {p["inchi_key"] for p in perts if p["pert_id"] in afatinib}
check(len(afatinib) == 2 and len(keys) == 2, f"afatinib by name gave {afatinib} with {len(keys)} InChIKeys")

# the reader must refuse a damaged table rather than return fewer rows
lines = gzip.decompress(pert_raw).decode().split("\n")
lines[5] = lines[5].rsplit("\t", 1)[0]
with gzip.open("damaged.txt.gz", "wt") as fh:
    fh.write("\n".join(lines))
try:
    read_table("damaged.txt.gz", ["pert_id"])
    check(False, "read_table accepted a row with a missing field")
except ValueError:
    pass

# observed values: fixed in the 2017 deposit, so a change means the files were replaced
n_vor = sum(s["pert_id"] in vorinostat for s in sigs)
print(f"signatures {len(sigs)} | compounds {len(by_key)} InChIKeys | vorinostat {n_vor} signatures"
      f" | afatinib name -> {afatinib}")
check(len(sigs) == 118050, f"expected 118050 signatures, found {len(sigs)}")
check(n_vor == 210, f"expected 210 vorinostat signatures, found {n_vor}")

if problems:
    raise SystemExit("FAILED:\n  " + "\n  ".join(problems))
print("all checks passed")
EOF
```

**Expect.**

- Invariants (a failure means the skill is wrong): both tables match GEO's SHA-512; every
  `sig_id` is unique and every signature has a `pert_id`; no `-666` survives reading, and
  vehicle controls carry no dose; vorinostat's InChIKey resolves to exactly `BRD-K81418486`;
  the name `afatinib` resolves to two `pert_id`s with two different InChIKeys, which is the
  name trap; and the reader refuses a table with a missing field instead of returning fewer
  rows.
- Observed values, fixed by the 2017 deposit: 118,050 signatures, 210 of them vorinostat. A
  change means GEO replaced the files, which the checksum check would also report.

Output on 2026-12-13:

```text
signatures 118050 | compounds 1792 InChIKeys | vorinostat 210 signatures | afatinib name -> ['BRD-A58767537', 'BRD-K66175015']
all checks passed
```

## Citing it

- Subramanian A, et al. A Next Generation Connectivity Map: L1000 Platform and the First
  1,000,000 Profiles. *Cell* 2017. PMID 29195078. GEO GSE92742 and GSE70138.
- Enache OM, et al. The GCTx format and cmap{Py, R, M, J} packages. *Bioinformatics* 2019.
  PMID 30203022 (if you use cmapPy).
