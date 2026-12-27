---
name: gbif
description: Find where and when an organism has been recorded, through GBIF's open API — 3.9 billion occurrence records with coordinates, dates and basis of record, plus the Backbone Taxonomy that collapses synonyms into one key space. Records carry their publishers' own CC0, CC BY or CC BY-NC licence, so the skill filters out non-commercial rows server-side and re-checks every record.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, biodiversity, occurrence-records, taxonomy]
covers: [gbif, species occurrence, occurrence records, biodiversity, species distribution, range map, geographic distribution, presence records, citizen science, inaturalist, herbarium specimen, museum specimen, preserved specimen, human observation, fossil specimen, backbone taxonomy, taxonomic name resolution, synonym, homonym, scientific name matching, darwin core, latitude longitude, event date, basis of record, invasive species, plants, birds, insects, fungi, mammals]
papers: [PMID:33526679, PMID:27250865, "doi:10.1111/2041-210X.13152", "doi:10.1111/j.1756-1051.2011.01167.x", "doi:10.15468/39omei"]
access: [open, registered]
datasets: ["https://api.gbif.org/v1/enumeration/basic/License", "https://api.gbif.org/v1/enumeration/license", "https://api.gbif.org/v1/species/match?name=Puma%20concolor&strict=true", "https://api.gbif.org/v1/occurrence/search?limit=0&taxonKey=2435099&license=CC0_1_0&license=CC_BY_4_0&hasCoordinate=true&occurrenceStatus=PRESENT", "https://api.gbif.org/v1/dataset/d7dddbf4-2cf0-4f39-9b2a-bb099caae36c"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-27
  against: GBIF public API v1 at api.gbif.org read over plain HTTPS with no key, no account and no contact header / corpus 3,922,465,581 indexed occurrences at the time of the run / GBIF Backbone Taxonomy dataset d7dddbf4 / Python 3.13 standard library only, curl 8.14.1 / Linux x86-64
  executed: 12
  unverified: 0
---

# GBIF — occurrence records and the Backbone Taxonomy

GBIF (the Global Biodiversity Information Facility) answers a question no other
registry skill answers: **where and when has a named organism actually been
recorded.** It indexes 3.92 billion occurrence records — each with a scientific
name, usually coordinates and a date, and always a statement of what kind of
observation it was — contributed by tens of thousands of datasets. Its second
product is the **Backbone Taxonomy**, a reconciled name index that collapses
synonyms and homonyms from dozens of upstream nomenclators into one integer key
space and reports *how* a name matched.

**Read this before any code: GBIF grants you nothing, and the records are not
uniformly licensed.** GBIF is a publication framework, not the owner or
custodian of the data. Each data publisher chooses the licence for its own
records, from three Creative Commons options — CC0 1.0, CC BY 4.0, and
**CC BY-NC 4.0, which forbids commercial use**. On the day of verification the
non-commercial share was **686,722,438 records, 17.51% of the corpus**, and for
a single charismatic vertebrate it can be the majority. Any use beyond personal
non-commercial research must therefore **filter on the record's own licence**,
and must attribute the CC BY share. This skill filters server-side, verifies the
filter took effect, and re-checks every returned record. The terms are published
at `https://www.gbif.org/terms` and `https://www.gbif.org/terms/data-user`;
those pages cannot be fetched by an automated client (see *Terms of use*), so
read them in an ordinary browser before relying on this summary.

The boundary against neighbouring skills is clean. `ncbi-datasets` and `gtdb`
answer *what genome does this organism have*; `silva` answers *what rRNA
sequence sits at this taxonomic position*. All three are sequence-anchored and
none holds a place or a date. GBIF covers described life whether or not anything
was sequenced, and holds no sequences at all.

## Terms of use

Three facts govern every query, and all three are machine-readable rather than
matters of interpretation.

**One: the licence vocabulary is enforced in the data model.** Two enumeration
endpoints give the two halves of it — the names the *filter* accepts, and the
legalcode URLs that come back *in a record*. They are positionally
corresponding, and a client needs both: you query with the first spelling and
re-check with the second.

```bash
curl -sS https://api.gbif.org/v1/enumeration/basic/License
curl -sS https://api.gbif.org/v1/enumeration/license
```

```text
["CC0_1_0","CC_BY_4_0","CC_BY_NC_4_0","UNSPECIFIED","UNSUPPORTED"]
["http://creativecommons.org/publicdomain/zero/1.0/legalcode","http://creativecommons.org/licenses/by/4.0/legalcode","http://creativecommons.org/licenses/by-nc/4.0/legalcode","UNSPECIFIED","UNSUPPORTED"]
```

**Two: there is no unlicensed residue.** Faceting the whole corpus by licence
returned three buckets that sum to exactly the unfiltered count — 2,757,667,655
CC BY + 686,722,438 CC BY-NC + 478,075,488 CC0 = 3,922,465,581, the same number
the unfiltered count reports. Every indexed occurrence carries one of the three,
so `license=CC0_1_0&license=CC_BY_4_0` is a complete description of the
commercially usable corpus and the remainder is exactly the NC share. The
proportions are an **observed value**, dated above; that the three buckets
partition the corpus is the **invariant**.

**Three: the Backbone Taxonomy is unconditionally usable with attribution.**
Dataset `d7dddbf4-2cf0-4f39-9b2a-bb099caae36c` reports
`"license": "http://creativecommons.org/licenses/by/4.0/legalcode"`, so the
name-resolution half of this skill carries no non-commercial exposure at all.
Only occurrence records need filtering.

**Attribution is a retained field, not an afterthought.** For the CC BY share
you must credit the publisher, so keep `datasetKey` on every row you keep. The
registry composes the citation for you, access date included, at
`/v1/dataset/{key}` under `citation.text`.

**Do not fetch the portal.** `www.gbif.org` sits behind a bot protection that
returns **HTTP 403** to automated clients — to `curl` with a browser user agent,
and also to a real headless Chromium, because the block is on the network the
request comes from rather than on how it introduces itself. `/robots.txt` is
itself a 403 interstitial. So a licence re-check that scrapes the terms page
fails by construction: read `/v1/enumeration/license` instead, which is the
authoritative machine-readable form and is not blocked. `api.gbif.org` has never
been blocked in any observation here.

## Access, and what the skill will not do

**Search, species and registry are open.** No API key, no account, no
click-through, and no contact header — GBIF does not operate a polite-pool
convention, so there is nothing to supply and nothing to register. Ten rapid
sequential searches all returned 200 with no 429 and no `Retry-After`.

**Bulk download is credential-gated, and this skill stays off it.** Both
download routes answer 401 without credentials — `GET /v1/occurrence/download`
returns `Access Denied`, and `POST /v1/occurrence/download/request` with a valid
predicate returns `Access is denied`. A GBIF account is free and self-service,
which is why `access:` declares `registered` alongside `open`; but obtaining one
means handing over personal details, so **the skill never registers an account
and never asks you to**. Everything below runs on the open paged search API. If
you want the DOI-citable download archive, create the account yourself and use
GBIF's own tooling.

Responses are cached (`cache-control: public, max-age=600`) and carry two
undocumented counters, `x-varnish-rli` and `x-varnish-rlg`, alongside
`via: 1.1 prodapicache-vh.gbif.org (Varnish/9.0)`. They look like rate-limit
counters. Nothing documents them and ten rapid calls did not trip a limit, but a
long harvest should watch them and back off rather than assume they mean nothing.

## The licence filter fails open

This is the trap that puts non-commercial data into a commercial product, and it
deserves to be first because nothing in the response signals it.

**A misspelled filter *name* is silently ignored. A misspelled filter *value*
is a 400.** All the danger sits in the name.

```bash
curl -sS "https://api.gbif.org/v1/occurrence/search?limit=0&license=CC0_1_0"
curl -sS "https://api.gbif.org/v1/occurrence/search?limit=0&licence=CC0_1_0"
curl -sS "https://api.gbif.org/v1/occurrence/search?limit=0&nonsenseParam=42"
curl -sS -o /dev/null -w '%{http_code}\n' "https://api.gbif.org/v1/occurrence/search?limit=0&license=CC_BY"
```

| query | result |
|---|---|
| `license=CC0_1_0` | 200, count 478,075,488 — the filter applied |
| `licence=CC0_1_0` (British spelling) | **200, count 3,922,465,581 — the entire corpus** |
| `nonsenseParam=42` | 200, count 3,922,465,581 — ignored in the same way |
| `license=CC_BY` (bad value) | 400, `Cannot parse CC_BY into a known License` |

One letter turns a licence filter into no filter at all, and the response is a
cheerful 200 containing all 686 million CC BY-NC records. The same shape bites
elsewhere: **`country` is the query parameter and `countryCode` is the response
field**, so copying the name out of a record gives you `countryCode=DK`, which
is ignored and returns the whole corpus, where `country=DK` returns 69,264,275.
And `country=DENMARK` parses to nothing and returns **count 0** — a plausible
value that reads as a true absence. Only genuinely unparseable values
(`country=XX`) earn a 400.

**So never trust the query string. Assert the filter bit.** A licence-filtered
count must be strictly less than the unfiltered count for the same query, and
every retained record's own `license` must be one of the two permissive
legalcode URLs.

```python
import json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"
OK_LICENCES = {
    "http://creativecommons.org/publicdomain/zero/1.0/legalcode",
    "http://creativecommons.org/licenses/by/4.0/legalcode",
}

def get(path, params):
    url = API + path + "?" + urllib.parse.urlencode(params, doseq=True)
    with urllib.request.urlopen(url, timeout=120) as r:
        return json.load(r)

def usable_count(**criteria):
    """Count records a commercial product may redistribute, proving the filter applied."""
    bare = get("/occurrence/search", dict(criteria, limit=0))["count"]
    filtered = get("/occurrence/search",
                   dict(criteria, limit=0, license=["CC0_1_0", "CC_BY_4_0"]))["count"]
    if filtered >= bare:
        raise SystemExit(
            "licence filter did not apply: %d filtered vs %d unfiltered — check the "
            "parameter spelling, it is 'license'" % (filtered, bare))
    return filtered, bare

filtered, bare = usable_count(taxonKey=2435099)
print("Puma concolor: %d of %d records are CC0 or CC BY (%.0f%%)"
      % (filtered, bare, 100.0 * filtered / bare))
```

```text
Puma concolor: 14888 of 32480 records are CC0 or CC BY (46%)
```

The guard is the point. With `licence` misspelled, `filtered` equals the whole
corpus, which is not less than `bare`, and the run stops instead of shipping
686 million non-commercial records.

**Filter on the record's licence, never on the dataset's.** iNaturalist
Research-grade Observations (`50c9509d-22c7-4a22-a47d-8c48425ef4a7`) is
registered under CC BY-NC 4.0, yet its 177,858,349 records split
146,125,267 CC BY-NC / 22,449,839 CC BY / 9,283,243 CC0. Rejecting the dataset
on its registry licence throws away **31.7 million usable records**; trusting it
the other way would be worse. The record-level field is the one that governs.

### Where a record's licence comes from

The field is not a free gift from GBIF, and knowing how it is derived tells you
when to trust it. The occurrence-level `license` is **publisher-supplied free
text**. GBIF parses it; if it resolves to one of the three Creative Commons
options, that value stands. If it is blank, unparseable, or a licence outside
the three — which is the case for most occurrences — the record **inherits its
dataset's licence** instead. The dataset licence is itself constrained to the
same three options, which is why the three facet buckets partition the corpus
exactly — the fallback can never land outside the vocabulary.

Both consequences are visible in a sample of the largest occurrence datasets:

```python
import json, urllib.parse, urllib.request
API = "https://api.gbif.org/v1"

def api(path, params):
    url = API + path + "?" + urllib.parse.urlencode(params, doseq=True)
    with urllib.request.urlopen(url, timeout=120) as r:
        return json.load(r)

# A spread of datasets: does the record-licence facet match the dataset licence?
ds = api("/dataset/search", {"limit": 12, "type": "OCCURRENCE"})["results"]
print("%-38s %-22s %s" % ("dataset", "registry licence", "record-licence facet"))
mixed = 0
for d in ds:
    k = d["key"]
    lic = (d.get("license") or "?").rsplit("/legalcode", 1)[0].rsplit("/", 2)[-2:]
    lic = "/".join(lic) if d.get("license") else "?"
    f = api("/occurrence/search", {"limit": 0, "datasetKey": k,
                                   "facet": "license", "facetLimit": 10})
    buckets = {c["name"]: c["count"] for fa in f.get("facets", []) for c in fa["counts"]}
    if len(buckets) > 1:
        mixed += 1
    print("%-38s %-22s %s" % (d["title"][:36], lic, buckets or "(no records)"))
print("\ndatasets with more than one record licence in this sample: %d of %d" % (mixed, len(ds)))
```

```text
dataset                                registry licence       record-licence facet
iNaturalist Research-grade Observati   by-nc/4.0              {'CC_BY_NC_4_0': 146125267, 'CC_BY_4_0': 22449839, 'CC0_1_0': 9283243}
Observation.org, Nature data from ar   by-nc/4.0              {'CC_BY_NC_4_0': 140061158}
Artportalen                            zero/1.0               {'CC0_1_0': 124486095}
DOF/BirdLife Denmark - Observations    by-nc/4.0              {'CC_BY_NC_4_0': 39265983}
Norwegian Species Observation Servic   by/4.0                 {'CC_BY_4_0': 39080452}
Australian Microbiome 16S (Bacteria)   zero/1.0               {'CC0_1_0': 34766568}
Macro-moth distribution records for    by-nc/4.0              {'CC_BY_NC_4_0': 30822537}
BSBI data from several English count   by-nc/4.0              {'CC_BY_NC_4_0': 28951391, 'CC0_1_0': 104413, 'CC_BY_4_0': 5228}
Australian Microbiome 16S (Bacteria)   zero/1.0               {'CC0_1_0': 28715556}
Southern African Bird Atlas Project    by/4.0                 {'CC_BY_4_0': 25687526}
BirdLife Australia, Birdata            by-nc/4.0              {'CC_BY_NC_4_0': 23812371}
International Barcode of Life projec   by/4.0                 {'CC_BY_4_0': 23514096}

datasets with more than one record licence in this sample: 2 of 12
```

Most datasets show exactly one bucket, equal to their registry licence — those
publishers supply no per-record value, so every record inherits it. The mixed
ones are publishers that do supply parsable per-record licences, and they are
the whole reason the dataset licence is the wrong thing to filter on.

The practical rule is unchanged and now has a reason behind it. Filter
server-side on `license`, keep `datasetKey` for attribution, and re-check each
returned record's own field. Note the one thing this mechanism does **not**
give you: a record whose publisher wrote something GBIF could not parse is
indistinguishable afterwards from one that carried no licence at all. Both
arrive as the dataset's licence, with nothing to mark the difference, so
"the record says CC BY" can mean "the publisher said so" or merely "nobody
said otherwise".

## Resolve a name to a key, and gate the match

`/v1/species/match` takes a name and returns a Backbone key. It is the right
entry point and it is **confidently wrong by default**: ambiguity, misspellings
and bad hints all arrive as HTTP 200.

```python
import json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"

def match(name, rank="SPECIES", **hints):
    """Resolve a scientific name to a Backbone key, or refuse to guess."""
    params = dict(hints, name=name, strict="true")
    url = API + "/species/match?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=60) as r:
        m = json.load(r)
    if m.get("matchType") in (None, "NONE"):
        raise SystemExit("no confident match for %r: %s"
                         % (name, m.get("note", "matchType NONE")))
    if m.get("rank") != rank:
        raise SystemExit("matched %r at rank %s, not %s — got %r"
                         % (name, m.get("rank"), rank, m.get("scientificName")))
    # A synonym's usageKey counts only records filed under the synonym.
    key = m["speciesKey"] if m.get("status") == "SYNONYM" else m["usageKey"]
    return key, m

key, m = match("Puma concolor")
print(key, m["scientificName"], m["status"], m["matchType"], m["confidence"])
```

```text
2435099 Puma concolor (Linnaeus, 1771) ACCEPTED EXACT 99
```

Four failure modes make that wrapper necessary, every one of them observed:

- **A homonym returns no key at all.** `?name=Prunella` →
  `{"matchType": "NONE", "note": "Multiple equal matches for Prunella"}`.
  *Prunella* is both a mint genus and an accentor genus. Code doing
  `resp["usageKey"]` raises `KeyError`; `resp.get("usageKey")` returns `None`,
  which reads as "no such species". A `note` with `matchType: NONE` means
  **ambiguous**, never absent. An empty `?name=` returns the same shape with
  `"note": "No name given"`.
- **A misspelling matches the genus with higher confidence than a correct fuzzy
  match gets.** `?name=Abies albaa` → `matchType: HIGHERRANK`, **confidence
  94**, `usageKey` 2684876 — the genus *Abies*. A correctly fuzzy-matched
  species, `?name=Panthera tigirs` → `matchType: FUZZY`, confidence 93. So
  confidence does not separate them; `matchType` and `rank` do.
- **A wrong hint is answered at confidence 99.** `?name=Puma concolor&kingdom=Plantae`
  — exactly what bad upstream metadata supplies — returns `usageKey: 6`,
  `rank: KINGDOM`, `scientificName: Plantae`, **confidence 99**. Feed that to
  occurrence search and you have queried the plant kingdom.
- **`strict=true` fixes all three**, which is why it is the default above. With
  it, `Abies albaa` returns `matchType: NONE`, and
  `Puma concolor&kingdom=Plantae` returns `NONE` with
  `"note": "No match because of too little confidence"`. It is strictly safer:
  it converts a confidently wrong key into a refusal you can handle.

**And a synonym hands you a key that under-reports by 99%.** The match returns
`usageKey` pointing at the *synonym* record:

```python
import json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"

def count(**criteria):
    url = API + "/occurrence/search?" + urllib.parse.urlencode(dict(criteria, limit=0),
                                                               doseq=True)
    with urllib.request.urlopen(url, timeout=120) as r:
        return json.load(r)["count"]

with urllib.request.urlopen(
        API + "/species/match?name=" + urllib.parse.quote("Chrysanthemum leucanthemum"),
        timeout=60) as r:
    m = json.load(r)

for label in ("usageKey", "acceptedUsageKey", "speciesKey"):
    k = m.get(label)
    print("%-17s %-8s %10d occurrences" % (label, k, count(taxonKey=k)))
print("status:", m["status"], "| accepted name key is the one to query")
```

```text
usageKey          3134125        9387 occurrences
acceptedUsageKey  7222149       13534 occurrences
speciesKey        8848598      945296 occurrences
status: SYNONYM | accepted name key is the one to query
```

*Chrysanthemum leucanthemum* is a synonym of *Leucanthemum vulgare*. Querying
the returned `usageKey` gives 9,387 records — **1.0% of the 945,296** filed
under the accepted species. When `status` is `SYNONYM`, query `speciesKey`.

**A malformed key is not an error either.** `?taxonKey=notanumber` returns
`{"count": 0, "endOfRecords": true}`, indistinguishable from a real key with no
records — while `/v1/species/999999999` *does* return 404 and
`/v1/dataset/not-a-uuid` returns 400 `Invalid UUID string: not-a-uuid`. You
cannot generalise one endpoint's strictness to another: **validate a key against
`/v1/species/{key}` before believing a zero count.**

## What a record is, and what it is not

A licence-filtered page returns records carrying `key`, `datasetKey`,
`publishingOrgKey`, `license`, `scientificName`, `decimalLatitude` /
`decimalLongitude`, `eventDate`, `basisOfRecord`, `occurrenceStatus` and the
three country fields (`country`, `countryCode`, `publishingCountry`).

Three defaults will quietly answer a different question from the one you asked.

**Nothing is filtered for you.** Of the 32,480 *Puma concolor* records, 48
assert the animal was **not** there and 6,625 have no coordinates at all. A
"where does it live" question has to say so explicitly:
`hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT`. On the
licence-filtered set that takes 14,888 → 10,627 with coordinates and presence,
→ **9,532** once records flagged with geospatial issues are dropped too.

**The response vocabulary is not the filter vocabulary.** `occurrenceStatus`
accepts `PRESENT` and `DETECTED` as aliases — both return 32,432, against 48 for
`ABSENT` — but **every record comes back as `DETECTED`**; `PRESENT` never
appears in a response. So
`[r for r in rows if r["occurrenceStatus"] == "PRESENT"]` is reliably empty on a
perfectly good response. Filter server-side and do not re-test the value.

**`basisOfRecord` mixes fossils and captive animals into "where it lives."** On
the licence-filtered *Puma concolor* set: HUMAN_OBSERVATION 7,845,
PRESERVED_SPECIMEN 4,932, MACHINE_OBSERVATION 1,264, **FOSSIL_SPECIMEN 281**,
MATERIAL_SAMPLE 263, MATERIAL_CITATION 151, OBSERVATION 130, OCCURRENCE 21,
**LIVING_SPECIMEN 1**. A distribution map built without restricting
`basisOfRecord` includes a fossil range and a zoo.

## Facets count, but they are not totals

Facets are the cheapest way to see a corpus, and they do not reconcile.

```bash
curl -sS "https://api.gbif.org/v1/occurrence/search?limit=0&taxonKey=2435099&facet=country&facetLimit=10"
curl -sS "https://api.gbif.org/v1/occurrence/search?limit=0&taxonKey=2435099&facet=country&facetLimit=400"
```

| facetLimit | buckets | bucket sum | `count` | shortfall |
|---:|---:|---:|---:|---:|
| 10 (default) | 10 | 30,119 | 32,480 | 2,361 |
| 400 | 32 | 31,175 | 32,480 | **1,305** |

The default truncates to ten buckets **with no truncation flag in the
response**, so a sum that looks plausible is simply short. Raising the limit to
cover every bucket still leaves 1,305 unaccounted for, because facets drop
records whose faceted field is null. **Never reconstruct a total from facets** —
take totals from `count`.

Two facets do reconcile, and the difference is instructive: `basisOfRecord` and
`license` sum exactly to `count` on the sets above, because those fields are
never null. Reconciliation is a property of the field, not of faceting, so check
it rather than assume it.

**Facet the licence per query, not once.** The NC share is 17.51% corpus-wide
but **54% for *Puma concolor*** (17,592 of 32,480), because citizen-science
platforms dominate charismatic vertebrates. A global proportion tells you
nothing about your taxon.

**Counts are cached and drift.** Two unfiltered counts minutes apart will differ
by thousands. Report them as approximate, and never diff two counts taken at
different times as though the difference were a real change.

## Page out a result set

Paging is hard-capped, and the cap is on `offset + limit`, not on offset alone.

```bash
curl -sS -o /dev/null -w '%{http_code}\n' "https://api.gbif.org/v1/occurrence/search?taxonKey=212&limit=1&offset=100000"
curl -sS "https://api.gbif.org/v1/occurrence/search?taxonKey=212&limit=300&offset=99800"
curl -sS "https://api.gbif.org/v1/occurrence/search?taxonKey=2435099&limit=10000" | head -c 60
```

```text
200
Max offset of 100001 exceeded: 99800 + 300
{"offset":0,"limit":300,"endOfRecords":false,"count":32480,
```

Note what each line shows. `offset=100000&limit=1` succeeds and reports
`count: 2282435777, endOfRecords: false` — the API says there is far more and
will not serve it. `offset=99800&limit=300` fails even though the offset is well
under the cap, and the message names the sum. And **`limit` is silently clamped
to 300**: ask for 10,000 and the response echoes `"limit":300`, so a paginator
computing page boundaries from its *requested* limit skips 97% of the records.

So: **design every query to resolve under 100,001 rows**, and shard anything
larger. Year is usually the cleanest axis, since `year` accepts a range.

```python
import json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"
BASE = {"taxonKey": 2435099, "license": ["CC0_1_0", "CC_BY_4_0"],
        "hasCoordinate": "true", "hasGeospatialIssue": "false",
        "occurrenceStatus": "PRESENT"}

def count(**extra):
    url = API + "/occurrence/search?" + urllib.parse.urlencode(
        dict(BASE, limit=0, **extra), doseq=True)
    with urllib.request.urlopen(url, timeout=120) as r:
        return json.load(r)["count"]

total = count()
print("whole set: %d — %s" % (total, "one query" if total <= 100001 else "must shard"))
for span in ("1900,1999", "2000,2019", "2020,2026"):
    print("  year=%-10s %6d" % (span, count(year=span)))
```

```text
whole set: 9532 — one query
  year=1900,1999    1210
  year=2000,2019    4932
  year=2020,2026    2702
```

Shard until every shard is under the cap, then page each with `limit=300` and
the `offset` the *response* reports rather than the one you asked for. Stop on
`endOfRecords: true`.

## Get the files

The deliverable is a licence-clean, attributed table on disk. This writes two
files: the records, and the dataset citations they oblige you to carry.

```python
import csv, json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"
OK_LICENCES = {
    "http://creativecommons.org/publicdomain/zero/1.0/legalcode",
    "http://creativecommons.org/licenses/by/4.0/legalcode",
}
FIELDS = ["key", "datasetKey", "license", "scientificName", "decimalLatitude",
          "decimalLongitude", "eventDate", "basisOfRecord", "occurrenceStatus",
          "countryCode"]

def api(path, params):
    url = API + path + "?" + urllib.parse.urlencode(params, doseq=True)
    with urllib.request.urlopen(url, timeout=120) as r:
        return json.load(r)

def harvest(**criteria):
    """Page a licence-filtered set, re-checking every record's own licence."""
    query = dict(criteria, license=["CC0_1_0", "CC_BY_4_0"],
                 hasCoordinate="true", hasGeospatialIssue="false",
                 occurrenceStatus="PRESENT")
    bare = api("/occurrence/search", dict(criteria, limit=0))["count"]
    total = api("/occurrence/search", dict(query, limit=0))["count"]
    if total >= bare:
        raise SystemExit("licence filter did not apply (%d vs %d)" % (total, bare))
    if total > 100001:
        raise SystemExit("%d rows exceeds the paging cap — shard by year first" % total)

    rows, offset = [], 0
    while True:
        page = api("/occurrence/search", dict(query, limit=300, offset=offset))
        for rec in page["results"]:
            if rec.get("license") not in OK_LICENCES:
                raise SystemExit("server returned a %s record — refusing the page"
                                 % rec.get("license"))
            rows.append({f: rec.get(f) for f in FIELDS})
        if page["endOfRecords"]:
            break
        offset += page["limit"]          # the echoed limit, never the requested one
    return rows, total

rows, total = harvest(taxonKey=2435099)
print("harvested %d of %d rows" % (len(rows), total))

with open("gbif_occurrences.csv", "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=FIELDS)
    w.writeheader()
    w.writerows(rows)

# CC BY obliges attribution, so emit the citation for every dataset represented.
with open("gbif_citations.txt", "w") as fh:
    for dk in sorted({r["datasetKey"] for r in rows}):
        meta = api("/dataset/" + dk, {})
        fh.write((meta.get("citation") or {}).get("text", meta["title"]) + "\n")

print("wrote gbif_occurrences.csv and gbif_citations.txt")
```

```text
harvested 9532 of 9532 rows
wrote gbif_occurrences.csv and gbif_citations.txt
```

`citation.text` arrives complete, with the DOI and the access date already in
it — for example *"iNaturalist contributors, iNaturalist (2026). iNaturalist
Research-grade Observations. iNaturalist.org. Occurrence dataset
https://doi.org/10.15468/ab3s5x accessed via GBIF.org on 2026-12-27."* Ship that
file alongside any redistributed extract.

For a set too large to page, shard first and call `harvest` per shard:

```python
import json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"
CAP = 100001

def count(**criteria):
    url = API + "/occurrence/search?" + urllib.parse.urlencode(
        dict(criteria, limit=0), doseq=True)
    with urllib.request.urlopen(url, timeout=120) as r:
        return json.load(r)["count"]

def shards(lo=1700, hi=2026, **criteria):
    """Split a year range until every shard fits under the paging cap. A single
    year still over the cap is reported, never silently returned as pageable."""
    todo, out = [(lo, hi)], []
    while todo:
        a, b = todo.pop()
        n = count(year="%d,%d" % (a, b), **criteria)
        if n == 0:
            continue
        if n <= CAP:
            out.append(("%d,%d" % (a, b), n, True))
        elif a == b:
            out.append(("%d,%d" % (a, b), n, False))
        else:
            mid = (a + b) // 2
            todo += [(a, mid), (mid + 1, b)]
    return sorted(out)

CRITERIA = {"taxonKey": 8848598, "license": ["CC0_1_0", "CC_BY_4_0"],
            "hasCoordinate": "true"}

plan = shards(**CRITERIA)
pageable = [s for s in plan if s[2]]
oversize = [s for s in plan if not s[2]]
print("total rows: %d" % count(**CRITERIA))
print("shards: %d pageable, %d over the cap" % (len(pageable), len(oversize)))
print("largest pageable shard: %d" % max(n for _, n, _ in pageable))
for span, n, _ in oversize:
    print("  year=%s holds %d rows — needs a second axis" % (span, n))
```

```text
total rows: 648641
shards: 10 pageable, 0 over the cap
largest pageable shard: 94347
```

*Leucanthemum vulgare* splits into ten pageable shards, so `harvest` can be
called once per shard. A shard still over the cap at a single year has to be
split on a second axis — `country`, or `datasetKey` — by the same recursion,
which is why the function flags those rather than returning them as pageable.
Class Aves (`taxonKey=212`) is the realistic worst case: licence-filtered and
with coordinates it holds **210,676,841 records for 2024 alone and 230,053,664
for 2025**, so year is nowhere near sufficient on its own.

## Try it

**Data.** The GBIF public API, no key and no account:
`https://api.gbif.org/v1`. The licence vocabulary comes from
`/v1/enumeration/license`; the worked taxon is *Puma concolor*, Backbone key
2435099, whose records carry their publishers' own CC0 / CC BY / CC BY-NC
licences as described above.

**Run.** Standard library only.

```python
import json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"

def api(path, params):
    url = API + path + "?" + urllib.parse.urlencode(params, doseq=True)
    with urllib.request.urlopen(url, timeout=120) as r:
        return json.load(r)

# 1. The permissive legalcode URLs, read from the service rather than hardcoded.
legalcodes = api("/enumeration/license", {})
ok = {u for u in legalcodes if "by-nc" not in u and u.startswith("http")}
print("1. permissive legalcodes:", len(ok))

# 2. Resolve the name strictly, and refuse a non-species match.
m = api("/species/match", {"name": "Puma concolor", "strict": "true"})
if m.get("matchType") == "NONE" or m.get("rank") != "SPECIES":
    raise SystemExit("name did not resolve to a species: %r" % m)
key = m["speciesKey"] if m.get("status") == "SYNONYM" else m["usageKey"]
print("2. %s -> key %d (%s, %s)" % (m["canonicalName"], key, m["status"], m["matchType"]))

# 3. The licence filter must strictly reduce the count, or it did not apply.
bare = api("/occurrence/search", {"taxonKey": key, "limit": 0})["count"]
usable = api("/occurrence/search", {"taxonKey": key, "limit": 0,
                                    "license": ["CC0_1_0", "CC_BY_4_0"]})["count"]
if usable >= bare:
    raise SystemExit("licence filter did not apply: %d vs %d" % (usable, bare))
print("3. %d of %d records are CC0 or CC BY" % (usable, bare))

# 4. A misspelled filter NAME is ignored — the guard above is what catches it.
typo = api("/occurrence/search", {"taxonKey": key, "limit": 0,
                                  "licence": ["CC0_1_0"]})["count"]
print("4. misspelled 'licence=' returns %d (unfiltered: %s)" % (typo, typo == bare))

# 5. Every returned record honours the filter, checked client-side.
page = api("/occurrence/search", {"taxonKey": key, "limit": 300,
                                  "license": ["CC0_1_0", "CC_BY_4_0"],
                                  "hasCoordinate": "true",
                                  "occurrenceStatus": "PRESENT"})
leaked = [r["key"] for r in page["results"] if r.get("license") not in ok]
print("5. %d records returned, %d outside the permissive set" % (len(page["results"]), len(leaked)))
print("   echoed limit:", page["limit"], "| statuses:",
      sorted({r.get("occurrenceStatus") for r in page["results"]}))
```

**Expect.**

```text
1. permissive legalcodes: 2
2. Puma concolor -> key 2435099 (ACCEPTED, EXACT)
3. 14888 of 32480 records are CC0 or CC BY
4. misspelled 'licence=' returns 32480 (unfiltered: True)
5. 300 records returned, 0 outside the permissive set
   echoed limit: 300 | statuses: ['DETECTED']
```

**Invariants** — a failure here means this page is wrong. There are exactly two
permissive legalcode URLs. `Puma concolor` resolves to key 2435099 under a
strict match. The licence-filtered count is strictly below the unfiltered one;
the misspelled `licence=` count equals the unfiltered one. No returned record
falls outside the permissive set. The echoed `limit` is 300, and every returned
`occurrenceStatus` is `DETECTED`.

**Observed values**, measured 2026-12-27 and expected to drift upward: the two
counts in line 3, and the matching figure in line 4. A change there is drift to
investigate, not a defect. If line 4 ever stops equalling the unfiltered count,
GBIF has started rejecting unknown parameters — check the release notes before
removing the guard, because the guard is harmless either way.

## Sources

- GBIF API v1, `https://api.gbif.org/v1` — occurrence search, `species/match`,
  the dataset registry, and the two licence enumerations.
- GBIF terms of use and data user agreement, `https://www.gbif.org/terms` and
  `https://www.gbif.org/terms/data-user`. Not fetchable by an automated client;
  read them in an ordinary browser.
- GBIF Backbone Taxonomy, dataset `d7dddbf4-2cf0-4f39-9b2a-bb099caae36c`,
  `doi:10.15468/39omei`, CC BY 4.0.
- GBIF data blog, "GBIF occurrence license processing" — the published account of
  how a record-level licence is parsed and when it falls back to the dataset's.
  The fallback behaviour described above was re-measured against the live API
  rather than taken from the post.
