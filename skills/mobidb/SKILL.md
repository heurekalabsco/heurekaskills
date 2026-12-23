---
name: mobidb
description: Look up intrinsic protein disorder in MobiDB (data CC BY 4.0) through its v1 API — disordered, linear-interacting-peptide, binding-mode and compositional regions, each labelled with its evidence class and source, 1-based inclusive. Covers the curated-versus-predicted gap, aggregation sources you must not recompute, normalized pLDDT, isoforms that silently drop curated evidence, and the bulk tables
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-disorder, structural-biology, intrinsically-disordered-proteins]
covers: [mobidb, intrinsic disorder, intrinsically disordered protein, disordered region, idp, idr, disorder content, protein flexibility, protein mobility, linear interacting peptide, lip, molecular recognition feature, disorder to order transition, coupled folding and binding, phase separation, low complexity region, compositional bias, missing residues, plddt, alphafold confidence, mobidb-lite, flipper, p53, tp53, human proteome, uniprot, proteome-wide, protein disorder prediction]
papers: [PMID:39470701, PMID:36416266, PMID:33237329, PMID:29136219, PMID:28453683, PMID:33647288, PMID:36210722]
access: [open]
platform: biocomputingup
datasets: ["https://mobidb.org/api/v1/release", "https://mobidb.org/api/v1/protein/P04637/annotation-sets?feature=disorder&evidence=curated"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-23
  against: MobiDB 7.0 release 2026_07 / public API contract v1 (OpenAPI 3.1.0, MobiDB API 1.0.0) read over plain HTTPS with no key / Python 3.13 standard library only, curl 8.14.1 / Linux
  executed: 13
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

**Data terms.** MobiDB content is published under **CC BY 4.0**, stated on the
project's own licence page (`https://mobidb.org/about#license`, a single-page app, so it
renders only with JavaScript). Attribute MobiDB and cite the release. The licence of
this page is separate and covers only this text.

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
  stable v1 resources for new integrations". They still answer, and `/api/count` is
  still the only route to an exact count of a filtered set (see below), but do not
  build on them.

The machine-readable description is at `https://mobidb.org/api/openapi.json`
(OpenAPI 3.1.0). Read it rather than guessing a parameter name.

## Pin the release before you quote a number

Every v1 record carries the release it came from, and there is an endpoint that returns
nothing else. Record it alongside any figure you report.

```bash
curl -sS "https://mobidb.org/api/v1/release"
```

Observed 2026-12-23:

```json
{"mobidb_version": "7.0", "api_version": "v1", "release_date": "2026_07"}
```

## Triage a protein before asking for regions

The lightweight record says what evidence exists at all, without shipping any residue
data. Start here — it is one small response and it tells you whether the expensive
question is worth asking.

```bash
curl -sS "https://mobidb.org/api/v1/protein/P04637" \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["accession"], d["length"], d["protein"]["gene"]); print("evidence:", d["available_evidence"]); print("features:", len(d["available_features"]), "->", ", ".join(d["available_features"][:8])); print("collections:", d["classification"]["collections"], "|", d["classification"]["definition"])'
```

Observed for P04637 (TP53): length 393, `available_evidence` `[curated, derived,
homology, prediction]`, 21 available features, classification code `gold` with
collections `[gold, silver]`.

**Gold and Silver are evidence depths, not size tiers, and Silver contains Gold.**
Gold is curated annotation plus homology transfer; Silver is Gold extended with
PDB-derived and AlphaFold-derived evidence. Filtering to `collection=silver` does not
exclude Gold proteins — it adds the structure-derived ones. Counted live on
2026-12-23 against the legacy count endpoint, Gold held 727,865 entries and Silver
1,589,087, matching the figures the site publishes.

## Read regions with the evidence that produced them

`/features` returns one flat annotation per region, each labelled with feature,
evidence, source, the legacy `annotation_id` and a `source_type`.

```bash
curl -sS "https://mobidb.org/api/v1/protein/P04637/features/disorder" \
  | python3 -c '
import json, sys, collections
d = json.load(sys.stdin)
print("coordinate system:", d["coordinate_system"])
n = collections.Counter((a["evidence"], a["source"], a["source_type"]) for a in d["annotations"])
for (ev, src, st), c in sorted(n.items()):
    print(f"  {ev:<11} {src:<16} {st:<12} {c} region(s)")'
```

`coordinate_system` comes back as `1-based-inclusive` and that is what the start and end
values mean: residue 1 is the first residue and `end` is part of the region. Convert
once, at the edge of your code, or do not convert at all.

