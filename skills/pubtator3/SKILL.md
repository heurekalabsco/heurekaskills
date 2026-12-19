---
name: pubtator3
description: Retrieve PubTator 3's normalised gene, disease, chemical, variant, species and cell-line annotations over PubMed and PMC, plus mined relations with publication counts — resolve a name to an entity id, rank what the literature associates with it, pull per-paper annotations with offsets. Annotations are US public domain; the article text is not.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [pubtator, ncbi, literature-mining, relation-extraction, public-data]
covers: [gene, disease, chemical, variant, species, cell line, literature mining, text mining, named entity recognition, relation extraction, entity normalisation, pubmed, pmc, abstracts, full text, mesh, ncbi gene, dbsnp, rs id, gene disease association, drug target, mechanism, target triage, co-occurrence, publication counts, bioc, biocjson, offsets, knowledge discovery]
papers: [PMID:38572754, PMID:39982792]
access: [open]
datasets: ['https://www.ncbi.nlm.nih.gov/research/pubtator3-api/entity/autocomplete/?query=SIRT3&limit=3', 'https://www.ncbi.nlm.nih.gov/research/pubtator3-api/relations?e1=%40GENE_SIRT3', 'https://www.ncbi.nlm.nih.gov/research/pubtator3-api/publications/export/biocjson?pmids=28483577', 'https://www.ncbi.nlm.nih.gov/research/pubtator3-api/publications/pmc_export/biocxml?pmcids=PMC7696669,PMC8869656']
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: PubTator3 API as served on 2026-12-19 / FTP tree data files written 2026-12-17 and 2026-12-18, README.txt dated 2023-09-09 / Python 3.14 stdlib urllib and json / curl 8.7.1
  executed: 8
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

**How big it is, and who says so.** The three places NCBI states a corpus size do not agree,
so take the figure with its source. The FTP tree's `README.txt` — whose own file date is
2023-09-09 — says PubTator3 "annotates PubMed (36 million abstracts), the PMC Open Access
Subset and the Author Manuscript Collection (6.3 million full text articles)". The service
site, read on 2026-12-19, says "35+ million abstracts in PubMed and nearly 6 million
full-text articles in the PMC Text Mining subset" in one place and "approximately 36 million
PubMed abstracts and 6 million full-text articles" in another. None of these is measurable
through the API, and this page does not measure any of them. Treat them as order of
magnitude: tens of millions of abstracts, millions of full texts.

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

NCBI's API page asks, in its own words, that "users post no more than three requests per
second". The looping blocks below sleep 0.4 s between calls; the single-request blocks make
one call and need no sleep. If you build a loop of your own, put the sleep in it.

## The data model

Five routes, all under `https://www.ncbi.nlm.nih.gov/research/pubtator3-api/`. The optional
parameters are the ones NCBI's own API page documents.

| Route | Gives you |
|---|---|
| `entity/autocomplete/?query=<name>&concept=<biotype>&limit=<n>` | name → entity id, with its source database id. `concept` and `limit` are optional |
| `relations?e1=<entity id>&type=<relation>&e2=<biotype>` | the mined relations the endpoint returns for that entity, with publication counts. `type` and `e2` are optional |
| `search/?text=<query>&page=<n>` | papers matching an entity or free text, paginated |
| `publications/export/biocjson?pmids=<csv>` | per-paper annotations with offsets, for abstracts |
| `publications/pmc_export/biocxml?pmcids=<csv>` | the same for open-access full text, as BioC XML |

Entity ids are prefix-coded: `@GENE_`, `@DISEASE_`, `@CHEMICAL_`, `@VARIANT_`, `@SPECIES_`,
`@CELLLINE_`. All six were exercised on 2026-12-19 and all six are real, but the routes do
not treat them alike, and the differences are each a way to get a quiet wrong answer:

- **Case matters on `relations` and not on `search/`.** `relations?e1=@DISEASE_Asthma`
  returned 11,060 rows; `relations?e1=@DISEASE_asthma` returned HTTP 200 and `[]`. The same
  pair of spellings on `search/` both returned `count` 358,968, and `@GENE_SIRT3`,
  `@GENE_sirt3` and `@gene_sirt3` all returned `count` 11,942. So a lower-cased id looks fine
  in search and silently empties out in relations.
- **The resolver does not cover all six.** `entity/autocomplete/` returned hits for
  `concept=gene`, `disease`, `chemical` and `variant`, and `[]` for every `concept=species`
  and `concept=cellline` query tried (`human`, `Homo sapiens`, `mouse`, `HeLa`, `HeLa cells`,
  `K562`, `MCF-7`). Species and cell-line ids are real in `search/` —
  `search/?text=@SPECIES_9606` returned 16,345,267 and `@CELLLINE_CVCL:0112` returned 5,727,
  against 0 for the invented `@SPECIES_99999999` and `@CELLLINE_NOTACELL` — but you cannot
  get them from the resolver, so for those two types you are constructing ids by hand whether
  you like it or not. Check a constructed id against a `search/` count before you trust it.
- **`relations` has nothing for species or cell lines.** `@SPECIES_9606` and
  `@CELLLINE_CVCL:0112` each returned HTTP 200 and `[]`, which is the same answer a typo
  gets.

**Always resolve a gene, disease, chemical or variant name through `entity/autocomplete/`.**
A mistyped id is not an error — `relations?e1=@GENE_NOTAREALGENE` returns HTTP 200 with an
empty list, which is indistinguishable from a real entity that has no relations. That is the
single easiest way to get a confidently wrong answer out of this API.

The full-text route is the one route here that does not return JSON. A probe, so the page
does not describe a route it never calls:

