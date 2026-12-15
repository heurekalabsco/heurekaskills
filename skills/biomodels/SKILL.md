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
datasets: ["https://www.biomodels.org/BIOMD0000000012?format=json", "https://www.biomodels.org/model/files/BIOMD0000000012.3?format=json", "https://www.biomodels.org/MODEL6615351360.3?format=json", "https://www.biomodels.org/model/files/MODEL6615351360.3?format=json", "https://www.biomodels.org/MODEL1505130001?format=json", "https://www.biomodels.org/model/files/MODEL1505130001.1?format=json", "https://www.ebi.ac.uk/ebisearch/ws/rest/biomodels?query=glycolysis&format=json&size=100&start=0&sort=id%3Aascending&fields=name%2Cmodelformat", "https://www.ebi.ac.uk/ebisearch/ws/rest/biomodels?query=glycolysis&format=json&size=100&start=100&sort=id%3Aascending&fields=name%2Cmodelformat", "https://www.ebi.ac.uk/ebisearch/ws/rest/biomodels?query=%28glycolysis%29+AND+curationstatus%3A%22Manually+curated%22&format=json&size=100&start=0&sort=id%3Aascending&fields=name%2Cmodelformat", "https://www.biomodels.org/BIOMD0000000012.3?format=json", "https://www.biomodels.org/model/download/BIOMD0000000012.3?filename=BIOMD0000000012_url.xml", "https://www.biomodels.org/MODEL1505130001.1?format=json", "https://www.biomodels.org/BIOMD0000000012.2?format=json", "https://www.biomodels.org/model/files/BIOMD0000000012.2?format=json", "https://www.biomodels.org/model/download/BIOMD0000000012.2?filename=BIOMD0000000012_url.xml", "https://www.ebi.ac.uk/ebisearch/ws/rest/biomodels?query=%28repressilator%29+AND+curationstatus%3A%22Manually+curated%22&format=json&size=100&start=0&sort=id%3Aascending&fields=name%2Cmodelformat", "https://www.biomodels.org/BIOMD0000000412?format=json", "https://www.biomodels.org/model/files/BIOMD0000000412.3?format=json", "https://www.ebi.ac.uk/ebisearch/ws/rest/biomodels?query=zzqxnotaword&format=json&size=100&start=0&sort=id%3Aascending&fields=name%2Cmodelformat"]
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
  never curated stays `NON_CURATED`. The helper reports three states, `curated`, `non_curated` and
  `unknown` (any other status), and keeps the raw `curation_status`. Report the state with every
  model you use.
- **Unreleased submissions.** On 2026-12-15 the search facets counted 1,096 "Manually curated" and
  1,717 "Non-curated" of 3,221 models. The other 408 carry neither facet value; the two sampled
  were submissions "submitted to BioModels, but … not yet released", whose record has no files and
  no curation status. `model()` raises `Unreleased` for that reply, and
  `search(..., curation="unknown")` selects the models with neither facet value.
- **A curated model keeps its submission id.** `MODEL6615351360` and `BIOMD0000000012` return the
  same record. The helper reports the curated id when one exists.
- **Revisions are separate files.** Each model has a numbered revision history, and every
  revision has its own file list, with sizes and SHA-256s. Revision 2 and revision 3 of
  BIOMD0000000012 are different SBML files. **Pin the revision you cite** (`BIOMD0000000012.3`).
- **No reply names its own revision.** Neither the model record nor the file listing says which
  revision it describes; the record lists the whole history either way. So the helper checks that
  the record's files (every name, size and SHA-256, supporting files included) match the listing
  for the requested revision (for an unpinned id, the highest revision in the history) and raises
  if not. Two revisions with identical file lists cannot be told apart this way, and a server that
  answered both revision-specific endpoints with the same wrong revision would still pass; the
  SHA-256s prove only that the bytes are the ones that endpoint lists.
- **`.0` is not "no revision".** `BIOMD0000000012.0` silently returns the latest revision, so the
  helper refuses revision numbers below 1.
- **Formats vary.** Most models are SBML, at different levels and versions (`L2V3`, `L3V2`…), but
  some are MATLAB, Python, COMBINE archives or others (the `format` field says which). Only SBML
  carries the MIRIAM annotations this skill reads.
- **Annotations.** SBML elements carry RDF annotations with BioModels qualifiers (`bqbiol:is`,
  `bqbiol:isVersionOf`, `bqbiol:hasTaxon`, `bqmodel:isDescribedBy` …) pointing at resources written
  in several equivalent forms: `urn:miriam:uniprot:P03023`, `http://identifiers.org/uniprot/P03023`
  and `https://identifiers.org/uniprot:P03023`. `curie()` normalises all of them to
  `uniprot:P03023` and drops an embedded prefix (`identifiers.org/go/GO:0006402`,
  `identifiers.org/GO:0006402` and `urn:miriam:obo.go:GO%3A0006402` all give `go:0006402`), and
  `annotations()` returns both the raw URI and that form. Join on the normalised form.
- **The host moved.** `www.ebi.ac.uk/biomodels/…` now redirects to `biomodels.org`; the helper
  calls `https://www.biomodels.org` directly for records and files, and EBI Search for searches.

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
# BioModels' own /search answers datacenter clients (GitHub's runners among them) with HTML,
# so searches go to EBI Search's 'biomodels' domain, the index BioModels' search is built on.
SEARCH = "https://www.ebi.ac.uk/ebisearch/ws/rest/biomodels"
UA = "heurekaskills-biomodels/1.0 (+https://heurekaskills.com)"
ID_RE = re.compile(r"(?:BIOMD|MODEL)[0-9]{10}")
SHA_RE = re.compile(r"[0-9a-f]{64}")
PAGE = 100                       # rows per search page
RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
SBML_NS = {"http://www.sbml.org/sbml/level1", "http://www.sbml.org/sbml/level2",
           "http://www.sbml.org/sbml/level2/version2", "http://www.sbml.org/sbml/level2/version3",
           "http://www.sbml.org/sbml/level2/version4", "http://www.sbml.org/sbml/level2/version5",
           "http://www.sbml.org/sbml/level3/version1/core", "http://www.sbml.org/sbml/level3/version2/core"}
UNRELEASED = "A model with this identifier has been submitted to BioModels, but has not yet been released."
QUAL = {"http://biomodels.net/biology-qualifiers/": "bqbiol",
        "http://biomodels.net/model-qualifiers/": "bqmodel"}


class BioModelsError(Exception):
    """Anything that is not a clean, checked answer."""


class NotFound(BioModelsError):
    """BioModels' own 404 naming exactly the requested resource."""


class Unreleased(BioModelsError):
    """A submission id BioModels knows but has not released: no record, no files."""


def _check_id(model_id):
    if not isinstance(model_id, str) or not ID_RE.fullmatch(model_id):
        raise ValueError(f"not a BioModels id (BIOMD or MODEL + 10 digits): {model_id!r}")


def _check_rev(revision):
    # BioModels answers BIOMD….0 with the latest revision, so 0 must never reach it
    if type(revision) is not int or revision < 1:
        raise ValueError(f"revision must be an int >= 1, got {revision!r}")


