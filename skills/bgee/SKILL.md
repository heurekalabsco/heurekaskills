---
name: bgee
description: Look up normal gene expression in Bgee 16.0 (CC0; 52 animal species) — present calls per gene by anatomy and cell type from the open REST API, and present/absent calls per gene and anatomy from checked release files, with p-values, gold/silver quality and 0–100 expression scores
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, gene-expression, comparative, anatomy, single-cell]
covers: [bgee, gene expression, baseline expression, normal expression, expression calls, present call, absent call, expressed, not expressed, anatomy, uberon, cell type, cell ontology, developmental stage, cross-species, comparative transcriptomics, rna-seq, single-cell rna-seq, in situ hybridization, expression score, zebrafish, mouse, c. elegans, drosophila]
papers: [PMID:39656924, PMID:33037820]
access: [open]
datasets: ["https://www.bgee.org/api/?page=source&display_type=json", "https://www.bgee.org/api/?page=species&display_type=json", "https://www.bgee.org/api/?page=gene&action=general_info&gene_id=ENSG00000139618&species_id=9606&display_type=json", "https://www.bgee.org/api/?page=gene&action=expression&gene_id=ENSG00000139618&species_id=9606&data_type=RNA_SEQ&data_type=SC_RNA_SEQ&data_type=IN_SITU&cond_param=anat_entity&cond_param=cell_type&display_type=json", "https://www.bgee.org/api/?page=gene&action=expression&gene_id=ENSMUSG00000041147&species_id=10090&data_type=RNA_SEQ&data_type=SC_RNA_SEQ&data_type=IN_SITU&cond_param=anat_entity&cond_param=cell_type&display_type=json", "https://www.bgee.org/api/?page=gene&action=expression&gene_id=ENSDARG00000079015&species_id=7955&data_type=RNA_SEQ&data_type=SC_RNA_SEQ&data_type=IN_SITU&cond_param=anat_entity&cond_param=cell_type&display_type=json", https://www.bgee.org/ftp/16-0/download/calls/expr_calls/Caenorhabditis_elegans_expr_simple.tsv.gz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: Bgee 16.0 (live REST API, whose source list reports Ensembl 113; release files under ftp/16-0, dated 2026-11-11) / Python 3.14.6 standard library / macOS
  executed: 4
  unverified: 0
---

# Bgee — normal gene expression across animal species, anatomy and cell types

Bgee collects healthy, wild-type expression data (bulk RNA-Seq, single-cell RNA-Seq pseudo-bulked
per cell type, and in situ hybridization from the model-organism databases) for **52 animal
species**, and turns it into **calls**: for a gene in a condition (an anatomical entity, a cell
type, a developmental stage, a sex, a strain), is it expressed, with a p-value, a gold or silver
quality, and an expression score. The data is released under **CC0**, commercial use included. No
account or key.

What Bgee adds next to the registry's neighbours:

- **`gtex`** is human, bulk, measured values per tissue. Bgee covers 52 species with the same
  method, and gives a statistical call per condition, propagated up the anatomy graph, rather
  than a raw value.
- **`human-protein-atlas`** is human protein and RNA; **`alliance-genome`** carries curated
  model-organism expression annotations. Bgee adds calls with p-values and scores for every gene
  with data, with anatomy mapped to **UBERON** and cell types to the **Cell Ontology** wherever a
  shared term exists, so the same organ can be compared across species. Species-specific terms
  stay where no shared term fits (e.g. `WBbt:` for worm cells, as in the file example below).
- **Absent calls.** Bgee states where a gene is confidently *not* expressed (from bulk RNA-Seq
  and in situ data only), which most expression resources don't. These are in the release
  files; the REST API serves present calls only.
- **`ensembl`** supplies the gene ids Bgee uses: Bgee 16.0 is built on Ensembl 113 (and
  Ensembl Metazoa 60), so join on Ensembl gene ids from that release.

## Terms of use

Bgee's [about page](https://www.bgee.org/about/), checked 2026-12-14: "This work is published
under the Creative Commons Zero license (CC0)". Citation is not required by CC0 but Bgee asks for
it; cite Bastian et al. 2021 and Bastian et al. 2025 (below). Third-party material on the site
(e.g. images) keeps its own terms.

## The data model

- **Release.** Everything here is **Bgee 16.0** (released November 2026). The REST API at
  `www.bgee.org/api/` always serves the **current** release and reports no release number in its
  answers; Bgee moves superseded releases to `archives.bgee.org/api-15-2/` and the like. The
  helper checks the live API is still 16.0 through its source list, which names the Ensembl
  release (113 for Bgee 16.0), and refuses otherwise. Release files are read from the versioned
  folder `ftp/16-0/`, never `current/`.
- **Genes** are Ensembl ids (`ENSG…`, `ENSMUSG…`, `WBGene…` for worms, `FBgn…` for flies),
  always paired with an NCBI taxon id. The same id is not shared across species.
- **Calls.** One per gene × condition. A condition is an anatomical entity (UBERON, or a
  species-specific anatomy term where none fits) plus any of
  cell type (CL), developmental stage, sex and strain. Present calls are **gold** when p ≤ 0.01
  and **silver** when p ≤ 0.05; bronze calls are not reported. p-values below 1e-15 are reported
  as 1e-15. The **expression score** (1–100 per Bgee's documentation) is the gene's normalised
  expression rank in that condition: high means highly expressed relative to the species' other
  genes. Calls are propagated up the condition graph, so expression in the midbrain also supports
  a call in the brain.
- **Data types in 16.0** are `RNA_SEQ`, `SC_RNA_SEQ` and `IN_SITU`. Affymetrix and EST are not
  accepted by the 16.0 API (any other value answers `404 Page not found`, measured 2026-12-14).

Two traps, both measured 2026-12-14:

1. **An unknown gene, a gene in the wrong species and an invalid parameter all answer the same
   way**: HTTP 404 with `{"code": 404, "status": "ERROR", "message": "Page not found."}`. So the
   helper validates the species and parameters itself, and raises `NotFound` only after a lookup
   of a known gene (human BRCA2) through the same route succeeds.
2. **Asking for anatomy alone when single-cell data is included repeats anatomical entities.**
   With `cond_param=anat_entity` and single-cell data, the API returns the anatomy × cell type
   calls with the cell type dropped: for human BRCA2, 268 calls over 83 anatomical entities, the
   same 268 calls (scores and p-values identical) as when cell type is requested. The helper
   therefore requires `cell_type` whenever `SC_RNA_SEQ` is requested, and refuses a condition that
   comes back twice. For one call per gene × anatomical entity, use the release files.

## Set up the helper

The helper uses the Python standard library only. It writes `bgee.py` to the working directory
and refuses to overwrite an existing file.

```bash
set -o noclobber
cat > bgee.py <<'PYEOF'
"""Bgee 16.0: present calls per gene (REST API) and present/absent calls (release files)."""
import csv
import gzip
import hashlib
import http.client
import io
import json
import math
import os
import re
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import zlib

RELEASE = "16.0"
API = "https://www.bgee.org/api/"
FILES = "https://www.bgee.org/ftp/16-0/download/calls/expr_calls/"
ENSEMBL_RELEASE = "113"          # Bgee 16.0 is built on Ensembl 113 (release notes)
DATA_TYPES = {"RNA_SEQ": "RNA-Seq", "SC_RNA_SEQ": "single-cell RNA-Seq",
              "IN_SITU": "in situ hybridization"}
CONDITIONS = {"anat_entity": "anatEntity", "cell_type": "cellType", "dev_stage": "devStage",
              "sex": "sex", "strain": "strain"}
CONTROL_GENE = ("ENSG00000139618", 9606)   # BRCA2, human: proves the gene route is alive
SIMPLE_HEADER = ["Gene ID", "Gene name", "Anatomical entity ID", "Anatomical entity name",
                 "Expression", "Call quality", "pValue", "Expression score"]
NOT_FOUND = {"code": 404, "status": "ERROR", "message": "Page not found.",
             "data": {"exceptionType": "PageNotFoundException"}}
UA = "heurekaskills-bgee/1.0 (+https://heurekaskills.com/bgee/)"


class BgeeError(Exception):
    """A request failed, or an answer was malformed. Never means 'no data'."""


class NotFound(BgeeError):
    """Bgee has no such gene in that species."""


def _get(url, timeout=120, tries=3):
    """Return (status, headers, body). HTTP errors return their status; transport errors retry."""
    if not url.startswith("https://www.bgee.org/"):
        raise BgeeError(f"refusing non-Bgee URL {url}")
    for attempt in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, r.headers, r.read()
        except urllib.error.HTTPError as e:
            if e.code >= 500 and attempt < tries - 1:
                time.sleep(2 * (attempt + 1))
                continue
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
            return e.code, e.headers, body
        except (OSError, http.client.HTTPException) as e:
            if attempt == tries - 1:
                raise BgeeError(f"{url}: {e}") from e
            time.sleep(2 * (attempt + 1))
    raise BgeeError(f"{url}: no answer")


class _PageNotFound(BgeeError):
    pass


def api(**params):
    """Call the REST API; return its `data` dict, or raise."""
    params["display_type"] = "json"
    url = API + "?" + urllib.parse.urlencode(params, doseq=True)
    status, _, body = _get(url)
    try:
        doc = json.loads(body.decode("utf-8-sig"))
    except (UnicodeDecodeError, ValueError) as e:
        raise BgeeError(f"HTTP {status}: not JSON from {url}") from e
    if not isinstance(doc, dict) or set(doc) != {"code", "status", "message", "data"}:
        raise BgeeError(f"HTTP {status}: unexpected envelope from {url}")
    if doc == NOT_FOUND and status == 404:
        raise _PageNotFound(url)
    if status != 200 or doc["code"] != 200 or doc["status"] != "SUCCESS" \
            or not isinstance(doc["data"], dict):
        raise BgeeError(f"HTTP {status}: {doc['code']} {doc['status']} {doc['message']!r}")
    return doc["data"]


def check_release():
    """The API reports no release number; Bgee 16.0 is the release built on Ensembl 113."""
    sources = api(page="source").get("sources")
    if not isinstance(sources, list):
        raise BgeeError("source list missing")
    ens = [s.get("releaseVersion") for s in sources
           if isinstance(s, dict) and s.get("name") == "Ensembl"]
    if ens != [ENSEMBL_RELEASE]:
        raise BgeeError(f"API Ensembl release {ens}, expected [{ENSEMBL_RELEASE!r}]: "
                        f"the live API is no longer Bgee {RELEASE}")
    return RELEASE


_species = None


def species():
    """{taxon id: record} for the 52 species of the live release."""
    global _species
    if _species is None:
        rows = api(page="species").get("species")
        if not isinstance(rows, list) or not rows:
            raise BgeeError("species list missing or empty")
        out = {}
        for s in rows:
            if not isinstance(s, dict) or not isinstance(s.get("id"), int) \
                    or not s.get("speciesFullNameWithoutSpace"):
                raise BgeeError(f"malformed species record {s!r}")
            if s["id"] in out:
                raise BgeeError(f"species {s['id']} listed twice")
            out[s["id"]] = s
        _species = out
    return _species


def _check_args(gene_id, species_id):
    if not isinstance(gene_id, str) or not re.fullmatch(r"[A-Za-z0-9_.:-]+", gene_id):
        raise ValueError(f"malformed gene id {gene_id!r}")
    if not isinstance(species_id, int) or isinstance(species_id, bool):
        raise ValueError(f"species id must be an NCBI taxon int, got {species_id!r}")
    if species_id not in species():
        raise ValueError(f"taxon {species_id} is not a Bgee {RELEASE} species")


def gene(gene_id, species_id):
    """The gene's record, checked to be exactly the requested gene in the requested species."""
    _check_args(gene_id, species_id)
    try:
        data = api(page="gene", action="general_info", gene_id=gene_id, species_id=species_id)
    except _PageNotFound:
        try:   # Bgee answers an unknown gene and a dead route alike, so prove the route works
            api(page="gene", action="general_info", gene_id=CONTROL_GENE[0],
                species_id=CONTROL_GENE[1])
        except _PageNotFound as e:
            raise BgeeError("gene route itself answers 'Page not found'") from e
        raise NotFound(f"Bgee {RELEASE} has no gene {gene_id} in taxon {species_id}") from None
    genes = data.get("genes")
    if not isinstance(genes, list):
        raise BgeeError("general_info: no genes list")
    hits = [g for g in genes if isinstance(g, dict) and g.get("geneId") == gene_id
            and isinstance(g.get("species"), dict) and g["species"].get("id") == species_id]
    if len(hits) != 1 or len(genes) != 1:
        raise BgeeError(f"general_info for {gene_id}/{species_id} returned {len(genes)} "
                        f"genes, {len(hits)} matching")
    return hits[0]


def _num(x, lo, hi, what):
    if isinstance(x, bool):
        raise BgeeError(f"{what} is a boolean")
    try:
        v = float(x)
    except (TypeError, ValueError) as e:
        raise BgeeError(f"{what} {x!r} is not a number") from e
    if not math.isfinite(v) or not lo <= v <= hi:
        raise BgeeError(f"{what} {x!r} outside [{lo}, {hi}]")
    return v


def present_calls(gene_id, species_id, data_types=("RNA_SEQ", "SC_RNA_SEQ", "IN_SITU"),
                  conditions=("anat_entity", "cell_type")):
    """Present (expressed) calls for one gene. The API serves present calls only.

    Always ask for cell_type with anat_entity when single-cell data is included: asked for
    anatomy alone, Bgee returns the anatomy x cell type calls with the cell type dropped,
    so one anatomical entity repeats with different scores.
    """
    _check_args(gene_id, species_id)
    data_types, conditions = list(data_types), list(conditions)
    if not data_types or any(d not in DATA_TYPES for d in data_types) \
            or len(set(data_types)) != len(data_types):
        raise ValueError(f"data types must be distinct values from {sorted(DATA_TYPES)}")
    if not conditions or any(c not in CONDITIONS for c in conditions) \
            or len(set(conditions)) != len(conditions) or "anat_entity" not in conditions:
        raise ValueError(f"conditions must include anat_entity, from {sorted(CONDITIONS)}")
    if "SC_RNA_SEQ" in data_types and "cell_type" not in conditions:
        raise ValueError("with SC_RNA_SEQ, request cell_type too (see docstring)")
    gene(gene_id, species_id)
    data = api(page="gene", action="expression", gene_id=gene_id, species_id=species_id,
               data_type=data_types, cond_param=conditions)
    if data.get("requestedCallType") != "EXPRESSED":
        raise BgeeError(f"call type {data.get('requestedCallType')!r}, expected EXPRESSED")
    if set(data.get("requestedDataTypes") or []) != {DATA_TYPES[d] for d in data_types}:
        raise BgeeError(f"API used data types {data.get('requestedDataTypes')}")
    g = data.get("gene") or {}
    if g.get("geneId") != gene_id or (g.get("species") or {}).get("id") != species_id:
        raise BgeeError("expression answer is for a different gene or species")
    calls = data.get("calls")
    if not isinstance(calls, list):
        raise BgeeError("expression answer has no calls list")
    keys = [CONDITIONS[c] for c in conditions]
    out, seen = [], set()
    allowed_types = {DATA_TYPES[d] for d in data_types}
    for c in calls:
        if not isinstance(c, dict) or not isinstance(c.get("condition"), dict):
            raise BgeeError(f"malformed call {c!r}")
        cond = c["condition"]
        if set(cond) - set(keys) or "anatEntity" not in cond:
            raise BgeeError(f"call condition {sorted(cond)} outside requested {keys}")
        row = {"gene_id": gene_id, "species_id": species_id}
        for k in keys:
            term = cond.get(k)
            if term is None and k != "anatEntity":
                row[k] = None            # absent key: the call is not split on this parameter
                continue
            if not isinstance(term, dict) or not term.get("id") or not term.get("name"):
                raise BgeeError(f"malformed {k} in {cond!r}")
            row[k] = term["id"]
            row[k + "_name"] = term["name"]
        key = tuple(row[k] for k in keys)
        if key in seen:
            raise BgeeError(f"condition {key} returned twice")
        seen.add(key)
        if c.get("expressionState") != "expressed":
            raise BgeeError(f"state {c.get('expressionState')!r} in a present-calls answer")
        if c.get("expressionQuality") not in ("gold", "silver"):
            raise BgeeError(f"quality {c.get('expressionQuality')!r}")
        score = c.get("expressionScore")
        if not isinstance(score, dict):
            raise BgeeError("expressionScore missing")
        types = c.get("dataTypesWithData")
        if not isinstance(types, list) or not types or not set(types) <= allowed_types:
            raise BgeeError(f"call data types {types!r}")
        row.update(quality=c["expressionQuality"],
                   p_value=_num(c.get("pValue"), 0, 1, "pValue"),
                   score=_num(score.get("expressionScore"), 0, 100, "expressionScore"),
                   data_types=sorted(types))
        out.append(row)
    return out


def species_file_name(species_id):
    return species()[species_id]["speciesFullNameWithoutSpace"] if species_id in species() \
        else None


def _parse_simple(raw):
    """Fully decompress and validate a *_expr_simple.tsv.gz; return the row count."""
    try:
        text = gzip.decompress(raw).decode("utf-8")
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise BgeeError(f"call file does not decompress: {e}") from e
    rows = 0
    for row in _simple_rows(io.StringIO(text, newline="")):
        rows += 1
    if rows == 0:
        raise BgeeError("call file has a header and no calls")
    return rows


def _simple_rows(stream):
    r = csv.reader(stream, delimiter="\t", strict=True)
    try:
        header = next(r)
    except (StopIteration, csv.Error) as e:
        raise BgeeError("call file has no header") from e
    if header != SIMPLE_HEADER:
        raise BgeeError(f"unexpected header {header}")
    seen = set()
    try:
        for n, row in enumerate(r, 2):
            if len(row) != len(SIMPLE_HEADER):
                raise BgeeError(f"line {n}: {len(row)} fields")
            g, gname, a, aname, expr, q, p, s = row
            if not g or not a or g != g.strip() or a != a.strip():
                raise BgeeError(f"line {n}: blank or padded id")
            if expr not in ("present", "absent") or q not in ("gold quality", "silver quality"):
                raise BgeeError(f"line {n}: expression {expr!r} quality {q!r}")
            if (g, a) in seen:
                raise BgeeError(f"line {n}: {g} in {a} repeated")
            seen.add((g, a))
            yield {"gene_id": g, "gene_name": gname, "anat_entity": a, "anat_entity_name": aname,
                   "expression": expr, "quality": q.split()[0],
                   "p_value": _num(p, 0, 1, f"line {n} pValue"),
                   "score": _num(s, 0, 100, f"line {n} score")}
    except csv.Error as e:
        raise BgeeError(f"malformed TSV: {e}") from e


def calls_file(species_id, cache_dir):
    """Download (or reuse) the Bgee 16.0 per-species 'simple' call file: one present or absent
    call per gene x anatomical entity. Returns its path. Human is 133 MB; C. elegans 2.7 MB."""
    name = species_file_name(species_id)
    if name is None:
        raise ValueError(f"taxon {species_id} is not a Bgee {RELEASE} species")
    url = f"{FILES}{name}_expr_simple.tsv.gz"
    os.makedirs(cache_dir, exist_ok=True)
    path = os.path.join(cache_dir, f"bgee-{RELEASE}-{name}_expr_simple.tsv.gz")
    side = path + ".json"
    try:
        with open(side) as f:
            meta = json.load(f)
        with open(path, "rb") as f:
            raw = f.read()
        if isinstance(meta, dict) and meta.get("url") == url and meta.get("size") == len(raw) \
                and meta.get("sha256") == hashlib.sha256(raw).hexdigest():
            _parse_simple(raw)
            return path
    except (OSError, ValueError, BgeeError):
        pass                              # missing, stale or corrupt: fetch again
    status, headers, raw = _get(url, timeout=600)
    if status != 200:
        raise BgeeError(f"HTTP {status} for {url}")
    length = headers.get("Content-Length")
    if length is None or not length.isdigit() or int(length) != len(raw):
        raise BgeeError(f"{url}: got {len(raw)} bytes, Content-Length {length!r}")
    rows = _parse_simple(raw)
    meta = {"url": url, "size": len(raw), "sha256": hashlib.sha256(raw).hexdigest(),
            "rows": rows, "last_modified": headers.get("Last-Modified"), "release": RELEASE}
    for target, payload in ((path, raw), (side, json.dumps(meta).encode())):
        fd, tmp = tempfile.mkstemp(dir=cache_dir, prefix=".part-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(payload)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return path


def read_calls(path):
    """Yield validated rows from a cached simple call file."""
    with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
        yield from _simple_rows(f)
PYEOF
python3 -c "import bgee; print('bgee helper for Bgee', bgee.RELEASE)"
```

`present_calls()` checks the gene exists in the species first, then validates every call: the
condition keys are exactly those requested, each term has an id and a name, no condition repeats,
the state is `expressed`, the quality is gold or silver, the p-value lies in [0, 1] and the score
in [0, 100], and the call's data types are among those requested. A cell type key that is absent
means the call is not split by cell type (bulk RNA-Seq or in situ), recorded as `None`.

## Look up a gene's present calls across species

BRCA2 in human, mouse and zebrafish, where each is expressed in the testis. Anatomy ids are the
same UBERON terms in every species, so the organ lines up directly.

```python
import bgee

print("API release:", bgee.check_release())
for gid, tax in (("ENSG00000139618", 9606), ("ENSMUSG00000041147", 10090),
                 ("ENSDARG00000079015", 7955)):
    g = bgee.gene(gid, tax)
    calls = bgee.present_calls(gid, tax)
    testis = [c for c in calls if c["anatEntity"] == "UBERON:0000473"]
    best = max(testis, key=lambda c: c["score"])
    where = best["cellType_name"] if best["cellType"] else "no cell type"
    print(f"{bgee.species()[tax]['speciesFullNameWithoutSpace']:<14} {g['name']:<6} "
          f"{len(calls):>4} present calls; best testis call {best['score']:.2f} "
          f"({best['quality']}, {where})")
```

Output on 2026-12-14:

```text
API release: 16.0
Homo_sapiens   BRCA2   268 present calls; best testis call 97.19 (gold, primary spermatocyte)
Mus_musculus   Brca2   689 present calls; best testis call 91.84 (gold, early spermatid)
Danio_rerio    brca2    27 present calls; best testis call 78.80 (gold, no cell type)
```

The counts differ mostly because of how much single-cell data each species has; compare scores
and qualities, not call counts.

## Get the files

Each species has four call files under `ftp/16-0/download/calls/expr_calls/`, dated 2026-11-11:
`<Species>_expr_simple.tsv.gz` (one present or absent call per gene × anatomical entity),
`_expr_advanced` (adds per-data-type columns), and `_all_conditions` versions of both (adding cell
type, stage, sex and strain). Sizes for human: simple 133 MB, advanced 241 MB, simple all
conditions 777 MB, advanced all conditions 1.1 GB. *C. elegans* simple is 2.7 MB. Bgee publishes
no checksums for these files, so the helper requires the full `Content-Length`, decompresses the
whole file (which checks its CRC), validates every row (header, 8 fields, present/absent, gold or
silver, numbers in range, no gene × anatomy pair twice), writes it to a temporary file and
renames it into place. The cache records the URL, size and SHA-256, and a cached copy is reused
only if all three still match.

```python
import collections
import bgee

path = bgee.calls_file(6239, "bgee-cache")          # C. elegans, 2.7 MB
rows = list(bgee.read_calls(path))
print(len(rows), "calls,", len({r["gene_id"] for r in rows}), "genes")
print(dict(collections.Counter(r["expression"] for r in rows)))
aap1 = [r for r in rows if r["gene_id"] == "WBGene00000001"]
for r in aap1:
    print(r["anat_entity"], r["anat_entity_name"], r["expression"], r["quality"], r["score"])
```

Output on 2026-12-14:

```text
372617 calls, 46926 genes
{'present': 108147, 'absent': 264470}
UBERON:0000323 late embryo present gold 83.2
UBERON:0000468 multicellular organism present gold 85.33
UBERON:0000922 embryo present gold 85.16
UBERON:0002548 larva present gold 82.03
UBERON:0007023 adult organism present gold 89.23
UBERON:0019248 early embryo present gold 85.06
UBERON:0019251 4-cell stage embryo present gold 88.18
WBbt:0005451 pharyngeal muscle cell (C elegans) present gold 79.43
```

## Joining to other skills

- **Genes:** Ensembl gene ids from Ensembl 113 (`ensembl`); map symbols or other ids there, never
  by name.
- **Anatomy and cell types:** UBERON and CL ids match those used by `cellxgene-census` and
  `gtex` (UBERON tissue ids), so join on the ontology id.
- **Orthologs:** take ortholog pairs from `alliance-genome` or `ensembl`, then compare Bgee calls
  for each gene on the shared UBERON term, as in the example above.

## Try it

Runs from an empty directory: it writes its own copy of the helper, checks the live API is Bgee
16.0, looks up BRCA2's present calls, checks a not-found answer and a wrong-species answer, reads
the pinned *C. elegans* file, and runs stubbed failure cases (no network needed for those).

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > bgee.py <<'PYEOF'
"""Bgee 16.0: present calls per gene (REST API) and present/absent calls (release files)."""
import csv
import gzip
import hashlib
import http.client
import io
import json
import math
import os
import re
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import zlib

RELEASE = "16.0"
API = "https://www.bgee.org/api/"
FILES = "https://www.bgee.org/ftp/16-0/download/calls/expr_calls/"
ENSEMBL_RELEASE = "113"          # Bgee 16.0 is built on Ensembl 113 (release notes)
DATA_TYPES = {"RNA_SEQ": "RNA-Seq", "SC_RNA_SEQ": "single-cell RNA-Seq",
              "IN_SITU": "in situ hybridization"}
CONDITIONS = {"anat_entity": "anatEntity", "cell_type": "cellType", "dev_stage": "devStage",
              "sex": "sex", "strain": "strain"}
CONTROL_GENE = ("ENSG00000139618", 9606)   # BRCA2, human: proves the gene route is alive
SIMPLE_HEADER = ["Gene ID", "Gene name", "Anatomical entity ID", "Anatomical entity name",
                 "Expression", "Call quality", "pValue", "Expression score"]
NOT_FOUND = {"code": 404, "status": "ERROR", "message": "Page not found.",
             "data": {"exceptionType": "PageNotFoundException"}}
UA = "heurekaskills-bgee/1.0 (+https://heurekaskills.com/bgee/)"


class BgeeError(Exception):
    """A request failed, or an answer was malformed. Never means 'no data'."""


class NotFound(BgeeError):
    """Bgee has no such gene in that species."""


def _get(url, timeout=120, tries=3):
    """Return (status, headers, body). HTTP errors return their status; transport errors retry."""
    if not url.startswith("https://www.bgee.org/"):
        raise BgeeError(f"refusing non-Bgee URL {url}")
    for attempt in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, r.headers, r.read()
        except urllib.error.HTTPError as e:
            if e.code >= 500 and attempt < tries - 1:
                time.sleep(2 * (attempt + 1))
                continue
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
            return e.code, e.headers, body
        except (OSError, http.client.HTTPException) as e:
            if attempt == tries - 1:
                raise BgeeError(f"{url}: {e}") from e
            time.sleep(2 * (attempt + 1))
    raise BgeeError(f"{url}: no answer")


class _PageNotFound(BgeeError):
    pass


def api(**params):
    """Call the REST API; return its `data` dict, or raise."""
    params["display_type"] = "json"
    url = API + "?" + urllib.parse.urlencode(params, doseq=True)
    status, _, body = _get(url)
    try:
        doc = json.loads(body.decode("utf-8-sig"))
    except (UnicodeDecodeError, ValueError) as e:
        raise BgeeError(f"HTTP {status}: not JSON from {url}") from e
    if not isinstance(doc, dict) or set(doc) != {"code", "status", "message", "data"}:
        raise BgeeError(f"HTTP {status}: unexpected envelope from {url}")
    if doc == NOT_FOUND and status == 404:
        raise _PageNotFound(url)
    if status != 200 or doc["code"] != 200 or doc["status"] != "SUCCESS" \
            or not isinstance(doc["data"], dict):
        raise BgeeError(f"HTTP {status}: {doc['code']} {doc['status']} {doc['message']!r}")
    return doc["data"]


def check_release():
    """The API reports no release number; Bgee 16.0 is the release built on Ensembl 113."""
    sources = api(page="source").get("sources")
    if not isinstance(sources, list):
        raise BgeeError("source list missing")
    ens = [s.get("releaseVersion") for s in sources
           if isinstance(s, dict) and s.get("name") == "Ensembl"]
    if ens != [ENSEMBL_RELEASE]:
        raise BgeeError(f"API Ensembl release {ens}, expected [{ENSEMBL_RELEASE!r}]: "
                        f"the live API is no longer Bgee {RELEASE}")
    return RELEASE


_species = None


def species():
    """{taxon id: record} for the 52 species of the live release."""
    global _species
    if _species is None:
        rows = api(page="species").get("species")
        if not isinstance(rows, list) or not rows:
            raise BgeeError("species list missing or empty")
        out = {}
        for s in rows:
            if not isinstance(s, dict) or not isinstance(s.get("id"), int) \
                    or not s.get("speciesFullNameWithoutSpace"):
                raise BgeeError(f"malformed species record {s!r}")
            if s["id"] in out:
                raise BgeeError(f"species {s['id']} listed twice")
            out[s["id"]] = s
        _species = out
    return _species


def _check_args(gene_id, species_id):
    if not isinstance(gene_id, str) or not re.fullmatch(r"[A-Za-z0-9_.:-]+", gene_id):
        raise ValueError(f"malformed gene id {gene_id!r}")
    if not isinstance(species_id, int) or isinstance(species_id, bool):
        raise ValueError(f"species id must be an NCBI taxon int, got {species_id!r}")
    if species_id not in species():
        raise ValueError(f"taxon {species_id} is not a Bgee {RELEASE} species")


def gene(gene_id, species_id):
    """The gene's record, checked to be exactly the requested gene in the requested species."""
    _check_args(gene_id, species_id)
    try:
        data = api(page="gene", action="general_info", gene_id=gene_id, species_id=species_id)
    except _PageNotFound:
        try:   # Bgee answers an unknown gene and a dead route alike, so prove the route works
            api(page="gene", action="general_info", gene_id=CONTROL_GENE[0],
                species_id=CONTROL_GENE[1])
        except _PageNotFound as e:
            raise BgeeError("gene route itself answers 'Page not found'") from e
        raise NotFound(f"Bgee {RELEASE} has no gene {gene_id} in taxon {species_id}") from None
    genes = data.get("genes")
    if not isinstance(genes, list):
        raise BgeeError("general_info: no genes list")
    hits = [g for g in genes if isinstance(g, dict) and g.get("geneId") == gene_id
            and isinstance(g.get("species"), dict) and g["species"].get("id") == species_id]
    if len(hits) != 1 or len(genes) != 1:
        raise BgeeError(f"general_info for {gene_id}/{species_id} returned {len(genes)} "
                        f"genes, {len(hits)} matching")
    return hits[0]


def _num(x, lo, hi, what):
    if isinstance(x, bool):
        raise BgeeError(f"{what} is a boolean")
    try:
        v = float(x)
    except (TypeError, ValueError) as e:
        raise BgeeError(f"{what} {x!r} is not a number") from e
    if not math.isfinite(v) or not lo <= v <= hi:
        raise BgeeError(f"{what} {x!r} outside [{lo}, {hi}]")
    return v


def present_calls(gene_id, species_id, data_types=("RNA_SEQ", "SC_RNA_SEQ", "IN_SITU"),
                  conditions=("anat_entity", "cell_type")):
    """Present (expressed) calls for one gene. The API serves present calls only.

    Always ask for cell_type with anat_entity when single-cell data is included: asked for
    anatomy alone, Bgee returns the anatomy x cell type calls with the cell type dropped,
    so one anatomical entity repeats with different scores.
    """
    _check_args(gene_id, species_id)
    data_types, conditions = list(data_types), list(conditions)
    if not data_types or any(d not in DATA_TYPES for d in data_types) \
            or len(set(data_types)) != len(data_types):
        raise ValueError(f"data types must be distinct values from {sorted(DATA_TYPES)}")
    if not conditions or any(c not in CONDITIONS for c in conditions) \
            or len(set(conditions)) != len(conditions) or "anat_entity" not in conditions:
        raise ValueError(f"conditions must include anat_entity, from {sorted(CONDITIONS)}")
    if "SC_RNA_SEQ" in data_types and "cell_type" not in conditions:
        raise ValueError("with SC_RNA_SEQ, request cell_type too (see docstring)")
    gene(gene_id, species_id)
    data = api(page="gene", action="expression", gene_id=gene_id, species_id=species_id,
               data_type=data_types, cond_param=conditions)
    if data.get("requestedCallType") != "EXPRESSED":
        raise BgeeError(f"call type {data.get('requestedCallType')!r}, expected EXPRESSED")
    if set(data.get("requestedDataTypes") or []) != {DATA_TYPES[d] for d in data_types}:
        raise BgeeError(f"API used data types {data.get('requestedDataTypes')}")
    g = data.get("gene") or {}
    if g.get("geneId") != gene_id or (g.get("species") or {}).get("id") != species_id:
        raise BgeeError("expression answer is for a different gene or species")
    calls = data.get("calls")
    if not isinstance(calls, list):
        raise BgeeError("expression answer has no calls list")
    keys = [CONDITIONS[c] for c in conditions]
    out, seen = [], set()
    allowed_types = {DATA_TYPES[d] for d in data_types}
    for c in calls:
        if not isinstance(c, dict) or not isinstance(c.get("condition"), dict):
            raise BgeeError(f"malformed call {c!r}")
        cond = c["condition"]
        if set(cond) - set(keys) or "anatEntity" not in cond:
            raise BgeeError(f"call condition {sorted(cond)} outside requested {keys}")
        row = {"gene_id": gene_id, "species_id": species_id}
        for k in keys:
            term = cond.get(k)
            if term is None and k != "anatEntity":
                row[k] = None            # absent key: the call is not split on this parameter
                continue
            if not isinstance(term, dict) or not term.get("id") or not term.get("name"):
                raise BgeeError(f"malformed {k} in {cond!r}")
            row[k] = term["id"]
            row[k + "_name"] = term["name"]
        key = tuple(row[k] for k in keys)
        if key in seen:
            raise BgeeError(f"condition {key} returned twice")
        seen.add(key)
        if c.get("expressionState") != "expressed":
            raise BgeeError(f"state {c.get('expressionState')!r} in a present-calls answer")
        if c.get("expressionQuality") not in ("gold", "silver"):
            raise BgeeError(f"quality {c.get('expressionQuality')!r}")
        score = c.get("expressionScore")
        if not isinstance(score, dict):
            raise BgeeError("expressionScore missing")
        types = c.get("dataTypesWithData")
        if not isinstance(types, list) or not types or not set(types) <= allowed_types:
            raise BgeeError(f"call data types {types!r}")
        row.update(quality=c["expressionQuality"],
                   p_value=_num(c.get("pValue"), 0, 1, "pValue"),
                   score=_num(score.get("expressionScore"), 0, 100, "expressionScore"),
                   data_types=sorted(types))
        out.append(row)
    return out


def species_file_name(species_id):
    return species()[species_id]["speciesFullNameWithoutSpace"] if species_id in species() \
        else None


def _parse_simple(raw):
    """Fully decompress and validate a *_expr_simple.tsv.gz; return the row count."""
    try:
        text = gzip.decompress(raw).decode("utf-8")
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise BgeeError(f"call file does not decompress: {e}") from e
    rows = 0
    for row in _simple_rows(io.StringIO(text, newline="")):
        rows += 1
    if rows == 0:
        raise BgeeError("call file has a header and no calls")
    return rows


def _simple_rows(stream):
    r = csv.reader(stream, delimiter="\t", strict=True)
    try:
        header = next(r)
    except (StopIteration, csv.Error) as e:
        raise BgeeError("call file has no header") from e
    if header != SIMPLE_HEADER:
        raise BgeeError(f"unexpected header {header}")
    seen = set()
    try:
        for n, row in enumerate(r, 2):
            if len(row) != len(SIMPLE_HEADER):
                raise BgeeError(f"line {n}: {len(row)} fields")
            g, gname, a, aname, expr, q, p, s = row
            if not g or not a or g != g.strip() or a != a.strip():
                raise BgeeError(f"line {n}: blank or padded id")
            if expr not in ("present", "absent") or q not in ("gold quality", "silver quality"):
                raise BgeeError(f"line {n}: expression {expr!r} quality {q!r}")
            if (g, a) in seen:
                raise BgeeError(f"line {n}: {g} in {a} repeated")
            seen.add((g, a))
            yield {"gene_id": g, "gene_name": gname, "anat_entity": a, "anat_entity_name": aname,
                   "expression": expr, "quality": q.split()[0],
                   "p_value": _num(p, 0, 1, f"line {n} pValue"),
                   "score": _num(s, 0, 100, f"line {n} score")}
    except csv.Error as e:
        raise BgeeError(f"malformed TSV: {e}") from e


def calls_file(species_id, cache_dir):
    """Download (or reuse) the Bgee 16.0 per-species 'simple' call file: one present or absent
    call per gene x anatomical entity. Returns its path. Human is 133 MB; C. elegans 2.7 MB."""
    name = species_file_name(species_id)
    if name is None:
        raise ValueError(f"taxon {species_id} is not a Bgee {RELEASE} species")
    url = f"{FILES}{name}_expr_simple.tsv.gz"
    os.makedirs(cache_dir, exist_ok=True)
    path = os.path.join(cache_dir, f"bgee-{RELEASE}-{name}_expr_simple.tsv.gz")
    side = path + ".json"
    try:
        with open(side) as f:
            meta = json.load(f)
        with open(path, "rb") as f:
            raw = f.read()
        if isinstance(meta, dict) and meta.get("url") == url and meta.get("size") == len(raw) \
                and meta.get("sha256") == hashlib.sha256(raw).hexdigest():
            _parse_simple(raw)
            return path
    except (OSError, ValueError, BgeeError):
        pass                              # missing, stale or corrupt: fetch again
    status, headers, raw = _get(url, timeout=600)
    if status != 200:
        raise BgeeError(f"HTTP {status} for {url}")
    length = headers.get("Content-Length")
    if length is None or not length.isdigit() or int(length) != len(raw):
        raise BgeeError(f"{url}: got {len(raw)} bytes, Content-Length {length!r}")
    rows = _parse_simple(raw)
    meta = {"url": url, "size": len(raw), "sha256": hashlib.sha256(raw).hexdigest(),
            "rows": rows, "last_modified": headers.get("Last-Modified"), "release": RELEASE}
    for target, payload in ((path, raw), (side, json.dumps(meta).encode())):
        fd, tmp = tempfile.mkstemp(dir=cache_dir, prefix=".part-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(payload)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return path


def read_calls(path):
    """Yield validated rows from a cached simple call file."""
    with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
        yield from _simple_rows(f)
PYEOF
python3 - <<'PYEOF'
import gzip, hashlib, io, json, os
import bgee

def check(ok, msg):
    if not ok:
        raise SystemExit("FAIL: " + msg)
    print("ok  ", msg)

def raises(exc, fn, msg):
    try:
        fn()
    except exc:
        print("ok  ", msg); return
    except Exception as e:
        raise SystemExit(f"FAIL: {msg}: raised {type(e).__name__}: {e}")
    raise SystemExit(f"FAIL: {msg}: no exception")

check(bgee.check_release() == "16.0", "live API is Bgee 16.0 (Ensembl 113)")
sp = bgee.species()
check(len(sp) == 52 and sp[9606]["speciesFullNameWithoutSpace"] == "Homo_sapiens"
      and sp[6239]["speciesFullNameWithoutSpace"] == "Caenorhabditis_elegans", "52 species")
check(bgee.gene("ENSG00000139618", 9606)["name"] == "BRCA2", "BRCA2 resolves in human")
calls = bgee.present_calls("ENSG00000139618", 9606)
check(len(calls) > 100 and all(c["quality"] in ("gold", "silver") for c in calls),
      f"{len(calls)} present calls for BRCA2")
keys = [(c["anatEntity"], c["cellType"]) for c in calls]
check(len(keys) == len(set(keys)), "no condition repeats")
check(any(c["anatEntity"] == "UBERON:0000473" and c["quality"] == "gold" for c in calls),
      "BRCA2 has a gold present call in testis")
raises(bgee.NotFound, lambda: bgee.gene("ENSG99999999999", 9606), "unknown gene -> NotFound")
raises(bgee.NotFound, lambda: bgee.gene("ENSG00000139618", 10090), "human gene in mouse -> NotFound")
raises(ValueError, lambda: bgee.present_calls("ENSG00000139618", 9606, conditions=["anat_entity"]),
       "anatomy alone with single-cell data is refused")
raises(ValueError, lambda: bgee.present_calls("ENSG00000139618", 9606, data_types=["AFFYMETRIX"]),
       "a data type 16.0 does not serve is refused")
raises(ValueError, lambda: bgee.gene("ENSG00000139618", 1), "unknown taxon is refused")

path = bgee.calls_file(6239, "cache")
raw = open(path, "rb").read()
check(hashlib.sha256(raw).hexdigest() ==
      "ee460abef0f55697ad909c466d7a49f522c0f85d61c01e12f62c096f288a91df",
      "C. elegans 16.0 simple file matches its recorded SHA-256")
rows = list(bgee.read_calls(path))
counts = {e: sum(r["expression"] == e for r in rows) for e in ("present", "absent")}
check(len(rows) == 372617 and counts == {"present": 108147, "absent": 264470},
      "372,617 calls: 108,147 present, 264,470 absent")
hit = [r for r in rows if r["gene_id"] == "WBGene00000001" and r["anat_entity"] == "UBERON:0000323"]
check(len(hit) == 1 and hit[0]["expression"] == "present" and hit[0]["quality"] == "gold"
      and hit[0]["score"] == 83.2, "aap-1 present, gold, score 83.20 in late embryo")

# a corrupted cache is replaced, not used
with open(path, "r+b") as f:
    f.seek(1000); b = f.read(1); f.seek(1000); f.write(bytes([b[0] ^ 0xFF]))
bgee.calls_file(6239, "cache")
check(open(path, "rb").read() == raw, "a corrupted cached file is fetched again")
# a different, valid file of the same size (padded gzip name field) is caught by the SHA-256
small = "\t".join(bgee.SIMPLE_HEADER) + "\nG1\tg\tUBERON:1\ta\tpresent\tgold quality\t1e-5\t50.0\n"
def padded(n):
    buf = io.BytesIO()
    with gzip.GzipFile(filename="x" * n, mode="wb", fileobj=buf, mtime=0) as g:
        g.write(small.encode())
    return buf.getvalue()
fake = padded(len(raw) - len(padded(1)) + 1)
check(len(fake) == len(raw), "a valid stand-in file of the same size was built")
open(path, "wb").write(fake)
bgee.calls_file(6239, "cache")
check(open(path, "rb").read() == raw, "a same-size substitute file is fetched again (SHA-256)")

# stubbed failures: none of these may read as an empty or valid result
real_get = bgee._get
def stub(status, body, headers=None):
    return lambda url, timeout=120, tries=3: (status, headers or {}, body)
def env(code, status, message, data):
    return json.dumps({"code": code, "status": status, "message": message, "data": data}).encode()
info = env(200, "SUCCESS", "ok", {"genes": [{"geneId": "ENSG00000139618", "species": {"id": 9606}}]})
cases = [
    ("HTML page", stub(200, b"<html><body>maintenance</body></html>")),
    ("envelope missing data", stub(200, json.dumps({"code": 200, "status": "SUCCESS", "message": "x"}).encode())),
    ("server error envelope", stub(500, env(500, "ERROR", "boom", {}))),
    ("404 with another message", stub(404, env(404, "ERROR", "Gene not found", {"exceptionType": "X"}))),
    ("200 claiming an error", stub(200, env(400, "ERROR", "Invalid", {}))),
]
for label, fn in cases:
    bgee._get = fn
    try:
        bgee.api(page="species"); raise SystemExit(f"FAIL: {label} accepted")
    except bgee.NotFound:
        raise SystemExit(f"FAIL: {label} read as NotFound")
    except bgee.BgeeError:
        print("ok  ", label, "-> BgeeError, not NotFound")

# a dead gene route is not NotFound
nf = env(404, "ERROR", "Page not found.", {"exceptionType": "PageNotFoundException"})
bgee._get = stub(404, nf)
try:
    bgee.gene("ENSG00000139618", 9606); raise SystemExit("FAIL: dead route returned a gene")
except bgee.NotFound:
    raise SystemExit("FAIL: dead route read as NotFound")
except bgee.BgeeError:
    print("ok   a route answering 'Page not found' for the control gene is BgeeError")
two = env(200, "SUCCESS", "ok", {"genes": [{"geneId": "ENSG00000139618", "species": {"id": 9606}},
                                            {"geneId": "ENSG00000012048", "species": {"id": 9606}}]})
bgee._get = stub(200, two)
raises(bgee.BgeeError, lambda: bgee.gene("ENSG00000139618", 9606), "general_info with an extra gene -> BgeeError")

# a 404 that is not the documented not-found reply is a failure, even when the route works
other404 = env(404, "ERROR", "Gene not found", {"exceptionType": "X"})
bgee._get = lambda url, timeout=120, tries=3: ((200, {}, info) if "ENSG00000139618" in url
                                               else (404, {}, other404))
try:
    bgee.gene("ENSG00000012048", 9606); raise SystemExit("FAIL: odd 404 returned a gene")
except bgee.NotFound:
    raise SystemExit("FAIL: an undocumented 404 read as NotFound")
except bgee.BgeeError:
    print("ok   an undocumented 404 on the gene route is BgeeError, not NotFound")

# the release check refuses an API on another Ensembl release
bgee._get = stub(200, env(200, "SUCCESS", "ok", {"sources": [{"name": "Ensembl", "releaseVersion": "114"}]}))
raises(bgee.BgeeError, bgee.check_release, "an API on Ensembl 114 is not Bgee 16.0")

# malformed calls are refused
good = {"requestedCallType": "EXPRESSED",
        "requestedDataTypes": ["RNA-Seq", "single-cell RNA-Seq", "in situ hybridization"],
        "gene": {"geneId": "ENSG00000139618", "species": {"id": 9606}}}
call = {"condition": {"anatEntity": {"id": "UBERON:0000473", "name": "testis"}},
        "expressionScore": {"expressionScore": 80.0}, "pValue": "1e-5",
        "dataTypesWithData": ["RNA-Seq"], "expressionState": "expressed", "expressionQuality": "gold"}
def with_calls(calls, **over):
    d = dict(good, calls=calls); d.update(over)
    body = env(200, "SUCCESS", "ok", d)
    return lambda url, timeout=120, tries=3: (200, {}, info if "general_info" in url else body)
bad = {
    "a repeated condition": with_calls([call, call]),
    "pValue above 1": with_calls([dict(call, pValue="1.5")]),
    "score NaN": with_calls([dict(call, expressionScore={"expressionScore": "nan"})]),
    "an absent state": with_calls([dict(call, expressionState="not expressed")]),
    "a bronze call": with_calls([dict(call, expressionQuality="bronze")]),
    "an unrequested data type": with_calls([dict(call, dataTypesWithData=["Affymetrix"])]),
    "an unrequested condition key": with_calls([dict(call, condition=dict(call["condition"], devStage={"id": "x", "name": "y"}))]),
    "another gene": with_calls([call], gene={"geneId": "ENSG00000012048", "species": {"id": 9606}}),
    "another call type": with_calls([call], requestedCallType="NOT_EXPRESSED"),
    "no calls list": with_calls(None),
}
for label, fn in bad.items():
    bgee._get = fn
    raises(bgee.BgeeError, lambda: bgee.present_calls("ENSG00000139618", 9606), label + " -> BgeeError")
bgee._get = with_calls([call])
check(len(bgee.present_calls("ENSG00000139618", 9606)) == 1, "the well-formed stub is accepted")

# malformed and truncated call files are refused
hdr = "\t".join(bgee.SIMPLE_HEADER) + "\n"
line = "G1\tg\tUBERON:1\ta\tpresent\tgold quality\t1e-5\t50.0\n"
def gz(t): return gzip.compress(t.encode())
for label, blob in {
    "header only": gz(hdr),
    "a repeated gene x anatomy": gz(hdr + line + line),
    "an unknown expression value": gz(hdr + line.replace("present", "maybe")),
    "a short row": gz(hdr + "G1\tg\tUBERON:1\n"),
    "a truncated gzip": gz(hdr + line)[:-6],
}.items():
    raises(bgee.BgeeError, lambda: bgee._parse_simple(blob), label + " -> BgeeError")
os.makedirs("cache2")
blob = gz(hdr + line)
bgee._get = lambda url, timeout=120, tries=3: (200, {"Content-Length": str(len(blob) + 10)}, blob)
raises(bgee.BgeeError, lambda: bgee.calls_file(6239, "cache2"), "a short download -> BgeeError")
check(os.listdir("cache2") == [], "nothing written after a failed download")
bgee._get = real_get
print("all checks passed")
PYEOF
```

Output on 2026-12-14 ends with `all checks passed` (44 checks).

## Sources

- Bgee: <https://www.bgee.org> · about and licence: <https://www.bgee.org/about/>
- REST API: <https://www.bgee.org/api/> · call file documentation:
  <https://www.bgee.org/support/tutorial-expression-call-download-documentation>
- Release files (16.0): <https://www.bgee.org/ftp/16-0/download/calls/expr_calls/>
- Bastian FB et al. The Bgee suite: integrated curated expression atlas and comparative
  transcriptomics in animals. *Nucleic Acids Res* 2021;49:D831–D847. PMID:33037820
- Bastian FB et al. Bgee in 2024: focus on curated single-cell RNA-seq datasets, and query tools.
  *Nucleic Acids Res* 2025;53:D878–D885. PMID:39656924