`source_type` is the field that keeps you honest. It takes three values, and they are
not interchangeable:

| `source_type` | meaning | examples observed |
|---|---|---|
| `provider` | another database contributed the annotation | `disprot`, `ideal`, `uniprot`, `elm`, `fuzdb` |
| `method` | a program computed it | `mobidb_lite`, `alphafold`, `flipper`, `mobi`, `dis465` |
| `aggregation` | MobiDB combined other annotations | `priority`, `merge`, `th_50`, `th_90` |

The full controlled vocabulary — four evidence classes, 46 features, 40 sources, with
MobiDB's own definition of each — is served as data, so fetch it instead of hard-coding
a list that will go stale:

```bash
curl -sS "https://mobidb.org/api/v1/vocabulary" \
  | python3 -c '
import json, sys, collections
e = json.load(sys.stdin)["entries"]
print(dict(collections.Counter(x["namespace"] for x in e)))
print("evidence:", [x["term"] for x in e if x["namespace"] == "evidence"])
print("aggregation sources:", [x["term"] for x in e if x.get("type") == "aggregation"])'
```

## The aggregation sources are published, not recomputable

This is the mistake that will silently corrupt an answer. `merge` and `priority` are
sources in their own right, produced by MobiDB's pipeline over a child set the pipeline
defines. **You cannot rebuild them by combining the per-source annotations in the
response**, because the response does not tell you which sources were children.

Measured on P04637's curated disorder, 2026-12-23:

```python
import json, urllib.request

url = "https://mobidb.org/api/v1/protein/P04637/annotation-sets?feature=disorder&evidence=curated"
with urllib.request.urlopen(url, timeout=60) as r:
    sets = json.load(r)["annotation_sets"]

def residues(s):
    out = set()
    for reg in s["regions"]:
        out.update(range(reg["start"], reg["end"] + 1))
    return out

for s in sorted(sets, key=lambda s: s["annotation_id"]):
    print(f'  {s["annotation_id"]:<28} {s["source_type"]:<12} {len(residues(s)):>4} residues')

providers = [s for s in sets if s["source_type"] == "provider"]
union = set().union(*[residues(s) for s in providers])
merge = next(residues(s) for s in sets if s["source"] == "merge")
print()
print("union of the", len(providers), "providers:", len(union), "residues")
print("published curated-disorder-merge:", len(merge), "residues")
print("residues the union adds that merge does not claim:", len(union - merge))
```

