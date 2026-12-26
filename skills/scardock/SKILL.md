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
  against: SCARdock 2.0.1 at repo tag v2.0.1 / AutoDock Vina 1.2.7 prebuilt mac_aarch64 / RDKit 2026.9.3 / Meeko 0.9.0 / gemmi 0.7.5 / SciPy 1.17.1 / NumPy 2.4.6 / pandas 3.1.2 / Python 3.11 on macOS 27 arm64, no GPU / CPU vina engine only, the three GPU pipelines were not run and are not documented as runnable here / the AdoMetDC PYR-68 control set run end to end twice, 11 of 11 covalent ligands docked both times, 11 of 11 passing in the scarify default box and 1 of 11 in this target published 14x14x12 box off a byte-identical receptor, which is the box-sensitivity finding on the page / reference SAM486A best -9.754 against the -9.727 upstream records for the same engine and MGBG best -6.970 against -6.854, both in the default box / ADFRsuite and MGLTools were unavailable, so the receptor came from Meeko through the documented --receptor-pdbqt route and the preparation recipe was not compared against the published one / the Cys241 SCAR edit on Menin 4GQ6 run separately / every check in the Try it block broken by hand, eleven mutations across the check code and the files it reads, each failing the one check it names and nothing else, and the block still reports failures and exits 1 under python -O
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
lists Java 17 to 21 as a requirement for. The box already in `scar.json`, centred on the
reacting atom, is the default and is what the published runs used, so the walkthrough below
skips `sites` and needs no JVM.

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
awk '/^(ATOM|HETATM)/ { a = substr($0, 17, 1); if (a != " " && a != "A") next } { print }' \
  4GQ6.pdb > 4GQ6_altA.pdb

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
reacting atom : SG [-16.212, 5.74, 9.764]
edit          : CYS A 241 -> GLY (removed: CB, SG); bonding atom SG @ (-16.212, 5.74, 9.764) kept in scar.json
box           : {'center': [-16.212, 5.74, 9.764], 'size': [20.0, 20.0, 20.0]}
```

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

Measured 2026-12-26 on 8 threads: the whole block, downloads included, took 6 min 25 s,
nearly all of it the 11-compound dock; `dbprep` took 13 s. `dbprep` reported 15 prepared,
0 skipped, 0 validation failures and 3 compounds with no resolvable warhead — those three
are non-covalent controls, and the warning naming them is correct behaviour, not a fault.
All 11 compounds docked. `sdfout` wrote `unmapped_atoms` 0 on every row it exported.

**One compound passed.** That is not the published result, and the reason is the box — see
*The box decides more than the engine does* under *Sharp edges* before you read anything
into a pass count from this configuration.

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

## Receptor preparation

`scardock receptor` wraps ADFRsuite `prepare_receptor` with the published recipe,
`-U nphs_lps_waters_nonstdres_deleteAltB -A hydrogens`, falling back to MGLTools. Use it
if you have either installed; point `SCARDOCK_ADFR_BIN` or `SCARDOCK_MGLTOOLS` at one, or
pass `--bin`. **That recipe is the validated one** and it is what the published numbers
were produced with.

With neither available, prepare the PDBQT yourself and pass it to `dock --receptor-pdbqt`.
Meeko is the natural substitute because SCARdock already requires it. On the worked example
it produced a 2946-atom receptor carrying no `PYR` rows and both chains, against the roughly
2.9 k atoms upstream records for the ADFRsuite route. In the `scarify` default box the two
anchors then landed within 0.03 and 0.12 kcal/mol of the figures upstream reports for the
same engine, which is enough to confirm an install works.

**It is not enough to reproduce the published benchmark.** In this target's own
14 × 14 × 12 Å box the same Meeko receptor put the reference at −9.01 against upstream's
−9.4, and passed 1 of 11 where upstream passes 8 to 10. Part of that is the box (see *Sharp
edges*) and part is the preparation, and this page did not separate them — ADFRsuite was not
available here to run the comparison. If your result has to be comparable with a published
SCARdock number, prepare the receptor the way the protocol does.

Two practical differences, both measured on Menin 4GQ6:

- **Meeko stops rather than repairing.** It refused the structure with `Template matching
  failed for` and a list of seven residues, and wrote no file. `--delete_bad_res` completes
  the job, after which Cys241 appears in the PDBQT as a four-atom glycine carrying a polar
  hydrogen and no `SG` — the edit landed. Read the list before passing that flag; it names
  what you are about to drop from the receptor.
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

Warhead recognition is a built-in SMARTS table, matched automatically. Measured against
2.0.1: **54 entries numbered 1 to 54**, with per-warhead reacting-atom positions for 52 of
them (entries 53 and 54 fall back to the position recorded in the pattern). Target
residues across the table are **CYS 25, THR 8, PYR 8, HIS 7, SER 6, LYS 3, MET 1, GLU 1** —
cysteine chemistry is most of it. The repository's own comparison page says "52 warhead
SMARTS"; that is the count of entries with an explicit reacting-atom map, not the table
size.

Since 2.0.1 the table ships compressed inside the package rather than as a readable CSV, so
you cannot inspect it with a text editor — `warheads.table_path()` returns `None` on this
build. Matching itself is unaffected. **There is no flag that swaps the matching table**, so
do not plan around one: `--warheads` belongs to the `library` subcommand, where it exports a
per-residue warhead list, and asking it for the bundled table on 2.0.1 exits 2 with

    error: this build does not bundle the warhead table CSV (2.0.1+). Automatic warhead
    matching in dbprep is unaffected; to export a table, provide your own: --warheads <file.csv>

Per-compound overrides go through `dbprep --bonding-map` instead. Two checks worth running
on a new library:

```bash
python - <<'PY'
from scardock_gpu import warheads as w
print("table entries        :", len(w.WARHEADS))
print("acrylamide, ibrutinib:", w.find_warheads_in_smiles("C=CC(=O)N1CCC[C@@H]1c1nnc2c(N)ncnc2n1"))
print("warhead 1            :", w.warhead(1)["name"], w.warhead(1)["residues"])
PY
```

```text
table entries        : 54
acrylamide, ibrutinib: [1]
warhead 1            : acrylamide ('CYS',)
```

A compound whose warhead is not in the table gets no bonding atom and quietly degrades to
the all-heavy-atoms distance fallback. Supply `--bonding-map` for those, or accept that
their distance gate is not the gate you think it is.

## Engines and score scales

| engine | backend | hardware | scoring scale |
|---|---|---|---|
| `vina` | AutoDock Vina 1.1.2 / 1.2.x | any CPU | Vina |
| `pov`, `api`, `cli` | PocketVina 0.2–0.4 over OpenCL | NVIDIA, 24 GB VRAM or more | Vina |
| `gpu` | AutoDock-GPU v1.6 | NVIDIA, grid maps required | **AutoDock 4.2.6, not Vina** |

**The `gpu` engine's scores are on a different scale and must not be compared with the
others.** The repository's installation guide states it directly, of Vina-GPU v1.6 —
"different scale (do not mix scores with Vina/PocketVina)" — and the README gives the
size of it: the reference inhibitor scores about −4.6 there against about −9.1 on Vina.
The thresholds on this page are Vina-calibrated. Applied to `gpu` output they are not
conservative or aggressive, they are meaningless. Use that engine's own calibrated
parameters, or its reference-anchored mode, and keep thresholds per engine.

None of the GPU paths was exercised for this page. They additionally need an OpenCL or
CUDA stack and, for `gpu`, pre-generated AutoDock-4 grid maps whose box is fixed at
generation time. The upstream notes two limits worth knowing before you plan around them:
12 GB Volta cards die with `CL_OUT_OF_HOST_MEMORY` on both OpenCL engines, and the v1.6
grid-map sets used there carry no halogen maps, so brominated and chlorinated compounds
are refused rather than mis-scored.

## Sharp edges

- **The box decides more than the engine does.** Measured 2026-12-26 with everything else
  held fixed — a **byte-identical** receptor PDBQT, the same 15-compound library, the same
  Vina 1.2.7 build, the same centre, seed and exhaustiveness — only the box size changed:

      14 x 14 x 12 A  (this target's published box)   1 of 11 compounds passed
      20 x 20 x 20 A  (the scarify default)          11 of 11 compounds passed

  Upstream reports 8 to 10 of 11 for the tight box with an ADFRsuite-prepared receptor, so
  the preparation moves it too. Either way, a box small enough to crowd the ligand produces
  uniformly poor scores that the score gate then rejects wholesale — in the 14 Å run the ten
  failures scored **−4.667 to −6.466**, against **−8.098 to −8.707** for those same ten
  compounds in the wider box. Before you tune a threshold, check that the box is not what
  you are measuring.
- **`scarify` drops the altLoc flag but keeps both alternates.** This is the one to watch.
  Menin 4GQ6 carries 78 altLoc-flagged atom records; the `scar.pdb` written from it has
  **8 residues with duplicated atom names** — two `CA`, two `CB` and so on, all with a
  blank altLoc column. Meeko's receptor prep refuses such a structure outright, naming the
  first offending residue. Filter the wild-type PDB **before** `scarify`, as the cysteine
  example above does; filtering afterwards cannot help, because the column that identifies
  an alternate is already blank — which is also why the `deleteAltB` step in the ADFRsuite
  recipe looks unlikely to rescue it, though ADFRsuite was not available here to confirm
  that. Verified: 8 affected residues before the pre-filter, 0 after. Structures with no
  alternates, 3DZ5 among them, are unaffected.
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

A self-contained check that this page still holds. It fetches the crystal structure and
the control set, runs the full CPU pipeline on the two anchors of the published benchmark
— the reference inhibitor and the designed negative control — and then recomputes the
filter from the per-pose table to confirm the rules are what this page says they are.

**Data.** Two public datasets, no account, both confirmed reachable 2026-12-26:

    https://files.rcsb.org/download/3DZ5.pdb
    https://raw.githubusercontent.com/SenLiu-Lab/SCARdock-v2/v2.0.1/examples/adometdc/adometdc_control_ligands.sdf

3DZ5 is S-adenosylmethionine decarboxylase from the RCSB Protein Data Bank, which places
its coordinate files in the public domain. The 15-compound control set is the SCARdock
repository's own example data, pinned at tag `v2.0.1`, under that project's MIT licence.
Taking the structure live from RCSB is deliberate — the reacting atom's name and
coordinates are asserted below, so a re-versioned entry fails loudly instead of silently
shifting the target point.

**Run.** Needs the environment from *Install*, with `scardock` on `PATH` and `VINA_BIN`
pointing at the Vina executable. About 15 seconds of compute after the two downloads.

```bash
set -e
: "${VINA_BIN:?set VINA_BIN to the AutoDock Vina 1.2.7 executable (see Install)}"
mkdir -p scardock_check && cd scardock_check

