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
  against: SCARdock 2.0.1 at repo tag v2.0.1 / AutoDock Vina 1.2.7 prebuilt mac_aarch64 / RDKit 2026.9.3 / Meeko 0.9.0 / gemmi 0.7.5 / SciPy 1.17.1 / NumPy 2.4.6 / pandas 3.1.2 / Python 3.11 on macOS 27 arm64, no GPU / CPU vina engine only, the GPU paths were not run and the whole Engines section is read off the upstream rather than measured / the reacting atom is CA, the pyruvoyl ketone carbon, derived from the two deposited LINK records and confirmed by geometry - an earlier revision of this page anchored on C, the amide carbon bonded to Ser69, and every check passed because they all recomputed from the same wrong atom / every figure regenerated against CA / the AdoMetDC control set docked twice from one SCAR record, one receptor file and one prepared library with only the box size changed, both hashed in the page with the recipe that reproduces them, giving 10 of 11 passing at 20 A and 2 of 11 at 14x14x12 - the same direction as the C-anchored run but different counts / reference SAM486A best -9.744, best qualifying -9.194 at 1.434 A, and MGBG best -7.075, in the default box / 19 poses per ligand, not 20 - num_modes is a maximum / ADFRsuite and MGLTools were unavailable, so the receptor came from Meeko through the documented --receptor-pdbqt route and the preparation was never compared against the published recipe, which is why the page attributes the gap to box AND preparation and isolates only the box / the Cys241 SCAR edit on Menin 4GQ6 run separately, including the altLoc pre-filter and its atom-retention check / the Try it block audited by mutating the DATA it reads - 33 mutations against an earlier revision drove the rebuild, and the checks now derive the anchor from LINK records, identify the ligand atom from the molecular graph, recompute qualification from primitives, validate row shapes and numeric tokens before comparing, require exact ligand and model sets, and enforce their own count / the block still reports failures and exits 1 under python -O / ibrutinib pinned by InChIKey XYFPWWZEPKGCCK-GOSISDBHSA-N against PubChem CID 24821094, after an earlier draft labelled a C12H13N7O fragment with that name and a formula-only check could not tell an enantiomer apart / round 3 hardened the anchor derivation where a reader can reach it - the LINK records are counted before any is read, both endpoints must exist and are matched on full atom identity including altLoc, each record's stated length must agree with the coordinates, water and lone ions are classified as neither ligand nor residue, and modified residues (MSE, PTR, SEP) are on an explicit list rather than decided by record type; coordinates are required to be three finite components, since zip compares only the shared prefix and [0] agreed with [0,0,0] on everything it looked at / 12 further data mutations verify each of those, 10 failing and MSE/PTR correctly passing, with the count holding at 114 / the block states its own bound - it checks this page against the tool's current output and the anchor against the deposited structure, and does NOT validate the tool's intermediate files against corruption, which is a different and unbounded job
  executed: 6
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
−9.744 kcal/mol and sits **14.2 Å** from the target atom. The pose that earns the pass is
ranked second, at −9.194 kcal/mol and **1.43 Å** — bond-forming range. A screen that reads
only the top row of a Vina log would rank that compound on a pose it can never form.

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
curl -fsSL -o vina127 \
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
curl -fsS -o 4GQ6.pdb https://files.rcsb.org/download/4GQ6.pdb

# Keep one conformer per residue BEFORE scarify. See Sharp edges — scarify drops the
# altLoc flag but keeps every alternate, leaving duplicated atom names behind it.
# This keeps the blank and "A" labels. That is right for 4GQ6, where all 78 flagged records
# are 39 paired A/B alternates, so every atom survives under A. It is NOT a general recipe:
# a side chain modelled only under a non-A label would be dropped entirely. ANISOU is in the
# pattern because each of the 39 removed alternates carries one of its own, and filtering
# ATOM alone would leave those 39 describing atoms that are no longer there. Most but not
# all atoms have one here — 3764 of the 4282 retained.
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

### Choosing the reacting atom — read it off the structure

`--bond-atom` sets the coordinate every covalent distance is measured from. Get it wrong and
the whole screen still runs, still produces poses, and still reports distances; they are just
distances to an atom nothing reacts with. Nothing in the pipeline will tell you.

**Do not take the defaults on trust for a cofactor.** For a cysteine, `SG` is unambiguous. A
post-translationally formed group is not: it is bonded to the protein as well as to the
ligand, and only one of those bonds is the one you care about. Read the deposited `LINK`
records, which say exactly what is bonded to what:

```bash
curl -fsS -o 3DZ5.pdb https://files.rcsb.org/download/3DZ5.pdb
grep '^LINK' 3DZ5.pdb
```

```text
LINK         C   PYR A  68                 N   SER A  69     1555   1555  1.35  
LINK         CA  PYR A  68                 N1  M8M A 368     1555   1555  1.49  
```

Two bonds, and they settle it. `C` is the pyruvoyl group's **amide carbonyl**, bonded at
1.35 Å to the backbone nitrogen of Ser69 — a bond to the protein. `CA` is its **ketone
carbon**, bonded at 1.49 Å to `N1` of M8M, the inhibitor in the deposited complex. `CA` is
the electrophile; it is the atom a primary amine condenses with, and it is what
`--bond-atom` must name. The geometry says the same thing without the records: of the four
atoms in the residue, only `CA` lies within bonding range of the ligand.

    atom   to the ligand N1   to Ser69 N
    C            2.41 A          1.35 A      <- amide to the protein
    O            2.60 A          2.25 A
    CA           1.49 A          2.42 A      <- the bond to the ligand
    CB           2.74 A          2.85 A

Upstream's worked example passes `--bond-atom C`. Measured on the docked poses, that choice
reads the reference inhibitor's best qualifying pose as 2.839 Å from its target where `CA`
reads 1.434 Å — and 1.4 Å is where a bond forms. The `Try it` block below re-derives the
anchor from the `LINK` records and fails if the pipeline anchored on anything else, because
this is a mistake that produces clean-looking output.

**What this derivation needs, and where it runs out.** It works because the deposited entry
is a *complex*: there is a ligand on the other end of one of those bonds, so one `LINK`
reaches a heteroatom residue and the other a standard one, and the reacting atom is whichever
the ligand holds.

- **An apo structure has no ligand-side `LINK`**, so there is nothing to derive from. This
  page does not solve that case and does not offer a rule for it. Guessing from atom names,
  from the longest bond, or from which atom sits furthest from the backbone would all be
  untested heuristics, and an untested rule that looks general is worse here than an
  acknowledged gap. If you have an apo cofactor site, establish the reacting atom from the
  chemistry of the group — for a pyruvoyl residue that is the ketone carbon — and pass it
  explicitly.
- **A cysteine needs none of this.** `SG` is the only nucleophile in the side chain, the
  default already names it, and the `LINK` records are irrelevant. The same holds for the
  other single-nucleophile residues the defaults cover.

So the rule is narrow on purpose: derive it when a bound ligand tells you, use the default
when the residue has one obvious nucleophile, and in any other case work it out and say which
atom you chose and why.

## The worked example, end to end

The release ships one validated case: S-adenosylmethionine decarboxylase, whose
pyruvoyl cofactor at position 68 is the electrophile, with a 15-compound control set —
11 covalent inhibitors and 4 non-covalent entries, one of which, MGBG, is the designed
negative control. It is the fastest honest way to check an install.

