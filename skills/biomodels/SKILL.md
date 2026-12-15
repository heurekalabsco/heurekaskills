---
name: biomodels
description: Fetch curated mathematical models of biological systems from BioModels (EMBL-EBI, CC0) — model records with curation status and revision history, pinned SBML and other files verified by SHA-256, complete id-ordered searches with a curated filter, and the MIRIAM annotations (UniProt, ChEBI, GO, taxon) inside SBML — with identity and completeness checks on every reply
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, systems-biology, kinetic-models, sbml, ebi]
covers: [biomodels, biomodels database, sbml, systems biology markup language, kinetic model, ode model, mathematical model, computational model, curated model, biomd, model revision, miriam annotation, identifiers.org, bqbiol, bqmodel, logical model, constraint-based model, repressilator, combine archive, embl-ebi, cc0]
papers: [PMID:31701150, PMID:29106614, PMID:16381960]
access: [open]
datasets: ["https://www.biomodels.org/BIOMD0000000012.3?format=json", "https://www.biomodels.org/BIOMD0000000012?format=json", "https://www.biomodels.org/MODEL1505130001.1?format=json", "https://www.biomodels.org/model/files/BIOMD0000000012.3?format=json", "https://www.biomodels.org/model/download/BIOMD0000000012.3?filename=BIOMD0000000012_url.xml", "https://www.biomodels.org/search?query=repressilator&format=json&numResults=100&offset=0&sort=id-asc"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: BioModels at www.biomodels.org (3,221 models on 2026-12-15; BIOMD0000000012 revision 3) / Python 3.14.6 standard library / macOS
  executed: 5
  unverified: 0
---

# BioModels — curated mathematical models of biological systems

BioModels (EMBL-EBI) is the public repository for published computational models of biological
systems: kinetic ODE models, logical and constraint-based models, and others, mostly in SBML.
The whole dataset, models and annotations, is dedicated to the public domain under **CC0**, so
you may use, modify and redistribute models commercially or not. There is no account or key.

What it adds next to the registry's neighbours:

- [`cobrapy`](../cobrapy/SKILL.md), [`human-gem`](../human-gem/SKILL.md) and
  [`vmh`](../vmh/SKILL.md) cover constraint-based **metabolic** reconstructions. BioModels is
  where published **kinetic** and signalling models live, each tied to its paper and, for the
  curated ones, checked to reproduce a figure from it.
- Model annotations point into [`uniprot`](../uniprot/SKILL.md),
  [`chebi-rhea`](../chebi-rhea/SKILL.md) and GO through identifiers.org URIs, which this skill
  extracts so you can join on them.

This skill retrieves and verifies models. It does not simulate them; see
[Simulating a model](#simulating-a-model).

## Terms of use

Checked at source on 2026-12-15 (<https://www.biomodels.org/termsofuse>): "all copyright and
related or neighbouring rights to the entire dataset distributed by BioModels Database have been
dedicated to the public domain worldwide … provided under the terms of the Creative Commons CC0
Public Domain Dedication license. This means you are entitled to use the encoded models in
absolutely any manner you deem suitable, verbatim, or with modification, alone or embedded in a
larger context, redistribute them (commercially or not)". Curated models repeat this in their own
notes (`dc:license`). CC0 asks for nothing, but cite the model's paper and BioModels
(Malik-Sheriff et al. 2020) when you use one.

## The data model

- **Two id families, two levels of trust.** `BIOMD##########` ids are **curated**: a BioModels
  curator checked that the model reproduces a result in its paper and annotated it
  (`curationStatus: "CURATED"`). `MODEL##########` ids are **submissions**, and a submission that is
  never curated stays `NON_CURATED`. Report the status with every model you use. On 2026-12-15 the
  search facets counted 1,096 "Manually curated" and 1,717 "Non-curated" of 3,221 models; the
  other 408 carry neither facet value, so don't derive a total from the two counts.
- **A curated model keeps its submission id.** `MODEL6615351360` and `BIOMD0000000012` return the
  same record. The helper reports the curated id when one exists.
- **Revisions are separate files.** Each model has a numbered revision history, and every
  revision has its own file list, with sizes and SHA-256s. Revision 2 and revision 3 of
  BIOMD0000000012 are different SBML files. **Pin the revision you cite** (`BIOMD0000000012.3`).
  The unpinned id returns the latest revision; the JSON record does not say which revision it
  describes, so the helper takes the highest number in the history.
- **`.0` is not "no revision".** `BIOMD0000000012.0` silently returns the latest revision, so the
  helper refuses revision numbers below 1.
- **Formats vary.** Most models are SBML, at different levels and versions (`L2V3`, `L3V2`…), but
  some are MATLAB, Python, COMBINE archives or others (the `format` field says which). Only SBML
  carries the MIRIAM annotations this skill reads.
- **Annotations.** SBML elements carry RDF annotations with BioModels qualifiers (`bqbiol:is`,
  `bqbiol:isVersionOf`, `bqbiol:hasTaxon`, `bqmodel:isDescribedBy` …) pointing at identifiers.org
  URIs. Two URI forms are in use, `http://identifiers.org/uniprot/P03023` and
  `http://identifiers.org/GO:0006402`, so match the whole URI or parse both forms; don't split on
  a fixed position.
- **The host moved.** `www.ebi.ac.uk/biomodels/…` now redirects to `biomodels.org`; the helper
  calls `https://www.biomodels.org` directly.

## Setup

Standard library only (Python 3.9+). This writes `biomodels.py` into the current directory; the
blocks below import it, so run them from the same directory (`python3 - <<'EOF' … EOF`).

```bash
cat > biomodels.py <<'HELPER_EOF'
"""BioModels helper: model records, pinned files, verified downloads, search, SBML annotations.

Standard library only. Every reply is checked for shape and identity; a failure is never
reported as "not found" or "no results".
"""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

BASE = "https://www.biomodels.org"
UA = "heurekaskills-biomodels/1.0 (+https://heurekaskills.com)"
ID_RE = re.compile(r"(?:BIOMD|MODEL)[0-9]{10}")
SHA_RE = re.compile(r"[0-9a-f]{64}")
PAGE = 100                       # the search API's largest page; it silently caps larger requests
RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
QUAL = {"http://biomodels.net/biology-qualifiers/": "bqbiol",
        "http://biomodels.net/model-qualifiers/": "bqmodel"}


class BioModelsError(Exception):
    """Anything that is not a clean, checked answer."""


class NotFound(BioModelsError):
    """BioModels' own 404 naming exactly the requested resource."""


def _check_id(model_id):
    if not isinstance(model_id, str) or not ID_RE.fullmatch(model_id):
        raise ValueError(f"not a BioModels id (BIOMD or MODEL + 10 digits): {model_id!r}")


def _check_rev(revision):
    # BioModels answers BIOMD….0 with the latest revision, so 0 must never reach it
    if type(revision) is not int or revision < 1:
        raise ValueError(f"revision must be an int >= 1, got {revision!r}")


def _fetch(path, params=None, max_bytes=20_000_000, tries=4):
    """GET BASE/path. Returns (status, content_type, body). Bounded; retries 5xx and network errors."""
    url = f"{BASE}/{path}" + ("?" + urllib.parse.urlencode(params) if params else "")
    last = None
    for attempt in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            try:
                resp = urllib.request.urlopen(req, timeout=60)
            except urllib.error.HTTPError as e:
                resp = e
            with resp:
                status, ctype = resp.status, resp.headers.get("Content-Type", "")
                clen = resp.headers.get("Content-Length")
                if clen is not None and (not clen.isdigit() or int(clen) > max_bytes):
                    raise BioModelsError(f"{url}: Content-Length {clen!r} over the {max_bytes}-byte limit")
                body = resp.read(max_bytes + 1)
            if len(body) > max_bytes:
                raise BioModelsError(f"{url}: body over the {max_bytes}-byte limit")
            if clen is not None and len(body) != int(clen):
                raise BioModelsError(f"{url}: short body ({len(body)} of {clen} bytes)")
            if status >= 500:
                raise BioModelsError(f"{url}: HTTP {status}")
            return status, ctype, body
        except (BioModelsError, http.client.HTTPException, OSError) as e:
            last = e
            if isinstance(e, BioModelsError) and "limit" in str(e):
                raise
            time.sleep(2 * (attempt + 1))
    raise BioModelsError(f"{url}: failed after {tries} tries: {last}")


def _json(status, ctype, body, url):
    if not ctype.lower().startswith("application/json"):
        raise BioModelsError(f"{url}: HTTP {status}, expected JSON, got {ctype!r}")
    try:
        data = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as e:
        raise BioModelsError(f"{url}: unreadable JSON: {e}") from None
    if not isinstance(data, dict):
        raise BioModelsError(f"{url}: expected a JSON object")
    return data


def _not_found(data, resource):
    """True only for BioModels' two documented 404 bodies naming exactly this resource."""
    if data == {"resource": resource, "code": 404, "message": "Not Found"}:
        return True
    return data == {"errorType": "Resource not found",
                    "errorMessage": f"Sorry, the requested resource <strong>[{resource}]</strong> is not available."}


def _get_json(path, params=None):
    status, ctype, body = _fetch(path, params)
    data = _json(status, ctype, body, path)
    if status == 404:
        if _not_found(data, "/" + path):
            raise NotFound(f"BioModels has no {path}")
        raise BioModelsError(f"{path}: HTTP 404 with an unexpected body: {data}")
    if status != 200:
        raise BioModelsError(f"{path}: HTTP {status}: {data}")
    for k in ("errorMessage", "errorType", "error"):
        if k in data:
            raise BioModelsError(f"{path}: error inside an HTTP 200 reply: {data}")
    return data


def _files(data, where):
    out = {}
    for group in ("main", "additional"):
        rows = data.get(group)
        if not isinstance(rows, list) or (group == "main" and not rows):
            raise BioModelsError(f"{where}: '{group}' file list missing or empty")
        for f in rows:
            name, size, sha = f.get("name"), f.get("fileSize"), f.get("sha256sum")
            if not (isinstance(name, str) and name and "/" not in name and isinstance(size, str)
                    and size.isdigit() and isinstance(sha, str) and SHA_RE.fullmatch(sha)):
                raise BioModelsError(f"{where}: malformed file entry {f}")
            if name in out:
                raise BioModelsError(f"{where}: file {name!r} listed twice")
            out[name] = {"name": name, "group": group, "size": int(size), "sha256": sha,
                         "mime": f.get("mimeType"), "description": f.get("description")}
    return out


def model(model_id, revision=None):
    """One model's record. With no revision, the latest one, which is named in the result."""
    _check_id(model_id)
    if revision is not None:
        _check_rev(revision)
    path = model_id if revision is None else f"{model_id}.{revision}"
    d = _get_json(path, {"format": "json"})
    if model_id not in (d.get("publicationId"), d.get("submissionId")):
        raise BioModelsError(f"{path}: reply describes {d.get('publicationId')}/{d.get('submissionId')}")
    status = d.get("curationStatus")
    revs = (d.get("history") or {}).get("revisions")
    if not isinstance(status, str) or not status or not isinstance(d.get("name"), str):
        raise BioModelsError(f"{path}: missing name or curationStatus")
    if not isinstance(revs, list) or not revs or any(type(r.get("version")) is not int for r in revs):
        raise BioModelsError(f"{path}: malformed revision history")
    versions = sorted(r["version"] for r in revs)
    if len(set(versions)) != len(versions):
        raise BioModelsError(f"{path}: repeated revision numbers {versions}")
    if revision is not None and revision not in versions:
        raise BioModelsError(f"{path}: revision {revision} not in history {versions}")
    fmt, pub, approach = d.get("format") or {}, d.get("publication") or {}, d.get("modellingApproach") or {}
    return {
        "id": d.get("publicationId") or d["submissionId"],
        "submission_id": d["submissionId"],
        "curated": status == "CURATED",
        "curation_status": status,
        "revision": revision if revision is not None else versions[-1],
        "revisions": versions,
        "name": d["name"],
        "format": f"{fmt.get('name')} {fmt.get('version')}".strip(),
        "approach": approach.get("name"),
        "publication": {"type": pub.get("type"), "accession": pub.get("accession"), "title": pub.get("title")},
    }


def files(model_id, revision):
    """The files of one pinned revision, with BioModels' own sizes and SHA-256s."""
    _check_id(model_id)
    _check_rev(revision)
    return _files(_get_json(f"model/files/{model_id}.{revision}", {"format": "json"}),
                  f"{model_id}.{revision}")


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def download(model_id, revision, filename, dest="."):
    """Fetch one file of a pinned revision, verified against the listed size and SHA-256.

    Written to a temp file, checked, then renamed into place beside a .meta.json sidecar.
    A cached copy is reused only if its bytes still match the listing.
    """
    entry = files(model_id, revision).get(filename)
    if entry is None:
        raise NotFound(f"{model_id}.{revision} lists no file {filename!r}")
    os.makedirs(dest, exist_ok=True)
    out = os.path.join(dest, f"{model_id}.{revision}__{filename}")
    url = f"{BASE}/model/download/{model_id}.{revision}?" + urllib.parse.urlencode({"filename": filename})
    meta = {"url": url, "model": model_id, "revision": revision, "file": filename,
            "size": entry["size"], "sha256": entry["sha256"]}
    if os.path.exists(out) and os.path.getsize(out) == entry["size"] and _sha256(out) == entry["sha256"]:
        _write_meta(out, meta)
        return out
    status, ctype, body = _fetch(f"model/download/{model_id}.{revision}", {"filename": filename},
                                 max_bytes=entry["size"])
    if status != 200:
        raise BioModelsError(f"{url}: HTTP {status}")
    if len(body) != entry["size"] or hashlib.sha256(body).hexdigest() != entry["sha256"]:
        raise BioModelsError(f"{url}: bytes do not match the listed size and SHA-256")
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(body)
        os.replace(tmp, out)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    _write_meta(out, meta)
    return out


def _write_meta(out, meta):
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(out) or ".", prefix=".meta-")
    try:
        with os.fdopen(fd, "w") as fh:
            json.dump(meta, fh, indent=1)
        os.replace(tmp, out + ".meta.json")
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


CURATION = {True: 'curationstatus:"Manually curated"', False: 'curationstatus:"Non-curated"'}


def search(query, curated=None, limit=2000):
    """Every match for a query, sorted by id. Raises rather than return a partial list."""
    if curated is not None:
        query = f"({query}) AND {CURATION[curated]}"
    seen, total, offset = {}, None, 0
    while True:
        d = _get_json("search", {"query": query, "format": "json", "numResults": PAGE,
                                  "offset": offset, "sort": "id-asc"})
        n, rows, qp = d.get("matches"), d.get("models"), d.get("queryParameters") or {}
        if type(n) is not int or n < 0 or not isinstance(rows, list):
            raise BioModelsError(f"search {query!r}: malformed reply at offset {offset}")
        if qp.get("offset") != offset or qp.get("numResults") != PAGE or qp.get("sortBy") != "id":
            raise BioModelsError(f"search {query!r}: server changed the paging to {qp}")
        if total is None:
            total = n
            if total > limit:
                raise BioModelsError(f"search {query!r}: {total} matches, over limit={limit}")
        elif n != total:
            raise BioModelsError(f"search {query!r}: total changed from {total} to {n} mid-run")
        expected = min(PAGE, total - offset)
        if len(rows) != expected:
            raise BioModelsError(f"search {query!r}: page at {offset} has {len(rows)} rows, expected {expected}")
        for r in rows:
            mid = r.get("id") if isinstance(r, dict) else None
            if not isinstance(mid, str) or not ID_RE.fullmatch(mid):
                raise BioModelsError(f"search {query!r}: row without a valid id: {r}")
            if mid in seen:
                raise BioModelsError(f"search {query!r}: {mid} returned twice")
            seen[mid] = {"id": mid, "name": r.get("name"), "format": r.get("format")}
        offset += len(rows)
        if offset >= total:
            return list(seen.values())


def annotations(sbml_path):
    """(element, sbml id, qualifier, URI) for every MIRIAM annotation in an SBML file."""
    root = ET.parse(sbml_path).getroot()
    if not root.tag.startswith("{") or root.tag.split("}")[1] != "sbml":
        raise BioModelsError(f"{sbml_path}: root element is {root.tag!r}, not SBML")
    ns = root.tag[1:].split("}")[0]
    if not ns.startswith("http://www.sbml.org/sbml/level"):
        raise BioModelsError(f"{sbml_path}: unknown SBML namespace {ns}")
    rows = []
    for el in root.iter():
        ann = el.find(f"{{{ns}}}annotation")
        if ann is None:
            continue
        meta = el.get("metaid")
        for desc in ann.iter(f"{{{RDF}}}Description"):
            about = desc.get(f"{{{RDF}}}about")
            if meta is None or about != "#" + meta:
                raise BioModelsError(f"{sbml_path}: annotation about={about!r} on an element with metaid={meta!r}")
            for q in desc:
                qns, local = q.tag[1:].split("}") if q.tag.startswith("{") else ("", q.tag)
                if qns not in QUAL:
                    continue                      # dc/dcterms/vCard history, not MIRIAM
                for li in q.iter(f"{{{RDF}}}li"):
                    uri = li.get(f"{{{RDF}}}resource")
                    if uri:
                        rows.append((el.tag.split("}")[1], el.get("id"), f"{QUAL[qns]}:{local}", uri))
    return rows
HELPER_EOF
python3 -c "import biomodels; print('biomodels.py ready')"
```

What the helper guarantees:

- **Failures never read as answers.** `NotFound` is raised only for BioModels' own 404 body naming
  exactly the requested resource. An HTML page, a 404 naming something else, an `errorMessage`
  inside a 200, a short body or a malformed record raises `BioModelsError`.
- **Identity.** A model record must name the requested id as its curated or submission id, have a
  curation status and an integer revision history, and contain a pinned revision you ask for.
- **Complete searches.** `search()` pages by id at 100 per page (the API silently caps larger
  pages), requires the server to echo that paging, requires the same total on every page and
  exactly the expected rows per page, and refuses a repeated or malformed id. It returns every
  match or raises; it never returns part of a result.
- **Verified files.** `download()` checks the bytes against the revision's listed size and SHA-256
  before renaming them into place, beside a `.meta.json` sidecar. A cached copy is reused only if
  its SHA-256 still matches.

## Look up a model

```python
import biomodels as bm

m = bm.model("BIOMD0000000012")          # latest revision; the result names it
print(m["id"], "revision", m["revision"], "of", m["revisions"], "|", m["curation_status"], "|", m["format"])
print(m["name"], "|", m["approach"], "| PubMed", m["publication"]["accession"])

# the submission id is an alias for the same model
print(bm.model("MODEL6615351360", m["revision"])["id"])

# a non-curated submission: same API, a different level of trust
n = bm.model("MODEL1505130001")
print(n["id"], n["curation_status"], n["format"])
```

```text
BIOMD0000000012 revision 3 of [1, 2, 3] | CURATED | SBML L2V3
Elowitz2000 - Repressilator | ordinary differential equation model | PubMed 10659856
BIOMD0000000012
MODEL1505130001 NON_CURATED MATLAB (Octave) *
```

## Search

```python
import biomodels as bm

all_hits = bm.search("glycolysis")
curated = bm.search("glycolysis", curated=True)
print(len(all_hits), "models mention glycolysis;", len(curated), "of them are curated")
for h in curated[:3]:
    print(h["id"], h["format"], h["name"])
```

```text
108 models mention glycolysis; 51 of them are curated
BIOMD0000000042 SBML Nielsen1998_Glycolysis
BIOMD0000000051 SBML Chassagnole2002_Carbon_Metabolism
BIOMD0000000054 SBML Ataullahkhanov1996_Adenylate
```

Counts as of 2026-12-15. The query syntax is the EBI Search syntax (`AND`, quoted phrases, field
filters such as `curationstatus:"Manually curated"`). `search()` raises if a query matches more
than `limit` models (default 2,000) rather than page through the whole repository; raise the
limit if you mean to.

## Get the files

```python
import biomodels as bm

rev = 3                                   # pin the revision you cite
listing = bm.files("BIOMD0000000012", rev)
for name, f in listing.items():
    if f["group"] == "main":
        print(name, f["size"], "bytes, sha256", f["sha256"][:16] + "…")

path = bm.download("BIOMD0000000012", rev, "BIOMD0000000012_url.xml", dest="models")
rows = bm.annotations(path)
print(path, "->", len(rows), "annotations")
for el, sid, qual, uri in rows:
    if el == "species" and qual == "bqbiol:is":
        print(sid, qual, uri)
```

```text
BIOMD0000000012_url.xml 43901 bytes, sha256 d535c84bc5fe68b0…
models/BIOMD0000000012.3__BIOMD0000000012_url.xml -> 31 annotations
PX bqbiol:is http://identifiers.org/uniprot/P03023
PY bqbiol:is http://identifiers.org/uniprot/P04483
PZ bqbiol:is http://identifiers.org/uniprot/P03034
```

Each revision lists a **main** file (the model itself) and **additional** files. For BIOMD0000000012
revision 3 these are BioModels' automatic conversions (BioPAX, MATLAB and Octave, XPP, VCML, a
SED-ML template and reaction graphs), which are generated rather than curated, so cite the main
file; plus `curation_image.png` and `curation_notes.txt`, the figure the curator reproduced and how. `annotations()` returns
`(element, sbml id, qualifier, URI)` for every `bqbiol`/`bqmodel` annotation and refuses an
annotation whose `rdf:about` doesn't match its element's `metaid`.

## Simulating a model

This skill stops at a verified SBML file. To simulate one, load it into an SBML simulator such as
libRoadRunner/Tellurium or COPASI, and pin that library's version in what you report: results
depend on the solver and its tolerances. Curated models state, in their notes, which published
figure they reproduce, which is the check to repeat.

## Joining to other skills

- **Proteins and compounds:** filter `annotations()` to `bqbiol:is` or `bqbiol:isVersionOf` and
  match the identifiers.org URI to an accession for [`uniprot`](../uniprot/SKILL.md)
  (`…/uniprot/P03023`) or [`chebi-rhea`](../chebi-rhea/SKILL.md) (`…/chebi/CHEBI:33699`). Keep the
  qualifier: `isVersionOf` means "a kind of", not "is".
- **Papers:** `model()["publication"]` gives the PubMed id or DOI of the model's source paper.
- **Metabolic reconstructions:** for genome-scale constraint-based models use
  [`cobrapy`](../cobrapy/SKILL.md); BioModels also holds some, as non-curated submissions.

## Try it

Runs in about 10 seconds: 17 checks against the live API on pinned revisions, then 24 failure
cases with stubbed replies or local files, none of which may read as "not found" or "no results".
It writes everything it needs into a fresh directory.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > biomodels.py <<'HELPER_EOF'
"""BioModels helper: model records, pinned files, verified downloads, search, SBML annotations.

Standard library only. Every reply is checked for shape and identity; a failure is never
reported as "not found" or "no results".
"""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

BASE = "https://www.biomodels.org"
UA = "heurekaskills-biomodels/1.0 (+https://heurekaskills.com)"
ID_RE = re.compile(r"(?:BIOMD|MODEL)[0-9]{10}")
SHA_RE = re.compile(r"[0-9a-f]{64}")
PAGE = 100                       # the search API's largest page; it silently caps larger requests
RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
QUAL = {"http://biomodels.net/biology-qualifiers/": "bqbiol",
        "http://biomodels.net/model-qualifiers/": "bqmodel"}


class BioModelsError(Exception):
    """Anything that is not a clean, checked answer."""


class NotFound(BioModelsError):
    """BioModels' own 404 naming exactly the requested resource."""


def _check_id(model_id):
    if not isinstance(model_id, str) or not ID_RE.fullmatch(model_id):
        raise ValueError(f"not a BioModels id (BIOMD or MODEL + 10 digits): {model_id!r}")


def _check_rev(revision):
    # BioModels answers BIOMD….0 with the latest revision, so 0 must never reach it
    if type(revision) is not int or revision < 1:
        raise ValueError(f"revision must be an int >= 1, got {revision!r}")


def _fetch(path, params=None, max_bytes=20_000_000, tries=4):
    """GET BASE/path. Returns (status, content_type, body). Bounded; retries 5xx and network errors."""
    url = f"{BASE}/{path}" + ("?" + urllib.parse.urlencode(params) if params else "")
    last = None
    for attempt in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            try:
                resp = urllib.request.urlopen(req, timeout=60)
            except urllib.error.HTTPError as e:
                resp = e
            with resp:
                status, ctype = resp.status, resp.headers.get("Content-Type", "")
                clen = resp.headers.get("Content-Length")
                if clen is not None and (not clen.isdigit() or int(clen) > max_bytes):
                    raise BioModelsError(f"{url}: Content-Length {clen!r} over the {max_bytes}-byte limit")
                body = resp.read(max_bytes + 1)
            if len(body) > max_bytes:
                raise BioModelsError(f"{url}: body over the {max_bytes}-byte limit")
            if clen is not None and len(body) != int(clen):
                raise BioModelsError(f"{url}: short body ({len(body)} of {clen} bytes)")
            if status >= 500:
                raise BioModelsError(f"{url}: HTTP {status}")
            return status, ctype, body
        except (BioModelsError, http.client.HTTPException, OSError) as e:
            last = e
            if isinstance(e, BioModelsError) and "limit" in str(e):
                raise
            time.sleep(2 * (attempt + 1))
    raise BioModelsError(f"{url}: failed after {tries} tries: {last}")


def _json(status, ctype, body, url):
    if not ctype.lower().startswith("application/json"):
        raise BioModelsError(f"{url}: HTTP {status}, expected JSON, got {ctype!r}")
    try:
        data = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError) as e:
        raise BioModelsError(f"{url}: unreadable JSON: {e}") from None
    if not isinstance(data, dict):
        raise BioModelsError(f"{url}: expected a JSON object")
    return data


def _not_found(data, resource):
    """True only for BioModels' two documented 404 bodies naming exactly this resource."""
    if data == {"resource": resource, "code": 404, "message": "Not Found"}:
        return True
    return data == {"errorType": "Resource not found",
                    "errorMessage": f"Sorry, the requested resource <strong>[{resource}]</strong> is not available."}


def _get_json(path, params=None):
    status, ctype, body = _fetch(path, params)
    data = _json(status, ctype, body, path)
    if status == 404:
        if _not_found(data, "/" + path):
            raise NotFound(f"BioModels has no {path}")
        raise BioModelsError(f"{path}: HTTP 404 with an unexpected body: {data}")
    if status != 200:
        raise BioModelsError(f"{path}: HTTP {status}: {data}")
    for k in ("errorMessage", "errorType", "error"):
        if k in data:
            raise BioModelsError(f"{path}: error inside an HTTP 200 reply: {data}")
    return data


def _files(data, where):
    out = {}
    for group in ("main", "additional"):
        rows = data.get(group)
        if not isinstance(rows, list) or (group == "main" and not rows):
            raise BioModelsError(f"{where}: '{group}' file list missing or empty")
        for f in rows:
            name, size, sha = f.get("name"), f.get("fileSize"), f.get("sha256sum")
            if not (isinstance(name, str) and name and "/" not in name and isinstance(size, str)
                    and size.isdigit() and isinstance(sha, str) and SHA_RE.fullmatch(sha)):
                raise BioModelsError(f"{where}: malformed file entry {f}")
            if name in out:
                raise BioModelsError(f"{where}: file {name!r} listed twice")
            out[name] = {"name": name, "group": group, "size": int(size), "sha256": sha,
                         "mime": f.get("mimeType"), "description": f.get("description")}
    return out


def model(model_id, revision=None):
    """One model's record. With no revision, the latest one, which is named in the result."""
    _check_id(model_id)
    if revision is not None:
        _check_rev(revision)
    path = model_id if revision is None else f"{model_id}.{revision}"
    d = _get_json(path, {"format": "json"})
    if model_id not in (d.get("publicationId"), d.get("submissionId")):
        raise BioModelsError(f"{path}: reply describes {d.get('publicationId')}/{d.get('submissionId')}")
    status = d.get("curationStatus")
    revs = (d.get("history") or {}).get("revisions")
    if not isinstance(status, str) or not status or not isinstance(d.get("name"), str):
        raise BioModelsError(f"{path}: missing name or curationStatus")
    if not isinstance(revs, list) or not revs or any(type(r.get("version")) is not int for r in revs):
        raise BioModelsError(f"{path}: malformed revision history")
    versions = sorted(r["version"] for r in revs)
    if len(set(versions)) != len(versions):
        raise BioModelsError(f"{path}: repeated revision numbers {versions}")
    if revision is not None and revision not in versions:
        raise BioModelsError(f"{path}: revision {revision} not in history {versions}")
    fmt, pub, approach = d.get("format") or {}, d.get("publication") or {}, d.get("modellingApproach") or {}
    return {
        "id": d.get("publicationId") or d["submissionId"],
        "submission_id": d["submissionId"],
        "curated": status == "CURATED",
        "curation_status": status,
        "revision": revision if revision is not None else versions[-1],
        "revisions": versions,
        "name": d["name"],
        "format": f"{fmt.get('name')} {fmt.get('version')}".strip(),
        "approach": approach.get("name"),
        "publication": {"type": pub.get("type"), "accession": pub.get("accession"), "title": pub.get("title")},
    }


def files(model_id, revision):
    """The files of one pinned revision, with BioModels' own sizes and SHA-256s."""
    _check_id(model_id)
    _check_rev(revision)
    return _files(_get_json(f"model/files/{model_id}.{revision}", {"format": "json"}),
                  f"{model_id}.{revision}")


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def download(model_id, revision, filename, dest="."):
    """Fetch one file of a pinned revision, verified against the listed size and SHA-256.

    Written to a temp file, checked, then renamed into place beside a .meta.json sidecar.
    A cached copy is reused only if its bytes still match the listing.
    """
    entry = files(model_id, revision).get(filename)
    if entry is None:
        raise NotFound(f"{model_id}.{revision} lists no file {filename!r}")
    os.makedirs(dest, exist_ok=True)
    out = os.path.join(dest, f"{model_id}.{revision}__{filename}")
    url = f"{BASE}/model/download/{model_id}.{revision}?" + urllib.parse.urlencode({"filename": filename})
    meta = {"url": url, "model": model_id, "revision": revision, "file": filename,
            "size": entry["size"], "sha256": entry["sha256"]}
    if os.path.exists(out) and os.path.getsize(out) == entry["size"] and _sha256(out) == entry["sha256"]:
        _write_meta(out, meta)
        return out
    status, ctype, body = _fetch(f"model/download/{model_id}.{revision}", {"filename": filename},
                                 max_bytes=entry["size"])
    if status != 200:
        raise BioModelsError(f"{url}: HTTP {status}")
    if len(body) != entry["size"] or hashlib.sha256(body).hexdigest() != entry["sha256"]:
        raise BioModelsError(f"{url}: bytes do not match the listed size and SHA-256")
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(body)
        os.replace(tmp, out)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    _write_meta(out, meta)
    return out


def _write_meta(out, meta):
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(out) or ".", prefix=".meta-")
    try:
        with os.fdopen(fd, "w") as fh:
            json.dump(meta, fh, indent=1)
        os.replace(tmp, out + ".meta.json")
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