```bash
BASE=https://www.ncbi.nlm.nih.gov/research/pubtator3-api
xml=$(mktemp)
# Clean up on the way out, not on the last line: a trailing `rm` succeeds, and its exit
# code replaces the one from whatever failed before it.
trap 'rm -f "$xml"' EXIT

code=$(curl -sS -o "$xml" -w '%{http_code}' --max-time 120 \
  "$BASE/publications/pmc_export/biocxml?pmcids=PMC7696669,PMC8869656")
rc=$?
if [ "$rc" -ne 0 ]; then echo "curl transport failure, exit $rc" >&2; exit 1; fi
if [ "$code" != 200 ]; then
  echo "HTTP $code from pmc_export: $(head -c 200 "$xml")" >&2; exit 1
fi

python3 - "$xml" <<'PY'
import sys, xml.etree.ElementTree as ET
root = ET.parse(sys.argv[1]).getroot()
if root.tag != "collection":
    sys.exit(f"expected a BioC <collection>, got <{root.tag}>")
got = [d.findtext("id") for d in root.findall("document")]
# The <id> of a PMC document is the bare number: "7696669", not "PMC7696669".
want = ["7696669", "8869656"]
if sorted(got) != sorted(want):
    sys.exit(f"asked for {want}, got {got}")
for d in root.findall("document"):
    print(f'PMC{d.findtext("id")}  {len(d.findall("passage"))} passages, '
          f'{len(d.findall(".//annotation"))} annotations')
PY
```

`curl` here does not pass `-L`, so a redirect arrives as a 3xx status and the `!= 200` test
stops it rather than silently following it somewhere else.

## Resolve a name to an entity id

```bash
BASE=https://www.ncbi.nlm.nih.gov/research/pubtator3-api
QUERY=SIRT3
body=$(mktemp)
# `trap` and not a trailing `rm`: a cleanup line that succeeds would overwrite the exit
# code of the check that failed above it, and the block would report success.
trap 'rm -f "$body"' EXIT

code=$(curl -sS -o "$body" -w '%{http_code}' --max-time 45 \
  "$BASE/entity/autocomplete/?query=$QUERY&concept=gene&limit=5")
rc=$?
if [ "$rc" -ne 0 ]; then
  echo "curl transport failure, exit $rc — this is not an empty result" >&2
  exit 1
fi
if [ "$code" != 200 ]; then
  echo "HTTP $code from the resolver: $(head -c 200 "$body")" >&2
  exit 1
fi

python3 - "$body" "$QUERY" <<'PY'
import json, sys
hits = json.load(open(sys.argv[1]))
query = sys.argv[2]
if not isinstance(hits, list):
    sys.exit(f"resolver returned {type(hits).__name__}, not a list")
genes = [h for h in hits if h.get("biotype") == "gene" and h.get("db") == "ncbi_gene"]
if not genes:
    sys.exit(f"no ncbi_gene entity matched: {[h.get('_id') for h in hits]}")
h = genes[0]
# The symbol asked for, not merely some gene: `SIRT3` also resolves `@GENE_SIRT3.2`.
if h["_id"].upper() != f"@GENE_{query.upper()}":
    sys.exit(f'asked for {query}, best ncbi_gene hit is {h["_id"]} '
             f'(candidates {[g["_id"] for g in genes]})')
print(f'{h["_id"]}\tncbi_gene {h["db_id"]}\tname={h["name"]}\tscope={h["description"]}')
PY
```

Four things in that block are load-bearing. `curl`'s transport exit code and the HTTP status
are captured and checked **separately**, because a timeout and a 500 both produce a body that
`json.load` may happily parse — `curl -s … | python3 -m json.tool` prints `[]` and exits 0 on
either. The cleanup runs from a `trap` rather than a last line, so that a successful `rm`
cannot overwrite a failing exit code. `concept=gene` asks the server to filter; without it,
7 of the 10 hits for the plain symbol `SIRT3` are `@VARIANT_` entities (see below). And the
first element is accepted only after `biotype`, `db` and `_id` are checked against what was
asked for, so position alone never decides.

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

`_id` is what the other endpoints take. `db` and `db_id` say what it was normalised against.
A query that matches nothing returns `[]`, so check for an empty list rather than assuming a
first element exists.

**`db_id` is not the species of the answer, and on this example it is not even the species
you asked about.** `@GENE_SIRT3` carries `"description": "All Species"` — it is a
cross-species concept keyed on the symbol — yet the single `db_id` attached to it is
**293615, which is rat *Sirt3***. Human *SIRT3* is **23410** and mouse *Sirt3* is **64384**
(NCBI Gene esummary, 2026-12-19). The counts you get under `@GENE_SIRT3` are not rat counts.
Measured on 2026-12-19 over the 50 top-ranked `@GENE_SIRT3` papers (`search/` pages 1–5), the
gene annotations whose surface text is SIRT3/Sirt3/sirtuin 3 normalise to 23410 (human,
292 mentions across 36 papers), 64384 (mouse, 153 mentions across 16 papers) and 102181661
(goat *SIRT3*, 10 mentions in 1 paper) — and to 293615 in **none** of them. So read `db_id`
as the one NCBI Gene record the resolver happened to pin to a cross-species name, never as
the organism behind the numbers. If you need one species, filter the per-paper annotations on
`infons.identifier`, the field the annotation section below prints; the `relations` and
`search/` routes give you the pooled concept and offer no species parameter.

**A plain gene-symbol query is mostly variants.** Unfiltered,
`entity/autocomplete/?query=SIRT3&limit=10` returned 3 `@GENE_` hits and 7 `@VARIANT_` hits
on 2026-12-19, with a gene first but variants at positions 1 through 6. Taking `hits[0]`
works today and is one re-ranking away from handing you `@VARIANT_p.H248Y_SIRT3_human`.
Pass `concept=gene`, and check `biotype` anyway.

