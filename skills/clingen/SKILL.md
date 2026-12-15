---
name: clingen
description: Look up ClinGen expert curations (CC0) — gene–disease validity classifications with MONDO id, inheritance and date, dosage sensitivity scores per gene, and Allele Registry canonical allele (CA) ids with checked GRCh38/37 coordinates and VCF form. Not clinical advice.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, human-genetics, rare-disease, variant-effect]
covers: [clingen, clinical genome resource, gene-disease validity, gene curation, gcep, expert panel, definitive, strong, moderate, limited, disputed, refuted, mondo, mode of inheritance, dosage sensitivity, haploinsufficiency, triplosensitivity, allele registry, canonical allele id, ca id, hgvs, vcf, grch38, grch37, clinvar, dbsnp, cftr, brca1, scn1a, rare disease]
papers: [PMID:26014595, PMID:28552198, PMID:31690835, PMID:30311374]
access: [open]
datasets: [https://search.clinicalgenome.org/kb/gene-validity/download, https://search.clinicalgenome.org/kb/gene-dosage/download, https://reg.clinicalgenome.org/allele/CA000713, "https://reg.clinicalgenome.org/allele?hgvs=NC_000017.11:g.43094464del", "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=nuccore&id=NC_000017.11&seq_start=43094463&seq_stop=43094463&rettype=fasta&retmode=text"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: ClinGen gene-validity and dosage downloads with FILE CREATED 2026-12-15 (3,749 validity curations, 1,720 dosage curations) / ClinGen Allele Registry API (x-car-version 5.1.0) / NCBI efetch on NC_000017.11 and NC_000017.10 / NCBI assembly reports GRCh38.p14 and GRCh37.p13 / Python 3.14.6 standard library / macOS arm64, no key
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
- **The Allele Registry:** a canonical allele id (`CA…`) for a nucleotide variant, with its
  HGVS on each reference sequence and links to ClinVar and dbSNP. It is the join key across
  variant resources.

**This skill retrieves published curations. It gives no clinical advice**, and a
classification here is not a diagnosis or a recommendation about a patient. Curations change
as evidence accumulates: always report the classification with its date and the file's
`FILE CREATED` date.

## Terms of use

**Curations.** ClinGen's [terms of use](https://clinicalgenome.org/docs/terms-of-use/) put all
curated content under the **CC0 1.0 Universal Public Domain Dedication**, which allows any use,
including commercial use. ClinGen asks for attribution and the date accessed, for example:
"The following curated content was obtained from the Clinical Genome Resource
(www.clinicalgenome.org): Gene-Disease Validity classifications, accessed 2026-12-15."
Cite the programme paper (Rehm et al. 2015, PMID:26014595) and, for each curation, its
expert panel.

**Allele Registry.** The registry's own terms of use aren't stated anywhere we could find
(checked 2026-12-15; reg.clinicalgenome.org publishes no terms page), and ClinGen's terms
above name *curated content*, not registry records. So this skill treats registry records
as identifiers to look up, link and cite (Pawliczek et al. 2018, PMID:30311374), not as a
dataset to redistribute in bulk. Per-variant lookups, as shown here, are the registry's
documented public use.

**Reference bases.** NCBI efetch serves RefSeq sequence under NCBI's policy, which places no
restrictions on use or distribution.

## The data model

**Gene–disease validity** (one row per curation report):

| Field | Meaning |
|---|---|
| `hgnc_id` | The gene, as an HGNC id. **Join on this, never on the symbol**, since symbols change. |
| `mondo_id` | The disease as a MONDO id, with ClinGen's label for it. |
| `moi` | Mode of inheritance: `AD`, `AR`, `XL`, `SD` (semidominant), `MT` (mitochondrial), `UD` (undetermined). |
| `classification` | Exactly as published: `Definitive`, `Strong`, `Moderate`, `Limited`, `Disputed`, `Refuted`, or `No Known Disease Relationship`. |
| `sop` | The SOP version the curation followed (`SOP4` … `SOP12`). Classifications under different SOPs used different evidence rules. |
| `classification_date`, `gcep`, `report` | When it was classified, by which panel, and the public report. The report URL identifies the curation. |

A gene can have several curations: different diseases, different inheritance modes, or even
the same disease, mode and panel curated more than once. `validity()` returns them all; never
collapse them to one "verdict" per gene. Each report URL appears once.

**Dosage sensitivity** (one row per gene in the gene file). The two columns are ClinGen's
evidence statements, verbatim. The helper adds ClinGen's numeric score for each:

| Score | Haploinsufficiency (or the matching triplosensitivity) statement |
|---|---|
| 0 | No Evidence for … |
| 1 | Little Evidence for … |
| 2 | Emerging Evidence for … (ClinGen also calls this "some evidence") |
| 3 | Sufficient Evidence for … |
| 30 | Gene Associated with Autosomal Recessive Phenotype |
| 40 | Dosage Sensitivity Unlikely for … |

`Not yet evaluated` is a status, not a score, and its `haplo_score` or `triplo_score` is `None`.
A score of 0 means ClinGen *evaluated* the gene and found no evidence, which is different.
Region-level (multi-gene) dosage curations aren't in this file, and this skill doesn't cover them.

**Allele Registry records** carry a CA id and, for each build, an HGVS on that build's RefSeq
chromosome plus coordinates. The helper checks each build's accession against the build:
for example `NC_000017.11` is GRCh38 chr17 and `NC_000017.10` is GRCh37 chr17. It also requires
a chromosome, `0 ≤ start0 ≤ end0 ≤` the chromosome's length on that build (from NCBI's assembly
report), and that each allele's own HGVS states the same interval and alleles as its
coordinates. **Coordinates are interbase, 0-based half-open**: BRCA1
`c.1067del` is `start0=43094463, end0=43094464` on GRCh38, deleting the T at 1-based position
43094464.

**VCF form.** VCF anchors a deletion or insertion on the base *before* it. So `c.1067del` is
`17 43094463 CT C`, not position 43094464. `vcf()` fetches that padding base from NCBI efetch.
The result isn't left-normalised: the registry places an indel at its 3′ (HGVS) position while
VCF tools left-align, so run `bcftools norm -f <reference>` before joining on position.

**Three registry behaviours are traps:**

- **The registry rewrites HGVS.** `g.43094464delT` comes back as `g.43094464del`, `delinsA`
  becomes the SNV `T>A`, and a deletion written at a shifted position inside a repeat comes back
  at the canonical position. `allele()` accepts a rewritten reply only if it can prove it is the
  same allele:
  - an identical interval and alternate sequence; or
  - for genomic (`NC_…:g.`) deletions, insertions, delins and SNVs, applying the request and the
    reply to the reference sequence from NCBI gives the same result.

  It flags this with `normalised=True`. Duplications are checked the same way: the registry
  writes a 1-base insertion inside a run as `dup` at the run's 3′ end. A rewritten `c.` or other
  expression it can't check is refused, so query the genomic HGVS instead. An SNV never matches a
  deletion, and `c.1068del` never matches `c.1067del`.
- **A stated reference base is checked.** If the request names the reference bases
  (`g.43094464delT`, `T>C`), they're compared with the NCBI reference at that position, even when
  the registry returns the same interval. A mismatch raises `ReferenceMismatch` and is never
  reported as normalised. The registry itself answers a wrong base with a 400
  `IncorrectReferenceAllele`, which gives `InvalidInput`.
- **An unregistered allele still answers 200.** A valid HGVS that nobody has registered comes
  back with `"@id": "_:CA"`, a blank node rather than a CA id. For an HGVS lookup, `allele()`
  raises `NotRegistered`, but only after checking that the blank-node reply describes the
  allele asked for. A reply describing a different allele is a failure. For a CA id lookup,
  the reply must carry exactly the CA id asked for.
- **Bad input answers 400** with an `errorType` (`HgvsParsingError`, `IncorrectReferenceAllele`,
  `IncorrectHgvsPosition`, …). The registry checks the reference base for you. `allele()`
  raises `InvalidInput` carrying that errorType.

## Setup

The helper is standard-library Python. Every download is parsed and checked before it's
cached:

