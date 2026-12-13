---
name: lipid-maps
description: Look up lipids in the LIPID MAPS Structure Database (CC BY 4.0) — LM_IDs, the lipid classification, curated structures, shorthand names and m/z search — via the free REST service or bulk tables
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, lipids, lipidomics, metabolites, mass-spectrometry]
covers: [lipid maps, lmsd, lm_id, lipid classification, lipid category, fatty acyls, glycerolipids, glycerophospholipids, sphingolipids, sterol lipids, prenol lipids, saccharolipids, polyketides, lipid shorthand, lipid nomenclature, sum composition, molecular species, precursor ion search, m/z search, lipid annotation, exact mass, inchikey, pubchem cid, chebi, hmdb, kegg, lipidomics, lipid structure, phosphatidylcholine, retired identifiers]
papers: [PMID:15722563, PMID:19098281, PMID:33037133, PMID:17098933, PMID:37855672]
access: [open]
datasets: [https://lipidmaps.org/rest/compound/lm_id/LMFA01010001/all, "https://lipidmaps.org/rest/compound/pubchem_cid/985/pubchem_cid,lm_id", "https://lipidmaps.org/rest/compound/abbrev_chains/PC(16:0_18:1)/lm_id,abbrev_chains", "https://lipidmaps.org/rest/compound/abbrev_chains/PC(16:0/18:1)/lm_id,abbrev_chains", "https://lipidmaps.org/rest/compound/abbrev/PC%2034:1/lm_id,abbrev", https://lipidmaps.org/rest/compound/lm_id/LMGL07010010/all, https://lipidmaps.org/download/files/lipidmaps_ids_cc0.tsv, https://lipidmaps.org/rest/compound/lm_id/LMST/all/download]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: LIPID MAPS REST service and LMSD exports of 2026-12-13 (CC0 ID table updated 2026-11-30) / Python 3.14.6 standard library / macOS
  executed: 5
  unverified: 0
---

# LIPID MAPS — lipid structures, classes and names

The LIPID MAPS Structure Database (LMSD) is the curated reference for lipid structures: about
50,600 entries, each with a stable **LM_ID**, a place in the LIPID MAPS classification, a
structure (SMILES, InChI, InChIKey, molfile), its exact mass and formula, a shorthand name, and
cross-references to PubChem, ChEBI, HMDB, KEGG and LipidBank. Every LIPID MAPS database is
licensed **CC BY 4.0**; the plain ID table is **CC0**. The REST service and the bulk files
answered without an account on 2026-12-13.

What LIPID MAPS adds next to the registry's neighbours:

- **The LM_ID and its classification.** An LM_ID encodes the hierarchy: `LMFA01010001` is
  category Fatty Acyls (`FA`), main class Fatty Acids and Conjugates (`FA01`), sub class
  Straight chain fatty acids (`FA0101`); some entries carry a fourth level. `chebi-rhea` gives
  the ChEBI view of the same molecules and their reactions; `pubchem` the general chemical record.
- **Shorthand names at two levels.** LIPID MAPS names a lipid by its sum composition
  (`PC 34:1`, the level an MS1 measurement supports) and by its chains (`PC 16:0_18:1`, which
  needs MS/MS). The REST service searches them under two different input names, and using the
  wrong one returns an empty answer, not an error. See below.
- **Precursor-ion (m/z) search** against computed lipid masses, by adduct.
- **Curated lipid structures**, including classes that general chemical databases hold poorly.

For finding lipidomics studies and their data use `metabolights` or `metabolomics-workbench`;
for matching measured MS/MS spectra use `matchms`; for lipids inside genome-scale metabolic
models use `vmh`.

## Terms of use

LIPID MAPS' terms of use (https://lipidmaps.org/terms-of-use) license all LIPID MAPS databases
under **CC BY 4.0**: reuse is open, commercial use included, with attribution (the How to Link &
Cite page gives the form). On the download page the LMSD SDF and RDF exports are marked
CC BY 4.0 and `lipidmaps_ids_cc0.tsv` CC0. The site offers a free account and a personal
download token that can be sent with REST requests; the token only associates requests with an
account. Nothing here needs one, and a token should never go into a shared script.

## The data model

| field | meaning |
|---|---|
| `lm_id` | LMSD identifier: `LM`, a two-letter category, then main class and sub class digits and an alphanumeric serial (`LMFA01010001`, `LMSP0601GH00`) |
| `core`, `main_class`, `sub_class` | classification levels, each written `Name [CODE]`; the download table adds `class_level4` |
| `name`, `sys_name`, `synonyms` | common name, systematic name, `; `-separated synonyms |
| `abbrev` | sum-composition shorthand, e.g. `PC 34:1`, `FA 16:0` |
| `abbrev_chains` | chain-level shorthand, e.g. `PC 16:0_18:1` (`_`: chain positions unknown) |
| `exactmass`, `formula`, `smiles`, `inchi`, `inchi_key` | structure; numbers come back as strings. A few records have none of these (e.g. the class-level entry `LMST01020000`): REST leaves the fields out, the table leaves them blank, and the code below gives `None` |
| `pubchem_cid`, `chebi_id`, `hmdb_id`, `kegg_id`, `lipidbank_id` | cross-references, absent when there is none |

Two behaviours of the REST service matter for code:

- **The shape depends on the number of hits.** One hit is a bare object; several are an object
  keyed `Row1`, `Row2`, …; none is `[]`. Fields with no value are left out, not sent empty.
- **`[]` covers both "never issued" and "retired".** 970 LM_IDs have been retired and merged
  into current ones; the CC0 ID table maps them (see Get the files; one more row maps a current
  id to itself and is dropped). A retired id gives `[]` from the REST service, so check the ID
  table before concluding a lipid is not in LMSD.
- **A `/` in a shorthand name goes into the URL as it is.** The service reads
  `abbrev_chains/PC(16:0/18:1)/…` as one name, and answers an encoded slash (`%2F`) with an
  HTML 404. `PC(16:0/18:1)` (positions known) matches entries recorded as `PC 16:0_18:1`.

`compound()` checks identity where it can: an LM_ID lookup must return that LM_ID; formula,
PubChem CID and InChIKey lookups records carrying that value; a sum-composition `abbrev` lookup
records with that `abbrev`; and an `abbrev_chains` lookup records with that chain composition (`PC(16:0_18:1)` and `PC 16:0_18:1` are the same
name; `/` matches `_`). Shorthand is case-sensitive: `pc 16:0_18:1` finds nothing. A structure-
level name given to `abbrev` (e.g. `PC(16:0/20:4(5Z,8Z,11Z,14Z))`) returns the entry it
describes with its sum-composition `abbrev` (`PC 36:4`), so there only the echoed input is
checked. Duplicate LM_IDs in one answer are refused.

## Look up lipids

Write the helper once (Python standard library only):

```bash
cat > lipidmaps.py <<'PYEOF'
"""LIPID MAPS REST client: one request function, a few lookups. Standard library only."""
import http.client, json, re, socket, time, urllib.error, urllib.parse, urllib.request

REST = "https://lipidmaps.org/rest"
UA = {"User-Agent": "heurekaskills-lipid-maps/1.0 (python urllib)"}


class NotFound(Exception):
    """LIPID MAPS answered with its documented empty result ([]): no record for this query."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated body, or a body that is not the expected shape."""


def fetch(url, tries=3, raw=False):
    """Return the body of a complete 200 response (bytes if raw, else strict UTF-8 text).
    Retries timeouts, 5xx and short bodies; anything else raises RequestFailed."""
    last = None
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                if r.status != 200:                          # e.g. 206: a partial body is not an answer
                    raise RequestFailed(f"HTTP {r.status} for {url}")
                body, size = r.read(), r.headers.get("Content-Length")
                if size is not None and int(size) != len(body):
                    raise http.client.IncompleteRead(body, int(size) - len(body))
                return body if raw else body.decode("utf-8")
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")[:200]
            if e.code < 500:
                raise RequestFailed(f"HTTP {e.code} for {url}: {body.strip()}")
            last = f"HTTP {e.code}"
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError, UnicodeDecodeError) as e:
            last = f"{type(e).__name__}: {e}"
        time.sleep(2 * (attempt + 1))
    raise RequestFailed(f"{url}: {last}")


def shorthand(name):
    """'PC(34:1)' and 'PC 34:1' are the same name: drop the outer brackets, collapse spaces."""
    m = re.fullmatch(r"\s*([A-Za-z][\w-]*)\s*\((.*)\)\s*", name)
    s = f"{m.group(1)} {m.group(2)}" if m else name
    return " ".join(s.split())


SAME = ("abbrev", "abbrev_chains", "formula", "pubchem_cid", "inchi_key")   # items the record repeats


def compound(item, value, output="all"):
    """Records for /compound/<item>/<value>/<output> as a list of dicts.

    One record comes back as a bare object, several as {"Row1": {...}, "Row2": ...}, none as [].
    [] raises NotFound; any other shape raises RequestFailed. Every record must echo the input
    and carry an lm_id, and for lm_id and same-level shorthand lookups it must be the thing asked
    for (see the text). The value goes into the path unencoded except for spaces: the service
    reads a '/' inside a shorthand name as part of the name, and rejects an encoded one (%2F).
    """
    want = [] if output == "all" else output.split(",")
    for f in ("lm_id",) + ((item,) if item in SAME else ()):        # ask for what identity is checked on
        if output != "all" and f not in want:
            want.insert(0, f)
    path = "/compound/%s/%s/%s" % (item, urllib.parse.quote(str(value), safe="():;_/,+-"),
                                   output if output == "all" else ",".join(want))
    text = fetch(REST + path)
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        raise RequestFailed(f"not JSON for {path}: {text[:80]!r}")
    if data == []:
        raise NotFound(f"no LMSD record for {item}={value}")
    if isinstance(data, dict) and data and all(re.fullmatch(r"Row\d+", k) for k in data):
        rows = [data[k] for k in sorted(data, key=lambda k: int(k[3:]))]
    elif isinstance(data, dict) and "input" in data:
        rows = [data]
    else:
        raise RequestFailed(f"unexpected shape for {path}: {text[:80]!r}")
    for r in rows:
        if not isinstance(r, dict) or not r.get("lm_id") or str(r.get("input")) != str(value):
            raise RequestFailed(f"malformed record for {path}: {str(r)[:80]}")
    ids = [r["lm_id"] for r in rows]
    if len(set(ids)) != len(ids):
        raise RequestFailed(f"duplicate LM_IDs for {path}: {ids}")
    asked = shorthand(str(value))
    if item == "lm_id":
        check = lambda r: r["lm_id"] == str(value).strip().upper()
    elif item == "abbrev" and not re.search(r"[_/]", asked):          # a sum-composition name
        check = lambda r: shorthand(r.get("abbrev") or "") == asked
    elif item in ("formula", "pubchem_cid", "inchi_key"):
        check = lambda r: str(r.get(item) or "") == str(value).strip()
    elif item == "abbrev_chains":                    # '/' (positions known) matches '_' (unknown)
        check = lambda r: shorthand(r.get("abbrev_chains") or "").replace("/", "_") == asked.replace("/", "_")
    else:
        return rows
    bad = [r["lm_id"] for r in rows if not check(r)]
    if bad:
        raise RequestFailed(f"{item}={value} returned records that are not it: {bad}")
    return rows


def by_lm_id(lm_id):
    """The one LMSD record for an LM_ID. NotFound covers both never-issued and retired ids."""
    rows = compound("lm_id", lm_id)
    if len(rows) != 1:
        raise RequestFailed(f"asked for {lm_id}, got {[r['lm_id'] for r in rows]}")
    return rows[0]


def classification(rec):
    """Category, main class, sub class (and level 4 when present) as (name, code) pairs."""
    out = []
    for key in ("core", "main_class", "sub_class", "class_level4"):
        v = rec.get(key)
        if v:
            m = re.fullmatch(r"(.*\S)\s*\[(\w+)\]", v)
            out.append((m.group(1), m.group(2)) if m else (v, None))
    return out


def retired_map(id_rows):
    """{retired LM_ID: current LM_ID} from the CC0 ID table. Self-mappings are dropped;
    a retired id pointing at two different current ids raises, rather than the last row winning."""
    out, conflicts = {}, {}
    for r in id_rows:
        old, new = r["obsolete_id"], r["lm_id"]
        if not old or old == new:
            continue
        if out.setdefault(old, new) != new:
            conflicts.setdefault(old, {out[old]}).add(new)
    if conflicts:
        raise RequestFailed(f"retired ids with more than one current id: {conflicts}")
    return out


ION_TYPES = {"M+H", "M+2H", "M+3H", "M+4H", "M+NH4", "M+Ag", "M+Na", "M+2Na", "M+K", "M+2K", "M+Li",
             "M+2Li", "M-H", "M-CH3", "M-2H", "M-3H", "M-4H", "M.Cl", "M.OAc", "Neutral"}  # from the REST page
MZ_HEADER = ["Input m/z", "Matched m/z", "Delta", "Name", "Formula", "Ion"]


def ion_label(ion):
    """How the result table writes an ion type: 'M.Cl' -> '[M+Cl]-', 'M-2H' -> '[M-2H]2-'."""
    if ion == "Neutral":
        return re.compile(r"Neutral")
    return re.compile(r"\[" + re.escape(ion.replace(".", "+")) + r"\]\d*[+-]")


def moverz(mz, ion, tol, db="LIPIDS"):
    """Precursor-ion search. Returns a list of dicts, possibly empty (a complete table with no rows).

    The service answers with an HTML <pre> table. A body without the closing </pre> or the header
    is a failure, never 'no match'; every row must be the asked-for ion within tolerance.
    """
    if ion not in ION_TYPES:
        raise ValueError(f"ion {ion!r} is not one the service accepts: {sorted(ION_TYPES)}")
    path = "/moverz/%s/%s/%s/%s/txt" % (db, mz, ion, tol)
    text = fetch(REST + path)
    m = re.search(r"<pre>(.*)</pre>", text, re.S)
    lines = [ln for ln in (m.group(1) if m else "").splitlines() if ln.strip()]
    if not lines or [c.strip() for c in lines[0].split("\t")][:6] != MZ_HEADER:
        raise RequestFailed(f"no complete result table for {path}: {text[:80]!r}")
    label, rows = ion_label(ion), []
    for ln in lines[1:]:
        cells = [c.strip() for c in ln.split("\t")]
        try:
            row = {"input_mz": float(cells[0]), "matched_mz": float(cells[1]), "delta": float(cells[2]),
                   "name": cells[3], "formula": cells[4], "ion": cells[5]}
        except (ValueError, IndexError):
            raise RequestFailed(f"unreadable row for {path}: {ln!r}")
        # written as 'not (all good)', so a NaN, which fails every comparison, is rejected
        if not (row["input_mz"] == float(mz) and label.fullmatch(row["ion"])
                and abs(row["matched_mz"] - float(mz)) <= float(tol) + 1e-6
                and abs(abs(row["matched_mz"] - float(mz)) - abs(row["delta"])) <= 1e-3):
            raise RequestFailed(f"row does not answer {mz} {ion} +/-{tol}: {ln!r}")
        rows.append(row)
    return rows
PYEOF
python3 -c "import lipidmaps; print('lipidmaps.py ready')"
```

Look up by LM_ID, by another identifier, by formula and by shorthand name:

```python
import lipidmaps as lm

r = lm.by_lm_id("LMFA01010001")
print(r["name"], r["formula"], r["exactmass"], r.get("chebi_id"))
print(" > ".join(f"{n} [{c}]" for n, c in lm.classification(r)))

print([x["lm_id"] for x in lm.compound("pubchem_cid", 985, "lm_id")])
print([x["lm_id"] for x in lm.compound("inchi_key", "IPCSVZSSVZVIGE-UHFFFAOYSA-N", "lm_id")])
print(len(lm.compound("formula", "C20H34O", "lm_id,name")), "entries with formula C20H34O")

# sum composition goes to 'abbrev', chain composition to 'abbrev_chains'
species = lm.compound("abbrev", "PC 34:1", "abbrev,abbrev_chains")
print(len(species), "PC 34:1 entries:", sorted(x["lm_id"] for x in species)[:3], "...")
try:
    lm.compound("abbrev", "PC(16:0_18:1)")
except lm.NotFound:
    print("PC(16:0_18:1) as abbrev: no record -- it is a chain-level name")
chains = lm.compound("abbrev_chains", "PC(16:0_18:1)", "name,abbrev_chains")
print(len(chains), "entries for PC 16:0_18:1:", sorted(x["name"] for x in chains))
```

On 2026-12-13 this printed palmitic acid as `C16H32O2`, exact mass 256.240231, ChEBI 15756,
classified `Fatty Acyls [FA] > Fatty Acids and Conjugates [FA01] > Straight chain fatty acids
[FA0101]`; PubChem CID 985 and the InChIKey both mapped to `LMFA01010001`; 16 entries with
formula C20H34O; 22 entries for `PC 34:1` (and the same 22 for `PC(34:1)`); and 8 for
`PC 16:0_18:1`, which is not found under `abbrev`.

Search by precursor m/z. The ion type must be one the service accepts (listed on the REST page
and in `ION_TYPES`); the tolerance is in Da:

```python
import lipidmaps as lm

for h in lm.moverz(760.585, "M+H", 0.005):
    print(h["matched_mz"], h["delta"], h["name"], h["formula"], h["ion"])
print(len(lm.moverz(635.52, "M+H", 0.01)), "hits for 635.52 [M+H]+")
```

On 2026-12-13, 760.585 `[M+H]+` within 0.005 Da matched six names sharing the formula
`C42H83NO8P` (760.5851): PC 34:1, PE 37:1, their ether forms, an oxidised LPC and a CerP. 635.52
gave 6 hits. Each row is checked to answer the query (the same input mass, the requested ion, a finite
matched m/z within tolerance), and a table cut off before its closing `</pre>` raises rather
than reading as "no hits". The m/z search matches computed masses of species-level names, not LMSD entries: a
hit is a candidate class and composition, not an identification, and it carries no LM_ID.
The endpoint answers with an HTML page holding a `<pre>` table, which the registry's dataset
probe reads as a login wall, so it is not listed in `datasets:`; `## Try it` exercises it.

## Get the files

Bulk exports come as tab-separated tables from the REST service
(`https://lipidmaps.org/rest/compound/lm_id/<prefix>/all/download`, where the prefix is an
LM_ID stem such as `LMST`, `LMGP0101`, or `LM` for everything) and as the CC0 ID table with its
retired-id mapping. Only a complete 200 response is kept (its length is checked against
`Content-Length` when the server sends one). The whole file is decoded as strict UTF-8 and parsed
(header with no repeated names, every row's column count, every LM_ID and retired id against the
LM_ID pattern, a floor on the row count) before it is written to a unique temporary file and
moved into place, beside a small `.sha256.json` sidecar holding its size and hash. A cached copy
is reused only if it still matches its sidecar and parses; otherwise both are deleted and the
file is fetched again. The SDF with structure molfiles (`LMSD_sdf.zip`, CC BY 4.0,
about 21 MB) is on the download page, https://lipidmaps.org/databases/lmsd/download.

```python
import csv, hashlib, json, os, re, tempfile
from lipidmaps import fetch, retired_map, RequestFailed

IDS_URL = "https://lipidmaps.org/download/files/lipidmaps_ids_cc0.tsv"
TABLE_URL = "https://lipidmaps.org/rest/compound/lm_id/%s/all/download"
IDS_HEADER = ["lm_id", "inchi_key", "smiles", "obsolete_id"]
LM_ID = re.compile(r"LM[A-Z]{2}[0-9A-Z]{4,}")


def parse_ids(text, floor=40000):
    """Rows of the CC0 ID table, or None if the text is not a complete one."""
    rows = list(csv.reader(text.splitlines(), delimiter="\t"))
    if not rows or rows[0] != IDS_HEADER or len(rows) - 1 < floor:
        return None
    if any(len(r) != 4 or not LM_ID.fullmatch(r[0]) or (r[3] and not LM_ID.fullmatch(r[3])) for r in rows[1:]):
        return None
    return [dict(zip(IDS_HEADER, r)) for r in rows[1:]]


def parse_table(text, prefix, floor=1):
    """(export date, rows) of a REST table download, or None if the text is not a complete one.
    Blank cells become None: some records carry no mass, formula or structure (e.g. LMST01020000)."""
    lines = text.splitlines()
    if len(lines) < 3 or not re.fullmatch(r"\d\d/\d\d/\d\d", lines[0].strip()):
        return None
    rows = list(csv.reader(lines[1:], delimiter="\t"))
    header = rows[0]
    if header[:2] != ["regno", "lm_id"] or len(set(header)) != len(header) or len(rows) - 1 < floor:
        return None
    if any(len(r) != len(header) or not r[1].startswith(prefix) or not LM_ID.fullmatch(r[1]) for r in rows[1:]):
        return None
    return lines[0].strip(), [{k: (v or None) for k, v in zip(header, r)} for r in rows[1:]]


def cached(url, path, parse):
    """Parsed content of path. A cached copy is reused only if its size and sha256 match the
    sidecar written at download and it parses as strict UTF-8; otherwise both are deleted and
    the file fetched again. A new download goes to a unique temp file in the same folder and
    replaces path only after it parses."""
    side = path + ".sha256.json"
    try:
        with open(path, "rb") as f:
            data = f.read()
        with open(side, encoding="utf-8") as f:
            meta = json.load(f)
        if meta == {"size": len(data), "sha256": hashlib.sha256(data).hexdigest()}:
            got = parse(data.decode("utf-8"))
            if got is not None:
                return got
    except (OSError, ValueError):                             # missing file or sidecar, bad JSON or UTF-8
        pass
    for p in (path, side):
        if os.path.exists(p):
            os.remove(p)
    data = fetch(url, raw=True)
    try:
        got = parse(data.decode("utf-8"))
    except UnicodeDecodeError:
        got = None
    if got is None:
        raise RequestFailed(f"{url} did not give a complete file of the expected kind")
    folder = os.path.dirname(os.path.abspath(path))
    for target, content in ((path, data), (side, json.dumps(
            {"size": len(data), "sha256": hashlib.sha256(data).hexdigest()}).encode())):
        fd, tmp = tempfile.mkstemp(dir=folder, suffix=".part")
        with os.fdopen(fd, "wb") as f:
            f.write(content)
        os.replace(tmp, target)
    return got


ids = cached(IDS_URL, "lipidmaps_ids_cc0.tsv", parse_ids)
moved = retired_map(ids)
print("ID table rows", len(ids), "| current LM_IDs", len({r["lm_id"] for r in ids}),
      "| retired LM_IDs mapped", len(moved))
print("LMGL00000128 now", moved.get("LMGL00000128"))

release, st = cached(TABLE_URL % "LMST", "lmsd_LMST.tsv", lambda t: parse_table(t, "LMST", floor=3000))
print("sterol lipids exported", release, "| rows", len(st), "| with ChEBI", sum(bool(r["chebi_id"]) for r in st),
      "| without a structure", sum(r["inchi_key"] is None for r in st))
print(st[0]["lm_id"], "|", st[0]["name"], "|", st[0]["main_class"])
```

On 2026-12-13: 50,850 ID-table rows for 50,651 current LM_IDs (a current id that absorbed
several retired ones appears once per retired id), 970 retired ids mapped (one self-mapping
dropped), `LMGL00000128` now `LMGL07010010`; the sterol-lipid table, exported `12/13/26`, had
4,141 rows, 1,721 with a ChEBI id and one with no structure. Neither file came with a
`Content-Length`, which is why the sidecar holds the size. The table's first line is the export date, not a header.

## Joining to other skills

Join on identifiers, never on names: lipid names are many-to-many, and a shorthand name stands
for several structures (`PC 34:1` is 22 LMSD entries). Use the InChIKey for structure-level
joins to `pubchem` and `chebi-rhea`, and `chebi_id`, `pubchem_cid` or `hmdb_id` when present.
Two records can share the first InChIKey block (connectivity) and differ in stereochemistry, so
decide which you mean before joining.

## Try it

**Data:** the live LIPID MAPS REST service and the CC0 ID table (CC BY 4.0 / CC0): palmitic acid
(`LMFA01010001`), PubChem CID 985, the names `PC(16:0_18:1)` and `PC 34:1`, the retired id
`LMGL00000128`, and m/z 635.52. **Run:** the block writes its own copy of the helper in a fresh
directory and checks it. **Expect:** the invariants below hold across releases; the dated counts
are observed values, and a change there is drift to investigate, not a failure.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > lipidmaps.py <<'PYEOF'
"""LIPID MAPS REST client: one request function, a few lookups. Standard library only."""
import http.client, json, re, socket, time, urllib.error, urllib.parse, urllib.request

REST = "https://lipidmaps.org/rest"
UA = {"User-Agent": "heurekaskills-lipid-maps/1.0 (python urllib)"}


class NotFound(Exception):
    """LIPID MAPS answered with its documented empty result ([]): no record for this query."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated body, or a body that is not the expected shape."""


def fetch(url, tries=3, raw=False):
    """Return the body of a complete 200 response (bytes if raw, else strict UTF-8 text).
    Retries timeouts, 5xx and short bodies; anything else raises RequestFailed."""
    last = None
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                if r.status != 200:                          # e.g. 206: a partial body is not an answer
                    raise RequestFailed(f"HTTP {r.status} for {url}")
                body, size = r.read(), r.headers.get("Content-Length")
                if size is not None and int(size) != len(body):
                    raise http.client.IncompleteRead(body, int(size) - len(body))
                return body if raw else body.decode("utf-8")
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")[:200]
            if e.code < 500:
                raise RequestFailed(f"HTTP {e.code} for {url}: {body.strip()}")
            last = f"HTTP {e.code}"
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError, UnicodeDecodeError) as e:
            last = f"{type(e).__name__}: {e}"
        time.sleep(2 * (attempt + 1))
    raise RequestFailed(f"{url}: {last}")


