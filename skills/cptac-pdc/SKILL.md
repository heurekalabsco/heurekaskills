---
name: cptac-pdc
description: Query NCI's Proteomic Data Commons (CPTAC and other programs) by GraphQL — studies, cases with their GDC links, gene- and site-level log2 abundance matrices joined to tumour or normal samples, and md5-verified report files. Open access under CC BY 4.0 after accepting the CPTAC data use agreement.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, proteomics, cancer]
covers: [cptac, pdc, proteomic data commons, clinical proteomic tumor analysis consortium, cancer proteomics, phosphoproteomics, phosphosite, acetylome, glycoproteome, ubiquitylome, tmt, itraq, log2 ratio, protein abundance, gene abundance matrix, quantdatamatrix, graphql, pdc study id, case submitter id, aliquot submitter id, tumor vs normal, gdc case, proteogenomics, ccrcc, clear cell renal cell carcinoma, icpc, data use agreement, fort lauderdale principles]
access: [open]
datasets: ["https://pdc.cancer.gov/graphql?query=%7B%20study%28pdc_study_id%3A%20%22PDC000127%22%20acceptDUA%3A%20true%29%20%7B%20pdc_study_id%20study_name%20%7D%20%7D", "https://pdc.cancer.gov/graphql?query=%7B%20case%28case_submitter_id%3A%20%22C3L-00004%22%20acceptDUA%3A%20true%29%20%7B%20case_submitter_id%20%7D%20%7D", "https://pdc.cancer.gov/graphql?query=%7B%20filesPerStudy%28pdc_study_id%3A%20%22PDC000127%22%20data_category%3A%20%22Protein%20Assembly%22%20acceptDUA%3A%20true%29%20%7B%20file_name%20md5sum%20%7D%20%7D", "https://pdc.cancer.gov/graphql?query=%7B%20paginatedCasesSamplesAliquots%28pdc_study_id%3A%20%22PDC000127%22%20offset%3A%200%20limit%3A%201%20acceptDUA%3A%20true%29%20%7B%20total%20%7D%20%7D", "https://pdc.cancer.gov/graphql?query=%7B%20quantDataMatrix%28pdc_study_id%3A%20%22PDC000127%22%20data_type%3A%20%22log2_ratio%22%20acceptDUA%3A%20true%29%20%7D"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: PDC GraphQL API, data release 6.6, build 4.1.0 / study PDC000127 (CPTAC CCRCC Discovery Study - Proteome) / Python 3.14.6 standard library only / macOS arm64, no account or key
  executed: 5
  unverified: 0
---

# CPTAC and the Proteomic Data Commons

The Proteomic Data Commons (PDC) is the National Cancer Institute's repository for mass-spectrometry
proteomics of cancer: the Clinical Proteomic Tumor Analysis Consortium (CPTAC) and eight other
programs, 286 studies on 2026-12-13 (120 proteome, 99 phosphoproteome, and smaller acetylome,
glycoproteome, ubiquitylome, metabolome and lipidome sets). PDC reprocesses each study through its
Common Data Analysis Pipeline and serves the result through one GraphQL endpoint: study and case
records, gene-level (or site-level) relative abundance matrices, and the processed report files.

**What you need: nothing to install and no account.** Every query passes `acceptDUA: true`, which
records that you accept the CPTAC data use agreement (below). The code uses only the Python standard
library.

## PDC or a neighbouring skill?

| You want | Use |
|---|---|
| Quantified protein or phosphosite abundance per tumour sample, joined to cases | this skill |
| The same patients' DNA and RNA (mutations, expression, clinical) | `gdc`, joined through the GDC case id this skill returns |
| Cancer study summaries and mutation plots across many sources | `cbioportal` |
| Raw mass-spectrometry files from any proteomics deposit | `pride` |
| Controlled-access human data and how to request it | `dbgap` |

What PDC adds is quantification that is already harmonised: one pipeline, one normalisation and one
matrix per study, with every column tied to a case and sample type, and many cases also present in
the Genomic Data Commons.

## Licence and terms

- **Data licence: CC BY 4.0.** PDC's FAQ ("What are the data use and licensing policies of the PDC?")
  says data submission and use are governed by Creative Commons CC BY 4.0, commercial use included,
  with attribution.
- **Data use agreement.** To get CPTAC data you agree to the Fort Lauderdale and Amsterdam principles
  and the CPTAC publication guidelines: let the data producers publish their initial global analyses
  first, and cite the data. This is a click-through, which `acceptDUA: true` records on each query.
  PDC states there is no longer an embargo on released data.
- **Intellectual property.** NIH asks users not to make IP claims derived directly from the datasets,
  while recognising IP on downstream discoveries.
- **Controlled access.** PDC's FAQ says all data in PDC are currently open access. It plans to serve
  patient-specific protein sequence databases under dbGaP authorisation and eRA Commons login. Nothing
  in this skill needs that, and the skill cannot fetch such files.

Cite the PDC and the study's own publication (each study page lists it).

## Identifiers, and which one names what

| Identifier | Example | Names |
|---|---|---|
| `pdc_study_id` | `PDC000127` | one study (one analytical fraction of one project) |
| `study_submitter_id` | `CPTAC CCRCC Discovery Study - Proteome S044-1` | the same study, the submitter's name |
| `case_submitter_id` | `C3L-00004` | a patient |
| `sample_submitter_id` | `C3L-00791-01` | a tissue sample, typed `Primary Tumor`, `Solid Tissue Normal`, `Cell Lines`, … |
| `aliquot_submitter_id` | `CPT0026410003` | the aliquot that was measured — **the join key for matrix columns** |
| GDC case id | `52153098-f1b2-47fe-ba4e-88ce6d51a6ca` | the same patient in the Genomic Data Commons |

**The matrix header's UUID is not the aliquot's `aliquot_id`.** A matrix column is labelled
`<uuid>:<aliquot_submitter_id>`, and on 2026-12-13 none of the 207 UUIDs in PDC000127 equalled the
`aliquot_id` that `paginatedCasesSamplesAliquots` returns for the same aliquot. Join on the submitter id
after the colon. That join is complete for PDC000127: every one of its 207 columns maps to a case.

## How the API behaves

Measured on 2026-12-13 against data release 6.6:

- **One POST endpoint**, `https://pdc.cancer.gov/graphql`, body `{"query": "..."}`. A GET with
  `?query=` also works. Introspection is switched off, so field names come from PDC's API
  documentation and the examples here, not from the schema.
- **An unknown id is an empty list, not an error**, for `study` and `case`: `{"data":{"study":[]}}`.
  The helper reads that as `NotFound`.
- **`quantDataMatrix` reports problems as GraphQL errors.** An unknown study gives `Study not found!`
  (read as `NotFound`). A study that has no matrix of the requested type gives `Matrix data not found!`
  — three of the first four non-CPTAC proteome studies tried (PDC000231, PDC000152, PDC000433) had no
  `log2_ratio` matrix. That is a failure to report, never an empty result.
- **`paginatedDataMatrix` is in the published API documentation but no longer exists**: the server
  answers `Cannot query field "paginatedDataMatrix"`. Use `quantDataMatrix`, which returns the whole
  matrix: 18 MB and about a minute for PDC000127, 2 min 11 s for its phosphoproteome (PDC000128).
- **Matrix cells are strings**, with `"NaN"` where a gene was not quantified in that aliquot. A gene
  missing from the matrix (MYC in PDC000127) was not quantified in the study at all.
- **Rows are genes in a proteome matrix and sites in a phospho matrix.** PDC000128's 44,312 rows are
  RefSeq protein plus site, such as `NP_000005.2:y708` (lowercase residue, then position).
- **`log2_ratio` is relative**: each aliquot against the study's common reference (the pooled channel
  of the TMT plex), not an absolute amount, so compare within a study.
