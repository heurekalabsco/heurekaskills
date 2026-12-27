---
name: jaspar
description: Get transcription-factor binding profiles (PFMs) from JASPAR — pinned release files, the SQLite-syntax database dump and the REST API — with versioned matrix ids, CORE vs UNVALIDATED, the 1000-row page cap and UniProt joins.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.1.0
tags: [public-data, chip-seq, chromatin, uniprot]
covers: [jaspar, transcription factor, tf, tf binding site, tfbs, motif, position frequency matrix, pfm, pwm, position weight matrix, sequence logo, meme format, transfac, ht-selex, selex, chip-seq, pbm, matrix id, unvalidated, non-redundant, tffm, uniprot, ctcf, tp53, human, mouse, plants, insects, fungi, vertebrates]
papers: [PMID:41325984, PMID:37962376]
access: [open]
datasets: [https://jaspar.elixir.no/download/data/2026/CORE/JASPAR2026_CORE_redundant_pfms_jaspar.txt, https://jaspar.elixir.no/download/data/2026/CORE/JASPAR2026_CORE_non-redundant_pfms_jaspar.txt, https://jaspar.elixir.no/download/data/2026/collections/JASPAR2026_UNVALIDATED_non-redundant_pfms_jaspar.txt, https://jaspar.elixir.no/download/database/JASPAR2026.sql.gz, "https://jaspar.elixir.no/api/v1/matrix/MA0106.3/?format=json", "https://api.genome.ucsc.edu/getData/sequence?genome=hg38;chrom=chr8;start=127735434;end=127736434"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-26
  against: JASPAR 2026 (11th release, PMID 41325984) at jaspar.elixir.no live 2026-12-26, all six blocks re-run that day / Python 3.14.6 standard library for five of them / Biopython 1.89 on Python 3.14.6 for the scanning block, whose sequence comes from api.genome.ucsc.edu hg38 / curl 8.7.1 / macOS arm64. The JASPAR 2024 figures in the identifier and UniProt sections are from the 2026-11-24 run against the 2024 release files and dump and were not re-taken.
  executed: 6
  unverified: 0
---

# JASPAR — transcription-factor binding profiles

JASPAR is an open, curated collection of transcription-factor binding profiles: each profile is a
**position frequency matrix** (PFM, counts of A/C/G/T at each motif position) with the TF name, its
UniProt accession(s), species, structural class and family, and the experiment it came from
(ChIP-seq, HT-SELEX, PBM and others). A new release appears every two years; the 11th, **JASPAR
2026**, is the one the site and API serve today.

This skill gets profiles onto disk from a **pinned release**, reads the REST API without its silent
traps, joins profiles to proteins on **UniProt accession**, never on TF name, and scans sequence at
a **stated threshold convention**, because the cutoff decides the hit count.

Neighbours: `uniprot` resolves the accessions JASPAR carries; `encode` has the TF ChIP-seq peaks
you would scan these motifs against; `biopython` parses the `jaspar`, `meme`, `transfac` and `pfm`
formats with `Bio.motifs` and builds PWMs and scores from them.

## Licence and access

From every page footer of <https://jaspar.elixir.no/about/>, read 2026-11-24:

> JASPAR is brought to you by a collaborative effort of several research labs and it is licensed
> under the Creative Commons Attribution 4.0 International License.

No account or key. Cite the release paper for the release you used (2026: PMID 41325984; 2024:
PMID 37962376) and name the release year. The old host `jaspar.genereg.net` answers `301` to
`jaspar.elixir.no`.

## Identifiers: a matrix id has a version, and the version is the profile

A JASPAR profile id is `BASE.VERSION` — `MA0106.3` is version 3 of base id `MA0106` (TP53).
Versions are different matrices, often from different experiments, and sometimes **different
proteins**:

- `MA0002.1` is human RUNX1 (UniProt `Q01196`); `MA0002.2` and `MA0002.3` are mouse Runx1
  (`Q03347`). `MA0659.1`/`.2` are human MAFG (`O15525`); `.3`/`.4` are mouse Mafg (`O54790`). In
  JASPAR 2026, 113 of 1,832 multi-version base ids change UniProt accession across versions and 119
  change species. JASPAR's documentation recommends using every profile for the taxon rather than
  only the species of interest, so this is by design — but it means a base id is not a protein.
  (113 counts only versions that carry a usable accession; 132 if an empty accession counts as a
  change, 154 if an empty string and a missing protein row are treated as different states.)
- A **bare base id is a moving pointer**. `/api/v1/matrix/MA0106/` answers 200 with whatever version
  is newest today (`MA0106.3`), so a table keyed on base id silently changes meaning at the next
  release. Store and join on the full versioned id.
- Ids can disappear: 64 ids are `removed` in 2026 (e.g. `MA0553.1`, `MA1006.2`) and answer `404`;
  `matrix-history` records them. Ids are case-sensitive (`ma0106.3` is `404`).
- The name under one id can change between releases while the counts stay identical, **and the
  accession can follow it to a different protein**. `MA0089.*` was `MAFG::NFE2L1` in 2024 and is
  `MAFG::NRF1` in 2026. The counts and the cited paper are unchanged (PMID 9421508, MafG with
  TCF11/LCR-F1/Nrf1), but the 2024 dump gives human `MA0089.2`/`.3` the single accession `Q14494`
  (NFE2L1, whose aliases include NRF1) and the 2026 dump gives them `O15525` + `Q16656` — and
  `Q16656` is NRF1 *nuclear respiratory factor 1*, a different gene. So an accession join is not
  immune to a rename: it inherits whatever protein the curators attached to the name, and an
  ambiguous symbol can move it. `MA1540.3` went `NR5A1` → `Nr5a1` with no accession change.

**Collections.** `CORE` (ids `MA…`) is the curated set. `UNVALIDATED` (ids `UN…`, introduced in
2020) holds profiles the curators found no orthogonal literature support for; JASPAR's own docs say to
use them with caution. The API's matrix list
**mixes both unless you pass `collection=CORE`**: 5,935 matrices unfiltered, 4,572 CORE.

**Redundant vs non-redundant.** The release files come in two cuts. *Redundant* is every version of
every base id (CORE 2026: 4,572 matrices over 2,633 base ids). *Non-redundant* is exactly the
highest version of each base id (2,633) — it does **not** collapse different base ids for the same
TF: the name `CTCF` sits on four CORE base ids in the 2026 non-redundant file — `MA0139`, `MA1929`
and `MA1930`, all human `P49711`, plus `MA0531`, which is *Drosophila* CTCF (`Q9VS55`) — and 71
names in that file sit on more than one base id.

## Pin the release

Release files and the database dump live under a year-stamped path and stay downloadable for older
releases (2022, 2024 and 2026 all answered 200 on 2026-11-24). The REST API does **not** pin: it
serves the newest release, and its `release=` parameter has three behaviours. `release=2022` really
pins (2,430 CORE matrices against 4,572 for 2026). `release=2020`, the only other year the docs
claim, answers **HTTP 500 with an HTML body**. Every other value, including `release=2024` and
`release=1999`, is **silently ignored** and returns 2026 data. So: pin with the files, use the API
for lookups.

```bash
curl -s "https://jaspar.elixir.no/api/v1/releases/?format=json&page_size=3" | python3 -c "
import json, sys
for r in json.load(sys.stdin)['results']: print(r['year'], r['release_number'], 'PMID', r['pubmed_id'])"
```

On 2026-11-24:

```
2026 11 PMID 41325984
2024 10 PMID 37962376
2022 9 PMID 34850907
```

File timestamps are not release dates. The 2024 and 2026 PFM text files both carry
`Last-Modified: 18 Aug 2025`, and both years' SQL dumps were regenerated on 30 Oct 2026 — the 2024
dump's content differs from what a 2024 download would have held (see the UniProt note below).
Record a SHA-256 of what you downloaded; the Get the files block writes one.

## The REST API

Base `https://jaspar.elixir.no/api/v1/`. Add `?format=json` (or `jaspar`, `meme`, `transfac`,
`pfm`, `yaml`). Useful routes:

| route | returns |
|---|---|
| `matrix/{BASE.VERSION}/` | one profile: `pfm`, `name`, `collection`, `uniprot_ids`, `species`, `class`, `family`, `type`, `tax_group`, `pubmed_ids` |
| `matrix/{BASE}/versions/` | every version of a base id |
| `matrix/?collection=CORE&tax_id=9606&version=latest` | filtered list (no `pfm`, no UniProt) |
| `matrix-history/?release=2026&change_status=removed` | `new` / `updated` / `unchanged` / `removed` per release |
| `releases/`, `collections/`, `taxon/`, `species/` | catalogues |

One profile in MEME format, ready for a motif scanner:

```bash
curl -s "https://jaspar.elixir.no/api/v1/matrix/MA0106.3/?format=meme" | head -12
```

```
MEME version 4

ALPHABET= ACGT

strands: + -

Background letter frequencies
A 0.25 C 0.25 G 0.25 T 0.25

MOTIF MA0106.3 TP53
letter-probability matrix: alength= 4 w= 18 nsites= 17412 E= 0
 0.433264  0.059557  0.376924  0.130255
```

### Paging: `page_size` is capped at 1000, silently

`page_size=5000` returns 1,000 rows and a `next` link; nothing says the request was cut. Walk `next`
and check the total against `count`:

```python
import json, time, urllib.error, urllib.request

def get_json(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=300) as r:
                return json.loads(r.read())
        except (urllib.error.URLError, json.JSONDecodeError) as e:   # transient 5xx / HTML bodies happen
            if getattr(e, "code", 500) < 500 or i == tries - 1:
                raise
            time.sleep(5 * (i + 1))

def walk(path, **params):
    q = "&".join(f"{k}={v}" for k, v in {"format": "json", "page_size": 1000, **params}.items())
    url, rows, count = f"https://jaspar.elixir.no/api/v1/{path}?{q}", [], None
    while url:
        d = get_json(url)
        count = d["count"] if count is None else count
        rows += d["results"]
        url = d["next"]
    if not (len(rows) == count): raise AssertionError((len(rows), count))        # a short walk is a silent truncation
    return rows

core = walk("matrix/", collection="CORE")
ids = [r["matrix_id"] for r in core]
if not (len(set(ids)) == len(ids)): raise AssertionError
print(len(ids), "CORE matrices,", len({r["base_id"] for r in core}), "base ids")
```

`4572 CORE matrices, 2633 base ids` on 2026-11-24, in 10 to 15 seconds. A 404 (`HTTPError`) raises at
once; one non-JSON response to a valid `matrix-history` query was seen and did not repeat, which is
what the retry is for.

### Filters that do not do what they say

- `version=latest` combined with `tax_id` returns the newest version **for that species**, not the
  newest version: `collection=CORE&tax_id=9606&version=latest` gives 892 matrices, 35 of which
  (e.g. `MA0002.1`, human RUNX1) are superseded in the non-redundant release file by a mouse
  version. Neither list is wrong; know which one you asked for.
- `name=` is documented as case-sensitive and is not: `name=tp53` and `name=Tp53` both return
  `MA0106.*`, and `name=MAFG` returns human `MAFG` and mouse `Mafg`. `search=` is a substring
  search across fields (`search=TP53` also returns TP63).
- There is **no UniProt filter on the list**: `search=P04637` returns 0. UniProt accessions are
  only on the per-matrix record — or in the database dump, which is the practical route.
- Some per-matrix fields are absent rather than empty: `MA0659.3` has no `type` key. Use `.get()`.

## Joining to proteins: UniProt accession, from the database dump

TF names in JASPAR are free text with species-specific case (`RUNX1` human, `Runx1` mouse), dimers
written `A::B`, and renames between releases. Matching a gene symbol against them goes wrong in a
specific way: case-folded, 47 names in the 2026 non-redundant CORE file map to more than one set of
UniProt accessions, counting only the matrices that carry one (56 if the accession-less matrices
below count as a set of their own). The worked case: looking up human RUNX1 by name in the
non-redundant file finds `MA0002.3`, which is **mouse** Runx1 (`Q03347`); the only matrix carrying
the human accession `Q01196` is the older `MA0002.1`. A name join hands you the wrong species; an accession join finds the right matrix
and tells you it is not the newest one.

`download/database/JASPAR<year>.sql.gz` is written in SQLite syntax (`PRAGMA`, `AUTOINCREMENT`) and
loads into Python's `sqlite3` with nothing installed. Tables: `MATRIX` (id, collection, base id,
version, name), `MATRIX_DATA` (the counts, `row` = base, `col` = position), `MATRIX_PROTEIN`
(UniProt `ACC`), `MATRIX_SPECIES` (`TAX_ID`, stored as text), `MATRIX_ANNOTATION` (tag/value:
class, family, type, source, medline…), `MATRIX_HISTORY`, `TFFM`. Things to handle:

