---
name: biostudies
description: Search and retrieve studies from EBI BioStudies, the archive holding the ArrayExpress collection of functional-genomics submissions whose E-MTAB accessions mostly never reach GEO. Resolve an accession, traverse the nested section tree that carries title, organism and protocols, and download processed files and MAGE-TAB sample tables.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.3.0
tags: [arrayexpress, rna-seq, transcriptomics, public-data, microarray]
covers: [arrayexpress, biostudies, E-MTAB, E-GEOD, E-MEXP, S-BIAD, S-BSST, EMPIAR, rna-seq, scRNA-seq, single cell, microarray, functional genomics, transcriptomics, gene expression, differential expression, MAGE-TAB, SDRF, h5ad, ENA, fastq, EMBL-EBI, bioimages, cryo-EM, heart, lymphatic endothelial cells, human, mouse, cardiac inflammation, EFO]
papers: [PMID:33211879, PMID:42167442, PMID:29069414, PMID:26700850, PMID:30357387, PMID:25361974, PMID:12519949, PMID:17087822]
access: [open]
datasets: [https://www.ebi.ac.uk/biostudies/api/v1/studies/E-MTAB-17485, https://www.ebi.ac.uk/biostudies/api/v1/studies/S-BIAD1500, https://www.ebi.ac.uk/biostudies/api/v1/studies/S-BSST717]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: BioStudies API v1 / ENA Portal API / Python 3.14.6 standard library only / curl 8.7.1 / every fenced block re-run 2026-12-14 in a fresh empty directory, including the MAGE-TAB block against all three ENA studies (ERP203237, ERP203682, ERP000486), which Try it also exercises
  executed: 7
  unverified: 0
  uncounted_reason: one SKILL.md block continues the section-tree block before it — it reuses that block's study object and does not run standalone
  records: 20 accessions across ArrayExpress, BioImages, BioImages-EMPIAR, JCB,
    SourceData, BioModels, EuropePMC and uncollected S-BSST deposits
---
# EBI BioStudies and the ArrayExpress collection

BioStudies (EMBL-EBI) is a **container archive**, not a repository of one data type.
ArrayExpress is a *collection* inside it, and it is where a large share of European
functional-genomics work is deposited instead of GEO. An `E-MTAB-*` accession in a
methods section is the ArrayExpress equivalent of a `GSE*`, and this is the endpoint
that resolves it.

Other collections in the same archive answer to the same API — BioImages (`S-BIAD*`),
BioImages-EMPIAR (`EMPIAR-*`), EuropePMC supplementary data (`S-EPMC*`), BioModels
(`MODEL*`), SourceData (`S-SCDT-*`), JCB (`S-JCBD-*`), plus direct submissions with no
collection at all (`S-BSST*`). Scoping to the right one is a large part of using this
well — and **an accession prefix does not name a collection**. `EMPIAR-*` and `S-JCBD-*`
records come back from a `bioimages` scope because those are sub-collections of it, and
192 of the 1,746 `S-BSST*` deposits are attached to BioImages rather than to nothing —
none to any other collection. Read `AttachTo` off the record; do not infer it from the
prefix.

No account, no key, no licence click-through. Everything below is anonymous HTTP.

**The one thing to internalise:** metadata is not flat. Title, organism, protocols and
sample groups live at different depths of a nested `section` / `subsections` tree whose
leaves are `attributes` arrays. A reader who expects GEO's shape finds a `section` key
and no `title` key, concludes the API is useless, and starts scraping HTML. The
traversal is twenty lines and it is the whole skill.

## Resolving an accession

One path, keyed by accession, for every collection.

```sh
# The whole record, metadata tree included.
curl -s "https://www.ebi.ac.uk/biostudies/api/v1/studies/E-MTAB-17485" | head -c 200; echo

# A flat file list — no tree walking needed.
curl -s "https://www.ebi.ac.uk/biostudies/api/v1/studies/E-MTAB-17485/files" | head -c 200; echo

# File count and the FTP/Globus mirror for the same study.
curl -s "https://www.ebi.ac.uk/biostudies/api/v1/studies/E-MTAB-17485/info" \
  | tr ',' '\n' | grep -E '"files"|httpLink'

# One file to disk. Note /biostudies/files/ — NOT /api/v1/ — and -L, because this
# path 302s to the FTP mirror. Without -L you get a 0-byte file and exit code 0.
# -f matters as much: this path serves a 14 KB HTML page on 404, and without -f
# curl writes it into the destination and exits 0.
curl -fsSL -o E-MTAB-17485.sdrf.txt -w 'http=%{http_code} redirects=%{num_redirects} bytes=%{size_download}\n' \
  "https://www.ebi.ac.uk/biostudies/files/E-MTAB-17485/E-MTAB-17485.sdrf.txt"
```

Printed 2026-08-19:

```
{
  "accno" : "E-MTAB-17485",
  "attributes" : [ {
    "name" : "Title",
    "value" : "Age-Associated Loss of Lymphatic Vessels Promotes Cardiac Inflammation (Bulk-RNA-SEQ)"
  }, {
    "name" : "Rele
{"items":[{"path":"DESeq2_DEG_analysis_filter50Reads.tsv","file_position":"1","Description":"Processed Data","Size":2480580,"file_type":"file","file_owner":"E-MTAB-17485","type":"file","Section":"proc
"files":3
"httpLink":"https://ftp.ebi.ac.uk/pub/databases/biostudies/E-MTAB-/485/E-MTAB-17485"
http=200 redirects=1 bytes=16885
```

The four routes worth memorising:

| what you want | path |
|---|---|
| full record + metadata tree | `/api/v1/studies/{accession}` |
| flat file list with sizes | `/api/v1/studies/{accession}/files` |
| file count, FTP and Globus mirrors | `/api/v1/studies/{accession}/info` |
| the bytes of one file | `/biostudies/files/{accession}/{path}` — no `/api/v1` |

Failure modes, all checked 2026-08-19. **Only `/studies` 404s.** The other two routes
answer 200 for an accession that does not exist:

| request | `/studies/{acc}` | `/studies/{acc}/info` | `/studies/{acc}/files` |
|---|---|---|---|
| `E-MTAB-17485` | 200 | 200, `files: 3` | 200, `total: 3` |
| `e-mtab-17485` | **404** — lookup is case-sensitive | **200, `{}`** | **200, `total: 0`** |
| `GSE12345` | 404 — GEO ids are not accessions here | 200, `{}` | 200, `total: 0` |
| `E-MTAB-99999999` | 404 `{"errorMessage":"Study not found"}` | 200, `{}` | 200, `total: 0` |

That asymmetry is the trap. A pipeline that starts from `/files` reports a typo'd or
embargoed accession as **a released study holding no data**, which is also exactly what
`EMPIAR-13332` and `S-EPMC285135` legitimately are. Resolve through `/studies` or
`/info` first and treat a missing `files` key as "no such study" — `/info` returning
`{}` is the only signal either of those routes gives you.

A 404 itself conflates *never existed*, *not yet released*, and *withdrawn*. Since
embargoed studies also 404, an accession printed in a paper that does not resolve is
usually an unreleased deposit rather than a typo — worth saying so instead of reporting
"no data".

## The section tree

`section` is a recursive node. `attributes` is a **list** of `{name, value}` and names
repeat legitimately. `subsections`, `files` and `links` are lists whose elements are
**either an object or a list of objects** — BioStudies wraps repeated siblings of one
type into a nested list, so the studies with the most data are exactly the ones that
break naive traversal with `AttributeError: 'list' object has no attribute 'get'`.

```python
import json, urllib.error, urllib.request

API = "https://www.ebi.ac.uk/biostudies/api/v1"


def fetch_study(accession, timeout=45):
    """Any BioStudies accession — E-MTAB-*, S-BIAD*, S-EPMC*, MODEL*, S-BSST*."""
    try:
        with urllib.request.urlopen(f"{API}/studies/{accession}", timeout=timeout) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise LookupError(
                f"{accession}: not found, not yet released, withdrawn — "
                "or wrong case, the lookup is case-sensitive") from None
        if e.code == 403:
            # A suppressed record (S-BIAD1499 is one) answers 403, not 404.
            raise LookupError(f"{accession}: record exists but is not accessible "
                              "(HTTP 403, suppressed)") from None
        raise


def flatten(container):
    """`subsections`, `files` and `links` hold EITHER an object OR a list of objects.

    BioStudies wraps repeated siblings of one type into a nested list, so the
    studies with the most data are exactly the ones that break naive traversal
    with AttributeError: 'list' object has no attribute 'get'.
    """
    out = []
    for item in container or []:
        out.extend(item if isinstance(item, list) else [item])
    return out


def attrs(node):
    """`attributes` is a list of {name, value}. Names repeat, legitimately."""
    out = {}
    for a in node.get("attributes") or []:
        out.setdefault(a["name"], []).append(a.get("value"))
    return out


def one(node, name, default=None):
    return attrs(node).get(name, [default])[0]


def walk(section, path=()):
    """Yield (tuple_of_section_types, section), depth first, root included."""
    here = path + (section.get("type") or "?",)
    yield here, section
    for child in flatten(section.get("subsections")):
        yield from walk(child, here)


def sections(section, type_):
    return [s for _, s in walk(section) if s.get("type") == type_]


study = fetch_study("E-MTAB-17485")
root = study["section"]

# Collection and release date are TOP-LEVEL attributes, not section ones.
print("accession :", study["accno"], "| envelope type:", study["type"])
print("collection:", one(study, "AttachTo"), "| released:", one(study, "ReleaseDate"))
print("title     :", one(root, "Title"))
print("organism  :", attrs(root).get("Organism"))
print("assay     :", one(root, "Study type"))
print()

print("section tree")
for path, sec in walk(root):
    print(f"  {'  ' * (len(path) - 1)}{path[-1]:<26} {sec.get('accno') or '-':<32} "
          f"{len(attrs(sec))} attrs")
print()

print(f"protocols ({len(sections(root, 'Protocols'))})")
for p in sections(root, "Protocols"):
    # `accno` is optional on a section — absent on Author, Funding, Publication and
    # on the Study root of several collections. Index it and you get a KeyError the
    # moment you point this at anything but an ArrayExpress deposit.
    print(f"  {p.get('accno', '-'):16} {one(p, 'Type')}")
print()

print("sample characteristics")
for c in sections(root, "Source Characteristics"):
    for k, v in attrs(c).items():
        print(f"  {k:22} {', '.join(v)}")
print()

print("experimental factors and group sizes")
for ef in sections(root, "Experimental Factors"):
    # This node repeats one attribute name once per level — a dict comprehension
    # over `attributes` keeps only the last, which is why attrs() returns lists.
    print("  levels:", json.dumps(attrs(ef)))
for t in sections(root, "Factors Table"):
    a = attrs(t)
    n = a.pop("No. of Samples", ["?"])[0]
    print(f"  {t.get('accno', '-'):12} {a} n={n}")
print()

print("ontology terms ride on the attribute, in valqual")
for _, sec in walk(root):
    for a in sec.get("attributes") or []:
        if a.get("valqual"):
            q = {v["name"]: v["value"] for v in a["valqual"]}
            print(f"  {sec['type']:12} {a['name']:12} {a['value'][:34]:34} {q}")
print()

print("external links — raw data is NOT in BioStudies")
for l in flatten(root.get("links")):
    t = {a["name"]: a["value"] for a in l.get("attributes") or []}
    print(f"  {t.get('Type'):12} {l['url']}")
```

Run 2026-08-19 against `E-MTAB-17485`, abridged:

```
accession : E-MTAB-17485 | envelope type: submission
collection: ArrayExpress | released: 2026-08-03
title     : Age-Associated Loss of Lymphatic Vessels Promotes Cardiac Inflammation (Bulk-RNA-SEQ)
organism  : ['Homo sapiens']
assay     : RNA-seq of coding RNA

section tree
  Study                      s-E-MTAB-17485                   4 attrs
    Protocols                  P-MTAB-168545                    4 attrs
    …six more Protocols…
    Author                     -                                4 attrs
    Organization               o1                               2 attrs
    Samples                    s-samples-factors-E-MTAB-17485   3 attrs
      Experimental Factors       exp_factor-E-MTAB-17485          1 attrs
        Factors Table              factors_0                        2 attrs
        Factors Table              factors_1                        2 attrs
        Factors Table              factors_2                        2 attrs
      Source Characteristics     source_chars-E-MTAB-17485        7 attrs
    Assays and Data            s-assays-data-E-MTAB-17485       3 attrs
      Processed Data             processed-data                   0 attrs
      MAGE-TAB Files             mt-E-MTAB-17485                  0 attrs
    MINSEQE Score              score-E-MTAB-17485               5 attrs

protocols (7)
  P-MTAB-168545    sample collection protocol
  P-MTAB-168546    nucleic acid extraction protocol
  P-MTAB-168547    nucleic acid library construction protocol
  P-MTAB-168548    nucleic acid sequencing protocol
  P-MTAB-168549    growth protocol
  P-MTAB-168550    treatment protocol
  P-MTAB-168551    normalization data transformation protocol

sample characteristics
  Organism               Homo sapiens
  Developmental stage    adult
  Genotype               wild type genotype
  Organism part          dermis
  Cell type              endothelial cell
  Cultured cell          endothelial cell derived cell line
  Disease                healthy

experimental factors and group sizes
  levels: {"Rna interference": ["IL33_OE", "cMAF_OE", "Control"]}
  factors_0    {'rna interference': ['cMAF_OE']} n=4
  factors_1    {'rna interference': ['Control']} n=4
  factors_2    {'rna interference': ['IL33_OE']} n=4

ontology terms ride on the attribute, in valqual
  Study        Study type   RNA-seq of coding RNA              {'Ontology': 'EFO', 'TermId': 'EFO_0003738'}
  Protocols    Type         sample collection protocol         {'Ontology': 'EFO', 'TermId': 'EFO_0005518'}
  …
  Factors Table No. of Samples 4                               {'url': 'https://www.ebi.ac.uk/ena/browser/view/ERS31026426,ERS31026430,ERS31026431,ERS31026432'}

external links — raw data is NOT in BioStudies
  ENA          ERP203237
```

Where things actually live, for an ArrayExpress record:

| you want | where it is |
|---|---|
| collection, release date | **top-level** `attributes`, names `AttachTo` and `ReleaseDate` |
| title | **either place** — see below |
| description, organism, assay type | `section.attributes` |
| wet-lab and analysis protocols | `section.subsections` of type `Protocols`, one per step |
| organism part, cell type, disease, genotype | section `Source Characteristics` |
| factor levels and group sizes | sections `Experimental Factors` and `Factors Table` |
| EFO term IDs | `valqual` on the attribute that carries the label |
| pointers to raw reads | `section.links`, `Type` of `ENA` |
| the per-sample table | not in the JSON at all — the SDRF file |

**`Title` is on the envelope for some collections and in the Study section for others,
and `ReleaseDate` is not guaranteed at all.** Checked 2026-08-19: `E-MTAB-17485`,
`S-BIAD2193`, `S-EPMC285135` and `S-SCDT-EMBOJ-2018-99599` carry it in both places;
`S-BSST1` carries it **only** at top level and its Study section holds nothing but
`Description`; `MODEL6614879888` and `EMPIAR-13332` carry it **only** in the section.
`S-SCDT-EMBOJ-2018-99599` has no `ReleaseDate` anywhere. Reading one place and calling
the other absent is how a harvest writes `"title": null` for a whole collection:

```python
def attr(node, name):
    """Try the envelope and the Study section. Neither alone is reliable."""
    for a in node.get("attributes") or []:
        if a["name"] == name:
            return a.get("value")
    return None

title = attr(study, "Title") or attr(study["section"], "Title")
```

Two more details that bite. `Organism` on the Study section is a **summary**; a study
with several organisms lists several, and the authoritative per-sample assignment is the
SDRF. And `Factors Table` carries the group sizes, but `valqual` on `No. of Samples`
holds an ENA browser URL enumerating that group's sample accessions, which is the
cheapest way to get a group-to-sample mapping without parsing the SDRF.

Section type names are conventions of the submission template, not a schema.
ArrayExpress deposits carry `Protocols` and `Source Characteristics`; a BioImages or
SourceData record has a different vocabulary. Match on section `type` you have observed
for the collection you are reading, and treat an absent type as absent rather than an
error.

## Searching — collection scope and boolean semantics

```python
import json, re, urllib.error, urllib.parse, urllib.request

API = "https://www.ebi.ac.uk/biostudies/api/v1"


def search(query, scope=None, page=1, page_size=100, **params):
    """Two different filters, deliberately not sharing a name.

    `scope` is the PATH prefix — scope=None searches every collection,
    scope='arrayexpress' scopes to one. Anything in `**params` becomes a query
    parameter, so `collection='ArrayExpress'` exercises the other form. Naming
    both of them `collection` is how a test of the two forms calls the path route
    twice and reports that they agree without ever sending the parameter.
    """
    prefix = f"/{scope}" if scope else ""
    params.pop("pageSize", None)          # the clamp below is the only page size
    qs = urllib.parse.urlencode({"query": query, **params, "page": page,
                                 "pageSize": min(page_size, 1000)})
    with urllib.request.urlopen(f"{API}{prefix}/search?{qs}", timeout=90) as r:
        return json.loads(r.read())


def search_all(query, scope=None, limit=None, **params):
    """`totalHits` can be an estimate. Page to exhaustion for a real count.

    No default ceiling, and the second return value says whether you got the
    whole set. A ceiling that stops short and returns a bare list is how a
    caller reports 20,000 records as the whole of an 81,201-record collection.
    Search itself has no deep-page cap — page 3,303 of EuropePMC works.
    """
    out, seen, page, total, exact = [], set(), 1, None, False
    while True:
        d = search(query, scope, page=page, page_size=1000, **params)
        if total is None:
            total, exact = d["totalHits"], d["isTotalHitsExact"]
        elif exact and (d["totalHits"], d["isTotalHitsExact"]) != (total, True):
            raise RuntimeError(f"{query!r}: index changed during paging "
                               f"({total} -> {d['totalHits']}); retry")
        hits = d["hits"]
        if not hits:
            if exact and len(out) != total:
                raise RuntimeError(f"{query!r}: pages ended at {len(out)} of an "
                                   f"exact {total}")
            return out, True
        for h in hits:
            if h["accession"] in seen:
                raise RuntimeError(f"{query!r}: {h['accession']} served twice")
            seen.add(h["accession"])
            out.append(h)
        if limit and len(out) >= limit:
            return out[:limit], False
        if exact and len(out) >= total:
            if len(out) > total:
                raise RuntimeError(f"{query!r}: {len(out)} hits against an exact {total}")
            return out, True
        page += 1


print("space-separated terms are OR, not AND — ranking hides it")
for q in ["cardiac", "lymphatic", "cardiac lymphatic", "cardiac OR lymphatic",
          "cardiac AND lymphatic", '"cardiac lymphatic"']:
    d = search(q, scope="arrayexpress", page_size=3)
    print(f"  {q:24} {d['totalHits']:>6}  exact={str(d['isTotalHitsExact']):5} "
          f"top={[h['accession'] for h in d['hits']]}")

print()
print("scope — the same query, whole archive vs one collection")
for coll in (None, "arrayexpress"):
    d = search("cardiac AND lymphatic", scope=coll, page_size=4)
    print(f"  {coll or 'ALL BioStudies':16} {d['totalHits']:>6}  "
          f"{[h['accession'] for h in d['hits']]}")

print()
print("two ways to express the collection filter — same set, different estimates")
by_path, _ = search_all("cardiac lymphatic", scope="arrayexpress")
by_param, _ = search_all("cardiac lymphatic", collection="ArrayExpress")
print(f"  /arrayexpress/search        {len(by_path)} records")
print(f"  /search?collection=…        {len(by_param)} records")
print("  symmetric difference       "
      f"{len({h['accession'] for h in by_path} ^ {h['accession'] for h in by_param})}")
print("  the same two as estimates:")
for label, kw in (("/arrayexpress/search", {"scope": "arrayexpress"}),
                  ("?collection=ArrayExpress", {"collection": "ArrayExpress"}),
                  ("no scope at all", {}),
                  ("?collection=not-a-collection", {"collection": "not-a-collection"})):
    d = search("cardiac lymphatic", page_size=1, **kw)
    print(f"    {label:28} {d['totalHits']:>6}  exact={d['isTotalHitsExact']}")

print()
print("an unknown collection is HTTP 200 with zero hits, never an error")
for c in ("arrayexpress", "ArrayExpress", "array-express", "biostudies", "pride"):
    d = search("cardiac AND lymphatic", scope=c, page_size=1)
    print(f"  /{c:14} {d['totalHits']:>5} hits")

print()
print("collections NEST — a scope returns its sub-collections too")


def exact(query, scope):
    d = search(query, scope=scope, page_size=1)
    if not (d["isTotalHitsExact"]): raise AssertionError(query)
    return d["totalHits"]


whole = exact("*:*", "bioimages")
parts = {p: exact(f"accession:{p}*", "bioimages")
         for p in ("S-BIAD", "EMPIAR", "S-JCBD", "S-BSST")}
print(f"  /bioimages/search?query=*:*   {whole} records = {parts}")
print(f"  those four sum to {sum(parts.values())}, leaving "
      f"{whole - sum(parts.values())} outside all four"
      "   <- subtract, never assume a partition")
print(f"  /BioImages-EMPIAR/search      {exact('*:*', 'BioImages-EMPIAR')}"
      "   <- addressable on its own")
print(f"  /JCB/search                   {exact('*:*', 'JCB')}"
      "   <- and counted inside bioimages as well")

print()
print("field-scoped queries, which also make the count exact")
for q in ('accession:E-MTAB-17485',
          'organism:"Mus musculus" AND cardiac AND lymphatic',
          'accession:E-MTAB* AND lymphatic',
          'accession:E-GEOD* AND lymphatic',
          'study_type:"RNA-seq of coding RNA from single cells" AND lymphatic',
          'author:"David John" AND lymphatic'):
    d = search(q, scope="arrayexpress", page_size=4)
    print(f"  {q[:54]:54} {d['totalHits']:>5} exact={str(d['isTotalHitsExact']):5} "
          f"{[h['accession'] for h in d['hits']][:3]}")

print()
print("newest first")
for h in search("lymphatic", scope="arrayexpress", page_size=3,
                sortBy="release_date", sortOrder="descending")["hits"]:
    print(f"  {h['accession']:14} {h['release_date']}  files={h['files']:<3} "
          f"links={h['links']:<3} {h['title'][:46]}")

print()
print("a GEO series number resolves to its ArrayExpress import, if there was one")


def geo_import(gse):
    """Free text matches any record that mentions the GSE. An import is the
    E-GEOD record whose own GEO-typed link names that series, nothing looser."""
    acc = "E-GEOD-" + gse.removeprefix("GSE")
    # Ask the record directly: search can miss a record that exists, and a
    # suppressed import answers 403, which is not the same as "never imported".
    try:
        with urllib.request.urlopen(f"{API}/studies/{acc}", timeout=60) as r:
            rec = json.loads(r.read())
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        if e.code == 403:
            raise LookupError(f"{acc}: exists but is suppressed (HTTP 403)") from None
        raise
    links = []
    for item in rec["section"].get("links") or []:
        links.extend(item if isinstance(item, list) else [item])
    geo = set()
    for l in links:
        if any(a["name"] == "Type" and a["value"] == "GEO"
               for a in l.get("attributes") or []):
            # The link is a bare GSE id or a full NCBI URL (…?acc=GSE16908).
            m = re.search(r"GSE\d+", l.get("url") or "")
            if m:
                geo.add(m.group(0))
    return acc if gse in geo else None


for gse in ("GSE16908", "GSE115989", "GSE250000"):
    print(f"  {gse:12} -> {geo_import(gse) or 'not imported'}")
```

Printed 2026-12-14:

```
space-separated terms are OR, not AND — ranking hides it
  cardiac                    1261  exact=False top=['E-GEOD-64403', 'E-GEOD-50221', 'E-GEOD-30076']
  lymphatic                   142  exact=True  top=['E-GEOD-16908', 'E-GEOD-6257', 'E-GEOD-84551']
  cardiac lymphatic          1411  exact=False top=['E-MTAB-17485', 'E-MTAB-17510', 'E-GEOD-16908']
  cardiac OR lymphatic       1411  exact=False top=['E-MTAB-17485', 'E-MTAB-17510', 'E-GEOD-16908']
  cardiac AND lymphatic        10  exact=True  top=['E-MTAB-17485', 'E-MTAB-17510', 'E-MTAB-12742']
  "cardiac lymphatic"           2  exact=True  top=['E-MTAB-17485', 'E-MTAB-17510']

scope — the same query, whole archive vs one collection
  ALL BioStudies      417  ['S-EPMC8756423', 'S-SCDT-10_1038-S44321-025-00345-W', 'S-EPMC11376687', 'S-EPMC8478352']
  arrayexpress         10  ['E-MTAB-17485', 'E-MTAB-17510', 'E-MTAB-12742', 'E-GEOD-26328']

two ways to express the collection filter — same set, different estimates
  /arrayexpress/search        1414 records
  /search?collection=…        1414 records
  symmetric difference       0
  the same two as estimates:
    /arrayexpress/search           1411  exact=False
    ?collection=ArrayExpress       1002  exact=False
    no scope at all               82126  exact=False
    ?collection=not-a-collection      0  exact=True

an unknown collection is HTTP 200 with zero hits, never an error
  /arrayexpress      10 hits
  /ArrayExpress      10 hits
  /array-express      0 hits
  /biostudies         0 hits
  /pride              0 hits

collections NEST — a scope returns its sub-collections too
  /bioimages/search?query=*:*   5401 records = {'S-BIAD': 1594, 'EMPIAR': 3187, 'S-JCBD': 424, 'S-BSST': 192}
  those four sum to 5397, leaving 4 outside all four   <- subtract, never assume a partition
  /BioImages-EMPIAR/search      3187   <- addressable on its own
  /JCB/search                   424   <- and counted inside bioimages as well

field-scoped queries, which also make the count exact
  accession:E-MTAB-17485                                     1 exact=True  ['E-MTAB-17485']
  organism:"Mus musculus" AND cardiac AND lymphatic          2 exact=True  ['E-MTAB-17510', 'E-MTAB-62']
  accession:E-MTAB* AND lymphatic                           32 exact=True  ['E-MTAB-17485', 'E-MTAB-8950', 'E-MTAB-17510']
  accession:E-GEOD* AND lymphatic                           97 exact=True  ['E-GEOD-16908', 'E-GEOD-6257', 'E-GEOD-84551']
  study_type:"RNA-seq of coding RNA from single cells" A     9 exact=True  ['E-MTAB-17510', 'E-MTAB-11524', 'E-MTAB-10434']
  author:"David John" AND lymphatic                          2 exact=True  ['E-MTAB-17485', 'E-MTAB-17510']

newest first
  E-MTAB-15930   2026-10-01  files=3   links=0   Impact of the Postpartum Period and Lymphatic 
  E-MTAB-16939   2026-09-28  files=3   links=1   Distinct topologically associated domains unde
  E-MTAB-16797   2026-09-28  files=2   links=1   Single-cell RNA sequencing data of zebrafish l

a GEO series number resolves to its ArrayExpress import, if there was one
  GSE16908     -> E-GEOD-16908
  GSE115989    -> E-GEOD-115989
  GSE250000    -> not imported
```

Five things that determine whether a search is usable:

**Space is OR, and ranking disguises it.** `cardiac lymphatic` returns byte-identical
counts to `cardiac OR lymphatic` — 1,411 apparent, 1,412 real. It *looks* like AND
because relevance ranking floats the both-terms records to the top, so a caller reading
only page one never notices, and a caller counting hits reports a number two orders of
magnitude too large. Write `AND` explicitly, or quote the phrase. `cardiac AND
lymphatic` is 10; `"cardiac lymphatic"` is 2.

**`totalHits` is an estimate unless `isTotalHitsExact` is true.** Multi-term free-text
queries return an approximation that *under*-reports and climbs with `pageSize` — for
`cardiac lymphatic` inside ArrayExpress on 2026-11-29: 1,411 at `pageSize=1`, 1,411 at
100, 1,412 at 1,000, and 1,412 when paged out. Single-term and field-scoped queries come
back exact. Never report `totalHits` as "N studies exist" without checking the flag;
page to exhaustion when the number matters, and note that `search_all` above returns a
completeness flag alongside the hits for exactly that reason.

**Both collection-filter forms return the same set. Their estimates do not.** The path
prefix `/api/v1/arrayexpress/search?query=…` and the query parameter
`/api/v1/search?query=…&collection=ArrayExpress` returned the identical 1,414 accessions
on 2026-12-14 when each was paged to exhaustion — symmetric difference zero. Their
single-page `totalHits` for that same query disagreed by a third on the same day: 1,411
from the prefix form and 1,002 from the parameter form, against a true 1,414. A check on
2026-08-17 saw the same shape of gap (1,040 against 1,386), so treat it as the standing
behaviour of the estimator rather than something that comes and goes. Collection names
are case-insensitive, which is the trap in testing this: `/ArrayExpress/search` is the
**prefix** form, so a helper whose path argument and query argument are both called
`collection` sends the prefix twice and reports an agreement it never measured. The two
filters are different parameters and the code above keeps them under different names —
`scope` for the path, `collection` passed through to the query string — with a nonsense
value as the positive control, because "the parameter is being ignored" and "the two
forms agree" otherwise look identical.

**A wrong collection name is a silent zero.** `/array-express/search` and
`/pride/search` both return HTTP 200 with `totalHits: 0` — no 404, no error message.
Any pipeline that scopes by collection needs a positive control, or a typo becomes
"there is no public data for this".

**A right collection name returns more than you asked for, because collections nest.**
`/bioimages/search?query=*:*` is 5,401 records on 2026-12-14: 1,594 `S-BIAD*` image
deposits, **3,187 `EMPIAR-*`** cryo-EM entries in the `BioImages-EMPIAR` sub-collection,
424 `S-JCBD-*` in `JCB`, and 192 `S-BSST*` attached to BioImages. Those four sum to
5,397, so **four records sit outside all of them** — `S-BSMS4`, `S-BSMS6`,
`S-BSMS-PGPC1` and `S-DHCA0`. A list of prefixes is not a partition, and the block above
prints the remainder for that reason: subtract rather than assume, or a later sweep
quietly loses whatever arrived in a family nobody listed. Every one of the 3,187 EMPIAR
records declares **zero files** — their data lives in EMPIAR's own archive, and
BioStudies holds only the metadata stub — so "BioImages has 5,401 studies" and
"BioImages has 5,401 studies with images in it" differ by a factor of three.
`BioImages-EMPIAR` and `JCB` are addressable on their own, and the same records are
counted under both scopes. Filter on `accession:S-BIAD*` when you mean the image
deposits.

Query fields confirmed working inside a collection: `accession` (with `*` wildcard),
`organism`, `title`, `study_type`, `author`, `type`, boolean `AND`/`OR`/`NOT`, quoted
phrases. Useful parameters alongside `query`: `pageSize` (caps at 1000), `page`,
`sortBy=release_date`, `sortOrder=descending`, and top-level filters such as
`organism=Mus musculus` and `release_date=[2026-01-01 TO 2026-12-31]`. The `facet.*`
parameters match the metadata value **literally and case-sensitively** —
on `query=cardiac lymphatic` inside ArrayExpress, `facet.organism=Mus musculus` returns
735 hits and `facet.organism=mus musculus` returns zero. Prefer `organism:"…"` inside
`query`, which is not case-fragile.

`query=*` returns zero. Use `query=*:*` for a whole-collection sweep. Measured
2026-12-14 with `*:*`, and these do **not** partition the archive — BioImages contains
the other two: ArrayExpress 81,201, BioImages 5,401 (of which `BioImages-EMPIAR` 3,187
and `JCB` 424, leaving 1,790 that are neither — 1,594 `S-BIAD*`, 192 `S-BSST*` and four
others), SourceData 3,993, BioModels 3,578, EuropePMC 3,429,650.

## How much of ArrayExpress is not in GEO

The point of this archive for a "is there public data for X" question is the part GEO
does not have, so be precise about the overlap. Exact counts inside the ArrayExpress
collection, 2026-12-14; the release-year ranges are from the 2026-11-29 sweep:

| family | records | released | what it is |
|---|---|---|---|
| `E-GEOD-*` | 59,378 | 2001–2023 | historic imports of GEO series |
| `E-MTAB-*` | 15,565 | 2008–today | direct submissions to ArrayExpress |
| `E-MEXP-*` | 3,665 | 2002–2024 | MIAMExpress-era direct submissions |
| `E-TABM-*` | 1,128 | 2004–2022 | early MAGE-TAB direct submissions |
| `E-SMDB-*` | 338 | 2003–2013 | Stanford Microarray Database imports |
| `E-ERAD-*` | 304 | 2011–2026 | ENA/Sanger-routed submissions |
| ~34 more | 823 | 2002–2025 | `E-TIGR-` 125, `E-BUGS-` 111, `E-CAGE-` 60, `E-NASC-` 59, `E-PROT-` 5, … |

**`E-GEOD` + `E-MTAB` is 74,943 of 81,201 — 6,258 records sit in families neither name
covers**, and `E-MEXP-*` and `E-TABM-*` in particular are direct deposits, not GEO
mirrors. Each of those counts is an exact `accession:{family}*` field query, and the
`E-MTAB-*` figure moves within a day.

So most of the collection *is* GEO, mirrored years ago — and a bare `GSE16908` free-text
search still resolves to `E-GEOD-16908`, whose record links back to the GEO accession.
But that mirroring has stopped: the newest `E-GEOD-*` release dates observed were 2019,
with a single 2023 outlier, while `E-MTAB-*` accessions were released on the day of
checking. `GSE250000` has no ArrayExpress import.

The consequence for triage: everything that is not `E-GEOD-*` is an **upper bound** on
the non-overlapping part — 21,823 records, of which `E-MTAB-*` is the actively growing
three quarters. It is a bound and not a count because the accession prefix records the
route a submission took, not where its samples came from: `E-MTAB-62`, a direct
submission, is a compendium whose own record enumerates GSM and GSE accessions
(`GSM100454`, `GSE1000` and hundreds more), so GEO data reaches this collection under
accessions that carry no `E-GEOD-` marking. Treat `NOT accession:E-GEOD*` as "not
imported wholesale from GEO", and check the record itself before telling anyone a
specific study is absent from GEO. `accession:E-MTAB* AND <your terms>` is the query for
direct submissions that are still arriving — 32 records for `lymphatic`, against 97 for
the `E-GEOD-*` imports — and the closest this archive comes to "not in GEO", with the
`E-MTAB-62` caveat above, while `*:* NOT accession:E-GEOD*` is the query for everything
not imported wholesale. Note the `*:*`: a bare `NOT accession:E-GEOD*` returns **zero**, because the parser
needs a positive clause to subtract from and does not say so. The older families are
microarray-era and small, which is why they are easy to forget and also why forgetting
them costs little for recent work.

## Listing files

`/files` is a flat, denormalised list, so the tree above is not needed to find data — it
expands the separate `File List` JSONs that BioImages deposits reference, and it reaches
subsections the study record only summarises. Checked against 17 records across seven
collections, its count equalled `/info`'s `files` every time. Four defaults around it
will silently lose data.

```python
import json, urllib.error, urllib.request

API = "https://www.ebi.ac.uk/biostudies/api/v1"
PAGE = 1000                       # hard cap; limit=2000 returns zero items, not an error


def file_page(accession, offset=0, limit=PAGE, timeout=120):
    url = f"{API}/studies/{accession}/files?limit={limit}&offset={offset}"
    with urllib.request.urlopen(url, timeout=timeout) as r:
        return json.loads(r.read())


def study_info(accession, timeout=60):
    """`/info` answers 200 with `{}` for an accession that does not exist, and 403
    for a suppressed record. Both are a LookupError, never a raw HTTPError."""
    try:
        with urllib.request.urlopen(f"{API}/studies/{accession}/info",
                                    timeout=timeout) as r:
            info = json.loads(r.read())
    except urllib.error.HTTPError as e:
        if e.code in (403, 404):
            raise LookupError(f"{accession}: /info answered HTTP {e.code}") from None
        raise
    if "files" not in info:
        raise LookupError(f"{accession}: no such released study — /info returned {{}}")
    return info


def file_list(accession, cap=None):
    """Page against the declared count. Three defaults lose data silently.

    /files answers 200 with total 0 for an accession that does not exist, so a
    typo or an embargo reads as a study with no files — go through /info, which
    at least returns {}. The default page is 25. And `offset` is floored to a
    multiple of `limit`, so an offset that is not page-aligned silently re-serves
    the page it falls inside — step by a full `limit` and dedupe on `path`.

    Hence the separate `offset` counter. Deriving the offset from `len(items)`
    looks equivalent and is not — one deduplicated path makes the count unaligned,
    and the next request floors back into the page already read, which stalls the
    loop one page short of the end.
    """
    total = study_info(accession)["files"]
    listed = file_page(accession, limit=1)["pagination"]["total"]
    if listed != total:
        # A deposit updated between the two calls, or the endpoints disagree.
        # Returning `total` items would silently drop the rest.
        raise RuntimeError(f"{accession}: /info declares {total} files, "
                           f"/files lists {listed}; retry")
    want = min(total, cap) if cap is not None else total
    items, seen, offset = [], set(), 0
    while len(items) < want:
        page = file_page(accession, offset=offset)["items"]
        offset += PAGE
        added = 0
        for i in page:                      # dedupe item by item, before counting
            if i["path"] in seen:
                continue
            seen.add(i["path"])
            items.append(i)
            added += 1
        if not added:
            raise RuntimeError(f"{accession}: listing ended at {len(items)} of "
                               f"{want} wanted ({total} declared)")
    return items[:want], total


print("the default is 25 items — always check pagination.total")
for limit in (25, 1000, 2000):
    d = file_page("S-BIAD2193", limit=limit)
    note = "   <- over the cap, silently empty" if limit > PAGE else ""
    print(f"  limit={limit:<5} -> {len(d['items'])} of {d['pagination']['total']}{note}")
big = study_info("S-BIAD1069")["files"]
aligned = file_page("S-BIAD1069", offset=big)             # floored INTO the last page
past = file_page("S-BIAD1069", offset=big + PAGE)         # genuinely past the end
print(f"  offset={big:,} floors to {big // PAGE * PAGE:,} -> "
      f"{len(aligned['items'])} items   <- the final partial page, not a repeat")
print(f"  offset past the end -> {len(past['items'])} items"
      "   <- an empty page IS the terminator")
print()

print("a nonexistent accession is 200 and an empty list, not a 404")
for acc in ("E-MTAB-17485", "E-MTAB-99999999", "e-mtab-17485"):
    d = file_page(acc)
    try:
        declared = study_info(acc)["files"]
    except LookupError:
        declared = "LookupError"
    print(f"  {acc:18} /files total={d['pagination']['total']:<4} /info -> {declared}")
print()

for acc in ("E-MTAB-17485", "S-BIAD2193", "S-BIAD1500", "EMPIAR-13332", "S-BIAD4"):
    items, total = file_list(acc)
    info = study_info(acc)
    zipped = [i for i in items if i.get("isDirectory") == "true"]
    size = sum(i["Size"] for i in items)
    print(f"{acc:14} info.files={info['files']:<6} listed={len(items)}/{total:<6} "
          f"{size / 1e9:.2f} GB  zipped-folder entries={len(zipped)}")
    for i in items[:2]:
        print(f"    {i['Size']:>14,} B  dir={i.get('isDirectory'):5} "
              f"{i.get('Type') or i.get('Description') or '-':<15} {i['path'][:44]}")
    if len(items) > 2:
        print(f"    … {len(items) - 2} more")
    print(f"    mirror {info['httpLink']}")
```

Printed 2026-11-29 and again, unchanged, 2026-12-14:

```
the default is 25 items — always check pagination.total
  limit=25    -> 25 of 549
  limit=1000  -> 549 of 549
  limit=2000  -> 0 of 0   <- over the cap, silently empty
  offset=2,357,571 floors to 2,357,000 -> 571 items   <- the final partial page, not a repeat
  offset past the end -> 0 items   <- an empty page IS the terminator

a nonexistent accession is 200 and an empty list, not a 404
  E-MTAB-17485       /files total=3    /info -> 3
  E-MTAB-99999999    /files total=0    /info -> LookupError
  e-mtab-17485       /files total=0    /info -> LookupError

E-MTAB-17485   info.files=3      listed=3/3      0.00 GB  zipped-folder entries=0
         2,480,580 B  dir=false Processed Data  DESeq2_DEG_analysis_filter50Reads.tsv
             6,964 B  dir=false IDF File        E-MTAB-17485.idf.txt
    … 1 more
    mirror https://ftp.ebi.ac.uk/pub/databases/biostudies/E-MTAB-/485/E-MTAB-17485
S-BIAD2193     info.files=549    listed=549/549    2.02 GB  zipped-folder entries=0
         3,690,492 B  dir=false -               img_training/mtec12/7.tif
         3,690,492 B  dir=false -               img_training/mtec12/1.tif
    … 547 more
    mirror https://ftp.ebi.ac.uk/biostudies/fire/S-BIAD/193/S-BIAD2193
S-BIAD1500     info.files=1      listed=1/1      0.00 GB  zipped-folder entries=1
           329,519 B  dir=true  -               README.zip
    mirror https://ftp.ebi.ac.uk/biostudies/fire/S-BIAD/500/S-BIAD1500
EMPIAR-13332   info.files=0      listed=0/0      0.00 GB  zipped-folder entries=0
    mirror https://ftp.ebi.ac.uk/biostudies/fire/EMPIAR-/332/EMPIAR-13332
S-BIAD4        info.files=19988  listed=19988/19988  1.78 GB  zipped-folder entries=0
         2,651,128 B  dir=false -               S-BIAD4/MappedOPT/ADM.nii
         5,828,214 B  dir=false -               S-BIAD4/MappedOPT/DRAXIN.nii
    … 19986 more
    mirror https://ftp.ebi.ac.uk/biostudies/fire/S-BIAD/S-BIAD0-99/S-BIAD4
```

- **The default page size is 25**, and the parameter is `limit`/`offset` — *not* the
  `pageSize`/`page` pair that search uses. Passing `pageSize=1000` is accepted, ignored,
  and returns 25 items with no warning. `S-BIAD2193` declares 549 files; the naive
  request returns 25 of them.
- **`limit` caps at 1000, and exceeding it returns an empty list with `total: 0`** rather
  than an error — which for a study that genuinely has no files is the same response, so
  the cap and an empty deposit are indistinguishable from the reply alone.
- **`offset` is a page index in disguise — it is floored to a multiple of `limit`.**
  `limit=1000&offset=500` on `S-BIAD2193` returns 549 items *starting at global index 0*,
  not at 500. Any window that is not page-aligned silently returns a different slice than
  you asked for, with HTTP 200. This skill's pagers always step by a full `limit`, so they
  are safe; resuming from a partial count is not.
- **An offset that is genuinely past the end returns an empty page; an offset equal to
  the total does not.** `S-BIAD1069` declares 2,357,571 files, and `offset=2357571` answers
  with 571 items — not a repeat of the last page but the last page itself, because flooring
  moves the window back to 2,357,000. Push one page further, to `offset=2358571`, and the
  reply is empty. (When the total is an exact multiple of `limit`, `offset=total` is
  already past the end and comes back empty.) So an empty page is a sound terminator; it is the *unaligned* offset that
  misleads, by silently re-serving the page it lands inside.
  A naive `while True: ... if not page: break` pager does **not** hang here: advancing by
  `len(page)` walks off the aligned grid and it terminates after 2,360 requests for the
  2,358 pages that exist, having appended 571 duplicate rows. The damage is silent duplication, not a hang — and the
  pathological case is the *smallest* deposits, not the largest: `S-BIAD1500` holds one
  file and that pager issues roughly a thousand requests before stopping. Terminate on
  `pagination.total`, and dedupe on `path`.
- **A suppressed record answers 403 on `/studies` and `/info` while `/files` still answers
  200.** `S-BIAD1499` is one, answering `{"errorMessage":"Study not accessible"}`. A helper
  that special-cases 404 alone lets the 403 propagate as a raw `HTTPError` and kill a loop
  over a list of accessions; the helpers here map both to `LookupError`, and so should
  yours.
- **`isDirectory: "true"` is a zipped folder, and it is often the whole deposit.** It
  carries a real `Size` and is usually fetchable. Sampled across 60 BioImages and S-BSST
  studies, three had such entries — `S-BIAD1500`, `S-BSST1197`, `S-BSST225` — and in each
  *every* entry was one, so a filter of `isDirectory == "false"` returns nothing at all
  for them. **Do not read that as the shape: mixed deposits exist and are common** —
  `S-BIAD617` is 65 of 67 and `S-BIAD662` is 1 of 114 — so filtering on the flag drops an
  arbitrary fraction rather than everything, which is harder to notice. Do not treat the
  flag as "skip this" in either case.
- `Size` in the listing is the declared size. Read it *before* fetching: the mouse
  companion study `E-MTAB-17510` is one 2.2 GB `.h5ad`, and `S-BSST3223` is four zips
  totalling 33 GB — neither is something to start downloading by accident.
- `path` may contain subdirectories (`img_training/mtec12/7.tif`), so percent-encode it
  and recreate the directories locally.

## Get the files

The end state is files on disk plus a manifest recording where they came from and which
release they are, because BioStudies deposits are versioned by re-release and a bare
directory of TSVs cannot be compared against a later fetch.

```python
import json, os, urllib.error, urllib.parse, urllib.request

API = "https://www.ebi.ac.uk/biostudies/api/v1"
FILES = "https://www.ebi.ac.uk/biostudies/files"     # NOT under /api/v1/
MAX_BYTES = 500_000_000            # per file; raise deliberately, not by accident


def get_json(url, timeout=120):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        if e.code in (403, 404):            # 403 is a suppressed record
            raise LookupError(f"HTTP {e.code} on {url}") from None
        raise


def study_info(accession):
    """200 with `{}` is this endpoint's answer for an accession that isn't there."""
    info = get_json(f"{API}/studies/{accession}/info")
    if "files" not in info:
        raise LookupError(f"{accession}: no such released study — /info returned {{}}")
    return info


def all_files(accession):
    """Page against the declared count. `offset` is floored to a multiple of
    `limit`, so a non-aligned offset re-serves the page it falls inside; step by a
    full page, dedupe on path and stop on `total`. The offset is its own counter
    for that reason — `offset=len(items)` goes unaligned the moment one path is
    deduplicated, and floors back into the page just read."""
    total = study_info(accession)["files"]
    items, seen, offset = [], set(), 0
    while len(items) < total:
        page = get_json(f"{API}/studies/{accession}/files"
                        f"?limit=1000&offset={offset}")["items"]
        offset += 1000
        added = 0
        for i in page:                      # dedupe item by item, before counting
            if i["path"] in seen:
                continue
            seen.add(i["path"])
            items.append(i)
            added += 1
        if not added:
            raise RuntimeError(f"{accession}: listing ended at {len(items)} of "
                               f"{total} declared")
    return items


def attr(node, name):
    """Title sits on the envelope for some collections and in the Study section
    for others; ReleaseDate is absent from a few. Try both, expect neither."""
    return next((a.get("value") for a in node.get("attributes") or []
                 if a["name"] == name), None)


def fetch(accession, path, dest, mirror):
    """`/biostudies/files/` used to 404 on paths with non-ASCII characters under
    every encoding; as of 2026-11-29 it serves them. The FTP mirror is kept as a
    fallback because it is the route that never broke. Try both."""
    quoted = urllib.parse.quote(path)     # subdirectories and spaces both occur
    last = None
    for url in (f"{FILES}/{accession}/{quoted}", f"{mirror}/Files/{quoted}"):
        try:
            urllib.request.urlretrieve(url, dest)   # follows the 302 to the mirror
            return url
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code} on {url}"
        except OSError as e:
            # A dropped connection is not a verdict on the file, and catching only
            # HTTPError lets one reset abort the whole harvest before the fallback
            # route is ever tried. HTTPError is itself an OSError, so this clause
            # must stay second.
            last = f"{type(e).__name__} on {url}"
    raise RuntimeError(f"{accession}: {path} unfetchable — {last}")


def harvest(ACC, OUT=None):
    OUT = OUT or f"Data/biostudies/{ACC}"
    os.makedirs(OUT, exist_ok=True)
    study = get_json(f"{API}/studies/{ACC}")
    if study.get("accno") != ACC:
        raise RuntimeError(f"asked for {ACC}, the record says {study.get('accno')!r}")
    info = study_info(ACC)

    manifest, skipped, failed = [], [], []
    for it in all_files(ACC):
        # NOTE there is no isDirectory filter here. `isDirectory: "true"` marks a
        # ZIPPED FOLDER holding real bytes, and on some deposits it is every entry
        # — skipping it is how a harvest returns nothing and prints success.
        if it["Size"] > MAX_BYTES:
            skipped.append(it)
            print(f"  skip {it['Size']:>15,} B  {it['path']}  (over MAX_BYTES)")
            continue
        dest = os.path.join(OUT, it["path"])
        os.makedirs(os.path.dirname(dest) or ".", exist_ok=True)
        try:
            url = fetch(ACC, it["path"], dest, info["httpLink"])
        except RuntimeError as e:
            failed.append(it["path"])
            print(f"  FAIL {it['Size']:>15,} B  {e}")
            continue
        got = os.path.getsize(dest)
        manifest.append({"path": it["path"], "url": url, "bytes": got,
                         "declared": it["Size"], "size_ok": got == it["Size"],
                         "zipped_folder": it.get("isDirectory") == "true",
                         "section": it.get("Section"), "type": it.get("Type")})
        print(f"  {'ok  ' if got == it['Size'] else 'SIZE'} {got:>15,} B  "
              f"{it.get('Type') or it.get('Description') or '-':<15} {dest}")

    meta = {"accession": ACC,
            "collection": attr(study, "AttachTo"),
            "release_date": (attr(study, "ReleaseDate")
                             or attr(study["section"], "ReleaseDate")),
            "title": attr(study, "Title") or attr(study["section"], "Title"),
            "record": f"{API}/studies/{ACC}",
            "mirror": info["httpLink"],
            "files_declared": info["files"],
            "files_downloaded": len(manifest),
            "files_skipped": [s["path"] for s in skipped],
            "files_failed": failed}
    meta["files"] = manifest
    # `all()` over an empty manifest is True, so a harvest that downloaded nothing
    # would otherwise report "sizes match = True". None is the third answer, and the
    # caller must print it as such — a boolean cannot say "nothing was checked".
    meta["sizes_ok"] = all(m["size_ok"] for m in manifest) if manifest else None
    with open(os.path.join(OUT, "manifest.json"), "w") as fh:
        json.dump(meta, fh, indent=2)
    # Accounting, not success — every declared file ended up fetched, skipped or
    # failed. It passes with an empty manifest when every file failed, which is
    # exactly why `sizes_ok` above is computed separately.
    if not (len(manifest) + len(skipped) + len(failed) == info["files"]): raise AssertionError
    return meta, manifest


for ACC in ("E-MTAB-17485", "S-BSST717", "S-BIAD1500"):
    meta, manifest = harvest(ACC)
    sizes = {True: "yes", False: "NO", None: "n/a, nothing downloaded"}[meta["sizes_ok"]]
    print(f"{ACC}: {len(manifest)} of {meta['files_declared']} declared, "
          f"{sum(m['bytes'] for m in manifest):,} B, "
          f"sizes match = {sizes}, "
          f"skipped = {len(meta['files_skipped'])}, failed = {meta['files_failed']}")
    print(f"  collection {meta['collection']} · released {meta['release_date']}")
    print(f"  title  {str(meta['title'])[:66]}")
    print(f"  via    {[m['url'].split('/')[2] for m in manifest]}")
    print()
```

Run 2026-12-14, two long paths wrapped:

```
  ok         2,480,580 B  Processed Data  Data/biostudies/E-MTAB-17485/DESeq2_DEG_analysis_filter50Reads.tsv
  ok             6,964 B  IDF File        Data/biostudies/E-MTAB-17485/E-MTAB-17485.idf.txt
  ok            16,885 B  SDRF File       Data/biostudies/E-MTAB-17485/E-MTAB-17485.sdrf.txt
E-MTAB-17485: 3 of 3 declared, 2,504,429 B, sizes match = yes, skipped = 0, failed = []
  collection ArrayExpress · released 2026-08-03
  title  Age-Associated Loss of Lymphatic Vessels Promotes Cardiac Inflamma
  via    ['www.ebi.ac.uk', 'www.ebi.ac.uk', 'www.ebi.ac.uk']

  ok         1,531,202 B  Dados do experimento Data/biostudies/S-BSST717/PEREIRA,
    Ricardo Aparecido. Efeitos do tratamento do extrato metanólico de …pdf
S-BSST717: 1 of 1 declared, 1,531,202 B, sizes match = yes, skipped = 0, failed = []
  collection None · released 2014-01-01
  title  Efeitos do tratamento do extrato metanólico de Baccharis dracuncul
  via    ['www.ebi.ac.uk']

  FAIL         329,519 B  S-BIAD1500: README.zip unfetchable — HTTP 404 on
    https://ftp.ebi.ac.uk/biostudies/fire/S-BIAD/500/S-BIAD1500/Files/README.zip
S-BIAD1500: 0 of 1 declared, 0 B, sizes match = n/a, nothing downloaded, skipped = 0, failed = ['README.zip']
  collection BioImages · released 2024-12-03
  title  Cell-autonomous timing drives the vertebrate segmentation clock’s
  via    []
```

`S-BIAD1500` is the line to read twice. Its one declared file 404s on both routes, so the
harvest downloads nothing — and the summary says so, which it did not before: `all()` over
an empty manifest is `True`, so a report built on it announced "sizes match = True" for a
study it had failed to fetch entirely. A boolean has no way to say "nothing was checked",
so `harvest` returns `None` for that case and the caller prints it. The check below the
manifest is accounting, not success: it confirms every declared file ended up fetched,
skipped or failed, and it passes perfectly well when all of them failed.

What `E-MTAB-17485` actually exposes, in full: one 2.4 MB processed table
(`DESeq2_DEG_analysis_filter50Reads.tsv`) and the two MAGE-TAB files. That is 2.5 MB
total. The 18 GB of FASTQ is not here — see below.

Read the processed file before believing its name. Inspected 2026-08-19, that table is
11,689 rows by 16 columns — an unnamed Ensembl gene ID index, **eight** normalised count
columns (`Stuffer_Control_1_S1` … `cMAF_OE_8_S8`), then `gene_id`, `gene_name`, `chr`,
`start`, `end`, `strand`, `gene_biotype`. Despite `DESeq2_DEG_analysis` in the filename
there is no log2 fold change and no adjusted p-value in it; it is normalised counts plus
gene coordinates. And eight columns is 8 of the study's 12 samples — the `IL33_OE` arm
declared in `Experimental Factors` is absent.

Both of those generalise. Processed files are whatever the submitter chose to upload:
their naming is not a schema, and they are not guaranteed to span the declared design.
Check the column count against the sample count, and the actual column names against
what you need, before treating a processed file as the study.

Compare the size on disk against the listing's `Size` — the download path 302s to the
FTP mirror, and a redirect not followed writes a plausible-looking short file. The same
bytes are also at `{httpLink}/Files/{path}` on `ftp.ebi.ac.uk`, which is the route to
prefer for bulk work; note the `/Files/` segment, which `httpLink` itself omits.

**The two routes are not interchangeable, and the API one has been the weaker.** Checked
on the smallest file of each of 13 studies, they returned identical byte counts everywhere
except `S-BSST717`, whose only file is a PDF with a Portuguese title — accents and a
comma. On 2026-08-19 `https://www.ebi.ac.uk/biostudies/files/S-BSST717/…` answered **404
with a 14 KB HTML page** under every encoding tried (`quote`, `quote_plus`, NFC, NFD,
raw), while `{httpLink}/Files/…` served the 1,531,202 bytes correctly. **Re-checked
2026-11-29: the API route now serves that file**, 200 and the same 1,531,202 bytes, so
this particular deposit no longer needs the mirror. Keep the fallback anyway — it is the
route that never broke, it costs one `except` clause, and nothing upstream announced
either the break or the repair. The second consequence has not changed and does not
depend on the first: `curl -sSL -o` without `-f` writes a 404's HTML page into a file
named like the data, so use `curl -fsSL`.

## The MAGE-TAB pair, and where the raw reads are

Every ArrayExpress deposit carries two tab-delimited files. The **IDF** is the
investigation header — title, contacts, protocol text, publication references. The
**SDRF** is the sample and data relationship table, and it is the only place the
per-sample design exists in full. The JSON `Samples` section is a summary of it.

**Nothing about the column names is stable, and most of the collection has no runs.**
`Comment[ENA_RUN]` in one deposit is `Comment [ENA_RUN]` in the next, `Factor Value[x]`
is `FactorValue [x]`, `Characteristics[organism]` is `Characteristics [Organism]` — and
`E-GEOD-129166` uses `Comment[Sample_title]` and `Comment [ArrayExpress FTP file]` in
the same header row. Normalise before matching.

Then expect a run column to be **missing more often than not, but not by accession
family**. Most of the collection is microarray-era — of the 59,378 `E-GEOD-*` records,
39,650 are `transcription profiling by array` — yet 6,665 are `RNA-seq of coding RNA`
and 4,989 are `ChIP-seq` (2026-12-14), and those do carry runs. `E-GEOD-44618` is the
counter-example to reach for: an `RNA-seq of coding RNA` import whose SDRF carries
`Comment [ENA_RUN]` over 43 runs and whose record links to `SRP018838`. So decide per
study, from the SDRF header and the record's ENA link, and never from the prefix.

```python
import csv, json, re, urllib.parse, urllib.request

BS = "https://www.ebi.ac.uk/biostudies"
ENA = "https://www.ebi.ac.uk/ena/portal/api/filereport"


def key(c):
    """MAGE-TAB column names are NOT stable. Normalise before matching."""
    return re.sub(r"\s+", "", c).lower()


def col(row, *wanted):
    want = {key(w) for w in wanted}
    return next((c for c in row if key(c) in want), None)


def cols_like(row, prefix):
    return [c for c in row if key(c).startswith(key(prefix))]


def tsv_body(url, must_start, timeout=90):
    """An HTML error page served with 200 is not "an empty table". Refuse anything
    that is not a tab-separated body whose header starts with the expected column."""
    with urllib.request.urlopen(url, timeout=timeout) as r:
        ctype = r.headers.get("Content-Type", "")
        body = r.read().decode("utf-8", "replace")
    first = body.split("\n", 1)[0]
    if "html" in ctype.lower() or not first.startswith(must_start):
        raise RuntimeError(f"{url}: not the expected TSV "
                           f"(Content-Type {ctype!r}, header {first[:40]!r})")
    return body


def sdrf(acc):
    url = f"{BS}/files/{acc}/{urllib.parse.quote(acc)}.sdrf.txt"
    body = tsv_body(url, "Source Name")
    return list(csv.DictReader(body.splitlines(), delimiter="\t"))


def ena_link(acc):
    with urllib.request.urlopen(f"{BS}/api/v1/studies/{acc}", timeout=60) as r:
        study = json.loads(r.read())
    links = []
    for item in study["section"].get("links") or []:
        links.extend(item if isinstance(item, list) else [item])
    return next((l["url"] for l in links
                 if any(a["name"] == "Type" and a["value"] == "ENA"
                        for a in l.get("attributes") or [])), None)


def ena_runs(study_acc):
    """200 with a header row and nothing under it is ENA's answer for a study with
    no runs. It is an empty result, not an error, and `rows[0]` is an IndexError."""
    fields = ("run_accession,sample_title,library_layout,read_count,"
              "fastq_ftp,fastq_bytes,fastq_md5,submitted_ftp,submitted_bytes")
    url = f"{ENA}?accession={study_acc}&result=read_run&format=tsv&fields={fields}"
    tsv = tsv_body(url, "run_accession")
    # ENA does not promise a row order — sort, or "the first run" moves between calls.
    return sorted(csv.DictReader(tsv.splitlines(), delimiter="\t"),
                  key=lambda x: x["run_accession"])


def reads(run):
    """`fastq_*` is empty when ENA never normalised the submission; the bytes are
    then only under `submitted_*`. int("") is a ValueError that kills the budget."""
    for f, b in (("fastq_ftp", "fastq_bytes"), ("submitted_ftp", "submitted_bytes")):
        if run.get(f) and run.get(b):
            return ([f"https://{u}" for u in run[f].split(";")],
                    [int(x) for x in run[b].split(";")], f.split("_")[0])
    return [], [], None


for ACC in ("E-MTAB-17485", "E-MTAB-17510", "E-ERAD-0", "E-GEOD-129166"):
    rows = sdrf(ACC)
    run_col = col(rows[0], "Comment[ENA_RUN]")
    org_col = col(rows[0], "Characteristics[organism]")
    factors = cols_like(rows[0], "FactorValue")
    runs = {r[run_col] for r in rows} if run_col else set()

    print(f"{ACC}  {len(rows)} SDRF rows")
    print(f"  run column     {run_col!r}")
    print(f"  organism col   {org_col!r}")
    print(f"  factor columns {[c for c in factors]}")
    print(f"  runs in SDRF   {len(runs)}"
          + ("" if run_col else "   <- no run column in the SDRF; check the ENA link"))

    study = ena_link(ACC)
    if not study:
        arr = col(rows[0], "Array Design REF")
        verdict = ("no run column and no ENA link — hybridisations, not runs; "
                   f"array {rows[0].get(arr)}") if not run_col else \
                  "runs named in the SDRF but no ENA link in the record"
        print(f"  {verdict}\n")
        continue

    got = ena_runs(study)
    print(f"  ENA {study:12} {len(got)} runs")
    if not got:
        print("    ENA returned an empty table for a study the record links to\n")
        continue
    missing = runs - {r["run_accession"] for r in got}
    if missing:
        print(f"    in SDRF but NOT in ENA: {sorted(missing)}")
    urls, sizes, src = reads(got[0])
    total = sum(sum(reads(r)[1]) for r in got)
    print(f"    first run {got[0]['run_accession']}  {got[0]['library_layout']}  "
          f"reads via {src}  {sum(sizes) / 1e9:.2f} GB")
    print(f"    {urls[0] if urls else '-'}")
    print(f"    {total / 1e9:.1f} GB across {len(got)} runs\n")
```

Printed 2026-08-19, and re-run 2026-12-14 with the same counts:

```
E-MTAB-17485  24 SDRF rows
  run column     'Comment[ENA_RUN]'
  organism col   'Characteristics[organism]'
  factor columns ['Factor Value[rna interference]']
  runs in SDRF   12
  ENA ERP203237    12 runs
    first run ERR17675096  PAIRED  reads via fastq  1.40 GB
    https://ftp.sra.ebi.ac.uk/vol1/fastq/ERR176/096/ERR17675096/ERR17675096_1.fastq.gz
    18.3 GB across 12 runs

E-MTAB-17510  55 SDRF rows
  run column     'Comment[ENA_RUN]'
  organism col   'Characteristics[organism]'
  factor columns ['Factor Value[age]']
  runs in SDRF   15
  ENA ERP203682    14 runs
    in SDRF but NOT in ENA: ['ERR17716994']
    first run ERR17716992  PAIRED  reads via submitted  0.00 GB
    https://ftp.sra.ebi.ac.uk/vol1/run/ERR177/ERR17716992/105488-007-006_S19_L003_I1_001.fastq.gz
    405.8 GB across 14 runs

E-ERAD-0  12 SDRF rows
  run column     'Comment [ENA_RUN]'
  organism col   'Characteristics[Organism]'
  factor columns ['FactorValue [phenotype]']
  runs in SDRF   6
  ENA ERP000486    0 runs
    ENA returned an empty table for a study the record links to

E-GEOD-129166  212 SDRF rows
  run column     None
  organism col   'Characteristics[organism]'
  factor columns ['Factor Value[organism part]', 'Factor Value[clinical information]', 'Factor Value[clinical history]']
  runs in SDRF   0   <- no run column in the SDRF; check the ENA link
  no run column and no ENA link — hybridisations, not runs; array A-AFFY-44
```

Five things this establishes. The first four are why the four accessions are there:
each breaks a step that works on `E-MTAB-17485`.

**BioStudies holds metadata and processed files. Raw reads are in ENA.** The record's
`section.links` entry with `Type` of `ENA` carries the study accession — `ERP203237`
here — and the ENA Portal API turns that into per-run FASTQ URLs with byte counts, read
counts and MD5s. `E-MTAB-17485` is 2.5 MB in BioStudies and 18.3 GB of FASTQ in ENA.
Budget before fetching anything — but budget from whichever of `fastq_bytes` and
`submitted_bytes` is populated.

**`fastq_*` is empty whenever ENA never normalised the submission.** Every one of the
14 runs in `ERP203682` — the mouse companion `E-MTAB-17510`, named two paragraphs down
— has empty `fastq_ftp`, `fastq_bytes` and `fastq_md5` and `read_count` of `0`. Its
405.8 GB sits under `submitted_ftp`/`submitted_bytes` in the submitter's own filenames.
`[int(b) for b in r["fastq_bytes"].split(";")]` raises `ValueError: invalid literal for
int() with base 10: ''` on it, and a study cited alongside `E-MTAB-17485` in the same
paper is where that happens.

**An ENA link in the record does not mean ENA has the runs.** `E-ERAD-0` links to
`ERP000486`; the Portal API answers HTTP 200 with a header row and no data, for
`result=read_run`, `result=analysis`, and the `search` endpoint alike. And the reverse
gap exists too: `E-MTAB-17510`'s SDRF names 15 runs, ENA returns 14, and `ERR17716994`
is in neither ENA's study listing nor its own run query. Reconcile the two lists and
say which one you are counting.

**`Comment[FASTQ_URI]` in the SDRF is not reliable.** Checked across five ArrayExpress
studies on 2026-08-17: two of five had first URIs that 404'd (`E-MTAB-17485`,
`E-MTAB-17510` — both missing the path separator after `fastq`), three resolved
(`E-MTAB-14722`, `E-MTAB-13907`, `E-MTAB-11524`), and the working ones use two different
ENA layouts (`/vol1/fastq/` for ENA-normalised reads, `/vol1/run/` for submitted
filenames). Treat the column as a hint, verify with a HEAD request, and resolve through
the ENA Portal API when it fails. The run accession itself was correct in every case.