- exact title block and header;
- every row the same width;
- known vocabulary only, with an unknown classification raising `LayoutChanged`;
- ASCII HGNC and MONDO ids;
- dates that parse exactly;
- a dosage report URL that names its own row's gene;
- unique report URLs;
- a `FILE CREATED` date that isn't in the future;
- a row-count floor.

Files are written to a temporary name and moved into place, with a sidecar recording size,
sha256 and source URL. A cached copy that fails any check is downloaded again.

```bash
(set -o noclobber; cat > clingen.py <<'PYHELPER_EOF'
"""ClinGen gene-disease validity, dosage sensitivity and Allele Registry lookups.

Standard library only. ClinGen's curated content is CC0 1.0 (clinicalgenome.org/docs/terms-of-use).
"""
import csv, datetime, hashlib, http.client, io, json, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

UA = "heurekaskills-clingen/1.0 (+https://heurekaskills.com/clingen/)"
FILES = {
    "validity": "https://search.clinicalgenome.org/kb/gene-validity/download",
    "dosage": "https://search.clinicalgenome.org/kb/gene-dosage/download",
}
REGISTRY = "https://reg.clinicalgenome.org"
EFETCH = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"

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
# ClinGen dosage scores; "Not yet evaluated" is a status, not a score.
HAPLO = {"No Evidence for Haploinsufficiency": 0, "Little Evidence for Haploinsufficiency": 1,
         "Emerging Evidence for Haploinsufficiency": 2, "Sufficient Evidence for Haploinsufficiency": 3,
         "Gene Associated with Autosomal Recessive Phenotype": 30,
         "Dosage Sensitivity Unlikely for Haploinsufficiency": 40, "Not yet evaluated": None}
TRIPLO = {"No Evidence for Triplosensitivity": 0, "Little Evidence for Triplosensitivity": 1,
          "Emerging Evidence for Triplosensitivity": 2, "Sufficient Evidence for Triplosensitivity": 3,
          "Gene Associated with Autosomal Recessive Phenotype": 30,
          "Dosage Sensitivity Unlikely for Triplosensitivity": 40, "Not yet evaluated": None}

HGNC_RE = re.compile(r"HGNC:[1-9][0-9]*")
MONDO_RE = re.compile(r"MONDO:[0-9]{7}")
CA_RE = re.compile(r"CA[0-9]+")
STAMP_RE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{3})?(Z|[+-][0-9]{2}:[0-9]{2})?")
VALIDITY_URL = re.compile(r"https://search\.clinicalgenome\.org/kb/gene-validity/(CGGV|CGGCIEX):assertion_[A-Za-z0-9_.:-]+")
DOSAGE_URL = "https://search.clinicalgenome.org/kb/gene-dosage/"

# Primary-assembly RefSeq accessions (NCBI assembly reports GRCh38.p14 and GRCh37.p13).
GRCH38 = {"1": "NC_000001.11", "2": "NC_000002.12", "3": "NC_000003.12", "4": "NC_000004.12",
          "5": "NC_000005.10", "6": "NC_000006.12", "7": "NC_000007.14", "8": "NC_000008.11",
          "9": "NC_000009.12", "10": "NC_000010.11", "11": "NC_000011.10", "12": "NC_000012.12",
          "13": "NC_000013.11", "14": "NC_000014.9", "15": "NC_000015.10", "16": "NC_000016.10",
          "17": "NC_000017.11", "18": "NC_000018.10", "19": "NC_000019.10", "20": "NC_000020.11",
          "21": "NC_000021.9", "22": "NC_000022.11", "X": "NC_000023.11", "Y": "NC_000024.10",
          "MT": "NC_012920.1"}
GRCH37 = {c: (a if c == "MT" else a.rsplit(".", 1)[0] + "." + str(int(a.rsplit(".", 1)[1]) - 1))
          for c, a in GRCH38.items()}
ACCESSIONS = {"GRCh38": GRCH38, "GRCh37": GRCH37}
LENGTHS = {
    "GRCh38": {"1": 248956422, "2": 242193529, "3": 198295559, "4": 190214555, "5": 181538259,
               "6": 170805979, "7": 159345973, "8": 145138636, "9": 138394717, "10": 133797422,
               "11": 135086622, "12": 133275309, "13": 114364328, "14": 107043718, "15": 101991189,
               "16": 90338345, "17": 83257441, "18": 80373285, "19": 58617616, "20": 64444167,
               "21": 46709983, "22": 50818468, "X": 156040895, "Y": 57227415, "MT": 16569},
    "GRCh37": {"1": 249250621, "2": 243199373, "3": 198022430, "4": 191154276, "5": 180915260,
               "6": 171115067, "7": 159138663, "8": 146364022, "9": 141213431, "10": 135534747,
               "11": 135006516, "12": 133851895, "13": 115169878, "14": 107349540, "15": 102531392,
               "16": 90354753, "17": 81195210, "18": 78077248, "19": 59128983, "20": 63025520,
               "21": 48129895, "22": 51304566, "X": 155270560, "Y": 59373566, "MT": 16569}}


class ClinGenError(Exception):
    """A request failed, or a reply or file was not what ClinGen documents."""

class LayoutChanged(ClinGenError):
    """A download no longer has the documented layout or vocabulary."""

class NotFound(ClinGenError):
    """The Allele Registry's documented NotFound reply for the requested CA id."""

class NotRegistered(ClinGenError):
    """A valid HGVS expression that has no canonical allele (CA) id yet."""

class ReferenceMismatch(ClinGenError):
    """The request states a reference base that is not the reference at that position."""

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

def _stamp(value, what):
    if not STAMP_RE.fullmatch(value):
        raise LayoutChanged(f"{what}: bad date {value!r}")
    try:
        datetime.date.fromisoformat(value[:10])
    except ValueError:
        raise LayoutChanged(f"{what}: impossible date {value!r}")


def parse(raw, kind):
    """Parse a downloaded curation file. Returns (file_created, records)."""
    header = {"validity": VALIDITY_HEADER, "dosage": DOSAGE_HEADER}[kind]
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
    width = len(header)
    if len(rows) < 7 or any(len(r) != width for r in rows):
        raise LayoutChanged(f"{kind}: expected {width} fields on every line")
    if rows[0][0] != TITLES[kind] or not rows[1][0].startswith("FILE CREATED: "):
        raise LayoutChanged(f"{kind}: title block changed")
    created = rows[1][0][len("FILE CREATED: "):]
    try:
        day = datetime.date.fromisoformat(created)
    except ValueError:
        raise LayoutChanged(f"{kind}: bad FILE CREATED {created!r}")
    if day > datetime.date.today() + datetime.timedelta(days=1):
        raise LayoutChanged(f"{kind}: FILE CREATED {created} is in the future")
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
            if not re.fullmatch(r"SOP[0-9]+", rec["sop"]):
                raise LayoutChanged(f"validity: bad SOP {rec['sop']!r}")
            if not VALIDITY_URL.fullmatch(rec["report"]):
                raise LayoutChanged(f"validity: unexpected report URL {rec['report']!r}")
            _stamp(rec["classification_date"], "validity")
        else:
            rec = {"gene_symbol": r[0], "hgnc_id": r[1], "haploinsufficiency": r[2],
                   "triplosensitivity": r[3], "report": r[4], "date": r[5]}
            if rec["haploinsufficiency"] not in HAPLO or rec["triplosensitivity"] not in TRIPLO:
                raise LayoutChanged(f"dosage: unknown score text for {rec['hgnc_id']}")
            rec["haplo_score"] = HAPLO[rec["haploinsufficiency"]]
            rec["triplo_score"] = TRIPLO[rec["triplosensitivity"]]
            if rec["report"] != DOSAGE_URL + rec["hgnc_id"]:
                raise LayoutChanged(f"dosage: report URL {rec['report']!r} is not this row's gene")
            _stamp(rec["date"], "dosage")
        if not HGNC_RE.fullmatch(rec["hgnc_id"]):
            raise LayoutChanged(f"{kind}: bad HGNC id {rec['hgnc_id']!r}")
        # One curation per report (validity) or per gene (dosage). A gene can have several
        # validity curations for the same disease, mode and panel; they differ by report.
        key = rec["report"]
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


# ---------- reference bases (NCBI) ----------

def ref_bases(accession, start0, end0):
    """Reference bases [start0, end0) of a RefSeq sequence, from NCBI efetch."""
    if not (isinstance(start0, int) and isinstance(end0, int) and 0 <= start0 < end0
            and end0 - start0 <= 10000):
        raise ValueError(f"bad interval [{start0}, {end0})")
    q = urllib.parse.urlencode({"db": "nuccore", "id": accession, "seq_start": start0 + 1,
                                "seq_stop": end0, "rettype": "fasta", "retmode": "text"})
    resp, raw = _open(f"{EFETCH}?{q}", "text/plain")
    if isinstance(resp, urllib.error.HTTPError):
        raise ClinGenError(f"NCBI efetch {accession}: HTTP {resp.code}")
    lines = raw.decode("ascii", "replace").strip().splitlines()
    if not lines or not lines[0].startswith(f">{accession}:{start0 + 1}-{end0} "):
        raise ClinGenError(f"NCBI efetch {accession}: unexpected reply {lines[:1]}")
    seq = "".join(lines[1:]).upper()
    if len(seq) != end0 - start0 or not re.fullmatch(r"[ACGTN]+", seq):
        raise ClinGenError(f"NCBI efetch {accession}: got {len(seq)} bases, expected {end0 - start0}")
    return seq


# ---------- Allele Registry ----------

_G = re.compile(r"(?P<acc>NC_[0-9]+\.[0-9]+):g\.(?P<s>[0-9]+)(?:_(?P<e>[0-9]+))?"
                r"(?:(?P<snv>[ACGT])>(?P<alt>[ACGT])|del(?P<delref>[ACGT]*)|delins(?P<ins>[ACGT]+)"
                r"|ins(?P<insseq>[ACGT]+)|(?P<dup>dup))")


def _parse_g(hgvs):
    """A genomic HGVS on an NC accession as (accession, start0, end0, ref-or-None, alt, dup-span), or None.

    alt is None for a dup, whose inserted sequence is the reference over dup-span.
    """
    m = _G.fullmatch(hgvs)
    if not m:
        return None
    s = int(m["s"]); e = int(m["e"]) if m["e"] else s
    if s < 1 or e < s:
        return None
    if m["snv"]:
        if m["e"]:
            return None
        return m["acc"], s - 1, s, m["snv"], m["alt"], None
    if m["dup"]:
        return m["acc"], e, e, "", None, (s - 1, e)  # inserts a copy of [s-1, e) after e
    if m["insseq"] is not None:
        if e != s + 1:
            return None
        return m["acc"], s, s, "", m["insseq"], None     # between s and s+1
    if m["ins"] is not None:
        return m["acc"], s - 1, e, None, m["ins"], None
    ref = m["delref"] or None
    if ref is not None and len(ref) != e - s + 1:
        return None
    return m["acc"], s - 1, e, ref, "", None


def _check_genomic(ca, entries):
    out = []
    for g in entries:
        build = g.get("referenceGenome")
        if build not in ACCESSIONS:
            continue
        chrom = g.get("chromosome")
        coords = g.get("coordinates")
        hg = g["hgvs"]
        nc = [h.split(":", 1)[0] for h in hg if h.startswith("NC_")]
        if not isinstance(chrom, str) or chrom not in ACCESSIONS[build]:
            raise ClinGenError(f"{ca}: {build} allele without a known chromosome")
        if not nc or set(nc) != {ACCESSIONS[build][chrom]}:
            raise ClinGenError(f"{ca}: {build} chr{chrom} allele on {nc}, expected {ACCESSIONS[build][chrom]}")
        if not (isinstance(coords, list) and len(coords) == 1 and isinstance(coords[0], dict)):
            raise ClinGenError(f"{ca}: expected one coordinate block")
        c = coords[0]
        s, e, ref, alt = c.get("start"), c.get("end"), c.get("referenceAllele"), c.get("allele")
        if not (type(s) is int and type(e) is int and 0 <= s <= e and isinstance(ref, str)
                and isinstance(alt, str) and len(ref) == e - s and re.fullmatch(r"[ACGTN]*", ref + alt)):
            raise ClinGenError(f"{ca}: malformed coordinates {c}")
        if e > LENGTHS[build][chrom]:
            raise ClinGenError(f"{ca}: {build} chr{chrom} interval ends past the chromosome")
        here = [_parse_g(h) for h in hg if h.startswith(nc[0] + ":")]
        if not here or any(p is None for p in here):
            raise ClinGenError(f"{ca}: cannot check {build} HGVS {hg[0]} against its interval")
        for _, ps, pe, pref, palt, dup in here:
            if (ps, pe) != (s, e) or (pref is not None and pref != ref) \
                    or (palt is not None and palt != alt) or (dup and len(alt) != dup[1] - dup[0]):
                raise ClinGenError(f"{ca}: {build} HGVS {hg[0]} disagrees with interval [{s},{e}) {ref}>{alt}")
        out.append({"build": build, "chromosome": chrom, "accession": nc[0],
                    "start0": s, "end0": e, "ref": ref, "alt": alt, "hgvs": hg})
    return out


def _links(ca, ext, key, field):
    items = ext.get(key, [])
    if not isinstance(items, list) or not all(isinstance(x, dict) and type(x.get(field)) is int for x in items):
        raise ClinGenError(f"{ca}: malformed {key} links")
    return [x[field] for x in items]


def _describes(ca, requested_hgvs, genomic, all_hgvs):
    """Check the reply describes the requested allele. Returns True if the registry rewrote it."""
    req = _parse_g(requested_hgvs)
    if requested_hgvs in all_hgvs and (req is None or req[3] is None):
        return False                 # its own expression, with no stated reference to check
    if req is None:
        raise ClinGenError(f"{ca}: reply describes a different allele, or the registry rewrote "
                           f"{requested_hgvs}; only genomic NC_ expressions can be checked. "
                           "Query the genomic HGVS")
    acc, s1, e1, r1, a1, dup1 = req
    mine = [g for g in genomic if g["accession"] == acc]
    if len(mine) != 1:
        raise ClinGenError(f"{ca}: reply describes a different allele (nothing on {acc})")
    g = mine[0]
    lo = max(0, min(s1, g["start0"], dup1[0] if dup1 else s1) - 1)
    hi = max(e1, g["end0"]) + 1
    window = ref_bases(acc, lo, hi)
    if r1 is not None and window[s1 - lo:e1 - lo] != r1:
        raise ReferenceMismatch(f"{requested_hgvs}: states {r1}, but the reference there is "
                                f"{window[s1 - lo:e1 - lo]}")
    if window[g["start0"] - lo:g["end0"] - lo] != g["ref"]:
        raise ClinGenError(f"{ca}: registry reference allele does not match NCBI")
    if dup1:
        a1 = window[dup1[0] - lo:dup1[1] - lo]
    def apply(s, e, alt):
        return window[:s - lo] + alt + window[e - lo:]
    if apply(s1, e1, a1) != apply(g["start0"], g["end0"], g["alt"]):
        raise ClinGenError(f"{ca}: reply describes a different allele ({g['hgvs'][0]}, asked "
                           f"{requested_hgvs})")
    return requested_hgvs not in all_hgvs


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
    blank = bool(requested_hgvs) and ident == "_:CA"
    m = re.fullmatch(r"https?://reg\.genome\.network/allele/(CA[0-9]+)", ident) if isinstance(ident, str) else None
    if not (m or blank):
        raise ClinGenError(f"{url}: unexpected @id {ident!r}")
    ca = m.group(1) if m else "_:CA"
    if requested_ca and ca != requested_ca:
        raise ClinGenError(f"asked for {requested_ca}, got {ca}")
    if doc.get("type") != "nucleotide":
        raise ClinGenError(f"{ca}: type {doc.get('type')!r}, expected 'nucleotide'")
    all_hgvs = {}
    for kind in ("genomicAlleles", "transcriptAlleles"):
        items = doc.get(kind, [])
        if not isinstance(items, list):
            raise ClinGenError(f"{ca}: {kind} is not a list")
        for g in items:
            hg = g.get("hgvs") if isinstance(g, dict) else None
            if not isinstance(hg, list) or not hg or not all(isinstance(h, str) for h in hg):
                raise ClinGenError(f"{ca}: {kind} entry without an hgvs list")
            for h in hg:
                all_hgvs[h] = kind
    genomic = _check_genomic(ca, doc.get("genomicAlleles", []))
    if not any(g["build"] == "GRCh38" for g in genomic):
        raise ClinGenError(f"{ca}: no GRCh38 genomic allele in the reply")
    ext = doc.get("externalRecords", {})
    if not isinstance(ext, dict):
        raise ClinGenError(f"{ca}: externalRecords is not an object")
    rs = _links(ca, ext, "dbSNP", "rs")
    vcv = _links(ca, ext, "ClinVarVariations", "variationId")
    titles = doc.get("communityStandardTitle", [])
    if not isinstance(titles, list) or not all(isinstance(t, str) for t in titles):
        raise ClinGenError(f"{ca}: malformed communityStandardTitle")
    normalised = _describes(ca, requested_hgvs, genomic, all_hgvs) if requested_hgvs else False
    if blank:
        raise NotRegistered(f"{requested_hgvs}: valid, but no CA id is registered")
    return {"ca_id": ca, "genomic": genomic, "rsids": [f"rs{v}" for v in rs],
            "clinvar_variation_ids": vcv, "titles": titles,
            "requested_hgvs": requested_hgvs, "normalised": normalised}


def allele(ca_id=None, hgvs=None):
    """Look up one canonical nucleotide allele by CA id or by HGVS (exactly one of the two)."""
    if (ca_id is None) == (hgvs is None):
        raise ValueError("give exactly one of ca_id or hgvs")
    if ca_id is not None:
        if not isinstance(ca_id, str) or not CA_RE.fullmatch(ca_id):
            raise ValueError(f"expected a nucleotide id like 'CA000713', got {ca_id!r}")
        return _allele_reply(f"{REGISTRY}/allele/{ca_id}", requested_ca=ca_id)
    if not isinstance(hgvs, str) or hgvs != hgvs.strip() or not hgvs:
        raise ValueError(f"bad HGVS {hgvs!r}")
    q = urllib.parse.urlencode({"hgvs": hgvs})
    return _allele_reply(f"{REGISTRY}/allele?{q}", requested_hgvs=hgvs)


def join_key(rec, build="GRCh38"):
    """(CA id, CHROM, POS, REF, ALT): the key to join on. An rsID alone is not a key: one RefSNP
    record can carry several alternate alleles, each with its own CA id."""
    return (rec["ca_id"],) + vcf(rec, build)


def vcf(rec, build="GRCh38"):
    """CHROM, POS, REF, ALT for one build. Indels get the preceding (padding) base from NCBI.

    Not left-normalised: the registry places indels at their 3' (HGVS) position, while VCF
    tools left-align. Run `bcftools norm -f <reference>` before joining to a VCF.
    """
    mine = [g for g in rec["genomic"] if g["build"] == build]
    if len(mine) != 1:
        raise ClinGenError(f"{rec['ca_id']}: no single {build} allele")
    g = mine[0]
    if len(g["ref"]) == len(g["alt"]) == 1:
        return g["chromosome"], g["start0"] + 1, g["ref"], g["alt"]
    if g["start0"] == 0:
        raise ClinGenError(f"{rec['ca_id']}: indel at the first base needs a trailing pad")
    pad = ref_bases(g["accession"], g["start0"] - 1, g["start0"])
    return g["chromosome"], g["start0"], pad + g["ref"], pad + g["alt"]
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
print("dosage:", d["haploinsufficiency"], f'(score {d["haplo_score"]})', "|", d["triplosensitivity"], "|", d["date"][:10])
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
dosage: Sufficient Evidence for Haploinsufficiency (score 3) | No Evidence for Triplosensitivity | 2012-07-06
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
    print(f'  {g["build"]} {g["accession"]} [{g["start0"]},{g["end0"]}) {g["ref"] or "-"}>{g["alt"] or "-"}  {g["hgvs"][0]}')
print("VCF GRCh38:", *cg.vcf(a))
for h in ["NM_007294.4:c.1067del", "NC_000017.11:g.43094464delT", "NC_000017.11:g.43124026_43124027del"]:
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
  GRCh38 NC_000017.11 [43094463,43094464) T>-  NC_000017.11:g.43094464del
  GRCh37 NC_000017.10 [41246480,41246481) T>-  NC_000017.10:g.41246481del
VCF GRCh38: 17 43094463 CT C
NM_007294.4:c.1067del -> CA000713
NC_000017.11:g.43094464delT -> CA000713 (normalised)
NC_000017.11:g.43124026_43124027del -> CA10590041 (normalised)
not registered: NC_000001.11:g.123456789T>C: valid, but no CA id is registered
```