```bash
curl -fsS -o 3DZ5.pdb https://files.rcsb.org/download/3DZ5.pdb
curl -fsS -o controls.sdf \
  https://raw.githubusercontent.com/SenLiu-Lab/SCARdock-v2/v2.0.1/examples/adometdc/adometdc_control_ligands.sdf

# 1. the SCAR structure. PYR is a cofactor, so it is deleted rather than truncated, and CA
#    is its ketone carbon — see "Choosing the reacting atom" for why it is not C.
scardock scarify --wt-pdb 3DZ5.pdb --scar-site 68 --resname PYR --chain A --chain B \
  --action delete --bond-atom CA --center -21.794 -10.394 10.740 --size 14 14 12 \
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

Observed 2026-12-26, running this block on an 8-thread Apple Silicon laptop: around six and
a half minutes end to end, nearly all of it the 11-compound dock, with `dbprep` at 13 s.
Those are wall times from one run on one machine, not a benchmark. The stage summaries are
the reproducible part: `dbprep` reported 15 prepared, 0 skipped, 0 validation failures and 3
compounds with no resolvable warhead — those three are non-covalent controls, and the
warning naming them is correct behaviour, not a fault. All 11 compounds docked. To confirm
the export mapped every atom back onto the vendor records:

    awk -F'\t' 'NR==1 {for (i=1;i<=NF;i++) h[$i]=i; next} {print $h["unmapped_atoms"]}' \
      05_final/identification.tsv | sort -u

**Two compounds passed.** That is not the published result, which is 8 to 10 of 11. Two
things differ from the setup that produced those figures — this box and this receptor
preparation — and only the box was isolated here. Widening it to the `scarify` default, with
the receptor file byte-identical, takes the same set to 10 of 11; the preparation was never
compared against ADFRsuite at all, because it was not available. See *The box decides what
this screen measures* under *Sharp edges* before reading anything into a pass count from
this configuration.

### Reading the verdict

`conf` writes `ligand_verdicts.tsv` (one row per compound), `conformations.tsv.gz` (one
row per pose) and `results.jsonl`. The per-pose table is where the decision is legible:

These are the reference inhibitor's rows from the `Try it` run below, which uses the default
box rather than this target's published one — four of its nineteen poses, measured
2026-12-26:

```text
ligand    pass  kept  HA  pose  score(kcal/mol)  affinity_density(kcal/mol/HA)  dist_to_bond_atom(A)  win  meets_all
LIG_0005  1     1     17  1     -9.744           -0.5732                        14.188                1    0
LIG_0005  1     1     17  2     -9.194           -0.5408                        1.434                 1    1
LIG_0005  1     1     17  8     -8.836           -0.5198                        2.089                 1    1
LIG_0005  1     1     17  10    -8.75            -0.5147                        1.597                 1    1
```

Pose 1 is the best-scoring pose and it fails, on distance. Poses 2, 8 and 10 qualify, and the
compound's `best_qualifying_score` is −9.194 while its `best_score` is −9.744. Report the
qualifying score. The other one describes a pose the chemistry forbids.

**Nineteen poses, not twenty.** `--num-modes 20` is a ceiling, not a promise: Vina returns
what survives its own clustering and energy range. Anything that hard-codes 20 will be wrong
on some run, so check rank coverage against the number of models the pose file actually
holds.

Note the scale of those distances. With the reacting atom correctly identified, the
qualifying poses sit **1.4 to 2.1 Å** from it — bond-forming range. That is what a SCAR
screen is looking for, and it is the signal that the anchor is the right atom.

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
decides nothing**. Measured over all 38 reported poses of the two anchors, density spans
−0.5732 to −0.4535, and **none** of them is refused by the −0.28 bar. The screen is carried
by score and distance. Confirm the same on your own target rather than assuming three gates
means three filters — a gate that never fires is not a check.

The negative control shows the division cleanly. MGBG's best pose scores −7.075, above the
−7.3 bar, so it fails. It is not failing on geometry: **8 of its 10** in-window poses clear
both the distance and the density gates, and one sits 0.892 Å from the target atom. MGBG is
rejected on affinity alone, which is the right reason — upstream's own note on the control
set is that it binds that pocket reversibly despite carrying two symmetric amine groups.

**0.892 Å is shorter than any bond**, which is worth understanding rather than dismissing.
The SCAR edit deleted the residue, so nothing occupies that space and nothing clashes. The
distance gate is a *reachability* test — can the warhead get to where the bond would form —
not a check that the pose is physically sound. Read it that way.

Those figures are the `Try it` run's own, and that run asserts all but the 0.892 Å minimum.
To see the rows it comes from, in the run directory:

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
14 × 14 × 12 Å box the same Meeko receptor put the reference at **−8.963** against upstream's
−9.4, and passed **2 of 11** where upstream passes 8 to 10. Part of that is the box (see *Sharp
edges*) and part is the preparation, and this page did not separate them — ADFRsuite was not
available here to run the comparison. If your result has to be comparable with a published
SCARdock number, prepare the receptor the way the protocol does. Those two figures come from
the dated table under *The box decides what this screen measures*, which is the only place
they are measured; take them from there rather than from memory of an earlier revision.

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
from rdkit.Chem.inchi import MolToInchiKey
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

# Ibrutinib, PubChem CID 24821094. The InChIKey is checked, not just the formula: flipping
# one stereocentre keeps C25H24N6O2 and gives a different molecule, so a formula check
# cannot establish identity.
IBR = "C=CC(=O)N1CCC[C@H](C1)N2C3=NC=NC(=C3C(=N2)C4=CC=C(C=C4)OC5=CC=CC=C5)N"
mol = Chem.MolFromSmiles(IBR)
formula, key = CalcMolFormula(mol), MolToInchiKey(mol)
print("ibrutinib          :", formula, key)
if (formula, key) != ("C25H24N6O2", "XYFPWWZEPKGCCK-GOSISDBHSA-N"):
    raise SystemExit("the structure labelled ibrutinib is not PubChem CID 24821094")
idx = w.match_bond_atom_indices(IBR, 1)
a = mol.GetAtomWithIdx(idx[0] - 1)
heavy_nb = [n.GetSymbol() for n in a.GetNeighbors() if n.GetSymbol() != "H"]
print("ibrutinib warheads :", w.find_warheads_in_smiles(IBR), "->",
      w.warhead(1)["name"], w.warhead(1)["residues"])
print("its reacting atom  : SMILES position %d, element %s, heavy neighbours %s, in a ring %s"
      % (idx[0], a.GetSymbol(), heavy_nb, a.IsInRing()))
if (a.GetSymbol(), heavy_nb, a.IsInRing()) != ("C", ["C"], False):
    raise SystemExit("warhead 1 no longer returns the terminal acrylamide carbon")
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
ibrutinib          : C25H24N6O2 XYFPWWZEPKGCCK-GOSISDBHSA-N
ibrutinib warheads : [1] -> acrylamide ('CYS',)
its reacting atom  : SMILES position 1, element C, heavy neighbours ['C'], in a ring False
```

**54 entries, 59 residue memberships.** The sum exceeds the entry count because five entries
react with two residues apiece, listed above; cysteine chemistry is 25 of the 54. The
repository's own comparison page says "52 warhead SMARTS" — that is the number of entries
carrying an explicit reacting-atom map, and the two without one (53 and 54) fall back to the
position recorded in the pattern itself.

A compound whose warhead is not in the table gets no bonding atom and quietly degrades to
the all-heavy-atoms distance fallback. Supply `--bonding-map` for those, or accept that
their distance gate is not the gate you think it is.

### Three index spaces, and the trap between them

The reacting atom gets numbered three different ways, and the numbers do not agree. For
MGBG they are `4, 13`, `9, 17` and `9, 13` — all naming the same two nitrogens.

| where | numbering | MGBG |
|---|---|---|
| `warheads.match_bond_atom_indices()` | position in the SMILES as written, hydrogens included | `4, 13` |
| `REMARK SMILES IDX` in a pose file | pairs of *SMILES position, PDBQT serial* | `4 9`, `13 17` |
| `bonding_atoms.tsv` from `dbprep` | position among the **heavy atoms** of the PDBQT, in file order | `9, 13` |

**Using one where another is expected selects the wrong atom silently.** Taking `4, 13` as
heavy-atom positions picks a carbon. Serials are not heavy-atom positions either, because
hydrogens consume serials — MGBG's 13 heavy atoms span serials 1 to 17. The route between
them is: SMILES position → serial, through `REMARK SMILES IDX`; serial → heavy-atom
position, by counting non-hydrogen atoms in file order.

The two code paths also disagree about *which* atom, not just how to number it: warhead 52
carries a pattern position of 3 and an operational key-atom map of 1, and
`match_bond_atom_indices` reads the first where `dbprep` reads the second. Treat
`bonding_atoms.tsv` as authoritative — it is what `conf` actually measures from.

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

      # Both sizes are passed EXPLICITLY. Omitting the override on one run makes it inherit
      # whatever box scar.json already holds — reuse the walkthrough's 01_scar and the
      # "wide" run silently repeats the tight one. And the dock must stop the function:
      # under `set -e` a bare call does abort, but the same function invoked as
      # `dockrun 20A && ...` does not, and would go on to filter a dock that never ran.
      dockrun() {   # dockrun <outdir> <sx> <sy> <sz>
        out="$1"; shift
        rm -rf "$out" "${out}_conf"
        scardock dock --scar 01_scar --receptor-pdbqt receptor.pdbqt --prepared prepared_db \
          --target-residue PYR --exclude 3H0V_M2T,3H0W_N8M,1I7C_MGBG,nsc354961 \
          --engine vina --vina-bin "$VINA_BIN" --exhaustiveness 30 --num-modes 20 \
          --energy-range 3 --seed 42 --threads 8 --box-size-override "$1" "$2" "$3" \
          --out "$out" >"$out.log" || return
        scardock conf --pose-dir "$out" --scar 01_scar --prepared prepared_db \
          --score-thr -7.3 --ad-thr 0.28 --dist-thr 3.5 --top-window 10 \
          --out "${out}_conf" >"${out}_conf.log" || return
      }
      dockrun 20A 20 20 20
      dockrun 14A 14 14 12

  Measured 2026-12-26 against the `CA` anchor, with the receptor and library hashed so the
  comparison is provably one-variable:

      receptor.pdbqt sha256[:16]  : 7b0a4cefe40d8eb3    # sha256sum receptor.pdbqt
      prepared library sha256[:16]: fb3b76b2d2044adf    # cat prepared_db/pdbqt/*.pdbqt |
                                        (15 files)      #   sha256sum   -- filename order

      box            docked     passed    best-score range       reference
      20 x 20 x 20   11 unique  10 of 11  -9.744 .. -8.061       passes, best -9.744
      14 x 14 x 12   11 unique   2 of 11  -8.963 .. -6.314       passes, best -8.963

  What the table establishes, and no more: at the two sizes the same 11 compounds give 10 and
  2 passes, and the best-score ranges shift from −9.744 .. −8.061 to −8.963 .. −6.314. Both
  ends of the range are worse in the tight box and the passing count falls by a factor of
  five. It does **not** establish that every individual compound scored worse, which was not
  compared pairwise; nor that the score gate alone caused the lost passes, since the per-gate
  attribution was not run on the full set; nor anything about why the reference survives both.
  Before tuning a threshold, check that the box is not what you are measuring.

  **Both counts moved when the anchor was corrected, and the finding did not.** An earlier
  revision of this page anchored on `C` and measured 11 of 11 against 1 of 11 for the same two
  boxes. Correcting the anchor to `CA` moves the box centre, so the docking changes and the
  counts with it — but the tight box still passes a small fraction of what the wide one does,
  which is the finding. (The ratio itself is not stable between the two runs: 11 to 1 under
  `C`, 10 to 2 under `CA`. Read the direction and the size of the drop, not the ratio.) If
  you have seen the earlier pair of numbers, that is why they differ: the claim is unchanged
  and the figures under it were re-measured, not the other way round. The receptor and library
  hashes are identical between the two runs, since neither depends on which atom is named.

  **What this does not establish.** The engine was never varied, so "more than the engine" is
  not a claim this page can make. Upstream reports 8 to 10 of 11 for the tight box with an
  ADFRsuite-prepared receptor, against 2 of 11 here with a Meeko one, so the preparation
  moves it too — by how much is unmeasured, because ADFRsuite was unavailable.
