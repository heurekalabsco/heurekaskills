---
name: bv-brc
description: Query BV-BRC, the NIAID bacterial and viral pathogen resource (public data free to use without restriction) — genomes, PATRIC-annotated features, AMR phenotypes with laboratory or computational evidence kept apart, specialty genes (CARD, VFDB and more) and verified genome FASTA, via its open RQL Data API
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, microbiology, pathogens, antimicrobial-resistance, genomics]
covers: [bv-brc, bvbrc, patric, ird, vipr, bacterial genomes, viral genomes, pathogen genomics, antimicrobial resistance, amr, amr phenotype, mic, antibiogram, susceptibility testing, clsi, eucast, genome_amr, genome_feature, sp_gene, specialty genes, card, vfdb, virulence factor, patric_id, fig id, rql, niaid, escherichia coli, k-12]
papers: [PMID:36350631]
access: [open]
datasets: ["https://www.bv-brc.org/api/genome/?eq(genome_id,%22511145.12%22)&select(genome_id,genome_name,genome_length)&limit(1)", "https://www.bv-brc.org/api/genome_feature/?and(eq(genome_id,%22511145.12%22),eq(annotation,%22PATRIC%22),eq(gene,%22gyrA%22))&select(feature_id,patric_id)&limit(5)", "https://www.bv-brc.org/api/genome_amr/?and(eq(genome_id,%22562.56783%22),eq(evidence,%22Laboratory%20Method%22))&select(id,antibiotic,resistant_phenotype)&limit(25)", "https://www.bv-brc.org/api/sp_gene/?and(eq(genome_id,%22511145.12%22),eq(property,%22Antibiotic%20Resistance%22))&select(id,gene,source)&limit(25)", "https://www.bv-brc.org/api/genome_amr/?and(eq(antibiotic,%22ciprofloxacin%22),eq(evidence,%22Laboratory%20Method%22))&select(id)&sort(+id)&limit(1,25000)", "https://www.bv-brc.org/api/genome_sequence/?eq(genome_id,%22511145.12%22)&sort(+sequence_id)&limit(1)&http_accept=application/dna%2Bfasta"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: BV-BRC Data API (www.bv-brc.org/api, Solr-backed RQL) as served on 2026-12-13 / BV-BRC Data Management and Sharing statement / Python 3.14.6 standard library / macOS
  executed: 5
  unverified: 0
---

# BV-BRC — bacterial and viral pathogen genomes, annotations and AMR phenotypes

The **Bacterial and Viral Bioinformatics Resource Center** (BV-BRC) is the NIAID-funded merger
of PATRIC (bacteria) and IRD/ViPR (viruses), run by Argonne, the University of Chicago and the
University of Virginia. It ingests public genomes from GenBank and SRA, reannotates them
consistently, curates their metadata, and serves everything through one open Data API. Its
statement on data reuse is plain: **"All public data in BV-BRC is freely available without
restriction on its use."** No account or key is needed to read public data.

What BV-BRC adds next to the registry's neighbours:

- **Antimicrobial-resistance phenotypes at scale, with their evidence kept apart.** The
  `genome_amr` collection holds 1,537,259 laboratory-measured records and 16,408,483
  model-predicted ones (counted 2026-12-13). Laboratory records carry the typing method
  (broth dilution, disk diffusion, MIC panels…), the testing standard (CLSI, EUCAST…) and often
  a PubMed id; computational records carry the model, its version and its stated performance.
  This skill never merges the two.
- **One consistent annotation (PATRIC) across every genome**, with stable feature ids
  (`fig|511145.12.peg.2320`) and RefSeq locus tags alongside.
- **Specialty genes** — each protein's hits against CARD and NDARO (resistance), VFDB, Victors
  and PATRIC_VF (virulence), DrugBank and TTD (drug targets), TCDB (transporters), BacMet and
  more — with the source, the source's id, the evidence method and the identity and coverage.
- **RQL**, a query language in the URL (`and(eq(field,"value"),…)&select(…)&sort(…)&limit(n,start)`)
  over a Solr index, so filtering happens on the server.

For the underlying reads and assemblies see `ena` and `ncbi-datasets`; for metagenomes,
`mgnify`. BV-BRC is where they arrive already reannotated and joined to phenotypes.

## Terms of use

BV-BRC's [Data Management and Sharing](https://www.bv-brc.org/docs/system_documentation/data_management_sharing.html)
statement (under the NIH Data Management and Sharing Policy) says all public data is freely
available without restriction on its use, and that the website, CLI, Data API and FTP site
"are all provided freely to all users". Cite BV-BRC (Olson *et al.*, *Nucleic Acids Research*
2023, PMID 36350631). Some specialty-gene hits point into third-party resources (CARD,
DrugBank, KEGG, VFDB); BV-BRC's statement covers BV-BRC's data, and if you go on to reuse
those resources' own files, their terms apply. Data is not for clinical decisions: a predicted
or recorded phenotype describes an isolate in a study, not a patient.

## The data model

| Collection | One record is | Identity |
|---|---|---|
| `genome` | an assembled genome, with taxonomy, quality (CheckM), assembly accession, isolation metadata | `genome_id`, written `<taxon_id>.<n>` (e.g. `511145.12`) — a string, not a number |
| `genome_feature` | a gene, RNA or other feature from one annotation source (`PATRIC` or `RefSeq`) | `feature_id`; PATRIC features also carry `patric_id` (`fig|<genome_id>.peg.<n>`) |
| `genome_amr` | one antibiotic phenotype or MIC for one genome, from one method | `id` (a UUID) |
| `sp_gene` | one hit of one protein against one specialty-gene source | `id` |
| `genome_sequence` | one contig or chromosome | `sequence_id` / `accession` |

A missing field is left out of the record entirely (it isn't sent as `null`), so read optional
fields with `.get()`. In `genome_amr` a record can carry an S/I/R call (`resistant_phenotype`),
a measurement (`measurement_value` with `measurement_unit` and sometimes a `measurement_sign`
such as `<=`), or both. Of 79,115 laboratory ciprofloxacin records on 2026-12-13, 34,851 have no
call; every one of them reports a measurement instead — 34,751 in mg/L (MICs), 21 in mm
(disk-diffusion zones) and 79 with no unit. A measurement is not a call: whether 0.5 mg/L is
resistant depends on the organism and on the testing standard's breakpoints. `result()` in the
helper prints each record in its own terms and never turns one into the other.
`laboratory_typing_method` and `testing_standard` are **free text as submitted** (`CLSI` and
`clsi`, `CLSI, EUCAST`, panel names, even `Computational Prediction` under a laboratory record);
this skill returns them as written rather than guessing a normalisation.

## Traps

Each of these fails silently unless you check for it; the helper below checks all of them.

- **The default page is 25 records** and the per-request cap is **25,000**, both applied
  without an error. The only signal is the `Content-Range: items <start>-<end>/<total>`
  header. Always page with `limit(n,start)` and compare what you collected against the total.
- **Paging needs a stable order.** Without `sort(+<unique field>)` successive pages can
  overlap or skip.
- **Quote values in RQL.** `eq(property,Antibiotic Resistance)` unquoted returns **zero**
  records, with HTTP 200; `eq(property,"Antibiotic Resistance")` returns 207 for K-12. Some
  fields tolerate the unquoted form and some don't, so quote every value, escaping `\` and `"`
  inside it. **Parentheses can't be matched at all**: a value such as
  `DNA gyrase subunit A (EC 5.99.1.3)` gives HTTP 400 quoted, escaped or double-encoded, so the
  helper refuses such values rather than sending them.
- **Free-text fields match loosely.** `genome_name` is tokenised: `eq(genome_name,"A\"B")`
  matched 14,244 genomes. Filter on identifiers (`genome_id`, `taxon_id`) and on the
  controlled fields used here (`antibiotic`, `evidence`, `property`, `annotation`, `gene`),
  and check the returned value, as the helper does.
- **The index can change while you page.** A large query takes several requests. The helper
  adds `lt(date_modified,"<start time>")` to every page, so records added or changed during the
  run are left out of all pages alike, and a record that changes after it was counted moves the
  total, which is refused. Every record in these five collections carries `date_modified` (the
  filtered and unfiltered totals agreed on 2026-12-13). The helper also requires the sort keys
  to rise strictly and re-reads the first page at the end. The date must be written with
  milliseconds and its colons encoded (`"2026-12-13T00%3A00%3A00.000Z"`): without them RQL reads
  the colon as a converter and answers 400.
- **An unknown id is an empty success**: `eq(genome_id,"0000.0")` answers HTTP 200 with
  `[]` and `items 0-0/0`. That is the only shape that means "not found". A misspelt *field* is
  HTTP 400 with a Solr message, an unknown collection is 404, and both are failures.
- **Python's default User-Agent is refused** — `urllib` gets HTTP 403 from the Cloudflare front
  (error 1010), while the same URL works from `curl`. Send a descriptive User-Agent. A 403 is a
  failure, never "no data".

## Look up a genome, its features, its phenotypes and its resistance genes

Write the helper once (Python standard library only):

```bash
cat > bvbrc.py <<'PYEOF'
"""BV-BRC Data API client: one request function, a pager, five lookups. Standard library only."""
import http.client, json, os, re, socket, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://www.bv-brc.org/api"
UA = "heurekaskills-bv-brc/1.0 (+https://heurekaskills.com/bv-brc/)"  # urllib's default UA gets 403
PAGE = 25000                                   # the server's per-request cap; it truncates silently
FASTA_PAGE = PAGE                              # contigs per FASTA request
EVIDENCE = {"Laboratory Method", "Computational Method"}
GENOME_ID = re.compile(r"^\d+\.\d+$")          # <taxon_id>.<n>, a string
_RANGE = re.compile(r"^items (\d+)-(\d+)/(\d+)$")


class NotFound(Exception):
    """A well-formed answer with zero records for an exact identifier."""


class BVBRCError(Exception):
    """The request failed or the answer was malformed. Never means 'none found'."""


def gid(genome_id):
    """Check a genome id's documented form before it reaches a query."""
    if not isinstance(genome_id, str) or not GENOME_ID.fullmatch(genome_id):
        raise ValueError(f"genome id must look like '511145.12', got {genome_id!r}")
    return genome_id


def q(value):
    """Quote an RQL value: escape backslash and double quote, wrap in quotes, URL-encode.

    Unquoted values containing a space silently match nothing. BV-BRC's parser rejects
    parentheses inside a value however they are escaped, so those are refused here.
    """
    if not isinstance(value, str) or not value:
        raise ValueError(f"RQL value must be a non-empty string, got {value!r}")
    if "(" in value or ")" in value:
        raise ValueError(f"BV-BRC's RQL cannot match a value containing parentheses: {value!r}")
    return urllib.parse.quote('"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"', safe="")


def _open(url, accept="application/json", tries=4):
    req = urllib.request.Request(url, headers={"Accept": accept, "User-Agent": UA})
    for i in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.status, dict(r.headers), r.read()
        except urllib.error.HTTPError as e:
            try:
                body = e.read()[:300]
            except (OSError, http.client.HTTPException):
                body = b""
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 ** i)
                continue
            raise BVBRCError(f"HTTP {e.code} for {url}: {body!r}") from None
        except (urllib.error.URLError, socket.timeout, OSError, http.client.HTTPException) as e:
            if i < tries - 1:
                time.sleep(2 ** i)
                continue
            raise BVBRCError(f"request failed for {url}: {e}") from None


def _range(headers, url, offset, n, limit):
    """Parse Content-Range and check it against the rows actually returned."""
    cr = {k.lower(): v for k, v in headers.items()}.get("content-range", "")
    m = _RANGE.match(cr.strip())
    if not m:
        raise BVBRCError(f"missing or malformed Content-Range {cr!r} for {url}")
    start, end, total = map(int, m.groups())
    problems = [why for bad, why in (
        (start != offset or end - start != n, f"range does not match the {n} rows returned at offset {offset}"),
        (end > total, "range ends past the total"),
        (n > limit, f"more rows than the limit {limit}"),
        (end < total and n != limit, "a short page before the end"),
    ) if bad]
    if problems:
        raise BVBRCError(f"Content-Range {cr!r}: {problems[0]}")
    return end, total


def page(collection, rql, select, sort, offset=0, limit=None):
    """One page: (records, end, total), with the Content-Range checked against the body."""
    limit = PAGE if limit is None else limit
    url = f"{API}/{collection}/?{rql}&select({','.join(select)})&sort({sort})&limit({limit},{offset})"
    status, headers, body = _open(url)
    if status != 200:
        raise BVBRCError(f"HTTP {status} for {url}")
    try:
        recs = json.loads(body)
    except ValueError:
        raise BVBRCError(f"non-JSON body for {url}: {body[:120]!r}") from None
    if not isinstance(recs, list) or not all(isinstance(r, dict) for r in recs):
        raise BVBRCError(f"expected a JSON list of records for {url}")
    end, total = _range(headers, url, offset, len(recs), limit)
    return recs, end, total


def snapshot():
    """Now, as an RQL date value: records modified after it are left out of every page."""
    return q(time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime()))


def fetch_all(collection, rql, select, key):
    """Every record matching rql, paged by the server's 25,000 cap and checked complete.

    Every page carries the same `lt(date_modified, <start>)` filter, so a record added or
    changed during the run is left out of all pages alike, and one that changes after it was
    counted moves the total, which is refused. Pages are sorted by `key` (which must identify a
    record), and the keys must rise strictly across every page boundary. At the end the first
    page is asked for again: if the total or the first key moved, the result is refused.
    """
    if key not in select:
        raise ValueError(f"key {key!r} must be selected")
    rql = f"and({rql},lt(date_modified,{snapshot()}))"
    sort = f"+{key}"
    out, last, total0, offset = [], None, None, 0
    while True:
        recs, end, total = page(collection, rql, select, sort, offset)
        if total0 is None:
            total0 = total
        elif total != total0:
            raise BVBRCError(f"{collection}: total changed from {total0} to {total} while paging")
        for r in recs:
            k = r.get(key)
            if not isinstance(k, str) or not k:
                raise BVBRCError(f"{collection}: record without a string {key}")
            if last is not None and not k > last:
                raise BVBRCError(f"{collection}: {key} {k!r} does not follow {last!r} under sort({sort})")
            last = k
            out.append(r)
        if end >= total:
            break
        offset = end
    # Contiguous ranges that stop at the total mean len(out) == total0 by construction.
    if out:
        again, _, total = page(collection, rql, [key], sort, 0, 1)
        if total != total0 or not again or again[0].get(key) != out[0][key]:
            raise BVBRCError(f"{collection}: the index changed while paging; retry")
    return out


def genome(genome_id):
    """The genome record. NotFound only for a well-formed empty answer; the id must match."""
    gid(genome_id)
    recs = fetch_all("genome", f"eq(genome_id,{q(genome_id)})",
                     ["genome_id", "genome_name", "taxon_id", "genome_status", "genome_length",
                      "contigs", "assembly_accession", "genome_quality", "owner", "public"],
                     "genome_id")
    if not recs:
        raise NotFound(f"genome {genome_id}")
    if len(recs) != 1 or recs[0]["genome_id"] != genome_id:
        raise BVBRCError(f"genome {genome_id}: expected exactly that record, got {[r['genome_id'] for r in recs]}")
    return recs[0]


def amr(genome_id=None, antibiotic=None, evidence=None):
    """AMR records with their evidence kept apart, never merged.

    Laboratory records carry a typing method and testing standard; computational ones carry the
    model, its version and its stated performance. Free-text fields are returned as written.
    """
    if evidence is not None and evidence not in EVIDENCE:
        raise ValueError(f"evidence must be one of {sorted(EVIDENCE)}")
    if genome_id is not None:
        gid(genome_id)
    terms = [f"eq({f},{q(v)})" for f, v in (("genome_id", genome_id), ("antibiotic", antibiotic),
                                              ("evidence", evidence)) if v is not None]
    if not terms:
        raise ValueError("give at least one of genome_id, antibiotic, evidence")
    rql = terms[0] if len(terms) == 1 else f"and({','.join(terms)})"
    recs = fetch_all("genome_amr", rql,
                     ["id", "genome_id", "genome_name", "antibiotic", "evidence", "resistant_phenotype",
                      "measurement", "measurement_sign", "measurement_value", "measurement_unit",
                      "laboratory_typing_method", "testing_standard", "testing_standard_year",
                      "computational_method", "computational_method_version",
                      "computational_method_performance", "pmid"],
                     "id")
    for r in recs:
        if r.get("evidence") not in EVIDENCE:
            raise BVBRCError(f"AMR record {r['id']}: unexpected evidence {r.get('evidence')!r}")
        for f, v in (("genome_id", genome_id), ("antibiotic", antibiotic), ("evidence", evidence)):
            if v is not None and r.get(f) != v:
                raise BVBRCError(f"AMR record {r['id']}: {f} is {r.get(f)!r}, not {v!r}")
    return recs


def result(r):
    """What an AMR record says, in its own terms: the S/I/R call, the measurement, or both."""
    call = r.get("resistant_phenotype") or None
    value = r.get("measurement_value")
    meas = None
    if value not in (None, ""):
        sign = r.get("measurement_sign") or ""
        meas = f"{sign}{value} {r.get('measurement_unit') or '(no unit)'}".strip()
    if call and meas:
        return f"{call} ({meas})"
    return call or meas or "no call and no measurement"


def features(genome_id, gene=None, annotation="PATRIC"):
    """Genome features from one annotation source, each checked to belong to the genome."""
    gid(genome_id)
    terms = [f"eq(genome_id,{q(genome_id)})", f"eq(annotation,{q(annotation)})"]
    if gene is not None:
        terms.append(f"eq(gene,{q(gene)})")
    recs = fetch_all("genome_feature", f"and({','.join(terms)})",
                     ["feature_id", "patric_id", "genome_id", "annotation", "refseq_locus_tag", "gene",
                      "product", "feature_type", "accession", "start", "end", "strand"],
                     "feature_id")
    for r in recs:
        if r.get("genome_id") != genome_id or r.get("annotation") != annotation:
            raise BVBRCError(f"feature {r['feature_id']}: genome {r.get('genome_id')}, annotation {r.get('annotation')!r}")
        pid = r.get("patric_id")
        if pid and not pid.startswith(f"fig|{r['genome_id']}."):
            raise BVBRCError(f"feature {r['feature_id']}: patric_id {pid} is not in genome {r['genome_id']}")
        if gene is not None and r.get("gene") != gene:
            raise BVBRCError(f"feature {r['feature_id']} is gene {r.get('gene')!r}, not {gene!r}")
    return recs


def specialty_genes(genome_id, prop):
    """Specialty-gene hits (e.g. property 'Antibiotic Resistance') with source and evidence kept."""
    gid(genome_id)
    recs = fetch_all("sp_gene", f"and(eq(genome_id,{q(genome_id)}),eq(property,{q(prop)}))",
                     ["id", "genome_id", "patric_id", "gene", "product", "property", "source",
                      "source_id", "evidence", "identity", "query_coverage", "subject_coverage"],
                     "id")
    for r in recs:
        if r.get("genome_id") != genome_id or r.get("property") != prop:
            raise BVBRCError(f"sp_gene {r['id']}: wrong genome or property")
        pid = r.get("patric_id")
        if pid and not pid.startswith(f"fig|{genome_id}."):
            raise BVBRCError(f"sp_gene {r['id']}: patric_id {pid} is not in genome {genome_id}")
    return recs


def _parse_fasta(text, genome_id):
    """Strict FASTA: starts with '>', headers only at line starts; returns [(accession, seq)]."""
    text = text.replace("\r\n", "\n")
    if not text.startswith(">"):
        raise BVBRCError(f"{genome_id}: FASTA does not start with a header")
    out = []
    for rec in ("\n" + text).split("\n>")[1:]:
        head, _, seq = rec.partition("\n")
        acc = head.split()[0].removeprefix("accn|") if head.split() else ""
        seq = seq.replace("\n", "")
        if not acc or not re.fullmatch(r"[A-Za-z*-]*", seq):
            raise BVBRCError(f"{genome_id}: malformed FASTA record {acc!r}")
        out.append((acc, seq))
    return out


def fasta(genome_id, path):
    """Download a genome's contigs as FASTA, paged and verified against the contig records."""
    g = genome(genome_id)
    contigs = fetch_all("genome_sequence", f"eq(genome_id,{q(genome_id)})",
                        ["sequence_id", "accession", "length", "genome_id"], "sequence_id")
    if any(c.get("genome_id") != genome_id for c in contigs):
        raise BVBRCError(f"{genome_id}: a contig record belongs to another genome")
    want = {c["accession"]: int(c["length"]) for c in contigs}
    if len(want) != len(contigs) or len(want) != int(g["contigs"]) or sum(want.values()) != int(g["genome_length"]):
        raise BVBRCError(f"{genome_id}: contig records do not match the genome's contigs and length")
    records, offset, since = [], 0, snapshot()
    while True:
        url = (f"{API}/genome_sequence/?and(eq(genome_id,{q(genome_id)}),lt(date_modified,{since}))&sort(+sequence_id)"
               f"&limit({FASTA_PAGE},{offset})")
        status, headers, body = _open(url, accept="application/dna+fasta")
        try:
            part = _parse_fasta(body.decode("ascii"), genome_id) if body else []
        except UnicodeDecodeError:
            raise BVBRCError(f"{genome_id}: FASTA is not ASCII") from None
        end, total = _range(headers, url, offset, len(part), FASTA_PAGE)
        records += part
        if end >= total:
            break
        offset = end
    got = {}
    for acc, seq in records:
        if acc in got:
            raise BVBRCError(f"{genome_id}: contig {acc} appears twice")
        got[acc] = len(seq)
    if got != want:
        raise BVBRCError(f"{genome_id}: FASTA has {len(got)} contigs that do not match the {len(want)} records")
    d = os.path.dirname(os.path.abspath(path)) or "."
    fd, tmp = tempfile.mkstemp(dir=d, suffix=".part")
    try:
        with os.fdopen(fd, "w") as f:
            for acc, seq in records:
                f.write(f">{acc}\n")
                for i in range(0, len(seq), 80):
                    f.write(seq[i:i + 80] + "\n")
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    return {"contigs": len(got), "bases": sum(got.values())}
PYEOF
python3 -c "import bvbrc; print('bvbrc.py ready')"
```

A genome, one gene, and its phenotypes with the evidence named on every line:

```python
import bvbrc

g = bvbrc.genome("511145.12")
print(g["genome_id"], g["genome_name"], "|", g["genome_status"], g["genome_length"], "bp |", g["assembly_accession"])

for f in bvbrc.features("511145.12", gene="gyrA"):
    print(" ", f["patric_id"], f["refseq_locus_tag"], f["accession"], f["start"], f["end"], f["strand"], "|", f["product"])

for r in bvbrc.amr(genome_id="511145.12", antibiotic="ciprofloxacin"):
    print("  predicted:", r.get("computational_method"), r.get("computational_method_version"), "|",
          bvbrc.result(r), "|", r.get("computational_method_performance"))

for r in bvbrc.amr(genome_id="562.56783", evidence="Laboratory Method")[:3]:
    print("  measured: ", r["genome_id"], r["antibiotic"], bvbrc.result(r), "|",
          r.get("laboratory_typing_method"), r.get("testing_standard"), "| PMID", r.get("pmid"))
```

Printed on 2026-12-13:

```text
511145.12 Escherichia coli str. K-12 substr. MG1655 | Complete 4639675 bp | GCA_000005845.2
  fig|511145.12.peg.2320 b2231 NC_000913 2334815 2337442 - | DNA gyrase subunit A (EC 5.99.1.3)
  predicted: MIC XGBoost Model 202503101 | 0.25 mg/L | W1 score: 0.95, CI[0.93, 0.97]
  predicted: SIR XGBoost Model 202503101 | Susceptible | F1 score: 0.98, CI[0.97, 0.98]
  measured:  562.56783 colistin Susceptible | Disk diffusion EUCAST | PMID [30092762]
  measured:  562.56783 cefoxitin Resistant | Disk diffusion EUCAST | PMID [30092762]
  measured:  562.56783 ampicillin Resistant | Disk diffusion EUCAST | PMID [30092762]
```

Record order within a genome follows the record UUID, so which three laboratory rows print
first can change between releases. K-12 has no laboratory AMR records — its phenotypes are all
model predictions, which is exactly the distinction to keep.

Resistance genes by source, and the AMR phenotypes of one antibiotic across every genome
(79,115 laboratory ciprofloxacin records on 2026-12-13, fetched in four pages):

```python
import collections, bvbrc

hits = bvbrc.specialty_genes("511145.12", "Antibiotic Resistance")
print(len(hits), collections.Counter(h["source"] for h in hits))
for h in hits:
    if h["gene"] == "acrB":
        print(" ", h["patric_id"], h["gene"], h["source"], h.get("source_id"), "|", h.get("evidence"),
              "| identity", h.get("identity"), "coverage", h.get("query_coverage"))

cip = bvbrc.amr(antibiotic="ciprofloxacin", evidence="Laboratory Method")
kind = lambda r: r.get("resistant_phenotype") or (f'measurement in {r.get("measurement_unit") or "no unit"}' if r.get("measurement_value") else "neither")
print(len(cip), collections.Counter(kind(r) for r in cip).most_common(6))
```

Printed on 2026-12-13:

```text
207 Counter({'CARD': 132, 'PATRIC': 74, 'NDARO': 1})
  fig|511145.12.peg.480 acrB PATRIC  | K-mer Search | identity None coverage None
  fig|511145.12.peg.480 acrB CARD 1104 | RGI: protein homolog model | identity 100 coverage 100
  fig|511145.12.peg.480 acrB CARD ABG77966.1 | BLAT | identity 92 coverage 99
79115 [('measurement in mg/L', 34751), ('Susceptible', 24348), ('Resistant', 17661), ('Intermediate', 1274), ('Nonsusceptible', 980), ('measurement in no unit', 79)]
```

A CARD hit appears once per evidence method (BLAT against a CARD protein, and CARD's own
RGI model), so count genes, not rows, when you want "how many resistance genes". PATRIC's own
hits come from a k-mer search and carry no identity or coverage, and their `source_id` is
empty. A record counted as a measurement carries no S/I/R call; don't read it as susceptible
or resistant without the breakpoints of its testing standard.

## Get the files

The genome FASTA comes from the same API (`Accept: application/dna+fasta`). The helper
checks it against the contig records — every accession present once, each length matching,
the total equal to `genome_length` — writes it to a temporary file and renames it into place
only then:

```python
import bvbrc
print(bvbrc.fasta("511145.12", "511145.12.fna"))
```

Printed on 2026-12-13:

```text
{'contigs': 1, 'bases': 4639675}
```

The two last entries in `datasets:` are there for the nightly probe: one is the second page
(records 25,000 onwards) of the cross-genome query above, the other asks for FASTA through
`http_accept=application/dna+fasta`, so the probe, which sends `Accept: */*`, gets the FASTA
response rather than the JSON record.

Bulk copies of every genome's FASTA, GFF and feature tables are on BV-BRC's FTP server
(`ftp://ftp.bvbrc.org/genomes/<genome_id>/`). It speaks FTP rather than HTTPS, so it isn't
declared as a dataset here; for one genome the API route above is simpler and verified.

## Try it

**Data:** live BV-BRC Data API: E. coli K-12 MG1655 (`511145.12`), a laboratory-phenotyped
E. coli isolate (`562.56783`, PMID 30092762), and an id that doesn't exist; then stubbed
responses for the failure shapes. **Run:** the block writes its own copy of the helper in a
fresh directory. **Expect:** `all checks passed`; the invariants hold across releases, and the
dated counts are observed values (a change there is drift to investigate, not a failure).

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > bvbrc.py <<'PYEOF'
"""BV-BRC Data API client: one request function, a pager, five lookups. Standard library only."""
import http.client, json, os, re, socket, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://www.bv-brc.org/api"
UA = "heurekaskills-bv-brc/1.0 (+https://heurekaskills.com/bv-brc/)"  # urllib's default UA gets 403
PAGE = 25000                                   # the server's per-request cap; it truncates silently
FASTA_PAGE = PAGE                              # contigs per FASTA request
EVIDENCE = {"Laboratory Method", "Computational Method"}
GENOME_ID = re.compile(r"^\d+\.\d+$")          # <taxon_id>.<n>, a string
_RANGE = re.compile(r"^items (\d+)-(\d+)/(\d+)$")


class NotFound(Exception):
    """A well-formed answer with zero records for an exact identifier."""


class BVBRCError(Exception):
    """The request failed or the answer was malformed. Never means 'none found'."""


def gid(genome_id):
    """Check a genome id's documented form before it reaches a query."""
    if not isinstance(genome_id, str) or not GENOME_ID.fullmatch(genome_id):
        raise ValueError(f"genome id must look like '511145.12', got {genome_id!r}")
    return genome_id


def q(value):
    """Quote an RQL value: escape backslash and double quote, wrap in quotes, URL-encode.

    Unquoted values containing a space silently match nothing. BV-BRC's parser rejects
    parentheses inside a value however they are escaped, so those are refused here.
    """
    if not isinstance(value, str) or not value:
        raise ValueError(f"RQL value must be a non-empty string, got {value!r}")
    if "(" in value or ")" in value:
        raise ValueError(f"BV-BRC's RQL cannot match a value containing parentheses: {value!r}")
    return urllib.parse.quote('"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"', safe="")


def _open(url, accept="application/json", tries=4):
    req = urllib.request.Request(url, headers={"Accept": accept, "User-Agent": UA})
    for i in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.status, dict(r.headers), r.read()
        except urllib.error.HTTPError as e:
            try:
                body = e.read()[:300]
            except (OSError, http.client.HTTPException):
                body = b""
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 ** i)
                continue
            raise BVBRCError(f"HTTP {e.code} for {url}: {body!r}") from None
        except (urllib.error.URLError, socket.timeout, OSError, http.client.HTTPException) as e:
            if i < tries - 1:
                time.sleep(2 ** i)
                continue
            raise BVBRCError(f"request failed for {url}: {e}") from None


def _range(headers, url, offset, n, limit):
    """Parse Content-Range and check it against the rows actually returned."""
    cr = {k.lower(): v for k, v in headers.items()}.get("content-range", "")
    m = _RANGE.match(cr.strip())
    if not m:
        raise BVBRCError(f"missing or malformed Content-Range {cr!r} for {url}")
    start, end, total = map(int, m.groups())
    problems = [why for bad, why in (
        (start != offset or end - start != n, f"range does not match the {n} rows returned at offset {offset}"),
        (end > total, "range ends past the total"),
        (n > limit, f"more rows than the limit {limit}"),
        (end < total and n != limit, "a short page before the end"),
    ) if bad]
    if problems:
        raise BVBRCError(f"Content-Range {cr!r}: {problems[0]}")
    return end, total


def page(collection, rql, select, sort, offset=0, limit=None):
    """One page: (records, end, total), with the Content-Range checked against the body."""
    limit = PAGE if limit is None else limit
    url = f"{API}/{collection}/?{rql}&select({','.join(select)})&sort({sort})&limit({limit},{offset})"
    status, headers, body = _open(url)
    if status != 200:
        raise BVBRCError(f"HTTP {status} for {url}")
    try:
        recs = json.loads(body)
    except ValueError:
        raise BVBRCError(f"non-JSON body for {url}: {body[:120]!r}") from None
    if not isinstance(recs, list) or not all(isinstance(r, dict) for r in recs):
        raise BVBRCError(f"expected a JSON list of records for {url}")
    end, total = _range(headers, url, offset, len(recs), limit)
    return recs, end, total


def snapshot():
    """Now, as an RQL date value: records modified after it are left out of every page."""
    return q(time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime()))