def shorthand(name):
    """'PC(34:1)' and 'PC 34:1' are the same name: drop the outer brackets, collapse spaces."""
    m = re.fullmatch(r"\s*([A-Za-z][\w-]*)\s*\((.*)\)\s*", name)
    s = f"{m.group(1)} {m.group(2)}" if m else name
    return " ".join(s.split())


SAME = ("abbrev", "abbrev_chains", "formula", "pubchem_cid", "inchi_key")   # items the record repeats


def compound(item, value, output="all"):
    """Records for /compound/<item>/<value>/<output> as a list of dicts.

    One record comes back as a bare object, several as {"Row1": {...}, "Row2": ...}, none as [].
    [] raises NotFound; any other shape raises RequestFailed. Every record must echo the input
    and carry an lm_id, and for lm_id and same-level shorthand lookups it must be the thing asked
    for (see the text). The value goes into the path unencoded except for spaces: the service
    reads a '/' inside a shorthand name as part of the name, and rejects an encoded one (%2F).
    """
    want = [] if output == "all" else output.split(",")
    for f in ("lm_id",) + ((item,) if item in SAME else ()):        # ask for what identity is checked on
        if output != "all" and f not in want:
            want.insert(0, f)
    path = "/compound/%s/%s/%s" % (item, urllib.parse.quote(str(value), safe="():;_/,+-"),
                                   output if output == "all" else ",".join(want))
    text = fetch(REST + path)
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        raise RequestFailed(f"not JSON for {path}: {text[:80]!r}")
    if data == []:
        raise NotFound(f"no LMSD record for {item}={value}")
    if isinstance(data, dict) and data and all(re.fullmatch(r"Row\d+", k) for k in data):
        rows = [data[k] for k in sorted(data, key=lambda k: int(k[3:]))]
    elif isinstance(data, dict) and "input" in data:
        rows = [data]
    else:
        raise RequestFailed(f"unexpected shape for {path}: {text[:80]!r}")
    for r in rows:
        if not isinstance(r, dict) or not r.get("lm_id") or str(r.get("input")) != str(value):
            raise RequestFailed(f"malformed record for {path}: {str(r)[:80]}")
    ids = [r["lm_id"] for r in rows]
    if len(set(ids)) != len(ids):
        raise RequestFailed(f"duplicate LM_IDs for {path}: {ids}")
    asked = shorthand(str(value))
    if item == "lm_id":
        check = lambda r: r["lm_id"] == str(value).strip().upper()
    elif item == "abbrev" and not re.search(r"[_/]", asked):          # a sum-composition name
        check = lambda r: shorthand(r.get("abbrev") or "") == asked
    elif item in ("formula", "pubchem_cid", "inchi_key"):
        check = lambda r: str(r.get(item) or "") == str(value).strip()
    elif item == "abbrev_chains":                    # '/' (positions known) matches '_' (unknown)
        check = lambda r: shorthand(r.get("abbrev_chains") or "").replace("/", "_") == asked.replace("/", "_")
    else:
        return rows
    bad = [r["lm_id"] for r in rows if not check(r)]
    if bad:
        raise RequestFailed(f"{item}={value} returned records that are not it: {bad}")
    return rows


