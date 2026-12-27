---
name: gbif
description: Find where and when an organism has been recorded, through GBIF's open API — 3.9 billion occurrence records with coordinates, dates and basis of record, plus the Backbone Taxonomy that collapses synonyms into one key space. Records carry their publishers' own CC0, CC BY or CC BY-NC licence, so the skill filters out non-commercial rows server-side and re-checks every record.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, biodiversity, occurrence-records, taxonomy]
covers: [gbif, species occurrence, occurrence records, biodiversity, species distribution, range map, geographic distribution, presence records, citizen science, inaturalist, herbarium specimen, museum specimen, preserved specimen, human observation, fossil specimen, backbone taxonomy, taxonomic name resolution, synonym, homonym, scientific name matching, darwin core, latitude longitude, event date, basis of record, invasive species, plants, birds, insects, fungi, mammals]
papers: [PMID:33526679, PMID:27250865, "doi:10.1111/2041-210X.13152", "doi:10.1111/j.1756-1051.2011.01167.x", "doi:10.48580/d477p"]
access: [open, registered]
datasets: ["https://api.gbif.org/v1/enumeration/basic/License", "https://api.gbif.org/v1/enumeration/license", "https://api.gbif.org/v1/species/match?name=Puma%20concolor&strict=true", "https://api.gbif.org/v1/occurrence/search?limit=0&taxonKey=2435099&license=CC0_1_0&license=CC_BY_4_0&hasCoordinate=true&occurrenceStatus=PRESENT", "https://api.gbif.org/v1/dataset/d7dddbf4-2cf0-4f39-9b2a-bb099caae36c"]
allowed-tools: Read, Bash
verified:
  date: 2026-12-27
  against: GBIF public API v1 at api.gbif.org read over plain HTTPS with no key, no account and no contact header / corpus 3,922,499,083 indexed occurrences at the time of the run / GBIF Backbone Taxonomy dataset d7dddbf4, build 2023-08-28 / Python 3.14.6 standard library only, curl 8.7.1 / macOS 26
  executed: 11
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
a single charismatic vertebrate it is the majority: 15,184 of 25,811 *Puma
concolor* records with coordinates, 59%. Any use beyond personal
non-commercial research must therefore **filter on the record's own licence**,
and must attribute the CC BY share. This skill filters server-side, proves the
filter took effect from the filtered set's own licence facet, and re-checks
every returned record. The terms are published at
`https://www.gbif.org/terms` and `https://www.gbif.org/terms/data-user`; those
pages cannot be fetched by an automated client (see *Terms of use*), so read
them in an ordinary browser before relying on this summary.

The boundary against neighbouring skills is clean. `ncbi-datasets` and `gtdb`
answer *what genome does this organism have*; `silva` answers *what rRNA
sequence sits at this taxonomic position*. All three are sequence-anchored:
the sequence is the record, and the taxonomy is a label on it. GBIF is
occurrence-anchored — the record is a place, a date and an observation — and it
covers described life whether or not anything was sequenced. **GBIF does hold
sequences**: it publishes a *DNA derived data* extension, and a record pulled
from the Australian Microbiome 16S dataset carries a `dna_sequence` field inside
it. What GBIF does not offer is sequence retrieval or sequence search — you
cannot ask it for a gene, only for an occurrence that happens to carry one. Go
to the sequence archives for sequences, and come here for where and when.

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

**Write that vocabulary out as an allowlist and check the service against it,
never the other way round.** Deriving "permissive" from the service — by, say,
keeping every URL that does not contain `by-nc` — makes the gate rest on the
absence of a lowercase substring, so a re-spelled URL or a licence GBIF adds
later reads as permissive by default. The code below compares both enumerations
whole and in order against a written-out table, and a mismatch stops the run.

**Two: on the day of verification there was no unlicensed residue.** Faceting
the whole corpus by licence returned three buckets that sum to exactly the
unfiltered count — 2,757,675,973 CC BY + 686,722,438 CC BY-NC + 478,100,672 CC0
= 3,922,499,083, the same number the unfiltered count reports. The two sentinel
values the enumerations carry, `UNSPECIFIED` and `UNSUPPORTED`, matched zero
records: `license=UNSPECIFIED` and `license=UNSUPPORTED` both return count 0,
corpus-wide and for *Puma concolor*.

Note the bound on that honestly. A single observed partition, on one day, does
not establish that the sentinels will always be absent — they exist in the
vocabulary, so GBIF can use them. Both the proportions and the empty sentinels
are **observed values**, dated above. What the code treats as load-bearing is
not "the sentinels are empty" but "the buckets of *this* result set sum to
*this* result set's own count, and every bucket is in the allowlist" — checked
per query, in the same request that returns the count.

**Three: the Backbone Taxonomy is a checklist, and its licence is a checklist's
licence.** Dataset `d7dddbf4-2cf0-4f39-9b2a-bb099caae36c` has
`"type": "CHECKLIST"` and
`"license": "http://creativecommons.org/licenses/by/4.0/legalcode"`, so the
name-resolution half of this skill carries no non-commercial exposure. That
licence governs **the taxonomy**, not the occurrences matched to it: a CC BY
checklist does not relicense a CC BY-NC record that resolved through it. Only
occurrence records need filtering, and they are filtered on their own field.

**Record field governs; dataset licence is the fallback, not the authority.**
Every occurrence carries a `license`, and that field is what decides whether
you may redistribute the row. Where a publisher supplied no parsable value GBIF
fills the field from the dataset's licence — so the field is sometimes the
publisher's statement and sometimes the registry's default, and the two are
indistinguishable afterwards. That is a reason to be careful about what the
field *means*, not a reason to filter on the dataset instead: see *Where a
record's licence comes from*.

**Attribution is a retained field, not an afterthought.** For the CC BY share
you must credit the publisher, so keep `datasetKey` on every row you keep. The
registry composes the citation for you, access date included, at
`/v1/dataset/{key}` under `citation.text` — and because attribution is a
condition of the grant rather than a courtesy, resolve every citation *before*
writing any extract, not after.

**Do not fetch the portal.** `www.gbif.org` sits behind a bot protection that
returns **HTTP 403**. Both `https://www.gbif.org/terms` and
`.../terms/data-user` answer 403 to `curl` with a generic user agent and to
`curl` with a current desktop-Chrome user agent alike, so the block is not on
how the client introduces itself. `/robots.txt` is itself a 403 interstitial. A
licence re-check that scrapes the terms page therefore fails by construction:
read `/v1/enumeration/license` instead, which is the authoritative
machine-readable form and is not blocked. Every `api.gbif.org` request made in
this verification answered 200 or a documented 4xx; none was met with a
bot-protection 403.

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
GBIF's own tooling — and note what you take on by doing so: **a download
predicate carries no licence restriction unless you put one in it, and the
archive you get back is not checked by anything on this page.** An archive
obtained that way can contain CC BY-NC rows. Put a licence clause in the
predicate, or re-check the archive's own `license` column before using it.

Responses are cached (`cache-control: public, max-age=600`) and carry two
undocumented headers, `x-varnish-rli: 17` and `x-varnish-rlg: 250`, alongside
`via: 1.1 prodapicache-vh.gbif.org (Varnish/9.0)`. Both held those values
unchanged across ten rapid sequential searches, so they read as configured
rate-limit *settings* rather than per-client counters. Nothing documents them
and nothing here has tripped a limit, so what a limit looks like when reached is
unmeasured: a long harvest should watch for a 429 and a `Retry-After` rather
than assume these two headers will warn it.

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
S="taxonKey=2435099&hasCoordinate=true&occurrenceStatus=PRESENT"
curl -sS "https://api.gbif.org/v1/occurrence/search?limit=0&$S"
curl -sS "https://api.gbif.org/v1/occurrence/search?limit=0&$S&license=CC0_1_0&license=CC_BY_4_0"
curl -sS "https://api.gbif.org/v1/occurrence/search?limit=0&$S&license=CC_BY_NC_4_0"
```

| query | result |
|---|---|
| `license=CC0_1_0` | 200, count 478,100,672 — the filter applied |
| `licence=CC0_1_0` (British spelling) | **200, count 3,922,499,083 — the entire corpus** |
| `nonsenseParam=42` | 200, count 3,922,499,083 — ignored in the same way |
| `license=CC_BY` (bad value) | 400, `Cannot parse CC_BY into a known License` |
| one scope, no licence filter | 25,811 |
| the same scope, `license` added | 10,627 |
| the same scope, `license=CC_BY_NC_4_0` | 15,184 — and 10,627 + 15,184 = 25,811 exactly |

One letter turns a licence filter into no filter at all, and the response is a
cheerful 200 containing all 686 million CC BY-NC records. The same shape bites
elsewhere: **`country` is the query parameter and `countryCode` is the response
field**, so copying the name out of a record gives you `countryCode=DK`, which
is ignored and returns the whole corpus, where `country=DK` returns 69,264,275.
And `country=DENMARK` parses to nothing and returns **count 0** — a plausible
value that reads as a true absence. Only genuinely unparseable values
(`country=XX`) earn a 400.

**So never trust the query string, and do not try to catch this with a count
comparison.** "Filtered is less than unfiltered" fails in both directions: a
scope that is genuinely all-permissive gives equal counts legitimately, and any
*other* criterion added alongside the licence — coordinates, geospatial issues,
presence — lowers the count on its own while the licence parameter is being
ignored. An inequality between two differently-scoped counts proves nothing
about which parameter moved them.

**What does prove it is the licence facet of the filtered set itself.** Ask for
the filtered count and `facet=license` in the *same* request, and read the
buckets that come back. If the parameter applied, every bucket is permissive.
If the name was misspelled, a `CC_BY_NC_4_0` bucket is sitting right there. One
request, one snapshot, nothing inferred from a difference between two numbers
taken at different times. That is what `usable()` under *Get the files* does,
and it is the gate every path on this page runs through.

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

Both consequences are visible in a sample of the largest occurrence datasets.
The keys are printed because two of the twelve share a title prefix and are
different datasets:

```python
import json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"