- **A symmetric guanidine has two reactive nitrogens, and the table names one.** MGBG carries
  two guanidine groups, each with two terminal nitrogens — four candidate atoms. `dbprep`
  declares one per group, and `conf` measures the minimum over what it declared. Which one it
  picked changes the answer. Measured 2026-12-26 on the `Try it` run's own MGBG poses at the
  `CA` anchor, swapping each declared nitrogen (heavy-atom positions 9 and 13) for its partner
  on the same carbon (8 and 12) moves the per-pose minimum by up to **2.05 Å** — rank 9 reads
  3.242 Å as declared and 5.290 Å the other way, and rank 1 reads 2.311 Å against 1.165 Å. To
  reproduce it, in the run directory:

      python - <<'PY'
      import json, math, re
      ref = tuple(json.load(open("01_scar/scar.json"))["ref_atom"]["coords"])
      models, sc, at = [], None, []
      for l in open("03_dock/posix_out/LIG_0004_out.pdbqt"):
          if l.startswith("REMARK VINA RESULT"): sc = float(l.split(":")[1].split()[0])
          elif l.startswith(("ATOM", "HETATM")):
              nm = l[12:16].strip()
              if re.sub(r"[0-9]", "", nm)[:1] == "H": continue
              at.append((float(l[30:38]), float(l[38:46]), float(l[46:54])))
          elif l.startswith("ENDMDL"):
              if at: models.append((sc, at)); sc, at = None, []
      for r, (s, a) in enumerate(sorted(models)[:10], 1):
          d = min(math.dist(a[i - 1], ref) for i in (9, 13))
          p = min(math.dist(a[i - 1], ref) for i in (8, 12))
          print("rank %2d  declared %6.3f   partner %6.3f   gap %5.3f" % (r, d, p, abs(d - p)))
      PY

  Both are chemically reactive sites that interconvert in solution,
  so neither choice is wrong — but the gate sees only the one that was named. If a borderline
  compound turns on a tenth of an angstrom, check which nitrogen the table picked.
  The `Try it` block checks that the declared atoms are terminal guanidine nitrogens and one
  per group; it deliberately does not assert *which* of an equivalent pair, because nothing
  chemically distinguishes them.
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
  RCSB 3DZ5 models the cofactor with atoms `C`, `O`, `CA`, `CB`. Its reacting atom is **`CA`,
  the ketone carbon, at (−21.794, −10.394, 10.740)** — that is what the ligand bonds to.
  **`C` is not it**: `C` is the amide carbonyl, bonded at 1.35 Å to the backbone nitrogen of
  Ser69, which is a bond to the protein. The two sit 1.49 Å apart, so naming the wrong one
  measures every warhead distance from a point roughly a bond-length off, and nothing in the
  pipeline objects. Re-preparations from 2023 use different names and coordinates again.
  `scarify` refuses to guess, which is why it asks — see *Choosing the reacting atom* for how
  to settle it from the deposited `LINK` records rather than by eye.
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
reference inhibitor and the designed negative control — and then checks the result the hard
way: **every number it compares is recomputed from the input or from the pose coordinates**,
and every threshold it probes is taken from the poses themselves.

Two design choices are worth stating, because the first version of this block had neither.

- **The reacting atom is derived, not asserted.** The block reads the deposited `LINK`
  records, works out which PYR 68 atom is bonded to a ligand rather than to the protein, and
  requires the pipeline to have anchored on that one. An earlier draft of this page anchored
  on the amide carbon and every check passed, because they all recomputed consistently from
  the same wrong atom. A recomputation that shares the predicate under test proves nothing.
- **The reacting ligand atom is identified from the molecular graph**, then mapped into PDBQT
  order through the pose file's own `REMARK SMILES IDX`, and its element is confirmed in
  every model. Checking the geometry alone cannot tell you which atom reacts: it accepts any
  nitrogen in a plausible position, and it fails when a pose moves even though the chemistry
  did not change.

**What a green run means, and what it does not.** This block exists to fail when *this page*
has drifted from what the tool does. That is a narrower job than validating the tool, and the
difference is worth knowing before you read too much into the number at the end.

It does check: that the figures quoted here still match the tool's current output; that the
anchor the pipeline used is the atom the deposited structure says the ligand bonds to; that
the thresholds this page states are the ones `conf` recorded and applied; that the reacting
ligand atom is the one the input molecular graph identifies; and that each gate still acts in
the direction claimed. Those are the ways a documentation page goes wrong, and the one real
error this page has had — anchoring on the amide carbon — was of exactly that kind.

It does **not** check that SCARdock's intermediate files are internally consistent, and it is
not a corruption detector. A reader does not hand it a pose file with a `MODEL` and no
`ENDMDL`, or a swapped index map, or an atom whose PDBQT type contradicts its name. If the
tool emits those, the tool is broken, and that is a finding about SCARdock rather than
something this page can usefully police — so the block does not try, and a green run is not
evidence against it. Where a malformed value would be *quoted* rather than merely
miscomputed, it is rejected before any comparison, because a wrong number in printed output
is a different cost from a wrong number in a temporary file.

Worth being blunt about the limit the anchor bug exposed: **no amount of output validation
would have caught it.** All 126 checks of the previous revision passed while sharing the same
wrong premise. Catching it took reading the deposited `LINK` records — that is, going back to
a source outside the tool's own output. That is the one structural defence here, and it is
why the derivation is in the block at all.

**Data.** Two public datasets, no account, both confirmed reachable 2026-12-26:

    https://files.rcsb.org/download/3DZ5.pdb
    https://raw.githubusercontent.com/SenLiu-Lab/SCARdock-v2/v2.0.1/examples/adometdc/adometdc_control_ligands.sdf

3DZ5 is S-adenosylmethionine decarboxylase from the RCSB Protein Data Bank, which places its
coordinate files in the public domain. The 15-compound control set is the SCARdock
repository's own example data, pinned at tag `v2.0.1`, under that project's MIT licence.
Taking the structure live from RCSB is deliberate: the anchor, the residue composition and
the bonding records are all read out of the downloaded file, so a re-versioned entry fails
loudly instead of silently shifting the target point.

**Run.** Needs the environment from *Install*, with `scardock` on `PATH` and `VINA_BIN`
pointing at the Vina executable. About 20 seconds of compute after the two downloads.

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

# CA, not C. The deposited LINK records say which atom the ligand is bonded to; the checker
# re-derives it rather than taking this flag on trust. See "Choosing the reacting atom".
scardock scarify --wt-pdb 3DZ5.pdb --scar-site 68 --resname PYR \
  --chain A --chain B --action delete --bond-atom CA --out-dir 01_scar >scarify.log
python -m meeko.cli.mk_prepare_receptor --read_pdb 01_scar/scar.pdb -o receptor -p >receptor.log
scardock dbprep --sdf controls.sdf --out prepared_db --force-field mmff >dbprep.log 2>dbprep.err

# Dock only the two anchors: the reference inhibitor and the designed negative control.
OTHERS=LIG_0001,LIG_0002,LIG_0003,LIG_0006,LIG_0007,LIG_0008,LIG_0009,LIG_0010,LIG_0013,LIG_0014
scardock dock --scar 01_scar --receptor-pdbqt receptor.pdbqt --prepared prepared_db \
  --target-residue PYR --exclude "$OTHERS" --engine vina --vina-bin "$VINA_BIN" \
  --exhaustiveness 30 --num-modes 20 --energy-range 3 --seed 42 --threads 8 \
  --out 03_dock >dock.log

