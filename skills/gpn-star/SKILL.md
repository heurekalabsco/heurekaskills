---
name: gpn-star
description: Score DNA variants with GPN-Star, a phylogeny-aware genomic language model, by reading its released genome-wide calibrated LLRs (Apache-2.0, human hg38 and five model organisms) with ranged reads, or by running a checkpoint (MIT) on an aligned interval on CPU. Scores are model predictions, not pathogenicity calls.
category: models
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [genomic-language-model, variant-effect, conservation, huggingface, hg38]
covers: [gpn-star, gpn, genomic language model, dna language model, variant effect prediction, vep, log-likelihood ratio, llr, calibrated llr, functional constraint, conservation, whole-genome alignment, multiz100way, cactus447way, songlab, hg38, mm39, galgal6, dm6, ce11, tair10, noncoding variant, missense, parquet, range request, mutation rate calibration]
papers: [doi:10.1038/s41586-026-11005-5]
access: [open]
datasets: [https://huggingface.co/datasets/songlab/gpn-star-scores/resolve/204d08a92bdf07117f5d869db667c45f9029ed48/manifest/release.json, https://huggingface.co/datasets/songlab/gpn-star-scores/resolve/204d08a92bdf07117f5d869db667c45f9029ed48/data/gpn-star-hg38-v100-200m/llr/llr_chr11.parquet, https://huggingface.co/datasets/songlab/gpn-star-scores/resolve/204d08a92bdf07117f5d869db667c45f9029ed48/data/gpn-star-hg38-v100-200m/llr/llr_chr9.parquet, https://huggingface.co/datasets/songlab/gpn-star-scores/resolve/204d08a92bdf07117f5d869db667c45f9029ed48/data/gpn-star-hg38-v100-200m/llr/llr_chr6.parquet, "https://api.genome.ucsc.edu/getData/sequence?genome=hg38;chrom=chr11;start=5227001;end=5227002", https://huggingface.co/api/models/songlab/gpn-star-hg38-v100-200m, https://raw.githubusercontent.com/songlab-cal/gpn/007768a31618fa76c2c3db953e69cc2013f5a79c/tests/fixtures/hg38_chr6_31575665_31575793_multiz100way.npz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: songlab/gpn-star-scores dataset commit 204d08a9 (release manifest at that commit) / songlab/gpn-star-hg38-v100-200m revision 0c949f13 / gpn 0.9.0 (PyPI, tag v0.9.0 commit 007768a3) / torch 2.15.0 / transformers 5.15.0 / huggingface_hub 1.33.0 / numpy 2.5.5 / pandas 3.1.2 / pyarrow 26.0.1 / Python 3.13 on macOS arm64, CPU only / UCSC Genome Browser API
  executed: 4
  unverified: 0
---

# GPN-Star — genomic language model variant scores

GPN-Star (Ye et al., *Nature* 2026) is a genomic language model from the Song lab at UC
Berkeley. It reads a column of a whole-genome alignment — the base in the target species
plus the aligned bases in tens to hundreds of other species, weighted by their phylogenetic
distance — and predicts the masked base. A variant's score is how much less (or more) likely
the model finds the alternate base than the reference one. The authors released those
scores for every position of six genomes, so for most questions there is nothing to run.

**What a score is.** `llr_calibrated` is a log-likelihood ratio, alternate versus reference,
with the mean LLR of a neutral substitution in the same five-base context subtracted. More
negative means more constrained, a larger predicted effect; near zero means the model finds
the substitution about as likely as a neutral one; positive means more likely than neutral.
It is a model prediction of functional constraint. It is **not** a pathogenicity call, a
clinical classification or an effect size, and it says nothing about which gene or tissue is
affected.

**Licences — all permissive, no account, no key.**

| Asset | Licence | Where stated |
| --- | --- | --- |
| `gpn` package (code) | MIT | repository `LICENSE`, PyPI metadata |
| GPN-Star checkpoints, e.g. `songlab/gpn-star-hg38-v100-200m` | MIT | model card metadata, ungated |
| Precomputed scores, `songlab/gpn-star-scores` | Apache-2.0 | dataset card metadata, ungated |

Checked on the Hub API, 2026-12-14. Cite the paper (doi:10.1038/s41586-026-11005-5) when you
use either.

**What it adds to the registry.** `gnomad` and `clinvar` say whether a variant is common or
classified; GPN-Star gives a sequence-based constraint score for any possible substitution,
coding or noncoding, including ones nobody has observed. `ensembl` (VEP) annotates
consequences; GPN-Star scores them. Model files come from the Hub: `huggingface-hub` covers
reading gates and licences there.

## Two routes, and which to use

1. **Read the released scores** (default). Eight score sets: three human models on hg38
   (alignments of 100 vertebrates `v100`, 447 mammals `m447`, 243 primates `p243`) and one
   model each for mouse `mm39`, chicken `gg6`, fly `dm6`, worm `ce11` and arabidopsis
   `tair10`. One Parquet shard per chromosome, three rows per position (one per alternate
   base), 51.4 billion rows in all. A human chromosome shard is about 2–5 GB, but it is split
   into row groups of 1,048,576 rows (487 for `v100` chr6), so one position costs the footer
   plus one row group — about 7.5 MB over HTTP range requests, measured below.
2. **Run a checkpoint.** Needed only for an assembly or alignment the release does not cover,
   or to recompute a value. The model needs the prepared whole-genome alignment for its
   checkpoint, not just a sequence: for `v100` that is the `songlab/multiz100way-pigz` archive,
   42.3 GB compressed. Genome-scale inference wants a GPU; one 128 bp interval runs on a CPU
   in seconds, which is what the second worked example does with the authors' alignment
   fixture.

Recomputing does not reproduce the released value exactly — see *Recomputed versus
released* below.

## Reading the released scores

**Requirements.** Python 3.10 or newer and `pyarrow` (Apache-2.0). The helper adds only the
standard library. It pins the dataset to commit `204d08a9…` so a score you report can be
traced; change `REV` to move to a newer release.

What it checks, because each of these has gone wrong somewhere:

- every range reply is a 206 whose `Content-Range` matches the bytes asked for **and** the
  shard size in the release manifest — a stale or swapped file fails here;
- the shard's row count (from its footer) and schema equal the manifest's;
- each position comes back as exactly one reference base and its three alternates;
- the table's reference base equals the reference genome's base at that position (UCSC API),
  so a wrong build or an off-by-one coordinate raises `RefMismatch` instead of returning a
  plausible score;
- a position the release does not score raises `NotCovered`; a failed request or an
  undocumented reply raises `GPNError`. Neither ever comes back as a number.

```bash
python3 -m pip install "pyarrow>=15"
if [ -e gpnstar.py ]; then echo "gpnstar.py already exists; not overwriting it"; else
cat > gpnstar.py <<'EOF'
"""Read GPN-Star precomputed variant scores (songlab/gpn-star-scores) by HTTP range requests.

Only the Parquet footer and the one row group holding a position are fetched (~7-8 MB),
never the multi-gigabyte chromosome shard. Standard library plus pyarrow.
"""
import http.client
import io
import json
import math
import re
import socket
import time
import urllib.error
import urllib.request

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq

REPO = "https://huggingface.co/datasets/songlab/gpn-star-scores/resolve"
REV = "204d08a92bdf07117f5d869db667c45f9029ed48"  # dataset commit, pinned
UA = {"User-Agent": "heurekaskills-gpn-star/1.0"}
UCSC_DB = {"hg38": "hg38", "mm39": "mm39", "gg6": "galGal6", "dm6": "dm6", "ce11": "ce11"}
SCHEMA = [("chrom", pa.string()), ("pos", pa.int64()), ("ref", pa.string()),
          ("alt", pa.string()), ("llr_calibrated", pa.float32()),
          ("abs_llr_calibrated", pa.float32())]


class GPNError(Exception):
    """A request failed or a reply was not what the release documents."""


class RefMismatch(GPNError):
    """The reference base differs from the reference genome (wrong build or coordinates)."""


class NotCovered(Exception):
    """The release has no score at this position: a documented gap, not a failure."""


def _get(url, headers=None, tries=4):
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={**UA, **(headers or {})})
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.status, r.headers, r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt + 1 < tries:
                time.sleep(2 * (attempt + 1))
                continue
            raise GPNError(f"HTTP {e.code} for {url}") from None
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError) as e:
            if attempt + 1 < tries:
                time.sleep(2 * (attempt + 1))
                continue
            raise GPNError(f"request failed for {url}: {e}") from None
    raise GPNError(f"no response from {url}")


_MANIFEST = None


def manifest():
    """The release manifest at the pinned revision: path -> rows, size, sha256, bounds."""
    global _MANIFEST
    if _MANIFEST is None:
        status, _, body = _get(f"{REPO}/{REV}/manifest/release.json")
        if status != 200:
            raise GPNError(f"manifest: HTTP {status}")
        try:
            files = json.loads(body)["parquet"]["files"]
        except (ValueError, KeyError, TypeError) as e:
            raise GPNError(f"manifest is not the documented shape: {e}") from None
        out = {}
        for f in files:
            if not (isinstance(f, dict) and isinstance(f.get("path"), str)
                    and type(f.get("rows")) is int and type(f.get("size")) is int
                    and isinstance(f.get("coordinate_bounds"), dict)):
                raise GPNError(f"malformed manifest entry: {f!r}")
            out[f["path"]] = f
        if not out:
            raise GPNError("manifest lists no Parquet shards")
        _MANIFEST = out
    return _MANIFEST


def shard(score_set, chrom):
    path = f"data/{score_set}/llr/llr_chr{chrom}.parquet"
    entry = manifest().get(path)
    if entry is None:
        raise GPNError(f"no LLR shard {path} in the release (check the score set and "
                       "chromosome spelling: Parquet names have no 'chr' prefix)")
    return entry


class _Ranged(io.RawIOBase):
    """A seekable file over HTTP Range requests that checks every reply's range and total."""

    def __init__(self, url, size):
        self.url, self.size, self.pos, self.fetched = url, size, 0, 0

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, offset, whence=0):
        self.pos = {0: offset, 1: self.pos + offset, 2: self.size + offset}[whence]
        return self.pos

    def readinto(self, b):
        n = min(len(b), self.size - self.pos)
        if n <= 0:
            return 0
        end = self.pos + n - 1
        status, headers, data = _get(self.url, {"Range": f"bytes={self.pos}-{end}"})
        rng = headers.get("Content-Range", "")
        m = re.fullmatch(r"bytes (\d+)-(\d+)/(\d+)", rng)
        if status != 206 or not m:
            raise GPNError(f"expected a 206 range reply, got HTTP {status} {rng!r}")
        if (int(m[1]), int(m[2]), int(m[3])) != (self.pos, end, self.size):
            raise GPNError(f"range reply {rng!r} does not match the request or the "
                           f"manifest size {self.size}")
        if len(data) != n:
            raise GPNError(f"short read: {len(data)} of {n} bytes")
        b[:n] = data
        self.pos += n
        self.fetched += n
        return n


def _open(entry):
    raw = _Ranged(f"{REPO}/{REV}/{entry['path']}", entry["size"])
    try:
        pf = pq.ParquetFile(pa.PythonFile(raw, mode="r"))
    except (pa.ArrowException, OSError, ValueError) as e:
        if isinstance(e, GPNError):
            raise
        raise GPNError(f"{entry['path']}: not a readable Parquet file: {e}") from None
    if pf.metadata.num_rows != entry["rows"]:
        raise GPNError(f"{entry['path']}: {pf.metadata.num_rows} rows, manifest says {entry['rows']}")
    got = [(f.name, f.type) for f in pf.schema_arrow]
    if got != SCHEMA:
        raise GPNError(f"{entry['path']}: schema {got} is not the documented one")
    return pf, raw


def ref_base(assembly, chrom, pos):
    """The reference base at a one-based position, from the UCSC API."""
    db = UCSC_DB.get(assembly)
    if db is None:
        raise GPNError(f"no reference-genome check available for assembly {assembly!r}")
    url = (f"https://api.genome.ucsc.edu/getData/sequence?genome={db};"
           f"chrom=chr{chrom};start={pos - 1};end={pos}")
    status, _, body = _get(url)
    try:
        dna = json.loads(body)["dna"].upper()
    except (ValueError, KeyError, TypeError, AttributeError):
        raise GPNError(f"UCSC reply for {db} chr{chrom}:{pos} is not the documented shape") from None
    if status != 200 or len(dna) != 1 or dna not in "ACGTN":
        raise GPNError(f"UCSC returned {dna!r} for {db} chr{chrom}:{pos}")
    return dna


def llr(score_set, chrom, pos, check_ref=True):
    """The three calibrated LLRs at one position: {'ref', 'llr': {alt: v}, 'abs_llr': {alt: v}}."""
    if type(pos) is not int or pos < 1:
        raise ValueError(f"pos must be a one-based int, got {pos!r}")
    chrom = str(chrom)
    entry = shard(score_set, chrom)
    lo, hi = entry["coordinate_bounds"]["min"], entry["coordinate_bounds"]["max"]
    if not lo <= pos <= hi:
        raise NotCovered(f"{score_set} {chrom}:{pos} is outside the scored span {lo}-{hi}")
    pf, raw = _open(entry)
    md, ci = pf.metadata, pf.schema_arrow.get_field_index("pos")
    rows = []
    for i in range(md.num_row_groups):
        st = md.row_group(i).column(ci).statistics
        if st is None or not st.has_min_max:
            raise GPNError(f"{entry['path']}: row group {i} has no pos statistics")
        if st.min <= pos <= st.max:
            tb = pf.read_row_group(i)
            rows += tb.filter(pc.equal(tb["pos"], pos)).to_pylist()
    if not rows:
        raise NotCovered(f"{score_set} {chrom}:{pos} has no score in the release")
    refs = {r["ref"] for r in rows}
    alts = sorted(r["alt"] for r in rows)
    if (len(refs) != 1 or not refs <= set("ACGT")
            or alts != sorted(set("ACGT") - refs) or {r["chrom"] for r in rows} != {chrom}):
        raise GPNError(f"{score_set} {chrom}:{pos}: rows are not ref plus three alternates: {rows}")
    vals = [r[k] for r in rows for k in ("llr_calibrated", "abs_llr_calibrated")]
    if not all(isinstance(v, float) and math.isfinite(v) for v in vals):
        raise GPNError(f"{score_set} {chrom}:{pos}: non-finite score in {rows}")
    ref = refs.pop()
    if check_ref:
        genome = ref_base(entry["assembly"], chrom, pos)
        if genome != ref:
            raise RefMismatch(f"{score_set} {chrom}:{pos}: table ref {ref}, genome {genome}")
    return {"score_set": score_set, "chrom": chrom, "pos": pos, "ref": ref,
            "llr": {r["alt"]: r["llr_calibrated"] for r in rows},
            "abs_llr": {r["alt"]: r["abs_llr_calibrated"] for r in rows},
            "bytes_fetched": raw.fetched}


def score(score_set, chrom, pos, ref, alt):
    """The calibrated LLR of one variant; refuses a ref that is not the genome's base."""
    r = llr(score_set, chrom, pos)
    if ref != r["ref"]:
        raise RefMismatch(f"{chrom}:{pos}: you gave ref {ref}, the reference genome has {r['ref']} "
                          "(check the genome build and that the position is one-based)")
    if alt not in r["llr"]:
        raise ValueError(f"alt must be one of {sorted(r['llr'])}, got {alt!r}")
    return r["llr"][alt]
EOF
fi
python3 -c "import gpnstar; print('gpnstar ready, release', gpnstar.REV[:8])"
```

Score variants. Positions are **one-based** and chromosome names have **no `chr` prefix**
(the release's Parquet convention; the BigWig and UCSC views are zero-based and prefixed):

```python
import gpnstar as g

S = "gpn-star-hg38-v100-200m"          # 100-vertebrate model on hg38
for chrom, pos, ref, alt, label in [
    ("11", 5227002, "T", "A", "HBB c.20A>T, p.Glu7Val (sickle cell), genomic strand"),
    ("9", 22124478, "A", "G", "rs10757278, common 9p21 variant"),
]:
    print(f"{label:58s} {g.score(S, chrom, pos, ref, alt):7.3f}")

r = g.llr(S, "6", 31575742)             # all three substitutions at one position
print(r["ref"], r["llr"], f"{r['bytes_fetched']:,} bytes read")
```

Output on 2026-12-14:

```text
HBB c.20A>T, p.Glu7Val (sickle cell), genomic strand        -5.241
rs10757278, common 9p21 variant                             -0.395
A {'C': -8.54699993133545, 'G': -7.303999900817871, 'T': -8.916999816894531} 7,545,256 bytes read
```

The HBB variant is on the gene's minus strand: c.20A>T is T>A on the genome. Converting
HGVS to genomic alleles is `ensembl`'s job (VEP or the REST `variant_recoder`); pass the
genomic ref, which the helper checks.

**Traps in the release, quoted from its dataset card where marked.**

- `abs_llr_calibrated` "is an **independently supplied calibrated score**. It must not be
  calculated as `abs(llr_calibrated)`" — it measures effect magnitude relative to a neutral
  substitution, whatever the direction.
- Values carry three decimals (`-5.241` is stored as the float32 `-5.241000175…`). Report
  them to three.
- Scores are per assembly. hg38 positions do not apply to hg19; lift over first, then let the
  reference check confirm the base.
- The three human score sets come from models trained on different alignments (100
  vertebrates, 447 mammals, 243 primates) and give different values for the same variant.
  `m447` is the dataset card's default configuration. State which you used.
- Entropy shards (`data/<set>/entropy/`) give one position-level constraint score instead of
  per-allele LLRs. Same layout; the helper reads LLR only.

Each `llr()` call re-reads the shard footer, about 7.5 MB per position in all. For more
than a few hundred positions on one chromosome, download the shard once with
`huggingface_hub.hf_hub_download` (pinned to the same revision) and check its `sha256`
against the manifest entry before reading it locally.

## Running a checkpoint on CPU

**Requirements.** Python **3.13** exactly (`gpn` 0.9.0 declares `>=3.13,<3.14`), `gpn` 0.9.0
with its `inference` extra (pulls PyTorch and Transformers 5.15.0), about 1 GB of disk for
the checkpoint (`model.safetensors` is 812 MB) and the Python dependencies. No GPU.

The alignment here is the authors' own test fixture: 128 bp of hg38 chr6 (one-based
31,575,666–31,575,793) sliced from the 100-way alignment, 3.5 KB, pinned by commit and
SHA-256. Every download is checked against a pinned hash: the fixture, the checkpoint
(against the Hub's LFS object id) and the calibration table.

```bash
python3.13 -m venv gpn-env
gpn-env/bin/pip install -q "gpn[inference]==0.9.0"
if [ -e run_model.py ]; then echo "run_model.py already exists; not overwriting it"; else
cat > run_model.py <<'EOF'
"""Run GPN-Star (hg38, 100-vertebrate, 200M) on CPU at one position of a 128 bp alignment fixture."""
import hashlib
import sys
import urllib.request

import numpy as np
import pandas as pd
import torch
from huggingface_hub import hf_hub_download
from transformers import AutoModelForMaskedLM

from gpn import register_auto_classes

MODEL, MODEL_REV = "songlab/gpn-star-hg38-v100-200m", "0c949f132d35619a3eb188b402848c998a3313ae"
WEIGHTS_SHA = "994188342625ae86bf9b43f7463f471a92cfbf0ad80db4848dcdd8a534607f52"
CALIB_SHA = "162ed3d1bc05208a955f0440c4a010c82213632c41870307e701ba011775a5e4"
FIX_URL = ("https://raw.githubusercontent.com/songlab-cal/gpn/"
           "007768a31618fa76c2c3db953e69cc2013f5a79c/tests/fixtures/"
           "hg38_chr6_31575665_31575793_multiz100way.npz")
FIX_SHA = "3e0a627626ce319932add04bd683d2151af7badfe3dc0e122f39c5e8492600c0"
START0, POSITION = 31575665, 76          # fixture starts at 0-based chr6:31575665
VOCAB = "-ACGT?"


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def fail(msg):
    sys.exit(f"FAIL: {msg}")


req = urllib.request.Request(FIX_URL, headers={"User-Agent": "heurekaskills-gpn-star/1.0"})
with urllib.request.urlopen(req, timeout=60) as r:
    fixture = r.read()
if hashlib.sha256(fixture).hexdigest() != FIX_SHA:
    fail("alignment fixture checksum differs from the pinned one")
with open("fixture.npz", "wb") as f:
    f.write(fixture)
with np.load("fixture.npz", allow_pickle=False) as z:
    tokens = z["gpn_star_v100_tokens"].astype(np.int64)        # (128 positions, 100 species)
if tokens.shape != (128, 100):
    fail(f"fixture shape {tokens.shape}, expected (128, 100)")

weights = hf_hub_download(MODEL, "model.safetensors", revision=MODEL_REV)
if sha256(weights) != WEIGHTS_SHA:
    fail("model.safetensors checksum differs from the Hub's LFS oid")
calib = hf_hub_download(MODEL, "calibration_table/llr.parquet", revision=MODEL_REV)
if sha256(calib) != CALIB_SHA:
    fail("calibration table checksum differs from the pinned one")

register_auto_classes("star")
model = AutoModelForMaskedLM.from_pretrained(MODEL, revision=MODEL_REV).eval()

msa = torch.from_numpy(tokens).unsqueeze(0)                      # (1, L, species)
ref = VOCAB[int(msa[0, POSITION, 0])]
input_ids = msa[:, :, :1].clone()
input_ids[0, POSITION, 0] = VOCAB.index("?")                     # mask the human base only
with torch.inference_mode():
    logits = model(input_ids=input_ids, source_ids=msa,
                   target_species=np.array([[0]], dtype=int)).logits[0, POSITION, 0]
acgt = logits[[VOCAB.index(b) for b in "ACGT"]]
raw = {b: float(acgt["ACGT".index(b)] - acgt["ACGT".index(ref)]) for b in "ACGT" if b != ref}

table = pd.read_parquet(calib).set_index("pentanuc_mut")
human = "".join(VOCAB[int(t)] for t in tokens[POSITION - 2:POSITION + 3, 0])
calibrated = {b: raw[b] - float(table.loc[f"{human}_{b}", "llr_neutral_mean"]) for b in raw}

print(f"chr6:{START0 + POSITION + 1} (one-based) ref {ref}, context {human}")
for b in sorted(calibrated):
    print(f"  {ref}>{b}  raw LLR {raw[b]:8.4f}   calibrated {calibrated[b]:8.4f}")
EOF
fi
gpn-env/bin/python run_model.py
```

Output on 2026-12-14 (CPU, 59 to 125 s wall clock across two runs, most of it the 812 MB checkpoint download):

```text
chr6:31575742 (one-based) ref A, context CCATG
  A>C  raw LLR  -9.6283   calibrated  -8.1967
  A>G  raw LLR  -8.3975   calibrated  -7.1015
  A>T  raw LLR -10.3570   calibrated  -8.9049
```

These equal, to four decimals, the values the `gpn` repository pins for this checkpoint and
fixture (`tests/fixtures/published_model_baseline.json`). The calibration subtracts the mean
LLR of neutral substitutions in the same five-base context (`CCATG`), read from the
checkpoint's `calibration_table/llr.parquet`.

**Scoring your own interval** needs the alignment store for the checkpoint
(`songlab/multiz100way-pigz` for `v100`, `songlab/hg38_cactus447way` for `m447`; the model
card names the one it was trained on), extracted and laid out as the `gpn` documentation's
*Alignment data* section describes, then `gpn star vep` or the same masking as above. The
alignment's species set and order must match the checkpoint's.

## Recomputed versus released

At the fixture position the released `v100` scores and the recomputation differ:

| Substitution | Released (`llr_calibrated`) | Recomputed on the 128 bp fixture |
| --- | --- | --- |
| A>C | -8.547 | -8.197 |
| A>G | -7.304 | -7.102 |
| A>T | -8.917 | -8.905 |

Same checkpoint, same calibration table, same position. The difference is the input window:
the fixture puts the position 76 bases into a 128 bp slice, while the genome-wide run scored
each position with its own context. Both are the model's output; for reporting, use the
released value and cite the release commit, so another reader gets the same number.

## Try it

Data: the released `v100` LLR shards for hg38 chromosomes 11, 9 and 6, read by HTTP range
request (about 7.5 MB each, not the 2.6–3.4 GB files), and the UCSC API for reference bases.
All public, no account.

Run: the block below makes a fresh directory and a virtual environment, writes the helper,
scores three positions and drives every failure path with stubbed replies.

Expect:

- **Invariants** — a failure means the skill is wrong: each position returns its reference
  base and exactly the three other bases; the sickle-cell substitution scores far more
  negative than the common 9p21 variant; a wrong reference base raises `RefMismatch`; a
  position outside the scored span raises `NotCovered`; a `chr`-prefixed chromosome, a wrong
  range reply, a short read, a mismatched row count or schema, a malformed manifest, a
  persistent 503, a NaN score or a malformed row set all raise `GPNError`; and fewer than
  20 MB is read per position.
- **Observed values**, 2026-12-14, dataset commit 204d08a9: HBB T>A -5.241, rs10757278 A>G
  -0.395, chr6:31,575,742 A>C/G/T -8.547/-7.304/-8.917. A change here with the same commit
  means the file changed under its commit; a newer `REV` may legitimately differ.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
python3 -m venv .venv && .venv/bin/pip install -q "pyarrow>=15" || exit 1
cat > gpnstar.py <<'EOF'
"""Read GPN-Star precomputed variant scores (songlab/gpn-star-scores) by HTTP range requests.

Only the Parquet footer and the one row group holding a position are fetched (~7-8 MB),
never the multi-gigabyte chromosome shard. Standard library plus pyarrow.
"""
import http.client
import io
import json
import math
import re
import socket
import time
import urllib.error
import urllib.request

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq

REPO = "https://huggingface.co/datasets/songlab/gpn-star-scores/resolve"
REV = "204d08a92bdf07117f5d869db667c45f9029ed48"  # dataset commit, pinned
UA = {"User-Agent": "heurekaskills-gpn-star/1.0"}
UCSC_DB = {"hg38": "hg38", "mm39": "mm39", "gg6": "galGal6", "dm6": "dm6", "ce11": "ce11"}
SCHEMA = [("chrom", pa.string()), ("pos", pa.int64()), ("ref", pa.string()),
          ("alt", pa.string()), ("llr_calibrated", pa.float32()),
          ("abs_llr_calibrated", pa.float32())]


class GPNError(Exception):
    """A request failed or a reply was not what the release documents."""


class RefMismatch(GPNError):
    """The reference base differs from the reference genome (wrong build or coordinates)."""


class NotCovered(Exception):
    """The release has no score at this position: a documented gap, not a failure."""


def _get(url, headers=None, tries=4):
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={**UA, **(headers or {})})
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.status, r.headers, r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt + 1 < tries:
                time.sleep(2 * (attempt + 1))
                continue
            raise GPNError(f"HTTP {e.code} for {url}") from None
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError) as e:
            if attempt + 1 < tries:
                time.sleep(2 * (attempt + 1))
                continue
            raise GPNError(f"request failed for {url}: {e}") from None
    raise GPNError(f"no response from {url}")


