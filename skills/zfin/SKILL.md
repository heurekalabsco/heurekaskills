---
name: zfin
description: Look up zebrafish genes, alleles, fish (genotype plus morpholinos, CRISPRs, TALENs) and phenotypes in ZFIN (CC BY 4.0, no key) from the sha256-pinned 2026.12.14 download archive — retired ZDB ids resolved through ZFIN's own history file, never by symbol, splits refused, and every phenotype credited to the fish that showed it, never to a gene alone
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, model-organisms, zebrafish, phenotypes, alleles]
covers: [zfin, zebrafish, danio rerio, zebrafish genetics, zdb id, zdb-gene, zdb-alt, zdb-fish, zebrafish allele, zebrafish mutant, fish genotype, morpholino, crispant, talen, knockdown, zebrafish phenotype, merged gene id, retired id, id history, model organism]
papers: [PMID:43121110, PMID:36864549]
access: [open]
datasets: [https://zfin.org/downloads/archive/2026.12.14/genetic_markers.txt, https://zfin.org/downloads/archive/2026.12.14/zdb_history.txt, https://zfin.org/downloads/archive/2026.12.14/features-affected-genes.txt, https://zfin.org/downloads/archive/2026.12.14/fish_components_fish.txt, https://zfin.org/downloads/archive/2026.12.14/phenotype_fish.txt]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: ZFIN download archive 2026.12.14 (five files, sha256-pinned) from zfin.org / Python 3.14.6 standard library / macOS 27.2
  executed: 7
  unverified: 0
---

# ZFIN — zebrafish genes, alleles, fish and phenotypes

ZFIN, the Zebrafish Information Network, is the model-organism database for zebrafish. Its
curators record every gene, every mutant allele and transgenic line, the knockdown reagents
(morpholinos, CRISPRs, TALENs) used in papers, and the phenotypes of the fish those were
studied in. ZFIN rebuilds its download files every night and keeps each night's set in a
dated archive. This skill reads five files from the **2026.12.14** archive, pinned by size and
sha256, and joins them on ZFIN's ZDB identifiers. The data is **CC BY 4.0**, commercial use
included. No account or key.

What ZFIN's own files add next to the registry's neighbours:

- **`alliance-genome`** carries a harmonised subset of ZFIN: genes, orthologs, disease models
  and a phenotype summary. It drops the fish-level detail: which allele combination, which
  knockdown reagent and which background produced a phenotype. Use `alliance-genome` for
  zebrafish–human orthologs; use this skill for what a zebrafish mutant or knockdown does.
- **`flybase`** is the same kind of skill for *Drosophila*, and **`impc`** for mouse.
- **`bgee`** reports where a zebrafish gene is expressed in wild-type animals. This skill
  reports what happens when the gene is mutated or knocked down.
- **`ols4`** looks up the ontology terms in phenotype statements: ZFA anatomy, ZFS stages, GO
  and PATO qualities.

## Terms of use

ZFIN's warranty and licence page (https://zfin.org/warranty.html, which redirects to ZFIN's
wiki), checked 2026-12-15: "ZFIN data and data annotations are licensed under a Creative
Commons Attribution 4.0 International License, and ZFIN software has a BSD 3-clause license."
The same page says the ontologies themselves carry their own licences, listed at the OBO
Foundry. Cite ZFIN (Bradford et al. 2026, *Genetics*, PMID 43121110) and the archive date,
2026.12.14.

## The data model

Every ZFIN object has a ZDB id: `ZDB-<TYPE>-<date>-<number>`.

| Type | What it identifies | Example |
|---|---|---|
| `GENE` (and `GENEP`, `LINCRNAG`, `MIRNAG` and other `…RNAG` types) | a gene, pseudogene or non-coding RNA gene | `ZDB-GENE-990615-5` tbx16 |
| `ALT` | a genomic feature: a point mutation, indel, deficiency, translocation or transgenic insertion | `ZDB-ALT-980224-16` b104 |
| `MRPHLNO`, `CRISPR`, `TALEN` | a sequence-targeting reagent | `ZDB-MRPHLNO-051107-1` MO1-tbx16 |
| `FISH` | a fish: a genotype plus the reagents injected into it | `ZDB-FISH-150901-1216` tbx16<sup>b104/b104</sup> |
| `GENO`, `PUB`, `EXP`, `STAGE` | a genotype, a publication, an experimental environment, a stage | |

**Ids change.** When curators merge two records, the retired id is listed in `zdb_history.txt`
against the one that replaced it. In the 2026.12.14 snapshot:

- 39,532 retired ids are recorded, 13,273 of them genes;
- one retired gene id was split: `ZDB-GENE-990415-21` maps to both actb1 and actb2. The
  helper raises `Ambiguous` instead of picking one;
- three gene ids are listed as retired while still being current genes, for example
  `ZDB-GENE-050417-48` (zgc:110716), listed as replaced by bicc1b. The helper raises
  `Ambiguous` for these too;
- history entries for ontology terms and a few other record types lead to ids that none of
  the five files lists. Those come back `Unresolved`, never as "no data".

`resolve()` walks the history to every current id an id reaches, through any number of
retired ids, and returns all of them. A current id that the history also lists as retired
reaches itself and its replacement. More than one result means the history is ambiguous, and
`gene()` raises `Ambiguous`, listing only current ids. A loop in the history raises
`ZfinError`. Ids the fish components name (alleles, reporters, constructs, genotypes) are
known ids, so asking `gene()` for one raises `NotAGene`, not `Unresolved`. So are fish that
appear only in the phenotype file.

Resolve every ZDB id before joining. Never match on symbols: symbols change, the same symbol
can name a gene and its morpholino target, and the history file records ids only.

**A phenotype belongs to a fish, not to a gene.** ZFIN records phenotypes against a fish: a
genotype (alleles, transgenes, a background strain) plus any morpholinos, CRISPRs or TALENs
injected into it. A fish carrying alleles of two genes, or a mutant injected with a morpholino
against another gene, says nothing about either gene alone. `fish_with()` therefore returns
each fish with all its components and an `only_this_gene` flag. A component's affected genes
are:

- every gene the features file records against its allele, joined on the allele's current id
  through the history, so a deficiency reaches every gene it removes even when the fish row
  names only one of them;
- the gene the fish file names, for a morpholino, CRISPR or TALEN, or for an allele that
  carries no construct.

A construct row names the gene whose promoter drives it, and that gene is not affected: a
`Tg(tbx16:EGFP)` reporter in a tbxta mutant does not put that fish in tbx16's results. An
insertional mutant such as tbx16<sup>hi2109Tg</sup> is recorded in the features file as an
allele of tbx16, so it does. A fish is returned for a gene only when a component affects that
gene, and `only_this_gene` is true only when every component affects that gene and nothing
else; a reporter affects no gene, so a fish carrying one is never single-gene.

Two things the components do not carry:

- **Zygosity.** It is in the fish name: `tbx16<sup>b104/b104</sup>` is homozygous and
  `tbx16<sup>b104/+</sup>` heterozygous, and both are `only_this_gene`.
- **Morpholino specificity.** A morpholino fish is a knockdown, and morpholinos have known
  off-target effects. Compare morpholino fish with mutant fish before attributing a phenotype
  to the gene. ZFIN's own guidance on how it assigns phenotypes to multi-allele fish and
  non-standard environments is Bradford et al. 2023 (PMID 36864549).

**A phenotype statement** is an entity, a quality and a tag:

- the entity is a ZFA anatomy term or a GO term (the superterm), optionally refined by a
  subterm and a relation, such as *motile cilium* `part_of` *Kupffer's vesicle*;
- the quality is a PATO term, such as *decreased size*;
- the tag is `abnormal` or `normal`; a `normal` statement records that something was looked at
  and found unaffected;
- each statement also carries its stage range (ZFS stages), publication and environment. The
  environment is a `ZDB-EXP` id. `ZDB-EXP-041102-1` is standard conditions (ZECO:0000103), and
  282 of tbx16's 341 statements use it; ZFIN's `experiment_details.txt` decodes the others.
  This skill reports the id and does not decode it.

## Set up the helper

Standard library only. It downloads each file into `zfin_2026.12.14/`:

1. It writes the download to a temporary file and checks its size and sha256 against the pins.
2. Only then does it move the file into place, with a `.json` sidecar recording the URL,
   snapshot, size and sha256.
3. A cached copy whose sha256 no longer matches is downloaded again.

ZFIN publishes no checksums; the pins are the size and sha256 measured on 2026-12-15. The
archived files have no header line, so the column order is the one documented on
https://zfin.org/downloads, and the pins are what keep it fixed. The helper reads each file once and
checks the size and sha256 of those bytes before parsing them. It then checks that the text is
LF-only and newline-terminated, that every row has the documented number of fields and starts
with a ZDB id, and that every column it uses holds an id of the right type (`ZDB-FISH`,
`ZDB-STAGE`, `ZDB-PUB`, `ZDB-EXP` and so on) or an ontology term. A blank or misplaced id
raises `ZfinError`.

