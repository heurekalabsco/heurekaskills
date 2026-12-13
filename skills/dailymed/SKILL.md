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

**This skill retrieves and quotes labels. It gives no clinical, dosing or prescribing
advice, and nothing it prints should be read as such.** A label is the manufacturer's
regulated text at one moment; for any decision about a patient, the current label read by a
qualified person is the source.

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
  check. The same set id on `spls/{setid}.xml` is a 404 with an empty body. The helper turns
  both unknown-set-id shapes into `NotFound`, and any HTTP error, timeout or non-JSON body
  into `DailyMedError`. Neither is ever returned as "nothing found".
- **An unknown path redirects to an HTML page** (HTTP 302, then 200). Parsing it as JSON
  fails, and the helper reports that as an error.
- **`drug_name` is a case-insensitive prefix match on brand and generic names.**
  `metfor` and `metformin` both return 567 labels, which include combination products such
  as sitagliptin and metformin. `drug_name=keytruda&name_type=brand` returns KEYTRUDA and
  KEYTRUDA QLEX. Join on set id, NDC or RxCUI once you have them, never on a title string.
- **NDCs must be in the labeller's 10-digit dashed form.** `ndc=78206-180-01` finds the
  ZOCOR label. The 11-digit form `78206-0180-01` and the undashed `7820618001` both return
  an empty list, with no error.
- **An RxCUI search finds only the labels mapped to that exact concept.** The branded
  concept 104490 (simvastatin 10 MG Oral Tablet [Zocor]) returns one label. The clinical
  concept 312961 (simvastatin 20 MG Oral Tablet) returns 77 labels.
- **`pagesize` is capped at 100.** Larger values return 100 records without comment. A page
  past the end is an empty list with the real `total_elements`. The helper pages until it
  has `total_elements` records and fails if it ends with a different number.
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
import io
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
                return 404, b""
            if e.code not in (429, 500, 502, 503, 504) or attempt == tries - 1:
                raise DailyMedError(f"HTTP {e.code} from {url}") from e
        except (urllib.error.URLError, socket.timeout, TimeoutError, ConnectionError) as e:
            if attempt == tries - 1:
                raise DailyMedError(f"request failed for {url}: {e}") from e
        time.sleep(2 * 2 ** attempt)


def get_json(path, **params):
    url = f"{BASE}/{path}.json" + ("?" + urllib.parse.urlencode(params) if params else "")
    status, body = fetch(url)
    if status == 404:
        raise NotFound(url)
    try:
        j = json.loads(body)
    except ValueError:
        raise DailyMedError(f"not JSON from {url} (an unknown path redirects to an HTML page)")
    if not isinstance(j, dict) or "data" not in j or "metadata" not in j:
        raise DailyMedError(f"unexpected response shape from {url}")
    return j


def _pages(path, key, **params):
    """Every record across pages, checked against total_elements."""
    rows, page = [], 1
    while True:
        j = get_json(path, pagesize=100, page=page, **params)
        md = j["metadata"]
        data = j["data"][key] if key else j["data"]
        total = int(md["total_elements"])
        rows += data
        if len(rows) >= total or not data:
            break
        page += 1
    if len(rows) != total:
        raise DailyMedError(f"{path}: got {len(rows)} records, metadata says {total}")
    return rows, md["db_published_date"]


def search(**filters):
    """(labels, db_published_date). An empty list is a real answer: nothing matched."""
    bad = set(filters) - SPLS_FILTERS
    if bad:
        raise ValueError(f"not a documented /spls filter: {sorted(bad)}")
    if not filters:
        raise ValueError("no filter given: that pages through every label in DailyMed")
    return _pages("spls", None, **filters)


def history(setid):
    """(versions newest first, title). An unknown set id is a 200 with empty fields."""
    j = get_json(f"spls/{setid}/history", pagesize=1)
    if not j["data"]["spl"].get("setid"):
        raise NotFound(setid)
    rows, _ = _pages(f"spls/{setid}/history", "history")
    return rows, j["data"]["spl"]["title"]


def ndcs(setid):
    """(package NDCs, spl_version) for the current version of a label."""
    d = get_json(f"spls/{setid}/ndcs")["data"]
    if not d.get("setid"):
        raise NotFound(setid)
    return [x["ndc"] for x in d["ndcs"]], int(d["spl_version"])


