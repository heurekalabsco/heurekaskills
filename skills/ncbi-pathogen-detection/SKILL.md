---
name: ncbi-pathogen-detection
description: Resolve antimicrobial resistance gene names against NCBI's AMRFinderPlus Reference Gene Catalog — the nomenclature AMRFinderPlus emits and every NCBI surveillance genotype is drawn from, with its family hierarchy, retired synonyms and the taxa each record covers — and look up which SNP cluster a surveillance isolate is in. Reads the public FTP tree, no key or account. US Government public domain.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, antimicrobial-resistance, genomic-epidemiology, pathogens, nomenclature]
covers: [amr, antimicrobial resistance, resistance gene, amrfinderplus, reference gene catalog, blaKPC, blaOXA, carbapenemase, beta-lactamase, esbl, mcr, vanA, mecA, gene nomenclature, gene synonym, retired gene name, gene hierarchy, gene family, point mutation, gyrA, parC, quinolone resistance, colistin resistance, vancomycin resistance, methicillin resistance, stress response gene, biocide resistance, virulence gene, outbreak investigation, snp cluster, snp distance, genomic epidemiology, foodborne outbreak, pathogen surveillance, food safety, isolate metadata, biosample, listeria, listeria monocytogenes, salmonella, escherichia coli, campylobacter, klebsiella, acinetobacter baumannii, pseudomonas aeruginosa, staphylococcus aureus, enterococcus faecium, neisseria gonorrhoeae, mycobacterium tuberculosis]
papers: [PMID:31427293, PMID:34135355, PMID:33561192]
access: [open]
datasets: [https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/AMRFinderPlus/database/latest/version.txt, https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/AMRFinderPlus/database/latest/database_format_version.txt, https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/AMRFinderPlus/database/latest/ReferenceGeneCatalog.txt, https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/AMRFinderPlus/database/latest/ReferenceGeneHierarchy.txt, https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/AMRFinderPlus/database/latest/AMRProt-mutation.tsv, https://ftp.ncbi.nlm.nih.gov/pathogen/ReadMe.txt]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-31
  against: AMRFinderPlus database format 4.2.0 release 2026-10-29.1 read from the public FTP tree / Pathogen Detection Results tree release PDG000000001.5054 for Listeria / Python 3.12 standard library only, curl 8.x / Linux
  executed: 13
  unverified: 0
---

# NCBI Pathogen Detection — AMR gene nomenclature and SNP clusters

NCBI Pathogen Detection is the United States government's bacterial surveillance
resource. Two things under it have no substitute, and this skill is scoped to
exactly those two:

1. **The AMRFinderPlus Reference Gene Catalog** — the curated reference for *what
   an AMR gene is called* in NCBI's own key space. It is the nomenclature
   AMRFinderPlus emits and the vocabulary every `AMR_genotypes` string in NCBI
   surveillance data is drawn from, so if you are reading NCBI surveillance
   output it is the authority that matters. It answers "is `blaKPC-1` still a
   name?" (it is not — it is a recorded synonym of `blaKPC-2`) and "what family
   does `blaKPC-2` sit under?"

   **Be precise about the scope of that authority.** NCBI assigns *novel allele
   numbers* for specific families — beta-lactamases, Qnr and MCR — a curation it
   took over from the Lahey Clinic at the community's request. It is not the
   naming authority for every AMR gene in general, and it is not the only
   vocabulary in use: CARD's ARO is a parallel one, and a name resolved here will
   not always match a name resolved there. What this catalogue is authoritative
   *for* is the names NCBI itself emits.
2. **SNP-cluster membership** — the PDG/PDT/PDS accession system, which answers
   "is this isolate in a cluster, and who else is in it?" for genomic
   epidemiology.

**What it will not answer, on purpose.** If your question is *does this genome
carry a resistance determinant, and what MIC was measured*, that is annotation
and phenotype over a curated genome set, and the `bv-brc` skill answers it
better. BV-BRC consumes gene names; it does not define them, and it does not
compute SNP clusters. Hand MIC, antibiogram and susceptibility-testing questions
there. Scoped any wider than nomenclature plus cluster membership, this skill
would duplicate that one.

It also cannot tell you **where on a contig a hit sits.** Those per-hit
coordinates live in MicroBIGG-E, which is served through Google BigQuery only;
the FTP tree carries nothing equivalent. That route needs a cloud account and is
out of scope here. Everything below runs with no key, no account and no
agreement.

## Terms of use

**US Government public domain.** There is no SPDX identifier for it; the closest
description is a United States Government Work. It is not CC0 and is not stated
as CC0.

The site-wide policy at `www.ncbi.nlm.nih.gov/home/about/policies/`, section
*Copyright Status of Webpages*, reads: "Information that is created by or for the
US government on this site is within the public domain. Public domain
information on the National Library of Medicine (NLM) Web pages may be freely
distributed and copied. However, it is requested that in any subsequent use of
this work, NLM be given appropriate acknowledgment." The same page names the
carve-outs where third-party copyright applies — PubMed Central, Bookshelf, OMIM
and PubChem. **Pathogen Detection is not among them.**

The Reference Gene Catalog carries its own notice, which covers the *database*
and not merely the code. `raw.githubusercontent.com/ncbi/amr/master/LICENSE`
reads: "This software/database is a 'United States Government Work' under the
terms of the United States Copyright Act… freely available to the public for use.
The National Library of Medicine and the U.S. Government have not placed any
restriction on its use or reproduction." It asks for a citation (Feldgarden et
al. 2019) — a request, not a condition. There is no non-commercial clause, no
fee, no click-through and no registration in either document.

