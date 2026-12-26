---
name: pdbe-sifts
description: Map PDB structures to UniProt residue by residue with SIFTS from PDBe, keeping label and author chains, label_seq_id, author numbers with insertion codes, and UniProt positions apart. Reads entry summaries and the weekly chain table. PDB data CC0; PDBe confirmed SIFTS carries no restrictions, naming no licence.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-structure, uniprot, crystal-structure]
covers: [sifts, pdbe, pdbe api, pdb to uniprot, uniprot to pdb, residue mapping, residue numbering, label_seq_id, auth_seq_id, auth_asym_id, struct_asym_id, label_asym_id, author chain, insertion code, pdb chain, structure-sequence alignment, mutation mapping, variant to structure, pdb_chain_uniprot, unobserved residues, protein data bank, crystal structure, cryo-em, antibody numbering]
papers: [PMID:30445541, PMID:23203869]
access: [open]
datasets: ["https://www.ebi.ac.uk/pdbe/api/mappings/uniprot_segments/1cbs", "https://www.ebi.ac.uk/pdbe/api/mappings/uniprot_segments/1tup", "https://www.ebi.ac.uk/pdbe/api/mappings/uniprot_segments/1igt", "https://www.ebi.ac.uk/pdbe/api/mappings/uniprot_segments/4daj", "https://www.ebi.ac.uk/pdbe/api/pdb/entry/summary/1cbs", "https://www.ebi.ac.uk/pdbe/api/pdb/entry/summary/1bna", "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/xml/1cbs.xml.gz", "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/xml/1igt.xml.gz", "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/xml/1tup.xml.gz", "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/xml/4daj.xml.gz", "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/xml/1bna.xml.gz", "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/flatfiles/tsv/pdb_chain_uniprot.tsv.gz"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: PDBe REST API (www.ebi.ac.uk/pdbe/api, live 2026-12-19) and SIFTS files dated 2026-12-13 (PDB release 50.26, UniProt 2026.04) / Python 3.14.6 standard library only / macOS arm64, no key
  executed: 4
  unverified: 0
---

# PDBe and SIFTS: residue-level PDB to UniProt mapping

SIFTS (Structure Integration with Function, Taxonomy and Sequence) is the PDBe and UniProt
project that maps the residues of PDB protein chains to UniProt sequences, residue by residue,
wherever a chain matches a UniProt entry. Not every residue maps: tags, linkers and domains with
no matching entry have no UniProt position. RCSB, PDBj, InterPro and Pfam all use SIFTS. This
skill reads its mappings from the PDBe REST API and from the SIFTS files, keeps the four
numbering schemes in a structure apart, and reads PDBe entry summaries. It reads the data for
analysis; it does not redistribute it. **Terms:** files in the PDB archive are CC0 1.0. The
SIFTS files cite an unnamed "licence agreement", and PDBe confirmed by email on 2026-12-20 that
no restrictions apply to them, without naming a licence; EMBL-EBI's terms of use apply to the
service and ask for attribution (cite Dana et al. 2019). UniProt is CC BY 4.0. No key or account
is needed.

## Terms of use

- **PDB archive data** (coordinates, entry metadata): CC0 1.0, per the
  [wwPDB usage policy](https://www.wwpdb.org/about/usage-policies), checked 2026-12-14.
- **SIFTS mappings:** no restrictions. PDBe confirmed this by email (pdbehelp@ebi.ac.uk,
  answered 2026-12-20, in reply to a question about these files). **They named no licence** —
  the confirmation is that no restriction applies, not a CC0 or CC BY grant, so do not cite one.
  The files' own header is what prompted the question: each XML file says it is "supplied as-is,
  under the terms and conditions of the licence agreement" while naming no agreement, and the
  [SIFTS pages](https://www.ebi.ac.uk/pdbe/docs/sifts/) name none either (checked 2026-12-14).
  The [EMBL-EBI terms of use](https://www.ebi.ac.uk/about/terms-of-use/) (revised 14 October
  2026) add no restriction of EMBL-EBI's own and expect attribution. Cite Dana, Gutmanas et al.,
  *Nucleic Acids Research* 47, D482 (2019), as the SIFTS page asks.
- **UniProt:** CC BY 4.0. Attribute UniProt when you publish UniProt positions or sequences.
- The terms of use also ask that you use EMBL-EBI only through its service interfaces. For
  more than a few thousand entries, download the chain table or the XML files rather than
  calling the API once per entry.

## Four numberings, and which one each source uses

A PDB entry names a chain twice and numbers a residue twice, and UniProt numbers it a third
way. The `rcsb-pdb` skill explains the author and label namespaces. The rule here is the
same: **never compare a number from one scheme with a number from another.**

| Concept | mmCIF name | PDBe API (`mappings/uniprot_segments`) | SIFTS XML | SIFTS chain table |
|---|---|---|---|---|
| Molecule | `entity_id` | `entity_id` | not given | not given |
| Label chain | `label_asym_id` | `struct_asym_id` | `entity/@entityId` (!) | not given |
| Author chain | `auth_asym_id` | `chain_id` | `crossRefDb[@dbSource='PDB']/@dbChainId` | `CHAIN` |
| Label residue | `label_seq_id` | `residue_number` | `residue/@dbResNum` | `RES_BEG`, `RES_END` |
| Author residue | `_pdbx_poly_seq_scheme.pdb_seq_num` + `pdb_ins_code` | `author_residue_number` + `author_insertion_code` | PDB `crossRefDb/@dbResNum`, e.g. `52A` | `PDB_BEG`, `PDB_END`, e.g. `52A` |
| UniProt position | | `unp_start`, `unp_end` | UniProt `crossRefDb/@dbResNum` | `SP_BEG`, `SP_END` |

In mmCIF the author number to join on is `_pdbx_poly_seq_scheme.pdb_seq_num` with
`pdb_ins_code` (the same value as `_atom_site.auth_seq_id` with `pdbx_PDB_ins_code`), **not**
`_pdbx_poly_seq_scheme.auth_seq_num`. The wwPDB dictionary defines that last field as "Author
provided residue number. This value may differ from the PDB residue number and may not
correspond to residue numbering within the coordinate records"
([`auth_seq_num`](https://mmcif.wwpdb.org/dictionaries/mmcif_pdbx_v50.dic/Items/_pdbx_poly_seq_scheme.auth_seq_num.html),
read 2026-12-19). In `1IGT` the two agree; the dictionary says they need not.

The traps, each checked on 2026-12-19:

- **The same letter is two different chains.** In `1TUP` the TP53 chains are author `A`, `B`,
  `C` and label `C`, `D`, `E`, and the two DNA chains are label `A` and `B` but author `E` and
  `F` — so label `A` is DNA while author `A` is protein. The chain table's `CHAIN` is the
  author letter, the XML's `entityId` is the label letter, and the API gives both. Label `C`
  and author `C` are different molecules.
- **The XML's `entityId` is not the entity id.** It holds the label chain (`C` in `1TUP`),
  while the molecule's `entity_id` is `3`.
- **PDBe's `residue_number` is `label_seq_id`.** In `1IGT`, label residue 119 of chain B is
  `pdb_seq_num` 114 in the mmCIF `_pdbx_poly_seq_scheme`, and PDBe's segment says the same.
- **A bare number cannot say which scheme it is in, so the helper will not take one.**
  `find()` takes a `ResidueRef` built by `label_residue()` or `author_residue()`, which
  carries the scheme, the chain in that scheme's namespace, and the residue you believe is
  there; a row whose residue name disagrees raises instead of answering. In `1IGT` chain B,
  label 53 is Asn and author 53 is Gly, so asking for author 53 and expecting Asn raises.
  That check has a floor, and it is worth knowing: across `1TUP`, `1IGT`, `4DAJ` and `1CU1`,
  2,497 residues sit at a label number that also exists as an author number on the same
  chain, and 2,335 of them (93.5%) hold a different residue under the two readings. In the
  other 6.5% the same amino acid sits at both, and a retyped number passes. Carrying the
  scheme through from the source is the part that always works; `expect` catches the rest.
- **Author numbers are not a coordinate system.** Antibody chains use Kabat-style numbering
  with insertion codes and gaps: in `1IGT` chain B, author residue 52 is label 52 and author
  52A is label 53. The constant-region segment runs over 326 label residues but from author
  114 to author 474. Do not count along a segment in either numbering. A range's label span
  need not even equal its UniProt span: 23,332 of the 1,055,185 rows in the 2026-12-13 chain
  table have different spans at the two ends, and PDBe's own segments do too (`10DK` chain A
  covers label 1 to 926 and UniProt 1 to 958). Read each residue's own mapping with
  `residues()`.
- **An unobserved residue can still map, and `None` is SIFTS's silence, not the entry's.**
  A segment end can carry `author_residue_number: null` (both ends of `1TUP` chains B and C,
  the end of chain A), and the chain table leaves `PDB_BEG` or `PDB_END` empty — 748,364 rows
  do. Label residue 1 of `1TUP` chain D is unobserved and still maps to TP53 residue 94. But
  the deposited entry may name an author number for it anyway: `1TUP`'s PDB file lists
  `REMARK 465     SER B    94`, while SIFTS writes `null` and `residues()` reports
  `auth_seq_id: None`. That `None` says SIFTS supplied no number, not that none exists.
- **Not every residue maps.** In `1IGT` chain B, only label residues 119 to 444 map to
  P01863. The variable domain has no UniProt mapping, so it has no UniProt position.
- **Segments and the chain table are ranges, not alignments.** A segment or table row says a
  chain covers a stretch of UniProt; it does not say which residue is which. Map a single
  residue only with `residues()`, which reads SIFTS's own per-residue assignment, and check a
  range-level source against it with `verify()`.
- **One chain can carry two accessions.** `4DAJ` is a fusion construct: chain A's label
  residues 2 to 204 and 366 to 473 map to P08483 (`ACM3_RAT`, the M3 muscarinic receptor) over
  UniProt 57 to 259 and 482 to 589, and label 205 to 365 between them map to P00720
  (`ENLYS_BPT4`, T4 lysozyme). 10,037 chains in the chain table have more than one accession.
  Never filter on a UniProt position without its accession.
- **A mapping is not an identity.** SIFTS maps engineered mutants and tagged constructs to the
  wild-type accession. Compare residue names, or the sequences, before you call a position
  wild type. `rcsb-pdb` shows the check.

## Setup

Writes `sifts.py` into the current directory: standard library only, Python 3.9 or later.
Running the block again leaves an existing `sifts.py` alone.

```bash
if [ -e sifts.py ]; then echo "sifts.py already exists; not overwriting it"; else
cat > sifts.py <<'PY'
"""sifts.py: PDBe API and SIFTS residue mappings (Python standard library only)."""
import gzip, hashlib, http.client, io, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib
import xml.etree.ElementTree as ET

API = "https://www.ebi.ac.uk/pdbe/api"
XML_URL = "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/xml/{}.xml.gz"
TSV_URL = "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/flatfiles/tsv/pdb_chain_uniprot.tsv.gz"
UA = {"User-Agent": "heurekaskills-pdbe-sifts/1.0"}
NO_DATA = {"message": "Requested endpoint does not contain any data"}
NS = "{http://www.ebi.ac.uk/pdbe/docs/sifts/eFamily.xsd}"
TSV_HEADER = ["PDB", "CHAIN", "SP_PRIMARY", "RES_BEG", "RES_END",
              "PDB_BEG", "PDB_END", "SP_BEG", "SP_END"]
LABEL, AUTHOR = "label", "author"
AA3 = {"ALA": "A", "ARG": "R", "ASN": "N", "ASP": "D", "CYS": "C", "GLN": "Q", "GLU": "E",
       "GLY": "G", "HIS": "H", "ILE": "I", "LEU": "L", "LYS": "K", "MET": "M", "PHE": "F",
       "PRO": "P", "SER": "S", "THR": "T", "TRP": "W", "TYR": "Y", "VAL": "V"}


class NotFound(Exception):
    """PDBe gave its documented 404 no-data reply for exactly this id."""


class PDBeError(Exception):
    """Transport, status, shape or identity failure. Never read it as 'no data'."""


def pdb_id(s):
    s = str(s).strip().lower()
    if not re.fullmatch(r"[1-9][a-z0-9]{3}", s):
        raise ValueError(f"not a four-character PDB id: {s!r}")
    return s


def _no_repeats(pairs):
    """json object_pairs_hook: a repeated key means two answers, not the last one."""
    seen = set()
    for k, _ in pairs:
        if k in seen:
            raise ValueError(f"the JSON object repeats the key {k!r}")
        seen.add(k)
    return dict(pairs)


def _header(headers, name, url):
    """The one value the reply gives for a header, or None. Whitespace is not a digit."""
    get_all = getattr(headers, "get_all", None)
    raw = get_all(name) if get_all else ([headers[name]] if name in headers else [])
    vals = {str(v).strip() for v in (raw or [])}
    if not vals:
        return None
    if len(vals) != 1:
        raise PDBeError(f"{url}: the reply gives conflicting {name} headers {sorted(vals)}")
    return vals.pop()


def _declared_length(headers, url):
    """The body length the reply declares, or None."""
    v = _header(headers, "Content-Length", url)
    if v is None:
        return None
    if not re.fullmatch(r"\d+", v):
        raise PDBeError(f"{url}: unreadable Content-Length {v!r}")
    return int(v)


def _part(headers, status, url):
    """(first byte of this part, length of the whole file), from the headers alone."""
    length = _declared_length(headers, url)
    if status == 200:
        if length is None:
            raise PDBeError(f"{url}: HTTP 200 declares no Content-Length, so nothing says "
                            "the body arrived whole")
        return 0, length
    rng = _header(headers, "Content-Range", url)
    m = re.fullmatch(r"bytes (\d+)-(\d+)/(\d+)", rng or "")
    if not m:
        raise PDBeError(f"{url}: HTTP 206 with unreadable Content-Range {rng!r}")
    first, last, whole = int(m[1]), int(m[2]), int(m[3])
    if not (first <= last < whole) or length != last - first + 1:
        raise PDBeError(f"{url}: HTTP 206 says 'bytes {first}-{last}/{whole}' "
                        f"and declares {length} bytes")
    return first, whole


def _same_source(url, answered):
    """The bytes must come from the URL asked for, on the response and the error path."""
    want = urllib.parse.urlsplit(url)
    have = urllib.parse.urlsplit(str(answered or ""))
    if (have.scheme, have.netloc, have.path) != (want.scheme, want.netloc, want.path):
        raise PDBeError(f"{url}: answered by {answered!r}, which is somewhere else")


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """PDBe's endpoints answer without redirecting (measured 2026-12-19, 0 redirects on
    all four). A redirect here would move the read to a host we have not checked."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise PDBeError(f"{req.full_url}: HTTP {code} redirect to {newurl}; not following it")


_opener = urllib.request.build_opener(_NoRedirect)


def fetch(url, limit, tries=8, parts=200):
    """(status, content_type, body), from this URL, whole.

    The reply must come from the URL asked for and must declare its own length; the body
    is kept only when the bytes received equal that length, so it is never 'complete
    because it parsed'. EMBL-EBI's file server drops large transfers part-way (0 of 5
    plain requests for the 6.3 MB chain table finished on 2026-12-19), so a dropped body
    is resumed with a Range request, and every part has to say which byte it starts at
    and how long the whole file is. `tries` is the number of attempts in a row that may
    fetch nothing new, so a slow but advancing download is not cut off; `parts` caps the
    attempts in all. A redirect, an answer from somewhere else, a part that starts at the
    wrong byte, or a file that changes size mid-download raises."""
    got, total, ctype, why, stalled = b"", None, "", None, 0
    for _ in range(parts):
        if stalled:
            time.sleep(min(2 ** stalled, 30))
        before = len(got)
        head = dict(UA)
        if got:
            head["Range"] = f"bytes={len(got)}-"
        try:
            with _opener.open(urllib.request.Request(url, headers=head), timeout=180) as r:
                _same_source(url, r.url)
                if r.status not in (200, 206):  # 203 and 205 are not this contract
                    raise PDBeError(f"{url}: HTTP {r.status}")
                first, whole = _part(r.headers, r.status, url)
                if r.status == 200:
                    got, first = b"", 0         # no Range sent, or the server ignored it
                if first != len(got):
                    raise PDBeError(f"{url}: asked for byte {len(got)} and was sent byte {first}")
                if whole > limit:
                    raise PDBeError(f"{url}: {whole} bytes is more than the {limit} allowed")
                if total is None:
                    total = whole
                elif whole != total:
                    raise PDBeError(f"{url}: the file was {total} bytes and is now {whole}")
                ctype = r.headers.get("Content-Type", "")
                try:
                    got += r.read(total - first)
                except http.client.IncompleteRead as e:
                    got += e.partial
                    why = f"dropped after {len(got)} of {total} bytes"
            if len(got) > total:
                raise PDBeError(f"{url}: {len(got)} bytes for a file of {total}")
            if len(got) == total:
                if got[:2] == b"\x1f\x8b":  # the whole declared length arrived: corruption, not a cut
                    try:
                        gzip.decompress(got)
                    except (OSError, EOFError, zlib.error) as e:
                        raise PDBeError(f"{url}: all {total} bytes arrived and are not a "
                                        f"complete gzip file ({e})") from None
                return 200, ctype, got
            why = why or f"stopped at {len(got)} of {total} bytes"
        except urllib.error.HTTPError as e:
            _same_source(url, e.url)
            if e.code == 429 or e.code >= 500:
                why = f"HTTP {e.code}"
            else:
                declared = _declared_length(e.headers, url)
                try:
                    body = e.read(limit + 1)
                except (http.client.HTTPException, OSError):
                    body = b""
                if len(body) > limit:
                    raise PDBeError(f"{url}: reply is larger than {limit} bytes")
                if declared is None:
                    raise PDBeError(f"{url}: HTTP {e.code} declares no Content-Length, so "
                                    "nothing says the body arrived whole")
                if declared == len(body):
                    return e.code, e.headers.get("Content-Type", ""), body
                why = f"short read: {len(body)} of {declared} bytes"
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            why = repr(e)
        stalled = 0 if len(got) > before else stalled + 1
        if stalled >= tries:
            break
    gave_up = (f"nothing new in {stalled} tries" if stalled >= tries
               else f"{parts} parts were not enough")
    raise PDBeError(f"{url}: {len(got)} of {total} bytes; {gave_up} ({why})")


def api(path, pid):
    """The record keyed by pid. NotFound only for PDBe's documented no-data 404."""
    pid = pdb_id(pid)
    url = f"{API}/{path}/{pid}"
    status, ctype, body = fetch(url, 20_000_000)
    try:  # a BOM, an empty body or a repeated key fails here
        data = json.loads(body.decode("utf-8"), object_pairs_hook=_no_repeats)
    except ValueError as e:
        raise PDBeError(f"{url}: HTTP {status}, body is not one plain JSON object ({e})") from None
    if status == 404 and data == NO_DATA:
        raise NotFound(f"PDBe has no {path} data for {pid}")
    if status != 200:
        raise PDBeError(f"{url}: HTTP {status}: {str(data)[:200]}")
    if not isinstance(data, dict) or list(data) != [pid]:
        got = list(data)[:3] if isinstance(data, dict) else type(data).__name__
        raise PDBeError(f"{url}: expected one record keyed {pid!r}, got {got}")
    return data[pid]


def summary(pid):
    """Entry summary: title, methods, dates. NotFound means PDBe holds no such entry."""
    rec = api("pdb/entry/summary", pid)
    if not (isinstance(rec, list) and len(rec) == 1 and isinstance(rec[0], dict)):
        raise PDBeError(f"{pid}: unexpected entry summary shape")
    e = rec[0]
    ms = e.get("experimental_method")
    if not (isinstance(e.get("title"), str) and e["title"].strip()
            and isinstance(ms, list) and ms and all(isinstance(m, str) and m.strip() for m in ms)
            and isinstance(e.get("release_date"), str)
            and re.fullmatch(r"\d{8}", e["release_date"])):
        raise PDBeError(f"{pid}: the summary names no title, method or release date, so it is "
                        f"no evidence the entry exists: "
                        f"{[e.get(k) for k in ('title', 'experimental_method', 'release_date')]}")
    return e


def _end(d, where):
    if not isinstance(d, dict):
        raise PDBeError(f"{where}: segment end is not an object")
    try:  # all three keys must be present; null is a value, a missing key is a failure
        idx, num, ins = d["residue_number"], d["author_residue_number"], d["author_insertion_code"]
    except KeyError:
        raise PDBeError(f"{where}: segment end is missing a field: {d}") from None
    if (type(idx) is not int or idx < 1 or (num is not None and type(num) is not int)
            or (ins is not None and not (isinstance(ins, str) and len(ins) <= 1))):
        raise PDBeError(f"{where}: bad segment end {d}")
    return idx, num, ("" if ins is None else ins.strip())  # a blank code means no insertion code


def segments(pid):
    """SIFTS UniProt segments: which chains map to which accession, over which ranges.

    Range-level only: use residues() to map a single residue, and verify() to check
    these segments against the per-residue file.
    [] means PDBe holds the entry and maps none of it to UniProt (DNA only, say).
    NotFound means PDBe holds no such entry."""
    pid = pdb_id(pid)
    try:
        rec = api("mappings/uniprot_segments", pid)
    except NotFound:
        summary(pid)  # raises NotFound itself when the entry does not exist
        return []
    unp = rec.get("UniProt") if isinstance(rec, dict) else None
    if not isinstance(unp, dict) or not unp:
        raise PDBeError(f"{pid}: a 200 reply with no UniProt mappings in it")
    out, chains = [], {}
    for acc, u in unp.items():
        maps = u.get("mappings") if isinstance(u, dict) else None
        if not isinstance(maps, list) or not maps:
            raise PDBeError(f"{pid} {acc}: no mappings list")
        for m in maps:
            where = f"{pid} {acc}"
            try:
                ent, auth, label = m["entity_id"], m["chain_id"], m["struct_asym_id"]
                us, ue = m["unp_start"], m["unp_end"]
                s, e = _end(m["start"], where), _end(m["end"], where)
            except (KeyError, TypeError):
                raise PDBeError(f"{where}: segment is missing a field: {m}") from None
            if not (type(ent) is int and isinstance(auth, str) and auth
                    and isinstance(label, str) and label and type(us) is int and type(ue) is int):
                raise PDBeError(f"{where}: bad segment fields: {m}")
            if ue < us or e[0] < s[0]:
                raise PDBeError(f"{where} chain {auth}/{label}: reversed range {m}")
            if chains.setdefault(label, (auth, ent)) != (auth, ent):
                raise PDBeError(f"{pid}: label chain {label} is given as {chains[label]} and {(auth, ent)}")
            for o in out:
                if o["struct_asym_id"] == label and s[0] <= o["label_seq_end"] and o["label_seq_start"] <= e[0]:
                    raise PDBeError(f"{pid}: overlapping segments on label chain {label}")
            out.append({"pdb_id": pid, "accession": acc, "entity_id": ent,
                        "auth_asym_id": auth, "struct_asym_id": label,
                        "label_seq_start": s[0], "label_seq_end": e[0],
                        "unp_start": us, "unp_end": ue,
                        "auth_start": s[1:], "auth_end": e[1:]})
    return out


def _xml_root(pid, body, url):
    try:
        with gzip.GzipFile(fileobj=io.BytesIO(body)) as g:
            xml = g.read(500_000_001)
    except (OSError, EOFError, zlib.error) as e:
        raise PDBeError(f"{url}: not a complete gzip file ({e})") from None
    if len(xml) > 500_000_000:
        raise PDBeError(f"{url}: unpacks to more than 500 MB")
    try:
        root = ET.fromstring(xml)
    except ET.ParseError as e:
        raise PDBeError(f"{url}: not XML ({e})") from None
    if (root.tag != NS + "entry" or root.get("dbAccessionId") != pid
            or root.get("dbCoordSys") != "PDBe"):
        raise PDBeError(f"{url}: file is for {root.get('dbAccessionId')!r}, not {pid!r}")
    declared = _listdb(root)  # scoped to listDB: mapRegion carries <db> elements too
    for want in (("PDB", "PDBresnum"), ("UniProt", "UniProt")):
        if declared.get(want[0], {}).get("coords") != want[1]:
            raise PDBeError(f"{url}: listDB does not declare {want[0]} in {want[1]} "
                            f"coordinates, so the cross-references cannot be read")
    return root


def _listdb(root):
    """What the file says each source is: its coordinate system and version."""
    lst = root.find(NS + "listDB")
    return {} if lst is None else {
        d.get("dbSource"): {"coords": d.get("dbCoordSys"), "version": d.get("dbVersion")}
        for d in lst.findall(NS + "db")}


def release(pid):
    """What the entry's SIFTS file says it was built from: its date and source versions.

    Compare it with the chain table's first line before you combine the two."""
    pid = pdb_id(pid)
    url = XML_URL.format(pid)
    status, ctype, body = fetch(url, 200_000_000)
    if status != 200:
        raise PDBeError(f"{url}: HTTP {status}")
    root = _xml_root(pid, body, url)
    date = root.get("date")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date or ""):
        raise PDBeError(f"{url}: no build date on the file")
    return {"date": date,
            "versions": {k: v["version"] for k, v in _listdb(root).items()}}


def _residue_row(pid, label, res, url):
    """One residue, every numbering kept apart and every coordinate system checked."""
    refs = res.findall(NS + "crossRefDb")
    if any(not c.get("dbSource") for c in refs):
        raise PDBeError(f"{url}: a cross-reference without dbSource in chain {label}: {res.attrib}")
    pdb = [c for c in refs if c.get("dbSource") == "PDB"]
    unp = [c for c in refs if c.get("dbSource") == "UniProt"]
    if (res.get("dbSource") != "PDBe" or res.get("dbCoordSys") != "PDBe"
            or len(pdb) != 1 or len(unp) > 1
            or pdb[0].get("dbCoordSys") != "PDBresnum"
            or pdb[0].get("dbAccessionId") != pid or not pdb[0].get("dbChainId")
            or not re.fullmatch(r"[1-9]\d*", res.get("dbResNum") or "")
            or not res.get("dbResName")
            or (unp and not (unp[0].get("dbCoordSys") == "UniProt"
                             and unp[0].get("dbAccessionId")
                             and re.fullmatch(r"[1-9]\d*", unp[0].get("dbResNum") or "")))):
        raise PDBeError(f"{url}: unexpected residue in chain {label}: {res.attrib} "
                        f"{[c.attrib for c in pdb + unp]}")
    num = pdb[0].get("dbResNum")
    m = re.fullmatch(r"(-?\d+)([A-Za-z]?)", num or "")
    if num != "null" and not m:
        raise PDBeError(f"{url}: unreadable author residue number {num!r}")
    return {"struct_asym_id": label, "label_seq_id": int(res.get("dbResNum")),
            "auth_asym_id": pdb[0].get("dbChainId"),
            "auth_seq_id": int(m[1]) if m else None, "ins_code": m[2] if m else "",
            "resname": res.get("dbResName"),
            "accession": unp[0].get("dbAccessionId") if unp else None,
            "unp_pos": int(unp[0].get("dbResNum")) if unp else None}


def residues(pid):
    """One row per residue from the entry's SIFTS XML, every numbering kept apart.

    Every segment declares the label range it covers, and the residues listed in it
    must be exactly that range: a file cut off after a complete residue raises.
    auth_seq_id is None where SIFTS wrote `null`, which says SIFTS supplied no author
    number, not that the deposited entry has none (1TUP REMARK 465 names B 94).
    accession and unp_pos are None where SIFTS maps the residue to no UniProt entry.
    [] means the file is complete and names no protein chain (1BNA, a DNA dodecamer)."""
    pid = pdb_id(pid)
    url = XML_URL.format(pid)
    status, ctype, body = fetch(url, 200_000_000)
    if status != 200:
        raise PDBeError(f"{url}: HTTP {status}")
    root = _xml_root(pid, body, url)
    rows, seen, entities = [], set(), 0
    for ent in root.iter(NS + "entity"):
        entities += 1
        label = ent.get("entityId")  # entityId is the LABEL chain
        if not label:
            raise PDBeError(f"{url}: an entity with no entityId")
        if ent.get("type") != "protein":
            raise PDBeError(f"{url}: entity {label} is {ent.get('type')!r}; this reads "
                            "SIFTS's protein chains and will not guess at another type")
        auth_chains = set()
        for seg in ent.iter(NS + "segment"):
            start, end = seg.get("start"), seg.get("end")
            if not (re.fullmatch(r"[1-9]\d*", start or "") and re.fullmatch(r"[1-9]\d*", end or "")
                    and int(start) <= int(end)):
                raise PDBeError(f"{url}: segment {seg.get('segId')!r} of chain {label} declares "
                                f"no label range ({start!r} to {end!r}), so a short file cannot "
                                "be told from a short chain")
            if seg.get("segId") != f"{pid}_{label}_{start}_{end}":
                raise PDBeError(f"{url}: segment id {seg.get('segId')!r} disagrees with its own "
                                f"bounds {pid}_{label}_{start}_{end}")
            got = []
            for res in seg.iter(NS + "residue"):
                row = _residue_row(pid, label, res, url)
                key = (label, row["label_seq_id"])
                if key in seen:
                    raise PDBeError(f"{url}: label residue {label} {row['label_seq_id']} appears twice")
                seen.add(key)
                auth_chains.add(row["auth_asym_id"])
                got.append(row["label_seq_id"])
                rows.append(row)
            if got != list(range(int(start), int(end) + 1)):
                raise PDBeError(f"{url}: segment {seg.get('segId')} declares label residues "
                                f"{start} to {end} and lists {len(got)} numbers that are not "
                                f"exactly that range, in order")
        if len(auth_chains) != 1:
            raise PDBeError(f"{url}: label chain {label} has author chains {sorted(map(str, auth_chains))}")
    if entities and not rows:
        raise PDBeError(f"{url}: {entities} protein entities and no residues")
    return rows


class ResidueRef:
    """One residue, named in exactly one numbering scheme, with the residue expected there.

    A bare integer cannot say which scheme it is in, so the scheme is part of the
    reference and find() reads it from here rather than from which function was called.
    `expect` is the residue you believe sits at that number, one- or three-letter:
    find() refuses a row whose residue name disagrees, which is what catches a number
    taken from the other scheme. Build one with label_residue() or author_residue()."""
    __slots__ = ("scheme", "chain", "number", "ins_code", "expect")

    def __init__(self, scheme, chain, number, expect, ins_code=""):
        if scheme not in (LABEL, AUTHOR):
            raise ValueError(f"scheme must be {LABEL!r} or {AUTHOR!r}, not {scheme!r}")
        if type(chain) is not str or not chain.strip():
            raise ValueError(f"the {scheme} chain must be a non-empty string, not {chain!r}")
        if type(number) is not int:  # type(), so True does not pass as 1
            raise ValueError(f"the {scheme} residue number must be an int, not {number!r}")
        if scheme == LABEL and number < 1:
            raise ValueError(f"label_seq_id starts at 1, so {number!r} is not one")
        if type(ins_code) is not str:
            raise ValueError(f"the insertion code must be a string, not {ins_code!r}")
        ins = ins_code.strip()
        if ins and not re.fullmatch(r"[A-Za-z]", ins):
            raise ValueError(f"not an insertion code: {ins_code!r}")
        if ins and scheme == LABEL:
            raise ValueError("label numbering carries no insertion codes")
        if type(expect) is not str or not re.fullmatch(r"[A-Za-z0-9]{1,3}", expect.strip()):
            raise ValueError(f"expect must name the residue you believe is there, not {expect!r}")
        self.scheme, self.chain, self.number = scheme, chain, number
        self.ins_code, self.expect = ins, expect.strip().upper()

    def __repr__(self):
        return f"{self.scheme} {self.chain} {self.number}{self.ins_code} (expecting {self.expect})"


def label_residue(struct_asym_id, label_seq_id, expect):
    """A residue named by LABEL chain (mmCIF label_asym_id) and label_seq_id."""
    return ResidueRef(LABEL, struct_asym_id, label_seq_id, expect)


def author_residue(auth_asym_id, auth_seq_id, expect, ins_code=""):
    """A residue named by AUTHOR chain, author number and insertion code, as papers cite it."""
    return ResidueRef(AUTHOR, auth_asym_id, auth_seq_id, expect, ins_code)


def _is_residue(resname, expect):
    a = (resname or "").strip().upper()
    b = expect.strip().upper()
    return a == b or (len(b) == 1 and AA3.get(a) == b)


def find(rows, ref):
    """The residues() row for a ResidueRef, or None when that chain has no such residue.

    Raises PDBeError when the residue there is not the one the reference expects."""
    if not isinstance(ref, ResidueRef):
        raise TypeError("find() takes a ResidueRef from label_residue() or author_residue(), "
                        f"not {type(ref).__name__}: a bare number cannot say which numbering "
                        "scheme it came from")
    if ref.scheme == LABEL:
        hits = [r for r in rows if r["struct_asym_id"] == ref.chain
                and r["label_seq_id"] == ref.number]
    else:
        hits = [r for r in rows if r["auth_asym_id"] == ref.chain
                and r["auth_seq_id"] == ref.number and r["ins_code"] == ref.ins_code]
    if len(hits) > 1:
        raise PDBeError(f"{ref!r} matches {len(hits)} residues")
    if not hits:
        return None
    row = hits[0]
    if not _is_residue(row["resname"], ref.expect):
        raise PDBeError(
            f"{ref!r} is {row['resname']}, not {ref.expect}: that row is label "
            f"{row['struct_asym_id']} {row['label_seq_id']} / author {row['auth_asym_id']} "
            f"{row['auth_seq_id']}{row['ins_code']}. A number read in the other numbering "
            "scheme is the usual cause.")
    return row


def verify(pid, rows=None, segs=None, table=None):
    """Check the range-level sources against the per-residue file, and return the counts.

    At every segment end, and at every chain-table range end, the author chain, author
    number, insertion code, accession and UniProt position must be the ones the XML gives
    for that label residue. Raises PDBeError on any disagreement. `table` takes the
    chain_table() rows for this entry; the XML supplies the label chain the table omits."""
    pid = pdb_id(pid)
    rows = residues(pid) if rows is None else rows
    segs = segments(pid) if segs is None else segs
    by = {(r["struct_asym_id"], r["label_seq_id"]): r for r in rows}
    label_of = {}
    for r in rows:
        if label_of.setdefault(r["auth_asym_id"], r["struct_asym_id"]) != r["struct_asym_id"]:
            raise PDBeError(f"{pid}: author chain {r['auth_asym_id']} is two label chains")

    def at(label, lseq, auth_chain, auth, ins, acc, pos, what):
        r = by.get((label, lseq))
        if r is None:
            raise PDBeError(f"{pid}: {what} names label {label} {lseq}, which the XML has not got")
        mine = (r["auth_asym_id"], r["auth_seq_id"], r["ins_code"], r["accession"], r["unp_pos"])
        if mine != (auth_chain, auth, ins, acc, pos):
            raise PDBeError(f"{pid}: {what} says {(auth_chain, auth, ins, acc, pos)} for label "
                            f"{label} {lseq} and the XML says {mine}")

    for s in segs:
        at(s["struct_asym_id"], s["label_seq_start"], s["auth_asym_id"], s["auth_start"][0],
           s["auth_start"][1], s["accession"], s["unp_start"], "the API segment start")
        at(s["struct_asym_id"], s["label_seq_end"], s["auth_asym_id"], s["auth_end"][0],
           s["auth_end"][1], s["accession"], s["unp_end"], "the API segment end")
    checked_table = 0
    for t in table or ():
        if t["pdb_id"] != pid:
            raise PDBeError(f"{pid}: chain-table row for {t['pdb_id']}")
        label = label_of.get(t["auth_asym_id"])
        if label is None:
            raise PDBeError(f"{pid}: the table names author chain {t['auth_asym_id']}, "
                            "which the XML has not got")
        for which, lseq, pos in (("start", t["label_seq_start"], t["unp_start"]),
                                 ("end", t["label_seq_end"], t["unp_end"])):
            num, ins = _author_end(t[f"auth_{which}"])
            at(label, lseq, t["auth_asym_id"], num, ins, t["accession"], pos,
               f"the chain-table row {which}")
            checked_table += 1
    return {"segment_ends": 2 * len(segs), "table_ends": checked_table}


def _author_end(text):
    """A chain-table author endpoint: (number, insertion code), (None, '') if unobserved."""
    if text == "":
        return None, ""
    m = re.fullmatch(r"(-?\d+)([A-Za-z]?)", text)
    if not m:
        raise PDBeError(f"not an author endpoint: {text!r}")
    return int(m[1]), m[2]


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def _atomic_write(path, data):
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(path)), suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def _verified_meta(path):
    """The sidecar for a local chain table, checked against the file. Raises otherwise."""
    side = path + ".json"
    try:
        with open(side) as f:
            meta = json.load(f, object_pairs_hook=_no_repeats)
    except (OSError, ValueError) as e:
        raise PDBeError(f"{side}: no usable sidecar ({e}); run download_chain_table()") from None
    if not (isinstance(meta, dict) and meta.get("url") == TSV_URL
            and type(meta.get("size")) is int and type(meta.get("rows")) is int
            and isinstance(meta.get("sha256"), str) and isinstance(meta.get("release"), str)):
        raise PDBeError(f"{side}: not the sidecar download_chain_table() writes: {meta}")
    if os.path.getsize(path) != meta["size"] or _sha256(path) != meta["sha256"]:
        raise PDBeError(f"{path}: does not match its sidecar; run download_chain_table() again")
    try:  # a sidecar pins the bytes; it does not make them a gzip table
        with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
            head, cols = next(f), next(f)
    except (OSError, EOFError, zlib.error, StopIteration, UnicodeDecodeError) as e:
        raise PDBeError(f"{path}: not a complete gzip table ({e!r})") from None
    if not head.startswith("# ") or cols.rstrip("\r\n").split("\t") != TSV_HEADER:
        raise PDBeError(f"{path}: unexpected header {[head[:60], cols[:60]]}")
    return meta


def download_chain_table(dest="pdb_chain_uniprot.tsv.gz"):
    """SIFTS's chain-level table, verified, with a sidecar. Reuses a copy that still verifies.

    `size` is the length the server declared and fetch() matched, so it is evidence from
    outside the bytes; the SHA-256 only pins the copy on disk to the one checked here."""
    try:
        return _verified_meta(dest)
    except PDBeError:
        pass  # no copy, or one that no longer verifies: fetch again
    status, ctype, body = fetch(TSV_URL, 100_000_000)
    if status != 200:
        raise PDBeError(f"{TSV_URL}: HTTP {status}")
    try:
        text = gzip.decompress(body).decode("utf-8")
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise PDBeError(f"{TSV_URL}: not a complete gzip file of UTF-8 text ({e})") from None
    lines = text.splitlines()  # the release line ends in LF, every other line in CRLF
    if len(lines) < 2 or not lines[0].startswith("# ") or lines[1].split("\t") != TSV_HEADER:
        raise PDBeError(f"{TSV_URL}: unexpected header {lines[:2]}")
    rows = sum(1 for l in lines[2:] if l.strip() and _row(l, TSV_URL))  # every row must parse
    if not rows:
        raise PDBeError(f"{TSV_URL}: no rows")
    meta = {"url": TSV_URL, "size": len(body), "sha256": hashlib.sha256(body).hexdigest(),
            "release": lines[0][2:].strip(), "rows": rows}
    _atomic_write(dest, body)
    _atomic_write(dest + ".json", json.dumps(meta, indent=1).encode())
    return meta


def _row(line, where):
    p = line.rstrip("\r\n").split("\t")
    if (len(p) != 9 or not re.fullmatch(r"[1-9][a-z0-9]{3}", p[0]) or not p[1] or not p[2]
            or not all(re.fullmatch(r"[1-9]\d*", p[i]) for i in (3, 4, 7, 8))
            or int(p[3]) > int(p[4])
            or not all(re.fullmatch(r"(-?\d+[A-Za-z]?)?", p[i]) for i in (5, 6))):
        raise PDBeError(f"{where}: bad row {line!r}")
    return {"pdb_id": p[0], "auth_asym_id": p[1], "accession": p[2],
            "label_seq_start": int(p[3]), "label_seq_end": int(p[4]),
            "auth_start": p[5], "auth_end": p[6],  # author number + insertion code, '' if unobserved
            "unp_start": int(p[7]), "unp_end": int(p[8]),
            "unp_reversed": int(p[7]) > int(p[8])}  # SIFTS lists a few UniProt ranges backwards


def chain_table(path="pdb_chain_uniprot.tsv.gz"):
    """Rows of the chain table, renamed so every number says which scheme it is in.

    Checks the file against its sidecar before it yields anything, and checks the row
    count against the sidecar after the last row, so take the whole table rather than
    breaking out early. Range-level: a row says a chain covers a UniProt range, not
    which residue is which."""
    meta = _verified_meta(path)
    n = 0
    try:
        with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
            next(f)
            if next(f).rstrip("\r\n").split("\t") != TSV_HEADER:
                raise PDBeError(f"{path}: unexpected header")
            for line in f:
                if line.strip():
                    n += 1
                    yield _row(line, path)
    except (OSError, EOFError, zlib.error, StopIteration) as e:
        raise PDBeError(f"{path}: the file stops early or is not gzip ({e!r})") from None
    if n != meta["rows"]:
        raise PDBeError(f"{path}: {n} rows, and its sidecar says {meta['rows']}")


def chains_covering(accession, position, path="pdb_chain_uniprot.tsv.gz"):
    """Chain-table rows for this accession whose UniProt range contains position.

    Each row names a chain to map with residues(); its range does not locate the residue.
    A backwards range (unp_reversed) is read between its two ends. [] is an answer: the
    whole table verified and no range covers the position."""
    return [r for r in chain_table(path) if r["accession"] == accession
            and min(r["unp_start"], r["unp_end"]) <= position <= max(r["unp_start"], r["unp_end"])]
PY
fi
```

What it gives you:

- `residues(pdb_id)`: one row per residue from the entry's SIFTS XML, with label chain and
  number, author chain, number and insertion code, residue name, and UniProt accession and
  position. `auth_seq_id` is `None` where SIFTS wrote `null`; `accession` and `unp_pos` are
  `None` where the residue maps to no UniProt entry. `[]` means the file is complete and
  names no protein chain (`1BNA`). **Use this for any single residue.**
- `label_residue(struct_asym_id, label_seq_id, expect)` and
  `author_residue(auth_asym_id, auth_seq_id, expect, ins_code="")` build a reference that
  carries its own numbering scheme; `find(rows, ref)` resolves one. `expect` is the residue
  you believe is there, one- or three-letter: `find` raises rather than answer when the row
  holds a different residue, which is how a number taken from the other scheme is caught.
  `None` means that chain has no such residue — which is itself worth reading as a possible
  scheme mixup. There is no way to ask for a single residue without naming the residue: if
  you do not know which one it is, filter `rows` yourself on the key that names the scheme
  (`label_seq_id` or `auth_seq_id`, or `unp_pos` with its `accession`), as the chain-table
  example below does.
- `segments(pdb_id)`: range-level SIFTS segments from the PDBe API: which chains map to which
  accession, with `entity_id`, `auth_asym_id`, `struct_asym_id`, label and UniProt start and
  end, and the author numbers (with insertion codes) at each end. It raises if a label chain is
  given two author chains or entities, or two segments overlap on one label chain. Separated
  segments on one chain and several accessions on one chain are ordinary and are kept
  (`4DAJ`). `[]` means PDBe has the entry and maps none of it to UniProt (`1BNA`, a DNA
  dodecamer). `NotFound` means PDBe has no such entry.
- `verify(pdb_id, rows=None, segs=None, table=None)`: checks the range-level sources against
  the per-residue file. At every segment end, and every chain-table range end, the author
  chain, author number, insertion code, accession and UniProt position have to be the ones
  the XML gives for that label residue. It returns how many ends it checked and raises on any
  disagreement. This is what establishes that the API, the flat table and the XML agree,
  rather than assuming it.
- `release(pdb_id)`: the build date and source versions the entry's XML declares, to compare
  with the chain table's first line before you combine the two.
- `summary(pdb_id)`: PDBe's entry summary (title, methods, dates, assemblies).
- `download_chain_table()`, `chain_table()` and `chains_covering(accession, position)`: the
  weekly chain-level table, below.

Every call raises `PDBeError` for a transport failure, a reply from anywhere but the URL
asked for, a non-JSON or non-XML body, a JSON object with a repeated key, a status other than
the documented ones, a missing field, or a record for a different entry than the one asked
for. `NotFound` is raised only for PDBe's documented 404 body,
`{"message": "Requested endpoint does not contain any data"}`, received in full — and "in
full" is checked, because every one of the four surfaces declares `Content-Length` (measured
2026-12-19), and `fetch` refuses a reply that declares none. A reply shorter than its declared
length is resumed or retried, never parsed.

What shapes `fetch` is EMBL-EBI's file server, which drops large transfers part-way: on
2026-12-19, 0 of 5 plain requests for the 6.3 MB chain table reached the end — one returned
nothing at all, the other four stopped between 80 KB and 3.4 MB in, and two earlier attempts
failed to connect at all. So `fetch` resumes a dropped body with a `Range` request — each part
must say which byte it starts at and how long the whole file is — and gives up only after
eight attempts in a row that fetch nothing new. The table downloaded in 57 seconds that way on
2026-12-19. The API was steady the same day: 24 requests over two endpoints and 12 entries
returned 22 × `200` and 2 × `404`, none of them a `5xx`. `fetch` retries `429` and `5xx`
anyway, because that retry costs nothing on a day when nothing fails — but the eight-try budget
is sized for the file server, which is where the failures were.

## Mapping residues

```python
import sifts

rows = sifts.residues("1tup")

# A residue in label numbering (mmCIF label_asym_id + label_seq_id)
print(sorted({(s["auth_asym_id"], s["struct_asym_id"]) for s in sifts.segments("1tup")}))
r = sifts.find(rows, sifts.label_residue("C", 1, "SER"))
print(f"label C 1: author {r['auth_asym_id']} {r['auth_seq_id']}, UniProt {r['accession']} {r['unp_pos']}")

# A residue as a paper cites it (author chain, number, insertion code)
igt = sifts.residues("1igt")
for n, ins, aa in [(52, "", "SER"), (52, "A", "ASN"), (114, "", "ALA")]:
    r = sifts.find(igt, sifts.author_residue("B", n, aa, ins))
    print(f"author B {n}{ins} {aa}: label {r['struct_asym_id']} {r['label_seq_id']}, "
          f"UniProt {r['accession']} {r['unp_pos']}")

# The same number read in the wrong scheme is refused, not answered
try:
    sifts.find(igt, sifts.author_residue("B", 53, "ASN"))   # 53 is Asn in LABEL numbering
except sifts.PDBeError as e:
    print(e)

# And the range-level sources are checked against the per-residue file
print(sifts.verify("1tup", rows=rows))
```

```text
[('A', 'C'), ('B', 'D'), ('C', 'E')]
label C 1: author A 94, UniProt P04637 94
author B 52 SER: label B 52, UniProt None None
author B 52A ASN: label B 53, UniProt None None
author B 114 ALA: label B 119, UniProt P01863 1
author B 53 (expecting ASN) is GLY, not ASN: that row is label B 54 / author B 53. A number read in the other numbering scheme is the usual cause.
{'segment_ends': 6, 'table_ends': 0}
```

To go the other way, from a UniProt position to structures, find chains whose range covers the
position **for that accession**: `chains_covering(accession, position)` on the chain table, or
`segments()` rows filtered on both `accession` and the `unp_start`..`unp_end` range. Then read
each candidate's `residues()` and keep the row whose `accession` and `unp_pos` match. A
homotetramer gives four chains for one segment, and a chimeric chain can cover the same
position number for two accessions, so never filter on the position alone.

## Joining to other resources

- **`rcsb-pdb`:** search, download and validation metrics for the same entries. Its
  `rcsb_polymer_entity_align` comes from SIFTS, so the two agree on UniProt positions; it gives
  label and author chain ids on one `polymer_entity_instances` record, the same pairing as
  `segments()` here.
- **`uniprot`:** sequences, features and catalytic activity at the positions SIFTS gives.
  Resolve secondary accessions there first: SIFTS uses primary accessions only.
- **`alphafold`:** a predicted model of the same accession. Its residue numbers equal UniProt
  positions only when the record's `uniprotStart` is 1; for a sub-range model, subtract
  `uniprotStart - 1` from the SIFTS UniProt position, as the `alphafold` skill explains.
- **`interpro`:** domains in UniProt coordinates. The SIFTS XML also carries InterPro, CATH
  and SCOP assignments on each residue, in author numbering.
- **Rfam** (a skill for it is in review): maps RNA families to PDB chains. SIFTS maps
  protein chains to UniProt; the DNA and RNA chains of an entry have no UniProt segments here.

## Get the files

SIFTS publishes its mappings as files every week, alongside the PDB release:

- **`pdb_chain_uniprot.tsv.gz`** (6,326,727 bytes; 1,055,185 rows in the 2026-12-13 release):
  one row per chain per UniProt segment, for every PDB entry. `CHAIN` is the **author** chain;
  `RES_BEG`/`RES_END` are **label** numbers; `PDB_BEG`/`PDB_END` are **author** numbers with
  any insertion code attached (1,048 rows carry one), empty where the end residue is
  unobserved (748,364 rows); `SP_BEG`/`SP_END` are UniProt positions. There is no label chain
  column, so join it to mmCIF on the author chain — or let `verify()` take the label chain
  from the entry's XML. The first line states the release, e.g.
  `# 2026/12/13 - 17:01 | PDB: 50.26 | UniProt: 2026.04`, and ends in a bare LF; the column
  header and all 1,055,185 data rows end in CRLF, so split on line breaks rather than on `\n`
  alone. A chain can have several rows (24,388 of 1,014,948 chains did in that release) and
  several accessions (10,037 chains), so never index the table by entry and chain alone.
  92 rows list a UniProt range backwards (`1CU1` chain A, P26663 1678 to 1657); the
  helper keeps them, marks them `unp_reversed`, and reads them between their two ends. They
  are not errors: `1CU1`'s own XML agrees end for end, label A 1 being author 705 and P26663
  1678, label A 645 being author 631 and P26663 1657.
  **The table gives ranges, not residues**: use it to find chains, and `residues()` to
  map any single residue.
- **`xml/{pdb_id}.xml.gz`**: one file per entry with every residue in every numbering, the
  source `residues()` reads. `split_xml/` holds the same files in subfolders named by the
  second and third characters of the id (`split_xml/ig/1igt.xml.gz`, the same size as
  `xml/1igt.xml.gz` — 74,283 bytes — on 2026-12-19).
  The [SIFTS file guide](https://www.ebi.ac.uk/pdbe/docs/sifts/quick.html) calls `xml/`
  "legacy" and says the flat files correspond to an `xml_remediated/` directory; that
  directory returns 404 and does not appear in the FTP listing (checked 2026-12-19), while
  `xml/` was rebuilt on 2026-12-13 and each file declares the same release the chain table
  does (`<db dbSource="PDB" dbVersion="50.26"/>`, `UniProt 2026.04`). So the documentation is
  stale, not the data — but do not take that on trust: `release()` reads the declared
  versions, and `verify()` checks the mappings themselves, end by end.
- Other tables in `flatfiles/tsv/` map chains to Pfam, InterPro, CATH, SCOP, GO, EC numbers,
  taxonomy and Ensembl.

The folder keeps only the current week, so you cannot pin an older release by URL.
`download_chain_table()` records what you got instead. It fetches the table and checks five
things: that the server declared a length, that every one of those bytes arrived, that the
gzip stream decompresses to the end, that the header is the documented one, and that every row
parses. The table is written through a temporary file and `os.replace`, with a sidecar
`pdb_chain_uniprot.tsv.gz.json` holding the URL, size, SHA-256, release line and row count.
Run again, it reuses the copy only if the size and SHA-256 still match, and fetches again
otherwise. `chain_table()` checks the local file against that sidecar before it yields a
single row, and checks the row count against it after the last one, so a truncated local copy
raises instead of ending early — the SHA-256 pins the copy on disk, and the server's declared
length is what says the copy was whole to begin with.

```python
import sifts

meta = sifts.download_chain_table()
print(meta["release"], meta["rows"])
hits = sifts.chains_covering("P04637", 175)   # accession AND position
chains = {(x["pdb_id"], x["auth_asym_id"]) for x in hits}
print(len(hits), "rows,", len(chains), "chains,", len({x["pdb_id"] for x in hits}),
      "entries cover TP53 residue 175")

if not (("1tup", "A") in chains): raise AssertionError
r = [x for x in sifts.residues("1tup") if x["auth_asym_id"] == "A"
     and x["accession"] == "P04637" and x["unp_pos"] == 175]
print([(x["struct_asym_id"], x["label_seq_id"], x["auth_seq_id"], x["resname"]) for x in r])
```

```text
2026/12/13 - 17:01 | PDB: 50.26 | UniProt: 2026.04 1055185
482 rows, 482 chains, 213 entries cover TP53 residue 175
[('C', 82, 175, 'ARG')]
```

A row is not a chain and neither is a chain an entry: on the 2026-12-13 table those 482 rows
happened to be 482 distinct chains, but they sit in 213 entries, and the table holds 24,388
chains with more than one row, so count the thing you mean to count. The second step reads
which residue it is from the entry's own per-residue mapping instead of counting along the
range. A chain whose range covers the position can still leave it unmapped, so an empty list
there is an answer, not an error.

## Try it

**Data.** The live PDBe API and the current SIFTS files, all open and keyless, reached on
2026-12-19. The block writes the helper, maps `1CBS`, `1TUP`, `1IGT`, `4DAJ` and `1BNA`
through the API and the per-entry XML, checks the API segments and the chain-table rows
against the per-residue XML for all four mapped entries, downloads and verifies the chain
table, counts the things the page states about it, and then feeds the helper malformed
replies — in memory and from a local HTTP server — to check that each one raises.

**Invariants** (a failure means the skill is wrong): author chains A, B, C of `1TUP` are label
chains C, D, E; label C residue 1 is TP53 residue 94 and label A maps to nothing; in `1IGT`
chain B, author 52, 52A and 53 are label 52, 53 and 54, and author 114 is label 119 and
UniProt P01863 residue 1; label residue 137 of `1CBS`, the last of its range, is P29373
residue 138; `4DAJ` chain A maps to P08483 over two separated label ranges and to P00720
between them; `1BNA` is an entry with no UniProt mapping, not a missing entry, and its XML is
a complete file naming no protein chain; the API segments, the chain-table rows and the XML
agree at every range end; a copy of the chain table that still verifies is reused without a
download; a truncated copy of it is refused by the local reader and sent back for a fresh
fetch. The block proves that last attempt against the live table and completes the whole
truncate-refetch-verify cycle on a stubbed one, rather than pull 6.3 MB twice a run.

Each of these raises. Each is a reply that breaks the rule rather than one that leaves the
rule's subject out, which is the only kind that tests anything, and each was fed to the helper
on 2026-12-19: a residue number of the right shape read in the wrong numbering scheme (author
53 and 119 of `1IGT` chain B, label 114); a scheme name misspelt, a Boolean residue number, an
insertion code on a label reference, a residue name of no residue; HTML, a BOM, an empty body,
a JSON object with a repeated key, a record for another entry, an extra record, a missing
field, an undocumented 404, a 403, a 203 or a 206; an entry summary with a blank title, no
method or no release date; a short read, also on a 404; a gzip stream cut short; all the bytes
arriving with one flipped inside the gzip; a reply from a host other than the one asked for,
on both the response and the error path; a 302, even to the same host; a `Content-Length` with
surrounding whitespace, two that disagree, and none at all; a resumed part that starts at the
wrong byte, whose `Content-Range` is unreadable, absent, in the wrong units, or disagrees with
its own `Content-Length`, that says the file changed size, or that answers `200` with only the
tail; a complete gzip file that is not XML; a segment whose residues are not exactly the label
range it declares, whose `segId` disagrees with its own bounds, or that declares no bounds; a
UniProt cross-reference marked `dbCoordSys="PDBresnum"` or a PDB one marked
`dbCoordSys="UniProt"`; a `listDB` that declares neither; an entity typed `DNA`, or one with no
`entityId`, or one with no segment at all; a residue whose PDB reference names another entry,
a missing chain id, a UniProt reference with no accession, a non-numeric position or no
`dbSource`, a label residue listed twice, a label chain with two author chains; overlapping
segments; an API segment or table row that disagrees with the XML on the author number, the
insertion code or the UniProt position, or that names a chain or an entry the XML has not got;
a wrong table header, an empty or malformed table, a row with a position below 1 or a
backwards label range; a local table with no sidecar, with a sidecar naming the wrong size,
digest, URL or row count or repeating a key, or one whose bytes match their digest and are not
a gzip table; and repeated 502s. A blank insertion code reads as no code, a backwards UniProt
range is kept and flagged, two table rows for one chain with different accessions are both
kept, and separated segments on one chain are kept.

**How much of the helper the block actually holds down.** Every one of the 82 refusals in
`sifts.py` was replaced by `pass` in turn on 2026-12-19 and the checks re-run. 63 of them made
a check fail on their own. Of the other 19, 16 have a case in the block that a neighbouring
refusal catches instead — an XML segment that declares no bounds is also refused by its
`segId`, a protein entity with no residues by its empty set of author chains — and 3 have no
case at all: a reply larger than the read limit on the error path, an XML file that unpacks
past 500 MB, and the `len(got) > total` invariant, for which no reply could be constructed
because the read is capped at the declared length.

**What the block does not establish.** The PDBe API declares no segment count, so nothing in
a well-formed mapping reply says how many segments there should be; `verify()` closes that by
checking the ends against the XML, which does declare its bounds, but a segment the API omits
altogether is invisible to both. `expect` catches a retyped number only where the two schemes
hold different residues there — 2,335 of 2,497 confusable positions in `1TUP`, `1IGT`, `4DAJ`
and `1CU1` (93.5%); in the rest the same amino acid sits at both numbers. The entity-type and
segment-bound rules, and the refusal of a residue carrying two UniProt cross-references, were
measured on 25 entries (514 entities, all typed `protein`; 560 segments, every one covering
exactly the label range it declares; 128,512 residues, none with two UniProt
cross-references), not on the archive. PDBe's 404-for-no-mapping was confirmed on seven
nucleic-acid-only entries (`1BNA`, `196D`, `1D89`, `1EGK`, `2D25`, `1EHZ`, `430D`): all 404 on
`mappings/uniprot_segments` and 200 on `pdb/entry/summary`, and none of them answered 200 with
an empty `UniProt` object — which is why the helper refuses that shape rather than reading it
as "no mapping".

**Observed values** (dated; a mismatch is drift to investigate): the row count and SHA-256 the
block prints for the chain table change every week. On 2026-12-19 the table was the
2026-12-13 release (PDB 50.26, UniProt 2026.04): 6,326,727 bytes, 1,055,185 rows over
1,014,948 chains, SHA-256 beginning `b1516c882daf`, 24,388 chains with more than one row, 92
rows with a backwards UniProt range, 23,332 whose label span differs from its UniProt span,
and 482 rows in 213 entries covering TP53 residue 175. The `1CBS` XML was built 2026-12-13
from the same PDB and UniProt releases, and `1CBS` was released 1995-01-26.

**Run.** In an empty directory:

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > sifts.py <<'PY'
"""sifts.py: PDBe API and SIFTS residue mappings (Python standard library only)."""
import gzip, hashlib, http.client, io, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib
import xml.etree.ElementTree as ET

API = "https://www.ebi.ac.uk/pdbe/api"
XML_URL = "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/xml/{}.xml.gz"
TSV_URL = "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/flatfiles/tsv/pdb_chain_uniprot.tsv.gz"
UA = {"User-Agent": "heurekaskills-pdbe-sifts/1.0"}
NO_DATA = {"message": "Requested endpoint does not contain any data"}
NS = "{http://www.ebi.ac.uk/pdbe/docs/sifts/eFamily.xsd}"
TSV_HEADER = ["PDB", "CHAIN", "SP_PRIMARY", "RES_BEG", "RES_END",
              "PDB_BEG", "PDB_END", "SP_BEG", "SP_END"]
LABEL, AUTHOR = "label", "author"
AA3 = {"ALA": "A", "ARG": "R", "ASN": "N", "ASP": "D", "CYS": "C", "GLN": "Q", "GLU": "E",
       "GLY": "G", "HIS": "H", "ILE": "I", "LEU": "L", "LYS": "K", "MET": "M", "PHE": "F",
       "PRO": "P", "SER": "S", "THR": "T", "TRP": "W", "TYR": "Y", "VAL": "V"}


class NotFound(Exception):
    """PDBe gave its documented 404 no-data reply for exactly this id."""


class PDBeError(Exception):
    """Transport, status, shape or identity failure. Never read it as 'no data'."""


def pdb_id(s):
    s = str(s).strip().lower()
    if not re.fullmatch(r"[1-9][a-z0-9]{3}", s):
        raise ValueError(f"not a four-character PDB id: {s!r}")
    return s


def _no_repeats(pairs):
    """json object_pairs_hook: a repeated key means two answers, not the last one."""
    seen = set()
    for k, _ in pairs:
        if k in seen:
            raise ValueError(f"the JSON object repeats the key {k!r}")
        seen.add(k)
    return dict(pairs)


def _header(headers, name, url):
    """The one value the reply gives for a header, or None. Whitespace is not a digit."""
    get_all = getattr(headers, "get_all", None)
    raw = get_all(name) if get_all else ([headers[name]] if name in headers else [])
    vals = {str(v).strip() for v in (raw or [])}
    if not vals:
        return None
    if len(vals) != 1:
        raise PDBeError(f"{url}: the reply gives conflicting {name} headers {sorted(vals)}")
    return vals.pop()


def _declared_length(headers, url):
    """The body length the reply declares, or None."""
    v = _header(headers, "Content-Length", url)
    if v is None:
        return None
    if not re.fullmatch(r"\d+", v):
        raise PDBeError(f"{url}: unreadable Content-Length {v!r}")
    return int(v)


def _part(headers, status, url):
    """(first byte of this part, length of the whole file), from the headers alone."""
    length = _declared_length(headers, url)
    if status == 200:
        if length is None:
            raise PDBeError(f"{url}: HTTP 200 declares no Content-Length, so nothing says "
                            "the body arrived whole")
        return 0, length
    rng = _header(headers, "Content-Range", url)
    m = re.fullmatch(r"bytes (\d+)-(\d+)/(\d+)", rng or "")
    if not m:
        raise PDBeError(f"{url}: HTTP 206 with unreadable Content-Range {rng!r}")
    first, last, whole = int(m[1]), int(m[2]), int(m[3])
    if not (first <= last < whole) or length != last - first + 1:
        raise PDBeError(f"{url}: HTTP 206 says 'bytes {first}-{last}/{whole}' "
                        f"and declares {length} bytes")
    return first, whole


def _same_source(url, answered):
    """The bytes must come from the URL asked for, on the response and the error path."""
    want = urllib.parse.urlsplit(url)
    have = urllib.parse.urlsplit(str(answered or ""))
    if (have.scheme, have.netloc, have.path) != (want.scheme, want.netloc, want.path):
        raise PDBeError(f"{url}: answered by {answered!r}, which is somewhere else")


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """PDBe's endpoints answer without redirecting (measured 2026-12-19, 0 redirects on
    all four). A redirect here would move the read to a host we have not checked."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise PDBeError(f"{req.full_url}: HTTP {code} redirect to {newurl}; not following it")


_opener = urllib.request.build_opener(_NoRedirect)


def fetch(url, limit, tries=8, parts=200):
    """(status, content_type, body), from this URL, whole.

    The reply must come from the URL asked for and must declare its own length; the body
    is kept only when the bytes received equal that length, so it is never 'complete
    because it parsed'. EMBL-EBI's file server drops large transfers part-way (0 of 5
    plain requests for the 6.3 MB chain table finished on 2026-12-19), so a dropped body
    is resumed with a Range request, and every part has to say which byte it starts at
    and how long the whole file is. `tries` is the number of attempts in a row that may
    fetch nothing new, so a slow but advancing download is not cut off; `parts` caps the
    attempts in all. A redirect, an answer from somewhere else, a part that starts at the
    wrong byte, or a file that changes size mid-download raises."""
    got, total, ctype, why, stalled = b"", None, "", None, 0
    for _ in range(parts):
        if stalled:
            time.sleep(min(2 ** stalled, 30))
        before = len(got)
        head = dict(UA)
        if got:
            head["Range"] = f"bytes={len(got)}-"
        try:
            with _opener.open(urllib.request.Request(url, headers=head), timeout=180) as r:
                _same_source(url, r.url)
                if r.status not in (200, 206):  # 203 and 205 are not this contract
                    raise PDBeError(f"{url}: HTTP {r.status}")
                first, whole = _part(r.headers, r.status, url)
                if r.status == 200:
                    got, first = b"", 0         # no Range sent, or the server ignored it
                if first != len(got):
                    raise PDBeError(f"{url}: asked for byte {len(got)} and was sent byte {first}")
                if whole > limit:
                    raise PDBeError(f"{url}: {whole} bytes is more than the {limit} allowed")
                if total is None:
                    total = whole
                elif whole != total:
                    raise PDBeError(f"{url}: the file was {total} bytes and is now {whole}")
                ctype = r.headers.get("Content-Type", "")
                try:
                    got += r.read(total - first)
                except http.client.IncompleteRead as e:
                    got += e.partial
                    why = f"dropped after {len(got)} of {total} bytes"
            if len(got) > total:
                raise PDBeError(f"{url}: {len(got)} bytes for a file of {total}")
            if len(got) == total:
                if got[:2] == b"\x1f\x8b":  # the whole declared length arrived: corruption, not a cut
                    try:
                        gzip.decompress(got)
                    except (OSError, EOFError, zlib.error) as e:
                        raise PDBeError(f"{url}: all {total} bytes arrived and are not a "
                                        f"complete gzip file ({e})") from None
                return 200, ctype, got
            why = why or f"stopped at {len(got)} of {total} bytes"
        except urllib.error.HTTPError as e:
            _same_source(url, e.url)
            if e.code == 429 or e.code >= 500:
                why = f"HTTP {e.code}"
            else:
                declared = _declared_length(e.headers, url)
                try:
                    body = e.read(limit + 1)
                except (http.client.HTTPException, OSError):
                    body = b""
                if len(body) > limit:
                    raise PDBeError(f"{url}: reply is larger than {limit} bytes")
                if declared is None:
                    raise PDBeError(f"{url}: HTTP {e.code} declares no Content-Length, so "
                                    "nothing says the body arrived whole")
                if declared == len(body):
                    return e.code, e.headers.get("Content-Type", ""), body
                why = f"short read: {len(body)} of {declared} bytes"
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            why = repr(e)
        stalled = 0 if len(got) > before else stalled + 1
        if stalled >= tries:
            break
    gave_up = (f"nothing new in {stalled} tries" if stalled >= tries
               else f"{parts} parts were not enough")
    raise PDBeError(f"{url}: {len(got)} of {total} bytes; {gave_up} ({why})")


def api(path, pid):
    """The record keyed by pid. NotFound only for PDBe's documented no-data 404."""
    pid = pdb_id(pid)
    url = f"{API}/{path}/{pid}"
    status, ctype, body = fetch(url, 20_000_000)
    try:  # a BOM, an empty body or a repeated key fails here
        data = json.loads(body.decode("utf-8"), object_pairs_hook=_no_repeats)
    except ValueError as e:
        raise PDBeError(f"{url}: HTTP {status}, body is not one plain JSON object ({e})") from None
    if status == 404 and data == NO_DATA:
        raise NotFound(f"PDBe has no {path} data for {pid}")
    if status != 200:
        raise PDBeError(f"{url}: HTTP {status}: {str(data)[:200]}")
    if not isinstance(data, dict) or list(data) != [pid]:
        got = list(data)[:3] if isinstance(data, dict) else type(data).__name__
        raise PDBeError(f"{url}: expected one record keyed {pid!r}, got {got}")
    return data[pid]


def summary(pid):
    """Entry summary: title, methods, dates. NotFound means PDBe holds no such entry."""
    rec = api("pdb/entry/summary", pid)
    if not (isinstance(rec, list) and len(rec) == 1 and isinstance(rec[0], dict)):
        raise PDBeError(f"{pid}: unexpected entry summary shape")
    e = rec[0]
    ms = e.get("experimental_method")
    if not (isinstance(e.get("title"), str) and e["title"].strip()
            and isinstance(ms, list) and ms and all(isinstance(m, str) and m.strip() for m in ms)
            and isinstance(e.get("release_date"), str)
            and re.fullmatch(r"\d{8}", e["release_date"])):
        raise PDBeError(f"{pid}: the summary names no title, method or release date, so it is "
                        f"no evidence the entry exists: "
                        f"{[e.get(k) for k in ('title', 'experimental_method', 'release_date')]}")
    return e


def _end(d, where):
    if not isinstance(d, dict):
        raise PDBeError(f"{where}: segment end is not an object")
    try:  # all three keys must be present; null is a value, a missing key is a failure
        idx, num, ins = d["residue_number"], d["author_residue_number"], d["author_insertion_code"]
    except KeyError:
        raise PDBeError(f"{where}: segment end is missing a field: {d}") from None
    if (type(idx) is not int or idx < 1 or (num is not None and type(num) is not int)
            or (ins is not None and not (isinstance(ins, str) and len(ins) <= 1))):
        raise PDBeError(f"{where}: bad segment end {d}")
    return idx, num, ("" if ins is None else ins.strip())  # a blank code means no insertion code


def segments(pid):
    """SIFTS UniProt segments: which chains map to which accession, over which ranges.

    Range-level only: use residues() to map a single residue, and verify() to check
    these segments against the per-residue file.
    [] means PDBe holds the entry and maps none of it to UniProt (DNA only, say).
    NotFound means PDBe holds no such entry."""
    pid = pdb_id(pid)
    try:
        rec = api("mappings/uniprot_segments", pid)
    except NotFound:
        summary(pid)  # raises NotFound itself when the entry does not exist
        return []
    unp = rec.get("UniProt") if isinstance(rec, dict) else None
    if not isinstance(unp, dict) or not unp:
        raise PDBeError(f"{pid}: a 200 reply with no UniProt mappings in it")
    out, chains = [], {}
    for acc, u in unp.items():
        maps = u.get("mappings") if isinstance(u, dict) else None
        if not isinstance(maps, list) or not maps:
            raise PDBeError(f"{pid} {acc}: no mappings list")
        for m in maps:
            where = f"{pid} {acc}"
            try:
                ent, auth, label = m["entity_id"], m["chain_id"], m["struct_asym_id"]
                us, ue = m["unp_start"], m["unp_end"]
                s, e = _end(m["start"], where), _end(m["end"], where)
            except (KeyError, TypeError):
                raise PDBeError(f"{where}: segment is missing a field: {m}") from None
            if not (type(ent) is int and isinstance(auth, str) and auth
                    and isinstance(label, str) and label and type(us) is int and type(ue) is int):
                raise PDBeError(f"{where}: bad segment fields: {m}")
            if ue < us or e[0] < s[0]:
                raise PDBeError(f"{where} chain {auth}/{label}: reversed range {m}")
            if chains.setdefault(label, (auth, ent)) != (auth, ent):
                raise PDBeError(f"{pid}: label chain {label} is given as {chains[label]} and {(auth, ent)}")
            for o in out:
                if o["struct_asym_id"] == label and s[0] <= o["label_seq_end"] and o["label_seq_start"] <= e[0]:
                    raise PDBeError(f"{pid}: overlapping segments on label chain {label}")
            out.append({"pdb_id": pid, "accession": acc, "entity_id": ent,
                        "auth_asym_id": auth, "struct_asym_id": label,
                        "label_seq_start": s[0], "label_seq_end": e[0],
                        "unp_start": us, "unp_end": ue,
                        "auth_start": s[1:], "auth_end": e[1:]})
    return out


def _xml_root(pid, body, url):
    try:
        with gzip.GzipFile(fileobj=io.BytesIO(body)) as g:
            xml = g.read(500_000_001)
    except (OSError, EOFError, zlib.error) as e:
        raise PDBeError(f"{url}: not a complete gzip file ({e})") from None
    if len(xml) > 500_000_000:
        raise PDBeError(f"{url}: unpacks to more than 500 MB")
    try:
        root = ET.fromstring(xml)
    except ET.ParseError as e:
        raise PDBeError(f"{url}: not XML ({e})") from None
    if (root.tag != NS + "entry" or root.get("dbAccessionId") != pid
            or root.get("dbCoordSys") != "PDBe"):
        raise PDBeError(f"{url}: file is for {root.get('dbAccessionId')!r}, not {pid!r}")
    declared = _listdb(root)  # scoped to listDB: mapRegion carries <db> elements too
    for want in (("PDB", "PDBresnum"), ("UniProt", "UniProt")):
        if declared.get(want[0], {}).get("coords") != want[1]:
            raise PDBeError(f"{url}: listDB does not declare {want[0]} in {want[1]} "
                            f"coordinates, so the cross-references cannot be read")
    return root


def _listdb(root):
    """What the file says each source is: its coordinate system and version."""
    lst = root.find(NS + "listDB")
    return {} if lst is None else {
        d.get("dbSource"): {"coords": d.get("dbCoordSys"), "version": d.get("dbVersion")}
        for d in lst.findall(NS + "db")}


def release(pid):
    """What the entry's SIFTS file says it was built from: its date and source versions.

    Compare it with the chain table's first line before you combine the two."""
    pid = pdb_id(pid)
    url = XML_URL.format(pid)
    status, ctype, body = fetch(url, 200_000_000)
    if status != 200:
        raise PDBeError(f"{url}: HTTP {status}")
    root = _xml_root(pid, body, url)
    date = root.get("date")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date or ""):
        raise PDBeError(f"{url}: no build date on the file")
    return {"date": date,
            "versions": {k: v["version"] for k, v in _listdb(root).items()}}


def _residue_row(pid, label, res, url):
    """One residue, every numbering kept apart and every coordinate system checked."""
    refs = res.findall(NS + "crossRefDb")
    if any(not c.get("dbSource") for c in refs):
        raise PDBeError(f"{url}: a cross-reference without dbSource in chain {label}: {res.attrib}")
    pdb = [c for c in refs if c.get("dbSource") == "PDB"]
    unp = [c for c in refs if c.get("dbSource") == "UniProt"]
    if (res.get("dbSource") != "PDBe" or res.get("dbCoordSys") != "PDBe"
            or len(pdb) != 1 or len(unp) > 1
            or pdb[0].get("dbCoordSys") != "PDBresnum"
            or pdb[0].get("dbAccessionId") != pid or not pdb[0].get("dbChainId")
            or not re.fullmatch(r"[1-9]\d*", res.get("dbResNum") or "")
            or not res.get("dbResName")
            or (unp and not (unp[0].get("dbCoordSys") == "UniProt"
                             and unp[0].get("dbAccessionId")
                             and re.fullmatch(r"[1-9]\d*", unp[0].get("dbResNum") or "")))):
        raise PDBeError(f"{url}: unexpected residue in chain {label}: {res.attrib} "
                        f"{[c.attrib for c in pdb + unp]}")
    num = pdb[0].get("dbResNum")
    m = re.fullmatch(r"(-?\d+)([A-Za-z]?)", num or "")
    if num != "null" and not m:
        raise PDBeError(f"{url}: unreadable author residue number {num!r}")
    return {"struct_asym_id": label, "label_seq_id": int(res.get("dbResNum")),
            "auth_asym_id": pdb[0].get("dbChainId"),
            "auth_seq_id": int(m[1]) if m else None, "ins_code": m[2] if m else "",
            "resname": res.get("dbResName"),
            "accession": unp[0].get("dbAccessionId") if unp else None,
            "unp_pos": int(unp[0].get("dbResNum")) if unp else None}


def residues(pid):
    """One row per residue from the entry's SIFTS XML, every numbering kept apart.

    Every segment declares the label range it covers, and the residues listed in it
    must be exactly that range: a file cut off after a complete residue raises.
    auth_seq_id is None where SIFTS wrote `null`, which says SIFTS supplied no author
    number, not that the deposited entry has none (1TUP REMARK 465 names B 94).
    accession and unp_pos are None where SIFTS maps the residue to no UniProt entry.
    [] means the file is complete and names no protein chain (1BNA, a DNA dodecamer)."""
    pid = pdb_id(pid)
    url = XML_URL.format(pid)
    status, ctype, body = fetch(url, 200_000_000)
    if status != 200:
        raise PDBeError(f"{url}: HTTP {status}")
    root = _xml_root(pid, body, url)
    rows, seen, entities = [], set(), 0
    for ent in root.iter(NS + "entity"):
        entities += 1
        label = ent.get("entityId")  # entityId is the LABEL chain
        if not label:
            raise PDBeError(f"{url}: an entity with no entityId")
        if ent.get("type") != "protein":
            raise PDBeError(f"{url}: entity {label} is {ent.get('type')!r}; this reads "
                            "SIFTS's protein chains and will not guess at another type")
        auth_chains = set()
        for seg in ent.iter(NS + "segment"):
            start, end = seg.get("start"), seg.get("end")
            if not (re.fullmatch(r"[1-9]\d*", start or "") and re.fullmatch(r"[1-9]\d*", end or "")
                    and int(start) <= int(end)):
                raise PDBeError(f"{url}: segment {seg.get('segId')!r} of chain {label} declares "
                                f"no label range ({start!r} to {end!r}), so a short file cannot "
                                "be told from a short chain")
            if seg.get("segId") != f"{pid}_{label}_{start}_{end}":
                raise PDBeError(f"{url}: segment id {seg.get('segId')!r} disagrees with its own "
                                f"bounds {pid}_{label}_{start}_{end}")
            got = []
            for res in seg.iter(NS + "residue"):
                row = _residue_row(pid, label, res, url)
                key = (label, row["label_seq_id"])
                if key in seen:
                    raise PDBeError(f"{url}: label residue {label} {row['label_seq_id']} appears twice")
                seen.add(key)
                auth_chains.add(row["auth_asym_id"])
                got.append(row["label_seq_id"])
                rows.append(row)
            if got != list(range(int(start), int(end) + 1)):
                raise PDBeError(f"{url}: segment {seg.get('segId')} declares label residues "
                                f"{start} to {end} and lists {len(got)} numbers that are not "
                                f"exactly that range, in order")
        if len(auth_chains) != 1:
            raise PDBeError(f"{url}: label chain {label} has author chains {sorted(map(str, auth_chains))}")
    if entities and not rows:
        raise PDBeError(f"{url}: {entities} protein entities and no residues")
    return rows


class ResidueRef:
    """One residue, named in exactly one numbering scheme, with the residue expected there.

    A bare integer cannot say which scheme it is in, so the scheme is part of the
    reference and find() reads it from here rather than from which function was called.
    `expect` is the residue you believe sits at that number, one- or three-letter:
    find() refuses a row whose residue name disagrees, which is what catches a number
    taken from the other scheme. Build one with label_residue() or author_residue()."""
    __slots__ = ("scheme", "chain", "number", "ins_code", "expect")

    def __init__(self, scheme, chain, number, expect, ins_code=""):
        if scheme not in (LABEL, AUTHOR):
            raise ValueError(f"scheme must be {LABEL!r} or {AUTHOR!r}, not {scheme!r}")
        if type(chain) is not str or not chain.strip():
            raise ValueError(f"the {scheme} chain must be a non-empty string, not {chain!r}")
        if type(number) is not int:  # type(), so True does not pass as 1
            raise ValueError(f"the {scheme} residue number must be an int, not {number!r}")
        if scheme == LABEL and number < 1:
            raise ValueError(f"label_seq_id starts at 1, so {number!r} is not one")
        if type(ins_code) is not str:
            raise ValueError(f"the insertion code must be a string, not {ins_code!r}")
        ins = ins_code.strip()
        if ins and not re.fullmatch(r"[A-Za-z]", ins):
            raise ValueError(f"not an insertion code: {ins_code!r}")
        if ins and scheme == LABEL:
            raise ValueError("label numbering carries no insertion codes")
        if type(expect) is not str or not re.fullmatch(r"[A-Za-z0-9]{1,3}", expect.strip()):
            raise ValueError(f"expect must name the residue you believe is there, not {expect!r}")
        self.scheme, self.chain, self.number = scheme, chain, number
        self.ins_code, self.expect = ins, expect.strip().upper()

    def __repr__(self):
        return f"{self.scheme} {self.chain} {self.number}{self.ins_code} (expecting {self.expect})"


def label_residue(struct_asym_id, label_seq_id, expect):
    """A residue named by LABEL chain (mmCIF label_asym_id) and label_seq_id."""
    return ResidueRef(LABEL, struct_asym_id, label_seq_id, expect)


def author_residue(auth_asym_id, auth_seq_id, expect, ins_code=""):
    """A residue named by AUTHOR chain, author number and insertion code, as papers cite it."""
    return ResidueRef(AUTHOR, auth_asym_id, auth_seq_id, expect, ins_code)


def _is_residue(resname, expect):
    a = (resname or "").strip().upper()
    b = expect.strip().upper()
    return a == b or (len(b) == 1 and AA3.get(a) == b)


def find(rows, ref):
    """The residues() row for a ResidueRef, or None when that chain has no such residue.

    Raises PDBeError when the residue there is not the one the reference expects."""
    if not isinstance(ref, ResidueRef):
        raise TypeError("find() takes a ResidueRef from label_residue() or author_residue(), "
                        f"not {type(ref).__name__}: a bare number cannot say which numbering "
                        "scheme it came from")
    if ref.scheme == LABEL:
        hits = [r for r in rows if r["struct_asym_id"] == ref.chain
                and r["label_seq_id"] == ref.number]
    else:
        hits = [r for r in rows if r["auth_asym_id"] == ref.chain
                and r["auth_seq_id"] == ref.number and r["ins_code"] == ref.ins_code]
    if len(hits) > 1:
        raise PDBeError(f"{ref!r} matches {len(hits)} residues")
    if not hits:
        return None
    row = hits[0]
    if not _is_residue(row["resname"], ref.expect):
        raise PDBeError(
            f"{ref!r} is {row['resname']}, not {ref.expect}: that row is label "
            f"{row['struct_asym_id']} {row['label_seq_id']} / author {row['auth_asym_id']} "
            f"{row['auth_seq_id']}{row['ins_code']}. A number read in the other numbering "
            "scheme is the usual cause.")
    return row


def verify(pid, rows=None, segs=None, table=None):
    """Check the range-level sources against the per-residue file, and return the counts.

    At every segment end, and at every chain-table range end, the author chain, author
    number, insertion code, accession and UniProt position must be the ones the XML gives
    for that label residue. Raises PDBeError on any disagreement. `table` takes the
    chain_table() rows for this entry; the XML supplies the label chain the table omits."""
    pid = pdb_id(pid)
    rows = residues(pid) if rows is None else rows
    segs = segments(pid) if segs is None else segs
    by = {(r["struct_asym_id"], r["label_seq_id"]): r for r in rows}
    label_of = {}
    for r in rows:
        if label_of.setdefault(r["auth_asym_id"], r["struct_asym_id"]) != r["struct_asym_id"]:
            raise PDBeError(f"{pid}: author chain {r['auth_asym_id']} is two label chains")

    def at(label, lseq, auth_chain, auth, ins, acc, pos, what):
        r = by.get((label, lseq))
        if r is None:
            raise PDBeError(f"{pid}: {what} names label {label} {lseq}, which the XML has not got")
        mine = (r["auth_asym_id"], r["auth_seq_id"], r["ins_code"], r["accession"], r["unp_pos"])
        if mine != (auth_chain, auth, ins, acc, pos):
            raise PDBeError(f"{pid}: {what} says {(auth_chain, auth, ins, acc, pos)} for label "
                            f"{label} {lseq} and the XML says {mine}")

    for s in segs:
        at(s["struct_asym_id"], s["label_seq_start"], s["auth_asym_id"], s["auth_start"][0],
           s["auth_start"][1], s["accession"], s["unp_start"], "the API segment start")
        at(s["struct_asym_id"], s["label_seq_end"], s["auth_asym_id"], s["auth_end"][0],
           s["auth_end"][1], s["accession"], s["unp_end"], "the API segment end")
    checked_table = 0
    for t in table or ():
        if t["pdb_id"] != pid:
            raise PDBeError(f"{pid}: chain-table row for {t['pdb_id']}")
        label = label_of.get(t["auth_asym_id"])
        if label is None:
            raise PDBeError(f"{pid}: the table names author chain {t['auth_asym_id']}, "
                            "which the XML has not got")
        for which, lseq, pos in (("start", t["label_seq_start"], t["unp_start"]),
                                 ("end", t["label_seq_end"], t["unp_end"])):
            num, ins = _author_end(t[f"auth_{which}"])
            at(label, lseq, t["auth_asym_id"], num, ins, t["accession"], pos,
               f"the chain-table row {which}")
            checked_table += 1
    return {"segment_ends": 2 * len(segs), "table_ends": checked_table}


def _author_end(text):
    """A chain-table author endpoint: (number, insertion code), (None, '') if unobserved."""
    if text == "":
        return None, ""
    m = re.fullmatch(r"(-?\d+)([A-Za-z]?)", text)
    if not m:
        raise PDBeError(f"not an author endpoint: {text!r}")
    return int(m[1]), m[2]


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def _atomic_write(path, data):
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(path)), suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def _verified_meta(path):
    """The sidecar for a local chain table, checked against the file. Raises otherwise."""
    side = path + ".json"
    try:
        with open(side) as f:
            meta = json.load(f, object_pairs_hook=_no_repeats)
    except (OSError, ValueError) as e:
        raise PDBeError(f"{side}: no usable sidecar ({e}); run download_chain_table()") from None
    if not (isinstance(meta, dict) and meta.get("url") == TSV_URL
            and type(meta.get("size")) is int and type(meta.get("rows")) is int
            and isinstance(meta.get("sha256"), str) and isinstance(meta.get("release"), str)):
        raise PDBeError(f"{side}: not the sidecar download_chain_table() writes: {meta}")
    if os.path.getsize(path) != meta["size"] or _sha256(path) != meta["sha256"]:
        raise PDBeError(f"{path}: does not match its sidecar; run download_chain_table() again")
    try:  # a sidecar pins the bytes; it does not make them a gzip table
        with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
            head, cols = next(f), next(f)
    except (OSError, EOFError, zlib.error, StopIteration, UnicodeDecodeError) as e:
        raise PDBeError(f"{path}: not a complete gzip table ({e!r})") from None
    if not head.startswith("# ") or cols.rstrip("\r\n").split("\t") != TSV_HEADER:
        raise PDBeError(f"{path}: unexpected header {[head[:60], cols[:60]]}")
    return meta


def download_chain_table(dest="pdb_chain_uniprot.tsv.gz"):
    """SIFTS's chain-level table, verified, with a sidecar. Reuses a copy that still verifies.

    `size` is the length the server declared and fetch() matched, so it is evidence from
    outside the bytes; the SHA-256 only pins the copy on disk to the one checked here."""
    try:
        return _verified_meta(dest)
    except PDBeError:
        pass  # no copy, or one that no longer verifies: fetch again
    status, ctype, body = fetch(TSV_URL, 100_000_000)
    if status != 200:
        raise PDBeError(f"{TSV_URL}: HTTP {status}")
    try:
        text = gzip.decompress(body).decode("utf-8")
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise PDBeError(f"{TSV_URL}: not a complete gzip file of UTF-8 text ({e})") from None
    lines = text.splitlines()  # the release line ends in LF, every other line in CRLF
    if len(lines) < 2 or not lines[0].startswith("# ") or lines[1].split("\t") != TSV_HEADER:
        raise PDBeError(f"{TSV_URL}: unexpected header {lines[:2]}")
    rows = sum(1 for l in lines[2:] if l.strip() and _row(l, TSV_URL))  # every row must parse
    if not rows:
        raise PDBeError(f"{TSV_URL}: no rows")
    meta = {"url": TSV_URL, "size": len(body), "sha256": hashlib.sha256(body).hexdigest(),
            "release": lines[0][2:].strip(), "rows": rows}
    _atomic_write(dest, body)
    _atomic_write(dest + ".json", json.dumps(meta, indent=1).encode())
    return meta


def _row(line, where):
    p = line.rstrip("\r\n").split("\t")
    if (len(p) != 9 or not re.fullmatch(r"[1-9][a-z0-9]{3}", p[0]) or not p[1] or not p[2]
            or not all(re.fullmatch(r"[1-9]\d*", p[i]) for i in (3, 4, 7, 8))
            or int(p[3]) > int(p[4])
            or not all(re.fullmatch(r"(-?\d+[A-Za-z]?)?", p[i]) for i in (5, 6))):
        raise PDBeError(f"{where}: bad row {line!r}")
    return {"pdb_id": p[0], "auth_asym_id": p[1], "accession": p[2],
            "label_seq_start": int(p[3]), "label_seq_end": int(p[4]),
            "auth_start": p[5], "auth_end": p[6],  # author number + insertion code, '' if unobserved
            "unp_start": int(p[7]), "unp_end": int(p[8]),
            "unp_reversed": int(p[7]) > int(p[8])}  # SIFTS lists a few UniProt ranges backwards


def chain_table(path="pdb_chain_uniprot.tsv.gz"):
    """Rows of the chain table, renamed so every number says which scheme it is in.

    Checks the file against its sidecar before it yields anything, and checks the row
    count against the sidecar after the last row, so take the whole table rather than
    breaking out early. Range-level: a row says a chain covers a UniProt range, not
    which residue is which."""
    meta = _verified_meta(path)
    n = 0
    try:
        with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
            next(f)
            if next(f).rstrip("\r\n").split("\t") != TSV_HEADER:
                raise PDBeError(f"{path}: unexpected header")
            for line in f:
                if line.strip():
                    n += 1
                    yield _row(line, path)
    except (OSError, EOFError, zlib.error, StopIteration) as e:
        raise PDBeError(f"{path}: the file stops early or is not gzip ({e!r})") from None
    if n != meta["rows"]:
        raise PDBeError(f"{path}: {n} rows, and its sidecar says {meta['rows']}")


def chains_covering(accession, position, path="pdb_chain_uniprot.tsv.gz"):
    """Chain-table rows for this accession whose UniProt range contains position.

    Each row names a chain to map with residues(); its range does not locate the residue.
    A backwards range (unp_reversed) is read between its two ends. [] is an answer: the
    whole table verified and no range covers the position."""
    return [r for r in chain_table(path) if r["accession"] == accession
            and min(r["unp_start"], r["unp_end"]) <= position <= max(r["unp_start"], r["unp_end"])]
PY
cat > check.py <<'PY'
import collections, gzip, hashlib, http.server, io, json, os, socketserver, sys, threading
import urllib.error, urllib.parse
import sifts

L, A = sifts.label_residue, sifts.author_residue


def must(exc, fn, *a, **kw):
    try:
        fn(*a, **kw)
    except exc:
        return
    raise AssertionError(f"{getattr(fn, '__name__', fn)}{a} did not raise {exc.__name__}")


# 1. Live API: label vs author chains, segment ranges, two accessions on one chain
s = sifts.segments("1cbs")
if not ([(x["accession"], x["entity_id"], x["auth_asym_id"], x["struct_asym_id"], x["label_seq_start"],
         x["label_seq_end"], x["unp_start"], x["unp_end"], x["auth_start"], x["auth_end"]) for x in s] == \
    [("P29373", 1, "A", "A", 1, 137, 2, 138, (1, ""), (137, ""))]):
    raise AssertionError(s)

t = sifts.segments("1tup")
if not (sorted({(x["auth_asym_id"], x["struct_asym_id"]) for x in t}) == \
    [("A", "C"), ("B", "D"), ("C", "E")]):
    raise AssertionError(t)          # a set of pairs, not a dict that can collapse
if not ({(x["accession"], x["entity_id"], x["label_seq_start"], x["label_seq_end"], x["unp_start"], x["unp_end"])
        for x in t} == {("P04637", 3, 1, 219, 94, 312)}):
    raise AssertionError
by_auth = {x["auth_asym_id"]: x for x in t}
if not (by_auth["A"]["auth_start"] == (94, "") and by_auth["B"]["auth_start"] == (None, "")):
    raise AssertionError

g = [x for x in sifts.segments("1igt") if x["struct_asym_id"] == "B"]
if not ([(x["accession"], x["label_seq_start"], x["label_seq_end"], x["unp_start"], x["unp_end"],
         x["auth_start"], x["auth_end"]) for x in g] == [("P01863", 119, 444, 1, 326, (114, ""), (474, ""))]):
    raise AssertionError(g)
if not (474 - 114 != 444 - 119): raise AssertionError   # author numbers do not run in step with label numbers

d = sifts.segments("4daj")                            # one chain, two accessions, three segments
if not ({(x["accession"], x["struct_asym_id"], x["label_seq_start"], x["label_seq_end"],
         x["unp_start"], x["unp_end"]) for x in d if x["auth_asym_id"] == "A"} == \
    {("P08483", "A", 2, 204, 57, 259), ("P00720", "A", 205, 365, 1, 161),
     ("P08483", "A", 366, 473, 482, 589)}):
    raise AssertionError(d)
if not (len({x["accession"] for x in d}) == 2 and len({x["auth_asym_id"] for x in d}) == 4):
    raise AssertionError
a2 = [x for x in d if x["auth_asym_id"] == "A" and x["accession"] == "P08483"]
if not ([x["label_seq_end"] - x["label_seq_start"] for x in a2] == [202, 107]): raise AssertionError
if not ([x["unp_end"] - x["unp_start"] for x in a2] == [202, 107]): raise AssertionError

if not (sifts.segments("1bna") == []): raise AssertionError                            # entry exists, nothing maps
if not (sifts.residues("1bna") == []): raise AssertionError                            # and its XML names no protein chain
e = sifts.summary("1cbs")
if not (e["experimental_method"] == ["X-ray diffraction"] and e["release_date"] == "19950126"):
    raise AssertionError
if not (e["title"].startswith("CRYSTAL STRUCTURE OF CELLULAR RETINOIC-ACID-BINDING PROTEINS")):
    raise AssertionError

# 2. Live SIFTS XML: per-residue mapping, insertion codes, unobserved residues, wrong-scheme numbers
k = sifts.residues("1cbs")
first, last = sifts.find(k, L("A", 1, "PRO")), sifts.find(k, L("A", 137, "GLU"))
if not ((first["accession"], first["unp_pos"], last["accession"], last["unp_pos"]) == ("P29373", 2, "P29373", 138)):
    raise AssertionError
if not (sifts.find(k, A("A", 1, "PRO", " ")) == sifts.find(k, A("A", 1, "PRO")) == first):
    raise AssertionError  # blank code = none
if not (sifts.find(k, L("A", 138, "GLU")) is None and len(k) == 137): raise AssertionError
r = sifts.residues("1igt")
if not ([sifts.find(r, A("B", n, aa, i))["label_seq_id"]
        for n, i, aa in [(52, "", "SER"), (52, "A", "ASN"), (53, "", "GLY")]] == [52, 53, 54]):
    raise AssertionError
p114 = sifts.find(r, A("B", 114, "ALA"))
if not ((p114["label_seq_id"], p114["accession"], p114["unp_pos"]) == (119, "P01863", 1)):
    raise AssertionError
if not (sifts.find(r, A("B", 52, "SER", "B")) is None): raise AssertionError
if not (sifts.find(r, L("B", 53, "N"))["ins_code"] == "A"): raise AssertionError       # one-letter expect
for ref in [A("B", 53, "ASN"), A("B", 119, "ALA"), L("B", 114, "ALA")]:
    try:                                  # a number of the right shape from the wrong scheme
        sifts.find(r, ref)
        raise AssertionError(f"{ref!r} was answered instead of refused")
    except sifts.PDBeError:
        pass
u = sifts.residues("1tup")
c1, d1 = sifts.find(u, L("C", 1, "SER")), sifts.find(u, L("D", 1, "SER"))
if not ((c1["auth_asym_id"], c1["auth_seq_id"], c1["accession"], c1["unp_pos"]) == ("A", 94, "P04637", 94)):
    raise AssertionError
if not ((d1["auth_asym_id"], d1["auth_seq_id"], d1["unp_pos"]) == ("B", None, 94)): raise AssertionError   # unobserved, still mapped
if not (sifts.find(u, L("A", 1, "DA")) is None): raise AssertionError                  # label A is DNA: not in SIFTS

# 3. The two range-level sources checked against the per-residue file
if not (sifts.verify("1cbs", rows=k, segs=s) == {"segment_ends": 2, "table_ends": 0}): raise AssertionError
if not (sifts.verify("1tup", rows=u, segs=t)["segment_ends"] == 6): raise AssertionError
if not (sifts.verify("1igt", rows=r)["segment_ends"] == 4): raise AssertionError
if not (sifts.verify("4daj", segs=d)["segment_ends"] == 24): raise AssertionError
rel = sifts.release("1cbs")                   # the file says which release it was built from

# 4. Chain table: verified download, reuse, re-fetch of a corrupt copy, and the counts
meta = sifts.download_chain_table()
if not (rel["versions"]["PDB"] in meta["release"] and rel["versions"]["UniProt"] in meta["release"]):
    raise AssertionError((rel, meta["release"]))                    # XML and flat table name the same release
rows, per_chain, reversed_rows, unequal = {}, collections.Counter(), 0, 0
for x in sifts.chain_table():
    per_chain[(x["pdb_id"], x["auth_asym_id"])] += 1
    reversed_rows += x["unp_reversed"]
    unequal += (x["label_seq_end"] - x["label_seq_start"]) != abs(x["unp_end"] - x["unp_start"])
    if x["pdb_id"] in ("1cbs", "1tup", "1igt", "4daj"):
        rows.setdefault(x["pdb_id"], []).append(x)          # a chain can have several rows
if not (sum(per_chain.values()) == meta["rows"]): raise AssertionError
multirow = sum(1 for v in per_chain.values() if v > 1)
if not (rows["1cbs"] == [{"pdb_id": "1cbs", "auth_asym_id": "A", "accession": "P29373", "label_seq_start": 1,
                         "label_seq_end": 137, "auth_start": "1", "auth_end": "137", "unp_start": 2,
                         "unp_end": 138, "unp_reversed": False}]):
    raise AssertionError
if not ([(x["auth_asym_id"], x["auth_start"], x["auth_end"]) for x in rows["1tup"]] == \
    [("A", "94", ""), ("B", "", ""), ("C", "", "")]):
    raise AssertionError
if not ([(x["accession"], x["label_seq_start"], x["auth_end"]) for x in rows["1igt"]] == \
    [("P01863", 119, "474"), ("P01863", 119, "474")]):
    raise AssertionError
if not ({x["accession"] for x in rows["4daj"]} == {"P00720", "P08483"}): raise AssertionError
for pid in ("1cbs", "1tup", "1igt", "4daj"):                 # table and XML agree, row by row
    if not (sifts.verify(pid, table=rows[pid])["table_ends"] == 2 * len(rows[pid])): raise AssertionError
cov = sifts.chains_covering("P04637", 175)
chains = {(x["pdb_id"], x["auth_asym_id"]) for x in cov}
if not (("1tup", "A") in chains and all(x["accession"] == "P04637" for x in cov)): raise AssertionError
real_fetch = sifts.fetch
def no_network(*a, **k):
    raise AssertionError("re-downloaded a copy that still verifies")
sifts.fetch = no_network
if not (sifts.download_chain_table() == meta): raise AssertionError
with open("pdb_chain_uniprot.tsv.gz", "r+b") as f:
    f.truncate(1000)
try:                      # the local reader refuses a copy that no longer matches its sidecar
    list(sifts.chain_table())
    raise AssertionError("read a truncated local table")
except sifts.PDBeError:
    pass
fetched = []                        # the truncated copy must be fetched again. The table is
class Again(Exception):             # 6.3 MB; pulling it twice a run is rude to the host, so
    pass                            # this asserts the attempt and section 7 completes the cycle
def refetch(url, limit, tries=8, parts=200):
    fetched.append(url)
    raise Again
sifts.fetch = refetch
must(Again, sifts.download_chain_table)
if not (fetched == [sifts.TSV_URL]): raise AssertionError(fetched)
if not (os.path.getsize("pdb_chain_uniprot.tsv.gz") == 1000): raise AssertionError   # and the bad copy was left alone
sifts.fetch = real_fetch

# 5. Stubbed replies: each must raise, and never pass as "no data"
def stub(status, ctype, body):
    sifts.fetch = lambda url, limit, tries=8: (status, ctype, body)
J = "application/json"
ok_seg = {"entity_id": 1, "chain_id": "A", "struct_asym_id": "A", "unp_start": 2, "unp_end": 138,
          "start": {"author_residue_number": 1, "author_insertion_code": None, "residue_number": 1},
          "end": {"author_residue_number": 137, "author_insertion_code": None, "residue_number": 137}}
def seg_reply(m, key="1cbs"):
    return json.dumps({key: {"UniProt": {"P29373": {"mappings": [m]}}}}).encode()
stub(200, J, seg_reply(ok_seg))
if not (len(sifts.segments("1cbs")) == 1): raise AssertionError   # the stub itself is well formed
stub(200, "text/html", b"<html>502 Bad Gateway</html>"); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, b"\xef\xbb\xbf" + seg_reply(ok_seg)); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, b""); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, seg_reply(ok_seg, key="2cbs")); must(sifts.PDBeError, sifts.segments, "1cbs")
two = json.loads(seg_reply(ok_seg)); two["2cbs"] = two["1cbs"]
stub(200, J, json.dumps(two).encode()); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, seg_reply(ok_seg).replace(b'"P29373":', b'"P29373": {"mappings": []}, "P29373":', 1))
must(sifts.PDBeError, sifts.segments, "1cbs")                  # a repeated key is two answers
stub(403, J, seg_reply(ok_seg)); must(sifts.PDBeError, sifts.segments, "1cbs")
for code in (203, 206):                                        # urlopen never raises on these
    stub(code, J, seg_reply(ok_seg)); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, json.dumps({"1cbs": {"UniProt": {}}}).encode()); must(sifts.PDBeError, sifts.segments, "1cbs")