- **Empty-string accessions.** 262 matrices have `ACC = ''` (the API shows `uniprot_ids: [""]`),
  148 of them plant and 107 urochordate profiles; 32 more (31 plant) have no protein row at all. In
  the 2026 non-redundant CORE set, 156 of 2,633 matrices have no usable accession. Drop `''`
  before joining or every one of them joins to every other.
- **Dimers carry two accessions** (85 non-redundant CORE matrices), one carries three; one accession
  can sit on several base ids (126 accessions in 2026 non-redundant CORE, e.g. CTCF `P49711` on
  three).
- **Accessions move between releases, and not always towards the right protein.** In the 2024 dump,
  mouse `MA0002.2` and `MA0002.3` carry the human accession `Q01196`; the 2026 dump gives them mouse
  `Q03347` — a correction. `MA0089` (above) moved the other way, from NFE2L1 to a gene that merely
  shares the symbol NRF1. An accession join is far better than a name join and still inherits the
  curators' name-to-protein call, so when a result surprises you, check the matrix's `medline`
  annotation against the accession before trusting it. Join against the dump of the release you
  pinned, and resolve accessions with `uniprot` if the release is old.

## Reading the counts

- The `jaspar`-format text files print **rounded integer counts**. 273 matrices hold genuinely
  fractional counts (e.g. `MA1153.1` A at position 1 is `88.235` in the API and the dump, `88` in
  the file), each rounded by at most 0.5. For exact values, read `pfm` from the API or
  `MATRIX_DATA` from the dump. Compare the two with a tolerance: across all 5,935 matrices 275
  differ bytewise, and the two extra are float noise rather than rounding (`MA1930.1` holds
  `293.000000000001`, `MA1929.1` `904.999999999999`), so at a 1e-9 tolerance it is 273. The API
  matched the dump on a 22-matrix sample (oldest, widest, narrowest, largest, multi-species,
  three-accession, random).