# Filter runs. Arguments are written out through a function rather than held in a string:
# an unquoted "$flags" is split into words by sh and bash but NOT by zsh, where the whole
# string arrives as one argument and the run dies on a missing --pose-dir.
filt() {   # filt <outdir> <window> <score> <density> <distance>
  scardock conf --pose-dir 03_dock --scar 01_scar --prepared prepared_db \
    --top-window "$2" --score-thr "$3" --ad-thr "$4" --dist-thr "$5" --out "$1" >"$1.log"
}
filt 04_base   10 -7.300 0.28 3.5     # this target's published rule set
filt 04_densx  10 -7.300 0.90 3.5     # a density magnitude nothing here reaches
filt 04_distx  10 -7.300 0.28 0.1     # a separation no pose achieves
filt 04_win1    1 -7.300 0.28 3.5     # best-scoring pose only
# The four runs that probe a gate at a value it can actually split are generated by the
# checker below, from the baseline poses' own scores, densities and distances, so they keep
# their discriminating power when those numbers drift.

python - <<'CHECK'
import gzip, json, math, re, subprocess, sys
from pathlib import Path

MGBG, REF = "LIG_0004", "LIG_0005"
ANCHORS = (MGBG, REF)
SITE = {"resname": "PYR", "chain": "A", "resseq": "68"}
WIDTH = {"validation": 9, "vendor": 3, "bonding": 5, "verdicts": 11, "confs": 10}
STD_AA = set("ALA ARG ASN ASP CYS GLN GLU GLY HIS ILE LEU LYS MET PHE PRO SER THR TRP "
             "TYR VAL MSE SEC PYL".split())
EXPECTED_CHECKS = 114          # part of the contract; enforced at the end

fails, ran = [], 0
def ok(cond, what):
    global ran
    ran += 1
    print(("  ok   " if cond else "  FAIL ") + what)
    if not cond:
        fails.append(what)

def num(x):
    """float(x) for a well-formed finite decimal, else None. Rejects nan/inf by syntax,
    so a 'NaN' in a file can never reach a comparison and read as agreement."""
    if not isinstance(x, str) or not re.fullmatch(r"[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?", x.strip()):
        return None
    v = float(x)
    return v if math.isfinite(v) else None

def xyz3(seq):
    """Exactly three finite components, or None. zip() compares only the shared prefix, so
    [0] against [0, 0, 0] agrees on everything it looks at — this refuses the short list
    before any comparison happens."""
    if not isinstance(seq, (list, tuple)) or len(seq) != 3:
        return None
    vals = [num(str(v)) for v in seq]
    return None if any(v is None for v in vals) else tuple(vals)

def ints(s):
    """Parse a ';'-separated id list. Any malformed token poisons the whole list."""
    if not isinstance(s, str) or not s.strip():
        return None
    out = []
    for t in s.split(";"):
        if not re.fullmatch(r"\d+", t.strip()):
            return None
        out.append(int(t))
    return out

def table(path, width, sep="\t"):
    p = Path(path)
    if not p.exists():
        return None, "%s does not exist" % path
    try:
        raw = gzip.open(p, "rt").read() if p.name.endswith(".gz") else p.read_text()
    except OSError as e:
        return None, "%s could not be read (%s)" % (path, e)
    lines = [l for l in raw.splitlines() if l.strip() and not l.startswith("#")]
    if len(lines) < 2:
        return None, "%s has no data rows" % path
    bad = [i for i, l in enumerate(lines) if len(l.split(sep)) != width]
    if bad:
        return None, "%s: %d row(s) not %d fields wide" % (path, len(bad), width)
    hdr = lines[0].split(sep)
    return [dict(zip(hdr, l.split(sep))) for l in lines[1:]], None

def pdb_atoms(path):
    out = []
    p = Path(path)
    if not p.exists():
        return out
    for l in p.read_text().splitlines():
        if not l.startswith(("ATOM", "HETATM")):
            continue
        nm = l[12:16].strip()
        x, y, z = num(l[30:38].strip()), num(l[38:46].strip()), num(l[46:54].strip())
        if x is None or y is None or z is None:
            continue
        out.append({"rec": l[:6].strip(), "serial": l[6:11].strip(), "name": nm,
                    "altloc": l[16], "resname": l[17:20].strip(), "chain": l[21],
                    "resseq": l[22:27].strip(), "xyz": (x, y, z),
                    "el": re.sub(r"[0-9]", "", nm)[:1]})
    return out

print("1. the reacting atom is DERIVED from the deposited bonding records, not chosen")
# PYR 68 is a pyruvoyl cofactor with two bonds: an amide to Ser69 and the covalent bond to
# the deposited ligand. Anchoring on the amide carbon would measure every warhead distance
# from an atom that reacts with the protein. The LINK records say which is which.
raw = Path("3DZ5.pdb").read_text().splitlines()
# Everything the deposited file says about this residue's bonds, resolved by FULL atom
# identity -- name, altLoc, residue, chain, sequence number. Dropping altLoc would let a
# record naming conformer A be satisfied by conformer B's coordinate, which is a different
# point in space.
atoms_by_id = {}
for a in pdb_atoms("3DZ5.pdb"):
    atoms_by_id[(a["name"], a["altloc"], a["resname"], a["chain"], a["resseq"])] = a
het_res = {(l[21], l[22:27].strip(), l[17:20].strip()) for l in raw if l.startswith("HETATM")}
# Water and lone ions are linked all over the PDB and are not what a warhead reacts with.
# A modified residue (MSE, PTR, SEP ...) is deposited as HETATM but is part of the chain, so
# the record type cannot decide this: an explicit list does. Anything outside both lists is
# treated as a ligand.
SOLVENT = {"HOH", "DOD", "WAT", "H2O"}
IONS = {"ZN", "MG", "CA", "MN", "FE", "FE2", "CU", "CU1", "NA", "K", "CL", "BR", "IOD",
        "CD", "NI", "CO", "HG", "SO4", "PO4"}
MODIFIED_AA = {"MSE", "PTR", "SEP", "TPO", "CSO", "CME", "KCX", "LLP", "PCA", "CAS", "OCS"}

links = []
for l in raw:
    if not l.startswith("LINK"):
        continue
    a = (l[12:16].strip(), l[16], l[17:20].strip(), l[21], l[22:27].strip())
    b = (l[42:46].strip(), l[46], l[47:50].strip(), l[51], l[52:57].strip())
    d = num(l[73:78].strip()) if len(l) >= 78 else None
    for this, other in ((a, b), (b, a)):
        if (this[2], this[3], this[4]) == (SITE["resname"], SITE["chain"], SITE["resseq"]):
            links.append({"atom": this, "other": other, "dist": d})

def classify(res):
    if res in SOLVENT:
        return "solvent"
    if res in IONS:
        return "ion"
    if res in STD_AA or res in MODIFIED_AA:
        return "residue"
    return "ligand"

ok(len(links) == 2,
   "the deposited file records exactly two bonds to PYR A 68, counted before any of them is "
   "read — a second record naming the same atom must not overwrite the first (got %d)"
   % len(links))
ok(all(k in atoms_by_id for lk in links for k in (lk["atom"], lk["other"])),
   "both endpoints of both records exist in the coordinate section, altLoc included")
bad_d = [lk for lk in links
         if lk["atom"] in atoms_by_id and lk["other"] in atoms_by_id
         and (lk["dist"] is None
              or abs(lk["dist"] - math.dist(atoms_by_id[lk["atom"]]["xyz"],
                                            atoms_by_id[lk["other"]]["xyz"])) > 0.05)]
ok(not bad_d,
   "and each record's stated length matches the distance between those coordinates — a "
   "record claiming 9.99 A for a 1.49 A pair fails here (%d disagree)" % len(bad_d))

to_ligand = sorted({lk["atom"][0] for lk in links if classify(lk["other"][2]) == "ligand"})
to_residue = sorted({lk["atom"][0] for lk in links if classify(lk["other"][2]) == "residue"})
other_kinds = sorted({classify(lk["other"][2]) for lk in links} - {"ligand", "residue"})
ok(len(to_ligand) == 1 and len(to_residue) == 1 and not other_kinds,
   "exactly one reaches a ligand and one a residue, with no water or lone ion counted as "
   "either (ligand-side %s, residue-side %s, other %s)" % (to_ligand, to_residue, other_kinds))
anchor = to_ligand[0] if len(to_ligand) == 1 else None
ok(anchor == "CA",
   "the ligand-side atom is CA, the pyruvoyl ketone carbon — %s is the amide to %s"
   % (to_residue[0] if to_residue else "?",
      " ".join(next((lk["other"][2:5] for lk in links
                     if lk["atom"][0] in to_residue), ("?", "?", "?")))))

site_atoms = {a["name"]: a["xyz"] for a in pdb_atoms("3DZ5.pdb")
              if (a["resname"], a["chain"], a["resseq"])
              == (SITE["resname"], SITE["chain"], SITE["resseq"])}
ok(sorted(site_atoms) == ["C", "CA", "CB", "O"],
   "the residue is modelled as exactly C, CA, CB, O (got %s)" % sorted(site_atoms))
lig_xyz = None
if anchor:
    lk = next(lk for lk in links if lk["atom"][0] == anchor)
    lig_xyz = atoms_by_id[lk["other"]]["xyz"] if lk["other"] in atoms_by_id else None
ok(lig_xyz is not None and anchor in site_atoms
   and math.dist(site_atoms[anchor], lig_xyz) < 1.8
   and all(math.dist(site_atoms[n], lig_xyz) > 1.8 for n in site_atoms if n != anchor),
   "and the geometry agrees — only %s lies within bonding range of the ligand atom" % anchor)