def segs_reply(*ms):
    return json.dumps({"1cbs": {"UniProt": {"P29373": {"mappings": list(ms)}}}}).encode()
later = {"start": dict(ok_seg["start"], residue_number=200), "end": dict(ok_seg["end"], residue_number=210),
         "unp_start": 200, "unp_end": 210}
stub(200, J, segs_reply(ok_seg, dict(ok_seg, chain_id="B", **later))); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, segs_reply(ok_seg, dict(ok_seg, entity_id=2, **later))); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, segs_reply(ok_seg, dict(ok_seg, **later)))
if not (len(sifts.segments("1cbs")) == 2): raise AssertionError
stub(200, J, segs_reply(ok_seg, dict(ok_seg, entity_id=2, chain_id="B", struct_asym_id="B")))
if not (len(sifts.segments("1cbs")) == 2): raise AssertionError
stub(200, J, segs_reply(ok_seg, dict(ok_seg, unp_start=200, unp_end=210))); must(sifts.PDBeError, sifts.segments, "1cbs")  # overlap
stub(200, J, seg_reply(dict(ok_seg, unp_end=1))); must(sifts.PDBeError, sifts.segments, "1cbs")   # reversed
stub(200, J, seg_reply(dict(ok_seg, start=dict(ok_seg["start"], author_insertion_code=" "))))
if not (sifts.segments("1cbs")[0]["auth_start"] == (1, "")): raise AssertionError       # a blank insertion code is no code
stub(200, J, seg_reply(dict(ok_seg, end={"author_residue_number": 137, "residue_number": 137})))
must(sifts.PDBeError, sifts.segments, "1cbs")   # a missing key is not an unobserved end
stub(200, J, seg_reply({k2: v for k2, v in ok_seg.items() if k2 != "struct_asym_id"})); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, seg_reply(dict(ok_seg, start=dict(ok_seg["start"], residue_number="1")))); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, seg_reply(dict(ok_seg, start=1))); must(sifts.PDBeError, sifts.segments, "1cbs")  # end is not an object
stub(200, J, seg_reply(dict(ok_seg, entity_id="1"))); must(sifts.PDBeError, sifts.segments, "1cbs")  # id as text
stub(200, J, json.dumps({"1cbs": {"UniProt": {"P29373": {"mappings": {}}}}}).encode())
must(sifts.PDBeError, sifts.segments, "1cbs")                  # mappings is not a list
for shape in ({}, [], [{}, {}], [{"title": "T", "experimental_method": ["X-ray diffraction"]}]):
    stub(200, J, json.dumps({"1cbs": shape}).encode())
    must(sifts.PDBeError, sifts.summary, "1cbs")               # not one summary record
