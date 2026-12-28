---
name: milk
description: Build a hierarchical tree over a large single-cell population with MILK, the Julia command-line tool that recursively groups objects by a percentile distance threshold instead of embedding them in two dimensions. Covers the headerless-CSV input contract, ward and medoid linkage, the gzipped edge and vertex tables, and the AnnData round trip.
category: analysis
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [single-cell, hierarchical-clustering, milk, julia, tree]
covers: [single cell, scRNA-seq, hierarchical clustering, tree, dendrogram, cell state, atlas, embedding, principal components, latent embedding, subsampling, representative selection, medoid, ward linkage, anndata, millions of cells]
papers: [doi:10.64898/2026.08.31.747971]
datasets: []
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-28
  against: MILK 1.1.0 pre-compiled Linux x86-64 build / repository main 19a5a8b / Python 3.13.18 / anndata 0.14.0 / pandas 3.0.5 / NumPy 2.5.3
  executed: 4
  unverified: 0
  uncounted_reason: Four blocks continue the worked example begun in the input block and do not run standalone — the run call, the two read-back blocks and the failure-mode block each need the CSV and the output directory an earlier block created.
---

# MILK — hierarchical trees over atlas-scale populations

MILK groups objects (cells, usually) into a tree by recursively merging whatever sits
below a distance threshold set from the lower tail of the pairwise distance
distribution. It is an alternative to flattening a population into two dimensions
and clustering there — the output keeps both the global branching order and small
local subpopulations, and every internal node carries a real member of the
population as its representative.

It is a **command-line tool written in Julia**, not an importable Python package.
Whatever you pair it with, you pair it **on disk**: a CSV goes in, two gzipped tables
come out, and you read them back. Nothing imports it.

**What you need before anything below runs:**

- **An x86-64 Linux machine.** The pre-compiled build is the only one published, and
  its release note marks it x86-64 only. There is no macOS or arm64 build. On any
  other machine, install Julia 1.11 and use the module route at the end of the
  install section.
- **About 600 MB of disk** for the extracted build — it bundles its own Julia runtime.
- No account, no API key, no licence to accept, and no GPU. MILK is MIT-licensed
  (Copyright 2025 Yachielab).

**Never `pip install milk`.** That name on the Python package index belongs to an
unrelated machine-learning library, and so does `milkviz`. MILK is not on PyPI at all.
Install it from the release asset or from the repository URL, never from a bare
package name.

## Install the binary

The asset to download is `milk-v1.1.0-Linux-x86_64.tar.gz`, under the tag `v.1.1.0` —
note the literal dot after the `v`, in that tag and in `v.0.1.0` but not in `v0.1.1`.

The project's own README says `tar -xzf milk-linux-x86_64.tar.gz`. **That filename is
the v0.1.0 asset**, two releases behind; it still downloads, and it gives you a build
without `ward` linkage, without gzipped-CSV input, and with a different vertex schema.
Use the versioned name.

```bash
set -euo pipefail
curl -fsSL -o milk-v1.1.0-Linux-x86_64.tar.gz \
  https://github.com/yachielab/milk/releases/download/v.1.1.0/milk-v1.1.0-Linux-x86_64.tar.gz

# 180752074 bytes, sha256 as observed 2026-12-28. The release page publishes no digest,
# so treat a mismatch as "re-check the release", not automatically as tampering.
sha256sum milk-v1.1.0-Linux-x86_64.tar.gz
tar -xzf milk-v1.1.0-Linux-x86_64.tar.gz          # extracts a single milk/ directory
export PATH="$PWD/milk/bin:$PATH"

# NOT `milk -h | head -3`. A reader closing the pipe early kills MILK with an EPIPE
# write error and a 20-frame Julia stack trace, and under `set -o pipefail` that fails
# the whole script. Capture first, slice after.
HELP=$(milk -h 2>&1)
printf '%s\n' "$HELP" | head -3
```

`milk/bin/` holds two executables — `milk` and the `julia` it was built against. Put
`milk/bin` on `PATH` rather than copying `milk` out of it; it resolves its runtime
relative to its own location.

**Without a Linux x86-64 host**, install Julia 1.11 (the project reports developing
against 1.11.3) and add the package from the repository URL, pinning the commit so a
later push does not change what you verified:

    julia -e 'using Pkg; Pkg.add(url="https://github.com/yachielab/milk.git", rev="19a5a8b")'

