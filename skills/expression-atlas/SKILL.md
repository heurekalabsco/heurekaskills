---
name: expression-atlas
description: Get EMBL-EBI Expression Atlas's curated bulk expression results (CC BY 4.0) — differential contrasts with log2 fold change and BH-adjusted p exactly as published, and baseline TPM or FPKM per tissue or cell type with the replicate spread — by experiment accession, with each contrast's reference and test groups and the pipeline versions that produced it
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, transcriptomics, rna-seq, differential-expression, microarray]
covers: [expression atlas, gxa, embl-ebi, arrayexpress, baseline expression, differential expression, contrast, log2 fold change, adjusted p-value, deseq2, limma, tpm, fpkm, tissue expression, cell type expression, illumina body map, e-mtab, e-geod, e-prot, bulk rna-seq, microarray, affymetrix, irap, gene expression, condition comparison, knockdown, sirna, plants, animals, fungi]
papers: [PMID:41370097, PMID:37992296]
access: [open]
datasets: [https://www.ebi.ac.uk/gxa/json/experiments, https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments/E-MTAB-5577/E-MTAB-5577-configuration.xml, https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments/E-MTAB-5577/E-MTAB-5577-analytics.tsv, https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments/E-MTAB-5577/E-MTAB-5577-analysis-methods.tsv, https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments/E-GEOD-1009/E-GEOD-1009-configuration.xml, https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments/E-GEOD-1009/E-GEOD-1009_A-AFFY-1-analytics.tsv, https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments/E-MTAB-513/E-MTAB-513-configuration.xml, https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments/E-MTAB-513/E-MTAB-513-tpms.tsv, https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments/E-GEOD-74322/E-GEOD-74322-configuration.xml, https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments/E-GEOD-74322/E-GEOD-74322-tpms.tsv]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: Expression Atlas catalogue of 4,562 bulk experiments (fetched 2026-12-15) / E-MTAB-5577 analytics.tsv Last-Modified 2021-12-14, DESeq2 1.10.1, Ensembl 95 / E-GEOD-1009 A-AFFY-1 analytics.tsv Last-Modified 2021-12-14 / E-MTAB-513 tpms.tsv 12,909,800 bytes / E-GEOD-74322 tpms.tsv 2,964,969 bytes / Python 3.14.6 standard library / macOS
  executed: 6
  unverified: 0
---

# Expression Atlas — curated differential and baseline expression from EMBL-EBI

[Expression Atlas](https://www.ebi.ac.uk/gxa) is EMBL-EBI's added-value layer over public
transcriptomics. Curators pick experiments from ArrayExpress and GEO, annotate the samples
against ontologies, group them into **assay groups** and define **contrasts** (test group
against reference group). The Atlas then reprocesses every experiment with one pipeline and
publishes the results. The bulk Atlas holds two kinds of experiment:

- **Differential:** for each contrast, a log2 fold change and an adjusted p-value per gene.
  RNA-seq is quantified with iRAP and tested with DESeq2; one-colour microarrays are tested
  with limma, which also gives a t-statistic.
- **Baseline:** expression per gene in each assay group (a tissue, cell type or developmental
  stage), in **TPM** and **FPKM**, summarised over the biological replicates.

On 2026-12-15 the catalogue listed 4,562 bulk experiments: 2,921 one-colour microarray
differential, 1,256 RNA-seq differential, 256 RNA-seq baseline, 118 proteomics baseline and a
handful of others, across plants, animals and fungi.

What it adds next to the registry's neighbours: `geo` and `biostudies` (which serves
ArrayExpress) give you the submitter's raw files and metadata; `recount3` gives uniformly
re-quantified human and mouse counts with no curated comparisons; `gtex` gives one consortium's
human tissues. Expression Atlas gives the **comparison already defined and computed**: which
samples are the reference, which the test, and the statistics from a named pipeline version.

**Scope of this skill.** Bulk RNA-seq (baseline and differential) and one-colour microarray
differential experiments. Not covered: the proteomics experiments (`E-PROT-…`), the five
microRNA and one two-colour microarray experiments, and the separate **Single Cell Expression
Atlas** (`https://www.ebi.ac.uk/gxa/sc`), which has its own catalogue and file layout. For
single-cell data use the `cellxgene-census` skill. The helper raises `Unsupported` for the types
it does not read rather than guessing at their columns.

## Terms of use

The Atlas licence page (checked 2026-12-15) applies the **Creative Commons Attribution 4.0
International** licence to all copyrightable material on the site, commercial use included,
under the licence's attribution terms. When you share Atlas material or work derived from it:
credit the Atlas, which asks you to cite *Expression Atlas in 2026: enabling FAIR and open
expression data through community collaboration and integration* (Nucleic Acids Research, 2026;
PMID 41370097); give the licence or a link to it
(https://creativecommons.org/licenses/by/4.0/); and say whether you changed the material, for
example re-filtered or re-thresholded a results table. The citation alone does not meet the
licence. The Atlas source code is Apache-2.0. No account or key. Fetch what you need and cache it;
there is no bulk endpoint, so a survey of many experiments means one request per file.

## The data model

| Term | Meaning |
|---|---|
| Experiment accession | `E-MTAB-513`, `E-GEOD-1009`, `E-ENAD-…`: the ArrayExpress-style id. `E-GEOD-` experiments were imported from GEO; the GSE number follows the prefix. |
| Assay group | `g1`, `g2`, …: the samples curators placed in one condition, with a label (`"leukocyte"`, `"PATL1 siRNA"`). Ids are local to the experiment. |
| Contrast | `g1_g2`: one comparison, with a **reference** group and a **test** group, and a name (`'PATL1 siRNA' vs 'HBB siRNA (control)'`). The id is the reference group, then the test group. **A positive log2 fold change means higher in the test group.** |
| Array design | Microarray experiments only: `A-AFFY-1` etc. An experiment run on several array designs has one analytics file per design. |

Per-experiment files live at
`https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments/<ACC>/` (HTTPS, despite the
host name). The ones this skill reads:

| File | Contents |
|---|---|
| `<ACC>-configuration.xml` | Assay groups with labels and assay (run or sample) ids; contrasts with reference and test groups. The design every other file is keyed on. |
| `<ACC>-analytics.tsv` (RNA-seq) / `<ACC>_<ARRAY>-analytics.tsv` (microarray) | Differential results. Columns `Gene ID`, `Gene Name`, (`Design Element` on microarrays), then per contrast `<cid>.p-value`, (`<cid>.t-statistic`), `<cid>.log2foldchange`. |
| `<ACC>-tpms.tsv`, `<ACC>-fpkms.tsv` | Baseline levels. Columns `GeneID`, `Gene Name`, then one per assay group (`g1`, `g10`, … in file order, not numeric order). |
| `<ACC>-analysis-methods.tsv` | The pipeline steps and versions: iRAP, the aligner, the Ensembl release, DESeq2 or limma. |
| `<ACC>.condensed-sdrf.tsv`, `<ACC>-raw-counts.tsv` | Sample annotations and raw counts. This skill does not read them; fetch them directly if you need to redo an analysis. |

**What the statistics are.** Read from the Atlas's own pipeline code (`atlas-analysis`,
`differential/`), not inferred from the column names:

- **`<cid>.p-value` is the adjusted p-value**, Benjamini–Hochberg after independent filtering:
  DESeq2's `padj` for RNA-seq, and the limma pipeline's adjusted p-values for microarrays. It is
  not the raw p-value. The helper returns it as `padj` so the name says what it is.
- **`NA` means no adjusted p-value**: independent filtering removed the gene (typically low
  counts), or the test could not run. It does not mean "not significant", and it does not mean
  "not expressed". In E-MTAB-5577, 43,330 of 58,735 rows are `NA`.
- **`<cid>.log2foldchange` is rounded to one decimal place** in the published file. A sibling
  `analytics.tsv.unrounded` exists for some experiments, but for E-GEOD-38400 it was dated
  2016 with different p-values from the 2021 `analytics.tsv`, so it is a stale earlier
  analysis, not an unrounded copy of the current one. This skill does not read it.
- **Baseline cells** come in two formats, which the Atlas web code both accepts. Five
  comma-separated numbers are the minimum, lower quartile, median, upper quartile and maximum
  across the group's biological replicates, and the Atlas displays the median. A single number
  carries no spread. `baseline()` returns the first as `{'value': median, 'min': …,
  'lower_quartile': …, 'median': …, 'upper_quartile': …, 'max': …}` and the second as
  `{'value': …}` alone, so a missing spread is never presented as a measured one. Every cell in
  the two files read here (E-MTAB-513, E-GEOD-74322) had five numbers; in E-MTAB-513, with one
  sample per tissue, all five are equal. The values were
  averaged over technical replicates and quantile-normalised within each set of biological
  replicates before summarising (`analysis-methods.tsv` states this per experiment).

Keep the units: a baseline number is TPM or FPKM, from a named experiment, after the Atlas's
normalisation. It is not comparable to a TPM from another pipeline, or across experiments.

## Fetching

Three traps decide how the helper is written:

1. **The servers refuse default user agents.** `www.ebi.ac.uk/gxa` answers Python's
   `Python-urllib/3.x` and curl's default agent with **HTTP 403**. The helper sends a
   descriptive `User-Agent`.
2. **The file host drops connections.** `ftp.ebi.ac.uk` intermittently refuses connections or
   ends a transfer early: one 12.9 MB TPM file arrived as 1.4 MB and then 2.8 MB before a full
   copy, each time with HTTP 200. A truncated TSV parses cleanly up to its last line, so the
   helper compares every body against `Content-Length` and, when it is short or the read is
   interrupted, throws it away and downloads the whole file again (up to six times). A large
   file can fail all six: during testing the 12.9 MB E-MTAB-513 TPM file did once, and the
   error names the byte count it stopped at. Run it again later. It never
   joins pieces of two replies. If the server sends an `ETag`, every attempt must carry the
   same one, so a file replaced between attempts is refused rather than mixed. The catalogue has
   no `Content-Length`; an interrupted read of it raises, and only a complete, parsed catalogue
   is kept.
3. **Nothing is published with a checksum.** There are no md5 or sha256 files. Completeness is
   checked by length, and correctness by parsing the whole file against the experiment's own
   configuration: every contrast column the design defines must be present, nothing else, every
   row the header's width, no gene twice. The configuration is checked against the catalogue:
   the number of contrasts must match exactly, and it must name at least as many assays as the
   catalogue counts (in a sample of 48 experiments the counts matched in 46; E-CURD-76 and
   E-MTAB-7520 list more assay ids than the catalogue's count, so "more" is allowed). `save()`
   records the size, sha256, `Last-Modified` and `ETag` of what you downloaded, which is the only
   fingerprint of the version you used.

**The configuration and the results are not versioned together.** E-MTAB-5577's configuration
is `Last-Modified` 2017-03-13, its analytics file 2021-12-14, and its catalogue `lastUpdate`
23-01-2025, so no date or ETag ties the two files to one analysis run. What the helper checks
instead: the analytics columns must name exactly the configuration's contrast ids, and every
contrast id must be `<reference>_<test>` (true of all 336 contrasts in 60 sampled differential
experiments), so a column's id fixes its reference and test groups. A blank gene id or design
element raises, in the readers and in `save()`.

Whether an accession exists: a well-formed accession absent from a complete catalogue is checked
against the experiment's own endpoint, `/gxa/json/experiments/<ACC>`, which answers a missing
experiment with HTTP 400 and `{"error":"Experiment with accession <ACC> could not be found"}`.
Only that exact reply raises `NotFound`. Any other answer, including the endpoint knowing an
experiment the catalogue lacks, raises `RequestFailed`, as does any failed or malformed reply
elsewhere, never an empty result.

Write the helper once; the blocks below import it.

```bash
mkdir -p expression-atlas && cd expression-atlas
cat > gxa.py <<'PYEOF'
"""Expression Atlas (EMBL-EBI): the experiment catalogue, experiment designs, and the curated
differential and baseline results each bulk experiment publishes.

Standard library only. Every reply is checked for its documented shape; a failed or malformed
reply raises RequestFailed and never reads as "nothing there".
"""
import csv, hashlib, http.client, io, json, math, os, re, tempfile, time
import urllib.error, urllib.request
import xml.etree.ElementTree as ET

ATLAS = "https://www.ebi.ac.uk/gxa"
FTP = "https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments"
# The servers answer Python's default User-Agent with 403, so every request names itself.
UA = "heurekaskills-expression-atlas/1.0 (+https://heurekaskills.com/expression-atlas/)"
ACCESSION = re.compile(r"E-[A-Z]{4}-[0-9]+\Z")
MIN_CATALOGUE = 1000          # a catalogue shorter than this is a truncated reply, not the Atlas
MAX_BYTES = 500_000_000       # refuse any single file larger than this
DIFFERENTIAL = {"RNASEQ_MRNA_DIFFERENTIAL": "rnaseq", "MICROARRAY_1COLOUR_MRNA_DIFFERENTIAL": "microarray"}
BASELINE = {"RNASEQ_MRNA_BASELINE"}
UNITS = ("tpms", "fpkms")
FIELDS = {"experimentAccession": str, "experimentDescription": str, "species": str,
          "rawExperimentType": str, "experimentType": str, "numberOfAssays": int,
          "lastUpdate": str, "experimentalFactors": list}


class AtlasError(Exception):
    """Base class for everything this helper raises on purpose."""


class RequestFailed(AtlasError):
    """The request failed, or the reply was not the documented shape. Never means 'none'."""


class NotFound(AtlasError):
    """The accession is well formed but is not in the Atlas catalogue."""


class Unsupported(AtlasError):
    """The experiment exists but is a type this helper does not read (say which)."""


def _check_accession(acc):
    if not isinstance(acc, str) or not ACCESSION.match(acc):
        raise ValueError(f"not an Expression Atlas accession: {acc!r} (expected e.g. E-MTAB-513)")
    return acc


def _request(url, method="GET", headers=None):
    if not url.startswith("https://"):
        raise RequestFailed(f"refusing non-https URL {url}")
    h = {"User-Agent": UA}
    h.update(headers or {})
    return urllib.request.urlopen(urllib.request.Request(url, method=method, headers=h), timeout=120)


def fetch(url, kind, tries=6):
    """Return (bytes, headers) for one complete 200 reply of the expected kind.

    kind is "json", "tsv" or "xml". The file host drops connections mid-transfer. A short or
    interrupted body is thrown away and the whole file is fetched again, up to `tries` times;
    pieces of different replies are never joined. If the server sends an ETag, every attempt
    must carry the same one, so a file replaced between attempts is refused, not mixed.
    """
    last, etag = None, None
    for attempt in range(tries):
        try:
            with _request(url) as r:
                if r.status != 200:
                    raise RequestFailed(f"{url}: HTTP {r.status}")
                headers = r.headers
                tag = headers.get("ETag")
                if tag:
                    if etag is not None and tag != etag:
                        raise RequestFailed(f"{url}: the file changed between attempts (ETag {etag}, then {tag})")
                    etag = tag
                cl = headers.get("Content-Length")
                total = int(cl) if cl and cl.isdigit() else None
                if total is None and kind != "json":
                    raise RequestFailed(f"{url}: no Content-Length, so completeness cannot be checked")
                if total is not None and total > MAX_BYTES:
                    raise RequestFailed(f"{url}: {total} bytes is over the {MAX_BYTES} limit")
                body = r.read() if total is None else r.read(total)
            if total is None or len(body) == total:
                break
            last = RequestFailed(f"{url}: connection dropped at {len(body)} of {total} bytes")
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504):
                raise RequestFailed(f"{url}: HTTP {e.code}") from None
            last = RequestFailed(f"{url}: HTTP {e.code}")
        except RequestFailed:
            raise
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            # http.client.IncompleteRead (a dropped connection or a missing final chunk) lands here.
            last = RequestFailed(f"{url}: {type(e).__name__}: {e}")
        time.sleep(min(2 ** attempt, 30))
    else:
        raise last or RequestFailed(f"{url}: failed after {tries} tries")
    ctype = (headers.get("Content-Type") or "").lower()
    head = body.lstrip()[:64].lower()
    if "text/html" in ctype or head.startswith((b"<!doctype html", b"<html")):
        raise RequestFailed(f"{url}: got an HTML page where {kind} was expected")
    if kind == "json" and "application/json" not in ctype:
        raise RequestFailed(f"{url}: Content-Type {ctype!r} is not JSON")
    return body, headers


_CATALOGUE = None


def catalogue(refresh=False):
    """Every bulk experiment in the Atlas, as {accession: record}. Validated, cached per process."""
    global _CATALOGUE
    if _CATALOGUE is not None and not refresh:
        return _CATALOGUE
    body, _ = fetch(f"{ATLAS}/json/experiments", "json")
    try:
        data = json.loads(body)
    except ValueError as e:
        raise RequestFailed(f"catalogue: not JSON ({e})") from None
    if not isinstance(data, dict) or not isinstance(data.get("experiments"), list):
        raise RequestFailed("catalogue: expected an object with an 'experiments' list")
    out = {}
    for rec in data["experiments"]:
        if not isinstance(rec, dict):
            raise RequestFailed(f"catalogue: entry is not an object: {rec!r}")
        for k, t in FIELDS.items():
            if not isinstance(rec.get(k), t) or isinstance(rec.get(k), bool):
                raise RequestFailed(f"catalogue: entry {rec.get('experimentAccession')!r} has bad {k!r}")
        if "numberOfContrasts" in rec and (not isinstance(rec["numberOfContrasts"], int) or isinstance(rec["numberOfContrasts"], bool)):
            raise RequestFailed(f"catalogue: entry {rec['experimentAccession']!r} has bad 'numberOfContrasts'")
        acc = rec["experimentAccession"]
        if not ACCESSION.match(acc):
            raise RequestFailed(f"catalogue: malformed accession {acc!r}")
        if acc in out:
            raise RequestFailed(f"catalogue: {acc} listed twice")
        out[acc] = rec
    if len(out) < MIN_CATALOGUE:
        raise RequestFailed(f"catalogue: only {len(out)} experiments — a truncated reply, not the Atlas")
    _CATALOGUE = out
    return out


def experiment(acc):
    """The catalogue record for one accession. NotFound only when a complete catalogue lacks it."""
    _check_accession(acc)
    cat = catalogue()
    if acc not in cat:
        _confirm_absent(acc)
        raise NotFound(f"{acc} is not in the Expression Atlas catalogue ({len(cat)} experiments), "
                       f"and the experiment endpoint says it could not be found")
    return cat[acc]


def _confirm_absent(acc):
    """Return only if the experiment's own endpoint gives its documented not-found reply."""
    url = f"{ATLAS}/json/experiments/{acc}"
    want = {"error": f"Experiment with accession {acc} could not be found"}
    try:
        with _request(url) as r:
            raise RequestFailed(f"{acc} is missing from the catalogue but {url} answered HTTP {r.status}")
    except urllib.error.HTTPError as e:
        try:
            body = json.loads(e.read())
        except (ValueError, OSError, http.client.HTTPException):
            body = None
        if e.code == 400 and body == want:
            return
        raise RequestFailed(f"{acc} is missing from the catalogue and {url} answered HTTP {e.code} {body!r}") from None
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise RequestFailed(f"{acc} is missing from the catalogue and {url} failed: {e}") from None


def configuration(acc):
    """Parse {acc}-configuration.xml: one block per analytics (one per array design on microarrays).

    Each block: {'array_design': str|None, 'groups': {gid: {'label', 'assays'}},
                 'contrasts': {cid: {'name', 'reference', 'test'}}}.
    """
    return _parse_configuration(acc, fetch(f"{FTP}/{acc}/{acc}-configuration.xml", "xml")[0])


def _parse_configuration(acc, body):
    rec = experiment(acc)
    try:
        root = ET.fromstring(body)
    except ET.ParseError as e:
        raise RequestFailed(f"{acc} configuration: not XML ({e})") from None
    if root.tag != "configuration":
        raise RequestFailed(f"{acc} configuration: root is <{root.tag}>")
    ctype = root.get("experimentType", "")
    if ctype.upper() != rec["rawExperimentType"]:
        raise RequestFailed(f"{acc} configuration says {ctype!r}, catalogue says {rec['rawExperimentType']!r}")
    blocks = []
    for an in root.findall("analytics"):
        ad = an.findtext("array_design")
        ad = ad.strip() if ad else None
        groups, contrasts = {}, {}
        for g in an.findall("assay_groups/assay_group"):
            gid, label = g.get("id"), g.get("label")
            assays = [(a.text or "").strip() for a in g.findall("assay")]
            if not gid or not label or not assays or not all(assays):
                raise RequestFailed(f"{acc}: assay group {gid!r} is missing an id, label or assays")
            if gid in groups:
                raise RequestFailed(f"{acc}: assay group {gid} defined twice")
            groups[gid] = {"label": label, "assays": assays}
        for c in an.findall("contrasts/contrast"):
            cid = c.get("id")
            ref, test = c.findtext("reference_assay_group"), c.findtext("test_assay_group")
            name = c.findtext("name")
            if not cid or not name or ref not in groups or test not in groups:
                raise RequestFailed(f"{acc}: contrast {cid!r} names groups that are not defined")
            if cid != f"{ref}_{test}":
                raise RequestFailed(f"{acc}: contrast id {cid!r} is not <reference>_<test> ({ref}_{test})")
            if cid in contrasts:
                raise RequestFailed(f"{acc}: contrast {cid} defined twice")
            contrasts[cid] = {"name": name.strip(), "reference": ref, "test": test}
        if not groups:
            raise RequestFailed(f"{acc}: an analytics block has no assay groups")
        blocks.append({"array_design": ad, "groups": groups, "contrasts": contrasts})
    if not blocks:
        raise RequestFailed(f"{acc} configuration: no <analytics> block")
    if rec["rawExperimentType"].startswith("MICROARRAY"):
        ads = [b["array_design"] for b in blocks]
        if None in ads or sorted(ads) != _array_designs(rec):
            raise RequestFailed(f"{acc}: array designs {ads} do not match the catalogue's {rec.get('arrayDesigns')}")
    # The catalogue gives counts, not ids. Contrasts must match exactly. Assays may exceed the
    # catalogue's count (2 of 48 sampled experiments list more, e.g. one id per run), never fall short.
    n_contrasts = sum(len(b["contrasts"]) for b in blocks)
    if "numberOfContrasts" in rec and n_contrasts != rec["numberOfContrasts"]:
        raise RequestFailed(f"{acc}: configuration has {n_contrasts} contrasts, catalogue says {rec['numberOfContrasts']}")
    n_assays = len({a for b in blocks for g in b["groups"].values() for a in g["assays"]})
    if n_assays < rec["numberOfAssays"]:
        raise RequestFailed(f"{acc}: configuration names {n_assays} assays, catalogue says {rec['numberOfAssays']}")
    return blocks


def _array_designs(rec):
    ads = rec.get("arrayDesigns")
    if not isinstance(ads, list) or not ads or not all(isinstance(a, str) and a for a in ads):
        raise RequestFailed(f"{rec['experimentAccession']}: catalogue arrayDesigns {ads!r} is not a list of names")
    return sorted(ads)


def _tsv(body, where):
    try:
        text = body.decode("utf-8")
    except UnicodeDecodeError as e:
        raise RequestFailed(f"{where}: not UTF-8 ({e})") from None
    try:
        rows = list(csv.reader(io.StringIO(text), delimiter="\t", quoting=csv.QUOTE_NONE, strict=True))
    except csv.Error as e:
        raise RequestFailed(f"{where}: {e}") from None
    if len(rows) < 2:
        raise RequestFailed(f"{where}: a header and no rows")
    return rows[0], rows[1:]


def _num(s, where):
    if s == "NA":
        return None
    try:
        v = float(s)
    except ValueError:
        raise RequestFailed(f"{where}: {s!r} is not a number or NA") from None
    if not math.isfinite(v):
        raise RequestFailed(f"{where}: {s!r} is not finite")
    return v


def differential(acc):
    """The curated differential results: one table per analytics block (array design).

    Returns [{'array_design', 'contrasts' (from the configuration), 'rows'}]. Each row:
    {'gene_id', 'gene_name', 'design_element' (microarray only),
     cid: {'padj', 'log2fc'[, 't']} for every contrast}. 'padj' is the Benjamini–Hochberg
    adjusted p-value the file labels 'p-value'; None where the file says NA.
    """
    rec = experiment(acc)
    tech = DIFFERENTIAL.get(rec["rawExperimentType"])
    if tech is None:
        raise Unsupported(f"{acc} is {rec['rawExperimentType']}; this helper reads "
                          f"{', '.join(sorted(DIFFERENTIAL))} for differential results")
    out = []
    for block in configuration(acc):
        name = _analytics_name(acc, tech, block["array_design"])
        out.append(_parse_analytics(name, fetch(f"{FTP}/{acc}/{name}", "tsv")[0], block, tech))
    return out


def _analytics_name(acc, tech, ad):
    return f"{acc}_{ad}-analytics.tsv" if tech == "microarray" else f"{acc}-analytics.tsv"


def _parse_analytics(name, body, block, tech):
    ad = block["array_design"]
    header, rows = _tsv(body, name)
    fixed = ["Gene ID", "Gene Name"] + (["Design Element"] if tech == "microarray" else [])
    if header[:len(fixed)] != fixed:
        raise RequestFailed(f"{name}: header starts {header[:len(fixed)]}, expected {fixed}")
    stats = ("p-value", "t-statistic", "log2foldchange") if tech == "microarray" else ("p-value", "log2foldchange")
    expected = {f"{c}.{s}" for c in block["contrasts"] for s in stats}
    cols = header[len(fixed):]
    if len(cols) != len(set(cols)) or set(cols) != expected:
        raise RequestFailed(f"{name}: contrast columns {sorted(cols)} do not match the configuration's "
                            f"{sorted(expected)}")
    idx = {c: i + len(fixed) for i, c in enumerate(cols)}
    seen, table = set(), []
    for n, r in enumerate(rows, 2):
        where = f"{name} line {n}"
        if len(r) != len(header):
            raise RequestFailed(f"{where}: {len(r)} fields, header has {len(header)}")
        gid = r[0]
        if not gid or gid != gid.strip():
            raise RequestFailed(f"{where}: empty or padded gene id {gid!r}")
        if gid in seen:
            raise RequestFailed(f"{where}: gene {gid} listed twice")
        seen.add(gid)
        row = {"gene_id": gid, "gene_name": r[1] or None}
        if tech == "microarray":
            if not r[2] or r[2] != r[2].strip():
                raise RequestFailed(f"{where}: empty or padded design element {r[2]!r}")
            row["design_element"] = r[2]
        for c in block["contrasts"]:
            padj = _num(r[idx[f"{c}.p-value"]], where)
            if padj is not None and not 0 <= padj <= 1:
                raise RequestFailed(f"{where}: {c} p-value {padj} outside [0, 1]")
            v = {"padj": padj, "log2fc": _num(r[idx[f"{c}.log2foldchange"]], where)}
            if tech == "microarray":
                v["t"] = _num(r[idx[f"{c}.t-statistic"]], where)
            row[c] = v
        table.append(row)
    return {"array_design": ad, "contrasts": block["contrasts"], "rows": table}


def baseline(acc, unit="tpms"):
    """Baseline expression per gene per assay group, for an RNA-seq baseline experiment.

    unit is "tpms" or "fpkms". Returns {'unit', 'groups' (from the configuration), 'genes':
    {gene_id: {'gene_name', 'levels': {gid: cell}}}}. The file has two cell formats:
    five numbers over the biological replicates become {'value' (the median, what the Atlas
    displays), 'min', 'lower_quartile', 'median', 'upper_quartile', 'max'}; a single number
    becomes {'value'} alone, with no spread, because the file gives none.
    """
    if unit not in UNITS:
        raise ValueError(f"unit must be one of {UNITS}, not {unit!r}")
    groups = _baseline_groups(acc)
    name = f"{acc}-{unit}.tsv"
    return {"unit": unit, "groups": groups, "genes": _parse_baseline(name, fetch(f"{FTP}/{acc}/{name}", "tsv")[0], groups)}


def _baseline_groups(acc):
    rec = experiment(acc)
    if rec["rawExperimentType"] not in BASELINE:
        raise Unsupported(f"{acc} is {rec['rawExperimentType']}; baseline() reads RNASEQ_MRNA_BASELINE")
    blocks = configuration(acc)
    if len(blocks) != 1:
        raise RequestFailed(f"{acc}: expected one analytics block, found {len(blocks)}")
    return blocks[0]["groups"]


STATS = ("min", "lower_quartile", "median", "upper_quartile", "max")


def _parse_baseline(name, body, groups):
    header, rows = _tsv(body, name)
    if header[:2] != ["GeneID", "Gene Name"]:
        raise RequestFailed(f"{name}: header starts {header[:2]}, expected ['GeneID', 'Gene Name']")
    gids = header[2:]
    if len(gids) != len(set(gids)) or set(gids) != set(groups):
        raise RequestFailed(f"{name}: group columns {sorted(gids)} do not match the configuration's {sorted(groups)}")
    genes = {}
    for n, r in enumerate(rows, 2):
        where = f"{name} line {n}"
        if len(r) != len(header):
            raise RequestFailed(f"{where}: {len(r)} fields, header has {len(header)}")
        gid = r[0]
        if not gid or gid != gid.strip():
            raise RequestFailed(f"{where}: empty or padded gene id {gid!r}")
        if gid in genes:
            raise RequestFailed(f"{where}: gene {gid} listed twice")
        levels = {}
        for g, cell in zip(gids, r[2:]):
            parts = cell.split(",")
            if len(parts) not in (1, 5):
                raise RequestFailed(f"{where}: cell {cell!r} is neither one value nor five")
            vals = [_num(p, where) for p in parts]
            if any(v is None or v < 0 for v in vals):
                raise RequestFailed(f"{where}: cell {cell!r} has a missing or negative value")
            if vals != sorted(vals):
                raise RequestFailed(f"{where}: cell {cell!r} is not min <= quartiles <= max")
            levels[g] = {"value": vals[0]} if len(vals) == 1 else {"value": vals[2], **dict(zip(STATS, vals))}
        genes[gid] = {"gene_name": r[1] or None, "levels": levels}
    return genes


def methods(acc):
    """The analysis-methods table as [(step, text)], HTML tags removed. Records pipeline versions."""
    experiment(acc)
    name = f"{acc}-analysis-methods.tsv"
    return _parse_methods(name, fetch(f"{FTP}/{acc}/{name}", "tsv")[0])


def _parse_methods(name, body):
    try:
        text = body.decode("utf-8")
    except UnicodeDecodeError as e:
        raise RequestFailed(f"{name}: not UTF-8 ({e})") from None
    out = []
    for n, line in enumerate(text.splitlines(), 1):
        if not line.strip():
            continue
        step, sep, value = line.partition("\t")
        if not sep or not step.strip():
            raise RequestFailed(f"{name} line {n}: not 'step<TAB>text'")
        value = re.sub(r"<[^>]+>", "", value)
        value = value.replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&")
        out.append((step.strip(), value.strip()))
    if not out:
        raise RequestFailed(f"{name}: empty")
    return out


FILES = ("configuration", "analytics", "tpms", "fpkms", "methods")


def save(acc, what, dest, array_design=None):
    """Download one published file to dest/, parse it in full, and record its provenance.

    what is one of FILES. The bytes are complete (equal to Content-Length) and parse with the
    same checks the readers use before anything is written. Payload and sidecar are written to
    temporary files in dest/; the sidecar <file>.json (URL, size, sha256, Last-Modified, ETag)
    is renamed into place first, then the payload. A failure never leaves a partial file, and
    check_saved() refuses a payload whose sidecar does not describe it.
    """
    rec = experiment(acc)
    if what not in FILES:
        raise ValueError(f"what must be one of {FILES}")
    if what == "configuration":
        name = f"{acc}-configuration.xml"
        body, headers = fetch(f"{FTP}/{acc}/{name}", "xml")
        _parse_configuration(acc, body)
    elif what == "methods":
        name = f"{acc}-analysis-methods.tsv"
        body, headers = fetch(f"{FTP}/{acc}/{name}", "tsv")
        _parse_methods(name, body)
    elif what in UNITS:
        groups = _baseline_groups(acc)
        name = f"{acc}-{what}.tsv"
        body, headers = fetch(f"{FTP}/{acc}/{name}", "tsv")
        _parse_baseline(name, body, groups)
    else:
        tech = DIFFERENTIAL.get(rec["rawExperimentType"])
        if tech is None:
            raise Unsupported(f"{acc} is {rec['rawExperimentType']}; it has no analytics file this helper reads")
        blocks = {b["array_design"]: b for b in configuration(acc)}
        if tech == "microarray" and array_design not in blocks:
            raise ValueError(f"{acc} is a microarray experiment: pass array_design= one of {sorted(blocks)}")
        block = blocks[array_design if tech == "microarray" else None]
        name = _analytics_name(acc, tech, block["array_design"])
        body, headers = fetch(f"{FTP}/{acc}/{name}", "tsv")
        _parse_analytics(name, body, block, tech)
    url = f"{FTP}/{acc}/{name}"
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, name)
    side = {"url": url, "bytes": len(body), "sha256": hashlib.sha256(body).hexdigest(),
            "last_modified": headers.get("Last-Modified"), "etag": headers.get("ETag")}
    tmps = {}
    try:
        for target, data in ((path + ".json", json.dumps(side, indent=1).encode()), (path, body)):
            fd, tmps[target] = tempfile.mkstemp(dir=dest, prefix=".part-")
            with os.fdopen(fd, "wb") as f:
                f.write(data)
        for target in (path + ".json", path):
            os.replace(tmps[target], target)
            del tmps[target]
    finally:
        for tmp in tmps.values():
            if os.path.exists(tmp):
                os.unlink(tmp)
    return path, side


def check_saved(path):
    """Return the sidecar of a saved file if its size and sha256 match the file; raise otherwise."""
    try:
        side = json.load(open(path + ".json"))
        data = open(path, "rb").read()
    except (OSError, ValueError) as e:
        raise RequestFailed(f"{path}: cannot read the file or its sidecar ({e})") from None
    if not isinstance(side, dict) or side.get("bytes") != len(data) or side.get("sha256") != hashlib.sha256(data).hexdigest():
        raise RequestFailed(f"{path}: the file does not match its sidecar; save it again")
    return side
PYEOF
python3 -c "import gxa; print('ok', gxa.UA)"
```

### Find experiments

```python
import collections
import gxa

cat = gxa.catalogue()
print(len(cat), "experiments")
print(collections.Counter(e["rawExperimentType"] for e in cat.values()).most_common())
hits = [e for e in cat.values()
        if e["species"] == "Homo sapiens" and e["rawExperimentType"] == "RNASEQ_MRNA_DIFFERENTIAL"
        and "siRNA" in e["experimentDescription"]]
for e in sorted(hits, key=lambda e: e["experimentAccession"])[:5]:
    print(e["experimentAccession"], e["numberOfAssays"], e.get("numberOfContrasts"), e["lastUpdate"],
          e["experimentDescription"][:60])
```

```text
4562 experiments
[('MICROARRAY_1COLOUR_MRNA_DIFFERENTIAL', 2921), ('RNASEQ_MRNA_DIFFERENTIAL', 1256), ('RNASEQ_MRNA_BASELINE', 256), ('PROTEOMICS_BASELINE', 118), ('MICROARRAY_1COLOUR_MICRORNA_DIFFERENTIAL', 5), ('PROTEOMICS_DIFFERENTIAL', 4), ('PROTEOMICS_BASELINE_DIA', 1), ('MICROARRAY_2COLOUR_MRNA_DIFFERENTIAL', 1)]
E-GEOD-44384 8 1 24-01-2025 Transcription profiling by high throughput sequencing of HEK
E-GEOD-59781 8 1 24-01-2025 Transcription profiling by high throughput sequencing of con
E-MTAB-10711 9 3 09-07-2025 RNA-Seq of WT Flp-In T-REx 293 and UPF3B knockout cell lines
E-MTAB-10716 18 7 09-07-2025 RNA-Seq of WT Flp-In T-REx 293, UPF3B knockout and UPF3A-UPF
E-MTAB-10718 21 5 10-07-2025 RNA-Seq of WT Flp-In T-REx 293, UPF3A knockout and UPF3A ove
```

Catalogue fields: `experimentAccession`, `experimentDescription`, `species`, `kingdom`,
`rawExperimentType`, `experimentType` (`Baseline` / `Differential`), `numberOfAssays`,
`numberOfContrasts` (differential only), `experimentalFactors`, `arrayDesigns` (microarray),
`loadDate` and `lastUpdate` (both `DD-MM-YYYY`). The description is free text; search
it, but filter on `species` and `rawExperimentType`.

### Differential results

```python
import gxa

acc = "E-MTAB-5577"
for step, text in gxa.methods(acc):
    if step in ("Pipeline version", "Read Mapping", "Differential Expression"):
        print(f"{step}: {text}")
table = gxa.differential(acc)[0]
for cid, c in table["contrasts"].items():
    print(cid, "|", c["name"], "| reference", c["reference"], "| test", c["test"])
rows = table["rows"]
tested = [r for r in rows if r["g1_g2"]["padj"] is not None]
print(len(rows), "genes;", len(tested), "with an adjusted p-value;",
      sum(r["g1_g2"]["padj"] < 0.05 for r in tested), "at padj < 0.05")
for r in sorted(tested, key=lambda r: r["g1_g2"]["padj"])[:5]:
    print(r["gene_id"], r["gene_name"], r["g1_g2"])
print([r for r in rows if r["gene_name"] == "PATL1"])
```

```text
Pipeline version: iRAP 1.0.1
Read Mapping: Against genome reference (Ensembl release: 95) HISAT2 version: 2.1.0
Differential Expression: DESeq2 version: 1.10.1
g1_g2 | 'PATL1 siRNA' vs 'HBB siRNA (control)' | reference g1 | test g2
58735 genes; 15405 with an adjusted p-value; 1322 at padj < 0.05
ENSG00000248498 ASNSP1 {'padj': 2.30573946950035e-14, 'log2fc': -2.0}
ENSG00000143217 NECTIN4 {'padj': 1.7550190756018e-12, 'log2fc': 1.8}
ENSG00000165349 SLC7A3 {'padj': 1.80617562486857e-12, 'log2fc': -1.6}
ENSG00000070669 ASNS {'padj': 1.09821288793695e-11, 'log2fc': -1.5}
ENSG00000100889 PCK2 {'padj': 4.18839281513029e-10, 'log2fc': -1.5}
[{'gene_id': 'ENSG00000166889', 'gene_name': 'PATL1', 'g1_g2': {'padj': 0.00236929016379097, 'log2fc': -0.8}}]
```

The knocked-down gene, PATL1, is down (log2 fold change −0.8, test group against reference)
at padj 0.0024, which is the sanity check to run on any knockdown experiment before trusting
its other rows. Report a result with the experiment accession, the contrast id and name, the
pipeline versions from `methods()`, and the values as published: padj as given, and log2 fold
change to the one decimal place the file carries.

`differential()` returns one table per array design. RNA-seq experiments have one, with
`array_design` `None`. On a microarray experiment each row also carries `design_element` (the
probe set the row reports) and `t`, the moderated t-statistic.

### Baseline expression

```python
import gxa

b = gxa.baseline("E-MTAB-513", "tpms")
print(b["unit"], len(b["genes"]), "genes in", len(b["groups"]), "tissues")
g = b["genes"]["ENSG00000000003"]
value = {b["groups"][gid]["label"]: cell["value"] for gid, cell in g["levels"].items()}
print(g["gene_name"], dict(sorted(value.items(), key=lambda kv: -kv[1])[:5]))

r = gxa.baseline("E-GEOD-74322", "tpms")
for gid, grp in r["groups"].items():
    print(gid, grp["label"], "| replicates:", len(set(grp["assays"])),
          "| GAPDH:", r["genes"]["ENSG00000111640"]["levels"][gid])
```

```text
tpms 58735 genes in 16 tissues
TSPAN6 {'ovary': 97.0, 'liver': 92.0, 'adipose': 74.0, 'testis': 70.0, 'thyroid': 65.0}
g1 blood vessel endothelial cell | replicates: 3 | GAPDH: {'value': 2753.0, 'min': 2214.0, 'lower_quartile': 2484.0, 'median': 2753.0, 'upper_quartile': 2921.0, 'max': 3088.0}
g2 endothelial cell of lymphatic vessel | replicates: 3 | GAPDH: {'value': 2564.0, 'min': 1809.0, 'lower_quartile': 2187.0, 'median': 2564.0, 'upper_quartile': 2726.0, 'max': 2888.0}
```

E-MTAB-513 is the Illumina Body Map: one sample per tissue, so each cell's five numbers are
equal and there is no replicate spread to report. E-GEOD-74322 has three replicates per group,
and the cell carries their spread. Check `len(set(groups[gid]["assays"]))` before describing a
spread, and use `cell["value"]` when you want the number the Atlas displays. Pass `"fpkms"` for
FPKM. The TPM file for E-MTAB-513 is 12.9 MB; `baseline()` reads it into memory, which is fine
for one experiment and wasteful for hundreds.

## Get the files

```python
import gxa

for what in ("configuration", "analytics", "methods"):
    path, side = gxa.save("E-MTAB-5577", what, "atlas-files")
    print(path, side["bytes"], side["sha256"][:16], side["last_modified"])
path, side = gxa.save("E-GEOD-1009", "analytics", "atlas-files", array_design="A-AFFY-1")
print(path, side["bytes"], side["last_modified"])
```

```text
atlas-files/E-MTAB-5577-configuration.xml 1018 e625132bc042c317 Mon, 13 Mar 2017 13:26:45 GMT
atlas-files/E-MTAB-5577-analytics.tsv 1867251 058835b47f646ac1 Tue, 14 Dec 2021 17:53:37 GMT
atlas-files/E-MTAB-5577-analysis-methods.tsv 794 8c892dc08f4f5f5b Mon, 13 May 2019 03:44:10 GMT
atlas-files/E-GEOD-1009_A-AFFY-1-analytics.tsv 539511 Tue, 14 Dec 2021 17:41:08 GMT
```

`save()` reads `configuration`, `analytics`, `tpms`, `fpkms` and `methods`. It parses the whole
file with the same checks the readers use before writing anything, so an error page of the right
length is never saved. Each file gets a `<file>.json` sidecar with the URL, size, sha256,
`Last-Modified` and `ETag`. A failed download leaves any existing copy untouched. Before you
reuse a saved file, `gxa.check_saved(path)` returns its sidecar if the file's size and sha256
match it, and raises if they do not (for example after an interrupted save). The sizes and dates above are observed
values from 2026-12-15. The files are replaced in place when an experiment is updated, with no
version in the path, so a later download may differ, and the sidecar is how you tell.

## Joining to other skills

- **`geo`:** an `E-GEOD-<n>` experiment is GEO series `GSE<n>`; in E-GEOD-1009 the
  assay ids in the configuration are GSM sample ids. Use `geo` for the submitter's own files and metadata.
- **`biostudies`:** `E-MTAB-…` and other ArrayExpress accessions resolve in BioStudies, which
  now hosts ArrayExpress; use it for the original submission's SDRF and raw-data links.
- **`recount3`:** for re-quantified human or mouse counts on SRA studies with no curated
  contrast. To compare an Atlas result with your own analysis, use the experiment's
  `<ACC>-raw-counts.tsv` or recount3, not the rounded log2 fold changes.
- **`gtex`:** human tissue TPMs from one consortium with donor metadata and eQTLs. Atlas baseline
  values come from different experiments and a different pipeline; do not mix the two scales.
- **`cellxgene-census`:** single-cell expression, which this skill does not cover.

Gene ids are Ensembl (or Ensembl Genomes for plants and fungi) at the release named in
`analysis-methods.tsv`, unversioned. Map through that release, not the current one, when an id
has been retired.

## Try it

Self-contained: it makes its own directory, writes the helper and a check script, checks durable
facts live, then feeds every guard a stubbed bad reply so a broken guard fails here.

- **Data:** the live catalogue; E-MTAB-5577 (RNA-seq differential, PATL1 siRNA in HEK293T);
  E-GEOD-1009 (Affymetrix differential, diabetic nephropathy glomeruli); E-MTAB-513 (catalogue
  record only); E-GEOD-74322 (baseline TPMs, 3.0 MB, three replicates per group). All CC BY 4.0.
  The 12.9 MB E-MTAB-513 TPM file is left to the walkthrough: with whole-file retries, a file
  that size failed all six attempts once during testing.
- **Run:** the block below, about a minute.
- **Expect:** `all checks passed`. Invariants (a failure means the skill is wrong): the
  accessions, experiment types, contrast `g1_g2` with reference `g1` and test `g2`, E-GEOD-74322
  group `g1` = blood vessel endothelial cell with its three runs, every guard raising on its stubbed reply, and every request
  carrying the helper's User-Agent and no `Range` header. Exact published values (a failure means
  the file changed, so investigate): GAPDH in E-GEOD-74322 g1 2214 / 2484 / 2753 / 2921 / 3088. Observed values, printed
  in the `ok` lines rather than asserted (a change means drift to investigate; dated 2026-12-15): 4,562 experiments, 58,735 genes in
  E-MTAB-5577, 8,211 in E-GEOD-1009, PATL1 log2 fold change −0.8 at padj 0.0024.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > gxa.py <<'PYEOF'
"""Expression Atlas (EMBL-EBI): the experiment catalogue, experiment designs, and the curated
differential and baseline results each bulk experiment publishes.

Standard library only. Every reply is checked for its documented shape; a failed or malformed
reply raises RequestFailed and never reads as "nothing there".
"""
import csv, hashlib, http.client, io, json, math, os, re, tempfile, time
import urllib.error, urllib.request
import xml.etree.ElementTree as ET

ATLAS = "https://www.ebi.ac.uk/gxa"
FTP = "https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments"
# The servers answer Python's default User-Agent with 403, so every request names itself.
UA = "heurekaskills-expression-atlas/1.0 (+https://heurekaskills.com/expression-atlas/)"
ACCESSION = re.compile(r"E-[A-Z]{4}-[0-9]+\Z")
MIN_CATALOGUE = 1000          # a catalogue shorter than this is a truncated reply, not the Atlas
MAX_BYTES = 500_000_000       # refuse any single file larger than this
DIFFERENTIAL = {"RNASEQ_MRNA_DIFFERENTIAL": "rnaseq", "MICROARRAY_1COLOUR_MRNA_DIFFERENTIAL": "microarray"}
BASELINE = {"RNASEQ_MRNA_BASELINE"}
UNITS = ("tpms", "fpkms")
FIELDS = {"experimentAccession": str, "experimentDescription": str, "species": str,
          "rawExperimentType": str, "experimentType": str, "numberOfAssays": int,
          "lastUpdate": str, "experimentalFactors": list}


class AtlasError(Exception):
    """Base class for everything this helper raises on purpose."""


class RequestFailed(AtlasError):
    """The request failed, or the reply was not the documented shape. Never means 'none'."""


class NotFound(AtlasError):
    """The accession is well formed but is not in the Atlas catalogue."""


class Unsupported(AtlasError):
    """The experiment exists but is a type this helper does not read (say which)."""


def _check_accession(acc):
    if not isinstance(acc, str) or not ACCESSION.match(acc):
        raise ValueError(f"not an Expression Atlas accession: {acc!r} (expected e.g. E-MTAB-513)")
    return acc


def _request(url, method="GET", headers=None):
    if not url.startswith("https://"):
        raise RequestFailed(f"refusing non-https URL {url}")
    h = {"User-Agent": UA}
    h.update(headers or {})
    return urllib.request.urlopen(urllib.request.Request(url, method=method, headers=h), timeout=120)


def fetch(url, kind, tries=6):
    """Return (bytes, headers) for one complete 200 reply of the expected kind.

    kind is "json", "tsv" or "xml". The file host drops connections mid-transfer. A short or
    interrupted body is thrown away and the whole file is fetched again, up to `tries` times;
    pieces of different replies are never joined. If the server sends an ETag, every attempt
    must carry the same one, so a file replaced between attempts is refused, not mixed.
    """
    last, etag = None, None
    for attempt in range(tries):
        try:
            with _request(url) as r:
                if r.status != 200:
                    raise RequestFailed(f"{url}: HTTP {r.status}")
                headers = r.headers
                tag = headers.get("ETag")
                if tag:
                    if etag is not None and tag != etag:
                        raise RequestFailed(f"{url}: the file changed between attempts (ETag {etag}, then {tag})")
                    etag = tag
                cl = headers.get("Content-Length")
                total = int(cl) if cl and cl.isdigit() else None
                if total is None and kind != "json":
                    raise RequestFailed(f"{url}: no Content-Length, so completeness cannot be checked")
                if total is not None and total > MAX_BYTES:
                    raise RequestFailed(f"{url}: {total} bytes is over the {MAX_BYTES} limit")
                body = r.read() if total is None else r.read(total)
            if total is None or len(body) == total:
                break
            last = RequestFailed(f"{url}: connection dropped at {len(body)} of {total} bytes")
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504):
                raise RequestFailed(f"{url}: HTTP {e.code}") from None
            last = RequestFailed(f"{url}: HTTP {e.code}")
        except RequestFailed:
            raise
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            # http.client.IncompleteRead (a dropped connection or a missing final chunk) lands here.
            last = RequestFailed(f"{url}: {type(e).__name__}: {e}")
        time.sleep(min(2 ** attempt, 30))
    else:
        raise last or RequestFailed(f"{url}: failed after {tries} tries")
    ctype = (headers.get("Content-Type") or "").lower()
    head = body.lstrip()[:64].lower()
    if "text/html" in ctype or head.startswith((b"<!doctype html", b"<html")):
        raise RequestFailed(f"{url}: got an HTML page where {kind} was expected")
    if kind == "json" and "application/json" not in ctype:
        raise RequestFailed(f"{url}: Content-Type {ctype!r} is not JSON")
    return body, headers


