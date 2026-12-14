---
name: dailymed
description: Retrieve FDA drug labels (SPL) from NLM's DailyMed by set id, NDC, RxCUI or name — current version and version history, sections by LOINC code, NDC and RxNorm joins, and the silent traps in its search API.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, drug-discovery, pharmacovigilance]
covers: [dailymed, nlm, fda, drug label, package insert, prescribing information, structured product labeling, spl, set id, spl version, loinc, boxed warning, indications, contraindications, warnings and precautions, ndc, national drug code, rxnorm, rxcui, unii, otc drug facts, animal drug label, label history, label changes, simvastatin, zocor]
access: [open]
datasets: ["https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?drug_name=zocor&name_type=brand&pagesize=100&page=1", "https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/8f55d5de-5a4f-4a39-8c84-c53976dd6af9/history.json?pagesize=100&page=1", "https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/8f55d5de-5a4f-4a39-8c84-c53976dd6af9.xml", "https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/8f55d5de-5a4f-4a39-8c84-c53976dd6af9/ndcs.json", "https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?ndc=78206-180-01&pagesize=100&page=1", "https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?rxcui=104490&pagesize=100&page=1", "https://dailymed-data.nlm.nih.gov/public-release-files/rxnorm_mappings.zip", "https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/9333c79b-d487-4538-a9f0-71b91a02b287/history.json?pagesize=100&page=2"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: DailyMed v2 web services, database published 2026-12-11 22:46 EST / ZOCOR SPL set 8f55d5de-5a4f-4a39-8c84-c53976dd6af9 version 11 (effective 2025-03-28) / rxnorm_mappings.zip built 2026-12-11 / Python 3.14.6 standard library only / macOS arm64, no account or key
  executed: 5
  unverified: 0
---

# DailyMed — FDA drug labels of record

DailyMed is the National Library of Medicine's copy of the drug labels that companies submit
to the US Food and Drug Administration as Structured Product Labeling (SPL): prescription
and over-the-counter human drugs, biologics, animal drugs and more, about 159,000 labels on
2026-12-13. Each label is an HL7 XML document whose sections carry LOINC codes. DailyMed
serves the **current** version of every label, the list of versions it has published, and
the NDC package codes and RxNorm concepts each label covers.

**What you need: nothing.** No account, key or click-through. The code here uses only the
Python standard library.

**This skill retrieves the label text that manufacturers submitted, as DailyMed publishes
it.** It does not establish a product's FDA approval status, or whether a label applies to
any particular patient, and it gives no clinical, dosing or prescribing advice.

## DailyMed or `openfda`?

Both serve SPL label text. They answer different questions.

| you want | use |
|---|---|
| the current label of record for a product, as the full XML, with its version number | DailyMed |
| which versions of a label exist and when each was published | DailyMed |
| one section exactly as structured (subsections, tables, LOINC codes) | DailyMed |
| the package NDCs and RxNorm concepts a label covers | DailyMed |
| a search across many labels by words inside sections ("every label mentioning X in warnings") | `openfda` (`drug/label`) |
| adverse-event reports or recalls | `openfda` |

openFDA's `drug/label` is a harmonised search index built from the same submissions and
refreshed weekly, with sections flattened to text fields. DailyMed is where the document
itself lives, under a set id that stays fixed across versions. A common pattern is to find
candidate labels in openFDA, then fetch each one from DailyMed by set id and record the
version you read.

## Licence and terms

Checked 2026-12-13 at <https://www.nlm.nih.gov/web_policies.html> (DailyMed's "Copyright"
link). NLM states that works produced by the US government are not subject to copyright in
the United States and may be used freely, and asks for the acknowledgement "Source: National
Library of Medicine". The same page warns that NLM sites carry content contributed by
companies that may be protected by copyright. **Label text is written by manufacturers**,
and labels carry logos and package images. Quote what an analysis needs, cite the set id and
version, and check before republishing labels wholesale. NLM disclaims liability for
accuracy and does not endorse products.

## Identifiers, and which one names what

| identifier | names | stable across versions? | example |
|---|---|---|---|
| set id | one label, through all its versions | yes | `8f55d5de-5a4f-4a39-8c84-c53976dd6af9` |
| SPL version | one version of that label (an integer) | no, it increases | `11` |
| document id | one version's XML document | no, new per version | `11256523-425c-48e8-afe1-e3a4e28c892e` |
| effective time | the date the labeller gave that version | no | `20250328` |
| package NDC | one package (labeller–product–package) | yes, per package | `78206-180-01` |
| RxCUI | an RxNorm drug concept, branded (SBD) or clinical (SCD) | yes | `104490` = simvastatin 10 MG Oral Tablet [Zocor] |
| UNII | an ingredient | yes | `AGG2FN16EV` = simvastatin |

**Always record the set id and the version together.** Labels change: the ZOCOR label had
reached version 11 by 2026-12-13, and pembrolizumab's (KEYTRUDA) had reached 229. A quote
without its version cannot be checked later, because the API serves only the current
document.

## How the API behaves

The base is `https://dailymed.nlm.nih.gov/dailymed/services/v2/`. The documentation is at
<https://dailymed.nlm.nih.gov/dailymed/app-support-web-services.cfm>. Every behaviour below
was measured on 2026-12-13.

- **A misspelled parameter returns the whole database.** `spls.json?drgname=metformin` is a
  200 listing all 159,066 labels, most recent first, which looks like a valid answer. The
  helper below sends only the 17 documented `/spls` filters and refuses anything else.
- **Three answers that look alike.** A search with no match is a 200 with `"data": []`,
  which is a real empty result. An unknown set id on `history` or `ndcs` is also a 200, with
  empty strings in `setid` and `title`, so it reads as a label with no versions unless you
  check. The same set id on `spls/{setid}.xml` is a 404 with an empty body; a 404 with any
  other body is a route failure and raises `DailyMedError`. The helper turns
  both unknown-set-id shapes into `NotFound`. Everything else that is not a well-formed
  answer raises `DailyMedError`: an HTTP error (including a 404 on a JSON route, which
  answers unknown ids with 200), a timeout or interrupted read, a non-JSON body, a `data`
  field of the wrong type, a record missing its documented fields, or an XML document for a
  different set id or with no sections. None of these is ever returned as "nothing found".
- **An unknown path redirects to an HTML page** (HTTP 302, then 200). Parsing it as JSON
  fails, and the helper reports that as an error.
- **`drug_name` is a case-insensitive prefix match on brand and generic names.**
  `metfor` and `metformin` both return 567 labels, which include combination products such
  as sitagliptin and metformin. `drug_name=keytruda&name_type=brand` returns KEYTRUDA and
  KEYTRUDA QLEX. Join on set id, NDC or RxCUI once you have them, never on a title string.
- **NDCs must be in the labeller's 10-digit dashed form.** `ndc=78206-180-01` finds the
  ZOCOR label. The 11-digit form `78206-0180-01` and the undashed `7820618001` both return
  an empty list, with no error. A 10-digit NDC comes in three layouts (4-4-2, 5-3-2,
  5-4-1), and the 11-digit form pads the short segment with a leading zero. Other sources
  (claims data, RxNorm) often use the 11-digit form, so convert back before searching here.
- **An RxCUI search finds only the labels mapped to that exact concept.** The branded
  concept 104490 (simvastatin 10 MG Oral Tablet [Zocor]) returns one label. The clinical
  concept 312961 (simvastatin 20 MG Oral Tablet) returns 77 labels.
- **`pagesize` is capped at 100.** Larger values return 100 records without comment. A page
  past the end is an empty list with the real `total_elements`. The helper keeps the total
  from page 1 and raises if it changes while paging, if a record repeats, if paging runs
  past the last page, or if the count collected differs from the total. Every page must
  also carry the same `db_published_date`, and `history` checks that each page still
  describes the same label under the same title. A call made while DailyMed is publishing
  an update raises "DailyMed updated during the call"; run it again.
