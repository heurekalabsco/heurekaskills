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
  against: Zenodo record 22920452 version 1.0.0 (v-1.0.0.zip, 861,243,889 bytes, md5 3b66f33df039f4ff306019f73ea9efe9), members read by HTTP range and CRC-checked / Python 3.14.6 standard library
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
takes hours. The helper reads only the members you ask for, with HTTP range requests:
it reads the zip's central directory, fetches one member's compressed bytes, inflates them,
and checks the member's size and CRC-32 against the directory. Before any of that it checks the
record: version 1.0.0, licence `cc-by-4.0`, one file of the pinned name, size and md5. A newer
version stops with an error instead of silently changing which rows the splits point at.

Fetched members are cached in `./pdo_cache/` with a sidecar holding their size and SHA-256; a
cached copy is reused only if both match. Small members take about a second; `response.tsv`
(14 MB in the zip) took 3 to 12 minutes on 2026-12-14, depending on Zenodo's speed. Python 3.11 or later, standard library only.

```bash
[ -e pdo.py ] && { echo "pdo.py already exists here; not overwriting it"; exit 1; }
cat > pdo.py <<'EOF'
"""IMPROVE PDO_DRP helper: read members of the Zenodo zip by HTTP range, verified."""
import csv, hashlib, http.client, io, json, math, os, struct, tempfile, time, urllib.error, urllib.request, zlib

RECORD = "https://zenodo.org/api/records/22920452"
ZIP = RECORD + "/files/v-1.0.0.zip/content"
PIN = {"version": "1.0.0", "key": "v-1.0.0.zip", "size": 861243889,
       "md5": "3b66f33df039f4ff306019f73ea9efe9", "license": "cc-by-4.0"}
PREFIX = "v-1.0.0/"
CACHE = os.environ.get("PDO_CACHE", os.path.join(os.getcwd(), "pdo_cache"))
RESPONSE_HEADER = ["source", "improve_sample_id", "improve_chem_id", "study", "auc", "ic50",
                   "aac1", "auc1", "dss1", "r2fit", "ec50", "ec50_se", "einf", "einf_se",
                   "hs", "hs_se", "e0", "e0_se"]
PDO_STUDIES = ("Pilot 1", "IMPROVE dataset 1", "IMPROVE dataset 2", "IMPROVE dataset 3")


class PDOError(RuntimeError):
    """A request failed or a reply was not what this pinned record serves."""


class NotFound(PDOError):
    """The member or index file is not in the pinned zip."""


def _get(url, headers=None, want=200, timeout=300, tries=4):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "heurekaskills-improve-pdo/1.0", **(headers or {})})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                if r.status != want:
                    raise PDOError(f"{url}: HTTP {r.status}, expected {want}")
                return r.read(), r.headers
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and k < tries - 1:
                time.sleep(5 * (k + 1)); continue
            raise PDOError(f"{url}: HTTP {e.code}") from e
        except (OSError, http.client.HTTPException) as e:
            if k < tries - 1:
                time.sleep(5 * (k + 1)); continue
            raise PDOError(f"{url}: {e!r}") from e


def record():
    """The Zenodo record, checked against the pinned version, licence and file."""
    body, _ = _get(RECORD)
    try:
        r = json.loads(body)
    except ValueError as e:
        raise PDOError("record reply is not JSON") from e
    m = r.get("metadata") or {}
    files = r.get("files") or []
    got = {"version": m.get("version"), "license": (m.get("license") or {}).get("id"),
           "files": [(f.get("key"), f.get("size"), f.get("checksum")) for f in files]}
    want = {"version": PIN["version"], "license": PIN["license"],
            "files": [(PIN["key"], PIN["size"], "md5:" + PIN["md5"])]}
    if r.get("status") != "published" or got != want:
        raise PDOError(f"record differs from the pinned version 1.0.0: {got}")
    return r


def _range(a, b):
    data, h = _get(ZIP, {"Range": f"bytes={a}-{b}"}, want=206)
    cr = h.get("Content-Range", "")
    if cr != f"bytes {a}-{b}/{PIN['size']}" or len(data) != b - a + 1:
        raise PDOError(f"range {a}-{b}: got {cr!r}, {len(data)} bytes")
    return data


_DIR = None


def directory():
    """Map member name -> (local header offset, compressed size, size, crc, method)."""
    global _DIR
    if _DIR is not None:
        return _DIR
    n = PIN["size"]
    tail = _range(n - 65557, n - 1)
    i = tail.rfind(b"PK\x05\x06")
    if i < 0:
        raise PDOError("end-of-central-directory record not found")
    count, cd_size, cd_off = struct.unpack("<HII", tail[i + 10:i + 20])
    cd = _range(cd_off, cd_off + cd_size - 1)
    out, p = {}, 0
    for _ in range(count):
        if cd[p:p + 4] != b"PK\x01\x02":
            raise PDOError(f"bad central-directory entry at {p}")
        method, crc, csize, size, nlen, xlen, clen = struct.unpack("<H4xIIIHHH", cd[p + 10:p + 34])
        off = struct.unpack("<I", cd[p + 42:p + 46])[0]
        name = cd[p + 46:p + 46 + nlen].decode("utf-8")
        out[name] = (off, csize, size, crc, method)
        p += 46 + nlen + xlen + clen
    if len(out) != count:
        raise PDOError("duplicate member names in the zip")
    _DIR = out
    return out


def _cache_paths(name):
    safe = name[len(PREFIX):].replace("/", "__")
    return os.path.join(CACHE, safe), os.path.join(CACHE, safe + ".sha256.json")


def member(name):
    """Bytes of one member, CRC-checked; cached with a size+sha256 sidecar."""
    full = name if name.startswith(PREFIX) else PREFIX + name
    path, side = _cache_paths(full)
    try:
        meta = json.load(open(side))
        data = open(path, "rb").read()
        if (isinstance(meta, dict) and meta.get("record_md5") == PIN["md5"]
                and meta.get("size") == len(data) and meta.get("sha256") == hashlib.sha256(data).hexdigest()):
            return data
    except (OSError, ValueError):
        pass
    entries = directory()
    if full not in entries:
        raise NotFound(f"{full} is not in Zenodo record 22920452 v1.0.0")
    off, csize, size, crc, method = entries[full]
    head = _range(off, off + 29)
    if head[:4] != b"PK\x03\x04":
        raise PDOError(f"bad local header for {full}")
    nlen, xlen = struct.unpack("<HH", head[26:30])
    start = off + 30 + nlen + xlen
    comp = _range(start, start + csize - 1) if csize else b""
    if method == 8:
        try:
            data = zlib.decompress(comp, -15)
        except zlib.error as e:
            raise PDOError(f"{full}: compressed data is corrupt ({e})") from None
    elif method == 0:
        data = comp
    else:
        raise PDOError(f"{full}: unsupported compression {method}")
    if len(data) != size or zlib.crc32(data) & 0xFFFFFFFF != crc:
        raise PDOError(f"{full}: size or CRC mismatch")
    os.makedirs(CACHE, exist_ok=True)
    for target, payload in ((path, data), (side, json.dumps({"record_md5": PIN["md5"], "size": len(data),
                                                              "sha256": hashlib.sha256(data).hexdigest()}).encode())):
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


SE_FIELDS = {"ec50_se", "einf_se", "hs_se", "e0_se"}


def _num(s, field, row):
    """Blank -> None. 'inf' is allowed only in the curve-fit standard-error columns, where the
    fit could not bound the parameter; any other non-finite value or non-number is an error."""
    if s == "":
        return None
    try:
        v = float(s)
    except ValueError:
        raise PDOError(f"row {row}: {field}={s!r} is not a number") from None
    if math.isnan(v) or (math.isinf(v) and not (field in SE_FIELDS and v > 0)):
        raise PDOError(f"row {row}: {field}={s!r} is not finite")
    return v


def response():
    """y_data/response.tsv as a list of dicts (auc always present, other fields None when blank)."""
    text = member("y_data/response.tsv").decode("utf-8")
    rows = list(csv.reader(io.StringIO(text), delimiter="\t"))
    if not rows or rows[0] != RESPONSE_HEADER:
        raise PDOError(f"unexpected response.tsv header: {rows[0] if rows else None}")
    out = []
    for i, r in enumerate(rows[1:]):
        if len(r) != len(RESPONSE_HEADER):
            raise PDOError(f"row {i}: {len(r)} fields")
        d = dict(zip(RESPONSE_HEADER, r))
        if not d["source"] or not d["improve_sample_id"] or not d["improve_chem_id"]:
            raise PDOError(f"row {i}: blank identifier")
        for f in RESPONSE_HEADER[4:]:
            d[f] = _num(d[f], f, i)
        if d["auc"] is None or not 0.0 <= d["auc"] <= 1.0:
            raise PDOError(f"row {i}: auc {d['auc']} outside 0-1")
        out.append(d)
    if not out:
        raise PDOError("response.tsv has no rows")
    return out


def split(kind, name, n_rows):
    """Row indices (0-based positions in response.tsv's data rows) from one split file."""
    if kind not in ("random", "cancer-blind"):
        raise ValueError("kind must be 'random' or 'cancer-blind'")
    text = member(f"splits/{kind}/{name}").decode("utf-8")
    ids = []
    for tok in text.split():
        if not tok.isdigit():
            raise PDOError(f"{name}: {tok!r} is not a row index")
        ids.append(int(tok))
    if len(set(ids)) != len(ids):
        raise PDOError(f"{name}: repeated row index")
    if any(i >= n_rows for i in ids):
        raise PDOError(f"{name}: index past the {n_rows} rows of response.tsv")
    return ids


def drugs():
    """x_data/drug_SMILES.tsv keyed by improve_chem_id (one row each)."""
    rows = list(csv.DictReader(io.StringIO(member("x_data/drug_SMILES.tsv").decode("utf-8")), delimiter="\t"))
    if not rows or list(rows[0]) != ["improve_chem_id", "SMILES", "canSMILES"]:
        raise PDOError("unexpected drug_SMILES.tsv header")
    out = {}
    for r in rows:
        if not r["improve_chem_id"] or not r["canSMILES"] or r["improve_chem_id"] in out:
            raise PDOError(f"bad or repeated drug row: {r}")
        out[r["improve_chem_id"]] = r
    return out
EOF
python3 -c "import pdo; print('pdo helper ready')"
```

