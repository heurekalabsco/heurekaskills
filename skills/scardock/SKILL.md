---
name: scardock
description: Covalent docking screens with SCARdock 2.0 — edit the reactive residue out of the receptor, dock warhead-bearing compounds non-covalently, then filter on score, affinity density and warhead-to-bonding-atom distance. Use to triage a vendor library against a targeted cysteine, or to reproduce a published covalent screen on CPU.
category: models
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [molecular-docking, covalent-inhibitors, virtual-screening, drug-discovery, cheminformatics]
datasets: [https://files.rcsb.org/download/3DZ5.pdb, https://raw.githubusercontent.com/SenLiu-Lab/SCARdock-v2/v2.0.1/examples/adometdc/adometdc_control_ligands.sdf]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-26
  against: SCARdock 2.0.1 at repo tag v2.0.1 / AutoDock Vina 1.2.7 prebuilt mac_aarch64 / RDKit 2026.9.3 / Meeko 0.9.0 / gemmi 0.7.5 / SciPy 1.17.1 / NumPy 2.4.6 / pandas 3.1.2 / Python 3.11 on macOS 27 arm64, no GPU / CPU vina engine only, the GPU paths were not run and the whole Engines section is read off the upstream rather than measured / the AdoMetDC PYR-68 control set docked twice from one SCAR record, one receptor file and one prepared library with only --size changed, both hashed in the page, giving 11 of 11 passing at 20 A and 1 of 11 at 14x14x12 / reference SAM486A best -9.754 against the -9.727 upstream records for the same engine and MGBG best -6.970 against -6.854, both in the default box / ADFRsuite and MGLTools were unavailable, so the receptor came from Meeko through the documented --receptor-pdbqt route and the preparation recipe was never compared against the published one, which is why the page attributes the gap to box AND preparation and isolates only the box / the Cys241 SCAR edit on Menin 4GQ6 run separately, including the altLoc pre-filter and its atom-retention check / the Try it block audited by mutating the DATA it reads, not only its code - 33 mutations across the intermediate TSV, gzip, PDB, PDBQT and JSON files and the threshold table, every one failing the check it names, the check count holding at 126 throughout, and the block still reporting failures and exiting 1 under python -O / ibrutinib taken from PubChem CID 24821094 and its formula asserted in the block, after an earlier draft labelled a C12H13N7O fragment with that name
  executed: 5
  unverified: 0
---

# SCARdock — covalent docking against a targeted residue

Covalent inhibitors bind in two steps. A reversible complex forms first, and only then
does a warhead react with a nucleophilic side chain. Docking programs model the first
step and not the second, so pointing one at a covalent target gives you poses that ignore
the bond and a score that ignores the chemistry.

SCARdock works around that. It **deletes the reactive side chain from the receptor** and
records where its reacting atom used to sit. What is left is an ordinary non-covalent
docking problem plus one extra piece of information — the coordinate the warhead has to
reach. A pose is then judged on three things at once: how well it scores, how efficiently
it scores for its size, and how close its warhead atom lands to that recorded coordinate.
The acronym says what the edit does — it produces a **steric-clashes alleviating
receptor**, one that no longer pushes back where the ligand has to go.

This matters because the best-scoring pose is often not the covalent-competent one. In the
`Try it` run at the end of this page, the reference inhibitor's top pose scores
−9.754 kcal/mol and sits **15.3 Å** from the target atom. The pose that earns the pass is
ranked second, at −9.238 kcal/mol and 2.839 Å. A screen that reads only the top row of a
Vina log would rank that compound on a pose it can never form.

**Scope.** This page documents the **CPU** pipeline only — `--engine vina`, the default
and the one the published protocol was validated on. SCARdock also ships three GPU paths;
see *Engines and score scales* for what they are and why their numbers must not be mixed
with these. For ordinary non-covalent docking, including the preparation and grid-box
mechanics this page assumes, the `autodock-vina` skill covers Vina itself.

## The pipeline

Seven of the CLI's twelve subcommands, each writing files the next one reads. `scar.json`
is the spine — it holds the reacting atom's coordinate and the box, and every later stage
reads it.

```text
scarify  →  receptor  →  sites  →  dbprep  →  dock  →  conf  →  sdfout
  │           │           │         │          │       │         │
  edit the    receptor    optional  prepared   poses   two-stage final SDFs
  residue,    PDBQT       pocket    ligand     +       rule      for the
  record      from        box       library    scores  filter    passers
  its atom    scar.pdb                                           only
```

`sites` is optional. It runs P2Rank to propose a pocket box, and it is the stage upstream
lists Java 17 to 21 as a requirement for. Skipping it leaves the box `scarify` already wrote
into `scar.json` — a 20 Å cube on the reacting atom — which is what the walkthrough below
uses, so it needs no JVM.

**Upstream does not use that default box for this target, and does not use one box either.**
Its worked example specifies 14 × 14 × 12 Å, while its own run script takes a P2Rank box of
19 × 17 × 18 Å and reports that the two agree on the verdicts. The box is a per-target
decision, and on this benchmark it is the single most consequential one — see *The box
decides what this screen measures*.

## What you need before you start

- **The package.** `scardock` is **not on PyPI** — as of 2026-12-26 `https://pypi.org/pypi/scardock/json`
  returns 404. Install it from the repository, at a tag.
- **A Vina executable.** Use the **prebuilt binary** from the AutoDock Vina v1.2.7 release.
  The alternative the upstream installer prefers, `pip install vina`, builds from source on
  anything that is not Linux x86_64, because the 1.2.7 PyPI release ships
  `manylinux_x86_64` and `musllinux_x86_64` wheels and nothing else. On macOS that build
  fails. Measured on macOS 27 arm64, 2026-12-26:

      ValueError: Boost library location was not found!
      Directories searched: conda env, /usr/local/include and /usr/include.

  Note which directories it searches. Homebrew on Apple Silicon installs under
  `/opt/homebrew`, which is not one of them, so installing Boost with Homebrew alone does
  not fix this. The prebuilt binary sidesteps the question and is the same engine.
- **A receptor-preparation route.** The validated one is ADFRsuite 1.0 `prepare_receptor`,
  with MGLTools as a fallback. **Neither is pip-installable**, and ADFRsuite is a
  registration-gated download. SCARdock's documented escape hatch is to prepare the
  receptor out of band and hand the PDBQT to `dock --receptor-pdbqt`; the walkthrough does
  that with Meeko, which SCARdock already depends on. See *Receptor preparation* for what
  that substitution does and does not cost you.
- **No GPU.** Nothing on this page needs one.

Licensing: SCARdock is MIT (confirmed 2026-12-26 against the repository's own licence
record, which reports `MIT` and a copyright line for the SCARdock project). Vina 1.2.x is
Apache-2.0. Both the datasets used below are public and need no account.

## Install

```bash
git clone --depth 1 --branch v2.0.1 https://github.com/SenLiu-Lab/SCARdock-v2.git
python3.11 -m venv scardock-venv
./scardock-venv/bin/pip install --upgrade pip
./scardock-venv/bin/pip install rdkit meeko pandas numpy scipy gemmi
./scardock-venv/bin/pip install ./SCARdock-v2

# The CPU engine. Pick the asset matching your machine from the v1.2.7 release:
#   vina_1.2.7_linux_x86_64  vina_1.2.7_linux_aarch64
#   vina_1.2.7_mac_x86_64    vina_1.2.7_mac_aarch64
case "$(uname -s)-$(uname -m)" in
  Darwin-arm64)  ASSET=vina_1.2.7_mac_aarch64   ;;
  Darwin-x86_64) ASSET=vina_1.2.7_mac_x86_64    ;;
  Linux-aarch64) ASSET=vina_1.2.7_linux_aarch64 ;;
  *)             ASSET=vina_1.2.7_linux_x86_64  ;;
esac
curl -sSL -o vina127 \
  "https://github.com/ccsb-scripps/AutoDock-Vina/releases/download/v1.2.7/$ASSET"
chmod +x vina127

export PATH="$PWD/scardock-venv/bin:$PATH"
export VINA_BIN="$PWD/vina127"
scardock --version
./vina127 --version
```

`scipy` and `gemmi` are listed explicitly because Meeko needs both and declares neither;
importing Meeko without `gemmi` fails with `No module named gemmi`. Reproducibility pins
for the whole third-party set live in the repository's own `KNOWN_GOOD_VERSIONS.md`, and
they matter — the scores move with RDKit, Meeko and the engine build, not only with
SCARdock.

## Defining the SCAR site

`scarify` takes a wild-type PDB, edits the reactive residue, and writes three files:
`wt_clean.pdb` (the structure before the edit), `scar.pdb` (the docking receptor, after)
and `scar.json` (the reacting atom's coordinate, the box, and provenance).

Two edits are available. `--action to_gly` truncates the residue to glycine, which is what
you want for a cysteine. `--action delete` removes it outright, which is what a
post-translationally formed cofactor needs. `--action auto` chooses.

Bonding atoms default by residue name — `CYS` to `SG`, `SER` to `OG`, `THR` to `OG1`,
`HIS` to `NE2`, `GLU` to `OE1`, `ASP` to `OD1`, `PYR` to `C2`. An unrecognised residue is
never guessed; pass `--bond-atom` yourself.

This is the cysteine case — Cys241 of Menin, the residue the 2026 preprint reports as
covalently targetable. The structure here is 4GQ6, a Menin–MLL peptide complex, used to
show the mechanics; the preprint's own choice of input is its to state, not this page's.

```bash
curl -sS -o 4GQ6.pdb https://files.rcsb.org/download/4GQ6.pdb

# Keep one conformer per residue BEFORE scarify. See Sharp edges — scarify drops the
# altLoc flag but keeps every alternate, leaving duplicated atom names behind it.
# This keeps the blank and "A" labels. That is right for 4GQ6, where all 78 flagged records
# are 39 paired A/B alternates, so every atom survives under A. It is NOT a general recipe:
# a side chain modelled only under a non-A label would be dropped entirely. ANISOU is in the
# pattern because this entry carries one per atom, and filtering ATOM alone leaves 39 of them
# describing atoms that are no longer there.
awk '/^(ATOM|HETATM|ANISOU)/ { a = substr($0, 17, 1); if (a != " " && a != "A") next } { print }' \
  4GQ6.pdb > 4GQ6_altA.pdb

# Always confirm the reacting atom survived the filter before going on.
awk '/^(ATOM|HETATM)/ {n++} END {print "atom records kept:", n+0}' 4GQ6_altA.pdb
awk '/^ATOM/ && substr($0,13,4)==" SG " && substr($0,18,3)=="CYS" \
     && substr($0,22,1)=="A" && substr($0,23,4)==" 241" {n++} END {print "SG of Cys241:", n+0}' \
  4GQ6_altA.pdb

scardock scarify --wt-pdb 4GQ6_altA.pdb --scar-site 241 --resname CYS --chain A \
  --action to_gly --out-dir cys_scar

python - <<'PY'
import json
d = json.load(open("cys_scar/scar.json"))
print("reacting atom :", d["ref_atom"]["name"], d["ref_atom"]["coords"])
print("edit          :", d["note"])
print("box           :", d["box"])
PY
```

```text
atom records kept: 4282
SG of Cys241: 1
reacting atom : SG [-16.212, 5.74, 9.764]
edit          : CYS A 241 -> GLY (removed: CB, SG); bonding atom SG @ (-16.212, 5.74, 9.764) kept in scar.json
box           : {'center': [-16.212, 5.74, 9.764], 'size': [20.0, 20.0, 20.0]}
```

4321 atom records in, 4282 out: the 39 non-A alternates are gone and `SG` of Cys241 survived.
Had it not, `scarify` would have failed to find the bonding atom rather than guessing one.

The default 20 × 20 × 20 Å box is centred on the reacting atom. Pass `--center` and
`--size` when you know the pocket — the published AdoMetDC run uses a 14 × 14 × 12 Å box.
Upstream records a 30 Å per-side limit for Vina 1.1.2; that was not re-checked here, since
this page runs 1.2.7.

**`--chain` decides what the receptor contains, and it is not only about the edit.** The
flag is repeatable, and only the named residue of the edited chain is removed — but
unnamed chains are dropped wholesale. The run above, with `--chain A`, wrote a `scar.pdb`
holding 3669 atoms, all chain A; the 109-atom MLL peptide in chain B went with it. For a
screen against a protein–protein interface that is a decision to make deliberately, not a
default to inherit. The worked example below names both chains of an autocatalytic dimer
because the pocket is built from both, and the upstream record for that target reports
chain-A-only scores 1.6 to 2.9 kcal/mol weaker.

## The worked example, end to end

The release ships one validated case: S-adenosylmethionine decarboxylase, whose
pyruvoyl cofactor at position 68 is the electrophile, with a 15-compound control set —
11 covalent inhibitors and 4 non-covalent entries, one of which, MGBG, is the designed
negative control. It is the fastest honest way to check an install.

```bash
curl -sS -o 3DZ5.pdb https://files.rcsb.org/download/3DZ5.pdb
curl -sS -o controls.sdf \
  https://raw.githubusercontent.com/SenLiu-Lab/SCARdock-v2/v2.0.1/examples/adometdc/adometdc_control_ligands.sdf

# 1. the SCAR structure. PYR is a cofactor, so it is deleted rather than truncated.
scardock scarify --wt-pdb 3DZ5.pdb --scar-site 68 --resname PYR --chain A --chain B \
  --action delete --bond-atom C --center -22.695 -11.567 10.587 --size 14 14 12 \
  --out-dir 01_scar

# 2. the receptor PDBQT, prepared out of band (see Receptor preparation).
python -m meeko.cli.mk_prepare_receptor --read_pdb 01_scar/scar.pdb -o receptor -p

# 3. the ligand library. 2D vendor blocks in, validated 3D PDBQTs out.
scardock dbprep --sdf controls.sdf --out prepared_db --force-field mmff

# 4. dock the warhead-bearing subset, excluding the known non-covalent entries.
scardock dock --scar 01_scar --receptor-pdbqt receptor.pdbqt --prepared prepared_db \
  --target-residue PYR --exclude 3H0V_M2T,3H0W_N8M,1I7C_MGBG,nsc354961 \
  --engine vina --vina-bin "$VINA_BIN" \
  --exhaustiveness 30 --num-modes 20 --energy-range 3 --seed 42 --threads 8 \
  --out 03_dock

# 5. the two-stage rule filter, at this target's published thresholds.
scardock conf --pose-dir 03_dock --scar 01_scar --prepared prepared_db \
  --score-thr -7.3 --ad-thr 0.28 --dist-thr 3.5 --top-window 10 --out 04_conf

# 6. poses mapped back onto the original vendor records, passers only.
scardock sdfout --sdf prepared_db/ligands.original.0.sdf --pose-dir 03_dock \
  --verdicts 04_conf/ligand_verdicts.tsv --out 05_final
```

Observed 2026-12-26, running this block verbatim on an 8-thread Apple Silicon laptop: the
whole thing, downloads included, took 6 min 25 s, nearly all of it the 11-compound dock, with
`dbprep` at 13 s. Those are wall times from one run on one machine, not a benchmark. The
stage summaries are reproducible: `dbprep` reported 15 prepared, 0 skipped, 0 validation
failures and 3 compounds with no resolvable warhead — those three are non-covalent controls,
and the warning naming them is correct behaviour, not a fault. All 11 compounds docked. To
confirm the export mapped every atom back onto the vendor records:

    awk -F'\t' 'NR==1 {for (i=1;i<=NF;i++) h[$i]=i; next} {print $h["unmapped_atoms"]}' \
      05_final/identification.tsv | sort -u

**One compound passed.** That is not the published result, which is 8 to 10 of 11. Two
things differ from the setup that produced those figures — this box and this receptor
preparation — and only the box was isolated here. Widening it to the `scarify` default, with
the receptor file byte-identical, takes the same set to 11 of 11; the preparation was never
compared against ADFRsuite at all, because it was not available. See *The box decides what
this screen measures* under *Sharp edges* before reading anything into a pass count from
this configuration.

### Reading the verdict

`conf` writes `ligand_verdicts.tsv` (one row per compound), `conformations.tsv.gz` (one
row per pose) and `results.jsonl`. The per-pose table is where the decision is legible:

These are the reference inhibitor's rows from the `Try it` run below, which uses the
default box rather than this target's published one — four of its twenty poses, measured
2026-12-26:

```text
ligand    pass  kept  HA  pose  score(kcal/mol)  affinity_density(kcal/mol/HA)  dist_to_bond_atom(A)  win  meets_all
LIG_0005  1     1     17  1     -9.754           -0.5738                        15.333                1    0
LIG_0005  1     1     17  2     -9.238           -0.5434                        2.839                 1    1
LIG_0005  1     1     17  3     -9.159           -0.5388                        3.241                 1    1
LIG_0005  1     1     17  8     -8.848           -0.5205                        3.207                 1    1
```

Pose 1 is the best-scoring pose and it fails, on distance. Poses 2, 3 and 8 qualify, and
the compound's `best_qualifying_score` is −9.238 while its `best_score` is −9.754. Report
the qualifying score. The other one describes a pose the chemistry forbids.

## The three gates, exactly

A pose qualifies when **all three** hold, and a compound passes when **at least one** of
its top-`--top-window` poses qualifies.

| gate | flag | the test actually applied |
|---|---|---|
| docking score | `--score-thr -7.3` | `score <= -7.3` kcal/mol |
| affinity density | `--ad-thr 0.28` | `score / heavy_atoms <= -0.28` |
| warhead distance | `--dist-thr 3.5` | bonding atom to recorded coordinate `<= 3.5` Å |

**`--ad-thr` takes a magnitude, and the gate is applied negatively.** `--ad-thr 0.28`
means density must be at or below **−0.28**, where density is the pose's score divided by
the compound's heavy-atom count — a size-normalised score, so a large molecule cannot buy
a pass with bulk alone. Passing a negative value inverts the gate instead of tightening
it: `--ad-thr -0.28` prints its own rule line as `density <= --0.28` and admits every
negative density there is. The upstream README's phrasing, a density gate "≤ 0.28", reads
as the positive bound and is not what the code does.

The distance is measured from the warhead's **bonding atom**, resolved per compound by
`dbprep` and recorded in `bonding_atoms.tsv`. Where it cannot be resolved, `conf` silently
falls back to the minimum distance over *all* heavy atoms, which is a far weaker test —
check that column before trusting a pass.

All three thresholds are **per target**. The −7.3 / 0.28 / 3.5 set above belongs to this
one case and is not a default for anything else. When you have no calibrated values, use
`--ref NAME --ref-margin 0` instead: a known ligand in the same pose set becomes the bar,
which also absorbs run-to-run and version drift.

### What the gates actually decided here

Worth knowing before you trust a three-gate pass: on this control set the **density gate
decides nothing**. Measured over all 40 reported poses of the two anchors, density spans
−0.5738 to −0.4364, and **0 of 40** are refused by the −0.28 bar. The screen is carried by
score and distance. Confirm the same on your own target rather than assuming three gates
means three filters — a gate that never fires is not a check.

The negative control shows the division cleanly. MGBG's best pose scores −6.970, above the
−7.3 bar, so it fails. It is not failing on geometry: **5 of its 10** in-window poses clear
both the distance and the density gates, and one sits 2.025 Å from the target atom. MGBG is
rejected on affinity alone, which is the right reason — upstream's own note on the control
set is that it binds that pocket reversibly despite carrying two symmetric amine groups.

Those three figures are the `Try it` run's own, and that run asserts the first two. To see
the rows the third comes from, in its run directory:

    gunzip -c 04_base/conformations.tsv.gz | awk -F'\\t' 'NR==1 || ($1=="LIG_0004" && $9=="1")'

## Receptor preparation

`scardock receptor` wraps ADFRsuite `prepare_receptor` with the published recipe,
`-U nphs_lps_waters_nonstdres_deleteAltB -A hydrogens`, falling back to MGLTools. Use it
if you have either installed; point `SCARDOCK_ADFR_BIN` or `SCARDOCK_MGLTOOLS` at one, or
pass `--bin`. **That recipe is the validated one** and it is what the published numbers
were produced with.

With neither available, prepare the PDBQT yourself and pass it to `dock --receptor-pdbqt`.
Meeko is the natural substitute because SCARdock already requires it. On the worked example
it produced a 2946-atom receptor carrying no `PYR` rows and both chains, against the roughly
2.9 k atoms upstream records for the ADFRsuite route. Count it yourself on the file the
walkthrough or the `Try it` run writes:

    grep -c '^ATOM' receptor.pdbqt

In the `scarify` default box the two anchors then landed within 0.03 and 0.12 kcal/mol of the
figures upstream reports for the same engine, which is enough to confirm an install works.

**It is not enough to reproduce the published benchmark.** In this target's own
14 × 14 × 12 Å box the same Meeko receptor put the reference at −9.01 against upstream's
−9.4, and passed 1 of 11 where upstream passes 8 to 10. Part of that is the box (see *Sharp
edges*) and part is the preparation, and this page did not separate them — ADFRsuite was not
available here to run the comparison. If your result has to be comparable with a published
SCARdock number, prepare the receptor the way the protocol does.

Two practical differences, both measured on Menin 4GQ6:

- **Meeko stops rather than repairing.** Run on the altLoc-filtered Cys241 SCAR structure
  from *Defining the SCAR site*, it refused with `Template matching failed for` and a list of
  seven residues, and wrote no file. `--delete_bad_res` completes the job — a 4422-atom
  receptor in which Cys241 appears as a four-atom glycine carrying a polar hydrogen and no
  `SG`, so the edit landed. Read the list before passing that flag; it names what you are
  about to drop from the receptor. To reproduce both numbers:

      python -m meeko.cli.mk_prepare_receptor --read_pdb cys_scar/scar.pdb -o rec_cys -p
      python -m meeko.cli.mk_prepare_receptor --read_pdb cys_scar/scar.pdb -o rec_cys -p \
        --delete_bad_res
      grep -c '^ATOM' rec_cys.pdbqt
      awk '/^(ATOM|HETATM)/ && substr($0,23,4)==" 241"' rec_cys.pdbqt
- **The two routes apply different recipes, and this page did not compare them.** The
  ADFRsuite recipe adds hydrogens unconditionally, which is what keeps the receptor on the
  same polar-only convention Meeko gives the ligands. Meeko's `-p` produced polar hydrogens
  here too, but whether the two agree residue by residue was not checked. Check it yourself
  before comparing scores across preparations.

## Preparing a library

`dbprep` is target-agnostic — prepare once, screen many sites. It parses each vendor SDF
block, regenerates 3D coordinates with RDKit (all hydrogens, `randomSeed=42`), minimises
with a force field (`--force-field mmff` is the one validated on the control set), converts
to PDBQT with Meeko, and then **gates every result**. The gate checks that the molecule is
genuinely three-dimensional, that its atoms are spread over more than 1 Å, and that
heavy-heavy bond lengths fall between 0.25 and 2.0 Å. Only passing compounds reach
`pdbqt/`; the rest are listed in `validation.tsv`.

That gate is the reason to use `dbprep` rather than converting the SDF yourself. Vendor
blocks are 2D, and one flat molecule in a batch produces poses and scores that look
ordinary and mean nothing.

Alongside the PDBQTs it writes `vendor_ids.tsv`, `residues.tsv` and `bonding_atoms.tsv` —
the last is what the distance gate depends on. Reruns reuse a complete dataset; use
`--re-prepare` when the vendor file or the warhead table changed, and `--db-prep-dir` to
share one prepared library across runs. Split large libraries on `$$$$` boundaries, run
shards in parallel, and merge — the gate runs per compound in every shard.

### The warhead table

Warhead recognition is a built-in SMARTS table, matched automatically. Since 2.0.1 the table
ships compressed inside the package rather than as a readable CSV, so you cannot inspect it
with a text editor — `warheads.table_path()` returns `None` on this build. Matching itself is
unaffected. **There is no flag that swaps the matching table**, so do not plan around one:
`--warheads` belongs to the `library` subcommand, where it exports a per-residue warhead list,
and asking it for the bundled table on 2.0.1 exits 2 with

    error: this build does not bundle the warhead table CSV (2.0.1+). Automatic warhead
    matching in dbprep is unaffected; to export a table, provide your own: --warheads <file.csv>

Per-compound overrides go through `dbprep --bonding-map` instead. This prints what the table
holds, and checks a known warhead end to end:

```bash
python - <<'PY'
from collections import Counter
from rdkit import Chem
from rdkit.Chem.rdMolDescriptors import CalcMolFormula
from scardock_gpu import warheads as w

print("table entries      :", len(w.WARHEADS))
print("explicit key atoms :", len(w.KEY_ATOMS),
      "| fall back to the pattern position:",
      sorted(x["num"] for x in w.WARHEADS if x["num"] not in w.KEY_ATOMS))
memb = Counter(r for x in w.WARHEADS for r in x["residues"])
multi = [(x["num"], x["name"], x["residues"]) for x in w.WARHEADS if len(x["residues"]) > 1]
print("residue memberships:", dict(memb.most_common()), "=", sum(memb.values()),
      "from", len(w.WARHEADS), "entries +", len(multi), "that list two residues")
for num, name, res in multi:
    print("   %2d %-20s %s" % (num, name, "/".join(res)))

# Ibrutinib, PubChem CID 24821094. The formula is checked so that swapping the structure
# for another molecule fails here rather than quietly relabelling the example.
IBR = "C=CC(=O)N1CCC[C@H](C1)N2C3=NC=NC(=C3C(=N2)C4=CC=C(C=C4)OC5=CC=CC=C5)N"
mol = Chem.MolFromSmiles(IBR)
formula = CalcMolFormula(mol)
print("ibrutinib formula  :", formula, "(expected C25H24N6O2)")
if formula != "C25H24N6O2":
    raise SystemExit("the structure labelled ibrutinib is not ibrutinib")
idx = w.match_bond_atom_indices(IBR, 1)
a = mol.GetAtomWithIdx(idx[0] - 1)
print("ibrutinib warheads :", w.find_warheads_in_smiles(IBR), "->",
      w.warhead(1)["name"], w.warhead(1)["residues"])
print("its reacting atom  : SMILES position %d, a %s with %d heavy neighbour — the terminal "
      "CH2 a thiol adds across" % (idx[0], a.GetSymbol(), a.GetDegree()))
PY
```

```text
table entries      : 54
explicit key atoms : 52 | fall back to the pattern position: [53, 54]
residue memberships: {'CYS': 25, 'THR': 8, 'PYR': 8, 'HIS': 7, 'SER': 6, 'LYS': 3, 'MET': 1, 'GLU': 1} = 59 from 54 entries + 5 that list two residues
    9 epoxide              CYS/MET
   16 quinoline chlorine   CYS/HIS
   20 oxabicycloheptene    CYS/HIS
   31 β-Sultams            SER/HIS
   32 Boronic acid         THR/HIS
ibrutinib formula  : C25H24N6O2 (expected C25H24N6O2)
ibrutinib warheads : [1] -> acrylamide ('CYS',)
its reacting atom  : SMILES position 1, a C with 1 heavy neighbour — the terminal CH2 a thiol adds across
```

**54 entries, 59 residue memberships.** The sum exceeds the entry count because five entries
react with two residues apiece, listed above; cysteine chemistry is 25 of the 54. The
repository's own comparison page says "52 warhead SMARTS" — that is the number of entries
carrying an explicit reacting-atom map, and the two without one (53 and 54) fall back to the
position recorded in the pattern itself.

A compound whose warhead is not in the table gets no bonding atom and quietly degrades to
the all-heavy-atoms distance fallback. Supply `--bonding-map` for those, or accept that
their distance gate is not the gate you think it is.

## Engines and score scales

`scardock dock --engine` accepts exactly five values, read off the CLI rather than the prose:
`auto`, `vina`, `gpu`, `api`, `cli`. They drive three distinct backends, and two of the names
are different invocations of one of them:

| `--engine` | backend it drives | hardware | scoring scale |
|---|---|---|---|
| `vina` | AutoDock Vina 1.1.2 / 1.2.x, as a binary | any CPU | Vina |
| `api`, `cli` | PocketVina — in-process and bundled-binary invocations of the same engine | NVIDIA, 24 GB VRAM or more | Vina |
| `gpu` | AutoDock-GPU v1.6, grid-map based | NVIDIA, maps required | **AutoDock 4.2.6, not Vina** |
| `auto` | picks `gpu` when its binary and grid maps are both present, otherwise `vina` | — | whichever it picked |

**`pov` is documented but not accepted.** The README and installation guide both name `pov`
as the default GPU pipeline; on 2.0.1 the CLI rejects it, and the string does not appear in
the CLI source:

    scardock dock: error: argument --engine: invalid choice: 'pov'
    (choose from 'auto', 'vina', 'gpu', 'api', 'cli')

Use `api` or `cli` for the PocketVina paths. **And prefer naming an engine over `auto`** —
`auto` resolves differently on a machine that happens to have grid maps lying around, and
the two branches do not share a scoring scale.

**The `gpu` engine's scores are on a different scale and must not be compared with the
others.** Cite it from the README's own engine table, which is where AutoDock-GPU v1.6 is
described: its scoring scale is given as "AutoDock-4.2.6 FF — NOT Vina", with the
instruction to "use its own calibrated thresholds, not the Vina `--score-thr`". The README
also sizes the gap — the reference inhibitor scores about −4.6 there against about −9.1 on
Vina. (The installation guide carries the same warning under the name "Vina-GPU"; that is
the same v1.6 binary, and the engine's own name for itself is AutoDock-GPU. Cite the README
row rather than the installation guide line, so the claim and its subject share a name.)

The thresholds on this page are Vina-calibrated. Applied to `gpu` output they are not
conservative or aggressive, they are meaningless. Use that engine's own calibrated
parameters, or its reference-anchored mode, and keep thresholds per engine.

None of the GPU paths was exercised for this page — this machine has no GPU, so everything
in this section is read off the upstream rather than measured. They additionally need an
OpenCL or CUDA stack and, for `gpu`, pre-generated AutoDock-4 grid maps whose box is fixed
at generation time. Upstream records two limits worth knowing before you plan around them:
12 GB Volta cards die with `CL_OUT_OF_HOST_MEMORY` on its OpenCL engines, and the v1.6
grid-map sets it used carry no halogen maps, so brominated and chlorinated compounds are
refused rather than mis-scored.

## Sharp edges

- **The box decides what this screen measures.** On this benchmark the box moves the result
  further than anything else tried here. Dock the same set twice from **one** SCAR record,
  **one** receptor file and **one** prepared library, changing nothing but `--size`:

      dockrun() {   # dockrun <outdir> [--box-size-override a b c ...]
        out="$1"; shift
        scardock dock --scar 01_scar --receptor-pdbqt receptor.pdbqt --prepared prepared_db \
          --target-residue PYR --exclude 3H0V_M2T,3H0W_N8M,1I7C_MGBG,nsc354961 \
          --engine vina --vina-bin "$VINA_BIN" --exhaustiveness 30 --num-modes 20 \
          --energy-range 3 --seed 42 --threads 8 --out "$out" "$@" >"$out.log"
        scardock conf --pose-dir "$out" --scar 01_scar --prepared prepared_db \
          --score-thr -7.3 --ad-thr 0.28 --dist-thr 3.5 --top-window 10 \
          --out "${out}_conf" >"${out}_conf.log"
      }
      dockrun 20A
      dockrun 14A --box-size-override 14 14 12

  Measured 2026-12-26, with the receptor and library hashed so the comparison is provably
  one-variable:

      receptor.pdbqt sha256[:16]  : 7b0a4cefe40d8eb3
      prepared library sha256[:16]: fb3b76b2d2044adf (15 files)

      box            docked     passed    best-score range       reference
      20 x 20 x 20   11 unique  11 of 11  -9.754 .. -8.098       passes, best -9.754
      14 x 14 x 12   11 unique  1 of 11   -9.010 .. -4.667       passes, best -9.01

  A box tight enough to crowd the ligand produces uniformly poorer scores that the score gate
  then rejects wholesale. The reference survives both because it is the best binder in the
  set; everything else falls off. Before tuning a threshold, check that the box is not what
  you are measuring.

  **What this does not establish.** The engine was never varied, so "more than the engine"
  is not a claim this page can make. Upstream reports 8 to 10 of 11 for the tight box with an
  ADFRsuite-prepared receptor, against 1 of 11 here with a Meeko one, so the preparation
  moves it too — by how much is unmeasured, because ADFRsuite was unavailable.
- **`scarify` drops the altLoc flag but keeps both alternates.** This is the one to watch.
  Menin 4GQ6 carries 78 altLoc-flagged atom records; the `scar.pdb` written from it has
  **8 residues with duplicated atom names** — two `CA`, two `CB` and so on, all with a
  blank altLoc column. Meeko's receptor prep refuses such a structure outright, naming the
  first offending residue. Filter the wild-type PDB **before** `scarify`, as the cysteine
  example above does; filtering afterwards cannot help, because the column that identifies
  an alternate is already blank — which is also why the `deleteAltB` step in the ADFRsuite
  recipe looks unlikely to rescue it, though ADFRsuite was not available here to confirm
  that. Verified: 8 affected residues before the pre-filter, 0 after. Structures with no
  alternates, 3DZ5 among them, are unaffected. Both counts, on any entry:

      awk '/^(ATOM|HETATM)/ && substr($0,17,1)!=" " {n++} END {print "altLoc records:", n+0}' in.pdb
      python - <<'PY'
      from collections import Counter
      by = {}
      for l in open("cys_scar/scar.pdb"):
          if l.startswith(("ATOM", "HETATM")):
              by.setdefault((l[21], l[22:27].strip()), []).append(l[12:16].strip())
      print("residues with a duplicated atom name:",
            sum(1 for v in by.values() if any(n > 1 for n in Counter(v).values())))
      PY
- **`--action to_gly` leaves a stray `HG` atom on the new glycine.** Measured on 4GQ6,
  whose deposited coordinates contain no hydrogens at all. Receptor preparation drops it,
  so it is harmless on the documented route — but a parser that validates residue
  composition will reject a glycine carrying a thiol hydrogen.
- **The PDB file is the input, not the mmCIF.** Entries served only as mmCIF need
  converting first, then `--wt-pdb` rather than `--pdb-id`.
- **Re-check the reacting atom against the structure you actually downloaded.** The current
  RCSB 3DZ5 models the cofactor with atoms `C`, `O`, `CA`, `CB` and its reacting carbon
  `C` at (−22.695, −11.567, 10.587). Re-preparations from 2023 name that atom `C2` and
  place it elsewhere. Pass the wrong name and the whole distance gate is measured from the
  wrong point — `scarify` refuses to guess between them, which is why it asks.
- **`--exclude` is how non-covalent entries stay out of a covalent test**, and it accepts
  either the internal `LIG_NNNN` name or the vendor id.
- **`dock` invents its own output directory** when `--out` is omitted, named for the PDB id
  and the time. Pass `--out`.

## What a pass is, and is not

A pass says a compound has a pose that scores well, scores well for its size, and puts its
warhead within reach of the residue you targeted. It does not say the compound reacts. The
warhead's intrinsic reactivity, its selectivity against the rest of the proteome, and the
kinetics of adduct formation are all outside what this measures, and a covalent hit has to
be confirmed experimentally — in the 2026 Menin work, by a residue-dependent mass shift.

Nor are the scores affinities. They are Vina scores, and Vina ranks poses; the usual
cautions about reading them as binding energies apply here exactly as they do to any
docking run.

Calibrate against known chemistry before trusting a ranking. The control set exists for
this, and the useful half of it is the negative: a screen that cannot reject MGBG is not
measuring what you think.

## Try it

A self-contained check that this page still holds. It fetches the crystal structure and the
control set, runs the CPU pipeline on the two anchors of the published benchmark — the
reference inhibitor and the designed negative control — and then **recomputes the filter from
the per-pose table and from the pose coordinates**, so that a wrong number in an intermediate
file fails rather than being read back as agreement.

**Data.** Two public datasets, no account, both confirmed reachable 2026-12-26:

    https://files.rcsb.org/download/3DZ5.pdb
    https://raw.githubusercontent.com/SenLiu-Lab/SCARdock-v2/v2.0.1/examples/adometdc/adometdc_control_ligands.sdf

3DZ5 is S-adenosylmethionine decarboxylase from the RCSB Protein Data Bank, which places its
coordinate files in the public domain. The 15-compound control set is the SCARdock
repository's own example data, pinned at tag `v2.0.1`, under that project's MIT licence.
Taking the structure live from RCSB is deliberate: the reacting atom is read out of the
downloaded file and compared with what the pipeline recorded, so a re-versioned entry fails
loudly instead of silently shifting the target point.

**Run.** Needs the environment from *Install*, with `scardock` on `PATH` and `VINA_BIN`
pointing at the Vina executable. About 15 seconds of compute after the two downloads.

```bash
set -euo pipefail
: "${VINA_BIN:?set VINA_BIN to the AutoDock Vina 1.2.7 executable (see Install)}"

# A fresh directory every run. A fixed name lets a previous run's artefacts stand in for
# this one's, which is how a failed stage still reaches the checker looking clean.
RUN="$(mktemp -d "${TMPDIR:-/tmp}/scardock_check.XXXXXX")"
cd "$RUN"
echo "run directory: $RUN"

# --fail turns an HTTP error into a non-zero exit instead of a file full of error page.
curl -fsS -o 3DZ5.pdb https://files.rcsb.org/download/3DZ5.pdb
curl -fsS -o controls.sdf \
  https://raw.githubusercontent.com/SenLiu-Lab/SCARdock-v2/v2.0.1/examples/adometdc/adometdc_control_ligands.sdf

scardock scarify --wt-pdb 3DZ5.pdb --scar-site 68 --resname PYR \
  --chain A --chain B --action delete --bond-atom C --out-dir 01_scar >scarify.log
python -m meeko.cli.mk_prepare_receptor --read_pdb 01_scar/scar.pdb -o receptor -p >receptor.log
scardock dbprep --sdf controls.sdf --out prepared_db --force-field mmff >dbprep.log 2>dbprep.err

# Dock only the two anchors: the reference inhibitor and the designed negative control.
OTHERS=LIG_0001,LIG_0002,LIG_0003,LIG_0006,LIG_0007,LIG_0008,LIG_0009,LIG_0010,LIG_0013,LIG_0014
scardock dock --scar 01_scar --receptor-pdbqt receptor.pdbqt --prepared prepared_db \
  --target-residue PYR --exclude "$OTHERS" --engine vina --vina-bin "$VINA_BIN" \
  --exhaustiveness 30 --num-modes 20 --energy-range 3 --seed 42 --threads 8 \
  --out 03_dock >dock.log

# Nine filter runs. Arguments are written out rather than held in a variable: an unquoted
# "$flags" is split into words by sh and bash but NOT by zsh, where the whole string arrives
# as one argument and the run dies on a missing --pose-dir.
filt() {   # filt <outdir> <window> <score> <density> <distance>
  scardock conf --pose-dir 03_dock --scar 01_scar --prepared prepared_db \
    --top-window "$2" --score-thr "$3" --ad-thr "$4" --dist-thr "$5" --out "$1" >"$1.log"
}
filt 04_base   10 -7.300 0.28 3.5     # this target's published rule set
filt 04_s92    10 -9.200 0.28 3.5     # score bar moved inside the reference's own spread
filt 04_seq    10 -9.159 0.28 3.5     # score bar EQUAL to pose 3's score: <= admits it
filt 04_spast  10 -9.160 0.28 3.5     # one thousandth past it: pose 3 must drop out
filt 04_dens   10 -7.300 0.54 3.5     # density bar inside the reference's own spread
filt 04_dist   10 -7.300 0.28 3.22    # distance bar between pose 8 and pose 3
filt 04_densx  10 -7.300 0.90 3.5     # a density magnitude nothing here reaches
filt 04_distx  10 -7.300 0.28 0.1     # a separation no pose achieves
filt 04_win1    1 -7.300 0.28 3.5     # best-scoring pose only

python - <<'CHECK'
import gzip, json, math, re, sys
from pathlib import Path

MGBG, REF = "LIG_0004", "LIG_0005"
ANCHORS = (MGBG, REF)
# outdir, window, score_thr, ad_thr, dist_thr — must mirror the filt calls above
RUNS = (("04_base", 10, -7.300, 0.28, 3.5), ("04_s92", 10, -9.200, 0.28, 3.5),
        ("04_seq", 10, -9.159, 0.28, 3.5),  ("04_spast", 10, -9.160, 0.28, 3.5),
        ("04_dens", 10, -7.300, 0.54, 3.5), ("04_dist", 10, -7.300, 0.28, 3.22),
        ("04_densx", 10, -7.300, 0.90, 3.5), ("04_distx", 10, -7.300, 0.28, 0.1),
        ("04_win1", 1, -7.300, 0.28, 3.5))
WIDTH = {"validation": 9, "vendor": 3, "bonding": 5, "verdicts": 11, "confs": 10}

fails, ran = [], 0
def ok(cond, what):
    global ran
    ran += 1
    print(("  ok   " if cond else "  FAIL ") + what)
    if not cond:
        fails.append(what)

def finite(x):
    try:
        v = float(x)
    except (TypeError, ValueError):
        return None
    return v if math.isfinite(v) else None

def table(path, width, sep="\t"):
    """Rows as dicts. Returns (rows, problems); a row of the wrong width is a problem,
    never a silently short dict — zip() would simply drop the missing keys."""
    p = Path(path)
    if not p.exists():
        return [], ["%s does not exist" % path]
    raw = gzip.open(p, "rt").read() if p.name.endswith(".gz") else p.read_text()
    lines = [l for l in raw.splitlines() if l.strip() and not l.startswith("#")]
    if not lines:
        return [], ["%s is empty" % path]
    bad = [i for i, l in enumerate(lines) if len(l.split(sep)) != width]
    if bad:
        return [], ["%s: %d row(s) not %d fields wide" % (path, len(bad), width)]
    hdr = lines[0].split(sep)
    return [dict(zip(hdr, l.split(sep))) for l in lines[1:]], []

def pdb_atoms(path, chain=None, resseq=None, resname=None):
    out = []
    for l in Path(path).read_text().splitlines():
        if not l.startswith(("ATOM", "HETATM")):
            continue
        if chain is not None and l[21] != chain:
            continue
        if resseq is not None and l[22:26].strip() != str(resseq):
            continue
        if resname is not None and l[17:20].strip() != resname:
            continue
        out.append((l[12:16].strip(), l[21], l[17:20].strip(),
                    (float(l[30:38]), float(l[38:46]), float(l[46:54]))))
    return out

def pose_models(path):
    """[(score, [(element, xyz), ...]), ...] per MODEL, heavy atoms only, file order."""
    models, score, atoms = [], None, []
    for l in Path(path).read_text().splitlines():
        if l.startswith("REMARK VINA RESULT"):
            score = float(l.split(":")[1].split()[0])
        elif l.startswith(("ATOM", "HETATM")):
            nm = l[12:16].strip()
            el = re.sub(r"[0-9]", "", nm)
            if el[:1] == "H":
                continue
            atoms.append((el[:1], (float(l[30:38]), float(l[38:46]), float(l[46:54]))))
        elif l.startswith("ENDMDL"):
            if atoms and score is not None:
                models.append((score, atoms))
            score, atoms = None, []
    return models

print("1. the SCAR record is tied to the structure that was actually downloaded")
pyr = pdb_atoms("3DZ5.pdb", chain="A", resseq=68, resname="PYR")
ok(sorted(n for n, _, _, _ in pyr) == ["C", "CA", "CB", "O"],
   "downloaded 3DZ5 models PYR A 68 as exactly C, CA, CB, O (got %s)"
   % sorted(n for n, _, _, _ in pyr))
pyr_c = [xyz for n, _, _, xyz in pyr if n == "C"]
ok(len(pyr_c) == 1, "exactly one PYR A 68 atom named C in the downloaded file")
scar = json.loads(Path("01_scar/scar.json").read_text())
got = tuple(round(v, 3) for v in scar["ref_atom"]["coords"])
ok(scar["ref_atom"]["name"] == "C" and pyr_c and got == tuple(round(v, 3) for v in pyr_c[0]),
   "scar.json ref_atom is that same atom, at %s" % (got,))
ok(tuple(round(v, 3) for v in scar["box"]["center"]) == got,
   "the docking box is centred on it")
ok([float(s) for s in scar["box"]["size"]] == [20.0, 20.0, 20.0],
   "the box is the 20 A default, not a degenerate one (got %s)" % (scar["box"]["size"],))

print("2. the SCAR edit removed that residue and left the rest of the dimer alone")
# Every count below is a difference between two stages, so an unrelated structure with the
# right chain labels cannot satisfy them. No absolute atom count is hard-coded.
def chain_counts(path):
    at, res = {}, set()
    for nm, ch, rn, _ in pdb_atoms(path):
        at[ch] = at.get(ch, 0) + 1
        res.add((ch, rn, nm))
    return at, {c: len({r for r in res if r[0] == c}) for c in at}

wt = pdb_atoms("01_scar/wt_clean.pdb", chain="A", resseq=68, resname="PYR")
ok(sorted(n for n, _, _, _ in wt) == ["C", "CA", "CB", "O"],
   "wt_clean.pdb still holds PYR A 68 with all four atoms")
sp = pdb_atoms("01_scar/scar.pdb")
ok(len(sp) > 0, "scar.pdb is not empty (%d atoms)" % len(sp))
ok(not [a for a in sp if a[2] == "PYR"], "scar.pdb holds no PYR residue anywhere")
wa, _ = chain_counts("01_scar/wt_clean.pdb")
sa, _ = chain_counts("01_scar/scar.pdb")
delta = {c: wa.get(c, 0) - sa.get(c, 0) for c in set(wa) | set(sa)}
ok(delta == {"A": 4, "B": 0},
   "scar.pdb differs from the pre-edit copy by exactly the 4 atoms of PYR A 68 and nothing "
   "else, chain by chain (got %s)" % delta)

def residues(path):
    s = set()
    for l in Path(path).read_text().splitlines():
        if l.startswith(("ATOM", "HETATM")):
            s.add((l[21], l[22:27].strip()))
    return s

rs, rw = residues("01_scar/scar.pdb"), residues("01_scar/wt_clean.pdb")
ok(rw - rs == {("A", "68")} and rs - rw == set(),
   "and by exactly one residue, A 68 (removed %s, added %s)" % (sorted(rw - rs), sorted(rs - rw)))
rc = pdb_atoms("receptor.pdbqt")
ok(not [a for a in rc if a[2] == "PYR"], "receptor.pdbqt holds no PYR residue")
ok(residues("receptor.pdbqt") == rs,
   "receptor.pdbqt covers exactly the residues of scar.pdb — same chains, same numbering, "
   "so a different structure with the right chain labels would not pass")
ra, _ = chain_counts("receptor.pdbqt")
ok(all(ra[c] > sa[c] for c in sa) and set(ra) == set(sa),
   "and carries more atoms per chain than scar.pdb, the polar hydrogens prep added (%s vs %s)"
   % (ra, sa))

print("3. every compound in the input SDF was prepared, once, and cleared the 2.0 gate")
blocks = [l.strip() for l in Path("controls.sdf").read_text().splitlines() if l.strip() == "$$$$"]
val, errs = table("prepared_db/validation.tsv", WIDTH["validation"])
ok(not errs, "validation.tsv parses with every row the full width" + ("; " + errs[0] if errs else ""))
names = [r["name"] for r in val]
ok(len(blocks) == 15 and len(val) == len(blocks) and len(set(names)) == len(names),
   "the %d SDF records became %d distinct validation rows" % (len(blocks), len(set(names))))
stems = {p.stem for p in Path("prepared_db/pdbqt").glob("*.pdbqt")}
ok(stems == set(names), "the prepared PDBQT set is exactly those names (%d files)" % len(stems))
ok(all(r["status"] == "PASS" for r in val) and {r["status"] for r in val} <= {"PASS", "FAIL"},
   "every status is a real verdict and every one is PASS")
numeric_bad = [r["name"] for r in val
               if finite(r["spread_A"]) is None or finite(r["min_bond_A"]) is None
               or finite(r["max_bond_A"]) is None or not str(r["z_nonzero"]).isdigit()]
ok(not numeric_bad, "every numeric column is finite and parseable")
ok(all(finite(r["spread_A"]) > 1.0 and int(r["z_nonzero"]) > 0 for r in val),
   "every compound is genuinely 3D")

print("4. the two docked compounds are the two anchors, and their warhead maps to chemistry")
ven, e1 = table("prepared_db/vendor_ids.tsv", WIDTH["vendor"])
bnd, e2 = table("prepared_db/bonding_atoms.tsv", WIDTH["bonding"])
ok(not e1 and not e2, "vendor_ids.tsv and bonding_atoms.tsv parse at full width")
vmap, bmap = {}, {}
dupes = []
for r in ven:
    if r["name"] in vmap and vmap[r["name"]] != r["vendor_id"]:
        dupes.append(r["name"])
    vmap[r["name"]] = r["vendor_id"]
for r in bnd:
    if r["name"] in bmap and bmap[r["name"]] != r:
        dupes.append(r["name"])
    bmap[r["name"]] = r
ok(not dupes and len(ven) == len(set(r["name"] for r in ven))
   and len(bnd) == len(set(r["name"] for r in bnd)),
   "neither table carries a duplicate or conflicting record")
ok(vmap.get(MGBG) == "1I7C_MGBG", "LIG_0004 is MGBG, the designed negative control")
ok(vmap.get(REF) == "1I7M_SAM486A", "LIG_0005 is SAM486A, the reference inhibitor")

models, bond_ids = {}, {}
for lig in ANCHORS:
    models[lig] = pose_models("03_dock/posix_out/%s_out.pdbqt" % lig)
    raw = bmap.get(lig, {}).get("bond_atom_ids", "")
    bond_ids[lig] = [int(x) for x in raw.split(";") if re.fullmatch(r"-?\d+", x.strip())]

ok(all(bmap.get(l, {}).get("warhead") == "52" for l in ANCHORS),
   "both anchors match warhead 52, the guanidine pattern")
ok(len(bond_ids[MGBG]) == 2 and len(bond_ids[REF]) == 1,
   "MGBG reports two candidate bonding atoms and the reference one (%s, %s)"
   % (bond_ids[MGBG], bond_ids[REF]))
for lig, who in ((MGBG, "MGBG"), (REF, "SAM486A")):
    ids, n = bond_ids[lig], len(models[lig][0][1])
    ok(ids and len(set(ids)) == len(ids) and all(1 <= i <= n for i in ids),
       "%s bonding ids are distinct and inside 1..%d — a 0 would index the last atom, "
       "and 1;1 would count one atom twice (got %s)" % (who, n, ids))

def guanidine_terminal_N(atoms):
    """{terminal N index (1-based): its carbon} from the pose geometry alone."""
    nb = [[j for j in range(len(atoms))
           if j != i and math.dist(atoms[i][1], atoms[j][1]) < 1.8]
          for i in range(len(atoms))]
    out = {}
    for i, (el, _) in enumerate(atoms):
        if el != "N" or len(nb[i]) != 1:
            continue
        c = nb[i][0]
        if atoms[c][0] == "C" and sum(1 for j in nb[c] if atoms[j][0] == "N") >= 2:
            out[i + 1] = c + 1
    return out

for lig, who in ((MGBG, "MGBG"), (REF, "SAM486A")):
    atoms = models[lig][0][1]
    term = guanidine_terminal_N(atoms)
    ids = bond_ids[lig]
    carbons = [term.get(i) for i in ids]
    ok(all(i in term for i in ids),
       "%s bonding atoms are terminal nitrogens on a guanidine carbon, read off the pose "
       "geometry — an interior N or a carbon would fail (terminal N here: %s)"
       % (who, sorted(term)))
    ok(len(set(carbons)) == len(carbons) and None not in carbons,
       "%s names one nitrogen per guanidine group, not two of the same group" % who)

print("5. every filter run is internally consistent and reproduces the documented rule")
observed = {}
for outdir, window, sthr, athr, dthr in RUNS:
    confs, ce = table("%s/conformations.tsv.gz" % outdir, WIDTH["confs"])
    verds, ve = table("%s/ligand_verdicts.tsv" % outdir, WIDTH["verdicts"])
    broken = ce + ve
    ok(not broken, "%s: both reports parse at full width%s"
       % (outdir, ("; " + broken[0]) if broken else ""))
    # Every run contributes the same six checks below whether or not its files parsed, so
    # "N checks ran" is a fixed number. A truncated or missing report fails them rather
    # than removing them from the total, which would otherwise read as a smaller clean run.
    shape, gate, dist, wins, agree = [], [], [], [], []
    if broken:
        shape = gate = dist = wins = agree = ["%s could not be read" % outdir]
    ok(not broken and {r["ligand"] for r in verds} == set(ANCHORS)
       and len(verds) == len(ANCHORS),
       "%s: exactly the two anchors have verdicts, no more and no fewer" % outdir)
    ok(not broken and {r["pass"] for r in verds} <= {"0", "1"},
       "%s: every verdict is 0 or 1, not a word" % outdir)
    # `conf` records the rule it applied on the first line of its verdict table. Comparing
    # that against the thresholds this page claims is what pins them: a bar moved by a
    # hundredth changes no verdict here, because no pose lies in the gap, so nothing in the
    # per-pose arithmetic below would notice. This does.
    head = Path("%s/ligand_verdicts.tsv" % outdir)
    line = head.read_text().splitlines()[0] if head.exists() else ""
    m = re.search(r"top-(\d+) conformation has score <= (\S+) AND density <= (\S+) AND "
                  r"dist_bond_atom <= (\S+) A \(covalent atom \(([^)]*)\)\)", line)
    claimed = (window, sthr, -athr, dthr, tuple(round(v, 3) for v in scar["ref_atom"]["coords"]))
    stated = None
    if m:
        stated = (int(m.group(1)), float(m.group(2)), float(m.group(3)), float(m.group(4)),
                  tuple(round(float(t), 3) for t in m.group(5).split(",")))
    ok(stated is not None and all(
        a == b if not isinstance(a, float) else abs(a - b) < 1e-9
        for a, b in zip(claimed, stated)),
       "%s: the rule the tool recorded is the rule this page states — top-%d, score <= %s, "
       "density <= %s, dist <= %s (tool said %s)"
       % (outdir, window, sthr, -athr, dthr, stated))
    passed, reported = {}, {}
    for lig in (() if broken else ANCHORS):
        rows = [r for r in confs if r["ligand"] == lig]
        ranks = sorted(int(r["pose"]) for r in rows)
        if ranks != list(range(1, 21)):
            shape.append("%s has ranks %s" % (lig, ranks[:3]))
            continue
        ha = {r["HA"] for r in rows}
        if len(ha) != 1 or not str(list(ha)[0]).isdigit() or int(list(ha)[0]) <= 0:
            shape.append("%s HA column is %s" % (lig, ha))
            continue
        ha = int(list(ha)[0])
        if ha != len(models[lig][0][1]):
            shape.append("%s HA %d but %d heavy atoms in the pose"
                         % (lig, ha, len(models[lig][0][1])))
            continue
        by_rank = {int(r["pose"]): r for r in rows}
        # rank must be the score ordering, and `win` must be membership of the top `window`
        order = sorted(by_rank, key=lambda k: float(by_rank[k]["score(kcal/mol)"]))
        if order != list(range(1, 21)):
            shape.append("%s poses are not numbered in score order" % lig)
            continue
        pose_by_rank = sorted(models[lig], key=lambda m: m[0])
        qual = []
        for rank, r in by_rank.items():
            s = finite(r["score(kcal/mol)"])
            d = finite(r["affinity_density(kcal/mol/HA)"])
            x = finite(r["dist_to_bond_atom(A)"])
            if s is None or d is None or x is None or x < 0:
                shape.append("%s pose %d has a non-finite or negative value" % (lig, rank))
                continue
            if r["win"] not in ("0", "1") or r["meets_all"] not in ("0", "1"):
                shape.append("%s pose %d has a non-boolean flag" % (lig, rank))
                continue
            if abs(d - s / ha) > 1e-3:
                gate.append("%s pose %d density %s is not %s/%d" % (lig, rank, d, s, ha))
            # the distance column, recomputed from this pose's own coordinates
            pscore, patoms = pose_by_rank[rank - 1]
            if abs(pscore - s) > 1e-6:
                shape.append("%s pose %d score %s is not the pose file's %s"
                             % (lig, rank, s, pscore))
                continue
            mine = min(math.dist(patoms[i - 1][1], tuple(scar["ref_atom"]["coords"]))
                       for i in bond_ids[lig])
            if abs(mine - x) > 0.01:
                dist.append("%s pose %d reports %.3f A, coordinates give %.3f"
                            % (lig, rank, x, mine))
            if (r["win"] == "1") != (rank <= window):
                wins.append("%s pose %d win=%s at window %d" % (lig, rank, r["win"], window))
            expect = (s <= sthr) and (d <= -athr) and (x <= dthr)
            if (r["meets_all"] == "1") != expect:
                agree.append("%s pose %d meets_all=%s, rule says %s"
                             % (lig, rank, r["meets_all"], expect))
            if rank <= window and r["meets_all"] == "1":
                qual.append(rank)
        passed[lig] = sorted(qual)
        v = [r for r in verds if r["ligand"] == lig][0]
        reported[lig] = v
        got_q = [int(t) for t in v["qualifying_confs"].split(",") if t.strip().isdigit()]
        best = min(float(r["score(kcal/mol)"]) for r in rows)
        if abs(float(v["best_score"]) - best) > 1e-6:
            agree.append("%s best_score %s is not the table's %s" % (lig, v["best_score"], best))
        if qual:
            bq = min(float(by_rank[r]["score(kcal/mol)"]) for r in qual)
            if abs(float(v["best_qualifying_score"]) - bq) > 1e-6:
                agree.append("%s best_qualifying_score %s is not %s"
                             % (lig, v["best_qualifying_score"], bq))
        if sorted(got_q) != sorted(qual):
            agree.append("%s qualifying_confs %s is not %s" % (lig, got_q, qual))
        if (v["pass"] == "1") != bool(qual):
            agree.append("%s verdict %s does not follow from %d qualifying poses"
                         % (lig, v["pass"], len(qual)))
    ok(not shape, "%s: 20 uniquely ranked poses per anchor, score-ordered, finite, with a "
                  "heavy-atom count matching the pose file%s"
       % (outdir, ("; " + shape[0]) if shape else ""))
    ok(not gate, "%s: density is score over heavy atoms on every row%s"
       % (outdir, ("; " + gate[0]) if gate else ""))
    ok(not dist, "%s: every reported distance matches one recomputed from the pose's own "
                 "coordinates%s" % (outdir, ("; " + dist[0]) if dist else ""))
    ok(not wins, "%s: win marks exactly the top %d poses by score%s"
       % (outdir, window, ("; " + wins[0]) if wins else ""))
    ok(not agree, "%s: score<=%s AND density<=%s AND dist<=%s reproduces every flag, "
                  "verdict and reported score%s"
       % (outdir, sthr, -athr, dthr, ("; " + agree[0]) if agree else ""))
    observed[outdir] = passed

print("6. each threshold is read, and read as an inclusive bound on a magnitude")
base = observed["04_base"]
ok(base.get(REF) == [2, 3, 8] if base.get(REF) is not None else False,
   "the published rule set qualifies the reference on poses 2, 3 and 8 (got %s)"
   % base.get(REF))
ok(base.get(REF) and min(base[REF]) > 1,
   "the best-scoring pose is NOT among them — the claim this whole page rests on")
ok(observed["04_s92"].get(REF) == [2],
   "moving the score bar to -9.2 drops poses 3 and 8 (got %s)" % observed["04_s92"].get(REF))
ok(observed["04_seq"].get(REF) == [2, 3],
   "a score bar EQUAL to pose 3's -9.159 still admits it, so the test is <= not < (got %s)"
   % observed["04_seq"].get(REF))
ok(observed["04_spast"].get(REF) == [2],
   "one thousandth past it drops pose 3, so the bar is read at full precision (got %s)"
   % observed["04_spast"].get(REF))
ok(observed["04_dens"].get(REF) == [2],
   "a density bar of 0.54, inside the reference's own -0.5738..-0.5145 spread, drops poses "
   "3 and 8 (got %s)" % observed["04_dens"].get(REF))
ok(observed["04_dist"].get(REF) == [2, 8],
   "a 3.22 A distance bar keeps pose 8 at 3.207 and drops pose 3 at 3.241 (got %s)"
   % observed["04_dist"].get(REF))
ok(observed["04_densx"].get(REF) == [],
   "a density magnitude of 0.9 refuses everything; read with the opposite sign it would "
   "admit everything (got %s)" % observed["04_densx"].get(REF))
ok(observed["04_distx"].get(REF) == [],
   "a 0.1 A bar refuses everything; read as a minimum it would admit everything (got %s)"
   % observed["04_distx"].get(REF))
ok(observed["04_win1"].get(REF) == [],
   "window 1 refuses the reference, because its best pose is the one that fails (got %s)"
   % observed["04_win1"].get(REF))

print("7. the negative control is rejected, and rejected for the reason claimed")
ok(base.get(REF) != [], "the reference passes the published rule set")
ok(base.get(MGBG) == [], "MGBG fails it — the control the protocol expects to fail")
mg_rows = [r for r in table("04_base/conformations.tsv.gz", WIDTH["confs"])[0]
           if r["ligand"] == MGBG and r["win"] == "1"]
near = [r for r in mg_rows if float(r["dist_to_bond_atom(A)"]) <= 3.5
        and float(r["affinity_density(kcal/mol/HA)"]) <= -0.28]
ok(len(mg_rows) == 10 and near,
   "at least one of MGBG's 10 in-window poses clears distance AND density, so 'rejected on "
   "score alone' is a statement about this run and not a guess (%d of %d)"
   % (len(near), len(mg_rows)))
ok(all(float(r["score(kcal/mol)"]) > -7.3 for r in mg_rows),
   "and none of them clears the score bar")

print()
print("observed 2026-12-26 — these move with engine and preparation, treat a mismatch as drift:")
for lig, who in ((REF, "SAM486A"), (MGBG, "MGBG   ")):
    v = [r for r in table("04_base/ligand_verdicts.tsv", WIDTH["verdicts"])[0]
         if r["ligand"] == lig][0]
    print("  %s best %8s  best_qualifying %8s  qualifying_confs %s"
          % (who, v["best_score"], v["best_qualifying_score"], v["qualifying_confs"]))
allc = table("04_base/conformations.tsv.gz", WIDTH["confs"])[0]
dens = [float(r["affinity_density(kcal/mol/HA)"]) for r in allc]
print("  MGBG    in-window poses clearing distance AND density: %d of %d" % (len(near), len(mg_rows)))
print("  density spans %.4f to %.4f over %d rows; %d are refused by the -0.28 bar, so at the "
      "published setting the density gate decides nothing here"
      % (min(dens), max(dens), len(dens), sum(1 for x in dens if x > -0.28)))
print("  reference qualifying poses by run: " + ", ".join(
    "%s %s" % (d.replace("04_", ""), observed[d].get(REF)) for d, *_ in RUNS))

print()
print("%d checks ran, %d failed" % (ran, len(fails)))
if fails:
    print("FAILED: " + "; ".join(fails))
sys.exit(1 if fails else 0)
CHECK
```

**Expect**

`126 checks ran, 0 failed`, and exit status 0. The checks fall into three kinds, and the
difference matters when one of them goes red.

**Invariants — a failure means this page is wrong.**

- *Tied to the input, not to itself.* The reacting atom is read out of the downloaded
  `3DZ5.pdb` (PYR A 68, atoms C, O, CA, CB) and `scar.json` must name that same atom at that
  same coordinate. The box must be centred on it and must be the 20 Å default.
- *The edit is a difference, not an absolute.* `scar.pdb` must differ from `wt_clean.pdb` by
  exactly the four atoms and the one residue of PYR A 68, chain by chain, and
  `receptor.pdbqt` must cover exactly the residues of `scar.pdb`. No absolute atom count is
  hard-coded, so an unrelated structure carrying the right chain labels cannot satisfy them.
- *Every compound accounted for once.* The 15 records in the input SDF must become 15
  distinct validation rows and exactly that set of prepared PDBQTs. Row widths, flag
  vocabularies and numeric fields are validated before any value is read, so a repeated row,
  a truncated row or a word where a flag belongs fails here.
- *The bonding atom is checked as chemistry.* Each declared index must be distinct, inside
  1..heavy-count, and must resolve — from the pose's own coordinates — to a terminal nitrogen
  on a carbon bearing two or more nitrogens, with one nitrogen per guanidine group. An index
  of 0 (which Python would read as the last atom), a repeated `1;1`, an interior nitrogen, or
  the partner nitrogen of the same group all fail.
- *The reported numbers are recomputed.* Affinity density must equal score over heavy atoms;
  every distance must match one recomputed from that pose's coordinates; `win` must mark
  exactly the top-N poses by score; and `meets_all`, the verdict, `best_score`,
  `best_qualifying_score` and `qualifying_confs` must all follow from the three gates. The
  rule line `conf` records is compared against the thresholds this page states, which is what
  pins a bar that no pose happens to straddle.
- *The gates are inclusive bounds on magnitudes.* A score bar equal to pose 3's −9.159 must
  still admit it, and −9.160 must not: that is the difference between `<=` and `<`, and the
  score column is exact where the rounded density and distance columns are not. Bars at 0.9
  and 0.1 Å, which nothing in this set reaches, must refuse everything — read with the
  opposite sign they would admit everything instead.
- *The control fails, and fails for the stated reason.* The reference passes the published
  rule set; MGBG does not; and at least one of MGBG's in-window poses must clear distance and
  density, or "rejected on score alone" would be a claim the run does not support.

**Fixture pins — true of this benchmark, and the reason the run is worth doing.** The
reference qualifies on poses 2, 3 and 8, and its best-scoring pose is not among them. These
are specific to this fixture rather than to the method, and they are asserted because without
them the window and ordering checks prove nothing.

**Observed values, dated — these move with the engine build and the receptor preparation, so
a mismatch is drift to investigate:**

```text

observed 2026-12-26 — these move with engine and preparation, treat a mismatch as drift:
  SAM486A best   -9.754  best_qualifying   -9.238  qualifying_confs 2,3,8
  MGBG    best    -6.97  best_qualifying     None  qualifying_confs -
  MGBG    in-window poses clearing distance AND density: 5 of 10
  density spans -0.5738 to -0.4364 over 40 rows; 0 are refused by the -0.28 bar, so at the published setting the density gate decides nothing here
  reference qualifying poses by run: base [2, 3, 8], s92 [2], seq [2, 3], spast [2], dens [2], dist [2, 8], densx [], distx [], win1 []

126 checks ran, 0 failed
```

The number of passing compounds for the full set is deliberately not among the assertions;
see *The box decides what this screen measures* under *Sharp edges*.

## Citing it

SCARdock 2.0 is the software release of a protocol with its own literature. Cite the
method paper that introduced the SCAR strategy (Ai and colleagues, *Journal of Chemical
Information and Modeling*, 2016, 56, 1563) and the 2023 server paper (Song and colleagues,
*ACS Omega*, 2023, 8, 10397). For 2.0 specifically, and for the Cys241 Menin case, cite
the 2026 preprint, doi:10.64898/2026.12.11.772815. Then cite the engines and toolkits the
run actually used — Vina, RDKit, Meeko, and ADFRsuite or whatever prepared your receptor —
because the scores depend on all of them.