```bash
cat > zfin.py <<'PYEOF'
"""ZFIN download archive 2026.12.14: pinned files, verified, parsed, joined on ZDB ids."""
import hashlib, http.client, json, os, re, tempfile, urllib.error, urllib.request

SNAPSHOT = "2026.12.14"
BASE = "https://zfin.org/downloads/archive/2026.12.14/"
UA = {"User-Agent": "heurekaskills-zfin/1.0"}
# name: (file, bytes, sha256, fields per row) -- measured 2026-12-15. The files have no header
# line; the column order is the one on https://zfin.org/downloads, and the pins fix it.
FILES = {
    "markers": ("genetic_markers.txt", 13586487,
                "46327cec8e0f47068d5330db4a428c5aecd9c668f4871fed7a4353bf966bf689", 5),
    "history": ("zdb_history.txt", 1623989,
                "de0d3d4a41db824f4a3d6798482c6c3bd7e0945d8b78f8b4ef33cfc5fb66cf08", 2),
    "features": ("features-affected-genes.txt", 11713234,
                 "a1f46bd2ebc5e25fae4243fc362a51290b7b619b87f8381cd773b68e5c45addb", 42),
    "fish": ("fish_components_fish.txt", 15504248,
             "6a1c0f05d97390c688c3eb8a972e51a4f897ca2167c17cfaed3b01070b85c3c3", 12),
    "phenotypes": ("phenotype_fish.txt", 56051157,
                   "facf3783d8790ff2f5ed3b77e08c8a40499ac1fdf061c93f0278563f92bf409a", 23),
}
ZDB = re.compile(r"ZDB-[A-Z_]+-\d+-\d+")       # one legacy id in the history has a 5-digit date


def zid(*kinds):
    """A pattern for ZDB ids of the given types, such as zid("FISH") or zid("ALT", "MRPHLNO")."""
    return re.compile(r"ZDB-(%s)-\d+-\d+" % "|".join(kinds))


FISH, STAGE, PUB, EXP, GENO, ALT = (zid(k) for k in ("FISH", "STAGE", "PUB", "EXP", "GENO", "ALT"))
REAGENT_ID = zid("ALT", "MRPHLNO", "CRISPR", "TALEN")
CONSTRUCT = zid("TGCONSTRCT", "ETCONSTRCT", "GTCONSTRCT", "PTCONSTRCT")
TERM = re.compile(r"[A-Za-z]+:\d+")             # ZFA, GO, BFO, PATO ... ontology ids
GENE_TYPES = {"GENE", "GENEP", "LINCRNAG", "LNCRNAG", "MIRNAG", "NCRNAG", "RRNAG", "SCRNAG",
              "SNORNAG", "TRNAG"}
REAGENT = {"ALT": "allele", "MRPHLNO": "morpholino", "CRISPR": "crispr", "TALEN": "talen"}
DEST = "zfin_2026.12.14"


class ZfinError(Exception):
    """A download, checksum or file-format failure. Never means 'no data'."""


class Unresolved(ZfinError):
    """Not a current id in this snapshot's files and not resolvable through zdb_history."""


class Ambiguous(ZfinError):
    """An id that ZFIN's history maps to more than one current id, or that is both current and retired."""

    def __init__(self, zdb_id, current):
        super().__init__(f"{zdb_id} maps to {len(current)} ids: {', '.join(current)}")
        self.current = current


class NotAGene(ZfinError):
    """A current ZDB id that is not a gene (a morpholino, a clone, an allele ...)."""


def _digest_handle(f):
    sha, n = hashlib.sha256(), 0
    for block in iter(lambda: f.read(1 << 20), b""):
        sha.update(block); n += len(block)
    return n, sha.hexdigest()


def _sidecar(path, url, n, sha):
    """Write the sidecar from verified values unless it already says exactly that."""
    want = {"url": url, "snapshot": SNAPSHOT, "bytes": n, "sha256": sha}
    try:
        with open(path + ".json") as f:
            if json.load(f) == want:
                return
    except (OSError, ValueError):
        pass                                          # missing or unreadable: rewrite it
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", suffix=".json.part")
    with os.fdopen(fd, "w") as f:
        json.dump(want, f, indent=1)
    os.replace(tmp, path + ".json")


def fetch(name, dest=DEST):
    """Return the local path of a pinned file, downloading and verifying it if needed."""
    fname, size, sha = FILES[name][:3]
    url, path = BASE + fname, os.path.join(dest, fname)
    os.makedirs(dest, exist_ok=True)
    if os.path.exists(path):
        with open(path, "rb") as f:
            if _digest_handle(f) == (size, sha):     # a bad cached copy falls through and is replaced
                _sidecar(path, url, size, sha)
                return path
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r:
                    length = r.headers.get("Content-Length")
                    if r.status != 200 or length != str(size):     # a 206 or 304 is not the file
                        raise ZfinError(f"{url}: HTTP {r.status}, Content-Length {length}, pinned {size}")
                    got = 0
                    while got <= size:
                        block = r.read(min(1 << 20, size + 1 - got))
                        if not block:
                            break
                        got += len(block); out.write(block)
            except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
                raise ZfinError(f"{url}: {e}") from e
        with open(tmp, "rb") as f:
            n, got_sha = _digest_handle(f)
        if (n, got_sha) != (size, sha):
            raise ZfinError(f"{url}: {n} bytes, sha256 {got_sha}; pinned {size} bytes, sha256 {sha}")
        os.replace(tmp, path)
        _sidecar(path, url, n, got_sha)
        return path
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def rows(name, dest=DEST):
    """Yield the rows of a pinned file as lists of fields, checking the bytes and every row's width."""
    fname, size, sha, ncols = FILES[name]
    with open(fetch(name, dest), "rb") as f:
        data = f.read()                               # read once: the bytes checked are the bytes parsed
    if (len(data), hashlib.sha256(data).hexdigest()) != (size, sha):
        raise ZfinError(f"{fname}: the cached file changed after it was verified")
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as e:
        raise ZfinError(f"{fname}: {e}") from e
    if not text.endswith("\n") or "\r" in text:
        raise ZfinError(f"{fname}: not newline-terminated LF text")
    for i, line in enumerate(text[:-1].split("\n"), 1):
        fields = line.split("\t")
        if len(fields) != ncols or not ZDB.fullmatch(fields[0]):
            raise ZfinError(f"{fname}:{i}: {len(fields)} fields, first {fields[0]!r}; expected {ncols} and a ZDB id")
        yield fields


def _opt(value, pattern):
    return value == "" or bool(pattern.fullmatch(value))


def _walk(start, history, current):
    """Every id in `current` that `start` reaches through zdb_history. A loop raises ZfinError;
    a path ending at an id outside `current` and not retired raises Unresolved."""
    found, done = set(), set()

    def walk(x, path):
        if x in path:
            raise ZfinError(f"{start}: zdb_history loops through {x}")
        if x in done:                                 # converging paths are fine; visit each id once
            return
        done.add(x)
        if x in current:
            found.add(x)
        elif x not in history:
            raise Unresolved(f"{start}: zdb_history leads to {x}, which no {SNAPSHOT} file used here lists")
        for y in sorted(history.get(x, ())):
            walk(y, path | {x})

    walk(start, frozenset())
    return tuple(sorted(found))


_tables = {}


def tables(dest=DEST):
    """Markers, id history, features and fish components, built once from the pinned files."""
    if dest in _tables:
        return _tables[dest]
    markers = {}
    for zid, symbol, name, kind, so in rows("markers", dest):
        if zid in markers or not symbol or not kind or not re.fullmatch(r"SO:\d{7}", so):
            raise ZfinError(f"markers: repeated or malformed row {zid}")
        markers[zid] = {"zdb_id": zid, "symbol": symbol, "name": name, "type": kind, "so": so}
    history = {}
    for old, new in rows("history", dest):
        if not ZDB.fullmatch(new) or old == new:
            raise ZfinError(f"history: malformed row {old} {new}")
        history.setdefault(old, set()).add(new)
    features = {}
    for f in rows("features", dest):
        fid, abbrev, gid, rel, ftype = f[0], f[2], f[4], f[6], f[7]
        if (not ALT.fullmatch(fid) or gid not in markers or not abbrev
                or rel not in ("is allele of", "markers missing", "markers moved")):
            raise ZfinError(f"features: malformed row {fid} {gid} {rel!r}")
        features.setdefault(fid, []).append({"feature": fid, "abbreviation": abbrev, "gene": gid,
                                             "relationship": rel, "feature_type": ftype})
    fish = {}
    for (fid, fname, gid, gsym, aid, asym, cid, csym, bid, bname, genoid, genoname) in rows("fish", dest):
        if (not FISH.fullmatch(fid) or not REAGENT_ID.fullmatch(aid) or (gid and gid not in markers)
                or not _opt(cid, CONSTRUCT) or not _opt(bid, GENO) or not GENO.fullmatch(genoid)):
            raise ZfinError(f"fish: malformed component row {fid} {aid} {gid}")
        rec = fish.setdefault(fid, {"fish": fid, "name": fname, "genotype": genoid, "components": []})
        if (rec["name"], rec["genotype"]) != (fname, genoid):
            raise ZfinError(f"fish: {fid} has two names or genotypes")
        kind, feature = REAGENT[aid.split("-")[1]], None
        if kind == "allele":                          # join to the features file on the current allele id
            if aid in features:
                feature = aid
            elif aid in history:
                try:
                    found = _walk(aid, history, set(features))
                except Unresolved:                    # retired to an allele that affects no gene
                    found = ()
                if len(found) > 1:
                    raise Ambiguous(aid, found)
                feature = found[0] if found else None
        # The genes a component affects: every gene the features file records against its allele
        # (a deficiency covers several), plus the named gene for a knockdown reagent or a plain
        # allele. A construct row names the gene of its promoter, which is not an affected gene.
        affected = {r["gene"] for r in features.get(feature, [])}
        if gid and (kind != "allele" or cid == ""):
            affected.add(gid)
        rec["components"].append({"gene": gid or None, "gene_symbol": gsym or None, "reagent": aid,
                                  "reagent_symbol": asym, "kind": kind, "feature": feature,
                                  "construct": cid or None, "background": bid or None,
                                  "genes": sorted(affected)})
    phenotype_fish = {}
    for r in rows("phenotypes", dest):
        phenotype_fish.setdefault(r[0], r[1])
    # a fish the phenotype file names is a known id, unless the history retires it (a stale row)
    current = set(markers) | set(features) | set(fish) | (set(phenotype_fish) - set(history))
    for rec in fish.values():                         # ids the components name are known ids too
        for c in rec["components"]:
            current |= {c["reagent"], rec["genotype"]} | {x for x in (c["construct"], c["background"]) if x}
    _tables[dest] = (markers, history, features, fish, current, phenotype_fish)
    return _tables[dest]


def resolve(zdb_id, dest=DEST):
    """Every current id a ZDB id reaches: itself if current, plus everything zdb_history leads to.
    More than one id means the history is ambiguous; gene() refuses that."""
    if not isinstance(zdb_id, str) or not ZDB.fullmatch(zdb_id):
        raise ValueError(f"not a ZDB id: {zdb_id!r}")
    history, current = tables(dest)[1], tables(dest)[4]
    if zdb_id not in current and zdb_id not in history:
        raise Unresolved(f"{zdb_id}: not in the {SNAPSHOT} files and not in zdb_history")
    return _walk(zdb_id, history, current)


def gene(zdb_id, dest=DEST):
    """The current gene record for a ZDB id; a split or a conflicting history raises Ambiguous."""
    current = resolve(zdb_id, dest)
    if len(current) > 1:
        raise Ambiguous(zdb_id, current)
    rec = tables(dest)[0].get(current[0])
    if rec is None or rec["type"] not in GENE_TYPES:
        kind = rec["type"] if rec else current[0].split("-")[1]
        raise NotAGene(f"{current[0]} is a {kind}, not a gene")
    return dict(rec, requested=zdb_id, via_history=current[0] != zdb_id)


def alleles(zdb_id, dest=DEST):
    """Features (alleles, deficiencies, translocations) recorded against the gene."""
    g = gene(zdb_id, dest)["zdb_id"]
    return sorted((r for recs in tables(dest)[2].values() for r in recs if r["gene"] == g),
                  key=lambda r: r["feature"])


def fish_with(zdb_id, dest=DEST):
    """Fish (genotype plus reagents) with a component that affects the gene."""
    g = gene(zdb_id, dest)["zdb_id"]
    out = []

    for rec in tables(dest)[3].values():
        if any(g in c["genes"] for c in rec["components"]):
            # single-gene: every component affects this gene and nothing else (a reporter affects
            # no gene, so a fish carrying one is never single-gene)
            out.append(dict(rec, only_this_gene=all(c["genes"] == [g] for c in rec["components"])))
    return sorted(out, key=lambda r: r["fish"])


def fish_without_components(dest=DEST):
    """{fish id: name} for fish in the phenotype file that the components file does not list,
    after following the history. No gene's phenotypes can include them; report them."""
    _, history, _, fish, current, phenotype_fish = tables(dest)
    out = {}
    for fid, name in phenotype_fish.items():
        target = resolve(fid, dest) if fid in history else (fid,)
        if not any(t in fish for t in target):
            out[fid] = name
    return dict(sorted(out.items()))


def phenotypes(zdb_id, dest=DEST):
    """Phenotype statements of every fish with a component that affects the gene."""
    mine = {r["fish"]: r for r in fish_with(zdb_id, dest)}
    history = tables(dest)[1]
    out = []
    for r in rows("phenotypes", dest):
        if not (FISH.fullmatch(r[0]) and STAGE.fullmatch(r[2]) and STAGE.fullmatch(r[4]) and TERM.fullmatch(r[10])
                and re.fullmatch(r"PATO:\d{7}", r[12]) and r[14] in ("abnormal", "normal")
                and PUB.fullmatch(r[21]) and EXP.fullmatch(r[22])
                and all(_opt(r[i], TERM) for i in (6, 8, 15, 17, 19))):
            raise ZfinError(f"phenotypes: malformed row for {r[0]}")
        fid = r[0]
        if fid in history:                            # retired, or current and retired: follow it
            target = resolve(fid, dest)
            if len(target) != 1:
                raise Ambiguous(fid, target)
            fid = target[0]
        fish = mine.get(fid)
        if fish is None:                              # another gene's fish, or a fish with no
            continue                                  # components: fish_without_components()
        if fid == r[0] and fish["name"] != r[1]:
            raise ZfinError(f"phenotypes: {r[0]} is named {r[1]!r} here and {fish['name']!r} in fish components")
        out.append({"fish": fid, "fish_name": fish["name"], "only_this_gene": fish["only_this_gene"],
                    "tag": r[14], "stage": (r[3], r[5]), "stage_ids": (r[2], r[4]),
                    "entity": (r[6] or None, r[8] or None, r[10]), "entity_names": (r[7], r[9], r[11]),
                    "quality": r[12], "quality_name": r[13],
                    "entity2": (r[15] or None, r[17] or None, r[19] or None) if r[19] else None,
                    "publication": r[21], "environment": r[22]})
    return out
PYEOF
```

