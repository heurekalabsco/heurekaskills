---
name: orphanet
description: Look up rare diseases in Orphanet's Orphadata (CC BY 4.0) — ORPHAcodes with OMIM/ICD/MONDO mappings, curated gene–disease links with type and status, and prevalence by type and region, via the free API or bulk XML
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, human-genetics, rare-disease, epidemiology]
covers: [orphanet, orphadata, orphacode, orpha, rare disease, orphan disease, rare disease nomenclature, rare disease classification, gene-disease association, disease-causing gene, prevalence, birth prevalence, incidence, epidemiology, icd-10, icd-11, omim, mondo, umls, mesh, medra, gard, inserm, cystic fibrosis, cftr, marfan syndrome, fbn1, product 1, product 6, product 9]
papers: [PMID:42417450, PMID:31527858]
access: [open]
datasets: [https://api.orphadata.com/rd-cross-referencing/orphacodes/586, https://api.orphadata.com/rd-associated-genes/orphacodes/586, https://api.orphadata.com/rd-associated-genes/genes/symbols/cftr, https://api.orphadata.com/rd-epidemiology/orphacodes/586, https://api.orphadata.com/rd-cross-referencing/orphacodes/166068, https://www.orphadata.com/data/xml/en_product1.xml, https://www.orphadata.com/data/xml/en_product6.xml]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: Orphadata release dated 2026-06-23 (API and product files; JDBOR version 1.3.42 / 4.1.8) / Orphadata Science Product Description V2 (June 2025) / Python 3.14.6 standard library / macOS
  executed: 6
  unverified: 0
---

# Orphanet — rare diseases, their genes and their epidemiology

Orphanet (INSERM US14, Paris) curates the reference nomenclature of rare diseases. Every
clinical entity has a stable numeric **ORPHAcode**; around it Orphanet records synonyms, a
place in its classifications, mappings to OMIM, ICD-10, ICD-11, MONDO, UMLS, MeSH, MedDRA and
GARD, expert-curated gene associations, and epidemiological estimates. Its research data is
published as **Orphadata Science** under **CC BY 4.0**, both as a free REST API and as XML
product files, refreshed twice a year (July and December). No account or key.

What Orphanet adds next to the registry's neighbours:

- **ORPHAcodes and their mappings, with the mapping's precision.** Each cross-reference says
  whether the ORPHAcode is equivalent to the target (`E`), narrower (`NTBT`) or broader
  (`BTNT`) — the thing a label join throws away. `hpo-monarch` uses ORPHA ids inside HPO
  annotations and MONDO; Orphanet is where they are defined.
- **Curated gene–disease associations with a type and a status** — disease-causing germline
  (with loss- or gain-of-function where known), somatic, major susceptibility factor,
  modifier, candidate gene tested, biomarker, part of a fusion gene — each `Assessed` or
  `Not yet assessed`. For the variants behind a gene see `clinvar`; for population allele
  frequencies `gnomad`; for target-level evidence across sources `open-targets`.
- **Epidemiology as records, not one number** — each estimate has a type (point prevalence,
  prevalence at birth, annual incidence, lifetime prevalence, or a count of published
  cases/families), a class, a geography, a source and a validation status.

## Terms of use

Orphadata's legal notice (https://www.orphadata.com/legal-notice/, read 2026-12-13) applies
CC BY 4.0 to the **Orphadata Science datasets**: you may "copy, distribute, display and make
commercial use of this data", provided you cite the provenance and indicate changes. Every API
response and product file repeats the licence (`__licence` in JSON, `<Licence>` in XML). The
same notice reserves the rest of the Orphanet website (encyclopaedia texts, summaries) —
those are not covered by CC BY and are not used here.

A citation that meets the condition — *our* wording, not Orphanet's: "Orphadata Science,
Orphanet (INSERM US14), release of 2026-06-23, CC BY 4.0, https://www.orphadata.com". Carry the
release date from the data itself (`Date` in each API record, `date` on the XML root): the API
and files are versioned only by that date.

## The data model

- **ORPHAcode** — an integer, stable for the life of the entity. Each has a preferred term,
  synonyms, a **group** (`Disorder`, `Group of disorders`, `Subtype of disorder`) and a
  **type** (`Disease`, `Malformation syndrome`, `Category`, `Clinical subtype`, …).
- **Flags** — `1` is the normal state. `8192` means **inactive**, usually with `16`
  (obsolete), `256` (deprecated) or `512` (historical). An inactive code carries a
  `Moved to` or `Referred to` link to the code that replaced it. `32` marks a disease that is
  not rare in Europe.
- **Cross-references** — source, identifier, mapping relation (`E`, `NTBT`, `BTNT`, `ND` for
  undecided), validation status. MONDO, OMIM, HGNC and the other identifiers come as bare
  strings: prefix them yourself (`MONDO:0009061`, `HGNC:1884`) before joining.
- **Gene association** — gene (symbol, HGNC, Ensembl, OMIM and other ids), association type,
  association status, and the PMIDs behind it.
- **Epidemiology record** — `PrevalenceType`, `PrevalenceQualification` (`Value and class`,
  `Class only`, `Case(s)`, `Family(ies)`), `PrevalenceClass` (`>1 / 1000` down to
  `<1 / 1 000 000`, or `Unknown`, `Not yet documented`), `ValMoy`, geography, validation
  status and source. Read `ValMoy` with the qualification:
  - `Class only` — Orphanet's documentation says the value defaults to `0.0`; it is not a rate.
  - `Case(s)` / `Family(ies)` — the number of published cases or families (all 3,619 such
    values in the release are whole numbers).
  - `Value and class` — a mean estimate. The documentation gives no unit; read as cases per
    100,000 it falls inside the record's own class in 6,914 of 7,133 records (measured
    2026-12-13). The other 219 sit outside it — mostly just past a class boundary — so when the
    two disagree, report both rather than choosing.

