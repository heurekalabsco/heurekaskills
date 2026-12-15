---
name: bioimage-archive
description: Find and fetch microscopy studies in the EMBL-EBI BioImage Archive (S-BIAD, S-BSST, EMPIAR) — search by text or licence, read each study's licence from its own deposit record, list converted OME-Zarr images, and download single files with size checks
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, microscopy, imaging, ome-zarr, licences]
covers: [bioimage archive, bia, s-biad, s-bsst, empiar, bioimages collection, biostudies, microscopy data, image deposit, ome-zarr, ome-ngff, volume em, light microscopy, electron microscopy, image licence, cc0, cc by, cc by-nc, commercial reuse, suppressed study, rembi, image search, voxel size, embl-ebi]
papers: [PMID:35189131, PMID:34021280, PMID:42984421]
access: [open]
datasets: ["https://beta.bioimagearchive.org/search/v1/search/fts?pagination.page_size=1", "https://beta.bioimagearchive.org/search/v1/search/fts?facet.accession_id=S-BIAD2808&pagination.page_size=2", "https://beta.bioimagearchive.org/search/v1/search/fts/image?facet.accession_id=S-BIAD2808&pagination.page=1&pagination.page_size=2", https://www.ebi.ac.uk/biostudies/api/v1/studies/S-BIAD2808, https://www.ebi.ac.uk/biostudies/api/v1/studies/S-BIAD3975, https://www.ebi.ac.uk/biostudies/api/v1/studies/S-BIAD3236, https://www.ebi.ac.uk/biostudies/api/v1/studies/EMPIAR-10148, "https://www.ebi.ac.uk/biostudies/api/v1/studies/S-BIAD2808/files?offset=0&limit=100", https://www.ebi.ac.uk/biostudies/files/S-BIAD2808/Dataset008_ME2-Stem/split.json, https://livingobjects.ebi.ac.uk/bioimaging-integrator-data/S-BIAD2808/010fcbe0-7726-4ad6-8c4f-f11eb2c4e139/bd33588a-4086-4492-87d3-ae78384372a5.ome.zarr/0/.zattrs, https://livingobjects.ebi.ac.uk/bioimaging-integrator-data/S-BIAD2808/010fcbe0-7726-4ad6-8c4f-f11eb2c4e139/bd33588a-4086-4492-87d3-ae78384372a5.ome.zarr/0/0/.zarray]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: BIA Search API 0.1.0 (beta.bioimagearchive.org, 1,936 studies indexed) and BioStudies API v1 on 2026-12-15 / Python 3.14.6 standard library / macOS
  executed: 5
  unverified: 0
---

# BioImage Archive — microscopy studies, their licences and their files

The [BioImage Archive](https://www.ebi.ac.uk/bioimage-archive/) (BIA) is EMBL-EBI's public
archive for biological images that have no domain-specific home: light and electron
microscopy, volume EM, high-content screens, and the image sets behind papers and AI models.
Studies carry `S-BIAD` accessions (older ones `S-BSST`), and the cryo-EM archive EMPIAR is
indexed alongside them.

Two services matter, and this skill uses both:

- **The deposit record** lives in BioStudies, at `/biostudies/api/v1/studies/{accession}`.
  It is what the submitter filed, licence included, and it is the authority. The
  [`biostudies`](../biostudies/SKILL.md) skill documents that API in full: the record and
  section tree, the `/files` and `/info` routes, the bytes route that redirects to the FTP
  mirror, zipped folders (`isDirectory`), and paging. This skill reuses those routes and does
  not repeat them.
- **The BIA Search API** (`beta.bioimagearchive.org/search`, version 0.1.0) is BIA's own
  index. It adds what BioStudies has no route for: a licence facet across the archive,
  per-image records with dimensions and voxel sizes, and links to images that BIA has
  converted to OME-Zarr.

**How this differs from neighbouring skills.** `biostudies` is the general client for every
BioStudies collection (ArrayExpress, BioImages, journals). This skill is for finding imaging
studies and deciding whether you may reuse them. [`idr`](../idr/SKILL.md) covers the Image
Data Resource, a curated subset of published image studies with OMERO access and per-image
annotations. [`microscopy-quantification`](../microscopy-quantification/SKILL.md) is what to
use once images are on disk: segmentation and measurement.

## Terms of use and licences

Licences are set **per study**, by the submitter. The BIA FAQ: "Some accessions have
individual licenses - these are explicitly stated on the page for that accession. Where no
license is stated, data are available under the EMBL-EBI Terms of Use." Those terms say
EMBL-EBI "imposes no additional restriction on the use of the contributed data than those
provided by the data owner". So a study with no stated licence is not thereby CC0: the owner's
terms are simply unknown. EMPIAR is the exception: its FAQ states that all EMPIAR data is
available under CC0.

The helper reads every licence attribute in the study's own deposit record, on the study and on
each component, with every URL each attribute gives, and classes the result on a closed list:

| Class | Labels | Commercial use | Share adapted material |
|---|---|---|---|
| `open` | CC0, CC BY 2.0–4.0, MIT; EMPIAR by archive policy | yes | yes |
| `share-alike` | CC BY-SA 3.0, CC BY-SA 4.0, CC BY-SA 2.1 JP | yes | yes, under the same licence |
| `no-derivatives` | CC BY-ND | yes, unadapted only | no |
| `non-commercial` | CC BY-NC, CC BY-NC-SA | no | yes, non-commercially |
| `non-commercial-no-derivatives` | CC BY-NC-ND | no | no |
| `check-terms` | any other text | read the study page | |
| `unstated` | no licence anywhere in the deposit | read the study page and contact the submitter | |
| `partial` | licences on some components but none on the study | read the study page | |
| `conflict` | two different licences anywhere in the deposit, or a label and URL that disagree | read the study page | |

`licence()` returns `commercial_ok` and `adaptations_ok`; both are false for the last four
classes, which need a person to read the terms. Attribution is required for every CC BY variant.
Every licence seen in a sample of 40 deposits sat on the study itself, with a matching
creativecommons.org URL.

**The index does not always agree with the deposit.** On 2026-12-15 the search index labelled
S-BIAD3236, S-BIAD1, S-BSST325 and EMPIAR-10148 as CC0 although none of their deposit records
states a licence. For EMPIAR the label is right (archive policy). For the S-BIAD and S-BSST
studies it is an assumption the index makes. In a sample of 80 indexed studies, 6 had this
mismatch; every study that did state a licence matched. `licence()` reports both and sets
`agree` to false when they differ. Use the deposit's class, not the index label.

The BioImages collection in BioStudies (5,402 studies on 2026-12-15) also holds journal image
sets (`S-JCBD`, from the Journal of Cell Biology) under CC BY-NC-SA. Those are not in the
BIA search index, which held 1,936 studies.

## Find studies and their licences

Write the helper once (Python standard library only):

```bash
cat > bia.py <<'PYEOF'
"""BioImage Archive: study search, per-study licences, image records, small downloads. Standard library only."""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

SEARCH = "https://beta.bioimagearchive.org/search/v1"   # BIA Search API 0.1.0 (beta)
BS = "https://www.ebi.ac.uk/biostudies"                  # the deposit records and files
UA = {"User-Agent": "heurekaskills-bioimage-archive/1.0 (python urllib)"}
ACC = re.compile(r"[A-Z][A-Z-]*[0-9]+")   # S-BIAD123, S-BIAD-23, S-BSMS-PGPC1, EMPIAR-10148, EBIA-1
LIMIT = 50_000_000                                        # never read more than this into memory


class BIAError(Exception):
    """The request failed, or the reply was not the documented shape."""

class NotFound(BIAError):
    """The documented not-found reply for exactly the requested accession."""

class Suppressed(BIAError):
    """403 'Study not accessible': the accession exists but is withheld."""


class _HttpsOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl).scheme != "https":
            raise BIAError(f"refusing redirect to non-https {newurl}")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

_opener = urllib.request.build_opener(_HttpsOnly)


def _get(url, limit=LIMIT):
    """(status, content_type, body, final_url). Retries 429 and 5xx; never reads past `limit`."""
    for attempt in range(4):
        try:
            with _opener.open(urllib.request.Request(url, headers=UA), timeout=60) as r:
                clen = r.headers.get("Content-Length")
                if clen is not None and int(clen) > limit:
                    raise BIAError(f"{url}: {clen} bytes is over the {limit}-byte limit")
                body = r.read(limit + 1)
                if len(body) > limit:
                    raise BIAError(f"{url}: body over the {limit}-byte limit")
                if clen is not None and len(body) != int(clen):
                    raise BIAError(f"{url}: got {len(body)} of {clen} bytes")
                return r.status, r.headers.get("Content-Type", ""), body, r.geturl()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                ra = e.headers.get("Retry-After", "")
                time.sleep(min(int(ra), 60) if ra.isdigit() else 2 ** attempt)
                continue
            return e.code, e.headers.get("Content-Type", ""), e.read(65536), url
        except (http.client.HTTPException, OSError) as e:
            if isinstance(e, BIAError) or attempt == 3:
                raise BIAError(f"{url}: {e}") from e
            time.sleep(2 ** attempt)
    raise BIAError(f"{url}: retries exhausted")


def _json(status, ctype, body, url, want=dict):
    if status != 200:
        raise BIAError(f"{url}: HTTP {status}")
    try:
        data = json.loads(body.decode("utf-8-sig"))
    except (UnicodeDecodeError, ValueError) as e:
        raise BIAError(f"{url}: not JSON ({ctype})") from e
    if not isinstance(data, want):
        raise BIAError(f"{url}: expected a JSON {want.__name__}")
    if isinstance(data, dict) and any(k in data for k in ("errorMessage", "error", "detail")):
        raise BIAError(f"{url}: error reply: {str(data)[:200]}")
    return data


def _error_message(body):
    try:
        return json.loads(body.decode("utf-8-sig")).get("errorMessage")
    except (UnicodeDecodeError, ValueError, AttributeError):
        return None


def _check_acc(acc):
    if not isinstance(acc, str) or not ACC.fullmatch(acc):
        raise ValueError(f"not a BioStudies accession: {acc!r}")


# ---------- licences -----------------------------------------------------------------------
# Closed lists. Anything else -- an unknown version, an extra qualifier -- is 'check-terms'.
OPEN = {"CC0", "CC BY 4.0", "CC BY 3.0", "CC BY 2.5", "CC BY 2.0", "MIT"}
SHARE_ALIKE = {"CC BY-SA 4.0", "CC BY-SA 3.0", "CC BY-SA 2.1 JP"}
NO_DERIV = re.compile(r"^CC BY-ND( \d\.\d)?( [A-Z]{2})?$")
NON_COMM = re.compile(r"^CC BY-NC(-SA|-ND)?( \d\.\d)?( [A-Z]{2})?$")
_CC_URL = re.compile(r"^https?://creativecommons\.org/(publicdomain/zero/1\.0|licenses/([a-z-]+)/(\d\.\d)(?:/([a-z]{2}))?)/?(legalcode)?$")
# class -> (commercial use allowed, adapted material may be shared)
RIGHTS = {"open": (True, True), "share-alike": (True, True), "no-derivatives": (True, False),
          "non-commercial": (False, True), "non-commercial-no-derivatives": (False, False)}


def normalise(label):
    """'CC-BY 4.0' -> 'CC BY 4.0'; a creativecommons.org deed URL -> its label; else stripped text."""
    s = " ".join(str(label).split())
    m = _CC_URL.match(s)
    if m:
        if m.group(1).startswith("publicdomain"):
            return "CC0"
        port = f" {m.group(4).upper()}" if m.group(4) else ""
        return f"CC {m.group(2).upper()} {m.group(3)}{port}"
    s = re.sub(r"(?i)^cc[- ]?0$", "CC0", s)
    s = re.sub(r"(?i)^cc[- ]by", "CC BY", s)
    return s


def classify(labels):
    """(class, detail). Classes: open, share-alike, no-derivatives, non-commercial,
    non-commercial-no-derivatives, check-terms, unstated, conflict."""
    found = sorted({normalise(x) for x in labels if str(x).strip()})
    if not found:
        return "unstated", ("the deposit states no licence; the EMBL-EBI Terms of Use add no restriction "
                            "beyond the data owner's, so the owner's terms are unknown -- check before reuse")
    if len(found) > 1:
        return "conflict", f"the deposit states more than one licence: {found}"
    lab = found[0]
    if lab in OPEN:
        return "open", lab
    if lab in SHARE_ALIKE:
        return "share-alike", lab
    if NO_DERIV.match(lab):
        return "no-derivatives", lab
    m = NON_COMM.match(lab)
    if m:
        return ("non-commercial-no-derivatives" if m.group(1) == "-ND" else "non-commercial"), lab
    return "check-terms", lab


def rights(cls):
    """(commercial_ok, adaptations_ok); both False for any class that needs a person to read the terms."""
    return RIGHTS.get(cls, (False, False))


def deposit(acc):
    """The BioStudies deposit record: title and every License attribute (value and URL), as filed."""
    _check_acc(acc)
    url = f"{BS}/api/v1/studies/{acc}"
    st, ct, body, _ = _get(url)
    if st == 403 and _error_message(body) == "Study not accessible":
        raise Suppressed(f"{acc}: withheld (HTTP 403 'Study not accessible')")
    if st == 404 and _error_message(body) == "Study not found":
        raise NotFound(f"{acc}: no such released study")
    rec = _json(st, ct, body, url)
    if rec.get("accno") != acc:
        raise BIAError(f"{url}: record is for {rec.get('accno')!r}")
    licences, title = [], None          # (where, value, [urls]); where = "study" or "component"
    def attrs(attributes, where):
        nonlocal title
        for a in attributes or []:
            if not isinstance(a, dict):
                continue
            name = a.get("name")
            if isinstance(name, str) and name.lower() in ("license", "licence"):
                urls = [q.get("value") for q in a.get("valqual") or [] if isinstance(q, dict) and q.get("name") == "URL"]
                value = a.get("value") if isinstance(a.get("value"), str) and a["value"].strip() else None
                urls = [u for u in urls if isinstance(u, str) and u.strip()]
                if value or urls:          # a blank License attribute states nothing
                    licences.append((where, value, urls))
            if name == "Title" and title is None and isinstance(a.get("value"), str):
                title = a["value"]
    def walk(sec):
        if isinstance(sec, dict):
            attrs(sec.get("attributes"), "component")
            for v in sec.get("subsections") or []:
                walk(v)
        elif isinstance(sec, list):
            for v in sec:
                walk(v)
    attrs(rec.get("attributes"), "study")
    root = rec.get("section")
    if isinstance(root, dict):
        attrs(root.get("attributes"), "study")
        walk(root.get("subsections") or [])
    return {"accession": acc, "title": title, "licences": licences}


def index_record(acc):
    """The BIA search index's study record for exactly `acc`; NotFound if the index does not hold it."""
    _check_acc(acc)
    q = urllib.parse.urlencode({"facet.accession_id": acc, "pagination.page_size": 2})
    url = f"{SEARCH}/search/fts?{q}"
    d = _json(*_get(url)[:3], url)
    hits, total = _hits(d, url)
    if total == 0:
        raise NotFound(f"{acc}: not in the BIA search index")
    if total != 1 or len(hits) != 1 or hits[0].get("accession_id") != acc:
        raise BIAError(f"{url}: expected exactly one record for {acc}")
    return hits[0]


def licence(acc):
    """Licence class from the deposit record (authoritative), with the index's label beside it."""
    dep = deposit(acc)
    study = [x for x in dep["licences"] if x[0] == "study"]
    labels = [v for _, v, urls in dep["licences"] for v in [v, *urls] if v]
    if dep["licences"] and not study:
        cls, detail = "partial", "licences are stated only on some components, not on the study -- read the study page"
        if len({normalise(x) for x in labels}) > 1:
            cls, detail = "conflict", f"components state different licences: {sorted({normalise(x) for x in labels})}"
    else:
        cls, detail = classify(labels)
    basis = "deposit record" if dep["licences"] else "none stated"
    if cls == "unstated" and acc.startswith("EMPIAR-"):
        # EMPIAR's own policy covers every EMPIAR entry: "All data in EMPIAR is freely and publicly
        # available to the global community under the CC0 license" (EMPIAR FAQ).
        cls, detail, basis = "open", "CC0", "archive policy (EMPIAR FAQ)"
    try:
        rec = index_record(acc)
        details = rec.get("licence_details")
        idx = normalise(details["label"]) if isinstance(details, dict) and details.get("label") else None
    except NotFound:
        idx = None
    agree = idx is None or (cls in RIGHTS and idx == detail)
    commercial_ok, adaptations_ok = rights(cls)
    return {"accession": acc, "class": cls, "detail": detail, "basis": basis, "index_label": idx,
            "agree": agree, "commercial_ok": commercial_ok, "adaptations_ok": adaptations_ok}


# ---------- search -------------------------------------------------------------------------
def _hits(d, url):
    h = d.get("hits")
    if not isinstance(h, dict) or not isinstance(h.get("hits"), list) or not isinstance(h.get("total"), dict):
        raise BIAError(f"{url}: no hits block")
    tot = h["total"]
    if tot.get("relation") != "eq" or not isinstance(tot.get("value"), int) or tot["value"] < 0:
        raise BIAError(f"{url}: total is not exact: {tot}")
    out = []
    for x in h["hits"]:
        src = x.get("_source") if isinstance(x, dict) else None
        if not isinstance(src, dict) or not isinstance(src.get("accession_id"), str) or not ACC.fullmatch(src["accession_id"]):
            raise BIAError(f"{url}: a hit without a valid accession_id")
        out.append(src)
    if len(out) > tot["value"]:
        raise BIAError(f"{url}: {len(out)} hits but a total of {tot['value']}")
    return out, tot["value"]


def licence_facets(query=None):
    """(exact study total, {licence label: study count}) from the index, for the archive or a query.
    Studies with no licence label fall in no bucket, so the buckets can sum to less than the total."""
    p = {"pagination.page_size": 1}
    if query:
        p["query"] = query
    url = f"{SEARCH}/search/fts?{urllib.parse.urlencode(p)}"
    d = _json(*_get(url)[:3], url)
    _, total = _hits(d, url)
    try:
        buckets = {b["key"]: b["doc_count"] for b in d["facets"]["licence"]["buckets"]}
    except (KeyError, TypeError) as e:
        raise BIAError(f"{url}: no licence facet") from e
    if sum(buckets.values()) > total:
        raise BIAError(f"{url}: licence buckets sum to more than the {total} studies")
    return total, buckets


def search(query=None, licence_label=None):
    """Every study matching `query` (and an index licence label, if given). Pages 100 at a time."""
    if query is not None and (not isinstance(query, str) or not query.strip()):
        raise ValueError("query must be a non-empty string, or None for every study")
    if licence_label is not None and licence_label not in licence_facets()[1]:
        raise ValueError(f"{licence_label!r} is not a licence label the index uses (an unknown one matches nothing)")
    out, seen, total, page = [], set(), None, 1
    while True:
        p = {"pagination.page": page, "pagination.page_size": 100}
        if query:
            p["query"] = query
        if licence_label:
            p["facet.licence"] = licence_label
        url = f"{SEARCH}/search/fts?{urllib.parse.urlencode(p)}"
        hits, t = _hits(_json(*_get(url)[:3], url), url)
        if total is None:
            total = t
        elif t != total:
            raise BIAError(f"{url}: total changed from {total} to {t} while paging; retry")
        for s in hits:
            if s["accession_id"] in seen:
                raise BIAError(f"{url}: {s['accession_id']} repeated across pages")
            seen.add(s["accession_id"])
            if licence_label:
                lab = (s.get("licence_details") or {}).get("label")
                if lab != licence_label:
                    raise BIAError(f"{url}: {s['accession_id']} carries {lab!r}, not {licence_label!r}")
            out.append(s)
        if len(out) == total:
            return out
        if not hits:
            raise BIAError(f"{url}: ran out of results at {len(out)} of {total}")
        page += 1


def images(acc, max_n=100):
    """Image records for one released study (offset paging only: first 10,000), each with its representations."""
    deposit(acc)                       # a withheld study raises Suppressed, a missing one NotFound
    out, seen, total, page = [], set(), None, 1
    while True:
        p = {"facet.accession_id": acc, "pagination.page": page, "pagination.page_size": 100}
        url = f"{SEARCH}/search/fts/image?{urllib.parse.urlencode(p)}"
        hits, t = _hits(_json(*_get(url)[:3], url), url)
        total = t if total is None else total
        if t != total:
            raise BIAError(f"{url}: total changed while paging; retry")
        if total > 10_000:
            raise BIAError(f"{acc}: {total} images; past 10,000 the API needs cursor paging, which this helper does not do")
        for s in hits:
            if s["accession_id"] != acc:
                raise BIAError(f"{url}: image of {s['accession_id']} in a query for {acc}")
            if not isinstance(s.get("uuid"), str) or not isinstance(s.get("representation"), list):
                raise BIAError(f"{url}: image record without uuid or representations")
            if s["uuid"] in seen:
                raise BIAError(f"{url}: image {s['uuid']} repeated across pages")
            seen.add(s["uuid"])
            out.append(s)
        want = min(total, max_n)
        if len(out) >= want:
            return out[:max_n], total
        if not hits:
            raise BIAError(f"{url}: ran out of images at {len(out)} of {total}")
        page += 1


SPACE_UNITS = {"angstrom", "nanometer", "micrometer", "millimeter", "centimeter", "meter"}
TIME_UNITS = {"millisecond", "second", "minute", "hour"}


def ome_zarr(uri):
    """Axes with units, scale, shape, dtype and chunks of the full-resolution array of a converted
    OME-Zarr image (metadata only)."""
    if not uri.startswith("https://"):
        raise BIAError(f"not an https URI: {uri}")
    url = uri.rstrip("/") + "/.zattrs"
    attrs = _json(*_get(url, limit=1_000_000)[:3], url)
    try:
        ms = attrs["multiscales"][0]
        axes = [(a["name"], a.get("type"), a.get("unit")) for a in ms["axes"]]
        ds = ms["datasets"][0]
        path = ds["path"]
        scale = [t["scale"] for t in ds["coordinateTransformations"] if t.get("type") == "scale"]
    except (KeyError, IndexError, TypeError) as e:
        raise BIAError(f"{url}: no OME multiscales block") from e
    for name, typ, unit in axes:
        if typ == "space" and unit not in SPACE_UNITS:
            raise BIAError(f"{url}: spatial axis {name} has unit {unit!r}")
        if typ == "time" and unit is not None and unit not in TIME_UNITS:
            raise BIAError(f"{url}: time axis {name} has unit {unit!r}")
    if len(scale) != 1 or len(scale[0]) != len(axes) or not all(isinstance(x, (int, float)) and x > 0 for x in scale[0]):
        raise BIAError(f"{url}: expected one positive scale per axis, got {scale!r}")
    url = uri.rstrip("/") + f"/{path}/.zarray"
    arr = _json(*_get(url, limit=1_000_000)[:3], url)
    shape, chunks, dtype = arr.get("shape"), arr.get("chunks"), arr.get("dtype")
    for name, v in (("shape", shape), ("chunks", chunks)):
        if not (isinstance(v, list) and len(v) == len(axes) and all(isinstance(n, int) and n > 0 for n in v)):
            raise BIAError(f"{url}: {name} {v!r} does not match {len(axes)} axes")
    if not isinstance(dtype, str) or not dtype:
        raise BIAError(f"{url}: no dtype")
    return {"axes": [(n, u) for n, _, u in axes], "scale": scale[0], "shape": shape, "dtype": dtype, "chunks": chunks}


# ---------- files --------------------------------------------------------------------------
def file_entry(acc, path):
    """The deposit's own listing entry (size included) for exactly one file path.
    The listing gives no checksum, so a download is checked by size and by where it came from."""
    deposit(acc)                       # resolves, or raises NotFound / Suppressed
    offset, limit, total, seen, found = 0, 100, None, set(), []
    while True:
        url = f"{BS}/api/v1/studies/{acc}/files?{urllib.parse.urlencode({'offset': offset, 'limit': limit})}"
        d = _json(*_get(url)[:3], url)
        items, pag = d.get("items"), d.get("pagination")
        if not isinstance(items, list) or not isinstance(pag, dict) or not isinstance(pag.get("total"), int):
            raise BIAError(f"{url}: not a file listing")
        total = pag["total"] if total is None else total
        if pag["total"] != total:
            raise BIAError(f"{url}: listing changed while paging; retry")
        for x in items:
            if not isinstance(x, dict) or not isinstance(x.get("path"), str):
                raise BIAError(f"{url}: listing entry without a path")
            if x["path"] in seen:
                raise BIAError(f"{url}: {x['path']} listed twice")
            seen.add(x["path"])
            if x["path"] == path:
                found.append(x)
        offset += limit
        if offset >= total or not items:
            break
    if len(seen) != total:
        raise BIAError(f"{acc}: the listing declared {total} files but gave {len(seen)}")
    url = f"{BS}/api/v1/studies/{acc}/info"
    info = _json(*_get(url)[:3], url)
    if info.get("files") != total:
        raise BIAError(f"{acc}: /info counts {info.get('files')!r} files but the listing has {total}")
    if not found:
        raise NotFound(f"{acc}: no file {path!r} among {total} listed")
    e = found[0]
    if e.get("file_owner") != acc or not isinstance(e.get("Size"), int):
        raise BIAError(f"{acc}: listing entry for {path} lacks owner or size")
    return e


def download(acc, path, dest_dir=".", refresh=False):
    """Fetch one file through the deposit's file route; verify its size; cache with a sidecar.
    The cache is checked against its own sidecar, not against the server: a file replaced upstream
    by one of the same size is not noticed. Pass refresh=True to download again regardless."""
    if path.startswith("/") or ".." in path.split("/"):
        raise ValueError(f"refusing path {path!r}")
    size = file_entry(acc, path)["Size"]
    url = f"{BS}/files/{acc}/{urllib.parse.quote(path)}"
    # one directory per exact path, so paths differing only in case never share a file
    key = hashlib.sha256(path.encode("utf-8")).hexdigest()[:16]
    out = os.path.join(dest_dir, acc, key, path.split("/")[-1])
    side = out + ".bia.json"
    if not refresh and os.path.exists(out) and os.path.exists(side):
        try:
            meta = json.load(open(side))
            data = open(out, "rb").read()
            if meta == {"url": url, "size": size, "sha256": hashlib.sha256(data).hexdigest()} and len(data) == size:
                return out
        except (OSError, ValueError):
            pass
    st, ct, body, final = _get(url)
    if st != 200:
        raise BIAError(f"{url}: HTTP {st}")
    fin = urllib.parse.urlsplit(final)
    quoted = urllib.parse.quote(path)
    if not (final == url or (fin.hostname == "ftp.ebi.ac.uk" and fin.path.endswith(f"/{acc}/Files/{quoted}"))):
        raise BIAError(f"{url}: redirected to {final}, which is not this study's copy of the file")
    if "text/html" in ct.lower():
        raise BIAError(f"{url}: got an HTML page ({ct})")
    if len(body) != size:
        raise BIAError(f"{url}: got {len(body)} bytes, the deposit lists {size}")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    for target, payload in ((out, body), (side, json.dumps({"url": url, "size": size, "sha256": hashlib.sha256(body).hexdigest()}).encode())):
        fd, tmp = tempfile.mkstemp(dir=os.path.dirname(out), prefix=".part-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(payload)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return out
PYEOF
python3 -c "import bia; print('bia.py ready')"
```

Search, count by licence, and read each study's licence from its deposit:

```python
import bia

total, facets = bia.licence_facets()
print(total, "studies in the index;", sum(facets.values()), "carry a licence label:", facets)

hits = bia.search("mitochondria")
print(len(hits), "studies match 'mitochondria'")
for s in hits[:5]:
    r = bia.licence(s["accession_id"])
    flag = "" if r["agree"] else f"   <- the index says {r['index_label']}"
    print(f"{s['accession_id']:12} {r['class']:15} {r['detail'][:20]:20} commercial={r['commercial_ok']} adapt={r['adaptations_ok']}{flag}")

for acc in ("S-BIAD3236", "EMPIAR-10148"):
    r = bia.licence(acc)
    print(acc, r["class"], "| basis:", r["basis"], "| index label:", r["index_label"])

for acc in ("S-BIAD1499", "S-BIAD99999999"):
    try:
        bia.licence(acc)
    except bia.BIAError as e:
        print(type(e).__name__, "-", e)
```

On 2026-12-15 this printed 1,936 indexed studies, all 1,936 with a licence label (CC0 1,418; CC BY 4.0 483; CC BY-SA 3.0 23;
CC BY-NC 4.0 7; one each of CC BY 3.0, CC BY-NC-ND 4.0, CC BY-NC-SA 3.0, CC BY-SA 2.1 JP and
MIT; studies without a label fall in no bucket, so the two numbers can differ), 29 studies for
`mitochondria` whose first five were all `open` (S-BIAD2808, S-BIAD2344
and S-BIAD969 CC0; S-BIAD955 and S-BIAD712 CC BY 4.0), S-BIAD3236 as `unstated` although the
index says CC0, EMPIAR-10148 as `open` by archive policy, S-BIAD1499 as `Suppressed`, and
S-BIAD99999999 as `NotFound`.

Points that change the answer:

- **An error inside a 200 reply is an error.** Any reply carrying `errorMessage`, `error` or
  `detail` raises, so a failed lookup never reads as "no licence" (or as CC0 for EMPIAR).
- **A suppressed study is not missing.** BioStudies answers 403 with `{"errorMessage":
  "Study not accessible"}` for a study that exists but is withheld, such as S-BIAD1499, and 404
  with `"Study not found"` for one that does not exist. The helper raises `Suppressed` and
  `NotFound` for exactly those replies, and `BIAError` for any other failure.
- **`query=*` is not a wildcard.** It matches one study. Leave `query` out to get everything.
- **An unknown licence label matches nothing silently.** `facet.licence=NOPE` answers 200 with
  zero hits, so `search()` refuses a label the licence facet does not list.
- **Page size is capped at 100**, and a page past the end answers 200 with no hits. `search()`
  pages until it holds the reported total, and fails if the total changes, a study repeats or
  the hits run out early.
- **Accession formats vary.** The index holds `S-BIAD4308`, `S-BIAD-23`, `S-BSST325`,
  `S-BSMS-PGPC1`, `EMPIAR-10148` and `EBIA-1` (the last has no BioStudies record).

## Images and converted OME-Zarr

The image search returns one record per image, with each representation BIA holds: the
submitted file and, for many studies, an OME-Zarr conversion that can be read in chunks over
HTTPS without downloading the whole image.

```python
import bia

ims, total = bia.images("S-BIAD2808", max_n=3)
print(total, "image records in S-BIAD2808; first three:")
for im in ims:
    for rep in im["representation"]:
        dims = "x".join(str(rep.get(k)) for k in ("size_x", "size_y", "size_z"))
        print(f"  {im['uuid'][:8]}  {rep['image_format']:10} {rep['total_size_in_bytes']:>11,} B  {dims}  voxel_x={rep.get('voxel_physical_size_x')}")

zarr = [r for r in ims[0]["representation"] if r["image_format"] == ".ome.zarr"][0]
meta = bia.ome_zarr(zarr["file_uri"][0])
print("OME-Zarr axes:", meta["axes"], "scale:", meta["scale"])
print("shape", meta["shape"], "dtype", meta["dtype"], "chunks", meta["chunks"])
```

On 2026-12-15 S-BIAD2808 had 90 image records. The first was a submitted `.nii` of
100,000,352 bytes with a 131,268,352-byte OME-Zarr conversion of 1000×1000×100 voxels; the
OME-Zarr axes were `t, c, z, y, x` (z, y and x in `millimeter`), scale `[1, 1, 30, 8, 8]`, shape
`[1, 1, 100, 1000, 1000]`, `|u1`, chunked one plane at a time. `ome_zarr()` refuses a spatial
axis without a length unit, a scale that does not cover every axis, and an array without a
shape, chunks or dtype matching the axes.

- **Check the voxel units against the paper.** For that image the index's voxel size is 0.008
  with no unit in the API schema, while the OME-Zarr `.zattrs` gives a scale of 8.0 in
  `millimeter`, converted from a NIfTI header. Neither is a reliable physical size on its own.
- **The licence is on the study, not the image.** Image records carry `licence: null`; take
  the licence from `licence()` for the study.
- **`images()` checks the study first**, so a withheld study raises `Suppressed` instead of
  returning no images. It pages until it holds the reported total (or `max_n`), and fails on an
  early empty page or a repeated image UUID.
- **`images()` reads at most 10,000 records.** Past that the API switches to cursor paging,
  which the helper does not implement; it raises instead of returning a partial list.
- `ome_zarr()` reads only the two small metadata files. To read pixels, open the same URI
  with `zarr` or `ome-zarr-py`.

## Get the files

Download single files through the deposit's file route. `download()` looks the path up in the
study's own file listing first (the whole listing, so a short listing is an error rather than
"no such file"), so it knows the expected size. It then fetches the file; BioStudies redirects to
the EBI FTP mirror over HTTPS, and the helper requires the final URL to be this study's copy of
this path. It refuses an HTML page or a size mismatch, writes through a temporary file, and keeps
a sidecar with the URL, size and SHA-256 so a repeat call reuses only a copy whose bytes still
hash the same. The listing gives no checksum, so the first download is checked by size and
source only. Files are stored as `{acc}/{hash of the exact path}/{file name}`, so two archive
paths that differ only in case never share a file on case-insensitive disks.

- **The cache is not checked against the server.** A file the archive replaces with one of the
  same size is not noticed; pass `refresh=True` to download again.
- **The listing is checked against `/info`.** Before a path is reported missing, the listing must
  hold as many entries as it declares and as `/info` counts.

```python
import json, bia

print(bia.file_entry("S-BIAD2808", "Dataset008_ME2-Stem/split.json"))
path = bia.download("S-BIAD2808", "Dataset008_ME2-Stem/split.json", "bia_files")
print(path, json.load(open(path)))
# the cache is not checked against the server; pass refresh=True to download again
```

On 2026-12-15 this listed `split.json` at 193 bytes, owned by S-BIAD2808 in section
`StudyComponent-8`, and the file held one train, one validation and one test case.

- **Check sizes before you fetch.** Image files in this archive run from megabytes to tens of
  gigabytes (S-BIAD1 has 6,784 files, most around 840 MB). The helper reads at most 50 MB into
  memory and refuses anything larger. For large files and whole studies, use the FTP mirror
  that the `biostudies` skill's `/info` route returns, with `wget -c` or Aspera.
- **Zipped folders** appear in listings with `isDirectory` true; see the `biostudies` skill.
- **Cite the study.** Every study page lists its DOI and the paper it supports; CC BY and
  CC BY-SA require attribution to the submitters.

## Joining to other skills

- [`biostudies`](../biostudies/SKILL.md) — the full deposit record, section tree and FTP
  listings for the same accessions.
- [`idr`](../idr/SKILL.md) — curated image studies with OMERO access; some IDR studies also
  have BIA accessions.
- [`microscopy-quantification`](../microscopy-quantification/SKILL.md) — segment and measure
  the images once they are local.

## Try it

**Data:** the live BIA Search API and BioStudies records for S-BIAD2808 (CC0), S-BIAD3975
(CC BY-NC 4.0), S-BIAD3236 (no stated licence), EMPIAR-10148, the withheld S-BIAD1499 and the
non-existent S-BIAD99999999, and the 193-byte file `Dataset008_ME2-Stem/split.json` from
S-BIAD2808 (CC0). **Run:** the block writes its own copy of the helper in a fresh directory
and checks it; it takes about a minute. **Expect:** the invariants below hold across
releases; the dated counts are observed values, and a change there is drift to investigate,
not a failure.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > bia.py <<'PYEOF'
"""BioImage Archive: study search, per-study licences, image records, small downloads. Standard library only."""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

SEARCH = "https://beta.bioimagearchive.org/search/v1"   # BIA Search API 0.1.0 (beta)
BS = "https://www.ebi.ac.uk/biostudies"                  # the deposit records and files
UA = {"User-Agent": "heurekaskills-bioimage-archive/1.0 (python urllib)"}
ACC = re.compile(r"[A-Z][A-Z-]*[0-9]+")   # S-BIAD123, S-BIAD-23, S-BSMS-PGPC1, EMPIAR-10148, EBIA-1
LIMIT = 50_000_000                                        # never read more than this into memory


class BIAError(Exception):
    """The request failed, or the reply was not the documented shape."""

class NotFound(BIAError):
    """The documented not-found reply for exactly the requested accession."""

class Suppressed(BIAError):
    """403 'Study not accessible': the accession exists but is withheld."""


class _HttpsOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl).scheme != "https":
            raise BIAError(f"refusing redirect to non-https {newurl}")
        return super().redirect_request(req, fp, code, msg, headers, newurl)

