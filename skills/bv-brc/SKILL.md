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
datasets: ["https://www.bv-brc.org/api/genome/?eq(genome_id,%22511145.12%22)&select(genome_id,genome_name,genome_length)&limit(1)", "https://www.bv-brc.org/api/genome_feature/?and(eq(genome_id,%22511145.12%22),eq(annotation,%22PATRIC%22),eq(gene,%22gyrA%22))&select(feature_id,patric_id)&limit(5)", "https://www.bv-brc.org/api/genome_amr/?and(eq(genome_id,%22562.56783%22),eq(evidence,%22Laboratory%20Method%22))&select(id,antibiotic,resistant_phenotype)&limit(25)", "https://www.bv-brc.org/api/sp_gene/?and(eq(genome_id,%22511145.12%22),eq(property,%22Antibiotic%20Resistance%22))&select(id,gene,source)&limit(25)", "https://www.bv-brc.org/api/genome_sequence/?eq(genome_id,%22511145.12%22)&select(sequence_id,accession,length)&limit(10)"]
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
fields with `.get()`. `genome_amr` in particular: of 79,115 laboratory ciprofloxacin records,
30,213 carry no `resistant_phenotype` at all and 4,638 carry an empty one — they report an MIC
(`measurement_value`, `measurement_unit`, `measurement_sign` such as `<=`) without an S/I/R call.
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
  fields tolerate the unquoted form and some don't, so quote every value.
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
EVIDENCE = {"Laboratory Method", "Computational Method"}
_RANGE = re.compile(r"^items (\d+)-(\d+)/(\d+)$")


class NotFound(Exception):
    """A well-formed answer with zero records for an exact identifier."""


class BVBRCError(Exception):
    """The request failed or the answer was malformed. Never means 'none found'."""


def q(value):
    """Quote an RQL value. Unquoted values containing a space can silently match nothing."""
    return urllib.parse.quote(f'"{value}"', safe="")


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


def page(collection, rql, select, sort, offset=0, limit=PAGE):
    """One page: (records, start, end, total), with the Content-Range checked against the body."""
    url = f"{API}/{collection}/?{rql}&select({','.join(select)})&sort({sort})&limit({limit},{offset})"
    status, headers, body = _open(url)
    if status != 200:
        raise BVBRCError(f"HTTP {status} for {url}")
    cr = {k.lower(): v for k, v in headers.items()}.get("content-range", "")
    m = _RANGE.match(cr.strip())
    if not m:
        raise BVBRCError(f"missing or malformed Content-Range {cr!r} for {url}")
    start, end, total = map(int, m.groups())
    try:
        recs = json.loads(body)
    except ValueError:
        raise BVBRCError(f"non-JSON body for {url}: {body[:120]!r}") from None
    if not isinstance(recs, list) or not all(isinstance(r, dict) for r in recs):
        raise BVBRCError(f"expected a JSON list of records for {url}")
    if start != offset or end - start != len(recs):
        raise BVBRCError(f"Content-Range {cr!r} disagrees with {len(recs)} records at offset {offset}")
    return recs, start, end, total


def fetch_all(collection, rql, select, sort, key):
    """Every record matching rql, paged by the server's 25,000 cap and checked complete.

    `sort` must give a stable order and `key` must identify a record, so a page that repeats or
    drops rows is caught instead of returned.
    """
    if key not in select:
        raise ValueError(f"key {key!r} must be selected")
    out, seen, total0, offset = [], set(), None, 0
    while True:
        recs, _, end, total = page(collection, rql, select, sort, offset)
        if total0 is None:
            total0 = total
        elif total != total0:
            raise BVBRCError(f"{collection}: total changed from {total0} to {total} while paging")
        for r in recs:
            k = r.get(key)
            if k in (None, ""):
                raise BVBRCError(f"{collection}: record without {key}")
            if k in seen:
                raise BVBRCError(f"{collection}: {key} {k} repeated across pages")
            seen.add(k)
            out.append(r)
        if end >= total or not recs:
            break
        offset = end
    if len(out) != total0:
        raise BVBRCError(f"{collection}: collected {len(out)} of {total0} records")
    return out