CURATION = {True: 'curationstatus:"Manually curated"', False: 'curationstatus:"Non-curated"'}


def search(query, curated=None, limit=2000):
    """Every match for a query, sorted by id. Raises rather than return a partial list."""
    if curated is not None:
        query = f"({query}) AND {CURATION[curated]}"
    seen, total, offset = {}, None, 0
    while True:
        d = _get_json("search", {"query": query, "format": "json", "numResults": PAGE,
                                  "offset": offset, "sort": "id-asc"})
        n, rows, qp = d.get("matches"), d.get("models"), d.get("queryParameters") or {}
        if type(n) is not int or n < 0 or not isinstance(rows, list):
            raise BioModelsError(f"search {query!r}: malformed reply at offset {offset}")
        if qp.get("offset") != offset or qp.get("numResults") != PAGE or qp.get("sortBy") != "id":
            raise BioModelsError(f"search {query!r}: server changed the paging to {qp}")
        if total is None:
            total = n
            if total > limit:
                raise BioModelsError(f"search {query!r}: {total} matches, over limit={limit}")
        elif n != total:
            raise BioModelsError(f"search {query!r}: total changed from {total} to {n} mid-run")
        expected = min(PAGE, total - offset)
        if len(rows) != expected:
            raise BioModelsError(f"search {query!r}: page at {offset} has {len(rows)} rows, expected {expected}")
        for r in rows:
            mid = r.get("id") if isinstance(r, dict) else None
            if not isinstance(mid, str) or not ID_RE.fullmatch(mid):
                raise BioModelsError(f"search {query!r}: row without a valid id: {r}")
            if mid in seen:
                raise BioModelsError(f"search {query!r}: {mid} returned twice")
            seen[mid] = {"id": mid, "name": r.get("name"), "format": r.get("format")}
        offset += len(rows)
        if offset >= total:
            return list(seen.values())