- **Only the current version is served.** `spls/{setid}.xml` has no version parameter.
  `history` lists the versions DailyMed published, newest first, which is not every number:
  ZOCOR lists 8 versions up to 11, and KEYTRUDA lists 105 up to 229. Save the XML you read if
  you need it later.
- **`rxcuis.json` filters do not work.** `rxcuis.json?rxcui=…`, `?rxstring=…` and `?rxtty=…`
  return `"data": []` with an empty `metadata` object, even for concepts DailyMed maps. Use
  `spls.json?rxcui=` to go from a concept to labels, and the RxNorm mapping file (below) to
  go from a label to concepts.
- **Metadata nulls are the string `"null"`**, as in `"next_page_url": "null"`. Page by
  `total_elements`, not by testing for `None`.

The helper module (save as `dailymed.py`):

```python
"""DailyMed v2 web services and SPL documents. Python standard library only."""
import csv
import http.client
import io
import math
import json
import re
import socket
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

BASE = "https://dailymed.nlm.nih.gov/dailymed/services/v2"
UA = {"User-Agent": "heurekaskills-dailymed/1.0"}
V3 = "{urn:hl7-org:v3}"
LOINC = "2.16.840.1.113883.6.1"   # the code system SPL section and document codes use
# The documented /spls filters. DailyMed ignores any other parameter and answers with
# the whole database, so a misspelled filter must be refused here, not sent.
SPLS_FILTERS = {
    "application_number", "boxed_warning", "dea_schedule_code", "doctype",
    "drug_class_code", "drug_class_coding_system", "drug_name", "name_type", "labeler",
    "manufacturer", "marketing_category_code", "ndc", "published_date",
    "published_date_comparison", "rxcui", "setid", "unii_code",
}


class DailyMedError(Exception):
    """The request failed: HTTP error, timeout, or a body that is not what was asked for."""


class NotFound(Exception):
    """The identifier does not exist in DailyMed today."""


def fetch(url, tries=3):
    """(status, body) for 200 or 404. Anything else raises DailyMedError after retries."""
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return 404, e.read()
            if e.code not in (429, 500, 502, 503, 504) or attempt == tries - 1:
                raise DailyMedError(f"HTTP {e.code} from {url}") from e
        except (urllib.error.URLError, http.client.HTTPException, socket.timeout,
                TimeoutError, ConnectionError) as e:
            if attempt == tries - 1:
                raise DailyMedError(f"request failed for {url}: {e}") from e
        time.sleep(2 * 2 ** attempt)


def get_json(path, **params):
    url = f"{BASE}/{path}.json" + ("?" + urllib.parse.urlencode(params) if params else "")
    status, body = fetch(url)
    if status == 404:   # these routes answer an unknown id with 200; a 404 means the route failed
        raise DailyMedError(f"HTTP 404 from {url}")
    try:
        j = json.loads(body)
    except ValueError:
        raise DailyMedError(f"not JSON from {url} (an unknown path redirects to an HTML page)")
    if not isinstance(j, dict) or "data" not in j or "metadata" not in j:
        raise DailyMedError(f"unexpected response shape from {url}")
    return j


def _fields(rec, names, where):
    if not isinstance(rec, dict) or any(n not in rec for n in names):
        raise DailyMedError(f"malformed record from {where}: {rec!r:.120}")
    return rec


def _pages(path, key, unique, fields, since=None, guard=None, **params):
    """Every record across pages, from one DailyMed release.

    The page-1 total must hold, no record may repeat, and every page must carry the same
    database date (and `since`, when the caller already has one).
    """
    rows, seen, page, total, db = [], set(), 1, None, since
    while True:
        j = get_json(path, pagesize=100, page=page, **params)
        md = j["metadata"]
        if db is None:
            db = md.get("db_published_date")
        elif md.get("db_published_date") != db:
            raise DailyMedError(f"{path}: DailyMed updated during the call "
                                f"({db} -> {md.get('db_published_date')}); retry")
        if guard:
            guard(j["data"])
        data = j["data"] if key is None else j["data"].get(key)
        if not isinstance(data, list):
            raise DailyMedError(f"{path}: 'data' is not a list")
        try:
            t = int(md["total_elements"])
        except (KeyError, TypeError, ValueError):
            raise DailyMedError(f"{path}: no usable total_elements")
        if total is None:
            total, last = t, math.ceil(t / 100) + 1
        elif t != total:
            raise DailyMedError(f"{path}: total changed from {total} to {t} while paging; retry")
        for rec in data:
            k = _fields(rec, fields, path)[unique]
            if k in seen:
                raise DailyMedError(f"{path}: record {k} repeated on page {page}")
            seen.add(k)
            rows.append(rec)
        if len(rows) >= total or not data:
            break
        page += 1
        if page > last:
            raise DailyMedError(f"{path}: still paging past page {last}")
    if len(rows) != total:
        raise DailyMedError(f"{path}: got {len(rows)} records, metadata says {total}")
    return rows, db


def search(**filters):
    """(labels, db_published_date). An empty list is a real answer: nothing matched."""
    bad = set(filters) - SPLS_FILTERS
    if bad:
        raise ValueError(f"not a documented /spls filter: {sorted(bad)}")
    if not filters:
        raise ValueError("no filter given: that pages through every label in DailyMed")
    return _pages("spls", None, "setid", ("setid", "spl_version", "title", "published_date"),
                  **filters)


def _setid_or_missing(spl, where):
    """The record's set id; NotFound when DailyMed answers an unknown id (empty string)."""
    _fields(spl, ("setid", "title"), where)
    if spl["setid"] == "":
        raise NotFound(where)
    return spl["setid"]


def history(setid):
    """(versions newest first, title). An unknown set id is a 200 with empty fields."""
    j = get_json(f"spls/{setid}/history", pagesize=1)
    if not isinstance(j["data"], dict):
        raise DailyMedError(f"history {setid}: 'data' is not an object")
    if _setid_or_missing(j["data"].get("spl"), setid) != setid:
        raise DailyMedError(f"history {setid}: answered for a different set id")
    title = j["data"]["spl"]["title"]

    def same_label(data):   # every page must still describe this label, under the same title
        spl = data.get("spl") if isinstance(data, dict) else None
        if not isinstance(spl, dict) or spl.get("setid") != setid or spl.get("title") != title:
            raise DailyMedError(f"history {setid}: the label changed or vanished during the call; retry")

    rows, _ = _pages(f"spls/{setid}/history", "history", "spl_version",
                     ("spl_version", "published_date"),
                     since=j["metadata"].get("db_published_date"), guard=same_label)
    return rows, title


def ndcs(setid):
    """(package NDCs, spl_version) for the current version of a label."""
    d = get_json(f"spls/{setid}/ndcs")["data"]
    if _setid_or_missing(d, setid) != setid:
        raise DailyMedError(f"ndcs {setid}: answered for a different set id")
    _fields(d, ("spl_version", "ndcs"), setid)
    if not isinstance(d["ndcs"], list):
        raise DailyMedError(f"ndcs {setid}: 'ndcs' is not a list")
    return [_fields(x, ("ndc",), setid)["ndc"] for x in d["ndcs"]], int(d["spl_version"])


def spl_xml(setid):
    """The current SPL document for a set id, as bytes. Older versions are not served."""
    url = f"{BASE}/spls/{setid}.xml"
    status, body = fetch(url)
    if status == 404:
        if body.strip():   # DailyMed answers a missing label with an empty 404
            raise DailyMedError(f"HTTP 404 with a body from {url}: the route failed")
        raise NotFound(setid)
    try:
        root = ET.fromstring(body)
    except ET.ParseError:
        raise DailyMedError(f"not XML from {url}")
    if root.tag != V3 + "document":
        raise DailyMedError(f"not an SPL document from {url}: root is {root.tag}")
    got = root.find(V3 + "setId")
    if got is None or got.get("root") != setid:
        raise DailyMedError(f"{url} returned set id {got.get('root') if got is not None else None}")
    if root.find(f".//{V3}section") is None:
        raise DailyMedError(f"{url} returned a document with no sections")
    return body


def header(root):
    """Identity of the document you hold: set id, version, document id, dates, type."""
    def attr(tag, name):
        el = root.find(V3 + tag)
        if el is None or not el.get(name):
            raise DailyMedError(f"SPL header has no {tag}/@{name}")
        return el.get(name)
    code, title = root.find(V3 + "code"), root.find(V3 + "title")
    if code is None:
        raise DailyMedError("SPL header has no document code")
    return {
        "setid": attr("setId", "root"),
        "version": int(attr("versionNumber", "value")),
        "document_id": attr("id", "root"),
        "effective_time": attr("effectiveTime", "value"),
        "doc_type": (code.get("code"), code.get("displayName")),
        "title": " ".join("".join(title.itertext()).split()) if title is not None else "",
    }


def loinc_of(section):
    """The section's LOINC code, or None when it is uncoded or coded in another system."""
    c = section.find(V3 + "code")
    return c.get("code") if c is not None and c.get("codeSystem") == LOINC else None


def sections(root, loinc):
    """Every section coded with this LOINC, at any depth (subsections nest)."""
    return [s for s in root.iter(V3 + "section") if loinc_of(s) == loinc]


def text(section, highlights=False):
    """Readable text of a section and its subsections, with its structure kept.

    One line per paragraph, list item or table row; table cells are tab-separated; list
    items carry "1." or "-"; superscripts and subscripts are written ^x and _x (^(...) and
    _(...) when longer than one character); footnotes are kept inline as
    [footnote ID: ...] and references to them as [footnote ref ID]. Highlights excerpts (the
    summary at the top of a current-format label) are left out unless highlights=True, when
    they are marked [highlights]. This is a reading view and still lossy (column spans,
    images, styling): quote from ET.tostring(section) when the layout matters.
    """
    lines, cur = [], []
    def flush(keep_marker=False):
        line = re.sub(r" *\t *", "\t", re.sub(r"[^\S\t]+", " ", "".join(cur))).strip(" ")
        if keep_marker and re.fullmatch(r"(\d+\.|-)", line):
            return   # an item's number waits for the paragraph inside it
        if line:
            lines.append(line)
        cur.clear()
    def walk(el, prefix="", in_cell=False):
        tag = el.tag.replace(V3, "")
        if tag == "excerpt" and not highlights:
            return
        if tag in ("sup", "sub"):
            inner = " ".join("".join(el.itertext()).split())
            mark = "^" if tag == "sup" else "_"
            cur.append(mark + (inner if len(inner) <= 1 else f"({inner})"))
            return
        if tag == "footnote":
            body = " ".join("".join(el.itertext()).split())
            cur.append(f" [footnote {el.get('ID') or ''}: {body}] ".replace(" :", ":"))
            return
        if tag == "footnoteRef":
            cur.append(f" [footnote ref {el.get('IDREF') or ''}] ".replace(" ]", "]"))
            return
        if tag == "br":
            if in_cell:
                cur.append(" ")
            else:
                flush()
            return
        block = tag in ("paragraph", "title", "caption", "tr", "item", "excerpt")
        if block and not in_cell:
            flush(keep_marker=tag == "paragraph")
            if tag == "excerpt":
                cur.append("[highlights] ")
            cur.append(prefix)
        elif block:
            cur.append(" ")
        cur.append(el.text or "")
        cell = in_cell or tag in ("td", "th")
        if tag == "list":
            ordered = el.get("listType") == "ordered"
            n = 0
            for child in el:
                if child.tag == V3 + "item":
                    n += 1
                    walk(child, f"{n}. " if ordered else "- ", cell)
                else:
                    walk(child, in_cell=cell)
                cur.append(child.tail or "")
            if not in_cell:
                flush()
            return
        cells = 0
        for child in el:
            if tag == "tr" and child.tag in (V3 + "td", V3 + "th"):
                if cells:
                    cur.append("\t")
                cells += 1
            walk(child, in_cell=cell)
            cur.append(child.tail or "")
        if block and not in_cell:
            flush()
    walk(section)
    flush()
    return "\n".join(lines)


def outline(root):
    """(depth, LOINC, display name, printed title) for every section.

    LOINC is None for an uncoded section or one coded in another system.
    """
    out = []
    def walk(el, depth):
        for s in el.findall(f"./{V3}component/{V3}section"):
            c, t = s.find(V3 + "code"), s.find(V3 + "title")
            out.append((depth, loinc_of(s),
                        c.get("displayName") if c is not None and loinc_of(s) else None,
                        " ".join("".join(t.itertext()).split()) if t is not None else ""))
            walk(s, depth + 1)
    walk(root.find(f"./{V3}component/{V3}structuredBody"), 0)
    return out


RXNORM_ZIP = "https://dailymed-data.nlm.nih.gov/public-release-files/rxnorm_mappings.zip"


def rxnorm_rows(zip_path, setids):
    """Rows of DailyMed's set id -> RxCUI mapping file for these set ids.

    The file is rebuilt daily and maps the label version it names in SPL_VERSION; compare
    that with the version you hold before joining.
    """
    want, out = set(setids), []
    with zipfile.ZipFile(zip_path) as z:
        names = z.namelist()
        if names != ["rxnorm_mappings.txt"]:
            raise DailyMedError(f"unexpected members in {zip_path}: {names}")
        with z.open("rxnorm_mappings.txt") as f:
            rows = csv.DictReader(io.TextIOWrapper(f, encoding="utf-8"), delimiter="|")
            if rows.fieldnames != ["SETID", "SPL_VERSION", "RXCUI", "RXSTRING", "RXTTY"]:
                raise DailyMedError(f"unexpected header: {rows.fieldnames}")
            for r in rows:
                if None in r or any(v is None or v == "" for v in r.values()):
                    raise DailyMedError(f"malformed mapping row at line {rows.line_num}: {r}")
                if r["SETID"] in want:
                    out.append(r)
    return out
```