Even within `concept=gene` the resolver returns near-misses: `SIRT3` also brings back
`@GENE_SIRT3.2` (100145681), `@GENE_SIRT3.1` (100487410) and `@GENE_LOC106592787`, the last
matched on a synonym rather than a name. Check `_id` against the symbol you asked for when
the answer has to be a specific gene.

## What the literature associates with an entity

```python
import json, time, urllib.parse, urllib.request
from urllib.error import URLError

API = "https://www.ncbi.nlm.nih.gov/research/pubtator3-api"
HOST = "www.ncbi.nlm.nih.gov"


class SameOrigin(urllib.request.HTTPRedirectHandler):
    """Refuse the hop itself. A guard on the URL you sent cannot see where you arrived."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise URLError(f"refusing redirect {code} to {newurl}")


_opener = urllib.request.build_opener(SameOrigin)


def get(path, **params):
    url = f"{API}/{path}?" + urllib.parse.urlencode(params)
    with _opener.open(url, timeout=120) as r:
        arrived = urllib.parse.urlsplit(r.geturl())
        # urlopen already raises outside 2xx, so this exists for 201/203/206 — the
        # statuses a `!= 200` check is the only thing that will ever stop.
        if r.status != 200:
            raise RuntimeError(f"expected 200, got {r.status} from {r.geturl()}")
        # `hostname` and not `netloc`: netloc can carry a port, and a bare host comparison
        # would then refuse a legitimate https://host:443 effective URL.
        if (arrived.scheme, arrived.hostname) != ("https", HOST):
            raise RuntimeError(f"response arrived from {arrived.scheme}://{arrived.hostname}")
        body = json.load(r)
    time.sleep(0.4)                      # NCBI asks for no more than 3 requests/second
    return body


def resolve_gene(symbol):
    """Entity id for a gene symbol, checked on biotype and namespace rather than position."""
    hits = get("entity/autocomplete/", query=symbol, concept="gene", limit=10)
    if not isinstance(hits, list):
        raise RuntimeError(f"resolver returned {type(hits).__name__}, not a list")
    genes = [h for h in hits
             if h.get("biotype") == "gene" and h.get("db") == "ncbi_gene"
             and str(h.get("_id", "")).startswith("@GENE_")]
    if not genes:
        raise SystemExit(f"no ncbi_gene entity matched {symbol!r}: "
                         f"{[h.get('_id') for h in hits]}")
    return genes[0]


hit = resolve_gene("SIRT3")
eid = hit["_id"]
print(f'resolved to {eid} = {hit["db"]} {hit["db_id"]} '
      f'(name {hit["name"]!r}, scope {hit["description"]!r})')

rels = get("relations", e1=eid)
if not isinstance(rels, list):
    raise RuntimeError(f"relations returned {type(rels).__name__}, not a list")
if not rels:
    raise SystemExit(f"{eid} has no relations — suspect the id before reporting this")

# The resolved entity must sit at one end of every row, or the rows are not about it.
stray = [r for r in rels if eid not in (r.get("source"), r.get("target"))]
if stray:
    raise RuntimeError(f"{len(stray)} of {len(rels)} rows have {eid} at neither end; "
                       f"first is {stray[0]}")

print(f"relations returned: {len(rels)} (the response carries no declared total)")

# The queried entity is NOT always the `source`. Take whichever end is not it.
for r in rels[:10]:
    partner = r["target"] if r["source"] == eid else r["source"]
    print(f'{r["publications"]:>5}  {r["type"]:<20} {partner}')
```

**The trap this routes through:** you pass the entity as `e1`, so it is natural to read
`source` as "your entity" and `target` as "the partner". That is wrong. For `@GENE_SIRT3`
the entity sits in `source` for 645 of its 3,067 relations and in `target` for 2,423 of
them — relation direction is a property of the asserted relation, not of your query. Reading
`target` blindly gives you the entity's own name back for **2,423 of 3,067 rows, 79% of
them**, and silently mislabels the rest.

Those two counts sum to 3,068, one more than the 3,067 rows, because **an entity can relate
to itself**: one row is `@GENE_SIRT3 positive_correlate @GENE_SIRT3` over 4 publications. The
"take whichever end is not the query" idiom above returns the entity itself for that row,
which is the honest answer. Drop self-relations explicitly if they are noise for your
purpose, and never derive one direction by subtracting the other from the total.

**There is no declared total, so there is nothing to check a short response against.** The
route table says "the relations the endpoint returns", not "every relation", for that reason:
a truncated response that happens to end on a complete row parses cleanly, satisfies every
shape check on this page, and is indistinguishable from a smaller relation set. A row count
is evidence about what arrived, not about what exists. If completeness matters to your
result, the `relation2pubtator3.gz` bulk file is the only place to check it against.

Rows arrive sorted by `publications`, descending, and the tail runs down to a single
publication: on 2026-12-19 the SIRT3 set ran from 247 to 1. Cut it somewhere. A relation
backed by one publication tells you two entities were co-asserted once; whether that is a
co-mention or a real single-source finding is a question the count cannot answer, so treat
the tail as unreviewed rather than as refuted.

The `type` vocabulary observed across SIRT3's 3,067 relations on 2026-12-19 was `associate`
(1,479), `positive_correlate` (746), `negative_correlate` (552), `inhibit` (217),
`stimulate` (64) and `interact` (9). That is this entity's vocabulary, not the API's —
NCBI's README names eight relation types in the bulk files.

## Annotations in a specific paper