Measured on the release of 2026-06-23 (product files read 2026-12-13): 11,645 ORPHAcodes
(7,515 disorders, 2,673 groups, 1,457 subtypes), 1,544 of them inactive; 8,503 gene
associations between 4,245 ORPHAcodes and 4,623 genes, 8,136 `Assessed`; 17,108 epidemiology
records on 6,728 ORPHAcodes (8,304 point prevalence, 3,619 cases/families, 3,068 annual
incidence, 2,070 prevalence at birth, 47 lifetime prevalence).

## API or files

Both serve the same release (both dated 2026-06-23 when checked). Use the **API**
(`https://api.orphadata.com`, OpenAPI spec at `/openapi.json`) to look up a handful of diseases
or genes. Use the **files** (`## Get the files`) for anything across the whole registry — a
gene list, a name index, a prevalence table — and whenever you need to pin the release you
used.

Three things about the API decide whether an answer can be trusted:

1. **"Not found" is a 404 with a JSON body** `{"error": {"type": "Query not found"}}`. The same
   404 comes back for a code Orphanet never issued, for an inactive code, and for an active
   code that simply has no data of that kind. So confirm the code first
   (`/rd-cross-referencing/orphacodes/{code}` returns inactive codes, with their flags and
   redirect) and only then read a 404 from a data endpoint as "nothing recorded". A 404
   without that body (a malformed path) is a failed request, not an empty answer.
2. **Gene symbols must be lower case.** `/rd-associated-genes/genes/symbols/cftr` answers;
   `CFTR` and `Cftr` return the not-found 404 (checked 2026-12-13). And each disease in the
   answer comes with *all* its gene associations, so filter to the gene you asked about.
3. **The name endpoint returns one best match, not a list.**
   `/rd-cross-referencing/orphacodes/names/fibrosis` returns only Cystic fibrosis, and a
   partial word (`Marf`) returns 404. Resolve names from product 1 instead (below), and join on
   ORPHAcodes, never on names.

The helper below encodes all three. It distinguishes **`NotFound`** (Orphadata answered and has
no such record) from **`RequestFailed`** (HTTP error, timeout or a body that isn't Orphadata
JSON), and the lookups turn a not-found on a confirmed, active code into an empty list.

## Look up a disease, its genes and its epidemiology

Write the helper once (Python standard library only):