curl -sS -o 3DZ5.pdb https://files.rcsb.org/download/3DZ5.pdb
curl -sS -o controls.sdf \
  https://raw.githubusercontent.com/SenLiu-Lab/SCARdock-v2/v2.0.1/examples/adometdc/adometdc_control_ligands.sdf

scardock scarify --wt-pdb 3DZ5.pdb --scar-site 68 --resname PYR \
  --chain A --chain B --action delete --bond-atom C --out-dir 01_scar >/dev/null

python -m meeko.cli.mk_prepare_receptor --read_pdb 01_scar/scar.pdb -o receptor -p >/dev/null

scardock dbprep --sdf controls.sdf --out prepared_db --force-field mmff 2>/dev/null | tail -1

# Dock only the two anchors: the reference inhibitor and the designed negative control.
OTHERS=LIG_0001,LIG_0002,LIG_0003,LIG_0006,LIG_0007,LIG_0008,LIG_0009,LIG_0010,LIG_0013,LIG_0014
scardock dock --scar 01_scar --receptor-pdbqt receptor.pdbqt --prepared prepared_db \
  --target-residue PYR --exclude "$OTHERS" --engine vina --vina-bin "$VINA_BIN" \
  --exhaustiveness 30 --num-modes 20 --energy-range 3 --seed 42 --threads 8 \
  --out 03_dock >/dev/null

