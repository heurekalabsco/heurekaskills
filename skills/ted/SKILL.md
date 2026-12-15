---
name: ted
description: Look up predicted structural domains of AlphaFold DB models in TED, The Encyclopedia of Domains (CC BY 4.0) — consensus domain boundaries, CATH labels, pLDDT and globularity per UniProt accession, the three segmentation methods, and checks that TED's positions still fit today's UniProt sequence — plus md5-verified files from the pinned Zenodo release
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-structure, protein-domains, alphafold, cath]
covers: [ted, encyclopedia of domains, protein domain, domain boundaries, domain segmentation, alphafold domains, alphafold db, afdb, predicted structure, cath, cath superfamily, cath fold, foldseek, foldclass, chainsaw, merizo, unidoc, domain chopping, consensus domain, plddt, globularity, packing density, novel folds, structural domain, uniprot accession, zenodo]
papers: [PMID:39480926]
access: [open]
datasets: ["https://ted.cathdb.info/api/v1/uniprot/summary/P04637?skip=0&limit=100", "https://ted.cathdb.info/api/v1/uniprot/summary/P00533?skip=0&limit=100", "https://ted.cathdb.info/api/v1/uniprot/summary/A0A7M3WA57?skip=0&limit=100", "https://ted.cathdb.info/api/v1/uniprot/chainparse/P00533?skip=0&limit=100", "https://rest.uniprot.org/uniprotkb/P00533.fasta", "https://zenodo.org/api/records/13908086", "https://zenodo.org/records/13908086/files/novel_folds_set.domain_summary.tsv.gz?download=1"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: TED API 0.1.0 at ted.cathdb.info and Zenodo record 13908086 (version of 2024-10-31; domains on AlphaFold DB v4 models) / UniProt REST / Python 3.14.6 standard library / macOS
  executed: 6
  unverified: 0
---

# TED — predicted structural domains of AlphaFold DB models

TED (The Encyclopedia of Domains; CATH and the Jones group at UCL) cut the AlphaFold DB v4
models into structural domains: 365 million domains on 188 million unique sequences. Each
domain has boundaries on its model, a consensus level (how many of three segmentation methods
agreed), quality fields (mean pLDDT, secondary-structure counts, a globularity measure) and,
where Foldseek or Foldclass found a match, a CATH superfamily or fold label. The data are
**CC BY 4.0**, from a keyless API and a versioned Zenodo release.

These are **predictions on predicted structures**. A TED domain is not an experimentally
observed domain, and its CATH label comes from structural similarity alone, without CATH's
usual HMM and curation steps. Report the consensus level and pLDDT with every domain.

What TED adds next to the registry's neighbours:

- [`alphafold`](../alphafold/SKILL.md) gives the whole predicted model; TED says where its
  domains are.
- [`interpro`](../interpro/SKILL.md) assigns families and domains from **sequence**
  signatures; TED segments the **3D model**, so it covers proteins and regions no signature
  matches.
- [`uniprot`](../uniprot/SKILL.md) gives the sequence TED's positions are numbered on, and
  this skill checks that sequence hasn't changed.
- CATH itself (a separate skill being added to the registry) holds the experimentally based
  classification that TED's labels point into.

## Terms of use

TED's Zenodo record 13908086 is licensed **CC BY 4.0** (`license: cc-by-4.0` in the record,
checked 2026-12-15). The API at `ted.cathdb.info` needs no key, but its site is a JavaScript
application whose pages state no licence to a plain fetch, and some API records differ from the
release (see below). So the CC BY 4.0 licence is **stated for the Zenodo release and assumed for
the API**: use the API for lookups, and take anything you redistribute from the release files.
Reuse needs credit (cite Lau et al., *Science* 2024, PMID 39480926), a link to the licence, and a
note of any changes. AlphaFold DB models themselves are CC BY 4.0 from EMBL-EBI.

## The data model