```bash
cat > orpha.py <<'PYEOF'
"""Orphadata API client: one request function, four lookups. Standard library only."""
import json, socket, time, urllib.error, urllib.parse, urllib.request

API = "https://api.orphadata.com"


class NotFound(Exception):
    """Orphadata answered, and has no record for this query."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, or a body that is not Orphadata JSON."""


def get(path, tries=3):
    """Return the list of result records for an API path, or raise NotFound / RequestFailed."""
    url = API + urllib.parse.quote(path)
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"Accept": "application/json"}),
                                        timeout=60) as r:
                body = r.read()
            break
        except urllib.error.HTTPError as e:
            if e.code == 404:
                try:
                    err = json.loads(e.read()).get("error", {})
                except (ValueError, AttributeError):
                    err = {}
                if err.get("type") == "Query not found":       # Orphadata's own "no such record"
                    raise NotFound(path) from None
                raise RequestFailed(f"{path}: HTTP 404 without Orphadata's not-found body") from None
            if e.code in (429, 500, 502, 503, 504) and attempt < tries - 1:
                time.sleep(2 ** attempt)
                continue
            raise RequestFailed(f"{path}: HTTP {e.code}") from None
        except (urllib.error.URLError, socket.timeout, ConnectionError) as e:
            if attempt < tries - 1:
                time.sleep(2 ** attempt)
                continue
            raise RequestFailed(f"{path}: {e}") from None
    try:
        data = json.loads(body)["data"]
        results = data["results"]
    except (ValueError, KeyError, TypeError):
        raise RequestFailed(f"{path}: body is not Orphadata JSON") from None
    if isinstance(results, dict):
        results = [results]
    if not isinstance(results, list) or not results:
        raise RequestFailed(f"{path}: no results in a 200 response")
    return results


def disorder(code):
    """Name, status and cross-references for one ORPHAcode. Call this first: it is what tells
    'no such code' and 'inactive code' apart from 'no data of that kind' in the other lookups."""
    r = get(f"/rd-cross-referencing/orphacodes/{int(code)}")[0]
    flags = {f["Value"] for f in r.get("DisorderFlag") or []}
    moved = [(a["DisorderDisorderAssociationType"], a["TargetDisorder"]["ORPHAcode"])
             for a in r.get("DisorderDisorderAssociation") or [] if a.get("TargetDisorder")]
    return {
        "orphacode": r["ORPHAcode"], "name": r["Preferred term"], "group": r["DisorderGroup"],
        "type": r["Typology"], "active": 8192 not in flags, "flags": sorted(flags), "redirects": moved,
        "xrefs": [{"source": x["Source"], "id": x["Reference"],
                   "relation": (x.get("DisorderMappingRelation") or "").split(" ")[0],   # E, NTBT, BTNT, ND
                   "status": x.get("DisorderMappingValidationStatus")}
                  for x in r.get("ExternalReference") or []],
    }


def _none_recorded(code):
    """A NotFound from a data endpoint means 'nothing recorded' only for a code that exists and is
    active; check that, so a typo or a retired code never reads as an empty answer."""
    d = disorder(code)                       # raises NotFound for a code Orphanet never issued
    if not d["active"]:
        raise ValueError(f"ORPHA:{code} is inactive; Orphanet points to {d['redirects']}")
    return []


def _assoc(a):
    g = a["Gene"]
    ids = {x["Source"]: x["Reference"] for x in g.get("ExternalReference") or []}
    return {"symbol": g["Symbol"], "hgnc": ids.get("HGNC"), "ensembl": ids.get("Ensembl"),
            "type": a["DisorderGeneAssociationType"], "status": a["DisorderGeneAssociationStatus"],
            "source": a.get("SourceOfValidation")}


def genes(code):
    """Gene associations recorded for one active ORPHAcode; [] when Orphadata records none."""
    try:
        r = get(f"/rd-associated-genes/orphacodes/{int(code)}")[0]
    except NotFound:
        return _none_recorded(code)
    return [_assoc(a) for a in r.get("DisorderGeneAssociation") or []]


def diseases_for_gene(symbol):
    """Every ORPHAcode with an association to this gene symbol, and the association itself.
    The endpoint matches lower-case symbols only, and returns each disease with *all* its genes."""
    try:
        records = get(f"/rd-associated-genes/genes/symbols/{symbol.lower()}")
    except NotFound:
        return []
    out = []
    for r in records:
        for a in r.get("DisorderGeneAssociation") or []:
            if a["Gene"]["Symbol"].upper() == symbol.upper():
                out.append({"orphacode": r["ORPHAcode"], "name": r["Preferred term"], **_assoc(a)})
    return out


def prevalence(code):
    """Epidemiology records for one active ORPHAcode; [] when Orphadata records none.
    value is per 100,000 for rates, a count for Cases/families, None when only a class is given."""
    try:
        r = get(f"/rd-epidemiology/orphacodes/{int(code)}")[0]
    except NotFound:
        return _none_recorded(code)
    out = []
    for p in r.get("Prevalence") or []:
        qual = p["PrevalenceQualification"]
        v = float(p["ValMoy"]) if p.get("ValMoy") not in (None, "") else None
        out.append({"type": p["PrevalenceType"], "qualification": qual, "class": p.get("PrevalenceClass"),
                    "value": None if qual == "Class only" else v,
                    "unit": "count" if qual in ("Case(s)", "Family(ies)") else "per 100,000",
                    "geography": p.get("PrevalenceGeographic"), "status": p.get("PrevalenceValidationStatus"),
                    "source": p.get("Source")})
    return out
PYEOF
python3 -c "import orpha; print('orpha.py ready')"
```