## Find a label and its versions

```python
import dailymed as dm

labels, db_date = dm.search(drug_name="zocor", name_type="brand")
print("DailyMed database as of", db_date, "|", len(labels), "label(s)")
for lab in labels:
    print(lab["setid"], "v" + str(lab["spl_version"]), lab["published_date"], lab["title"])

setid = labels[0]["setid"]
versions, title = dm.history(setid)
print(title, "|", len(versions), "versions on DailyMed; newest", versions[0], "oldest", versions[-1])

# Three answers that look alike and are not:
print(dm.search(drug_name="zzqqxnotadrug")[0])            # [] : a real empty result
try:
    dm.history("00000000-0000-0000-0000-000000000000")       # 200 with empty fields upstream
except dm.NotFound as e:
    print("not found:", e)
try:
    dm.search(drugname="zocor")                              # upstream would ignore it
except ValueError as e:
    print("refused:", e)
```

On 2026-12-13 this printed one label, `8f55d5de-5a4f-4a39-8c84-c53976dd6af9 v11 Apr 03,
2025 ZOCOR (SIMVASTATIN) TABLET, FILM COATED [ORGANON LLC]`, with 8 versions on DailyMed
from version 1 (Jun 01, 2021) to version 11 (Apr 03, 2025), followed by `[]`, `not found:
00000000-…` and `refused: not a documented /spls filter: ['drugname']`.