| Field | Meaning |
|---|---|
| `ted_id` | `AF-<UniProt>-F1-model_v4_TED<nn>`: domain *nn* of the **F1 model, AlphaFold DB version 4** |
| `chopping` | boundaries, `start-end`; a discontinuous domain joins segments with `_` (`419-464_639-673`) |
| `segments` | the same as a list of `(start, end)`, added by the helper |
| `nres_domain`, `num_segments` | residues and segments; the helper checks both against `chopping` |
| `consensus_level` | `high` (all three methods agree) or `medium` (two agree); TED keeps no others |
| `plddt` | mean AlphaFold pLDDT over the domain, 0 to 100 |
| `cath` | list of `(label, level, method)`; `H` is a four-part superfamily label, `T` a three-part fold label; `[]` when TED gives `-` |
| `packing_density`, `norm_rg` | globularity: TED calls a domain globular when packing density ≥ 10.333 and normalised Rg < 0.356 |
| `md5_domain` | md5 of the domain's residues (its segments joined), which the helper uses to check positions |
| `taxon_id` | NCBI taxon id (the API's `proteome_id`; the release files write `proteome-tax_id-<taxon>-<shard>_v4`) |
| `tax_common_name`, `tax_scientific_name`, `tax_lineage` | organism names and lineage; TED's `-` is returned as `None` |

**Residue numbers.** TED numbers residues on the AlphaFold DB v4 **F1** model, and every v4 F1
model covers its UniProt sequence from residue 1. So a TED position is a UniProt position **of
the sequence the v4 model was built on**. AlphaFold DB has since moved to version 6, and
UniProt sequences change. `check_sequence()` compares TED's chain md5 with the md5 of today's
UniProt sequence, and each domain's md5 with its residues cut from that sequence; on
2026-12-15 both matched for TP53 and EGFR. Map TED positions onto anything else only after
that check passes.

**What the API returns, measured 2026-12-15:**

- An accession AlphaFold DB lacks gives HTTP 404 with
  `{"detail": "UniProt accession '<acc>' not found in AlphaFold DB"}`; the helper raises
  `NotFound` only for that exact reply.
- An **isoform** (`P04637-2`) or an entry with no v4 model (`P0DTD1`, a 7,096-residue
  polyprotein) gives HTTP 200 with **no domains**, the same as a chain with no consensus
  domain. The helper refuses isoform accessions before asking, and when the domain list is
  empty it asks the per-method endpoint whether TED holds the chain at all: if not, it raises
  `NotInTED`; if so, it returns `[]`.
- The reply's `count` is the size of **that page**, not a total. The helper pages with
  `skip`/`limit` (100) and stops at a short page.
- Some API records still carry the double CATH labels that the Zenodo release fixed in its
  version 5 (`2.60.40,2.60.40` with method `foldseek,foldclass`). The helper keeps them as two
  assignments rather than choosing one.
- The domain-coordinates endpoint `/api/v1/files/<ted_id>.pdb` answered HTTP 500 for every id
  tried. This skill doesn't use it; cut the domain out of the model from the
  [`alphafold`](../alphafold/SKILL.md) skill with `segments` instead.

## Setup

The helper is standard-library Python. This block writes it as `ted.py` in the current
directory, and refuses to overwrite an existing file.

```bash
if [ -e ted.py ]; then echo "ted.py already exists; not overwriting it" >&2; exit 1; fi
cat > ted.py <<'PYEOF'
"""ted.py - TED (The Encyclopedia of Domains, CC BY 4.0) lookups with checked replies.

TED splits AlphaFold DB v4 models (the F1 model of each UniProt entry) into
predicted structural domains. Every reply is checked before it is used.
NotFound is TED's own 404 for the accession you asked for; NotInTED is an
accession TED answers for but holds no chain for; any other failure raises
TedError. Nothing here turns a failure into an empty result.
"""
import gzip, hashlib, http.client, json, math, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

API = "https://ted.cathdb.info/api/v1"
UNIPROT = "https://rest.uniprot.org/uniprotkb"
ZENODO_RECORD = "13908086"      # TED data release, version of 2024-10-31 (CC BY 4.0)
ZENODO = f"https://zenodo.org/api/records/{ZENODO_RECORD}"
UA = "heurekaskills-ted/1.0 (+https://heurekaskills.com/ted/)"
PAGE = 100                      # the API's default and the size this helper pages by
MAX_REPLY = 16 * 1024 * 1024    # no API reply this skill reads is larger
MAX_DOWNLOAD = 64 * 1024 * 1024 # refuse the multi-GB release files unless asked
# Release files this skill reads: size and md5 as Zenodo listed them, and the sha256
# measured on the downloaded bytes, all on 2026-12-15.
PINNED = {
    "novel_folds_set.domain_summary.tsv.gz": (716612, "0b916cd1b666d2334787c807c7c96d55",
        "49653b77e56f8aeb96a994ca4a2136495dda1fccd47e1888c2d488991793c6c6"),
    "high_symmetry_folds_set.domain_summary.tsv.gz": (531932, "126ef69099e20aaac597c452a820fd42",
        "bb8ac3d16d94ea38047e1666401749900a1a71110d58350731083fd79c4ced22"),
}
ACC_RE = re.compile(r"\A(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})\Z")
MD5_RE = re.compile(r"\A[0-9a-f]{32}\Z")
CATH_RE = re.compile(r"\A[1-6](?:\.[0-9]+){2,3}\Z")
SEG_RE = re.compile(r"\A([0-9]+)-([0-9]+)\Z")
SS_FIELDS = ("num_helix_strand_turn", "num_helix", "num_strand", "num_helix_strand", "num_turn")
COLUMNS = ("ted_id", "md5_domain", "consensus_level", "chopping", "nres_domain", "num_segments",
           "plddt", *SS_FIELDS, "proteome_id", "cath_label", "cath_assignment_level",
           "cath_assignment_method", "packing_density", "norm_rg", "tax_common_name",
           "tax_scientific_name", "tax_lineage")


class TedError(Exception):
    """A reply or file failed a check; never read it as 'no domains'."""


class NotFound(TedError):
    """TED's 404 for this accession: 'not found in AlphaFold DB'."""


class NotInTED(TedError):
    """TED answers 200 but holds no chain for this accession (isoform, unmodelled, too long)."""


class SequenceChanged(TedError):
    """The current UniProt sequence differs from the one TED's v4 model was built on."""


def accession(acc):
    """A canonical UniProt accession in upper case; isoforms (P04637-2) are refused."""
    if not isinstance(acc, str):
        raise TedError(f"accession must be a string, got {acc!r}")
    a = acc.strip().upper()
    if not ACC_RE.match(a):
        raise TedError(f"{acc!r} is not a canonical UniProt accession (TED holds F1 models of canonical entries only)")
    return a


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise TedError(f"duplicate JSON key {k!r}")
        d[k] = v
    return d


def _bad_constant(c):
    raise TedError(f"invalid JSON constant {c}")


def _get(url, accept="application/json", tries=4):
    """GET with retries on 429/5xx/connection errors; returns (status, content_type, body)."""
    last = None
    for i in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.status, r.headers.get("Content-Type", ""), _read(r)
        except urllib.error.HTTPError as e:
            body = _read(e)
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                last = TedError(f"HTTP {e.code} from {url}")
                time.sleep(2 * (i + 1))
                continue
            return e.code, e.headers.get("Content-Type", ""), body
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = TedError(f"{url}: {e}")
            time.sleep(2 * (i + 1))
    raise last


def _read(r):
    body = r.read(MAX_REPLY + 1)
    if len(body) > MAX_REPLY:
        raise TedError(f"reply larger than {MAX_REPLY} bytes")
    cl = r.headers.get("Content-Length")
    if cl is not None and cl.isdigit() and int(cl) != len(body):
        raise TedError(f"short reply: {len(body)} of {cl} bytes")
    return body


def _json(status, ctype, body, url):
    if ctype.split(";")[0].strip().lower() != "application/json":
        raise TedError(f"HTTP {status} from {url} with content type {ctype!r}, not JSON")
    try:
        return json.loads(body.decode("utf-8"), object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
    except (UnicodeDecodeError, ValueError) as e:
        raise TedError(f"bad JSON from {url}: {e}") from None


def _paged(path, acc):
    """Every record from a TED list endpoint. The reply's `count` is the size of
    that page, not a total (measured 2026-12-15), so paging stops at a short page."""
    out, skip = [], 0
    while True:
        url = f"{API}/{path}/{urllib.parse.quote(acc)}?skip={skip}&limit={PAGE}"
        status, ctype, body = _get(url)
        d = _json(status, ctype, body, url)
        if status == 404:
            if out or skip:
                raise TedError(f"{acc}: HTTP 404 after {len(out)} records were returned")
            if d == {"detail": f"UniProt accession '{acc}' not found in AlphaFold DB"}:
                raise NotFound(f"{acc}: TED says it is not in AlphaFold DB")
            raise TedError(f"HTTP 404 from {url}: {d!r}")
        if status != 200:
            raise TedError(f"HTTP {status} from {url}: {d!r}")
        if not isinstance(d, dict) or set(d) != {"data", "count"} or not isinstance(d["data"], list) \
                or type(d["count"]) is not int or d["count"] != len(d["data"]):
            raise TedError(f"unexpected reply shape from {url}")
        if len(d["data"]) > PAGE:
            raise TedError(f"{url}: {len(d['data'])} rows for limit {PAGE}")
        out.extend(d["data"])
        if len(d["data"]) < PAGE:
            return out
        skip += PAGE


def _segments(chopping, where):
    if not isinstance(chopping, str) or not chopping:
        raise TedError(f"{where}: empty chopping")
    segs = []
    for part in chopping.split("_"):
        m = SEG_RE.match(part)
        if not m:
            raise TedError(f"{where}: bad segment {part!r} in {chopping!r}")
        a, b = int(m.group(1)), int(m.group(2))
        if a < 1 or b < a or (segs and a <= segs[-1][1]):
            raise TedError(f"{where}: segments out of order or overlapping in {chopping!r}")
        segs.append((a, b))
    return segs


def _int(v, where, lo=0):
    if type(v) is not int or v < lo:
        raise TedError(f"{where}: expected an integer >= {lo}, got {v!r}")
    return v


def _num(v, where, lo=None, hi=None):
    if type(v) not in (int, float) or not math.isfinite(v) or (lo is not None and v < lo) or (hi is not None and v > hi):
        raise TedError(f"{where}: expected a number in range, got {v!r}")
    return float(v)


def _cath(label, level, method, where):
    """CATH assignments as a list of (label, level, method); [] when TED gives '-'.
    The live API still serves some pre-fix labels like '2.60.40,2.60.40' with
    method 'foldseek,foldclass' (Zenodo version 5 removed these); both are kept."""
    if not all(isinstance(x, str) for x in (label, level, method)):
        raise TedError(f"{where}: CATH fields must be text, got {label!r} {level!r} {method!r}")
    if (label, level, method) == ("-", "-", "-"):
        return []
    labels, methods = label.split(","), method.split(",")
    levels = level.split(",")
    if len(levels) == 1:
        levels = levels * len(labels)
    if not (len(labels) == len(levels) == len(methods)):
        raise TedError(f"{where}: CATH fields don't line up: {label!r} {level!r} {method!r}")
    out = []
    for lab, lev, met in zip(labels, levels, methods):
        if not CATH_RE.match(lab) or lev not in ("H", "T") or met not in ("foldseek", "foldclass"):
            raise TedError(f"{where}: bad CATH assignment {lab!r} {lev!r} {met!r}")
        if (lev == "H") != (lab.count(".") == 3):
            raise TedError(f"{where}: CATH level {lev} doesn't match label {lab!r}")
        out.append((lab, lev, met))
    return out


def _domain(r, acc, where):
    """Check one domain record (API dict, or a file row parsed into the same keys)."""
    m = re.match(r"\AAF-([A-Z0-9]+)-F1-model_v4_TED([0-9]{2,})\Z", str(r.get("ted_id", "")))
    if not m or (acc is not None and m.group(1) != acc):
        raise TedError(f"{where}: ted_id {r.get('ted_id')!r} is not a TED domain of {acc or 'an F1 v4 model'}")
    tid = r["ted_id"]
    if acc is not None and r.get("uniprot_acc") != acc:
        raise TedError(f"{tid}: uniprot_acc {r.get('uniprot_acc')!r} is not {acc}")
    if not MD5_RE.match(str(r.get("md5_domain", ""))):
        raise TedError(f"{tid}: bad md5_domain {r.get('md5_domain')!r}")
    if r.get("consensus_level") not in ("high", "medium"):
        raise TedError(f"{tid}: consensus_level {r.get('consensus_level')!r} is not high or medium")
    segs = _segments(r.get("chopping"), tid)
    nres = _int(r.get("nres_domain"), f"{tid} nres_domain", 1)
    if _int(r.get("num_segments"), f"{tid} num_segments", 1) != len(segs):
        raise TedError(f"{tid}: num_segments {r['num_segments']} but chopping has {len(segs)}")
    if nres != sum(b - a + 1 for a, b in segs):
        raise TedError(f"{tid}: nres_domain {nres} doesn't match chopping {r['chopping']}")
    for f in SS_FIELDS:
        _int(r.get(f), f"{tid} {f}")
    return {
        "ted_id": tid, "uniprot_acc": m.group(1), "af_model": tid.rsplit("_TED", 1)[0],
        "domain_number": int(m.group(2)), "md5_domain": r["md5_domain"],
        "consensus_level": r["consensus_level"], "chopping": r["chopping"], "segments": segs,
        "nres_domain": nres, "plddt": _num(r.get("plddt"), f"{tid} plddt", 0, 100),
        "cath": _cath(r.get("cath_label"), r.get("cath_assignment_level"), r.get("cath_assignment_method"), tid),
        "packing_density": _num(r.get("packing_density"), f"{tid} packing_density", 0),
        "norm_rg": _num(r.get("norm_rg"), f"{tid} norm_rg", 0),
        **{f: r[f] for f in SS_FIELDS},
        "taxon_id": r["proteome_id"],
        **{f: _text(r.get(f), f"{tid} {f}") for f in ("tax_common_name", "tax_scientific_name", "tax_lineage")},
    }


def _text(v, where):
    """A text field; TED writes '-' for a missing value, returned here as None."""
    if not isinstance(v, str) or v == "":
        raise TedError(f"{where}: expected text, got {v!r}")
    return None if v == "-" else v


def chain(acc):
    """TED's per-method segmentations of the accession's F1 v4 chain (chainparse).
    Raises NotInTED when TED holds no chain for it."""
    acc = accession(acc)
    rows = _paged("uniprot/chainparse", acc)
    if not rows:
        raise NotInTED(f"{acc}: TED holds no chain for this accession")
    want = f"AF-{acc}-F1-model_v4"
    md5s, out, seen = set(), [], set()
    for r in rows:
        if not isinstance(r, dict) or r.get("af_id") != want or r.get("uniprot_acc") != acc:
            raise TedError(f"{acc}: chainparse row is not for {want}: {r!r}"[:300])
        if r.get("method") not in ("chainsaw", "merizo", "unidoc-ndr") or r["method"] in seen:
            raise TedError(f"{acc}: unexpected or repeated method {r.get('method')!r}")
        seen.add(r["method"])
        if not MD5_RE.match(str(r.get("md5_chain", ""))):
            raise TedError(f"{acc}: bad md5_chain {r.get('md5_chain')!r}")
        md5s.add((r["md5_chain"], r.get("nres_chain")))
        nres = _int(r.get("nres_chain"), f"{acc} nres_chain", 1)
        if not isinstance(r.get("chopping"), str):
            raise TedError(f"{acc}: {r['method']} row has no chopping")
        doms = [_segments(c, f"{acc} {r['method']}") for c in r["chopping"].split(",")] if r["chopping"] else []
        if _int(r.get("num_domains"), f"{acc} num_domains") != len(doms):
            raise TedError(f"{acc}: {r['method']} num_domains {r['num_domains']} but chopping has {len(doms)}")
        if any(b > nres for d in doms for _, b in d):
            raise TedError(f"{acc}: {r['method']} domain runs past residue {nres}")
        spans = sorted(seg for d in doms for seg in d)
        if any(a <= prev_b for (_, prev_b), (a, _) in zip(spans, spans[1:])):
            raise TedError(f"{acc}: {r['method']} domains overlap in {r['chopping']}")
        out.append({"method": r["method"], "nres_chain": nres, "md5_chain": r["md5_chain"],
                    "domains": doms, "score": _num(r.get("score"), f"{acc} score")})
    if len(md5s) != 1:
        raise TedError(f"{acc}: methods disagree on the chain sequence md5 or length")
    return out


def _chain_for(acc, doms):
    """chain(acc) after domains were found; a missing chain then means TED's endpoints
    disagree, which is an error, not absence."""
    try:
        return chain(acc)
    except (NotInTED, NotFound) as e:
        raise TedError(f"{acc}: TED endpoints disagree: {len(doms)} domain(s) but chainparse says: {e}") from None


def domains(acc):
    """TED consensus domains of the accession's AlphaFold DB v4 F1 model, sorted by domain
    number, each checked to lie within TED's chain length. [] means TED holds the chain and
    found no consensus domain in it; an accession
    TED holds no chain for raises NotInTED, and one AlphaFold DB lacks raises NotFound."""
    acc = accession(acc)
    out, seen = [], set()
    for r in _paged("uniprot/summary", acc):
        if not isinstance(r, dict):
            raise TedError(f"{acc}: domain record is not an object")
        d = _domain(r, acc, acc)
        if type(r.get("proteome_id")) is not int or r["proteome_id"] < 1:
            raise TedError(f"{d['ted_id']}: proteome_id {r.get('proteome_id')!r} is not a taxon id")
        if not isinstance(r.get("interactions"), list):
            raise TedError(f"{d['ted_id']}: interactions is not a list")
        if d["ted_id"] in seen:
            raise TedError(f"{acc}: {d['ted_id']} repeated across pages")
        seen.add(d["ted_id"])
        out.append(d)
    if not out:
        chain(acc)          # raises NotInTED unless TED holds the chain
        return []
    nres = _chain_for(acc, out)[0]["nres_chain"]
    for d in out:
        if d["segments"][-1][1] > nres:
            raise TedError(f"{d['ted_id']}: {d['chopping']} runs past the {nres}-residue chain")
    return sorted(out, key=lambda d: d["domain_number"])


def uniprot_sequence(acc):
    """The current canonical UniProt sequence for acc (FASTA from rest.uniprot.org)."""
    acc = accession(acc)
    url = f"{UNIPROT}/{acc}.fasta"
    status, ctype, body = _get(url, accept="text/plain")
    if status != 200 or not ctype.startswith("text/plain"):
        raise TedError(f"HTTP {status} ({ctype}) for {url}")
    text = body.decode("ascii", "strict")
    head, _, rest = text.partition("\n")
    if not re.match(rf"\A>(?:sp|tr)\|{acc}\|", head):
        raise TedError(f"{url}: FASTA header is not for {acc}: {head[:80]!r}")
    seq = rest.replace("\n", "")
    if not re.fullmatch(r"[ACDEFGHIKLMNPQRSTVWYUOXBZ]+", seq):
        raise TedError(f"{url}: sequence has unexpected characters")
    return seq


def check_sequence(acc, doms=None):
    """Confirm TED's positions still fit today's UniProt sequence: the chain md5 TED
    recorded must equal md5(current sequence), and each domain's md5 must equal the md5
    of its residues cut from that sequence. Raises SequenceChanged otherwise. The returned
    dict carries the verified `sequence`: slice that, not a second download."""
    acc = accession(acc)
    doms = domains(acc) if doms is None else doms
    seq = uniprot_sequence(acc)
    ch = _chain_for(acc, doms)[0] if doms else chain(acc)[0]
    ted_md5 = ch["md5_chain"]
    if len(seq) != ch["nres_chain"] or hashlib.md5(seq.encode()).hexdigest() != ted_md5:
        raise SequenceChanged(f"{acc}: UniProt sequence (length {len(seq)}) is not the one TED's v4 model used; "
                              "don't map TED positions onto it")
    for d in doms:
        if d["uniprot_acc"] != acc:
            raise TedError(f"{d['ted_id']} is not a domain of {acc}")
        if d["segments"][-1][1] > len(seq):
            raise TedError(f"{d['ted_id']}: {d['chopping']} runs past residue {len(seq)}")
        part = "".join(seq[a - 1:b] for a, b in d["segments"])
        if hashlib.md5(part.encode()).hexdigest() != d["md5_domain"]:
            raise SequenceChanged(f"{d['ted_id']}: residues {d['chopping']} of today's sequence don't match TED's md5")
    return {"accession": acc, "length": len(seq), "md5": ted_md5, "domains_checked": len(doms), "sequence": seq}


# ---- release files on Zenodo ----------------------------------------------------------

def release_files():
    """{file name: (size, md5)} for the pinned Zenodo record, after checking its id and licence."""
    status, ctype, body = _get(ZENODO)
    d = _json(status, ctype, body, ZENODO)
    if status != 200 or not isinstance(d, dict) or str(d.get("id")) != ZENODO_RECORD:
        raise TedError(f"Zenodo record {ZENODO_RECORD} not returned (HTTP {status})")
    lic = (d.get("metadata") or {}).get("license") or {}
    if lic.get("id") != "cc-by-4.0":
        raise TedError(f"Zenodo record licence is {lic!r}, not cc-by-4.0")
    out = {}
    for f in d.get("files") or []:
        ck = str(f.get("checksum", ""))
        if not ck.startswith("md5:") or not MD5_RE.match(ck[4:]) or type(f.get("size")) is not int:
            raise TedError(f"Zenodo file entry malformed: {f!r}"[:200])
        out[f["key"]] = (f["size"], ck[4:])
    if not out:
        raise TedError("Zenodo record lists no files")
    return out


def _hash_file(path):
    md5, sha, n = hashlib.md5(), hashlib.sha256(), 0
    with open(path, "rb") as fh:
        for block in iter(lambda: fh.read(1 << 20), b""):
            md5.update(block); sha.update(block); n += len(block)
    return n, md5.hexdigest(), sha.hexdigest()


def download(name, dest_dir="ted_cache", allow_large=False):
    """Download one file of the pinned TED release, verified against Zenodo's size and md5
    (and this skill's pin, for the files it names) before it replaces anything. Returns the path."""
    files = release_files()
    if name not in files:
        raise NotFound(f"{name} is not a file of Zenodo record {ZENODO_RECORD}")
    size, md5 = files[name]
    if name in PINNED and PINNED[name][:2] != (size, md5):
        raise TedError(f"{name}: Zenodo now lists {size} bytes md5 {md5}, not the pinned {PINNED[name][:2]}")
    pin_sha = PINNED[name][2] if name in PINNED else None
    if size > MAX_DOWNLOAD and not allow_large:
        raise TedError(f"{name} is {size:,} bytes, over the {MAX_DOWNLOAD:,}-byte cap; pass allow_large=True to download it")
    os.makedirs(dest_dir, exist_ok=True)
    path = os.path.join(dest_dir, name)
    side = path + ".source.json"
    url = f"https://zenodo.org/records/{ZENODO_RECORD}/files/{urllib.parse.quote(name)}?download=1"
    if os.path.exists(path):
        n, m, s = _hash_file(path)
        if (n, m) == (size, md5) and pin_sha in (None, s):
            _sidecar(side, url, name, n, m, s)
            return path
    for attempt in range(1, 4):         # Zenodo sometimes ends a transfer early with no error
        fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".ted-", suffix=".part")
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            try:
                with os.fdopen(fd, "wb") as out, urllib.request.urlopen(req, timeout=120) as r:
                    if r.status != 200:
                        raise TedError(f"HTTP {r.status} for {url}")
                    got = 0
                    for block in iter(lambda: r.read(1 << 20), b""):
                        got += len(block)
                        if got > size:
                            raise TedError(f"{name}: more than the listed {size} bytes")
                        out.write(block)
            except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
                if attempt == 3:
                    raise TedError(f"{url}: {e}") from None
                continue
            n, m, s = _hash_file(tmp)
            if n < size and attempt < 3:
                continue
            if (n, m) != (size, md5):
                raise TedError(f"{name}: got {n} bytes md5 {m}, expected {size} bytes md5 {md5}")
            if pin_sha is not None and s != pin_sha:
                raise TedError(f"{name}: sha256 {s} is not the pinned {pin_sha}")
            _sidecar(side, url, name, n, m, s)
            os.replace(tmp, path)
            return path
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)


def _sidecar(side, url, name, n, m, s):
    meta = {"source": url, "zenodo_record": ZENODO_RECORD, "file": name, "size": n, "md5": m, "sha256": s}
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(side) or ".", prefix=".ted-", suffix=".json")
    with os.fdopen(fd, "w") as fh:
        json.dump(meta, fh, indent=1)
    os.replace(tmp, side)


def read_summary(path, allow_large=False):
    """Rows of a header-less TED domain-summary file (21 tab-separated columns), checked
    against its sidecar (size, md5, sha256) from the same bytes that are parsed. '-' becomes
    None. The file is read into memory, so files over MAX_DOWNLOAD need allow_large=True."""
    try:
        with open(path + ".source.json") as fh:
            meta = json.load(fh)
    except (OSError, ValueError) as e:
        raise TedError(f"{path}: no readable sidecar ({e}); download it with download()") from None
    cap = None if allow_large else MAX_DOWNLOAD
    with open(path, "rb") as fh:
        raw = fh.read() if cap is None else fh.read(cap + 1)
    if cap is not None and len(raw) > cap:
        raise TedError(f"{path} is over the {cap:,}-byte cap; pass allow_large=True")
    if len(raw) != meta.get("size") or hashlib.sha256(raw).hexdigest() != meta.get("sha256"):
        raise TedError(f"{path} doesn't match its sidecar; download it again")
    if os.path.basename(path) in PINNED and hashlib.sha256(raw).hexdigest() != PINNED[os.path.basename(path)][2]:
        raise TedError(f"{path} is not the pinned file")
    try:
        text = gzip.decompress(raw).decode("utf-8")
    except (OSError, EOFError, UnicodeDecodeError) as e:
        raise TedError(f"{path}: {e}") from None
    if text.endswith("\n"):
        text = text[:-1]
    rows = []
    for i, line in enumerate(text.split("\n"), 1):
        if line == "":
            raise TedError(f"{path}:{i}: blank line")
        f = line.split("\t")
        if len(f) != len(COLUMNS):
            raise TedError(f"{path}:{i}: {len(f)} columns, expected {len(COLUMNS)}")
        r = dict(zip(COLUMNS, f))
        pm = re.fullmatch(r"proteome-tax_id-([0-9]+)-([0-9]+)_v4", r["proteome_id"])
        if not pm:
            raise TedError(f"{path}:{i}: bad proteome_id {r['proteome_id']!r}")
        try:
            for k in ("nres_domain", "num_segments", *SS_FIELDS):
                r[k] = int(r[k])
            for k in ("plddt", "packing_density", "norm_rg"):
                r[k] = float(r[k])
        except ValueError as e:
            raise TedError(f"{path}:{i}: {e}") from None
        r["proteome_id"] = int(pm.group(1))
        rows.append(_domain(r, None, f"{path}:{i}"))
    if not rows:
        raise TedError(f"{path}: no rows")
    return rows
PYEOF
echo "wrote ted.py"
```

## Look up a protein's domains

```python
import ted

for d in ted.domains("P00533"):
    cath = "; ".join(f"{l} ({lev}, {m})" for l, lev, m in d["cath"]) or "no CATH label"
    print(d["ted_id"], d["chopping"], d["consensus_level"], f"pLDDT {d['plddt']:.1f}", "|", cath)

d8 = [d for d in ted.domains("A0A7M3WA57") if d["domain_number"] == 8][0]
print(d8["ted_id"], d8["chopping"], d8["cath"])

for acc in ["Q00000", "P0DTD1", "P04637-2"]:
    try:
        ted.domains(acc)
    except ted.TedError as e:
        print(type(e).__name__ + ":", e)
```

```text
AF-P00533-F1-model_v4_TED01 31-207 high pLDDT 92.0 | 3.80.20.20 (H, foldseek)
AF-P00533-F1-model_v4_TED02 703-793 medium pLDDT 76.7 | 3.30.200.20 (H, foldseek)
AF-P00533-F1-model_v4_TED03 796-989 medium pLDDT 86.7 | 1.10.510.10 (H, foldseek)
AF-A0A7M3WA57-F1-model_v4_TED08 857-950 [('2.60.40', 'T', 'foldseek'), ('2.60.40', 'T', 'foldclass')]
NotFound: Q00000: TED says it is not in AlphaFold DB
NotInTED: P0DTD1: TED holds no chain for this accession
TedError: 'P04637-2' is not a canonical UniProt accession (TED holds F1 models of canonical entries only)
```

EGFR's three consensus domains are its first extracellular (L1) domain and the two lobes of the
kinase domain. `domains()` checks every record: the `ted_id` and `uniprot_acc` must be the
accession asked for, `nres_domain` and `num_segments` must match `chopping`, segments must be
ordered and non-overlapping, and the CATH fields must line up. A record that fails raises
`TedError`; it is never dropped.

## Check TED's positions against today's UniProt sequence

```python
import ted

doms = ted.domains("P04637")
chk = ted.check_sequence("P04637", doms)
print({k: v for k, v in chk.items() if k != "sequence"})
seq = chk["sequence"]            # the sequence that was verified; don't fetch it again
for d in doms:
    part = "".join(seq[a - 1:b] for a, b in d["segments"])
    print(d["ted_id"], d["chopping"], part[:12] + "..." + part[-12:], len(part), "residues")
```

```text
{'accession': 'P04637', 'length': 393, 'md5': 'c133dfce69f606f20865e9008199f852', 'domains_checked': 1}
AF-P04637-F1-model_v4_TED01 109-287 FRLGFLHSGTAK...ACPGRDRRTEEE 179 residues
```

`check_sequence()` raises `SequenceChanged` when today's sequence isn't the one TED's model
used, either anywhere in the chain or within a domain. The TP53 domain is its DNA-binding
domain (residues 109 to 287).

## The three segmentation methods

TED's consensus comes from Chainsaw, Merizo and UniDoc. `chain()` returns each method's own
boundaries, which differ, sometimes widely:

```python
import ted

for c in ted.chain("P00533"):
    spans = [",".join(f"{a}-{b}" for a, b in dom) for dom in c["domains"]]
    print(f"{c['method']:<11} {len(c['domains'])} domains: {' | '.join(spans)}")
```

```text
chainsaw    3 domains: 30-206 | 236-328 | 701-986
merizo      5 domains: 26-256 | 257-345,551-566,583-635 | 346-550,567-582 | 702-794 | 795-1019
unidoc-ndr  9 domains: 26-210 | 211-262 | 263-294,594-635 | 295-330 | 331-505 | 506-537 | 538-593 | 702-792,989-1019 | 793-988
```

The consensus domains above (31-207, 703-793, 796-989) are the regions two or three methods
agree on, with TED's own boundaries. Use the consensus; the per-method lists show how
uncertain a boundary is. `chain()` also checks that all three methods describe the same chain
sequence (one `md5_chain`).

## Get the files

The release is Zenodo record **13908086** (version of 2024-10-31), CC BY 4.0. Zenodo lists an
md5 for every file. Most files are large: the whole domain summary,
`ted_365m.domain_summary.cath.globularity.taxid.tsv.gz`, is 19.9 GB, and the per-chain
segmentation 9.6 GB. `download()` refuses anything over 64 MB unless you pass
`allow_large=True`. The two small summaries are the 7,427 putative novel folds and the 6,433
high-symmetry folds, both in the same 21-column, header-less format as the full table.

This block downloads the novel-folds table, checks it against the size and md5 Zenodo lists
and against this skill's pin, writes it beside a sidecar (source URL, size, md5, sha256), and
parses every row:

```python
import collections, ted

path = ted.download("novel_folds_set.domain_summary.tsv.gz", "ted_cache")
rows = ted.read_summary(path)
print(len(rows), "putative novel-fold domains; first:", rows[0]["ted_id"], rows[0]["chopping"])
print("consensus:", dict(collections.Counter(r["consensus_level"] for r in rows)))
print("with a CATH label:", sum(1 for r in rows if r["cath"]))
life = collections.Counter(r["tax_lineage"].split(",")[1]
                           if (r["tax_lineage"] or "").startswith("cellular_organisms,") else "other or none"
                           for r in rows)
print("by domain of life:", life.most_common())
print(open(path + ".source.json").read())
```

```text
7427 putative novel-fold domains; first: AF-A0A7M3WA57-F1-model_v4_TED05 479-622
consensus: {'high': 3873, 'medium': 3554}
with a CATH label: 0
by domain of life: [('Bacteria', 4982), ('Eukaryota', 1838), ('Archaea', 377), ('other or none', 230)]
{
 "source": "https://zenodo.org/records/13908086/files/novel_folds_set.domain_summary.tsv.gz?download=1",
 "zenodo_record": "13908086",
 "file": "novel_folds_set.domain_summary.tsv.gz",
 "size": 716612,
 "md5": "0b916cd1b666d2334787c807c7c96d55",
 "sha256": "49653b77e56f8aeb96a994ca4a2136495dda1fccd47e1888c2d488991793c6c6"
}
```

The file is sorted by novelty, so the first row is TED's most novel fold. None has a CATH
label, as expected for folds CATH doesn't hold. The lineage column is `-` (returned as
`None`) for 24 rows and `unclassified_entries,…` for 206, so the block counts those apart. For the multi-GB files, the same `download()`
call with `allow_large=True` fetches and verifies them, and `read_summary()` reads the
domain-summary format; it loads the whole file, so for the 19.9 GB table stream it with
`gzip.open` and split each line on tabs instead, keeping the same column order.

