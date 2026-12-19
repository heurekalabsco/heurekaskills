---
name: orphanet
description: Look up rare diseases in Orphanet's Orphadata (CC BY 4.0) — ORPHAcodes with OMIM/ICD/MONDO mappings, curated gene–disease links with type and status, and prevalence by type and country, via the free API or bulk XML
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.1.0
tags: [public-data, human-genetics, rare-disease, epidemiology]
covers: [orphanet, orphadata, orphacode, orpha, rare disease, orphan disease, rare disease nomenclature, rare disease classification, gene-disease association, disease-causing gene, prevalence, birth prevalence, incidence, epidemiology, icd-10, icd-11, omim, mondo, umls, mesh, medra, gard, inserm, cystic fibrosis, cftr, marfan syndrome, fbn1, product 1, product 6, product 9]
papers: [PMID:42417450, PMID:31527858]
access: [open]
datasets: [https://api.orphadata.com/rd-cross-referencing/orphacodes/586, https://api.orphadata.com/rd-associated-genes/orphacodes/586, https://api.orphadata.com/rd-associated-genes/genes/symbols/CFTR, https://api.orphadata.com/rd-epidemiology/orphacodes/586, https://api.orphadata.com/rd-cross-referencing/orphacodes/166068, https://www.orphadata.com/data/xml/en_product1.xml, https://www.orphadata.com/data/xml/en_product6.xml]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: Orphadata release dated 2026-12-14 (API and product files; NJDBOR 1.15 [2026-12-13], orboor_release 10_81) / Orphadata APIs OpenAPI 1.0.0 / Orphadata Science Product Description V3 (December 2026) / Python 3.14.6 standard library / macOS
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
- **Curated gene–disease associations with a type** — ten of them in this release:
  disease-causing germline (with loss- or gain-of-function where known), disease-causing
  somatic, major susceptibility factor, modifying germline, candidate gene tested, biomarker
  tested, part of a fusion gene, role in the phenotype. For the variants behind a gene see
  `clinvar`; for population allele frequencies `gnomad`; for target-level evidence across
  sources `open-targets`.
- **Epidemiology as records, not one number** — each estimate has a type (point prevalence,
  prevalence at birth, annual incidence, lifetime prevalence, or a count of published
  cases/families), a class, a country and a source.

## The release of 2026-12-14 moved the schema

Orphadata migrated to a new backend with this release: the product files' root element changed
from `JDBOR` to `NJDBOR`, and both the files and the API renamed or dropped fields. Read this
section before trusting any older Orphadata code, including earlier versions of this page.

- **Gene symbols are matched exactly, and Orphanet stores them upper case.**
  `/rd-associated-genes/genes/symbols/CFTR` answers; `cftr`, `Cftr` and `cFTR` all return the
  not-found 404. This holds even where HGNC's own symbol is mixed case: `C9ORF72` answers and
  `C9orf72` does not, because every one of the 4,648 symbols in product 6 is stored upper case.
  Upper-case the symbol before the request (checked 2026-12-19 on CFTR, BRCA1, TP53, FBN1,
  C9ORF72, C19ORF12, C12ORF57, KMT2A, NKX2-1, HLA-B).
- **The cross-referencing endpoint spells the disorder group `Disorder Group`, with a space.**
  Every other endpoint spells it `DisorderGroup`. Read fields by name and fail on a miss: a
  `.get()` on the wrong spelling returns `None`, which is indistinguishable from a real null.
- **Status is a label, not a number.** `DisorderFlag` entries now carry a `Label` (`Active`,
  `Inactive`, `Deprecated entity`, `Obsolete entity`, `Obsolete with resources`, `Non-rare
  disease in Europe`) and a `Value` that is `null` on every record checked. The old numeric
  flags (`1`, `8192`, `16`, `256`, `512`, `32`) are gone from the API.
- **The API no longer says where a retired code went.** `DisorderDisorderAssociation` came back
  empty for every inactive code tested (ORPHA:166068, 383, 3444, 137653, 137862), while product
  1 still records `Moved to` / `Referred to` with the target code. Resolve replacements from the
  file, not the API.
- **`SourceOfValidation` is `null` in the API.** All 19 of ORPHA:586's gene associations come
  back with no validating PMID, as did all 56 associations on a further 24 ORPHAcodes sampled
  across product 6 — while product 6 itself carries a PMID for 7,862 of its 8,579 associations,
  including all 19 of ORPHA:586's. Every one of those 56 was `Assessed`; no `Not yet assessed`
  was seen, and product 6 no longer carries the status at all.
- **`PrevalenceQualification` is gone.** It is `null` on every API record and absent from
  product 9. The distinction it used to carry now lives in which value field is populated:
  product 9 has `AverageValue` for prevalence and incidence, `CaseNumber` for `Case(s)` and
  `FamilyNumber` for `Family(ies)`, and `Case(s)` and `Family(ies)` are now **types** rather
  than qualifications. The API exposes only `AverageValue`, as `ValMoy` — and as a *string*, so
  a `Case(s)` record arrives from the API with no number at all.
- **The API's `PrevalenceValidationStatus` reads `Validated` on every record checked.** That
  included the single record product 9 marks `ExpertValidation` false (ORPHA:730261), so on this
  sample the field carries no information. Measured on 69 of the release's 17,269 records, across
  four ORPHAcodes chosen because product 9 disagrees within them; product 9 sets `ExpertValidation`
  true on 858 and false on 1. Read validation from the file, not the API.
- **The API drops the continent, so Orphanet's own aggregate rows arrive unlabelled.** A product 9
  record carries **either** a `Country` **or** a `PrevalenceContinent` — the V3 guide says so, and
  the file bears it out: 5,770 records have a country, 11,392 a continent (`Worldwide` 9,673,
  `Europe` 1,678, then six smaller regions), and 107 have neither. The API's
  `PrevalenceGeographic` exposes only the country, so every continent-scoped row comes back with
  an empty geography. ORPHA:586's two unlabelled rows are `Europe` in product 9. Recover the
  label from the file; do not infer it.

## Terms of use

Orphadata's legal notice (https://www.orphadata.com/legal-notice/, read 2026-12-13) applies
CC BY 4.0 to the **Orphadata Science datasets**: you may "copy, distribute, display and make
commercial use of this data", provided you cite the provenance and indicate changes. Every API
response and product file repeats the licence (`__licence` in JSON, `<Licence>` in XML). The
same notice reserves the rest of the Orphanet website (encyclopaedia texts, summaries) —
those are not covered by CC BY and are not used here.

A citation that meets the condition — *our* wording, not Orphanet's: "Orphadata Science,
Orphanet (INSERM US14), release of 2026-12-14, CC BY 4.0, https://www.orphadata.com". Carry the
release date from the data itself (`Date` in each API record, `date` on the XML root): the API
and files are versioned only by that date.

## The data model

- **ORPHAcode** — an integer, stable for the life of the entity. Each has a preferred term,
  synonyms, a **group** (`Disorder`, `Group of disorders`, `Subtype of disorder`) and a
  **type** (`Disease`, `Malformation syndrome`, `Category`, `Clinical subtype`, …).
- **Status** — `Active` or `Inactive`, with a reason on the inactive ones: `Obsolete entity`
  (1,063), `Deprecated entity` (340), `Non-rare disease in Europe` (150), `Obsolete with
  resources` (8). Read the status, never the reason: one active code carries a reason too
  (ORPHA:307766, flagged both `Active` and `Deprecated entity`), so a record with a reason is
  not thereby retired. Product 1 pairs 1,328 of the 1,561 inactive codes with the code that
  replaced them — 988 `Referred to` and 340 `Moved to`, one target each; the remaining 233 point
  nowhere.
- **Cross-references** — source, identifier, mapping relation (`E`, `NTBT`, `BTNT`, `ND` for
  undecided), validation status. MONDO, OMIM, HGNC and the other identifiers come as bare
  strings: prefix them yourself (`MONDO:0009061`, `HGNC:1884`) before joining.
- **Gene association** — gene (symbol, HGNC, Ensembl, OMIM and other ids) and association type,
  plus an association status the API carries and product 6 does not, and a validating PMID
  product 6 carries and the API does not. An association sits on the clinical entity
  that carries it, which is not always the code you would reach for: ORPHA:558 Marfan syndrome
  (a `Disorder`) has no gene association at all in either the API or product 6, while its
  subtype ORPHA:284963 Marfan syndrome type 1 has FBN1. So an empty answer for a familiar
  disease may mean the association sits on one of its subtypes; check those before reporting
  that Orphanet records no gene.
- **Epidemiology record** — `PrevalenceType` (`Point prevalence` 8,391, `Case(s)` 3,306,
  `Annual incidence` 3,085, `Prevalence at birth` 2,073, `Family(ies)` 367, `Lifetime
  Prevalence` 47), `PrevalenceClass` (the guide's eight values, `>1 / 1000` down to
  `<1 / 1 000 000` plus `Unknown` and `Not yet documented`), a mean value, a country **or** a
  continent, and a source. Read the value by type:
  - `Case(s)` / `Family(ies)` — the number of published cases or families, in product 9's
    `CaseNumber` / `FamilyNumber`. All 3,306 and all 367 are whole numbers. **The API returns
    these records with no number**, so a missing value on such a row is a gap in the API, not a
    count of zero.
  - everything else — `AverageValue`, which the V3 guide defines as the mean value of that
    prevalence type **per 100,000**, empty when only a class is documented. The unit is
    documented, not inferred. It is still worth checking against the class, because the two
    disagree: read per 100,000, the value falls inside its own class in 6,889 of the 7,143
    records carrying both (measured 2026-12-19), and the other 254 sit outside it, mostly just
    past a class boundary. When value and class disagree, report both rather than choosing.
  - A record with no value keeps its class and gets no unit. 3,646 records carry no class
    either, and 2,035 carry `Unknown`.
  - `OrphanetCalculation` marks the 7,050 values Orphanet computed from published data rather
    than read from a single source; `ExpertValidation` marks the 858 an expert confirmed.

Measured on the release of 2026-12-14 (product files read 2026-12-19): 11,700 ORPHAcodes
(7,566 disorders, 2,683 groups, 1,451 subtypes), 1,561 of them inactive; 8,579 gene
associations on 4,272 ORPHAcodes covering 4,648 distinct symbols, two of those associations
naming no gene at all; 17,269 epidemiology records on 6,828 ORPHAcodes.

Those counts are what the files themselves report — each `DisorderList` carries a `count`
attribute that matches its own element count, and no ORPHAcode is duplicated in any of the three.
**Orphadata's download catalogue publishes slightly different figures**, and a reader who checks
will see the difference: it lists 11,692 for product 1 and 4,270 for product 6 against the files'
11,700 and 4,272, while agreeing exactly on product 9's 6,828. The API agrees with the files, not
the catalogue — `/rd-associated-genes/orphacodes` returns 4,272 codes. We could not derive the
catalogue's counting convention, so this page quotes the files and the API and names the
discrepancy rather than picking a side. Sizes are measured bytes (74.3 / 36.3 / 27.2 MB); the
catalogue's 70.81 / 37.48 / 25.96 agree with product 9 read as MiB and with neither convention
for product 6.

## API or files

Both serve the same release (both dated 2026-12-14 when checked). Use the **API**
(`https://api.orphadata.com`, OpenAPI spec at `/openapi.json`) to look up a handful of diseases
or genes. Use the **files** (`## Get the files`) for anything across the whole registry — a
gene list, a name index, a prevalence table — for the five things the API has stopped carrying
(replacement codes, validating PMIDs, case and family counts, the expert-validation flag, and
the continent), and whenever you need to pin the release you used.

Three things about the API decide whether an answer can be trusted:

1. **"Not found" is a 404 with a JSON body** `{"error": {"type": "Query not found"}}`. The same
   404 comes back for a code Orphanet never issued, for an inactive code, for an active code
   that simply has no data of that kind — and for an endpoint having a bad day. Confirming the
   code is active rules out the first two and says nothing about the last two, so it is not
   enough on its own. Orphadata publishes the index that settles it:
   `/rd-associated-genes/orphacodes` and `/rd-epidemiology/orphacodes` list every ORPHAcode that
   has data of that kind (4,272 and 6,828 on 2026-12-19). An empty answer is only an answer when
   the index agrees the code is not in it; when the index lists the code and the record endpoint
   says not found, the two disagree and neither is reported. A 404 *without* the not-found body
   (a malformed path) is a failed request, not an empty answer, and it arrives with a different
   shape: `{"detail": "The requested URL was not found on the server.", "status": 404, …}`.
2. **On the gene endpoint a 404 is not an answer about the gene.** It means Orphadata indexes no
   gene under that exact symbol, which covers a real gene with no rare-disease association
   (`OR4F5`, `LINC00115`) *and* a previous or alias symbol Orphanet files elsewhere (`MLL`
   404s while `KMT2A` answers; so do `RNF53` against `BRCA1` and `MFS1` against `FBN1`). Neither
   is "this gene causes no disorders", so the helper raises rather than returning an empty list.
   And each disease in the answer comes with *all* its gene associations, so filter to the gene
   you asked about.
3. **The name endpoint returns one best match, not a list.**
   `/rd-cross-referencing/orphacodes/names/fibrosis` returns only Cystic fibrosis, and a
   partial word (`Marf`) returns 404. Resolve names from product 1 instead (below), and join on
   ORPHAcodes, never on names.

The helper below encodes all three. It distinguishes **`NotFound`** (Orphadata answered and has
no such record) from **`RequestFailed`** (HTTP error, timeout, truncated body, or a body that
isn't the documented shape — a missing or renamed field, a record for a different ORPHAcode, a
status flag with no recognised label, a value that is not a finite number). Every code-level
lookup first confirms the code is active, so data for a retired code is never returned as
current, and then confirms any empty answer against the index above. A 200 whose list is empty is
not how Orphadata says "none" (none was seen in testing), so it too is a failed request.

**Every field is read by name and the read fails on a miss.** This is the difference between a
page that breaks loudly and one that empties a column: in testing, dropping `Gene.Symbol` from a
single record of a six-record answer made an earlier draft of this helper return the other five
*as a successful answer*. A short list reported as success is the same defect as an empty one,
one level down, and `.get()` is how it gets there.

## Look up a disease, its genes and its epidemiology

Write the helper once (Python standard library only):

```bash
cat > orpha.py <<'PYEOF'
"""Orphadata API client: one request function, four lookups. Standard library only."""
import http.client, json, math, re, socket, time, urllib.error, urllib.parse, urllib.request

API = "https://api.orphadata.com"
SYMBOL = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*$")   # checked BEFORE upper-casing: see diseases_for_gene
INDEX = {"genes": "/rd-associated-genes/orphacodes", "epidemiology": "/rd-epidemiology/orphacodes"}
_INDEX_CACHE = {}


class NotFound(Exception):
    """Orphadata answered with its own 'Query not found': it has no record for this query."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated body, or a body that is not Orphadata JSON."""


def get(path, tries=3):
    """Return the list of result records (dicts) for an API path, or raise NotFound / RequestFailed."""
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
                    err = json.loads(e.read())["error"]
                    kind = err.get("type") if isinstance(err, dict) else None
                except (ValueError, KeyError, TypeError, http.client.HTTPException, OSError):
                    kind = None
                if kind == "Query not found":                   # Orphadata's own "no such record"
                    raise NotFound(path) from None
                raise RequestFailed(f"{path}: HTTP 404 without Orphadata's not-found body") from None
            if e.code in (429, 500, 502, 503, 504) and attempt < tries - 1:
                time.sleep(2 ** attempt)
                continue
            raise RequestFailed(f"{path}: HTTP {e.code}") from None
        except (urllib.error.URLError, socket.timeout, OSError, http.client.HTTPException) as e:
            if attempt < tries - 1:
                time.sleep(2 ** attempt)
                continue
            raise RequestFailed(f"{path}: {type(e).__name__}: {e}") from None
    try:
        results = json.loads(body)["data"]["results"]
    except (ValueError, KeyError, TypeError):
        raise RequestFailed(f"{path}: body is not Orphadata JSON") from None
    if isinstance(results, dict):
        results = [results]
    if not isinstance(results, list) or not results or not all(isinstance(x, dict) for x in results):
        raise RequestFailed(f"{path}: results missing, empty or not a list of records")
    return results


def _field(record, field, path):
    """Every field is read through here, never with .get(). Orphadata renames fields between releases —
    the cross-referencing endpoint spells the group 'Disorder Group', with a space, where every other
    endpoint spells it 'DisorderGroup' — and a .get() miss returns None, which is indistinguishable
    from a real null. A renamed field has to stop the lookup, not quietly empty a column."""
    if not isinstance(record, dict) or field not in record:
        raise RequestFailed(f"{path}: no field {field!r} in the record; it has "
                            f"{sorted(record) if isinstance(record, dict) else type(record).__name__}")
    return record[field]


def _records(record, field, path, allow_empty=False):
    """A field that must be a list of records. Whether EMPTY is an answer depends on the field, and
    getting that wrong breaks real codes rather than catching bad ones. Orphadata says 'this disorder
    has no genes / no epidemiology' with a 404, never with an empty DisorderGeneAssociation or
    Prevalence — but it does say 'this disorder has no cross-references' with ExternalReference: [],
    on 1,563 ORPHAcodes, 284 of them active, and 'this gene has no external ids' the same way on 2
    associations. So presence is always required (a rename must stop the lookup) and emptiness is
    allowed only where Orphadata uses it."""
    value = _field(record, field, path)
    if not isinstance(value, list) or not all(isinstance(x, dict) for x in value):
        raise RequestFailed(f"{path}: field {field!r} is not a list of records")
    if not value and not allow_empty:
        raise RequestFailed(f"{path}: field {field!r} is empty, which is not how Orphadata says 'none'")
    return value


def _one(records, code, path):
    """The record whose ORPHAcode is the one asked for; never just the first one returned."""
    hits = [r for r in records if r.get("ORPHAcode") == code]
    if len(hits) != 1:
        raise RequestFailed(f"{path}: {len(hits)} records for ORPHA:{code} in the response")
    return hits[0]


def _indexed(kind, code):
    """Is this ORPHAcode listed in Orphadata's index of codes that have data of this kind?
    One request per kind per process. This is what lets a 404 mean 'nothing recorded' rather than
    'something broke': the index is a second, independent statement about the same fact."""
    if kind not in _INDEX_CACHE:
        _INDEX_CACHE[kind] = {_field(r, "ORPHAcode", INDEX[kind]) for r in get(INDEX[kind])}
    return code in _INDEX_CACHE[kind]


def _absent(kind, code, path):
    """[] only when the index agrees the code has no data of this kind. If the index lists it and the
    record endpoint says not found, the two disagree and neither is reported as an answer."""
    if _indexed(kind, code):
        raise RequestFailed(f"{path}: not-found, but ORPHA:{code} is listed in {INDEX[kind]} — "
                            "the index and the record endpoint disagree, so this is not an absence")
    return []


def disorder(code):
    """Name, status and cross-references for one ORPHAcode. A code Orphanet never issued raises
    NotFound; a retired code comes back with active=False and the reason Orphanet gives."""
    code = int(code)
    path = f"/rd-cross-referencing/orphacodes/{code}"
    r = _one(get(path), code, path)
    labels = [_field(f, "Label", path) for f in _records(r, "DisorderFlag", path)]
    if not {"Active", "Inactive"} & set(labels):
        raise RequestFailed(f"{path}: no Active or Inactive flag among {labels}; status unknown")
    if {"Active", "Inactive"} <= set(labels):
        raise RequestFailed(f"{path}: flagged both Active and Inactive ({labels}); status contradictory")
    return {
        "orphacode": _field(r, "ORPHAcode", path), "name": _field(r, "Preferred term", path),
        "group": _field(r, "Disorder Group", path),        # this endpoint alone spells it with a space
        "type": _field(r, "Typology", path),
        "active": "Inactive" not in labels, "flags": [x for x in labels if x],
        "xrefs": [{"source": _field(x, "Source", path), "id": _field(x, "Reference", path),
                   "relation": (_field(x, "DisorderMappingRelation", path) or "").split(" ")[0],
                   "status": _field(x, "DisorderMappingValidationStatus", path)}
                  for x in _records(r, "ExternalReference", path, allow_empty=True)],
    }


def _active(code):
    """Every code-level lookup starts here, so data for a retired code is never returned as current."""
    d = disorder(code)
    if not d["active"]:
        raise ValueError(f"ORPHA:{code} is inactive ({', '.join(d['flags'])}); the API no longer carries "
                         "the replacement code, so resolve it from product 1")


def _assoc(a, path):
    g = _field(a, "Gene", path)
    refs = _records(g, "ExternalReference", path, allow_empty=True)     # empty on 2 of 8,577
    ids = {_field(x, "Source", path): _field(x, "Reference", path) for x in refs}
    return {"symbol": _field(g, "Symbol", path), "hgnc": ids.get("HGNC"), "ensembl": ids.get("Ensembl"),
            "type": _field(a, "DisorderGeneAssociationType", path),
            "status": _field(a, "DisorderGeneAssociationStatus", path),
            "source": _field(a, "SourceOfValidation", path)}   # null throughout this release; product 6 has it


def genes(code):
    """Gene associations recorded on this active ORPHAcode. [] means Orphanet records none *on this
    code*, confirmed against the index of codes that have genes — associations hang on the entity that
    carries them, so a parent can be empty while its subtype is not (ORPHA:558 against ORPHA:284963)."""
    code = int(code)
    _active(code)
    path = f"/rd-associated-genes/orphacodes/{code}"
    try:
        r = _one(get(path), code, path)
    except NotFound:
        return _absent("genes", code, path)
    return [_assoc(a, path) for a in _records(r, "DisorderGeneAssociation", path)]


def diseases_for_gene(symbol):
    """Every ORPHAcode associated with this gene symbol. The endpoint matches the symbol exactly and
    upper case, so it is upper-cased here — but validated BEFORE folding, because 'ſERPINA1'.upper()
    is 'SERPINA1' and an ASCII check after folding would pass a symbol Orphanet never issued.
    NotFound is deliberately not caught: Orphadata's 404 means it indexes no gene under this symbol,
    which covers a gene with no rare-disease association *and* a previous or alias symbol it files
    elsewhere (MLL 404s, KMT2A answers). Neither is 'this gene causes no disorders'."""
    raw = str(symbol).strip()
    if not SYMBOL.match(raw):
        raise ValueError(f"{symbol!r} is not a gene symbol; the request is refused rather than sent, so a "
                         "404 from a stray path can never be read as 'Orphanet records nothing'")
    wanted = raw.upper()
    path = f"/rd-associated-genes/genes/symbols/{wanted}"
    out = []
    for r in get(path):
        for a in _records(r, "DisorderGeneAssociation", path):
            # read the symbol rather than .get() it: a missing one would silently drop the row, and a
            # short list reported as success is the same failure as an empty one
            if _field(_field(a, "Gene", path), "Symbol", path).upper() == wanted:
                out.append({"orphacode": _field(r, "ORPHAcode", path), "name": _field(r, "Preferred term", path),
                            "active": disorder(_field(r, "ORPHAcode", path))["active"], **_assoc(a, path)})
    if not out:      # a well-formed answer for this symbol must contain it at least once
        raise RequestFailed(f"{path}: answered, but no association names {wanted}")
    return out


def prevalence(code):
    """Epidemiology records for one active ORPHAcode; [] only when the index agrees none are recorded.
    `value` is Orphanet's mean estimate, per 100,000 (V3 guide, p. 30). Case(s) and Family(ies) records
    come back with no number at all — those counts are only in product 9 — so value=None on such a row
    is a gap in the API, never a count of zero. `country` is a country or None: the API drops the
    continent, so Orphanet's own Europe-wide and Worldwide rows arrive unlabelled."""
    code = int(code)
    _active(code)
    path = f"/rd-epidemiology/orphacodes/{code}"
    try:
        r = _one(get(path), code, path)
    except NotFound:
        return _absent("epidemiology", code, path)
    out = []
    for p in _records(r, "Prevalence", path):
        raw = _field(p, "ValMoy", path)            # a string, or null
        if raw in (None, ""):
            value = None
        else:
            try:
                value = float(raw)
            except (TypeError, ValueError):
                raise RequestFailed(f"{path}: ValMoy {raw!r} is not a number") from None
            if not math.isfinite(value):           # float('NaN') and float('inf') both parse
                raise RequestFailed(f"{path}: ValMoy {raw!r} is not a finite number")
        out.append({"type": _field(p, "PrevalenceType", path),
                    "class": _field(p, "PrevalenceClass", path),
                    "value": value, "unit": None if value is None else "per 100,000",
                    "country": _field(p, "PrevalenceGeographic", path) or None,
                    "source": _field(p, "Source", path) or None})
    return out
PYEOF
python3 -c "import orpha; print('orpha.py ready')"
```

A disease and its cross-references — check `active` before anything else:

```python
import orpha

d = orpha.disorder(586)
print(d["orphacode"], d["name"], "|", d["group"], "/", d["type"], "| active:", d["active"])
for x in sorted(d["xrefs"], key=lambda x: (x["source"], x["id"])):
    if x["source"] in ("OMIM", "MONDO", "ICD-10", "ICD-11"):
        print(f'  {x["source"]:7} {x["id"]:9} {x["relation"]:5} {x["status"]}')

old = orpha.disorder(166068)        # a retired code still answers, with the reason it was retired
print(old["orphacode"], old["name"], "| active:", old["active"], "|", old["flags"])
```

Printed on 2026-12-19:

```text
586 Cystic fibrosis | Disorder / Disease | active: True
  ICD-10  E84       E     Validated
  ICD-10  E84.0     BTNT  Validated
  ICD-10  E84.1     BTNT  Validated
  ICD-10  E84.8     BTNT  Validated
  ICD-11  CA25      E     Validated
  MONDO   0009061   E     Validated
  OMIM    219700    E     Validated
166068 Pontocerebellar hypoplasia type 5 | active: False | ['Inactive', 'Deprecated entity']
```

The rows are sorted here because the API returns them in no fixed order. `BTNT` on `E84.0`: the
ORPHAcode is broader than that ICD-10 code. Map ICD-10 to ORPHA only through `E` rows unless you
mean to widen or narrow the concept. ORPHA:166068 moved to ORPHA:166063, but the API no longer
says so — that link comes from product 1.

Genes for a disease, and diseases for a gene:

```python
import orpha

for g in orpha.genes(586):
    if g["type"].startswith("Disease-causing"):
        print("ORPHA:586", g["symbol"], "HGNC:" + g["hgnc"], "|", g["type"], "|", g["status"])
print("modifier genes:", sorted(g["symbol"] for g in orpha.genes(586) if g["type"].startswith("Modifying")))
print("genes on ORPHA:558 Marfan syndrome:", orpha.genes(558))
print("genes on ORPHA:284963 Marfan syndrome type 1:", [g["symbol"] for g in orpha.genes(284963)])

for h in sorted(orpha.diseases_for_gene("cftr"), key=lambda h: h["orphacode"]):   # upper-cased for you
    print(f'  ORPHA:{h["orphacode"]:<7} {h["name"][:52]:52} {h["type"]}')
```

```text
ORPHA:586 CFTR HGNC:1884 | Disease-causing germline mutation(s) (loss of function) in | Assessed
modifier genes: ['CEACAM3', 'CEACAM6', 'CLCA4', 'DCTN4', 'EDNRA', 'GCLC', 'GSTM3', 'HFE', 'HMOX1', 'KCNN4', 'MIF', 'SERPINA1', 'SLC11A1', 'SLC26A9', 'SLC6A14', 'SLC9A3', 'STX1A', 'TGFB1']
genes on ORPHA:558 Marfan syndrome: []
genes on ORPHA:284963 Marfan syndrome type 1: ['FBN1']
  ORPHA:48      Congenital bilateral absence of vas deferens         Disease-causing germline mutation(s) in
  ORPHA:586     Cystic fibrosis                                      Disease-causing germline mutation(s) (loss of function) in
  ORPHA:60033   Idiopathic bronchiectasis                            Candidate gene tested in
  ORPHA:399805  Male infertility with azoospermia or oligozoospermia Major susceptibility factor in
  ORPHA:498359  Aquagenic palmoplantar keratoderma                   Candidate gene tested in
  ORPHA:700124  Autosomal recessive hereditary chronic pancreatitis  Candidate gene tested in
```

Keep the association type: "candidate gene tested in" is a hypothesis, not a cause, and a
list of "genes for disease X" that drops it overstates what Orphanet says. The empty answer for
ORPHA:558 is the subtype trap in the data model above, not a bug and not a claim that Marfan
syndrome has no genetic cause.

Epidemiology — group by type and country; never average across them:

```python
import orpha
from collections import Counter

prev = orpha.prevalence(586)
print(Counter(p["type"] for p in prev).most_common())
for p in prev:
    if p["country"] is None:        # continent-scoped: the API drops the label, product 9 keeps it
        print(f'{p["type"]:20} {p["class"]:16} {p["value"]} {p["unit"]}')
for p in sorted((p for p in prev if p["country"] in ("FRANCE", "DENMARK")), key=lambda p: p["country"]):
    print(f'{p["type"]:20} {p["country"]:9} {p["class"]:16} {str(p["value"]):9} {p["source"]}')
```

```text
[('Point prevalence', 31), ('Prevalence at birth', 30), ('Annual incidence', 1)]
Prevalence at birth  1-5 / 10 000     19.3912 per 100,000
Point prevalence     1-5 / 10 000     11.1319 per 100,000
Prevalence at birth  DENMARK   1-5 / 10 000     17.41     31682332[PMID]
Point prevalence     DENMARK   1-9 / 100 000    9.9946    31682332[PMID]
Prevalence at birth  FRANCE    1-5 / 10 000     21.15     25122143[PMID]
Point prevalence     FRANCE    1-5 / 10 000     12.1416   25122143[PMID]
```

The two rows with no country are not unlocated — they are **Europe-wide**, and product 9 says so
in `PrevalenceContinent`. The API exposes only `Country`, so every continent-scoped row comes back
with an empty geography; both of these are `OrphanetCalculation` rows with no source, and they
carry the same two figures the previous version of this page printed under `Europe`. Recover the
label from the file (`## Get the files` writes it as a column), rather than inferring it from the
absence of a country or leaving the row unplaced.

A disease with no epidemiology returns `[]` — after the helper has confirmed the code is real and
active **and** that the epidemiology index does not list it (ORPHA:284963, Marfan syndrome type 1,
is one on 2026-12-19). A code Orphanet never issued raises `orpha.NotFound`; an inactive one
raises `ValueError` naming its status; a gene symbol Orphanet does not index raises
`orpha.NotFound` rather than returning an empty list; a string that is not a symbol raises
`ValueError` before any request is made; a network or server failure, or a response that isn't
the documented shape, raises `orpha.RequestFailed`. None of
them is ever reported as "no data".

The symbol is validated before it is sent, not after, and on the raw text rather than the folded
form. Two reasons, both measured on 2026-12-19. `urllib.parse.quote` leaves `/` alone, so an
unvalidated symbol rewrites the path: `../orphacodes/586` produces
`/rd-associated-genes/genes/symbols/../orphacodes/586`, which normalises to
`/rd-associated-genes/genes/orphacodes/586` — not a route in the OpenAPI spec, and it answers
the bare 404 that the helper reports as `RequestFailed`. So the damage here is a confusing
failure rather than a wrong answer; the guard's value is that it names the cause instead of
depending on where a stray string happens to land. And `'ſERPINA1'.upper()` is `'SERPINA1'`, so
an ASCII check applied *after* upper-casing accepts a string Orphanet never issued and sends the
request anyway.

## Get the files

The product files are the whole release in one download each: product 1 (nomenclature and
cross-references, 74.3 MB), product 6 (gene associations, 36.3 MB) and product 9
(`en_product9_prev.xml`, epidemiology, 27.2 MB). Each carries its own element names, so the
block names a marker element per product and refuses anything else.

The block downloads into the current directory and writes four tables plus an exact name lookup.
Three of its checks are there because of how this goes wrong rather than for tidiness:

- **A cached file from the previous release is refused, not reused.** The December layout renamed
  the root element from `JDBOR` to `NJDBOR` *and* the elements under it, but a June file still
  parses and still contains a `DisorderGeneAssociationList`, so the marker alone does not tell
  them apart. Accepting the old root is enough to produce a table of rows with an empty symbol,
  HGNC id and association type — tested, and that is exactly what it did.
- **All three products must come from one release**, compared on the day: the three files of one
  release carry the same date and differ by a few hours, and a December index joined to June data
  is wrong in a way no column reveals.
- **A field that must be present is never written blank.** A blank cell in a TSV is
  indistinguishable from a value Orphanet does not hold, so a missing gene symbol, association
  type, prevalence type, inactivity reason or replacement code stops the run and names the
  ORPHAcode. An association carrying no `Gene` element at all is a real case (two of them), so
  that one is counted and reported rather than fatal.

```python
import csv, urllib.request, xml.etree.ElementTree as ET
from pathlib import Path

BASE = "https://www.orphadata.com/data/xml/"
RELEASE = {}          # file name -> release timestamp, so two products can never be mixed


def load(path, marker):
    """Parse a product file and check it is the product we asked for, in THIS release's layout.
    The release of 2026-12-14 renamed the root element from JDBOR to NJDBOR and renamed the elements
    underneath it. A pre-December file still parses and still carries a DisorderGeneAssociationList,
    so the root is what tells the two apart — accept the old one and a stale cache silently yields
    rows with an empty symbol, HGNC id and association type."""
    root = ET.parse(path).getroot()
    if root.tag == "JDBOR":
        raise ValueError(f"{path}: pre-2026-12-14 layout (root JDBOR); this block reads NJDBOR")
    if root.tag != "NJDBOR" or root.find(".//" + marker) is None:
        raise ValueError(f"{path}: not an Orphadata NJDBOR product that carries {marker}")
    return root


def fetch(name, check):
    """Use a cached file only if it passes the check; download to .part and rename only after it parses.
    Every product in one run must come from one release, or a December index gets joined to June data."""
    path = Path(name)
    if path.exists():
        try:
            root = load(path, check)
        except (ET.ParseError, ValueError) as e:
            print(f"{name}: discarding cached copy ({e})")
            path.unlink()               # truncated, wrong product, or last release's layout
    if not path.exists():
        part = Path(name + ".part")
        urllib.request.urlretrieve(BASE + name, part)
        try:
            root = load(part, check)
        except (ET.ParseError, ValueError) as e:
            part.unlink()
            raise SystemExit(f"{name}: download failed the product check ({e})")
        part.rename(path)
    RELEASE[name] = (root.get("date") or "")[:10]      # the day; the three products differ by hours
    if len(set(RELEASE.values())) > 1:
        raise SystemExit(f"products come from different releases: {RELEASE}")
    print(name, "| release", root.get("date"), "| licence", root.findtext("Availability/Licence/ShortIdentifier"))
    return root


def need(value, what, code):
    """A field the row cannot be written without. Blank is how a layout change shows up in a TSV, and
    a blank cell is indistinguishable from a value Orphanet does not hold."""
    if value is None or not str(value).strip():
        raise SystemExit(f"ORPHA:{code}: {what} is empty; the file layout has moved under this block")
    return value


def status(disorder):
    """true or false, never a guess. An Active element that is neither is a schema change, and the
    lenient reading — anything that is not 'false' is active — is the one that ships retired codes
    as current."""
    flag = (disorder.findtext("Active") or "").strip().lower()
    if flag not in ("true", "false"):
        raise SystemExit(f"ORPHA:{disorder.findtext('OrphaCode')}: Active is {flag!r}, not true or false")
    return flag == "true"


# Product 1: every ORPHAcode with its names and status.
p1 = fetch("en_product1.xml", "DisorderMappingProximityRelationship")
rows = 0
with open("orphanet_names.tsv", "w", newline="") as f:
    w = csv.writer(f, delimiter="\t")
    w.writerow(["orphacode", "active", "name_kind", "name"])
    for d in p1.find("DisorderList"):
        code = need(d.findtext("OrphaCode"), "OrphaCode", "?")
        active = status(d)
        w.writerow([code, active, "preferred", need(d.findtext("Name"), "Name", code)]); rows += 1
        for s in d.iter("Synonym"):
            w.writerow([code, active, "synonym", need(s.text, "Synonym", code)]); rows += 1
print("name rows written:", rows, "| inactive codes:",
      sum(1 for d in p1.find("DisorderList") if not status(d)))

# Product 1 also says where a retired code went. The API stopped carrying that in this release,
# so for inactive codes this table is the only route to the replacement.
moved = 0
with open("orphanet_retired.tsv", "w", newline="") as f:
    w = csv.writer(f, delimiter="\t")
    w.writerow(["orphacode", "name", "reason", "relation", "target_orphacode", "target_name"])
    for d in p1.find("DisorderList"):
        if status(d):
            continue
        code = d.findtext("OrphaCode")
        for a in d.find("DisorderDisorderAssociationList"):
            target = need(a.findtext("TargetDisorder/OrphaCode"), "replacement ORPHAcode", code)
            if not target.strip().isdigit():
                raise SystemExit(f"ORPHA:{code}: replacement ORPHAcode {target!r} is not a number")
            w.writerow([code, d.findtext("Name"), need(d.findtext("ReasonForInactivity/Name"), "reason", code),
                        need(a.findtext("Type/Name"), "relation", code), target,
                        a.findtext("TargetDisorder/Name")]); moved += 1
print("retired codes with a replacement:", moved)

# Product 6: every gene association, one row each. The association status is not in this file at
# all — only the API carries it, and every one of the 75 associations sampled there on 2026-12-19
# read `Assessed`.
p6 = fetch("en_product6.xml", "DisorderGeneAssociationList")
n = dropped = 0
with open("orphanet_gene_disease.tsv", "w", newline="") as f:
    w = csv.writer(f, delimiter="\t")
    w.writerow(["orphacode", "disease", "symbol", "hgnc", "association_type", "source_of_validation"])
    for d in p6.find("DisorderList"):
        code = d.findtext("OrphaCode")
        for a in d.find("DisorderGeneAssociationList"):
            g = a.find("Gene")
            if g is None:            # a few associations carry no Gene element at all
                dropped += 1
                continue
            hgnc = next((x.findtext("Reference") for x in a.iter("GeneExternalReferenceSourceAssociation")
                         if x.findtext("ExternalReferenceSource/Source") == "HGNC"), "")
            w.writerow([code, d.findtext("Name"), need(g.findtext("Smb"), "gene symbol", code),
                        hgnc and "HGNC:" + hgnc, need(a.findtext("Type/Name"), "association type", code),
                        a.findtext("SourceOfValidation")])
            n += 1
print("gene associations written:", n, "| associations with no gene, dropped:", dropped)

# Product 9: every epidemiology record. This is the only route to three things the API drops —
# the case and family counts, the expert-validation flag, and the continent, which is what carries
# Orphanet's own Europe-wide and Worldwide estimates.
p9 = fetch("en_product9_prev.xml", "DisorderPrevalenceAssociationList")
m = 0
with open("orphanet_prevalence.tsv", "w", newline="") as f:
    w = csv.writer(f, delimiter="\t")
    w.writerow(["orphacode", "disease", "type", "class", "average_per_100k", "cases", "families",
                "country", "continent", "orphanet_calculation", "expert_validation", "sources"])
    for d in p9.find("DisorderList"):
        code = d.findtext("OrphaCode")
        for a in d.find("DisorderPrevalenceAssociationList"):
            p = a.find("Prevalence")
            if p is None:
                continue
            src = ";".join(f'{x.findtext("ExternalReferenceSource/Source")}:{x.findtext("Reference")}'
                           for x in p.find("PrevalenceExternalReferenceSourceAssociationList"))
            w.writerow([code, d.findtext("Name"), need(p.findtext("PrevalenceType/Name"), "prevalence type", code),
                        p.findtext("PrevalenceClass/Name"), p.findtext("AverageValue"),
                        p.findtext("CaseNumber"), p.findtext("FamilyNumber"),
                        p.findtext("Country/Name"), p.findtext("PrevalenceContinent/Name"),
                        p.findtext("OrphanetCalculation"), p.findtext("ExpertValidation"), src]); m += 1
print("epidemiology rows written:", m)

# Name lookup on exact text, preferred terms and synonyms, case-insensitive.
want = "mucoviscidosis"
with open("orphanet_names.tsv") as f:
    hits = [r for r in csv.DictReader(f, delimiter="\t") if r["name"].casefold() == want.casefold()]
print(want, "->", [(r["orphacode"], r["name_kind"], r["active"]) for r in hits])

# The two ORPHA:586 rows the API returns with no geography at all.
with open("orphanet_prevalence.tsv") as f:
    agg = [r for r in csv.DictReader(f, delimiter="\t")
           if r["orphacode"] == "586" and not r["country"]]
print("ORPHA:586 rows with no country ->",
      [(r["type"], r["continent"], r["average_per_100k"]) for r in agg])
```

```text
en_product1.xml | release 2026-12-14 11:18:08 | licence CC-BY-4.0
name rows written: 27121 | inactive codes: 1561
retired codes with a replacement: 1328
en_product6.xml | release 2026-12-14 08:14:04 | licence CC-BY-4.0
gene associations written: 8577 | associations with no gene, dropped: 2
en_product9_prev.xml | release 2026-12-14 08:15:36 | licence CC-BY-4.0
epidemiology rows written: 17269
mucoviscidosis -> [('586', 'synonym', 'True')]
ORPHA:586 rows with no country -> [('Prevalence at birth', 'Europe', '19.3912'), ('Point prevalence', 'Europe', '11.1319')]
```

`orphanet_names.tsv` had 27,121 rows — 11,700 preferred terms and 15,421 synonyms, inactive
codes included and marked. Filter `active == True` before using it as a vocabulary; keep
inactive rows when you are resolving old codes in someone else's data, and join them to
`orphanet_retired.tsv` to get the replacement. 41 names in the table sit on more than one
ORPHAcode, so a name that matches more than one code is ambiguous — report every match rather
than picking one. The `dropped` count is printed rather than swallowed: two associations in this
release carry a type and a validating PMID but no `Gene` element at all, so a parser that reads
`findtext("Gene/Smb")` writes two rows with an empty symbol, and one that reads
`find("Gene").findtext("Smb")` raises `AttributeError` partway through the file.

`orphanet_prevalence.tsv` is the fourth table and the reason to download product 9 at all: it
carries the three things the API drops. `cases` and `families` hold the counts the API returns as
nothing; `expert_validation` is the flag the API flattens to `Validated`; and `continent` is what
places the rows the API returns with an empty geography — the last line of the run prints
ORPHA:586's two, both `Europe`. Join it to `orphanet_names.tsv` on `orphacode` for a prevalence
table across the whole registry, and keep `orphanet_calculation` beside any figure you quote:
7,050 of the 17,269 values are Orphanet's own computation from published data rather than a
number read from one source.

## Joining to other skills

- **HPO / Monarch (`hpo-monarch`)** — HPO annotations name diseases as `ORPHA:<code>`; Monarch
  re-keys on MONDO. Use Orphanet's `MONDO` rows with relation `E` to cross between them.
- **ClinVar (`clinvar`)** — join on gene: take the HGNC id from the association rather than the
  symbol, so renamed genes still join. Orphanet's own symbol index shows why — it answers for
  `KMT2A` and not for `MLL`.
- **gnomAD (`gnomad`)** — its gene queries key on the unversioned Ensembl gene id
  (`ENSG00000001626`); the helper returns it as `ensembl`, from Orphanet's own gene
  cross-references. Where it is missing, map HGNC to Ensembl with `ncbi-gene` or `ensembl`.
- **Open Targets (`open-targets`)** — try the Orphanet id directly as `Orphanet_<code>`
  (`Orphanet_586`) first, but not every ORPHAcode is indexed: the `open-targets` skill records
  `Orphanet_524` returning null while `MONDO_0018875` resolves to the same disease. So fall back
  to the MONDO id from Orphanet's own cross-references (relation `E` keeps the concept; NTBT/BTNT
  widen or narrow it), and never read a null from Open Targets as evidence that nothing exists.

