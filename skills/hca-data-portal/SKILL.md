---
name: hca-data-portal
description: Find and download open-access single-cell projects from the Human Cell Atlas Data Portal (Azul API, pinned catalog dcp60) — project metadata, each project's own access tier and data-use code (open vs managed access), file listings, and sha256-verified downloads of individual open files
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [single-cell, atlas, transcriptomics, public-data, human]
covers: [human cell atlas, hca, hca data portal, azul, data coordination platform, dcp, single-cell rna-seq, scrna-seq, snrna-seq, count matrix, feature table, h5ad, loom, data use restriction, nres, gru, duos, managed access, open access, project metadata, cell atlas, tissue atlas]
papers: [PMID:29206104, PMID:35296864]
access: [open]
datasets: [https://service.azul.data.humancellatlas.org/index/catalogs, "https://service.azul.data.humancellatlas.org/index/projects/fc2a0b4e-1e4a-447b-a097-47b398402f37?catalog=dcp60", "https://service.azul.data.humancellatlas.org/fetch/repository/files/e2221eb4-89a1-4b53-b930-f88d8bc2c8d4?catalog=dcp60&version=2025-01-30T10%3A26%3A05.666000Z"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: HCA Data Portal Azul API, catalog dcp60 (default catalog on 2026-12-15; 532 projects) / Python 3.14.6 standard library / macOS
  executed: 4
  unverified: 0
---

# Human Cell Atlas Data Portal — open single-cell projects, their terms, and verified files

The Human Cell Atlas (HCA) Data Portal at <https://data.humancellatlas.org> holds the projects
the HCA Data Coordination Platform has ingested: raw sequencing files, contributor and
DCP-generated count matrices, feature tables, and rich sample metadata (donor, specimen, organ,
cell suspension, protocol). Its index is the Azul API at
<https://service.azul.data.humancellatlas.org>. No account or key is needed for open projects.

What it adds next to the registry's neighbours:

- **`cellxgene-census`** serves one harmonised, processed matrix across CELLxGENE collections.
  The HCA portal serves each project's **own files** (raw FASTQs, contributor matrices, feature
  tables, loom and h5ad files) with the HCA metadata schema, including projects not in Census.
- **`hubmap`** is a different consortium's portal (tissue maps, spatial assays).
- Read the matrices you download with **`anndata`** and analyse them with **`scanpy`**.

## Terms of use

The portal's Data Use Agreement page (checked 2026-12-15) says: "Each dataset in this release is
licensed under a Creative Commons Attribution 4.0 International License (CC BY 4.0)", and that
the licence for future HCA data may differ. Cite the project's own publication and the HCA.

That page covers the release as a whole. **Each project also carries its own access fields, and
the skill reports them for every project instead of assuming the blanket licence:**

| field | meaning |
|---|---|
| `accessible` | `true` for open access; `false` for **managed access** (files are not listed or served anonymously) |
| `dataUseRestriction` | a DUO consent code: `NRES` (no restriction), `GRU` (general research use), `GRU-NCU` (general research use, **non-commercial**), or absent |
| `duosId` | the DUOS dataset id for managed-access projects, where access is requested |

In catalog dcp60 (532 projects, measured 2026-12-15):

| tier (`terms()`) | rule | projects |
|---|---|---|
| `open` | accessible and `NRES` → CC BY 4.0 | 485 |
| `open-restriction-not-recorded` | accessible, no code recorded → CC BY 4.0 per the portal; confirm on the project page | 41 |
| `managed-access` | not accessible; needs an approved DUOS request | 6 (3 `GRU`, 3 `GRU-NCU`) |
| `check-terms` | accessible with any other code | 0 |

The skill only lists and downloads files from `open` and `open-restriction-not-recorded`
projects. It never downloads managed-access data, and it says so rather than skipping silently.
The `GRU-NCU` projects are non-commercial: do not use them commercially even after approval.

## The data model and the traps

- **Catalogs are releases.** Every request names a catalog (`dcp60` here). New catalogs appear
  as the platform releases data and old ones are retired. The helper pins `dcp60` and
  `catalog()` raises if it is no longer served, so a result always says which release it came
  from. Re-pin deliberately (and re-run Try it) when you move to a newer catalog.
- **Entities are UUIDs.** Projects, files and samples are RFC 4122 UUIDs; a file also has a
  `version` timestamp, and a download is for an exact `(uuid, version)`.
- **Page size is capped at 50**; larger values are refused with 400. Pages chain through
  `pagination.next` (a `search_after` cursor), and the helper requires the collected count to
  equal `pagination.total`, refuses repeats, and refuses a total that changes mid-paging.
- **Not found is a specific answer.** A well-formed UUID that names nothing returns HTTP 404
  with `{"Code": "NotFoundError", "Message": "No 'projects' entity with UUID '…' was found"}`.
  Only that answer, naming the requested UUID, becomes `NotFound`; a malformed UUID is a 400
  (`BadRequestError`) and is refused before any request.
- **Downloads go through `/fetch/repository/files/{uuid}`**, which answers JSON: `Status: 302`
  with a signed `Location` (an HTTPS S3 URL), or `Status: 301` with `Retry-After` while the file
  is being staged. The index record gives each file's `size` and `sha256`; the helper checks
  both before the file is renamed into place.

## Setup

Write the helper once; run the examples below from the same `hca-work` directory.