# The published AdoMetDC rule set, then one tightened copy of each of the three gates.
# 0.9 kcal/mol/atom and 0.1 A are magnitudes nothing in this set reaches, so each of those
# two runs has to refuse everything. Were either threshold applied with the opposite sign,
# it would instead admit everything, and the checks below would see it.
base="--pose-dir 03_dock --scar 01_scar --prepared prepared_db --top-window 10"
scardock conf $base --score-thr -7.3 --ad-thr 0.28 --dist-thr 3.5 --out 04_base >/dev/null
scardock conf $base --score-thr -7.3 --ad-thr 0.90 --dist-thr 3.5 --out 04_dens >/dev/null
scardock conf $base --score-thr -7.3 --ad-thr 0.28 --dist-thr 0.1 --out 04_dist >/dev/null
scardock conf --pose-dir 03_dock --scar 01_scar --prepared prepared_db --top-window 1 \
  --score-thr -7.3 --ad-thr 0.28 --dist-thr 3.5 --out 04_win >/dev/null

python - <<'CHECK'
import gzip, json, re, sys
from pathlib import Path

fails, ran = [], 0
def ok(cond, what):
    global ran
    ran += 1
    print(("  ok   " if cond else "  FAIL ") + what)
    if not cond:
        fails.append(what)

