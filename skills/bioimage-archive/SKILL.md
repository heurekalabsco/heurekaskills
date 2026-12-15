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
datasets: ["https://beta.bioimagearchive.org/search/v1/search/fts?pagination.page_size=1", "https://beta.bioimagearchive.org/search/v1/search/fts?facet.accession_id=S-BIAD2808&pagination.page_size=2", "https://beta.bioimagearchive.org/search/v1/search/fts/image?facet.accession_id=S-BIAD2808&pagination.page=1&pagination.page_size=2", https://www.ebi.ac.uk/biostudies/api/v1/studies/S-BIAD2808, https://www.ebi.ac.uk/biostudies/api/v1/studies/S-BIAD3975, https://www.ebi.ac.uk/biostudies/api/v1/studies/EMPIAR-10148, "https://www.ebi.ac.uk/biostudies/api/v1/studies/S-BIAD2808/files?offset=0&limit=100", https://www.ebi.ac.uk/biostudies/files/S-BIAD2808/Dataset008_ME2-Stem/split.json, https://livingobjects.ebi.ac.uk/bioimaging-integrator-data/S-BIAD2808/010fcbe0-7726-4ad6-8c4f-f11eb2c4e139/bd33588a-4086-4492-87d3-ae78384372a5.ome.zarr/0/.zattrs]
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

The helper reads every licence from the study's own deposit record and classes it on a closed
list:

| Class | Labels | Commercial reuse |
|---|---|---|
| `open` | CC0, CC BY 2.0–4.0, MIT; EMPIAR by archive policy | yes, with attribution where the licence asks |
| `share-alike` | CC BY-SA 3.0, CC BY-SA 4.0, CC BY-SA 2.1 JP | yes, derived data under the same licence |
| `restricted` | any CC BY-NC or CC BY-ND variant | no |
| `check-terms` | any other text | read the study page |
| `unstated` | no licence in the deposit | read the study page and contact the submitter |
| `conflict` | two different licences in one deposit | read the study page |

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
RESTRICTED = re.compile(r"^CC BY-(NC|ND|NC-SA|NC-ND)( \d\.\d)?( [A-Z]{2})?$")
_CC_URL = re.compile(r"^https?://creativecommons\.org/(publicdomain/zero/1\.0|licenses/([a-z-]+)/(\d\.\d)(?:/([a-z]{2}))?)/?(legalcode)?$")


def normalise(label):
    """'CC-BY 4.0' -> 'CC BY 4.0'; a creativecommons.org deed URL -> its label; else stripped text."""
    s = " ".join(str(label).split())
    m = _CC_URL.match(s)
    if m:
        if m.group(1).startswith("publicdomain"):
            return "CC0"
        port = f" {m.group(4).upper()}" if m.group(4) else ""
        return f"CC {m.group(2).upper()} {m.group(3)}{port}".replace("CC BY-", "CC BY-")
    s = re.sub(r"(?i)^cc[- ]?0$", "CC0", s)
    s = re.sub(r"(?i)^cc[- ]by", "CC BY", s)
    return s


def classify(labels):
    """('open' | 'share-alike' | 'restricted' | 'check-terms' | 'unstated' | 'conflict', detail)."""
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
    if RESTRICTED.match(lab):
        return "restricted", lab
    return "check-terms", lab


def commercial_ok(cls):
    return cls in ("open", "share-alike")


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
    licences, title = [], None
    def walk(o):
        nonlocal title
        if isinstance(o, dict):
            name = o.get("name")
            if isinstance(name, str) and name.lower() in ("license", "licence"):
                vq = [q.get("value") for q in o.get("valqual") or [] if isinstance(q, dict) and q.get("name") == "URL"]
                licences.append((o.get("value"), vq[0] if vq else None))
            if name == "Title" and title is None and isinstance(o.get("value"), str):
                title = o["value"]
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(rec.get("attributes"))
    walk(rec.get("section"))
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
    labels = []
    for value, url in dep["licences"]:
        if value:
            labels.append(value)
        if url and _CC_URL.match(url):
            labels.append(url)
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
    agree = idx is None or (cls not in ("unstated", "conflict") and idx == detail)
    return {"accession": acc, "class": cls, "detail": detail, "basis": basis, "index_label": idx,
            "agree": agree, "commercial_ok": commercial_ok(cls)}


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
    return out, tot["value"]


def licence_facets(query=None):
    """{licence label: study count} from the index, for the whole archive or a query."""
    p = {"pagination.page_size": 1}
    if query:
        p["query"] = query
    url = f"{SEARCH}/search/fts?{urllib.parse.urlencode(p)}"
    d = _json(*_get(url)[:3], url)
    try:
        return {b["key"]: b["doc_count"] for b in d["facets"]["licence"]["buckets"]}
    except (KeyError, TypeError) as e:
        raise BIAError(f"{url}: no licence facet") from e


def search(query=None, licence_label=None):
    """Every study matching `query` (and an index licence label, if given). Pages 100 at a time."""
    if query is not None and (not isinstance(query, str) or not query.strip()):
        raise ValueError("query must be a non-empty string, or None for every study")
    if licence_label is not None and licence_label not in licence_facets():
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
    """Image records for one study (offset paging only: first 10,000), each with its representations."""
    _check_acc(acc)
    out, total, page = [], None, 1
    while len(out) < max_n:
        p = {"facet.accession_id": acc, "pagination.page": page, "pagination.page_size": min(100, max_n)}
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
            out.append(s)
        if len(out) >= min(total, max_n) or not hits:
            break
        page += 1
    if total and not out:
        raise BIAError(f"{acc}: index reports {total} images but returned none")
    return out[:max_n], total


def ome_zarr(uri):
    """Axes, units, shape and dtype of the full-resolution array of a converted OME-Zarr image (metadata only)."""
    if not uri.startswith("https://"):
        raise BIAError(f"not an https URI: {uri}")
    url = uri.rstrip("/") + "/.zattrs"
    attrs = _json(*_get(url, limit=1_000_000)[:3], url)
    try:
        ms = attrs["multiscales"][0]
        axes = [(a["name"], a.get("unit")) for a in ms["axes"]]
        path = ms["datasets"][0]["path"]
    except (KeyError, IndexError, TypeError) as e:
        raise BIAError(f"{url}: no OME multiscales block") from e
    url = uri.rstrip("/") + f"/{path}/.zarray"
    arr = _json(*_get(url, limit=1_000_000)[:3], url)
    shape = arr.get("shape")
    if not (isinstance(shape, list) and len(shape) == len(axes) and all(isinstance(n, int) and n > 0 for n in shape)):
        raise BIAError(f"{url}: shape {shape!r} does not match {len(axes)} axes")
    return {"axes": axes, "shape": shape, "dtype": arr.get("dtype"), "chunks": arr.get("chunks")}


# ---------- files --------------------------------------------------------------------------
def file_entry(acc, path):
    """The deposit's own listing entry (size included) for exactly one file path."""
    deposit(acc)                       # resolves, or raises NotFound / Suppressed
    offset, limit, total = 0, 100, None
    while True:
        url = f"{BS}/api/v1/studies/{acc}/files?{urllib.parse.urlencode({'offset': offset, 'limit': limit})}"
        d = _json(*_get(url)[:3], url)
        items, pag = d.get("items"), d.get("pagination")
        if not isinstance(items, list) or not isinstance(pag, dict) or not isinstance(pag.get("total"), int):
            raise BIAError(f"{url}: not a file listing")
        total = pag["total"] if total is None else total
        if pag["total"] != total:
            raise BIAError(f"{url}: listing changed while paging; retry")
        hits = [x for x in items if isinstance(x, dict) and x.get("path") == path]
        if len(hits) > 1:
            raise BIAError(f"{acc}: {path} listed twice")
        if hits:
            if hits[0].get("file_owner") != acc or not isinstance(hits[0].get("Size"), int):
                raise BIAError(f"{acc}: listing entry for {path} lacks owner or size")
            return hits[0]
        offset += limit
        if offset >= total or not items:
            raise NotFound(f"{acc}: no file {path!r} among {total} listed")


def download(acc, path, dest_dir="."):
    """Fetch one file through the deposit's file route; verify its size; cache with a sidecar."""
    if path.startswith("/") or ".." in path.split("/"):
        raise ValueError(f"refusing path {path!r}")
    size = file_entry(acc, path)["Size"]
    url = f"{BS}/files/{acc}/{urllib.parse.quote(path)}"
    out = os.path.join(dest_dir, acc, *path.split("/"))
    side = out + ".bia.json"
    if os.path.exists(out) and os.path.exists(side):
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
    host = urllib.parse.urlsplit(final).hostname or ""
    if not host.endswith(".ebi.ac.uk"):
        raise BIAError(f"{url}: redirected off EBI to {final}")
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

facets = bia.licence_facets()
print(sum(facets.values()), "studies in the index:", facets)

hits = bia.search("mitochondria")
print(len(hits), "studies match 'mitochondria'")
for s in hits[:5]:
    r = bia.licence(s["accession_id"])
    flag = "" if r["agree"] else f"   <- the index says {r['index_label']}"
    print(f"{s['accession_id']:12} {r['class']:12} {r['detail'][:30]:30} commercial_ok={r['commercial_ok']}{flag}")

for acc in ("S-BIAD3236", "EMPIAR-10148"):
    r = bia.licence(acc)
    print(acc, r["class"], "| basis:", r["basis"], "| index label:", r["index_label"])

for acc in ("S-BIAD1499", "S-BIAD99999999"):
    try:
        bia.licence(acc)
    except bia.BIAError as e:
        print(type(e).__name__, "-", e)
```

On 2026-12-15 this printed 1,936 indexed studies (CC0 1,418; CC BY 4.0 483; CC BY-SA 3.0 23;
CC BY-NC 4.0 7; one each of CC BY 3.0, CC BY-NC-ND 4.0, CC BY-NC-SA 3.0, CC BY-SA 2.1 JP and
MIT), 29 studies for `mitochondria` whose first five were all `open` (S-BIAD2808, S-BIAD2344
and S-BIAD969 CC0; S-BIAD955 and S-BIAD712 CC BY 4.0), S-BIAD3236 as `unstated` although the
index says CC0, EMPIAR-10148 as `open` by archive policy, S-BIAD1499 as `Suppressed`, and
S-BIAD99999999 as `NotFound`.

Points that change the answer:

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
print("OME-Zarr axes:", meta["axes"])
print("shape", meta["shape"], "dtype", meta["dtype"], "chunks", meta["chunks"])
```

On 2026-12-15 S-BIAD2808 had 90 image records. The first was a submitted `.nii` of
100,000,352 bytes with a 131,268,352-byte OME-Zarr conversion of 1000×1000×100 voxels; the
OME-Zarr axes were `t, c, z, y, x` with shape `[1, 1, 100, 1000, 1000]`, `|u1`, chunked one
plane at a time.

- **Check the voxel units against the paper.** For that image the index's voxel size is 0.008
  with no unit in the API schema, while the OME-Zarr `.zattrs` gives a scale of 8.0 in
  `millimeter`, converted from a NIfTI header. Neither is a reliable physical size on its own.
- **The licence is on the study, not the image.** Image records carry `licence: null`; take
  the licence from `licence()` for the study.
- **`images()` reads at most 10,000 records.** Past that the API switches to cursor paging,
  which the helper does not implement; it raises instead of returning a partial list.
- `ome_zarr()` reads only the two small metadata files. To read pixels, open the same URI
  with `zarr` or `ome-zarr-py`.

## Get the files

Download single files through the deposit's file route. `download()` looks the path up in the
study's own file listing first, so it knows the expected size, then fetches it (BioStudies
redirects to the EBI FTP mirror over HTTPS), refuses an HTML page or a size mismatch, writes
through a temporary file, and keeps a sidecar with the URL, size and SHA-256 so a repeat call
reuses only a verified copy.