stub(404, J, json.dumps({"message": "Something else"}).encode()); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(404, J, b'{"message": "x", "message": "Requested endpoint does not contain any data"}')
must(sifts.PDBeError, sifts.segments, "1cbs")                  # not the documented body: two messages
stub(404, J, json.dumps(sifts.NO_DATA).encode()); must(sifts.NotFound, sifts.segments, "1cbs")
stub(404, J, json.dumps(sifts.NO_DATA).encode()); must(sifts.NotFound, sifts.summary, "1cbs")
calls = []
def seg_404_then_summary(url, limit, tries=8):
    calls.append(url)
    if "mappings" in url:
        return 404, J, json.dumps(sifts.NO_DATA).encode()
    return 200, J, json.dumps({"1bna": [{"title": "DNA", "experimental_method": ["X-ray diffraction"],
                                         "release_date": "19810521"}]}).encode()
sifts.fetch = seg_404_then_summary
if not (sifts.segments("1bna") == [] and len(calls) == 2): raise AssertionError
for blank in ({"title": " ", "experimental_method": ["X-ray diffraction"], "release_date": "19810521"},
              {"title": "DNA", "experimental_method": [], "release_date": "19810521"},
              {"title": "DNA", "experimental_method": ["X-ray diffraction"], "release_date": "1981"}):
    stub(200, J, json.dumps({"1bna": [blank]}).encode())
    must(sifts.PDBeError, sifts.summary, "1bna")   # an empty summary is not evidence of an entry