## Try it

**Data:** live Orphadata API (CC BY 4.0): cystic fibrosis (ORPHA:586), the genes CFTR, KMT2A and
the previous symbol MLL, Marfan syndrome and its subtype (ORPHA:558 and ORPHA:284963), the
retired code ORPHA:166068, a code that was never issued, and the two ORPHAcode indexes. **Run:**
the block writes its own copy of the helper in a fresh directory and checks it; about thirty
requests, so allow a few minutes. **Expect:** the invariants below hold across releases; the
dated observations move when upstream rebuilds, and a change there is drift to investigate, not
a failure.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > orpha.py <<'PYEOF'
"""Orphadata API client: one request function, four lookups. Standard library only."""
import http.client, json, math, re, socket, time, urllib.error, urllib.parse, urllib.request

API = "https://api.orphadata.com"
SYMBOL = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*$")   # checked BEFORE upper-casing: see diseases_for_gene
INDEX = {"genes": "/rd-associated-genes/orphacodes", "epidemiology": "/rd-epidemiology/orphacodes"}
_INDEX_CACHE = {}


class NotFound(Exception):
    """Orphadata answered with its own 'Query not found': it has no record for this query."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated body, or a body that is not Orphadata JSON."""


def get(path, tries=3):
    """Return the list of result records (dicts) for an API path, or raise NotFound / RequestFailed."""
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
                    err = json.loads(e.read())["error"]
                    kind = err.get("type") if isinstance(err, dict) else None
                except (ValueError, KeyError, TypeError, http.client.HTTPException, OSError):
                    kind = None
                if kind == "Query not found":                   # Orphadata's own "no such record"
                    raise NotFound(path) from None
                raise RequestFailed(f"{path}: HTTP 404 without Orphadata's not-found body") from None
            if e.code in (429, 500, 502, 503, 504) and attempt < tries - 1:
                time.sleep(2 ** attempt)
                continue
            raise RequestFailed(f"{path}: HTTP {e.code}") from None
        except (urllib.error.URLError, socket.timeout, OSError, http.client.HTTPException) as e:
            if attempt < tries - 1:
                time.sleep(2 ** attempt)
                continue
            raise RequestFailed(f"{path}: {type(e).__name__}: {e}") from None
    try:
        results = json.loads(body)["data"]["results"]
    except (ValueError, KeyError, TypeError):
        raise RequestFailed(f"{path}: body is not Orphadata JSON") from None
    if isinstance(results, dict):
        results = [results]
    if not isinstance(results, list) or not results or not all(isinstance(x, dict) for x in results):
        raise RequestFailed(f"{path}: results missing, empty or not a list of records")
    return results