- **Report files come with an md5 and a signed CloudFront URL** that expires; ask `filesPerStudy` again
  rather than storing the URL.

## Setup

This writes `pdc.py`, the helper the later blocks import. It validates every reply: a GraphQL `errors`
array, `null` data, a missing field, a non-JSON body or a record for a different id raises `PDCError`;
only PDC's own "no such record" answers raise `NotFound`.

```bash
cat > pdc.py <<'PYEOF'
"""Small client for the NCI Proteomic Data Commons GraphQL API (https://pdc.cancer.gov/graphql)."""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.request

URL = "https://pdc.cancer.gov/graphql"
UA = "heurekaskills-cptac-pdc/1.0"

class PDCError(Exception):
    """The request failed or the reply was not the shape PDC documents."""

class NotFound(PDCError):
    """PDC answered and has no record for this identifier."""

def _post(query, tries=3):
    body = json.dumps({"query": query}).encode()
    for attempt in range(tries):
        req = urllib.request.Request(URL, data=body, headers={
            "Content-Type": "application/json", "User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                status, raw = r.status, r.read()
        except urllib.error.HTTPError as e:
            status, raw = e.code, e.read()
        except (http.client.HTTPException, OSError) as e:
            if attempt + 1 == tries:
                raise PDCError(f"request failed: {e}") from e
            time.sleep(2 ** attempt)
            continue
        if status >= 500 and attempt + 1 < tries and b'"errors"' not in raw:
            time.sleep(2 ** attempt)
            continue
        return status, raw
    raise PDCError("request failed after retries")

def gql(query, field):
    """Run one query and return data[field]. Errors, null data or a missing field raise."""
    status, raw = _post(query)
    try:
        doc = json.loads(raw)
    except ValueError as e:
        raise PDCError(f"HTTP {status}: not JSON: {raw[:120]!r}") from e
    if not isinstance(doc, dict):
        raise PDCError(f"HTTP {status}: reply is not a JSON object")
    errors = doc.get("errors")
    if errors:
        msg = "; ".join(str(e.get("message")) for e in errors if isinstance(e, dict)) or str(errors)
        if re.match(r"(Study|Case|File) not found!", msg):
            raise NotFound(msg)
        raise PDCError(f"HTTP {status}: {msg}")
    if status != 200:
        raise PDCError(f"HTTP {status} with no errors array")
    data = doc.get("data")
    if not isinstance(data, dict) or field not in data or data[field] is None:
        raise PDCError(f"reply has no data.{field}")
    return data[field]

def _one(rows, key, value, what):
    if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
        raise PDCError(f"{what}: expected a list of records")
    hits = [r for r in rows if r.get(key) == value]
    if not rows:
        raise NotFound(f"{what} {value!r}: PDC has no such record")
    if len(hits) != 1:
        raise PDCError(f"{what} {value!r}: {len(hits)} of {len(rows)} records carry that {key}")
    return hits[0]

def _q(s):
    return json.dumps(s)  # a GraphQL string literal

def study(pdc_study_id):
    rows = gql("{ study(pdc_study_id: %s acceptDUA: true) { pdc_study_id study_id "
               "study_submitter_id study_name program_name project_name disease_type "
               "primary_site analytical_fraction experiment_type cases_count aliquots_count } }"
               % _q(pdc_study_id), "study")
    return _one(rows, "pdc_study_id", pdc_study_id, "study")

def case(case_submitter_id):
    rows = gql("{ case(case_submitter_id: %s acceptDUA: true) { case_id case_submitter_id "
               "project_submitter_id disease_type primary_site externalReferences { "
               "reference_resource_shortname reference_entity_location } } }"
               % _q(case_submitter_id), "case")
    rec = _one(rows, "case_submitter_id", case_submitter_id, "case")
    gdc = [x.get("reference_entity_location", "") for x in rec.get("externalReferences") or []
           if x.get("reference_resource_shortname") == "GDC"]
    ids = [m.group(1) for u in gdc for m in [re.search(r"/cases/([0-9a-f-]{36})$", u)] if m]
    rec["gdc_case_id"] = ids[0] if len(ids) == 1 else None
    return rec

def aliquots(pdc_study_id, page=100):
    """aliquot_submitter_id -> {aliquot_id, case_submitter_id, sample_submitter_id, sample_type}."""
    out, offset, total = {}, 0, None
    while total is None or offset < total:
        res = gql("{ paginatedCasesSamplesAliquots(pdc_study_id: %s offset: %d limit: %d "
                  "acceptDUA: true) { total casesSamplesAliquots { case_submitter_id samples { "
                  "sample_submitter_id sample_type aliquots { aliquot_id aliquot_submitter_id } } } } }"
                  % (_q(pdc_study_id), offset, page), "paginatedCasesSamplesAliquots")
        cases = res.get("casesSamplesAliquots")
        if not isinstance(res.get("total"), int) or not isinstance(cases, list):
            raise PDCError("paginatedCasesSamplesAliquots: missing total or records")
        if total is None:
            total = res["total"]
        elif res["total"] != total:
            raise PDCError("case total changed while paging; retry")
        if not cases and offset < total:
            raise PDCError(f"empty page at offset {offset} of {total}")
        for c in cases:
            for s in c.get("samples") or []:
                for a in s.get("aliquots") or []:
                    key = a["aliquot_submitter_id"]
                    if key in out:
                        raise PDCError(f"aliquot_submitter_id {key!r} appears twice")
                    out[key] = {"aliquot_id": a["aliquot_id"],
                                            "case_submitter_id": c["case_submitter_id"],
                                            "sample_submitter_id": s["sample_submitter_id"],
                                            "sample_type": s["sample_type"]}
        offset += len(cases)
    if offset != total:
        raise PDCError(f"collected {offset} cases, PDC advertised {total}")
    return out

def matrix(pdc_study_id, data_type="log2_ratio"):
    """Return (columns, rows): columns are aliquot_submitter_ids, rows map feature -> floats/None.

    The header cell is '<uuid>:<aliquot_submitter_id>'. The uuid is not the aliquot_id that
    paginatedCasesSamplesAliquots returns, so join on the submitter id after the colon."""
    m = gql("{ quantDataMatrix(pdc_study_id: %s data_type: %s acceptDUA: true) }"
            % (_q(pdc_study_id), _q(data_type)), "quantDataMatrix")
    if not isinstance(m, list) or len(m) < 2 or not isinstance(m[0], list) or m[0][:1] != ["Gene/Aliquot"]:
        raise PDCError("quantDataMatrix: no 'Gene/Aliquot' header row")
    if not all(isinstance(c, str) and c.count(":") == 1 for c in m[0][1:]):
        raise PDCError("quantDataMatrix: header cells are not '<uuid>:<aliquot_submitter_id>'")
    cols = [c.split(":", 1)[1] for c in m[0][1:]]
    if len(set(cols)) != len(cols):
        raise PDCError("quantDataMatrix: repeated aliquot columns")
    rows = {}
    for r in m[1:]:
        if not isinstance(r, list) or len(r) != len(m[0]):
            raise PDCError("quantDataMatrix: a row has the wrong number of cells")
        if r[0] in rows:
            raise PDCError(f"quantDataMatrix: feature {r[0]!r} appears twice")
        vals = []
        for v in r[1:]:
            if v in ("NaN", None, ""):
                vals.append(None)
            else:
                try:
                    vals.append(float(v))
                except (TypeError, ValueError) as e:
                    raise PDCError(f"quantDataMatrix: non-numeric cell {v!r}") from e
        rows[r[0]] = vals
    return cols, rows

def files(pdc_study_id, data_category):
    rows = gql("{ filesPerStudy(pdc_study_id: %s data_category: %s acceptDUA: true) { "
               "pdc_study_id file_id file_name file_type data_category md5sum file_size "
               "signedUrl { url } } }" % (_q(pdc_study_id), _q(data_category)), "filesPerStudy")
    if not isinstance(rows, list):
        raise PDCError("filesPerStudy: expected a list")
    for f in rows:
        if not isinstance(f, dict) or f.get("pdc_study_id") != pdc_study_id or \
                not re.fullmatch(r"[0-9a-f]{32}", str(f.get("md5sum"))) or \
                not (f.get("signedUrl") or {}).get("url"):
            raise PDCError(f"filesPerStudy: malformed or foreign record {str(f)[:120]}")
    return rows

def download(f, dest_dir="."):
    """Fetch one filesPerStudy record to dest_dir, verified by md5 and size before it appears."""
    dest = os.path.join(dest_dir, os.path.basename(f["file_name"]))
    fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".pdc-", suffix=".part")
    try:
        md5, n = hashlib.md5(), 0
        req = urllib.request.Request(f["signedUrl"]["url"], headers={"User-Agent": UA})
        with os.fdopen(fd, "wb") as out, urllib.request.urlopen(req, timeout=300) as r:
            if r.status != 200:
                raise PDCError(f"download HTTP {r.status}")
            for chunk in iter(lambda: r.read(1 << 20), b""):
                md5.update(chunk); out.write(chunk); n += len(chunk)
        if n != int(f["file_size"]) or md5.hexdigest() != f["md5sum"]:
            raise PDCError(f"{f['file_name']}: got {n} bytes md5 {md5.hexdigest()}, "
                           f"PDC says {f['file_size']} bytes md5 {f['md5sum']}")
        os.replace(tmp, dest)
        return dest
    except (http.client.HTTPException, OSError) as e:
        raise PDCError(f"download failed: {e}") from e
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
PYEOF
python3 -c "import pdc; print('pdc.py ready')"
```