```bash
d=hca-work; mkdir -p "$d" && cd "$d" || exit 1
if [ -e hca.py ]; then echo "hca.py exists; not overwriting"; else
cat > hca.py <<'PYEOF'
"""Human Cell Atlas Data Portal (Azul API): projects, their access terms, files, verified downloads.

Standard library only. The catalog is pinned: every call names it, and catalog() checks it is
still served and public before anything else. A failed or malformed answer raises HCAError and
never reads as "none".
"""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

AZUL = "https://service.azul.data.humancellatlas.org"
CATALOG = "dcp60"
UA = {"User-Agent": "heurekaskills-hca-data-portal/1.0 (+https://heurekaskills.com/hca-data-portal/)"}
UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")
SHA256 = re.compile(r"^[0-9a-f]{64}$")
PAGE = 50                       # Azul refuses size > 50
OPEN, NOT_RECORDED, MANAGED, OTHER = "open", "open-restriction-not-recorded", "managed-access", "check-terms"


class HCAError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none'."""


class NotFound(HCAError):
    """Azul's documented 404 NotFoundError for exactly the requested entity."""


def _open(url, timeout=120):
    if not url.startswith("https://"):
        raise HCAError(f"refusing non-https URL: {url[:80]}")
    for attempt in range(4):
        req = urllib.request.Request(url, headers=UA)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, dict(r.headers), r.read()
        except urllib.error.HTTPError as e:
            body = e.read()
            if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                wait = e.headers.get("Retry-After", "")
                time.sleep(min(int(wait), 60) if wait.isdigit() else 2 ** attempt)
                continue
            return e.code, dict(e.headers), body
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt < 3:
                time.sleep(2 ** attempt)
                continue
            raise HCAError(f"request failed: {url[:100]}: {e}") from e
    raise HCAError(f"gave up: {url[:100]}")


def _json(url):
    status, headers, body = _open(url)
    ctype = headers.get("Content-Type", headers.get("content-type", ""))
    if "json" not in ctype:
        raise HCAError(f"HTTP {status} with content type {ctype!r} from {url[:100]}")
    try:
        data = json.loads(body)
    except ValueError as e:
        raise HCAError(f"malformed JSON from {url[:100]}") from e
    if not isinstance(data, dict):
        raise HCAError(f"expected a JSON object from {url[:100]}")
    return status, data


def _q(path, **params):
    params = {"catalog": CATALOG, **params}
    return f"{AZUL}{path}?{urllib.parse.urlencode(params)}"


def catalog():
    """Confirm the pinned catalog is still served and public; return its atlas name."""
    status, d = _json(f"{AZUL}/index/catalogs")
    cats = d.get("catalogs")
    if status != 200 or not isinstance(cats, dict):
        raise HCAError(f"/index/catalogs: HTTP {status} or no 'catalogs' object")
    c = cats.get(CATALOG)
    if not isinstance(c, dict):
        raise HCAError(f"catalog {CATALOG} is no longer served (have: {sorted(cats)}); re-pin deliberately")
    if c.get("internal") is not False or c.get("atlas") != "hca":
        raise HCAError(f"catalog {CATALOG} is not a public HCA catalog: {c}")
    return {"catalog": CATALOG, "default": d.get("default_catalog")}


def _project_record(hit):
    """Validate one projects hit and return its single project object."""
    if not isinstance(hit, dict) or not isinstance(hit.get("projects"), list) or len(hit["projects"]) != 1:
        raise HCAError("a project hit without exactly one 'projects' entry")
    p = hit["projects"][0]
    for k in ("projectId", "projectTitle", "projectShortname", "accessible", "dataUseRestriction"):
        if k not in p:
            raise HCAError(f"project record lacks {k!r}")
    if not isinstance(p["projectId"], str) or not UUID.match(p["projectId"]):
        raise HCAError(f"bad projectId {p['projectId']!r}")
    if hit.get("entryId") != p["projectId"]:
        raise HCAError(f"entryId {hit.get('entryId')!r} != projectId {p['projectId']!r}")
    if not isinstance(p["accessible"], bool):
        raise HCAError(f"'accessible' is not a boolean: {p['accessible']!r}")
    if p["dataUseRestriction"] is not None and not isinstance(p["dataUseRestriction"], str):
        raise HCAError(f"bad dataUseRestriction {p['dataUseRestriction']!r}")
    return p


def terms(p):
    """Access tier and licence for one project record, from its own fields.

    open: accessible and dataUseRestriction NRES; the portal's data use agreement puts datasets
      in the release under CC BY 4.0.
    open-restriction-not-recorded: accessible, but the project records no restriction code;
      treat as CC BY 4.0 per the portal, and confirm on the project page before reuse.
    managed-access: not accessible anonymously; files need an approved DUOS request.
    check-terms: accessible but with a restriction code other than NRES (none in dcp60).
    """
    dur, acc = p["dataUseRestriction"], p["accessible"]
    if not acc:
        tier = MANAGED
    elif dur == "NRES":
        tier = OPEN
    elif dur is None:
        tier = NOT_RECORDED
    else:
        tier = OTHER
    return {"projectId": p["projectId"], "tier": tier, "dataUseRestriction": dur,
            "duosId": p.get("duosId"),
            "licence": "CC BY 4.0" if tier in (OPEN, NOT_RECORDED) else None}


def project(project_id):
    """One project by UUID. NotFound only for Azul's NotFoundError naming this UUID."""
    if not isinstance(project_id, str) or not UUID.match(project_id):
        raise ValueError(f"not an RFC 4122 UUID: {project_id!r}")
    status, d = _json(_q(f"/index/projects/{project_id}"))
    if status == 404:
        if d.get("Code") == "NotFoundError" and f"'{project_id}'" in str(d.get("Message", "")):
            raise NotFound(project_id)
        raise HCAError(f"HTTP 404 that is not the documented NotFoundError: {d}")
    if status != 200:
        raise HCAError(f"HTTP {status}: {d}")
    p = _project_record(d)
    if p["projectId"] != project_id:
        raise HCAError(f"asked for {project_id}, got {p['projectId']}")
    return p


def _pages(path, filters, key, max_pages=None):
    """Yield validated hits across pages; collected must equal the reported total."""
    url = _q(path, size=PAGE, filters=json.dumps(filters, separators=(",", ":")))
    total, seen, pages = None, set(), 0
    while url:
        status, d = _json(url)
        if status != 200:
            raise HCAError(f"HTTP {status}: {d}")
        pg, hits = d.get("pagination"), d.get("hits")
        if not isinstance(pg, dict) or not isinstance(hits, list):
            raise HCAError("page without 'pagination' and 'hits'")
        t = pg.get("total")
        if type(t) is not int or t < 0:
            raise HCAError(f"bad pagination.total {t!r}")
        if total is None:
            total = t
        elif t != total:
            raise HCAError(f"total changed during paging ({total} -> {t}); retry")
        if len(hits) > PAGE:
            raise HCAError(f"page of {len(hits)} exceeds size {PAGE}")
        for h in hits:
            k = key(h)
            if k in seen:
                raise HCAError(f"repeated entry {k} across pages")
            seen.add(k)
            yield h
        pages += 1
        nxt = pg.get("next")
        if nxt is not None and (not isinstance(nxt, str) or not nxt.startswith(AZUL + "/")):
            raise HCAError(f"bad pagination.next {nxt!r}")
        if not hits and nxt:
            raise HCAError("empty page that still points to a next page")
        if max_pages and pages >= max_pages:
            return
        url = nxt
    if len(seen) != total:
        raise HCAError(f"collected {len(seen)} of {total}")


def projects(filters=None):
    """All projects matching an Azul filter object, validated and deduplicated."""
    return [_project_record(h) for h in _pages("/index/projects", filters or {}, key=lambda h: h.get("entryId"))]


def _file_record(hit, project_id):
    if not isinstance(hit, dict) or not isinstance(hit.get("files"), list) or len(hit["files"]) != 1:
        raise HCAError("a file hit without exactly one 'files' entry")
    f = hit["files"][0]
    for k in ("name", "format", "size", "sha256", "uuid", "version", "accessible"):
        if k not in f:
            raise HCAError(f"file record lacks {k!r}")
    if not (isinstance(f["uuid"], str) and UUID.match(f["uuid"])):
        raise HCAError(f"bad file uuid {f['uuid']!r}")
    if not (isinstance(f["sha256"], str) and SHA256.match(f["sha256"])):
        raise HCAError(f"bad sha256 for {f['uuid']}")
    if type(f["size"]) is not int or f["size"] < 0:
        raise HCAError(f"bad size for {f['uuid']}")
    if not isinstance(f["name"], str) or not f["name"] or "/" in f["name"] or f["name"].startswith("."):
        raise HCAError(f"unsafe file name {f['name']!r}")
    ids = [pid for p in hit.get("projects", []) for pid in (p.get("projectId") or [])]
    if project_id not in ids:
        raise HCAError(f"file {f['uuid']} does not belong to project {project_id}: {ids}")
    return f


def files(project_id, filters=None, max_pages=None):
    """Files of one project (plus optional extra Azul filters), each checked to belong to it."""
    if not UUID.match(project_id):
        raise ValueError(f"not a UUID: {project_id!r}")
    flt = {"projectId": {"is": [project_id]}, **(filters or {})}
    hits = _pages("/index/files", flt, key=lambda h: h.get("entryId"), max_pages=max_pages)
    return [_file_record(h, project_id) for h in hits]


def _sidecar(path):
    return path + ".hca.json"


def _cached_ok(path, f, src):
    try:
        with open(_sidecar(path)) as fh:
            meta = json.load(fh)
        if not isinstance(meta, dict) or meta.get("source") != src or meta.get("sha256") != f["sha256"]:
            return False
        h = hashlib.sha256()
        with open(path, "rb") as fh:
            for chunk in iter(lambda: fh.read(1 << 20), b""):
                h.update(chunk)
        return os.path.getsize(path) == f["size"] and h.hexdigest() == f["sha256"]
    except (OSError, ValueError):
        return False


def download(project_id, f, dest_dir, max_bytes=50_000_000):
    """Download one open file, verify size and sha256 against the index record, then rename.

    Refuses managed-access projects and files the index does not mark accessible.
    """
    t = terms(project(project_id))
    if t["tier"] not in (OPEN, NOT_RECORDED) or f.get("accessible") is not True:
        raise HCAError(f"{f.get('name')} is not open access (tier {t['tier']})")
    if f["size"] > max_bytes:
        raise HCAError(f"{f['name']} is {f['size']} bytes, over max_bytes={max_bytes}")
    src = _q(f"/fetch/repository/files/{f['uuid']}", version=f["version"])
    path = os.path.join(dest_dir, f["name"])
    if os.path.exists(path) and _cached_ok(path, f, src):
        return path
    location = None
    for _ in range(10):                     # Azul answers 301 + Retry-After while it stages a file
        status, d = _json(src)
        if status != 200 or d.get("Status") not in (301, 302) or not isinstance(d.get("Location"), str):
            raise HCAError(f"fetch for {f['uuid']}: HTTP {status}: {d}")
        if d["Status"] == 302:
            location = d["Location"]
            break
        time.sleep(min(int(d.get("Retry-After", 5)), 60))
        src = d["Location"] if d["Location"].startswith(AZUL + "/") else src
    if location is None:
        raise HCAError(f"{f['uuid']} was still being staged after 10 tries")
    status, _, body = _open(location, timeout=600)
    if status != 200:
        raise HCAError(f"download of {f['name']}: HTTP {status}")
    if len(body) != f["size"] or hashlib.sha256(body).hexdigest() != f["sha256"]:
        raise HCAError(f"{f['name']}: size or sha256 does not match the index record")
    temps = []
    try:
        fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".hca-")
        temps.append(tmp)
        with os.fdopen(fd, "wb") as out:
            out.write(body)
        fd2, tmpm = tempfile.mkstemp(dir=dest_dir, prefix=".hca-")
        temps.append(tmpm)
        with os.fdopen(fd2, "w") as out:
            json.dump({"source": _q(f"/fetch/repository/files/{f['uuid']}", version=f["version"]),
                       "sha256": f["sha256"], "size": f["size"], "catalog": CATALOG}, out)
        os.replace(tmp, path)
        os.replace(tmpm, _sidecar(path))
    finally:
        for t in temps:
            if os.path.exists(t):
                os.unlink(t)
    return path


def read_features(path):
    """Parse a 10x-style features.tsv.gz (id, name, type). Raises on anything else."""
    rows = []
    with gzip.open(path, "rt", encoding="utf-8", newline="") as fh:
        for n, line in enumerate(fh, 1):
            parts = line.rstrip("\n").split("\t")
            if len(parts) != 3 or not all(parts):
                raise HCAError(f"{path}: line {n} is not id<TAB>name<TAB>type")
            rows.append(tuple(parts))
    if not rows:
        raise HCAError(f"{path}: no rows")
    if len({r[0] for r in rows}) != len(rows):
        raise HCAError(f"{path}: repeated feature ids")
    return rows
PYEOF
fi
python3 -c "import hca; print(hca.catalog())"
```