## Joining to other skills

- **To the model:** `af_model` is the AlphaFold DB model id (`AF-P00533-F1-model_v4`); the
  [`alphafold`](../alphafold/SKILL.md) skill fetches models by UniProt accession, and its
  current files are version 6. Before cutting a domain out by `segments`, run
  `check_sequence()`, then check the model you downloaded: its sequence (AlphaFold DB's
  `sequenceChecksum`, or the md5 of its `uniprotSequence`) must equal the verified md5, and it
  must cover `uniprotStart` 1 to `uniprotEnd` equal to the verified length. Only then are the
  model's residue numbers TED's positions.
- **To sequence families:** [`interpro`](../interpro/SKILL.md) positions are UniProt positions
  on the current sequence; compare them with TED's only after `check_sequence()` passes.
- **To the protein:** join on the UniProt accession, never the gene name;
  [`uniprot`](../uniprot/SKILL.md) resolves names to accessions.
- **To CATH:** `cath` labels are CATH superfamily (`H`) or fold (`T`) codes. A CATH skill
  (being added to the registry) can name them; join on the full code string.
- **To species:** `taxon_id` is an NCBI taxon id; join on the number, not the name.

## Try it

**Data:** the live TED API (CC BY 4.0), UniProt REST, and the novel-folds file from Zenodo
record 13908086 (717 KB): TP53 (P04637), EGFR (P00533), A0A7M3WA57, and the accessions
Q00000 (not in AlphaFold DB) and P0DTD1 (no chain in TED). **Run:** the block writes its own
copy of the helper in a fresh directory, checks live replies, then checks that malformed or
failing replies (served by stubs) raise instead of reading as "no domains". **Expect:**
`all checks passed`.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > ted.py <<'PYEOF'
"""ted.py - TED (The Encyclopedia of Domains, CC BY 4.0) lookups with checked replies.

TED splits AlphaFold DB v4 models (the F1 model of each UniProt entry) into
predicted structural domains. Every reply is checked before it is used.
NotFound is TED's own 404 for the accession you asked for; NotInTED is an
accession TED answers for but holds no chain for; any other failure raises
TedError. Nothing here turns a failure into an empty result.
"""
import gzip, hashlib, http.client, json, math, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