def rows(path, sep="\t"):
    out = []
    txt = gzip.open(path, "rt").read() if str(path).endswith(".gz") else Path(path).read_text()
    lines = [l for l in txt.splitlines() if l.strip() and not l.startswith("#")]
    hdr = lines[0].split(sep)
    for l in lines[1:]:
        out.append(dict(zip(hdr, l.split(sep))))
    return out

def passed(d):
    return {r["ligand"]: r["pass"] == "1" for r in rows(f"{d}/ligand_verdicts.tsv")}

print("1. the SCAR record names the covalent atom the current RCSB entry carries")
scar = json.loads(Path("01_scar/scar.json").read_text())
ok(scar["ref_atom"]["name"] == "C", "ref_atom is the PYR-68 adduct carbon C")
ok([round(v, 3) for v in scar["ref_atom"]["coords"]] == [-22.695, -11.567, 10.587],
   "ref_atom sits at (-22.695, -11.567, 10.587)")
ok(scar["chains"] == ["A", "B"], "both chains of the autocatalytic dimer are recorded")

print("2. the SCAR edit removed the covalent residue from the docking receptor only")
has_pyr = lambda p: any(l.startswith(("ATOM", "HETATM")) and l[17:20] == "PYR"
                        for l in Path(p).read_text().splitlines())
ok(not has_pyr("01_scar/scar.pdb"), "scar.pdb carries no PYR rows")
ok(has_pyr("01_scar/wt_clean.pdb"), "wt_clean.pdb still carries PYR (the pre-edit copy)")
rec = [l for l in Path("receptor.pdbqt").read_text().splitlines()
       if l.startswith(("ATOM", "HETATM"))]
ok(not any(l[17:20] == "PYR" for l in rec), "receptor.pdbqt carries no PYR rows")
ok({l[21] for l in rec} == {"A", "B"}, "receptor.pdbqt holds both chains")

print("3. every ligand cleared the 2.0 preparation gate")
val = rows("prepared_db/validation.tsv")
ok(len(val) == 15, "validation.tsv has 15 ligand rows (got %d)" % len(val))
ok(all(r["status"] == "PASS" for r in val), "every prepared ligand is PASS")
ok(all(float(r["spread_A"]) > 1.0 and int(r["z_nonzero"]) > 0 for r in val),
   "every ligand is genuinely 3D (spread > 1 A, non-zero z)")

print("4. the two docked ligands are the two anchors, and their warhead resolves")
vendor = {r["name"]: r["vendor_id"] for r in rows("prepared_db/vendor_ids.tsv")}
ok(vendor.get("LIG_0004") == "1I7C_MGBG", "LIG_0004 is MGBG, the designed negative control")
ok(vendor.get("LIG_0005") == "1I7M_SAM486A", "LIG_0005 is SAM486A, the reference inhibitor")
bond = {r["name"]: r for r in rows("prepared_db/bonding_atoms.tsv")}
ok(bond["LIG_0004"]["warhead"] == "52" and bond["LIG_0005"]["warhead"] == "52",
   "both anchors match warhead 52 (guanidine)")
ids = lambda n: [int(x) for x in bond[n]["bond_atom_ids"].split(";")]
ok(len(ids("LIG_0004")) == 2, "MGBG reports two candidate bonding atoms (symmetric guanidines)")
ok(len(ids("LIG_0005")) == 1, "SAM486A reports one bonding atom")