must(ValueError, sifts.segments, "abcd")

NSX = 'xmlns="http://www.ebi.ac.uk/pdbe/docs/sifts/eFamily.xsd"'
xml = (f'<entry {NSX} dbAccessionId="1abc" dbCoordSys="PDBe" date="2026-12-13">'
       '<listDB><db dbSource="PDB" dbCoordSys="PDBresnum" dbVersion="50.26"/>'
       '<db dbSource="UniProt" dbCoordSys="UniProt" dbVersion="2026.04"/></listDB>'
       '<entity type="protein" entityId="B"><segment segId="1abc_B_1_2" start="1" end="2"><listResidue>'
       '<residue dbSource="PDBe" dbCoordSys="PDBe" dbResNum="1" dbResName="ALA">'
       '<crossRefDb dbSource="PDB" dbCoordSys="PDBresnum" dbAccessionId="1abc" dbResNum="7A" dbChainId="A"/>'
       '<crossRefDb dbSource="UniProt" dbCoordSys="UniProt" dbAccessionId="P12345" dbResNum="10"/></residue>'
       '<residue dbSource="PDBe" dbCoordSys="PDBe" dbResNum="2" dbResName="GLY">'
       '<crossRefDb dbSource="PDB" dbCoordSys="PDBresnum" dbAccessionId="1abc" dbResNum="null" dbChainId="A"/>'
       '</residue></listResidue></segment></entity></entry>').encode()