API = "https://ted.cathdb.info/api/v1"
UNIPROT = "https://rest.uniprot.org/uniprotkb"
ZENODO_RECORD = "13908086"      # TED data release, version of 2024-10-31 (CC BY 4.0)
ZENODO = f"https://zenodo.org/api/records/{ZENODO_RECORD}"
UA = "heurekaskills-ted/1.0 (+https://heurekaskills.com/ted/)"
PAGE = 100                      # the API's default and the size this helper pages by
MAX_REPLY = 16 * 1024 * 1024    # no API reply this skill reads is larger
MAX_DOWNLOAD = 64 * 1024 * 1024 # refuse the multi-GB release files unless asked
# Release files this skill reads: size and md5 as Zenodo listed them, and the sha256
# measured on the downloaded bytes, all on 2026-12-15.
PINNED = {
    "novel_folds_set.domain_summary.tsv.gz": (716612, "0b916cd1b666d2334787c807c7c96d55",
        "49653b77e56f8aeb96a994ca4a2136495dda1fccd47e1888c2d488991793c6c6"),
    "high_symmetry_folds_set.domain_summary.tsv.gz": (531932, "126ef69099e20aaac597c452a820fd42",
        "bb8ac3d16d94ea38047e1666401749900a1a71110d58350731083fd79c4ced22"),
}
ACC_RE = re.compile(r"\A(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})\Z")
MD5_RE = re.compile(r"\A[0-9a-f]{32}\Z")
CATH_RE = re.compile(r"\A[1-6](?:\.[0-9]+){2,3}\Z")
SEG_RE = re.compile(r"\A([0-9]+)-([0-9]+)\Z")
SS_FIELDS = ("num_helix_strand_turn", "num_helix", "num_strand", "num_helix_strand", "num_turn")
COLUMNS = ("ted_id", "md5_domain", "consensus_level", "chopping", "nres_domain", "num_segments",
           "plddt", *SS_FIELDS, "proteome_id", "cath_label", "cath_assignment_level",
           "cath_assignment_method", "packing_density", "norm_rg", "tax_common_name",
           "tax_scientific_name", "tax_lineage")


class TedError(Exception):
    """A reply or file failed a check; never read it as 'no domains'."""


class NotFound(TedError):
    """TED's 404 for this accession: 'not found in AlphaFold DB'."""


class NotInTED(TedError):
    """TED answers 200 but holds no chain for this accession (isoform, unmodelled, too long)."""


class SequenceChanged(TedError):
    """The current UniProt sequence differs from the one TED's v4 model was built on."""


def accession(acc):
    """A canonical UniProt accession in upper case; isoforms (P04637-2) are refused."""
    if not isinstance(acc, str):
        raise TedError(f"accession must be a string, got {acc!r}")
    a = acc.strip().upper()
    if not ACC_RE.match(a):
        raise TedError(f"{acc!r} is not a canonical UniProt accession (TED holds F1 models of canonical entries only)")
    return a


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise TedError(f"duplicate JSON key {k!r}")
        d[k] = v
    return d


def _bad_constant(c):
    raise TedError(f"invalid JSON constant {c}")


def _get(url, accept="application/json", tries=4):
    """GET with retries on 429/5xx/connection errors; returns (status, content_type, body)."""
    last = None
    for i in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.status, r.headers.get("Content-Type", ""), _read(r)
        except urllib.error.HTTPError as e:
            body = _read(e)
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                last = TedError(f"HTTP {e.code} from {url}")
                time.sleep(2 * (i + 1))
                continue
            return e.code, e.headers.get("Content-Type", ""), body
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = TedError(f"{url}: {e}")
            time.sleep(2 * (i + 1))
    raise last


def _read(r):
    body = r.read(MAX_REPLY + 1)
    if len(body) > MAX_REPLY:
        raise TedError(f"reply larger than {MAX_REPLY} bytes")
    cl = r.headers.get("Content-Length")
    if cl is not None and cl.isdigit() and int(cl) != len(body):
        raise TedError(f"short reply: {len(body)} of {cl} bytes")
    return body


