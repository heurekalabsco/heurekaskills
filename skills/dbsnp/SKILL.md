---
name: dbsnp
description: Resolve dbSNP rsIDs through NCBI Variation Services — follow merges to the current RefSNP, read its GRCh38 and GRCh37 placements, and convert between SPDI, HGVS and VCF. A wrong reference allele is refused, never silently corrected. SPDI is 0-based; VCF is 1-based. Open, no key; NCBI asks for 1 request per second.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, human-genetics, variant-effect]
covers: [dbsnp, ncbi, rsid, refsnp, variation services, spdi, hgvs, vcf, variant normalization, merged rsid, withdrawn rsid, grch38, grch37, assembly, allele, reference allele, left alignment, canonical representative, indel, snv, hbb, sickle cell, rs334, cftr, f508del, rs113993960, refseq, coordinates, 0-based, 1-based]
papers: [PMID:11125122, PMID:31738401]
access: [open]
datasets: ["https://api.ncbi.nlm.nih.gov/variation/v0/refsnp/334", "https://api.ncbi.nlm.nih.gov/variation/v0/refsnp/34315575", "https://api.ncbi.nlm.nih.gov/variation/v0/refsnp/100", "https://api.ncbi.nlm.nih.gov/variation/v0/spdi/NC_000007.14:117559591:CTT:/canonical_representative", "https://api.ncbi.nlm.nih.gov/variation/v0/spdi/NC_000011.10:5227001:T:A/rsids", "https://api.ncbi.nlm.nih.gov/variation/v0/hgvs/NM_000518.5%3Ac.20A%3ET/contextuals", "https://api.ncbi.nlm.nih.gov/variation/v0/vcf/11/5227002/T/A/contextuals?assembly=GCF_000001405.40", "https://api.ncbi.nlm.nih.gov/variation/v0/spdi/NC_000007.14:117559590:TCTT:T/vcf_fields", "https://ftp.ncbi.nih.gov/snp/latest_release/release_notes.txt", "https://ftp.ncbi.nih.gov/snp/latest_release/VCF/GCF_000001405.40.gz.md5"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: dbSNP build 157 (release_notes.txt; 1,206,053,617 RefSNPs) through NCBI Variation Services v0 / Python 3.14.6 and 3.9.6 standard library only / macOS arm64, no API key
  executed: 4
  unverified: 0
---

# dbSNP — rsIDs, merges, placements and allele notation

dbSNP is NCBI's catalogue of short human variants. Each **RefSNP** has an rsID (rs334 is
the sickle-cell variant in *HBB*). Other databases and papers refer to variants by rsID,
so resolving an rsID correctly comes before almost every other variant lookup. dbSNP
build 157 holds 1,206,053,617 RefSNPs.

This skill uses NCBI **Variation Services**, the JSON API behind dbSNP. It covers the
four jobs that go wrong most often:

1. **Resolving an rsID that has moved.** Merged rsIDs still answer, but with a pointer
   rather than data. Withdrawn ones answer too, with no placement.
2. **Reading where a variant is** on GRCh38 or GRCh37, without mixing the two.
3. **Converting between notations** — SPDI (0-based), HGVS, and VCF (1-based) — and getting
   NCBI's canonical form of an indel.
4. **Matching an allele to its rsID** exactly, not just by position.

**What you need: nothing.** No account and no key. NCBI's API description asks for **at
most 1 request per second** to this service; the helper below waits between calls. That
description documents no API key for this service, so none is used. For more than about
100,000 rsIDs, NCBI points to the bulk files instead (see *Get the files*).

**Not for clinical decisions.** dbSNP records that a variant exists and where it is. It is
not a statement that a variant is harmful or harmless. For clinical classifications see
`clinvar`.

## Terms of use