_CATALOGUE = None


def catalogue(refresh=False):
    """Every bulk experiment in the Atlas, as {accession: record}. Validated, cached per process."""
    global _CATALOGUE
    if _CATALOGUE is not None and not refresh:
        return _CATALOGUE
    body, _ = fetch(f"{ATLAS}/json/experiments", "json")
    try:
        data = json.loads(body)
    except ValueError as e:
        raise RequestFailed(f"catalogue: not JSON ({e})") from None
    if not isinstance(data, dict) or not isinstance(data.get("experiments"), list):
        raise RequestFailed("catalogue: expected an object with an 'experiments' list")
    out = {}
    for rec in data["experiments"]:
        if not isinstance(rec, dict):
            raise RequestFailed(f"catalogue: entry is not an object: {rec!r}")
        for k, t in FIELDS.items():
            if not isinstance(rec.get(k), t) or isinstance(rec.get(k), bool):
                raise RequestFailed(f"catalogue: entry {rec.get('experimentAccession')!r} has bad {k!r}")
        if "numberOfContrasts" in rec and (not isinstance(rec["numberOfContrasts"], int) or isinstance(rec["numberOfContrasts"], bool)):
            raise RequestFailed(f"catalogue: entry {rec['experimentAccession']!r} has bad 'numberOfContrasts'")
        acc = rec["experimentAccession"]
        if not ACCESSION.match(acc):
            raise RequestFailed(f"catalogue: malformed accession {acc!r}")
        if acc in out:
            raise RequestFailed(f"catalogue: {acc} listed twice")
        out[acc] = rec
    if len(out) < MIN_CATALOGUE:
        raise RequestFailed(f"catalogue: only {len(out)} experiments — a truncated reply, not the Atlas")
    _CATALOGUE = out
    return out


