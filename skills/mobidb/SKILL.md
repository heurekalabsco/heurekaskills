---
name: mobidb
description: Look up intrinsic protein disorder through MobiDB's v1 API — disordered, linear-interacting-peptide, binding-mode and compositional regions, each with its evidence class and source, 1-based inclusive. Covers the curated-versus-predicted gap, aggregation sources you must not recompute, normalized pLDDT, isoforms that lose curated evidence, provider records under their own terms, and bulk tables
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-disorder, structural-biology, intrinsically-disordered-proteins]
covers: [mobidb, intrinsic disorder, intrinsically disordered protein, disordered region, idp, idr, disorder content, protein flexibility, protein mobility, linear interacting peptide, lip, molecular recognition feature, disorder to order transition, coupled folding and binding, phase separation, low complexity region, compositional bias, missing residues, plddt, alphafold confidence, mobidb-lite, flipper, p53, tp53, human proteome, uniprot, proteome-wide, protein disorder prediction]
papers: [PMID:39470701, PMID:36416266, PMID:33237329, PMID:29136219, PMID:28453683, PMID:33647288, PMID:36210722]
access: [open]
platform: biocomputingup
datasets: ["https://mobidb.org/api/v1/release", "https://mobidb.org/api/v1/protein/P04637", "https://mobidb.org/api/v1/protein/P04637/annotation-sets?feature=disorder&evidence=curated"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-25
  against: MobiDB 7.0 release 2026_07 / public API contract v1 (OpenAPI 3.1.0, MobiDB Public API v1 1.0.0) read over plain HTTPS with no key / Python 3.14 standard library only, curl 8.7.1 / macOS 27.2
  executed: 14
  unverified: 0
---

# MobiDB — intrinsic protein disorder with its evidence attached

MobiDB aggregates intrinsic protein disorder and mobility annotations across UniProt
space. For a given protein it answers which residues are disordered, by what kind of
evidence, whether they fold on binding, and how much of the sequence that adds up to.

Its distinguishing feature is that every annotation keeps three labels: a **feature**
(what is being claimed), an **evidence class** (how it was obtained), and a **source**
(who or what produced it). Nothing here is useful without all three, because the
database spans hand-curated regions and whole-proteome sequence predictions in the same
response, and they do not carry the same weight.

**Data terms, and why one licence is not enough.** MobiDB publishes its own content under
**CC BY 4.0**, stated on the project's licence page (`https://mobidb.org/about#license`, a
single-page app, so it renders only with JavaScript). That grant covers MobiDB's own
aggregation — the records it builds, including the `merge` and `priority` sets this page
spends most of its length on.

It does not by itself relicense what MobiDB redistributes. An annotation whose
`source_type` is `provider` came from another database and carries that database's terms
as well as MobiDB's, and MobiDB publishes no grant that speaks for those databases. The
vocabulary types **13** sources as `provider` — `dibs`, `disprot`, `elm`, `fuzdb`,
`gene3d`, `ideal`, `lmpid`, `mfib`, `momap`, `pfam`, `phasepdb`, `phasepro`, `uniprot`
(read 2026-12-25; the table further down this page lists five of them as the ones observed
on one protein, which is a sample, not the set). These are not dormant entries:
`elm`-attributed records are live, and on 2026-12-25 a browse for
`feature=lip&evidence=curated&source=elm` over taxon 9606 filled a 100-protein page. So
before you redistribute provider-attributed records, read that provider's terms.

**This page read three of the 13.** They state CC BY 4.0, directly on 2026-12-25:

| provider | terms | where it says so |
|---|---|---|
| `disprot` | CC BY 4.0 | "This work is licensed under a Creative Commons Attribution 4.0 International License", in the bundle behind `https://disprot.org/about` (an Angular app; the string and a `rel="license"` link to `creativecommons.org/licenses/by/4.0/` are in `main-*.js`) |
| `ideal` | CC BY 4.0 | "IDEAL is licensed under a Creative Commons Attribution 4.0 International License", in the page source at `https://www.ideal-db.org/` |
| `uniprot` | CC BY 4.0 | "We have chosen to apply the Creative Commons Attribution 4.0 International (CC BY 4.0) License to all copyrightable parts of our databases", at `https://rest.uniprot.org/help/license` (the JSON form of `https://www.uniprot.org/help/license`, which needs JavaScript) |

**The other ten are not in that table, and this page makes no claim about any of them** —
including `elm` and `fuzdb`, the two that show up in the `source_type` table below. Their
terms are theirs to state; read them before redistributing anything attributed to any of
them. `elm.eu.org` did not answer from this host on 2026-12-25 — repeated timeouts, not
refusals — which tells you nothing about what it permits.

`source_type` is the field to read when the question is what you may republish, because
`provider` is MobiDB's own flag for *another database contributed this*. It is where to
start, not a clearance: a `method` source such as `alphafold` was computed over somebody
else's release too, and this page has not established whose terms reach that output.
Attribute MobiDB and cite the release whichever sources you used. The licence of this page
is separate and covers only this text.

**What you need to run anything below.** Nothing. The API is public, needs no key, no
account and no registration, and serves plain HTTPS. MobiDB states that it provides no
user accounts and accepts no submissions.

## Which API to call

Two surfaces live under `https://mobidb.org/api`:

- **`/api/v1/...`** — the versioned contract. Normalized records, controlled
  vocabulary, declared coordinate system, structured errors, cursor pagination.
  Use this.
- **`/api/download`, `/api/count`, `/api/statistics`** — the legacy MongoDB-shaped
  surface. MobiDB's own OpenAPI description labels these *legacy* and says to "prefer
  stable v1 resources for new integrations". They still answer, and `/api/count` is still
  the only route to an exact count of a filtered set, but do not build on them — and check
  which of your parameters each one honours, because `/api/count` silently ignores
  `collection` while answering as though it had applied it. Both traps are measured below.

