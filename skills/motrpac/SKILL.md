---
name: motrpac
description: Retrieve MoTrPAC rat endurance-training multi-omics — nine assays across twenty tissues — from the openly licensed R data package, not the account-gated Data Hub. Young-adult 6-month cohort, no aged omics. The plain-text bucket route has closed.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.3.0
tags: [multi-omics, exercise, rat, transcriptomics, public-data]
covers: [exercise, endurance training, treadmill, multi-omics, transcriptomics, proteomics, phosphoproteomics, acetylome, ubiquitylome, metabolomics, epigenomics, atac-seq, rrbs, dna methylation, immunoassay, heart, skeletal muscle, gastrocnemius, vastus lateralis, liver, white adipose, brown adipose, kidney, lung, hippocampus, rat, f344, pass1b, vo2max, aging]
papers: [PMID:38693412, PMID:32589957, PMID:38701776, PMID:38693320, PMID:38984994, doi:10.5281/zenodo.7877121]
access: [open]
platform: motrpac
datasets: [https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/PHENO.rda, https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/PROT_HEART_DA.rda, https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/METAB_HEART_DA.rda, https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/METAB_HEART_DA_METAREG.rda, https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/METAB_VENACV_DA.rda, https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/IMMUNO_HEART_DA.rda, https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/METAB_NORM_DATA_FLAT.rda, https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/TRAINING_REGULATED_FEATURES.rda]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-12
  against: MotrpacRatTraining6moData git tag v2.1.0 (its DESCRIPTION still reads 2.0.0) / BioProject PRJNA908279 via NCBI E-utilities / the ENA read mirror / GEO GSE242358 and its three subseries / Python 3.13.18 / pyreadr 0.5.9 / pandas 3.1.2 / numpy 2.5.5. This round re-ran the open package route end to end, fetched and converted the whole release object by object, re-enumerated the raw-read inventory, and rewrote every cross-check that previously ran against the motrpac-rat-training-6mo-extdata bucket so that it runs against package objects instead — after confirming that bucket now refuses anonymous callers, HTTP 403 on every object and on the bucket root and 401 on its listing endpoint, while other openly readable buckets on the same host answered in the same minute
  executed: 5
  unverified: 4
  unverified_reason: Four blocks were not run on this date. The Data Hub probe needs the consortium portal's service and search hosts, which the verifying environment could not resolve, so the HTTP 401 recorded against them stands from 2026-08-18. The coverage-grid block needs the GitHub contents API, which the same environment could not reach for a third-party repository; the 206 objects it prints were re-confirmed independently this round, by a blobless clone and git ls-tree against tag v2.1.0. The two R blocks need an R installation, which this environment does not have. Re-run the first two from a host with ordinary outbound access, and the R blocks from a host carrying R 4.3 or later
---
# MoTrPAC — rat endurance exercise training multi-omics

MoTrPAC (Molecular Transducers of Physical Activity Consortium, NIH Common Fund) ran
a treadmill training intervention in Fischer 344 rats and then measured nine molecular
assays across twenty tissues **in the same animals**. That combination is what makes it
unusual: cardiac, skeletal-muscle, hepatic and adipose readouts from one cohort, one
protocol, one set of sample identifiers, so a cross-organ pipeline can be validated
without stitching cohorts together.

Two things decide whether it answers your question, and both are settled below before any
code: **which animals are in the open release**, and **which route actually serves the
data** — because the obvious one does not.

## The open release is young adult, not aged

Every openly available omics object comes from **PASS1B-06 — 6-month-old rats**. Not a
guess from the package name: `PHENO` carries the design columns, and on 2026-08-18 all
6,156 of its rows read `key.agegroup == "6 months"` and `key.protocol == "phase 1b"`.
The `## Try it` block at the end asserts exactly this, so the claim re-checks itself.

The consortium did run an **18-month aged arm**, and it is public — but only as
physiology. In `MotrpacRatTrainingPhysiologyData`, `VO2MAX$age` and `BODY_MASSES$age`
both take the values `6M` and `18M` (verified 2026-08-18): body composition, VO2max, run
speed, muscle mass, fibre typing and plasma clinical analytes. **No aged omics has been
released on any open route.** Checked, same date:

- not in the R data package — `PHENO` has one age group, and no object name carries an
  age or a `pass1a` acute-exercise marker
- not on the companion bucket either — while that bucket was still open to anonymous
  callers, `pass1b-18` and `pass1a-06` both returned 404 against paths where `pass1b-06`
  returned 200 (checked 2026-08-18; that bucket has since closed, see below)
- not in GEO — a title search for MoTrPAC returns exactly four *Rattus norvegicus*
  series, `GSE242358` and its three subseries, all titled *…In 6 Months Old Rats*

So: reach for this as an **exercise-response and cross-tissue-integration** resource. If
your question is about age, the open omics cannot answer it, and the aged physiology
lives in a differently licensed package (see the licence table). Say which one you used.

**The design.** Training ran for 1, 2, 4 or 8 weeks, both sexes, with a **sedentary
control group that was held for 8 weeks and serves as the reference for every
timepoint** — there is no per-timepoint control. Differential-analysis tables therefore
carry `comparison_group` in `1w 2w 4w 8w` and are computed **separately per sex**.

**That grid is not filled in every tissue, and the holes are silent.** Ovary and testes
are one sex, so their tables carry four contrasts per feature, not eight. **Vena cava has
no female 1-week or 2-week samples at all**: `TRNSCRPT_VENACV_DA` is 16,338 features × 6
contrasts, and `METAB_VENACV_DA` has 1,278 rows, which is not divisible by eight. Brown
adipose metabolomics is ragged feature by feature — 47 features are missing female 1w and
47 are missing male 8w. All four measured at `v2.1.0`. Count the contrasts you have per
feature; do not compute them from the design.

## Do not route through the Data Hub API

The portal at motrpac-data.org is a single-page app, so its endpoints are invisible in
the page source and turn up only in its JavaScript bundle. Both refuse anonymous
callers, so neither belongs in a pipeline:

```bash
curl -s -o /dev/null -w "data_files  -> HTTP %{http_code}\n" "https://services.motrpac-data.org/v1/data_files"
curl -s "https://services.motrpac-data.org/v1/data_files" | grep -o UNAUTHENTICATED
curl -s -o /dev/null -w "search/api  -> HTTP %{http_code}\n" "https://search.motrpac-data.org/search/api"
curl -s "https://search.motrpac-data.org/search/api" | grep -o "Not authenticated"
```

Run 2026-08-18:

```
data_files  -> HTTP 401
UNAUTHENTICATED
search/api  -> HTTP 401
Not authenticated
```

The block greps rather than printing the bodies because the JSON field order is not
stable — the same endpoint returned `{"message":…,"code":401}` and `{"code":401,"message":…}`
on two calls minutes apart. The full first message is *UNAUTHENTICATED — Method doesn't
allow unregistered callers (callers without established identity). Please use API Key or
other form of API consumer identity to call this API*; the second is
`{"detail":"Not authenticated"}`. Match on the status code, never on a serialised body.

No public registration route for such a key is advertised, so treat these as internal to
the portal. Nothing in this skill needs them — every route below is anonymous.

## What is open, and under exactly which terms

| resource | licence | what it carries |
|---|---|---|
| `MotrpacRatTraining6moData` | **code MIT, data CC BY 4.0** — its README states the two separately | 206 objects — differential analyses, normalised matrices, sample metadata |
| `MotrpacRatTraining6mo` | MIT | companion analysis functions, R only |
| `MotrpacRatTraining6moWATData` | **MIT** | subcutaneous white adipose companion paper |
| `MotrpacRatTrainingPhysiologyData` | **GPL-3** | physiology for both the 6-month **and 18-month** arms |
| `motrpac-rat-training-6mo-extdata` bucket | **no longer open** — anonymous callers refused as of 2026-12-12 | formerly full epigenomics, feature annotations and plain-text DA tables |
| GEO `GSE242358` (+ `GSE242354`, `GSE242355`, `GSE242357`) | GEO terms | raw RNA-seq (915), RRBS (416), ATAC-seq (416) samples |

Two of these repositories report no licence through GitHub's licence API, which is what
you see if you only check that field. Both actually carry one, and they are **not the
same one** — R packages conventionally split the year and copyright holder into `LICENSE`
and the licence text into `LICENSE.md`, which defeats the detector. Read both files:

- `MotrpacRatTraining6moWATData` — `LICENSE.md` is the MIT text, `DESCRIPTION` says
  `MIT + file LICENSE`. Usable on the same terms as the main package.
- `MotrpacRatTrainingPhysiologyData` — `LICENSE.md` is **GPL-3**, `DESCRIPTION` says
  `GPL (>= 3) + file LICENSE`. Anyone may download and use it; share-alike bites if you
  **redistribute** a derived dataset or package. This is the one holding the aged arm, so
  if you publish an aged-vs-adult comparison, check the obligation before you ship files.

Cite the version you used. The consortium's data use agreement asks for MoTrPAC to be
acknowledged as the source **including the dataset version number**, which is a
reasonable request and also the only way anyone can reproduce you — the objects change
between releases.

## Object names are the index

Everything in the data package follows `{ASSAY}_{TISSUE}_{KIND}`, and there is no search
endpoint, so knowing the grammar *is* the query interface.

Nine assays, with the consortium's assay codes — they appear in the `assay_code`
column of every differential-analysis table and in `ASSAY_ABBREV_TO_CODE`:

| abbrev | code | assay |
|---|---|---|
| `TRNSCRPT` | `transcript-rna-seq` | RNA-seq |
| `PROT` | `prot-pr` | global proteomics |
| `PHOSPHO` | `prot-ph` | phosphoproteomics |
| `ACETYL` | `prot-ac` | protein acetylation |
| `UBIQ` | `prot-ub` | protein ubiquitylation |
| `METAB` | `metab` | metabolomics, 13 platforms |
| `ATAC` | `epigen-atac-seq` | chromatin accessibility |
| `METHYL` | `epigen-rrbs` | DNA methylation, RRBS |
| `IMMUNO` | `immunoassay` | targeted multiplexed immunoassay |

Twenty tissues: `ADRNL BAT BLOOD COLON CORTEX HEART HIPPOC HYPOTH KIDNEY LIVER LUNG
OVARY PLASMA SKMGN SKMVL SMLINT SPLEEN TESTES VENACV WATSC`. `SKMGN` is gastrocnemius,
`SKMVL` vastus lateralis, `WATSC` subcutaneous white adipose, `BAT` brown adipose.

Three naming traps, all confirmed against the objects themselves:

- **`TISSUE_ABBREV` is hyphenated and object names are not.** The vector holds `SKM-GN`,
  `SKM-VL`, `WAT-SC`; the files are `TRNSCRPT_SKMGN_DA.rda`. Strip the hyphen when you
  build a filename, and keep it when you filter a `tissue` column.
- **`VENACV` has two different tissue codes, and the vector disagrees with the data.**
  The label was renamed from aorta to vena cava. `TISSUE_ABBREV_TO_CODE` still carries
  the old `t65-aorta`, which is also what the retired bucket's paths used — but the
  `tissue_code` column inside the objects reads **`t99-vena-cava`** (measured in
  `METAB_VENACV_DA` at `v2.1.0`). Do not assume the lookup vector and the tables agree.
- **`TISSUE_ABBREV_TO_CODE` and `ASSAY_ABBREV_TO_CODE` are named character vectors, and
  pyreadr drops the names** — you get the values in order with no keys. Order matches
  `TISSUE_ABBREV` / `ASSAY_ABBREV` exactly (checked in R), so zip them positionally, or
  read the mapping in R where the names survive.

Object kinds you will meet: `_DA` (differential analysis), `_NORM_DATA` (normalised
matrix), `_RAW_COUNTS`, `_NORM_DATA_05FDR`, `_DA_METAREG` (metabolomics meta-regression),
`_META` (assay-level sample metadata), plus cross-cutting objects such as `PHENO`,
`OUTLIERS`, `TRAINING_REGULATED_FEATURES`, `RAT_TO_HUMAN_GENE` and `FEATURE_TO_GENE`.

## Coverage is ragged — build the grid before you plan

Nine assays times twenty tissues is 180 cells, and most are empty. Proteomics ran on
seven tissues; acetylation and ubiquitylation on heart and liver only. Derive it rather
than assuming — the unauthenticated GitHub contents API lists the package's `data/`
directory in one request:

```python
import json, re, urllib.request
from collections import defaultdict

TAG = "v2.1.0"
REPO = "MoTrPAC/MotrpacRatTraining6moData"
entries = json.loads(urllib.request.urlopen(
    f"https://api.github.com/repos/{REPO}/contents/data?ref={TAG}", timeout=60).read())

objects = sorted(e["name"][:-4] for e in entries if e["name"].endswith(".rda"))
print(f"{len(objects)} data objects at {TAG}")

ASSAYS = ["ACETYL", "ATAC", "IMMUNO", "METAB", "METHYL", "PHOSPHO", "PROT", "TRNSCRPT", "UBIQ"]
TISSUES = ["ADRNL", "BAT", "BLOOD", "COLON", "CORTEX", "HEART", "HIPPOC", "HYPOTH",
           "KIDNEY", "LIVER", "LUNG", "OVARY", "PLASMA", "SKMGN", "SKMVL", "SMLINT",
           "SPLEEN", "TESTES", "VENACV", "WATSC"]

grid = defaultdict(set)
for o in objects:
    m = re.match(rf"({'|'.join(ASSAYS)})_({'|'.join(TISSUES)})_(.+)$", o)
    if m:
        grid[(m.group(1), m.group(2))].add(m.group(3))

kinds = sorted({k for v in grid.values() for k in v})
print("per-tissue object kinds:", kinds)
print()
print("assay      " + "".join(f"{t[:6]:>7}" for t in TISSUES))
for a in ASSAYS:
    row = f"{a:<11}"
    for t in TISSUES:
        ks = grid.get((a, t), set())
        row += f"{('DA' if any(k.startswith('DA') for k in ks) else ('N' if ks else '.')):>7}"
    print(row)
print("\nDA = differential analysis present · N = matrix only · . = assay not run there")
```

Run 2026-08-18 at tag `v2.1.0`:

```
206 data objects at v2.1.0
per-tissue object kinds: ['DA', 'DA_METAREG', 'NORM_DATA', 'NORM_DATA_05FDR', 'RAW_COUNTS']

assay        ADRNL    BAT  BLOOD  COLON CORTEX  HEART HIPPOC HYPOTH KIDNEY  LIVER   LUNG  OVARY PLASMA  SKMGN  SKMVL SMLINT SPLEEN TESTES VENACV  WATSC
ACETYL           .      .      .      .      .     DA      .      .      .     DA      .      .      .      .      .      .      .      .      .      .
ATAC             .      N      .      .      .      N      N      .      N      N      N      .      .      N      .      .      .      .      .      N
IMMUNO          DA     DA      .     DA     DA     DA     DA      .     DA     DA     DA     DA     DA     DA     DA     DA     DA     DA      .     DA
METAB           DA     DA      .     DA     DA     DA     DA     DA     DA     DA     DA     DA     DA     DA     DA     DA     DA     DA     DA     DA
METHYL           .      N      .      .      .      N      N      .      N      N      N      .      .      N      .      .      .      .      .      N
PHOSPHO          .      .      .      .     DA     DA      .      .     DA     DA     DA      .      .     DA      .      .      .      .      .     DA
PROT             .      .      .      .     DA     DA      .      .     DA     DA     DA      .      .     DA      .      .      .      .      .     DA
TRNSCRPT        DA     DA     DA     DA     DA     DA     DA     DA     DA     DA     DA     DA      .     DA     DA     DA     DA     DA     DA     DA
UBIQ             .      .      .      .      .     DA      .      .      .     DA      .      .      .      .      .      .      .      .      .      .

DA = differential analysis present · N = matrix only · . = assay not run there
```

**No assay covers all twenty tissues.** Metabolomics is the widest at nineteen — there is
no metabolomics on blood, which was profiled by RNA-seq instead, and the package carries no
`METAB_BLOOD_*` object at all (blood has only the three `TRNSCRPT_BLOOD_*` objects).
Transcriptomics is also nineteen (no plasma), the
immunoassay seventeen (no blood, hypothalamus or vena cava), proteomics and
phosphoproteomics seven, ATAC and RRBS eight, acetylation and ubiquitylation two. The `N`
row for `ATAC` and `METHYL` is not "matrix only" by accident — see *Epigenomics in the
package is an excerpt*.

Use the **contents** API, not the recursive **tree** API, for this repository. The tree
endpoint answered twice and then returned HTTP 504 repeatedly on 2026-08-17 — the
repository is large enough to trip it. The contents endpoint returned all 206 entries in
0.8 s and pages at 1,000 entries, so one request covers this directory.

**Size the cells, not the feature counts, when you plan.** The grid says whether an assay
ran somewhere; it says nothing about how much of it there is. Heart transcriptomics has
**five animals per sex per group**, heart proteomics six, and some metabolomics cells six —
so a tissue with 14,445 measured transcripts still rests on n = 5 per arm, and a sex-specific
contrast is five against five. Count the cells per object rather than assuming one number. *Joining a matrix to the animals* derives that table from `PHENO`; read
it before computing power from a feature count.

## Get the files

The artifacts are R `.rda` objects, but you do not need R and you do not need to install
the package. Each object is an individual file in the repository, so fetch the ones you
want **at a pinned tag** and convert them where they land. `pyreadr` (`pip install
pyreadr`) reads `.rda` into pandas without an R installation.

Pin the tag, not `main`. The latest release is **`v2.1.0`** (2025-08-13) and the
`DESCRIPTION` file in it still says `Version: 2.0.0`, so the package's own version string
is not a usable identifier — cite the git tag or the Zenodo DOI instead.