A disease and its cross-references — check `active` before anything else:

```python
import orpha

d = orpha.disorder(586)
print(d["orphacode"], d["name"], "|", d["group"], "/", d["type"], "| active:", d["active"])
for x in d["xrefs"]:
    if x["source"] in ("OMIM", "MONDO", "ICD-10", "ICD-11"):
        print(f'  {x["source"]:7} {x["id"]:9} {x["relation"]:5} {x["status"]}')

old = orpha.disorder(166068)        # a retired code still answers, with its redirect
print(old["orphacode"], old["name"], "| active:", old["active"], "|", old["redirects"])
```

Printed on 2026-12-13:

```text
586 Cystic fibrosis | Disorder / Disease | active: True
  ICD-10  E84       E     Validated
  ICD-10  E84.0     BTNT  Validated
  ICD-10  E84.1     BTNT  Validated
  ICD-10  E84.8     BTNT  Validated
  ICD-11  CA25      E     Validated
  MONDO   0009061   E     Validated
  OMIM    219700    E     Validated
166068 Pontocerebellar hypoplasia type 5 | active: False | [('Moved to', 166063)]
```

`BTNT` on `E84.0`: the ORPHAcode is broader than that ICD-10 code. Map ICD-10 to ORPHA only
through `E` rows unless you mean to widen or narrow the concept.

Genes for a disease, and diseases for a gene:

```python
import orpha

for g in orpha.genes(586):
    if g["type"].startswith("Disease-causing"):
        print("ORPHA:586", g["symbol"], "HGNC:" + g["hgnc"], "|", g["type"], "|", g["status"], "|", g["source"])
print("modifier genes:", sorted(g["symbol"] for g in orpha.genes(586) if g["type"].startswith("Modifying")))

for h in orpha.diseases_for_gene("CFTR"):     # lower-cased for you; other genes filtered out
    print(f'  ORPHA:{h["orphacode"]:<7} {h["name"][:55]:55} {h["type"]}')
```

```text
ORPHA:586 CFTR HGNC:1884 | Disease-causing germline mutation(s) (loss of function) in | Assessed | 22214395[PMID]
modifier genes: ['CEACAM3', 'CEACAM6', 'CLCA4', 'DCTN4', 'EDNRA', 'GCLC', 'GSTM3', 'HFE', 'HMOX1', 'KCNN4', 'MIF', 'SERPINA1', 'SLC11A1', 'SLC26A9', 'SLC6A14', 'SLC9A3', 'STX1A', 'TGFB1']
  ORPHA:498359  Aquagenic palmoplantar keratoderma                      Candidate gene tested in
  ORPHA:48      Congenital bilateral absence of vas deferens            Disease-causing germline mutation(s) in
  ORPHA:700124  Autosomal recessive hereditary chronic pancreatitis     Candidate gene tested in
  ORPHA:60033   Idiopathic bronchiectasis                               Candidate gene tested in
  ORPHA:586     Cystic fibrosis                                         Disease-causing germline mutation(s) (loss of function) in
  ORPHA:399805  Male infertility with azoospermia or oligozoospermia du Major susceptibility factor in
```

