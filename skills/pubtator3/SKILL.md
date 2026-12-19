---
name: pubtator3
description: Retrieve PubTator 3's normalised gene, disease, chemical, variant, species and cell-line annotations across 36 million PubMed abstracts and 6.3 million full texts, plus mined relations with publication counts — resolve a name to an entity id, rank what the literature associates with it, pull per-paper annotations with offsets. Annotations are US public domain; the article text is not.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [pubtator, ncbi, literature-mining, relation-extraction, public-data]
covers: [gene, disease, chemical, variant, species, cell line, literature mining, text mining, named entity recognition, relation extraction, entity normalisation, pubmed, pmc, abstracts, full text, mesh, ncbi gene, dbsnp, rs id, gene disease association, drug target, mechanism, target triage, co-occurrence, publication counts, bioc, biocjson, offsets, knowledge discovery]
papers: [PMID:38572754, PMID:39982792]
access: [open]
datasets: ['https://www.ncbi.nlm.nih.gov/research/pubtator3-api/entity/autocomplete/?query=SIRT3&limit=3', 'https://www.ncbi.nlm.nih.gov/research/pubtator3-api/relations?e1=%40GENE_SIRT3', 'https://www.ncbi.nlm.nih.gov/research/pubtator3-api/publications/export/biocjson?pmids=28483577']
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: PubTator3 API as served on 2026-12-19 — FTP README dated 2026-12-17 rebuild / Python 3.12 stdlib urllib and json / curl 8.x
  executed: 7
  unverified: 0
---

# PubTator 3

PubTator 3 is NCBI's entity-annotation and relation-extraction layer over the biomedical
literature. Where a citation search returns papers, PubTator returns **what is in them** —
genes, diseases, chemicals, variants, species and cell lines normalised to standard
identifiers, with character offsets into the text, plus relations between entities carrying
the number of publications asserting each one.

Use it to turn "read 200 abstracts about this gene" into a ranked, typed, countable answer.

**No API key, no account, no registration.** Every call below is an unauthenticated HTTPS
GET against a public endpoint.

**Two different sets of terms travel in one payload, and this matters before you store
anything.** NCBI's annotations and relations are dedicated to the public domain — the
project's own notice states PubTator3 is "a 'United States Government Work' … freely
available to the public for use", with no restriction on use or reproduction. The BioC
payloads, however, embed **the article text itself**, and PubMed abstracts are the
publishers' copyright, not NCBI's. The annotations are yours to keep and redistribute; the
abstract text wrapped around them is not. Prefer storing offsets and identifiers, and
re-fetch text when you need it rather than republishing a corpus of it.

Relation counts are **mined, not curated**. They measure how often two entities are
co-asserted in the literature, which is a popularity signal confounded by publication
volume — not evidence strength. A well-studied gene outranks a better-supported one.

The project asks for **no more than three requests per second**. Throttle explicitly; every
block below does.

## The data model

Four endpoints, all under `https://www.ncbi.nlm.nih.gov/research/pubtator3-api/`.

| Route | Gives you |
|---|---|
| `entity/autocomplete/?query=<name>&limit=<n>` | name → entity id, with its source database id |
| `relations?e1=<entity id>` | every mined relation touching that entity, with publication counts |
| `search/?text=<query>&page=<n>` | papers matching an entity or free text, paginated |
| `publications/export/biocjson?pmids=<csv>` | per-paper annotations with offsets (abstracts) |
| `publications/pmc_export/biocxml?pmcids=<csv>` | the same for open-access full text, as BioC XML |

Entity ids are prefix-coded and case-sensitive — `@GENE_`, `@DISEASE_`, `@CHEMICAL_`,
`@VARIANT_`, `@SPECIES_`, `@CELLLINE_`.

**Always resolve a name through `entity/autocomplete/`. Never construct an id by hand.** A
mistyped id is not an error — `relations?e1=@GENE_NOTAREALGENE` returns HTTP 200 with an
empty list, which is indistinguishable from a real entity that has no relations. That is the
single easiest way to get a confidently wrong answer out of this API.

## Resolve a name to an entity id

```bash
curl -s 'https://www.ncbi.nlm.nih.gov/research/pubtator3-api/entity/autocomplete/?query=SIRT3&limit=3' \
  | python3 -m json.tool
```

The response is a JSON **list**, best match first:

```json
[
  {
    "_id": "@GENE_SIRT3",
    "biotype": "gene",
    "db_id": "293615",
    "db": "ncbi_gene",
    "name": "Sirt3",
    "description": "All Species",
    "match": "Matched on name <m>Sirt3</m>"
  }
]
```