scar = json.loads(Path("01_scar/scar.json").read_text()) if Path("01_scar/scar.json").exists() else {}
ref_name = scar.get("ref_atom", {}).get("name")
ref_xyz = xyz3(scar.get("ref_atom", {}).get("coords"))
ok(ref_name == anchor and ref_xyz is not None and anchor in site_atoms
   and max(abs(a - b) for a, b in zip(ref_xyz, site_atoms[anchor])) < 5e-4,
   "scar.json anchors on that atom, at three finite coordinates matching the deposited ones "
   "(%s at %s)" % (ref_name, ref_xyz))
box_c = xyz3(scar.get("box", {}).get("center"))
ok(ref_xyz is not None and box_c is not None
   and max(abs(a - b) for a, b in zip(box_c, ref_xyz)) < 5e-4,
   "the docking box is centred on it, also as three finite coordinates (%s)" % (box_c,))
ok([num(str(s)) for s in scar.get("box", {}).get("size", [])] == [20.0, 20.0, 20.0],
   "the box is the 20 A default, not a degenerate one (got %s)" % (scar.get("box", {}).get("size"),))

print("2. the SCAR edit removed that residue and left every other atom untouched")
def keyed(path, heavy_only=False):
    d = {}
    for a in pdb_atoms(path):
        if heavy_only and a["el"] == "H":
            continue
        d[(a["chain"], a["resseq"], a["name"])] = (a["resname"], a["xyz"])
    return d

wt, sp = keyed("01_scar/wt_clean.pdb"), keyed("01_scar/scar.pdb")
ok(len(sp) > 0, "scar.pdb is not empty (%d atoms)" % len(sp))
removed = set(wt) - set(sp)
ok(removed == {(SITE["chain"], SITE["resseq"], n) for n in ("C", "CA", "CB", "O")},
   "exactly the four atoms of PYR A 68 were removed (got %s)" % sorted(removed))
ok(not (set(sp) - set(wt)), "and nothing was added (%d new atoms)" % len(set(sp) - set(wt)))
moved = [k for k in set(sp) & set(wt) if sp[k] != wt[k]]
ok(not moved,
   "every surviving atom keeps its residue name and coordinates — a substituted structure "
   "with the same chains and numbering would fail here (%d moved)" % len(moved))

rc = keyed("receptor.pdbqt")
rc_heavy = {k: v for k, v in keyed("receptor.pdbqt", heavy_only=True).items()}
sp_heavy = {k: v for k, v in keyed("01_scar/scar.pdb", heavy_only=True).items()}
ok(bool(rc_heavy) and set(rc_heavy) == set(sp_heavy),
   "receptor.pdbqt carries exactly the heavy atoms of scar.pdb, named and numbered the same "
   "(%d vs %d)" % (len(rc_heavy), len(sp_heavy)))
shifted = [k for k in set(rc_heavy) & set(sp_heavy) if rc_heavy[k][1] != sp_heavy[k][1]]
ok(all(k[2] in ("O", "OXT") for k in shifted) and len(shifted) <= 4,
   "and their coordinates are unchanged except at a chain terminus, where preparation "
   "rebuilds O/OXT (%d moved: %s)" % (len(shifted), sorted(shifted)))
ok(len(rc) > len(rc_heavy),
   "with hydrogens added on top (%d total vs %d heavy)" % (len(rc), len(rc_heavy)))
ok(not [a for a in pdb_atoms("receptor.pdbqt") if a["resname"] == SITE["resname"]],
   "and no PYR residue anywhere in it")

print("3. every compound in the input SDF was prepared, once, with real atoms")
sdf = Path("controls.sdf").read_text().splitlines() if Path("controls.sdf").exists() else []
recs, cur = [], []
for line in sdf:
    if line.strip() == "$$$$":
        recs.append(cur); cur = []
    else:
        cur.append(line)
def well_formed(rec):
    """A real MDL record: a counts line, and that many atom lines after it."""
    for i, l in enumerate(rec):
        m = re.fullmatch(r"\s*(\d+)\s+(\d+).*V2000\s*", l)
        if m:
            n = int(m.group(1))
            body = rec[i + 1:i + 1 + n]
            return n > 0 and len(body) == n and all(
                re.fullmatch(r"\s*[-\d.]+\s+[-\d.]+\s+[-\d.]+\s+\S+.*", b) for b in body)
    return False

def data_field(rec, tag):
    for i, l in enumerate(rec):
        if re.fullmatch(r">\s*<%s>\s*" % re.escape(tag), l.strip()):
            return rec[i + 1].strip() if i + 1 < len(rec) else None
    return None

named = [r for r in recs if well_formed(r)]
ok(len(recs) == 15 and len(named) == 15,
   "the input holds 15 records, each with a counts line and that many atom lines — bare "
   "separators do not count (%d records, %d well-formed)" % (len(recs), len(named)))
sdf_ids = [data_field(r, "AdoMetDC_control_ID") for r in named]
ok(len(set(sdf_ids)) == 15 and None not in sdf_ids,
   "and 15 distinct control IDs in the records themselves — the title lines are OpenBabel "
   "placeholders and are NOT unique, so they cannot serve as the inventory (%d distinct)"
   % len(set(sdf_ids)))

val, verr = table("prepared_db/validation.tsv", WIDTH["validation"])
ok(verr is None, "validation.tsv parses with every row the full width" + ("; " + verr if verr else ""))
val = val or []
names = [r["name"] for r in val]
ok(len(val) == len(named) and len(set(names)) == len(names),
   "it has one distinct row per input record (%d rows, %d distinct)" % (len(val), len(set(names))))
stems = {p.stem for p in Path("prepared_db/pdbqt").glob("*.pdbqt")}
ok(stems == set(names) and bool(stems),
   "and the prepared PDBQT set is exactly those names (%d files)" % len(stems))
empty = [p.name for p in Path("prepared_db/pdbqt").glob("*.pdbqt")
         if not [l for l in p.read_text().splitlines() if l.startswith(("ATOM", "HETATM"))]]
ok(not empty, "every prepared file actually contains atoms (%s)" % (empty[:3] or "none empty"))
badnum = [r["name"] for r in val
          if num(r["spread_A"]) is None or num(r["min_bond_A"]) is None
          or num(r["max_bond_A"]) is None or not re.fullmatch(r"\d+", r["z_nonzero"])
          or not re.fullmatch(r"\d+", r["n_atoms"]) or not re.fullmatch(r"\d+", r["n_bonds_checked"])]
ok(not badnum, "every numeric column is a well-formed number (%s)" % (badnum[:3] or "all clean"))
ok(all(r["status"] in ("PASS", "FAIL") for r in val) and all(r["status"] == "PASS" for r in val),
   "every status is a real verdict and every one is PASS")
# The documented gate: 3D, spread > 1 A, heavy-heavy bonds within 0.25-2.0 A.
outside = [r["name"] for r in val
           if r["name"] not in badnum
           and not (num(r["spread_A"]) > 1.0 and int(r["z_nonzero"]) > 0
                   and 0.25 <= num(r["min_bond_A"]) <= 2.0
                   and 0.25 <= num(r["max_bond_A"]) <= 2.0
                   and num(r["min_bond_A"]) <= num(r["max_bond_A"])
                   and int(r["n_atoms"]) > 0 and int(r["n_bonds_checked"]) > 0)]
ok(not outside,
   "and every PASS row is inside the documented 0.25-2.0 A bounds with min <= max — a 0.01 "
   "or 99 A length, or a 1.9/0.3 pair, marked PASS would fail here (%s)"
   % (outside[:3] or "all inside"))

print("4. the reacting ligand atom is identified from the molecular graph, then mapped")
ven, e1 = table("prepared_db/vendor_ids.tsv", WIDTH["vendor"])
bnd, e2 = table("prepared_db/bonding_atoms.tsv", WIDTH["bonding"])
ok(e1 is None and e2 is None,
   "vendor_ids.tsv and bonding_atoms.tsv parse at full width" + ("; " + (e1 or e2) if (e1 or e2) else ""))
ven, bnd = ven or [], bnd or []
vmap, bmap, conflict = {}, {}, []
for r in ven:
    if r["name"] in vmap and vmap[r["name"]] != r["vendor_id"]:
        conflict.append(r["name"])
    vmap[r["name"]] = r["vendor_id"]
for r in bnd:
    if r["name"] in bmap and bmap[r["name"]] != r:
        conflict.append(r["name"])
    bmap[r["name"]] = r
ok(not conflict and len(ven) == len({r["name"] for r in ven})
   and len(bnd) == len({r["name"] for r in bnd}),
   "neither table carries a duplicate or conflicting record")
ok(set(vmap.values()) == set(sdf_ids) and len(vmap) == len(sdf_ids),
   "the prepared library's vendor IDs are exactly the control IDs in the input SDF, so the "
   "set that was prepared is the set that was supplied (%d vs %d)" % (len(vmap), len(sdf_ids)))
ok(vmap.get(MGBG) == "1I7C_MGBG", "LIG_0004 is MGBG, the designed negative control")
ok(vmap.get(REF) == "1I7M_SAM486A", "LIG_0005 is SAM486A, the reference inhibitor")
ok(all(bmap.get(l, {}).get("warhead") == "52" for l in ANCHORS),
   "both anchors match warhead 52, the guanidine pattern")