Keep the association type: "candidate gene tested in" is a hypothesis, not a cause, and a
list of "genes for disease X" that drops it overstates what Orphanet says.

Epidemiology — group by type and geography; never average across them:

```python
import orpha
from collections import Counter

prev = orpha.prevalence(586)
print(Counter((p["type"], p["qualification"]) for p in prev).most_common())
for p in prev:
    if p["geography"] in ("Europe", "Worldwide"):
        shown = "class only" if p["value"] is None else f'{p["value"]} {p["unit"]}'
        print(f'{p["type"]:20} {p["geography"]:9} {p["class"]:16} {shown:24} {p["status"]} | {p["source"]}')
```

```text
[(('Point prevalence', 'Value and class'), 31), (('Prevalence at birth', 'Value and class'), 25), (('Prevalence at birth', 'Class only'), 5), (('Annual incidence', 'Value and class'), 1)]
Prevalence at birth  Europe    1-5 / 10 000     19.3912 per 100,000      Validated | ORPHANET
Point prevalence     Europe    1-5 / 10 000     11.1319 per 100,000      Validated | ORPHANET
```

A disease with no epidemiology returns `[]` — after the helper has confirmed the code is real
and active. A code Orphanet never issued raises `orpha.NotFound`; an inactive one raises
`ValueError` naming its replacement; a network or server failure raises `orpha.RequestFailed`.
None of the three is ever reported as "no data".

## Get the files

The product files are the whole release in one download each. Products 1 (nomenclature and
cross-references, 54 MB) and 6 (gene associations, 23 MB) cover most bulk work; product 9
(`en_product9_prev.xml`, 16 MB) holds every epidemiology record and parses the same way. The
block downloads into the current directory, refuses a file that is not an Orphadata product,
and writes two tables plus an exact name lookup:

```python
import csv, urllib.request, xml.etree.ElementTree as ET
from pathlib import Path

BASE = "https://www.orphadata.com/data/xml/"


def fetch(name):
    """Download one product file once; refuse to keep a file that isn't Orphadata XML."""
    path = Path(name)
    if not path.exists():
        part = path.with_suffix(".part")
        urllib.request.urlretrieve(BASE + name, part)
        with open(part, "rb") as f:
            head = f.read(400)
        if b"<JDBOR" not in head:
            raise SystemExit(f"{name}: download is not an Orphadata product file")
        part.rename(path)
    root = ET.parse(path).getroot()
    print(name, "| release", root.get("date"), "| licence", root.findtext("Availability/Licence/ShortIdentifier"))
    return root


# Product 1: every ORPHAcode with its names, status and cross-references.
p1 = fetch("en_product1.xml")
with open("orphanet_names.tsv", "w", newline="") as f:
    w = csv.writer(f, delimiter="\t")
    w.writerow(["orphacode", "active", "name_kind", "name"])
    for d in p1.find("DisorderList"):
        active = not any(x.findtext("Value") == "8192" for x in d.iter("DisorderFlag"))
        code = d.findtext("OrphaCode")
        w.writerow([code, active, "preferred", d.findtext("Name")])
        for s in d.iter("Synonym"):
            w.writerow([code, active, "synonym", s.text])

# Product 6: every gene association, one row each.
p6 = fetch("en_product6.xml")
with open("orphanet_gene_disease.tsv", "w", newline="") as f:
    w = csv.writer(f, delimiter="\t")
    w.writerow(["orphacode", "disease", "symbol", "hgnc", "association_type", "association_status"])
    n = 0
    for d in p6.find("DisorderList"):
        for a in d.iter("DisorderGeneAssociation"):
            hgnc = next((x.findtext("Reference") for x in a.iter("ExternalReference")
                         if x.findtext("Source") == "HGNC"), "")
            w.writerow([d.findtext("OrphaCode"), d.findtext("Name"), a.findtext("Gene/Symbol"),
                        hgnc and "HGNC:" + hgnc, a.findtext("DisorderGeneAssociationType/Name"),
                        a.findtext("DisorderGeneAssociationStatus/Name")])
            n += 1
print("gene associations written:", n)

# Name lookup on exact text, preferred terms and synonyms, case-insensitive.
want = "mucoviscidosis"
with open("orphanet_names.tsv") as f:
    hits = [r for r in csv.DictReader(f, delimiter="\t") if r["name"].casefold() == want.casefold()]
print(want, "->", [(r["orphacode"], r["name_kind"], r["active"]) for r in hits])
```