def by_lm_id(lm_id):
    """The one LMSD record for an LM_ID. NotFound covers both never-issued and retired ids."""
    rows = compound("lm_id", lm_id)
    if len(rows) != 1:
        raise RequestFailed(f"asked for {lm_id}, got {[r['lm_id'] for r in rows]}")
    return rows[0]


def classification(rec):
    """Category, main class, sub class (and level 4 when present) as (name, code) pairs."""
    out = []
    for key in ("core", "main_class", "sub_class", "class_level4"):
        v = rec.get(key)
        if v:
            m = re.fullmatch(r"(.*\S)\s*\[(\w+)\]", v)
            out.append((m.group(1), m.group(2)) if m else (v, None))
    return out


def retired_map(id_rows):
    """{retired LM_ID: current LM_ID} from the CC0 ID table. Self-mappings are dropped;
    a retired id pointing at two different current ids raises, rather than the last row winning."""
    out, conflicts = {}, {}
    for r in id_rows:
        old, new = r["obsolete_id"], r["lm_id"]
        if not old or old == new:
            continue
        if out.setdefault(old, new) != new:
            conflicts.setdefault(old, {out[old]}).add(new)
    if conflicts:
        raise RequestFailed(f"retired ids with more than one current id: {conflicts}")
    return out


ION_TYPES = {"M+H", "M+2H", "M+3H", "M+4H", "M+NH4", "M+Ag", "M+Na", "M+2Na", "M+K", "M+2K", "M+Li",
             "M+2Li", "M-H", "M-CH3", "M-2H", "M-3H", "M-4H", "M.Cl", "M.OAc", "Neutral"}  # from the REST page