def xstub(body):
    stub(200, "application/x-gzip", gzip.compress(body) if isinstance(body, bytes) else body)
xstub(xml)
if not ([(x["struct_asym_id"], x["label_seq_id"], x["auth_asym_id"], x["auth_seq_id"], x["ins_code"],
         x["resname"], x["accession"], x["unp_pos"]) for x in sifts.residues("1abc")] == \
    [("B", 1, "A", 7, "A", "ALA", "P12345", 10), ("B", 2, "A", None, "", "GLY", None, None)]):
    raise AssertionError
xstub(xml); must(sifts.PDBeError, sifts.residues, "2abc")
xstub(xml.replace(b'dbAccessionId="1abc" dbCoordSys="PDBe"', b'dbAccessionId="9abc" dbCoordSys="PDBe"'))
must(sifts.PDBeError, sifts.residues, "1abc")
stub(200, "application/x-gzip", gzip.compress(xml)[:-20]); must(sifts.PDBeError, sifts.residues, "1abc")
xstub(b"a complete gzip file that is not XML"); must(sifts.PDBeError, sifts.residues, "1abc")
for bad in [(b'dbResNum="null" dbChainId="A"', b'dbResNum="null" dbChainId="Z"'),      # two author chains
            (b'dbResNum="7A"', b'dbResNum="7?"'),                                      # unreadable number
            (b'dbAccessionId="1abc" dbResNum="7A"', b'dbAccessionId="2abc" dbResNum="7A"'),
            (b' dbChainId="A"', b''),                                                  # no chain id
            (b'dbAccessionId="P12345" dbResNum="10"', b'dbResNum="10"'),               # no accession
            (b'dbAccessionId="P12345" dbResNum="10"', b'dbAccessionId="P12345" dbResNum="x"'),
            (b'dbResNum="2" dbResName="GLY"', b'dbResNum="1" dbResName="GLY"'),        # listed twice
            (b'<crossRefDb dbSource="UniProt" dbCoordSys="UniProt"',                   # no dbSource,
             b'<crossRefDb dbCoordSys="UniProt"'),                        # and still well-formed XML
            (b'<entity type="protein" entityId="B">', b'<entity type="protein">'),     # no entityId
            (b'dbSource="UniProt" dbCoordSys="UniProt" dbAccessionId="P12345"',        # wrong coordinates
             b'dbSource="UniProt" dbCoordSys="PDBresnum" dbAccessionId="P12345"'),
            (b'dbSource="PDB" dbCoordSys="PDBresnum" dbAccessionId="1abc"',
             b'dbSource="PDB" dbCoordSys="UniProt" dbAccessionId="1abc"'),
            (b'<db dbSource="UniProt" dbCoordSys="UniProt" dbVersion="2026.04"/>', b''),
            (b'type="protein"', b'type="DNA"'),                                        # not a protein chain
            (b'segId="1abc_B_1_2" start="1" end="2"', b'segId="1abc_B_1_2"'),          # no declared range
            (b'segId="1abc_B_1_2" start="1" end="2"', b'segId="1abc_B_1_9" start="1" end="9"'),
            (b'segId="1abc_B_1_2"', b'segId="1abc_B_1_3"')]:                           # segId vs bounds
    xstub(xml.replace(*bad)); must(sifts.PDBeError, sifts.residues, "1abc")