```python
import json, time, urllib.parse, urllib.request
from urllib.error import URLError

API = "https://www.ncbi.nlm.nih.gov/research/pubtator3-api"
HOST = "www.ncbi.nlm.nih.gov"


class SameOrigin(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise URLError(f"refusing redirect {code} to {newurl}")


_opener = urllib.request.build_opener(SameOrigin)


def get(path, **params):
    url = f"{API}/{path}?" + urllib.parse.urlencode(params)
    with _opener.open(url, timeout=120) as r:
        arrived = urllib.parse.urlsplit(r.geturl())
        if r.status != 200:
            raise RuntimeError(f"expected 200, got {r.status} from {r.geturl()}")
        # `hostname` and not `netloc`: netloc can carry a port, and a bare host comparison
        # would then refuse a legitimate https://host:443 effective URL.
        if (arrived.scheme, arrived.hostname) != ("https", HOST):
            raise RuntimeError(f"response arrived from {arrived.scheme}://{arrived.hostname}")
        body = json.load(r)
    time.sleep(0.4)
    return body


def fetch_papers(pmids):
    """Annotations for an explicit list of PMIDs, keyed by PMID and checked against it."""
    body = get("publications/export/biocjson", pmids=",".join(pmids))
    docs = body["PubTator3"]
    by_pmid = {str(d["pmid"]): d for d in docs}
    if len(by_pmid) != len(docs):
        raise RuntimeError(f"{len(docs)} documents for {len(by_pmid)} distinct PMIDs")
    missing = [p for p in pmids if p not in by_pmid]
    if missing:
        # HTTP 200 with the unknown PMIDs quietly dropped. Measured 2026-12-19.
        raise RuntimeError(f"asked for {pmids}, did not get back {missing}")
    extra = [p for p in by_pmid if p not in pmids]
    if extra:
        raise RuntimeError(f"response carries unrequested PMIDs {extra}")
    return by_pmid


PMID = "28483577"
doc = fetch_papers([PMID])[PMID]
print(doc["journal"], "|", doc["date"])

for passage in doc["passages"]:
    base = passage["offset"]                     # offsets are DOCUMENT-global
    text = passage["text"]
    if "annotations" not in passage:
        # An absent key is not an empty list. Without this, a payload that lost the key
        # reports "0 annotations" and exits 0.
        raise RuntimeError(f'{passage["infons"].get("type")} passage has no annotations key')
    for ann in passage["annotations"]:
        info = ann["infons"]
        flag = info.get("valid")
        if not isinstance(flag, bool):
            # The string "false" is truthy. Require the type, not the truthiness.
            raise RuntimeError(f"valid is {flag!r} ({type(flag).__name__}), not a bool")
        if not flag:                             # mention found, not normalised
            continue
        locs = ann["locations"]
        if len(locs) != 1:
            raise RuntimeError(f"{len(locs)} locations; this loop keeps one and would "
                               f"silently drop the rest")
        loc = locs[0]
        local = loc["offset"] - base             # subtract the passage offset
        if local < 0 or local + loc["length"] > len(text):
            # Python clips slices, so a negative or overlong span still compares equal
            # often enough to pass. Check the bounds before slicing.
            raise RuntimeError(f"span {local}+{loc['length']} lies outside a "
                               f"{len(text)}-character passage")
        if text[local:local + loc["length"]] != ann["text"]:
            raise RuntimeError(f"offset basis changed at {loc['offset']}: "
                               f"{text[local:local + loc['length']]!r} != {ann['text']!r}")
        print(f'{info["type"]:<10} {info["identifier"]:<12} {ann["text"]}')
```

Four things here are measured, not assumed, and each one bites:

- **`locations[].offset` is an offset into the whole document, not into the passage that
  carries the annotation.** In PMID 28483577 the title passage is 171 characters at offset
  0 and the abstract begins at offset 172, so slicing `passage["text"]` at a raw offset of
  200 returns `"esponses. The anti-inflamm"` instead of `"long-acting beta2-agonists"`.
  Subtract `passage["offset"]` first. The check above raises rather than asserts, so that
  `python3 -O` cannot delete it.
- **Not every annotation is normalised.** Of the 51 annotations on that paper, 11 carry
  `"valid": false` and all 11 have `"normalized_id": null`. Seven carry `"identifier": "-"`;
  the other four have **no `identifier` key at all**, so a `.get("identifier")` on them
  returns `None` and a `["identifier"]` raises. Collect identifiers without filtering on
  `valid` and `-` becomes an entity in your results.
- **`valid` must be type-checked, not truth-checked.** Every one of the 1,628 annotations
  across the 50 papers sampled on 2026-12-19 carried a real JSON boolean. A bare truthiness
  test still gets three things wrong if that changes: a missing key and a `null` both read as
  "not normalised" and drop the annotation without a word, and the string `"false"` reads as
  *normalised* and puts `identifier: "-"` into your results as though it were an entity.
  `isinstance(flag, bool)` refuses all three and keeps the legitimate `False`.
- **One location per annotation is this route's habit, not BioC's rule.** All 1,628
  annotations in that sample had exactly one, but the BioC format permits several segments
  per annotation. Code that keeps `locations[0]` must say so and fail when there is more
  than one, or it drops half a discontinuous mention without a trace.

**The response order is not the request order.** Measured on 2026-12-19,
`pmids=32826914,28483577` returned the documents as `[28483577, 32826914]` — the same order
as the forward request — and `pmids=29355051,28483577` returned `[28483577, 29355051]`. Both
reversals came back in ascending PMID order, so position in the response says nothing about
position in your request. Index the response by `pmid`. And note `pmid` comes back as a JSON
**number**, so compare `str(d["pmid"])` against your string.

Three more batch behaviours, all measured the same day:

- An **unknown PMID in a batch is silently dropped, under HTTP 200**: `28483577,99999999`
  and `99999999,28483577` both returned one document, and `28483577,32826914,99999999`
  returned two. You asked for n papers and got n−1 with a success status.
- A **duplicate is collapsed, also under HTTP 200**: `28483577,28483577` returned one
  document.
- A **non-numeric id poisons the whole batch**: `28483577,notapmid` returned HTTP 400, not a
  partial result.