def api(path, params):
    url = API + path + "?" + urllib.parse.urlencode(params, doseq=True)
    req = urllib.request.Request(url, headers={"User-Agent": "gbif-skill/1.0"})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)

ds = api("/dataset/search", {"limit": 12, "type": "OCCURRENCE"})["results"]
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
    print("%s  %-10s %s" % (k, lic, d["title"][:58].rstrip()))
    print("    %s" % (buckets or "(no records)"))
print("\ndatasets with more than one record licence in this sample: %d of %d"
      % (mixed, len(ds)))
```

```text
50c9509d-22c7-4a22-a47d-8c48425ef4a7  by-nc/4.0  iNaturalist Research-grade Observations
    {'CC_BY_NC_4_0': 146125267, 'CC_BY_4_0': 22449839, 'CC0_1_0': 9283243}
8a863029-f435-446a-821e-275f4f641165  by-nc/4.0  Observation.org, Nature data from around the World
    {'CC_BY_NC_4_0': 140061158}
38b4c89f-584c-41bb-bd8f-cd1def33e92f  zero/1.0   Artportalen
    {'CC0_1_0': 124486095}
95db4db8-f762-11e1-a439-00145eb45e9a  by-nc/4.0  DOF/BirdLife Denmark - Observations from DOFbasen
    {'CC_BY_NC_4_0': 39265983}
b124e1e0-4755-430f-9eab-894f25a9b59c  by/4.0     Norwegian Species Observation Service
    {'CC_BY_4_0': 39080452}
227eb73f-9b53-4a66-b2ef-e12c960d76ba  zero/1.0   Australian Microbiome 16S (Bacteria) Dataset of Aquatic Sa
    {'CC0_1_0': 34766568}
a86201a4-fa20-44e5-ade2-68ea3563cfa8  by-nc/4.0  Macro-moth distribution records for the UK from Butterfly
    {'CC_BY_NC_4_0': 30822537}
36555a0c-8361-42c4-9f78-805816266f2e  by-nc/4.0  BSBI data from several English counties, up to 2018
    {'CC_BY_NC_4_0': 28951391, 'CC0_1_0': 104413, 'CC_BY_4_0': 5228}
ed868722-2b6f-45b6-8c0f-d8b376858b35  zero/1.0   Australian Microbiome 16S (Bacteria) Dataset of Terrestria
    {'CC0_1_0': 28715556}
906e6978-e292-4a8b-9c39-adf6bb0f3323  by/4.0     Southern African Bird Atlas Project 2
    {'CC_BY_4_0': 25687526}
4bf1cca8-832c-4891-9e17-7e7a65b7cc81  by-nc/4.0  BirdLife Australia, Birdata
    {'CC_BY_NC_4_0': 23812371}
040c5662-da76-4782-a48e-cdea1892d14c  by/4.0     International Barcode of Life project (iBOL)
    {'CC_BY_4_0': 23514096}

datasets with more than one record licence in this sample: 2 of 12
```

Every count in that table is an **observed value**, measured 2026-12-27 against
a corpus that only grows: the Norwegian dataset stood at 39,029,080 eleven days
earlier. Expect them to be larger when you run it; what is stable is the shape.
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
and bad hints all arrive as HTTP 200. `strict=true` is a large improvement and
is not a fix — measure what it does rather than trusting the name of the flag.

```python
import json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"

def api(path, params):
    url = API + path + "?" + urllib.parse.urlencode(params, doseq=True)
    req = urllib.request.Request(url, headers={"User-Agent": "gbif-skill/1.0"})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)

CASES = (("Puma concolor", {}), ("Puma concolorr", {}), ("Abies albaa", {}),
         ("Prunella", {}), ("Puma concolor", {"kingdom": "Plantae"}))
print("%-16s %-22s %-7s %-10s %-5s %-8s %-9s %s"
      % ("name", "hint", "strict", "matchType", "conf", "rank", "usageKey", "note"))
for name, hint in CASES:
    for strict in ("false", "true"):
        m = api("/species/match", dict(hint, name=name, strict=strict))
        print("%-16s %-22s %-7s %-10s %-5s %-8s %-9s %s"
              % (name, str(hint) if hint else "-", strict, m.get("matchType"),
                 m.get("confidence"), m.get("rank"), m.get("usageKey"),
                 m.get("note") or "-"))
```

```text
name             hint                   strict  matchType  conf  rank     usageKey  note
Puma concolor    -                      false   EXACT      99    SPECIES  2435099   -
Puma concolor    -                      true    EXACT      99    SPECIES  2435099   -
Puma concolorr   -                      false   FUZZY      96    SPECIES  2435099   -
Puma concolorr   -                      true    FUZZY      97    SPECIES  2435099   -
Abies albaa      -                      false   HIGHERRANK 94    GENUS    2684876   -
Abies albaa      -                      true    NONE       None  None     None      -
Prunella         -                      false   NONE       None  None     None      Multiple equal matches for Prunella
Prunella         -                      true    NONE       None  None     None      Multiple equal matches for Prunella
Puma concolor    {'kingdom': 'Plantae'} false   HIGHERRANK 99    KINGDOM  6         -
Puma concolor    {'kingdom': 'Plantae'} true    NONE       None  None     None      No match because of too little confidence
```

Four match types, four different things, and they must be handled separately.

- **`EXACT`** — the name string matched a Backbone usage. The only type that
  should be accepted without a second thought, and even then check the `rank`
  and `status`: `Panthera tigris tigris` is an `EXACT` match at
  **`SUBSPECIES`**, and `Felis concolor` is an `EXACT` match with
  `status: SYNONYM`.
- **`FUZZY`** — the name you gave is **not** a name GBIF holds; a near neighbour
  was substituted. `strict=true` does **not** suppress this: `Puma concolorr`
  returns `FUZZY` at confidence 97 under `strict=true` and hands back the
  cougar's key. Treat it as a refusal and correct the spelling, or you have
  silently queried a different name from the one in your data.
- **`HIGHERRANK`** — the species was not found and a genus, family or kingdom
  was returned instead, at a confidence that does not distinguish it from a good
  match. `Abies albaa` returns `HIGHERRANK` at **confidence 94**, higher than a
  correctly fuzzy-matched species gets. A wrong hint does the same thing at
  **confidence 99**: `?name=Puma concolor&kingdom=Plantae` returns
  `usageKey: 6`, `rank: KINGDOM` — feed that to occurrence search and you have
  queried the plant kingdom. `strict=true` does suppress this, which is most of
  what the flag buys.
- **`NONE`** — three different outcomes wearing one label: **absent**,
  **ambiguous**, and **below the confidence threshold**. `note` sometimes says
  which: `Prunella` is a mint genus and an accentor genus, and the response says
  `"Multiple equal matches for Prunella"`; `Puma concolor&kingdom=Plantae` under
  `strict=true` says `"No match because of too little confidence"`; an empty
  `?name=` says `"No name given"`. **An absent `note` distinguishes nothing.**
  `Zzzzyx qqqqqwwww` and `Qwertyus asdfghus` — names GBIF does not hold at all —
  return `NONE` with `note: null`, and so does `Abies albaa` under
  `strict=true`, which is a near neighbour below the threshold rather than an
  absence. So read the note when there is one, and when there is not, do not
  conclude the name does not exist. Code doing `resp["usageKey"]` raises
  `KeyError` on all of them, and `resp.get("usageKey")` returns `None`, which
  reads as "no such species" in every case.

So: accept `EXACT`, refuse the other three by name, verify the rank is the rank
you intended, and then **verify the key itself** — the key is what the
occurrence index is filtered on, so read it back from `/v1/species/{key}` and
compare it against the match that proposed it. That endpoint also returns
`datasetKey`, which must be the Backbone's `d7dddbf4-…`; see *The Backbone is
one checklist among several* below for why that matters. `resolve()` under
*Get the files* does all of this.

**Do not compare GBIF's answer against the string you sent it.** That is the
obvious way to write the check and it is wrong, because **the name you type is
usually not the name GBIF returns**. Eighteen name forms through
`?strict=true`, measured 2026-12-27:

| name sent | `canonicalName` returned | matchType | rank |
|---|---|---|---|
| `Puma concolor` | `Puma concolor` | EXACT | SPECIES |
| `Escherichia coli` | `Escherichia coli` | EXACT | SPECIES |
| `Bellis perennis` | `Bellis perennis` | EXACT | SPECIES |
| `Rosa canina L.` | `Rosa canina` | EXACT | SPECIES |
| `Abies alba Mill.` | `Abies alba` | EXACT | SPECIES |
| `Quercus × rosacea` | `Quercus rosacea` | EXACT | SPECIES |
| `Mentha x piperita` | `Mentha piperita` | EXACT | SPECIES |
| `Platanus × acerifolia` | `Platanus acerifolia` | EXACT | SPECIES |
| `Drosophila (Sophophora) melanogaster` | `Drosophila melanogaster` | EXACT | SPECIES |
| `Homo sapiens subsp. sapiens` | `Homo sapiens sapiens` | EXACT | SUBSPECIES |
| `Salix alba x fragilis` | `Salix alba x fragilis` | EXACT | SPECIES |
| `Chrysanthemum leucanthemum` | `Chrysanthemum leucanthemum` | EXACT | SPECIES |
| `Felis concolor` | `Felis concolor` | EXACT | SPECIES |
| `Panthera tigris tigris` | `Panthera tigris tigris` | EXACT | SUBSPECIES |
| `Taraxacum officinale agg.` | — | NONE | — |
| `Prunella` | — | NONE | — |
| `Abies albaa` | — | NONE | — |
| `Puma concolorr` | `Puma concolor` | FUZZY | SPECIES |

**Eight of the first twelve differ from what was sent, and seven of those eight
are good `EXACT` matches at the rank asked for.** The author citation —
`Rosa canina L.`, `Abies alba Mill.` — is how a botanist writes a name and the
normal form in a herbarium dataset, which is exactly the data this skill is for.
A check that demanded equality with the input would refuse all seven.

So `resolve()` compares **response against response**: the `canonicalName` the
match reported against the `canonicalName` of the record its key points at.
Across the eighteen forms above, those two agree in every case where both carry
the field. The one case where they cannot be compared is a hybrid:
`Salix alba x fragilis` resolves to key 10132381, whose record has
`"nameType": "HYBRID"` and `"canonicalName": null`, with the name only in
`scientificName` — so that is the fallback, and only there. `scientificName` is
**not** safe as the primary comparison: it disagrees between the two endpoints
in four of the eighteen, on hybrid-sign spacing (`Quercus × rosacea Bechst.`
against `Quercus ×rosacea Bechst.`) and on authorship
(`Panthera tigris tigris (Linnaeus, 1758)` against `Panthera tigris tigris`).

`resolve()` as written was then run against **nineteen cases**: the fourteen
forms above that should resolve, each at the rank it actually sits at, and five
that must be refused — the three `NONE`s, the `FUZZY`, and
`Homo sapiens subsp. sapiens` asked for at `rank="SPECIES"` when it is a
subspecies. It accepted fourteen and refused five.

Nineteen cases and eighteen name forms are a **sample**, not a survey of the name
space, and these are **observed values** on one day. What the comparison
establishes is narrow and worth stating: the key points at the name the match
reported. It does not establish that GBIF matched the string you sent — so report
the resolved name to the reader rather than asserting it equals their input.
*"`Rosa canina L.` resolved to `Rosa canina`, key 3002461"* is more use than a
refusal.

**And a synonym hands you a key that under-reports by 99%.** The match returns
`usageKey` pointing at the *synonym* record:

```python
import json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"

