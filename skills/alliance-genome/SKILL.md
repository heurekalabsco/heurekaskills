---
name: alliance-genome
description: Look up model-organism genes in the Alliance of Genome Resources (MGI, RGD, ZFIN, FlyBase, WormBase, SGD, Xenbase; CC BY 4.0) — orthologs with their prediction-method evidence and stringency, Disease Ontology associations with relation, NOT flag, basis and evidence, and phenotypes, via the free API or md5-checked bulk files
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, model-organisms, orthology, disease-models, phenotypes]
covers: [alliance of genome resources, alliance genome, agr, model organism, mgi, rgd, zfin, flybase, wormbase, sgd, xenbase, mouse, rat, zebrafish, drosophila, c. elegans, yeast, xenopus, orthology, ortholog, ortholog evidence, panther, ensembl compara, best reciprocal, disease ontology, doid, disease model, phenotype, mammalian phenotype ontology]
papers: [PMID:31552413, PMID:35380658, PMID:38552170]
access: [open]
datasets: [https://www.alliancegenome.org/api/releaseInfo, https://www.alliancegenome.org/api/gene/HGNC:1100, "https://www.alliancegenome.org/api/gene/HGNC:1100/orthologs?filter.stringency=all&limit=500&page=1", "https://www.alliancegenome.org/api/gene/MGI:104537/phenotypes?limit=500&page=1", https://www.alliancegenome.org/api/gene/SGD:S000003148, "https://fms.alliancegenome.org/api/datafile/by/ORTHOLOGY-ALLIANCE/COMBINED?latest=true", https://download.alliancegenome.org/9.0.0/ORTHOLOGY-ALLIANCE/COMBINED/ORTHOLOGY-ALLIANCE_COMBINED_13.tsv.gz]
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

The Alliance's "Privacy, Warranty, Licensing, and Data Preservation Commitment" page
(https://www.alliancegenome.org/privacy-warranty-licensing, last modified 2025-12-22) says, under
Data: "All annotations and data produced by Alliance members that are accessible from
alliancegenome.org are distributed under a CC BY 4.0 license. Different licensing and copyright
terms may apply for data provided by these resources that are not distributed by the Alliance."
That covers what this page uses: the API at `alliancegenome.org/api` and the files the Alliance
distributes through its downloads page and file service. It does not cover data you fetch from a
member database's own site, and ontology terms carry their ontology's licence (most are CC0 or
CC BY, per the same page). The page also disclaims warranty: data is provided "as is".

Cite the Alliance (the papers in this page's frontmatter). Where you use one organism's curation,
cite the member database too: API gene and annotation records name it in `dataProvider` (or
`providers` on disease rows). The bulk orthology file carries no provider column; its pairs are
computed by the Alliance from the listed prediction methods.

## The data model

- **Gene.** Looked up by its home CURIE. The Alliance also assigns an internal `AGRKB:` id; do
  not join on it. Human genes are curated inside the Alliance by RGD, so `HGNC:1100` reports
  `dataProvider: RGD`. That is expected, not a mix-up.
- **Ortholog pair.** Subject gene, object gene, `predictionMethodsMatched`,
  `predictionMethodsNotMatched`, `predictionMethodsNotCalled`, `isBestScore`,
  `isBestScoreReverse`, `confidence`, and two booleans, `strictFilter` and `moderateFilter`.
- **Disease association.** Gene, DOID term, `generatedRelationString` (including NOT and
  via-orthology relations), `basedOnGenes`, `diseaseQualifiers`, evidence codes (ECO curies, with
  GO-style abbreviations such as `IMP`, `IDA`, `IAGP`), PubMed ids. The same gene and term can
  appear more than once with different relations, qualifiers or evidence; keep each row.
- **Phenotype annotation.** A `phenotypeStatement` and its primary annotations, each with its
  ontology terms and the subject it was made on, which for mouse is usually a genotype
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
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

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
    """The release the API is serving, e.g. {'releaseVersion': '9.3.0', 'releaseDate': '2026-12-10T...'}."""
    status, doc = _json(f"{API}/releaseInfo")
    ver = doc.get("releaseVersion") if status == 200 and isinstance(doc, dict) else None
    date = doc.get("releaseDate") if isinstance(doc, dict) else None
    if not isinstance(ver, str) or not re.fullmatch(r"\d+\.\d+\.\d+", ver) \
            or not isinstance(date, str) or not re.match(r"\d{4}-\d{2}-\d{2}", date):
        raise AllianceError(f"releaseInfo: HTTP {status}, no well-formed releaseVersion and releaseDate")
    return {"releaseVersion": ver, "releaseDate": date}


def _ident(obj):
    """An entity's identifier as the Alliance's own pages pick it: primaryExternalId, else modInternalId, else curie."""
    if not isinstance(obj, dict):
        return None
    return obj.get("primaryExternalId") or obj.get("modInternalId") or obj.get("curie")


def gene(curie):
    """Gene summary. Raises NotFound for an unknown id, AllianceError for anything unexpected."""
    if not CURIE.match(curie or ""):
        raise ValueError(f"not a CURIE: {curie!r}")
    status, doc = _json(f"{API}/gene/{urllib.parse.quote(curie, safe=':')}")
    if status == 400 and isinstance(doc, dict) and any("No gene found" in str(m) for m in doc.get("errors") or []):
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


def _pages(path, key, params=None, body=None):
    """Every record of a paged endpoint, in order.

    key(record) must return a stable identity for the record (raise AllianceError if it cannot);
    a key seen twice is a repeat. The page cap comes from the total and the page size the server
    actually returned, not the size requested.
    """
    out, seen, total, page, size = [], set(), None, 1, None
    while True:
        q = dict(params or {}, limit=PAGE, page=page)
        status, doc = _json(f"{API}/{path}?{urllib.parse.urlencode(q)}", body)
        t = doc.get("total") if status == 200 and isinstance(doc, dict) else None
        if isinstance(doc, dict) and doc.get("errors"):
            raise AllianceError(f"{path} page {page}: the server reported errors: {doc['errors']}")
        if type(t) is not int or t < 0:
            raise AllianceError(f"{path} page {page}: HTTP {status}, no non-negative integer total")
        if total is None:
            total = t
        elif t != total:
            raise AllianceError(f"{path}: total changed from {total} to {t} while paging")
        rows = doc.get("results", [])  # absent when the total is 0; a short count is caught below
        if not isinstance(rows, list) or any(not isinstance(r, dict) for r in rows):
            raise AllianceError(f"{path} page {page}: results is not a list of records")
        for r in rows:
            k = key(r)
            if k in seen:
                raise AllianceError(f"{path}: record {k!r} repeated across pages")
            seen.add(k)
            out.append(r)
        if len(out) >= total or not rows:
            break
        size = size or len(rows)
        page += 1
        if page > -(-total // size) + 1:
            raise AllianceError(f"{path}: more pages than the total ({total}) and page size ({size}) allow")
    if len(out) != total:
        raise AllianceError(f"{path}: collected {len(out)} of {total}")
    return out


def _methods(o, where):
    """The three method lists of an ortholog pair.

    predictionMethodsMatched must be present and non-empty: a pair exists because at least one
    method called it. The API leaves predictionMethodsNotMatched and predictionMethodsNotCalled
    out when they would be empty (measured on 2026-12-13: a Xenbase-curated pair carries only
    'Matched: [Xenbase]'), so an absent list there is empty; a present one must be a list of
    named methods, and no method may sit in two lists.
    """
    out = {}
    for field in ("predictionMethodsMatched", "predictionMethodsNotMatched", "predictionMethodsNotCalled"):
        v = o.get(field, [] if field != "predictionMethodsMatched" else None)
        if not isinstance(v, list) or any(not isinstance(m, dict) or not m.get("name") for m in v):
            raise AllianceError(f"{where}: {field} missing or malformed")
        out[field] = sorted(m["name"] for m in v)
    if not out["predictionMethodsMatched"]:
        raise AllianceError(f"{where}: no method matched this pair")
    names = [n for v in out.values() for n in v]
    if len(names) != len(set(names)):
        raise AllianceError(f"{where}: a method appears in more than one list")
    return out


def orthologs(curie, stringency="stringent"):
    """Orthologs of a gene with their evidence. stringency: stringent | moderate | all.

    The server's own filter accepts only 'stringent' and 'all' and answers anything else,
    'moderate' included, with an empty page, so this fetches 'all' and filters on the
    strictFilter/moderateFilter flags each record carries, as the Alliance web pages do:
    stringent = strictFilter; moderate = moderateFilter or strictFilter; all = every pair.
    """
    if stringency not in STRINGENCY:
        raise ValueError(f"stringency must be one of {STRINGENCY}")
    gene(curie)

    def gen(r):
        o = r.get("geneToGeneOrthologyGenerated")
        if not isinstance(o, dict):
            raise AllianceError(f"orthologs {curie}: record without geneToGeneOrthologyGenerated")
        return o

    def key(r):
        o = gen(r)
        subj, obj = _ident(o.get("subjectGene")), _ident(o.get("objectGene"))
        if subj != curie:
            raise AllianceError(f"orthologs {curie}: record for subject gene {subj!r}")
        if not obj:
            raise AllianceError(f"orthologs {curie}: record with no ortholog identifier")
        return (subj, obj)

    rows = []
    for r in _pages(f"gene/{curie}/orthologs", key, {"filter.stringency": "all"}):
        o, where = gen(r), f"orthologs {curie}"
        strict, moderate = o.get("strictFilter"), o.get("moderateFilter")
        if not isinstance(strict, bool) or not isinstance(moderate, bool):
            raise AllianceError(f"{where}: filter flags missing")
        best, rev = (o.get("isBestScore") or {}).get("name"), (o.get("isBestScoreReverse") or {}).get("name")
        if best not in ("Yes", "No") or rev not in ("Yes", "No"):
            raise AllianceError(f"{where}: best-score flags missing")
        m = _methods(o, where)
        if stringency == "stringent" and not strict:
            continue
        if stringency == "moderate" and not (strict or moderate):
            continue
        obj = o["objectGene"]
        rows.append({
            "ortholog": _ident(obj), "symbol": (obj.get("geneSymbol") or {}).get("displayText"),
            "taxon": (obj.get("taxon") or {}).get("curie"), "best": best, "best_reverse": rev,
            "confidence": (o.get("confidence") or {}).get("name"), "strict": strict, "moderate": moderate,
            "methods_matched": m["predictionMethodsMatched"],
            "methods_not_matched": m["predictionMethodsNotMatched"],
            "methods_not_called": m["predictionMethodsNotCalled"],
        })
    return rows


def diseases(curie, include_not=True):
    """Disease associations the Alliance lists for a gene.

    Each row keeps the relation as the Alliance generates it (for example is_implicated_in,
    is_marker_for, is_implicated_via_orthology, is_not_implicated_in), 'negated' for NOT
    annotations, 'via_orthology' when the relation says so, 'based_on' (the genes, usually
    human, an SGD association rests on), the disease qualifiers, and the full ECO evidence
    curies. NOT annotations are included by default (includeNegation=true); pass
    include_not=False to leave them out.
    """
    g = gene(curie)
    params = {"focusTaxonId": g["taxon"]}
    if include_not:
        params["includeNegation"] = "true"

    def key(r):
        if _ident(r.get("subject")) != curie:
            raise AllianceError(f"diseases {curie}: annotation for {_ident(r.get('subject'))!r}")
        if not (r.get("object") or {}).get("curie") or not r.get("generatedRelationString"):
            raise AllianceError(f"diseases {curie}: annotation without a disease or relation")
        return r.get("uniqueId") or json.dumps([r["object"]["curie"], r["generatedRelationString"],
                                                 r.get("evidenceCodes"), r.get("basedOnGenes")], sort_keys=True)

    rows = []
    for r in _pages("disease", key, params, body=[curie]):
        rel = r["generatedRelationString"]
        ev = r.get("evidenceCodes") or []
        if any(not isinstance(e, dict) or not e.get("curie") for e in ev):
            raise AllianceError(f"diseases {curie}: evidence code without a curie")
        rows.append({
            "disease": r["object"]["curie"], "name": r["object"].get("name"), "relation": rel,
            "negated": "_not_" in f"_{rel}_", "via_orthology": "orthology" in rel,
            "based_on": _based_on(r, curie),
            "qualifiers": sorted(r.get("diseaseQualifiers") or []),
            "evidence": sorted((e["curie"], e.get("abbreviation")) for e in ev),
            "pmids": sorted({p.get("referencedCurie") for p in r.get("pubmedPublications") or [] if p.get("referencedCurie")}),
        })
    return rows


def _based_on(r, curie):
    ids = [_ident(b) for b in r.get("basedOnGenes") or []]
    if any(not i for i in ids):
        raise AllianceError(f"diseases {curie}: a basedOnGenes entry has no identifier")
    return sorted(ids)


def phenotypes(curie):
    """Phenotype statements for a gene. Each statement lists its annotations, and each annotation
    keeps its ontology terms paired with the subject (gene, allele or genotype) it was made on."""
    gene(curie)

    def key(r):
        if _ident(r.get("subject")) != curie or not r.get("phenotypeStatement"):
            raise AllianceError(f"phenotypes {curie}: unexpected record")
        return r.get("uniqueId") or json.dumps([r["phenotypeStatement"], r.get("primaryAnnotations")], sort_keys=True, default=str)

    rows = []
    for r in _pages(f"gene/{curie}/phenotypes", key):
        anns = []
        for a in r.get("primaryAnnotations") or []:
            s = a.get("phenotypeAnnotationSubject") if isinstance(a, dict) else None
            sid = _ident(s)
            if not sid:
                raise AllianceError(f"phenotypes {curie}: annotation without a subject identifier")
            raw = a.get("phenotypeTerms") or []
            if any(not isinstance(t, dict) or not t.get("curie") for t in raw):
                raise AllianceError(f"phenotypes {curie}: a phenotype term has no curie")
            terms = sorted(t["curie"] for t in raw)
            anns.append({"subject": sid, "subject_type": s.get("type"), "terms": terms})
        rows.append({"statement": r["phenotypeStatement"], "annotations": anns,
                     "terms": sorted({t for x in anns for t in x["terms"]})})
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
        except (OSError, EOFError, zlib.error):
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
    with gzip.open(path, "rt", encoding="utf-8") as f:   # universal newlines: CRLF and LF both parse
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

Each pair keeps three method lists. `methods_matched` is never empty: a pair exists because a
method called it. The API omits the other two lists when they would be empty, so the curated
`Xenbase:XB-GENE-6254021` pair (matched by Xenbase alone) has `methods_not_matched: []` and
`methods_not_called: []`; the helper refuses a pair with no matched method, or with a method in
two lists.

The two fly genes appear only under `all`: they pass neither filter, so treat them as weak
candidates and read their `methods_matched` before using them. In seven genes checked on
2026-12-13 (BRCA1, TP53, KRAS, EGFR, APP, NOTCH1, mouse Pax6) the moderate set equalled the
stringent set; the option is kept because the Alliance's pages offer it.

Diseases and phenotypes:

```python
import alliance as a

ds = a.diseases("HGNC:1100")
print(len(ds), "disease associations;", sum(d["negated"] for d in ds), "NOT")
for d in ds:
    if d["disease"] == "DOID:1612" or d["negated"]:
        print(d)
print(a.diseases("SGD:S000003148"))
ps = a.phenotypes("MGI:104537")
print(len(ps), "phenotype statements; one with several genotypes:")
print([p for p in ps if len(p["annotations"]) > 2][0])
```

```text
31 disease associations; 1 NOT
{'disease': 'DOID:1612', 'name': 'breast cancer', 'relation': 'is_implicated_in', 'negated': False, 'via_orthology': False, 'based_on': [], 'qualifiers': ['susceptibility_to'], 'evidence': [('ECO:0007191', 'IAGP')], 'pmids': ['PMID:7907678']}
{'disease': 'DOID:1612', 'name': 'breast cancer', 'relation': 'is_implicated_in', 'negated': False, 'via_orthology': False, 'based_on': [], 'qualifiers': [], 'evidence': [('ECO:0000314', 'IDA'), ('ECO:0000315', 'IMP'), ('ECO:0007191', 'IAGP')], 'pmids': ['PMID:17384678', 'PMID:18269736', 'PMID:27211102', 'PMID:9167459']}
{'disease': 'DOID:1612', 'name': 'breast cancer', 'relation': 'is_marker_for', 'negated': False, 'via_orthology': False, 'based_on': [], 'qualifiers': ['susceptibility_to'], 'evidence': [('ECO:0000270', 'IEP')], 'pmids': ['PMID:18204050']}
{'disease': 'DOID:10283', 'name': 'prostate cancer', 'relation': 'is_not_implicated_in', 'negated': True, 'via_orthology': False, 'based_on': [], 'qualifiers': [], 'evidence': [('ECO:0007191', 'IAGP')], 'pmids': ['PMID:10398279']}
[{'disease': 'DOID:0060081', 'name': 'triple-negative breast cancer', 'relation': 'is_implicated_in', 'negated': False, 'via_orthology': False, 'based_on': ['HGNC:12558'], 'qualifiers': [], 'evidence': [('ECO:0000250', 'ISS')], 'pmids': ['PMID:28165887']}]
116 phenotype statements; one with several genotypes:
{'statement': 'abnormal branching of the mammary ductal tree', 'annotations': [{'subject': 'MGI:2176785', 'subject_type': 'AffectedGenomicModel', 'terms': ['MP:0000662']}, {'subject': 'MGI:2176784', 'subject_type': 'AffectedGenomicModel', 'terms': ['MP:0000662']}, {'subject': 'MGI:4418221', 'subject_type': 'AffectedGenomicModel', 'terms': ['MP:0000662']}], 'terms': ['MP:0000662']}
```

The disease query is a `POST` of a JSON list of gene CURIEs to
`/api/disease?focusTaxonId=<taxon>&includeNegation=true`, which is how the Alliance's gene pages
ask for it; there is no `GET /api/gene/{id}/diseases`. Each row keeps:

- the relation exactly as the Alliance generates it: `is_implicated_in`, `is_marker_for`,
  `is_implicated_via_orthology`, `is_marker_via_orthology`, `is_not_implicated_in` and others.
  `negated` marks NOT annotations, which the query returns because of `includeNegation=true`
  (pass `include_not=False` to leave them out, as the Alliance's pages do by default);
  `via_orthology` marks relations that say so.
- `based_on`: the genes an association rests on. SGD uses orthology to human genes to associate
  yeast genes with disease, so a yeast row names the human gene (`SGD:S000003148` → `HGNC:12558`).
- `qualifiers` (`susceptibility_to`, `disease_progression_of`, …) and the full ECO evidence
  curies with their abbreviations. The same gene and disease can appear on several rows with
  different relations, qualifiers or evidence; keep each.

What the gene query does not return, measured on 2026-12-13: `/api/disease/DOID:1612/genes`
lists yeast `SGD:S000001550` with `is_marker_via_orthology`, but the gene query for that gene
returns no rows. To find genes associated with a disease, including those orthology-inferred
rows, query from the disease side: `GET /api/disease/{DOID}/genes` (paged the same way).

Phenotypes keep each annotation's terms with the subject it was made on, which for mouse is
usually a genotype (`AffectedGenomicModel`) rather than the gene. A subject is identified by
`primaryExternalId`, else `modInternalId`, else the Alliance curie, the order the Alliance's own
pages use.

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
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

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
    """The release the API is serving, e.g. {'releaseVersion': '9.3.0', 'releaseDate': '2026-12-10T...'}."""
    status, doc = _json(f"{API}/releaseInfo")
    ver = doc.get("releaseVersion") if status == 200 and isinstance(doc, dict) else None
    date = doc.get("releaseDate") if isinstance(doc, dict) else None
    if not isinstance(ver, str) or not re.fullmatch(r"\d+\.\d+\.\d+", ver) \
            or not isinstance(date, str) or not re.match(r"\d{4}-\d{2}-\d{2}", date):
        raise AllianceError(f"releaseInfo: HTTP {status}, no well-formed releaseVersion and releaseDate")
    return {"releaseVersion": ver, "releaseDate": date}


def _ident(obj):
    """An entity's identifier as the Alliance's own pages pick it: primaryExternalId, else modInternalId, else curie."""
    if not isinstance(obj, dict):
        return None
    return obj.get("primaryExternalId") or obj.get("modInternalId") or obj.get("curie")


def gene(curie):
    """Gene summary. Raises NotFound for an unknown id, AllianceError for anything unexpected."""
    if not CURIE.match(curie or ""):
        raise ValueError(f"not a CURIE: {curie!r}")
    status, doc = _json(f"{API}/gene/{urllib.parse.quote(curie, safe=':')}")
    if status == 400 and isinstance(doc, dict) and any("No gene found" in str(m) for m in doc.get("errors") or []):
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


def _pages(path, key, params=None, body=None):
    """Every record of a paged endpoint, in order.

    key(record) must return a stable identity for the record (raise AllianceError if it cannot);
    a key seen twice is a repeat. The page cap comes from the total and the page size the server
    actually returned, not the size requested.
    """
    out, seen, total, page, size = [], set(), None, 1, None
    while True:
        q = dict(params or {}, limit=PAGE, page=page)
        status, doc = _json(f"{API}/{path}?{urllib.parse.urlencode(q)}", body)
        t = doc.get("total") if status == 200 and isinstance(doc, dict) else None
        if isinstance(doc, dict) and doc.get("errors"):
            raise AllianceError(f"{path} page {page}: the server reported errors: {doc['errors']}")
        if type(t) is not int or t < 0:
            raise AllianceError(f"{path} page {page}: HTTP {status}, no non-negative integer total")
        if total is None:
            total = t
        elif t != total:
            raise AllianceError(f"{path}: total changed from {total} to {t} while paging")
        rows = doc.get("results", [])  # absent when the total is 0; a short count is caught below
        if not isinstance(rows, list) or any(not isinstance(r, dict) for r in rows):
            raise AllianceError(f"{path} page {page}: results is not a list of records")
        for r in rows:
            k = key(r)
            if k in seen:
                raise AllianceError(f"{path}: record {k!r} repeated across pages")
            seen.add(k)
            out.append(r)
        if len(out) >= total or not rows:
            break
        size = size or len(rows)
        page += 1
        if page > -(-total // size) + 1:
            raise AllianceError(f"{path}: more pages than the total ({total}) and page size ({size}) allow")
    if len(out) != total:
        raise AllianceError(f"{path}: collected {len(out)} of {total}")
    return out


def _methods(o, where):
    """The three method lists of an ortholog pair.

    predictionMethodsMatched must be present and non-empty: a pair exists because at least one
    method called it. The API leaves predictionMethodsNotMatched and predictionMethodsNotCalled
    out when they would be empty (measured on 2026-12-13: a Xenbase-curated pair carries only
    'Matched: [Xenbase]'), so an absent list there is empty; a present one must be a list of
    named methods, and no method may sit in two lists.
    """
    out = {}
    for field in ("predictionMethodsMatched", "predictionMethodsNotMatched", "predictionMethodsNotCalled"):
        v = o.get(field, [] if field != "predictionMethodsMatched" else None)
        if not isinstance(v, list) or any(not isinstance(m, dict) or not m.get("name") for m in v):
            raise AllianceError(f"{where}: {field} missing or malformed")
        out[field] = sorted(m["name"] for m in v)
    if not out["predictionMethodsMatched"]:
        raise AllianceError(f"{where}: no method matched this pair")
    names = [n for v in out.values() for n in v]
    if len(names) != len(set(names)):
        raise AllianceError(f"{where}: a method appears in more than one list")
    return out


def orthologs(curie, stringency="stringent"):
    """Orthologs of a gene with their evidence. stringency: stringent | moderate | all.

    The server's own filter accepts only 'stringent' and 'all' and answers anything else,
    'moderate' included, with an empty page, so this fetches 'all' and filters on the
    strictFilter/moderateFilter flags each record carries, as the Alliance web pages do:
    stringent = strictFilter; moderate = moderateFilter or strictFilter; all = every pair.
    """
    if stringency not in STRINGENCY:
        raise ValueError(f"stringency must be one of {STRINGENCY}")
    gene(curie)

    def gen(r):
        o = r.get("geneToGeneOrthologyGenerated")
        if not isinstance(o, dict):
            raise AllianceError(f"orthologs {curie}: record without geneToGeneOrthologyGenerated")
        return o

    def key(r):
        o = gen(r)
        subj, obj = _ident(o.get("subjectGene")), _ident(o.get("objectGene"))
        if subj != curie:
            raise AllianceError(f"orthologs {curie}: record for subject gene {subj!r}")
        if not obj:
            raise AllianceError(f"orthologs {curie}: record with no ortholog identifier")
        return (subj, obj)

    rows = []
    for r in _pages(f"gene/{curie}/orthologs", key, {"filter.stringency": "all"}):
        o, where = gen(r), f"orthologs {curie}"
        strict, moderate = o.get("strictFilter"), o.get("moderateFilter")
        if not isinstance(strict, bool) or not isinstance(moderate, bool):
            raise AllianceError(f"{where}: filter flags missing")
        best, rev = (o.get("isBestScore") or {}).get("name"), (o.get("isBestScoreReverse") or {}).get("name")
        if best not in ("Yes", "No") or rev not in ("Yes", "No"):
            raise AllianceError(f"{where}: best-score flags missing")
        m = _methods(o, where)
        if stringency == "stringent" and not strict:
            continue
        if stringency == "moderate" and not (strict or moderate):
            continue
        obj = o["objectGene"]
        rows.append({
            "ortholog": _ident(obj), "symbol": (obj.get("geneSymbol") or {}).get("displayText"),
            "taxon": (obj.get("taxon") or {}).get("curie"), "best": best, "best_reverse": rev,
            "confidence": (o.get("confidence") or {}).get("name"), "strict": strict, "moderate": moderate,
            "methods_matched": m["predictionMethodsMatched"],
            "methods_not_matched": m["predictionMethodsNotMatched"],
            "methods_not_called": m["predictionMethodsNotCalled"],
        })
    return rows


def diseases(curie, include_not=True):
    """Disease associations the Alliance lists for a gene.

    Each row keeps the relation as the Alliance generates it (for example is_implicated_in,
    is_marker_for, is_implicated_via_orthology, is_not_implicated_in), 'negated' for NOT
    annotations, 'via_orthology' when the relation says so, 'based_on' (the genes, usually
    human, an SGD association rests on), the disease qualifiers, and the full ECO evidence
    curies. NOT annotations are included by default (includeNegation=true); pass
    include_not=False to leave them out.
    """
    g = gene(curie)
    params = {"focusTaxonId": g["taxon"]}
    if include_not:
        params["includeNegation"] = "true"

    def key(r):
        if _ident(r.get("subject")) != curie:
            raise AllianceError(f"diseases {curie}: annotation for {_ident(r.get('subject'))!r}")
        if not (r.get("object") or {}).get("curie") or not r.get("generatedRelationString"):
            raise AllianceError(f"diseases {curie}: annotation without a disease or relation")
        return r.get("uniqueId") or json.dumps([r["object"]["curie"], r["generatedRelationString"],
                                                 r.get("evidenceCodes"), r.get("basedOnGenes")], sort_keys=True)

    rows = []
    for r in _pages("disease", key, params, body=[curie]):
        rel = r["generatedRelationString"]
        ev = r.get("evidenceCodes") or []
        if any(not isinstance(e, dict) or not e.get("curie") for e in ev):
            raise AllianceError(f"diseases {curie}: evidence code without a curie")
        rows.append({
            "disease": r["object"]["curie"], "name": r["object"].get("name"), "relation": rel,
            "negated": "_not_" in f"_{rel}_", "via_orthology": "orthology" in rel,
            "based_on": _based_on(r, curie),
            "qualifiers": sorted(r.get("diseaseQualifiers") or []),
            "evidence": sorted((e["curie"], e.get("abbreviation")) for e in ev),
            "pmids": sorted({p.get("referencedCurie") for p in r.get("pubmedPublications") or [] if p.get("referencedCurie")}),
        })
    return rows


def _based_on(r, curie):
    ids = [_ident(b) for b in r.get("basedOnGenes") or []]
    if any(not i for i in ids):
        raise AllianceError(f"diseases {curie}: a basedOnGenes entry has no identifier")
    return sorted(ids)


def phenotypes(curie):
    """Phenotype statements for a gene. Each statement lists its annotations, and each annotation
    keeps its ontology terms paired with the subject (gene, allele or genotype) it was made on."""
    gene(curie)

    def key(r):
        if _ident(r.get("subject")) != curie or not r.get("phenotypeStatement"):
            raise AllianceError(f"phenotypes {curie}: unexpected record")
        return r.get("uniqueId") or json.dumps([r["phenotypeStatement"], r.get("primaryAnnotations")], sort_keys=True, default=str)

    rows = []
    for r in _pages(f"gene/{curie}/phenotypes", key):
        anns = []
        for a in r.get("primaryAnnotations") or []:
            s = a.get("phenotypeAnnotationSubject") if isinstance(a, dict) else None
            sid = _ident(s)
            if not sid:
                raise AllianceError(f"phenotypes {curie}: annotation without a subject identifier")
            raw = a.get("phenotypeTerms") or []
            if any(not isinstance(t, dict) or not t.get("curie") for t in raw):
                raise AllianceError(f"phenotypes {curie}: a phenotype term has no curie")
            terms = sorted(t["curie"] for t in raw)
            anns.append({"subject": sid, "subject_type": s.get("type"), "terms": terms})
        rows.append({"statement": r["phenotypeStatement"], "annotations": anns,
                     "terms": sorted({t for x in anns for t in x["terms"]})})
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
        except (OSError, EOFError, zlib.error):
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
    with gzip.open(path, "rt", encoding="utf-8") as f:   # universal newlines: CRLF and LF both parse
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
import gzip, hashlib, io, json, os, sys, urllib.error, zlib
sys.path.insert(0, ".")
import alliance as a

def check(cond, msg):
    if not cond:
        sys.exit(f"FAILED: {msg}")
    print("ok  ", msg)

# --- live: identity, unknown ids, orthology evidence, disease and phenotype annotations
rel = a.release()
check(rel["releaseVersion"].count(".") == 2 and rel["releaseDate"][:2] == "20", f"API serving release {rel['releaseVersion']}")
g = a.gene("HGNC:1100")
check((g["id"], g["symbol"], g["taxon"]) == ("HGNC:1100", "BRCA1", "NCBITaxon:9606"), "HGNC:1100 is human BRCA1")
for fn, label in ((a.gene, "gene"), (a.orthologs, "orthologs"), (a.diseases, "diseases")):
    try:
        fn("HGNC:9999999"); check(False, f"{label} of an unknown gene raises NotFound, not []")
    except a.NotFound:
        check(True, f"{label} of an unknown gene raises NotFound, not []")
al = {r["ortholog"]: r for r in a.orthologs("HGNC:1100", "all")}
mouse, fly = al["MGI:104537"], al["FB:FBgn0037384"]
check(mouse["best"] == "Yes" and mouse["best_reverse"] == "Yes", "BRCA1 -> MGI:104537: best and best-reverse are both Yes")
check(fly["best"] == "Yes" and fly["best_reverse"] == "No", "BRCA1 -> FB:FBgn0037384: best Yes, best-reverse No (read independently)")
check("PANTHER" in mouse["methods_matched"] and mouse["methods_not_matched"] == [], "the mouse pair: PANTHER matched, nothing disagreed")
check("OrthoInspector" in fly["methods_matched"] and "PANTHER" in fly["methods_not_matched"], "the fly pair keeps the methods that disagreed")
check(mouse["strict"] and not fly["strict"] and not fly["moderate"], "the mouse pair passes the stringent filter, the fly pair neither filter")
st = {r["ortholog"] for r in a.orthologs("HGNC:1100", "stringent")}
mo = {r["ortholog"] for r in a.orthologs("HGNC:1100", "moderate")}
check(st == {k for k, r in al.items() if r["strict"]}, "stringent = pairs with strictFilter")
check(mo == {k for k, r in al.items() if r["strict"] or r["moderate"]}, "moderate = pairs with moderateFilter or strictFilter")
ds = a.diseases("HGNC:1100")
check(any(d["disease"] == "DOID:1612" and d["relation"] == "is_implicated_in" and not d["negated"] for d in ds), "BRCA1 is_implicated_in breast cancer (DOID:1612)")
check(any(d["negated"] for d in ds) and not any(d["negated"] for d in a.diseases("HGNC:1100", include_not=False)), "NOT annotations are fetched and marked, and can be left out")
check(all(e[0].startswith("ECO:") for d in ds for e in d["evidence"]), "evidence keeps full ECO curies")
check(any(d["qualifiers"] for d in ds), "disease qualifiers are kept")
yeast = a.diseases("SGD:S000003148")
check(any("HGNC:12558" in d["based_on"] for d in yeast), "an SGD association keeps the human gene it is based on")
ps = a.phenotypes("MGI:104537")
check(ps and all(x["subject"] and x["terms"] and all(t.startswith("MP:") for t in x["terms"]) for p in ps for x in p["annotations"]), "each phenotype term is paired with the subject it was annotated on")

# --- live: the declared file-service record and a verified download
meta = a.datafile("ORTHOLOGY-ALLIANCE")
check(meta["s3Path"].endswith(".tsv.gz") and len(meta["md5"]) == 32, "file service returns a pinned path and an md5")
path = a.fetch_file(meta, ".")
with gzip.open(path, "rb") as f:
    check(hashlib.md5(f.read()).hexdigest() == meta["md5"], "the downloaded file decompresses to the published md5")
info, header, rows = a.read_tsv(path)
check(any(r["Gene1ID"] == "HGNC:1100" and r["Gene2ID"] == "MGI:104537" for r in rows), "the bulk file holds the BRCA1 -> MGI:104537 pair")
with open(path, "r+b") as f:
    f.seek(200000); f.write(b"\x00" * 64)
check(a.fetch_file(meta, ".") == path, "a corrupt cached file is fetched again")
with gzip.open(path, "rb") as f:
    check(hashlib.md5(f.read()).hexdigest() == meta["md5"], "the re-fetched file verifies")
os.makedirs("zl", exist_ok=True)
with open(os.path.join("zl", os.path.basename(meta["s3Path"])), "wb") as f:
    f.write(b"\x1f\x8b\x08\x00\x00\x00\x00\x00\x00\x03" + b"\xff" * 64)   # a deflate stream zlib rejects
check(a.fetch_file(meta, "zl").startswith("zl"), "a cached file that raises zlib.error is replaced, not fatal")

# --- stubbed: each guard must fire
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
J = lambda obj: (200, json.dumps(obj).encode())
G = J({"gene": {"primaryExternalId": "MGI:1", "geneSymbol": {"displayText": "x"}, "taxon": {"curie": "NCBITaxon:10090"}}})
page = lambda total, rows: J({"total": total, "results": rows})
def pair(gid, strict=True, moderate=True, sym="s", methods=("PANTHER",), best="Yes", rev="Yes"):
    return {"geneToGeneOrthologyGenerated": {"subjectGene": {"primaryExternalId": "MGI:1"},
            "objectGene": {"primaryExternalId": gid, "geneSymbol": {"displayText": sym}},
            "strictFilter": strict, "moderateFilter": moderate, "isBestScore": {"name": best}, "isBestScoreReverse": {"name": rev},
            "predictionMethodsMatched": [{"name": m} for m in methods]}}
stub(J({"releaseVersion": "a.b.c", "releaseDate": "2026-12-10T00:00:00Z"}))
raises(a.AllianceError, a.release, "a malformed release version is refused")
stub(J({"releaseVersion": "9.3.0"}))
raises(a.AllianceError, a.release, "a release without a date is refused")
stub(J({"gene": {"primaryExternalId": "MGI:2", "geneSymbol": {"displayText": "x"}, "taxon": {"curie": "t"}}}))
raises(a.AllianceError, lambda: a.gene("MGI:1"), "a gene answer for another id is refused")
stub((200, b"<html>maintenance</html>"))
raises(a.AllianceError, lambda: a.gene("MGI:1"), "a non-JSON body is a failure")
stub(G, J({"total": False, "results": []}))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "a total that is not a non-negative integer is a failure")
stub(G, page(1, [None]))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "a null result entry is a failure")
stub(G, page(3, None))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "a page with total 3 and null results is a failure")
stub(G, J({"total": 3}))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "a page with total 3 and no results field is a failure, not []")
bad = pair("A"); bad["geneToGeneOrthologyGenerated"]["objectGene"] = {}
stub(G, page(1, [bad]))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "an ortholog with no identifier is refused")
bad = pair("A"); del bad["geneToGeneOrthologyGenerated"]["predictionMethodsMatched"]
stub(G, page(1, [bad]))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "a pair whose matched-methods list is absent is refused")
stub(G, page(1, [pair("A", methods=())]))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "a pair with an empty matched-methods list is refused")
bad = pair("A"); bad["geneToGeneOrthologyGenerated"]["isBestScoreReverse"] = None
stub(G, page(1, [bad]))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "a pair without its best-reverse flag is refused")
bad = pair("A"); bad["geneToGeneOrthologyGenerated"]["subjectGene"]["primaryExternalId"] = "MGI:9"
stub(G, page(1, [bad]))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "an ortholog record for another subject gene is refused")
stub(G, page(2, [pair("A")]), page(3, [pair("B")]))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "a total that changes while paging is refused")
stub(G, page(2, [pair("A", sym="a")]), page(2, [pair("A", sym="renamed")]))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "the same pair on two pages is a repeat, whatever its display fields")
stub(G, page(450, [pair(f"P0-{i}") for i in range(100)]), *[page(450, [pair(f"P{p}-{i}") for i in range(100 if p < 4 else 50)]) for p in range(1, 5)])
got = a.orthologs("MGI:1", "all"); a._request = real
check(len(got) == 450, "paging follows the page size the server returns (450 rows at 100 a page)")
stub(G, page(3, [pair("A", True, False), pair("B", False, True), pair("C", False, False)]))
got = [r["ortholog"] for r in a.orthologs("MGI:1", "moderate")]; a._request = real
check(got == ["A", "B"], "moderate keeps strict-only and moderate pairs and drops the rest")
raises(ValueError, lambda: a.orthologs("MGI:1", "moderat"), "a misspelled stringency raises instead of returning []")
seen = {}
def capture(url, body=None, tries=4):
    seen["url"] = url
    return J({"total": 1, "results": [{"uniqueId": "u", "subject": {"primaryExternalId": "MGI:1"}, "object": {"curie": "DOID:1"},
             "generatedRelationString": "is_implicated_via_orthology", "basedOnGenes": [{"primaryExternalId": "HGNC:5"}],
             "diseaseQualifiers": ["severity_of"], "evidenceCodes": [{"curie": "ECO:0000501", "abbreviation": "IEA"}]}]})