**Two OpenAPI documents are served, and they are not the same document.** For v1 the one
to read is `https://mobidb.org/api/openapi-v1.json` — titled *MobiDB Public API v1*, 21
paths, all of them v1. It is what MobiDB's own discovery endpoint designates: a `GET` on
`https://mobidb.org/api/` returns `"openapi": "/api/openapi-v1.json"` alongside a map of
every endpoint template, which is the cheapest way to find a path you do not know.
`https://mobidb.org/api/openapi.json` also answers 200, but it is the combined
description — *MobiDB API*, 27 paths, the 21 v1 resources plus the six legacy ones — so it
is the wrong place to look up a v1 parameter and the right place to look up a legacy one.
Both are OpenAPI 3.1.0. Read one rather than guessing a parameter name.

## Pin the release before you quote a number

There is an endpoint that returns nothing but the release. Record it alongside any figure
you report.

```bash
curl -sS --fail "https://mobidb.org/api/v1/release"
```

Observed 2026-12-25:

```json
{"mobidb_version":"7.0","api_version":"v1","release_date":"2026_07"}
```

**Not every v1 record carries that block, so you cannot always read the release off the
answer you are quoting.** Checked endpoint by endpoint on 2026-12-25: `/protein/{acc}` and
the `/statistics/...` family embed a `release` object; `/protein/{acc}/annotation-sets`,
`/protein/{acc}/features/{feature}`, `/datasets` and `/vocabulary` do not, and no response
header carries it either. The regions you report therefore come back with no release
stamped on them. Fetch `/release` and `/protein/{acc}` in the same run and pin the figure
to those, rather than assuming the annotation payload agrees with a release you fetched
separately — `## Try it` below does exactly that, and says which bindings are available
and which are not.

## Triage a protein before asking for regions

The lightweight record says what evidence exists at all, without shipping any residue
data. Start here — it is one small response and it tells you whether the expensive
question is worth asking.

```bash
set -o pipefail
curl -sS --fail "https://mobidb.org/api/v1/protein/P04637" \
  | python3 -c '
import json, sys
d = json.load(sys.stdin)
if "error" in d:
    raise SystemExit("200 carrying an error field: %s" % d["error"])
print(d["accession"], d["length"], d["protein"]["gene"], "| release", d["release"]["release_date"])
print("evidence:", d["available_evidence"])
print("features:", len(d["available_features"]), "->", ", ".join(d["available_features"][:8]))
print("collections:", d["classification"]["collections"], "|", d["classification"]["definition"])'
```

`set -o pipefail` and `--fail` are in every `curl | python3` example below for the same
reason: without them the pipeline's exit status is Python's, so a 404 body or a transfer
that dies mid-stream is indistinguishable from a clean run that found nothing.

Observed 2026-12-25 for P04637 (TP53): length 393, `available_evidence` `[curated,
derived, homology, prediction]`, 21 available features, classification code `gold` with
collections `[gold, silver]`.

**Gold and Silver are evidence depths, not size tiers, and Silver contains Gold.**
Gold is curated annotation plus homology transfer; Silver is Gold extended with
PDB-derived and AlphaFold-derived evidence. Filtering to `collection=silver` does not
exclude Gold proteins — it adds the structure-derived ones.

**Do not try to size those collections through `/api/count`.** That legacy endpoint echoes
`collection` back in its `metadata.mongo` block and does not filter on it. Measured
2026-12-25: `collection=gold`, `collection=silver` and the nonsense `collection=notareal`
each returned **149,851,482**, which is also what the endpoint returns with no parameters
at all — the whole database, three times over, wearing three different labels. The
nonsense value is what settles it: a parameter that changes nothing when it is wrong was
never being applied. A reader who takes any of those as a collection total has the size of
the entire database instead, and the response gives no sign of it. `collection` alongside a
filter that does work is ignored the same way: `collection=gold&ncbi_taxon_id=9606`
returned 232,840, identical to `ncbi_taxon_id=9606` alone.

The v1 filter is the one that works. `/v1/proteins?collection=gold` and `collection=silver`
both return P04637; both return nothing for the isoform `P04637-2`, which is in neither
collection though `/v1/proteins?accession=P04637-2` finds it. v1 publishes no collection
total either — `/v1/statistics` carries `collection_counts` with
`"availability": "not_recorded"` and an empty `counts` list — so if you need the size of a
collection, count a bulk file, and do not quote a figure from either count surface.

## Read regions with the evidence that produced them

`/features` returns one flat annotation per region, each labelled with feature,
evidence, source, the legacy `annotation_id` and a `source_type`.

```bash
set -o pipefail
curl -sS --fail "https://mobidb.org/api/v1/protein/P04637/features/disorder" \
  | python3 -c '
import json, sys, collections
d = json.load(sys.stdin)
if "error" in d:
    raise SystemExit("200 carrying an error field: %s" % d["error"])
if d["accession"] != "P04637":
    raise SystemExit("this response is about %s, not P04637" % d["accession"])
print("coordinate system:", d["coordinate_system"], "| annotations:", len(d["annotations"]))
n = collections.Counter((a["evidence"], a["source"], a["source_type"]) for a in d["annotations"])
for (ev, src, st), c in sorted(n.items()):
    print(f"  {ev:<11} {src:<16} {st:<12} {c} region(s)")'
```

Observed 2026-12-25: 109 annotations over 17 evidence/source pairs, among them `curated`
`merge` with 3 regions and `prediction` `dis465` with 7.

`coordinate_system` comes back as `1-based-inclusive` and that is what the start and end
values mean: residue 1 is the first residue and `end` is part of the region. Convert
once, at the edge of your code, or do not convert at all.

`source_type` is the field that keeps you honest. It takes three values, and they are
not interchangeable:

| `source_type` | meaning | examples observed |
|---|---|---|
| `provider` | another database contributed the annotation | `disprot`, `ideal`, `uniprot`, `elm`, `fuzdb` |
| `method` | a program computed it | `mobidb_lite`, `alphafold`, `flipper`, `mobi`, `dis465` |
| `aggregation` | MobiDB combined other annotations | `merge`, `merge_uniprot`, `priority`, `th_50`, `th_90` |

The examples column is a sample taken from one protein, not the vocabulary. Counted in
`/v1/vocabulary` on 2026-12-25, the 40 sources break down as 18 `method`, 13 `provider`,
**5** `aggregation`, and four carrying no `type` at all. Two traps in that: a filter
written against a remembered four-term aggregation list drops `merge_uniprot` silently,
and four sources cannot be classified by `type` at all, so code that switches on it needs
a branch for the missing key.

`merge_uniprot` is typed `aggregation` and is not a consensus rule. Its definition reads
"Residues making contacts with a protein partner identified by a UniProt accession" —
a binding-partner annotation sitting in the same `source_type` as `merge` and `priority`.
Read the definition, not the type.

Fetch the vocabulary rather than hard-coding any of this. Four evidence classes, 46
features and 40 sources, each with MobiDB's own definition, are served as data, and the
namespace counts come back with them:

```bash
set -o pipefail
curl -sS --fail "https://mobidb.org/api/v1/vocabulary" \
  | python3 -c '
import json, sys, collections
d = json.load(sys.stdin)
if "error" in d:
    raise SystemExit("200 carrying an error field: %s" % d["error"])
e = d["entries"]
if not e:
    raise SystemExit("the vocabulary came back empty - that is a failure, not a vocabulary")
print(dict(collections.Counter(x["namespace"] for x in e)))
print("evidence:", [x["term"] for x in e if x["namespace"] == "evidence"])
srcs = [x for x in e if x["namespace"] == "source"]
print("source types:", dict(collections.Counter(x.get("type") for x in srcs)))
print("aggregation:", [x["term"] for x in srcs if x.get("type") == "aggregation"])
print("provider:", [x["term"] for x in srcs if x.get("type") == "provider"])'
```

Observed 2026-12-25: `{"evidence": 4, "feature_section": 5, "feature_group": 15,
"feature": 46, "source": 40}`, and the 40 sources splitting 18 `method` / 13 `provider` /
5 `aggregation` / 4 with no `type`.

## The aggregation sources are published, not recomputable

This is the mistake that will silently corrupt an answer. `merge` and `priority` are
sources in their own right, produced by MobiDB's pipeline over a child set the pipeline
defines. **You cannot rebuild them by combining the per-source annotations in the
response**, because the response does not tell you which sources were children.

Measured on P04637's curated disorder, 2026-12-25:

```python
import json, urllib.request

url = "https://mobidb.org/api/v1/protein/P04637/annotation-sets?feature=disorder&evidence=curated"
with urllib.request.urlopen(url, timeout=60) as r:
    doc = json.load(r)
if "error" in doc:
    raise SystemExit(f"200 carrying an error field: {doc['error']}")
sets = doc["annotation_sets"]

def residues(s):
    out = set()
    for reg in s["regions"]:
        out.update(range(reg["start"], reg["end"] + 1))
    return out

for s in sorted(sets, key=lambda s: s["annotation_id"]):
    print(f'  {s["annotation_id"]:<28} {s["source_type"]:<12} {len(residues(s)):>4} residues')

providers = [s for s in sets if s["source_type"] == "provider"]
union = set().union(*[residues(s) for s in providers]) if providers else set()
published = [s for s in sets if s["source"] == "merge"]
print()
print("union of the", len(providers), "providers:", len(union), "residues")
if not published:
    # A selection can legitimately hold no merge set - the isoform below is one. That is an
    # answer ("nothing published for this filter"), not a failure, and not a reason to
    # substitute the union for it.
    print("no merge set published for this filter - report the per-source sets instead")
else:
    merge = residues(published[0])
    print("published curated-disorder-merge:", len(merge), "residues")
    print("residues the union adds that merge does not claim:", len(union - merge))
```

