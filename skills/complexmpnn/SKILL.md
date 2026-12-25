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
  date: 2026-12-25
  against: ComplexMPNN pinned at commit a931eae057461e5cf9b294648e98fea523af4b20 (the default branch's head, committed 2026-12-18) / released checkpoint weights/complexmpnn.pt, 28,210,223 bytes / torch 2.16.0, numpy 2.5.5, biopython 1.89 / every block re-run on CPU on arm64 macOS with Python 3.14.6, and originally on x86-64 Linux with Python 3.13.18, which print identical designs / structures from RCSB PDB and the repository example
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

Nothing gated. The released checkpoint is **committed into the repository** rather than
downloaded from a weights host, and the example structure ships with it. There is no account,
no API key, no licence click-through and no registration.

A GPU is optional and nothing on this page uses one — a 114-position design finishes in two to
four seconds on CPU. The only real cost is the PyTorch install.

**The code is MIT; the checkpoint's terms are not stated.** Read at source on 2026-12-25: the
root `LICENSE` is the MIT text (1,081 bytes), GitHub reports the repository as MIT, and the
README's licence section says "The ComplexMPNN source code is available under the [MIT
License](LICENSE)." That names the source code. `weights/complexmpnn.pt` sits in the same
repository and nothing states terms for it — not the README's *Data and checkpoints* section,
which describes the file without licensing it, and there is no model card. So MIT is positively
identified for the code, and the checkpoint's licence is not identified at all. Running it is
unaffected: the file arrives in the clone and this page redistributes nothing. If you intend to
**redistribute** the checkpoint, ask upstream rather than reading the root `LICENSE` as
covering it.

This page is original text, CC-BY-4.0, by Heureka Labs, which is what the frontmatter `license`
records. It relicenses neither the code nor the weights.

## Install

`requirements.txt` asks for `torch>=2.0`, so you do not need the CUDA 12.1 pin the project's
own instructions use, and you do not need Python 3.10 — this page has run on Python 3.13 and
3.14 with a CPU-only PyTorch 2.16.

Everything below is pinned, because every number on this page is a property of one commit and
one set of wheels. A clone takes the default branch, so without the `checkout` a branch that
advances leaves these commands running a different model under the same paths.

```bash
set -e
git clone -q https://github.com/OpenRaiser/ComplexMPNN.git
git -C ComplexMPNN checkout -q a931eae057461e5cf9b294648e98fea523af4b20
CM=$PWD/ComplexMPNN
python3 -m venv venv
./venv/bin/pip install -q --disable-pip-version-check \
  --index-url https://download.pytorch.org/whl/cpu torch==2.16.0
./venv/bin/pip install -q --disable-pip-version-check numpy==2.5.5 biopython==1.89
test "$(wc -c < "$CM/weights/complexmpnn.pt")" -eq 28210223
echo "checkpoint is the 28,210,223-byte file this page was verified against"
ls -l "$CM/weights/complexmpnn.pt" "$CM/examples/1jid.pdb"
```

The clone is about 60 MB and takes roughly a minute, most of it the checkpoint. The commit
pins the weights as well as the code, since Git fixes file contents by hash; the `test` line
checks what landed rather than what was asked for, so a truncated checkout or an LFS pointer
in place of the file fails here instead of loading. Model architecture is read from the
checkpoint itself, so there is nothing to configure.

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
  --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111 2>&1 | tail -3
./venv/bin/python - <<'PY'
import csv, json
rows = list(csv.DictReader(open("out/mask/summary.tsv"), delimiter="\t"))
# A blank recovery means no scored positions. Those chains are dropped, not read as zero,
# and float("") would raise rather than drop them.
scored = [r for r in rows if r["recovery"] != ""]
tot = 0.0
for r in scored:
    print(f"chain {r['chain']:>2}  n_designed={r['n_designed']:>2}  n_scored={r['n_scored']:>2}"
          f"  recovery={float(r['recovery']):.4f}")
    tot += float(r["recovery"])
