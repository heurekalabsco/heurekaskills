---
name: dfam
description: Query Dfam 4.0 — the open CC0 database of transposable element and interspersed repeat families — by accession, name, clade or TE class; pull profile HMMs and consensus sequences; and list the repeats annotated in a genome interval as BED. Covers the nrph redundancy filter, model-oriented coordinates on the minus strand, and the curated DF versus de novo DR split.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [transposable-elements, repeats, repeatmasker, profile-hmm, genome-annotation]
covers: [transposable element, TE, repeat, interspersed repeat, repeat masking, repeat annotation, SINE, LINE, LTR, ERV, Alu, AluY, MIR, L1, DNA transposon, Mariner, satellite, consensus sequence, profile HMM, nhmmer, RepeatMasker, RepeatModeler, Repbase, FamDB, human, mouse, zebrafish, fruit fly, hg38, mm10]
papers: [PMID:23203985, PMID:26612867, PMID:33436076, PMID:42343465]
access: [open]
datasets: [https://dfam.org/api/version, https://dfam.org/api/families/DF000000001, 'https://dfam.org/api/annotations?assembly=hg38&chrom=chr1&start=1000000&end=1010000&nrph=true', https://www.dfam.org/releases/current/families/Dfam-RepeatMasker.lib.gz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-20
  against: Dfam release 4.0 (May 2026) served by API 6.0.0 — current release tree — Python 3.13.18 stdlib urllib and json — curl 8.5.0
  executed: 8
  unverified: 0
---
# Dfam — transposable element and repeat families

Dfam is the community database of **transposable element and interspersed repeat
families**: curated seed alignments, profile HMMs, consensus sequences, and
precomputed genome annotations for a few hundred assemblies. This skill is about
**querying it** — resolving a family, finding the families relevant to a clade, and
getting the repeat annotations for a genomic interval in a form you can mask with.

Repeat annotation is a load-bearing step that is easy to skip. Roughly half of the
human genome is repetitive, and unmasked transposable elements produce spurious
alignments, inflated variant and CNV calls, and enhancer hits that are really Alu
copies. The window used in this page's examples is 51% repeat by Dfam's own
non-redundant annotation.

**Nothing to obtain.** No API key, no account, no registration, no data-use
agreement. The data is CC0 1.0 and the release notes state commercial use is
permitted without asking. That matters here more than usual: the repeat library most
pipelines reach for by default is commercially licensed, and Dfam is the open
alternative with a clean chain. Repbase and Dfam are being unified into one fully
open framework, with Repbase released under CC0 and its curation team joining Dfam
(Kojima et al. 2026).

Two base URLs, and they are not interchangeable:

| what | where |
|---|---|
| REST API | `https://dfam.org/api` |
| release files | `https://www.dfam.org/releases/current/` |

## What is in Dfam, and what "a family" means

The split between **curated** and **de novo** families is the first thing to get
right, because it is a 250-fold difference in count and a large difference in what
you can trust.

- **DF accessions** are curated: a reviewed seed alignment, a classification, an
  author list, literature citations.
- **DR accessions** are uncurated, produced by de novo tools such as RepeatModeler
  and contributed per species. They are useful and they are not reviewed.

```bash
curl -s "https://dfam.org/api/version"
```

```
{"major":"6","minor":"0","bugfix":"0","dfam_version":"4.0","total_families":7627638,"curated_families":30621,"species":6130,"release_date":"May 2026"}
```

Read that as: of 7,627,638 families, 30,621 are curated. **`/families` excludes DR
records unless you pass `include_raw=true`** — the default is the curated view, which
is usually what you want and is never what the headline count describes.

## Look up one family

```bash
curl -s "https://dfam.org/api/families/DF000000001" | python3 -c '
import json, sys
f = json.load(sys.stdin)
print("accession     ", f["accession"], "version", f["version"])
print("name / title  ", f["name"], "|", f["title"])
print("type / subtype", f["repeat_type_name"], "/", f["repeat_subtype_name"])
print("model length  ", f["length"], "bp; consensus", len(f["consensus_sequence"]), "bp")
print("classification", f["classification"])
print("most specific clade")
print("   ", f["clades"][0].split(";")[-1])
print("curation state", f["curation_state_name"])
print("description   ", f["description"])
print("citations     ", [c.get("pmid") for c in f["citations"]])
'
```

```
accession      DF000000001 version 4
name / title   MIR | MIR (Mammalian-wide Interspersed Repeat)
type / subtype SINE / MIR
model length   262 bp; consensus 262 bp
classification root;Interspersed_Repeat;Transposable_Element;Class_I_Retrotransposition;LINE-dependent_Retroposon;SINE;tRNA_Promoter;MIR-core;L2-end
most specific clade
    Mammalia
curation state Released
description    MIR is a pan-mammalian SINE with a 5' end derived from a tRNA, a central deeply-conserved CORE region [5], and a 3' terminal ~55bp related to an L2 LINE.
citations      [2825773, 2536922, 7870583, 7870595, 10772856]
```

`classification` is a `;`-delimited lineage from `root`, and `clades` is a
`;`-delimited NCBI taxonomy lineage — the **last** element of a clade string is the
most specific node, not the first. Non-TE entries exist on purpose (satellites, and
decoys that stop noncoding RNA genes being called transposons), so a family whose
classification does not pass through `Transposable_Element` is not a bug.

## Find families

`/families` is the search endpoint. It returns `total_count` plus a page of
`results`, and it pages with `start` and `limit`.

```python
import json, urllib.parse, urllib.request

def families(**params):
    qs = urllib.parse.urlencode(params, quote_via=urllib.parse.quote)
    with urllib.request.urlopen(
            f"https://dfam.org/api/families?{qs}", timeout=120) as r:
        return json.loads(r.read())

def show(label, **params):
    d = families(limit=5, **params)
    print(f"{label}: {d['total_count']} families")
    for f in d["results"][:5]:
        print(f"   {f['accession']}  {f['name']:<16} {f['repeat_type_name'] or '-':<12}"
              f" {f['length']:>6} bp")

# by name, by accession or name fragment, by free text
show("name_prefix=AluY", name_prefix="AluY")
show("keywords=Mariner", keywords="Mariner")

# by TE type, as RepeatMasker understands it
show("type=LTR in human", clade="9606", clade_relatives="ancestors", type="LTR")

# by classification lineage -- sub-classifications are included
show("classification=...;SINE",
     classification="root;Interspersed_Repeat;Transposable_Element;"
                    "Class_I_Retrotransposition;LINE-dependent_Retroposon;SINE",
     clade="9606", clade_relatives="ancestors")
```

```
name_prefix=AluY: 21 families
   DF000000002  AluY             SINE            311 bp
   DF000000053  AluYa5           SINE            311 bp
   DF000000054  AluYa8           SINE            310 bp
   DF000000055  AluYb8           SINE            318 bp
   DF000000056  AluYb9           SINE            318 bp
keywords=Mariner: 167 families
   DF000000212  HSMAR1           DNA            1287 bp
   DF000000213  HSMAR2           DNA            1302 bp
   DF000000629  MADE1            DNA              80 bp
   DF000000690  MADE2            DNA              80 bp
   DF000000719  MER121           DNA             401 bp
type=LTR in human: 617 families
   DF000000005  THE1A            LTR             355 bp
   DF000000017  Harlequin        LTR            6896 bp
   DF000000114  ERV24B_Prim      LTR            7613 bp
   DF000000115  ERV24_Prim       LTR            7575 bp
   DF000000116  ERV3-16A3_I      LTR            5226 bp
classification=...;SINE: 60 families
   DF000000001  MIR              SINE            262 bp
   DF000000002  AluY             SINE            311 bp
   DF000000003  AluSc            SINE            309 bp
   DF000000007  AluJb            SINE            312 bp
   DF000000016  7SLRNA           SINE            320 bp
```

**`clade` alone means the node, not the lineage.** A family is filed against the
taxon it was defined for, so `clade=9606` returns the families assigned to *Homo
sapiens itself* — 52 of them — and leaves out every mammalian, primate and
vertebrate family that annotates the human genome. `clade_relatives=ancestors`
raises that to 1403. For "which families apply to this species", you almost always
want `ancestors`. `descendants` and `both` are the other options, and `both` on a
high node is a very large query.

`clade` takes an NCBI taxonomy id or a scientific name. **A space must be `%20`,
never `+`** — Dfam rejects `+` as a reserved character with a 400. Python's
`urllib.parse.urlencode` emits `+` by default, which is why the helper above passes
`quote_via=urllib.parse.quote`. Resolve names through `/taxa` first if you are not
sure of the id.

## Repeats in a genomic interval

This is the endpoint most workflows actually want: what Dfam has already annotated
in a region of a published assembly. `/assemblies` lists the 280 assembly ids.

```python
import json, urllib.parse, urllib.request

def annotations(assembly, chrom, start, end, nrph=True, family=None):
    if end - start > 1_000_000:
        raise ValueError("Dfam caps a request at end - start <= 1,000,000")
    p = {"assembly": assembly, "chrom": chrom, "start": start, "end": end,
         "nrph": "true" if nrph else "false"}
    if family:
        p["family"] = family
    qs = urllib.parse.urlencode(p, quote_via=urllib.parse.quote)
    with urllib.request.urlopen(
            f"https://dfam.org/api/annotations?{qs}", timeout=120) as r:
        return json.loads(r.read())

def to_bed(hits):
    """Dfam gives model-oriented coordinates, 1-based and fully closed.
    BED is 0-based, half-open, and always low-to-high."""
    rows = []
    for h in hits:
        lo, hi = sorted((h["seq_start"], h["seq_end"]))
        rows.append((h["sequence"], lo - 1, hi, h["query"], h["bit_score"], h["strand"],
                     h["accession"], h["type"] or "."))
    return sorted(rows, key=lambda r: r[1])

d = annotations("hg38", "chr1", 1_000_000, 1_010_000)
bed = to_bed(d["hits"])

with open("dfam_chr1_1.0-1.01Mb.bed", "w") as fh:
    for r in bed:
        fh.write("\t".join(str(x) for x in r) + "\n")

print(f"{len(bed)} non-redundant repeat annotations")
for r in bed[:6]:
    print("  ", "\t".join(str(x) for x in r))

covered = sum(hi - lo for _, lo, hi, *_ in bed)
print(f"\nrepeat-masked bases in the window: {covered} "
      f"({covered / 10_000:.0%} of 10,000 bp)")

by_type = {}
for r in bed:
    by_type[r[7]] = by_type.get(r[7], 0) + 1
print("by TE type:", dict(sorted(by_type.items(), key=lambda kv: -kv[1])))
```

```
19 non-redundant repeat annotations
   chr1	1002179	1002324	FLAM_C	108.8	-	DF000000144	SINE
   chr1	1002343	1002434	MIR1_Amn	20.5	+	DF000001253	SINE
   chr1	1002409	1002629	AluSx3	210.3	-	DF000000049	SINE
   chr1	1002419	1002735	SVA_B	122.2	+	DF000001068	Retroposon
   chr1	1002631	1002941	AluSp	330.3	-	DF000000042	SINE
   chr1	1003376	1003647	MLT1G3	80.2	+	DF000001013	LTR

repeat-masked bases in the window: 5077 (51% of 10,000 bp)
by TE type: {'SINE': 9, 'LTR': 4, 'Retroposon': 3, 'LINE': 3}
```

Three things in that block are there because getting them wrong is silent.

**`nrph` is off by default, and the difference is thirty-fold.** The raw hit list is
every profile hit, including many redundant hits of related subfamily models over
the same copy. The same window returns **582** raw hits and **19** non-redundant
ones. Reporting the raw count as "repeats in this region" overstates it by more than
an order of magnitude, and summing raw hit lengths double-counts bases heavily. Use
`nrph=true` for anything you will count, mask or intersect; use the raw list only
when you specifically want to see which subfamily models competed for a copy.

**`seq_start` and `seq_end` are in model orientation.** On the minus strand
`seq_start > seq_end`. `seq_end - seq_start` is then *negative*, and a BED writer
that passes them straight through emits invalid intervals that downstream tools
either reject or silently drop. Sort the pair. `ali_start`/`ali_end` follow the same
convention and mark the aligned portion inside the `seq_*` envelope.

**Hits are returned whole, not clipped to your window.** An annotation that overlaps
the requested range is reported with its real coordinates, so the last hit in this
window ends at 1,010,153. Clip yourself if you need per-window base counts to sum
exactly.

The request is capped at `end - start <= 1,000,000`; anything wider is a 400. A full
1 Mb window is also slow enough to need a generous timeout, so prefer tiling in
100 kb chunks. `family=` restricts the result to one family, which is the cheap way
to ask "where are the AluYa5 copies here".

## Models and consensus sequences

Each family serves its HMM and its consensus directly.

```bash
ACC=DF000000053          # AluYa5

curl -s "https://dfam.org/api/families/$ACC/sequence?format=fasta" -o "$ACC.fa"
curl -s "https://dfam.org/api/families/$ACC/hmm?format=hmm"        -o "$ACC.hmm"

head -2 "$ACC.fa"
echo "consensus bp: $(grep -v '^>' "$ACC.fa" | tr -d '\n' | wc -c)"
grep -E '^(NAME|LENG|CKSUM|GA|TC|STATS)' "$ACC.hmm" | head -8
```

```
>DF000000053.4 AluYa5
GGCCGGGCGCGGTGGCTCACGCCTGTAATCCCAGCACTTTGGGAGGCCGAGGCGGGCGGA
consensus bp: 311
NAME  AluYa5
LENG  311
CKSUM 3378511940
GA    31.83;
TC    31.83;
STATS LOCAL MSV      -10.9956  0.70062
STATS LOCAL VITERBI  -11.9181  0.70062
STATS LOCAL FORWARD   -4.7861  0.70062
```

The FASTA defline carries the accession *with its family version* (`DF000000053.4`),
which is what to record for reproducibility — the bare accession is stable, the model
behind it is not. `GA` is the gathering threshold Dfam uses to call a hit; pass the
HMM to `nhmmer --cut_ga` rather than inventing a bit-score cutoff. `/seed` returns the
seed alignment for a curated family.

## Error paths

```bash
api() { curl -s -o dfam_body.json -w "%{http_code}" "https://dfam.org/api/$1"; }

echo "unknown family   : $(api 'families/DF999999999')  body: $(cat dfam_body.json)"
echo "unknown parameter: $(api 'families?bogus=1')"
cat dfam_body.json; echo
echo "space as '+'     : $(api 'taxa?name=Homo+sapiens')"
cat dfam_body.json; echo
echo "space as %20     : $(api 'taxa?name=Homo%20sapiens')"
echo "window too wide  : $(api 'annotations?assembly=hg38&chrom=chr1&start=1000000&end=2000001')"
cat dfam_body.json; echo
echo "unknown assembly : $(api 'annotations?assembly=notanassembly&chrom=chr1&start=1&end=1000')"
cat dfam_body.json; echo
```

```
unknown family   : 404  body: {}
unknown parameter: 400
{"message":"Unknown query parameter 'bogus'","errors":[{"path":"/query/bogus","message":"Unknown query parameter 'bogus'"}]}
space as '+'     : 400
{"message":"Parameter 'name' must be url encoded. Its value may not contain reserved characters."}
space as %20     : 200
window too wide  : 400
{"message":"Requested range is too long."}
unknown assembly : 404
Assembly notanassembly Not Found
```

Two shapes to handle, and they are not the same shape. A 400 returns JSON with a
`message` and a per-parameter `errors` list. A **404 does not**: a missing family
returns an empty JSON object with no message, and an unknown assembly returns
**plain text**, not JSON at all. Code that calls `response.json()` unconditionally
crashes on the second one. Check the status before parsing, and treat an unknown
query parameter as a typo in your own code rather than something to retry — the API
rejects unrecognised parameters outright instead of ignoring them.

## Get the files

Whole-release files live under `https://www.dfam.org/releases/current/families/`.
Every file has a `.md5` beside it; the server honours HTTP range requests, so
interrupted downloads resume.

```bash
REL=https://www.dfam.org/releases/current/families

# the consensus library RepeatMasker reads, plus its checksum
curl -sO "$REL/Dfam-RepeatMasker.lib.gz"
curl -sO "$REL/Dfam-RepeatMasker.lib.gz.md5"
md5sum -c Dfam-RepeatMasker.lib.gz.md5

echo "bytes: $(wc -c < Dfam-RepeatMasker.lib.gz)"
echo "consensus records: $(zcat Dfam-RepeatMasker.lib.gz | grep -c '^>')"
zcat Dfam-RepeatMasker.lib.gz | grep '^>' | head -3
```

```
Dfam-RepeatMasker.lib.gz: OK
bytes: 15809808
consensus records: 26292
>5S#rRNA @Vertebrata_vertebrates [S:40,50]
>7SLRNA#SINE/Alu @Vertebrata_vertebrates [S:35,40,50,85]
>AmnSINE1#SINE/5S-Deu-L2 @Amniota [S:50,60]
```

Pick by what you are going to run, and mind the sizes:

| file | size | for |
|---|---|---|
| `Dfam-RepeatMasker.lib.gz` | 15.8 MB | consensus library in RepeatMasker's own defline format |
| `Dfam-curated_only-1.embl.gz` | 30.9 MB | curated consensi, EMBL format (RepeatMasker 4.1.0 and earlier) |
| `Dfam-curated_only-1.hmm.gz` | 1.7 GB | curated HMM library for `nhmmer` |
| `Dfam-N.hmm.gz`, N = 1..17 | — | the full HMM library, split for downloading |
| `FamDB/dfam40.curated.*.h5.gz` | 28 MB - 2.0 GB | FamDB H5 partitions, read by RepeatMasker and the FamDB tool |
| `FamDB/dfam40.uncurated.*.h5.gz` | — | the DR families, 112 partitions |

The RepeatMasker defline encodes the family name, its RepeatMasker class
(`SINE/Alu`), the clade it applies to (`@Vertebrata_vertebrates`) and the search
stages it participates in — which is why this file and not a plain FASTA is what
RepeatMasker wants.

`releases/current/` moves when Dfam cuts a release. **Pin the versioned directory**
(`releases/Dfam_4.0/`) for anything whose results you need to reproduce, and record
the md5 you verified. `relnotes.txt` and `userman.txt` in the release root carry the
per-release change list and the field definitions, and `relnotes.txt` is where the
CC0 grant is stated.

## Try it

A self-contained check that this skill still works. Public data, no account, no key.

**Data** — the Dfam REST API, three endpoints, all open and unauthenticated:

    https://dfam.org/api/version
    https://dfam.org/api/families/DF000000001
    https://dfam.org/api/annotations?assembly=hg38&chrom=chr1&start=1000000&end=1010000

`DF000000001` (MIR) is the happy path — a curated pan-mammalian SINE whose consensus
and model length must agree. The hg38 window is the trap: it is dense enough that the
`nrph` filter, the minus-strand coordinate convention and the window overrun all show
up in one request. Dfam is CC0 1.0 and needs no account or licence acceptance. Last
confirmed reachable 2026-12-20.

```python
import json, urllib.parse, urllib.request, urllib.error

API = "https://dfam.org/api"

def get(path, **params):
    # quote_via=quote, NOT the urlencode default: Dfam rejects '+' for a space.
    url = f"{API}/{path}"
    if params:
        url += "?" + urllib.parse.urlencode(params, quote_via=urllib.parse.quote)
    try:
        with urllib.request.urlopen(url, timeout=90) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())

# --- 1. the release, and the curated/uncurated split -------------------------
_, ver = get("version")
print("release        :", ver["dfam_version"], "|", ver["release_date"])
print("families       :", ver["total_families"], "total /", ver["curated_families"], "curated (DF)")

# --- 2. one curated family, end to end ---------------------------------------
_, mir = get("families/DF000000001")
cons = mir["consensus_sequence"]
print("DF000000001    :", mir["name"], "|", mir["repeat_type_name"],
      "| length", mir["length"], "| consensus", len(cons))
print("classification :", mir["classification"])

assert len(cons) == mir["length"]                      # one consensus base per model position
assert mir["classification"].startswith(
    "root;Interspersed_Repeat;Transposable_Element")   # a real TE, not a satellite or RNA gene
assert set(cons) <= set("ACGTRYSWKMBDHVN")             # IUPAC nucleotide alphabet

# --- 3. the nrph trap: redundant profile hits are ON by default --------------
REGION = dict(assembly="hg38", chrom="chr1", start=1_000_000, end=1_010_000)
_, raw = get("annotations", **REGION)
_, nrph = get("annotations", nrph="true", **REGION)
key = lambda h: (h["accession"], h["seq_start"], h["seq_end"], h["strand"])
raw_keys, nrph_keys = {key(h) for h in raw["hits"]}, {key(h) for h in nrph["hits"]}

print("chr1:1,000,000-1,010,000 ->", len(raw["hits"]), "hits raw /",
      len(nrph["hits"]), "non-redundant")
assert nrph_keys <= raw_keys                           # nrph is a filter, never new hits
assert len(nrph["hits"]) <= len(raw["hits"])

# seq_start/seq_end are in MODEL orientation: on the minus strand seq_start > seq_end.
for h in nrph["hits"]:
    assert h["strand"] in "+-"
    assert (h["seq_start"] <= h["seq_end"]) == (h["strand"] == "+")
    lo, hi = sorted((h["seq_start"], h["seq_end"]))
    assert lo <= min(h["ali_start"], h["ali_end"]) <= max(h["ali_start"], h["ali_end"]) <= hi

minus = [h for h in nrph["hits"] if h["strand"] == "-"]
h = minus[0]
print("a minus hit    :", h["query"], h["seq_start"], "->", h["seq_end"],
      "| naive length", h["seq_end"] - h["seq_start"],
      "| real", abs(h["seq_end"] - h["seq_start"]) + 1)

masked = sum(abs(h["seq_end"] - h["seq_start"]) + 1 for h in nrph["hits"])
print("repeat bp      :", masked, "in a 10,000 bp window (hits may overrun the window)")

# --- 4. the clade trap: a bare clade is the node, not the lineage ------------
_, node = get("families", clade="9606", limit=1)
_, lineage = get("families", clade="9606", clade_relatives="ancestors", limit=1)
print("human: clade only", node["total_count"], "-> with ancestors", lineage["total_count"])
assert lineage["total_count"] >= node["total_count"]

# --- 5. the include_raw trap: DR families are excluded unless asked for ------
_, dmel_df = get("families", clade="7227", limit=1)
_, dmel_all = get("families", clade="7227", include_raw="true", limit=1)
print("D. melanogaster: curated", dmel_df["total_count"],
      "-> including DR", dmel_all["total_count"])
assert dmel_all["total_count"] >= dmel_df["total_count"]

# --- 6. error paths ----------------------------------------------------------
# the window cap is on end - start, so 1,000,000 passes and 1,000,001 does not
code, body = get("annotations", assembly="hg38", chrom="chr1",
                 start=1_000_000, end=2_000_001)
print("window 1,000,001:", code, "-", body["message"])
assert code == 400

code, body = get("families/DF999999999")
print("bad accession  :", code, "- body", json.dumps(body), "(no message field)")
assert code == 404 and body == {}

# a space must be %20. urlencode()'s default would send '+' and get a 400.
try:
    urllib.request.urlopen(f"{API}/taxa?name=Homo+sapiens", timeout=60)
    raise SystemExit("expected 400 for a '+'-encoded name")
except urllib.error.HTTPError as e:
    print("name=Homo+sapiens:", e.code, "-", json.loads(e.read())["message"])
    assert e.code == 400

_, taxa = get("taxa", name="Homo sapiens")
assert taxa["taxa"][0] == {"id": 9606, "name": "Homo sapiens"}
print("name=Homo%20sapiens:", taxa["taxa"][0])
```

**Expect**

Invariants — these hold across releases, and a failure means the skill is wrong:

- A family's `consensus_sequence` is exactly `length` bases, over the IUPAC
  nucleotide alphabet.
- `nrph=true` is a **filter**: every non-redundant hit is present in the raw list
  with identical coordinates, and the count never rises.
- `seq_start <= seq_end` **iff** the strand is `+`. This is the one that breaks BED
  writers, interval trees and length arithmetic, and it breaks them silently.
- `ali_start`/`ali_end` lie inside the `seq_start`/`seq_end` envelope, whichever way
  round that envelope is written.
- `clade_relatives=ancestors` never returns fewer families than the bare `clade`,
  and `include_raw=true` never returns fewer than the default.
- A 400 carries a JSON `message`; a 404 for a missing family carries `{}` and a 404
  for an unknown assembly carries plain text. Check the status before parsing.
- A space in a query value must be `%20` — `+` is a 400, not a space.

Observed 2026-12-20 against Dfam release **4.0** (May 2026), API 6.0.0 — counts and
hit coordinates move when Dfam cuts a release or re-annotates an assembly, so treat a
mismatch here as drift to investigate, not as a failure:

```
release        : 4.0 | May 2026
families       : 7627638 total / 30621 curated (DF)
DF000000001    : MIR | SINE | length 262 | consensus 262
classification : root;Interspersed_Repeat;Transposable_Element;Class_I_Retrotransposition;LINE-dependent_Retroposon;SINE;tRNA_Promoter;MIR-core;L2-end
chr1:1,000,000-1,010,000 -> 582 hits raw / 19 non-redundant
a minus hit    : FLAM_C 1002324 -> 1002180 | naive length -144 | real 145
repeat bp      : 5077 in a 10,000 bp window (hits may overrun the window)
human: clade only 52 -> with ancestors 1403
D. melanogaster: curated 9 -> including DR 608
window 1,000,001: 400 - Requested range is too long.
bad accession  : 404 - body {} (no message field)
name=Homo+sapiens: 400 - Parameter 'name' must be url encoded. Its value may not contain reserved characters.
name=Homo%20sapiens: {'id': 9606, 'name': 'Homo sapiens'}
```

## When this is not the right resource

- **Annotating a genome Dfam has not annotated.** `/annotations` only serves the
  assemblies in `/assemblies`. For anything else you run RepeatMasker or `nhmmer`
  yourself against a Dfam library — this skill gets you the library, not the run.
- **Finding novel repeat families.** Dfam is a library of known families. De novo
  discovery is RepeatModeler's job; its output is what later becomes DR records.
- **Tandem repeats and microsatellites.** `/annotations` returns a separate
  `tandem_repeats` list alongside `hits`, but it is sparse — three of four 10 kb
  windows sampled in hg38 returned none. Dfam is about interspersed repeats; use a
  dedicated tandem-repeat caller.
- **Per-copy phylogenetics or insertion dating.** The annotations give you copies and
  scores, not alignments to the consensus. Pull `/seed` or realign.

## Sources

- Dfam — https://dfam.org/
- REST API reference — https://www.dfam.org/releases/current/apidocs/
- Release notes, including the CC0 grant — https://www.dfam.org/releases/current/relnotes.txt
- FamDB tool — https://github.com/Dfam-consortium/FamDB
- Storer et al. (2021) *Mobile DNA* 12, 2 — https://doi.org/10.1186/s13100-020-00230-y
- Hubley et al. (2016) *Nucleic Acids Research* 44, D81-D89 — https://doi.org/10.1093/nar/gkv1272
- Wheeler et al. (2013) *Nucleic Acids Research* 41, D70-D82 — https://doi.org/10.1093/nar/gks1265
- Kojima et al. (2026) *Mobile DNA* 17, 17 — https://doi.org/10.1186/s13100-026-00409-9

Dfam is released under CC0 1.0 by the Dfam consortium; the release notes state the
work is dedicated to the public domain and may be used commercially without asking
permission. Cite the resource papers above rather than relying on the licence — the
licence waives the requirement, the field still expects the citation.