def experiment(acc):
    """The catalogue record for one accession. NotFound only when a complete catalogue lacks it."""
    _check_accession(acc)
    cat = catalogue()
    if acc not in cat:
        _confirm_absent(acc)
        raise NotFound(f"{acc} is not in the Expression Atlas catalogue ({len(cat)} experiments), "
                       f"and the experiment endpoint says it could not be found")
    return cat[acc]


def _confirm_absent(acc):
    """Return only if the experiment's own endpoint gives its documented not-found reply."""
    url = f"{ATLAS}/json/experiments/{acc}"
    want = {"error": f"Experiment with accession {acc} could not be found"}
    try:
        with _request(url) as r:
            raise RequestFailed(f"{acc} is missing from the catalogue but {url} answered HTTP {r.status}")
    except urllib.error.HTTPError as e:
        try:
            body = json.loads(e.read())
        except (ValueError, OSError, http.client.HTTPException):
            body = None
        if e.code == 400 and body == want:
            return
        raise RequestFailed(f"{acc} is missing from the catalogue and {url} answered HTTP {e.code} {body!r}") from None
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise RequestFailed(f"{acc} is missing from the catalogue and {url} failed: {e}") from None


def configuration(acc):
    """Parse {acc}-configuration.xml: one block per analytics (one per array design on microarrays).

    Each block: {'array_design': str|None, 'groups': {gid: {'label', 'assays'}},
                 'contrasts': {cid: {'name', 'reference', 'test'}}}.
    """
    return _parse_configuration(acc, fetch(f"{FTP}/{acc}/{acc}-configuration.xml", "xml")[0])