def fetch_all(collection, rql, select, key):
    """Every record matching rql, paged by the server's 25,000 cap and checked complete.

    Every page carries the same `lt(date_modified, <start>)` filter, so a record added or
    changed during the run is left out of all pages alike, and one that changes after it was
    counted moves the total, which is refused. Pages are sorted by `key` (which must identify a
    record), and the keys must rise strictly across every page boundary. At the end the first
    page is asked for again: if the total or the first key moved, the result is refused.
    """
    if key not in select:
        raise ValueError(f"key {key!r} must be selected")
    rql = f"and({rql},lt(date_modified,{snapshot()}))"
    sort = f"+{key}"
    out, last, total0, offset = [], None, None, 0
    while True:
        recs, end, total = page(collection, rql, select, sort, offset)
        if total0 is None:
            total0 = total
        elif total != total0:
            raise BVBRCError(f"{collection}: total changed from {total0} to {total} while paging")
        for r in recs:
            k = r.get(key)
            if not isinstance(k, str) or not k:
                raise BVBRCError(f"{collection}: record without a string {key}")
            if last is not None and not k > last:
                raise BVBRCError(f"{collection}: {key} {k!r} does not follow {last!r} under sort({sort})")
            last = k
            out.append(r)
        if end >= total:
            break
        offset = end
    # Contiguous ranges that stop at the total mean len(out) == total0 by construction.
    if out:
        again, _, total = page(collection, rql, [key], sort, 0, 1)
        if total != total0 or not again or again[0].get(key) != out[0][key]:
            raise BVBRCError(f"{collection}: the index changed while paging; retry")
    return out