## Get the files

The five files total about 98 MB. On 2026-12-15 they downloaded in about 95 seconds, most of
it the 56 MB phenotype file.

```python
import json
import zfin as z

for name in z.FILES:
    path = z.fetch(name)
    meta = json.load(open(path + ".json"))
    print(f"{name:11} {meta['bytes']:>9} bytes  sha256 {meta['sha256'][:16]}…  {path}")
```

Output, 2026-12-15:

```text
markers      13586487 bytes  sha256 46327cec8e0f4706…  zfin_2026.12.14/genetic_markers.txt
history       1623989 bytes  sha256 de0d3d4a41db824f…  zfin_2026.12.14/zdb_history.txt
features     11713234 bytes  sha256 a1f46bd2ebc5e25f…  zfin_2026.12.14/features-affected-genes.txt
fish         15504248 bytes  sha256 6a1c0f05d97390c6…  zfin_2026.12.14/fish_components_fish.txt
phenotypes   56051157 bytes  sha256 facf3783d8790ff2…  zfin_2026.12.14/phenotype_fish.txt
```

## Resolve a ZDB id

```python
import zfin as z

for zid in ["ZDB-GENE-990615-5", "ZDB-GENE-030131-5203", "ZDB-GENE-990415-21",
            "ZDB-GENE-050417-48", "ZDB-MRPHLNO-051107-1", "ZDB-GENE-990101-99999"]:
    try:
        g = z.gene(zid)
        print(f"{zid:24} -> {g['zdb_id']} {g['symbol']} ({g['type']}), via_history={g['via_history']}")
    except z.Ambiguous as e:
        markers = z.tables()[0]
        names = [markers[c]["symbol"] if c in markers else "(not a gene)" for c in e.current]
        print(f"{zid:24} -> Ambiguous: {', '.join(f'{c} {n}' for c, n in zip(e.current, names))}")
    except z.ZfinError as e:
        print(f"{zid:24} -> {type(e).__name__}: {e}")
```

Output, 2026-12-15:

```text
ZDB-GENE-990615-5        -> ZDB-GENE-990615-5 tbx16 (GENE), via_history=False
ZDB-GENE-030131-5203     -> ZDB-GENE-990615-5 tbx16 (GENE), via_history=True
ZDB-GENE-990415-21       -> Ambiguous: ZDB-GENE-000329-1 actb1, ZDB-GENE-000329-3 actb2
ZDB-GENE-050417-48       -> Ambiguous: ZDB-GENE-050417-48 zgc:110716, ZDB-GENE-080522-3 bicc1b
ZDB-MRPHLNO-051107-1     -> NotAGene: ZDB-MRPHLNO-051107-1 is a MRPHLNO, not a gene
ZDB-GENE-990101-99999    -> Unresolved: ZDB-GENE-990101-99999: not in the 2026.12.14 files and not in zdb_history
```