```text
{'catalog': 'dcp60', 'default': 'dcp60'}
```

## Find projects and read their terms

```python
import collections, hca

hca.catalog()                                    # pinned release is still served
p = hca.project("fc2a0b4e-1e4a-447b-a097-47b398402f37")
print(p["projectShortname"], "|", p["projectTitle"])
print(hca.terms(p))

every = hca.projects()                           # all 532, paged and checked
print(collections.Counter(hca.terms(x)["tier"] for x in every))

for m in hca.projects({"accessible": {"is": [False]}}):
    t = hca.terms(m)
    print(m["projectShortname"], t["dataUseRestriction"], t["duosId"])
```

```text
HumanMouseWhiteAdipose | A single-cell atlas of human and mouse white adipose tissue
{'projectId': 'fc2a0b4e-1e4a-447b-a097-47b398402f37', 'tier': 'open', 'dataUseRestriction': 'NRES', 'duosId': None, 'licence': 'CC BY 4.0'}
Counter({'open': 485, 'open-restriction-not-recorded': 41, 'managed-access': 6})
PaedAdultTemporalCortex GRU-NCU DUOS-000465
CD4EnhancerProject GRU DUOS-000259
SingleCellTranscriptomeCOPD GRU-NCU DUOS-000751
AIDA_DataFreeze_v2_TH GRU-NCU DUOS-000661
AIDA_DataFreeze_v2_JP GRU DUOS-000258
AgaceIntestinalCellAtlas GRU DUOS-000750
```

