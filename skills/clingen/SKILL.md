---
name: clingen
description: Look up ClinGen expert curations (CC0) — gene–disease validity classifications with MONDO id, inheritance and date, dosage sensitivity per gene, and Allele Registry canonical allele (CA) ids with HGVS on GRCh38/37 — from the daily downloads and the registry API. Not clinical advice.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, human-genetics, rare-disease, variant-effect]
covers: [clingen, clinical genome resource, gene-disease validity, gene curation, gcep, expert panel, definitive, strong, moderate, limited, disputed, refuted, mondo, mode of inheritance, dosage sensitivity, haploinsufficiency, triplosensitivity, allele registry, canonical allele id, ca id, hgvs, grch38, grch37, clinvar, dbsnp, cftr, brca1, scn1a, rare disease]
papers: [PMID:26014595, PMID:28552198, PMID:31690835, PMID:30311374]
access: [open]
datasets: [https://search.clinicalgenome.org/kb/gene-validity/download, https://search.clinicalgenome.org/kb/gene-dosage/download, https://reg.clinicalgenome.org/allele/CA000713, "https://reg.clinicalgenome.org/allele?hgvs=NC_000017.11:g.43094464del"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: ClinGen gene-validity and dosage downloads with FILE CREATED 2026-12-15 (3,749 validity curations, 1,720 dosage curations) / ClinGen Allele Registry API (x-car-version 5.1.0) / Python 3.14.6 standard library / macOS arm64, no key
  executed: 4
  unverified: 0
---

# ClinGen — expert gene–disease validity, dosage sensitivity and canonical allele ids

The Clinical Genome Resource (ClinGen) is an NIH-funded programme whose expert panels
publish structured judgements about genes and variants. This skill covers three of its
public resources:

- **Gene–disease validity:** how strong the evidence is that variation in a gene causes a
  disease, classified by a Gene Curation Expert Panel (GCEP) against a written standard
  operating procedure (SOP).
- **Dosage sensitivity:** whether losing one copy (haploinsufficiency) or gaining one
  (triplosensitivity) of a gene is an established disease mechanism.
- **The Allele Registry:** a canonical allele id (`CA…` for nucleotide, `PA…` for protein)
  for a variant, with its HGVS on each reference sequence and links to ClinVar and dbSNP.
  It is the join key across variant resources.

**This skill retrieves published curations. It gives no clinical advice**, and a
classification here is not a diagnosis or a recommendation about a patient. Curations change
as evidence accumulates: always report the classification with its date and the file's
`FILE CREATED` date.

## Terms of use

ClinGen's [terms of use](https://clinicalgenome.org/docs/terms-of-use/) put all curated
content under the **CC0 1.0 Universal Public Domain Dedication**, which allows any use,
including commercial use. ClinGen asks for attribution and the date accessed, for example:
"The following curated content was obtained from the Clinical Genome Resource
(www.clinicalgenome.org): Gene-Disease Validity classifications, accessed 2026-12-15."
Cite the programme paper (Rehm et al. 2015, PMID:26014595) and, for each curation, its
expert panel.

The Allele Registry has no separate terms page. Its records are identifiers, coordinates and
links to other databases. This skill treats them as ClinGen-published content under the same
terms, and every result here carries the CA id, so the source stays traceable.

## The data model

**Gene–disease validity** (one row per gene, disease, inheritance and expert panel):

| Field | Meaning |
|---|---|
| `hgnc_id` | The gene, as an HGNC id. **Join on this, never on the symbol**, since symbols change. |
| `mondo_id` | The disease as a MONDO id, with ClinGen's label for it. |
| `moi` | Mode of inheritance: `AD`, `AR`, `XL`, `SD` (semidominant), `MT` (mitochondrial), `UD` (undetermined). |
| `classification` | Exactly as published: `Definitive`, `Strong`, `Moderate`, `Limited`, `Disputed`, `Refuted`, or `No Known Disease Relationship`. |
| `sop` | The SOP version the curation followed (`SOP4` … `SOP12`). Classifications under different SOPs used different evidence rules. |
| `classification_date`, `gcep`, `report` | When it was classified, by which panel, and the public report. |

A gene can have several curations: different diseases, different inheritance modes, or the
same disease curated by two panels. `validity()` returns them all; never collapse them to one
"verdict" per gene.

**Dosage sensitivity** (one row per gene in the gene file). The two columns are ClinGen's
evidence statements, verbatim: `Sufficient Evidence for Haploinsufficiency`, `Emerging …`,
`Little …`, `No Evidence …`, `Dosage Sensitivity Unlikely …`,
`Gene Associated with Autosomal Recessive Phenotype`, and `Not yet evaluated`. These
correspond to ClinGen's numeric scores 3, 2, 1, 0, 40 and 30. Region-level (multi-gene)
dosage curations aren't in this file, and this skill doesn't cover them.

**Allele Registry records.** These carry a CA (or PA) id and, per reference genome, HGVS
expressions plus coordinates. **Coordinates are interbase, 0-based half-open**: BRCA1
`c.1067del` is `start0=43094463, end0=43094464` on GRCh38 chr17, so its 1-based VCF position is
`start0 + 1`. Three behaviours are traps:

- **The registry normalises.** `g.43094464delT` and `g.43094464delinsA` are rewritten to their
  canonical forms (`del`, and the SNV `T>A`). `allele()` checks that the returned allele is on
  the same reference sequence and starts at the same position, and sets `normalised=True`
  when the string changed.
- **An unregistered allele still answers 200.** A valid HGVS that nobody has registered comes back
  with `"@id": "_:CA"`, a blank node rather than a CA id. `allele()` raises `NotRegistered`
  instead of handing back a fake id.
- **Bad input answers 400** with an `errorType` (`HgvsParsingError`, `IncorrectReferenceAllele`,
  `IncorrectHgvsPosition`, …). The registry checks the reference base for you, so a
  `NC_000001.11:g.123456789A>C` where the genome has a T is refused. `allele()` raises
  `InvalidInput` carrying that errorType.

## Setup

The helper is standard-library Python. Every download is parsed and checked before it's
cached:

- exact title block and header;
- every row the same width;
- known vocabulary only, with an unknown classification raising `LayoutChanged`;
- HGNC, MONDO and date formats;
- no duplicate records;
- a row-count floor.

Files are written to a temporary name and moved into place, with a sidecar recording size,
sha256 and source URL. A cached copy that fails any check is downloaded again.

```bash
(set -o noclobber; cat > clingen.py <<'PYHELPER_EOF'
"""ClinGen gene-disease validity, dosage sensitivity and Allele Registry lookups.

Standard library only. Curated content is CC0 1.0 (clinicalgenome.org/docs/terms-of-use).
"""
import csv, datetime, hashlib, http.client, io, json, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

UA = "heurekaskills-clingen/1.0 (+https://heurekaskills.com/clingen/)"
FILES = {
    "validity": "https://search.clinicalgenome.org/kb/gene-validity/download",
    "dosage": "https://search.clinicalgenome.org/kb/gene-dosage/download",
}
REGISTRY = "https://reg.clinicalgenome.org"

VALIDITY_HEADER = ["GENE SYMBOL", "GENE ID (HGNC)", "DISEASE LABEL", "DISEASE ID (MONDO)",
                   "MOI", "SOP", "CLASSIFICATION", "ONLINE REPORT", "CLASSIFICATION DATE", "GCEP"]
DOSAGE_HEADER = ["GENE SYMBOL", "HGNC ID", "HAPLOINSUFFICIENCY", "TRIPLOSENSITIVITY",
                 "ONLINE REPORT", "DATE"]
TITLES = {"validity": "CLINGEN GENE DISEASE VALIDITY CURATIONS",
          "dosage": "CLINGEN DOSAGE SENSITIVITY CURATIONS"}
MIN_ROWS = {"validity": 3000, "dosage": 1500}

CLASSIFICATIONS = {"Definitive", "Strong", "Moderate", "Limited", "Disputed", "Refuted",
                   "No Known Disease Relationship"}
MOI = {"AD": "autosomal dominant", "AR": "autosomal recessive", "XL": "X-linked",
       "SD": "semidominant", "MT": "mitochondrial", "UD": "undetermined"}
HAPLO = {"Sufficient Evidence for Haploinsufficiency", "Emerging Evidence for Haploinsufficiency",
         "Little Evidence for Haploinsufficiency", "No Evidence for Haploinsufficiency",
         "Gene Associated with Autosomal Recessive Phenotype",
         "Dosage Sensitivity Unlikely for Haploinsufficiency", "Not yet evaluated"}
TRIPLO = {"Sufficient Evidence for Triplosensitivity", "Emerging Evidence for Triplosensitivity",
          "Little Evidence for Triplosensitivity", "No Evidence for Triplosensitivity",
          "Dosage Sensitivity Unlikely for Triplosensitivity", "Not yet evaluated"}

HGNC_RE = re.compile(r"HGNC:[1-9]\d*")
MONDO_RE = re.compile(r"MONDO:\d{7}")
CA_RE = re.compile(r"(CA|PA)\d+")
DATE_RE = re.compile(r"\d{4}-\d{2}-\d{2}")


class ClinGenError(Exception):
    """A request failed, or a reply or file was not what ClinGen documents."""

class LayoutChanged(ClinGenError):
    """A download no longer has the documented layout or vocabulary."""

class NotFound(ClinGenError):
    """The Allele Registry's documented NotFound reply for the requested id."""

class NotRegistered(ClinGenError):
    """A valid HGVS expression that has no canonical allele (CA) id yet."""

class InvalidInput(ClinGenError):
    """The Allele Registry rejected the HGVS or id; .error_type is its errorType."""
    def __init__(self, error_type, message):
        super().__init__(f"{error_type}: {message}")
        self.error_type = error_type


def _open(url, accept):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
    last = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                status, headers, body = r.status, r.headers, r.read()
            if status != 200:
                raise ClinGenError(f"{url}: HTTP {status}")
            expect = headers.get("Content-Length")
            if expect is not None and int(expect) != len(body):
                raise ClinGenError(f"{url}: got {len(body)} bytes, Content-Length {expect}")
            return headers, body
        except urllib.error.HTTPError as e:
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
            if e.code in (429, 500, 502, 503, 504):
                last = ClinGenError(f"{url}: HTTP {e.code}")
            else:
                return e, body          # 4xx: the caller decides what it means
        except (OSError, http.client.HTTPException) as e:
            last = ClinGenError(f"{url}: {type(e).__name__}: {e}")
        time.sleep(2 * (attempt + 1))
    raise last


# ---------- curation files ----------

def _rows(raw, kind):
    if raw[:3] == b"\xef\xbb\xbf":
        raw = raw[3:]
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise LayoutChanged(f"{kind}: not UTF-8 ({e})")
    if text.lstrip().startswith("<"):
        raise ClinGenError(f"{kind}: got HTML, not the CSV download")
    try:
        rows = list(csv.reader(io.StringIO(text, newline=""), strict=True))
    except csv.Error as e:
        raise LayoutChanged(f"{kind}: CSV error {e}")
    return rows


def parse(raw, kind):
    """Parse a downloaded curation file. Returns (file_created, rows as dicts)."""
    header = {"validity": VALIDITY_HEADER, "dosage": DOSAGE_HEADER}[kind]
    rows = _rows(raw, kind)
    width = len(header)
    if len(rows) < 7 or any(len(r) != width for r in rows):
        raise LayoutChanged(f"{kind}: expected {width} fields on every line")
    if rows[0][0] != TITLES[kind] or not rows[1][0].startswith("FILE CREATED: "):
        raise LayoutChanged(f"{kind}: title block changed")
    created = rows[1][0][len("FILE CREATED: "):]
    try:
        datetime.date.fromisoformat(created)
    except ValueError:
        raise LayoutChanged(f"{kind}: bad FILE CREATED {created!r}")
    if rows[4] != header or not all(set(c) <= {"+"} and c for c in rows[3] + rows[5]):
        raise LayoutChanged(f"{kind}: header changed: {rows[4]}")
    out, seen = [], set()
    for r in rows[6:]:
        if any(c != c.strip() or c == "" for c in r):
            raise LayoutChanged(f"{kind}: blank or padded field in {r[:2]}")
        if kind == "validity":
            rec = {"gene_symbol": r[0], "hgnc_id": r[1], "disease_label": r[2], "mondo_id": r[3],
                   "moi": r[4], "sop": r[5], "classification": r[6], "report": r[7],
                   "classification_date": r[8], "gcep": r[9]}
            if not MONDO_RE.fullmatch(rec["mondo_id"]):
                raise LayoutChanged(f"validity: bad MONDO id {rec['mondo_id']!r}")
            if rec["classification"] not in CLASSIFICATIONS:
                raise LayoutChanged(f"validity: unknown classification {rec['classification']!r}")
            if rec["moi"] not in MOI:
                raise LayoutChanged(f"validity: unknown MOI {rec['moi']!r}")
            if not re.fullmatch(r"SOP\d+", rec["sop"]):
                raise LayoutChanged(f"validity: bad SOP {rec['sop']!r}")
            key = (rec["hgnc_id"], rec["mondo_id"], rec["moi"], rec["gcep"])
            date = rec["classification_date"]
        else:
            rec = {"gene_symbol": r[0], "hgnc_id": r[1], "haploinsufficiency": r[2],
                   "triplosensitivity": r[3], "report": r[4], "date": r[5]}
            if rec["haploinsufficiency"] not in HAPLO or rec["triplosensitivity"] not in TRIPLO:
                raise LayoutChanged(f"dosage: unknown score text for {rec['hgnc_id']}")
            key = rec["hgnc_id"]
            date = rec["date"]
        if not HGNC_RE.fullmatch(rec["hgnc_id"]):
            raise LayoutChanged(f"{kind}: bad HGNC id {rec['hgnc_id']!r}")
        if not rec["report"].startswith("https://search.clinicalgenome.org/kb/"):
            raise LayoutChanged(f"{kind}: unexpected report URL {rec['report']!r}")
        if not DATE_RE.match(date):
            raise LayoutChanged(f"{kind}: bad date {date!r}")
        if key in seen:
            raise LayoutChanged(f"{kind}: duplicate record {key}")
        seen.add(key)
        out.append(rec)
    if len(out) < MIN_ROWS[kind]:
        raise LayoutChanged(f"{kind}: only {len(out)} records; expected at least {MIN_ROWS[kind]}")
    return created, out


def _sidecar(path):
    return path + ".sha256.json"


def _cached(path, url, kind):
    try:
        with open(_sidecar(path)) as f:
            meta = json.load(f)
        with open(path, "rb") as f:
            raw = f.read()
    except (OSError, ValueError):
        return None
    if not (isinstance(meta, dict) and meta.get("url") == url and meta.get("size") == len(raw)
            and meta.get("sha256") == hashlib.sha256(raw).hexdigest()):
        return None
    try:
        return parse(raw, kind)
    except ClinGenError:
        return None


def curations(kind, cache_dir=".clingen"):
    """Return (file_created, records) for kind 'validity' or 'dosage', from a verified cache."""
    if kind not in FILES:
        raise ValueError("kind must be 'validity' or 'dosage'")
    url = FILES[kind]
    os.makedirs(cache_dir, exist_ok=True)
    path = os.path.join(cache_dir, f"clingen_{kind}.csv")
    hit = _cached(path, url, kind)
    if hit is not None:
        return hit
    headers, raw = _open(url, "text/csv, text/plain")
    if isinstance(headers, urllib.error.HTTPError):
        raise ClinGenError(f"{url}: HTTP {headers.code}")
    result = parse(raw, kind)                       # verify before anything is written
    meta = {"url": url, "size": len(raw), "sha256": hashlib.sha256(raw).hexdigest(),
            "file_created": result[0]}
    for target, data in ((path, raw), (_sidecar(path), json.dumps(meta).encode())):
        fd, tmp = tempfile.mkstemp(dir=cache_dir, prefix=".part-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return result


def _hgnc(hgnc_id):
    if not isinstance(hgnc_id, str) or not HGNC_RE.fullmatch(hgnc_id):
        raise ValueError(f"expected an HGNC id like 'HGNC:1100', got {hgnc_id!r}")
    return hgnc_id


def validity(hgnc_id, cache_dir=".clingen"):
    """Every gene-disease validity curation for one HGNC id; [] means ClinGen has none."""
    hgnc_id = _hgnc(hgnc_id)
    created, recs = curations("validity", cache_dir)
    return created, [r for r in recs if r["hgnc_id"] == hgnc_id]


def dosage(hgnc_id, cache_dir=".clingen"):
    """The dosage-sensitivity curation for one HGNC id, or None if the gene has none."""
    hgnc_id = _hgnc(hgnc_id)
    created, recs = curations("dosage", cache_dir)
    hits = [r for r in recs if r["hgnc_id"] == hgnc_id]
    return created, (hits[0] if hits else None)


# ---------- Allele Registry ----------

def _allele_reply(url, requested_ca=None, requested_hgvs=None):
    resp, raw = _open(url, "application/json")
    status = resp.code if isinstance(resp, urllib.error.HTTPError) else 200
    try:
        doc = json.loads(raw.decode("utf-8-sig"))
    except (UnicodeDecodeError, ValueError):
        raise ClinGenError(f"{url}: HTTP {status}, body is not JSON")
    if not isinstance(doc, dict):
        raise ClinGenError(f"{url}: reply is not a JSON object")
    if status != 200:
        etype, msg = doc.get("errorType"), doc.get("message") or doc.get("description")
        if not isinstance(etype, str):
            raise ClinGenError(f"{url}: HTTP {status} without an errorType")
        if status == 404 and etype == "NotFound" and requested_ca:
            raise NotFound(f"{requested_ca}: not in the Allele Registry")
        if status == 400:
            raise InvalidInput(etype, str(msg))
        raise ClinGenError(f"{url}: HTTP {status} {etype}: {msg}")
    ident = doc.get("@id")
    if not isinstance(ident, str):
        raise ClinGenError(f"{url}: reply has no @id")
    if ident == "_:CA":
        raise NotRegistered(f"{requested_hgvs or requested_ca}: valid, but no CA id is registered")
    m = re.fullmatch(r"https?://reg\.genome\.network/allele/((?:CA|PA)\d+)", ident)
    if not m:
        raise ClinGenError(f"{url}: unexpected @id {ident!r}")
    ca = m.group(1)
    if requested_ca and ca != requested_ca:
        raise ClinGenError(f"asked for {requested_ca}, got {ca}")
    genomic, all_hgvs = [], set()
    for kind in ("genomicAlleles", "transcriptAlleles"):
        for g in doc.get(kind, []) if isinstance(doc.get(kind, []), list) else [None]:
            hg = g.get("hgvs") if isinstance(g, dict) else None
            if not isinstance(hg, list) or not all(isinstance(h, str) for h in hg):
                raise ClinGenError(f"{ca}: {kind} entry without an hgvs list")
            all_hgvs.update(hg)
            if kind == "genomicAlleles" and g.get("referenceGenome") in ("GRCh38", "GRCh37"):
                coords = g.get("coordinates")
                if not (isinstance(coords, list) and len(coords) == 1 and isinstance(coords[0], dict)):
                    raise ClinGenError(f"{ca}: expected one coordinate block")
                c = coords[0]
                if not (isinstance(c.get("start"), int) and isinstance(c.get("end"), int)
                        and isinstance(c.get("referenceAllele"), str) and isinstance(c.get("allele"), str)):
                    raise ClinGenError(f"{ca}: malformed coordinates")
                genomic.append({"build": g["referenceGenome"], "chromosome": str(g.get("chromosome")),
                                "start0": c["start"], "end0": c["end"],
                                "ref": c["referenceAllele"], "alt": c["allele"], "hgvs": hg})
    same_ref = []
    if requested_hgvs:
        # The registry normalises (delT -> del, delinsA -> T>A), so an exact string match is too
        # strict. Require an allele on the same reference sequence, and for g. expressions one
        # whose HGVS carries the same first position.
        acc, _, rest = requested_hgvs.partition(":")
        same_ref = [h for h in all_hgvs if h.startswith(acc + ":")]
        if not same_ref:
            raise ClinGenError(f"{ca}: reply has no allele on {acc} (asked {requested_hgvs})")
        pos = re.match(r"g\.(\d+)", rest)
        if pos and not any(re.match(rf"{re.escape(acc)}:g\.{pos.group(1)}(?!\d)", h) for h in same_ref):
            raise ClinGenError(f"{ca}: reply on {acc} does not start at position {pos.group(1)}")
    ext = doc.get("externalRecords", {})
    if not isinstance(ext, dict):
        raise ClinGenError(f"{ca}: externalRecords is not an object")
    rs = [x.get("rs") for x in ext.get("dbSNP", []) if isinstance(x, dict)]
    vcv = [x.get("variationId") for x in ext.get("ClinVarVariations", []) if isinstance(x, dict)]
    if any(not isinstance(v, int) for v in rs + vcv):
        raise ClinGenError(f"{ca}: malformed dbSNP or ClinVar links")
    return {"ca_id": ca, "type": doc.get("type"), "genomic": genomic,
            "requested_hgvs": requested_hgvs, "normalised": bool(requested_hgvs) and requested_hgvs not in all_hgvs,
            "rsids": [f"rs{v}" for v in rs], "clinvar_variation_ids": vcv,
            "titles": doc.get("communityStandardTitle", [])}


def allele(ca_id=None, hgvs=None):
    """Look up one canonical allele by CA/PA id or by HGVS (exactly one of the two)."""
    if (ca_id is None) == (hgvs is None):
        raise ValueError("give exactly one of ca_id or hgvs")
    if ca_id is not None:
        if not isinstance(ca_id, str) or not CA_RE.fullmatch(ca_id):
            raise ValueError(f"expected an id like 'CA000713', got {ca_id!r}")
        return _allele_reply(f"{REGISTRY}/allele/{ca_id}", requested_ca=ca_id)
    if not isinstance(hgvs, str) or hgvs != hgvs.strip() or not hgvs:
        raise ValueError(f"bad HGVS {hgvs!r}")
    q = urllib.parse.urlencode({"hgvs": hgvs})
    return _allele_reply(f"{REGISTRY}/allele?{q}", requested_hgvs=hgvs)
PYHELPER_EOF
) && python3 -c "import clingen; print('clingen.py ready')"
```

Running it twice refuses to overwrite an existing `clingen.py`.

## Look up a gene

```python
import collections
import clingen as cg

created, recs = cg.validity("HGNC:10585")          # SCN1A
for r in sorted(recs, key=lambda r: r["classification_date"]):
    print(f'{r["classification"]:<10} {r["moi"]}  {r["mondo_id"]}  {r["disease_label"]}  ({r["classification_date"][:10]})')
_, d = cg.dosage("HGNC:10585")
print("dosage:", d["haploinsufficiency"], "|", d["triplosensitivity"], "|", d["date"][:10])
_, allv = cg.curations("validity")
print("file created", created, "|", len(allv), "curations |",
      dict(collections.Counter(r["classification"] for r in allv).most_common()))
```

Output on 2026-12-15:

```text
Definitive AD  MONDO:0100135  Dravet syndrome  (2019-08-20)
Definitive AD  MONDO:0018214  generalized epilepsy with febrile seizures plus  (2019-09-06)
Moderate   AD  MONDO:0000700  familial hemiplegic migraine  (2021-09-14)
Definitive AD  MONDO:0100062  genetic developmental and epileptic encephalopathy  (2025-12-16)
dosage: Sufficient Evidence for Haploinsufficiency | No Evidence for Triplosensitivity | 2012-07-06
file created 2026-12-15 | 3749 curations | {'Definitive': 2345, 'Limited': 558, 'Moderate': 462, 'Disputed': 202, 'Strong': 83, 'No Known Disease Relationship': 50, 'Refuted': 49}
```

`validity()` returns `[]`, and `dosage()` returns `None`, when ClinGen has no curation for that
gene in the file of that date. That is a documented empty result, not a failure. Any failure
to download or parse raises `ClinGenError` instead. A symbol such as `"SCN1A"` is refused:
pass the HGNC id, which `ncbi-gene` or HGNC itself resolves.

## Look up a variant's canonical allele

```python
import clingen as cg

a = cg.allele(ca_id="CA000713")
print(a["ca_id"], a["titles"][0], a["rsids"], "ClinVar", a["clinvar_variation_ids"])
for g in a["genomic"]:
    print(f'  {g["build"]} chr{g["chromosome"]} [{g["start0"]},{g["end0"]}) {g["ref"] or "-"}>{g["alt"] or "-"}  {g["hgvs"][0]}')
for h in ["NM_007294.4:c.1067del", "NC_000017.11:g.43094464delT"]:
    b = cg.allele(hgvs=h)
    print(h, "->", b["ca_id"], *(["(normalised)"] if b["normalised"] else []))
try:
    cg.allele(hgvs="NC_000001.11:g.123456789T>C")
except cg.NotRegistered as e:
    print("not registered:", e)
```

Output on 2026-12-15:

```text
CA000713 NM_007294.4(BRCA1):c.1067del (p.Gln356ArgfsTer18) ['rs80357796'] ClinVar [54115]
  GRCh38 chr17 [43094463,43094464) T>-  NC_000017.11:g.43094464del
  GRCh37 chr17 [41246480,41246481) T>-  NC_000017.10:g.41246481del
NM_007294.4:c.1067del -> CA000713
NC_000017.11:g.43094464delT -> CA000713 (normalised)
not registered: NC_000001.11:g.123456789T>C: valid, but no CA id is registered
```

`NotFound` is raised only for the registry's documented `NotFound` reply to a CA id. A 404 on
an HGVS lookup, any 5xx, or a reply that isn't the documented JSON raises `ClinGenError`.

## Get the files

| File | URL | Size on 2026-12-15 |
|---|---|---|
| Gene–disease validity | `https://search.clinicalgenome.org/kb/gene-validity/download` | 1.1 MB, 3,749 curations |
| Dosage sensitivity (genes) | `https://search.clinicalgenome.org/kb/gene-dosage/download` | 0.3 MB, 1,720 genes |

Both files are **regenerated daily**. The second line reads `FILE CREATED: <date>`, and no
dated archive is offered at these URLs, so a pinned copy is the one you cache. `curations()`
returns that date with the records: record it alongside any result. The two files are CSV with
a 4-line title block, the header on line 5, and `+++` separator rows on lines 4 and 6.

## Joining to other skills

- **`clinvar`:** an allele's `clinvar_variation_ids` are ClinVar VCV ids. ClinGen expert-panel
  *variant* classifications appear in ClinVar as 3-star (expert panel) submissions.
- **`gnomad`:** use the GRCh38 coordinates (`start0 + 1` for the VCF position) and the
  `rsids`. For dosage, gnomAD's LOEUF is population evidence and ClinGen's haploinsufficiency
  call is an expert curation; keep the two apart.
- **`hpo-monarch` and `orphanet`:** join diseases on `mondo_id`. Orphanet maps ORPHAcodes to
  MONDO through its own cross-references.

## Try it

Builds the helper in a fresh directory, then checks live data and stubbed failures.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > clingen.py <<'PYHELPER_EOF'
"""ClinGen gene-disease validity, dosage sensitivity and Allele Registry lookups.

Standard library only. Curated content is CC0 1.0 (clinicalgenome.org/docs/terms-of-use).
"""
import csv, datetime, hashlib, http.client, io, json, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

UA = "heurekaskills-clingen/1.0 (+https://heurekaskills.com/clingen/)"
FILES = {
    "validity": "https://search.clinicalgenome.org/kb/gene-validity/download",
    "dosage": "https://search.clinicalgenome.org/kb/gene-dosage/download",
}
REGISTRY = "https://reg.clinicalgenome.org"

VALIDITY_HEADER = ["GENE SYMBOL", "GENE ID (HGNC)", "DISEASE LABEL", "DISEASE ID (MONDO)",
                   "MOI", "SOP", "CLASSIFICATION", "ONLINE REPORT", "CLASSIFICATION DATE", "GCEP"]
DOSAGE_HEADER = ["GENE SYMBOL", "HGNC ID", "HAPLOINSUFFICIENCY", "TRIPLOSENSITIVITY",
                 "ONLINE REPORT", "DATE"]
TITLES = {"validity": "CLINGEN GENE DISEASE VALIDITY CURATIONS",
          "dosage": "CLINGEN DOSAGE SENSITIVITY CURATIONS"}
MIN_ROWS = {"validity": 3000, "dosage": 1500}

CLASSIFICATIONS = {"Definitive", "Strong", "Moderate", "Limited", "Disputed", "Refuted",
                   "No Known Disease Relationship"}
MOI = {"AD": "autosomal dominant", "AR": "autosomal recessive", "XL": "X-linked",
       "SD": "semidominant", "MT": "mitochondrial", "UD": "undetermined"}
HAPLO = {"Sufficient Evidence for Haploinsufficiency", "Emerging Evidence for Haploinsufficiency",
         "Little Evidence for Haploinsufficiency", "No Evidence for Haploinsufficiency",
         "Gene Associated with Autosomal Recessive Phenotype",
         "Dosage Sensitivity Unlikely for Haploinsufficiency", "Not yet evaluated"}
TRIPLO = {"Sufficient Evidence for Triplosensitivity", "Emerging Evidence for Triplosensitivity",
          "Little Evidence for Triplosensitivity", "No Evidence for Triplosensitivity",
          "Dosage Sensitivity Unlikely for Triplosensitivity", "Not yet evaluated"}

HGNC_RE = re.compile(r"HGNC:[1-9]\d*")
MONDO_RE = re.compile(r"MONDO:\d{7}")
CA_RE = re.compile(r"(CA|PA)\d+")
DATE_RE = re.compile(r"\d{4}-\d{2}-\d{2}")


class ClinGenError(Exception):
    """A request failed, or a reply or file was not what ClinGen documents."""

class LayoutChanged(ClinGenError):
    """A download no longer has the documented layout or vocabulary."""

class NotFound(ClinGenError):
    """The Allele Registry's documented NotFound reply for the requested id."""

class NotRegistered(ClinGenError):
    """A valid HGVS expression that has no canonical allele (CA) id yet."""

class InvalidInput(ClinGenError):
    """The Allele Registry rejected the HGVS or id; .error_type is its errorType."""
    def __init__(self, error_type, message):
        super().__init__(f"{error_type}: {message}")
        self.error_type = error_type


def _open(url, accept):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
    last = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                status, headers, body = r.status, r.headers, r.read()
            if status != 200:
                raise ClinGenError(f"{url}: HTTP {status}")
            expect = headers.get("Content-Length")
            if expect is not None and int(expect) != len(body):
                raise ClinGenError(f"{url}: got {len(body)} bytes, Content-Length {expect}")
            return headers, body
        except urllib.error.HTTPError as e:
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
            if e.code in (429, 500, 502, 503, 504):
                last = ClinGenError(f"{url}: HTTP {e.code}")
            else:
                return e, body          # 4xx: the caller decides what it means
        except (OSError, http.client.HTTPException) as e:
            last = ClinGenError(f"{url}: {type(e).__name__}: {e}")
        time.sleep(2 * (attempt + 1))
    raise last


# ---------- curation files ----------

def _rows(raw, kind):
    if raw[:3] == b"\xef\xbb\xbf":
        raw = raw[3:]
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as e:
        raise LayoutChanged(f"{kind}: not UTF-8 ({e})")
    if text.lstrip().startswith("<"):
        raise ClinGenError(f"{kind}: got HTML, not the CSV download")
    try:
        rows = list(csv.reader(io.StringIO(text, newline=""), strict=True))
    except csv.Error as e:
        raise LayoutChanged(f"{kind}: CSV error {e}")
    return rows


def parse(raw, kind):
    """Parse a downloaded curation file. Returns (file_created, rows as dicts)."""
    header = {"validity": VALIDITY_HEADER, "dosage": DOSAGE_HEADER}[kind]
    rows = _rows(raw, kind)
    width = len(header)
    if len(rows) < 7 or any(len(r) != width for r in rows):
        raise LayoutChanged(f"{kind}: expected {width} fields on every line")
    if rows[0][0] != TITLES[kind] or not rows[1][0].startswith("FILE CREATED: "):
        raise LayoutChanged(f"{kind}: title block changed")
    created = rows[1][0][len("FILE CREATED: "):]
    try:
        datetime.date.fromisoformat(created)
    except ValueError:
        raise LayoutChanged(f"{kind}: bad FILE CREATED {created!r}")
    if rows[4] != header or not all(set(c) <= {"+"} and c for c in rows[3] + rows[5]):
        raise LayoutChanged(f"{kind}: header changed: {rows[4]}")
    out, seen = [], set()
    for r in rows[6:]:
        if any(c != c.strip() or c == "" for c in r):
            raise LayoutChanged(f"{kind}: blank or padded field in {r[:2]}")
        if kind == "validity":
            rec = {"gene_symbol": r[0], "hgnc_id": r[1], "disease_label": r[2], "mondo_id": r[3],
                   "moi": r[4], "sop": r[5], "classification": r[6], "report": r[7],
                   "classification_date": r[8], "gcep": r[9]}
            if not MONDO_RE.fullmatch(rec["mondo_id"]):
                raise LayoutChanged(f"validity: bad MONDO id {rec['mondo_id']!r}")
            if rec["classification"] not in CLASSIFICATIONS:
                raise LayoutChanged(f"validity: unknown classification {rec['classification']!r}")
            if rec["moi"] not in MOI:
                raise LayoutChanged(f"validity: unknown MOI {rec['moi']!r}")
            if not re.fullmatch(r"SOP\d+", rec["sop"]):
                raise LayoutChanged(f"validity: bad SOP {rec['sop']!r}")
            key = (rec["hgnc_id"], rec["mondo_id"], rec["moi"], rec["gcep"])
            date = rec["classification_date"]
        else:
            rec = {"gene_symbol": r[0], "hgnc_id": r[1], "haploinsufficiency": r[2],
                   "triplosensitivity": r[3], "report": r[4], "date": r[5]}
            if rec["haploinsufficiency"] not in HAPLO or rec["triplosensitivity"] not in TRIPLO:
                raise LayoutChanged(f"dosage: unknown score text for {rec['hgnc_id']}")
            key = rec["hgnc_id"]
            date = rec["date"]
        if not HGNC_RE.fullmatch(rec["hgnc_id"]):
            raise LayoutChanged(f"{kind}: bad HGNC id {rec['hgnc_id']!r}")
        if not rec["report"].startswith("https://search.clinicalgenome.org/kb/"):
            raise LayoutChanged(f"{kind}: unexpected report URL {rec['report']!r}")
        if not DATE_RE.match(date):
            raise LayoutChanged(f"{kind}: bad date {date!r}")
        if key in seen:
            raise LayoutChanged(f"{kind}: duplicate record {key}")
        seen.add(key)
        out.append(rec)
    if len(out) < MIN_ROWS[kind]:
        raise LayoutChanged(f"{kind}: only {len(out)} records; expected at least {MIN_ROWS[kind]}")
    return created, out


def _sidecar(path):
    return path + ".sha256.json"


def _cached(path, url, kind):
    try:
        with open(_sidecar(path)) as f:
            meta = json.load(f)
        with open(path, "rb") as f:
            raw = f.read()
    except (OSError, ValueError):
        return None
    if not (isinstance(meta, dict) and meta.get("url") == url and meta.get("size") == len(raw)
            and meta.get("sha256") == hashlib.sha256(raw).hexdigest()):
        return None
    try:
        return parse(raw, kind)
    except ClinGenError:
        return None


def curations(kind, cache_dir=".clingen"):
    """Return (file_created, records) for kind 'validity' or 'dosage', from a verified cache."""
    if kind not in FILES:
        raise ValueError("kind must be 'validity' or 'dosage'")
    url = FILES[kind]
    os.makedirs(cache_dir, exist_ok=True)
    path = os.path.join(cache_dir, f"clingen_{kind}.csv")
    hit = _cached(path, url, kind)
    if hit is not None:
        return hit
    headers, raw = _open(url, "text/csv, text/plain")
    if isinstance(headers, urllib.error.HTTPError):
        raise ClinGenError(f"{url}: HTTP {headers.code}")
    result = parse(raw, kind)                       # verify before anything is written
    meta = {"url": url, "size": len(raw), "sha256": hashlib.sha256(raw).hexdigest(),
            "file_created": result[0]}
    for target, data in ((path, raw), (_sidecar(path), json.dumps(meta).encode())):
        fd, tmp = tempfile.mkstemp(dir=cache_dir, prefix=".part-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    return result


def _hgnc(hgnc_id):
    if not isinstance(hgnc_id, str) or not HGNC_RE.fullmatch(hgnc_id):
        raise ValueError(f"expected an HGNC id like 'HGNC:1100', got {hgnc_id!r}")
    return hgnc_id


def validity(hgnc_id, cache_dir=".clingen"):
    """Every gene-disease validity curation for one HGNC id; [] means ClinGen has none."""
    hgnc_id = _hgnc(hgnc_id)
    created, recs = curations("validity", cache_dir)
    return created, [r for r in recs if r["hgnc_id"] == hgnc_id]


def dosage(hgnc_id, cache_dir=".clingen"):
    """The dosage-sensitivity curation for one HGNC id, or None if the gene has none."""
    hgnc_id = _hgnc(hgnc_id)
    created, recs = curations("dosage", cache_dir)
    hits = [r for r in recs if r["hgnc_id"] == hgnc_id]
    return created, (hits[0] if hits else None)


# ---------- Allele Registry ----------

def _allele_reply(url, requested_ca=None, requested_hgvs=None):
    resp, raw = _open(url, "application/json")
    status = resp.code if isinstance(resp, urllib.error.HTTPError) else 200
    try:
        doc = json.loads(raw.decode("utf-8-sig"))
    except (UnicodeDecodeError, ValueError):
        raise ClinGenError(f"{url}: HTTP {status}, body is not JSON")
    if not isinstance(doc, dict):
        raise ClinGenError(f"{url}: reply is not a JSON object")
    if status != 200:
        etype, msg = doc.get("errorType"), doc.get("message") or doc.get("description")
        if not isinstance(etype, str):
            raise ClinGenError(f"{url}: HTTP {status} without an errorType")
        if status == 404 and etype == "NotFound" and requested_ca:
            raise NotFound(f"{requested_ca}: not in the Allele Registry")
        if status == 400:
            raise InvalidInput(etype, str(msg))
        raise ClinGenError(f"{url}: HTTP {status} {etype}: {msg}")
    ident = doc.get("@id")
    if not isinstance(ident, str):
        raise ClinGenError(f"{url}: reply has no @id")
    if ident == "_:CA":
        raise NotRegistered(f"{requested_hgvs or requested_ca}: valid, but no CA id is registered")
    m = re.fullmatch(r"https?://reg\.genome\.network/allele/((?:CA|PA)\d+)", ident)
    if not m:
        raise ClinGenError(f"{url}: unexpected @id {ident!r}")
    ca = m.group(1)
    if requested_ca and ca != requested_ca:
        raise ClinGenError(f"asked for {requested_ca}, got {ca}")
    genomic, all_hgvs = [], set()
    for kind in ("genomicAlleles", "transcriptAlleles"):
        for g in doc.get(kind, []) if isinstance(doc.get(kind, []), list) else [None]:
            hg = g.get("hgvs") if isinstance(g, dict) else None
            if not isinstance(hg, list) or not all(isinstance(h, str) for h in hg):
                raise ClinGenError(f"{ca}: {kind} entry without an hgvs list")
            all_hgvs.update(hg)
            if kind == "genomicAlleles" and g.get("referenceGenome") in ("GRCh38", "GRCh37"):
                coords = g.get("coordinates")
                if not (isinstance(coords, list) and len(coords) == 1 and isinstance(coords[0], dict)):
                    raise ClinGenError(f"{ca}: expected one coordinate block")
                c = coords[0]
                if not (isinstance(c.get("start"), int) and isinstance(c.get("end"), int)
                        and isinstance(c.get("referenceAllele"), str) and isinstance(c.get("allele"), str)):
                    raise ClinGenError(f"{ca}: malformed coordinates")
                genomic.append({"build": g["referenceGenome"], "chromosome": str(g.get("chromosome")),
                                "start0": c["start"], "end0": c["end"],
                                "ref": c["referenceAllele"], "alt": c["allele"], "hgvs": hg})
    same_ref = []
    if requested_hgvs:
        # The registry normalises (delT -> del, delinsA -> T>A), so an exact string match is too
        # strict. Require an allele on the same reference sequence, and for g. expressions one
        # whose HGVS carries the same first position.
        acc, _, rest = requested_hgvs.partition(":")
        same_ref = [h for h in all_hgvs if h.startswith(acc + ":")]
        if not same_ref:
            raise ClinGenError(f"{ca}: reply has no allele on {acc} (asked {requested_hgvs})")
        pos = re.match(r"g\.(\d+)", rest)
        if pos and not any(re.match(rf"{re.escape(acc)}:g\.{pos.group(1)}(?!\d)", h) for h in same_ref):
            raise ClinGenError(f"{ca}: reply on {acc} does not start at position {pos.group(1)}")
    ext = doc.get("externalRecords", {})
    if not isinstance(ext, dict):
        raise ClinGenError(f"{ca}: externalRecords is not an object")
    rs = [x.get("rs") for x in ext.get("dbSNP", []) if isinstance(x, dict)]
    vcv = [x.get("variationId") for x in ext.get("ClinVarVariations", []) if isinstance(x, dict)]
    if any(not isinstance(v, int) for v in rs + vcv):
        raise ClinGenError(f"{ca}: malformed dbSNP or ClinVar links")
    return {"ca_id": ca, "type": doc.get("type"), "genomic": genomic,
            "requested_hgvs": requested_hgvs, "normalised": bool(requested_hgvs) and requested_hgvs not in all_hgvs,
            "rsids": [f"rs{v}" for v in rs], "clinvar_variation_ids": vcv,
            "titles": doc.get("communityStandardTitle", [])}


def allele(ca_id=None, hgvs=None):
    """Look up one canonical allele by CA/PA id or by HGVS (exactly one of the two)."""
    if (ca_id is None) == (hgvs is None):
        raise ValueError("give exactly one of ca_id or hgvs")
    if ca_id is not None:
        if not isinstance(ca_id, str) or not CA_RE.fullmatch(ca_id):
            raise ValueError(f"expected an id like 'CA000713', got {ca_id!r}")
        return _allele_reply(f"{REGISTRY}/allele/{ca_id}", requested_ca=ca_id)
    if not isinstance(hgvs, str) or hgvs != hgvs.strip() or not hgvs:
        raise ValueError(f"bad HGVS {hgvs!r}")
    q = urllib.parse.urlencode({"hgvs": hgvs})
    return _allele_reply(f"{REGISTRY}/allele?{q}", requested_hgvs=hgvs)
PYHELPER_EOF
cat > tryit.py <<'TRYIT_EOF'
import copy, datetime, io, json, os, sys, tempfile, urllib.error
import clingen as cg

ok = lambda m: print("ok  ", m)
def fail(m):
    print("FAIL", m); sys.exit(1)

def raises(exc, fn, *a, **k):
    try:
        fn(*a, **k)
    except exc as e:
        return e
    except Exception as e:
        fail(f"expected {exc.__name__}, got {type(e).__name__}: {e}")
    fail(f"expected {exc.__name__}, nothing raised")

cache = os.path.join(os.getcwd(), "cache")
real_open = cg._open

# ---- live: curation files ----
created, vrec = cg.curations("validity", cache)
today = datetime.date.today()
if not (datetime.date.fromisoformat(created) <= today + datetime.timedelta(days=1)):
    fail(f"FILE CREATED {created} is in the future")
if len(vrec) < 3000 or not {r["classification"] for r in vrec} <= cg.CLASSIFICATIONS:
    fail("validity file too small or unknown classifications")
_, cftr = cg.validity("HGNC:1884", cache)
want = [r for r in cftr if r["mondo_id"] == "MONDO:0009061"]
if not (len(want) == 1 and want[0]["classification"] == "Definitive" and want[0]["moi"] == "AR"
        and want[0]["disease_label"] == "cystic fibrosis"):
    fail(f"CFTR / cystic fibrosis curation not as expected: {want}")
ok(f"validity file of {created}: {len(vrec)} curations; CFTR-cystic fibrosis Definitive, AR")
dcreated, d = cg.dosage("HGNC:1100", cache)
if not (d and d["gene_symbol"] == "BRCA1" and d["haploinsufficiency"] == "Sufficient Evidence for Haploinsufficiency"):
    fail(f"BRCA1 dosage not as expected: {d}")
ok("BRCA1 (HGNC:1100) dosage: Sufficient Evidence for Haploinsufficiency")
if cg.validity("HGNC:999999", cache)[1] != [] or cg.dosage("HGNC:999999", cache)[1] is not None:
    fail("an uncurated HGNC id should give [] and None")
ok("an uncurated gene gives [] / None (documented empty)")
raises(ValueError, cg.validity, "BRCA1", cache)
ok("a symbol instead of an HGNC id is refused")

def no_network(*a, **k):
    raise AssertionError("network used")
cg._open = no_network
try:
    cg.curations("validity", cache)
finally:
    cg._open = real_open
ok("a verified cache is reused without a request")

# ---- live: Allele Registry ----
a = cg.allele(ca_id="CA000713")
g38 = [g for g in a["genomic"] if g["build"] == "GRCh38"]
if not (len(g38) == 1 and g38[0]["chromosome"] == "17" and g38[0]["start0"] == 43094463
        and g38[0]["end0"] == 43094464 and g38[0]["ref"] == "T" and g38[0]["alt"] == ""):
    fail(f"CA000713 GRCh38 coordinates not as expected: {g38}")
if a["rsids"] != ["rs80357796"] or a["clinvar_variation_ids"] != [54115]:
    fail(f"CA000713 links not as expected: {a['rsids']} {a['clinvar_variation_ids']}")
ok("CA000713: GRCh38 chr17 [43094463,43094464) T>-, rs80357796, ClinVar 54115")
b = cg.allele(hgvs="NC_000017.11:g.43094464del")
c = cg.allele(hgvs="NM_007294.4:c.1067del")
n = cg.allele(hgvs="NC_000017.11:g.43094464delT")
if not (b["ca_id"] == c["ca_id"] == n["ca_id"] == "CA000713" and not b["normalised"] and n["normalised"]):
    fail("HGVS lookups did not all resolve to CA000713 with the right normalised flags")
ok("genomic, transcript and normalised HGVS all resolve to CA000713")
raises(cg.NotRegistered, cg.allele, hgvs="NC_000001.11:g.123456789T>C")
ok("a valid but unregistered allele raises NotRegistered (the registry's '_:CA')")
e = raises(cg.InvalidInput, cg.allele, hgvs="NC_000001.11:g.123456789A>C")
if e.error_type != "IncorrectReferenceAllele":
    fail(f"wrong errorType {e.error_type}")
e = raises(cg.InvalidInput, cg.allele, hgvs="garbage")
if e.error_type != "HgvsParsingError":
    fail(f"wrong errorType {e.error_type}")
ok("a wrong reference base and unparseable HGVS raise InvalidInput with the registry's errorType")
raises(cg.NotFound, cg.allele, ca_id="CA999999999999")
ok("an unknown CA id raises NotFound")

# ---- stubbed failures ----
with open(os.path.join(cache, "clingen_validity.csv"), "rb") as f:
    good = f.read()
lines = good.decode().splitlines(keepends=True)

def serve(body):
    def fake(url, accept):
        return {}, body
    return fake

def stub_curations(body):
    cg._open = serve(body)
    try:
        return cg.curations("validity", tempfile.mkdtemp())
    finally:
        cg._open = real_open

for label, body in [
    ("changed title", "".join(lines).replace("CLINGEN GENE DISEASE VALIDITY CURATIONS", "CLINGEN CURATIONS", 1).encode()),
    ("short row", "".join(lines).replace(',"General Gene Curation Expert Panel"', '', 1).encode()),
    ("unknown classification", "".join(lines).replace('"Moderate"', '"Plausible"', 1).encode()),
    ("changed header", "".join(lines).replace('"GCEP"', '"EXPERT PANEL"', 1).encode()),
    ("truncated file", "".join(lines[:500]).encode()),
    ("duplicated record", "".join(lines + lines[6:7]).encode()),
    ("padded field", "".join(lines).replace('"cystic fibrosis"', '"cystic fibrosis "', 1).encode()),
]:
    raises(cg.ClinGenError, stub_curations, body)
    ok(f"curations: {label} is refused")
e = raises(cg.ClinGenError, stub_curations, b"<!doctype html><html><body>maintenance</body></html>")
if "HTML" not in str(e):
    fail(f"an HTML page should be reported as HTML, got: {e}")
ok("curations: an HTML page is refused as HTML")

def stub_allele(status, doc, **kw):
    def fake(url, accept):
        raw = doc if isinstance(doc, bytes) else json.dumps(doc).encode()
        if status == 200:
            return {}, raw
        return urllib.error.HTTPError(url, status, "x", {}, io.BytesIO()), raw
    cg._open = fake
    try:
        return cg.allele(**kw)
    finally:
        cg._open = real_open

raises(cg.ClinGenError, stub_allele, 200, {"@id": "http://reg.genome.network/allele/CA1", "type": "nucleotide"}, ca_id="CA000713")
ok("a reply for a different CA id is refused")
raises(cg.ClinGenError, stub_allele, 200, b"<html>busy</html>", ca_id="CA000713")
ok("a non-JSON 200 is refused")
e = raises(cg.ClinGenError, stub_allele, 404, {"errorType": "NotFound", "description": "x"}, hgvs="NC_000017.11:g.43094464del")
if isinstance(e, cg.NotFound):
    fail("a 404 for an HGVS lookup must not read as NotFound")
ok("a 404 on an HGVS lookup is a failure, not NotFound")
raises(cg.ClinGenError, stub_allele, 200, {"@id": "http://reg.genome.network/allele/CA000713", "genomicAlleles": "x"}, ca_id="CA000713")
ok("a malformed allele body is refused")
raises(cg.ClinGenError, stub_allele, 200, {"@id": "http://reg.genome.network/allele/CA000713",
       "genomicAlleles": [{"hgvs": ["NC_000001.11:g.5A>C"], "referenceGenome": "GRCh38", "chromosome": "1",
       "coordinates": [{"start": 4, "end": 5, "referenceAllele": "A", "allele": "C"}]}]},
       hgvs="NM_007294.4:c.1067del")
ok("a reply on another reference sequence is refused")

# transport: a short body (Content-Length mismatch) is a failure, not data
class _Resp:
    status = 200
    def __init__(self, body, length):
        self._b = body; self.headers = {"Content-Length": str(length)}
    def read(self): return self._b
    def __enter__(self): return self
    def __exit__(self, *a): return False
real_urlopen, real_sleep = cg.urllib.request.urlopen, cg.time.sleep
cg.urllib.request.urlopen = lambda req, timeout=0: _Resp(good, len(good) + 10)
cg.time.sleep = lambda s: None
try:
    e = raises(cg.ClinGenError, cg.curations, "validity", tempfile.mkdtemp())
    if "Content-Length" not in str(e):
        fail(f"expected a Content-Length error, got: {e}")
finally:
    cg.urllib.request.urlopen, cg.time.sleep = real_urlopen, real_sleep
ok("a body shorter than its Content-Length is refused")

# cache: same-size corruption is detected and re-fetched
path = os.path.join(cache, "clingen_validity.csv")
with open(path, "r+b") as f:
    f.seek(len(good) - 30); f.write(b"X")
calls = []
def counting(url, accept):
    calls.append(url); return real_open(url, accept)
cg._open = counting
try:
    cg.curations("validity", cache)
finally:
    cg._open = real_open
if len(calls) != 1:
    fail("a corrupted cache was reused")
ok("a same-size corrupted cache is detected and re-fetched")
print("all checks passed")
TRYIT_EOF
python3 tryit.py
```

It checks:

- **Live curation files:** CFTR–cystic fibrosis is `Definitive`, `AR`; BRCA1 is
  haploinsufficient; an uncurated gene gives an empty result; a verified cache is reused
  without a request.
- **Live Allele Registry:** CA000713's exact GRCh38 coordinates and links; genomic, transcript
  and normalised HGVS resolving to it; and the registry's unregistered, bad-input and
  not-found answers.
- **Stubbed failures:**
  - HTML in place of a file, an unknown classification, a changed header, a truncated or
    duplicated file, and a padded field;
  - a reply for the wrong CA id, a non-JSON 200, a 404 on an HGVS lookup, a malformed body,
    and an allele on another reference;
  - a body shorter than its `Content-Length`;
  - a same-size corrupted cache, which must be fetched again.

## Sources

- ClinGen terms of use: https://clinicalgenome.org/docs/terms-of-use/
- Gene–disease validity: https://search.clinicalgenome.org/kb/gene-validity
- Dosage sensitivity: https://search.clinicalgenome.org/kb/gene-dosage
- Allele Registry: https://reg.clinicalgenome.org (API guide:
  https://reg.clinicalgenome.org/doc/AlleleRegistry_1.01.xx_api_v1.pdf)
- Rehm HL et al. ClinGen — the Clinical Genome Resource. N Engl J Med 2015. PMID:26014595
- Strande NT et al. Evaluating the clinical validity of gene-disease associations. Am J Hum
  Genet 2017. PMID:28552198
- Riggs ER et al. Technical standards for the interpretation and reporting of constitutional
  copy-number variants. Genet Med 2020. PMID:31690835
- Pawliczek P et al. ClinGen Allele Registry links information about genetic variants. Hum
  Mutat 2018. PMID:30311374