`via_history` is true when the id you gave was retired. Keep it in your output: a reader can
then see which joins went through ZFIN's history.

## Alleles and fish of a gene

```python
from collections import Counter
import zfin as z

TBX16 = "ZDB-GENE-990615-5"
for a in z.alleles(TBX16):
    if a["abbreviation"] in ("b104", "m423", "tq5"):
        print(a["feature"], a["abbreviation"], a["relationship"], a["feature_type"])
print(len(z.alleles(TBX16)), "features recorded against tbx16")

fish = z.fish_with(TBX16)
kinds = Counter(c["kind"] for f in fish for c in f["components"] if c["gene"] == TBX16)
print(len(fish), "fish carry a tbx16 component;", sum(f["only_this_gene"] for f in fish),
      "of them touch no other gene;", dict(kinds))
for f in fish:
    if f["fish"] in ("ZDB-FISH-150901-1216", "ZDB-FISH-150901-105", "ZDB-FISH-150901-17558"):
        parts = [(c["kind"], c["reagent_symbol"], c["gene_symbol"]) for c in f["components"]]
        print(f["fish"], f["name"], "only_this_gene" if f["only_this_gene"] else "with other genes", parts)
```

Output, 2026-12-15:

```text
ZDB-ALT-980203-1678 tq5 is allele of SEQUENCE_VARIANT
ZDB-ALT-980203-571 m423 is allele of POINT_MUTATION
ZDB-ALT-980224-16 b104 is allele of INDEL
15 features recorded against tbx16
61 fish carry a tbx16 component; 30 of them touch no other gene; {'morpholino': 27, 'allele': 41}
ZDB-FISH-150901-105 WT + MO4-tbx16 only_this_gene [('morpholino', 'MO4-tbx16', 'tbx16')]
ZDB-FISH-150901-1216 tbx16<sup>b104/b104</sup> only_this_gene [('allele', 'b104', 'tbx16')]
ZDB-FISH-150901-17558 tbx16<sup>b104/b104</sup>; tbxta<sup>b160/b160</sup> (AB) with other genes [('allele', 'b160', 'tbxta'), ('allele', 'b104', 'tbx16')]
```

`alleles()` returns ZFIN's features recorded against the gene. Most are `is allele of`;
deficiencies and translocations that remove or move a gene are recorded as `markers missing`
and `markers moved`. The fish counts are per component: a fish injected with two tbx16
morpholinos counts twice.

## Phenotypes: credit the fish

```python
from collections import Counter
import zfin as z

TBX16 = "ZDB-GENE-990615-5"
ph = z.phenotypes(TBX16)
print(len(ph), "statements;", dict(Counter(p["tag"] for p in ph)), ";",
      sum(p["only_this_gene"] for p in ph), "from fish that touch no other gene")

wild = z.fish_without_components()
print(len(wild), "phenotype fish have no components:", ", ".join(sorted(wild.values())[:6]), "…")

# Credit the fish, not the gene: group abnormal statements by fish
by_fish = Counter((p["fish"], p["fish_name"], p["only_this_gene"]) for p in ph if p["tag"] == "abnormal")
for (fid, name, alone), n in by_fish.most_common(4):
    print(f"{n:3}  {fid}  {name}  {'tbx16 only' if alone else 'with other genes'}")

mut = [p for p in ph if p["fish"] == "ZDB-FISH-150901-1216" and p["tag"] == "abnormal"]
for p in sorted(mut, key=lambda p: (p["entity_names"][2], p["quality_name"]))[:4]:
    sub, rel, sup = p["entity_names"]
    entity = f"{sub} {rel} {sup}" if sub else sup
    print(" ", p["stage"][0], "|", entity, "|", p["quality_name"], "|", p["publication"])
```

Output, 2026-12-15:

```text
341 statements; {'abnormal': 327, 'normal': 14} ; 235 from fish that touch no other gene
17 phenotype fish have no components: AB, AB/EKW, AB/TL, AB/TU, ABO, C32 …
 67  ZDB-FISH-150901-1216  tbx16<sup>b104/b104</sup>  tbx16 only
 40  ZDB-FISH-150901-7003  tbx16<sup>b104/b104</sup> (AB)  tbx16 only
 31  ZDB-FISH-150901-1516  AB + MO3-tbx16  tbx16 only
 18  ZDB-FISH-150901-20406  tbx16<sup>hi2109Tg/hi2109Tg</sup>  tbx16 only
  Segmentation:5-9 somites | motile cilium part_of Kupffer's vesicle | decreased amount | ZDB-PUB-130927-31
  Segmentation:5-9 somites | motile cilium part_of Kupffer's vesicle | decreased length | ZDB-PUB-130927-31
  Segmentation:5-9 somites | Kupffer's vesicle | decreased size | ZDB-PUB-130927-31
  Segmentation:5-9 somites | Kupffer's vesicle | malformed | ZDB-PUB-130927-31
```

A phenotype row whose fish id the history lists is joined through it, and an id that reaches
more than one current fish raises `Ambiguous`. Fish in the phenotype file that the components
file does not list cannot belong to any gene's results; `fish_without_components()` reports
them instead of dropping them silently. In 2026.12.14 there are 17, all wild-type strains such
as AB, TU and WT.

To summarise what a gene does, start from the `only_this_gene` statements, keep mutant and
morpholino fish apart, and read the fish name for zygosity. Statements from fish that touch
other genes describe the combination, such as a tbx16; tbxta double mutant, not tbx16.

## Joining to other skills

The Alliance writes ZFIN gene ids with a `ZFIN:` prefix, as it writes `MGI:` for mouse, so
`ZFIN:ZDB-GENE-990615-5` is tbx16 in `alliance-genome` (checked live on 2026-12-15). Resolve
first, and keep the reason for any id that does not give exactly one current gene instead of
dropping it. A download, checksum or format failure is not a mapping result, so the example
lets a plain `ZfinError` raise.

```python
import zfin as z

def alliance_curie(zid):
    """One current gene id as the Alliance writes it, or None with the reason. A download,
    checksum or format failure (a plain ZfinError) is not a mapping result: it raises."""
    try:
        return "ZFIN:" + z.gene(zid)["zdb_id"], None
    except z.Ambiguous as e:
        return None, "maps to " + ", ".join(e.current)
    except (z.Unresolved, z.NotAGene) as e:
        return None, type(e).__name__

for zid in ["ZDB-GENE-030131-5203", "ZDB-GENE-990415-21", "ZDB-GENE-990101-99999"]:
    print(zid, *alliance_curie(zid))
```

Output, 2026-12-15:

```text
ZDB-GENE-030131-5203 ZFIN:ZDB-GENE-990615-5 None
ZDB-GENE-990415-21 None maps to ZDB-GENE-000329-1, ZDB-GENE-000329-3
ZDB-GENE-990101-99999 None Unresolved
```

`bgee` keys zebrafish genes by Ensembl id (`ENSDARG…`), which these five files do not carry.
ZFIN's `ensembl_1_to_1.txt` in the same archive maps them; read it with the same pinning
approach.

## Not covered

- Wild-type expression (`wildtype-expression_fish.txt`, `xpat_stage_anatomy.txt`); use `bgee`
  for expression across stages and anatomy.
- Disease models and orthology; use `alliance-genome`.
- `Morpholinos.txt`. Its notes column contains line breaks inside fields, so it is not
  line-delimited. The morpholino-to-gene link it carries is already in the fish components.

## Try it

Self-contained: it makes its own directory, writes the helper, downloads the five pinned files
(about 98 MB), checks durable facts of the 2026.12.14 snapshot, then feeds each guard a stubbed
bad download, file or row so a broken guard fails here.

Archived files do not change, so every value below is exact for 2026.12.14. These are the
invariants:

- 205,859 markers, 39,532 retired ids, 59,325 features and 57,218 fish;
- `ZDB-GENE-030131-5203` resolves to tbx16 (`ZDB-GENE-990615-5`);
- `ZDB-GENE-990415-21` is refused as a split into actb1 and actb2;
- tbx16 has 15 features, 61 fish, 30 of them touching no other gene, and 341 phenotype
  statements, 327 of them abnormal;
- tbx16<sup>b104/b104</sup> alone has 67 abnormal statements;
- 17 phenotype fish have no components, all wild-type strains.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > zfin.py <<'PYEOF'
"""ZFIN download archive 2026.12.14: pinned files, verified, parsed, joined on ZDB ids."""
import hashlib, http.client, json, os, re, tempfile, urllib.error, urllib.request

