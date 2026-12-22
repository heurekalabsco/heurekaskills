---
name: disprot
description: Look up experimentally curated intrinsic protein disorder in DisProt (CC BY 4.0) — per-region start and stop, the IDPO or GO function term, the ECO experimental method and the PubMed source, for a UniProt or DP accession. Includes the obsolete and ambiguous flags that silently change disorder content, the search filters the API ignores, and the bulk release download.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-disorder, structural-biology, curated-annotation]
covers: [disprot, intrinsically disordered protein, intrinsic disorder, disordered region, idp, idr, disorder content, protein disorder, unstructured protein, random coil, molten globule, disorder to order transition, coupled folding and binding, molecular recognition feature, linear motif, entropic chain, protein binding region, idpo, eco, evidence code, caid, p53, tp53, human, yeast, nmr, x-ray crystallography, circular dichroism, cryo-em, uniprot]
papers: [PMID:41249866, PMID:42921658, PMID:38507044, PMID:37904585, PMID:34850135, PMID:37621223]
access: [open]
platform: biocomputingup
datasets: [https://disprot.org/api/DP00086, https://disprot.org/api/P27695, "https://disprot.org/api/search?release=2026_06&acc=P04637&show_obsolete=true&format=tsv&page_size=1", "https://disprot.org/api/v2/download?format=tsv&release=2026_06"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-22
  against: DisProt release 2026_06 (3337 entries, 13986 current regions) / API read over plain HTTPS, no key / Python 3.13 standard library only / Linux
  executed: 6
  unverified: 0
---

# DisProt — curated protein disorder, with the experiment behind each region

[DisProt](https://disprot.org/) is the manually curated reference database of **intrinsically
disordered proteins and regions**. Every annotation ties a sequence region to a disorder term,
to the **experimental method that showed it** (as an Evidence and Conclusion Ontology code),
and to the paper it came from, under a published manual-curation protocol.

It answers one question precisely: *has disorder in this region actually been shown
experimentally, by what method, and what does the disorder do?* That makes it a lookup and a
benchmark set at the same time — it is the ground truth behind the CAID disorder-prediction
assessments.

**It is small, and that is the point.** Release 2026_06 holds **3,337 proteins** and **13,986
current regions**. Those numbers are the whole database, not a page of it. An accession with no
DisProt record is **not curated**; it is not evidence that the protein is ordered. A skill that
reports "no disorder found" for an uncurated protein has given a wrong answer. Say *not curated*
and route the reader to a proteome-scale predictor instead.

**Access is open.** No API key, no registration, no account, no data-use agreement — the
examples below run over plain HTTPS with no credentials. Nothing here needs more than the Python
standard library.

## Terms of use

DisProt's content is licensed **CC BY 4.0** by BioComputing UP (University of Padua). The
statement is on the project's own about page, which carries both a `rel="license"` link to
`creativecommons.org/licenses/by/4.0/` and a schema.org `license` assertion naming the
organisation as the grantor. Attribute DisProt and cite the current database paper when you
publish anything derived from it.

Two cautions on reading that page. The site is a **single-page application**, so fetching
`https://disprot.org/about` returns a shell with no licence text in it — the statement renders
only under JavaScript. And the **API payloads carry no licence field at all**; do not expect to
read terms out of a record. The about page is the operative source.

The frontmatter `license:` above is the licence of *this page*, not of the data. They happen to
agree here; that is a coincidence, not a rule.

## What a record is

A DisProt entry is one protein plus a list of **regions**. Each region carries:

| field | what it is |
|---|---|
| `start`, `end` | 1-based inclusive residue coordinates on the entry's `sequence` |
| `term_id`, `term_name` | what the region *is* or *does* — an `IDPO:` term for structural state, a `GO:` term for function |
| `disprot_namespace` | DisProt's **curation facet** — which kind of claim the curator was making |
| `term_namespace` | the namespace of the **ontology term used**, which is not the same thing |
| `ec_id`, `ec_name` | the **experimental method**, as an `ECO:` Evidence and Conclusion Ontology term |
| `ec_go` | the coarse evidence class — `EXP`, `IDA`, `IPI` and similar; may be absent |
| `reference_id`, `reference_source` | the source paper, usually `pmid` |
| `curator_name`, `curator_orcid` | who made the assertion |
| `cross_refs` | supporting entries elsewhere, typically PDB |

Regions are grouped into **namespaces**, and they answer different questions. A region in
`Structural transition` carrying `IDPO:0000011` *disorder to order* is a claim that the region
**folds on binding** — a different statement from "this region is disordered", and usually the
distinction the reader actually cares about.

**Group by `disprot_namespace`, not `term_namespace`.** The two fields diverge whenever a
curator used a GO term, because GO brings its own namespaces with it. On TP53, 31 of the 36
annotations DisProt files under `Disorder function` carry GO molecular-function terms, so they
report `term_namespace: Molecular function`; only 5 report `Disorder function`. Grouping on
`term_namespace` therefore scatters one curation facet across three GO namespaces and makes the
disorder-function annotations look rarer than they are.

By `Term namespace`, the 13,986 current regions of release 2026_06 fall out as `Structural
state` (7,721), `Molecular function` (3,507), `Disorder function` (1,116), `Structural
transition` (1,007), `Biological process` (572), `Cellular component` (63) — that is the column
the bulk download exposes, and it is the GO-flavoured view, not the curation facet.

The entry also carries a `disprot_consensus` object, which merges overlapping regions into
non-overlapping spans per namespace, plus a `full` roll-up. Span `type` is a single letter —
`D` disorder, `T` transition, `F` a folded or ordered call. Use the consensus for coverage
arithmetic and the raw `regions` list for evidence.

## Two accession spaces, and three different failures

`/api/<id>` accepts **both** a DisProt accession (`DP` plus five digits) and a UniProt
accession, and returns the same record either way. They are not interchangeable everywhere
else, so resolve first and carry both.

DisProt accessions are **case-sensitive**: `DP00003` resolves, `dp00003` is rejected. Error
paths are distinct and must not be collapsed — this is the single most common way to get a
wrong answer out of this API:

| situation | HTTP | body |
|---|---|---|
| curated protein | 200 | the record |
| well-formed accession, **no DisProt record** | 404 | `{"text": "This identifier does not exist", "status": "not-exist"}` |
| malformed identifier | 400 | `{"text": "... is not valid DisProt or UniProt identifier ...", "status": "not-valid-id"}` |
| invalid `release=` string | 400 | a bare JSON **string**, not an object |

A 404 means *not curated* and is a perfectly good answer to report. A 400 means you sent
something wrong. And the invalid-release case returns JSON that is a string, so
`response.json()["data"]` raises `TypeError` rather than telling you the release was bad —
check the type before subscripting.

```python
# Resolve one accession and report which of the three outcomes it is. Standard library only.
import json, urllib.error, urllib.parse, urllib.request

def fetch_entry(acc, timeout=30):
    """Return (record, status). status is 'ok', 'not-curated' or 'bad-id'."""
    url = "https://disprot.org/api/" + urllib.parse.quote(acc, safe="")
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return json.load(r), "ok"
    except urllib.error.HTTPError as e:
        body = e.read()
        try:
            status = json.loads(body).get("status")
        except (ValueError, AttributeError):
            status = None
        if e.code == 404 and status == "not-exist":
            return None, "not-curated"
        if e.code == 400:
            return None, "bad-id"
        raise

for acc in ["P04637", "DP00003", "P99999", "dp00003"]:
    rec, status = fetch_entry(acc)
    label = rec["disprot_id"] if rec else "-"
    print(f"{acc:>9}  {status:<12} {label}")
```

## The two flags that quietly change the answer

This is the part that will cost you a wrong result. Both `/api/<acc>` and `/api/search` take
`show_obsolete` and `show_ambiguous`, with identical semantics, and together they change not just
which regions come back but the reported **`disorder_content`** of the protein — because that
figure is computed from the regions in the response, not stored as a property of the protein.

Measured on TP53 (`P04637` / `DP00086`) against release 2026_06, on both endpoints:

| `show_ambiguous` | `show_obsolete` | regions | `disorder_content` |
|---|---|---|---|
| `false` | `false` | 63 | 0.3766 |
| `true` | `false` | 63 | 0.3766 |
| `false` | `true` | 85 | 0.5140 |
| `true` | `true` | 92 | 0.9822 |

Read the last row. Turning both flags on reports TP53 as **98% disordered** — a figure that is
arithmetically correct over the regions returned and biologically nonsense, because it is
counting annotations DisProt has *withdrawn*. Anyone who sets both flags thinking "more data is
better" gets that number with no warning attached.

Three facts explain the table, and all three held on every entry tested:

- **`show_ambiguous` does nothing unless `show_obsolete` is also on.** On TP53 the ambiguous
  regions are a strict subset of the obsolete ones — all 7 of the 7, none of them current. That
  is why the first two rows are identical, and why a reader who sets only `show_ambiguous` sees
  no change and concludes the flag is harmless.
- **The arithmetic is exact.** The record endpoint reports `number_ambiguous_regions` and
  `number_obsolete_regions` for the current view; from those, `regions(obsolete=on)` equals
  current + obsolete, and `regions(obsolete=on, ambiguous=off)` equals current + obsolete −
  ambiguous. Verified on five entries — DP00086, DP00007, DP00013, DP00061, DP00073.
- **Omitting a flag equals sending it `false`,** on both endpoints. The default is the current
  curated view, which is the one you almost always want.

The practical rule: **leave both flags off** unless you are deliberately auditing curation
history, and never report `disorder_content` without saying which flag state produced it.

`regions_counter` means different things on the two endpoints, so do not use it as a count of
what you were given. On `/api/<acc>` it tracks the returned list (63, 85 or 92 as the flags
move). On `/api/search` it is an all-inclusive total — **93 for TP53 regardless of flags**,
against 63 regions actually returned. Count the list you have.

Ambiguity, when you do look at it, is only exposed per-region in the **TSV** output, in a
`confidence` column: `AMBLIT` (the literature disagrees) or `AMBSEQ` (the sequence assignment is
uncertain), empty otherwise. The JSON gives you only the per-entry count.

```bash
# The flag matrix, reproduced. Each request is one protein; disorder_content moves with the flags.
for amb in false true; do
  for obs in false true; do
    printf 'ambiguous=%-5s obsolete=%-5s  ' "$amb" "$obs"
    curl -s --max-time 60 \
      "https://disprot.org/api/search?release=2026_06&acc=P04637&show_ambiguous=$amb&show_obsolete=$obs&format=json&page_size=1" \
    | python3 -c 'import json,sys; e=json.load(sys.stdin)["data"][0]; print("regions", len(e["regions"]), "| disorder_content", round(e["disorder_content"], 4))'
  done
done
```

## Look up one protein's curated disorder

The useful answer is per region, with the evidence attached — not a single disorder percentage.
Group by namespace so a *disorder to order* transition is not read as plain disorder.

```python
# Curated disordered regions of TP53, with the method and paper behind each.
import collections, json, urllib.request

with urllib.request.urlopen("https://disprot.org/api/P04637", timeout=30) as r:
    rec = json.load(r)

print(f"{rec['disprot_id']}  {rec['acc']}  {rec['name']}  ({rec['organism']}, {rec['length']} aa)")
print(f"regions {len(rec['regions'])}  ambiguous {rec['number_ambiguous_regions']}  "
      f"obsolete {rec['number_obsolete_regions']}  disorder_content {rec['disorder_content']:.4f}")

by_ns = collections.defaultdict(list)
for reg in rec["regions"]:
    by_ns[reg["disprot_namespace"]].append(reg)       # the curation facet, not the GO namespace

for ns in sorted(by_ns):
    print(f"\n{ns}  ({len(by_ns[ns])} regions)")
    for reg in sorted(by_ns[ns], key=lambda x: (x["start"], x["end"]))[:4]:
        print(f"  {reg['start']:>4}-{reg['end']:<4} {reg['term_id']:<14} {reg['term_name'][:34]:<34} "
              f"{reg['ec_id']:<13} PMID:{reg['reference_id']}")

print("\nconsensus (non-overlapping spans):")
for span in rec["disprot_consensus"]["full"]:
    print(f"  {span['start']:>4}-{span['end']:<4} {span['type']}")
```

The consensus spans are what to use if you need coverage; summing raw region lengths
double-counts, because several papers annotate the same residues.

## Search, and the filters that are not filters

`/api/search` returns an envelope — `{"data": [...], "size": N}` — where `size` is the number of
*entries matched*, not regions, and not the number returned. Confirmed working filters, against
release 2026_06:

| parameter | effect |
|---|---|
| `acc=P04637` | one entry |
| `ncbi_taxon_id=9606` | 1,339 human entries |
| `idpo_id=IDPO:0000011` | 644 entries with a *disorder to order* region |
| `name=p53` | 4 entries by protein name |
| `free_text=p53` | 32 entries, searched broadly |
| `release=2026_06` | pins the release |

**Unrecognised parameters are silently ignored, and that is the trap.** `term_id` and `ec_id`
look like they should work — they are the field names inside a region — and they are not search
parameters. `term_id=IDPO:0000011` returns **3,337 entries**, the entire release, exactly as a
deliberately invented `nonsense_param=zzz` does. Nothing in the response says a filter was
dropped. If you want to select on a term, use `idpo_id`; to select on evidence code, filter the
regions **client-side**, because there is no server-side parameter for it.

Always assert that a filtered query returned fewer entries than the unfiltered one. A result of
exactly 3,337 means your filter did nothing.

**Pagination is zero-based.** `page=0` is the first page — `page=1` is the second, and a reader
who starts at 1 silently drops the first `page_size` entries. Pair it with `page_size`, and
page until you have collected `size` entries.

```python
# Build a benchmark set of fold-on-binding regions, and prove the filter was honoured.
import json, urllib.request

BASE = "https://disprot.org/api/search?release=2026_06&format=json"

def search(extra, page=0, page_size=50):
    url = f"{BASE}&page={page}&page_size={page_size}&{extra}" if extra else f"{BASE}&page={page}&page_size={page_size}"
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.load(r)

total = search("", page_size=1)["size"]
hits = search("idpo_id=IDPO:0000011", page_size=1)["size"]
ignored = search("term_id=IDPO:0000011", page_size=1)["size"]

print(f"release total           {total}")
print(f"idpo_id= (real filter)  {hits}")
print(f"term_id= (ignored)      {ignored}")
assert hits < total, "idpo_id did not filter — check the parameter name"
assert ignored == total, "term_id is being honoured now; re-read the table above"

# First page only; drop page_size/page bookkeeping in for the full set.
first = search("idpo_id=IDPO:0000011", page=0, page_size=25)
regions = [
    (e["disprot_id"], e["acc"], reg["start"], reg["end"], reg["ec_id"])
    for e in first["data"] for reg in e["regions"]
    if reg["term_id"] == "IDPO:0000011"          # client-side: the entry matched, not every region
]
print(f"\n{len(regions)} disorder-to-order regions on the first 25 of {hits} entries")
for row in regions[:8]:
    print("  %s  %-8s %4d-%-4d %s" % row)
```

Note the client-side filter in that block. `idpo_id` selects **entries that contain** a matching
region; the entries come back whole. Filtering the regions again is what turns a set of proteins
into a set of regions.

## Get the files

For anything proteome-wide, take the release rather than paging the API. `/api/v2/download`
serves the whole release — about 5.5 MB as TSV, 67 MB as JSON.

```bash
# The 2026_06 release as a region-level table, with a shape check.
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
curl -sS --fail --max-time 300 \
  "https://disprot.org/api/v2/download?format=tsv&release=2026_06" -o disprot_2026_06.tsv
python3 - <<'PY'
import csv, collections
with open("disprot_2026_06.tsv", newline="", encoding="utf-8") as fh:
    rows = list(csv.DictReader(fh, delimiter="\t"))
print("region rows      ", len(rows))
print("distinct proteins", len({r["UniProt ACC"] for r in rows}))
print("obsolete column  ", dict(collections.Counter(r["Obsolete"] for r in rows)))
print("namespaces       ", dict(collections.Counter(r["Term namespace"] for r in rows)))
print("distinct PMIDs   ", len({r["PMID"] for r in rows}))
print("distinct organisms", len({r["Organism"] for r in rows}))
PY
echo "written to $d"
```

Three things about this file:

- **Its columns are not the search endpoint's columns.** The bulk TSV uses display names —
  `UniProt ACC`, `DisProt ID`, `Term ID`, `ECO Term ID`, `PMID`, `Obsolete`, and an
  `Alphafold Very Low confidence content` column the API does not return. Code written against
  `format=tsv` on `/api/search`, whose headers are lower-case field names, will not read it.
- **`show_obsolete` on this route keys off presence, not value.** Omit it and you get 13,986
  rows, every one `Obsolete=false`. Pass `show_obsolete=false` — the value that *means* no — and
  you get 17,899 rows, 3,665 of them `Obsolete=true`. `show_obsolete=true` gives the same 17,899.
  So the parameter that reads as a safety measure is the one that turns withdrawn annotations on.
  **Filter on the `Obsolete` column and ignore the parameter**, whichever way you sent it.
- **Pin the release.** `release=current` tracks whatever is newest and is not reproducible.

Releases are roughly semi-annual and the valid strings are enumerated, not free-form: `2016_10`,
`2018_11`, `2019_06`, `2019_07`, `2019_09`, `2020_06`, `2020_12`, `2021_03`, `2021_06`,
`2021_08`, `2021_12`, `2022_03`, `2022_06`, `2022_12`, `2023_06`, `2023_12`, `2024_06`,
`2024_12`, `2025_06`, `2025_12`, `2026_06`. Anything else returns HTTP 400 and that bare-string
body. There is no endpoint that lists them, so treat the newest you have confirmed as the
newest, and re-check rather than guessing a quarter.

**Entry counts do not only go up.** 2025_06 holds 3,201 entries, 2025_12 holds 3,199, 2026_06
holds 3,337. Entries are withdrawn as well as added, so a pinned older release is not a prefix
of a newer one — diff them, do not assume.

## Reporting a result honestly

Three things belong in any answer built on this database, and leaving them out is how a correct
query becomes a misleading report:

- **The evidence.** A region is a claim by a named curator from a named paper by a named method.
  "Residues 1-93 are disordered" is weaker than the record supports; cite the ECO term and the
  PMID.
- **The namespace.** *Disorder* and *disorder to order* are different findings. Never merge them
  into one disorder percentage.
- **The absence.** No record means not curated. Say that, and say where a proteome-scale
  prediction could be had instead — DisProt itself makes no claim about a protein it has not
  annotated.

## Try it

**Data:** the live DisProt API over release `2026_06` (CC BY 4.0) — TP53 (`P04637` / `DP00086`),
the DP-accession form, an accession DisProt does not curate (`P99999`), a malformed one, and
the `/api/search` flag matrix. **Run:** the block writes its own helper into a fresh directory
and checks it; about two dozen requests, allow a minute or two. **Expect:** the invariants below hold across
releases. The dated observations move when DisProt rebuilds, and a change there is drift to
investigate, not a failure.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > disprot_check.py <<'PYEOF'
"""Check the claims this skill makes about the DisProt API. Standard library only."""
import json, sys, urllib.error, urllib.parse, urllib.request

API = "https://disprot.org/api"
RELEASE = "2026_06"
ok = True


def report(label, got, want=None, dated=False):
    global ok
    if want is None:
        print(f"  {label}: {got}")
        return
    good = got == want
    if dated:
        print(f"  {'ok ' if good else 'DRIFT'} {label}: {got} (observed {want})")
    else:
        print(f"  {'ok ' if good else 'FAIL'} {label}: {got} (expected {want})")
        ok = ok and good


def get(url, timeout=90):
    with urllib.request.urlopen(url, timeout=timeout) as r:
        return json.load(r)


def entry(acc):
    """Return (record, status): 'ok' | 'not-curated' | 'bad-id'."""
    try:
        return get(f"{API}/" + urllib.parse.quote(acc, safe="")), "ok"
    except urllib.error.HTTPError as e:
        try:
            status = json.loads(e.read()).get("status")
        except (ValueError, AttributeError):
            status = None
        if e.code == 404 and status == "not-exist":
            return None, "not-curated"
        if e.code == 400:
            return None, "bad-id"
        raise


def search(extra):
    url = f"{API}/search?release={RELEASE}&format=json&page_size=1"
    return get(f"{url}&{extra}" if extra else url)


print("INVARIANT  two accession spaces resolve to one record")
rec_u, st_u = entry("P04637")
rec_d, st_d = entry("DP00086")
report("UniProt accession", st_u, "ok")
report("DP accession", st_d, "ok")
report("same entry", rec_u["disprot_id"] == rec_d["disprot_id"], True)

print("INVARIANT  three distinct failure modes")
report("uncurated accession", entry("P99999")[1], "not-curated")
report("malformed accession", entry("NOTANACC")[1], "bad-id")
report("lower-case DP id rejected", entry("dp00003")[1], "bad-id")

print("INVARIANT  flag arithmetic, identical on both endpoints")
base = len(rec_u["regions"])
amb, obs = rec_u["number_ambiguous_regions"], rec_u["number_obsolete_regions"]


def n_search(a, o):
    return len(search(f"acc=P04637&show_ambiguous={a}&show_obsolete={o}")["data"][0]["regions"])


def n_record(a, o):
    return len(get(f"{API}/P04637?show_ambiguous={a}&show_obsolete={o}")["regions"])


for name, fn in (("search", n_search), ("record", n_record)):
    report(f"{name}  current (off, off)", fn("false", "false"), base)
    report(f"{name}  + obsolete (on, on)", fn("true", "true"), base + obs)
    report(f"{name}  + obsolete - ambiguous", fn("false", "true"), base + obs - amb)
    report(f"{name}  ambiguous alone is a no-op", fn("true", "false"), base)
report("omitting a flag equals false", len(get(f"{API}/P04637?show_obsolete=false")["regions"]), base)

print("INVARIANT  unknown search parameters are ignored, idpo_id is not")
total = search("")["size"]
report("term_id= returns the whole release", search("term_id=IDPO:0000011")["size"], total)
report("nonsense_param= returns the whole release", search("nonsense_param=zzz")["size"], total)
report("idpo_id= filters", search("idpo_id=IDPO:0000011")["size"] < total, True)

print("INVARIANT  pagination is zero-based and does not repeat")
p0 = [e["disprot_id"] for e in get(f"{API}/search?release={RELEASE}&format=json&page_size=3&page=0")["data"]]
p1 = [e["disprot_id"] for e in get(f"{API}/search?release={RELEASE}&format=json&page_size=3&page=1")["data"]]
report("pages are disjoint", set(p0).isdisjoint(p1), True)
report("page 0 is the first page", p0[0] <= p1[0], True)

print(f"OBSERVED   release {RELEASE}, {rec_u['acc']} ({rec_u['disprot_id']})")
report("entries in release", total, 3337, dated=True)
report("TP53 current regions", base, 63, dated=True)
report("TP53 obsolete regions", obs, 29, dated=True)
report("TP53 ambiguous regions", amb, 7, dated=True)
report("TP53 disorder_content", round(rec_u["disorder_content"], 4), 0.3766, dated=True)
report("disorder_content with both flags on",
       round(search("acc=P04637&show_ambiguous=true&show_obsolete=true")["data"][0]["disorder_content"], 4),
       0.9822, dated=True)

print("PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
PYEOF
python3 disprot_check.py
```

Expected tail, with release `2026_06` current:

```text
INVARIANT  two accession spaces resolve to one record
  ok  UniProt accession: ok (expected ok)
  ok  DP accession: ok (expected ok)
  ok  same entry: True (expected True)
INVARIANT  three distinct failure modes
  ok  uncurated accession: not-curated (expected not-curated)
  ok  malformed accession: bad-id (expected bad-id)
  ok  lower-case DP id rejected: bad-id (expected bad-id)
INVARIANT  flag arithmetic, identical on both endpoints
  ok  search  current (off, off): 63 (expected 63)
  ok  search  + obsolete (on, on): 92 (expected 92)
  ok  search  + obsolete - ambiguous: 85 (expected 85)
  ok  search  ambiguous alone is a no-op: 63 (expected 63)
  ok  record  current (off, off): 63 (expected 63)
  ok  record  + obsolete (on, on): 92 (expected 92)
  ok  record  + obsolete - ambiguous: 85 (expected 85)
  ok  record  ambiguous alone is a no-op: 63 (expected 63)
  ok  omitting a flag equals false: 63 (expected 63)
INVARIANT  unknown search parameters are ignored, idpo_id is not
  ok  term_id= returns the whole release: 3337 (expected 3337)
  ok  nonsense_param= returns the whole release: 3337 (expected 3337)
  ok  idpo_id= filters: True (expected True)
INVARIANT  pagination is zero-based and does not repeat
  ok  pages are disjoint: True (expected True)
  ok  page 0 is the first page: True (expected True)
OBSERVED   release 2026_06, P04637 (DP00086)
  ok  entries in release: 3337 (observed 3337)
  ...
PASS
```

The `INVARIANT` lines are the skill's correctness claims — a `FAIL` there means this page is
wrong and needs fixing. The `OBSERVED` lines are release-stamped counts; `DRIFT` on one of those
means DisProt rebuilt, and the numbers above want updating with a new date.

## Sources

- DisProt — `https://disprot.org/`; API under `https://disprot.org/api/`
- Licence (CC BY 4.0) and release notes — `https://disprot.org/about`, `https://disprot.org/release_note`
- Current database paper — PMID:41249866, with its correction PMID:42921658
- Manual-curation protocol — PMID:38507044
- CAID round 2, which assesses predictors against DisProt — PMID:37621223
