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
datasets: ["https://api.ncbi.nlm.nih.gov/variation/v0/refsnp/34315575", "https://api.ncbi.nlm.nih.gov/variation/v0/spdi/NC_000007.14:117559590:TCTT:T/rsids", "https://api.ncbi.nlm.nih.gov/variation/v0/hgvs/NM_000518.5%3Ac.20A%3ET/contextuals", "https://api.ncbi.nlm.nih.gov/variation/v0/vcf/11/5248232/T/A/contextuals?assembly=GCF_000001405.25", "https://ftp.ncbi.nih.gov/snp/latest_release/release_notes.txt"]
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
distribution of the data it provides, including commercial use, **but submitters may claim
patent, copyright or other rights in what they submitted**, so NCBI's policy alone does not
guarantee that every record is free of third-party rights
(https://www.ncbi.nlm.nih.gov/home/about/policies/). The Variation Services API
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
assembly with every coordinate; never compare positions across assemblies. The helper
identifies the assembly by the chromosome's RefSeq accession *with its version* (taken from
NCBI's GRCh38.p14 and GRCh37.p13 assembly reports), so a placement annotated for any GRCh38
patch counts, and a GRCh37 accession in a GRCh38 answer is refused.

For a substitution or deletion, `position1` is the first deleted base. A **pure insertion**
deletes nothing (`NC_000011.10:100::G` inserts G after base 100), so `position1` is the base
after which the insertion goes (100) and `kind` is `insertion`. Its VCF form needs that base
as padding: `POS=100 REF=<base 100> ALT=<base 100>G`; `to_vcf()` returns it. An insertion
before the very first base (SPDI position 0) has no base before it: `kind` is
`insertion_at_start`, `position1` is 1, and VCF writes it at `POS=1` with the first base
as padding on the right (`REF=<base 1> ALT=<inserted><base 1>`).

**3. Strand and allele order.** Chromosome placements are on the forward strand. *HBB*
lies on the reverse strand, so the same change is T>A on the chromosome and `c.20A>T` on
the transcript `NM_000518.5`. Both are correct. The one place the service changes strand
is `canonical()` on a transcript allele: `NM_000518.5:69:A:T` canonicalises to the
chromosome allele `NC_000011.10:5227001:T:A`, reverse-complemented. Every other call keeps
the sequence you gave, and the helper never flips an allele itself. Compare alleles only
on the same sequence.

## Setup

The helper is one Python file using only the standard library. It refuses to overwrite an
existing `dbsnp.py`.

```bash
(set -o noclobber; cat > dbsnp.py <<'EOF'
"""dbSNP through NCBI Variation Services (https://api.ncbi.nlm.nih.gov/variation/v0).

Standard library only. NCBI asks for at most 1 request per second to this
service; every call here waits for that, honours Retry-After, and retries
429, transient 5xx and dropped reads.
"""
import email.utils, http.client, json, re, socket, time, urllib.error, urllib.parse, urllib.request

BASE = "https://api.ncbi.nlm.nih.gov/variation/v0"
UA = "heurekaskills-dbsnp/1.1 (+https://heurekaskills.com/dbsnp/)"
ASSEMBLY_ACC = {"GRCh38": "GCF_000001405.40", "GRCh37": "GCF_000001405.25"}
# RefSeq chromosome accessions (assembly reports GCF_000001405.40 and .25). A sequence
# accession with its version identifies the assembly whatever patch annotated it.
CHROMS = {
    "GRCh38": {"1": "NC_000001.11", "2": "NC_000002.12", "3": "NC_000003.12", "4": "NC_000004.12",
               "5": "NC_000005.10", "6": "NC_000006.12", "7": "NC_000007.14", "8": "NC_000008.11",
               "9": "NC_000009.12", "10": "NC_000010.11", "11": "NC_000011.10", "12": "NC_000012.12",
               "13": "NC_000013.11", "14": "NC_000014.9", "15": "NC_000015.10", "16": "NC_000016.10",
               "17": "NC_000017.11", "18": "NC_000018.10", "19": "NC_000019.10", "20": "NC_000020.11",
               "21": "NC_000021.9", "22": "NC_000022.11", "X": "NC_000023.11", "Y": "NC_000024.10",
               "MT": "NC_012920.1"},
    "GRCh37": {"1": "NC_000001.10", "2": "NC_000002.11", "3": "NC_000003.11", "4": "NC_000004.11",
               "5": "NC_000005.9", "6": "NC_000006.11", "7": "NC_000007.13", "8": "NC_000008.10",
               "9": "NC_000009.11", "10": "NC_000010.10", "11": "NC_000011.9", "12": "NC_000012.11",
               "13": "NC_000013.10", "14": "NC_000014.8", "15": "NC_000015.9", "16": "NC_000016.9",
               "17": "NC_000017.10", "18": "NC_000018.9", "19": "NC_000019.9", "20": "NC_000020.10",
               "21": "NC_000021.8", "22": "NC_000022.10", "X": "NC_000023.10", "Y": "NC_000024.9",
               "MT": "NC_012920.1"},
}
STATES = ("primary_snapshot_data", "merged_snapshot_data", "withdrawn_snapshot_data",
          "nosnppos_snapshot_data", "unsupported_snapshot_data")
RS_RE = re.compile(r"(?:rs)?([1-9][0-9]{0,11})", re.I)
# SPDI: sequence:position:deletion:insertion. The deletion may be bases or a length.
SPDI_RE = re.compile(r"([A-Z]{2}_[0-9]+\.[0-9]+):([0-9]+):([ACGTN]*|[0-9]+):([ACGTN]*)")


class DbsnpError(Exception):
    """The request failed or the reply was not what the API documents."""


class NotFound(DbsnpError):
    """The API's own not-found reply for exactly the id asked about."""


class MergeTargetMissing(DbsnpError):
    """The rsID exists and was merged, but the rsID it was merged into is not found."""
    def __init__(self, msg, chain):
        super().__init__(msg)
        self.chain = chain


class RefMismatch(DbsnpError):
    """The reference allele you gave is not the reference sequence at that position."""


_last = [0.0]


def _retry_after(headers, attempt):
    v = headers.get("Retry-After") if headers is not None else None
    if v:
        v = v.strip()
        if v.isdigit():
            return min(int(v), 120)
        try:
            when = email.utils.parsedate_to_datetime(v).timestamp()
            return max(0.0, min(when - time.time(), 120))
        except (TypeError, ValueError):
            pass
    return 2 ** attempt


def _get(path, tries=4):
    """GET BASE/path -> (status, parsed JSON object). Raises DbsnpError on anything else.

    A 5xx is retried unless its JSON error says the input was bad ('Error while
    processing ...'), which is how the VCF endpoint reports a wrong reference.
    """
    url = BASE + "/" + path
    status = None
    for attempt in range(tries):
        wait = 1.05 - (time.monotonic() - _last[0])
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.monotonic()
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
        headers = None
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                status, headers, body = r.status, r.headers, r.read()
        except urllib.error.HTTPError as e:
            status, headers = e.code, e.headers
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
        except (OSError, http.client.HTTPException, socket.timeout) as e:
            if attempt + 1 < tries:
                time.sleep(2 ** attempt)
                continue
            raise DbsnpError(f"{url}: {e}") from None
        ctype = (headers.get("Content-Type", "") if headers else "") or ""
        data = None
        if ctype.lower().startswith("application/json"):
            try:
                data = json.loads(body.decode("utf-8-sig"))
            except (UnicodeDecodeError, ValueError):
                data = None
        input_error = (status >= 500 and isinstance(data, dict) and isinstance(data.get("error"), dict)
                       and str(data["error"].get("message", "")).startswith("Error while processing"))
        if (status == 429 or status >= 500) and not input_error and attempt + 1 < tries:
            time.sleep(_retry_after(headers, attempt))
            continue
        if not isinstance(data, dict):  # also covers HTML, empty bodies and non-JSON content types
            raise DbsnpError(f"{url}: HTTP {status}, {ctype or 'no content type'}, not a JSON object")
        return status, data
    raise DbsnpError(f"{url}: gave up after {tries} tries (HTTP {status})")


def _error_message(status, data, where):
    err = data.get("error")
    if not isinstance(err, dict) or not isinstance(err.get("message"), str):
        raise DbsnpError(f"{where}: HTTP {status} with no error object")
    return err["message"]


def _data(status, data, where):
    if status != 200:
        raise DbsnpError(f"{where}: HTTP {status}: {_error_message(status, data, where)}")
    d = data.get("data")
    if not isinstance(d, dict):
        raise DbsnpError(f"{where}: 200 without a 'data' object")
    return d


def rs_number(rsid):
    if isinstance(rsid, bool) or not isinstance(rsid, (str, int)):
        raise ValueError(f"not an rsID: {rsid!r}")
    m = RS_RE.fullmatch(str(rsid))
    if not m:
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
    if present[0] == "primary_snapshot_data":
        pl = data["primary_snapshot_data"].get("placements_with_allele")
        if not isinstance(pl, list) or not pl:
            raise DbsnpError(f"rs{n}: live record with no placements")
    return data


def resolve(rsid, max_hops=20):
    """Follow merges to the current RefSNP.

    Returns {'requested', 'current', 'chain', 'status', 'record'}; status is
    'live', 'withdrawn', 'nosnppos' or 'unsupported'. A merged rsID is never
    reported as not found: the chain says where it went. max_hops is the number
    of merges allowed (1 = a single merge to a live record is fine).
    """
    n = rs_number(rsid)
    chain, seen = [f"rs{n}"], {n}
    rec = refsnp(n)
    hops = 0
    while "merged_snapshot_data" in rec:
        into = rec["merged_snapshot_data"].get("merged_into")
        if not isinstance(into, list) or len(into) != 1 or not RS_RE.fullmatch(str(into[0])):
            raise DbsnpError(f"rs{rec['refsnp_id']}: merged_into is {into!r}, expected one rsID")
        nxt = str(into[0])
        if nxt in seen:
            raise DbsnpError(f"merge cycle: {' -> '.join(chain)} -> rs{nxt}")
        if hops == max_hops:
            raise DbsnpError(f"more than {max_hops} merges from rs{n}: {' -> '.join(chain)}")
        hops += 1
        seen.add(nxt)
        chain.append(f"rs{nxt}")
        try:
            rec = refsnp(nxt)
        except NotFound:
            raise MergeTargetMissing(f"{' -> '.join(chain)}: the merge target is not found", chain) from None
    status = {"primary_snapshot_data": "live", "withdrawn_snapshot_data": "withdrawn",
              "nosnppos_snapshot_data": "nosnppos", "unsupported_snapshot_data": "unsupported"}
    state = next(status[k] for k in status if k in rec)
    return {"requested": f"rs{n}", "current": chain[-1], "chain": chain, "status": state, "record": rec}


def assembly_of(seq_id):
    """'GRCh38', 'GRCh37', 'both' (chrMT) or None for a RefSeq sequence accession."""
    hits = [a for a, c in CHROMS.items() if seq_id in c.values()]
    return "both" if len(hits) == 2 else (hits[0] if hits else None)


def placement(record, assembly="GRCh38"):
    """The chromosome placement of a live RefSNP on GRCh38 or GRCh37.

    Returns {'assembly', 'seq_id', 'position0', 'position1', 'kind', 'ref', 'alts', 'spdis'}.
    position0 is SPDI's 0-based interbase start. position1 is 1-based: the first
    deleted base for substitutions and deletions ('kind' == 'span'); for a pure
    insertion ('insertion') the base after which the new bases go; and for an
    insertion before the first base of the sequence ('insertion_at_start', SPDI
    position 0) there is no preceding base, so position1 is 1, the base the
    insertion precedes (VCF writes it at POS=1 with that base as right padding).
    """
    if assembly not in CHROMS:
        raise ValueError(f"assembly must be one of {sorted(CHROMS)}")
    snap = record.get("primary_snapshot_data")
    if not isinstance(snap, dict):
        raise DbsnpError(f"rs{record.get('refsnp_id')} is not live; resolve() it first")
    pls = snap.get("placements_with_allele")
    if not isinstance(pls, list) or not pls:
        raise DbsnpError(f"rs{record.get('refsnp_id')}: live record with no placements")
    wanted = set(CHROMS[assembly].values())
    # The chromosome accession and version identify the placement; placement_annot is not needed.
    hits = [pl for pl in pls if isinstance(pl, dict) and pl.get("seq_id") in wanted]
    if not hits:
        if any(not isinstance(pl, dict) or not pl.get("seq_id") or not isinstance(pl.get("placement_annot"), dict)
               for pl in pls):
            raise DbsnpError(f"rs{record['refsnp_id']}: malformed placement, cannot tell whether it is on {assembly}")
        raise NotFound(f"rs{record['refsnp_id']} has no {assembly} chromosome placement")
    if len(hits) != 1:
        raise DbsnpError(f"rs{record['refsnp_id']}: {len(hits)} {assembly} chromosome placements")
    spdis = []
    for a in hits[0].get("alleles") or []:
        s = (a.get("allele") or {}).get("spdi") if isinstance(a, dict) else None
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
    if ref != "":
        kind, p1 = "span", p0 + 1
    elif p0 == 0:
        kind, p1 = "insertion_at_start", 1
    else:
        kind, p1 = "insertion", p0
    return {"assembly": assembly, "seq_id": hits[0]["seq_id"], "position0": p0,
            "position1": p1, "kind": kind,
            "ref": ref, "alts": alts,
            "spdis": [spdi_str(s) for s in spdis if s["inserted_sequence"] != ref]}


def spdi_str(s):
    return f"{s['seq_id']}:{s['position']}:{s['deleted_sequence']}:{s['inserted_sequence']}"


def _check_spdi(spdi):
    m = SPDI_RE.fullmatch(spdi) if isinstance(spdi, str) else None
    if not m:
        raise ValueError(f"not an SPDI on a RefSeq accession: {spdi!r}")
    return m


def _spdi_path(spdi, endpoint):
    return "spdi/" + urllib.parse.quote(spdi, safe=":") + "/" + endpoint


def canonical(spdi):
    """NCBI's canonical (fully justified) form of an SPDI allele.

    For a chromosome allele the result stays on that chromosome. A transcript or
    RefSeqGene allele (NM_, NG_) is mapped to the chromosome, on the forward
    strand: NM_000518.5:69:A:T becomes NC_000011.10:5227001:T:A.
    A wrong asserted reference comes back as HTTP 200 with a warning and a
    'corrected' allele; that is raised as RefMismatch.
    """
    m = _check_spdi(spdi)
    path = _spdi_path(spdi, "canonical_representative")
    d = _data(*_get(path), path)
    if d.get("warnings"):
        msgs = "; ".join(str(w.get("message")) for w in d["warnings"] if isinstance(w, dict))
        if "not equal to variant's asserted reference" in msgs:
            raise RefMismatch(f"{spdi}: {msgs}")
        raise DbsnpError(f"{spdi}: {msgs}")
    if not {"seq_id", "position", "deleted_sequence", "inserted_sequence"} <= d.keys():
        raise DbsnpError(f"{spdi}: incomplete canonical form {d!r}")
    if m.group(1).startswith("NC_") and d["seq_id"] != m.group(1):
        raise DbsnpError(f"asked about {m.group(1)}, got {d['seq_id']!r}")
    if not str(d["seq_id"]).startswith("NC_"):
        raise DbsnpError(f"{spdi}: canonical form on {d['seq_id']!r}, not a chromosome")
    return spdi_str(d)


def rsids_for(spdi):
    """rsIDs whose allele matches this SPDI exactly.

    [] only for the documented reply: HTTP 404 "SPDI '<spdi>' does not match any RSID".
    """
    _check_spdi(spdi)
    path = _spdi_path(spdi, "rsids")
    status, data = _get(path)
    if status == 404 and _error_message(status, data, path) == f"SPDI '{spdi}' does not match any RSID":
        return []
    rs = _data(status, data, path).get("rsids")
    ok = isinstance(rs, list) and rs and all(
        (isinstance(x, int) and not isinstance(x, bool) and x > 0) or (isinstance(x, str) and x.isdigit() and x != "0")
        for x in rs)
    if not ok:
        raise DbsnpError(f"{spdi}: malformed or empty rsids {rs!r} in a 200 reply")
    return [f"rs{int(x)}" for x in rs]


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
    acc = hgvs.split(":", 1)[0]
    if any(not isinstance(s, dict) or s.get("seq_id") != acc for s in sp):
        raise DbsnpError(f"{hgvs}: reply on a different sequence {sp!r}")
    return [spdi_str(s) for s in sp]


def from_vcf(chrom, pos, ref, alt, assembly="GRCh38"):
    """A VCF record (1-based POS; ALT may be comma-separated) -> one SPDI per ALT, in order.

    A wrong REF raises RefMismatch. The reply must be on that assembly's
    chromosome: a GRCh37 accession for a GRCh38 request is refused.
    """
    if assembly not in CHROMS:
        raise ValueError(f"assembly must be one of {sorted(CHROMS)}")
    c = str(chrom)
    c = c[3:] if c.lower().startswith("chr") else c
    c = "MT" if c in ("M", "MT") else c.upper() if c in ("x", "y") else c
    if c not in CHROMS[assembly]:
        raise ValueError(f"unknown chromosome {chrom!r}")
    alts = alt.split(",")
    if not (isinstance(pos, int) and not isinstance(pos, bool) and pos > 0) or not re.fullmatch(r"[ACGTN]+", ref) \
            or not all(re.fullmatch(r"[ACGTN]+", a) for a in alts):
        raise ValueError("pos must be a positive int and REF/ALT plain bases (ALT may be comma-separated)")
    path = f"vcf/{c}/{pos}/{ref}/{','.join(alts)}/contextuals?assembly={ASSEMBLY_ACC[assembly]}"
    status, data = _get(path)
    if status != 200:
        msg = _error_message(status, data, path)
        if "not equal to variant's asserted reference" in msg:
            raise RefMismatch(f"{chrom}:{pos}:{ref}:{alt} on {assembly}: {msg}")
        raise DbsnpError(f"{chrom}:{pos}:{ref}:{alt}: HTTP {status}: {msg}")
    sp = _data(status, data, path).get("spdis")
    if not isinstance(sp, list) or len(sp) != len(alts):
        raise DbsnpError(f"expected {len(alts)} SPDI(s), got {sp!r}")
    out = []
    for s in sp:
        if not isinstance(s, dict) or s.get("seq_id") != CHROMS[assembly][c]:
            raise DbsnpError(f"reply on {s.get('seq_id') if isinstance(s, dict) else s!r}, "
                             f"expected {assembly} chr{c} {CHROMS[assembly][c]}")
        out.append(spdi_str(s))
    return out


def to_vcf(spdi):
    """SPDI -> VCF fields (1-based; indels get a padding base and are left-aligned)."""
    _check_spdi(spdi)
    path = _spdi_path(spdi, "vcf_fields")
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
print(dbsnp.from_vcf("chr11", 5227002, "T", "A,C,G", "GRCh38"))
print(dbsnp.canonical("NM_000518.5:69:A:T"))

# Allele-specific: rs7412's C>T matches; C>G at the same position does not.
print(dbsnp.rsids_for("NC_000019.10:44908821:C:T"), dbsnp.rsids_for("NC_000019.10:44908821:C:G"))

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
['NC_000011.10:5227001:T:A', 'NC_000011.10:5227001:T:C', 'NC_000011.10:5227001:T:G']
NC_000011.10:5227001:T:A
['rs7412'] []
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
- **rsID matching is allele-specific.** `rsids_for()` matches C>T at chr19:44,908,822
  (rs7412) but returns `[]` for C>G at the same position, an allele dbSNP has not seen.
- **VCF rows.** `from_vcf()` accepts `11` or `chr11` with an assembly name, splits a
  multi-allelic ALT (`A,C,G`) into one SPDI per allele in order, and refuses a reply on
  the other assembly's chromosome. `to_vcf()` returns the RefSeq accession, which is what
  dbSNP's own VCF files use.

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

**Data.** The live Variation Services API and dbSNP's `release_notes.txt`, both anonymous.
NCBI places no restrictions on use, including commercial use, though submitters may claim
rights in their records (see *Terms of use*). About 20 requests, paced at one per second,
so the block takes around 25 seconds. `datasets:` declares only five of these URLs, so the
registry's nightly link check stays near NCBI's one-request-per-second limit. Python 3 standard library only. It writes its own copy
of the helper into a new temporary directory and checks both live answers and stubbed
failures.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > dbsnp.py <<'EOF'
"""dbSNP through NCBI Variation Services (https://api.ncbi.nlm.nih.gov/variation/v0).

Standard library only. NCBI asks for at most 1 request per second to this
service; every call here waits for that, honours Retry-After, and retries
429, transient 5xx and dropped reads.
"""
import email.utils, http.client, json, re, socket, time, urllib.error, urllib.parse, urllib.request

BASE = "https://api.ncbi.nlm.nih.gov/variation/v0"
UA = "heurekaskills-dbsnp/1.1 (+https://heurekaskills.com/dbsnp/)"
ASSEMBLY_ACC = {"GRCh38": "GCF_000001405.40", "GRCh37": "GCF_000001405.25"}
# RefSeq chromosome accessions (assembly reports GCF_000001405.40 and .25). A sequence
# accession with its version identifies the assembly whatever patch annotated it.
CHROMS = {
    "GRCh38": {"1": "NC_000001.11", "2": "NC_000002.12", "3": "NC_000003.12", "4": "NC_000004.12",
               "5": "NC_000005.10", "6": "NC_000006.12", "7": "NC_000007.14", "8": "NC_000008.11",
               "9": "NC_000009.12", "10": "NC_000010.11", "11": "NC_000011.10", "12": "NC_000012.12",
               "13": "NC_000013.11", "14": "NC_000014.9", "15": "NC_000015.10", "16": "NC_000016.10",
               "17": "NC_000017.11", "18": "NC_000018.10", "19": "NC_000019.10", "20": "NC_000020.11",
               "21": "NC_000021.9", "22": "NC_000022.11", "X": "NC_000023.11", "Y": "NC_000024.10",
               "MT": "NC_012920.1"},
    "GRCh37": {"1": "NC_000001.10", "2": "NC_000002.11", "3": "NC_000003.11", "4": "NC_000004.11",
               "5": "NC_000005.9", "6": "NC_000006.11", "7": "NC_000007.13", "8": "NC_000008.10",
               "9": "NC_000009.11", "10": "NC_000010.10", "11": "NC_000011.9", "12": "NC_000012.11",
               "13": "NC_000013.10", "14": "NC_000014.8", "15": "NC_000015.9", "16": "NC_000016.9",
               "17": "NC_000017.10", "18": "NC_000018.9", "19": "NC_000019.9", "20": "NC_000020.10",
               "21": "NC_000021.8", "22": "NC_000022.10", "X": "NC_000023.10", "Y": "NC_000024.9",
               "MT": "NC_012920.1"},
}
STATES = ("primary_snapshot_data", "merged_snapshot_data", "withdrawn_snapshot_data",
          "nosnppos_snapshot_data", "unsupported_snapshot_data")
RS_RE = re.compile(r"(?:rs)?([1-9][0-9]{0,11})", re.I)
# SPDI: sequence:position:deletion:insertion. The deletion may be bases or a length.
SPDI_RE = re.compile(r"([A-Z]{2}_[0-9]+\.[0-9]+):([0-9]+):([ACGTN]*|[0-9]+):([ACGTN]*)")


class DbsnpError(Exception):
    """The request failed or the reply was not what the API documents."""


class NotFound(DbsnpError):
    """The API's own not-found reply for exactly the id asked about."""


class MergeTargetMissing(DbsnpError):
    """The rsID exists and was merged, but the rsID it was merged into is not found."""
    def __init__(self, msg, chain):
        super().__init__(msg)
        self.chain = chain


class RefMismatch(DbsnpError):
    """The reference allele you gave is not the reference sequence at that position."""


_last = [0.0]


def _retry_after(headers, attempt):
    v = headers.get("Retry-After") if headers is not None else None
    if v:
        v = v.strip()
        if v.isdigit():
            return min(int(v), 120)
        try:
            when = email.utils.parsedate_to_datetime(v).timestamp()
            return max(0.0, min(when - time.time(), 120))
        except (TypeError, ValueError):
            pass
    return 2 ** attempt


def _get(path, tries=4):
    """GET BASE/path -> (status, parsed JSON object). Raises DbsnpError on anything else.

    A 5xx is retried unless its JSON error says the input was bad ('Error while
    processing ...'), which is how the VCF endpoint reports a wrong reference.
    """
    url = BASE + "/" + path
    status = None
    for attempt in range(tries):
        wait = 1.05 - (time.monotonic() - _last[0])
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.monotonic()
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
        headers = None
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                status, headers, body = r.status, r.headers, r.read()
        except urllib.error.HTTPError as e:
            status, headers = e.code, e.headers
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
        except (OSError, http.client.HTTPException, socket.timeout) as e:
            if attempt + 1 < tries:
                time.sleep(2 ** attempt)
                continue
            raise DbsnpError(f"{url}: {e}") from None
        ctype = (headers.get("Content-Type", "") if headers else "") or ""
        data = None
        if ctype.lower().startswith("application/json"):
            try:
                data = json.loads(body.decode("utf-8-sig"))
            except (UnicodeDecodeError, ValueError):
                data = None
        input_error = (status >= 500 and isinstance(data, dict) and isinstance(data.get("error"), dict)
                       and str(data["error"].get("message", "")).startswith("Error while processing"))
        if (status == 429 or status >= 500) and not input_error and attempt + 1 < tries:
            time.sleep(_retry_after(headers, attempt))
            continue
        if not isinstance(data, dict):  # also covers HTML, empty bodies and non-JSON content types
            raise DbsnpError(f"{url}: HTTP {status}, {ctype or 'no content type'}, not a JSON object")
        return status, data
    raise DbsnpError(f"{url}: gave up after {tries} tries (HTTP {status})")


def _error_message(status, data, where):
    err = data.get("error")
    if not isinstance(err, dict) or not isinstance(err.get("message"), str):
        raise DbsnpError(f"{where}: HTTP {status} with no error object")
    return err["message"]


def _data(status, data, where):
    if status != 200:
        raise DbsnpError(f"{where}: HTTP {status}: {_error_message(status, data, where)}")
    d = data.get("data")
    if not isinstance(d, dict):
        raise DbsnpError(f"{where}: 200 without a 'data' object")
    return d


def rs_number(rsid):
    if isinstance(rsid, bool) or not isinstance(rsid, (str, int)):
        raise ValueError(f"not an rsID: {rsid!r}")
    m = RS_RE.fullmatch(str(rsid))
    if not m:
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
    if present[0] == "primary_snapshot_data":
        pl = data["primary_snapshot_data"].get("placements_with_allele")
        if not isinstance(pl, list) or not pl:
            raise DbsnpError(f"rs{n}: live record with no placements")
    return data


def resolve(rsid, max_hops=20):
    """Follow merges to the current RefSNP.

    Returns {'requested', 'current', 'chain', 'status', 'record'}; status is
    'live', 'withdrawn', 'nosnppos' or 'unsupported'. A merged rsID is never
    reported as not found: the chain says where it went. max_hops is the number
    of merges allowed (1 = a single merge to a live record is fine).
    """
    n = rs_number(rsid)
    chain, seen = [f"rs{n}"], {n}
    rec = refsnp(n)
    hops = 0
    while "merged_snapshot_data" in rec:
        into = rec["merged_snapshot_data"].get("merged_into")
        if not isinstance(into, list) or len(into) != 1 or not RS_RE.fullmatch(str(into[0])):
            raise DbsnpError(f"rs{rec['refsnp_id']}: merged_into is {into!r}, expected one rsID")
        nxt = str(into[0])
        if nxt in seen:
            raise DbsnpError(f"merge cycle: {' -> '.join(chain)} -> rs{nxt}")
        if hops == max_hops:
            raise DbsnpError(f"more than {max_hops} merges from rs{n}: {' -> '.join(chain)}")
        hops += 1
        seen.add(nxt)
        chain.append(f"rs{nxt}")
        try:
            rec = refsnp(nxt)
        except NotFound:
            raise MergeTargetMissing(f"{' -> '.join(chain)}: the merge target is not found", chain) from None
    status = {"primary_snapshot_data": "live", "withdrawn_snapshot_data": "withdrawn",
              "nosnppos_snapshot_data": "nosnppos", "unsupported_snapshot_data": "unsupported"}
    state = next(status[k] for k in status if k in rec)
    return {"requested": f"rs{n}", "current": chain[-1], "chain": chain, "status": state, "record": rec}


def assembly_of(seq_id):
    """'GRCh38', 'GRCh37', 'both' (chrMT) or None for a RefSeq sequence accession."""
    hits = [a for a, c in CHROMS.items() if seq_id in c.values()]
    return "both" if len(hits) == 2 else (hits[0] if hits else None)


def placement(record, assembly="GRCh38"):
    """The chromosome placement of a live RefSNP on GRCh38 or GRCh37.

    Returns {'assembly', 'seq_id', 'position0', 'position1', 'kind', 'ref', 'alts', 'spdis'}.
    position0 is SPDI's 0-based interbase start. position1 is 1-based: the first
    deleted base for substitutions and deletions ('kind' == 'span'); for a pure
    insertion ('insertion') the base after which the new bases go; and for an
    insertion before the first base of the sequence ('insertion_at_start', SPDI
    position 0) there is no preceding base, so position1 is 1, the base the
    insertion precedes (VCF writes it at POS=1 with that base as right padding).
    """
    if assembly not in CHROMS:
        raise ValueError(f"assembly must be one of {sorted(CHROMS)}")
    snap = record.get("primary_snapshot_data")
    if not isinstance(snap, dict):
        raise DbsnpError(f"rs{record.get('refsnp_id')} is not live; resolve() it first")
    pls = snap.get("placements_with_allele")
    if not isinstance(pls, list) or not pls:
        raise DbsnpError(f"rs{record.get('refsnp_id')}: live record with no placements")
    wanted = set(CHROMS[assembly].values())
    # The chromosome accession and version identify the placement; placement_annot is not needed.
    hits = [pl for pl in pls if isinstance(pl, dict) and pl.get("seq_id") in wanted]
    if not hits:
        if any(not isinstance(pl, dict) or not pl.get("seq_id") or not isinstance(pl.get("placement_annot"), dict)
               for pl in pls):
            raise DbsnpError(f"rs{record['refsnp_id']}: malformed placement, cannot tell whether it is on {assembly}")
        raise NotFound(f"rs{record['refsnp_id']} has no {assembly} chromosome placement")
    if len(hits) != 1:
        raise DbsnpError(f"rs{record['refsnp_id']}: {len(hits)} {assembly} chromosome placements")
    spdis = []
    for a in hits[0].get("alleles") or []:
        s = (a.get("allele") or {}).get("spdi") if isinstance(a, dict) else None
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
    if ref != "":
        kind, p1 = "span", p0 + 1
    elif p0 == 0:
        kind, p1 = "insertion_at_start", 1
    else:
        kind, p1 = "insertion", p0
    return {"assembly": assembly, "seq_id": hits[0]["seq_id"], "position0": p0,
            "position1": p1, "kind": kind,
            "ref": ref, "alts": alts,
            "spdis": [spdi_str(s) for s in spdis if s["inserted_sequence"] != ref]}


def spdi_str(s):
    return f"{s['seq_id']}:{s['position']}:{s['deleted_sequence']}:{s['inserted_sequence']}"


def _check_spdi(spdi):
    m = SPDI_RE.fullmatch(spdi) if isinstance(spdi, str) else None
    if not m:
        raise ValueError(f"not an SPDI on a RefSeq accession: {spdi!r}")
    return m


def _spdi_path(spdi, endpoint):
    return "spdi/" + urllib.parse.quote(spdi, safe=":") + "/" + endpoint


def canonical(spdi):
    """NCBI's canonical (fully justified) form of an SPDI allele.

    For a chromosome allele the result stays on that chromosome. A transcript or
    RefSeqGene allele (NM_, NG_) is mapped to the chromosome, on the forward
    strand: NM_000518.5:69:A:T becomes NC_000011.10:5227001:T:A.
    A wrong asserted reference comes back as HTTP 200 with a warning and a
    'corrected' allele; that is raised as RefMismatch.
    """
    m = _check_spdi(spdi)
    path = _spdi_path(spdi, "canonical_representative")
    d = _data(*_get(path), path)
    if d.get("warnings"):
        msgs = "; ".join(str(w.get("message")) for w in d["warnings"] if isinstance(w, dict))
        if "not equal to variant's asserted reference" in msgs:
            raise RefMismatch(f"{spdi}: {msgs}")
        raise DbsnpError(f"{spdi}: {msgs}")
    if not {"seq_id", "position", "deleted_sequence", "inserted_sequence"} <= d.keys():
        raise DbsnpError(f"{spdi}: incomplete canonical form {d!r}")
    if m.group(1).startswith("NC_") and d["seq_id"] != m.group(1):
        raise DbsnpError(f"asked about {m.group(1)}, got {d['seq_id']!r}")
    if not str(d["seq_id"]).startswith("NC_"):
        raise DbsnpError(f"{spdi}: canonical form on {d['seq_id']!r}, not a chromosome")
    return spdi_str(d)


def rsids_for(spdi):
    """rsIDs whose allele matches this SPDI exactly.

    [] only for the documented reply: HTTP 404 "SPDI '<spdi>' does not match any RSID".
    """
    _check_spdi(spdi)
    path = _spdi_path(spdi, "rsids")
    status, data = _get(path)
    if status == 404 and _error_message(status, data, path) == f"SPDI '{spdi}' does not match any RSID":
        return []
    rs = _data(status, data, path).get("rsids")
    ok = isinstance(rs, list) and rs and all(
        (isinstance(x, int) and not isinstance(x, bool) and x > 0) or (isinstance(x, str) and x.isdigit() and x != "0")
        for x in rs)
    if not ok:
        raise DbsnpError(f"{spdi}: malformed or empty rsids {rs!r} in a 200 reply")
    return [f"rs{int(x)}" for x in rs]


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
    acc = hgvs.split(":", 1)[0]
    if any(not isinstance(s, dict) or s.get("seq_id") != acc for s in sp):
        raise DbsnpError(f"{hgvs}: reply on a different sequence {sp!r}")
    return [spdi_str(s) for s in sp]


def from_vcf(chrom, pos, ref, alt, assembly="GRCh38"):
    """A VCF record (1-based POS; ALT may be comma-separated) -> one SPDI per ALT, in order.

    A wrong REF raises RefMismatch. The reply must be on that assembly's
    chromosome: a GRCh37 accession for a GRCh38 request is refused.
    """
    if assembly not in CHROMS:
        raise ValueError(f"assembly must be one of {sorted(CHROMS)}")
    c = str(chrom)
    c = c[3:] if c.lower().startswith("chr") else c
    c = "MT" if c in ("M", "MT") else c.upper() if c in ("x", "y") else c
    if c not in CHROMS[assembly]:
        raise ValueError(f"unknown chromosome {chrom!r}")
    alts = alt.split(",")
    if not (isinstance(pos, int) and not isinstance(pos, bool) and pos > 0) or not re.fullmatch(r"[ACGTN]+", ref) \
            or not all(re.fullmatch(r"[ACGTN]+", a) for a in alts):
        raise ValueError("pos must be a positive int and REF/ALT plain bases (ALT may be comma-separated)")
    path = f"vcf/{c}/{pos}/{ref}/{','.join(alts)}/contextuals?assembly={ASSEMBLY_ACC[assembly]}"
    status, data = _get(path)
    if status != 200:
        msg = _error_message(status, data, path)
        if "not equal to variant's asserted reference" in msg:
            raise RefMismatch(f"{chrom}:{pos}:{ref}:{alt} on {assembly}: {msg}")
        raise DbsnpError(f"{chrom}:{pos}:{ref}:{alt}: HTTP {status}: {msg}")
    sp = _data(status, data, path).get("spdis")
    if not isinstance(sp, list) or len(sp) != len(alts):
        raise DbsnpError(f"expected {len(alts)} SPDI(s), got {sp!r}")
    out = []
    for s in sp:
        if not isinstance(s, dict) or s.get("seq_id") != CHROMS[assembly][c]:
            raise DbsnpError(f"reply on {s.get('seq_id') if isinstance(s, dict) else s!r}, "
                             f"expected {assembly} chr{c} {CHROMS[assembly][c]}")
        out.append(spdi_str(s))
    return out


def to_vcf(spdi):
    """SPDI -> VCF fields (1-based; indels get a padding base and are left-aligned)."""
    _check_spdi(spdi)
    path = _spdi_path(spdi, "vcf_fields")
    d = _data(*_get(path), path)
    if not {"chrom", "pos", "ref", "alt"} <= d.keys():
        raise DbsnpError(f"{spdi}: incomplete vcf_fields {d!r}")
    return {k: d[k] for k in ("chrom", "pos", "ref", "alt")}
EOF
cat > check.py <<'PY'
import io, json, urllib.error, urllib.request
import dbsnp as d

def raises(exc, f, *a, **k):
    """True only if f raises exactly exc (not a subclass or superclass)."""
    try:
        f(*a, **k)
    except Exception as e:
        if type(e) is exc:
            return True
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

r = d.resolve("rs34315575", max_hops=1)
check(r["chain"] == ["rs34315575", "rs334"] and r["status"] == "live", "merged rs34315575 resolves to live rs334 in one hop")
p = d.placement(r["record"], "GRCh38")
check((p["seq_id"], p["position0"], p["position1"], p["kind"], p["ref"]) == ("NC_000011.10", 5227001, 5227002, "span", "T"), "rs334 on GRCh38: NC_000011.10, 0-based 5227001, 1-based 5227002, ref T")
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
check(d.rsids_for("NC_000019.10:44908821:C:T") == ["rs7412"], "rs7412's C>T matches")
check(d.rsids_for("NC_000019.10:44908821:C:G") == [], "C>G at the same position -> documented no-match, []")
check(d.canonical("NC_000007.14:117559591:3:") == "NC_000007.14:117559590:TCTT:T", "deletion-length SPDI form accepted")
check(d.canonical("NM_000518.5:69:A:T") == "NC_000011.10:5227001:T:A", "transcript allele canonicalises to the chromosome, reverse-complemented")
check(d.from_hgvs("NM_000518.5:c.20A>T") == ["NM_000518.5:69:A:T"], "transcript HGVS c.20A>T -> NM_000518.5:69:A:T")
check(raises(d.RefMismatch, d.from_hgvs, "NM_000518.5:c.20G>T"), "wrong HGVS reference refused (HTTP 400)")
check(d.from_vcf("chr11", 5227002, "T", "A,C,G", "GRCh38") == ["NC_000011.10:5227001:T:A", "NC_000011.10:5227001:T:C", "NC_000011.10:5227001:T:G"], "multi-allelic GRCh38 VCF row -> one SPDI per ALT")
check(d.from_vcf("11", 5248232, "T", "A", "GRCh37") == ["NC_000011.9:5248231:T:A"], "GRCh37 VCF -> SPDI")
check(raises(d.RefMismatch, d.from_vcf, "11", 5227002, "A", "T"), "wrong VCF REF refused (HTTP 500)")

# --- stubbed replies: each must fail the documented way --------------------
real = d._get
def stub(*replies):
    it = iter(replies)
    d._get = lambda path, tries=4: next(it)
live = lambda sid, extra=None: {"refsnp_id": sid, "primary_snapshot_data": {"placements_with_allele": [{}]}, **(extra or {})}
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
stub((200, merged("10", ["11"])), (200, merged("11", ["10"]))); check(raises(d.DbsnpError, d.resolve, 10), "merge cycle refused (exactly DbsnpError)")
stub((200, merged("10", ["11"])), (404, {"error": {"code": 404, "message": "RefSNP not found"}}))
check(raises(d.MergeTargetMissing, d.resolve, 10), "merged into a missing rsID -> MergeTargetMissing, not NotFound")
stub((200, merged("10", ["11"])), (200, merged("11", ["12"])), (200, live("12", {"primary_snapshot_data": {"placements_with_allele": [{}]}})))
check(d.resolve(10, max_hops=2)["chain"] == ["rs10", "rs11", "rs12"], "two merges allowed with max_hops=2")
stub((200, merged("10", ["11"])), (200, merged("11", ["12"])))
check(raises(d.DbsnpError, d.resolve, 10, max_hops=1), "a second merge refused with max_hops=1")
stub((200, live("334", {"primary_snapshot_data": {}})))
check(raises(d.DbsnpError, d.refsnp, 334), "live record with no placements -> DbsnpError, not NotFound")
stub((200, {"data": {"rsids": []}}));        check(raises(d.DbsnpError, d.rsids_for, "NC_000011.10:5227001:T:A"), "rsids [] at HTTP 200 is a failure, not no-match")
stub((200, {"data": {"rsids": [True]}}));    check(raises(d.DbsnpError, d.rsids_for, "NC_000011.10:5227001:T:A"), "rsids [true] refused")
stub((200, {"data": {"spdis": [{"seq_id": "NC_000011.9", "position": 5227001, "deleted_sequence": "T", "inserted_sequence": "A"}]}}))
check(raises(d.DbsnpError, d.from_vcf, "11", 5227002, "T", "A", "GRCh38"), "GRCh37 accession in a GRCh38 VCF answer refused")
stub((200, {"data": {"spdis": [{"seq_id": "NC_000011.10", "position": 5227001, "deleted_sequence": "T", "inserted_sequence": "A"}]}}))
check(raises(d.DbsnpError, d.from_vcf, "11", 5227002, "T", "A,C", "GRCh38"), "fewer SPDIs than ALT alleles refused")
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
p13 = pl(5227001); p13["primary_snapshot_data"]["placements_with_allele"][0]["placement_annot"]["seq_id_traits_by_assembly"] = [{"assembly_accession": "GCF_000001405.39", "is_chromosome": True}]
check(d.placement(p13, "GRCh38")["seq_id"] == "NC_000011.10", "placement annotated only for GRCh38.p13 still counts as GRCh38")
ins = {"primary_snapshot_data": {"placements_with_allele": [{"seq_id": "NC_000011.10", "placement_annot": {"seq_type": "refseq_chromosome"},
    "alleles": [{"allele": {"spdi": {"seq_id": "NC_000011.10", "position": 100, "deleted_sequence": "", "inserted_sequence": ""}}},
                {"allele": {"spdi": {"seq_id": "NC_000011.10", "position": 100, "deleted_sequence": "", "inserted_sequence": "G"}}}]}]}, "refsnp_id": "9"}
pi = d.placement(ins, "GRCh38")
check((pi["kind"], pi["position0"], pi["position1"], pi["alts"]) == ("insertion", 100, 100, ["G"]), "pure insertion: position1 is the base before the insertion")
mt0 = {"primary_snapshot_data": {"placements_with_allele": [{"seq_id": "NC_012920.1",
    "alleles": [{"allele": {"spdi": {"seq_id": "NC_012920.1", "position": 0, "deleted_sequence": "", "inserted_sequence": ""}}},
                {"allele": {"spdi": {"seq_id": "NC_012920.1", "position": 0, "deleted_sequence": "", "inserted_sequence": "C"}}}]}]}, "refsnp_id": "8"}
p0 = d.placement(mt0, "GRCh38")
check((p0["kind"], p0["position0"], p0["position1"]) == ("insertion_at_start", 0, 1), "insertion before the first base: position1 is 1, never 0")
noannot = pl(5227001); del noannot["primary_snapshot_data"]["placements_with_allele"][0]["placement_annot"]
check(d.placement(noannot, "GRCh38")["seq_id"] == "NC_000011.10", "a GRCh38 accession counts even without placement_annot")
bad = {"refsnp_id": "7", "primary_snapshot_data": {"placements_with_allele": [{"seq_id": "NW_999999.1", "alleles": []}]}}
check(raises(d.DbsnpError, d.placement, bad, "GRCh38"), "no accession match and a malformed placement -> DbsnpError, not NotFound")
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
seq = iter([(b'{"error": {"code": 429, "message": "slow down"}}', 429, {"Content-Type": "application/json", "Retry-After": "3"}),
             (b'{"error": {"code": 500, "message": "Internal error"}}', 500, {"Content-Type": "application/json"}),
             (b'{"a": 2}', 200, {"Content-Type": "application/json"})])
slept = []
real_sleep = d.time.sleep
d.time.sleep = slept.append
def flaky(req, timeout=60):
    body, status, hdr = next(seq)
    if status != 200:
        raise urllib.error.HTTPError(req.full_url, status, "x", hdr, io.BytesIO(body))
    return Resp(body, hdr["Content-Type"])
urllib.request.urlopen = flaky
check(d._get("refsnp/334") == (200, {"a": 2}) and 3 in slept, "Retry-After honoured; a transient 500 is retried")
seq = iter([(b'{"error": {"code": 500, "message": "Error while processing allele"}}', 500, {"Content-Type": "application/json"})])
check(d._get("vcf/x")[0] == 500, "an input-error 500 is returned at once, not retried")
d.time.sleep = real_sleep
urllib.request.urlopen = real_open

check(raises(ValueError, d.rs_number, "rs334\n") and raises(ValueError, d.rs_number, "rs0") and raises(ValueError, d.rs_number, True), "malformed rsIDs refused before any request")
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