def genome(genome_id):
    """The genome record. NotFound only for a well-formed empty answer; the id must match."""
    gid(genome_id)
    recs = fetch_all("genome", f"eq(genome_id,{q(genome_id)})",
                     ["genome_id", "genome_name", "taxon_id", "genome_status", "genome_length",
                      "contigs", "assembly_accession", "genome_quality", "owner", "public"],
                     "genome_id")
    if not recs:
        raise NotFound(f"genome {genome_id}")
    if len(recs) != 1 or recs[0]["genome_id"] != genome_id:
        raise BVBRCError(f"genome {genome_id}: expected exactly that record, got {[r['genome_id'] for r in recs]}")
    return recs[0]


def amr(genome_id=None, antibiotic=None, evidence=None):
    """AMR records with their evidence kept apart, never merged.

    Laboratory records carry a typing method and testing standard; computational ones carry the
    model, its version and its stated performance. Free-text fields are returned as written.
    """
    if evidence is not None and evidence not in EVIDENCE:
        raise ValueError(f"evidence must be one of {sorted(EVIDENCE)}")
    if genome_id is not None:
        gid(genome_id)
    terms = [f"eq({f},{q(v)})" for f, v in (("genome_id", genome_id), ("antibiotic", antibiotic),
                                              ("evidence", evidence)) if v is not None]
    if not terms:
        raise ValueError("give at least one of genome_id, antibiotic, evidence")
    rql = terms[0] if len(terms) == 1 else f"and({','.join(terms)})"
    recs = fetch_all("genome_amr", rql,
                     ["id", "genome_id", "genome_name", "antibiotic", "evidence", "resistant_phenotype",
                      "measurement", "measurement_sign", "measurement_value", "measurement_unit",
                      "laboratory_typing_method", "testing_standard", "testing_standard_year",
                      "computational_method", "computational_method_version",
                      "computational_method_performance", "pmid"],
                     "id")
    for r in recs:
        if r.get("evidence") not in EVIDENCE:
            raise BVBRCError(f"AMR record {r['id']}: unexpected evidence {r.get('evidence')!r}")
        for f, v in (("genome_id", genome_id), ("antibiotic", antibiotic), ("evidence", evidence)):
            if v is not None and r.get(f) != v:
                raise BVBRCError(f"AMR record {r['id']}: {f} is {r.get(f)!r}, not {v!r}")
    return recs