mean = tot / len(scored)
# Pool over SCORED positions: n_scored is recovery's denominator, n_designed is not.
pooled = (sum(float(r["recovery"]) * int(r["n_scored"]) for r in scored)
          / sum(int(r["n_scored"]) for r in scored))
m = json.load(open("out/mask/metrics.json"))
print("chains with no scored positions dropped:", len(rows) - len(scored))
print("mean over chains      :", round(mean, 4), "== metrics mean_recovery:",
      round(m["mean_recovery"], 4) == round(mean, 4))
print("pooled over positions :", round(pooled, 4), "== metrics weighted_recovery:",
      round(m["weighted_recovery"], 4) == round(pooled, 4))
PY
```

```text
1jid  A(protein), B(rna)  16/140 positions, 2 cofactor atoms
Inputs: 1  Chains: 2  Recovery: 81.75%
Output: out/mask
chain  A  n_designed= 9  n_scored= 9  recovery=0.7778
chain  B  n_designed= 7  n_scored= 7  recovery=0.8571
chains with no scored positions dropped: 0
mean over chains      : 0.8175 == metrics mean_recovery: True
pooled over positions : 0.8125 == metrics weighted_recovery: True
```

`0.8175` is the number the run prints, and pooling positions gives `0.8125`; the two diverge
much further on chains of unequal size. You do not have to pool by hand — `metrics.json`
carries both, as `mean_recovery` and `weighted_recovery` — and the block checks its arithmetic
against them rather than printing a figure nothing confirms.

Two details the block has to get right. **Pool over `n_scored`, not `n_designed`**: they are
equal here and differ whenever a selected position has no native identity or no reference
coordinate, and weighting by the wrong one moves the pooled figure without changing any
chain's recovery. And a chain with no scored positions has an **empty** `recovery` cell, not
`0` — it is dropped from both averages, so read the cell before calling `float` on it.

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
# flag=value, split with parameter expansion into two quoted words. An unquoted "$sel"
# holding "--design_types rna" would need the shell to word-split it, which bash does and
# zsh does not: under zsh all three runs pass one long argument, argparse rejects it, and
# the pipe through tail still exits 0.
for sel in design_types=rna design_types=protein,rna design_chains=A; do
  echo "== --${sel%%=*} ${sel#*=}"
  ./venv/bin/python "$CM/complexmpnn/design.py" \
    --input "$CM/examples/1jid.pdb" --out_dir "out/sel" \
    --ckpt "$CM/weights/complexmpnn.pt" "--${sel%%=*}" "${sel#*=}" \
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
import csv, sys
g = list(csv.DictReader(open("out/gap/summary.tsv"), delimiter="\t"))[0]
f = list(csv.DictReader(open("out/design/summary.tsv"), delimiter="\t"))[0]
intact, gapped = f["native"], g["native"]
print("intact  length:", f["length"], "native starts:", intact[:40])
print("gapped  length:", g["length"], "native starts:", gapped[:40])
drop = int(f["length"]) - int(g["length"])
print("eleven residues removed, length fell by:", drop)
# The point of this section is that the hole closes up silently. Name the decrease and the
# exact splice, so this fails if residues ever stop dropping out.
spliced = gapped == intact[:35] + intact[46:]
print("gapped native is the intact one with AVENPTATEIQ excised:", spliced)
if drop != 11 or not spliced:
    sys.exit(f"FAIL: expected an 11-residue silent decrease and a clean splice, "
             f"got drop={drop} splice={spliced} — rewrite this section")
PY
```

```text
1jid_gap  A(protein)  103/129 positions, 2 cofactor atoms
Inputs: 1  Chains: 1  Recovery: 58.25%
Output: out/gap
intact  length: 114 native starts: AARSPADQDRFICIYPAYLNNKKTIAEGRRIPISKAVENP
gapped  length: 103 native starts: AARSPADQDRFICIYPAYLNNKKTIAEGRRIPISKDVCSA
eleven residues removed, length fell by: 11
gapped native is the intact one with AVENPTATEIQ excised: True
```