def _json(status, ctype, body, url):
    if ctype.split(";")[0].strip().lower() != "application/json":
        raise TedError(f"HTTP {status} from {url} with content type {ctype!r}, not JSON")
    try:
        return json.loads(body.decode("utf-8"), object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
    except (UnicodeDecodeError, ValueError) as e:
        raise TedError(f"bad JSON from {url}: {e}") from None


def _paged(path, acc):
    """Every record from a TED list endpoint. The reply's `count` is the size of
    that page, not a total (measured 2026-12-15), so paging stops at a short page."""
    out, skip = [], 0
    while True:
        url = f"{API}/{path}/{urllib.parse.quote(acc)}?skip={skip}&limit={PAGE}"
        status, ctype, body = _get(url)
        d = _json(status, ctype, body, url)
        if status == 404:
            if out or skip:
                raise TedError(f"{acc}: HTTP 404 after {len(out)} records were returned")
            if d == {"detail": f"UniProt accession '{acc}' not found in AlphaFold DB"}:
                raise NotFound(f"{acc}: TED says it is not in AlphaFold DB")
            raise TedError(f"HTTP 404 from {url}: {d!r}")
        if status != 200:
            raise TedError(f"HTTP {status} from {url}: {d!r}")
        if not isinstance(d, dict) or set(d) != {"data", "count"} or not isinstance(d["data"], list) \
                or type(d["count"]) is not int or d["count"] != len(d["data"]):
            raise TedError(f"unexpected reply shape from {url}")
        if len(d["data"]) > PAGE:
            raise TedError(f"{url}: {len(d['data'])} rows for limit {PAGE}")
        out.extend(d["data"])
        if len(d["data"]) < PAGE:
            return out
        skip += PAGE


def _segments(chopping, where):
    if not isinstance(chopping, str) or not chopping:
        raise TedError(f"{where}: empty chopping")
    segs = []
    for part in chopping.split("_"):
        m = SEG_RE.match(part)
        if not m:
            raise TedError(f"{where}: bad segment {part!r} in {chopping!r}")
        a, b = int(m.group(1)), int(m.group(2))
        if a < 1 or b < a or (segs and a <= segs[-1][1]):
            raise TedError(f"{where}: segments out of order or overlapping in {chopping!r}")
        segs.append((a, b))
    return segs


def _int(v, where, lo=0):
    if type(v) is not int or v < lo:
        raise TedError(f"{where}: expected an integer >= {lo}, got {v!r}")
    return v


def _num(v, where, lo=None, hi=None):
    if type(v) not in (int, float) or not math.isfinite(v) or (lo is not None and v < lo) or (hi is not None and v > hi):
        raise TedError(f"{where}: expected a number in range, got {v!r}")
    return float(v)


def _cath(label, level, method, where):
    """CATH assignments as a list of (label, level, method); [] when TED gives '-'.
    The live API still serves some pre-fix labels like '2.60.40,2.60.40' with
    method 'foldseek,foldclass' (Zenodo version 5 removed these); both are kept."""
    if not all(isinstance(x, str) for x in (label, level, method)):
        raise TedError(f"{where}: CATH fields must be text, got {label!r} {level!r} {method!r}")
    if (label, level, method) == ("-", "-", "-"):
        return []
    labels, methods = label.split(","), method.split(",")
    levels = level.split(",")
    if len(levels) == 1:
        levels = levels * len(labels)
    if not (len(labels) == len(levels) == len(methods)):
        raise TedError(f"{where}: CATH fields don't line up: {label!r} {level!r} {method!r}")
    out = []
    for lab, lev, met in zip(labels, levels, methods):
        if not CATH_RE.match(lab) or lev not in ("H", "T") or met not in ("foldseek", "foldclass"):
            raise TedError(f"{where}: bad CATH assignment {lab!r} {lev!r} {met!r}")
        if (lev == "H") != (lab.count(".") == 3):
            raise TedError(f"{where}: CATH level {lev} doesn't match label {lab!r}")
        out.append((lab, lev, met))
    return out


def _domain(r, acc, where):
    """Check one domain record (API dict, or a file row parsed into the same keys)."""
    m = re.match(r"\AAF-([A-Z0-9]+)-F1-model_v4_TED([0-9]{2,})\Z", str(r.get("ted_id", "")))
    if not m or (acc is not None and m.group(1) != acc):
        raise TedError(f"{where}: ted_id {r.get('ted_id')!r} is not a TED domain of {acc or 'an F1 v4 model'}")
    tid = r["ted_id"]
    if acc is not None and r.get("uniprot_acc") != acc:
        raise TedError(f"{tid}: uniprot_acc {r.get('uniprot_acc')!r} is not {acc}")
    if not MD5_RE.match(str(r.get("md5_domain", ""))):
        raise TedError(f"{tid}: bad md5_domain {r.get('md5_domain')!r}")
    if r.get("consensus_level") not in ("high", "medium"):
        raise TedError(f"{tid}: consensus_level {r.get('consensus_level')!r} is not high or medium")
    segs = _segments(r.get("chopping"), tid)
    nres = _int(r.get("nres_domain"), f"{tid} nres_domain", 1)
    if _int(r.get("num_segments"), f"{tid} num_segments", 1) != len(segs):
        raise TedError(f"{tid}: num_segments {r['num_segments']} but chopping has {len(segs)}")
    if nres != sum(b - a + 1 for a, b in segs):
        raise TedError(f"{tid}: nres_domain {nres} doesn't match chopping {r['chopping']}")
    for f in SS_FIELDS:
        _int(r.get(f), f"{tid} {f}")
    return {
        "ted_id": tid, "uniprot_acc": m.group(1), "af_model": tid.rsplit("_TED", 1)[0],
        "domain_number": int(m.group(2)), "md5_domain": r["md5_domain"],
        "consensus_level": r["consensus_level"], "chopping": r["chopping"], "segments": segs,
        "nres_domain": nres, "plddt": _num(r.get("plddt"), f"{tid} plddt", 0, 100),
        "cath": _cath(r.get("cath_label"), r.get("cath_assignment_level"), r.get("cath_assignment_method"), tid),
        "packing_density": _num(r.get("packing_density"), f"{tid} packing_density", 0),
        "norm_rg": _num(r.get("norm_rg"), f"{tid} norm_rg", 0),
        **{f: r[f] for f in SS_FIELDS},
        "taxon_id": r["proteome_id"],
        **{f: _text(r.get(f), f"{tid} {f}") for f in ("tax_common_name", "tax_scientific_name", "tax_lineage")},
    }


def _text(v, where):
    """A text field; TED writes '-' for a missing value, returned here as None."""
    if not isinstance(v, str) or v == "":
        raise TedError(f"{where}: expected text, got {v!r}")
    return None if v == "-" else v


def chain(acc):
    """TED's per-method segmentations of the accession's F1 v4 chain (chainparse).
    Raises NotInTED when TED holds no chain for it."""
    acc = accession(acc)
    rows = _paged("uniprot/chainparse", acc)
    if not rows:
        raise NotInTED(f"{acc}: TED holds no chain for this accession")
    want = f"AF-{acc}-F1-model_v4"
    md5s, out, seen = set(), [], set()
    for r in rows:
        if not isinstance(r, dict) or r.get("af_id") != want or r.get("uniprot_acc") != acc:
            raise TedError(f"{acc}: chainparse row is not for {want}: {r!r}"[:300])
        if r.get("method") not in ("chainsaw", "merizo", "unidoc-ndr") or r["method"] in seen:
            raise TedError(f"{acc}: unexpected or repeated method {r.get('method')!r}")
        seen.add(r["method"])
        if not MD5_RE.match(str(r.get("md5_chain", ""))):
            raise TedError(f"{acc}: bad md5_chain {r.get('md5_chain')!r}")
        md5s.add((r["md5_chain"], r.get("nres_chain")))
        nres = _int(r.get("nres_chain"), f"{acc} nres_chain", 1)
        if not isinstance(r.get("chopping"), str):
            raise TedError(f"{acc}: {r['method']} row has no chopping")
        doms = [_segments(c, f"{acc} {r['method']}") for c in r["chopping"].split(",")] if r["chopping"] else []
        if _int(r.get("num_domains"), f"{acc} num_domains") != len(doms):
            raise TedError(f"{acc}: {r['method']} num_domains {r['num_domains']} but chopping has {len(doms)}")
        if any(b > nres for d in doms for _, b in d):
            raise TedError(f"{acc}: {r['method']} domain runs past residue {nres}")
        spans = sorted(seg for d in doms for seg in d)
        if any(a <= prev_b for (_, prev_b), (a, _) in zip(spans, spans[1:])):
            raise TedError(f"{acc}: {r['method']} domains overlap in {r['chopping']}")
        out.append({"method": r["method"], "nres_chain": nres, "md5_chain": r["md5_chain"],
                    "domains": doms, "score": _num(r.get("score"), f"{acc} score")})
    if len(md5s) != 1:
        raise TedError(f"{acc}: methods disagree on the chain sequence md5 or length")
    return out


def _chain_for(acc, doms):
    """chain(acc) after domains were found; a missing chain then means TED's endpoints
    disagree, which is an error, not absence."""
    try:
        return chain(acc)
    except (NotInTED, NotFound) as e:
        raise TedError(f"{acc}: TED endpoints disagree: {len(doms)} domain(s) but chainparse says: {e}") from None


def domains(acc):
    """TED consensus domains of the accession's AlphaFold DB v4 F1 model, sorted by domain
    number, each checked to lie within TED's chain length. [] means TED holds the chain and
    found no consensus domain in it; an accession
    TED holds no chain for raises NotInTED, and one AlphaFold DB lacks raises NotFound."""
    acc = accession(acc)
    out, seen = [], set()
    for r in _paged("uniprot/summary", acc):
        if not isinstance(r, dict):
            raise TedError(f"{acc}: domain record is not an object")
        d = _domain(r, acc, acc)
        if type(r.get("proteome_id")) is not int or r["proteome_id"] < 1:
            raise TedError(f"{d['ted_id']}: proteome_id {r.get('proteome_id')!r} is not a taxon id")
        if not isinstance(r.get("interactions"), list):
            raise TedError(f"{d['ted_id']}: interactions is not a list")
        if d["ted_id"] in seen:
            raise TedError(f"{acc}: {d['ted_id']} repeated across pages")
        seen.add(d["ted_id"])
        out.append(d)
    if not out:
        chain(acc)          # raises NotInTED unless TED holds the chain
        return []
    nres = _chain_for(acc, out)[0]["nres_chain"]
    for d in out:
        if d["segments"][-1][1] > nres:
            raise TedError(f"{d['ted_id']}: {d['chopping']} runs past the {nres}-residue chain")
    return sorted(out, key=lambda d: d["domain_number"])


def uniprot_sequence(acc):
    """The current canonical UniProt sequence for acc (FASTA from rest.uniprot.org)."""
    acc = accession(acc)
    url = f"{UNIPROT}/{acc}.fasta"
    status, ctype, body = _get(url, accept="text/plain")
    if status != 200 or not ctype.startswith("text/plain"):
        raise TedError(f"HTTP {status} ({ctype}) for {url}")
    text = body.decode("ascii", "strict")
    head, _, rest = text.partition("\n")
    if not re.match(rf"\A>(?:sp|tr)\|{acc}\|", head):
        raise TedError(f"{url}: FASTA header is not for {acc}: {head[:80]!r}")
    seq = rest.replace("\n", "")
    if not re.fullmatch(r"[ACDEFGHIKLMNPQRSTVWYUOXBZ]+", seq):
        raise TedError(f"{url}: sequence has unexpected characters")
    return seq


def check_sequence(acc, doms=None):
    """Confirm TED's positions still fit today's UniProt sequence: the chain md5 TED
    recorded must equal md5(current sequence), and each domain's md5 must equal the md5
    of its residues cut from that sequence. Raises SequenceChanged otherwise. The returned
    dict carries the verified `sequence`: slice that, not a second download."""
    acc = accession(acc)
    doms = domains(acc) if doms is None else doms
    seq = uniprot_sequence(acc)
    ch = _chain_for(acc, doms)[0] if doms else chain(acc)[0]
    ted_md5 = ch["md5_chain"]
    if len(seq) != ch["nres_chain"] or hashlib.md5(seq.encode()).hexdigest() != ted_md5:
        raise SequenceChanged(f"{acc}: UniProt sequence (length {len(seq)}) is not the one TED's v4 model used; "
                              "don't map TED positions onto it")
    for d in doms:
        if d["uniprot_acc"] != acc:
            raise TedError(f"{d['ted_id']} is not a domain of {acc}")
        if d["segments"][-1][1] > len(seq):
            raise TedError(f"{d['ted_id']}: {d['chopping']} runs past residue {len(seq)}")
        part = "".join(seq[a - 1:b] for a, b in d["segments"])
        if hashlib.md5(part.encode()).hexdigest() != d["md5_domain"]:
            raise SequenceChanged(f"{d['ted_id']}: residues {d['chopping']} of today's sequence don't match TED's md5")
    return {"accession": acc, "length": len(seq), "md5": ted_md5, "domains_checked": len(doms), "sequence": seq}


# ---- release files on Zenodo ----------------------------------------------------------

def release_files():
    """{file name: (size, md5)} for the pinned Zenodo record, after checking its id and licence."""
    status, ctype, body = _get(ZENODO)
    d = _json(status, ctype, body, ZENODO)
    if status != 200 or not isinstance(d, dict) or str(d.get("id")) != ZENODO_RECORD:
        raise TedError(f"Zenodo record {ZENODO_RECORD} not returned (HTTP {status})")
    lic = (d.get("metadata") or {}).get("license") or {}
    if lic.get("id") != "cc-by-4.0":
        raise TedError(f"Zenodo record licence is {lic!r}, not cc-by-4.0")
    out = {}
    for f in d.get("files") or []:
        ck = str(f.get("checksum", ""))
        if not ck.startswith("md5:") or not MD5_RE.match(ck[4:]) or type(f.get("size")) is not int:
            raise TedError(f"Zenodo file entry malformed: {f!r}"[:200])
        out[f["key"]] = (f["size"], ck[4:])
    if not out:
        raise TedError("Zenodo record lists no files")
    return out


def _hash_file(path):
    md5, sha, n = hashlib.md5(), hashlib.sha256(), 0
    with open(path, "rb") as fh:
        for block in iter(lambda: fh.read(1 << 20), b""):
            md5.update(block); sha.update(block); n += len(block)
    return n, md5.hexdigest(), sha.hexdigest()


def download(name, dest_dir="ted_cache", allow_large=False):
    """Download one file of the pinned TED release, verified against Zenodo's size and md5
    (and this skill's pin, for the files it names) before it replaces anything. Returns the path."""
    files = release_files()
    if name not in files:
        raise NotFound(f"{name} is not a file of Zenodo record {ZENODO_RECORD}")
    size, md5 = files[name]
    if name in PINNED and PINNED[name][:2] != (size, md5):
        raise TedError(f"{name}: Zenodo now lists {size} bytes md5 {md5}, not the pinned {PINNED[name][:2]}")
    pin_sha = PINNED[name][2] if name in PINNED else None
    if size > MAX_DOWNLOAD and not allow_large:
        raise TedError(f"{name} is {size:,} bytes, over the {MAX_DOWNLOAD:,}-byte cap; pass allow_large=True to download it")
    os.makedirs(dest_dir, exist_ok=True)
    path = os.path.join(dest_dir, name)
    side = path + ".source.json"
    url = f"https://zenodo.org/records/{ZENODO_RECORD}/files/{urllib.parse.quote(name)}?download=1"
    if os.path.exists(path):
        n, m, s = _hash_file(path)
        if (n, m) == (size, md5) and pin_sha in (None, s):
            _sidecar(side, url, name, n, m, s)
            return path
    for attempt in range(1, 4):         # Zenodo sometimes ends a transfer early with no error
        fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".ted-", suffix=".part")
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            try:
                with os.fdopen(fd, "wb") as out, urllib.request.urlopen(req, timeout=120) as r:
                    if r.status != 200:
                        raise TedError(f"HTTP {r.status} for {url}")
                    got = 0
                    for block in iter(lambda: r.read(1 << 20), b""):
                        got += len(block)
                        if got > size:
                            raise TedError(f"{name}: more than the listed {size} bytes")
                        out.write(block)
            except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
                if attempt == 3:
                    raise TedError(f"{url}: {e}") from None
                continue
            n, m, s = _hash_file(tmp)
            if n < size and attempt < 3:
                continue
            if (n, m) != (size, md5):
                raise TedError(f"{name}: got {n} bytes md5 {m}, expected {size} bytes md5 {md5}")
            if pin_sha is not None and s != pin_sha:
                raise TedError(f"{name}: sha256 {s} is not the pinned {pin_sha}")
            _sidecar(side, url, name, n, m, s)
            os.replace(tmp, path)
            return path
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)