Observed 2026-12-25: the three curated providers (`disprot` 148 residues, `ideal` 198,
`uniprot` 90) union to **203** residues, while the published `curated-disorder-merge`
claims **164**. Unioning them yourself overstates curated disorder on this protein by 39
residues — about a quarter. `priority` happened to equal `merge` here at 164 residues;
that is coincidence, not a rule. On the human reference proteome the two differ
(`homology-disorder-merge` had 6,583 carrier proteins against `priority`'s 6,512).

So: **report the aggregation set MobiDB publishes, and say which one.** If you need a
union of specific providers, compute it and call it that — never call it the consensus.

`/v1/vocabulary` is the authority for what each rule does, and it quotes them in one line
each. Read on 2026-12-25: `merge` is "Residues are annotated when at least one child
annotation is present", which makes it the widest of the four consensus rules; `priority`
is "Residues are annotated with the source with the highest confidence"; `th_50` and
`th_90` need 50% and 90% of children to agree. The fifth `aggregation`-typed source,
`merge_uniprot`, is not one of these rules at all — see above.

## Coverage comes in two numbers, and they can disagree

`/annotation-sets` reports `coverage`, recomputed by the API as the union of the
interval set, next to `stored_coverage`, the figure the producer recorded. Read them as
two facts, not one.

```python
import json, urllib.request

url = "https://mobidb.org/api/v1/protein/P04637/annotation-sets?feature=plddt"
with urllib.request.urlopen(url, timeout=60) as r:
    doc = json.load(r)

print("issues:", doc["issues"])
for s in doc["annotation_sets"]:
    # `or {}` and not `.get(k, {})`: the key can be absent, and a future null must read the
    # same way. Either means "the producer recorded nothing", which is not an error.
    cov, stored = s["coverage"], s.get("stored_coverage") or {}
    print(s["annotation_id"])
    print("  recomputed:", cov["residue_count"], "of", cov["sequence_length"],
          f'({cov["fraction"]:.3f})')
    if stored:
        print("  stored:    ", stored.get("content_count"),
              f'(fraction {stored.get("content_fraction")})')
    else:
        print("  stored:     not recorded")
```

Observed 2026-12-25 for `prediction-plddt-alphafold` on P04637: recomputed 232 residues,
stored 233 — a one-residue difference, with an empty `issues` list. That is small and it
is real; a check that asserts the two are equal will fail on this protein. If you must
pick one, use `coverage`, which is derived from the regions in front of you, and note
`stored_coverage` where the two part.

**`stored_coverage` is often simply absent, and absent is an answer.** Over 10 proteins
and 17,804 annotation sets read on 2026-12-25, 42 sets omitted the key — among them
`homology-msa_conservation-psiblast` and the other MSA series on P04637 — and none
carried an explicit `null`. Treat both the same way: no stored figure to compare, not a
broken record. A guard that refuses the set when the key is missing refuses real data,
and one that refuses `null` would too if MobiDB ever emits it. That it emits none today
is a measurement on 10 proteins, not a promise.

## pLDDT here is on a 0-1 scale, not 0-100

Per-residue measurements arrive as a `residue_series` beside the regions, and MobiDB
documents each series' semantics in the payload. The AlphaFold confidence series is
`normalized_plddt`, defined by MobiDB as pLDDT divided by 100 at three decimals, on a
declared 0-1 scale. Anyone carrying a threshold over from AlphaFold's own files —
where pLDDT is 0-100 and lives in the B-factor column — will be off by two orders of
magnitude.

```python
import json, urllib.request

url = "https://mobidb.org/api/v1/protein/P04637/annotation-sets?feature=plddt"
with urllib.request.urlopen(url, timeout=60) as r:
    doc = json.load(r)

for s in doc["annotation_sets"]:
    for rs in s.get("residue_series", []):
        vals = rs["values"]
        print(rs["quantity"], "| units:", rs["units"], "| scale:", rs["scale"],
              "| start:", rs["start"], "step:", rs["step"])
        # An empty vector is a series carrying no measurements, not a failure - and min()
        # over it raises, which would turn that into one.
        if vals:
            print("  n =", len(vals), "min =", min(vals), "max =", max(vals))
            print("  first five:", vals[:5])
        else:
            print("  n = 0 (no values in this series)")
```

Observed 2026-12-25: 393 values for a 393-residue protein, `start` 1 and `step` 1 (so
index *i* is residue *i+1*), minimum 0.328 and maximum 0.987, `units` `dimensionless` and
`scale` `{"minimum": 0, "maximum": 1}`. MobiDB's own definition string says plainly that
this "is not a disorder or binding probability" — do not read it as one.

No empty `values` vector turned up in the 63 residue series on those 10 proteins, so the
branch above has not been seen to fire against the live API; it is there because the cost
of being wrong about that is an exception dressed as a data problem. The same read says
the series length is not guaranteed to match the protein: check `len(vals)` against
`coverage["sequence_length"]` yourself before indexing by residue, because a short vector
and a complete one look alike.

## Most of MobiDB is prediction, and the ratio is measurable

The headline entry count is the whole of UniProt space, so a statement like "MobiDB has
disorder annotations for your protein" is true of almost every accession and tells a
reader nothing. The precomputed proteome statistics let you say how much is actually
curated.

**Read the proteome out of the response, never off the URL you typed.** The payload names
its own population in `population.proteome` and its own release in `release`, and printing
those instead of a remembered label is the difference between a labelled number and a
mislabelled one. Swap `UP000005640` for mouse `UP000000589` below and the output says
`UP000000589` and 54,857 proteins; a hard-coded "human reference proteome" header would
have called those 54,857 human.

```bash
set -o pipefail
curl -sS --fail "https://mobidb.org/api/v1/statistics/proteomes/UP000005640" \
  | python3 -c '
import json, sys
d = json.load(sys.stdin)
if "error" in d:
    raise SystemExit("200 carrying an error field: %s" % d["error"])
total = d["totals"]["proteins"]
print("proteome %s, release %s: %d proteins"
      % (d["population"]["proteome"], d["release"]["release_date"], total))
if total == 0:
    raise SystemExit("the population is empty - no proportion is defined over it")
for a in d["annotations"]:
    if a["feature"] != "disorder": continue
    if a["source"] not in ("merge", "dis465", "mobidb_lite"): continue
    m = {x["quantity"]: x["value"] for x in a["metrics"]}
    c = m["carrier_proteins"]
    print("  %-34s %7d proteins  %5.1f%%" % (a["annotation_id"], c, 100 * c / total))'
```

Observed 2026-12-25 for `UP000005640`, release `2026_07` (147,506 proteins):
`curated-disorder-merge` covers **1,641 proteins (1.1%)**, `homology-disorder-merge`
6,583 (4.5%), while the sequence predictor `prediction-disorder-dis465` covers all
147,506 (100%) and `prediction-disorder-mobidb_lite` 75,950 (51.5%).

**The complement of the curated figure is not a prediction rate.** 1.1% curated does not
leave 98.9% predicted, because the evidence classes are not a partition of the proteome:
`homology` is a fourth class that is neither curated nor predicted, and on these same
counts at least 6,583 − 1,641 = **4,942** proteins carry `homology-disorder-merge` without
carrying `curated-disorder-merge`. What the numbers do support is narrower and still worth
saying: for most accessions the only disorder evidence is a sequence prediction, so an
answer that does not name its evidence class is reporting a prediction as a finding. Name
the class and quote its own carrier count; never subtract one class from the whole.

The `total == 0` line above is a guard against a denominator that is not there, not
something seen: across `UP000005640`, `UP000000589`, `UP000002311`, `UP000000625` and
`UP000000799` on 2026-12-25, `totals.proteins` ran 1,623 to 147,506 and no annotation row
carried a zero `carrier_proteins`. An unknown proteome does not come back as a zero-total
200 either: `UP999999999` returned **404** with
`{"error":{"code":"STATISTICS_NOT_FOUND","message":"Precomputed statistics not found","parameter":"proteome"}}`.
Note what the response does *not* carry: there is no organism name anywhere in it, only the
proteome accession, so if you want to call a number human you have to resolve
`UP000005640` yourself and say that you did.

**These statistics are a precomputed product.** The endpoint says so itself, in a
`population.definition` field that warns against equating the product with a freshly
counted database, and reports `population.data_release` as `null` — the product does not
record which release generated it. The gap is visible: `/v1/statistics` reported a total of
149,810,139 proteins on 2026-12-25 while a live count over the same database returned
149,851,482. Use the statistics for proportions, not as a census.

## Browse and filter a set of proteins

`/v1/proteins` pages through proteins in accession order with an opaque cursor. Filters
combine with AND; comma-separated terms within one filter are OR.

```bash
set -o pipefail
curl -sS --fail "https://mobidb.org/api/v1/proteins?taxon_id=9606&feature=disorder&evidence=curated&limit=3" \
  | python3 -c '
import json, sys
d = json.load(sys.stdin)
if "error" in d:
    raise SystemExit("200 carrying an error field: %s" % d["error"])
for p in d["results"]:
    print(p["accession"], "|", p["protein"].get("gene", "-"), "|", p["length"], "aa |",
          p["classification"]["code"], "|", p["available_evidence"])
# The key is present on every page, so read its VALUE. See below.
print("more pages:", bool(d["pagination"].get("next_cursor")))'
```

**The terminal page carries `"next_cursor": null`, not a missing key** — measured
2026-12-25 on three sets that fit in one page: `accession=P04637` (1 result);
`taxon_id=9606&feature=disorder&evidence=curated&source=ideal&length_min=40&length_max=70`
at `limit=2` (2 results, exactly the limit, and still terminal); and
`taxon_id=9606&feature=disorder&evidence=curated&source=fuzdb` (0 results). All three came
back with `pagination` holding `limit` and `next_cursor`, and `next_cursor` set to `null`.
A continuing page carries the same two keys with an opaque string. So
`"next_cursor" in pagination` is `True` at both ends of the walk and cannot tell them
apart — loop on the value's truthiness, as above, or you will post `cursor=None` back to
the API or restart the walk from the beginning.

One bound on that measurement: every terminal page observed was reached by a first
request. A ten-page walk at `limit=2` was still returning cursors when it hit the page cap,
and continuation requests are slow enough — tens of seconds each — that the end of a long
walk was not reached. Nothing suggests the shape changes after page one, and nothing here
confirms it either.

Four more things to know before you build a loop on this:

- **There is no total.** The response carries `results` and `pagination` only. For an
  exact count of a filtered set the legacy endpoint is the only route —
  `curl -sS "https://mobidb.org/api/count?ncbi_taxon_id=9606"` returned 232,840 on
  2026-12-25, against 147,506 for the *reference proteome* `UP000005640`. Those two
  numbers answer different questions; do not mix them. And check which of your parameters
  that endpoint actually honours before you trust the number — `collection` it silently
  ignores, as measured above.
- **`limit` is capped at 100 and defaults to 100.** A page of exactly 100 is what the cap
  looks like, not what the end of a collection looks like; the terminal signal is the
  cursor and nothing else.
- **`taxon_id` does not include descendant taxa.** It is an exact match on the organism,
  so a genus or family id returns nothing rather than everything beneath it.
- **A cursor binds its filters and its release.** Do not change the query mid-walk, and
  do not store a cursor across releases. For anything whole-proteome, use the bulk files
  rather than paging.

## Get the files

Bulk releases are listed by the API, with a size and a SHA-256 for each, so you never
have to scrape a download page.

```bash
set -o pipefail
curl -sS --fail "https://mobidb.org/api/v1/datasets" \
  | python3 -c '
import json, sys
d = json.load(sys.stdin)
if "error" in d:
    raise SystemExit("200 carrying an error field: %s" % d["error"])
if not d["datasets"]:
    raise SystemExit("the catalogue came back empty - there is always at least one release")
print("schema_version", d["schema_version"])
for x in d["datasets"]:
    print("  %-46s %-8s %7.2f GB  %s"
          % (x["id"], x["format"], x["size_bytes"] / 1e9, x["coordinate_system"]))
    print("   ", x["url"], "\n    sha256", x["sha256"])'
```

Observed 2026-12-25 for release 2026_07: six datasets — Silver as JSON Lines (3.54 GB),
MobiDB-lite predictions for Swiss-Prot (283 MB), its splice isoforms (33 MB),
MobiDB-lite for TrEMBL (114 GB), and the Silver annotation and residue tables as
Parquet (874 MB and 2.72 GB). Prefer the Parquet tables for whole-proteome analysis;
they are columnar and the annotation table avoids the residue arrays entirely.

**Read the schema before you download a hundred gigabytes.** The host serves HTTP range
requests and a gzip stream decompresses from its start, so a prefix is enough to see the
shape — provided the prefix actually contains a whole record:

```bash
set -o pipefail
curl -sS --fail -r 0-65535 "https://data.mobidb.org/releases/2026_07/mobidblite_sprot_varsplic.jsonl.gz" \
  | python3 -c '
import json, sys, zlib
raw = sys.stdin.buffer.read()
if not raw:
    raise SystemExit("no bytes: the range request failed, it did not return an empty file")
out = zlib.decompressobj(31).decompress(raw).decode("utf8", "replace")
if "\n" not in out:
    raise SystemExit("the window ends mid-record - widen -r, do not read this as the schema")
first = out.split("\n")[0]
rec = json.loads(first)   # parses, or this is a prefix of a record and not a record
print(f"window {len(raw)} bytes -> {len(out)} chars, {out.count(chr(10))} complete record(s)")
print("first record:", rec["acc"], "| length", rec.get("length"), "|", len(first), "chars")
print("keys:", sorted(rec))'
```

**Size the window by measurement, not by instinct.** A few hundred bytes is the obvious
guess and it is wrong: measured 2026-12-25, 401 bytes of `mobidblite_sprot_varsplic`
decompress to 745 characters and **zero** complete records, because the first record is
2,151 characters long. Splitting that on `\n`, taking element 0 and printing the first 300
characters renders a third of a record as a whole one, with nothing in the output to say it
is not — which is why the newline check and the `json.loads` are in the block and not left
to the reader's judgement. Record size also varies by dataset far more than it looks: on
2026-12-25 the first record was 2,151 characters in `mobidblite_sprot_varsplic`, 2,288 in
`mobidblite_sprot` and **48,756** in `mobidb_silver`, which carries the residue arrays. The
64 KiB window above covered whole records in all three.

Observed 2026-12-25 for `mobidblite_sprot_varsplic`: HTTP 206, 65,536 bytes decompressing
to 488,879 characters and 137 complete records, the first being `P48347-2` with `length`
254.

The JSON Lines records use the legacy flat layout — one key per annotation, named
`<evidence>-<feature>-<source>`, exactly the `annotation_id` the v1 API returns, whose
value is `{"regions": [[start, end], ...], "content_count": N, "content_fraction": F}`.
That shared identifier is how you join a bulk table to an API call. Verify a full
download against the published `sha256` before using it.

To take the whole file, fetch the URL from `/v1/datasets` rather than typing it, so the
release in the path and the checksum you check against always agree.

## When a lookup fails

Errors are structured and the status code is meaningful.

```bash
set -o pipefail
# No --fail here: the 404 body IS the thing being read. Capture the status separately.
curl -sS -o mobidb-err.json -w "status=%{http_code}\n" \
  "https://mobidb.org/api/v1/protein/NOTANACC"
cat mobidb-err.json; echo

curl -sS --fail "https://mobidb.org/api/v1/protein/P04637-2" \
  | python3 -c '
import json, sys
d = json.load(sys.stdin)
if "error" in d:
    raise SystemExit("200 carrying an error field: %s" % d["error"])
print(d["accession"], d["length"], "aa | evidence:", d["available_evidence"])'
```

And the check that settles whether canonical coordinates may be reused at all:

```python
import json
import urllib.request

API = "https://mobidb.org/api/v1"


def get(path):
    with urllib.request.urlopen(API + path, timeout=60) as r:
        doc = json.load(r)
    if "error" in doc:
        raise SystemExit(f"200 carrying an error field: {doc['error']}")
    return doc


canonical = get("/protein/P04637?include_sequence=true")["sequence"]
isoform = get("/protein/P04637-2?include_sequence=true")["sequence"]

# The regions come from the API, not from memory - a list typed in here would go stale
# silently, which is the mistake this whole page is about.
sel = get("/protein/P04637/annotation-sets?feature=disorder&evidence=curated")
merge = next(s for s in sel["annotation_sets"]
             if s["annotation_id"] == "curated-disorder-merge")

shared = 0
while shared < min(len(canonical), len(isoform)) and canonical[shared] == isoform[shared]:
    shared += 1
print(f"canonical {len(canonical)} aa, isoform {len(isoform)} aa, "
      f"identical over residues 1-{shared}, first difference at residue {shared + 1}")

lost = 0
for reg in merge["regions"]:
    start, end = reg["start"], reg["end"]
    if end <= shared:
        verdict = "inside the shared prefix - may be carried across"
    else:
        where = ("beyond the isoform's last residue" if start > len(isoform)
                 else "crosses the first sequence difference")
        verdict = f"{where} - CANNOT be carried across"
        lost += end - start + 1
    print(f"  {start}-{end}: {verdict}")
print(f"{lost} of {merge['coverage']['residue_count']} curated residues cannot be mapped "
      f"to this isoform by coordinate alone")
```

- **404** with `{"error": {"code": "PROTEIN_NOT_FOUND", "message": "Protein not found: NOTANACC", "parameter": "acc"}}`
  — the accession is not in this release. Read `error.code`, not the message text.
  Reproduced verbatim 2026-12-25.
- **An empty `annotations` list is not an error, and an error is not an empty list.** A
  filter that matches nothing returns 200 with an empty collection, so emptiness alone
  never means failure. But do not invert that into *test the list instead of the status*,
  which is what this page said before and is how a failure becomes a zero. Three shapes
  were run through the `/features` pipeline above and all three printed the same
  successful output and exited 0: a genuine empty 200; a body carrying
  `"annotations": []` **and** an `error` key; and a response whose JSON was complete but
  whose transfer then failed, with `curl` exiting 18. Check all three things — the status
  code, the absence of an `error` key inside a 200, and `curl`'s own exit status (`--fail`
  or `set -o pipefail`) — and only then read the list. An empty list that passed those is
  an answer.
