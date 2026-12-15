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
are the copyrighted work of the attributed author or publisher unless otherwise noted. MGI database
resources have permission to display these images, but not to redistribute them." The same page licenses
the MP ontology under CC BY 4.0. The four reports used here are data and annotations, and this skill reads
no images. When you share results, credit MGI
(Baldarelli et al. 2024, *Genetics*, PMID 38531069) and the build date, link the licence, and say what you
changed.

## Builds, not releases

MGI has no numbered releases. Every report is regenerated weekly in place, and the old copy is gone.
So the skill cannot pin a checksum. What it does instead:

- **Download whole, parse whole, then keep.** Each report must arrive with HTTP 200, a `Content-Length`,
  and a `Last-Modified` that parses as an HTTP date. The body is read to the end of the stream and must
  be exactly `Content-Length` bytes; for the gzipped marker report the gzip stream must also be complete.
  A transfer that fails those checks (MGI's server cut one off on 2026-12-15) is downloaded again from the
  start, up to three times, never resumed. Then every row is parsed and checked (column count, id
  formats, the documented header where there is one), and a report with fewer rows than a complete one
  has is refused, before anything is written.
- **Swap a pair, never half of one.** The bytes are stored under a name that starts with their sha256,
  and a `.json` sidecar (URL, file, size, sha256, row count, `Last-Modified`, `ETag`) points to them. A
  refresh writes the new file first and switches by replacing the sidecar in one step, so an interrupted
  refresh leaves the previous good pair in place. A cached copy is used only while its bytes match the
  sidecar, and the bytes that were checked are the bytes that are parsed.
- **One build at a time.** MGI writes all reports of a build within minutes (48 seconds apart on
  2026-12-14). `fetch_all()` refuses reports whose `Last-Modified` times are more than an hour apart,
  even on the same day, after first downloading all four again once in case a fetch straddled the
  weekly rebuild. It holds a lock on the cache directory while it fetches and reads, and returns a
  `Build`: the four reports parsed once, with their checksums and the build date. Every lookup takes
  that `Build` and never rereads the cache, so a refresh elsewhere cannot change a result half-way.
  Call `fetch_all()` again to see a new build.
- **What this cannot catch.** A server that declares a shorter `Content-Length` for a cut file and ends
  the file on a line break passes the length check. The row floors and MGI's per-row formats are the
  remaining defence; they catch a large loss, not a few missing rows.

Quote the build date (`b.date`) and the checksums (`b.sha256`) next to any count. Counts below are from the 2026-12-14 build.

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
- MGI's **withdrawn-symbol** rows (77,771 rows for 77,495 symbols), each naming the MGI id that replaced
  the symbol. `Gpr30` resolves to `Gper1` this way;
- if these records name more than one MGI id in total, it raises `Ambiguous` and lists them all, including
  a replacement id that is not in the report. That is 576 symbols in the 2026-12-14 build; 200 of them are
  a current symbol that is also a withdrawn symbol pointing elsewhere;
- one replacement id that is not a current marker in the report raises `Unresolved`, naming it;
- a symbol withdrawn with no replacement (182 of them) raises `Withdrawn`. If the same spelling is also a
  current symbol, the current marker is returned with `withdrawn_also=True`, because an older paper may
  mean the withdrawn one;
- anything else raises `Unresolved`, never an empty result. A withdrawn row that names a replacement
  symbol without its id is refused as malformed.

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
(`involves: 129S2/SvPas`), the MP term, the PubMed ids, and the marker(s). `phenotypes()` adds
`alleles_of_marker`, the allele ids in the genotype that the allele report assigns to the queried marker.
If the allele report assigns a genotype's allele to a marker the genotype row does not name, the build is
refused as inconsistent rather than crediting the wrong gene.
Read it as "mice of this
genotype, on this background, showed this phenotype", never as "the gene causes it":

- the same allele can give different phenotypes on different backgrounds, and a heterozygote
  (`Rb1<tm1Brd>/Rb1<+>`) is a different genotype from the homozygote;
- MGI's documentation scopes this report to genotypes of **gene** markers, **excluding conditional
  mutations**. MGI's report of all genotypes, `MGI_PhenoGenoMP.rpt`, has no allele ids and is not read
  here. In the 2026-12-14 build, 2 rows of this report name two markers (an *Atm*;*Rad50* genotype,
  `MGI:5614077`): `markers` keeps both, and each gene is credited only its own allele;
- 66,652 rows (23%) carry no PubMed id. 51,598 of those are on IMPC, KOMP or EUCOMM alleles, whose
  phenotypes come from direct data submissions rather than papers. An empty `pmids` is MGI's value, not
  a parsing gap;
- an empty result from `phenotypes()` means this report has no row for the gene. MGI may still hold
  phenotypes for conditional or other genotypes in reports not read here, and none of this is evidence
  that mutants are normal.

## Set up the helper

Standard library only. It downloads the four reports (about 87 MB; 20 to 60 seconds on 2026-12-15) into
`mgi_reports/`.

```bash
cat > mgi.py <<'PYEOF'
"""MGI weekly reports: downloaded whole, parsed completely, checked as one build, joined on MGI ids."""
import datetime, email.utils, fcntl, gzip, hashlib, http.client, io, json, os, re, tempfile, urllib.error, urllib.request

from typing import NamedTuple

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
        return (f[7] == "W" and f[0] == "NULL" and f[6] != ""
                and (MGI.fullmatch(f[12]) if f[13] else f[12] == ""))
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


def _modified(value):
    """The Last-Modified header as an aware datetime, or MGIError if it is not an HTTP date."""
    try:
        when = email.utils.parsedate_to_datetime(value)
    except (TypeError, ValueError, IndexError) as e:
        raise MGIError(f"Last-Modified {value!r} is not an HTTP date") from e
    if when is None or when.tzinfo is None:
        raise MGIError(f"Last-Modified {value!r} is not an HTTP date")
    return when


def _cached(name, dest):
    """(bytes, sidecar) of the cached copy if its bytes match its sidecar, else None."""
    meta = _sidecar(os.path.join(dest, REPORTS[name][0]))
    if not meta or not isinstance(meta.get("file"), str):
        return None
    try:
        with open(os.path.join(dest, os.path.basename(meta["file"])), "rb") as f:
            raw = f.read()
    except OSError:
        return None
    return (raw, meta) if hashlib.sha256(raw).hexdigest() == meta.get("sha256") else None


def _download(url, name):
    """Bytes of one complete transfer: read to EOF, length equal to Content-Length, gzip intact."""
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r:
        length, modified = r.headers.get("Content-Length"), r.headers.get("Last-Modified")
        if r.status != 200 or not (length or "").isdigit():
            raise MGIError(f"{url}: HTTP {r.status}, Content-Length {length!r}, Last-Modified {modified!r}")
        _modified(modified)
        chunks, got, cap = [], 0, int(length) + (1 << 20)
        while got <= cap:                              # read to EOF, bounded, never stopping at the header
            block = r.read(1 << 20)
            if not block:
                break
            chunks.append(block); got += len(block)
        raw, etag = b"".join(chunks), r.headers.get("ETag")
    if len(raw) != int(length):
        raise _Short(f"{url}: {len(raw)} bytes received, Content-Length {length}")
    if name == "markers":
        try:
            gzip.decompress(raw)
        except (OSError, EOFError) as e:
            raise _Short(f"{url}: the gzip stream is incomplete: {e}") from e
    return raw, modified, etag


class _Short(MGIError):
    """A transfer that ended early; retried."""


def fetch(name, dest=DEST, refresh=False):
    """Local path of a verified copy of the report. A cached copy is used only if its bytes match its sidecar.

    New bytes are written under their own content-addressed name, then the sidecar is swapped in one
    os.replace, so an interrupted refresh leaves the previous good pair in place."""
    url, side = BASE + REPORTS[name][0], os.path.join(dest, REPORTS[name][0])
    os.makedirs(dest, exist_ok=True)
    cached = None if refresh else _cached(name, dest)
    if cached:
        return os.path.join(dest, os.path.basename(cached[1]["file"]))
    for attempt in range(1, ATTEMPTS + 1):            # a cut-off transfer is retried whole, never resumed
        try:
            raw, modified, etag = _download(url, name)
            break
        except (_Short, urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt == ATTEMPTS:
                if isinstance(e, MGIError):
                    raise
                raise MGIError(f"{url}: {e}") from e
    rows = parse(name, raw)                            # the whole report must parse before it is kept
    sha = hashlib.sha256(raw).hexdigest()
    meta = {"url": url, "file": f"{sha[:16]}-{REPORTS[name][0]}", "bytes": len(raw), "sha256": sha,
            "last_modified": modified, "etag": etag, "rows": len(rows)}
    old = _sidecar(side)
    tmps = []
    try:
        fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part"); tmps.append(tmp)
        with os.fdopen(fd, "wb") as out:
            out.write(raw)
        os.replace(tmp, os.path.join(dest, meta["file"]))
        fd, tmp = tempfile.mkstemp(dir=dest, suffix=".json.part"); tmps.append(tmp)
        with os.fdopen(fd, "w") as out:
            json.dump(meta, out, indent=1)
        os.replace(tmp, side + ".json")                # the single step that switches to the new copy
    finally:
        for t in tmps:
            if os.path.exists(t):
                os.remove(t)
    if old and isinstance(old.get("file"), str) and old["file"] != meta["file"]:
        try:
            os.remove(os.path.join(dest, os.path.basename(old["file"])))
        except OSError:
            pass
    return os.path.join(dest, meta["file"])


def check_build(metas):
    """The build date of a set of sidecars, or MGIError if they are not one weekly build.

    MGI writes all reports of a build within minutes (48 seconds apart on 2026-12-14), so reports more
    than an hour apart are from different builds, even on the same day."""
    times = [_modified(m["last_modified"]) for m in metas]
    if max(times) - min(times) > datetime.timedelta(hours=1):
        raise MGIError("the reports come from different builds ("
                       + ", ".join(sorted({t.isoformat() for t in times})) + "); fetch all four with refresh=True")
    return min(times).date().isoformat()


class Build(NamedTuple):
    """One weekly build, read once: every lookup takes a Build and never rereads the cache."""
    date: str
    sha256: tuple
    markers: dict
    withdrawn: dict
    alleles: dict
    phenotypes: tuple
    mp: dict


def _build(loaded):
    """Tables from the four (rows, sidecar) pairs of one build, with cross-report checks."""
    date = check_build([m for _, m in loaded.values()])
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
    mp = {}
    for f in loaded["mp"][0]:
        if f[0] in mp:
            raise MGIError(f"mp: {f[0]} is listed twice")
        mp[f[0]] = f[1]
    for f in loaded["phenotypes"][0]:
        mks = f[6].split("|")
        if f[4] not in mp or any(m not in markers for m in mks):
            raise MGIError(f"phenotypes: {f[7]} names an unknown MP term or a marker that is not current")
        for a in f[2].split("|"):
            if a in alleles and alleles[a]["marker"] not in mks:
                raise MGIError(f"phenotypes: genotype {f[7]} names allele {a}, which the allele report assigns to "
                               f"{alleles[a]['marker']}, not to {f[6]}: the reports disagree")
    return Build(date, tuple(m["sha256"] for _, m in loaded.values()), markers,
                 {k: frozenset(v) for k, v in wsym.items()}, alleles, tuple(map(tuple, loaded["phenotypes"][0])), mp)


def fetch_all(dest=DEST, refresh=False):
    """Fetch the four reports and return them as one Build, read under a lock on the cache directory
    so no concurrent refresh can swap a file between the checks and the read. A mix of weekly builds
    is fetched again once, then refused."""
    os.makedirs(dest, exist_ok=True)
    with open(os.path.join(dest, ".lock"), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        for again in (refresh, True):
            loaded = {}
            for n in REPORTS:
                fetch(n, dest, again)
                cached = _cached(n, dest)
                if not cached:
                    raise MGIError(f"{n}: the cached file does not match its sidecar")
                loaded[n] = (parse(n, cached[0]), cached[1])
            try:
                return _build(loaded)
            except MGIError as e:
                if again or "different builds" not in str(e):
                    raise


def marker(b, mgi_id):
    """The current marker for an MGI marker id in Build b."""
    if not isinstance(mgi_id, str) or not MGI.fullmatch(mgi_id):
        raise ValueError(f"not an MGI id: {mgi_id!r}")
    if mgi_id in b.markers:
        return dict(b.markers[mgi_id])
    named = sorted(s for s, t in b.withdrawn.items() if mgi_id in t)
    why = f"; MGI names it as the replacement for withdrawn symbol(s) {', '.join(named[:3])}" if named else ""
    raise Unresolved(f"{mgi_id}: not a current marker in MGI's marker report of {b.date}{why}. It may be "
                     "withdrawn, a marker type the report omits, an allele, a genotype or a secondary id; "
                     "check it at informatics.jax.org")


def from_symbol(b, symbol):
    """The one marker MGI's records tie to an exact symbol: a current marker with that symbol, or the
    replacement named by a withdrawn-symbol row. Two or more candidates raise Ambiguous, listing all.
    A current symbol that is also withdrawn (with no replacement) elsewhere is returned with
    withdrawn_also=True, because an older paper may mean the withdrawn marker."""
    targets = b.withdrawn.get(symbol, frozenset())
    named = {m for m, r in b.markers.items() if r["symbol"] == symbol} | (targets - {""})
    if len(named) > 1:
        raise Ambiguous(symbol, tuple(sorted(named)))
    if named:
        m = named.pop()
        if m not in b.markers:
            raise Unresolved(f"{symbol!r}: withdrawn in MGI; its replacement {m} is not a current marker in "
                             "the report; check it at informatics.jax.org")
        return dict(b.markers[m], requested=symbol, via_withdrawn=b.markers[m]["symbol"] != symbol,
                    withdrawn_also="" in targets)
    if symbol in b.withdrawn:
        raise Withdrawn(f"{symbol!r}: withdrawn in MGI with no replacement marker")
    raise Unresolved(f"{symbol!r}: not a current or withdrawn marker symbol in MGI (symbols are case-sensitive)")


def alleles(b, mgi_id):
    """Alleles the phenotypic-allele report assigns to a current marker of Build b."""
    m = marker(b, mgi_id)["mgi"]
    return [dict(a) for a in b.alleles.values() if a["marker"] == m]


def phenotypes(b, mgi_id):
    """Genotype-level MP annotations in MGI_GenePheno for genotypes involving the marker. `alleles_of_marker`
    lists the genotype's allele ids that the allele report assigns to this marker."""
    m = marker(b, mgi_id)["mgi"]
    out = []
    for comp, symbols, ids, background, term, pmids, mks, geno in b.phenotypes:
        if m in mks.split("|"):
            mine = [a for a in ids.split("|") if a in b.alleles and b.alleles[a]["marker"] == m]
            out.append({"genotype": geno, "allelic_composition": comp, "allele_ids": ids.split("|"),
                        "alleles_of_marker": mine,
                        "allele_symbols": symbols.split("|"), "background": background,
                        "markers": mks.split("|"), "mp": term, "mp_name": b.mp[term],
                        "pmids": pmids.split("|") if pmids else []})
    return out
PYEOF
```

## Get the files

```python
import json, os
import mgi

b = mgi.fetch_all()                                  # one Build; refuses a mix of weekly builds
print("build", b.date)
for name in mgi.REPORTS:
    meta = json.load(open(os.path.join(mgi.DEST, mgi.REPORTS[name][0] + ".json")))
    print(f"{name:10} {meta['bytes']:>9} bytes {meta['rows']:>7} rows  {meta['last_modified']}  {meta['file']}")
```

Output, 2026-12-15:

```text
build 2026-12-14
markers     13780267 bytes  734680 rows  Mon, 14 Dec 2026 13:01:26 GMT  2b4979cee1c390c9-MRK_List1.rpt.gz
alleles     32407423 bytes  142261 rows  Mon, 14 Dec 2026 13:01:14 GMT  dc4ad834c68f3b7a-MGI_PhenotypicAllele.rpt
phenotypes  38111064 bytes  286424 rows  Mon, 14 Dec 2026 13:00:46 GMT  0d7e6a8ec173b705-MGI_GenePheno.rpt
mp           2970095 bytes   15430 rows  Mon, 14 Dec 2026 13:01:34 GMT  09bde0608df79c63-VOC_MammalianPhenotype.rpt
```

`fetch_all(refresh=True)` downloads all four again even when the cache is intact; use it after MGI's
weekly rebuild. The file names start with the first 16 hex digits of each file's sha256. The sidecar's `sha256` and `last_modified` are the only record of
which build you read, so keep them with anything you publish.

## Resolve a symbol or an MGI id

```python
import mgi

b = mgi.fetch_all()
for q in ["Rb1", "Gpr30", "0610005A07Rik", "H2afb1", "100038965", "rb1"]:
    try:
        m = mgi.from_symbol(b, q)
        via = " via a withdrawn symbol" if m["via_withdrawn"] else ""
        via += " (the spelling was also withdrawn elsewhere)" if m["withdrawn_also"] else ""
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

`marker(b, "MGI:97874")` returns the same record by id and raises `ValueError` for anything that is not an
`MGI:` id. Records from `from_symbol()` carry `requested`, `via_withdrawn` and `withdrawn_also`; keep them next to `mgi` in
anything you publish, so the mapping can be checked. Choose between `Ambiguous` candidates from the
paper's context (chromosome, marker type, the allele named), not by picking the first.

## Alleles and phenotypes of a gene

```python
from collections import Counter
import mgi

b = mgi.fetch_all()
g = mgi.marker(b, "MGI:97874")                               # Rb1
al = mgi.alleles(b, g["mgi"])
rows = mgi.phenotypes(b, g["mgi"])
genotypes = {}
for r in rows:
    genotypes.setdefault(r["genotype"], []).append(r)
print(f"{g['symbol']} {g['mgi']}: {len(al)} alleles in the phenotypic-allele report; "
      f"{len(rows)} MP annotations on {len(genotypes)} genotypes")
print("allele types:", dict(Counter(a["type"] for a in al).most_common(4)))
print("genotypes by number of Rb1 alleles:", dict(Counter(len(v[0]["alleles_of_marker"]) for v in genotypes.values())))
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
genotypes by number of Rb1 alleles: {1: 28, 2: 2}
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
as a genotype's, with its background, and count papers as distinct PubMed ids per genotype. The count of
Rb1 alleles comes from `alleles_of_marker`, so an allele of another gene in the same genotype is never
counted as Rb1's. The two genotypes with two Rb1 alleles are compound heterozygotes (two different
mutant alleles); a genotype naming `Rb1<+>` is a heterozygote over wild type, and `<+>` has no allele id. Rows count annotations, not mice or experiments: one paper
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
  and `100038965` was withdrawn with no replacement;
