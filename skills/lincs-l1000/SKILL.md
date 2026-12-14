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
datasets: [https://ftp.ncbi.nlm.nih.gov/geo/series/GSE92nnn/GSE92742/suppl/GSE92742_SHA512SUMS.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE92nnn/GSE92742/suppl/GSE92742_Broad_LINCS_pert_info.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE92nnn/GSE92742/suppl/GSE92742_Broad_LINCS_sig_info.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE92nnn/GSE92742/suppl/GSE92742_Broad_LINCS_gene_info.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE92nnn/GSE92742/suppl/GSE92742_Broad_LINCS_cell_info.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_SHA512SUMS.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_Broad_LINCS_pert_info_2017-03-06.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_Broad_LINCS_sig_info_2017-03-06.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_Broad_LINCS_gene_info_2017-03-06.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_Broad_LINCS_cell_info_2017-04-28.txt.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/GSE70138_Broad_LINCS_Level5_COMPZ_n118050x12328_2017-03-06.gctx.gz, https://ftp.ncbi.nlm.nih.gov/geo/series/GSE92nnn/GSE92742/suppl/GSE92742_Broad_LINCS_Level5_COMPZ.MODZ_n473647x12328.gctx.gz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: GEO GSE92742 and GSE70138 metadata files and the GSE70138 Level 5 GCTX (5.4 GB gzipped, checked against the series SHA512SUMS; downloaded 2026-12-13 over one connection in 2 h 12 min) / cmapPy 4.0.1 with h5py 3.16.0 and pandas 3.1.2 / Python 3.14.6 standard library / pubchem PUG REST for the vorinostat InChIKey
  executed: 6
  unverified: 0
---
# LINCS L1000 — the Connectivity Map perturbation signatures

L1000 is the answer to *what does this compound, knockdown or overexpression do to a cell's
transcriptome*. The Broad Institute's LINCS Center measured 978 "landmark" genes by a
bead-based assay, inferred the rest of 12,328 genes, and collapsed replicate profiles into
**signatures**: columns of moderated z-scores, each with its own `sig_id`. Perturbation, cell
line, dose and time do **not** identify a signature uniquely, because the same treatment was
run on more than one plate: Phase II has four vorinostat signatures for MCF7 at `10.0 um`,
`24 h` (`LJP007_MCF7_24H:A03`, `LJP008_MCF7_24H:A03` and two more), and 4,470 such groups of
compound signatures in all. Key on `sig_id`, and never deduplicate on those four fields.
That is the Connectivity Map: signatures you can compare with your own, or with each other,
to find perturbations that mimic or oppose a state.

**Where the data lives, and on what terms (checked 2026-12-13).** This skill reads the two
frozen deposits on NCBI GEO: **GSE92742** (Phase I, 2017: 473,647 signatures) and **GSE70138**
(Phase II, 2017: 118,050 signatures). Both download over `https` with no account, no key and
no click-through. The deposits carry no licence of their own. NCBI's
[molecular data usage policy](https://www.ncbi.nlm.nih.gov/home/about/policies/#data) says
"NCBI itself places no restrictions on the use or distribution of the data contained therein",
and adds that "some submitters of the original data … may claim patent, copyright, or other
intellectual property rights in all or a portion of the data". Cite Subramanian et al. 2017
(*Cell*, PMID 29195078) when you use them. Every file is listed in the series' own
`SHA512SUMS`, and the blocks below check each download against it. That catches a truncated or
corrupted download; it cannot catch a deliberate replacement, because the manifest comes from
the same host as the files.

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
stops here instead of reading as fewer rows. GEO's missing-value sentinel is `-666`, written
in several forms (`-666`, `-666.0`, `-666.000000`, `-666 -666`, and pipe-joined combinations
of these in Phase I's dose columns); `restricted` in the structure columns means the structure
was withheld. `read_table` turns all of them into `None`, and refuses any row whose field
count differs from the header.

```python
import gzip, hashlib, os, re, urllib.error, urllib.request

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
NULL_PART = re.compile(r"-666(\.0+)?( -666(\.0+)?)?")      # -666, -666.0, -666 -666, ...
WITHHELD = {"inchi_key", "inchi_key_prefix", "canonical_smiles"}   # "restricted" = structure withheld


def fetch(url, path):
    """Download url to path via a .part file; raise with the reason on any HTTP or network failure."""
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


def parse_sums(path):
    with gzip.open(path, "rt") as fh:
        sums = {name: digest for digest, name in (line.split() for line in fh if line.strip())}
    if not sums or any(len(d) != 128 for d in sums.values()):
        raise ValueError(f"{path} is not a SHA512SUMS file")
    return sums


def checksums(release):
    """GEO's SHA-512 manifest for a release; a broken cached copy is fetched again."""
    folder, acc, _ = RELEASES[release]
    path = f"lincs/{acc}_SHA512SUMS.txt.gz"
    if os.path.exists(path):
        try:
            return parse_sums(path)
        except (OSError, EOFError, ValueError):
            os.remove(path)
    fetch(f"{GEO}/{folder}/{acc}_SHA512SUMS.txt.gz", path + ".new")
    try:
        sums = parse_sums(path + ".new")
    except (OSError, EOFError, ValueError) as e:
        os.remove(path + ".new")
        raise RuntimeError(f"{acc}_SHA512SUMS from GEO is unreadable ({e}); run again") from None
    os.replace(path + ".new", path)
    return sums


def get_metadata(release):
    """Fetch the four metadata tables for a release and check each against GEO's SHA-512."""
    folder, acc, files = RELEASES[release]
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
            raise RuntimeError(f"{name}: SHA-512 does not match {acc}_SHA512SUMS; deleted, run again")
        paths[kind] = path
    return paths


def is_missing(column, value):
    if value == "" or (column in WITHHELD and value == "restricted"):
        return True
    return all(NULL_PART.fullmatch(part) for part in value.split("|"))


def read_table(path, required):
    """Rows of a LINCS metadata table as dicts, every missing-value form as None."""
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
            rows.append({k: (None if is_missing(k, v) else v) for k, v in zip(header, cells)})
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
Phase I's `pert_info` has `pubchem_cid` and `is_touchstone`; Phase II's does not. Phase I's
vehicle controls sometimes carry a dose (2,832 of them read `0.1 %`, the DMSO concentration);
Phase II's never do. Compare doses
across phases only after parsing both forms yourself, and check the unit.

## Find a compound's signatures: join on InChIKey, never the name

`pert_iname` is a display name, not an identifier. In Phase I, **447 compound names map to more
than one `pert_id`**, and in Phase II 26 do. Some of those are different structures under one
name: Phase II's two `afatinib` entries carry different InChIKeys. The reverse also happens:
29 InChIKeys in Phase I (3 in Phase II) sit on more than one `pert_id` (the same structure
registered more than once), so a lookup by a single `pert_id` misses signatures. Resolve the compound to a full
InChIKey first (the `pubchem` skill does this from a name), then collect every `pert_id` with
that key, then every signature with those ids.

```python
from collections import defaultdict

INCHIKEY = re.compile(r"[A-Z]{14}-[A-Z]{10}-[A-Z]")


def compound_ids(perts, inchi_key):
    """pert_ids whose full InChIKey matches: the structure, not the name, is the join key."""
    if not inchi_key or not INCHIKEY.fullmatch(inchi_key):
        raise ValueError(f"{inchi_key!r}: no structure key; this compound can't be joined by InChIKey")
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
   names on more than one pert_id: 447; InChIKeys on more than one pert_id: 29; compounds with no InChIKey: 77
phase2: ['BRD-K81418486'] -> 210 signatures in 22 cell lines; doses ['0.04 um', '0.12 um', '0.37 um', '1.0 um', '1.11 um', '10.0 um'] ...; dose missing on 0
   names on more than one pert_id: 26; InChIKeys on more than one pert_id: 3; compounds with no InChIKey: 2
```

77 Phase I compounds have no InChIKey (63 `-666`, 14 `restricted`) and so do 2 in Phase II; for
those the `pert_id` is the only safe key. A placeholder is not a structure: never group
compounds on it.

**Genetic perturbations have no target id.** `sig_info` and `pert_info` carry no Entrez id for
the gene a knockdown, overexpression or CRISPR perturbation targets: the target is only
`pert_iname`, a gene symbol (Phase II's AKT2 knockdown is `pert_id` `BRDN0001054785`; AKT2 is
`pr_gene_id` 208 in `gene_info`). Mapping a target to Entrez is therefore a label join, and it
needs checking: `gene_info` covers 4,068 of Phase I's 5,077 target names and 50 of Phase II's
53 (it lists only the 12,328 measured or inferred genes, and some names are mutants such as
`ABL1_T315I`). Map the rest with the `ncbi-gene` skill, and treat a symbol that resolves to
more than one gene, or to none, as unresolved rather than guessing.

## Get the Level 5 matrix

The matrix is gzipped HDF5, and HDF5 cannot be read while compressed, so there is no partial
download: the whole file comes down and is unzipped once. Phase II's is 5.4 GB gzipped (about
5.8 GB unzipped); Phase I's is 20 GB. GEO served between 0.3 and 0.9 MB/s on 2026-12-13, whether
over one connection or four, and answered `503` to sixteen at once, so plan on two to three
hours for Phase II (it took 2 h 12 min on 2026-12-13). The block uses one connection and
resumes a partial file only when the
server confirms the offset (`206` with a matching `Content-Range`; otherwise it starts the part
over). It backs off on `429`/`503`, restarts on `416`, and retries dropped or truncated reads.
It checks the SHA-512 before unzipping, hashes the unzipped GCTX with SHA-256 as it writes
it, and records both hashes and the size in a `.verified` marker. An existing `.gctx` counts as
done only if that marker matches the manifest hash and the file size. Run it
in the same session after the metadata block, which defines `GEO`, `checksums` and the imports.

This block and the next cover **Phase II**. For Phase I, set `NAME` to
`GSE92742_Broad_LINCS_Level5_COMPZ.MODZ_n473647x12328.gctx.gz` (20 GB), the folder to
`GSE92nnn/GSE92742/suppl` and the release to `"phase1"`, in both blocks.

```python
import hashlib, http.client, shutil, time

NAME = "GSE70138_Broad_LINCS_Level5_COMPZ_n118050x12328_2017-03-06.gctx.gz"   # Phase II, 5.4 GB
URL = f"{GEO}/GSE70nnn/GSE70138/suppl/{NAME}"
gz, gctx = f"lincs/{NAME}", f"lincs/{NAME[:-3]}"
mark = gctx + ".verified"          # "<SHA-512 of the gz> <gctx size> <gctx SHA-256>", written at unzip


def download(url, path, size):
    """Fetch url to path over one connection, resuming a partial file; retry on throttling and drops."""
    part = path + ".part"
    for attempt in range(30):
        have = os.path.getsize(part) if os.path.exists(part) else 0
        if have > size:
            os.remove(part)                                        # cannot be this file: start over
            continue
        if have == size:
            os.replace(part, path)
            return
        req = urllib.request.Request(url, headers={"Range": f"bytes={have}-"})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                if r.status != 206 or not r.headers.get("Content-Range", "").startswith(f"bytes {have}-"):
                    if os.path.exists(part):
                        os.remove(part)                            # server ignored the offset: restart
                    continue
                with open(part, "ab") as out:
                    shutil.copyfileobj(r, out, 1 << 20)
        except urllib.error.HTTPError as e:
            if e.code == 416:                                      # offset past the end: start over
                os.remove(part)
            elif e.code in (429, 503):
                time.sleep(min(300, 15 * (attempt + 1)))           # GEO throttling: back off
            else:
                raise RuntimeError(f"{url}: HTTP {e.code}") from None
        except (http.client.HTTPException, urllib.error.URLError, OSError):
            time.sleep(min(300, 15 * (attempt + 1)))               # dropped or truncated: resume
    raise RuntimeError(f"{path}: still incomplete after retries; run again to resume")


want = checksums("phase2")[NAME]
recorded = open(mark).read().split() if os.path.exists(mark) else []
done = (os.path.exists(gctx) and len(recorded) == 3
        and recorded[:2] == [want, str(os.path.getsize(gctx))])
if not done:
    if not os.path.exists(gz):
        with urllib.request.urlopen(urllib.request.Request(URL, method="HEAD"), timeout=60) as r:
            size = int(r.headers["Content-Length"])
        download(URL, gz, size)
    with open(gz, "rb") as fh:
        digest = hashlib.file_digest(fh, "sha512").hexdigest()
    if digest != want:
        os.remove(gz)
        raise RuntimeError(f"{NAME}: SHA-512 does not match GSE70138_SHA512SUMS; deleted, run again")
    unzipped = hashlib.sha256()
    with gzip.open(gz, "rb") as src, open(gctx + ".tmp", "wb") as out:   # GCTX is HDF5: unzip it once
        while chunk := src.read(1 << 24):
            unzipped.update(chunk)
            out.write(chunk)
    os.replace(gctx + ".tmp", gctx)
    with open(mark, "w") as fh:
        fh.write(f"{want} {os.path.getsize(gctx)} {unzipped.hexdigest()}\n")
    os.remove(gz)
print(gctx, f"{os.path.getsize(gctx) / 1e9:.1f} GB, verified against GEO's SHA-512")
```

## Read only the signatures you need

`cmapPy` (BSD-3-Clause, the Broad's own reader) reads a GCTX by column and row id without
loading the matrix. Install it once:

```bash
python3 -m venv lincs-env && . lincs-env/bin/activate && python3 -m pip install "cmapPy==4.0.1"
```

The block refuses to read a GCTX without a `.verified` marker whose size matches the file. By
default it checks the size only; set `FULL_CHECK = True` to re-hash the whole 5.8 GB file
against the marker's SHA-256 first, which catches a same-size corruption. It selects signatures
for **every** `pert_id` the InChIKey resolves to, not just the first registration, and prints
which ones it used. `compound_ids` refuses a missing or placeholder key rather than matching
every compound that has none.

Column ids are `sig_id`s; row ids are Entrez gene ids **as strings**. Ask for the 978 landmark
rows unless you need the inferred genes: those are imputed from the landmarks, so they add
dimensions without adding independent measurements. Run this after the metadata and compound blocks, in
the same session, with the environment active.

```python
import hashlib
from cmapPy.pandasGEXpress.parse import parse

FULL_CHECK = False        # True re-hashes the 5.8 GB GCTX against its marker first (slow)
gctx = "lincs/GSE70138_Broad_LINCS_Level5_COMPZ_n118050x12328_2017-03-06.gctx"
try:
    _, size, sha256 = open(gctx + ".verified").read().split()
except (OSError, ValueError):
    raise SystemExit("no verification marker for the GCTX; run the download block first") from None
if os.path.getsize(gctx) != int(size):
    raise SystemExit("the GCTX is not the size it was when verified; run the download block again")
if FULL_CHECK:
    with open(gctx, "rb") as fh:
        if hashlib.file_digest(fh, "sha256").hexdigest() != sha256:
            raise SystemExit("the GCTX has changed since it was verified; delete it and download again")

paths = get_metadata("phase2")
perts = read_table(paths["pert"], ["pert_id", "pert_type", "inchi_key"])
sigs = read_table(paths["sig"], ["sig_id", "pert_id", "cell_id", "pert_idose", "pert_itime"])
genes = read_table(paths["gene"], ["pr_gene_id", "pr_gene_symbol", "pr_is_lm"])
symbol = {g["pr_gene_id"]: g["pr_gene_symbol"] for g in genes}
landmark = [g["pr_gene_id"] for g in genes if g["pr_is_lm"] == "1"]          # the 978 measured genes

pert_ids = set(compound_ids(perts, "WAEXFXRVDQXREF-UHFFFAOYSA-N"))           # every registration
chosen = [s for s in signatures_for(sigs, pert_ids) if s["cell_id"] == "MCF7" and s["pert_itime"] == "24 h"]
wanted = [s["sig_id"] for s in chosen]                                      # key on sig_id, always
if not wanted:
    raise SystemExit("no signatures match that compound, cell line and time; nothing to rank")
gct = parse(gctx, cid=wanted, rid=landmark)          # reads only these columns and rows
z = gct.data_df                                      # rows: Entrez ids (strings), columns: sig_id, values: z
if sorted(z.columns) != sorted(wanted) or len(z.index) != len(landmark):
    raise RuntimeError(f"asked for {len(wanted)} x {len(landmark)}, got {z.shape}")
print(f"pert_ids {sorted(pert_ids)} | matrix {z.shape} | doses",
      sorted({s["pert_idose"] for s in chosen}, key=lambda d: float(d.split()[0])))
mean = z.mean(axis=1).sort_values()
print("most down:", [symbol[g] for g in mean.index[:8]])
print("most up:  ", [symbol[g] for g in mean.index[-8:][::-1]])
```

Output on 2026-12-13, on the downloaded Phase II file (9 vorinostat signatures in MCF7 at
24 h, across six doses and two plates):

```text
pert_ids ['BRD-K81418486'] | matrix (978, 9) | doses ['0.04 um', '0.12 um', '0.37 um', '1.11 um', '3.33 um', '10.0 um']
most down: ['ADI1', 'PCBD1', 'XBP1', 'NRIP1', 'SPR', 'PUF60', 'BDH1', 'MYC']
most up:   ['ALDOC', 'HMOX1', 'STX1A', 'FOXO4', 'GRN', 'NPC1', 'POLD4', 'MCOLN1']
```

The mean is taken over every chosen signature, so it mixes doses; filter `chosen` on
`pert_idose` first when dose matters. The block refuses to rank an empty selection rather than
printing rankings of `NaN`.

## Try it

**Data.** GEO series GSE70138 (Phase II of the LINCS L1000 Connectivity Map, deposited 2017,
frozen): its `SHA512SUMS`, `pert_info` and `sig_info` files, 2 MB together, no account, no
licence stated on the record. Last confirmed reachable 2026-12-13.

**Run.** The block works in a fresh temporary directory and writes nothing elsewhere.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
python3 - <<'EOF'
import gzip, hashlib, re, urllib.error, urllib.request
from collections import defaultdict

BASE = "https://ftp.ncbi.nlm.nih.gov/geo/series/GSE70nnn/GSE70138/suppl/"
FILES = ["GSE70138_SHA512SUMS.txt.gz", "GSE70138_Broad_LINCS_pert_info_2017-03-06.txt.gz",
         "GSE70138_Broad_LINCS_sig_info_2017-03-06.txt.gz"]
NULL_PART = re.compile(r"-666(\.0+)?( -666(\.0+)?)?")
WITHHELD = {"inchi_key", "inchi_key_prefix", "canonical_smiles"}

def fetch(name):
    try:
        with urllib.request.urlopen(BASE + name, timeout=120) as r:
            data = r.read()
    except (urllib.error.URLError, OSError) as e:
        raise SystemExit(f"FAILED to fetch {name}: {e} (a network or GEO problem, not a skill failure; re-run)")
    with open(name, "wb") as out:
        out.write(data)
    return data

def is_missing(column, value):
    if value == "" or (column in WITHHELD and value == "restricted"):
        return True
    return all(NULL_PART.fullmatch(part) for part in value.split("|"))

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
            rows.append({k: (None if is_missing(k, v) else v) for k, v in zip(header, cells)})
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
ids = [s["sig_id"] for s in sigs]
check(all(ids) and len(set(ids)) == len(ids), "sig_id is missing or repeated")
check(all(s["pert_id"] for s in sigs), "a signature has no pert_id")
check(not any(v is not None and is_missing(k, v) for row in perts + sigs for k, v in row.items()),
      "a missing-value sentinel survived reading")
vehicles = [s for s in sigs if s["pert_type"] == "ctl_vehicle"]
check(vehicles and all(s["pert_idose"] is None for s in vehicles), "a Phase II vehicle control carries a dose")

by_key, by_name = defaultdict(set), defaultdict(set)
for p in perts:
    if p["pert_type"] == "trt_cp":
        by_name[p["pert_iname"]].add(p["pert_id"])
        if p["inchi_key"]:
            by_key[p["inchi_key"]].add(p["pert_id"])
vorinostat = sorted(by_key["WAEXFXRVDQXREF-UHFFFAOYSA-N"])
check(vorinostat == ["BRD-K81418486"], f"vorinostat by InChIKey gave {vorinostat}")
afatinib = sorted(by_name["afatinib"])
keys = {p["inchi_key"] for p in perts if p["pert_id"] in afatinib}
check(len(afatinib) == 2 and len(keys) == 2 and None not in keys,
      f"afatinib by name gave {afatinib} with InChIKeys {keys}")
check(None not in by_key and "restricted" not in by_key, "a placeholder was counted as a structure")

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
  `sig_id` is present and unique and every signature has a `pert_id`; no missing-value form
  survives reading; every Phase II vehicle control is undosed; vorinostat's InChIKey resolves to
  exactly `BRD-K81418486`; the name `afatinib` resolves to two `pert_id`s with two different,
  real InChIKeys, which is the name trap; no placeholder is counted as a structure; and the
  reader refuses a table with a missing field instead of returning fewer rows. Each check was
  confirmed to fail on a deliberate break: a placeholder key on afatinib, a dose on a vehicle
  control, a missing `sig_id`, a reader without the field-count check, a reader without
  missing-value handling, `restricted` kept as a key, and a wrong InChIKey.
- Observed values, fixed by the 2017 deposit: 118,050 signatures, 210 of them vorinostat. A
  change means the files were replaced. The checksum check reports corruption, but not a
  replacement made together with the manifest, since both come from GEO.

Output on 2026-12-13:

```text
signatures 118050 | compounds 1791 InChIKeys | vorinostat 210 signatures | afatinib name -> ['BRD-A58767537', 'BRD-K66175015']
all checks passed
```

## Citing it

- Subramanian A, et al. A Next Generation Connectivity Map: L1000 Platform and the First
  1,000,000 Profiles. *Cell* 2017. PMID 29195078. GEO GSE92742 and GSE70138.
- Enache OM, et al. The GCTx format and cmap{Py, R, M, J} packages. *Bioinformatics* 2019.
  PMID 30203022 (if you use cmapPy).