```text
en_product1.xml | release 2026-06-23 07:53:50 | licence CC-BY-4.0
en_product6.xml | release 2026-06-23 07:57:31 | licence CC-BY-4.0
gene associations written: 8503
mucoviscidosis -> [('586', 'synonym', 'True')]
```

`orphanet_names.tsv` had 26,952 rows (preferred terms and synonyms, inactive codes included and
marked). Filter `active == True` before using it as a vocabulary; keep inactive rows when you
are resolving old codes in someone else's data. A name that matches more than one code is
ambiguous — report every match rather than picking one.

## Joining to other skills

- **HPO / Monarch (`hpo-monarch`)** — HPO annotations name diseases as `ORPHA:<code>`; Monarch
  re-keys on MONDO. Use Orphanet's `MONDO` rows with relation `E` to cross between them.
- **ClinVar (`clinvar`), gnomAD (`gnomad`)** — join on gene: take `HGNC:` from the association,
  not the symbol, so renamed genes still join.
- **Open Targets (`open-targets`)** — its disease ids are EFO/MONDO; go through MONDO, and expect
  NTBT/BTNT rows to widen or narrow the match.

## Try it

**Data:** live Orphadata API (CC BY 4.0): cystic fibrosis (ORPHA:586), the gene CFTR, the
retired code ORPHA:166068, and a code that was never issued. **Run:** the block writes its own
copy of the helper in a fresh directory and checks it. **Expect:** the invariants below hold
across releases; the two dated counts are observed values — a change there is drift to
investigate, not a failure.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > orpha.py <<'PYEOF'
"""Orphadata API client: one request function, four lookups. Standard library only."""
import json, socket, time, urllib.error, urllib.parse, urllib.request

API = "https://api.orphadata.com"


class NotFound(Exception):
    """Orphadata answered, and has no record for this query."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, or a body that is not Orphadata JSON."""


def get(path, tries=3):
    """Return the list of result records for an API path, or raise NotFound / RequestFailed."""
    url = API + urllib.parse.quote(path)
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"Accept": "application/json"}),
                                        timeout=60) as r:
                body = r.read()
            break
        except urllib.error.HTTPError as e:
            if e.code == 404:
                try:
                    err = json.loads(e.read()).get("error", {})
                except (ValueError, AttributeError):
                    err = {}
                if err.get("type") == "Query not found":       # Orphadata's own "no such record"
                    raise NotFound(path) from None
                raise RequestFailed(f"{path}: HTTP 404 without Orphadata's not-found body") from None
            if e.code in (429, 500, 502, 503, 504) and attempt < tries - 1:
                time.sleep(2 ** attempt)
                continue
            raise RequestFailed(f"{path}: HTTP {e.code}") from None
        except (urllib.error.URLError, socket.timeout, ConnectionError) as e:
            if attempt < tries - 1:
                time.sleep(2 ** attempt)
                continue
            raise RequestFailed(f"{path}: {e}") from None
    try:
        data = json.loads(body)["data"]
        results = data["results"]
    except (ValueError, KeyError, TypeError):
        raise RequestFailed(f"{path}: body is not Orphadata JSON") from None
    if isinstance(results, dict):
        results = [results]
    if not isinstance(results, list) or not results:
        raise RequestFailed(f"{path}: no results in a 200 response")
    return results


