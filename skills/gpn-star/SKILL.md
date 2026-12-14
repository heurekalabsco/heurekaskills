---
name: gpn-star
description: Score DNA variants with GPN-Star, a phylogeny-aware genomic language model, by reading its released genome-wide calibrated LLRs (Apache-2.0; hg38, mm39, galGal6, dm6, ce11) with ranged, reference-checked reads, or by running a checkpoint (MIT) on an aligned interval on CPU. Scores are model predictions, not pathogenicity calls.
category: models
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [genomic-language-model, variant-effect, conservation, huggingface, hg38]
covers: [gpn-star, gpn, genomic language model, dna language model, variant effect prediction, vep, log-likelihood ratio, llr, calibrated llr, functional constraint, conservation, whole-genome alignment, multiz100way, cactus447way, songlab, hg38, mm39, galgal6, dm6, ce11, tair10, noncoding variant, missense, parquet, range request, mutation rate calibration]
papers: [doi:10.1038/s41586-026-11005-5]
access: [open]
datasets: [https://huggingface.co/datasets/songlab/gpn-star-scores/resolve/204d08a92bdf07117f5d869db667c45f9029ed48/manifest/release.json, https://huggingface.co/datasets/songlab/gpn-star-scores/resolve/204d08a92bdf07117f5d869db667c45f9029ed48/data/gpn-star-hg38-v100-200m/llr/llr_chr11.parquet, https://huggingface.co/datasets/songlab/gpn-star-scores/resolve/204d08a92bdf07117f5d869db667c45f9029ed48/data/gpn-star-hg38-v100-200m/llr/llr_chr9.parquet, https://huggingface.co/datasets/songlab/gpn-star-scores/resolve/204d08a92bdf07117f5d869db667c45f9029ed48/data/gpn-star-hg38-v100-200m/llr/llr_chr6.parquet, "https://api.genome.ucsc.edu/getData/sequence?genome=hg38;chrom=chr11;start=5227001;end=5227002", https://huggingface.co/api/models/songlab/gpn-star-hg38-v100-200m/revision/0c949f132d35619a3eb188b402848c998a3313ae, https://huggingface.co/songlab/gpn-star-hg38-v100-200m/resolve/0c949f132d35619a3eb188b402848c998a3313ae/config.json, https://raw.githubusercontent.com/songlab-cal/gpn/007768a31618fa76c2c3db953e69cc2013f5a79c/tests/fixtures/hg38_chr6_31575665_31575793_multiz100way.npz]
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
minus a mutation-specific neutral baseline: the mean LLR of neutral substitutions with the
same five-base reference context **and the same alternate base**, from the checkpoint's
calibration table. So the sign is a deviation from that baseline, not from zero LLR. Negative
means the model finds this substitution less likely than a typical neutral one of the same
kind, a sign of constraint; positive means more likely. At the fixture position below, the
baselines for `CCATG` to C, G and T are -1.432, -1.296 and -1.452, so a raw A>C LLR of -1.0
would calibrate to +0.432.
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
   `tair10`. The helper reads every set except `tair10`, whose reference base it has no
   source to check (UCSC has no TAIR10 database here); it refuses that set by name rather
   than return unchecked scores. One Parquet shard per chromosome, three rows per position (one per alternate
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

- the manifest must be served from the pinned commit (`X-Repo-Commit`) and list each shard
  once; every request is https, and a redirect to a non-https URL is refused;
- before reading any bytes, the Hub's redirect for the shard must name the object the
  manifest pins: its `X-Linked-Etag` (the file's SHA-256), size and commit. That
  authenticates the file the server says it is serving; it cannot authenticate the bytes of
  a slice, which only a whole-file hash could;
- every range reply is a 206 whose `Content-Range` matches the bytes asked for and the
  manifest's file size, checked before the body is read, and no reply is read past the
  length requested — a server that ignores `Range` cannot start a multi-gigabyte download;
- the shard's row count (from its footer) and schema equal the manifest's;
- each position comes back as exactly one reference base and its three alternates;
- the table's reference base equals the reference genome's base at the locus you supplied,
  from the UCSC API, whose reply must name the same genome, chromosome and interval that was
  asked for. This verifies that the supplied locus carries the supplied reference base. It
  catches most wrong builds and off-by-one errors, but not one whose neighbouring base happens
  to be the same, and it cannot know which locus you meant. Use one-based coordinates on the
  score set's assembly (hg38 for the human sets), and score a variant whose value you know —
  the two examples below — before trusting a batch;
- `NotCovered` means only that a valid manifest's bounds exclude the position, or a valid
  shard has no row for it. A failed request, a malformed manifest (missing or inverted
  bounds), a null allele, a non-finite score or a damaged data page raises `GPNError`.
  Neither ever comes back as a number.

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
import urllib.parse
import urllib.request

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq

HUB = "https://huggingface.co/datasets/songlab/gpn-star-scores/resolve"
REV = "204d08a92bdf07117f5d869db667c45f9029ed48"  # dataset commit, pinned
UA = {"User-Agent": "heurekaskills-gpn-star/1.0"}
# Assemblies whose reference base the helper can check (UCSC Genome Browser API).
# TAIR10 has no UCSC database here, so its score set is refused rather than read unchecked.
UCSC_DB = {"hg38": "hg38", "mm39": "mm39", "gg6": "galGal6", "dm6": "dm6", "ce11": "ce11"}
SCHEMA = [("chrom", pa.string()), ("pos", pa.int64()), ("ref", pa.string()),
          ("alt", pa.string()), ("llr_calibrated", pa.float32()),
          ("abs_llr_calibrated", pa.float32())]
MAX_BODY = 16 << 20  # no single reply this helper expects is larger


class GPNError(Exception):
    """A request failed or a reply was not what the release documents."""


class RefMismatch(GPNError):
    """The reference base differs from the reference genome (wrong build or coordinates)."""


class NotCovered(Exception):
    """A valid release has no score at this position: a documented gap, not a failure."""


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class _HttpsOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.startswith("https://"):
            raise GPNError(f"refusing a redirect to a non-https URL: {newurl}")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _get(url, headers=None, accept=(200,), limit=MAX_BODY, follow=True, check=None, tries=4):
    """GET with retries, https only. The status, and `check(headers)` if given, are checked
    before any body is read; at most `limit` bytes are read and a longer body raises.
    Returns (status, headers, body)."""
    if not url.startswith("https://"):
        raise GPNError(f"refusing a non-https URL: {url}")
    opener = urllib.request.build_opener(_HttpsOnly if follow else _NoRedirect)
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={**UA, **(headers or {})})
            try:
                r = opener.open(req, timeout=120)
            except urllib.error.HTTPError as e:
                if not follow and e.code in accept:
                    r = e                      # a redirect we asked to see
                else:
                    raise
            with r:
                if r.status not in accept:
                    raise GPNError(f"HTTP {r.status} for {url}, expected {accept}")
                if follow and not r.geturl().startswith("https://"):
                    raise GPNError(f"{url} ended at a non-https URL")
                if check is not None:
                    check(r.headers)
                body = r.read(limit + 1)
                if len(body) > limit:
                    raise GPNError(f"reply from {url} is larger than {limit} bytes")
                return r.status, r.headers, body
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt + 1 < tries:
                time.sleep(2 * (attempt + 1))
                continue
            raise GPNError(f"HTTP {e.code} for {url}") from None
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError) as e:
            if isinstance(e, GPNError):
                raise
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
        _, h, _ = _get(f"{HUB}/{REV}/manifest/release.json", accept=(302, 307),
                       follow=False, limit=1 << 16)
        if h.get("X-Repo-Commit") != REV:
            raise GPNError(f"manifest is served from commit {h.get('X-Repo-Commit')}, not {REV}")
        loc = urllib.parse.urljoin("https://huggingface.co/", h.get("Location") or "")
        _, _, body = _get(loc, limit=8 << 20)
        try:
            files = json.loads(body)["parquet"]["files"]
        except (ValueError, KeyError, TypeError) as e:
            raise GPNError(f"manifest is not the documented shape: {e}") from None
        out = {}
        for f in files if isinstance(files, list) else []:
            b = f.get("coordinate_bounds") if isinstance(f, dict) else None
            if not (isinstance(f, dict) and isinstance(f.get("path"), str)
                    and type(f.get("rows")) is int and type(f.get("size")) is int
                    and isinstance(f.get("sha256"), str) and re.fullmatch(r"[0-9a-f]{64}", f["sha256"])
                    and isinstance(f.get("assembly"), str) and isinstance(b, dict)
                    and type(b.get("min")) is int and type(b.get("max")) is int
                    and 1 <= b["min"] <= b["max"]):
                raise GPNError(f"malformed manifest entry: {f!r}")
            if f["path"] in out:
                raise GPNError(f"manifest lists {f['path']} more than once")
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
    if entry["assembly"] not in UCSC_DB:
        raise GPNError(f"{score_set}: assembly {entry['assembly']!r} has no reference-genome "
                       "check in this helper, so it is not read")
    return entry


def _resolve(entry):
    """Ask the Hub where the pinned file lives, without following the redirect, and require
    that it names the file the manifest pins: same sha256 (X-Linked-Etag), size and commit."""
    _, h, _ = _get(f"{HUB}/{REV}/{entry['path']}", accept=(302, 307), follow=False, limit=1 << 16)
    etag = (h.get("X-Linked-Etag") or "").strip('"')
    if etag != entry["sha256"]:
        raise GPNError(f"{entry['path']}: the Hub names object {etag or 'none'}, the manifest "
                       f"pins {entry['sha256']}")
    if h.get("X-Linked-Size") != str(entry["size"]) or h.get("X-Repo-Commit") != REV:
        raise GPNError(f"{entry['path']}: the Hub's size or commit differs from the pinned file")
    loc = h.get("Location")
    if not loc or not loc.startswith("https://"):
        raise GPNError(f"{entry['path']}: no https Location in the Hub's redirect")
    return loc


class _Ranged(io.RawIOBase):
    """A seekable file over HTTP Range requests. The status and Content-Range are checked
    before each body is read, and each body is capped at the requested length."""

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
        want = (self.pos, end, self.size)

        def same_range(headers):
            rng = headers.get("Content-Range", "")
            m = re.fullmatch(r"bytes (\d+)-(\d+)/(\d+)", rng)
            if not m or (int(m[1]), int(m[2]), int(m[3])) != want:
                raise GPNError(f"range reply {rng!r} does not match bytes {want[0]}-{want[1]} "
                               f"of the {want[2]}-byte file")

        _, _, data = _get(self.url, {"Range": f"bytes={self.pos}-{end}"},
                          accept=(206,), limit=n, check=same_range)
        if len(data) != n:
            raise GPNError(f"short read: {len(data)} of {n} bytes")
        b[:n] = data
        self.pos += n
        self.fetched += n
        return n


def _open(entry):
    raw = _Ranged(_resolve(entry), entry["size"])
    try:
        pf = pq.ParquetFile(pa.PythonFile(raw, mode="r"))
    except GPNError:
        raise
    except (pa.ArrowException, OSError, ValueError) as e:
        raise GPNError(f"{entry['path']}: not a readable Parquet file: {e}") from None
    if pf.metadata.num_rows != entry["rows"]:
        raise GPNError(f"{entry['path']}: {pf.metadata.num_rows} rows, manifest says {entry['rows']}")
    got = [(f.name, f.type) for f in pf.schema_arrow]
    if got != SCHEMA:
        raise GPNError(f"{entry['path']}: schema {got} is not the documented one")
    return pf, raw


def ref_base(assembly, chrom, pos):
    """The reference base at a one-based position, from the UCSC API, for exactly that locus."""
    db = UCSC_DB.get(assembly)
    if db is None:
        raise GPNError(f"no reference-genome check available for assembly {assembly!r}")
    want = {"genome": db, "chrom": f"chr{chrom}", "start": pos - 1, "end": pos}
    url = (f"https://api.genome.ucsc.edu/getData/sequence?genome={db};"
           f"chrom=chr{chrom};start={pos - 1};end={pos}")
    _, _, body = _get(url, limit=1 << 16)
    try:
        d = json.loads(body)
        got = {k: d[k] for k in want}
        dna = d["dna"].upper()
    except (ValueError, KeyError, TypeError, AttributeError):
        raise GPNError(f"UCSC reply for {db} chr{chrom}:{pos} is not the documented shape") from None
    if got != want:
        raise GPNError(f"UCSC answered for {got}, not the requested {want}")
    if len(dna) != 1 or dna not in "ACGTN":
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
    try:
        for i in range(md.num_row_groups):
            st = md.row_group(i).column(ci).statistics
            if st is None or not st.has_min_max:
                raise GPNError(f"{entry['path']}: row group {i} has no pos statistics")
            if st.min <= pos <= st.max:
                tb = pf.read_row_group(i)
                rows += tb.filter(pc.equal(tb["pos"], pos)).to_pylist()
    except GPNError:
        raise
    except (pa.ArrowException, OSError, ValueError) as e:
        raise GPNError(f"{entry['path']}: damaged data near {chrom}:{pos}: {e}") from None
    if not rows:
        raise NotCovered(f"{score_set} {chrom}:{pos} has no score in the release")
    for r in rows:
        if not (r["chrom"] == chrom and r["ref"] in tuple("ACGT") and r["alt"] in tuple("ACGT")
                and all(isinstance(r[k], float) and math.isfinite(r[k])
                        for k in ("llr_calibrated", "abs_llr_calibrated"))):
            raise GPNError(f"{score_set} {chrom}:{pos}: malformed row {r}")
    refs = {r["ref"] for r in rows}
    alts = sorted(r["alt"] for r in rows)
    if len(refs) != 1 or alts != sorted(set("ACGT") - refs):
        raise GPNError(f"{score_set} {chrom}:{pos}: rows are not ref plus three alternates: {rows}")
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
SHA-256. Every file `from_pretrained` reads is checked at the pinned revision: the weights,
the calibration table and the phylogenetic-distance arrays `phylo_dist/pairwise.npy` and
`in_clade.npy` against the Hub's LFS object ids, and `config.json` (a plain git file, so it
has no LFS id) against its SHA-256 recorded from that revision. The model is loaded from that verified
snapshot directory with its `phylo_dist` named explicitly. Without that, `gpn` 0.9.0 tries
the relative training path stored in the checkpoint's `config.json` first, so a directory of
that name under the working directory would be used instead of the Hub's files; this was
reproduced with a decoy directory.