The `milk` file in the repository root is a 762-byte Julia wrapper script, not a
binary, so this route needs the Julia toolchain present. It was not exercised for this
page; the binary route was.

## The input contract — one headerless CSV

One CSV. Column 1 is the object ID and is read as a string; every remaining column is
numeric and is read as **Float32**. There is **no header row**, and this is the single
most common way to break a first run: a header makes MILK try to parse your column
names as numbers and it exits non-zero with `cannot parse "pc1" as Float32`.

Feed it a low-dimensional embedding, not raw counts — principal components, a latent
space, an NMF factorisation. The project recommends this for speed and because
pairwise distances over sparse raw counts mostly measure dropout.

```python
import csv, random

rng = random.Random(0)
centres = [[0] * 10, [6] * 10, [0, 0, 0, 0, 0, 6, 6, 6, 6, 6]]
with open("cells.csv", "w", newline="") as fh:
    w = csv.writer(fh)
    for g, c in enumerate(centres):
        for i in range(100):
            w.writerow([f"cell-{g}-{i:03d}"]
                       + [round(c[d] + rng.gauss(0, 1), 6) for d in range(10)])

print(open("cells.csv").readline().strip()[:60])
print("rows:", sum(1 for _ in open("cells.csv")))
```

A gzipped CSV works too, from 1.1.0 onward — pass `cells.csv.gz` and MILK decompresses
it. The usage documentation still says uncompressed only; that line is stale.

Rows with any missing value are dropped rather than imputed, so a column of mostly
`NA` silently costs you most of the population. Check for them before you run.

## Run it

```bash
milk -i cells.csv -t 1.0 -m euclidean --linkage ward -T 4 -r 21 -o milk.out
```

The flags that change the answer, as against the ones that change the runtime:

- **`-t, --percentile`** (default `1.0`) is the threshold, expressed as a lower-tail
  percentile of the pairwise distance distribution. It is the main resolution dial.
  The project recommends `0.1` or `0.01` on large single-cell datasets, where the
  default merges too eagerly; on a few hundred objects `1.0` is reasonable.
- **`--linkage`** (default `ward`) chooses how groups merge — `medoid`, `ward`, or
  `ward_balanced`. **`ward` is new in 1.1.0 and is the default**, which matters because
  the published usage page does not list this flag at all: a page written against 0.1.x
  describes `medoid` behaviour under a build that now does something else. `medoid`
  reproduces pre-1.1.0 results.
- **`-m, --metric`** (default `euclidean`) is one of `cosine`, `euclidean`,
  `manhattan`, `hamming`, `jaccard`, `correlation`. Both ward linkages **require**
  `euclidean` and refuse anything else (see the failure section).
- **`-r, --seed`** (default `21`) — pin it. Two runs at the same seed produce
  byte-identical tables; the seed is not cosmetic.
- `-T, --threads` and `-p, --partition-size` (default `10000` objects per partition)
  trade memory against time without changing the grouping rule.
- `-M, --merge-threshold` defaults to **10000** in this build. The usage page says
  `100000`; the binary's own `-h` is the one to trust.

Two flags stop the run early. `--skip-reconstruction` does the grouping and writes no
tree at all — no `output/` directory is produced, so do not use it and then look for
the tables. `--convert-input-only` writes MILK's binary form of the input to a
`cells.input/` directory beside the CSV (`.bin`, `.ids`, `.sizes`, `.source`) and
exits; the `.bin` is exactly `rows x columns x 4` bytes, which is a quick way to
confirm it read the shape you meant.

## What comes back

Both tables land in **`<output-dir>/output/`**, gzipped. The documentation names
`edges.csv.gz` and `vertices.csv.gz` without mentioning the `output/` subdirectory —
the per-iteration `*.groups.jsonl.gz` intermediates are what sit directly in
`milk.out/`, and they are not the tree.