Filters use Azul's schema (`{"field": {"is": [values]}}`; `fileSize` takes `{"within": [[lo, hi]]}`).
Useful fields include `genusSpecies`, `organ`, `libraryConstructionApproach`, `fileFormat`,
`contentDescription`, `isIntermediate`, `accessible` and `dataUseRestriction`. An unknown field
is refused with 400, which the helper raises.

## Get the files

`files()` checks every hit belongs to the requested project. `download()` re-reads the
project's terms, refuses anything not open, stages through `/fetch`, verifies the size and
sha256 from the index, writes to a temporary file, and renames it (plus a sidecar recording the
source, size and sha256) only after it verifies. A cached copy is reused only if it still
matches; otherwise it is fetched again.

```python
import hca

pid = "fc2a0b4e-1e4a-447b-a097-47b398402f37"
fs = hca.files(pid, {"fileFormat": {"is": ["tsv.gz"]}, "contentDescription": {"is": ["Feature table"]}})
for f in sorted(fs, key=lambda f: f["name"]):
    print(f["name"], f["size"], f["sha256"][:12])
f = next(x for x in fs if x["name"] == "HsDrop.counts.features.tsv.gz")
path = hca.download(pid, f, ".")
rows = hca.read_features(path)
print(path, len(rows), rows[0])
print([r for r in rows if r[1] in ("LEP", "ADIPOQ", "PPARG")])
```

```text
Hs10X.counts.features.tsv.gz 233057 242868f7a2cf
Hs10X.data.features.tsv.gz 233057 242868f7a2cf
HsDrop.counts.features.tsv.gz 233057 242868f7a2cf
HsDrop.data.features.tsv.gz 233057 242868f7a2cf
./HsDrop.counts.features.tsv.gz 29093 ('ENSG00000121410.11', 'A1BG', 'Gene Expression')
[('ENSG00000181092.9', 'ADIPOQ', 'Gene Expression'), ('ENSG00000174697.4', 'LEP', 'Gene Expression'), ('ENSG00000132170.19', 'PPARG', 'Gene Expression')]
```

`download()` holds the whole file in memory and refuses anything over `max_bytes` (50 MB by
default). Matrices and FASTQs are often gigabytes; for those, take the signed `Location` from
`/fetch` yourself and stream it to disk, then check the sha256 against the index record.

## Joining to other skills

- Feature ids are versioned Ensembl gene ids (`ENSG00000174697.4`); strip the version before
  joining to **`ensembl`** or **`ncbi-gene`**, and note the annotation release the project used.
- Load downloaded matrices with **`anndata`** (h5ad, loom, 10x mtx) and analyse with
  **`scanpy`**. For a harmonised cross-study matrix, use **`cellxgene-census`** instead.

## Try it

Self-contained: it makes its own directory, writes the helper and the checks, checks durable
facts live at catalog dcp60, then checks each guard against stubbed answers, so a broken guard
fails here.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > hca.py <<'PYEOF'
"""Human Cell Atlas Data Portal (Azul API): projects, their access terms, files, verified downloads.

Standard library only. The catalog is pinned: every call names it, and catalog() checks it is
still served and public before anything else. A failed or malformed answer raises HCAError and
never reads as "none".
"""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

AZUL = "https://service.azul.data.humancellatlas.org"
CATALOG = "dcp60"
UA = {"User-Agent": "heurekaskills-hca-data-portal/1.0 (+https://heurekaskills.com/hca-data-portal/)"}
UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")
SHA256 = re.compile(r"^[0-9a-f]{64}$")
PAGE = 50                       # Azul refuses size > 50
OPEN, NOT_RECORDED, MANAGED, OTHER = "open", "open-restriction-not-recorded", "managed-access", "check-terms"


class HCAError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none'."""