`PDOError` means a request failed or a reply was not what the pinned record serves.
`NotFound` means only that the member name is not in the zip. Neither is ever turned into an
empty result.

## Organoid responses and a benchmark split

```python
import collections, pdo

pdo.record()                                   # stops if the record is not v1.0.0 as pinned
rows = pdo.response()                          # 468,725 dicts; minutes the first time, cached after
drugs = pdo.drugs()

organoid = [r for r in rows if r["source"] in pdo.PDO_STUDIES
            and not r["improve_sample_id"].startswith("ACH-")]
by_study = collections.Counter(r["source"] for r in organoid)
print("organoid rows:", dict(by_study))

test = pdo.split("cancer-blind", "Pilot 1_split_0_test_ids.txt", len(rows))
sample = rows[test[0]]
print("Pilot 1 split 0 test:", len(test), "rows; first:", sample["improve_sample_id"],
      sample["improve_chem_id"], f"auc {sample['auc']:.4f}", drugs[sample["improve_chem_id"]]["canSMILES"])
```

On 2026-12-14 this printed:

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
central directory, and four members read by range: `response.tsv` (14 MB compressed),
`drug_SMILES.tsv`, and two split files. Last confirmed reachable 2026-12-14. A run took 3 to 13
minutes that day, almost all of it fetching `response.tsv`.