```bash
python3.13 -m venv gpn-env
gpn-env/bin/pip install -q "gpn[inference]==0.9.0"
if [ -e run_model.py ]; then echo "run_model.py already exists; not overwriting it"; else
cat > run_model.py <<'EOF'
"""Run GPN-Star (hg38, 100-vertebrate, 200M) on CPU at one position of a 128 bp alignment fixture."""
import hashlib
import os
import sys
import urllib.request

import numpy as np
import pandas as pd
import torch
from huggingface_hub import snapshot_download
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

# Every file from_pretrained reads, at the pinned revision: the LFS files against the Hub's
# LFS ids, config.json (a plain git file) against its SHA-256 recorded from that revision.
PINNED = {
    "config.json": "4ba460a8fbe150041287e9d236ef71d98d538632e6970ad128f5d132888b473c",
    "model.safetensors": WEIGHTS_SHA,
    "calibration_table/llr.parquet": CALIB_SHA,
    "phylo_dist/pairwise.npy": "4b7fbc2fbaa60022e94996e90e1de1fd984e2b774175cd20285ba0adbe56343b",
    "phylo_dist/in_clade.npy": "73f690315127e55ea00acb9079dbe29d17d89810c42eaaf7b488767182472470",
}
snap = snapshot_download(MODEL, revision=MODEL_REV, allow_patterns=list(PINNED))
for name, digest in PINNED.items():
    if sha256(os.path.join(snap, name)) != digest:
        fail(f"{name} checksum differs from the pinned one")
calib = os.path.join(snap, "calibration_table/llr.parquet")

register_auto_classes("star")
# Load from the verified snapshot directory, and name its phylo_dist explicitly: the
# checkpoint's config carries a relative training path that gpn would otherwise try first.
model = AutoModelForMaskedLM.from_pretrained(
    snap, phylo_dist_path=os.path.join(snap, "phylo_dist")).eval()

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
fixture (`tests/fixtures/published_model_baseline.json`). The calibration subtracts, per
alternate base, the mean LLR of neutral substitutions from the same reference context
(`CCATG_C`, `CCATG_G`, `CCATG_T`), read from the checkpoint's `calibration_table/llr.parquet`.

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

Same checkpoint, same calibration table, same position, different numbers, and the cause is
**unverified**. What is known: the CPU example computes a calibrated LLR on the forward strand
only, with the position 76 bases into a 128 bp slice. `gpn star vep` in 0.9.0 instead averages
the forward and reverse-complement LLRs and returns that raw average, uncalibrated. The release
card does not document the window or strand handling used to produce the released values, so
neither route can be assumed to reproduce them. For reporting, use the released value and
cite the release commit, so another reader gets the same number.

## Try it

Data: the released `v100` LLR shards for hg38 chromosomes 11, 9 and 6, read by HTTP range
request (about 7.5 MB each, not the 2.6–3.4 GB files), and the UCSC API for reference bases.
All public, no account.

Run: the block below makes a fresh directory and a virtual environment, writes the helper,
scores three positions and drives every failure path with stubbed replies.

Expect:

- **Invariants** — a failure means the skill is wrong: each position returns its reference
  base and exactly the three other bases; a wrong reference base raises `RefMismatch`; a
  position outside valid bounds raises `NotCovered` without reading the shard; TAIR10 is
  refused; a 200 reply, or a 206 with the wrong `Content-Range`, is refused before its body
  is read; a non-https URL or redirect, a manifest from another commit or listing a shard
  twice, an over-long body, a short read, a Hub redirect naming another object, a UCSC
  reply for another locus, a malformed manifest (including missing or inverted bounds), a
  mismatched row count or schema, a persistent 503, a NaN score, a null allele and a damaged
  data page all raise `GPNError`; and fewer than 20 MB is read per position.
- **Exact released values at the pinned dataset commit 204d08a9**, asserted to within 5e-4:
  HBB T>A -5.241, rs10757278 A>G -0.395, chr6:31,575,742 A>C/G/T -8.547/-7.304/-8.917. These
  are pinned, so a mismatch at this commit is a failure; moving `REV` means updating them.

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
import urllib.parse
import urllib.request

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq

HUB = "https://huggingface.co/datasets/songlab/gpn-star-scores/resolve"
REV = "204d08a92bdf07117f5d869db667c45f9029ed48"  # dataset commit, pinned
UA = {"User-Agent": "heurekaskills-gpn-star/1.0"}
# Assemblies whose reference base the helper can check (UCSC Genome Browser API).
# TAIR10 has no UCSC database here, so its score set is refused rather than read unchecked.
UCSC_DB = {"hg38": "hg38", "mm39": "mm39", "gg6": "galGal6", "dm6": "dm6", "ce11": "ce11"}
SCHEMA = [("chrom", pa.string()), ("pos", pa.int64()), ("ref", pa.string()),
          ("alt", pa.string()), ("llr_calibrated", pa.float32()),
          ("abs_llr_calibrated", pa.float32())]
MAX_BODY = 16 << 20  # no single reply this helper expects is larger


class GPNError(Exception):
    """A request failed or a reply was not what the release documents."""


class RefMismatch(GPNError):
    """The reference base differs from the reference genome (wrong build or coordinates)."""


class NotCovered(Exception):
    """A valid release has no score at this position: a documented gap, not a failure."""


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class _HttpsOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.startswith("https://"):
            raise GPNError(f"refusing a redirect to a non-https URL: {newurl}")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _get(url, headers=None, accept=(200,), limit=MAX_BODY, follow=True, check=None, tries=4):
    """GET with retries, https only. The status, and `check(headers)` if given, are checked
    before any body is read; at most `limit` bytes are read and a longer body raises.
    Returns (status, headers, body)."""
    if not url.startswith("https://"):
        raise GPNError(f"refusing a non-https URL: {url}")
    opener = urllib.request.build_opener(_HttpsOnly if follow else _NoRedirect)
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={**UA, **(headers or {})})
            try:
                r = opener.open(req, timeout=120)
            except urllib.error.HTTPError as e:
                if not follow and e.code in accept:
                    r = e                      # a redirect we asked to see
                else:
                    raise
            with r:
                if r.status not in accept:
                    raise GPNError(f"HTTP {r.status} for {url}, expected {accept}")
                if follow and not r.geturl().startswith("https://"):
                    raise GPNError(f"{url} ended at a non-https URL")
                if check is not None:
                    check(r.headers)
                body = r.read(limit + 1)
                if len(body) > limit:
                    raise GPNError(f"reply from {url} is larger than {limit} bytes")
                return r.status, r.headers, body
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt + 1 < tries:
                time.sleep(2 * (attempt + 1))
                continue
            raise GPNError(f"HTTP {e.code} for {url}") from None
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError) as e:
            if isinstance(e, GPNError):
                raise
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
        _, h, _ = _get(f"{HUB}/{REV}/manifest/release.json", accept=(302, 307),
                       follow=False, limit=1 << 16)
        if h.get("X-Repo-Commit") != REV:
            raise GPNError(f"manifest is served from commit {h.get('X-Repo-Commit')}, not {REV}")
        loc = urllib.parse.urljoin("https://huggingface.co/", h.get("Location") or "")
        _, _, body = _get(loc, limit=8 << 20)
        try:
            files = json.loads(body)["parquet"]["files"]
        except (ValueError, KeyError, TypeError) as e:
            raise GPNError(f"manifest is not the documented shape: {e}") from None
        out = {}
        for f in files if isinstance(files, list) else []:
            b = f.get("coordinate_bounds") if isinstance(f, dict) else None
            if not (isinstance(f, dict) and isinstance(f.get("path"), str)
                    and type(f.get("rows")) is int and type(f.get("size")) is int
                    and isinstance(f.get("sha256"), str) and re.fullmatch(r"[0-9a-f]{64}", f["sha256"])
                    and isinstance(f.get("assembly"), str) and isinstance(b, dict)
                    and type(b.get("min")) is int and type(b.get("max")) is int
                    and 1 <= b["min"] <= b["max"]):
                raise GPNError(f"malformed manifest entry: {f!r}")
            if f["path"] in out:
                raise GPNError(f"manifest lists {f['path']} more than once")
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
    if entry["assembly"] not in UCSC_DB:
        raise GPNError(f"{score_set}: assembly {entry['assembly']!r} has no reference-genome "
                       "check in this helper, so it is not read")
    return entry


def _resolve(entry):
    """Ask the Hub where the pinned file lives, without following the redirect, and require
    that it names the file the manifest pins: same sha256 (X-Linked-Etag), size and commit."""
    _, h, _ = _get(f"{HUB}/{REV}/{entry['path']}", accept=(302, 307), follow=False, limit=1 << 16)
    etag = (h.get("X-Linked-Etag") or "").strip('"')
    if etag != entry["sha256"]:
        raise GPNError(f"{entry['path']}: the Hub names object {etag or 'none'}, the manifest "
                       f"pins {entry['sha256']}")
    if h.get("X-Linked-Size") != str(entry["size"]) or h.get("X-Repo-Commit") != REV:
        raise GPNError(f"{entry['path']}: the Hub's size or commit differs from the pinned file")
    loc = h.get("Location")
    if not loc or not loc.startswith("https://"):
        raise GPNError(f"{entry['path']}: no https Location in the Hub's redirect")
    return loc


class _Ranged(io.RawIOBase):
    """A seekable file over HTTP Range requests. The status and Content-Range are checked
    before each body is read, and each body is capped at the requested length."""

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
        want = (self.pos, end, self.size)

        def same_range(headers):
            rng = headers.get("Content-Range", "")
            m = re.fullmatch(r"bytes (\d+)-(\d+)/(\d+)", rng)
            if not m or (int(m[1]), int(m[2]), int(m[3])) != want:
                raise GPNError(f"range reply {rng!r} does not match bytes {want[0]}-{want[1]} "
                               f"of the {want[2]}-byte file")

        _, _, data = _get(self.url, {"Range": f"bytes={self.pos}-{end}"},
                          accept=(206,), limit=n, check=same_range)
        if len(data) != n:
            raise GPNError(f"short read: {len(data)} of {n} bytes")
        b[:n] = data
        self.pos += n
        self.fetched += n
        return n


def _open(entry):
    raw = _Ranged(_resolve(entry), entry["size"])
    try:
        pf = pq.ParquetFile(pa.PythonFile(raw, mode="r"))
    except GPNError:
        raise
    except (pa.ArrowException, OSError, ValueError) as e:
        raise GPNError(f"{entry['path']}: not a readable Parquet file: {e}") from None
    if pf.metadata.num_rows != entry["rows"]:
        raise GPNError(f"{entry['path']}: {pf.metadata.num_rows} rows, manifest says {entry['rows']}")
    got = [(f.name, f.type) for f in pf.schema_arrow]
    if got != SCHEMA:
        raise GPNError(f"{entry['path']}: schema {got} is not the documented one")
    return pf, raw


def ref_base(assembly, chrom, pos):
    """The reference base at a one-based position, from the UCSC API, for exactly that locus."""
    db = UCSC_DB.get(assembly)
    if db is None:
        raise GPNError(f"no reference-genome check available for assembly {assembly!r}")
    want = {"genome": db, "chrom": f"chr{chrom}", "start": pos - 1, "end": pos}
    url = (f"https://api.genome.ucsc.edu/getData/sequence?genome={db};"
           f"chrom=chr{chrom};start={pos - 1};end={pos}")
    _, _, body = _get(url, limit=1 << 16)
    try:
        d = json.loads(body)
        got = {k: d[k] for k in want}
        dna = d["dna"].upper()
    except (ValueError, KeyError, TypeError, AttributeError):
        raise GPNError(f"UCSC reply for {db} chr{chrom}:{pos} is not the documented shape") from None
    if got != want:
        raise GPNError(f"UCSC answered for {got}, not the requested {want}")
    if len(dna) != 1 or dna not in "ACGTN":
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
    try:
        for i in range(md.num_row_groups):
            st = md.row_group(i).column(ci).statistics
            if st is None or not st.has_min_max:
                raise GPNError(f"{entry['path']}: row group {i} has no pos statistics")
            if st.min <= pos <= st.max:
                tb = pf.read_row_group(i)
                rows += tb.filter(pc.equal(tb["pos"], pos)).to_pylist()
    except GPNError:
        raise
    except (pa.ArrowException, OSError, ValueError) as e:
        raise GPNError(f"{entry['path']}: damaged data near {chrom}:{pos}: {e}") from None
    if not rows:
        raise NotCovered(f"{score_set} {chrom}:{pos} has no score in the release")
    for r in rows:
        if not (r["chrom"] == chrom and r["ref"] in tuple("ACGT") and r["alt"] in tuple("ACGT")
                and all(isinstance(r[k], float) and math.isfinite(r[k])
                        for k in ("llr_calibrated", "abs_llr_calibrated"))):
            raise GPNError(f"{score_set} {chrom}:{pos}: malformed row {r}")
    refs = {r["ref"] for r in rows}
    alts = sorted(r["alt"] for r in rows)
    if len(refs) != 1 or alts != sorted(set("ACGT") - refs):
        raise GPNError(f"{score_set} {chrom}:{pos}: rows are not ref plus three alternates: {rows}")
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
import sys

import pyarrow as pa
import pyarrow.parquet as pq

import gpnstar as g

S = "gpn-star-hg38-v100-200m"
TOL = 5e-4  # released values carry three decimals, stored as float32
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


def near(got, want):
    return abs(got - want) <= TOL


# --- live: exact released values at the pinned dataset commit --------------------------
sickle = g.llr(S, "11", 5227002)            # HBB c.20A>T (p.Glu7Val), hg38 genomic T>A
common = g.llr(S, "9", 22124478)            # rs10757278, common 9p21 variant, A>G
fixture = g.llr(S, "6", 31575742)           # the alignment fixture's masked position
check(sickle["ref"] == "T" and near(sickle["llr"]["A"], -5.241), f"HBB T>A = -5.241 (got {sickle['llr']['A']:.4f})")
check(common["ref"] == "A" and near(common["llr"]["G"], -0.395), f"rs10757278 A>G = -0.395 (got {common['llr']['G']:.4f})")
want = {"C": -8.547, "G": -7.304, "T": -8.917}
check(fixture["ref"] == "A" and set(fixture["llr"]) == set(want)
      and all(near(fixture["llr"][b], v) for b, v in want.items()),
      f"chr6:31575742 A>C/G/T = -8.547/-7.304/-8.917 (got {fixture['llr']})")
check(fixture["bytes_fetched"] < 20_000_000, f"read {fixture['bytes_fetched']:,} bytes, not the 3.4 GB shard")
check(g.score(S, "11", 5227002, "T", "A") == sickle["llr"]["A"], "score() returns the table's value")
raises(g.RefMismatch, lambda: g.score(S, "11", 5227002, "A", "T"), "a wrong ref is refused")
raises(g.NotCovered, lambda: g.llr(S, "6", 10), "a position outside the scored span is NotCovered")
raises(g.GPNError, lambda: g.llr(S, "chr6", 31575742), "a 'chr'-prefixed chromosome is refused", "no LLR shard")
raises(g.GPNError, lambda: g.llr("tair10", "1", 5129), "the TAIR10 score set is refused (no reference check)", "not read")
raises(ValueError, lambda: g.llr(S, "6", "31575742"), "a string position is refused")

# --- stubbed failures: none may read as a score or as 'not covered' --------------------
real_get, real_manifest, real_open, real_ref = g._get, g._MANIFEST, g._open, g.ref_base
real_shard, real_resolve, real_build = g.shard, g._resolve, g.urllib.request.build_opener


class H(dict):
    def get(self, k, d=None):
        return dict.get(self, k, d)


def with_get(fake, fn, msg, exc=g.GPNError, contains=None):
    g._get = fake
    try:
        raises(exc, fn, msg, contains)
    finally:
        g._get = real_get


class FakeResp:
    def __init__(self, status, body, headers=None):
        self.status, self.headers, self.body, self.reads = status, H(headers or {}), body, []

    def geturl(self):
        return "https://cdn.example/x"

    def read(self, n=-1):
        self.reads.append(n)
        return self.body if n < 0 else self.body[:n]

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def fake_opener(resp):
    class O:
        def open(self, req, timeout=None):
            return resp
    g.urllib.request.build_opener = lambda *a: O()


resp = FakeResp(200, b"x" * 1000)
fake_opener(resp)
raises(g.GPNError, lambda: g._get("https://example.invalid/", {"Range": "bytes=0-9"}, accept=(206,), limit=10),
       "a 200 reply to a range request is refused", "expected (206,)")
check(resp.reads == [], "the refused 200 body was never read")
resp = FakeResp(206, b"x" * 1000)
fake_opener(resp)
raises(g.GPNError, lambda: g._get("https://example.invalid/", accept=(206,), limit=10),
       "a body longer than the requested range is refused", "larger than")
check(resp.reads == [11], f"the read was capped at the limit plus one ({resp.reads})")
resp = FakeResp(206, b"x" * 10, {"Content-Range": "bytes 5-14/100"})
fake_opener(resp)
raises(g.GPNError, lambda: g._Ranged("https://cdn.example/x", 100).read(10),
       "a 206 with the wrong Content-Range is refused", "does not match")
check(resp.reads == [], "the mismatched 206 body was never read")
g.urllib.request.build_opener = real_build
raises(g.GPNError, lambda: g._get("http://example.invalid/x"), "a non-https URL is refused", "non-https")
raises(g.GPNError, lambda: g._HttpsOnly().redirect_request(None, None, 302, "Found", {}, "http://cdn.example/x"),
       "a redirect to http is refused", "non-https")

def rng206(headers, body):
    def fake(u, h=None, check=None, **k):
        if check is not None:
            check(H(headers))
        return 206, H(headers), body
    return fake


r = g._Ranged("https://example.invalid/x", 100)
with_get(rng206({"Content-Range": "bytes 0-9/999"}, b"x" * 10), lambda: r.read(10),
         "a range reply naming a different file size is refused", contains="does not match")
with_get(rng206({"Content-Range": "bytes 5-14/100"}, b"x" * 10), lambda: r.read(10),
         "a range reply for other bytes is refused", contains="does not match")
with_get(rng206({"Content-Range": "bytes 0-9/100"}, b"x" * 4), lambda: r.read(10),
         "a short range reply is refused", contains="short read")

pinned = {"path": "x.parquet", "rows": 3, "size": 100, "sha256": "a" * 64, "assembly": "hg38",
          "coordinate_bounds": {"min": 1, "max": 1000}}
ok_hdr = {"X-Linked-Etag": '"' + "a" * 64 + '"', "X-Linked-Size": "100", "X-Repo-Commit": g.REV,
          "Location": "https://cdn.example/x"}
with_get(lambda u, h=None, **k: (302, H(dict(ok_hdr, **{"X-Linked-Etag": '"' + "b" * 64 + '"'})), b""),
         lambda: g._resolve(pinned), "a Hub redirect naming another object is refused", contains="manifest pins")
with_get(lambda u, h=None, **k: (302, H(dict(ok_hdr, **{"X-Linked-Size": "99"})), b""),
         lambda: g._resolve(pinned), "a Hub redirect with another size is refused", contains="size or commit")
with_get(lambda u, h=None, **k: (302, H({k: v for k, v in ok_hdr.items() if k != "Location"}), b""),
         lambda: g._resolve(pinned), "a Hub redirect without a Location is refused", contains="Location")
g._get = lambda u, h=None, **k: (302, H(ok_hdr), b"")
check(g._resolve(pinned) == "https://cdn.example/x", "a redirect naming the pinned object resolves")
g._get = real_get


def ucsc(body):
    return lambda u, h=None, **k: (200, H(), json.dumps(body).encode())


with_get(ucsc({"genome": "hg19", "chrom": "chr1", "start": 10, "end": 11, "dna": "t"}),
         lambda: g.ref_base("hg38", "11", 5227002), "a UCSC reply for another locus is refused", contains="not the requested")
with_get(ucsc({"genome": "hg38", "chrom": "chr11", "start": 5227001, "end": 5227002, "dna": "tt"}),
         lambda: g.ref_base("hg38", "11", 5227002), "a UCSC reply of two bases is refused")
g._get = ucsc({"genome": "hg38", "chrom": "chr11", "start": 5227001, "end": 5227002, "dna": "t"})
check(g.ref_base("hg38", "11", 5227002) == "T", "a UCSC reply for exactly the locus is read")
g._get = real_get

def manifest_stub(body, commit=g.REV):
    def fake(u, h=None, accept=(200,), **k):
        if 302 in accept:
            return 307, H({"X-Repo-Commit": commit, "Location": "/api/resolve-cache/x"}), b""
        return 200, H(), body
    return fake


g._MANIFEST = None
with_get(manifest_stub(b'{"parquet": {"files": []}}', commit="0" * 40), g.manifest,
         "a manifest served from another commit is refused", contains="not " + g.REV)
dup = dict(pinned, path="data/s/llr/llr_chr6.parquet")
g._MANIFEST = None
with_get(manifest_stub(json.dumps({"parquet": {"files": [dup, dict(dup, coordinate_bounds={"min": 1, "max": 5})]}}).encode()),
         g.manifest, "a manifest listing a shard twice is refused", contains="more than once")
for body, msg in [(b'{"parquet": {"files": []}}', "an empty manifest is refused"),
                  (b'{"parquet": {"files": [{"path": "a"}]}}', "a malformed manifest entry is refused"),
                  (b"<html>", "an HTML manifest is refused")]:
    g._MANIFEST = None
    with_get(manifest_stub(body), g.manifest, msg)
for bounds, msg in [({"min": 900, "max": 100}, "inverted manifest bounds are refused"),
                    (None, "missing manifest bounds are refused")]:
    e = dict(pinned, path="data/s/llr/llr_chr6.parquet")
    if bounds is None:
        e.pop("coordinate_bounds")
    else:
        e["coordinate_bounds"] = bounds
    g._MANIFEST = None
    with_get(manifest_stub(json.dumps({"parquet": {"files": [e]}}).encode()), g.manifest, msg, contains="malformed")
g._MANIFEST = None


def boom(*a, **k):
    raise g.urllib.error.HTTPError("u", 503, "busy", {}, None)


class Boom:
    def open(self, *a, **k):
        boom()


real_sleep = g.time.sleep
g.urllib.request.build_opener, g.time.sleep = (lambda *a: Boom()), (lambda s: None)
raises(g.GPNError, lambda: real_get("https://example.invalid/"), "a persistent 503 raises after retries", "HTTP 503")
g.urllib.request.build_opener, g.time.sleep = real_build, real_sleep
g._MANIFEST = real_manifest


def table(rows):
    names, types = [n for n, _ in g.SCHEMA], [t for _, t in g.SCHEMA]
    cols = list(zip(*rows))
    t = pa.table({n: pa.array(list(c), type=ty) for n, c, ty in zip(names, cols, types)})
    buf = io.BytesIO()
    pq.write_table(t, buf, row_group_size=2)
    buf.seek(0)
    return pq.ParquetFile(buf)


class Raw:
    fetched = 0


class Damaged:
    def __init__(self, pf):
        self.pf, self.metadata, self.schema_arrow = pf, pf.metadata, pf.schema_arrow

    def read_row_group(self, i):
        raise OSError("Corrupt snappy compressed data")


def run_stub(rows, pos=50, genome="A", damaged=False):
    pf = table(rows)
    e = dict(pinned, rows=pf.metadata.num_rows)
    g.shard = lambda s, c, e=e: e
    g._open = lambda en, pf=pf: (Damaged(pf) if damaged else pf, Raw())
    g.ref_base = lambda a, c, p, b=genome: b
    try:
        return g.llr(S, "6", pos)
    finally:
        g._open, g.ref_base, g.shard = real_open, real_ref, real_shard


good = [("6", 50, "A", b, -1.0, 1.0) for b in "CGT"]
check(run_stub(good)["llr"] == {"C": -1.0, "G": -1.0, "T": -1.0}, "a well-formed stub row set is read")
raises(g.NotCovered, lambda: run_stub(good, pos=60), "a position with no rows inside the span is NotCovered")
raises(g.GPNError, lambda: run_stub(good[:2]), "two alternates instead of three are refused", "three alternates")
raises(g.GPNError, lambda: run_stub([("6", 50, "A", b, -1.0, 1.0) for b in "CGA"]), "an alt equal to the ref is refused")
raises(g.GPNError, lambda: run_stub([("6", 50, "A", "C", float("nan"), 1.0)] + good[1:]), "a NaN score is refused", "malformed")
raises(g.GPNError, lambda: run_stub([("6", 50, "A", None, -1.0, 1.0)] + good[1:]), "a null allele is refused", "malformed")
raises(g.GPNError, lambda: run_stub([("7", 50, "A", b, -1.0, 1.0) for b in "CGT"]), "rows from another chromosome are refused")
raises(g.GPNError, lambda: run_stub(good, damaged=True), "a damaged data page is GPNError, not NotCovered", "damaged")
raises(g.RefMismatch, lambda: run_stub(good, genome="G"), "a table ref that differs from the genome is refused")


def outside_bounds():
    e = dict(pinned, coordinate_bounds={"min": 1, "max": 40})
    g.shard = lambda s, c: e

    def no_read(en):
        raise AssertionError("shard was read for a position outside its bounds")

    g._open = no_read
    try:
        return g.llr(S, "6", 50)
    finally:
        g._open, g.shard = real_open, real_shard


raises(g.NotCovered, outside_bounds, "a position outside valid manifest bounds is NotCovered without reading", "outside")


def remote_file(t, rows):
    buf = io.BytesIO()
    pq.write_table(t, buf)
    data = buf.getvalue()

    def fake(u, h=None, check=None, **k):
        a, b = map(int, h["Range"][6:].split("-"))
        hdr = H({"Content-Range": f"bytes {a}-{b}/{len(data)}"})
        if check is not None:
            check(hdr)
        return 206, hdr, data[a:b + 1]

    g._get, g._resolve = fake, (lambda e: "https://cdn.example/x")
    try:
        g._open(dict(pinned, size=len(data), rows=rows))
    finally:
        g._get, g._resolve = real_get, real_resolve


one = pa.table({n: pa.array([v], type=ty) for (n, ty), v in zip(g.SCHEMA, ["6", 50, "A", "C", -1.0, 1.0])})
raises(g.GPNError, lambda: remote_file(one, rows=2), "a shard whose row count differs from the manifest is refused", "manifest says")
other = pa.table({"chrom": ["6"], "pos": [50], "ref": ["A"], "alt": ["C"], "llr": [1.0], "abs": [1.0]})
raises(g.GPNError, lambda: remote_file(other, rows=1), "a shard with an undocumented schema is refused", "schema")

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
