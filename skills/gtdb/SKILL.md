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
datasets: [https://gtdb-api.ecogenomic.org/genome/GCF_000005845.2/card, https://gtdb-api.ecogenomic.org/genome/GCA_000005845.2/card, https://gtdb-api.ecogenomic.org/genome/GCF_000005845.2/taxon-history, https://gtdb-api.ecogenomic.org/genome/GCF_000011585.1/card, https://gtdb-api.ecogenomic.org/genome/GCF_000011585.1/taxon-history, "https://gtdb-api.ecogenomic.org/taxon/s__Escherichia%20coli/card", "https://gtdb-api.ecogenomic.org/taxon/s__Escherichia%20coli/genomes?sp_reps_only=false", "https://gtdb-api.ecogenomic.org/taxon/s__Escherichia%20coli/genomes?sp_reps_only=true", https://gtdb-api.ecogenomic.org/taxon/g__Escherichia/card, "https://gtdb-api.ecogenomic.org/taxon/g__Escherichia/genomes?sp_reps_only=false", "https://gtdb-api.ecogenomic.org/taxon/g__Escherichia/genomes?sp_reps_only=true", https://data.gtdb.ecogenomic.org/releases/latest/VERSION.txt, https://data.gtdb.ecogenomic.org/releases/release232/232.0/MD5SUM.txt, https://data.gtdb.ecogenomic.org/releases/release232/232.0/ar53_taxonomy_r232.tsv.gz, https://data.gtdb.ecogenomic.org/releases/release232/232.0/bac120_taxonomy_r232.tsv.gz]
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
licensed **CC BY-SA 4.0** (commercial use allowed, with attribution; adapted data you share
must carry the same licence); the API and the release files answered without an account on 2026-12-13.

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
including commercially, provided you give credit, link the licence and indicate changes. The
ShareAlike condition applies when you share adapted material: anything you distribute that is
built from GTDB data must be licensed under CC BY-SA 4.0 too. Adapting it for your own use
carries no such condition. GTDB-Tk, the classification software,
is GPL-3.0 and is not covered here. The API's own description welcomes outside use and asks
that bulk needs go to the release files rather than scraping the API. Cite the papers under
Sources.

## The data model

- **Genome:** an NCBI assembly accession. A card names the genome explicitly:
  `genome.accession` is its GenBank id (`GCA_…`) and `genome.name` its RefSeq id (`GCF_…`), or
  the GCA id again when it has no RefSeq record. Asking for either id returns the same card;
  the helper requires the id you asked for to appear there exactly, version included, and
  never infers a GCA/GCF pair from the digits. In the release files a genome appears as
  `RS_GCF_…` (RefSeq) or `GB_GCA_…` (GenBank only).
- **Lineage:** seven ranks, `d__;p__;c__;o__;f__;g__;s__`, each prefixed. A species name is two
  words after `s__` (`s__Escherichia coli`); suffixes such as `_A` mark split clusters
  (`s__Escherichia coli_A`), and placeholders use the representative's accession
  (`s__G047199095 sp047199095`).
- **Release:** `R232` in the API's taxon history, `v232` in `VERSION.txt`, `r232` in file names.
  Older point releases appear as `R86.2`, whose files live in `release86/86.2/`. The API
  serves the current release only.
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
`NotFound` only when the card endpoint answers that the very id you asked for does not exist
(`404 Genome not found`, or `400 Taxon <your taxon> not found`); a result; or `GTDBError` for anything else (HTTP errors, timeouts, a short or non-JSON body, a
card for a different genome, a lineage missing or blank at any rank, a quality block that is
not there). A failure is never reported as "not in GTDB". `history()` also checks that the
card and the newest history row agree (rows are sorted by release number, not response order),
so the two answers come from one release, and returns that card with the rows.
`taxon_genomes()` reads the taxon card again after fetching the list and refuses the result if
it changed. During a GTDB release rollover the API's endpoints can briefly disagree; re-run if
a consistency check fails.

```bash
(set -o noclobber; cat > gtdb.py <<'PYEOF'
"""GTDB API and release files: small helpers that never turn a failure into 'nothing found'."""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

API = "https://gtdb-api.ecogenomic.org"
DATA = "https://data.gtdb.ecogenomic.org/releases"
UA = "heurekaskills-gtdb/1.0"
ACC = re.compile(r"^GC[AF]_\d{9}\.\d+$")                   # NCBI assembly accession
RANKS = ("d", "p", "c", "o", "f", "g", "s")
RANK_NAMES = dict(zip(RANKS, ("Domain", "Phylum", "Class", "Order", "Family", "Genus", "Species")))


class GTDBError(Exception):
    """The request failed or the answer was not the shape GTDB documents."""


class NotFound(GTDBError):
    """GTDB answered, well formed, that the genome or taxon you asked about does not exist."""


def _get(url, not_found=(), tries=3):
    """Body of a 200 answer. `not_found` lists the exact error details that mean 'no such id'
    for this request; any other non-200 answer is a GTDBError."""
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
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
            if e.code in (400, 404) and not_found:
                try:
                    detail = json.loads(body).get("detail")
                except (ValueError, AttributeError):
                    detail = None
                if detail in not_found:
                    raise NotFound(detail) from None
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 * (i + 1)); continue
            raise GTDBError(f"HTTP {e.code} for {url}: {body[:200]!r}") from None
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i < tries - 1:
                time.sleep(2 * (i + 1)); continue
            raise GTDBError(f"request failed for {url}: {e}") from None


def call(path, not_found=()):
    body = _get(f"{API}/{path}", not_found)
    try:
        return json.loads(body)
    except ValueError:
        raise GTDBError(f"non-JSON answer from {path}: {body[:120]!r}") from None


def _lineage(parts, blanks_ok=False):
    """A 7-rank lineage as {'d': ..., 's': ...}. GTDB names every rank; NCBI may leave ranks
    blank ('g__'), which become None when blanks_ok."""
    if (not isinstance(parts, list) or len(parts) != 7
            or not all(isinstance(p, str) for p in parts)
            or [p[:3] for p in parts] != [r + "__" for r in RANKS]):
        raise GTDBError(f"not a 7-rank lineage: {parts!r}")
    out = {}
    for r, p in zip(RANKS, parts):
        if not p[3:].strip():
            if not blanks_ok:
                raise GTDBError(f"blank {r}__ rank in {parts!r}")
            out[r] = None
        else:
            out[r] = p
    return out


def _number(d, key, where):
    v = d.get(key)
    if type(v) not in (int, float):
        raise GTDBError(f"{where}: {key} is {v!r}, not a number")
    return v


def genome(accession):
    """One genome's GTDB card in the current release: GTDB and NCBI lineage, species
    representative, CheckM2 quality."""
    if not ACC.match(accession):
        raise ValueError(f"not an NCBI assembly accession: {accession!r}")
    d = call(f"genome/{accession}/card", not_found=("Genome not found",))
    if not isinstance(d, dict) or not isinstance(d.get("genome"), dict):
        raise GTDBError(f"unexpected card shape for {accession}")
    g = d["genome"]
    # The card names the genome explicitly: `accession` is its GenBank (GCA) id and `name` its
    # RefSeq (GCF) id when it has one (both are the GCA id when it has none). The id you asked
    # for must be one of them, exactly, version included.
    ids = sorted({g.get("accession"), g.get("name")} - {None})
    if accession not in ids or not all(isinstance(i, str) and ACC.match(i) for i in ids):
        raise GTDBError(f"asked for {accession}, card names {ids}")
    tax = d.get("metadataTaxonomy")
    if not isinstance(tax, dict):
        raise GTDBError(f"card for {accession} has no taxonomy block")
    keys = ("gtdbDomain", "gtdbPhylum", "gtdbClass", "gtdbOrder", "gtdbFamily", "gtdbGenus", "gtdbSpecies")
    gtdb_lin = _lineage([tax.get(k) for k in keys])
    ncbi = tax.get("ncbi_taxonomy")
    if not isinstance(ncbi, str):
        raise GTDBError(f"card for {accession} has no NCBI lineage: {ncbi!r}")
    ncbi_lin = _lineage(ncbi.split(";"), blanks_ok=True)
    rep = tax.get("gtdb_genome_representative")
    if not isinstance(rep, str) or not re.fullmatch(r"(RS_GCF|GB_GCA)_\d{9}\.\d+", rep):
        raise GTDBError(f"card for {accession} has no species representative: {rep!r}")
    if not isinstance(tax.get("gtdb_representative"), bool):
        raise GTDBError(f"card for {accession} lacks a boolean gtdb_representative")
    q = d.get("metadata_gene")
    if not isinstance(q, dict):
        raise GTDBError(f"card for {accession} has no quality block: {q!r}")
    return {
        "accession": accession,
        "gtdb_ids": ids,
        "gtdb": gtdb_lin,
        "ncbi": ncbi_lin,
        "is_species_rep": tax["gtdb_representative"],
        "species_rep": rep,
        "checkm2_completeness": _number(q, "checkm2_completeness", accession),
        "checkm2_contamination": _number(q, "checkm2_contamination", accession),
    }


def _release_key(rel):
    major, _, minor = rel[1:].partition(".")
    return (int(major), int(minor or 0))


def history(accession):
    """(card, rows): the genome's current card and its GTDB species in every release, sorted
    newest first by release number (R232, R226, ..., R86.2). The newest row must agree with
    the card, so both answers come from one release."""
    card = genome(accession)    # an unknown accession gives 200 [] below, so prove it exists first
    rows = call(f"genome/{accession}/taxon-history")
    if not isinstance(rows, list) or not rows:
        raise GTDBError(f"taxon-history for a known genome came back {rows!r}")
    out = []
    for r in rows:
        if not isinstance(r, dict) or not re.fullmatch(r"R\d+(\.\d+)?", str(r.get("release"))):
            raise GTDBError(f"bad taxon-history row {r!r}")
        out.append({"release": r["release"], **_lineage([r.get(k) for k in RANKS])})
    by_release = {}
    for r in out:
        prev = by_release.setdefault(r["release"], r)
        if prev != r:
            raise GTDBError(f"taxon-history gives two lineages for {r['release']}")
    out = sorted(by_release.values(), key=lambda r: _release_key(r["release"]), reverse=True)
    if {k: out[0][k] for k in RANKS} != card["gtdb"]:
        raise GTDBError(f"card and newest history row ({out[0]['release']}) disagree for "
                        f"{accession}; during a release rollover, re-run")
    return card, out


def _taxon_card(taxon):
    q = urllib.parse.quote(taxon, safe="")
    card = call(f"taxon/{q}/card", not_found=(f"Taxon {taxon} not found",))
    if not isinstance(card, dict):
        raise GTDBError(f"unexpected card for {taxon}: {card!r}")
    rank, higher, n = card.get("rank"), card.get("higherRanks"), card.get("nGenomes")
    want = RANK_NAMES[taxon[0]]
    if rank != want or not isinstance(higher, list) or len(higher) != RANKS.index(taxon[0]):
        raise GTDBError(f"card for {taxon} is rank {rank!r} with {higher!r}, expected a {want}")
    if [h[:3] for h in higher] != [r + "__" for r in RANKS[:len(higher)]]:
        raise GTDBError(f"card for {taxon} has malformed higher ranks {higher!r}")
    if type(n) is not int or n < 1:
        raise GTDBError(f"card for {taxon} has nGenomes {n!r}")
    return n


def _genome_list(taxon, reps):
    q = urllib.parse.quote(taxon, safe="")
    rows = call(f"taxon/{q}/genomes?sp_reps_only={'true' if reps else 'false'}")
    if not isinstance(rows, list) or not all(isinstance(a, str) and ACC.match(a) for a in rows):
        raise GTDBError(f"unexpected genome list for {taxon}")
    if len(set(rows)) != len(rows):
        raise GTDBError(f"duplicate accessions in {taxon}")
    return rows


def taxon_genomes(taxon, reps_only=False):
    """Accessions of the genomes GTDB places in a taxon (current release), e.g.
    's__Escherichia coli'. reps_only=True gives its species representatives."""
    if not re.fullmatch(r"[dpcofgs]__\S.*", taxon):
        raise ValueError(f"not a GTDB taxon name: {taxon!r}")
    n = _taxon_card(taxon)               # an unknown taxon gives 200 [] below, so check it first
    every = _genome_list(taxon, reps=False)
    if _taxon_card(taxon) != n:          # the card again: a rollover between calls shows here
        raise GTDBError(f"{taxon}: the card changed while the list was fetched; re-run")
    if len(every) != n:
        raise GTDBError(f"{taxon}: got {len(every)} genomes, card says {n}")
    if not reps_only:
        return every
    reps = _genome_list(taxon, reps=True)
    if not reps or not set(reps) <= set(every):
        raise GTDBError(f"{taxon}: representatives are not a non-empty subset of its genomes")
    if taxon.startswith("s__") and len(reps) != 1:
        raise GTDBError(f"{taxon}: a species has one representative, got {len(reps)}")
    return reps


def latest_release():
    """'232' and its date, from GTDB's own VERSION.txt for the 'latest' folder."""
    txt = _get(f"{DATA}/latest/VERSION.txt").decode("utf-8", "strict")
    m = re.match(r"v(\d+)\s+Released (.+?)\s*$", txt.strip(), re.S)
    if not m:
        raise GTDBError(f"unexpected VERSION.txt: {txt[:80]!r}")
    return m.group(1), m.group(2).strip()


def release_dir(release):
    """'232', 'R232' or 'R86.2' -> the release folder URL. Only R207 and later share one file
    layout (ar53/bac120, MD5SUM.txt, RS_/GB_ ids); older releases are refused."""
    m = re.fullmatch(r"R?(\d+)(?:\.(\d+))?", str(release))
    if not m:
        raise ValueError(f"not a GTDB release: {release!r}")
    major, minor = int(m.group(1)), int(m.group(2) or 0)
    url = f"{DATA}/release{major}/{major}.{minor}"
    if major < 207:
        raise ValueError(f"R{major}.{minor} ({url}) uses an older file layout (bac/ar122 names, "
                         "MD5SUM without .txt, UBA genome ids, blank ranks); parse it separately")
    return url


def _md5sums(release):
    url = f"{release_dir(release)}/MD5SUM.txt"
    sums = {}
    for line in _get(url).decode("utf-8", "strict").splitlines():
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
    rel = re.fullmatch(r"R?(\d+)(?:\.0)?", str(release))
    if not rel:
        raise ValueError(f"not a GTDB release from R207 on: {release!r}")
    tag = rel.group(1)
    name = f"{domain}_taxonomy_r{tag}.tsv.gz"
    want = _md5sums(tag).get(name)
    if want is None:
        raise GTDBError(f"{name} is not listed in R{tag}'s MD5SUM.txt")
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, name)
    if os.path.exists(path) and hashlib.md5(open(path, "rb").read()).hexdigest() == want:
        return path
    # Missing or failing its MD5: fetch a verified copy and move it over the old one in one
    # step. Nothing is deleted first, so a copy another caller just verified is never lost.
    body = _get(f"{release_dir(tag)}/{name}")
    if hashlib.md5(body).hexdigest() != want:
        raise GTDBError(f"{name}: MD5 mismatch with R{tag}'s MD5SUM.txt")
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
        parts = line.rstrip("\r\n").split("\t")
        if len(parts) != 2 or not re.fullmatch(r"(RS_GCF|GB_GCA)_\d{9}\.\d+", parts[0]):
            raise GTDBError(f"{path} line {n}: not 'RS_GCF_/GB_GCA_accession<TAB>lineage'")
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
- A taxon's card says its rank (`Species`, `Genus`, …) and higher ranks; the helper checks
  them against the name you asked for. Representatives are checked to be a subset of the
  taxon's full genome list (one for a species), so `reps_only=True` also downloads the full
  list (37,464 accessions for `g__Escherichia`, a few seconds).
- `species/search/{species}` returned `400 No genomes found for species s__Escherichia coli`
  for a species with 36,408 genomes. The helper does not use it.

A genome's card — both lineages, its species representative, its CheckM2 quality — and where
GTDB has placed it in every release:

```python
import gtdb

g, hist = gtdb.history("GCF_000005845.2")   # E. coli K-12 MG1655: card + history
print(g["gtdb_ids"])
print("GTDB:", ";".join(g["gtdb"].values()))
print("NCBI:", ";".join(v or "(blank)" for v in g["ncbi"].values()))   # NCBI may leave ranks blank
print("species rep:", g["species_rep"], "| this genome is the rep:", g["is_species_rep"])
print("CheckM2 completeness / contamination:", g["checkm2_completeness"], g["checkm2_contamination"])
for row in hist:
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
and moves it into place from a temporary file in one step; a cached copy is reused only if its
MD5 still matches. A failing cache is never deleted first: a verified download replaces it, and
if that download fails the old file stays. Always pass the release explicitly, and never mix
files, or file and API answers, from different releases.

The helper reads releases **R207 and later**, which share one layout (`bac120`/`ar53`,
`MD5SUM.txt`, `RS_GCF_`/`GB_GCA_` ids, every rank named). Earlier releases differ: R80–R83 have
`bac_taxonomy_*`, R86.2–R202 have `ar122_*` and an `MD5SUM` file without `.txt`, and some carry
`UBA…` genome ids and blank species (`s__`). `release_dir()` refuses them, naming the folder
(e.g. `release86/86.2/`), rather than building a wrong path; parse those files separately.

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
its GenBank `GCA_` accession even when you asked with `GCF_`. Take the GCA/GCF pairing from
the card's own `accession` and `name` (or from `ncbi-datasets`), never from matching digits:
the two can differ in version. Store the GTDB release next to every lineage you keep.

## Try it

**Data:** the live GTDB API and the R232 archaeal taxonomy file (CC BY-SA 4.0): *E. coli* K-12
MG1655 (`GCF_000005845.2` / `GCA_000005845.2`), *Methanococcus maripaludis* S2
(`GCF_000011585.1`), `s__Escherichia coli`, `g__Escherichia`, and names that do not exist.
The file comparison is pinned to R232 and checked against the API's own R232 history row, so
the two never mix releases; when GTDB publishes a new release the first line reports the
drift. The deliberate not-found requests are not listed under `datasets:`, because a liveness
probe would count their 404s as dead. **Run:** the block writes its own copy of the helper in
a fresh directory and checks it, live and against stubbed failures built from real answers.
**Expect:** the checks are invariants; the printed counts are observed values, and a change
there is drift, not failure.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > gtdb.py <<'PYEOF'
"""GTDB API and release files: small helpers that never turn a failure into 'nothing found'."""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

API = "https://gtdb-api.ecogenomic.org"
DATA = "https://data.gtdb.ecogenomic.org/releases"
UA = "heurekaskills-gtdb/1.0"
ACC = re.compile(r"^GC[AF]_\d{9}\.\d+$")                   # NCBI assembly accession
RANKS = ("d", "p", "c", "o", "f", "g", "s")
RANK_NAMES = dict(zip(RANKS, ("Domain", "Phylum", "Class", "Order", "Family", "Genus", "Species")))


class GTDBError(Exception):
    """The request failed or the answer was not the shape GTDB documents."""


class NotFound(GTDBError):
    """GTDB answered, well formed, that the genome or taxon you asked about does not exist."""


def _get(url, not_found=(), tries=3):
    """Body of a 200 answer. `not_found` lists the exact error details that mean 'no such id'
    for this request; any other non-200 answer is a GTDBError."""
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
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
            if e.code in (400, 404) and not_found:
                try:
                    detail = json.loads(body).get("detail")
                except (ValueError, AttributeError):
                    detail = None
                if detail in not_found:
                    raise NotFound(detail) from None
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 * (i + 1)); continue
            raise GTDBError(f"HTTP {e.code} for {url}: {body[:200]!r}") from None
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i < tries - 1:
                time.sleep(2 * (i + 1)); continue
            raise GTDBError(f"request failed for {url}: {e}") from None