SNAPSHOT = "2026.12.14"
BASE = "https://zfin.org/downloads/archive/2026.12.14/"
UA = {"User-Agent": "heurekaskills-zfin/1.0"}
# name: (file, bytes, sha256, fields per row) -- measured 2026-12-15. The files have no header
# line; the column order is the one on https://zfin.org/downloads, and the pins fix it.
FILES = {
    "markers": ("genetic_markers.txt", 13586487,
                "46327cec8e0f47068d5330db4a428c5aecd9c668f4871fed7a4353bf966bf689", 5),
    "history": ("zdb_history.txt", 1623989,
                "de0d3d4a41db824f4a3d6798482c6c3bd7e0945d8b78f8b4ef33cfc5fb66cf08", 2),
    "features": ("features-affected-genes.txt", 11713234,
                 "a1f46bd2ebc5e25fae4243fc362a51290b7b619b87f8381cd773b68e5c45addb", 42),
    "fish": ("fish_components_fish.txt", 15504248,
             "6a1c0f05d97390c688c3eb8a972e51a4f897ca2167c17cfaed3b01070b85c3c3", 12),
    "phenotypes": ("phenotype_fish.txt", 56051157,
                   "facf3783d8790ff2f5ed3b77e08c8a40499ac1fdf061c93f0278563f92bf409a", 23),
}
ZDB = re.compile(r"ZDB-[A-Z_]+-\d+-\d+")       # one legacy id in the history has a 5-digit date


def zid(*kinds):
    """A pattern for ZDB ids of the given types, such as zid("FISH") or zid("ALT", "MRPHLNO")."""
    return re.compile(r"ZDB-(%s)-\d+-\d+" % "|".join(kinds))


FISH, STAGE, PUB, EXP, GENO, ALT = (zid(k) for k in ("FISH", "STAGE", "PUB", "EXP", "GENO", "ALT"))
REAGENT_ID = zid("ALT", "MRPHLNO", "CRISPR", "TALEN")
CONSTRUCT = zid("TGCONSTRCT", "ETCONSTRCT", "GTCONSTRCT", "PTCONSTRCT")
TERM = re.compile(r"[A-Za-z]+:\d+")             # ZFA, GO, BFO, PATO ... ontology ids
GENE_TYPES = {"GENE", "GENEP", "LINCRNAG", "LNCRNAG", "MIRNAG", "NCRNAG", "RRNAG", "SCRNAG",
              "SNORNAG", "TRNAG"}
REAGENT = {"ALT": "allele", "MRPHLNO": "morpholino", "CRISPR": "crispr", "TALEN": "talen"}
DEST = "zfin_2026.12.14"


class ZfinError(Exception):
    """A download, checksum or file-format failure. Never means 'no data'."""


class Unresolved(ZfinError):
    """Not a current id in this snapshot's files and not resolvable through zdb_history."""


class Ambiguous(ZfinError):
    """An id that ZFIN's history maps to more than one current id, or that is both current and retired."""

    def __init__(self, zdb_id, current):
        super().__init__(f"{zdb_id} maps to {len(current)} ids: {', '.join(current)}")
        self.current = current


class NotAGene(ZfinError):
    """A current ZDB id that is not a gene (a morpholino, a clone, an allele ...)."""


def _digest_handle(f):
    sha, n = hashlib.sha256(), 0
    for block in iter(lambda: f.read(1 << 20), b""):
        sha.update(block); n += len(block)
    return n, sha.hexdigest()


def _sidecar(path, url, n, sha):
    """Write the sidecar from verified values unless it already says exactly that."""
    want = {"url": url, "snapshot": SNAPSHOT, "bytes": n, "sha256": sha}
    try:
        with open(path + ".json") as f:
            if json.load(f) == want:
                return
    except (OSError, ValueError):
        pass                                          # missing or unreadable: rewrite it
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", suffix=".json.part")
    with os.fdopen(fd, "w") as f:
        json.dump(want, f, indent=1)
    os.replace(tmp, path + ".json")


def fetch(name, dest=DEST):
    """Return the local path of a pinned file, downloading and verifying it if needed."""
    fname, size, sha = FILES[name][:3]
    url, path = BASE + fname, os.path.join(dest, fname)
    os.makedirs(dest, exist_ok=True)
    if os.path.exists(path):
        with open(path, "rb") as f:
            if _digest_handle(f) == (size, sha):     # a bad cached copy falls through and is replaced
                _sidecar(path, url, size, sha)
                return path
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r:
                    length = r.headers.get("Content-Length")
                    if r.status != 200 or length != str(size):     # a 206 or 304 is not the file
                        raise ZfinError(f"{url}: HTTP {r.status}, Content-Length {length}, pinned {size}")
                    got = 0
                    while got <= size:
                        block = r.read(min(1 << 20, size + 1 - got))
                        if not block:
                            break
                        got += len(block); out.write(block)
            except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
                raise ZfinError(f"{url}: {e}") from e
        with open(tmp, "rb") as f:
            n, got_sha = _digest_handle(f)
        if (n, got_sha) != (size, sha):
            raise ZfinError(f"{url}: {n} bytes, sha256 {got_sha}; pinned {size} bytes, sha256 {sha}")
        os.replace(tmp, path)
        _sidecar(path, url, n, got_sha)
        return path
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def rows(name, dest=DEST):
    """Yield the rows of a pinned file as lists of fields, checking the bytes and every row's width."""
    fname, size, sha, ncols = FILES[name]
    with open(fetch(name, dest), "rb") as f:
        data = f.read()                               # read once: the bytes checked are the bytes parsed
    if (len(data), hashlib.sha256(data).hexdigest()) != (size, sha):
        raise ZfinError(f"{fname}: the cached file changed after it was verified")
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as e:
        raise ZfinError(f"{fname}: {e}") from e
    if not text.endswith("\n") or "\r" in text:
        raise ZfinError(f"{fname}: not newline-terminated LF text")
    for i, line in enumerate(text[:-1].split("\n"), 1):
        fields = line.split("\t")
        if len(fields) != ncols or not ZDB.fullmatch(fields[0]):
            raise ZfinError(f"{fname}:{i}: {len(fields)} fields, first {fields[0]!r}; expected {ncols} and a ZDB id")
        yield fields


def _opt(value, pattern):
    return value == "" or bool(pattern.fullmatch(value))


def _walk(start, history, current):
    """Every id in `current` that `start` reaches through zdb_history. A loop raises ZfinError;
    a path ending at an id outside `current` and not retired raises Unresolved."""
    found, done = set(), set()

    def walk(x, path):
        if x in path:
            raise ZfinError(f"{start}: zdb_history loops through {x}")
        if x in done:                                 # converging paths are fine; visit each id once
            return
        done.add(x)
        if x in current:
            found.add(x)
        elif x not in history:
            raise Unresolved(f"{start}: zdb_history leads to {x}, which no {SNAPSHOT} file used here lists")
        for y in sorted(history.get(x, ())):
            walk(y, path | {x})

    walk(start, frozenset())
    return tuple(sorted(found))


_tables = {}


def tables(dest=DEST):
    """Markers, id history, features and fish components, built once from the pinned files."""
    if dest in _tables:
        return _tables[dest]
    markers = {}
    for zid, symbol, name, kind, so in rows("markers", dest):
        if zid in markers or not symbol or not kind or not re.fullmatch(r"SO:\d{7}", so):
            raise ZfinError(f"markers: repeated or malformed row {zid}")
        markers[zid] = {"zdb_id": zid, "symbol": symbol, "name": name, "type": kind, "so": so}
    history = {}
    for old, new in rows("history", dest):
        if not ZDB.fullmatch(new) or old == new:
            raise ZfinError(f"history: malformed row {old} {new}")
        history.setdefault(old, set()).add(new)
    features = {}
    for f in rows("features", dest):
        fid, abbrev, gid, rel, ftype = f[0], f[2], f[4], f[6], f[7]
        if (not ALT.fullmatch(fid) or gid not in markers or not abbrev
                or rel not in ("is allele of", "markers missing", "markers moved")):
            raise ZfinError(f"features: malformed row {fid} {gid} {rel!r}")
        features.setdefault(fid, []).append({"feature": fid, "abbreviation": abbrev, "gene": gid,
                                             "relationship": rel, "feature_type": ftype})
    fish = {}
    for (fid, fname, gid, gsym, aid, asym, cid, csym, bid, bname, genoid, genoname) in rows("fish", dest):
        if (not FISH.fullmatch(fid) or not REAGENT_ID.fullmatch(aid) or (gid and gid not in markers)
                or not _opt(cid, CONSTRUCT) or not _opt(bid, GENO) or not GENO.fullmatch(genoid)):
            raise ZfinError(f"fish: malformed component row {fid} {aid} {gid}")
        rec = fish.setdefault(fid, {"fish": fid, "name": fname, "genotype": genoid, "components": []})
        if (rec["name"], rec["genotype"]) != (fname, genoid):
            raise ZfinError(f"fish: {fid} has two names or genotypes")
        kind, feature = REAGENT[aid.split("-")[1]], None
        if kind == "allele":                          # join to the features file on the current allele id
            if aid in features:
                feature = aid
            elif aid in history:
                try:
                    found = _walk(aid, history, set(features))
                except Unresolved:                    # retired to an allele that affects no gene
                    found = ()
                if len(found) > 1:
                    raise Ambiguous(aid, found)
                feature = found[0] if found else None
        # The genes a component affects: every gene the features file records against its allele
        # (a deficiency covers several), plus the named gene for a knockdown reagent or a plain
        # allele. A construct row names the gene of its promoter, which is not an affected gene.
        affected = {r["gene"] for r in features.get(feature, [])}
        if gid and (kind != "allele" or cid == ""):
            affected.add(gid)
        rec["components"].append({"gene": gid or None, "gene_symbol": gsym or None, "reagent": aid,
                                  "reagent_symbol": asym, "kind": kind, "feature": feature,
                                  "construct": cid or None, "background": bid or None,
                                  "genes": sorted(affected)})
    phenotype_fish = {}
    for r in rows("phenotypes", dest):
        phenotype_fish.setdefault(r[0], r[1])
    # a fish the phenotype file names is a known id, unless the history retires it (a stale row)
    current = set(markers) | set(features) | set(fish) | (set(phenotype_fish) - set(history))
    for rec in fish.values():                         # ids the components name are known ids too
        for c in rec["components"]:
            current |= {c["reagent"], rec["genotype"]} | {x for x in (c["construct"], c["background"]) if x}
    _tables[dest] = (markers, history, features, fish, current, phenotype_fish)
    return _tables[dest]