**The SDRF has one row per data file, not per sample — but not two rows per run.**
`E-MTAB-17485` is 24 rows over 12 paired-end runs, and it is tempting to read that as
"paired-end, so double". `E-MTAB-17510` is 55 rows over 15 runs — three or four rows
each — from 10 `Source Name` values. Deduplicate on the run column; do not divide.

The `E-MTAB-17485` design read off the SDRF: 12 human dermal lymphatic endothelial cell
samples, paired-end, three arms of four (`Control`, `cMAF_OE`, `IL33_OE`) under a single
`rna interference` factor. Its companion `E-MTAB-17510` is the mouse single-cell arm of
the same study — worth stating precisely, because the paper's abstract describes human
*and* mouse work and `E-MTAB-17485` alone is human bulk RNA-seq. Human plus mouse means
both accessions.

## What this does not cover

- **Submitting data.** Deposition goes through the BioStudies submission tool and needs
  an account. This skill is read-only.
- **Embargoed studies.** A private deposit 404s on `/studies` exactly like a nonexistent
  one, so this skill cannot distinguish "no such accession" from "not released yet", and
  there is no anonymous route to an unreleased record. If a paper cites an accession that
  404s, ask the authors rather than concluding the data does not exist. What it must not
  do is ask `/files`, which answers 200 with an empty list for both cases.