_MANIFEST = None


def manifest():
    """The release manifest at the pinned revision: path -> rows, size, sha256, bounds."""
    global _MANIFEST
    if _MANIFEST is None:
        status, _, body = _get(f"{REPO}/{REV}/manifest/release.json")
        if status != 200:
            raise GPNError(f"manifest: HTTP {status}")
        try:
            files = json.loads(body)["parquet"]["files"]
        except (ValueError, KeyError, TypeError) as e:
            raise GPNError(f"manifest is not the documented shape: {e}") from None
        out = {}
        for f in files:
            if not (isinstance(f, dict) and isinstance(f.get("path"), str)
                    and type(f.get("rows")) is int and type(f.get("size")) is int
                    and isinstance(f.get("coordinate_bounds"), dict)):
                raise GPNError(f"malformed manifest entry: {f!r}")
            out[f["path"]] = f
        if not out:
            raise GPNError("manifest lists no Parquet shards")
        _MANIFEST = out
    return _MANIFEST


def shard(score_set, chrom):
    path = f"data/{score_set}/llr/llr_chr{chrom}.parquet"
    entry = manifest().get(path)
    if entry is None:
        raise GPNError(f"no LLR shard {path} in the release (check the score set and "
                       "chromosome spelling: Parquet names have no 'chr' prefix)")
    return entry