**Half of the resource is an aggregate**, since every isolate row is assembled
from submitter-supplied BioSample, BioProject and SRA metadata. The governing
sentence is on the same policy page, under *Molecular Data Usage*: NCBI "places
no restrictions on the use or distribution of the data contained therein. Nor do
we accept data when the submitter has requested restrictions on reuse or
redistribution." That is an intake condition rather than a claim over other
people's rights — restricted rows never enter. The page's residual caveat, that
a submitter may later assert IP in submitted sequence data, is the standard
GenBank caveat and attaches to sequence, not to the curated catalogue or to the
clusters NCBI's own pipeline computes.

**One directory to avoid.** `pathogen/betalactamases/` holds a 2015/2016 snapshot
of a third-party beta-lactamase curation, and its own `WARNING.txt` says so:
"THESE BETA-LACTAMASE RELATED FILES ARE INTERIM SNAPSHOTS OF THE DATA. FOR THE
MOST UP-TO-DATE VERSION, PLEASE GO TO THE Bacterial Antimicrobial Resistance
Reference Gene Catalog". Do not read terms, or data, from it.

## Pin the release before you read anything

The catalogue path is `database/<format_version>/<release_date>/`, and `latest/`
is a pointer whose headers name no version — `Content-Length` and
`Last-Modified` on `latest/ReferenceGeneCatalog.txt` and on
`4.2/2026-10-29.1/ReferenceGeneCatalog.txt` are identical, so nothing in the
response tells you which you received. Read both version files, then pin the
dated path, then record what you pinned alongside every answer.

The two version files do not even agree in form. The directory is `4.2`, the
format file says `4.2.0`, and the release file says `2026-10-29.1`.

```bash
set -eu
B=https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/AMRFinderPlus/database
REL=$(curl -fsS --max-time 60 "$B/latest/version.txt" | tr -d '\r\n')
FMT=$(curl -fsS --max-time 60 "$B/latest/database_format_version.txt" | tr -d '\r\n')
DIR="${FMT%.*}"                       # 4.2.0 -> 4.2; the directory drops the patch component
echo "release=$REL format=$FMT directory=$DIR"
echo "pinned=$B/$DIR/$REL"
curl -fsS -o /dev/null -w 'pinned path answers %{http_code}\n' --max-time 60 \
  "$B/$DIR/$REL/ReferenceGeneCatalog.txt" -r 0-0
```

Two further traps in that path. Format versions are **not a dense sequence** —
`3.1` and `4.1` are both 404 — so you cannot compute one from another by
decrementing. And `latest` tracks only the newest format, so `database/3.12/` is
frozen at its final release and a 3.12-era binary pointed at `latest` silently
gets a 4.2 database.

## The Reference Gene Catalog, and why no single column is a key

Release `2026-10-29.1` has **11,554 rows over 25 columns**. The census below is
the first thing to run, because three of its numbers contradict things the
resource's own documentation says.

```python
import collections, csv, os, urllib.request

BASE = ("https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/"
        "AMRFinderPlus/database")

def pinned():
    """Resolve latest/ to a dated path. Call this once and keep what it returns next to
    every answer you give: `latest` names no version in its own headers, so an answer
    without the release it came from cannot be checked later."""
    rel = urllib.request.urlopen(BASE + "/latest/version.txt", timeout=60).read().decode().strip()
    fmt = urllib.request.urlopen(BASE + "/latest/database_format_version.txt", timeout=60).read().decode().strip()
    return "%s/%s/%s" % (BASE, fmt.rsplit(".", 1)[0], rel), rel, fmt

def fetch(stem, name):
    """Download once into the working directory. The FTP tree answers a missing file with a
    clean 404, which is why this skill reads it rather than the web UI -- see the warning
    further down about endpoints that answer 200 for things that do not exist."""
    if not os.path.exists(name):
        urllib.request.urlretrieve(stem + "/" + name, name)
    return name

def rows(name):
    """QUOTE_NONE throughout. Several genotype fields carry literal double quotes as part of
    the field value, and the default dialect would eat them."""
    with open(name, newline="") as fh:
        return list(csv.DictReader(fh, delimiter="\t", quoting=csv.QUOTE_NONE))

stem, rel, fmt = pinned()
cat = rows(fetch(stem, "ReferenceGeneCatalog.txt"))
print("release %s (format %s): %d rows, %d columns" % (rel, fmt, len(cat), len(cat[0])))
print("scope  ", dict(collections.Counter(r["scope"] for r in cat)))
print("type   ", dict(collections.Counter(r["type"] for r in cat)))
print("subtype", dict(collections.Counter(r["subtype"] for r in cat)))
```

Read three things out of that.

**`scope` has three values, not two.** `core`, `plus`, and `non-reported` — the
last on just three rows, which are in the catalogue but never reported. A
two-branch `if scope == "core" … else …` silently files those with `plus`.
Worse, `fam.tsv` expresses the same concept as a column called `reportable` with
values `2`, `1` and `0`, so **`reportable: 1` is the middle tier and not "yes"**.
Three files, three vocabularies for one idea.

**`subtype` is where the phenotype assumptions break**, and that has its own
section below.

**No single column identifies a row.** Measure it rather than trusting a name
that looks like a key:

```python
import csv, os, urllib.request

BASE = ("https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/"
        "AMRFinderPlus/database")

def pinned():
    rel = urllib.request.urlopen(BASE + "/latest/version.txt", timeout=60).read().decode().strip()
    fmt = urllib.request.urlopen(BASE + "/latest/database_format_version.txt", timeout=60).read().decode().strip()
    return "%s/%s/%s" % (BASE, fmt.rsplit(".", 1)[0], rel), rel, fmt

def fetch(stem, name):
    if not os.path.exists(name):
        urllib.request.urlretrieve(stem + "/" + name, name)
    return name

def rows(name):
    with open(name, newline="") as fh:
        return list(csv.DictReader(fh, delimiter="\t", quoting=csv.QUOTE_NONE))

stem, rel, _ = pinned()
cat = rows(fetch(stem, "ReferenceGeneCatalog.txt"))

for key in [("gene_family",), ("allele",), ("refseq_protein_accession",),
            ("gene_family", "allele", "whitelisted_taxa"),
            ("refseq_protein_accession", "allele", "whitelisted_taxa")]:
    n = len({tuple(r[k] for k in key) for r in cat})
    print("%-62s %5d distinct of %d" % (" + ".join(key), n, len(cat)))
print("rows with an empty allele:", sum(1 for r in cat if not r["allele"]))
print("rows in the blaOXA family:", sum(1 for r in cat if r["gene_family"] == "blaOXA"))
```