def genome(genome_id):
    """The genome record. NotFound only for a well-formed empty answer; the id must match."""
    recs = fetch_all("genome", f"eq(genome_id,{q(genome_id)})",
                     ["genome_id", "genome_name", "taxon_id", "genome_status", "genome_length",
                      "contigs", "assembly_accession", "genome_quality", "owner", "public"],
                     "+genome_id", "genome_id")
    if not recs:
        raise NotFound(f"genome {genome_id}")
    if len(recs) != 1 or recs[0]["genome_id"] != genome_id:
        raise BVBRCError(f"genome {genome_id}: expected exactly that record, got {[r['genome_id'] for r in recs]}")
    return recs[0]


def amr(genome_id=None, antibiotic=None, evidence=None):
    """AMR phenotype records with their evidence kept apart, never merged.

    Laboratory records carry a typing method and testing standard; computational ones carry the
    model, its version and its stated performance. Free-text fields are returned as written.
    """
    if evidence is not None and evidence not in EVIDENCE:
        raise ValueError(f"evidence must be one of {sorted(EVIDENCE)}")
    terms = [f"eq({f},{q(v)})" for f, v in (("genome_id", genome_id), ("antibiotic", antibiotic),
                                              ("evidence", evidence)) if v is not None]
    if not terms:
        raise ValueError("give at least one of genome_id, antibiotic, evidence")
    rql = terms[0] if len(terms) == 1 else f"and({','.join(terms)})"
    recs = fetch_all("genome_amr", rql,
                     ["id", "genome_id", "genome_name", "antibiotic", "evidence", "resistant_phenotype",
                      "measurement_sign", "measurement_value", "measurement_unit",
                      "laboratory_typing_method", "testing_standard", "testing_standard_year",
                      "computational_method", "computational_method_version",
                      "computational_method_performance", "pmid"],
                     "+id", "id")
    for r in recs:
        if r.get("evidence") not in EVIDENCE:
            raise BVBRCError(f"AMR record {r['id']}: unexpected evidence {r.get('evidence')!r}")
        if genome_id is not None and r.get("genome_id") != genome_id:
            raise BVBRCError(f"AMR record {r['id']} is for {r.get('genome_id')}, not {genome_id}")
        if antibiotic is not None and r.get("antibiotic") != antibiotic:
            raise BVBRCError(f"AMR record {r['id']} is for {r.get('antibiotic')!r}, not {antibiotic!r}")
    return recs


def features(genome_id, gene=None, annotation="PATRIC"):
    """Genome features from one annotation source, each checked to belong to the genome."""
    terms = [f"eq(genome_id,{q(genome_id)})", f"eq(annotation,{q(annotation)})"]
    if gene is not None:
        terms.append(f"eq(gene,{q(gene)})")
    recs = fetch_all("genome_feature", f"and({','.join(terms)})",
                     ["feature_id", "patric_id", "genome_id", "refseq_locus_tag", "gene", "product",
                      "feature_type", "accession", "start", "end", "strand"],
                     "+feature_id", "feature_id")
    for r in recs:
        if r.get("genome_id") != genome_id:
            raise BVBRCError(f"feature {r['feature_id']} belongs to {r.get('genome_id')}")
        pid = r.get("patric_id")
        if annotation == "PATRIC" and pid and not pid.startswith(f"fig|{genome_id}."):
            raise BVBRCError(f"feature {r['feature_id']}: patric_id {pid} is not in genome {genome_id}")
        if gene is not None and r.get("gene") != gene:
            raise BVBRCError(f"feature {r['feature_id']} is gene {r.get('gene')!r}, not {gene!r}")
    return recs