def heavy_names(path):
    names = []
    for l in Path(path).read_text().splitlines():
        if l.startswith("MODEL") and names:
            break
        if l.startswith(("ATOM", "HETATM")):
            nm = l[12:16].strip()
            el = re.sub(r"[0-9]", "", nm)
            if el and el[0] == "H":
                continue
            names.append(nm)
    return names

for lig, who in (("LIG_0004", "MGBG"), ("LIG_0005", "SAM486A")):
    hv = heavy_names(f"03_dock/posix_out/{lig}_out.pdbqt")
    el = [re.sub(r"[0-9]", "", hv[i - 1]) for i in ids(lig)]
    ok(all(e == "N" for e in el),
       "%s bonding atom(s) %s are nitrogen, not an arbitrary index" % (who, ids(lig)))

print("5. the three gates are exactly what this page says they are")
conf = rows("04_base/conformations.tsv.gz")
ok(len(conf) == 40, "40 conformation rows reported (2 ligands x 20 modes), got %d" % len(conf))
bad_density = [r for r in conf
               if abs(float(r["affinity_density(kcal/mol/HA)"])
                      - float(r["score(kcal/mol)"]) / int(r["HA"])) > 1e-3]
ok(not bad_density, "affinity density is score / heavy-atom count on all 40 rows")
mism = [r for r in conf
        if (r["meets_all"] == "1") != (float(r["score(kcal/mol)"]) <= -7.3
                                       and float(r["affinity_density(kcal/mol/HA)"]) <= -0.28
                                       and float(r["dist_to_bond_atom(A)"]) <= 3.5)]
ok(not mism, "recomputing score<=-7.3 AND density<=-0.28 AND dist<=3.5 reproduces meets_all "
             "on all 40 rows (the density term refuses none of them — see the sign checks)")
base = passed("04_base")
for lig in base:
    window_hit = any(r["ligand"] == lig and r["win"] == "1" and r["meets_all"] == "1"
                     for r in conf)
    ok(base[lig] == window_hit,
       "%s verdict equals 'some in-window conformation meets all three'" % lig)

print("6. the designed negative control is rejected and the reference is not")
ok(base["LIG_0005"], "SAM486A passes the published AdoMetDC rule set")
ok(not base["LIG_0004"], "MGBG fails it — the control the 2023 protocol expects to fail")

print("7. --ad-thr and --dist-thr bound a magnitude, and bound it in the refusing direction")
ok(not passed("04_dens")["LIG_0005"],
   "SAM486A is refused at --ad-thr 0.9, a density magnitude no conformation here reaches "
   "(it would pass if the bar were read as +0.9)")
ok(not passed("04_dist")["LIG_0005"],
   "SAM486A is refused at --dist-thr 0.1, a separation no pose achieves "
   "(it would pass if the bar were read as a minimum)")

print("8. tightening a gate can only shrink the passing set")
for name, d in (("density 0.28 -> 0.9", "04_dens"),
                ("distance 3.5 -> 0.1 A", "04_dist"),
                ("window 10 -> 1", "04_win")):
    tight = passed(d)
    grew = [l for l in tight if tight[l] and not base.get(l)]
    ok(not grew, "tightening %s passes nothing new" % name)

print()
print("observed 2026-12-26 — these move with engine and preparation, treat a mismatch as drift:")
v = {r["ligand"]: r for r in rows("04_base/ligand_verdicts.tsv")}
for lig, who in (("LIG_0005", "SAM486A"), ("LIG_0004", "MGBG   ")):
    r = v[lig]
    print("  %s best %8s  best_qualifying %8s  qualifying_confs %s"
          % (who, r["best_score"], r["best_qualifying_score"], r["qualifying_confs"]))
mg = [r for r in conf if r["ligand"] == "LIG_0004" and r["win"] == "1"]
near = [r for r in mg if float(r["dist_to_bond_atom(A)"]) <= 3.5
        and float(r["affinity_density(kcal/mol/HA)"]) <= -0.28]
print("  MGBG    in-window conformations clearing distance AND density: %d of %d "
      "(it is rejected on score alone)" % (len(near), len(mg)))
