---
name: cptac-pdc
description: Query NCI's Proteomic Data Commons (CPTAC and other programs) by GraphQL — studies, cases with their GDC links, gene- and site-level log2 abundance matrices summarised per case by sample type, and md5-verified report files. CC BY 4.0; you accept the CPTAC data use agreement before the first data query.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, proteomics, cancer]
covers: [cptac, pdc, proteomic data commons, clinical proteomic tumor analysis consortium, cancer proteomics, phosphoproteomics, phosphosite, acetylome, glycoproteome, ubiquitylome, tmt, itraq, log2 ratio, protein abundance, gene abundance matrix, quantdatamatrix, graphql, pdc study id, case submitter id, aliquot submitter id, tumor vs normal, gdc case, proteogenomics, ccrcc, clear cell renal cell carcinoma, icpc, data use agreement, fort lauderdale principles]
access: [open]
datasets: ["https://pdc.cancer.gov/graphql?query=%7B%20uiDataVersionSoftwareVersion%20%7B%20data_release%20build_tag%20%7D%20%7D", "https://pdc.cancer.gov/data-dictionary/publicapi-documentation/swagger.json"]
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

**What you need: no account, nothing to install, and your acceptance of the CPTAC data use
agreement** (below). Read it at https://pdc.cancer.gov/pdc/data-use-agreement. PDC's data queries
carry an `acceptDUA: true` argument that records acceptance, so the helper sends no data query until
you opt in by setting the environment variable `PDC_ACCEPT_DUA=1` (or calling `pdc.accept_dua()` in
your own session). The examples below do not opt in for you: run them with `PDC_ACCEPT_DUA=1` set, or
they stop at the first query. **If you are an agent, ask the person to read the agreement and set
`PDC_ACCEPT_DUA=1` themselves; never set it, or call `accept_dua()`, on their behalf.** The code uses
only the Python standard library.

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
  first, and cite the data. This is a click-through: each data query sends `acceptDUA: true`, so
  only send them once you, the reader, have read and accepted it.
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
after the colon. For PDC000127 the join is complete: the 207 columns are all 208 of the study's
aliquots except `Pooled Sample`, the pooled reference every ratio is taken against.

## How the API behaves

Measured on 2026-12-13 against data release 6.6:

- **One POST endpoint**, `https://pdc.cancer.gov/graphql`, body `{"query": "..."}`. A GET with
  `?query=` also works. Introspection is switched off, so field names come from PDC's API
  documentation and the examples here, not from the schema.
- **An unknown id is an empty list, not an error**, for `study` and `case`: `{"data":{"study":[]}}`.
  The helper reads that as `NotFound`, and treats a record for any other id as a failure.
- **`quantDataMatrix` reports problems as GraphQL errors.** An unknown study gives `Study not found!`
  with `extensions.code` `INTERNAL_SERVER_ERROR`. The helper reads it as `NotFound` only when it is the
  reply's single error, on HTTP 200, with no partial data, names exactly the id that was asked for,
  and carries no code or that one; any other code (`SERVICE_UNAVAILABLE`, …) is a failure. A study that has no matrix of the requested type gives `Matrix data not found!`
  — three of the first four non-CPTAC proteome studies tried (PDC000231, PDC000152, PDC000433) had no
  `log2_ratio` matrix. That is a failure to report, never an empty result.
- **`paginatedDataMatrix` is in the published API documentation but no longer exists**: the server
  answers `Cannot query field "paginatedDataMatrix"`. Use `quantDataMatrix`, which returns the whole
  matrix: 18 MB and about a minute for PDC000127, 2 min 11 s for its phosphoproteome (PDC000128).
- **Matrix cells are strings**, with `"NaN"` where a gene was not quantified in that aliquot. The
  helper reads `NaN`, `inf` and other non-finite values as missing. A gene absent from a matrix (MYC
  in PDC000127's `log2_ratio` matrix) is absent from that matrix; it may still appear in other files.
- **Rows are genes in a proteome matrix and sites in a phospho matrix.** PDC000128's 44,312 rows are
  RefSeq protein plus site, such as `NP_000005.2:y708` (lowercase residue, then position).
- **`log2_ratio` is relative**: each aliquot against the study's common reference (the pooled channel
  of the TMT plex), not an absolute amount, so compare within a study.
- **Report files come with an md5 and a signed CloudFront URL** that expires; ask `filesPerStudy` again
  rather than storing the URL.

## Setup

This writes `pdc.py`, the helper the later blocks import. It validates every reply: an HTTP status
other than 200, any GraphQL error, partial data, `null` data, a missing field, a non-JSON body or a
record for a different id raises `PDCError`; only PDC's own clean "no such record" answers raise
`NotFound`. It also refuses every data query until you accept the data use agreement.