**Run.** The block works in a fresh temporary directory, writes its own copy of the helper, and
writes nothing elsewhere.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > pdo.py <<'EOF'
"""IMPROVE PDO_DRP helper: read members of the Zenodo zip by HTTP range, verified."""
import csv, hashlib, http.client, io, json, math, os, struct, tempfile, time, urllib.error, urllib.request, zlib

RECORD = "https://zenodo.org/api/records/22920452"
ZIP = RECORD + "/files/v-1.0.0.zip/content"
PIN = {"version": "1.0.0", "key": "v-1.0.0.zip", "size": 861243889,
       "md5": "3b66f33df039f4ff306019f73ea9efe9", "license": "cc-by-4.0"}
PREFIX = "v-1.0.0/"
CACHE = os.environ.get("PDO_CACHE", os.path.join(os.getcwd(), "pdo_cache"))
RESPONSE_HEADER = ["source", "improve_sample_id", "improve_chem_id", "study", "auc", "ic50",
                   "aac1", "auc1", "dss1", "r2fit", "ec50", "ec50_se", "einf", "einf_se",
                   "hs", "hs_se", "e0", "e0_se"]
PDO_STUDIES = ("Pilot 1", "IMPROVE dataset 1", "IMPROVE dataset 2", "IMPROVE dataset 3")