The third lookup is a 2-base deletion written one base earlier inside a repeat. The registry
returns it at its canonical position, and the helper confirmed it is the same allele by
applying both to the GRCh38 reference. `NotFound` is raised only for the registry's documented
`NotFound` reply to a CA id. A 404 on an HGVS lookup, any 5xx, or a reply that isn't the
documented JSON raises `ClinGenError`.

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
- **`gnomad` and any VCF:** join on `join_key()`, which is the CA id plus the `vcf()` form
  (CHROM, POS, REF, ALT on GRCh38), after left-normalising it. **Never join on an rsID alone.**
  An rsID names a dbSNP RefSNP record that can hold several alternate alleles at one position,
  each a different CA id, so an rsID match must also match the alternate allele. For dosage,
  gnomAD's LOEUF is population evidence and ClinGen's haploinsufficiency score is an expert
  curation; keep the two apart.
- **`hpo-monarch` and `orphanet`:** join diseases on `mondo_id`. Orphanet maps ORPHAcodes to
  MONDO through its own cross-references.

## Try it

Builds the helper in a fresh directory, then checks live data and stubbed failures.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > clingen.py <<'PYHELPER_EOF'
"""ClinGen gene-disease validity, dosage sensitivity and Allele Registry lookups.

Standard library only. ClinGen's curated content is CC0 1.0 (clinicalgenome.org/docs/terms-of-use).
"""
import csv, datetime, hashlib, http.client, io, json, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