- the joint *Atm*;*Rad50* genotype `MGI:5614077` keeps both markers and credits each gene only its own allele;
- *Rb1* has at least 150 phenotype rows on at least 25 genotypes.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > mgi.py <<'PYEOF'
"""MGI weekly reports: downloaded whole, parsed completely, checked as one build, joined on MGI ids."""
import datetime, email.utils, fcntl, gzip, hashlib, http.client, io, json, os, re, tempfile, urllib.error, urllib.request

from typing import NamedTuple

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
        return (f[7] == "W" and f[0] == "NULL" and f[6] != ""
                and (MGI.fullmatch(f[12]) if f[13] else f[12] == ""))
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


def _modified(value):
    """The Last-Modified header as an aware datetime, or MGIError if it is not an HTTP date."""
    try:
        when = email.utils.parsedate_to_datetime(value)
    except (TypeError, ValueError, IndexError) as e:
        raise MGIError(f"Last-Modified {value!r} is not an HTTP date") from e
    if when is None or when.tzinfo is None:
        raise MGIError(f"Last-Modified {value!r} is not an HTTP date")
    return when


def _cached(name, dest):
    """(bytes, sidecar) of the cached copy if its bytes match its sidecar, else None."""
    meta = _sidecar(os.path.join(dest, REPORTS[name][0]))
    if not meta or not isinstance(meta.get("file"), str):
        return None
    try:
        with open(os.path.join(dest, os.path.basename(meta["file"])), "rb") as f:
            raw = f.read()
    except OSError:
        return None
    return (raw, meta) if hashlib.sha256(raw).hexdigest() == meta.get("sha256") else None