class PDOError(RuntimeError):
    """A request failed or a reply was not what this pinned record serves."""


class NotFound(PDOError):
    """The member or index file is not in the pinned zip."""


def _get(url, headers=None, want=200, timeout=300, tries=4):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "heurekaskills-improve-pdo/1.0", **(headers or {})})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                if r.status != want:
                    raise PDOError(f"{url}: HTTP {r.status}, expected {want}")
                return r.read(), r.headers
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and k < tries - 1:
                time.sleep(5 * (k + 1)); continue
            raise PDOError(f"{url}: HTTP {e.code}") from e
        except (OSError, http.client.HTTPException) as e:
            if k < tries - 1:
                time.sleep(5 * (k + 1)); continue
            raise PDOError(f"{url}: {e!r}") from e


def record():
    """The Zenodo record, checked against the pinned version, licence and file."""
    body, _ = _get(RECORD)
    try:
        r = json.loads(body)
    except ValueError as e:
        raise PDOError("record reply is not JSON") from e
    m = r.get("metadata") or {}
    files = r.get("files") or []
    got = {"version": m.get("version"), "license": (m.get("license") or {}).get("id"),
           "files": [(f.get("key"), f.get("size"), f.get("checksum")) for f in files]}
    want = {"version": PIN["version"], "license": PIN["license"],
            "files": [(PIN["key"], PIN["size"], "md5:" + PIN["md5"])]}
    if r.get("status") != "published" or got != want:
        raise PDOError(f"record differs from the pinned version 1.0.0: {got}")
    return r


def _range(a, b):
    data, h = _get(ZIP, {"Range": f"bytes={a}-{b}"}, want=206)
    cr = h.get("Content-Range", "")
    if cr != f"bytes {a}-{b}/{PIN['size']}" or len(data) != b - a + 1:
        raise PDOError(f"range {a}-{b}: got {cr!r}, {len(data)} bytes")
    return data


_DIR = None


def directory():
    """Map member name -> (local header offset, compressed size, size, crc, method)."""
    global _DIR
    if _DIR is not None:
        return _DIR
    n = PIN["size"]
    tail = _range(n - 65557, n - 1)
    i = tail.rfind(b"PK\x05\x06")
    if i < 0:
        raise PDOError("end-of-central-directory record not found")
    count, cd_size, cd_off = struct.unpack("<HII", tail[i + 10:i + 20])
    cd = _range(cd_off, cd_off + cd_size - 1)
    out, p = {}, 0
    for _ in range(count):
        if cd[p:p + 4] != b"PK\x01\x02":
            raise PDOError(f"bad central-directory entry at {p}")
        method, crc, csize, size, nlen, xlen, clen = struct.unpack("<H4xIIIHHH", cd[p + 10:p + 34])
        off = struct.unpack("<I", cd[p + 42:p + 46])[0]
        name = cd[p + 46:p + 46 + nlen].decode("utf-8")
        out[name] = (off, csize, size, crc, method)
        p += 46 + nlen + xlen + clen
    if len(out) != count:
        raise PDOError("duplicate member names in the zip")
    _DIR = out
    return out