class NotFound(HCAError):
    """Azul's documented 404 NotFoundError for exactly the requested entity."""


def _open(url, timeout=120):
    if not url.startswith("https://"):
        raise HCAError(f"refusing non-https URL: {url[:80]}")
    for attempt in range(4):
        req = urllib.request.Request(url, headers=UA)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, dict(r.headers), r.read()
        except urllib.error.HTTPError as e:
            body = e.read()
            if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                wait = e.headers.get("Retry-After", "")
                time.sleep(min(int(wait), 60) if wait.isdigit() else 2 ** attempt)
                continue
            return e.code, dict(e.headers), body
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt < 3:
                time.sleep(2 ** attempt)
                continue
            raise HCAError(f"request failed: {url[:100]}: {e}") from e
    raise HCAError(f"gave up: {url[:100]}")


def _json(url):
    status, headers, body = _open(url)
    ctype = headers.get("Content-Type", headers.get("content-type", ""))
    if "json" not in ctype:
        raise HCAError(f"HTTP {status} with content type {ctype!r} from {url[:100]}")
    try:
        data = json.loads(body)
    except ValueError as e:
        raise HCAError(f"malformed JSON from {url[:100]}") from e
    if not isinstance(data, dict):
        raise HCAError(f"expected a JSON object from {url[:100]}")
    return status, data


def _q(path, **params):
    params = {"catalog": CATALOG, **params}
    return f"{AZUL}{path}?{urllib.parse.urlencode(params)}"


def catalog():
    """Confirm the pinned catalog is still served and public; return its atlas name."""
    status, d = _json(f"{AZUL}/index/catalogs")
    cats = d.get("catalogs")
    if status != 200 or not isinstance(cats, dict):
        raise HCAError(f"/index/catalogs: HTTP {status} or no 'catalogs' object")
    c = cats.get(CATALOG)
    if not isinstance(c, dict):
        raise HCAError(f"catalog {CATALOG} is no longer served (have: {sorted(cats)}); re-pin deliberately")
    if c.get("internal") is not False or c.get("atlas") != "hca":
        raise HCAError(f"catalog {CATALOG} is not a public HCA catalog: {c}")
    return {"catalog": CATALOG, "default": d.get("default_catalog")}


def _project_record(hit):
    """Validate one projects hit and return its single project object."""
    if not isinstance(hit, dict) or not isinstance(hit.get("projects"), list) or len(hit["projects"]) != 1:
        raise HCAError("a project hit without exactly one 'projects' entry")
    p = hit["projects"][0]
    for k in ("projectId", "projectTitle", "projectShortname", "accessible", "dataUseRestriction"):
        if k not in p:
            raise HCAError(f"project record lacks {k!r}")
    if not isinstance(p["projectId"], str) or not UUID.match(p["projectId"]):
        raise HCAError(f"bad projectId {p['projectId']!r}")
    if hit.get("entryId") != p["projectId"]:
        raise HCAError(f"entryId {hit.get('entryId')!r} != projectId {p['projectId']!r}")
    if not isinstance(p["accessible"], bool):
        raise HCAError(f"'accessible' is not a boolean: {p['accessible']!r}")
    if p["dataUseRestriction"] is not None and not isinstance(p["dataUseRestriction"], str):
        raise HCAError(f"bad dataUseRestriction {p['dataUseRestriction']!r}")
    return p


def terms(p):
    """Access tier and licence for one project record, from its own fields.

    open: accessible and dataUseRestriction NRES; the portal's data use agreement puts datasets
      in the release under CC BY 4.0.
    open-restriction-not-recorded: accessible, but the project records no restriction code;
      treat as CC BY 4.0 per the portal, and confirm on the project page before reuse.
    managed-access: not accessible anonymously; files need an approved DUOS request.
    check-terms: accessible but with a restriction code other than NRES (none in dcp60).
    """
    dur, acc = p["dataUseRestriction"], p["accessible"]
    if not acc:
        tier = MANAGED
    elif dur == "NRES":
        tier = OPEN
    elif dur is None:
        tier = NOT_RECORDED
    else:
        tier = OTHER
    return {"projectId": p["projectId"], "tier": tier, "dataUseRestriction": dur,
            "duosId": p.get("duosId"),
            "licence": "CC BY 4.0" if tier in (OPEN, NOT_RECORDED) else None}


def project(project_id):
    """One project by UUID. NotFound only for Azul's NotFoundError naming this UUID."""
    if not isinstance(project_id, str) or not UUID.match(project_id):
        raise ValueError(f"not an RFC 4122 UUID: {project_id!r}")
    status, d = _json(_q(f"/index/projects/{project_id}"))
    if status == 404:
        if d.get("Code") == "NotFoundError" and f"'{project_id}'" in str(d.get("Message", "")):
            raise NotFound(project_id)
        raise HCAError(f"HTTP 404 that is not the documented NotFoundError: {d}")
    if status != 200:
        raise HCAError(f"HTTP {status}: {d}")
    p = _project_record(d)
    if p["projectId"] != project_id:
        raise HCAError(f"asked for {project_id}, got {p['projectId']}")
    return p


def _pages(path, filters, key, max_pages=None):
    """Yield validated hits across pages; collected must equal the reported total."""
    url = _q(path, size=PAGE, filters=json.dumps(filters, separators=(",", ":")))
    total, seen, pages = None, set(), 0
    while url:
        status, d = _json(url)
        if status != 200:
            raise HCAError(f"HTTP {status}: {d}")
        pg, hits = d.get("pagination"), d.get("hits")
        if not isinstance(pg, dict) or not isinstance(hits, list):
            raise HCAError("page without 'pagination' and 'hits'")
        t = pg.get("total")
        if type(t) is not int or t < 0:
            raise HCAError(f"bad pagination.total {t!r}")
        if total is None:
            total = t
        elif t != total:
            raise HCAError(f"total changed during paging ({total} -> {t}); retry")
        if len(hits) > PAGE:
            raise HCAError(f"page of {len(hits)} exceeds size {PAGE}")
        for h in hits:
            k = key(h)
            if k in seen:
                raise HCAError(f"repeated entry {k} across pages")
            seen.add(k)
            yield h
        pages += 1
        nxt = pg.get("next")
        if nxt is not None and (not isinstance(nxt, str) or not nxt.startswith(AZUL + "/")):
            raise HCAError(f"bad pagination.next {nxt!r}")
        if not hits and nxt:
            raise HCAError("empty page that still points to a next page")
        if max_pages and pages >= max_pages:
            return
        url = nxt
    if len(seen) != total:
        raise HCAError(f"collected {len(seen)} of {total}")