def result(r):
    """What an AMR record says, in its own terms: the S/I/R call, the measurement, or both."""
    call = r.get("resistant_phenotype") or None
    value = r.get("measurement_value")
    meas = None
    if value not in (None, ""):
        sign = r.get("measurement_sign") or ""
        meas = f"{sign}{value} {r.get('measurement_unit') or '(no unit)'}".strip()
    if call and meas:
        return f"{call} ({meas})"
    return call or meas or "no call and no measurement"


def features(genome_id, gene=None, annotation="PATRIC"):
    """Genome features from one annotation source, each checked to belong to the genome."""
    gid(genome_id)
    terms = [f"eq(genome_id,{q(genome_id)})", f"eq(annotation,{q(annotation)})"]
    if gene is not None:
        terms.append(f"eq(gene,{q(gene)})")
    recs = fetch_all("genome_feature", f"and({','.join(terms)})",
                     ["feature_id", "patric_id", "genome_id", "annotation", "refseq_locus_tag", "gene",
                      "product", "feature_type", "accession", "start", "end", "strand"],
                     "feature_id")
    for r in recs:
        if r.get("genome_id") != genome_id or r.get("annotation") != annotation:
            raise BVBRCError(f"feature {r['feature_id']}: genome {r.get('genome_id')}, annotation {r.get('annotation')!r}")
        pid = r.get("patric_id")
        if pid and not pid.startswith(f"fig|{r['genome_id']}."):
            raise BVBRCError(f"feature {r['feature_id']}: patric_id {pid} is not in genome {r['genome_id']}")
        if gene is not None and r.get("gene") != gene:
            raise BVBRCError(f"feature {r['feature_id']} is gene {r.get('gene')!r}, not {gene!r}")
    return recs