_opener = urllib.request.build_opener(_HttpsOnly)


def _get(url, limit=LIMIT):
    """(status, content_type, body, final_url). Retries 429 and 5xx; never reads past `limit`."""
    for attempt in range(4):
        try:
            with _opener.open(urllib.request.Request(url, headers=UA), timeout=60) as r:
                clen = r.headers.get("Content-Length")
                if clen is not None and int(clen) > limit:
                    raise BIAError(f"{url}: {clen} bytes is over the {limit}-byte limit")
                body = r.read(limit + 1)
                if len(body) > limit:
                    raise BIAError(f"{url}: body over the {limit}-byte limit")
                if clen is not None and len(body) != int(clen):
                    raise BIAError(f"{url}: got {len(body)} of {clen} bytes")
                return r.status, r.headers.get("Content-Type", ""), body, r.geturl()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                ra = e.headers.get("Retry-After", "")
                time.sleep(min(int(ra), 60) if ra.isdigit() else 2 ** attempt)
                continue
            return e.code, e.headers.get("Content-Type", ""), e.read(65536), url
        except (http.client.HTTPException, OSError) as e:
            if isinstance(e, BIAError) or attempt == 3:
                raise BIAError(f"{url}: {e}") from e
            time.sleep(2 ** attempt)
    raise BIAError(f"{url}: retries exhausted")