def projects(filters=None):
    """All projects matching an Azul filter object, validated and deduplicated."""
    return [_project_record(h) for h in _pages("/index/projects", filters or {}, key=lambda h: h.get("entryId"))]


def _file_record(hit, project_id):
    if not isinstance(hit, dict) or not isinstance(hit.get("files"), list) or len(hit["files"]) != 1:
        raise HCAError("a file hit without exactly one 'files' entry")
    f = hit["files"][0]
    for k in ("name", "format", "size", "sha256", "uuid", "version", "accessible"):
        if k not in f:
            raise HCAError(f"file record lacks {k!r}")
    if not (isinstance(f["uuid"], str) and UUID.match(f["uuid"])):
        raise HCAError(f"bad file uuid {f['uuid']!r}")
    if not (isinstance(f["sha256"], str) and SHA256.match(f["sha256"])):
        raise HCAError(f"bad sha256 for {f['uuid']}")
    if type(f["size"]) is not int or f["size"] < 0:
        raise HCAError(f"bad size for {f['uuid']}")
    if not isinstance(f["name"], str) or not f["name"] or "/" in f["name"] or f["name"].startswith("."):
        raise HCAError(f"unsafe file name {f['name']!r}")
    ids = [pid for p in hit.get("projects", []) for pid in (p.get("projectId") or [])]
    if project_id not in ids:
        raise HCAError(f"file {f['uuid']} does not belong to project {project_id}: {ids}")
    return f


def files(project_id, filters=None, max_pages=None):
    """Files of one project (plus optional extra Azul filters), each checked to belong to it."""
    if not UUID.match(project_id):
        raise ValueError(f"not a UUID: {project_id!r}")
    flt = {"projectId": {"is": [project_id]}, **(filters or {})}
    hits = _pages("/index/files", flt, key=lambda h: h.get("entryId"), max_pages=max_pages)
    return [_file_record(h, project_id) for h in hits]


def _sidecar(path):
    return path + ".hca.json"


def _cached_ok(path, f, src):
    try:
        with open(_sidecar(path)) as fh:
            meta = json.load(fh)
        if not isinstance(meta, dict) or meta.get("source") != src or meta.get("sha256") != f["sha256"]:
            return False
        h = hashlib.sha256()
        with open(path, "rb") as fh:
            for chunk in iter(lambda: fh.read(1 << 20), b""):
                h.update(chunk)
        return os.path.getsize(path) == f["size"] and h.hexdigest() == f["sha256"]
    except (OSError, ValueError):
        return False


def download(project_id, f, dest_dir, max_bytes=50_000_000):
    """Download one open file, verify size and sha256 against the index record, then rename.

    Refuses managed-access projects and files the index does not mark accessible.
    """
    t = terms(project(project_id))
    if t["tier"] not in (OPEN, NOT_RECORDED) or f.get("accessible") is not True:
        raise HCAError(f"{f.get('name')} is not open access (tier {t['tier']})")
    if f["size"] > max_bytes:
        raise HCAError(f"{f['name']} is {f['size']} bytes, over max_bytes={max_bytes}")
    src = _q(f"/fetch/repository/files/{f['uuid']}", version=f["version"])
    path = os.path.join(dest_dir, f["name"])
    if os.path.exists(path) and _cached_ok(path, f, src):
        return path
    location = None
    for _ in range(10):                     # Azul answers 301 + Retry-After while it stages a file
        status, d = _json(src)
        if status != 200 or d.get("Status") not in (301, 302) or not isinstance(d.get("Location"), str):
            raise HCAError(f"fetch for {f['uuid']}: HTTP {status}: {d}")
        if d["Status"] == 302:
            location = d["Location"]
            break
        time.sleep(min(int(d.get("Retry-After", 5)), 60))
        src = d["Location"] if d["Location"].startswith(AZUL + "/") else src
    if location is None:
        raise HCAError(f"{f['uuid']} was still being staged after 10 tries")
    status, _, body = _open(location, timeout=600)
    if status != 200:
        raise HCAError(f"download of {f['name']}: HTTP {status}")
    if len(body) != f["size"] or hashlib.sha256(body).hexdigest() != f["sha256"]:
        raise HCAError(f"{f['name']}: size or sha256 does not match the index record")
    temps = []
    try:
        fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".hca-")
        temps.append(tmp)
        with os.fdopen(fd, "wb") as out:
            out.write(body)
        fd2, tmpm = tempfile.mkstemp(dir=dest_dir, prefix=".hca-")
        temps.append(tmpm)
        with os.fdopen(fd2, "w") as out:
            json.dump({"source": _q(f"/fetch/repository/files/{f['uuid']}", version=f["version"]),
                       "sha256": f["sha256"], "size": f["size"], "catalog": CATALOG}, out)
        os.replace(tmp, path)
        os.replace(tmpm, _sidecar(path))
    finally:
        for t in temps:
            if os.path.exists(t):
                os.unlink(t)
    return path


def read_features(path):
    """Parse a 10x-style features.tsv.gz (id, name, type). Raises on anything else."""
    rows = []
    with gzip.open(path, "rt", encoding="utf-8", newline="") as fh:
        for n, line in enumerate(fh, 1):
            parts = line.rstrip("\n").split("\t")
            if len(parts) != 3 or not all(parts):
                raise HCAError(f"{path}: line {n} is not id<TAB>name<TAB>type")
            rows.append(tuple(parts))
    if not rows:
        raise HCAError(f"{path}: no rows")
    if len({r[0] for r in rows}) != len(rows):
        raise HCAError(f"{path}: repeated feature ids")
    return rows