def _cache_paths(name):
    safe = name[len(PREFIX):].replace("/", "__")
    return os.path.join(CACHE, safe), os.path.join(CACHE, safe + ".sha256.json")


def member(name):
    """Bytes of one member, CRC-checked; cached with a size+sha256 sidecar."""
    full = name if name.startswith(PREFIX) else PREFIX + name
    path, side = _cache_paths(full)
    try:
        meta = json.load(open(side))
        data = open(path, "rb").read()
        if (isinstance(meta, dict) and meta.get("record_md5") == PIN["md5"]
                and meta.get("size") == len(data) and meta.get("sha256") == hashlib.sha256(data).hexdigest()):
            return data
    except (OSError, ValueError):
        pass
    entries = directory()
    if full not in entries:
        raise NotFound(f"{full} is not in Zenodo record 22920452 v1.0.0")
    off, csize, size, crc, method = entries[full]
    head = _range(off, off + 29)
    if head[:4] != b"PK\x03\x04":
        raise PDOError(f"bad local header for {full}")
    nlen, xlen = struct.unpack("<HH", head[26:30])
    start = off + 30 + nlen + xlen
    comp = _range(start, start + csize - 1) if csize else b""
    if method == 8:
        try:
            data = zlib.decompress(comp, -15)
        except zlib.error as e:
            raise PDOError(f"{full}: compressed data is corrupt ({e})") from None
    elif method == 0:
        data = comp
    else:
        raise PDOError(f"{full}: unsupported compression {method}")
    if len(data) != size or zlib.crc32(data) & 0xFFFFFFFF != crc:
        raise PDOError(f"{full}: size or CRC mismatch")
    os.makedirs(CACHE, exist_ok=True)
    for target, payload in ((path, data), (side, json.dumps({"record_md5": PIN["md5"], "size": len(data),
                                                              "sha256": hashlib.sha256(data).hexdigest()}).encode())):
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


SE_FIELDS = {"ec50_se", "einf_se", "hs_se", "e0_se"}


def _num(s, field, row):
    """Blank -> None. 'inf' is allowed only in the curve-fit standard-error columns, where the
    fit could not bound the parameter; any other non-finite value or non-number is an error."""
    if s == "":
        return None
    try:
        v = float(s)
    except ValueError:
        raise PDOError(f"row {row}: {field}={s!r} is not a number") from None
    if math.isnan(v) or (math.isinf(v) and not (field in SE_FIELDS and v > 0)):
        raise PDOError(f"row {row}: {field}={s!r} is not finite")
    return v


def response():
    """y_data/response.tsv as a list of dicts (auc always present, other fields None when blank)."""
    text = member("y_data/response.tsv").decode("utf-8")
    rows = list(csv.reader(io.StringIO(text), delimiter="\t"))
    if not rows or rows[0] != RESPONSE_HEADER:
        raise PDOError(f"unexpected response.tsv header: {rows[0] if rows else None}")
    out = []
    for i, r in enumerate(rows[1:]):
        if len(r) != len(RESPONSE_HEADER):
            raise PDOError(f"row {i}: {len(r)} fields")
        d = dict(zip(RESPONSE_HEADER, r))
        if not d["source"] or not d["improve_sample_id"] or not d["improve_chem_id"]:
            raise PDOError(f"row {i}: blank identifier")
        for f in RESPONSE_HEADER[4:]:
            d[f] = _num(d[f], f, i)
        if d["auc"] is None or not 0.0 <= d["auc"] <= 1.0:
            raise PDOError(f"row {i}: auc {d['auc']} outside 0-1")
        out.append(d)
    if not out:
        raise PDOError("response.tsv has no rows")
    return out