```python
import hashlib, json, os, urllib.request
import pandas as pd, pyreadr

TAG  = "v2.1.0"                      # pin it — main moves and carries no version bump
BASE = f"https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/{TAG}/data"
OUT  = "Data/motrpac"
os.makedirs(OUT, exist_ok=True)

# one organ pair, three omes each, the animal-level phenotype table, and two objects
# that are not data frames — kept in the list deliberately, to exercise both failure modes
WANT = ["TRNSCRPT_HEART_DA", "PROT_HEART_DA", "METAB_HEART_DA",
        "TRNSCRPT_SKMGN_DA", "PROT_SKMGN_DA", "METAB_SKMGN_DA",
        "PHENO", "METAB_NORM_DATA_NESTED", "GRAPH_PW_ENRICH"]

manifest, needs_r = [], []
for name in WANT:
    rda = os.path.join(OUT, name + ".rda")
    if not os.path.exists(rda):
        urllib.request.urlretrieve(f"{BASE}/{name}.rda", rda)
    sha = hashlib.sha256(open(rda, "rb").read()).hexdigest()

    try:
        tables = pyreadr.read_r(rda)
    except pyreadr.custom_errors.LibrdataError as e:
        needs_r.append(name)          # some objects raise ...
        print(f"  {name:22} pyreadr raised — {e}")
        continue
    if not tables:                    # ... and others return an EMPTY dict, silently
        needs_r.append(name)
        print(f"  {name:22} not a data.frame — export it from R (see below)")
        continue

    for key, df in tables.items():
        csv = os.path.join(OUT, key + ".csv.gz")
        df.to_csv(csv, index=False, compression="gzip")
        manifest.append({"object": key, "url": f"{BASE}/{name}.rda", "tag": TAG,
                         "rda_sha256": sha, "rows": len(df), "cols": df.shape[1],
                         "csv": csv, "csv_bytes": os.path.getsize(csv)})
        print(f"  {key:26} {len(df):>9,} x {df.shape[1]:<3} -> {csv}")

with open(os.path.join(OUT, "manifest.json"), "w") as fh:
    json.dump({"source": "MotrpacRatTraining6moData", "tag": TAG,
               "licence": "code MIT, data CC BY 4.0",
               "cohort": "PASS1B-06 — 6-month-old F344 rats",
               "files": manifest, "needs_r_export": needs_r}, fh, indent=2)

print(f"\n{len(manifest)} tables written; {sum(m['csv_bytes'] for m in manifest):,} bytes of CSV")
```

Run 2026-10-16 at `v2.1.0`:

```
  TRNSCRPT_HEART_DA            115,560 x 22  -> Data/motrpac/TRNSCRPT_HEART_DA.csv.gz
  PROT_HEART_DA                 73,472 x 18  -> Data/motrpac/PROT_HEART_DA.csv.gz
  METAB_HEART_DA                11,440 x 27  -> Data/motrpac/METAB_HEART_DA.csv.gz
  TRNSCRPT_SKMGN_DA            110,192 x 22  -> Data/motrpac/TRNSCRPT_SKMGN_DA.csv.gz
  PROT_SKMGN_DA                 47,992 x 18  -> Data/motrpac/PROT_SKMGN_DA.csv.gz
  METAB_SKMGN_DA                 9,880 x 27  -> Data/motrpac/METAB_SKMGN_DA.csv.gz
  PHENO                          6,156 x 509 -> Data/motrpac/PHENO.csv.gz
  METAB_NORM_DATA_NESTED not a data.frame — export it from R (see below)
  GRAPH_PW_ENRICH        pyreadr raised — Invalid file, or file has unsupported features

7 tables written; 26,874,057 bytes of CSV
```

Write the manifest. The `.rda` checksum plus the tag is what lets a later rebuild be
compared against this one, and the objects do change between releases — CSVs with no
provenance stamp are not reproducible. Swap `to_csv` for `df.to_parquet(...)` if pyarrow
is installed and you would rather keep dtypes.

**Both guards are load-bearing, and they catch different things.** For an object that is
not a data frame, pyreadr either returns an **empty dict** with no exception and no
warning, or raises `LibrdataError`. The first is the dangerous one:
`list(tables.values())[0]` becomes an `IndexError` far from the cause, and a bare loop
over `.items()` silently writes nothing and reports success. The last two entries in
`WANT` are there to make sure both branches are exercised rather than assumed.

### Taking the whole release

`WANT` above is a nine-object demonstration, picked to exercise both pyreadr failure
modes. **Read as a fetch strategy it lands a fraction of the release**, and the objects it
leaves behind are precisely the ones people then report as missing — acetylome,
ubiquitylome, phosphoproteomics and the immunoassay are all in `data/`, all fetchable
anonymously, and none of them is in that list. If you want the release, take the release
and filter locally.

The only hard part is the index: 206 individual files need a directory listing, and the two
obvious ways to get one both cost something. The contents API needs a reachable
`api.github.com` and rate-limits unauthenticated callers. The 400 MB archive is the
download this skill exists to avoid. A **blobless clone** is neither — `--filter=blob:none
--no-checkout` transfers commits and trees only, about 100 KB, and `git ls-tree --name-only`
lists every object from that alone. Ask it for sizes with `ls-tree -l` and git has to fetch
each blob to measure it — the whole 380 MB release, one object at a time, before the real
download starts. Sizes come instead from a `HEAD` per file, which is also something to check
each download against:

```python
import hashlib, json, os, subprocess, urllib.request
import pyreadr

TAG  = "v2.1.0"
REPO = "https://github.com/MoTrPAC/MotrpacRatTraining6moData"
BASE = f"https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/{TAG}/data"
OUT  = f"Data/motrpac/release/{TAG}"      # per tag, so a new TAG never reuses old files
IDX  = f"motrpac_index_{TAG}"
os.makedirs(OUT, exist_ok=True)

# The index, without the API and without the 400 MB archive: a blobless, checkout-less
# clone transfers commits and trees only, and `ls-tree --name-only` reads names from those.
# NOT `ls-tree -l`: in a blobless clone that fetches every blob to report its size.
if not os.path.isdir(f"{IDX}/.git"):
    subprocess.run(["git", "clone", "--filter=blob:none", "--no-checkout", "--depth", "1",
                    "--branch", TAG, REPO, IDX],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
listing = subprocess.run(["git", "-C", IDX, "ls-tree", "--name-only", "HEAD:data"],
                         check=True, capture_output=True, text=True).stdout

def remote_size(name):
    req = urllib.request.Request(f"{BASE}/{name}.rda", method="HEAD")
    with urllib.request.urlopen(req, timeout=60) as resp:
        return int(resp.headers["Content-Length"])

index = sorted((name[:-4], remote_size(name[:-4]))
               for name in listing.splitlines() if name.endswith(".rda"))
print(f"{len(index)} objects at {TAG}, {sum(s for _, s in index) / 2**20:,.1f} MiB of .rda")

manifest, needs_r, done = [], [], 0
for name, size in index:
    rda = os.path.join(OUT, name + ".rda")
    if not os.path.exists(rda) or os.path.getsize(rda) != size:
        urllib.request.urlretrieve(f"{BASE}/{name}.rda", rda)
    got = os.path.getsize(rda)
    assert got == size, f"{name}: got {got} bytes, the server says {size}"
    sha = hashlib.sha256(open(rda, "rb").read()).hexdigest()

    try:
        tables = pyreadr.read_r(rda)
    except pyreadr.custom_errors.LibrdataError:
        needs_r.append(name)                 # raises for one object
        continue
    if not tables:
        needs_r.append(name)                 # returns {} for the nested lists
        continue
    for key, df in tables.items():
        csv = os.path.join(OUT, key + ".csv.gz")
        df.to_csv(csv, index=False, compression="gzip")
        manifest.append({"object": key, "url": f"{BASE}/{name}.rda", "tag": TAG,
                         "rda_bytes": size, "rda_sha256": sha,
                         "rows": len(df), "cols": df.shape[1],
                         "csv": csv, "csv_bytes": os.path.getsize(csv)})
    done += 1
    if done % 50 == 0:
        print(f"  {done:>3} objects converted")

with open(os.path.join(OUT, "manifest.json"), "w") as fh:
    json.dump({"source": "MotrpacRatTraining6moData", "tag": TAG,
               "licence": "code MIT, data CC BY 4.0",
               "cohort": "PASS1B-06 — 6-month-old F344 rats",
               "objects_at_tag": len(index), "files": manifest,
               "needs_r_export": needs_r}, fh, indent=2)

print(f"\n{len(manifest)} tables written, "
      f"{sum(m['csv_bytes'] for m in manifest) / 2**20:,.1f} MiB of CSV")
print(f"{len(needs_r)} objects need an R export: {', '.join(needs_r)}")
```

Run 2026-10-16 at tag `v2.1.0`:

```
206 objects at v2.1.0, 380.2 MiB of .rda
   50 objects converted
  100 objects converted
  150 objects converted

198 tables written, 517.8 MiB of CSV
8 objects need an R export: GENE_UNIVERSES, GRAPH_COMPONENTS, GRAPH_PW_ENRICH, IMMUNO_NORM_DATA_NESTED, METAB_NORM_DATA_NESTED, PATHWAY_PARENTS, REPFDR_INPUTS, REPFDR_RES
```

Three things that matter more than they look:

- **The size from the `HEAD` is a checksum you get for free.** `urlretrieve` writes a
  partial file on a dropped connection and raises nothing you will notice later; the
  `assert` turns that into a failure at the object that failed rather than a confusing
  pyreadr error, and re-running the block refetches only what is the wrong size.
- **The grammar covers most of the release but not all of it.** Of the 206 objects, 164
  match `{ASSAY}_{TISSUE}_{KIND}` and 42 are cross-cutting — `PHENO`, `OUTLIERS`, the
  colour and ordering vectors, the `*_META` sample tables, `FEATURE_TO_GENE`,
  `RAT_TO_HUMAN_GENE`, `TRAINING_REGULATED_*`. Deriving names from the grammar instead of
  listing the directory silently loses those 42.
- **`needs_r_export` is the honest part of the manifest.** It names the objects pyreadr
  cannot turn into a frame, rather than letting them vanish from a run that reports
  success. *Objects pyreadr cannot read* below says what to do with them.

## The plain-text bucket route has closed

Until recently the same differential analyses were also published as tab-separated text on
a Google Cloud Storage bucket, `motrpac-rat-training-6mo-extdata`. It was the shortest path
to the training-effect results and the only route that needed neither R nor `pyreadr`.
**It no longer serves anonymous callers.** Checked 2026-12-12 — every object path and the
bucket root answer HTTP 403 with a Cloud Storage `AccessDenied` body:

```
<Error><Code>AccessDenied</Code><Message>Access denied.</Message><Details>Anonymous
caller does not have storage.objects.get access to the Google Cloud Storage object.
```

and the JSON listing endpoint answers 401 the same way. So this is a permissions change,
not a renamed path to hunt for. Other openly readable buckets on the same host answered
200 in the same minute, so it is this bucket and not a network problem at your end.

What it carried, and what replaces it:

| what the bucket served | replacement |
|---|---|
| `…_training-dea-fdr.txt` per assay and tissue | the package's `{ASSAY}_{TISSUE}_DA` object — the same analysis, with `selection_fdr` as the training-effect FDR |
| `METAB/redundant/…` and `METAB/meta-regression/…` | `METAB_{TISSUE}_DA` and `METAB_{TISSUE}_DA_METAREG`, the same two analyses as two objects |
| one pooled immunoassay file covering every tissue | `IMMUNO_{TISSUE}_DA`, one object per tissue, for the 17 tissues the assay ran on |
| epigenome-wide `ATAC` and `METHYL` differential analyses | **nothing open** — the package ships only the 5% FDR excerpt, see *Epigenomics in the package is an excerpt* |
| `*_FEATURE_ANNOT` feature-annotation tables | **nothing open** — these were never package objects |

Two consequences worth being plain about. There is no longer any route to this data that
needs only an HTTP client: reading the release means reading `.rda`, which means `pyreadr`
or R. And for epigenome-wide work it is not an inconvenience but a loss of data, because
those objects existed only on the bucket.

Everything else the bucket served is still openly available as a package object, and the
package route was always the versioned one — it has a tag and a checksum, which the bucket
never did. *Get the files* above is now the only route this skill recommends.

## Raw reads live in SRA, and most reanalysis does not need them

Start with what the package already ships. `TRNSCRPT_<TISSUE>_RAW_COUNTS` exists for
**19 of the 20 tissues** — unnormalised gene-level counts, which is where a differential
expression reanalysis usually starts. If that is what you are after, the whole-release
fetch above has already put it on disk and there is nothing to download from SRA.

What the reads add is everything the processed matrices foreclose — a different aligner, a
current annotation (the package's transcript features are Ensembl 95 on Rnor_6.0, see
*Limits*), transcript-level quantification, allele-specific work. That costs **3.67 TB**.

**Enumerate before planning.** BioProject `PRJNA908279` (study `SRP448906`) is the open
deposit, and GEO `GSE242358` with its three subseries describes the same material. The
assay you want may be a quarter of the project:

```python
import os, re, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
import pandas as pd, pyreadr

EUTILS  = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
PROJECT = "PRJNA908279"
TAG     = "v2.1.0"
PKG     = f"https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/{TAG}/data"
os.makedirs("Data/motrpac", exist_ok=True)

def eutils(endpoint, **params):
    url = f"{EUTILS}/{endpoint}?" + urllib.parse.urlencode(params)
    return ET.fromstring(urllib.request.urlopen(url, timeout=180).read())

# 1. BioProject -> SRA experiments, with the result set held server-side
s = eutils("esearch.fcgi", db="sra", term=PROJECT, usehistory="y", retmax=0)
count, webenv, qkey = int(s.findtext("Count")), s.findtext("WebEnv"), s.findtext("QueryKey")
print(f"{PROJECT}: {count} SRA experiments")

# 2. esummary in batches. ExpXml and Runs are UNROOTED XML fragments inside strings:
#    ET.fromstring raises "junk after document element" on them, and the quiet failure
#    is falling back to rec.get("title", ""), which returns "" for every record and
#    still reports success. Wrap each fragment in one element before parsing.
rows = []
for start in range(0, count, 250):
    summ = eutils("esummary.fcgi", db="sra", query_key=qkey, WebEnv=webenv,
                  retstart=start, retmax=250)
    for doc in summ.iter("DocSum"):
        item = {i.get("Name"): i.text for i in doc.iter("Item")}
        exp  = ET.fromstring(f"<r>{item['ExpXml']}</r>")
        lib  = exp.findtext(".//LIBRARY_NAME") or ""
        vial = re.search(r"vial_(\d+)", lib)
        size = exp.find(".//Statistics")
        for run in ET.fromstring(f"<r>{item['Runs']}</r>").iter("Run"):
            rows.append({"run": run.get("acc"),
                         "strategy": exp.findtext(".//LIBRARY_STRATEGY"),
                         "library": lib,
                         "viallabel": vial.group(1) if vial else None,
                         "bases": int(run.get("total_bases") or 0),
                         "bytes": int(size.get("total_size") or 0),
                         "is_public": run.get("is_public")})
    time.sleep(0.4)                      # NCBI asks for no more than 3 requests a second

sra = pd.DataFrame(rows)
sra.to_csv("Data/motrpac/SRA_INVENTORY_PRJNA908279.csv", index=False)
print("runs enumerated           :", len(sra), "| all public:", sorted(set(sra.is_public)))
by = sra.groupby("strategy").agg(runs=("run", "size"), gbases=("bases", "sum"),
                                 tbytes=("bytes", "sum"))
for strategy, r in by.iterrows():
    print(f"  {strategy:<14} {int(r.runs):>5} runs  {r.gbases/1e9:>9,.0f} Gbases  {r.tbytes/1e12:>6.2f} TB")
print(f"  {'TOTAL':<14} {len(sra):>5} runs  {sra.bases.sum()/1e9:>9,.0f} Gbases  {sra.bytes.sum()/1e12:>6.2f} TB")

# 3. join the vial labels back to the cohort
p = f"Data/motrpac/PHENO-{TAG}.rda"      # named by tag: a cached copy from another tag is not reused
if not os.path.exists(p):
    urllib.request.urlretrieve(f"{PKG}/PHENO.rda", p)
pheno = list(pyreadr.read_r(p).values())[0]
hit = sra.viallabel.isin(set(pheno.viallabel.astype(str)))
print("vial labels joining PHENO :", int(hit.sum()), "of", len(sra),
      "| unjoined:", int((~hit).sum()),
      "| of those carrying _reference_ in the library name:",
      int(sra.loc[~hit, "library"].str.contains("_reference_").sum()),
      "| joining ones that do:",
      int(sra.loc[hit, "library"].str.contains("_reference_").sum()))
```

Run 2026-10-16:

```
PRJNA908279: 1747 SRA experiments
runs enumerated           : 1747 | all public: ['true']
  ATAC-seq         416 runs      1,526 Gbases    0.49 TB
  Bisulfite-Seq    416 runs      2,740 Gbases    0.95 TB
  RNA-Seq          915 runs      6,858 Gbases    2.23 TB
  TOTAL           1747 runs     11,124 Gbases    3.67 TB
vial labels joining PHENO : 1679 of 1747 | unjoined: 68 | of those carrying _reference_ in the library name: 68 | joining ones that do: 0
```

Two traps there, and both fail quietly rather than loudly:

- **`ExpXml` and `Runs` are unrooted XML fragments inside strings**, so `ET.fromstring`
  raises `junk after document element` on them. The tempting repair is to give up on the
  XML and read `rec.get("title", "")` instead, which returns an empty string for all 1,747
  records and still prints a success line. Wrapping each fragment in a single element is
  the whole fix.
- **The vial label is inside `LIBRARY_NAME`**, as `vial_<11 digits>`, and in no dedicated
  field. 1,679 of the 1,747 runs join `PHENO.viallabel`; all 68 that do not carry
  `_reference_` in the library name, and no joining run does — they are reference material
  rather than cohort animals. An inner join therefore drops exactly those 68 silently,
  which is the right result but only if you know it happened rather than meeting a count
  you cannot explain later.

**Retrieval needs no SRA client.** Every run in this project is mirrored by ENA and served
over plain HTTPS, so `curl` is enough. ENA's portal API is the documented index —
`https://www.ebi.ac.uk/ena/portal/api/filereport?accession=PRJNA908279&result=read_run&fields=run_accession,fastq_ftp`
— and the path is also derivable from the run accession, which is what gets you the files
on a day when the API is unwell. It answered that query once on 2026-10-16 and then
returned HTTP 500 repeatedly, while the files themselves stayed available throughout:

```python
import csv, os, urllib.error, urllib.request
from collections import Counter

INV = "Data/motrpac/SRA_INVENTORY_PRJNA908279.csv"      # written by the block above
FTP = "https://ftp.sra.ebi.ac.uk/vol1/fastq"

def ena_path(acc):
    """ENA's directory rule is keyed on the LENGTH of the accession, nothing semantic."""
    n = len(acc)
    if n == 9:  return f"{acc[:6]}/{acc}"
    if n == 10: return f"{acc[:6]}/00{acc[-1]}/{acc}"
    if n == 11: return f"{acc[:6]}/0{acc[-2:]}/{acc}"
    if n == 12: return f"{acc[:6]}/{acc[-3:]}/{acc}"
    raise ValueError(f"unexpected accession length: {acc}")

runs = list(csv.DictReader(open(INV)))
print(f"{len(runs)} runs in the inventory:",
      dict(Counter(r["strategy"] for r in runs)))

# one run per assay, checked rather than assumed — a HEAD costs nothing, and a 404 from a
# mistaken directory rule is indistinguishable from a run that was withdrawn
first = {}
for r in runs:
    first.setdefault(r["strategy"], r)

total = 0
for strategy, r in sorted(first.items()):
    acc = r["run"]
    url = f"{FTP}/{ena_path(acc)}/{acc}_1.fastq.gz"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"),
                                    timeout=120) as resp:
            size = int(resp.headers["Content-Length"])
            total += size
            print(f"  {strategy:<14} {acc}  HTTP {resp.status}  {size:>14,} bytes  _1.fastq.gz")
    except urllib.error.HTTPError as e:
        print(f"  {strategy:<14} {acc}  HTTP {e.code}  not on the mirror at {ena_path(acc)}")

print(f"\nmate 1 of three runs is {total/2**30:,.1f} GiB; the project is "
      f"{sum(int(r['bytes']) for r in runs)/1e12:,.2f} TB in total")
```