UA = "heurekaskills-clingen/1.0 (+https://heurekaskills.com/clingen/)"
FILES = {
    "validity": "https://search.clinicalgenome.org/kb/gene-validity/download",
    "dosage": "https://search.clinicalgenome.org/kb/gene-dosage/download",
}
REGISTRY = "https://reg.clinicalgenome.org"
EFETCH = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"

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
# ClinGen dosage scores; "Not yet evaluated" is a status, not a score.
HAPLO = {"No Evidence for Haploinsufficiency": 0, "Little Evidence for Haploinsufficiency": 1,
         "Emerging Evidence for Haploinsufficiency": 2, "Sufficient Evidence for Haploinsufficiency": 3,
         "Gene Associated with Autosomal Recessive Phenotype": 30,
         "Dosage Sensitivity Unlikely for Haploinsufficiency": 40, "Not yet evaluated": None}
TRIPLO = {"No Evidence for Triplosensitivity": 0, "Little Evidence for Triplosensitivity": 1,
          "Emerging Evidence for Triplosensitivity": 2, "Sufficient Evidence for Triplosensitivity": 3,
          "Gene Associated with Autosomal Recessive Phenotype": 30,
          "Dosage Sensitivity Unlikely for Triplosensitivity": 40, "Not yet evaluated": None}

HGNC_RE = re.compile(r"HGNC:[1-9][0-9]*")
MONDO_RE = re.compile(r"MONDO:[0-9]{7}")
CA_RE = re.compile(r"CA[0-9]+")
STAMP_RE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{3})?(Z|[+-][0-9]{2}:[0-9]{2})?")
VALIDITY_URL = re.compile(r"https://search\.clinicalgenome\.org/kb/gene-validity/(CGGV|CGGCIEX):assertion_[A-Za-z0-9_.:-]+")
DOSAGE_URL = "https://search.clinicalgenome.org/kb/gene-dosage/"

