---
name: signor
description: Retrieve signed, directed causal relations from SIGNOR (CC BY 4.0) — who up- or down-regulates whom, by which mechanism and residue, with the source-to-target direction, entity types and ids (UniProt, ChEBI, SIGNOR complexes and families) kept exact — from a pinned quarterly release, plus the live API for current curation.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-interaction, uniprot]
covers: [signor, signalling, signaling, causal network, causal relations, signed network, directed network, kinase, phosphatase, phosphorylation, phosphosite, residue, mechanism, activation, inhibition, up-regulates, down-regulates, protein complex, protein family, phenotype, stimulus, chemical, drug target, microrna, pathway, prior knowledge, logic model, human, mouse, rat]
papers: [PMID:41243950, PMID:36243968, PMID:31665520]
access: [open]
datasets: ["https://signor.uniroma2.it/releases/Oct2026_release.txt", "https://signor.uniroma2.it/API/getComplexData.php", "https://signor.uniroma2.it/getData.php?id=P31749"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: SIGNOR Oct2026 quarterly release (21,425,930 bytes, sha256 63db6f65…, 43,727 relations), the live getData.php API and the complex and family definition files (all live 2026-12-15) / Python 3.14 standard library only / macOS arm64, no key
  executed: 6
  unverified: 0
---

# SIGNOR — signed, directed causal relations

SIGNOR (SIGnaling Network Open Resource, University of Rome Tor Vergata) is a manually curated
database of causal relations between biological entities. Each relation says that a source
entity up- or down-regulates a target, by what mechanism (phosphorylation, binding,
transcriptional regulation and so on), at which residue where one applies, in which organism,
and on what published evidence. Sources and targets are proteins, complexes, protein families,
chemicals and drugs, microRNAs, fusion proteins, stimuli and phenotypes.

This skill reads SIGNOR's pinned quarterly release, the live per-entity API, and the complex and
family definitions, and keeps the direction, the sign and the entity identities exactly as
SIGNOR records them. Interaction resources such as `intact`, `biogrid` and `string` say that two
proteins associate; SIGNOR says which one acts on the other and in which direction. Use
`reactome` or `wikipathways` for pathway diagrams, `uniprot` for protein records, and
`chebi-rhea` for the chemicals.

## Terms of use

Checked at source on 2026-12-15: the SIGNOR About page (https://signor.uniroma2.it/about/) says
"SIGNOR 4.0 is licensed under Creative Commons Attribution 4.0 International" and links
https://creativecommons.org/licenses/by/4.0/. Commercial use is allowed. When you share SIGNOR
data or anything derived from it, credit SIGNOR (cite the SIGNOR 4.0 paper, PMID 41243950), link the
licence, and say what you changed, for example that you filtered or re-signed the relations.

No account or key is needed for any route in this skill.

## The data model

One row is one curated relation, identified by `SIGNOR_ID` (for example `SIGNOR-245416`). The
fields that matter most:

| Field | What it holds |
|---|---|
| `ENTITYA`, `TYPEA`, `IDA`, `DATABASEA` | the **source**: name, type, id and the database the id belongs to |
| `ENTITYB`, `TYPEB`, `IDB`, `DATABASEB` | the **target**, the same four fields |
| `EFFECT` | what the source does to the target (12 values; see below) |
| `MECHANISM` | how: `phosphorylation`, `binding`, `transcriptional regulation`, … (empty in 3,316 rows) |
| `RESIDUE`, `SEQUENCE` | the modified residue on the target (`Ser473`) and a 15-residue window, when there is one |
| `TAX_ID` | the organism the experiment used (see the trap below) |
| `DIRECT` | `t` the source acts on the target directly, `f` through intermediates |
| `PMID` | the supporting reference |
| `SENTENCE` | the curator's quoted evidence sentence |

**Direction is source to target, always A to B.** SIGNOR has no undirected rows except
`form complex`, and even those keep the A and B the curator entered. Never swap them, and never
merge an A→B row with a B→A row: they are different claims.

**The effect carries the sign, and two effects carry none.** SIGNOR's own path viewer uses four
edge symbols: activation, inhibition, form complex and unknown effect. The helper maps them:

| `EFFECT` (Oct2026 count) | sign |
|---|---|
| `up-regulates`, `up-regulates activity`, `up-regulates quantity`, `… by expression`, `… by stabilization` | `+1` |
| `down-regulates`, `down-regulates activity`, `down-regulates quantity`, `… by destabilization`, `… by repression` | `-1` |
| `form complex` (2,869) | `0`, an association with no sign |
| `unknown` (1,083) | `None`: SIGNOR curated the edge but not its sign |

Keep the full `EFFECT` string as well as the sign. "Activity" and "quantity" are different
claims (AKT1 inhibits GSK3B's activity; a ubiquitin ligase lowers its target's quantity), and a
path through an `unknown` edge has no predicted sign, which SIGNOR's own viewer shows in grey.

**Entity ids depend on the type, and only some are UniProt accessions:**

| `DATABASE` | ids look like | types |
|---|---|---|
| `UNIPROT` | `P31749`, an isoform `P17861-2`, or a processed chain `P01189-PRO_0000024969` | protein |
| `SIGNOR` | `SIGNOR-C2` complex, `SIGNOR-PF1` family, `SIGNOR-PH1` phenotype, `SIGNOR-ST1` stimulus, `SIGNOR-FP1` fusion protein | those five types |
| `ChEBI`, `PUBCHEM`, `DRUGBANK` | `CHEBI:17747`, `CID:…`, `DB…` | chemical, smallmolecule, antibody |
| `RNAcentral` | `URS…_9606` | mirna, ncrna |

A `SIGNOR-…` id is never a protein. `SIGNOR-PF1` is "ERK1/2", a family whose members are
MAPK3 and MAPK1. An edge from a family or complex is a claim about that assembly, and expanding
it into one edge per member protein makes claims SIGNOR did not curate. The helper returns
members so you can see them; it does not rewrite edges.

## Traps measured in the Oct2026 release

- **`TAX_ID` is not a filter for "human data".** 33,494 rows are `9606`, 3,737 are `-1` and
  2,087 are empty, and the rest are mouse, rat, monkey and others. The live API's `organism`
  parameter does not filter by it either: asking for AKT1 with `organism=9606` returns its mouse
  rows too. Filter on `TAX_ID` yourself, and decide explicitly what to do with `-1` and empty
  rows, which the user guide does not define. Never drop them silently.
- **Four relation ids end in a non-breaking space**, and each names a different relation from
  the same id without it: `SIGNOR-277414` is MAPK14→TP63 at Ser301, and `SIGNOR-277414` followed
  by U+00A0 is the same pair at Ser310. Raw ids are unique; stripped ids are not. Use the raw
  string as the key and never strip it.
- **The `PMID` column is not always one PMID.** 729 rows hold `Other`, an `NBK…` bookshelf id,
  a `PMC…` id, or several PMIDs joined by `|` or `;`. The helper splits it into `pmids` and
  `other_refs`.
- **Self-loops exist**: AKT1 phosphorylates itself in `SIGNOR-276054` and `SIGNOR-276055`.
- **Not every id under `ChEBI` is a ChEBI id.** 30 are spelled `ChEBI:` rather than `CHEBI:`,
  and 10 are PubChem substance ids (`SID:…`) filed under ChEBI. The helper keeps them as written;
  `signor.edges()` folds the case, so `CHEBI:17066` finds the four relations filed under
`ChEBI:17066`; normalise it yourself (`signor.canonical()`) in any other join, and don't join an
`SID:` id to ChEBI at all. Every
  other id is checked against the form its database and type use, and a mismatch raises.
- **Complex and family definitions are rolling; the release is not.** The definition files
  describe today's entities, and three entities named in the Oct2026 release (`SIGNOR-C653`,
  `SIGNOR-C685`, `SIGNOR-PF33`) are no longer defined there. The helper raises `Undefined` for
  them rather than returning no members.
- **Neither the live API nor the definition files can be proven complete.** They are sent
  chunked, with no length, row count or checksum. A connection cut mid-reply raises, but a reply
  the server itself cut short looks complete. So an empty or short live result is not proof of
  absence (the pinned release, verified by sha256, is), and `Undefined` means "not in this
  catalogue download", not "SIGNOR has no such entity".
- **The live API never says "not found" distinctly.** `getData.php` answers `No result found.`
  both for an id it doesn't know and for one with no relations, and it answers a bad
  `organism` value with a PHP error page sent as HTTP 200. The helper accepts only the exact
  `No result found.` text as empty and raises on anything else.

## Setup

Python 3 standard library only. This writes the helper module, `signor.py`, into the current
directory.

```bash
cat > signor.py <<'PY'
"""SIGNOR causal relations: the pinned quarterly release, the live API, and entity definitions."""
import csv, hashlib, http.client, io, json, os, re, tempfile, time, urllib.error, urllib.request

BASE = "https://signor.uniroma2.it"
UA = {"User-Agent": "heurekaskills-signor/1.0"}

# The pinned quarterly release. SIGNOR publishes one every three months and leaves the old
# ones in place; the file carries no version stamp, so size and sha256 are the pin.
RELEASE = {
    "name": "Oct2026",
    "url": f"{BASE}/releases/Oct2026_release.txt",
    "size": 21425930,
    "sha256": "63db6f65e9148e81354f564c3c3cdfc9ee45dc421553bd0926e5fae511ef9d06",
    "rows": 43727,
}
HEADER = ["ENTITYA", "TYPEA", "IDA", "DATABASEA", "ENTITYB", "TYPEB", "IDB", "DATABASEB",
          "EFFECT", "MECHANISM", "RESIDUE", "SEQUENCE", "TAX_ID", "CELL_DATA", "TISSUE_DATA",
          "MODULATOR_COMPLEX", "TARGET_COMPLEX", "MODIFICATIONA", "MODASEQ", "MODIFICATIONB",
          "MODBSEQ", "PMID", "DIRECT", "NOTES", "ANNOTATOR", "SENTENCE", "SIGNOR_ID"]
TYPES = {"protein", "complex", "chemical", "proteinfamily", "smallmolecule", "mirna", "stimulus",
         "fusion protein", "phenotype", "antibody", "ncrna"}
DATABASES = {"UNIPROT", "SIGNOR", "ChEBI", "PUBCHEM", "RNAcentral", "DRUGBANK"}
# Every EFFECT value in the Oct2026 release, with the sign it carries. "form complex" is an
# unsigned association and "unknown" is a curated edge whose sign SIGNOR did not record;
# neither is ever turned into + or -.
EFFECTS = {
    "up-regulates": 1, "up-regulates activity": 1, "up-regulates quantity": 1,
    "up-regulates quantity by expression": 1, "up-regulates quantity by stabilization": 1,
    "down-regulates": -1, "down-regulates activity": -1, "down-regulates quantity": -1,
    "down-regulates quantity by destabilization": -1, "down-regulates quantity by repression": -1,
    "form complex": 0, "unknown": None,
}
DIRECT = {"t": True, "f": False, "": None}
UNIPROT = r"(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})"
# Each (database, type) pair in the Oct2026 release and the id form it uses. 30 ChEBI ids are
# spelled "ChEBI:" and 10 "ChEBI" ids are PubChem substance ids ("SID:"); both are kept as written.
ID_FORMS = {
    ("UNIPROT", "protein"): UNIPROT + r"(?:-(?:PRO_[0-9]{10}|[0-9]+))?",
    ("SIGNOR", "complex"): r"SIGNOR-C[0-9]+", ("SIGNOR", "proteinfamily"): r"SIGNOR-PF[0-9]+",
    ("SIGNOR", "phenotype"): r"SIGNOR-PH[0-9]+", ("SIGNOR", "stimulus"): r"SIGNOR-ST[0-9]+",
    ("SIGNOR", "fusion protein"): r"SIGNOR-FP[0-9]+",
    ("ChEBI", "smallmolecule"): r"(?:CHEBI|ChEBI):[0-9]+|SID:[0-9]+",
    ("ChEBI", "chemical"): r"(?:CHEBI|ChEBI):[0-9]+|SID:[0-9]+",
    ("PUBCHEM", "chemical"): r"CID:[0-9]+", ("PUBCHEM", "smallmolecule"): r"CID:[0-9]+",
    ("RNAcentral", "mirna"): r"URS[0-9A-F]{10}_[0-9]+", ("RNAcentral", "ncrna"): r"URS[0-9A-F]{10}_[0-9]+",
    ("DRUGBANK", "antibody"): r"DB[0-9]{5}",
}
MEMBER = UNIPROT + r"|SIGNOR-(?:C|PF)[0-9]+|CHEBI:[0-9]+"
MIN_COMPLEXES, MIN_FAMILIES = 600, 80      # 692 and 92 on 2026-12-15


class SignorError(Exception):
    """A reply or file that is not what SIGNOR documents. Never read as 'no relations'."""


class Undefined(SignorError):
    """A SIGNOR entity id with no definition in the current (rolling) definition files."""


def _sha256(data):
    return hashlib.sha256(data).hexdigest()


def _get(url, data=None, timeout=120, max_bytes=60_000_000, tries=4):
    """Return (status, content_type, body). Bounded read; retries network errors and 5xx."""
    last = None
    for attempt in range(tries):
        req = urllib.request.Request(url, data=data, headers=UA)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                status, ctype = r.status, r.headers.get("Content-Type", "")
                length = r.headers.get("Content-Length")
                body = r.read(max_bytes + 1)
            if len(body) > max_bytes:
                raise SignorError(f"{url}: reply larger than {max_bytes} bytes")
            if length is not None and int(length) != len(body):
                raise SignorError(f"{url}: short body ({len(body)} of {length} bytes)")
            return status, ctype, body
        except urllib.error.HTTPError as e:
            if e.code < 500:
                raise SignorError(f"{url}: HTTP {e.code}") from None
            last = f"HTTP {e.code}"
        except (urllib.error.URLError, http.client.HTTPException, OSError, SignorError) as e:
            last = str(e)
        time.sleep(2 * (attempt + 1))
    raise SignorError(f"{url}: failed after {tries} tries ({last})")


def sign(effect):
    """+1, -1, 0 (form complex, unsigned) or None (unknown). Raises on an unlisted effect."""
    if effect not in EFFECTS:
        raise SignorError(f"effect not in the pinned vocabulary: {effect!r}")
    return EFFECTS[effect]


def references(field):
    """Split the PMID column. Returns (pmids, other) - other keeps NBK, PMC and 'Other' tokens."""
    toks = [t for t in re.split(r"[|;,\s]+", field.strip()) if t]
    return [t for t in toks if re.fullmatch(r"[0-9]+", t)], [t for t in toks if not re.fullmatch(r"[0-9]+", t)]


def uniprot_parts(acc):
    """'P01189-PRO_0000024969' -> ('P01189', 'PRO_0000024969'); 'P17861-2' -> ('P17861', '2')."""
    m = re.fullmatch("(" + UNIPROT + r")(?:-(PRO_[0-9]{10}|[0-9]+))?", acc, re.ASCII)
    if not m:
        raise SignorError(f"not a UniProt accession: {acc!r}")
    return m.group(1), m.group(2)


def _relations(text, width, header):
    """Parse tab-separated relation rows into dicts with the effect's sign attached."""
    reader = csv.reader(io.StringIO(text, newline=""), delimiter="\t", strict=True)
    if header is not None:
        got = next(reader, None)
        if got != header:
            raise SignorError(f"unexpected header: {got}")
    out, seen = [], set()
    for n, row in enumerate(reader, 2):
        if len(row) != width:
            raise SignorError(f"row {n}: {len(row)} fields, expected {width}")
        if width == 29 and row[28] != "":
            raise SignorError(f"row {n}: unexpected 29th field {row[28]!r}")
        r = dict(zip(HEADER, row[:27]))
        if r["TYPEA"] not in TYPES or r["TYPEB"] not in TYPES:
            raise SignorError(f"row {n}: unknown entity type {r['TYPEA']!r} / {r['TYPEB']!r}")
        if r["DATABASEA"] not in DATABASES or r["DATABASEB"] not in DATABASES:
            raise SignorError(f"row {n}: unknown database {r['DATABASEA']!r} / {r['DATABASEB']!r}")
        for side in "AB":
            form = ID_FORMS.get((r["DATABASE" + side], r["TYPE" + side]))
            if form is None:
                raise SignorError(f"row {n}: type {r['TYPE' + side]!r} with database {r['DATABASE' + side]!r}")
            if not re.fullmatch(form, r["ID" + side], re.ASCII):
                raise SignorError(f"row {n}: id {r['ID' + side]!r} is not a {r['DATABASE' + side]} {r['TYPE' + side]} id")
        if r["DIRECT"] not in DIRECT:
            raise SignorError(f"row {n}: DIRECT is {r['DIRECT']!r}")
        # Four Oct2026 ids end in a non-breaking space and name a different relation from the same
        # id without it. Keep the raw string as the key; never strip it.
        if not re.fullmatch(r"SIGNOR-[0-9]+\xa0?", r["SIGNOR_ID"]):
            raise SignorError(f"row {n}: relation id {r['SIGNOR_ID']!r}")
        if r["SIGNOR_ID"] in seen:
            raise SignorError(f"row {n}: relation {r['SIGNOR_ID']} repeated")
        seen.add(r["SIGNOR_ID"])
        r["sign"] = sign(r["EFFECT"])
        r["direct"] = DIRECT[r["DIRECT"]]
        r["pmids"], r["other_refs"] = references(r["PMID"])
        r["score"] = None
        if width == 29:
            try:
                r["score"] = float(row[27])
            except ValueError:
                raise SignorError(f"row {n}: score {row[27]!r} is not a number") from None
            if not 0 <= r["score"] <= 1:
                raise SignorError(f"row {n}: score {r['score']} outside 0-1")
        out.append(r)
    return out


def _check_release(data, rel=RELEASE):
    if len(data) != rel["size"] or _sha256(data) != rel["sha256"]:
        raise SignorError(f"{rel['name']} release: {len(data)} bytes, sha256 {_sha256(data)[:12]}"
                          f" - not the pinned file (a corrupt download, or SIGNOR replaced it)")


def download_release(dest_dir="signor_data"):
    """Fetch the pinned release into dest_dir, verified, with a sidecar. Reuses a verified copy."""
    os.makedirs(dest_dir, exist_ok=True)
    path = os.path.join(dest_dir, f"SIGNOR_{RELEASE['name']}_release.txt")
    if os.path.exists(path):
        with open(path, "rb") as fh:
            data = fh.read()
        try:
            _check_release(data)
        except SignorError:
            data = None                # corrupt cache: fetch again; the file is replaced only after verifying
        if data is not None:
            _write_sidecar(path, data)
            return path
    status, ctype, data = _get(RELEASE["url"])
    if status != 200 or not ctype.startswith("text/plain"):
        raise SignorError(f"release: HTTP {status}, {ctype}")
    _check_release(data)
    _relations(data.decode("utf-8"), 27, HEADER)          # full structural parse before it is kept
    fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(data)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    _write_sidecar(path, data, fetched=True)
    return path


def _write_sidecar(path, data, fetched=False):
    """(Re)write path.json from the verified bytes when it is missing, unreadable or different."""
    want = {"url": RELEASE["url"], "release": RELEASE["name"], "size": len(data), "sha256": _sha256(data)}
    try:
        with open(path + ".json") as fh:
            have = json.load(fh)
        if not fetched and all(have.get(k) == v for k, v in want.items()):
            return
    except (OSError, ValueError):
        pass
    want["checked"] = time.strftime("%Y-%m-%d")
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", prefix=".part-")
    try:
        with os.fdopen(fd, "w") as fh:
            json.dump(want, fh, indent=1)
        os.replace(tmp, path + ".json")
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def read_release(path, rel=RELEASE):
    """Verify and parse the pinned release from the same bytes. Returns a list of relation dicts."""
    with open(path, "rb") as fh:
        data = fh.read()
    _check_release(data, rel)
    rels = _relations(data.decode("utf-8"), 27, HEADER)
    if len(rels) != rel["rows"]:
        raise SignorError(f"{len(rels)} relations, pinned {rel['rows']}")
    return rels


def canonical(entity):
    """The id as compared by edges(): SIGNOR writes some ChEBI ids as 'ChEBI:'; both read as 'CHEBI:'."""
    return "CHEBI:" + entity[6:] if entity[:6].upper() == "CHEBI:" else entity


def edges(rels, entity, role="either"):
    """Relations where entity is the source, the target, or either (exact ids; ChEBI case-folded)."""
    if role not in ("source", "target", "either"):
        raise ValueError(role)
    e = canonical(entity)
    return [r for r in rels
            if (role != "target" and canonical(r["IDA"]) == e) or (role != "source" and canonical(r["IDB"]) == e)]


def live(entity):
    """Current curation for one entity from getData.php (rolling, not pinned).

    Returns [] only for the exact 'No result found.' reply, which SIGNOR sends both for an id it
    does not know and for one with no relations - it cannot tell you which. The reply is chunked
    and carries no row count, so a connection cut mid-stream raises, but a reply the server
    itself cut short cannot be detected: use the pinned release for a definitive absence.
    """
    if not re.fullmatch(r"[A-Za-z0-9:_\-.]+", entity, re.ASCII):
        raise SignorError(f"not a SIGNOR entity id: {entity!r}")
    status, ctype, body = _get(f"{BASE}/getData.php?id={entity}")
    text = body.decode("utf-8")
    if status != 200 or not ctype.startswith("text/plain"):
        raise SignorError(f"getData: HTTP {status}, {ctype}")
    if text == "No result found.\n" or text == "No result found.":
        return []
    if not text.endswith("\n"):          # an error page fails the width check below
        raise SignorError(f"getData: not a relation table: {text[:120]!r}")
    rels = _relations(text, 29, None)
    stray = [r["SIGNOR_ID"] for r in rels if entity not in (r["IDA"], r["IDB"])]
    if stray:
        raise SignorError(f"getData for {entity}: relations not involving it: {stray[:3]}")
    return rels


def definitions():
    """Current complex and protein-family members (rolling; fingerprinted, not pinned)."""
    status, ctype, body = _get(f"{BASE}/API/getComplexData.php")
    lines = body.decode("utf-8").split("\n")
    if status != 200 or lines[0] != "SIGNOR_ID\tCOMPLEX_NAME\tMEMBERS\tCOMPLEX_PORTAL_ID\tDESCRIPTION" or lines[-1] != "":
        raise SignorError(f"complexes: unexpected reply {body[:80]!r}")
    out = {"complexes_sha256": _sha256(body)}
    defs = {}
    for n, line in enumerate(lines[1:-1], 2):
        f = (line.split("\t") + ["", ""])[:5]
        if not (3 <= len(line.split("\t")) <= 5) or not re.fullmatch(r"SIGNOR-C[0-9]+", f[0]) or not f[2]:
            raise SignorError(f"complexes line {n}: {line[:80]!r}")
        if f[0] in defs:
            raise SignorError(f"complexes: {f[0]} repeated")
        mem = [m.strip() for m in f[2].split(";")]
        if not all(re.fullmatch(MEMBER, m, re.ASCII) for m in mem):
            raise SignorError(f"complexes line {n}: members {f[2]!r}")
        defs[f[0]] = {"name": f[1], "members": mem, "complex_portal": f[3] or None}
    if len(defs) < MIN_COMPLEXES:
        raise SignorError(f"complexes: {len(defs)} defined, expected at least {MIN_COMPLEXES}")
    status, ctype, body = _get(f"{BASE}/download_complexes.php", data=b"submit=Download+protein+family+data")
    rows = list(csv.reader(io.StringIO(body.decode("utf-8"), newline=""), delimiter=";", strict=True))
    if status != 200 or not rows or rows[0] != ["SIGNOR ID", "PROT. FAMILY NAME", "LIST OF ENTITIES"]:
        raise SignorError(f"families: unexpected reply {body[:80]!r}")
    out["families_sha256"] = _sha256(body)
    for n, row in enumerate(rows[1:], 2):
        if len(row) != 3 or not re.fullmatch(r"SIGNOR-PF[0-9]+", row[0]) or not row[2].strip():
            raise SignorError(f"families row {n}: {row}")
        if row[0] in defs:
            raise SignorError(f"families: {row[0]} repeated")
        mem = [m.strip() for m in row[2].split(",")]
        if not all(re.fullmatch(MEMBER, m, re.ASCII) for m in mem):
            raise SignorError(f"families row {n}: members {row[2]!r}")
        defs[row[0]] = {"name": row[1], "members": mem, "complex_portal": None}
    if sum(k.startswith("SIGNOR-PF") for k in defs) < MIN_FAMILIES:
        raise SignorError(f"families: fewer than {MIN_FAMILIES} defined")
    out["entities"] = defs
    return out


def members(entity, defs):
    """Members of a SIGNOR complex or family.

    Raises Undefined when this catalogue download lacks the id. SIGNOR publishes no count or
    checksum for these files, so the minimum counts in definitions() only catch gross truncation.
    """
    if entity not in defs["entities"]:
        raise Undefined(f"{entity} is not in the current complex/family definitions "
                        f"(they are rolling; the pinned release may name entities since retired)")
    return defs["entities"][entity]["members"]
PY
python3 -c "import signor; print('signor helper ready; release', signor.RELEASE['name'])"
```

The release is pinned by size and sha256 because SIGNOR's files carry no version stamp.
SIGNOR publishes a release every quarter (January, April, July, October) under
`/releases/<Mon><YYYY>_release.txt` and keeps the old ones, so a pin stays fetchable. To move
to a newer release, download it, check that it parses, then update the five `RELEASE` values
together and re-run `## Try it`.

## What does AKT1 regulate, and how?

```python
import collections, signor

rels = signor.read_release(signor.download_release())
out = signor.edges(rels, "P31749", "source")          # AKT1 as the source
print(len(rels), "relations;", len(out), "with AKT1 as source,",
      len(signor.edges(rels, "P31749", "target")), "with AKT1 as target")
print(collections.Counter(r["sign"] for r in out))
for r in out:
    if r["IDB"] == "P49841":                           # GSK3B
        print(r["SIGNOR_ID"], r["ENTITYA"], "->", r["ENTITYB"], r["EFFECT"], r["MECHANISM"] or "-",
              r["RESIDUE"] or "-", "tax", r["TAX_ID"], "direct", r["direct"], r["pmids"])
```

Output (Oct2026 release, 2026-12-15):

```text
43727 relations; 332 with AKT1 as source, 126 with AKT1 as target
Counter({1: 156, -1: 155, None: 21})
SIGNOR-245416 AKT1 -> GSK3B down-regulates activity phosphorylation Ser9 tax 9606 direct True ['23552696']
SIGNOR-252546 AKT1 -> GSK3B down-regulates activity phosphorylation Ser9 tax 9606 direct True ['9373175']
SIGNOR-255109 AKT1 -> GSK3B down-regulates activity - - tax 9606 direct True ['15829723']
```

The 332 and 126 add up to 458 because AKT1's two self-loops count on both sides; there are 456
distinct relations. Each row is one curation row, usually one paper's evidence for one claim:
two rows give the same AKT1→GSK3B claim from two papers, and a third gives it without a
residue. To count distinct claims, key on `(IDA, IDB, EFFECT, MECHANISM, RESIDUE, TAX_ID,
DIRECT, MODULATOR_COMPLEX, TARGET_COMPLEX, CELL_DATA, TISSUE_DATA)`, because a mouse result, an
indirect effect, a different mechanism or a different complex is a different claim: MTOR
phosphorylates SGK1 at Ser422 in `SIGNOR-179113` as part of mTORC1 and in `SIGNOR-181531` as
part of mTORC2. To count supporting references, take the union of each row's `pmids` and `other_refs`
rather than counting rows, since one `PMID` field can name several papers. 21 AKT1 edges have
an `unknown` sign.

## Complexes and families

```python
import signor

rels = signor.read_release(signor.download_release())
defs = signor.definitions()
for r in signor.edges(rels, "SIGNOR-C2", "source"):
    if r["IDB"] == "P31749" and r["RESIDUE"] == "Ser473":
        print(r["SIGNOR_ID"], r["ENTITYA"], r["TYPEA"], "->", r["ENTITYB"], r["EFFECT"], r["RESIDUE"], "tax", r["TAX_ID"])
print("mTORC2 members:", sorted(signor.members("SIGNOR-C2", defs)))
print("ERK1/2 members:", sorted(signor.members("SIGNOR-PF1", defs)))
missing = sorted({r[k] for r in rels for k in ("IDA", "IDB")
                  if r[k].startswith(("SIGNOR-C", "SIGNOR-PF")) and r[k] not in defs["entities"]})
print("named in the release but not defined today:", missing)
```

Output (2026-12-15):

```text
SIGNOR-252600 mTORC2 complex -> AKT1 up-regulates activity Ser473 tax 9606
SIGNOR-217004 mTORC2 complex -> AKT1 up-regulates activity Ser473 tax 9606
SIGNOR-217012 mTORC2 complex -> AKT1 up-regulates activity Ser473 tax 9606
mTORC2 members: ['P42345', 'P68104', 'P85299', 'Q6R327', 'Q8TB45', 'Q9BVC4']
ERK1/2 members: ['P27361', 'P28482']
named in the release but not defined today: ['SIGNOR-C653', 'SIGNOR-C685', 'SIGNOR-PF33']
```

The edge says the mTORC2 complex phosphorylates AKT1 at Ser473. It does not say that each of
the six members does, so keep complex edges as complex edges. Complex members can themselves be
other complexes, families or chemicals: of 2,828 member entries today, 42 are `SIGNOR-C…` ids,
24 are `SIGNOR-PF…` ids and 29 are ChEBI ids. The complex file also gives the matching Complex
Portal id for 340 of the 692 complexes.

## The live API (current curation)

The quarterly release is the reproducible route. `getData.php` serves the current curation for
one entity, which may include relations curated since the release. It is rolling and has no
version, so record the date when you use it.

```python
import signor

rels = signor.read_release(signor.download_release())
for entity in ("P31749", "SIGNOR-ST1"):
    now = signor.live(entity)
    then = {r["SIGNOR_ID"] for r in signor.edges(rels, entity)}
    new = sorted({r["SIGNOR_ID"] for r in now} - then)
    print(entity, "live", len(now), "release", len(then), "new since the release:", new)
print("Q9ZZZ9:", signor.live("Q9ZZZ9"))
```

Output (2026-12-15):

```text
P31749 live 458 release 456 new since the release: ['SIGNOR-282829', 'SIGNOR-282830']
SIGNOR-ST1 live 23 release 21 new since the release: ['SIGNOR-282651', 'SIGNOR-282652']
Q9ZZZ9: []
```

Live rows also carry SIGNOR's `SCORE` (0 to 1, a reliability estimate from the supporting
evidence), which the release file does not. The empty list for `Q9ZZZ9` means "no relations
found", which SIGNOR also returns for an id it has never heard of.