- **Cross-archive resolution.** A `GSE*` that was never mirrored is not here and never
  will be; go to GEO. Proteomics goes to PRIDE and metabolomics to MetaboLights —
  neither is a BioStudies collection, and asking for them by that name returns a silent
  zero. EM is the exception that looks like the rule: `BioImages-EMPIAR` *is* a
  collection here and its 3,187 `EMPIAR-*` records resolve, but every one of them
  declares **zero files**, because it is a metadata stub and the image stacks live in
  EMPIAR proper. The `/empiar/search` path returns zero — the collection is spelled
  `BioImages-EMPIAR`.
- **Reanalysis.** What you get is what the submitter uploaded. Processed files use the
  submitter's pipeline, genome build and normalisation, none of which are harmonised
  across studies, and a study's processed table may not cover its whole design.

## Try it

Checks the response *shape*, not just reachability. Public data, no account, no key.

**Data** — ArrayExpress accession `E-MTAB-17485`, a 2026 bulk RNA-seq study of human
dermal lymphatic endothelial cells from an age-associated cardiac lymphatic project,
resolved by the BioStudies study endpoint:

    https://www.ebi.ac.uk/biostudies/api/v1/studies/E-MTAB-17485

plus `S-BIAD1500`, a BioImages deposit whose single declared file is a zipped folder:

    https://www.ebi.ac.uk/biostudies/api/v1/studies/S-BIAD1500