def resolve(zdb_id, dest=DEST):
    """Every current id a ZDB id reaches: itself if current, plus everything zdb_history leads to.
    More than one id means the history is ambiguous; gene() refuses that."""
    if not isinstance(zdb_id, str) or not ZDB.fullmatch(zdb_id):
        raise ValueError(f"not a ZDB id: {zdb_id!r}")
    history, current = tables(dest)[1], tables(dest)[4]
    if zdb_id not in current and zdb_id not in history:
        raise Unresolved(f"{zdb_id}: not in the {SNAPSHOT} files and not in zdb_history")
    return _walk(zdb_id, history, current)


def gene(zdb_id, dest=DEST):
    """The current gene record for a ZDB id; a split or a conflicting history raises Ambiguous."""
    current = resolve(zdb_id, dest)
    if len(current) > 1:
        raise Ambiguous(zdb_id, current)
    rec = tables(dest)[0].get(current[0])
    if rec is None or rec["type"] not in GENE_TYPES:
        kind = rec["type"] if rec else current[0].split("-")[1]
        raise NotAGene(f"{current[0]} is a {kind}, not a gene")
    return dict(rec, requested=zdb_id, via_history=current[0] != zdb_id)


def alleles(zdb_id, dest=DEST):
    """Features (alleles, deficiencies, translocations) recorded against the gene."""
    g = gene(zdb_id, dest)["zdb_id"]
    return sorted((r for recs in tables(dest)[2].values() for r in recs if r["gene"] == g),
                  key=lambda r: r["feature"])


def fish_with(zdb_id, dest=DEST):
    """Fish (genotype plus reagents) with a component that affects the gene."""
    g = gene(zdb_id, dest)["zdb_id"]
    out = []

    for rec in tables(dest)[3].values():
        if any(g in c["genes"] for c in rec["components"]):
            # single-gene: every component affects this gene and nothing else (a reporter affects
            # no gene, so a fish carrying one is never single-gene)
            out.append(dict(rec, only_this_gene=all(c["genes"] == [g] for c in rec["components"])))
    return sorted(out, key=lambda r: r["fish"])


def fish_without_components(dest=DEST):
    """{fish id: name} for fish in the phenotype file that the components file does not list,
    after following the history. No gene's phenotypes can include them; report them."""
    _, history, _, fish, current, phenotype_fish = tables(dest)
    out = {}
    for fid, name in phenotype_fish.items():
        target = resolve(fid, dest) if fid in history else (fid,)
        if not any(t in fish for t in target):
            out[fid] = name
    return dict(sorted(out.items()))


def phenotypes(zdb_id, dest=DEST):
    """Phenotype statements of every fish with a component that affects the gene."""
    mine = {r["fish"]: r for r in fish_with(zdb_id, dest)}
    history = tables(dest)[1]
    out = []
    for r in rows("phenotypes", dest):
        if not (FISH.fullmatch(r[0]) and STAGE.fullmatch(r[2]) and STAGE.fullmatch(r[4]) and TERM.fullmatch(r[10])
                and re.fullmatch(r"PATO:\d{7}", r[12]) and r[14] in ("abnormal", "normal")
                and PUB.fullmatch(r[21]) and EXP.fullmatch(r[22])
                and all(_opt(r[i], TERM) for i in (6, 8, 15, 17, 19))):
            raise ZfinError(f"phenotypes: malformed row for {r[0]}")
        fid = r[0]
        if fid in history:                            # retired, or current and retired: follow it
            target = resolve(fid, dest)
            if len(target) != 1:
                raise Ambiguous(fid, target)
            fid = target[0]
        fish = mine.get(fid)
        if fish is None:                              # another gene's fish, or a fish with no
            continue                                  # components: fish_without_components()
        if fid == r[0] and fish["name"] != r[1]:
            raise ZfinError(f"phenotypes: {r[0]} is named {r[1]!r} here and {fish['name']!r} in fish components")
        out.append({"fish": fid, "fish_name": fish["name"], "only_this_gene": fish["only_this_gene"],
                    "tag": r[14], "stage": (r[3], r[5]), "stage_ids": (r[2], r[4]),
                    "entity": (r[6] or None, r[8] or None, r[10]), "entity_names": (r[7], r[9], r[11]),
                    "quality": r[12], "quality_name": r[13],
                    "entity2": (r[15] or None, r[17] or None, r[19] or None) if r[19] else None,
                    "publication": r[21], "environment": r[22]})
    return out
PYEOF
cat > tryit.py <<'PYEOF'
import hashlib, io, os, sys, tempfile, urllib.request
sys.path.insert(0, os.getcwd())
import zfin as z

def ok(cond, what):
    if not cond:
        sys.exit(f"FAIL: {what}")
    print("ok  ", what)

def raises(kind, fn, what):
    try:
        fn()
    except kind as e:
        print("ok  ", what, "->", type(e).__name__)
        return e
    except Exception as e:
        sys.exit(f"FAIL: {what}: raised {type(e).__name__}: {e}")
    sys.exit(f"FAIL: {what}: did not raise {kind.__name__}")

TBX16 = "ZDB-GENE-990615-5"
# --- live, against the pinned archive snapshot 2026.12.14 (archived files do not change) ---
markers, history, features, fish, current, phenotype_fish = z.tables()
ok((len(markers), len(history), len(features), len(fish)) == (205859, 39532, 59325, 57218),
   "table sizes for snapshot 2026.12.14")
g = z.gene(TBX16)
ok((g["symbol"], g["type"], g["via_history"]) == ("tbx16", "GENE", False), "ZDB-GENE-990615-5 is tbx16")
g = z.gene("ZDB-GENE-030131-5203")
ok((g["zdb_id"], g["via_history"]) == (TBX16, True), "a merged id resolves to tbx16 through zdb_history")
e = raises(z.Ambiguous, lambda: z.gene("ZDB-GENE-990415-21"), "a split id is refused")
ok(e.current == ("ZDB-GENE-000329-1", "ZDB-GENE-000329-3"), "the split names actb1 and actb2")
e = raises(z.Ambiguous, lambda: z.gene("ZDB-GENE-050417-48"), "an id both current and retired is refused")
ok(e.current == ("ZDB-GENE-050417-48", "ZDB-GENE-080522-3"), "the conflict names both ids")
raises(z.NotAGene, lambda: z.gene("ZDB-MRPHLNO-051107-1"), "a morpholino id is not a gene")
raises(z.Unresolved, lambda: z.gene("ZDB-GENE-990101-99999"), "an unknown id is Unresolved, not empty")
raises(ValueError, lambda: z.resolve("tbx16"), "a symbol is not a ZDB id")
al = {a["abbreviation"]: a for a in z.alleles(TBX16)}
ok(len(al) == 15 and (al["b104"]["feature"], al["b104"]["feature_type"]) == ("ZDB-ALT-980224-16", "INDEL"),
   "15 features of tbx16, including b104 (an indel)")
fw = {f["fish"]: f for f in z.fish_with(TBX16)}
ok(len(fw) == 61 and sum(f["only_this_gene"] for f in fw.values()) == 30, "61 fish carry tbx16, 30 touch no other gene")
ok(fw["ZDB-FISH-150901-1216"]["only_this_gene"] and not fw["ZDB-FISH-150901-17558"]["only_this_gene"],
   "tbx16 b104/b104 alone is single-gene; with tbxta b160/b160 it is not")
ok([c["kind"] for c in fw["ZDB-FISH-150901-105"]["components"]] == ["morpholino"], "WT + MO4-tbx16 is a knockdown")
wt = z.fish_without_components()
ok(len(wt) == 17 and wt["ZDB-FISH-150901-29105"] == "WT" and "AB/TU" in wt.values(),
   "17 phenotype fish have no components (wild-type strains such as WT and AB/TU)")