MZ_HEADER = ["Input m/z", "Matched m/z", "Delta", "Name", "Formula", "Ion"]


def ion_label(ion):
    """How the result table writes an ion type: 'M.Cl' -> '[M+Cl]-', 'M-2H' -> '[M-2H]2-'."""
    if ion == "Neutral":
        return re.compile(r"Neutral")
    return re.compile(r"\[" + re.escape(ion.replace(".", "+")) + r"\]\d*[+-]")


def moverz(mz, ion, tol, db="LIPIDS"):
    """Precursor-ion search. Returns a list of dicts, possibly empty (a complete table with no rows).

    The service answers with an HTML <pre> table. A body without the closing </pre> or the header
    is a failure, never 'no match'; every row must be the asked-for ion within tolerance.
    """
    if ion not in ION_TYPES:
        raise ValueError(f"ion {ion!r} is not one the service accepts: {sorted(ION_TYPES)}")
    path = "/moverz/%s/%s/%s/%s/txt" % (db, mz, ion, tol)
    text = fetch(REST + path)
    m = re.search(r"<pre>(.*)</pre>", text, re.S)
    lines = [ln for ln in (m.group(1) if m else "").splitlines() if ln.strip()]
    if not lines or [c.strip() for c in lines[0].split("\t")][:6] != MZ_HEADER:
        raise RequestFailed(f"no complete result table for {path}: {text[:80]!r}")
    label, rows = ion_label(ion), []
    for ln in lines[1:]:
        cells = [c.strip() for c in ln.split("\t")]
        try:
            row = {"input_mz": float(cells[0]), "matched_mz": float(cells[1]), "delta": float(cells[2]),
                   "name": cells[3], "formula": cells[4], "ion": cells[5]}
        except (ValueError, IndexError):
            raise RequestFailed(f"unreadable row for {path}: {ln!r}")
        # written as 'not (all good)', so a NaN, which fails every comparison, is rejected
        if not (row["input_mz"] == float(mz) and label.fullmatch(row["ion"])
                and abs(row["matched_mz"] - float(mz)) <= float(tol) + 1e-6
                and abs(abs(row["matched_mz"] - float(mz)) - abs(row["delta"])) <= 1e-3):
            raise RequestFailed(f"row does not answer {mz} {ion} +/-{tol}: {ln!r}")
        rows.append(row)
    return rows
