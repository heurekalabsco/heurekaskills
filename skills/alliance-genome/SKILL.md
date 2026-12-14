---
name: alliance-genome
description: Look up model-organism genes in the Alliance of Genome Resources (MGI, RGD, ZFIN, FlyBase, WormBase, SGD, Xenbase; CC BY 4.0) — orthologs with their prediction-method evidence and stringency, Disease Ontology annotations with evidence, and phenotypes, via the free API or md5-checked bulk files
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, model-organisms, orthology, disease-models, phenotypes]
covers: [alliance of genome resources, alliance genome, agr, model organism, mgi, rgd, zfin, flybase, wormbase, sgd, xenbase, mouse, rat, zebrafish, drosophila, c. elegans, yeast, xenopus, orthology, ortholog, ortholog evidence, panther, ensembl compara, best reciprocal, disease ontology, doid, disease model, phenotype, mammalian phenotype ontology]
papers: [PMID:31552413, PMID:35380658, PMID:38552170]
access: [open]
datasets: [https://www.alliancegenome.org/api/releaseInfo, https://www.alliancegenome.org/api/gene/HGNC:1100, "https://www.alliancegenome.org/api/gene/HGNC:1100/orthologs?filter.stringency=all&limit=500&page=1", "https://www.alliancegenome.org/api/gene/MGI:104537/phenotypes?limit=500&page=1", "https://fms.alliancegenome.org/api/datafile/by/ORTHOLOGY-ALLIANCE/COMBINED?latest=true", https://download.alliancegenome.org/9.0.0/ORTHOLOGY-ALLIANCE/COMBINED/ORTHOLOGY-ALLIANCE_COMBINED_13.tsv.gz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: Alliance API release 9.3.0 (releaseInfo dated 2026-12-10) / orthology file ORTHOLOGY-ALLIANCE_COMBINED_13 (database version 9.0.0, generated 2026-04-05) / Python 3.14.6 standard library / macOS
  executed: 6
  unverified: 0
---

# Alliance of Genome Resources — genes, orthologs, disease and phenotype across model organisms

The Alliance of Genome Resources is the consortium of the major model-organism databases: MGI
(mouse), RGD (rat), ZFIN (zebrafish), FlyBase (fly), WormBase (worm), SGD (yeast) and Xenbase
(frog), together with the Gene Ontology Consortium. It loads their curated gene, allele,
disease, phenotype and expression data into one model, computes orthology across all of them
and human, and serves the result through a public REST API and versioned bulk files. The data
is published under **CC BY 4.0**, commercial use included. No account or key.

What the Alliance adds next to the registry's neighbours:

- **One identifier space across seven organisms and human.** Genes keep their home database's
  CURIE (`MGI:104537`, `FB:FBgn0037384`, `WB:WBGene00000264`, `HGNC:1100`), and each lookup
  takes and returns those CURIEs. `ncbi-gene` and `ensembl` cover genes generally; the Alliance
  is where the curated model-organism annotations are joined to them.
- **Orthology with its evidence kept.** Each ortholog pair records which of the prediction
  methods (PANTHER, Ensembl Compara, OMA, InParanoid and others) called it, which ran and
  disagreed, which never ran for that species pair, whether the pair is the best score in each
  direction, and whether it passes the Alliance's stringent filter. Collapsing that to "is an
  ortholog" throws away the thing that tells you how far to trust the pair.
- **Curated disease models and phenotypes from every organism.** Disease annotations use the
  Disease Ontology (`DOID:`) with a relation (`is_implicated_in`, `is_marker_for`, `is_model_of`)
  and evidence codes. Phenotypes use each organism's ontology (MP, ZP, WBPhenotype, FBcv and
  others). For mouse knockouts specifically see `impc`; for human phenotype terms and the
  MONDO disease ontology `hpo-monarch`; for GO terms `gene-ontology`.

Not covered here: alleles and variants, expression, and molecular interactions. The API serves
them (`/api/gene/{id}/alleles`, the expression ribbon, `/api/gene/{id}/molecular-interactions`),
but none were checked for this page.

## Terms of use