def _download(url, name):
    """Bytes of one complete transfer: read to EOF, length equal to Content-Length, gzip intact."""
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r:
        length, modified = r.headers.get("Content-Length"), r.headers.get("Last-Modified")
        if r.status != 200 or not (length or "").isdigit():
            raise MGIError(f"{url}: HTTP {r.status}, Content-Length {length!r}, Last-Modified {modified!r}")
        _modified(modified)
        chunks, got, cap = [], 0, int(length) + (1 << 20)
        while got <= cap:                              # read to EOF, bounded, never stopping at the header
            block = r.read(1 << 20)
            if not block:
                break
            chunks.append(block); got += len(block)
        raw, etag = b"".join(chunks), r.headers.get("ETag")
    if len(raw) != int(length):
        raise _Short(f"{url}: {len(raw)} bytes received, Content-Length {length}")
    if name == "markers":
        try:
            gzip.decompress(raw)
        except (OSError, EOFError) as e:
            raise _Short(f"{url}: the gzip stream is incomplete: {e}") from e
    return raw, modified, etag


class _Short(MGIError):
    """A transfer that ended early; retried."""


def fetch(name, dest=DEST, refresh=False):
    """Local path of a verified copy of the report. A cached copy is used only if its bytes match its sidecar.

    New bytes are written under their own content-addressed name, then the sidecar is swapped in one
    os.replace, so an interrupted refresh leaves the previous good pair in place."""
    url, side = BASE + REPORTS[name][0], os.path.join(dest, REPORTS[name][0])
    os.makedirs(dest, exist_ok=True)
    cached = None if refresh else _cached(name, dest)
    if cached:
        return os.path.join(dest, os.path.basename(cached[1]["file"]))
    for attempt in range(1, ATTEMPTS + 1):            # a cut-off transfer is retried whole, never resumed
        try:
            raw, modified, etag = _download(url, name)
            break
        except (_Short, urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if attempt == ATTEMPTS:
                if isinstance(e, MGIError):
                    raise
                raise MGIError(f"{url}: {e}") from e
    rows = parse(name, raw)                            # the whole report must parse before it is kept
    sha = hashlib.sha256(raw).hexdigest()
    meta = {"url": url, "file": f"{sha[:16]}-{REPORTS[name][0]}", "bytes": len(raw), "sha256": sha,
            "last_modified": modified, "etag": etag, "rows": len(rows)}
    old = _sidecar(side)
    tmps = []
    try:
        fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part"); tmps.append(tmp)
        with os.fdopen(fd, "wb") as out:
            out.write(raw)
        os.replace(tmp, os.path.join(dest, meta["file"]))
        fd, tmp = tempfile.mkstemp(dir=dest, suffix=".json.part"); tmps.append(tmp)
        with os.fdopen(fd, "w") as out:
            json.dump(meta, out, indent=1)
        os.replace(tmp, side + ".json")                # the single step that switches to the new copy
    finally:
        for t in tmps:
            if os.path.exists(t):
                os.remove(t)
    if old and isinstance(old.get("file"), str) and old["file"] != meta["file"]:
        try:
            os.remove(os.path.join(dest, os.path.basename(old["file"])))
        except OSError:
            pass
    return os.path.join(dest, meta["file"])


def check_build(metas):
    """The build date of a set of sidecars, or MGIError if they are not one weekly build.

    MGI writes all reports of a build within minutes (48 seconds apart on 2026-12-14), so reports more
    than an hour apart are from different builds, even on the same day."""
    times = [_modified(m["last_modified"]) for m in metas]
    if max(times) - min(times) > datetime.timedelta(hours=1):
        raise MGIError("the reports come from different builds ("
                       + ", ".join(sorted({t.isoformat() for t in times})) + "); fetch all four with refresh=True")
    return min(times).date().isoformat()


class Build(NamedTuple):
    """One weekly build, read once: every lookup takes a Build and never rereads the cache."""
    date: str
    sha256: tuple
    markers: dict
    withdrawn: dict
    alleles: dict
    phenotypes: tuple
    mp: dict


def _build(loaded):
    """Tables from the four (rows, sidecar) pairs of one build, with cross-report checks."""
    date = check_build([m for _, m in loaded.values()])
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
    mp = {}
    for f in loaded["mp"][0]:
        if f[0] in mp:
            raise MGIError(f"mp: {f[0]} is listed twice")
        mp[f[0]] = f[1]
    for f in loaded["phenotypes"][0]:
        mks = f[6].split("|")
        if f[4] not in mp or any(m not in markers for m in mks):
            raise MGIError(f"phenotypes: {f[7]} names an unknown MP term or a marker that is not current")
        for a in f[2].split("|"):
            if a in alleles and alleles[a]["marker"] not in mks:
                raise MGIError(f"phenotypes: genotype {f[7]} names allele {a}, which the allele report assigns to "
                               f"{alleles[a]['marker']}, not to {f[6]}: the reports disagree")
    return Build(date, tuple(m["sha256"] for _, m in loaded.values()), markers,
                 {k: frozenset(v) for k, v in wsym.items()}, alleles, tuple(map(tuple, loaded["phenotypes"][0])), mp)


def fetch_all(dest=DEST, refresh=False):
    """Fetch the four reports and return them as one Build, read under a lock on the cache directory
    so no concurrent refresh can swap a file between the checks and the read. A mix of weekly builds
    is fetched again once, then refused."""
    os.makedirs(dest, exist_ok=True)
    with open(os.path.join(dest, ".lock"), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        for again in (refresh, True):
            loaded = {}
            for n in REPORTS:
                fetch(n, dest, again)
                cached = _cached(n, dest)
                if not cached:
                    raise MGIError(f"{n}: the cached file does not match its sidecar")
                loaded[n] = (parse(n, cached[0]), cached[1])
            try:
                return _build(loaded)
            except MGIError as e:
                if again or "different builds" not in str(e):
                    raise


def marker(b, mgi_id):
    """The current marker for an MGI marker id in Build b."""
    if not isinstance(mgi_id, str) or not MGI.fullmatch(mgi_id):
        raise ValueError(f"not an MGI id: {mgi_id!r}")
    if mgi_id in b.markers:
        return dict(b.markers[mgi_id])
    named = sorted(s for s, t in b.withdrawn.items() if mgi_id in t)
    why = f"; MGI names it as the replacement for withdrawn symbol(s) {', '.join(named[:3])}" if named else ""
    raise Unresolved(f"{mgi_id}: not a current marker in MGI's marker report of {b.date}{why}. It may be "
                     "withdrawn, a marker type the report omits, an allele, a genotype or a secondary id; "
                     "check it at informatics.jax.org")


def from_symbol(b, symbol):
    """The one marker MGI's records tie to an exact symbol: a current marker with that symbol, or the
    replacement named by a withdrawn-symbol row. Two or more candidates raise Ambiguous, listing all.
    A current symbol that is also withdrawn (with no replacement) elsewhere is returned with
    withdrawn_also=True, because an older paper may mean the withdrawn marker."""
    targets = b.withdrawn.get(symbol, frozenset())
    named = {m for m, r in b.markers.items() if r["symbol"] == symbol} | (targets - {""})
    if len(named) > 1:
        raise Ambiguous(symbol, tuple(sorted(named)))
    if named:
        m = named.pop()
        if m not in b.markers:
            raise Unresolved(f"{symbol!r}: withdrawn in MGI; its replacement {m} is not a current marker in "
                             "the report; check it at informatics.jax.org")
        return dict(b.markers[m], requested=symbol, via_withdrawn=b.markers[m]["symbol"] != symbol,
                    withdrawn_also="" in targets)
    if symbol in b.withdrawn:
        raise Withdrawn(f"{symbol!r}: withdrawn in MGI with no replacement marker")
    raise Unresolved(f"{symbol!r}: not a current or withdrawn marker symbol in MGI (symbols are case-sensitive)")


def alleles(b, mgi_id):
    """Alleles the phenotypic-allele report assigns to a current marker of Build b."""
    m = marker(b, mgi_id)["mgi"]
    return [dict(a) for a in b.alleles.values() if a["marker"] == m]


def phenotypes(b, mgi_id):
    """Genotype-level MP annotations in MGI_GenePheno for genotypes involving the marker. `alleles_of_marker`
    lists the genotype's allele ids that the allele report assigns to this marker."""
    m = marker(b, mgi_id)["mgi"]
    out = []
    for comp, symbols, ids, background, term, pmids, mks, geno in b.phenotypes:
        if m in mks.split("|"):
            mine = [a for a in ids.split("|") if a in b.alleles and b.alleles[a]["marker"] == m]
            out.append({"genotype": geno, "allelic_composition": comp, "allele_ids": ids.split("|"),
                        "alleles_of_marker": mine,
                        "allele_symbols": symbols.split("|"), "background": background,
                        "markers": mks.split("|"), "mp": term, "mp_name": b.mp[term],
                        "pmids": pmids.split("|") if pmids else []})
    return out
PYEOF
cat > tryit.py <<'PYEOF'
import email.utils, fcntl, gzip, io, json, os, sys, tempfile, urllib.request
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
b = mgi.fetch_all()
ok(len(b.markers) > 650000 and len(b.alleles) > 140000 and len(b.phenotypes) > 280000 and len(b.mp) > 15000,
   f"build {b.date}: {len(b.markers)} current markers, {len(b.alleles)} alleles, {len(b.phenotypes)} phenotype rows")
rb1 = mgi.marker(b, "MGI:97874")
ok((rb1["symbol"], rb1["type"], rb1["chr"]) == ("Rb1", "Gene", "14"), "MGI:97874 is Rb1, a gene on chromosome 14")
ok(mgi.from_symbol(b, "Rb1")["mgi"] == "MGI:97874", "the current symbol Rb1 maps to MGI:97874")
g = mgi.from_symbol(b, "0610005A07Rik")
ok((g["mgi"], g["symbol"], g["via_withdrawn"]) == ("MGI:1915562", "Gstm7", True),
   "withdrawn symbol 0610005A07Rik maps to Gstm7 through MGI's own withdrawn record")
e = raises(mgi.Ambiguous, lambda: mgi.from_symbol(b, "H2afb1"), "a withdrawn symbol MGI splits across two markers")
ok(e.current == ("MGI:1915481", "MGI:3642445"), "the ambiguity names both markers")
raises(mgi.Withdrawn, lambda: mgi.from_symbol(b, "100038965"), "a symbol withdrawn with no replacement")
raises(mgi.Unresolved, lambda: mgi.from_symbol(b, "rb1"), "symbols are case-sensitive")
raises(mgi.Unresolved, lambda: mgi.marker(b, "MGI:1857242"), "an allele id is not a marker id")
raises(ValueError, lambda: mgi.marker(b, "Rb1"), "a symbol is not an MGI id")
al = {a["mgi"]: a for a in mgi.alleles(b, "MGI:97874")}
ok(al["MGI:1857242"]["symbol"] == "Rb1<tm1Tyj>" and al["MGI:1857242"]["marker"] == "MGI:97874",
   "Rb1<tm1Tyj> is MGI:1857242, an allele of Rb1")
ok(all(a["marker"] == "MGI:97874" for a in al.values()) and len(al) < 1000,
   f"all {len(al)} alleles returned for Rb1 belong to Rb1")
rows = mgi.phenotypes(b, "MGI:97874")
ok(len(rows) >= 150 and len({r["genotype"] for r in rows}) >= 25,
   f"Rb1 has {len(rows)} phenotype rows on {len({r['genotype'] for r in rows})} genotypes (floors 150 and 25)")
hit = [r for r in rows if r["genotype"] == "MGI:2166359" and r["mp"] == "MP:0000600"]
ok(len(hit) == 1 and hit[0]["allelic_composition"] == "Rb1<tm1Tyj>/Rb1<tm1Tyj>"
   and hit[0]["background"] == "involves: 129S2/SvPas" and hit[0]["pmids"] == ["12529408"]
   and hit[0]["mp_name"] == "liver hypoplasia" and hit[0]["alleles_of_marker"] == ["MGI:1857242"],
   "genotype MGI:2166359, Rb1<tm1Tyj> homozygous on 129S2/SvPas, has liver hypoplasia (PMID 12529408)")
ok(all("MGI:97874" in r["markers"] for r in rows), "every phenotype row returned names Rb1 among its markers")
for gene, own in (("MGI:107202", "MGI:1857132"), ("MGI:109292", "MGI:5614069")):
    joint = [r for r in mgi.phenotypes(b, gene) if r["genotype"] == "MGI:5614077"]
    ok(joint and all(r["markers"] == ["MGI:107202", "MGI:109292"] and r["alleles_of_marker"] == [own] for r in joint),
       f"joint Atm;Rad50 genotype MGI:5614077 keeps both markers and credits {gene} only its own allele {own}")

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
raises(mgi.MGIError, lambda: mgi.parse("markers", mk("markers", H + "\n" + wrow.replace("MGI:97874", ""))),
       "a withdrawn row naming a replacement symbol but no replacement id", "malformed")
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
LM = "Mon, 14 Dec 2026 13:01:14 GMT"
def serve(body, status=200, length=True, modified=LM):
    h = {"ETag": '"x"'}
    if length:
        h["Content-Length"] = str(len(body)) if length is True else length
    if modified:
        h["Last-Modified"] = modified
    def fake(req, timeout=None):
        calls.append(req.full_url)
        return Resp(body, h, status)
    urllib.request.urlopen = fake
class Seq:
    def __init__(self, bodies): self.bodies = list(bodies)
    def __call__(self, req, timeout=None):
        calls.append(req.full_url); body, n = self.bodies.pop(0)
        return Resp(body, {"Content-Length": str(n), "Last-Modified": LM})
dest = tempfile.mkdtemp(dir=".")
set_floor(1)
good = (arow * 3).encode()
calls.clear(); urllib.request.urlopen = Seq([(good[:10], len(good)), (good, len(good))])
d2 = tempfile.mkdtemp(dir=".")
ok(open(mgi.fetch("alleles", d2), "rb").read() == good and len(calls) == 2, "a cut-off transfer is retried whole and then kept")
calls.clear(); urllib.request.urlopen = Seq([(good[:10], len(good))] * 3)
raises(mgi.MGIError, lambda: mgi.fetch("alleles", tempfile.mkdtemp(dir=".")), "a transfer cut off three times is refused", "bytes received")
ok(len(calls) == 3, "it gives up after three attempts")
calls.clear(); urllib.request.urlopen = Seq([(good + good, len(good))] * 3)
raises(mgi.MGIError, lambda: mgi.fetch("alleles", tempfile.mkdtemp(dir=".")), "a body longer than its Content-Length is refused",
       "bytes received")
gz = mk("markers", H + "\n" + mrow)
calls.clear(); urllib.request.urlopen = Seq([(gz[:-8], len(gz) - 8), (gz, len(gz))])
ok(os.path.exists(mgi.fetch("markers", tempfile.mkdtemp(dir="."))) and len(calls) == 2,
   "a gzip cut short with a matching Content-Length is retried")
for args, what, text in [((good, 206), "a 206 reply", "HTTP 206"),
                         ((good, 200, False), "a reply without Content-Length", "Content-Length"),
                         ((good, 200, True, None), "a reply without Last-Modified", "Last-Modified"),
                         ((good, 200, True, "garbage"), "a Last-Modified that is not an HTTP date", "HTTP date"),
                         ((good, 200, str(len(good) + 5)), "a body shorter than its Content-Length", "bytes received"),
                         ((good.replace(b"MGI:1857242", b"XX", 1), 200), "a body that does not parse", "malformed")]:
    serve(*args)
    raises(mgi.MGIError, lambda: mgi.fetch("alleles", dest), what, text)
ok(os.listdir(dest) == [], "a refused download leaves nothing behind")
serve(good)
p = mgi.fetch("alleles", dest)
side = os.path.join(dest, "MGI_PhenotypicAllele.rpt.json")
meta = json.load(open(side))
ok(meta["rows"] == 3 and meta["bytes"] == len(good) and meta["last_modified"] == LM and os.path.basename(p) == meta["file"],
   "a kept download has a sidecar with its file, size, rows, sha256 and Last-Modified")
calls.clear(); mgi.fetch("alleles", dest)
ok(calls == [], "a verified cached copy is reused without a download")
open(p, "r+b").write(b"X")
p = mgi.fetch("alleles", dest)
ok(open(p, "rb").read() == good and len(calls) == 1, "a cached copy that no longer matches its sidecar is fetched again")
newer = (arow * 4).encode()
serve(newer)
real_replace = os.replace
def fail_on_sidecar(src, dst):
    if dst.endswith(".json"):
        raise OSError("interrupted")
    return real_replace(src, dst)
os.replace = fail_on_sidecar
raises(OSError, lambda: mgi.fetch("alleles", dest, refresh=True), "a refresh interrupted before the sidecar swap")
os.replace = real_replace
calls.clear()
ok(open(mgi.fetch("alleles", dest), "rb").read() == good and calls == [], "the previous good copy is still served")
p2 = mgi.fetch("alleles", dest, refresh=True)
ok(open(p2, "rb").read() == newer and not os.path.exists(p), "a completed refresh switches to the new copy and removes the old")
urllib.request.urlopen = real_urlopen

def loaded(times=None, mrows=None, prows=None, arows=None, mprows=None):
    times = times or {}
    data = {"markers": mrows or [mrow.rstrip("\n").split("\t")], "alleles": arows or [arow.rstrip("\n").split("\t")],
            "phenotypes": prows or [prow.rstrip("\n").split("\t")],
            "mp": mprows or [["MP:0000600", "liver hypoplasia", "d"]]}
    return {n: (data[n], {"last_modified": times.get(n, LM), "sha256": n}) for n in mgi.REPORTS}
sb = mgi._build(loaded())
ok(sb.date == "2026-12-14" and sb.sha256 == tuple(mgi.REPORTS), "four reports from one build make a Build")
raises(mgi.MGIError, lambda: mgi._build(loaded({"mp": "Mon, 21 Dec 2026 13:01:34 GMT"})), "reports from two weekly builds", "different builds")
raises(mgi.MGIError, lambda: mgi._build(loaded({"mp": "Mon, 14 Dec 2026 19:30:00 GMT"})), "two builds on the same day", "different builds")
raises(mgi.MGIError, lambda: mgi._build(loaded(mrows=[mrow.rstrip("\n").split("\t")] * 2)), "a marker listed twice", "twice")
raises(mgi.MGIError, lambda: mgi._build(loaded(arows=[arow.rstrip("\n").split("\t")] * 2)), "an allele listed twice", "twice")
raises(mgi.MGIError, lambda: mgi._build(loaded(mprows=[["MP:0000600", "liver hypoplasia", "d"], ["MP:0000600", "small liver", "d"]])),
       "one MP id with two labels", "twice")
raises(mgi.MGIError, lambda: mgi._build(loaded(prows=[prow.replace("MP:0000600", "MP:0099999").rstrip("\n").split("\t")])),
       "a phenotype naming an MP term not in the vocabulary", "unknown MP")
raises(mgi.MGIError, lambda: mgi._build(loaded(prows=[prow.replace("\tMGI:97874\t", "\tMGI:1\t").rstrip("\n").split("\t")])),
       "a phenotype naming a marker that is not current", "not current")
raises(mgi.MGIError, lambda: mgi._build(loaded(arows=[arow.replace("\tMGI:97874\t", "\tMGI:2\t").rstrip("\n").split("\t")])),
       "a phenotype whose allele the allele report assigns to another marker", "disagree")
raises(mgi.Unresolved, lambda: mgi.alleles(sb, "MGI:999"), "alleles of a marker missing from the Build")
raises(mgi.Unresolved, lambda: mgi.phenotypes(sb, "MGI:999"), "phenotypes of a marker missing from the Build")
two = [mrow.rstrip("\n").split("\t"), wrow.replace("Old1", "Rb1").replace("MGI:97874", "MGI:4830884").rstrip("\n").split("\t")]
e = raises(mgi.Ambiguous, lambda: mgi.from_symbol(mgi._build(loaded(mrows=two)), "Rb1"),
           "a symbol both current and named as a withdrawn symbol's replacement")
ok(e.current == ("MGI:4830884", "MGI:97874"), "the ambiguity lists the in-report marker and the withdrawn record's replacement")
gone = [mrow.rstrip("\n").split("\t"), wrow.replace("Old1", "Rb1").replace("\tMGI:97874\tRb1", "\t\t").rstrip("\n").split("\t")]
r = mgi.from_symbol(mgi._build(loaded(mrows=gone)), "Rb1")
ok(r["mgi"] == "MGI:97874" and r["withdrawn_also"] is True,
   "a current symbol also withdrawn with no replacement is returned with withdrawn_also")

fa = tempfile.mkdtemp(dir=".")
seen, held = [], []
real_fetch, real_cached, real_parse = mgi.fetch, mgi._cached, mgi.parse
def fake_fetch(name, d=mgi.DEST, refresh=False):
    seen.append(refresh)
    with open(os.path.join(fa, ".lock"), "w") as other:
        try:
            fcntl.flock(other, fcntl.LOCK_EX | fcntl.LOCK_NB); held.append(False)
        except BlockingIOError:
            held.append(True)
def fake_cached(name, d):
    mixed = name == "mp" and not seen[-1]
    rows = loaded()[name][0]
    return rows, {"last_modified": "Mon, 21 Dec 2026 13:01:34 GMT" if mixed else LM, "sha256": name}
mgi.fetch, mgi._cached, mgi.parse = fake_fetch, fake_cached, lambda n, raw: raw
ok(mgi.fetch_all(fa).date == "2026-12-14" and seen == [False] * 4 + [True] * 4,
   "fetch_all sees a mixed build and fetches all four again")
ok(held and all(held), "the cache directory stays locked while fetch_all fetches and reads")
seen.clear()
mgi._cached = lambda name, d: (loaded()[name][0], {"last_modified": "Mon, 21 Dec 2026 13:01:34 GMT" if name == "mp" else LM, "sha256": name})
raises(mgi.MGIError, lambda: mgi.fetch_all(fa), "a mix that persists after fetching again is refused", "different builds")
mgi._cached = lambda name, d: None
raises(mgi.MGIError, lambda: mgi.fetch_all(fa), "a file that no longer matches its sidecar is refused on read", "sidecar")
mgi.fetch, mgi._cached, mgi.parse = real_fetch, real_cached, real_parse
set_floor(None)
print("all checks passed")
PYEOF
python3 -I tryit.py
```

Expect 68 `ok` lines ending in `all checks passed`. On 2026-12-15 the run took 30 to 90 seconds, most of
it downloading. Each of 38 single-check mutations of the helper makes it fail. Nine of them fail by raising mid-run
rather than at an assertion, which still fails the run.

## Sources

- MGI licensing: https://www.informatics.jax.org/mgihome/other/copyright.shtml
- MGI report descriptions and files: https://www.informatics.jax.org/downloads/reports/index.html
- Baldarelli RM et al. (2024) Mouse Genome Informatics: an integrated knowledgebase system for the
  laboratory mouse. *Genetics* 227(1):iyae031. PMID 38531069.