```bash
cat > pdc.py <<'PYEOF'
"""Small client for the NCI Proteomic Data Commons GraphQL API (https://pdc.cancer.gov/graphql).

Data queries need you to accept the CPTAC data use agreement first:
https://pdc.cancer.gov/pdc/data-use-agreement
Opt in with accept_dua() or the environment variable PDC_ACCEPT_DUA=1."""
import hashlib, http.client, json, math, os, re, statistics, tempfile, time
import urllib.error, urllib.parse, urllib.request

URL = "https://pdc.cancer.gov/graphql"
DUA_URL = "https://pdc.cancer.gov/pdc/data-use-agreement"
UA = "heurekaskills-cptac-pdc/1.0"
NOT_FOUND = re.compile(r"(?:Study|Case|File) not found! [a-z_]+: (\S+)")
NOT_FOUND_CODES = {None, "INTERNAL_SERVER_ERROR"}   # PDC labels its not-found errors this way
_accepted = os.environ.get("PDC_ACCEPT_DUA") == "1"

class PDCError(Exception):
    """The request failed or the reply was not the shape PDC documents."""

class NotFound(PDCError):
    """PDC answered cleanly and has no record for this identifier."""

def accept_dua():
    """Record that you have read and accept the CPTAC data use agreement at DUA_URL."""
    global _accepted
    _accepted = True

def _post(query, tries=3):
    body = json.dumps({"query": query}).encode()
    for attempt in range(tries):
        req = urllib.request.Request(URL, data=body, headers={
            "Content-Type": "application/json", "User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                status, raw = r.status, r.read()
        except urllib.error.HTTPError as e:
            try:
                status, raw = e.code, e.read()
            except (http.client.HTTPException, OSError):
                status, raw = e.code, b""
        except (http.client.HTTPException, OSError) as e:
            if attempt + 1 == tries:
                raise PDCError(f"request failed: {e}") from e
            time.sleep(2 ** attempt)
            continue
        if status >= 500 and attempt + 1 < tries:
            time.sleep(2 ** attempt)
            continue
        return status, raw
    raise PDCError("request failed after retries")

def gql(query, field, ident=None):
    """Run one data query and return data[field].

    HTTP status other than 200, any GraphQL error, partial data, null data or a missing field
    raises PDCError. NotFound only for a clean reply whose one error is PDC's not-found message
    naming exactly `ident`, with no error code or the code PDC uses for it."""
    if not _accepted:
        raise PDCError(f"read and accept the CPTAC data use agreement first ({DUA_URL}), "
                       "then call pdc.accept_dua() or set PDC_ACCEPT_DUA=1")
    status, raw = _post(query)
    if status != 200:
        raise PDCError(f"HTTP {status}: {raw[:160]!r}")
    try:
        doc = json.loads(raw)
    except ValueError as e:
        raise PDCError(f"not JSON: {raw[:120]!r}") from e
    if not isinstance(doc, dict):
        raise PDCError("reply is not a JSON object")
    errors, data = doc.get("errors"), doc.get("data")
    if errors is not None:
        errs = errors if isinstance(errors, list) else [errors]
        msgs = [e.get("message") if isinstance(e, dict) else None for e in errs]
        partial = isinstance(data, dict) and any(v is not None for v in data.values())
        if len(errs) == 1 and isinstance(errs[0], dict) and isinstance(msgs[0], str) \
                and not partial and ident is not None:
            m = NOT_FOUND.fullmatch(msgs[0])
            ext = errs[0].get("extensions")
            code = ext.get("code") if isinstance(ext, dict) else None
            if m and m.group(1) == ident and code in NOT_FOUND_CODES:
                raise NotFound(msgs[0])
        raise PDCError("; ".join(str(m) for m in msgs) or "errors array")
    if not isinstance(data, dict) or data.get(field) is None:
        raise PDCError(f"reply has no data.{field}")
    return data[field]

def _records(rows, what):
    if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
        raise PDCError(f"{what}: expected a list of records")
    return rows

def _q(s):
    return json.dumps(s)  # a GraphQL string literal

def study(pdc_study_id):
    rows = _records(gql("{ study(pdc_study_id: %s acceptDUA: true) { pdc_study_id study_id "
                        "study_submitter_id study_name program_name project_name disease_type "
                        "primary_site analytical_fraction experiment_type cases_count "
                        "aliquots_count } }" % _q(pdc_study_id), "study"), "study")
    if not rows:
        raise NotFound(f"study {pdc_study_id!r}: PDC has no such record")
    if len(rows) != 1 or rows[0].get("pdc_study_id") != pdc_study_id:
        raise PDCError(f"study {pdc_study_id!r}: expected exactly that study, got "
                       f"{[r.get('pdc_study_id') for r in rows]}")
    return rows[0]

def case(case_submitter_id):
    """One case. gdc_case_id is the GDC case UUID, or None when PDC lists no GDC link."""
    rows = _records(gql("{ case(case_submitter_id: %s acceptDUA: true) { case_id "
                        "case_submitter_id project_submitter_id disease_type primary_site "
                        "externalReferences { reference_resource_shortname "
                        "reference_entity_location } } }" % _q(case_submitter_id), "case"), "case")
    if not rows:
        raise NotFound(f"case {case_submitter_id!r}: PDC has no such record")
    if len(rows) != 1 or rows[0].get("case_submitter_id") != case_submitter_id:
        raise PDCError(f"case {case_submitter_id!r}: expected exactly that case")
    rec = rows[0]
    refs = rec.get("externalReferences")
    if refs is None:
        refs = []
    if not isinstance(refs, list):
        raise PDCError("case: externalReferences is not a list")
    ids = set()
    for x in refs:
        if not isinstance(x, dict) or not isinstance(x.get("reference_resource_shortname"), str):
            raise PDCError(f"case: malformed external reference {x!r}")
        if x["reference_resource_shortname"] != "GDC":
            continue
        loc = x.get("reference_entity_location")
        m = re.fullmatch(r"https://portal\.gdc\.cancer\.gov/cases/([0-9a-f-]{36})", loc or "")
        if not m:
            raise PDCError(f"case: GDC reference with an unexpected location {loc!r}")
        ids.add(m.group(1))
    if len(ids) > 1:
        raise PDCError(f"case {case_submitter_id!r}: {len(ids)} different GDC cases {sorted(ids)}")
    rec["gdc_case_id"] = ids.pop() if ids else None
    return rec

def aliquots(pdc_study_id, page=100):
    """aliquot_submitter_id -> {aliquot_id, case_submitter_id, sample_submitter_id, sample_type}.

    Raises if a page lacks samples, the total changes, or an aliquot or sample turns up again
    with a different id, case or sample type."""
    out, by_uuid, sample_type, sample_case, offset, total = {}, {}, {}, {}, 0, None
    while total is None or offset < total:
        res = gql("{ paginatedCasesSamplesAliquots(pdc_study_id: %s offset: %d limit: %d "
                  "acceptDUA: true) { total casesSamplesAliquots { case_submitter_id samples { "
                  "sample_submitter_id sample_type aliquots { aliquot_id aliquot_submitter_id } "
                  "} } } }" % (_q(pdc_study_id), offset, page), "paginatedCasesSamplesAliquots")
        if not isinstance(res, dict):
            raise PDCError("paginatedCasesSamplesAliquots: not an object")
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
            samples = c.get("samples") if isinstance(c, dict) else None
            if not isinstance(samples, list) or not c.get("case_submitter_id"):
                raise PDCError(f"case record without samples: {str(c)[:100]}")
            for s in samples:
                if not isinstance(s, dict) or not s.get("sample_submitter_id") \
                        or not s.get("sample_type") or not isinstance(s.get("aliquots"), list):
                    raise PDCError(f"malformed sample in case {c['case_submitter_id']!r}")
                sid = s["sample_submitter_id"]
                if sample_type.setdefault(sid, s["sample_type"]) != s["sample_type"]:
                    raise PDCError(f"sample {sid!r} has conflicting sample types")
                if sample_case.setdefault(sid, c["case_submitter_id"]) != c["case_submitter_id"]:
                    raise PDCError(f"sample {sid!r} appears under more than one case")
                for a in s["aliquots"]:
                    key, uid = (a.get("aliquot_submitter_id"), a.get("aliquot_id")) \
                        if isinstance(a, dict) else (None, None)
                    if not key or not uid:
                        raise PDCError(f"malformed aliquot in sample {sid!r}")
                    rec = {"aliquot_id": uid, "case_submitter_id": c["case_submitter_id"],
                           "sample_submitter_id": sid, "sample_type": s["sample_type"]}
                    if out.setdefault(key, rec) != rec or by_uuid.setdefault(uid, key) != key:
                        raise PDCError(f"aliquot {key!r} / {uid} appears with conflicting records")
        offset += len(cases)
    if offset != total:
        raise PDCError(f"collected {offset} cases, PDC advertised {total}")
    return out

def _cell(v):
    if v is None:
        return None
    if not isinstance(v, str):
        raise PDCError(f"quantDataMatrix: cell is not a string: {v!r}")
    try:
        x = float(v)
    except ValueError as e:
        raise PDCError(f"quantDataMatrix: non-numeric cell {v!r}") from e
    return x if math.isfinite(x) else None   # "NaN", "inf": not an observation

def matrix(pdc_study_id, data_type="log2_ratio"):
    """Return (columns, rows): columns are aliquot_submitter_ids, rows map feature -> floats/None.

    The header cell is '<uuid>:<aliquot_submitter_id>'. The uuid is not the aliquot_id that
    paginatedCasesSamplesAliquots returns, so join on the submitter id after the colon."""
    m = gql("{ quantDataMatrix(pdc_study_id: %s data_type: %s acceptDUA: true) }"
            % (_q(pdc_study_id), _q(data_type)), "quantDataMatrix", ident=pdc_study_id)
    if not isinstance(m, list) or len(m) < 2 or not isinstance(m[0], list) \
            or m[0][:1] != ["Gene/Aliquot"] or len(m[0]) < 2:
        raise PDCError("quantDataMatrix: no 'Gene/Aliquot' header with aliquot columns")
    cols = []
    for c in m[0][1:]:
        parts = c.split(":") if isinstance(c, str) else []
        if len(parts) != 2 or not parts[1].strip():
            raise PDCError(f"quantDataMatrix: header cell {c!r} is not '<uuid>:<aliquot_submitter_id>'")
        cols.append(parts[1])
    if len(set(cols)) != len(cols):
        raise PDCError("quantDataMatrix: repeated aliquot columns")
    rows = {}
    for r in m[1:]:
        if not isinstance(r, list) or len(r) != len(m[0]):
            raise PDCError("quantDataMatrix: a row has the wrong number of cells")
        if not isinstance(r[0], str) or not r[0].strip():
            raise PDCError(f"quantDataMatrix: blank feature key {r[0]!r}")
        if r[0] in rows:
            raise PDCError(f"quantDataMatrix: feature {r[0]!r} appears twice")
        rows[r[0]] = [_cell(v) for v in r[1:]]
    return cols, rows

def check_columns(cols, aliquot_map, reference="Pooled Sample"):
    """Raise unless the matrix columns are exactly the study's aliquots, less its pooled reference.

    The reference channel every log2 ratio is taken against has no column of its own; in CPTAC
    studies its case_submitter_id is 'Pooled Sample'."""
    extra = sorted(set(cols) - set(aliquot_map))
    missing = sorted(a for a, rec in aliquot_map.items()
                     if a not in set(cols) and rec["case_submitter_id"] != reference)
    if extra or missing:
        raise PDCError(f"matrix columns do not match the study's aliquots: {len(extra)} without "
                       f"a case (e.g. {extra[:3]}), {len(missing)} aliquots without a column "
                       f"(e.g. {missing[:3]})")

def by_case(cols, values, aliquot_map, sample_type):
    """{case_submitter_id: median of that case's quantified aliquots of this sample type}.

    Every column must map to an aliquot; an unmapped column raises rather than being dropped."""
    unmapped = [c for c in cols if c not in aliquot_map]
    if unmapped:
        raise PDCError(f"{len(unmapped)} matrix columns have no case, e.g. {unmapped[:3]}")
    per = {}
    for c, v in zip(cols, values):
        a = aliquot_map[c]
        if v is not None and a["sample_type"] == sample_type:
            per.setdefault(a["case_submitter_id"], []).append(v)
    if not per:
        raise PDCError(f"no quantified aliquots of sample type {sample_type!r}")
    return {k: statistics.median(v) for k, v in per.items()}

def files(pdc_study_id, data_category):
    rows = _records(gql("{ filesPerStudy(pdc_study_id: %s data_category: %s acceptDUA: true) { "
                        "pdc_study_id file_id file_name file_type data_category md5sum file_size "
                        "signedUrl { url } } }" % (_q(pdc_study_id), _q(data_category)),
                        "filesPerStudy"), "filesPerStudy")
    for f in rows:
        url = (f.get("signedUrl") or {}).get("url") if isinstance(f.get("signedUrl"), dict) else None
        name = f.get("file_name")
        if f.get("pdc_study_id") != pdc_study_id or f.get("data_category") != data_category \
                or not isinstance(name, str) or not name or os.path.basename(name) != name \
                or not re.fullmatch(r"\d+", str(f.get("file_size") or "")) \
                or not re.fullmatch(r"[0-9a-f]{32}", str(f.get("md5sum"))) \
                or not isinstance(url, str) or urllib.parse.urlparse(url).scheme != "https":
            raise PDCError(f"filesPerStudy: malformed or foreign record {str(f)[:140]}")
    return rows

def download(f, dest_dir="."):
    """Fetch one filesPerStudy record into dest_dir, md5- and size-checked before it appears."""
    url = (f.get("signedUrl") or {}).get("url")
    name, size = f.get("file_name"), str(f.get("file_size") or "")
    if not isinstance(url, str) or urllib.parse.urlparse(url).scheme != "https" \
            or not isinstance(name, str) or not name or os.path.basename(name) != name \
            or not size.isdigit() or not re.fullmatch(r"[0-9a-f]{32}", str(f.get("md5sum"))):
        raise PDCError("download: record lacks an https URL, a plain file name, a size or an md5")
    dest = os.path.join(dest_dir, name)
    fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".pdc-", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            md5, n = hashlib.md5(), 0
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=300) as r:
                if r.status != 200:
                    raise PDCError(f"download HTTP {r.status}")
                for chunk in iter(lambda: r.read(1 << 20), b""):
                    md5.update(chunk); out.write(chunk); n += len(chunk)
        if n != int(size) or md5.hexdigest() != f["md5sum"]:
            raise PDCError(f"{name}: got {n} bytes md5 {md5.hexdigest()}, "
                           f"PDC says {size} bytes md5 {f['md5sum']}")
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

Summarise per case, not per aliquot: a case measured several times would otherwise count several
times. `pdc.check_columns` stops unless the matrix columns are exactly the study's aliquots less its
pooled reference, and `pdc.by_case` gives each case the median of its quantified aliquots of one
sample type. Run with `PDC_ACCEPT_DUA=1`.

```python
import statistics
import pdc