def specialty_genes(genome_id, prop):
    """Specialty-gene hits (e.g. property 'Antibiotic Resistance') with source and evidence kept."""
    recs = fetch_all("sp_gene", f"and(eq(genome_id,{q(genome_id)}),eq(property,{q(prop)}))",
                     ["id", "genome_id", "patric_id", "gene", "product", "property", "source",
                      "source_id", "evidence", "identity", "query_coverage", "subject_coverage"],
                     "+id", "id")
    for r in recs:
        if r.get("genome_id") != genome_id or r.get("property") != prop:
            raise BVBRCError(f"sp_gene {r['id']}: wrong genome or property")
    return recs


def fasta(genome_id, path):
    """Download a genome's contigs as FASTA, verified against the contig records, then renamed."""
    g = genome(genome_id)
    contigs = fetch_all("genome_sequence", f"eq(genome_id,{q(genome_id)})",
                        ["sequence_id", "accession", "length", "genome_id"], "+sequence_id", "sequence_id")
    want = {c["accession"]: int(c["length"]) for c in contigs}
    if len(want) != len(contigs) or sum(want.values()) != int(g["genome_length"]):
        raise BVBRCError(f"{genome_id}: contig records do not add up to genome_length")
    url = f"{API}/genome_sequence/?eq(genome_id,{q(genome_id)})&sort(+sequence_id)&limit({PAGE})"
    status, _, body = _open(url, accept="application/dna+fasta")
    try:
        text = body.decode("ascii")
    except UnicodeDecodeError:
        raise BVBRCError(f"{genome_id}: FASTA is not ASCII") from None
    got = {}
    for rec in text.split(">")[1:]:
        head, _, seq = rec.partition("\n")
        acc = head.split()[0].removeprefix("accn|")
        seq = seq.replace("\n", "")
        if acc in got or not re.fullmatch(r"[ACGTRYKMSWBDHVNacgtrykmswbdhvn]*", seq):
            raise BVBRCError(f"{genome_id}: repeated or invalid contig {acc}")
        got[acc] = len(seq)
    if got != want:
        raise BVBRCError(f"{genome_id}: FASTA contigs {len(got)} do not match the records {len(want)}")
    d = os.path.dirname(os.path.abspath(path)) or "."
    fd, tmp = tempfile.mkstemp(dir=d, suffix=".part")
    try:
        with os.fdopen(fd, "w") as f:
            f.write(text)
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
    print("  predicted:", r["computational_method"], r["computational_method_version"], "|",
          r.get("resistant_phenotype") or f'{r.get("measurement_value")} {r.get("measurement_unit")}',
          "|", r["computational_method_performance"])

