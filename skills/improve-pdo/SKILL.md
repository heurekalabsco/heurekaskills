---
name: improve-pdo
description: Get the IMPROVE patient-derived organoid (PDO) drug-screening dataset from Zenodo (CC BY 4.0, no account) - four PDO studies (colorectal, head and neck, sarcoma) with dose-response AUC, matched omics, and cell-line screens - reading single files from the 861 MB zip by verified HTTP range, with its cancer-blind and random benchmark splits.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [drug-discovery, cancer, public-data]
covers: [patient-derived organoid, pdo, organoid, drug response, drug screening, dose response, auc, ic50, drug response prediction, drp, improve, colorectal cancer, head and neck cancer, sarcoma, hcmi, ctrp, gdsc, ccle, gcsi, cell line, depmap, multi-omics, gene expression, copy number, methylation, mutation, benchmark, cross-validation, cancer-blind split, zenodo]
papers: [doi:10.48550/arXiv.2611.15769]
access: [open]
datasets: [https://zenodo.org/api/records/22920452, https://zenodo.org/api/records/22920452/files/v-1.0.0.zip/content]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: Zenodo record 22920452 version 1.0.0 (v-1.0.0.zip, 861,243,889 bytes, md5 3b66f33df039f4ff306019f73ea9efe9), members read by HTTP range through zipfile, central directory pinned by SHA-256 / Python 3.14.6 standard library
  executed: 3
  unverified: 0
---
# IMPROVE PDO drug screening — organoid drug responses with matched omics

Most drug-response models are trained on immortalised cancer cell lines, which differ from
patient tumours. This dataset, released with Zhu et al. (arXiv:2611.15769, 2026) for the NCI
IMPROVE project, adds **four drug-screening studies on patient-derived organoids (PDOs)** from
colorectal cancer, head and neck cancer and sarcoma, with dose-response measurements, matched
omics, and the cell-line screens they are meant to be trained alongside. It ships ready-made
**cancer-blind** and **random** cross-validation splits for benchmarking drug-response
prediction.

**Where it lives, and on what terms (checked 2026-12-14).** One Zenodo record,
[10.5281/zenodo.22920452](https://doi.org/10.5281/zenodo.22920452), version 1.0.0, published
2026-11-14, licence **CC BY 4.0** in the record's metadata. Open access: no account, no key,
no click-through. The record is a single zip, `v-1.0.0.zip`, 861,243,889 bytes, md5
`3b66f33df039f4ff306019f73ea9efe9`. The cell-line part is compiled from public screens (CTRPv2,
GDSCv1, GDSCv2, CCLE, gCSI) and DepMap's cell-line table (`Model.csv`); those sources ask to be
cited, and their own terms may also apply to that part. Cite Zhu et al. and the Zenodo record.

**What it adds to the registry.** `depmap` and `lincs-l1000` are cell-line resources, and
`chembl` and `pubchem` describe compounds. This is organoid drug response: per-organoid,
per-drug AUCs measured in PDOs, on the same scale and file layout as the cell-line screens, so
a model can be trained on cell lines and tested on organoids. `zenodo` covers the repository in
general; this skill covers this one record.

## What is in the zip

All under `v-1.0.0/`; 993 members, deflate-compressed. Sizes measured 2026-12-14.

| member | uncompressed | in the zip | what it is |
|---|---|---|---|
| `y_data/response.tsv` | 46 MB | 14 MB | every screening experiment, one row each; use `auc` |
| `x_data/drug_SMILES.tsv` | 0.2 MB | 36 KB | one structure per `improve_chem_id` (1,563 rows) |
| `x_data/drug_info.tsv` | 0.3 MB | 0.1 MB | names, PubChem and CAS ids; several rows per compound |
| `x_data/Model.csv` | 0.7 MB | 0.1 MB | DepMap's cell-line table (`ModelID` = `ACH-…`) |
| `x_data/cancer_gene_expression.tsv` | 452 MB | 119 MB | expression, cell lines and PDOs |
| `x_data/cancer_copy_number.tsv` | 497 MB | 5 MB | gene-level copy number |
| `x_data/cancer_DNA_methylation.tsv` | 127 MB | 36 MB | methylation beta values |
| `x_data/cancer_mutation_long_format.tsv` | 153 MB | 22 MB | annotated somatic mutations |
| `x_data/drug_mordred.tsv`, `drug_ecfp4_nbits512.tsv` | 22 MB, 1.6 MB | 8.6 MB, 93 KB | compound descriptors and fingerprints |
| `splits/cancer-blind/`, `splits/random/` | — | — | 416 and 559 row-index files |
| `ReadMe.txt` | 3 KB | 1 KB | the authors' description of every file |

`response.tsv` has 468,725 rows. Its `source` column says which screen each row came from:
CTRPv2 282,745; GDSCv1 119,758; GDSCv2 53,893; CCLE 5,803; gCSI 3,130; and the four PDO
studies. In the PDO studies, rows whose `improve_sample_id` is not a DepMap `ACH-…` id are
organoids:

| study (`source`) | organoid rows | organoids | drugs | organoid ids |
|---|---|---|---|---|
| Pilot 1 | 1,316 | 47 | 37 | `CO-…`, `CR-…` colorectal; `HN-…` head and neck |
| IMPROVE dataset 1 | 400 | 4 | 100 | `PDM-…` (HCMI colorectal models) |
| IMPROVE dataset 2 | 200 | 5 | 40 | `PDM-…` |
| IMPROVE dataset 3 | 1,000 | 10 | 100 | `PDM-…` and `SARC-…` sarcoma |

That is 2,916 organoid rows, 57 distinct organoids (some `PDM-…` models appear in more than one
study) and 117 drugs. IMPROVE datasets 1–3 also screened cell lines alongside the organoids
(for example 200 `ACH-…` rows in IMPROVE dataset 1). The cancer types come from the id prefixes,
as the record's `ReadMe.txt` defines them.

**Reading the responses.** `auc` is the area under the fitted dose-response curve, 0–1, and is
the value the authors say to model; it is never blank. `ic50`, `ec50` and the other fit
parameters can be blank. In four IMPROVE dataset 3 rows, the standard errors `ec50_se`,
`einf_se`, `hs_se` and `e0_se` are `inf`: the fit could not bound those parameters. The helper
keeps those as `float('inf')` and refuses `inf` or `NaN` anywhere else.

**Splits are row positions, not ids.** Each split file lists 0-based positions in
`response.tsv`'s data rows (the header is not a row). This was checked at the boundaries: in
`splits/cancer-blind/`, `IMPROVE dataset 1_ccl_ids.txt` lists rows 465329–465528, all `ACH-…`
cell lines in IMPROVE dataset 1, and `IMPROVE dataset 1_pdo_ids.txt` starts at 465529, the first
organoid row. So a split is only meaningful against this exact `response.tsv`, which is why the
helper pins the record version. The `ReadMe.txt` gives the naming scheme:
`{study}_pdo_ids.txt`, `{study}_ccl_ids.txt`, `{study}_split_{j}_{train|val|test}_ids.txt`,
`ccl_split_{i}_{train|val|test}_ids.txt`, and `{study}_split_{j}_ccl_split_{i}_train_ids.txt`
for a training set combining both. One file, `splits/random/Pilot 1_ccl_ids.txt`, is empty
(0 bytes), because Pilot 1 screened no cell lines.

**Join on identifiers.** Cell lines are DepMap `ModelID`s (`ACH-…`), which join to `Model.csv`
and to the `depmap` skill. Compounds are `improve_chem_id`s (`Drug_…`): join them to
`drug_SMILES.tsv`, which has exactly one structure per id. Don't join on `drug_info.tsv`'s
`NAME`: it has several rows per compound and 258 compounds carry more than one spelling (for
example `AEW541` and `AEW-541`). Only 3 of the 117 organoid drugs have a `PUBCHEM_ID`; to reach
PubChem or ChEMBL, look the `canSMILES` up with the `pubchem` skill.

## Setup: a helper that reads one file at a time

The zip is 861 MB, and Zenodo served it at about 75 KB/s on 2026-12-14, so a full download
takes hours. The helper reads only the members you ask for. It wraps the remote zip in a
seekable file whose every read is one HTTP range request, and hands that to the standard
library's `zipfile`, which reads the central directory, checks each member's local header
against it, and checks the member's length and CRC-32 as it inflates. A range reply must be
`206` with exactly the requested `Content-Range`, and the helper never reads more than one byte
past the requested length, so a misbehaving server cannot make it download the whole file.

**Tying the bytes to the pinned archive.** Before reading any member the helper checks the
record: version 1.0.0, licence `cc-by-4.0`, one file of the pinned name, size and md5. Zenodo
sends no `ETag` on range replies, so the helper fetches the zip's central directory and end
record (its last 136,330 bytes, which hold every member's name, size and CRC-32) in one request,
checks it against the pinned SHA-256, and only then lets `zipfile` parse it, from that verified
copy in memory: the parser never sees a second, possibly different, reply for those bytes.
Every member is then CRC-checked against that directory. A newer version, or bytes
from a different archive, stop with an error instead of silently changing which rows the
splits point at.

Fetched members are cached in `./pdo_cache/` (or `$PDO_CACHE`) under a key derived from the
member's exact path, with a sidecar holding the path, size and SHA-256; a cached copy is reused
only if all of them match, so even a key collision could not return another member's bytes. Small members take a second or two; `response.tsv` (14 MB in the
zip) took 3 to 12 minutes on 2026-12-14, depending on Zenodo's speed. Python 3.11 or later,
standard library only.

```bash
[ -e pdo.py ] && { echo "pdo.py already exists here; not overwriting it"; exit 1; }
cat > pdo.py <<'EOF'
"""IMPROVE PDO_DRP helper: read single members of the pinned Zenodo zip by verified HTTP range."""
import csv, hashlib, http.client, io, json, math, os, tempfile, time, urllib.error, urllib.request, zipfile, zlib

RECORD = "https://zenodo.org/api/records/22920452"
ZIP = RECORD + "/files/v-1.0.0.zip/content"
PIN = {"version": "1.0.0", "key": "v-1.0.0.zip", "size": 861243889,
       "md5": "3b66f33df039f4ff306019f73ea9efe9", "license": "cc-by-4.0",
       # The zip's central directory and end record start at cd_offset (its last 136,330
       # bytes) and hold every member's name, size and CRC-32. Zenodo sends no ETag on range
       # replies, so this SHA-256 is what ties the bytes we read to the pinned archive.
       "cd_offset": 861107559,
       "cd_sha256": "63efe6d04cffecbae96eda87228355b596cf04635caa8f2690875f29f1a82f0a"}
PREFIX = "v-1.0.0/"
CACHE = os.environ.get("PDO_CACHE", os.path.join(os.getcwd(), "pdo_cache"))
RESPONSE_HEADER = ["source", "improve_sample_id", "improve_chem_id", "study", "auc", "ic50",
                   "aac1", "auc1", "dss1", "r2fit", "ec50", "ec50_se", "einf", "einf_se",
                   "hs", "hs_se", "e0", "e0_se"]
SE_FIELDS = {"ec50_se", "einf_se", "hs_se", "e0_se"}
PDO_STUDIES = ("Pilot 1", "IMPROVE dataset 1", "IMPROVE dataset 2", "IMPROVE dataset 3")


class PDOError(RuntimeError):
    """A request failed, or a reply or file was not what the pinned record serves."""


class NotFound(PDOError):
    """The member is not in the pinned zip."""


def _open(url, headers=None, timeout=300):
    req = urllib.request.Request(url, headers={"User-Agent": "heurekaskills-improve-pdo/1.0", **(headers or {})})
    return urllib.request.urlopen(req, timeout=timeout)


def _retry(fn, what, tries=4):
    for k in range(tries):
        try:
            return fn()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and k < tries - 1:
                time.sleep(5 * (k + 1)); continue
            raise PDOError(f"{what}: HTTP {e.code}") from e
        except (OSError, http.client.HTTPException) as e:
            if k < tries - 1:
                time.sleep(5 * (k + 1)); continue
            raise PDOError(f"{what}: {e!r}") from e


_RECORD = None


def record():
    """The Zenodo record, checked against the pinned version, licence and file (once per process)."""
    global _RECORD
    if _RECORD is not None:
        return _RECORD
    def go():
        with _open(RECORD) as r:
            if r.status != 200:
                raise PDOError(f"record: HTTP {r.status}")
            return r.read()
    try:
        rec = json.loads(_retry(go, "record"))
    except ValueError as e:
        raise PDOError("record reply is not JSON") from e
    m = rec.get("metadata") or {}
    got = {"status": rec.get("status"), "version": m.get("version"), "license": (m.get("license") or {}).get("id"),
           "files": [(f.get("key"), f.get("size"), f.get("checksum")) for f in rec.get("files") or []]}
    want = {"status": "published", "version": PIN["version"], "license": PIN["license"],
            "files": [(PIN["key"], PIN["size"], "md5:" + PIN["md5"])]}
    if got != want:
        raise PDOError(f"record differs from the pinned version 1.0.0: {got}")
    _RECORD = rec
    return rec


class RangeFile(io.RawIOBase):
    """A read-only, seekable view of the remote zip. Reads inside the verified tail come from
    memory; every other read is one capped Range request."""

    def __init__(self, url=ZIP):
        self.url, self.size, self.pos = url, PIN["size"], 0
        self.tail_start, self.tail = self.size, b""

    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.pos

    def seek(self, off, whence=0):
        self.pos = off if whence == 0 else (self.pos + off if whence == 1 else self.size + off)
        if self.pos < 0:
            raise ValueError("negative seek")
        return self.pos

    def readinto(self, buf):
        if self.pos >= self.size or not len(buf):
            return 0
        a = self.pos
        if a >= self.tail_start:                 # verified bytes, never re-requested
            n = min(len(buf), self.size - a)
            buf[:n] = self.tail[a - self.tail_start:a - self.tail_start + n]
            self.pos += n
            return n
        n = min(len(buf), self.tail_start - a)   # stop at the verified tail
        data = self.fetch(a, a + n - 1)
        buf[:n] = data
        self.pos += n
        return n

    def fetch(self, a, b):
        n = b - a + 1
        def go():
            with _open(self.url, {"Range": f"bytes={a}-{b}"}) as r:
                if r.status != 206:
                    raise PDOError(f"range {a}-{b}: HTTP {r.status}, expected 206")
                cr = r.headers.get("Content-Range", "")
                if cr != f"bytes {a}-{b}/{self.size}":
                    raise PDOError(f"range {a}-{b}: Content-Range {cr!r}")
                data = r.read(n + 1)            # never more than one byte past what we asked for
                if len(data) > n:
                    raise PDOError(f"range {a}-{b}: {len(data)} bytes, expected {n}")
                if len(data) < n:               # a short body: the connection dropped; retried
                    raise ConnectionError(f"range {a}-{b}: {len(data)} of {n} bytes")
                return data
        return _retry(go, f"range {a}-{b}")


_ZIP = None


def archive():
    """The pinned zip, opened over HTTP range, with its central directory checked by hash."""
    global _ZIP
    if _ZIP is not None:
        return _ZIP
    record()
    rf = RangeFile()
    start = PIN["cd_offset"]
    tail = rf.fetch(start, rf.size - 1)          # hash first ...
    if hashlib.sha256(tail).hexdigest() != PIN["cd_sha256"]:
        raise PDOError("the zip's central directory is not the pinned archive's")
    rf.tail_start, rf.tail = start, tail         # ... then parse only the verified bytes
    try:
        zf = zipfile.ZipFile(io.BufferedReader(rf, buffer_size=1 << 20))
    except zipfile.BadZipFile as e:
        raise PDOError(f"not a readable zip: {e}") from e
    if zf.start_dir != start:
        raise PDOError(f"central directory at {zf.start_dir}, pinned at {start}")
    _ZIP = zf
    return zf


def _cache_paths(full):
    key = hashlib.sha256(full.encode()).hexdigest()[:24]
    base = os.path.join(CACHE, key + "_" + os.path.basename(full))
    return base, base + ".sha256.json"


def read_member(zf, full):
    """One member's bytes; zipfile checks local vs central headers, length and CRC-32."""
    try:
        return zf.read(full)
    except KeyError:
        raise NotFound(f"{full} is not in Zenodo record 22920452 v1.0.0") from None
    except (zipfile.BadZipFile, zlib.error, EOFError, ValueError, NotImplementedError) as e:
        raise PDOError(f"{full}: {e}") from e


def member(name):
    """Bytes of one member, verified; cached under a key derived from its exact path."""
    record()
    full = name if name.startswith(PREFIX) else PREFIX + name
    path, side = _cache_paths(full)
    try:
        with open(side) as fh:
            meta = json.load(fh)
        with open(path, "rb") as fh:
            data = fh.read()
        if (isinstance(meta, dict) and meta.get("member") == full and meta.get("cd_sha256") == PIN["cd_sha256"]
                and meta.get("size") == len(data) and meta.get("sha256") == hashlib.sha256(data).hexdigest()):
            return data
    except (OSError, ValueError):
        pass
    data = read_member(archive(), full)
    os.makedirs(CACHE, exist_ok=True)
    meta = {"member": full, "cd_sha256": PIN["cd_sha256"], "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
    for target, payload in ((path, data), (side, json.dumps(meta).encode())):
        fd, tmp = tempfile.mkstemp(dir=CACHE)
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(payload)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return data


def _id(s, field, row):
    if not s or s != s.strip():
        raise PDOError(f"row {row}: {field}={s!r} is blank or has surrounding whitespace")
    return s


def _num(s, field, row):
    """Blank -> None. Infinity (including overflow like 1e9999) only in the four SE columns."""
    if s == "":
        return None
    try:
        v = float(s)
    except ValueError:
        raise PDOError(f"row {row}: {field}={s!r} is not a number") from None
    if math.isnan(v) or (math.isinf(v) and not (field in SE_FIELDS and v > 0)):
        raise PDOError(f"row {row}: {field}={s!r} is not finite")
    return v


def _table(name, header, delimiter="\t"):
    text = member(name).decode("utf-8")
    rows = list(csv.reader(io.StringIO(text), delimiter=delimiter))
    if not rows or rows[0] != header:
        raise PDOError(f"{name}: unexpected header {rows[0][:6] if rows else None}")
    for i, r in enumerate(rows[1:]):
        if len(r) != len(header):
            raise PDOError(f"{name} row {i}: {len(r)} fields, expected {len(header)}")
    if len(rows) < 2:
        raise PDOError(f"{name}: no rows")
    return rows[1:]


def response():
    """y_data/response.tsv as a list of dicts; auc always present and within 0-1."""
    out = []
    for i, r in enumerate(_table("y_data/response.tsv", RESPONSE_HEADER)):
        d = dict(zip(RESPONSE_HEADER, r))
        for f in ("source", "improve_sample_id", "improve_chem_id"):
            _id(d[f], f, i)
        for f in RESPONSE_HEADER[4:]:
            d[f] = _num(d[f], f, i)
        if d["auc"] is None or not 0.0 <= d["auc"] <= 1.0:
            raise PDOError(f"row {i}: auc {d['auc']} outside 0-1")
        out.append(d)
    return out


def drugs():
    """x_data/drug_SMILES.tsv keyed by improve_chem_id (exactly one row each)."""
    out = {}
    for i, r in enumerate(_table("x_data/drug_SMILES.tsv", ["improve_chem_id", "SMILES", "canSMILES"])):
        cid = _id(r[0], "improve_chem_id", i)
        if not r[2] or cid in out:
            raise PDOError(f"drug row {i}: blank structure or repeated id {cid}")
        out[cid] = {"improve_chem_id": cid, "SMILES": r[1], "canSMILES": r[2]}
    return out


def models():
    """DepMap ModelIDs (ACH-...) from x_data/Model.csv."""
    text = member("x_data/Model.csv").decode("utf-8")
    rows = list(csv.reader(io.StringIO(text)))
    if not rows or rows[0][:1] != ["ModelID"]:
        raise PDOError("Model.csv: unexpected header")
    ids = [_id(r[0], "ModelID", i) for i, r in enumerate(rows[1:])]
    if not ids or len(set(ids)) != len(ids):
        raise PDOError("Model.csv: empty or repeated ModelID")
    return set(ids)


def split_models(name):
    """What a split file may contain, from its name: 'organoid', 'cell line' or 'mixed'."""
    if name.startswith("ccl_split_") or name.endswith("_ccl_ids.txt"):
        return "cell line"
    if "_ccl_split_" in name:
        return "mixed"                           # a PDO training set combined with cell lines
    return "organoid"                            # {study}_pdo_ids and {study}_split_{j}_{p}_ids


def split(kind, name, rows, study=None):
    """Row positions (0-based, into response()'s rows) from one split file, checked."""
    if kind not in ("random", "cancer-blind"):
        raise ValueError("kind must be 'random' or 'cancer-blind'")
    ids = []
    for tok in member(f"splits/{kind}/{name}").decode("utf-8").split():
        if not tok.isdigit():
            raise PDOError(f"{name}: {tok!r} is not a row position")
        ids.append(int(tok))
    if not ids:
        raise PDOError(f"{name}: empty split")
    if len(set(ids)) != len(ids):
        raise PDOError(f"{name}: repeated row position")
    if any(i >= len(rows) for i in ids):
        raise PDOError(f"{name}: position past the {len(rows)} rows of response.tsv")
    if study is not None and any(rows[i]["source"] != study for i in ids):
        raise PDOError(f"{name}: rows from outside {study!r}")
    models = split_models(name)
    if models != "mixed":
        cell = [rows[i]["improve_sample_id"].startswith("ACH-") for i in ids]
        if (models == "cell line" and not all(cell)) or (models == "organoid" and any(cell)):
            raise PDOError(f"{name}: a {models} split holds rows of the other kind")
    return ids
EOF
python3 -c "import pdo; print('pdo helper ready')"
```

`PDOError` means a request failed or a reply or file was not what the pinned record serves.
`NotFound` means only that the member name is not in the zip. Neither is ever turned into an
empty result. Identifiers with surrounding whitespace, extra or missing fields, and `NaN` or
infinity outside the four standard-error columns all raise `PDOError`.

## Organoid responses and a benchmark split

```python
import collections, pdo

rows = pdo.response()                          # 468,725 dicts; minutes the first time, cached after
drugs = pdo.drugs()

organoid = [r for r in rows if r["source"] in pdo.PDO_STUDIES
            and not r["improve_sample_id"].startswith("ACH-")]
print("organoid rows:", dict(collections.Counter(r["source"] for r in organoid)))

test = pdo.split("cancer-blind", "Pilot 1_split_0_test_ids.txt", rows, study="Pilot 1")
sample = rows[test[0]]
print("Pilot 1 split 0 test:", len(test), "rows; first:", sample["improve_sample_id"],
      sample["improve_chem_id"], f"auc {sample['auc']:.4f}", drugs[sample["improve_chem_id"]]["canSMILES"])
```

`split(..., study=...)` refuses an empty file, a position past the table, and any row from a
different study. It also checks each row's model type against the file's kind: `*_pdo_ids` and
`{study}_split_{j}_{train|val|test}_ids` must hold only organoid rows, `*_ccl_ids` and
`ccl_split_*` only `ACH-` cell lines, and the combined `*_ccl_split_*_train_ids` may hold both. On 2026-12-14 this printed:

```text
organoid rows: {'IMPROVE dataset 1': 400, 'IMPROVE dataset 2': 200, 'IMPROVE dataset 3': 1000, 'Pilot 1': 1316}
Pilot 1 split 0 test: 112 rows; first: CO-031 Drug_538 auc 0.8640 Cn1cncc1[C@](N)(c1ccc(Cl)cc1)c1ccc2c(c1)c(-c1cccc(Cl)c1)cc(=O)n2C
```

## Get the files

To keep the whole record, download the zip and check its md5 against the record before
unzipping. At the speed measured on 2026-12-14 that is several hours:

```text
https://zenodo.org/api/records/22920452/files/v-1.0.0.zip/content
md5 3b66f33df039f4ff306019f73ea9efe9, 861,243,889 bytes
```

For one or a few members, `pdo.member("x_data/drug_info.tsv")` and the like are faster, and
verified the same way.

## Try it

**Data.** Zenodo record 22920452 version 1.0.0 (CC BY 4.0, open): its metadata, the zip's
central directory, and members read by range: `response.tsv` (14 MB compressed),
`drug_SMILES.tsv`, `Model.csv` and three split files. Last confirmed reachable 2026-12-14. A run
took 3 to 13 minutes that day, almost all of it fetching `response.tsv`.

**Run.** The block works in a fresh temporary directory, uses its own cache there whatever
`PDO_CACHE` says, writes its own copy of the helper, and writes nothing elsewhere.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
export PDO_CACHE="$d/pdo_cache"
cat > pdo.py <<'EOF'
"""IMPROVE PDO_DRP helper: read single members of the pinned Zenodo zip by verified HTTP range."""
import csv, hashlib, http.client, io, json, math, os, tempfile, time, urllib.error, urllib.request, zipfile, zlib

RECORD = "https://zenodo.org/api/records/22920452"
ZIP = RECORD + "/files/v-1.0.0.zip/content"
PIN = {"version": "1.0.0", "key": "v-1.0.0.zip", "size": 861243889,
       "md5": "3b66f33df039f4ff306019f73ea9efe9", "license": "cc-by-4.0",
       # The zip's central directory and end record start at cd_offset (its last 136,330
       # bytes) and hold every member's name, size and CRC-32. Zenodo sends no ETag on range
       # replies, so this SHA-256 is what ties the bytes we read to the pinned archive.
       "cd_offset": 861107559,
       "cd_sha256": "63efe6d04cffecbae96eda87228355b596cf04635caa8f2690875f29f1a82f0a"}
PREFIX = "v-1.0.0/"
CACHE = os.environ.get("PDO_CACHE", os.path.join(os.getcwd(), "pdo_cache"))
RESPONSE_HEADER = ["source", "improve_sample_id", "improve_chem_id", "study", "auc", "ic50",
                   "aac1", "auc1", "dss1", "r2fit", "ec50", "ec50_se", "einf", "einf_se",
                   "hs", "hs_se", "e0", "e0_se"]
SE_FIELDS = {"ec50_se", "einf_se", "hs_se", "e0_se"}
PDO_STUDIES = ("Pilot 1", "IMPROVE dataset 1", "IMPROVE dataset 2", "IMPROVE dataset 3")


class PDOError(RuntimeError):
    """A request failed, or a reply or file was not what the pinned record serves."""


class NotFound(PDOError):
    """The member is not in the pinned zip."""


def _open(url, headers=None, timeout=300):
    req = urllib.request.Request(url, headers={"User-Agent": "heurekaskills-improve-pdo/1.0", **(headers or {})})
    return urllib.request.urlopen(req, timeout=timeout)


def _retry(fn, what, tries=4):
    for k in range(tries):
        try:
            return fn()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and k < tries - 1:
                time.sleep(5 * (k + 1)); continue
            raise PDOError(f"{what}: HTTP {e.code}") from e
        except (OSError, http.client.HTTPException) as e:
            if k < tries - 1:
                time.sleep(5 * (k + 1)); continue
            raise PDOError(f"{what}: {e!r}") from e


_RECORD = None


def record():
    """The Zenodo record, checked against the pinned version, licence and file (once per process)."""
    global _RECORD
    if _RECORD is not None:
        return _RECORD
    def go():
        with _open(RECORD) as r:
            if r.status != 200:
                raise PDOError(f"record: HTTP {r.status}")
            return r.read()
    try:
        rec = json.loads(_retry(go, "record"))
    except ValueError as e:
        raise PDOError("record reply is not JSON") from e
    m = rec.get("metadata") or {}
    got = {"status": rec.get("status"), "version": m.get("version"), "license": (m.get("license") or {}).get("id"),
           "files": [(f.get("key"), f.get("size"), f.get("checksum")) for f in rec.get("files") or []]}
    want = {"status": "published", "version": PIN["version"], "license": PIN["license"],
            "files": [(PIN["key"], PIN["size"], "md5:" + PIN["md5"])]}
    if got != want:
        raise PDOError(f"record differs from the pinned version 1.0.0: {got}")
    _RECORD = rec
    return rec


class RangeFile(io.RawIOBase):
    """A read-only, seekable view of the remote zip. Reads inside the verified tail come from
    memory; every other read is one capped Range request."""

    def __init__(self, url=ZIP):
        self.url, self.size, self.pos = url, PIN["size"], 0
        self.tail_start, self.tail = self.size, b""

    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.pos

    def seek(self, off, whence=0):
        self.pos = off if whence == 0 else (self.pos + off if whence == 1 else self.size + off)
        if self.pos < 0:
            raise ValueError("negative seek")
        return self.pos

    def readinto(self, buf):
        if self.pos >= self.size or not len(buf):
            return 0
        a = self.pos
        if a >= self.tail_start:                 # verified bytes, never re-requested
            n = min(len(buf), self.size - a)
            buf[:n] = self.tail[a - self.tail_start:a - self.tail_start + n]
            self.pos += n
            return n
        n = min(len(buf), self.tail_start - a)   # stop at the verified tail
        data = self.fetch(a, a + n - 1)
        buf[:n] = data
        self.pos += n
        return n

    def fetch(self, a, b):
        n = b - a + 1
        def go():
            with _open(self.url, {"Range": f"bytes={a}-{b}"}) as r:
                if r.status != 206:
                    raise PDOError(f"range {a}-{b}: HTTP {r.status}, expected 206")
                cr = r.headers.get("Content-Range", "")
                if cr != f"bytes {a}-{b}/{self.size}":
                    raise PDOError(f"range {a}-{b}: Content-Range {cr!r}")
                data = r.read(n + 1)            # never more than one byte past what we asked for
                if len(data) > n:
                    raise PDOError(f"range {a}-{b}: {len(data)} bytes, expected {n}")
                if len(data) < n:               # a short body: the connection dropped; retried
                    raise ConnectionError(f"range {a}-{b}: {len(data)} of {n} bytes")
                return data
        return _retry(go, f"range {a}-{b}")


_ZIP = None


def archive():
    """The pinned zip, opened over HTTP range, with its central directory checked by hash."""
    global _ZIP
    if _ZIP is not None:
        return _ZIP
    record()
    rf = RangeFile()
    start = PIN["cd_offset"]
    tail = rf.fetch(start, rf.size - 1)          # hash first ...
    if hashlib.sha256(tail).hexdigest() != PIN["cd_sha256"]:
        raise PDOError("the zip's central directory is not the pinned archive's")
    rf.tail_start, rf.tail = start, tail         # ... then parse only the verified bytes
    try:
        zf = zipfile.ZipFile(io.BufferedReader(rf, buffer_size=1 << 20))
    except zipfile.BadZipFile as e:
        raise PDOError(f"not a readable zip: {e}") from e
    if zf.start_dir != start:
        raise PDOError(f"central directory at {zf.start_dir}, pinned at {start}")
    _ZIP = zf
    return zf


def _cache_paths(full):
    key = hashlib.sha256(full.encode()).hexdigest()[:24]
    base = os.path.join(CACHE, key + "_" + os.path.basename(full))
    return base, base + ".sha256.json"


def read_member(zf, full):
    """One member's bytes; zipfile checks local vs central headers, length and CRC-32."""
    try:
        return zf.read(full)
    except KeyError:
        raise NotFound(f"{full} is not in Zenodo record 22920452 v1.0.0") from None
    except (zipfile.BadZipFile, zlib.error, EOFError, ValueError, NotImplementedError) as e:
        raise PDOError(f"{full}: {e}") from e


def member(name):
    """Bytes of one member, verified; cached under a key derived from its exact path."""
    record()
    full = name if name.startswith(PREFIX) else PREFIX + name
    path, side = _cache_paths(full)
    try:
        with open(side) as fh:
            meta = json.load(fh)
        with open(path, "rb") as fh:
            data = fh.read()
        if (isinstance(meta, dict) and meta.get("member") == full and meta.get("cd_sha256") == PIN["cd_sha256"]
                and meta.get("size") == len(data) and meta.get("sha256") == hashlib.sha256(data).hexdigest()):
            return data
    except (OSError, ValueError):
        pass
    data = read_member(archive(), full)
    os.makedirs(CACHE, exist_ok=True)
    meta = {"member": full, "cd_sha256": PIN["cd_sha256"], "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
    for target, payload in ((path, data), (side, json.dumps(meta).encode())):
        fd, tmp = tempfile.mkstemp(dir=CACHE)
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(payload)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return data


def _id(s, field, row):
    if not s or s != s.strip():
        raise PDOError(f"row {row}: {field}={s!r} is blank or has surrounding whitespace")
    return s


def _num(s, field, row):
    """Blank -> None. Infinity (including overflow like 1e9999) only in the four SE columns."""
    if s == "":
        return None
    try:
        v = float(s)
    except ValueError:
        raise PDOError(f"row {row}: {field}={s!r} is not a number") from None
    if math.isnan(v) or (math.isinf(v) and not (field in SE_FIELDS and v > 0)):
        raise PDOError(f"row {row}: {field}={s!r} is not finite")
    return v


def _table(name, header, delimiter="\t"):
    text = member(name).decode("utf-8")
    rows = list(csv.reader(io.StringIO(text), delimiter=delimiter))
    if not rows or rows[0] != header:
        raise PDOError(f"{name}: unexpected header {rows[0][:6] if rows else None}")
    for i, r in enumerate(rows[1:]):
        if len(r) != len(header):
            raise PDOError(f"{name} row {i}: {len(r)} fields, expected {len(header)}")
    if len(rows) < 2:
        raise PDOError(f"{name}: no rows")
    return rows[1:]


def response():
    """y_data/response.tsv as a list of dicts; auc always present and within 0-1."""
    out = []
    for i, r in enumerate(_table("y_data/response.tsv", RESPONSE_HEADER)):
        d = dict(zip(RESPONSE_HEADER, r))
        for f in ("source", "improve_sample_id", "improve_chem_id"):
            _id(d[f], f, i)
        for f in RESPONSE_HEADER[4:]:
            d[f] = _num(d[f], f, i)
        if d["auc"] is None or not 0.0 <= d["auc"] <= 1.0:
            raise PDOError(f"row {i}: auc {d['auc']} outside 0-1")
        out.append(d)
    return out


def drugs():
    """x_data/drug_SMILES.tsv keyed by improve_chem_id (exactly one row each)."""
    out = {}
    for i, r in enumerate(_table("x_data/drug_SMILES.tsv", ["improve_chem_id", "SMILES", "canSMILES"])):
        cid = _id(r[0], "improve_chem_id", i)
        if not r[2] or cid in out:
            raise PDOError(f"drug row {i}: blank structure or repeated id {cid}")
        out[cid] = {"improve_chem_id": cid, "SMILES": r[1], "canSMILES": r[2]}
    return out


def models():
    """DepMap ModelIDs (ACH-...) from x_data/Model.csv."""
    text = member("x_data/Model.csv").decode("utf-8")
    rows = list(csv.reader(io.StringIO(text)))
    if not rows or rows[0][:1] != ["ModelID"]:
        raise PDOError("Model.csv: unexpected header")
    ids = [_id(r[0], "ModelID", i) for i, r in enumerate(rows[1:])]
    if not ids or len(set(ids)) != len(ids):
        raise PDOError("Model.csv: empty or repeated ModelID")
    return set(ids)


def split_models(name):
    """What a split file may contain, from its name: 'organoid', 'cell line' or 'mixed'."""
    if name.startswith("ccl_split_") or name.endswith("_ccl_ids.txt"):
        return "cell line"
    if "_ccl_split_" in name:
        return "mixed"                           # a PDO training set combined with cell lines
    return "organoid"                            # {study}_pdo_ids and {study}_split_{j}_{p}_ids


def split(kind, name, rows, study=None):
    """Row positions (0-based, into response()'s rows) from one split file, checked."""
    if kind not in ("random", "cancer-blind"):
        raise ValueError("kind must be 'random' or 'cancer-blind'")
    ids = []
    for tok in member(f"splits/{kind}/{name}").decode("utf-8").split():
        if not tok.isdigit():
            raise PDOError(f"{name}: {tok!r} is not a row position")
        ids.append(int(tok))
    if not ids:
        raise PDOError(f"{name}: empty split")
    if len(set(ids)) != len(ids):
        raise PDOError(f"{name}: repeated row position")
    if any(i >= len(rows) for i in ids):
        raise PDOError(f"{name}: position past the {len(rows)} rows of response.tsv")
    if study is not None and any(rows[i]["source"] != study for i in ids):
        raise PDOError(f"{name}: rows from outside {study!r}")
    models = split_models(name)
    if models != "mixed":
        cell = [rows[i]["improve_sample_id"].startswith("ACH-") for i in ids]
        if (models == "cell line" and not all(cell)) or (models == "organoid" and any(cell)):
            raise PDOError(f"{name}: a {models} split holds rows of the other kind")
    return ids
EOF
python3 - <<'EOF'
import collections, io, json, struct, tempfile, zipfile, zlib
import pdo

def check(cond, msg):
    if not cond:
        raise SystemExit("FAILED: " + msg)
    print("ok  ", msg)

def raises(exc, fn, msg, text=None):
    try:
        fn()
    except exc as e:
        check(text is None or text in str(e), msg)
        return
    except Exception as e:
        check(False, f"{msg} (raised {type(e).__name__}: {e})")
    check(False, msg)

check(pdo.record()["metadata"]["version"] == "1.0.0", "the record is version 1.0.0 with the pinned file and licence")
zf = pdo.archive()
check(len(zf.infolist()) == 993 and "v-1.0.0/y_data/response.tsv" in zf.namelist(),
      "the zip opens over range, its central directory matches the pinned hash, 993 members")

rows = pdo.response()
check(len(rows) == 468725, "response.tsv has 468,725 rows")
src = collections.Counter(r["source"] for r in rows)
check({s: src[s] for s in pdo.PDO_STUDIES} == {"Pilot 1": 1316, "IMPROVE dataset 1": 600,
      "IMPROVE dataset 2": 280, "IMPROVE dataset 3": 1200}, "rows per PDO study")
org = [r for r in rows if r["source"] in pdo.PDO_STUDIES and not r["improve_sample_id"].startswith("ACH-")]
check(len(org) == 2916 and len({r["improve_sample_id"] for r in org}) == 57
      and len({r["improve_chem_id"] for r in org}) == 117, "2,916 organoid rows, 57 organoids, 117 drugs")
r = rows[467409]
check((r["source"], r["improve_sample_id"], r["improve_chem_id"], r["auc"]) == ("Pilot 1", "CO-060", "Drug_538", 0.903),
      "row 467409 is Pilot 1, CO-060, Drug_538, auc 0.903")
check(sum(1 for r in rows if r["ec50_se"] == float("inf")) == 4, "ec50_se is infinite in exactly four rows")

ccl = pdo.split("cancer-blind", "IMPROVE dataset 1_ccl_ids.txt", rows, study="IMPROVE dataset 1")
check(len(ccl) == 200 and min(ccl) == 465329 and max(ccl) == 465528
      and all(rows[i]["improve_sample_id"].startswith("ACH-") for i in ccl),
      "IMPROVE dataset 1 cell-line split: rows 465329-465528, all ACH- cell lines")
pil = pdo.split("cancer-blind", "Pilot 1_pdo_ids.txt", rows, study="Pilot 1")
check(collections.Counter(rows[i]["improve_sample_id"].split("-")[0] for i in pil) == {"CO": 644, "HN": 560, "CR": 112},
      "Pilot 1 organoid split: 1,316 rows of CO, HN and CR organoids")
test = pdo.split("cancer-blind", "Pilot 1_split_0_test_ids.txt", rows, study="Pilot 1")
check(len(test) == 112 and rows[test[0]]["improve_sample_id"] == "CO-031", "the example's test split: 112 Pilot 1 rows, first CO-031")
raises(pdo.PDOError, lambda: pdo.split("cancer-blind", "Pilot 1_pdo_ids.txt", rows, study="IMPROVE dataset 1"),
       "a split checked against the wrong study is refused", "outside")
raises(pdo.PDOError, lambda: pdo.split("cancer-blind", "Pilot 1_pdo_ids.txt", rows[:1000]),
       "a split position past the end of the table is refused", "past the")

drugs = pdo.drugs()
check(len(drugs) == 1563 and drugs["Drug_883"]["canSMILES"].startswith("C#Cc1cccc(Nc2ncnc3cc(OCCOC)"),
      "1,563 compounds; Drug_883 is erlotinib's structure")
check({r["improve_chem_id"] for r in org} <= set(drugs), "every organoid compound has a structure in drug_SMILES.tsv")
models = pdo.models()
check({r["improve_sample_id"] for r in rows if r["improve_sample_id"].startswith("ACH-")} <= models,
      "every cell-line id in response.tsv joins Model.csv")

raises(pdo.NotFound, lambda: pdo.member("x_data/no_such_file.tsv"), "a missing member raises NotFound")
raises(pdo.NotFound, lambda: pdo.member("x_data__drug_SMILES.tsv"),
       "a path that differs only in its separators is a different, missing member")
path, side = pdo._cache_paths("v-1.0.0/x_data/drug_SMILES.tsv")
good = open(path, "rb").read()
with open(path, "wb") as fh:
    fh.write(good.replace(b"Drug_883", b"Drug_884", 1))
check(pdo.member("x_data/drug_SMILES.tsv") == good, "a corrupted cache file is detected and fetched again")

# stubbed failures, without the network
rec = json.loads(json.dumps(pdo.record()))
rec["metadata"]["version"] = "2.0.0"
real_open, real_record = pdo._open, pdo._RECORD
class Reply(io.BytesIO):
    def __init__(self, body, status=200, headers=None):
        super().__init__(body); self.status = status; self.headers = headers or {}
        self.asked = []
    def read(self, n=-1):
        self.asked.append(n); return super().read(n)
    def __enter__(self): return self
    def __exit__(self, *a): return False
pdo._RECORD = None
pdo._open = lambda url, headers=None, timeout=300: Reply(json.dumps(rec).encode())
raises(pdo.PDOError, pdo.record, "a record whose only change is a newer version stops", "differs")
big = Reply(b"x" * 100000, 206, {"Content-Range": "bytes 0-99999/861243889"})
pdo._open = lambda url, headers=None, timeout=300: big
raises(pdo.PDOError, lambda: pdo.RangeFile().readinto(bytearray(30)), "a 206 for the wrong range is refused", "Content-Range")
over = Reply(b"x" * 100000, 206, {"Content-Range": "bytes 0-29/861243889"})
pdo._open = lambda url, headers=None, timeout=300: over
raises(pdo.PDOError, lambda: pdo.RangeFile().readinto(bytearray(30)), "an over-long body is refused", "bytes, expected")
check(over.asked == [31], "the helper reads at most one byte past the requested length")
replies = [Reply(b"x" * 10, 206, {"Content-Range": "bytes 0-29/861243889"}),
           Reply(b"y" * 30, 206, {"Content-Range": "bytes 0-29/861243889"})]
pdo._open = lambda url, headers=None, timeout=300: replies.pop(0)
real_sleep, pdo.time.sleep = pdo.time.sleep, lambda s: None
buf30 = bytearray(30)
check(pdo.RangeFile().readinto(buf30) == 30 and bytes(buf30) == b"y" * 30, "a short body is retried, not accepted or failed")
pdo.time.sleep = real_sleep
pdo._open, pdo._RECORD = real_open, real_record

small = io.BytesIO()
with zipfile.ZipFile(small, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("v-1.0.0/a.txt", "a")
small = small.getvalue()
import hashlib
start = zipfile.ZipFile(io.BytesIO(small)).start_dir
calls = []
def fake_fetch(self, a, b):
    calls.append((a, b))
    if a >= start and sum(1 for c in calls if c[0] >= start) > 1:
        return b"\0" * (b - a + 1)              # any later reply for the tail is stale
    return small[a:b + 1]
real_fetch, real_zip, real_pin = pdo.RangeFile.fetch, pdo._ZIP, dict(pdo.PIN)
pdo.RangeFile.fetch = fake_fetch
pdo.PIN.update(size=len(small), cd_offset=start, cd_sha256="0" * 64)
pdo._ZIP = None
raises(pdo.PDOError, pdo.archive, "a zip whose central directory differs from the pinned one stops", "central directory")
calls.clear()
pdo.PIN["cd_sha256"] = hashlib.sha256(small[start:]).hexdigest()
pdo._ZIP = None
zsmall = pdo.archive()
check(zsmall.namelist() == ["v-1.0.0/a.txt"] and sum(1 for a, b in calls if b >= start) == 1,
      "the tail is fetched once, hashed, and parsed from the verified copy")
check(pdo.read_member(zsmall, "v-1.0.0/a.txt") == b"a", "a member reads through the verified directory")
pdo.PIN.update(cd_offset=start - 5, cd_sha256=hashlib.sha256(small[start - 5:]).hexdigest())
pdo._ZIP = None
calls.clear()
raises(pdo.PDOError, pdo.archive, "a verified tail that does not start at the central directory stops", "pinned at")
pdo.RangeFile.fetch, pdo._ZIP = real_fetch, real_zip
pdo.PIN.clear(); pdo.PIN.update(real_pin)

real_member = pdo.member
good_head = "\t".join(pdo.RESPONSE_HEADER)
good_row = "Pilot 1\tCO-060\tDrug_538\t\t0.903" + "\t" * 13
pdo.member = lambda name: (good_head + "\n" + good_row + "\n").encode()
check(len(pdo.response()) == 1, "a well-formed one-row table parses (control for the stubs below)")
for label, text in [
        ("a renamed column stops", good_head.replace("\tauc\t", "\tAUC\t") + "\n" + good_row + "\n"),
        ("an auc outside 0-1 stops", good_head + "\n" + good_row.replace("\t0.903", "\t1.5") + "\n"),
        ("NaN in ic50 stops", good_head + "\n" + good_row.replace("\t0.903\t", "\t0.903\tnan", 1) + "\n"),
        ("overflow to infinity outside the SE columns stops", good_head + "\n" + good_row.replace("\t0.903\t", "\t0.903\t1e9999", 1) + "\n"),
        ("an id with a leading space stops", good_head + "\n" + good_row.replace("CO-060", " CO-060") + "\n"),
        ("an extra field stops", good_head + "\n" + good_row + "\textra\n")]:
    pdo.member = lambda name, t=text: t.encode()
    raises(pdo.PDOError, pdo.response, label)
pdo.member = lambda name: b"improve_chem_id\tSMILES\tcanSMILES\nDrug_1\tC\tC\nDrug_1\tCC\tCC\n"
raises(pdo.PDOError, pdo.drugs, "a repeated compound id stops")
pdo.member = lambda name: b"improve_chem_id\tSMILES\tcanSMILES\nDrug_1\tC\tC\nDrug_2\tCC\tCC\tx\n"
raises(pdo.PDOError, pdo.drugs, "an extra field in drug_SMILES.tsv stops")
pdo.member = lambda name: b""
raises(pdo.PDOError, lambda: pdo.split("random", "x.txt", rows), "an empty split file stops", "empty")
mixed = [{"source": "S", "improve_sample_id": "ACH-000001"}, {"source": "S", "improve_sample_id": "CO-001"}]
pdo.member = lambda name: b"0\n"
raises(pdo.PDOError, lambda: pdo.split("random", "S_pdo_ids.txt", mixed), "an organoid split holding a cell-line row stops", "other kind")
pdo.member = lambda name: b"1\n"
raises(pdo.PDOError, lambda: pdo.split("random", "S_ccl_ids.txt", mixed), "a cell-line split holding an organoid row stops", "other kind")
pdo.member = lambda name: b"0\n1\n"
check(pdo.split("random", "S_split_0_ccl_split_1_train_ids.txt", mixed) == [0, 1], "a combined training split may hold both kinds")
pdo.member = real_member

buf = io.BytesIO()
with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("v-1.0.0/x.tsv", "improve_chem_id\tSMILES\tcanSMILES\n" * 50)
check(pdo.read_member(zipfile.ZipFile(io.BytesIO(buf.getvalue())), "v-1.0.0/x.tsv").startswith(b"improve_chem_id"),
      "a well-formed member reads (control)")
bad = bytearray(buf.getvalue()); bad[60] ^= 0xFF
raises(pdo.PDOError, lambda: pdo.read_member(zipfile.ZipFile(io.BytesIO(bytes(bad))), "v-1.0.0/x.tsv"),
       "a member whose bytes were altered stops (CRC or inflate error)")
print("all checks passed")
EOF
```

## Citing it

Zhu Y. et al., patient-derived organoid drug screening for drug response modeling,
arXiv:2611.15769 (2026), and the data record, doi:10.5281/zenodo.22920452 (CC BY 4.0). When
you use the cell-line rows, also cite the screens they came from (CTRPv2, GDSC, CCLE, gCSI) and
DepMap.