def disorder(code):
    """Name, status and cross-references for one ORPHAcode. Call this first: it is what tells
    'no such code' and 'inactive code' apart from 'no data of that kind' in the other lookups."""
    r = get(f"/rd-cross-referencing/orphacodes/{int(code)}")[0]
    flags = {f["Value"] for f in r.get("DisorderFlag") or []}
    moved = [(a["DisorderDisorderAssociationType"], a["TargetDisorder"]["ORPHAcode"])
             for a in r.get("DisorderDisorderAssociation") or [] if a.get("TargetDisorder")]
    return {
        "orphacode": r["ORPHAcode"], "name": r["Preferred term"], "group": r["DisorderGroup"],
        "type": r["Typology"], "active": 8192 not in flags, "flags": sorted(flags), "redirects": moved,
        "xrefs": [{"source": x["Source"], "id": x["Reference"],
                   "relation": (x.get("DisorderMappingRelation") or "").split(" ")[0],   # E, NTBT, BTNT, ND
                   "status": x.get("DisorderMappingValidationStatus")}
                  for x in r.get("ExternalReference") or []],
    }


def _none_recorded(code):
    """A NotFound from a data endpoint means 'nothing recorded' only for a code that exists and is
    active; check that, so a typo or a retired code never reads as an empty answer."""
    d = disorder(code)                       # raises NotFound for a code Orphanet never issued
    if not d["active"]:
        raise ValueError(f"ORPHA:{code} is inactive; Orphanet points to {d['redirects']}")
    return []


def _assoc(a):
    g = a["Gene"]
    ids = {x["Source"]: x["Reference"] for x in g.get("ExternalReference") or []}
    return {"symbol": g["Symbol"], "hgnc": ids.get("HGNC"), "ensembl": ids.get("Ensembl"),
            "type": a["DisorderGeneAssociationType"], "status": a["DisorderGeneAssociationStatus"],
            "source": a.get("SourceOfValidation")}


def genes(code):
    """Gene associations recorded for one active ORPHAcode; [] when Orphadata records none."""
    try:
        r = get(f"/rd-associated-genes/orphacodes/{int(code)}")[0]
    except NotFound:
        return _none_recorded(code)
    return [_assoc(a) for a in r.get("DisorderGeneAssociation") or []]


def diseases_for_gene(symbol):
    """Every ORPHAcode with an association to this gene symbol, and the association itself.
    The endpoint matches lower-case symbols only, and returns each disease with *all* its genes."""
    try:
        records = get(f"/rd-associated-genes/genes/symbols/{symbol.lower()}")
    except NotFound:
        return []
    out = []
    for r in records:
        for a in r.get("DisorderGeneAssociation") or []:
            if a["Gene"]["Symbol"].upper() == symbol.upper():
                out.append({"orphacode": r["ORPHAcode"], "name": r["Preferred term"], **_assoc(a)})
    return out


def prevalence(code):
    """Epidemiology records for one active ORPHAcode; [] when Orphadata records none.
    value is per 100,000 for rates, a count for Cases/families, None when only a class is given."""
    try:
        r = get(f"/rd-epidemiology/orphacodes/{int(code)}")[0]
    except NotFound:
        return _none_recorded(code)
    out = []
    for p in r.get("Prevalence") or []:
        qual = p["PrevalenceQualification"]
        v = float(p["ValMoy"]) if p.get("ValMoy") not in (None, "") else None
        out.append({"type": p["PrevalenceType"], "qualification": qual, "class": p.get("PrevalenceClass"),
                    "value": None if qual == "Class only" else v,
                    "unit": "count" if qual in ("Case(s)", "Family(ies)") else "per 100,000",
                    "geography": p.get("PrevalenceGeographic"), "status": p.get("PrevalenceValidationStatus"),
                    "source": p.get("Source")})
    return out
PYEOF
cat > checks.py <<'PYEOF'
import orpha as o

# Invariants: a failure here means the skill (or its parser) is wrong.
cf = o.disorder(586)
if not (cf["name"] == "Cystic fibrosis" and cf["active"]):
    raise SystemExit(f"ORPHA:586 should be active Cystic fibrosis, got {cf['name']!r} active={cf['active']}")
omim = [x for x in cf["xrefs"] if x["source"] == "OMIM" and x["id"] == "219700"]
if not omim or omim[0]["relation"] != "E":
    raise SystemExit(f"ORPHA:586 should map exactly (E) to OMIM 219700, got {omim}")