On `2026-10-29.1` that prints 1,909 distinct `gene_family` values over 11,554
rows (`blaOXA` alone covers 1,443 of them); `allele` **empty on 3,411 rows** and
not unique where present; and 10,124 distinct protein accessions. Even
`(gene_family, allele, whitelisted_taxa)` collapses the table to 9,641. The
best available key is `(refseq_protein_accession, allele, whitelisted_taxa)` at
11,517 of 11,554 — **use it and still expect residual ties.**

**Never split a gene identifier on a comma.** 36 `hierarchy_node` values in the
catalogue have no matching hierarchy row, and some of them are fusion-gene
identifiers that *contain* commas — `aac(6')-Ie,aph(2'')-Ia`,
`aac(6')-Ie2,aph(2'')-If2`, `blaOXA-PR,blaLRA-13`. Meanwhile the `synonyms`
column genuinely is comma-separated, on 49 of the 473 rows that carry one. Two
adjacent columns, opposite rules for the same character.

## Gene presence is not a resistance phenotype

This is the error the skill exists to prevent, and NCBI states it in three
places. `scope: plus` is documented as covering genes "where the presence of
this gene may not be informative as to resistance phenotype" — 1,357 rows. The
same help page explains that AMRFinderPlus deliberately calls a novel allele
`blaKPC` rather than `blaKPC-2` "so that users do not incorrectly assume the
phenotype." And the data says it outright:

```python
import collections, csv, os, urllib.request

BASE = ("https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/"
        "AMRFinderPlus/database")

def pinned():
    rel = urllib.request.urlopen(BASE + "/latest/version.txt", timeout=60).read().decode().strip()
    fmt = urllib.request.urlopen(BASE + "/latest/database_format_version.txt", timeout=60).read().decode().strip()
    return "%s/%s/%s" % (BASE, fmt.rsplit(".", 1)[0], rel), rel, fmt

def fetch(stem, name):
    if not os.path.exists(name):
        urllib.request.urlretrieve(stem + "/" + name, name)
    return name

def rows(name):
    with open(name, newline="") as fh:
        return list(csv.DictReader(fh, delimiter="\t", quoting=csv.QUOTE_NONE))

stem, rel, _ = pinned()
cat = rows(fetch(stem, "ReferenceGeneCatalog.txt"))

for st in ("AMR-SUSCEPTIBLE", "POINT_DISRUPT"):
    sel = [r for r in cat if r["subtype"] == st]
    print("%s: %d rows" % (st, len(sel)))
    for r in sel[:3]:
        print("   %-10s %-26s %s" % (r["gene_family"], r["whitelisted_taxa"], r["class"]))
print("scope=plus rows (presence may not imply phenotype):",
      sum(1 for r in cat if r["scope"] == "plus"))
```

**`AMR-SUSCEPTIBLE`** rows record a reference allele whose presence means the
isolate is *susceptible.* **`POINT_DISRUPT`** rows record genes where it is the
*loss* of function that confers resistance — so a hit means the opposite of what
a naive reader assumes. Report either without its subtype and you have inverted
the finding.

The empirical form of the same point: in a 1,763-isolate prefix of the current
*Listeria* metadata, the `AMR_genotypes` cell was `"fosX,vga(G)"` for 1,714 of
them. Essentially every *L. monocytogenes* isolate "has two AMR genes."
**Counting AMR genes is not measuring resistance.**

## Walk the hierarchy, and resolve a retired name

The hierarchy is a separate 8,786-row file, and joining it to the catalogue
loses rows **silently**. Point mutations are not in the hierarchy at all: all
1,637 `subtype: POINT` rows carry an empty `hierarchy_node`, and a plain inner
join drops 1,702 catalogue rows.

Three more things about that file are counter-intuitive enough to state flatly.
Its column called `allele` is **a boolean** — `1` on 6,506 leaf nodes, `0` on
2,280 family nodes — whereas the catalogue's column of the same name is a gene
name. `node_id` is **not** a gene symbol: `symbol != node_id` on 553 of 8,786
rows (`node_id: BcII` has `symbol: bla2`), and 54 internal nodes such as `ALL`,
`AMR` and `STRESS` carry no symbol at all. And `fam.tsv` is not a second copy of
it — `fam.tsv` is exactly the `allele = 0` subset, 2,280 rows, so 6,506
hierarchy nodes are absent from it, and its first column header is `#node_id`
with a leading hash where the hierarchy's is bare. **A `DictReader` join across
those two files raises `KeyError` on the hashed side.**