## Sections by LOINC code

Sections carry a code in `section/code/@code`, and a LOINC code has `codeSystem`
`2.16.840.1.113883.6.1`. The helper matches both, so the same code in another system is not
taken for a LOINC section. Look sections up by code, not by their printed titles, which vary
by labeller and by format. Four things to know:

- **Numbered subsections are mostly coded `42229-5` (SPL UNCLASSIFIED SECTION).** On the
  ZOCOR label, 2.1 to 2.5 and 5.1 to 5.4 all carry that code. A few subsections have their
  own codes (6.1 Clinical Trials Experience is `90374-0`). `sections()` searches at every
  depth, and `text()` includes a section's subsections.
- **The same heading has different codes in the two label formats.** Labels in the current
  format (with Highlights) use `43685-7` WARNINGS AND PRECAUTIONS. Older-format labels use
  `34071-1` WARNINGS and `42232-9` PRECAUTIONS. Over-the-counter Drug Facts labels use their
  own codes, such as `55106-9` (active ingredient) and `50570-1` (do not use). Check the
  document type and outline before choosing a code.
- **Some sections have no code.** An older-format generic metformin label had five
  uncoded sections. `outline()` lists them with LOINC `None`, and a lookup by code misses
  their text.
- **`text()` is a reading view, not the label.** It keeps one line per paragraph, list item
  or table row, numbers ordered list items (keeping a paragraph inside an item on its
  number), separates table cells with tabs (a line break inside a cell stays in the cell),
  writes superscripts and subscripts as `^` and `_` (`10<sup>9</sup>/L` becomes `10^9/L`),
  and keeps footnotes inline as `[footnote ID: …]` and references as `[footnote ref ID]`. It leaves out the Highlights excerpt at the top of a
  current-format section unless asked (`highlights=True`, marked `[highlights]`). Column
  spans, images and styling are lost. When layout matters, quote the section's XML
  (`ET.tostring(section)`) instead.

| LOINC | section |
|---|---|
| `34066-1` | Boxed warning |
| `34067-9` | Indications and usage |
| `34068-7` | Dosage and administration |
| `34070-3` | Contraindications |
| `43685-7` | Warnings and precautions (current format) |
| `34071-1` | Warnings (older format) |
| `34084-4` | Adverse reactions |
| `34073-7` | Drug interactions |
| `34090-1` | Clinical pharmacology |
| `34069-5` | How supplied |
| `48780-1` | SPL product data elements (products, NDCs, ingredients) |

Document types are LOINC codes too: `34391-3` human prescription label, `34390-5` human OTC
label, `50578-4` prescription animal label. `doctype=` filters a search by them.

```python
import xml.etree.ElementTree as ET
import dailymed as dm

root = ET.fromstring(dm.spl_xml("8f55d5de-5a4f-4a39-8c84-c53976dd6af9"))
h = dm.header(root)
print(h["setid"], "version", h["version"], "effective", h["effective_time"], h["doc_type"])

for depth, code, name, title in dm.outline(root)[:12]:
    print("  " * depth, code, "|", name, "|", title[:50])

for loinc in ("34067-9", "34070-3", "43685-7", "34071-1", "34066-1"):
    found = dm.sections(root, loinc)
    print(loinc, len(found), dm.text(found[0])[:90] if found else "-")
```

On 2026-12-13 the ZOCOR label (version 11, effective 20250328) had one section each for
`34067-9`, `34070-3` and `43685-7`, and none for `34071-1` or `34066-1`: it is a
current-format label without a boxed warning. The same code run on four other labels behaved
as described above: a boxed-warning metformin label (one `34066-1` section, older format, five
uncoded sections), an OTC ibuprofen label (Drug Facts codes), a prescription ivermectin animal
label (`50578-4`), and KEYTRUDA (history paged past 100 versions).

## NDC and RxNorm

- **Label to package NDCs:** `ndcs(setid)` returns the current version's package NDCs. The
  `packaging.json` endpoint adds product names, strengths and package descriptions.
- **NDC to label:** `search(ndc="78206-180-01")`, in the 10-digit dashed form.
- **RxCUI to labels:** `search(rxcui="104490")`.
- **Label to RxCUIs:** DailyMed publishes a daily mapping file,
  `https://dailymed-data.nlm.nih.gov/public-release-files/rxnorm_mappings.zip` (7.1 MB; one
  pipe-separated table `SETID|SPL_VERSION|RXCUI|RXSTRING|RXTTY`). The helper refuses a row with
missing fields. On 2026-12-11 it mapped
  the ZOCOR label (version 11) to 15 rows: branded SBD concepts 104490, 104491 and 152923, and
  clinical SCD concepts 314231, 312961 and 198211. The file names the label version it
  mapped. When it differs from the version you hold, the mapping may lag the label.

## Get the files

This writes the current SPL XML under `<setid>_v<version>.xml`, a table of its sections, the
RxNorm rows for the label, and a provenance record with the SHA-256 of the XML, the
database date and the package NDCs. Every file describes one version and one DailyMed
release: the database date is read at the start and checked unchanged at the end, and the
mapping ZIP is saved under the export's own name, so a later export cannot overwrite the
evidence for an earlier one. It stops if `history`,
the NDC list or the RxNorm mapping file names a different version from the document, rather
than writing a mix: a mismatch means the label changed between calls, or the daily mapping
file has not caught up.

```python
import csv, datetime, hashlib, json, pathlib
import xml.etree.ElementTree as ET
import dailymed as dm

setid = "8f55d5de-5a4f-4a39-8c84-c53976dd6af9"
out = pathlib.Path("dailymed_out")
out.mkdir(exist_ok=True)

def db_date():
    return dm.get_json("spls", setid=setid, pagesize=1)["metadata"]["db_published_date"]

db_start = db_date()          # the DailyMed release this export describes
body = dm.spl_xml(setid)
root = ET.fromstring(body)
h = dm.header(root)
versions, _ = dm.history(setid)
if versions[0]["spl_version"] != h["version"]:
    raise SystemExit(f"history says v{versions[0]['spl_version']}, the document is v{h['version']}: "
                     "the label changed between calls, fetch again")
stem = f"{setid}_v{h['version']}"
(out / f"{stem}.xml").write_bytes(body)

with open(out / f"{stem}_sections.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["depth", "loinc", "loinc_name", "title"])   # loinc empty: uncoded or another system
    w.writerows(dm.outline(root))

# One version per export: every source must describe the version saved above.
package_ndcs, ndc_version = dm.ndcs(setid)
if ndc_version != h["version"]:
    raise SystemExit(f"NDC list is for v{ndc_version}, the document is v{h['version']}: fetch again")
st, z = dm.fetch(dm.RXNORM_ZIP)
if st != 200:
    raise SystemExit(f"RxNorm mapping file: HTTP {st}")
zip_path = out / f"{stem}_rxnorm_mappings.zip"   # kept with this export, never shared
zip_path.write_bytes(z)
rx = dm.rxnorm_rows(zip_path, [setid])
mapped = {r["SPL_VERSION"] for r in rx}
if mapped != {str(h["version"])}:
    raise SystemExit(f"the mapping file maps version(s) {sorted(mapped) or 'none'} of this label, "
                     f"the document is v{h['version']}: the file lags the label; try tomorrow")
with open(out / f"{stem}_rxnorm.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["SETID", "SPL_VERSION", "RXCUI", "RXSTRING", "RXTTY"])
    w.writeheader()
    w.writerows(rx)

if db_date() != db_start:
    raise SystemExit("DailyMed updated during the export; run it again")
prov = {
    "source": f"{dm.BASE}/spls/{setid}.xml",
    "fetched_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
    "db_published_date": db_start,   # checked unchanged at the end
    "rxnorm_zip": zip_path.name,
    **{k: h[k] for k in ("setid", "version", "document_id", "effective_time")},
    "doc_type": list(h["doc_type"]),
    "sha256": hashlib.sha256(body).hexdigest(),
    "package_ndcs": package_ndcs,
    "rxnorm_rows": len(rx),
}
(out / f"{stem}_provenance.json").write_text(json.dumps(prov, indent=2))
print(json.dumps(prov, indent=2))
```