PYEOF
python3 - <<'PYEOF'
import csv, urllib.request, lipidmaps as lm

ok = lambda msg: print("ok  ", msg)

# 1. a record by LM_ID: identity, structure fields, the classification hierarchy
r = lm.by_lm_id("LMFA01010001")
if (r["lm_id"], r["name"], r["formula"], r["inchi_key"], r.get("pubchem_cid")) != (
        "LMFA01010001", "Palmitic acid", "C16H32O2", "IPCSVZSSVZVIGE-UHFFFAOYSA-N", "985"):
    raise SystemExit(f"palmitic acid record wrong: {r}")
if lm.classification(r) != [("Fatty Acyls", "FA"), ("Fatty Acids and Conjugates", "FA01"),
                            ("Straight chain fatty acids", "FA0101")]:
    raise SystemExit(f"classification wrong: {lm.classification(r)}")
if lm.classification({"core": "Unbracketed label"}) != [("Unbracketed label", None)]:
    raise SystemExit("an unbracketed class label lost its name")
ok("LMFA01010001 is palmitic acid, FA > FA01 > FA0101, PubChem CID 985")

# 2. cross-identifier round trip
if [x["lm_id"] for x in lm.compound("pubchem_cid", 985, "lm_id")] != ["LMFA01010001"]:
    raise SystemExit("PubChem CID 985 does not map back to LMFA01010001")