it = iter([G])
a._request = lambda url, body=None, tries=4: next(it) if "/gene/" in url else capture(url, body)
d = a.diseases("MGI:1")[0]; a._request = real
check("includeNegation=true" in seen["url"], "the disease query asks for NOT annotations")
check(d["based_on"] == ["HGNC:5"] and d["via_orthology"] and d["qualifiers"] == ["severity_of"] and d["evidence"] == [("ECO:0000501", "IEA")],
      "a disease row keeps basedOnGenes, via-orthology, qualifiers and the ECO curie")
ann = lambda sid, term, key="primaryExternalId": {"phenotypeAnnotationSubject": {"type": "Allele", key: sid}, "phenotypeTerms": [{"curie": term}]}
stub(G, page(1, [{"uniqueId": "p", "subject": {"primaryExternalId": "MGI:1"}, "phenotypeStatement": "s",
                  "primaryAnnotations": [ann("MGI:10", "MP:1"), ann("WB:var", "MP:2", "modInternalId")]}]))
p = a.phenotypes("MGI:1")[0]; a._request = real
check([(x["subject"], x["terms"]) for x in p["annotations"]] == [("MGI:10", ["MP:1"]), ("WB:var", ["MP:2"])],
      "each term stays with its own subject, and modInternalId identifies a subject")