`_id` is what the other endpoints take. `db` and `db_id` tell you what it was normalised
against — here NCBI Gene 293615. A query that matches nothing returns `[]`, so check for an
empty list rather than assuming a first element exists.

Note that a gene query also surfaces `@VARIANT_` entities for that gene. Filter on
`biotype` when you want one kind.

## What the literature associates with an entity

```python
import json, time, urllib.parse, urllib.request

API = "https://www.ncbi.nlm.nih.gov/research/pubtator3-api"

def get(path, **params):
    url = f"{API}/{path}?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=60) as r:
        body = json.load(r)
    time.sleep(0.4)                      # the project asks for <= 3 requests/second
    return body

hits = get("entity/autocomplete/", query="SIRT3", limit=5)
genes = [h for h in hits if h["biotype"] == "gene"]
if not genes:
    raise SystemExit("no gene entity matched that name")
eid = genes[0]["_id"]
print("resolved to", eid, "=", genes[0]["db"], genes[0]["db_id"])

rels = get("relations", e1=eid)
print("relations:", len(rels))

# The queried entity is NOT always the `source`. Take whichever end is not it.
for r in rels[:10]:
    partner = r["target"] if r["source"] == eid else r["source"]
    print(f'{r["publications"]:>5}  {r["type"]:<20} {partner}')
```

**The trap this routes through:** you pass the entity as `e1`, so it is natural to read
`source` as "your entity" and `target` as "the partner". That is wrong. For `@GENE_SIRT3`
the entity sits in `source` for 645 of its 3067 relations and in `target` for 2423 of them —
relation direction is a property of the asserted relation, not of your query. Reading
`target` blindly gives you the entity's own name back for a fifth of the rows, and silently
mislabels the rest.

Those two counts sum to 3068, one more than the 3067 rows, because **an entity can relate to
itself**: one row is `@GENE_SIRT3 positive_correlate @GENE_SIRT3` over 4 publications. The
"take whichever end is not the query" idiom above returns the entity itself for that row,
which is the honest answer. Drop self-relations explicitly if they are noise for your
purpose, and never derive one direction by subtracting the other from the total.

Rows arrive sorted by `publications`, descending, and the tail runs down to a single
publication. Cut it somewhere — a relation backed by one paper is a co-mention, not a
finding.

The `type` vocabulary observed across SIRT3's relations is `associate`,
`positive_correlate`, `negative_correlate`, `inhibit`, `stimulate` and `interact`.

## Annotations in a specific paper

```python
import json, urllib.request

PMID = "28483577"
url = ("https://www.ncbi.nlm.nih.gov/research/pubtator3-api"
       f"/publications/export/biocjson?pmids={PMID}")
with urllib.request.urlopen(url, timeout=60) as r:
    doc = json.load(r)["PubTator3"][0]

print(doc["journal"], "|", doc["date"])

for passage in doc["passages"]:
    base = passage["offset"]                     # offsets are DOCUMENT-global
    text = passage["text"]
    for ann in passage.get("annotations", []):
        info = ann["infons"]
        if not info.get("valid"):                # mention found, not normalised
            continue
        loc = ann["locations"][0]
        local = loc["offset"] - base             # subtract the passage offset
        assert text[local:local + loc["length"]] == ann["text"]
        print(f'{info["type"]:<10} {info["identifier"]:<12} {ann["text"]}')
```

Two things here are measured, not assumed, and both bite:

- **`locations[].offset` is an offset into the whole document, not into the passage that
  carries the annotation.** In PMID 28483577 the title passage is 171 characters at offset
  0 and the abstract begins at offset 172, so slicing `passage["text"]` at a raw offset of
  200 returns `"esponses. The anti-inflamm"` instead of `"long-acting beta2-agonists"`.
  Subtract `passage["offset"]` first. The `assert` above is there to fail loudly if this
  ever changes.
- **Not every annotation is normalised.** Of the 51 annotations on that paper, 11 carry
  `"valid": false`, and 7 of those carry `"identifier": "-"` with `"normalized_id": null`.
  They are real detected mentions with no database identifier behind them. Collect
  identifiers without filtering on `valid` and `-` becomes an entity in your results.

A multi-PMID request takes a comma-separated list and returns one element of `PubTator3`
per paper, in request order.

## Find papers by entity

```python
import json, time, urllib.parse, urllib.request

API = "https://www.ncbi.nlm.nih.gov/research/pubtator3-api"

def search(text, page):
    url = f"{API}/search/?" + urllib.parse.urlencode({"text": text, "page": page})
    with urllib.request.urlopen(url, timeout=60) as r:
        body = json.load(r)
    time.sleep(0.4)
    return body

first = search("@GENE_SIRT3", 1)
print("matching papers:", first["count"], "in", first["total_pages"], "pages of",
      first["page_size"])

pmids, page = [], 1
while len(pmids) < 30:                 # stop on an EMPTY page, never on status
    body = search("@GENE_SIRT3", page)
    if not body["results"]:
        break
    pmids += [r["pmid"] for r in body["results"]]
    page += 1

print("collected", len(pmids), "pmids; first:", pmids[0])
```