# Primary-assembly RefSeq accessions (NCBI assembly reports GRCh38.p14 and GRCh37.p13).
GRCH38 = {"1": "NC_000001.11", "2": "NC_000002.12", "3": "NC_000003.12", "4": "NC_000004.12",
          "5": "NC_000005.10", "6": "NC_000006.12", "7": "NC_000007.14", "8": "NC_000008.11",
          "9": "NC_000009.12", "10": "NC_000010.11", "11": "NC_000011.10", "12": "NC_000012.12",
          "13": "NC_000013.11", "14": "NC_000014.9", "15": "NC_000015.10", "16": "NC_000016.10",
          "17": "NC_000017.11", "18": "NC_000018.10", "19": "NC_000019.10", "20": "NC_000020.11",
          "21": "NC_000021.9", "22": "NC_000022.11", "X": "NC_000023.11", "Y": "NC_000024.10",
          "MT": "NC_012920.1"}
GRCH37 = {c: (a if c == "MT" else a.rsplit(".", 1)[0] + "." + str(int(a.rsplit(".", 1)[1]) - 1))
          for c, a in GRCH38.items()}
ACCESSIONS = {"GRCh38": GRCH38, "GRCh37": GRCH37}
LENGTHS = {
    "GRCh38": {"1": 248956422, "2": 242193529, "3": 198295559, "4": 190214555, "5": 181538259,
               "6": 170805979, "7": 159345973, "8": 145138636, "9": 138394717, "10": 133797422,
               "11": 135086622, "12": 133275309, "13": 114364328, "14": 107043718, "15": 101991189,
               "16": 90338345, "17": 83257441, "18": 80373285, "19": 58617616, "20": 64444167,
               "21": 46709983, "22": 50818468, "X": 156040895, "Y": 57227415, "MT": 16569},
    "GRCh37": {"1": 249250621, "2": 243199373, "3": 198022430, "4": 191154276, "5": 180915260,
               "6": 171115067, "7": 159138663, "8": 146364022, "9": 141213431, "10": 135534747,
               "11": 135006516, "12": 133851895, "13": 115169878, "14": 107349540, "15": 102531392,
               "16": 90354753, "17": 81195210, "18": 78077248, "19": 59128983, "20": 63025520,
               "21": 48129895, "22": 51304566, "X": 155270560, "Y": 59373566, "MT": 16569}}


class ClinGenError(Exception):
    """A request failed, or a reply or file was not what ClinGen documents."""

class LayoutChanged(ClinGenError):
    """A download no longer has the documented layout or vocabulary."""

class NotFound(ClinGenError):
    """The Allele Registry's documented NotFound reply for the requested CA id."""

class NotRegistered(ClinGenError):
    """A valid HGVS expression that has no canonical allele (CA) id yet."""

class ReferenceMismatch(ClinGenError):
    """The request states a reference base that is not the reference at that position."""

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

def _stamp(value, what):
    if not STAMP_RE.fullmatch(value):
        raise LayoutChanged(f"{what}: bad date {value!r}")
    try:
        datetime.date.fromisoformat(value[:10])
    except ValueError:
        raise LayoutChanged(f"{what}: impossible date {value!r}")


def parse(raw, kind):
    """Parse a downloaded curation file. Returns (file_created, records)."""
    header = {"validity": VALIDITY_HEADER, "dosage": DOSAGE_HEADER}[kind]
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
    width = len(header)
    if len(rows) < 7 or any(len(r) != width for r in rows):
        raise LayoutChanged(f"{kind}: expected {width} fields on every line")
    if rows[0][0] != TITLES[kind] or not rows[1][0].startswith("FILE CREATED: "):
        raise LayoutChanged(f"{kind}: title block changed")
    created = rows[1][0][len("FILE CREATED: "):]
    try:
        day = datetime.date.fromisoformat(created)
    except ValueError:
        raise LayoutChanged(f"{kind}: bad FILE CREATED {created!r}")
    if day > datetime.date.today() + datetime.timedelta(days=1):
        raise LayoutChanged(f"{kind}: FILE CREATED {created} is in the future")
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
            if not re.fullmatch(r"SOP[0-9]+", rec["sop"]):
                raise LayoutChanged(f"validity: bad SOP {rec['sop']!r}")
            if not VALIDITY_URL.fullmatch(rec["report"]):
                raise LayoutChanged(f"validity: unexpected report URL {rec['report']!r}")
            _stamp(rec["classification_date"], "validity")
        else:
            rec = {"gene_symbol": r[0], "hgnc_id": r[1], "haploinsufficiency": r[2],
                   "triplosensitivity": r[3], "report": r[4], "date": r[5]}
            if rec["haploinsufficiency"] not in HAPLO or rec["triplosensitivity"] not in TRIPLO:
                raise LayoutChanged(f"dosage: unknown score text for {rec['hgnc_id']}")
            rec["haplo_score"] = HAPLO[rec["haploinsufficiency"]]
            rec["triplo_score"] = TRIPLO[rec["triplosensitivity"]]
            if rec["report"] != DOSAGE_URL + rec["hgnc_id"]:
                raise LayoutChanged(f"dosage: report URL {rec['report']!r} is not this row's gene")
            _stamp(rec["date"], "dosage")
        if not HGNC_RE.fullmatch(rec["hgnc_id"]):
            raise LayoutChanged(f"{kind}: bad HGNC id {rec['hgnc_id']!r}")
        # One curation per report (validity) or per gene (dosage). A gene can have several
        # validity curations for the same disease, mode and panel; they differ by report.
        key = rec["report"]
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


# ---------- reference bases (NCBI) ----------

def ref_bases(accession, start0, end0):
    """Reference bases [start0, end0) of a RefSeq sequence, from NCBI efetch."""
    if not (isinstance(start0, int) and isinstance(end0, int) and 0 <= start0 < end0
            and end0 - start0 <= 10000):
        raise ValueError(f"bad interval [{start0}, {end0})")
    q = urllib.parse.urlencode({"db": "nuccore", "id": accession, "seq_start": start0 + 1,
                                "seq_stop": end0, "rettype": "fasta", "retmode": "text"})
    resp, raw = _open(f"{EFETCH}?{q}", "text/plain")
    if isinstance(resp, urllib.error.HTTPError):
        raise ClinGenError(f"NCBI efetch {accession}: HTTP {resp.code}")
    lines = raw.decode("ascii", "replace").strip().splitlines()
    if not lines or not lines[0].startswith(f">{accession}:{start0 + 1}-{end0} "):
        raise ClinGenError(f"NCBI efetch {accession}: unexpected reply {lines[:1]}")
    seq = "".join(lines[1:]).upper()
    if len(seq) != end0 - start0 or not re.fullmatch(r"[ACGTN]+", seq):
        raise ClinGenError(f"NCBI efetch {accession}: got {len(seq)} bases, expected {end0 - start0}")
    return seq


# ---------- Allele Registry ----------

_G = re.compile(r"(?P<acc>NC_[0-9]+\.[0-9]+):g\.(?P<s>[0-9]+)(?:_(?P<e>[0-9]+))?"
                r"(?:(?P<snv>[ACGT])>(?P<alt>[ACGT])|del(?P<delref>[ACGT]*)|delins(?P<ins>[ACGT]+)"
                r"|ins(?P<insseq>[ACGT]+)|(?P<dup>dup))")


def _parse_g(hgvs):
    """A genomic HGVS on an NC accession as (accession, start0, end0, ref-or-None, alt, dup-span), or None.

    alt is None for a dup, whose inserted sequence is the reference over dup-span.
    """
    m = _G.fullmatch(hgvs)
    if not m:
        return None
    s = int(m["s"]); e = int(m["e"]) if m["e"] else s
    if s < 1 or e < s:
        return None
    if m["snv"]:
        if m["e"]:
            return None
        return m["acc"], s - 1, s, m["snv"], m["alt"], None
    if m["dup"]:
        return m["acc"], e, e, "", None, (s - 1, e)  # inserts a copy of [s-1, e) after e
    if m["insseq"] is not None:
        if e != s + 1:
            return None
        return m["acc"], s, s, "", m["insseq"], None     # between s and s+1
    if m["ins"] is not None:
        return m["acc"], s - 1, e, None, m["ins"], None
    ref = m["delref"] or None
    if ref is not None and len(ref) != e - s + 1:
        return None
    return m["acc"], s - 1, e, ref, "", None