def _field(record, field, path):
    """Every field is read through here, never with .get(). Orphadata renames fields between releases —
    the cross-referencing endpoint spells the group 'Disorder Group', with a space, where every other
    endpoint spells it 'DisorderGroup' — and a .get() miss returns None, which is indistinguishable
    from a real null. A renamed field has to stop the lookup, not quietly empty a column."""
    if not isinstance(record, dict) or field not in record:
        raise RequestFailed(f"{path}: no field {field!r} in the record; it has "
                            f"{sorted(record) if isinstance(record, dict) else type(record).__name__}")
    return record[field]


def _records(record, field, path, allow_empty=False):
    """A field that must be a list of records. Whether EMPTY is an answer depends on the field, and
    getting that wrong breaks real codes rather than catching bad ones. Orphadata says 'this disorder
    has no genes / no epidemiology' with a 404, never with an empty DisorderGeneAssociation or
    Prevalence — but it does say 'this disorder has no cross-references' with ExternalReference: [],
    on 1,563 ORPHAcodes, 284 of them active, and 'this gene has no external ids' the same way on 2
    associations. So presence is always required (a rename must stop the lookup) and emptiness is
    allowed only where Orphadata uses it."""
    value = _field(record, field, path)
    if not isinstance(value, list) or not all(isinstance(x, dict) for x in value):
        raise RequestFailed(f"{path}: field {field!r} is not a list of records")
    if not value and not allow_empty:
        raise RequestFailed(f"{path}: field {field!r} is empty, which is not how Orphadata says 'none'")
    return value