study_id, gene = "PDC000127", "VIM"
s = pdc.study(study_id)
aliquots = pdc.aliquots(study_id)          # aliquot_submitter_id -> case, sample, sample_type
cols, rows = pdc.matrix(study_id)          # about a minute; 18 MB
pdc.check_columns(cols, aliquots)          # raises on a missing or unexpected column
print(len(cols), "matrix columns of", s["aliquots_count"], "aliquots; without a column:",
      sorted(set(aliquots) - set(cols)))

if gene not in rows:
    print(gene, "is not in this study's log2_ratio matrix")
else:
    for st in ("Primary Tumor", "Solid Tissue Normal"):
        per_case = pdc.by_case(cols, rows[gene], aliquots, st)
        n_aliquots = sum(1 for a, x in zip(cols, rows[gene])
                         if x is not None and aliquots[a]["sample_type"] == st)
        print(f"{gene} {st}: {len(per_case)} cases ({n_aliquots} aliquots), "
              f"median of case medians {statistics.median(per_case.values()):.3f}")
```

Output on 2026-12-13:

```text
207 matrix columns of 208 aliquots; without a column: ['Pooled Sample']
VIM Primary Tumor: 110 cases (110 aliquots), median of case medians 0.424
VIM Solid Tissue Normal: 84 cases (84 aliquots), median of case medians -0.708
```

The other columns are 8 aliquots with sample type `Not Reported` and 5 cell lines. Swap
`pdc.matrix(study_id, "log2_ratio")` onto a phosphoproteome study id to get one row per site.

## Get the files

`filesPerStudy` lists a study's files in one data category with their md5 and a signed URL; the
helper checks each record's category, plain file name, size, md5 and https URL. `pdc.download` writes
to a temporary name, checks the byte count and md5 against PDC's record,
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
case C3L-00004, and that study's `.sample.txt` report. All were reachable on 2026-12-13. **The block runs only
if you have set `PDC_ACCEPT_DUA=1` yourself**, after reading the CPTAC data use agreement
(https://pdc.cancer.gov/pdc/data-use-agreement). Without it the block stops before any query and
names the agreement. The block never sets the variable, and an agent must not set it for you. With it
set, the checks first confirm the helper refuses a data query while acceptance is withdrawn.

**Dataset probes.** The URLs in `datasets:` are PDC's release-version query (which takes no
`acceptDUA` argument) and the API documentation's JSON. Neither sends an acceptance, so the registry's nightly liveness check never
accepts the agreement on anyone's behalf; the data themselves are checked here.

**Run:** one block, from an empty directory. It writes the helper and a check script, checks the live
answers — the matrix's columns are exactly every aliquot except the pooled reference, and VIM's case
counts per group are exact — then feeds the helper stubbed replies with known answers. Errors, partial
data, HTTP 5xx, a not-found error naming another id or carrying another code, foreign or extra records,
bad GDC links, malformed matrices, non-finite cells, missing or unexpected columns, a sample under two
cases, contradictory pages, bad file records and an md5 mismatch must all raise, and the
rejected download must leave no file behind. About a minute and a half, most of it the matrix.

```bash
if [ "${PDC_ACCEPT_DUA:-}" != "1" ]; then
  echo "Stopped: read the CPTAC data use agreement (https://pdc.cancer.gov/pdc/data-use-agreement)," >&2
  echo "then set PDC_ACCEPT_DUA=1 yourself and run this block again." >&2
  exit 2