```python
import csv, os, urllib.request

BASE = ("https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/"
        "AMRFinderPlus/database")

def pinned():
    rel = urllib.request.urlopen(BASE + "/latest/version.txt", timeout=60).read().decode().strip()
    fmt = urllib.request.urlopen(BASE + "/latest/database_format_version.txt", timeout=60).read().decode().strip()
    return "%s/%s/%s" % (BASE, fmt.rsplit(".", 1)[0], rel), rel, fmt

def fetch(stem, name):
    if not os.path.exists(name):
        urllib.request.urlretrieve(stem + "/" + name, name)
    return name

def rows(name):
    with open(name, newline="") as fh:
        return list(csv.DictReader(fh, delimiter="\t", quoting=csv.QUOTE_NONE))

stem, rel, _ = pinned()
cat = rows(fetch(stem, "ReferenceGeneCatalog.txt"))
hier = rows(fetch(stem, "ReferenceGeneHierarchy.txt"))
by_node = {r["node_id"]: r for r in hier}

def lineage(node_id):
    """Climb to the root. Guarded against a cycle and a dangling parent rather than trusting
    the file to be a tree, because 36 catalogue hierarchy_node values have no row here."""
    path, seen = [], set()
    while node_id and node_id in by_node and node_id not in seen:
        seen.add(node_id)
        path.append(node_id)
        node_id = by_node[node_id]["parent_node_id"]
    if node_id and node_id not in by_node:
        path.append(node_id + " (dangling)")
    return path

def resolve(name):
    """Look a gene name up the way a reader would, then fall back to the synonyms column --
    the ONLY place a retired name is recorded. Note the asymmetry: synonyms is
    comma-separated and must be split; node_id and allele must not be, because fusion-gene
    identifiers contain commas."""
    direct = [r for r in cat if name in (r["allele"], r["gene_family"], r["hierarchy_node"])]
    if direct:
        return "current", direct
    syn = [r for r in cat if name in [s.strip() for s in r["synonyms"].split(",") if s.strip()]]
    return ("retired", syn) if syn else ("unknown", [])

print("release", rel)
joined = sum(1 for r in cat if r["hierarchy_node"] in by_node)
print("inner join keeps %d of %d catalogue rows; %d dropped"
      % (joined, len(cat), len(cat) - joined))
print("lineage of blaKPC-2:", " -> ".join(lineage("blaKPC-2")))
for name in ("blaKPC-2", "blaKPC-1", "blaKPC-9999"):
    status, hits = resolve(name)
    label = sorted({r["allele"] or r["gene_family"] for r in hits})
    print("%-12s %-8s %s" % (name, status, label if label else "no record"))
```

`blaKPC-1` resolves only through `synonyms`: looking it up by `node_id`,
`symbol`, `allele` or `gene_family` returns nothing at all. A skill that reports
"no such gene" for a name a 2012 paper used has failed at the one job this
catalogue exists for.

### Point mutations are a third table, and it is incomplete

`AMRProt-mutation.tsv` holds 1,534 protein point mutations. Two gaps matter.
Its `standard_mutation_symbol` and `reported_mutation_symbol` differ on 4 rows
(`cirA_S90YfsTer15ins2` against `cirA_S90YfsTer15`, and three like it), and the
catalogue's `allele` carries the **reported** form — join on the standard column
and those four vanish with no error. And it is not the full point-mutation list:
on release `2026-10-29.1`, **98 `(taxon, allele)` POINT pairs in the catalogue
have no row in it**, because they are *nucleotide* mutations living in the
per-organism `AMR_DNA-<Taxon>.tsv` files. "All point mutations are in
AMRProt-mutation.tsv" is false by 98.

```python
import csv, os, urllib.request

BASE = ("https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/"
        "AMRFinderPlus/database")

def pinned():
    rel = urllib.request.urlopen(BASE + "/latest/version.txt", timeout=60).read().decode().strip()
    fmt = urllib.request.urlopen(BASE + "/latest/database_format_version.txt", timeout=60).read().decode().strip()
    return "%s/%s/%s" % (BASE, fmt.rsplit(".", 1)[0], rel), rel, fmt

def fetch(stem, name):
    if not os.path.exists(name):
        urllib.request.urlretrieve(stem + "/" + name, name)
    return name

def rows(name):
    with open(name, newline="") as fh:
        return list(csv.DictReader(fh, delimiter="\t", quoting=csv.QUOTE_NONE))

stem, rel, _ = pinned()
cat = rows(fetch(stem, "ReferenceGeneCatalog.txt"))
mut = rows(fetch(stem, "AMRProt-mutation.tsv"))

# Note the leading hash. The hierarchy file writes this column bare; this one does not.
pairs_mut = {(r["#taxgroup"], r["reported_mutation_symbol"]) for r in mut}
pairs_cat = {(r["whitelisted_taxa"], r["allele"]) for r in cat if r["subtype"] == "POINT"}
missing = sorted(pairs_cat - pairs_mut)

print("release", rel)
print("mutation table rows:", len(mut))
print("standard != reported symbol:",
      [(r["standard_mutation_symbol"], r["reported_mutation_symbol"])
       for r in mut if r["standard_mutation_symbol"] != r["reported_mutation_symbol"]])
print("catalogue POINT (taxon, allele) pairs: %d; absent from the protein mutation table: %d"
      % (len(pairs_cat), len(missing)))
for t, a in missing[:4]:
    print("   nucleotide mutation, not in AMRProt-mutation.tsv:", t, a)
```

### Worked example — one substitution, ten rows

Ask the catalogue about the GyrA S83I substitution and it returns **exactly one
row per taxon the curators scoped it to**, each with a different reference
protein accession and an empty `hierarchy_node`.