xstub(xml.split(b'<residue dbSource="PDBe" dbCoordSys="PDBe" dbResNum="2"')[0]
      + b'</listResidue></segment></entity></entry>')
must(sifts.PDBeError, sifts.residues, "1abc")   # closes cleanly on a complete residue, one short
xstub(f'<entry {NSX} dbAccessionId="1abc" dbCoordSys="PDBe" date="2026-12-13"><listDB>'
      '<db dbSource="PDB" dbCoordSys="PDBresnum" dbVersion="50.26"/>'
      '<db dbSource="UniProt" dbCoordSys="UniProt" dbVersion="2026.04"/></listDB></entry>'.encode())
if not (sifts.residues("1abc") == []): raise AssertionError             # complete file, no protein chain
xstub(xml[:xml.index(b"<segment")] + b"</entity></entry>")
must(sifts.PDBeError, sifts.residues, "1abc")   # a protein entity with no segment at all
stub(404, "text/html", b"not found"); must(sifts.PDBeError, sifts.residues, "1abc")
xstub(xml); must(sifts.PDBeError, sifts.release, "2abc")
xstub(xml.replace(b' date="2026-12-13"', b'')); must(sifts.PDBeError, sifts.release, "1abc")
stub(404, "text/html", b"not found"); must(sifts.PDBeError, sifts.release, "1abc")