and `S-BSST717`, an uncollected deposit whose only file carries accents and a comma in
its path — the download the last check actually fetches:

    https://www.ebi.ac.uk/biostudies/api/v1/studies/S-BSST717

BioStudies records are openly available from EMBL-EBI with no account or licence
acceptance; individual submissions carry the submitter's terms, and both of these are
public. `E-MTAB-17485` is here because it exercises every structural trap at once —
nested subsection lists, a repeated attribute name, protocols as sibling sections, and
raw data held in ENA rather than here. The rest of the accessions below are here because
each one broke a technique that worked on it. Last confirmed reachable 2026-12-14.

```python
import csv, json, os, re, tempfile, urllib.error, urllib.parse, urllib.request

API = "https://www.ebi.ac.uk/biostudies/api/v1"
FILES = "https://www.ebi.ac.uk/biostudies/files"       # NOT under /api/v1/
ACC = "E-MTAB-17485"


def retry(call, tries=3):
    """Retry transport failures, never HTTP answers. Several checks below assert on
    a 404, so an HTTPError is a result and is re-raised at once; a reset or a
    timeout is not a result, and one dropped connection should not read as this
    skill being wrong. EMBL-EBI's file routes drop a connection now and then.
    """
    for n in range(tries):
        try:
            return call()
        except urllib.error.HTTPError:
            raise
        except OSError:
            if n == tries - 1:
                raise


def j(url, timeout=90):
    def once():
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return json.loads(r.read())
    return retry(once)


def flatten(container):
    out = []
    for item in container or []:
        out.extend(item if isinstance(item, list) else [item])
    return out


def attrs(node):
    out = {}
    for a in node.get("attributes") or []:
        out.setdefault(a["name"], []).append(a.get("value"))
    return out


def walk(sec, path=()):
    here = path + (sec.get("type") or "?",)
    yield here, sec
    for child in flatten(sec.get("subsections")):
        yield from walk(child, here)


def key(c):
    return re.sub(r"\s+", "", c).lower()


study = j(f"{API}/studies/{ACC}")
root = study["section"]

# 1. Envelope. Metadata is NOT flat -- there is a `section`, and no `title` key.
if not (set(study) == {"accno", "attributes", "section", "type"}): raise AssertionError(sorted(study))
if not (study["accno"] == ACC): raise AssertionError
if not ("title" not in study and "organism" not in study): raise AssertionError

# 2. The collection is a top-level attribute, not a field and not in the section.
if not (attrs(study)["AttachTo"] == ["ArrayExpress"]): raise AssertionError

# 3. The container trap: subsections/files/links elements are objects OR lists.
if not (any(isinstance(x, list) for x in root["subsections"])): raise AssertionError("nesting changed")
if not (all(isinstance(x, list) for x in root["links"])): raise AssertionError

tree = list(walk(root))
if not (tree[0][0] == ("Study",)): raise AssertionError
prot = [s for p, s in walk(root) if s["type"] == "Protocols"]
chars = [s for p, s in walk(root) if s["type"] == "Source Characteristics"]
if not (prot and chars): raise AssertionError("expected Protocols and Source Characteristics sections")

# 4. Organism is on a nested section, not the envelope.
if not (attrs(chars[0])["Organism"] == attrs(root)["Organism"]): raise AssertionError

# 5. The file list agrees with the info endpoint, and honours pagination.
info = j(f"{API}/studies/{ACC}/info")
fl = j(f"{API}/studies/{ACC}/files?limit=1000")
if not (fl["pagination"]["total"] == info["files"] == len(fl["items"])): raise AssertionError
if not ({i["path"] for i in fl["items"]} >= {f"{ACC}.idf.txt", f"{ACC}.sdrf.txt"}): raise AssertionError

# --- counter-examples: every one of these broke a technique that worked on ACC ---

# 6. Title is on the ENVELOPE for a bare S-BSST deposit and in the SECTION for a
#    BioModels one. Reading only `section.attributes` writes a null title.
bsst = j(f"{API}/studies/S-BSST1")
if not (attrs(bsst).get("Title")): raise AssertionError("S-BSST1 carries Title at top level")
if not ("Title" not in attrs(bsst["section"])): raise AssertionError("S-BSST1 has no section Title")
model = j(f"{API}/studies/MODEL6614879888")
if not ("Title" not in attrs(model) and attrs(model["section"])["Title"]): raise AssertionError
# ReleaseDate is not guaranteed at all.
if not ("ReleaseDate" not in attrs(j(f"{API}/studies/S-SCDT-EMBOJ-2018-99599"))): raise AssertionError

# 7. /info and /files answer 200 for an accession that does not exist. Only
#    /studies 404s, so a typo reads as a released study holding no data.
for dead in ("E-MTAB-99999999", "e-mtab-17485"):
    try:
        j(f"{API}/studies/{dead}")
        raise AssertionError(f"{dead} should 404")
    except urllib.error.HTTPError as e:
        if not (e.code == 404): raise AssertionError
    if not (j(f"{API}/studies/{dead}/info") == {}): raise AssertionError("/info no longer returns {}")
    if not (j(f"{API}/studies/{dead}/files")["pagination"]["total"] == 0): raise AssertionError

# 8. isDirectory "true" is a ZIPPED FOLDER holding the deposit's data, not a
#    listing artefact. S-BIAD1500 declares one file and it is exactly that, so
#    `if isDirectory == "true": continue` harvests the study down to nothing.
one = j(f"{API}/studies/S-BIAD1500/files?limit=1000")
if not (one["pagination"]["total"] == 1): raise AssertionError
if not (one["items"][0]["isDirectory"] == "true" and one["items"][0]["Size"] > 0): raise AssertionError
if not ([i for i in one["items"] if i["isDirectory"] == "false"] == []): raise AssertionError

# 9. `offset` is floored to a multiple of `limit`. So offset == total is NOT past
#    the end — flooring moves it back into the final partial page — while an offset
#    a full page beyond really is, and answers empty. An empty page is a sound
#    terminator; an unaligned offset is the thing that silently re-serves a page.
big = j(f"{API}/studies/S-BIAD1069/info")["files"]
if not (big > 1_000_000): raise AssertionError
tail = j(f"{API}/studies/S-BIAD1069/files?limit=1000&offset={big}")["items"]
if not (len(tail) == big % 1000): raise AssertionError("offset==total should floor into the final page")
if not (j(f"{API}/studies/S-BIAD1069/files?limit=1000&offset={big + 1000}")["items"] == []):
    raise AssertionError
# unaligned offsets re-serve the page they fall inside, with HTTP 200
first = j(f"{API}/studies/S-BIAD1069/files?limit=1000&offset=0")["items"]
if not (j(f"{API}/studies/S-BIAD1069/files?limit=1000&offset=999")["items"] == first): raise AssertionError

# 10. MAGE-TAB column names are not stable, and most of ArrayExpress has no runs.
#     An HTML page served with 200 must not read as a table with no run column, so
#     both TSV fetches check the content type and the first header cell.
def tsv(url, must_start, timeout=120):
    def once():
        with urllib.request.urlopen(url, timeout=timeout) as r:
            ctype = r.headers.get("Content-Type", "")
            body = r.read().decode("utf-8", "replace")
        first = body.split("\n", 1)[0]
        if not ("html" not in ctype.lower() and first.startswith(must_start)):
            raise AssertionError(f"{url}: not the expected TSV ({ctype!r}, {first[:40]!r})")
        return list(csv.DictReader(body.splitlines(), delimiter="\t"))
    return retry(once)


def sdrf(acc):
    return tsv(f"https://www.ebi.ac.uk/biostudies/files/{acc}/{acc}.sdrf.txt",
               "Source Name")

erad, geod = sdrf("E-ERAD-0")[0], sdrf("E-GEOD-129166")[0]
if not ("Comment[ENA_RUN]" not in erad and "Comment [ENA_RUN]" in erad): raise AssertionError
if not ("FactorValue [phenotype]" in erad and "Characteristics[Organism]" in erad): raise AssertionError
if not (not [c for c in geod if key(c) == key("Comment[ENA_RUN]")]): raise AssertionError("array study")
if not (any(key(c) == key("Comment[ENA_RUN]") for c in sdrf(ACC)[0])): raise AssertionError

# 11. ENA's fastq_* columns are empty when the submission was never normalised;
#     the bytes are only under submitted_*. int("") kills a byte budget.
ENA = "https://www.ebi.ac.uk/ena/portal/api/filereport"
def runs(study_acc):
    return tsv(f"{ENA}?accession={study_acc}&result=read_run&format=tsv&fields="
               "run_accession,fastq_bytes,submitted_bytes", "run_accession")

ena_ids = [l["url"] for l in flatten(root["links"])
           if any(a["name"] == "Type" and a["value"] == "ENA"
                  for a in l.get("attributes") or [])]
if not (ena_ids == ["ERP203237"]): raise AssertionError(f"{ACC} links to ENA {ena_ids}, not ERP203237")
human = runs(ena_ids[0])                   # E-MTAB-17485's own ENA study, from its link
if not (human and all(r["fastq_bytes"] for r in human)): raise AssertionError("ERP203237 lost its fastq_*")
if not ({r["run_accession"] for r in human} == {
    r[c] for r in sdrf(ACC) for c in r if key(c) == key("Comment[ENA_RUN]")}):
    raise AssertionError("SDRF runs and ENA runs disagree for E-MTAB-17485")
mouse = runs("ERP203682")
if not (mouse and all(not r["fastq_bytes"] for r in mouse)):
    raise AssertionError("fastq_* filled in upstream")
if not (all(r["submitted_bytes"] for r in mouse)): raise AssertionError
if not (runs("ERP000486") == []): raise AssertionError("ENA: 200 and a header row is an empty result")

# 12. Collections nest. /bioimages is a strict superset of the S-BIAD deposits.
def collect(q, prefix="", **extra):
    """Page a search to its end. A repeated accession fails, and when the first
    page says the total is exact, the collected set must be exactly that size."""
    got, page, first = set(), 1, None
    while True:
        qs = urllib.parse.urlencode({"query": q, "pageSize": 1000, "page": page, **extra})
        d = j(f"{API}{prefix}/search?{qs}")
        first = first or d
        if not d["hits"]:
            break
        for h in d["hits"]:
            if not (h["accession"] not in got): raise AssertionError(f"{q!r}: {h['accession']} served twice")
            got.add(h["accession"])
        page += 1
    if first["isTotalHitsExact"]:
        if not (len(got) == first["totalHits"]):
            raise AssertionError(f"{q!r}: collected {len(got)} of an exact {first['totalHits']}")
    return first, got


def hits(q, coll="arrayexpress"):
    return collect(q, f"/{coll}")

def total(q, coll):
    d = j(f"{API}/{coll}/search?" + urllib.parse.urlencode({"query": q, "pageSize": 1}))
    if not (d["isTotalHitsExact"]): raise AssertionError(q)
    return d["totalHits"]

bioimages = total("*:*", "bioimages")
biad = total("accession:S-BIAD*", "bioimages")
empiar = total("*:*", "BioImages-EMPIAR")
if not (0 < biad < bioimages and empiar > biad): raise AssertionError("EMPIAR outnumbers the S-BIAD deposits")
if not (total("*:*", "JCB") == total("accession:S-JCBD*", "bioimages")): raise AssertionError

# 13. Space-separated terms are OR. Confirm AND is a strict subset.
d_or, s_or = hits("cardiac lymphatic")
d_and, s_and = hits("cardiac AND lymphatic")
d_ph, s_ph = hits('"cardiac lymphatic"')
if not (s_ph <= s_and <= s_or): raise AssertionError("phrase ⊆ AND ⊆ OR no longer holds")
if not (len(s_and) < len(s_or)): raise AssertionError
if not (ACC in s_and and ACC in s_ph): raise AssertionError

# 14. An unknown collection is a silent zero, never an error.
_, s_bad = hits("cardiac AND lymphatic", coll="array-express")
if not (s_bad == set()): raise AssertionError

# 15. The two collection filters are DIFFERENT parameters -- a path prefix and a
#     query parameter -- and a test that passes `collection=` to a function whose
#     own path argument is also called `collection` sends the path form twice and
#     reports agreement it never measured. Page both, and keep a positive control
#     so "the parameter is being ignored" cannot read as "the two forms agree".
def est(q, prefix="", **extra):
    qs = urllib.parse.urlencode({"query": q, "pageSize": 1, **extra})
    return j(f"{API}{prefix}/search?{qs}")["totalHits"]

_, by_param = collect("cardiac lymphatic", collection="ArrayExpress")
if not (by_param == s_or):
    raise AssertionError("the path prefix and ?collection= no longer return the same set")
bogus, s_bogus = collect("cardiac AND lymphatic", collection="not-a-collection")
if not (s_bogus == set() and bogus["isTotalHitsExact"]):
    raise AssertionError("?collection= stopped scoping — a nonsense value should return zero")
# The unscoped control compares SETS, not estimates: an estimate can sit lower for
# the larger set, which is how an estimate comparison passes or fails by accident.
_, s_all = collect("cardiac AND lymphatic")
_, s_param_and = collect("cardiac AND lymphatic", collection="ArrayExpress")
if not (ACC in s_param_and):
    raise AssertionError("?collection= lost the known record — an empty set is no control")
if not (s_param_and == s_and):
    raise AssertionError("?collection= and the path prefix disagree on the AND query")
if not (s_param_and < s_all): raise AssertionError("?collection= is not narrowing the whole archive")
est_path, est_param = est("cardiac lymphatic", "/arrayexpress"), est("cardiac lymphatic", collection="ArrayExpress")

# 16. The documented download route serves bytes, and the declared `Size` is what
#     checks it. S-BSST717's only file has a comma and accents in its path, which is
#     the case that broke once already, so fetch that one. Either route satisfies the
#     invariant; which one answered is an observation, not a requirement.
PDF_NAME = ("PEREIRA, Ricardo Aparecido. Efeitos do tratamento do extrato metanólico "
            "de Baccharis dracunculifolia sobre alterações bioquímicas e histológicas "
            "de um modelo animal de diabetes..pdf")
rec = j(f"{API}/studies/S-BSST717")
if not (rec["accno"] == "S-BSST717"): raise AssertionError(rec.get("accno"))
if not (attrs(rec)["Title"][0].startswith("Efeitos do tratamento do extrato metanólico")):
    raise AssertionError
listing = j(f"{API}/studies/S-BSST717/files?limit=10")["items"]
pdf = [i for i in listing if i["path"] == PDF_NAME and i.get("file_owner") == "S-BSST717"]
if not (len(pdf) == 1):
    raise AssertionError(f"the accented PDF is not listed once under S-BSST717: {listing}")
pdf = pdf[0]
quoted = urllib.parse.quote(pdf["path"])
mirror = j(f"{API}/studies/S-BSST717/info")["httpLink"]
served, got = None, None
with tempfile.TemporaryDirectory() as tmp:
    dest = os.path.join(tmp, "probe.bin")
    for label, url in (("api", f"{FILES}/S-BSST717/{quoted}"),
                       ("mirror", f"{mirror}/Files/{quoted}")):
        try:
            retry(lambda u=url: urllib.request.urlretrieve(u, dest))
        except OSError:
            continue                          # including a 404 on this route
        with open(dest, "rb") as fh:
            magic = fh.read(5)
        served, got = label, os.path.getsize(dest)
        break
if not (served): raise AssertionError("neither route served S-BSST717 — suspect the network before the skill")
if not (got == pdf["Size"]): raise AssertionError(f"fetched {got} B against a declared {pdf['Size']} B")
if not (magic == b"%PDF-"): raise AssertionError(f"the fetched bytes are not a PDF: {magic!r}")

print("accession      :", study["accno"], "| envelope keys:", sorted(study))
print("collection     :", attrs(study)["AttachTo"][0])
print("title          :", attrs(root)["Title"][0][:62])
print("organism       :", attrs(chars[0])["Organism"], "| assay:", attrs(root)["Study type"])
print("sections       :", len(tree), "in", len({p for p, _ in tree}), "distinct paths")
print("section types  :", sorted({s["type"] for _, s in tree}))
print("protocols      :", len(prot))
print("files          :", info["files"], "|", sorted(i["path"] for i in fl["items"]))
print("bytes          :", f'{sum(i["Size"] for i in fl["items"]):,}')
print("ena link       :", [l["url"] for l in flatten(root["links"])])
print()
print("S-BSST1 title on envelope    :", attrs(bsst)["Title"][0][:44])
print("dead accession /files total  :", j(f"{API}/studies/E-MTAB-99999999/files")["pagination"]["total"],
      "with /info", j(f"{API}/studies/E-MTAB-99999999/info"))
print("S-BIAD1500 declares          :", one["pagination"]["total"], "file, isDirectory =",
      one["items"][0]["isDirectory"], f'({one["items"][0]["Size"]:,} B)')
print("S-BIAD1069 files             :", f"{big:,}", "| offset=total floors into the"
      f" final page ({len(tail)} items); one page further is empty")
print("E-ERAD-0 run column          : 'Comment [ENA_RUN]'  (spaced, and no bare form)")
print("E-GEOD-129166 run column     : absent — array study, no ENA link")
print("ERP203682 fastq_bytes        :", {r["fastq_bytes"] for r in mouse},
      "-> reads only under submitted_*")
print("ERP000486 runs               :", len(runs("ERP000486")), "(200, header row only)")
print("ERP203237 runs               :", len(human), "fastq_* filled, matching the SDRF")
print()
print("bioimages scope              :", bioimages, "=", biad, "S-BIAD +", empiar,
      "EMPIAR +", total("*:*", "JCB"), "JCB + others")
print("search 'cardiac lymphatic'   :", len(s_or), "records (OR); totalHits said",
      d_or["totalHits"], "exact =", d_or["isTotalHitsExact"])
print("search 'cardiac AND …'       :", len(s_and), "records; totalHits said",
      d_and["totalHits"], "exact =", d_and["isTotalHitsExact"])
print('search \'"cardiac lymphatic"\' :', len(s_ph), "records ->", sorted(s_ph))
print("bad collection name          :", len(s_bad), "records, HTTP 200")
print("collection filter, two forms :", len(s_or), "records by path prefix,",
      len(by_param), "by ?collection= — same set;",
      f"estimates {est_path} and {est_param}")
print("S-BSST717 accented path      :", f"{got:,}", "B via the", served, "route,",
      "declared", f"{pdf['Size']:,}")
```