```python
import csv, os, urllib.request

BASE = ("https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/"
        "AMRFinderPlus/database")

def pinned():
    rel = urllib.request.urlopen(BASE + "/latest/version.txt", timeout=60).read().decode().strip()
    fmt = urllib.request.urlopen(BASE + "/latest/database_format_version.txt", timeout=60).read().decode().strip()
    return "%s/%s/%s" % (BASE, fmt.rsplit(".", 1)[0], rel), rel, fmt

def fetch(stem, name):
    if not os.path.exists(name):
        urllib.request.urlretrieve(stem + "/" + name, name)
    return name

def rows(name):
    with open(name, newline="") as fh:
        return list(csv.DictReader(fh, delimiter="\t", quoting=csv.QUOTE_NONE))

stem, rel, _ = pinned()
cat = rows(fetch(stem, "ReferenceGeneCatalog.txt"))
hits = [r for r in cat if r["allele"] == "gyrA_S83I"]

print("release %s: gyrA_S83I matches %d catalogue rows" % (rel, len(hits)))
for r in sorted(hits, key=lambda r: r["whitelisted_taxa"]):
    print("   %-24s %-16s %-6s %-6s %-10s hierarchy_node=%r"
          % (r["whitelisted_taxa"], r["refseq_protein_accession"], r["scope"],
             r["subtype"], r["class"], r["hierarchy_node"]))
```

An answer that returns one row, or that reports a `hierarchy_node`, or that
names no taxon, has answered a question the catalogue does not pose. The taxon
is part of the record, not a filter on it.

## SNP clusters — the PDG/PDT/PDS model

Clusters live under `pathogen/Results/<organism_group>/`, 128 groups, and the
group names are not species names you can guess: *E. coli* and *Shigella* share
`Escherichia_coli_Shigella`, and *Klebsiella pneumoniae* isolates sit under
`Klebsiella`. List the directory rather than constructing a name.

Three accession types, **all versioned, and the bare identifier is never a key**:

| prefix | what it is | versioning |
|---|---|---|
| `PDG` | a release of one organism group's analysis | increments on every pipeline run, daily |
| `PDT` | a target, meaning one isolate's assembly in the analysis | increments when its data changes |
| `PDS` | a SNP cluster | **"a version change implies membership change"** |

Measured across the whole current *Listeria* release: 0 targets in more than one
cluster, and 0 `PDS` bases present at more than one version. Within a release
the model is clean. Across releases it is not — the prior version's tree tarball
is simply gone from the current release directory, and a 404 is what you get.

**Pick the release numerically, never lexically.** `Results/Listeria/` lists
`PDG000000001.367` and `.824` alongside `.5054`, so this is wrong:

```bash
# WRONG -- shown only so the correct form below has something to be correct against.
curl -s https://ftp.ncbi.nlm.nih.gov/pathogen/Results/Listeria/ \
  | grep -oE 'PDG0*[0-9]+\.[0-9]+' | sort -u | sort | tail -1     # picks .824, from 2018
```

Use `latest_snps/`, which the server maintains, or sort on the version component
as a number:

```bash
set -eu
R=https://ftp.ncbi.nlm.nih.gov/pathogen/Results/Listeria
curl -fsS --max-time 90 "$R/" | grep -oE 'PDG0*[0-9]+\.[0-9]+' | sort -u > releases.txt
echo "lexical last : $(sort releases.txt | tail -1)"
echo "numeric last : $(sort -t. -k2 -n releases.txt | tail -1)"
echo "--- what latest_snps/ actually serves ---"
curl -fsS --max-time 90 "$R/latest_snps/" \
  | grep -oE 'PDG0*[0-9]+\.[0-9]+\.(final|snps|kmer)\.descriptor\.xml' | sort -u
```

**Read the `final` descriptor, not the others.** All three sit in the same
directory and disagree about whether the release is finished:
`*.final.descriptor.xml` carries `complete="1"` while `*.snps.descriptor.xml`
and `*.kmer.descriptor.xml` both carry `complete="0"`. This is systematic rather
than a one-off. Note also that k-mer tree production is discontinued — the tree's
own ReadMe says so twice — yet `latest_kmer/` is still served.

### Cluster membership means joining two files

**The isolate metadata has no cluster column.** None of the 67 columns in
`Metadata/*.metadata.tsv` holds a `PDS` value. The web browser shows a SNP
cluster column; the file does not carry it. Membership exists only in
`Clusters/*.cluster_list.tsv`, so answering "what cluster is this isolate in"
means reading both.

```python
import collections, csv, os, re, statistics, urllib.request

GROUP = "Listeria"
R = "https://ftp.ncbi.nlm.nih.gov/pathogen/Results/" + GROUP

def current_release():
    """Take the release from latest_snps/'s own final descriptor. Never from a lexical sort of
    the release directories -- .824 sorts after .5054 as text."""
    page = urllib.request.urlopen(R + "/latest_snps/", timeout=90).read().decode("utf-8", "replace")
    found = sorted(set(re.findall(r"(PDG\d+\.\d+)\.final\.descriptor\.xml", page)))
    if len(found) != 1:
        raise SystemExit("expected one final descriptor in latest_snps/, got %r" % (found,))
    return found[0]

rel = current_release()
name = "%s.reference_target.cluster_list.tsv" % rel
if not os.path.exists(name):
    urllib.request.urlretrieve("%s/latest_snps/Clusters/%s" % (R, name), name)

with open(name, newline="") as fh:
    cl = list(csv.DictReader(fh, delimiter="\t", quoting=csv.QUOTE_NONE))

sizes = collections.Counter(r["PDS_acc"] for r in cl)
targets = collections.Counter(r["target_acc"] for r in cl)
bases = collections.defaultdict(set)
for r in cl:
    bases[r["PDS_acc"].split(".")[0]].add(r["PDS_acc"])

print("%s %s: %d clustered isolates in %d clusters" % (GROUP, rel, len(cl), len(sizes)))
print("cluster sizes: min %d, median %d, max %d"
      % (min(sizes.values()), statistics.median(sizes.values()), max(sizes.values())))
print("targets in more than one cluster:", sum(1 for v in targets.values() if v > 1))
print("PDS bases at more than one version:", sum(1 for v in bases.values() if len(v) > 1))

biggest, n = sizes.most_common(1)[0]
print("largest cluster %s has %d members; tree at SNP_trees/%s.tar.gz" % (biggest, n, biggest))
member = next(r for r in cl if r["PDS_acc"] == biggest)
print("one member: target %s, biosample %s, assembly %s"
      % (member["target_acc"], member["biosample_acc"], member["gencoll_acc"]))
```