On 2026-12-13 it wrote five files to `dailymed_out/`: the 222,351-byte XML (SHA-256
`20a97640…13bedb`), a 47-row table of sections, 15 RxNorm rows (all for version 11), the
provenance JSON and `<setid>_v11_rxnorm_mappings.zip`.

**At scale:** DailyMed also publishes full and incremental SPL archives, monthly and daily,
at <https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-drug-labels.cfm>. Those were not
tested here.

## Try it

**Data:** the ZOCOR (simvastatin) prescription label from Organon, set id
`8f55d5de-5a4f-4a39-8c84-c53976dd6af9`, the version history of KEYTRUDA
(`9333c79b-d487-4538-a9f0-71b91a02b287`, over 100 versions), and DailyMed's RxNorm mapping
file. Both are
public, need no account, and were reachable on 2026-12-13.

**Run:** one block, from an empty directory. It writes the helper and a check script, then
runs the checks: the parser on an inline document with a known answer, then the live label.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > dailymed.py <<'PYEOF'
"""DailyMed v2 web services and SPL documents. Python standard library only."""
import csv
import http.client
import io
import math
import json
import re
import socket
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

BASE = "https://dailymed.nlm.nih.gov/dailymed/services/v2"
UA = {"User-Agent": "heurekaskills-dailymed/1.0"}
V3 = "{urn:hl7-org:v3}"
LOINC = "2.16.840.1.113883.6.1"   # the code system SPL section and document codes use
# The documented /spls filters. DailyMed ignores any other parameter and answers with
# the whole database, so a misspelled filter must be refused here, not sent.
SPLS_FILTERS = {
    "application_number", "boxed_warning", "dea_schedule_code", "doctype",
    "drug_class_code", "drug_class_coding_system", "drug_name", "name_type", "labeler",
    "manufacturer", "marketing_category_code", "ndc", "published_date",
    "published_date_comparison", "rxcui", "setid", "unii_code",
}


class DailyMedError(Exception):
    """The request failed: HTTP error, timeout, or a body that is not what was asked for."""


class NotFound(Exception):
    """The identifier does not exist in DailyMed today."""


def fetch(url, tries=3):
    """(status, body) for 200 or 404. Anything else raises DailyMedError after retries."""
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return 404, e.read()
            if e.code not in (429, 500, 502, 503, 504) or attempt == tries - 1:
                raise DailyMedError(f"HTTP {e.code} from {url}") from e
        except (urllib.error.URLError, http.client.HTTPException, socket.timeout,
                TimeoutError, ConnectionError) as e:
            if attempt == tries - 1:
                raise DailyMedError(f"request failed for {url}: {e}") from e
        time.sleep(2 * 2 ** attempt)


def get_json(path, **params):
    url = f"{BASE}/{path}.json" + ("?" + urllib.parse.urlencode(params) if params else "")
    status, body = fetch(url)
    if status == 404:   # these routes answer an unknown id with 200; a 404 means the route failed
        raise DailyMedError(f"HTTP 404 from {url}")
    try:
        j = json.loads(body)
    except ValueError:
        raise DailyMedError(f"not JSON from {url} (an unknown path redirects to an HTML page)")
    if not isinstance(j, dict) or "data" not in j or "metadata" not in j:
        raise DailyMedError(f"unexpected response shape from {url}")
    return j


def _fields(rec, names, where):
    if not isinstance(rec, dict) or any(n not in rec for n in names):
        raise DailyMedError(f"malformed record from {where}: {rec!r:.120}")
    return rec


def _pages(path, key, unique, fields, since=None, guard=None, **params):
    """Every record across pages, from one DailyMed release.

    The page-1 total must hold, no record may repeat, and every page must carry the same
    database date (and `since`, when the caller already has one).
    """
    rows, seen, page, total, db = [], set(), 1, None, since
    while True:
        j = get_json(path, pagesize=100, page=page, **params)
        md = j["metadata"]
        if db is None:
            db = md.get("db_published_date")
        elif md.get("db_published_date") != db:
            raise DailyMedError(f"{path}: DailyMed updated during the call "
                                f"({db} -> {md.get('db_published_date')}); retry")
        if guard:
            guard(j["data"])
        data = j["data"] if key is None else j["data"].get(key)
        if not isinstance(data, list):
            raise DailyMedError(f"{path}: 'data' is not a list")
        try:
            t = int(md["total_elements"])
        except (KeyError, TypeError, ValueError):
            raise DailyMedError(f"{path}: no usable total_elements")
        if total is None:
            total, last = t, math.ceil(t / 100) + 1
        elif t != total:
            raise DailyMedError(f"{path}: total changed from {total} to {t} while paging; retry")
        for rec in data:
            k = _fields(rec, fields, path)[unique]
            if k in seen:
                raise DailyMedError(f"{path}: record {k} repeated on page {page}")
            seen.add(k)
            rows.append(rec)
        if len(rows) >= total or not data:
            break
        page += 1
        if page > last:
            raise DailyMedError(f"{path}: still paging past page {last}")
    if len(rows) != total:
        raise DailyMedError(f"{path}: got {len(rows)} records, metadata says {total}")
    return rows, db


def search(**filters):
    """(labels, db_published_date). An empty list is a real answer: nothing matched."""
    bad = set(filters) - SPLS_FILTERS
    if bad:
        raise ValueError(f"not a documented /spls filter: {sorted(bad)}")
    if not filters:
        raise ValueError("no filter given: that pages through every label in DailyMed")
    return _pages("spls", None, "setid", ("setid", "spl_version", "title", "published_date"),
                  **filters)


def _setid_or_missing(spl, where):
    """The record's set id; NotFound when DailyMed answers an unknown id (empty string)."""
    _fields(spl, ("setid", "title"), where)
    if spl["setid"] == "":
        raise NotFound(where)
    return spl["setid"]


def history(setid):
    """(versions newest first, title). An unknown set id is a 200 with empty fields."""
    j = get_json(f"spls/{setid}/history", pagesize=1)
    if not isinstance(j["data"], dict):
        raise DailyMedError(f"history {setid}: 'data' is not an object")
    if _setid_or_missing(j["data"].get("spl"), setid) != setid:
        raise DailyMedError(f"history {setid}: answered for a different set id")
    title = j["data"]["spl"]["title"]

    def same_label(data):   # every page must still describe this label, under the same title
        spl = data.get("spl") if isinstance(data, dict) else None
        if not isinstance(spl, dict) or spl.get("setid") != setid or spl.get("title") != title:
            raise DailyMedError(f"history {setid}: the label changed or vanished during the call; retry")

    rows, _ = _pages(f"spls/{setid}/history", "history", "spl_version",
                     ("spl_version", "published_date"),
                     since=j["metadata"].get("db_published_date"), guard=same_label)
    return rows, title


def ndcs(setid):
    """(package NDCs, spl_version) for the current version of a label."""
    d = get_json(f"spls/{setid}/ndcs")["data"]
    if _setid_or_missing(d, setid) != setid:
        raise DailyMedError(f"ndcs {setid}: answered for a different set id")
    _fields(d, ("spl_version", "ndcs"), setid)
    if not isinstance(d["ndcs"], list):
        raise DailyMedError(f"ndcs {setid}: 'ndcs' is not a list")
    return [_fields(x, ("ndc",), setid)["ndc"] for x in d["ndcs"]], int(d["spl_version"])