def call(path, not_found=()):
    body = _get(f"{API}/{path}", not_found)
    try:
        return json.loads(body)
    except ValueError:
        raise GTDBError(f"non-JSON answer from {path}: {body[:120]!r}") from None


def _lineage(parts, blanks_ok=False):
    """A 7-rank lineage as {'d': ..., 's': ...}. GTDB names every rank; NCBI may leave ranks
    blank ('g__'), which become None when blanks_ok."""
    if (not isinstance(parts, list) or len(parts) != 7
            or not all(isinstance(p, str) for p in parts)
            or [p[:3] for p in parts] != [r + "__" for r in RANKS]):
        raise GTDBError(f"not a 7-rank lineage: {parts!r}")
    out = {}
    for r, p in zip(RANKS, parts):
        if not p[3:].strip():
            if not blanks_ok:
                raise GTDBError(f"blank {r}__ rank in {parts!r}")
            out[r] = None
        else:
            out[r] = p
    return out


def _number(d, key, where):
    v = d.get(key)
    if type(v) not in (int, float):
        raise GTDBError(f"{where}: {key} is {v!r}, not a number")
    return v


def genome(accession):
    """One genome's GTDB card in the current release: GTDB and NCBI lineage, species
    representative, CheckM2 quality."""
    if not ACC.match(accession):
        raise ValueError(f"not an NCBI assembly accession: {accession!r}")
    d = call(f"genome/{accession}/card", not_found=("Genome not found",))
    if not isinstance(d, dict) or not isinstance(d.get("genome"), dict):
        raise GTDBError(f"unexpected card shape for {accession}")
    g = d["genome"]
    # The card names the genome explicitly: `accession` is its GenBank (GCA) id and `name` its
    # RefSeq (GCF) id when it has one (both are the GCA id when it has none). The id you asked
    # for must be one of them, exactly, version included.
    ids = sorted({g.get("accession"), g.get("name")} - {None})
    if accession not in ids or not all(isinstance(i, str) and ACC.match(i) for i in ids):
        raise GTDBError(f"asked for {accession}, card names {ids}")
    tax = d.get("metadataTaxonomy")
    if not isinstance(tax, dict):
        raise GTDBError(f"card for {accession} has no taxonomy block")
    keys = ("gtdbDomain", "gtdbPhylum", "gtdbClass", "gtdbOrder", "gtdbFamily", "gtdbGenus", "gtdbSpecies")
    gtdb_lin = _lineage([tax.get(k) for k in keys])
    ncbi = tax.get("ncbi_taxonomy")
    if not isinstance(ncbi, str):
        raise GTDBError(f"card for {accession} has no NCBI lineage: {ncbi!r}")
    ncbi_lin = _lineage(ncbi.split(";"), blanks_ok=True)
    rep = tax.get("gtdb_genome_representative")
    if not isinstance(rep, str) or not re.fullmatch(r"(RS_GCF|GB_GCA)_\d{9}\.\d+", rep):
        raise GTDBError(f"card for {accession} has no species representative: {rep!r}")
    if not isinstance(tax.get("gtdb_representative"), bool):
        raise GTDBError(f"card for {accession} lacks a boolean gtdb_representative")
    q = d.get("metadata_gene")
    if not isinstance(q, dict):
        raise GTDBError(f"card for {accession} has no quality block: {q!r}")
    return {
        "accession": accession,
        "gtdb_ids": ids,
        "gtdb": gtdb_lin,
        "ncbi": ncbi_lin,
        "is_species_rep": tax["gtdb_representative"],
        "species_rep": rep,
        "checkm2_completeness": _number(q, "checkm2_completeness", accession),
        "checkm2_contamination": _number(q, "checkm2_contamination", accession),
    }