def _json(status, ctype, body, url, want=dict):
    if status != 200:
        raise BIAError(f"{url}: HTTP {status}")
    try:
        data = json.loads(body.decode("utf-8-sig"))
    except (UnicodeDecodeError, ValueError) as e:
        raise BIAError(f"{url}: not JSON ({ctype})") from e
    if not isinstance(data, want):
        raise BIAError(f"{url}: expected a JSON {want.__name__}")
    if isinstance(data, dict) and any(k in data for k in ("errorMessage", "error", "detail")):
        raise BIAError(f"{url}: error reply: {str(data)[:200]}")
    return data


def _error_message(body):
    try:
        return json.loads(body.decode("utf-8-sig")).get("errorMessage")
    except (UnicodeDecodeError, ValueError, AttributeError):
        return None


def _check_acc(acc):
    if not isinstance(acc, str) or not ACC.fullmatch(acc):
        raise ValueError(f"not a BioStudies accession: {acc!r}")


# ---------- licences -----------------------------------------------------------------------
# Closed lists. Anything else -- an unknown version, an extra qualifier -- is 'check-terms'.
OPEN = {"CC0", "CC BY 4.0", "CC BY 3.0", "CC BY 2.5", "CC BY 2.0", "MIT"}
SHARE_ALIKE = {"CC BY-SA 4.0", "CC BY-SA 3.0", "CC BY-SA 2.1 JP"}
NO_DERIV = re.compile(r"^CC BY-ND( \d\.\d)?( [A-Z]{2})?$")
NON_COMM = re.compile(r"^CC BY-NC(-SA|-ND)?( \d\.\d)?( [A-Z]{2})?$")
_CC_URL = re.compile(r"^https?://creativecommons\.org/(publicdomain/zero/1\.0|licenses/([a-z-]+)/(\d\.\d)(?:/([a-z]{2}))?)/?(legalcode)?$")
# class -> (commercial use allowed, adapted material may be shared)
RIGHTS = {"open": (True, True), "share-alike": (True, True), "no-derivatives": (True, False),
          "non-commercial": (False, True), "non-commercial-no-derivatives": (False, False)}


