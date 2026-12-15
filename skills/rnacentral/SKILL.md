---
name: rnacentral
description: Look up non-coding RNA in RNAcentral (CC0) — URS ids and species views, cross-references to 50+ expert databases such as miRBase, Ensembl, HGNC and Rfam, text search, and per-database id-mapping files — with id and md5 checks, fully paged cross-references, and failures kept apart from not-found.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, sequences, non-coding-rna, cross-references]
covers: [rnacentral, urs, upi, non-coding rna, ncrna, mirna, pre-mirna, lncrna, trna, rrna, snorna, pirna, mirbase, rfam, ensembl, hgnc, refseq, ena, gencode, id mapping, cross-references, md5, ebi search, expert databases, rna type]
papers: [PMID:33106848, PMID:30395267]
access: [open]
datasets: [https://rnacentral.org/api/v1/rna/URS000075A546, https://rnacentral.org/api/v1/rna/URS000075A546_9606, "https://rnacentral.org/api/v1/rna/URS000075A546/xrefs?page_size=100", "https://www.ebi.ac.uk/ebisearch/ws/rest/rnacentral?query=MI0016048&format=json&size=20&fields=description%2Crna_type%2CTAXONOMY", https://ftp.ebi.ac.uk/pub/databases/RNAcentral/current_release/release_notes.txt, https://ftp.ebi.ac.uk/pub/databases/RNAcentral/releases/28.0/release_notes.txt, https://ftp.ebi.ac.uk/pub/databases/RNAcentral/releases/28.0/id_mapping/database_mappings/mirbase.tsv]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: RNAcentral release 28 (07/10/2026) / RNAcentral REST API v1 / EBI Search REST (rnacentral domain) / Python 3.14.6 and 3.9.6 (stdlib only)
  executed: 6
  unverified: 0
---
# RNAcentral

RNAcentral merges non-coding RNA sequences from about 59 expert databases (miRBase, Ensembl,
GENCODE, HGNC, RefSeq, ENA, Rfam, GtRNAdb, SILVA and others) into one record per unique
sequence. Release 28 (7 October 2026) holds **61,026,481** unique sequences with
**283,695,881** cross-references. Use it to turn a miRBase, Ensembl or RefSeq id into one
stable identifier, see every database that knows a sequence, or pull a whole database's id
mapping in one file.

**Licence.** From release 20 onwards all RNAcentral data are released under **CC0**: any
reuse is permitted, and attribution is recommended but not required. Data obtained before
release 20 stays under EMBL-EBI's terms of use, so don't mix in older downloads without
checking. ([licence page](https://rnacentral.org/license), checked 2026-12-14.) No account
or key is needed anywhere below.

## Two kinds of id

| id | example | means |
|---|---|---|
| `URS` + 10 hex digits | `URS000075A546` | one unique sequence, in every species that has it |
| `URS…_taxid` | `URS000075A546_9606` | that sequence in one species, with that species' description and genes |

The `URS` record carries the sequence, its length and an `md5`. RNAcentral's md5 is of the
sequence written with **T**, not U; the helper checks it, so a reply for the wrong sequence
can't pass. The species view carries the description, the Ensembl gene ids and the databases
that report it in that species. Search results come back as `URS…_taxid` ids.

Ids are case-sensitive: `URS000075a546` is not an id, and the API answers it with an HTML
404 page, not its JSON not-found reply. The helper refuses malformed ids before asking.

## A stdlib helper

Save this as `rnacentral.py`. It uses only the standard library.

- **Failures stay failures.** A 404 counts as `NotFound` only when it carries one of
  RNAcentral's two JSON not-found replies (`{"detail": "Not found."}` or
  `{"detail": "No Rna matches the given query."}`). An HTML page, a non-JSON reply, a missing
  field or a network error raises `RNAcentralError`.
- **Identity.** Every record must name the id that was asked for, and the sequence must match
  its length and the md5 computed from it. A URS stands for one sequence, so pass the md5 you
  expect (`rna(urs, md5=...)`) to pin it; the species view must carry its parent's sequence.
- **Search.** `hitCount` must agree with the entries returned.
- **Paging.** Cross-references are paged to the reported `count`; a repeated or foreign
  record, a count that changes mid-way, or a short total raises.
- **Downloads.** Mapping files come from the release's own numbered directory
  (`releases/28.0/`), whose `release_notes.txt` must name that release; `current_release/` is
  read only to learn the current number. A file must arrive whole (`Content-Length`) and parse
  row by row (every field present, RNA type included), then go to a temporary file renamed
  into place. A cached copy is reused only if its size,
  sha256, URL and release match and it still parses.

```python
"""Small stdlib client for RNAcentral: the REST API, EBI Search and the id-mapping files."""
import csv, hashlib, http.client, io, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://rnacentral.org/api/v1"
FTP = "https://ftp.ebi.ac.uk/pub/databases/RNAcentral/current_release"
RELEASES = "https://ftp.ebi.ac.uk/pub/databases/RNAcentral/releases"
SEARCH = "https://www.ebi.ac.uk/ebisearch/ws/rest/rnacentral"
UA = "heurekaskills-rnacentral/1.0 (stdlib urllib)"
URS = re.compile(r"URS[0-9A-F]{10}")
URS_TAXID = re.compile(r"(URS[0-9A-F]{10})_([1-9][0-9]*)")


class RNAcentralError(Exception):
    """A request failed or the reply was not the documented shape."""


class NotFound(RNAcentralError):
    """RNAcentral answered that the requested id does not exist."""


# The two JSON replies RNAcentral sends with HTTP 404 for a well-formed id it does not hold.
NOT_FOUND_DETAILS = {"Not found.", "No Rna matches the given query."}


def _open(url, accept="application/json", tries=4, not_found_ok=False):
    """GET url and return (body, headers). Retries 429, 5xx and network errors.

    A 404 becomes NotFound only when not_found_ok and the body is RNAcentral's documented
    JSON not-found reply; any other 404 (an HTML page, a wrong route) is a failure."""
    last = None
    for i in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                if r.status != 200:
                    raise RNAcentralError(f"{url}: HTTP {r.status}")
                return r.read(), r.headers
        except urllib.error.HTTPError as e:
            if e.code == 404:
                body = None
                try:
                    if (e.headers.get("Content-Type") or "").startswith("application/json"):
                        body = json.loads(e.read().decode("utf-8"))
                except (ValueError, OSError, http.client.HTTPException):
                    body = None
                detail = body.get("detail") if isinstance(body, dict) else None
                if (not_found_ok and isinstance(body, dict) and set(body) == {"detail"}
                        and isinstance(detail, str) and detail in NOT_FOUND_DETAILS):
                    raise NotFound(f"{url}: {detail}") from None
                raise RNAcentralError(f"{url}: HTTP 404, not the documented not-found reply") from None
            if e.code != 429 and e.code < 500:
                raise RNAcentralError(f"{url}: HTTP {e.code}") from None
            last = f"HTTP {e.code}"
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = repr(e)
        time.sleep(2 ** i)
    raise RNAcentralError(f"{url}: gave up after {tries} tries ({last})")


def get_json(url, not_found_ok=False):
    body, headers = _open(url, not_found_ok=not_found_ok)
    ctype = headers.get("Content-Type", "")
    if not ctype.startswith("application/json"):
        raise RNAcentralError(f"{url}: expected JSON, got {ctype or 'no Content-Type'}")
    try:
        data = json.loads(body.decode("utf-8-sig"))
    except (UnicodeDecodeError, json.JSONDecodeError) as e:
        raise RNAcentralError(f"{url}: malformed JSON ({e})") from None
    if not isinstance(data, dict):
        raise RNAcentralError(f"{url}: expected a JSON object")
    return data


def _need(d, key, kind, where):
    v = d.get(key)
    if not isinstance(v, kind) or isinstance(v, bool) and kind is not bool:
        raise RNAcentralError(f"{where}: field {key!r} missing or not {kind}")
    return v


def _md5(seq):
    """RNAcentral's md5: of the sequence written with T instead of U."""
    return hashlib.md5(seq.replace("U", "T").encode()).hexdigest()


def rna(urs, md5=None):
    """One unique sequence (all species). Checks the id, and the md5 computed from the
    returned sequence against the reply's md5 and against `md5` if you pass the one you
    expect. A URS stands for one sequence, so the expected md5 is what pins its identity."""
    if not isinstance(urs, str) or not URS.fullmatch(urs):
        raise ValueError(f"not an RNAcentral URS id: {urs!r}")
    d = get_json(f"{API}/rna/{urs}", not_found_ok=True)
    if d.get("rnacentral_id") != urs:
        raise RNAcentralError(f"asked for {urs}, got {d.get('rnacentral_id')!r}")
    seq = _need(d, "sequence", str, urs)
    if _need(d, "length", int, urs) != len(seq):
        raise RNAcentralError(f"{urs}: length {d['length']} != {len(seq)} bases")
    got = _md5(seq)
    if got != _need(d, "md5", str, urs):
        raise RNAcentralError(f"{urs}: sequence does not match its md5")
    if md5 is not None and got != md5:
        raise RNAcentralError(f"{urs}: sequence md5 {got} is not the expected {md5}")
    _need(d, "is_active", bool, urs)
    return d


def rna_in_species(urs_taxid, md5=None):
    """The species-specific view (URS..._taxid): description, genes, databases. Fetches the
    parent URS too and requires the species view to carry the same sequence."""
    m = URS_TAXID.fullmatch(urs_taxid) if isinstance(urs_taxid, str) else None
    if not m:
        raise ValueError(f"not a URS_taxid id: {urs_taxid!r}")
    parent = rna(m.group(1), md5)
    d = get_json(f"{API}/rna/{urs_taxid}", not_found_ok=True)
    if d.get("rnacentral_id") != urs_taxid or d.get("taxid") != int(m.group(2)):
        raise RNAcentralError(f"asked for {urs_taxid}, got {d.get('rnacentral_id')!r} taxid {d.get('taxid')!r}")
    seq = _need(d, "sequence", str, urs_taxid)
    if _need(d, "length", int, urs_taxid) != len(seq):
        raise RNAcentralError(f"{urs_taxid}: length does not match the sequence")
    if seq != parent["sequence"]:
        raise RNAcentralError(f"{urs_taxid}: sequence differs from its parent {m.group(1)}")
    _need(d, "description", str, urs_taxid)
    return d


def xrefs(urs, taxid=None, page_size=100):
    """Every cross-reference for a URS, paged to the reported count; filter by taxid locally."""
    if not isinstance(urs, str) or not URS.fullmatch(urs):
        raise ValueError(f"not an RNAcentral URS id: {urs!r}")
    url = f"{API}/rna/{urs}/xrefs?page_size={page_size}"
    out, seen, total, pages = [], set(), None, 0
    while url:
        d = get_json(url, not_found_ok=(pages == 0))
        count = _need(d, "count", int, url)
        res = d.get("results")
        if not isinstance(res, list):
            raise RNAcentralError(f"{url}: 'results' is not a list")
        if total is None:
            total = count
        elif count != total:
            raise RNAcentralError(f"{urs}: count changed while paging ({total} -> {count})")
        pages += 1
        if pages > total // max(len(res), 1) + 2:
            raise RNAcentralError(f"{urs}: too many pages for {total} records")
        for r in res:
            acc = r.get("accession") if isinstance(r, dict) else None
            if not isinstance(acc, dict) or not isinstance(acc.get("id"), str) or r.get("upi") != urs:
                raise RNAcentralError(f"{urs}: malformed or foreign xref {r!r:.120}")
            if type(r.get("taxid")) is not int:
                raise RNAcentralError(f"{urs}: xref {acc['id']} has no integer taxid")
            key = (r.get("database"), acc["id"])
            if key in seen:
                raise RNAcentralError(f"{urs}: repeated xref {key}")
            seen.add(key)
            out.append(r)
        nxt = d.get("next")
        if nxt is not None and not (isinstance(nxt, str) and nxt.startswith(API + "/")):
            raise RNAcentralError(f"{url}: unexpected 'next' {nxt!r}")
        url = nxt
    if len(out) != total:
        raise RNAcentralError(f"{urs}: collected {len(out)} of {total} cross-references")
    if taxid is not None:
        out = [r for r in out if r.get("taxid") == taxid]
    return out


def search(query, size=20):
    """EBI Search over RNAcentral. Returns (hit_count, sequence_hits, other_hits)."""
    q = urllib.parse.urlencode({"query": query, "format": "json", "size": size,
                                "fields": "description,rna_type,TAXONOMY"})
    d = get_json(f"{SEARCH}?{q}")
    hits = _need(d, "hitCount", int, "search")
    entries = d.get("entries")
    if not isinstance(entries, list):
        raise RNAcentralError("search: 'entries' is not a list")
    if hits < 0 or len(entries) > min(hits, size) or (hits > 0 and not entries) \
            or (hits <= size and len(entries) != hits):
        raise RNAcentralError(f"search: hitCount {hits} disagrees with {len(entries)} entries")
    seqs, other = [], []
    for e in entries:
        if not isinstance(e, dict) or not isinstance(e.get("id"), str):
            raise RNAcentralError(f"search: malformed entry {e!r:.120}")
        (seqs if URS_TAXID.fullmatch(e["id"]) else other).append(e)
    return hits, seqs, other


def release(base=FTP):
    """The release number and date from base/release_notes.txt (default: the current release)."""
    body, _ = _open(f"{base}/release_notes.txt", accept="text/plain")
    m = re.search(r"RNAcentral Release (\d+), (\d{2}/\d{2}/\d{4})", body.decode("utf-8", "replace"))
    if not m:
        raise RNAcentralError("release_notes.txt: no 'RNAcentral Release N, DD/MM/YYYY' line")
    return int(m.group(1)), m.group(2)


def _parse_mapping(raw, db):
    rows = []
    for n, line in enumerate(raw.decode("utf-8").split("\n"), 1):
        line = line[:-1] if line.endswith("\r") else line  # the files use CRLF line ends
        if line == "":
            continue
        f = line.split("\t")
        if len(f) != 6 or not URS.fullmatch(f[0]) or f[1] != db.upper() or not f[3].isdigit() or not f[2] or not f[4]:
            raise RNAcentralError(f"{db}.tsv line {n}: unexpected row {line[:120]!r}")
        rows.append({"urs": f[0], "database": f[1], "external_id": f[2],
                     "taxid": int(f[3]), "rna_type": f[4], "gene": f[5]})
    if not rows:
        raise RNAcentralError(f"{db}.tsv: no rows")
    return rows


def mapping(db, rel=None, cache=".rnacentral"):
    """One expert database's id-mapping table (e.g. 'mirbase') for release `rel` (default:
    the current one), downloaded from that release's own numbered directory, never from
    current_release, and cached under that release number."""
    if not re.fullmatch(r"[a-z0-9_]+", db):
        raise ValueError(f"not a database file name: {db!r}")
    if rel is None:
        rel, _ = release()
    if type(rel) is not int or rel < 1:
        raise ValueError(f"not a release number: {rel!r}")
    base = f"{RELEASES}/{rel}.0"
    os.makedirs(cache, exist_ok=True)
    url = f"{base}/id_mapping/database_mappings/{db}.tsv"
    path = os.path.join(cache, f"r{rel}_{db}.tsv")
    side = path + ".json"
    try:
        with open(side) as fh:
            meta = json.load(fh)
        with open(path, "rb") as fh:
            raw = fh.read()
        if (isinstance(meta, dict) and meta.get("url") == url and meta.get("release") == rel
                and meta.get("size") == len(raw) and meta.get("sha256") == hashlib.sha256(raw).hexdigest()):
            return _parse_mapping(raw, db)
    except (OSError, ValueError, RNAcentralError):
        pass  # missing or bad cache: fetch it again below
    if release(base)[0] != rel:  # the numbered directory must hold the release it is named for
        raise RNAcentralError(f"{base}/release_notes.txt does not name release {rel}")
    raw, headers = _open(url, accept="text/tab-separated-values, text/plain")
    want = headers.get("Content-Length")
    if want is None or int(want) != len(raw):
        raise RNAcentralError(f"{url}: got {len(raw)} bytes, Content-Length {want}")
    rows = _parse_mapping(raw, db)  # refuse to cache a file that does not parse
    for target, data in ((path, raw), (side, json.dumps({"url": url, "release": rel, "size": len(raw),
                          "sha256": hashlib.sha256(raw).hexdigest(),
                          "last_modified": headers.get("Last-Modified")}).encode())):
        fd, tmp = tempfile.mkstemp(dir=cache)
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(data)
            os.replace(tmp, target)
        except BaseException:
            os.unlink(tmp)
            raise
    return rows
```

## Look up a sequence

```python
from rnacentral import rna, rna_in_species

d = rna("URS000075A546", md5="08036e5a2a91e75299436501f4182050")
print(d["rna_type"], d["length"], d["md5"], "active" if d["is_active"] else "inactive")
print(d["distinct_organisms"])

s = rna_in_species("URS000075A546_9606")
print(s["description"])
print(s["genes"], s["distinct_databases"])
```

Measured 2026-12-14:

```text
pre_miRNA 180 08036e5a2a91e75299436501f4182050 active
[9606]
Homo sapiens (human) microRNA hsa-mir-3648 precursor (hsa-mir-3648-1, hsa-mir-3648-2)
['ENSG00000264462.1', 'ENSG00000275708.1'] ENA,ENSEMBL,EXPRESSION_ATLAS,GENECARDS,HGNC,MIRBASE,REFSEQ
```

One sequence can belong to several genes: this 180-base precursor is encoded twice in the
human genome, as *MIR3648-1* and *MIR3648-2*. `is_active: false` means no current database
reports the sequence; the record stays for traceability.

## Every cross-reference

```python
from rnacentral import xrefs

xs = xrefs("URS000075A546", taxid=9606)
for x in xs:
    a = x["accession"]
    print(x["database"], a["id"], a.get("rna_type"))
```

Measured 2026-12-14: 14 records from 7 databases (ENA, Ensembl, Expression Atlas, GeneCards,
HGNC, RefSeq, miRBase), including `MIRBASE:MI0016048` and `MIRBASE:MI0031512` for the two
miRBase hairpins.

- The endpoint is slow on a cold cache (36 s once, under 1 s after); the helper waits up to
  120 s per page.
- The species filter is applied locally, because `/rna/URS…_taxid/xrefs` is not a route (it
  answers with an HTML page).
- The `rna_type` on a cross-reference is that database's own label (`miRNA`,
  `precursor_RNA`), which can differ from RNAcentral's `rna_type` for the sequence.

## Find the URS for an external id

Two routes. **EBI Search** is quick for one id or a name:

```python
from rnacentral import search

hits, seqs, other = search("MI0016048")
print(hits, [e["id"] for e in seqs], [e["id"] for e in other])
hits, seqs, _ = search('hsa-mir-21 AND TAXONOMY:9606')
print(hits, [e["id"] for e in seqs])
```

```text
3 ['URS000075A546_9606'] ['RNACG40922512349.1', 'RNACG91566487790.3']
3 ['URS00000AF93C_9606', 'URS000039ED8D_9606', 'URS000009262D_9606']
```

Search also returns RNAcentral **gene** records (`RNACG…` ids), which are not sequences; the
helper keeps them apart. Free-text search matches words, so `hsa-mir-21` also finds the mature
`hsa-miR-21-5p` and `-3p` (`URS000039ED8D`, `URS000009262D`). Confirm a hit through its
cross-references before relying on it. A search with no hits returns `hitCount: 0`, which is
a real empty answer.

**The id-mapping files** are exact and suit batches. Each expert database has its own table
(`URS`, database, external id, taxid, RNA type, gene) for the current release:

```python
from rnacentral import mapping

rows = mapping("mirbase")            # current release; mapping("mirbase", 27) for an older one
by_id = {r["external_id"]: r for r in rows}
print(len(rows), by_id["MI0016048"]["urs"], by_id["MI0000077"]["urs"], by_id["MI0000077"]["gene"])
```

```text
87467 URS000075A546 URS00000AF93C hsa-mir-21
```

The files use Windows (CRLF) line ends; the helper strips them, so the gene name doesn't end
in `\r`. The miRBase table also lists some RNA types other than miRNAs (178 piRNA rows, one
lncRNA), because the type comes from RNAcentral's classification.

## Get the files

Release 28, `https://ftp.ebi.ac.uk/pub/databases/RNAcentral/releases/28.0/` (sizes
measured 2026-12-14). `current_release/` holds the same files under a moving name:

| file | size | contents |
|---|---|---|
| `release_notes.txt` | 727 B | release number and date |
| `id_mapping/database_mappings/mirbase.tsv` | 5.4 MB | miRBase ↔ URS, 87,467 rows |
| `id_mapping/database_mappings/mirgenedb.tsv` | 3.7 MB | MirGeneDB ↔ URS |
| `id_mapping/database_mappings/<db>.tsv` | varies | one per expert database (59 files) |
| `id_mapping/id_mapping.tsv.gz` | 2.8 GB | every database at once |

`current_release` moves when a new release comes out, and a cache in front of it can serve
one release's notes with another's files. Download from the numbered directory instead, and
record the release next to anything you save (the helper does both; earlier releases stay
under `releases/<N>.0/`). The directory
publishes no checksums for these files, so integrity rests on `Content-Length` plus a full
parse. For other directories (sequences, genome coordinates, GO annotations) see each
folder's `readme.txt`.

## Joins

- **Ensembl genes**: the species view's `genes` are versioned Ensembl ids; strip the version
  to join with the `ensembl` skill.
- **GO**: RNAcentral publishes GO annotations for ncRNAs in `go_annotations/`; the
  `gene-ontology` skill explains the evidence codes.
- **RNA families**: RNAcentral annotates sequences with Rfam families; the Rfam database
  itself (alignments, covariance models) is a separate resource.
- Join on ids, never on descriptions: two different sequences can share a description.

## Try it

**Data.** RNAcentral release 28: the human *MIR3648* precursor `URS000075A546`, its
species view, its cross-references, an EBI Search query, the miRBase id-mapping table
(5.4 MB) and the release notes. All are CC0 and need no account; confirmed reachable
2026-12-14.

**Run.** In an empty directory, this writes the helper and checks it live and against
stubbed failures.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > rnacentral.py <<'HELPER'
"""Small stdlib client for RNAcentral: the REST API, EBI Search and the id-mapping files."""
import csv, hashlib, http.client, io, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

API = "https://rnacentral.org/api/v1"
FTP = "https://ftp.ebi.ac.uk/pub/databases/RNAcentral/current_release"
RELEASES = "https://ftp.ebi.ac.uk/pub/databases/RNAcentral/releases"
SEARCH = "https://www.ebi.ac.uk/ebisearch/ws/rest/rnacentral"
UA = "heurekaskills-rnacentral/1.0 (stdlib urllib)"
URS = re.compile(r"URS[0-9A-F]{10}")
URS_TAXID = re.compile(r"(URS[0-9A-F]{10})_([1-9][0-9]*)")


class RNAcentralError(Exception):
    """A request failed or the reply was not the documented shape."""


class NotFound(RNAcentralError):
    """RNAcentral answered that the requested id does not exist."""


# The two JSON replies RNAcentral sends with HTTP 404 for a well-formed id it does not hold.
NOT_FOUND_DETAILS = {"Not found.", "No Rna matches the given query."}


def _open(url, accept="application/json", tries=4, not_found_ok=False):
    """GET url and return (body, headers). Retries 429, 5xx and network errors.

    A 404 becomes NotFound only when not_found_ok and the body is RNAcentral's documented
    JSON not-found reply; any other 404 (an HTML page, a wrong route) is a failure."""
    last = None
    for i in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                if r.status != 200:
                    raise RNAcentralError(f"{url}: HTTP {r.status}")
                return r.read(), r.headers
        except urllib.error.HTTPError as e:
            if e.code == 404:
                body = None
                try:
                    if (e.headers.get("Content-Type") or "").startswith("application/json"):
                        body = json.loads(e.read().decode("utf-8"))
                except (ValueError, OSError, http.client.HTTPException):
                    body = None
                detail = body.get("detail") if isinstance(body, dict) else None
                if (not_found_ok and isinstance(body, dict) and set(body) == {"detail"}
                        and isinstance(detail, str) and detail in NOT_FOUND_DETAILS):
                    raise NotFound(f"{url}: {detail}") from None
                raise RNAcentralError(f"{url}: HTTP 404, not the documented not-found reply") from None
            if e.code != 429 and e.code < 500:
                raise RNAcentralError(f"{url}: HTTP {e.code}") from None
            last = f"HTTP {e.code}"
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = repr(e)
        time.sleep(2 ** i)
    raise RNAcentralError(f"{url}: gave up after {tries} tries ({last})")


def get_json(url, not_found_ok=False):
    body, headers = _open(url, not_found_ok=not_found_ok)
    ctype = headers.get("Content-Type", "")
    if not ctype.startswith("application/json"):
        raise RNAcentralError(f"{url}: expected JSON, got {ctype or 'no Content-Type'}")
    try:
        data = json.loads(body.decode("utf-8-sig"))
    except (UnicodeDecodeError, json.JSONDecodeError) as e:
        raise RNAcentralError(f"{url}: malformed JSON ({e})") from None
    if not isinstance(data, dict):
        raise RNAcentralError(f"{url}: expected a JSON object")
    return data


def _need(d, key, kind, where):
    v = d.get(key)
    if not isinstance(v, kind) or isinstance(v, bool) and kind is not bool:
        raise RNAcentralError(f"{where}: field {key!r} missing or not {kind}")
    return v


def _md5(seq):
    """RNAcentral's md5: of the sequence written with T instead of U."""
    return hashlib.md5(seq.replace("U", "T").encode()).hexdigest()


def rna(urs, md5=None):
    """One unique sequence (all species). Checks the id, and the md5 computed from the
    returned sequence against the reply's md5 and against `md5` if you pass the one you
    expect. A URS stands for one sequence, so the expected md5 is what pins its identity."""
    if not isinstance(urs, str) or not URS.fullmatch(urs):
        raise ValueError(f"not an RNAcentral URS id: {urs!r}")
    d = get_json(f"{API}/rna/{urs}", not_found_ok=True)
    if d.get("rnacentral_id") != urs:
        raise RNAcentralError(f"asked for {urs}, got {d.get('rnacentral_id')!r}")
    seq = _need(d, "sequence", str, urs)
    if _need(d, "length", int, urs) != len(seq):
        raise RNAcentralError(f"{urs}: length {d['length']} != {len(seq)} bases")
    got = _md5(seq)
    if got != _need(d, "md5", str, urs):
        raise RNAcentralError(f"{urs}: sequence does not match its md5")
    if md5 is not None and got != md5:
        raise RNAcentralError(f"{urs}: sequence md5 {got} is not the expected {md5}")
    _need(d, "is_active", bool, urs)
    return d


def rna_in_species(urs_taxid, md5=None):
    """The species-specific view (URS..._taxid): description, genes, databases. Fetches the
    parent URS too and requires the species view to carry the same sequence."""
    m = URS_TAXID.fullmatch(urs_taxid) if isinstance(urs_taxid, str) else None
    if not m:
        raise ValueError(f"not a URS_taxid id: {urs_taxid!r}")
    parent = rna(m.group(1), md5)
    d = get_json(f"{API}/rna/{urs_taxid}", not_found_ok=True)
    if d.get("rnacentral_id") != urs_taxid or d.get("taxid") != int(m.group(2)):
        raise RNAcentralError(f"asked for {urs_taxid}, got {d.get('rnacentral_id')!r} taxid {d.get('taxid')!r}")
    seq = _need(d, "sequence", str, urs_taxid)
    if _need(d, "length", int, urs_taxid) != len(seq):
        raise RNAcentralError(f"{urs_taxid}: length does not match the sequence")
    if seq != parent["sequence"]:
        raise RNAcentralError(f"{urs_taxid}: sequence differs from its parent {m.group(1)}")
    _need(d, "description", str, urs_taxid)
    return d


def xrefs(urs, taxid=None, page_size=100):
    """Every cross-reference for a URS, paged to the reported count; filter by taxid locally."""
    if not isinstance(urs, str) or not URS.fullmatch(urs):
        raise ValueError(f"not an RNAcentral URS id: {urs!r}")
    url = f"{API}/rna/{urs}/xrefs?page_size={page_size}"
    out, seen, total, pages = [], set(), None, 0
    while url:
        d = get_json(url, not_found_ok=(pages == 0))
        count = _need(d, "count", int, url)
        res = d.get("results")
        if not isinstance(res, list):
            raise RNAcentralError(f"{url}: 'results' is not a list")
        if total is None:
            total = count
        elif count != total:
            raise RNAcentralError(f"{urs}: count changed while paging ({total} -> {count})")
        pages += 1
        if pages > total // max(len(res), 1) + 2:
            raise RNAcentralError(f"{urs}: too many pages for {total} records")
        for r in res:
            acc = r.get("accession") if isinstance(r, dict) else None
            if not isinstance(acc, dict) or not isinstance(acc.get("id"), str) or r.get("upi") != urs:
                raise RNAcentralError(f"{urs}: malformed or foreign xref {r!r:.120}")
            if type(r.get("taxid")) is not int:
                raise RNAcentralError(f"{urs}: xref {acc['id']} has no integer taxid")
            key = (r.get("database"), acc["id"])
            if key in seen:
                raise RNAcentralError(f"{urs}: repeated xref {key}")
            seen.add(key)
            out.append(r)
        nxt = d.get("next")
        if nxt is not None and not (isinstance(nxt, str) and nxt.startswith(API + "/")):
            raise RNAcentralError(f"{url}: unexpected 'next' {nxt!r}")
        url = nxt
    if len(out) != total:
        raise RNAcentralError(f"{urs}: collected {len(out)} of {total} cross-references")
    if taxid is not None:
        out = [r for r in out if r.get("taxid") == taxid]
    return out


def search(query, size=20):
    """EBI Search over RNAcentral. Returns (hit_count, sequence_hits, other_hits)."""
    q = urllib.parse.urlencode({"query": query, "format": "json", "size": size,
                                "fields": "description,rna_type,TAXONOMY"})
    d = get_json(f"{SEARCH}?{q}")
    hits = _need(d, "hitCount", int, "search")
    entries = d.get("entries")
    if not isinstance(entries, list):
        raise RNAcentralError("search: 'entries' is not a list")
    if hits < 0 or len(entries) > min(hits, size) or (hits > 0 and not entries) \
            or (hits <= size and len(entries) != hits):
        raise RNAcentralError(f"search: hitCount {hits} disagrees with {len(entries)} entries")
    seqs, other = [], []
    for e in entries:
        if not isinstance(e, dict) or not isinstance(e.get("id"), str):
            raise RNAcentralError(f"search: malformed entry {e!r:.120}")
        (seqs if URS_TAXID.fullmatch(e["id"]) else other).append(e)
    return hits, seqs, other


def release(base=FTP):
    """The release number and date from base/release_notes.txt (default: the current release)."""
    body, _ = _open(f"{base}/release_notes.txt", accept="text/plain")
    m = re.search(r"RNAcentral Release (\d+), (\d{2}/\d{2}/\d{4})", body.decode("utf-8", "replace"))
    if not m:
        raise RNAcentralError("release_notes.txt: no 'RNAcentral Release N, DD/MM/YYYY' line")
    return int(m.group(1)), m.group(2)


def _parse_mapping(raw, db):
    rows = []
    for n, line in enumerate(raw.decode("utf-8").split("\n"), 1):
        line = line[:-1] if line.endswith("\r") else line  # the files use CRLF line ends
        if line == "":
            continue
        f = line.split("\t")
        if len(f) != 6 or not URS.fullmatch(f[0]) or f[1] != db.upper() or not f[3].isdigit() or not f[2] or not f[4]:
            raise RNAcentralError(f"{db}.tsv line {n}: unexpected row {line[:120]!r}")
        rows.append({"urs": f[0], "database": f[1], "external_id": f[2],
                     "taxid": int(f[3]), "rna_type": f[4], "gene": f[5]})
    if not rows:
        raise RNAcentralError(f"{db}.tsv: no rows")
    return rows


def mapping(db, rel=None, cache=".rnacentral"):
    """One expert database's id-mapping table (e.g. 'mirbase') for release `rel` (default:
    the current one), downloaded from that release's own numbered directory, never from
    current_release, and cached under that release number."""
    if not re.fullmatch(r"[a-z0-9_]+", db):
        raise ValueError(f"not a database file name: {db!r}")
    if rel is None:
        rel, _ = release()
    if type(rel) is not int or rel < 1:
        raise ValueError(f"not a release number: {rel!r}")
    base = f"{RELEASES}/{rel}.0"
    os.makedirs(cache, exist_ok=True)
    url = f"{base}/id_mapping/database_mappings/{db}.tsv"
    path = os.path.join(cache, f"r{rel}_{db}.tsv")
    side = path + ".json"
    try:
        with open(side) as fh:
            meta = json.load(fh)
        with open(path, "rb") as fh:
            raw = fh.read()
        if (isinstance(meta, dict) and meta.get("url") == url and meta.get("release") == rel
                and meta.get("size") == len(raw) and meta.get("sha256") == hashlib.sha256(raw).hexdigest()):
            return _parse_mapping(raw, db)
    except (OSError, ValueError, RNAcentralError):
        pass  # missing or bad cache: fetch it again below
    if release(base)[0] != rel:  # the numbered directory must hold the release it is named for
        raise RNAcentralError(f"{base}/release_notes.txt does not name release {rel}")
    raw, headers = _open(url, accept="text/tab-separated-values, text/plain")
    want = headers.get("Content-Length")
    if want is None or int(want) != len(raw):
        raise RNAcentralError(f"{url}: got {len(raw)} bytes, Content-Length {want}")
    rows = _parse_mapping(raw, db)  # refuse to cache a file that does not parse
    for target, data in ((path, raw), (side, json.dumps({"url": url, "release": rel, "size": len(raw),
                          "sha256": hashlib.sha256(raw).hexdigest(),
                          "last_modified": headers.get("Last-Modified")}).encode())):
        fd, tmp = tempfile.mkstemp(dir=cache)
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(data)
            os.replace(tmp, target)
        except BaseException:
            os.unlink(tmp)
            raise
    return rows
HELPER
cat > check.py <<'CHECK'
import hashlib, io, json, os, shutil, urllib.error, urllib.request
import rnacentral as r

ok = lambda m: print("ok  ", m)

# live: release, record, species view
rel, date = r.release()
if rel < 28 or len(date) != 10: raise SystemExit(f"release {rel} {date}")
ok(f"release {rel} ({date})")
d = r.rna("URS000075A546", md5="08036e5a2a91e75299436501f4182050")
if (d["rna_type"], d["length"], d["md5"], d["is_active"]) != ("pre_miRNA", 180, "08036e5a2a91e75299436501f4182050", True):
    raise SystemExit(f"record changed: {d['rna_type']} {d['length']} {d['md5']}")
ok("URS000075A546: pre_miRNA, 180 nt, md5 matches")
s = r.rna_in_species("URS000075A546_9606", md5="08036e5a2a91e75299436501f4182050")
genes = {g.split(".")[0] for g in s["genes"]}
if s["taxid"] != 9606 or not {"ENSG00000264462", "ENSG00000275708"} <= genes:
    raise SystemExit(f"species view: {s['taxid']} {genes}")
ok("species view: two Ensembl genes")

# live: cross-references
xs = r.xrefs("URS000075A546")
ids = {x["accession"]["id"] for x in xs}
if not {"MIRBASE:MI0016048", "MIRBASE:MI0031512"} <= ids or len(xs) < 10:
    raise SystemExit(f"xrefs: {len(xs)} {sorted(ids)[:5]}")
if any(x["upi"] != "URS000075A546" for x in xs) or len(ids) != len(xs):
    raise SystemExit("xrefs: foreign or repeated record")
ok(f"{len(xs)} cross-references, both miRBase hairpins")

# live: not found is not a failure
for f, a in ((r.rna, "URS9999999999"), (r.rna_in_species, "URS000075A546_10090"), (r.xrefs, "URS9999999999")):
    try:
        f(a)
        raise SystemExit(f"{a}: expected NotFound")
    except r.NotFound:
        pass
ok("unknown ids raise NotFound")
for bad in ("URS000075a546", "URS000075A54", "MI0016048", None):
    try:
        r.rna(bad)
        raise SystemExit(f"{bad!r} accepted")
    except ValueError:
        pass
ok("malformed ids refused before any request")

# live: search
hits, seqs, other = r.search("MI0016048")
if ([e["id"] for e in seqs] != ["URS000075A546_9606"]
        or sorted(e["id"] for e in other) != ["RNACG40922512349.1", "RNACG91566487790.3"]):
    raise SystemExit(f"search: {hits} {seqs} {other}")
if r.search("zzqqxxnotathing") != (0, [], []):
    raise SystemExit("empty search did not return hitCount 0 and no entries")
ok("search finds the hairpin and separates gene records")

# live: mapping file and its cache
rows = r.mapping("mirbase")
by_id = {x["external_id"]: x for x in rows}
want = {"MI0016048": ("URS000075A546", 9606, "pre_miRNA", "hsa-mir-3648-1"),
        "MI0000077": ("URS00000AF93C", 9606, "pre_miRNA", "hsa-mir-21")}
for mi, w in want.items():
    x = by_id[mi]
    if (x["urs"], x["taxid"], x["rna_type"], x["gene"]) != w:
        raise SystemExit(f"mapping row {mi} changed: {x}")
if len(rows) < 50000 or any(x["database"] != "MIRBASE" or x["gene"].endswith("\r") for x in rows):
    raise SystemExit("mapping table malformed")
ok(f"mirbase.tsv: {len(rows)} rows, MI0016048 -> URS000075A546")
cached = [p for p in os.listdir(".rnacentral") if p.endswith("_mirbase.tsv")][0]
with open(os.path.join(".rnacentral", cached), "r+b") as fh:
    fh.seek(0); fh.write(b"URS0000000000")          # same size, different bytes
real_open = r._open
calls = []
r._open = lambda url, **k: (calls.append(url), real_open(url, **k))[1]
rows2 = r.mapping("mirbase")
r._open = real_open
if len(rows2) != len(rows) or f"{r.RELEASES}/{rel}.0/id_mapping/database_mappings/mirbase.tsv" not in calls:
    raise SystemExit(f"corrupt cache was reused, or not fetched from releases/{rel}.0: {calls}")
if any("current_release/id_mapping" in u for u in calls) or cached != f"r{rel}_mirbase.tsv":
    raise SystemExit(f"mapping read from current_release or cached under the wrong release: {cached}")
ok(f"a corrupted cache is fetched again, from releases/{rel}.0")

# stubbed failures
class Resp:
    def __init__(self, body, ctype="application/json", status=200, length=None):
        self.body, self.status = body, status
        self.headers = {"Content-Type": ctype}
        if length is not None: self.headers["Content-Length"] = str(length)
    def read(self): return self.body
    def __enter__(self): return self
    def __exit__(self, *a): return False

def with_replies(replies, fn):
    # a list is served in order; a dict is served by URL suffix, so order can't hide a skipped request
    it = iter(replies) if isinstance(replies, list) else None
    def fake(req, timeout=None):
        x = next(it) if it else next(v for k, v in replies.items() if req.full_url.endswith(k))
        if isinstance(x, Exception): raise x
        return x
    real, r.time.sleep = urllib.request.urlopen, lambda s: None
    urllib.request.urlopen = fake
    try:
        return fn()
    finally:
        urllib.request.urlopen = real

def err404(body, ctype="application/json"):
    return urllib.error.HTTPError("u", 404, "nf", {"Content-Type": ctype}, io.BytesIO(body))

good = {"rnacentral_id": "URS000075A546", "sequence": "ACGU", "length": 4,
        "md5": hashlib.md5(b"ACGT").hexdigest(), "is_active": True}
cases = [
    ("HTML with 200", [Resp(b"<html></html>", "text/html")], lambda: r.rna("URS000075A546"), r.RNAcentralError),
    ("JSON body labelled text/plain", [Resp(json.dumps(good).encode(), "text/plain")], lambda: r.rna("URS000075A546"), r.RNAcentralError),
    ("HTML 404 page", [err404(b"<html>404</html>")], lambda: r.rna("URS000075A546"), r.RNAcentralError),
    ("other JSON 404", [err404(b'{"detail": "Server busy"}')], lambda: r.rna("URS000075A546"), r.RNAcentralError),
    ("wrong id", [Resp(json.dumps(dict(good, rnacentral_id="URS00000AF93C")).encode())], lambda: r.rna("URS000075A546"), r.RNAcentralError),
    ("md5 mismatch", [Resp(json.dumps(dict(good, md5="0" * 32)).encode())], lambda: r.rna("URS000075A546"), r.RNAcentralError),
    ("length mismatch", [Resp(json.dumps(dict(good, length=5)).encode())], lambda: r.rna("URS000075A546"), r.RNAcentralError),
    ("other sequence, own md5", [Resp(json.dumps(dict(good, sequence="CCCC", md5=hashlib.md5(b"CCCC").hexdigest())).encode())],
     lambda: r.rna("URS000075A546", md5=good["md5"]), r.RNAcentralError),
    ("species sequence differs", [Resp(json.dumps(good).encode()), Resp(json.dumps({"rnacentral_id": "URS000075A546_9606", "taxid": 9606, "sequence": "CCCC", "length": 4, "description": "x"}).encode())],
     lambda: r.rna_in_species("URS000075A546_9606"), r.RNAcentralError),
    ("HTML 404 with the not-found text", [err404(b'{"detail": "Not found."}', "text/html")], lambda: r.rna("URS000075A546"), r.RNAcentralError),
    ("not-found plus another field", [err404(b'{"detail": "Not found.", "error": "upstream"}')], lambda: r.rna("URS000075A546"), r.RNAcentralError),
    ("non-string detail", [err404(b'{"detail": []}')], lambda: r.rna("URS000075A546"), r.RNAcentralError),
    ("species taxid mismatch", [Resp(json.dumps(good).encode()), Resp(json.dumps({"rnacentral_id": "URS000075A546_9606", "taxid": 10090, "sequence": "ACGU", "length": 4, "description": "x"}).encode())],
     lambda: r.rna_in_species("URS000075A546_9606"), r.RNAcentralError),
]
x1 = {"upi": "URS000075A546", "database": "HGNC", "taxid": 9606, "accession": {"id": "HGNC:1"}}
x2 = dict(x1, accession={"id": "HGNC:2"})
nxt = r.API + "/rna/URS000075A546/xrefs?page=2"
page = lambda c, res, n=None: Resp(json.dumps({"count": c, "next": n, "results": res}).encode())
cases += [
    ("xref without taxid", [page(1, [{k: v for k, v in x1.items() if k != "taxid"}])], lambda: r.xrefs("URS000075A546", taxid=9606), r.RNAcentralError),
    ("xref with string taxid", [page(1, [dict(x1, taxid="9606")])], lambda: r.xrefs("URS000075A546", taxid=9606), r.RNAcentralError),
    ("search hitCount without entries", [Resp(b'{"hitCount": 4, "entries": []}')], lambda: r.search("x"), r.RNAcentralError),
    ("search hits on a zero count", [Resp(b'{"hitCount": 0, "entries": [{"id": "URS000075A546_9606"}]}')], lambda: r.search("x"), r.RNAcentralError),
    ("short xrefs", [page(2, [x1])], lambda: r.xrefs("URS000075A546"), r.RNAcentralError),
    ("repeated xref", [page(2, [x1], nxt), page(2, [x1])], lambda: r.xrefs("URS000075A546"), r.RNAcentralError),
    ("count changed", [page(2, [x1], nxt), page(3, [x2])], lambda: r.xrefs("URS000075A546"), r.RNAcentralError),
    ("foreign xref", [page(1, [dict(x1, upi="URS00000AF93C")])], lambda: r.xrefs("URS000075A546"), r.RNAcentralError),
    ("off-site next", [page(2, [x1], "https://example.org/p2")], lambda: r.xrefs("URS000075A546"), r.RNAcentralError),
    ("404 on page 2", [page(2, [x1], nxt), err404(b'{"detail": "Not found."}')], lambda: r.xrefs("URS000075A546"), r.RNAcentralError),
    ("search without entries", [Resp(b'{"hitCount": 1}')], lambda: r.search("x"), r.RNAcentralError),
]
notes = Resp(b"RNAcentral Release 28, 07/10/2026\n", "text/plain")
row = b"URS000075A546\tMIRBASE\tMI0016048\t9606\tpre_miRNA\thsa-mir-3648-1\r\n"
shutil.rmtree(".rnacentral")
cases += [
    ("truncated mapping", [notes, notes, Resp(row, "text/plain", length=len(row) + 10)], lambda: r.mapping("mirbase"), r.RNAcentralError),
    ("bad mapping row", [notes, notes, Resp(row + b"oops\r\n", "text/plain", length=len(row) + 6)], lambda: r.mapping("mirbase"), r.RNAcentralError),
    ("wrong database column", [notes, notes, Resp(row.replace(b"MIRBASE", b"RFAM"), "text/plain", length=len(row) - 3)], lambda: r.mapping("mirbase"), r.RNAcentralError),
    ("no release line", [Resp(b"hello\n", "text/plain")], lambda: r.mapping("mirbase"), r.RNAcentralError),
    ("empty RNA type", [notes, notes, Resp(row.replace(b"pre_miRNA", b""), "text/plain", length=len(row) - 9)], lambda: r.mapping("mirbase"), r.RNAcentralError),
    ("numbered directory names another release", {"/releases/28.0/release_notes.txt": Resp(b"RNAcentral Release 29, 01/01/2027\n", "text/plain"),
                                                   "/releases/28.0/id_mapping/database_mappings/mirbase.tsv": Resp(row, "text/plain", length=len(row))},
     lambda: r.mapping("mirbase", 28), r.RNAcentralError),
]
for name, replies, fn, exc in cases:
    try:
        with_replies(replies, fn)
        raise SystemExit(f"stub '{name}': no error raised")
    except exc as e:
        if exc is r.RNAcentralError and isinstance(e, r.NotFound):
            raise SystemExit(f"stub '{name}': read as NotFound")
if os.path.isdir(".rnacentral") and os.listdir(".rnacentral"):
    raise SystemExit("a refused download left files in the cache")
ok(f"{len(cases)} stubbed failures raise RNAcentralError, none read as NotFound")
two = with_replies([page(2, [x1], nxt), page(2, [x2])], lambda: r.xrefs("URS000075A546"))
if [x["accession"]["id"] for x in two] != ["HGNC:1", "HGNC:2"]:
    raise SystemExit(f"two-page xrefs not followed: {two}")
ok("a two-page cross-reference reply is followed to the end")
print("all checks passed")
CHECK
python3 -B check.py
```

Expected output, 2026-12-14:

```text
ok   release 28 (07/10/2026)
ok   URS000075A546: pre_miRNA, 180 nt, md5 matches
ok   species view: two Ensembl genes
ok   14 cross-references, both miRBase hairpins
ok   unknown ids raise NotFound
ok   malformed ids refused before any request
ok   search finds the hairpin and separates gene records
ok   mirbase.tsv: 87467 rows, MI0016048 -> URS000075A546
ok   a corrupted cache is fetched again, from releases/28.0
ok   30 stubbed failures raise RNAcentralError, none read as NotFound
ok   a two-page cross-reference reply is followed to the end
all checks passed
```

The counts (cross-references, mapping rows) grow between releases; the checks assert the
identities and floors, not today's totals.

## Sources

- RNAcentral licence: <https://rnacentral.org/license>
- REST API: <https://rnacentral.org/api/v1>; API help: <https://rnacentral.org/help/rest-api>
- Release 28 notes: <https://ftp.ebi.ac.uk/pub/databases/RNAcentral/current_release/release_notes.txt>
- EBI Search REST: <https://www.ebi.ac.uk/ebisearch/documentation/rest-api>
- The RNAcentral Consortium (2021). RNAcentral 2021: secondary structure integration, improved
  sequence search and new member databases. *Nucleic Acids Res* 49:D212–D220.
  doi:10.1093/nar/gkaa921
- The RNAcentral Consortium (2019). RNAcentral: a hub of information for non-coding RNA
  sequences. *Nucleic Acids Res* 47:D221–D229. doi:10.1093/nar/gky1034