## Joining to other resources

- **Proteins:** join on the UniProt accession. `signor.uniprot_parts("P01189-PRO_0000024969")`
  returns `("P01189", "PRO_0000024969")`: the accession plus the processed chain or isoform.
  Joining on the accession alone merges a precursor with its products, so keep the suffix when
  it matters (POMC's chains include ACTH and β-endorphin, which act differently).
- **Chemicals:** ChEBI ids join to `chebi-rhea`; PubChem CIDs to `pubchem`.
- **Gene symbols:** `ENTITYA`/`ENTITYB` are display names, not identifiers. Never join on them.
- **Relations across releases:** `SIGNOR_ID` is stable across releases for the same relation;
  use the raw string (see the non-breaking-space trap).

## Get the files

This writes the pinned release, its sidecar, the current complex and family definitions with
their fingerprints, and a TSV of the signed relations for a list of proteins. The family list is
served only to a form POST (a GET answers `Invalid download request.`), so the nightly dataset
check, which probes by GET, can't cover it; Try it fetches it and checks it.

```python
import csv, json, time, signor

path = signor.download_release("signor_data")
rels = signor.read_release(path)
defs = signor.definitions()
with open("signor_data/definitions.json", "w") as fh:
    json.dump({"fetched": time.strftime("%Y-%m-%d"), "complexes_sha256": defs["complexes_sha256"],
               "families_sha256": defs["families_sha256"], "entities": defs["entities"]}, fh, indent=1)

genes = {"P31749": "AKT1", "P60484": "PTEN", "P42345": "MTOR"}
cols = ["SIGNOR_ID", "ENTITYA", "TYPEA", "IDA", "ENTITYB", "TYPEB", "IDB", "EFFECT", "sign",
        "MECHANISM", "RESIDUE", "TAX_ID", "DIRECT", "MODULATOR_COMPLEX", "TARGET_COMPLEX",
        "CELL_DATA", "TISSUE_DATA", "PMID"]
rows = {r["SIGNOR_ID"]: r for g in genes for r in signor.edges(rels, g)}
with open("signor_data/selected_relations.tsv", "w", newline="") as fh:
    w = csv.writer(fh, delimiter="\t", lineterminator="\n")
    w.writerow(cols)
    for r in rows.values():
        w.writerow(["" if r[c] is None else r[c] for c in cols])
print(path, json.load(open(path + ".json"))["sha256"][:12])
print(len(rows), "relations written for", ", ".join(genes.values()))
```

Output (2026-12-15):

```text
signor_data/SIGNOR_Oct2026_release.txt 63db6f65e914
718 relations written for AKT1, PTEN, MTOR
```

The `sign` column is `1`, `-1`, `0` (form complex) or empty (unknown sign). The definitions file
is a fingerprinted snapshot of today's complexes and families; the release it accompanies may
name entities those files no longer define.

## Try it

**Data:** the SIGNOR Oct2026 quarterly release (CC BY 4.0, 21.4 MB, no account), the live
complex and family definitions, and the live API for AKT1 (P31749). Runs in about a minute on a
fast connection.

**Expect:**
- *Invariants:* the release matches its pinned size and sha256 and parses to 43,727 relations
  with unique raw ids; signs follow the effect table; malformed files and replies raise rather
  than reading as "no relations" (the stubbed cases).
- *Observed values (Oct2026 release, live definitions and API on 2026-12-15):* relation
  `SIGNOR-245416` is AKT1→GSK3B, down-regulates activity by phosphorylation at Ser9 in human;
  AKT1 is in 456 relations; mTORC2 contains MTOR and RICTOR; the live API has at least those 456
  AKT1 relations.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > signor.py <<'PY'
"""SIGNOR causal relations: the pinned quarterly release, the live API, and entity definitions."""
import csv, hashlib, http.client, io, json, os, re, tempfile, time, urllib.error, urllib.request

BASE = "https://signor.uniroma2.it"
UA = {"User-Agent": "heurekaskills-signor/1.0"}

# The pinned quarterly release. SIGNOR publishes one every three months and leaves the old
# ones in place; the file carries no version stamp, so size and sha256 are the pin.
RELEASE = {
    "name": "Oct2026",
    "url": f"{BASE}/releases/Oct2026_release.txt",
    "size": 21425930,
    "sha256": "63db6f65e9148e81354f564c3c3cdfc9ee45dc421553bd0926e5fae511ef9d06",
    "rows": 43727,
}
HEADER = ["ENTITYA", "TYPEA", "IDA", "DATABASEA", "ENTITYB", "TYPEB", "IDB", "DATABASEB",
          "EFFECT", "MECHANISM", "RESIDUE", "SEQUENCE", "TAX_ID", "CELL_DATA", "TISSUE_DATA",
          "MODULATOR_COMPLEX", "TARGET_COMPLEX", "MODIFICATIONA", "MODASEQ", "MODIFICATIONB",
          "MODBSEQ", "PMID", "DIRECT", "NOTES", "ANNOTATOR", "SENTENCE", "SIGNOR_ID"]
TYPES = {"protein", "complex", "chemical", "proteinfamily", "smallmolecule", "mirna", "stimulus",
         "fusion protein", "phenotype", "antibody", "ncrna"}
DATABASES = {"UNIPROT", "SIGNOR", "ChEBI", "PUBCHEM", "RNAcentral", "DRUGBANK"}
# Every EFFECT value in the Oct2026 release, with the sign it carries. "form complex" is an
# unsigned association and "unknown" is a curated edge whose sign SIGNOR did not record;
# neither is ever turned into + or -.
EFFECTS = {
    "up-regulates": 1, "up-regulates activity": 1, "up-regulates quantity": 1,
    "up-regulates quantity by expression": 1, "up-regulates quantity by stabilization": 1,
    "down-regulates": -1, "down-regulates activity": -1, "down-regulates quantity": -1,
    "down-regulates quantity by destabilization": -1, "down-regulates quantity by repression": -1,
    "form complex": 0, "unknown": None,
}
DIRECT = {"t": True, "f": False, "": None}
UNIPROT = r"(?:[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2})"
# Each (database, type) pair in the Oct2026 release and the id form it uses. 30 ChEBI ids are
# spelled "ChEBI:" and 10 "ChEBI" ids are PubChem substance ids ("SID:"); both are kept as written.
ID_FORMS = {
    ("UNIPROT", "protein"): UNIPROT + r"(?:-(?:PRO_[0-9]{10}|[0-9]+))?",
    ("SIGNOR", "complex"): r"SIGNOR-C[0-9]+", ("SIGNOR", "proteinfamily"): r"SIGNOR-PF[0-9]+",
    ("SIGNOR", "phenotype"): r"SIGNOR-PH[0-9]+", ("SIGNOR", "stimulus"): r"SIGNOR-ST[0-9]+",
    ("SIGNOR", "fusion protein"): r"SIGNOR-FP[0-9]+",
    ("ChEBI", "smallmolecule"): r"(?:CHEBI|ChEBI):[0-9]+|SID:[0-9]+",
    ("ChEBI", "chemical"): r"(?:CHEBI|ChEBI):[0-9]+|SID:[0-9]+",
    ("PUBCHEM", "chemical"): r"CID:[0-9]+", ("PUBCHEM", "smallmolecule"): r"CID:[0-9]+",
    ("RNAcentral", "mirna"): r"URS[0-9A-F]{10}_[0-9]+", ("RNAcentral", "ncrna"): r"URS[0-9A-F]{10}_[0-9]+",
    ("DRUGBANK", "antibody"): r"DB[0-9]{5}",
}
MEMBER = UNIPROT + r"|SIGNOR-(?:C|PF)[0-9]+|CHEBI:[0-9]+"
MIN_COMPLEXES, MIN_FAMILIES = 600, 80      # 692 and 92 on 2026-12-15


class SignorError(Exception):
    """A reply or file that is not what SIGNOR documents. Never read as 'no relations'."""


class Undefined(SignorError):
    """A SIGNOR entity id with no definition in the current (rolling) definition files."""


def _sha256(data):
    return hashlib.sha256(data).hexdigest()


def _get(url, data=None, timeout=120, max_bytes=60_000_000, tries=4):
    """Return (status, content_type, body). Bounded read; retries network errors and 5xx."""
    last = None
    for attempt in range(tries):
        req = urllib.request.Request(url, data=data, headers=UA)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                status, ctype = r.status, r.headers.get("Content-Type", "")
                length = r.headers.get("Content-Length")
                body = r.read(max_bytes + 1)
            if len(body) > max_bytes:
                raise SignorError(f"{url}: reply larger than {max_bytes} bytes")
            if length is not None and int(length) != len(body):
                raise SignorError(f"{url}: short body ({len(body)} of {length} bytes)")
            return status, ctype, body
        except urllib.error.HTTPError as e:
            if e.code < 500:
                raise SignorError(f"{url}: HTTP {e.code}") from None
            last = f"HTTP {e.code}"
        except (urllib.error.URLError, http.client.HTTPException, OSError, SignorError) as e:
            last = str(e)
        time.sleep(2 * (attempt + 1))
    raise SignorError(f"{url}: failed after {tries} tries ({last})")


def sign(effect):
    """+1, -1, 0 (form complex, unsigned) or None (unknown). Raises on an unlisted effect."""
    if effect not in EFFECTS:
        raise SignorError(f"effect not in the pinned vocabulary: {effect!r}")
    return EFFECTS[effect]


def references(field):
    """Split the PMID column. Returns (pmids, other) - other keeps NBK, PMC and 'Other' tokens."""
    toks = [t for t in re.split(r"[|;,\s]+", field.strip()) if t]
    return [t for t in toks if re.fullmatch(r"[0-9]+", t)], [t for t in toks if not re.fullmatch(r"[0-9]+", t)]


def uniprot_parts(acc):
    """'P01189-PRO_0000024969' -> ('P01189', 'PRO_0000024969'); 'P17861-2' -> ('P17861', '2')."""
    m = re.fullmatch("(" + UNIPROT + r")(?:-(PRO_[0-9]{10}|[0-9]+))?", acc, re.ASCII)
    if not m:
        raise SignorError(f"not a UniProt accession: {acc!r}")
    return m.group(1), m.group(2)


def _relations(text, width, header):
    """Parse tab-separated relation rows into dicts with the effect's sign attached."""
    reader = csv.reader(io.StringIO(text, newline=""), delimiter="\t", strict=True)
    if header is not None:
        got = next(reader, None)
        if got != header:
            raise SignorError(f"unexpected header: {got}")
    out, seen = [], set()
    for n, row in enumerate(reader, 2):
        if len(row) != width:
            raise SignorError(f"row {n}: {len(row)} fields, expected {width}")
        if width == 29 and row[28] != "":
            raise SignorError(f"row {n}: unexpected 29th field {row[28]!r}")
        r = dict(zip(HEADER, row[:27]))
        if r["TYPEA"] not in TYPES or r["TYPEB"] not in TYPES:
            raise SignorError(f"row {n}: unknown entity type {r['TYPEA']!r} / {r['TYPEB']!r}")
        if r["DATABASEA"] not in DATABASES or r["DATABASEB"] not in DATABASES:
            raise SignorError(f"row {n}: unknown database {r['DATABASEA']!r} / {r['DATABASEB']!r}")
        for side in "AB":
            form = ID_FORMS.get((r["DATABASE" + side], r["TYPE" + side]))
            if form is None:
                raise SignorError(f"row {n}: type {r['TYPE' + side]!r} with database {r['DATABASE' + side]!r}")
            if not re.fullmatch(form, r["ID" + side], re.ASCII):
                raise SignorError(f"row {n}: id {r['ID' + side]!r} is not a {r['DATABASE' + side]} {r['TYPE' + side]} id")
        if r["DIRECT"] not in DIRECT:
            raise SignorError(f"row {n}: DIRECT is {r['DIRECT']!r}")
        # Four Oct2026 ids end in a non-breaking space and name a different relation from the same
        # id without it. Keep the raw string as the key; never strip it.
        if not re.fullmatch(r"SIGNOR-[0-9]+\xa0?", r["SIGNOR_ID"]):
            raise SignorError(f"row {n}: relation id {r['SIGNOR_ID']!r}")
        if r["SIGNOR_ID"] in seen:
            raise SignorError(f"row {n}: relation {r['SIGNOR_ID']} repeated")
        seen.add(r["SIGNOR_ID"])
        r["sign"] = sign(r["EFFECT"])
        r["direct"] = DIRECT[r["DIRECT"]]
        r["pmids"], r["other_refs"] = references(r["PMID"])
        r["score"] = None
        if width == 29:
            try:
                r["score"] = float(row[27])
            except ValueError:
                raise SignorError(f"row {n}: score {row[27]!r} is not a number") from None
            if not 0 <= r["score"] <= 1:
                raise SignorError(f"row {n}: score {r['score']} outside 0-1")
        out.append(r)
    return out


def _check_release(data, rel=RELEASE):
    if len(data) != rel["size"] or _sha256(data) != rel["sha256"]:
        raise SignorError(f"{rel['name']} release: {len(data)} bytes, sha256 {_sha256(data)[:12]}"
                          f" - not the pinned file (a corrupt download, or SIGNOR replaced it)")


def download_release(dest_dir="signor_data"):
    """Fetch the pinned release into dest_dir, verified, with a sidecar. Reuses a verified copy."""
    os.makedirs(dest_dir, exist_ok=True)
    path = os.path.join(dest_dir, f"SIGNOR_{RELEASE['name']}_release.txt")
    if os.path.exists(path):
        with open(path, "rb") as fh:
            data = fh.read()
        try:
            _check_release(data)
        except SignorError:
            data = None                # corrupt cache: fetch again; the file is replaced only after verifying
        if data is not None:
            _write_sidecar(path, data)
            return path
    status, ctype, data = _get(RELEASE["url"])
    if status != 200 or not ctype.startswith("text/plain"):
        raise SignorError(f"release: HTTP {status}, {ctype}")
    _check_release(data)
    _relations(data.decode("utf-8"), 27, HEADER)          # full structural parse before it is kept
    fd, tmp = tempfile.mkstemp(dir=dest_dir, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(data)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    _write_sidecar(path, data, fetched=True)
    return path


def _write_sidecar(path, data, fetched=False):
    """(Re)write path.json from the verified bytes when it is missing, unreadable or different."""
    want = {"url": RELEASE["url"], "release": RELEASE["name"], "size": len(data), "sha256": _sha256(data)}
    try:
        with open(path + ".json") as fh:
            have = json.load(fh)
        if not fetched and all(have.get(k) == v for k, v in want.items()):
            return
    except (OSError, ValueError):
        pass
    want["checked"] = time.strftime("%Y-%m-%d")
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", prefix=".part-")
    try:
        with os.fdopen(fd, "w") as fh:
            json.dump(want, fh, indent=1)
        os.replace(tmp, path + ".json")
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def read_release(path, rel=RELEASE):
    """Verify and parse the pinned release from the same bytes. Returns a list of relation dicts."""
    with open(path, "rb") as fh:
        data = fh.read()
    _check_release(data, rel)
    rels = _relations(data.decode("utf-8"), 27, HEADER)
    if len(rels) != rel["rows"]:
        raise SignorError(f"{len(rels)} relations, pinned {rel['rows']}")
    return rels


def canonical(entity):
    """The id as compared by edges(): SIGNOR writes some ChEBI ids as 'ChEBI:'; both read as 'CHEBI:'."""
    return "CHEBI:" + entity[6:] if entity[:6].upper() == "CHEBI:" else entity


def edges(rels, entity, role="either"):
    """Relations where entity is the source, the target, or either (exact ids; ChEBI case-folded)."""
    if role not in ("source", "target", "either"):
        raise ValueError(role)
    e = canonical(entity)
    return [r for r in rels
            if (role != "target" and canonical(r["IDA"]) == e) or (role != "source" and canonical(r["IDB"]) == e)]


def live(entity):
    """Current curation for one entity from getData.php (rolling, not pinned).

    Returns [] only for the exact 'No result found.' reply, which SIGNOR sends both for an id it
    does not know and for one with no relations - it cannot tell you which. The reply is chunked
    and carries no row count, so a connection cut mid-stream raises, but a reply the server
    itself cut short cannot be detected: use the pinned release for a definitive absence.
    """
    if not re.fullmatch(r"[A-Za-z0-9:_\-.]+", entity, re.ASCII):
        raise SignorError(f"not a SIGNOR entity id: {entity!r}")
    status, ctype, body = _get(f"{BASE}/getData.php?id={entity}")
    text = body.decode("utf-8")
    if status != 200 or not ctype.startswith("text/plain"):
        raise SignorError(f"getData: HTTP {status}, {ctype}")
    if text == "No result found.\n" or text == "No result found.":
        return []
    if not text.endswith("\n"):          # an error page fails the width check below
        raise SignorError(f"getData: not a relation table: {text[:120]!r}")
    rels = _relations(text, 29, None)
    stray = [r["SIGNOR_ID"] for r in rels if entity not in (r["IDA"], r["IDB"])]
    if stray:
        raise SignorError(f"getData for {entity}: relations not involving it: {stray[:3]}")
    return rels


def definitions():
    """Current complex and protein-family members (rolling; fingerprinted, not pinned)."""
    status, ctype, body = _get(f"{BASE}/API/getComplexData.php")
    lines = body.decode("utf-8").split("\n")
    if status != 200 or lines[0] != "SIGNOR_ID\tCOMPLEX_NAME\tMEMBERS\tCOMPLEX_PORTAL_ID\tDESCRIPTION" or lines[-1] != "":
        raise SignorError(f"complexes: unexpected reply {body[:80]!r}")
    out = {"complexes_sha256": _sha256(body)}
    defs = {}
    for n, line in enumerate(lines[1:-1], 2):
        f = (line.split("\t") + ["", ""])[:5]
        if not (3 <= len(line.split("\t")) <= 5) or not re.fullmatch(r"SIGNOR-C[0-9]+", f[0]) or not f[2]:
            raise SignorError(f"complexes line {n}: {line[:80]!r}")
        if f[0] in defs:
            raise SignorError(f"complexes: {f[0]} repeated")
        mem = [m.strip() for m in f[2].split(";")]
        if not all(re.fullmatch(MEMBER, m, re.ASCII) for m in mem):
            raise SignorError(f"complexes line {n}: members {f[2]!r}")
        defs[f[0]] = {"name": f[1], "members": mem, "complex_portal": f[3] or None}
    if len(defs) < MIN_COMPLEXES:
        raise SignorError(f"complexes: {len(defs)} defined, expected at least {MIN_COMPLEXES}")
    status, ctype, body = _get(f"{BASE}/download_complexes.php", data=b"submit=Download+protein+family+data")
    rows = list(csv.reader(io.StringIO(body.decode("utf-8"), newline=""), delimiter=";", strict=True))
    if status != 200 or not rows or rows[0] != ["SIGNOR ID", "PROT. FAMILY NAME", "LIST OF ENTITIES"]:
        raise SignorError(f"families: unexpected reply {body[:80]!r}")
    out["families_sha256"] = _sha256(body)
    for n, row in enumerate(rows[1:], 2):
        if len(row) != 3 or not re.fullmatch(r"SIGNOR-PF[0-9]+", row[0]) or not row[2].strip():
            raise SignorError(f"families row {n}: {row}")
        if row[0] in defs:
            raise SignorError(f"families: {row[0]} repeated")
        mem = [m.strip() for m in row[2].split(",")]
        if not all(re.fullmatch(MEMBER, m, re.ASCII) for m in mem):
            raise SignorError(f"families row {n}: members {row[2]!r}")
        defs[row[0]] = {"name": row[1], "members": mem, "complex_portal": None}
    if sum(k.startswith("SIGNOR-PF") for k in defs) < MIN_FAMILIES:
        raise SignorError(f"families: fewer than {MIN_FAMILIES} defined")
    out["entities"] = defs
    return out


def members(entity, defs):
    """Members of a SIGNOR complex or family.

    Raises Undefined when this catalogue download lacks the id. SIGNOR publishes no count or
    checksum for these files, so the minimum counts in definitions() only catch gross truncation.
    """
    if entity not in defs["entities"]:
        raise Undefined(f"{entity} is not in the current complex/family definitions "
                        f"(they are rolling; the pinned release may name entities since retired)")
    return defs["entities"][entity]["members"]
PY
cat > tryit.py <<'PY'
import io, json, os, shutil, sys
import signor as s


def check(cond, msg):
    if not cond:
        sys.exit("FAIL: " + msg)
    print("ok  ", msg)


def raises(exc, fn, msg, text):
    """Pass only if fn raises exc with text in its message; any other outcome is a failure."""
    try:
        fn()
    except Exception as e:
        if isinstance(e, exc) and text in str(e):
            print("ok  ", msg)
            return
        sys.exit(f"FAIL: {msg} (got {type(e).__name__}: {e})")
    sys.exit("FAIL: " + msg + " (no " + exc.__name__ + ")")


# --- live: the pinned release -------------------------------------------------------------
path = s.download_release("data")
rels = s.read_release(path)
check(len(rels) == 43727, "Oct2026 release verified by sha256 and parsed to 43,727 relations")
ids = [r["SIGNOR_ID"] for r in rels]
check(len(set(ids)) == len(ids), "raw relation ids are unique")
check(len({i.strip() for i in ids}) == len(ids) - 4, "four ids differ from another only by a trailing NBSP")
by = {r["SIGNOR_ID"]: r for r in rels}
r = by["SIGNOR-245416"]
check((r["IDA"], r["TYPEA"], r["DATABASEA"], r["IDB"], r["TYPEB"]) == ("P31749", "protein", "UNIPROT", "P49841", "protein"),
      "SIGNOR-245416 runs AKT1 (P31749) -> GSK3B (P49841)")
check((r["EFFECT"], r["sign"], r["MECHANISM"], r["RESIDUE"], r["TAX_ID"], r["direct"], r["pmids"])
      == ("down-regulates activity", -1, "phosphorylation", "Ser9", "9606", True, ["23552696"]),
      "SIGNOR-245416: down-regulates activity by phosphorylation at Ser9, human, direct, PMID 23552696")
c = by["SIGNOR-252600"]
check((c["IDA"], c["TYPEA"], c["DATABASEA"], c["IDB"], c["sign"], c["RESIDUE"]) == ("SIGNOR-C2", "complex", "SIGNOR", "P31749", 1, "Ser473"),
      "SIGNOR-252600: the mTORC2 complex up-regulates AKT1 at Ser473 (a complex edge, not a protein edge)")
check(by["SIGNOR-277414"]["RESIDUE"] == "Ser301" and by["SIGNOR-277414\xa0"]["RESIDUE"] == "Ser310",
      "SIGNOR-277414 and SIGNOR-277414+NBSP are different relations (Ser301, Ser310)")
check(len(s.edges(rels, "P31749")) == 456, "AKT1 is in 456 relations")
check(len(s.edges(rels, "CHEBI:17066")) == len(s.edges(rels, "ChEBI:17066")) == 4,
      "CHEBI:17066 finds its 4 relations, which SIGNOR files under 'ChEBI:17066'")
check({r["SIGNOR_ID"] for r in s.edges(rels, "P31749", "source")} & {r["SIGNOR_ID"] for r in s.edges(rels, "P31749", "target")}
      == {"SIGNOR-276054", "SIGNOR-276055"}, "AKT1's two self-loops count on both sides")
signs = {}
for r in rels:
    signs[r["sign"]] = signs.get(r["sign"], 0) + 1
check(signs == {1: 25267, -1: 14508, 0: 2869, None: 1083}, "signs: 25267 +, 14508 -, 2869 form complex, 1083 unknown")
check(s.uniprot_parts("P01189-PRO_0000024969") == ("P01189", "PRO_0000024969") and s.uniprot_parts("P17861-2") == ("P17861", "2"),
      "UniProt chain and isoform suffixes are split, not dropped")
raises(s.SignorError, lambda: s.uniprot_parts("ABCDEF"), "a string that is not a UniProt accession raises", "not a UniProt accession")
pinned_akt1 = {r["SIGNOR_ID"] for r in s.edges(rels, "P31749")}

# --- live: definitions and the API ----------------------------------------------------------
defs = s.definitions()
check({"P42345", "Q6R327"} <= set(s.members("SIGNOR-C2", defs)), "mTORC2 (SIGNOR-C2) contains MTOR and RICTOR")
check(set(s.members("SIGNOR-PF1", defs)) == {"P27361", "P28482"}, "ERK1/2 (SIGNOR-PF1) is MAPK3 and MAPK1")
now = s.live("P31749")
check(pinned_akt1 <= {r["SIGNOR_ID"] for r in now}, "live AKT1 still has every one of the release's 456 AKT1 relation ids")
check(all(isinstance(r["score"], float) and 0 <= r["score"] <= 1 for r in now), "every live score is a number from 0 to 1")
check(s.live("Q9ZZZ9") == [], "live: 'No result found.' for an id with no relations is []")

# --- stubbed failures -----------------------------------------------------------------------
H = "\t".join(s.HEADER) + "\n"
good = ["AKT1", "protein", "P31749", "UNIPROT", "GSK3B", "protein", "P49841", "UNIPROT",
        "down-regulates activity", "phosphorylation", "Ser9", "", "9606", "", "", "", "", "", "", "", "",
        "23552696", "t", "", "x", "s", "SIGNOR-1"]


def row(**kw):
    f = list(good)
    for k, v in kw.items():
        f[s.HEADER.index(k)] = v
    return "\t".join(f) + "\n"


check(len(s._relations(H + row(), 27, s.HEADER)) == 1, "stub: one well-formed row parses")
raises(s.SignorError, lambda: s._relations(H.replace("EFFECT", "EFFECTS") + row(), 27, s.HEADER), "stub: a changed header raises", "unexpected header")
raises(s.SignorError, lambda: s._relations(H + row().replace("\tSIGNOR-1", ""), 27, s.HEADER), "stub: a short row raises", "26 fields, expected 27")
raises(s.SignorError, lambda: s._relations(H + row(EFFECT="up-regulates strongly"), 27, s.HEADER), "stub: an unlisted effect raises", "not in the pinned vocabulary")
raises(s.SignorError, lambda: s._relations(H + row(TYPEB="organelle"), 27, s.HEADER), "stub: an unknown entity type raises", "unknown entity type")
raises(s.SignorError, lambda: s._relations(H + row(DATABASEB="ENSEMBL"), 27, s.HEADER), "stub: an unknown id database raises", "unknown database")
raises(s.SignorError, lambda: s._relations(H + row(DIRECT="yes"), 27, s.HEADER), "stub: a DIRECT value other than t/f/empty raises", "DIRECT is")
raises(s.SignorError, lambda: s._relations(H + row() + row(), 27, s.HEADER), "stub: a repeated relation id raises", "repeated")
raises(s.SignorError, lambda: s._relations(H + row(SIGNOR_ID="SIGNOR-1 "), 27, s.HEADER), "stub: a malformed relation id raises", "relation id")
raises(s.SignorError, lambda: s._relations(H + row(IDB=""), 27, s.HEADER), "stub: an empty entity id raises", "is not a UNIPROT protein id")
raises(s.SignorError, lambda: s._relations(H + row(IDA="SIGNOR-C2"), 27, s.HEADER), "stub: a SIGNOR id tagged as a UniProt protein raises", "is not a UNIPROT protein id")
raises(s.SignorError, lambda: s._relations(H + row(IDB="CHEBI:abc", TYPEB="chemical", DATABASEB="ChEBI"), 27, s.HEADER), "stub: a malformed ChEBI id raises", "is not a ChEBI chemical id")
raises(s.SignorError, lambda: s._relations(H + row(TYPEA="complex"), 27, s.HEADER), "stub: a type that doesn't belong to its database raises", "with database")
with open("one.txt", "w", newline="") as fh:
    fh.write(H + row())
blob1 = open("one.txt", "rb").read()
import hashlib
fake = {"name": "fixture", "size": len(blob1), "sha256": hashlib.sha256(blob1).hexdigest(), "rows": 2}
raises(s.SignorError, lambda: s.read_release("one.txt", fake), "stub: a verified file with the wrong row count raises", "1 relations, pinned 2")
check(s.sign("form complex") == 0 and s.sign("unknown") is None and s.sign("up-regulates quantity by expression") == 1,
      "form complex is 0, unknown is None, never + or -")

real = s._get


def serve(status, ctype, body):
    s._get = lambda url, data=None, **k: (status, ctype, body.encode() if isinstance(body, str) else body)


try:
    live_row = "\t".join(good[:26] + ["SIGNOR-1", "0.5", ""]) + "\n"
    serve(200, "text/plain;charset=UTF-8", "No result found.")
    check(s.live("P31749") == [], "stub: the exact 'No result found.' reply is []")
    serve(200, "text/plain;charset=UTF-8", "<br />\n<b>Fatal error</b>:  Uncaught TypeError\n")
    raises(s.SignorError, lambda: s.live("P31749"), "stub: a PHP error page sent as 200 raises", "fields, expected 29")
    serve(200, "text/html; charset=UTF-8", live_row)
    raises(s.SignorError, lambda: s.live("P31749"), "stub: an HTML content type raises", "getData: HTTP 200, text/html")
    serve(200, "text/plain;charset=UTF-8", live_row)
    check(len(s.live("P31749")) == 1, "stub: a well-formed live row parses")
    raises(s.SignorError, lambda: s.live("P04637"), "stub: a live row not involving the requested id raises", "relations not involving it")
    serve(200, "text/plain;charset=UTF-8", "\t".join(good[:26] + ["SIGNOR-1", "0.5"]) + "\n")
    raises(s.SignorError, lambda: s.live("P31749"), "stub: a live row of the wrong width raises", "28 fields, expected 29")
    serve(200, "text/plain;charset=UTF-8", "\t".join(good[:26] + ["SIGNOR-1", "0.5", "extra"]) + "\n")
    raises(s.SignorError, lambda: s.live("P31749"), "stub: a non-empty 29th live field raises", "unexpected 29th field")
    serve(200, "text/plain;charset=UTF-8", live_row.replace("0.5", "garbage"))
    raises(s.SignorError, lambda: s.live("P31749"), "stub: a live score that is not a number raises", "is not a number")
    serve(200, "text/plain;charset=UTF-8", live_row.replace("0.5", "1.5"))
    raises(s.SignorError, lambda: s.live("P31749"), "stub: a live score above 1 raises", "outside 0-1")
    raises(s.SignorError, lambda: s.live("P31749&organism=1"), "an id carrying query text is refused before any request", "not a SIGNOR entity id")
    serve(200, "text/plain;charset=UTF-8", live_row.rstrip("\n"))
    raises(s.SignorError, lambda: s.live("P31749"), "stub: a live reply cut before its final newline raises", "not a relation table")
    fam = '"SIGNOR ID";"PROT. FAMILY NAME";"LIST OF ENTITIES"\nSIGNOR-PF1;ERK1/2;"P27361,  P28482"\n'
    s._get = lambda url, data=None, **k: (200, "text/plain", ("SIGNOR_ID\tNAME\tMEMBERS\nSIGNOR-C1\tNFY\tP23511\n" if "Complex" in url else fam).encode())
    raises(s.SignorError, s.definitions, "stub: a complex file with a changed header raises", "complexes: unexpected reply")
    raises(s.Undefined, lambda: s.members("SIGNOR-C653", {"entities": {}}), "stub: an undefined complex raises Undefined", "not in the current")
    cxh = "SIGNOR_ID\tCOMPLEX_NAME\tMEMBERS\tCOMPLEX_PORTAL_ID\tDESCRIPTION\n"
    many = cxh + "".join(f"SIGNOR-C{i}\tX\tP31749;P49841\n" for i in range(1, 701))
    famh = '"SIGNOR ID";"PROT. FAMILY NAME";"LIST OF ENTITIES"\n'
    def two(cx, fm):
        s._get = lambda url, data=None, **k: (200, "text/plain", (cx if "Complex" in url else fm).encode())
    two(cxh, fam)
    raises(s.SignorError, s.definitions, "stub: a header-only complex file raises (never an empty catalogue)", "complexes: 0 defined")
    two(many, famh)
    raises(s.SignorError, s.definitions, "stub: a header-only family file raises", "families: fewer than")
    two(cxh + "SIGNOR-C1\tNFY\t;\n", fam)
    raises(s.SignorError, s.definitions, "stub: a complex with empty member ids raises", "members")
    two(many, famh + 'SIGNOR-PF1;ERK1/2;","\n')
    raises(s.SignorError, s.definitions, "stub: a family with empty member ids raises", "members")

    # downloads: a corrupt cache is replaced only by a verified copy
    os.makedirs("cache", exist_ok=True)
    cpath = os.path.join("cache", "SIGNOR_Oct2026_release.txt")
    blob = open(path, "rb").read()
    i = blob.index(b"We discovered")            # an evidence sentence: same size, still parses
    corrupt, other = blob[:i] + b"we" + blob[i + 2:], blob[:i] + b"WE" + blob[i + 2:]
    with open(cpath, "wb") as fh:
        fh.write(corrupt)
    raises(s.SignorError, lambda: s.read_release(cpath), "stub: read_release refuses a same-size edit that still parses", "not the pinned file")
    serve(200, "text/plain", other)
    raises(s.SignorError, lambda: s.download_release("cache"), "stub: a same-size download with the wrong sha256 raises", "not the pinned file")
    check(open(cpath, "rb").read() == corrupt and not [f for f in os.listdir("cache") if f.startswith(".part")],
          "stub: a rejected download leaves the cache untouched and no temp files")
    serve(200, "text/plain", blob)
    check(s.download_release("cache") == cpath and open(cpath, "rb").read() == blob, "stub: a corrupt cache is replaced by a verified download")
    # a verified cache with no sidecar gets one, without fetching again
    os.makedirs("side", exist_ok=True)
    shutil.copy(path, os.path.join("side", os.path.basename(path)))
    def no_fetch(*a, **k):
        raise RuntimeError("fetched")
    s._get = no_fetch
    sp = s.download_release("side") + ".json"
    check(os.path.exists(sp) and json.load(open(sp))["sha256"] == s.RELEASE["sha256"],
          "stub: a verified cache with no sidecar gets its sidecar rebuilt, with no download")
finally:
    s._get = real


class Fake(io.BytesIO):
    status = 200
    headers = {"Content-Type": "text/plain", "Content-Length": "100"}

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


import urllib.request
real_open = urllib.request.urlopen
urllib.request.urlopen = lambda req, timeout=None: Fake(b"x" * 50)
try:
    raises(s.SignorError, lambda: s._get("https://signor.uniroma2.it/x", tries=1), "stub: a short body (50 of 100 bytes) raises", "short body")
finally:
    urllib.request.urlopen = real_open
shutil.rmtree("cache"); shutil.rmtree("side"); os.remove("one.txt")
print("all checks passed")
PY
python3 tryit.py
```

The last line printed is `all checks passed`. Deleting any one of the helper's 31 checks (the
header, field counts, vocabularies, id forms by database and type, the pins and row count, the
sidecar, ChEBI case folding, the live-reply and score checks, the definition header, members and minimum counts,
`Undefined` and the short-body check) makes Try it fail at an assertion naming that check, not
by crashing; this was tested on 2026-12-15.

## Sources

- SIGNOR 4.0: Lo Surdo P et al. Nucleic Acids Res 2026 (online November 2025), doi:10.1093/nar/gkaf1237 (PMID 41243950).
- SIGNOR 3.0: Lo Surdo P et al. Nucleic Acids Res 2023, doi:10.1093/nar/gkac883 (PMID 36243968).
- SIGNOR 2.0: Licata L et al. Nucleic Acids Res 2020, doi:10.1093/nar/gkz949 (PMID 31665520).
- Downloads and releases: https://signor.uniroma2.it/downloads.php
- APIs: https://signor.uniroma2.it/APIs.php
- User guide (edge symbols, path signs): https://signor.uniroma2.it/user_guide/