def normalise(label):
    """'CC-BY 4.0' -> 'CC BY 4.0'; a creativecommons.org deed URL -> its label; else stripped text."""
    s = " ".join(str(label).split())
    m = _CC_URL.match(s)
    if m:
        if m.group(1).startswith("publicdomain"):
            return "CC0"
        port = f" {m.group(4).upper()}" if m.group(4) else ""
        return f"CC {m.group(2).upper()} {m.group(3)}{port}"
    s = re.sub(r"(?i)^cc[- ]?0$", "CC0", s)
    s = re.sub(r"(?i)^cc[- ]by", "CC BY", s)
    return s


def classify(labels):
    """(class, detail). Classes: open, share-alike, no-derivatives, non-commercial,
    non-commercial-no-derivatives, check-terms, unstated, conflict."""
    found = sorted({normalise(x) for x in labels if str(x).strip()})
    if not found:
        return "unstated", ("the deposit states no licence; the EMBL-EBI Terms of Use add no restriction "
                            "beyond the data owner's, so the owner's terms are unknown -- check before reuse")
    if len(found) > 1:
        return "conflict", f"the deposit states more than one licence: {found}"
    lab = found[0]
    if lab in OPEN:
        return "open", lab
    if lab in SHARE_ALIKE:
        return "share-alike", lab
    if NO_DERIV.match(lab):
        return "no-derivatives", lab
    m = NON_COMM.match(lab)
    if m:
        return ("non-commercial-no-derivatives" if m.group(1) == "-ND" else "non-commercial"), lab
    return "check-terms", lab