**Expect**

Invariants — true regardless of what upstream releases next, so a failure means this
skill is wrong rather than stale:

- The envelope has exactly `accno`, `attributes`, `section`, `type`. There is **no**
  top-level `title` or `organism`. Code that reads `study["title"]` is the mistake this
  asserts against.
- The collection is a top-level `attributes` entry named `AttachTo`, not a field and not
  in the section.
- At least one element of `section["subsections"]` is a **list**, and every element of
  `section["links"]` is a list. This is the container trap, and it is what a traversal
  written for a uniform tree fails on.
- Organism resolves identically from the Study section and from the nested
  `Source Characteristics` section — the traversal reaches the right node.
- `pagination.total` from `/files` equals `files` from `/info` equals the number of items
  returned when `limit=1000`. If these diverge, the file list is being truncated.
- Space-separated terms are OR — `"cardiac lymphatic"` ⊆ `cardiac AND lymphatic` ⊆
  `cardiac lymphatic`, with the AND set strictly smaller.
- An unknown collection name returns HTTP 200 and zero hits, not an error.

Counter-examples, added 2026-08-19 after each of them broke a step that `E-MTAB-17485`
passes. They are assertions so the simplification cannot come back:

- **`Title` moves between the envelope and the Study section.** `S-BSST1` has it only on
  the envelope; `MODEL6614879888` only in the section; `S-SCDT-EMBOJ-2018-99599` has no
  `ReleaseDate` at all. Reading one place writes `"title": null` for a whole collection.