fi
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > pdc.py <<'PYEOF'
"""Small client for the NCI Proteomic Data Commons GraphQL API (https://pdc.cancer.gov/graphql).

Data queries need you to accept the CPTAC data use agreement first:
https://pdc.cancer.gov/pdc/data-use-agreement
Opt in with accept_dua() or the environment variable PDC_ACCEPT_DUA=1."""
import hashlib, http.client, json, math, os, re, statistics, tempfile, time
import urllib.error, urllib.parse, urllib.request

URL = "https://pdc.cancer.gov/graphql"
DUA_URL = "https://pdc.cancer.gov/pdc/data-use-agreement"
UA = "heurekaskills-cptac-pdc/1.0"
NOT_FOUND = re.compile(r"(?:Study|Case|File) not found! [a-z_]+: (\S+)")
NOT_FOUND_CODES = {None, "INTERNAL_SERVER_ERROR"}   # PDC labels its not-found errors this way
_accepted = os.environ.get("PDC_ACCEPT_DUA") == "1"

class PDCError(Exception):
    """The request failed or the reply was not the shape PDC documents."""

class NotFound(PDCError):
    """PDC answered cleanly and has no record for this identifier."""

def accept_dua():
    """Record that you have read and accept the CPTAC data use agreement at DUA_URL."""
    global _accepted
    _accepted = True

