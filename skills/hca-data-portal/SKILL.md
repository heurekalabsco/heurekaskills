---
name: hca-data-portal
description: Find and download open-access single-cell projects from the Human Cell Atlas Data Portal (Azul API, pinned catalog dcp60) — project metadata, each project's own access tier and data-use code (open vs managed access, which it describes but never downloads), file listings, and sha256-verified downloads of individual open files
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [single-cell, atlas, transcriptomics, public-data, human]
covers: [human cell atlas, hca, hca data portal, azul, data coordination platform, dcp, single-cell rna-seq, scrna-seq, snrna-seq, count matrix, feature table, h5ad, loom, data use restriction, nres, gru, duos, managed access, open access, project metadata, cell atlas, tissue atlas]
papers: [PMID:29206104, PMID:35296864]
access: [open, controlled]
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

Standard library only. The catalog is pinned: every call names it, catalog() checks it is still
served and public, and every follow-up URL (next page, staging step) must keep the same catalog
and the same request. A failed or malformed answer raises HCAError and never reads as "none".
"""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

AZUL = "https://service.azul.data.humancellatlas.org"
CATALOG = "dcp60"
UA = {"User-Agent": "heurekaskills-hca-data-portal/1.0 (+https://heurekaskills.com/hca-data-portal/)"}
UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")
SHA256 = re.compile(r"^[0-9a-f]{64}$")
PAGE = 50                       # Azul refuses size > 50
MAX_WAIT = 600                  # refuse a staging Retry-After longer than this (seconds)
OPEN, NOT_RECORDED, MANAGED, OTHER = "open", "open-restriction-not-recorded", "managed-access", "check-terms"
_sleep = time.sleep             # replaced by Try it's stubs to observe the waits


class HCAError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none'."""


class NotFound(HCAError):
    """Azul's documented 404 NotFoundError naming exactly the requested project."""


class ManagedAccess(HCAError):
    """The project is managed access: its files are not listed or downloaded anonymously."""


class _HttpsOnly(urllib.request.HTTPRedirectHandler):
    """Follow redirects only to https URLs (a signed storage URL must not downgrade)."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.startswith("https://"):
            raise HCAError(f"refusing redirect to non-https URL: {newurl[:80]}")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_opener = urllib.request.build_opener(_HttpsOnly)


def _open(url, timeout=120, limit=None):
    """GET url; return (status, headers, body). Reads at most limit+1 bytes when limit is set."""
    if not url.startswith("https://"):
        raise HCAError(f"refusing non-https URL: {url[:80]}")
    for attempt in range(4):
        req = urllib.request.Request(url, headers=UA)
        try:
            with _opener.open(req, timeout=timeout) as r:
                if limit is None:
                    body = r.read()
                else:
                    chunks, got = [], 0
                    while got <= limit:
                        c = r.read(min(1 << 20, limit + 1 - got))
                        if not c:
                            break
                        chunks.append(c)
                        got += len(c)
                    body = b"".join(chunks)
                return r.status, dict(r.headers), body
        except urllib.error.HTTPError as e:
            body = e.read(1 << 16)
            if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                wait = e.headers.get("Retry-After", "")
                _sleep(min(int(wait), 60) if wait.isdigit() else 2 ** attempt)
                continue
            return e.code, dict(e.headers), body
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt < 3:
                _sleep(2 ** attempt)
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


def _same_request(url, path, keep):
    """Check a follow-up URL is on Azul, at path, with catalog and every key in keep unchanged."""
    if not isinstance(url, str) or not url.startswith(AZUL + "/"):
        raise HCAError(f"follow-up URL is not on Azul: {str(url)[:100]}")
    u = urllib.parse.urlsplit(url)
    if u.path != path:
        raise HCAError(f"follow-up URL changed path: {u.path} != {path}")
    q = urllib.parse.parse_qs(u.query)
    if q.get("catalog") != [CATALOG]:
        raise HCAError(f"follow-up URL changed catalog: {q.get('catalog')}")
    for k, v in keep.items():
        if q.get(k) != [v]:
            raise HCAError(f"follow-up URL changed {k}: {q.get(k)} != {v!r}")


def catalog():
    """Confirm the pinned catalog is still served and public; return its name and the default."""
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
    """One project by UUID. NotFound only for Azul's NotFoundError naming this project."""
    if not isinstance(project_id, str) or not UUID.match(project_id):
        raise ValueError(f"not an RFC 4122 UUID: {project_id!r}")
    status, d = _json(_q(f"/index/projects/{project_id}"))
    if status == 404:
        if d.get("Code") == "NotFoundError" and \
                d.get("Message") == f"No 'projects' entity with UUID '{project_id}' was found":
            raise NotFound(project_id)
        raise HCAError(f"HTTP 404 that is not the documented NotFoundError for this project: {d}")
    if status != 200:
        raise HCAError(f"HTTP {status}: {d}")
    p = _project_record(d)
    if p["projectId"] != project_id:
        raise HCAError(f"asked for {project_id}, got {p['projectId']}")
    return p