- Column totals are not constant: 2,497 of 5,935 matrices have column sums that vary by more
  than half a count across positions (`MA0139.1` runs 908–913). Normalise each column by its own sum when you build a
  probability matrix. MEME output does this; its `nsites` equals the first column's sum for 1,014 of
  the 1,019 vertebrate motifs, so do not read it as a site count for every position.
- Matrices run from 4 (`MA2557.1`) to 35 positions (`MA1930.1`).

## Scanning: state the threshold convention

A PFM does not locate binding sites; a **threshold** does. Turn the counts into a PSSM — log-odds
per base per position against a background — and every window of a sequence gets a score. Which
windows you call sites is the cutoff's doing, not the matrix's, and two conventions are in
circulation.

- **Relative score.** Min–max normalise against this PSSM's own range,
  `(score - pssm.min) / (pssm.max - pssm.min)`. "Relative 0.8" is 80% of the way from the worst
  sequence the matrix can score to the best. JASPAR's web scanner and most `Bio.motifs` examples
  use it, so it is the number you meet first.
- **p-value**, equivalently a per-position false-positive rate: the probability of a score at
  least this high under the background model, read off the PSSM's own score distribution with
  `pssm.distribution(...).threshold_fpr(p)`. Biopython also offers `threshold_balanced()` (equal
  false-positive and false-negative rates) and `threshold_patser()`.

**This skill uses the p-value.** A relative score is a position on one matrix's private scale, so
it does not transfer between motifs, and it is not reproducible even for one motif unless the
pseudocount is stated alongside it. Both are measured below. A p-value is defined against the
background rather than against the matrix, which is what lets one number mean the same thing in
two scans.

The scanning block below needs **Biopython** (`pip install biopython`) and reads one hg38 region
from the UCSC sequence API; nothing else on this page needs either.

### The default pseudocount silently empties a relative scan

`pssm.min` is the sum over positions of each position's rarest base, so a single **zero count**
sends it to `-inf`. Biopython's `pseudocounts` defaults to `0.0`. The relative threshold then
computes to `nan`, every comparison against `nan` is false, and `pssm.search` yields **no hits and
raises nothing**. The reader is told there are no binding sites in the region, which is a wrong
answer rather than a differently calibrated one.

This is the common case, not an edge: **1,660 of the 2,633** matrices in the 2026 CORE
non-redundant file carry at least one zero count, a median of 11 each and up to 57. Counted in the
`jaspar`-format file, which rounds — of 15 checked against the API's exact `pfm`, 14 held a real
zero and one (`MA2130.1`) was a fraction rounded down, so the true figure is somewhat under 1,660.
Three of the four motifs tabulated below are affected; `MA0060.4` is not, which is worse than if
none worked, because the failure is per motif and a pipeline that works on one matrix stops
working on the next.

The p-value route does not share the failure. On the same `-inf` PSSM,
`pssm.distribution(...)` raises `ValueError: cannot convert float NaN to integer` rather than
handing back an empty answer, so the mistake stops the run instead of entering the results.

Set `pseudocounts` explicitly, always. That makes the relative scale defined. It does not make it
comparable.

### What each cutoff returns, measured

`MA0139.2` (CTCF, 15 bp) against hg38 `chr8:127,735,434-127,736,434` — 1,000 bp read 0-based
half-open, 986 windows per strand, both strands counted — with `pseudocounts = 0.5`, Biopython
1.89, JASPAR 2026, on 2026-12-26. `pssm.min` −74.082, `pssm.max` 22.596.

| relative score | score cutoff | hits | | p-value | score cutoff | hits | expected by chance |
|---|---|---|---|---|---|---|---|
| 0.70 | −6.408 | 36 | | 1e-3 | 2.936 | 3 | 1.97 |
| 0.75 | −1.574 | 10 | | 1e-4 | 8.808 | 0 | 0.20 |
| 0.80 | 3.260 | 3 | | 1e-5 | 13.437 | 0 | 0.02 |
| 0.85 | 8.094 | 0 | | | | | |