def rights(cls):
    """(commercial_ok, adaptations_ok); both False for any class that needs a person to read the terms."""
    return RIGHTS.get(cls, (False, False))


def deposit(acc):
    """The BioStudies deposit record: title and every License attribute (value and URL), as filed."""
    _check_acc(acc)
    url = f"{BS}/api/v1/studies/{acc}"
    st, ct, body, _ = _get(url)
    if st == 403 and _error_message(body) == "Study not accessible":
        raise Suppressed(f"{acc}: withheld (HTTP 403 'Study not accessible')")
    if st == 404 and _error_message(body) == "Study not found":
        raise NotFound(f"{acc}: no such released study")
    rec = _json(st, ct, body, url)
    if rec.get("accno") != acc:
        raise BIAError(f"{url}: record is for {rec.get('accno')!r}")
    licences, title = [], None          # (where, value, [urls]); where = "study" or "component"
    def attrs(attributes, where):
        nonlocal title
        for a in attributes or []:
            if not isinstance(a, dict):
                continue
            name = a.get("name")
            if isinstance(name, str) and name.lower() in ("license", "licence"):
                urls = [q.get("value") for q in a.get("valqual") or [] if isinstance(q, dict) and q.get("name") == "URL"]
                value = a.get("value") if isinstance(a.get("value"), str) and a["value"].strip() else None
                urls = [u for u in urls if isinstance(u, str) and u.strip()]
                if value or urls:          # a blank License attribute states nothing
                    licences.append((where, value, urls))
            if name == "Title" and title is None and isinstance(a.get("value"), str):
                title = a["value"]
    def walk(sec):
        if isinstance(sec, dict):
            attrs(sec.get("attributes"), "component")
            for v in sec.get("subsections") or []:
                walk(v)
        elif isinstance(sec, list):
            for v in sec:
                walk(v)
    attrs(rec.get("attributes"), "study")
    root = rec.get("section")
    if isinstance(root, dict):
        attrs(root.get("attributes"), "study")
        walk(root.get("subsections") or [])
    return {"accession": acc, "title": title, "licences": licences}


def index_record(acc):
    """The BIA search index's study record for exactly `acc`; NotFound if the index does not hold it."""
    _check_acc(acc)
    q = urllib.parse.urlencode({"facet.accession_id": acc, "pagination.page_size": 2})
    url = f"{SEARCH}/search/fts?{q}"
    d = _json(*_get(url)[:3], url)
    hits, total = _hits(d, url)
    if total == 0:
        raise NotFound(f"{acc}: not in the BIA search index")
    if total != 1 or len(hits) != 1 or hits[0].get("accession_id") != acc:
        raise BIAError(f"{url}: expected exactly one record for {acc}")
    return hits[0]


def licence(acc):
    """Licence class from the deposit record (authoritative), with the index's label beside it."""
    dep = deposit(acc)
    study = [x for x in dep["licences"] if x[0] == "study"]
    labels = [v for _, v, urls in dep["licences"] for v in [v, *urls] if v]
    if dep["licences"] and not study:
        cls, detail = "partial", "licences are stated only on some components, not on the study -- read the study page"
        if len({normalise(x) for x in labels}) > 1:
            cls, detail = "conflict", f"components state different licences: {sorted({normalise(x) for x in labels})}"
    else:
        cls, detail = classify(labels)
    basis = "deposit record" if dep["licences"] else "none stated"
    if cls == "unstated" and acc.startswith("EMPIAR-"):
        # EMPIAR's own policy covers every EMPIAR entry: "All data in EMPIAR is freely and publicly
        # available to the global community under the CC0 license" (EMPIAR FAQ).
        cls, detail, basis = "open", "CC0", "archive policy (EMPIAR FAQ)"
    try:
        rec = index_record(acc)
        details = rec.get("licence_details")
        idx = normalise(details["label"]) if isinstance(details, dict) and details.get("label") else None
    except NotFound:
        idx = None
    agree = idx is None or (cls in RIGHTS and idx == detail)
    commercial_ok, adaptations_ok = rights(cls)
    return {"accession": acc, "class": cls, "detail": detail, "basis": basis, "index_label": idx,
            "agree": agree, "commercial_ok": commercial_ok, "adaptations_ok": adaptations_ok}


# ---------- search -------------------------------------------------------------------------
def _hits(d, url):
    h = d.get("hits")
    if not isinstance(h, dict) or not isinstance(h.get("hits"), list) or not isinstance(h.get("total"), dict):
        raise BIAError(f"{url}: no hits block")
    tot = h["total"]
    if tot.get("relation") != "eq" or not isinstance(tot.get("value"), int) or tot["value"] < 0:
        raise BIAError(f"{url}: total is not exact: {tot}")
    out = []
    for x in h["hits"]:
        src = x.get("_source") if isinstance(x, dict) else None
        if not isinstance(src, dict) or not isinstance(src.get("accession_id"), str) or not ACC.fullmatch(src["accession_id"]):
            raise BIAError(f"{url}: a hit without a valid accession_id")
        out.append(src)
    if len(out) > tot["value"]:
        raise BIAError(f"{url}: {len(out)} hits but a total of {tot['value']}")
    return out, tot["value"]


def licence_facets(query=None):
    """(exact study total, {licence label: study count}) from the index, for the archive or a query.
    Studies with no licence label fall in no bucket, so the buckets can sum to less than the total."""
    p = {"pagination.page_size": 1}
    if query:
        p["query"] = query
    url = f"{SEARCH}/search/fts?{urllib.parse.urlencode(p)}"
    d = _json(*_get(url)[:3], url)
    _, total = _hits(d, url)
    try:
        buckets = {b["key"]: b["doc_count"] for b in d["facets"]["licence"]["buckets"]}
    except (KeyError, TypeError) as e:
        raise BIAError(f"{url}: no licence facet") from e
    if sum(buckets.values()) > total:
        raise BIAError(f"{url}: licence buckets sum to more than the {total} studies")
    return total, buckets


def search(query=None, licence_label=None):
    """Every study matching `query` (and an index licence label, if given). Pages 100 at a time."""
    if query is not None and (not isinstance(query, str) or not query.strip()):
        raise ValueError("query must be a non-empty string, or None for every study")
    if licence_label is not None and licence_label not in licence_facets()[1]:
        raise ValueError(f"{licence_label!r} is not a licence label the index uses (an unknown one matches nothing)")
    out, seen, total, page = [], set(), None, 1
    while True:
        p = {"pagination.page": page, "pagination.page_size": 100}
        if query:
            p["query"] = query
        if licence_label:
            p["facet.licence"] = licence_label
        url = f"{SEARCH}/search/fts?{urllib.parse.urlencode(p)}"
        hits, t = _hits(_json(*_get(url)[:3], url), url)
        if total is None:
            total = t
        elif t != total:
            raise BIAError(f"{url}: total changed from {total} to {t} while paging; retry")
        for s in hits:
            if s["accession_id"] in seen:
                raise BIAError(f"{url}: {s['accession_id']} repeated across pages")
            seen.add(s["accession_id"])
            if licence_label:
                lab = (s.get("licence_details") or {}).get("label")
                if lab != licence_label:
                    raise BIAError(f"{url}: {s['accession_id']} carries {lab!r}, not {licence_label!r}")
            out.append(s)
        if len(out) == total:
            return out
        if not hits:
            raise BIAError(f"{url}: ran out of results at {len(out)} of {total}")
        page += 1