dens = [float(r["affinity_density(kcal/mol/HA)"]) for r in conf]
print("  density spans %.4f to %.4f over 40 rows; %d of 40 are refused by the -0.28 bar, "
      "so on this set the density gate decides nothing"
      % (min(dens), max(dens), sum(1 for x in dens if x > -0.28)))
for name, d in (("density 0.9", "04_dens"), ("distance 0.1 A", "04_dist"),
                ("window 1", "04_win")):
    t = passed(d)
    print("  tightened %-14s -> %d of %d ligands pass" % (name, sum(t.values()), len(t)))

print()
print("%d checks ran, %d failed" % (ran, len(fails)))
if fails:
    print("FAILED: " + "; ".join(fails))
sys.exit(1 if fails else 0)
CHECK
```

**Expect**

Invariants — a failure here means this page is wrong, not that something drifted:

- The reacting atom is `C` at (−22.695, −11.567, 10.587), and both chains are recorded. If
  RCSB re-versions 3DZ5 this fails, and that is the signal to re-read the entry.
- The covalent residue is gone from `scar.pdb` and from the receptor, and still present in
  `wt_clean.pdb`. The edit is the whole method; if it did not happen, nothing downstream
  means anything.
- All 15 compounds clear the preparation gate, and each is genuinely 3D.
- Both anchors resolve to warhead 52. MGBG reports **two** candidate bonding atoms and the
  reference **one**, and every one of them is a nitrogen rather than an arbitrary index.
- Affinity density equals score divided by heavy-atom count on every row, and recomputing
  the three gates from the three published columns reproduces the tool's own `meets_all`
  flag on all 40. Flip the direction of the score or distance comparison and this fails.
- The reference passes and the negative control does not. This is the benchmark's own
  acceptance bar and it is the reason to run any of this.
- Tightening `--ad-thr` to 0.9 and `--dist-thr` to 0.1 Å must refuse the reference. Both
  are magnitudes nothing in this set reaches, so a gate read with the opposite sign would
  admit everything instead, and these two checks are what would catch it.
- Tightening any gate never passes something the base run refused.

Observed values, dated — these move with the engine build and the receptor preparation, so
a mismatch is drift to investigate:

```text
29 checks ran, 0 failed

observed 2026-12-26 — these move with engine and preparation, treat a mismatch as drift:
  SAM486A best   -9.754  best_qualifying   -9.238  qualifying_confs 2,3,8
  MGBG    best    -6.97  best_qualifying     None  qualifying_confs -
  MGBG    in-window conformations clearing distance AND density: 5 of 10 (it is rejected on score alone)
  density spans -0.5738 to -0.4364 over 40 rows; 0 of 40 are refused by the -0.28 bar, so on this set the density gate decides nothing
  tightened density 0.9    -> 0 of 2 ligands pass
  tightened distance 0.1 A -> 0 of 2 ligands pass
  tightened window 1       -> 0 of 2 ligands pass
```

**The number of passing compounds is not a check.** Upstream's own documents disagree about
it — for the full 11-compound covalent set the repository variously records 11 passing, 8
passing with three named borderlines, and 10 passing on Vina 1.2.7. Measured here on Vina
1.2.7 with a Meeko-prepared receptor, the same set passed **11 of 11** in the `scarify`
default box and **1 of 11** in this target's published box, with the receptor file
byte-identical between the two. Every one of those counts is consistent with a filter whose
thresholds sit close to several compounds' scores, and none of them is a number to assert.
Anchor on the reference and the negative control, which hold across every configuration
tried here and every version upstream reports, and treat the count in between as a property
of your box, your preparation and your engine.

## Citing it

SCARdock 2.0 is the software release of a protocol with its own literature. Cite the
method paper that introduced the SCAR strategy (Ai and colleagues, *Journal of Chemical
Information and Modeling*, 2016, 56, 1563) and the 2023 server paper (Song and colleagues,
*ACS Omega*, 2023, 8, 10397). For 2.0 specifically, and for the Cys241 Menin case, cite
the 2026 preprint, doi:10.64898/2026.12.11.772815. Then cite the engines and toolkits the
run actually used — Vina, RDKit, Meeko, and ADFRsuite or whatever prepared your receptor —
because the scores depend on all of them.