So a batch export needs the requested list compared against the returned keys in both
directions, which is what `fetch_papers` does.

## Find papers by entity

```python
import json, time, urllib.parse, urllib.request
from urllib.error import URLError

API = "https://www.ncbi.nlm.nih.gov/research/pubtator3-api"
HOST = "www.ncbi.nlm.nih.gov"


class SameOrigin(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise URLError(f"refusing redirect {code} to {newurl}")


_opener = urllib.request.build_opener(SameOrigin)


def search(text, page):
    url = f"{API}/search/?" + urllib.parse.urlencode({"text": text, "page": page})
    with _opener.open(url, timeout=120) as r:
        arrived = urllib.parse.urlsplit(r.geturl())
        if r.status != 200:
            raise RuntimeError(f"expected 200, got {r.status} from {r.geturl()}")
        # `hostname` and not `netloc`: netloc can carry a port, and a bare host comparison
        # would then refuse a legitimate https://host:443 effective URL.
        if (arrived.scheme, arrived.hostname) != ("https", HOST):
            raise RuntimeError(f"response arrived from {arrived.scheme}://{arrived.hostname}")
        body = json.load(r)
    time.sleep(0.4)
    return body


def collect(query, want):
    """PMIDs for a query, with every in-range page checked against the advertised total."""
    first = search(query, 1)
    count, size, pages = first["count"], first["page_size"], first["total_pages"]
    print(f"matching papers: {count} in {pages} pages of {size}")

    if count == 0:
        # A real zero, handled on its own terms rather than by falling through to pmids[0].
        if pages != 0 or first["results"]:
            raise RuntimeError(f"count 0 but {pages} pages and "
                               f"{len(first['results'])} results")
        return []

    pmids, page = [], 1
    while len(pmids) < want and page <= pages:
        body = first if page == 1 else search(query, page)
        # `{}`, `null`, `false`, `0` and `""` all fail here rather than reading as "the end".
        if body["count"] != count or body["page_size"] != size \
                or body["total_pages"] != pages:
            raise RuntimeError(f"page {page}: paging metadata changed mid-walk")
        rows = body["results"]
        if not isinstance(rows, list):
            raise RuntimeError(f"page {page}: results is {type(rows).__name__}, not a list")
        expect = min(size, count - (page - 1) * size)
        if len(rows) != expect:
            # An in-range page that is short is a failure, not the end of the results.
            raise RuntimeError(f"page {page} of {pages} returned {len(rows)} rows, "
                               f"expected {expect} from count={count}, page_size={size}")
        new = [str(r["pmid"]) for r in rows]
        repeats = sorted(set(new) & set(pmids))
        if repeats:
            raise RuntimeError(f"page {page} repeats {len(repeats)} already-collected "
                               f"pmid(s), e.g. {repeats[:3]} — the walk is not advancing")
        pmids += new
        page += 1
    return pmids


pmids = collect("@GENE_SIRT3", 30)
print("collected", len(pmids), "pmids" + (f"; first: {pmids[0]}" if pmids else ""))
```

Paging is `page=<n>` at ten results per page, and there is **no deep-page cap**: measured on
2026-12-19 for `@GENE_SIRT3`, `count` was 11,942 over `total_pages` 1,195, page 1,194
returned 10 rows and page 1,195 — the last — returned 2, which is 1,194 × 10 + 2 = 11,942
exactly. Past the end the API returns **HTTP 200 with an empty `results` list**, not a 404:
pages 1,196 and 1,700 both came back 200 with zero rows and the same `count` and
`total_pages`.

That is why the loop above never stops on an empty page. Inside the advertised range, an
empty or short page is a failure; the range itself is the termination condition. A loop that
breaks on `not body["results"]` cannot tell the end of the results from a page that failed,
and a loop that watches only the status code runs past the end forever.

A query that matches nothing returns `count` 0, `total_pages` 0 and `results` `[]` — so zero
matches is distinguishable from an error, and must be handled before anything indexes
`pmids[0]`.

`text` takes an entity id for a normalised search, or free text. Results carry a `text_hl`
field with the matched snippet marked up — that snippet is article text, so it falls under
the publisher terms noted at the top, not the public-domain dedication.

## Error paths

```bash
BASE=https://www.ncbi.nlm.nih.gov/research/pubtator3-api
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
failures=0

for q in 'publications/export/biocjson?pmids=99999999' \
         'publications/export/biocjson?pmids=notapmid' \
         'publications/export/biocjson' \
         'relations?e1=%40GENE_NOTAREALGENE' \
         'relations?e1=SIRT3' \
         'relations'; do
  printf '%-45s -> ' "$q"
  : > "$tmp/body"                       # never print the previous request's body
  code=$(curl -s -o "$tmp/body" -w '%{http_code}' --max-time 45 "$BASE/$q")
  rc=$?
  if [ "$rc" -ne 0 ]; then
    printf 'TRANSPORT FAILURE, curl exit %s (not an empty result)\n' "$rc"
    failures=$((failures + 1))
    continue
  fi
  printf '%s %s\n' "$code" "$(head -c 80 "$tmp/body" | tr -d '\n')"
  sleep 0.4
done

if [ "$failures" -ne 0 ]; then
  echo "$failures request(s) never reached the server" >&2
  exit 1
fi
```

The transport exit code and the HTTP status are read as two separate facts. Collapse them and
a timeout prints `000` next to whatever was in the file from the request before it, which
reads as a server reply.

What comes back, and why each one matters:

```text
publications/export/biocjson?pmids=99999999   -> 400 {"detail":"Could not retrieve publications"}
publications/export/biocjson?pmids=notapmid   -> 400 {"detail":"Could not retrieve publications"}
publications/export/biocjson                  -> 400 ["pmids is a mandatory parameter."]
relations?e1=%40GENE_NOTAREALGENE             -> 200 []
relations?e1=SIRT3                            -> 400 {"detail":"The query is invalid, please try again with a valid query."}
relations                                     -> 400 {"detail":"You need to specify at least e1 or e2"}
```

- An unknown PMID is a **400, not a 404**, and a non-numeric one gives the *same* message —
  you cannot tell "no such paper" from "malformed id" by the response.
- The missing-parameter error is a **JSON list**, while the other errors are a JSON
  **object** with `detail`. Error payload shape is not consistent, so do not write
  `response["detail"]` on an error path without checking the type first.
- A **bare name with no `@` prefix is rejected**, which is the one malformed-id case the API
  catches for you.
- A **wrong but well-formed entity id is the quiet one — 200 and an empty list**, and so is a
  correctly spelled id in the wrong case. Resolve ids through `entity/autocomplete/`, and
  treat an unexpectedly empty `relations` result as a suspected typo before you report it as
  a biological finding.

## Get the files

Per-entity relations and per-paper annotations both land on disk straight from the API, and
this is the route to prefer.

```python
import json, time, urllib.parse, urllib.request
from pathlib import Path
from urllib.error import URLError

API = "https://www.ncbi.nlm.nih.gov/research/pubtator3-api"
HOST = "www.ncbi.nlm.nih.gov"
out = Path("pubtator3_out")


class SameOrigin(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise URLError(f"refusing redirect {code} to {newurl}")


_opener = urllib.request.build_opener(SameOrigin)


def get(path, **params):
    url = f"{API}/{path}?" + urllib.parse.urlencode(params)
    with _opener.open(url, timeout=120) as r:
        arrived = urllib.parse.urlsplit(r.geturl())
        if r.status != 200:
            raise RuntimeError(f"expected 200, got {r.status} from {r.geturl()}")
        # `hostname` and not `netloc`: netloc can carry a port, and a bare host comparison
        # would then refuse a legitimate https://host:443 effective URL.
        if (arrived.scheme, arrived.hostname) != ("https", HOST):
            raise RuntimeError(f"response arrived from {arrived.scheme}://{arrived.hostname}")
        body = json.load(r)
    time.sleep(0.4)
    return body


# ---- fetch and validate EVERYTHING before a single file is written. A failure part way
# ---- through must not leave one fresh file sitting beside two stale ones.
hits = get("entity/autocomplete/", query="SIRT3", concept="gene", limit=10)
genes = [h for h in hits if h.get("biotype") == "gene" and h.get("db") == "ncbi_gene"
         and str(h.get("_id", "")).startswith("@GENE_")]
if not genes:
    raise SystemExit(f"no ncbi_gene entity matched SIRT3: {[h.get('_id') for h in hits]}")
eid = genes[0]["_id"]
if eid != "@GENE_SIRT3":
    # The output file names the gene, so the gene is part of the contract here.
    raise RuntimeError(f"expected @GENE_SIRT3, resolved {eid}; sirt3_relations.json "
                       f"would name a gene these rows are not about")

rels = get("relations", e1=eid)
if not isinstance(rels, list) or not rels:
    raise RuntimeError(f"relations for {eid} came back as {type(rels).__name__} "
                       f"of length {len(rels) if isinstance(rels, list) else 'n/a'}")
stray = [r for r in rels if eid not in (r.get("source"), r.get("target"))]
if stray:
    raise RuntimeError(f"{len(stray)} relation rows do not touch {eid}")

want = ["28483577", "32826914"]
docs = get("publications/export/biocjson", pmids=",".join(want))["PubTator3"]
by_pmid = {str(d["pmid"]): d for d in docs}
if len(by_pmid) != len(docs):
    raise RuntimeError(f"{len(docs)} documents for {len(by_pmid)} distinct PMIDs")
if sorted(by_pmid) != sorted(want):
    raise RuntimeError(f"asked for {want}, got {sorted(by_pmid)}")
ordered = [by_pmid[p] for p in want]          # response order is not request order

rows = ["pmid\ttype\tidentifier\toffset\tlength"]
for d in ordered:
    for p in d["passages"]:
        if "annotations" not in p:
            raise RuntimeError(f'{d["pmid"]}: passage with no annotations key')
        for a in p["annotations"]:
            flag = a["infons"].get("valid")
            if not isinstance(flag, bool):
                raise RuntimeError(f'{d["pmid"]}: valid is {flag!r}, not a bool')
            if not flag:
                continue
            if len(a["locations"]) != 1:
                raise RuntimeError(f'{d["pmid"]}: {len(a["locations"])} locations')
            l = a["locations"][0]
            rows.append(f'{d["pmid"]}\t{a["infons"]["type"]}\t'
                        f'{a["infons"]["identifier"]}\t{l["offset"]}\t{l["length"]}')
if len(rows) == 1:
    raise RuntimeError("no normalised annotations in either paper — not a plausible result")

# A flat, redistributable table: identifiers and offsets only, no article text.
payloads = {
    "sirt3_relations.json": json.dumps(rels, indent=1),
    "annotations.json": json.dumps(ordered, indent=1),
    "annotations.tsv": "\n".join(rows) + "\n",
}

out.mkdir(exist_ok=True)
for name, text in payloads.items():
    (out / name).write_text(text)
for f in sorted(out.iterdir()):
    print(f.name, f.stat().st_size, "bytes")
```

The TSV deliberately carries identifiers and offsets and **no article text**, which keeps it
on the public-domain side of the split described at the top.