def _sidecar(side, url, name, n, m, s):
    meta = {"source": url, "zenodo_record": ZENODO_RECORD, "file": name, "size": n, "md5": m, "sha256": s}
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(side) or ".", prefix=".ted-", suffix=".json")
    with os.fdopen(fd, "w") as fh:
        json.dump(meta, fh, indent=1)
    os.replace(tmp, side)


def read_summary(path, allow_large=False):
    """Rows of a header-less TED domain-summary file (21 tab-separated columns), checked
    against its sidecar (size, md5, sha256) from the same bytes that are parsed. '-' becomes
    None. The file is read into memory, so files over MAX_DOWNLOAD need allow_large=True."""
    try:
        with open(path + ".source.json") as fh:
            meta = json.load(fh)
    except (OSError, ValueError) as e:
        raise TedError(f"{path}: no readable sidecar ({e}); download it with download()") from None
    cap = None if allow_large else MAX_DOWNLOAD
    with open(path, "rb") as fh:
        raw = fh.read() if cap is None else fh.read(cap + 1)
    if cap is not None and len(raw) > cap:
        raise TedError(f"{path} is over the {cap:,}-byte cap; pass allow_large=True")
    if len(raw) != meta.get("size") or hashlib.sha256(raw).hexdigest() != meta.get("sha256"):
        raise TedError(f"{path} doesn't match its sidecar; download it again")
    if os.path.basename(path) in PINNED and hashlib.sha256(raw).hexdigest() != PINNED[os.path.basename(path)][2]:
        raise TedError(f"{path} is not the pinned file")
    try:
        text = gzip.decompress(raw).decode("utf-8")
    except (OSError, EOFError, UnicodeDecodeError) as e:
        raise TedError(f"{path}: {e}") from None
    if text.endswith("\n"):
        text = text[:-1]
    rows = []
    for i, line in enumerate(text.split("\n"), 1):
        if line == "":
            raise TedError(f"{path}:{i}: blank line")
        f = line.split("\t")
        if len(f) != len(COLUMNS):
            raise TedError(f"{path}:{i}: {len(f)} columns, expected {len(COLUMNS)}")
        r = dict(zip(COLUMNS, f))
        pm = re.fullmatch(r"proteome-tax_id-([0-9]+)-([0-9]+)_v4", r["proteome_id"])
        if not pm:
            raise TedError(f"{path}:{i}: bad proteome_id {r['proteome_id']!r}")
        try:
            for k in ("nres_domain", "num_segments", *SS_FIELDS):
                r[k] = int(r[k])
            for k in ("plddt", "packing_density", "norm_rg"):
                r[k] = float(r[k])
        except ValueError as e:
            raise TedError(f"{path}:{i}: {e}") from None
        r["proteome_id"] = int(pm.group(1))
        rows.append(_domain(r, None, f"{path}:{i}"))
    if not rows:
        raise TedError(f"{path}: no rows")
    return rows
PYEOF
cat > checks.py <<'PYEOF'
import gzip, hashlib, io, json, os, sys
import ted