Relative 0.70 returns twelve times as many sites as relative 0.80 — 36 against 3 — and 0.85 returns
none, so a 0.15 move along a scale with no units costs the whole result. The two conventions do not
line up either: relative 0.80 and `1e-3` both return 3 here, but relative 0.70 returns 36 where no
p-value in range returns more than 3. `threshold_balanced()` is 0.489 on this matrix and
`threshold_patser()` 12.773 — the first looser than relative 0.75, the second stricter than `1e-4`,
so those two are not interchangeable with either column either.

These counts are observations, not invariants. The curators can reversion `MA0139`, and a hit count
is a property of the matrix version and the release as much as of the cutoff — so a mismatch here
is drift to re-take, not a bug. What the block asserts instead is the shape that must hold whatever
the curators do: that hits fall as the cutoff rises, that a zero count empties a relative scan at
the default pseudocount, and that relative 0.80 lands on a different stringency for each motif.

### Relative scores do not transfer between motifs

The denominator is `pssm.max - pssm.min`, and `pssm.min` is a sum over every position of that
position's rarest base. So it is set by the matrix's width and by how many of its cells happened to
record zero observations — both properties of the experiment the curators aligned, not of how
specific the factor is, and neither a quantity anyone intends to hold constant across a motif set.
The 18-bp TP53 matrix reaches `pssm.min` −100.222 and the 8-bp NFYA matrix −39.646 on that count
alone. Converting each motif's
relative-0.80 cutoff back to its false-positive rate puts the four on one scale:

| TF | matrix | width | `pssm.min` | relative 0.80 cutoff | that cutoff's p-value |
|---|---|---|---|---|---|
| CTCF | `MA0139.2` | 15 | −74.082 | 3.260 | 8.9e-4 |
| TP53 | `MA0106.3` | 18 | −100.222 | 2.664 | 2.6e-4 |
| NFYA | `MA0060.4` | 8 | −39.646 | 3.651 | 2.5e-3 |
| YY1 | `MA0095.2` | 12 | −78.107 | −0.349 | 1.9e-3 |

One "relative 0.80" is `2.6e-4` for TP53 and `2.5e-3` for NFYA: a tenfold spread in false-positive
rate, with the short 8-bp NFYA motif the loosest because a short matrix carries less information,
so the same fraction of its range is a weaker constraint. A pipeline applying one relative cutoff
across a motif set is therefore silently inconsistent, and in a direction that tracks motif width.

Do not express that spread as a ratio of the cutoffs themselves. They straddle zero here — YY1's is
−0.349, meaning relative 0.80 on that matrix admits windows the background model likes better than
the motif does — so a fold change over them is meaningless. The honest statement is a span, 4.00
log2-odds units, or the p-values above. The sign is not stable either: YY1's relative-0.80 cutoff
is negative at `pseudocounts` 0.25 and 0.5 and positive at 1.0 and above.

The same pseudocount dependence shows up in the hit counts, and only on one of the two conventions:

| `pseudocounts` | relative 0.70 / 0.75 / 0.80 / 0.85 | p 1e-3 / 1e-4 / 1e-5 |
|---|---|---|
| 0.25 | 45 / 11 / 3 / 0 | 3 / 0 / 0 |
| 0.5 | 36 / 10 / 3 / 0 | 3 / 0 / 0 |
| 1.0 | 30 / 10 / 1 / 0 | 3 / 0 / 0 |

The relative column moves by 15 hits at its loosest cutoff on a parameter nobody reports. The
p-value column does not move at all, because the FPR threshold is recomputed against whatever PSSM
the pseudocount produced.

### What to do instead

**Scan at a p-value, and report the p-value rather than a relative score.** `threshold_fpr(1e-4)`
is a claim another scan can reproduce and another motif can be held to; "relative 0.8" is not.
Three costs, all real:

- **It needs a background model, and the default is wrong for a genome.** Biopython's default
  background is uniform 0.25 per base. Real sequence is not, and the mismatch pushes hits towards
  the motifs that match local composition. Set `background` from the sequence being scanned where
  composition varies across it.
- **The distribution is discretised, and computing it costs time.**
  `pssm.distribution(precision=10**4)` approximates; a coarser precision moves the threshold and a
  finer one is slower. It is computed once per motif, so the cost is per motif set, not per
  sequence — do not put it inside a per-sequence loop.
- **A p-value is per position and per strand, so it is not a site count.** At `1e-3` over 986
  windows on two strands you expect about 2 hits by chance, and this region returns 3 — that cutoff
  finds nothing here the background does not already explain. Genome-wide, go to `1e-5` or below or
  add an explicit FDR step, and use `encode` peaks to ask which surviving hits are actually
  occupied.

Where you must consume someone else's relative-score cutoff, convert it: build the PSSM with the
pseudocount they used, map their relative value to an absolute score, and read that score's
false-positive rate off the distribution — the last column of the table above is exactly that
conversion.