**The bulk FTP tree exists and you should usually not use it.** The project publishes the
whole annotation set at `https://ftp.ncbi.nlm.nih.gov/pub/lu/PubTator3/`. Read on 2026-12-19,
the tree held ten BioC XML shards — `BioCXML.0.tar.gz` through `BioCXML.9.tar.gz`, listed at
18 GB each — plus per-type tables from 68 MB (cell lines) to 5.7 GB
(`bioconcepts2pubtator3.gz`). The shard data files were last written 2026-12-17 and
`relation2pubtator3.gz` on 2026-12-18. Its README names those shards
`pubtator3.BioCXML.[0-9].tar`, which is not what the directory serves; go by the listing.

The README says the files "are expected to be updated monthly" and the service site says the
corpus "continues to grow with weekly updates", so NCBI states two different cadences and
this page measures neither — all it can say is that one rebuild landed on 2026-12-17. The
files are **overwritten in place with no version in the path**, so a result derived from the
bulk tree is not reproducible later unless you archive your own copy and record the date you
took it. For anything short of a whole-corpus study, the API is both smaller and citable.

## Try it

**Data.** Public endpoints, no credentials. The block below uses four of them: the entity
resolver for the gene symbol `SIRT3`, its relation set, the annotations on PMID 28483577
(Ferraro et al., *Biochim Biophys Acta Mol Basis Dis* 2017) and a paged entity search. The
fifth, the open-access full-text export for PMC7696669 and PMC8869656, is probed under **The
data model** above. The annotations are US public domain; the article text travelling in the
payloads is the publisher's. Last confirmed reachable 2026-12-19.

**Run.**

```python
import json, time, urllib.parse, urllib.request
from urllib.error import URLError

API = "https://www.ncbi.nlm.nih.gov/research/pubtator3-api"
HOST = "www.ncbi.nlm.nih.gov"


def check(cond, msg):
    """Raises, so `python3 -O` cannot delete the test or the request inside it."""
    if not cond:
        raise SystemExit(f"FAIL: {msg}")


class SameOrigin(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise URLError(f"refusing redirect {code} to {newurl}")


_opener = urllib.request.build_opener(SameOrigin)


def get(path, **params):
    url = f"{API}/{path}?" + urllib.parse.urlencode(params)
    with _opener.open(url, timeout=120) as r:
        arrived = urllib.parse.urlsplit(r.geturl())
        check(r.status == 200, f"expected 200, got {r.status} from {r.geturl()}")
        check((arrived.scheme, arrived.hostname) == ("https", HOST),
              f"response arrived from {arrived.scheme}://{arrived.hostname}")
        body = json.load(r)
    time.sleep(0.4)
    return body


# 1. resolve, never hand-construct — and check the identity, not the position
hits = get("entity/autocomplete/", query="SIRT3", concept="gene", limit=10)
check(isinstance(hits, list) and hits, f"resolver returned {hits!r}")
genes = [h for h in hits if h.get("biotype") == "gene" and h.get("db") == "ncbi_gene"]
check(genes, f"no ncbi_gene gene entity for SIRT3: {[h.get('_id') for h in hits]}")
hit = genes[0]
eid = hit["_id"]
check(eid == "@GENE_SIRT3", f"expected @GENE_SIRT3, resolved {eid}")
check(hit["db"] == "ncbi_gene", f"namespace is {hit['db']}, not ncbi_gene")
check(hit["biotype"] == "gene", f"biotype is {hit['biotype']}, not gene")
check(hit["db_id"] == "293615",
      f'db_id is {hit["db_id"]}, was 293615 (rat Sirt3) on 2026-12-19 — the resolver has '
      f"re-pinned this cross-species concept, so re-check which species the id names")
print(f'entity: {eid} -> {hit["db"]} {hit["db_id"]} '
      f'(rat Sirt3; human SIRT3 is 23410), scope {hit["description"]!r}')

# 2. relations: identity at one end of every row, order, and a dated floor
rels = get("relations", e1=eid)
check(isinstance(rels, list) and rels, f"relations returned {type(rels).__name__}")
check(all(set(r) == {"type", "source", "target", "publications"} for r in rels),
      "a relation row no longer has exactly type/source/target/publications")
stray = [r for r in rels if eid not in (r["source"], r["target"])]
check(not stray, f"{len(stray)} rows have {eid} at neither end, e.g. {stray[:1]}")
pubs = [r["publications"] for r in rels]
check(pubs == sorted(pubs, reverse=True), "no longer sorted by publication count")
# A properly closed one-row response passes every check above. Only a floor catches it.
check(len(rels) >= 3000, f"only {len(rels)} relation rows; there were 3067 on 2026-12-19 "
                         f"and the set grows — suspect a truncated response")
as_source = sum(1 for r in rels if r["source"] == eid)
as_target = sum(1 for r in rels if r["target"] == eid)
self_rel = sum(1 for r in rels if r["source"] == r["target"] == eid)
check(as_source + as_target - self_rel == len(rels), "endpoint arithmetic no longer closes")
print(f"relations: {len(rels)}  (entity as source {as_source}, "
      f"as target {as_target}, both ends {self_rel})")
top = rels[0]
print("top relation:", top["type"],
      top["target"] if top["source"] == eid else top["source"],
      top["publications"])

# 3. annotations: the right paper, the right concept, and the document-global offsets
PMID = "28483577"
body = get("publications/export/biocjson", pmids=PMID)
by_pmid = {str(d["pmid"]): d for d in body["PubTator3"]}
check(sorted(by_pmid) == [PMID], f"asked for {PMID}, got {sorted(by_pmid)}")
doc = by_pmid[PMID]
check(doc["journal"] == "Biochim Biophys Acta Mol Basis Dis",
      f'journal is {doc["journal"]!r} — this is not the expected paper')
kinds = [p["infons"].get("type") for p in doc["passages"]]
check(kinds == ["title", "abstract"], f"passages are {kinds}, expected title + abstract")
for p in doc["passages"]:
    check("annotations" in p, f'{p["infons"].get("type")} passage has no annotations key')
anns = [(p, a) for p in doc["passages"] for a in p["annotations"]]
check(all(isinstance(a["infons"].get("valid"), bool) for _, a in anns),
      "an annotation's `valid` is not a JSON boolean")
valid = [(p, a) for p, a in anns if a["infons"]["valid"]]
check(len(anns) == 51 and len(valid) == 40,
      f"{len(anns)} annotations, {len(valid)} normalised; 51 and 40 on 2026-12-19")
for p, a in valid:
    check(len(a["locations"]) == 1, f'{len(a["locations"])} locations, this test keeps one')
    loc = a["locations"][0]
    local = loc["offset"] - p["offset"]
    check(0 <= local and local + loc["length"] <= len(p["text"]),
          f'span {local}+{loc["length"]} outside a {len(p["text"])}-char passage')
    check(p["text"][local:local + loc["length"]] == a["text"], "offset basis changed")
# Known mentions, by value: type, namespaced identifier and exact span. A payload for a
# different paper, or the same span re-normalised to another id, fails here.
known = {
    ("Chemical", "MESH:D000068759", 0, 10): "Formoterol",
    ("Gene", "3066", 931, 5): "HDAC2",
    ("CellLine", "CVCL:0112", 666, 6): "16-HBE",
}
seen = {(a["infons"]["type"], a["infons"]["identifier"],
         a["locations"][0]["offset"], a["locations"][0]["length"]): a["text"]
        for _, a in valid}
for key, text in known.items():
    check(seen.get(key) == text, f"expected {text!r} at {key}, found {seen.get(key)!r}")
print(f"annotations: {len(anns)} total, {len(valid)} normalised, "
      f"{len(known)} known mentions matched on type, identifier and span")

# 4. a bad id fails silently, not loudly — the request must survive `python3 -O`
bad = get("relations", e1="@GENE_NOTAREALGENE")
check(bad == [], f"a nonexistent entity id returned {bad!r}, not []")
print("bad entity id returned an empty list, as expected")

# 5. paging: the last populated page, the overrun, and the arithmetic between them
first = get("search/", text=eid, page=1)
count, size, pages = first["count"], first["page_size"], first["total_pages"]
check(count > 0 and pages > 0, f"search returned count {count} in {pages} pages")
check(len(first["results"]) == min(size, count), f"page 1 has {len(first['results'])} rows")
last = get("search/", text=eid, page=pages)
expect = count - (pages - 1) * size
check(len(last["results"]) == expect,
      f"last page {pages} returned {len(last['results'])} rows, expected {expect}")
past = get("search/", text=eid, page=pages + 1)
check(past["results"] == [] and past["count"] == count,
      f"past the end returned {len(past['results'])} rows")
print(f"search: {count} papers, {pages} pages; page {pages} holds the last {expect}, "
      f"page {pages + 1} is an empty page, not an error")
```

