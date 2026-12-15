---
name: pdbe-sifts
description: Map PDB structures to UniProt residue by residue with SIFTS from PDBe, keeping label and author chains, label_seq_id, author numbers with insertion codes, and UniProt positions apart. Reads entry summaries and the weekly chain table. PDB data CC0; SIFTS under EMBL-EBI terms with citation.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-structure, uniprot, crystal-structure]
covers: [sifts, pdbe, pdbe api, pdb to uniprot, uniprot to pdb, residue mapping, residue numbering, label_seq_id, auth_seq_id, auth_asym_id, struct_asym_id, label_asym_id, author chain, insertion code, pdb chain, structure-sequence alignment, mutation mapping, variant to structure, pdb_chain_uniprot, unobserved residues, protein data bank, crystal structure, cryo-em, antibody numbering]
papers: [PMID:30445541, PMID:23203869]
access: [open]
datasets: ["https://www.ebi.ac.uk/pdbe/api/mappings/uniprot_segments/1cbs", "https://www.ebi.ac.uk/pdbe/api/mappings/uniprot_segments/1tup", "https://www.ebi.ac.uk/pdbe/api/mappings/uniprot_segments/1igt", "https://www.ebi.ac.uk/pdbe/api/mappings/uniprot_segments/1bna", "https://www.ebi.ac.uk/pdbe/api/pdb/entry/summary/1cbs", "https://www.ebi.ac.uk/pdbe/api/pdb/entry/summary/1bna", "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/xml/1igt.xml.gz", "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/xml/1tup.xml.gz", "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/flatfiles/tsv/pdb_chain_uniprot.tsv.gz"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: PDBe REST API (www.ebi.ac.uk/pdbe/api, live 2026-12-14) and SIFTS files dated 2026-12-06 (PDB release 49.26, UniProt 2026.04) / Python 3.14.6 standard library only / macOS arm64, no key
  executed: 4
  unverified: 0
---

# PDBe and SIFTS: residue-level PDB to UniProt mapping

SIFTS (Structure Integration with Function, Taxonomy and Sequence) is the PDBe and UniProt
project that maps every residue of every PDB polymer chain to its UniProt sequence. RCSB, PDBj,
InterPro and Pfam all use it. This skill reads those mappings from the PDBe REST API and from
the SIFTS files, keeps the four numbering schemes in a structure apart, and reads PDBe entry
summaries. **Terms:** files in the PDB archive are CC0 1.0. SIFTS itself states no licence of
its own; EMBL-EBI's terms of use apply, which add no restriction and ask for attribution, so
cite Dana et al. 2019 when you use the mappings. UniProt accessions and positions come from
UniProt, which is CC BY 4.0. No key or account is needed.

## Terms of use

- **PDB archive data** (coordinates, entry metadata): CC0 1.0, per the
  [wwPDB usage policy](https://www.wwpdb.org/about/usage-policies), checked 2026-12-14.
- **SIFTS mappings:** neither the [SIFTS pages](https://www.ebi.ac.uk/pdbe/docs/sifts/) nor
  the files name a licence. Each XML file says it is "supplied as-is, under the terms and
  conditions of the licence agreement" without saying which. The
  [EMBL-EBI terms of use](https://www.ebi.ac.uk/about/terms-of-use/) (revised 14 October 2026)
  say EMBL-EBI imposes no restriction beyond the data owner's and expects attribution. Cite
  Dana, Gutmanas et al., *Nucleic Acids Research* 47, D482 (2019), as the SIFTS page asks.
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
| Author residue | `auth_seq_id` + `pdbx_PDB_ins_code` | `author_residue_number` + `author_insertion_code` | PDB `crossRefDb/@dbResNum`, e.g. `52A` | `PDB_BEG`, `PDB_END`, e.g. `52A` |
| UniProt position | | `unp_start`, `unp_end` | UniProt `crossRefDb/@dbResNum` | `SP_BEG`, `SP_END` |

The traps, each checked on 2026-12-14:

- **The same letter is two different chains.** In `1TUP` the TP53 chains are author `A`, `B`,
  `C` and label `C`, `D`, `E`, and the DNA is label `A` and `B`. The chain table's `CHAIN` is
  the author letter, the XML's `entityId` is the label letter, and the API gives both. Label
  `C` and author `C` are different molecules.
- **The XML's `entityId` is not the entity id.** It holds the label chain (`C` in `1TUP`),
  while the molecule's `entity_id` is `3`.
- **PDBe's `residue_number` is `label_seq_id`.** In `1IGT`, label residue 119 of chain B is
  author residue 114 in the mmCIF `pdbx_poly_seq_scheme`, and PDBe's segment says the same.
- **Author numbers are not a coordinate system.** Antibody chains use Kabat-style numbering
  with insertion codes and gaps: in `1IGT` chain B, author residue 52 is label 52 and author
  52A is label 53. The constant-region segment runs over 326 label residues but from author
  114 to author 474. Only label numbering can be interpolated across a segment.
- **Unobserved residues have no author number.** A segment end can carry
  `author_residue_number: null` (all of `1TUP` chains B and C, the end of chain A), and the
  chain table leaves `PDB_BEG` or `PDB_END` empty. The residue is still in the chain and still
  maps to UniProt.
- **Not every residue maps.** In `1IGT` chain B, only label residues 119 to 444 map to
  P01863. The variable domain has no UniProt mapping, so it has no UniProt position.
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
import gzip, hashlib, http.client, io, json, os, re, tempfile, time, urllib.error, urllib.request
import xml.etree.ElementTree as ET

API = "https://www.ebi.ac.uk/pdbe/api"
XML_URL = "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/xml/{}.xml.gz"
TSV_URL = "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/flatfiles/tsv/pdb_chain_uniprot.tsv.gz"
UA = {"User-Agent": "heurekaskills-pdbe-sifts/1.0"}
NO_DATA = {"message": "Requested endpoint does not contain any data"}
NS = "{http://www.ebi.ac.uk/pdbe/docs/sifts/eFamily.xsd}"
TSV_HEADER = ["PDB", "CHAIN", "SP_PRIMARY", "RES_BEG", "RES_END",
              "PDB_BEG", "PDB_END", "SP_BEG", "SP_END"]


class NotFound(Exception):
    """PDBe gave its documented 404 no-data reply for exactly this id."""


class PDBeError(Exception):
    """Transport, status, shape or identity failure. Never read it as 'no data'."""


def pdb_id(s):
    s = str(s).strip().lower()
    if not re.fullmatch(r"[1-9][a-z0-9]{3}", s):
        raise ValueError(f"not a four-character PDB id: {s!r}")
    return s


def fetch(url, limit, tries=8):
    """(status, content_type, body). Retries 429, 5xx and dropped connections."""
    why = None
    for i in range(tries):
        if i:
            time.sleep(min(2 ** i, 30))  # about two minutes in all
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90) as r:
                status, ctype, body = r.status, r.headers.get("Content-Type", ""), r.read(limit + 1)
                declared = r.headers.get("Content-Length")
        except urllib.error.HTTPError as e:
            status, ctype, declared = e.code, e.headers.get("Content-Type", ""), None
            try:
                body = e.read(limit + 1)
            except (http.client.HTTPException, OSError):
                body = b""
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            why = repr(e)
            continue
        if status == 429 or status >= 500:
            why = f"HTTP {status}"
            continue
        if len(body) > limit:
            raise PDBeError(f"{url}: reply is larger than {limit} bytes")
        if declared is not None and declared.isdigit() and int(declared) != len(body):
            why = f"short read: {len(body)} of {declared} bytes"  # the server dropped the connection
            continue
        return status, ctype, body
    raise PDBeError(f"{url}: no usable reply after {tries} tries ({why})")


def api(path, pid):
    """The record keyed by pid. NotFound only for PDBe's documented no-data 404."""
    pid = pdb_id(pid)
    url = f"{API}/{path}/{pid}"
    status, ctype, body = fetch(url, 20_000_000)
    try:
        data = json.loads(body.decode("utf-8"))  # a BOM or an empty body fails here
    except ValueError as e:
        raise PDBeError(f"{url}: HTTP {status}, body is not JSON ({e})") from None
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
    if not (isinstance(rec, list) and len(rec) == 1 and isinstance(rec[0], dict)
            and isinstance(rec[0].get("title"), str)
            and isinstance(rec[0].get("experimental_method"), list)):
        raise PDBeError(f"{pid}: unexpected entry summary shape")
    return rec[0]


def _end(d, where):
    if not isinstance(d, dict):
        raise PDBeError(f"{where}: segment end is not an object")
    idx, num, ins = d.get("residue_number"), d.get("author_residue_number"), d.get("author_insertion_code")
    if (type(idx) is not int or idx < 1 or (num is not None and type(num) is not int)
            or (ins not in (None, "") and not (isinstance(ins, str) and len(ins) == 1))):
        raise PDBeError(f"{where}: bad segment end {d}")
    return idx, num, ins or ""


def segments(pid):
    """SIFTS UniProt segments: ungapped, one row per chain per segment.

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
    out = []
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
            if ue < us or e[0] - s[0] != ue - us:
                raise PDBeError(f"{where} chain {auth}/{label}: not an ungapped segment "
                                f"(label_seq_id {s[0]}-{e[0]}, UniProt {us}-{ue})")
            out.append({"pdb_id": pid, "accession": acc, "entity_id": ent,
                        "auth_asym_id": auth, "struct_asym_id": label,
                        "label_seq_start": s[0], "label_seq_end": e[0],
                        "unp_start": us, "unp_end": ue,
                        "auth_start": s[1:], "auth_end": e[1:]})
    return out


def label_to_uniprot(segs, struct_asym_id, label_seq_id):
    """[(accession, UniProt position)] for one residue, by LABEL chain and label_seq_id."""
    return [(s["accession"], s["unp_start"] + label_seq_id - s["label_seq_start"])
            for s in segs if s["struct_asym_id"] == struct_asym_id
            and s["label_seq_start"] <= label_seq_id <= s["label_seq_end"]]


def _xml_root(pid, body, url):
    try:
        with gzip.GzipFile(fileobj=io.BytesIO(body)) as g:
            xml = g.read(500_000_001)
    except (OSError, EOFError) as e:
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
    return root


def residues(pid):
    """One row per residue from the entry's SIFTS XML, every numbering kept apart.

    Unobserved residues have auth_seq_id None. Residues SIFTS maps to no UniProt
    entry have accession None."""
    pid = pdb_id(pid)
    url = XML_URL.format(pid)
    status, ctype, body = fetch(url, 200_000_000)
    if status != 200:
        raise PDBeError(f"{url}: HTTP {status}")
    root = _xml_root(pid, body, url)
    rows = []
    for ent in root.iter(NS + "entity"):
        label, auth_chains = ent.get("entityId"), set()  # entityId is the LABEL chain
        for res in ent.iter(NS + "residue"):
            refs = res.findall(NS + "crossRefDb")
            pdb = [c for c in refs if c.get("dbSource") == "PDB"]
            unp = [c for c in refs if c.get("dbSource") == "UniProt"]
            if (res.get("dbCoordSys") != "PDBe" or len(pdb) != 1 or len(unp) > 1
                    or pdb[0].get("dbAccessionId") != pid
                    or not re.fullmatch(r"[1-9]\d*", res.get("dbResNum") or "")):
                raise PDBeError(f"{url}: unexpected residue in chain {label}: {res.attrib}")
            num = pdb[0].get("dbResNum")
            m = re.fullmatch(r"(-?\d+)([A-Za-z]?)", num or "")
            if num != "null" and not m:
                raise PDBeError(f"{url}: unreadable author residue number {num!r}")
            auth_chains.add(pdb[0].get("dbChainId"))
            rows.append({"struct_asym_id": label, "label_seq_id": int(res.get("dbResNum")),
                         "auth_asym_id": pdb[0].get("dbChainId"),
                         "auth_seq_id": int(m[1]) if m else None, "ins_code": m[2] if m else "",
                         "resname": res.get("dbResName"),
                         "accession": unp[0].get("dbAccessionId") if unp else None,
                         "unp_pos": int(unp[0].get("dbResNum")) if unp else None})
        if len(auth_chains) != 1:
            raise PDBeError(f"{url}: label chain {label} has author chains {sorted(map(str, auth_chains))}")
    if not rows:
        raise PDBeError(f"{url}: no residues")
    return rows


def author_to_uniprot(rows, auth_asym_id, auth_seq_id, ins_code=""):
    """The residues() row for an AUTHOR chain, number and insertion code, or None."""
    hits = [r for r in rows if r["auth_asym_id"] == auth_asym_id
            and r["auth_seq_id"] == auth_seq_id and r["ins_code"] == ins_code]
    if len(hits) > 1:
        raise PDBeError(f"author residue {auth_asym_id} {auth_seq_id}{ins_code} is not unique")
    return hits[0] if hits else None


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


def download_chain_table(dest="pdb_chain_uniprot.tsv.gz"):
    """SIFTS's chain-level table, verified, with a sidecar. Reuses a copy that still verifies."""
    side = dest + ".json"
    try:
        with open(side) as f:
            meta = json.load(f)
        if (meta.get("url") == TSV_URL and os.path.getsize(dest) == meta.get("size")
                and _sha256(dest) == meta.get("sha256")):
            return meta
    except (OSError, ValueError, AttributeError):
        pass  # no copy, or one that no longer verifies: fetch again
    status, ctype, body = fetch(TSV_URL, 100_000_000)
    if status != 200:
        raise PDBeError(f"{TSV_URL}: HTTP {status}")
    try:
        text = gzip.decompress(body).decode("utf-8")
    except (OSError, EOFError, UnicodeDecodeError) as e:
        raise PDBeError(f"{TSV_URL}: not a complete gzip file of UTF-8 text ({e})") from None
    lines = text.splitlines()  # the file uses CRLF line ends
    if not lines[0].startswith("# ") or lines[1].split("\t") != TSV_HEADER:
        raise PDBeError(f"{TSV_URL}: unexpected header {lines[:2]}")
    meta = {"url": TSV_URL, "size": len(body), "sha256": hashlib.sha256(body).hexdigest(),
            "release": lines[0][2:].strip(), "rows": sum(1 for l in lines[2:] if l)}
    _atomic_write(dest, body)
    _atomic_write(side, json.dumps(meta, indent=1).encode())
    return meta


def chain_table(path="pdb_chain_uniprot.tsv.gz"):
    """Rows of the chain table, renamed so every number says which scheme it is in."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        next(f)
        if next(f).rstrip("\n").split("\t") != TSV_HEADER:
            raise PDBeError(f"{path}: unexpected header")
        for line in f:
            p = line.rstrip("\n").split("\t")
            if len(p) != 9:
                raise PDBeError(f"{path}: bad row {line!r}")
            yield {"pdb_id": p[0], "auth_asym_id": p[1], "accession": p[2],
                   "label_seq_start": int(p[3]), "label_seq_end": int(p[4]),
                   "auth_start": p[5], "auth_end": p[6],  # author number + insertion code, '' if unobserved
                   "unp_start": int(p[7]), "unp_end": int(p[8])}
PY
fi
```

What it gives you:

- `segments(pdb_id)`: the SIFTS UniProt segments from the PDBe API, one per chain per
  segment, with `entity_id`, `auth_asym_id`, `struct_asym_id`, label start and end, UniProt
  start and end, and the author numbers (with insertion codes) at each end. Every segment is
  checked to be ungapped in label numbering. `[]` means PDBe has the entry but maps none of it
  to UniProt (`1BNA`, a DNA dodecamer). `NotFound` means PDBe has no such entry.
- `label_to_uniprot(segs, struct_asym_id, label_seq_id)`: UniProt accession and position for
  one residue, in label numbering only.
- `residues(pdb_id)`: one row per residue from the entry's SIFTS XML, with label chain and
  number, author chain, number and insertion code, residue name, and UniProt accession and
  position (`None` where unobserved or unmapped).
- `author_to_uniprot(rows, auth_asym_id, auth_seq_id, ins_code="")`: the row for an author
  residue, as papers and legacy PDB files cite it.
- `summary(pdb_id)`: PDBe's entry summary (title, methods, dates, assemblies).
- `download_chain_table()` and `chain_table()`: the weekly chain-level table, below.

Every call raises `PDBeError` for a transport failure, a non-JSON or non-XML body, a status
other than the documented ones, a missing field, or a record for a different entry than the
one asked for. `NotFound` is raised only for PDBe's documented 404 body,
`{"message": "Requested endpoint does not contain any data"}`. PDBe's API often answers
`502 Bad Gateway`. In a probe on 2026-12-14, 9 of 24 requests did, scattered across
endpoints and entries, and one request then failed eight times in a row over a minute before
it succeeded again. `fetch` therefore tries each request up to eight times, waiting 2, 4, 8,
16 and then 30 seconds between tries (about two minutes in all), before it gives up.

## Mapping residues

```python
import sifts

# A residue in label numbering (mmCIF label_asym_id + label_seq_id)
segs = sifts.segments("1tup")
print({s["auth_asym_id"]: s["struct_asym_id"] for s in segs})
print(sifts.label_to_uniprot(segs, "C", 1))

# A residue as a paper cites it (author chain, number, insertion code)
rows = sifts.residues("1igt")
for n, ins in [(52, ""), (52, "A"), (114, "")]:
    r = sifts.author_to_uniprot(rows, "B", n, ins)
    print(f"author B {n}{ins}: label {r['struct_asym_id']} {r['label_seq_id']}, "
          f"UniProt {r['accession']} {r['unp_pos']}")
```

```text
{'A': 'C', 'B': 'D', 'C': 'E'}
[('P04637', 94)]
author B 52: label B 52, UniProt None None
author B 52A: label B 53, UniProt None None
author B 114: label B 119, UniProt P01863 1
```

To go the other way, from a UniProt position to structures, use `rcsb-pdb` to find entries for
the accession, then filter `segments()` rows to those whose `unp_start`..`unp_end` contains the
position. `segments()` lists every chain, so a homotetramer gives four rows for one segment.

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

- **`pdb_chain_uniprot.tsv.gz`** (6.3 MB; 1,052,437 rows in the 2026-12-06 release): one row
  per chain per UniProt segment, for every PDB entry. `CHAIN` is the **author** chain;
  `RES_BEG`/`RES_END` are **label** numbers; `PDB_BEG`/`PDB_END` are **author** numbers with
  any insertion code attached, empty where the end residue is unobserved; `SP_BEG`/`SP_END`
  are UniProt positions. There is no label chain column, so join it to mmCIF on the author
  chain. The first line states the release, e.g.
  `# 2026/12/06 - 23:05 | PDB: 49.26 | UniProt: 2026.04`. Lines end in CRLF, so split on
  line breaks rather than on `\n` alone.
- **`xml/{pdb_id}.xml.gz`**: one file per entry with every residue in every numbering, the
  source `residues()` reads. `split_xml/` holds the same files in subfolders named by the middle
  two characters of the id (`split_xml/ig/1igt.xml.gz`).
- Other tables in `flatfiles/tsv/` map chains to Pfam, InterPro, CATH, SCOP, GO, EC numbers,
  taxonomy and Ensembl.

The folder keeps only the current week, so you cannot pin an older release by URL.
`download_chain_table()` records what you got instead. It fetches the table and checks three
things: that every byte arrived, that the gzip stream decompresses to the end, and that the
header is the documented one. The server sometimes closes the connection early with a `200`,
so `fetch` compares the bytes received with `Content-Length` and tries again on a short read.
The table is written through a temporary file and `os.replace`, with a sidecar
`pdb_chain_uniprot.tsv.gz.json` holding the URL, size, SHA-256, release line and row count.
Run again, it reuses the copy only if the size and SHA-256 still match, and fetches again
otherwise.

```python
import sifts

meta = sifts.download_chain_table()
print(meta["release"], meta["rows"])
hits = [(r["pdb_id"], r["auth_asym_id"], r["label_seq_start"] + 175 - r["unp_start"])
        for r in sifts.chain_table()
        if r["accession"] == "P04637" and r["unp_start"] <= 175 <= r["unp_end"]]
print(len(hits), "chains cover TP53 residue 175; first:", hits[:3])
```

Each hit gives the entry, the author chain, and the label residue for TP53 residue 175, which
the arithmetic gets right because each row is one ungapped segment. On the 2026-12-06 table
there were 482 such chains. Use `residues()` to get the author number for that residue.

## Try it

**Data.** The live PDBe API and the current SIFTS files, all open and keyless, reached on
2026-12-14. The block writes the helper, maps `1CBS`, `1TUP`, `1IGT` and `1BNA` through the
API and the per-entry XML, downloads and verifies the chain table, and then feeds the helper
malformed replies to check that each one raises.

**Invariants** (a failure means the skill is wrong): author chains A, B, C of `1TUP` are label
chains C, D, E; label C residue 1 is TP53 residue 94 and label A maps to nothing; in `1IGT`
chain B, author 52, 52A and 53 are label 52, 53 and 54, and author 114 is label 119 and
UniProt P01863 residue 1; `1BNA` is an entry with no UniProt mapping, not a missing entry; a
copy of the chain table that still verifies is reused without a download, and a truncated one
is fetched again. HTML, a BOM, an empty body, a record for another entry, a gapped segment, a
missing field, an extra record, an undocumented 404 or 403, a short read, a truncated gzip, an
unreadable author number, a label chain with two author chains, a wrong header and repeated
502s all raise. Each of those checks was removed in turn on 2026-12-14, and the block failed
every time.

**Observed values** (dated; a mismatch is drift to investigate): the row count and SHA-256 the
block prints for the chain table change every week. On 2026-12-14 the table was the
2026-12-06 release (PDB 49.26, UniProt 2026.04): 1,052,437 rows, SHA-256 beginning
`dc4161f779e2`.

**Run.** In an empty directory:

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > sifts.py <<'PY'
"""sifts.py: PDBe API and SIFTS residue mappings (Python standard library only)."""
import gzip, hashlib, http.client, io, json, os, re, tempfile, time, urllib.error, urllib.request
import xml.etree.ElementTree as ET

API = "https://www.ebi.ac.uk/pdbe/api"
XML_URL = "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/xml/{}.xml.gz"
TSV_URL = "https://ftp.ebi.ac.uk/pub/databases/msd/sifts/flatfiles/tsv/pdb_chain_uniprot.tsv.gz"
UA = {"User-Agent": "heurekaskills-pdbe-sifts/1.0"}
NO_DATA = {"message": "Requested endpoint does not contain any data"}
NS = "{http://www.ebi.ac.uk/pdbe/docs/sifts/eFamily.xsd}"
TSV_HEADER = ["PDB", "CHAIN", "SP_PRIMARY", "RES_BEG", "RES_END",
              "PDB_BEG", "PDB_END", "SP_BEG", "SP_END"]


class NotFound(Exception):
    """PDBe gave its documented 404 no-data reply for exactly this id."""


class PDBeError(Exception):
    """Transport, status, shape or identity failure. Never read it as 'no data'."""


def pdb_id(s):
    s = str(s).strip().lower()
    if not re.fullmatch(r"[1-9][a-z0-9]{3}", s):
        raise ValueError(f"not a four-character PDB id: {s!r}")
    return s


def fetch(url, limit, tries=8):
    """(status, content_type, body). Retries 429, 5xx and dropped connections."""
    why = None
    for i in range(tries):
        if i:
            time.sleep(min(2 ** i, 30))  # about two minutes in all
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90) as r:
                status, ctype, body = r.status, r.headers.get("Content-Type", ""), r.read(limit + 1)
                declared = r.headers.get("Content-Length")
        except urllib.error.HTTPError as e:
            status, ctype, declared = e.code, e.headers.get("Content-Type", ""), None
            try:
                body = e.read(limit + 1)
            except (http.client.HTTPException, OSError):
                body = b""
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            why = repr(e)
            continue
        if status == 429 or status >= 500:
            why = f"HTTP {status}"
            continue
        if len(body) > limit:
            raise PDBeError(f"{url}: reply is larger than {limit} bytes")
        if declared is not None and declared.isdigit() and int(declared) != len(body):
            why = f"short read: {len(body)} of {declared} bytes"  # the server dropped the connection
            continue
        return status, ctype, body
    raise PDBeError(f"{url}: no usable reply after {tries} tries ({why})")


def api(path, pid):
    """The record keyed by pid. NotFound only for PDBe's documented no-data 404."""
    pid = pdb_id(pid)
    url = f"{API}/{path}/{pid}"
    status, ctype, body = fetch(url, 20_000_000)
    try:
        data = json.loads(body.decode("utf-8"))  # a BOM or an empty body fails here
    except ValueError as e:
        raise PDBeError(f"{url}: HTTP {status}, body is not JSON ({e})") from None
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
    if not (isinstance(rec, list) and len(rec) == 1 and isinstance(rec[0], dict)
            and isinstance(rec[0].get("title"), str)
            and isinstance(rec[0].get("experimental_method"), list)):
        raise PDBeError(f"{pid}: unexpected entry summary shape")
    return rec[0]


def _end(d, where):
    if not isinstance(d, dict):
        raise PDBeError(f"{where}: segment end is not an object")
    idx, num, ins = d.get("residue_number"), d.get("author_residue_number"), d.get("author_insertion_code")
    if (type(idx) is not int or idx < 1 or (num is not None and type(num) is not int)
            or (ins not in (None, "") and not (isinstance(ins, str) and len(ins) == 1))):
        raise PDBeError(f"{where}: bad segment end {d}")
    return idx, num, ins or ""


def segments(pid):
    """SIFTS UniProt segments: ungapped, one row per chain per segment.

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
    out = []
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
            if ue < us or e[0] - s[0] != ue - us:
                raise PDBeError(f"{where} chain {auth}/{label}: not an ungapped segment "
                                f"(label_seq_id {s[0]}-{e[0]}, UniProt {us}-{ue})")
            out.append({"pdb_id": pid, "accession": acc, "entity_id": ent,
                        "auth_asym_id": auth, "struct_asym_id": label,
                        "label_seq_start": s[0], "label_seq_end": e[0],
                        "unp_start": us, "unp_end": ue,
                        "auth_start": s[1:], "auth_end": e[1:]})
    return out


def label_to_uniprot(segs, struct_asym_id, label_seq_id):
    """[(accession, UniProt position)] for one residue, by LABEL chain and label_seq_id."""
    return [(s["accession"], s["unp_start"] + label_seq_id - s["label_seq_start"])
            for s in segs if s["struct_asym_id"] == struct_asym_id
            and s["label_seq_start"] <= label_seq_id <= s["label_seq_end"]]


def _xml_root(pid, body, url):
    try:
        with gzip.GzipFile(fileobj=io.BytesIO(body)) as g:
            xml = g.read(500_000_001)
    except (OSError, EOFError) as e:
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
    return root


def residues(pid):
    """One row per residue from the entry's SIFTS XML, every numbering kept apart.

    Unobserved residues have auth_seq_id None. Residues SIFTS maps to no UniProt
    entry have accession None."""
    pid = pdb_id(pid)
    url = XML_URL.format(pid)
    status, ctype, body = fetch(url, 200_000_000)
    if status != 200:
        raise PDBeError(f"{url}: HTTP {status}")
    root = _xml_root(pid, body, url)
    rows = []
    for ent in root.iter(NS + "entity"):
        label, auth_chains = ent.get("entityId"), set()  # entityId is the LABEL chain
        for res in ent.iter(NS + "residue"):
            refs = res.findall(NS + "crossRefDb")
            pdb = [c for c in refs if c.get("dbSource") == "PDB"]
            unp = [c for c in refs if c.get("dbSource") == "UniProt"]
            if (res.get("dbCoordSys") != "PDBe" or len(pdb) != 1 or len(unp) > 1
                    or pdb[0].get("dbAccessionId") != pid
                    or not re.fullmatch(r"[1-9]\d*", res.get("dbResNum") or "")):
                raise PDBeError(f"{url}: unexpected residue in chain {label}: {res.attrib}")
            num = pdb[0].get("dbResNum")
            m = re.fullmatch(r"(-?\d+)([A-Za-z]?)", num or "")
            if num != "null" and not m:
                raise PDBeError(f"{url}: unreadable author residue number {num!r}")
            auth_chains.add(pdb[0].get("dbChainId"))
            rows.append({"struct_asym_id": label, "label_seq_id": int(res.get("dbResNum")),
                         "auth_asym_id": pdb[0].get("dbChainId"),
                         "auth_seq_id": int(m[1]) if m else None, "ins_code": m[2] if m else "",
                         "resname": res.get("dbResName"),
                         "accession": unp[0].get("dbAccessionId") if unp else None,
                         "unp_pos": int(unp[0].get("dbResNum")) if unp else None})
        if len(auth_chains) != 1:
            raise PDBeError(f"{url}: label chain {label} has author chains {sorted(map(str, auth_chains))}")
    if not rows:
        raise PDBeError(f"{url}: no residues")
    return rows


def author_to_uniprot(rows, auth_asym_id, auth_seq_id, ins_code=""):
    """The residues() row for an AUTHOR chain, number and insertion code, or None."""
    hits = [r for r in rows if r["auth_asym_id"] == auth_asym_id
            and r["auth_seq_id"] == auth_seq_id and r["ins_code"] == ins_code]
    if len(hits) > 1:
        raise PDBeError(f"author residue {auth_asym_id} {auth_seq_id}{ins_code} is not unique")
    return hits[0] if hits else None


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


def download_chain_table(dest="pdb_chain_uniprot.tsv.gz"):
    """SIFTS's chain-level table, verified, with a sidecar. Reuses a copy that still verifies."""
    side = dest + ".json"
    try:
        with open(side) as f:
            meta = json.load(f)
        if (meta.get("url") == TSV_URL and os.path.getsize(dest) == meta.get("size")
                and _sha256(dest) == meta.get("sha256")):
            return meta
    except (OSError, ValueError, AttributeError):
        pass  # no copy, or one that no longer verifies: fetch again
    status, ctype, body = fetch(TSV_URL, 100_000_000)
    if status != 200:
        raise PDBeError(f"{TSV_URL}: HTTP {status}")
    try:
        text = gzip.decompress(body).decode("utf-8")
    except (OSError, EOFError, UnicodeDecodeError) as e:
        raise PDBeError(f"{TSV_URL}: not a complete gzip file of UTF-8 text ({e})") from None
    lines = text.splitlines()  # the file uses CRLF line ends
    if not lines[0].startswith("# ") or lines[1].split("\t") != TSV_HEADER:
        raise PDBeError(f"{TSV_URL}: unexpected header {lines[:2]}")
    meta = {"url": TSV_URL, "size": len(body), "sha256": hashlib.sha256(body).hexdigest(),
            "release": lines[0][2:].strip(), "rows": sum(1 for l in lines[2:] if l)}
    _atomic_write(dest, body)
    _atomic_write(side, json.dumps(meta, indent=1).encode())
    return meta


def chain_table(path="pdb_chain_uniprot.tsv.gz"):
    """Rows of the chain table, renamed so every number says which scheme it is in."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        next(f)
        if next(f).rstrip("\n").split("\t") != TSV_HEADER:
            raise PDBeError(f"{path}: unexpected header")
        for line in f:
            p = line.rstrip("\n").split("\t")
            if len(p) != 9:
                raise PDBeError(f"{path}: bad row {line!r}")
            yield {"pdb_id": p[0], "auth_asym_id": p[1], "accession": p[2],
                   "label_seq_start": int(p[3]), "label_seq_end": int(p[4]),
                   "auth_start": p[5], "auth_end": p[6],  # author number + insertion code, '' if unobserved
                   "unp_start": int(p[7]), "unp_end": int(p[8])}
PY
cat > check.py <<'PY'
import gzip, io, json, os, urllib.error, urllib.request
import sifts

# 1. Live API: label vs author chains, ungapped segments, label-only arithmetic
s = sifts.segments("1cbs")
assert [(x["accession"], x["entity_id"], x["auth_asym_id"], x["struct_asym_id"], x["label_seq_start"],
         x["label_seq_end"], x["unp_start"], x["unp_end"], x["auth_start"], x["auth_end"]) for x in s] == \
    [("P29373", 1, "A", "A", 1, 137, 2, 138, (1, ""), (137, ""))], s
assert sifts.label_to_uniprot(s, "A", 1) == [("P29373", 2)]
assert sifts.label_to_uniprot(s, "A", 138) == []

t = sifts.segments("1tup")
assert {x["auth_asym_id"]: x["struct_asym_id"] for x in t} == {"A": "C", "B": "D", "C": "E"}, t
assert {(x["accession"], x["entity_id"], x["label_seq_start"], x["label_seq_end"], x["unp_start"], x["unp_end"])
        for x in t} == {("P04637", 3, 1, 219, 94, 312)}
assert sifts.label_to_uniprot(t, "C", 1) == [("P04637", 94)]   # label C is TP53
assert sifts.label_to_uniprot(t, "A", 1) == []                 # label A is DNA
by_auth = {x["auth_asym_id"]: x for x in t}
assert by_auth["A"]["auth_start"] == (94, "") and by_auth["B"]["auth_start"] == (None, "")

g = [x for x in sifts.segments("1igt") if x["struct_asym_id"] == "B"]
assert [(x["accession"], x["label_seq_start"], x["label_seq_end"], x["unp_start"], x["unp_end"],
         x["auth_start"], x["auth_end"]) for x in g] == [("P01863", 119, 444, 1, 326, (114, ""), (474, ""))], g
assert 474 - 114 != 444 - 119   # author numbers cannot be interpolated

assert sifts.segments("1bna") == []                            # entry exists, nothing maps
e = sifts.summary("1cbs")
assert e["experimental_method"] == ["X-ray diffraction"] and e["release_date"] == "19950126"
assert e["title"].startswith("CRYSTAL STRUCTURE OF CELLULAR RETINOIC-ACID-BINDING PROTEINS")

# 2. Live SIFTS XML: author numbers with insertion codes, unobserved residues
r = sifts.residues("1igt")
pick = lambda n, i="": sifts.author_to_uniprot(r, "B", n, i)
assert (pick(52)["label_seq_id"], pick(52, "A")["label_seq_id"], pick(53)["label_seq_id"]) == (52, 53, 54)
assert pick(52, "A")["accession"] is None and pick(52, "A")["resname"] == "ASN"
assert (pick(114)["label_seq_id"], pick(114)["accession"], pick(114)["unp_pos"]) == (119, "P01863", 1)
assert pick(52, "B") is None
u = sifts.residues("1tup")
c1 = [x for x in u if x["struct_asym_id"] == "C" and x["label_seq_id"] == 1][0]
d1 = [x for x in u if x["struct_asym_id"] == "D" and x["label_seq_id"] == 1][0]
assert (c1["auth_asym_id"], c1["auth_seq_id"], c1["accession"], c1["unp_pos"]) == ("A", 94, "P04637", 94)
assert (d1["auth_asym_id"], d1["auth_seq_id"], d1["unp_pos"]) == ("B", None, 94)   # unobserved, still mapped

# 3. Chain table: verified download, reuse, re-fetch of a corrupt copy
meta = sifts.download_chain_table()
rows = {(x["pdb_id"], x["auth_asym_id"]): x for x in sifts.chain_table() if x["pdb_id"] in ("1cbs", "1tup", "1igt")}
assert rows[("1cbs", "A")] == {"pdb_id": "1cbs", "auth_asym_id": "A", "accession": "P29373", "label_seq_start": 1,
                               "label_seq_end": 137, "auth_start": "1", "auth_end": "137", "unp_start": 2, "unp_end": 138}
assert (rows[("1tup", "A")]["auth_start"], rows[("1tup", "A")]["auth_end"], rows[("1tup", "B")]["auth_start"]) == ("94", "", "")
assert rows[("1igt", "B")]["label_seq_start"] == 119 and rows[("1igt", "B")]["auth_end"] == "474"
real_fetch = sifts.fetch
def no_network(*a, **k):
    raise AssertionError("re-downloaded a copy that still verifies")
sifts.fetch = no_network
assert sifts.download_chain_table() == meta
with open("pdb_chain_uniprot.tsv.gz", "r+b") as f:
    f.truncate(1000)
fetched = []
sifts.fetch = lambda url, limit, tries=8: fetched.append(url) or real_fetch(url, limit, tries)
m2 = sifts.download_chain_table()   # the truncated copy must be fetched again
assert fetched == [sifts.TSV_URL], fetched
assert m2["size"] == os.path.getsize("pdb_chain_uniprot.tsv.gz") > 1000
assert m2["sha256"] == sifts._sha256("pdb_chain_uniprot.tsv.gz")
sifts.fetch = real_fetch

# 4. Stubbed failures: each must raise, never pass as "no data"
def stub(status, ctype, body):
    sifts.fetch = lambda url, limit, tries=8: (status, ctype, body)
def must(exc, fn, *a):
    try:
        fn(*a)
    except exc:
        return
    raise AssertionError(f"{fn.__name__}{a} did not raise {exc.__name__}")
J = "application/json"
ok_seg = {"entity_id": 1, "chain_id": "A", "struct_asym_id": "A", "unp_start": 2, "unp_end": 138,
          "start": {"author_residue_number": 1, "author_insertion_code": None, "residue_number": 1},
          "end": {"author_residue_number": 137, "author_insertion_code": None, "residue_number": 137}}
def seg_reply(m, key="1cbs"):
    return json.dumps({key: {"UniProt": {"P29373": {"mappings": [m]}}}}).encode()
stub(200, J, seg_reply(ok_seg)); assert len(sifts.segments("1cbs")) == 1   # the stub itself is well formed
stub(200, "text/html", b"<html>502 Bad Gateway</html>"); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, b"\xef\xbb\xbf" + seg_reply(ok_seg)); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, b""); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, seg_reply(ok_seg, key="2cbs")); must(sifts.PDBeError, sifts.segments, "1cbs")
two = json.loads(seg_reply(ok_seg)); two["2cbs"] = two["1cbs"]
stub(200, J, json.dumps(two).encode()); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(403, J, seg_reply(ok_seg)); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, json.dumps({"1cbs": {"UniProt": {}}}).encode()); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, seg_reply(dict(ok_seg, unp_end=139))); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, seg_reply({k: v for k, v in ok_seg.items() if k != "struct_asym_id"})); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(200, J, seg_reply(dict(ok_seg, start=dict(ok_seg["start"], residue_number="1")))); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(404, J, json.dumps({"message": "Something else"}).encode()); must(sifts.PDBeError, sifts.segments, "1cbs")
stub(404, J, json.dumps(sifts.NO_DATA).encode()); must(sifts.NotFound, sifts.segments, "1cbs")
stub(404, J, json.dumps(sifts.NO_DATA).encode()); must(sifts.NotFound, sifts.summary, "1cbs")
calls = []
def seg_404_then_summary(url, limit, tries=8):
    calls.append(url)
    if "mappings" in url:
        return 404, J, json.dumps(sifts.NO_DATA).encode()
    return 200, J, json.dumps({"1bna": [{"title": "DNA", "experimental_method": ["X-ray diffraction"]}]}).encode()
sifts.fetch = seg_404_then_summary
assert sifts.segments("1bna") == [] and len(calls) == 2
must(ValueError, sifts.segments, "abcd")

xml = (b'<entry xmlns="http://www.ebi.ac.uk/pdbe/docs/sifts/eFamily.xsd" dbAccessionId="1abc" dbCoordSys="PDBe">'
       b'<entity entityId="B"><segment><listResidue>'
       b'<residue dbSource="PDBe" dbCoordSys="PDBe" dbResNum="1" dbResName="ALA">'
       b'<crossRefDb dbSource="PDB" dbAccessionId="1abc" dbResNum="7A" dbChainId="A"/>'
       b'<crossRefDb dbSource="UniProt" dbAccessionId="P12345" dbResNum="10"/></residue>'
       b'<residue dbSource="PDBe" dbCoordSys="PDBe" dbResNum="2" dbResName="GLY">'
       b'<crossRefDb dbSource="PDB" dbAccessionId="1abc" dbResNum="null" dbChainId="A"/></residue>'
       b'</listResidue></segment></entity></entry>')
stub(200, "application/x-gzip", gzip.compress(xml))
assert [(x["struct_asym_id"], x["label_seq_id"], x["auth_asym_id"], x["auth_seq_id"], x["ins_code"], x["accession"], x["unp_pos"])
        for x in sifts.residues("1abc")] == [("B", 1, "A", 7, "A", "P12345", 10), ("B", 2, "A", None, "", None, None)]
stub(200, "application/x-gzip", gzip.compress(xml)); must(sifts.PDBeError, sifts.residues, "2abc")
stub(200, "application/x-gzip", gzip.compress(xml.replace(b'<entry xmlns="http://www.ebi.ac.uk/pdbe/docs/sifts/eFamily.xsd" dbAccessionId="1abc"',
                                                        b'<entry xmlns="http://www.ebi.ac.uk/pdbe/docs/sifts/eFamily.xsd" dbAccessionId="9abc"')))
must(sifts.PDBeError, sifts.residues, "1abc")
stub(200, "application/x-gzip", gzip.compress(xml)[:-20]); must(sifts.PDBeError, sifts.residues, "1abc")
stub(200, "application/x-gzip", gzip.compress(xml.replace(b'dbResNum="null" dbChainId="A"', b'dbResNum="null" dbChainId="Z"')))
must(sifts.PDBeError, sifts.residues, "1abc")
stub(200, "application/x-gzip", gzip.compress(xml.replace(b'dbResNum="7A"', b'dbResNum="7?"'))); must(sifts.PDBeError, sifts.residues, "1abc")
stub(404, "text/html", b"not found"); must(sifts.PDBeError, sifts.residues, "1abc")

os.mkdir("t"); os.chdir("t")
good = gzip.compress(b"# 2026/12/06\n" + "\t".join(sifts.TSV_HEADER).encode() + b"\n1abc\tA\tP12345\t1\t2\t7A\t\t10\t11\n")
stub(200, "application/x-gzip", good); assert sifts.download_chain_table()["rows"] == 1
assert list(sifts.chain_table())[0]["auth_start"] == "7A"
os.remove("pdb_chain_uniprot.tsv.gz.json")
stub(200, "application/x-gzip", good[:-15]); must(sifts.PDBeError, sifts.download_chain_table)
stub(200, "application/x-gzip", gzip.compress(b"# x\nPDB\tCHAIN\n")); must(sifts.PDBeError, sifts.download_chain_table)
os.chdir("..")

# 5. Transport: retries, then fails; never NotFound
sifts.fetch = real_fetch
attempts = []
def down(req, timeout):
    attempts.append(req.full_url)
    raise urllib.error.HTTPError(req.full_url, 502, "Bad Gateway", {"Content-Type": "text/html"}, io.BytesIO(b"<html/>"))
real_open, real_sleep = urllib.request.urlopen, sifts.time.sleep
urllib.request.urlopen, sifts.time.sleep = down, lambda s: None
must(sifts.PDBeError, sifts.segments, "1cbs")
urllib.request.urlopen, sifts.time.sleep = real_open, real_sleep
assert len(attempts) == 8, attempts
class Short(io.BytesIO):   # a 200 whose body stops before its Content-Length
    status, headers = 200, {"Content-Type": "application/json", "Content-Length": "999"}
    def __enter__(self): return self
    def __exit__(self, *a): pass
attempts.clear()
def short(req, timeout):
    attempts.append(req.full_url)
    return Short(b'{"1cbs": {')
urllib.request.urlopen, sifts.time.sleep = short, lambda s: None
must(sifts.PDBeError, sifts.segments, "1cbs")
urllib.request.urlopen, sifts.time.sleep = real_open, real_sleep
assert len(attempts) == 8, attempts
print(f"OK: chain table {meta['release']}, {meta['rows']} rows, sha256 {meta['sha256'][:12]}")
PY
python3 check.py
```

The run took 8 minutes on 2026-12-14, most of it waiting out `502` replies. Expected output
ends with `OK: chain table` followed by the release line, row count and the
first 12 characters of the SHA-256. If PDBe's API is down rather than flaky, the run fails with
`no usable reply after 8 tries`; repeat it later before you treat that as drift.

## Sources

- PDBe REST API documentation: https://www.ebi.ac.uk/pdbe/api/doc/
- SIFTS: https://www.ebi.ac.uk/pdbe/docs/sifts/ and the files at
  https://ftp.ebi.ac.uk/pub/databases/msd/sifts/
- Dana JM, Gutmanas A, Tyagi N, et al. SIFTS: updated Structure Integration with Function,
  Taxonomy and Sequences resource allows 40-fold increase in coverage of structure-based
  annotations for proteins. *Nucleic Acids Res* 47, D482–D489 (2019). PMID 30445541.
- Velankar S, Dana JM, Jacobsen J, et al. SIFTS: Structure Integration with Function, Taxonomy
  and Sequences resource. *Nucleic Acids Res* 41, D483–D489 (2013). PMID 23203869.
- wwPDB usage policy: https://www.wwpdb.org/about/usage-policies
- EMBL-EBI terms of use: https://www.ebi.ac.uk/about/terms-of-use/