- **`/info` and `/files` answer 200 for an accession that does not exist** — `{}` and an
  empty list with `total: 0`. Only `/studies` 404s. A file-count pipeline reports a typo
  as a released study with no data.
- **`isDirectory: "true"` is a zipped folder holding the deposit.** `S-BIAD1500` declares
  one file and that file is one, so filtering the flag out harvests the study to nothing
  and reports success.
- **`offset` is floored to a multiple of `limit`.** `S-BIAD1069` declares 2,357,571 files
  and `offset=2357571` returns 571 of them — the final partial page, arrived at by
  flooring, not a repeat of it. One page further is empty, so an empty page is a sound
  terminator; the unaligned offset is what silently re-serves a page.
- **MAGE-TAB column names are not stable, and a run column is often absent.**
  `E-ERAD-0` spells it `Comment [ENA_RUN]`, `FactorValue [phenotype]` and
  `Characteristics[Organism]`; `E-GEOD-129166` has no run column and no ENA link. Absent
  often, but not predictable from the accession family — plenty of `E-GEOD-*` imports are
  sequencing studies that do carry runs, so the assertion is about this record, not about
  the prefix.
- **ENA's `fastq_*` columns are empty when the submission was never normalised**
  (`ERP203682`), and an ENA link in the record does not mean ENA has runs (`ERP000486`
  answers 200 with a header row and nothing else). `ERP203237`, `E-MTAB-17485`'s own
  study, is the positive control: its runs carry `fastq_*` and match the SDRF's run
  column exactly.