def _one(records, code, path):
    """The record whose ORPHAcode is the one asked for; never just the first one returned."""
    hits = [r for r in records if r.get("ORPHAcode") == code]
    if len(hits) != 1:
        raise RequestFailed(f"{path}: {len(hits)} records for ORPHA:{code} in the response")
    return hits[0]


def _indexed(kind, code):
    """Is this ORPHAcode listed in Orphadata's index of codes that have data of this kind?
    One request per kind per process. This is what lets a 404 mean 'nothing recorded' rather than
    'something broke': the index is a second, independent statement about the same fact."""
    if kind not in _INDEX_CACHE:
        _INDEX_CACHE[kind] = {_field(r, "ORPHAcode", INDEX[kind]) for r in get(INDEX[kind])}
    return code in _INDEX_CACHE[kind]


def _absent(kind, code, path):
    """[] only when the index agrees the code has no data of this kind. If the index lists it and the
    record endpoint says not found, the two disagree and neither is reported as an answer."""
    if _indexed(kind, code):
        raise RequestFailed(f"{path}: not-found, but ORPHA:{code} is listed in {INDEX[kind]} — "
                            "the index and the record endpoint disagree, so this is not an absence")
    return []


def disorder(code):
    """Name, status and cross-references for one ORPHAcode. A code Orphanet never issued raises
    NotFound; a retired code comes back with active=False and the reason Orphanet gives."""
    code = int(code)
    path = f"/rd-cross-referencing/orphacodes/{code}"
    r = _one(get(path), code, path)
    labels = [_field(f, "Label", path) for f in _records(r, "DisorderFlag", path)]
    if not {"Active", "Inactive"} & set(labels):
        raise RequestFailed(f"{path}: no Active or Inactive flag among {labels}; status unknown")
    if {"Active", "Inactive"} <= set(labels):
        raise RequestFailed(f"{path}: flagged both Active and Inactive ({labels}); status contradictory")
    return {
        "orphacode": _field(r, "ORPHAcode", path), "name": _field(r, "Preferred term", path),
        "group": _field(r, "Disorder Group", path),        # this endpoint alone spells it with a space
        "type": _field(r, "Typology", path),
        "active": "Inactive" not in labels, "flags": [x for x in labels if x],
        "xrefs": [{"source": _field(x, "Source", path), "id": _field(x, "Reference", path),
                   "relation": (_field(x, "DisorderMappingRelation", path) or "").split(" ")[0],
                   "status": _field(x, "DisorderMappingValidationStatus", path)}
                  for x in _records(r, "ExternalReference", path, allow_empty=True)],
    }


