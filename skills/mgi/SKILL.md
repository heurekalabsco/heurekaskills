---
name: mgi
description: Look up mouse genes, alleles and genotype-level Mammalian Phenotype annotations in Mouse Genome Informatics (CC BY 4.0, no key) from MGI's weekly reports, downloaded whole and checked as one build. Markers by MGI id, withdrawn symbols mapped through MGI's own record, alleles joined to genes by id, and each phenotype kept on its genotype with alleles and genetic background
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, model-organisms, mouse, phenotypes, alleles]
covers: [mgi, mouse genome informatics, mouse, mus musculus, jackson laboratory, jax, mgi id, marker, allele, alleles, knockout, targeted mutation, crispr allele, genotype, genetic background, mammalian phenotype, mp ontology, phenotype, withdrawn symbol, gene nomenclature, mouse model, model organism]
papers: [PMID:38531069]
access: [open]
datasets: [https://www.informatics.jax.org/downloads/reports/MRK_List1.rpt.gz, https://www.informatics.jax.org/downloads/reports/MGI_PhenotypicAllele.rpt, https://www.informatics.jax.org/downloads/reports/MGI_GenePheno.rpt, https://www.informatics.jax.org/downloads/reports/VOC_MammalianPhenotype.rpt]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: MGI weekly reports of the 2026-12-14 build (Last-Modified Mon, 14 Dec 2026 13:00–13:01 GMT) from www.informatics.jax.org / Python 3.14.6 standard library / macOS 27.2
  executed: 5
  unverified: 0
---

# MGI — mouse genes, alleles and genotype-level phenotypes

Mouse Genome Informatics (MGI), run by The Jackson Laboratory, is the reference database for the
laboratory mouse. Its curators assign every mouse gene and genome feature a stable `MGI:` id, record
every allele, and annotate phenotypes from the Mammalian Phenotype (MP) ontology to **genotypes**:
the alleles a mouse carries, on a stated genetic background. MGI publishes this as tab-separated
reports, rebuilt weekly. This skill reads four of them, checks that they all come from the same weekly
build, and joins them on MGI ids. The data is **CC BY 4.0**, commercial use included. No account or
key.

What MGI's own reports add next to the registry's neighbours:

- **`impc`** covers the IMPC knockout pipeline: statistical phenotype calls with p-values and effect
  sizes for about 8,000 knocked-out genes. MGI also carries those genotypes, but adds alleles of every
  kind (targeted, CRISPR, chemically induced, spontaneous, transgenic) and phenotypes curated from the
  literature, each with its PubMed id and genetic background.
- **`alliance-genome`** carries a harmonised subset of MGI (genes, orthology, disease models). Use it
  for mouse–human orthologs; use this skill for what a mouse allele does, on which background.
- **`flybase`** is the fly counterpart, built the same way. **`bgee`** reports where a mouse gene is
  expressed in wild-type animals; this skill reports what happens when the gene is mutated. MGI's
  expression database (GXD) is not covered here.
- **`ols4`** serves the MP ontology itself (definitions, hierarchy), if you need to roll terms up.

## Terms of use

MGI's licensing page, checked 2026-12-15
(https://www.informatics.jax.org/mgihome/other/copyright.shtml): "MGI data and annotations are licensed
under a Creative Commons Attribution 4.0 International License (CC-BY). Images accessible from the website
are the copyrighted work of the attributed author or publisher unless otherwise noted." The same page
licenses the MP ontology under CC BY 4.0. The four reports used here are data and annotations; this skill
never touches images, which MGI may display but not redistribute. When you share results, credit MGI
(Baldarelli et al. 2024, *Genetics*, PMID 38531069) and the build date, link the licence, and say what you
changed.

## Builds, not releases

MGI has no numbered releases. Every report is regenerated weekly in place, and the old copy is gone.
So the skill cannot pin a checksum. What it does instead:

- **Download whole, parse whole, then keep.** Each report must arrive with HTTP 200, a `Content-Length`
  that matches the bytes received, and a `Last-Modified` date. A transfer cut off part-way (MGI's server
  did this on 2026-12-15) is downloaded again from the start, up to three times, never resumed. Every row is parsed and checked (column
  count, id formats, the documented header where there is one) before the file is moved into place,
  and a report with fewer rows than a complete one has is refused.
- **Record what you got.** A `.json` sidecar beside each file records the URL, size, sha256, row count,
  `Last-Modified` and `ETag`. A cached copy is used only while its bytes still match the sidecar, and
  the bytes that were checked are the bytes that are parsed.
- **One build at a time.** `tables()` refuses to combine reports whose `Last-Modified` dates fall on
  different days. A download that straddles MGI's weekly rebuild mixes two builds; fetch again with
  `refresh=True`.

Quote the build date (`tables()[5]`) next to any count. Counts below are from the 2026-12-14 build.

## The data model

| Report | What one row is | Rows, 2026-12-14 |
|---|---|---|
| `MRK_List1.rpt.gz` | a marker (gene, pseudogene, QTL, transgene, other genome feature), or a withdrawn symbol | 734,680 |
| `MGI_PhenotypicAllele.rpt` | an allele and the marker it belongs to | 142,261 |
| `MGI_GenePheno.rpt` | one MP annotation on one genotype | 286,424 |
| `VOC_MammalianPhenotype.rpt` | an MP term and its name | 15,430 |

**Markers are keyed by MGI id, never by symbol.** 656,909 markers are current (status `O`). MGI reuses
symbols across marker types: 285 symbols belong to more than one current marker. `marker()` takes an MGI
id. `from_symbol()` exists for symbols quoted in papers, and it reads only MGI's own records:

- a current marker with exactly that symbol (case-sensitive);
- MGI's **withdrawn-symbol** rows (77,771 rows for 77,495 symbols), each naming the current MGI id that replaced the
  symbol. `Gpr30` resolves to `Gper1` this way;
- if those records name more than one current marker, it raises `Ambiguous` (94 withdrawn symbols name two
  or more current markers);
- a symbol withdrawn with no replacement (184 of them) raises `Withdrawn`;
- anything else raises `Unresolved`, never an empty result.

**The marker report is not the whole of MGI.** 16,853 MGI ids that withdrawn rows point to are not
current markers in the report. Most are markers withdrawn outright, but at least one (`MGI:4830884`,
*Ppcd1*, a mutation-defined region) is current on MGI's website and simply absent from the report. So the
helper never calls an MGI id "withdrawn": an id that is not a current marker raises `Unresolved`, names the
withdrawn symbols that point to it, and says to check it at informatics.jax.org. Allele, genotype and
secondary MGI ids are not marker ids and come back `Unresolved` too.

**Alleles to genes.** The phenotypic-allele report assigns every allele to one marker by MGI id
(`Rb1<tm1Tyj>` is `MGI:1857242`, an allele of `MGI:97874`). It lists mutant alleles of every type with
their attributes (`Null/knockout`, `Conditional ready`, `Reporter` and so on) and the marker's Ensembl
gene id where MGI has one. It is MGI's allele catalogue, not only alleles that have phenotypes.

**Phenotypes belong to genotypes.** A row of `MGI_GenePheno.rpt` names a genotype (`MGI:2166359`), its
allelic composition (`Rb1<tm1Tyj>/Rb1<tm1Tyj>`), the allele ids, the genetic background
(`involves: 129S2/SvPas`), the MP term, the PubMed ids, and the marker(s). Read it as "mice of this
genotype, on this background, showed this phenotype", never as "the gene causes it":

- the same allele can give different phenotypes on different backgrounds, and a heterozygote
  (`Rb1<tm1Brd>/Rb1<+>`) is a different genotype from the homozygote;
- MGI's documentation scopes this report to genotypes of **gene** markers, **excluding conditional
  mutations**. Conditional (Cre-dependent) genotypes and most multi-gene genotypes are in
  `MGI_PhenoGenoMP.rpt`, which has no allele ids and is not read here. In the 2026-12-14 build, 2 rows
  of the report name two markers; `markers` keeps both, so a joint genotype is never credited to one gene;
- 66,652 rows (23%) carry no PubMed id. 51,598 of those are on IMPC, KOMP or EUCOMM alleles, whose
  phenotypes come from direct data submissions rather than papers. An empty `pmids` is MGI's value, not
  a parsing gap;
- an empty result from `phenotypes()` means MGI has curated no phenotype for a non-conditional genotype
  of that gene. It is a statement about curation, not evidence that mutants are normal.

## Set up the helper

Standard library only. It downloads the four reports (about 87 MB; 20 to 60 seconds on 2026-12-15) into
`mgi_reports/`.

```bash
cat > mgi.py <<'PYEOF'
"""MGI weekly reports: downloaded whole, parsed completely, checked as one build, joined on MGI ids."""
import email.utils, gzip, hashlib, http.client, io, json, os, re, tempfile, urllib.error, urllib.request

BASE = "https://www.informatics.jax.org/downloads/reports/"
UA = {"User-Agent": "heurekaskills-mgi/1.0"}
DEST = "mgi_reports"
ATTEMPTS = 3
# name: (file, columns per row, exact header line or None, rows at least) -- formats and floors measured
# on the build of 2026-12-14 (markers 734,680, alleles 142,261, genotype phenotypes 286,424, MP 15,430)
REPORTS = {
    "markers": ("MRK_List1.rpt.gz", 14,
                "MGI Accession ID\tChr\tcM Position\tgenome coordinate start\tgenome coordinate end\tstrand"
                "\tMarker Symbol\tStatus\tMarker Name\tMarker Type\tFeature Type\tMarker Synonyms (pipe-separated)"
                "\tCurrent MGI Accession ID (if withdrawn)\tCurrent Marker Symbol (if withdrawn)", 700000),
    "alleles": ("MGI_PhenotypicAllele.rpt", 13, None, 135000),
    "phenotypes": ("MGI_GenePheno.rpt", 8, None, 270000),
    "mp": ("VOC_MammalianPhenotype.rpt", 3, None, 14500),
}
MGI = re.compile(r"MGI:[0-9]+")
MP = re.compile(r"MP:[0-9]{7}")
PMID = re.compile(r"[0-9]+")


class MGIError(Exception):
    """A download, format or consistency failure. Never means 'no data'."""


class Unresolved(MGIError):
    """No current marker in MGI's marker report for this id or symbol. Check it at informatics.jax.org."""


class Withdrawn(MGIError):
    """A symbol MGI records as withdrawn with no replacement marker at all."""


class Ambiguous(MGIError):
    """A symbol that MGI's marker report ties to more than one current marker."""

    def __init__(self, query, current):
        super().__init__(f"{query!r} maps to {len(current)} current markers: {', '.join(current)}")
        self.current = current


def _lines(raw, name):
    """Decode a report's bytes to lines, refusing anything that is not the plain text MGI serves."""
    if name == "markers":
        try:
            raw = gzip.decompress(raw)
        except (OSError, EOFError) as e:
            raise MGIError(f"{name}: not a complete gzip file: {e}") from e
    if raw.startswith(b"\xef\xbb\xbf") or raw.lstrip()[:1] == b"<":
        raise MGIError(f"{name}: starts with a BOM or HTML, not a report")
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise MGIError(f"{name}: not UTF-8: {e}") from e
    if not text.endswith("\n"):
        raise MGIError(f"{name}: the last line is cut off")
    return text.split("\n")[:-1]


def _check_row(name, f):
    if name == "markers":
        if f[7] == "O":
            return bool(MGI.fullmatch(f[0])) and f[6] != "" and f[12] == f[13] == ""
        return f[7] == "W" and f[0] == "NULL" and f[6] != "" and (f[12] == "" or MGI.fullmatch(f[12]))
    if name == "alleles":
        return bool(MGI.fullmatch(f[0]) and MGI.fullmatch(f[6])) and f[1] != ""
    if name == "phenotypes":
        return (all(MGI.fullmatch(x) for x in f[2].split("|")) and MP.fullmatch(f[4])
                and (f[5] == "" or all(PMID.fullmatch(x) for x in f[5].split("|")))
                and all(MGI.fullmatch(x) for x in f[6].split("|")) and MGI.fullmatch(f[7]) and f[3] != "")
    return bool(MP.fullmatch(f[0])) and f[1] != ""


def parse(name, raw):
    """All data rows of a report's bytes, or MGIError. Checks every row, not a sample."""
    _, ncols, header, floor = REPORTS[name]
    lines, rows = _lines(raw, name), []
    if header is not None:
        if not lines or lines[0] != header:
            raise MGIError(f"{name}: the column header is not the documented one")
        lines = lines[1:]
    for i, line in enumerate(lines, 1):
        if name == "alleles" and line.startswith("#") and not rows:
            continue                                   # the report's preamble
        f = line.split("\t")
        if len(f) != ncols or not _check_row(name, f):
            raise MGIError(f"{name}: line {i} is malformed: {line[:120]!r}")
        rows.append(f)
    if len(rows) < floor:
        raise MGIError(f"{name}: {len(rows)} rows, fewer than the {floor} a complete report has")
    return rows


def _sidecar(path):
    try:
        with open(path + ".json") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def fetch(name, dest=DEST, refresh=False):
    """Local path of a verified copy of the report. A cached copy is used only if its bytes match its sidecar."""
    url, path = BASE + REPORTS[name][0], os.path.join(dest, REPORTS[name][0])
    os.makedirs(dest, exist_ok=True)
    meta = _sidecar(path)
    if not refresh and meta and os.path.exists(path):
        with open(path, "rb") as f:
            if hashlib.sha256(f.read()).hexdigest() == meta.get("sha256"):
                return path
    for attempt in range(1, ATTEMPTS + 1):            # a cut-off transfer is retried whole, never resumed
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r:
                length, modified = r.headers.get("Content-Length"), r.headers.get("Last-Modified")
                if r.status != 200 or not (length or "").isdigit() or not modified:
                    raise MGIError(f"{url}: HTTP {r.status}, Content-Length {length!r}, Last-Modified {modified!r}")
                raw = r.read(int(length) + 1)
                etag = r.headers.get("ETag")
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt == ATTEMPTS:
                raise MGIError(f"{url}: {e}") from e
            continue
        if len(raw) == int(length):
            break
        if attempt == ATTEMPTS:
            raise MGIError(f"{url}: {len(raw)} bytes received, Content-Length {length}")
    rows = parse(name, raw)                            # the whole report must parse before it is kept
    meta = {"url": url, "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest(),
            "last_modified": modified, "etag": etag, "rows": len(rows)}
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            out.write(raw)
        fd2, tmp2 = tempfile.mkstemp(dir=dest, suffix=".json.part")
        with os.fdopen(fd2, "w") as out:
            json.dump(meta, out, indent=1)
        os.replace(tmp2, path + ".json")
        os.replace(tmp, path)
    finally:
        for t in (tmp, locals().get("tmp2")):
            if t and os.path.exists(t):
                os.remove(t)
    return path


def load(name, dest=DEST):
    """(rows, sidecar) of a report, from bytes read once and checked against the sidecar."""
    path = fetch(name, dest)
    with open(path, "rb") as f:
        raw = f.read()
    meta = _sidecar(path)
    if not meta or hashlib.sha256(raw).hexdigest() != meta.get("sha256"):
        raise MGIError(f"{name}: the cached file does not match its sidecar")
    return parse(name, raw), meta


_tables = {}


def tables(dest=DEST):
    """Markers, withdrawn records, alleles, phenotype rows and MP names, all from one weekly build."""
    if dest in _tables:
        return _tables[dest]
    loaded = {n: load(n, dest) for n in REPORTS}
    days = {email.utils.parsedate_to_datetime(m["last_modified"]).date() for _, m in loaded.values()}
    if len(days) != 1:
        raise MGIError(f"the reports come from different builds ({sorted(map(str, days))}); "
                       "fetch them again with refresh=True")
    markers, wsym = {}, {}
    for f in loaded["markers"][0]:
        if f[7] == "O":
            if f[0] in markers:
                raise MGIError(f"markers: {f[0]} is listed twice")
            markers[f[0]] = {"mgi": f[0], "symbol": f[6], "name": f[8], "type": f[9], "chr": f[1]}
        else:
            wsym.setdefault(f[6], set()).add(f[12])
    alleles = {}
    for f in loaded["alleles"][0]:
        if f[0] in alleles:
            raise MGIError(f"alleles: {f[0]} is listed twice")
        alleles[f[0]] = {"mgi": f[0], "symbol": f[1], "name": f[2], "type": f[3],
                         "attributes": f[4].split("|") if f[4] else [], "marker": f[6],
                         "marker_ensembl": f[9]}
    mp = {f[0]: f[1] for f in loaded["mp"][0]}
    for f in loaded["phenotypes"][0]:
        if f[4] not in mp or any(m not in markers for m in f[6].split("|")):
            raise MGIError(f"phenotypes: {f[7]} names an unknown MP term or a marker that is not current")
    build = next(iter(days)).isoformat()
    _tables[dest] = (markers, wsym, alleles, loaded["phenotypes"][0], mp, build)
    return _tables[dest]


def marker(mgi_id, dest=DEST):
    """The current marker for an MGI marker id."""
    if not isinstance(mgi_id, str) or not MGI.fullmatch(mgi_id):
        raise ValueError(f"not an MGI id: {mgi_id!r}")
    markers, wsym = tables(dest)[:2]
    if mgi_id in markers:
        return dict(markers[mgi_id])
    named = sorted(s for s, t in wsym.items() if mgi_id in t)
    why = f"; MGI names it as the replacement for withdrawn symbol(s) {', '.join(named[:3])}" if named else ""
    raise Unresolved(f"{mgi_id}: not a current marker in MGI's marker report{why}. It may be withdrawn, "
                     "a marker type the report omits, an allele, a genotype or a secondary id; "
                     "check it at informatics.jax.org")


def from_symbol(symbol, dest=DEST):
    """The one current marker MGI's report ties to an exact symbol, current or withdrawn."""
    markers, wsym = tables(dest)[:2]
    current = {m for m, r in markers.items() if r["symbol"] == symbol}
    targets = wsym.get(symbol, set())
    current |= {t for t in targets if t in markers}
    if len(current) > 1:
        raise Ambiguous(symbol, tuple(sorted(current)))
    if current:
        m = current.pop()
        return dict(markers[m], requested=symbol, via_withdrawn=markers[m]["symbol"] != symbol)
    if targets == {""}:
        raise Withdrawn(f"{symbol!r}: withdrawn in MGI with no replacement marker")
    if targets:
        raise Unresolved(f"{symbol!r}: withdrawn in MGI; its replacement {', '.join(sorted(targets - {''}))} "
                         "is not a current marker in the report; check it at informatics.jax.org")
    raise Unresolved(f"{symbol!r}: not a current or withdrawn marker symbol in MGI (symbols are case-sensitive)")


def alleles(mgi_id, dest=DEST):
    """Alleles MGI assigns to a current marker, from the phenotypic-allele report."""
    m = marker(mgi_id, dest)["mgi"]
    return [dict(a) for a in tables(dest)[2].values() if a["marker"] == m]


def phenotypes(mgi_id, dest=DEST):
    """Genotype-level MP annotations for genotypes involving the marker (no conditional mutations)."""
    m = marker(mgi_id, dest)["mgi"]
    _, _, _, rows, mp, _ = tables(dest)
    out = []
    for comp, symbols, ids, background, term, pmids, mks, geno in rows:
        if m in mks.split("|"):
            out.append({"genotype": geno, "allelic_composition": comp, "allele_ids": ids.split("|"),
                        "allele_symbols": symbols.split("|"), "background": background,
                        "markers": mks.split("|"), "mp": term, "mp_name": mp[term],
                        "pmids": pmids.split("|") if pmids else []})
    return out
PYEOF
```

## Get the files

```python
import json
import mgi

for name in mgi.REPORTS:
    path = mgi.fetch(name)
    meta = json.load(open(path + ".json"))
    print(f"{name:10} {meta['bytes']:>9} bytes {meta['rows']:>7} rows  {meta['last_modified']}  {path}")
```

Output, 2026-12-15:

```text
markers     13780267 bytes  734680 rows  Mon, 14 Dec 2026 13:01:26 GMT  mgi_reports/MRK_List1.rpt.gz
alleles     32407423 bytes  142261 rows  Mon, 14 Dec 2026 13:01:14 GMT  mgi_reports/MGI_PhenotypicAllele.rpt
phenotypes  38111064 bytes  286424 rows  Mon, 14 Dec 2026 13:00:46 GMT  mgi_reports/MGI_GenePheno.rpt
mp           2970095 bytes   15430 rows  Mon, 14 Dec 2026 13:01:34 GMT  mgi_reports/VOC_MammalianPhenotype.rpt
```

`fetch(name, refresh=True)` downloads again even when the cache is intact; use it after MGI's weekly
rebuild, and refresh all four together. The sidecar's `sha256` and `last_modified` are the only record of
which build you read, so keep them with anything you publish.

## Resolve a symbol or an MGI id

```python
import mgi

for q in ["Rb1", "Gpr30", "0610005A07Rik", "H2afb1", "100038965", "rb1"]:
    try:
        m = mgi.from_symbol(q)
        via = " via a withdrawn symbol" if m["via_withdrawn"] else ""
        print(f"{q:14} -> {m['mgi']} {m['symbol']} ({m['type']}, chr {m['chr']}){via}")
    except mgi.Ambiguous as e:
        print(f"{q:14} -> ambiguous: {', '.join(e.current)}")
    except (mgi.Withdrawn, mgi.Unresolved) as e:
        print(f"{q:14} -> {type(e).__name__}: {e}")
```

Output, 2026-12-14 build:

```text
Rb1            -> MGI:97874 Rb1 (Gene, chr 14)
Gpr30          -> MGI:1924104 Gper1 (Gene, chr 5) via a withdrawn symbol
0610005A07Rik  -> MGI:1915562 Gstm7 (Gene, chr 3) via a withdrawn symbol
H2afb1         -> ambiguous: MGI:1915481, MGI:3642445
100038965      -> Withdrawn: '100038965': withdrawn in MGI with no replacement marker
rb1            -> Unresolved: 'rb1': not a current or withdrawn marker symbol in MGI (symbols are case-sensitive)
```

`marker("MGI:97874")` returns the same record by id and raises `ValueError` for anything that is not an
`MGI:` id. Records from `from_symbol()` carry `requested` and `via_withdrawn`; keep both next to `mgi` in
anything you publish, so the mapping can be checked. Choose between `Ambiguous` candidates from the
paper's context (chromosome, marker type, the allele named), not by picking the first.

## Alleles and phenotypes of a gene

```python
from collections import Counter
import mgi

g = mgi.marker("MGI:97874")                                  # Rb1
al = mgi.alleles(g["mgi"])
rows = mgi.phenotypes(g["mgi"])
genotypes = {}
for r in rows:
    genotypes.setdefault(r["genotype"], []).append(r)
print(f"{g['symbol']} {g['mgi']}: {len(al)} alleles in the phenotypic-allele report; "
      f"{len(rows)} MP annotations on {len(genotypes)} genotypes")
print("allele types:", dict(Counter(a["type"] for a in al).most_common(4)))
print("genotypes by number of Rb1 alleles named:", dict(Counter(len(v[0]["allele_ids"]) for v in genotypes.values())))
for geno, rs in sorted(genotypes.items(), key=lambda kv: -len(kv[1]))[:3]:
    r = rs[0]
    pmids = sorted({p for x in rs for p in x["pmids"]})
    print(f"{geno}  {r['allelic_composition']}  [{r['background']}]  {len(rs)} terms, PMIDs {', '.join(pmids)}")
    for x in rs[:2]:
        print(f"    {x['mp']} {x['mp_name']}")
```

Output, 2026-12-14 build:

```text
Rb1 MGI:97874: 45 alleles in the phenotypic-allele report; 198 MP annotations on 30 genotypes
allele types: {'Targeted': 31, 'Endonuclease-mediated': 11, 'Chemically induced (ENU)': 3}
genotypes by number of Rb1 alleles named: {1: 28, 2: 2}
MGI:2166359  Rb1<tm1Tyj>/Rb1<tm1Tyj>  [involves: 129S2/SvPas]  22 terms, PMIDs 12529408, 16449662
    MP:0000600 liver hypoplasia
    MP:0001716 abnormal placenta labyrinth morphology
MGI:2169820  Rb1<tm1Brd>/Rb1<tm1Brd>  [involves: 129S7/SvEvBrd * C57BL/6]  18 terms, PMIDs 1406932
    MP:0001672 abnormal embryo development
    MP:0000350 abnormal cell proliferation
MGI:3574046  Rb1<tm1Mlh>/Rb1<tm1Mlh>  [either: 129P2/OlaHsd-Rb1<tm1Mlh> or (involves: 129P2/OlaHsd * BALB/c) or (involves: 129P2/OlaHsd * FVB/N)]  18 terms, PMIDs 1406937, 7925271
    MP:0001601 abnormal myelopoiesis
    MP:0000602 dilated liver sinusoidal space
```

Three independent Rb1 knockouts, on three backgrounds, each with its own set of terms. Report a phenotype
as a genotype's, with its background, and count papers as distinct PubMed ids per genotype. The two
genotypes naming two Rb1 alleles are compound heterozygotes (for example `tm1/tm2`); a genotype naming
`Rb1<+>` is a heterozygote over wild type. Rows count annotations, not mice or experiments: one paper
usually contributes several terms.

## Joining to other skills

Join on MGI ids. `alliance-genome` keys mouse genes as `MGI:` CURIEs, so its ids join directly. `impc`
reports each gene's `mgi_accession_id`. For `bgee`, which keys mouse genes by Ensembl id, allele
records carry `marker_ensembl` as MGI gives it (empty for 18,339 of 142,261 alleles, mostly on markers
with no Ensembl gene); an empty value means no mapping here, not a different gene. Look MP terms up
in `ols4` to roll them up the ontology. Never join on symbols: resolve them through `from_symbol()`
first, and keep the rows that come back `Ambiguous` or `Unresolved` with their reason rather than
dropping them silently.

## Try it

Self-contained: it makes its own directory, writes the helper, downloads the four reports of the current
build (about 87 MB), checks identifiers that do not change from week to week, then feeds each guard a
stubbed bad reply, file or row so a broken guard fails here.

MGI rebuilds weekly, so counts are checked as floors and the exact checks are on identifiers:

- `MGI:97874` is *Rb1*, and `Rb1<tm1Tyj>` is `MGI:1857242`, one of its alleles;
- genotype `MGI:2166359`, `Rb1<tm1Tyj>` homozygous on `involves: 129S2/SvPas`, carries MP:0000600
  *liver hypoplasia* from PMID 12529408;
- the withdrawn symbol `0610005A07Rik` resolves to *Gstm7* (`MGI:1915562`), `H2afb1` is ambiguous,
  and `100038965` was withdrawn with no replacement.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > mgi.py <<'PYEOF'
"""MGI weekly reports: downloaded whole, parsed completely, checked as one build, joined on MGI ids."""
import email.utils, gzip, hashlib, http.client, io, json, os, re, tempfile, urllib.error, urllib.request

BASE = "https://www.informatics.jax.org/downloads/reports/"
UA = {"User-Agent": "heurekaskills-mgi/1.0"}
DEST = "mgi_reports"
ATTEMPTS = 3
# name: (file, columns per row, exact header line or None, rows at least) -- formats and floors measured
# on the build of 2026-12-14 (markers 734,680, alleles 142,261, genotype phenotypes 286,424, MP 15,430)
REPORTS = {
    "markers": ("MRK_List1.rpt.gz", 14,
                "MGI Accession ID\tChr\tcM Position\tgenome coordinate start\tgenome coordinate end\tstrand"
                "\tMarker Symbol\tStatus\tMarker Name\tMarker Type\tFeature Type\tMarker Synonyms (pipe-separated)"
                "\tCurrent MGI Accession ID (if withdrawn)\tCurrent Marker Symbol (if withdrawn)", 700000),
    "alleles": ("MGI_PhenotypicAllele.rpt", 13, None, 135000),
    "phenotypes": ("MGI_GenePheno.rpt", 8, None, 270000),
    "mp": ("VOC_MammalianPhenotype.rpt", 3, None, 14500),
}
MGI = re.compile(r"MGI:[0-9]+")
MP = re.compile(r"MP:[0-9]{7}")
PMID = re.compile(r"[0-9]+")


class MGIError(Exception):
    """A download, format or consistency failure. Never means 'no data'."""


class Unresolved(MGIError):
    """No current marker in MGI's marker report for this id or symbol. Check it at informatics.jax.org."""


class Withdrawn(MGIError):
    """A symbol MGI records as withdrawn with no replacement marker at all."""


class Ambiguous(MGIError):
    """A symbol that MGI's marker report ties to more than one current marker."""

    def __init__(self, query, current):
        super().__init__(f"{query!r} maps to {len(current)} current markers: {', '.join(current)}")
        self.current = current


def _lines(raw, name):
    """Decode a report's bytes to lines, refusing anything that is not the plain text MGI serves."""
    if name == "markers":
        try:
            raw = gzip.decompress(raw)
        except (OSError, EOFError) as e:
            raise MGIError(f"{name}: not a complete gzip file: {e}") from e
    if raw.startswith(b"\xef\xbb\xbf") or raw.lstrip()[:1] == b"<":
        raise MGIError(f"{name}: starts with a BOM or HTML, not a report")
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise MGIError(f"{name}: not UTF-8: {e}") from e
    if not text.endswith("\n"):
        raise MGIError(f"{name}: the last line is cut off")
    return text.split("\n")[:-1]


def _check_row(name, f):
    if name == "markers":
        if f[7] == "O":
            return bool(MGI.fullmatch(f[0])) and f[6] != "" and f[12] == f[13] == ""
        return f[7] == "W" and f[0] == "NULL" and f[6] != "" and (f[12] == "" or MGI.fullmatch(f[12]))
    if name == "alleles":
        return bool(MGI.fullmatch(f[0]) and MGI.fullmatch(f[6])) and f[1] != ""
    if name == "phenotypes":
        return (all(MGI.fullmatch(x) for x in f[2].split("|")) and MP.fullmatch(f[4])
                and (f[5] == "" or all(PMID.fullmatch(x) for x in f[5].split("|")))
                and all(MGI.fullmatch(x) for x in f[6].split("|")) and MGI.fullmatch(f[7]) and f[3] != "")
    return bool(MP.fullmatch(f[0])) and f[1] != ""


def parse(name, raw):
    """All data rows of a report's bytes, or MGIError. Checks every row, not a sample."""
    _, ncols, header, floor = REPORTS[name]
    lines, rows = _lines(raw, name), []
    if header is not None:
        if not lines or lines[0] != header:
            raise MGIError(f"{name}: the column header is not the documented one")
        lines = lines[1:]
    for i, line in enumerate(lines, 1):
        if name == "alleles" and line.startswith("#") and not rows:
            continue                                   # the report's preamble
        f = line.split("\t")
        if len(f) != ncols or not _check_row(name, f):
            raise MGIError(f"{name}: line {i} is malformed: {line[:120]!r}")
        rows.append(f)
    if len(rows) < floor:
        raise MGIError(f"{name}: {len(rows)} rows, fewer than the {floor} a complete report has")
    return rows


def _sidecar(path):
    try:
        with open(path + ".json") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def fetch(name, dest=DEST, refresh=False):
    """Local path of a verified copy of the report. A cached copy is used only if its bytes match its sidecar."""
    url, path = BASE + REPORTS[name][0], os.path.join(dest, REPORTS[name][0])
    os.makedirs(dest, exist_ok=True)
    meta = _sidecar(path)
    if not refresh and meta and os.path.exists(path):
        with open(path, "rb") as f:
            if hashlib.sha256(f.read()).hexdigest() == meta.get("sha256"):
                return path
    for attempt in range(1, ATTEMPTS + 1):            # a cut-off transfer is retried whole, never resumed
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r:
                length, modified = r.headers.get("Content-Length"), r.headers.get("Last-Modified")
                if r.status != 200 or not (length or "").isdigit() or not modified:
                    raise MGIError(f"{url}: HTTP {r.status}, Content-Length {length!r}, Last-Modified {modified!r}")
                raw = r.read(int(length) + 1)
                etag = r.headers.get("ETag")
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt == ATTEMPTS:
                raise MGIError(f"{url}: {e}") from e
            continue
        if len(raw) == int(length):
            break
        if attempt == ATTEMPTS:
            raise MGIError(f"{url}: {len(raw)} bytes received, Content-Length {length}")
    rows = parse(name, raw)                            # the whole report must parse before it is kept
    meta = {"url": url, "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest(),
            "last_modified": modified, "etag": etag, "rows": len(rows)}
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            out.write(raw)
        fd2, tmp2 = tempfile.mkstemp(dir=dest, suffix=".json.part")
        with os.fdopen(fd2, "w") as out:
            json.dump(meta, out, indent=1)
        os.replace(tmp2, path + ".json")
        os.replace(tmp, path)
    finally:
        for t in (tmp, locals().get("tmp2")):
            if t and os.path.exists(t):
                os.remove(t)
    return path


def load(name, dest=DEST):
    """(rows, sidecar) of a report, from bytes read once and checked against the sidecar."""
    path = fetch(name, dest)
    with open(path, "rb") as f:
        raw = f.read()
    meta = _sidecar(path)
    if not meta or hashlib.sha256(raw).hexdigest() != meta.get("sha256"):
        raise MGIError(f"{name}: the cached file does not match its sidecar")
    return parse(name, raw), meta


_tables = {}


def tables(dest=DEST):
    """Markers, withdrawn records, alleles, phenotype rows and MP names, all from one weekly build."""
    if dest in _tables:
        return _tables[dest]
    loaded = {n: load(n, dest) for n in REPORTS}
    days = {email.utils.parsedate_to_datetime(m["last_modified"]).date() for _, m in loaded.values()}
    if len(days) != 1:
        raise MGIError(f"the reports come from different builds ({sorted(map(str, days))}); "
                       "fetch them again with refresh=True")
    markers, wsym = {}, {}
    for f in loaded["markers"][0]:
        if f[7] == "O":
            if f[0] in markers:
                raise MGIError(f"markers: {f[0]} is listed twice")
            markers[f[0]] = {"mgi": f[0], "symbol": f[6], "name": f[8], "type": f[9], "chr": f[1]}
        else:
            wsym.setdefault(f[6], set()).add(f[12])
    alleles = {}
    for f in loaded["alleles"][0]:
        if f[0] in alleles:
            raise MGIError(f"alleles: {f[0]} is listed twice")
        alleles[f[0]] = {"mgi": f[0], "symbol": f[1], "name": f[2], "type": f[3],
                         "attributes": f[4].split("|") if f[4] else [], "marker": f[6],
                         "marker_ensembl": f[9]}
    mp = {f[0]: f[1] for f in loaded["mp"][0]}
    for f in loaded["phenotypes"][0]:
        if f[4] not in mp or any(m not in markers for m in f[6].split("|")):
            raise MGIError(f"phenotypes: {f[7]} names an unknown MP term or a marker that is not current")
    build = next(iter(days)).isoformat()
    _tables[dest] = (markers, wsym, alleles, loaded["phenotypes"][0], mp, build)
    return _tables[dest]


def marker(mgi_id, dest=DEST):
    """The current marker for an MGI marker id."""
    if not isinstance(mgi_id, str) or not MGI.fullmatch(mgi_id):
        raise ValueError(f"not an MGI id: {mgi_id!r}")
    markers, wsym = tables(dest)[:2]
    if mgi_id in markers:
        return dict(markers[mgi_id])
    named = sorted(s for s, t in wsym.items() if mgi_id in t)
    why = f"; MGI names it as the replacement for withdrawn symbol(s) {', '.join(named[:3])}" if named else ""
    raise Unresolved(f"{mgi_id}: not a current marker in MGI's marker report{why}. It may be withdrawn, "
                     "a marker type the report omits, an allele, a genotype or a secondary id; "
                     "check it at informatics.jax.org")


def from_symbol(symbol, dest=DEST):
    """The one current marker MGI's report ties to an exact symbol, current or withdrawn."""
    markers, wsym = tables(dest)[:2]
    current = {m for m, r in markers.items() if r["symbol"] == symbol}
    targets = wsym.get(symbol, set())
    current |= {t for t in targets if t in markers}
    if len(current) > 1:
        raise Ambiguous(symbol, tuple(sorted(current)))
    if current:
        m = current.pop()
        return dict(markers[m], requested=symbol, via_withdrawn=markers[m]["symbol"] != symbol)
    if targets == {""}:
        raise Withdrawn(f"{symbol!r}: withdrawn in MGI with no replacement marker")
    if targets:
        raise Unresolved(f"{symbol!r}: withdrawn in MGI; its replacement {', '.join(sorted(targets - {''}))} "
                         "is not a current marker in the report; check it at informatics.jax.org")
    raise Unresolved(f"{symbol!r}: not a current or withdrawn marker symbol in MGI (symbols are case-sensitive)")


def alleles(mgi_id, dest=DEST):
    """Alleles MGI assigns to a current marker, from the phenotypic-allele report."""
    m = marker(mgi_id, dest)["mgi"]
    return [dict(a) for a in tables(dest)[2].values() if a["marker"] == m]


def phenotypes(mgi_id, dest=DEST):
    """Genotype-level MP annotations for genotypes involving the marker (no conditional mutations)."""
    m = marker(mgi_id, dest)["mgi"]
    _, _, _, rows, mp, _ = tables(dest)
    out = []
    for comp, symbols, ids, background, term, pmids, mks, geno in rows:
        if m in mks.split("|"):
            out.append({"genotype": geno, "allelic_composition": comp, "allele_ids": ids.split("|"),
                        "allele_symbols": symbols.split("|"), "background": background,
                        "markers": mks.split("|"), "mp": term, "mp_name": mp[term],
                        "pmids": pmids.split("|") if pmids else []})
    return out
PYEOF
cat > tryit.py <<'PYEOF'
import email.utils, gzip, io, json, os, sys, tempfile, urllib.request
sys.path.insert(0, os.getcwd())
import mgi

def ok(cond, what):
    if not cond:
        sys.exit(f"FAIL: {what}")
    print("ok  ", what)

def raises(kind, fn, what, text=""):
    try:
        fn()
    except kind as e:
        if text not in str(e):
            sys.exit(f"FAIL: {what}: {type(e).__name__} without {text!r}: {e}")
        print("ok  ", what, "->", type(e).__name__)
        return e
    except Exception as e:
        sys.exit(f"FAIL: {what}: raised {type(e).__name__}: {e}")
    sys.exit(f"FAIL: {what}: did not raise {kind.__name__}")

# --- live: the current weekly build (counts grow, so they are floors; identifiers are durable) ---
markers, wsym, alleles, pheno, mp, build = mgi.tables()
ok(len(markers) > 650000 and len(alleles) > 140000 and len(pheno) > 280000 and len(mp) > 15000,
   f"build {build}: {len(markers)} current markers, {len(alleles)} alleles, {len(pheno)} phenotype rows")
rb1 = mgi.marker("MGI:97874")
ok((rb1["symbol"], rb1["type"], rb1["chr"]) == ("Rb1", "Gene", "14"), "MGI:97874 is Rb1, a gene on chromosome 14")
ok(mgi.from_symbol("Rb1")["mgi"] == "MGI:97874", "the current symbol Rb1 maps to MGI:97874")
g = mgi.from_symbol("0610005A07Rik")
ok((g["mgi"], g["symbol"], g["via_withdrawn"]) == ("MGI:1915562", "Gstm7", True),
   "withdrawn symbol 0610005A07Rik maps to Gstm7 through MGI's own withdrawn record")
raises(mgi.Ambiguous, lambda: mgi.from_symbol("H2afb1"), "a withdrawn symbol MGI splits across two markers")
raises(mgi.Withdrawn, lambda: mgi.from_symbol("100038965"), "a symbol withdrawn with no replacement")
raises(mgi.Unresolved, lambda: mgi.from_symbol("rb1"), "symbols are case-sensitive")
raises(mgi.Unresolved, lambda: mgi.marker("MGI:1857242"), "an allele id is not a marker id")
raises(ValueError, lambda: mgi.marker("Rb1"), "a symbol is not an MGI id")
al = {a["mgi"]: a for a in mgi.alleles("MGI:97874")}
ok(al["MGI:1857242"]["symbol"] == "Rb1<tm1Tyj>" and al["MGI:1857242"]["marker"] == "MGI:97874",
   "Rb1<tm1Tyj> is MGI:1857242, an allele of Rb1")
ok(all(a["marker"] == "MGI:97874" for a in al.values()) and len(al) < 1000,
   f"all {len(al)} alleles returned for Rb1 belong to Rb1")
rows = mgi.phenotypes("MGI:97874")
hit = [r for r in rows if r["genotype"] == "MGI:2166359" and r["mp"] == "MP:0000600"]
ok(len(hit) == 1 and hit[0]["allelic_composition"] == "Rb1<tm1Tyj>/Rb1<tm1Tyj>"
   and hit[0]["background"] == "involves: 129S2/SvPas" and hit[0]["pmids"] == ["12529408"]
   and hit[0]["mp_name"] == "liver hypoplasia",
   "genotype MGI:2166359, Rb1<tm1Tyj> homozygous on 129S2/SvPas, has liver hypoplasia (PMID 12529408)")
ok(all("MGI:97874" in r["markers"] for r in rows), "every phenotype row returned names Rb1 among its markers")

# --- stubbed failures: each guard must fire ---
def mk(name, body):
    if name == "markers":
        return gzip.compress(body.encode())
    return body.encode()
H = mgi.REPORTS["markers"][2]
mrow = "MGI:97874\t14\t36.63\t1\t2\t+\tRb1\tO\tRB transcriptional corepressor 1\tGene\tprotein coding gene\tpRb\t\t\n"
wrow = "NULL\t3\tN/A\t\t\t\tOld1\tW\twithdrawn, = Rb1\tGene\t\t\tMGI:97874\tRb1\n"
arow = "MGI:1857242\tRb1<tm1Tyj>\tname\tTargeted\tNull/knockout\t1406933\tMGI:97874\tRb1\t\t\t\t\tname\n"
prow = "Rb1<tm1Tyj>/Rb1<tm1Tyj>\tRb1<tm1Tyj>\tMGI:1857242\tinvolves: 129S2/SvPas\tMP:0000600\t12529408\tMGI:97874\tMGI:2166359\n"
floors = {n: v[3] for n, v in mgi.REPORTS.items()}
def set_floor(n):
    for k in mgi.REPORTS:
        mgi.REPORTS[k] = mgi.REPORTS[k][:3] + (n if n is not None else floors[k],)
set_floor(1)
ok(len(mgi.parse("markers", mk("markers", H + "\n" + mrow + wrow))) == 2, "a well-formed markers report parses")
raises(mgi.MGIError, lambda: mgi.parse("markers", b"<html>error</html>\n"), "an HTML page instead of a report", "not a complete gzip")
raises(mgi.MGIError, lambda: mgi.parse("alleles", b"<html>busy</html>\n"), "an HTML page in a plain report", "HTML")
raises(mgi.MGIError, lambda: mgi.parse("alleles", b"\xef\xbb\xbf" + arow.encode()), "a byte-order mark", "BOM")
raises(mgi.MGIError, lambda: mgi.parse("alleles", (arow + arow[:40]).encode()), "a cut-off last line", "cut off")
raises(mgi.MGIError, lambda: mgi.parse("markers", mk("markers", H.replace("Status", "State") + "\n" + mrow)), "a changed header", "header")
raises(mgi.MGIError, lambda: mgi.parse("markers", mk("markers", H + "\n" + mrow.replace("MGI:97874", "97874"))), "a marker row without an MGI id", "malformed")
raises(mgi.MGIError, lambda: mgi.parse("markers", mk("markers", H + "\n" + wrow.replace("MGI:97874", "X1"))), "a withdrawn row with a bad target", "malformed")
raises(mgi.MGIError, lambda: mgi.parse("alleles", (arow.replace("\tMGI:97874", "\t") ).encode()), "an allele without its marker id", "malformed")
raises(mgi.MGIError, lambda: mgi.parse("phenotypes", prow.replace("MP:0000600", "MP:600").encode()), "a phenotype row with a bad MP id", "malformed")
raises(mgi.MGIError, lambda: mgi.parse("phenotypes", prow.replace("12529408", "PMID:1").encode()), "a phenotype row with a bad PubMed id", "malformed")
raises(mgi.MGIError, lambda: mgi.parse("phenotypes", prow.replace("\tMGI:2166359", "\t").encode()), "a phenotype row without a genotype id", "malformed")
raises(mgi.MGIError, lambda: mgi.parse("phenotypes", (prow.rstrip("\n") + "\textra\n").encode()), "a row with an extra column", "malformed")
set_floor(None)
raises(mgi.MGIError, lambda: mgi.parse("alleles", arow.encode()), "a report with too few rows", "fewer than")

class Resp(io.BytesIO):
    def __init__(self, body, headers, status=200):
        super().__init__(body); self.status = status; self.headers = headers
    def __enter__(self): return self
    def __exit__(self, *a): self.close()
real_urlopen = urllib.request.urlopen
calls = []
def serve(body, status=200, length=True, modified="Mon, 14 Dec 2026 13:01:14 GMT"):
    h = {"ETag": '"x"'}
    if length:
        h["Content-Length"] = str(len(body)) if length is True else length
    if modified:
        h["Last-Modified"] = modified
    def fake(req, timeout=None):
        calls.append(req.full_url)
        return Resp(body, h, status)
    urllib.request.urlopen = fake
dest = tempfile.mkdtemp(dir=".")
set_floor(1)
good = (arow * 3).encode()
class Seq:
    def __init__(self, bodies): self.bodies = list(bodies)
    def __call__(self, req, timeout=None):
        calls.append(req.full_url); body, n = self.bodies.pop(0)
        return Resp(body, {"Content-Length": str(n), "Last-Modified": "Mon, 14 Dec 2026 13:01:14 GMT"})
calls.clear(); urllib.request.urlopen = Seq([(good[:10], len(good)), (good, len(good))])
d2 = tempfile.mkdtemp(dir=".")
ok(open(mgi.fetch("alleles", d2), "rb").read() == good and len(calls) == 2, "a cut-off transfer is retried whole and then kept")
calls.clear(); urllib.request.urlopen = Seq([(good[:10], len(good))] * 3)
raises(mgi.MGIError, lambda: mgi.fetch("alleles", tempfile.mkdtemp(dir=".")), "a transfer cut off three times is refused", "bytes received")
ok(len(calls) == 3, "it gives up after three attempts")
for args, what, text in [((good, 206), "a 206 reply", "HTTP 206"),
                         ((good, 200, False), "a reply without Content-Length", "Content-Length"),
                         ((good, 200, True, None), "a reply without Last-Modified", "Last-Modified"),
                         ((good, 200, str(len(good) + 5)), "a body shorter than its Content-Length", "bytes received"),
                         ((good.replace(b"MGI:1857242", b"XX", 1), 200), "a body that does not parse", "malformed")]:
    serve(*args)
    raises(mgi.MGIError, lambda: mgi.fetch("alleles", dest), what, text)
ok(os.listdir(dest) == [], "a refused download leaves nothing behind")
serve(good)
p = mgi.fetch("alleles", dest)
meta = json.load(open(p + ".json"))
ok(meta["rows"] == 3 and meta["bytes"] == len(good) and meta["last_modified"].startswith("Mon, 14 Dec 2026"),
   "a kept download has a sidecar with its size, rows, sha256 and Last-Modified")
calls.clear(); mgi.fetch("alleles", dest)
ok(calls == [], "a verified cached copy is reused without a download")
open(p, "r+b").write(b"X")
mgi.fetch("alleles", dest)
ok(open(p, "rb").read() == good and len(calls) == 1, "a cached copy that no longer matches its sidecar is fetched again")
urllib.request.urlopen = real_urlopen
real_fetch = mgi.fetch
mgi.fetch = lambda name, dest=mgi.DEST, refresh=False: p
open(p, "wb").write((arow * 4).encode())
raises(mgi.MGIError, lambda: mgi.load("alleles"), "bytes changed after verification are refused on read", "sidecar")
mgi.fetch = real_fetch

real_load = mgi.load
def fake_tables(days, mrows=None, prows=None, arows=None):
    data = {"markers": mrows or [mrow.rstrip("\n").split("\t")], "alleles": arows or [arow.rstrip("\n").split("\t")],
            "phenotypes": prows or [prow.rstrip("\n").split("\t")], "mp": [["MP:0000600", "liver hypoplasia", "d"]]}
    mgi.load = lambda n, d=mgi.DEST: (data[n], {"last_modified": days.get(n, "Mon, 14 Dec 2026 13:01:14 GMT")})
    mgi._tables.clear()
    try:
        return mgi.tables("stub")
    finally:
        mgi.load = real_load; mgi._tables.clear()
ok(fake_tables({})[5] == "2026-12-14", "four reports from one build load together")
raises(mgi.MGIError, lambda: fake_tables({"mp": "Mon, 21 Dec 2026 13:01:34 GMT"}), "reports from two different builds", "different builds")
raises(mgi.MGIError, lambda: fake_tables({}, mrows=[mrow.rstrip("\n").split("\t")] * 2), "a marker listed twice", "twice")
raises(mgi.MGIError, lambda: fake_tables({}, arows=[arow.rstrip("\n").split("\t")] * 2), "an allele listed twice", "twice")
raises(mgi.MGIError, lambda: fake_tables({}, prows=[prow.replace("MP:0000600", "MP:0099999").rstrip("\n").split("\t")]),
       "a phenotype naming an MP term not in the vocabulary", "unknown MP")
raises(mgi.MGIError, lambda: fake_tables({}, prows=[prow.replace("\tMGI:97874\t", "\tMGI:1\t").rstrip("\n").split("\t")]),
       "a phenotype naming a marker that is not current", "not current")
set_floor(None)
print("all checks passed")
PYEOF
python3 -I tryit.py
```

Expect 46 `ok` lines ending in `all checks passed`. On 2026-12-15 the run took 30 to 90 seconds, most of
it downloading. Each of 28 single-check mutations of the helper makes it fail; one of them (dropping the
withdrawn-symbol mapping) fails by raising `Unresolved` mid-run rather than at an assertion, which still
fails the run.

## Sources

- MGI licensing: https://www.informatics.jax.org/mgihome/other/copyright.shtml
- MGI report descriptions and files: https://www.informatics.jax.org/downloads/reports/index.html
- Baldarelli RM et al. (2024) Mouse Genome Informatics: an integrated knowledgebase system for the
  laboratory mouse. *Genetics* 227(1):iyae031. PMID 38531069.