ok("PubChem CID 985 -> LMFA01010001")

# 3. the trap: a chain-level name is not an 'abbrev'; a '/' stays inside the name
try:
    lm.compound("abbrev", "PC(16:0_18:1)")
    raise SystemExit("PC(16:0_18:1) under abbrev should be NotFound")
except lm.NotFound:
    pass
chains = lm.compound("abbrev_chains", "PC(16:0_18:1)", "abbrev_chains")
if {x["abbrev_chains"] for x in chains} != {"PC 16:0_18:1"} or "LMGP01012146" not in {x["lm_id"] for x in chains}:
    raise SystemExit(f"abbrev_chains lookup wrong: {[(x['lm_id'], x.get('abbrev_chains')) for x in chains]}")
slash = lm.compound("abbrev_chains", "PC(16:0/18:1)", "abbrev_chains")
if not slash or {x["abbrev_chains"] for x in slash} != {"PC 16:0_18:1"}:
    raise SystemExit(f"PC(16:0/18:1) was not read as one name: {slash[:2]}")
bulk = lm.compound("abbrev", "PC 34:1", "abbrev")
if len(bulk) < 2 or {x["abbrev"] for x in bulk} != {"PC 34:1"}:
    raise SystemExit(f"bulk abbreviation lookup wrong: {bulk[:3]}")