def _release_key(rel):
    major, _, minor = rel[1:].partition(".")
    return (int(major), int(minor or 0))


def history(accession):
    """(card, rows): the genome's current card and its GTDB species in every release, sorted
    newest first by release number (R232, R226, ..., R86.2). The newest row must agree with
    the card, so both answers come from one release."""
    card = genome(accession)    # an unknown accession gives 200 [] below, so prove it exists first
    rows = call(f"genome/{accession}/taxon-history")
    if not isinstance(rows, list) or not rows:
        raise GTDBError(f"taxon-history for a known genome came back {rows!r}")
    out = []
    for r in rows:
        if not isinstance(r, dict) or not re.fullmatch(r"R\d+(\.\d+)?", str(r.get("release"))):
            raise GTDBError(f"bad taxon-history row {r!r}")
        out.append({"release": r["release"], **_lineage([r.get(k) for k in RANKS])})
    by_release = {}
    for r in out:
        prev = by_release.setdefault(r["release"], r)
        if prev != r:
            raise GTDBError(f"taxon-history gives two lineages for {r['release']}")
    out = sorted(by_release.values(), key=lambda r: _release_key(r["release"]), reverse=True)
    if {k: out[0][k] for k in RANKS} != card["gtdb"]:
        raise GTDBError(f"card and newest history row ({out[0]['release']}) disagree for "
                        f"{accession}; during a release rollover, re-run")
    return card, out