def _parse_configuration(acc, body):
    rec = experiment(acc)
    try:
        root = ET.fromstring(body)
    except ET.ParseError as e:
        raise RequestFailed(f"{acc} configuration: not XML ({e})") from None
    if root.tag != "configuration":
        raise RequestFailed(f"{acc} configuration: root is <{root.tag}>")
    ctype = root.get("experimentType", "")
    if ctype.upper() != rec["rawExperimentType"]:
        raise RequestFailed(f"{acc} configuration says {ctype!r}, catalogue says {rec['rawExperimentType']!r}")
    blocks = []
    for an in root.findall("analytics"):
        ad = an.findtext("array_design")
        ad = ad.strip() if ad else None
        groups, contrasts = {}, {}
        for g in an.findall("assay_groups/assay_group"):
            gid, label = g.get("id"), g.get("label")
            assays = [(a.text or "").strip() for a in g.findall("assay")]
            if not gid or not label or not assays or not all(assays):
                raise RequestFailed(f"{acc}: assay group {gid!r} is missing an id, label or assays")
            if gid in groups:
                raise RequestFailed(f"{acc}: assay group {gid} defined twice")
            groups[gid] = {"label": label, "assays": assays}
        for c in an.findall("contrasts/contrast"):
            cid = c.get("id")
            ref, test = c.findtext("reference_assay_group"), c.findtext("test_assay_group")
            name = c.findtext("name")
            if not cid or not name or ref not in groups or test not in groups:
                raise RequestFailed(f"{acc}: contrast {cid!r} names groups that are not defined")
            if cid != f"{ref}_{test}":
                raise RequestFailed(f"{acc}: contrast id {cid!r} is not <reference>_<test> ({ref}_{test})")
            if cid in contrasts:
                raise RequestFailed(f"{acc}: contrast {cid} defined twice")
            contrasts[cid] = {"name": name.strip(), "reference": ref, "test": test}
        if not groups:
            raise RequestFailed(f"{acc}: an analytics block has no assay groups")
        blocks.append({"array_design": ad, "groups": groups, "contrasts": contrasts})
    if not blocks:
        raise RequestFailed(f"{acc} configuration: no <analytics> block")
    if rec["rawExperimentType"].startswith("MICROARRAY"):
        ads = [b["array_design"] for b in blocks]
        if None in ads or sorted(ads) != _array_designs(rec):
            raise RequestFailed(f"{acc}: array designs {ads} do not match the catalogue's {rec.get('arrayDesigns')}")
    # The catalogue gives counts, not ids. Contrasts must match exactly. Assays may exceed the
    # catalogue's count (2 of 48 sampled experiments list more, e.g. one id per run), never fall short.
    n_contrasts = sum(len(b["contrasts"]) for b in blocks)
    if "numberOfContrasts" in rec and n_contrasts != rec["numberOfContrasts"]:
        raise RequestFailed(f"{acc}: configuration has {n_contrasts} contrasts, catalogue says {rec['numberOfContrasts']}")
    n_assays = len({a for b in blocks for g in b["groups"].values() for a in g["assays"]})
    if n_assays < rec["numberOfAssays"]:
        raise RequestFailed(f"{acc}: configuration names {n_assays} assays, catalogue says {rec['numberOfAssays']}")
    return blocks