Run 2026-10-16:

```
1747 runs in the inventory: {'Bisulfite-Seq': 416, 'RNA-Seq': 915, 'ATAC-seq': 416}
  ATAC-seq       SRR25605233  HTTP 200   1,012,782,053 bytes  _1.fastq.gz
  Bisulfite-Seq  SRR25320981  HTTP 200   1,556,736,561 bytes  _1.fastq.gz
  RNA-Seq        SRR25251573  HTTP 200   1,553,009,226 bytes  _1.fastq.gz

mate 1 of three runs is 3.8 GiB; the project is 3.67 TB in total
```

The directory rule is ENA's own and it is keyed on the **length** of the accession, not on
anything semantic: nine characters means no second level, ten means `00` plus the last
digit, eleven means `0` plus the last two, twelve means the last three. Get it wrong and
the 404 looks exactly like a withdrawn run, which is why the block checks one accession per
assay instead of assuming the rule held.

Note what this section does **not** do: it does not pull 3.67 TB for you, and paired runs
here are roughly 1.0–1.6 GB per mate, so one tissue-by-timepoint cell is tens of gigabytes.
Decide from the inventory which runs you need and fetch those.

## Two tables, two different questions

The most consequential thing to get right. For the same tissue and assay you have two
tables and they answer different questions:

| column in `PROT_HEART_DA.rda` | distinct values | what it tests |
|---|---|---|
| `adj_p_value` | 73,472 rows | timewise contrasts — each trained timepoint against the sedentary control, **separately per sex** |
| `selection_fdr` | 9,184, one per feature | an F-test of the whole training model `~1+group` against `~1`, repeated down every row belonging to that feature |

9,184 features × 2 sexes × 4 timepoints = 73,472 exactly. Both analyses are in the one
object, on different columns. The retired bucket served the second one as a separate
9,184-row text file, which is why older write-ups describe two tables; nothing was lost
when it closed, because the column was always there.

Which means: **`adj_p_value` inside a `_DA` row is not the training-effect FDR.** It is
the adjusted p for that one sex-by-timepoint contrast. Selecting training-regulated
features on it, rather than on `selection_fdr`, is a different and much weaker analysis
than the one the consortium published.

### `feature_ID` is the key for seven assays out of nine

The arithmetic above holds for `PROT`, `PHOSPHO`, `ACETYL`, `UBIQ` and `TRNSCRPT`, where a
feature is measured once. **It does not hold for `METAB` or `IMMUNO`**, where the same
metabolite or analyte is measured on several platforms and the row key is `feature_ID`
**plus the `dataset` column**. The package calls that column `dataset` in both; the
retired bucket called it `panel` in the immunoassay file, which is worth knowing only if
you still have one of those files on disk.

Measured at `v2.1.0`, heart:

| table | rows | unique `feature_ID` | unique `feature_ID` + platform |
|---|---|---|---|
| `PROT_HEART_DA` | 73,472 | 9,184 | — |
| `METAB_HEART_DA` | 11,440 | 1,309 | **1,430** |
| `IMMUNO_HEART_DA` | 312 | 37 | **39** |

11,440 = 1,430 × 2 × 4 and 312 = 39 × 2 × 4; neither works from the `feature_ID` count.
And a `feature_ID`-only join does not merely lose rows, it **invents** them — joining the
1,430 distinct `(feature_ID, dataset)` keys of `METAB_HEART_DA` on `feature_ID` alone
returns **1,724 rows out of a 1,430-row table**, because a metabolite measured on two
platforms matches itself twice. Keyed on `["feature_ID", "dataset"]` it returns 1,430,
one-to-one.

Check it per tissue rather than assuming, because the two keys coincide wherever
metabolomics ran on one platform: at `v2.1.0` plasma is 1,176 features against **1,268**
keys, while vena cava (213) and hypothalamus (217) are single-platform and identical on
both counts. Asserted for heart in `## Try it`.

### `TRAINING_REGULATED_FEATURES` is per feature **and platform**, and not always eight rows

`TRAINING_REGULATED_FEATURES` is the consortium's selection at **5% FDR**, expanded back
to one row per sex per timepoint. Three things about it that a heart-proteomics example
hides — all measured across its 88 assay-by-tissue cells at `v2.1.0`:

- **The unit is `(feature_ID, platform)`**, with `platform` `NA` for the seven
  single-platform assays, a `metab-*` or panel name for the others, and `meta-reg` for a
  metabolite pooled across platforms. Heart metabolomics is 561 distinct `feature_ID` but
  **568** feature-platform pairs.
- **The row count per unit is `n_sexes × n_timepoints present`**, so 8 in most cells, **4**
  in ovary and testes, **6** in vena cava, and **both 6 and 8 inside one cell** in brown
  adipose metabolomics. Never derive it from a constant.
- **For metabolomics the reference object is the meta-regression one, not the
  per-platform one.** Heart: the selection holds **561** distinct `feature_ID`, which is
  exactly the number of features with `selection_fdr < 0.05` in
  `METAB_HEART_DA_METAREG`, while `METAB_HEART_DA` has **603** `(feature_ID, dataset)`
  keys below that threshold. Check against the wrong object and the consortium's
  selection looks inconsistent with its own data.

For heart proteomics — one platform, both sexes, all four timepoints — it collapses to the
simple case: 693 features, 5,544 rows, exactly the count of features with
`selection_fdr < 0.05` in `PROT_HEART_DA`. That cell is the exception that reads like the
rule.

A cell can also be legitimately empty. The immunoassay measured 46 analytes in ovary and
none reached 5% FDR, so `TRAINING_REGULATED_FEATURES` has **no rows** for `IMMUNO`/`OVARY`
— an empty selection there is the right answer, not a failed download.

## Epigenomics in the package is an excerpt

`ATAC` and `METHYL` ship only `_NORM_DATA_05FDR` objects, and the suffix is doing more work
than it looks. `ATAC_HEART_NORM_DATA_05FDR` has **75 rows** — and 75 is also the number of
`ATAC`/`HEART` features in `TRAINING_REGULATED_FEATURES`, at eight rows each for 600 rows
in total. Both re-measured at `v2.1.0`. So the suffix means "the training-regulated
selection", not "a convenience subset".

The full heart ATAC differential analysis is **728,326 regions × 2 sexes × 4 timepoints =
5,826,608 rows**, of which exactly those 75 pass 5% FDR. Those figures were measured on
2026-08-17 and 2026-08-18, when the full objects were readable on the
`motrpac-rat-training-6mo-extdata` bucket.

**That bucket now refuses anonymous callers, and the full epigenomics objects were never
part of the R data package.** So any epigenome-wide question — your own multiple-testing
correction, a background set of all accessible regions, an enrichment against it — has **no
open route today**. The same goes for the `*_FEATURE_ANNOT` annotation tables, which were
also bucket-only and are not among the 206 package objects.

What stays open for the two epigenomic assays is the 5% FDR excerpt for eight tissues each
— brown adipose, heart, hippocampus, kidney, liver, lung, gastrocnemius and subcutaneous
white adipose — plus `ATAC_META` and `METHYL_META` sample metadata. That is enough to ask
what the consortium called significant and in which samples, and not enough to re-derive
it or to put it on a genome-wide background.

If you need the full matrices, the consortium's own Data Hub is where they are distributed,
behind an account this skill does not use and cannot promise you — *Do not route through
the Data Hub API* above explains why the programmatic endpoints are not an option either.
Treat an epigenome-wide reanalysis as blocked on a human asking the consortium, and do not
plan one on the strength of the excerpt.

## Objects pyreadr cannot read

Most of the 206 objects are data frames or character vectors and convert cleanly. These do
not. Checked one by one on 2026-08-18 with pyreadr 0.5.3, and re-confirmed as a complete set
on 2026-10-16 under pyreadr 0.5.7 and again on 2026-12-12 under pyreadr 0.5.9 — the
whole-release fetch above reports exactly these eight and no others:

| object | how it fails |
|---|---|
| `METAB_NORM_DATA_NESTED` | empty dict |
| `IMMUNO_NORM_DATA_NESTED` | empty dict |
| `GRAPH_COMPONENTS` | empty dict |
| `REPFDR_INPUTS`, `REPFDR_RES` | empty dict |
| `GENE_UNIVERSES` | empty dict |
| `PATHWAY_PARENTS` | empty dict |
| `GRAPH_PW_ENRICH` | raises `LibrdataError` |

`METAB_NORM_DATA_NESTED` is 13 metabolomics platforms, each a list of tissues, each a data
frame — a shape a pandas dict cannot express. Flat equivalents exist for two of them
(`METAB_NORM_DATA_FLAT`, `IMMUNO_NORM_DATA_FLAT`); reach for those first, but read
*Joining a matrix to the animals* before you do — they are keyed on `pid`, not
`viallabel`, and the nested originals are not. Note that
`GRAPH_STATES` **does** read fine (34,244 × 10), so do not assume everything with `GRAPH`
in the name needs R. When there is no flat version, export once from R and work in
whatever you like afterwards:

```r
tag  <- "v2.1.0"
base <- sprintf("https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/%s/data", tag)
out  <- "Data/motrpac/nested"
dir.create(out, recursive = TRUE, showWarnings = FALSE)

name <- "METAB_NORM_DATA_NESTED"
rda  <- file.path(out, paste0(name, ".rda"))
if (!file.exists(rda)) download.file(file.path(base, paste0(name, ".rda")), rda,
                                     mode = "wb", quiet = TRUE)

env <- new.env()
obj <- get(load(rda, envir = env)[1], envir = env)

n <- 0
for (platform in names(obj)) {
  for (tissue in names(obj[[platform]])) {
    df <- obj[[platform]][[tissue]]
    f  <- file.path(out, sprintf("%s__%s__%s.csv", name, platform, gsub("-", "", tissue)))
    write.csv(cbind(feature = rownames(df), df), f, row.names = FALSE)
    n <- n + 1
  }
}
cat(sprintf("%d platforms, %d tables written to %s\n", length(obj), n, out))
cat("platforms:", paste(names(obj), collapse = ", "), "\n")
```

Run 2026-10-16 under R 4.3.3:

```
13 platforms, 113 tables written to Data/motrpac/nested
platforms: metab-t-amines, metab-t-acoa, metab-t-nuc, metab-t-oxylipneg, metab-t-ka, metab-t-etamidpos, metab-t-tca, metab-u-lrppos, metab-u-lrpneg, metab-u-hilicpos, metab-u-rppos, metab-u-rpneg, metab-u-ionpneg
```

`metab-t-*` are targeted platforms and `metab-u-*` untargeted; the same metabolite can
appear on several, which is what the meta-regression objects exist to reconcile. Note
that `load()` returns the object *name*, not the object — assigning `x <- load(f)` gives
you a string, which is a routine way to lose an hour.

## Joining a matrix to the animals

Per-tissue `_NORM_DATA` objects are wide: the four identifier columns `feature`,
`feature_ID`, `tissue`, `assay`, then **one column per sample**, headed by `viallabel`.
That is the key into `PHENO`, and it is what makes cross-assay and cross-tissue
integration possible at all — the same animal's `pid` appears under a different vial label
in every assay.

**The two flat tables are keyed differently, and merging them on `viallabel` fails
silently.** `METAB_NORM_DATA_FLAT` and `IMMUNO_NORM_DATA_FLAT` hold every tissue in one
object, so their sample columns cannot be vial labels — they are **8-digit `pid`**, the
animal, where the per-tissue matrices carry 11-digit vial labels. Measured at `v2.1.0`:
none of the 54 metabolomics column names appears in `PHENO$viallabel` and all 54 appear in
`PHENO$pid`. Merge them on `viallabel` and every phenotype column comes back `NA` for all
778,626 rows, with no error — the shape is right and the content is empty. They also add a
fifth identifier column `dataset`, which has to go into `id_vars` or the platform label
becomes a sample. `METAB_NORM_DATA_NESTED` does not share the problem: its per-platform,
per-tissue frames are vial-label-headed like everything else.

So decide the key from the header rather than assuming it, and collapse `PHENO` to one row
per animal when it is `pid` — `PHENO` has 6,156 rows for 147 rats, one per vial.

```python
import os, re, urllib.request
import pandas as pd, pyreadr

TAG  = "v2.1.0"
BASE = f"https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/{TAG}/data"
OUT  = "Data/motrpac"
os.makedirs(OUT, exist_ok=True)

def fetch(name):
    p = os.path.join(OUT, name + ".rda")
    if not os.path.exists(p):
        urllib.request.urlretrieve(f"{BASE}/{name}.rda", p)
    tables = pyreadr.read_r(p)
    assert tables, f"{name} is not a data.frame — pyreadr returns {{}}, not an error"
    return list(tables.values())[0]

pheno = fetch("PHENO")
WANT  = ["pid", "sex", "key.anirandgroup", "key.agegroup", "key.intervention", "key.sacrificetime"]

def to_long(name):
    mat  = fetch(name)
    ids  = [c for c in mat.columns if not re.fullmatch(r"\d+", str(c))]
    samp = [c for c in mat.columns if re.fullmatch(r"\d+", str(c))]
    key  = "viallabel" if len(str(samp[0])) == 11 else "pid"      # 11 digits vs 8
    long = mat.melt(id_vars=ids, var_name=key, value_name="value").astype({key: str})
    ann  = pheno[[key] + [c for c in WANT if c != key]].astype({key: str}).drop_duplicates(key)
    out  = long.merge(ann, on=key, how="left")
    print(f"  {name:26} {mat.shape[0]:>6,} x {mat.shape[1]:<3} | id cols {ids}")
    print(f"  {'':26} {len(samp):>3} sample columns keyed on {key:9} | long {len(out):>9,} rows "
          f"| unmatched {int(out['sex'].isna().sum())}")
    return out

heart = to_long("TRNSCRPT_HEART_NORM_DATA")
to_long("PROT_HEART_NORM_DATA")
flat  = to_long("METAB_NORM_DATA_FLAT")
to_long("IMMUNO_NORM_DATA_FLAT")

print("\nage groups     :", sorted(heart["key.agegroup"].dropna().unique()))
print("design cells, heart transcriptomics:")
print(heart.drop_duplicates("viallabel").groupby(["key.anirandgroup", "sex"]).size().unstack(fill_value=0))
print("\ndesign cells, metabolomics (animal level, all tissues):")
print(flat.drop_duplicates("pid").groupby(["key.anirandgroup", "sex"]).size().unstack(fill_value=0))

dest = os.path.join(OUT, "TRNSCRPT_HEART_long.csv.gz")
heart.to_csv(dest, index=False, compression="gzip")
print("\nwrote", dest, f"{os.path.getsize(dest):,} bytes")
```

Run 2026-10-16:

```
  TRNSCRPT_HEART_NORM_DATA   14,445 x 54  | id cols ['feature', 'feature_ID', 'tissue', 'assay']
                              50 sample columns keyed on viallabel | long   722,250 rows | unmatched 0
  PROT_HEART_NORM_DATA        9,184 x 64  | id cols ['feature', 'feature_ID', 'tissue', 'assay']
                              60 sample columns keyed on viallabel | long   551,040 rows | unmatched 0
  METAB_NORM_DATA_FLAT       14,419 x 59  | id cols ['feature', 'feature_ID', 'tissue', 'assay', 'dataset']
                              54 sample columns keyed on pid       | long   778,626 rows | unmatched 0
  IMMUNO_NORM_DATA_FLAT         720 x 64  | id cols ['feature', 'feature_ID', 'tissue', 'assay', 'dataset']
                              59 sample columns keyed on pid       | long    42,480 rows | unmatched 0

age groups     : ['6 months']
design cells, heart transcriptomics:
sex                                female  male
key.anirandgroup
Eight-week program Control Group        5     5
Eight-week program Training Group       5     5
Four-week program                       5     5
One-week program                        5     5
Two-week program                        5     5

design cells, metabolomics (animal level, all tissues):
sex                                female  male
key.anirandgroup
Eight-week program Control Group        6     5
Eight-week program Training Group       6     5
Four-week program                       6     6
One-week program                        5     5
Two-week program                        5     5

wrote Data/motrpac/TRNSCRPT_HEART_long.csv.gz 5,473,930 bytes
```

Five animals per sex per group in heart transcriptomics — six in some metabolomics cells.
**This is a small design**, and the number that matters for power is that cell size, not
the 14,445 features. Sample counts differ by assay on the same tissue —
`PROT_HEART_NORM_DATA` is 9,184 × 64, so 60 sample columns against transcriptomics' 50 —
so count them per object rather than carrying one number across a manuscript. The `0` in
the `unmatched` column is the check that matters; it is what the `viallabel` assumption
turns into 778,626.

**Check `OUTLIERS` yourself; the matrices are not consistently cleaned.** It lists 79
sample-level exclusions with reasons, across all eight assays that have any. Verified
2026-08-18: the flagged liver transcriptomics sample (reason `PC2`) is **still a column**
in `TRNSCRPT_LIVER_NORM_DATA`, while the flagged liver proteomics sample — a suspected
sex mismatch or sample swap — is **not** in `PROT_LIVER_NORM_DATA`. Drop them explicitly
if you re-derive anything, and prefer
`TRAINING_REGULATED_NORM_DATA_NO_OUTLIERS` over `TRAINING_REGULATED_NORM_DATA` when you
want the cleaned version of that object.

## Installing the R packages, and why it usually fails

If you are working in R and want the packages rather than individual objects, know that
`remotes::install_github("MoTrPAC/MotrpacRatTraining6moData")` frequently does not work.
The repository is roughly 400 MB and GitHub's tarball endpoint times out generating the
archive — **intermittently**, which is the worst kind:
`https://api.github.com/repos/MoTrPAC/MotrpacRatTraining6moData/tarball/v2.1.0` returned
**HTTP 504** on both attempts made 2026-08-17 and **HTTP 200** on 2026-08-18. The
package's own README calls it intermittent too. The codeload archive is a different
endpoint and answered 200 on both days:

```r
options(timeout = 3600)
dir.create("motrpac_pkg", showWarnings = FALSE)
tarball <- "motrpac_pkg/MotrpacRatTraining6moData-v2.1.0.tar.gz"
download.file(
  "https://codeload.github.com/MoTrPAC/MotrpacRatTraining6moData/tar.gz/refs/tags/v2.1.0",
  tarball, mode = "wb")
install.packages(tarball, repos = NULL, type = "source")
library(MotrpacRatTraining6moData)
data(PHENO); dim(PHENO)
```