for r in bvbrc.amr(genome_id="562.56783", evidence="Laboratory Method")[:3]:
    print("  measured: ", r["genome_id"], r["antibiotic"], r.get("resistant_phenotype"), "|",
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
print(len(cip), collections.Counter(r.get("resistant_phenotype") for r in cip).most_common(4))
```

Printed on 2026-12-13:

```text
207 Counter({'CARD': 132, 'PATRIC': 74, 'NDARO': 1})
  fig|511145.12.peg.480 acrB PATRIC  | K-mer Search | identity None coverage None
  fig|511145.12.peg.480 acrB CARD 1104 | RGI: protein homolog model | identity 100 coverage 100
  fig|511145.12.peg.480 acrB CARD ABG77966.1 | BLAT | identity 92 coverage 99
79115 [(None, 30213), ('Susceptible', 24348), ('Resistant', 17661), ('', 4638)]
```

A CARD hit appears once per evidence method (BLAT against a CARD protein, and CARD's own
RGI model), so count genes, not rows, when you want "how many resistance genes". PATRIC's own
hits come from a k-mer search and carry no identity or coverage, and their `source_id` is
empty. `None` in the phenotype counts is a record with only an MIC.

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
EVIDENCE = {"Laboratory Method", "Computational Method"}
_RANGE = re.compile(r"^items (\d+)-(\d+)/(\d+)$")


class NotFound(Exception):
    """A well-formed answer with zero records for an exact identifier."""


class BVBRCError(Exception):
    """The request failed or the answer was malformed. Never means 'none found'."""


def q(value):
    """Quote an RQL value. Unquoted values containing a space can silently match nothing."""
    return urllib.parse.quote(f'"{value}"', safe="")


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


def page(collection, rql, select, sort, offset=0, limit=PAGE):
    """One page: (records, start, end, total), with the Content-Range checked against the body."""
    url = f"{API}/{collection}/?{rql}&select({','.join(select)})&sort({sort})&limit({limit},{offset})"
    status, headers, body = _open(url)
    if status != 200:
        raise BVBRCError(f"HTTP {status} for {url}")
    cr = {k.lower(): v for k, v in headers.items()}.get("content-range", "")
    m = _RANGE.match(cr.strip())
    if not m:
        raise BVBRCError(f"missing or malformed Content-Range {cr!r} for {url}")
    start, end, total = map(int, m.groups())
    try:
        recs = json.loads(body)
    except ValueError:
        raise BVBRCError(f"non-JSON body for {url}: {body[:120]!r}") from None
    if not isinstance(recs, list) or not all(isinstance(r, dict) for r in recs):
        raise BVBRCError(f"expected a JSON list of records for {url}")
    if start != offset or end - start != len(recs):
        raise BVBRCError(f"Content-Range {cr!r} disagrees with {len(recs)} records at offset {offset}")
    return recs, start, end, total


def fetch_all(collection, rql, select, sort, key):
    """Every record matching rql, paged by the server's 25,000 cap and checked complete.

    `sort` must give a stable order and `key` must identify a record, so a page that repeats or
    drops rows is caught instead of returned.
    """
    if key not in select:
        raise ValueError(f"key {key!r} must be selected")
    out, seen, total0, offset = [], set(), None, 0
    while True:
        recs, _, end, total = page(collection, rql, select, sort, offset)
        if total0 is None:
            total0 = total
        elif total != total0:
            raise BVBRCError(f"{collection}: total changed from {total0} to {total} while paging")
        for r in recs:
            k = r.get(key)
            if k in (None, ""):
                raise BVBRCError(f"{collection}: record without {key}")
            if k in seen:
                raise BVBRCError(f"{collection}: {key} {k} repeated across pages")
            seen.add(k)
            out.append(r)
        if end >= total or not recs:
            break
        offset = end
    if len(out) != total0:
        raise BVBRCError(f"{collection}: collected {len(out)} of {total0} records")
    return out


def genome(genome_id):
    """The genome record. NotFound only for a well-formed empty answer; the id must match."""
    recs = fetch_all("genome", f"eq(genome_id,{q(genome_id)})",
                     ["genome_id", "genome_name", "taxon_id", "genome_status", "genome_length",
                      "contigs", "assembly_accession", "genome_quality", "owner", "public"],
                     "+genome_id", "genome_id")
    if not recs:
        raise NotFound(f"genome {genome_id}")
    if len(recs) != 1 or recs[0]["genome_id"] != genome_id:
        raise BVBRCError(f"genome {genome_id}: expected exactly that record, got {[r['genome_id'] for r in recs]}")
    return recs[0]


def amr(genome_id=None, antibiotic=None, evidence=None):
    """AMR phenotype records with their evidence kept apart, never merged.

    Laboratory records carry a typing method and testing standard; computational ones carry the
    model, its version and its stated performance. Free-text fields are returned as written.
    """
    if evidence is not None and evidence not in EVIDENCE:
        raise ValueError(f"evidence must be one of {sorted(EVIDENCE)}")
    terms = [f"eq({f},{q(v)})" for f, v in (("genome_id", genome_id), ("antibiotic", antibiotic),
                                              ("evidence", evidence)) if v is not None]
    if not terms:
        raise ValueError("give at least one of genome_id, antibiotic, evidence")
    rql = terms[0] if len(terms) == 1 else f"and({','.join(terms)})"
    recs = fetch_all("genome_amr", rql,
                     ["id", "genome_id", "genome_name", "antibiotic", "evidence", "resistant_phenotype",
                      "measurement_sign", "measurement_value", "measurement_unit",
                      "laboratory_typing_method", "testing_standard", "testing_standard_year",
                      "computational_method", "computational_method_version",
                      "computational_method_performance", "pmid"],
                     "+id", "id")
    for r in recs:
        if r.get("evidence") not in EVIDENCE:
            raise BVBRCError(f"AMR record {r['id']}: unexpected evidence {r.get('evidence')!r}")
        if genome_id is not None and r.get("genome_id") != genome_id:
            raise BVBRCError(f"AMR record {r['id']} is for {r.get('genome_id')}, not {genome_id}")
        if antibiotic is not None and r.get("antibiotic") != antibiotic:
            raise BVBRCError(f"AMR record {r['id']} is for {r.get('antibiotic')!r}, not {antibiotic!r}")
    return recs


def features(genome_id, gene=None, annotation="PATRIC"):
    """Genome features from one annotation source, each checked to belong to the genome."""
    terms = [f"eq(genome_id,{q(genome_id)})", f"eq(annotation,{q(annotation)})"]
    if gene is not None:
        terms.append(f"eq(gene,{q(gene)})")
    recs = fetch_all("genome_feature", f"and({','.join(terms)})",
                     ["feature_id", "patric_id", "genome_id", "refseq_locus_tag", "gene", "product",
                      "feature_type", "accession", "start", "end", "strand"],
                     "+feature_id", "feature_id")
    for r in recs:
        if r.get("genome_id") != genome_id:
            raise BVBRCError(f"feature {r['feature_id']} belongs to {r.get('genome_id')}")
        pid = r.get("patric_id")
        if annotation == "PATRIC" and pid and not pid.startswith(f"fig|{genome_id}."):
            raise BVBRCError(f"feature {r['feature_id']}: patric_id {pid} is not in genome {genome_id}")
        if gene is not None and r.get("gene") != gene:
            raise BVBRCError(f"feature {r['feature_id']} is gene {r.get('gene')!r}, not {gene!r}")
    return recs


def specialty_genes(genome_id, prop):
    """Specialty-gene hits (e.g. property 'Antibiotic Resistance') with source and evidence kept."""
    recs = fetch_all("sp_gene", f"and(eq(genome_id,{q(genome_id)}),eq(property,{q(prop)}))",
                     ["id", "genome_id", "patric_id", "gene", "product", "property", "source",
                      "source_id", "evidence", "identity", "query_coverage", "subject_coverage"],
                     "+id", "id")
    for r in recs:
        if r.get("genome_id") != genome_id or r.get("property") != prop:
            raise BVBRCError(f"sp_gene {r['id']}: wrong genome or property")
    return recs


def fasta(genome_id, path):
    """Download a genome's contigs as FASTA, verified against the contig records, then renamed."""
    g = genome(genome_id)
    contigs = fetch_all("genome_sequence", f"eq(genome_id,{q(genome_id)})",
                        ["sequence_id", "accession", "length", "genome_id"], "+sequence_id", "sequence_id")
    want = {c["accession"]: int(c["length"]) for c in contigs}
    if len(want) != len(contigs) or sum(want.values()) != int(g["genome_length"]):
        raise BVBRCError(f"{genome_id}: contig records do not add up to genome_length")
    url = f"{API}/genome_sequence/?eq(genome_id,{q(genome_id)})&sort(+sequence_id)&limit({PAGE})"
    status, _, body = _open(url, accept="application/dna+fasta")
    try:
        text = body.decode("ascii")
    except UnicodeDecodeError:
        raise BVBRCError(f"{genome_id}: FASTA is not ASCII") from None
    got = {}
    for rec in text.split(">")[1:]:
        head, _, seq = rec.partition("\n")
        acc = head.split()[0].removeprefix("accn|")
        seq = seq.replace("\n", "")
        if acc in got or not re.fullmatch(r"[ACGTRYKMSWBDHVNacgtrykmswbdhvn]*", seq):
            raise BVBRCError(f"{genome_id}: repeated or invalid contig {acc}")
        got[acc] = len(seq)
    if got != want:
        raise BVBRCError(f"{genome_id}: FASTA contigs {len(got)} do not match the records {len(want)}")
    d = os.path.dirname(os.path.abspath(path)) or "."
    fd, tmp = tempfile.mkstemp(dir=d, suffix=".part")
    try:
        with os.fdopen(fd, "w") as f:
            f.write(text)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    return {"contigs": len(got), "bases": sum(got.values())}
PYEOF
python3 - <<'EOF'
import collections, json, os, bvbrc

ok = lambda m: print("ok  ", m)

# Live: exact identity, not "something came back".
g = bvbrc.genome("511145.12")
if (g["genome_id"], g["taxon_id"], g["genome_length"], g["assembly_accession"]) != ("511145.12", 511145, 4639675, "GCA_000005845.2"):
    raise SystemExit(f"K-12 genome record changed: {g}")
ok("genome 511145.12 is K-12 MG1655, 4,639,675 bp, GCA_000005845.2")

gyra = bvbrc.features("511145.12", gene="gyrA")
if [(f["patric_id"], f["refseq_locus_tag"], f["strand"]) for f in gyra] != [("fig|511145.12.peg.2320", "b2231", "-")]:
    raise SystemExit(f"gyrA lookup changed: {gyra}")
ok("gyrA is fig|511145.12.peg.2320 (b2231, minus strand)")

try:
    bvbrc.genome("0000.0")
    raise SystemExit("an unknown genome id must raise NotFound")
except bvbrc.NotFound:
    ok("an unknown genome id is NotFound")

# Evidence stays separate and every record names its method.
k12 = bvbrc.amr(genome_id="511145.12")
if not k12 or {r["evidence"] for r in k12} != {"Computational Method"} or not all(r.get("computational_method") for r in k12):
    raise SystemExit("K-12 AMR records should all be model predictions naming their model")
lab = bvbrc.amr(genome_id="562.56783", evidence="Laboratory Method")
cip = [r for r in lab if r["antibiotic"] == "ciprofloxacin"]
if len(cip) != 1 or (cip[0].get("resistant_phenotype"), cip[0].get("laboratory_typing_method"), cip[0].get("testing_standard")) != ("Resistant", "Disk diffusion", "EUCAST"):
    raise SystemExit(f"562.56783 ciprofloxacin laboratory record changed: {cip}")
if any(r["genome_id"] != "562.56783" or r["evidence"] != "Laboratory Method" for r in lab):
    raise SystemExit("laboratory query returned a foreign or computational record")
ok(f"evidence kept apart: K-12 {len(k12)} predicted records; 562.56783 ciprofloxacin measured Resistant by EUCAST disk diffusion")

# Quoting: the quoted form finds what the unquoted form silently misses.
hits = bvbrc.specialty_genes("511145.12", "Antibiotic Resistance")
genes = {h["gene"] for h in hits if h["source"] == "CARD"}
if not {"acrB", "tolC", "marA", "emrE"} <= genes:
    raise SystemExit(f"K-12 CARD hits lost known efflux genes: {sorted(genes)[:10]}")
recs, _, _, total = bvbrc.page("sp_gene", "and(eq(genome_id,511145.12),eq(property,Antibiotic%20Resistance))", ["id"], "+id", limit=1)
if total != 0 or total == len(hits):
    raise SystemExit("expected the unquoted spaced value to match nothing (the documented trap)")
ok(f"{len(hits)} resistance-gene hits with quoting; 0 without it")

# Paging past the 25,000 cap, checked complete and without repeats.
big = bvbrc.amr(antibiotic="ciprofloxacin", evidence="Laboratory Method")
if len(big) <= bvbrc.PAGE or len({r["id"] for r in big}) != len(big):
    raise SystemExit(f"paging check: {len(big)} records")
ok(f"paged {len(big)} laboratory ciprofloxacin records past the 25,000 cap, no repeats")

# Download verified against the contig records.
info = bvbrc.fasta("511145.12", "k12.fna")
if info != {"contigs": 1, "bases": 4639675} or not open("k12.fna").read(5000).startswith(">accn|NC_000913"):
    raise SystemExit(f"FASTA check failed: {info}")
if [f for f in os.listdir(".") if f.endswith(".part")]:
    raise SystemExit("a temporary download was left behind")
ok("FASTA verified: 1 contig, 4,639,675 bases, renamed into place")

# Stubbed failure shapes: each must raise BVBRCError, never come back as empty or NotFound.
real = bvbrc._open
def stub(status, headers, body):
    bvbrc._open = lambda url, accept="application/json", tries=4: (status, headers, body)
cases = {
    "missing Content-Range": (200, {}, b"[]"),
    "Content-Range disagrees with body": (200, {"Content-Range": "items 0-2/2"}, b'[{"genome_id":"1.1"}]'),
    "non-JSON body": (200, {"Content-Range": "items 0-0/0"}, b"<html>maintenance</html>"),
    "object instead of list": (200, {"Content-Range": "items 0-0/0"}, b'{"error":"x"}'),
    "record without key": (200, {"Content-Range": "items 0-1/1"}, b'[{"genome_name":"x"}]'),
    "short collection": (200, {"Content-Range": "items 0-1/2"}, b'[{"genome_id":"511145.12"}]'),
    "foreign genome": (200, {"Content-Range": "items 0-1/1"}, b'[{"genome_id":"511145.1"}]'),
}
for name, (s, h, b) in cases.items():
    stub(s, h, b)
    try:
        bvbrc.genome("511145.12")
        raise SystemExit(f"stub '{name}' was accepted")
    except bvbrc.NotFound:
        raise SystemExit(f"stub '{name}' was read as NotFound")
    except bvbrc.BVBRCError:
        pass
stub(200, {"Content-Range": "items 0-1/1"}, b'[{"id":"u1","genome_id":"511145.12","antibiotic":"ciprofloxacin","evidence":"Manual"}]')
try:
    bvbrc.amr(genome_id="511145.12")
    raise SystemExit("an unknown evidence type was accepted")
except bvbrc.BVBRCError:
    pass
# Multi-page and download stubs: a repeated record across pages, a foreign feature, a FASTA that
# doesn't match its contig records.
def router(routes):
    def fake(url, accept="application/json", tries=4):
        for frag, resp in routes:
            if frag in url and (resp[0] != "fasta" or accept != "application/json"):
                return resp[1] if resp[0] == "fasta" else resp
        raise AssertionError(f"unrouted stub url {url}")
    bvbrc._open = fake
GEN = (200, {"Content-Range": "items 0-1/1"}, b'[{"genome_id":"9.9","genome_length":10}]')
CONTIG = (200, {"Content-Range": "items 0-1/1"}, b'[{"sequence_id":"c1","accession":"c1","length":10,"genome_id":"9.9"}]')
more = 0
router([("limit(25000,0)", (200, {"Content-Range": "items 0-1/2"}, b'[{"feature_id":"f1","genome_id":"9.9"}]')),
        ("limit(25000,1)", (200, {"Content-Range": "items 1-2/2"}, b'[{"feature_id":"f1","genome_id":"9.9"}]'))])
try:
    bvbrc.features("9.9"); raise SystemExit("a record repeated across pages was accepted")
except bvbrc.BVBRCError:
    more += 1
router([("genome_feature", (200, {"Content-Range": "items 0-1/1"}, b'[{"feature_id":"f1","genome_id":"8.8"}]'))])
try:
    bvbrc.features("9.9"); raise SystemExit("a feature from another genome was accepted")
except bvbrc.BVBRCError:
    more += 1
router([("limit(25000,0)", (200, {"Content-Range": "items 0-1/2"}, b'[{"feature_id":"f1","genome_id":"9.9"}]')),
        ("limit(25000,1)", (200, {"Content-Range": "items 1-2/3"}, b'[{"feature_id":"f2","genome_id":"9.9"}]')),
        ("limit(25000,2)", (200, {"Content-Range": "items 2-3/3"}, b'[{"feature_id":"f3","genome_id":"9.9"}]'))])
try:
    bvbrc.features("9.9"); raise SystemExit("a total that changed while paging was accepted")
except bvbrc.BVBRCError as e:
    if "total changed" not in str(e):
        raise SystemExit(f"a changing total was caught for the wrong reason: {e}")
    more += 1
router([("limit(25000,0)", (200, {"Content-Range": "items 0-1/2"}, b'[{"feature_id":"f1","genome_id":"9.9"}]')),
        ("limit(25000,1)", (200, {"Content-Range": "items 1-1/2"}, b'[]'))])
try:
    bvbrc.features("9.9"); raise SystemExit("a collection that stopped short was accepted")
except bvbrc.BVBRCError:
    more += 1
for label, cr, body in (("Content-Range claiming more rows than the body", "items 0-2/2", b'[{"genome_id":"9.9"}]'),
                        ("an object where a list belongs", "items 0-1/1", b'{"genome_id":"9.9"}')):
    bvbrc._open = lambda url, accept="application/json", tries=4, cr=cr, body=body: (200, {"Content-Range": cr}, body)
    try:
        bvbrc.page("genome", "eq(genome_id,%229.9%22)", ["genome_id"], "+genome_id"); raise SystemExit(f"page() accepted {label}")
    except bvbrc.BVBRCError:
        more += 1
router([("genome_sequence/?eq(genome_id,%229.9%22)&sort", ("fasta", (200, {}, b">accn|c1 x\nACGTACGT\n"))),
        ("genome_sequence", CONTIG), ("genome/", GEN)])
try:
    bvbrc.fasta("9.9", "stub.fna"); raise SystemExit("a FASTA shorter than its contig record was accepted")
except bvbrc.BVBRCError:
    more += 1
if os.path.exists("stub.fna") or [f for f in os.listdir(".") if f.endswith(".part")]:
    raise SystemExit("a refused download left a file behind")
bvbrc._open = real
ok(f"{len(cases) + 1 + more} malformed answers raise BVBRCError")

# A real 403 (no User-Agent) is a failure, not "none found".
import urllib.request, urllib.error
try:
    urllib.request.urlopen(f"{bvbrc.API}/genome/?eq(genome_id,%22511145.12%22)&limit(1)", timeout=60)
    print("note: the default User-Agent was accepted today")
except urllib.error.HTTPError as e:
    if e.code != 403:
        raise SystemExit(f"default User-Agent gave HTTP {e.code}")
    ok("the default Python User-Agent is refused with 403; the helper's is not")

print(f"observed 2026-12-13: K-12 {len(k12)} predicted AMR records, {len(hits)} resistance-gene hits; {len(big)} lab ciprofloxacin records")
print("all checks passed")
EOF
```

```text
ok   genome 511145.12 is K-12 MG1655, 4,639,675 bp, GCA_000005845.2
ok   gyrA is fig|511145.12.peg.2320 (b2231, minus strand)
ok   an unknown genome id is NotFound
ok   evidence kept apart: K-12 63 predicted records; 562.56783 ciprofloxacin measured Resistant by EUCAST disk diffusion
ok   207 resistance-gene hits with quoting; 0 without it
ok   paged 79115 laboratory ciprofloxacin records past the 25,000 cap, no repeats
ok   FASTA verified: 1 contig, 4,639,675 bases, renamed into place
ok   15 malformed answers raise BVBRCError
ok   the default Python User-Agent is refused with 403; the helper's is not
observed 2026-12-13: K-12 63 predicted AMR records, 207 resistance-gene hits; 79115 lab ciprofloxacin records
all checks passed
```

## Sources

- BV-BRC Data API and RQL reference: https://www.bv-brc.org/api/doc/
- Data Management and Sharing (terms of reuse): https://www.bv-brc.org/docs/system_documentation/data_management_sharing.html
- Olson RD *et al.* Introducing the Bacterial and Viral Bioinformatics Resource Center (BV-BRC): a resource combining PATRIC, IRD and ViPR. *Nucleic Acids Res* 2023;51:D678–D689. PMID 36350631.