def _taxon_card(taxon):
    q = urllib.parse.quote(taxon, safe="")
    card = call(f"taxon/{q}/card", not_found=(f"Taxon {taxon} not found",))
    if not isinstance(card, dict):
        raise GTDBError(f"unexpected card for {taxon}: {card!r}")
    rank, higher, n = card.get("rank"), card.get("higherRanks"), card.get("nGenomes")
    want = RANK_NAMES[taxon[0]]
    if rank != want or not isinstance(higher, list) or len(higher) != RANKS.index(taxon[0]):
        raise GTDBError(f"card for {taxon} is rank {rank!r} with {higher!r}, expected a {want}")
    if [h[:3] for h in higher] != [r + "__" for r in RANKS[:len(higher)]]:
        raise GTDBError(f"card for {taxon} has malformed higher ranks {higher!r}")
    if type(n) is not int or n < 1:
        raise GTDBError(f"card for {taxon} has nGenomes {n!r}")
    return n


def _genome_list(taxon, reps):
    q = urllib.parse.quote(taxon, safe="")
    rows = call(f"taxon/{q}/genomes?sp_reps_only={'true' if reps else 'false'}")
    if not isinstance(rows, list) or not all(isinstance(a, str) and ACC.match(a) for a in rows):
        raise GTDBError(f"unexpected genome list for {taxon}")
    if len(set(rows)) != len(rows):
        raise GTDBError(f"duplicate accessions in {taxon}")
    return rows