def spl_xml(setid):
    """The current SPL document for a set id, as bytes. Older versions are not served."""
    url = f"{BASE}/spls/{setid}.xml"
    status, body = fetch(url)
    if status == 404:
        if body.strip():   # DailyMed answers a missing label with an empty 404
            raise DailyMedError(f"HTTP 404 with a body from {url}: the route failed")
        raise NotFound(setid)
    try:
        root = ET.fromstring(body)
    except ET.ParseError:
        raise DailyMedError(f"not XML from {url}")
    if root.tag != V3 + "document":
        raise DailyMedError(f"not an SPL document from {url}: root is {root.tag}")
    got = root.find(V3 + "setId")
    if got is None or got.get("root") != setid:
        raise DailyMedError(f"{url} returned set id {got.get('root') if got is not None else None}")
    if root.find(f".//{V3}section") is None:
        raise DailyMedError(f"{url} returned a document with no sections")
    return body


def header(root):
    """Identity of the document you hold: set id, version, document id, dates, type."""
    def attr(tag, name):
        el = root.find(V3 + tag)
        if el is None or not el.get(name):
            raise DailyMedError(f"SPL header has no {tag}/@{name}")
        return el.get(name)
    code, title = root.find(V3 + "code"), root.find(V3 + "title")
    if code is None:
        raise DailyMedError("SPL header has no document code")
    return {
        "setid": attr("setId", "root"),
        "version": int(attr("versionNumber", "value")),
        "document_id": attr("id", "root"),
        "effective_time": attr("effectiveTime", "value"),
        "doc_type": (code.get("code"), code.get("displayName")),
        "title": " ".join("".join(title.itertext()).split()) if title is not None else "",
    }


def loinc_of(section):
    """The section's LOINC code, or None when it is uncoded or coded in another system."""
    c = section.find(V3 + "code")
    return c.get("code") if c is not None and c.get("codeSystem") == LOINC else None


def sections(root, loinc):
    """Every section coded with this LOINC, at any depth (subsections nest)."""
    return [s for s in root.iter(V3 + "section") if loinc_of(s) == loinc]


def text(section, highlights=False):
    """Readable text of a section and its subsections, with its structure kept.

    One line per paragraph, list item or table row; table cells are tab-separated; list
    items carry "1." or "-"; superscripts and subscripts are written ^x and _x (^(...) and
    _(...) when longer than one character); footnotes are kept inline as
    [footnote ID: ...] and references to them as [footnote ref ID]. Highlights excerpts (the
    summary at the top of a current-format label) are left out unless highlights=True, when
    they are marked [highlights]. This is a reading view and still lossy (column spans,
    images, styling): quote from ET.tostring(section) when the layout matters.
    """
    lines, cur = [], []
    def flush(keep_marker=False):
        line = re.sub(r" *\t *", "\t", re.sub(r"[^\S\t]+", " ", "".join(cur))).strip(" ")
        if keep_marker and re.fullmatch(r"(\d+\.|-)", line):
            return   # an item's number waits for the paragraph inside it
        if line:
            lines.append(line)
        cur.clear()
    def walk(el, prefix="", in_cell=False):
        tag = el.tag.replace(V3, "")
        if tag == "excerpt" and not highlights:
            return
        if tag in ("sup", "sub"):
            inner = " ".join("".join(el.itertext()).split())
            mark = "^" if tag == "sup" else "_"
            cur.append(mark + (inner if len(inner) <= 1 else f"({inner})"))
            return
        if tag == "footnote":
            body = " ".join("".join(el.itertext()).split())
            cur.append(f" [footnote {el.get('ID') or ''}: {body}] ".replace(" :", ":"))
            return
        if tag == "footnoteRef":
            cur.append(f" [footnote ref {el.get('IDREF') or ''}] ".replace(" ]", "]"))
            return
        if tag == "br":
            if in_cell:
                cur.append(" ")
            else:
                flush()
            return
        block = tag in ("paragraph", "title", "caption", "tr", "item", "excerpt")
        if block and not in_cell:
            flush(keep_marker=tag == "paragraph")
            if tag == "excerpt":
                cur.append("[highlights] ")
            cur.append(prefix)
        elif block:
            cur.append(" ")
        cur.append(el.text or "")
        cell = in_cell or tag in ("td", "th")
        if tag == "list":
            ordered = el.get("listType") == "ordered"
            n = 0
            for child in el:
                if child.tag == V3 + "item":
                    n += 1
                    walk(child, f"{n}. " if ordered else "- ", cell)
                else:
                    walk(child, in_cell=cell)
                cur.append(child.tail or "")
            if not in_cell:
                flush()
            return
        cells = 0
        for child in el:
            if tag == "tr" and child.tag in (V3 + "td", V3 + "th"):
                if cells:
                    cur.append("\t")
                cells += 1
            walk(child, in_cell=cell)
            cur.append(child.tail or "")
        if block and not in_cell:
            flush()
    walk(section)
    flush()
    return "\n".join(lines)


def outline(root):
    """(depth, LOINC, display name, printed title) for every section.

    LOINC is None for an uncoded section or one coded in another system.
    """
    out = []
    def walk(el, depth):
        for s in el.findall(f"./{V3}component/{V3}section"):
            c, t = s.find(V3 + "code"), s.find(V3 + "title")
            out.append((depth, loinc_of(s),
                        c.get("displayName") if c is not None and loinc_of(s) else None,
                        " ".join("".join(t.itertext()).split()) if t is not None else ""))
            walk(s, depth + 1)
    walk(root.find(f"./{V3}component/{V3}structuredBody"), 0)
    return out


RXNORM_ZIP = "https://dailymed-data.nlm.nih.gov/public-release-files/rxnorm_mappings.zip"


def rxnorm_rows(zip_path, setids):
    """Rows of DailyMed's set id -> RxCUI mapping file for these set ids.

    The file is rebuilt daily and maps the label version it names in SPL_VERSION; compare
    that with the version you hold before joining.
    """
    want, out = set(setids), []
    with zipfile.ZipFile(zip_path) as z:
        names = z.namelist()
        if names != ["rxnorm_mappings.txt"]:
            raise DailyMedError(f"unexpected members in {zip_path}: {names}")
        with z.open("rxnorm_mappings.txt") as f:
            rows = csv.DictReader(io.TextIOWrapper(f, encoding="utf-8"), delimiter="|")
            if rows.fieldnames != ["SETID", "SPL_VERSION", "RXCUI", "RXSTRING", "RXTTY"]:
                raise DailyMedError(f"unexpected header: {rows.fieldnames}")
            for r in rows:
                if None in r or any(v is None or v == "" for v in r.values()):
                    raise DailyMedError(f"malformed mapping row at line {rows.line_num}: {r}")
                if r["SETID"] in want:
                    out.append(r)
    return out
PYEOF
cat > check.py <<'PYEOF'
import re
import xml.etree.ElementTree as ET
import dailymed as dm

SETID = "8f55d5de-5a4f-4a39-8c84-c53976dd6af9"   # ZOCOR (simvastatin), Organon
fail = []
def check(ok, what):
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        fail.append(what)