- **An isoform resolves, and loses evidence — and you cannot repair that by reusing the
  canonical coordinates.** Read 2026-12-25: `P04637-2` returns 200 with length 341 and
  `available_evidence` `[prediction]`; its `/annotation-sets` holds 16 sets and every one
  of them is `prediction`. The canonical `P04637` carries curated, derived, homology and
  prediction. So asking for an isoform silently drops every curated region, and the
  tempting fix — report the canonical's curated regions against the isoform — is wrong on
  this very protein. Fetch both sequences with `?include_sequence=true` and compare them:
  the two agree on residues 1-331 and diverge from residue 332, where the canonical reads
  `IRGRERFEMFRE` and the isoform reads `DQTSFQKENC` before ending. The canonical
  `curated-disorder-merge` regions are 1-96, 288-312 and 351-393. The first two sit inside
  the shared prefix; the third lies **entirely beyond the isoform's 341 residues** —
  43 of the 164 curated residues, about a quarter, at positions the isoform does not have.
  Carrying the set across would invent them.

  So: either map through the isoform's own sequence difference and report only the regions
  that survive it, saying which you dropped and why — or refuse the fallback and report the
  isoform as prediction-only, which is what its own record says. Never report canonical
  curated evidence under an isoform accession. The same check applies to any `-n`
  accession: compare the sequences first, because equal-looking coordinates are not the
  same residues.