def taxon_genomes(taxon, reps_only=False):
    """Accessions of the genomes GTDB places in a taxon (current release), e.g.
    's__Escherichia coli'. reps_only=True gives its species representatives."""
    if not re.fullmatch(r"[dpcofgs]__\S.*", taxon):
        raise ValueError(f"not a GTDB taxon name: {taxon!r}")
    n = _taxon_card(taxon)               # an unknown taxon gives 200 [] below, so check it first
    every = _genome_list(taxon, reps=False)
    if _taxon_card(taxon) != n:          # the card again: a rollover between calls shows here
        raise GTDBError(f"{taxon}: the card changed while the list was fetched; re-run")
    if len(every) != n:
        raise GTDBError(f"{taxon}: got {len(every)} genomes, card says {n}")
    if not reps_only:
        return every
    reps = _genome_list(taxon, reps=True)
    if not reps or not set(reps) <= set(every):
        raise GTDBError(f"{taxon}: representatives are not a non-empty subset of its genomes")
    if taxon.startswith("s__") and len(reps) != 1:
        raise GTDBError(f"{taxon}: a species has one representative, got {len(reps)}")
    return reps


def latest_release():
    """'232' and its date, from GTDB's own VERSION.txt for the 'latest' folder."""
    txt = _get(f"{DATA}/latest/VERSION.txt").decode("utf-8", "strict")
    m = re.match(r"v(\d+)\s+Released (.+?)\s*$", txt.strip(), re.S)
    if not m:
        raise GTDBError(f"unexpected VERSION.txt: {txt[:80]!r}")
    return m.group(1), m.group(2).strip()


def release_dir(release):
    """'232', 'R232' or 'R86.2' -> the release folder URL. Only R207 and later share one file
    layout (ar53/bac120, MD5SUM.txt, RS_/GB_ ids); older releases are refused."""
    m = re.fullmatch(r"R?(\d+)(?:\.(\d+))?", str(release))
    if not m:
        raise ValueError(f"not a GTDB release: {release!r}")
    major, minor = int(m.group(1)), int(m.group(2) or 0)
    url = f"{DATA}/release{major}/{major}.{minor}"
    if major < 207:
        raise ValueError(f"R{major}.{minor} ({url}) uses an older file layout (bac/ar122 names, "
                         "MD5SUM without .txt, UBA genome ids, blank ranks); parse it separately")
    return url