An isolate in **no** cluster appears in zero rows of that file. That is a correct
answer, not a lookup failure — report it as "not in any cluster in release X",
never as "not found".

### Reading the isolate metadata without downloading 72 MB

The per-group metadata TSV runs to roughly 72 MB and the host honours
`Accept-Ranges: bytes`, so a byte range is the way to inspect it. The last line
of a range response is truncated mid-row; discard any row that does not carry
all 67 fields.

Four things about these files will produce wrong answers quietly:

- **Missing values are the literal string `NULL`.** In a 1,763-row prefix of the
  current *Listeria* metadata there were 29,534 cells holding those four
  characters and **zero empty cells**. `if not value` is false for every one of
  them. The help page separately distinguishes `<NONE>`, meaning no AMR genes
  found, from an empty field meaning results are not yet available — a three-way
  distinction the file collapses into `NULL`.
- **The distance columns are `minsame` and `mindiff`**, not the
  `min_dist_same`/`min_dist_opp` the browser displays, and in that same prefix
  both were `NULL` on all 1,763 rows. Do not promise a reader a SNP distance from
  this file.
- **Genotype cells carry a `=QUALIFIER` suffix glued to the symbol** —
  `vip=HMM`, `lntA=MISTRANSLATION`, `inlA=MISTRANSLATION`,
  `tet(C)=PARTIAL_END_OF_CONTIG`. Testing a cell for equality with `inlA` misses
  every isolate whose call was qualified. Split on `=` and keep both halves.
- **The cells also contain literal double quotes as part of the field**, which is
  why every reader in this skill passes `quoting=csv.QUOTE_NONE` and strips them
  explicitly.

Two further cautions on the same tree. The `AMR/` subdirectory is **not** an AMR
table — it is the same 67-column isolate metadata cut at a different second, so
treating it as a second joinable table is wrong twice over. And `refgene_db_version`
on the isolate rows lags the catalogue: the current *Listeria* rows were
annotated against `2026-08-07.1` while the catalogue is at `2026-10-29.1`, so a
gene name in a surveillance row may predate a rename in the catalogue. Resolve
surveillance gene names through `synonyms`, as above.

## Get the files

Everything this skill reads is a plain HTTPS GET on
`ftp.ncbi.nlm.nih.gov`. No key, no account, no agreement, no contact header.
Ten rapid sequential requests returned 200 with no `429`, no `Retry-After` and
no rate-limit headers of any kind; be polite anyway.

Sizes, so you can choose: Reference Gene Catalog 2.3 MB, hierarchy 1.3 MB,
`fam.tsv` 345 KB, `AMRProt-mutation.tsv` 207 KB. The current *Listeria*
`cluster_list.tsv` is 4.5 MB. Two files are large and **neither is needed for
nomenclature or cluster membership**: the protein library `AMR.LIB` at 110 MB,
and `SNP_distances.tsv` at 2.9 GB.

```bash
set -eu
OUT=${1:-./pathogen-detection}
mkdir -p "$OUT"
B=https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/AMRFinderPlus/database

REL=$(curl -fsS --max-time 60 "$B/latest/version.txt" | tr -d '\r\n')
FMT=$(curl -fsS --max-time 60 "$B/latest/database_format_version.txt" | tr -d '\r\n')
STEM="$B/${FMT%.*}/$REL"
printf 'release\t%s\nformat\t%s\nstem\t%s\n' "$REL" "$FMT" "$STEM" > "$OUT/PINNED.tsv"

for f in ReferenceGeneCatalog.txt ReferenceGeneHierarchy.txt fam.tsv \
         AMRProt-mutation.tsv AMRProt-susceptible.tsv changes.txt; do
  curl -fsS --max-time 300 -o "$OUT/$f" "$STEM/$f"
  printf '%-28s %10d bytes\n' "$f" "$(wc -c < "$OUT/$f")"
done
echo "pinned to $REL (format $FMT) -- keep PINNED.tsv with any answer derived from these"
```

For the surveillance half, resolve the group's current release from
`latest_snps/` and take the cluster list only — the 2.9 GB distance matrix and
the per-cluster tree tarballs are separate downloads you almost certainly do not
need:

```bash
set -eu
GROUP=${1:-Listeria}
OUT=${2:-./pathogen-detection}
mkdir -p "$OUT"
R=https://ftp.ncbi.nlm.nih.gov/pathogen/Results/$GROUP

REL=$(curl -fsS --max-time 120 "$R/latest_snps/" \
      | grep -oE 'PDG0*[0-9]+\.[0-9]+\.final\.descriptor\.xml' \
      | sed 's/\.final\.descriptor\.xml//' | sort -u)
test "$(printf '%s\n' "$REL" | wc -l)" -eq 1 || { echo "ambiguous release: $REL" >&2; exit 1; }

curl -fsS --max-time 600 -o "$OUT/$GROUP.cluster_list.tsv" \
  "$R/latest_snps/Clusters/$REL.reference_target.cluster_list.tsv"
curl -fsS --max-time 120 -o "$OUT/$GROUP.final.descriptor.xml" \
  "$R/latest_snps/$REL.final.descriptor.xml"
grep -o 'complete="[01]"' "$OUT/$GROUP.final.descriptor.xml" | head -1
printf '%s\t%s\n' "$GROUP" "$REL" >> "$OUT/PINNED.tsv"
echo "$GROUP pinned to $REL -- cluster membership is only valid for this release"
```

The `## Try it` block below is a single self-contained check that exercises
both halves and needs neither of these scripts.

## Try it