xstub(xml)
xrows = sifts.residues("1abc")
seg1 = {"entity_id": 1, "chain_id": "A", "struct_asym_id": "B", "unp_start": 10, "unp_end": 10,
        "start": {"residue_number": 1, "author_residue_number": 7, "author_insertion_code": "A"},
        "end": {"residue_number": 1, "author_residue_number": 7, "author_insertion_code": "A"}}
stub(200, J, json.dumps({"1abc": {"UniProt": {"P12345": {"mappings": [seg1]}}}}).encode())
if not (sifts.verify("1abc", rows=xrows)["segment_ends"] == 2): raise AssertionError
for wrong in [dict(seg1, unp_start=11),                                  # UniProt position moved
              dict(seg1, start=dict(seg1["start"], author_residue_number=1)),   # author/label swapped
              dict(seg1, start=dict(seg1["start"], author_insertion_code="B"))]:
    stub(200, J, json.dumps({"1abc": {"UniProt": {"P12345": {"mappings": [wrong]}}}}).encode())
    must(sifts.PDBeError, sifts.verify, "1abc", xrows)
tab = {"pdb_id": "1abc", "auth_asym_id": "A", "accession": "P12345", "label_seq_start": 1,
       "label_seq_end": 1, "auth_start": "7A", "auth_end": "7A", "unp_start": 10, "unp_end": 10,
       "unp_reversed": False}
stub(200, J, json.dumps({"1abc": {"UniProt": {"P12345": {"mappings": [seg1]}}}}).encode())
if not (sifts.verify("1abc", rows=xrows, table=[tab])["table_ends"] == 2): raise AssertionError
for wrong_row in [dict(tab, auth_start="7"),           # the insertion code dropped
                  dict(tab, label_seq_start=2),        # the label range off by one
                  dict(tab, pdb_id="2abc"),            # a row for another entry
                  dict(tab, auth_asym_id="Z"),         # an author chain the XML has not got
                  dict(tab, auth_start="x7")]:         # an endpoint that is not a number
    must(sifts.PDBeError, sifts.verify, "1abc", xrows, None, [wrong_row])
two_labels = xrows + [dict(xrows[0], struct_asym_id="C")]
must(sifts.PDBeError, sifts.verify, "1abc", two_labels)   # one author chain, two label chains
twice = xrows + [dict(xrows[0])]                          # a hand-built duplicate
must(sifts.PDBeError, sifts.find, twice, A("A", 7, "ALA", "A"))