def _md5sums(release):
    url = f"{release_dir(release)}/MD5SUM.txt"
    sums = {}
    for line in _get(url).decode("utf-8", "strict").splitlines():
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
    rel = re.fullmatch(r"R?(\d+)(?:\.0)?", str(release))
    if not rel:
        raise ValueError(f"not a GTDB release from R207 on: {release!r}")
    tag = rel.group(1)
    name = f"{domain}_taxonomy_r{tag}.tsv.gz"
    want = _md5sums(tag).get(name)
    if want is None:
        raise GTDBError(f"{name} is not listed in R{tag}'s MD5SUM.txt")
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, name)
    if os.path.exists(path) and hashlib.md5(open(path, "rb").read()).hexdigest() == want:
        return path
    # Missing or failing its MD5: fetch a verified copy and move it over the old one in one
    # step. Nothing is deleted first, so a copy another caller just verified is never lost.
    body = _get(f"{release_dir(tag)}/{name}")
    if hashlib.md5(body).hexdigest() != want:
        raise GTDBError(f"{name}: MD5 mismatch with R{tag}'s MD5SUM.txt")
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
        parts = line.rstrip("\r\n").split("\t")
        if len(parts) != 2 or not re.fullmatch(r"(RS_GCF|GB_GCA)_\d{9}\.\d+", parts[0]):
            raise GTDBError(f"{path} line {n}: not 'RS_GCF_/GB_GCA_accession<TAB>lineage'")
        if parts[0] in out:
            raise GTDBError(f"{path} line {n}: {parts[0]} appears twice")
        out[parts[0]] = _lineage(parts[1].split(";"))
    if not out:
        raise GTDBError(f"{path} has no rows")
    return out
PYEOF
cat > checks.py <<'PYEOF'
import gtdb, gzip, io, json, os, urllib.error, urllib.request

ok = lambda m: print("ok  ", m)
RELEASE = "232"                        # the release this page was measured on; files are pinned to it
K12_GCF, K12_GCA = "GCF_000005845.2", "GCA_000005845.2"
MMAR = "GCF_000011585.1"               # Methanococcus maripaludis S2, an archaeon

# 1. Releases: report drift between the current API/latest files and the pinned release.
latest, date = gtdb.latest_release()
card, hist = gtdb.history(K12_GCF)     # also checks the card agrees with the newest history row
if hist[0]["release"] != f"R{latest}":
    raise SystemExit(f"API newest release {hist[0]['release']} != latest files v{latest}")
note = "" if latest == RELEASE else f" (drift: page pinned to R{RELEASE})"
ok(f"API and latest files both on R{latest} ({date}){note}")

# 2. Identity: the card for either id names both, explicitly.
a, b = card, gtdb.genome(K12_GCA)
if a["gtdb_ids"] != [K12_GCA, K12_GCF] or b["gtdb_ids"] != [K12_GCA, K12_GCF] or a["gtdb"] != b["gtdb"]:
    raise SystemExit(f"cards differ: {a['gtdb_ids']} {b['gtdb_ids']}")
if a["ncbi"]["s"] != "s__Escherichia coli" or a["gtdb"]["d"] != "d__Bacteria":
    raise SystemExit(f"unexpected lineage for K-12: {a['ncbi']} {a['gtdb']}")
ok("the cards for GCF_000005845.2 and GCA_000005845.2 both name both ids; NCBI says s__Escherichia coli")

# 3. History reaches back to R80, one row per release, sorted newest first by release number.
if [r["release"] for r in hist] != sorted((r["release"] for r in hist), key=gtdb._release_key, reverse=True):
    raise SystemExit("history is not sorted by release number")
rels = [r["release"] for r in hist]
if rels[-1] != "R80" or f"R{RELEASE}" not in rels:
    raise SystemExit(f"history releases {rels}")
ok(f"K-12 has {len(rels)} releases of history, {rels[0]} back to {rels[-1]}")

# 4. Taxon lists: the full list matches the card's count; representatives are a subset, and a
#    species has exactly one.
genus = gtdb.taxon_genomes("g__Escherichia")
genus_reps = gtdb.taxon_genomes("g__Escherichia", reps_only=True)
sp_rep = gtdb.taxon_genomes("s__Escherichia coli", reps_only=True)
if not set(genus_reps) <= set(genus) or len(sp_rep) != 1 or sp_rep[0] not in genus:
    raise SystemExit("representatives are not inside their taxon")
ok(f"g__Escherichia: {len(genus)} genomes, {len(genus_reps)} species representatives, all among them; "
   f"s__Escherichia coli's representative is {sp_rep[0]}")

# 5. Not found is NotFound, for genomes, their history and taxa.
for fn, arg in ((gtdb.genome, "GCF_999999999.1"), (gtdb.history, "GCF_999999999.1"),
                (gtdb.taxon_genomes, "g__NoSuchGenusXyz")):
    try:
        fn(arg); raise SystemExit(f"{arg} did not raise")
    except gtdb.NotFound:
        pass
ok("an unknown genome, its history, and an unknown taxon raise NotFound")

# 6. Pinned release file: MD5-checked, and it agrees with the API's history row for that release.
path = gtdb.taxonomy_file(RELEASE, "ar53")
tax = gtdb.read_taxonomy(path)
row = next(r for r in gtdb.history(MMAR)[1] if r["release"] == f"R{RELEASE}")
if tax[f"RS_{MMAR}"] != {k: row[k] for k in gtdb.RANKS}:
    raise SystemExit(f"R{RELEASE} file and API history disagree for {MMAR}")
ok(f"ar53_taxonomy_r{RELEASE}: {len(tax)} genomes; RS_{MMAR} matches the API's R{RELEASE} row "
   f"({row['s']})")

# 7. Older layouts and point releases are refused with the folder named, not guessed at.
if gtdb.release_dir("R232") != "https://data.gtdb.ecogenomic.org/releases/release232/232.0":
    raise SystemExit("release_dir('R232') is wrong")
try:
    gtdb.release_dir("R86.2"); raise SystemExit("R86.2 accepted")
except ValueError as e:
    if "release86/86.2" not in str(e):
        raise SystemExit(f"R86.2 refused without its folder: {e}")
ok("release_dir maps R232 to release232/232.0 and refuses R86.2 naming release86/86.2")

# 8. A corrupt cached file is replaced; if the replacement download fails, the old file is kept.
with open(path, "r+b") as f:
    f.seek(100); f.write(b"\x00\x00\x00\x00")