**Expect.**

*Invariants* — a failure here means this page is wrong:

- `entity/autocomplete/?concept=gene` returns a JSON list; `SIRT3` resolves to `@GENE_SIRT3`,
  `biotype` `gene`, normalised against `ncbi_gene`.
- That entity's `db_id` names **one** species while the entity itself is scoped "All
  Species". Treat a change in `db_id` as a question about species, not as noise.
- Every relation row has exactly the keys `type`, `source`, `target`, `publications`, and
  the resolved entity is one of `source`/`target` in every row.
- Rows are sorted by `publications` descending, and the set is in the thousands — a response
  that parses and is two orders of magnitude short is a truncation, not a smaller answer.
- The source-end and target-end counts overlap by exactly the number of self-relations, so
  they sum to the row count plus that overlap. One direction is never the complement of the
  other.
- The export returns exactly the PMIDs requested — no substitutions, no drops, no
  duplicates — and the response order is not the request order.
- An annotation's `locations[].offset` minus its passage's `offset` indexes that passage's
  `text` to exactly the annotation's own `text`, within that passage's bounds. This is the
  offset-basis claim the whole annotation section rests on.
- `valid` is a JSON boolean on every annotation, and every normalised annotation has exactly
  one location.
- The three named mentions in PMID 28483577 keep their type, identifier and span.
- A syntactically valid but nonexistent entity id returns `200` and `[]`.
- The last page of a search holds `count − (total_pages − 1) × page_size` rows, and the page
  after it returns `200` with an empty `results` list.

*Observed values*, 2026-12-19 — a mismatch is drift to investigate, not a bug. The corpus is
rebuilt periodically, so these counts move; which way is not something this page measures.

```text
entity: @GENE_SIRT3 -> ncbi_gene 293615 (rat Sirt3; human SIRT3 is 23410), scope 'All Species'
relations: 3067  (entity as source 645, as target 2423, both ends 1)
top relation: associate @DISEASE_Mitochondrial_Diseases 247
annotations: 51 total, 40 normalised, 3 known mentions matched on type, identifier and span
bad entity id returned an empty list, as expected
search: 11942 papers, 1195 pages; page 1195 holds the last 2, page 1196 is an empty page, not an error
```

## Sources

- PubTator 3 service, API documentation and the three-requests-per-second request — `https://www.ncbi.nlm.nih.gov/research/pubtator3/api`
- Public-domain notice, corpus figures and bulk tree README — `https://ftp.ncbi.nlm.nih.gov/pub/lu/PubTator3/README.txt`
- Species of the sample gene ids, read from NCBI Gene — `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=gene&id=293615,23410,64384`
- Wei C-H, Allot A, Lai P-T, Leaman R, Tian S, Luo L, Jin Q, Wang Z, Chen Q, Lu Z. PubTator 3.0 — an AI-powered literature resource for unlocking biomedical knowledge. *Nucleic Acids Research* 2024. PMID:38572754
