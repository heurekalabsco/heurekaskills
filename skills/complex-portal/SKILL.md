---
name: complex-portal
description: Find curated macromolecular complexes in Complex Portal (CC0) — which complexes contain a protein, which subunits they hold and in how many copies, and what disease the assembly is tied to. Keeps ML-predicted complexes apart from curated ones, matches mature-chain accessions, and never reads an HTTP error as an empty result.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-interaction, ppi, uniprot]
covers: [complex portal, complexportal, macromolecular complex, protein complex, stable complex, assembly, subunit, stoichiometry, copy number, heterotetramer, heteropentamer, kinetochore, ndc80, haemoglobin, hemoglobin, nicotinic acetylcholine receptor, ribosome, proteasome, spliceosome, cpx accession, humap, predicted complex, machine learning prediction, complextab, psi-mi, uniprot accession, chebi, gene ontology cellular component, human, yeast]
papers: [PMID:39558156, PMID:34718729]
access: [open]
datasets: ["https://www.ebi.ac.uk/intact/complex-ws/complex/CPX-2158", "https://www.ebi.ac.uk/intact/complex-ws/find?proteinAcs=P17787", "https://www.ebi.ac.uk/intact/complex-ws/search/ndc80?first=0&number=25", "https://ftp.ebi.ac.uk/pub/databases/intact/complex/current/complextab/9606.tsv", "https://ftp.ebi.ac.uk/pub/databases/intact/complex/current/complextab/9606_predicted.tsv", "https://ftp.ebi.ac.uk/pub/databases/intact/complex/current/release-metadata.json"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: Complex Portal release 2026-11-20 (baseline 2026-10-17, exports generated 2026-11-23), read over the complex-ws web service and the ComplexTab FTP tree / Python 3.14 standard library only / macOS arm64, no key
  executed: 9
  unverified: 0
---

# Complex Portal — curated assemblies and their stoichiometry

Complex Portal is EMBL-EBI's reference catalogue of **stable macromolecular complexes**: which
molecules assemble into one machine, how many copies of each, what the assembly is called, and
which diseases it is annotated against. Each complex has a stable `CPX-` accession and is
curated as an *assembly*, not as a list of pairwise contacts.

That is what separates it from the interaction databases. IntAct (the `intact` skill) answers
*did these two molecules interact in an experiment*, one evidence row per publication; STRING
(the `string` skill) scores functional association; `signor` carries signed causal relations.
None of them tells you that adult haemoglobin is two α chains, two β chains and four haem
groups; Complex Portal does, and subunit copy number is the field it has that they do not.
Use `intact` for evidence about a pair, and this skill when the question is *what is the
machine, and what is in it*.

Two populations live in the same catalogue and must never be merged. Curated complexes are
assembled by a curator from experimental and literature evidence. **ML-predicted complexes** —
from hu.MAP for human and YeastMAP for yeast — are machine predictions, they carry no
stoichiometry at all, and they get retracted between releases. Every route below says which
you are holding.

**Nothing to obtain.** No key, no account, no registration, no click-through. The licence is
set out in the resource's own About page under *License and Privacy*, whose text is served as
Markdown from the project's documentation repository:

> The terms of the Creative Commons Public Domain (CC0) License, meaning you are free to use,
> reproduce and adapt our data, apply to all Complex Portal data, e.g. PSI-MI XML, MI-JSON and
> ComplexTab files, as well as data directly accessed via web pages/services.
>
> The terms of the Apache License, Version 2.0 apply to all software relating to the
> functionality of Complex Portal, derived websites and webservices, the Curator Tool, SQL and
> Graph Database data dumps, and Art and Branding Materials.

— [`about/license_privacy.md`](https://raw.githubusercontent.com/Complex-Portal/complex-portal-documentation/master/about/license_privacy.md),
read 2026-12-19 (1,295 bytes, HTTP 200, `text/plain`). So the data is **CC0** and the software
is **Apache-2.0**, and the grant names by name the two surfaces this page uses — the ComplexTab
files and the web services. The 2025 database paper states the same thing
([PMID 39558156](https://europepmc.org/article/MED/39558156), data-availability section:
"The Complex Portal is an open source (Apache 2.0), open data (CC0) project"). Attribution is
not required by CC0, but cite the paper anyway.

**The terms do not vary by record.** The grant above is unqualified and covers the predicted
complexes alongside the curated ones. What varies per record is the *evidence*, not the
licence, and the section on telling them apart is below. (hu.MAP's own site publishes no
separate licence statement that this page could find; nothing on the Complex Portal side
carves its records out of the CC0 grant.)

Two base URLs, and the first one is the trap:

```
https://www.ebi.ac.uk/intact/complex-ws          # the web service lives under the IntAct path
https://ftp.ebi.ac.uk/pub/databases/intact/complex/current
```

There is no `complexportal-ws`. Everything below uses the Python standard library.

## Never scrape the website

`https://www.ebi.ac.uk/complexportal/about` and every path under it answer **HTTP 200 with an
83,866-byte HTML shell that contains none of the content** — it is an Angular single-page app
that assembles each page in the browser. A text extractor pointed at it returns nothing, and a
status-only probe passes forever. The licence quoted above had to be read out of the
documentation repository the app fetches at runtime, not off the rendered page.

Use `complex-ws` or the FTP tree. Both return real bodies with honest content types.

## Read it so an error cannot look like an absence

This is the first thing to get right. A protein being in no complex and a request having
failed look identical unless the reader refuses to confuse them, and Complex Portal offers
several ways to confuse them: a 404 body is HTML, the service root answers 200 with an HTML
help page, `ftp.ebi.ac.uk` truncates long reads, and a query for a nonexistent protein answers
200 with zero rows.

```python
import csv, http.client, io, json, re, time, urllib.error, urllib.parse, urllib.request

WS = "https://www.ebi.ac.uk/intact/complex-ws"
FTP = "https://ftp.ebi.ac.uk/pub/databases/intact/complex/current"

def fetch(url, want, timeout=300, attempts=5):
    """Return the whole body, or raise. A short read is retried, never returned."""
    for i in range(attempts):
        try:
            with urllib.request.urlopen(url, timeout=timeout) as r:
                ctype, declared = r.headers.get("Content-Type", ""), r.headers.get("Content-Length")
                body = r.read()
            if declared is not None and len(body) != int(declared):
                raise http.client.IncompleteRead(body, int(declared) - len(body))
            break
        except urllib.error.HTTPError:
            raise                            # 404/429/500/503 are never an empty result
        except (urllib.error.URLError, http.client.HTTPException,
                ConnectionError, TimeoutError) as e:
            if i == attempts - 1:
                raise RuntimeError(f"{url}: {type(e).__name__} after {attempts} attempts") from e
            time.sleep(2 * (i + 1))
    if want not in ctype.lower():
        raise RuntimeError(f"{url}: expected {want}, got {ctype!r} ({len(body)} bytes)")
    if not body.strip():
        raise RuntimeError(f"{url}: empty body")
    return body

def get_json(url):
    body = fetch(url, "json")
    try:
        doc = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as e:
        raise RuntimeError(f"{url}: {len(body)} bytes that are not JSON — {e}") from e
    if doc is None:
        raise RuntimeError(f"{url}: body decoded to null")
    return doc

def complex_record(cpx):
    """One complex by CPX accession. Case-sensitive, and the record must be the one asked for."""
    doc = get_json(f"{WS}/complex/{urllib.parse.quote(cpx)}")
    if not isinstance(doc, dict):
        raise RuntimeError(f"{cpx}: server returned a {type(doc).__name__}, not a record")
    if doc.get("complexAc") != cpx:
        raise RuntimeError(f"{cpx}: server returned {doc.get('complexAc')!r}")
    return doc

print(complex_record("CPX-2158")["name"])
for bad, why in [("cpx-2158", "wrong case"), ("CPX-99999999", "no such complex"),
                 ("EBI-9008420", "the internal ac, not the CPX accession")]:
    try:
        complex_record(bad)
        print(f"  {bad:<14} {why:<40} returned a record")
    except urllib.error.HTTPError as e:
        print(f"  {bad:<14} {why:<40} HTTP {e.code}")
```

All three failed with `HTTP 404` on 2026-12-19, and the 404 body is 77 bytes of HTML — so a
reader that parses the body without checking the status gets a parse error, and one that
catches the parse error and returns an empty list has invented an absence.

Four properties of `fetch` and `complex_record` matter, and each was mutation-tested in the
block further down:

- **The content type is checked, not just the status.** A 200 carrying `text/html` is a
  failure, because the service root and every website path answer exactly that.
- **`Content-Length` is compared against what arrived.** `ftp.ebi.ac.uk` cut a read of
  `9606.tsv` at 4,271,724 of 5,362,905 bytes during this verification. Python's own
  `IncompleteRead` caught that one, but the explicit check is what makes a short read
  impossible to mistake for a short file. Note its limit: `complex-ws` answers larger pages
  with a chunked transfer and **no** `Content-Length`, and one of those was cut too, at 359,785
  bytes mid-page. For those the retry below is the first guard and `json.loads` is the second —
  a truncated JSON body raises rather than parsing short.
- **Transport failures retry; HTTP status failures do not.** `http.client.HTTPException` is in
  the retry set precisely because of that chunked truncation; `HTTPError` is re-raised at once,
  because a 429 or a 503 is an answer about the request and hammering it five times is the wrong
  response to both.
- **The returned record is checked against what was asked for.** The service has no reason to
  answer with a different complex, and when it does, nothing else in the pipeline will notice.

Every participant object the web service returns spells the key **`stochiometry`**, without the
`i` in `stoi`. So `p.get("stoichiometry")` — the correct spelling — returns `None` for every
participant of every complex, which is indistinguishable from a complex whose stoichiometry was
never curated, and roughly a quarter of curated human complexes genuinely have none. Read the
key the service sends, and let a missing key raise rather than resolve to `None`:

```python
def stoichiometry(p):
    """(min, max) copies, or None when it was never curated. Note the key's spelling."""
    if "stochiometry" not in p:
        raise KeyError("participant carries no 'stochiometry' key — the spelling may have been fixed")
    raw = p["stochiometry"]
    if raw is None:
        return None
    return int(raw.split("minValue:")[1].split(",")[0]), int(raw.split("maxValue:")[1])

hba = complex_record("CPX-2158")
print(hba["name"], "|", hba["systematicName"], "|", hba["species"],
      "| predicted:", hba["predictedComplex"])
for p in hba["participants"]:
    print(f"  {p['identifier']:<12} {p['name']:<8} {p['interactorType']:<14}"
          f" {stoichiometry(p)}  bioRole={p['bioRole']}")
print("assembly:", hba["complexAssemblies"])
print("evidence:", hba["evidenceType"])
print("diseases:", len(hba["diseases"]), "| first:", hba["diseases"][0][:60])
```

On release 2026-11-20 that printed haemoglobin HbA as `2xHBA1:2xHBB`, a `Heterotetramer`, with
`P69905` ×2, `P68871` ×2 and `CHEBI:30413` (haem) ×4, evidence `ECO:0000353` (physical
interaction evidence, `confidenceScore` 5), and five disease annotations beginning with Heinz
body anaemia.

**`systematicName` is not a substitute for the participant list.** It reads `2xHBA1:2xHBB` and
omits the four haem groups entirely — it carries protein subunits only. Where a complex has no
curated stoichiometry at all, it carries no multipliers either, and that is silent: `CPX-900`
(SAGA, KAT2A variant) has a 20-gene systematic name and 21 participants with `stochiometry`
null on every one of them.

Disease annotation comes back as `diseases`, a list of free-text strings with the ontology term
in brackets — `"Sickle cell anemia [MONDO:0011382]: a chronic hemolytic …"`. Parse
the identifier out of the brackets rather than matching the prose. In the human curated table
723 of 2,533 rows carry a disease annotation (column 14) and none of the predicted rows do.
`crossReferences` carries the rest: `CPX-2158` has 29 of them — 8 Gene Ontology terms (the
`gene-ontology` skill), 5 EFO entries carrying MONDO disease identifiers, 4 Reactome pathways
(`reactome`), 3 PubMed references, 3 wwPDB structures, and one each from IntAct, ChEMBL, SIGNOR
(`signor`), QSproteome, the Evidence Ontology and Complex Portal itself. **Its
`database` values are the PSI-MI display names, not the prefixes you would guess** — the GO
entries are filed under `"gene ontology"`, so `[x for x in xrefs if x["database"] == "go"]`
returns an empty list for a complex with eight GO terms. Collect the distinct values you
actually get before filtering on any of them.

## Which complexes hold my protein? Three routes, three answers

This is the question the resource exists for, and the three ways to ask it do not return the
same set. Measured on release 2026-11-20, for `P04637` (TP53):

| route | result | what it actually asks |
|---|---|---|
| `GET find?proteinAcs=P04637` | 3 complexes | complexes whose **curated** composition contains this UniProt accession |
| `GET search/P04637` | 20 complexes, **11** of which list it as a participant | a Solr free-text query over the whole indexed document |
| `9606.tsv` + `9606_predicted.tsv` | 3 curated + 8 predicted | the per-species composition tables, one record short of the release (see *Get the files*) |

All nine extra `search` hits mention TP53 in their **Description** field and nowhere else —
SAGA in two variants, NuA4, TFIID and five ubiquitin ligases — so none of them has TP53 in its
composition. Using
`search` to answer "which complexes contain X" over-reports by 45% on this accession. The eight
`find` misses are the ML-predicted complexes, which `find` does not search at all: every one of
the 3 matches for TP53 and all 8 for CHRNB2 came back with `predictedComplex: false`.

`find` is the right route for the live question, and it has two shapes of trap.

```python
def find(*accessions):
    """Curated complexes containing all of these UniProt accessions. Bare accessions only."""
    qs = urllib.parse.urlencode({"proteinAcs": ",".join(accessions)})
    doc = get_json(f"{WS}/find?{qs}")
    for key in ("proteins", "exactMatches", "partialMatches"):
        if key not in doc:
            raise RuntimeError(f"find: response has no {key!r}")
    if doc["proteins"] != list(accessions):
        raise RuntimeError(f"find: asked for {accessions}, server echoed {doc['proteins']}")
    # A complex "holds" the query set only when nothing from it is missing.
    whole = doc["exactMatches"] + [m for m in doc["partialMatches"]
                                   if not m["proteinMissingInComplex"]]
    return doc, whole

doc, whole = find("Q15554", "P54274", "Q96AP0", "Q9BSI4")      # shelterin subunits
print("exactMatches:", len(doc["exactMatches"]),
      "| partialMatches:", len(doc["partialMatches"]),
      "| complexes holding all four:", len(whole))
for m in doc["partialMatches"]:
    print(f"  {m['complexAc']:<10} {m['matchType']:<32} matched={len(m['matchingProteins'])}"
          f" missing={m['proteinMissingInComplex']} extra={m['extraProteinsInComplex']}")
```

**`exactMatches` is almost always empty, and reading it alone says "no complexes".** It means
*the complex is exactly this set of proteins and nothing else*, so it is empty for every query
that does not enumerate a whole complex. For the four shelterin subunits above it was empty
while `partialMatches` held two entries, only one of which contains all four.

**A `partialMatch` is not necessarily a complex containing your proteins.** The two match types
differ in a way the name hides: `PARTIAL_MATCH_SUBSET_OF_COMPLEX` means your set sits inside the
complex, while `PARTIAL_MATCH_OTHER` means only some of your proteins do. The shelterin query
returned `CPX-484` as a `PARTIAL_MATCH_OTHER` matching one of four accessions and missing three.
Filter on `proteinMissingInComplex` being empty, as `find` does above, rather than on the match
type string.

### The two routes want opposite spellings of the same identifier

`find` takes the **bare** UniProt accession. The ComplexTab files often do not carry it. The
human curated table holds 228 dash-suffixed participant identifiers — 161 mature-chain
accessions of the form `P17787-PRO_0000000379` and 67 isoform accessions of the form
`O60583-2` — and they sit behind 152 parent accessions of which **117 never appear bare
anywhere in the file**. For those 117 human proteins, an exact match on the bare accession over
ComplexTab finds nothing at all. Each route returns zero for the other's spelling, with a 200
and no complaint: `find?proteinAcs=O60583` returns two complexes and
`find?proteinAcs=O60583-2` returns none.

CHRNB2, the nicotinic acetylcholine receptor β2 subunit, is the clean case: it sits in 8 curated
human complexes, **none of which names `P17787`**.

```python
COLUMNS = ["#Complex ac", "Recommended name", "Aliases for complex", "Taxonomy identifier",
           "Identifiers (and stoichiometry) of molecules in complex", "Evidence Code",
           "Experimental evidence", "Go Annotations", "Cross references", "Description",
           "Complex properties", "Complex assembly", "Ligand", "Disease", "Agonist",
           "Antagonist", "Comment", "Source", "Expanded participant list"]

def complextab(taxid, predicted=False):
    """One ComplexTab file as dicts. A changed schema raises; it never returns fewer rows."""
    name = f"{taxid}_predicted.tsv" if predicted else f"{taxid}.tsv"
    body = fetch(f"{FTP}/complextab/{name}", "tab-separated")
    rows = list(csv.reader(io.StringIO(body.decode("utf-8")), delimiter="\t"))
    if rows[0] != COLUMNS:
        raise RuntimeError(f"{name}: header is {rows[0]}")
    bad = [r[0] for r in rows[1:] if len(r) != len(COLUMNS)]
    if bad:
        raise RuntimeError(f"{name}: {len(bad)} rows of the wrong width, first {bad[0]}")
    out = [dict(zip(COLUMNS, r)) for r in rows[1:]]
    if not out:
        raise RuntimeError(f"{name}: header only, no complexes")
    return out

PART = re.compile(r"([^|()]+)\((\d+)\)")

def parts(row, column=COLUMNS[4]):
    """[(id, copies)]. copies == 0 means the stoichiometry was not curated, not zero copies."""
    field = row[column]
    if field == "-":
        raise RuntimeError(f"{row['#Complex ac']}: {column} is '-', which the format forbids")
    pairs = PART.findall(field)
    if len(pairs) != field.count("|") + 1:
        raise RuntimeError(f"{row['#Complex ac']}: cannot parse {field!r}")
    return [(i, int(n)) for i, n in pairs]

def holds(row, accession):
    """True when the complex lists this accession, or one of its chains or isoforms."""
    return any(i == accession or i.startswith(accession + "-") for i, _ in parts(row))

curated = complextab(9606)
ACC = "P17787"                                    # CHRNB2

exact = [r for r in curated if any(i == ACC for i, _ in parts(r))]
chains = [r for r in curated if holds(r, ACC)]
print(f"{ACC}: exact accession match -> {len(exact)}; chain-aware match -> {len(chains)}")
for r in chains:
    print(f"  {r['#Complex ac']:<10} {r['Complex assembly']:<16} {r['Recommended name']}")
    print("      ", ", ".join(f"{i} x{n}" if n else f"{i} (uncurated)" for i, n in parts(r)))
```

That printed `0` for the exact match and `8` for the chain-aware one. Two of the eight are the
same two subunits in different ratios — `CPX-168` is 3×α4 with 2×β2 and `CPX-2180` is 2×α4 with
3×β2, the high- and low-sensitivity stoichiometries of the α4β2 receptor. Code that matched only
bare accessions would report that CHRNB2 is in no curated complex. That is wrong, and it is
wrong in the way that is hardest to notice, because it looks like a negative result.

Match with `holds`, which accepts `ACC` and `ACC-…` and nothing else. Do not test `accession in
field`: `P0463` is a substring of `P04637`, so a bare `in` over the raw column returns the wrong
complexes rather than none.

### Stoichiometry in the tables

Column 5 encodes it as `accession(copies)`, and the README states the convention plainly:
"When the stoichiometry of a molecule is unknown, it is represented by (0)." **`(0)` is not
zero copies.** Summing the column over a complex with uncurated stoichiometry gives 0 subunits,
which is wrong rather than empty.

Measured on release 2026-11-20: 593 of the 2,533 curated human complexes (23%) carry `(0)` for
every participant, and **all 15,282 predicted human complexes do**. Decide what an uncurated
stoichiometry means for your analysis before you aggregate, and report the count.

Column 19, *Expanded participant list*, is the one to reach for when a complex contains another
complex — 94 curated human rows name a `CPX-` participant, and column 19 resolves those to
their proteins. It is **not** a superset of column 5: the README says it "lists only UniProt
ac's and stoichiometry from column 5, where UniProt ac's are expanded for participants that are
complexes", so it drops ChEBI small molecules and RNAcentral RNAs. For `CPX-2158` column 19 is
`P68871(2)|P69905(2)` with no haem, and for `CPX-37` (calprotectin) it drops three ChEBI ions.
Across the human curated table 383 rows differ between the two columns — 94 of them name a
`CPX-` participant and the other 289 differ only because a non-protein was dropped. Read
column 5 for composition, column 19 for protein-level membership, and never treat one as the
other.

## Curated and ML-predicted must stay apart

A curated complex has a person's reading of the literature behind it and a predicted one has a
model's output; reporting them together states more than the evidence supports. There are three
machine-readable ways to tell, and they agreed exactly on release 2026-11-20:

| surface | curated | predicted |
|---|---|---|
| file name | `9606.tsv` | `9606_predicted.tsv` |
| column 6, headed `Evidence Code` in the file and *Confidence* in the README | `ECO:0000353`, `ECO:0005543`, `ECO:0005544`, `ECO:0005546`, `ECO:0005547`, `ECO:0005610` | `ECO:0008004` (machine learning), `ECO:0007653` |
| web service | `predictedComplex: false`, `evidenceType.confidenceScore` 3–5 | `predictedComplex: true`, `confidenceScore` 1–2 |

```python
predicted = complextab(9606, predicted=True)
ML = {"ECO:0008004", "ECO:0007653"}
eco = lambda r: r["Evidence Code"].split("(")[0]

print(f"human: {len(curated)} curated, {len(predicted)} predicted")
print("curated rows with a machine-learning evidence code  :",
      sum(1 for r in curated if eco(r) in ML))
print("predicted rows without one                          :",
      sum(1 for r in predicted if eco(r) not in ML))
print("accessions in both files                            :",
      len({r['#Complex ac'] for r in curated} & {r['#Complex ac'] for r in predicted}))
print("predicted rows with no recommended name             :",
      sum(1 for r in predicted if r["Recommended name"] == "-"))
print("predicted rows with no description                  :",
      sum(1 for r in predicted if r["Description"] == "-"))
```

That printed 2,533 and 15,282, zero cross-contamination either way, zero shared accessions,
and 15,215 predicted rows with no name and 15,282 with no description. The ComplexTab README
says columns 2 and 10 "should never be empty ('-')" — the curated files honour that on every
row and the predicted files honour it on none, so **a pipeline that requires a name silently
drops the entire predicted set**. The source database in column 18 is
`psi-mi:"MI:2424"(HuMap)` for 14,965 predicted human rows and `psi-mi:"MI:2430"(MuSIC)` for
317; the 2,533 curated human rows are IntAct (1,605), UniProt (760), ceitec (154), bhf-ucl (8),
NTNU (2), PDBe (2) and matrixdb (2). Across all 28 curated species files the evidence codes are
`ECO:0005547` (2,233), `ECO:0000353` (2,116), `ECO:0005544` (466), `ECO:0005546` (418),
`ECO:0005610` (105) and `ECO:0005543` (29) — so "curated" itself spans direct physical evidence
and inference from background knowledge, and `evidenceType.confidenceScore` is the quick way to
rank them.

**Predictions are retracted between releases.** The 2026-11-20 release excluded 668 standalone
complexes from the yeast prediction set that the 2026-10-17 baseline had carried: 467 discarded
as incorrect and 201 held back as subsets of existing curated complexes, recorded in
`release-metadata.json` and `CORRECTION_NOTICE.txt` alongside the data. Pin a release
identifier for anything that has to be reproducible, and re-resolve a `CPX-` accession before
reusing it rather than assuming it still exists.

## Paging the search endpoint

`search` is a Solr query, so reach for it when the question is a name, a GO term or a facet
rather than an accession. Three behaviours will cost you rows.

```python
def search(query, first=0, number=500, **params):
    """One page. `number` above 500 makes the service repeat elements, so refuse it."""
    if number > 500:
        raise ValueError("keep number at 500 or less")
    qs = urllib.parse.urlencode({"first": first, "number": number, **params})
    doc = get_json(f"{WS}/search/{urllib.parse.quote(query)}?{qs}")
    for key in ("size", "totalNumberOfResults", "elements"):
        if key not in doc:
            raise RuntimeError(f"search/{query}: response has no {key!r}")
    return doc

def search_all(query, **params):
    """Every page, deduplicated. The total is only trustworthy from the first page."""
    head = search(query, first=0, number=500, **params)
    total = head["totalNumberOfResults"]
    by_ac = {e["complexAC"]: e for e in head["elements"]}
    first = 500
    while len(by_ac) < total:
        page = search(query, first=first, number=500, **params)
        if not page["elements"]:
            raise RuntimeError(f"search/{query}: ran out of rows at {len(by_ac)} of {total}")
        by_ac.update({e["complexAC"]: e for e in page["elements"]})
        first += 500
    if len(by_ac) != total:
        raise RuntimeError(f"search/{query}: {len(by_ac)} distinct against a total of {total}")
    return list(by_ac.values())

for n in (500, 501):
    d = search("ndc80", number=n) if n <= 500 else get_json(f"{WS}/search/ndc80?first=0&number={n}")
    acs = [e["complexAC"] for e in d["elements"]]
    print(f"number={n:<4} totalNumberOfResults={d['totalNumberOfResults']:<4}"
          f" size={d['size']:<4} distinct={len(set(acs))}")

past = search("ndc80", first=10_000, number=10)
print("a page past the end reports totalNumberOfResults =", past["totalNumberOfResults"],
      "with", len(past["elements"]), "elements")
print("paged and deduplicated:", len(search_all("ndc80")))
```

- **`number` above 500 makes the service repeat elements.** The threshold is sharp: `ndc80` at
  `number=500` returned `size: 23`, and at `number=501` it returned `size: 46` for the same 23
  distinct complexes, each one twice. At `number=3000` the 2,534 curated human complexes came
  back as 3,034 elements, 500 of them duplicated. `totalNumberOfResults` stayed correct
  throughout, so `size` and `len(elements)` are the counts to distrust. Page at 500 or less and
  key on `complexAc` regardless — a count taken off `elements` is not a count of complexes.
- **A page past the end reports `totalNumberOfResults: 0`.** `first=100&number=10` on a
  23-result query answers `{"size":0,"totalNumberOfResults":0,"elements":[]}` — so a pager that
  re-reads the total from the page it just fetched will conclude the result set is empty. Take
  the total from `first=0` and hold it, as `search_all` does.
- **`page` and `size` are not the parameter names and are silently ignored.** `search/ndc80`
  with `page=0&size=5` returned all 23 rows; the parameters are `first` (offset) and `number`
  (count). A request with no paging parameters at all returns the whole result set, which for
  the wildcard query `search/*` is all 21,162 complexes in one body — large enough that the
  transfer was cut mid-JSON during this verification.
- **An unmatched query is a 200 with zero rows.** `search/zzzzzznotaproteinname` answers
  `totalNumberOfResults: 0`, exactly as a real protein with no complexes would. A zero is only
  informative next to a positive control in the same run.
- **Large pages come back chunked, with no `Content-Length`, and they do get cut.** Page 1 of
  the curated human query returned 500 elements of a total of 2,534 — so a one-page read is a
  20% answer — and page 2 stopped at 359,785 bytes. A reader without the retry and the strict
  JSON parse gets `http.client.IncompleteRead` at best and a short answer at worst. This is the
  slowest and least reliable thing in the service; see *What this page could not verify* for how
  far it was pushed.

Five facets, passed as `facets=` and filtered with `filters=`, all exercised on release
2026-11-20: `species_f` (28 species, 17,816 human), `predicted_complex_f` (15,794 true, 5,368
false), `confidence_score_f` (1 to 5), `ptype_f` — participant type, where every one of the
21,162 complexes has a protein, 892 have a small molecule, 132 contain a stable complex and 45
a small nuclear RNA — and `pbiorole_f`, biological role, which is `unspecified role` on 20,822
of them. **Percent-encode the whole filter value, not just the space in it.**
`filters=species_f:("Homo sapiens")` written into the URL with the space as `%20` is a 400, and
so is `+`; the parentheses and quotes have to be encoded too. `urllib.parse.urlencode({"filters":
'species_f:("Homo sapiens")'})` and `urllib.parse.quote` both produce an accepted form, and
both returned 17,816 human complexes. `filters=predicted_complex_f:("false"),species_f:("Homo
sapiens")` narrowed that to 2,534, which is how the ComplexTab gap below was found.

## Prove the error paths fire

Everything above rests on the claim that a failure cannot come back looking like an empty
result. That claim is testable, and an assertion that has never been seen to fail is not
evidence. This block serves each fault from a local socket and checks both directions: every
fault must raise, and every benign change must not.

```python
import http.client, http.server, json, threading, urllib.error, urllib.parse, urllib.request

def fetch(url, want, timeout=20, attempts=1):
    for i in range(attempts):
        try:
            with urllib.request.urlopen(url, timeout=timeout) as r:
                ctype, declared = r.headers.get("Content-Type", ""), r.headers.get("Content-Length")
                body = r.read()
            if declared is not None and len(body) != int(declared):
                raise http.client.IncompleteRead(body, int(declared) - len(body))
            break
        except urllib.error.HTTPError:
            raise
        except (urllib.error.URLError, http.client.HTTPException, ConnectionError, TimeoutError) as e:
            if i == attempts - 1:
                raise RuntimeError(f"{url}: {type(e).__name__} after {attempts} attempts") from e
    if want not in ctype.lower():
        raise RuntimeError(f"{url}: expected {want}, got {ctype!r} ({len(body)} bytes)")
    if not body.strip():
        raise RuntimeError(f"{url}: empty body")
    return body

def get_json(url):
    body = fetch(url, "json")
    try:
        doc = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as e:
        raise RuntimeError(f"{url}: {len(body)} bytes that are not JSON — {e}") from e
    if doc is None:
        raise RuntimeError(f"{url}: body decoded to null")
    return doc

def complex_record(cpx, base):
    doc = get_json(f"{base}/complex/{urllib.parse.quote(cpx)}")
    if not isinstance(doc, dict):
        raise RuntimeError(f"{cpx}: server returned a {type(doc).__name__}, not a record")
    if doc.get("complexAc") != cpx:
        raise RuntimeError(f"{cpx}: server returned {doc.get('complexAc')!r}")
    return doc

def stoichiometry(p):
    if "stochiometry" not in p:
        raise KeyError("participant carries no 'stochiometry' key")
    raw = p["stochiometry"]
    return None if raw is None else (int(raw.split("minValue:")[1].split(",")[0]),
                                     int(raw.split("maxValue:")[1]))

GOOD = {"complexAc": "CPX-2158", "name": "Hemoglobin HbA complex",
        "participants": [{"identifier": "P69905", "stochiometry": "minValue: 2, maxValue: 2"}]}
J = "application/json;charset=UTF-8"
enc = lambda d: json.dumps(d).encode()

#                          status  content type              body                       overstate  must raise
CASES = {
    "404 not found":        (404, "text/html;charset=UTF-8", b"<html><title>404 Error</title></html>", 0, True),
    "429 rate limited":     (429, "text/plain", b"Too Many Requests", 0, True),
    "500 server error":     (500, "text/html", b"<html><title>Error: 500</title></html>", 0, True),
    "503 unavailable":      (503, "text/html", b"<html><title>503 Service Unavailable</title></html>", 0, True),
    "HTML served as 200":   (200, "text/html;charset=UTF-8", b"<html><title>Complex Portal</title></html>", 0, True),
    "empty body":           (200, J, b"", 0, True),
    "truncated JSON":       (200, J, enc(GOOD)[:40], 0, True),
    "short read":           (200, J, enc(GOOD), 500, True),
    "null body":            (200, J, b"null", 0, True),
    "empty list":           (200, J, b"[]", 0, True),
    "empty object":         (200, J, b"{}", 0, True),
    "a different complex":  (200, J, enc({**GOOD, "complexAc": "CPX-9999"}), 0, True),
    "stoichiometry respelt": (200, J, enc({**GOOD, "participants": [{"identifier": "P69905", "stoichiometry": "minValue: 2, maxValue: 2"}]}), 0, True),
    "unchanged":            (200, J, enc(GOOD), 0, False),
    "charset dropped":      (200, "application/json", enc(GOOD), 0, False),
    "a new field added":    (200, J, enc({**GOOD, "newFieldUpstreamAdded": 7}), 0, False),
    "stoichiometry null":   (200, J, enc({**GOOD, "participants": [{"identifier": "P69905", "stochiometry": None}]}), 0, False),
    "keys reordered":       (200, J, json.dumps(GOOD, sort_keys=True).encode(), 0, False),
}

state = {}

class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.0"
    def do_GET(self):
        code, ctype, body, overstate, _ = CASES[state["case"]]
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body) + overstate))
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *a):
        pass

srv = http.server.HTTPServer(("127.0.0.1", 0), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{srv.server_address[1]}"

wrong = []
for case, (*_, must_raise) in CASES.items():
    state["case"] = case
    try:
        doc = complex_record("CPX-2158", base)
        stoichiometry(doc["participants"][0])
        raised = None
    except Exception as e:
        raised = f"{type(e).__name__}: {str(e)[:56]}"
    if bool(raised) != must_raise:
        wrong.append(case)
    print(f"  {case:<23} {'must raise' if must_raise else 'must pass ':<11}"
          f" {'raised  ' if raised else 'returned'}  "
          f"{'ok' if bool(raised) == must_raise else 'DEFECT'}  {raised or ''}")
srv.shutdown()
assert not wrong, f"these did not behave as required: {wrong}"
print("OK: 13 faults raise, 5 benign changes do not")
```

The benign half matters as much as the fault half. A guard tight enough to reject a new field,
a dropped `charset`, a reordered body or a genuinely uncurated stoichiometry would be turned
off within a month of upstream's next release, and then none of the faults would be caught
either.

## Get the files

The whole catalogue is on the FTP tree over HTTPS, one directory per release plus a `current`
pointer:

```
https://ftp.ebi.ac.uk/pub/databases/intact/complex/current/
```

| path | release 2026-11-20 | contents |
|---|---|---|
| `complextab/` | 30 files, 15.5 MB | one tab-separated table per NCBI taxid, 19 columns |
| `complextab/README.html` | 69,784 bytes | the authoritative column definitions |
| `psi25/`, `psi30/` | one XML per complex, per species | PSI-MI XML 2.5 and 3.0, named by complex name not by accession |
| `released_complexes.txt` | 21,162 lines, 267 KB | every released complex's internal `EBI-` accession |
| `release-metadata.json` | 1,409 bytes | release identifier, counts, manifest hashes |
| `CORRECTION_NOTICE.txt` | 2.4 KB | what this release withdrew and why |
| `SHA256SUMS` | 42,303 lines, 4.6 MB | a checksum for every file in the tree |

`current/` moves. Dated directories are kept — 77 of them, back to `2014-03-28/` — so pin one
when a result has to be reproducible. Release 2026-11-20 is
`https://ftp.ebi.ac.uk/pub/databases/intact/complex/2026-11-20/`, and its baseline
`2026-10-17/` is still there with the records this release withdrew.

**Verify every download against `SHA256SUMS`.** `ftp.ebi.ac.uk` reset or truncated a read
repeatedly during this verification, and a truncated TSV parses cleanly into fewer complexes.
The checksum turns that into a failure:

```python
import hashlib, pathlib

OUT = pathlib.Path("complexportal/2026-11-20")
OUT.mkdir(parents=True, exist_ok=True)

sums = {}
for line in fetch(f"{FTP}/SHA256SUMS", "").decode("utf-8").splitlines():
    digest, _, path = line.partition("  ")
    sums[path] = digest
print("checksums published:", len(sums))

index = sorted(p for p in sums if p.startswith("complextab/") and p.endswith(".tsv"))
for path in index + ["release-metadata.json", "CORRECTION_NOTICE.txt", "released_complexes.txt"]:
    body = fetch(f"{FTP}/{path}", "")
    got = hashlib.sha256(body).hexdigest()
    if got != sums[path]:
        raise RuntimeError(f"{path}: sha256 {got} against published {sums[path]}")
    dest = OUT / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(body)

rows = sum(sum(1 for _ in open(OUT / p, encoding="utf-8")) - 1 for p in index)
pred = sum(sum(1 for _ in open(OUT / p, encoding="utf-8")) - 1 for p in index if "_predicted" in p)
print(f"wrote {len(index)} ComplexTab files to {OUT}, every checksum verified")
print(f"complexes on disk: {rows} ({rows - pred} curated, {pred} predicted)")
```

That wrote 30 tables holding 21,161 complexes — 5,367 curated and 15,794 predicted — and every
one of the 33 checksums matched. `fetch` is called with an empty `want` here because
`SHA256SUMS` and `CORRECTION_NOTICE.txt` are not reliably served with a content type; the
checksum is the stronger guard, and it is the one that has to hold. Reuse the `fetch` defined
in *Read it so an error cannot look like an absence* above.

**The ComplexTab tree is one complex short of the release.** 21,161 rows against the 21,162 that
`release-metadata.json`, `released_complexes.txt` and the Solr index all report. The gap is
human and curated: the index holds 2,534 curated human complexes and `9606.tsv` holds 2,533.
The missing record is `CPX-26556`, *Growth hormone receptor-ligand complex* — curated, UniProt-
sourced, released 2025-08-08, with full stoichiometry (`P01241` ×1, `P10912` ×2) — and it is
served normally by `complex/CPX-26556` while appearing in none of the 30 tables. Treat the
tables as near-complete rather than complete, and reconcile their row count against
`release-metadata.json` whenever completeness matters.

**The XML exports are not addressable by accession, and the two disagree on both naming and
count.** Their files are named by a slug of the complex name — `20s_proteasome_human.xml`, and
one is literally `./foxo3:14-3-3_zeta_human.xml` — so there is no `CPX-26556.xml` to fetch. The
species directories are spelt differently between them: `psi25/Homo_sapiens/` and
`psi25/Homo_sapiens_predicted/` against `psi30/human/` and `psi30/human_predicted/`, the latter
using UniProt mnemonics. For curated human, `psi25/` holds 2,440 files and `psi30/` holds 2,534,
against 2,533 ComplexTab rows and the 2,534 the index reports. The predicted human directories
hold 15,282 files in both, matching the table exactly. Because the filenames are name slugs,
these sets could not be matched to the tables record by record, and the 94-file shortfall in
`psi25/` is not explained here — two complexes sharing a name slug would collide, and one file
is suffixed `-1` as if something de-duplicates. Use ComplexTab when the unit of work is a
complex accession.

## Try it

**Data.** Complex Portal release 2026-11-20 — the haemoglobin HbA record `CPX-2158` and the
nicotinic receptor subunit `P17787` over `complex-ws`, plus the human curated and predicted
ComplexTab tables (10.6 MB together). Open, CC0, no account; all six declared URLs confirmed
reachable with a JSON or TSV content type and a real body on 2026-12-19.

**Run.** Nothing else need be set up; the block writes nothing to disk.

```python
import csv, http.client, io, json, re, time, urllib.error, urllib.parse, urllib.request

WS = "https://www.ebi.ac.uk/intact/complex-ws"
FTP = "https://ftp.ebi.ac.uk/pub/databases/intact/complex/current"
COLUMNS = ["#Complex ac", "Recommended name", "Aliases for complex", "Taxonomy identifier",
           "Identifiers (and stoichiometry) of molecules in complex", "Evidence Code",
           "Experimental evidence", "Go Annotations", "Cross references", "Description",
           "Complex properties", "Complex assembly", "Ligand", "Disease", "Agonist",
           "Antagonist", "Comment", "Source", "Expanded participant list"]

def fetch(url, want, timeout=300, attempts=5):
    for i in range(attempts):
        try:
            with urllib.request.urlopen(url, timeout=timeout) as r:
                ctype, declared = r.headers.get("Content-Type", ""), r.headers.get("Content-Length")
                body = r.read()
            if declared is not None and len(body) != int(declared):
                raise http.client.IncompleteRead(body, int(declared) - len(body))
            break
        except urllib.error.HTTPError:
            raise
        except (urllib.error.URLError, http.client.HTTPException,
                ConnectionError, TimeoutError) as e:
            if i == attempts - 1:
                raise RuntimeError(f"{url}: {type(e).__name__} after {attempts} attempts") from e
            time.sleep(2 * (i + 1))
    if want not in ctype.lower():
        raise RuntimeError(f"{url}: expected {want}, got {ctype!r} ({len(body)} bytes)")
    if not body.strip():
        raise RuntimeError(f"{url}: empty body")
    return body

def get_json(url):
    body = fetch(url, "json")
    try:
        doc = json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as e:
        raise RuntimeError(f"{url}: {len(body)} bytes that are not JSON — {e}") from e
    if doc is None:
        raise RuntimeError(f"{url}: body decoded to null")
    return doc

def complex_record(cpx):
    doc = get_json(f"{WS}/complex/{urllib.parse.quote(cpx)}")
    if not isinstance(doc, dict):
        raise RuntimeError(f"{cpx}: server returned a {type(doc).__name__}, not a record")
    if doc.get("complexAc") != cpx:
        raise RuntimeError(f"{cpx}: server returned {doc.get('complexAc')!r}")
    return doc

def stoichiometry(p):
    if "stochiometry" not in p:
        raise KeyError("participant carries no 'stochiometry' key")
    raw = p["stochiometry"]
    return None if raw is None else (int(raw.split("minValue:")[1].split(",")[0]),
                                     int(raw.split("maxValue:")[1]))

def search(query, first=0, number=500, **params):
    if number > 500:
        raise ValueError("keep number at 500 or less")
    qs = urllib.parse.urlencode({"first": first, "number": number, **params})
    doc = get_json(f"{WS}/search/{urllib.parse.quote(query)}?{qs}")
    for key in ("size", "totalNumberOfResults", "elements"):
        if key not in doc:
            raise RuntimeError(f"search/{query}: response has no {key!r}")
    return doc

def search_all(query, **params):
    head = search(query, first=0, number=500, **params)
    total = head["totalNumberOfResults"]
    by_ac = {e["complexAC"]: e for e in head["elements"]}
    first = 500
    while len(by_ac) < total:
        page = search(query, first=first, number=500, **params)
        if not page["elements"]:
            raise RuntimeError(f"search/{query}: ran out of rows at {len(by_ac)} of {total}")
        by_ac.update({e["complexAC"]: e for e in page["elements"]})
        first += 500
    if len(by_ac) != total:
        raise RuntimeError(f"search/{query}: {len(by_ac)} distinct against a total of {total}")
    return list(by_ac.values())

def find(*accessions):
    qs = urllib.parse.urlencode({"proteinAcs": ",".join(accessions)})
    doc = get_json(f"{WS}/find?{qs}")
    for key in ("proteins", "exactMatches", "partialMatches"):
        if key not in doc:
            raise RuntimeError(f"find: response has no {key!r}")
    if doc["proteins"] != list(accessions):
        raise RuntimeError(f"find: asked for {accessions}, server echoed {doc['proteins']}")
    whole = doc["exactMatches"] + [m for m in doc["partialMatches"]
                                   if not m["proteinMissingInComplex"]]
    return doc, whole

def complextab(taxid, predicted=False):
    name = f"{taxid}_predicted.tsv" if predicted else f"{taxid}.tsv"
    body = fetch(f"{FTP}/complextab/{name}", "tab-separated")
    rows = list(csv.reader(io.StringIO(body.decode("utf-8")), delimiter="\t"))
    if rows[0] != COLUMNS:
        raise RuntimeError(f"{name}: header is {rows[0]}")
    bad = [r[0] for r in rows[1:] if len(r) != len(COLUMNS)]
    if bad:
        raise RuntimeError(f"{name}: {len(bad)} rows of the wrong width, first {bad[0]}")
    out = [dict(zip(COLUMNS, r)) for r in rows[1:]]
    if not out:
        raise RuntimeError(f"{name}: header only, no complexes")
    return out

PART = re.compile(r"([^|()]+)\((\d+)\)")

def parts(row, column=COLUMNS[4]):
    field = row[column]
    if field == "-":
        raise RuntimeError(f"{row['#Complex ac']}: {column} is '-', which the format forbids")
    pairs = PART.findall(field)
    if len(pairs) != field.count("|") + 1:
        raise RuntimeError(f"{row['#Complex ac']}: cannot parse {field!r}")
    return [(i, int(n)) for i, n in pairs]

def holds(row, accession):
    return any(i == accession or i.startswith(accession + "-") for i, _ in parts(row))

ACC, CPX = "P17787", "CPX-2158"          # CHRNB2 (nicotinic receptor beta-2); haemoglobin HbA

meta = get_json(f"{FTP}/release-metadata.json")
print(f"release {meta['release_identifier']} (baseline {meta['baseline_release_identifier']}), "
      f"{meta['counts']['released_complexes']} released complexes")

hba = complex_record(CPX)
api_stoich = {p["identifier"]: stoichiometry(p) for p in hba["participants"]}
print(f"{CPX} {hba['name']} / {hba['systematicName']} — "
      + ", ".join(f"{i} x{n[1]}" if n else f"{i} (uncurated)" for i, n in sorted(api_stoich.items())))

errors = {}
for bad in ("cpx-2158", "CPX-99999999"):
    try:
        complex_record(bad)
        errors[bad] = None
    except urllib.error.HTTPError as e:
        errors[bad] = e.code

real = search("ndc80")
nonsense = search("zzzzzznotaproteinname")
paged = search_all("ndc80")
past_end = search("ndc80", first=10_000, number=10)

curated = complextab(9606)
predicted = complextab(9606, predicted=True)

doc, whole = find(ACC)
cur_hits = [r for r in curated if holds(r, ACC)]
pred_hits = [r for r in predicted if holds(r, ACC)]
exact_only = [r for r in curated if any(i == ACC for i, _ in parts(r))]
chain_ids = sorted({i for r in cur_hits for i, _ in parts(r) if i.startswith(ACC + "-")})
by_chain, _ = find(*chain_ids)

print(f"{ACC}: find -> {len(whole)} curated | ComplexTab -> {len(cur_hits)} curated, "
      f"{len(pred_hits)} predicted | bare-accession exact match -> {len(exact_only)}")
for r in cur_hits:
    print("   ", r["#Complex ac"], "|", r["Recommended name"], "|",
          ", ".join(f"{i} x{n}" if n else f"{i} (uncurated)" for i, n in parts(r)))

row = next(r for r in curated if r["#Complex ac"] == CPX)
tsv_stoich = dict(parts(row))
expanded = dict(parts(row, COLUMNS[18]))

ML = {"ECO:0008004", "ECO:0007653"}
eco = lambda r: r["Evidence Code"].split("(")[0]
print(f"human ComplexTab: {len(curated)} curated, {len(predicted)} predicted; "
      f"{sum(1 for r in curated if all(n == 0 for _, n in parts(r)))} curated rows carry no stoichiometry")

assert errors["cpx-2158"] == 404, f"a lower-case accession must be an error, got {errors['cpx-2158']}"
assert errors["CPX-99999999"] == 404, "an absent accession must be an error, not an empty record"

assert real["totalNumberOfResults"] > 0, "the positive control returned nothing"
assert nonsense["totalNumberOfResults"] == 0 and nonsense["elements"] == [], \
    "a nonsense query should return zero rows, not rows"

assert len(paged) == real["totalNumberOfResults"], \
    f"paged {len(paged)} distinct against a first-page total of {real['totalNumberOfResults']}"
assert past_end["totalNumberOfResults"] == 0 and past_end["elements"] == [], \
    "a page past the end no longer reports an empty window — re-read the paging section"
assert past_end["totalNumberOfResults"] != real["totalNumberOfResults"], \
    "take the total from first=0: a later page does not carry the whole-result total"

assert doc["exactMatches"] == [], "exactMatches is empty here; reading it alone reports no complexes"
assert len(whole) > 0, "find returned no complex containing CHRNB2"
assert all(not m["proteinMissingInComplex"] for m in whole), "a whole match cannot be missing a protein"

assert chain_ids, "ComplexTab no longer names a mature chain for CHRNB2"
assert by_chain["exactMatches"] == [] and by_chain["partialMatches"] == [], \
    "find now resolves chain ids; the two routes used to need opposite spellings"
assert len(exact_only) == 0 and len(cur_hits) > 0, \
    "a bare-accession exact match over ComplexTab must miss what the chain-aware match finds"

assert api_stoich["P69905"] and api_stoich["P68871"], "haemoglobin stoichiometry is curated"
assert {i: n[1] for i, n in api_stoich.items() if n} == tsv_stoich, \
    f"web service {api_stoich} disagrees with ComplexTab {tsv_stoich}"
assert all(p.get("stoichiometry") is None for p in hba["participants"]), \
    "the correctly spelt key now exists — this page reads 'stochiometry'"
assert set(expanded) < set(tsv_stoich), \
    "the expanded participant list must drop the non-protein participants"
assert all(i.startswith(("CHEBI:", "URS", "CPX-")) for i in set(tsv_stoich) - set(expanded)), \
    "only non-UniProt ids may be dropped from the expanded list"

assert {r["#Complex ac"] for r in curated}.isdisjoint({r["#Complex ac"] for r in predicted}), \
    "a complex may not be both curated and predicted"
assert all(eco(r) in ML for r in predicted), "a predicted row must carry a machine-learning evidence code"
assert not any(eco(r) in ML for r in curated), "a curated row must not"
assert all(all(n == 0 for _, n in parts(r)) for r in predicted), \
    "predicted complexes carry no stoichiometry"
assert len(curated) + len(predicted) <= meta["counts"]["released_complexes"], \
    "the per-species files cannot hold more than the release"

print("OK: errors raise, zero is controlled, pages reconcile, the two routes disagree as documented")
```

**Expect.**

*Invariants* — a failure here means this page is wrong, not that upstream moved:

- A lower-case accession and an absent accession both raise `HTTPError` with status 404. Neither
  comes back as a record or an empty result.
- A nonsense query returns zero rows while the positive control returns some, so a zero in this
  run is about the query and not about the service.
- Paging `ndc80` to completion and deduplicating on `complexAc` yields exactly the
  `totalNumberOfResults` the **first** page reported, and a page past the end reports a total of
  zero that differs from it.
- `find` for a single protein returns an empty `exactMatches` and a non-empty set of whole
  matches, every one of which has an empty `proteinMissingInComplex`.
- The ComplexTab table names at least one mature chain of `P17787`; a bare-accession exact match
  finds none of its complexes while the chain-aware match finds some; and `find` given the chain
  accession returns nothing at all.
- Haemoglobin's per-participant stoichiometry from the web service equals the `(n)` values in its
  ComplexTab row, participant for participant.
- `participant["stoichiometry"]` — the correct spelling — is `None` on every participant, and
  `stochiometry` is the key that carries the value.
- The expanded participant list is a strict subset of the composition column, and everything it
  drops is a ChEBI, RNAcentral or `CPX-` identifier.
- No accession appears in both the human curated and the human predicted table; every row of the
  predicted table carries `ECO:0008004` or `ECO:0007653` and no row of the curated table does;
  and every row of the predicted table has `(0)` for every participant.
- The curated and predicted human tables together hold no more complexes than the release
  reports.
- The final line prints `OK: …`.

*Observed on 2026-12-19, release 2026-11-20* — a change here is drift to look at, not a failure:

```
release 2026-11-20 (baseline 2026-10-17), 21162 released complexes
CPX-2158 Hemoglobin HbA complex / 2xHBA1:2xHBB — CHEBI:30413 x4, P68871 x2, P69905 x2
P17787: find -> 8 curated | ComplexTab -> 8 curated, 8 predicted | bare-accession exact match -> 0
    CPX-168 | Neuronal nicotinic acetylcholine receptor complex, 3xalpha4-2xbeta2 | P17787-PRO_0000000379 x2, P43681-PRO_0000000351 x3
    CPX-187 | Neuronal nicotinic acetylcholine receptor complex, alpha3-alpha5-beta2 | P17787-PRO_0000000379 (uncurated), P30532-PRO_0000000356 (uncurated), P32297-PRO_0000000346 (uncurated)
    CPX-218 | Neuronal nicotinic acetylcholine receptor complex, alpha4-alpha5-beta2 | P17787-PRO_0000000379 (uncurated), P30532-PRO_0000000356 (uncurated), P43681-PRO_0000000351 (uncurated)
    CPX-240 | Neuronal nicotinic acetylcholine receptor complex, alpha7-beta2 | P17787-PRO_0000000379 (uncurated), P36544-PRO_0000000366 (uncurated)
    CPX-2170 | Neuronal nicotinic acetylcholine receptor complex, alpha2-beta2 | P17787-PRO_0000000379 (uncurated), Q15822-PRO_0000000340 (uncurated)
    CPX-2180 | Neuronal nicotinic acetylcholine receptor complex, 2xalpha4-3xbeta2 | P17787-PRO_0000000379 x3, P43681-PRO_0000000351 x2
    CPX-2192 | Neuronal nicotinic acetylcholine receptor complex, alpha3-alpha6-beta2-beta3 | P17787-PRO_0000000379 (uncurated), P32297-PRO_0000000346 (uncurated), Q05901-PRO_0000000383 (uncurated), Q15825-PRO_0000000360 (uncurated)
    CPX-2193 | Neuronal nicotinic acetylcholine receptor complex, alpha3-beta2 | P17787-PRO_0000000379 (uncurated), P32297-PRO_0000000346 (uncurated)
human ComplexTab: 2533 curated, 15282 predicted; 593 curated rows carry no stoichiometry
OK: errors raise, zero is controlled, pages reconcile, the two routes disagree as documented
```

Curation continues, so every count above rises; the predicted set also falls when a prediction
pass is corrected, as it did between 2026-10-17 and 2026-11-20.

**One example is not a test.** The method here was run across more than one record before being
written down: `CPX-2158` (small, stoichiometry curated), `CPX-900` (21 participants, no
stoichiometry anywhere, systematic name with no multipliers), `CPX-915` (TFIID, 14 participants
all curated), `CPX-37` (three ChEBI ions dropped from the expanded list), `CPX-17` and `CPX-20`
(an RNAcentral participant dropped the same way), `CPX-1265` and 93 other rows whose composition
names another complex, `CPX-26830` (the yeast prediction the correction notice protects), and
`CPX-26556` (served by the web service, absent from every table). The ComplexTab reader was run
over all 30 species files, 21,161 rows, and every checksum verified.

## What this page could not verify

- **The rendered licence page.** `https://www.ebi.ac.uk/complexportal/about#license_privacy`
  cannot be read by any text extractor — it is a client-rendered single-page app. The quotation
  above is the Markdown the app fetches at runtime, which is the same text a browser renders,
  and that file's own history shows the data side has said CC0 since at least 2021-05-17 (only
  the *software* side moved, from CC BY 4.0 to Apache-2.0 in October 2021). What was not done is
  reading the pixels in a browser.
- **An independent licence for the predicted subset.** hu.MAP's own site states no licence. The
  Complex Portal grant is unqualified and names the ComplexTab files, so the records are covered
  as served; whether their upstream intends anything narrower is not something this page could
  establish.
- **Why `CPX-26556` is missing from the ComplexTab tree.** Measured and reproduced, not
  explained. It may be a release-pipeline gap rather than a policy, and it may be fixed without
  notice.
- **Whether the XML exports hold the same complexes as the tables.** `psi30/human/` has 2,534
  files, the number the index reports, and `psi25/Homo_sapiens/` has 2,440. A count match is not
  an identity match, and because the files are named by complex-name slug rather than accession
  the sets could not be compared record by record. The 94-file shortfall in `psi25/` was counted,
  not explained.
- **Whether the `number > 500` duplication affects the faceted counts.** `totalNumberOfResults`
  and the facet counts agreed with the tables on every species checked, but the duplication is a
  server defect and its blast radius was not mapped beyond `elements`.
- **A complete multi-page `search_all` run.** Page 1 of the curated human query (500 of 2,534)
  was read repeatedly, and an unhardened reader was seen to fail on page 2 with
  `http.client.IncompleteRead` at 359,785 bytes — which is the behaviour the retry exists for.
  But a full six-page pull never completed: on the last attempt the hardened reader was still
  retrying the first page after seven minutes. So `search_all` is verified to refuse a short
  read and is **not** verified to finish a large one. Prefer the ComplexTab tables for anything
  that needs the whole set, and treat a wildcard `search` pull as best-effort.
- **No endpoint was load-tested.** The documented 429 behaviour is modelled in the fault block,
  not observed from the live service; no rate limit was published or hit.

## What does not work

- **There is no `complexportal-ws`.** The service is at `www.ebi.ac.uk/intact/complex-ws`,
  under the IntAct path.
- `complex/{EBI-…}` is a 404 — the internal `ac` is not a lookup key. Use `complexAc`
  (`CPX-…`), upper case, hyphen included. `details/{EBI-…}` is the endpoint that takes the
  internal accession.
- `find` matches bare UniProt accessions only, and answers 200 with both match lists empty for
  anything else: `P17787-PRO_0000000379`, the isoform `O60583-2`, the RNAcentral id
  `URS00004A7003_9606`, and `CHEBI:30413` — which is a participant of `CPX-2158`, so `find`
  returns nothing for a molecule it has in a complex. Non-protein participants are reachable
  only through the tables or a complex record.
- `search` with `page` and `size` is accepted and ignored; the parameters are `first` and
  `number`. `number=0` and `number=-5` both return zero rows with a total of zero, and
  `first=-1` is a 404.
- The service root and every `/search/`, `/complex/`, `/find/`, `/export/`, `/details/`,
  `/orthologs/`, `/complex-simplified/` and `/protein-covariation/` path with no argument
  answer 200 with an HTML help page listing that method's example calls. Useful to read, and
  the reason the content-type check above is not optional.
- Europe PMC's `fullTextXML` route, the usual way to read the resource's own paper, returned
  500 and then 503 throughout this verification. The paper was read from NCBI's
  `efetch.fcgi?db=pmc` instead; both serve the same CC BY article.