def specialty_genes(genome_id, prop):
    """Specialty-gene hits (e.g. property 'Antibiotic Resistance') with source and evidence kept."""
    gid(genome_id)
    recs = fetch_all("sp_gene", f"and(eq(genome_id,{q(genome_id)}),eq(property,{q(prop)}))",
                     ["id", "genome_id", "patric_id", "gene", "product", "property", "source",
                      "source_id", "evidence", "identity", "query_coverage", "subject_coverage"],
                     "id")
    for r in recs:
        if r.get("genome_id") != genome_id or r.get("property") != prop:
            raise BVBRCError(f"sp_gene {r['id']}: wrong genome or property")
        pid = r.get("patric_id")
        if pid and not pid.startswith(f"fig|{genome_id}."):
            raise BVBRCError(f"sp_gene {r['id']}: patric_id {pid} is not in genome {genome_id}")
    return recs


def _parse_fasta(text, genome_id):
    """Strict FASTA: starts with '>', headers only at line starts; returns [(accession, seq)]."""
    text = text.replace("\r\n", "\n")
    if not text.startswith(">"):
        raise BVBRCError(f"{genome_id}: FASTA does not start with a header")
    out = []
    for rec in ("\n" + text).split("\n>")[1:]:
        head, _, seq = rec.partition("\n")
        acc = head.split()[0].removeprefix("accn|") if head.split() else ""
        seq = seq.replace("\n", "")
        if not acc or not re.fullmatch(r"[A-Za-z*-]*", seq):
            raise BVBRCError(f"{genome_id}: malformed FASTA record {acc!r}")
        out.append((acc, seq))
    return out