**This block has never been executed to completion.** On 2026-08-17 and 2026-08-18 the
codeload URL answered HTTP 200 and had transferred 215 MB after 420 seconds without finishing,
so the download works and is simply slow; `install.packages()` on the result was not
reached. On 2026-10-16 the verifying environment could not reach codeload at all. Two other
blocks were not re-run on that date either; `verified:` in the frontmatter names all three
and why. The citable alternative is the
Zenodo snapshot of the same tag, DOI `10.5281/zenodo.16851449`, a 399 MB zip.

Either way, prefer the per-object route above unless you specifically want the analysis
package's functions — pulling 400 MB to read one 460 kB table is a poor trade, and it is
the reason this skill is built the way it is.

## Limits worth stating in a write-up

- **Rat, not human.** MoTrPAC has a human arm, and **none of the routes in this skill
  serve any of it**: the packages are rat-only, every open omics object is `pass1b-06`,
  and the four GEO series are *Rattus norvegicus*. Do not plan around obtaining human MoTrPAC
  data here. Map with
  `RAT_TO_HUMAN_GENE` — 21,461 rows joining rat symbol, RGD, NCBI, Ensembl and UniProt
  identifiers to a human ortholog symbol — and say in the text that you did, because
  one-to-many and absent orthologs are silent otherwise.
- **The annotation is old.** Transcript features are built against Ensembl release 95 on
  **Rnor_6.0**, superseded by mRatBN7.2. Coordinates from `ATAC` and `METHYL` features,
  which are genomic intervals, are on that build and must be lifted before they meet
  anything modern.
- **Sex is a factor, not a nuisance.** Every differential analysis is per-sex by design,
  and the published headline was how much of the response differs between sexes. Pooling
  the sexes discards the finding. Two tissues are single-sex by anatomy (ovary, testes)
  and one — vena cava — is missing its female 1-week and 2-week samples, so a
  sex-difference statement there rests on 4w and 8w only.
- **Timepoints are training duration, not time of day.** `comparison_group` counts weeks
  of training. Circadian information is separate, in `PHENO` columns including
  `key.sacrificetime`.
- **`IMMUNO` is a targeted panel**, tens of analytes, not a discovery assay — 17
  per-tissue objects, 26 to 54 analytes each (26 to 60 analyte-panel keys) across six
  panels in total, measured at `v2.1.0`. Absence of a protein means it was not on the
  panel; absence of a tissue means the assay was not run there, and that shows up as the
  object simply not existing, so the fetch 404s rather than returning an empty frame.
- **One intervention.** Progressive treadmill endurance training. Nothing here speaks to
  resistance training, and the acute-exercise arm is not in this release.

## Try it

A self-contained check on the one open route, on the claim that decides whether this
resource fits an aging question, and on the four places where a technique that works on
heart proteomics silently produces a wrong answer somewhere else. Public data, no account,
no key.

**Data** — eight objects from `MotrpacRatTraining6moData` at tag `v2.1.0` (code MIT, data
CC BY 4.0):

    https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/PHENO.rda
    https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/PROT_HEART_DA.rda
    https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/METAB_HEART_DA.rda
    https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/METAB_HEART_DA_METAREG.rda
    https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/METAB_VENACV_DA.rda
    https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/IMMUNO_HEART_DA.rda
    https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/METAB_NORM_DATA_FLAT.rda
    https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/v2.1.0/data/TRAINING_REGULATED_FEATURES.rda

About 30 MB in total, no licence acceptance and no account. Heart proteomics is the
well-behaved case; heart metabolomics, vena cava metabolomics and the heart immunoassay are
the ones that break a heart-proteomics-shaped pipeline. Last confirmed reachable
2026-12-12. Needs `pip install pyreadr pandas numpy`.

Every cross-check here is now **inside the package**. An earlier version of this section
validated the package objects against the plain-text bucket tables; that bucket stopped
serving anonymous callers and the checks were rewritten against the package's own
`_DA_METAREG` and per-tissue `IMMUNO_*_DA` objects, which carry the same two analyses.

```python
import os, re, urllib.error, urllib.request
import numpy as np, pandas as pd, pyreadr

TAG = "v2.1.0"
PKG = f"https://raw.githubusercontent.com/MoTrPAC/MotrpacRatTraining6moData/{TAG}/data"
os.makedirs("motrpac_check", exist_ok=True)

def rda(name):
    p = os.path.join("motrpac_check", name + ".rda")
    if not os.path.exists(p):
        urllib.request.urlretrieve(f"{PKG}/{name}.rda", p)
    tables = pyreadr.read_r(p)
    assert tables, f"{name} is not a data.frame — pyreadr returns {{}}, not an error"
    return list(tables.values())[0]

pheno = rda("PHENO")
trf   = rda("TRAINING_REGULATED_FEATURES")
trf["platform"] = trf["platform"].fillna("NA")          # NA for the 7 single-platform assays

# 1. what cohort is this? the answer is in PHENO, not in the file names
print("PHENO rows / age groups / protocols :", len(pheno),
      sorted(pheno["key.agegroup"].unique()), sorted(pheno["key.protocol"].unique()))
assert sorted(pheno["key.agegroup"].unique()) == ["6 months"]

# 2. a _DA table is sex x timepoint contrasts, and feature_ID is the key only for the
#    seven single-platform assays
prot = rda("PROT_HEART_DA")
nfeat, nsex, ntime = (prot["feature_ID"].nunique(), prot["sex"].nunique(),
                      prot["comparison_group"].nunique())
print("PROT_HEART_DA rows                  :", len(prot),
      f"= {nfeat} features x {nsex} sexes x {ntime} timepoints")
assert len(prot) == nfeat * nsex * ntime == 73472

# 3. METAB breaks that key, and the package ships the two analyses as SEPARATE objects.
#    METAB_*_DA keeps one row per feature per platform; METAB_*_DA_METAREG collapses a
#    metabolite measured on several platforms into one. Joining them on feature_ID alone
#    is the easy mistake: it pairs a per-platform FDR with a meta-regression one.
metab = rda("METAB_HEART_DA")
mreg  = rda("METAB_HEART_DA_METAREG")
mk    = metab.drop_duplicates(["feature_ID", "dataset"])
naive = mk[["feature_ID", "selection_fdr"]].merge(
            mreg[["feature_ID", "selection_fdr"]].drop_duplicates(),
            on="feature_ID", suffixes=("_perplatform", "_metareg"))
print("METAB_HEART_DA keys / features      :", len(mk), metab["feature_ID"].nunique(),
      "| METAREG features:", mreg["feature_ID"].nunique(),
      f"| cross-join on feature_ID -> {len(naive)} rows, max |d FDR| "
      f"{float(np.nanmax(np.abs(naive.selection_fdr_perplatform - naive.selection_fdr_metareg))):.1e}")
assert metab["feature_ID"].nunique() == 1309 < len(mk) == 1430
assert len(metab) == 1430 * nsex * ntime
assert float(np.nanmax(np.abs(naive.selection_fdr_perplatform - naive.selection_fdr_metareg))) > 0.5

# 4. the design is not a full grid everywhere: female vena cava has no 1w or 2w sample
ven = rda("METAB_VENACV_DA")
cells = ven.groupby("sex")["comparison_group"].unique().apply(sorted).to_dict()
print("METAB_VENACV_DA rows                :", len(ven), "| timepoints per sex:", cells)
assert len(ven) % (2 * 4) != 0 and cells["female"] == ["4w", "8w"]

# 5. the immunoassay is a per-tissue object like every other assay, keyed feature_ID +
#    dataset (the panel). It exists for exactly the 17 tissues the assay ran on, so a
#    tissue it never touched has NO object and the fetch 404s - there is no empty frame.
imm  = rda("IMMUNO_HEART_DA")
immk = imm.drop_duplicates(["feature_ID", "dataset"])
print("IMMUNO_HEART_DA rows / keys / feats :", len(imm), len(immk), imm["feature_ID"].nunique(),
      "| panels:", imm["dataset"].nunique())
assert len(imm) == len(immk) * nsex * ntime
try:
    urllib.request.urlopen(urllib.request.Request(
        f"{PKG}/IMMUNO_VENACV_DA.rda", method="HEAD"), timeout=60)
    raise AssertionError("IMMUNO_VENACV_DA.rda exists — immunoassay coverage has changed")
except urllib.error.HTTPError as e:
    print("IMMUNO_VENACV_DA.rda                : HTTP", e.code,
          "- no object, the immunoassay never ran on vena cava")
    assert e.code == 404

# 6. the two _FLAT matrices are keyed on pid (8 digits), not viallabel (11)
flat = rda("METAB_NORM_DATA_FLAT")
samp = [str(c) for c in flat.columns if re.fullmatch(r"\d+", str(c))]
print("METAB_NORM_DATA_FLAT sample columns :", len(samp),
      "| in PHENO.viallabel:", len(set(samp) & set(pheno.viallabel.astype(str))),
      "| in PHENO.pid:", len(set(samp) & set(pheno.pid.astype(str))))
assert set(samp) & set(pheno.viallabel.astype(str)) == set()
assert set(samp) <= set(pheno.pid.astype(str))

# 7. TRAINING_REGULATED_FEATURES: the unit is (feature_ID, platform), and the row count per
#    unit is n_sexes x n_timepoints present - 8, 6 or 4, not always 8
for assay, tissue, expect in [("PROT", "HEART", 8), ("TRNSCRPT", "OVARY", 4),
                              ("METAB", "VENACV", 6), ("IMMUNO", "HEART", 8)]:
    sel = trf[(trf.assay == assay) & (trf.tissue == tissue)]
    per = sorted(int(x) for x in sel.groupby(["feature_ID", "platform"]).size().unique())
    print(f"TRF {assay:8} {tissue:6} {sel.feature_ID.nunique():>5} features, "
          f"{sel.drop_duplicates(['feature_ID','platform']).shape[0]:>5} feature-platform pairs, "
          f"{len(sel):>6} rows, {per} rows each")
    assert per == [expect]
    assert len(sel) == sel.drop_duplicates(["feature_ID", "platform"]).shape[0] * expect

# 8. TRF is the FDR<0.05 selection of the matching object. For metabolomics the matching
#    object is the META-REGRESSION one, and TRF carries a feature once per platform it was
#    selected on PLUS a 'meta-reg' row - so count features, not pairs.
selp = trf[(trf.assay == "PROT")   & (trf.tissue == "HEART")]
selm = trf[(trf.assay == "METAB")  & (trf.tissue == "HEART")]
selI = trf[(trf.assay == "IMMUNO") & (trf.tissue == "HEART")]
print("TRF vs object at FDR<0.05 — PROT/HEART features :",
      selp.feature_ID.nunique(), "vs", prot[prot.selection_fdr < 0.05].feature_ID.nunique())
print("                            METAB/HEART features:",
      selm.feature_ID.nunique(), "vs", mreg[mreg.selection_fdr < 0.05].feature_ID.nunique(),
      f"(pairs {selm.drop_duplicates(['feature_ID','platform']).shape[0]}: "
      f"{(selm.platform == 'meta-reg').groupby(selm.feature_ID).any().sum()} meta-reg + "
      f"{selm[selm.platform != 'meta-reg'].drop_duplicates(['feature_ID','platform']).shape[0]} per-platform)")
print("                            IMMUNO/HEART pairs  :",
      selI.drop_duplicates(["feature_ID", "platform"]).shape[0], "vs",
      int(immk.selection_fdr.lt(0.05).sum()))
assert selp.feature_ID.nunique() == prot[prot.selection_fdr < 0.05].feature_ID.nunique() == 693
assert selm.feature_ID.nunique() == mreg[mreg.selection_fdr < 0.05].feature_ID.nunique() == 561
assert selI.drop_duplicates(["feature_ID", "platform"]).shape[0] == int(immk.selection_fdr.lt(0.05).sum()) == 5

print("\nage groups in the open omics release:", sorted(pheno["key.agegroup"].unique()))
```