class _Ranged(io.RawIOBase):
    """A seekable file over HTTP Range requests that checks every reply's range and total."""

    def __init__(self, url, size):
        self.url, self.size, self.pos, self.fetched = url, size, 0, 0

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, offset, whence=0):
        self.pos = {0: offset, 1: self.pos + offset, 2: self.size + offset}[whence]
        return self.pos

    def readinto(self, b):
        n = min(len(b), self.size - self.pos)
        if n <= 0:
            return 0
        end = self.pos + n - 1
        status, headers, data = _get(self.url, {"Range": f"bytes={self.pos}-{end}"})
        rng = headers.get("Content-Range", "")
        m = re.fullmatch(r"bytes (\d+)-(\d+)/(\d+)", rng)
        if status != 206 or not m:
            raise GPNError(f"expected a 206 range reply, got HTTP {status} {rng!r}")
        if (int(m[1]), int(m[2]), int(m[3])) != (self.pos, end, self.size):
            raise GPNError(f"range reply {rng!r} does not match the request or the "
                           f"manifest size {self.size}")
        if len(data) != n:
            raise GPNError(f"short read: {len(data)} of {n} bytes")
        b[:n] = data
        self.pos += n
        self.fetched += n
        return n


def _open(entry):
    raw = _Ranged(f"{REPO}/{REV}/{entry['path']}", entry["size"])
    try:
        pf = pq.ParquetFile(pa.PythonFile(raw, mode="r"))
    except (pa.ArrowException, OSError, ValueError) as e:
        if isinstance(e, GPNError):
            raise
        raise GPNError(f"{entry['path']}: not a readable Parquet file: {e}") from None
    if pf.metadata.num_rows != entry["rows"]:
        raise GPNError(f"{entry['path']}: {pf.metadata.num_rows} rows, manifest says {entry['rows']}")
    got = [(f.name, f.type) for f in pf.schema_arrow]
    if got != SCHEMA:
        raise GPNError(f"{entry['path']}: schema {got} is not the documented one")
    return pf, raw