def annotations(sbml_path):
    """(element, sbml id, qualifier, URI) for every MIRIAM annotation in an SBML file."""
    root = ET.parse(sbml_path).getroot()
    if not root.tag.startswith("{") or root.tag.split("}")[1] != "sbml":
        raise BioModelsError(f"{sbml_path}: root element is {root.tag!r}, not SBML")
    ns = root.tag[1:].split("}")[0]
    if not ns.startswith("http://www.sbml.org/sbml/level"):
        raise BioModelsError(f"{sbml_path}: unknown SBML namespace {ns}")
    rows = []
    for el in root.iter():
        ann = el.find(f"{{{ns}}}annotation")
        if ann is None:
            continue
        meta = el.get("metaid")
        for desc in ann.iter(f"{{{RDF}}}Description"):
            about = desc.get(f"{{{RDF}}}about")
            if meta is None or about != "#" + meta:
                raise BioModelsError(f"{sbml_path}: annotation about={about!r} on an element with metaid={meta!r}")
            for q in desc:
                qns, local = q.tag[1:].split("}") if q.tag.startswith("{") else ("", q.tag)
                if qns not in QUAL:
                    continue                      # dc/dcterms/vCard history, not MIRIAM
                for li in q.iter(f"{{{RDF}}}li"):
                    uri = li.get(f"{{{RDF}}}resource")
                    if uri:
                        rows.append((el.tag.split("}")[1], el.get("id"), f"{QUAL[qns]}:{local}", uri))
    return rows