Observed: the three curated providers (`disprot` 148 residues, `ideal` 198, `uniprot`
90) union to **203** residues, while the published `curated-disorder-merge` claims
**164**. Unioning them yourself overstates curated disorder on this protein by 39
residues — about a quarter. `priority` happened to equal `merge` here at 164 residues;
that is coincidence, not a rule. On the human reference proteome the two differ
(`homology-disorder-merge` had 6,583 carrier proteins against `priority`'s 6,512).

So: **report the aggregation set MobiDB publishes, and say which one.** If you need a
union of specific providers, compute it and call it that — never call it the consensus.

MobiDB's vocabulary defines the four aggregation rules precisely, and `/v1/vocabulary`
is the authority for them. In summary: `merge` marks a residue if any single child
marks it, which makes it the widest of the four; `priority` defers to whichever child
MobiDB ranks most confident; and `th_50` and `th_90` need half or nine tenths of the
children to agree.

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
    cov, stored = s["coverage"], s.get("stored_coverage", {})
    print(s["annotation_id"])
    print("  recomputed:", cov["residue_count"], "of", cov["sequence_length"],
          f'({cov["fraction"]:.3f})')
    print("  stored:    ", stored.get("content_count"), f'(fraction {stored.get("content_fraction")})')
```

Observed 2026-12-23 for `prediction-plddt-alphafold` on P04637: recomputed 232 residues,
stored 233 — a one-residue difference, with an empty `issues` list. That is small and it
is real; a check that asserts the two are equal will fail on this protein. If you must
pick one, use `coverage`, which is derived from the regions in front of you, and note
`stored_coverage` where the two part.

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
        print("  n =", len(vals), "min =", min(vals), "max =", max(vals))
        print("  first five:", vals[:5])
```

Observed: 393 values for a 393-residue protein, `start` 1 and `step` 1 (so index *i*
is residue *i+1*), minimum 0.328 and maximum 0.987. MobiDB's own definition string says
plainly that this "is not a disorder or binding probability" — do not read it as one.

## Most of MobiDB is prediction, and the ratio is measurable

The headline entry count is the whole of UniProt space, so a statement like "MobiDB has
disorder annotations for your protein" is true of almost every accession and tells a
reader nothing. The precomputed proteome statistics let you say how much is actually
curated.

```bash
curl -sS "https://mobidb.org/api/v1/statistics/proteomes/UP000005640" \
  | python3 -c '
import json, sys
d = json.load(sys.stdin)
total = d["totals"]["proteins"]
print("human reference proteome UP000005640:", total, "proteins")
for a in d["annotations"]:
    if a["feature"] != "disorder": continue
    if a["source"] not in ("merge", "dis465", "mobidb_lite"): continue
    m = {x["quantity"]: x["value"] for x in a["metrics"]}
    c = m["carrier_proteins"]
    print("  %-34s %7d proteins  %5.1f%%" % (a["annotation_id"], c, 100 * c / total))'
```

Observed 2026-12-23 on the human reference proteome (147,506 proteins):
`curated-disorder-merge` covers **1,641 proteins (1.1%)**, `homology-disorder-merge`
6,583 (4.5%), while the sequence predictor `prediction-disorder-dis465` covers all
147,506 (100%) and `prediction-disorder-mobidb_lite` 75,950 (51.5%). Any answer that
does not name the evidence class is reporting a prediction as a finding for about 99
proteins in 100.

**These statistics are a precomputed product.** The endpoint says so itself, in a
`population.definition` field that warns against equating the product with a freshly
counted database — and the gap is visible: `/v1/statistics` reported a total of
149,810,139 proteins on 2026-12-23 while a live count over the same database returned
149,851,482. Use the statistics for proportions, not as a census.

## Browse and filter a set of proteins

`/v1/proteins` pages through proteins in accession order with an opaque cursor. Filters
combine with AND; comma-separated terms within one filter are OR.

```bash
curl -sS "https://mobidb.org/api/v1/proteins?taxon_id=9606&feature=disorder&evidence=curated&limit=3" \
  | python3 -c '
import json, sys
d = json.load(sys.stdin)
for p in d["results"]:
    print(p["accession"], "|", p["protein"].get("gene", "-"), "|", p["length"], "aa |",
          p["classification"]["code"], "|", p["available_evidence"])
print("next_cursor present:", "next_cursor" in d["pagination"])'
```

Three things to know before you build a loop on this:

- **There is no total.** The response carries `results` and `pagination` only. For an
  exact count of a filtered set the legacy endpoint is the only route —
  `curl -sS "https://mobidb.org/api/count?ncbi_taxon_id=9606"` returned 232,840 on
  2026-12-23, against 147,506 for the *reference proteome* `UP000005640`. Those two
  numbers answer different questions; do not mix them.
- **`taxon_id` does not include descendant taxa.** It is an exact match on the organism,
  so a genus or family id returns nothing rather than everything beneath it.
- **A cursor binds its filters and its release.** Do not change the query mid-walk, and
  do not store a cursor across releases. For anything whole-proteome, use the bulk files
  rather than paging.

## Get the files

Bulk releases are listed by the API, with a size and a SHA-256 for each, so you never
have to scrape a download page.

```bash
curl -sS "https://mobidb.org/api/v1/datasets" \
  | python3 -c '
import json, sys
d = json.load(sys.stdin)
print("schema_version", d["schema_version"])
for x in d["datasets"]:
    print("  %-46s %-8s %7.2f GB  %s"
          % (x["id"], x["format"], x["size_bytes"] / 1e9, x["coordinate_system"]))
    print("   ", x["url"])'
```

Observed 2026-12-23 for release 2026_07: six datasets — Silver as JSON Lines (3.54 GB),
MobiDB-lite predictions for Swiss-Prot (283 MB), its splice isoforms (33 MB),
MobiDB-lite for TrEMBL (114 GB), and the Silver annotation and residue tables as
Parquet (874 MB and 2.72 GB). Prefer the Parquet tables for whole-proteome analysis;
they are columnar and the annotation table avoids the residue arrays entirely.

**Read the schema before you download a hundred gigabytes.** The host serves HTTP range
requests, so one record is enough to see the shape, and a gzip stream decompresses from
its start:

```bash
curl -sS -r 0-400 "https://data.mobidb.org/releases/2026_07/mobidblite_sprot_varsplic.jsonl.gz" \
  | python3 -c '
import sys, zlib
raw = sys.stdin.buffer.read()
out = zlib.decompressobj(31).decompress(raw)
print(out.decode("utf8", "replace").split("\n")[0][:300])'
```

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
curl -sS -o /tmp/mobidb-err.json -w "status=%{http_code}\n" \
  "https://mobidb.org/api/v1/protein/NOTANACC"
cat /tmp/mobidb-err.json
curl -sS "https://mobidb.org/api/v1/protein/P04637-2" \
  | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["accession"], d["length"], "aa | evidence:", d["available_evidence"])'