ok(f"PC(16:0_18:1): NotFound as abbrev, {len(chains)} entries as abbrev_chains; "
   f"PC(16:0/18:1): {len(slash)} entries; PC 34:1: {len(bulk)} entries, no duplicate LM_IDs")

# 4. a retired LM_ID: [] from the service, mapped by the CC0 ID table
try:
    lm.by_lm_id("LMGL00000128")
    raise SystemExit("retired LMGL00000128 should be NotFound")
except lm.NotFound:
    pass
rows = list(csv.DictReader(lm.fetch("https://lipidmaps.org/download/files/lipidmaps_ids_cc0.tsv").splitlines(),
                           delimiter="\t"))
if not rows or list(rows[0]) != ["lm_id", "inchi_key", "smiles", "obsolete_id"]:
    raise SystemExit("ID table header changed")
moved = lm.retired_map(rows)
if moved.get("LMGL00000128") != "LMGL07010010" or lm.by_lm_id("LMGL07010010")["lm_id"] != "LMGL07010010":
    raise SystemExit(f"retired-id mapping wrong: {moved.get('LMGL00000128')}")
if any(old == new for old, new in moved.items()):
    raise SystemExit("a self-mapping was counted as retired")
try:
    lm.retired_map([{"lm_id": "LMA", "obsolete_id": "LMX"}, {"lm_id": "LMB", "obsolete_id": "LMX"}])
    raise SystemExit("a retired id with two targets was accepted")
except lm.RequestFailed:
    pass
ok(f"LMGL00000128 is retired and maps to LMGL07010010, which resolves; {len(moved)} retired ids, "
   "no self-mappings; conflicting targets raise")

# 5. m/z search: every hit is the asked-for ion, within tolerance; no hit = empty; a bad ion refused
hits = lm.moverz(635.52, "M+H", 0.01)
if not hits or any(h["input_mz"] != 635.52 or h["ion"] != "[M+H]+" or not abs(h["matched_mz"] - 635.52) <= 0.01
                   for h in hits):
    raise SystemExit(f"m/z hits wrong: {hits}")
if lm.moverz(1.0, "M+H", 0.001) != []:
    raise SystemExit("m/z 1.0 should match nothing")
cl = lm.moverz(500.3, "M.Cl", 0.05)
if not cl or {h["ion"] for h in cl} != {"[M+Cl]-"}:
    raise SystemExit(f"M.Cl hits wrong: {cl[:2]}")
try:
    lm.moverz(635.52, "M+XX", 0.01)
    raise SystemExit("an unknown ion type should be refused")
except ValueError:
    pass
ok(f"m/z 635.52 [M+H]+ +/-0.01: {len(hits)} hits; M.Cl answers [M+Cl]-; m/z 1.0: none; M+XX refused")

# 6. failures never read as 'none found' (stubbed responses)
real = lm.fetch
HDR = "<pre>\nInput m/z\tMatched m/z\tDelta\tName\tFormula\tIon\n"
cases = [  # (call, body, expected exception)
    (lambda: lm.by_lm_id("LMFA01010001"), "<html>Service unavailable</html>", lm.RequestFailed),
    (lambda: lm.by_lm_id("LMFA01010001"), "{}", lm.RequestFailed),
    (lambda: lm.by_lm_id("LMFA01010001"), '{"Row1": {"input": "LMFA01010001"}}', lm.RequestFailed),
    (lambda: lm.by_lm_id("LMFA01010001"), '{"input": "LMFA01010001", "lm_id": "LMFA01010002"}', lm.RequestFailed),
    (lambda: lm.by_lm_id("LMFA01010001"), '{"input": "LMFA01010002", "lm_id": "LMFA01010001"}', lm.RequestFailed),
    (lambda: lm.by_lm_id("LMFA01010001"), "[]", lm.NotFound),
    (lambda: lm.compound("formula", "C16H32O2"), "{}", lm.RequestFailed),
    (lambda: lm.compound("formula", "C16H32O2"),
     '{"input": "C16H32O2", "lm_id": "LMFA01010018", "formula": "C18H36O2"}', lm.RequestFailed),
    (lambda: lm.compound("pubchem_cid", 985, "lm_id"),
     '{"input": "985", "lm_id": "LMFA01010018", "pubchem_cid": "5281"}', lm.RequestFailed),
    (lambda: lm.compound("abbrev", "PC 34:1", "abbrev"),
     '{"input": "PC 34:1", "lm_id": "LMGP01010001", "abbrev": "PC 36:2"}', lm.RequestFailed),
    (lambda: lm.compound("abbrev", "PC 34:1", "abbrev"), '{"Row1": {"input": "PC 34:1", "lm_id": "LMGP1", '
     '"abbrev": "PC 34:1"}, "Row2": {"input": "PC 34:1", "lm_id": "LMGP1", "abbrev": "PC 34:1"}}', lm.RequestFailed),
    (lambda: lm.moverz(635.52, "M+H", 0.01), "<html>maintenance</html>", lm.RequestFailed),
    (lambda: lm.moverz(635.52, "M+H", 0.01), HDR, lm.RequestFailed),                     # cut off: no </pre>
    (lambda: lm.moverz(635.52, "M+H", 0.01), "<pre>\nm/z\tname\n</pre>", lm.RequestFailed),          # wrong table
    (lambda: lm.moverz(635.52, "M+H", 0.01), HDR + "635.52\t635.5245\t.0045\tX\tC\t[M-H]-\n</pre>", lm.RequestFailed),
    (lambda: lm.moverz(635.52, "M+H", 0.01), HDR + "635.52\t635.5345\t.0145\tX\tC\t[M+H]+\n</pre>", lm.RequestFailed),
    (lambda: lm.moverz(635.52, "M+H", 0.01), HDR + "600.00\t635.5245\t.0045\tX\tC\t[M+H]+\n</pre>", lm.RequestFailed),
    (lambda: lm.moverz(635.52, "M+H", 0.01), HDR + "635.52\tnan\tnan\tX\tC\t[M+H]+\n</pre>", lm.RequestFailed),
    (lambda: lm.moverz(635.52, "M+H", 0.01), HDR + "635.52\t635.5245\t999\tX\tC\t[M+H]+\n</pre>", lm.RequestFailed),
]
for call, body, want in cases:
    lm.fetch = lambda url, tries=3, b=body: b
    try:
        call()
        raise SystemExit(f"stub {body[:60]!r} was accepted")
    except want:
        pass