HELPER_EOF
cat > try_it.py <<'TRY_EOF'
import hashlib, json, os, sys
sys.path.insert(0, os.getcwd())
import biomodels as bm

ok = lambda msg: print("ok  ", msg)
def fails(fn, exc, msg, not_exc=None):
    try:
        fn()
    except exc as e:
        if not_exc is not None and isinstance(e, not_exc):
            raise SystemExit(f"FAIL {msg}: raised {type(e).__name__}, which must not happen here")
        ok(msg); return
    raise SystemExit(f"FAIL {msg}: no {exc.__name__} raised")
def check(cond, msg):
    if not cond:
        raise SystemExit(f"FAIL {msg}")
    ok(msg)

# ---- live, against pinned revisions -------------------------------------------------
m = bm.model("BIOMD0000000012", 3)
check((m["id"], m["submission_id"], m["curated"], m["curation_status"]) ==
      ("BIOMD0000000012", "MODEL6615351360", True, "CURATED"), "BIOMD0000000012.3 is curated, submitted as MODEL6615351360")
check(m["revisions"][:3] == [1, 2, 3] and m["format"] == "SBML L2V3"
      and m["publication"]["accession"] == "10659856", "revision history, SBML L2V3, PubMed 10659856")
check(bm.model("MODEL6615351360", 3)["id"] == "BIOMD0000000012", "the submission id resolves to the same curated model")
n = bm.model("MODEL1505130001", 1)
check((n["curated"], n["curation_status"]) == (False, "NON_CURATED"), "MODEL1505130001 is non-curated")
fails(lambda: bm.model("BIOMD9999999999"), bm.NotFound, "an unknown id is NotFound")
fails(lambda: bm.model("BIOMD0000000012", 9), bm.NotFound, "an absent revision is NotFound")
fails(lambda: bm.model("BIOMD0000000012", 0), ValueError, "revision 0 is refused (BioModels would serve the latest)")
fails(lambda: bm.model("biomd0000000012"), ValueError, "a lowercase id is refused")