def _fetch(path, params=None, max_bytes=20_000_000, tries=4):
    """GET BASE/path. Returns (status, content_type, body). Bounded; retries 5xx and network errors."""
    url = (path if path.startswith("https://") else f"{BASE}/{path}") + ("?" + urllib.parse.urlencode(params) if params else "")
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
        rows = data.get(group, [] if group == "additional" else None)   # 'additional' may be absent
        if not isinstance(rows, list) or (group == "main" and not rows):
            raise BioModelsError(f"{where}: '{group}' file list missing or empty")
        for f in rows:
            if not isinstance(f, dict):
                raise BioModelsError(f"{where}: file entry is not an object: {f!r}")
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
    """One model's record, cross-checked against the revision's own file listing.

    BioModels' JSON never states which revision it describes. So the record's embedded main
    file must equal the file listing of the requested revision (or, unpinned, of the highest
    revision in its history); a mismatch raises.
    """
    _check_id(model_id)
    if revision is not None:
        _check_rev(revision)
    path = model_id if revision is None else f"{model_id}.{revision}"
    d = _get_json(path, {"format": "json"})
    sub, pub = d.get("submissionId"), d.get("publicationId")
    status = d.get("curationStatus")
    if (status is None and d.get("description") == UNRELEASED and d.get("files") == {}
            and sub == model_id):
        raise Unreleased(f"{model_id} is submitted to BioModels but not released")
    if model_id.startswith("BIOMD"):
        if pub != model_id:
            raise BioModelsError(f"{path}: reply describes {pub}, not {model_id}")
    elif sub != model_id or (pub is not None and not (isinstance(pub, str) and ID_RE.fullmatch(pub)
                                                      and pub.startswith("BIOMD"))):
        raise BioModelsError(f"{path}: reply describes submission {sub!r} / publication {pub!r}")
    if not (isinstance(sub, str) and ID_RE.fullmatch(sub) and sub.startswith("MODEL")):
        raise BioModelsError(f"{path}: malformed submissionId {sub!r}")
    if model_id.startswith("MODEL") and pub is not None:
        # check the alias the other way: the curated record must name this submission
        back = _get_json(pub, {"format": "json"})
        if back.get("publicationId") != pub or back.get("submissionId") != model_id:
            raise BioModelsError(f"{path}: claims curated id {pub}, but {pub} names submission "
                                 f"{back.get('submissionId')!r}")
    hist = d.get("history")
    revs = hist.get("revisions") if isinstance(hist, dict) else None
    if not isinstance(status, str) or not status or not isinstance(d.get("name"), str):
        raise BioModelsError(f"{path}: missing name or curationStatus")
    if (not isinstance(revs, list) or not revs or
            any(not isinstance(r, dict) or type(r.get("version")) is not int or r["version"] < 1 for r in revs)):
        raise BioModelsError(f"{path}: malformed revision history")
    versions = sorted(r["version"] for r in revs)
    if len(set(versions)) != len(versions):
        raise BioModelsError(f"{path}: repeated revision numbers {versions}")
    if revision is not None and revision not in versions:
        raise BioModelsError(f"{path}: revision {revision} not in history {versions}")
    rev = revision if revision is not None else versions[-1]
    embedded = _files(d.get("files") if isinstance(d.get("files"), dict) else {}, path)
    try:
        listed = files(model_id, rev)
    except NotFound:
        raise BioModelsError(f"{path}: the record lists revision {rev} but its file listing is 404") from None
    sig = lambda fl: {k: (v["group"], v["size"], v["sha256"]) for k, v in fl.items()}
    if sig(embedded) != sig(listed):
        raise BioModelsError(f"{path}: record's files differ from the listing for revision {rev}")
    fmt, publ, approach = (x if isinstance(x, dict) else {} for x in
                           (d.get("format"), d.get("publication"), d.get("modellingApproach")))
    return {
        "id": pub or sub,
        "submission_id": sub,
        "curation": {"CURATED": "curated", "NON_CURATED": "non_curated"}.get(status, "unknown"),
        "curation_status": status,
        "revision": rev,
        "revisions": versions,
        "name": d["name"],
        "format": f"{fmt.get('name')} {fmt.get('version')}".strip(),
        "approach": approach.get("name"),
        "publication": {"type": publ.get("type"), "accession": publ.get("accession"), "title": publ.get("title")},
        "files": listed,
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

    Written to a temp file, checked, then renamed into place; a sidecar goes to meta_path(out).
    A cached copy is reused only if its bytes still match the listing. BioModels' listing does
    not name its own revision, so "revision N" here means "the bytes listed by the
    revision-N endpoint".
    """
    _check_rev(revision)
    entry = model(model_id, revision)["files"].get(filename)   # record and listing must agree first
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


def meta_path(out):
    """Sidecars live in <dest>/.biomodels-meta/, a name no downloaded file (ID.REV__name) can take."""
    return os.path.join(os.path.dirname(out) or ".", ".biomodels-meta", os.path.basename(out) + ".json")


def _write_meta(out, meta):
    os.makedirs(os.path.dirname(meta_path(out)), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(meta_path(out)), prefix=".part-")
    try:
        with os.fdopen(fd, "w") as fh:
            json.dump(meta, fh, indent=1)
        os.replace(tmp, meta_path(out))
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


CURATION = {"curated": 'AND curationstatus:"Manually curated"',
            "non_curated": 'AND curationstatus:"Non-curated"',
            # neither facet value: on 2026-12-15 these were unreleased submissions
            "unknown": 'AND NOT curationstatus:"Manually curated" AND NOT curationstatus:"Non-curated"'}


def search(query, curation=None, limit=2000):
    """Every match for a query, sorted by id. Raises rather than return a partial list.

    curation: None (all), "curated", "non_curated" or "unknown" (neither facet value).
    A paged walk is not a snapshot: a model added and another removed between pages can
    leave the total unchanged while one is missed. EBI Search does not echo the query or paging.
    """
    if curation is not None:
        if curation not in CURATION:
            raise ValueError(f"curation must be one of {sorted(CURATION)} or None")
        query = f"({query}) {CURATION[curation]}"
    seen, total, offset = {}, None, 0
    while True:
        d = _get_json(SEARCH, {"query": query, "format": "json", "size": PAGE, "start": offset,
                               "sort": "id:ascending", "fields": "name,modelformat"})
        n, rows = d.get("hitCount"), d.get("entries")
        if type(n) is not int or n < 0 or not isinstance(rows, list):
            raise BioModelsError(f"search {query!r}: malformed or failed reply at offset {offset}: {str(d)[:200]}")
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
            if not isinstance(mid, str) or not ID_RE.fullmatch(mid) or r.get("source") != "biomodels":
                raise BioModelsError(f"search {query!r}: row without a valid BioModels id: {r}")
            if mid in seen:
                raise BioModelsError(f"search {query!r}: {mid} returned twice")
            if seen and mid < next(reversed(seen)):
                raise BioModelsError(f"search {query!r}: {mid} is out of id order")
            f = r.get("fields") if isinstance(r.get("fields"), dict) else {}
            first = lambda k: (f.get(k) or [None])[0] if isinstance(f.get(k), list) else None
            seen[mid] = {"id": mid, "name": first("name"), "format": first("modelformat")}
        offset += len(rows)
        if offset >= total:
            return list(seen.values())


def curie(uri):
    """identifiers.org URL or MIRIAM URN -> 'prefix:local', or None if it is neither.

    All of these give 'uniprot:P03023':  urn:miriam:uniprot:P03023,
    http://identifiers.org/uniprot/P03023, https://identifiers.org/uniprot:P03023.
    An embedded prefix is dropped from the local part, so identifiers.org/go/GO:0006402,
    identifiers.org/GO:0006402 and urn:miriam:obo.go:GO%3A0006402 all give 'go:0006402'.
    """
    if not isinstance(uri, str):
        return None
    if uri.startswith("urn:miriam:"):
        prefix, _, local = uri[len("urn:miriam:"):].partition(":")
        local = urllib.parse.unquote(local)
    else:
        u = urllib.parse.urlsplit(uri)
        if u.scheme not in ("http", "https") or u.netloc not in ("identifiers.org", "www.identifiers.org"):
            return None
        path = urllib.parse.unquote(u.path.lstrip("/"))
        if "/" in path:
            prefix, _, local = path.partition("/")
        else:
            prefix, _, local = path.partition(":")
    prefix = prefix.lower()
    if prefix.startswith("obo."):
        prefix = prefix[4:]
    if local.lower().startswith(prefix + ":"):
        local = local[len(prefix) + 1:]
    return f"{prefix}:{local}" if prefix and local else None


XML_BASE = "{http://www.w3.org/XML/1998/namespace}base"


def _ident(el, parents, ns):
    """The element's own id (plain `id`, or `id` in its own package namespace such as fbc:id).
    A parameter inside a kinetic law is scoped by its reaction ('R1/k'); an element with no id
    is reported by its path from the root."""
    tag_ns = el.tag[1:].split("}")[0] if el.tag.startswith("{") else ""
    ident = el.get("id") or el.get(f"{{{tag_ns}}}id")
    if ident is None:
        for k, v in el.attrib.items():
            if k.startswith("{") and k.split("}")[1] == "id":
                ident = v
                break
    local = el.tag.split("}")[1]
    if ident is not None and local in ("localParameter", "parameter"):
        p = parents.get(el)
        while p is not None and p.tag.split("}")[1] != "reaction":
            p = parents.get(p)
        if p is not None:
            return f"{p.get('id')}/{ident}"
    if ident is not None:
        return ident
    path, node = [], el
    while node is not None:
        par = parents.get(node)
        name = node.tag.split("}")[1]
        if par is not None:
            same = [c for c in par if c.tag == node.tag]
            name += f"[{same.index(node) + 1}]"
        path.append(name)
        node = par
    return "/".join(reversed(path))


def annotations(sbml_path):
    """(element, identity, qualifier, URI, prefix:local) for every MIRIAM annotation in an SBML file.

    identity is the element's own id (fbc:id and the like included), 'reaction/param' for a
    kinetic-law parameter, or the element's path when it has no id. Reads only rdf:Description
    elements about the element itself (rdf:about == '#'+metaid, with no xml:base in scope; an
    xml:base means the reference resolves against another document, so it is skipped) and only
    qualifiers that are their direct children; resources nested deeper are not lifted.
    """
    root = ET.parse(sbml_path).getroot()
    if not root.tag.startswith("{") or root.tag.split("}")[1] != "sbml":
        raise BioModelsError(f"{sbml_path}: root element is {root.tag!r}, not SBML")
    ns = root.tag[1:].split("}")[0]
    if ns not in SBML_NS:
        raise BioModelsError(f"{sbml_path}: unknown SBML namespace {ns}")
    parents = {c: p for p in root.iter() for c in p}

    def base_in_scope(node):
        while node is not None:
            if node.get(XML_BASE) is not None:
                return True
            node = parents.get(node)
        return False

    rows = []
    for el in root.iter():
        ann = el.find(f"{{{ns}}}annotation")
        if ann is None:
            continue
        meta = el.get("metaid")
        for desc in ann.findall(f"{{{RDF}}}RDF/{{{RDF}}}Description"):
            if meta is None or desc.get(f"{{{RDF}}}about") != "#" + meta or base_in_scope(desc):
                continue                          # describes some other resource or document
            for q in desc:
                qns, local = q.tag[1:].split("}") if q.tag.startswith("{") else ("", q.tag)
                if qns not in QUAL:
                    continue                      # dc/dcterms/vCard history, not MIRIAM
                for coll in ("Bag", "Seq", "Alt"):
                    for li in q.findall(f"{{{RDF}}}{coll}/{{{RDF}}}li"):
                        uri = li.get(f"{{{RDF}}}resource")
                        if not uri:
                            raise BioModelsError(f"{sbml_path}: {QUAL[qns]}:{local} on {_ident(el, parents, ns)!r} has an rdf:li without a resource")
                        rows.append((el.tag.split("}")[1], _ident(el, parents, ns), f"{QUAL[qns]}:{local}", uri, curie(uri)))
    return rows
HELPER_EOF
python3 -c "import biomodels; print('biomodels.py ready')"
```

What the helper guarantees:

- **Failures never read as answers.** `NotFound` is raised only for BioModels' own 404 body naming
  exactly the requested resource. An HTML page, a 404 naming something else, an `errorMessage`
  inside a 200, a short body or a malformed record raises `BioModelsError`.
- **Identity.** A `BIOMD` request must come back with that publication id; a `MODEL` request with
  that submission id and either no publication id or a `BIOMD` id whose own record names this
  submission back (checked with a second request). The record needs a
  curation status, a history of integer revisions from 1, the requested revision in that history,
  and files equal to that revision's listing. Null or mis-shaped fields raise `BioModelsError`.
  `Unreleased` and `NotFound` name only the requested id: a listing that is 404 after the record
  confirmed the revision, or a file the record names but the listing lacks, is an error.
- **Complete searches.** `search()` queries EBI Search's `biomodels` domain, the index behind
  BioModels' own search. BioModels' `/search` endpoint returned JSON to us but an HTML page to
  GitHub's datacenter runners on 2026-12-15, so it can't be relied on from cloud machines; EBI
  Search returned the same counts (3,221 models; 108 and 51 for the glycolysis example). The helper
  pages in ascending id order at 100 per page and requires the same total on every page, exactly
  the expected rows per page, rows in id order from the `biomodels` source, and no repeated or
  malformed id. It returns every match or raises; an HTML page or a query EBI Search can't parse is
  an error, never "no results". Two limits: EBI Search does not echo the query or paging, so the
  helper cannot confirm what the server searched; and a paged walk is not a snapshot, so a model
  added and another removed between pages can leave the total unchanged while one is missed.
- **Verified files.** `download()` checks the bytes against the revision's listed size and SHA-256
  before renaming them into place as `<dest>/<ID>.<revision>__<file name>`. The sidecar (URL,
  revision, size, SHA-256) goes to `<dest>/.biomodels-meta/`, a name no downloaded file can take. A
  cached copy is reused only if its SHA-256 still matches. The whole file is held in memory while it
  is checked, bounded by its listed size.

## Look up a model

```python
import biomodels as bm

m = bm.model("BIOMD0000000012")          # latest revision; the result names it
print(m["id"], "revision", m["revision"], "of", m["revisions"], "|", m["curation"], "|", m["format"])
print(m["name"], "|", m["approach"], "| PubMed", m["publication"]["accession"])

# the submission id is an alias for the same model
print(bm.model("MODEL6615351360", m["revision"])["id"])

# a non-curated submission: same API, a different level of trust
n = bm.model("MODEL1505130001")
print(n["id"], n["curation"], n["format"])
```

```text
BIOMD0000000012 revision 3 of [1, 2, 3] | curated | SBML L2V3
Elowitz2000 - Repressilator | ordinary differential equation model | PubMed 10659856
BIOMD0000000012
MODEL1505130001 non_curated MATLAB (Octave) *
```

## Search

```python
import biomodels as bm

all_hits = bm.search("glycolysis")
curated = bm.search("glycolysis", curation="curated")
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
filters). `curation=` adds the curation filter: `"curated"`, `"non_curated"` (which excludes
the unreleased, unknown-status models) or `"unknown"`. `search()` raises if a query matches more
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
for el, sid, qual, uri, cid in rows:
    if el == "species" and qual == "bqbiol:is":
        print(sid, qual, cid, "<-", uri)
```

```text
BIOMD0000000012_url.xml 43901 bytes, sha256 d535c84bc5fe68b0…
models/BIOMD0000000012.3__BIOMD0000000012_url.xml -> 31 annotations
PX bqbiol:is uniprot:P03023 <- http://identifiers.org/uniprot/P03023
PY bqbiol:is uniprot:P04483 <- http://identifiers.org/uniprot/P04483
PZ bqbiol:is uniprot:P03034 <- http://identifiers.org/uniprot/P03034
```

Each revision lists a **main** file (the model itself) and **additional** files. For BIOMD0000000012
revision 3 these are BioModels' automatic conversions (BioPAX, MATLAB and Octave, XPP, VCML, a
SED-ML template and reaction graphs), which are generated rather than curated, so cite the main
file; plus `curation_image.png` and `curation_notes.txt`, the figure the curator reproduced and how. `annotations()` returns
`(element, identity, qualifier, URI, prefix:local)` for every `bqbiol`/`bqmodel` annotation. The
identity is the element's own id, including package ids such as `fbc:id`; a kinetic-law parameter
is scoped by its reaction (`R1/k`), and an element with no id is given by its path
(`sbml/model[1]/listOfReactions[1]/reaction[3]`). It reads only the `rdf:Description` about the
element itself (`rdf:about` equal to `#` plus its `metaid`, with no `xml:base` in scope; under an
`xml:base` the reference resolves against another document, so it is skipped) and only
qualifiers directly under it; a qualifier nested inside an `rdf:li` is not
lifted to the element. An unknown SBML namespace, or an `rdf:li` under a qualifier with no
resource, raises.

## Simulating a model

This skill stops at a verified SBML file. To simulate one, load it into an SBML simulator such as
libRoadRunner/Tellurium or COPASI, and pin that library's version in what you report: results
depend on the solver and its tolerances. Curated models state, in their notes, which published
figure they reproduce, which is the check to repeat.

## Joining to other skills

- **Proteins and compounds:** filter `annotations()` to `bqbiol:is` or `bqbiol:isVersionOf` and
  join on the normalised `prefix:local`: `uniprot:P03023` gives the accession for
  [`uniprot`](../uniprot/SKILL.md), and `chebi:33699` gives `CHEBI:33699` for
  [`chebi-rhea`](../chebi-rhea/SKILL.md). Keep the qualifier: `isVersionOf` means "a kind of", not
  "is".
- **Papers:** `model()["publication"]` gives the PubMed id or DOI of the model's source paper.
- **Metabolic reconstructions:** for genome-scale constraint-based models use
  [`cobrapy`](../cobrapy/SKILL.md); BioModels also holds some, as non-curated submissions.

## Try it

Runs in about 10 seconds: 23 checks against the live API on pinned revisions, then 46 failure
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
# BioModels' own /search answers datacenter clients (GitHub's runners among them) with HTML,
# so searches go to EBI Search's 'biomodels' domain, the index BioModels' search is built on.
SEARCH = "https://www.ebi.ac.uk/ebisearch/ws/rest/biomodels"
UA = "heurekaskills-biomodels/1.0 (+https://heurekaskills.com)"
ID_RE = re.compile(r"(?:BIOMD|MODEL)[0-9]{10}")
SHA_RE = re.compile(r"[0-9a-f]{64}")
PAGE = 100                       # rows per search page
RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
SBML_NS = {"http://www.sbml.org/sbml/level1", "http://www.sbml.org/sbml/level2",
           "http://www.sbml.org/sbml/level2/version2", "http://www.sbml.org/sbml/level2/version3",
           "http://www.sbml.org/sbml/level2/version4", "http://www.sbml.org/sbml/level2/version5",
           "http://www.sbml.org/sbml/level3/version1/core", "http://www.sbml.org/sbml/level3/version2/core"}
UNRELEASED = "A model with this identifier has been submitted to BioModels, but has not yet been released."
QUAL = {"http://biomodels.net/biology-qualifiers/": "bqbiol",
        "http://biomodels.net/model-qualifiers/": "bqmodel"}


class BioModelsError(Exception):
    """Anything that is not a clean, checked answer."""


class NotFound(BioModelsError):
    """BioModels' own 404 naming exactly the requested resource."""


class Unreleased(BioModelsError):
    """A submission id BioModels knows but has not released: no record, no files."""


def _check_id(model_id):
    if not isinstance(model_id, str) or not ID_RE.fullmatch(model_id):
        raise ValueError(f"not a BioModels id (BIOMD or MODEL + 10 digits): {model_id!r}")


def _check_rev(revision):
    # BioModels answers BIOMD….0 with the latest revision, so 0 must never reach it
    if type(revision) is not int or revision < 1:
        raise ValueError(f"revision must be an int >= 1, got {revision!r}")


def _fetch(path, params=None, max_bytes=20_000_000, tries=4):
    """GET BASE/path. Returns (status, content_type, body). Bounded; retries 5xx and network errors."""
    url = (path if path.startswith("https://") else f"{BASE}/{path}") + ("?" + urllib.parse.urlencode(params) if params else "")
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
        rows = data.get(group, [] if group == "additional" else None)   # 'additional' may be absent
        if not isinstance(rows, list) or (group == "main" and not rows):
            raise BioModelsError(f"{where}: '{group}' file list missing or empty")
        for f in rows:
            if not isinstance(f, dict):
                raise BioModelsError(f"{where}: file entry is not an object: {f!r}")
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
    """One model's record, cross-checked against the revision's own file listing.

    BioModels' JSON never states which revision it describes. So the record's embedded main
    file must equal the file listing of the requested revision (or, unpinned, of the highest
    revision in its history); a mismatch raises.
    """
    _check_id(model_id)
    if revision is not None:
        _check_rev(revision)
    path = model_id if revision is None else f"{model_id}.{revision}"
    d = _get_json(path, {"format": "json"})
    sub, pub = d.get("submissionId"), d.get("publicationId")
    status = d.get("curationStatus")
    if (status is None and d.get("description") == UNRELEASED and d.get("files") == {}
            and sub == model_id):
        raise Unreleased(f"{model_id} is submitted to BioModels but not released")
    if model_id.startswith("BIOMD"):
        if pub != model_id:
            raise BioModelsError(f"{path}: reply describes {pub}, not {model_id}")
    elif sub != model_id or (pub is not None and not (isinstance(pub, str) and ID_RE.fullmatch(pub)
                                                      and pub.startswith("BIOMD"))):
        raise BioModelsError(f"{path}: reply describes submission {sub!r} / publication {pub!r}")
    if not (isinstance(sub, str) and ID_RE.fullmatch(sub) and sub.startswith("MODEL")):
        raise BioModelsError(f"{path}: malformed submissionId {sub!r}")
    if model_id.startswith("MODEL") and pub is not None:
        # check the alias the other way: the curated record must name this submission
        back = _get_json(pub, {"format": "json"})
        if back.get("publicationId") != pub or back.get("submissionId") != model_id:
            raise BioModelsError(f"{path}: claims curated id {pub}, but {pub} names submission "
                                 f"{back.get('submissionId')!r}")
    hist = d.get("history")
    revs = hist.get("revisions") if isinstance(hist, dict) else None
    if not isinstance(status, str) or not status or not isinstance(d.get("name"), str):
        raise BioModelsError(f"{path}: missing name or curationStatus")
    if (not isinstance(revs, list) or not revs or
            any(not isinstance(r, dict) or type(r.get("version")) is not int or r["version"] < 1 for r in revs)):
        raise BioModelsError(f"{path}: malformed revision history")
    versions = sorted(r["version"] for r in revs)
    if len(set(versions)) != len(versions):
        raise BioModelsError(f"{path}: repeated revision numbers {versions}")
    if revision is not None and revision not in versions:
        raise BioModelsError(f"{path}: revision {revision} not in history {versions}")
    rev = revision if revision is not None else versions[-1]
    embedded = _files(d.get("files") if isinstance(d.get("files"), dict) else {}, path)
    try:
        listed = files(model_id, rev)
    except NotFound:
        raise BioModelsError(f"{path}: the record lists revision {rev} but its file listing is 404") from None
    sig = lambda fl: {k: (v["group"], v["size"], v["sha256"]) for k, v in fl.items()}
    if sig(embedded) != sig(listed):
        raise BioModelsError(f"{path}: record's files differ from the listing for revision {rev}")
    fmt, publ, approach = (x if isinstance(x, dict) else {} for x in
                           (d.get("format"), d.get("publication"), d.get("modellingApproach")))
    return {
        "id": pub or sub,
        "submission_id": sub,
        "curation": {"CURATED": "curated", "NON_CURATED": "non_curated"}.get(status, "unknown"),
        "curation_status": status,
        "revision": rev,
        "revisions": versions,
        "name": d["name"],
        "format": f"{fmt.get('name')} {fmt.get('version')}".strip(),
        "approach": approach.get("name"),
        "publication": {"type": publ.get("type"), "accession": publ.get("accession"), "title": publ.get("title")},
        "files": listed,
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

    Written to a temp file, checked, then renamed into place; a sidecar goes to meta_path(out).
    A cached copy is reused only if its bytes still match the listing. BioModels' listing does
    not name its own revision, so "revision N" here means "the bytes listed by the
    revision-N endpoint".
    """
    _check_rev(revision)
    entry = model(model_id, revision)["files"].get(filename)   # record and listing must agree first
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


def meta_path(out):
    """Sidecars live in <dest>/.biomodels-meta/, a name no downloaded file (ID.REV__name) can take."""
    return os.path.join(os.path.dirname(out) or ".", ".biomodels-meta", os.path.basename(out) + ".json")


def _write_meta(out, meta):
    os.makedirs(os.path.dirname(meta_path(out)), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(meta_path(out)), prefix=".part-")
    try:
        with os.fdopen(fd, "w") as fh:
            json.dump(meta, fh, indent=1)
        os.replace(tmp, meta_path(out))
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


CURATION = {"curated": 'AND curationstatus:"Manually curated"',
            "non_curated": 'AND curationstatus:"Non-curated"',
            # neither facet value: on 2026-12-15 these were unreleased submissions
            "unknown": 'AND NOT curationstatus:"Manually curated" AND NOT curationstatus:"Non-curated"'}


def search(query, curation=None, limit=2000):
    """Every match for a query, sorted by id. Raises rather than return a partial list.

    curation: None (all), "curated", "non_curated" or "unknown" (neither facet value).
    A paged walk is not a snapshot: a model added and another removed between pages can
    leave the total unchanged while one is missed. EBI Search does not echo the query or paging.
    """
    if curation is not None:
        if curation not in CURATION:
            raise ValueError(f"curation must be one of {sorted(CURATION)} or None")
        query = f"({query}) {CURATION[curation]}"
    seen, total, offset = {}, None, 0
    while True:
        d = _get_json(SEARCH, {"query": query, "format": "json", "size": PAGE, "start": offset,
                               "sort": "id:ascending", "fields": "name,modelformat"})
        n, rows = d.get("hitCount"), d.get("entries")
        if type(n) is not int or n < 0 or not isinstance(rows, list):
            raise BioModelsError(f"search {query!r}: malformed or failed reply at offset {offset}: {str(d)[:200]}")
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
            if not isinstance(mid, str) or not ID_RE.fullmatch(mid) or r.get("source") != "biomodels":
                raise BioModelsError(f"search {query!r}: row without a valid BioModels id: {r}")
            if mid in seen:
                raise BioModelsError(f"search {query!r}: {mid} returned twice")
            if seen and mid < next(reversed(seen)):
                raise BioModelsError(f"search {query!r}: {mid} is out of id order")
            f = r.get("fields") if isinstance(r.get("fields"), dict) else {}
            first = lambda k: (f.get(k) or [None])[0] if isinstance(f.get(k), list) else None
            seen[mid] = {"id": mid, "name": first("name"), "format": first("modelformat")}
        offset += len(rows)
        if offset >= total:
            return list(seen.values())


def curie(uri):
    """identifiers.org URL or MIRIAM URN -> 'prefix:local', or None if it is neither.

    All of these give 'uniprot:P03023':  urn:miriam:uniprot:P03023,
    http://identifiers.org/uniprot/P03023, https://identifiers.org/uniprot:P03023.
    An embedded prefix is dropped from the local part, so identifiers.org/go/GO:0006402,
    identifiers.org/GO:0006402 and urn:miriam:obo.go:GO%3A0006402 all give 'go:0006402'.
    """
    if not isinstance(uri, str):
        return None
    if uri.startswith("urn:miriam:"):
        prefix, _, local = uri[len("urn:miriam:"):].partition(":")
        local = urllib.parse.unquote(local)
    else:
        u = urllib.parse.urlsplit(uri)
        if u.scheme not in ("http", "https") or u.netloc not in ("identifiers.org", "www.identifiers.org"):
            return None
        path = urllib.parse.unquote(u.path.lstrip("/"))
        if "/" in path:
            prefix, _, local = path.partition("/")
        else:
            prefix, _, local = path.partition(":")
    prefix = prefix.lower()
    if prefix.startswith("obo."):
        prefix = prefix[4:]
    if local.lower().startswith(prefix + ":"):
        local = local[len(prefix) + 1:]
    return f"{prefix}:{local}" if prefix and local else None


XML_BASE = "{http://www.w3.org/XML/1998/namespace}base"


def _ident(el, parents, ns):
    """The element's own id (plain `id`, or `id` in its own package namespace such as fbc:id).
    A parameter inside a kinetic law is scoped by its reaction ('R1/k'); an element with no id
    is reported by its path from the root."""
    tag_ns = el.tag[1:].split("}")[0] if el.tag.startswith("{") else ""
    ident = el.get("id") or el.get(f"{{{tag_ns}}}id")
    if ident is None:
        for k, v in el.attrib.items():
            if k.startswith("{") and k.split("}")[1] == "id":
                ident = v
                break
    local = el.tag.split("}")[1]
    if ident is not None and local in ("localParameter", "parameter"):
        p = parents.get(el)
        while p is not None and p.tag.split("}")[1] != "reaction":
            p = parents.get(p)
        if p is not None:
            return f"{p.get('id')}/{ident}"
    if ident is not None:
        return ident
    path, node = [], el
    while node is not None:
        par = parents.get(node)
        name = node.tag.split("}")[1]
        if par is not None:
            same = [c for c in par if c.tag == node.tag]
            name += f"[{same.index(node) + 1}]"
        path.append(name)
        node = par
    return "/".join(reversed(path))


def annotations(sbml_path):
    """(element, identity, qualifier, URI, prefix:local) for every MIRIAM annotation in an SBML file.

    identity is the element's own id (fbc:id and the like included), 'reaction/param' for a
    kinetic-law parameter, or the element's path when it has no id. Reads only rdf:Description
    elements about the element itself (rdf:about == '#'+metaid, with no xml:base in scope; an
    xml:base means the reference resolves against another document, so it is skipped) and only
    qualifiers that are their direct children; resources nested deeper are not lifted.
    """
    root = ET.parse(sbml_path).getroot()
    if not root.tag.startswith("{") or root.tag.split("}")[1] != "sbml":
        raise BioModelsError(f"{sbml_path}: root element is {root.tag!r}, not SBML")
    ns = root.tag[1:].split("}")[0]
    if ns not in SBML_NS:
        raise BioModelsError(f"{sbml_path}: unknown SBML namespace {ns}")
    parents = {c: p for p in root.iter() for c in p}

    def base_in_scope(node):
        while node is not None:
            if node.get(XML_BASE) is not None:
                return True
            node = parents.get(node)
        return False

    rows = []
    for el in root.iter():
        ann = el.find(f"{{{ns}}}annotation")
        if ann is None:
            continue
        meta = el.get("metaid")
        for desc in ann.findall(f"{{{RDF}}}RDF/{{{RDF}}}Description"):
            if meta is None or desc.get(f"{{{RDF}}}about") != "#" + meta or base_in_scope(desc):
                continue                          # describes some other resource or document
            for q in desc:
                qns, local = q.tag[1:].split("}") if q.tag.startswith("{") else ("", q.tag)
                if qns not in QUAL:
                    continue                      # dc/dcterms/vCard history, not MIRIAM
                for coll in ("Bag", "Seq", "Alt"):
                    for li in q.findall(f"{{{RDF}}}{coll}/{{{RDF}}}li"):
                        uri = li.get(f"{{{RDF}}}resource")
                        if not uri:
                            raise BioModelsError(f"{sbml_path}: {QUAL[qns]}:{local} on {_ident(el, parents, ns)!r} has an rdf:li without a resource")
                        rows.append((el.tag.split("}")[1], _ident(el, parents, ns), f"{QUAL[qns]}:{local}", uri, curie(uri)))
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
check((m["id"], m["submission_id"], m["curation"], m["curation_status"]) ==
      ("BIOMD0000000012", "MODEL6615351360", "curated", "CURATED"), "BIOMD0000000012.3 is curated, submitted as MODEL6615351360")
check(m["revisions"][:3] == [1, 2, 3] and m["format"] == "SBML L2V3"
      and m["publication"]["accession"] == "10659856", "revision history, SBML L2V3, PubMed 10659856")
check(bm.model("MODEL6615351360", 3)["id"] == "BIOMD0000000012", "the submission id resolves to the same curated model")
n = bm.model("MODEL1505130001", 1)
check((n["curation"], n["curation_status"]) == ("non_curated", "NON_CURATED"), "MODEL1505130001 is non-curated")
check(bm.model("BIOMD0000000012", 2)["revision"] == 2, "a pinned older revision's record matches its own listing")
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
check(os.path.dirname(bm.meta_path(p)) == os.path.join("dl", ".biomodels-meta"), "sidecars live apart from model files")
meta = json.load(open(bm.meta_path(p)))
check((meta["revision"], meta["size"], meta["sha256"]) == (3, 43901, f3[main]["sha256"]), "the sidecar records revision, size and SHA-256")
raw = bytearray(open(p, "rb").read()); raw[100] ^= 1; open(p, "wb").write(bytes(raw))   # same size, one byte changed
bm.download("BIOMD0000000012", 3, main, "dl")
check(hashlib.sha256(open(p, "rb").read()).hexdigest() == f3[main]["sha256"], "a corrupted cache of the same size is fetched again")
fails(lambda: bm.download("BIOMD0000000012", 3, "nope.xml", "dl"), bm.NotFound, "a file the revision does not list is NotFound")
p2 = bm.download("BIOMD0000000012", 2, main, "dl")
check(hashlib.sha256(open(p2, "rb").read()).hexdigest() == f2[main]["sha256"] and p2 != p, "the older revision 2 downloads as its own verified file")

rows = bm.annotations(p)
check(("species", "PX", "bqbiol:is", "http://identifiers.org/uniprot/P03023", "uniprot:P03023") in rows
      and ("model", "BIOMD0000000012", "bqbiol:hasTaxon", "http://identifiers.org/taxonomy/562", "taxonomy:562") in rows
      and len(rows) == 31, "31 MIRIAM annotations; PX is UniProt P03023; taxon 562")
check({bm.curie(u) for u in ("urn:miriam:uniprot:P03023", "http://identifiers.org/uniprot/P03023",
       "https://identifiers.org/uniprot:P03023")} == {"uniprot:P03023"}
      and {bm.curie(u) for u in ("http://identifiers.org/go/GO:0006402", "http://identifiers.org/GO:0006402",
       "urn:miriam:obo.go:GO%3A0006402")} == {"go:0006402"} and bm.curie("https://example.org/uniprot:P03023") is None,
      "URN and both identifiers.org forms normalise to one prefix:local")

hits = [h["id"] for h in bm.search("repressilator", curation="curated")]
check({"BIOMD0000000012", "BIOMD0000000412"} <= set(hits) and hits == sorted(hits), "curated search finds both repressilator models, in id order")
check(all(bm.model(h)["curation"] == "curated" for h in hits), "every hit of the curated search is a curated record")
fails(lambda: bm.search("x", curation="maybe"), ValueError, "an unknown curation filter is refused")
check(bm.search("zzqxnotaword") == [], "a query with no matches returns an empty list")

# ---- stubbed failures: each must raise, and none may read as 'not found' or 'no results' -----
real = bm._fetch
def stub(routes):
    def fake(path, params=None, **kw):
        key = path if path != bm.SEARCH else f"search@{params['start']}"
        if key not in routes:
            raise SystemExit(f"FAIL stub: unexpected request {key}")
        return routes[key]
    bm._fetch = fake
J = "application/json;charset=utf-8"
SHA = lambda b: hashlib.sha256(b).hexdigest()
listing = lambda b: {"main": [{"name": main, "fileSize": str(len(b)), "sha256sum": SHA(b)}], "additional": []}
rec = lambda **kw: json.dumps({"name": "x", "curationStatus": "CURATED", "publicationId": "BIOMD0000000012",
                               "submissionId": "MODEL6615351360", "history": {"revisions": [{"version": 1}, {"version": 2}]},
                               "files": listing(b"rev2"), **kw}).encode()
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
    stub({"BIOMD0000000012.2": (200, J, rec()), "model/files/BIOMD0000000012.2": (200, J, json.dumps(listing(b"rev2")).encode())})
    check(bm.model("BIOMD0000000012", 2)["revision"] == 2, "(stub) a record that matches its revision listing is accepted")
    stub({"BIOMD0000000012.2": (200, J, rec(files=listing(b"rev3"))), "model/files/BIOMD0000000012.2": (200, J, json.dumps(listing(b"rev2")).encode())})
    fails(lambda: bm.model("BIOMD0000000012", 2), bm.BioModelsError, "a record whose main file is not revision 2's is refused", bm.NotFound)
    stub({"BIOMD0000000012.2": (200, J, rec(files={**listing(b"rev2"), "additional": [{"name": "notes.txt", "fileSize": "1", "sha256sum": SHA(b"a")}]})),
          "model/files/BIOMD0000000012.2": (200, J, json.dumps({**listing(b"rev2"), "additional": [{"name": "notes.txt", "fileSize": "1", "sha256sum": SHA(b"b")}]}).encode())})
    fails(lambda: bm.model("BIOMD0000000012", 2), bm.BioModelsError, "a record whose supporting files differ from the listing is refused", bm.NotFound)
    stub({"BIOMD0000000012.2": (200, J, rec()), "model/files/BIOMD0000000012.2": (404, J, b'{"resource":"/model/files/BIOMD0000000012.2","code":404,"message":"Not Found"}')})
    fails(lambda: bm.model("BIOMD0000000012", 2), bm.BioModelsError, "a listing 404 after the record confirmed the revision is not NotFound", bm.NotFound)
    stub({"MODEL6615351360": (200, J, rec(publicationId="BIOMD0000000412")),
          "BIOMD0000000412": (200, J, rec(publicationId="BIOMD0000000412", submissionId="MODEL1109200000"))})
    fails(lambda: bm.model("MODEL6615351360"), bm.BioModelsError, "a submission claiming an unrelated curated id is refused")
    stub({"MODEL0318407497": (200, J, json.dumps({"name": "MODEL0000000001", "description": bm.UNRELEASED, "format": {},
          "files": {}, "submissionId": "MODEL0000000001"}).encode())})
    fails(lambda: bm.model("MODEL0318407497"), bm.BioModelsError, "an unreleased reply for another submission is not Unreleased", bm.Unreleased)
    stub({"BIOMD0000000012.3": (200, J, rec(history={"revisions": [{"version": 1}, {"version": 2}, {"version": 3}]},
          files={"main": [{"name": main, "fileSize": "5", "sha256sum": SHA(b"hello")}],
                 "additional": [{"name": "x.txt", "fileSize": "1", "sha256sum": SHA(b"x")}]})),
          "model/files/BIOMD0000000012.3": (200, J, json.dumps({"main": [{"name": main, "fileSize": "5", "sha256sum": SHA(b"hello")}],
          "additional": []}).encode())})
    fails(lambda: bm.download("BIOMD0000000012", 3, "x.txt", "stubdl"), bm.BioModelsError,
          "a file in the record but missing from the listing is an error, not NotFound", bm.NotFound)
    stub({"BIOMD0000000012": (200, J, rec(publicationId="BIOMD0000000013"))})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "a record for another curated model is refused")
    stub({"MODEL6615351360": (200, J, rec(publicationId="wrong id"))})
    fails(lambda: bm.model("MODEL6615351360"), bm.BioModelsError, "a submission record with a malformed publication id is refused")
    stub({"BIOMD0000000012": (200, J, rec(history={"revisions": [{"version": 0}]}))})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "a revision 0 in the history is refused")
    stub({"BIOMD0000000012": (200, J, rec(history={"revisions": [None]}))})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "a null revision entry is a BioModelsError")
    stub({"BIOMD0000000012": (200, J, rec(history=None))})
    fails(lambda: bm.model("BIOMD0000000012"), bm.BioModelsError, "a null history is a BioModelsError")
    stub({"model/files/BIOMD0000000012.3": (200, J, b'{"main": [null], "additional": []}')})
    fails(lambda: bm.files("BIOMD0000000012", 3), bm.BioModelsError, "a null file entry is a BioModelsError")
    stub({"MODEL0318407497": (200, J, json.dumps({"name": "MODEL0318407497", "description": bm.UNRELEASED, "format": {},
          "files": {}, "submissionId": "MODEL0318407497"}).encode())})
    fails(lambda: bm.model("MODEL0318407497"), bm.Unreleased, "an unreleased submission is Unreleased, not a record")
    stub({"BIOMD0000000012.4": (200, J, rec(history={"revisions": [{"version": 1}, {"version": 2}, {"version": 3}]}))})
    fails(lambda: bm.model("BIOMD0000000012", 4), bm.BioModelsError, "a pinned revision missing from the history is refused")
    stub({"model/files/BIOMD0000000012.3": (200, J, json.dumps({"main": [{"name": main, "fileSize": "10", "sha256sum": "abc"}], "additional": []}).encode())})
    fails(lambda: bm.files("BIOMD0000000012", 3), bm.BioModelsError, "a file entry without a valid SHA-256 is refused")
    good = {"main": [{"name": main, "fileSize": "5", "sha256sum": hashlib.sha256(b"hello").hexdigest()}], "additional": []}
    good_rec = rec(history={"revisions": [{"version": 1}, {"version": 2}, {"version": 3}]}, files=good)
    stub({"BIOMD0000000012.3": (200, J, good_rec),
          "model/files/BIOMD0000000012.3": (200, J, json.dumps(good).encode()),
          "model/download/BIOMD0000000012.3": (200, "application/xml", b"hellp")})
    os.makedirs("stubdl", exist_ok=True)
    keep = os.path.join("stubdl", f"BIOMD0000000012.3__{main}")
    open(keep, "wb").write(b"older")
    fails(lambda: bm.download("BIOMD0000000012", 3, main, "stubdl"), bm.BioModelsError, "bytes that miss the listed SHA-256 are refused", bm.NotFound)
    check(open(keep, "rb").read() == b"older" and not [x for x in os.listdir("stubdl") if x.startswith(".part-")],
          "a refused download leaves the existing file and no temp file")
    page = lambda off, n, total, ids: (200, J, json.dumps({"hitCount": total, "entries":
        [{"id": i, "source": "biomodels", "fields": {"name": ["m"]}} for i in ids], "facets": []}).encode())
    ids = [f"BIOMD{n:010d}" for n in range(1, 151)]
    stub({"search@0": page(0, 100, 150, ids[:100]), "search@100": page(100, 100, 150, ids[100:])})
    check(len(bm.search("x")) == 150, "two full pages are followed to the exact total")
    stub({"search@0": page(0, 100, 150, ids[:100]), "search@100": page(100, 100, 151, ids[100:])})
    fails(lambda: bm.search("x"), bm.BioModelsError, "a total that changes mid-run is refused")
    stub({"search@0": page(0, 100, 150, ids[:99])})
    fails(lambda: bm.search("x"), bm.BioModelsError, "a short page before the total is refused")
    stub({"search@0": page(0, 100, 150, ids[:100]), "search@100": page(100, 100, 150, ids[99:149])})
    fails(lambda: bm.search("x"), bm.BioModelsError, "a model returned twice is refused")
    stub({"search@0": (400, J, b'{"diagnostics":{"message":"Cannot parse"}}')})
    fails(lambda: bm.search("x"), bm.BioModelsError, "a query EBI Search cannot parse is an error, not no results")
    stub({"search@0": (200, "text/html", b"<html>Request blocked</html>")})
    fails(lambda: bm.search("x"), bm.BioModelsError, "an HTML page instead of search JSON is an error, not no results")
    stub({"search@0": (200, J, json.dumps({"hitCount": 150, "entries": [{"id": i, "source": "other"} for i in ids[:100]]}).encode())})
    fails(lambda: bm.search("x"), bm.BioModelsError, "rows from another EBI Search domain are refused")
    stub({"search@0": page(0, 100, 150, ids[1:100] + ids[:1])})
    fails(lambda: bm.search("x"), bm.BioModelsError, "rows out of id order are refused")
    stub({"search@0": page(0, 100, 150, ids[:99] + ["BIOMD9999999999x"])})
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
check(bm.annotations("l3.xml") == [("model", "m", "bqbiol:is", "http://identifiers.org/go/GO:1", "go:1")], "an SBML L3V2 annotation is read")
open("l3other.xml", "w").write(S.format(about="b"))
check(bm.annotations("l3other.xml") == [], "a description about another resource is skipped, not read as this element's")
N = S.format(about="a").replace('<rdf:li rdf:resource="http://identifiers.org/go/GO:1"/>',
    '<rdf:li rdf:resource="http://identifiers.org/go/GO:1"><bqmodel:isDescribedBy xmlns:bqmodel='
    '"http://biomodels.net/model-qualifiers/"><rdf:Bag><rdf:li rdf:resource="http://identifiers.org/pubmed/1"/>'
    '</rdf:Bag></bqmodel:isDescribedBy></rdf:li>')
open("nested.xml", "w").write(N)
check([r[3] for r in bm.annotations("nested.xml")] == ["http://identifiers.org/go/GO:1"],
      "a qualifier nested inside an rdf:li is not lifted to the element")
open("nores.xml", "w").write(S.format(about="a").replace('<rdf:li rdf:resource="http://identifiers.org/go/GO:1"/>', '<rdf:li/>'))
fails(lambda: bm.annotations("nores.xml"), bm.BioModelsError, "an rdf:li without a resource raises")
open("xmlbase.xml", "w").write(S.format(about="a").replace("<rdf:RDF ", '<rdf:RDF xml:base="http://example.org/other.xml" '))
check(bm.annotations("xmlbase.xml") == [], "an rdf:about resolved against another document's xml:base is skipped")
ANN = ('<annotation><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:bqbiol="http://biomodels.net/biology-qualifiers/">'
       '<rdf:Description rdf:about="#{m}"><bqbiol:is><rdf:Bag><rdf:li rdf:resource="http://identifiers.org/uniprot/{u}"/></rdf:Bag></bqbiol:is>'
       '</rdf:Description></rdf:RDF></annotation>')
IDS = ('<sbml xmlns="http://www.sbml.org/sbml/level3/version2/core" xmlns:fbc="http://www.sbml.org/sbml/level3/version1/fbc/version2" level="3" version="2">'
       '<model id="m"><fbc:listOfGeneProducts>'
       '<fbc:geneProduct fbc:id="g1" metaid="g1m">' + ANN.format(m="g1m", u="P1") + '</fbc:geneProduct>'
       '<fbc:geneProduct fbc:id="g2" metaid="g2m">' + ANN.format(m="g2m", u="P2") + '</fbc:geneProduct>'
       '</fbc:listOfGeneProducts><listOfReactions>'
       '<reaction id="R1"><kineticLaw><listOfLocalParameters><localParameter id="k" metaid="k1">' + ANN.format(m="k1", u="P3") +
       '</localParameter></listOfLocalParameters></kineticLaw></reaction>'
       '<reaction id="R2"><kineticLaw><listOfLocalParameters><localParameter id="k" metaid="k2">' + ANN.format(m="k2", u="P4") +
       '</localParameter></listOfLocalParameters></kineticLaw></reaction>'
       '<reaction metaid="r3">' + ANN.format(m="r3", u="P5") + '</reaction></listOfReactions></model></sbml>')
open("ids.xml", "w").write(IDS)
check([r[1] for r in bm.annotations("ids.xml")] == ["g1", "g2", "R1/k", "R2/k", "sbml/model[1]/listOfReactions[1]/reaction[3]"],
      "fbc:id, reaction-scoped local parameters, and a path for an element with no id keep elements distinct")
open("fakens.xml", "w").write(S.format(about="a").replace("level3/version2/core", "levelfake"))
fails(lambda: bm.annotations("fakens.xml"), bm.BioModelsError, "an unknown SBML namespace raises")
open("notsbml.xml", "w").write('<model xmlns="http://www.sbml.org/sbml/level3/version2/core"/>')
fails(lambda: bm.annotations("notsbml.xml"), bm.BioModelsError, "a file that is not SBML is refused")
print("all checks passed")
TRY_EOF
python3 try_it.py
```

Expected last line: `all checks passed`. Every guard in the helper was removed one at a time
(45 mutations), and each removal makes this block fail.

## Sources

- BioModels terms of use: <https://www.biomodels.org/termsofuse>
- BioModels REST API: <https://www.biomodels.org/docs/>
- EBI Search REST API (the `biomodels` domain): <https://www.ebi.ac.uk/ebisearch/documentation/rest-api>
- Malik-Sheriff RS et al. BioModels — 15 years of sharing computational models in life science.
  *Nucleic Acids Res* 2020;48:D407–D415. PMID 31701150.
- Glont M et al. BioModels: expanding horizons to include more modelling approaches and formats.
  *Nucleic Acids Res* 2018;46:D1248–D1253. PMID 29106614.
- Le Novère N et al. BioModels Database. *Nucleic Acids Res* 2006;34:D689–D691. PMID 16381960.
- Elowitz MB, Leibler S. A synthetic oscillatory network of transcriptional regulators.
  *Nature* 2000;403:335–338. PMID 10659856 (the worked example).