**Data.** The public Pathogen Detection FTP tree,
`ftp.ncbi.nlm.nih.gov/pathogen` — no key, no account, no click-through, no
contact header. US Government public domain, as set out under *Terms of use*.
The AMR half reads the AMRFinderPlus catalogue through `latest/`, resolved to
its dated path; the cluster half reads the *Listeria* group's current release
through `latest_snps/`. Neither path carries a release number that a reader has
to update, which is the point — both resolve themselves. All six declared
datasets last confirmed reachable 2026-12-31.

**Run.** Standard library only. Downloads roughly 8 MB.

```python
import collections, csv, os, re, urllib.error, urllib.request

BASE = ("https://ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/"
        "AMRFinderPlus/database")
GROUP = "Listeria"
R = "https://ftp.ncbi.nlm.nih.gov/pathogen/Results/" + GROUP

checks, failed = [], []

def check(label, ok, detail=""):
    """Record every check as well as printing it, so the block can report its own coverage.
    A run that silently performed no checks must not read as a pass -- see the exit below."""
    checks.append(label)
    if not ok:
        failed.append(label)
    print("%-4s %s%s" % ("ok" if ok else "FAIL", label, (" -- " + detail) if detail else ""))

def get(url, name):
    if not os.path.exists(name):
        urllib.request.urlretrieve(url, name)
    return name

def rows(name):
    with open(name, newline="") as fh:
        return list(csv.DictReader(fh, delimiter="\t", quoting=csv.QUOTE_NONE))

# --- half one: the catalogue, resolved from latest/ to a dated path -------------------
rel = urllib.request.urlopen(BASE + "/latest/version.txt", timeout=60).read().decode().strip()
fmt = urllib.request.urlopen(BASE + "/latest/database_format_version.txt", timeout=60).read().decode().strip()
stem = "%s/%s/%s" % (BASE, fmt.rsplit(".", 1)[0], rel)
print("catalogue release %s, format %s" % (rel, fmt))

cat = rows(get(stem + "/ReferenceGeneCatalog.txt", "ReferenceGeneCatalog.txt"))
hier = rows(get(stem + "/ReferenceGeneHierarchy.txt", "ReferenceGeneHierarchy.txt"))
fam = rows(get(stem + "/fam.tsv", "fam.tsv"))
by_node = {r["node_id"]: r for r in hier}

# INVARIANT. A point mutation sits in no hierarchy. A failure here means this page is
# wrong, not that upstream drifted.
point = [r for r in cat if r["subtype"] == "POINT"]
check("every POINT row has an empty hierarchy_node",
      point and all(not r["hierarchy_node"] for r in point),
      "%d POINT rows" % len(point))

# INVARIANT. The hierarchy's `allele` column is a boolean flag; the catalogue's column of
# the same name is a gene name.
check("hierarchy allele column is boolean",
      {r["allele"] for r in hier} == {"0", "1"},
      str(sorted({r["allele"] for r in hier})))

# INVARIANT. fam.tsv is exactly the family (allele=0) subset, under a hashed header.
fam_key = list(fam[0])[0]
fams = {r[fam_key] for r in fam}
check("fam.tsv first column header is hashed", fam_key == "#node_id", fam_key)
check("fam.tsv == the allele=0 hierarchy subset",
      fams == {r["node_id"] for r in hier if r["allele"] == "0"},
      "%d rows" % len(fams))

# INVARIANT. A retired name resolves through `synonyms` and through nothing else.
direct = [r for r in cat if "blaKPC-1" in (r["allele"], r["gene_family"], r["hierarchy_node"])]
via_syn = [r for r in cat
           if "blaKPC-1" in [s.strip() for s in r["synonyms"].split(",") if s.strip()]]
check("blaKPC-1 is findable only through synonyms",
      not direct and len(via_syn) == 1 and via_syn[0]["allele"] == "blaKPC-2",
      "%d direct, %d via synonyms" % (len(direct), len(via_syn)))

# INVARIANT. The taxon is part of a point-mutation record, so one substitution is many
# rows, each with its own reference protein.
s83i = [r for r in cat if r["allele"] == "gyrA_S83I"]
check("gyrA_S83I is one row per taxon, each a distinct protein",
      len(s83i) > 1
      and len({r["whitelisted_taxa"] for r in s83i}) == len(s83i)
      and len({r["refseq_protein_accession"] for r in s83i}) == len(s83i),
      "%d rows, %d taxa" % (len(s83i), len({r["whitelisted_taxa"] for r in s83i})))

# INVARIANT. The best available key still ties. Stated as a bound, not an equality, so a
# curation round cannot fail it.
best = len({(r["refseq_protein_accession"], r["allele"], r["whitelisted_taxa"]) for r in cat})
check("no column tuple uniquely keys the catalogue", best < len(cat),
      "%d distinct of %d rows" % (best, len(cat)))

# OBSERVED, release 2026-10-29.1 of format 4.2.0, read 2026-12-31. A mismatch is drift to
# investigate, not a bug: NCBI curates this file continuously.
observed = {"rows": 11554, "columns": 25, "point": 1637, "hierarchy": 8786,
            "fam": 2280, "scope_plus": 1357, "susceptible": 26, "disrupt": 26,
            "synonym_rows": 473, "s83i": 10}
actual = {"rows": len(cat), "columns": len(cat[0]), "point": len(point),
          "hierarchy": len(hier), "fam": len(fams),
          "scope_plus": sum(1 for r in cat if r["scope"] == "plus"),
          "susceptible": sum(1 for r in cat if r["subtype"] == "AMR-SUSCEPTIBLE"),
          "disrupt": sum(1 for r in cat if r["subtype"] == "POINT_DISRUPT"),
          "synonym_rows": sum(1 for r in cat if r["synonyms"]), "s83i": len(s83i)}
if rel == "2026-10-29.1":
    for k, want in observed.items():
        if actual[k] != want:
            print("DRIFT %-12s expected %d, got %d" % (k, want, actual[k]))
    print("observed values checked against release 2026-10-29.1")
else:
    print("release has moved to %s; the observed counts are for 2026-10-29.1" % rel)
print("   counts now:", actual)

# --- half two: SNP clusters, release resolved from latest_snps/ -----------------------
page = urllib.request.urlopen(R + "/latest_snps/", timeout=90).read().decode("utf-8", "replace")
found = sorted(set(re.findall(r"(PDG\d+\.\d+)\.final\.descriptor\.xml", page)))
check("latest_snps/ names exactly one final descriptor", len(found) == 1, str(found))
pdg = found[0]
print("%s release %s" % (GROUP, pdg))

desc = urllib.request.urlopen(
    "%s/latest_snps/%s.final.descriptor.xml" % (R, pdg), timeout=90).read().decode()
check('the final descriptor says complete="1"', 'complete="1"' in desc)

cl = rows(get("%s/latest_snps/Clusters/%s.reference_target.cluster_list.tsv" % (R, pdg),
              "cluster_list.tsv"))
sizes = collections.Counter(r["PDS_acc"] for r in cl)
targets = collections.Counter(r["target_acc"] for r in cl)
bases = collections.defaultdict(set)
for r in cl:
    bases[r["PDS_acc"].split(".")[0]].add(r["PDS_acc"])

# INVARIANT. One target, one cluster; one PDS base, one version, within a release. And a
# cluster has at least two members, or it is not a cluster.
check("no target is in two clusters",
      all(v == 1 for v in targets.values()), "%d targets" % len(targets))
check("no PDS base appears at two versions",
      all(len(v) == 1 for v in bases.values()), "%d bases" % len(bases))
check("every cluster has at least two members",
      min(sizes.values()) >= 2, "min %d" % min(sizes.values()))

# INVARIANT. The accession must be versioned: the bare form is not a key.
bare = "%s/latest_snps/SNP_trees/%s.tar.gz" % (R, sizes.most_common(1)[0][0].split(".")[0])
try:
    urllib.request.urlopen(urllib.request.Request(bare, method="HEAD"), timeout=90)
    ok404 = False
except urllib.error.HTTPError as e:
    ok404 = e.code == 404
check("an unversioned PDS tree tarball is a clean 404", ok404)

# INVARIANT. Cluster membership is in no column of the isolate metadata, and the distance
# columns are not the ones the web browser displays.
req = urllib.request.Request("%s/latest_snps/Metadata/%s.metadata.tsv" % (R, pdg),
                             headers={"Range": "bytes=0-400000"})
with urllib.request.urlopen(req, timeout=120) as r:
    partial, code = r.read().decode("utf-8", "replace"), r.status
hdr = partial.split("\n", 1)[0].split("\t")
check("the metadata TSV is range-readable", code == 206, "HTTP %d" % code)
check("no metadata column carries a PDS value",
      not [c for c in hdr if "PDS" in c or "cluster" in c.lower()],
      "%d columns" % len(hdr))
check("the distance columns are minsame/mindiff",
      "minsame" in hdr and "mindiff" in hdr and "min_dist_same" not in hdr)

# OBSERVED, Listeria PDG000000001.5054 read 2026-12-31: 75,591 isolates in 6,990 clusters,
# sizes 2-3,413, median 3. The pipeline runs daily, so these move constantly.
print("   %s now: %d isolates in %d clusters, sizes %d-%d"
      % (pdg, len(cl), len(sizes), min(sizes.values()), max(sizes.values())))

print()
print("%d checks ran, %d failed" % (len(checks), len(failed)))
raise SystemExit(1 if failed or not checks else 0)
```