f2, f3 = bm.files("BIOMD0000000012", 2), bm.files("BIOMD0000000012", 3)
main = "BIOMD0000000012_url.xml"
check(f3[main]["sha256"] == "d535c84bc5fe68b01728cac5c53f8fed971176e3f0f2367a9ba1e9c043b11a2d"
      and f3[main]["size"] == 43901, "revision 3's SBML is pinned by size and SHA-256")
check(f2[main]["sha256"] == "2e45bb0f466df148523c5e9de40fa48fe304981f56cf366e337126c0165225e0",
      "revision 2's SBML differs: revisions are separate files")
p = bm.download("BIOMD0000000012", 3, main, "dl")
check(hashlib.sha256(open(p, "rb").read()).hexdigest() == f3[main]["sha256"], "the download matches the listing")
meta = json.load(open(p + ".meta.json"))
check((meta["revision"], meta["size"], meta["sha256"]) == (3, 43901, f3[main]["sha256"]), "the sidecar records revision, size and SHA-256")
raw = bytearray(open(p, "rb").read()); raw[100] ^= 1; open(p, "wb").write(bytes(raw))   # same size, one byte changed
bm.download("BIOMD0000000012", 3, main, "dl")
check(hashlib.sha256(open(p, "rb").read()).hexdigest() == f3[main]["sha256"], "a corrupted cache of the same size is fetched again")
fails(lambda: bm.download("BIOMD0000000012", 3, "nope.xml", "dl"), bm.NotFound, "a file the revision does not list is NotFound")