# 1. The parser on a document whose answer is known.
L = 'codeSystem="2.16.840.1.113883.6.1"'
doc = ET.fromstring(
    f'<document xmlns="urn:hl7-org:v3"><id root="d-1"/><code code="34391-3" {L} displayName="X"/>'
    '<title>T</title><effectiveTime value="20250101"/><setId root="s-1"/><versionNumber value="7"/>'
    '<component><structuredBody>'
    f'<component><section><code code="34067-9" {L}/><title>1 IND</title>'
    '<excerpt><highlight><text><paragraph>Highlights only.</paragraph></text></highlight></excerpt>'
    '<text><paragraph>Use A.</paragraph><list listType="ordered"><item>First</item><item>Second</item></list>'
    '<table><tr><th>Dose</th><th>Note</th></tr><tr><td>10 mg<footnoteRef IDREF="f1"/></td>'
    '<td>A<footnote ID="f1">under X</footnote></td></tr></table></text>'
    f'<component><section><code code="42229-5" {L}/><title>1.1 Sub</title><text>Sub B.</text></section></component>'
    '</section></component>'
    '<component><section><code code="42229-5" codeSystem="9.9.9"/><title>Other system</title></section></component>'
    '<component><section><title>Uncoded</title><text>C.</text></section></component>'
    '</structuredBody></component></document>')
h = dm.header(doc)
check((h["setid"], h["version"], h["document_id"]) == ("s-1", 7, "d-1"), "header reads set id, version, document id")
check([dm.loinc_of(x) for x in dm.sections(doc, "42229-5")] == ["42229-5"],
      "only the LOINC-coded 42229-5 is found; the same code in another system is not")
check(dm.text(dm.sections(doc, "34067-9")[0]) ==
      "1 IND\nUse A.\n1. First\n2. Second\nDose\tNote\n10 mg [footnote ref f1]\tA [footnote f1: under X]\n1.1 Sub\nSub B.",
      "text keeps list numbers, table rows and cells, footnotes, subsections; leaves out highlights")
frag = ET.fromstring(
    '<section xmlns="urn:hl7-org:v3"><text><paragraph>Below 50 x 10<sup>9</sup>/L; H<sub>2</sub>O</paragraph>'
    '<list listType="ordered"><item><paragraph>Take with food.</paragraph></item></list>'
    '<table><tr><td>Line one<br/>line two</td><td>X<footnoteRef IDREF="a"/></td><td>Y<footnoteRef IDREF="b"/></td></tr></table>'
    '</text></section>')
got = dm.text(frag).split("\n")
check(got[0] == "Below 50 x 10^9/L; H_2O", "superscripts and subscripts are kept as ^ and _")
check(got[1] == "1. Take with food.", "a paragraph inside an ordered item stays on its number")
check(got[2] == "Line one line two\tX [footnote ref a]\tY [footnote ref b]",
      "a <br/> inside a cell stays in the cell; footnote references keep their ids")
check("[highlights]\nHighlights only." in dm.text(dm.sections(doc, "34067-9")[0], highlights=True),
      "highlights are included and marked on request")
check([(d, c) for d, c, _, _ in dm.outline(doc)] == [(0, "34067-9"), (1, "42229-5"), (0, None), (0, None)],
      "outline keeps depth; other-system and uncoded sections have no LOINC")

# 2. Live: find the label, and agree on which version is current.
labels, db = dm.search(drug_name="zocor", name_type="brand")
advertised = dm.get_json("spls", drug_name="zocor", name_type="brand", pagesize=1)["metadata"]["total_elements"]
check(len(labels) == int(advertised), "the search returns exactly the advertised number of labels")
check(SETID in {l["setid"] for l in labels}, "brand search finds the ZOCOR set id")
versions, _ = dm.history(SETID)
nums = [v["spl_version"] for v in versions]
check(nums == sorted(nums, reverse=True) and len(set(nums)) == len(nums), "history is newest first, no repeats")
root = ET.fromstring(dm.spl_xml(SETID))
h = dm.header(root)
package_ndcs, ndc_version = dm.ndcs(SETID)
check(h["setid"] == SETID and h["doc_type"][0] == "34391-3", "the document is this set id, a human prescription label")
check(h["version"] == nums[0] == ndc_version, "XML, history and NDC list name the same current version")

# A label with more than one page (100) of versions: every page is fetched.
long_versions, _ = dm.history("9333c79b-d487-4538-a9f0-71b91a02b287")   # KEYTRUDA
long_nums = [v["spl_version"] for v in long_versions]
long_total = dm.get_json("spls/9333c79b-d487-4538-a9f0-71b91a02b287/history", pagesize=1)["metadata"]["total_elements"]
check(int(long_total) > 100 and len(long_nums) == int(long_total) and len(set(long_nums)) == len(long_nums),
      "a history longer than one page is read in full: exactly the advertised count, no repeats")

# 3. Sections by LOINC on the real label.
ind, ci = dm.sections(root, "34067-9"), dm.sections(root, "34070-3")
check(len(ind) == 1 and "ZOCOR" in dm.text(ind[0]), "one Indications section (34067-9) naming ZOCOR")
check(len(ci) == 1, "one Contraindications section (34070-3)")
check(len(dm.sections(root, "42229-5")) >= 2, "numbered subsections are coded 42229-5 and found at depth")

# 4. Identifiers: NDC both ways, RxCUI both ways.
check(bool(package_ndcs) and all(re.fullmatch(r"\d{4,5}-\d{3,4}-\d{1,2}", n) and len(n) == 12 for n in package_ndcs),
      "package NDCs are 10-digit, dashed")
check([l["setid"] for l in dm.search(ndc=package_ndcs[0])[0]] == [SETID], "an NDC finds exactly this label")
def eleven(ndc):
    """The 11-digit 5-4-2 form of a 10-digit NDC, padding whichever segment is short."""
    a, b, c = ndc.split("-")
    layout = (len(a), len(b), len(c))
    if layout == (4, 4, 2): return f"0{a}-{b}-{c}"
    if layout == (5, 3, 2): return f"{a}-0{b}-{c}"
    if layout == (5, 4, 1): return f"{a}-{b}-0{c}"
    raise ValueError(f"not a 10-digit NDC: {ndc}")
check([eleven(x) for x in ("1234-5678-90", "12345-678-90", "12345-6789-0")] ==
      ["01234-5678-90", "12345-0678-90", "12345-6789-00"], "11-digit padding is right for all three layouts")
padded = eleven(package_ndcs[0])
check(dm.search(ndc=padded)[0] == [], "the 11-digit form of the same NDC finds nothing (the trap)")
st, z = dm.fetch(dm.RXNORM_ZIP)
open("rxnorm_mappings.zip", "wb").write(z)
rx = dm.rxnorm_rows("rxnorm_mappings.zip", [SETID])
sbd = sorted({r["RXCUI"] for r in rx if r["RXTTY"] == "SBD" and "[Zocor]" in r["RXSTRING"]})
check(st == 200 and bool(sbd), "the RxNorm mapping file gives branded [Zocor] RxCUIs")
check({r["SPL_VERSION"] for r in rx} == {str(h["version"])}, "the mapping rows are for the version the document carries")
check(SETID in {l["setid"] for l in dm.search(rxcui=sbd[0])[0]}, "searching by that RxCUI finds the label again")

# 5. The three answers that look alike.
check(dm.search(drug_name="zzqqxnotadrug")[0] == [], "no match is an empty list, not an error")
for name, call in [("history", dm.history), ("XML", dm.spl_xml), ("NDCs", dm.ndcs)]:
    try:
        call("00000000-0000-0000-0000-000000000000")
        check(False, f"unknown set id raises NotFound ({name})")
    except dm.NotFound:
        check(True, f"unknown set id raises NotFound ({name})")
try:
    dm.search(drugname="zocor")
    check(False, "a misspelled filter is refused before it is sent")
except ValueError:
    check(True, "a misspelled filter is refused before it is sent")

# 6. Failure shapes, with DailyMed stubbed: each must raise DailyMedError, never return.
import http.client, io, json as _json, zipfile
real_fetch = dm.fetch
def page(data, total, db="x"):
    return 200, _json.dumps({"data": data, "metadata": {"total_elements": total,
                                                         "db_published_date": db}}).encode()