def _array_designs(rec):
    ads = rec.get("arrayDesigns")
    if not isinstance(ads, list) or not ads or not all(isinstance(a, str) and a for a in ads):
        raise RequestFailed(f"{rec['experimentAccession']}: catalogue arrayDesigns {ads!r} is not a list of names")
    return sorted(ads)


def _tsv(body, where):
    try:
        text = body.decode("utf-8")
    except UnicodeDecodeError as e:
        raise RequestFailed(f"{where}: not UTF-8 ({e})") from None
    try:
        rows = list(csv.reader(io.StringIO(text), delimiter="\t", quoting=csv.QUOTE_NONE, strict=True))
    except csv.Error as e:
        raise RequestFailed(f"{where}: {e}") from None
    if len(rows) < 2:
        raise RequestFailed(f"{where}: a header and no rows")
    return rows[0], rows[1:]


def _num(s, where):
    if s == "NA":
        return None
    try:
        v = float(s)
    except ValueError:
        raise RequestFailed(f"{where}: {s!r} is not a number or NA") from None
    if not math.isfinite(v):
        raise RequestFailed(f"{where}: {s!r} is not finite")
    return v


def differential(acc):
    """The curated differential results: one table per analytics block (array design).

    Returns [{'array_design', 'contrasts' (from the configuration), 'rows'}]. Each row:
    {'gene_id', 'gene_name', 'design_element' (microarray only),
     cid: {'padj', 'log2fc'[, 't']} for every contrast}. 'padj' is the Benjamini–Hochberg
    adjusted p-value the file labels 'p-value'; None where the file says NA.
    """
    rec = experiment(acc)
    tech = DIFFERENTIAL.get(rec["rawExperimentType"])
    if tech is None:
        raise Unsupported(f"{acc} is {rec['rawExperimentType']}; this helper reads "
                          f"{', '.join(sorted(DIFFERENTIAL))} for differential results")
    out = []
    for block in configuration(acc):
        name = _analytics_name(acc, tech, block["array_design"])
        out.append(_parse_analytics(name, fetch(f"{FTP}/{acc}/{name}", "tsv")[0], block, tech))
    return out