rows = bm.annotations(p)
check(("species", "PX", "bqbiol:is", "http://identifiers.org/uniprot/P03023") in rows
      and ("model", "BIOMD0000000012", "bqbiol:hasTaxon", "http://identifiers.org/taxonomy/562") in rows
      and len(rows) == 31, "31 MIRIAM annotations; PX is UniProt P03023; taxon 562")

hits = [h["id"] for h in bm.search("repressilator", curated=True)]
check({"BIOMD0000000012", "BIOMD0000000412"} <= set(hits) and hits == sorted(hits), "curated search finds both repressilator models, in id order")
check(bm.search("zzqxnotaword") == [], "a query with no matches returns an empty list")

# ---- stubbed failures: each must raise, and none may read as 'not found' or 'no results' -----
real = bm._fetch
def stub(routes):
    def fake(path, params=None, **kw):
        key = path if path != "search" else f"search@{params['offset']}"
        if key not in routes:
            raise SystemExit(f"FAIL stub: unexpected request {key}")
        return routes[key]
    bm._fetch = fake
J = "application/json;charset=utf-8"
rec = lambda **kw: json.dumps({"name": "x", "curationStatus": "CURATED", "publicationId": "BIOMD0000000012",
                               "submissionId": "MODEL6615351360", "history": {"revisions": [{"version": 1}]}, **kw}).encode()