gtdb.taxonomy_file(RELEASE, "ar53")
if gtdb.read_taxonomy(path) != tax:
    raise SystemExit("corrupt cache was used")
ok("a corrupted cache file was replaced by a verified download")

# Stubs for the remaining checks: responses built from real ones, changed in one place each.
class Resp(io.BytesIO):
    def __init__(self, body, length=True):
        super().__init__(body); self.status = 200
        self.headers = {"Content-Length": str(len(body))} if length else {}
    def __enter__(self): return self
    def __exit__(self, *a): return False
def err(code, body):
    return urllib.error.HTTPError("u", code, "x", {}, io.BytesIO(json.dumps(body).encode() if isinstance(body, dict) else body))
real = urllib.request.urlopen
seen = []
def serve(*answers):
    it = iter(answers)
    def f(req, timeout=None):
        seen.append(req.full_url)
        a = next(it)
        if isinstance(a, Exception): raise a
        return a
    urllib.request.urlopen = f
def expect_error(label, fn, *args):
    try:
        fn(*args); raise SystemExit(f"{label}: no error")
    except gtdb.NotFound:
        raise SystemExit(f"{label}: read as NotFound")
    except gtdb.GTDBError:
        pass
    finally:
        urllib.request.urlopen = real

with open(path, "r+b") as f:
    f.seek(100); f.write(b"\x00\x00\x00\x00")
md5 = gtdb._get(f"{gtdb.release_dir(RELEASE)}/MD5SUM.txt")
serve(Resp(md5), err(503, b"busy"), err(503, b"busy"), err(503, b"busy"))
expect_error("failed re-download", gtdb.taxonomy_file, RELEASE, "ar53")
if not os.path.exists(path):
    raise SystemExit("a failed re-download deleted the cached file")
gtdb.taxonomy_file(RELEASE, "ar53")
ok("a failed re-download leaves the cached file in place, and the next call repairs it")

real_card = gtdb.call(f"genome/{K12_GCF}/card")
def card(**change):
    c = json.loads(json.dumps(real_card))
    for k, v in change.items():
        if k in ("genome", "metadata_gene"): c[k] = v
        else: c["metadataTaxonomy"][k] = v
    return Resp(json.dumps(c).encode())
taxon_card = gtdb.call("taxon/g__Escherichia/card")
cases = [
    ("HTTP 503", (err(503, b"busy"),) * 3, gtdb.genome, K12_GCF),
    ("HTTP 404 with an HTML page", (err(404, b"<html>404</html>"),), gtdb.genome, K12_GCF),
    ("card naming only the GCA id when GCF was asked", (card(genome={"accession": K12_GCA, "name": K12_GCA}),), gtdb.genome, K12_GCF),
    ("card for another genome", (card(genome={"accession": "GCA_000000001.1", "name": "GCF_000000001.1"}),), gtdb.genome, K12_GCF),
    ("blank GTDB species", (card(gtdbSpecies="s__"),), gtdb.genome, K12_GCF),
    ("NCBI lineage with 6 ranks", (card(ncbi_taxonomy="d__Bacteria;p__P;c__C;o__O;f__F;g__G"),), gtdb.genome, K12_GCF),
    ("quality block as a list", (card(metadata_gene=[]),), gtdb.genome, K12_GCF),
    ("CheckM2 completeness missing", (card(metadata_gene={"checkm2_contamination": 0.1}),), gtdb.genome, K12_GCF),
    ("non-JSON body", (Resp(b"<html>maintenance</html>"),), gtdb.call, "meta/version"),
    ("history row with a number for a rank", (Resp(json.dumps(real_card).encode()), Resp(json.dumps([{"release": "R232", **{r: 1 for r in gtdb.RANKS}}]).encode())), gtdb.history, K12_GCF),
    ("genus name without its g__ prefix", (card(gtdbGenus="Escherichia"),), gtdb.genome, K12_GCF),
    ("species card answering a genus request", (Resp(json.dumps({**taxon_card, "rank": "Species", "nGenomes": 2}).encode()), Resp(json.dumps(["GCA_000000001.1", "GCA_000000002.1"]).encode()), Resp(json.dumps({**taxon_card, "rank": "Species", "nGenomes": 2}).encode())), gtdb.taxon_genomes, "g__Escherichia"),
    ("newest history row disagreeing with the card", (Resp(json.dumps(real_card).encode()), Resp(json.dumps([{"release": "R232", "d": "d__Bacteria", "p": "p__P", "c": "c__C", "o": "o__O", "f": "f__F", "g": "g__Other", "s": "s__Other x"}]).encode())), gtdb.history, K12_GCF),
    ("two lineages for one release", (Resp(json.dumps(real_card).encode()), Resp(json.dumps([{"release": "R232", **{r: real_card["metadataTaxonomy"]["gtdb" + n] for r, n in zip(gtdb.RANKS, ("Domain", "Phylum", "Class", "Order", "Family", "Genus", "Species"))}}, {"release": "R232", "d": "d__Bacteria", "p": "p__P", "c": "c__C", "o": "o__O", "f": "f__F", "g": "g__X", "s": "s__X y"}]).encode())), gtdb.history, K12_GCF),
    ("the taxon card changing while the list was fetched", (Resp(json.dumps({**taxon_card, "nGenomes": 2}).encode()), Resp(json.dumps(["GCA_000000001.1", "GCA_000000002.1"]).encode()), Resp(json.dumps({**taxon_card, "nGenomes": 3}).encode())), gtdb.taxon_genomes, "g__Escherichia"),
    ("a species with two representatives", (Resp(json.dumps({"nGenomes": 2, "rank": "Species", "higherRanks": ["d__A", "p__B", "c__C", "o__D", "f__E", "g__F"]}).encode()), Resp(json.dumps(["GCA_000000001.1", "GCA_000000002.1"]).encode()), Resp(json.dumps({"nGenomes": 2, "rank": "Species", "higherRanks": ["d__A", "p__B", "c__C", "o__D", "f__E", "g__F"]}).encode()), Resp(json.dumps(["GCA_000000001.1", "GCA_000000002.1"]).encode())), gtdb.taxon_genomes, "s__F x", True),
    ("'Genome not found' from the genomes list", (Resp(json.dumps(taxon_card).encode()), err(404, {"detail": "Genome not found"})), gtdb.taxon_genomes, "g__Escherichia"),
    ("a not-found naming another taxon", (err(400, {"detail": "Taxon g__Other not found"}),), gtdb.taxon_genomes, "g__Escherichia"),
    ("representatives outside the taxon", (Resp(json.dumps({**taxon_card, "nGenomes": 2}).encode()), Resp(json.dumps(["GCA_000000001.1", "GCA_000000002.1"]).encode()), Resp(json.dumps({**taxon_card, "nGenomes": 2}).encode()), Resp(json.dumps(["GCA_000000003.1"]).encode())), gtdb.taxon_genomes, "g__Escherichia", True),
    ("malformed VERSION.txt", (Resp(b"not a version"),), gtdb.latest_release),
]
for label, answers, fn, *args in cases:
    serve(*answers)
    expect_error(label, fn, *args)