def spl_xml(setid):
    """The current SPL document for a set id, as bytes. Older versions are not served."""
    url = f"{BASE}/spls/{setid}.xml"
    status, body = fetch(url)
    if status == 404:
        raise NotFound(setid)
    try:
        root = ET.fromstring(body)
    except ET.ParseError:
        raise DailyMedError(f"not XML from {url}")
    if root.tag != V3 + "document":
        raise DailyMedError(f"not an SPL document from {url}: root is {root.tag}")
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


def sections(root, loinc):
    """Every section coded with this LOINC, at any depth (subsections nest)."""
    return [s for s in root.iter(V3 + "section")
            if (c := s.find(V3 + "code")) is not None and c.get("code") == loinc]


BLOCK = {V3 + t for t in ("section", "title", "text", "paragraph", "list", "item",
                           "table", "tr", "td", "th", "caption", "br")}


def text(section):
    """Plain text of a section and its subsections; block elements are kept apart."""
    parts = []
    def walk(el):
        gap = el.tag in BLOCK
        parts.append(" " if gap else "")
        parts.append(el.text or "")
        for child in el:
            walk(child)
            parts.append(child.tail or "")
        parts.append(" " if gap else "")
    walk(section)
    return re.sub(r"\s+", " ", "".join(parts)).strip()