Pagination is `page=<n>`, ten results per page, and there is **no deep-page cap** — the last
populated page really is `total_pages`. Past the end the API returns **HTTP 200 with an
empty `results` list**, not a 404, so a paging loop must terminate on an empty page. A loop
that only checks the status code runs forever.

`text` takes an entity id for a normalised search, or free text. Results carry a `text_hl`
field with the matched snippet marked up — that snippet is article text, so it falls under
the publisher terms noted at the top, not the public-domain dedication.

## Error paths

```bash
BASE=https://www.ncbi.nlm.nih.gov/research/pubtator3-api

for q in 'publications/export/biocjson?pmids=99999999' \
         'publications/export/biocjson?pmids=notapmid' \
         'publications/export/biocjson' \
         'relations?e1=%40GENE_NOTAREALGENE'; do
  printf '%s -> ' "$q"
  curl -s -o /tmp/pt_err.json -w '%{http_code} ' --max-time 45 "$BASE/$q"
  head -c 60 /tmp/pt_err.json; echo
  sleep 0.4
done
```

What comes back, and why each one matters:

```text
publications/export/biocjson?pmids=99999999 -> 400 {"detail":"Could not retrieve publications"}
publications/export/biocjson?pmids=notapmid -> 400 {"detail":"Could not retrieve publications"}
publications/export/biocjson                -> 400 ["pmids is a mandatory parameter."]
relations?e1=%40GENE_NOTAREALGENE           -> 200 []
```

- An unknown PMID is a **400, not a 404**, and a non-numeric one gives the *same* message —
  you cannot tell "no such paper" from "malformed id" by the response.
- The missing-parameter error is a **JSON list**, while the other errors are a JSON
  **object** with `detail`. Error payload shape is not consistent, so do not write
  `response["detail"]` on an error path without checking the type first.
- A bad entity id is the quiet one — **200 and an empty list**. Resolve ids through
  `entity/autocomplete/`, and treat an unexpectedly empty `relations` result as a suspected
  typo before you report it as a biological finding.

## Get the files

Per-entity relations and per-paper annotations both land on disk straight from the API, and
this is the route to prefer.

```python
import json, time, urllib.parse, urllib.request
from pathlib import Path

API = "https://www.ncbi.nlm.nih.gov/research/pubtator3-api"
out = Path("pubtator3_out")
out.mkdir(exist_ok=True)

def get(path, **params):
    url = f"{API}/{path}?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=60) as r:
        body = json.load(r)
    time.sleep(0.4)
    return body

eid = get("entity/autocomplete/", query="SIRT3", limit=5)[0]["_id"]

rels = get("relations", e1=eid)
(out / "sirt3_relations.json").write_text(json.dumps(rels, indent=1))

docs = get("publications/export/biocjson", pmids="28483577,32826914")["PubTator3"]
(out / "annotations.json").write_text(json.dumps(docs, indent=1))

# A flat, redistributable table: identifiers and offsets only, no article text.
rows = ["pmid\ttype\tidentifier\toffset\tlength"]
for d in docs:
    for p in d["passages"]:
        for a in p.get("annotations", []):
            if a["infons"].get("valid"):
                l = a["locations"][0]
                rows.append(f'{d["pmid"]}\t{a["infons"]["type"]}\t'
                            f'{a["infons"]["identifier"]}\t{l["offset"]}\t{l["length"]}')
(out / "annotations.tsv").write_text("\n".join(rows) + "\n")

for f in sorted(out.iterdir()):
    print(f.name, f.stat().st_size, "bytes")
```

The TSV deliberately carries identifiers and offsets and **no article text**, which keeps it
on the public-domain side of the split described at the top.

**The bulk FTP tree exists and you should usually not use it.** The project publishes the
whole annotation set at `https://ftp.ncbi.nlm.nih.gov/pub/lu/PubTator3/` as ten BioC XML
shards of roughly 18 GB each plus aggregate tables of several GB. Its README states a
monthly refresh, and the files are **overwritten in place with no version in the path** — so
a result derived from the bulk tree is not reproducible later unless you archive your own
copy and record the date you took it. For anything short of a whole-corpus study, the API is
both smaller and citable.

## Try it