def images(acc, max_n=100):
    """Image records for one released study (offset paging only: first 10,000), each with its representations."""
    deposit(acc)                       # a withheld study raises Suppressed, a missing one NotFound
    out, seen, total, page = [], set(), None, 1
    while True:
        p = {"facet.accession_id": acc, "pagination.page": page, "pagination.page_size": 100}
        url = f"{SEARCH}/search/fts/image?{urllib.parse.urlencode(p)}"
        hits, t = _hits(_json(*_get(url)[:3], url), url)
        total = t if total is None else total
        if t != total:
            raise BIAError(f"{url}: total changed while paging; retry")
        if total > 10_000:
            raise BIAError(f"{acc}: {total} images; past 10,000 the API needs cursor paging, which this helper does not do")
        for s in hits:
            if s["accession_id"] != acc:
                raise BIAError(f"{url}: image of {s['accession_id']} in a query for {acc}")
            if not isinstance(s.get("uuid"), str) or not isinstance(s.get("representation"), list):
                raise BIAError(f"{url}: image record without uuid or representations")
            if s["uuid"] in seen:
                raise BIAError(f"{url}: image {s['uuid']} repeated across pages")
            seen.add(s["uuid"])
            out.append(s)
        want = min(total, max_n)
        if len(out) >= want:
            return out[:max_n], total
        if not hits:
            raise BIAError(f"{url}: ran out of images at {len(out)} of {total}")
        page += 1


SPACE_UNITS = {"angstrom", "nanometer", "micrometer", "millimeter", "centimeter", "meter"}
TIME_UNITS = {"millisecond", "second", "minute", "hour"}


def ome_zarr(uri):
    """Axes with units, scale, shape, dtype and chunks of the full-resolution array of a converted
    OME-Zarr image (metadata only)."""
    if not uri.startswith("https://"):
        raise BIAError(f"not an https URI: {uri}")
    url = uri.rstrip("/") + "/.zattrs"
    attrs = _json(*_get(url, limit=1_000_000)[:3], url)
    try:
        ms = attrs["multiscales"][0]
        axes = [(a["name"], a.get("type"), a.get("unit")) for a in ms["axes"]]
        ds = ms["datasets"][0]
        path = ds["path"]
        scale = [t["scale"] for t in ds["coordinateTransformations"] if t.get("type") == "scale"]
    except (KeyError, IndexError, TypeError) as e:
        raise BIAError(f"{url}: no OME multiscales block") from e
    for name, typ, unit in axes:
        if typ == "space" and unit not in SPACE_UNITS:
            raise BIAError(f"{url}: spatial axis {name} has unit {unit!r}")
        if typ == "time" and unit is not None and unit not in TIME_UNITS:
            raise BIAError(f"{url}: time axis {name} has unit {unit!r}")
    if len(scale) != 1 or len(scale[0]) != len(axes) or not all(isinstance(x, (int, float)) and x > 0 for x in scale[0]):
        raise BIAError(f"{url}: expected one positive scale per axis, got {scale!r}")
    url = uri.rstrip("/") + f"/{path}/.zarray"
    arr = _json(*_get(url, limit=1_000_000)[:3], url)
    shape, chunks, dtype = arr.get("shape"), arr.get("chunks"), arr.get("dtype")
    for name, v in (("shape", shape), ("chunks", chunks)):
        if not (isinstance(v, list) and len(v) == len(axes) and all(isinstance(n, int) and n > 0 for n in v)):
            raise BIAError(f"{url}: {name} {v!r} does not match {len(axes)} axes")
    if not isinstance(dtype, str) or not dtype:
        raise BIAError(f"{url}: no dtype")
    return {"axes": [(n, u) for n, _, u in axes], "scale": scale[0], "shape": shape, "dtype": dtype, "chunks": chunks}


# ---------- files --------------------------------------------------------------------------
def file_entry(acc, path):
    """The deposit's own listing entry (size included) for exactly one file path.
    The listing gives no checksum, so a download is checked by size and by where it came from."""
    deposit(acc)                       # resolves, or raises NotFound / Suppressed
    offset, limit, total, seen, found = 0, 100, None, set(), []
    while True:
        url = f"{BS}/api/v1/studies/{acc}/files?{urllib.parse.urlencode({'offset': offset, 'limit': limit})}"
        d = _json(*_get(url)[:3], url)
        items, pag = d.get("items"), d.get("pagination")
        if not isinstance(items, list) or not isinstance(pag, dict) or not isinstance(pag.get("total"), int):
            raise BIAError(f"{url}: not a file listing")
        total = pag["total"] if total is None else total
        if pag["total"] != total:
            raise BIAError(f"{url}: listing changed while paging; retry")
        for x in items:
            if not isinstance(x, dict) or not isinstance(x.get("path"), str):
                raise BIAError(f"{url}: listing entry without a path")
            if x["path"] in seen:
                raise BIAError(f"{url}: {x['path']} listed twice")
            seen.add(x["path"])
            if x["path"] == path:
                found.append(x)
        offset += limit
        if offset >= total or not items:
            break
    if len(seen) != total:
        raise BIAError(f"{acc}: the listing declared {total} files but gave {len(seen)}")
    url = f"{BS}/api/v1/studies/{acc}/info"
    info = _json(*_get(url)[:3], url)
    if info.get("files") != total:
        raise BIAError(f"{acc}: /info counts {info.get('files')!r} files but the listing has {total}")
    if not found:
        raise NotFound(f"{acc}: no file {path!r} among {total} listed")
    e = found[0]
    if e.get("file_owner") != acc or not isinstance(e.get("Size"), int):
        raise BIAError(f"{acc}: listing entry for {path} lacks owner or size")
    return e