def ref_base(assembly, chrom, pos):
    """The reference base at a one-based position, from the UCSC API."""
    db = UCSC_DB.get(assembly)
    if db is None:
        raise GPNError(f"no reference-genome check available for assembly {assembly!r}")
    url = (f"https://api.genome.ucsc.edu/getData/sequence?genome={db};"
           f"chrom=chr{chrom};start={pos - 1};end={pos}")
    status, _, body = _get(url)
    try:
        dna = json.loads(body)["dna"].upper()
    except (ValueError, KeyError, TypeError, AttributeError):
        raise GPNError(f"UCSC reply for {db} chr{chrom}:{pos} is not the documented shape") from None
    if status != 200 or len(dna) != 1 or dna not in "ACGTN":
        raise GPNError(f"UCSC returned {dna!r} for {db} chr{chrom}:{pos}")
    return dna


def llr(score_set, chrom, pos, check_ref=True):
    """The three calibrated LLRs at one position: {'ref', 'llr': {alt: v}, 'abs_llr': {alt: v}}."""
    if type(pos) is not int or pos < 1:
        raise ValueError(f"pos must be a one-based int, got {pos!r}")
    chrom = str(chrom)
    entry = shard(score_set, chrom)
    lo, hi = entry["coordinate_bounds"]["min"], entry["coordinate_bounds"]["max"]
    if not lo <= pos <= hi:
        raise NotCovered(f"{score_set} {chrom}:{pos} is outside the scored span {lo}-{hi}")
    pf, raw = _open(entry)
    md, ci = pf.metadata, pf.schema_arrow.get_field_index("pos")
    rows = []
    for i in range(md.num_row_groups):
        st = md.row_group(i).column(ci).statistics
        if st is None or not st.has_min_max:
            raise GPNError(f"{entry['path']}: row group {i} has no pos statistics")
        if st.min <= pos <= st.max:
            tb = pf.read_row_group(i)
            rows += tb.filter(pc.equal(tb["pos"], pos)).to_pylist()
    if not rows:
        raise NotCovered(f"{score_set} {chrom}:{pos} has no score in the release")
    refs = {r["ref"] for r in rows}
    alts = sorted(r["alt"] for r in rows)
    if (len(refs) != 1 or not refs <= set("ACGT")
            or alts != sorted(set("ACGT") - refs) or {r["chrom"] for r in rows} != {chrom}):
        raise GPNError(f"{score_set} {chrom}:{pos}: rows are not ref plus three alternates: {rows}")
    vals = [r[k] for r in rows for k in ("llr_calibrated", "abs_llr_calibrated")]
    if not all(isinstance(v, float) and math.isfinite(v) for v in vals):
        raise GPNError(f"{score_set} {chrom}:{pos}: non-finite score in {rows}")
    ref = refs.pop()
    if check_ref:
        genome = ref_base(entry["assembly"], chrom, pos)
        if genome != ref:
            raise RefMismatch(f"{score_set} {chrom}:{pos}: table ref {ref}, genome {genome}")
    return {"score_set": score_set, "chrom": chrom, "pos": pos, "ref": ref,
            "llr": {r["alt"]: r["llr_calibrated"] for r in rows},
            "abs_llr": {r["alt"]: r["abs_llr_calibrated"] for r in rows},
            "bytes_fetched": raw.fetched}