**Data.** Three public endpoints, no credentials: the entity resolver for the gene symbol
`SIRT3`, its relation set, and the annotations on PMID 28483577 (Ferraro et al., *Biochim
Biophys Acta Mol Basis Dis* 2017). The annotations are US public domain; the abstract text
in the payload is the publisher's. Last confirmed reachable 2026-12-19.

**Run.**

```python
import json, time, urllib.parse, urllib.request

API = "https://www.ncbi.nlm.nih.gov/research/pubtator3-api"

def get(path, **params):
    url = f"{API}/{path}?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=60) as r:
        body = json.load(r)
    time.sleep(0.4)
    return body

# 1. resolve, never hand-construct
genes = [h for h in get("entity/autocomplete/", query="SIRT3", limit=5)
         if h["biotype"] == "gene"]
assert genes, "no gene entity matched SIRT3"
eid = genes[0]["_id"]
print("entity:", eid, "->", genes[0]["db"], genes[0]["db_id"])

# 2. relations: shape invariants
rels = get("relations", e1=eid)
assert isinstance(rels, list) and rels
assert all(set(r) == {"type", "source", "target", "publications"} for r in rels)
assert all(eid in (r["source"], r["target"]) for r in rels)
pubs = [r["publications"] for r in rels]
assert pubs == sorted(pubs, reverse=True), "no longer sorted by publication count"
as_source = sum(1 for r in rels if r["source"] == eid)
as_target = sum(1 for r in rels if r["target"] == eid)
self_rel = sum(1 for r in rels if r["source"] == r["target"] == eid)
assert as_source + as_target - self_rel == len(rels)
print(f"relations: {len(rels)}  (entity as source {as_source}, "
      f"as target {as_target}, both ends {self_rel})")
top = rels[0]
print("top relation:", top["type"],
      top["target"] if top["source"] == eid else top["source"],
      top["publications"])

# 3. annotations: the document-global offset invariant
doc = get("publications/export/biocjson", pmids="28483577")["PubTator3"][0]
anns = [(p, a) for p in doc["passages"] for a in p.get("annotations", [])]
valid = [(p, a) for p, a in anns if a["infons"].get("valid")]
for p, a in valid:
    loc = a["locations"][0]
    local = loc["offset"] - p["offset"]
    assert p["text"][local:local + loc["length"]] == a["text"], "offset basis changed"
print(f"annotations: {len(anns)} total, {len(valid)} normalised")

# 4. a bad id fails silently, not loudly
assert get("relations", e1="@GENE_NOTAREALGENE") == []
print("bad entity id returned an empty list, as expected")

# 5. paging overruns return 200 and an empty page
first = get("search/", text=eid, page=1)
past = get("search/", text=eid, page=first["total_pages"] + 1)
assert past["results"] == [] and first["count"] > 0
print(f'search: {first["count"]} papers, {first["total_pages"]} pages; '
      "past the end is an empty page, not an error")
```

**Expect.**

*Invariants* — a failure here means this page is wrong:

- `entity/autocomplete/` returns a JSON list; `SIRT3` resolves to a `gene` biotype entity
  normalised against `ncbi_gene`.
- Every relation row has exactly the keys `type`, `source`, `target`, `publications`, and
  the queried entity is one of `source`/`target` in every row.
- Rows are sorted by `publications` descending.
- The source-end and target-end counts overlap by exactly the number of self-relations, so
  they sum to the row count plus that overlap. One direction is never the complement of the
  other.
- An annotation's `locations[].offset` minus its passage's `offset` indexes that passage's
  `text` to exactly the annotation's own `text`. This is the offset-basis claim the whole
  annotation section rests on.
- A syntactically valid but nonexistent entity id returns `200` and `[]`.
- A page past `total_pages` returns `200` with an empty `results` list.

*Observed values*, 2026-12-19 — a mismatch is drift to investigate, not a bug. The corpus
grows monthly, so counts rise:

```text
entity: @GENE_SIRT3 -> ncbi_gene 293615
relations: 3067  (entity as source 645, as target 2423, both ends 1)
top relation: associate @DISEASE_Mitochondrial_Diseases 247
annotations: 51 total, 40 normalised
bad entity id returned an empty list, as expected
search: 11942 papers, 1195 pages; past the end is an empty page, not an error
```

## Sources

- PubTator 3 service and API — `https://www.ncbi.nlm.nih.gov/research/pubtator3/`
- Public-domain notice and bulk tree README — `https://ftp.ncbi.nlm.nih.gov/pub/lu/PubTator3/README.txt`
- Wei C-H, Allot A, Lai P-T, Leaman R, Tian S, Luo L, Jin Q, Wang Z, Chen Q, Lu Z. PubTator 3.0 — an AI-powered literature resource for unlocking biomedical knowledge. *Nucleic Acids Research* 2024. PMID:38572754