## A study, its cases and their GDC links

```python
import pdc

s = pdc.study("PDC000127")
print(s["pdc_study_id"], "|", s["study_name"], "|", s["analytical_fraction"], s["experiment_type"],
      "|", s["cases_count"], "cases,", s["aliquots_count"], "aliquots")

c = pdc.case("C3L-00004")
print(c["case_submitter_id"], c["disease_type"], "-> GDC case", c["gdc_case_id"])

try:
    pdc.case("NOPE-0000")
except pdc.NotFound as e:
    print("not found:", e)
```

Output on 2026-12-13:

```text
PDC000127 | CPTAC CCRCC Discovery Study - Proteome | Proteome TMT10 | 124 cases, 208 aliquots
C3L-00004 Clear Cell Renal Cell Carcinoma -> GDC case 52153098-f1b2-47fe-ba4e-88ce6d51a6ca
not found: case 'NOPE-0000': PDC has no such record
```

Use the GDC case id with the `gdc` skill to fetch the same patient's mutations and expression.

## Gene abundance, tumour against normal

```python
import statistics
import pdc

study_id, gene = "PDC000127", "VIM"
aliquots = pdc.aliquots(study_id)          # aliquot_submitter_id -> case, sample, sample_type
cols, rows = pdc.matrix(study_id)          # about a minute; 18 MB
unmapped = [a for a in cols if a not in aliquots]
print(len(cols), "aliquot columns,", len(rows), "genes,", len(unmapped), "columns without a case")

if gene not in rows:
    print(gene, "was not quantified in", study_id)
else:
    for st in ("Primary Tumor", "Solid Tissue Normal"):
        v = [x for a, x in zip(cols, rows[gene]) if x is not None and aliquots[a]["sample_type"] == st]
        print(f"{gene} {st}: n={len(v)} median log2 ratio {statistics.median(v):.3f}")
```