def _active(code):
    """Every code-level lookup starts here, so data for a retired code is never returned as current."""
    d = disorder(code)
    if not d["active"]:
        raise ValueError(f"ORPHA:{code} is inactive ({', '.join(d['flags'])}); the API no longer carries "
                         "the replacement code, so resolve it from product 1")


def _assoc(a, path):
    g = _field(a, "Gene", path)
    refs = _records(g, "ExternalReference", path, allow_empty=True)     # empty on 2 of 8,577
    ids = {_field(x, "Source", path): _field(x, "Reference", path) for x in refs}
    return {"symbol": _field(g, "Symbol", path), "hgnc": ids.get("HGNC"), "ensembl": ids.get("Ensembl"),
            "type": _field(a, "DisorderGeneAssociationType", path),
            "status": _field(a, "DisorderGeneAssociationStatus", path),
            "source": _field(a, "SourceOfValidation", path)}   # null throughout this release; product 6 has it


def genes(code):
    """Gene associations recorded on this active ORPHAcode. [] means Orphanet records none *on this
    code*, confirmed against the index of codes that have genes — associations hang on the entity that
    carries them, so a parent can be empty while its subtype is not (ORPHA:558 against ORPHA:284963)."""
    code = int(code)
    _active(code)
    path = f"/rd-associated-genes/orphacodes/{code}"
    try:
        r = _one(get(path), code, path)
    except NotFound:
        return _absent("genes", code, path)
    return [_assoc(a, path) for a in _records(r, "DisorderGeneAssociation", path)]