def pose_file(path):
    """{smiles, idx: {smiles_pos: serial}, models: [(score, [atom...])]} in file order."""
    txt = Path(path).read_text() if Path(path).exists() else ""
    m = re.search(r"REMARK SMILES ([^\n]+)", txt)
    smiles = m.group(1).strip() if m else None
    idx = {}
    for l in txt.splitlines():
        if l.startswith("REMARK SMILES IDX"):
            t = l.split()[3:]
            for sp, ser in zip(t[0::2], t[1::2]):
                if re.fullmatch(r"\d+", sp) and re.fullmatch(r"\d+", ser):
                    idx[int(sp)] = int(ser)      # SMILES position -> PDBQT serial
    models, score, atoms = [], None, []
    for l in txt.splitlines():
        if l.startswith("REMARK VINA RESULT"):
            score = num(l.split(":", 1)[1].split()[0]) if ":" in l else None
        elif l.startswith(("ATOM", "HETATM")):
            nm = l[12:16].strip()
            el = re.sub(r"[0-9]", "", nm)[:1]
            if el == "H":
                continue
            x, y, z = num(l[30:38].strip()), num(l[38:46].strip()), num(l[46:54].strip())
            atoms.append({"serial": int(l[6:11]) if re.fullmatch(r"\s*\d+", l[6:11]) else None,
                          "name": nm, "el": el,
                          "xyz": None if None in (x, y, z) else (x, y, z)})
        elif l.startswith("ENDMDL"):
            models.append((score, atoms))
            score, atoms = None, []
    return {"smiles": smiles, "idx": idx, "models": models}

def guanidine_terminal_N(smiles):
    """{SMILES position: its carbon} for every terminal N on a carbon bearing three N.
    Read from the input graph, so relabelling an atom in a pose cannot create or hide one."""
    from rdkit import Chem
    mol = Chem.MolFromSmiles(smiles) if smiles else None
    if mol is None:
        return None
    out = {}
    for a in mol.GetAtoms():
        if a.GetSymbol() != "N":
            continue
        hv = [n for n in a.GetNeighbors() if n.GetSymbol() != "H"]
        if len(hv) != 1 or hv[0].GetSymbol() != "C":
            continue
        if sum(1 for n in hv[0].GetNeighbors() if n.GetSymbol() == "N") == 3:
            out[a.GetIdx() + 1] = hv[0].GetIdx() + 1
    return out

poses, declared, allowed_pos = {}, {}, {}
for lig in ANCHORS:
    poses[lig] = pose_file("03_dock/posix_out/%s_out.pdbqt" % lig)
    declared[lig] = ints(bmap.get(lig, {}).get("bond_atom_ids", ""))

for lig, who in ((MGBG, "MGBG"), (REF, "SAM486A")):
    pf, ids = poses[lig], declared[lig]
    first = pf["models"][0][1] if pf["models"] else []
    nheavy = len(first)
    ok(ids is not None and len(set(ids)) == len(ids) and nheavy
       and all(1 <= i <= nheavy for i in ids),
       "%s bonding ids parse as distinct integers inside 1..%d — a 0, a repeat, or a "
       "'9;junk;13' all fail (got %r)" % (who, nheavy, bmap.get(lig, {}).get("bond_atom_ids")))
    gN = guanidine_terminal_N(pf["smiles"])
    ser2pos = {a["serial"]: i + 1 for i, a in enumerate(first)}
    mapped = {}
    for sp, carbon in (gN or {}).items():
        mapped[ser2pos.get(pf["idx"].get(sp))] = carbon
    mapped.pop(None, None)
    allowed_pos[lig] = mapped
    ok(bool(mapped) and ids is not None and set(ids) <= set(mapped),
       "%s names only atoms the input graph identifies as a terminal guanidine nitrogen — "
       "graph positions %s, declared %s" % (who, sorted(mapped), ids))
    groups = {}
    for pos, carbon in mapped.items():
        groups.setdefault(carbon, set()).add(pos)
    ok(ids is not None and all(len(set(ids) & g) <= 1 for g in groups.values())
       and len(ids or []) == len(groups),
       "%s names exactly one nitrogen per guanidine group (%d groups: %s)"
       % (who, len(groups), {c: sorted(g) for c, g in groups.items()}))
    # identity is checked in EVERY model, not only the first
    wrong = []
    for r, (_s, atoms) in enumerate(pf["models"], 1):
        for i in (ids or []):
            if i - 1 >= len(atoms) or atoms[i - 1]["el"] != "N":
                wrong.append("model %d position %d is %s"
                             % (r, i, atoms[i - 1]["el"] if i - 1 < len(atoms) else "absent"))
    ok(not wrong,
       "%s keeps a nitrogen at those positions in all %d models — relabelling one in a single "
       "pose fails here (%s)" % (who, len(pf["models"]), wrong[0] if wrong else "all N"))

print("5. every filter run is validated, then recomputed from primitives")
def run_checks(outdir, window, sthr, athr, dthr):
    """Always emits six checks. Returns {lig: sorted qualifying ranks} or {} when unreadable."""
    confs, ce = table("%s/conformations.tsv.gz" % outdir, WIDTH["confs"])
    verds, ve = table("%s/ligand_verdicts.tsv" % outdir, WIDTH["verdicts"])
    broken = ce or ve
    ok(not broken, "%s: both reports parse at full width%s" % (outdir, "; " + broken if broken else ""))
    head = Path("%s/ligand_verdicts.tsv" % outdir)
    line = head.read_text().splitlines()[0] if head.exists() else ""
    m = re.search(r"top-(\d+) conformation has score <= (\S+) AND density <= (\S+) AND "
                  r"dist_bond_atom <= (\S+) A \(covalent atom \(([^)]*)\)\)", line)
    stated = None
    if m and ref_xyz:
        stated = (int(m.group(1)), num(m.group(2)), num(m.group(3)), num(m.group(4)),
                  xyz3([t.strip() for t in m.group(5).split(",")]))
    ok(stated is not None and stated[0] == window
       and None not in stated[1:4] and stated[4] is not None
       and abs(stated[1] - sthr) < 1e-9 and abs(stated[2] + athr) < 1e-9
       and abs(stated[3] - dthr) < 1e-9
       and max(abs(a - b) for a, b in zip(stated[4], ref_xyz)) < 5e-4,
       "%s: the rule the tool recorded is the rule this page states, anchored on the derived "
       "atom (tool said %s)" % (outdir, stated))
    if broken:
        for _ in range(5):
            ok(False, "%s: not checked, the reports could not be read" % outdir)
        return {}
    shape, agree, rounding = [], [], []
    qual = {}
    ok({r["ligand"] for r in verds} == set(ANCHORS) and len(verds) == len(ANCHORS),
       "%s: exactly the two anchors have verdicts, no more and no fewer (%s)"
       % (outdir, sorted({r["ligand"] for r in verds})))
    seen_ligs = {r["ligand"] for r in confs}
    ok(seen_ligs == set(ANCHORS) and {r["pass"] for r in verds} <= {"0", "1"},
       "%s: the per-pose table names exactly those two ligands and every verdict is 0 or 1, "
       "not a word (%s, %s)" % (outdir, sorted(seen_ligs), sorted({r["pass"] for r in verds})))
    for lig in ANCHORS:
        rows = [r for r in confs if r["ligand"] == lig]
        nmodels = len(poses[lig]["models"])
        ranks = sorted(int(r["pose"]) for r in rows if re.fullmatch(r"\d+", r["pose"]))
        if len(rows) != nmodels or ranks != list(range(1, nmodels + 1)):
            shape.append("%s reports %d rows for %d models" % (lig, len(rows), nmodels))
            qual[lig] = None
            continue
        by_rank = {int(r["pose"]): r for r in rows}
        ha = {r["HA"] for r in rows}
        if len(ha) != 1 or not re.fullmatch(r"\d+", next(iter(ha))) or int(next(iter(ha))) <= 0:
            shape.append("%s HA column is %s" % (lig, ha))
            qual[lig] = None
            continue
        ha = int(next(iter(ha)))
        if ha != len(poses[lig]["models"][0][1]):
            shape.append("%s HA %d but %d heavy atoms in the pose" % (lig, ha, len(poses[lig]["models"][0][1])))
            qual[lig] = None
            continue
        ordered = sorted(poses[lig]["models"], key=lambda mm: (mm[0] is None, mm[0]))
        mine = []
        for rank in range(1, nmodels + 1):
            r = by_rank[rank]
            s_tab, d_tab, x_tab = (num(r["score(kcal/mol)"]),
                                   num(r["affinity_density(kcal/mol/HA)"]),
                                   num(r["dist_to_bond_atom(A)"]))
            if None in (s_tab, d_tab, x_tab) or x_tab < 0:
                shape.append("%s pose %d carries a malformed or negative value" % (lig, rank))
                continue
            if r["win"] not in ("0", "1") or r["meets_all"] not in ("0", "1"):
                shape.append("%s pose %d has a non-boolean flag" % (lig, rank))
                continue
            s_pose, atoms = ordered[rank - 1]
            if s_pose is None or abs(s_pose - s_tab) > 1e-6:
                shape.append("%s pose %d score %s is not the pose file's %s" % (lig, rank, s_tab, s_pose))
                continue
            sel = [atoms[i - 1]["xyz"] for i in (declared[lig] or []) if i - 1 < len(atoms)]
            if not sel or any(c is None for c in sel) or ref_xyz is None:
                shape.append("%s pose %d has no usable coordinate for a bonding atom" % (lig, rank))
                continue
            # Qualification is derived from the validated score, the heavy-atom count and the
            # coordinate distance. The table's own columns are compared separately, so a
            # discrepancy under the display tolerance cannot decide a verdict.
            x_true = min(math.dist(c, ref_xyz) for c in sel)
            d_true = s_pose / ha
            mine.append((rank, s_pose <= sthr and d_true <= -athr and x_true <= dthr,
                         rank <= window))
            if abs(x_tab - round(x_true, 3)) > 5e-4 or abs(d_tab - round(d_true, 4)) > 5e-5:
                rounding.append("%s pose %d reports %.3f A / %s, computed %.3f / %.4f"
                                % (lig, rank, x_tab, d_tab, x_true, d_true))
            if (r["meets_all"] == "1") != (s_pose <= sthr and d_true <= -athr and x_true <= dthr):
                agree.append("%s pose %d meets_all=%s, primitives say otherwise" % (lig, rank, r["meets_all"]))
            if (r["win"] == "1") != (rank <= window):
                agree.append("%s pose %d win=%s at window %d" % (lig, rank, r["win"], window))
        q = sorted(rk for rk, meets, inwin in mine if meets and inwin)
        qual[lig] = q
        v = [r for r in verds if r["ligand"] == lig][0]
        got_q = ints(v["qualifying_confs"].replace(",", ";")) if v["qualifying_confs"] not in ("-", "") else []
        if got_q is None or sorted(got_q) != q:
            agree.append("%s qualifying_confs %r is not %s" % (lig, v["qualifying_confs"], q))
        if (v["pass"] == "1") != bool(q):
            agree.append("%s verdict %s does not follow from %d qualifying poses" % (lig, v["pass"], len(q)))
        best = min(s for s, _ in ordered if s is not None)
        if num(v["best_score"]) is None or abs(num(v["best_score"]) - best) > 1e-6:
            agree.append("%s best_score %r is not %s" % (lig, v["best_score"], best))
        if q:
            bq = min(ordered[rk - 1][0] for rk in q)
            if num(v["best_qualifying_score"]) is None or abs(num(v["best_qualifying_score"]) - bq) > 1e-6:
                agree.append("%s best_qualifying_score %r is not %s" % (lig, v["best_qualifying_score"], bq))
        elif v["best_qualifying_score"] != "None":
            agree.append("%s has no qualifying pose but reports %r" % (lig, v["best_qualifying_score"]))
        if v["vendor"] != vmap.get(lig) or v["bond_atom"] != bmap.get(lig, {}).get("bond_atom_ids") \
                or v["n_poses"] != str(nmodels):
            agree.append("%s verdict row misreports vendor, bond atom or pose count" % lig)
    ok(not shape, "%s: one row per model, uniquely ranked, every value well-formed and "
                  "agreeing with the pose file%s" % (outdir, "; " + shape[0] if shape else ""))
    ok(not rounding, "%s: the displayed distance and density round from the computed ones%s"
       % (outdir, "; " + rounding[0] if rounding else ""))
    ok(not agree, "%s: every flag, verdict, reported score and label follows from the "
                  "primitives%s" % (outdir, "; " + agree[0] if agree else ""))
    return qual