def _check_genomic(ca, entries):
    out = []
    for g in entries:
        build = g.get("referenceGenome")
        if build not in ACCESSIONS:
            continue
        chrom = g.get("chromosome")
        coords = g.get("coordinates")
        hg = g["hgvs"]
        nc = [h.split(":", 1)[0] for h in hg if h.startswith("NC_")]
        if not isinstance(chrom, str) or chrom not in ACCESSIONS[build]:
            raise ClinGenError(f"{ca}: {build} allele without a known chromosome")
        if not nc or set(nc) != {ACCESSIONS[build][chrom]}:
            raise ClinGenError(f"{ca}: {build} chr{chrom} allele on {nc}, expected {ACCESSIONS[build][chrom]}")
        if not (isinstance(coords, list) and len(coords) == 1 and isinstance(coords[0], dict)):
            raise ClinGenError(f"{ca}: expected one coordinate block")
        c = coords[0]
        s, e, ref, alt = c.get("start"), c.get("end"), c.get("referenceAllele"), c.get("allele")
        if not (type(s) is int and type(e) is int and 0 <= s <= e and isinstance(ref, str)
                and isinstance(alt, str) and len(ref) == e - s and re.fullmatch(r"[ACGTN]*", ref + alt)):
            raise ClinGenError(f"{ca}: malformed coordinates {c}")
        if e > LENGTHS[build][chrom]:
            raise ClinGenError(f"{ca}: {build} chr{chrom} interval ends past the chromosome")
        here = [_parse_g(h) for h in hg if h.startswith(nc[0] + ":")]
        if not here or any(p is None for p in here):
            raise ClinGenError(f"{ca}: cannot check {build} HGVS {hg[0]} against its interval")
        for _, ps, pe, pref, palt, dup in here:
            if (ps, pe) != (s, e) or (pref is not None and pref != ref) \
                    or (palt is not None and palt != alt) or (dup and len(alt) != dup[1] - dup[0]):
                raise ClinGenError(f"{ca}: {build} HGVS {hg[0]} disagrees with interval [{s},{e}) {ref}>{alt}")
        out.append({"build": build, "chromosome": chrom, "accession": nc[0],
                    "start0": s, "end0": e, "ref": ref, "alt": alt, "hgvs": hg})
    return out


def _links(ca, ext, key, field):
    items = ext.get(key, [])
    if not isinstance(items, list) or not all(isinstance(x, dict) and type(x.get(field)) is int for x in items):
        raise ClinGenError(f"{ca}: malformed {key} links")
    return [x[field] for x in items]


def _describes(ca, requested_hgvs, genomic, all_hgvs):
    """Check the reply describes the requested allele. Returns True if the registry rewrote it."""
    req = _parse_g(requested_hgvs)
    if requested_hgvs in all_hgvs and (req is None or req[3] is None):
        return False                 # its own expression, with no stated reference to check
    if req is None:
        raise ClinGenError(f"{ca}: reply describes a different allele, or the registry rewrote "
                           f"{requested_hgvs}; only genomic NC_ expressions can be checked. "
                           "Query the genomic HGVS")
    acc, s1, e1, r1, a1, dup1 = req
    mine = [g for g in genomic if g["accession"] == acc]
    if len(mine) != 1:
        raise ClinGenError(f"{ca}: reply describes a different allele (nothing on {acc})")
    g = mine[0]
    lo = max(0, min(s1, g["start0"], dup1[0] if dup1 else s1) - 1)
    hi = max(e1, g["end0"]) + 1
    window = ref_bases(acc, lo, hi)
    if r1 is not None and window[s1 - lo:e1 - lo] != r1:
        raise ReferenceMismatch(f"{requested_hgvs}: states {r1}, but the reference there is "
                                f"{window[s1 - lo:e1 - lo]}")
    if window[g["start0"] - lo:g["end0"] - lo] != g["ref"]:
        raise ClinGenError(f"{ca}: registry reference allele does not match NCBI")
    if dup1:
        a1 = window[dup1[0] - lo:dup1[1] - lo]
    def apply(s, e, alt):
        return window[:s - lo] + alt + window[e - lo:]
    if apply(s1, e1, a1) != apply(g["start0"], g["end0"], g["alt"]):
        raise ClinGenError(f"{ca}: reply describes a different allele ({g['hgvs'][0]}, asked "
                           f"{requested_hgvs})")
    return requested_hgvs not in all_hgvs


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
    blank = bool(requested_hgvs) and ident == "_:CA"
    m = re.fullmatch(r"https?://reg\.genome\.network/allele/(CA[0-9]+)", ident) if isinstance(ident, str) else None
    if not (m or blank):
        raise ClinGenError(f"{url}: unexpected @id {ident!r}")
    ca = m.group(1) if m else "_:CA"
    if requested_ca and ca != requested_ca:
        raise ClinGenError(f"asked for {requested_ca}, got {ca}")
    if doc.get("type") != "nucleotide":
        raise ClinGenError(f"{ca}: type {doc.get('type')!r}, expected 'nucleotide'")
    all_hgvs = {}
    for kind in ("genomicAlleles", "transcriptAlleles"):
        items = doc.get(kind, [])
        if not isinstance(items, list):
            raise ClinGenError(f"{ca}: {kind} is not a list")
        for g in items:
            hg = g.get("hgvs") if isinstance(g, dict) else None
            if not isinstance(hg, list) or not hg or not all(isinstance(h, str) for h in hg):
                raise ClinGenError(f"{ca}: {kind} entry without an hgvs list")
            for h in hg:
                all_hgvs[h] = kind
    genomic = _check_genomic(ca, doc.get("genomicAlleles", []))
    if not any(g["build"] == "GRCh38" for g in genomic):
        raise ClinGenError(f"{ca}: no GRCh38 genomic allele in the reply")
    ext = doc.get("externalRecords", {})
    if not isinstance(ext, dict):
        raise ClinGenError(f"{ca}: externalRecords is not an object")
    rs = _links(ca, ext, "dbSNP", "rs")
    vcv = _links(ca, ext, "ClinVarVariations", "variationId")
    titles = doc.get("communityStandardTitle", [])
    if not isinstance(titles, list) or not all(isinstance(t, str) for t in titles):
        raise ClinGenError(f"{ca}: malformed communityStandardTitle")
    normalised = _describes(ca, requested_hgvs, genomic, all_hgvs) if requested_hgvs else False
    if blank:
        raise NotRegistered(f"{requested_hgvs}: valid, but no CA id is registered")
    return {"ca_id": ca, "genomic": genomic, "rsids": [f"rs{v}" for v in rs],
            "clinvar_variation_ids": vcv, "titles": titles,
            "requested_hgvs": requested_hgvs, "normalised": normalised}


def allele(ca_id=None, hgvs=None):
    """Look up one canonical nucleotide allele by CA id or by HGVS (exactly one of the two)."""
    if (ca_id is None) == (hgvs is None):
        raise ValueError("give exactly one of ca_id or hgvs")
    if ca_id is not None:
        if not isinstance(ca_id, str) or not CA_RE.fullmatch(ca_id):
            raise ValueError(f"expected a nucleotide id like 'CA000713', got {ca_id!r}")
        return _allele_reply(f"{REGISTRY}/allele/{ca_id}", requested_ca=ca_id)
    if not isinstance(hgvs, str) or hgvs != hgvs.strip() or not hgvs:
        raise ValueError(f"bad HGVS {hgvs!r}")
    q = urllib.parse.urlencode({"hgvs": hgvs})
    return _allele_reply(f"{REGISTRY}/allele?{q}", requested_hgvs=hgvs)


def join_key(rec, build="GRCh38"):
    """(CA id, CHROM, POS, REF, ALT): the key to join on. An rsID alone is not a key: one RefSNP
    record can carry several alternate alleles, each with its own CA id."""
    return (rec["ca_id"],) + vcf(rec, build)


