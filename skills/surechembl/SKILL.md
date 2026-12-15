---
name: surechembl
description: Find which patents disclose a compound with SureChEMBL (EMBL-EBI, CC BY 4.0, no key) — exact structure lookup, up to 5,000 publications whose machine-extracted chemistry includes a compound in one request, and from the pinned 2026-11-03 bulk snapshot the patent field (claims, description, title, image) each compound came from. Extraction is automated, so read the source.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, patents, cheminformatics, drug-discovery, prior-art]
covers: [surechembl, patents, patent chemistry, prior art, freedom to operate, patent landscape, compound patents, schembl, wipo, uspto, epo, cnipa, patent claims, chemical text mining, image to structure, patent family, docdb family, publication number, kind code, inchikey, smiles, structure search, connectivity search, parquet, bulk data, embl-ebi, chembl, atorvastatin, ezetimibe]
papers: [PMID:26582922]
access: [open]
datasets: ["https://www.surechembl.org/api/chemical/id?ids=1065", "https://www.surechembl.org/api/search/documents_for_structures?chemicalIds=1065&page=1&itemsPerPage=1", "https://www.surechembl.org/api/patent/get_patent/US-4681893-A", "https://ftp.ebi.ac.uk/pub/databases/chembl/SureChEMBL/bulk_data/LICENCE", "https://ftp.ebi.ac.uk/pub/databases/chembl/SureChEMBL/bulk_data/2026-11-03/fields.parquet", "https://ftp.ebi.ac.uk/pub/databases/chembl/SureChEMBL/bulk_data/2026-11-03/patents.parquet", "https://ftp.ebi.ac.uk/pub/databases/chembl/SureChEMBL/bulk_data/2026-11-03/patent_compound_map.parquet"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: SureChEMBL REST API 0.1.0 (live, www.surechembl.org/api) and the SureChEMBL bulk snapshot 2026-11-03 (size, ETag and row-count pinned) / Python 3.14.6 / pyarrow 24.0.0 / macOS 27.2
  executed: 6
  unverified: 0
---

# SureChEMBL — compounds disclosed in patents

SureChEMBL is EMBL-EBI's database of chemistry extracted from patent full text. A pipeline reads
patents from five offices (WIPO, USPTO, EPO, JPO and CNIPA), turns chemical names in the text,
chemical drawings in the images and, for US patents, attached MOL files into structures, and
records which publication and which part of it each structure came from. About 31.6 million
compounds and 47.1 million publications are in the 2026-11-03 snapshot.

It answers "which patents disclose this compound" for prior-art and freedom-to-operate triage,
and "which compounds does this patent mention, and where". **Every structure in it was found
by software, not read by a curator.** Names misparse, drawings are misread, and a compound named
in passing (a solvent, a reagent, the cholesterol in a title about cholesterol-lowering drugs) is
recorded the same way as the compound a patent claims. That is why the field matters: a compound
found only in the description of one patent is weak evidence of disclosure, and one that appears
in the claims is stronger. This skill keeps the field wherever SureChEMBL gives it, and never
treats a hit as a claim.

**What you need: nothing.** The REST API and the bulk files are anonymous. There is no key,
account or click-through.

## Terms of use

Checked at source on 2026-12-15.

- **Data licence: CC BY 4.0.** The `LICENCE` file in the bulk directory is the full text of
  Creative Commons Attribution 4.0 International, and the bulk `README.txt` and the SureChEMBL
  FAQ say the same ("The SureChEMBL data are made available under a highly permissive CC BY 4.0
  licence"). Commercial use is allowed. Reuse needs attribution, a link to the licence, and a
  note of any changes you made.
- **The older downloads are licensed differently.** The legacy `data/` directory (dated releases
  up to `SureChEMBL_20240101_39`) carries a `LICENSE` file for CC BY-SA 3.0, the same terms as
  ChEMBL. This skill reads only the current API and the `bulk_data/` snapshots. If you use the
  legacy files, the share-alike obligations described in the `chembl` skill apply to them.
- **Attribution:** cite SureChEMBL and the snapshot date, for example "SureChEMBL
  (https://www.surechembl.org), bulk snapshot 2026-11-03, CC BY 4.0", and the database paper
  (see Sources).
- **The website and API** are EMBL-EBI services, used under the EMBL-EBI Terms of Use. The API
  publishes no rate limit. This helper sends one request at a time.
- **Patent text is not covered by SureChEMBL's licence.** `patent()` returns the full text of a
  publication. Patent documents are public, but the text is the applicant's, and some offices
  attach their own terms. Quote it for analysis; check before republishing it.

## The data model

| Thing | Identifier | Where |
|---|---|---|
| Compound | SureChEMBL id, `SCHEMBL1065` (the API takes the number, `1065`) | API and `compounds.parquet` |
| Publication | `CC-NUMBER-KIND`, e.g. `US-4681893-A`, `EP-0330172-B1` | API (`ucid`) and `patents.parquet` (`patent_number`) |
| Patent family | DOCDB family id (`-1` when SureChEMBL received none) | `patents.parquet` only |
| Field | 1 description, 2 claims, 3 abstract, 4 title, 5 image, 6 MOL attachment | `fields.parquet`, `patent_compound_map.parquet` |

Each row of `patent_compound_map.parquet` is one (publication, compound, field) triple. **The
current files hold no per-field frequency**: a compound mentioned once and one mentioned forty
times in the claims are the same row. The API's compound record has a `global_frequency` value
whose meaning SureChEMBL does not document; it does not track the publication count (thianthrene,
SCHEMBL29310393, has `global_frequency` 1 and is in 15,575 publications), so this helper does
not return it.

**Count families, not publications.** One invention is published many times: an EP
application (`A2`) and its grant (`B1`), a WO publication, and national filings in other
offices. Stripping the kind code does not merge them reliably (a US pre-grant `A1` and its `B2`
grant have different numbers), so this helper does not try. The family is the DOCDB `family_id`
in `patents.parquet`; `-1` means SureChEMBL received none.

**Two routes, and what each can answer:**

- **The REST API** is live. It looks up a compound, finds a compound by exact structure, lists
  the publications that contain a compound, and returns a publication's text. It does not say
  which field a compound came from.
- **The bulk snapshot** (`bulk_data/2026-11-03/`) has the field. SureChEMBL documents a new
  snapshot every two weeks; on 2026-12-15 the newest was still 2026-11-03. `patent_compound_map.parquet` is sorted by publication row id, so the compounds of known
  publications are read with a few small range requests. Finding a publication's row id needs
  `patents.parquet`, which is not sorted by publication number: a full search reads about 690 MB
  of its columns, or you download the 6.2 GB file once.

The API and the snapshot are different builds. The API changes daily; the snapshot is fixed.

## Set up the helper

The API functions use the Python standard library only. The bulk functions need `pyarrow`, which
the block installs into a local virtual environment. The helper:

- validates the shape and identity of every reply: the record must be the compound or
  publication you asked for, and an `error` field in a 200 reply is a failure;
- raises `NotFound` only for SureChEMBL's exact not-found reply for the requested id. Anything
  else that goes wrong raises `SureChemblError`, so a failure never reads as "no patents";
- refuses duplicate JSON keys, non-JSON numbers, and bodies shorter than their `Content-Length`;
- fetches a range reply again when EBI's FTP host cuts it short, which it did during testing,
  and refuses a range reply without the pinned ETag or with a `Content-Length` other than asked;
- reads the bulk files over HTTP range requests sent with `If-Match` and the pinned ETag, checks
  every reply is a 206 with exactly the requested `Content-Range`, and checks each file's size,
  ETag and Parquet row count against the pins for snapshot 2026-11-03.

```bash
python3 -m venv .venv && . .venv/bin/activate && pip install -q pyarrow==24.0.0
cat > surechembl.py <<'PYEOF'
"""SureChEMBL: compounds extracted from patents (EMBL-EBI), CC BY 4.0.

Live REST API (no key):  https://www.surechembl.org/api
Pinned bulk snapshot:    https://ftp.ebi.ac.uk/pub/databases/chembl/SureChEMBL/bulk_data/2026-11-03/
The API functions use the Python standard library only. The bulk functions need pyarrow.
"""
import http.client
import io
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://www.surechembl.org/api"
SNAPSHOT = "2026-11-03"
BULK = "https://ftp.ebi.ac.uk/pub/databases/chembl/SureChEMBL/bulk_data/" + SNAPSHOT + "/"
UA = "heurekaskills-surechembl/1.0 (+https://heurekaskills.com)"
MAX_BODY = 64 << 20

# Snapshot 2026-11-03, measured 2026-12-15: size, ETag and Parquet row count of each file used.
PIN = {
    "fields.parquet": (1718, '"6b6-65f5525331462"', 6),
    "patents.parquet": (6206465629, '"171ef265d-65f59235aa77f"', 47102664),
    "patent_compound_map.parquet": (5151081297, '"133074351-65f593be3cf22"', 1597513722),
}
FIELDS = {1: "desc", 2: "clms", 3: "abst", 4: "ttl", 5: "image", 6: "molattachment"}
FIELD_LABEL = {1: "description", 2: "claims", 3: "abstract", 4: "title",
               5: "image (chemical drawing)", 6: "MOL attachment"}

UCID = re.compile(r"^[A-Z]{2}-[0-9A-Z]+-[A-Z][0-9]?$")
IKEY = re.compile(r"^[A-Z]{14}-[A-Z]{10}-[A-Z]$")
CID = re.compile(r"^(?:SCHEMBL)?([1-9][0-9]{0,11})$")

_open = urllib.request.urlopen  # replaced by stubs in Try it


class SureChemblError(Exception):
    """Any failure: transport, malformed reply, contradiction. Never means 'none found'."""


class NotFound(SureChemblError):
    """SureChEMBL's exact not-found reply for the requested id."""


class TooMany(SureChemblError):
    """More results than this helper will fetch in one request."""


class NotPinned(SureChemblError):
    """A bulk file is not the pinned 2026-11-03 file."""


def _no_dups(pairs):
    out = {}
    for k, v in pairs:
        if k in out:
            raise SureChemblError(f"duplicate JSON key {k!r}")
        out[k] = v
    return out


def _bad_constant(name):
    raise SureChemblError(f"non-JSON number {name}")


def _read(resp):
    length = resp.headers.get("Content-Length")
    body = resp.read(MAX_BODY + 1)
    if len(body) > MAX_BODY:
        raise SureChemblError("reply larger than 64 MB")
    if length is not None and int(length) != len(body):
        raise SureChemblError(f"short reply: {len(body)} of {length} bytes")
    return body


def _request(url, body=None, tries=5):
    data = None if body is None else json.dumps(body).encode()
    headers = {"User-Agent": UA, "Accept": "application/json"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    last = None
    for attempt in range(tries):
        req = urllib.request.Request(url, data=data, headers=headers)
        try:
            with _open(req, timeout=180) as r:
                status, ctype, raw = r.status, r.headers.get("Content-Type", ""), _read(r)
        except urllib.error.HTTPError as e:
            status, ctype = e.code, e.headers.get("Content-Type", "")
            try:
                raw = _read(e)
            finally:
                e.close()
        except (OSError, http.client.HTTPException) as e:
            last = e
            time.sleep(2 * (attempt + 1))
            continue
        if status in (502, 504):
            last = SureChemblError(f"HTTP {status}")
            time.sleep(2 * (attempt + 1))
            continue
        return status, ctype, raw
    raise SureChemblError(f"{url}: no answer after {tries} tries ({last})")


def _json(ctype, raw):
    if ctype.split(";")[0].strip().lower() != "application/json":
        raise SureChemblError(f"expected JSON, got {ctype!r}")
    try:
        return json.loads(raw.decode("utf-8"), object_pairs_hook=_no_dups,
                          parse_constant=_bad_constant)
    except (UnicodeDecodeError, ValueError) as e:
        raise SureChemblError(f"unreadable JSON: {e}") from None


def _call(url, body=None):
    status, ctype, raw = _request(url, body)
    j = _json(ctype, raw)
    if status != 200:
        raise SureChemblError(f"HTTP {status}: {str(j)[:200]}")
    if isinstance(j, dict) and ("error" in j or "detail" in j):
        raise SureChemblError(f"error in a 200 reply: {str(j)[:200]}")
    return j


def chem_id(x):
    """2871, '2871' or 'SCHEMBL2871' -> 2871."""
    m = CID.match(str(x).strip())
    if not m:
        raise ValueError(f"not a SureChEMBL compound id: {x!r}")
    return int(m.group(1))


def compound(x):
    """One compound by SureChEMBL id. NotFound only for the API's exact reply."""
    n = chem_id(x)
    status, ctype, raw = _request(f"{API}/chemical/id?ids={n}")
    j = _json(ctype, raw)
    if status == 404 and j == {"error": "Chemical not found"}:
        raise NotFound(f"SCHEMBL{n}")
    if status != 200 or not isinstance(j, list):
        raise SureChemblError(f"SCHEMBL{n}: HTTP {status}: {str(j)[:200]}")
    if len(j) != 1 or not isinstance(j[0], dict):
        raise SureChemblError(f"SCHEMBL{n}: expected one record, got {len(j)}")
    r = j[0]
    if str(r.get("id")) != str(n) or str(r.get("chemical_id")) != str(n):
        raise SureChemblError(f"asked for SCHEMBL{n}, got id {r.get('id')!r}")
    for k in ("smiles", "inchi", "inchi_key"):
        if not isinstance(r.get(k), str) or not r[k]:
            raise SureChemblError(f"SCHEMBL{n}: missing {k}")
    if not IKEY.match(r["inchi_key"]):
        raise SureChemblError(f"SCHEMBL{n}: malformed InChIKey {r['inchi_key']!r}")
    mw = r.get("mol_weight")
    if type(mw) not in (int, float):
        raise SureChemblError(f"SCHEMBL{n}: malformed mol_weight {mw!r}")
    return {"schembl_id": f"SCHEMBL{n}", "id": n, "name": r.get("name"),
            "smiles": r["smiles"], "inchi": r["inchi"], "inchi_key": r["inchi_key"],
            "mol_formula": r.get("mol_formula"), "mol_weight": mw}


def find(smiles, mode="identical"):
    """SureChEMBL ids whose structure is identical to, or has the same connectivity as, SMILES."""
    if mode not in ("identical", "connectivity"):
        raise ValueError("mode must be 'identical' or 'connectivity'")
    j = _call(f"{API}/search/structure",
              {"struct": smiles, "struct_search_type": mode, "page": 1, "items_per_page": 100})
    if not isinstance(j, dict) or j.get("structure") != smiles or j.get("search_type") != mode:
        raise SureChemblError("structure search reply does not echo the query")
    ids, total = j.get("chemical_ids"), j.get("total")
    if type(total) is not int or not isinstance(ids, list) or any(type(i) is not int for i in ids):
        raise SureChemblError("malformed structure search reply")
    if total > len(ids):
        raise TooMany(f"{total} matches; this helper fetches one page of 100")
    if total != len(ids) or len(set(ids)) != len(ids):
        raise SureChemblError(f"total {total} but {len(ids)} ids (or repeats)")
    return ids


def _doc_page(n, per_page):
    j = _call(f"{API}/search/documents_for_structures?chemicalIds={n}"
              f"&page=1&itemsPerPage={per_page}")
    if not isinstance(j, dict) or type(j.get("numFound")) is not int \
            or not isinstance(j.get("docs"), list):
        raise SureChemblError("malformed documents reply")
    if j.get("start") != 0:
        raise SureChemblError(f"reply starts at {j.get('start')!r}, not 0")
    if j["numFound"] == 0 and j["docs"]:
        raise SureChemblError("numFound 0 but documents returned")
    return j


def _str_list(v, what):
    if v is None:
        return []
    if not isinstance(v, list) or any(not isinstance(x, str) for x in v):
        raise SureChemblError(f"malformed {what}: {v!r}")
    return v


def documents(x, limit=5000):
    """Patent publications whose extracted chemistry includes this compound, up to `limit`.

    One request for the whole list: paging this endpoint is not stable (see the page).
    Raises NotFound for an unknown compound and TooMany above `limit`. `complete` is True
    only when the reply starts at 0 and holds exactly numFound distinct publications.
    """
    n = compound(x)["id"]          # the endpoint answers an unknown id with an empty 200
    found = _doc_page(n, 1)["numFound"]
    if found > limit:
        raise TooMany(f"SCHEMBL{n} is in {found} publications (limit {limit})")
    docs = []
    if found:
        j = _doc_page(n, found)
        if j["numFound"] != found:
            raise SureChemblError(f"numFound changed from {found} to {j['numFound']}")
        seen = set()
        for d in j["docs"]:
            u = d.get("ucid") if isinstance(d, dict) else None
            if not isinstance(u, str) or not UCID.fullmatch(u):
                raise SureChemblError(f"malformed publication id {u!r}")
            if u in seen:
                raise SureChemblError(f"publication {u} listed twice")
            seen.add(u)
            pd = d.get("pd")
            if type(pd) is not int or not 10000101 <= pd <= 99991231:
                raise SureChemblError(f"{u}: malformed publication date {pd!r}")
            titles = _str_list(d.get("ttl_en"), f"{u} title")
            docs.append({"ucid": u, "published": str(pd),
                         "assignees": list(dict.fromkeys(_str_list(d.get("pa"), f"{u} assignees"))),
                         "title": titles[0] if titles else None})
        if len(docs) > found:
            raise SureChemblError(f"{len(docs)} publications returned for numFound {found}")
        if not docs:
            raise SureChemblError(f"numFound {found} but no publications returned")
    return {"schembl_id": f"SCHEMBL{n}", "num_found": found, "returned": len(docs),
            "complete": len(docs) == found, "docs": docs}


def patent(ucid):
    """Bibliographic record and full text of one publication, e.g. 'US-4681893-A'."""
    if not isinstance(ucid, str) or not UCID.fullmatch(ucid):
        raise ValueError(f"not a publication id like 'US-4681893-A': {ucid!r}")
    status, ctype, raw = _request(f"{API}/patent/get_patent/{urllib.parse.quote(ucid)}")
    j = _json(ctype, raw)
    if status == 404 and j == {"detail": f"Patent not found: {ucid}"}:
        raise NotFound(ucid)
    if status != 200 or not isinstance(j, dict):
        raise SureChemblError(f"{ucid}: HTTP {status}: {str(j)[:200]}")
    if "error" in j or "detail" in j:
        raise SureChemblError(f"{ucid}: error in a 200 reply: {str(j)[:200]}")
    if j.get("ucid") != ucid:
        raise SureChemblError(f"asked for {ucid}, got {j.get('ucid')!r}")
    pdate = j.get("published_date")
    if not isinstance(pdate, str) or not re.fullmatch(r"[0-9]{8}", pdate):
        raise SureChemblError(f"{ucid}: malformed published_date {pdate!r}")

    def texts(key):
        v = j.get(key)
        if v is None:
            return None    # absent or null: the API did not send this section
        if not isinstance(v, list) or any(not isinstance(t, dict) or not isinstance(t.get("text"), str)
                                          for t in v):
            raise SureChemblError(f"{ucid}: malformed {key}")
        return [{"language": t.get("language"), "text": t["text"]} for t in v]

    return {"ucid": ucid, "published": pdate, "title": texts("title"),
            "abstract": texts("abstract_text"), "claims": texts("claims"),
            "description": texts("description")}


def export(x, out_dir, limit=5000):
    """Write the publications of a compound into a new directory: publications.tsv and
    publications.json (the query, the time, the counts and the TSV's sha256).

    Both files are written into a temporary directory that is renamed to `out_dir` in one
    step, so a reader sees both files or neither. An existing `out_dir` is refused.
    """
    import csv, datetime, hashlib, os, shutil, tempfile
    out_dir = os.path.abspath(out_dir)
    if os.path.exists(out_dir):
        raise SureChemblError(f"{out_dir} exists; export into a new directory")
    d = documents(x, limit)
    buf = io.StringIO()
    w = csv.writer(buf, delimiter="\t", lineterminator="\n")
    w.writerow(["ucid", "published", "assignees", "title"])
    for doc in sorted(d["docs"], key=lambda r: (r["published"], r["ucid"])):
        w.writerow([doc["ucid"], doc["published"], "|".join(doc["assignees"]), doc["title"] or ""])
    data = buf.getvalue().encode()
    meta = {"query": {"compound": d["schembl_id"], "limit": limit}, "num_found": d["num_found"],
            "returned": d["returned"], "complete": d["complete"],
            "written": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
            "source": API, "tsv": "publications.tsv",
            "tsv_sha256": hashlib.sha256(data).hexdigest(), "tsv_bytes": len(data),
            "licence": "CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)",
            "attribution": "SureChEMBL (https://www.surechembl.org), EMBL-EBI, CC BY 4.0"}
    tmp = tempfile.mkdtemp(dir=os.path.dirname(out_dir), prefix=".surechembl-export-")
    try:
        with open(os.path.join(tmp, "publications.tsv"), "wb") as fh:
            fh.write(data)
        with open(os.path.join(tmp, "publications.json"), "w") as fh:
            json.dump(meta, fh, indent=2)
        os.rename(tmp, out_dir)
    finally:
        if os.path.exists(tmp):
            shutil.rmtree(tmp)
    return meta


def check_export(out_dir):
    """The sidecar of an export directory, after checking it describes the TSV beside it."""
    import hashlib, os
    try:
        with open(os.path.join(out_dir, "publications.json")) as fh:
            meta = json.load(fh)
        with open(os.path.join(out_dir, "publications.tsv"), "rb") as fh:
            data = fh.read()
    except (OSError, ValueError) as e:
        raise SureChemblError(f"unreadable export {out_dir}: {e}") from None
    if meta.get("tsv_bytes") != len(data) or meta.get("tsv_sha256") != hashlib.sha256(data).hexdigest():
        raise SureChemblError(f"{out_dir}: publications.tsv does not match its sidecar")
    return meta


# ---------- bulk snapshot (needs pyarrow) ----------

class _Remote(io.RawIOBase):
    """Seekable read-only view of one pinned file over HTTP range requests."""

    def __init__(self, name):
        if name not in PIN:
            raise ValueError(name)
        self.url, (self.size, self.etag, _) = BULK + name, PIN[name]
        self.pos = 0
        req = urllib.request.Request(self.url, method="HEAD", headers={"User-Agent": UA})
        status, headers, _ = self._go(req)
        if status != 200 or int(headers.get("Content-Length", -1)) != self.size \
                or headers.get("ETag") != self.etag:
            raise NotPinned(f"{name}: not the pinned {SNAPSHOT} file "
                            f"(size {headers.get('Content-Length')}, ETag {headers.get('ETag')})")

    def _go(self, req, want=None):
        last = None
        for attempt in range(6):
            try:
                with _open(req, timeout=180) as r:
                    return r.status, r.headers, (_read_exact(r, want) if want else None)
            except urllib.error.HTTPError as e:
                e.close()
                if e.code == 412:
                    raise NotPinned(f"{self.url}: ETag changed (HTTP 412)") from None
                if e.code not in (502, 503, 504):
                    raise SureChemblError(f"{self.url}: HTTP {e.code}") from None
                last = e
            except (OSError, http.client.HTTPException, _Short) as e:
                last = e    # EBI's FTP host sometimes cuts a range reply short
            time.sleep(3 * (attempt + 1))
        raise SureChemblError(f"{self.url}: no complete answer after 6 tries ({last})")

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, off, whence=0):
        self.pos = off if whence == 0 else self.pos + off if whence == 1 else self.size + off
        return self.pos

    def readinto(self, b):
        n = min(len(b), self.size - self.pos)
        if n <= 0:
            return 0
        end = self.pos + n - 1
        req = urllib.request.Request(self.url, headers={
            "User-Agent": UA, "Range": f"bytes={self.pos}-{end}", "If-Match": self.etag})
        status, headers, data = self._go(req, n)
        if status != 206:
            raise SureChemblError(f"range read answered HTTP {status}, not 206")
        if headers.get("Content-Range") != f"bytes {self.pos}-{end}/{self.size}":
            raise SureChemblError(f"wrong Content-Range {headers.get('Content-Range')!r}")
        if headers.get("ETag") != self.etag:
            raise NotPinned(f"{self.url}: range reply ETag {headers.get('ETag')!r}, not the pin")
        b[:n] = data
        self.pos += n
        return n


class _Short(Exception):
    pass


def _read_exact(resp, n):
    length = resp.headers.get("Content-Length")
    if length is not None and int(length) != n:
        raise SureChemblError(f"range reply declares {length} bytes, asked for {n}")
    data = resp.read(n + 1)
    if len(data) != n:
        raise _Short(f"range read returned {len(data)} of {n} bytes")
    return data


def _parquet(name):
    import pyarrow.parquet as pq
    f = pq.ParquetFile(io.BufferedReader(_Remote(name), buffer_size=1 << 22))
    if f.metadata.num_rows != PIN[name][2]:
        raise NotPinned(f"{name}: {f.metadata.num_rows} rows, pinned {PIN[name][2]}")
    return f


def fields():
    """The field table of the snapshot. It must equal FIELDS exactly."""
    t = {r["id"]: r["field_name"] for r in _parquet("fields.parquet").read().to_pylist()}
    if t != FIELDS:
        raise SureChemblError(f"field table changed: {t}")
    return t


def patent_ids(ucids, row_groups=None):
    """Snapshot row id and DOCDB family id of each publication.

    patents.parquet is not sorted by publication number, so a full search reads the id and
    number columns of all 1,000 row groups (about 690 MB). `row_groups` limits the search.
    Returns (found, missing, searched_all).
    """
    want = set(ucids)
    f = _parquet("patents.parquet")
    groups = range(f.num_row_groups) if row_groups is None else row_groups
    found = {}
    for g in groups:
        for r in f.read_row_group(g, columns=["id", "patent_number", "family_id"]).to_pylist():
            if r["patent_number"] in want:
                if r["patent_number"] in found:
                    raise SureChemblError(f"{r['patent_number']} has two rows")
                found[r["patent_number"]] = {"id": r["id"], "family_id": r["family_id"]}
    searched_all = row_groups is None or set(groups) == set(range(f.num_row_groups))
    return found, sorted(want - set(found)), searched_all


def compounds_in(patent_row_ids):
    """{patent row id: {compound id: [field ids]}} from patent_compound_map.parquet.

    The map is sorted by patent row id (one patent can straddle two row groups); only the
    row groups whose range covers an id are read.
    """
    want = set(patent_row_ids)
    f = _parquet("patent_compound_map.parquet")
    md, ranges = f.metadata, []
    for g in range(md.num_row_groups):
        st = md.row_group(g).column(0).statistics
        if md.row_group(g).column(0).path_in_schema != "patent_id" or st is None \
                or not st.has_min_max:
            raise SureChemblError("map row groups lack patent_id statistics")
        ranges.append((st.min, st.max))
    if any(ranges[i][1] > ranges[i + 1][0] for i in range(len(ranges) - 1)):
        raise SureChemblError("map is not sorted by patent_id; this lookup would be wrong")
    out = {p: {} for p in want}
    for g, (lo, hi) in enumerate(ranges):
        if any(lo <= p <= hi for p in want):
            for r in f.read_row_group(g).to_pylist():
                if r["patent_id"] in want:
                    if r["field_id"] not in FIELDS:
                        raise SureChemblError(f"unknown field id {r['field_id']}")
                    out[r["patent_id"]].setdefault(r["compound_id"], []).append(r["field_id"])
    return {p: {c: sorted(set(fs)) for c, fs in cs.items()} for p, cs in out.items()}
PYEOF
python -c "import surechembl; print('surechembl helper ready, snapshot', surechembl.SNAPSHOT)"
```

## Look up a compound

`compound()` takes a SureChEMBL id with or without the `SCHEMBL` prefix. `find()` turns a SMILES
string into SureChEMBL ids. Use `identical` for the exact structure, stereochemistry included,
and `connectivity` for compounds with the same connectivity, which gathers stereoisomers.
The API's substructure and similarity searches are left out, because their paging is not
documented well enough to check.

SureChEMBL cannot be searched by InChIKey. Go through SMILES, or through UniChem, which maps
InChIKeys to SureChEMBL ids.

```python
import surechembl as sc

c = sc.compound("SCHEMBL1065")
print(c["schembl_id"], c["inchi_key"], c["mol_formula"])
atorvastatin = "CC(C)c1c(C(=O)Nc2ccccc2)c(-c2ccccc2)c(-c2ccc(F)cc2)n1CC[C@@H](O)C[C@@H](O)CC(=O)O"
print("identical:", sc.find(atorvastatin))
print("connectivity:", len(sc.find(atorvastatin, "connectivity")), "ids")
try:
    sc.compound(999999999999)
except sc.NotFound as e:
    print("not in SureChEMBL:", e)
```

Output on 2026-12-15:

```
SCHEMBL1065 NBRUYSABHAXNLL-ZEQRLZLVSA-N C31H26F4N2O4
identical: [3831]
connectivity: 11 ids
not in SureChEMBL: SCHEMBL999999999999
```

## Which publications contain a compound

`documents()` lists the publications whose extracted chemistry includes the compound, up to
`limit`. Three
traps in the endpoint shape it:

1. **It answers an unknown compound with an empty 200,** the same as a compound in no patent.
   `documents()` looks the compound up first, so an unknown id raises `NotFound`.
2. **With no id it silently searches SCHEMBL105** (methanesulfonic acid, 713,854 publications),
   and two ids are combined with AND. The helper always sends exactly one id.
3. **Paging is not stable.** The results are ranked by a score that ties for every publication,
   and the order changes between requests. Fetching thianthrene (SCHEMBL29310393) in four pages
   of 5,000 gave 15,570 distinct publications, and page 1 at 2,000 rows came back in a different
   order from pages 1 and 2 at 1,000. So `documents()` asks for the count first, then fetches
   the whole list in one request, and refuses (`TooMany`) above `limit` (default 5,000). Common
   compounds such as cholesterol (775,189 publications) are a question for the bulk files.

`numFound` itself is not always met: for thianthrene the single 15,575-row request returned
15,570 distinct publications. `documents()` reports `num_found`, `returned` and `complete`
rather than hiding the gap.

```python
import surechembl as sc

import collections

d = sc.documents("SCHEMBL1065")
print(d["num_found"], "found,", d["returned"], "returned, complete:", d["complete"])
print(dict(sorted(collections.Counter(doc["ucid"][:2] for doc in d["docs"]).items())))
first = min(d["docs"], key=lambda doc: doc["published"])
print("earliest:", first["ucid"], first["published"], first["assignees"][0])
```

Output on 2026-12-15:

```
21 found, 21 returned, complete: True
{'EP': 6, 'US': 13, 'WO': 2}
earliest: US-4681893-A 19870721 WARNER LAMBERT CO
```

`patent("US-4681893-A")` returns that publication's titles, abstract, claims and description,
each a list of texts with their language. A section the API did not send (absent or null) is
`None`; an empty list means the API sent the section with nothing in it. A compound hit "in the
claims" can only be checked against text when `claims` is not `None`. Its English title is "Trans-6-[2-(3- or 4-carboxamido-substituted
pyrrol-1-yl)alkyl]-4-hydroxypyran-2-one inhibitors of cholesterol synthesis": this is the 1987
Warner-Lambert patent behind atorvastatin.

## Which field a compound came from (bulk snapshot)

The bulk snapshot says where in a publication each compound was found. The block below finds
US-4681893-A's row id and reads its compounds. To keep the run short it searches only the first
of the 1,000 row groups of `patents.parquet`, where this 1987 patent sits; for any other
publication, call `patent_ids()` without `row_groups` (about 690 MB of reads) or download
`patents.parquet` once. `searched_all` tells you whether a missing publication was truly
searched for.

```python
import collections
import surechembl as sc

names = sc.FIELD_LABEL
found, missing, searched_all = sc.patent_ids(["US-4681893-A"], row_groups=[0])
row = found["US-4681893-A"]
print("row", row["id"], "family", row["family_id"], "searched all row groups:", searched_all)
cs = sc.compounds_in([row["id"]])[row["id"]]
counts = collections.Counter(f for fs in cs.values() for f in fs)
print(len(cs), "compounds:", {names[f]: n for f, n in sorted(counts.items())})
in_claims = [c for c, fs in cs.items() if 2 in fs]
print(len(in_claims), "in the claims; SCHEMBL1065 fields:", [names[f] for f in cs[1065]])
print("SCHEMBL2156 fields:", [names[f] for f in cs[2156]], "->", sc.compound(2156)["inchi_key"])
```

Output on 2026-12-15 (snapshot 2026-11-03):

```
row 5 family 25352470 searched all row groups: False
147 compounds: {'description': 145, 'claims': 29, 'abstract': 2, 'title': 4}
29 in the claims; SCHEMBL1065 fields: ['description', 'claims']
SCHEMBL2156 fields: ['description', 'claims', 'abstract', 'title'] -> HVYWMOMLDIMFJA-DPAQBDIFSA-N
```

SCHEMBL2156 is cholesterol. It was extracted from every text field of this patent, title and
claims included, because the patent is about inhibiting cholesterol synthesis. This is what
automated extraction looks like: the field tells you where a name occurred, not what the patent
claims.

## Get the files

`export()` writes the publications for a compound into a new directory: `publications.tsv`, and
`publications.json` with the query, the UTC time of writing, the API's `numFound` and the
number returned, the licence, the attribution line, and the TSV's size and sha256. Both files
are written into a temporary directory that is renamed into place in one step, so a reader sees
both or neither, and an existing directory is refused rather than overwritten. A reply that
reports publications but returns none raises before anything is written. `check_export()`
confirms the TSV still matches its sidecar.

```python
import surechembl as sc

meta = sc.export("SCHEMBL1065", "surechembl_SCHEMBL1065")
checked = sc.check_export("surechembl_SCHEMBL1065")
print(checked["query"]["compound"], checked["num_found"], checked["returned"],
      checked["complete"], checked["tsv_bytes"], "bytes")
```

Output on 2026-12-15:

```
SCHEMBL1065 21 21 True 3622 bytes
```

## Joining to other skills

Join on InChIKey or SureChEMBL id, never on names. A patent's chemical name is what the
extraction read, and the same compound is often extracted under several names.

- **`chembl`:** both report standard InChIKeys. Join on the full InChIKey; the first block alone
  (the connectivity layer) also matches stereoisomers.
- **`pubchem`:** match on InChIKey. A PubChem parent compound can gather forms that SureChEMBL
  records as separate compounds, so join on the exact compound, not the parent.
- **UniChem**, the EMBL-EBI cross-reference service, maps an InChIKey to SureChEMBL ids, which is
  the way in when you start from an InChIKey. A UniChem skill is being written; until then, use
  `find()` with a SMILES string.

## Try it

Self-contained: it makes its own directory, installs `pyarrow` into a local environment, writes
the helper, checks live values and the pinned snapshot, and then feeds each guard a stubbed bad
reply so a broken guard fails here. It reads about 10 MB and takes two to three minutes, most of
it the row-group reads.

These are invariants, true as long as SureChEMBL keeps its ids:

- SCHEMBL1065 has the InChIKey `NBRUYSABHAXNLL-ZEQRLZLVSA-N`;
- ezetimibe's SMILES finds exactly SCHEMBL2871, and atorvastatin's exactly SCHEMBL3831;
- unknown compounds and publications raise `NotFound`.

These are exact for the pinned snapshot 2026-11-03:

- the field table: 1 `desc`, 2 `clms`, 3 `abst`, 4 `ttl`, 5 `image`, 6 `molattachment`;
- US-4681893-A is row 5 of `patents.parquet`, DOCDB family 25352470;
- it has 147 compounds: 145 in the description, 29 in the claims, 4 in the title and 2 in the
  abstract, with SCHEMBL1065 in the description and claims and cholesterol in all four.

The publication count for SCHEMBL1065 is live and is checked as a floor (21 on 2026-12-15).

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
python3 -m venv .venv && . .venv/bin/activate && pip install -q pyarrow==24.0.0 || exit 1
cat > surechembl.py <<'PYEOF'
"""SureChEMBL: compounds extracted from patents (EMBL-EBI), CC BY 4.0.

Live REST API (no key):  https://www.surechembl.org/api
Pinned bulk snapshot:    https://ftp.ebi.ac.uk/pub/databases/chembl/SureChEMBL/bulk_data/2026-11-03/
The API functions use the Python standard library only. The bulk functions need pyarrow.
"""
import http.client
import io
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://www.surechembl.org/api"
SNAPSHOT = "2026-11-03"
BULK = "https://ftp.ebi.ac.uk/pub/databases/chembl/SureChEMBL/bulk_data/" + SNAPSHOT + "/"
UA = "heurekaskills-surechembl/1.0 (+https://heurekaskills.com)"
MAX_BODY = 64 << 20

# Snapshot 2026-11-03, measured 2026-12-15: size, ETag and Parquet row count of each file used.
PIN = {
    "fields.parquet": (1718, '"6b6-65f5525331462"', 6),
    "patents.parquet": (6206465629, '"171ef265d-65f59235aa77f"', 47102664),
    "patent_compound_map.parquet": (5151081297, '"133074351-65f593be3cf22"', 1597513722),
}
FIELDS = {1: "desc", 2: "clms", 3: "abst", 4: "ttl", 5: "image", 6: "molattachment"}
FIELD_LABEL = {1: "description", 2: "claims", 3: "abstract", 4: "title",
               5: "image (chemical drawing)", 6: "MOL attachment"}

UCID = re.compile(r"^[A-Z]{2}-[0-9A-Z]+-[A-Z][0-9]?$")
IKEY = re.compile(r"^[A-Z]{14}-[A-Z]{10}-[A-Z]$")
CID = re.compile(r"^(?:SCHEMBL)?([1-9][0-9]{0,11})$")

_open = urllib.request.urlopen  # replaced by stubs in Try it


class SureChemblError(Exception):
    """Any failure: transport, malformed reply, contradiction. Never means 'none found'."""


class NotFound(SureChemblError):
    """SureChEMBL's exact not-found reply for the requested id."""


class TooMany(SureChemblError):
    """More results than this helper will fetch in one request."""


class NotPinned(SureChemblError):
    """A bulk file is not the pinned 2026-11-03 file."""


def _no_dups(pairs):
    out = {}
    for k, v in pairs:
        if k in out:
            raise SureChemblError(f"duplicate JSON key {k!r}")
        out[k] = v
    return out


def _bad_constant(name):
    raise SureChemblError(f"non-JSON number {name}")


def _read(resp):
    length = resp.headers.get("Content-Length")
    body = resp.read(MAX_BODY + 1)
    if len(body) > MAX_BODY:
        raise SureChemblError("reply larger than 64 MB")
    if length is not None and int(length) != len(body):
        raise SureChemblError(f"short reply: {len(body)} of {length} bytes")
    return body


def _request(url, body=None, tries=5):
    data = None if body is None else json.dumps(body).encode()
    headers = {"User-Agent": UA, "Accept": "application/json"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    last = None
    for attempt in range(tries):
        req = urllib.request.Request(url, data=data, headers=headers)
        try:
            with _open(req, timeout=180) as r:
                status, ctype, raw = r.status, r.headers.get("Content-Type", ""), _read(r)
        except urllib.error.HTTPError as e:
            status, ctype = e.code, e.headers.get("Content-Type", "")
            try:
                raw = _read(e)
            finally:
                e.close()
        except (OSError, http.client.HTTPException) as e:
            last = e
            time.sleep(2 * (attempt + 1))
            continue
        if status in (502, 504):
            last = SureChemblError(f"HTTP {status}")
            time.sleep(2 * (attempt + 1))
            continue
        return status, ctype, raw
    raise SureChemblError(f"{url}: no answer after {tries} tries ({last})")


def _json(ctype, raw):
    if ctype.split(";")[0].strip().lower() != "application/json":
        raise SureChemblError(f"expected JSON, got {ctype!r}")
    try:
        return json.loads(raw.decode("utf-8"), object_pairs_hook=_no_dups,
                          parse_constant=_bad_constant)
    except (UnicodeDecodeError, ValueError) as e:
        raise SureChemblError(f"unreadable JSON: {e}") from None


def _call(url, body=None):
    status, ctype, raw = _request(url, body)
    j = _json(ctype, raw)
    if status != 200:
        raise SureChemblError(f"HTTP {status}: {str(j)[:200]}")
    if isinstance(j, dict) and ("error" in j or "detail" in j):
        raise SureChemblError(f"error in a 200 reply: {str(j)[:200]}")
    return j


def chem_id(x):
    """2871, '2871' or 'SCHEMBL2871' -> 2871."""
    m = CID.match(str(x).strip())
    if not m:
        raise ValueError(f"not a SureChEMBL compound id: {x!r}")
    return int(m.group(1))


def compound(x):
    """One compound by SureChEMBL id. NotFound only for the API's exact reply."""
    n = chem_id(x)
    status, ctype, raw = _request(f"{API}/chemical/id?ids={n}")
    j = _json(ctype, raw)
    if status == 404 and j == {"error": "Chemical not found"}:
        raise NotFound(f"SCHEMBL{n}")
    if status != 200 or not isinstance(j, list):
        raise SureChemblError(f"SCHEMBL{n}: HTTP {status}: {str(j)[:200]}")
    if len(j) != 1 or not isinstance(j[0], dict):
        raise SureChemblError(f"SCHEMBL{n}: expected one record, got {len(j)}")
    r = j[0]
    if str(r.get("id")) != str(n) or str(r.get("chemical_id")) != str(n):
        raise SureChemblError(f"asked for SCHEMBL{n}, got id {r.get('id')!r}")
    for k in ("smiles", "inchi", "inchi_key"):
        if not isinstance(r.get(k), str) or not r[k]:
            raise SureChemblError(f"SCHEMBL{n}: missing {k}")
    if not IKEY.match(r["inchi_key"]):
        raise SureChemblError(f"SCHEMBL{n}: malformed InChIKey {r['inchi_key']!r}")
    mw = r.get("mol_weight")
    if type(mw) not in (int, float):
        raise SureChemblError(f"SCHEMBL{n}: malformed mol_weight {mw!r}")
    return {"schembl_id": f"SCHEMBL{n}", "id": n, "name": r.get("name"),
            "smiles": r["smiles"], "inchi": r["inchi"], "inchi_key": r["inchi_key"],
            "mol_formula": r.get("mol_formula"), "mol_weight": mw}


def find(smiles, mode="identical"):
    """SureChEMBL ids whose structure is identical to, or has the same connectivity as, SMILES."""
    if mode not in ("identical", "connectivity"):
        raise ValueError("mode must be 'identical' or 'connectivity'")
    j = _call(f"{API}/search/structure",
              {"struct": smiles, "struct_search_type": mode, "page": 1, "items_per_page": 100})
    if not isinstance(j, dict) or j.get("structure") != smiles or j.get("search_type") != mode:
        raise SureChemblError("structure search reply does not echo the query")
    ids, total = j.get("chemical_ids"), j.get("total")
    if type(total) is not int or not isinstance(ids, list) or any(type(i) is not int for i in ids):
        raise SureChemblError("malformed structure search reply")
    if total > len(ids):
        raise TooMany(f"{total} matches; this helper fetches one page of 100")
    if total != len(ids) or len(set(ids)) != len(ids):
        raise SureChemblError(f"total {total} but {len(ids)} ids (or repeats)")
    return ids


def _doc_page(n, per_page):
    j = _call(f"{API}/search/documents_for_structures?chemicalIds={n}"
              f"&page=1&itemsPerPage={per_page}")
    if not isinstance(j, dict) or type(j.get("numFound")) is not int \
            or not isinstance(j.get("docs"), list):
        raise SureChemblError("malformed documents reply")
    if j.get("start") != 0:
        raise SureChemblError(f"reply starts at {j.get('start')!r}, not 0")
    if j["numFound"] == 0 and j["docs"]:
        raise SureChemblError("numFound 0 but documents returned")
    return j


def _str_list(v, what):
    if v is None:
        return []
    if not isinstance(v, list) or any(not isinstance(x, str) for x in v):
        raise SureChemblError(f"malformed {what}: {v!r}")
    return v


def documents(x, limit=5000):
    """Patent publications whose extracted chemistry includes this compound, up to `limit`.

    One request for the whole list: paging this endpoint is not stable (see the page).
    Raises NotFound for an unknown compound and TooMany above `limit`. `complete` is True
    only when the reply starts at 0 and holds exactly numFound distinct publications.
    """
    n = compound(x)["id"]          # the endpoint answers an unknown id with an empty 200
    found = _doc_page(n, 1)["numFound"]
    if found > limit:
        raise TooMany(f"SCHEMBL{n} is in {found} publications (limit {limit})")
    docs = []
    if found:
        j = _doc_page(n, found)
        if j["numFound"] != found:
            raise SureChemblError(f"numFound changed from {found} to {j['numFound']}")
        seen = set()
        for d in j["docs"]:
            u = d.get("ucid") if isinstance(d, dict) else None
            if not isinstance(u, str) or not UCID.fullmatch(u):
                raise SureChemblError(f"malformed publication id {u!r}")
            if u in seen:
                raise SureChemblError(f"publication {u} listed twice")
            seen.add(u)
            pd = d.get("pd")
            if type(pd) is not int or not 10000101 <= pd <= 99991231:
                raise SureChemblError(f"{u}: malformed publication date {pd!r}")
            titles = _str_list(d.get("ttl_en"), f"{u} title")
            docs.append({"ucid": u, "published": str(pd),
                         "assignees": list(dict.fromkeys(_str_list(d.get("pa"), f"{u} assignees"))),
                         "title": titles[0] if titles else None})
        if len(docs) > found:
            raise SureChemblError(f"{len(docs)} publications returned for numFound {found}")
        if not docs:
            raise SureChemblError(f"numFound {found} but no publications returned")
    return {"schembl_id": f"SCHEMBL{n}", "num_found": found, "returned": len(docs),
            "complete": len(docs) == found, "docs": docs}


def patent(ucid):
    """Bibliographic record and full text of one publication, e.g. 'US-4681893-A'."""
    if not isinstance(ucid, str) or not UCID.fullmatch(ucid):
        raise ValueError(f"not a publication id like 'US-4681893-A': {ucid!r}")
    status, ctype, raw = _request(f"{API}/patent/get_patent/{urllib.parse.quote(ucid)}")
    j = _json(ctype, raw)
    if status == 404 and j == {"detail": f"Patent not found: {ucid}"}:
        raise NotFound(ucid)
    if status != 200 or not isinstance(j, dict):
        raise SureChemblError(f"{ucid}: HTTP {status}: {str(j)[:200]}")
    if "error" in j or "detail" in j:
        raise SureChemblError(f"{ucid}: error in a 200 reply: {str(j)[:200]}")
    if j.get("ucid") != ucid:
        raise SureChemblError(f"asked for {ucid}, got {j.get('ucid')!r}")
    pdate = j.get("published_date")
    if not isinstance(pdate, str) or not re.fullmatch(r"[0-9]{8}", pdate):
        raise SureChemblError(f"{ucid}: malformed published_date {pdate!r}")

    def texts(key):
        v = j.get(key)
        if v is None:
            return None    # absent or null: the API did not send this section
        if not isinstance(v, list) or any(not isinstance(t, dict) or not isinstance(t.get("text"), str)
                                          for t in v):
            raise SureChemblError(f"{ucid}: malformed {key}")
        return [{"language": t.get("language"), "text": t["text"]} for t in v]

    return {"ucid": ucid, "published": pdate, "title": texts("title"),
            "abstract": texts("abstract_text"), "claims": texts("claims"),
            "description": texts("description")}


def export(x, out_dir, limit=5000):
    """Write the publications of a compound into a new directory: publications.tsv and
    publications.json (the query, the time, the counts and the TSV's sha256).

    Both files are written into a temporary directory that is renamed to `out_dir` in one
    step, so a reader sees both files or neither. An existing `out_dir` is refused.
    """
    import csv, datetime, hashlib, os, shutil, tempfile
    out_dir = os.path.abspath(out_dir)
    if os.path.exists(out_dir):
        raise SureChemblError(f"{out_dir} exists; export into a new directory")
    d = documents(x, limit)
    buf = io.StringIO()
    w = csv.writer(buf, delimiter="\t", lineterminator="\n")
    w.writerow(["ucid", "published", "assignees", "title"])
    for doc in sorted(d["docs"], key=lambda r: (r["published"], r["ucid"])):
        w.writerow([doc["ucid"], doc["published"], "|".join(doc["assignees"]), doc["title"] or ""])
    data = buf.getvalue().encode()
    meta = {"query": {"compound": d["schembl_id"], "limit": limit}, "num_found": d["num_found"],
            "returned": d["returned"], "complete": d["complete"],
            "written": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
            "source": API, "tsv": "publications.tsv",
            "tsv_sha256": hashlib.sha256(data).hexdigest(), "tsv_bytes": len(data),
            "licence": "CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)",
            "attribution": "SureChEMBL (https://www.surechembl.org), EMBL-EBI, CC BY 4.0"}
    tmp = tempfile.mkdtemp(dir=os.path.dirname(out_dir), prefix=".surechembl-export-")
    try:
        with open(os.path.join(tmp, "publications.tsv"), "wb") as fh:
            fh.write(data)
        with open(os.path.join(tmp, "publications.json"), "w") as fh:
            json.dump(meta, fh, indent=2)
        os.rename(tmp, out_dir)
    finally:
        if os.path.exists(tmp):
            shutil.rmtree(tmp)
    return meta


def check_export(out_dir):
    """The sidecar of an export directory, after checking it describes the TSV beside it."""
    import hashlib, os
    try:
        with open(os.path.join(out_dir, "publications.json")) as fh:
            meta = json.load(fh)
        with open(os.path.join(out_dir, "publications.tsv"), "rb") as fh:
            data = fh.read()
    except (OSError, ValueError) as e:
        raise SureChemblError(f"unreadable export {out_dir}: {e}") from None
    if meta.get("tsv_bytes") != len(data) or meta.get("tsv_sha256") != hashlib.sha256(data).hexdigest():
        raise SureChemblError(f"{out_dir}: publications.tsv does not match its sidecar")
    return meta


# ---------- bulk snapshot (needs pyarrow) ----------

class _Remote(io.RawIOBase):
    """Seekable read-only view of one pinned file over HTTP range requests."""

    def __init__(self, name):
        if name not in PIN:
            raise ValueError(name)
        self.url, (self.size, self.etag, _) = BULK + name, PIN[name]
        self.pos = 0
        req = urllib.request.Request(self.url, method="HEAD", headers={"User-Agent": UA})
        status, headers, _ = self._go(req)
        if status != 200 or int(headers.get("Content-Length", -1)) != self.size \
                or headers.get("ETag") != self.etag:
            raise NotPinned(f"{name}: not the pinned {SNAPSHOT} file "
                            f"(size {headers.get('Content-Length')}, ETag {headers.get('ETag')})")

    def _go(self, req, want=None):
        last = None
        for attempt in range(6):
            try:
                with _open(req, timeout=180) as r:
                    return r.status, r.headers, (_read_exact(r, want) if want else None)
            except urllib.error.HTTPError as e:
                e.close()
                if e.code == 412:
                    raise NotPinned(f"{self.url}: ETag changed (HTTP 412)") from None
                if e.code not in (502, 503, 504):
                    raise SureChemblError(f"{self.url}: HTTP {e.code}") from None
                last = e
            except (OSError, http.client.HTTPException, _Short) as e:
                last = e    # EBI's FTP host sometimes cuts a range reply short
            time.sleep(3 * (attempt + 1))
        raise SureChemblError(f"{self.url}: no complete answer after 6 tries ({last})")

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, off, whence=0):
        self.pos = off if whence == 0 else self.pos + off if whence == 1 else self.size + off
        return self.pos

    def readinto(self, b):
        n = min(len(b), self.size - self.pos)
        if n <= 0:
            return 0
        end = self.pos + n - 1
        req = urllib.request.Request(self.url, headers={
            "User-Agent": UA, "Range": f"bytes={self.pos}-{end}", "If-Match": self.etag})
        status, headers, data = self._go(req, n)
        if status != 206:
            raise SureChemblError(f"range read answered HTTP {status}, not 206")
        if headers.get("Content-Range") != f"bytes {self.pos}-{end}/{self.size}":
            raise SureChemblError(f"wrong Content-Range {headers.get('Content-Range')!r}")
        if headers.get("ETag") != self.etag:
            raise NotPinned(f"{self.url}: range reply ETag {headers.get('ETag')!r}, not the pin")
        b[:n] = data
        self.pos += n
        return n


class _Short(Exception):
    pass


def _read_exact(resp, n):
    length = resp.headers.get("Content-Length")
    if length is not None and int(length) != n:
        raise SureChemblError(f"range reply declares {length} bytes, asked for {n}")
    data = resp.read(n + 1)
    if len(data) != n:
        raise _Short(f"range read returned {len(data)} of {n} bytes")
    return data


def _parquet(name):
    import pyarrow.parquet as pq
    f = pq.ParquetFile(io.BufferedReader(_Remote(name), buffer_size=1 << 22))
    if f.metadata.num_rows != PIN[name][2]:
        raise NotPinned(f"{name}: {f.metadata.num_rows} rows, pinned {PIN[name][2]}")
    return f


def fields():
    """The field table of the snapshot. It must equal FIELDS exactly."""
    t = {r["id"]: r["field_name"] for r in _parquet("fields.parquet").read().to_pylist()}
    if t != FIELDS:
        raise SureChemblError(f"field table changed: {t}")
    return t


def patent_ids(ucids, row_groups=None):
    """Snapshot row id and DOCDB family id of each publication.

    patents.parquet is not sorted by publication number, so a full search reads the id and
    number columns of all 1,000 row groups (about 690 MB). `row_groups` limits the search.
    Returns (found, missing, searched_all).
    """
    want = set(ucids)
    f = _parquet("patents.parquet")
    groups = range(f.num_row_groups) if row_groups is None else row_groups
    found = {}
    for g in groups:
        for r in f.read_row_group(g, columns=["id", "patent_number", "family_id"]).to_pylist():
            if r["patent_number"] in want:
                if r["patent_number"] in found:
                    raise SureChemblError(f"{r['patent_number']} has two rows")
                found[r["patent_number"]] = {"id": r["id"], "family_id": r["family_id"]}
    searched_all = row_groups is None or set(groups) == set(range(f.num_row_groups))
    return found, sorted(want - set(found)), searched_all


def compounds_in(patent_row_ids):
    """{patent row id: {compound id: [field ids]}} from patent_compound_map.parquet.

    The map is sorted by patent row id (one patent can straddle two row groups); only the
    row groups whose range covers an id are read.
    """
    want = set(patent_row_ids)
    f = _parquet("patent_compound_map.parquet")
    md, ranges = f.metadata, []
    for g in range(md.num_row_groups):
        st = md.row_group(g).column(0).statistics
        if md.row_group(g).column(0).path_in_schema != "patent_id" or st is None \
                or not st.has_min_max:
            raise SureChemblError("map row groups lack patent_id statistics")
        ranges.append((st.min, st.max))
    if any(ranges[i][1] > ranges[i + 1][0] for i in range(len(ranges) - 1)):
        raise SureChemblError("map is not sorted by patent_id; this lookup would be wrong")
    out = {p: {} for p in want}
    for g, (lo, hi) in enumerate(ranges):
        if any(lo <= p <= hi for p in want):
            for r in f.read_row_group(g).to_pylist():
                if r["patent_id"] in want:
                    if r["field_id"] not in FIELDS:
                        raise SureChemblError(f"unknown field id {r['field_id']}")
                    out[r["patent_id"]].setdefault(r["compound_id"], []).append(r["field_id"])
    return {p: {c: sorted(set(fs)) for c, fs in cs.items()} for p, cs in out.items()}
PYEOF
cat > test_surechembl.py <<'PYEOF'
import collections, email.message, io, json, sys, urllib.error
sys.path.insert(0, ".")
import surechembl as sc

n_ok = 0


def ok(msg):
    global n_ok
    n_ok += 1
    print("ok  ", msg)


def raises(cls, fn, *a, text=None, **k):
    try:
        fn(*a, **k)
    except cls as e:
        if type(e) is not cls:
            raise SystemExit(f"FAIL: expected {cls.__name__}, got {type(e).__name__}: {e}")
        if text and text not in str(e):
            raise SystemExit(f"FAIL: {cls.__name__} without {text!r}: {e}")
        return e
    except Exception as e:
        raise SystemExit(f"FAIL: expected {cls.__name__}, got {type(e).__name__}: {e}")
    raise SystemExit(f"FAIL: expected {cls.__name__}, nothing raised")


def check(cond, msg):
    if not cond:
        raise SystemExit("FAIL: " + msg)
    ok(msg)


# ---------- live: API ----------
EZETIMIBE = "O[C@@H](CC[C@@H]1[C@H](N(C1=O)C1=CC=C(F)C=C1)C1=CC=C(O)C=C1)C1=CC=C(F)C=C1"
ATORVASTATIN = "CC(C)c1c(C(=O)Nc2ccccc2)c(-c2ccccc2)c(-c2ccc(F)cc2)n1CC[C@@H](O)C[C@@H](O)CC(=O)O"
c = sc.compound("SCHEMBL1065")
check(c["inchi_key"] == "NBRUYSABHAXNLL-ZEQRLZLVSA-N" and c["mol_formula"] == "C31H26F4N2O4",
      "SCHEMBL1065 is the CF3 analogue of the atorvastatin lactone")
check(sc.find(EZETIMIBE) == [2871], "ezetimibe SMILES -> SCHEMBL2871 (identical)")
check(sc.find(ATORVASTATIN) == [3831], "atorvastatin SMILES -> SCHEMBL3831 (identical)")
conn = sc.find(ATORVASTATIN, "connectivity")
check(3831 in conn and len(conn) >= 2, f"connectivity search: the exact match plus {len(conn) - 1} more")
d = sc.documents(1065)
ucids = {x["ucid"] for x in d["docs"]}
check(d["complete"] and d["num_found"] >= 21 and
      {"US-4681893-A", "EP-0330172-A2", "EP-0330172-B1"} <= ucids,
      f"SCHEMBL1065 in {d['num_found']} publications, incl. US-4681893-A and both EP-0330172 kinds")
raises(sc.TooMany, sc.documents, 2156, limit=5000)
ok("SCHEMBL2156 (cholesterol) is in too many publications for one request: TooMany")
raises(sc.NotFound, sc.compound, 999999999999)
raises(sc.NotFound, sc.documents, 999999999999)
ok("unknown compound: NotFound from compound() and documents()")
p = sc.patent("US-4681893-A")
check(p["published"] == "19870721" and "pyrrol-1-yl" in p["title"][0]["text"] and p["claims"],
      "US-4681893-A: published 1987-07-21, title and claims present")
raises(sc.NotFound, sc.patent, "WO-0000000000-A1")
ok("unknown publication: NotFound")

# ---------- live: bulk snapshot 2026-11-03 ----------
check(sc.fields() == {1: "desc", 2: "clms", 3: "abst", 4: "ttl", 5: "image", 6: "molattachment"},
      "field table of the 2026-11-03 snapshot")
saved = sc.PIN["fields.parquet"]
sc.PIN["fields.parquet"] = (saved[0], saved[1], 7)
raises(sc.NotPinned, sc.fields, text="rows, pinned 7")
sc.PIN["fields.parquet"] = saved
ok("a Parquet row count other than the pin is refused")
found, missing, all_groups = sc.patent_ids(["US-4681893-A"], row_groups=[0])
check(found == {"US-4681893-A": {"id": 5, "family_id": 25352470}} and not missing
      and all_groups is False, "US-4681893-A is patent row 5, family 25352470 (row group 0 only)")
cs = sc.compounds_in([5])[5]
check(len(cs) == 147 and collections.Counter(f for fs in cs.values() for f in fs)
      == {1: 145, 2: 29, 4: 4, 3: 2}, "US-4681893-A: 147 compounds; 145 desc, 29 claims, 4 title, 2 abstract")
check(cs[1065] == [1, 2] and cs[2156] == [1, 2, 3, 4],
      "SCHEMBL1065 from description and claims; cholesterol (SCHEMBL2156) from every text field")
check(sc.compound(2156)["inchi_key"] == "HVYWMOMLDIMFJA-DPAQBDIFSA-N", "SCHEMBL2156 is cholesterol")

# ---------- stubbed failures ----------
sc.time.sleep = lambda s: None


class Resp:
    def __init__(self, status, body, ctype="application/json", headers=None, length=True):
        self.status, self.body = status, body if isinstance(body, bytes) else body.encode()
        self.headers = {"Content-Type": ctype}
        if length:
            self.headers["Content-Length"] = str(len(self.body))
        self.headers.update(headers or {})
        self._io = io.BytesIO(self.body)

    def read(self, n=-1):
        return self._io.read(n)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self._io.close()


def http_error(code, body, ctype="application/json", headers=None):
    m = email.message.Message()
    m["Content-Type"] = ctype
    m["Content-Length"] = str(len(body))
    for k, v in (headers or {}).items():
        m[k] = v
    return urllib.error.HTTPError("https://stub", code, "stub", m, io.BytesIO(body.encode()))


SENT = []


def serve(*replies):
    queue = list(replies)

    def fake(req, timeout=None):
        SENT.append(req)
        r = queue.pop(0)
        if isinstance(r, BaseException):
            raise r
        return r
    sc._open = fake
    return queue


REC = {"id": "7", "chemical_id": "7", "name": "x", "smiles": "C", "inchi": "InChI=1S/CH4/h1H4",
       "inchi_key": "VNWKTOKETHGBQD-UHFFFAOYSA-N", "mol_weight": 16.04, "mol_formula": "CH4"}


def rec(**kw):
    return json.dumps([dict(REC, **kw)])


serve(http_error(404, json.dumps({"error": "Chemical not found"})))
raises(sc.NotFound, sc.compound, 7)
serve(http_error(404, json.dumps({"error": "Something else"})))
raises(sc.SureChemblError, sc.compound, 7, text="HTTP 404")
serve(http_error(404, "<html>gone</html>", "text/html"))
raises(sc.SureChemblError, sc.compound, 7, text="expected JSON")
ok("NotFound only for the exact reply; another 404 or an HTML 404 is an error")
serve(Resp(200, rec(id="8", chemical_id="8")))
raises(sc.SureChemblError, sc.compound, 7, text="asked for SCHEMBL7")
serve(Resp(200, json.dumps([REC, REC])))
raises(sc.SureChemblError, sc.compound, 7, text="expected one record")
serve(Resp(200, rec(inchi_key="not-a-key")))
raises(sc.SureChemblError, sc.compound, 7, text="malformed InChIKey")
serve(Resp(200, rec(mol_weight="16")))
raises(sc.SureChemblError, sc.compound, 7, text="mol_weight")
ok("compound(): wrong id, two records, bad InChIKey and bad weight refused")
serve(Resp(200, '[{"id": "7", "id": "8"}]'))
raises(sc.SureChemblError, sc.compound, 7, text="duplicate JSON key")
serve(Resp(200, '[{"id": NaN}]'))
raises(sc.SureChemblError, sc.compound, 7, text="non-JSON number")
serve(Resp(200, rec(), headers={"Content-Length": "99999"}))
raises(sc.SureChemblError, sc.compound, 7, text="short reply")
ok("duplicate keys, NaN and a short body refused")
serve(Resp(502, "", "text/plain"), Resp(200, rec()))
check(sc.compound(7)["id"] == 7, "a 502 is retried")
serve(*[OSError("refused")] * 5)
raises(sc.SureChemblError, sc.compound, 7, text="no answer after 5 tries")
ok("persistent connection failure raises after 5 tries")


def sreply(**kw):
    return Resp(200, json.dumps(dict({"structure": "C", "search_type": "identical",
                                      "chemical_ids": [7], "total": 1}, **kw)))


serve(sreply(structure="CC"))
raises(sc.SureChemblError, sc.find, "C", text="does not echo")
serve(sreply(chemical_ids=list(range(100)), total=250))
raises(sc.TooMany, sc.find, "C")
serve(sreply(chemical_ids=[7, 8], total=3))
raises(sc.TooMany, sc.find, "C")
serve(sreply(chemical_ids=[7, 7], total=2))
raises(sc.SureChemblError, sc.find, "C", text="repeats")
serve(sreply(chemical_ids=[7], total=0))
raises(sc.SureChemblError, sc.find, "C", text="total 0 but 1 ids")
serve(Resp(200, json.dumps({"error": "Solr down"})))
raises(sc.SureChemblError, sc.find, "C", text="error in a 200 reply")
ok("find(): echo, totals, repeats and a 200 error reply checked")


def dreply(found, docs):
    return Resp(200, json.dumps({"numFound": found, "start": 0, "docs": docs}))


DOC = {"ucid": "US-1234567-A", "pd": 19900101, "pa": ["ACME", "ACME"], "ttl_en": ["T"]}
serve(Resp(200, rec()), dreply(2, [DOC]), dreply(3, [DOC]))
raises(sc.SureChemblError, sc.documents, 7, text="numFound changed")
serve(Resp(200, rec()), dreply(1, [DOC]), dreply(1, [dict(DOC, ucid="US-1234567")]))
raises(sc.SureChemblError, sc.documents, 7, text="malformed publication id")
serve(Resp(200, rec()), dreply(2, [DOC]), dreply(2, [DOC, DOC]))
raises(sc.SureChemblError, sc.documents, 7, text="listed twice")
serve(Resp(200, rec()), dreply(1, [DOC]), dreply(1, [dict(DOC, pd="1990")]))
raises(sc.SureChemblError, sc.documents, 7, text="publication date")
serve(Resp(200, rec()), dreply(1, [DOC]), dreply(1, [DOC, dict(DOC, ucid="EP-0000001-B1")]))
raises(sc.SureChemblError, sc.documents, 7, text="returned for numFound")
serve(Resp(200, rec()), dreply(2, [DOC]), dreply(2, [DOC]))
r = sc.documents(7)
check(r["complete"] is False and r["num_found"] == 2 and r["returned"] == 1
      and r["docs"][0]["assignees"] == ["ACME"], "fewer publications than numFound: complete=False")
serve(Resp(200, rec()), dreply(0, []))
check(sc.documents(7)["docs"] == [], "a known compound in no publication: empty, complete")
serve(Resp(200, rec()), dreply(2, [DOC]), dreply(2, []))
raises(sc.SureChemblError, sc.documents, 7, text="no publications returned")
serve(Resp(200, rec()), dreply(0, [DOC]))
raises(sc.SureChemblError, sc.documents, 7, text="numFound 0 but documents")
serve(Resp(200, rec()), dreply(1, [DOC]), Resp(200, json.dumps({"numFound": 1, "start": 1, "docs": [DOC]})))
raises(sc.SureChemblError, sc.documents, 7, text="not 0")
serve(Resp(200, rec()), dreply(1, [DOC]), dreply(1, [dict(DOC, ucid="US-1234567-A\n")]))
raises(sc.SureChemblError, sc.documents, 7, text="malformed publication id")
serve(Resp(200, rec()), dreply(1, [DOC]), dreply(1, [dict(DOC, ttl_en="Title")]))
raises(sc.SureChemblError, sc.documents, 7, text="title")
serve(Resp(200, rec()), dreply(1, [DOC]), dreply(1, [dict(DOC, pa="ACME")]))
raises(sc.SureChemblError, sc.documents, 7, text="assignees")
ok("documents(): a reply not starting at 0, a trailing newline, and string titles or assignees refused")
ok("documents(): changed totals, bad ids, repeats and bad dates refused")
serve(http_error(404, json.dumps({"detail": "Patent not found: US-1234567-A"})))
raises(sc.NotFound, sc.patent, "US-1234567-A")
serve(http_error(404, json.dumps({"detail": "Patent not found: US-9"})))
raises(sc.SureChemblError, sc.patent, "US-1234567-A", text="HTTP 404")
PREC = {"ucid": "US-1234567-A", "published_date": "19900101", "title": [{"text": "T"}],
        "abstract_text": [], "claims": [], "description": []}
serve(Resp(200, json.dumps(dict(PREC, ucid="US-7654321-A"))))
raises(sc.SureChemblError, sc.patent, "US-1234567-A", text="asked for")
serve(Resp(200, json.dumps(dict(PREC, published_date="1990"))))
raises(sc.SureChemblError, sc.patent, "US-1234567-A", text="published_date")
serve(Resp(200, json.dumps(dict(PREC, claims=[{"language": "EN"}]))))
raises(sc.SureChemblError, sc.patent, "US-1234567-A", text="malformed claims")
serve(Resp(200, json.dumps(dict(PREC, claims=[{"language": "EN", "text": None}]))))
raises(sc.SureChemblError, sc.patent, "US-1234567-A", text="malformed claims")
serve(Resp(200, json.dumps(dict(PREC, claims=False))))
raises(sc.SureChemblError, sc.patent, "US-1234567-A", text="malformed claims")
serve(Resp(200, json.dumps(dict(PREC, claims=None, description=[]))))
pt = sc.patent("US-1234567-A")
check(pt["claims"] is None and pt["description"] == [], "null claims read as None (not sent), an empty list as []")
serve(Resp(200, json.dumps({k: v for k, v in PREC.items() if k != "claims"})))
check(sc.patent("US-1234567-A")["claims"] is None, "absent claims read as None")
serve(Resp(200, json.dumps(dict(PREC, error="backend failure"))))
raises(sc.SureChemblError, sc.patent, "US-1234567-A", text="error in a 200 reply")
SENT.clear()
raises(ValueError, sc.patent, "US-1234567-A\n")
raises(ValueError, sc.patent, "US-1234567")
check(not SENT, "malformed publication ids are refused before any request")
ok("patent(): exact NotFound, wrong publication, bad date and bad text refused")

# remote range reader
N, ETAG = "fields.parquet", sc.PIN["fields.parquet"][1]
H = {"Content-Length": "1718", "ETag": ETAG}
serve(Resp(200, b"", headers=dict(H, ETag='"other"')))
raises(sc.NotPinned, sc._Remote, N)
serve(Resp(200, b"", headers=dict(H, **{"Content-Length": "1719"})))
raises(sc.NotPinned, sc._Remote, N)
ok("a bulk file with another ETag or size is refused")
body = b"x" * 10
serve(Resp(200, b"", headers=H), Resp(200, body, headers={"ETag": ETAG}))
raises(sc.SureChemblError, lambda: sc._Remote(N).readinto(bytearray(10)), text="not 206")
serve(Resp(200, b"", headers=H), Resp(206, body, headers={"ETag": ETAG,
                                                          "Content-Range": "bytes 1-10/1718"}))
raises(sc.SureChemblError, lambda: sc._Remote(N).readinto(bytearray(10)), text="Content-Range")
serve(Resp(200, b"", headers=H), http_error(412, ""))
raises(sc.NotPinned, lambda: sc._Remote(N).readinto(bytearray(10)), text="412")
short = lambda: Resp(206, b"x" * 9, length=False, headers={"ETag": ETAG, "Content-Range": "bytes 0-9/1718"})
serve(Resp(200, b"", headers=H), short(), Resp(206, body, headers={"ETag": ETAG, "Content-Range": "bytes 0-9/1718"}))
buf = bytearray(10)
check(sc._Remote(N).readinto(buf) == 10 and bytes(buf) == body, "a range reply cut short is fetched again")
serve(Resp(200, b"", headers=H), *[short() for _ in range(6)])
raises(sc.SureChemblError, lambda: sc._Remote(N).readinto(bytearray(10)), text="9 of 10")
serve(Resp(200, b"", headers=H), Resp(206, body, headers={"ETag": '"other"',
                                                          "Content-Range": "bytes 0-9/1718"}))
raises(sc.NotPinned, lambda: sc._Remote(N).readinto(bytearray(10)), text="not the pin")
serve(Resp(200, b"", headers=H), Resp(206, body, headers={"Content-Range": "bytes 0-9/1718"}))
raises(sc.NotPinned, lambda: sc._Remote(N).readinto(bytearray(10)), text="not the pin")
serve(Resp(200, b"", headers=H), Resp(206, body, headers={"ETag": ETAG, "Content-Length": "11",
                                                          "Content-Range": "bytes 0-9/1718"}))
raises(sc.SureChemblError, lambda: sc._Remote(N).readinto(bytearray(10)), text="declares 11")
SENT.clear()
serve(Resp(200, b"", headers=H), Resp(206, body, headers={"ETag": ETAG, "Content-Range": "bytes 0-9/1718"}))
sc._Remote(N).readinto(bytearray(10))
check(SENT[-1].get_header("If-match") == ETAG and SENT[-1].get_header("Range") == "bytes=0-9",
      "range requests carry If-Match with the pinned ETag")
ok("range reads: a 200, a wrong Content-Range, a 412, a short body, a missing or new ETag refused")


class Stat:
    def __init__(self, lo, hi):
        self.min, self.max, self.has_min_max = lo, hi, True


class Col:
    def __init__(self, lo, hi):
        self.path_in_schema, self.statistics = "patent_id", Stat(lo, hi)


class Table:
    def __init__(self, rows):
        self.rows = rows

    def to_pylist(self):
        return self.rows


class FakeMap:
    def __init__(self, groups):
        self.groups = groups
        rg = lambda g: type("RG", (), {"column": lambda s, i: Col(min(r["patent_id"] for r in groups[g]),
                                                                    max(r["patent_id"] for r in groups[g]))})()
        self.metadata = type("MD", (), {"num_row_groups": len(groups), "row_group": lambda s, g: rg(g)})()
        self.num_row_groups = len(groups)

    def read_row_group(self, g, columns=None):
        return Table(self.groups[g])

    def read(self):
        return Table(self.groups[0])


def m(p, c, f):
    return {"patent_id": p, "compound_id": c, "field_id": f}


real_parquet = sc._parquet
sc._parquet = lambda name: FakeMap([[m(1, 10, 1), m(2, 20, 2)], [m(2, 21, 4), m(3, 30, 1)]])
check(sc.compounds_in([2]) == {2: {20: [2], 21: [4]}}, "a patent straddling two row groups is read from both")
sc._parquet = lambda name: FakeMap([[m(1, 10, 1), m(5, 20, 2)], [m(3, 30, 1)]])
raises(sc.SureChemblError, sc.compounds_in, [3], text="not sorted")
sc._parquet = lambda name: FakeMap([[m(1, 10, 9)]])
raises(sc.SureChemblError, sc.compounds_in, [1], text="unknown field id")
row = {"id": 5, "patent_number": "US-1-A", "family_id": 1}
sc._parquet = lambda name: FakeMap([[dict(row, patent_id=0)], [dict(row, patent_id=0)]])
raises(sc.SureChemblError, sc.patent_ids, ["US-1-A"], text="two rows")
sc._parquet = lambda name: FakeMap([[dict(row, patent_id=0)], [dict(row, id=6, patent_number="US-2-A", patent_id=0)]])
f, miss, full = sc.patent_ids(["US-1-A", "US-3-A"], row_groups=[0])
check(f == {"US-1-A": {"id": 5, "family_id": 1}} and miss == ["US-3-A"] and full is False,
      "a partial search reports searched_all=False")
sc._parquet = lambda name: FakeMap([[{"id": 1, "field_name": "desc", "patent_id": 0}]])
raises(sc.SureChemblError, sc.fields, text="field table changed")
sc._parquet = real_parquet
ok("map and patent lookups: unsorted map, unknown field, duplicate rows and changed fields refused")
import os, tempfile
real_documents = sc.documents
work = tempfile.mkdtemp()
out = os.path.join(work, "export1")
sc.documents = lambda x, limit=5000: {"schembl_id": "SCHEMBL7", "num_found": 1, "returned": 1,
                                       "complete": True, "docs": [dict(DOC, published="19900101",
                                                                       assignees=["ACME"], title="T")]}
meta = sc.export(7, out)
got = sc.check_export(out)
check(got["tsv_sha256"] == meta["tsv_sha256"] and got["query"] == {"compound": "SCHEMBL7", "limit": 5000}
      and got["written"], "an export directory holds a matching TSV and sidecar with the query and time")
raises(sc.SureChemblError, sc.export, 7, out, text="exists")
with open(os.path.join(out, "publications.tsv"), "r+b") as fh:
    fh.seek(-2, 2)
    fh.write(b"U\n")
raises(sc.SureChemblError, sc.check_export, out, text="does not match")
def broken(x, limit=5000):
    raise sc.SureChemblError("numFound 2 but no publications returned")
sc.documents = broken
raises(sc.SureChemblError, sc.export, 7, os.path.join(work, "export2"), text="no publications")
sc.documents = lambda x, limit=5000: {"schembl_id": "SCHEMBL7", "num_found": 0, "returned": 0,
                                       "complete": True, "docs": []}
real_rename = os.rename
def failing_rename(a, b):
    raise OSError("rename failed")
os.rename = failing_rename
raises(OSError, sc.export, 7, os.path.join(work, "export3"))
os.rename = real_rename
check(sorted(os.listdir(work)) == ["export1"], "a failed export writes nothing and leaves no temporary directory")
sc.documents = real_documents
print(f"all checks passed ({n_ok})")
PYEOF
python -I test_surechembl.py
```

Expected: 38 `ok` lines, then `all checks passed (38)`.

Each of the helper's 55 guards was removed or weakened in turn, and Try it failed every time.

## Sources

- SureChEMBL documentation, including the FAQ and bulk data schema:
  https://chembl.gitbook.io/surechembl
- SureChEMBL REST API (OpenAPI description): https://www.surechembl.org/api/openapi.json
- Bulk data, licence and README: https://ftp.ebi.ac.uk/pub/databases/chembl/SureChEMBL/bulk_data/
- Papadatos G et al. (2016) SureChEMBL: a large-scale, chemically annotated patent document
  database. *Nucleic Acids Research* 44:D1220–D1228. doi:10.1093/nar/gkv1253. PMID 26582922.