RUNS = [("04_base", 10, -7.300, 0.28, 3.5),
        ("04_densx", 10, -7.300, 0.90, 3.5),
        ("04_distx", 10, -7.300, 0.28, 0.1), ("04_win1", 1, -7.300, 0.28, 3.5)]
observed = {}
for args in RUNS:
    observed[args[0]] = run_checks(*args)

print("6. every gate is probed at a value taken from the poses themselves")
base = observed["04_base"]
base_ref = base.get(REF)
ordered_ref = sorted(poses[REF]["models"], key=lambda mm: (mm[0] is None, mm[0]))

def ref_primitives(rank):
    s_, atoms = ordered_ref[rank - 1]
    x_ = min([math.dist(atoms[i - 1]["xyz"], ref_xyz)
              for i in (declared[REF] or []) if atoms[i - 1]["xyz"] and ref_xyz]
             or [float("inf")])
    return s_, s_ / len(atoms), x_

ok(bool(base_ref) and len(base_ref) >= 2,
   "the baseline leaves at least two qualifying poses to separate (%s)" % (base_ref,))
prim = {r: ref_primitives(r) for r in (base_ref or [])}

def skipped_run(tag, why):
    """Emit run_checks' six results as failures, so a run we could not generate costs the
    same number of checks as one we could."""
    for _ in range(7):
        ok(False, "%s: not generated — %s" % (tag, why))
    return {}

def conf_at(tag, window, sthr, athr, dthr):
    subprocess.run(["scardock", "conf", "--pose-dir", "03_dock", "--scar", "01_scar",
                    "--prepared", "prepared_db", "--top-window", str(window),
                    "--score-thr", "%.3f" % sthr, "--ad-thr", "%.4f" % athr,
                    "--dist-thr", "%.3f" % dthr, "--out", tag],
                   stdout=subprocess.DEVNULL, check=True)
    return run_checks(tag, window, round(sthr, 3), round(athr, 4), round(dthr, 3))

# Score: the worst-scoring baseline qualifier. Its own score must survive equality and
# vanish one thousandth below, which is what separates <= from <.
pivot_rank = max(base_ref, key=lambda r: prim[r][0]) if base_ref else None
pivot = prim[pivot_rank][0] if pivot_rank else None
eq_set = (conf_at("04_seq", 10, pivot, 0.28, 3.5).get(REF) if pivot
          else skipped_run("04_seq", "no baseline qualifier to take a score from").get(REF))
past_set = (conf_at("04_spast", 10, pivot - 0.001, 0.28, 3.5).get(REF) if pivot
            else skipped_run("04_spast", "no baseline qualifier to take a score from").get(REF))
ok(eq_set is not None and pivot_rank in eq_set,
   "a score bar EQUAL to pose %s's own %.3f still admits it, so the test is <= not < (%s)"
   % (pivot_rank, pivot or 0, eq_set))
ok(past_set is not None and pivot_rank not in past_set,
   "and one thousandth below it drops that pose, so the bar is read at full precision (%s)"
   % (past_set,))

# Density: a magnitude between the best and second-best qualifier, so one survives and the
# rest are refused. Derived, because a hard-coded 0.54 stops splitting when scores drift.
dens_sorted = sorted((abs(prim[r][1]), r) for r in (base_ref or []))
dens_set = None
if len(dens_sorted) < 2:
    skipped_run("04_dens", "fewer than two baseline qualifiers")
else:
    lo, hi = dens_sorted[-2][0], dens_sorted[-1][0]
    athr = (math.floor(lo * 10000) + 1) / 10000
    dens_set = (conf_at("04_dens", 10, -7.300, athr, 3.5).get(REF) if athr <= hi
                else skipped_run("04_dens", "no separable pair of densities").get(REF))
ok(dens_set is not None and base_ref is not None
   and set(dens_set) < set(base_ref) and len(dens_set) >= 1,
   "a density bar of %s, between two baseline qualifiers' own densities, keeps a strict "
   "non-empty subset — the gate acted and did not refuse everything (%s of %s)"
   % (locals().get("athr"), dens_set, base_ref))

# Distance: the same construction on the measured distances.
dist_sorted = sorted((prim[r][2], r) for r in (base_ref or []))
dist_set = None
if len(dist_sorted) < 2:
    skipped_run("04_dist", "fewer than two baseline qualifiers")
else:
    keep, drop = dist_sorted[0][0], dist_sorted[1][0]
    dthr = math.ceil(keep * 1000) / 1000
    dist_set = (conf_at("04_dist", 10, -7.300, 0.28, dthr).get(REF) if dthr < drop
                else skipped_run("04_dist", "no separable pair of distances").get(REF))
ok(dist_set is not None and base_ref is not None
   and set(dist_set) < set(base_ref) and len(dist_set) >= 1,
   "a distance bar of %s A, between two baseline qualifiers' own distances, keeps a strict "
   "non-empty subset (%s of %s)" % (locals().get("dthr"), dist_set, base_ref))

print("7. and each extreme bar refuses on its own account, not by proxy")
ok(REF in base and base_ref, "the reference passes the published rule set (%s)" % (base_ref,))
ok(base_ref and min(base_ref) > 1,
   "its best-scoring pose is NOT among the qualifiers — the claim this page rests on")
s1, atoms1 = ordered_ref[0]
x1 = min([math.dist(atoms1[i - 1]["xyz"], ref_xyz)
          for i in (declared[REF] or []) if atoms1[i - 1]["xyz"] and ref_xyz]
         or [float("inf")])
ok(s1 <= -7.3 and s1 / len(atoms1) <= -0.28 and x1 > 3.5,
   "and it fails on distance alone — %.3f A, while its score %.3f and density %.4f both "
   "clear their bars" % (x1, s1, s1 / len(atoms1)))