The Alliance states that it "operates under the Creative Commons Attribution 4.0 International
license (CC BY 4.0)" (footer of AllianceMine), and the gene pages' machine-readable markup
declares `"license": "https://creativecommons.org/licenses/by/4.0"`. Cite the Alliance (the
papers in this page's frontmatter) and, where you use one organism's curation, the member
database it came from: every record carries a `dataProvider`. The member databases' own sites
publish their own terms; the Alliance copy is the one this page uses.

## The data model

- **Gene.** Looked up by its home CURIE. The Alliance also assigns an internal `AGRKB:` id; do
  not join on it. Human genes are curated inside the Alliance by RGD, so `HGNC:1100` reports
  `dataProvider: RGD`. That is expected, not a mix-up.
- **Ortholog pair.** Subject gene, object gene, `predictionMethodsMatched`,
  `predictionMethodsNotMatched`, `predictionMethodsNotCalled`, `isBestScore`,
  `isBestScoreReverse`, `confidence`, and two booleans, `strictFilter` and `moderateFilter`.
- **Disease annotation.** Gene, DOID term, `generatedRelationString`, evidence codes (ECO, with
  GO-style abbreviations such as `IMP`, `IDA`, `IAGP`), PubMed ids. The same gene and term can
  appear more than once with different relations or evidence; keep each row.
- **Phenotype annotation.** A `phenotypeStatement`, the ontology terms behind it, and the
  subject each primary annotation was made on, which for mouse is usually a genotype
  (`AffectedGenomicModel`, an `MGI:` id) rather than the gene itself.
- **Release.** `/api/releaseInfo` names the release the API is serving. On 2026-12-13 it said
  `9.3.0`, dated 2026-12-10, while the file service listed `9.2.0` as current and gave 9.3.0 a
  release date of 2026-12-16. Record the API's value with any lookup you keep.

## Look up a gene, its orthologs, diseases and phenotypes

The API answers an unknown gene on its sub-endpoints (`/orthologs`, `/phenotypes`, the disease
query) with HTTP 200 and an empty page, exactly as it answers a real gene that has nothing
recorded. Only `/api/gene/{id}` says the gene does not exist (HTTP 400, "No gene found with
ID"). So every function below calls `gene()` first and trusts an empty list only after the
gene is confirmed. A second trap: the orthology endpoint's server-side filter accepts only
`stringent` and `all`; `moderate`, a misspelling or any other value returns an empty page with
no error. The helper always asks for `all` and filters on the flags each record carries, which
is what the Alliance's own pages do.

Write the helper once; the blocks below import it.

```bash
mkdir -p alliance && cd alliance
cat > alliance.py <<'PYEOF'
"""Alliance of Genome Resources: gene, orthology, disease and phenotype lookups, and bulk files.

Standard library only. Every lookup confirms the gene exists before trusting an empty answer,
because the Alliance answers an unknown gene on its sub-endpoints with a well-formed empty page.
"""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://www.alliancegenome.org/api"
FMS = "https://fms.alliancegenome.org/api"
FILES = "https://download.alliancegenome.org"
UA = {"User-Agent": "heurekaskills-alliance/1.0 (+https://heurekaskills.com/alliance-genome/)"}
CURIE = re.compile(r"^[A-Za-z]+:[A-Za-z0-9_.:-]+$")
STRINGENCY = ("stringent", "moderate", "all")
PAGE = 500


class AllianceError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none'."""


class NotFound(AllianceError):
    """The Alliance says this identifier does not exist."""


def _request(url, body=None, tries=4):
    data = json.dumps(body).encode() if body is not None else None
    headers = dict(UA, Accept="application/json")
    if data is not None:
        headers["Content-Type"] = "application/json"
    last = None
    for attempt in range(tries):
        req = urllib.request.Request(url, data=data, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            try:
                payload = e.read()
            except (http.client.HTTPException, OSError):
                payload = b""
            if e.code in (429, 500, 502, 503, 504) and attempt < tries - 1:
                last = f"HTTP {e.code}"
                time.sleep(2 ** attempt * 2)
                continue
            return e.code, payload
        except (http.client.HTTPException, OSError) as e:
            last = f"{type(e).__name__}: {e}"
            time.sleep(2 ** attempt * 2)
    raise AllianceError(f"{url}: {last}")


def _json(url, body=None):
    status, raw = _request(url, body)
    try:
        doc = json.loads(raw)
    except ValueError:
        raise AllianceError(f"{url}: HTTP {status}, body is not JSON") from None
    return status, doc


def release():
    """The release the API is serving, e.g. {'releaseVersion': '9.3.0', 'releaseDate': ...}."""
    status, doc = _json(f"{API}/releaseInfo")
    if status != 200 or not isinstance(doc, dict) or not doc.get("releaseVersion"):
        raise AllianceError(f"releaseInfo: HTTP {status}, unexpected shape")
    return {"releaseVersion": doc["releaseVersion"], "releaseDate": doc.get("releaseDate")}


def gene(curie):
    """Gene summary. Raises NotFound for an unknown id, AllianceError for anything unexpected."""
    if not CURIE.match(curie or ""):
        raise ValueError(f"not a CURIE: {curie!r}")
    status, doc = _json(f"{API}/gene/{urllib.parse.quote(curie, safe=':')}")
    if status == 400 and isinstance(doc, dict) and any("No gene found" in str(m) for m in doc.get("errors", [])):
        raise NotFound(curie)
    g = doc.get("gene") if status == 200 and isinstance(doc, dict) else None
    if not isinstance(g, dict):
        raise AllianceError(f"gene {curie}: HTTP {status}, unexpected shape")
    if g.get("primaryExternalId") != curie:
        raise AllianceError(f"gene {curie}: answer is for {g.get('primaryExternalId')!r}")
    taxon = (g.get("taxon") or {}).get("curie")
    symbol = (g.get("geneSymbol") or {}).get("displayText")
    if not taxon or not symbol:
        raise AllianceError(f"gene {curie}: taxon or symbol missing")
    return {"id": curie, "symbol": symbol, "taxon": taxon,
            "provider": (g.get("dataProvider") or {}).get("abbreviation"), "agr_curie": g.get("curie")}


def _pages(path, params=None, body=None):
    """Every record of a paged endpoint. Checks the total, the page shape and repeats."""
    out, seen, total, page = [], set(), None, 1
    while True:
        q = dict(params or {}, limit=PAGE, page=page)
        status, doc = _json(f"{API}/{path}?{urllib.parse.urlencode(q)}", body)
        if status != 200 or not isinstance(doc, dict) or not isinstance(doc.get("total"), int):
            raise AllianceError(f"{path} page {page}: HTTP {status}, unexpected shape")
        if total is None:
            total = doc["total"]
        elif doc["total"] != total:
            raise AllianceError(f"{path}: total changed from {total} to {doc['total']} while paging")
        rows = doc.get("results", [])  # absent when total is 0; a short count is caught below
        if not isinstance(rows, list):
            raise AllianceError(f"{path} page {page}: results is not a list")
        for r in rows:
            key = r.get("uniqueId") or json.dumps(r, sort_keys=True)
            if key in seen:
                raise AllianceError(f"{path}: record repeated across pages")
            seen.add(key)
            out.append(r)
        if len(out) >= total or not rows:
            break
        page += 1
        if page > total // PAGE + 2:
            raise AllianceError(f"{path}: more pages than the total allows")
    if len(out) != total:
        raise AllianceError(f"{path}: collected {len(out)} of {total}")
    return out


def orthologs(curie, stringency="stringent"):
    """Orthologs of a gene with their evidence. stringency: stringent | moderate | all.

    The server's own filter accepts only 'stringent' and 'all' and answers anything else,
    'moderate' included, with an empty page, so this fetches 'all' and filters on the
    strictFilter/moderateFilter flags each record carries, as the Alliance web pages do.
    """
    if stringency not in STRINGENCY:
        raise ValueError(f"stringency must be one of {STRINGENCY}")
    gene(curie)
    rows = []
    for r in _pages(f"gene/{curie}/orthologs", {"filter.stringency": "all"}):
        o = r.get("geneToGeneOrthologyGenerated")
        if not isinstance(o, dict) or not isinstance(o.get("objectGene"), dict):
            raise AllianceError(f"orthologs {curie}: record without geneToGeneOrthologyGenerated")
        if (o.get("subjectGene") or {}).get("primaryExternalId") != curie:
            raise AllianceError(f"orthologs {curie}: record for another subject gene")
        strict, moderate = o.get("strictFilter"), o.get("moderateFilter")
        if not isinstance(strict, bool) or not isinstance(moderate, bool):
            raise AllianceError(f"orthologs {curie}: filter flags missing")
        if stringency == "stringent" and not strict:
            continue
        if stringency == "moderate" and not (strict or moderate):
            continue
        names = lambda k: sorted(m["name"] for m in o.get(k) or [])
        obj = o["objectGene"]
        rows.append({
            "ortholog": obj.get("primaryExternalId"), "symbol": (obj.get("geneSymbol") or {}).get("displayText"),
            "taxon": (obj.get("taxon") or {}).get("curie"),
            "best": (o.get("isBestScore") or {}).get("name"), "best_reverse": (o.get("isBestScoreReverse") or {}).get("name"),
            "confidence": (o.get("confidence") or {}).get("name"), "strict": strict, "moderate": moderate,
            "methods_matched": names("predictionMethodsMatched"),
            "methods_not_matched": names("predictionMethodsNotMatched"),
            "methods_not_called": names("predictionMethodsNotCalled"),
        })
    return rows


def diseases(curie):
    """Disease annotations made directly to a gene (Disease Ontology terms, relation, evidence, PMIDs)."""
    g = gene(curie)
    rows = []
    for r in _pages("disease", {"focusTaxonId": g["taxon"]}, body=[curie]):
        subj, obj = (r.get("subject") or {}).get("primaryExternalId"), r.get("object") or {}
        if subj != curie:
            raise AllianceError(f"diseases {curie}: annotation for {subj!r}")
        if not obj.get("curie") or not r.get("generatedRelationString"):
            raise AllianceError(f"diseases {curie}: annotation without a disease or relation")
        rows.append({
            "disease": obj["curie"], "name": obj.get("name"), "relation": r["generatedRelationString"],
            "evidence": sorted({e.get("abbreviation") or e.get("curie") for e in r.get("evidenceCodes") or []}),
            "pmids": sorted({p.get("referencedCurie") for p in r.get("pubmedPublications") or [] if p.get("referencedCurie")}),
        })
    return rows


def phenotypes(curie):
    """Phenotype statements for a gene, with the ontology terms and the subjects they were made on."""
    gene(curie)
    rows = []
    for r in _pages(f"gene/{curie}/phenotypes"):
        if (r.get("subject") or {}).get("primaryExternalId") != curie or not r.get("phenotypeStatement"):
            raise AllianceError(f"phenotypes {curie}: unexpected record")
        terms, subjects = set(), set()
        for a in r.get("primaryAnnotations") or []:
            terms.update(t["curie"] for t in a.get("phenotypeTerms") or [] if t.get("curie"))
            s = a.get("phenotypeAnnotationSubject") or {}
            subjects.add((s.get("type"), s.get("primaryExternalId")))
        rows.append({"statement": r["phenotypeStatement"], "terms": sorted(terms),
                     "subjects": sorted(x for x in subjects if x[1])})
    return rows


def datafile(data_type, sub_type="COMBINED"):
    """Latest bulk-file record from the Alliance file service: s3Path, md5 of the UNCOMPRESSED data, releases."""
    status, doc = _json(f"{FMS}/datafile/by/{data_type}/{sub_type}?latest=true")
    if status != 200 or not isinstance(doc, list) or len(doc) != 1:
        raise AllianceError(f"datafile {data_type}/{sub_type}: HTTP {status}, unexpected shape")
    d = doc[0]
    if not d.get("s3Path") or not re.fullmatch(r"[0-9a-f]{32}", d.get("md5Sum") or "") or not d.get("valid"):
        raise AllianceError(f"datafile {data_type}/{sub_type}: missing s3Path or md5Sum, or not valid")
    return {"s3Path": d["s3Path"], "md5": d["md5Sum"], "uploaded": d.get("uploadDate"),
            "releases": sorted(r["releaseVersion"] for r in d.get("releaseVersions") or [])}


def fetch_file(meta, dest_dir="."):
    """Download a bulk file by its pinned s3Path and check the md5 of its decompressed content.

    A cached copy is reused only if it decompresses to the published md5; otherwise it is
    fetched again. The new file is written to a unique temp name and renamed into place only
    after the check passes.
    """
    path = os.path.join(dest_dir, os.path.basename(meta["s3Path"]))

    def ok(p):
        h = hashlib.md5()
        try:
            with gzip.open(p, "rb") as f:
                for chunk in iter(lambda: f.read(1 << 20), b""):
                    h.update(chunk)
        except (OSError, EOFError):
            return False
        return h.hexdigest() == meta["md5"]

    if os.path.exists(path):
        if ok(path):
            return path
        os.remove(path)
    url = f"{FILES}/{meta['s3Path']}"
    fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as out:
            req = urllib.request.Request(url, headers=UA)
            try:
                with urllib.request.urlopen(req, timeout=300) as r:
                    if r.status != 200:
                        raise AllianceError(f"{url}: HTTP {r.status}")
                    for chunk in iter(lambda: r.read(1 << 20), b""):
                        out.write(chunk)
            except (http.client.HTTPException, OSError) as e:
                raise AllianceError(f"{url}: {type(e).__name__}: {e}") from None
        if not ok(tmp):
            raise AllianceError(f"{url}: decompressed md5 does not match {meta['md5']}")
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    return path


def read_tsv(path):
    """Header comment block (as a dict) and data rows of an Alliance bulk TSV."""
    meta, rows, header = {}, [], None
    with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
        for line in f:
            line = line.rstrip("\n")
            if line.startswith("#"):
                m = re.match(r"#\s*([^:]+):\s*(.*)", line)
                if m:
                    meta[m.group(1).strip()] = m.group(2).strip()
                continue
            cells = line.split("\t")
            if header is None:
                header = cells
                continue
            if len(cells) != len(header):
                raise AllianceError(f"{path}: row with {len(cells)} fields, header has {len(header)}")
            rows.append(dict(zip(header, cells)))
    if header is None or not rows:
        raise AllianceError(f"{path}: no header or no rows")
    return meta, header, rows
PYEOF
python3 -c "import alliance; print('alliance.py ready')"
```

A gene and the release behind it:

```python
import alliance as a

print(a.release())
print(a.gene("HGNC:1100"))
print(a.gene("MGI:104537"))
try:
    a.gene("HGNC:9999999")
except a.NotFound as e:
    print("not found:", e)
```

```text
{'releaseVersion': '9.3.0', 'releaseDate': '2026-12-10T05:50:13.032+00:00'}
{'id': 'HGNC:1100', 'symbol': 'BRCA1', 'taxon': 'NCBITaxon:9606', 'provider': 'RGD', 'agr_curie': 'AGRKB:105000000210791'}
{'id': 'MGI:104537', 'symbol': 'Brca1', 'taxon': 'NCBITaxon:10090', 'provider': 'MGI', 'agr_curie': 'AGRKB:105000000259511'}
not found: HGNC:9999999
```

Orthologs, at each stringency, with the evidence for one pair:

```python
import alliance as a

for level in a.STRINGENCY:
    rows = a.orthologs("HGNC:1100", level)
    print(level, len(rows), sorted(r["ortholog"] for r in rows))
mouse = [r for r in a.orthologs("HGNC:1100", "all") if r["ortholog"] == "MGI:104537"][0]
print(mouse)
```

```text
stringent 5 ['MGI:104537', 'RGD:2218', 'WB:WBGene00000264', 'Xenbase:XB-GENE-490624', 'Xenbase:XB-GENE-6254021']
moderate 5 ['MGI:104537', 'RGD:2218', 'WB:WBGene00000264', 'Xenbase:XB-GENE-490624', 'Xenbase:XB-GENE-6254021']
all 8 ['FB:FBgn0037384', 'FB:FBgn0265257', 'MGI:104537', 'RGD:2218', 'WB:WBGene00000264', 'WB:WBGene00018327', 'Xenbase:XB-GENE-490624', 'Xenbase:XB-GENE-6254021']
{'ortholog': 'MGI:104537', 'symbol': 'Brca1', 'taxon': 'NCBITaxon:10090', 'best': 'Yes', 'best_reverse': 'Yes', 'confidence': 'high', 'strict': True, 'moderate': True, 'methods_matched': ['Ensembl Compara', 'HGNC', 'Hieranoid', 'InParanoid', 'OMA', 'OrthoFinder', 'OrthoInspector', 'PANTHER', 'PhylomeDB', 'SonicParanoid'], 'methods_not_matched': [], 'methods_not_called': ['Xenbase', 'ZFIN']}
```

The two fly genes appear only under `all`: they pass neither filter, so treat them as weak
candidates and read their `methods_matched` before using them. In seven genes checked on
2026-12-13 (BRCA1, TP53, KRAS, EGFR, APP, NOTCH1, mouse Pax6) the moderate set equalled the
stringent set; the option is kept because the Alliance's pages offer it.

Diseases and phenotypes:

```python
import alliance as a

ds = a.diseases("HGNC:1100")
print(len(ds), "disease annotations")
for d in ds:
    if d["disease"] == "DOID:1612":
        print(d)
ps = a.phenotypes("MGI:104537")
print(len(ps), "phenotype statements; first:", ps[0])
```

```text
30 disease annotations
{'disease': 'DOID:1612', 'name': 'breast cancer', 'relation': 'is_implicated_in', 'evidence': ['IAGP'], 'pmids': ['PMID:7907678']}
{'disease': 'DOID:1612', 'name': 'breast cancer', 'relation': 'is_implicated_in', 'evidence': ['IAGP', 'IDA', 'IMP'], 'pmids': ['PMID:17384678', 'PMID:18269736', 'PMID:27211102', 'PMID:9167459']}
{'disease': 'DOID:1612', 'name': 'breast cancer', 'relation': 'is_marker_for', 'evidence': ['IEP'], 'pmids': ['PMID:18204050']}
116 phenotype statements; first: {'statement': 'abnormal axial mesoderm morphology', 'terms': ['MP:0001684'], 'subjects': [('AffectedGenomicModel', 'MGI:2174678')]}
```

The disease query is a `POST` of a JSON list of gene CURIEs to
`/api/disease?focusTaxonId=<taxon>`, which is how the Alliance's pages ask for it; there is no
`GET /api/gene/{id}/diseases`. It returns annotations made directly to the gene; annotations
inferred through orthology are not included.

## Get the files

The Alliance publishes bulk TSVs per data type through its file service. Ask the service for
the latest file of a type: it returns a versioned path (`s3Path`), the releases the file
belongs to and an `md5Sum`. **The md5 is of the decompressed content, not of the `.gz`.**
`fetch_file()` downloads the pinned path from `download.alliancegenome.org`, checks the md5 of
what it decompresses to, and only then renames the file into place; a cached copy that fails
the check is fetched again. The un-versioned link on the downloads page
(`fms.alliancegenome.org/download/ORTHOLOGY-ALLIANCE_COMBINED.tsv.gz`) serves the same bytes,
but a pinned path is what lets you say which file you used.

```python
import alliance as a

meta = a.datafile("ORTHOLOGY-ALLIANCE")
print(meta)
path = a.fetch_file(meta)
info, header, rows = a.read_tsv(path)
print({k: info[k] for k in ("Alliance Database Version", "Date file generated (UTC)", "Orthology Filter")})
print(len(rows), "pairs;", header)
print([r for r in rows if r["Gene1ID"] == "HGNC:1100" and r["Gene2ID"] == "MGI:104537"][0])
```

```text
{'s3Path': '9.0.0/ORTHOLOGY-ALLIANCE/COMBINED/ORTHOLOGY-ALLIANCE_COMBINED_13.tsv.gz', 'md5': '7d091b84f3227ea576826ed1f02642e9', 'uploaded': '2026-04-05T03:34:59.977+00:00', 'releases': ['9.0.0', '9.1.0', '9.2.0', '9.3.0']}
{'Alliance Database Version': '9.0.0', 'Date file generated (UTC)': '2026-04-05 03:33', 'Orthology Filter': 'Stringent'}
986972 pairs; ['Gene1ID', 'Gene1Symbol', 'Gene1SpeciesTaxonID', 'Gene1SpeciesName', 'Gene2ID', 'Gene2Symbol', 'Gene2SpeciesTaxonID', 'Gene2SpeciesName', 'Algorithms', 'AlgorithmsMatch', 'OutOfAlgorithms', 'IsBestScore', 'IsBestRevScore']
{'Gene1ID': 'HGNC:1100', 'Gene1Symbol': 'BRCA1', 'Gene1SpeciesTaxonID': 'NCBITaxon:9606', 'Gene1SpeciesName': 'Homo sapiens', 'Gene2ID': 'MGI:104537', 'Gene2Symbol': 'Brca1', 'Gene2SpeciesTaxonID': 'NCBITaxon:10090', 'Gene2SpeciesName': 'Mus musculus', 'Algorithms': 'OrthoInspector|PANTHER|HGNC|InParanoid|Ensembl Compara|OMA|OrthoFinder|SonicParanoid|Hieranoid|PhylomeDB', 'AlgorithmsMatch': '10', 'OutOfAlgorithms': '10', 'IsBestScore': 'Yes', 'IsBestRevScore': 'Yes'}
```

The orthology file is 15 MB compressed (986,972 stringent pairs) and took 7–33 s to download on
2026-12-13. Two things to know. It holds only the **stringent** set; use the API for `all`.
And it is older than the release: the file serving releases 9.0.0 to 9.3.0 was generated on
2026-04-05 from database version 9.0.0, so the API and the file can disagree for genes
re-curated since. Other types follow the same pattern (`DISEASE-ALLIANCE`, and per-organism
sub-types in place of `COMBINED`); `datafile()` raises if the service does not return exactly
one valid record.

## Joining to other skills

Join on CURIEs, never on symbols: `Brca1`, `brca1` and `brca1.L` are three different genes in
three organisms. To go from a symbol to a CURIE, use the organism's own resolver (`ncbi-gene`
for human symbols to `HGNC:` via its cross-references, `ensembl` for Ensembl ids). `impc` keys
mouse genes on `MGI:` ids, so its results join directly. `hpo-monarch` uses `HGNC:` and
`MGI:` ids alongside MONDO, which maps to DOID through its cross-references; map the disease
term, do not match disease names. `gene-ontology` annotations use the same model-organism
CURIEs.

## Try it

Self-contained: it makes its own directory, writes the helper, and checks durable facts live,
then checks each guard against stubbed responses so a broken guard fails here.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > alliance.py <<'PYEOF'
"""Alliance of Genome Resources: gene, orthology, disease and phenotype lookups, and bulk files.

Standard library only. Every lookup confirms the gene exists before trusting an empty answer,
because the Alliance answers an unknown gene on its sub-endpoints with a well-formed empty page.
"""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://www.alliancegenome.org/api"
FMS = "https://fms.alliancegenome.org/api"
FILES = "https://download.alliancegenome.org"
UA = {"User-Agent": "heurekaskills-alliance/1.0 (+https://heurekaskills.com/alliance-genome/)"}
CURIE = re.compile(r"^[A-Za-z]+:[A-Za-z0-9_.:-]+$")
STRINGENCY = ("stringent", "moderate", "all")
PAGE = 500


class AllianceError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none'."""


class NotFound(AllianceError):
    """The Alliance says this identifier does not exist."""


def _request(url, body=None, tries=4):
    data = json.dumps(body).encode() if body is not None else None
    headers = dict(UA, Accept="application/json")
    if data is not None:
        headers["Content-Type"] = "application/json"
    last = None
    for attempt in range(tries):
        req = urllib.request.Request(url, data=data, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            try:
                payload = e.read()
            except (http.client.HTTPException, OSError):
                payload = b""
            if e.code in (429, 500, 502, 503, 504) and attempt < tries - 1:
                last = f"HTTP {e.code}"
                time.sleep(2 ** attempt * 2)
                continue
            return e.code, payload
        except (http.client.HTTPException, OSError) as e:
            last = f"{type(e).__name__}: {e}"
            time.sleep(2 ** attempt * 2)
    raise AllianceError(f"{url}: {last}")


def _json(url, body=None):
    status, raw = _request(url, body)
    try:
        doc = json.loads(raw)
    except ValueError:
        raise AllianceError(f"{url}: HTTP {status}, body is not JSON") from None
    return status, doc


def release():
    """The release the API is serving, e.g. {'releaseVersion': '9.3.0', 'releaseDate': ...}."""
    status, doc = _json(f"{API}/releaseInfo")
    if status != 200 or not isinstance(doc, dict) or not doc.get("releaseVersion"):
        raise AllianceError(f"releaseInfo: HTTP {status}, unexpected shape")
    return {"releaseVersion": doc["releaseVersion"], "releaseDate": doc.get("releaseDate")}


def gene(curie):
    """Gene summary. Raises NotFound for an unknown id, AllianceError for anything unexpected."""
    if not CURIE.match(curie or ""):
        raise ValueError(f"not a CURIE: {curie!r}")
    status, doc = _json(f"{API}/gene/{urllib.parse.quote(curie, safe=':')}")
    if status == 400 and isinstance(doc, dict) and any("No gene found" in str(m) for m in doc.get("errors", [])):
        raise NotFound(curie)
    g = doc.get("gene") if status == 200 and isinstance(doc, dict) else None
    if not isinstance(g, dict):
        raise AllianceError(f"gene {curie}: HTTP {status}, unexpected shape")
    if g.get("primaryExternalId") != curie:
        raise AllianceError(f"gene {curie}: answer is for {g.get('primaryExternalId')!r}")
    taxon = (g.get("taxon") or {}).get("curie")
    symbol = (g.get("geneSymbol") or {}).get("displayText")
    if not taxon or not symbol:
        raise AllianceError(f"gene {curie}: taxon or symbol missing")
    return {"id": curie, "symbol": symbol, "taxon": taxon,
            "provider": (g.get("dataProvider") or {}).get("abbreviation"), "agr_curie": g.get("curie")}


def _pages(path, params=None, body=None):
    """Every record of a paged endpoint. Checks the total, the page shape and repeats."""
    out, seen, total, page = [], set(), None, 1
    while True:
        q = dict(params or {}, limit=PAGE, page=page)
        status, doc = _json(f"{API}/{path}?{urllib.parse.urlencode(q)}", body)
        if status != 200 or not isinstance(doc, dict) or not isinstance(doc.get("total"), int):
            raise AllianceError(f"{path} page {page}: HTTP {status}, unexpected shape")
        if total is None:
            total = doc["total"]
        elif doc["total"] != total:
            raise AllianceError(f"{path}: total changed from {total} to {doc['total']} while paging")
        rows = doc.get("results", [])  # absent when total is 0; a short count is caught below
        if not isinstance(rows, list):
            raise AllianceError(f"{path} page {page}: results is not a list")
        for r in rows:
            key = r.get("uniqueId") or json.dumps(r, sort_keys=True)
            if key in seen:
                raise AllianceError(f"{path}: record repeated across pages")
            seen.add(key)
            out.append(r)
        if len(out) >= total or not rows:
            break
        page += 1
        if page > total // PAGE + 2:
            raise AllianceError(f"{path}: more pages than the total allows")
    if len(out) != total:
        raise AllianceError(f"{path}: collected {len(out)} of {total}")
    return out


def orthologs(curie, stringency="stringent"):
    """Orthologs of a gene with their evidence. stringency: stringent | moderate | all.

    The server's own filter accepts only 'stringent' and 'all' and answers anything else,
    'moderate' included, with an empty page, so this fetches 'all' and filters on the
    strictFilter/moderateFilter flags each record carries, as the Alliance web pages do.
    """
    if stringency not in STRINGENCY:
        raise ValueError(f"stringency must be one of {STRINGENCY}")
    gene(curie)
    rows = []
    for r in _pages(f"gene/{curie}/orthologs", {"filter.stringency": "all"}):
        o = r.get("geneToGeneOrthologyGenerated")
        if not isinstance(o, dict) or not isinstance(o.get("objectGene"), dict):
            raise AllianceError(f"orthologs {curie}: record without geneToGeneOrthologyGenerated")
        if (o.get("subjectGene") or {}).get("primaryExternalId") != curie:
            raise AllianceError(f"orthologs {curie}: record for another subject gene")
        strict, moderate = o.get("strictFilter"), o.get("moderateFilter")
        if not isinstance(strict, bool) or not isinstance(moderate, bool):
            raise AllianceError(f"orthologs {curie}: filter flags missing")
        if stringency == "stringent" and not strict:
            continue
        if stringency == "moderate" and not (strict or moderate):
            continue
        names = lambda k: sorted(m["name"] for m in o.get(k) or [])
        obj = o["objectGene"]
        rows.append({
            "ortholog": obj.get("primaryExternalId"), "symbol": (obj.get("geneSymbol") or {}).get("displayText"),
            "taxon": (obj.get("taxon") or {}).get("curie"),
            "best": (o.get("isBestScore") or {}).get("name"), "best_reverse": (o.get("isBestScoreReverse") or {}).get("name"),
            "confidence": (o.get("confidence") or {}).get("name"), "strict": strict, "moderate": moderate,
            "methods_matched": names("predictionMethodsMatched"),
            "methods_not_matched": names("predictionMethodsNotMatched"),
            "methods_not_called": names("predictionMethodsNotCalled"),
        })
    return rows


def diseases(curie):
    """Disease annotations made directly to a gene (Disease Ontology terms, relation, evidence, PMIDs)."""
    g = gene(curie)
    rows = []
    for r in _pages("disease", {"focusTaxonId": g["taxon"]}, body=[curie]):
        subj, obj = (r.get("subject") or {}).get("primaryExternalId"), r.get("object") or {}
        if subj != curie:
            raise AllianceError(f"diseases {curie}: annotation for {subj!r}")
        if not obj.get("curie") or not r.get("generatedRelationString"):
            raise AllianceError(f"diseases {curie}: annotation without a disease or relation")
        rows.append({
            "disease": obj["curie"], "name": obj.get("name"), "relation": r["generatedRelationString"],
            "evidence": sorted({e.get("abbreviation") or e.get("curie") for e in r.get("evidenceCodes") or []}),
            "pmids": sorted({p.get("referencedCurie") for p in r.get("pubmedPublications") or [] if p.get("referencedCurie")}),
        })
    return rows


def phenotypes(curie):
    """Phenotype statements for a gene, with the ontology terms and the subjects they were made on."""
    gene(curie)
    rows = []
    for r in _pages(f"gene/{curie}/phenotypes"):
        if (r.get("subject") or {}).get("primaryExternalId") != curie or not r.get("phenotypeStatement"):
            raise AllianceError(f"phenotypes {curie}: unexpected record")
        terms, subjects = set(), set()
        for a in r.get("primaryAnnotations") or []:
            terms.update(t["curie"] for t in a.get("phenotypeTerms") or [] if t.get("curie"))
            s = a.get("phenotypeAnnotationSubject") or {}
            subjects.add((s.get("type"), s.get("primaryExternalId")))
        rows.append({"statement": r["phenotypeStatement"], "terms": sorted(terms),
                     "subjects": sorted(x for x in subjects if x[1])})
    return rows


def datafile(data_type, sub_type="COMBINED"):
    """Latest bulk-file record from the Alliance file service: s3Path, md5 of the UNCOMPRESSED data, releases."""
    status, doc = _json(f"{FMS}/datafile/by/{data_type}/{sub_type}?latest=true")
    if status != 200 or not isinstance(doc, list) or len(doc) != 1:
        raise AllianceError(f"datafile {data_type}/{sub_type}: HTTP {status}, unexpected shape")
    d = doc[0]
    if not d.get("s3Path") or not re.fullmatch(r"[0-9a-f]{32}", d.get("md5Sum") or "") or not d.get("valid"):
        raise AllianceError(f"datafile {data_type}/{sub_type}: missing s3Path or md5Sum, or not valid")
    return {"s3Path": d["s3Path"], "md5": d["md5Sum"], "uploaded": d.get("uploadDate"),
            "releases": sorted(r["releaseVersion"] for r in d.get("releaseVersions") or [])}


def fetch_file(meta, dest_dir="."):
    """Download a bulk file by its pinned s3Path and check the md5 of its decompressed content.

    A cached copy is reused only if it decompresses to the published md5; otherwise it is
    fetched again. The new file is written to a unique temp name and renamed into place only
    after the check passes.
    """
    path = os.path.join(dest_dir, os.path.basename(meta["s3Path"]))

    def ok(p):
        h = hashlib.md5()
        try:
            with gzip.open(p, "rb") as f:
                for chunk in iter(lambda: f.read(1 << 20), b""):
                    h.update(chunk)
        except (OSError, EOFError):
            return False
        return h.hexdigest() == meta["md5"]

    if os.path.exists(path):
        if ok(path):
            return path
        os.remove(path)
    url = f"{FILES}/{meta['s3Path']}"
    fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as out:
            req = urllib.request.Request(url, headers=UA)
            try:
                with urllib.request.urlopen(req, timeout=300) as r:
                    if r.status != 200:
                        raise AllianceError(f"{url}: HTTP {r.status}")
                    for chunk in iter(lambda: r.read(1 << 20), b""):
                        out.write(chunk)
            except (http.client.HTTPException, OSError) as e:
                raise AllianceError(f"{url}: {type(e).__name__}: {e}") from None
        if not ok(tmp):
            raise AllianceError(f"{url}: decompressed md5 does not match {meta['md5']}")
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    return path


def read_tsv(path):
    """Header comment block (as a dict) and data rows of an Alliance bulk TSV."""
    meta, rows, header = {}, [], None
    with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
        for line in f:
            line = line.rstrip("\n")
            if line.startswith("#"):
                m = re.match(r"#\s*([^:]+):\s*(.*)", line)
                if m:
                    meta[m.group(1).strip()] = m.group(2).strip()
                continue
            cells = line.split("\t")
            if header is None:
                header = cells
                continue
            if len(cells) != len(header):
                raise AllianceError(f"{path}: row with {len(cells)} fields, header has {len(header)}")
            rows.append(dict(zip(header, cells)))
    if header is None or not rows:
        raise AllianceError(f"{path}: no header or no rows")
    return meta, header, rows
PYEOF
python3 -I -B - <<'EOF'
import json, sys
sys.path.insert(0, ".")
import alliance as a

def check(cond, msg):
    if not cond:
        sys.exit(f"FAILED: {msg}")
    print("ok  ", msg)

# live: identity, unknown ids, orthology with evidence, disease and phenotype annotations
rel = a.release()
check(rel["releaseVersion"].count(".") == 2, f"API serving release {rel['releaseVersion']}")
g = a.gene("HGNC:1100")
check((g["id"], g["symbol"], g["taxon"]) == ("HGNC:1100", "BRCA1", "NCBITaxon:9606"), "HGNC:1100 is human BRCA1")
try:
    a.gene("HGNC:9999999"); check(False, "unknown gene raises NotFound")
except a.NotFound:
    check(True, "unknown gene raises NotFound")
try:
    a.orthologs("HGNC:9999999"); check(False, "orthologs of an unknown gene raise NotFound, not []")
except a.NotFound:
    check(True, "orthologs of an unknown gene raise NotFound, not []")
st, al = a.orthologs("HGNC:1100", "stringent"), a.orthologs("HGNC:1100", "all")
pair = [r for r in st if r["ortholog"] == "MGI:104537"]
check(len(pair) == 1 and pair[0]["best"] == "Yes" and pair[0]["best_reverse"] == "Yes", "BRCA1 -> MGI:104537 is a stringent best/best-reverse pair")
check("PANTHER" in pair[0]["methods_matched"] and isinstance(pair[0]["methods_not_called"], list), "the pair keeps its method evidence")
check({r["ortholog"] for r in st} <= {r["ortholog"] for r in al} and len(al) > len(st), "'all' is a strict superset of 'stringent'")
check(all(r["strict"] for r in st) and any(not r["strict"] for r in al), "stringency filtering follows strictFilter")
ds = a.diseases("HGNC:1100")
check(any(d["disease"] == "DOID:1612" and d["relation"] == "is_implicated_in" for d in ds), "BRCA1 is_implicated_in breast cancer (DOID:1612)")
check(all(d["disease"].startswith("DOID:") for d in ds), "disease terms are DOID CURIEs")
ps = a.phenotypes("MGI:104537")
check(ps and all(p["terms"] and all(t.startswith("MP:") for t in p["terms"]) for p in ps), "mouse Brca1 phenotypes carry MP terms")

# stubbed: each guard must fire
real = a._request
def stub(*responses):
    it = iter(responses)
    a._request = lambda url, body=None, tries=4: next(it)
def raises(exc, fn, msg):
    try:
        fn()
    except exc:
        check(True, msg)
    else:
        check(False, msg)
    finally:
        a._request = real
G = (200, json.dumps({"gene": {"primaryExternalId": "MGI:1", "geneSymbol": {"displayText": "x"}, "taxon": {"curie": "NCBITaxon:10090"}}}).encode())
page = lambda total, rows: (200, json.dumps({"total": total, "results": rows}).encode() if rows is not None else json.dumps({"total": total}).encode())
ph = lambda uid: {"uniqueId": uid, "subject": {"primaryExternalId": "MGI:1"}, "phenotypeStatement": "s", "primaryAnnotations": []}
stub((200, json.dumps({"gene": {"primaryExternalId": "MGI:2", "geneSymbol": {"displayText": "x"}, "taxon": {"curie": "t"}}}).encode()))
raises(a.AllianceError, lambda: a.gene("MGI:1"), "a gene answer for another id is refused")
stub((200, b"<html>maintenance</html>"))
raises(a.AllianceError, lambda: a.gene("MGI:1"), "a non-JSON body is a failure")
stub(G, page(3, None))
raises(a.AllianceError, lambda: a.phenotypes("MGI:1"), "a page with total 3 and no results is a failure, not []")
a.PAGE = 1
stub(G, page(2, [ph("u1")]), page(3, [ph("u2")]))
raises(a.AllianceError, lambda: a.phenotypes("MGI:1"), "a total that changes while paging is refused")
stub(G, page(2, [ph("u1")]), page(2, [ph("u1")]))
raises(a.AllianceError, lambda: a.phenotypes("MGI:1"), "a record repeated across pages is refused")
a.PAGE = 500
o = lambda gid, strict, moderate: {"geneToGeneOrthologyGenerated": {"subjectGene": {"primaryExternalId": "MGI:1"}, "objectGene": {"primaryExternalId": gid}, "strictFilter": strict, "moderateFilter": moderate}}
stub(G, page(3, [o("A", True, True), o("B", False, True), o("C", False, False)]))
got = [r["ortholog"] for r in a.orthologs("MGI:1", "moderate")]
a._request = real
check(got == ["A", "B"], "moderate keeps strict or moderate pairs, filtered client-side")
stub(G, page(1, [{"geneToGeneOrthologyGenerated": {"subjectGene": {"primaryExternalId": "MGI:9"}, "objectGene": {}, "strictFilter": True, "moderateFilter": True}}]))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "an ortholog record for another subject gene is refused")
raises(ValueError, lambda: a.orthologs("MGI:1", "moderat"), "a misspelled stringency raises instead of returning []")

# bulk file: a wrong md5 is refused and nothing is left behind
import os
meta = {"s3Path": "9.0.0/ORTHOLOGY-ALLIANCE/COMBINED/ORTHOLOGY-ALLIANCE_COMBINED_13.tsv.gz", "md5": "0" * 32}
os.makedirs("bad", exist_ok=True)
raises(a.AllianceError, lambda: a.fetch_file(meta, "bad"), "a file whose decompressed md5 does not match is refused")
check(os.listdir("bad") == [], "the refused download leaves no file behind")
print("all checks passed")
EOF
```

## Sources

- Alliance of Genome Resources: https://www.alliancegenome.org/ (API base `https://www.alliancegenome.org/api`; release `/api/releaseInfo`).
- File service: `https://fms.alliancegenome.org/api/datafile/by/<TYPE>/<SUBTYPE>?latest=true`; files at `https://download.alliancegenome.org/<s3Path>`.
- Licence: AllianceMine footer (CC BY 4.0), https://github.com/alliance-genome/alliancemine/blob/master/webapp/src/main/webapp/footer.jsp; gene-page bioschemas markup in the Alliance web app.
- The web app's own API calls, including the `filter.stringency=all` orthology request and the stringency logic: https://github.com/alliance-genome/agr_ui (`src/hooks/useGeneOrthology.js`, `src/lib/utils.js`).
- Alliance of Genome Resources Consortium. Alliance of Genome Resources Portal: unified model organism research platform. Nucleic Acids Res 2020. PMID:31552413.
- Alliance of Genome Resources Consortium. Harmonizing model organism data in the Alliance of Genome Resources. Genetics 2022. PMID:35380658.
- Alliance of Genome Resources Consortium. Updates to the Alliance of Genome Resources central infrastructure. Genetics 2024. PMID:38552170.