# 6. References refuse what cannot be a residue reference
for ref in [lambda: sifts.ResidueRef("Label", "B", 1, "ALA"),       # scheme misspelt
            lambda: sifts.label_residue("B", True, "ALA"),          # a bool is not a position
            lambda: sifts.author_residue("B", False, "ALA"),
            lambda: sifts.author_residue("B", 7, "ALA", False),     # a bool is not a blank code
            lambda: sifts.label_residue("B", 0, "ALA"),             # label numbering starts at 1
            lambda: sifts.label_residue("", 1, "ALA"),
            lambda: sifts.ResidueRef(sifts.LABEL, "B", 1, "ALA", "A"),   # label has no insertion code
            lambda: sifts.author_residue("B", 7, "ALANINE"),
            lambda: sifts.author_residue("B", 7, "ALA", "AB")]:   # not an insertion code
    must(ValueError, ref)
must(TypeError, sifts.find, xrows, 1)                 # a bare number names no scheme

# 7. The local chain table: an unusable one raises, never reads as empty
os.mkdir("t"); os.chdir("t")
head = b"# 2026/12/13 - 17:01 | PDB: 50.26 | UniProt: 2026.04\n" + b"\t".join(
    x.encode() for x in sifts.TSV_HEADER) + b"\r\n"
good = gzip.compress(head + b"1abc\tA\tP12345\t1\t2\t7A\t\t10\t11\r\n")
stub(200, "application/x-gzip", good)
if not (sifts.download_chain_table()["rows"] == 1): raise AssertionError
if not (list(sifts.chain_table())[0]["auth_start"] == "7A"): raise AssertionError
os.remove("pdb_chain_uniprot.tsv.gz.json")
must(sifts.PDBeError, list, sifts.chain_table())      # no sidecar is not an empty table
must(sifts.PDBeError, sifts.chains_covering, "P12345", 10)
stub(200, "application/x-gzip", good[:-15]); must(sifts.PDBeError, sifts.download_chain_table)
swapped = b"\t".join(x.encode() for x in sifts.TSV_HEADER).replace(
    b"RES_BEG\tRES_END\tPDB_BEG\tPDB_END", b"PDB_BEG\tPDB_END\tRES_BEG\tRES_END")
stub(200, "application/x-gzip", gzip.compress(b"# x\n" + swapped + b"\r\n1abc\tA\tP12345\t1\t2\t7A\t\t10\t11\r\n"))
must(sifts.PDBeError, sifts.download_chain_table)
os.chdir(".."); os.mkdir("t2"); os.chdir("t2")
for bad in [head + b"1abc\tA\tP04637\t219\t1\t\t\t94\t312\r\n",    # reversed label range
            head + b"1abc\tA\tP04637\t0\t219\t\t\t94\t312\r\n",    # label position 0
            head + b"1abc\tA\tP04637\t1\t219\t\t\t0\t218\r\n",     # UniProt position 0
            b"", head, head + b"\r\n\r\n", head + b"1abc\tA\tP12345\t1\tx\t\t\t10\t11\r\n",
            head + b"1abc\tA\tP12345\t1\r\n"]:
    stub(200, "application/x-gzip", gzip.compress(bad)); must(sifts.PDBeError, sifts.download_chain_table)
    if not (not os.path.exists("pdb_chain_uniprot.tsv.gz")):
        raise AssertionError("an unusable table was cached")
    must(sifts.PDBeError, sifts.chains_covering, "P12345", 10)     # and reads as an error, not as []
twogz = gzip.compress(head + b"1abc\tA\tP12345\t1\t50\t\t\t1\t50\r\n1abc\tA\tQ99999\t51\t90\t\t\t1\t40\r\n")
stub(200, "application/x-gzip", twogz)
if not (sifts.download_chain_table()["rows"] == 2): raise AssertionError
if not ([x["accession"] for x in sifts.chains_covering("Q99999", 20)] == ["Q99999"]): raise AssertionError
if not ([x["accession"] for x in sifts.chains_covering("P12345", 20)] == ["P12345"]): raise AssertionError
if not ([x["accession"] for x in sifts.chain_table()] == ["P12345", "Q99999"]): raise AssertionError   # both rows kept
whole = json.load(open("pdb_chain_uniprot.tsv.gz.json"))
for side in [dict(whole, rows=3),                                 # one row short of the sidecar
             dict(whole, size=whole["size"] + 1),                 # the wrong size
             dict(whole, sha256="0" * 64),                        # the wrong digest
             {k: v for k, v in whole.items() if k != "rows"},      # not the sidecar we write
             dict(whole, rows="2"), dict(whole, url="https://example.invalid/x")]:
    open("pdb_chain_uniprot.tsv.gz.json", "w").write(json.dumps(side))
    must(sifts.PDBeError, sifts.chains_covering, "P12345", 20)
open("pdb_chain_uniprot.tsv.gz.json", "w").write('{"url": 1, "url": 2}')
must(sifts.PDBeError, sifts.chains_covering, "P12345", 20)        # a sidecar with a repeated key
with open("pdb_chain_uniprot.tsv.gz", "wb") as f:                 # matches its sidecar, not gzip
    f.write(b"x" * whole["size"])
open("pdb_chain_uniprot.tsv.gz.json", "w").write(json.dumps(
    dict(whole, sha256=hashlib.sha256(b"x" * whole["size"]).hexdigest())))
must(sifts.PDBeError, sifts.chains_covering, "P12345", 20)
stub(404, "application/x-gzip", b""); must(sifts.PDBeError, sifts.download_chain_table)
os.chdir(".."); os.mkdir("t3"); os.chdir("t3")
stub(200, "application/x-gzip", gzip.compress(head + b"1abc\tA\tP04637\t1\t219\t\t\t312\t94\r\n"))
if not (sifts.download_chain_table()["rows"] == 1): raise AssertionError
if not ([(x["unp_start"], x["unp_end"], x["unp_reversed"]) for x in sifts.chains_covering("P04637", 175)] == [(312, 94, True)]):
    raise AssertionError
os.chdir(".."); os.mkdir("t4"); os.chdir("t4")
wrong_head = gzip.compress(b"# x\n" + swapped + b"\r\n1abc\tA\tP12345\t1\t2\t7A\t\t10\t11\r\n")
open("pdb_chain_uniprot.tsv.gz", "wb").write(wrong_head)
open("pdb_chain_uniprot.tsv.gz.json", "w").write(json.dumps(
    {"url": sifts.TSV_URL, "size": len(wrong_head), "release": "x", "rows": 1,
     "sha256": hashlib.sha256(wrong_head).hexdigest()}))
must(sifts.PDBeError, sifts.chains_covering, "P12345", 10)   # verifies, and its header is wrong
os.chdir("..")

# 8. Transport, against a real local server: redirects, declared lengths, resumed parts
sifts.fetch = real_fetch
no_data = json.dumps(sifts.NO_DATA).encode()
BIG = gzip.compress(os.urandom(200_000))          # incompressible, so a part is a real part
plan = {}                                         # path -> (status, headers, body, cut after)
class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a): pass
    def do_GET(self):
        rng = self.headers.get("Range")
        start = int(rng.split("=")[1].split("-")[0]) if rng else None
        status, hdrs, body, cut = plan[urllib.parse.urlsplit(self.path).path](start)
        self.send_response_only(status)
        for h, v in hdrs:
            self.send_header(h, v)
        self.end_headers()
        self.wfile.write(body if cut is None else body[:cut])
        if cut is not None:
            self.close_connection = True
class Serv(socketserver.ThreadingTCPServer):
    allow_reuse_address, daemon_threads = True, True
    def handle_error(self, request, client_address):   # cutting a body off breaks the pipe
        if not isinstance(sys.exc_info()[1], (BrokenPipeError, ConnectionResetError)):
            raise
one, away_srv = Serv(("127.0.0.1", 0), Handler), Serv(("127.0.0.1", 0), Handler)
for srv in (one, away_srv):
    threading.Thread(target=srv.serve_forever, daemon=True).start()
base, away = [f"http://127.0.0.1:{s.server_address[1]}" for s in (one, away_srv)]
real_sleep, sifts.time.sleep = sifts.time.sleep, lambda s: None
def fixed(status, hdrs, body, cut=None):
    return lambda start: (status, hdrs, body, cut)
def gz(start, first=None, whole=None, length=None, cut=None, status=None):
    """A part of BIG, with every header it must carry, so each can be mutated alone."""
    s = 0 if start is None else start
    part = BIG[s:]
    st = (200 if start is None else 206) if status is None else status
    hdrs = [("Content-Type", "application/x-gzip"),
            ("Content-Length", str(len(part) if length is None else length))]
    if st == 206:
        hdrs.append(("Content-Range", f"bytes {s if first is None else first}-"
                                      f"{len(BIG) - 1}/{len(BIG) if whole is None else whole}"))
    return st, hdrs, part, cut
plan["/here"] = fixed(200, [("Content-Type", J), ("Content-Length", "2")], b"{}")
plan["/nodata"] = fixed(404, [("Content-Type", J), ("Content-Length", str(len(no_data)))], no_data)
if not (sifts.fetch(base + "/here", 1000, tries=2)[2] == b"{}"): raise AssertionError
for path, hdrs, body in [
        ("/pad", [("Content-Type", J), ("Content-Length", "999 ")], b"x" * 59),     # trailing space
        ("/pad2", [("Content-Type", J), ("Content-Length", " 999")], b"x" * 59),    # leading space
        ("/clash", [("Content-Type", J), ("Content-Length", "59"), ("Content-Length", "999")], b"x" * 59),
        ("/nolen", [("Content-Type", J)], b"x" * 59),                               # no length at all
        ("/203", [("Content-Type", J), ("Content-Length", "2")], b"{}"),            # urlopen will not raise
        ("/jump", [("Content-Type", "text/html"), ("Location", away + "/here")], b""),
        ("/jump404", [("Content-Type", "text/html"), ("Location", away + "/nodata")], b"")]:
    status = 302 if path.startswith("/jump") else 203 if path == "/203" else 200
    plan[path] = fixed(status, hdrs, body)
    must(sifts.PDBeError, sifts.fetch, base + path, 1_000_000, 2)
plan["/nolen404"] = fixed(404, [("Content-Type", J)], no_data)   # the no-data body, no length
must(sifts.PDBeError, sifts.fetch, base + "/nolen404", 1_000_000, 2)
plan["/ok"] = fixed(200, [("Content-Type", J), ("Content-Length", " 59 ")], b"x" * 59)  # padded, true
if not (len(sifts.fetch(base + "/ok", 1000, tries=2)[2]) == 59): raise AssertionError
plan["/drops"] = lambda start: gz(start, cut=9_000)
if not (sifts.fetch(base + "/drops", 1_000_000)[2] == BIG): raise AssertionError      # resumed, part by part
plan["/ignores"] = lambda start: (200, [("Content-Type", "application/x-gzip"),       # the whole
                                        ("Content-Length", str(len(BIG)))], BIG,      # file again
                                  9_000 if start is None else None)
if not (sifts.fetch(base + "/ignores", 1_000_000)[2] == BIG): raise AssertionError    # server ignores Range: start again
plan["/shrank"] = lambda start: gz(start, status=200, cut=9_000 if start is None else None)
must(sifts.PDBeError, sifts.fetch, base + "/shrank", 1_000_000, 2)   # a 200 holding only the tail
for path, part in [("/skips", lambda s: gz(s, first=(s or 0) + 10)),       # starts past the ask
                   ("/grew", lambda s: gz(s, whole=len(BIG) + 1)),         # the file changed size
                   ("/mismatch", lambda s: gz(s, length=len(BIG) - (s or 0) - 5)),
                   ("/notbytes", lambda s: (206, [("Content-Type", "application/x-gzip"),
                                                  ("Content-Length", str(len(BIG) - (s or 0))),
                                                  ("Content-Range", f"items {s}-x/{len(BIG)}")],
                                            BIG[s or 0:], None)),
                   ("/noranged", lambda s: (206, [("Content-Type", "application/x-gzip"),
                                                  ("Content-Length", str(len(BIG) - (s or 0)))],
                                            BIG[s or 0:], None))]:
    plan[path] = lambda s, p=part: p(s) if s is not None else gz(None, cut=9_000)
    must(sifts.PDBeError, sifts.fetch, base + path, 1_000_000, 2)
plan["/never"] = lambda start: gz(start, cut=10)
must(sifts.PDBeError, sifts.fetch, base + "/never", 1_000_000, 2, 6)
bad = bytearray(BIG); bad[len(bad) // 2] ^= 0xFF
plan["/corrupt"] = fixed(200, [("Content-Type", "application/x-gzip"),
                               ("Content-Length", str(len(bad)))], bytes(bad))
must(sifts.PDBeError, sifts.fetch, base + "/corrupt", 1_000_000, 2)   # whole length, bad stream
must(sifts.PDBeError, sifts.fetch, base + "/corrupt", 10, 2)          # bigger than the limit
class Elsewhere:                 # the HTTPError path: a reply already attributed somewhere else
    def open(self, req, timeout=None):
        raise urllib.error.HTTPError("https://example.invalid/x", 404, "Not Found",
                                     {"Content-Type": J, "Content-Length": str(len(no_data))},
                                     io.BytesIO(no_data))
real_opener, sifts._opener = sifts._opener, Elsewhere()
must(sifts.PDBeError, sifts.fetch, base + "/nodata", 1000, 2)
attempts = []
class Down:
    def open(self, req, timeout=None):
        attempts.append(req.full_url)
        raise urllib.error.HTTPError(req.full_url, 502, "Bad Gateway",
                                     {"Content-Type": "text/html"}, io.BytesIO(b"<html/>"))
sifts._opener = Down()
must(sifts.PDBeError, sifts.segments, "1cbs")
if not (len(attempts) == 8): raise AssertionError(attempts)
sifts._opener = real_opener
plan["/short"] = fixed(200, [("Content-Type", J), ("Content-Length", "999")], b'{"1cbs": {')
plan["/short404"] = fixed(404, [("Content-Type", J), ("Content-Length", "999")], no_data)
for path in ("/short", "/short404"):   # a cut body, also on a 404, is never NotFound
    must(sifts.PDBeError, sifts.fetch, base + path, 1_000_000, 3)
sifts.time.sleep = real_sleep

print(f"OK: {meta['release']}  rows {meta['rows']}  sha256 {meta['sha256'][:12]}")
print(f"    SIFTS XML for 1CBS built {rel['date']} from PDB {rel['versions']['PDB']}, "
      f"UniProt {rel['versions']['UniProt']}")
print(f"    {len(per_chain)} chains, {multirow} with more than one row, {reversed_rows} rows with a "
      f"backwards UniProt range, {unequal} whose label span differs from its UniProt span")
print(f"    TP53 P04637 residue 175: {len(cov)} rows, {len(chains)} distinct chains, "
      f"{len({x['pdb_id'] for x in cov})} entries")
PY
python3 check.py
```

The run took 78 seconds on 2026-12-19, almost all of it fetching the 6.3 MB chain table in
parts and reading its 1,055,185 rows twice; how long that takes depends on how often the file
server drops a part, so expect minutes rather than seconds on a bad day. Expected output is
four lines, the first beginning `OK:` with the release line, row count and the first 12
characters of the SHA-256, then the `1CBS` build stamp and the table counts. If PDBe is down
rather than flaky the run fails with `nothing new in 8 tries`; repeat it later before you
treat that as drift.

## Sources

- PDBe REST API documentation: https://www.ebi.ac.uk/pdbe/api/doc/
- SIFTS: https://www.ebi.ac.uk/pdbe/docs/sifts/, the file guide at
  https://www.ebi.ac.uk/pdbe/docs/sifts/quick.html, the schema at
  https://www.ebi.ac.uk/pdbe/docs/sifts/eFamily.xsd, and the files at
  https://ftp.ebi.ac.uk/pub/databases/msd/sifts/
- wwPDB PDBx/mmCIF dictionary, `_pdbx_poly_seq_scheme.auth_seq_num` and `.pdb_seq_num`:
  https://mmcif.wwpdb.org/dictionaries/mmcif_pdbx_v50.dic/Items/_pdbx_poly_seq_scheme.auth_seq_num.html
- Dana JM, Gutmanas A, Tyagi N, et al. SIFTS: updated Structure Integration with Function,
  Taxonomy and Sequences resource allows 40-fold increase in coverage of structure-based
  annotations for proteins. *Nucleic Acids Res* 47, D482–D489 (2019). PMID 30445541.
- Velankar S, Dana JM, Jacobsen J, et al. SIFTS: Structure Integration with Function, Taxonomy
  and Sequences resource. *Nucleic Acids Res* 41, D483–D489 (2013). PMID 23203869.
- wwPDB usage policy: https://www.wwpdb.org/about/usage-policies
- EMBL-EBI terms of use: https://www.ebi.ac.uk/about/terms-of-use/