```python
import csv, gzip, collections

V = {v["node_id"]: v for v in csv.DictReader(gzip.open("milk.out/output/vertices.csv.gz", "rt"))}
E = list(csv.DictReader(gzip.open("milk.out/output/edges.csv.gz", "rt")))

children = collections.defaultdict(list)
for e in E:
    children[e["source"]].append(e["target"])          # source is the PARENT

root = next(n for n in V if n not in {e["target"] for e in E})
leaves = [n for n in V if not n.startswith("I")]

print("vertices        :", len(V), "| edges:", len(E))
print("leaves          :", len(leaves))
print("root            :", root, "spans", V[root]["total_group_size"])
print("root represented by", V[root]["representative_id"])
print("columns         :", list(V[root]))
```

Edges run **root to leaf**: `source` is the parent, `target` is the child. Internal
nodes are named `I1`, `I2`, …; leaf `node_id`s are your own object IDs, so a join back
to your metadata needs no translation table.

The vertex columns in 1.1.0 are `node_id`, `representative_id`, `direct_group_size`,
`total_group_size`, `iteration`, `threshold`, `spread`, `specificity`, `resolution`.
**The published schema lists a single `group_size`; this build emits two**, and they
answer different questions:

- `total_group_size` is the clade size — the number of leaves beneath the node. At the
  root it equals the number of input rows.
- `direct_group_size` is the number of immediate children. For a leaf both are 1.

Reading `direct_group_size` as the clade size is the mistake the rename invites, and on
a deep tree most internal nodes have two or three children regardless of how much of
the population they cover.

`representative_id` is always a real object from the population — the group's medoid
under `medoid` linkage, its centroid-nearest member under `ward`. That is what makes
MILK usable for subsampling: take the representatives at some iteration and you have a
set of real cells, not synthetic averages. `iteration` is the recursion that created
the node (leaves are `0`), `threshold` the distance cutoff in force there, and
`spread`, `specificity` and `resolution` are approximations computed from a capped
number of comparisons — `resolution` is how many comparisons went into the other two,
so a node with a low `resolution` has a correspondingly soft `spread`.

## Cut the tree at a resolution you choose

There is no `--n-clusters`. You pick an iteration and take the nodes created at or
below it, which is the equivalent operation and is more honest about what the tree is.

```python
import csv, gzip, collections

V = {v["node_id"]: v for v in csv.DictReader(gzip.open("milk.out/output/vertices.csv.gz", "rt"))}
E = list(csv.DictReader(gzip.open("milk.out/output/edges.csv.gz", "rt")))
children = collections.defaultdict(list)
for e in E:
    children[e["source"]].append(e["target"])

def clade(n):
    out, stack = [], [n]
    while stack:
        x = stack.pop()
        if x in children:
            stack.extend(children[x])
        else:
            out.append(x)
    return out

CUT = 6
groups = [n for n, v in V.items() if n.startswith("I") and int(v["iteration"]) == CUT]
assign = {leaf: n for n in groups for leaf in clade(n)}

sizes = sorted((len(clade(n)) for n in groups), reverse=True)
print("groups at iteration", CUT, ":", len(groups))
print("cells assigned  :", len(assign), "of", sum(1 for v in V if not v.startswith("I")))
print("largest clades  :", sizes[:5])
```

**The nodes at any one iteration partition the whole population** — every leaf sits
under exactly one of them, with no gaps and no double counting. That was checked at
every one of the 29 iterations of this run and of the AnnData run below, and it is what
makes an iteration a usable cut: an object that has not merged with anything is carried
forward as a singleton internal node rather than dropped. So `assign` covers all 300
cells here, and the `.get(..., "unassigned")` default in the next block is a guard
against a truncated output directory, not an expected outcome. If you do see
unassigned cells, the run did not finish — check for the `Done!` line rather than
filling the gap in.

## Hand off to and from AnnData

The round trip is three steps: write the embedding out headerless, run MILK, join the
vertex table back onto `obs`. Order is preserved end to end, but join on the ID rather
than on position — MILK drops incomplete rows, so the two frames can differ in length.