What it printed on 2026-12-12:

```
PHENO rows / age groups / protocols : 6156 ['6 months'] ['phase 1b']
PROT_HEART_DA rows                  : 73472 = 9184 features x 2 sexes x 4 timepoints
METAB_HEART_DA keys / features      : 1430 1309 | METAREG features: 1210 | cross-join on feature_ID -> 1229 rows, max |d FDR| 8.8e-01
METAB_VENACV_DA rows                : 1278 | timepoints per sex: {'female': ['4w', '8w'], 'male': ['1w', '2w', '4w', '8w']}
IMMUNO_HEART_DA rows / keys / feats : 312 39 37 | panels: 2
IMMUNO_VENACV_DA.rda                : HTTP 404 - no object, the immunoassay never ran on vena cava
METAB_NORM_DATA_FLAT sample columns : 54 | in PHENO.viallabel: 0 | in PHENO.pid: 54
TRF PROT     HEART    693 features,   693 feature-platform pairs,   5544 rows, [8] rows each
TRF TRNSCRPT OVARY    896 features,   896 feature-platform pairs,   3584 rows, [4] rows each
TRF METAB    VENACV    23 features,    23 feature-platform pairs,    138 rows, [6] rows each
TRF IMMUNO   HEART      4 features,     5 feature-platform pairs,     40 rows, [8] rows each
TRF vs object at FDR<0.05 — PROT/HEART features : 693 vs 693
                            METAB/HEART features: 561 vs 561 (pairs 568: 60 meta-reg + 508 per-platform)
                            IMMUNO/HEART pairs  : 5 vs 5

age groups in the open omics release: ['6 months']
```

**Expect**

Invariants — these hold regardless of release, and a failure means this skill is wrong,
not that upstream moved:

- `PHENO` has exactly **one** age group. Any second value means an aged arm has been
  released into the omics package and every "young adult only" statement above needs
  revisiting — which is a good outcome, not a bug, but it must be noticed.
- A `_DA` table has `n_keys × n_sexes × n_timepoints_present` rows, where the key is
  `feature_ID` for the single-platform assays and `feature_ID` **+ `dataset`** for `METAB`
  and `IMMUNO`. Treating it as one row per `feature_ID` is the most common way to misread
  these objects, and on metabolomics it does not even produce a whole number.
- `n_timepoints_present` is not always four and `n_sexes` is not always two. Ovary and
  testes are single-sex; vena cava has no female 1w or 2w. Count them, never assume them.
- `METAB_{TISSUE}_DA` and `METAB_{TISSUE}_DA_METAREG` are **different analyses of the
  same tissue**, not two copies of one. Joining them on `feature_ID` alone pairs a
  per-platform FDR with a meta-regression FDR; the assertion here is that the worst
  disagreement it produces is larger than 0.5, which is the size of error that silently
  survives into a results table.
- The immunoassay is a per-tissue object like every other assay. For a tissue it never ran
  on there is **no object**, so the fetch returns 404 — assert on that, not on a row count.
- Sample columns in `METAB_NORM_DATA_FLAT` and `IMMUNO_NORM_DATA_FLAT` are `pid`, and are
  **disjoint from `PHENO$viallabel`**. A `viallabel` merge on them returns a full-size
  frame with every phenotype column `NA`.
- `TRAINING_REGULATED_FEATURES` for a tissue and assay holds the `(feature_ID, platform)`
  pairs selected at 5% FDR, at `n_sexes × n_timepoints` rows each. Counted as **features**
  it equals the count below 5% FDR in the matching object — `selection_fdr` in the `_DA`
  object for a single-platform assay, and in the **`_DA_METAREG`** object for metabolomics.
  Counted as **pairs** it does not, because a metabolite appears once per platform it was
  selected on plus a `meta-reg` row.
- pyreadr returns a truthy dict for every object here. The assertion inside `rda()` is
  what stops an empty dict from becoming a confusing `IndexError` later.

Observed 2026-12-12 against tag **v2.1.0** — these move when the consortium re-releases,
so a mismatch is drift to investigate rather than a failure:

- `PHENO` 6,156 rows · age groups `['6 months']` · protocols `['phase 1b']`
- `PROT_HEART_DA` 73,472 rows = 9,184 features × 2 sexes × 4 timepoints
- `METAB_HEART_DA` 1,430 feature-platform keys over 1,309 distinct `feature_ID`;
  `METAB_HEART_DA_METAREG` 1,210 features; the cross-join on `feature_ID` returns 1,229
  rows with a worst FDR disagreement of 8.8e-01
- `METAB_VENACV_DA` 1,278 rows, female `4w 8w` only
- `IMMUNO_HEART_DA` 312 rows = 39 analyte-panel keys over 37 analytes on 2 panels, and
  `IMMUNO_VENACV_DA.rda` is a 404
- `METAB_NORM_DATA_FLAT` 54 `pid` columns, none of them a vial label
- training-regulated: heart proteins 693 features / 5,544 rows · ovary transcripts 896 /
  3,584 · vena cava metabolites 23 / 138 · heart immunoassay 4 features but 5
  feature-panel pairs / 40 rows
- the selection matches its source object at 5% FDR: heart proteins 693 = 693, heart
  metabolites 561 features = 561 in the meta-regression object (568 pairs, being 60
  `meta-reg` plus 508 per-platform), heart immunoassay 5 pairs = 5

## Sources

- MoTrPAC — https://www.motrpac.org/
- Data Hub (portal, browsable by hand) — https://motrpac-data.org/
- Data package — https://github.com/MoTrPAC/MotrpacRatTraining6moData
- Analysis package — https://github.com/MoTrPAC/MotrpacRatTraining6mo
- Physiology package, includes the 18-month arm, GPL-3 —
  https://github.com/MoTrPAC/MotrpacRatTrainingPhysiologyData
- White adipose companion package, MIT —
  https://github.com/MoTrPAC/MotrpacRatTraining6moWATData
- Zenodo snapshots of the data package — https://doi.org/10.5281/zenodo.7877121
- GEO SuperSeries — https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE242358
- BioProject PRJNA908279, the raw-read deposit — https://www.ncbi.nlm.nih.gov/bioproject/PRJNA908279
- ENA mirror of the same runs, anonymous HTTPS — https://www.ebi.ac.uk/ena/browser/view/PRJNA908279
- MoTrPAC Study Group (2024) *Nature* 629, 174-183 —
  https://doi.org/10.1038/s41586-023-06877-w
- Sanford et al. (2020) *Cell* 181, 1464-1474 —
  https://doi.org/10.1016/j.cell.2020.06.004
- Schenk et al. (2024) *Function* 5, zqae014 — adult and aged rat physiology —
  https://doi.org/10.1093/function/zqae014
- Amar et al. (2024) *Cell Metabolism* 36, 1411-1429 — mitochondrial response across
  tissues — https://doi.org/10.1016/j.cmet.2023.12.021
- Many et al. (2024) *Nature Metabolism* 6, 963-979 — white adipose companion —
  https://doi.org/10.1038/s42255-023-00959-9

Licences, precisely: the main data package states MIT for its code and CC BY 4.0 for its
data; the analysis and white adipose packages are MIT; the physiology package is GPL-3.
Acknowledge MoTrPAC as the source and name the dataset version you used — the consortium's
data use agreement asks for both, and nothing else makes the analysis reproducible.