Compare the two native strings: `...IPISKAVEN` becomes `...IPISKDVCS`. The eleven residues
`AVENPTATEIQ` are gone and the sequence runs straight through the hole, with no gap character
and nothing in the log. The block exits non-zero if either the eleven-residue decrease or the
splice stops happening, because a release that started marking the gap would make this whole
section wrong rather than merely out of date. **Always check `length` in `summary.tsv` against
the chain you meant to design** before aligning the result to anything.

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
# Named literally, not as out/e*: zsh has no nullglob by default, so on a clean run the
# unmatched glob prints "no matches found" to stderr, which reads like a failed step.
rm -rf out/e1 out/e2 out/e3 out/e4; set +e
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
at 50 flow steps takes two to four seconds of wall time on CPU, measured end to end including
the checkpoint load — 2.0 s on arm64 macOS and about 4 s on x86-64 Linux — and three samples
3.0 s against 8 s. PyTorch uses the machine's default thread count rather than one core.
Batching samples is cheaper than repeated invocations because the checkpoint loads once: the
second and third samples cost about half a second each, not another two seconds.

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

**Data.** Lambda repressor bound to its operator, PDB entry `1LMB` — **two** copies of the
repressor's DNA-binding domain (one protein entity, author chains `3` and `4`, 87 and 92
resolved residues) and two complementary 20-mer DNA strands, 295 KB of mmCIF, from RCSB PDB,
which releases coordinate files into the public domain under CC0 1.0. No account needed;
confirmed reachable 25 Dec 2026. The checkpoint comes from the clone. Those four chains are
where `219` comes from: 20 + 20 + 87 + 92.

**Run.** Cold in an empty directory. About four minutes end to end, nearly all of it pip
downloading PyTorch and cloning the checkpoint; the design itself takes under three seconds.
It routes through the trap in *Input formats*, and the check is that both strands of a duplex
come back complementary when the model is asked for both at once.