def _analytics_name(acc, tech, ad):
    return f"{acc}_{ad}-analytics.tsv" if tech == "microarray" else f"{acc}-analytics.tsv"


def _parse_analytics(name, body, block, tech):
    ad = block["array_design"]
    header, rows = _tsv(body, name)
    fixed = ["Gene ID", "Gene Name"] + (["Design Element"] if tech == "microarray" else [])
    if header[:len(fixed)] != fixed:
        raise RequestFailed(f"{name}: header starts {header[:len(fixed)]}, expected {fixed}")
    stats = ("p-value", "t-statistic", "log2foldchange") if tech == "microarray" else ("p-value", "log2foldchange")
    expected = {f"{c}.{s}" for c in block["contrasts"] for s in stats}
    cols = header[len(fixed):]
    if len(cols) != len(set(cols)) or set(cols) != expected:
        raise RequestFailed(f"{name}: contrast columns {sorted(cols)} do not match the configuration's "
                            f"{sorted(expected)}")
    idx = {c: i + len(fixed) for i, c in enumerate(cols)}
    seen, table = set(), []
    for n, r in enumerate(rows, 2):
        where = f"{name} line {n}"
        if len(r) != len(header):
            raise RequestFailed(f"{where}: {len(r)} fields, header has {len(header)}")
        gid = r[0]
        if not gid or gid != gid.strip():
            raise RequestFailed(f"{where}: empty or padded gene id {gid!r}")
        if gid in seen:
            raise RequestFailed(f"{where}: gene {gid} listed twice")
        seen.add(gid)
        row = {"gene_id": gid, "gene_name": r[1] or None}
        if tech == "microarray":
            if not r[2] or r[2] != r[2].strip():
                raise RequestFailed(f"{where}: empty or padded design element {r[2]!r}")
            row["design_element"] = r[2]
        for c in block["contrasts"]:
            padj = _num(r[idx[f"{c}.p-value"]], where)
            if padj is not None and not 0 <= padj <= 1:
                raise RequestFailed(f"{where}: {c} p-value {padj} outside [0, 1]")
            v = {"padj": padj, "log2fc": _num(r[idx[f"{c}.log2foldchange"]], where)}
            if tech == "microarray":
                v["t"] = _num(r[idx[f"{c}.t-statistic"]], where)
            row[c] = v
        table.append(row)
    return {"array_design": ad, "contrasts": block["contrasts"], "rows": table}


def baseline(acc, unit="tpms"):
    """Baseline expression per gene per assay group, for an RNA-seq baseline experiment.

    unit is "tpms" or "fpkms". Returns {'unit', 'groups' (from the configuration), 'genes':
    {gene_id: {'gene_name', 'levels': {gid: cell}}}}. The file has two cell formats:
    five numbers over the biological replicates become {'value' (the median, what the Atlas
    displays), 'min', 'lower_quartile', 'median', 'upper_quartile', 'max'}; a single number
    becomes {'value'} alone, with no spread, because the file gives none.
    """
    if unit not in UNITS:
        raise ValueError(f"unit must be one of {UNITS}, not {unit!r}")
    groups = _baseline_groups(acc)
    name = f"{acc}-{unit}.tsv"
    return {"unit": unit, "groups": groups, "genes": _parse_baseline(name, fetch(f"{FTP}/{acc}/{name}", "tsv")[0], groups)}


def _baseline_groups(acc):
    rec = experiment(acc)
    if rec["rawExperimentType"] not in BASELINE:
        raise Unsupported(f"{acc} is {rec['rawExperimentType']}; baseline() reads RNASEQ_MRNA_BASELINE")
    blocks = configuration(acc)
    if len(blocks) != 1:
        raise RequestFailed(f"{acc}: expected one analytics block, found {len(blocks)}")
    return blocks[0]["groups"]


STATS = ("min", "lower_quartile", "median", "upper_quartile", "max")


def _parse_baseline(name, body, groups):
    header, rows = _tsv(body, name)
    if header[:2] != ["GeneID", "Gene Name"]:
        raise RequestFailed(f"{name}: header starts {header[:2]}, expected ['GeneID', 'Gene Name']")
    gids = header[2:]
    if len(gids) != len(set(gids)) or set(gids) != set(groups):
        raise RequestFailed(f"{name}: group columns {sorted(gids)} do not match the configuration's {sorted(groups)}")
    genes = {}
    for n, r in enumerate(rows, 2):
        where = f"{name} line {n}"
        if len(r) != len(header):
            raise RequestFailed(f"{where}: {len(r)} fields, header has {len(header)}")
        gid = r[0]
        if not gid or gid != gid.strip():
            raise RequestFailed(f"{where}: empty or padded gene id {gid!r}")
        if gid in genes:
            raise RequestFailed(f"{where}: gene {gid} listed twice")
        levels = {}
        for g, cell in zip(gids, r[2:]):
            parts = cell.split(",")
            if len(parts) not in (1, 5):
                raise RequestFailed(f"{where}: cell {cell!r} is neither one value nor five")
            vals = [_num(p, where) for p in parts]
            if any(v is None or v < 0 for v in vals):
                raise RequestFailed(f"{where}: cell {cell!r} has a missing or negative value")
            if vals != sorted(vals):
                raise RequestFailed(f"{where}: cell {cell!r} is not min <= quartiles <= max")
            levels[g] = {"value": vals[0]} if len(vals) == 1 else {"value": vals[2], **dict(zip(STATS, vals))}
        genes[gid] = {"gene_name": r[1] or None, "levels": levels}
    return genes


def methods(acc):
    """The analysis-methods table as [(step, text)], HTML tags removed. Records pipeline versions."""
    experiment(acc)
    name = f"{acc}-analysis-methods.tsv"
    return _parse_methods(name, fetch(f"{FTP}/{acc}/{name}", "tsv")[0])


def _parse_methods(name, body):
    try:
        text = body.decode("utf-8")
    except UnicodeDecodeError as e:
        raise RequestFailed(f"{name}: not UTF-8 ({e})") from None
    out = []
    for n, line in enumerate(text.splitlines(), 1):
        if not line.strip():
            continue
        step, sep, value = line.partition("\t")
        if not sep or not step.strip():
            raise RequestFailed(f"{name} line {n}: not 'step<TAB>text'")
        value = re.sub(r"<[^>]+>", "", value)
        value = value.replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&")
        out.append((step.strip(), value.strip()))
    if not out:
        raise RequestFailed(f"{name}: empty")
    return out


FILES = ("configuration", "analytics", "tpms", "fpkms", "methods")