ph = z.phenotypes(TBX16)
ok((len(ph), sum(p["tag"] == "abnormal" for p in ph), sum(p["only_this_gene"] for p in ph)) == (341, 327, 235),
   "341 phenotype statements, 327 abnormal, 235 from single-gene fish")
ok(sum(p["fish"] == "ZDB-FISH-150901-1216" and p["tag"] == "abnormal" for p in ph) == 67,
   "67 abnormal statements for tbx16 b104/b104")

# --- stubbed failures: each guard must fire ---
dest = tempfile.mkdtemp()
real_urlopen, real_files = urllib.request.urlopen, dict(z.FILES)

class Resp(io.BytesIO):
    taken = 0
    def __init__(self, body, length, status):
        super().__init__(body); self.status = status; self.headers = {"Content-Length": length}
    def read(self, n=-1):
        block = super().read(n); Resp.taken += len(block); return block
    def __enter__(self): return self
    def __exit__(self, *a): self.close()

def serve(body, length, status=200):
    urllib.request.urlopen = lambda *a, **k: Resp(body, length, status)

good = open(z.fetch("history"), "rb").read()
n = str(len(good))
serve(good, n, 206)
raises(z.ZfinError, lambda: z.fetch("history", dest), "a 206 reply, even with the right bytes")
serve(good, "1")
raises(z.ZfinError, lambda: z.fetch("history", dest), "a Content-Length other than the pinned size")
serve(good[:-1] + b"X", n)
raises(z.ZfinError, lambda: z.fetch("history", dest), "same size, wrong sha256")
serve(good + b"X" * 5_000_000, n)
Resp.taken = 0
raises(z.ZfinError, lambda: z.fetch("history", dest), "a body longer than the pinned size")
ok(Resp.taken <= len(good) + 1, "the read stops one byte past the pinned size")
short = good[:-1]
z.FILES["history"] = ("zdb_history.txt", len(short) + 1, hashlib.sha256(short).hexdigest(), 2)
serve(short, str(len(short) + 1))
raises(z.ZfinError, lambda: z.fetch("history", dest), "a body one byte short whose sha256 matches the pin")
z.FILES["history"] = real_files["history"]
ok(os.listdir(dest) == [], "a failed download leaves nothing behind")
p = os.path.join(dest, "zdb_history.txt")
open(p, "wb").write(good[:-1] + b"X")
serve(good, n)
ok(z.fetch("history", dest) == p and open(p, "rb").read() == good, "a corrupt cache is fetched again")
open(p + ".json", "w").write('{"url": ')
z.fetch("history", dest)
import json
ok(json.load(open(p + ".json"))["sha256"] == z.FILES["history"][2], "a partial sidecar is rewritten")
urllib.request.urlopen = real_urlopen

def files(**texts):
    """A stub snapshot: each named file holds its text and is pinned to it."""
    d = tempfile.mkdtemp()
    for name, text in texts.items():
        fname, _, _, ncols = real_files[name]
        data = text.encode("utf-8") if isinstance(text, str) else text
        open(os.path.join(d, fname), "wb").write(data)
        z.FILES[name] = (fname, len(data), hashlib.sha256(data).hexdigest(), ncols)
    z._tables.clear()
    return d

def rows_of(name, text):
    return list(z.rows(name, files(**{name: text})))

H = "ZDB-GENE-000607-28\tZDB-GENE-990615-5\n"
ok(rows_of("history", H) == [["ZDB-GENE-000607-28", "ZDB-GENE-990615-5"]], "a well-formed stub file parses")
raises(z.ZfinError, lambda: rows_of("history", H + "ZDB-GENE-1-1\tZDB-GENE-2-2\tx\n"), "a row with 3 fields")
raises(z.ZfinError, lambda: rows_of("history", H + "tbx16\tZDB-GENE-990615-5\n"), "a row not starting with a ZDB id")
raises(z.ZfinError, lambda: rows_of("history", H.replace("\n", "\r\n")), "CRLF line ends")
raises(z.ZfinError, lambda: rows_of("history", H.rstrip("\n")), "a file cut mid-line (no final newline)")
raises(z.ZfinError, lambda: rows_of("history", H + "\n"), "an empty line")
raises(z.ZfinError, lambda: rows_of("history", ""), "an empty file")
raises(z.ZfinError, lambda: rows_of("history", H.encode() + b"ZDB-GENE-1-1\tZDB-GENE-2-\xff2\n"),
       "bytes that are not UTF-8")
raises(z.ZfinError, lambda: rows_of("history", "\n"), "a file holding one empty line")
d = files(history=H)
gen = z.rows("history", d)
real_fetch = z.fetch
z.fetch = lambda name, dest=None: (open(os.path.join(d, "zdb_history.txt"), "ab").write(b"ZDB-GENE-9-9\tZDB-GENE-8-8\n")
                                   and os.path.join(d, "zdb_history.txt"))
raises(z.ZfinError, lambda: next(gen), "a file changed after it was verified")
z.fetch = real_fetch

M = ("ZDB-GENE-990615-5\ttbx16\tT-box transcription factor 16\tGENE\tSO:0001217\n"
     "ZDB-GENE-980526-437\ttbxta\tT-box transcription factor Ta\tGENE\tSO:0001217\n"
     "ZDB-MRPHLNO-051107-1\tMO1-tbx16\tMO1-tbx16\tMRPHLNO\tSO:0000034\n")
F = "ZDB-ALT-980224-16\tSO:1000032\tb104\ttbx16\tZDB-GENE-990615-5\tSO:0001217\tis allele of\tINDEL" + "\t" * 34 + "\n"
FC = ("ZDB-FISH-1-1\ttbx16<sup>b104/b104</sup>\tZDB-GENE-990615-5\ttbx16\tZDB-ALT-980224-16\tb104"
      "\t\t\t\t\tZDB-GENO-1-1\ttbx16<sup>b104/b104</sup>\n")
P = ("ZDB-FISH-1-1\ttbx16<sup>b104/b104</sup>\tZDB-STAGE-1-1\tBud\tZDB-STAGE-1-1\tBud\t\t\t\t\tZFA:0000001"
     "\tx\tPATO:0000001\tq\tabnormal\t\t\t\t\t\t\tZDB-PUB-1-1\tZDB-EXP-1-1\n")

def snapshot(**over):
    base = {"markers": M, "history": H, "features": F, "fish": FC, "phenotypes": P}
    base.update(over)
    return files(**base)

d = snapshot()
ok(len(z.phenotypes(TBX16, d)) == 1 and z.alleles(TBX16, d)[0]["abbreviation"] == "b104", "a consistent stub snapshot works")
raises(z.ZfinError, lambda: z.tables(snapshot(markers=M + M.splitlines(True)[0])), "a repeated marker id")
raises(z.ZfinError, lambda: z.tables(snapshot(features=F.replace("ZDB-GENE-990615-5", "ZDB-GENE-1-1"))),
       "a feature recorded against a gene that is not a marker")
raises(z.ZfinError, lambda: z.tables(snapshot(features=F.replace("is allele of", "is like"))),
       "an unknown feature relationship")
raises(z.ZfinError, lambda: z.tables(snapshot(fish=FC.replace("ZDB-ALT-980224-16", "ZDB-ATB-1-1"))),
       "a fish component that is not an allele or a knockdown reagent")
raises(z.ZfinError, lambda: z.tables(snapshot(fish=FC + FC.replace("b104/b104</sup>\tZDB-GENE", "b104/+</sup>\tZDB-GENE"))),
       "a fish with two names")
raises(z.ZfinError, lambda: z.tables(snapshot(history=H + "ZDB-GENE-1-1\tZDB-GENE-1-1\n")),
       "a history row mapping an id to itself")
d = snapshot(history=H + "ZDB-GENE-1-1\tZDB-GENE-2-2\nZDB-GENE-2-2\tZDB-GENE-1-1\n")
raises(z.ZfinError, lambda: z.resolve("ZDB-GENE-1-1", d), "a history loop")
d = snapshot(history=H + "ZDB-GENE-1-1\tZDB-GENE-3-3\n")
raises(z.Unresolved, lambda: z.resolve("ZDB-GENE-1-1", d), "history leading to an id no file lists")
raises(z.ZfinError, lambda: z.phenotypes(TBX16, snapshot(phenotypes=P.replace("abnormal", "odd"))),
       "a phenotype tag other than abnormal or normal")
raises(z.ZfinError, lambda: z.phenotypes(TBX16, snapshot(phenotypes=P.replace("PATO:0000001", "PATO:1"))),
       "a quality that is not a PATO id")
raises(z.ZfinError, lambda: z.phenotypes(TBX16, snapshot(phenotypes=P.replace("<sup>b104/b104</sup>\tZDB-STAGE",
       "<sup>b104/+</sup>\tZDB-STAGE"))), "a fish named differently in the phenotype file")