def split(kind, name, n_rows):
    """Row indices (0-based positions in response.tsv's data rows) from one split file."""
    if kind not in ("random", "cancer-blind"):
        raise ValueError("kind must be 'random' or 'cancer-blind'")
    text = member(f"splits/{kind}/{name}").decode("utf-8")
    ids = []
    for tok in text.split():
        if not tok.isdigit():
            raise PDOError(f"{name}: {tok!r} is not a row index")
        ids.append(int(tok))
    if len(set(ids)) != len(ids):
        raise PDOError(f"{name}: repeated row index")
    if any(i >= n_rows for i in ids):
        raise PDOError(f"{name}: index past the {n_rows} rows of response.tsv")
    return ids


def drugs():
    """x_data/drug_SMILES.tsv keyed by improve_chem_id (one row each)."""
    rows = list(csv.DictReader(io.StringIO(member("x_data/drug_SMILES.tsv").decode("utf-8")), delimiter="\t"))
    if not rows or list(rows[0]) != ["improve_chem_id", "SMILES", "canSMILES"]:
        raise PDOError("unexpected drug_SMILES.tsv header")
    out = {}
    for r in rows:
        if not r["improve_chem_id"] or not r["canSMILES"] or r["improve_chem_id"] in out:
            raise PDOError(f"bad or repeated drug row: {r}")
        out[r["improve_chem_id"]] = r
    return out
EOF
python3 - <<'EOF'
import collections, json, os, pdo

def check(cond, msg):
    if not cond:
        raise SystemExit("FAILED: " + msg)
    print("ok  ", msg)

rec = pdo.record()
check(rec["metadata"]["version"] == "1.0.0", "the record is version 1.0.0 with the pinned file and licence")
entries = pdo.directory()
check(len(entries) == 993 and "v-1.0.0/y_data/response.tsv" in entries, "the zip has 993 members including response.tsv")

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
r = rows[465529]
check((r["source"], r["improve_sample_id"], r["improve_chem_id"], r["auc"]) == ("IMPROVE dataset 1", "PDM-2", "Drug_573", 0.6347),
      "row 465529 is the first IMPROVE dataset 1 organoid row")
check(sum(1 for r in rows if r["ec50_se"] == float("inf")) == 4 and all(0 <= r["auc"] <= 1 for r in rows),
      "auc is always 0-1; ec50_se is inf in exactly four rows")

ccl = pdo.split("cancer-blind", "IMPROVE dataset 1_ccl_ids.txt", len(rows))
check(len(ccl) == 200 and min(ccl) == 465329 and max(ccl) == 465528
      and all(rows[i]["source"] == "IMPROVE dataset 1" and rows[i]["improve_sample_id"].startswith("ACH-") for i in ccl),
      "IMPROVE dataset 1 cell-line split: 200 rows, all ACH- cell lines in that study")
pil = pdo.split("cancer-blind", "Pilot 1_pdo_ids.txt", len(rows))
check(len(pil) == 1316 and collections.Counter(rows[i]["improve_sample_id"].split("-")[0] for i in pil)
      == {"CO": 644, "HN": 560, "CR": 112}, "Pilot 1 organoid split: 1,316 rows of CO, HN and CR organoids")

drugs = pdo.drugs()
check(len(drugs) == 1563 and drugs["Drug_883"]["canSMILES"].startswith("C#Cc1cccc(Nc2ncnc3cc(OCCOC)"),
      "1,563 compounds; Drug_883 is erlotinib's structure")

# failure paths, without the network
try:
    pdo.member("x_data/no_such_file.tsv"); check(False, "a missing member raises NotFound")
except pdo.NotFound:
    check(True, "a missing member raises NotFound")
try:
    pdo.split("cancer-blind", "Pilot 1_pdo_ids.txt", 100); check(False, "an index past the table raises")
except pdo.PDOError as e:
    check("past the" in str(e), "an index past the table raises")