```python
import csv, gzip, subprocess, collections
import numpy as np, anndata as ad

rng = np.random.default_rng(0)
X = np.vstack([rng.normal(c, 1.0, size=(100, 10))
               for c in ([0] * 10, [6] * 10, [0] * 5 + [6] * 5)]).astype("float32")
adata = ad.AnnData(X)
adata.obs_names = [f"cell-{i:04d}" for i in range(adata.n_obs)]
adata.obsm["X_pca"] = X

# 1. out: IDs in column 1, no header, no index name
with open("embedding.csv", "w", newline="") as fh:
    w = csv.writer(fh)
    for name, row in zip(adata.obs_names, adata.obsm["X_pca"]):
        w.writerow([name] + [float(v) for v in row])

# 2. run
subprocess.run(["milk", "-i", "embedding.csv", "-t", "1.0", "-r", "21",
                "-o", "ad.out", "--force-overwrite"], check=True,
               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

# 3. back: attach the clade a cell belongs to at one iteration
V = {v["node_id"]: v for v in csv.DictReader(gzip.open("ad.out/output/vertices.csv.gz", "rt"))}
E = list(csv.DictReader(gzip.open("ad.out/output/edges.csv.gz", "rt")))
children = collections.defaultdict(list)
for e in E:
    children[e["source"]].append(e["target"])

def clade(n):
    out, stack = [], [n]
    while stack:
        x = stack.pop()
        stack.extend(children[x]) if x in children else out.append(x)
    return out

CUT = 6
assign = {leaf: n for n, v in V.items()
          if n.startswith("I") and int(v["iteration"]) == CUT
          for leaf in clade(n)}
adata.obs["milk_group"] = [assign.get(n, "unassigned") for n in adata.obs_names]
adata.obs["milk_is_representative"] = [
    n in {v["representative_id"] for v in V.values() if v["node_id"].startswith("I")}
    for n in adata.obs_names]

print("cells            :", adata.n_obs)
print("assigned at it.", CUT, ":", int((adata.obs["milk_group"] != "unassigned").sum()))
print("representatives  :", int(adata.obs["milk_is_representative"].sum()))
print(adata.obs["milk_group"].value_counts().head(4).to_string())
```

To go the other way — subsample an atlas down to representatives before an expensive
step — filter `obs` on `milk_is_representative` at the iteration you want, and keep
`total_group_size` as a weight so the downstream step knows how many cells each
representative stands for.

## When it fails

```bash
# ward with a non-euclidean metric: refused up front, exit 1
milk -i cells.csv -m cosine --linkage ward -o fail1.out 2>&1 | grep '^ERROR'
# -> ERROR: Ward linkage requires '--metric euclidean' (got cosine).

# a header row: exit 1, naming the column it could not parse
(printf 'id,pc1,pc2,pc3,pc4,pc5,pc6,pc7,pc8,pc9,pc10\n'; cat cells.csv) > headed.csv
milk -i headed.csv -o fail2.out 2>&1 | grep '^ERROR'
# -> ERROR: ArgumentError: cannot parse "pc1" as Float32

# re-running into an existing output directory: exit 1 rather than overwrite
milk -i cells.csv -o fail3.out > /dev/null 2>&1
milk -i cells.csv -o fail3.out 2>&1 | grep '^ERROR'
# -> ERROR: Output directory (fail3.out) already exists! Exiting.
```

Pass `--force-overwrite` for the third, or write to a new directory. Use `medoid`
linkage if you need `cosine` or `correlation`; there is no euclidean-free ward.

A Julia stack trace follows each of these on stderr, and the build's own absolute
source paths appear in it. They are upstream's build host, not yours — read the
`ERROR:` line and ignore the frames.

For anything slower rather than broken, raise `-T` first and `-p` second. The grouping
phase is the quadratic part, and partition size sets how large each quadratic block is.

## Try it

A self-contained check that this skill still works. No account, no key, no external
dataset — the population is generated inline, which is why `datasets:` is empty. Needs
an x86-64 Linux host, about 600 MB of disk and the ~172 MB download.

**Data** — 300 objects in 10 dimensions, drawn from three well-separated Gaussian
centres with a pinned seed. Planted structure is the point: a correct tree has to
recover the three groups and may only mix them at its very top.

**Run** — from an empty directory:

```bash
set -euo pipefail
curl -fsSL -o milk.tar.gz \
  https://github.com/yachielab/milk/releases/download/v.1.1.0/milk-v1.1.0-Linux-x86_64.tar.gz
tar -xzf milk.tar.gz
export PATH="$PWD/milk/bin:$PATH"

python3 - <<'PY'
import csv, random
rng = random.Random(0)
centres = [[0]*10, [6]*10, [0,0,0,0,0,6,6,6,6,6]]
with open("cells.csv", "w", newline="") as fh:
    w = csv.writer(fh)
    for g, c in enumerate(centres):
        for i in range(100):
            w.writerow([f"cell-{g}-{i:03d}"] + [round(c[d] + rng.gauss(0,1), 6) for d in range(10)])
PY

milk -i cells.csv -t 1.0 -m euclidean --linkage ward -r 21 -o milk.out > /dev/null 2>&1

python3 - <<'PY'
import csv, gzip, collections
V = {v["node_id"]: v for v in csv.DictReader(gzip.open("milk.out/output/vertices.csv.gz","rt"))}
E = list(csv.DictReader(gzip.open("milk.out/output/edges.csv.gz","rt")))
kids = collections.defaultdict(list)
for e in E: kids[e["source"]].append(e["target"])

def clade(n):
    out, stack = [], [n]
    while stack:
        x = stack.pop()
        stack.extend(kids[x]) if x in kids else out.append(x)
    return out

leaves = [n for n in V if not n.startswith("I")]
roots  = [n for n in V if n not in {e["target"] for e in E}]
internal = [n for n in V if n.startswith("I")]

print("vertices / edges :", len(V), "/", len(E))
print("leaves           :", len(leaves))
print("internal nodes   :", len(internal))
print("root             :", roots[0], "spans", V[roots[0]]["total_group_size"])
print("columns          :", ",".join(V[roots[0]]))

# --- invariants: these hold for any input, metric, linkage or seed ---
if not (len(V) == len(E) + 1): raise AssertionError("not a tree")
if not (len(roots) == 1): raise AssertionError("expected exactly one root")
if not (len(leaves) == 300): raise AssertionError("a leaf per input row")
if not (int(V[roots[0]]["total_group_size"]) == 300): raise AssertionError("root must span the population")
if not all(int(V[n]["iteration"]) == 0 for n in leaves): raise AssertionError("leaves are iteration 0")
for n in internal:
    if not (int(V[n]["total_group_size"]) == len(clade(n))): raise AssertionError("total_group_size is the clade size")
    if not (int(V[n]["direct_group_size"]) == len(kids[n])): raise AssertionError("direct_group_size is the child count")
if not all(V[n]["representative_id"] in V for n in V): raise AssertionError("representative must be a real object")

# every iteration partitions the population: no leaf missed, none counted twice
for it in range(1, max(int(v["iteration"]) for v in V.values()) + 1):
    g = [n for n in internal if int(V[n]["iteration"]) == it]
    members = [l for n in g for l in clade(n)]
    if not (len(members) == len(set(members)) == len(leaves)):
        raise AssertionError(f"iteration {it} is not a partition")
print("iterations        :", max(int(v["iteration"]) for v in V.values()), "(each one partitions all 300)")

# --- the planted structure must survive: mixing only at the top ---
mixed = [n for n in internal
         if int(V[n]["total_group_size"]) >= 5 and len({l.split("-")[1] for l in clade(n)}) > 1]
print("mixed clades >=5 :", len(mixed), sorted(mixed, key=lambda n: int(V[n]["total_group_size"])))
if not (len(mixed) == 2): raise AssertionError("three planted groups should join only at the final two nodes")
if not (min(int(V[n]["total_group_size"]) for n in mixed) >= 200): raise AssertionError("mixing too deep in the tree")

print("OK")
PY
```

**Expect** — the invariants above hold for any run; a failure there means this page is
wrong about MILK. The printed counts are observed values for MILK 1.1.0 at seed 21
under `ward` and `euclidean`, recorded 2026-12-28, and drift in them means a new
release changed the grouping, not that something broke:

    vertices / edges : 1276 / 1275
    leaves           : 300
    internal nodes   : 976
    root             : I976 spans 300
    columns          : node_id,representative_id,direct_group_size,total_group_size,iteration,threshold,spread,specificity,resolution
    iterations        : 29 (each one partitions all 300)
    mixed clades >=5 : 2 ['I975', 'I976']
    OK

Switching to `--linkage medoid -m cosine` gives a different tree — 1386 vertices on
this input — and every invariant still holds. That difference is the check that the
linkage flag is doing something, and the reason a page written against 0.1.x no longer
describes what you get.