def download(acc, path, dest_dir=".", refresh=False):
    """Fetch one file through the deposit's file route; verify its size; cache with a sidecar.
    The cache is checked against its own sidecar, not against the server: a file replaced upstream
    by one of the same size is not noticed. Pass refresh=True to download again regardless."""
    if path.startswith("/") or ".." in path.split("/"):
        raise ValueError(f"refusing path {path!r}")
    size = file_entry(acc, path)["Size"]
    url = f"{BS}/files/{acc}/{urllib.parse.quote(path)}"
    # one directory per exact path, so paths differing only in case never share a file
    key = hashlib.sha256(path.encode("utf-8")).hexdigest()[:16]
    out = os.path.join(dest_dir, acc, key, path.split("/")[-1])
    side = out + ".bia.json"
    if not refresh and os.path.exists(out) and os.path.exists(side):
        try:
            meta = json.load(open(side))
            data = open(out, "rb").read()
            if meta == {"url": url, "size": size, "sha256": hashlib.sha256(data).hexdigest()} and len(data) == size:
                return out
        except (OSError, ValueError):
            pass
    st, ct, body, final = _get(url)
    if st != 200:
        raise BIAError(f"{url}: HTTP {st}")
    fin = urllib.parse.urlsplit(final)
    quoted = urllib.parse.quote(path)
    if not (final == url or (fin.hostname == "ftp.ebi.ac.uk" and fin.path.endswith(f"/{acc}/Files/{quoted}"))):
        raise BIAError(f"{url}: redirected to {final}, which is not this study's copy of the file")
    if "text/html" in ct.lower():
        raise BIAError(f"{url}: got an HTML page ({ct})")
    if len(body) != size:
        raise BIAError(f"{url}: got {len(body)} bytes, the deposit lists {size}")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    for target, payload in ((out, body), (side, json.dumps({"url": url, "size": size, "sha256": hashlib.sha256(body).hexdigest()}).encode())):
        fd, tmp = tempfile.mkstemp(dir=os.path.dirname(out), prefix=".part-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(payload)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return out
PYEOF
python3 - <<'PYEOF'
import json, os, tempfile, urllib.parse, urllib.request, bia

def ok(msg): print("ok  ", msg)
def check(cond, msg):
    if not cond:
        raise SystemExit(f"FAIL: {msg}")
    ok(msg)

# 1. licences come from each study's own deposit record
r = bia.licence("S-BIAD2808")
check(r["class"] == "open" and r["detail"] == "CC0" and r["basis"] == "deposit record" and r["index_label"] == "CC0"
      and r["agree"] and r["commercial_ok"] and r["adaptations_ok"], "S-BIAD2808: CC0 in the deposit and the index")
r = bia.licence("S-BIAD3975")
check(r["class"] == "non-commercial" and r["detail"] == "CC BY-NC 4.0" and not r["commercial_ok"] and r["adaptations_ok"],
      "S-BIAD3975: CC BY-NC 4.0, no commercial use")
r = bia.licence("S-BIAD3236")
check(r["class"] == "unstated" and r["basis"] == "none stated" and r["index_label"] == "CC0"
      and not r["agree"] and not r["commercial_ok"], "S-BIAD3236: no licence in the deposit although the index shows CC0")
r = bia.licence("EMPIAR-10148")
check(r["class"] == "open" and r["detail"] == "CC0" and r["basis"].startswith("archive policy"), "EMPIAR-10148: CC0 by EMPIAR's archive policy")

# 2. withheld and missing studies are distinct errors, never 'no licence'
for acc, exc in (("S-BIAD1499", bia.Suppressed), ("S-BIAD99999999", bia.NotFound)):
    try:
        bia.licence(acc)
        raise SystemExit(f"FAIL: {acc} raised nothing")
    except bia.BIAError as e:
        check(type(e) is exc, f"{acc} -> {exc.__name__}")
try:
    bia.images("S-BIAD1499")
    raise SystemExit("FAIL: images() of a withheld study returned")
except bia.Suppressed:
    ok("images() of S-BIAD1499 -> Suppressed, not an empty list")

# 3. search by licence: complete, every hit carries the label, an unknown label refused
total, facets = bia.licence_facets()
check(total > 1500 and sum(facets.values()) <= total and facets.get("CC0", 0) > facets.get("CC BY 4.0", 0) > 0,
      f"index: {total} studies, {sum(facets.values())} with a licence label")
nc = bia.search(licence_label="CC BY-NC 4.0")
check(len(nc) == facets["CC BY-NC 4.0"] and "S-BIAD3975" in {s["accession_id"] for s in nc}, f"{len(nc)} CC BY-NC 4.0 studies, S-BIAD3975 among them")
try:
    bia.search(licence_label="CC BY 4.0 (academic)")
    raise SystemExit("FAIL: unknown licence label accepted")
except ValueError:
    ok("an unknown licence label is refused, not answered with 0 studies")
mito = bia.search("mitochondria")
check("S-BIAD2808" in {s["accession_id"] for s in mito}, f"'mitochondria' finds {len(mito)} studies, S-BIAD2808 among them")

# 4. images: the converted OME-Zarr's array matches the record, with spatial units and scale
ims, n = bia.images("S-BIAD2808", max_n=2)
check(n >= 1 and len(ims) == 2 and all(i["accession_id"] == "S-BIAD2808" for i in ims), f"S-BIAD2808 has {n} image records")
z = [rep for rep in ims[0]["representation"] if rep["image_format"] == ".ome.zarr"][0]
meta = bia.ome_zarr(z["file_uri"][0])
check(meta["axes"] == [("t", "second"), ("c", None), ("z", "millimeter"), ("y", "millimeter"), ("x", "millimeter")]
      and meta["shape"] == [z["size_t"], z["size_c"], z["size_z"], z["size_y"], z["size_x"]]
      and meta["scale"] == [1.0, 1.0, 30.0, 8.0, 8.0] and meta["dtype"] == "|u1" and meta["chunks"] == [1, 1, 1, 1000, 1000],
      f"OME-Zarr: axes t,c,z,y,x in millimetres, scale {meta['scale']}, shape {meta['shape']} as the record gives")

# 5. a small file through the deposit's file route, checked against the listed size, then cached
d = tempfile.mkdtemp()
p = bia.download("S-BIAD2808", "Dataset008_ME2-Stem/split.json", d)
data = json.load(open(p))
check(os.path.getsize(p) == 193 and data == [{"train": ["me2-stem_train01"], "val": ["me2-stem_train02"], "test": ["me2-stem_test01"]}],
      "split.json: 193 bytes, one train, val and test case")
real, real_dep, real_fe = bia._get, bia.deposit, bia.file_entry
bia._get = lambda *a, **k: (_ for _ in ()).throw(AssertionError("network used"))
bia.deposit = lambda acc: {"accession": acc, "title": None, "licences": []}
bia.file_entry = lambda acc, path: {"Size": 193, "file_owner": acc}
try:
    check(bia.download("S-BIAD2808", "Dataset008_ME2-Stem/split.json", d) == p, "second call served from the verified cache")
    bia._get = lambda url, *a, **k: (200, "application/json", b"y" * 193, "https://ftp.ebi.ac.uk/biostudies/fire/S-BIAD/808/S-BIAD2808/Files/Dataset008_ME2-Stem/split.json")
    q = bia.download("S-BIAD2808", "Dataset008_ME2-Stem/split.json", d, refresh=True)
    check(q == p and open(q, "rb").read() == b"y" * 193, "refresh=True downloads again even when the cache is valid")
    bia._get = lambda url, *a, **k: (200, "application/json", (b"A" if "Plate01" in url else b"a") * 193,
                                     f"https://ftp.ebi.ac.uk/x/S-BIAD2808/Files/{url.rsplit('/', 1)[-1]}")
    up, low = bia.download("S-BIAD2808", "Plate01.csv", d), bia.download("S-BIAD2808", "plate01.csv", d)
    check(up.lower() != low.lower() and open(up, "rb").read() == b"A" * 193 and open(low, "rb").read() == b"a" * 193,
          "Plate01.csv and plate01.csv are cached in different places")
    bia._get = lambda *a, **k: (_ for _ in ()).throw(AssertionError("network used"))
    raw = bytearray(open(p, "rb").read()); raw[5] ^= 1; open(p, "wb").write(bytes(raw))
    try:
        bia.download("S-BIAD2808", "Dataset008_ME2-Stem/split.json", d)
        raise SystemExit("FAIL: a corrupted cache of the same size was reused")
    except AssertionError:
        ok("a cache with one byte changed (same size) is not reused")
finally:
    bia._get, bia.deposit, bia.file_entry = real, real_dep, real_fe

# 6. classification is a closed list, with separate commercial and adaptation rights
for labels, want, rights in ((["CC-BY 4.0"], "open", (True, True)),
                             (["https://creativecommons.org/publicdomain/zero/1.0/legalcode"], "open", (True, True)),
                             (["CC BY-SA 3.0"], "share-alike", (True, True)),
                             (["CC BY-ND 4.0"], "no-derivatives", (True, False)),
                             (["CC-BY-NC-SA"], "non-commercial", (False, True)),
                             (["CC BY-NC-ND 4.0"], "non-commercial-no-derivatives", (False, False)),
                             (["CC BY 4.0 - academic use only"], "check-terms", (False, False)),
                             (["CC BY 9.9"], "check-terms", (False, False)),
                             (["CC0", "CC BY 4.0"], "conflict", (False, False)), ([], "unstated", (False, False))):
    cls = bia.classify(labels)[0]
    check(cls == want and bia.rights(cls) == rights, f"classify({labels}) -> {want}, rights {rights}")

# 7. stubbed replies. Each stub checks the URL it is asked for.
def J(body, status=200, ctype="application/json"):
    return (status, ctype, body if isinstance(body, bytes) else json.dumps(body).encode(), "https://x")
def script(*steps):
    """steps: (substring the requested URL must contain, reply)."""
    it = iter(steps)
    def fake(url, *a, **k):
        want, reply = next(it)
        if want not in url:
            raise SystemExit(f"FAIL: stub expected a request containing {want!r}, got {url}")
        return reply
    bia._get = fake
hit = lambda acc, **kw: {"_source": {"accession_id": acc, **kw}}
page = lambda total, hits: J({"hits": {"total": {"value": total, "relation": "eq"}, "hits": hits}})
lic = lambda value, *urls: {"name": "License", "value": value, "valqual": [{"name": "URL", "value": u} for u in urls]}
rec = lambda acc, root=(), comps=(): J({"accno": acc, "section": {"attributes": list(root),
                                        "subsections": [{"attributes": list(c)} for c in comps]}})
no_index = ("search/fts?", page(0, []))

def expect(name, steps, call, want=bia.BIAError, then=None):
    script(*steps)
    try:
        out = call()
        if then is None:
            raise SystemExit(f"FAIL: {name} was accepted: {out!r}")
        check(then(out), name)
    except (bia.NotFound, bia.Suppressed) as e:
        if want is not type(e):
            raise SystemExit(f"FAIL: {name} read as {type(e).__name__}")
        ok(f"{name} -> {type(e).__name__}")
    except bia.BIAError:
        if then is not None or want is not bia.BIAError:
            raise
        ok(f"{name} -> BIAError")
    finally:
        bia._get = real

D = "/studies/S-BIAD1"
expect("deposit: HTML page", [(D, J(b"<html>", ctype="text/html"))], lambda: bia.deposit("S-BIAD1"))
expect("deposit: 404 with another message", [(D, J({"errorMessage": "Internal"}, 404))], lambda: bia.deposit("S-BIAD1"))
expect("deposit: 403 with another message", [(D, J({"errorMessage": "Forbidden"}, 403))], lambda: bia.deposit("S-BIAD1"))
expect("deposit: record for another accession", [(D, J({"accno": "S-BIAD2"}))], lambda: bia.deposit("S-BIAD1"))
expect("deposit: 200 carrying an errorMessage", [(D, J({"accno": "S-BIAD1", "errorMessage": "upstream failure"}))], lambda: bia.licence("S-BIAD1"))
expect("EMPIAR: 200 carrying an errorMessage is not CC0", [("/studies/EMPIAR-1", J({"accno": "EMPIAR-1", "errorMessage": "x"}))], lambda: bia.licence("EMPIAR-1"))
expect("licence: CC0 on one component only -> partial",
       [(D, rec("S-BIAD1", comps=[[lic("CC0")], []])), no_index], lambda: bia.licence("S-BIAD1"),
       then=lambda r: r["class"] == "partial" and not r["commercial_ok"])
expect("licence: study CC0, a component CC BY-NC -> conflict",
       [(D, rec("S-BIAD1", root=[lic("CC0")], comps=[[lic("CC BY-NC 4.0")]])), no_index], lambda: bia.licence("S-BIAD1"),
       then=lambda r: r["class"] == "conflict" and not r["commercial_ok"])
expect("licence: a blank study licence and CC0 on one component -> partial",
       [(D, rec("S-BIAD1", root=[lic("  ")], comps=[[lic("CC0")], []])), no_index], lambda: bia.licence("S-BIAD1"),
       then=lambda r: r["class"] == "partial" and not r["commercial_ok"])
expect("licence: one attribute with a CC0 URL and a CC BY-NC URL -> conflict",
       [(D, rec("S-BIAD1", root=[lic("CC0", "https://creativecommons.org/publicdomain/zero/1.0/legalcode",
                                     "https://creativecommons.org/licenses/by-nc/4.0/legalcode")])), no_index],
       lambda: bia.licence("S-BIAD1"), then=lambda r: r["class"] == "conflict")
expect("licence: an index reply with total 0 and a hit is not swallowed",
       [(D, rec("S-BIAD1", root=[lic("CC0")])), ("facet.accession_id=S-BIAD1", page(0, [hit("S-BIAD1")]))], lambda: bia.licence("S-BIAD1"))
expect("index: total not exact", [("search/fts?", J({"hits": {"total": {"value": 1, "relation": "gte"}, "hits": [hit("S-BIAD1")]}}))], lambda: bia.index_record("S-BIAD1"))
expect("index: another study returned", [("search/fts?", page(1, [hit("S-BIAD2")]))], lambda: bia.index_record("S-BIAD1"))
expect("search: hit without an accession", [("pagination.page=1&", J({"hits": {"total": {"value": 1, "relation": "eq"}, "hits": [{"_source": {}}]}}))], lambda: bia.search("x"))
expect("search: HTTP 500 with a well-formed body", [("pagination.page=1&", page(1, [hit("S-BIAD1")])[:0] + (500,) + page(1, [hit("S-BIAD1")])[1:])], lambda: bia.search("x"))
expect("search: the same study on pages 1 and 2", [("pagination.page=1&", page(2, [hit("S-BIAD1")])), ("pagination.page=2&", page(2, [hit("S-BIAD1")]))], lambda: bia.search("x"))
expect("search: results run out before the total", [("pagination.page=1&", page(3, [hit("S-BIAD1")])), ("pagination.page=2&", page(3, []))], lambda: bia.search("x"))
expect("search: pages 1 and 2 each requested once",
       [("pagination.page=1&", page(2, [hit("S-BIAD1")])), ("pagination.page=2&", page(2, [hit("S-BIAD2")]))], lambda: bia.search("x"),
       then=lambda r: [s["accession_id"] for s in r] == ["S-BIAD1", "S-BIAD2"])
expect("search: a licence-filtered hit carrying another licence",
       [("pagination.page_size=1", J({"hits": {"total": {"value": 1, "relation": "eq"}, "hits": []},
                                      "facets": {"licence": {"buckets": [{"key": "CC0", "doc_count": 1}]}}})),
        ("facet.licence=CC0", page(1, [hit("S-BIAD1", licence_details={"label": "CC BY-NC 4.0"})]))],
       lambda: bia.search(licence_label="CC0"))
img = lambda u: {"_source": {"accession_id": "S-BIAD1", "uuid": u, "representation": []}}
bia.deposit = lambda acc: {"accession": acc, "title": None, "licences": []}
try:
    expect("images: 102 reported, 100 given then an empty page",
           [("/image?", page(102, [img(f"u{i}") for i in range(100)])), ("pagination.page=2", page(102, []))], lambda: bia.images("S-BIAD1", 200))
    expect("images: the same uuid on two pages",
           [("/image?", page(101, [img(f"u{i}") for i in range(100)])), ("pagination.page=2", page(101, [img("u0")]))], lambda: bia.images("S-BIAD1", 200))
    expect("images: one image with a total of 0", [("/image?", page(0, [img("u0")]))], lambda: bia.images("S-BIAD1"))
finally:
    bia.deposit = real_dep
L = "/studies/S-BIAD1/files"
dep_ok = (D, J({"accno": "S-BIAD1"}))
expect("files: a listing declaring 100 files that gives 1 is not 'no such file'",
       [dep_ok, (L, J({"items": [{"path": "other.tif"}], "pagination": {"total": 100}}))], lambda: bia.file_entry("S-BIAD1", "a.json"))
expect("files: a listing of 0 where /info counts 1 is not 'no such file'",
       [dep_ok, (L, J({"items": [], "pagination": {"total": 0}})), ("/S-BIAD1/info", J({"files": 1}))], lambda: bia.file_entry("S-BIAD1", "a.json"))
expect("files: a complete listing without the path -> NotFound",
       [dep_ok, (L, J({"items": [{"path": "other.tif"}], "pagination": {"total": 1}})), ("/S-BIAD1/info", J({"files": 1}))],
       lambda: bia.file_entry("S-BIAD1", "a.json"), want=bia.NotFound)
bia.file_entry = lambda acc, path: {"Size": 193, "file_owner": acc}
try:
    expect("download: shorter than the listed size",
           [("/files/S-BIAD1/a.json", (200, "application/json", b"x" * 192, "https://ftp.ebi.ac.uk/biostudies/fire/S-BIAD/001/S-BIAD1/Files/a.json"))],
           lambda: bia.download("S-BIAD1", "a.json", tempfile.mkdtemp()))
    expect("download: same size, redirected to another study's file",
           [("/files/S-BIAD1/a.json", (200, "application/json", b"x" * 193, "https://ftp.ebi.ac.uk/biostudies/fire/S-BIAD/002/S-BIAD2/Files/a.json"))],
           lambda: bia.download("S-BIAD1", "a.json", tempfile.mkdtemp()))
finally:
    bia.file_entry = real_fe
za = lambda unit, scale=(1.0, 1.0): J({"multiscales": [{"axes": [{"name": "y", "type": "space", "unit": unit}, {"name": "x", "type": "space", "unit": "micrometer"}],
                                                         "datasets": [{"path": "0", "coordinateTransformations": [{"type": "scale", "scale": list(scale)}]}]}]})
zr = lambda **kw: J({"shape": [5, 5], "chunks": [5, 5], "dtype": "|u1", **kw})
expect("ome_zarr: a spatial axis in seconds", [(".zattrs", za("second")), (".zarray", zr())], lambda: bia.ome_zarr("https://x/y"))
expect("ome_zarr: a scale with the wrong length", [(".zattrs", za("micrometer", (1.0,))), (".zarray", zr())], lambda: bia.ome_zarr("https://x/y"))
expect("ome_zarr: shape does not match the axes", [(".zattrs", za("micrometer")), (".zarray", zr(shape=[5]))], lambda: bia.ome_zarr("https://x/y"))
expect("ome_zarr: no dtype", [(".zattrs", za("micrometer")), (".zarray", zr(dtype=None))], lambda: bia.ome_zarr("https://x/y"))
expect("ome_zarr: no chunks", [(".zattrs", za("micrometer")), (".zarray", zr(chunks=None))], lambda: bia.ome_zarr("https://x/y"))

h = bia._HttpsOnly()
try:
    h.redirect_request(urllib.request.Request("https://www.ebi.ac.uk/x"), None, 302, "Found", {}, "http://ftp.ebi.ac.uk/x")
    raise SystemExit("FAIL: http redirect followed")
except bia.BIAError:
    ok("a redirect to plain http is refused")
print("all checks passed")
print("observed 2026-12-15: 1,936 indexed studies, 7 CC BY-NC 4.0, 29 for 'mitochondria', 90 images in S-BIAD2808")
PYEOF
```

Invariants: S-BIAD2808 is CC0 in both its deposit and the index; S-BIAD3975 is CC BY-NC 4.0,
`non-commercial`; S-BIAD3236 states no licence although the index labels it CC0, and is reported
as `unstated` with `agree` false; EMPIAR-10148 is CC0 by archive policy; S-BIAD1499 raises
`Suppressed` (from `licence()` and from `images()`) and S-BIAD99999999 `NotFound`; the index
total is at least the sum of its licence buckets; the CC BY-NC 4.0 search returns as many
studies as the facet counts, S-BIAD3975 among them; an unknown licence label is refused;
`mitochondria` finds S-BIAD2808; the first OME-Zarr image of S-BIAD2808 has axes `t, c, z, y, x`
in millimetres, scale `[1, 1, 30, 8, 8]`, `|u1`, and the shape its image record gives;
`split.json` downloads at 193 bytes with its exact contents, a second call is served from the
verified cache, `refresh=True` downloads again, `Plate01.csv` and `plate01.csv` are cached in
different places, and a cache with one byte changed (same size) is not reused; the licence classes
and rights follow the table (spelling variants and deed URLs normalised, CC BY-ND commercial but
not adaptable). Stubbed replies, each checked against the URL it answers: an HTML page, a 404
or 403 with another message, a record for another accession, a 200 carrying `errorMessage` (EMPIAR
included), an index reply with total 0 and a hit, an inexact total, another study's record, a hit
without an accession, an HTTP 500 with a well-formed body, a study repeated on pages 1 and 2,
results that run out, a licence-filtered hit with another licence, image pages that run out or
repeat a UUID, a file listing shorter than its declared count, a listing of 0 where `/info` counts 1, a short download, a same-size
download redirected to another study, and OME-Zarr metadata with a spatial axis in seconds, a
short scale, a mismatched shape, or no dtype or chunks all raise `BIAError`; a complete listing
without the path raises `NotFound`; a licence only on a component, or a blank study licence with CC0 on one component, is `partial`, and a study
licence with a different component licence, or one attribute with CC0 and CC BY-NC URLs, is
`conflict`; pages 1 and 2 are each requested once; a redirect to plain HTTP is refused. Each
check was confirmed to fail when the helper was broken in the corresponding way (forty-one
mutations, 2026-12-15).

## Sources

- BioImage Archive: https://www.ebi.ac.uk/bioimage-archive/ ; FAQ and licences:
  https://www.ebi.ac.uk/bioimage-archive/help-faq/
- BIA Search API (beta): https://beta.bioimagearchive.org/search/docs
- EMBL-EBI Terms of Use: https://www.ebi.ac.uk/about/terms-of-use/
- EMPIAR licence: https://www.ebi.ac.uk/empiar/faq
- Hartley M, et al. The BioImage Archive – building a home for life-sciences microscopy data.
  J Mol Biol 2022;434(11):167505. doi:10.1016/j.jmb.2022.167505 (PMID 35189131)
- Sarkans U, et al. REMBI: Recommended Metadata for Biological Images – enabling reuse of
  microscopy data in biology. Nat Methods 2021;18:1418–1422. doi:10.1038/s41592-021-01166-8
  (PMID 34021280)
- BioImage Archive: bringing bioimaging data together. Nucleic Acids Res 2026 (PMID 42984421)