def save(acc, what, dest, array_design=None):
    """Download one published file to dest/, parse it in full, and record its provenance.

    what is one of FILES. The bytes are complete (equal to Content-Length) and parse with the
    same checks the readers use before anything is written. Payload and sidecar are written to
    temporary files in dest/; the sidecar <file>.json (URL, size, sha256, Last-Modified, ETag)
    is renamed into place first, then the payload. A failure never leaves a partial file, and
    check_saved() refuses a payload whose sidecar does not describe it.
    """
    rec = experiment(acc)
    if what not in FILES:
        raise ValueError(f"what must be one of {FILES}")
    if what == "configuration":
        name = f"{acc}-configuration.xml"
        body, headers = fetch(f"{FTP}/{acc}/{name}", "xml")
        _parse_configuration(acc, body)
    elif what == "methods":
        name = f"{acc}-analysis-methods.tsv"
        body, headers = fetch(f"{FTP}/{acc}/{name}", "tsv")
        _parse_methods(name, body)
    elif what in UNITS:
        groups = _baseline_groups(acc)
        name = f"{acc}-{what}.tsv"
        body, headers = fetch(f"{FTP}/{acc}/{name}", "tsv")
        _parse_baseline(name, body, groups)
    else:
        tech = DIFFERENTIAL.get(rec["rawExperimentType"])
        if tech is None:
            raise Unsupported(f"{acc} is {rec['rawExperimentType']}; it has no analytics file this helper reads")
        blocks = {b["array_design"]: b for b in configuration(acc)}
        if tech == "microarray" and array_design not in blocks:
            raise ValueError(f"{acc} is a microarray experiment: pass array_design= one of {sorted(blocks)}")
        block = blocks[array_design if tech == "microarray" else None]
        name = _analytics_name(acc, tech, block["array_design"])
        body, headers = fetch(f"{FTP}/{acc}/{name}", "tsv")
        _parse_analytics(name, body, block, tech)
    url = f"{FTP}/{acc}/{name}"
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, name)
    side = {"url": url, "bytes": len(body), "sha256": hashlib.sha256(body).hexdigest(),
            "last_modified": headers.get("Last-Modified"), "etag": headers.get("ETag")}
    tmps = {}
    try:
        for target, data in ((path + ".json", json.dumps(side, indent=1).encode()), (path, body)):
            fd, tmps[target] = tempfile.mkstemp(dir=dest, prefix=".part-")
            with os.fdopen(fd, "wb") as f:
                f.write(data)
        for target in (path + ".json", path):
            os.replace(tmps[target], target)
            del tmps[target]
    finally:
        for tmp in tmps.values():
            if os.path.exists(tmp):
                os.unlink(tmp)
    return path, side


def check_saved(path):
    """Return the sidecar of a saved file if its size and sha256 match the file; raise otherwise."""
    try:
        side = json.load(open(path + ".json"))
        data = open(path, "rb").read()
    except (OSError, ValueError) as e:
        raise RequestFailed(f"{path}: cannot read the file or its sidecar ({e})") from None
    if not isinstance(side, dict) or side.get("bytes") != len(data) or side.get("sha256") != hashlib.sha256(data).hexdigest():
        raise RequestFailed(f"{path}: the file does not match its sidecar; save it again")
    return side
PYEOF
cat > checks.py <<'PYEOF'
import email.message, hashlib, http.client, io, json, os, tempfile, urllib.error, urllib.request
import gxa


class CheckFailed(Exception):
    pass


def check(cond, what):
    if not cond:
        raise CheckFailed(what)


def ok(m):
    print("ok  ", m)


def expect(exc, fn, *a, **k):
    try:
        fn(*a, **k)
    except exc as e:
        return e
    raise CheckFailed(f"{getattr(fn, '__name__', fn)}{a} did not raise {exc.__name__}")


# ---- live: durable facts ------------------------------------------------------------------
cat = gxa.catalogue()
check(len(cat) >= 4000, "catalogue has fewer than 4000 experiments")
e513 = gxa.experiment("E-MTAB-513")
check((e513["rawExperimentType"], e513["species"]) == ("RNASEQ_MRNA_BASELINE", "Homo sapiens"),
      "E-MTAB-513 is not a human RNA-seq baseline experiment")
ok(f"catalogue: {len(cat)} experiments, unique accessions; E-MTAB-513 is a human RNA-seq baseline")

expect(gxa.NotFound, gxa.experiment, "E-MTAB-99999999")
expect(ValueError, gxa.experiment, "E-MTAB-513 ")
expect(ValueError, gxa.experiment, "GSE12345")
ok("an accession absent from the catalogue is NotFound; a malformed one is ValueError")

d = gxa.differential("E-MTAB-5577")
check(len(d) == 1 and d[0]["array_design"] is None, "E-MTAB-5577 should have one RNA-seq analytics block")
check(d[0]["contrasts"] == {"g1_g2": {"name": "'PATL1 siRNA' vs 'HBB siRNA (control)'", "reference": "g1", "test": "g2"}},
      "E-MTAB-5577 contrast g1_g2 changed")
rows = {r["gene_id"]: r for r in d[0]["rows"]}
check(len(rows) >= 50000, "E-MTAB-5577 has fewer than 50000 genes")
check(rows["ENSG00000070669"]["g1_g2"]["padj"] < 1e-6 and rows["ENSG00000070669"]["g1_g2"]["log2fc"] < 0,
      "ASNS should be strongly down in E-MTAB-5577")
patl1 = rows["ENSG00000166889"]
check(patl1["gene_name"] == "PATL1" and patl1["g1_g2"]["log2fc"] < -0.5 and patl1["g1_g2"]["padj"] < 0.01,
      "PATL1 (the knocked-down gene) should be down at padj < 0.01")
ok(f"E-MTAB-5577: contrast g1_g2 = PATL1 siRNA vs control, {len(rows)} genes; "
   f"PATL1 log2fc {patl1['g1_g2']['log2fc']}, padj {patl1['g1_g2']['padj']:.2g}")

m = gxa.differential("E-GEOD-1009")
check([b["array_design"] for b in m] == ["A-AFFY-1"], "E-GEOD-1009 should have one array design, A-AFFY-1")
check(len(m[0]["rows"]) >= 5000 and all(r["design_element"] for r in m[0]["rows"]), "E-GEOD-1009 rows should carry probe ids")
check(all("t" in r["g2_g1"] for r in m[0]["rows"]), "E-GEOD-1009 rows should carry t-statistics")
ok(f"E-GEOD-1009 (microarray): array design A-AFFY-1, {len(m[0]['rows'])} genes with probe and t-statistic")

r = gxa.baseline("E-GEOD-74322")
check(r["groups"]["g1"] == {"label": "blood vessel endothelial cell", "assays": ["SRR2776478", "SRR2776477", "SRR2776479"]},
      "E-GEOD-74322 group g1 changed")
gapdh = r["genes"]["ENSG00000111640"]["levels"]["g1"]
check(gapdh == {"value": 2753.0, "min": 2214.0, "lower_quartile": 2484.0, "median": 2753.0, "upper_quartile": 2921.0, "max": 3088.0},
      f"GAPDH in E-GEOD-74322 g1 should read 2214,2484,2753,2921,3088, got {gapdh}")
check(len(r["genes"]) >= 50000 and all(len(cell) == 6 for g in r["genes"].values() for cell in g["levels"].values()),
      "E-GEOD-74322 should cover 50000+ genes, every cell with five statistics")
ok("E-GEOD-74322: three replicates per group; GAPDH in blood vessel endothelial cells has min 2214, quartiles 2484-2921, max 3088")

expect(gxa.Unsupported, gxa.differential, "E-PROT-86")
expect(gxa.Unsupported, gxa.baseline, "E-MTAB-5577")
ok("proteomics and wrong-kind requests raise Unsupported")

out = tempfile.mkdtemp()
path, side = gxa.save("E-MTAB-5577", "configuration", out)
check(gxa.check_saved(path) == side and os.path.getsize(path) == side["bytes"], "saved file and sidecar disagree")
check(not [f for f in os.listdir(out) if f.startswith(".part-")], "save() left a temporary file")
expect(ValueError, gxa.save, "E-GEOD-1009", "analytics", out)
ok("save(): file plus matching sidecar, no temporary files; a microarray file needs its array design")

# ---- stubs: each guard must fire ------------------------------------------------------------
real_urlopen, real_cat = urllib.request.urlopen, gxa._CATALOGUE
gxa.time.sleep = lambda s: None
seen = []


class Resp:
    def __init__(self, status, body, headers=None, short=None, broken=False):
        self.status, self._body, self._short, self._broken = status, body, short, broken
        self.headers = email.message.Message()
        for k, v in (headers or {}).items():
            self.headers[k] = v

    def read(self, n=None):
        if self._broken:
            raise http.client.IncompleteRead(self._body)  # the stream ends without its final chunk
        data = self._body if self._short is None else self._body[:self._short]
        return data if n is None else data[:n]

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def serve(*replies):
    queue = list(replies)

    def fake(req, timeout=None):
        hdrs = {k.lower(): v for k, v in req.header_items()}
        check(hdrs.get("user-agent") == gxa.UA, f"request to {req.full_url} did not send the helper's User-Agent")
        check("range" not in hdrs, f"request to {req.full_url} sent a Range header")
        seen.append(req.full_url)
        r = queue.pop(0)
        if isinstance(r, Exception):
            raise r
        return r
    seen.clear()
    urllib.request.urlopen = fake


def reply(text, ctype="text/tab-separated-values", **kw):
    body = text.encode()
    h = {"Content-Type": ctype, "Content-Length": str(len(body))}
    h.update(kw.pop("headers", {}))
    return Resp(200, body, h, **kw)


cfg_xml = ('<configuration experimentType="rnaseq_mrna_differential"><analytics><assay_groups>'
           '<assay_group id="g1" label="a"><assay>R1</assay></assay_group>'
           '<assay_group id="g2" label="b"><assay>R2</assay></assay_group></assay_groups>'
           '<contrasts><contrast id="g1_g2"><name>b vs a</name><reference_assay_group>g1</reference_assay_group>'
           '<test_assay_group>g2</test_assay_group></contrast></contrasts></analytics></configuration>')