try:
    stub({"BIOMD0000000012": (200, "text/html", b"<html>maintenance</html>")})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "an HTML 200 is an error", bm.NotFound)
    stub({"BIOMD0000000012": (404, "text/html", b"<html>Not Found</html>")})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "an HTML 404 is an error, not NotFound", bm.NotFound)
    stub({"BIOMD0000000012": (404, J, b'{"resource":"/BIOMD0000000099","code":404,"message":"Not Found"}')})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "a 404 naming another resource is not NotFound", bm.NotFound)
    stub({"BIOMD0000000012": (200, "text/html", rec())})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "a valid-looking record labelled text/html is refused")
    stub({"BIOMD0000000012": (200, J, rec(errorMessage="backend down"))})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "an error inside a 200 is an error", bm.NotFound)
    stub({"BIOMD0000000012": (200, J, rec(publicationId="BIOMD0000000013", submissionId="MODEL1"))})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "a record for another model is refused")
    stub({"BIOMD0000000012": (200, J, rec(history={"revisions": [{"version": "1"}]}))})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "a malformed revision history is refused")
    stub({"BIOMD0000000012": (200, J, rec(curationStatus=None))})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "a missing curation status is refused")
    stub({"BIOMD0000000012.4": (200, J, rec(history={"revisions": [{"version": 1}, {"version": 2}, {"version": 3}]}))})
    fails(lambda: bm.model("BIOMD0000000012", 4), bm.BioModelsError, "a pinned revision missing from the history is refused")
    stub({"model/files/BIOMD0000000012.3": (200, J, json.dumps({"main": [{"name": main, "fileSize": "10", "sha256sum": "abc"}], "additional": []}).encode())})
    fails(lambda: bm.files("BIOMD0000000012", 3), bm.BioModelsError, "a file entry without a valid SHA-256 is refused")
    good = {"main": [{"name": main, "fileSize": "5", "sha256sum": hashlib.sha256(b"hello").hexdigest()}], "additional": []}
    stub({"model/files/BIOMD0000000012.3": (200, J, json.dumps(good).encode()),
          "model/download/BIOMD0000000012.3": (200, "application/xml", b"hellp")})
    os.makedirs("stubdl", exist_ok=True)
    keep = os.path.join("stubdl", f"BIOMD0000000012.3__{main}")
    open(keep, "wb").write(b"older")
    fails(lambda: bm.download("BIOMD0000000012", 3, main, "stubdl"), bm.BioModelsError, "bytes that miss the listed SHA-256 are refused")
    check(open(keep, "rb").read() == b"older" and not [x for x in os.listdir("stubdl") if x.startswith(".part-")],
          "a refused download leaves the existing file and no temp file")
    page = lambda off, n, total, ids, qp=None: (200, J, json.dumps({"matches": total, "models": [{"id": i} for i in ids],
        "queryParameters": qp or {"offset": off, "numResults": 100, "sortBy": "id"}}).encode())
    ids = [f"BIOMD{n:010d}" for n in range(1, 151)]
    stub({"search@0": page(0, 100, 150, ids[:100]), "search@100": page(100, 100, 150, ids[100:])})
    check(len(bm.search("x")) == 150, "two full pages are followed to the exact total")
    stub({"search@0": page(0, 100, 150, ids[:100]), "search@100": page(100, 100, 151, ids[100:])})
    fails(lambda: bm.search("x"), bm.BioModelsError, "a total that changes mid-run is refused")
    stub({"search@0": page(0, 100, 150, ids[:99])})
    fails(lambda: bm.search("x"), bm.BioModelsError, "a short page before the total is refused")
    stub({"search@0": page(0, 100, 150, ids[:100]), "search@100": page(100, 100, 150, ids[99:149])})
    fails(lambda: bm.search("x"), bm.BioModelsError, "a model returned twice is refused")
    stub({"search@0": page(0, 100, 150, ids[:100], {"offset": 0, "numResults": 100, "sortBy": "relevance"})})
    fails(lambda: bm.search("x"), bm.BioModelsError, "a server that changes the page size or order is refused")
    stub({"search@0": page(0, 100, 150, ["BIOMD12"] + ids[1:100])})
    fails(lambda: bm.search("x"), bm.BioModelsError, "a row with an invalid id is refused")