def outline(root):
    """(depth, LOINC, display name, printed title) for every section; LOINC is None if uncoded."""
    out = []
    def walk(el, depth):
        for s in el.findall(f"./{V3}component/{V3}section"):
            c, t = s.find(V3 + "code"), s.find(V3 + "title")
            out.append((depth, c.get("code") if c is not None else None,
                        c.get("displayName") if c is not None else None,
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
            out = [r for r in rows if r["SETID"] in want]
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

Every section of an SPL carries a LOINC code in `section/code/@code`. Look sections up by
code, not by their printed titles, which vary by labeller and by format. Three things to
know:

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
  pipe-separated table `SETID|SPL_VERSION|RXCUI|RXSTRING|RXTTY`). On 2026-12-11 it mapped
  the ZOCOR label (version 11) to 15 rows: branded SBD concepts 104490, 104491 and 152923, and
  clinical SCD concepts 314231, 312961 and 198211. The file names the label version it
  mapped. When it differs from the version you hold, the mapping may lag the label.

## Get the files

This writes the current SPL XML under `<setid>_v<version>.xml`, a table of its sections, the
RxNorm rows for the label, and a provenance record with the SHA-256 of the XML, the
database date, the package NDCs and the label version each source reported. It stops if
`history` and the document disagree about the current version, which would mean the label
changed between the two calls.

```python
import csv, datetime, hashlib, json, pathlib
import xml.etree.ElementTree as ET
import dailymed as dm

setid = "8f55d5de-5a4f-4a39-8c84-c53976dd6af9"
out = pathlib.Path("dailymed_out")
out.mkdir(exist_ok=True)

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
    w.writerow(["depth", "loinc", "loinc_name", "title"])
    w.writerows(dm.outline(root))

package_ndcs, ndc_version = dm.ndcs(setid)
st, z = dm.fetch(dm.RXNORM_ZIP)
if st != 200:
    raise SystemExit(f"RxNorm mapping file: HTTP {st}")
(out / "rxnorm_mappings.zip").write_bytes(z)
rx = dm.rxnorm_rows(out / "rxnorm_mappings.zip", [setid])
with open(out / f"{stem}_rxnorm.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["SETID", "SPL_VERSION", "RXCUI", "RXSTRING", "RXTTY"])
    w.writeheader()
    w.writerows(rx)

prov = {
    "source": f"{dm.BASE}/spls/{setid}.xml",
    "fetched_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
    "db_published_date": dm.get_json("spls", setid=setid)["metadata"]["db_published_date"],
    **{k: h[k] for k in ("setid", "version", "document_id", "effective_time")},
    "doc_type": list(h["doc_type"]),
    "sha256": hashlib.sha256(body).hexdigest(),
    "package_ndcs": package_ndcs,
    "ndcs_version": ndc_version,
    "rxnorm_rows": len(rx),
    "rxnorm_versions": sorted({r["SPL_VERSION"] for r in rx}),
}
(out / f"{stem}_provenance.json").write_text(json.dumps(prov, indent=2))
print(json.dumps(prov, indent=2))
```

On 2026-12-13 it wrote five files to `dailymed_out/`: the 222,351-byte XML (SHA-256
`20a97640…13bedb`), a 47-row table of sections, 15 RxNorm rows, the provenance JSON and the mapping
zip. NDC list, mapping file and document all reported version 11.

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
import io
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
                return 404, b""
            if e.code not in (429, 500, 502, 503, 504) or attempt == tries - 1:
                raise DailyMedError(f"HTTP {e.code} from {url}") from e
        except (urllib.error.URLError, socket.timeout, TimeoutError, ConnectionError) as e:
            if attempt == tries - 1:
                raise DailyMedError(f"request failed for {url}: {e}") from e
        time.sleep(2 * 2 ** attempt)


def get_json(path, **params):
    url = f"{BASE}/{path}.json" + ("?" + urllib.parse.urlencode(params) if params else "")
    status, body = fetch(url)
    if status == 404:
        raise NotFound(url)
    try:
        j = json.loads(body)
    except ValueError:
        raise DailyMedError(f"not JSON from {url} (an unknown path redirects to an HTML page)")
    if not isinstance(j, dict) or "data" not in j or "metadata" not in j:
        raise DailyMedError(f"unexpected response shape from {url}")
    return j


def _pages(path, key, **params):
    """Every record across pages, checked against total_elements."""
    rows, page = [], 1
    while True:
        j = get_json(path, pagesize=100, page=page, **params)
        md = j["metadata"]
        data = j["data"][key] if key else j["data"]
        total = int(md["total_elements"])
        rows += data
        if len(rows) >= total or not data:
            break
        page += 1
    if len(rows) != total:
        raise DailyMedError(f"{path}: got {len(rows)} records, metadata says {total}")
    return rows, md["db_published_date"]


def search(**filters):
    """(labels, db_published_date). An empty list is a real answer: nothing matched."""
    bad = set(filters) - SPLS_FILTERS
    if bad:
        raise ValueError(f"not a documented /spls filter: {sorted(bad)}")
    if not filters:
        raise ValueError("no filter given: that pages through every label in DailyMed")
    return _pages("spls", None, **filters)


def history(setid):
    """(versions newest first, title). An unknown set id is a 200 with empty fields."""
    j = get_json(f"spls/{setid}/history", pagesize=1)
    if not j["data"]["spl"].get("setid"):
        raise NotFound(setid)
    rows, _ = _pages(f"spls/{setid}/history", "history")
    return rows, j["data"]["spl"]["title"]


def ndcs(setid):
    """(package NDCs, spl_version) for the current version of a label."""
    d = get_json(f"spls/{setid}/ndcs")["data"]
    if not d.get("setid"):
        raise NotFound(setid)
    return [x["ndc"] for x in d["ndcs"]], int(d["spl_version"])


def spl_xml(setid):
    """The current SPL document for a set id, as bytes. Older versions are not served."""
    url = f"{BASE}/spls/{setid}.xml"
    status, body = fetch(url)
    if status == 404:
        raise NotFound(setid)
    try:
        root = ET.fromstring(body)
    except ET.ParseError:
        raise DailyMedError(f"not XML from {url}")
    if root.tag != V3 + "document":
        raise DailyMedError(f"not an SPL document from {url}: root is {root.tag}")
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


def sections(root, loinc):
    """Every section coded with this LOINC, at any depth (subsections nest)."""
    return [s for s in root.iter(V3 + "section")
            if (c := s.find(V3 + "code")) is not None and c.get("code") == loinc]


BLOCK = {V3 + t for t in ("section", "title", "text", "paragraph", "list", "item",
                           "table", "tr", "td", "th", "caption", "br")}


def text(section):
    """Plain text of a section and its subsections; block elements are kept apart."""
    parts = []
    def walk(el):
        gap = el.tag in BLOCK
        parts.append(" " if gap else "")
        parts.append(el.text or "")
        for child in el:
            walk(child)
            parts.append(child.tail or "")
        parts.append(" " if gap else "")
    walk(section)
    return re.sub(r"\s+", " ", "".join(parts)).strip()


def outline(root):
    """(depth, LOINC, display name, printed title) for every section; LOINC is None if uncoded."""
    out = []
    def walk(el, depth):
        for s in el.findall(f"./{V3}component/{V3}section"):
            c, t = s.find(V3 + "code"), s.find(V3 + "title")
            out.append((depth, c.get("code") if c is not None else None,
                        c.get("displayName") if c is not None else None,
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
            out = [r for r in rows if r["SETID"] in want]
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

# 1. The parser on a document whose answer is known, nested subsection included.
doc = ET.fromstring(
    '<document xmlns="urn:hl7-org:v3"><id root="d-1"/><code code="34391-3" displayName="X"/>'
    '<title>T</title><effectiveTime value="20250101"/><setId root="s-1"/><versionNumber value="7"/>'
    '<component><structuredBody>'
    '<component><section><code code="34067-9"/><title>1 IND</title><text>Use A.</text>'
    '<component><section><code code="42229-5"/><title>1.1 Sub</title><text>Sub B.</text></section></component>'
    '</section></component>'
    '<component><section><title>Uncoded</title><text>C.</text></section></component>'
    '</structuredBody></component></document>')
h = dm.header(doc)
check((h["setid"], h["version"], h["document_id"]) == ("s-1", 7, "d-1"), "header reads set id, version, document id")
check(len(dm.sections(doc, "42229-5")) == 1, "a nested subsection is found by its LOINC")
check(dm.text(dm.sections(doc, "34067-9")[0]) == "1 IND Use A. 1.1 Sub Sub B.", "section text includes its subsections")
check([(d, c) for d, c, _, _ in dm.outline(doc)] == [(0, "34067-9"), (1, "42229-5"), (0, None)], "outline keeps depth and uncoded sections")

# 2. Live: find the label, and agree on which version is current.
labels, db = dm.search(drug_name="zocor", name_type="brand")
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
check(len(long_nums) > 100 and len(set(long_nums)) == len(long_nums), "a history longer than one page is read in full")

# 3. Sections by LOINC on the real label.
ind, ci = dm.sections(root, "34067-9"), dm.sections(root, "34070-3")
check(len(ind) == 1 and "ZOCOR" in dm.text(ind[0]), "one Indications section (34067-9) naming ZOCOR")
check(len(ci) == 1, "one Contraindications section (34070-3)")
check(len(dm.sections(root, "42229-5")) >= 2, "numbered subsections are coded 42229-5 and found at depth")

# 4. Identifiers: NDC both ways, RxCUI both ways.
check(bool(package_ndcs) and all(re.fullmatch(r"\d{4,5}-\d{3,4}-\d{1,2}", n) and len(n) == 12 for n in package_ndcs),
      "package NDCs are 10-digit, dashed")
check([l["setid"] for l in dm.search(ndc=package_ndcs[0])[0]] == [SETID], "an NDC finds exactly this label")
padded = re.sub(r"^(\d{5})-(\d{3})-", r"\1-0\2-", package_ndcs[0])
check(dm.search(ndc=padded)[0] == [], "the 11-digit form of the same NDC finds nothing (the trap)")
st, z = dm.fetch(dm.RXNORM_ZIP)
open("rxnorm_mappings.zip", "wb").write(z)
rx = dm.rxnorm_rows("rxnorm_mappings.zip", [SETID])
sbd = sorted({r["RXCUI"] for r in rx if r["RXTTY"] == "SBD" and "[Zocor]" in r["RXSTRING"]})
check(st == 200 and bool(sbd), "the RxNorm mapping file gives branded [Zocor] RxCUIs")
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

print(f"DailyMed {db} | ZOCOR v{h['version']} effective {h['effective_time']} | "
      f"{len(versions)} versions listed | {len(package_ndcs)} NDCs | SBD {sbd}")
if fail:
    raise SystemExit(f"{len(fail)} check(s) failed")
print("all checks passed")
PYEOF
python3 -B check.py
```

**Expect.** Invariants, which should hold for any future version of this label:

- the inline document reads back its set id, version and document id; a nested subsection is
  found by LOINC; section text includes subsections; uncoded sections stay in the outline;
- the brand search finds the set id; `history` is newest first; the XML, `history` and the NDC
  list name the same current version; KEYTRUDA's history, longer than one page, is read in
  full;
- one Indications (`34067-9`) section naming ZOCOR, one Contraindications (`34070-3`), and
  at least two `42229-5` subsections;
- package NDCs are 10-digit and dashed; the first finds exactly this label; its 11-digit form
  finds nothing; the mapping file gives branded `[Zocor]` RxCUIs, and searching by one finds
  the label again;
- a nonsense name gives `[]`; an unknown set id raises `NotFound` on history, XML and NDCs; a
  misspelled filter raises before any request.

Observed on 2026-12-13, which will drift: `ZOCOR v11 effective 20250328 | 8 versions listed |
6 NDCs | SBD ['104490', '104491', '152923']`, then `all checks passed`. If the label is
updated, the version and dates change and the invariants should still pass. If the set id
stops resolving, the label was withdrawn or replaced, and the skill needs a new example.

Each check was also run against a broken copy of the helper, one fault at a time. Checks
failed when subsections were not searched, when an unknown set id was not raised as
`NotFound`, when the header's version was misread, when a misspelled filter was sent, when a 404 for
the XML was read as an empty document, when paging stopped after the first page, and when
block elements ran together in section text.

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