Output on 2026-12-13:

```text
207 aliquot columns, 9591 genes, 0 columns without a case
VIM Primary Tumor: n=110 median log2 ratio 0.424
VIM Solid Tissue Normal: n=84 median log2 ratio -0.708
```

The other columns are 8 aliquots with sample type `Not Reported` and 5 cell lines. Swap
`pdc.matrix(study_id, "log2_ratio")` onto a phosphoproteome study id to get one row per site.

## Get the files

`filesPerStudy` lists a study's files in one data category with their md5 and a signed URL.
`pdc.download` writes to a temporary name, checks the byte count and md5 against PDC's record,
and only then moves the file into place, so a cut-off download never appears under the real name.

```python
import pdc

files = pdc.files("PDC000127", "Protein Assembly")
for f in files:
    print(f"{int(f['file_size']):>12,}  {f['file_name']}")
sample = next(f for f in files if f["file_name"].endswith(".sample.txt"))
print("saved", pdc.download(sample))
```

The `.summary.tsv` and `.tmt10.tsv` reports in this category are the per-protein and per-peptide
tables behind the matrix; `.peptides.tsv` is 174 MB for PDC000127. The `.sample.txt` file maps each
TMT channel of each run to its aliquot.

## Try it

**Data:** PDC study PDC000127 (CPTAC CCRCC Discovery Study - Proteome, CC BY 4.0, no account needed),
case C3L-00004, and that study's `.sample.txt` report. All were reachable on 2026-12-13.