def api(path, params=None):
    url = API + path + ("?" + urllib.parse.urlencode(params, doseq=True) if params else "")
    req = urllib.request.Request(url, headers={"User-Agent": "gbif-skill/1.0"})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)

m = api("/species/match", {"name": "Chrysanthemum leucanthemum"})
for label in ("usageKey", "acceptedUsageKey", "speciesKey"):
    k = m.get(label)
    t = api("/species/%d" % k)
    n = api("/occurrence/search", {"limit": 0, "taxonKey": k})["count"]
    print("%-17s %-8s %-11s %-10s %8d occurrences"
          % (label, k, t["rank"], t["taxonomicStatus"], n))
print("status:", m["status"], "| query the accepted SPECIES key")
```

```text
usageKey          3134125  SPECIES     SYNONYM        9387 occurrences
acceptedUsageKey  7222149  SUBSPECIES  ACCEPTED      13534 occurrences
speciesKey        8848598  SPECIES     ACCEPTED     945296 occurrences
status: SYNONYM | query the accepted SPECIES key
```

Read the ranks in that table before reading the counts. `acceptedUsageKey` is
**not** the accepted species — it is an accepted **subspecies**,
*Leucanthemum vulgare* subsp. *vulgare*, a narrower concept than the species.
`speciesKey` is the parent species, *Leucanthemum vulgare*. The three counts
are therefore three different questions, and the "99%" headline is measured
against the **species**: 9,387 of 945,296, or 1.0%. Against the subspecies the
synonym key returns 69% as many records, not 1%. When the usage is a synonym,
query `speciesKey` — and know which denominator you are quoting.

**Read "is this usage a pointer?" off `acceptedKey`, not off the status name.**
`/v1/enumeration/basic/TaxonomicStatus` lists nine values, and two tests that
look equivalent are both wrong. `taxonomicStatus == "ACCEPTED"` refuses
**DOUBTFUL** names, which are ordinary usable keys: *Escherichia coli* is
`DOUBTFUL` in the Backbone and holds **204,980 occurrences**. `speciesKey == key`
refuses accepted **subspecies**, which carry their parent species in that field.
What separates them is `acceptedKey`: a usage that points at another one has it,
and a usage that is the taxon does not. Measured over 480 Backbone usages, 40 per
status per rank at both SPECIES and SUBSPECIES:

| status | Backbone species | `acceptedKey` | `speciesKey == key` |
|---|---:|---|---|
| `ACCEPTED` | 2,614,593 | never | species yes, subspecies no |
| `DOUBTFUL` | 105,132 | never | species yes, subspecies no |
| `SYNONYM` | 1,952,350 | always | no |
| `HETEROTYPIC_SYNONYM` | 141,639 | always | no |
| `HOMOTYPIC_SYNONYM` | 166,396 | always | no |
| `PROPARTE_SYNONYM` | 14,212 | always | no |
| `MISAPPLIED` | 0 | — | — |
| `AMBIGUOUS_SYNONYM` | — | — | — |
| `PROVISIONALLY_ACCEPTED` | — | — | — |

Bound that honestly: 40 usages per cell is a sample, not a census, and three of
the nine statuses had nothing to measure. `MISAPPLIED` returned **count 0** at
rank SPECIES, and `AMBIGUOUS_SYNONYM` and `PROVISIONALLY_ACCEPTED` are **HTTP
400** as a `status` filter on `/v1/species/search` — the enumeration lists two
values that endpoint will not accept. Testing the structural field rather than
the status name is what lets the wrapper handle all three without having seen
one.

### The Backbone is one checklist among several

The occurrence index is matched to the **Backbone Taxonomy**, dataset
`d7dddbf4-…`, whose current build stamps itself `2023-08-28`. Backbone keys are
integers, and `taxonKey` on `/v1/occurrence/search` means a Backbone integer
key. GBIF also serves other checklists: `/v2/species/match` takes a
`checklistKey`, and the Catalogue of Life
(`7ddf754f-d193-4cc9-b351-99906754a03b`) resolves *Puma concolor* to **`4QHKG`**
— a string, in a different key space.

That matters because the key spaces are not interchangeable and the API does not
say so:

```text
GET /v1/occurrence/search?limit=0&taxonKey=4QHKG
  200  {"offset":0,"limit":0,"endOfRecords":true,"count":0,"results":[],"facets":[]}
GET /v1/species/4QHKG
  400