def diseases_for_gene(symbol):
    """Every ORPHAcode associated with this gene symbol. The endpoint matches the symbol exactly and
    upper case, so it is upper-cased here — but validated BEFORE folding, because 'ſERPINA1'.upper()
    is 'SERPINA1' and an ASCII check after folding would pass a symbol Orphanet never issued.
    NotFound is deliberately not caught: Orphadata's 404 means it indexes no gene under this symbol,
    which covers a gene with no rare-disease association *and* a previous or alias symbol it files
    elsewhere (MLL 404s, KMT2A answers). Neither is 'this gene causes no disorders'."""
    raw = str(symbol).strip()
    if not SYMBOL.match(raw):
        raise ValueError(f"{symbol!r} is not a gene symbol; the request is refused rather than sent, so a "
                         "404 from a stray path can never be read as 'Orphanet records nothing'")
    wanted = raw.upper()
    path = f"/rd-associated-genes/genes/symbols/{wanted}"
    out = []
    for r in get(path):
        for a in _records(r, "DisorderGeneAssociation", path):
            # read the symbol rather than .get() it: a missing one would silently drop the row, and a
            # short list reported as success is the same failure as an empty one
            if _field(_field(a, "Gene", path), "Symbol", path).upper() == wanted:
                out.append({"orphacode": _field(r, "ORPHAcode", path), "name": _field(r, "Preferred term", path),
                            "active": disorder(_field(r, "ORPHAcode", path))["active"], **_assoc(a, path)})
    if not out:      # a well-formed answer for this symbol must contain it at least once
        raise RequestFailed(f"{path}: answered, but no association names {wanted}")
    return out