cftr = [g for g in o.genes(586) if g["symbol"] == "CFTR"]
if not cftr or not cftr[0]["type"].startswith("Disease-causing germline mutation") or cftr[0]["hgnc"] != "1884":
    raise SystemExit(f"CFTR should be a disease-causing gene for ORPHA:586 with HGNC 1884, got {cftr}")

# The trap: the symbol endpoint answers only lower case, and returns every gene of each disease.
try:
    o.get("/rd-associated-genes/genes/symbols/CFTR")
    print("observed: upper-case CFTR now answers (it returned NotFound on 2026-12-13)")
except o.NotFound:
    print("observed: upper-case CFTR -> NotFound, as on 2026-12-13")
hits = o.diseases_for_gene("CFTR")
if 586 not in {h["orphacode"] for h in hits} or any(h["symbol"] != "CFTR" for h in hits):
    raise SystemExit(f"diseases_for_gene('CFTR') should include 586 and only CFTR rows, got {hits}")

prev = o.prevalence(586)
types = {"Point prevalence", "Prevalence at birth", "Annual incidence", "Lifetime Prevalence", "Cases/families"}
if not prev or any(p["type"] not in types for p in prev):
    raise SystemExit(f"unexpected prevalence types for ORPHA:586: {sorted({p['type'] for p in prev})}")
if any(p["qualification"] == "Class only" and p["value"] is not None for p in prev):
    raise SystemExit("a class-only record carries a value; ValMoy 0.0 must not be read as a rate")

old = o.disorder(166068)
if old["active"] or ("Moved to", 166063) not in old["redirects"]:
    raise SystemExit(f"ORPHA:166068 should be inactive and moved to 166063, got {old}")
try:
    o.genes(166068)
    raise SystemExit("genes() on an inactive code returned an answer instead of raising")
except ValueError:
    pass

# Failure modes stay distinct: never issued -> NotFound; a malformed path -> RequestFailed.
try:
    o.disorder(99999999)
    raise SystemExit("ORPHA:99999999 should not exist")
except o.NotFound:
    pass
try:
    o.get("/rd-cross-referencing/orphacodes/not-a-code")
    raise SystemExit("a malformed path should fail, not answer")
except o.RequestFailed:
    pass

# Observed values: dated, drift to investigate rather than a bug.
print(f"observed: ORPHA:586 has {len(o.genes(586))} gene associations and {len(prev)} epidemiology records "
      "(19 and 62 on 2026-12-13, Orphadata release 2026-06-23)")
print("all checks passed")
PYEOF
python3 -I -B -c "import sys; sys.path.insert(0, '.'); exec(open('checks.py').read())"
```

```text
observed: upper-case CFTR -> NotFound, as on 2026-12-13
observed: ORPHA:586 has 19 gene associations and 62 epidemiology records (19 and 62 on 2026-12-13, Orphadata release 2026-06-23)
all checks passed
```

Invariants checked: ORPHA:586 is active Cystic fibrosis with an exact (`E`) mapping to OMIM
219700; CFTR (HGNC 1884) is a disease-causing gene for it; the lower-cased gene lookup finds
586 and returns only CFTR rows; every epidemiology record has a known type and no class-only
record carries a value; ORPHA:166068 is inactive and moved to 166063, and asking for its genes
raises rather than returning an empty list; a never-issued code raises `NotFound` and a
malformed path raises `RequestFailed`. Each check was confirmed to fail when the helper was
deliberately broken in the corresponding way (seven mutations, 2026-12-13).

## Sources

- Orphadata Science: https://www.orphadata.com/ — API https://api.orphadata.com (OpenAPI
  `/openapi.json`), product files https://www.orphadata.com/data/xml/
- Orphadata Science Product Description, V2, June 2025:
  https://www.orphadata.com/docs/OrphadataFreeAccessProductsDescription.pdf
- Legal notice (licence terms): https://www.orphadata.com/legal-notice/
- The Orphanet nomenclature and classification of rare diseases. JMIR Med Inform 2026.
  doi:10.2196/84553 (PMID 42417450)
- Nguengang Wakap S, et al. Estimating cumulative point prevalence of rare diseases: analysis of
  the Orphanet database. Eur J Hum Genet 2020;28:165–173. doi:10.1038/s41431-019-0508-0
  (PMID 31527858)