```

A key taken from another checklist, or read off a page keyed to one, produces a
**plausible zero** from occurrence search — the same silent shape
`taxonKey=notanumber` produces. `/v1/species/{key}` is stricter and answers 400,
which is why `resolve()` checks the key there and checks the `datasetKey` it
comes back with.

**A malformed key is not an error either.** `?taxonKey=notanumber` returns
`{"count": 0, "endOfRecords": true}`, indistinguishable from a real key with no
records — while `/v1/species/999999999` *does* return 404 and
`/v1/dataset/not-a-uuid` returns 400 `Invalid UUID string: not-a-uuid`. You
cannot generalise one endpoint's strictness to another: **validate a key against
`/v1/species/{key}` before believing a zero count.**

## What a record is, and what it is not

A licence-filtered page returns records carrying `key`, `datasetKey`,
`publishingOrgKey`, `license`, `scientificName`, `taxonKey`, `speciesKey`,
`decimalLatitude` / `decimalLongitude`, `eventDate`, `basisOfRecord`,
`occurrenceStatus` and the three country fields (`country`, `countryCode`,
`publishingCountry`).

Four defaults will quietly answer a different question from the one you asked.

**Nothing is filtered for you.** Of the 32,480 *Puma concolor* records, 48
assert the animal was **not** there and 6,625 have no coordinates at all. A
"where does it live" question has to say so explicitly:
`hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT`. On the
licence-filtered set that takes 14,888 → 10,627 with coordinates and presence,
→ **9,532** once records flagged with geospatial issues are dropped too.

**The response vocabulary is not the filter vocabulary.**
`/v1/enumeration/basic/OccurrenceStatus` returns four values,
`["PRESENT","ABSENT","DETECTED","NOT_DETECTED"]`, and they are two aliased
pairs: `PRESENT` and `DETECTED` each return 32,432 *Puma concolor* records,
`ABSENT` and `NOT_DETECTED` each return 48. What comes back *in a record* is the
second member of each pair. On a query filtered `occurrenceStatus=PRESENT`,
every record arrives as `DETECTED`; on one filtered `ABSENT`, every record
arrives as `NOT_DETECTED`.
So `[r for r in rows if r["occurrenceStatus"] == "PRESENT"]` is reliably empty
on a perfectly good presence-filtered response. Filter server-side and test for
the returned spelling, not the one you filtered on. The claim is scoped to a
status-filtered query on purpose: on an unfiltered query the absent rows are
0.15% of this taxon, so a page of 300 shows only `DETECTED` and tells you
nothing about what the other spelling does.

**`taxonKey` on a record is not the key you queried.** Filtering
`taxonKey=2435099` returns subspecies rows too, and they carry their own
`taxonKey`: on one 300-row page, 293 rows carried 2435099 and 7 carried
6164590 or 7193927. All 300 carried `speciesKey: 2435099`. So a membership
check belongs on `speciesKey` when you resolved to a species —
`r["taxonKey"] == key` would have rejected 7 legitimate rows.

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
it rather than assume it — which is exactly why `usable()` checks the sum on
every query instead of relying on this paragraph.

**Facet the licence per query, not once.** The NC share is 17.51% corpus-wide
but **54% for *Puma concolor*** (17,592 of 32,480), rising to **59%** once you
require coordinates and presence (15,184 of 25,811), because citizen-science
platforms dominate charismatic vertebrates. A global proportion tells you
nothing about your taxon.

**Counts are cached and drift.** Two unfiltered counts minutes apart will differ
by thousands; the corpus total moved 33,502 between two consecutive days here.
Report them as approximate, and never diff two counts taken at different times
as though the difference were a real change. That is why every licence check
here reads the facet of the one request that returned the count, instead of
comparing two counts taken separately — the one place a cross-request
comparison survives is `harvest`'s final tally of rows against the total it was
given, and there a mismatch is named as possible drift in the refusal itself.

## Page out a result set

Paging is hard-capped, and the cap is on `offset + limit`, not on offset alone.

```bash
curl -sS "https://api.gbif.org/v1/occurrence/search?taxonKey=212&limit=1&offset=100000" | cut -c1-66
curl -sS -o /dev/null -w '%{http_code}\n' "https://api.gbif.org/v1/occurrence/search?taxonKey=2435099&limit=300&offset=99701"
curl -sS "https://api.gbif.org/v1/occurrence/search?taxonKey=2435099&limit=300&offset=99702"; echo
curl -sS "https://api.gbif.org/v1/occurrence/search?taxonKey=2435099&limit=10000" | cut -c1-59
```

```text
{"offset":100000,"limit":1,"endOfRecords":false,"count":2282435777
200
Max offset of 100001 exceeded: 99702 + 300
{"offset":0,"limit":300,"endOfRecords":false,"count":32480,
```

Note what each line shows. For class Aves, `offset=100000&limit=1` succeeds —
the sum is exactly 100,001 — and reports `count: 2282435777,
endOfRecords: false`, so the API says there is far more and will not serve it.
`offset=99701&limit=300` also succeeds, for the same reason: 99,701 + 300 =
100,001. One row further, `offset=99702&limit=300` is a 400 naming the sum.
Those two are run against *Puma concolor*, whose 32,480 rows end long before
either offset — deep-paging class Aves takes about a minute per request — so
what that pair demonstrates is the bound, not a page of data: the bound is
enforced on the arithmetic, regardless of how many rows the query has. And
**`limit` is silently clamped to 300**: ask for 10,000 and the response echoes
`"limit":300`, so a paginator computing page boundaries from its *requested*
limit skips 97% of the records.

**Those four requests carry no licence filter, and two of them return rows.**
They are here to measure the paging bound, not to collect data, and a response
body that reaches your disk or your terminal scrollback can contain CC BY-NC
records whatever the command does with it afterwards. Add
`&license=CC0_1_0&license=CC_BY_4_0` before reusing any of them for anything but
reading a status code.

**The documentation and the service disagree by one, and both matter.** GBIF's
own OpenAPI spec at `https://techdocs.gbif.org/openapi/occurrence.json` says
"we also have a hard limit for any query of 100,000 records. You will get an
error if the offset + limit exceeds 100,000", and describes `offset` as having
"a maximum offset of 100,000". The live service accepts `offset + limit` up to
and including **100,001** and refuses 100,002, as the four requests above show.
The code below takes the measured bound, because that is what a paginator meets
and because `## Try it` pins it, so a tightening to match the documentation
shows up as a failed check rather than as a 400 at the end of a harvest. A
reader who would rather sit inside the documented bound sets `CAP = 100000` and
loses at most one row.

Either number leaves the same defect in a paginator that always asks for 300:
it **overruns inside its own advertised window**. With 100,000 rows to fetch the
last request is `99,900 + 300`, which fails after the first 99,900 rows have
already been delivered. So **clamp the final request** — ask for
`min(300, CAP - offset)` — rather than discovering the bound as a 400 at the end
of a long harvest.

Then: **design every query to resolve under 100,001 rows**, and shard anything
larger. Year is usually the cleanest axis, since `year` accepts a range — but a
year plan is not a partition, and the residue has to be reported rather than
dropped.

```python
import json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"
CAP = 100001
BASE = {"taxonKey": 2435099, "license": ["CC0_1_0", "CC_BY_4_0"],
        "hasCoordinate": "true", "hasGeospatialIssue": "false",
        "occurrenceStatus": "PRESENT"}

def count(**extra):
    url = API + "/occurrence/search?" + urllib.parse.urlencode(
        dict(BASE, limit=0, **extra), doseq=True)
    req = urllib.request.Request(url, headers={"User-Agent": "gbif-skill/1.0"})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)["count"]

total, shown = count(), 0
print("whole set: %d — %s" % (total, "one query" if total <= CAP else "must shard"))
for span in ("1900,1999", "2000,2019", "2020,2026"):
    n = count(year=span)
    shown += n
    print("  year=%-10s %6d" % (span, n))
print("  in none of those spans: %d (undated %d, before 1900 %d)"
      % (total - shown, total - count(year="1,2100"), count(year="1,1899")))
```

```text
whole set: 9532 — one query
  year=1900,1999    1210
  year=2000,2019    4932
  year=2020,2026    2702
  in none of those spans: 688 (undated 659, before 1900 29)
```

Those three spans cover 8,844 of 9,532 rows. The other **688** are in no shard:
659 records carry no year GBIF could parse and 29 fall before 1900. A `year`
range filter excludes both, silently, so a sharded harvest is a harvest of the
dated subset unless you say otherwise — and 7% of a species' records is not a
rounding error. Shard until every shard is under the bound, then page each with
the clamped limit and the `offset` the *response* reports rather than the one
you asked for. Stop on `endOfRecords: true`.

## Get the files

The deliverable is a licence-clean, attributed table on disk. This writes two
files: the records, and the dataset citations they oblige you to carry.

The prelude is the whole licence gate, and it is the *only* licence rule on this
page. `## Try it` carries it byte for byte so that the page's own test exercises
the same gate a reader runs, rather than a second, weaker paraphrase of it.

```python
import json, time, urllib.error, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"
BACKBONE = "d7dddbf4-2cf0-4f39-9b2a-bb099caae36c"
PAGE, CAP = 300, 100001      # the service's ceiling on `limit`, and its bound on offset+limit

# GBIF's licence vocabulary, written out: (filter spelling, legalcode URL as it appears in a
# record, may a commercial product redistribute it). The order is the order both enumeration
# endpoints publish. This table is the allowlist; the service is checked against it, never the
# other way round, so a value GBIF adds upstream stops the run instead of defaulting to
# permissive. This block and the one under `## Try it` carry this prelude byte for byte.
LICENCES = (
    ("CC0_1_0",      "http://creativecommons.org/publicdomain/zero/1.0/legalcode", True),
    ("CC_BY_4_0",    "http://creativecommons.org/licenses/by/4.0/legalcode",       True),
    ("CC_BY_NC_4_0", "http://creativecommons.org/licenses/by-nc/4.0/legalcode",    False),
)
SENTINELS = ("UNSPECIFIED", "UNSUPPORTED")
PERMISSIVE = [f for f, _, ok in LICENCES if ok]
PERMISSIVE_URLS = frozenset(u for _, u, ok in LICENCES if ok)
FILTER_NAMES = frozenset(f for f, _, _ in LICENCES)

def api(path, params=None, tries=3):
    """One GET. Retried only on a TRANSPORT error — a dropped connection or a TLS EOF, both
    of which this API does over a long harvest. An HTTP status is an answer and is never
    retried, because a retried refusal is a refusal ignored. An error document served with
    HTTP 200 is refused rather than returned."""
    url = API + path + ("?" + urllib.parse.urlencode(params, doseq=True) if params else "")
    req = urllib.request.Request(url, headers={"User-Agent": "gbif-skill/1.0"})
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                body = json.load(r)
            break
        except urllib.error.HTTPError:
            raise                                  # 4xx/5xx: the service has answered
        except (urllib.error.URLError, OSError):
            if attempt == tries - 1:
                raise
            time.sleep(2 ** attempt)
    if isinstance(body, dict) and "error" in body:
        raise SystemExit("GBIF answered 200 with an error document for %s: %r" % (path, body))
    return body

def check_licence_vocabulary():
    """Stop unless GBIF's licence vocabulary is the one LICENCES was written for. Both
    enumerations are compared whole and in order, so a new licence, a dropped one, a
    reordering, or one URL repeated is a refusal rather than a row classed permissive."""
    filters, urls = api("/enumeration/basic/License"), api("/enumeration/license")
    for name, got in (("basic/License", filters), ("license", urls)):
        if not isinstance(got, list) or not all(isinstance(x, str) for x in got):
            raise SystemExit("/enumeration/%s is not a list of strings: %r" % (name, got))
    want_f = [f for f, _, _ in LICENCES] + list(SENTINELS)
    want_u = [u for _, u, _ in LICENCES] + list(SENTINELS)
    for what, want, got in (("filter spellings", want_f, filters),
                            ("legalcode URLs", want_u, urls)):
        if got != want:
            raise SystemExit("GBIF's licence %s have changed — re-read the vocabulary before "
                             "trusting any licence filter.\n  added:   %r\n  removed: %r\n"
                             "  moved:   %r\n  want %r\n  got  %r"
                             % (what,
                                [v for v in got if v not in want],
                                [v for v in want if v not in got],
                                [v for v in want
                                 if v in got and want.index(v) != got.index(v)],
                                want, got))
    return len(PERMISSIVE_URLS)

def usable(**criteria):
    """Rows of ONE scope a commercial product may redistribute, with the proof that the
    `license` parameter applied: the licence facet of the filtered set itself. One request,
    one snapshot, so no drift between two counts can fake it and no inequality is trusted —
    a misspelled parameter name leaves a CC_BY_NC_4_0 bucket in the facet, and that is the
    refusal. Returns (count, buckets)."""
    r = api("/occurrence/search", dict(criteria, limit=0, license=PERMISSIVE,
                                       facet="license", facetLimit=10))
    total = r["count"]
    if not isinstance(total, int) or total < 0:
        raise SystemExit("count is not a non-negative integer: %r" % (total,))
    buckets = {c["name"]: c["count"] for f in r.get("facets", []) for c in f["counts"]}
    unknown = sorted(set(buckets) - FILTER_NAMES)
    if unknown:
        raise SystemExit("licence facet carries a value outside the vocabulary: %r" % unknown)
    outside = {n: c for n, c in buckets.items() if n not in PERMISSIVE}
    if outside:
        raise SystemExit("the licence filter did NOT apply — the filtered set still carries "
                         "%r. The parameter is spelled 'license', not 'licence'." % outside)
    if sum(buckets.values()) != total:
        raise SystemExit("licence facet sums to %d against a count of %d — part of this set "
                         "carries no licence label, so none of it can be used"
                         % (sum(buckets.values()), total))
    return total, buckets

def resolve(name, rank="SPECIES"):
    """Resolve a scientific name to the Backbone key the occurrence index is filtered on.
    `strict=true` suppresses the higher-rank fallback and the low-confidence match; it does
    NOT suppress fuzzy matching, so every match type is handled by name.

    The key is then read back from /species/{key} and compared against the match that
    proposed it. The comparison is deliberately NOT against `name`: GBIF answers with its own
    canonical form, so an author citation, a hybrid sign or `subsp.` in the string you send
    makes the two differ on a perfectly good match. What this establishes is that the key
    points at the name the match reported -- which is the thing the occurrence filter will
    use -- not that GBIF matched the string you sent. The resolved name is returned so the
    caller can report it."""
    m = api("/species/match", {"name": name, "strict": "true"})
    mt = m.get("matchType")
    if mt not in ("EXACT", "FUZZY", "HIGHERRANK", "NONE"):
        raise SystemExit("unknown matchType %r for %r — GBIF's vocabulary has moved" % (mt, name))
    if mt == "NONE":
        raise SystemExit("no match for %r. NONE means absent, ambiguous, or below the "
                         "confidence threshold, and GBIF does not say which; note=%r"
                         % (name, m.get("note")))
    if mt == "HIGHERRANK":
        raise SystemExit("%r matched only at %s (%r), not at %s"
                         % (name, m.get("rank"), m.get("scientificName"), rank))
    if mt == "FUZZY":
        raise SystemExit("%r is not a name GBIF holds; it fuzzy-matched %r at confidence %s. "
                         "Correct the spelling rather than accepting the guess"
                         % (name, m.get("scientificName"), m.get("confidence")))
    if not isinstance(m.get("usageKey"), int):
        raise SystemExit("match for %r carries no integer usageKey: %r" % (name, m))
    usage = api("/species/%d" % m["usageKey"])
    mc, uc = m.get("canonicalName"), usage.get("canonicalName")
    if isinstance(mc, str) and isinstance(uc, str):
        if mc != uc:
            raise SystemExit("the match for %r reported %r, but key %d is %r"
                             % (name, mc, m["usageKey"], uc))
    elif isinstance(m.get("scientificName"), str) and isinstance(usage.get("scientificName"), str):
        # A hybrid usage carries no canonicalName at all: GBIF returns nameType HYBRID with
        # the name only in scientificName. Measured over the sample in the prose above,
        # canonicalName agrees between the two endpoints in every case where both carry it,
        # while scientificName disagrees on hybrid-sign spacing and on authorship -- which is
        # why scientificName is the fallback here and never the primary comparison.
        if m["scientificName"] != usage["scientificName"]:
            raise SystemExit("the match for %r reported %r, but key %d is %r"
                             % (name, m["scientificName"], m["usageKey"],
                                usage["scientificName"]))
    else:
        raise SystemExit("the match for %r and the record for key %d carry no name field in "
                         "common, so the key cannot be confirmed to be this name's"
                         % (name, m["usageKey"]))
    if usage.get("datasetKey") != BACKBONE:
        raise SystemExit("key %d sits in checklist %s, not the Backbone (%s) that the "
                         "occurrence index is matched to"
                         % (m["usageKey"], usage.get("datasetKey"), BACKBONE))
    # Whether a usage IS the taxon or POINTS at another one is read off the record's own
    # structure, not off its status name: a pointer carries `acceptedKey`. Measured over 480
    # Backbone usages, 40 per status per rank — ACCEPTED and DOUBTFUL never carry one, and
    # SYNONYM, HETEROTYPIC_SYNONYM, HOMOTYPIC_SYNONYM and PROPARTE_SYNONYM always do.
    # `speciesKey == key` is NOT a usable test: an accepted SUBSPECIES carries its parent
    # species there. Testing `taxonomicStatus == "ACCEPTED"` is not usable either, because
    # DOUBTFUL names are ordinary, usable keys — Escherichia coli is DOUBTFUL in the Backbone
    # and holds 204,980 occurrences. Reading the structure is also what lets this handle
    # MISAPPLIED, AMBIGUOUS_SYNONYM and PROVISIONALLY_ACCEPTED, which the status enumeration
    # lists and which no Backbone species carried when this was measured.
    if usage.get("acceptedKey") is None:
        key, target = m["usageKey"], usage
    else:                    # a synonym's own key counts only rows filed under the synonym
        key = usage.get("speciesKey")
        if not isinstance(key, int):
            raise SystemExit("%r is a %s with no speciesKey to fall back to"
                             % (name, usage.get("taxonomicStatus")))
        target = api("/species/%d" % key)
    if target.get("rank") != rank or target.get("acceptedKey") is not None:
        raise SystemExit("%r resolves to %r — rank %s, status %s — not a terminal %s usage"
                         % (name, target.get("canonicalName"), target.get("rank"),
                            target.get("taxonomicStatus"), rank))
    return key, usage, target

import csv                      # the exporter's own need; the prelude above is shared verbatim

FIELDS = ["key", "datasetKey", "license", "scientificName", "decimalLatitude",
          "decimalLongitude", "eventDate", "basisOfRecord", "occurrenceStatus",
          "countryCode"]

def harvest(taxon, **criteria):
    """Page one licence-filtered set, checking every row against the species, the licence
    allowlist and the rows already seen. The last request is clamped to the service's
    offset+limit bound instead of overrunning it with a fixed page size."""
    scope = dict(criteria, taxonKey=taxon, hasCoordinate="true",
                 hasGeospatialIssue="false", occurrenceStatus="PRESENT")
    total, buckets = usable(**scope)
    if total == 0:
        raise SystemExit("no permissive rows in this scope — nothing to write")
    if total > CAP:
        raise SystemExit("%d rows is past the %d-row paging bound — shard by year first"
                         % (total, CAP))
    query = dict(scope, license=PERMISSIVE)
    rows, seen, offset = [], set(), 0
    while True:
        want = min(PAGE, CAP - offset)
        if want <= 0:
            raise SystemExit("reached the %d-row paging bound with %d of %d rows"
                             % (CAP, len(rows), total))
        page = api("/occurrence/search", dict(query, limit=want, offset=offset))
        got = page["results"]
        if page["offset"] != offset:
            raise SystemExit("asked for offset %d, response echoes %d" % (offset, page["offset"]))
        if page["limit"] != want:
            raise SystemExit("asked for limit %d, response echoes %d" % (want, page["limit"]))
        if not isinstance(page["endOfRecords"], bool):
            raise SystemExit("endOfRecords is %r, not a boolean" % (page["endOfRecords"],))
        if len(got) > page["limit"]:
            raise SystemExit("page at offset %d carries %d rows against a limit of %d"
                             % (offset, len(got), page["limit"]))
        if len(got) < page["limit"] and not page["endOfRecords"]:
            raise SystemExit("short page at offset %d (%d of %d) with endOfRecords false"
                             % (offset, len(got), page["limit"]))
        for rec in got:
            k = rec.get("key")
            if not isinstance(k, int):
                raise SystemExit("a row at offset %d carries no integer occurrence key" % offset)
            if k in seen:
                raise SystemExit("occurrence %d returned twice — paging is not advancing" % k)
            seen.add(k)
            if rec.get("license") not in PERMISSIVE_URLS:
                raise SystemExit("occurrence %d carries %r — refusing the whole page"
                                 % (k, rec.get("license")))
            if rec.get("speciesKey") != taxon:
                raise SystemExit("occurrence %d is speciesKey %r, not %d"
                                 % (k, rec.get("speciesKey"), taxon))
            if rec.get("occurrenceStatus") != "DETECTED":
                raise SystemExit("occurrence %d has status %r on a PRESENT-filtered query"
                                 % (k, rec.get("occurrenceStatus")))
            if not isinstance(rec.get("datasetKey"), str) or not rec["datasetKey"]:
                raise SystemExit("occurrence %d names no dataset, so it cannot be attributed" % k)
            rows.append({f: rec.get(f) for f in FIELDS})
        if page["endOfRecords"]:
            break
        offset += page["limit"]
    if len(rows) != total:
        raise SystemExit("harvested %d rows against a reported %d. Counts drift between "
                         "requests, so this may be drift rather than a defect — but a "
                         "licence-filtered table is not written on a count it cannot account "
                         "for" % (len(rows), total))
    return rows, total, buckets

def citations(dataset_keys):
    """Resolve every publisher citation BEFORE anything is written. CC BY obliges
    attribution, so a dataset whose identity or citation does not check out stops the run
    with no files on disk rather than leaving a table that cannot lawfully be passed on."""
    out = []
    for dk in sorted(dataset_keys):
        meta = api("/dataset/" + dk)
        if meta.get("key") != dk:
            raise SystemExit("asked for dataset %s and got %r" % (dk, meta.get("key")))
        if meta.get("license") not in PERMISSIVE_URLS | {u for _, u, ok in LICENCES if not ok}:
            raise SystemExit("dataset %s declares licence %r, outside GBIF's vocabulary"
                             % (dk, meta.get("license")))
        text = (meta.get("citation") or {}).get("text")
        if not isinstance(text, str) or not text.strip():
            raise SystemExit("dataset %s publishes no citation text — attribution cannot be "
                             "satisfied, so nothing is written" % dk)
        title = meta.get("title") or ""
        if dk not in text and not (title and title in text):
            raise SystemExit("the citation for %s names neither the key nor the title %r: %r"
                             % (dk, title, text))
        out.append(text.strip())
    return out

print("permissive legalcode URLs:", check_licence_vocabulary())
TAXON, _, _ = resolve("Puma concolor")
rows, total, buckets = harvest(TAXON)
texts = citations({r["datasetKey"] for r in rows})
print("harvested %d of %d rows from %d datasets; licence buckets %s"
      % (len(rows), total, len(texts), buckets))

with open("gbif_occurrences.csv", "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=FIELDS)
    w.writeheader()
    w.writerows(rows)
with open("gbif_citations.txt", "w") as fh:
    fh.write("\n".join(texts) + "\n")
print("wrote gbif_occurrences.csv and gbif_citations.txt")
```

```text
permissive legalcode URLs: 2
harvested 9532 of 9532 rows from 196 datasets; licence buckets {'CC_BY_4_0': 7663, 'CC0_1_0': 1869}
wrote gbif_occurrences.csv and gbif_citations.txt
```

That run takes about six minutes — thirty-two pages plus one registry lookup per
distinct dataset — and writes 9,532 rows and 196 citations. Every number in it
is an observed value; what is fixed is that the two bucket counts sum to the
harvested total and that the harvested total equals the reported one.

Note the order: nothing is written until every citation has resolved. An extract
whose attribution failed halfway is an extract that cannot lawfully be passed
on, and GBIF's Data User Agreement makes publisher acknowledgement a condition
of the grant rather than a nicety — so the run stops with an empty directory
rather than a table and a half-written citation file.

**`api()` retries transport errors, and only those.** Over a run this long
`api.gbif.org` does drop connections: two runs here failed mid-harvest, once with
`http.client.RemoteDisconnected` and once with
`ssl.SSLEOFError: UNEXPECTED_EOF_WHILE_READING`, both during the per-dataset
citation lookups. Three attempts with a 1s then 2s backoff covers that. What it
deliberately does not cover is an HTTP status: a 400 or a 401 is the service
answering, and retrying an answer turns a refusal into a loop. The guard that
proves the paging bound depends on this — it reads a 400 as a result, not as a
failure to retry past.

`citation.text` arrives complete, with the DOI and the access date already in
it — for example *"iNaturalist contributors, iNaturalist (2026). iNaturalist
Research-grade Observations. iNaturalist.org. Occurrence dataset
https://doi.org/10.15468/ab3s5x accessed via GBIF.org on 2026-12-27."* Ship that
file alongside any redistributed extract.

For a set too large to page, shard first and call `harvest` per shard. This
block plans; it does not gate — `harvest` above is what refuses a row whose own
licence is outside the permissive set.

```python
import json, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"
CAP = 100001
PERMISSIVE = ["CC0_1_0", "CC_BY_4_0"]

def count(**criteria):
    url = API + "/occurrence/search?" + urllib.parse.urlencode(
        dict(criteria, limit=0), doseq=True)
    req = urllib.request.Request(url, headers={"User-Agent": "gbif-skill/1.0"})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)["count"]

def shards(lo, hi, **criteria):
    """Split a year range until every shard fits under the paging bound. A single year still
    over the bound is reported, never returned as pageable. Records with no parsable year, or
    a year outside [lo, hi], are in NO shard — the caller is handed the residue."""
    pending, out = [(lo, hi)], []
    while pending:
        a, b = pending.pop()
        n = count(year="%d,%d" % (a, b), **criteria)
        if n == 0:
            continue
        if n <= CAP:
            out.append(("%d,%d" % (a, b), n, True))
        elif a == b:
            out.append(("%d,%d" % (a, b), n, False))
        else:
            mid = (a + b) // 2
            pending += [(a, mid), (mid + 1, b)]
    return sorted(out)

LO, HI = 1700, 2026
CRITERIA = {"taxonKey": 8848598, "license": PERMISSIVE, "hasCoordinate": "true"}

total = count(**CRITERIA)
plan = shards(LO, HI, **CRITERIA)
pageable = [s for s in plan if s[2]]
oversize = [s for s in plan if not s[2]]
print("total rows: %d" % total)
print("shards: %d pageable, %d over the bound" % (len(pageable), len(oversize)))
print("largest pageable shard: %s"
      % (max(n for _, n, _ in pageable) if pageable else "none is pageable"))
covered = sum(n for _, n, _ in plan)
dated = count(year="1,2100", **CRITERIA)
print("rows in no shard: %d — %d with no parsable year, %d with a year outside %d-%d"
      % (total - covered, total - dated, dated - covered, LO, HI))
for span, n, _ in oversize:
    print("  year=%s holds %d rows — needs a second axis" % (span, n))
```

```text
total rows: 648641
shards: 10 pageable, 0 over the bound
largest pageable shard: 94347
rows in no shard: 81965 — 81465 with no parsable year, 500 with a year outside 1700-2026
```

*Leucanthemum vulgare* splits into ten pageable shards, so `harvest` can be
called once per shard — and **about 82,000 of its 648,641 rows, 12.6%, sit in no
shard at all**, almost all of them records with no year GBIF could parse and a
few hundred before 1700. They have to be fetched on another axis or declared
missing, which is why the function hands back the residue instead of leaving the
caller to assume the plan was a partition, and why it prints the split rather
than one number. Read the figures off your own run, not off the fence above: the
three come from separate requests against a corpus that grows, and two runs
twenty minutes apart here gave 81,964 and 81,965. A shard still over
the bound at a single year has to be split on a second axis — `country`, or
`datasetKey` — by the same recursion, which is why the function flags those
rather than returning them as pageable, and why `largest pageable shard` is
printed conditionally: a criteria set where *no* shard is pageable would
otherwise raise `ValueError` out of `max()` instead of reporting the problem.
Class Aves (`taxonKey=212`) is the realistic worst case: licence-filtered and
with coordinates it holds **210,676,841 records for 2024 alone and 230,053,664
for 2025**, so year is nowhere near sufficient on its own.

## Try it

**Data.** The GBIF public API, `https://api.gbif.org/v1` — no API key, no
account, no click-through, no contact header. The licence vocabulary comes from
`/v1/enumeration/basic/License` and `/v1/enumeration/license`; the worked taxon
is *Puma concolor*, Backbone key 2435099, whose records carry their publishers'
own CC0, CC BY or CC BY-NC licences as described above, and the check reads only
the CC0 and CC BY share. All five declared endpoints last confirmed reachable
2026-12-27.

**Run.** Standard library only. The prelude is the one under *Get the files*,
byte for byte, so this section tests the gate a reader actually runs rather than
a second paraphrase of it.

```python
import json, time, urllib.error, urllib.parse, urllib.request

API = "https://api.gbif.org/v1"
BACKBONE = "d7dddbf4-2cf0-4f39-9b2a-bb099caae36c"
PAGE, CAP = 300, 100001      # the service's ceiling on `limit`, and its bound on offset+limit

# GBIF's licence vocabulary, written out: (filter spelling, legalcode URL as it appears in a
# record, may a commercial product redistribute it). The order is the order both enumeration
# endpoints publish. This table is the allowlist; the service is checked against it, never the
# other way round, so a value GBIF adds upstream stops the run instead of defaulting to
# permissive. This block and the one under `## Try it` carry this prelude byte for byte.
LICENCES = (
    ("CC0_1_0",      "http://creativecommons.org/publicdomain/zero/1.0/legalcode", True),
    ("CC_BY_4_0",    "http://creativecommons.org/licenses/by/4.0/legalcode",       True),
    ("CC_BY_NC_4_0", "http://creativecommons.org/licenses/by-nc/4.0/legalcode",    False),
)
SENTINELS = ("UNSPECIFIED", "UNSUPPORTED")
PERMISSIVE = [f for f, _, ok in LICENCES if ok]
PERMISSIVE_URLS = frozenset(u for _, u, ok in LICENCES if ok)
FILTER_NAMES = frozenset(f for f, _, _ in LICENCES)

def api(path, params=None, tries=3):
    """One GET. Retried only on a TRANSPORT error — a dropped connection or a TLS EOF, both
    of which this API does over a long harvest. An HTTP status is an answer and is never
    retried, because a retried refusal is a refusal ignored. An error document served with
    HTTP 200 is refused rather than returned."""
    url = API + path + ("?" + urllib.parse.urlencode(params, doseq=True) if params else "")
    req = urllib.request.Request(url, headers={"User-Agent": "gbif-skill/1.0"})
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                body = json.load(r)
            break
        except urllib.error.HTTPError:
            raise                                  # 4xx/5xx: the service has answered
        except (urllib.error.URLError, OSError):
            if attempt == tries - 1:
                raise
            time.sleep(2 ** attempt)
    if isinstance(body, dict) and "error" in body:
        raise SystemExit("GBIF answered 200 with an error document for %s: %r" % (path, body))
    return body

def check_licence_vocabulary():
    """Stop unless GBIF's licence vocabulary is the one LICENCES was written for. Both
    enumerations are compared whole and in order, so a new licence, a dropped one, a
    reordering, or one URL repeated is a refusal rather than a row classed permissive."""
    filters, urls = api("/enumeration/basic/License"), api("/enumeration/license")
    for name, got in (("basic/License", filters), ("license", urls)):
        if not isinstance(got, list) or not all(isinstance(x, str) for x in got):
            raise SystemExit("/enumeration/%s is not a list of strings: %r" % (name, got))
    want_f = [f for f, _, _ in LICENCES] + list(SENTINELS)
    want_u = [u for _, u, _ in LICENCES] + list(SENTINELS)
    for what, want, got in (("filter spellings", want_f, filters),
                            ("legalcode URLs", want_u, urls)):
        if got != want:
            raise SystemExit("GBIF's licence %s have changed — re-read the vocabulary before "
                             "trusting any licence filter.\n  added:   %r\n  removed: %r\n"
                             "  moved:   %r\n  want %r\n  got  %r"
                             % (what,
                                [v for v in got if v not in want],
                                [v for v in want if v not in got],
                                [v for v in want
                                 if v in got and want.index(v) != got.index(v)],
                                want, got))
    return len(PERMISSIVE_URLS)

def usable(**criteria):
    """Rows of ONE scope a commercial product may redistribute, with the proof that the
    `license` parameter applied: the licence facet of the filtered set itself. One request,
    one snapshot, so no drift between two counts can fake it and no inequality is trusted —
    a misspelled parameter name leaves a CC_BY_NC_4_0 bucket in the facet, and that is the
    refusal. Returns (count, buckets)."""
    r = api("/occurrence/search", dict(criteria, limit=0, license=PERMISSIVE,
                                       facet="license", facetLimit=10))
    total = r["count"]
    if not isinstance(total, int) or total < 0:
        raise SystemExit("count is not a non-negative integer: %r" % (total,))
    buckets = {c["name"]: c["count"] for f in r.get("facets", []) for c in f["counts"]}
    unknown = sorted(set(buckets) - FILTER_NAMES)
    if unknown:
        raise SystemExit("licence facet carries a value outside the vocabulary: %r" % unknown)
    outside = {n: c for n, c in buckets.items() if n not in PERMISSIVE}
    if outside:
        raise SystemExit("the licence filter did NOT apply — the filtered set still carries "
                         "%r. The parameter is spelled 'license', not 'licence'." % outside)
    if sum(buckets.values()) != total:
        raise SystemExit("licence facet sums to %d against a count of %d — part of this set "
                         "carries no licence label, so none of it can be used"
                         % (sum(buckets.values()), total))
    return total, buckets

def resolve(name, rank="SPECIES"):
    """Resolve a scientific name to the Backbone key the occurrence index is filtered on.
    `strict=true` suppresses the higher-rank fallback and the low-confidence match; it does
    NOT suppress fuzzy matching, so every match type is handled by name.

    The key is then read back from /species/{key} and compared against the match that
    proposed it. The comparison is deliberately NOT against `name`: GBIF answers with its own
    canonical form, so an author citation, a hybrid sign or `subsp.` in the string you send
    makes the two differ on a perfectly good match. What this establishes is that the key
    points at the name the match reported -- which is the thing the occurrence filter will
    use -- not that GBIF matched the string you sent. The resolved name is returned so the
    caller can report it."""
    m = api("/species/match", {"name": name, "strict": "true"})
    mt = m.get("matchType")
    if mt not in ("EXACT", "FUZZY", "HIGHERRANK", "NONE"):
        raise SystemExit("unknown matchType %r for %r — GBIF's vocabulary has moved" % (mt, name))
    if mt == "NONE":
        raise SystemExit("no match for %r. NONE means absent, ambiguous, or below the "
                         "confidence threshold, and GBIF does not say which; note=%r"
                         % (name, m.get("note")))
    if mt == "HIGHERRANK":
        raise SystemExit("%r matched only at %s (%r), not at %s"
                         % (name, m.get("rank"), m.get("scientificName"), rank))
    if mt == "FUZZY":
        raise SystemExit("%r is not a name GBIF holds; it fuzzy-matched %r at confidence %s. "
                         "Correct the spelling rather than accepting the guess"
                         % (name, m.get("scientificName"), m.get("confidence")))
    if not isinstance(m.get("usageKey"), int):
        raise SystemExit("match for %r carries no integer usageKey: %r" % (name, m))
    usage = api("/species/%d" % m["usageKey"])
    mc, uc = m.get("canonicalName"), usage.get("canonicalName")
    if isinstance(mc, str) and isinstance(uc, str):
        if mc != uc:
            raise SystemExit("the match for %r reported %r, but key %d is %r"
                             % (name, mc, m["usageKey"], uc))
    elif isinstance(m.get("scientificName"), str) and isinstance(usage.get("scientificName"), str):
        # A hybrid usage carries no canonicalName at all: GBIF returns nameType HYBRID with
        # the name only in scientificName. Measured over the sample in the prose above,
        # canonicalName agrees between the two endpoints in every case where both carry it,
        # while scientificName disagrees on hybrid-sign spacing and on authorship -- which is
        # why scientificName is the fallback here and never the primary comparison.
        if m["scientificName"] != usage["scientificName"]:
            raise SystemExit("the match for %r reported %r, but key %d is %r"
                             % (name, m["scientificName"], m["usageKey"],
                                usage["scientificName"]))
    else:
        raise SystemExit("the match for %r and the record for key %d carry no name field in "
                         "common, so the key cannot be confirmed to be this name's"
                         % (name, m["usageKey"]))
    if usage.get("datasetKey") != BACKBONE:
        raise SystemExit("key %d sits in checklist %s, not the Backbone (%s) that the "
                         "occurrence index is matched to"
                         % (m["usageKey"], usage.get("datasetKey"), BACKBONE))
    # Whether a usage IS the taxon or POINTS at another one is read off the record's own
    # structure, not off its status name: a pointer carries `acceptedKey`. Measured over 480
    # Backbone usages, 40 per status per rank — ACCEPTED and DOUBTFUL never carry one, and
    # SYNONYM, HETEROTYPIC_SYNONYM, HOMOTYPIC_SYNONYM and PROPARTE_SYNONYM always do.
    # `speciesKey == key` is NOT a usable test: an accepted SUBSPECIES carries its parent
    # species there. Testing `taxonomicStatus == "ACCEPTED"` is not usable either, because
    # DOUBTFUL names are ordinary, usable keys — Escherichia coli is DOUBTFUL in the Backbone
    # and holds 204,980 occurrences. Reading the structure is also what lets this handle
    # MISAPPLIED, AMBIGUOUS_SYNONYM and PROVISIONALLY_ACCEPTED, which the status enumeration
    # lists and which no Backbone species carried when this was measured.
    if usage.get("acceptedKey") is None:
        key, target = m["usageKey"], usage
    else:                    # a synonym's own key counts only rows filed under the synonym
        key = usage.get("speciesKey")
        if not isinstance(key, int):
            raise SystemExit("%r is a %s with no speciesKey to fall back to"
                             % (name, usage.get("taxonomicStatus")))
        target = api("/species/%d" % key)
    if target.get("rank") != rank or target.get("acceptedKey") is not None:
        raise SystemExit("%r resolves to %r — rank %s, status %s — not a terminal %s usage"
                         % (name, target.get("canonicalName"), target.get("rank"),
                            target.get("taxonomicStatus"), rank))
    return key, usage, target

N = [0]
def ok(what):
    N[0] += 1
    print("%d. %s" % (N[0], what))

def status(params):
    """HTTP status of one occurrence-search request, without reading the body."""
    try:
        api("/occurrence/search", params)
        return 200
    except urllib.error.HTTPError as e:
        return e.code

# 1. GBIF's licence vocabulary is still the one the allowlist above was written for.
ok("licence vocabulary matches the allowlist — %d permissive legalcode URLs"
   % check_licence_vocabulary())

# 2. The name resolves, and the key that will be queried is read back and checked. The
#    resolved name is reported, not asserted equal to the string sent: GBIF answers in its
#    own canonical form, and for most ordinary name forms the two differ.
NAME = "Puma concolor"
key, usage, target = resolve(NAME)
ok("%s resolved to %s, Backbone key %d (%s, %s, checklist %s)"
   % (NAME, target.get("canonicalName") or target.get("scientificName"), key,
      target["rank"], target["taxonomicStatus"], usage["datasetKey"][:8]))

# 3. One scope, faceted by licence in the very request that counts it, so the partition is
#    checked inside one snapshot rather than across two counts that drift.
SCOPE = {"taxonKey": key, "hasCoordinate": "true", "occurrenceStatus": "PRESENT"}
whole = api("/occurrence/search", dict(SCOPE, limit=0, facet="license", facetLimit=10))
bare = whole["count"]
wb = {c["name"]: c["count"] for f in whole.get("facets", []) for c in f["counts"]}
stray = sorted(set(wb) - FILTER_NAMES)
if stray:
    raise SystemExit("licence facet carries a value outside the vocabulary: %r" % stray)
if sum(wb.values()) != bare:
    raise SystemExit("the licence buckets do not partition this scope: %r sums to %d against "
                     "a count of %d" % (wb, sum(wb.values()), bare))
ok("one scope faceted by licence: %r sums to its own count %d" % (wb, bare))

# 4. The same scope with `license` added. `usable` proves the parameter applied from the
#    filtered set's own facet; the difference against the unfiltered facet is reported, not
#    asserted, because the two counts come from two requests and GBIF's counts drift.
want = wb.get("CC0_1_0", 0) + wb.get("CC_BY_4_0", 0)
good, buckets = usable(**SCOPE)
ok("`license` added to that scope: %d -> %d permissive (unfiltered facet said %d, drift %+d), "
   "%d non-commercial" % (bare, good, want, good - want, wb.get("CC_BY_NC_4_0", 0)))

# 5. The misspelled parameter name is still ignored, which is what the gate exists for —
#    read from its own request's facet, so this too is one snapshot.
typo = api("/occurrence/search", dict(SCOPE, limit=0, licence=PERMISSIVE,
                                      facet="license", facetLimit=10))
tb = {c["name"]: c["count"] for f in typo.get("facets", []) for c in f["counts"]}
if "CC_BY_NC_4_0" not in tb or sum(tb.values()) != typo["count"]:
    raise SystemExit("a misspelled `licence=` no longer returns the unfiltered set: its own "
                     "licence facet is %r against a count of %d. GBIF may have started "
                     "rejecting unknown parameters — read the release notes before relaxing "
                     "anything here, because the guard is harmless either way"
                     % (tb, typo["count"]))
ok("misspelled `licence=` is still ignored — its own facet still carries %d non-commercial "
   "rows against a count of %d" % (tb["CC_BY_NC_4_0"], typo["count"]))

# 6. A real page: every row permissive, distinct, this species, and present.
page = api("/occurrence/search", dict(SCOPE, license=PERMISSIVE, limit=PAGE, offset=0))
rows = page["results"]
if page["offset"] != 0 or page["limit"] != PAGE:
    raise SystemExit("asked offset 0 limit %d, got offset %r limit %r"
                     % (PAGE, page["offset"], page["limit"]))
if not isinstance(page["endOfRecords"], bool):
    raise SystemExit("endOfRecords is %r, not a boolean" % (page["endOfRecords"],))
if len(rows) > page["limit"] or (len(rows) != page["limit"] and not page["endOfRecords"]):
    raise SystemExit("page carries %d rows against an echoed limit of %d with endOfRecords=%r"
                     % (len(rows), page["limit"], page["endOfRecords"]))
if not rows:
    raise SystemExit("the first page of a %d-row set came back empty" % good)
ids = [r.get("key") for r in rows]
if not all(isinstance(i, int) for i in ids):
    raise SystemExit("a row carries no integer occurrence key")
if len(set(ids)) != len(ids):
    raise SystemExit("%d of %d rows are repeats of another row on the same page"
                     % (len(ids) - len(set(ids)), len(ids)))
leaked = [r["key"] for r in rows if r.get("license") not in PERMISSIVE_URLS]
if leaked:
    raise SystemExit("%d rows carry a licence outside the permissive set, e.g. %d"
                     % (len(leaked), leaked[0]))
# speciesKey, not taxonKey: a subspecies row is a legitimate member of the species.
strangers = [r["key"] for r in rows if r.get("speciesKey") != key]
if strangers:
    raise SystemExit("%d rows are not %s (speciesKey != %d), e.g. %d"
                     % (len(strangers), NAME, key, strangers[0]))
unstated = [r["key"] for r in rows if not isinstance(r.get("occurrenceStatus"), str)]
if unstated:
    raise SystemExit("%d rows state no occurrenceStatus, e.g. %d" % (len(unstated), unstated[0]))
seen = sorted({r["occurrenceStatus"] for r in rows})
if seen != ["DETECTED"]:
    raise SystemExit("a PRESENT-filtered page returned statuses %r" % (seen,))
ok("%d distinct rows, all CC0/CC BY, all speciesKey %d, statuses %r"
   % (len(set(ids)), key, seen))

# 7. The paging bound is on offset + limit, so a fixed 300 overruns inside the window.
at_cap = status(dict(SCOPE, limit=1, offset=CAP - 1))
over_cap = status(dict(SCOPE, limit=2, offset=CAP - 1))
clamped = status(dict(SCOPE, limit=PAGE - 1, offset=CAP - PAGE + 1))
unclamped = status(dict(SCOPE, limit=PAGE, offset=CAP - PAGE + 1))
if (at_cap, over_cap, clamped, unclamped) != (200, 400, 200, 400):
    raise SystemExit("paging bound moved: offset+limit==%d gave %d, ==%d gave %d; a clamped "
                     "final request gave %d and an unclamped one %d"
                     % (CAP, at_cap, CAP + 1, over_cap, clamped, unclamped))
ok("offset+limit <= %d is served and %d is HTTP 400 — the final request must be clamped"
   % (CAP, CAP + 1))
```

**Expect.**

```text
1. licence vocabulary matches the allowlist — 2 permissive legalcode URLs
2. Puma concolor resolved to Puma concolor, Backbone key 2435099 (SPECIES, ACCEPTED, checklist d7dddbf4)
3. one scope faceted by licence: {'CC_BY_NC_4_0': 15184, 'CC_BY_4_0': 8746, 'CC0_1_0': 1881} sums to its own count 25811
4. `license` added to that scope: 25811 -> 10627 permissive (unfiltered facet said 10627, drift +0), 15184 non-commercial
5. misspelled `licence=` is still ignored — its own facet still carries 15184 non-commercial rows against a count of 25811
6. 300 distinct rows, all CC0/CC BY, all speciesKey 2435099, statuses ['DETECTED']
7. offset+limit <= 100001 is served and 100002 is HTTP 400 — the final request must be clamped
```

**Invariants** — a failure here means this page is wrong, and **every one of
them is enforced, not reported**: the block exits non-zero at the guard that
names the thing it checks. GBIF's two licence enumerations are exactly the
five-value lists this page writes out, in that order. No returned record falls
outside the two permissive legalcode URLs. The licence buckets of a
licence-filtered set contain only permissive values and sum to that set's own
count, and the three buckets of an unfiltered scope sum to *its* own count — in
both cases read from the one request that returned the count. A misspelled
`licence=` is still ignored, which its own request's facet shows. Rows on one
page are distinct, carry an integer `key`, and belong to the species resolved. A
presence-filtered page returns only `DETECTED`. The echoed `limit` is 300, and
`offset + limit` of 100,001 is served while 100,002 is a 400.

**Observed values**, measured 2026-12-27 and expected to drift upward: every
count in lines 3, 4 and 5, the resolved name in line 2 — GBIF answers in its own
canonical form, which for this taxon happens to equal the input and for most
ordinary name forms does not — and **the Backbone key 2435099 itself**. The key is
not an invariant — the Backbone is rebuilt, and a rebuild can retire or merge a
usage — so a changed key is drift to investigate against `/v1/species/{key}`,
not proof the page is wrong. If line 5 ever fails, GBIF has started honouring or
rejecting unknown parameters: read the release notes before relaxing anything,
because the gate in `usable()` is harmless either way.

**What a passing run does not prove.** Line 6 reads one page of 300 from a set of
10,627; it establishes that the server honours the filter on that page, not on
every page, which is why `harvest` re-checks every row it keeps rather than
trusting this result. And the licence partition is checked per query: a single
day's corpus-wide observation that `UNSPECIFIED` and `UNSUPPORTED` match no
records is reported above as a dated measurement and is not relied on anywhere.

## Sources

- GBIF API v1, `https://api.gbif.org/v1` — occurrence search, `species/match`,
  the dataset registry, and the two licence enumerations.
- GBIF OpenAPI specification for the occurrence service,
  `https://techdocs.gbif.org/openapi/occurrence.json` — the source of the
  documented 100,000 paging bound quoted above. Fetchable by an automated
  client; the rendered docs site is the same content.
- GBIF API v2, `https://api.gbif.org/v2/species/match` — the multi-checklist
  name matcher, used here only to show that another checklist's keys are not
  `taxonKey`s.
- GBIF terms of use and data user agreement, `https://www.gbif.org/terms` and
  `https://www.gbif.org/terms/data-user`. Not fetchable by an automated client;
  read them in an ordinary browser.
- GBIF Backbone Taxonomy, dataset `d7dddbf4-2cf0-4f39-9b2a-bb099caae36c`,
  CC BY 4.0, build 2023-08-28. Its preferred DOI is `10.48580/d477p`, which the
  dataset record returns under `doi`; `10.15468/39omei` is also correct but is
  registered on that record as a non-primary alternate identifier.
- GBIF *DNA derived data* extension,
  `http://rs.gbif.org/extension/gbif/1.0/dna_derived_data_2024-07-11.xml` — the
  reason this page does not claim GBIF holds no sequences.
- GBIF Data Blog, John Waller, "GBIF occurrence license processing", 2020-02-26,
  `https://data-blog.gbif.org/post/gbif-occurrence-license-processing/` — the
  published account of the three accepted licences, of the fact that "the vast
  majority of occurrences have no record-level license attached to them at all",
  and of the dataset-level fallback. That host answers an automated client
  normally. The fallback behaviour described above was re-measured against the
  live API rather than taken from the post.