lm.fetch = real


class Partial:                                       # a 206 must not be taken as an answer
    status = 206
    def __enter__(self): return self
    def __exit__(self, *a): return False
    def read(self): return b'{"input": "LMFA01010001", "lm_id": "LMFA01010001"}'


class Short(Partial):                                # a body shorter than its Content-Length
    status = 200
    headers = {"Content-Length": "999"}


real_open, real_sleep = urllib.request.urlopen, lm.time.sleep
lm.time.sleep = lambda s: None
try:
    for fake, what in ((Partial, "an HTTP 206"), (Short, "a body shorter than Content-Length")):
        urllib.request.urlopen = lambda *a, f=fake, **k: f()
        try:
            lm.by_lm_id("LMFA01010001")
            raise SystemExit(f"{what} was accepted")
        except lm.RequestFailed:
            pass
finally:
    urllib.request.urlopen, lm.time.sleep = real_open, real_sleep
ok(f"{len(cases) + 2} stubs: HTML, {{}}, wrong or duplicate records, cut-off or wrong m/z tables, a 206 and a short body raise "
   "RequestFailed; [] raises NotFound")
print("observed 2026-12-13: 8 entries for PC 16:0_18:1, 22 for PC 34:1, 6 m/z hits, 970 retired ids")
print("all checks passed")
PYEOF
```

Invariants: `LMFA01010001` is palmitic acid, `C16H32O2`, InChIKey `IPCSVZSSVZVIGE-UHFFFAOYSA-N`,
PubChem CID 985, classified `FA > FA01 > FA0101`, and CID 985 maps back to it; `PC(16:0_18:1)`
is not found as an `abbrev` but is found as an `abbrev_chains`, every hit carrying
`PC 16:0_18:1` and including `LMGP01012146`; every `PC 34:1` hit carries that `abbrev`; the
retired `LMGL00000128` is not found and the ID table maps it to `LMGL07010010`, which resolves;
every m/z hit is within tolerance with ion `[M+H]+`, m/z 1.0 matches nothing, and an unknown ion
type is refused before any request; `PC(16:0/18:1)` is read as one name; the retired-id map has
no self-mappings and refuses a retired id with two targets; `M.Cl` answers `[M+Cl]-`; stubbed
responses (an HTML page, `{}`, a record without `lm_id`, the wrong LM_ID, `abbrev`, formula or
PubChem CID, the wrong input echo, duplicate LM_IDs, an m/z table that is cut off, has the wrong
header, or holds a row with the wrong ion, input, tolerance, delta or a NaN, an HTTP 206, and a
body shorter than its `Content-Length`) raise `RequestFailed`, and `[]` raises `NotFound`. Each
check was confirmed to fail when the helper was broken in the corresponding way (twenty-one
mutations, 2026-12-13). Observed 2026-12-13: 8 entries for `PC 16:0_18:1`, 6 for
`PC(16:0/18:1)`, 22 for `PC 34:1`, 6 m/z hits, 970 retired ids.

## Sources

- LIPID MAPS REST service: https://www.lipidmaps.org/resources/rest
- LMSD download page: https://lipidmaps.org/databases/lmsd/download
- Terms of use: https://lipidmaps.org/terms-of-use; How to Link & Cite: https://lipidmaps.org/how-to-cite
- Fahy E, et al. A comprehensive classification system for lipids. J Lipid Res 2005;46:839–861.
  doi:10.1194/jlr.E400004-JLR200 (PMID 15722563)
- Fahy E, et al. Update of the LIPID MAPS comprehensive classification system for lipids.
  J Lipid Res 2009;50:S9–S14. doi:10.1194/jlr.R800095-JLR200 (PMID 19098281)
- Liebisch G, et al. Update on LIPID MAPS classification, nomenclature, and shorthand notation
  for MS-derived lipid structures. J Lipid Res 2020 (PMID 33037133)
- Sud M, et al. LMSD: LIPID MAPS structure database. Nucleic Acids Res 2007;35:D527–D532.
  doi:10.1093/nar/gkl838 (PMID 17098933)
- Conroy MJ, et al. LIPID MAPS: update to databases and tools for the lipidomics community.
  Nucleic Acids Res 2024. doi:10.1093/nar/gkad896 (PMID 37855672)