PYEOF
cat > checks.py <<'PYEOF'
"""Try it checks: live facts at catalog dcp60, then each guard against stubbed answers."""
import gzip, hashlib, io, json, os, sys, tempfile
import hca

ok = 0
def check(cond, msg):
    global ok
    if not cond:
        sys.exit(f"FAIL: {msg}")
    ok += 1
    print("ok  ", msg)

ADIPOSE = "fc2a0b4e-1e4a-447b-a097-47b398402f37"
FEATURES = "e2221eb4-89a1-4b53-b930-f88d8bc2c8d4"
FEATURES_SHA = "242868f7a2cf189af9f5a7fff6df682e1ce7b61eb0421c4e2b71eb4f32b9f513"

# ---- live ---------------------------------------------------------------
cat = hca.catalog()
check(cat["catalog"] == "dcp60", "pinned catalog dcp60 is served and public")

p = hca.project(ADIPOSE)
check(p["projectId"] == ADIPOSE and p["projectShortname"] == "HumanMouseWhiteAdipose",
      "project lookup returns the requested UUID (HumanMouseWhiteAdipose)")
t = hca.terms(p)
check(t["tier"] == "open" and t["dataUseRestriction"] == "NRES" and t["licence"] == "CC BY 4.0",
      "adipose atlas is open access, NRES, CC BY 4.0")

managed = hca.projects({"accessible": {"is": [False]}})
check(len(managed) >= 1 and all(hca.terms(m)["tier"] == "managed-access" for m in managed),
      f"{len(managed)} managed-access projects, all classed managed-access")
check(all(m.get("duosId") and m["dataUseRestriction"] in ("GRU", "GRU-NCU") for m in managed),
      "each managed-access project carries a DUOS id and a GRU or GRU-NCU code")

fs = hca.files(ADIPOSE, {"fileFormat": {"is": ["tsv.gz"]}, "contentDescription": {"is": ["Feature table"]}})
names = sorted(f["name"] for f in fs)
check(names == ["Hs10X.counts.features.tsv.gz", "Hs10X.data.features.tsv.gz",
                "HsDrop.counts.features.tsv.gz", "HsDrop.data.features.tsv.gz"],
      "the project's four human feature tables are listed")
f = next(x for x in fs if x["uuid"] == FEATURES)
check(f["sha256"] == FEATURES_SHA and f["size"] == 233057, "index record carries the pinned sha256 and size")

work = tempfile.mkdtemp(dir=".")
path = hca.download(ADIPOSE, f, work)
h = hashlib.sha256(open(path, "rb").read()).hexdigest()
check(h == FEATURES_SHA, "downloaded bytes match the published sha256")
rows = hca.read_features(path)
check(len(rows) == 29093, "29,093 features, three columns each")
genes = {r[1]: r[0] for r in rows}
check(genes.get("LEP", "").startswith("ENSG00000174697.") and genes.get("ADIPOQ", "").startswith("ENSG00000181092."),
      "LEP and ADIPOQ map to their Ensembl gene ids")

# corrupt the cached copy: the next call must re-fetch, not reuse it
with open(path, "r+b") as fh:
    fh.seek(10); fh.write(b"\x00")
path2 = hca.download(ADIPOSE, f, work)
check(hashlib.sha256(open(path2, "rb").read()).hexdigest() == FEATURES_SHA, "a corrupted cache is re-fetched")

# ---- stubs --------------------------------------------------------------
real_open = hca._open
J = {"Content-Type": "application/json"}

def stub(answers):
    """answers: list of (status, headers, body) consumed in order."""
    it = iter(answers)
    def fake(url, timeout=120):
        try:
            return next(it)
        except StopIteration:
            raise AssertionError(f"unexpected request {url}")
    hca._open = fake

def raises(exc, fn, msg):
    try:
        fn()
    except exc as e:
        if exc is hca.HCAError and isinstance(e, hca.NotFound):
            sys.exit(f"FAIL: {msg} (got NotFound, wanted a plain HCAError)")
        check(True, msg)
        return
    except Exception as e:
        sys.exit(f"FAIL: {msg} (raised {type(e).__name__}: {e})")
    sys.exit(f"FAIL: {msg} (no error)")

def jb(o):
    return json.dumps(o).encode()

proj = {"entryId": ADIPOSE, "projects": [{"projectId": ADIPOSE, "projectTitle": "t", "projectShortname": "s",
        "accessible": True, "dataUseRestriction": "NRES"}]}

stub([(200, {"Content-Type": "text/html"}, b"<html>maintenance</html>")])
raises(hca.HCAError, lambda: hca.project(ADIPOSE), "an HTML page is a failure, not a project")
stub([(200, {"Content-Type": "text/html"}, jb({"catalogs": {"dcp60": {"internal": False, "atlas": "hca"}}}))])
raises(hca.HCAError, hca.catalog, "a JSON body labelled text/html is refused")
stub([(200, J, jb({"catalogs": {"dcp60": {"internal": True, "atlas": "hca"}}}))])
raises(hca.HCAError, hca.catalog, "an internal catalog under the pinned name is refused")

other = "12345678-1234-4234-8234-123456789012"
stub([(404, J, jb({"Code": "NotFoundError", "Message": f"No 'projects' entity with UUID '{other}' was found"}))])
raises(hca.HCAError, lambda: hca.project(ADIPOSE), "a 404 naming a different UUID is not NotFound")

stub([(404, J, jb({"Code": "NotFoundError", "Message": f"No 'projects' entity with UUID '{ADIPOSE}' was found"}))])
raises(hca.NotFound, lambda: hca.project(ADIPOSE), "the documented 404 for this UUID is NotFound")