xml = lambda t: reply(t, "text/xml")
gxa._CATALOGUE = {
    "E-MTAB-1": {"experimentAccession": "E-MTAB-1", "rawExperimentType": "RNASEQ_MRNA_DIFFERENTIAL",
                 "numberOfAssays": 2, "numberOfContrasts": 1},
    "E-MTAB-2": {"experimentAccession": "E-MTAB-2", "rawExperimentType": "RNASEQ_MRNA_BASELINE", "numberOfAssays": 2},
    "E-MTAB-3": {"experimentAccession": "E-MTAB-3", "rawExperimentType": "MICROARRAY_1COLOUR_MRNA_DIFFERENTIAL",
                 "numberOfAssays": 2, "numberOfContrasts": 1, "arrayDesigns": [1, "A-AFFY-1"]},
}
good = "Gene ID\tGene Name\tg1_g2.p-value\tg1_g2.log2foldchange\nG1\tA\t0.01\t1.5\n"
short = lambda: reply(good, short=10)
cases = [
    ("HTML page instead of TSV", [xml(cfg_xml), reply("<!DOCTYPE html><html>error</html>", "text/html")]),
    ("missing contrast column", [xml(cfg_xml), reply("Gene ID\tGene Name\tg1_g2.p-value\nG1\tA\t0.01\n")]),
    ("gene listed twice", [xml(cfg_xml), reply(good + "G1\tA\t0.02\t1.0\n")]),
    ("p-value above 1", [xml(cfg_xml), reply(good.replace("0.01", "1.5"))]),
    ("non-finite value", [xml(cfg_xml), reply(good.replace("1.5", "inf"))]),
    ("short row", [xml(cfg_xml), reply(good + "G2\tB\t0.3\n")]),
    ("byte-order mark before the header", [xml(cfg_xml), reply("﻿" + good)]),
    ("header only", [xml(cfg_xml), reply("Gene ID\tGene Name\tg1_g2.p-value\tg1_g2.log2foldchange\n")]),
    ("configuration type mismatch", [xml(cfg_xml.replace("rnaseq_mrna_differential", "rnaseq_mrna_baseline"))]),
    ("contrast naming an undefined group", [xml(cfg_xml.replace("<test_assay_group>g2", "<test_assay_group>g9")
                                                .replace('contrast id="g1_g2"', 'contrast id="g1_g9"'))]),
    ("no contrasts where the catalogue lists one", [xml(cfg_xml.split("<contrasts>")[0] + "</analytics></configuration>")]),
    ("fewer assays than the catalogue lists", [xml(cfg_xml.replace("<assay>R2</assay>", "<assay>R1</assay>"))]),
    ("file missing (404)", [xml(cfg_xml), urllib.error.HTTPError("u", 404, "Not Found", {}, None)]),
    ("connection drops on every attempt", [xml(cfg_xml)] + [short() for _ in range(6)]),
    ("contrast id that is not <reference>_<test>", [xml(cfg_xml.replace('contrast id="g1_g2"', 'contrast id="g2_g1"'))]),
    ("file changes between attempts", [xml(cfg_xml), reply(good, short=10, headers={"ETag": '"old"'}),
                                       reply(good, headers={"ETag": '"new"'})]),
]
for label, replies in cases:
    serve(*replies)
    expect(gxa.RequestFailed, gxa.differential, "E-MTAB-1")
ok(f"{len(cases)} malformed or failed replies raise RequestFailed, never an empty result or NotFound")

serve(xml(cfg_xml.replace("rnaseq_mrna_differential", "microarray_1colour_mrna_differential")
                 .replace("<analytics>", "<analytics><array_design>A-AFFY-1</array_design>")))
expect(gxa.RequestFailed, gxa.configuration, "E-MTAB-3")
ok("a malformed arrayDesigns list in the catalogue raises RequestFailed")

ma_cfg = (cfg_xml.replace("rnaseq_mrna_differential", "microarray_1colour_mrna_differential")
          .replace("<analytics>", "<analytics><array_design>A-AFFY-1</array_design>"))
ma_tsv = ("Gene ID\tGene Name\tDesign Element\tg1_g2.p-value\tg1_g2.t-statistic\tg1_g2.log2foldchange\n"
          "G1\tA\t\t0.01\t2.5\t1.5\n")
gxa._CATALOGUE["E-MTAB-4"] = {"experimentAccession": "E-MTAB-4", "rawExperimentType": "MICROARRAY_1COLOUR_MRNA_DIFFERENTIAL",
                              "numberOfAssays": 2, "numberOfContrasts": 1, "arrayDesigns": ["A-AFFY-1"]}
serve(xml(ma_cfg), reply(ma_tsv))
expect(gxa.RequestFailed, gxa.differential, "E-MTAB-4")
bad_ma = tempfile.mkdtemp()
serve(xml(ma_cfg), reply(ma_tsv))
expect(gxa.RequestFailed, gxa.save, "E-MTAB-4", "analytics", bad_ma, array_design="A-AFFY-1")
check(os.listdir(bad_ma) == [], "save() wrote a microarray file with a blank design element")
ok("a blank design element raises in differential() and in save()")

missing = "E-MTAB-77777777"
not_found = lambda body: urllib.error.HTTPError("u", 400, "Bad Request", {}, io.BytesIO(json.dumps(body).encode()))
for label, answer in [("endpoint has the experiment", reply('{"experiment": {}}', "application/json")),
                      ("a different error text", not_found({"error": "Internal error"})),
                      ("endpoint unavailable", urllib.error.HTTPError("u", 503, "busy", {}, io.BytesIO(b"")))]:
    serve(answer)
    expect(gxa.RequestFailed, gxa.experiment, missing)
serve(not_found({"error": f"Experiment with accession {missing} could not be found"}))
expect(gxa.NotFound, gxa.experiment, missing)
check(seen == [f"{gxa.ATLAS}/json/experiments/{missing}"], "NotFound was not confirmed with the experiment's own endpoint")
ok("NotFound only when the experiment endpoint gives its exact not-found reply; anything else is RequestFailed")

serve(reply("<!DOCTYPE html><html><body>maintenance</body></html>", "text/plain"))
expect(gxa.RequestFailed, gxa.fetch, f"{gxa.FTP}/E-MTAB-1/E-MTAB-1-analytics.tsv", "tsv")
serve(reply("Gene ID\tGene Name\n", "text/html; charset=utf-8"))
expect(gxa.RequestFailed, gxa.fetch, f"{gxa.FTP}/E-MTAB-1/E-MTAB-1-analytics.tsv", "tsv")
ok("fetch() refuses an HTML page, by its body or by its Content-Type")

serve(xml(cfg_xml), reply(good, short=10, headers={"ETag": '"v1"'}), reply(good, headers={"ETag": '"v1"'}))
r = gxa.differential("E-MTAB-1")[0]["rows"]
check(r == [{"gene_id": "G1", "gene_name": "A", "g1_g2": {"padj": 0.01, "log2fc": 1.5}}], "re-downloaded file parsed wrong")
check(seen[1] == seen[2] and seen[2].endswith("/E-MTAB-1-analytics.tsv"), "the retry did not re-request the same file")
ok("a dropped connection is retried as a whole new download with the same ETag, never a Range splice")

bcfg = cfg_xml.replace("rnaseq_mrna_differential", "rnaseq_mrna_baseline")
serve(xml(bcfg), reply("GeneID\tGene Name\tg1\tg2\nG1\tA\t7\t1,2,3,4,5\n"))
cells = gxa.baseline("E-MTAB-2", "fpkms")["genes"]["G1"]["levels"]
check(seen[-1].endswith("/E-MTAB-2-fpkms.tsv"), "baseline(..., 'fpkms') did not request the FPKM file")
check(cells["g1"] == {"value": 7.0}, "a one-number cell must be returned as a value with no spread")
check(cells["g2"] == {"value": 3.0, "min": 1.0, "lower_quartile": 2.0, "median": 3.0, "upper_quartile": 4.0, "max": 5.0},
      "a five-number cell must keep all five statistics, value = median")
ok("FPKM reads the FPKM file; a one-number cell is a bare value, a five-number cell keeps its spread")

for label, cell in [("quartiles out of order", "1,3,2,4,5"), ("three values", "1,2,3"), ("negative", "-1")]:
    serve(xml(bcfg), reply(f"GeneID\tGene Name\tg1\tg2\nG1\tA\t{cell}\t1\n"))
    expect(gxa.RequestFailed, gxa.baseline, "E-MTAB-2")
serve(xml(bcfg), reply("GeneID\tGene Name\tg1\nG1\tA\t1\n"))
expect(gxa.RequestFailed, gxa.baseline, "E-MTAB-2")
ok("baseline cells out of order, of the wrong length or negative, and missing groups, raise")

for label, payload in [("truncated catalogue", {"experiments": [real_cat["E-MTAB-513"]]}),
                       ("duplicate accession", {"experiments": list(real_cat.values()) + [real_cat["E-MTAB-513"]]}),
                       ("no experiments list", {"data": []})]:
    serve(reply(json.dumps(payload), "application/json"))
    expect(gxa.RequestFailed, gxa.catalogue, True)
gxa._CATALOGUE = None
serve(*[reply(json.dumps({"experiments": list(real_cat.values())}), "application/json", broken=True) for _ in range(6)])
expect(gxa.RequestFailed, gxa.experiment, "E-MTAB-99999999")
check(gxa._CATALOGUE is None, "an interrupted catalogue read was cached")
ok("a truncated, duplicated, reshaped or interrupted catalogue raises, is not cached, and never yields NotFound")

gxa._CATALOGUE = dict(real_cat)
gxa._CATALOGUE["E-MTAB-1"] = {"experimentAccession": "E-MTAB-1", "rawExperimentType": "RNASEQ_MRNA_DIFFERENTIAL",
                              "numberOfAssays": 2, "numberOfContrasts": 1}
bad = tempfile.mkdtemp()
serve(xml(cfg_xml), reply("Service temporarily unavailable, please retry\n"))
expect(gxa.RequestFailed, gxa.save, "E-MTAB-1", "analytics", bad)
check(os.listdir(bad) == [], "a refused save wrote something")
ok("save() parses the file before writing, so an error page of the right length is never saved")

keep = os.path.join(out, "E-MTAB-5577-configuration.xml")
before = open(keep, "rb").read()
urllib.request.urlopen = real_urlopen
real_replace = os.replace


def failing_replace(src, dst):
    if dst == keep:
        raise OSError("disk full")
    real_replace(src, dst)


os.replace = failing_replace
gxa._CATALOGUE = real_cat
try:
    expect(OSError, gxa.save, "E-MTAB-5577", "configuration", out)
finally:
    os.replace = real_replace
check(open(keep, "rb").read() == before and not [f for f in os.listdir(out) if f.startswith(".part-")],
      "a failed save touched the existing file or left a temporary file")
side = json.load(open(keep + ".json"))
side["sha256"] = "0" * 64
json.dump(side, open(keep + ".json", "w"))
expect(gxa.RequestFailed, gxa.check_saved, keep)
ok("a failed save leaves the old file, and check_saved() refuses a file its sidecar does not describe")
print("all checks passed")
PYEOF
python3 checks.py
```

## Sources

- Expression Atlas: https://www.ebi.ac.uk/gxa (catalogue `https://www.ebi.ac.uk/gxa/json/experiments`;
  licence `https://www.ebi.ac.uk/gxa/licence.html`; downloads documented at
  `https://www.ebi.ac.uk/gxa/download`).
- Experiment files: `https://ftp.ebi.ac.uk/pub/databases/microarray/data/atlas/experiments/<ACC>/`.
- Pipeline code, for what the columns mean: https://github.com/ebi-gene-expression-group/atlas-analysis
  (`differential/diffAtlas_DE.pl`, `diffAtlas_DE_deseq.R`, `diffAtlas_DE_limma.R`,
  `diffAtlas_utils.R`).
- Baseline cell format: https://github.com/ebi-gene-expression-group/atlas-web-core
  (`src/main/java/uk/ac/ebi/atlas/model/experiment/baseline/BaselineExpression.java`).
- Madrigal P, et al. Expression Atlas in 2026: enabling FAIR and open expression data through
  community collaboration and integration. Nucleic Acids Res. 2026;54(D1):D147–D157. PMID 41370097,
  doi:10.1093/nar/gkaf1238.
- George N, et al. Expression Atlas update: insights from sequencing data at both bulk and single
  cell level. Nucleic Acids Res. 2024;52(D1):D107–D114. PMID 37992296.