```python
import json, math, urllib.request
from Bio import motifs
from Bio.Seq import Seq

UA = {"User-Agent": "heurekaskills-registry-check"}
CHROM, START, END = "chr8", 127_735_434, 127_736_434     # hg38, 0-based half-open: 1,000 bp
PSEUDO = 0.5                       # state it: Biopython's default of 0.0 is the trap below
RELATIVE = (0.70, 0.75, 0.80, 0.85)
PVALUES = (1e-3, 1e-4, 1e-5)
PINNED = [("CTCF", "MA0139.2"), ("TP53", "MA0106.3"),    # versioned: a bare base id drifts
          ("NFYA", "MA0060.4"), ("YY1", "MA0095.2")]

# Not `assert`: `python -O` and PYTHONOPTIMIZE=1 strip every assert statement, and a block
# whose checks have all been stripped still prints its last line and exits 0. EXPECTED makes
# a run that completed none of these checks, or only some, visible in that line.
EXPECTED = 9
ran, failed = 0, []

def ok(cond, msg):
    global ran
    ran += 1
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        failed.append(msg)

def get_json(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r:
        return json.loads(r.read())

def pssm_for(matrix_id, pseudocounts=PSEUDO):
    rec = get_json(f"https://jaspar.elixir.no/api/v1/matrix/{matrix_id}/?format=json")
    if not (rec.get("matrix_id") == matrix_id):       # a removed id 404s; re-pin, do not guess
        raise AssertionError(("re-pin: asked for", matrix_id, "got", rec.get("matrix_id")))
    m = motifs.Motif(alphabet="ACGT", counts=rec["pfm"])
    m.pseudocounts = pseudocounts
    return rec, m

def hits(pssm, seq, threshold):
    return len(list(pssm.search(seq, threshold=threshold, both=True)))   # both strands

def fpr_of(dist, score):           # invert threshold_fpr; it has no inverse of its own
    lo, hi = 1e-9, 0.5
    for _ in range(40):
        mid = math.sqrt(lo * hi)
        lo, hi = (mid, hi) if dist.threshold_fpr(mid) > score else (lo, mid)
    return math.sqrt(lo * hi)

# --- the sequence, from the build and the coordinates named above
d = get_json(f"https://api.genome.ucsc.edu/getData/sequence?genome=hg38;chrom={CHROM};start={START};end={END}")
seq = Seq(d["dna"].upper())
ok(len(seq) == END - START, f"the region arrived at the length asked for ({len(seq)} bp)")

rec, m = pssm_for("MA0139.2")
pssm, w = m.pssm, len(m)
print(f"\n{rec['matrix_id']} {rec['name']}, {w} bp | {CHROM}:{START:,}-{END:,} hg38, {len(seq)} bp"
      f" | pseudocounts {PSEUDO}")
print(f"pssm.min {pssm.min:.3f}  pssm.max {pssm.max:.3f}  range {pssm.max - pssm.min:.3f}")

# --- the accept case first: with an explicit pseudocount the scale is defined and the scan runs
windows = len(pssm.calculate(seq))
ok(math.isfinite(pssm.min) and math.isfinite(pssm.max) and windows == len(seq) - w + 1,
   f"an explicit pseudocount gives a finite range, and the scan really scored {windows} windows")

# --- relative score
rel_cut = {r: pssm.min + r * (pssm.max - pssm.min) for r in RELATIVE}
rel_hits = {r: hits(pssm, seq, rel_cut[r]) for r in RELATIVE}
print("\nrelative  abs cutoff   hits")
for r in RELATIVE:
    print(f"  {r:.2f}    {rel_cut[r]:9.3f} {rel_hits[r]:6d}")
ok(all(rel_hits[a] >= rel_hits[b] for a, b in zip(RELATIVE, RELATIVE[1:])),
   "hit counts are non-increasing as the relative cutoff rises")

# --- p-value
dist = pssm.distribution(background=m.background, precision=10**4)
pv_cut = {p: dist.threshold_fpr(p) for p in PVALUES}
pv_hits = {p: hits(pssm, seq, pv_cut[p]) for p in PVALUES}
print("\np-value   abs cutoff   hits   expected by chance")
for p in PVALUES:
    print(f"  {p:.0e}  {pv_cut[p]:9.3f} {pv_hits[p]:6d}   {2 * windows * p:18.2f}")
print(f"threshold_balanced {dist.threshold_balanced():.3f} | threshold_patser {dist.threshold_patser():.3f}")
ok(all(pv_hits[a] >= pv_hits[b] for a, b in zip(PVALUES, PVALUES[1:])),
   "hit counts are non-increasing as the p-value falls")

# --- the trap: the default pseudocount of 0.0 makes the relative scale undefined
_, m0 = pssm_for("MA0139.2", pseudocounts=0.0)
p0 = m0.pssm
has_zero = any(c == 0 for row in rec["pfm"].values() for c in row)
print(f"\npseudocounts 0.0 -> pssm.min {p0.min} (matrix holds a zero count: {has_zero})")
ok(not has_zero or math.isinf(p0.min),
   "a zero count sends pssm.min to -inf at Biopython's default pseudocounts of 0.0")
t0 = p0.min + 0.80 * (p0.max - p0.min)
silent = hits(p0, seq, t0)
print(f"  relative-0.80 threshold computes to {t0} -> {silent} hits, no exception raised")
ok(not has_zero or (math.isnan(t0) and silent == 0),
   "and the relative threshold is nan, so the scan returns 0 hits and raises nothing")

# --- the relative scale is not comparable between motifs
print("\nrelative 0.80 per motif          abs cutoff   = p-value")
cuts, fprs = [], []
for name, mid in PINNED:
    _, mm = pssm_for(mid)
    pm = mm.pssm
    cut = pm.min + 0.80 * (pm.max - pm.min)
    f = fpr_of(pm.distribution(background=mm.background, precision=10**4), cut)
    cuts.append(cut); fprs.append(f)
    print(f"  {name:5s} {mid:10s} {len(mm):2d} bp     {cut:9.3f}   {f:.2e}")
print(f"  cutoffs span {min(cuts):.3f} to {max(cuts):.3f} = {max(cuts) - min(cuts):.2f} log2-odds units"
      f" (straddle zero: {min(cuts) < 0 < max(cuts)})")
print(f"  the same 'relative 0.80' is p {min(fprs):.1e} for one motif and p {max(fprs):.1e} for another"
      f" = {max(fprs) / min(fprs):.0f}-fold in false-positive rate")
ok(len({round(c, 6) for c in cuts}) > 1,
   "relative 0.80 maps to a different absolute cutoff for each motif")
ok(max(fprs) / min(fprs) > 2,
   "and to a materially different false-positive rate, so the stringency itself differs")

# --- and it is not reproducible for one motif without stating the pseudocount
print("\npseudocount   rel 0.70/0.75/0.80/0.85      p 1e-3/1e-4/1e-5")
rel_by_pc, pv_by_pc = {}, {}
for pc in (0.25, 0.5, 1.0):
    _, mp = pssm_for("MA0139.2", pseudocounts=pc)
    pp = mp.pssm
    rel_by_pc[pc] = [hits(pp, seq, pp.min + r * (pp.max - pp.min)) for r in RELATIVE]
    dp = pp.distribution(background=mp.background, precision=10**4)
    pv_by_pc[pc] = [hits(pp, seq, dp.threshold_fpr(p)) for p in PVALUES]
    print(f"  {pc:<11} {str(rel_by_pc[pc]):<28} {pv_by_pc[pc]}")
spread_rel = max(v[0] for v in rel_by_pc.values()) - min(v[0] for v in rel_by_pc.values())
spread_pv = max(v[0] for v in pv_by_pc.values()) - min(v[0] for v in pv_by_pc.values())
print(f"  spread at the loosest cutoff: relative {spread_rel} hits, p-value {spread_pv} hits")
ok(spread_rel > spread_pv,
   "the relative hit count moves with the pseudocount more than the p-value hit count does")

print(f"\n{ran - len(failed)} of {ran} checks passed, {EXPECTED} expected")
if failed or ran != EXPECTED:
    raise SystemExit(f"FAILED: {len(failed)} failed, {ran} of {EXPECTED} ran")
print("OK")
```