def vcf(rec, build="GRCh38"):
    """CHROM, POS, REF, ALT for one build. Indels get the preceding (padding) base from NCBI.

    Not left-normalised: the registry places indels at their 3' (HGVS) position, while VCF
    tools left-align. Run `bcftools norm -f <reference>` before joining to a VCF.
    """
    mine = [g for g in rec["genomic"] if g["build"] == build]
    if len(mine) != 1:
        raise ClinGenError(f"{rec['ca_id']}: no single {build} allele")
    g = mine[0]
    if len(g["ref"]) == len(g["alt"]) == 1:
        return g["chromosome"], g["start0"] + 1, g["ref"], g["alt"]
    if g["start0"] == 0:
        raise ClinGenError(f"{rec['ca_id']}: indel at the first base needs a trailing pad")
    pad = ref_bases(g["accession"], g["start0"] - 1, g["start0"])
    return g["chromosome"], g["start0"], pad + g["ref"], pad + g["alt"]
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

def exactly(exc, fn, *a, **k):
    e = raises(exc, fn, *a, **k)
    if type(e) is not exc:
        fail(f"expected exactly {exc.__name__}, got {type(e).__name__}: {e}")
    return e

cache = os.path.join(os.getcwd(), "cache")
real_open = cg._open
today = datetime.date.today()

# ---- live: curation files ----
created, vrec = cg.curations("validity", cache)
dcreated, drec = cg.curations("dosage", cache)
for c in (created, dcreated):
    if datetime.date.fromisoformat(c) > today + datetime.timedelta(days=1):
        fail(f"FILE CREATED {c} is in the future")
if len(vrec) < 3000 or not {r["classification"] for r in vrec} <= cg.CLASSIFICATIONS:
    fail("validity file too small or unknown classifications")
_, cftr = cg.validity("HGNC:1884", cache)
want = [r for r in cftr if r["mondo_id"] == "MONDO:0009061"]
if not (len(want) == 1 and want[0]["classification"] == "Definitive" and want[0]["moi"] == "AR"
        and want[0]["disease_label"] == "cystic fibrosis"):
    fail(f"CFTR / cystic fibrosis curation not as expected: {want}")
ok(f"validity file of {created}: {len(vrec)} curations; CFTR-cystic fibrosis Definitive, AR")
_, d = cg.dosage("HGNC:1100", cache)
if not (d and d["gene_symbol"] == "BRCA1" and d["haplo_score"] == 3 and d["triplo_score"] == 0
        and d["report"] == "https://search.clinicalgenome.org/kb/gene-dosage/HGNC:1100"):
    fail(f"BRCA1 dosage not as expected: {d}")
ok("BRCA1 (HGNC:1100) dosage: haploinsufficiency score 3, triplosensitivity 0")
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
want = {"GRCh38": ("17", "NC_000017.11", 43094463, 43094464, "T", "", "NC_000017.11:g.43094464del"),
        "GRCh37": ("17", "NC_000017.10", 41246480, 41246481, "T", "", "NC_000017.10:g.41246481del")}
got = {g["build"]: (g["chromosome"], g["accession"], g["start0"], g["end0"], g["ref"], g["alt"], g["hgvs"][0])
       for g in a["genomic"]}
if got != want:
    fail(f"CA000713 alleles not as expected: {got}")
if a["rsids"] != ["rs80357796"] or a["clinvar_variation_ids"] != [54115]:
    fail(f"CA000713 links not as expected: {a['rsids']} {a['clinvar_variation_ids']}")
ok("CA000713: exact GRCh38 and GRCh37 accession, interval, alleles and HGVS; rs80357796; ClinVar 54115")
if cg.vcf(a) != ("17", 43094463, "CT", "C") or cg.vcf(a, "GRCh37") != ("17", 41246480, "CT", "C"):
    fail(f"VCF conversion wrong: {cg.vcf(a)} {cg.vcf(a, 'GRCh37')}")
ok("VCF: the deletion is anchored on the preceding base, 17:43094463 CT>C (GRCh38)")
b = cg.allele(hgvs="NC_000017.11:g.43094464del")
c = cg.allele(hgvs="NM_007294.4:c.1067del")
n = cg.allele(hgvs="NC_000017.11:g.43094464delT")
if not (b["ca_id"] == c["ca_id"] == n["ca_id"] == "CA000713" and not b["normalised"] and not c["normalised"]
        and n["normalised"]):
    fail("HGVS lookups did not all resolve to CA000713 with the right normalised flags")
ok("genomic, transcript and normalised HGVS all resolve to CA000713")
s = cg.allele(hgvs="NC_000017.11:g.43124026_43124027del")
if not (s["ca_id"] == "CA10590041" and s["normalised"]):
    fail(f"shifted deletion not resolved: {s['ca_id']}")
ok("a repeat-shifted deletion is accepted only after the reference proves it is the same allele")
exactly(cg.NotRegistered, cg.allele, hgvs="NC_000001.11:g.123456789T>C")
ok("a valid but unregistered allele raises NotRegistered (the registry's '_:CA')")
e = exactly(cg.InvalidInput, cg.allele, hgvs="NC_000001.11:g.123456789A>C")
if e.error_type != "IncorrectReferenceAllele":
    fail(f"wrong errorType {e.error_type}")
e = exactly(cg.InvalidInput, cg.allele, hgvs="garbage")
if e.error_type != "HgvsParsingError":
    fail(f"wrong errorType {e.error_type}")
ok("a wrong reference base and unparseable HGVS raise InvalidInput with the registry's errorType")
exactly(cg.NotFound, cg.allele, ca_id="CA999999999999")
ok("an unknown CA id raises NotFound")

# ---- stubbed: Allele Registry replies ----
_, raw713 = real_open(f"{cg.REGISTRY}/allele/CA000713", "application/json")
base = json.loads(raw713)

def stub_allele(status, doc, **kw):
    def fake(url, accept):
        if "efetch" in url:
            return real_open(url, accept)           # real reference bases
        body = doc if isinstance(doc, bytes) else json.dumps(doc).encode()
        if status == 200:
            return {}, body
        return urllib.error.HTTPError(url, status, "x", {}, io.BytesIO()), body
    cg._open = fake
    try:
        return cg.allele(**kw)
    finally:
        cg._open = real_open

def edited(fn):
    d = copy.deepcopy(base); fn(d); return d

def g38(d):
    return [g for g in d["genomicAlleles"] if g.get("referenceGenome") == "GRCh38"][0]

cases = [
    ("an SNV answered with the deletion at that position", base, dict(hgvs="NC_000017.11:g.43094464T>A")),
    ("c.1068del answered with the c.1067del record", base, dict(hgvs="NM_007294.4:c.1068del")),
    ("a reply for a different CA id", edited(lambda d: d.update({"@id": "http://reg.genome.network/allele/CA1"})), dict(ca_id="CA000713")),
    ("'_:CA' on a CA id lookup", {"@id": "_:CA", "type": "nucleotide"}, dict(ca_id="CA000713")),
    ("a body with only the matching @id", {"@id": "http://reg.genome.network/allele/CA000713"}, dict(ca_id="CA000713")),
    ("a GRCh38 allele on the GRCh37 accession", edited(lambda d: g38(d).update({"hgvs": ["NC_000017.10:g.43094464del"]})), dict(ca_id="CA000713")),
    ("a GRCh38 allele without a chromosome", edited(lambda d: g38(d).pop("chromosome")), dict(ca_id="CA000713")),
    ("negative coordinates", edited(lambda d: g38(d)["coordinates"][0].update({"start": -1, "end": -2})), dict(ca_id="CA000713")),
    ("dbSNP as an object", edited(lambda d: d["externalRecords"].update({"dbSNP": {"rs": 80357796}})), dict(ca_id="CA000713")),
    ("dbSNP as null", edited(lambda d: d["externalRecords"].update({"dbSNP": None})), dict(ca_id="CA000713")),
    ("a non-JSON 200", b"<html>busy</html>", dict(ca_id="CA000713")),
    ("an HGVS that disagrees with its interval",
     edited(lambda d: g38(d)["coordinates"][0].update({"start": 43094464, "end": 43094465})), dict(ca_id="CA000713")),
    ("an interval past the end of chr17",
     edited(lambda d: g38(d).update({"hgvs": ["NC_000017.11:g.83257442del"],
            "coordinates": [{"start": 83257441, "end": 83257442, "referenceAllele": "T", "allele": ""}]})), dict(ca_id="CA000713")),
]
for label, doc, kw in cases:
    exactly(cg.ClinGenError, stub_allele, 200, doc, **kw)
    ok(f"allele: {label} is refused")