def prevalence(code):
    """Epidemiology records for one active ORPHAcode; [] only when the index agrees none are recorded.
    `value` is Orphanet's mean estimate, per 100,000 (V3 guide, p. 30). Case(s) and Family(ies) records
    come back with no number at all — those counts are only in product 9 — so value=None on such a row
    is a gap in the API, never a count of zero. `country` is a country or None: the API drops the
    continent, so Orphanet's own Europe-wide and Worldwide rows arrive unlabelled."""
    code = int(code)
    _active(code)
    path = f"/rd-epidemiology/orphacodes/{code}"
    try:
        r = _one(get(path), code, path)
    except NotFound:
        return _absent("epidemiology", code, path)
    out = []
    for p in _records(r, "Prevalence", path):
        raw = _field(p, "ValMoy", path)            # a string, or null
        if raw in (None, ""):
            value = None
        else:
            try:
                value = float(raw)
            except (TypeError, ValueError):
                raise RequestFailed(f"{path}: ValMoy {raw!r} is not a number") from None
            if not math.isfinite(value):           # float('NaN') and float('inf') both parse
                raise RequestFailed(f"{path}: ValMoy {raw!r} is not a finite number")
        out.append({"type": _field(p, "PrevalenceType", path),
                    "class": _field(p, "PrevalenceClass", path),
                    "value": value, "unit": None if value is None else "per 100,000",
                    "country": _field(p, "PrevalenceGeographic", path) or None,
                    "source": _field(p, "Source", path) or None})
    return out
PYEOF
cat > checks.py <<'PYEOF'
import orpha as o

def fail(msg):
    raise SystemExit("FAIL: " + msg)

# Invariants: a failure here means the skill (or its parser) is wrong.
cf = o.disorder(586)
if cf["orphacode"] != 586 or cf["name"] != "Cystic fibrosis" or not cf["active"] or cf["group"] != "Disorder":
    fail(f"ORPHA:586 should be the active Disorder Cystic fibrosis, got {cf['orphacode']} {cf['name']!r} "
         f"{cf['group']!r} active={cf['active']}")
# Exact identifiers, not well-formed-looking ones: a wrong id that still parses is the failure to catch.
for source, ident in (("OMIM", "219700"), ("MONDO", "0009061"), ("ICD-11", "CA25")):
    hit = [x for x in cf["xrefs"] if x["source"] == source and x["id"] == ident]
    if not hit or hit[0]["relation"] != "E":
        fail(f"ORPHA:586 should map exactly (E) to {source} {ident}, got "
             f"{[(x['source'], x['id'], x['relation']) for x in cf['xrefs'] if x['source'] == source]}")

assoc = o.genes(586)
cftr = [g for g in assoc if g["symbol"] == "CFTR"]
if not cftr or not cftr[0]["type"].startswith("Disease-causing germline mutation") or cftr[0]["hgnc"] != "1884":
    fail(f"CFTR should be a disease-causing gene for ORPHA:586 with HGNC 1884, got {cftr}")

# The trap: the symbol endpoint matches a symbol exactly and upper case. The lookup is handed a
# LOWER-case symbol on purpose — if the helper ever lower-cases it again, Orphadata answers 404,
# this call raises, and the test fails instead of quietly reporting no diseases.
hits = o.diseases_for_gene("cftr")
if 586 not in {h["orphacode"] for h in hits} or any(h["symbol"] != "CFTR" for h in hits):
    fail(f"diseases_for_gene('cftr') should include 586 and only CFTR rows, got {hits}")
if len(hits) != len({h["orphacode"] for h in hits}):
    fail(f"diseases_for_gene('cftr') returned the same ORPHAcode twice: {[h['orphacode'] for h in hits]}")
if not all(isinstance(h["active"], bool) for h in hits) or not [h for h in hits if h["orphacode"] == 586][0]["active"]:
    fail("diseases_for_gene rows must carry each disease's status, and ORPHA:586 is active")
try:
    o.get("/rd-associated-genes/genes/symbols/CFTR")
except o.NotFound:
    fail("upper-case CFTR returned Orphadata's not-found: the symbol rule has changed again")

# A not-found from the symbol endpoint must never arrive as an empty list of diseases. Both arms are
# asserted: a symbol Orphanet does index, and two it does not.
try:
    o.get("/rd-associated-genes/genes/symbols/KMT2A")
except o.NotFound:
    fail("KMT2A stopped answering; the previous-symbol contrast below would be vacuous")
for unknown in ("ZZZZZZ", "MLL"):     # never a symbol; a previous symbol Orphanet files as KMT2A
    try:
        o.diseases_for_gene(unknown)
        fail(f"{unknown} should raise NotFound, not return rows")
    except o.NotFound:
        pass
# A string that is not a symbol is refused before any request, and the check runs on the raw input:
# 'ſERPINA1'.upper() is 'SERPINA1', so an ASCII check after folding would send a symbol never issued.
for bad in ("../orphacodes/586", "ſERPINA1", "CFTR CFTR", ""):
    try:
        o.diseases_for_gene(bad)
        fail(f"{bad!r} should be refused, not sent")
    except ValueError as e:
        if "not a gene symbol" not in str(e):
            fail(f"{bad!r} was refused for another reason: {e}")

# Empty is an answer for some fields and not others, and tightening that distinction the wrong way
# breaks live codes instead of catching bad ones. Both populations are pinned here: ORPHA:719914 is
# one of 1,563 codes whose ExternalReference is [], and ORPHA:79282 carries a gene (PRDX1) whose own
# ExternalReference is [].
bare = o.disorder(719914)
if bare["xrefs"] != [] or not bare["active"] or bare["group"] != "Subtype of disorder":
    fail(f"ORPHA:719914 should resolve as an active Subtype of disorder with no cross-references, "
         f"got group={bare['group']!r} active={bare['active']} xrefs={len(bare['xrefs'])}")
prdx1 = [g for g in o.genes(79282) if g["symbol"] == "PRDX1"]
if not prdx1 or prdx1[0]["hgnc"] is not None:
    fail(f"ORPHA:79282 should carry PRDX1 with no HGNC id of its own, got {prdx1}")

prev = o.prevalence(586)
types = {"Point prevalence", "Prevalence at birth", "Annual incidence", "Lifetime Prevalence",
         "Case(s)", "Family(ies)"}
if not prev or any(p["type"] not in types for p in prev):
    fail(f"unexpected prevalence types for ORPHA:586: {sorted({str(p['type']) for p in prev})}")