The last line is the one to read: `9 of 9 checks passed, 9 expected` and exit 0. A block whose
checks were stripped, or that stopped early, prints a smaller `ran` against the same `EXPECTED` and
exits non-zero.

## Get the files

Downloads one release's CORE files and database dump, records a SHA-256 manifest, loads the dump, and
writes a matrix × UniProt table keyed on the versioned id. Pass the release year; it ran for `2026`
and `2024`.

```python
import csv, gzip, hashlib, json, os, sqlite3, sys, urllib.request
from collections import Counter

REL = sys.argv[1] if len(sys.argv) > 1 else "2026"      # the release year you pin
OUT = f"Data/jaspar/{REL}"
SITE = "https://jaspar.elixir.no"
WANT = [
    f"download/data/{REL}/CORE/JASPAR{REL}_CORE_redundant_pfms_jaspar.txt",
    f"download/data/{REL}/CORE/JASPAR{REL}_CORE_non-redundant_pfms_jaspar.txt",
    f"download/data/{REL}/CORE/JASPAR{REL}_CORE_vertebrates_non-redundant_pfms_meme.txt",
    f"download/database/JASPAR{REL}.sql.gz",
]
os.makedirs(OUT, exist_ok=True)

manifest = []
for path in WANT:
    dest = os.path.join(OUT, path.rsplit("/", 1)[1])
    with urllib.request.urlopen(f"{SITE}/{path}", timeout=300) as r:
        body = r.read()
        modified = r.headers.get("Last-Modified")
    open(dest, "wb").write(body)
    manifest.append({"url": f"{SITE}/{path}", "path": dest, "bytes": len(body),
                     "sha256": hashlib.sha256(body).hexdigest(), "last_modified": modified})
    print(f"{len(body):>10,}  {dest}")

# the SQL dump is SQLite syntax: load it, then export one row per matrix x protein
db_path = os.path.join(OUT, f"JASPAR{REL}.sqlite")
if os.path.exists(db_path):
    os.remove(db_path)
db = sqlite3.connect(db_path)
db.executescript(gzip.open(os.path.join(OUT, f"JASPAR{REL}.sql.gz"), "rt", encoding="utf-8").read())
db.commit()
rows = db.execute("""
    SELECT m.BASE_ID || '.' || m.VERSION, m.BASE_ID, m.VERSION, m.COLLECTION, m.NAME,
           NULLIF(p.ACC, ''),
           CASE WHEN p.ACC IS NULL THEN 'absent' WHEN p.ACC = '' THEN 'empty' ELSE 'accession' END,
           (SELECT group_concat(TAX_ID, ',') FROM MATRIX_SPECIES s WHERE s.ID = m.ID),
           m.VERSION = (SELECT MAX(VERSION) FROM MATRIX x WHERE x.BASE_ID = m.BASE_ID)
    FROM MATRIX m LEFT JOIN MATRIX_PROTEIN p ON p.ID = m.ID
    ORDER BY m.BASE_ID, m.VERSION, p.ACC""").fetchall()
tsv = os.path.join(OUT, f"JASPAR{REL}_matrix_uniprot.tsv")
with open(tsv, "w", newline="") as fh:
    w = csv.writer(fh, delimiter="\t")
    w.writerow(["matrix_id", "base_id", "version", "collection", "name", "uniprot",
                "uniprot_status", "tax_ids", "latest"])
    w.writerows(rows)                       # a NULL accession writes an empty cell, never ''
n_matrix = db.execute("SELECT COUNT(*) FROM MATRIX").fetchone()[0]
status = Counter(r[6] for r in rows)
print(f"{len(rows):,} rows for {n_matrix:,} matrices -> {tsv}")
print("  uniprot_status:", dict(status), "- join on rows where it is 'accession'")

json.dump({"jaspar_release": REL, "files": manifest, "matrices_in_sql": n_matrix},
          open(os.path.join(OUT, "manifest.json"), "w"), indent=2)
```

On 2026-11-24, `2026`: four files (1.59 MB, 818 kB, 552 kB, 2.23 MB), `6,573 rows for 5,935
matrices`, of which 6,279 carry an accession, 262 are `empty` and 32 `absent`. `2024`: `5,591 rows
for 5,278 matrices`, 5,292 / 260 / 39. The dump covers CORE and UNVALIDATED; filter
`collection` in the TSV. `uniprot_status` separates the two kinds of non-answer the page warns
about — `empty` (an `ACC = ''` row) and `absent` (no protein row at all) — and both leave `uniprot`
blank, so join only on `uniprot_status = 'accession'`.

Other files on the downloads page, same year-stamped layout: per-taxon CORE cuts
(`JASPAR2026_CORE_<taxon>_{redundant,non-redundant}_pfms_{jaspar,meme,transfac}.txt`, also `.zip`),
UNVALIDATED under `collections/`, binding sites `sites.tar.gz` (300 MB) and `bed.tar.gz` (298 MB),
`centrality.tar.gz` (90 MB), and all logos as `download/data/all/sequence_logos_svg.tar.gz` (262 MB).
There is no TFFM tarball under this path (see below); the dump's `TFFM` table is the TFFM route.

## What does not work