def score(score_set, chrom, pos, ref, alt):
    """The calibrated LLR of one variant; refuses a ref that is not the genome's base."""
    r = llr(score_set, chrom, pos)
    if ref != r["ref"]:
        raise RefMismatch(f"{chrom}:{pos}: you gave ref {ref}, the reference genome has {r['ref']} "
                          "(check the genome build and that the position is one-based)")
    if alt not in r["llr"]:
        raise ValueError(f"alt must be one of {sorted(r['llr'])}, got {alt!r}")
    return r["llr"][alt]
EOF
cat > checks.py <<'EOF'
import io
import json
import math
import sys
import urllib.error

import pyarrow as pa
import pyarrow.parquet as pq

import gpnstar as g

S = "gpn-star-hg38-v100-200m"
failures = []


def check(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        failures.append(msg)


def raises(exc, fn, msg, contains=None):
    try:
        fn()
    except exc as e:
        ok = contains is None or contains in str(e)
        check(ok, f"{msg} -> {type(e).__name__}" + ("" if ok else f" (message: {e})"))
        return
    except Exception as e:
        check(False, f"{msg}: raised {type(e).__name__}: {e}")
        return
    check(False, f"{msg}: nothing raised")


# --- live: the release, read by range requests --------------------------------------------
sickle = g.llr(S, "11", 5227002)            # HBB c.20A>T (p.Glu7Val), hg38 genomic T>A
benign = g.llr(S, "9", 22124478)            # rs10757278, common 9p21 variant, A>G
fixture = g.llr(S, "6", 31575742)           # the alignment fixture's masked position
check(sickle["ref"] == "T" and set(sickle["llr"]) == {"A", "C", "G"}, "HBB site: ref T, alts A/C/G")
check(benign["ref"] == "A" and set(benign["llr"]) == {"C", "G", "T"}, "9p21 site: ref A, alts C/G/T")
check(fixture["ref"] == "A" and set(fixture["llr"]) == {"C", "G", "T"}, "fixture site: ref A, alts C/G/T")
check(sickle["llr"]["A"] < benign["llr"]["G"] - 2,
      f"sickle T>A ({sickle['llr']['A']:.3f}) is far more negative than rs10757278 A>G "
      f"({benign['llr']['G']:.3f})")
check(all(v < -5 for v in fixture["llr"].values()), "every substitution at the fixture site is strongly negative")
check(fixture["bytes_fetched"] < 20_000_000, f"read {fixture['bytes_fetched']:,} bytes, not the 3.4 GB shard")
check(g.score(S, "11", 5227002, "T", "A") == sickle["llr"]["A"], "score() returns the table's value")
raises(g.RefMismatch, lambda: g.score(S, "11", 5227002, "A", "T"), "a wrong ref is refused")
raises(g.NotCovered, lambda: g.llr(S, "6", 10), "a position outside the scored span is NotCovered")
raises(g.GPNError, lambda: g.llr(S, "chr6", 31575742), "a 'chr'-prefixed chromosome is refused", "no LLR shard")
raises(ValueError, lambda: g.llr(S, "6", "31575742"), "a string position is refused")
print(f"observed 2026-12-14: HBB T>A {sickle['llr']['A']:.3f}, rs10757278 A>G "
      f"{benign['llr']['G']:.3f}, fixture C/G/T " +
      " ".join(f"{fixture['llr'][b]:.3f}" for b in "CGT"))

# --- stubbed failures: none may read as a score or as 'not covered' --------------------
real_get, real_manifest, real_open, real_ref = g._get, g._MANIFEST, g._open, g.ref_base


class H(dict):
    def get(self, k, d=None):
        return dict.get(self, k, d)


def with_get(fake, fn, msg, exc=g.GPNError, contains=None):
    g._get = fake
    try:
        raises(exc, fn, msg, contains)
    finally:
        g._get = real_get


entry = {"path": "x.parquet", "rows": 3, "size": 100,
         "coordinate_bounds": {"min": 1, "max": 1000}, "assembly": "hg38"}
r = g._Ranged("https://example.invalid/x", 100)
with_get(lambda u, h=None: (200, H(), b"x" * 10), lambda: r.read(10), "a 200 reply to a range request is refused", contains="206")
with_get(lambda u, h=None: (200, H({"Content-Range": "bytes 0-9/100"}), b"x" * 10), lambda: r.read(10),
         "a 200 carrying a matching Content-Range is still refused", contains="206")
with_get(lambda u, h=None: (206, H({"Content-Range": "bytes 0-9/999"}), b"x" * 10), lambda: r.read(10),
         "a range reply naming a different file size is refused", contains="manifest size")
with_get(lambda u, h=None: (206, H({"Content-Range": "bytes 5-14/100"}), b"x" * 10), lambda: r.read(10),
         "a range reply for other bytes is refused", contains="does not match")
with_get(lambda u, h=None: (206, H({"Content-Range": "bytes 0-9/100"}), b"x" * 4), lambda: r.read(10),
         "a short range reply is refused", contains="short read")

g._MANIFEST = None
with_get(lambda u, h=None: (200, H(), b'{"parquet": {"files": []}}'), g.manifest,
         "an empty manifest is refused", contains="no Parquet")
g._MANIFEST = None
with_get(lambda u, h=None: (200, H(), b'{"parquet": {"files": [{"path": "a"}]}}'), g.manifest,
         "a malformed manifest entry is refused", contains="malformed")
g._MANIFEST = None
with_get(lambda u, h=None: (200, H(), b"<html>"), g.manifest, "an HTML manifest is refused", contains="documented shape")
g._MANIFEST = None
with_get(lambda u, h=None: (200, H(), b'{"parquet": {"files": [{"path": "a", "rows": 3, "size": 9}]}}'), g.manifest,
         "a manifest entry without coordinate bounds is refused", contains="malformed")
g._MANIFEST = None


def boom(*a, **k):
    raise urllib.error.HTTPError("u", 503, "busy", {}, None)


real_urlopen, real_sleep = g.urllib.request.urlopen, g.time.sleep
g.urllib.request.urlopen, g.time.sleep = boom, lambda s: None
raises(g.GPNError, lambda: real_get("https://example.invalid/"), "a persistent 503 raises after retries", "HTTP 503")
g.urllib.request.urlopen, g.time.sleep = real_urlopen, real_sleep
g._MANIFEST = real_manifest


def table(rows, schema=None):
    cols = list(zip(*rows)) if rows else [[]] * 6
    names = [n for n, _ in g.SCHEMA]
    types = [t for _, t in g.SCHEMA]
    t = pa.table({n: pa.array(list(c), type=ty) for n, c, ty in zip(names, cols, types)})
    buf = io.BytesIO()
    pq.write_table(t, buf, row_group_size=2)
    buf.seek(0)
    return pq.ParquetFile(buf)


class Raw:
    fetched = 0


def run_stub(rows, pos=50, genome="A"):
    pf = table(rows)
    e = dict(entry, rows=pf.metadata.num_rows)
    g.shard = lambda s, c, e=e: e
    g._open = lambda en, pf=pf: (pf, Raw())
    g.ref_base = lambda a, c, p, b=genome: b
    try:
        return g.llr(S, "6", pos)
    finally:
        g._open, g.ref_base = real_open, real_ref


real_shard = g.shard
good = [("6", 50, "A", b, -1.0, 1.0) for b in "CGT"]
check(run_stub(good)["llr"] == {"C": -1.0, "G": -1.0, "T": -1.0}, "a well-formed stub row set is read")
raises(g.NotCovered, lambda: run_stub(good, pos=60), "a position with no rows inside the span is NotCovered")


def outside_bounds():
    e = dict(entry, coordinate_bounds={"min": 1, "max": 40})
    g.shard = lambda s, c: e

    def no_read(en):
        raise AssertionError("shard was read for a position outside its bounds")

    g._open = no_read
    try:
        return g.llr(S, "6", 50)
    finally:
        g._open, g.shard = real_open, real_shard


raises(g.NotCovered, outside_bounds, "a position outside the manifest bounds is NotCovered without reading", "outside the scored span")
raises(g.GPNError, lambda: run_stub(good[:2]), "two alternates instead of three are refused", "three alternates")
raises(g.GPNError, lambda: run_stub([("6", 50, "A", b, -1.0, 1.0) for b in "CGA"]), "an alt equal to the ref is refused")
raises(g.GPNError, lambda: run_stub([("6", 50, "A", "C", float("nan"), 1.0)] + good[1:]), "a NaN score is refused", "non-finite")
raises(g.GPNError, lambda: run_stub([("7", 50, "A", b, -1.0, 1.0) for b in "CGT"]), "rows from another chromosome are refused")
raises(g.RefMismatch, lambda: run_stub(good, genome="G"), "a table ref that differs from the genome is refused")
g.shard = real_shard


def remote_file(t, rows):
    buf = io.BytesIO()
    pq.write_table(t, buf)
    data = buf.getvalue()

    def fake(u, h=None):
        a, b = map(int, h["Range"][6:].split("-"))
        return 206, H({"Content-Range": f"bytes {a}-{b}/{len(data)}"}), data[a:b + 1]

    g._get = fake
    try:
        g._open({"path": "x", "size": len(data), "rows": rows})
    finally:
        g._get = real_get


raises(g.GPNError, lambda: remote_file(pa.table({n: pa.array([v], type=ty) for (n, ty), v in
       zip(g.SCHEMA, ["6", 50, "A", "C", -1.0, 1.0])}), rows=2),
       "a shard whose row count differs from the manifest is refused", "manifest says")


def bad_schema():
    t = pa.table({"chrom": ["6"], "pos": [50], "ref": ["A"], "alt": ["C"], "llr": [1.0], "abs": [1.0]})
    buf = io.BytesIO()
    pq.write_table(t, buf)
    raw = g._Ranged("https://example.invalid/x", len(buf.getvalue()))
    data = buf.getvalue()

    def fake(u, h=None):
        a, b = map(int, h["Range"][6:].split("-"))
        return 206, H({"Content-Range": f"bytes {a}-{b}/{len(data)}"}), data[a:b + 1]

    g._get = fake
    try:
        g._open({"path": "x", "size": len(data), "rows": 1})
    finally:
        g._get = real_get


raises(g.GPNError, bad_schema, "a shard with an undocumented schema is refused", "schema")

if failures:
    sys.exit(f"{len(failures)} check(s) failed")
print("all checks passed")
EOF
.venv/bin/python checks.py
```

## Sources

- Ye C, Benegas G, et al. Predicting genome-wide functional constraints with GPN-Star.
  *Nature* (2026). doi:10.1038/s41586-026-11005-5
- Code: <https://github.com/songlab-cal/gpn> (MIT), release v0.9.0, commit 007768a3; model
  documentation at <https://gpn.readthedocs.io/en/latest/models/gpn-star/>.
- Scores: <https://huggingface.co/datasets/songlab/gpn-star-scores> (Apache-2.0); the dataset
  card documents columns, coordinates and the release manifest.
- Checkpoints: <https://huggingface.co/collections/songlab/gpn-star-68c0c055acc2ee51d5c4f129>
  (MIT).
- Reference bases: UCSC Genome Browser REST API, <https://api.genome.ucsc.edu/>.