def _pages(path, filters, key):
    """Validated hits across all pages; collected must equal the reported total."""
    fjson = json.dumps(filters, separators=(",", ":"))
    url = _q(path, size=PAGE, filters=fjson)
    total, seen, out = None, set(), []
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
            out.append(h)
        nxt = pg.get("next")
        if nxt is not None:
            _same_request(nxt, path, {"filters": fjson, "size": str(PAGE)})
            if not hits:
                raise HCAError("empty page that still points to a next page")
        url = nxt
    if len(seen) != total:
        raise HCAError(f"collected {len(seen)} of {total}")
    return out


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
    if not isinstance(f["version"], str) or not f["version"]:
        raise HCAError(f"bad version for {f['uuid']}")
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


def _file_key(h):
    try:
        f = h["files"][0]
        return (f["uuid"], f["version"])
    except (KeyError, IndexError, TypeError):
        raise HCAError("a file hit without files[0].uuid and version")


def _list_files(project_id, filters):
    flt = {"projectId": {"is": [project_id]}, **(filters or {})}
    return [_file_record(h, project_id) for h in _pages("/index/files", flt, key=_file_key)]


def files(project_id, filters=None):
    """All files of one project (plus optional Azul filters), each checked to belong to it.

    Raises ManagedAccess for a managed-access project, whose anonymous listing would read as
    an empty project.
    """
    t = terms(project(project_id))
    if t["tier"] == MANAGED:
        raise ManagedAccess(f"{project_id} is managed access (DUOS {t['duosId']}); see Requesting access")
    return _list_files(project_id, filters)


def local_name(f):
    """Destination file name: unique per (uuid, version), ending in the original name."""
    ver = re.sub(r"[^0-9A-Za-z.]", "-", f["version"])
    return f"{f['uuid']}.{ver}.{f['name']}"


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


def _locate(f):
    """Ask Azul for a signed location for (uuid, version), waiting out 'still staging' answers."""
    path = f"/fetch/repository/files/{f['uuid']}"
    url = _q(path, version=f["version"])
    for _ in range(10):
        status, d = _json(url)
        st = d.get("Status")
        if status != 200 or st not in (301, 302) or not isinstance(d.get("Location"), str):
            raise HCAError(f"fetch for {f['uuid']}: HTTP {status}: {d}")
        if st == 302:
            loc = d["Location"]
            if not loc.startswith("https://"):
                raise HCAError(f"non-https download location for {f['uuid']}")
            return loc
        wait = d.get("Retry-After")
        if type(wait) is not int or wait < 0:
            raise HCAError(f"staging answer for {f['uuid']} has no usable Retry-After: {wait!r}")
        if wait > MAX_WAIT:
            raise HCAError(f"staging asks to wait {wait}s (over {MAX_WAIT}s); retry later")
        _same_request(d["Location"], path, {"version": f["version"]})
        _sleep(wait)
        url = d["Location"]
    raise HCAError(f"{f['uuid']} was still being staged after 10 tries")


def download(project_id, f, dest_dir, max_bytes=50_000_000):
    """Download one open file, verify size and sha256 against the index record, then rename.

    Refuses managed-access projects and files the index does not mark accessible. Reads at
    most max_bytes. Saves to dest_dir/local_name(f), so files sharing a name never collide.
    """
    t = terms(project(project_id))
    if t["tier"] == MANAGED:
        raise ManagedAccess(f"{project_id} is managed access (DUOS {t['duosId']}); see Requesting access")
    if t["tier"] not in (OPEN, NOT_RECORDED):
        raise HCAError(f"{project_id} has restriction {t['dataUseRestriction']}; check its terms first")
    # Re-read the file's own index record under this project: the caller's dict is not trusted.
    uuid, version = f.get("uuid"), f.get("version")
    if not isinstance(uuid, str) or not UUID.match(uuid):
        raise ValueError(f"not a file UUID: {uuid!r}")
    found = [x for x in _list_files(project_id, {"fileId": {"is": [uuid]}}) if x["version"] == version]
    if len(found) != 1:
        raise HCAError(f"file {uuid} version {version} is not indexed under project {project_id}")
    f = found[0]
    if f["accessible"] is not True:
        raise HCAError(f"{f['name']} is not marked accessible in the index")
    if f["size"] > max_bytes:
        raise HCAError(f"{f['name']} is {f['size']} bytes, over max_bytes={max_bytes}")
    src = _q(f"/fetch/repository/files/{f['uuid']}", version=f["version"])
    path = os.path.join(dest_dir, local_name(f))
    if os.path.exists(path):
        if _cached_ok(path, f, src):
            return path
        # Move a copy that no longer verifies aside, so a failed refresh cannot leave it in place.
        os.replace(path, path + ".quarantined")
        if os.path.exists(_sidecar(path)):
            os.unlink(_sidecar(path))
    body = None
    for attempt in range(2):                # one fresh location if the signed URL expired
        status, _, body = _open(_locate(f), timeout=600, limit=max_bytes)
        if status == 403 and b"RequestExpired" in body and attempt == 0:
            continue
        if status != 200:
            raise HCAError(f"download of {f['name']}: HTTP {status}")
        break
    if len(body) > max_bytes:
        raise HCAError(f"{f['name']}: more than max_bytes={max_bytes} arrived")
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
            json.dump({"source": src, "sha256": f["sha256"], "size": f["size"],
                       "uuid": f["uuid"], "version": f["version"], "name": f["name"],
                       "catalog": CATALOG}, out)
        os.replace(tmp, path)
        os.replace(tmpm, _sidecar(path))
    finally:
        for p in temps:
            if os.path.exists(p):
                os.unlink(p)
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