def fasta(genome_id, path):
    """Download a genome's contigs as FASTA, paged and verified against the contig records."""
    g = genome(genome_id)
    contigs = fetch_all("genome_sequence", f"eq(genome_id,{q(genome_id)})",
                        ["sequence_id", "accession", "length", "genome_id"], "sequence_id")
    if any(c.get("genome_id") != genome_id for c in contigs):
        raise BVBRCError(f"{genome_id}: a contig record belongs to another genome")
    want = {c["accession"]: int(c["length"]) for c in contigs}
    if len(want) != len(contigs) or len(want) != int(g["contigs"]) or sum(want.values()) != int(g["genome_length"]):
        raise BVBRCError(f"{genome_id}: contig records do not match the genome's contigs and length")
    records, offset, since = [], 0, snapshot()
    while True:
        url = (f"{API}/genome_sequence/?and(eq(genome_id,{q(genome_id)}),lt(date_modified,{since}))&sort(+sequence_id)"
               f"&limit({FASTA_PAGE},{offset})")
        status, headers, body = _open(url, accept="application/dna+fasta")
        try:
            part = _parse_fasta(body.decode("ascii"), genome_id) if body else []
        except UnicodeDecodeError:
            raise BVBRCError(f"{genome_id}: FASTA is not ASCII") from None
        end, total = _range(headers, url, offset, len(part), FASTA_PAGE)
        records += part
        if end >= total:
            break
        offset = end
    got = {}
    for acc, seq in records:
        if acc in got:
            raise BVBRCError(f"{genome_id}: contig {acc} appears twice")
        got[acc] = len(seq)
    if got != want:
        raise BVBRCError(f"{genome_id}: FASTA has {len(got)} contigs that do not match the {len(want)} records")
    d = os.path.dirname(os.path.abspath(path)) or "."
    fd, tmp = tempfile.mkstemp(dir=d, suffix=".part")
    try:
        with os.fdopen(fd, "w") as f:
            for acc, seq in records:
                f.write(f">{acc}\n")
                for i in range(0, len(seq), 80):
                    f.write(seq[i:i + 80] + "\n")
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    return {"contigs": len(got), "bases": sum(got.values())}
PYEOF
python3 - <<'EOF'
import collections, os, urllib.parse, bvbrc

ok = lambda m: print("ok  ", m)
def refuses(exc, fn, label, why=None):
    try:
        fn()
    except exc as e:
        if why and why not in str(e):
            raise SystemExit(f"{label}: raised for the wrong reason: {e}")
        return
    except Exception as e:
        raise SystemExit(f"{label}: raised {type(e).__name__} instead of {exc.__name__}: {e}")
    raise SystemExit(f"{label}: was accepted")

# Live: exact identity, not "something came back".
g = bvbrc.genome("511145.12")
if (g["genome_id"], g["taxon_id"], g["genome_length"], g["contigs"], g["assembly_accession"]) != ("511145.12", 511145, 4639675, 1, "GCA_000005845.2"):
    raise SystemExit(f"K-12 genome record changed: {g}")
ok("genome 511145.12 is K-12 MG1655, 1 contig, 4,639,675 bp, GCA_000005845.2")

gyra = bvbrc.features("511145.12", gene="gyrA")
if [(f["patric_id"], f["refseq_locus_tag"], f["strand"], f["annotation"]) for f in gyra] != [("fig|511145.12.peg.2320", "b2231", "-", "PATRIC")]:
    raise SystemExit(f"gyrA lookup changed: {gyra}")
ok("gyrA is fig|511145.12.peg.2320 (b2231, minus strand, PATRIC annotation)")

refuses(bvbrc.NotFound, lambda: bvbrc.genome("0000.0"), "an unknown genome id")
for bad in (None, "", " 511145.12", "511145.12\n", "511145"):
    refuses(ValueError, lambda bad=bad: bvbrc.genome(bad), f"genome id {bad!r}")
ok("an unknown genome id is NotFound; None, empty, padded and malformed ids are ValueError")

# Evidence stays separate, every record names its method, and a measurement is not a call.
k12 = bvbrc.amr(genome_id="511145.12")
if not k12 or {r["evidence"] for r in k12} != {"Computational Method"} or not all(r.get("computational_method") for r in k12):
    raise SystemExit("K-12 AMR records should all be model predictions naming their model")
lab = bvbrc.amr(genome_id="562.56783", evidence="Laboratory Method")
cip = [r for r in lab if r["antibiotic"] == "ciprofloxacin"]
if len(cip) != 1 or (bvbrc.result(cip[0]), cip[0].get("laboratory_typing_method"), cip[0].get("testing_standard")) != ("Resistant", "Disk diffusion", "EUCAST"):
    raise SystemExit(f"562.56783 ciprofloxacin laboratory record changed: {cip}")
mic = [r for r in k12 if r["antibiotic"] == "ciprofloxacin" and r.get("measurement_value")]
if [bvbrc.result(r) for r in mic] != ["0.25 mg/L"]:
    raise SystemExit(f"K-12 predicted ciprofloxacin MIC changed: {[bvbrc.result(r) for r in mic]}")