for tag, label, keep_gate in (("04_densx", "a density magnitude of 0.9", "score and distance"),
                              ("04_distx", "a 0.1 A separation", "score and density")):
    ok(observed[tag].get(REF) == [],
       "%s refuses every pose; read with the opposite sign it would admit them all (%s)"
       % (label, observed[tag].get(REF)))
# and the refusal is attributable to the gate under test, not to one of the others
ok(base_ref and all(prim[r][0] <= -7.3 and prim[r][2] <= 3.5 for r in base_ref),
   "every baseline qualifier still clears score and distance at the published bars, so the "
   "0.9 density refusal is the density gate's doing")
ok(base_ref and all(prim[r][0] <= -7.3 and prim[r][1] <= -0.28 for r in base_ref),
   "and still clears score and density, so the 0.1 A refusal is the distance gate's doing")
ok(observed["04_win1"].get(REF) == sorted(set(base_ref or []) & {1}),
   "window 1 admits exactly the baseline qualifiers of rank 1, which here is none (%s)"
   % (observed["04_win1"].get(REF),))

print("8. the negative control is rejected, and rejected for the reason claimed")
ok(MGBG in base and base.get(MGBG) == [],
   "MGBG fails the published rule set — the control the protocol expects to fail (%s)"
   % (base.get(MGBG),))
ordered_mg = sorted(poses[MGBG]["models"], key=lambda mm: (mm[0] is None, mm[0]))
mg_window = min(10, len(ordered_mg))        # the real denominator, not a fixed 10
near, scored = 0, 0
for rank in range(1, mg_window + 1):
    s, atoms = ordered_mg[rank - 1]
    ha = len(atoms)
    x = min([math.dist(atoms[i - 1]["xyz"], ref_xyz)
             for i in (declared[MGBG] or []) if atoms[i - 1]["xyz"] and ref_xyz]
            or [float("inf")])
    if x <= 3.5 and s / ha <= -0.28:
        near += 1
    if s <= -7.3:
        scored += 1
ok(near > 0,
   "at least one of its top-%d poses clears distance AND density, so 'rejected on score "
   "alone' is a measured statement (%d of %d)" % (mg_window, near, mg_window))
ok(scored == 0, "and none of them clears the score bar (%d of %d did)" % (scored, mg_window))

print("9. the contract")
ok(ran == EXPECTED_CHECKS - 1,
   "this block ran the %d checks it is specified to run (ran %d)" % (EXPECTED_CHECKS, ran + 1))

print()
print("observed 2026-12-26 — these move with engine and preparation, treat a mismatch as drift:")
# Everything below is a report, not a check. It is wrapped so that a missing file prints a
# note instead of a traceback, which would otherwise swallow the summary and the exit code.
try:
    vb = table("04_base/ligand_verdicts.tsv", WIDTH["verdicts"])[0] or []
    for lig, who in ((REF, "SAM486A"), (MGBG, "MGBG   ")):
        for r in [r for r in vb if r["ligand"] == lig]:
            print("  %s best %8s  best_qualifying %8s  qualifying_confs %s"
                  % (who, r["best_score"], r["best_qualifying_score"], r["qualifying_confs"]))
    print("  anchor derived from the LINK records: %s at %s" % (ref_name, ref_xyz))
    print("  poses per ligand: %d — num_modes 20 is a maximum, not a promise"
          % len(poses[REF]["models"]))
    print("  reference qualifying ranks: baseline %s | density %s %s | distance %s A %s | "
          "window 1 %s" % (base_ref, locals().get("athr"), dens_set, locals().get("dthr"),
                           dist_set, observed["04_win1"].get(REF)))
    print("  score equality pivot %s on pose %s: admits %s, one thousandth below admits %s"
          % (pivot, pivot_rank, eq_set, past_set))
    allc = table("04_base/conformations.tsv.gz", WIDTH["confs"])[0] or []
    dens = [d for d in (num(r["affinity_density(kcal/mol/HA)"]) for r in allc) if d is not None]
    if dens:
        print("  density spans %.4f to %.4f over %d rows; %d are refused by the -0.28 bar"
              % (min(dens), max(dens), len(dens), sum(1 for x in dens if x > -0.28)))
    print("  MGBG in-window poses clearing distance AND density: %d of %d" % (near, mg_window))
except Exception as e:                                    # reporting must never mask a verdict
    print("  (observed values unavailable: %s: %s)" % (type(e).__name__, e))

print()
print("%d checks ran, %d failed" % (ran, len(fails)))
if fails:
    print("FAILED: " + "; ".join(fails))
sys.exit(1 if fails else 0)
CHECK
```

**Expect**

`114 checks ran, 0 failed`, and exit status 0. The count is itself the last check: a block
that crashes or skips a comparison does not get to report a smaller clean run.

**Invariants — a failure means this page is wrong.**

- *The anchor is derived from the deposited record.* The `LINK` records touching PYR A 68 are
  **counted before any is read**, so a second record naming the same atom cannot quietly
  replace the first. Both endpoints of both records must exist in the coordinate section,
  matched on full atom identity **including altLoc** — a record naming conformer A is not
  satisfied by conformer B's coordinate. Each record's stated length must agree with the
  distance between those coordinates, so a 9.99 Å claim on a 1.49 Å pair fails. Exactly one
  partner must classify as a ligand and one as a residue, with **water and lone ions counted
  as neither** — real entries link both, and a metalloenzyme will present exactly that. The
  ligand-side atom must be `CA`, the geometry must agree with only `CA` inside bonding range,
  and `scar.json` must anchor there with the box centred on it, all as three finite
  coordinates.
- *Modified residues are classified explicitly, not by record type.* `MSE`, `PTR`, `SEP` and
  their kind are deposited as `HETATM` but belong to the chain, so the record type cannot
  decide it. They are on a named list and count as residues; anything outside the solvent,
  ion and residue lists counts as a ligand. Swapping Ser69 for `MSE` or `PTR` leaves the
  derivation intact, which is the behaviour being pinned.
- *The edit is a difference.* `scar.pdb` differs from `wt_clean.pdb` by exactly the four
  atoms and one residue of PYR A 68; every surviving atom keeps its residue name and
  coordinates; `receptor.pdbqt` carries exactly `scar.pdb`'s heavy atoms, named and numbered
  the same, with coordinates unchanged except where preparation rebuilds a chain-terminal
  O/OXT. Substituting a structure with matching chains, numbering and counts fails here.
- *Every input compound is accounted for.* 15 records each with a counts line and that many
  atom lines; 15 distinct control IDs read from the records' own data fields, not from the
  title lines, which are OpenBabel placeholders and not unique; the prepared library's vendor
  IDs are exactly that set; every prepared file contains atoms; every numeric column parses;
  and every `PASS` row is inside the documented 0.25–2.0 Å bond bounds.
- *The reacting ligand atom comes from the graph.* The declared ids parse as distinct
  integers in range, name only atoms the input graph identifies as a terminal nitrogen on a
  carbon bearing three nitrogens, give one per guanidine group, and still carry a nitrogen at
  those positions in **all** models.
- *Nothing is trusted that can be recomputed.* One row per model with unique ranks; score,
  density and distance well-formed, finite and agreeing with the pose file; qualification
  derived from the validated score, heavy-atom count and coordinate distance rather than from
  the table; the displayed distance and density checked separately as rounding; and the rule
  line `conf` recorded compared against the thresholds this page states, anchored on the
  derived atom.
- *Each gate is shown to act.* The score bar is probed at a baseline qualifier's own score,
  which must survive equality and vanish one thousandth below — that is `<=` against `<`,
  and it keeps working when the scores drift. The density and distance bars are set between
  two qualifiers' own values, so each must leave a strict, non-empty subset. The 0.9 and
  0.1 Å bars must refuse everything, and the baseline qualifiers are separately shown to
  clear the *other* two gates, so each refusal is attributable to the gate under test.
- *The control fails for the stated reason.* MGBG does not pass; at least one of its
  in-window poses clears distance and density; and none clears the score bar.

**Fixture properties, not literals.** The qualifying ranks are derived from the poses and
compared as sets, never written down. What is pinned is behavioural: the reference passes,
its best-scoring pose is *not* among the qualifiers, and that pose fails on distance alone
while its score and density both clear their bars. Window 1 is checked as the intersection of
the baseline qualifiers with rank 1. Nothing asserts 20 poses — `--num-modes` is a maximum,
so rank coverage is checked against the number of models the file actually holds.

**Observed values, dated — these move with the engine build and the receptor preparation, so
a mismatch is drift to investigate:**

```text
observed 2026-12-26 — these move with engine and preparation, treat a mismatch as drift:
  SAM486A best   -9.744  best_qualifying   -9.194  qualifying_confs 2,8,10
  MGBG    best   -7.075  best_qualifying     None  qualifying_confs -
  anchor derived from the LINK records: CA at (-21.794, -10.394, 10.74)
  poses per ligand: 19 — num_modes 20 is a maximum, not a promise
  reference qualifying ranks: baseline [2, 8, 10] | density 0.5198 [2] | distance 1.435 A [2] | window 1 []
  score equality pivot -8.75 on pose 10: admits [2, 8, 10], one thousandth below admits [2, 8]
  density spans -0.5732 to -0.4535 over 38 rows; 0 are refused by the -0.28 bar
  MGBG in-window poses clearing distance AND density: 8 of 10

114 checks ran, 0 failed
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