```

- **404** with `{"error": {"code": "PROTEIN_NOT_FOUND", "message": ..., "parameter": "acc"}}`
  — the accession is not in this release. Read `error.code`, not the message text.
- **An isoform resolves, and loses evidence.** `P04637-2` returned 200 with length 341
  and `available_evidence` of `[prediction]` alone, where the canonical `P04637` carries
  curated, derived, homology and prediction. Asking for an isoform silently drops every
  curated region. Query the canonical accession and map coordinates yourself, or state
  that the answer is prediction-only.
- **An empty `annotations` list is not an error.** A filter that matches nothing returns
  200 with an empty collection, so test the list rather than the status.

## Reporting an answer

A MobiDB result is only interpretable with its labels. Report, for every region: the
feature, the **evidence class**, the source and its `source_type`, the 1-based inclusive
coordinates, and the release. Where the number came from an aggregation source, name
which one. Where it came from a prediction, say so in the sentence that carries the
number, not in a footnote.

## Try it

**Data.** `https://mobidb.org/api/v1/release` and the curated disorder annotation sets
for UniProt **P04637** (human TP53) at
`https://mobidb.org/api/v1/protein/P04637/annotation-sets?feature=disorder&evidence=curated`.
Public MobiDB API, CC BY 4.0, no key. Both confirmed reachable 2026-12-23.

**Run.**

```python
import json, urllib.request

def get(path):
    with urllib.request.urlopen("https://mobidb.org/api/v1" + path, timeout=60) as r:
        return json.load(r)

rel = get("/release")
doc = get("/protein/P04637/annotation-sets?feature=disorder&evidence=curated")
sets = doc["annotation_sets"]

def residues(s):
    out = set()
    for reg in s["regions"]:
        out.update(range(reg["start"], reg["end"] + 1))
    return out

by_id = {s["annotation_id"]: s for s in sets}
providers = [s for s in sets if s["source_type"] == "provider"]
union = set().union(*[residues(s) for s in providers])
merge = residues(by_id["curated-disorder-merge"])

print("release:", rel["mobidb_version"], rel["release_date"])
print("coordinate system:", doc["coordinate_system"])
print("sets:", len(sets), "| providers:", sorted(s["source"] for s in providers))
print("union of providers:", len(union), "| published merge:", len(merge))
print("merge fraction:", by_id["curated-disorder-merge"]["coverage"]["fraction"])

# Invariants - a failure here means the skill is wrong.
assert doc["coordinate_system"] == "1-based-inclusive"
assert all(reg["start"] <= reg["end"] for s in sets for reg in s["regions"])
for s in sets:
    assert s["coverage"]["residue_count"] == len(residues(s)), s["annotation_id"]
assert by_id["curated-disorder-merge"]["source_type"] == "aggregation"
assert all(s["evidence"] == "curated" for s in sets)
print("invariants OK")

# Observed values - a mismatch is drift to investigate, not a bug.
print("observed", {
    "release": rel["release_date"],
    "n_sets": len(sets),
    "providers": sorted(s["source"] for s in providers),
    "union": len(union),
    "merge": len(merge),
    "disprot_source_id": by_id["curated-disorder-disprot"]["provenance"]["source_id"],
})
```

**Expect.**

*Invariants* (true of any release; a failure means this page is wrong):

- `coordinate_system` is the literal string `1-based-inclusive`.
- Every region satisfies `start <= end`.
- `coverage.residue_count` equals the size of the interval union of that set's own
  regions — the API recomputes it, so the two agree by construction.
- `curated-disorder-merge` carries `source_type` `aggregation`, never `provider`.
- Every set returned under `evidence=curated` has `evidence == "curated"`.
- The script prints `invariants OK`.

*Observed values* (MobiDB 7.0, release 2026_07, read 2026-12-23 — a mismatch is drift):

- Release `7.0` / `2026_07`.
- Five annotation sets: providers `disprot`, `ideal`, `uniprot`, plus the aggregations
  `merge` and `priority`.
- Union of the three providers: **203** residues. Published
  `curated-disorder-merge`: **164** residues, `coverage.fraction` 0.417 — the recomputed
  union is 39 residues larger, which is the trap this page exists to point at.
- `curated-disorder-disprot` carries `provenance.source_id` `DP00086`.

If the union and the published merge ever come out equal, do not treat that as the check
passing — re-read what the aggregation sources mean before reporting either number.