stub(G, J({"total": 0, "errors": ["search backend unavailable"]}))
raises(a.AllianceError, lambda: a.orthologs("MGI:1", "all"), "an answer carrying errors is a failure, even with total 0")
stub(G, page(1, [{"uniqueId": "p", "subject": {"primaryExternalId": "MGI:1"}, "phenotypeStatement": "s",
                  "primaryAnnotations": [{"phenotypeAnnotationSubject": {"primaryExternalId": "MGI:10"}, "phenotypeTerms": [{"name": "no curie"}]}]}]))
raises(a.AllianceError, lambda: a.phenotypes("MGI:1"), "a phenotype term without a curie is refused, not dropped")
it2 = iter([G, J({"total": 1, "results": [{"uniqueId": "d", "subject": {"primaryExternalId": "MGI:1"}, "object": {"curie": "DOID:1"},
             "generatedRelationString": "is_implicated_in", "basedOnGenes": [{"geneSymbol": {"displayText": "X"}}]}]})])
a._request = lambda url, body=None, tries=4: next(it2)
raises(a.AllianceError, lambda: a.diseases("MGI:1"), "a basedOnGenes entry without an id is refused, not dropped")
crlf = "#Data type: Orthology\r\nGene1ID\tIsBestRevScore\r\nHGNC:1\tYes\r\n"
with gzip.open("crlf.tsv.gz", "wt", newline="") as f:
    f.write(crlf)
_, hdr, rws = a.read_tsv("crlf.tsv.gz")
check(hdr == ["Gene1ID", "IsBestRevScore"] and rws[0]["IsBestRevScore"] == "Yes", "a CRLF file parses without stray carriage returns")

# --- bulk file guards
os.makedirs("bad", exist_ok=True)
raises(a.AllianceError, lambda: a.fetch_file({"s3Path": meta["s3Path"], "md5": "0" * 32}, "bad"), "a file whose decompressed md5 does not match is refused")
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