## Reporting an answer

A MobiDB result is only interpretable with its labels. Report, for every region: the
feature, the **evidence class**, the source and its `source_type`, the 1-based inclusive
coordinates, and the release. Where the number came from an aggregation source, name
which one. Where it came from a prediction, say so in the sentence that carries the
number, not in a footnote.

The release is the one label the regions do not come with, so say where you got it: the
annotation payload carries no release, and pairing it with a `/release` call made at the
same time is an assumption about the server, not a fact read off the record. Fetching
`/protein/{acc}` alongside it and quoting that record's `release` is the closest this API
lets you get, and it is worth the extra request.

## Try it

**Data.** Three public MobiDB v1 documents, no key and no account:
`https://mobidb.org/api/v1/release`, the protein record
`https://mobidb.org/api/v1/protein/P04637` (human TP53), and its curated disorder
annotation sets at
`https://mobidb.org/api/v1/protein/P04637/annotation-sets?feature=disorder&evidence=curated`.
All three confirmed reachable 2026-12-25. MobiDB's own aggregation is CC BY 4.0; the
`disprot`, `ideal` and `uniprot` sets this block reads are provider-attributed and carry
those databases' terms too — all three CC BY 4.0, as set out at the top of this page.

**What it can and cannot bind.** The annotation payload names its accession but carries no
release, so the run binds identity on every payload by accession and binds the release
through `/protein/P04637`, which carries both. What it cannot do is bind the annotation
payload itself to a release — that field is not in the body and not in the headers, so no
check here can establish it. The block is written to make that gap visible rather than to
paper over it.