for rec, want in (({"measurement_sign": "<=", "measurement_value": "0.25", "measurement_unit": "mg/L"}, "<=0.25 mg/L"),
                  ({"measurement_value": "18", "measurement_unit": "mm"}, "18 mm"),
                  ({"resistant_phenotype": "Resistant", "measurement_sign": ">", "measurement_value": "4", "measurement_unit": "mg/L"}, "Resistant (>4 mg/L)"),
                  ({}, "no call and no measurement")):
    if bvbrc.result(rec) != want:
        raise SystemExit(f"result({rec}) gave {bvbrc.result(rec)!r}, want {want!r}")
ok(f"evidence kept apart (K-12: {len(k12)} predicted records); 562.56783 ciprofloxacin measured Resistant by EUCAST disk diffusion; measurements keep sign and unit")

# Quoting: vary only the property filter, and check the filter is honoured in the rows.
hits = bvbrc.specialty_genes("511145.12", "Antibiotic Resistance")
if not hits or any(h["property"] != "Antibiotic Resistance" for h in hits):
    raise SystemExit("specialty-gene rows ignored the property filter")
genes = {h["gene"] for h in hits if h["source"] == "CARD"}
if not {"acrB", "tolC", "marA", "emrE"} <= genes:
    raise SystemExit(f"K-12 CARD hits lost known efflux genes: {sorted(genes)[:10]}")
G = bvbrc.q("511145.12")
_, _, quoted = bvbrc.page("sp_gene", f"and(eq(genome_id,{G}),eq(property,{bvbrc.q('Antibiotic Resistance')}))", ["id"], "+id", 0, 1)
_, _, unquoted = bvbrc.page("sp_gene", f"and(eq(genome_id,{G}),eq(property,Antibiotic%20Resistance))", ["id"], "+id", 0, 1)
if quoted != len(hits) or unquoted != 0:
    raise SystemExit(f"quoting check: quoted {quoted}, unquoted {unquoted}, collected {len(hits)}")
if urllib.parse.unquote(bvbrc.q('A"B\\')) != '"A\\"B\\\\"':
    raise SystemExit(f"q() does not escape quotes and backslashes: {urllib.parse.unquote(bvbrc.q(chr(65)))}")
refuses(ValueError, lambda: bvbrc.q("DNA gyrase subunit A (EC 5.99.1.3)"), "a value with parentheses")
ok(f"{len(hits)} resistance-gene hits quoted, 0 unquoted (only the property filter differs); quotes and backslashes escaped; parentheses refused")

# Paging past the 25,000 cap, checked complete, strictly ascending, re-read at the end.
big = bvbrc.amr(antibiotic="ciprofloxacin", evidence="Laboratory Method")
ids = [r["id"] for r in big]
if len(big) <= bvbrc.PAGE or ids != sorted(set(ids)) or {r["evidence"] for r in big} != {"Laboratory Method"}:
    raise SystemExit(f"paging check: {len(big)} records")
_, _, before2020 = bvbrc.page("genome_amr", f"and(eq(antibiotic,{bvbrc.q('ciprofloxacin')}),eq(evidence,{bvbrc.q('Laboratory Method')}),lt(date_modified,{bvbrc.q('2020-01-01T00:00:00.000Z')}))", ["id"], "+id", 0, 1)
if not 0 < before2020 < len(big):
    raise SystemExit(f"the date_modified snapshot filter has no effect: {before2020} before 2020 vs {len(big)} now")
ok(f"paged {len(big)} laboratory ciprofloxacin records past the 25,000 cap, keys strictly ascending, all laboratory; snapshot filter live ({before2020} modified before 2020)")

# Download verified against the contig records.
info = bvbrc.fasta("511145.12", "k12.fna")
if info != {"contigs": 1, "bases": 4639675} or not open("k12.fna").read(200).startswith(">NC_000913\nagcttttcatt"):
    raise SystemExit(f"FASTA check failed: {info}")
if [f for f in os.listdir(".") if f.endswith(".part")]:
    raise SystemExit("a temporary download was left behind")
ok("FASTA verified: 1 contig, 4,639,675 bases, renamed into place")

# Stubbed failure shapes. Each must raise BVBRCError (never come back as data or NotFound).
real, real_page = bvbrc._open, bvbrc.PAGE
def route(*routes):
    def fake(url, accept="application/json", tries=4):
        for frag, resp in routes:
            if frag in url:
                return resp
        raise SystemExit(f"stub: unrouted url {url}")
    bvbrc._open = fake
def cr(a, b, t):
    return {"Content-Range": f"items {a}-{b}/{t}"}
n = 0
def expect(fn, label, why=None):
    global n
    refuses(bvbrc.BVBRCError, fn, label, why); n += 1

K = "eq(genome_id,%22511145.12%22)"
for label, resp, why in (("missing Content-Range", (200, {}, b"[]"), "Content-Range"),
                         ("non-JSON body", (200, cr(0, 0, 0), b"<html>maintenance</html>"), "non-JSON"),
                         ("object instead of list", (200, cr(0, 1, 1), b'{"genome_id":"511145.12"}'), "list of records"),
                         ("record without key", (200, cr(0, 1, 1), b'[{"genome_name":"x"}]'), "without a string"),
                         ("range claiming more rows than the body", (200, cr(0, 2, 2), b'[{"genome_id":"511145.12"}]'), "does not match"),
                         ("range with end past total", (200, cr(0, 1, 0), b'[{"genome_id":"511145.12"}]'), "past the total"),
                         ("short page before the end", (200, cr(0, 1, 2), b'[{"genome_id":"511145.12"}]'), "short page"),
                         ("foreign genome", (200, cr(0, 1, 1), b'[{"genome_id":"511145.1"}]'), "expected exactly")):
    route((K, resp))
    expect(lambda: bvbrc.genome("511145.12"), label, why)
route(("x", (200, cr(0, 2, 5), b'[{"id":"a"},{"id":"b"}]')))
expect(lambda: bvbrc.page("genome_amr", "x", ["id"], "+id", 0, 1), "more rows than the limit", "more rows than the limit")

# Paging stubs, with the page size shrunk to one row so a boundary is crossed.
bvbrc.PAGE = 1
FEAT = lambda fid: ('[{"feature_id":"%s","genome_id":"9.9","annotation":"PATRIC"}]' % fid).encode()
AGAIN = "select(feature_id)&sort"          # the final re-read selects only the key
route((AGAIN, (200, cr(0, 1, 2), FEAT("f2"))), ("limit(1,0)", (200, cr(0, 1, 2), FEAT("f2"))),
      ("limit(1,1)", (200, cr(1, 2, 2), FEAT("f1"))))
expect(lambda: bvbrc.features("9.9"), "keys descending across a page boundary", "does not follow")
route((AGAIN, (200, cr(0, 1, 2), FEAT("f1"))), ("limit(1,0)", (200, cr(0, 1, 2), FEAT("f2"))),
      ("limit(1,1)", (200, cr(1, 2, 2), FEAT("f4"))))
expect(lambda: bvbrc.features("9.9"), "index changed while paging", "index changed")
route((AGAIN, (200, cr(0, 1, 3), FEAT("f1"))), ("limit(1,0)", (200, cr(0, 1, 2), FEAT("f1"))),
      ("limit(1,1)", (200, cr(1, 2, 3), FEAT("f2"))))
expect(lambda: bvbrc.features("9.9"), "total changed while paging", "total changed")
route((AGAIN, (200, cr(0, 1, 2), FEAT("f1"))), ("limit(1,0)", (200, cr(0, 1, 2), FEAT("f1"))),
      ("limit(1,1)", (200, cr(1, 1, 2), b"[]")))