serve(Resp(json.dumps(real_card).encode()))
try:
    if gtdb.genome(K12_GCF)["gtdb_ids"] != [K12_GCA, K12_GCF]:
        raise SystemExit("control card misread")
finally:
    urllib.request.urlopen = real
ok(f"{len(cases)} stubbed failures raise GTDBError, never NotFound; the unchanged card passes")

# History rows served out of order come back sorted by release number, newest (matching the
# card) first.
k12_rows = [{"release": r["release"], **{k: r[k] for k in gtdb.RANKS}} for r in hist]
serve(Resp(json.dumps(real_card).encode()), Resp(json.dumps(list(reversed(k12_rows))).encode()))
try:
    _, got = gtdb.history(K12_GCF)
finally:
    urllib.request.urlopen = real
if [r["release"] for r in got] != [r["release"] for r in hist] or got[0]["release"] != hist[0]["release"]:
    raise SystemExit(f"reversed history not re-sorted: {[r['release'] for r in got]}")
ok("history served oldest-first is returned newest-first by release number")

# A genome list shorter than the card's count is refused after the list was fetched.
seen.clear()
serve(Resp(json.dumps({**taxon_card, "nGenomes": 3}).encode()),
      Resp(json.dumps(["GCA_000000001.1", "GCA_000000002.1"]).encode()),
      Resp(json.dumps({**taxon_card, "nGenomes": 3}).encode()))
try:
    gtdb.taxon_genomes("g__Escherichia"); raise SystemExit("short list accepted")
except gtdb.NotFound:
    raise SystemExit("short list read as NotFound")
except gtdb.GTDBError as e:
    if "got 2 genomes, card says 3" not in str(e) or not any("/genomes?" in u for u in seen):
        raise SystemExit(f"short list refused for the wrong reason: {e}")
finally:
    urllib.request.urlopen = real
ok("a genome list shorter than the taxon's count is refused, after the list was fetched")

# A body shorter than its Content-Length is refused.
class Short(Resp):
    def __init__(self, body): super().__init__(body); self.headers = {"Content-Length": str(len(body) + 10)}
serve(Short(b"v232\n\nReleased Apr 15, 2026"))
expect_error("short body", gtdb.latest_release)
ok("a body shorter than its Content-Length is refused")

# Taxonomy files with a repeated genome, a short lineage, a blank rank or an RS_GCA id are refused.
for label, line in (("repeat", ["RS_GCF_000000001.1\td__A;p__B;c__C;o__D;f__E;g__F;s__F g"] * 2),
                    ("6 ranks", ["RS_GCF_000000001.1\td__A;p__B;c__C;o__D;f__E;g__F"]),
                    ("blank species", ["RS_GCF_000000001.1\td__A;p__B;c__C;o__D;f__E;g__F;s__"]),
                    ("RS_GCA id", ["RS_GCA_000000001.1\td__A;p__B;c__C;o__D;f__E;g__F;s__F g"])):
    with gzip.open("bad.tsv.gz", "wt") as f:
        f.write("\n".join(line) + "\n")
    try:
        gtdb.read_taxonomy("bad.tsv.gz"); raise SystemExit(f"{label} accepted")
    except gtdb.GTDBError:
        pass
os.remove("bad.tsv.gz")
ok("taxonomy files with a repeated genome, a short lineage, a blank rank or an RS_GCA id are refused")
print("all checks passed")
PYEOF
PYTHONDONTWRITEBYTECODE=1 python3 -B checks.py
```

Output on 2026-12-13:

```text
ok   API and latest files both on R232 (Apr 15, 2026)
ok   the cards for GCF_000005845.2 and GCA_000005845.2 both name both ids; NCBI says s__Escherichia coli
ok   K-12 has 11 releases of history, R232 back to R80
ok   g__Escherichia: 37464 genomes, 13 species representatives, all among them; s__Escherichia coli's representative is GCF_003697165.2
ok   an unknown genome, its history, and an unknown taxon raise NotFound
ok   ar53_taxonomy_r232: 22343 genomes; RS_GCF_000011585.1 matches the API's R232 row (s__Methanococcus maripaludis)
ok   release_dir maps R232 to release232/232.0 and refuses R86.2 naming release86/86.2
ok   a corrupted cache file was replaced by a verified download
ok   a failed re-download leaves the cached file in place, and the next call repairs it
ok   20 stubbed failures raise GTDBError, never NotFound; the unchanged card passes
ok   history served oldest-first is returned newest-first by release number
ok   a genome list shorter than the taxon's count is refused, after the list was fetched
ok   a body shorter than its Content-Length is refused
ok   taxonomy files with a repeated genome, a short lineage, a blank rank or an RS_GCA id are refused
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