**Run.**

```python
import json
import urllib.request

API = "https://mobidb.org/api/v1"
ACC = "P04637"
SEL = f"/protein/{ACC}/annotation-sets?feature=disorder&evidence=curated"

passed = 0
drift = []


def ok(cond, msg):
    """An invariant. False means this page is wrong, so stop. Not `assert`: `python -O`
    deletes every bare assert and the run would print success having checked nothing."""
    global passed
    passed += 1
    if not cond:
        raise SystemExit(f"FAIL: {msg}")
    print("ok    ", msg)


def snap(got, want, msg):
    """A value read on 2026-12-25. A difference is drift to investigate, not a bug, so it is
    recorded and the run carries on - but the run still exits non-zero at the end, because a
    pin nobody has to act on is not a pin."""
    global passed
    passed += 1
    if got == want:
        print("ok    ", f"{msg}: {want!r}")
    else:
        drift.append(f"{msg}: read {got!r}, pinned {want!r}")
        print("DRIFT ", f"{msg}: read {got!r}, pinned {want!r}")


def get(path):
    """One v1 document. Every failure mode is a failure, never a zero: a non-200, a body
    that is not a JSON object, and an `error` key inside a 200."""
    with urllib.request.urlopen(API + path, timeout=60) as r:
        if r.status != 200:
            raise SystemExit(f"FAIL: {path} returned HTTP {r.status}")
        doc = json.load(r)
    if not isinstance(doc, dict):
        raise SystemExit(f"FAIL: {path} returned {type(doc).__name__}, not a JSON object")
    if "error" in doc:
        raise SystemExit(f"FAIL: {path} returned 200 carrying error {doc['error']}")
    return doc


def whole(x):
    """A count. `False == 0` in Python, so a boolean would otherwise pass as zero."""
    return isinstance(x, int) and not isinstance(x, bool)


def residues(s):
    out = set()
    for reg in s["regions"]:
        out.update(range(reg["start"], reg["end"] + 1))
    return out


def intervals(s):
    return sorted([reg["start"], reg["end"]] for reg in s["regions"])


rel = get("/release")
triage = get(f"/protein/{ACC}")
doc = get(SEL)
sets = doc["annotation_sets"]

# Identity and release, before a single number is read off these payloads.
ok(triage["accession"] == ACC, f"the protein record names {ACC}")
ok(doc["accession"] == ACC, f"the annotation-sets payload names {ACC}")
ok(triage["release"] == rel,
   f"the protein record's release is the one /release reports ({rel['release_date']})")

# A dict keyed on annotation_id silently keeps the last of a duplicate pair, so refuse the
# duplicate instead of building the dict over it.
ids = [s["annotation_id"] for s in sets]
ok(len(ids) == len(set(ids)), f"the {len(ids)} annotation_ids are unique")
by_id = {s["annotation_id"]: s for s in sets}

length = triage["length"]
ok(whole(length) and length > 0, f"the protein record gives a length ({length})")
ok(doc["coordinate_system"] == "1-based-inclusive",
   "coordinate_system is the literal string 1-based-inclusive")

regions_seen = 0
for s in sets:
    sid = s["annotation_id"]
    ok(s["evidence"] == "curated" and s["feature"] == "disorder",
       f"{sid} honours the filter: evidence curated, feature disorder")
    ok(sid == f'{s["evidence"]}-{s["feature"]}-{s["source"]}',
       f"{sid} agrees with its own evidence, feature and source")
    cov = s["coverage"]
    ok(cov["sequence_length"] == length, f"{sid} is measured against {length} residues")
    ok(all(whole(r["start"]) and whole(r["end"]) and 1 <= r["start"] <= r["end"] <= length
           for r in s["regions"]),
       f"{sid}: every region satisfies 1 <= start <= end <= {length}")
    ok(whole(cov["residue_count"]) and cov["residue_count"] == len(residues(s)),
       f"{sid}: coverage.residue_count is the size of its own interval union")
    ok(abs(cov["fraction"] - cov["residue_count"] / length) < 5e-7,
       f"{sid}: coverage.fraction is residue_count / {length}")
    regions_seen += len(s["regions"])

# Without this, an empty selection would satisfy every `for s in sets` check above by
# having nothing to check, and the run would pass on no evidence at all.
ok(regions_seen > 0, f"the per-set checks ran over {regions_seen} regions, not an empty list")

# --- values read on 2026-12-25, MobiDB 7.0 / release 2026_07 ---------------------
PINNED = ["curated-disorder-disprot", "curated-disorder-ideal", "curated-disorder-merge",
          "curated-disorder-priority", "curated-disorder-uniprot"]
snap(rel["mobidb_version"], "7.0", "release mobidb_version")
snap(rel["release_date"], "2026_07", "release date")
snap(length, 393, f"{ACC} length")
snap(sorted(ids), PINNED, "the annotation_ids in the selection")


def pin(sid, read, want, msg):
    """A pinned read on one named set. An absent set is drift, not a KeyError."""
    s = by_id.get(sid)
    if s is None:
        drift.append(f"{msg}: {sid} is not in the selection")
        print("DRIFT ", f"{msg}: {sid} is not in the selection")
    else:
        snap(read(s), want, msg)


pin("curated-disorder-merge", lambda s: s["source_type"], "aggregation",
    "curated-disorder-merge source_type")
pin("curated-disorder-merge", intervals, [[1, 96], [288, 312], [351, 393]],
    "curated-disorder-merge intervals")
pin("curated-disorder-merge", lambda s: len(residues(s)), 164,
    "curated-disorder-merge residues")
pin("curated-disorder-merge", lambda s: round(s["coverage"]["fraction"], 3), 0.417,
    "curated-disorder-merge coverage.fraction")
pin("curated-disorder-priority", lambda s: len(residues(s)), 164,
    "curated-disorder-priority residues (equal to merge here by coincidence)")
pin("curated-disorder-disprot", lambda s: s["provenance"]["source_id"], "DP00086",
    "curated-disorder-disprot provenance.source_id")
pin("curated-disorder-ideal", lambda s: s["provenance"]["source_id"], "IID00015",
    "curated-disorder-ideal provenance.source_id")
pin("curated-disorder-uniprot", lambda s: s.get("provenance"), None,
    "curated-disorder-uniprot provenance (absent, and that is not an error)")

providers = [s for s in sets if s["source_type"] == "provider"]
snap(sorted(s["source"] for s in providers), ["disprot", "ideal", "uniprot"],
     "the provider sources")
snap(sorted(len(residues(s)) for s in providers), [90, 148, 198],
     "provider residue counts (uniprot, disprot, ideal)")
union = set().union(*[residues(s) for s in providers]) if providers else set()
snap(len(union), 203, "union of the provider sets")
if "curated-disorder-merge" in by_id:
    merge = residues(by_id["curated-disorder-merge"])
    snap(len(union - merge), 39, "residues the union adds that merge does not claim")
    snap(len(union) != len(merge), True,
         "the union and the published merge still differ - if they ever stop differing, "
         "re-read what the aggregation sources mean before reporting either number")

print()
if drift:
    print(f"{passed} checks ran. {len(drift)} pinned value(s) moved since 2026-12-25:")
    for d in drift:
        print("  -", d)
    raise SystemExit(1)
print(f"all {passed} checks passed "
      f"({len(sets)} annotation sets, {regions_seen} regions, release {rel['release_date']})")
```