failures = []
def ok(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        failures.append(msg)

def raises(exc, fn, msg, text=None):
    try:
        fn()
    except exc as e:
        if type(e) is not exc and exc is ted.TedError:
            ok(False, f"{msg} (raised {type(e).__name__}, expected exactly TedError)")
        elif text is not None and text not in str(e):
            ok(False, f"{msg} (message {str(e)[:120]!r} lacks {text!r})")
        else:
            ok(True, msg)
        return
    except Exception as e:
        ok(False, f"{msg} (raised {type(e).__name__}: {e})")
        return
    ok(False, f"{msg} (nothing raised)")

STUB_ONLY = os.environ.get("TED_STUB_ONLY") == "1"
real_get, real_urlopen = ted._get, ted.urllib.request.urlopen

# ---- live: TED API, UniProt and the Zenodo release ------------------------------------
if not STUB_ONLY:
    p53 = ted.domains("P04637")
    ok([d["ted_id"] for d in p53] == ["AF-P04637-F1-model_v4_TED01"], "P04637 has one TED domain, TED01")
    d = p53[0]
    ok((d["chopping"], d["segments"], d["nres_domain"]) == ("109-287", [(109, 287)], 179), "TP53 DNA-binding domain is residues 109-287 (179 residues)")
    ok(d["cath"] == [("2.60.40.720", "H", "foldseek")] and d["consensus_level"] == "high", "TP53 TED01 is CATH 2.60.40.720 (H, foldseek), high consensus")
    ok(d["af_model"] == "AF-P04637-F1-model_v4" and d["taxon_id"] == 9606 and 90 < d["plddt"] <= 100, "model id, taxon and pLDDT are carried")

    egfr = ted.domains("p00533")
    ok([x["chopping"] for x in egfr] == ["31-207", "703-793", "796-989"], "EGFR (asked in lower case) has three domains: 31-207, 703-793, 796-989")
    ted.PAGE = 2
    egfr2 = ted.domains("P00533")
    ted.PAGE = 100
    ok([x["ted_id"] for x in egfr2] == [x["ted_id"] for x in egfr], "paging two at a time collects the same three domains")
    chk = ted.check_sequence("P00533", egfr)
    ok({k: v for k, v in chk.items() if k != "sequence"} == {"accession": "P00533", "length": 1210, "md5": "99d03b567dbcdd7fb0dd21fb40d5d283", "domains_checked": 3}
       and len(chk["sequence"]) == 1210,
       "EGFR's UniProt sequence still matches TED's chain md5 and all three domain md5s")
    ch = ted.chain("P00533")
    ok(sorted((c["method"], len(c["domains"])) for c in ch) == [("chainsaw", 3), ("merizo", 5), ("unidoc-ndr", 9)],
       "the three segmentation methods give 3, 5 and 9 domains for EGFR")

    raises(ted.NotFound, lambda: ted.domains("Q00000"), "Q00000 is TED's documented not-found reply", "not in AlphaFold DB")
    raises(ted.NotInTED, lambda: ted.domains("P0DTD1"), "P0DTD1 (no chain in TED) raises NotInTED, not []")
    raises(ted.TedError, lambda: ted.domains("P04637-2"), "an isoform accession is refused before asking", "canonical")

    leg = {x["ted_id"][-5:]: x for x in ted.domains("A0A7M3WA57")}
    ok(len(leg) == 9 and leg["TED08"]["cath"] == [("2.60.40", "T", "foldseek"), ("2.60.40", "T", "foldclass")],
       "the API's pre-fix double label on A0A7M3WA57 TED08 is kept as two assignments")
    ok(leg["TED01"]["cath"] == [] and leg["TED04"]["segments"] == [(419, 464), (639, 673)], "no-CATH domains give [] and a discontinuous domain gives two segments")

    path = ted.download("novel_folds_set.domain_summary.tsv.gz", "cache")
    meta = json.load(open(path + ".source.json"))
    ok((meta["size"], meta["md5"], meta["sha256"]) == ted.PINNED["novel_folds_set.domain_summary.tsv.gz"], "novel-folds file matches the pinned size, md5 and sha256")
    rows = ted.read_summary(path)
    ok(len(rows) == 7427 and rows[0]["ted_id"] == "AF-A0A7M3WA57-F1-model_v4_TED05" and rows[0]["chopping"] == "479-622",
       "novel-folds table has 7,427 rows, first AF-A0A7M3WA57-F1-model_v4_TED05 (479-622)")
    ok(not any(r["cath"] for r in rows) and rows[0]["taxon_id"] == 2163009, "no novel fold carries a CATH label; taxon ids parse from proteome ids")
    mtime = os.stat(path).st_mtime_ns
    ted.download("novel_folds_set.domain_summary.tsv.gz", "cache")
    ok(os.stat(path).st_mtime_ns == mtime, "a verified cached file is reused, not downloaded again")
    raises(ted.TedError, lambda: ted.download("ted_365m.domain_summary.cath.globularity.taxid.tsv.gz", "cache"),
           "the 19.9 GB summary is refused without allow_large", "allow_large")

# ---- stubs: every failure must raise, never read as 'no domains' ------------------------
def rec(**kw):
    r = {"ted_id": "AF-P12345-F1-model_v4_TED01", "uniprot_acc": "P12345", "md5_domain": "0" * 32,
         "consensus_level": "high", "chopping": "10-20", "nres_domain": 11, "num_segments": 1, "plddt": 90.0,
         "num_helix_strand_turn": 1, "num_helix": 1, "num_strand": 0, "num_helix_strand": 1, "num_turn": 0,
         "proteome_id": 9606, "cath_label": "-", "cath_assignment_level": "-", "cath_assignment_method": "-",
         "packing_density": 11.0, "norm_rg": 0.3, "tax_common_name": "Human", "tax_scientific_name": "Homo sapiens",
         "tax_lineage": "x", "interactions": []}
    r.update(kw)
    return r

def page(*rs):
    return json.dumps({"data": list(rs), "count": len(rs)}).encode()

crow = {"af_id": "AF-P12345-F1-model_v4", "uniprot_acc": "P12345", "method": "chainsaw", "md5_chain": "a" * 32,
        "nres_chain": 50, "num_domains": 0, "chopping": "", "score": 0.1, "id": 1}

def serve(routes):
    """Replace ted._get with a router: substring of the URL -> (status, ctype, body) or a list of them."""
    calls = []
    routes = dict(routes)
    if "uniprot/summary/P12345" in routes and "uniprot/chainparse/P12345" not in routes:
        routes["uniprot/chainparse/P12345"] = (200, J, page(dict(crow, nres_chain=1000)))
    def fake(url, accept="application/json", tries=4):
        calls.append(url)
        for key, reply in routes.items():
            if key in url:
                if isinstance(reply, list):
                    return reply.pop(0)
                return reply
        raise AssertionError(f"unexpected URL {url}")
    ted._get = fake
    return calls

J = "application/json"
def summary_with(body, status=200, ctype=J):
    serve({"uniprot/summary/P12345": (status, ctype, body)})

summary_with(b"<html>oops</html>", 200, "text/html")
raises(ted.TedError, lambda: ted.domains("P12345"), "an HTML 200 is an error, not 'no domains'")
summary_with(json.dumps({"detail": "Internal error"}).encode(), 404)
raises(ted.TedError, lambda: ted.domains("P12345"), "a 404 with another detail is not NotFound")
summary_with(json.dumps({"detail": "UniProt accession 'Q99999' not found in AlphaFold DB"}).encode(), 404)
raises(ted.TedError, lambda: ted.domains("P12345"), "a 404 naming another accession is not NotFound")
summary_with(json.dumps({"detail": "UniProt accession 'P12345' not found in AlphaFold DB"}).encode(), 404)
raises(ted.NotFound, lambda: ted.domains("P12345"), "the exact 404 for P12345 is NotFound")
summary_with(json.dumps({"data": [rec()], "count": 5}).encode())
raises(ted.TedError, lambda: ted.domains("P12345"), "count disagreeing with data is refused")
summary_with(json.dumps({"data": [rec()], "count": 1, "error": "x"}).encode())
raises(ted.TedError, lambda: ted.domains("P12345"), "an extra key in the reply is refused")
summary_with(b'{"data": [], "data": [], "count": 0}')
raises(ted.TedError, lambda: ted.domains("P12345"), "duplicate JSON keys are refused", "duplicate")
summary_with(page(rec(interactions=[float("nan")])))
raises(ted.TedError, lambda: ted.domains("P12345"), "NaN in JSON is refused", "invalid JSON constant")
summary_with(page(rec()), 200, "text/plain")
raises(ted.TedError, lambda: ted.domains("P12345"), "a JSON body labelled text/plain is refused", "not JSON")
serve({})
raises(ted.TedError, lambda: ted.domains("P04637-2"), "an isoform accession is refused before any request", "canonical")
raises(ted.TedError, lambda: ted.domains("P0463"), "a malformed accession is refused before any request", "canonical")

bad = {
    "a domain of another accession": rec(ted_id="AF-Q99999-F1-model_v4_TED01"),
    "an F2 fragment id": rec(ted_id="AF-P12345-F2-model_v4_TED01"),
    "uniprot_acc that isn't the one asked": rec(uniprot_acc="Q99999"),
    "nres not matching the chopping": rec(nres_domain=12),
    "num_segments not matching the chopping": rec(num_segments=2),
    "overlapping segments": rec(chopping="10-20_15-30", nres_domain=27, num_segments=2),
    "a segment ending before it starts": rec(chopping="20-10"),
    "a zero start": rec(chopping="0-10"),
    "consensus 'low'": rec(consensus_level="low"),
    "pLDDT above 100": rec(plddt=120.0),
    "a boolean secondary-structure count": rec(num_helix=True),
    "a bad md5": rec(md5_domain="xyz"),
    "a CATH label with no method": rec(cath_label="2.60.40.720", cath_assignment_level="H", cath_assignment_method="-"),
    "level H on a fold-level label": rec(cath_label="2.60.40", cath_assignment_level="H", cath_assignment_method="foldseek"),
    "misaligned legacy CATH fields": rec(cath_label="2.60.40,2.60.40", cath_assignment_level="T", cath_assignment_method="foldseek"),
    "a non-integer proteome id": rec(proteome_id="9606"),
    "interactions that isn't a list": rec(interactions=None),
    "a null cath_label": rec(cath_label=None),
    "a missing chopping": {k: v for k, v in rec().items() if k != "chopping"},
    "an empty scientific name": rec(tax_scientific_name=""),
}
for what, r in bad.items():
    summary_with(page(r))
    raises(ted.TedError, lambda: ted.domains("P12345"), f"{what} is refused")

summary_with(page(rec(cath_label="2.60.40,2.60.40", cath_assignment_level="T", cath_assignment_method="foldseek,foldclass")))
ok(ted.domains("P12345")[0]["cath"] == [("2.60.40", "T", "foldseek"), ("2.60.40", "T", "foldclass")], "a well-formed legacy double label parses as two assignments")

ted.PAGE = 2
two = [rec(ted_id=f"AF-P12345-F1-model_v4_TED0{i}") for i in (1, 2)]
calls = serve({"uniprot/summary/P12345": [(200, J, page(*two)), (200, J, page(rec(ted_id="AF-P12345-F1-model_v4_TED03")))]})
ok([d["domain_number"] for d in ted.domains("P12345")] == [1, 2, 3]
   and [c for c in calls if "summary" in c][1:] == [c for c in calls if "skip=2&limit=2" in c and "summary" in c],
   "a full first page is followed by the next page, which ends the walk when short")
serve({"uniprot/summary/P12345": [(200, J, page(*two)), (200, J, page(two[1]))]})
raises(ted.TedError, lambda: ted.domains("P12345"), "a domain repeated across pages is refused", "repeated")
calls = serve({"uniprot/summary/P12345": [(200, J, page(*two)), (200, J, page())]})
ok([d["domain_number"] for d in ted.domains("P12345")] == [1, 2] and len([c for c in calls if "summary" in c]) == 2, "a full final page followed by an empty page ends the walk with both rows")
serve({"uniprot/summary/P12345": [(200, J, page(*two, rec(ted_id="AF-P12345-F1-model_v4_TED03"))), (200, J, page())]})
raises(ted.TedError, lambda: ted.domains("P12345"), "a page with more rows than the limit is refused", "for limit")
serve({"uniprot/summary/P12345": [(200, J, page(*two)), (404, J, json.dumps({"detail": "UniProt accession 'P12345' not found in AlphaFold DB"}).encode())]})
raises(ted.TedError, lambda: ted.domains("P12345"), "a 404 after records were returned is an error, not NotFound", "after")
ted.PAGE = 100

serve({"uniprot/summary/P12345": (200, J, page()), "uniprot/chainparse/P12345": (200, J, page())})
raises(ted.NotInTED, lambda: ted.domains("P12345"), "an empty summary with no chain is NotInTED")
serve({"uniprot/summary/P12345": (200, J, page()), "uniprot/chainparse/P12345": (200, J, page(crow))})
ok(ted.domains("P12345") == [], "an empty summary for a chain TED holds is [] (no consensus domain)")
serve({"uniprot/chainparse/P12345": (200, J, page(crow, dict(crow, method="merizo", md5_chain="b" * 32)))})
raises(ted.TedError, lambda: ted.chain("P12345"), "methods disagreeing on the chain md5 are refused", "disagree")
serve({"uniprot/summary/P12345": (200, J, page(rec(chopping="10-60", nres_domain=51))), "uniprot/chainparse/P12345": (200, J, page(crow))})
raises(ted.TedError, lambda: ted.domains("P12345"), "domains() refuses a domain past TED's chain length", "past the 50-residue chain")
serve({"uniprot/summary/P12345": (200, J, page(rec())), "uniprot/chainparse/P12345": (200, J, page())})
raises(ted.TedError, lambda: ted.domains("P12345"), "domains found but no chain is a disagreement, not NotInTED", "disagree")
serve({"uniprot/chainparse/P12345": (200, J, page(dict(crow, num_domains=2, chopping="5-20,20-30")))})
raises(ted.TedError, lambda: ted.chain("P12345"), "overlapping domains within one method are refused", "overlap")
serve({"uniprot/chainparse/P12345": (200, J, page(dict(crow, num_domains=1, chopping="10-60")))})
raises(ted.TedError, lambda: ted.chain("P12345"), "a method domain past the chain end is refused")
serve({"uniprot/chainparse/P12345": (200, J, page(dict(crow, method="merizo", nres_chain=60), crow))})
raises(ted.TedError, lambda: ted.chain("P12345"), "methods disagreeing on the chain length are refused", "length")
serve({"uniprot/summary/P12345": (200, J, page()), "uniprot/chainparse/P12345": (200, J, page({k: v for k, v in crow.items() if k != "chopping"}))})
raises(ted.TedError, lambda: ted.domains("P12345"), "a chain row with no chopping is refused, not read as no domains", "no chopping")
serve({"uniprot/chainparse/P12345": (200, J, page(dict(crow, af_id="AF-Q99999-F1-model_v4")))})
raises(ted.TedError, lambda: ted.chain("P12345"), "a chain row for another model is refused")

seq = "M" * 9 + "ACDEFGHIKLM" + "W" * 30
dom = rec(md5_domain=hashlib.md5(seq[9:20].encode()).hexdigest())
good_chain = dict(crow, md5_chain=hashlib.md5(seq.encode()).hexdigest())
fasta = (">sp|P12345|X_HUMAN test\n" + seq + "\n").encode()
serve({"uniprot/summary/P12345": (200, J, page(dom)), "uniprot/chainparse/P12345": (200, J, page(good_chain)),
       "uniprotkb/P12345.fasta": (200, "text/plain;format=fasta", fasta)})
ok(ted.check_sequence("P12345")["domains_checked"] == 1, "a matching sequence passes the md5 checks")
serve({"uniprot/chainparse/P12345": (404, J, json.dumps({"detail": "UniProt accession 'P12345' not found in AlphaFold DB"}).encode()),
       "uniprotkb/P12345.fasta": (200, "text/plain;format=fasta", fasta)})
raises(ted.TedError, lambda: ted.check_sequence("P12345", [ted._domain(dom, "P12345", "stub")]),
       "a chainparse 404 after domains were found is a disagreement, not NotFound", "disagree")
serve({"uniprot/chainparse/P12345": (200, J, page()), "uniprotkb/P12345.fasta": (200, "text/plain;format=fasta", fasta)})
raises(ted.TedError, lambda: ted.check_sequence("P12345", [ted._domain(dom, "P12345", "stub")]),
       "an empty chainparse after domains were found is a disagreement, not NotInTED", "disagree")
serve({"uniprot/summary/P12345": (200, J, page(dom)), "uniprot/chainparse/P12345": (200, J, page(good_chain)),
       "uniprotkb/P12345.fasta": (200, "text/plain;format=fasta", fasta.replace(b"ACDEF", b"ACDEY"))})
raises(ted.SequenceChanged, lambda: ted.check_sequence("P12345"), "a changed UniProt sequence raises SequenceChanged")
serve({"uniprot/summary/P12345": (200, J, page(dom)), "uniprot/chainparse/P12345": (200, J, page(good_chain)),
       "uniprotkb/P12345.fasta": (200, "text/plain;format=fasta", fasta.replace(b"WWW\n", b"WWY\n"))})
raises(ted.SequenceChanged, lambda: ted.check_sequence("P12345"), "a change outside every domain still fails the chain md5", "UniProt sequence")
serve({"uniprot/summary/P12345": (200, J, page(rec())), "uniprot/chainparse/P12345": (200, J, page(good_chain)),
       "uniprotkb/P12345.fasta": (200, "text/plain;format=fasta", fasta)})
raises(ted.SequenceChanged, lambda: ted.check_sequence("P12345"), "a domain md5 that doesn't match its residues raises SequenceChanged")
long_dom = rec(chopping="10-20_40-60", nres_domain=32, num_segments=2,
               md5_domain=hashlib.md5((seq[9:20] + seq[39:60]).encode()).hexdigest())
serve({"uniprot/summary/P12345": (200, J, page(long_dom)), "uniprot/chainparse/P12345": (200, J, page(good_chain)),
       "uniprotkb/P12345.fasta": (200, "text/plain;format=fasta", fasta)})
raises(ted.TedError, lambda: ted.check_sequence("P12345", [ted._domain(long_dom, "P12345", "stub")]),
       "a supplied domain running past the sequence end is refused, not clipped", "runs past")
serve({"uniprot/summary/P12345": (200, J, page(dom)), "uniprot/chainparse/P12345": (200, J, page(dict(good_chain, nres_chain=49))),
       "uniprotkb/P12345.fasta": (200, "text/plain;format=fasta", fasta)})
raises(ted.SequenceChanged, lambda: ted.check_sequence("P12345"), "a sequence whose length differs from TED's chain length fails")
serve({"uniprot/summary/P12345": (200, J, page(dom)), "uniprot/chainparse/P12345": (200, J, page(good_chain)),
       "uniprotkb/P12345.fasta": [(200, "text/plain;format=fasta", fasta),
                                  (200, "text/plain;format=fasta", fasta.replace(b"ACDEF", b"ACDEY"))]})
ok(ted.check_sequence("P12345")["sequence"] == seq, "check_sequence returns the sequence it verified, not a second fetch")
serve({"api/records/13908086": (200, J, json.dumps({"id": 13908086, "metadata": {"license": {"id": "cc-by-nc-4.0"}},
                                                     "files": [{"key": "a.gz", "size": 1, "checksum": "md5:" + "0" * 32}]}).encode())})
raises(ted.TedError, lambda: ted.release_files(), "a Zenodo record whose licence isn't CC BY 4.0 is refused", "licence")
serve({"api/records/13908086": (200, J, json.dumps({"id": 99, "metadata": {"license": {"id": "cc-by-4.0"}},
                                                     "files": [{"key": "a.gz", "size": 1, "checksum": "md5:" + "0" * 32}]}).encode())})
raises(ted.TedError, lambda: ted.release_files(), "a reply for another Zenodo record is refused")
serve({"uniprotkb/P12345.fasta": (200, "text/plain;format=fasta", fasta.replace(b"P12345", b"Q99999"))})
raises(ted.TedError, lambda: ted.uniprot_sequence("P12345"), "a FASTA for another accession is refused")
ted._get = real_get

# ---- the transport: short bodies, retries ----------------------------------------------
class Resp(io.BytesIO):
    def __init__(self, body, status=200, headers=None):
        super().__init__(body); self.status = status; self.headers = headers or {}
    def __enter__(self): return self
    def __exit__(self, *a): self.close()

raises(ted.TedError, lambda: ted._read(Resp(b"abc", headers={"Content-Length": "10"})), "a body shorter than Content-Length is refused", "short")
seq_replies = []
def flaky(req, timeout=None):
    seq_replies.append(req.full_url)
    if len(seq_replies) == 1:
        raise ted.urllib.error.HTTPError(req.full_url, 503, "busy", {}, io.BytesIO(b""))
    return Resp(b"{}", 200, {"Content-Type": J})
ted.urllib.request.urlopen = flaky
ted.time.sleep = lambda s: None
ok(ted._get("https://ted.cathdb.info/x")[0] == 200 and len(seq_replies) == 2, "a 503 is retried and the next reply used")
ted.urllib.request.urlopen = real_urlopen

# ---- downloads and the release files ---------------------------------------------------
os.makedirs("dl", exist_ok=True)
NAME = "novel_folds_set.domain_summary.tsv.gz"
size, md5, _ = ted.PINNED[NAME]
real_release = ted.release_files
ted.release_files = lambda: {NAME: (size + 1, md5)}
def no_network(*a, **k):
    raise AssertionError("no request should be made")
ted.urllib.request.urlopen = no_network
raises(ted.TedError, lambda: ted.download(NAME, "dl"), "a Zenodo listing that disagrees with the pin is refused", "pinned")
ted.release_files = lambda: {NAME: (size, md5)}
ted.urllib.request.urlopen = lambda req, timeout=None: Resp(b"x" * size)
raises(ted.TedError, lambda: ted.download(NAME, "dl"), "a download whose md5 is wrong is refused", "expected")
ok(not os.path.exists(os.path.join("dl", NAME)) and not [n for n in os.listdir("dl") if n.startswith(".ted-")],
   "a refused download leaves no file and no temporary file")
served = []
def short_then_good(req, timeout=None):
    served.append(1)
    return Resp(tiny_good[:-5] if len(served) == 1 else tiny_good)
tiny_good = gzip.compress(b"short then good\n")
ted.release_files = lambda: {"st.gz": (len(tiny_good), hashlib.md5(tiny_good).hexdigest())}
ted.urllib.request.urlopen = short_then_good
try:
    got = open(ted.download("st.gz", "dl"), "rb").read()
except ted.TedError as e:
    got = e
ok(got == tiny_good and len(served) == 2, "a transfer that ends early is downloaded again")
ted.release_files = lambda: {NAME: (size, md5)}
ted.urllib.request.urlopen = lambda req, timeout=None: Resp(b"x" * (size + 10))
raises(ted.TedError, lambda: ted.download(NAME, "dl"), "a download longer than listed is refused", "more than")
TINY, tiny = "tiny.tsv.gz", gzip.compress(b"x\n")
ted.release_files = lambda: {TINY: (len(tiny), hashlib.md5(tiny).hexdigest())}
with open(os.path.join("dl", TINY), "wb") as fh:
    fh.write(tiny[:-1] + bytes([tiny[-1] ^ 1]))     # same size, one bit flipped
ted.urllib.request.urlopen = lambda req, timeout=None: Resp(tiny)
p = ted.download(TINY, "dl")
ok(open(p, "rb").read() == tiny, "a corrupt cached copy (same size) is downloaded again")
ted.PINNED[TINY] = (len(tiny), hashlib.md5(tiny).hexdigest(), "0" * 64)
os.remove(os.path.join("dl", TINY))
raises(ted.TedError, lambda: ted.download(TINY, "dl"), "a download whose sha256 isn't the pinned one is refused", "sha256")
del ted.PINNED[TINY]
ted.release_files = lambda: {TINY: (ted.MAX_DOWNLOAD + 1, "0" * 32)}
raises(ted.TedError, lambda: ted.download(TINY, "dl2"), "a file over the size limit is refused without allow_large", "allow_large")
ted.urllib.request.urlopen = real_urlopen
ted.release_files = real_release

def summary_file(lines, name="s.tsv.gz"):
    raw = gzip.compress(("\n".join(lines) + "\n").encode())
    path = os.path.join("dl", name)
    open(path, "wb").write(raw)
    ted._sidecar(path + ".source.json", "stub", name, len(raw), hashlib.md5(raw).hexdigest(), hashlib.sha256(raw).hexdigest())
    return path

row = "\t".join(["AF-P12345-F1-model_v4_TED01", "0" * 32, "high", "10-20", "11", "1", "90.0", "1", "1", "0", "1", "0",
                 "proteome-tax_id-9606-0_v4", "-", "-", "-", "11.0", "0.3", "Human", "Homo_sapiens", "x"])
r0 = ted.read_summary(summary_file([row]))[0]
ok(r0["taxon_id"] == 9606 and r0["packing_density"] == 11.0 and r0["norm_rg"] == 0.3 and r0["plddt"] == 90.0,
   "a well-formed summary row parses, with packing density and normalised Rg in their own fields")
dash = "\t".join(row.split("\t")[:18] + ["-", "-", "-"])
r1 = ted.read_summary(summary_file([dash]))[0]
ok((r1["tax_common_name"], r1["tax_scientific_name"], r1["tax_lineage"]) == (None, None, None), "'-' in the taxonomy columns becomes None")
raises(ted.TedError, lambda: ted.read_summary(summary_file([row, row.rsplit("\t", 1)[0]])), "a 20-column row is refused", "columns")
raises(ted.TedError, lambda: ted.read_summary(summary_file([row.replace("proteome-tax_id-9606-0_v4", "9606")])), "a bad proteome id is refused")
raises(ted.TedError, lambda: ted.read_summary(summary_file([row, "", row])), "a blank line inside the file is refused", "blank")
raises(ted.TedError, lambda: ted.read_summary(summary_file([row.replace("\t11.0\t", "\tinf\t")])), "an infinite packing density in a file row is refused", "range")
p = summary_file([row])
raw = open(p, "rb").read()
open(p, "wb").write(raw[:-1] + bytes([raw[-1] ^ 1]))
raises(ted.TedError, lambda: ted.read_summary(p), "a same-size file that no longer matches its sidecar is refused", "sidecar")
p = summary_file([row])
meta = json.load(open(p + ".source.json")); meta["sha256"] = "0" * 64
json.dump(meta, open(p + ".source.json", "w"))
raises(ted.TedError, lambda: ted.read_summary(p), "a sidecar sha256 that doesn't match the bytes is refused", "sidecar")
p = summary_file([row])
ted.MAX_DOWNLOAD, cap = 10, ted.MAX_DOWNLOAD
raises(ted.TedError, lambda: ted.read_summary(p), "a file over the cap says so", "cap")
ok(len(ted.read_summary(p, allow_large=True)) == 1, "allow_large lifts the cap for parsing too")
ted.MAX_DOWNLOAD = cap

if failures:
    print(f"{len(failures)} check(s) failed")
    sys.exit(1)
if STUB_ONLY:
    print("LIVE CHECKS SKIPPED")
    sys.exit(2)
print("all checks passed")
PYEOF
python3 checks.py
```

Each check in the helper was removed in turn (65 mutations, run 2026-12-15 against the stubbed
part of this block), and the block failed for every one.

## Sources

- TED website and API — https://ted.cathdb.info (API schema: https://ted.cathdb.info/api/v1/openapi.json)
- TED data release, Zenodo record 13908086 — https://zenodo.org/records/13908086
- Lau AM, Bordin N, Kandathil SM, et al. Exploring structural diversity across the protein
  universe with The Encyclopedia of Domains. *Science* 2024;386:eadq4946. PMID 39480926
- AlphaFold Protein Structure Database — https://alphafold.ebi.ac.uk