path, side = pdo._cache_paths("v-1.0.0/x_data/drug_SMILES.tsv")
good = open(path, "rb").read()
with open(path, "wb") as fh:
    fh.write(good.replace(b"Drug_883", b"Drug_884", 1))
check(pdo.member("x_data/drug_SMILES.tsv") == good, "a corrupted cache file is detected and fetched again")
real_get = pdo._get
pdo._get = lambda url, *a, **k: (json.dumps({"status": "published", "metadata": {"version": "2.0.0",
          "license": {"id": "cc-by-4.0"}}, "files": []}).encode(), {})
try:
    pdo.record(); check(False, "a newer record version stops")
except pdo.PDOError:
    check(True, "a newer record version stops")
pdo._get = real_get
real_member = pdo.member
good_head = "\t".join(pdo.RESPONSE_HEADER)
good_row = "Pilot 1\tCO-060\tDrug_538\t\t0.903" + "\t" * 13
pdo.member = lambda name: (good_head + "\n" + good_row + "\n").encode()
check(len(pdo.response()) == 1, "a well-formed one-row table parses (control for the stubs below)")
for label, text in [
        ("a renamed column stops", good_head.replace("\tauc\t", "\tAUC\t") + "\n" + good_row + "\n"),
        ("an auc outside 0-1 stops", good_head + "\n" + good_row.replace("\t0.903", "\t1.5") + "\n"),
        ("NaN in ic50 stops", good_head + "\n" + good_row.replace("\t0.903\t", "\t0.903\tnan", 1) + "\n")]:
    pdo.member = lambda name, t=text: t.encode()
    try:
        pdo.response(); check(False, label)
    except pdo.PDOError:
        check(True, label)
pdo.member = lambda name: b"improve_chem_id\tSMILES\tcanSMILES\nDrug_1\tC\tC\nDrug_1\tCC\tCC\n"
try:
    pdo.drugs(); check(False, "a repeated compound id stops")
except pdo.PDOError:
    check(True, "a repeated compound id stops")
pdo.member = real_member

import struct, tempfile, zlib
real_range, real_dir, real_cache, real_get = pdo._range, pdo.directory, pdo.CACHE, pdo._get
pdo._get = lambda url, *a, **k: (b"x" * 30, {"Content-Range": "bytes 0-29/999"})
try:
    real_range(0, 29); check(False, "a range reply for the wrong file size stops")
except pdo.PDOError:
    check(True, "a range reply for the wrong file size stops")
pdo._get = real_get
payload = b"improve_chem_id\tSMILES\tcanSMILES\n"
comp = zlib.compressobj(9, zlib.DEFLATED, -15)
comp = comp.compress(payload) + comp.flush()
header = b"PK\x03\x04" + b"\0" * 22 + struct.pack("<HH", 0, 0)
pdo._range = lambda a, b: header if a == 0 else comp
pdo.CACHE = tempfile.mkdtemp(dir=".")
pdo.directory = lambda: {"v-1.0.0/x": (0, len(comp), len(payload), zlib.crc32(payload) & 0xFFFFFFFF, 8)}
check(pdo.member("x") == payload, "a member with a matching CRC is returned (control)")
pdo.CACHE = tempfile.mkdtemp(dir=".")
pdo.directory = lambda: {"v-1.0.0/x": (0, len(comp), len(payload), (zlib.crc32(payload) + 1) & 0xFFFFFFFF, 8)}
try:
    pdo.member("x"); check(False, "a member whose CRC does not match stops")
except pdo.PDOError:
    check(True, "a member whose CRC does not match stops")
pdo._range, pdo.directory, pdo.CACHE = real_range, real_dir, real_cache
print("all checks passed")
EOF
```

## Citing it

Zhu Y. et al., patient-derived organoid drug screening for drug response modeling,
arXiv:2611.15769 (2026), and the data record, doi:10.5281/zenodo.22920452 (CC BY 4.0). When
you use the cell-line rows, also cite the screens they came from (CTRPv2, GDSC, CCLE, gCSI) and
DepMap.