- **An HTML page is never read as a table.** Both TSV fetches check the content type
  and the first header cell (`Source Name` for an SDRF, `run_accession` for ENA), so an
  error page served with 200 fails instead of reading as "no run column" or "no runs".
- **Collections nest.** `/bioimages` is a strict superset of the `S-BIAD*` deposits, and
  the `EMPIAR-*` sub-collection alone outnumbers them.
- **The path prefix and `?collection=` select the same set.** Paged to exhaustion they
  agree exactly — every pager refuses a repeated accession and, when the first page
  calls its total exact, must collect exactly that many — while a nonsense `?collection=`
  value returns zero and the unscoped archive returns a strict superset — the two controls that keep "the parameter is ignored"
  from passing as "the forms agree". Their `totalHits` estimates are *not* asserted to
  match, because they do not.
- **The declared `Size` is what proves a download.** Fetching `S-BSST717`'s only file —
  a path with a comma and accents, the case that broke once — returns exactly the bytes
  the listing declares, and they start with `%PDF-`. The file is selected by its exact
  name and owning accession, and the record itself is fetched to confirm it is
  `S-BSST717`. Which of the two routes served it is an observation, not a
  requirement.

Observed 2026-12-14 — these move as studies are released, so a mismatch is drift to
investigate, not a bug:

```
accession      : E-MTAB-17485 | envelope keys: ['accno', 'attributes', 'section', 'type']
collection     : ArrayExpress
title          : Age-Associated Loss of Lymphatic Vessels Promotes Cardiac Infl
organism       : ['Homo sapiens'] | assay: ['RNA-seq of coding RNA']
sections       : 20 in 12 distinct paths
section types  : ['Assays and Data', 'Author', 'Experimental Factors', 'Factors Table', 'MAGE-TAB Files', 'MINSEQE Score', 'Organization', 'Processed Data', 'Protocols', 'Samples', 'Source Characteristics', 'Study']
protocols      : 7
files          : 3 | ['DESeq2_DEG_analysis_filter50Reads.tsv', 'E-MTAB-17485.idf.txt', 'E-MTAB-17485.sdrf.txt']
bytes          : 2,504,429
ena link       : ['ERP203237']

S-BSST1 title on envelope    : Longitudinal assessment of sputum microbiome
dead accession /files total  : 0 with /info {}
S-BIAD1500 declares          : 1 file, isDirectory = true (329,519 B)
S-BIAD1069 files             : 2,357,571 | offset=total floors into the final page (571 items); one page further is empty
E-ERAD-0 run column          : 'Comment [ENA_RUN]'  (spaced, and no bare form)
E-GEOD-129166 run column     : absent — array study, no ENA link
ERP203682 fastq_bytes        : {''} -> reads only under submitted_*
ERP000486 runs               : 0 (200, header row only)
ERP203237 runs               : 12 fastq_* filled, matching the SDRF

bioimages scope              : 5402 = 1595 S-BIAD + 3187 EMPIAR + 424 JCB + others
search 'cardiac lymphatic'   : 1414 records (OR); totalHits said 1413 exact = False
search 'cardiac AND …'       : 10 records; totalHits said 10 exact = True
search '"cardiac lymphatic"' : 2 records -> ['E-MTAB-17485', 'E-MTAB-17510']
bad collection name          : 0 records, HTTP 200
collection filter, two forms : 1414 records by path prefix, 1414 by ?collection= — same set; estimates 1411 and 1002
S-BSST717 accented path      : 1,531,202 B via the api route, declared 1,531,202
```

The two `"cardiac lymphatic"` phrase hits are the human bulk and mouse single-cell arms
of the same study. New deposits will join that set.

## Sources

- BioStudies — https://www.ebi.ac.uk/biostudies/
- API — https://www.ebi.ac.uk/biostudies/help#api
- ArrayExpress collection — https://www.ebi.ac.uk/biostudies/arrayexpress
- FTP mirror — https://ftp.ebi.ac.uk/pub/databases/biostudies/
- ENA Portal API, for the raw reads — https://www.ebi.ac.uk/ena/portal/api/
- Sarkans et al. (2021) *Nucleic Acids Research* 49, D1507-D1512 — https://doi.org/10.1093/nar/gkaa1062
- Athar et al. (2026) *Journal of Molecular Biology* — https://doi.org/10.1016/j.jmb.2026.169874
- Athar et al. (2019) *Nucleic Acids Research* 47, D711-D715 — https://doi.org/10.1093/nar/gky964
- Rayner et al. (2006) *BMC Bioinformatics* 7, 489, the MAGE-TAB format — https://doi.org/10.1186/1471-2105-7-489

BioStudies is operated by EMBL-EBI. Individual submissions carry their submitters' terms
and citation requests, and the record's own publication references are in the IDF —
cite the depositing study, not just the archive, when you use someone's data.