exactly(cg.ClinGenError, stub_allele, 404, {"errorType": "NotFound", "description": "x"}, hgvs="NC_000017.11:g.43094464del")
ok("allele: a 404 on an HGVS lookup is a failure, not NotFound")
_, rawblank = real_open(f"{cg.REGISTRY}/allele?hgvs=NC_000001.11%3Ag.123456789T%3EC", "application/json")
blank = json.loads(rawblank)
if blank.get("@id") != "_:CA":
    fail("the chr1 control allele is now registered; pick another unregistered allele")
exactly(cg.ClinGenError, stub_allele, 200, blank, hgvs="NC_000017.11:g.43094464del")
ok("allele: a '_:CA' reply describing a different allele is a failure, not NotRegistered")
exactly(cg.ReferenceMismatch, stub_allele, 200, base, hgvs="NC_000017.11:g.43094464delA")
ok("allele: delA against a T is a reference mismatch, never 'normalised'")

# rsID joins: one rsID, two alternate alleles, two CA ids
def snv(ca, alt):
    d = copy.deepcopy(base)
    d["@id"] = f"http://reg.genome.network/allele/{ca}"
    d["genomicAlleles"] = [{"referenceGenome": "GRCh38", "chromosome": "17",
        "hgvs": [f"NC_000017.11:g.43094464T>{alt}"],
        "coordinates": [{"start": 43094463, "end": 43094464, "referenceAllele": "T", "allele": alt}]}]
    d["transcriptAlleles"] = []
    d["externalRecords"] = {"dbSNP": [{"rs": 999999999}]}
    return d
recs = [stub_allele(200, snv("CA1", "A"), ca_id="CA1"), stub_allele(200, snv("CA2", "G"), ca_id="CA2")]
by_rs = [r for r in recs if "rs999999999" in r["rsids"]]
by_key = [r for r in recs if "rs999999999" in r["rsids"] and cg.join_key(r)[1:] == ("17", 43094464, "T", "A")]
if len(by_rs) != 2 or [r["ca_id"] for r in by_key] != ["CA1"]:
    fail(f"rsID join: {len(by_rs)} by rsID, {[r['ca_id'] for r in by_key]} by key")
ok("one rsID with two alternate alleles: the rsID matches both, the join key picks CA1 only")

# ---- stubbed: curation files ----
with open(os.path.join(cache, "clingen_validity.csv"), "rb") as f:
    good = f.read()
with open(os.path.join(cache, "clingen_dosage.csv"), "rb") as f:
    goodd = f.read()
lines = good.decode().splitlines(keepends=True)
dlines = goodd.decode().splitlines(keepends=True)

def stub_curations(body, kind="validity"):
    cg._open = lambda url, accept: ({}, body)
    try:
        return cg.curations(kind, tempfile.mkdtemp())
    finally:
        cg._open = real_open

for label, body, kind in [
    ("changed title", "".join(lines).replace("CLINGEN GENE DISEASE VALIDITY CURATIONS", "CLINGEN CURATIONS", 1).encode(), "validity"),
    ("short row", "".join(lines).replace(',"General Gene Curation Expert Panel"', '', 1).encode(), "validity"),
    ("unknown classification", "".join(lines).replace('"Moderate"', '"Plausible"', 1).encode(), "validity"),
    ("changed header", "".join(lines).replace('"GCEP"', '"EXPERT PANEL"', 1).encode(), "validity"),
    ("truncated file", "".join(lines[:500]).encode(), "validity"),
    ("a repeated report", "".join(lines + lines[6:7]).encode(), "validity"),
    ("padded field", "".join(lines).replace('"cystic fibrosis"', '"cystic fibrosis "', 1).encode(), "validity"),
    ("a non-ASCII digit in an HGNC id", "".join(lines).replace('"HGNC:1884"', '"HGNC:188٤"', 1).encode(), "validity"),
    ("a date with trailing junk", "".join(lines).replace('2022-06-01T04:00:00.000Z', '2022-06-01T04:00:00.000Zjunk', 1).encode(), "validity"),
    ("an impossible date", "".join(lines).replace('2022-06-01T04:00:00.000Z', '2022-02-31T04:00:00.000Z', 1).encode(), "validity"),
    ("FILE CREATED in the future", "".join(lines).replace(f"FILE CREATED: {created}", "FILE CREATED: 2099-01-01", 1).encode(), "validity"),
    ("a dosage report URL for another gene", "".join(dlines).replace("gene-dosage/HGNC:1100", "gene-dosage/HGNC:1884", 1).encode(), "dosage"),
]:
    raises(cg.ClinGenError, stub_curations, body, kind)
    ok(f"curations: {label} is refused")
e = raises(cg.ClinGenError, stub_curations, b"<!doctype html><html><body>maintenance</body></html>")
if "HTML" not in str(e):
    fail(f"an HTML page should be reported as HTML, got: {e}")
ok("curations: an HTML page is refused as HTML")
cftr_row = [l for l in lines if '"HGNC:1884","cystic fibrosis"' in l][0]
second = cftr_row.replace("CGGV:assertion_", "CGGV:assertion_x", 1).replace('"Definitive"', '"Limited"', 1)
_, recs = stub_curations("".join(lines + [second]).encode())
if sum(1 for r in recs if r["hgnc_id"] == "HGNC:1884" and r["mondo_id"] == "MONDO:0009061") != 2:
    fail("two curations of the same gene, disease, mode and panel should both be kept")
ok("curations: two curations of one gene-disease pair with different reports are both kept")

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

- **Live curation files:** CFTR–cystic fibrosis is `Definitive`, `AR`; BRCA1 has
  haploinsufficiency score 3; an uncurated gene gives an empty result; the `FILE CREATED` date
  isn't in the future; a verified cache is reused without a request.
- **Live Allele Registry:**
  - CA000713's exact accession, interval, alleles and HGVS on both builds, its links, and its
    padded VCF form;
  - genomic, transcript, normalised and repeat-shifted HGVS lookups;
  - the registry's unregistered, bad-input and not-found answers.
- **Stubbed failures, each of which must be refused:**
  - an SNV answered with the deletion at the same position, and `c.1068del` answered with the
    `c.1067del` record;
  - the wrong CA id, `_:CA` on a CA lookup, and a body holding only the `@id`;
  - a GRCh38 allele on a GRCh37 accession, a missing chromosome, negative coordinates, a
    protein record, a record with no GRCh38 allele, an HGVS that disagrees with its interval,
    and an interval past the end of chr17;
  - a `_:CA` reply that describes a different allele, and `delA` stated against a T;
  - a malformed or null `dbSNP`, and a non-JSON 200;
  - a 404 on an HGVS lookup;
  - in the files: HTML, a changed title or header, a short row, an unknown classification, a
    truncated file, a repeated report, a padded field, a non-ASCII digit, a malformed or
    impossible date, a future `FILE CREATED`, and a dosage report URL for another gene;
  - a body shorter than its `Content-Length`;
  - a same-size corrupted cache, which must be fetched again.

  It also checks that two curations of one gene–disease pair with different reports are both
  kept, and that one rsID with two alternate alleles matches both while `join_key()` picks the
  right one.

## Sources

- ClinGen terms of use: https://clinicalgenome.org/docs/terms-of-use/
- Gene–disease validity: https://search.clinicalgenome.org/kb/gene-validity
- Dosage sensitivity: https://search.clinicalgenome.org/kb/gene-dosage
- Allele Registry: https://reg.clinicalgenome.org (API guide:
  https://reg.clinicalgenome.org/doc/AlleleRegistry_1.01.xx_api_v1.pdf)
- NCBI assembly reports for GRCh38.p14 and GRCh37.p13 (accessions per chromosome):
  https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/001/405/
- Rehm HL et al. ClinGen — the Clinical Genome Resource. N Engl J Med 2015. PMID:26014595
- Strande NT et al. Evaluating the clinical validity of gene-disease associations. Am J Hum
  Genet 2017. PMID:28552198
- Riggs ER et al. Technical standards for the interpretation and reporting of constitutional
  copy-number variants. Genet Med 2020. PMID:31690835
- Pawliczek P et al. ClinGen Allele Registry links information about genetic variants. Hum
  Mutat 2018. PMID:30311374