`files()` reads the project's terms first and raises `ManagedAccess` for a managed-access
project (whose anonymous listing would otherwise look like an empty project); it checks every
hit belongs to the requested project and that no `(uuid, version)` appears twice.
`download()` re-reads the project's terms and refuses anything not open; re-reads the file's
own index record under that project and uses it, not the record it was handed; asks
`/fetch` for a signed location (waiting exactly the `Retry-After` it is given while a file is
staged, and refusing a staging step that changes the catalog, file or version); follows only
https redirects; asks once more for a fresh location if the signed URL has expired; reads at
most `max_bytes`; verifies the size and sha256 from the index; and only then renames a
temporary file into place, beside a sidecar recording the source, size and sha256. The saved
name starts with the file's UUID and version, so two files that share a name (common: many
projects ship a `features.tsv.gz`) never overwrite each other. A cached copy is reused only if
it still matches; otherwise it is renamed to `<name>.quarantined`, its sidecar is removed, and
the file is fetched again, so a failed refresh never leaves a bad copy at the final path.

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
./e2221eb4-89a1-4b53-b930-f88d8bc2c8d4.2025-01-30T10-26-05.666000Z.HsDrop.counts.features.tsv.gz 29093 ('ENSG00000121410.11', 'A1BG', 'Gene Expression')
[('ENSG00000181092.9', 'ADIPOQ', 'Gene Expression'), ('ENSG00000174697.4', 'LEP', 'Gene Expression'), ('ENSG00000132170.19', 'PPARG', 'Gene Expression')]
```

`download()` holds the whole file in memory and stops at `max_bytes` (50 MB by default).
Matrices and FASTQs are often gigabytes; for those, take the signed `Location` from `/fetch`
yourself, stream it to disk, and check the sha256 against the index record.

The `datasets:` entry for this file is its `/fetch` URL with the version pinned. The
registry's nightly link check only reaches that first step (the JSON answer naming a signed
location); it does not download the file. Try it is what checks the bytes, the pinned version
and the sha256.

## Requesting access

**This skill never downloads managed-access data and does not promise it.** It reports which
projects are managed access (six in dcp60, each with a `duosId`) so a reader can tell whether
their question needs them; usually an open project answers it.

How to apply, from the portal's guide "Requesting Access to Controlled Access Data"
(<https://data.humancellatlas.org/guides/requesting-access-to-controlled-access-data>, read
2026-12-15):

- **Who decides:** the HCA Data Access Committee, an independent committee, reviews requests;
  the HCA Data Access Compliance Office at McGill's Centre of Genomics and Policy supports it.
  Requests go through the Broad Institute's Data Use Oversight System (DUOS).
- **What you need:** an HCA (Google) sign-in, a Terra account, an **NIH eRA Commons ID** (any
  researcher can obtain one through their institution, inside or outside the US), and a
  **signing official** at your institution registered in DUOS.
- **The request:** on the project's page in the portal, choose *Request Access*, which opens
  the DUOS HCA Data Library; select the dataset (the `duosId` this skill reports) and complete
  the Data Access Request: researchers and collaborators, the research, ethical
  considerations, then attest and submit.
- **How long:** the guide says to contact HCA support (data-wrangler-team@humancellatlas.org)
  if you have not heard from the committee within two weeks.
- **What approval allows:** use within the dataset's consent code. Three of the six
  managed-access projects are `GRU-NCU`: general research use, **non-commercial**, so they
  cannot be used commercially even after approval.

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

Standard library only. The catalog is pinned: every call names it, catalog() checks it is still
served and public, and every follow-up URL (next page, staging step) must keep the same catalog
and the same request. A failed or malformed answer raises HCAError and never reads as "none".
"""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

AZUL = "https://service.azul.data.humancellatlas.org"
CATALOG = "dcp60"
UA = {"User-Agent": "heurekaskills-hca-data-portal/1.0 (+https://heurekaskills.com/hca-data-portal/)"}
UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")
SHA256 = re.compile(r"^[0-9a-f]{64}$")
PAGE = 50                       # Azul refuses size > 50
MAX_WAIT = 600                  # refuse a staging Retry-After longer than this (seconds)
OPEN, NOT_RECORDED, MANAGED, OTHER = "open", "open-restriction-not-recorded", "managed-access", "check-terms"
_sleep = time.sleep             # replaced by Try it's stubs to observe the waits


class HCAError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none'."""


class NotFound(HCAError):
    """Azul's documented 404 NotFoundError naming exactly the requested project."""


class ManagedAccess(HCAError):
    """The project is managed access: its files are not listed or downloaded anonymously."""


class _HttpsOnly(urllib.request.HTTPRedirectHandler):
    """Follow redirects only to https URLs (a signed storage URL must not downgrade)."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.startswith("https://"):
            raise HCAError(f"refusing redirect to non-https URL: {newurl[:80]}")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_opener = urllib.request.build_opener(_HttpsOnly)


def _open(url, timeout=120, limit=None):
    """GET url; return (status, headers, body). Reads at most limit+1 bytes when limit is set."""
    if not url.startswith("https://"):
        raise HCAError(f"refusing non-https URL: {url[:80]}")
    for attempt in range(4):
        req = urllib.request.Request(url, headers=UA)
        try:
            with _opener.open(req, timeout=timeout) as r:
                if limit is None:
                    body = r.read()
                else:
                    chunks, got = [], 0
                    while got <= limit:
                        c = r.read(min(1 << 20, limit + 1 - got))
                        if not c:
                            break
                        chunks.append(c)
                        got += len(c)
                    body = b"".join(chunks)
                return r.status, dict(r.headers), body
        except urllib.error.HTTPError as e:
            body = e.read(1 << 16)
            if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                wait = e.headers.get("Retry-After", "")
                _sleep(min(int(wait), 60) if wait.isdigit() else 2 ** attempt)
                continue
            return e.code, dict(e.headers), body
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt < 3:
                _sleep(2 ** attempt)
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


def _same_request(url, path, keep):
    """Check a follow-up URL is on Azul, at path, with catalog and every key in keep unchanged."""
    if not isinstance(url, str) or not url.startswith(AZUL + "/"):
        raise HCAError(f"follow-up URL is not on Azul: {str(url)[:100]}")
    u = urllib.parse.urlsplit(url)
    if u.path != path:
        raise HCAError(f"follow-up URL changed path: {u.path} != {path}")
    q = urllib.parse.parse_qs(u.query)
    if q.get("catalog") != [CATALOG]:
        raise HCAError(f"follow-up URL changed catalog: {q.get('catalog')}")
    for k, v in keep.items():
        if q.get(k) != [v]:
            raise HCAError(f"follow-up URL changed {k}: {q.get(k)} != {v!r}")


def catalog():
    """Confirm the pinned catalog is still served and public; return its name and the default."""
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
    """One project by UUID. NotFound only for Azul's NotFoundError naming this project."""
    if not isinstance(project_id, str) or not UUID.match(project_id):
        raise ValueError(f"not an RFC 4122 UUID: {project_id!r}")
    status, d = _json(_q(f"/index/projects/{project_id}"))
    if status == 404:
        if d.get("Code") == "NotFoundError" and \
                d.get("Message") == f"No 'projects' entity with UUID '{project_id}' was found":
            raise NotFound(project_id)
        raise HCAError(f"HTTP 404 that is not the documented NotFoundError for this project: {d}")
    if status != 200:
        raise HCAError(f"HTTP {status}: {d}")
    p = _project_record(d)
    if p["projectId"] != project_id:
        raise HCAError(f"asked for {project_id}, got {p['projectId']}")
    return p


def _pages(path, filters, key):
    """Validated hits across all pages; collected must equal the reported total."""
    fjson = json.dumps(filters, separators=(",", ":"))
    url = _q(path, size=PAGE, filters=fjson)
    total, seen, out = None, set(), []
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
            out.append(h)
        nxt = pg.get("next")
        if nxt is not None:
            _same_request(nxt, path, {"filters": fjson, "size": str(PAGE)})
            if not hits:
                raise HCAError("empty page that still points to a next page")
        url = nxt
    if len(seen) != total:
        raise HCAError(f"collected {len(seen)} of {total}")
    return out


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
    if not isinstance(f["version"], str) or not f["version"]:
        raise HCAError(f"bad version for {f['uuid']}")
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


def _file_key(h):
    try:
        f = h["files"][0]
        return (f["uuid"], f["version"])
    except (KeyError, IndexError, TypeError):
        raise HCAError("a file hit without files[0].uuid and version")


def _list_files(project_id, filters):
    flt = {"projectId": {"is": [project_id]}, **(filters or {})}
    return [_file_record(h, project_id) for h in _pages("/index/files", flt, key=_file_key)]


def files(project_id, filters=None):
    """All files of one project (plus optional Azul filters), each checked to belong to it.

    Raises ManagedAccess for a managed-access project, whose anonymous listing would read as
    an empty project.
    """
    t = terms(project(project_id))
    if t["tier"] == MANAGED:
        raise ManagedAccess(f"{project_id} is managed access (DUOS {t['duosId']}); see Requesting access")
    return _list_files(project_id, filters)


def local_name(f):
    """Destination file name: unique per (uuid, version), ending in the original name."""
    ver = re.sub(r"[^0-9A-Za-z.]", "-", f["version"])
    return f"{f['uuid']}.{ver}.{f['name']}"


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


def _locate(f):
    """Ask Azul for a signed location for (uuid, version), waiting out 'still staging' answers."""
    path = f"/fetch/repository/files/{f['uuid']}"
    url = _q(path, version=f["version"])
    for _ in range(10):
        status, d = _json(url)
        st = d.get("Status")
        if status != 200 or st not in (301, 302) or not isinstance(d.get("Location"), str):
            raise HCAError(f"fetch for {f['uuid']}: HTTP {status}: {d}")
        if st == 302:
            loc = d["Location"]
            if not loc.startswith("https://"):
                raise HCAError(f"non-https download location for {f['uuid']}")
            return loc
        wait = d.get("Retry-After")
        if type(wait) is not int or wait < 0:
            raise HCAError(f"staging answer for {f['uuid']} has no usable Retry-After: {wait!r}")
        if wait > MAX_WAIT:
            raise HCAError(f"staging asks to wait {wait}s (over {MAX_WAIT}s); retry later")
        _same_request(d["Location"], path, {"version": f["version"]})
        _sleep(wait)
        url = d["Location"]
    raise HCAError(f"{f['uuid']} was still being staged after 10 tries")


def download(project_id, f, dest_dir, max_bytes=50_000_000):
    """Download one open file, verify size and sha256 against the index record, then rename.

    Refuses managed-access projects and files the index does not mark accessible. Reads at
    most max_bytes. Saves to dest_dir/local_name(f), so files sharing a name never collide.
    """
    t = terms(project(project_id))
    if t["tier"] == MANAGED:
        raise ManagedAccess(f"{project_id} is managed access (DUOS {t['duosId']}); see Requesting access")
    if t["tier"] not in (OPEN, NOT_RECORDED):
        raise HCAError(f"{project_id} has restriction {t['dataUseRestriction']}; check its terms first")
    # Re-read the file's own index record under this project: the caller's dict is not trusted.
    uuid, version = f.get("uuid"), f.get("version")
    if not isinstance(uuid, str) or not UUID.match(uuid):
        raise ValueError(f"not a file UUID: {uuid!r}")
    found = [x for x in _list_files(project_id, {"fileId": {"is": [uuid]}}) if x["version"] == version]
    if len(found) != 1:
        raise HCAError(f"file {uuid} version {version} is not indexed under project {project_id}")
    f = found[0]
    if f["accessible"] is not True:
        raise HCAError(f"{f['name']} is not marked accessible in the index")
    if f["size"] > max_bytes:
        raise HCAError(f"{f['name']} is {f['size']} bytes, over max_bytes={max_bytes}")
    src = _q(f"/fetch/repository/files/{f['uuid']}", version=f["version"])
    path = os.path.join(dest_dir, local_name(f))
    if os.path.exists(path):
        if _cached_ok(path, f, src):
            return path
        # Move a copy that no longer verifies aside, so a failed refresh cannot leave it in place.
        os.replace(path, path + ".quarantined")
        if os.path.exists(_sidecar(path)):
            os.unlink(_sidecar(path))
    body = None
    for attempt in range(2):                # one fresh location if the signed URL expired
        status, _, body = _open(_locate(f), timeout=600, limit=max_bytes)
        if status == 403 and b"RequestExpired" in body and attempt == 0:
            continue
        if status != 200:
            raise HCAError(f"download of {f['name']}: HTTP {status}")
        break
    if len(body) > max_bytes:
        raise HCAError(f"{f['name']}: more than max_bytes={max_bytes} arrived")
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
            json.dump({"source": src, "sha256": f["sha256"], "size": f["size"],
                       "uuid": f["uuid"], "version": f["version"], "name": f["name"],
                       "catalog": CATALOG}, out)
        os.replace(tmp, path)
        os.replace(tmpm, _sidecar(path))
    finally:
        for p in temps:
            if os.path.exists(p):
                os.unlink(p)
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
import gzip, hashlib, json, os, sys, tempfile, urllib.parse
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
FEATURES_VERSION = "2025-01-30T10:26:05.666000Z"   # the version pinned in the frontmatter datasets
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
check(f["version"] == FEATURES_VERSION and f["sha256"] == FEATURES_SHA and f["size"] == 233057,
      "the index record is the pinned version, with the pinned sha256 and size")

work = tempfile.mkdtemp(dir=".")
path = hca.download(ADIPOSE, f, work)
check(os.path.basename(path) == hca.local_name(f) and FEATURES in path,
      "the saved name carries the file's UUID and version")
h = hashlib.sha256(open(path, "rb").read()).hexdigest()
check(h == FEATURES_SHA, "downloaded bytes match the published sha256")
rows = hca.read_features(path)
check(len(rows) == 29093, "29,093 features, three columns each")
genes = {r[1]: r[0] for r in rows}
check(genes.get("LEP", "").startswith("ENSG00000174697.") and genes.get("ADIPOQ", "").startswith("ENSG00000181092."),
      "LEP and ADIPOQ map to their Ensembl gene ids")

with open(path, "r+b") as fh:                      # corrupt the cached copy: it must be re-fetched
    fh.seek(10); fh.write(b"\x00")
path2 = hca.download(ADIPOSE, f, work)
check(hashlib.sha256(open(path2, "rb").read()).hexdigest() == FEATURES_SHA, "a corrupted cache is re-fetched")

# ---- stubs --------------------------------------------------------------
real_open, real_sleep = hca._open, hca._sleep
J = {"Content-Type": "application/json"}
calls, sleeps = [], []

def stub(answers):
    """answers: list of (expected URL prefix or None, (status, headers, body)) consumed in order."""
    it = iter(answers)
    calls.clear(); sleeps.clear()
    def fake(url, timeout=120, limit=None):
        calls.append(url)
        try:
            want, answer = next(it)
        except StopIteration:
            raise AssertionError(f"unexpected request {url}")
        if want is not None and not url.startswith(want):
            raise AssertionError(f"requested {url}, expected {want}")
        return answer
    hca._open = fake
    hca._sleep = sleeps.append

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
other = "12345678-1234-4234-8234-123456789012"

stub([(None, (200, {"Content-Type": "text/html"}, b"<html>maintenance</html>"))])
raises(hca.HCAError, lambda: hca.project(ADIPOSE), "an HTML page is a failure, not a project")
stub([(None, (200, {"Content-Type": "text/html"}, jb({"catalogs": {"dcp60": {"internal": False, "atlas": "hca"}}})))])
raises(hca.HCAError, hca.catalog, "a JSON body labelled text/html is refused")
stub([(None, (200, J, jb({"catalogs": {"dcp60": {"internal": True, "atlas": "hca"}}})))])
raises(hca.HCAError, hca.catalog, "an internal catalog under the pinned name is refused")
stub([(None, (200, J, jb({"catalogs": {"dcp61": {"internal": False, "atlas": "hca"}}, "default_catalog": "dcp61"})))])
raises(hca.HCAError, hca.catalog, "a retired pinned catalog stops everything")

stub([(None, (404, J, jb({"Code": "NotFoundError", "Message": f"No 'projects' entity with UUID '{other}' was found"})))])
raises(hca.HCAError, lambda: hca.project(ADIPOSE), "a 404 naming a different UUID is not NotFound")
stub([(None, (404, J, jb({"Code": "NotFoundError", "Message": f"No 'files' entity with UUID '{ADIPOSE}' was found"})))])
raises(hca.HCAError, lambda: hca.project(ADIPOSE), "a 404 naming a files entity is not a project NotFound")
stub([(None, (404, J, jb({"Code": "NotFoundError", "Message": f"No 'projects' entity with UUID '{ADIPOSE}' was found"})))])
raises(hca.NotFound, lambda: hca.project(ADIPOSE), "the documented 404 for this project is NotFound")

wrong = json.loads(json.dumps(proj)); wrong["entryId"] = other; wrong["projects"][0]["projectId"] = other
stub([(None, (200, J, jb(wrong)))])
raises(hca.HCAError, lambda: hca.project(ADIPOSE), "a different project in the answer is refused")
bad = json.loads(json.dumps(proj)); bad["projects"][0]["accessible"] = "true"
stub([(None, (200, J, jb(bad)))])
raises(hca.HCAError, lambda: hca.project(ADIPOSE), "accessible must be a real boolean")

def ppage(ids, total, nxt):
    return (None, (200, J, jb({"pagination": {"total": total, "next": nxt},
                         "hits": [{"entryId": i, "projects": [{"projectId": i, "projectTitle": "t",
                                   "projectShortname": "s", "accessible": True, "dataUseRestriction": "NRES"}]}
                                  for i in ids]})))
A, B, C = ADIPOSE, other, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
nxt = hca._q("/index/projects", size=hca.PAGE, filters="{}", search_after="x")
stub([ppage([A, B], 3, nxt), ppage([C], 4, None)])
raises(hca.HCAError, lambda: hca.projects(), "a total that changes mid-paging is refused")
stub([ppage([A, B], 3, nxt), ppage([B, C], 3, None)])
raises(hca.HCAError, lambda: hca.projects(), "a repeated project across pages is refused")
stub([ppage([A, B], 3, None)])
raises(hca.HCAError, lambda: hca.projects(), "stopping before the total is refused")
stub([ppage([A, B], 3, "https://evil.example/next")])
raises(hca.HCAError, lambda: hca.projects(), "a next link off the Azul host is refused")
stub([ppage([A, B], 3, nxt.replace("catalog=dcp60", "catalog=dcp61"))])
raises(hca.HCAError, lambda: hca.projects(), "a next link to another catalog is refused")
stub([ppage([A, B], 3, nxt.replace("filters=%7B%7D", "filters=%7B%22x%22%3A1%7D"))])
raises(hca.HCAError, lambda: hca.projects(), "a next link with different filters is refused")
stub([ppage([A, B], 3, nxt), ppage([C], 3, None)])
check(len(hca.projects()) == 3, "a well-formed two-page answer is collected in full")

frec = {"name": "x.tsv.gz", "format": "tsv.gz", "size": 3, "sha256": "0" * 64,
        "uuid": FEATURES, "version": "v1", "accessible": True}
def fpage(hits, total=None):
    return (None, (200, J, jb({"pagination": {"total": len(hits) if total is None else total, "next": None},
                         "hits": hits})))
def fhit(entry, rec, pid=ADIPOSE):
    return {"entryId": entry, "files": [rec], "projects": [{"projectId": [pid]}]}
stub([(None, (200, J, jb(proj))), fpage([fhit(FEATURES, frec, other)])])
raises(hca.HCAError, lambda: hca.files(ADIPOSE), "a file belonging to another project is refused")
stub([(None, (200, J, jb(proj))), fpage([fhit(FEATURES, dict(frec, name="sub/x.tsv.gz"))])])
raises(hca.HCAError, lambda: hca.files(ADIPOSE), "a file name with a path is refused")
stub([(None, (200, J, jb(proj))), fpage([fhit("e1", frec), fhit("e2", frec)])])
raises(hca.HCAError, lambda: hca.files(ADIPOSE), "the same (uuid, version) under two entries is refused")
stub([(None, (200, J, jb(proj))), fpage([], total=1)])
raises(hca.HCAError, lambda: hca.files(ADIPOSE), "an empty last page short of the total is refused")

payload = b"abc"
good = dict(frec, sha256=hashlib.sha256(payload).hexdigest())
fetch = hca._q(f"/fetch/repository/files/{FEATURES}", version="v1")
signed = "https://bucket.example/x"
d2 = tempfile.mkdtemp(dir=".")
proj_ok = (None, (200, J, jb(proj)))
def idx(rec, pid=ADIPOSE):
    """The index re-read download() makes for (uuid, version) under the project."""
    return fpage([fhit("e-" + rec["uuid"], rec, pid)])

stub([proj_ok, idx(good), (fetch, (200, J, jb({"Status": 302, "Location": signed}))), (signed, (200, {}, b"abd"))])
raises(hca.HCAError, lambda: hca.download(ADIPOSE, good, d2), "bytes that miss the sha256 are refused")
check(os.listdir(d2) == [], "a refused download leaves nothing behind")

stub([proj_ok, idx(good), (fetch, (200, J, jb({"Status": 302, "Location": "http://bucket.example/x"})))])
raises(hca.HCAError, lambda: hca.download(ADIPOSE, good, d2), "a non-https download location is refused")

man = json.loads(json.dumps(proj)); man["projects"][0].update(accessible=False, dataUseRestriction="GRU-NCU")
stub([(None, (200, J, jb(man)))])
raises(hca.ManagedAccess, lambda: hca.download(ADIPOSE, good, d2), "a managed-access project is never downloaded")
stub([(None, (200, J, jb(man)))])
raises(hca.ManagedAccess, lambda: hca.files(ADIPOSE), "listing a managed-access project raises, not []")
stub([proj_ok, fpage([])])
raises(hca.HCAError, lambda: hca.download(ADIPOSE, good, d2), "a file not indexed under the project is refused")
forged = dict(good, sha256=hashlib.sha256(b"abd").hexdigest())
stub([proj_ok, idx(good), (fetch, (200, J, jb({"Status": 302, "Location": signed}))), (signed, (200, {}, b"abd"))])
raises(hca.HCAError, lambda: hca.download(ADIPOSE, forged, d2), "the index's record, not the caller's, sets the sha256")
stub([proj_ok, fpage([fhit("e", good, other)])])
raises(hca.HCAError, lambda: hca.download(ADIPOSE, good, d2), "a file indexed under another project is refused")

staged = hca._q(f"/fetch/repository/files/{FEATURES}", version="v1", token="abc")
stub([proj_ok, idx(good),
      (fetch, (200, J, jb({"Status": 301, "Location": staged, "Retry-After": 7}))),
      (staged, (200, J, jb({"Status": 302, "Location": signed}))),
      (signed, (200, {}, payload))])
p3 = hca.download(ADIPOSE, good, d2)
check(open(p3, "rb").read() == payload and sleeps == [7] and calls[3] == staged,
      "a 301 'still staging' answer waits exactly its Retry-After, then follows its Location")

for bad_wait, why in ((None, "missing"), ("7", "non-integer"), (-1, "negative")):
    stub([proj_ok, idx(good), (fetch, (200, J, jb({"Status": 301, "Location": staged, "Retry-After": bad_wait})))])
    raises(hca.HCAError, lambda: hca.download(ADIPOSE, dict(good, version="v1"), tempfile.mkdtemp(dir=".")),
           f"a {why} staging Retry-After is refused")

for moved, why in ((staged.replace("catalog=dcp60", "catalog=dcp61"), "another catalog"),
                   (staged.replace("version=v1", "version=v2"), "another version"),
                   (staged.replace(FEATURES, other), "another file UUID")):
    stub([proj_ok, idx(good), (fetch, (200, J, jb({"Status": 301, "Location": moved, "Retry-After": 1})))])
    raises(hca.HCAError, lambda: hca.download(ADIPOSE, good, tempfile.mkdtemp(dir=".")),
           f"a staging Location pointing at {why} is refused")

d3 = tempfile.mkdtemp(dir=".")
stub([proj_ok, idx(good),
      (fetch, (200, J, jb({"Status": 302, "Location": signed}))),
      (signed, (403, {}, b"<Error><Code>AccessDenied</Code><Message>Request has expired</Message>"
                         b"<Code>RequestExpired</Code></Error>")),
      (fetch, (200, J, jb({"Status": 302, "Location": signed + "?fresh"}))),
      (signed + "?fresh", (200, {}, payload))])
p4 = hca.download(ADIPOSE, good, d3)
check(open(p4, "rb").read() == payload, "an expired signed URL is replaced by one fresh location")

twin = dict(good, uuid=other)
d4 = tempfile.mkdtemp(dir=".")
for rec in (good, twin):
    fx = hca._q(f"/fetch/repository/files/{rec['uuid']}", version="v1")
    stub([proj_ok, idx(rec), (fx, (200, J, jb({"Status": 302, "Location": signed}))), (signed, (200, {}, payload))])
    hca.download(ADIPOSE, rec, d4)
check(len([n for n in os.listdir(d4) if not n.endswith(".hca.json")]) == 2,
      "two files sharing a name are saved side by side, not over each other")

dq = tempfile.mkdtemp(dir=".")
qpath = os.path.join(dq, hca.local_name(good))
open(qpath, "wb").write(b"zzz")
open(qpath + ".hca.json", "w").write(json.dumps({"source": fetch, "sha256": good["sha256"], "size": 3}))
stub([proj_ok, idx(good), (fetch, (200, J, jb({"Status": 302, "Location": signed}))), (signed, (200, {}, b"abd"))])
raises(hca.HCAError, lambda: hca.download(ADIPOSE, good, dq), "a failed refresh of a corrupt cache raises")
check(not os.path.exists(qpath) and not os.path.exists(qpath + ".hca.json")
      and open(qpath + ".quarantined", "rb").read() == b"zzz",
      "the corrupt cached copy was moved aside and its sidecar removed")

big = dict(good, size=3)
stub([proj_ok, idx(good), (fetch, (200, J, jb({"Status": 302, "Location": signed}))), (signed, (200, {}, b"abcdef"))])
raises(hca.HCAError, lambda: hca.download(ADIPOSE, big, tempfile.mkdtemp(dir="."), max_bytes=4),
       "more bytes than max_bytes is refused")

hca._open, hca._sleep = real_open, real_sleep
class _Resp:
    status, headers = 200, {}
    def __init__(self, data=b"ok"): self.data = data
    def read(self, n=-1):
        if n is None or n < 0:
            raise AssertionError("unbounded read")
        out, self.data = self.data[:n], self.data[n:]
        return out
    def __enter__(self): return self
    def __exit__(self, *a): return False
_op = hca._opener.open
hca._opener.open = lambda req, timeout=120: _Resp(b"x" * 100)
st, _, body = hca._open("https://bucket.example/x", limit=10)
check(len(body) == 11, "a bounded read stops at max_bytes + 1")
raises(hca.HCAError, lambda: hca._open("http://bucket.example/x"), "a non-https URL is refused")
hca._opener.open = _op
raises(hca.HCAError, lambda: hca._HttpsOnly().redirect_request(None, None, 302, "", {}, "http://bucket.example/x"),
       "a redirect from https to http is refused")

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
ok   the index record is the pinned version, with the pinned sha256 and size
ok   the saved name carries the file's UUID and version
ok   downloaded bytes match the published sha256
ok   29,093 features, three columns each
ok   LEP and ADIPOQ map to their Ensembl gene ids
ok   a corrupted cache is re-fetched
... 44 stubbed guard checks ...
all checks passed (56)
```

## Sources

- HCA Data Portal and its Data Use Agreement: <https://data.humancellatlas.org>, <https://data.humancellatlas.org/about/data-use-agreement>
- Azul API (OpenAPI docs): <https://service.azul.data.humancellatlas.org>
- Regev A, et al. The Human Cell Atlas. eLife 2017 (PMID 29206104).
- Emont MP, et al. A single-cell atlas of human and mouse white adipose tissue. Nature 2022 (PMID 35296864), the project used in the examples.
- DUO consent codes (NRES, GRU, NCU): <https://github.com/EBISPOT/DUO>