**Expect.**

Exit status 0 and a last line reading `all 54 checks passed (5 annotation sets, 25
regions, release 2026_07)`. The count is the point: an empty or truncated response runs
fewer checks, and a run that checked nothing cannot print a passing total. There is no
success marker before the last line — every earlier line is one check reporting itself.

*Invariants* (true of any release; a failure means this page is wrong, and the run stops):

- Both payloads name `P04637`, and the protein record's `release` equals what `/release`
  returns. Substituting another accession's response — including by following a redirect
  to one — fails here rather than passing with the wrong protein's regions.
- `coordinate_system` is the literal string `1-based-inclusive`.
- `annotation_id` values are unique. A duplicate is refused rather than overwritten.
- Every set honours the filter, and its `annotation_id` agrees with its own `evidence`,
  `feature` and `source` — so relabelling any of the three fails.
- Every region satisfies `1 <= start <= end <= 393`, and `start`/`end` are integers, not
  booleans. An interval of `0-163` or `231-394` is refused even though it is 164 residues
  wide.
- `coverage.residue_count` equals the size of the set's own interval union, and
  `coverage.fraction` equals that count over the sequence length. A fraction of `0.99`
  fails; so does a boolean `false` standing in for a zero count.
- The per-set checks ran over at least one region.

*Observed values* (MobiDB 7.0, release 2026_07, read 2026-12-25 — a mismatch is drift,
reported by name at the end, and the run exits non-zero):

- Release `7.0` / `2026_07`; `P04637` is 393 residues.
- Exactly five annotation sets: providers `disprot` (148 residues, `DP00086`), `ideal`
  (198, `IID00015`) and `uniprot` (90, no `provenance`), plus the aggregations `merge` and
  `priority`.
- `curated-disorder-merge`: `source_type` `aggregation`, intervals `1-96`, `288-312`,
  `351-393`, **164** residues, `coverage.fraction` 0.417.
- Union of the three providers: **203** residues, **39** more than the published merge
  claims — the trap this page exists to point at. `priority` also lands on 164 here; that
  is coincidence, not a rule.

Removing `ideal`, `uniprot` or `priority` from the response takes the provider union from
203 to 148 and is reported as drift on both the id list and the union, rather than passing
quietly. Replacing the 164-residue merge with a self-consistent 203-residue one that equals
the union is reported too, by the last check in the list.