**Expect.** Every line prefixed `ok`, then `16 checks ran, 0 failed`, and exit
status 0. The count is printed rather than implied, and the block exits non-zero
if it performed no checks at all, so a run that fell through the invariants
cannot read as a pass. The two `observed` summaries print current counts and flag drift
without failing: on 2026-12-31 the catalogue was release `2026-10-29.1` with
11,554 rows, and *Listeria* release `PDG000000001.5054` held 75,591 isolates in
6,990 clusters with sizes 2 to 3,413 and a median of 3. **A `DRIFT` line or
moved counts mean NCBI curated the file or ran the pipeline, which it does
daily — investigate, do not treat as a failure.** A `FAIL` line is different:
every invariant above is a statement about how these files are structured, and
if one breaks, this page is wrong.

## Sources

- AMRFinderPlus database tree, `ftp.ncbi.nlm.nih.gov/pathogen/Antimicrobial_resistance/AMRFinderPlus/database/` — the Reference Gene Catalog, gene hierarchy, family table and point-mutation tables, with per-release `changes.txt`.
- Pathogen Detection Results tree, `ftp.ncbi.nlm.nih.gov/pathogen/Results/` — 128 organism groups, each with release descriptors, cluster lists, isolate metadata and SNP trees. `pathogen/ReadMe.txt` is the data dictionary; trust the file headers over its field table, which documents fields the metadata does not carry.
- NLM copyright and molecular data usage policy, `www.ncbi.nlm.nih.gov/home/about/policies/`.
- Reference Gene Catalog public domain notice, `raw.githubusercontent.com/ncbi/amr/master/LICENSE`.
- Feldgarden et al. 2019, PMID:31427293 — AMRFinder validation against genotype-phenotype correlations, the citation the notice requests.
- Feldgarden et al. 2021, PMID:34135355 — AMRFinderPlus and the Reference Gene Catalog.
- PMID:33561192 — closely related *Listeria monocytogenes* isolates without an apparent common source, on reading cluster membership as epidemiological evidence.