expect(lambda: bvbrc.features("9.9"), "a collection that stopped short", "short page")
bvbrc.PAGE = real_page
for label, body in (("feature from another genome", b'[{"feature_id":"f1","genome_id":"8.8","annotation":"PATRIC"}]'),
                    ("RefSeq row in a PATRIC lookup", b'[{"feature_id":"f1","genome_id":"9.9","annotation":"RefSeq"}]'),
                    ("patric_id from another genome", b'[{"feature_id":"f1","genome_id":"9.9","annotation":"PATRIC","patric_id":"fig|8.8.peg.1"}]')):
    route(("genome_feature", (200, cr(0, 1, 1), body)))
    expect(lambda: bvbrc.features("9.9"), label)
route(("sp_gene", (200, cr(0, 1, 1), b'[{"id":"s1","genome_id":"9.9","property":"Antibiotic Resistance","patric_id":"fig|8.8.peg.1"}]')))
expect(lambda: bvbrc.specialty_genes("9.9", "Antibiotic Resistance"), "specialty hit with a foreign patric_id")
route(("genome_amr", (200, cr(0, 1, 1), b'[{"id":"u1","genome_id":"9.9","antibiotic":"ciprofloxacin","evidence":"Computational Method"}]')))
expect(lambda: bvbrc.amr(genome_id="9.9", evidence="Laboratory Method"), "computational row in a laboratory query")
route(("genome_amr", (200, cr(0, 1, 1), b'[{"id":"u1","genome_id":"9.9","antibiotic":"ciprofloxacin","evidence":"Manual"}]')))
expect(lambda: bvbrc.amr(genome_id="9.9"), "unknown evidence type")

GEN = ("genome/?and(eq(genome_id,%229.9%22)", (200, cr(0, 1, 1), b'[{"genome_id":"9.9","genome_length":12,"contigs":2}]'))
META = ("select(sequence_id,accession", (200, cr(0, 2, 2), b'[{"sequence_id":"c1","accession":"c1","length":8,"genome_id":"9.9"},{"sequence_id":"c2","accession":"c2","length":4,"genome_id":"9.9"}]'))
META1 = ("select(sequence_id)&sort", (200, cr(0, 1, 2), b'[{"sequence_id":"c1"}]'))
for label, body in (("garbage before the first header", b"junk\n>accn|c1\nACGTACGT\n>accn|c2\nACGT\n"),
                    ("a header inside a sequence line", b">accn|c1\nACGT>accn|c2\nACGT\n"),
                    ("an inline > in a sequence", b">accn|c1\nACGT>CGT\n>accn|c2\nACGT\n"),
                    ("a FASTA shorter than its records", b">accn|c1\nACGTACG\n>accn|c2\nACGT\n")):
    route(META1, META, GEN, ("sort(+sequence_id)&limit", (200, cr(0, 2, 2), body)))
    expect(lambda: bvbrc.fasta("9.9", "stub.fna"), label)
route(META1, ("select(sequence_id,accession", (200, cr(0, 2, 2), b'[{"sequence_id":"c1","accession":"c1","length":8,"genome_id":"8.8"},{"sequence_id":"c2","accession":"c2","length":4,"genome_id":"9.9"}]')), GEN)
expect(lambda: bvbrc.fasta("9.9", "stub.fna"), "contig metadata from another genome")
if os.path.exists("stub.fna") or [f for f in os.listdir(".") if f.endswith(".part")]:
    raise SystemExit("a refused download left a file behind")

# Every page, and every FASTA request, carries the same date_modified snapshot.
seen = []
def recorder(url, accept="application/json", tries=4):
    seen.append(url)
    if "sort(+sequence_id)&limit" in url and "select(" not in url:
        return (200, cr(0, 2, 2), b">accn|c1\nACGTACGT\n>accn|c2\nACGT\n")
    for frag, resp in (META1, META, GEN):
        if frag in url:
            return resp
    raise SystemExit(f"stub: unrouted url {url}")
bvbrc._open = recorder
bvbrc.fasta("9.9", "snap.fna")
stamps = {u.split("lt(date_modified,")[1].split(")")[0] for u in seen if "lt(date_modified," in u}
if len(seen) < 4 or any("lt(date_modified," not in u for u in seen) or len(stamps) > 2:
    raise SystemExit(f"not every request carried the snapshot filter: {seen}")
ok("every page and FASTA request carries a lt(date_modified, start) snapshot")

# Valid shapes that must be accepted: CRLF line endings, and a FASTA paged one contig at a time.
route(META1, META, GEN, ("sort(+sequence_id)&limit", (200, cr(0, 2, 2), b">accn|c1\r\nACGTACGT\r\n>accn|c2\r\nACGT\r\n")))
if bvbrc.fasta("9.9", "crlf.fna") != {"contigs": 2, "bases": 12}:
    raise SystemExit("CRLF FASTA was not read correctly")
bvbrc.FASTA_PAGE = 1
route(META1, META, GEN, ("sort(+sequence_id)&limit(1,0)", (200, cr(0, 1, 2), b">accn|c1\nACGTACGT\n")),
      ("sort(+sequence_id)&limit(1,1)", (200, cr(1, 2, 2), b">accn|c2\nACGT\n")))
if bvbrc.fasta("9.9", "paged.fna") != {"contigs": 2, "bases": 12} or open("paged.fna").read() != ">c1\nACGTACGT\n>c2\nACGT\n":
    raise SystemExit("a FASTA paged past the cap was not assembled correctly")
bvbrc.FASTA_PAGE, bvbrc._open = real_page, real
ok(f"{n} malformed answers raise BVBRCError; CRLF and a paged FASTA are accepted")

print(f"observed 2026-12-13: K-12 {len(k12)} predicted AMR records, {len(hits)} resistance-gene hits; {len(big)} lab ciprofloxacin records")
print("all checks passed")
EOF
```

```text
ok   genome 511145.12 is K-12 MG1655, 1 contig, 4,639,675 bp, GCA_000005845.2
ok   gyrA is fig|511145.12.peg.2320 (b2231, minus strand, PATRIC annotation)
ok   an unknown genome id is NotFound; None, empty, padded and malformed ids are ValueError
ok   evidence kept apart (K-12: 63 predicted records); 562.56783 ciprofloxacin measured Resistant by EUCAST disk diffusion; measurements keep sign and unit
ok   207 resistance-gene hits quoted, 0 unquoted (only the property filter differs); quotes and backslashes escaped; parentheses refused
ok   paged 79115 laboratory ciprofloxacin records past the 25,000 cap, keys strictly ascending, all laboratory; snapshot filter live (21455 modified before 2020)
ok   FASTA verified: 1 contig, 4,639,675 bases, renamed into place
ok   every page and FASTA request carries a lt(date_modified, start) snapshot
ok   24 malformed answers raise BVBRCError; CRLF and a paged FASTA are accepted
observed 2026-12-13: K-12 63 predicted AMR records, 207 resistance-gene hits; 79115 lab ciprofloxacin records
all checks passed
```

## Sources

- BV-BRC Data API and RQL reference: https://www.bv-brc.org/api/doc/
- Data Management and Sharing (terms of reuse): https://www.bv-brc.org/docs/system_documentation/data_management_sharing.html
- Olson RD *et al.* Introducing the Bacterial and Viral Bioinformatics Resource Center (BV-BRC): a resource combining PATRIC, IRD and ViPR. *Nucleic Acids Res* 2023;51:D678–D689. PMID 36350631.