| what | what happens | instead |
|---|---|---|
| `release=2024`, `release=1999`, any year but 2020/2022, on API routes | silently returns 2026 data | pin with the year-stamped files and dump |
| `release=2020` on API routes | HTTP `500` with an HTML body | only `release=2022` really pins |
| `page_size` above 1000 | 1,000 rows, no warning | walk `next`, assert against `count` |
| a bare base id, `matrix/MA0106/` | 200, newest version today | always store `BASE.VERSION` |
| `matrix/` without `collection=` | CORE and UNVALIDATED mixed | `collection=CORE` |
| `search=<UniProt accession>` on the list | 0 hits | the dump's `MATRIX_PROTEIN`, or per-matrix `uniprot_ids` |
| `sites/{matrix_id}/` | 200 with every field `null` for all 5 matrices tried | `sites.tar.gz` / `bed.tar.gz` |
| `?format=bed` on a matrix | `404` | the bed tarball |
| `download/data/2026/TFFM_table.csv` and `TFFM.tar.gz`, both linked from the downloads page | `404` (the 404 page is 32 kB, so check the status, not the size) | the `TFFM` table in the database dump — the only working route |
| `jaspar`-format text for exact counts | rounded to integers for 275 matrices | API `pfm` or the dump's `MATRIX_DATA` |
| a removed id such as `MA0553.1` | `404` | `matrix-history/?base_id=MA0553` |
| a relative-score threshold at Biopython's default `pseudocounts = 0.0` | `pssm.min` is `-inf`, the threshold is `nan`, the scan returns 0 hits and raises nothing — for the 1,660 of 2,633 CORE non-redundant matrices holding a zero count | set `pseudocounts` explicitly, and threshold on a p-value |
| one relative-score cutoff across a motif set | a different false-positive rate per motif, tenfold across four | `threshold_fpr`, which means the same thing on every matrix |

## Try it

**Data.** JASPAR 2026 (CC BY 4.0) from `jaspar.elixir.no`: the CORE redundant and non-redundant PFM
files, the UNVALIDATED non-redundant file, the 2.2 MB database dump, and live API calls. No account.
Confirmed reachable 2026-12-26. The scanning section above additionally reads one 1 kb hg38 region
from the UCSC sequence API (`api.genome.ucsc.edu`, no account, reference sequence freely
redistributable); it is declared in `datasets:` so the nightly reachability sweep covers it, but
`## Try it` itself does not fetch it and needs no Biopython.

**Run.** In a fresh directory; standard library only; about 3–4 minutes, most of it the API's
1,000-row page.

```python
import gzip, json, os, sqlite3, urllib.error, urllib.request
from collections import defaultdict

REL = "2026"
SITE = "https://jaspar.elixir.no"
API = f"{SITE}/api/v1"
FILES = {
    "core_all": f"{SITE}/download/data/{REL}/CORE/JASPAR{REL}_CORE_redundant_pfms_jaspar.txt",
    "core_nr": f"{SITE}/download/data/{REL}/CORE/JASPAR{REL}_CORE_non-redundant_pfms_jaspar.txt",
    "unval_nr": f"{SITE}/download/data/{REL}/collections/JASPAR{REL}_UNVALIDATED_non-redundant_pfms_jaspar.txt",
    "sql": f"{SITE}/download/database/JASPAR{REL}.sql.gz",
}

def get(url):
    try:
        with urllib.request.urlopen(url, timeout=300) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()

def api(path, **p):
    q = "&".join(f"{k}={v}" for k, v in {"format": "json", **p}.items())
    code, body = get(f"{API}/{path}?{q}")
    return code, json.loads(body)

def fetch(url):
    name = url.rsplit("/", 1)[1]
    if not os.path.exists(name):
        code, body = get(url)
        if not (code == 200): raise AssertionError((url, code))
        open(name, "wb").write(body)
    return name

def read_jaspar(path):                       # {matrix_id: (name, {base: [counts]})}
    out, cur = {}, None
    for line in open(path, encoding="utf-8"):
        if line.startswith(">"):
            mid, name = line[1:].rstrip("\n").split("\t")
            cur = out[mid] = (name, {})
        elif line.strip():
            base, rest = line.split("[")
            cur[1][base.strip()] = [float(x) for x in rest.split("]")[0].split()]
    return out

# 1. release files: ids are versioned, non-redundant = highest version of every base id
core_all = read_jaspar(fetch(FILES["core_all"]))
core_nr = read_jaspar(fetch(FILES["core_nr"]))
unval_nr = read_jaspar(fetch(FILES["unval_nr"]))
top = {}
for mid in core_all:
    b, v = mid.split(".")
    top[b] = max(top.get(b, 0), int(v))
if not (set(core_nr) == {f"{b}.{v}" for b, v in top.items()}): raise AssertionError
if not (all(m.startswith("MA") for m in core_all) and all(m.startswith("UN") for m in unval_nr)):
    raise AssertionError
print(f"JASPAR {REL} files: CORE {len(core_all)} matrices / {len(core_nr)} base ids; UNVALIDATED nr {len(unval_nr)}")

# 2. the REST API serves the newest release only; page_size is capped at 1000
code, rel = api("releases/")
print("API newest release:", rel["results"][0]["year"], "| total", rel["count"])
code, d = api("matrix/", collection="CORE", page_size=5000)
if not (d["count"] == len(core_all) and len(d["results"]) == 1000 and d["next"]): raise AssertionError
code, d24 = api("matrix/", collection="CORE", release=2024, page_size=1)
if not (d24["count"] == len(core_all)): raise AssertionError          # release=2024 is silently ignored
code, _ = get(f"{API}/matrix/?format=json&collection=CORE&release=2020&page_size=1")
if not (code == 500): raise AssertionError                            # the one other year the docs name errors
code, d22 = api("matrix/", collection="CORE", release=2022, page_size=1)
if not (d22["count"] < len(core_all)): raise AssertionError           # release=2022 is the one that really pins
print("release= : 2022 pins at", d22["count"], "| 2024 ignored | 2020 is a 500")
code, dall = api("matrix/", page_size=1)
print("API matrix count: CORE", d["count"], "| no collection filter", dall["count"], "(CORE + UNVALIDATED)")

# 3. a bare base id resolves to whatever is newest today
code, bare = api("matrix/MA0106/")
if not (bare["matrix_id"] in core_nr and bare["matrix_id"].startswith("MA0106.")): raise AssertionError
print("MA0106 ->", bare["matrix_id"])

# 4. API counts equal the release file for the same versioned id
for mid in ["MA0106.3", "MA0002.1", "MA0001.1", next(iter(unval_nr))]:
    code, m = api(f"matrix/{mid}/")
    src = core_all.get(mid) or unval_nr[mid]
    if not (code == 200 and m["pfm"] == src[1]): raise AssertionError(mid)
code, m = api("matrix/MA1153.1/")                  # fractional counts: the text file rounds them
if not (m["pfm"]["A"][0] == 88.235 and core_all["MA1153.1"][1]["A"][0] == 88.0): raise AssertionError

# 5. UniProt joins from the SQL dump (SQLite syntax, loads with the standard library)
sql_gz = fetch(FILES["sql"])                  # download before touching the db path
if not os.path.exists("jaspar.sqlite"):
    part = "jaspar.sqlite.part"               # a half-loaded db must not take the real name
    if os.path.exists(part):
        os.remove(part)
    loading = sqlite3.connect(part)
    loading.executescript(gzip.open(sql_gz, "rt", encoding="utf-8").read())
    loading.commit()
    loading.close()
    os.replace(part, "jaspar.sqlite")
db = sqlite3.connect("jaspar.sqlite")
acc = defaultdict(set)
for b, v, a in db.execute("SELECT m.BASE_ID, m.VERSION, p.ACC FROM MATRIX m JOIN MATRIX_PROTEIN p ON p.ID = m.ID"):
    if a:                                     # empty-string accessions exist; drop them
        acc[a].add(f"{b}.{v}")
empty = db.execute("SELECT COUNT(DISTINCT ID) FROM MATRIX_PROTEIN WHERE ACC = ''").fetchone()[0]
none = db.execute("SELECT COUNT(*) FROM MATRIX m WHERE NOT EXISTS "
                  "(SELECT 1 FROM MATRIX_PROTEIN p WHERE p.ID = m.ID)").fetchone()[0]
if not (db.execute("SELECT COUNT(*) FROM MATRIX").fetchone()[0] == dall["count"]): raise AssertionError
print("matrices with an empty-string accession", empty, "| with no protein row", none)

human_runx1 = acc["Q01196"]                    # RUNX1, human
by_name = [m for m, (n, _) in core_nr.items() if n.upper() == "RUNX1"]
by_name_acc = {a for a, ms in acc.items() if set(by_name) & ms}
print("Q01196 ->", sorted(human_runx1), "| name RUNX1 in nr ->", by_name, "->", sorted(by_name_acc))
if not (human_runx1 == {"MA0002.1"} and "Q01196" not in by_name_acc): raise AssertionError
if not (acc["P04637"] & set(core_nr) == {"MA0106.3"}): raise AssertionError

# 6. API latest-per-species is not the non-redundant file
code, hs = api("matrix/", collection="CORE", tax_id=9606, version="latest", page_size=1000)
ids = {r["matrix_id"] for r in hs["results"]}
if not (hs["count"] == len(ids) and "MA0002.1" in ids - set(core_nr)): raise AssertionError
print("API human latest", len(ids), "| of which superseded in the release file", len(ids - set(core_nr)))

# 7. removed ids: 404 from the API, listed by matrix-history
code, _ = api("matrix/MA0553.1/")
if not (code == 404): raise AssertionError
code, rm = api("matrix-history/", release=REL, change_status="removed", page_size=1000)
if not ("MA0553.1" in {r["matrix_id"] for r in rm["results"]}): raise AssertionError
print("removed in", REL, ":", rm["count"], "| MA0553.1 -> 404")
```