M2 = M + ("ZDB-GENE-1-1\ta\ta\tGENE\tSO:0001217\nZDB-GENE-2-2\tb\tb\tGENE\tSO:0001217\n")
d = snapshot(markers=M2, history=H + "ZDB-GENE-0-0\tZDB-GENE-1-1\nZDB-GENE-1-1\tZDB-GENE-2-2\n")
e = raises(z.Ambiguous, lambda: z.gene("ZDB-GENE-0-0", d), "a conflict reached through an alias is refused")
ok(e.current == ("ZDB-GENE-1-1", "ZDB-GENE-2-2"), "the alias conflict names both current ids")
d = snapshot(markers=M2, history=H + "ZDB-GENE-1-1\tZDB-GENE-7-7\nZDB-GENE-7-7\tZDB-GENE-2-2\n")
e = raises(z.Ambiguous, lambda: z.gene("ZDB-GENE-1-1", d), "a current id retired through a retired id")
ok(e.current == ("ZDB-GENE-1-1", "ZDB-GENE-2-2"), "only current ids are listed, not the retired one between")
chain = "".join(f"ZDB-GENE-5-{i}\tZDB-GENE-5-{i + 1}\nZDB-GENE-5-{i}\tZDB-GENE-6-{i + 1}\n"
                f"ZDB-GENE-6-{i + 1}\tZDB-GENE-5-{i + 1}\n" for i in range(12))
d = snapshot(markers=M2, history=H + chain + "ZDB-GENE-5-12\tZDB-GENE-1-1\n")
ok(z.resolve("ZDB-GENE-5-0", d) == ("ZDB-GENE-1-1",), "a long converging history with one endpoint resolves")
d = snapshot(fish=FC + "ZDB-FISH-2-2\tWT; zf1Tg\t\t\tZDB-ALT-7-7\tzf1Tg\tZDB-TGCONSTRCT-7-7\tTg(x:EGFP)"
             "\t\t\tZDB-GENO-2-2\tzf1Tg\n")
raises(z.NotAGene, lambda: z.gene("ZDB-ALT-7-7", d), "a reporter listed only in fish components is NotAGene")
rep_row = ("ZDB-FISH-1-1\ttbx16<sup>b104/b104</sup>\tZDB-GENE-990615-5\ttbx16\tZDB-ALT-7-7\tzf1Tg"
           "\tZDB-TGCONSTRCT-7-7\tTg(tbx16:EGFP)\t\t\tZDB-GENO-1-1\ttbx16<sup>b104/b104</sup>\n")
d = snapshot(fish=FC + rep_row)
ok(not z.fish_with(TBX16, d)[0]["only_this_gene"], "a tbx16-labelled reporter makes the fish not single-gene")
DF = F + ("ZDB-ALT-9-9\tSO:1000029\tdf1\ttbx16\tZDB-GENE-990615-5\tSO:0001217\tmarkers missing\tDEFICIENCY"
          + "\t" * 34 + "\n" + "ZDB-ALT-9-9\tSO:1000029\tdf1\ttbxta\tZDB-GENE-980526-437\tSO:0001217"
          "\tmarkers missing\tDEFICIENCY" + "\t" * 34 + "\n")
FD = ("ZDB-FISH-3-3\tdf1/df1\tZDB-GENE-980526-437\ttbxta\tZDB-ALT-9-9\tdf1\t\t\t\t\tZDB-GENO-3-3\tdf1/df1\n")
d = snapshot(features=DF, fish=FC + FD)
fd = [f for f in z.fish_with(TBX16, d) if f["fish"] == "ZDB-FISH-3-3"]
ok(len(fd) == 1 and not fd[0]["only_this_gene"], "a deficiency covering tbx16 reaches tbx16 and is not single-gene")
d = snapshot(history=H + "ZDB-FISH-0-1\tZDB-FISH-1-1\n", phenotypes=P.replace("ZDB-FISH-1-1", "ZDB-FISH-0-1"))
ph = z.phenotypes(TBX16, d)
ok(len(ph) == 1 and ph[0]["fish"] == "ZDB-FISH-1-1", "a phenotype row on a retired fish id joins the current fish")
raises(z.ZfinError, lambda: z.phenotypes(TBX16, snapshot(phenotypes=P.replace("ZDB-STAGE-1-1\tBud\tZDB",
       "ZDB-STAGE-not-an-id\tBud\tZDB"))), "a malformed stage id")
raises(z.ZfinError, lambda: z.phenotypes(TBX16, snapshot(phenotypes=P.replace("ZDB-STAGE-1-1\tBud\tZDB",
       "ZDB-GENO-1-1\tBud\tZDB"))), "a well-formed id of the wrong type in the stage column")
raises(z.ZfinError, lambda: z.phenotypes(TBX16, snapshot(phenotypes=P.replace("ZDB-PUB-1-1\tZDB-EXP-1-1",
       "ZDB-EXP-1-1\tZDB-PUB-1-1"))), "publication and environment columns swapped")
raises(z.ZfinError, lambda: z.phenotypes(TBX16, snapshot(phenotypes=P.replace("ZDB-FISH-1-1", "ZDB-GENE-990615-5"))),
       "a gene id in the fish column")
raises(z.ZfinError, lambda: z.tables(snapshot(features=F.replace("ZDB-ALT-980224-16", "ZDB-GENE-9-9", 1))),
       "a feature row whose id is not a ZDB-ALT id")
raises(z.ZfinError, lambda: z.tables(snapshot(fish=FC.replace("ZDB-FISH-1-1", "ZDB-GENE-9-9"))),
       "a fish components row whose id is not a ZDB-FISH id")
raises(z.ZfinError, lambda: z.tables(snapshot(fish=FC.replace("ZDB-ALT-980224-16", ""))),
       "a blank reagent is a ZfinError, not an IndexError")
d = snapshot(features=DF, history=H + "ZDB-ALT-0-9\tZDB-ALT-9-9\n", fish=FC + FD.replace("ZDB-ALT-9-9", "ZDB-ALT-0-9"))
fd = [f for f in z.fish_with(TBX16, d) if f["fish"] == "ZDB-FISH-3-3"]
ok(len(fd) == 1 and not fd[0]["only_this_gene"], "a retired deficiency id joins the features file through the history")
TA = ("ZDB-FISH-4-4\ttbxta<sup>b160/b160</sup>; zf1Tg\tZDB-GENE-980526-437\ttbxta\tZDB-ALT-8-8\tb160"
      "\t\t\t\t\tZDB-GENO-4-4\ttbxta<sup>b160/b160</sup>; zf1Tg\n"
      "ZDB-FISH-4-4\ttbxta<sup>b160/b160</sup>; zf1Tg\tZDB-GENE-990615-5\ttbx16\tZDB-ALT-7-7\tzf1Tg"
      "\tZDB-TGCONSTRCT-7-7\tTg(tbx16:EGFP)\t\t\tZDB-GENO-4-4\ttbxta<sup>b160/b160</sup>; zf1Tg\n")
d = snapshot(fish=FC + TA, phenotypes=P + P.replace("ZDB-FISH-1-1\ttbx16<sup>b104/b104</sup>",
             "ZDB-FISH-4-4\ttbxta<sup>b160/b160</sup>; zf1Tg"))
ok([p["fish"] for p in z.phenotypes(TBX16, d)] == ["ZDB-FISH-1-1"],
   "a tbx16 reporter in a tbxta mutant does not put that fish in tbx16's phenotypes")
d = snapshot(fish=FC + FC.replace("ZDB-FISH-1-1", "ZDB-FISH-5-5"), history=H + "ZDB-FISH-1-1\tZDB-FISH-5-5\n")
raises(z.Ambiguous, lambda: z.phenotypes(TBX16, d), "a phenotype fish id both current and retired elsewhere")
d = snapshot(phenotypes=P + P.replace("ZDB-FISH-1-1\ttbx16<sup>b104/b104</sup>", "ZDB-FISH-6-6\tmystery"))
ok(z.fish_without_components(d) == {"ZDB-FISH-6-6": "mystery"} and z.resolve("ZDB-FISH-6-6", d) == ("ZDB-FISH-6-6",),
   "a fish with phenotypes but no components is reported and is a known id")
z.FILES.clear(); z.FILES.update(real_files); z._tables.clear()
print("all checks passed")
PYEOF
python3 -I tryit.py
```

Expect 68 `ok` lines ending in `all checks passed`. On 2026-12-15 the run took about
three minutes, almost all of it downloading. Each of 42 single-check mutations of the helper makes it
fail.

## Sources

- ZFIN downloads and column documentation: https://zfin.org/downloads
- Archived snapshot used here: https://zfin.org/downloads/archive/2026.12.14/
- ZFIN licence: https://zfin.org/warranty.html
- Bradford YM et al. (2026) ZFIN 2026: updates to gene annotation pipelines, GRCz12tu, and
  JBrowse2. *Genetics* iyag322. doi:10.1093/genetics/iyag322. PMID 43121110.
- Bradford YM et al. (2023) From multiallele fish to nonstandard environments, how ZFIN assigns
  phenotypes, human disease models, and gene expression annotations to genes. *Genetics*
  224:iyad032. PMID 36864549.