def _post(query, tries=3):
    body = json.dumps({"query": query}).encode()
    for attempt in range(tries):
        req = urllib.request.Request(URL, data=body, headers={
            "Content-Type": "application/json", "User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                status, raw = r.status, r.read()
        except urllib.error.HTTPError as e:
            try:
                status, raw = e.code, e.read()
            except (http.client.HTTPException, OSError):
                status, raw = e.code, b""
        except (http.client.HTTPException, OSError) as e:
            if attempt + 1 == tries:
                raise PDCError(f"request failed: {e}") from e
            time.sleep(2 ** attempt)
            continue
        if status >= 500 and attempt + 1 < tries:
            time.sleep(2 ** attempt)
            continue
        return status, raw
    raise PDCError("request failed after retries")

def gql(query, field, ident=None):
    """Run one data query and return data[field].

    HTTP status other than 200, any GraphQL error, partial data, null data or a missing field
    raises PDCError. NotFound only for a clean reply whose one error is PDC's not-found message
    naming exactly `ident`, with no error code or the code PDC uses for it."""
    if not _accepted:
        raise PDCError(f"read and accept the CPTAC data use agreement first ({DUA_URL}), "
                       "then call pdc.accept_dua() or set PDC_ACCEPT_DUA=1")
    status, raw = _post(query)
    if status != 200:
        raise PDCError(f"HTTP {status}: {raw[:160]!r}")
    try:
        doc = json.loads(raw)
    except ValueError as e:
        raise PDCError(f"not JSON: {raw[:120]!r}") from e
    if not isinstance(doc, dict):
        raise PDCError("reply is not a JSON object")
    errors, data = doc.get("errors"), doc.get("data")
    if errors is not None:
        errs = errors if isinstance(errors, list) else [errors]
        msgs = [e.get("message") if isinstance(e, dict) else None for e in errs]
        partial = isinstance(data, dict) and any(v is not None for v in data.values())
        if len(errs) == 1 and isinstance(errs[0], dict) and isinstance(msgs[0], str) \
                and not partial and ident is not None:
            m = NOT_FOUND.fullmatch(msgs[0])
            ext = errs[0].get("extensions")
            code = ext.get("code") if isinstance(ext, dict) else None
            if m and m.group(1) == ident and code in NOT_FOUND_CODES:
                raise NotFound(msgs[0])
        raise PDCError("; ".join(str(m) for m in msgs) or "errors array")
    if not isinstance(data, dict) or data.get(field) is None:
        raise PDCError(f"reply has no data.{field}")
    return data[field]

def _records(rows, what):
    if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
        raise PDCError(f"{what}: expected a list of records")
    return rows

def _q(s):
    return json.dumps(s)  # a GraphQL string literal

def study(pdc_study_id):
    rows = _records(gql("{ study(pdc_study_id: %s acceptDUA: true) { pdc_study_id study_id "
                        "study_submitter_id study_name program_name project_name disease_type "
                        "primary_site analytical_fraction experiment_type cases_count "
                        "aliquots_count } }" % _q(pdc_study_id), "study"), "study")
    if not rows:
        raise NotFound(f"study {pdc_study_id!r}: PDC has no such record")
    if len(rows) != 1 or rows[0].get("pdc_study_id") != pdc_study_id:
        raise PDCError(f"study {pdc_study_id!r}: expected exactly that study, got "
                       f"{[r.get('pdc_study_id') for r in rows]}")
    return rows[0]

def case(case_submitter_id):
    """One case. gdc_case_id is the GDC case UUID, or None when PDC lists no GDC link."""
    rows = _records(gql("{ case(case_submitter_id: %s acceptDUA: true) { case_id "
                        "case_submitter_id project_submitter_id disease_type primary_site "
                        "externalReferences { reference_resource_shortname "
                        "reference_entity_location } } }" % _q(case_submitter_id), "case"), "case")
    if not rows:
        raise NotFound(f"case {case_submitter_id!r}: PDC has no such record")
    if len(rows) != 1 or rows[0].get("case_submitter_id") != case_submitter_id:
        raise PDCError(f"case {case_submitter_id!r}: expected exactly that case")
    rec = rows[0]
    refs = rec.get("externalReferences")
    if refs is None:
        refs = []
    if not isinstance(refs, list):
        raise PDCError("case: externalReferences is not a list")
    ids = set()
    for x in refs:
        if not isinstance(x, dict) or not isinstance(x.get("reference_resource_shortname"), str):
            raise PDCError(f"case: malformed external reference {x!r}")
        if x["reference_resource_shortname"] != "GDC":
            continue
        loc = x.get("reference_entity_location")
        m = re.fullmatch(r"https://portal\.gdc\.cancer\.gov/cases/([0-9a-f-]{36})", loc or "")
        if not m:
            raise PDCError(f"case: GDC reference with an unexpected location {loc!r}")
        ids.add(m.group(1))
    if len(ids) > 1:
        raise PDCError(f"case {case_submitter_id!r}: {len(ids)} different GDC cases {sorted(ids)}")
    rec["gdc_case_id"] = ids.pop() if ids else None
    return rec

def aliquots(pdc_study_id, page=100):
    """aliquot_submitter_id -> {aliquot_id, case_submitter_id, sample_submitter_id, sample_type}.

    Raises if a page lacks samples, the total changes, or an aliquot or sample turns up again
    with a different id, case or sample type."""
    out, by_uuid, sample_type, sample_case, offset, total = {}, {}, {}, {}, 0, None
    while total is None or offset < total:
        res = gql("{ paginatedCasesSamplesAliquots(pdc_study_id: %s offset: %d limit: %d "
                  "acceptDUA: true) { total casesSamplesAliquots { case_submitter_id samples { "
                  "sample_submitter_id sample_type aliquots { aliquot_id aliquot_submitter_id } "
                  "} } } }" % (_q(pdc_study_id), offset, page), "paginatedCasesSamplesAliquots")
        if not isinstance(res, dict):
            raise PDCError("paginatedCasesSamplesAliquots: not an object")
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
            samples = c.get("samples") if isinstance(c, dict) else None
            if not isinstance(samples, list) or not c.get("case_submitter_id"):
                raise PDCError(f"case record without samples: {str(c)[:100]}")
            for s in samples:
                if not isinstance(s, dict) or not s.get("sample_submitter_id") \
                        or not s.get("sample_type") or not isinstance(s.get("aliquots"), list):
                    raise PDCError(f"malformed sample in case {c['case_submitter_id']!r}")
                sid = s["sample_submitter_id"]
                if sample_type.setdefault(sid, s["sample_type"]) != s["sample_type"]:
                    raise PDCError(f"sample {sid!r} has conflicting sample types")
                if sample_case.setdefault(sid, c["case_submitter_id"]) != c["case_submitter_id"]:
                    raise PDCError(f"sample {sid!r} appears under more than one case")
                for a in s["aliquots"]:
                    key, uid = (a.get("aliquot_submitter_id"), a.get("aliquot_id")) \
                        if isinstance(a, dict) else (None, None)
                    if not key or not uid:
                        raise PDCError(f"malformed aliquot in sample {sid!r}")
                    rec = {"aliquot_id": uid, "case_submitter_id": c["case_submitter_id"],
                           "sample_submitter_id": sid, "sample_type": s["sample_type"]}
                    if out.setdefault(key, rec) != rec or by_uuid.setdefault(uid, key) != key:
                        raise PDCError(f"aliquot {key!r} / {uid} appears with conflicting records")
        offset += len(cases)
    if offset != total:
        raise PDCError(f"collected {offset} cases, PDC advertised {total}")
    return out

def _cell(v):
    if v is None:
        return None
    if not isinstance(v, str):
        raise PDCError(f"quantDataMatrix: cell is not a string: {v!r}")
    try:
        x = float(v)
    except ValueError as e:
        raise PDCError(f"quantDataMatrix: non-numeric cell {v!r}") from e
    return x if math.isfinite(x) else None   # "NaN", "inf": not an observation

def matrix(pdc_study_id, data_type="log2_ratio"):
    """Return (columns, rows): columns are aliquot_submitter_ids, rows map feature -> floats/None.

    The header cell is '<uuid>:<aliquot_submitter_id>'. The uuid is not the aliquot_id that
    paginatedCasesSamplesAliquots returns, so join on the submitter id after the colon."""
    m = gql("{ quantDataMatrix(pdc_study_id: %s data_type: %s acceptDUA: true) }"
            % (_q(pdc_study_id), _q(data_type)), "quantDataMatrix", ident=pdc_study_id)
    if not isinstance(m, list) or len(m) < 2 or not isinstance(m[0], list) \
            or m[0][:1] != ["Gene/Aliquot"] or len(m[0]) < 2:
        raise PDCError("quantDataMatrix: no 'Gene/Aliquot' header with aliquot columns")
    cols = []
    for c in m[0][1:]:
        parts = c.split(":") if isinstance(c, str) else []
        if len(parts) != 2 or not parts[1].strip():
            raise PDCError(f"quantDataMatrix: header cell {c!r} is not '<uuid>:<aliquot_submitter_id>'")
        cols.append(parts[1])
    if len(set(cols)) != len(cols):
        raise PDCError("quantDataMatrix: repeated aliquot columns")
    rows = {}
    for r in m[1:]:
        if not isinstance(r, list) or len(r) != len(m[0]):
            raise PDCError("quantDataMatrix: a row has the wrong number of cells")
        if not isinstance(r[0], str) or not r[0].strip():
            raise PDCError(f"quantDataMatrix: blank feature key {r[0]!r}")
        if r[0] in rows:
            raise PDCError(f"quantDataMatrix: feature {r[0]!r} appears twice")
        rows[r[0]] = [_cell(v) for v in r[1:]]
    return cols, rows

def check_columns(cols, aliquot_map, reference="Pooled Sample"):
    """Raise unless the matrix columns are exactly the study's aliquots, less its pooled reference.

    The reference channel every log2 ratio is taken against has no column of its own; in CPTAC
    studies its case_submitter_id is 'Pooled Sample'."""
    extra = sorted(set(cols) - set(aliquot_map))
    missing = sorted(a for a, rec in aliquot_map.items()
                     if a not in set(cols) and rec["case_submitter_id"] != reference)
    if extra or missing:
        raise PDCError(f"matrix columns do not match the study's aliquots: {len(extra)} without "
                       f"a case (e.g. {extra[:3]}), {len(missing)} aliquots without a column "
                       f"(e.g. {missing[:3]})")

def by_case(cols, values, aliquot_map, sample_type):
    """{case_submitter_id: median of that case's quantified aliquots of this sample type}.

    Every column must map to an aliquot; an unmapped column raises rather than being dropped."""
    unmapped = [c for c in cols if c not in aliquot_map]
    if unmapped:
        raise PDCError(f"{len(unmapped)} matrix columns have no case, e.g. {unmapped[:3]}")
    per = {}
    for c, v in zip(cols, values):
        a = aliquot_map[c]
        if v is not None and a["sample_type"] == sample_type:
            per.setdefault(a["case_submitter_id"], []).append(v)
    if not per:
        raise PDCError(f"no quantified aliquots of sample type {sample_type!r}")
    return {k: statistics.median(v) for k, v in per.items()}

def files(pdc_study_id, data_category):
    rows = _records(gql("{ filesPerStudy(pdc_study_id: %s data_category: %s acceptDUA: true) { "
                        "pdc_study_id file_id file_name file_type data_category md5sum file_size "
                        "signedUrl { url } } }" % (_q(pdc_study_id), _q(data_category)),
                        "filesPerStudy"), "filesPerStudy")
    for f in rows:
        url = (f.get("signedUrl") or {}).get("url") if isinstance(f.get("signedUrl"), dict) else None
        name = f.get("file_name")
        if f.get("pdc_study_id") != pdc_study_id or f.get("data_category") != data_category \
                or not isinstance(name, str) or not name or os.path.basename(name) != name \
                or not re.fullmatch(r"\d+", str(f.get("file_size") or "")) \
                or not re.fullmatch(r"[0-9a-f]{32}", str(f.get("md5sum"))) \
                or not isinstance(url, str) or urllib.parse.urlparse(url).scheme != "https":
            raise PDCError(f"filesPerStudy: malformed or foreign record {str(f)[:140]}")
    return rows

def download(f, dest_dir="."):
    """Fetch one filesPerStudy record into dest_dir, md5- and size-checked before it appears."""
    url = (f.get("signedUrl") or {}).get("url")
    name, size = f.get("file_name"), str(f.get("file_size") or "")
    if not isinstance(url, str) or urllib.parse.urlparse(url).scheme != "https" \
            or not isinstance(name, str) or not name or os.path.basename(name) != name \
            or not size.isdigit() or not re.fullmatch(r"[0-9a-f]{32}", str(f.get("md5sum"))):
        raise PDCError("download: record lacks an https URL, a plain file name, a size or an md5")
    dest = os.path.join(dest_dir, name)
    fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".pdc-", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            md5, n = hashlib.md5(), 0
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=300) as r:
                if r.status != 200:
                    raise PDCError(f"download HTTP {r.status}")
                for chunk in iter(lambda: r.read(1 << 20), b""):
                    md5.update(chunk); out.write(chunk); n += len(chunk)
        if n != int(size) or md5.hexdigest() != f["md5sum"]:
            raise PDCError(f"{name}: got {n} bytes md5 {md5.hexdigest()}, "
                           f"PDC says {size} bytes md5 {f['md5sum']}")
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

# ---- the DUA gate --------------------------------------------------------
if os.environ.get("PDC_ACCEPT_DUA") != "1":
    raise SystemExit("FAIL set PDC_ACCEPT_DUA=1 only once you have read and accepted "
                     + pdc.DUA_URL)
pdc._accepted = False
msg = must_raise(pdc.PDCError, pdc.study, "PDC000127", why="query before accepting the DUA")
if pdc.DUA_URL not in msg:
    raise SystemExit(f"FAIL the refusal should name the DUA: {msg}")
pdc._accepted = True   # restore the acceptance the person gave through PDC_ACCEPT_DUA=1
ok("no data query is sent before the DUA is accepted")

# ---- live ----------------------------------------------------------------
s = pdc.study("PDC000127")
if (s["pdc_study_id"], s["analytical_fraction"], s["experiment_type"]) != ("PDC000127", "Proteome", "TMT10") \
        or "CCRCC" not in s["study_name"]:
    raise SystemExit(f"FAIL study identity: {s}")
ok(f"study PDC000127 = {s['study_name']} ({s['cases_count']} cases, {s['aliquots_count']} aliquots)")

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
if len(al) != s["aliquots_count"]:
    raise SystemExit(f"FAIL {len(al)} aliquots mapped, study says {s['aliquots_count']}")
without_column = sorted(set(al) - set(cols))
if without_column != ["Pooled Sample"] or not set(cols) <= set(al):
    raise SystemExit(f"FAIL matrix columns should be every aliquot except the pooled reference; "
                     f"missing {without_column[:5]}, extra {sorted(set(cols) - set(al))[:5]}")
pdc.check_columns(cols, al)
if len(rows) < 5000:
    raise SystemExit(f"FAIL only {len(rows)} genes")
groups = {st: pdc.by_case(cols, rows["VIM"], al, st) for st in ("Primary Tumor", "Solid Tissue Normal")}
n = {st: len(g) for st, g in groups.items()}
if n != {"Primary Tumor": 110, "Solid Tissue Normal": 84}:
    raise SystemExit(f"FAIL cases per group: {n}")
for st, g in groups.items():
    for case_id in g:
        labels = {al[a]["sample_type"] for a in cols if al[a]["case_submitter_id"] == case_id
                  and al[a]["sample_type"] == st}
        if labels != {st}:
            raise SystemExit(f"FAIL {case_id} label mismatch in {st}")
med = {st: statistics.median(g.values()) for st, g in groups.items()}
if not med["Primary Tumor"] > med["Solid Tissue Normal"]:
    raise SystemExit(f"FAIL VIM tumor vs normal: {med}")
ok(f"{len(cols)} columns = every aliquot but the pooled reference; VIM median of case medians "
   f"tumor {med['Primary Tumor']:.3f} (110 cases) > normal {med['Solid Tissue Normal']:.3f} (84 cases)")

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

S = {"pdc_study_id": "PDC000127"}
for why, status, body in [
        ("errors array", 200, {"errors": [{"message": "boom"}], "data": {"study": []}}),
        ("null data", 200, {"data": None}),
        ("missing field", 200, {"data": {"other": []}}),
        ("HTML page", 200, b"<html>maintenance</html>"),
        ("HTTP 500, no errors", 500, {"data": {"study": [S]}}),
        ("HTTP 503 with a not-found message", 503, {"errors": [{"message": "Study not found! pdc_study_id: PDC000127"}]}),
        ("not-found message with extra text", 200, {"errors": [{"message": "Study not found! pdc_study_id: PDC000127 (cache timeout)"}]}),
        ("not-found plus a second error", 200, {"errors": [{"message": "Study not found! pdc_study_id: PDC000127"},
                                                          {"message": "metadata service timed out"}]}),
        ("not-found with partial data", 200, {"errors": [{"message": "Study not found! pdc_study_id: PDC000127"}],
                                             "data": {"study": [S]}}),
        ("foreign record", 200, {"data": {"study": [{"pdc_study_id": "PDC000128"}]}}),
        ("extra study", 200, {"data": {"study": [S, {"pdc_study_id": "PDC000128"}]}}),
        ("records not objects", 200, {"data": {"study": ["PDC000127"]}})]:
    reply(status, body)
    must_raise(pdc.PDCError, pdc.study, "PDC000127", why=why)
reply(200, {"data": {"study": []}})
must_raise(pdc.NotFound, pdc.study, "PDC000127", why="empty list")
reply(200, {"errors": [{"message": "Study not found! pdc_study_id: PDC1",
                        "extensions": {"code": "INTERNAL_SERVER_ERROR"}}]})
must_raise(pdc.NotFound, pdc.matrix, "PDC1", why="Study not found! message")
for why, err in [("not-found naming another study", {"message": "Study not found! pdc_study_id: PDC2"}),
                 ("not-found with SERVICE_UNAVAILABLE", {"message": "Study not found! pdc_study_id: PDC1",
                                                         "extensions": {"code": "SERVICE_UNAVAILABLE"}}),
                 ("not-found with extra text", {"message": "Study not found! pdc_study_id: PDC1 (retry)"})]:
    reply(200, {"errors": [err]})
    must_raise(pdc.PDCError, pdc.matrix, "PDC1", why=why)

C = {"case_submitter_id": "C1"}
gdc = lambda u: {"reference_resource_shortname": "GDC", "reference_entity_location": u}
U1, U2 = ("https://portal.gdc.cancer.gov/cases/" + x * 8 + "-1111-2222-3333-444444444444" for x in "ab")
for why, refs in [("null GDC location", [gdc(None)]), ("two different GDC cases", [gdc(U1), gdc(U2)]),
                  ("reference not an object", ["GDC"])]:
    reply(200, {"data": {"case": [dict(C, externalReferences=refs)]}})
    must_raise(pdc.PDCError, pdc.case, "C1", why=why)
reply(200, {"data": {"case": [dict(C, externalReferences=[gdc(U1), gdc(U1)])]}})
if pdc.case("C1")["gdc_case_id"] != U1.rsplit("/", 1)[1]:
    raise SystemExit("FAIL a repeated identical GDC link should give that id")

for why, m in [("no header", [["X", "a:b"], ["G", "1"]]),
               ("no aliquot columns", [["Gene/Aliquot"], ["G"]]),
               ("header without submitter id", [["Gene/Aliquot", "a"], ["G", "1"]]),
               ("blank submitter id", [["Gene/Aliquot", "u: "], ["G", "1"]]),
               ("blank feature", [["Gene/Aliquot", "u:A"], [None, "1"]]),
               ("ragged row", [["Gene/Aliquot", "u:A", "v:B"], ["G", "1"]]),
               ("repeated feature", [["Gene/Aliquot", "u:A"], ["G", "1"], ["G", "2"]]),
               ("non-numeric cell", [["Gene/Aliquot", "u:A"], ["G", "high"]])]:
    reply(200, {"data": {"quantDataMatrix": m}})
    must_raise(pdc.PDCError, pdc.matrix, "PDC1", why=why)
reply(200, {"data": {"quantDataMatrix": [["Gene/Aliquot", "u:A", "v:B", "w:C", "x:D"],
                                         ["G", "NaN", " nan ", "+inf", "-0.5"]]}})
if pdc.matrix("PDC1") != (["A", "B", "C", "D"], {"G": [None, None, None, -0.5]}):
    raise SystemExit("FAIL NaN and inf cells should read as None")

T = lambda case: {"aliquot_id": case, "case_submitter_id": case, "sample_submitter_id": case,
                  "sample_type": "Primary Tumor"}
amap = {"a1": T("C1"), "a2": T("C1"), "a3": T("C1"), "a4": T("C2"), "a5": T("C3")}
g = pdc.by_case(["a1", "a2", "a3", "a4", "a5"], [10, 10, 10, -5, -5], amap, "Primary Tumor")
if g != {"C1": 10, "C2": -5, "C3": -5} or statistics.median(g.values()) != -5:
    raise SystemExit(f"FAIL by_case should give one value per case: {g}")
must_raise(pdc.PDCError, pdc.by_case, ["a1", "zz"], [1, None], amap, "Primary Tumor", why="unmapped column")
must_raise(pdc.PDCError, pdc.by_case, ["a1"], [None], amap, "Primary Tumor", why="empty group")
amap2 = dict(amap, ref={"aliquot_id": "r", "case_submitter_id": "Pooled Sample",
                        "sample_submitter_id": "Pooled Sample", "sample_type": "Not Reported"})
pdc.check_columns(["a1", "a2", "a3", "a4", "a5"], amap2)
must_raise(pdc.PDCError, pdc.check_columns, ["a1", "a2", "a3", "a4"], amap2, why="a tumour aliquot without a column")
must_raise(pdc.PDCError, pdc.check_columns, ["a1", "a2", "a3", "a4", "a5", "zz"], amap2, why="an extra column")

def page(total, cases):
    return {"data": {"paginatedCasesSamplesAliquots": {"total": total, "casesSamplesAliquots": cases}}}
def scase(cid, sid, stype, aid, asub):
    return {"case_submitter_id": cid, "samples": [{"sample_submitter_id": sid, "sample_type": stype,
            "aliquots": [{"aliquot_id": aid, "aliquot_submitter_id": asub}]}]}
for why, pages in [
        ("total changing between pages", [page(2, [scase("C1", "S1", "Primary Tumor", "u1", "A1")]),
                                          page(3, [scase("C2", "S2", "Primary Tumor", "u2", "A2")])]),
        ("same aliquot under two submitter ids", [page(2, [scase("C1", "S1", "Primary Tumor", "u1", "A1")]),
                                                  page(2, [scase("C1", "S1", "Primary Tumor", "u1", "A9")])]),
        ("sample with conflicting types", [page(2, [scase("C1", "S1", "Primary Tumor", "u1", "A1")]),
                                           page(2, [scase("C1", "S1", "Solid Tissue Normal", "u2", "A2")])]),
        ("sample under two cases", [page(2, [scase("C1", "S1", "Primary Tumor", "u1", "A1")]),
                                    page(2, [scase("C2", "S1", "Primary Tumor", "u2", "A2")])]),
        ("missing samples", [page(1, [{"case_submitter_id": "C1"}])])]:
    it = iter(pages)
    pdc._post = lambda q, tries=3, it=it: (200, json.dumps(next(it)).encode())
    must_raise(pdc.PDCError, pdc.aliquots, "PDC1", why=why)

good = dict(f[0], file_name="stub.txt", file_size="12", data_category="Protein Assembly")
for why, bad in [("wrong category", dict(good, data_category="Raw Mass Spectra")),
                 ("missing file name", {k: v for k, v in good.items() if k != "file_name"}),
                 ("missing size", {k: v for k, v in good.items() if k != "file_size"}),
                 ("URL without https", dict(good, signedUrl={"url": "d3.example/stub.txt"}))]:
    reply(200, {"data": {"filesPerStudy": [bad]}})
    must_raise(pdc.PDCError, pdc.files, good["pdc_study_id"], "Protein Assembly", why=why)
must_raise(pdc.PDCError, pdc.download, dict(good, signedUrl={"url": "d3.example/stub.txt"}), why="download of a bad URL")
pdc._post = real_post

class Resp(io.BytesIO):
    status = 200
    def __enter__(self): return self
    def __exit__(self, *a): return False
urllib.request.urlopen = lambda req, timeout=0: Resp(b"not the file")
must_raise(pdc.PDCError, pdc.download, dict(good, md5sum=hashlib.md5(b"the real one").hexdigest()), why="md5 mismatch")
urllib.request.urlopen = real_open
if os.path.exists("stub.txt") or any(n.startswith(".pdc-") for n in os.listdir(".")):
    raise SystemExit("FAIL a rejected download left a file behind")
ok("stubbed replies: errors, partial data, HTTP 5xx, foreign or extra records, bad GDC links, "
   "bad matrices, non-finite cells, unmapped columns, conflicting pages, bad file records and "
   "an md5 mismatch all raise; values summarise one per case")
print("all checks passed")
PYEOF
python3 checks.py
```

**Expect:**

```text
ok   no data query is sent before the DUA is accepted
ok   study PDC000127 = CPTAC CCRCC Discovery Study - Proteome (124 cases, 208 aliquots)
ok   case C3L-00004 -> GDC case 52153098-f1b2-47fe-ba4e-88ce6d51a6ca
ok   unknown case and study are NotFound; an unknown data type is a failure, not 'none'
ok   207 columns = every aliquot but the pooled reference; VIM median of case medians tumor 0.424 (110 cases) > normal -0.708 (84 cases)
ok   downloaded CPTAC3_Clear_Cell_Renal_Cell_Carcinoma_Proteome.sample.txt, md5 cb8c1a936881b2bc78484045a19d7228 verified
ok   stubbed replies: errors, partial data, HTTP 5xx, foreign or extra records, bad GDC links, bad matrices, non-finite cells, unmapped columns, conflicting pages, bad file records and an md5 mismatch all raise; values summarise one per case
all checks passed
```

Breaking the helper makes this fail: on 2026-12-13 each of 24 single faults failed it, among them
dropping the DUA gate, ignoring the HTTP status, matching a not-found message by prefix or alongside
partial data or naming another id or code, accepting an extra study or two GDC ids, accepting a
sample under two cases or contradictory pages, skipping the column check, reading `inf` as a
value, dropping unmapped columns, summarising per aliquot instead of per case, joining on the header
UUID, and skipping the md5 or category checks.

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