rec = lambda i: {"setid": f"s{i}", "spl_version": 1, "title": "t", "published_date": "d"}
cases = {
    "total changes while paging": [page([rec(i) for i in range(100)], 105), page([rec(100)], 101)],
    "a page repeats": [page([rec(i) for i in range(100)], 200), page([rec(i) for i in range(100)], 200)],
    "data is an object, not a list": [page({}, 0)],
    "a record lacks setid": [page([{"title": "t"}], 1)],
    "the search route answers 404": [(404, b"")],
    "DailyMed updates between pages": [page([rec(i) for i in range(100)], 105, "Dec 11"),
                                       page([rec(i) for i in range(100, 105)], 105, "Dec 12")],
}
for name, answers in cases.items():
    it = iter(answers)
    dm.fetch = lambda url, tries=3: next(it)
    try:
        dm.search(drug_name="x")
        check(False, f"stub: {name} raises DailyMedError")
    except dm.DailyMedError:
        check(True, f"stub: {name} raises DailyMedError")
dm.fetch = real_fetch
dm.urllib.request.urlopen, real_open = (lambda *a, **k: (_ for _ in ()).throw(http.client.IncompleteRead(b"x"))), dm.urllib.request.urlopen
dm.time.sleep, real_sleep = (lambda s: None), dm.time.sleep
try:
    dm.search(drug_name="x")
    check(False, "stub: an interrupted read raises DailyMedError")
except dm.DailyMedError:
    check(True, "stub: an interrupted read raises DailyMedError")
dm.urllib.request.urlopen, dm.time.sleep = real_open, real_sleep
hist_spl = {"setid": SETID, "title": "ZOCOR"}
it = iter([page({"spl": hist_spl, "history": []}, 8),
           page({"spl": {"setid": "", "title": ""}, "history": []}, 0)])
dm.fetch = lambda url, tries=3: next(it)
try:
    dm.history(SETID)
    check(False, "stub: a label that vanishes mid-history raises DailyMedError")
except dm.DailyMedError:
    check(True, "stub: a label that vanishes mid-history raises DailyMedError")
dm.fetch = lambda url, tries=3: (404, b"<html>Service unavailable</html>")
try:
    dm.spl_xml(SETID)
    check(False, "stub: a 404 with an HTML body raises DailyMedError, not NotFound")
except dm.DailyMedError:
    check(True, "stub: a 404 with an HTML body raises DailyMedError, not NotFound")
except dm.NotFound:
    check(False, "stub: a 404 with an HTML body raises DailyMedError, not NotFound")
dm.fetch = real_fetch
for name, body in [("another set id", b'<document xmlns="urn:hl7-org:v3"><setId root="other"/><component><section/></component></document>'),
                   ("an empty document", f'<document xmlns="urn:hl7-org:v3"><setId root="{SETID}"/></document>'.encode())]:
    dm.fetch = lambda url, tries=3, b=body: (200, b)
    try:
        dm.spl_xml(SETID)
        check(False, f"stub: XML with {name} raises DailyMedError")
    except dm.DailyMedError:
        check(True, f"stub: XML with {name} raises DailyMedError")
dm.fetch = real_fetch
buf = io.BytesIO()
with zipfile.ZipFile(buf, "w") as z:
    z.writestr("rxnorm_mappings.txt", "SETID|SPL_VERSION|RXCUI|RXSTRING|RXTTY\ns1|1|123\n")
open("short.zip", "wb").write(buf.getvalue())
try:
    dm.rxnorm_rows("short.zip", ["s1"])
    check(False, "stub: a short mapping row raises DailyMedError")
except dm.DailyMedError:
    check(True, "stub: a short mapping row raises DailyMedError")

print(f"DailyMed {db} | ZOCOR v{h['version']} effective {h['effective_time']} | "
      f"{len(versions)} versions listed | {len(package_ndcs)} NDCs | SBD {sbd}")
if fail:
    raise SystemExit(f"{len(fail)} check(s) failed")
print("all checks passed")
PYEOF
python3 -B check.py
```

**Expect.** Invariants, which should hold for any future version of this label:

- the inline document reads back its set id, version and document id; only the
  LOINC-system `42229-5` is found, not the same code in another system; `text()` keeps list
  numbers (with a paragraph inside an item on its number), table rows and cells (a `<br/>`
  in a cell stays in the cell), superscripts and subscripts, footnotes and their ids, and
  subsections, and leaves out Highlights unless asked; uncoded and other-system sections stay in the outline without a LOINC;
- the brand search returns exactly its advertised total and finds the set id; `history` is
  newest first; the XML, `history` and the NDC
  list name the same current version; KEYTRUDA's history, longer than one page, is read in
  full, exactly the advertised count with no repeats;
- one Indications (`34067-9`) section naming ZOCOR, one Contraindications (`34070-3`), and
  at least two `42229-5` subsections;
- package NDCs are 10-digit and dashed; the first finds exactly this label; 11-digit padding
  is right for all three layouts, and the padded form finds nothing; the mapping file gives
  branded `[Zocor]` RxCUIs, all for the document's version, and searching by one finds the
  label again;
- a nonsense name gives `[]`; an unknown set id raises `NotFound` on history, XML and NDCs; a
  misspelled filter raises before any request;
- with DailyMed stubbed, each failure shape raises `DailyMedError`: a total that changes
  while paging, a repeated page, a database update between pages, a label that vanishes
  during `history`, an XML 404 with an HTML body, `data` of the wrong type, a record missing `setid`, a 404 on
  the search route, an interrupted read, XML for another set id, an XML document with no
  sections, and a short mapping row.

Observed on 2026-12-13, which will drift: `ZOCOR v11 effective 20250328 | 8 versions listed |
6 NDCs | SBD ['104490', '104491', '152923']`, then `all checks passed`. If the label is
updated, the version and dates change and the invariants should still pass. If the set id
stops resolving, the label was withdrawn or replaced, and the skill needs a new example.

Each check was also run against a broken copy of the helper, one fault at a time, and the
block failed every time: subsections not searched, an unknown set id not raised as
`NotFound`, the header's version misread, a misspelled filter sent, an XML 404 read as an
empty document, paging stopped after the first page, the code system ignored, repeated pages
or a changing total accepted, XML for another set id or with no sections accepted, table
cells run together, Highlights left in, short mapping rows accepted, a 404 on a JSON route
read as `NotFound`, and an interrupted read let through. The previous version of the
helper fails this round's new checks: superscripts flattened, a `<br/>` splitting a table
row, a paragraph detached from its item number, footnote ids lost, a database update
between pages accepted, a vanished label returning an empty history, and an HTML 404 read
as `NotFound`.

## Limits worth stating in a write-up

- Labels are the manufacturer's regulated text at one version. Name the set id, version and
  effective date with every quote.
- The API serves only the current version. Older versions need the SPL archives or your own
  saved copies.
- Name search is a prefix match that includes combination products; it is a way to find set
  ids, not a count of products.
- A lookup by one LOINC code misses the same content filed under the other label format's
  code, and misses uncoded sections.
- The RxNorm mapping file is rebuilt daily and may name an older label version than the one
  you hold.

## Sources

- DailyMed web services documentation: <https://dailymed.nlm.nih.gov/dailymed/app-support-web-services.cfm>
- DailyMed mapping files: <https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-mapping-files.cfm>
- NLM web policies (copyright): <https://www.nlm.nih.gov/web_policies.html>
- FDA, Structured Product Labeling resources: <https://www.fda.gov/industry/fda-data-standards-advisory-board/structured-product-labeling-resources>