```bash
set -e
set -o pipefail
python3 -m venv venv
./venv/bin/pip install -q --disable-pip-version-check \
  --index-url https://download.pytorch.org/whl/cpu torch==2.16.0
./venv/bin/pip install -q --disable-pip-version-check numpy==2.5.5 biopython==1.89
git clone -q https://github.com/OpenRaiser/ComplexMPNN.git
git -C ComplexMPNN checkout -q a931eae057461e5cf9b294648e98fea523af4b20
CM=$PWD/ComplexMPNN
test "$(wc -c < "$CM/weights/complexmpnn.pt")" -eq 28210223

# -f matters: RCSB answers a missing entry with an HTML error page under a 404, and
# without it curl writes that page to 1lmb.cif and the parser reports no chains.
curl -fsSL -o 1lmb.cif https://files.rcsb.org/download/1lmb.cif

# tee keeps the log for the checks below; pipefail keeps a failed design a failure.
./venv/bin/python "$CM/complexmpnn/design.py" --input 1lmb.cif --out_dir dna \
  --ckpt "$CM/weights/complexmpnn.pt" --design_types dna \
  --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111 | tee dna.log
./venv/bin/python "$CM/complexmpnn/design.py" --input 1lmb.cif --out_dir dna2 \
  --ckpt "$CM/weights/complexmpnn.pt" --design_types dna \
  --temperature 0.1 --flow-steps 50 --num_samples 1 --seed 111 > /dev/null

./venv/bin/python - <<'PY'
import csv, json

# Not `assert`: `python -O` and PYTHONOPTIMIZE=1 strip every assert statement, and a block
# whose checks have all been stripped still prints its last line and exits 0. EXPECTED makes
# a run that completed none of these checks, or only some, visible in that line.
EXPECTED = 14
ran, failed = 0, []

def ok(cond, msg):
    global ran
    ran += 1
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        failed.append(msg)

rc = lambda s: s.translate(str.maketrans("ACGT", "TGCA"))[::-1]
read = lambda p: list(csv.DictReader(open(p), delimiter="\t"))

ra, rb = read("dna/summary.tsv"), read("dna2/summary.tsv")
log, m = open("dna.log").read(), json.load(open("dna/metrics.json"))

# Row identity first. Keying a dict on `chain` would silently overwrite a duplicate row,
# and comparing only run 1's keys would ignore a chain run 2 added.
ok([r["chain"] for r in ra] == ["1", "2"], "run 1 is one row each for chains 1 and 2")
ok([r["chain"] for r in rb] == ["1", "2"], "run 2 is one row each for chains 1 and 2")
a = {r["chain"]: r for r in ra}
b = {r["chain"]: r for r in rb}

# Which input the run actually used, not just the shape of what came back.
ok({r["input_name"] for r in ra} == {"1lmb"} and {r["input_path"] for r in ra} == {"1lmb.cif"},
   "every row names input 1lmb, read from 1lmb.cif")
ok("1lmb  1(dna), 2(dna)  40/219 positions, 0 cofactor atoms" in log,
   "the log reports 40 designed positions of 219 parsed, 0 cofactor atoms")
ok([r["type"] for r in ra] == ["dna", "dna"], "both designed chains are dna")
ok([int(r["length"]) for r in ra] == [20, 20]
   and [len(r["sequence"]) for r in ra] == [20, 20],
   "both strands come back at their input length of 20")
ok(set("".join(r["sequence"] for r in ra)) <= set("ACGT"), "designed strands use ACGT only")
ok(sorted(a) == sorted(b) and all(a[c]["sequence"] == b[c]["sequence"] for c in a),
   "two identical invocations return byte-identical strands at seed 111")

# Pairing. Compare lengths BEFORE positions: zip stops at the shorter input, so a blank or
# truncated field would otherwise shorten the comparison instead of failing it.
for label in ("sequence", "native"):
    s1, s2 = a["1"][label], a["2"][label]
    x, y = s1[1:], rc(s2)[:-1]
    print(f"{label:<9} 1={s1}")
    print(f"{label:<9} 2={s2}")
    paired = sum(p == q for p, q in zip(x, y))
    print(f"{label:<9} complementary at {paired} of {len(x)} staggered positions")
    ok(len(s1) == len(s2) == 20 and len(x) == len(y) == 19 and paired == 19,
       f"{label}: all 19 staggered positions compared and all 19 complementary")

# Recovery recomputed from the strands. The reported figure is checked against the rows it
# summarises rather than bracketed, so a value that disagrees with them cannot pass.
ok([int(r["n_scored"]) for r in ra] == [20, 20], "all 20 positions of each strand were scored")
mine = sum(sum(p == q for p, q in zip(r["sequence"], r["native"])) / int(r["n_scored"])
           for r in ra) / len(ra)
rep = m["mean_recovery"]
numeric = isinstance(rep, (int, float)) and not isinstance(rep, bool)
print("recovery recomputed from the strands:", round(mine, 4), "reported:", rep)
ok(numeric and abs(rep - mine) < 1e-9,
   "mean_recovery equals the mean of the per-chain recoveries recomputed from the strands")
ok(m["n_designed_chains"] == 2, "metrics.json counts 2 designed chains")
ok(numeric and mine >= 0.9, "recomputed recovery is 0.9 or better")

print(f"{ran - len(failed)} of {ran} checks passed, {EXPECTED} expected")
if failed or ran != EXPECTED:
    raise SystemExit(f"FAILED: {len(failed)} failed, {ran} of {EXPECTED} ran")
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
ok   run 1 is one row each for chains 1 and 2
ok   run 2 is one row each for chains 1 and 2
ok   every row names input 1lmb, read from 1lmb.cif
ok   the log reports 40 designed positions of 219 parsed, 0 cofactor atoms
ok   both designed chains are dna
ok   both strands come back at their input length of 20
ok   designed strands use ACGT only
ok   two identical invocations return byte-identical strands at seed 111
sequence  1=AATACCACTAGCGGTGATAT
sequence  2=TATATCACCGCTAGTGGTAT
sequence  complementary at 19 of 19 staggered positions
ok   sequence: all 19 staggered positions compared and all 19 complementary
native    1=AATACCACTGGCGGTGATAT
native    2=TATATCACCGCCAGTGGTAT
native    complementary at 19 of 19 staggered positions
ok   native: all 19 staggered positions compared and all 19 complementary
ok   all 20 positions of each strand were scored
recovery recomputed from the strands: 0.95 reported: 0.95
ok   mean_recovery equals the mean of the per-chain recoveries recomputed from the strands
ok   metrics.json counts 2 designed chains
ok   recomputed recovery is 0.9 or better
14 of 14 checks passed, 14 expected
OK
```

