---
name: gtdb
description: Look up bacterial and archaeal genomes in the Genome Taxonomy Database (GTDB, CC BY-SA 4.0) — a genome's GTDB versus NCBI lineage, its species representative and quality, its taxonomy across releases, and the genomes in a taxon — via the free GTDB API, or pin a release with its MD5-checked taxonomy files
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, microbiology, taxonomy, metagenomics, genomes]
covers: [gtdb, genome taxonomy database, bacterial taxonomy, archaeal taxonomy, gtdb taxonomy, ncbi taxonomy, species representative, species cluster, representative genome, bac120, ar53, gtdb release, r232, taxon history, placeholder names, checkm2, genome quality, gca accession, gcf accession, assembly accession, metagenome-assembled genome, mag, prokaryote taxonomy, phylogenomics, gtdb-tk, reclassification, microbial species]
papers: [PMID:30148503, PMID:32341564, PMID:34520557]
access: [open]
datasets: [https://gtdb-api.ecogenomic.org/genome/GCF_000005845.2/card, https://gtdb-api.ecogenomic.org/genome/GCF_000005845.2/taxon-history, "https://gtdb-api.ecogenomic.org/taxon/s__Escherichia%20coli/card", "https://gtdb-api.ecogenomic.org/taxon/s__Escherichia%20coli/genomes?sp_reps_only=false", "https://gtdb-api.ecogenomic.org/taxon/g__Escherichia/genomes?sp_reps_only=true", https://data.gtdb.ecogenomic.org/releases/latest/VERSION.txt, https://data.gtdb.ecogenomic.org/releases/release232/232.0/MD5SUM.txt, https://data.gtdb.ecogenomic.org/releases/release232/232.0/ar53_taxonomy_r232.tsv.gz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: GTDB API 2.28.1 serving release R232 (released Apr 15, 2026) and the R232 release files / Python 3.14.6 standard library / macOS
  executed: 5
  unverified: 0
---

# GTDB — the Genome Taxonomy Database

GTDB is a taxonomy for Bacteria and Archaea built from genome phylogeny rather than from the
names genomes were deposited under. Each release (R80 … R226, R232) places every qualifying
GenBank and RefSeq assembly into a species cluster with one **species representative** genome,
and gives each cluster a full seven-rank lineage (`d__` domain to `s__` species). Names that
have no validly published equivalent get placeholders such as `g__G047199095`. The database is
licensed **CC BY-SA 4.0** (commercial use allowed, with attribution and share-alike on
derivatives); the API and the release files answered without an account on 2026-12-13.

What GTDB adds next to the registry's neighbours:

- **A second, phylogeny-based lineage for the same genome.** `ncbi-datasets` and `ena` give the
  assembly and its NCBI taxonomy; GTDB tells you where that genome sits on the genome tree, and
  the two often differ. The API returns both side by side.
- **Species clusters and representatives.** One representative per species, so a census of
  diversity counts clusters, not deposited genomes.
- **Releases you can pin.** Every release has its own folder of taxonomy, metadata and trees
  with published MD5 sums, so an analysis can name exactly which taxonomy it used.
- `mgnify` assigns taxonomy to metagenomic reads and assemblies; GTDB is the reference many of
  those pipelines (GTDB-Tk) classify against.

## Terms of use

The Genome Taxonomy Database is licensed under the Creative Commons Attribution-ShareAlike 4.0
International License (GTDB's Licenses page). You may share and adapt it for any purpose,
including commercially, provided you give credit, link the licence and indicate changes, and
release adaptations of the data under the same licence. GTDB-Tk, the classification software,
is GPL-3.0 and is not covered here. The API's own description welcomes outside use and asks
that bulk needs go to the release files rather than scraping the API. Cite the papers under
Sources.

## The data model

- **Genome:** an NCBI assembly accession. GTDB files a genome under its GenBank accession
  (`GCA_…`) and also records its RefSeq name (`GCF_…`); asking the API for either returns the
  same card, with both in `genome.accession` and `genome.name`. In the release files the same
  genome appears as `RS_GCF_…` (RefSeq) or `GB_GCA_…` (GenBank only).
- **Lineage:** seven ranks, `d__;p__;c__;o__;f__;g__;s__`, each prefixed. A species name is two
  words after `s__` (`s__Escherichia coli`); suffixes such as `_A` mark split clusters
  (`s__Escherichia coli_A`), and placeholders use the representative's accession
  (`s__G047199095 sp047199095`).
- **Release:** `R232` in the API's taxon history, `v232` in `VERSION.txt`, `r232` in file names.
  Older point releases appear as `R86.2`. The API serves the current release only.
- **Domain files:** `bac120_*` for Bacteria (120 marker genes) and `ar53_*` for Archaea
  (53 markers).

Measured on 2026-12-13 (R232): the bacterial taxonomy file lists 878,998 genomes in 189,801
species and the archaeal file 22,343 genomes in 10,122 species.

**Releases move genomes.** *Escherichia coli* K-12 MG1655 (`GCF_000005845.2`) is
`s__Escherichia coli` in R207–R226 and `s__Escherichia flexneri` in R95–R202, and in R232 the
API and the R232 taxonomy file both place it in `s__G047199095 sp047199095`, a placeholder
species in the placeholder genus `g__G047199095` whose representative is `GCA_047199095.1`,
while NCBI still calls it *E. coli*. Never assume a lineage carries over between releases, and
record the release with every assignment.

## Look up genomes and taxa

Write the helper once (Python standard library only). It distinguishes three outcomes:
`NotFound` only when GTDB answers, well formed, that the genome or taxon does not exist; a
result; or `GTDBError` for anything else (HTTP errors, timeouts, a short or non-JSON body, a
card for a different genome, a lineage missing ranks). A failure is never reported as "not in
GTDB".

```bash
(set -o noclobber; cat > gtdb.py <<'PYEOF'
"""GTDB API and release files: small helpers that never turn a failure into 'nothing found'."""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

API = "https://gtdb-api.ecogenomic.org"
DATA = "https://data.gtdb.ecogenomic.org/releases"
UA = {"User-Agent": "heurekaskills-gtdb/1.0", "Accept": "application/json"}
ACC = re.compile(r"^GC[AF]_\d{9}\.\d+$")                   # NCBI assembly accession
RANKS = ("d", "p", "c", "o", "f", "g", "s")


class GTDBError(Exception):
    """The request failed or the answer was not the shape GTDB documents."""


class NotFound(GTDBError):
    """GTDB answered, well formed, that the genome or taxon does not exist."""


def _get(url, accept_json=True, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA if accept_json else {"User-Agent": UA["User-Agent"]})
            with urllib.request.urlopen(req, timeout=120) as r:
                body = r.read()
                if r.status != 200:
                    raise GTDBError(f"HTTP {r.status} for {url}")
                want = r.headers.get("Content-Length")
                if want is not None and len(body) != int(want):
                    raise GTDBError(f"short body for {url}: {len(body)} of {want} bytes")
                return body
        except urllib.error.HTTPError as e:
            body = e.read()
            if e.code in (400, 404) and accept_json:
                try:
                    detail = json.loads(body).get("detail")
                except (ValueError, AttributeError):
                    detail = None
                # The two not-found answers GTDB documents for its lookups (measured 2026-12-13).
                if isinstance(detail, str) and (detail == "Genome not found" or
                                                re.fullmatch(r"(The taxon \S.* does not exist\.|Taxon \S.* not found)", detail)):
                    raise NotFound(detail) from None
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 * (i + 1)); continue
            raise GTDBError(f"HTTP {e.code} for {url}: {body[:200]!r}") from None
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i < tries - 1:
                time.sleep(2 * (i + 1)); continue
            raise GTDBError(f"request failed for {url}: {e}") from None


def call(path):
    body = _get(f"{API}/{path}")
    try:
        return json.loads(body)
    except ValueError:
        raise GTDBError(f"non-JSON answer from {path}: {body[:120]!r}") from None


def _lineage(parts):
    """d__..;s__.. as a dict, checking every rank is present and in order."""
    if len(parts) != 7 or [p[:3] for p in parts] != [r + "__" for r in RANKS]:
        raise GTDBError(f"not a 7-rank GTDB lineage: {parts!r}")
    return dict(zip(RANKS, parts))


def genome(accession):
    """One genome's GTDB card: GTDB and NCBI lineage, species representative, quality."""
    if not ACC.match(accession):
        raise ValueError(f"not an NCBI assembly accession: {accession!r}")
    d = call(f"genome/{accession}/card")
    if not isinstance(d, dict) or not isinstance(d.get("genome"), dict):
        raise GTDBError(f"unexpected card shape for {accession}")
    g = d["genome"]
    # GTDB files a genome under its GenBank (GCA) accession and keeps the RefSeq name too;
    # asking for either form returns the same card. The number after GC[AF]_ must match.
    names = {g.get("accession"), g.get("name")}
    if accession not in names and accession[4:] not in {n[4:] for n in names if isinstance(n, str)}:
        raise GTDBError(f"asked for {accession}, card is for {names}")
    tax = d.get("metadataTaxonomy")
    if not isinstance(tax, dict):
        raise GTDBError(f"card for {accession} has no taxonomy block")
    keys = ("gtdbDomain", "gtdbPhylum", "gtdbClass", "gtdbOrder", "gtdbFamily", "gtdbGenus", "gtdbSpecies")
    if any(not isinstance(tax.get(k), str) for k in keys):
        raise GTDBError(f"card for {accession} is missing GTDB ranks")
    ncbi = tax.get("ncbi_taxonomy")
    rep = tax.get("gtdb_genome_representative")
    if not isinstance(rep, str) or not re.fullmatch(r"(RS|GB)_GC[AF]_\d{9}\.\d+", rep):
        raise GTDBError(f"card for {accession} has no species representative: {rep!r}")
    if not isinstance(tax.get("gtdb_representative"), bool):
        raise GTDBError(f"card for {accession} lacks a boolean gtdb_representative")
    q = d.get("metadata_gene") or {}
    return {
        "accession": accession,
        "gtdb_ids": sorted(n for n in names if isinstance(n, str)),
        "gtdb": _lineage([tax[k] for k in keys]),
        "ncbi": _lineage(ncbi.split(";")) if isinstance(ncbi, str) and ncbi.count(";") == 6 else ncbi,
        "is_species_rep": tax["gtdb_representative"],
        "species_rep": rep,
        "checkm2_completeness": q.get("checkm2_completeness"),
        "checkm2_contamination": q.get("checkm2_contamination"),
    }


def history(accession):
    """The genome's GTDB species in every release, newest first, e.g. R232, R226, ..."""
    genome(accession)          # an unknown accession gives [] here, so prove it exists first
    rows = call(f"genome/{accession}/taxon-history")
    if not isinstance(rows, list) or not rows:
        raise GTDBError(f"taxon-history for a known genome came back {rows!r}")
    out = []
    for r in rows:
        if not isinstance(r, dict) or not re.fullmatch(r"R\d+(\.\d+)?", str(r.get("release"))):
            raise GTDBError(f"bad taxon-history row {r!r}")
        out.append({"release": r["release"], **_lineage([r.get(k) or "" for k in RANKS])})
    return out


def taxon_genomes(taxon, reps_only=False):
    """Accessions of the genomes GTDB places in a taxon, e.g. 's__Escherichia coli'."""
    if not re.fullmatch(r"[dpcofgs]__\S.*", taxon):
        raise ValueError(f"not a GTDB taxon name: {taxon!r}")
    q = urllib.parse.quote(taxon, safe="")
    card = call(f"taxon/{q}/card")          # an unknown taxon gives [] below, so check it first
    n = card.get("nGenomes") if isinstance(card, dict) else None
    if type(n) is not int or n < 1:
        raise GTDBError(f"unexpected card for {taxon}: {card!r}")
    rows = call(f"taxon/{q}/genomes?sp_reps_only={'true' if reps_only else 'false'}")
    if not isinstance(rows, list) or not all(isinstance(a, str) and ACC.match(a) for a in rows):
        raise GTDBError(f"unexpected genome list for {taxon}")
    if len(set(rows)) != len(rows):
        raise GTDBError(f"duplicate accessions in {taxon}")
    if not rows or (not reps_only and len(rows) != n) or len(rows) > n:
        raise GTDBError(f"{taxon}: got {len(rows)} genomes, card says {n}")
    return rows


def latest_release():
    """'232' and its date, from GTDB's own VERSION.txt for the 'latest' folder."""
    txt = _get(f"{DATA}/latest/VERSION.txt", accept_json=False).decode("utf-8", "strict")
    m = re.match(r"v(\d+)\s+Released (.+?)\s*$", txt.strip(), re.S)
    if not m:
        raise GTDBError(f"unexpected VERSION.txt: {txt[:80]!r}")
    return m.group(1), m.group(2).strip()


def _md5sums(release):
    url = f"{DATA}/release{release}/{release}.0/MD5SUM.txt"
    sums = {}
    for line in _get(url, accept_json=False).decode("utf-8", "strict").splitlines():
        parts = line.split()
        if len(parts) == 2 and re.fullmatch(r"[0-9a-f]{32}", parts[0]):
            sums[parts[1].lstrip("./")] = parts[0]
    if not sums:
        raise GTDBError(f"no checksums in {url}")
    return sums


def taxonomy_file(release, domain="bac120", folder="gtdb_cache"):
    """Download (or reuse) a release's taxonomy TSV, checked against GTDB's published MD5."""
    if domain not in ("bac120", "ar53"):
        raise ValueError("domain is bac120 or ar53")
    name = f"{domain}_taxonomy_r{release}.tsv.gz"
    want = _md5sums(release).get(name)
    if want is None:
        raise GTDBError(f"{name} is not listed in release {release}'s MD5SUM.txt")
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, name)
    if os.path.exists(path):
        if hashlib.md5(open(path, "rb").read()).hexdigest() == want:
            return path
        os.remove(path)                      # corrupt or stale: fetch it again
    body = _get(f"{DATA}/release{release}/{release}.0/{name}", accept_json=False)
    if hashlib.md5(body).hexdigest() != want:
        raise GTDBError(f"{name}: MD5 mismatch with release {release}'s MD5SUM.txt")
    fd, tmp = tempfile.mkstemp(dir=folder, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(body)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise
    return path


def read_taxonomy(path):
    """{'RS_GCF_...': {'d': 'd__Bacteria', ..., 's': 's__...'}} from a release taxonomy TSV."""
    out = {}
    try:
        rows = gzip.open(path, "rt", encoding="utf-8", newline="").read().splitlines()
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise GTDBError(f"{path} is not a readable gzip TSV: {e}") from None
    for n, line in enumerate(rows, 1):
        line = line.rstrip("\r\n")
        parts = line.split("\t")
        if len(parts) != 2 or not re.fullmatch(r"(RS|GB)_GC[AF]_\d{9}\.\d+", parts[0]):
            raise GTDBError(f"{path} line {n}: not 'RS_/GB_accession<TAB>lineage'")
        if parts[0] in out:
            raise GTDBError(f"{path} line {n}: {parts[0]} appears twice")
        out[parts[0]] = _lineage(parts[1].split(";"))
    if not out:
        raise GTDBError(f"{path} has no rows")
    return out
PYEOF
) && python3 -c "import gtdb; print('gtdb.py ready')"
```

Two API behaviours the helper works around, both measured on 2026-12-13:

- `genome/{accession}/taxon-history` answers an unknown accession with `200 []`, and
  `taxon/{name}/genomes` answers an unknown taxon with `200 []`. Only the card endpoints say
  "not found" (`404 Genome not found`, `400 Taxon … not found`). So `history()` and
  `taxon_genomes()` check the card first, and `taxon_genomes()` compares the list's length with
  the card's `nGenomes`.
- `species/search/{species}` returned `400 No genomes found for species s__Escherichia coli`
  for a species with 36,408 genomes. The helper does not use it.

A genome's card — both lineages, its species representative, its CheckM2 quality — and where
GTDB has placed it in every release:

```python
import gtdb

g = gtdb.genome("GCF_000005845.2")          # E. coli K-12 MG1655
print(g["gtdb_ids"])
print("GTDB:", ";".join(g["gtdb"].values()))
print("NCBI:", ";".join(g["ncbi"].values()))
print("species rep:", g["species_rep"], "| this genome is the rep:", g["is_species_rep"])
print("CheckM2 completeness / contamination:", g["checkm2_completeness"], g["checkm2_contamination"])
for row in gtdb.history("GCF_000005845.2"):
    print(row["release"], row["g"], row["s"])
```

Output on 2026-12-13:

```text
['GCA_000005845.2', 'GCF_000005845.2']
GTDB: d__Bacteria;p__Pseudomonadota;c__Gammaproteobacteria;o__Enterobacterales;f__Enterobacteriaceae;g__G047199095;s__G047199095 sp047199095
NCBI: d__Bacteria;p__Pseudomonadota;c__Gammaproteobacteria;o__Enterobacterales;f__Enterobacteriaceae;g__Escherichia;s__Escherichia coli
species rep: GB_GCA_047199095.1 | this genome is the rep: False
CheckM2 completeness / contamination: 100.0 0.13
R232 g__G047199095 s__G047199095 sp047199095
R226 g__Escherichia s__Escherichia coli
R220 g__Escherichia s__Escherichia coli
R214 g__Escherichia s__Escherichia coli
R207 g__Escherichia s__Escherichia coli
R202 g__Escherichia s__Escherichia flexneri
R95 g__Escherichia s__Escherichia flexneri
R89 g__Escherichia s__Escherichia flexneri
R86.2 g__Escherichia s__Escherichia coli
R83 g__Escherichia s__Escherichia coli
R80 g__Escherichia s__Escherichia coli
```

The genomes in a taxon — every genome, or species representatives only:

```python
import gtdb

ecoli = gtdb.taxon_genomes("s__Escherichia coli")
reps = gtdb.taxon_genomes("g__Escherichia", reps_only=True)
print(len(ecoli), "genomes in s__Escherichia coli; first:", ecoli[:3])
print(len(reps), "species representatives in g__Escherichia")
try:
    gtdb.taxon_genomes("s__Escherichia flexneri")
except gtdb.NotFound as e:
    print("not in the current release:", e)
```

Output on 2026-12-13:

```text
36408 genomes in s__Escherichia coli; first: ['GCA_000155005.1', 'GCA_000165655.2', 'GCA_000167895.4']
13 species representatives in g__Escherichia
not in the current release: Taxon s__Escherichia flexneri not found
```

The API answers for the current release only; a taxon that existed in an older release is
`NotFound` here. Use the release files for anything older.

## Get the files

Each release has a folder under `https://data.gtdb.ecogenomic.org/releases/release<N>/<N>.0/`
with an `MD5SUM.txt`. The taxonomy files are small; the metadata tables and trees are larger.
Sizes for R232, measured 2026-12-13:

| File | Size | Contents |
|---|---|---|
| `bac120_taxonomy_r232.tsv.gz` | 9.9 MB | accession → 7-rank lineage, Bacteria |
| `ar53_taxonomy_r232.tsv.gz` | 0.3 MB | accession → 7-rank lineage, Archaea |
| `bac120_metadata_r232.tsv.gz`, `ar53_metadata_r232.tsv.gz` | larger | per-genome metadata (quality, NCBI fields, representative) |
| `bac120_r232.tree`, `ar53_r232.tree` | larger | reference trees (Newick) |

`taxonomy_file()` downloads a taxonomy file, checks it against the release's own `MD5SUM.txt`,
and writes it to a temporary file before moving it into place; a cached copy is reused only if
its MD5 still matches, and is fetched again otherwise. Always pass the release explicitly, and
never mix files, or file and API answers, from different releases.

```python
import gtdb

release, released = gtdb.latest_release()
path = gtdb.taxonomy_file(release, "bac120")       # 9.9 MB, MD5-checked
tax = gtdb.read_taxonomy(path)
print(f"R{release} ({released}):", len(tax), "bacterial genomes,",
      len({v['s'] for v in tax.values()}), "species")
print("RS_GCF_000005845.2 ->", tax["RS_GCF_000005845.2"]["s"])
```

Output on 2026-12-13:

```text
R232 (Apr 15, 2026): 878998 bacterial genomes, 189801 species
RS_GCF_000005845.2 -> s__G047199095 sp047199095
```

## Joining to other skills

Join on assembly accessions, never on species names: GTDB and NCBI names differ for the same
genome, and GTDB names change between releases. Strip the `RS_`/`GB_` prefix from file
accessions before joining to `ncbi-datasets` or `ena`, and remember that GTDB keys a genome by
its GenBank `GCA_` accession even when you asked with `GCF_` (the number after the prefix is
the same). Store the GTDB release next to every lineage you keep.

## Try it

**Data:** the live GTDB API and the R232 archaeal taxonomy file (CC BY-SA 4.0): *E. coli* K-12
MG1655 (`GCF_000005845.2` / `GCA_000005845.2`), `s__Escherichia coli`, `g__Escherichia`, and
names that do not exist. **Run:** the block writes its own copy of the helper in a fresh
directory and checks it, live and against stubbed failures. **Expect:** the checks are
invariants that hold across releases; the printed counts are observed values, and a change
there is drift, not failure.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > gtdb.py <<'PYEOF'
"""GTDB API and release files: small helpers that never turn a failure into 'nothing found'."""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

API = "https://gtdb-api.ecogenomic.org"
DATA = "https://data.gtdb.ecogenomic.org/releases"
UA = {"User-Agent": "heurekaskills-gtdb/1.0", "Accept": "application/json"}
ACC = re.compile(r"^GC[AF]_\d{9}\.\d+$")                   # NCBI assembly accession
RANKS = ("d", "p", "c", "o", "f", "g", "s")


class GTDBError(Exception):
    """The request failed or the answer was not the shape GTDB documents."""


class NotFound(GTDBError):
    """GTDB answered, well formed, that the genome or taxon does not exist."""


def _get(url, accept_json=True, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA if accept_json else {"User-Agent": UA["User-Agent"]})
            with urllib.request.urlopen(req, timeout=120) as r:
                body = r.read()
                if r.status != 200:
                    raise GTDBError(f"HTTP {r.status} for {url}")
                want = r.headers.get("Content-Length")
                if want is not None and len(body) != int(want):
                    raise GTDBError(f"short body for {url}: {len(body)} of {want} bytes")
                return body
        except urllib.error.HTTPError as e:
            body = e.read()
            if e.code in (400, 404) and accept_json:
                try:
                    detail = json.loads(body).get("detail")
                except (ValueError, AttributeError):
                    detail = None
                # The two not-found answers GTDB documents for its lookups (measured 2026-12-13).
                if isinstance(detail, str) and (detail == "Genome not found" or
                                                re.fullmatch(r"(The taxon \S.* does not exist\.|Taxon \S.* not found)", detail)):
                    raise NotFound(detail) from None
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 * (i + 1)); continue
            raise GTDBError(f"HTTP {e.code} for {url}: {body[:200]!r}") from None
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i < tries - 1:
                time.sleep(2 * (i + 1)); continue
            raise GTDBError(f"request failed for {url}: {e}") from None


def call(path):
    body = _get(f"{API}/{path}")
    try:
        return json.loads(body)
    except ValueError:
        raise GTDBError(f"non-JSON answer from {path}: {body[:120]!r}") from None


def _lineage(parts):
    """d__..;s__.. as a dict, checking every rank is present and in order."""
    if len(parts) != 7 or [p[:3] for p in parts] != [r + "__" for r in RANKS]:
        raise GTDBError(f"not a 7-rank GTDB lineage: {parts!r}")
    return dict(zip(RANKS, parts))


def genome(accession):
    """One genome's GTDB card: GTDB and NCBI lineage, species representative, quality."""
    if not ACC.match(accession):
        raise ValueError(f"not an NCBI assembly accession: {accession!r}")
    d = call(f"genome/{accession}/card")
    if not isinstance(d, dict) or not isinstance(d.get("genome"), dict):
        raise GTDBError(f"unexpected card shape for {accession}")
    g = d["genome"]
    # GTDB files a genome under its GenBank (GCA) accession and keeps the RefSeq name too;
    # asking for either form returns the same card. The number after GC[AF]_ must match.
    names = {g.get("accession"), g.get("name")}
    if accession not in names and accession[4:] not in {n[4:] for n in names if isinstance(n, str)}:
        raise GTDBError(f"asked for {accession}, card is for {names}")
    tax = d.get("metadataTaxonomy")
    if not isinstance(tax, dict):
        raise GTDBError(f"card for {accession} has no taxonomy block")
    keys = ("gtdbDomain", "gtdbPhylum", "gtdbClass", "gtdbOrder", "gtdbFamily", "gtdbGenus", "gtdbSpecies")
    if any(not isinstance(tax.get(k), str) for k in keys):
        raise GTDBError(f"card for {accession} is missing GTDB ranks")
    ncbi = tax.get("ncbi_taxonomy")
    rep = tax.get("gtdb_genome_representative")
    if not isinstance(rep, str) or not re.fullmatch(r"(RS|GB)_GC[AF]_\d{9}\.\d+", rep):
        raise GTDBError(f"card for {accession} has no species representative: {rep!r}")
    if not isinstance(tax.get("gtdb_representative"), bool):
        raise GTDBError(f"card for {accession} lacks a boolean gtdb_representative")
    q = d.get("metadata_gene") or {}
    return {
        "accession": accession,
        "gtdb_ids": sorted(n for n in names if isinstance(n, str)),
        "gtdb": _lineage([tax[k] for k in keys]),
        "ncbi": _lineage(ncbi.split(";")) if isinstance(ncbi, str) and ncbi.count(";") == 6 else ncbi,
        "is_species_rep": tax["gtdb_representative"],
        "species_rep": rep,
        "checkm2_completeness": q.get("checkm2_completeness"),
        "checkm2_contamination": q.get("checkm2_contamination"),
    }


def history(accession):
    """The genome's GTDB species in every release, newest first, e.g. R232, R226, ..."""
    genome(accession)          # an unknown accession gives [] here, so prove it exists first
    rows = call(f"genome/{accession}/taxon-history")
    if not isinstance(rows, list) or not rows:
        raise GTDBError(f"taxon-history for a known genome came back {rows!r}")
    out = []
    for r in rows:
        if not isinstance(r, dict) or not re.fullmatch(r"R\d+(\.\d+)?", str(r.get("release"))):
            raise GTDBError(f"bad taxon-history row {r!r}")
        out.append({"release": r["release"], **_lineage([r.get(k) or "" for k in RANKS])})
    return out


def taxon_genomes(taxon, reps_only=False):
    """Accessions of the genomes GTDB places in a taxon, e.g. 's__Escherichia coli'."""
    if not re.fullmatch(r"[dpcofgs]__\S.*", taxon):
        raise ValueError(f"not a GTDB taxon name: {taxon!r}")
    q = urllib.parse.quote(taxon, safe="")
    card = call(f"taxon/{q}/card")          # an unknown taxon gives [] below, so check it first
    n = card.get("nGenomes") if isinstance(card, dict) else None
    if type(n) is not int or n < 1:
        raise GTDBError(f"unexpected card for {taxon}: {card!r}")
    rows = call(f"taxon/{q}/genomes?sp_reps_only={'true' if reps_only else 'false'}")
    if not isinstance(rows, list) or not all(isinstance(a, str) and ACC.match(a) for a in rows):
        raise GTDBError(f"unexpected genome list for {taxon}")
    if len(set(rows)) != len(rows):
        raise GTDBError(f"duplicate accessions in {taxon}")
    if not rows or (not reps_only and len(rows) != n) or len(rows) > n:
        raise GTDBError(f"{taxon}: got {len(rows)} genomes, card says {n}")
    return rows


def latest_release():
    """'232' and its date, from GTDB's own VERSION.txt for the 'latest' folder."""
    txt = _get(f"{DATA}/latest/VERSION.txt", accept_json=False).decode("utf-8", "strict")
    m = re.match(r"v(\d+)\s+Released (.+?)\s*$", txt.strip(), re.S)
    if not m:
        raise GTDBError(f"unexpected VERSION.txt: {txt[:80]!r}")
    return m.group(1), m.group(2).strip()


def _md5sums(release):
    url = f"{DATA}/release{release}/{release}.0/MD5SUM.txt"
    sums = {}
    for line in _get(url, accept_json=False).decode("utf-8", "strict").splitlines():
        parts = line.split()
        if len(parts) == 2 and re.fullmatch(r"[0-9a-f]{32}", parts[0]):
            sums[parts[1].lstrip("./")] = parts[0]
    if not sums:
        raise GTDBError(f"no checksums in {url}")
    return sums


def taxonomy_file(release, domain="bac120", folder="gtdb_cache"):
    """Download (or reuse) a release's taxonomy TSV, checked against GTDB's published MD5."""
    if domain not in ("bac120", "ar53"):
        raise ValueError("domain is bac120 or ar53")
    name = f"{domain}_taxonomy_r{release}.tsv.gz"
    want = _md5sums(release).get(name)
    if want is None:
        raise GTDBError(f"{name} is not listed in release {release}'s MD5SUM.txt")
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, name)
    if os.path.exists(path):
        if hashlib.md5(open(path, "rb").read()).hexdigest() == want:
            return path
        os.remove(path)                      # corrupt or stale: fetch it again
    body = _get(f"{DATA}/release{release}/{release}.0/{name}", accept_json=False)
    if hashlib.md5(body).hexdigest() != want:
        raise GTDBError(f"{name}: MD5 mismatch with release {release}'s MD5SUM.txt")
    fd, tmp = tempfile.mkstemp(dir=folder, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(body)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise
    return path


def read_taxonomy(path):
    """{'RS_GCF_...': {'d': 'd__Bacteria', ..., 's': 's__...'}} from a release taxonomy TSV."""
    out = {}
    try:
        rows = gzip.open(path, "rt", encoding="utf-8", newline="").read().splitlines()
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise GTDBError(f"{path} is not a readable gzip TSV: {e}") from None
    for n, line in enumerate(rows, 1):
        line = line.rstrip("\r\n")
        parts = line.split("\t")
        if len(parts) != 2 or not re.fullmatch(r"(RS|GB)_GC[AF]_\d{9}\.\d+", parts[0]):
            raise GTDBError(f"{path} line {n}: not 'RS_/GB_accession<TAB>lineage'")
        if parts[0] in out:
            raise GTDBError(f"{path} line {n}: {parts[0]} appears twice")
        out[parts[0]] = _lineage(parts[1].split(";"))
    if not out:
        raise GTDBError(f"{path} has no rows")
    return out
PYEOF
cat > checks.py <<'PYEOF'
import gtdb, hashlib, io, json, os, urllib.error, urllib.request

ok = lambda m: print("ok  ", m)
K12_GCF, K12_GCA = "GCF_000005845.2", "GCA_000005845.2"

# 1. Release: the API and the 'latest' release folder name the same release.
rel, date = gtdb.latest_release()
hist = gtdb.history(K12_GCF)
if hist[0]["release"] != f"R{rel}":
    raise SystemExit(f"API newest release {hist[0]['release']} != latest files v{rel}")
ok(f"API and files both on R{rel} ({date})")

# 2. Identity: GCF and GCA forms give one card, carrying both names.
a, b = gtdb.genome(K12_GCF), gtdb.genome(K12_GCA)
if a["gtdb"] != b["gtdb"] or a["gtdb_ids"] != [K12_GCA, K12_GCF]:
    raise SystemExit(f"GCF/GCA cards differ: {a['gtdb_ids']} {b['gtdb_ids']}")
if a["ncbi"]["s"] != "s__Escherichia coli" or a["gtdb"]["d"] != "d__Bacteria":
    raise SystemExit(f"unexpected lineage for K-12: {a['ncbi']} {a['gtdb']}")
ok("GCF_000005845.2 and GCA_000005845.2 return the same card; NCBI says s__Escherichia coli")

# 3. History reaches back to R80 and every row is a full lineage.
rels = [r["release"] for r in hist]
if rels[-1] != "R80" or len(set(rels)) != len(rels):
    raise SystemExit(f"history releases {rels}")
ok(f"K-12 has {len(rels)} releases of history, {rels[0]} back to {rels[-1]}")

# 4. Taxon lists: full list length equals the taxon card's count; reps are a subset.
allg = gtdb.taxon_genomes("s__Escherichia coli")
reps = gtdb.taxon_genomes("g__Escherichia", reps_only=True)
if len(allg) < 1000 or not reps or len(reps) >= len(gtdb.taxon_genomes("g__Escherichia")):
    raise SystemExit(f"taxon list sizes off: {len(allg)} {len(reps)}")
ok(f"s__Escherichia coli lists {len(allg)} genomes; g__Escherichia has {len(reps)} species representatives")

# 5. Not found is NotFound, for genomes and taxa alike.
for fn, arg in ((gtdb.genome, "GCF_999999999.1"), (gtdb.taxon_genomes, "g__NoSuchGenusXyz")):
    try:
        fn(arg); raise SystemExit(f"{arg} did not raise")
    except gtdb.NotFound:
        pass
try:
    gtdb.history("GCF_999999999.1"); raise SystemExit("history of an unknown genome did not raise")
except gtdb.NotFound:
    pass
ok("unknown genome, its history, and an unknown taxon raise NotFound")

# 6. Release file: MD5-checked, every row a 7-rank lineage, and it agrees with the API.
path = gtdb.taxonomy_file(rel, "ar53")
tax = gtdb.read_taxonomy(path)
some = next(k for k in tax if k.startswith("RS_"))
api = gtdb.genome(some[3:])
if api["gtdb"] != tax[some]:
    raise SystemExit(f"file and API disagree for {some}: {tax[some]} vs {api['gtdb']}")
ok(f"ar53_taxonomy_r{rel}: {len(tax)} genomes; {some} matches the API lineage")

# 7. A corrupt cached file is fetched again, not used.
with open(path, "r+b") as f:
    f.seek(100); f.write(b"\x00\x00\x00\x00")
gtdb.taxonomy_file(rel, "ar53")
if gtdb.read_taxonomy(path) != tax:
    raise SystemExit("corrupt cache was used")
ok("corrupted cache file was replaced by a verified download")

# 8. Failures never look like 'not found' (stubbed responses). Stubbed cards start from the
#    real K-12 card and break one thing each, so each case tests exactly one guard.
real_card = gtdb.call(f"genome/{K12_GCF}/card")
def card_with(**change):
    c = json.loads(json.dumps(real_card))
    for k, v in change.items():
        if k == "genome": c["genome"] = v
        else: c["metadataTaxonomy"][k] = v
    return Resp(json.dumps(c).encode())
class Resp(io.BytesIO):
    def __init__(self, body, status=200, length=True):
        super().__init__(body); self.status = status
        self.headers = {"Content-Length": str(len(body))} if length else {}
    def __enter__(self): return self
    def __exit__(self, *a): return False
real = urllib.request.urlopen
def stub(answer):
    def f(req, timeout=None):
        if isinstance(answer, Exception): raise answer
        return answer
    urllib.request.urlopen = f
def err(code, body):
    return urllib.error.HTTPError("u", code, "x", {}, io.BytesIO(body))
cases = [
    ("HTTP 503", err(503, b"busy"), gtdb.genome, K12_GCF),
    ("HTTP 404 with an HTML page", err(404, b"<html>404</html>"), gtdb.genome, K12_GCF),
    ("non-JSON 200", Resp(b"<html>maintenance</html>"), gtdb.genome, K12_GCF),
    ("card for another genome", card_with(genome={"accession": "GCA_000000001.1", "name": "GCF_000000001.1"}), gtdb.genome, K12_GCF),
    ("card missing its genus", card_with(gtdbGenus=None), gtdb.genome, K12_GCF),
    ("card with a 6-rank-style genus", card_with(gtdbGenus="Escherichia"), gtdb.genome, K12_GCF),
    ("non-JSON body from call()", Resp(b"<html>maintenance</html>"), gtdb.call, "meta/version"),
    ("malformed VERSION.txt", Resp(b"not a version"), gtdb.latest_release, None),
]
for label, answer, fn, arg in cases:
    stub(answer)
    try:
        fn(arg) if arg else fn()
        raise SystemExit(f"{label}: no error")
    except gtdb.NotFound:
        raise SystemExit(f"{label}: read as NotFound")
    except gtdb.GTDBError:
        pass
    finally:
        urllib.request.urlopen = real
ok(f"{len(cases)} stubbed failures raise GTDBError, never NotFound")

# Control: the unmodified real card passes, so the stubs above fail for their one change.
stub(card_with())
try:
    if gtdb.genome(K12_GCF)["gtdb_ids"] != [K12_GCA, K12_GCF]:
        raise SystemExit("control card misread")
finally:
    urllib.request.urlopen = real
ok("the unmodified card, served through the same stub, passes")

# 9. A truncated download (Content-Length larger than the body) is refused.
class Short(Resp):
    def __init__(self, body): super().__init__(body); self.headers = {"Content-Length": str(len(body) + 10)}
stub(Short(b"v232\n\nReleased Apr 15, 2026"))
try:
    gtdb.latest_release(); raise SystemExit("short body accepted")
except gtdb.NotFound:
    raise SystemExit("short body read as NotFound")
except gtdb.GTDBError:
    pass
finally:
    urllib.request.urlopen = real
ok("a body shorter than its Content-Length is refused")
# 10. A taxon list shorter than the taxon card's count is refused.
seq = iter([Resp(json.dumps({"nGenomes": 3, "rank": "Genus"}).encode()),
            Resp(json.dumps(["GCA_000000001.1", "GCA_000000002.1"]).encode())])
urllib.request.urlopen = lambda req, timeout=None: next(seq)
try:
    gtdb.taxon_genomes("g__Example"); raise SystemExit("short taxon list accepted")
except gtdb.GTDBError:
    pass
finally:
    urllib.request.urlopen = real
ok("a genome list shorter than the taxon's count is refused")

# 11. A taxonomy file with a repeated genome or a 6-rank lineage is refused.
import gzip
for label, rows in (("repeat", ["RS_GCF_000000001.1\td__A;p__B;c__C;o__D;f__E;g__F;s__F g"] * 2),
                    ("6 ranks", ["RS_GCF_000000001.1\td__A;p__B;c__C;o__D;f__E;g__F"])):
    with gzip.open("bad.tsv.gz", "wt") as f:
        f.write("\n".join(rows) + "\n")
    try:
        gtdb.read_taxonomy("bad.tsv.gz"); raise SystemExit(f"{label} accepted")
    except gtdb.GTDBError:
        pass
ok("a taxonomy file with a repeated genome or a short lineage is refused")
print("all checks passed")
PYEOF
PYTHONDONTWRITEBYTECODE=1 python3 -B checks.py
```

Output on 2026-12-13:

```text
ok   API and files both on R232 (Apr 15, 2026)
ok   GCF_000005845.2 and GCA_000005845.2 return the same card; NCBI says s__Escherichia coli
ok   K-12 has 11 releases of history, R232 back to R80
ok   s__Escherichia coli lists 36408 genomes; g__Escherichia has 13 species representatives
ok   unknown genome, its history, and an unknown taxon raise NotFound
ok   ar53_taxonomy_r232: 22343 genomes; RS_GCF_964307495.1 matches the API lineage
ok   corrupted cache file was replaced by a verified download
ok   8 stubbed failures raise GTDBError, never NotFound
ok   the unmodified card, served through the same stub, passes
ok   a body shorter than its Content-Length is refused
ok   a genome list shorter than the taxon's count is refused
ok   a taxonomy file with a repeated genome or a short lineage is refused
all checks passed
```

## Sources

- GTDB: https://gtdb.ecogenomic.org/ — Licenses: https://gtdb.ecogenomic.org/licenses
- GTDB API (OpenAPI docs): https://gtdb-api.ecogenomic.org/docs
- Release files: https://data.gtdb.ecogenomic.org/releases/
- Parks DH, et al. A standardized bacterial taxonomy based on genome phylogeny substantially
  revises the tree of life. Nat Biotechnol 2018;36:996–1004 (PMID 30148503)
- Parks DH, et al. A complete domain-to-species taxonomy for Bacteria and Archaea.
  Nat Biotechnol 2020;38:1079–1086 (PMID 32341564)
- Parks DH, et al. GTDB: an ongoing census of bacterial and archaeal diversity through a
  phylogenetically consistent, rank normalized and complete genome-based taxonomy.
  Nucleic Acids Res 2022;50:D785–D794 (PMID 34520557)