dbSNP is NCBI data. NCBI's policy page says NCBI places no restrictions on the use or
distribution of the data it provides, though submitters may claim rights in what they
submitted (https://www.ncbi.nlm.nih.gov/home/about/policies/). The Variation Services API
description lists its licence as public domain and links to the same page. Cite dbSNP
(Sherry et al., *Nucleic Acids Res* 2001) and, if you use SPDI, Holmes et al.,
*Bioinformatics* 2020.

## Three things to get right

**1. An rsID is in one of five states.** A RefSNP record carries exactly one of these:

| Field in the reply | State | What to do |
|---|---|---|
| `primary_snapshot_data` | live | Read its placements and alleles |
| `merged_snapshot_data` | merged into another rsID | Follow `merged_into` to the current rsID and report both |
| `withdrawn_snapshot_data` | withdrawn | Report it as withdrawn; it has no placement |
| `nosnppos_snapshot_data` | no position | Report it; it has no placement |
| `unsupported_snapshot_data` | unsupported | Report it; it has no placement |

An rsID dbSNP has never issued gets HTTP 404 with the message `RefSNP not found`. A
**merged** rsID is not missing: rs34315575 was merged into rs334 in 2006, and asking for it
returns HTTP 200 with a pointer. Treating that as "not found" loses the variant.

**2. Coordinates and assemblies.** SPDI positions are **0-based interbase**: rs334's
GRCh38 SPDI is `NC_000011.10:5227001:T:A`, and the same variant in VCF is
`chr11 5227002 T A` (1-based). Placements are given per assembly: `NC_000011.10` is chr11
on GRCh38, `NC_000011.9` is chr11 on GRCh37, where rs334 sits at 5,248,232. Keep the
assembly with every coordinate; never compare positions across assemblies.

**3. Strand and allele order.** Chromosome placements are on the forward strand. *HBB*
lies on the reverse strand, so the same change is T>A on the chromosome and `c.20A>T` on
the transcript `NM_000518.5`. Both are correct; neither should be "fixed" to match the
other. The service never flips alleles for you, and neither does this helper.

## Setup

The helper is one Python file using only the standard library. It refuses to overwrite an
existing `dbsnp.py`.

```bash
(set -o noclobber; cat > dbsnp.py <<'EOF'
"""dbSNP through NCBI Variation Services (https://api.ncbi.nlm.nih.gov/variation/v0).

Standard library only. NCBI asks for at most 1 request per second to this
service; every call here waits for that, and retries 429/5xx and dropped reads.
"""
import http.client, json, re, socket, time, urllib.error, urllib.parse, urllib.request

BASE = "https://api.ncbi.nlm.nih.gov/variation/v0"
UA = "heurekaskills-dbsnp/1.0 (+https://heurekaskills.com/dbsnp/)"
ASSEMBLIES = {"GRCh38": "GCF_000001405.40", "GRCh37": "GCF_000001405.25"}
STATES = ("primary_snapshot_data", "merged_snapshot_data", "withdrawn_snapshot_data",
          "nosnppos_snapshot_data", "unsupported_snapshot_data")
RS_RE = re.compile(r"(?:rs)?([1-9][0-9]{0,11})", re.I)
SPDI_RE = re.compile(r"([A-Z]{2}_[0-9]+\.[0-9]+):([0-9]+):([ACGTN]*):([ACGTN]*)")


class DbsnpError(Exception):
    """The request failed or the reply was not what the API documents."""


class NotFound(DbsnpError):
    """The API's own not-found reply for exactly the id asked about."""


class RefMismatch(DbsnpError):
    """The reference allele you gave is not the reference sequence at that position."""


_last = [0.0]


def _get(path, tries=4):
    """GET BASE/path -> (status, parsed JSON). Raises DbsnpError on anything else."""
    url = BASE + "/" + path
    for attempt in range(tries):
        wait = 1.05 - (time.monotonic() - _last[0])
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.monotonic()
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                status, ctype, body = r.status, r.headers.get("Content-Type", ""), r.read()
        except urllib.error.HTTPError as e:
            status, ctype = e.code, e.headers.get("Content-Type", "") if e.headers else ""
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
        except (OSError, http.client.HTTPException, socket.timeout) as e:
            if attempt + 1 < tries:
                time.sleep(2 ** attempt)
                continue
            raise DbsnpError(f"{url}: {e}") from None
        if status == 429 or (status >= 500 and status != 500):
            if attempt + 1 < tries:
                time.sleep(2 ** attempt)
                continue
        if not ctype.lower().startswith("application/json"):
            raise DbsnpError(f"{url}: HTTP {status}, {ctype or 'no content type'}, not JSON")
        try:
            data = json.loads(body.decode("utf-8-sig"))
        except (UnicodeDecodeError, ValueError):
            raise DbsnpError(f"{url}: HTTP {status}, body is not valid JSON") from None
        if not isinstance(data, dict):
            raise DbsnpError(f"{url}: reply is not a JSON object")
        return status, data
    raise DbsnpError(f"{url}: gave up after {tries} tries (HTTP {status})")


def _error_message(status, data, url):
    err = data.get("error")
    if not isinstance(err, dict) or not isinstance(err.get("message"), str):
        raise DbsnpError(f"{url}: HTTP {status} with no error object")
    return err["message"]


def _data(status, data, path):
    if status != 200:
        raise DbsnpError(f"{path}: HTTP {status}: {_error_message(status, data, path)}")
    d = data.get("data")
    if not isinstance(d, dict):
        raise DbsnpError(f"{path}: 200 without a 'data' object")
    return d


def rs_number(rsid):
    m = RS_RE.fullmatch(str(rsid).strip()) if isinstance(rsid, (str, int)) else None
    if not m or str(rsid) != str(rsid).strip():
        raise ValueError(f"not an rsID: {rsid!r}")
    return m.group(1)


def refsnp(rsid):
    """The raw RefSNP record. NotFound only for the API's 'RefSNP not found' reply."""
    n = rs_number(rsid)
    status, data = _get(f"refsnp/{n}")
    if status == 404 and _error_message(status, data, n) == "RefSNP not found":
        raise NotFound(f"rs{n}: RefSNP not found")
    if status != 200:
        raise DbsnpError(f"rs{n}: HTTP {status}: {_error_message(status, data, n)}")
    if str(data.get("refsnp_id")) != n:
        raise DbsnpError(f"asked for rs{n}, got refsnp_id {data.get('refsnp_id')!r}")
    present = [k for k in STATES if k in data]
    if len(present) != 1 or not isinstance(data[present[0]], dict):
        raise DbsnpError(f"rs{n}: expected exactly one snapshot, found {present}")
    return data


def resolve(rsid, max_hops=10):
    """Follow merges to the current RefSNP.

    Returns {'requested', 'current', 'chain', 'status', 'record'}; status is
    'live', 'withdrawn', 'nosnppos' or 'unsupported'. A merged rsID is never
    reported as not found: the chain says where it went.
    """
    n = rs_number(rsid)
    chain, seen = [f"rs{n}"], {n}
    rec = refsnp(n)
    for _ in range(max_hops):
        if "merged_snapshot_data" not in rec:
            break
        into = rec["merged_snapshot_data"].get("merged_into")
        if not isinstance(into, list) or len(into) != 1 or not RS_RE.fullmatch(str(into[0])):
            raise DbsnpError(f"rs{rec['refsnp_id']}: merged_into is {into!r}, expected one rsID")
        nxt = str(into[0])
        if nxt in seen:
            raise DbsnpError(f"merge cycle: {' -> '.join(chain)} -> rs{nxt}")
        seen.add(nxt)
        chain.append(f"rs{nxt}")
        rec = refsnp(nxt)
    else:
        raise DbsnpError(f"more than {max_hops} merges from rs{n}")
    status = {"primary_snapshot_data": "live", "withdrawn_snapshot_data": "withdrawn",
              "nosnppos_snapshot_data": "nosnppos", "unsupported_snapshot_data": "unsupported"}
    state = next(status[k] for k in status if k in rec)
    return {"requested": f"rs{n}", "current": chain[-1], "chain": chain, "status": state, "record": rec}


def placement(record, assembly="GRCh38"):
    """The chromosome placement of a live RefSNP on GRCh38 or GRCh37.

    Returns {'assembly', 'seq_id', 'position0', 'position1', 'ref', 'alts', 'spdis'}.
    position0 is SPDI's 0-based interbase start; position1 = position0 + 1, the
    1-based coordinate of the first deleted base (VCF's POS for an SNV).
    """
    if assembly not in ASSEMBLIES:
        raise ValueError(f"assembly must be one of {sorted(ASSEMBLIES)}")
    snap = record.get("primary_snapshot_data")
    if not isinstance(snap, dict):
        raise DbsnpError(f"rs{record.get('refsnp_id')} is not live; resolve() it first")
    acc = ASSEMBLIES[assembly]
    hits = []
    for pl in snap.get("placements_with_allele", []):
        annot = pl.get("placement_annot") or {}
        traits = annot.get("seq_id_traits_by_assembly") or []
        if annot.get("seq_type") == "refseq_chromosome" and any(
                t.get("assembly_accession") == acc and t.get("is_chromosome") for t in traits):
            hits.append(pl)
    if not hits:
        raise NotFound(f"rs{record['refsnp_id']} has no {assembly} chromosome placement")
    if len(hits) != 1:
        raise DbsnpError(f"rs{record['refsnp_id']}: {len(hits)} {assembly} chromosome placements")
    spdis = []
    for a in hits[0].get("alleles", []):
        s = (a.get("allele") or {}).get("spdi")
        if not isinstance(s, dict) or not {"seq_id", "position", "deleted_sequence", "inserted_sequence"} <= s.keys():
            raise DbsnpError(f"rs{record['refsnp_id']}: malformed allele {a!r}")
        if s["seq_id"] != hits[0]["seq_id"]:
            raise DbsnpError(f"allele on {s['seq_id']}, placement on {hits[0]['seq_id']}")
        spdis.append(s)
    if not spdis or len({(s["position"], s["deleted_sequence"]) for s in spdis}) != 1:
        raise DbsnpError(f"rs{record['refsnp_id']}: alleles do not share one reference span")
    ref = spdis[0]["deleted_sequence"]
    alts = [s["inserted_sequence"] for s in spdis if s["inserted_sequence"] != ref]
    p0 = spdis[0]["position"]
    return {"assembly": assembly, "seq_id": hits[0]["seq_id"], "position0": p0, "position1": p0 + 1,
            "ref": ref, "alts": alts, "spdis": [spdi_str(s) for s in spdis if s["inserted_sequence"] != ref]}


def spdi_str(s):
    return f"{s['seq_id']}:{s['position']}:{s['deleted_sequence']}:{s['inserted_sequence']}"


def _check_spdi(spdi):
    m = SPDI_RE.fullmatch(spdi) if isinstance(spdi, str) else None
    if not m:
        raise ValueError(f"not an SPDI on a RefSeq accession: {spdi!r}")
    return m


def canonical(spdi):
    """NCBI's canonical (fully justified) form of an SPDI allele.

    The service answers a wrong asserted reference with HTTP 200, a warning, and
    a silently 'corrected' allele; that is raised here as RefMismatch.
    """
    m = _check_spdi(spdi)
    path = "spdi/" + urllib.parse.quote(spdi, safe=":") + "/canonical_representative"
    d = _data(*_get(path), path)
    if d.get("warnings"):
        msgs = "; ".join(str(w.get("message")) for w in d["warnings"] if isinstance(w, dict))
        if "not equal to variant's asserted reference" in msgs:
            raise RefMismatch(f"{spdi}: {msgs}")
        raise DbsnpError(f"{spdi}: {msgs}")
    if d.get("seq_id") != m.group(1):
        raise DbsnpError(f"asked about {m.group(1)}, got {d.get('seq_id')!r}")
    return spdi_str(d)


def rsids_for(spdi):
    """rsIDs whose allele matches this SPDI exactly. [] only for the documented no-match reply."""
    _check_spdi(spdi)
    path = "spdi/" + urllib.parse.quote(spdi, safe=":") + "/rsids"
    status, data = _get(path)
    if status == 404 and _error_message(status, data, path) == f"SPDI '{spdi}' does not match any RSID":
        return []
    rs = _data(status, data, path).get("rsids")
    if not isinstance(rs, list) or not all(isinstance(x, int) and x > 0 for x in rs):
        raise DbsnpError(f"{spdi}: malformed rsids {rs!r}")
    return [f"rs{x}" for x in rs]


def from_hgvs(hgvs):
    """HGVS -> SPDI allele(s) on the HGVS's own sequence. A wrong reference raises RefMismatch."""
    path = "hgvs/" + urllib.parse.quote(hgvs, safe="") + "/contextuals"
    status, data = _get(path)
    if status == 400:
        msg = _error_message(status, data, path)
        if "does not agree with the actual reference sequence" in msg:
            raise RefMismatch(f"{hgvs}: {msg}")
        raise DbsnpError(f"{hgvs}: {msg}")
    d = _data(status, data, path)
    if d.get("input_hgvs_validity") != "valid":
        raise DbsnpError(f"{hgvs}: input_hgvs_validity {d.get('input_hgvs_validity')!r}")
    sp = d.get("spdis")
    if not isinstance(sp, list) or not sp:
        raise DbsnpError(f"{hgvs}: no SPDI in reply")
    return [spdi_str(s) for s in sp]


def from_vcf(chrom, pos, ref, alt, assembly="GRCh38"):
    """A VCF record (1-based POS) -> SPDI. A wrong REF raises RefMismatch."""
    if assembly not in ASSEMBLIES:
        raise ValueError(f"assembly must be one of {sorted(ASSEMBLIES)}")
    if not (isinstance(pos, int) and pos > 0) or not re.fullmatch(r"[ACGTN]+", ref) or not re.fullmatch(r"[ACGTN]+", alt):
        raise ValueError("pos must be a positive int and ref/alt plain bases")
    path = f"vcf/{urllib.parse.quote(str(chrom), safe='')}/{pos}/{ref}/{alt}/contextuals?assembly={ASSEMBLIES[assembly]}"
    status, data = _get(path)
    if status != 200:
        msg = _error_message(status, data, path)
        if "not equal to variant's asserted reference" in msg:
            raise RefMismatch(f"{chrom}:{pos}:{ref}:{alt} on {assembly}: {msg}")
        raise DbsnpError(f"{chrom}:{pos}:{ref}:{alt}: HTTP {status}: {msg}")
    sp = _data(status, data, path).get("spdis")
    if not isinstance(sp, list) or len(sp) != 1:
        raise DbsnpError(f"expected one SPDI, got {sp!r}")
    return spdi_str(sp[0])


def to_vcf(spdi):
    """SPDI -> VCF fields (1-based, anchored and left-aligned for indels)."""
    _check_spdi(spdi)
    path = "spdi/" + urllib.parse.quote(spdi, safe=":") + "/vcf_fields"
    d = _data(*_get(path), path)
    if not {"chrom", "pos", "ref", "alt"} <= d.keys():
        raise DbsnpError(f"{spdi}: incomplete vcf_fields {d!r}")
    return {k: d[k] for k in ("chrom", "pos", "ref", "alt")}
EOF
) && python3 -c "import dbsnp; print('dbsnp.py ready')"
```

What the helper treats as a failure rather than an answer:

- **Anything that isn't a JSON object** — an HTML page, an empty body, a non-JSON content
  type — raises `DbsnpError`. A byte-order mark is tolerated.
- **A wrong reference allele** raises `RefMismatch`. The canonical-form endpoint answers a
  wrong reference with **HTTP 200**, a warning, and a "corrected" allele whose inserted
  sequence can equal the reference. Ignoring the warning turns your variant into "no
  change". The VCF endpoint answers the same mistake with HTTP 500 and the HGVS endpoint
  with HTTP 400; both become `RefMismatch` too.
- **A reply for a different id** than the one asked, or a record with no snapshot or two,
  raises `DbsnpError`.
- **`NotFound`** is raised only for the service's own not-found reply for that exact id.
  `rsids_for()` returns `[]` only for its documented "does not match any RSID" reply.
- **Rate limits and dropped connections** are retried with backoff; HTTP 500 is not,
  because the service uses it for bad input.

## Resolve an rsID and read its placement

```python
import dbsnp

r = dbsnp.resolve("rs34315575")          # a merged rsID
print(r["chain"], r["status"])
for asm in ("GRCh38", "GRCh37"):
    p = dbsnp.placement(r["record"], asm)
    print(asm, p["seq_id"], "1-based", p["position1"], "ref", p["ref"], "alts", p["alts"])
print(dbsnp.resolve(100)["status"])     # a withdrawn rsID
try:
    dbsnp.refsnp(1)
except dbsnp.NotFound as e:
    print("not found:", e)
```

On 2026-12-14 this printed:

```text
['rs34315575', 'rs334'] live
GRCh38 NC_000011.10 1-based 5227002 ref T alts ['A', 'C', 'G']
GRCh37 NC_000011.9 1-based 5248232 ref T alts ['A', 'C', 'G']
withdrawn
not found: rs1: RefSNP not found
```

rs334 lists three alternate alleles. dbSNP clusters every observed change at a position
under one rsID, so an rsID alone does not say which base changed. When the allele matters,
carry the SPDI or VCF allele alongside the rsID.

## Convert between SPDI, HGVS and VCF

```python
import dbsnp

# The CFTR F508del deletion, written as "delete CTT at 117559591".
print(dbsnp.canonical("NC_000007.14:117559591:CTT:"))
print(dbsnp.rsids_for("NC_000007.14:117559590:TCTT:T"))
print(dbsnp.to_vcf("NC_000007.14:117559590:TCTT:T"))

# Sickle cell, from the transcript HGVS and from a GRCh38 VCF line.
print(dbsnp.from_hgvs("NM_000518.5:c.20A>T"))
print(dbsnp.from_vcf("11", 5227002, "T", "A", "GRCh38"))
print(dbsnp.rsids_for("NC_000011.10:5227001:T:A"), dbsnp.rsids_for("NC_000011.10:5227003:A:C"))

# A wrong reference allele is refused, not corrected.
try:
    dbsnp.canonical("NC_000011.10:5227001:A:T")
except dbsnp.RefMismatch as e:
    print("refused:", str(e)[:60], "...")
```

On 2026-12-14 this printed:

```text
NC_000007.14:117559590:TCTT:T
['rs113993960']
{'chrom': 'NC_000007.14', 'pos': 117559590, 'ref': 'ATCT', 'alt': 'A'}
['NM_000518.5:69:A:T']
NC_000011.10:5227001:T:A
['rs334'] []
refused: NC_000011.10:5227001:A:T: Disambiguation exception: The refe ...
```

What these show:

- **Canonical form spans the whole repeat.** Deleting CTT from `...TCTTCTT...` can be
  written at several positions. NCBI's canonical representative covers the full ambiguous
  region (`TCTT` → `T` starting at 117559590), so any of the equivalent spellings
  canonicalises to the same string. Compare variants by their canonical SPDI, not by
  position.
- **VCF is anchored and left-aligned.** The same deletion in VCF is `117559590 ATCT A`: a
  different position and different bases, because VCF needs a padding base and shifts
  indels left. Convert rather than reformat by hand.
- **rsID matching is allele-specific.** `rsids_for()` matched T>A at rs334's position but
  nothing for an unrelated change two bases away. It also matches nothing for an allele
  dbSNP hasn't seen at a known position, such as C>G at rs7412.
- **VCF chromosome names.** `from_vcf()` accepts `11` or `chr11` with an assembly name;
  `to_vcf()` returns the RefSeq accession, which is what dbSNP's own VCF files use.

## Get the files

For more than about 100,000 rsIDs, use the bulk release rather than the API. Sizes and
dates checked on 2026-12-14:

| File | Assembly | Size | Last modified |
|---|---|---|---|
| `VCF/GCF_000001405.40.gz` (+ `.tbi`, `.md5`) | GRCh38.p14 | 29.6 GB | 2025-01-16 |
| `VCF/GCF_000001405.25.gz` (+ `.tbi`, `.md5`) | GRCh37.p13 | 28.2 GB | 2025-01-16 |
| `JSON/` | both | per-chromosome RefSNP JSON, same structure as the API | |
| `release_notes.txt` | — | build number and counts | |

All are under https://ftp.ncbi.nih.gov/snp/latest_release/. The VCFs name chromosomes by
RefSeq accession (`NC_000011.10`), not `chr11`. Check each download against its `.md5`
file; the GRCh38 VCF's published md5 was `6a6f313e92a39c337571174dad12cfe1`. With the
`.tbi` index, tools such as `tabix` or `pysam` can read one region of the remote file
without downloading all 29.6 GB.

## Joining to other skills

- **`clinvar`** — classifications for a variant. ClinVar records carry the rsID; join on
  rsID and allele, not rsID alone.
- **`gnomad`** — population frequencies. gnomAD uses 1-based `chrom-pos-ref-alt` on
  GRCh38 (v4) or GRCh37 (v2); convert with `from_vcf()`/`to_vcf()` and keep the assembly.
- **`ensembl`** — VEP consequences. VEP accepts HGVS, SPDI and rsIDs; give it the current
  rsID from `resolve()`, not a merged one.
- **`gwas-catalog`** — associations reported by rsID. Resolve each rsID first; older
  studies cite rsIDs that have since been merged.
- **`gpn-star`** — model scores by GRCh38 position; rs334 is the same locus as its
  chr11:5,227,002 example.

## Try it

**Data.** The live Variation Services API (anonymous, open to commercial use under NCBI's
policy) and dbSNP's `release_notes.txt`. About 20 requests, paced at one per second, so
the block takes around 25 seconds. Python 3 standard library only. It writes its own copy
of the helper into a new temporary directory and checks both live answers and stubbed
failures.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > dbsnp.py <<'EOF'
"""dbSNP through NCBI Variation Services (https://api.ncbi.nlm.nih.gov/variation/v0).

Standard library only. NCBI asks for at most 1 request per second to this
service; every call here waits for that, and retries 429/5xx and dropped reads.
"""
import http.client, json, re, socket, time, urllib.error, urllib.parse, urllib.request

BASE = "https://api.ncbi.nlm.nih.gov/variation/v0"
UA = "heurekaskills-dbsnp/1.0 (+https://heurekaskills.com/dbsnp/)"
ASSEMBLIES = {"GRCh38": "GCF_000001405.40", "GRCh37": "GCF_000001405.25"}
STATES = ("primary_snapshot_data", "merged_snapshot_data", "withdrawn_snapshot_data",
          "nosnppos_snapshot_data", "unsupported_snapshot_data")
RS_RE = re.compile(r"(?:rs)?([1-9][0-9]{0,11})", re.I)
SPDI_RE = re.compile(r"([A-Z]{2}_[0-9]+\.[0-9]+):([0-9]+):([ACGTN]*):([ACGTN]*)")


class DbsnpError(Exception):
    """The request failed or the reply was not what the API documents."""


class NotFound(DbsnpError):
    """The API's own not-found reply for exactly the id asked about."""


class RefMismatch(DbsnpError):
    """The reference allele you gave is not the reference sequence at that position."""


_last = [0.0]


def _get(path, tries=4):
    """GET BASE/path -> (status, parsed JSON). Raises DbsnpError on anything else."""
    url = BASE + "/" + path
    for attempt in range(tries):
        wait = 1.05 - (time.monotonic() - _last[0])
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.monotonic()
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                status, ctype, body = r.status, r.headers.get("Content-Type", ""), r.read()
        except urllib.error.HTTPError as e:
            status, ctype = e.code, e.headers.get("Content-Type", "") if e.headers else ""
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
        except (OSError, http.client.HTTPException, socket.timeout) as e:
            if attempt + 1 < tries:
                time.sleep(2 ** attempt)
                continue
            raise DbsnpError(f"{url}: {e}") from None
        if status == 429 or (status >= 500 and status != 500):
            if attempt + 1 < tries:
                time.sleep(2 ** attempt)
                continue
        if not ctype.lower().startswith("application/json"):
            raise DbsnpError(f"{url}: HTTP {status}, {ctype or 'no content type'}, not JSON")
        try:
            data = json.loads(body.decode("utf-8-sig"))
        except (UnicodeDecodeError, ValueError):
            raise DbsnpError(f"{url}: HTTP {status}, body is not valid JSON") from None
        if not isinstance(data, dict):
            raise DbsnpError(f"{url}: reply is not a JSON object")
        return status, data
    raise DbsnpError(f"{url}: gave up after {tries} tries (HTTP {status})")


def _error_message(status, data, url):
    err = data.get("error")
    if not isinstance(err, dict) or not isinstance(err.get("message"), str):
        raise DbsnpError(f"{url}: HTTP {status} with no error object")
    return err["message"]


def _data(status, data, path):
    if status != 200:
        raise DbsnpError(f"{path}: HTTP {status}: {_error_message(status, data, path)}")
    d = data.get("data")
    if not isinstance(d, dict):
        raise DbsnpError(f"{path}: 200 without a 'data' object")
    return d


def rs_number(rsid):
    m = RS_RE.fullmatch(str(rsid).strip()) if isinstance(rsid, (str, int)) else None
    if not m or str(rsid) != str(rsid).strip():
        raise ValueError(f"not an rsID: {rsid!r}")
    return m.group(1)


def refsnp(rsid):
    """The raw RefSNP record. NotFound only for the API's 'RefSNP not found' reply."""
    n = rs_number(rsid)
    status, data = _get(f"refsnp/{n}")
    if status == 404 and _error_message(status, data, n) == "RefSNP not found":
        raise NotFound(f"rs{n}: RefSNP not found")
    if status != 200:
        raise DbsnpError(f"rs{n}: HTTP {status}: {_error_message(status, data, n)}")
    if str(data.get("refsnp_id")) != n:
        raise DbsnpError(f"asked for rs{n}, got refsnp_id {data.get('refsnp_id')!r}")
    present = [k for k in STATES if k in data]
    if len(present) != 1 or not isinstance(data[present[0]], dict):
        raise DbsnpError(f"rs{n}: expected exactly one snapshot, found {present}")
    return data


def resolve(rsid, max_hops=10):
    """Follow merges to the current RefSNP.

    Returns {'requested', 'current', 'chain', 'status', 'record'}; status is
    'live', 'withdrawn', 'nosnppos' or 'unsupported'. A merged rsID is never
    reported as not found: the chain says where it went.
    """
    n = rs_number(rsid)
    chain, seen = [f"rs{n}"], {n}
    rec = refsnp(n)
    for _ in range(max_hops):
        if "merged_snapshot_data" not in rec:
            break
        into = rec["merged_snapshot_data"].get("merged_into")
        if not isinstance(into, list) or len(into) != 1 or not RS_RE.fullmatch(str(into[0])):
            raise DbsnpError(f"rs{rec['refsnp_id']}: merged_into is {into!r}, expected one rsID")
        nxt = str(into[0])
        if nxt in seen:
            raise DbsnpError(f"merge cycle: {' -> '.join(chain)} -> rs{nxt}")
        seen.add(nxt)
        chain.append(f"rs{nxt}")
        rec = refsnp(nxt)
    else:
        raise DbsnpError(f"more than {max_hops} merges from rs{n}")
    status = {"primary_snapshot_data": "live", "withdrawn_snapshot_data": "withdrawn",
              "nosnppos_snapshot_data": "nosnppos", "unsupported_snapshot_data": "unsupported"}
    state = next(status[k] for k in status if k in rec)
    return {"requested": f"rs{n}", "current": chain[-1], "chain": chain, "status": state, "record": rec}


def placement(record, assembly="GRCh38"):
    """The chromosome placement of a live RefSNP on GRCh38 or GRCh37.

    Returns {'assembly', 'seq_id', 'position0', 'position1', 'ref', 'alts', 'spdis'}.
    position0 is SPDI's 0-based interbase start; position1 = position0 + 1, the
    1-based coordinate of the first deleted base (VCF's POS for an SNV).
    """
    if assembly not in ASSEMBLIES:
        raise ValueError(f"assembly must be one of {sorted(ASSEMBLIES)}")
    snap = record.get("primary_snapshot_data")
    if not isinstance(snap, dict):
        raise DbsnpError(f"rs{record.get('refsnp_id')} is not live; resolve() it first")
    acc = ASSEMBLIES[assembly]
    hits = []
    for pl in snap.get("placements_with_allele", []):
        annot = pl.get("placement_annot") or {}
        traits = annot.get("seq_id_traits_by_assembly") or []
        if annot.get("seq_type") == "refseq_chromosome" and any(
                t.get("assembly_accession") == acc and t.get("is_chromosome") for t in traits):
            hits.append(pl)
    if not hits:
        raise NotFound(f"rs{record['refsnp_id']} has no {assembly} chromosome placement")
    if len(hits) != 1:
        raise DbsnpError(f"rs{record['refsnp_id']}: {len(hits)} {assembly} chromosome placements")
    spdis = []
    for a in hits[0].get("alleles", []):
        s = (a.get("allele") or {}).get("spdi")
        if not isinstance(s, dict) or not {"seq_id", "position", "deleted_sequence", "inserted_sequence"} <= s.keys():
            raise DbsnpError(f"rs{record['refsnp_id']}: malformed allele {a!r}")
        if s["seq_id"] != hits[0]["seq_id"]:
            raise DbsnpError(f"allele on {s['seq_id']}, placement on {hits[0]['seq_id']}")
        spdis.append(s)
    if not spdis or len({(s["position"], s["deleted_sequence"]) for s in spdis}) != 1:
        raise DbsnpError(f"rs{record['refsnp_id']}: alleles do not share one reference span")
    ref = spdis[0]["deleted_sequence"]
    alts = [s["inserted_sequence"] for s in spdis if s["inserted_sequence"] != ref]
    p0 = spdis[0]["position"]
    return {"assembly": assembly, "seq_id": hits[0]["seq_id"], "position0": p0, "position1": p0 + 1,
            "ref": ref, "alts": alts, "spdis": [spdi_str(s) for s in spdis if s["inserted_sequence"] != ref]}


def spdi_str(s):
    return f"{s['seq_id']}:{s['position']}:{s['deleted_sequence']}:{s['inserted_sequence']}"


def _check_spdi(spdi):
    m = SPDI_RE.fullmatch(spdi) if isinstance(spdi, str) else None
    if not m:
        raise ValueError(f"not an SPDI on a RefSeq accession: {spdi!r}")
    return m


def canonical(spdi):
    """NCBI's canonical (fully justified) form of an SPDI allele.

    The service answers a wrong asserted reference with HTTP 200, a warning, and
    a silently 'corrected' allele; that is raised here as RefMismatch.
    """
    m = _check_spdi(spdi)
    path = "spdi/" + urllib.parse.quote(spdi, safe=":") + "/canonical_representative"
    d = _data(*_get(path), path)
    if d.get("warnings"):
        msgs = "; ".join(str(w.get("message")) for w in d["warnings"] if isinstance(w, dict))
        if "not equal to variant's asserted reference" in msgs:
            raise RefMismatch(f"{spdi}: {msgs}")
        raise DbsnpError(f"{spdi}: {msgs}")
    if d.get("seq_id") != m.group(1):
        raise DbsnpError(f"asked about {m.group(1)}, got {d.get('seq_id')!r}")
    return spdi_str(d)


def rsids_for(spdi):
    """rsIDs whose allele matches this SPDI exactly. [] only for the documented no-match reply."""
    _check_spdi(spdi)
    path = "spdi/" + urllib.parse.quote(spdi, safe=":") + "/rsids"
    status, data = _get(path)
    if status == 404 and _error_message(status, data, path) == f"SPDI '{spdi}' does not match any RSID":
        return []
    rs = _data(status, data, path).get("rsids")
    if not isinstance(rs, list) or not all(isinstance(x, int) and x > 0 for x in rs):
        raise DbsnpError(f"{spdi}: malformed rsids {rs!r}")
    return [f"rs{x}" for x in rs]


def from_hgvs(hgvs):
    """HGVS -> SPDI allele(s) on the HGVS's own sequence. A wrong reference raises RefMismatch."""
    path = "hgvs/" + urllib.parse.quote(hgvs, safe="") + "/contextuals"
    status, data = _get(path)
    if status == 400:
        msg = _error_message(status, data, path)
        if "does not agree with the actual reference sequence" in msg:
            raise RefMismatch(f"{hgvs}: {msg}")
        raise DbsnpError(f"{hgvs}: {msg}")
    d = _data(status, data, path)
    if d.get("input_hgvs_validity") != "valid":
        raise DbsnpError(f"{hgvs}: input_hgvs_validity {d.get('input_hgvs_validity')!r}")
    sp = d.get("spdis")
    if not isinstance(sp, list) or not sp:
        raise DbsnpError(f"{hgvs}: no SPDI in reply")
    return [spdi_str(s) for s in sp]


def from_vcf(chrom, pos, ref, alt, assembly="GRCh38"):
    """A VCF record (1-based POS) -> SPDI. A wrong REF raises RefMismatch."""
    if assembly not in ASSEMBLIES:
        raise ValueError(f"assembly must be one of {sorted(ASSEMBLIES)}")
    if not (isinstance(pos, int) and pos > 0) or not re.fullmatch(r"[ACGTN]+", ref) or not re.fullmatch(r"[ACGTN]+", alt):
        raise ValueError("pos must be a positive int and ref/alt plain bases")
    path = f"vcf/{urllib.parse.quote(str(chrom), safe='')}/{pos}/{ref}/{alt}/contextuals?assembly={ASSEMBLIES[assembly]}"
    status, data = _get(path)
    if status != 200:
        msg = _error_message(status, data, path)
        if "not equal to variant's asserted reference" in msg:
            raise RefMismatch(f"{chrom}:{pos}:{ref}:{alt} on {assembly}: {msg}")
        raise DbsnpError(f"{chrom}:{pos}:{ref}:{alt}: HTTP {status}: {msg}")
    sp = _data(status, data, path).get("spdis")
    if not isinstance(sp, list) or len(sp) != 1:
        raise DbsnpError(f"expected one SPDI, got {sp!r}")
    return spdi_str(sp[0])


def to_vcf(spdi):
    """SPDI -> VCF fields (1-based, anchored and left-aligned for indels)."""
    _check_spdi(spdi)
    path = "spdi/" + urllib.parse.quote(spdi, safe=":") + "/vcf_fields"
    d = _data(*_get(path), path)
    if not {"chrom", "pos", "ref", "alt"} <= d.keys():
        raise DbsnpError(f"{spdi}: incomplete vcf_fields {d!r}")
    return {k: d[k] for k in ("chrom", "pos", "ref", "alt")}
EOF
cat > check.py <<'PY'
import io, json, urllib.error, urllib.request
import dbsnp as d

def raises(exc, f, *a):
    try:
        f(*a)
    except exc:
        return True
    except Exception as e:
        raise SystemExit(f"expected {exc.__name__}, got {type(e).__name__}: {e}")
    raise SystemExit(f"expected {exc.__name__}, got no error")

def check(ok, what):
    if not ok:
        raise SystemExit("FAILED: " + what)
    print("ok  ", what)

# --- live ---------------------------------------------------------------
with urllib.request.urlopen("https://ftp.ncbi.nih.gov/snp/latest_release/release_notes.txt", timeout=60) as r:
    first = r.read(200).decode().splitlines()[0]
check(first.startswith("dbSNP build "), f"release notes name the build ({first})")

r = d.resolve("rs34315575")
check(r["chain"] == ["rs34315575", "rs334"] and r["status"] == "live", "merged rs34315575 resolves to live rs334")
p = d.placement(r["record"], "GRCh38")
check((p["seq_id"], p["position0"], p["position1"], p["ref"]) == ("NC_000011.10", 5227001, 5227002, "T"), "rs334 on GRCh38: NC_000011.10, 0-based 5227001, 1-based 5227002, ref T")
check(set(p["alts"]) == {"A", "C", "G"}, "rs334 alternate alleles A, C, G")
p37 = d.placement(r["record"], "GRCh37")
check((p37["seq_id"], p37["position1"], p37["ref"]) == ("NC_000011.9", 5248232, "T"), "rs334 on GRCh37: NC_000011.9 5248232")
check(d.resolve(100)["status"] == "withdrawn", "rs100 is withdrawn")
check(raises(d.NotFound, d.refsnp, 1), "rs1 is the API's 'RefSNP not found'")
check(d.canonical("NC_000007.14:117559591:CTT:") == "NC_000007.14:117559590:TCTT:T", "F508del canonical form spans the repeat")
check(d.rsids_for("NC_000007.14:117559590:TCTT:T") == ["rs113993960"], "F508del allele -> rs113993960")
check(d.to_vcf("NC_000007.14:117559590:TCTT:T") == {"chrom": "NC_000007.14", "pos": 117559590, "ref": "ATCT", "alt": "A"}, "F508del VCF is anchored and left-aligned")
check(raises(d.RefMismatch, d.canonical, "NC_000011.10:5227001:A:T"), "wrong reference refused by canonical() (HTTP 200 + warning)")
check(d.rsids_for("NC_000011.10:5227001:T:A") == ["rs334"], "T>A at rs334's position -> rs334")
check(d.rsids_for("NC_000011.10:5227003:A:C") == [], "unseen allele -> documented no-match, []")
check(d.from_hgvs("NM_000518.5:c.20A>T") == ["NM_000518.5:69:A:T"], "transcript HGVS c.20A>T -> NM_000518.5:69:A:T")
check(raises(d.RefMismatch, d.from_hgvs, "NM_000518.5:c.20G>T"), "wrong HGVS reference refused (HTTP 400)")
check(d.from_vcf("11", 5227002, "T", "A", "GRCh38") == "NC_000011.10:5227001:T:A", "GRCh38 VCF -> SPDI")
check(d.from_vcf("chr11", 5248232, "T", "A", "GRCh37") == "NC_000011.9:5248231:T:A", "GRCh37 VCF -> SPDI")
check(raises(d.RefMismatch, d.from_vcf, "11", 5227002, "A", "T"), "wrong VCF REF refused (HTTP 500)")

# --- stubbed replies: each must fail the documented way --------------------
real = d._get
def stub(*replies):
    it = iter(replies)
    d._get = lambda path, tries=4: next(it)
live = lambda sid, extra=None: {"refsnp_id": sid, "primary_snapshot_data": {}, **(extra or {})}
merged = lambda sid, into: {"refsnp_id": sid, "merged_snapshot_data": {"merged_into": into}}

stub((200, live("999")));                          check(raises(d.DbsnpError, d.refsnp, 334), "reply for another rsID refused")
stub((200, {"refsnp_id": "334"}));                 check(raises(d.DbsnpError, d.refsnp, 334), "record with no snapshot refused")
stub((200, live("334", {"withdrawn_snapshot_data": {}}))); check(raises(d.DbsnpError, d.refsnp, 334), "record with two snapshots refused")
stub((404, {"error": {"code": 404, "message": "Service unavailable"}}))
try:
    d.refsnp(334); raise SystemExit("FAILED: no error")
except d.NotFound:
    raise SystemExit("FAILED: another 404 read as NotFound")
except d.DbsnpError:
    print("ok   a different 404 is a failure, not NotFound")
stub((200, merged("10", ["11"])), (200, merged("11", ["10"]))); check(raises(d.DbsnpError, d.resolve, 10), "merge cycle refused")
stub((200, merged("10", ["11", "12"])));           check(raises(d.DbsnpError, d.resolve, 10), "merge into two rsIDs refused")
stub((404, {"error": {"code": 404, "message": "SPDI 'NC_000011.10:5227001:T:A' does not match any RSIDs today"}}))
check(raises(d.DbsnpError, d.rsids_for, "NC_000011.10:5227001:T:A"), "a no-match message that isn't the documented one is a failure")
stub((200, {"data": {"seq_id": "NC_000011.10", "position": 5227001, "deleted_sequence": "T", "inserted_sequence": "A", "warnings": [{"reason": "Other", "message": "something else"}]}}))
check(raises(d.DbsnpError, d.canonical, "NC_000011.10:5227001:T:A"), "any canonical() warning is a failure")
stub((200, {"data": {"seq_id": "NC_000011.9", "position": 5227001, "deleted_sequence": "T", "inserted_sequence": "A"}}))
check(raises(d.DbsnpError, d.canonical, "NC_000011.10:5227001:T:A"), "canonical form on another sequence refused")
stub((200, {"data": {"spdis": [{"seq_id": "NM_000518.5", "position": 69, "deleted_sequence": "A", "inserted_sequence": "T"}], "input_hgvs_validity": "invalid"}}))
check(raises(d.DbsnpError, d.from_hgvs, "NM_000518.5:c.20A>T"), "HGVS marked invalid at HTTP 200 refused")
pl = lambda pos2: {"primary_snapshot_data": {"placements_with_allele": [{"seq_id": "NC_000011.10", "placement_annot": {
    "seq_type": "refseq_chromosome", "seq_id_traits_by_assembly": [{"assembly_accession": "GCF_000001405.40", "is_chromosome": True}]},
    "alleles": [{"allele": {"spdi": {"seq_id": "NC_000011.10", "position": 5227001, "deleted_sequence": "T", "inserted_sequence": "T"}}},
                {"allele": {"spdi": {"seq_id": "NC_000011.10", "position": pos2, "deleted_sequence": "T", "inserted_sequence": "A"}}}]}]}, "refsnp_id": "334"}
check(d.placement(pl(5227001), "GRCh38")["alts"] == ["A"], "a well-formed stub placement reads")
check(raises(d.DbsnpError, d.placement, pl(5227005), "GRCh38"), "alleles on different spans refused")
d._get = real

class Resp(io.BytesIO):
    def __init__(self, body, ctype, status=200):
        super().__init__(body); self.status = status; self.headers = {"Content-Type": ctype}
    def __enter__(self): return self
    def __exit__(self, *a): pass
real_open = urllib.request.urlopen
def serve(body, ctype):
    urllib.request.urlopen = lambda req, timeout=60: Resp(body, ctype)
serve(b"<html>maintenance</html>", "text/html"); check(raises(d.DbsnpError, d._get, "refsnp/334"), "an HTML page is a failure")
serve(b'{"refsnp_id": "334"}', "text/html");  check(raises(d.DbsnpError, d._get, "refsnp/334"), "JSON served as text/html is a failure")
serve(b"[1, 2]", "application/json");            check(raises(d.DbsnpError, d._get, "refsnp/334"), "a JSON list is a failure")
serve(b"", "application/json");                  check(raises(d.DbsnpError, d._get, "refsnp/334"), "an empty body is a failure")
serve("﻿{\"a\": 1}".encode(), "application/json; charset=utf-8")
check(d._get("refsnp/334") == (200, {"a": 1}), "a byte-order mark is tolerated")
urllib.request.urlopen = real_open

check(raises(ValueError, d.rs_number, "rs334\n") and raises(ValueError, d.rs_number, "rs0"), "malformed rsIDs refused before any request")
check(raises(ValueError, d.placement, {"primary_snapshot_data": {}}, "hg38"), "unknown assembly name refused")
print("all checks passed")
PY
python3 -B check.py
```

## Sources

- NCBI Variation Services API description (OpenAPI), https://api.ncbi.nlm.nih.gov/variation/v0/var_service.yaml — endpoints, the 1 request/second limit, public-domain licence.
- NCBI website and data usage policies, https://www.ncbi.nlm.nih.gov/home/about/policies/.
- dbSNP build 157 release notes, https://ftp.ncbi.nih.gov/snp/latest_release/release_notes.txt.
- Sherry ST et al. dbSNP: the NCBI database of genetic variation. *Nucleic Acids Res* 2001;29:308–311. PMID:11125122.
- Holmes JB et al. SPDI: data model for variants and applications at NCBI. *Bioinformatics* 2020;36:1902–1907. PMID:31738401.