**The last line is the one to read.** `14 of 14 checks passed, 14 expected` plus exit 0 is the
pass condition; `OK` on its own is not. The checks are plain calls rather than `assert`
statements because `python -O` and `PYTHONOPTIMIZE=1` delete every assert in a file, and a
block whose checks have all been deleted still prints its last line and exits 0. The output
above is identical under `PYTHONOPTIMIZE=1`, and a run that completed fewer checks than
`EXPECTED` exits non-zero with the count on screen.

*Invariants* — a failure here means this page is wrong, not that upstream moved:

- Both DNA strands are selected by `--design_types dna` and come back at their input length of
  20, over the alphabet `ACGT` only, with all 20 positions of each scored.
- **The designed duplex is still a duplex.** Base pairing comes back complementary at all 19
  staggered positions, with the same one-base stagger the native duplex has. The check compares
  lengths before positions, so a short or blank field fails rather than shortening the
  comparison: `zip` stops at the shorter input, and a one-character field would otherwise
  "pair" at one of one. If a future version returns strands that no longer pair, this fails
  and the page needs revising.

  **The two strands are not designed independently**, and it is worth being exact about this,
  because "designed separately and they pair anyway" would be a much stronger claim than what
  this run shows. `--design_types dna` selects both chains for one pass over the complex, so
  each strand's identities are decoded alongside the other's and inform them. Designing them in
  two separate runs instead — `--design_chains 1`, then `--design_chains 2`, each holding the
  other strand fixed as context — is the stronger demonstration, and the model passes it: each
  strand comes back as the exact complement of the fixed one, at 100.00% recovery, where the
  joint run differs from the native at one position per strand.
- The run is deterministic for a given input file and seed — two identical invocations return
  byte-identical sequences, compared over the union of both runs' chains rather than the first
  run's keys.
- `40/219` is the whole-complex denominator: 40 designed nucleotides out of 219 parsed polymer
  positions, the remaining 179 being the two protein chains held fixed. The check reads it out
  of the run log, which is the only place it appears.
- The headline recovery is **recomputed from the returned strands** and must equal the reported
  figure. A figure that disagrees with the rows it summarises fails, and a non-numeric one
  (JSON `true`, `null`) fails rather than comparing as a number.

*Observed values*, ComplexMPNN at commit `a931eae0574`, the 28,210,223-byte checkpoint, torch
2.16.0, 25 Dec 2026 — a mismatch is drift to investigate, not a bug. These strands came back
byte-identical from two machines: x86-64 Linux on Python 3.13.18 and arm64 macOS on Python
3.14.6. They are a record of one build, not of one machine.

The only floor left is `recovery >= 0.9`, measured rather than guessed. Across 70 samples of
this invocation — `--num_samples 20` at seed 111 plus ten each at seeds 1, 7, 42, 2026 and
31337 — the per-sample mean recovery was 1.00 in 68 of them and 0.95 in the other two, never
lower; at temperature 0.1 the model returns the operator almost exactly. A value below 0.9 is
outside everything measured here, so it is worth investigating rather than a figure this
invocation is known to produce.

## Citing this

Zhang, Y. *et al.* Scalable and universal biomolecular inverse folding with ComplexMPNN.
arXiv:2612.27676 (2026).

Source code: https://github.com/OpenRaiser/ComplexMPNN — root `LICENSE` is MIT, and the
README's licence section applies it to "the ComplexMPNN source code". The released checkpoint
`weights/complexmpnn.pt` ships in the same repository with no terms stated for it; see *What a
reader must obtain*.