**Run:** one block, from an empty directory. It writes the helper and a check script, checks the live
answers, then feeds the helper stubbed replies with known answers: an `errors` array, `null` data, a
missing field, an HTML page, an HTTP 500, a record for a different study, malformed matrices, a total
that changes while paging, and a download whose md5 does not match. Each must raise, and the rejected
download must leave no file behind. The live part takes about a minute, most of it the matrix.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > pdc.py <<'PYEOF'
"""Small client for the NCI Proteomic Data Commons GraphQL API (https://pdc.cancer.gov/graphql)."""
import hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.request

URL = "https://pdc.cancer.gov/graphql"
UA = "heurekaskills-cptac-pdc/1.0"

class PDCError(Exception):
    """The request failed or the reply was not the shape PDC documents."""

class NotFound(PDCError):
    """PDC answered and has no record for this identifier."""

def _post(query, tries=3):
    body = json.dumps({"query": query}).encode()
    for attempt in range(tries):
        req = urllib.request.Request(URL, data=body, headers={
            "Content-Type": "application/json", "User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                status, raw = r.status, r.read()
        except urllib.error.HTTPError as e:
            status, raw = e.code, e.read()
        except (http.client.HTTPException, OSError) as e:
            if attempt + 1 == tries:
                raise PDCError(f"request failed: {e}") from e
            time.sleep(2 ** attempt)
            continue
        if status >= 500 and attempt + 1 < tries and b'"errors"' not in raw:
            time.sleep(2 ** attempt)
            continue
        return status, raw
    raise PDCError("request failed after retries")

def gql(query, field):
    """Run one query and return data[field]. Errors, null data or a missing field raise."""
    status, raw = _post(query)
    try:
        doc = json.loads(raw)
    except ValueError as e:
        raise PDCError(f"HTTP {status}: not JSON: {raw[:120]!r}") from e
    if not isinstance(doc, dict):
        raise PDCError(f"HTTP {status}: reply is not a JSON object")
    errors = doc.get("errors")
    if errors:
        msg = "; ".join(str(e.get("message")) for e in errors if isinstance(e, dict)) or str(errors)
        if re.match(r"(Study|Case|File) not found!", msg):
            raise NotFound(msg)
        raise PDCError(f"HTTP {status}: {msg}")
    if status != 200:
        raise PDCError(f"HTTP {status} with no errors array")
    data = doc.get("data")
    if not isinstance(data, dict) or field not in data or data[field] is None:
        raise PDCError(f"reply has no data.{field}")
    return data[field]

def _one(rows, key, value, what):
    if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
        raise PDCError(f"{what}: expected a list of records")
    hits = [r for r in rows if r.get(key) == value]
    if not rows:
        raise NotFound(f"{what} {value!r}: PDC has no such record")
    if len(hits) != 1:
        raise PDCError(f"{what} {value!r}: {len(hits)} of {len(rows)} records carry that {key}")
    return hits[0]

def _q(s):
    return json.dumps(s)  # a GraphQL string literal

def study(pdc_study_id):
    rows = gql("{ study(pdc_study_id: %s acceptDUA: true) { pdc_study_id study_id "
               "study_submitter_id study_name program_name project_name disease_type "
               "primary_site analytical_fraction experiment_type cases_count aliquots_count } }"
               % _q(pdc_study_id), "study")
    return _one(rows, "pdc_study_id", pdc_study_id, "study")

def case(case_submitter_id):
    rows = gql("{ case(case_submitter_id: %s acceptDUA: true) { case_id case_submitter_id "
               "project_submitter_id disease_type primary_site externalReferences { "
               "reference_resource_shortname reference_entity_location } } }"
               % _q(case_submitter_id), "case")
    rec = _one(rows, "case_submitter_id", case_submitter_id, "case")
    gdc = [x.get("reference_entity_location", "") for x in rec.get("externalReferences") or []
           if x.get("reference_resource_shortname") == "GDC"]
    ids = [m.group(1) for u in gdc for m in [re.search(r"/cases/([0-9a-f-]{36})$", u)] if m]
    rec["gdc_case_id"] = ids[0] if len(ids) == 1 else None
    return rec

def aliquots(pdc_study_id, page=100):
    """aliquot_submitter_id -> {aliquot_id, case_submitter_id, sample_submitter_id, sample_type}."""
    out, offset, total = {}, 0, None
    while total is None or offset < total:
        res = gql("{ paginatedCasesSamplesAliquots(pdc_study_id: %s offset: %d limit: %d "
                  "acceptDUA: true) { total casesSamplesAliquots { case_submitter_id samples { "
                  "sample_submitter_id sample_type aliquots { aliquot_id aliquot_submitter_id } } } } }"
                  % (_q(pdc_study_id), offset, page), "paginatedCasesSamplesAliquots")
        cases = res.get("casesSamplesAliquots")
        if not isinstance(res.get("total"), int) or not isinstance(cases, list):
            raise PDCError("paginatedCasesSamplesAliquots: missing total or records")
        if total is None:
            total = res["total"]
        elif res["total"] != total:
            raise PDCError("case total changed while paging; retry")
        if not cases and offset < total:
            raise PDCError(f"empty page at offset {offset} of {total}")
        for c in cases:
            for s in c.get("samples") or []:
                for a in s.get("aliquots") or []:
                    key = a["aliquot_submitter_id"]
                    if key in out:
                        raise PDCError(f"aliquot_submitter_id {key!r} appears twice")
                    out[key] = {"aliquot_id": a["aliquot_id"],
                                            "case_submitter_id": c["case_submitter_id"],
                                            "sample_submitter_id": s["sample_submitter_id"],
                                            "sample_type": s["sample_type"]}
        offset += len(cases)
    if offset != total:
        raise PDCError(f"collected {offset} cases, PDC advertised {total}")
    return out

def matrix(pdc_study_id, data_type="log2_ratio"):
    """Return (columns, rows): columns are aliquot_submitter_ids, rows map feature -> floats/None.

    The header cell is '<uuid>:<aliquot_submitter_id>'. The uuid is not the aliquot_id that
    paginatedCasesSamplesAliquots returns, so join on the submitter id after the colon."""
    m = gql("{ quantDataMatrix(pdc_study_id: %s data_type: %s acceptDUA: true) }"
            % (_q(pdc_study_id), _q(data_type)), "quantDataMatrix")
    if not isinstance(m, list) or len(m) < 2 or not isinstance(m[0], list) or m[0][:1] != ["Gene/Aliquot"]:
        raise PDCError("quantDataMatrix: no 'Gene/Aliquot' header row")
    if not all(isinstance(c, str) and c.count(":") == 1 for c in m[0][1:]):
        raise PDCError("quantDataMatrix: header cells are not '<uuid>:<aliquot_submitter_id>'")
    cols = [c.split(":", 1)[1] for c in m[0][1:]]
    if len(set(cols)) != len(cols):
        raise PDCError("quantDataMatrix: repeated aliquot columns")
    rows = {}
    for r in m[1:]:
        if not isinstance(r, list) or len(r) != len(m[0]):
            raise PDCError("quantDataMatrix: a row has the wrong number of cells")
        if r[0] in rows:
            raise PDCError(f"quantDataMatrix: feature {r[0]!r} appears twice")
        vals = []
        for v in r[1:]:
            if v in ("NaN", None, ""):
                vals.append(None)
            else:
                try:
                    vals.append(float(v))
                except (TypeError, ValueError) as e:
                    raise PDCError(f"quantDataMatrix: non-numeric cell {v!r}") from e
        rows[r[0]] = vals
    return cols, rows

def files(pdc_study_id, data_category):
    rows = gql("{ filesPerStudy(pdc_study_id: %s data_category: %s acceptDUA: true) { "
               "pdc_study_id file_id file_name file_type data_category md5sum file_size "
               "signedUrl { url } } }" % (_q(pdc_study_id), _q(data_category)), "filesPerStudy")
    if not isinstance(rows, list):
        raise PDCError("filesPerStudy: expected a list")
    for f in rows:
        if not isinstance(f, dict) or f.get("pdc_study_id") != pdc_study_id or \
                not re.fullmatch(r"[0-9a-f]{32}", str(f.get("md5sum"))) or \
                not (f.get("signedUrl") or {}).get("url"):
            raise PDCError(f"filesPerStudy: malformed or foreign record {str(f)[:120]}")
    return rows

def download(f, dest_dir="."):
    """Fetch one filesPerStudy record to dest_dir, verified by md5 and size before it appears."""
    dest = os.path.join(dest_dir, os.path.basename(f["file_name"]))
    fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".pdc-", suffix=".part")
    try:
        md5, n = hashlib.md5(), 0
        req = urllib.request.Request(f["signedUrl"]["url"], headers={"User-Agent": UA})
        with os.fdopen(fd, "wb") as out, urllib.request.urlopen(req, timeout=300) as r:
            if r.status != 200:
                raise PDCError(f"download HTTP {r.status}")
            for chunk in iter(lambda: r.read(1 << 20), b""):
                md5.update(chunk); out.write(chunk); n += len(chunk)
        if n != int(f["file_size"]) or md5.hexdigest() != f["md5sum"]:
            raise PDCError(f"{f['file_name']}: got {n} bytes md5 {md5.hexdigest()}, "
                           f"PDC says {f['file_size']} bytes md5 {f['md5sum']}")
        os.replace(tmp, dest)
        return dest
    except (http.client.HTTPException, OSError) as e:
        raise PDCError(f"download failed: {e}") from e
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
PYEOF
cat > checks.py <<'PYEOF'
"""Checks for the cptac-pdc skill: live PDC answers, then stubbed replies with known answers."""
import hashlib, io, json, os, statistics, urllib.request
import pdc

def ok(msg):
    print("ok  ", msg)

def must_raise(exc, fn, *a, why=""):
    try:
        fn(*a)
    except exc as e:
        if exc is pdc.PDCError and isinstance(e, pdc.NotFound):
            raise SystemExit(f"FAIL {why}: raised NotFound, expected a failure ({e})")
        return str(e)
    except Exception as e:
        raise SystemExit(f"FAIL {why}: raised {type(e).__name__}: {e}")
    raise SystemExit(f"FAIL {why}: did not raise {exc.__name__}")

# ---- live ----------------------------------------------------------------
s = pdc.study("PDC000127")
if (s["pdc_study_id"], s["analytical_fraction"], s["experiment_type"]) != ("PDC000127", "Proteome", "TMT10") \
        or "CCRCC" not in s["study_name"]:
    raise SystemExit(f"FAIL study identity: {s}")
ok(f"study PDC000127 = {s['study_name']} ({s['cases_count']} cases)")

c = pdc.case("C3L-00004")
if c["gdc_case_id"] != "52153098-f1b2-47fe-ba4e-88ce6d51a6ca":
    raise SystemExit(f"FAIL GDC link for C3L-00004: {c['gdc_case_id']}")
ok("case C3L-00004 -> GDC case 52153098-f1b2-47fe-ba4e-88ce6d51a6ca")

must_raise(pdc.NotFound, pdc.case, "NOPE-0000", why="unknown case")
msg = must_raise(pdc.NotFound, pdc.matrix, "PDC999999", why="unknown study matrix")
if "Study not found" not in msg:
    raise SystemExit(f"FAIL unknown study reason: {msg}")
msg = must_raise(pdc.PDCError, pdc.matrix, "PDC000127", "bogus", why="unknown data type")
if "Matrix data not found" not in msg:
    raise SystemExit(f"FAIL bad data type reason: {msg}")
ok("unknown case and study are NotFound; an unknown data type is a failure, not 'none'")

al = pdc.aliquots("PDC000127")
cols, rows = pdc.matrix("PDC000127")
missing = [c for c in cols if c not in al]
if missing or len(rows) < 5000:
    raise SystemExit(f"FAIL matrix join: {len(missing)} unmapped columns, {len(rows)} genes")
vim = dict(zip(cols, rows["VIM"]))
med = {st: statistics.median(v for a, v in vim.items() if v is not None and al[a]["sample_type"] == st)
       for st in ("Primary Tumor", "Solid Tissue Normal")}
if not med["Primary Tumor"] > med["Solid Tissue Normal"]:
    raise SystemExit(f"FAIL VIM tumor vs normal: {med}")
ok(f"{len(cols)} aliquot columns all join to cases; VIM median log2 ratio tumor "
   f"{med['Primary Tumor']:.3f} > normal {med['Solid Tissue Normal']:.3f}")

f = [x for x in pdc.files("PDC000127", "Protein Assembly") if x["file_name"].endswith(".sample.txt")]
if len(f) != 1:
    raise SystemExit(f"FAIL expected one .sample.txt, got {len(f)}")
path = pdc.download(f[0])
if not open(path).readline().startswith("FileNameRegEx\tAnalyticalSample"):
    raise SystemExit("FAIL sample.txt header")
ok(f"downloaded {os.path.basename(path)}, md5 {f[0]['md5sum']} verified")

# ---- stubbed replies -----------------------------------------------------
real_post, real_open = pdc._post, urllib.request.urlopen

def reply(status, body):
    pdc._post = lambda q, tries=3: (status, body if isinstance(body, bytes) else json.dumps(body).encode())

cases = [
    ("errors array", 200, {"errors": [{"message": "boom"}], "data": {"study": []}}),
    ("null data", 200, {"data": None}),
    ("missing field", 200, {"data": {"other": []}}),
    ("HTML page", 200, b"<html>maintenance</html>"),
    ("HTTP 500, no errors", 500, {"data": {"study": []}}),
    ("foreign record", 200, {"data": {"study": [{"pdc_study_id": "PDC000128"}]}}),
    ("records not objects", 200, {"data": {"study": ["PDC000127"]}}),
]
for why, status, body in cases:
    reply(status, body)
    must_raise(pdc.PDCError, pdc.study, "PDC000127", why=why)
reply(200, {"data": {"study": []}})
must_raise(pdc.NotFound, pdc.study, "PDC000127", why="empty list")
reply(200, {"errors": [{"message": "Study not found! pdc_study_id: PDC1"}]})
must_raise(pdc.NotFound, pdc.matrix, "PDC1", why="Study not found! message")
for why, m in [("no header", [["X", "a:b"], ["G", "1"]]),
               ("header without submitter id", [["Gene/Aliquot", "a"], ["G", "1"]]),
               ("ragged row", [["Gene/Aliquot", "u:A", "v:B"], ["G", "1"]]),
               ("repeated feature", [["Gene/Aliquot", "u:A"], ["G", "1"], ["G", "2"]]),
               ("non-numeric cell", [["Gene/Aliquot", "u:A"], ["G", "high"]])]:
    reply(200, {"data": {"quantDataMatrix": m}})
    must_raise(pdc.PDCError, pdc.matrix, "PDC1", why=why)
reply(200, {"data": {"quantDataMatrix": [["Gene/Aliquot", "u:A", "v:B"], ["G", "NaN", "-0.5"]]}})
if pdc.matrix("PDC1") != (["A", "B"], {"G": [None, -0.5]}):
    raise SystemExit("FAIL NaN cell should read as None")
pages = iter([{"total": 2, "casesSamplesAliquots": [{"case_submitter_id": "C1", "samples": []}]},
              {"total": 3, "casesSamplesAliquots": [{"case_submitter_id": "C2", "samples": []}]}])
pdc._post = lambda q, tries=3: (200, json.dumps({"data": {"paginatedCasesSamplesAliquots": next(pages)}}).encode())
must_raise(pdc.PDCError, pdc.aliquots, "PDC1", why="total changing between pages")
pdc._post = real_post

class Resp(io.BytesIO):
    status = 200
    def __enter__(self): return self
    def __exit__(self, *a): return False
urllib.request.urlopen = lambda req, timeout=0: Resp(b"not the file")
bad = dict(f[0], file_name="stub.txt", file_size="12", md5sum=hashlib.md5(b"the real one").hexdigest())
must_raise(pdc.PDCError, pdc.download, bad, why="md5 mismatch")
urllib.request.urlopen = real_open
if os.path.exists("stub.txt") or any(n.startswith(".pdc-") for n in os.listdir(".")):
    raise SystemExit("FAIL a rejected download left a file behind")
ok("stubbed replies: errors, null data, missing field, HTML, HTTP 500, foreign or malformed "
   "records, bad matrices, a changing total and an md5 mismatch all raise")
print("all checks passed")
PYEOF
python3 checks.py
```

**Expect:**

```text
ok   study PDC000127 = CPTAC CCRCC Discovery Study - Proteome (124 cases)
ok   case C3L-00004 -> GDC case 52153098-f1b2-47fe-ba4e-88ce6d51a6ca
ok   unknown case and study are NotFound; an unknown data type is a failure, not 'none'
ok   207 aliquot columns all join to cases; VIM median log2 ratio tumor 0.424 > normal -0.708
ok   downloaded CPTAC3_Clear_Cell_Renal_Cell_Carcinoma_Proteome.sample.txt, md5 cb8c1a936881b2bc78484045a19d7228 verified
ok   stubbed replies: errors, null data, missing field, HTML, HTTP 500, foreign or malformed records, bad matrices, a changing total and an md5 mismatch all raise
all checks passed
```

Breaking the helper makes this fail. On 2026-12-13 each of ten single faults failed it: ignoring the
`errors` array, accepting `null` data, skipping the identity check, accepting ragged matrix rows,
reading `NaN` as a number, ignoring a changing total, skipping the md5 check, losing the `NotFound`
mapping, joining on the header UUID instead of the submitter id, and dropping the GDC id.

## Limits worth stating in a write-up

- `log2_ratio` values are relative to each study's pooled reference; they do not compare across
  studies without further normalisation.
- `quantDataMatrix` has no gene filter, so even one gene costs the whole matrix.
- Not every study has a matrix of every type; check for `Matrix data not found!`.
- Field names come from PDC's documentation and observed replies, because the schema is not
  introspectable; a PDC release can rename fields, which the helper reports as a missing field.
- Controlled-access files (planned patient-specific sequence databases) are out of reach.

## Sources

- PDC portal and FAQ (licensing, IP, embargo, controlled access): https://pdc.cancer.gov/pdc/faq
- PDC data use agreement: https://pdc.cancer.gov/pdc/data-use-agreement
- PDC public API documentation: https://pdc.cancer.gov/data-dictionary/publicapi-documentation/
- Clark DJ et al. (2019) Integrated proteogenomic characterization of clear cell renal cell carcinoma. Cell 179:964–983. doi:10.1016/j.cell.2019.10.007