**Expect.**

*Invariants* — an assertion failing here means the skill is wrong: the non-redundant file is exactly
the highest version of each base id; CORE ids start `MA`, UNVALIDATED `UN`; the API caps a page at
1,000 rows, ignores `release=2024`, errors on `release=2020` and pins on `release=2022`; a bare base
id resolves to a version in the non-redundant
file; API `pfm` equals the file for integer matrices and keeps the fraction the file rounds
(`MA1153.1`); the dump holds every matrix the API lists; in the 2026 dump human RUNX1 `Q01196` is
only on `MA0002.1` and a name lookup of `RUNX1` in the non-redundant file reaches a matrix without
it; the API's human-latest list contains `MA0002.1`, which the release file supersedes; `MA0553.1`
is `404` and listed as removed.

*Observed* on 2026-11-24, JASPAR 2026 — a mismatch is drift to investigate:

```
JASPAR 2026 files: CORE 4572 matrices / 2633 base ids; UNVALIDATED nr 1031
API newest release: 2026 | total 11
release= : 2022 pins at 2430 | 2024 ignored | 2020 is a 500
API matrix count: CORE 4572 | no collection filter 5935 (CORE + UNVALIDATED)
MA0106 -> MA0106.3
matrices with an empty-string accession 262 | with no protein row 32
Q01196 -> ['MA0002.1'] | name RUNX1 in nr -> ['MA0002.3'] -> ['Q03347']
API human latest 892 | of which superseded in the release file 35
removed in 2026 : 64 | MA0553.1 -> 404
```

When the next release ships, the API moves to it while `REL` stays 2026, so the assertions that
compare the live API with the pinned files (steps 2, 3 and 5) will fail. That failure is the
signal: re-pin `REL` to the new year and re-take the observed values.

## Sources

- JASPAR — https://jaspar.elixir.no/ ; downloads — https://jaspar.elixir.no/downloads/ ; REST API
  docs — https://jaspar.elixir.no/api/v1/docs/ ; licence — https://jaspar.elixir.no/about/
- Ovek Baydar et al. (2026) JASPAR 2026: expansion of transcription factor binding profiles and
  integration of deep learning models. *Nucleic Acids Research* 54, D184–D193 — PMID 41325984
- Rauluseviciute et al. (2024) JASPAR 2024: 20th anniversary of the open-access database of
  transcription factor binding profiles. *Nucleic Acids Research* 52, D174–D182 — PMID 37962376

Cite the release by year and its paper, e.g. "JASPAR 2026 CORE non-redundant, downloaded 2026-11-24".