finally:
    bm._fetch = real

# ---- the transport itself: a short body is never accepted -----------------------------------
import io, urllib.request
class Resp(io.BytesIO):
    def __init__(self, body, clen):
        super().__init__(body); self.status = 200
        self.headers = {"Content-Type": "application/json", "Content-Length": str(clen)}
real_open, real_sleep = urllib.request.urlopen, bm.time.sleep
try:
    bm.time.sleep = lambda s: None
    urllib.request.urlopen = lambda req, timeout=None: Resp(b'{"a":1}', 50)
    fails(lambda: bm._fetch("x"), bm.BioModelsError, "a body shorter than its Content-Length is refused")
    urllib.request.urlopen = lambda req, timeout=None: Resp(b"x" * 20, 20)
    fails(lambda: bm._fetch("x", max_bytes=10), bm.BioModelsError, "a body over the byte limit is refused")
    urllib.request.urlopen = lambda req, timeout=None: Resp(b"{}", "2x")
    fails(lambda: bm._fetch("x"), bm.BioModelsError, "a malformed Content-Length is refused")
finally:
    urllib.request.urlopen, bm.time.sleep = real_open, real_sleep

S = '<sbml xmlns="http://www.sbml.org/sbml/level3/version2/core" level="3" version="2"><model id="m" metaid="a">' \
    '<annotation><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:bqbiol="http://biomodels.net/biology-qualifiers/">' \
    '<rdf:Description rdf:about="#{about}"><bqbiol:is><rdf:Bag><rdf:li rdf:resource="http://identifiers.org/go/GO:1"/></rdf:Bag></bqbiol:is>' \
    '</rdf:Description></rdf:RDF></annotation></model></sbml>'
open("l3.xml", "w").write(S.format(about="a"))
check(bm.annotations("l3.xml") == [("model", "m", "bqbiol:is", "http://identifiers.org/go/GO:1")], "an SBML L3V2 annotation is read")
open("l3bad.xml", "w").write(S.format(about="b"))
fails(lambda: bm.annotations("l3bad.xml"), bm.BioModelsError, "an annotation about another element is refused")
open("notsbml.xml", "w").write('<model xmlns="http://www.sbml.org/sbml/level3/version2/core"/>')
fails(lambda: bm.annotations("notsbml.xml"), bm.BioModelsError, "a file that is not SBML is refused")
print("all checks passed")
TRY_EOF
python3 try_it.py
```

Expected last line: `all checks passed`. Every guard in the helper was removed one at a time
(23 mutations), and each removal makes this block fail.

## Sources

- BioModels terms of use: <https://www.biomodels.org/termsofuse>
- BioModels REST API: <https://www.biomodels.org/docs/>
- Malik-Sheriff RS et al. BioModels — 15 years of sharing computational models in life science.
  *Nucleic Acids Res* 2020;48:D407–D415. PMID 31701150.
- Glont M et al. BioModels: expanding horizons to include more modelling approaches and formats.
  *Nucleic Acids Res* 2018;46:D1248–D1253. PMID 29106614.
- Le Novère N et al. BioModels Database. *Nucleic Acids Res* 2006;34:D689–D691. PMID 16381960.
- Elowitz MB, Leibler S. A synthetic oscillatory network of transcriptional regulators.
  *Nature* 2000;403:335–338. PMID 10659856 (the worked example).
