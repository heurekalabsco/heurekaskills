---
name: complexmpnn
description: Design protein, RNA and DNA sequences onto a fixed backbone with ComplexMPNN — one model for all three polymers, so any chain can be redesigned while its partners, ligands and metal ions stay fixed. Covers position selection, what recovery is averaged over, amino-acid constraints, and the silent ways a residue drops out of the sequence you get back.
category: models
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [protein-design, inverse-folding, rna-design, dna-design, complexmpnn]
datasets: [https://files.rcsb.org/download/1lmb.cif, https://files.rcsb.org/download/1jid.cif]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-24
  against: ComplexMPNN at commit a931eae (repository HEAD, last pushed 2026-12-17) / released checkpoint shipped in the repository under weights / torch 2.16.0+cpu, numpy 2.5.5, biopython 1.89, Python 3.13.18 / CPU device on x86-64 Linux / structures from RCSB PDB and the repository example
  executed: 12
  unverified: 0
---

# ComplexMPNN

ComplexMPNN is an inverse-folding model: you give it a three-dimensional backbone and it
returns sequences that could fold into it. What separates it from the protein-only tools is
that one checkpoint handles **protein, RNA and DNA in the same complex**. You can redesign a
protein chain while holding its bound RNA fixed, redesign the nucleic acid against a fixed
protein, or design both at once — and ligand atoms and metal ions in the input are read as
chemical context and left alone.

That makes it the right tool for an interface you cannot separate: a ribonucleoprotein, a
transcription factor on its operator, a metalloenzyme whose active site must stay coordinated.
For a single protein chain with no partners it will work, but the thing you are paying for is
unused.

## What a reader must obtain

Nothing gated. The source is MIT-licensed, the released checkpoint is **committed into the
repository** rather than downloaded from a weights host, and the example structure ships with
it. There is no account, no API key, no licence click-through and no registration.

A GPU is optional and nothing on this page uses one — a 114-position design finishes in about
four seconds on CPU. The only real cost is the PyTorch install.

## Install

`requirements.txt` asks for `torch>=2.0`, so you do not need the CUDA 12.1 pin the project's
own instructions use, and you do not need Python 3.10 — this page was verified on Python 3.13
with a CPU-only PyTorch 2.16.

```bash
set -e
git clone -q --depth 1 https://github.com/OpenRaiser/ComplexMPNN.git
CM=$PWD/ComplexMPNN
python3 -m venv venv
./venv/bin/pip install -q --disable-pip-version-check \
  --index-url https://download.pytorch.org/whl/cpu torch
./venv/bin/pip install -q --disable-pip-version-check "numpy>=1.23" "biopython>=1.80"
ls -l "$CM/weights/complexmpnn.pt" "$CM/examples/1jid.pdb"
```

The checkpoint is 28,210,223 bytes. Model architecture is read from the checkpoint itself, so
there is nothing to configure.

## The first design

The shipped example, `examples/1jid.pdb`, is the SRP19 protein sitting on helix 6 of the SRP
RNA, with two magnesium ions alongside. This redesigns the protein and leaves the RNA alone:

```bash
./venv/bin/python "$CM/complexmpnn/design.py" \
  --input "$CM/examples/1jid.pdb" --out_dir out/design \
  --ckpt "$CM/weights/complexmpnn.pt" \
  --design_types protein \
  --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111
```

```text
Model: .../weights/complexmpnn.pt (cpu)
[parse] chain B: rna, 26 residue(s) have a 2' hydroxyl
1jid  A(protein)  114/140 positions, 2 cofactor atoms
Inputs: 1  Chains: 1  Recovery: 62.28%
Output: out/design
```

Three files land in `out/design`. `designed_sequences.fasta` carries one FASTA record for
every chain-and-sample pair. `summary.tsv` sets each of those beside the native sequence it
replaced, with the score, the recovery and the position counts. `metrics.json` records every
setting the run used, which is the file that makes a result reproducible months later.

## Read the position count as a fraction of the complex, not of the chain

`114/140` is the line people misread. Chain A has 114 residues with resolved coordinates, and
140 is **every parsed polymer position in the complex** — the 114 protein residues plus the 26
RNA residues that were held fixed. It is not "114 of chain A's 140 residues"; chain A does not
have 140 residues.

```bash
./venv/bin/python - <<'PY'
from collections import Counter
n = Counter()
seen = set()
for line in open("ComplexMPNN/examples/1jid.pdb"):
    if line.startswith("ATOM"):
        ch, res = line[21], line[22:27]
        if (ch, res) not in seen:
            seen.add((ch, res)); n[ch] += 1
het = sum(1 for l in open("ComplexMPNN/examples/1jid.pdb") if l.startswith("HETATM"))
print("polymer positions per chain:", dict(n))
print("total polymer positions   :", sum(n.values()))
print("HETATM atoms              :", het)
PY
```

```text
polymer positions per chain: {'A': 114, 'B': 26}
total polymer positions   : 140
HETATM atoms              : 2
```

The two magnesium ions sit in **chain B**, the same chain ID as the RNA, at residues 301 and
302. The parser splits them out anyway: chain B is reported as 26 RNA residues, and the
magnesiums are counted separately as cofactor atoms. They are never designable positions, and
a cofactor that shares a chain ID with a polymer does not inflate the denominator.

## Recovery is averaged per chain, with equal weight

Native-sequence recovery is the fraction of designed positions that came back matching the
input sequence. When more than one chain is designed, the headline figure is the **mean over
chains**, not recovery pooled over positions — so a nine-residue chain counts as much as a
ninety-residue one.

This is visible when you restrict the design to a handful of positions in each of two chains:

```bash
./venv/bin/python "$CM/complexmpnn/design.py" \
  --input "$CM/examples/1jid.pdb" --out_dir out/mask \
  --ckpt "$CM/weights/complexmpnn.pt" \
  --design_mask "$CM/examples/design_mask.tsv" \
  --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111
./venv/bin/python - <<'PY'
import csv
rows = list(csv.DictReader(open("out/mask/summary.tsv"), delimiter="\t"))
tot = 0.0
for r in rows:
    print(f"chain {r['chain']:>2}  n_designed={r['n_designed']:>2}  recovery={float(r['recovery']):.4f}")
    tot += float(r["recovery"])
print("mean over chains      :", round(tot / len(rows), 4))
pooled_n = sum(int(r["n_designed"]) for r in rows)
pooled = sum(float(r["recovery"]) * int(r["n_designed"]) for r in rows) / pooled_n
print("pooled over positions :", round(pooled, 4))
PY
```

```text
chain  A  n_designed= 9  recovery=0.7778
chain  B  n_designed= 7  recovery=0.8571
mean over chains      : 0.8175
pooled over positions : 0.8125
```

`0.8175` is the number the run prints. If you recompute recovery yourself by pooling positions
you get `0.8125`, and the two will diverge much further on chains of unequal size. Chains with
no scored positions are dropped from the average entirely rather than counted as zero.

## Choosing what gets designed

Three selectors, in increasing order of precision. With none of them, every polymer chain is
designed.

| Selector | Designs |
|---|---|
| `--design_types protein` | every protein chain; nucleic acids held fixed |
| `--design_types rna,dna` | every nucleic-acid chain; protein held fixed |
| `--design_chains A` | chain A, whatever polymer it is |
| `--design_mask FILE` | named positions within named chains |

```bash
for sel in "--design_types rna" "--design_types protein,rna" "--design_chains A"; do
  echo "== $sel"
  ./venv/bin/python "$CM/complexmpnn/design.py" \
    --input "$CM/examples/1jid.pdb" --out_dir "out/sel" \
    --ckpt "$CM/weights/complexmpnn.pt" $sel \
    --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111 2>&1 | tail -3
done
```

```text
== --design_types rna
1jid  B(rna)  26/140 positions, 2 cofactor atoms
Inputs: 1  Chains: 1  Recovery: 96.15%
Output: out/sel
== --design_types protein,rna
1jid  A(protein), B(rna)  140/140 positions, 2 cofactor atoms
Inputs: 1  Chains: 2  Recovery: 78.34%
Output: out/sel
== --design_chains A
1jid  A(protein)  114/140 positions, 2 cofactor atoms
Inputs: 1  Chains: 1  Recovery: 62.28%
Output: out/sel
```

RNA recovery against a fixed protein is far higher than protein recovery against fixed RNA
(96% against 62% here). Treat that as the model finding base-paired nucleic-acid geometry much
more constraining than a protein fold, not as a sign the protein design is bad.

The mask file is three tab-separated columns — input-filename prefix, chain ID, positions.
Index the positions by counting residues the way the parser sees them, from 1 — **not** by the
residue numbers written in the file, which is where this usually goes wrong. Write them singly
or as ranges (`12,15,18-24`). The prefix matches the start
of the file stem, so one rule covers `1jid.pdb` and `1jid_relaxed.pdb` alike.

## Constraining the amino acids

Three flags, all protein-only. Each shifts the model's logits, and the shift lands *before*
temperature divides through — so the colder you sample, the harder a given bias bites.

```bash
./venv/bin/python "$CM/complexmpnn/design.py" --input "$CM/examples/1jid.pdb" \
  --out_dir out/omit --ckpt "$CM/weights/complexmpnn.pt" --design_types protein \
  --omit_AA C --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111 >/dev/null
./venv/bin/python "$CM/complexmpnn/design.py" --input "$CM/examples/1jid.pdb" \
  --out_dir out/bias --ckpt "$CM/weights/complexmpnn.pt" --design_types protein \
  --bias_AA "C:-2.0,W:-0.5" --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111 >/dev/null
for d in design omit bias; do
  s=$(grep -v '^>' "out/$d/designed_sequences.fasta" | tr -d '\n')
  printf '%-8s C=%d W=%d\n' "$d" "$(printf %s "$s" | tr -cd C | wc -c)" "$(printf %s "$s" | tr -cd W | wc -c)"
done
```

```text
design   C=3 W=1
omit     C=0 W=1
bias     C=1 W=0
```

`--omit_AA` is a hard exclusion: cysteine goes from three occurrences to none. `--bias_AA` is a
nudge, and a `-2.0` bias leaves one cysteine standing. Use `omit_AA` when a residue must not
appear at all and `bias_AA` when you want it discouraged but available.

**`--surface_bias` at the documented strength does nothing measurable.** The flag reduces the
logits of F, I, L, M, V, W and Y at exposed positions, where exposed means fewer than 14 other
residues within 10 Å. At `-1.0` the designed sequence came back byte-identical to the
unbiased run:

```bash
for sb in -1.0 -3.0 -6.0; do
  ./venv/bin/python "$CM/complexmpnn/design.py" --input "$CM/examples/1jid.pdb" \
    --out_dir out/sb --ckpt "$CM/weights/complexmpnn.pt" --design_types protein \
    --surface_bias $sb --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111 >/dev/null
  s=$(grep -v '^>' out/sb/designed_sequences.fasta | tr -d '\n')
  b=$(grep -v '^>' out/design/designed_sequences.fasta | tr -d '\n')
  printf 'surface_bias=%-5s nonpolar=%d  %s\n' "$sb" \
    "$(printf %s "$s" | tr -cd FILMVWY | wc -c)" \
    "$([ "$s" = "$b" ] && echo 'identical to unbiased run' || echo changed)"
done
```

```text
surface_bias=-1.0  nonpolar=32  identical to unbiased run
surface_bias=-3.0  nonpolar=30  changed
surface_bias=-6.0  nonpolar=29  changed
```

Check that a bias changed something before you report a surface-optimised design. A flag that
was accepted is not a flag that did anything.

## Four silent ways the sequence you get back is not the chain you handed over

Each of these runs cleanly, prints no warning and exits 0.

**1. Unresolved residues disappear from the sequence, and it closes up behind them.** The model
designs positions that have coordinates. A chain with a disordered loop comes back *shorter*,
contiguous, with no gap character and nothing in the log to say so — so every position after
the gap is out of register against your construct.

```bash
./venv/bin/python - <<'PY'
keep = []
for line in open("ComplexMPNN/examples/1jid.pdb"):
    if line.startswith(("ATOM", "HETATM")) and line[21] == "A":
        try:
            if 40 <= int(line[22:26]) <= 50:
                continue
        except ValueError:
            pass
    keep.append(line)
open("1jid_gap.pdb", "w").writelines(keep)
PY
./venv/bin/python "$CM/complexmpnn/design.py" --input 1jid_gap.pdb --out_dir out/gap \
  --ckpt "$CM/weights/complexmpnn.pt" --design_types protein \
  --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111 2>&1 | tail -3
./venv/bin/python - <<'PY'
import csv
g = list(csv.DictReader(open("out/gap/summary.tsv"), delimiter="\t"))[0]
f = list(csv.DictReader(open("out/design/summary.tsv"), delimiter="\t"))[0]
print("intact  length:", f["length"], "native starts:", f["native"][:40])
print("gapped  length:", g["length"], "native starts:", g["native"][:40])
print("eleven residues removed, length fell by:", int(f["length"]) - int(g["length"]))
PY
```

```text
1jid_gap  A(protein)  103/129 positions, 2 cofactor atoms
Inputs: 1  Chains: 1  Recovery: 58.25%
Output: out/gap
intact  length: 114 native starts: AARSPADQDRFICIYPAYLNNKKTIAEGRRIPISKAVENP
gapped  length: 103 native starts: AARSPADQDRFICIYPAYLNNKKTIAEGRRIPISKDVCSA
eleven residues removed, length fell by: 11
```

Compare the two native strings: `...IPISKAVEN` becomes `...IPISKDVCS`. The sequence runs
straight through the hole. **Always check `length` in `summary.tsv` against the chain you meant
to design** before aligning the result to anything.

**2. A chain selector that matches nothing produces no output at all.** Asking for a polymer
type the complex does not contain, or a chain ID that is not there, is reported as a skip and
the run ends with nothing written.

**3. A cofactor sharing a chain ID with a polymer is removed from that chain.** Useful here,
but it means a covalently bound modified residue parsed as a heteroatom becomes context rather
than a designable position, and the chain comes back one residue short.

**4. Positions with no native identity are designed but not scored.** `n_designed` and
`n_scored` are different columns in `summary.tsv`, and recovery uses the second. A chain with
no scored positions keeps its sequence and reports a blank recovery.

## Failures exit non-zero and write nothing

The four ways a run can fail all exit 1 and leave the output directory empty, which means an
agent can branch on the exit code rather than parsing the log.

```bash
rm -rf out/e*; set +e
run () { ./venv/bin/python "$CM/complexmpnn/design.py" "$@" >/dev/null 2>&1; echo "exit=$?"; }
printf 'missing input      '; run --input nope.pdb --out_dir out/e1 --ckpt "$CM/weights/complexmpnn.pt" --design_types protein
printf 'missing checkpoint '; run --input "$CM/examples/1jid.pdb" --out_dir out/e2 --ckpt missing.pt --design_types protein
printf 'no matching chain  '; run --input "$CM/examples/1jid.pdb" --out_dir out/e3 --ckpt "$CM/weights/complexmpnn.pt" --design_chains Z
printf 'dna where none     '; run --input "$CM/examples/1jid.pdb" --out_dir out/e4 --ckpt "$CM/weights/complexmpnn.pt" --design_types dna
printf 'files written      '; ls out/e1 out/e2 out/e3 out/e4 2>/dev/null | grep -c . ; set -e
```

```text
missing input      exit=1
missing checkpoint exit=1
no matching chain  exit=1
dna where none     exit=1
files written      0
```

The two chain failures print `[skip] ... no matching chain` followed by `no sequences were
designed`, which names the chains it did find — read that line rather than guessing at the
chain IDs.

## Input formats, and why the file matters

`--input` takes a PDB or mmCIF file, a gzip-compressed one, or a directory of them. An mmCIF
pulled straight from RCSB works with no preprocessing.

```bash
curl -fsSL -o 1jid.cif https://files.rcsb.org/download/1jid.cif
gzip -c "$CM/examples/1jid.pdb" > 1jid.pdb.gz
for f in 1jid.cif 1jid.pdb.gz; do
  echo "== $f"
  ./venv/bin/python "$CM/complexmpnn/design.py" --input $f --out_dir "out/$f" \
    --ckpt "$CM/weights/complexmpnn.pt" --design_types protein \
    --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111 2>&1 | grep Recovery
done
./venv/bin/python - <<'PY'
import csv
a = list(csv.DictReader(open("out/design/summary.tsv"), delimiter="\t"))[0]
b = list(csv.DictReader(open("out/1jid.cif/summary.tsv"), delimiter="\t"))[0]
print("same native sequence   :", a["native"] == b["native"])
print("same designed sequence :", a["sequence"] == b["sequence"])
print("positions that differ  :",
      sum(x != y for x, y in zip(a["sequence"], b["sequence"])), "of", len(a["sequence"]))
PY
```

```text
== 1jid.cif
Inputs: 1  Chains: 1  Recovery: 63.16%
== 1jid.pdb.gz
Inputs: 1  Chains: 1  Recovery: 62.28%
same native sequence   : True
same designed sequence : False
positions that differ  : 11 of 114
```

This is the result worth internalising. The repository's `1jid.pdb` and RCSB's `1jid.cif` are
the same structure and give the **same native sequence**, yet at the same seed the designs
differ at eleven of 114 positions. The run is deterministic for a given input *file*, not for a
given PDB entry — coordinate precision, alternate locations and hydrogen handling all differ
between a deposited file and a processed one. Pin the file, not the accession, and record
`metrics.json` alongside any sequence you intend to order.

## Sampling, temperature and runtime

`--temperature 0` takes the highest-probability identity at each step; the default `0.1` is
already close to that. `--num_samples` generates independent samples per input and the
reported recovery is their mean. `--flow-steps` sets the number of flow-matching steps; the
project's benchmarks use 50, which is what this page uses throughout.

```bash
./venv/bin/python "$CM/complexmpnn/design.py" --input "$CM/examples/1jid.pdb" \
  --out_dir out/t0 --ckpt "$CM/weights/complexmpnn.pt" --design_types protein \
  --temperature 0 --flow-steps 50 --num_samples 1 --seed 111 2>&1 | grep Recovery
./venv/bin/python "$CM/complexmpnn/design.py" --input "$CM/examples/1jid.pdb" \
  --out_dir out/ns --ckpt "$CM/weights/complexmpnn.pt" --design_types protein \
  --temperature 0.2 --num_samples 3 --seed 7 2>&1 | grep Recovery
grep '^>' out/ns/designed_sequences.fasta
```

```text
Inputs: 1  Chains: 1  Recovery: 64.04%
Inputs: 1  Chains: 1  Samples: 3  Recovery: 63.45%
>1jid|chain=A|type=protein|sample=0|score=-0.6398|recovery=0.6316|designed=114
>1jid|chain=A|type=protein|sample=1|score=-0.6194|recovery=0.6491|designed=114
>1jid|chain=A|type=protein|sample=2|score=-0.6280|recovery=0.6228|designed=114
```

The three per-sample recoveries average to the `63.45%` printed. A single 114-position design
at 50 flow steps takes about four seconds of wall time on CPU and three samples about eight,
with PyTorch using the machine's default thread count rather than one core. Batching samples is
cheaper than repeated invocations because the checkpoint loads once.

`score` is the mean log-probability of the designed tokens, as `metrics.json` records under
`score_semantics`. It is comparable between designs of the same chain and should not be
compared across chains of different length or polymer type.

## What a designed sequence is, and is not

Recovery is not accuracy. It measures agreement with one natural sequence that happens to fold
into this backbone, and a design that disagrees everywhere may fold perfectly well — the 2024
inverse-folding literature is largely about that gap. A high recovery says the model found the
natural solution; it does not say a low-recovery design is wrong.

Nothing here predicts whether the designed chain will fold, bind, or express. ComplexMPNN
answers one question — which sequences are consistent with this geometry — and the answer needs
a structure prediction, a stability filter and ultimately an experiment behind it.

## Try it

**Data.** Lambda repressor bound to its operator, PDB entry `1LMB` — one protein chain and two
complementary 20-mer DNA strands, 295 KB of mmCIF, from RCSB PDB, which releases coordinate
files into the public domain under CC0 1.0. No account needed; confirmed reachable 24 Dec 2026.
The checkpoint comes from the clone.

**Run.** Cold in an empty directory. About three minutes end to end, nearly all of it pip
downloading PyTorch; the design itself takes under ten seconds. It routes through the trap in
*Input formats* — the duplex is designed as two independent chains, and the check is whether
base pairing survives that.

```bash
set -e
python3 -m venv venv
./venv/bin/pip install -q --disable-pip-version-check \
  --index-url https://download.pytorch.org/whl/cpu torch
./venv/bin/pip install -q --disable-pip-version-check "numpy>=1.23" "biopython>=1.80"
git clone -q --depth 1 https://github.com/OpenRaiser/ComplexMPNN.git
CM=$PWD/ComplexMPNN

# -f matters: RCSB answers a missing entry with an HTML error page under a 404, and
# without it curl writes that page to 1lmb.cif and the parser reports no chains.
curl -fsSL -o 1lmb.cif https://files.rcsb.org/download/1lmb.cif

./venv/bin/python "$CM/complexmpnn/design.py" --input 1lmb.cif --out_dir dna \
  --ckpt "$CM/weights/complexmpnn.pt" --design_types dna \
  --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111
./venv/bin/python "$CM/complexmpnn/design.py" --input 1lmb.cif --out_dir dna2 \
  --ckpt "$CM/weights/complexmpnn.pt" --design_types dna \
  --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111 > /dev/null

./venv/bin/python - <<'PY'
import csv, json

def rows(path):
    return {r["chain"]: r for r in csv.DictReader(open(path), delimiter="\t")}

a, b = rows("dna/summary.tsv"), rows("dna2/summary.tsv")
comp = str.maketrans("ACGT", "TGCA")
rc = lambda s: s.translate(comp)[::-1]

print("chains designed         ", sorted(a))
print("lengths                 ", [len(a[c]["sequence"]) for c in sorted(a)])
print("deterministic at seed 111", all(a[c]["sequence"] == b[c]["sequence"] for c in a))

# The two strands are a duplex with a one-base stagger: strand 1 offset by one is the
# reverse complement of strand 2. Design each independently and check pairing survives.
for label in ("sequence", "native"):
    s1, s2 = a["1"][label], a["2"][label]
    x, y = s1[1:], rc(s2)[: len(s1) - 1]
    print(f"{label:<9} 1={s1}")
    print(f"{label:<9} 2={s2}")
    print(f"{label:<9} complementary at {sum(p == q for p, q in zip(x, y))}/{len(x)} paired positions")

m = json.load(open("dna/metrics.json"))
print("designed chains         ", m["n_designed_chains"])
print("mean recovery           ", round(m["mean_recovery"], 4))

des1, des2 = a["1"]["sequence"], a["2"]["sequence"]
assert sorted(a) == ["1", "2"]
assert len(des1) == len(des2) == 20
assert set(des1 + des2) <= set("ACGT")
assert all(a[c]["sequence"] == b[c]["sequence"] for c in a)
for label in ("sequence", "native"):
    s1, s2 = a["1"][label], a["2"][label]
    assert all(p == q for p, q in zip(s1[1:], rc(s2)[: len(s1) - 1]))
assert m["n_designed_chains"] == 2
assert 0.7 < m["mean_recovery"] <= 1.0
print("OK")
PY
```

**Expect.**

```text
Model: .../ComplexMPNN/weights/complexmpnn.pt (cpu)
[parse] chain 1: dna, 20 residue name(s) carry the deoxy prefix
[parse] chain 2: dna, 20 residue name(s) carry the deoxy prefix
1lmb  1(dna), 2(dna)  40/219 positions, 0 cofactor atoms
Inputs: 1  Chains: 2  Recovery: 95.00%
Output: dna
chains designed          ['1', '2']
lengths                  [20, 20]
deterministic at seed 111 True
sequence  1=AATACCACTAGCGGTGATAT
sequence  2=TATATCACCGCTAGTGGTAT
sequence  complementary at 19/19 paired positions
native    1=AATACCACTGGCGGTGATAT
native    2=TATATCACCGCCAGTGGTAT
native    complementary at 19/19 paired positions
designed chains          2
mean recovery            0.95
OK
```

*Invariants* — a failure here means this page is wrong, not that upstream moved:

- Both DNA strands are selected by `--design_types dna` and come back at their input length of
  20, over the alphabet `ACGT` only.
- **The designed duplex is still a duplex.** The two strands are designed as independent
  chains, with no constraint tying them, and base pairing is nonetheless complementary at all
  19 paired positions — the same one-base stagger the native duplex has. This is the assertion
  worth keeping: the model is reading pairing geometry out of the backbone. If a future version
  returns strands that no longer pair, the assertion fails and the page needs revising.
- The run is deterministic for a given input file and seed — two identical invocations return
  byte-identical sequences.
- `40/219` is the whole-complex denominator: 40 designed nucleotides out of 219 parsed polymer
  positions, the rest being the protein chain held fixed.

*Observed values*, ComplexMPNN commit `a931eae`, released checkpoint, torch 2.16.0+cpu, x86-64
CPU, 24 Dec 2026 — a mismatch is drift to investigate, not a bug. The `0.95` mean recovery and
the exact designed strands are stable across repeated cold runs at seed 111 and will move on a
different build; the assertion brackets recovery rather than pinning it, and the strand
listings above are a record of one run rather than a requirement.

## Citing this

Zhang, Y. *et al.* Scalable and universal biomolecular inverse folding. arXiv:2612.27676
(2026).

Code and checkpoint: https://github.com/OpenRaiser/ComplexMPNN (MIT)