wrong = json.loads(json.dumps(proj)); wrong["entryId"] = other; wrong["projects"][0]["projectId"] = other
stub([(200, J, jb(wrong))])
raises(hca.HCAError, lambda: hca.project(ADIPOSE), "a different project in the answer is refused")

bad = json.loads(json.dumps(proj)); bad["projects"][0]["accessible"] = "true"
stub([(200, J, jb(bad))])
raises(hca.HCAError, lambda: hca.project(ADIPOSE), "accessible must be a real boolean")

stub([(200, J, jb({"catalogs": {"dcp61": {"internal": False, "atlas": "hca"}}, "default_catalog": "dcp61"}))])
raises(hca.HCAError, hca.catalog, "a retired pinned catalog stops everything")

def page(ids, total, nxt):
    return (200, J, jb({"pagination": {"total": total, "next": nxt},
                         "hits": [{"entryId": i, "projects": [{"projectId": i, "projectTitle": "t",
                                   "projectShortname": "s", "accessible": True, "dataUseRestriction": "NRES"}]}
                                  for i in ids]}))
A, B, C = ADIPOSE, other, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
nxt = hca.AZUL + "/index/projects?catalog=dcp60&search_after=x"
stub([page([A, B], 3, nxt), page([C], 4, None)])
raises(hca.HCAError, lambda: hca.projects(), "a total that changes mid-paging is refused")
stub([page([A, B], 3, nxt), page([B, C], 3, None)])
raises(hca.HCAError, lambda: hca.projects(), "a repeated project across pages is refused")
stub([page([A, B], 3, None)])
raises(hca.HCAError, lambda: hca.projects(), "stopping before the total is refused")
stub([page([A, B], 3, "https://evil.example/next")])
raises(hca.HCAError, lambda: hca.projects(), "a next link off the Azul host is refused")

frec = {"name": "x.tsv.gz", "format": "tsv.gz", "size": 3, "sha256": "0" * 64,
        "uuid": FEATURES, "version": "v", "accessible": True}
stub([(200, J, jb({"pagination": {"total": 1, "next": None},
                   "hits": [{"entryId": FEATURES, "files": [frec], "projects": [{"projectId": [other]}]}]}))])
raises(hca.HCAError, lambda: hca.files(ADIPOSE), "a file belonging to another project is refused")

evil = dict(frec, name="sub/x.tsv.gz")
stub([(200, J, jb({"pagination": {"total": 1, "next": None},
                   "hits": [{"entryId": FEATURES, "files": [evil], "projects": [{"projectId": [ADIPOSE]}]}]}))])
raises(hca.HCAError, lambda: hca.files(ADIPOSE), "a file name with a path is refused")

payload = b"abc"
good = dict(frec, sha256=hashlib.sha256(payload).hexdigest())
d2 = tempfile.mkdtemp(dir=".")
stub([(200, J, jb(proj)),
      (200, J, jb({"Status": 302, "Location": "https://bucket.example/x"})),
      (200, {}, b"abd")])
raises(hca.HCAError, lambda: hca.download(ADIPOSE, good, d2), "bytes that miss the sha256 are refused")
check(os.listdir(d2) == [], "a refused download leaves nothing behind")

hca._open = real_open
class _Resp:
    status, headers = 200, {}
    def read(self): return b"ok"
    def __enter__(self): return self
    def __exit__(self, *a): return False
_urlopen = hca.urllib.request.urlopen
hca.urllib.request.urlopen = lambda req, timeout=120: _Resp()
raises(hca.HCAError, lambda: hca._open("http://bucket.example/x"), "a non-https URL (e.g. a download location) is refused")
hca.urllib.request.urlopen = _urlopen

man = json.loads(json.dumps(proj)); man["projects"][0].update(accessible=False, dataUseRestriction="GRU-NCU")
stub([(200, J, jb(man))])
raises(hca.HCAError, lambda: hca.download(ADIPOSE, good, d2), "a managed-access project is never downloaded")

stub([(200, J, jb(proj)),
      (200, J, jb({"Status": 301, "Location": hca.AZUL + "/fetch/repository/files/x?token=1", "Retry-After": 0})),
      (200, J, jb({"Status": 302, "Location": "https://bucket.example/x"})),
      (200, {}, payload)])
p3 = hca.download(ADIPOSE, good, d2)
check(open(p3, "rb").read() == payload, "a 301 'still staging' answer is waited out, then the file verified")

hca._open = real_open
two = os.path.join(d2, "two.tsv.gz")
with gzip.open(two, "wt") as fh:
    fh.write("ENSG1\tA\n")
raises(hca.HCAError, lambda: hca.read_features(two), "a features file without three columns is refused")

print(f"all checks passed ({ok})")
PYEOF
python3 -B checks.py
```

```text
ok   pinned catalog dcp60 is served and public
ok   project lookup returns the requested UUID (HumanMouseWhiteAdipose)
ok   adipose atlas is open access, NRES, CC BY 4.0
ok   6 managed-access projects, all classed managed-access
ok   each managed-access project carries a DUOS id and a GRU or GRU-NCU code
ok   the project's four human feature tables are listed
ok   index record carries the pinned sha256 and size
ok   downloaded bytes match the published sha256
ok   29,093 features, three columns each
ok   LEP and ADIPOQ map to their Ensembl gene ids
ok   a corrupted cache is re-fetched
... 20 stubbed guard checks ...
all checks passed (31)
```

## Sources

- HCA Data Portal and its Data Use Agreement: <https://data.humancellatlas.org>, <https://data.humancellatlas.org/about/data-use-agreement>
- Azul API (OpenAPI docs): <https://service.azul.data.humancellatlas.org>
- Regev A, et al. The Human Cell Atlas. eLife 2017 (PMID 29206104).
- Emont MP, et al. A single-cell atlas of human and mouse white adipose tissue. Nature 2022 (PMID 35296864), the project used in the examples.
- DUO consent codes (NRES, GRU, NCU): <https://github.com/EBISPOT/DUO>