```python
import json, bia

print(bia.file_entry("S-BIAD2808", "Dataset008_ME2-Stem/split.json"))
path = bia.download("S-BIAD2808", "Dataset008_ME2-Stem/split.json", "bia_files")
print(path, json.load(open(path)))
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
and checks it; it takes about 40 seconds. **Expect:** the invariants below hold across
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
RESTRICTED = re.compile(r"^CC BY-(NC|ND|NC-SA|NC-ND)( \d\.\d)?( [A-Z]{2})?$")
_CC_URL = re.compile(r"^https?://creativecommons\.org/(publicdomain/zero/1\.0|licenses/([a-z-]+)/(\d\.\d)(?:/([a-z]{2}))?)/?(legalcode)?$")


def normalise(label):
    """'CC-BY 4.0' -> 'CC BY 4.0'; a creativecommons.org deed URL -> its label; else stripped text."""
    s = " ".join(str(label).split())
    m = _CC_URL.match(s)
    if m:
        if m.group(1).startswith("publicdomain"):
            return "CC0"
        port = f" {m.group(4).upper()}" if m.group(4) else ""
        return f"CC {m.group(2).upper()} {m.group(3)}{port}".replace("CC BY-", "CC BY-")
    s = re.sub(r"(?i)^cc[- ]?0$", "CC0", s)
    s = re.sub(r"(?i)^cc[- ]by", "CC BY", s)
    return s


def classify(labels):
    """('open' | 'share-alike' | 'restricted' | 'check-terms' | 'unstated' | 'conflict', detail)."""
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
    if RESTRICTED.match(lab):
        return "restricted", lab
    return "check-terms", lab


def commercial_ok(cls):
    return cls in ("open", "share-alike")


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
    licences, title = [], None
    def walk(o):
        nonlocal title
        if isinstance(o, dict):
            name = o.get("name")
            if isinstance(name, str) and name.lower() in ("license", "licence"):
                vq = [q.get("value") for q in o.get("valqual") or [] if isinstance(q, dict) and q.get("name") == "URL"]
                licences.append((o.get("value"), vq[0] if vq else None))
            if name == "Title" and title is None and isinstance(o.get("value"), str):
                title = o["value"]
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(rec.get("attributes"))
    walk(rec.get("section"))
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
    labels = []
    for value, url in dep["licences"]:
        if value:
            labels.append(value)
        if url and _CC_URL.match(url):
            labels.append(url)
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
    agree = idx is None or (cls not in ("unstated", "conflict") and idx == detail)
    return {"accession": acc, "class": cls, "detail": detail, "basis": basis, "index_label": idx,
            "agree": agree, "commercial_ok": commercial_ok(cls)}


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
    return out, tot["value"]


def licence_facets(query=None):
    """{licence label: study count} from the index, for the whole archive or a query."""
    p = {"pagination.page_size": 1}
    if query:
        p["query"] = query
    url = f"{SEARCH}/search/fts?{urllib.parse.urlencode(p)}"
    d = _json(*_get(url)[:3], url)
    try:
        return {b["key"]: b["doc_count"] for b in d["facets"]["licence"]["buckets"]}
    except (KeyError, TypeError) as e:
        raise BIAError(f"{url}: no licence facet") from e


def search(query=None, licence_label=None):
    """Every study matching `query` (and an index licence label, if given). Pages 100 at a time."""
    if query is not None and (not isinstance(query, str) or not query.strip()):
        raise ValueError("query must be a non-empty string, or None for every study")
    if licence_label is not None and licence_label not in licence_facets():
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
    """Image records for one study (offset paging only: first 10,000), each with its representations."""
    _check_acc(acc)
    out, total, page = [], None, 1
    while len(out) < max_n:
        p = {"facet.accession_id": acc, "pagination.page": page, "pagination.page_size": min(100, max_n)}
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
            out.append(s)
        if len(out) >= min(total, max_n) or not hits:
            break
        page += 1
    if total and not out:
        raise BIAError(f"{acc}: index reports {total} images but returned none")
    return out[:max_n], total


def ome_zarr(uri):
    """Axes, units, shape and dtype of the full-resolution array of a converted OME-Zarr image (metadata only)."""
    if not uri.startswith("https://"):
        raise BIAError(f"not an https URI: {uri}")
    url = uri.rstrip("/") + "/.zattrs"
    attrs = _json(*_get(url, limit=1_000_000)[:3], url)
    try:
        ms = attrs["multiscales"][0]
        axes = [(a["name"], a.get("unit")) for a in ms["axes"]]
        path = ms["datasets"][0]["path"]
    except (KeyError, IndexError, TypeError) as e:
        raise BIAError(f"{url}: no OME multiscales block") from e
    url = uri.rstrip("/") + f"/{path}/.zarray"
    arr = _json(*_get(url, limit=1_000_000)[:3], url)
    shape = arr.get("shape")
    if not (isinstance(shape, list) and len(shape) == len(axes) and all(isinstance(n, int) and n > 0 for n in shape)):
        raise BIAError(f"{url}: shape {shape!r} does not match {len(axes)} axes")
    return {"axes": axes, "shape": shape, "dtype": arr.get("dtype"), "chunks": arr.get("chunks")}


# ---------- files --------------------------------------------------------------------------
def file_entry(acc, path):
    """The deposit's own listing entry (size included) for exactly one file path."""
    deposit(acc)                       # resolves, or raises NotFound / Suppressed
    offset, limit, total = 0, 100, None
    while True:
        url = f"{BS}/api/v1/studies/{acc}/files?{urllib.parse.urlencode({'offset': offset, 'limit': limit})}"
        d = _json(*_get(url)[:3], url)
        items, pag = d.get("items"), d.get("pagination")
        if not isinstance(items, list) or not isinstance(pag, dict) or not isinstance(pag.get("total"), int):
            raise BIAError(f"{url}: not a file listing")
        total = pag["total"] if total is None else total
        if pag["total"] != total:
            raise BIAError(f"{url}: listing changed while paging; retry")
        hits = [x for x in items if isinstance(x, dict) and x.get("path") == path]
        if len(hits) > 1:
            raise BIAError(f"{acc}: {path} listed twice")
        if hits:
            if hits[0].get("file_owner") != acc or not isinstance(hits[0].get("Size"), int):
                raise BIAError(f"{acc}: listing entry for {path} lacks owner or size")
            return hits[0]
        offset += limit
        if offset >= total or not items:
            raise NotFound(f"{acc}: no file {path!r} among {total} listed")


def download(acc, path, dest_dir="."):
    """Fetch one file through the deposit's file route; verify its size; cache with a sidecar."""
    if path.startswith("/") or ".." in path.split("/"):
        raise ValueError(f"refusing path {path!r}")
    size = file_entry(acc, path)["Size"]
    url = f"{BS}/files/{acc}/{urllib.parse.quote(path)}"
    out = os.path.join(dest_dir, acc, *path.split("/"))
    side = out + ".bia.json"
    if os.path.exists(out) and os.path.exists(side):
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
    host = urllib.parse.urlsplit(final).hostname or ""
    if not host.endswith(".ebi.ac.uk"):
        raise BIAError(f"{url}: redirected off EBI to {final}")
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
import json, os, tempfile, bia

def ok(msg): print("ok  ", msg)
def check(cond, msg):
    if not cond:
        raise SystemExit(f"FAIL: {msg}")
    ok(msg)

# 1. licences come from each study's own deposit record
r = bia.licence("S-BIAD2808")
check(r["class"] == "open" and r["detail"] == "CC0" and r["basis"] == "deposit record"
      and r["index_label"] == "CC0" and r["agree"] and r["commercial_ok"], "S-BIAD2808: CC0 in the deposit and the index")
r = bia.licence("S-BIAD3975")
check(r["class"] == "restricted" and r["detail"] == "CC BY-NC 4.0" and not r["commercial_ok"], "S-BIAD3975: CC BY-NC 4.0, not for commercial use")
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

# 3. search by licence: complete, every hit carries the label, an unknown label refused
facets = bia.licence_facets()
check(sum(facets.values()) > 1500 and facets.get("CC0", 0) > facets.get("CC BY 4.0", 0) > 0, "licence facet over the whole index")
nc = bia.search(licence_label="CC BY-NC 4.0")
check(len(nc) == facets["CC BY-NC 4.0"] and "S-BIAD3975" in {s["accession_id"] for s in nc}, f"{len(nc)} CC BY-NC 4.0 studies, S-BIAD3975 among them")
try:
    bia.search(licence_label="CC BY 4.0 (academic)")
    raise SystemExit("FAIL: unknown licence label accepted")
except ValueError:
    ok("an unknown licence label is refused, not answered with 0 studies")
mito = bia.search("mitochondria")
check("S-BIAD2808" in {s["accession_id"] for s in mito}, f"'mitochondria' finds {len(mito)} studies, S-BIAD2808 among them")

# 4. images: the converted OME-Zarr's array shape equals the record's sizes
ims, total = bia.images("S-BIAD2808", max_n=2)
check(total >= 1 and all(i["accession_id"] == "S-BIAD2808" for i in ims), f"S-BIAD2808 has {total} image records")
z = [rep for rep in ims[0]["representation"] if rep["image_format"] == ".ome.zarr"][0]
meta = bia.ome_zarr(z["file_uri"][0])
want = [z["size_t"], z["size_c"], z["size_z"], z["size_y"], z["size_x"]]
check([a for a, _ in meta["axes"]] == ["t", "c", "z", "y", "x"] and meta["shape"] == want, f"OME-Zarr shape {meta['shape']} matches the record")

# 5. a small file through the deposit's file route, checked against the listed size, then cached
d = tempfile.mkdtemp()
p = bia.download("S-BIAD2808", "Dataset008_ME2-Stem/split.json", d)
data = json.load(open(p))
check(os.path.getsize(p) == 193 and data[0].keys() == {"train", "val", "test"}, "split.json: 193 bytes, train/val/test")
real = bia._get
bia._get = lambda *a, **k: (_ for _ in ()).throw(AssertionError("network used"))
try:
    real_dep, bia.deposit = bia.deposit, lambda acc: {"accession": acc, "title": None, "licences": []}
    real_fe, bia.file_entry = bia.file_entry, lambda acc, path: {"Size": 193, "file_owner": acc}
    check(bia.download("S-BIAD2808", "Dataset008_ME2-Stem/split.json", d) == p, "second call served from the verified cache")
    open(p, "ab").write(b"x")
    try:
        bia.download("S-BIAD2808", "Dataset008_ME2-Stem/split.json", d)
        raise SystemExit("FAIL: a corrupted cache was reused")
    except AssertionError:
        ok("a corrupted cache is not reused (it goes back to the network)")
finally:
    bia._get, bia.deposit, bia.file_entry = real, real_dep, real_fe

# 6. classification is a closed list
for labels, want in ((["CC-BY 4.0"], "open"), (["https://creativecommons.org/publicdomain/zero/1.0/legalcode"], "open"),
                     (["CC BY-SA 3.0"], "share-alike"), (["CC-BY-NC-SA"], "restricted"),
                     (["CC BY 4.0 - academic use only"], "check-terms"), (["CC BY 9.9"], "check-terms"),
                     (["CC0", "CC BY 4.0"], "conflict"), ([], "unstated")):
    check(bia.classify(labels)[0] == want, f"classify({labels}) -> {want}")

# 7. stubbed replies: a malformed or failed reply never reads as a result or as not-found
def stub(status, ctype, body):
    bia._get = lambda *a, **k: (status, ctype, body if isinstance(body, bytes) else json.dumps(body).encode(), "https://x")
hit = lambda acc: {"_source": {"accession_id": acc}}
cases = [
    ("deposit: HTML page", lambda: bia.deposit("S-BIAD1"), (200, "text/html", b"<html>")),
    ("deposit: 404 with another message", lambda: bia.deposit("S-BIAD1"), (404, "application/json", {"errorMessage": "Internal"})),
    ("deposit: 403 with another message", lambda: bia.deposit("S-BIAD1"), (403, "application/json", {"errorMessage": "Forbidden"})),
    ("deposit: record for another accession", lambda: bia.deposit("S-BIAD1"), (200, "application/json", {"accno": "S-BIAD2"})),
    ("index: total not exact", lambda: bia.index_record("S-BIAD1"), (200, "application/json", {"hits": {"total": {"value": 1, "relation": "gte"}, "hits": [hit("S-BIAD1")]}})),
    ("index: another study returned", lambda: bia.index_record("S-BIAD1"), (200, "application/json", {"hits": {"total": {"value": 1, "relation": "eq"}, "hits": [hit("S-BIAD2")]}})),
    ("search: hit without an accession", lambda: bia.search("x"), (200, "application/json", {"hits": {"total": {"value": 1, "relation": "eq"}, "hits": [{"_source": {}}]}})),
    ("search: HTTP 500 with a well-formed body", lambda: bia.search("x"), (500, "application/json", {"hits": {"total": {"value": 1, "relation": "eq"}, "hits": [hit("S-BIAD1")]}})),
    ("ome_zarr: shape does not match axes", lambda: bia.ome_zarr("https://x/y"), (200, "binary/octet-stream",
        {"multiscales": [{"axes": [{"name": "y"}, {"name": "x"}], "datasets": [{"path": "0"}]}], "shape": [5]})),
]
for name, call, reply in cases:
    stub(*reply)
    try:
        call()
        raise SystemExit(f"FAIL: {name} was accepted")
    except (bia.NotFound, bia.Suppressed) as e:
        raise SystemExit(f"FAIL: {name} read as {type(e).__name__}")
    except bia.BIAError:
        ok(f"stub: {name} -> BIAError")
    finally:
        bia._get = real

pages = iter([(200, "application/json", json.dumps({"hits": {"total": {"value": 2, "relation": "eq"}, "hits": [hit("S-BIAD1")]}}).encode(), "https://x"),
              (200, "application/json", json.dumps({"hits": {"total": {"value": 2, "relation": "eq"}, "hits": [hit("S-BIAD1")]}}).encode(), "https://x")])
bia._get = lambda *a, **k: next(pages)
try:
    bia.search("x")
    raise SystemExit("FAIL: a repeated accession was accepted")
except bia.BIAError:
    ok("stub: the same study on two pages -> BIAError")
finally:
    bia._get = real

def seq(*replies):
    it = iter(replies)
    bia._get = lambda *a, **k: next(it)
page = lambda total, hits: (200, "application/json", json.dumps({"hits": {"total": {"value": total, "relation": "eq"}, "hits": hits}}).encode(), "https://x")
try:
    seq(page(3, [hit("S-BIAD1")]), page(3, []))
    bia.search("x")
    raise SystemExit("FAIL: a short result set was accepted")
except bia.BIAError:
    ok("stub: results run out before the total -> BIAError")
finally:
    bia._get = real

facet = (200, "application/json", json.dumps({"facets": {"licence": {"buckets": [{"key": "CC0", "doc_count": 1}]}}}).encode(), "https://x")
try:
    seq(facet, page(1, [{"_source": {"accession_id": "S-BIAD1", "licence_details": {"label": "CC BY-NC 4.0"}}}]))
    bia.search(licence_label="CC0")
    raise SystemExit("FAIL: a hit with another licence was accepted")
except bia.BIAError:
    ok("stub: a licence-filtered hit carrying another licence -> BIAError")
finally:
    bia._get = real

real_fe = bia.file_entry
bia.file_entry = lambda acc, path: {"Size": 193, "file_owner": acc}
try:
    seq((200, "application/json", b"x" * 192, "https://ftp.ebi.ac.uk/biostudies/x/split.json"))
    bia.download("S-BIAD2808", "short/split.json", tempfile.mkdtemp())
    raise SystemExit("FAIL: a file shorter than its listed size was kept")
except bia.BIAError:
    ok("stub: a download shorter than the listed size -> BIAError")
finally:
    bia._get, bia.file_entry = real, real_fe

import urllib.request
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

Invariants: S-BIAD2808 is CC0 in both its deposit and the index; S-BIAD3975 is CC BY-NC 4.0
and not for commercial use; S-BIAD3236 states no licence although the index labels it CC0,
and is reported as `unstated` with `agree` false; EMPIAR-10148 is CC0 by archive policy;
S-BIAD1499 raises `Suppressed` and S-BIAD99999999 `NotFound`; the CC BY-NC 4.0 search
returns as many studies as the facet counts, S-BIAD3975 among them; an unknown licence label
is refused; `mitochondria` finds S-BIAD2808; the first OME-Zarr image of S-BIAD2808 has axes
`t, c, z, y, x` and the shape its image record gives; `split.json` downloads at 193 bytes with
`train`, `val` and `test` keys, a second call is served from the verified cache, and a
corrupted cache is not reused; the licence classes follow the closed list (spelling variants
and deed URLs normalised, unknown text to `check-terms`, two licences to `conflict`, none to
`unstated`); stubbed replies (an HTML page, a 404 or 403 with another message, a record for
another accession, an inexact total, another study's record, a hit without an accession, too
few results for the total, a study repeated across pages, an OME-Zarr shape that does not
match its axes, an HTTP 500 with a well-formed body, results that run out before the total,
a licence-filtered hit carrying another licence, a download shorter than its listed size) raise
`BIAError` and never read as `NotFound` or `Suppressed`; a redirect to plain HTTP is refused. Each check was confirmed to fail when the helper was broken in the corresponding way
(twenty-one mutations, 2026-12-15).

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