if any(not p["class"] for p in prev):
    fail("an ORPHA:586 prevalence record is missing its class (3,646 records registry-wide have none)")
if any((p["value"] is None) != (p["unit"] is None) for p in prev):
    fail("value and unit are set together, so a record with no estimate is never given a unit")

# The index is what makes an empty answer an answer. Assert it says what the helper relies on.
for kind, code, expected in (("genes", 586, True), ("epidemiology", 586, True),
                             ("genes", 558, False), ("epidemiology", 558, True),
                             ("genes", 284963, True), ("epidemiology", 284963, False)):
    if o._indexed(kind, code) is not expected:
        fail(f"{kind} index should {'list' if expected else 'not list'} ORPHA:{code}")
# and that the association really sits on the subtype, by symbol, not by count
sub = o.genes(284963)
if [g["symbol"] for g in sub] != ["FBN1"]:
    fail(f"ORPHA:284963 Marfan syndrome type 1 should carry exactly FBN1, got {[g['symbol'] for g in sub]}")
if o.genes(558) != []:
    fail(f"ORPHA:558 Marfan syndrome should carry no gene association, got {o.genes(558)}")

# Confirmed active, nothing recorded: the one case where [] is the answer.
if o.prevalence(284963) != []:
    fail("ORPHA:284963 (Marfan syndrome type 1) has epidemiology now; pick another active code without it")

old = o.disorder(166068)
if old["orphacode"] != 166068 or old["active"] or "Inactive" not in old["flags"] or "Active" in old["flags"]:
    fail(f"ORPHA:166068 should be inactive and not also flagged Active, got {old['flags']}")
for lookup in (o.genes, o.prevalence):
    try:
        lookup(166068)
        fail(f"{lookup.__name__}() on an inactive code returned an answer instead of raising")
    except ValueError:
        pass

# Failure modes stay distinct: never issued -> NotFound; a malformed path -> RequestFailed with
# exactly the bare-404 reason (a 503 or timeout here would be a different failure, and fails the test).
try:
    o.disorder(99999999)
    fail("ORPHA:99999999 should not exist")
except o.NotFound:
    pass
try:
    o.get("/rd-cross-referencing/orphacodes/not-a-code")
    fail("a malformed path should fail, not answer")
except o.RequestFailed as e:
    if "HTTP 404 without Orphadata's not-found body" not in str(e):
        fail(f"malformed path failed for another reason: {e}")

# Observed values: dated, drift to investigate rather than a bug.
try:
    o.get("/rd-associated-genes/genes/symbols/cftr")
    print("observed: lower-case cftr answers again (it was NotFound on 2026-12-19)")
except o.NotFound:
    print("observed: lower-case cftr -> NotFound while CFTR and KMT2A answer, as on 2026-12-19")
print(f"observed: {sum(1 for g in assoc if g['source'] is None)} of {len(assoc)} of ORPHA:586's gene "
      "associations carry no validating PMID (19 of 19 on 2026-12-19; product 6 carries one for each)")
print(f"observed: ORPHA:586 has {len(assoc)} gene associations and {len(prev)} epidemiology records "
      "(19 and 62 on 2026-12-19, Orphadata release 2026-12-14)")
print(f"observed: the gene index lists {len(o._INDEX_CACHE['genes'])} ORPHAcodes and the epidemiology "
      f"index {len(o._INDEX_CACHE['epidemiology'])} (4,272 and 6,828 on 2026-12-19)")
print("all checks passed")
PYEOF
python3 -I -B -c "import sys; sys.path.insert(0, '.'); exec(open('checks.py').read())"
```

```text
observed: lower-case cftr -> NotFound while CFTR and KMT2A answer, as on 2026-12-19
observed: 19 of 19 of ORPHA:586's gene associations carry no validating PMID (19 of 19 on 2026-12-19; product 6 carries one for each)
observed: ORPHA:586 has 19 gene associations and 62 epidemiology records (19 and 62 on 2026-12-19, Orphadata release 2026-12-14)
observed: the gene index lists 4272 ORPHAcodes and the epidemiology index 6828 (4,272 and 6,828 on 2026-12-19)
all checks passed
```

**Invariants checked** — 23 assertions. The direct lookup returns ORPHA:586 itself, the active
`Disorder` Cystic fibrosis, mapped exactly (`E`) to OMIM 219700, MONDO 0009061 and ICD-11 CA25 —
the identifiers by value, because an id of the right shape and the wrong value is what a weak
check waves through. CFTR (HGNC 1884) is a disease-causing gene for 586. The gene lookup is handed
a **lower-case** symbol and still finds 586, returns only CFTR rows with no ORPHAcode repeated,
and carries each disease's status, while the raw upper-case path still answers and KMT2A still
resolves. A symbol Orphanet does not index (`ZZZZZZ`, and the previous symbol `MLL`) raises
`NotFound` rather than returning an empty list; four strings that are not symbols — including
`../orphacodes/586` and `ſERPINA1`, whose upper-casing is `SERPINA1` — are refused before a
request goes out. Every one of ORPHA:586's epidemiology records has a known type and a class
(3,646 records registry-wide carry no class, so that half is pinned to this code, not
generalised), and value and unit are set together so a record with no estimate is never labelled.
The two indexes are asserted in both directions on three codes — 586 in both, 558 in epidemiology
only, 284963 in genes only — because they are what licenses an empty answer; ORPHA:284963 carries
exactly `FBN1` and ORPHA:558 exactly nothing. ORPHA:166068 is inactive, is *not* also flagged
`Active`, and asking for its genes or epidemiology raises. A never-issued code raises `NotFound`,
and a malformed path raises `RequestFailed` for exactly the bare-404 reason.

**Mutation coverage** — every guard in the helper was broken deliberately and watched to fire
(2026-12-19). Thirteen mutations against the API side, all caught: lower-casing the symbol again;
widening the symbol pattern to `.*`; catching `NotFound` and returning `[]`; reading the group
under the spelling the other endpoints use; labelling a unit on a record with no value; dropping
`Gene.Symbol` from one record of a six-record answer; setting `Gene` to null; dropping
`ExternalReference`; renaming `DisorderMappingValidationStatus`, `SourceOfValidation` and the
prevalence `Source`; `ValMoy` set to `"NaN"`; and injecting Orphadata's own not-found body on the
gene-by-code and epidemiology endpoints for a code the index lists. Four mutations of the *data*
rather than the code were also caught: replacing the subtype's `FBN1`, substituting a different
seven-digit MONDO id, flagging ORPHA:166068 both `Active` and `Inactive`, and making KMT2A stop
answering.

One clarification, because an earlier draft of this page described this loosely. Take the
Active/Inactive guard out and three different breakages land in three different places: rename the
flag field and `_records` stops on the missing field; rename the field *and* loosen the read to
`.get()`, and every code reads as active until the ORPHA:166068 assertion catches it; rename the
label **value** and the record is misclassified with no field missing at all — that last one is
what the guard itself is for. All three fail the suite; only the third reaches the guard.

The file block's six guards were mutation-tested the same way, each against a copy of the real
product files: a pre-December (`JDBOR`) product 6 in cache is discarded and re-downloaded rather
than parsed; a December-layout product 6 stamped with June's date stops the run naming both
dates; a blanked gene symbol, a blanked prevalence type and a renamed `TargetDisorder` each stop
the run naming the ORPHAcode; a non-numeric replacement code is refused; and with `Active`
renamed it stops at `ORPHA:58: Active is '', not true or false`, where the lenient reading
relabels all 11,700 codes. Unmutated files run clean, which is the control that keeps those six
from being guards that always fire.

## Sources

- Orphadata Science: https://www.orphadata.com/ — API https://api.orphadata.com (OpenAPI
  `/openapi.json`), product files https://www.orphadata.com/data/xml/
- Orphadata Science Product Description, **V3, December 2026** — the current guide, matching
  this release: https://sciences.orphadata.com/docs/OrphadataFreeAccessProductsDescription.pdf
  (epidemiology pp. 29-32). It is the source for `AverageValue` being per 100,000 and for a
  record carrying either a `Country` or a `PrevalenceContinent`. Note the host: the guide and the
  download catalogue are on `sciences.orphadata.com`, while the product files themselves are
  served from `www.orphadata.com/data/xml/`
- Legal notice (licence terms): https://www.orphadata.com/legal-notice/
- The Orphanet nomenclature and classification of rare diseases. JMIR Med Inform 2026.
  doi:10.2196/84553 (PMID 42417450)
- Nguengang Wakap S, et al. Estimating cumulative point prevalence of rare diseases: analysis of
  the Orphanet database. Eur J Hum Genet 2020;28:165–173. doi:10.1038/s41431-019-0508-0
  (PMID 31527858)
