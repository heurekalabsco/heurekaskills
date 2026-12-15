---
name: swisslipids
description: Look up lipids in SwissLipids (CC BY 4.0) — SLM ids, the curated hierarchy from class down to fully resolved structure, Rhea reactions with their UniProt enzymes, and mapping to LIPID MAPS, ChEBI, HMDB and MetaNetX — via the free REST API or verified bulk files
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, lipids, lipidomics, metabolites, enzymes]
covers: [swisslipids, slm id, lipid hierarchy, lipid class, lipid species, molecular subspecies, structural subspecies, isomeric subspecies, sum composition, lipid structure, lipid nomenclature, rhea, uniprot, lipid enzymes, lipid metabolism, lipid maps, lm_id, chebi, metanetx, inchikey, identifier mapping, lipidomics annotation, sib, expasy]
papers: [PMID:25943471]
access: [open]
datasets: ["https://www.swisslipids.org/api/file.php?cas=download_files&file=enzymes.tsv", "https://www.swisslipids.org/api/file.php?cas=download_files&file=lipids.tsv", https://ftp.expasy.org/databases/rhea/tsv/rhea-directions.tsv]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: SwissLipids REST API and bulk files built 2026-12-15 (no numbered release and no published digest; rebuilt daily, so fingerprinted by sha256 in a sidecar at download) / Rhea release 143 / Python 3.14.6 standard library / macOS
  executed: 5
  unverified: 1
  unverified_reason: The lipids.tsv block downloads 77 MB that the server reset or cut short on all three attempts on 2026-12-15 (no Range support). Re-run from a host with a faster route to swisslipids.org.
---

# SwissLipids — curated lipid hierarchy, reactions and enzymes

SwissLipids (SIB Swiss Institute of Bioinformatics) is an expert-curated lipid knowledgebase.
Every entry has a stable **SLM id** (`SLM:000000651`) and a place in a hierarchy that runs from
a lipid class down to a fully resolved structure, so a lipidomics result can be recorded at the
level the measurement supports. Entries carry structures (SMILES, InChI, InChIKey at pH 7.3),
masses and adduct m/z values, cross-references to LIPID MAPS, ChEBI, HMDB and MetaNetX, and
curated **Rhea reactions with the UniProt enzymes** that catalyse them. SwissLipids is licensed
**CC BY 4.0** (the license field of the site's dataset metadata, checked 2026-12-14); cite Aimo
et al. 2015. The REST API and the downloads answered without an account on 2026-12-15.

How it differs from its neighbours in this registry:

- **`lipid-maps`** is the reference classification and nomenclature (LM_IDs, about 50,600 LMSD
  entries). SwissLipids adds the levels in between: for one LMSD structure it also has the
  species (`PC 34:1`), molecular subspecies (`PC 16:0_18:1`) and structural subspecies
  (`PC 16:0/18:1`) as their own entries. Many SLM ids therefore have **no LM_ID** (of 120
  consecutive ids from `SLM:000000651`, 54 mapped, 57 had none and 9 were never issued, on
  2026-12-14), and that is a fact about the entry, not a failed lookup.
  Map between the two with the API (below) or the `LIPID MAPS` column of `lipids.tsv`.
- **`chebi-rhea`** owns the reactions. SwissLipids links lipids to Rhea ids; resolve those ids,
  equations and their four directional forms there.
- **`uniprot`** (catalytic activity) gives the enzyme's view: which Rhea reactions a protein
  catalyses and in which physiological direction. SwissLipids gives the lipid's view: which
  enzymes act on it, with curator evidence.
- **`metanetx`** reconciles namespaces across metabolic models. SwissLipids entries carry
  their MNXM id, and MetaNetX lists SwissLipids as a source namespace.

## Terms of use

The dataset metadata embedded in https://www.swisslipids.org declares the licence as
Attribution 4.0 International (CC BY 4.0): reuse, commercial use included. When you share
SwissLipids data or anything derived from it, CC BY 4.0 requires three things: credit
SwissLipids (cite Aimo L, et al. The SwissLipids knowledgebase for lipid biology. Bioinformatics
2015;31:2860–2866, PMID 25943471), name the licence with a link to
https://creativecommons.org/licenses/by/4.0/, and say whether you changed the data (filtered,
remapped or reformatted it, as the `RHEA:` and `CHEBI:` prefixes here do). No key or account
is needed.

## The data model

| level | what is known | example (`SLM:` id, name) |
|---|---|---|
| Category | the broadest grouping | `SLM:000001193` Glycerophospholipids |
| Class | head group and backbone | `SLM:000055211` 1,2-diacylglycero-3-phosphocholine |
| Species | the summed composition of all chains | `SLM:000056508` Phosphatidylcholine (34:1) |
| Molecular subspecies | the individual chains, positions unknown | `SLM:000063729` Phosphatidylcholine (16:0_18:1) |
| Structural subspecies | chains with their sn positions | `SLM:000088148` Phosphatidylcholine (16:0/18:1) |
| Isomeric subspecies | fully resolved, double-bond positions and geometry included | `SLM:000000651` 1-hexadecanoyl-2-(9Z-octadecenoyl)-sn-glycero-3-phosphocholine |

That chain was walked live on 2026-12-15. Classes nest (the class above is itself under the
class Glycerophosphocholines), and the root is `SLM:000389145`, a Category named Lipid.

Each entry has a list of **parents**. A parent with `parent_type` `has_class` points to the
lipid's class; the parent with no type is the next level up in the hierarchy. `lineage()`
climbs through the untyped parent only, refuses an entry with more than one, and fails unless
the walk ends at the root `SLM:000389145`. Other ids the API returns: `SLCR:` reactions (each
with its Rhea id) and `SLP:` proteins (each with a UniProt accession and taxon).

Behaviours of the API that matter for code:

- **Every answer is JSON served as `text/html`.** Parse it and check its shape; a maintenance
  page also arrives as `text/html`. For the same reason the registry's dataset check, which
  reads any `text/html` answer as a login page, cannot probe the API: this skill's `datasets:`
  lists the bulk files, and `## Try it` exercises the API itself.
- **An unknown id is HTTP 500** with the body
  `{"status":500,"message":"ERROR: entity is unknown","title":"ERROR"}`. Only that exact body
  means not found; any other 500 is a failure.
- **An empty map arrives as `[]`** (PHP's empty array): the root's `parents`, an entity's
  `reactions`.
- **`entity` lists at most 20 children** of a class. `classification.total_nb_children` gives
  the real count (85 for `SLM:000000352`); to list all of them use the `Parent` column of
  `lipids.tsv`.
- **The mapping service answers 200 for ids it does not know.** It returns them with an empty
  target list and no name (or the name `404`), the same shape as a known id with no mapping.
  `map_ids` below tells the two apart by that name and reports `unknown-id` separately. This was
  observed on 2026-12-14, not documented.
- **The `Rhea` cross-reference holds a ChEBI id** (`CHEBI:73001`): the compound's identity in
  Rhea, not a reaction. Reactions are under `reactions`.
- **Identifier formats.** The helper writes Rhea ids as `RHEA:<n>` and ChEBI ids as
  `CHEBI:<n>`, the forms the `uniprot` and `chebi-rhea` skills use; SwissLipids itself sends a
  bare number for both. The bulk files keep SwissLipids' bare numbers.
- **InChIKeys carry an `InChIKey=` prefix**, and class-level entries have an empty InChIKey and
  an `R` in the formula. Strip the prefix before joining on InChIKey.

## The helper

Write it once (Python standard library only). `entity()` checks that the record returned is the
one requested, `map_ids()` that each answer row is for an id that was asked for, and
`download()` keeps a file only after its length matches `Content-Length` and the whole gzip
decompresses with the published header and a constant column count.

```bash
cat > swisslipids.py <<'PYEOF'
"""SwissLipids client: entity lookup, LIPID MAPS mapping, verified bulk files. Standard library only."""
import gzip, hashlib, io, http.client, json, os, re, socket, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

API = "https://www.swisslipids.org/api/index.php"
FILES = "https://www.swisslipids.org/api/file.php?cas=download_files&file="
UA = {"User-Agent": "heurekaskills-swisslipids/1.0 (python urllib)"}
SLM = re.compile(r"SLM:\d{9}")
TARGET_ID = {"SwissLipids": SLM, "LipidMaps": re.compile(r"LM[A-Z]{2}[0-9A-Z]{4,}")}
ROOT = "SLM:000389145"                                         # the Category 'Lipid'
RHEA_DIRECTIONS = "https://ftp.expasy.org/databases/rhea/tsv/rhea-directions.tsv"
LEVELS = {"Category", "Class", "Species", "Molecular subspecies", "Structural subspecies", "Isomeric subspecies"}
UNKNOWN_ENTITY = {"status": 500, "message": "ERROR: entity is unknown", "title": "ERROR"}
# header rows of the two files this helper reads, as published on 2026-12-15
COLUMNS = {
    "enzymes.tsv": ["SwissLipids ID", "UniProtKB AC(s)", "Gene name", "Protein taxon", "Taxon scientific name",
                    "Rhea ID", "Reaction text", "Evidence tag ID"],
    "lipids.tsv": ["Lipid ID", "Level", "Name", "Abbreviation*", "Synonyms*", "Lipid class*", "Parent", "Components*",
                   "SMILES (pH7.3)", "InChI (pH7.3)", "InChI key (pH7.3)", "Formula (pH7.3)", "Charge (pH7.3)",
                   "Mass (pH7.3)", "Exact Mass (neutral form)", "Exact m/z of [M.]+", "Exact m/z of [M+H]+",
                   "Exact m/z of [M+K]+ ", "Exact m/z of [M+Na]+", "Exact m/z of [M+Li]+", "Exact m/z of [M+NH4]+",
                   "Exact m/z of [M-H]-", "Exact m/z of [M+Cl]-", "Exact m/z of [M+OAc]- ", "CHEBI", "LIPID MAPS",
                   "HMDB", "MetaNetX", "PMID"],
}
MAX_JSON = 64 * 2**20


class NotFound(Exception):
    """SwissLipids answered with its exact 'entity is unknown' reply for the requested id."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated or oversized body, or a body of the wrong shape."""


def _open(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120)


def _read_exact(r, url, limit):
    """Read a body whose Content-Length is stated and within limit; refuse anything else."""
    size = r.headers.get("Content-Length")
    if size is not None and (not size.isdigit() or int(size) > limit):
        raise RequestFailed(f"Content-Length {size!r} refused for {url}")
    body = r.read(limit + 1)
    if len(body) > limit:
        raise RequestFailed(f"body over {limit} bytes for {url}")
    if size is not None and len(body) != int(size):
        raise RequestFailed(f"truncated body ({len(body)} of {size} bytes) for {url}")
    return body


def get_json(path, tries=3):
    """GET API/path and return parsed JSON. The exact unknown-entity reply raises NotFound."""
    url = f"{API}/{path}"
    last = None
    for attempt in range(tries):
        try:
            with _open(url) as r:
                if r.status != 200:
                    raise RequestFailed(f"HTTP {r.status} for {url}")
                body = _read_exact(r, url, MAX_JSON)
            break
        except urllib.error.HTTPError as e:
            if e.code == 500:
                try:                                       # a short or oversized body is never NotFound
                    err = json.loads(_read_exact(e, url, 4096).decode("utf-8"))
                except (RequestFailed, ValueError, OSError, http.client.HTTPException):
                    err = None
                if err == UNKNOWN_ENTITY:
                    raise NotFound(url) from None
            last = RequestFailed(f"HTTP {e.code} for {url}")
            if e.code < 500 and e.code != 429:
                raise last from None
        except (urllib.error.URLError, socket.timeout, TimeoutError, http.client.HTTPException, OSError) as e:
            last = RequestFailed(f"{type(e).__name__}: {e} for {url}")
        except RequestFailed as e:
            last = e
        time.sleep(2 * (attempt + 1))
    else:
        raise last
    try:                                                   # an empty body, a BOM or HTML fails here
        return json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError):
        raise RequestFailed(f"not JSON from {url}: {body[:80]!r}") from None


def _need(cond, what, url_or_id):
    if not cond:
        raise RequestFailed(f"unexpected shape ({what}) for {url_or_id}")


def entity(slm_id):
    """One lipid: identity-checked summary with level, parents, cross-references and Rhea reactions."""
    if not SLM.fullmatch(slm_id):
        raise ValueError(f"not a SwissLipids lipid id: {slm_id!r}")
    d = get_json(f"entity/{urllib.parse.quote(slm_id)}")
    _need(isinstance(d, dict), "not an object", slm_id)
    _need(d.get("entity_id") == slm_id, f"entity_id {d.get('entity_id')!r}", slm_id)
    _need(d.get("entity_type") == "metabolite", f"entity_type {d.get('entity_type')!r}", slm_id)
    c, x, rx = d.get("classification"), d.get("xrefs"), d.get("reactions")
    _need(isinstance(c, dict) and isinstance(c.get("level_name"), str), "classification", slm_id)
    level = c["level_name"].split(":", 1)[0].strip()
    _need(level in LEVELS, f"level {level!r}", slm_id)
    if c.get("parents") == []:                                 # PHP sends an empty map as []
        c["parents"] = {}
    _need(isinstance(c.get("parents"), dict) and isinstance(x, list), "parents/xrefs", slm_id)
    _need(isinstance(rx, (dict, list)), "reactions", slm_id)   # an empty set arrives as []
    xrefs = {}
    for ref in x:
        _need(isinstance(ref, dict) and isinstance(ref.get("source"), str) and isinstance(ref.get("id"), str), "xref", slm_id)
        rid = ref["id"]
        if ref["source"] == "ChEBI" and rid.isdigit():             # the form chebi-rhea and uniprot use
            rid = "CHEBI:" + rid
        xrefs.setdefault(ref["source"], []).append(rid)
    parents = []
    for pid, p in c["parents"].items():
        _need(isinstance(p, dict) and p.get("entity_id") == pid, "parent", slm_id)
        parents.append({"id": pid, "name": p.get("entity_name"), "parent_type": p.get("parent_type")})
    if isinstance(rx, list):                                   # [] when empty; a list form must hold dicts
        _need(all(isinstance(r, dict) and isinstance(r.get("reaction"), dict) for r in rx), "reaction list", slm_id)
        rx = {r["reaction"].get("entity_id"): r for r in rx}
    reactions = []
    for rid, r in rx.items():
        _need(isinstance(r, dict) and isinstance(r.get("reaction"), dict), "reaction", rid)
        _need(r["reaction"].get("entity_id") == rid and isinstance(r.get("enzymes", []), list), "reaction id", rid)
        rhea = r["reaction"].get("rhea") or {}
        _need(rhea.get("rhea_id") is None or str(rhea["rhea_id"]).isdigit(), "rhea_id", rid)
        reactions.append({"id": rid, "rhea_id": f"RHEA:{rhea['rhea_id']}" if rhea.get("rhea_id") else None, "rhea_is_class": rhea.get("is_rhea_class"),
                          "direction": rhea.get("rhea_direction"),
                          "enzymes": sorted({(e.get("enzyme_uniprotkb_id"), e.get("tax_id")) for e in r.get("enzymes", [])},
                                            key=str)})
    s = d.get("structures") or {}
    return {"id": slm_id, "name": d.get("entity_name"), "level": level, "parents": parents,
            "n_children": c.get("total_nb_children"), "xrefs": xrefs, "reactions": reactions,
            "smiles": s.get("smiles"), "inchikey": s.get("inchikey") or None,
            "formula": (d.get("chemical_data") or {}).get("formula")}


def lineage(slm_id):
    """Climb the hierarchy through the untyped parent only (has_class and any other typed link are not
    the hierarchy). Each step must have exactly one untyped parent; the walk must end at the root."""
    chain, cur = [], slm_id
    while True:
        e = entity(cur)
        if any(x["id"] == cur for x in chain):
            raise RequestFailed(f"hierarchy loops at {cur}")
        chain.append(e)
        up = [p["id"] for p in e["parents"] if p["parent_type"] is None]
        if not up:
            break
        _need(len(up) == 1, f"{len(up)} untyped parents", cur)
        cur = up[0]
    _need(chain[-1]["id"] == ROOT, f"walk ended at {chain[-1]['id']}, not the root {ROOT}", slm_id)
    return chain


def map_ids(ids, source="LipidMaps", target="SwissLipids"):
    """Map ids through SwissLipids' mapping service. Returns {id: (status, [target ids])}, where status is
    'mapped' (a target id of the requested namespace came back), 'no-mapping' (id known, nothing linked) or
    'unknown-id' (no target and no name: observed 2026-12-14 as a missing name or the literal name '404')."""
    if target not in TARGET_ID:
        raise ValueError(f"target must be one of {sorted(TARGET_ID)}")
    ids = list(dict.fromkeys(ids))
    out = {}
    for i in range(0, len(ids), 50):
        chunk = ids[i:i + 50]
        q = urllib.parse.urlencode({"from": source, "to": target, "ids": ",".join(chunk)}, safe=":,")
        rows = get_json(f"mapping?{q}")
        _need(isinstance(rows, list), "mapping list", chunk)
        got = {}
        for row in rows:
            _need(isinstance(row, dict) and isinstance(row.get("from"), dict) and isinstance(row.get("to"), list), "row", chunk)
            fid = row["from"].get("id")
            _need(fid in chunk and fid not in got, f"from.id {fid!r}", chunk)
            name, tos = row["from"].get("name"), [t.get("id") for t in row["to"]]
            _need(all(isinstance(t, str) and TARGET_ID[target].fullmatch(t) for t in tos), f"{target} target id", fid)
            known = isinstance(name, str) and name not in ("", "404")
            got[fid] = ("mapped", tos) if tos else ("no-mapping", []) if known else ("unknown-id", [])
        _need(set(got) == set(chunk), f"missing {sorted(set(chunk) - set(got))}", chunk)
        out.update(got)
    return out


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(2**20), b""):
            h.update(block)
    return h.hexdigest()


def _verify_gz(path, name):
    """Decompress the whole file; the header must be the published one and every row the same width.
    Returns (rows, gzip build time as epoch seconds)."""
    with open(path, "rb") as f:
        head = f.read(10)
    if len(head) < 10 or head[:2] != b"\x1f\x8b":
        raise RequestFailed(f"{name}: not a gzip file")
    built = int.from_bytes(head[4:8], "little")
    want, rows = COLUMNS[name], 0
    try:
        with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
            if f.readline().rstrip("\r\n").split("\t") != want:
                raise RequestFailed(f"{name}: header differs from the published columns")
            for line in f:
                if len(line.rstrip("\r\n").split("\t")) != len(want):
                    raise RequestFailed(f"{name}: row {rows + 2} has the wrong number of columns")
                rows += 1
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise RequestFailed(f"{name}: corrupt or truncated ({type(e).__name__})") from None
    if rows == 0:
        raise RequestFailed(f"{name}: no data rows")
    return rows, built


def _install(tmp, path, name, source):
    """Verify tmp in full, then move it to path and write its sidecar. Used by download() and adopt()."""
    rows, built = _verify_gz(tmp, name)
    meta = {"file": name, "url": source, "size": os.path.getsize(tmp), "sha256": _sha256(tmp), "rows": rows,
            "built": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(built)) if built else "unknown",
            "fetched": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
    os.replace(tmp, path)
    with open(path + ".json.tmp", "w") as f:
        json.dump(meta, f, indent=1)
    os.replace(path + ".json.tmp", path + ".json")
    return meta


def adopt(name, src, dest="."):
    """Install a copy you fetched yourself (e.g. in a browser) through the same verification as download():
    it is copied to a temp file, verified in full, then moved to dest/<name>.gz with a sidecar."""
    if name not in COLUMNS:
        raise ValueError(f"unsupported file {name!r}; known: {sorted(COLUMNS)}")
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=name + ".", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out, open(src, "rb") as f:
            while chunk := f.read(2**20):
                out.write(chunk)
        return _install(tmp, os.path.join(dest, name + ".gz"), name, "local copy: " + os.path.abspath(src))
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def download(name, dest="."):
    """Fetch a bulk file (served gzipped) to dest/<name>.gz, verify it, then os.replace into place.
    A sidecar <name>.gz.json records size, sha256, rows, the gzip build time and the URL.
    A cached copy is reused only if its size and sha256 still match the sidecar."""
    if name not in COLUMNS:
        raise ValueError(f"unsupported file {name!r}; known: {sorted(COLUMNS)}")
    url, path = FILES + name, os.path.join(dest, name + ".gz")
    side = path + ".json"
    try:
        with open(side) as f:
            meta = json.load(f)
        if os.path.getsize(path) == meta["size"] and _sha256(path) == meta["sha256"]:
            return meta
    except (OSError, ValueError, KeyError, TypeError):
        pass
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=name + ".", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out, _open(url) as r:
            size = r.headers.get("Content-Length")
            if r.status != 200 or not (size or "").isdigit():
                raise RequestFailed(f"HTTP {r.status}, Content-Length {size!r} for {url}")
            got = 0
            while chunk := r.read(2**20):
                got += len(chunk)
                if got > int(size):
                    raise RequestFailed(f"more than the stated {size} bytes from {url}")
                out.write(chunk)
        if got != int(size):
            raise RequestFailed(f"truncated download ({got} of {size} bytes) from {url}")
        return _install(tmp, path, name, url)
    except (urllib.error.URLError, socket.timeout, TimeoutError, http.client.HTTPException, OSError) as e:
        raise RequestFailed(f"{type(e).__name__}: {e} for {url}") from None
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def rows(path, name):
    """Iterate a bulk file installed by download() or adopt() as dicts keyed by the published columns.
    Before the first row, through one handle: size and sha256 must match the sidecar, and the whole
    gzip must decompress (trailer and CRC included)."""
    try:
        with open(path + ".json") as s:
            meta = json.load(s)
        size, digest = meta["size"], meta["sha256"]
    except (OSError, ValueError, KeyError, TypeError):
        raise RequestFailed(f"{path}: no usable sidecar; install it with download() or adopt()") from None
    with open(path, "rb") as raw:
        h, n = hashlib.sha256(), 0
        while block := raw.read(2**20):
            h.update(block); n += len(block)
        if n != size or h.hexdigest() != digest:
            raise RequestFailed(f"{path}: size or sha256 differs from its sidecar")
        raw.seek(0)
        try:
            with gzip.GzipFile(fileobj=raw) as g:
                while g.read(2**20):
                    pass
        except (OSError, EOFError, zlib.error) as e:
            raise RequestFailed(f"{path}: corrupt or truncated gzip ({type(e).__name__})") from None
        raw.seek(0)
        f = io.TextIOWrapper(gzip.GzipFile(fileobj=raw), encoding="utf-8", newline="")
        head = f.readline().rstrip("\r\n").split("\t")
        if head != COLUMNS[name]:
            raise RequestFailed(f"{path}: header differs from the published columns")
        for n, line in enumerate(f, 2):
            cells = line.rstrip("\r\n").split("\t")
            if len(cells) != len(head):
                raise RequestFailed(f"{path}: row {n} has {len(cells)} columns, not {len(head)}")
            yield dict(zip(head, cells))


RHEA_MIN_ROWS = 18000          # 19,005 rows on 2026-12-15 (Rhea release 143)


def rhea_directions(require=()):
    """Rhea's id table (master, LR, RL, BI), fetched whole and checked: header, four digit ids per row,
    at least RHEA_MIN_ROWS rows, and every id in `require` present. The table at this URL is not
    versioned; the returned meta (size, sha256, Last-Modified, URL) is the only record of which copy
    was read. Returns (map from every id to 'RHEA:<master>', meta)."""
    try:
        with _open(RHEA_DIRECTIONS) as r:
            if r.status != 200:
                raise RequestFailed(f"HTTP {r.status} for {RHEA_DIRECTIONS}")
            body, modified = _read_exact(r, RHEA_DIRECTIONS, 64 * 2**20), r.headers.get("Last-Modified")
    except (urllib.error.URLError, socket.timeout, TimeoutError, http.client.HTTPException, OSError) as e:
        raise RequestFailed(f"{type(e).__name__}: {e} for {RHEA_DIRECTIONS}") from None
    lines = body.decode("utf-8").splitlines()
    if not lines or lines[0].split("\t") != ["RHEA_ID_MASTER", "RHEA_ID_LR", "RHEA_ID_RL", "RHEA_ID_BI"]:
        raise RequestFailed("rhea-directions.tsv: header differs")
    master = {}
    for n, line in enumerate(lines[1:], 2):
        ids = line.split("\t")
        if len(ids) != 4 or not all(i.isdigit() for i in ids):
            raise RequestFailed(f"rhea-directions.tsv: row {n} malformed")
        for i in ids:
            master[i] = "RHEA:" + ids[0]
    if len(lines) - 1 < RHEA_MIN_ROWS:                 # also catches a short reply sent without Content-Length
        raise RequestFailed(f"rhea-directions.tsv: {len(lines) - 1} rows, fewer than {RHEA_MIN_ROWS}")
    absent = [r for r in require if str(r).removeprefix("RHEA:") not in master]
    if absent:
        raise RequestFailed(f"rhea-directions.tsv lacks {absent[:5]}")
    meta = {"url": RHEA_DIRECTIONS, "size": len(body), "sha256": hashlib.sha256(body).hexdigest(),
            "last_modified": modified, "rows": len(lines) - 1}
    return master, meta


def to_master(rhea_ids, master):
    """Map Rhea ids ('15178' or 'RHEA:15178') to 'RHEA:<master>'. Any id the table lacks raises:
    a partial answer would drop reactions silently."""
    out, missing = {}, []
    for rid in rhea_ids:
        bare = str(rid).removeprefix("RHEA:")
        if bare in master:
            out[rid] = master[bare]
        else:
            missing.append(rid)
    if missing:
        raise RequestFailed(f"{len(missing)} Rhea id(s) not in the directions table, e.g. {missing[:5]}")
    return out
PYEOF
```

## Look up a lipid and climb its hierarchy

```python
import swisslipids as sl

e = sl.entity("SLM:000000651")
print(e["level"], "|", e["name"])
print("cross-references:", e["xrefs"])
for x in sl.lineage(e["id"]):       # untyped parents only, ending at the root SLM:000389145
    print(f"{x['level']:22} {x['id']}  {x['name']}")
```

## Map to and from LIPID MAPS

For a handful of ids use the entity's `LipidMaps` cross-reference or `map_ids()`; it accepts
any number of ids and sends them 50 at a time. For thousands, use the `LIPID MAPS` column of
`lipids.tsv` (Get the files). One SLM id can map to more than one LM_ID and the reverse, so
keep the lists.

```python
import swisslipids as sl

print(sl.map_ids(["LMGP01010005", "LMFA01010001"]))                          # LIPID MAPS -> SwissLipids
print(sl.map_ids(["SLM:000000651", "SLM:000055865"], "SwissLipids", "LipidMaps"))
# 'no-mapping' for SLM:000055865: a species (PA 36:2) has no LMSD entry of its own
```

The service's `resources` endpoint lists the namespaces it maps (`UniProtKB`, `Rhea`,
`LipidMaps`, `HMDB` and others, with which directions each supports).

## Reactions and enzymes

`entity()` returns each curated reaction with its Rhea id and the UniProt accessions (with
taxon) that catalyse it. For every enzyme–reaction pair at once, use `enzymes.tsv`.

**The Rhea ids in SwissLipids are directional.** Against Rhea release 143, all 5,714 rows of
`enzymes.tsv` built 2026-12-15 carry a directional id: 5,385 left-to-right and 329
right-to-left (2,572 and 156 distinct ids), none a master id. UniProt's catalytic activity and
the `chebi-rhea` skill use the master id written `RHEA:<n>`, so convert with Rhea's
`rhea-directions.tsv` before joining. The table at that URL is not versioned: `rhea_directions()`
refuses a copy with fewer than 18,000 rows (19,005 on 2026-12-15, Rhea release 143) or without
the ids you pass as `require`, and returns its sha256 and Last-Modified date, which are the only
record of the copy you read; keep them with the result. `to_master()` raises if any id is missing,
so a stale table cannot drop reactions silently.

```python
import swisslipids as sl

sl.download("enzymes.tsv")
rows = list(sl.rows("enzymes.tsv.gz", "enzymes.tsv"))
master, rmeta = sl.rhea_directions(require={row["Rhea ID"] for row in rows})
print(rmeta)
to_m = sl.to_master({row["Rhea ID"] for row in rows}, master)
print(len(to_m), "Rhea ids, all resolved")
nte1 = sorted({to_m[row["Rhea ID"]] for row in rows if row["UniProtKB AC(s)"] == "Q04958"})
print("yeast NTE1 (Q04958), Rhea master ids:", nte1)
```

`UniProtKB AC(s)` can name an isoform (`Q08477-1`), and `Reaction text` sometimes carries HTML
entities (`=&gt;`); join on the accession and Rhea id, never the text.

## Get the files

`downloadData` lists the bulk files with their columns and build date. Each is served gzipped
(`<name>.gz`) and **rebuilt daily, with no release number**: the file you fetch today replaces
yesterday's at the same URL. `download()` therefore records what it got in a sidecar
(`<name>.gz.json`: size, sha256, row count, the gzip build time and the URL). Quote the sha256
and build time with any result, and keep the file if you need to reproduce it. On 2026-12-15:

| file | gzipped | rows | contents |
|---|---|---|---|
| `lipids.tsv` | 76.8 MB (790 MB unpacked) | not measured here | every lipid: level, name, abbreviation, class, parent, components, structure, adduct m/z, ChEBI / LIPID MAPS / HMDB / MetaNetX ids, PMIDs |
| `enzymes.tsv` | 127 kB | 5,714 | enzyme–reaction pairs: SLP id, UniProt accession, gene, taxon, Rhea id, evidence |
| `lipids2uniprot.tsv`, `go.tsv`, `tissues.tsv`, `evidences.tsv` | | | lipid–protein links, GO annotations, tissue locations, evidence codes (not read by the helper) |

**`lipids.tsv` did not download completely from this host.** On 2026-12-15 it came at about
40–110 kB/s, the server ignored `Range` requests (so a download cannot resume), and three
attempts ended early: one stopped at 18 MB, one at 53 MB when curl's 15-minute limit was
reached, and the block below was reset by the server after 20 minutes. `download()` refused each
short file and left nothing behind, so the block below is declared unverified. Run it from a
host with a faster route to Switzerland, or fetch the file from the downloads page in a browser
and install it with `sl.adopt("lipids.tsv", "path/to/lipids.tsv.gz")`, which runs the same full
verification as `download()` and writes the same sidecar. `rows()` reads only files installed
that way: before the first row it checks the file's size and sha256 against the sidecar and
decompresses the whole gzip (trailer and CRC included) through the same handle, and it refuses
any row whose width differs from the header. The column names it checks were read from the
`downloadData` listing and from the first 18 MB of the file, which parsed with 29 columns per row.

```python
import collections
import swisslipids as sl

meta = sl.download("lipids.tsv")
print(meta)
levels, lm = collections.Counter(), collections.Counter()
for row in sl.rows("lipids.tsv.gz", "lipids.tsv"):
    levels[row["Level"]] += 1
    if row["LIPID MAPS"]:
        lm[row["Level"]] += 1
for level, n in levels.most_common():
    print(f"{level:22} {n:>9,}  with an LM_ID: {lm[level]:,}")
```

## Joining to other skills

Join on identifiers, never names. Use the Rhea master id (after mapping, above) to join to
`chebi-rhea` and to `uniprot`'s catalytic activity; the UniProt accession to `uniprot`; the
`MetaNetX` id to `metanetx`; the `LipidMaps` id to `lipid-maps`; the `CHEBI:<n>` id to
`chebi-rhea`. To match a measured feature, choose the level the data supports
first: an MS1 feature is a species, so join it to species-level SLM ids, not to the structures
beneath them.

## Try it

**Data:** the live SwissLipids API, `enzymes.tsv` (CC BY 4.0) and Rhea's `rhea-directions.tsv`:
the lipid `SLM:000000651` (PC 16:0/18:1(9Z)) and its hierarchy up to the root `SLM:000389145`, the
class `SLM:000000352` and its reaction with yeast NTE1, an unknown id, and mappings to and from
LIPID MAPS. **Run:** the block writes the helper and a test in a fresh directory. **Expect:** the
identifiers, levels, cross-references, the NTE1 reaction and its master ids (`RHEA:15177`,
`RHEA:32907`) are curated facts that hold across builds; row counts and build dates are observed
values that change. The second half feeds the helper stubbed failures (an HTML page, an empty
body, a BOM, truncated bodies including a truncated not-found reply, another entity's record, a
500 that is not the not-found reply, malformed reaction lists, a typed parent listed first,
mapping rows for the wrong ids or namespace, a partial Rhea table, short and truncated
downloads, a hand-fetched file with short rows, a short Rhea table sent without `Content-Length`, a
gzip with its trailer cut, a cached file swapped under its sidecar) and checks that each is refused rather than read
as an answer.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > swisslipids.py <<'PYEOF'
"""SwissLipids client: entity lookup, LIPID MAPS mapping, verified bulk files. Standard library only."""
import gzip, hashlib, io, http.client, json, os, re, socket, tempfile, time, urllib.error, urllib.parse, urllib.request, zlib

API = "https://www.swisslipids.org/api/index.php"
FILES = "https://www.swisslipids.org/api/file.php?cas=download_files&file="
UA = {"User-Agent": "heurekaskills-swisslipids/1.0 (python urllib)"}
SLM = re.compile(r"SLM:\d{9}")
TARGET_ID = {"SwissLipids": SLM, "LipidMaps": re.compile(r"LM[A-Z]{2}[0-9A-Z]{4,}")}
ROOT = "SLM:000389145"                                         # the Category 'Lipid'
RHEA_DIRECTIONS = "https://ftp.expasy.org/databases/rhea/tsv/rhea-directions.tsv"
LEVELS = {"Category", "Class", "Species", "Molecular subspecies", "Structural subspecies", "Isomeric subspecies"}
UNKNOWN_ENTITY = {"status": 500, "message": "ERROR: entity is unknown", "title": "ERROR"}
# header rows of the two files this helper reads, as published on 2026-12-15
COLUMNS = {
    "enzymes.tsv": ["SwissLipids ID", "UniProtKB AC(s)", "Gene name", "Protein taxon", "Taxon scientific name",
                    "Rhea ID", "Reaction text", "Evidence tag ID"],
    "lipids.tsv": ["Lipid ID", "Level", "Name", "Abbreviation*", "Synonyms*", "Lipid class*", "Parent", "Components*",
                   "SMILES (pH7.3)", "InChI (pH7.3)", "InChI key (pH7.3)", "Formula (pH7.3)", "Charge (pH7.3)",
                   "Mass (pH7.3)", "Exact Mass (neutral form)", "Exact m/z of [M.]+", "Exact m/z of [M+H]+",
                   "Exact m/z of [M+K]+ ", "Exact m/z of [M+Na]+", "Exact m/z of [M+Li]+", "Exact m/z of [M+NH4]+",
                   "Exact m/z of [M-H]-", "Exact m/z of [M+Cl]-", "Exact m/z of [M+OAc]- ", "CHEBI", "LIPID MAPS",
                   "HMDB", "MetaNetX", "PMID"],
}
MAX_JSON = 64 * 2**20


class NotFound(Exception):
    """SwissLipids answered with its exact 'entity is unknown' reply for the requested id."""


class RequestFailed(Exception):
    """No usable answer: HTTP error, timeout, truncated or oversized body, or a body of the wrong shape."""


def _open(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120)


def _read_exact(r, url, limit):
    """Read a body whose Content-Length is stated and within limit; refuse anything else."""
    size = r.headers.get("Content-Length")
    if size is not None and (not size.isdigit() or int(size) > limit):
        raise RequestFailed(f"Content-Length {size!r} refused for {url}")
    body = r.read(limit + 1)
    if len(body) > limit:
        raise RequestFailed(f"body over {limit} bytes for {url}")
    if size is not None and len(body) != int(size):
        raise RequestFailed(f"truncated body ({len(body)} of {size} bytes) for {url}")
    return body


def get_json(path, tries=3):
    """GET API/path and return parsed JSON. The exact unknown-entity reply raises NotFound."""
    url = f"{API}/{path}"
    last = None
    for attempt in range(tries):
        try:
            with _open(url) as r:
                if r.status != 200:
                    raise RequestFailed(f"HTTP {r.status} for {url}")
                body = _read_exact(r, url, MAX_JSON)
            break
        except urllib.error.HTTPError as e:
            if e.code == 500:
                try:                                       # a short or oversized body is never NotFound
                    err = json.loads(_read_exact(e, url, 4096).decode("utf-8"))
                except (RequestFailed, ValueError, OSError, http.client.HTTPException):
                    err = None
                if err == UNKNOWN_ENTITY:
                    raise NotFound(url) from None
            last = RequestFailed(f"HTTP {e.code} for {url}")
            if e.code < 500 and e.code != 429:
                raise last from None
        except (urllib.error.URLError, socket.timeout, TimeoutError, http.client.HTTPException, OSError) as e:
            last = RequestFailed(f"{type(e).__name__}: {e} for {url}")
        except RequestFailed as e:
            last = e
        time.sleep(2 * (attempt + 1))
    else:
        raise last
    try:                                                   # an empty body, a BOM or HTML fails here
        return json.loads(body.decode("utf-8"))
    except (UnicodeDecodeError, ValueError):
        raise RequestFailed(f"not JSON from {url}: {body[:80]!r}") from None


def _need(cond, what, url_or_id):
    if not cond:
        raise RequestFailed(f"unexpected shape ({what}) for {url_or_id}")


def entity(slm_id):
    """One lipid: identity-checked summary with level, parents, cross-references and Rhea reactions."""
    if not SLM.fullmatch(slm_id):
        raise ValueError(f"not a SwissLipids lipid id: {slm_id!r}")
    d = get_json(f"entity/{urllib.parse.quote(slm_id)}")
    _need(isinstance(d, dict), "not an object", slm_id)
    _need(d.get("entity_id") == slm_id, f"entity_id {d.get('entity_id')!r}", slm_id)
    _need(d.get("entity_type") == "metabolite", f"entity_type {d.get('entity_type')!r}", slm_id)
    c, x, rx = d.get("classification"), d.get("xrefs"), d.get("reactions")
    _need(isinstance(c, dict) and isinstance(c.get("level_name"), str), "classification", slm_id)
    level = c["level_name"].split(":", 1)[0].strip()
    _need(level in LEVELS, f"level {level!r}", slm_id)
    if c.get("parents") == []:                                 # PHP sends an empty map as []
        c["parents"] = {}
    _need(isinstance(c.get("parents"), dict) and isinstance(x, list), "parents/xrefs", slm_id)
    _need(isinstance(rx, (dict, list)), "reactions", slm_id)   # an empty set arrives as []
    xrefs = {}
    for ref in x:
        _need(isinstance(ref, dict) and isinstance(ref.get("source"), str) and isinstance(ref.get("id"), str), "xref", slm_id)
        rid = ref["id"]
        if ref["source"] == "ChEBI" and rid.isdigit():             # the form chebi-rhea and uniprot use
            rid = "CHEBI:" + rid
        xrefs.setdefault(ref["source"], []).append(rid)
    parents = []
    for pid, p in c["parents"].items():
        _need(isinstance(p, dict) and p.get("entity_id") == pid, "parent", slm_id)
        parents.append({"id": pid, "name": p.get("entity_name"), "parent_type": p.get("parent_type")})
    if isinstance(rx, list):                                   # [] when empty; a list form must hold dicts
        _need(all(isinstance(r, dict) and isinstance(r.get("reaction"), dict) for r in rx), "reaction list", slm_id)
        rx = {r["reaction"].get("entity_id"): r for r in rx}
    reactions = []
    for rid, r in rx.items():
        _need(isinstance(r, dict) and isinstance(r.get("reaction"), dict), "reaction", rid)
        _need(r["reaction"].get("entity_id") == rid and isinstance(r.get("enzymes", []), list), "reaction id", rid)
        rhea = r["reaction"].get("rhea") or {}
        _need(rhea.get("rhea_id") is None or str(rhea["rhea_id"]).isdigit(), "rhea_id", rid)
        reactions.append({"id": rid, "rhea_id": f"RHEA:{rhea['rhea_id']}" if rhea.get("rhea_id") else None, "rhea_is_class": rhea.get("is_rhea_class"),
                          "direction": rhea.get("rhea_direction"),
                          "enzymes": sorted({(e.get("enzyme_uniprotkb_id"), e.get("tax_id")) for e in r.get("enzymes", [])},
                                            key=str)})
    s = d.get("structures") or {}
    return {"id": slm_id, "name": d.get("entity_name"), "level": level, "parents": parents,
            "n_children": c.get("total_nb_children"), "xrefs": xrefs, "reactions": reactions,
            "smiles": s.get("smiles"), "inchikey": s.get("inchikey") or None,
            "formula": (d.get("chemical_data") or {}).get("formula")}


def lineage(slm_id):
    """Climb the hierarchy through the untyped parent only (has_class and any other typed link are not
    the hierarchy). Each step must have exactly one untyped parent; the walk must end at the root."""
    chain, cur = [], slm_id
    while True:
        e = entity(cur)
        if any(x["id"] == cur for x in chain):
            raise RequestFailed(f"hierarchy loops at {cur}")
        chain.append(e)
        up = [p["id"] for p in e["parents"] if p["parent_type"] is None]
        if not up:
            break
        _need(len(up) == 1, f"{len(up)} untyped parents", cur)
        cur = up[0]
    _need(chain[-1]["id"] == ROOT, f"walk ended at {chain[-1]['id']}, not the root {ROOT}", slm_id)
    return chain


def map_ids(ids, source="LipidMaps", target="SwissLipids"):
    """Map ids through SwissLipids' mapping service. Returns {id: (status, [target ids])}, where status is
    'mapped' (a target id of the requested namespace came back), 'no-mapping' (id known, nothing linked) or
    'unknown-id' (no target and no name: observed 2026-12-14 as a missing name or the literal name '404')."""
    if target not in TARGET_ID:
        raise ValueError(f"target must be one of {sorted(TARGET_ID)}")
    ids = list(dict.fromkeys(ids))
    out = {}
    for i in range(0, len(ids), 50):
        chunk = ids[i:i + 50]
        q = urllib.parse.urlencode({"from": source, "to": target, "ids": ",".join(chunk)}, safe=":,")
        rows = get_json(f"mapping?{q}")
        _need(isinstance(rows, list), "mapping list", chunk)
        got = {}
        for row in rows:
            _need(isinstance(row, dict) and isinstance(row.get("from"), dict) and isinstance(row.get("to"), list), "row", chunk)
            fid = row["from"].get("id")
            _need(fid in chunk and fid not in got, f"from.id {fid!r}", chunk)
            name, tos = row["from"].get("name"), [t.get("id") for t in row["to"]]
            _need(all(isinstance(t, str) and TARGET_ID[target].fullmatch(t) for t in tos), f"{target} target id", fid)
            known = isinstance(name, str) and name not in ("", "404")
            got[fid] = ("mapped", tos) if tos else ("no-mapping", []) if known else ("unknown-id", [])
        _need(set(got) == set(chunk), f"missing {sorted(set(chunk) - set(got))}", chunk)
        out.update(got)
    return out


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(2**20), b""):
            h.update(block)
    return h.hexdigest()


def _verify_gz(path, name):
    """Decompress the whole file; the header must be the published one and every row the same width.
    Returns (rows, gzip build time as epoch seconds)."""
    with open(path, "rb") as f:
        head = f.read(10)
    if len(head) < 10 or head[:2] != b"\x1f\x8b":
        raise RequestFailed(f"{name}: not a gzip file")
    built = int.from_bytes(head[4:8], "little")
    want, rows = COLUMNS[name], 0
    try:
        with gzip.open(path, "rt", encoding="utf-8", newline="") as f:
            if f.readline().rstrip("\r\n").split("\t") != want:
                raise RequestFailed(f"{name}: header differs from the published columns")
            for line in f:
                if len(line.rstrip("\r\n").split("\t")) != len(want):
                    raise RequestFailed(f"{name}: row {rows + 2} has the wrong number of columns")
                rows += 1
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise RequestFailed(f"{name}: corrupt or truncated ({type(e).__name__})") from None
    if rows == 0:
        raise RequestFailed(f"{name}: no data rows")
    return rows, built


def _install(tmp, path, name, source):
    """Verify tmp in full, then move it to path and write its sidecar. Used by download() and adopt()."""
    rows, built = _verify_gz(tmp, name)
    meta = {"file": name, "url": source, "size": os.path.getsize(tmp), "sha256": _sha256(tmp), "rows": rows,
            "built": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(built)) if built else "unknown",
            "fetched": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
    os.replace(tmp, path)
    with open(path + ".json.tmp", "w") as f:
        json.dump(meta, f, indent=1)
    os.replace(path + ".json.tmp", path + ".json")
    return meta


def adopt(name, src, dest="."):
    """Install a copy you fetched yourself (e.g. in a browser) through the same verification as download():
    it is copied to a temp file, verified in full, then moved to dest/<name>.gz with a sidecar."""
    if name not in COLUMNS:
        raise ValueError(f"unsupported file {name!r}; known: {sorted(COLUMNS)}")
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=name + ".", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out, open(src, "rb") as f:
            while chunk := f.read(2**20):
                out.write(chunk)
        return _install(tmp, os.path.join(dest, name + ".gz"), name, "local copy: " + os.path.abspath(src))
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def download(name, dest="."):
    """Fetch a bulk file (served gzipped) to dest/<name>.gz, verify it, then os.replace into place.
    A sidecar <name>.gz.json records size, sha256, rows, the gzip build time and the URL.
    A cached copy is reused only if its size and sha256 still match the sidecar."""
    if name not in COLUMNS:
        raise ValueError(f"unsupported file {name!r}; known: {sorted(COLUMNS)}")
    url, path = FILES + name, os.path.join(dest, name + ".gz")
    side = path + ".json"
    try:
        with open(side) as f:
            meta = json.load(f)
        if os.path.getsize(path) == meta["size"] and _sha256(path) == meta["sha256"]:
            return meta
    except (OSError, ValueError, KeyError, TypeError):
        pass
    fd, tmp = tempfile.mkstemp(dir=dest, prefix=name + ".", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out, _open(url) as r:
            size = r.headers.get("Content-Length")
            if r.status != 200 or not (size or "").isdigit():
                raise RequestFailed(f"HTTP {r.status}, Content-Length {size!r} for {url}")
            got = 0
            while chunk := r.read(2**20):
                got += len(chunk)
                if got > int(size):
                    raise RequestFailed(f"more than the stated {size} bytes from {url}")
                out.write(chunk)
        if got != int(size):
            raise RequestFailed(f"truncated download ({got} of {size} bytes) from {url}")
        return _install(tmp, path, name, url)
    except (urllib.error.URLError, socket.timeout, TimeoutError, http.client.HTTPException, OSError) as e:
        raise RequestFailed(f"{type(e).__name__}: {e} for {url}") from None
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def rows(path, name):
    """Iterate a bulk file installed by download() or adopt() as dicts keyed by the published columns.
    Before the first row, through one handle: size and sha256 must match the sidecar, and the whole
    gzip must decompress (trailer and CRC included)."""
    try:
        with open(path + ".json") as s:
            meta = json.load(s)
        size, digest = meta["size"], meta["sha256"]
    except (OSError, ValueError, KeyError, TypeError):
        raise RequestFailed(f"{path}: no usable sidecar; install it with download() or adopt()") from None
    with open(path, "rb") as raw:
        h, n = hashlib.sha256(), 0
        while block := raw.read(2**20):
            h.update(block); n += len(block)
        if n != size or h.hexdigest() != digest:
            raise RequestFailed(f"{path}: size or sha256 differs from its sidecar")
        raw.seek(0)
        try:
            with gzip.GzipFile(fileobj=raw) as g:
                while g.read(2**20):
                    pass
        except (OSError, EOFError, zlib.error) as e:
            raise RequestFailed(f"{path}: corrupt or truncated gzip ({type(e).__name__})") from None
        raw.seek(0)
        f = io.TextIOWrapper(gzip.GzipFile(fileobj=raw), encoding="utf-8", newline="")
        head = f.readline().rstrip("\r\n").split("\t")
        if head != COLUMNS[name]:
            raise RequestFailed(f"{path}: header differs from the published columns")
        for n, line in enumerate(f, 2):
            cells = line.rstrip("\r\n").split("\t")
            if len(cells) != len(head):
                raise RequestFailed(f"{path}: row {n} has {len(cells)} columns, not {len(head)}")
            yield dict(zip(head, cells))


RHEA_MIN_ROWS = 18000          # 19,005 rows on 2026-12-15 (Rhea release 143)


def rhea_directions(require=()):
    """Rhea's id table (master, LR, RL, BI), fetched whole and checked: header, four digit ids per row,
    at least RHEA_MIN_ROWS rows, and every id in `require` present. The table at this URL is not
    versioned; the returned meta (size, sha256, Last-Modified, URL) is the only record of which copy
    was read. Returns (map from every id to 'RHEA:<master>', meta)."""
    try:
        with _open(RHEA_DIRECTIONS) as r:
            if r.status != 200:
                raise RequestFailed(f"HTTP {r.status} for {RHEA_DIRECTIONS}")
            body, modified = _read_exact(r, RHEA_DIRECTIONS, 64 * 2**20), r.headers.get("Last-Modified")
    except (urllib.error.URLError, socket.timeout, TimeoutError, http.client.HTTPException, OSError) as e:
        raise RequestFailed(f"{type(e).__name__}: {e} for {RHEA_DIRECTIONS}") from None
    lines = body.decode("utf-8").splitlines()
    if not lines or lines[0].split("\t") != ["RHEA_ID_MASTER", "RHEA_ID_LR", "RHEA_ID_RL", "RHEA_ID_BI"]:
        raise RequestFailed("rhea-directions.tsv: header differs")
    master = {}
    for n, line in enumerate(lines[1:], 2):
        ids = line.split("\t")
        if len(ids) != 4 or not all(i.isdigit() for i in ids):
            raise RequestFailed(f"rhea-directions.tsv: row {n} malformed")
        for i in ids:
            master[i] = "RHEA:" + ids[0]
    if len(lines) - 1 < RHEA_MIN_ROWS:                 # also catches a short reply sent without Content-Length
        raise RequestFailed(f"rhea-directions.tsv: {len(lines) - 1} rows, fewer than {RHEA_MIN_ROWS}")
    absent = [r for r in require if str(r).removeprefix("RHEA:") not in master]
    if absent:
        raise RequestFailed(f"rhea-directions.tsv lacks {absent[:5]}")
    meta = {"url": RHEA_DIRECTIONS, "size": len(body), "sha256": hashlib.sha256(body).hexdigest(),
            "last_modified": modified, "rows": len(lines) - 1}
    return master, meta


def to_master(rhea_ids, master):
    """Map Rhea ids ('15178' or 'RHEA:15178') to 'RHEA:<master>'. Any id the table lacks raises:
    a partial answer would drop reactions silently."""
    out, missing = {}, []
    for rid in rhea_ids:
        bare = str(rid).removeprefix("RHEA:")
        if bare in master:
            out[rid] = master[bare]
        else:
            missing.append(rid)
    if missing:
        raise RequestFailed(f"{len(missing)} Rhea id(s) not in the directions table, e.g. {missing[:5]}")
    return out
PYEOF
cat > test_swisslipids.py <<'PYEOF'
import gzip as gz, io, json, os, sys, urllib.error, urllib.parse
sys.path.insert(0, os.getcwd())
import swisslipids as sl

def check(cond, what):
    if not cond:
        sys.exit(f"FAIL: {what}")
    print("ok:", what)

def fails(fn, exc, what):
    try:
        fn()
    except exc:
        return check(True, what)
    check(False, what)

# 1. a fully resolved lipid: identity, level, cross-references
e = sl.entity("SLM:000000651")
check(e["id"] == "SLM:000000651" and e["level"] == "Isomeric subspecies", "SLM:000000651 is an isomeric subspecies")
check(e["xrefs"].get("LipidMaps") == ["LMGP01010005"] and e["xrefs"].get("ChEBI") == ["CHEBI:73001"]
      and e["xrefs"].get("MetaNetX") == ["MNXM7970"] and e["xrefs"].get("HMDB") == ["HMDB07972"], "its LIPID MAPS, ChEBI, MetaNetX and HMDB ids")
check(e["inchikey"] == "InChIKey=WTJKGGKOPKCXLL-VYOBOKEXSA-N", "its InChIKey, with SwissLipids' 'InChIKey=' prefix")

# 2. the hierarchy, walked upward through the untyped parent only
chain = [(x["level"], x["name"], x["id"]) for x in sl.lineage("SLM:000000651")]
check(chain[-1][2] == "SLM:000389145", "the walk ends at the documented root SLM:000389145")
check([lv for lv, _, _ in chain] == ["Isomeric subspecies", "Structural subspecies", "Molecular subspecies", "Species",
                                  "Class", "Class", "Category", "Category"], "levels from structure up to the root")
check(chain[3][1] == "Phosphatidylcholine (34:1)", "the species is PC 34:1")

# 3. reactions: Rhea ids and UniProt enzymes on a class-level entity
c = sl.entity("SLM:000000352")
check(c["level"] == "Class" and c["n_children"] > 20, "1-acyl-sn-glycero-3-phosphocholine is a class with >20 children")
r = {x["id"]: x for x in c["reactions"]}
check(r.get("SLCR:000000111", {}).get("rhea_id") == "RHEA:15178", "SLCR:000000111 carries RHEA:15178")
check(("Q04958", "559292") in r["SLCR:000000111"]["enzymes"], "catalysed by yeast NTE1 (Q04958)")

# 4. not found is only the exact unknown-entity reply
try:
    sl.entity("SLM:999999999"); check(False, "unknown id raises NotFound")
except sl.NotFound:
    check(True, "unknown id raises NotFound")

# 5. LIPID MAPS <-> SwissLipids, three distinct outcomes
m = sl.map_ids(["LMGP01010005", "LMXX99999999"])
check(m == {"LMGP01010005": ("mapped", ["SLM:000000651"]), "LMXX99999999": ("unknown-id", [])}, "LM_ID to SLM, and an unknown LM_ID")
m = sl.map_ids(["SLM:000055865", "SLM:000000651", "SLM:000000000"], "SwissLipids", "LipidMaps")
check(m == {"SLM:000055865": ("no-mapping", []), "SLM:000000651": ("mapped", ["LMGP01010005"]),
            "SLM:000000000": ("unknown-id", [])}, "a species with no LM_ID is 'no-mapping'; a never-issued SLM id is 'unknown-id'")

# 6. the enzyme file, downloaded and verified
meta = sl.download("enzymes.tsv")
check(meta["rows"] > 5000 and len(meta["sha256"]) == 64, f"enzymes.tsv verified: {meta['rows']} rows, built {meta['built']}")
check(sl.download("enzymes.tsv") == meta, "a good cache is reused")
with open("enzymes.tsv.gz", "r+b") as f:
    f.seek(1000); f.write(b"corrupt")
again = sl.download("enzymes.tsv")
check(sl._sha256("enzymes.tsv.gz") == again["sha256"], "a corrupt cache is fetched again")
nte = {row["Rhea ID"] for row in sl.rows("enzymes.tsv.gz", "enzymes.tsv") if row["UniProtKB AC(s)"] == "Q04958"}
check({"15178", "32908"} <= nte, "NTE1 rows carry Rhea 15178 and 32908")

# 6b. directional Rhea ids to master ids, all or nothing
master, rmeta = sl.rhea_directions(require=["15177", "15178", "32908"])
check(len(rmeta["sha256"]) == 64 and rmeta["rows"] > 10000, f"rhea-directions.tsv: {rmeta['rows']} rows, Last-Modified {rmeta['last_modified']}")
check(sl.to_master(["15178", "RHEA:15178"], master) == {"15178": "RHEA:15177", "RHEA:15178": "RHEA:15177"}, "15178 (left-to-right) maps to master RHEA:15177")
every = sl.to_master({row["Rhea ID"] for row in sl.rows("enzymes.tsv.gz", "enzymes.tsv")}, master)
check({every["15178"], every["32908"]} == {"RHEA:15177", "RHEA:32907"}, f"all {len(every)} enzyme Rhea ids resolve; NTE1's masters are RHEA:15177 and RHEA:32907")
fails(lambda: sl.to_master(["15178", "32908"], {"15178": "RHEA:15177"}), sl.RequestFailed, "a partial directions table raises, never a partial answer")

# 7. failures never read as answers (stubbed responses built from a real record)
record = sl.get_json("entity/SLM:000000651")
one = next(iter(sl.get_json("entity/SLM:000000352")["reactions"].values()))
class Resp(io.BytesIO):
    def __init__(self, body, status=200, length=True):
        super().__init__(body); self.status = status
        self.headers = {"Content-Length": str(len(body))} if length is True else ({"Content-Length": length} if length else {})
    def __enter__(self): return self
    def __exit__(self, *a): self.close()

real_open, real_sleep = sl._open, sl.time.sleep
sl.time.sleep = lambda s: None
def stub(make):
    sl._open = lambda url: make(url)

good = json.dumps(record).encode()
other = json.dumps(dict(record, entity_id="SLM:000000652")).encode()
stub(lambda u: Resp(b"<html>maintenance</html>"))
fails(lambda: sl.entity("SLM:000000651"), sl.RequestFailed, "an HTML page is a failure")
stub(lambda u: Resp(b""))
fails(lambda: sl.entity("SLM:000000651"), sl.RequestFailed, "an empty body is a failure")
stub(lambda u: Resp(b"\xef\xbb\xbf" + good))
fails(lambda: sl.entity("SLM:000000651"), sl.RequestFailed, "a BOM is a failure")
stub(lambda u: Resp(good, length=str(len(good) + 100)))
fails(lambda: sl.entity("SLM:000000651"), sl.RequestFailed, "a truncated body is a failure")
stub(lambda u: Resp(other))
fails(lambda: sl.entity("SLM:000000651"), sl.RequestFailed, "another entity's record is a failure")
def err500(msg):
    def make(u):
        raise urllib.error.HTTPError(u, 500, "x", {}, io.BytesIO(json.dumps(msg).encode()))
    return make
def short500(u):
    body = json.dumps({"status": 500, "message": "ERROR: entity is unknown", "title": "ERROR"}).encode()
    raise urllib.error.HTTPError(u, 500, "x", {"Content-Length": str(len(body) + 100)}, io.BytesIO(body))
stub(short500)
fails(lambda: sl.entity("SLM:000000651"), sl.RequestFailed, "a truncated not-found body is a failure, not NotFound")
stub(lambda u: Resp(json.dumps(dict(record, reactions=["SLCR:000000001"])).encode()))
fails(lambda: sl.entity("SLM:000000651"), sl.RequestFailed, "a reaction list of non-objects is a failure")
stub(lambda u: Resp(json.dumps(dict(record, reactions=[one])).encode()))
check(len(sl.entity("SLM:000000651")["reactions"]) == 1, "a reaction delivered as a list is kept")
def node(i, parents):
    p = {k: dict(record["classification"]["parents"]["SLM:000000261"], entity_id=k, parent_type=t) for k, t in parents}
    return json.dumps(dict(record, entity_id=i, classification=dict(record["classification"], parents=p or []))).encode()
tree = {"SLM:000000651": node("SLM:000000651", [("SLM:000000999", "has_part"), ("SLM:000389145", None)]),
        "SLM:000000999": node("SLM:000000999", []), "SLM:000389145": node("SLM:000389145", [])}
stub(lambda u: Resp(tree[urllib.parse.unquote(u.rsplit("/", 1)[1])]))
check([x["id"] for x in sl.lineage("SLM:000000651")] == ["SLM:000000651", "SLM:000389145"], "a typed link listed first is not followed")
tree["SLM:000000651"] = node("SLM:000000651", [("SLM:000000999", None)])
fails(lambda: sl.lineage("SLM:000000651"), sl.RequestFailed, "a walk that ends anywhere but the root fails")
stub(err500({"status": 500, "message": "ERROR: database unavailable", "title": "ERROR"}))
fails(lambda: sl.entity("SLM:000000651"), sl.RequestFailed, "a different 500 is a failure, not NotFound")
row = {"from": {"id": "LMGP01010005", "name": "x"}, "to": [{"id": "SLM:000000651"}]}
stub(lambda u: Resp(json.dumps([row, dict(row, to=[{"id": "SLM:000000001"}])]).encode()))
fails(lambda: sl.map_ids(["LMGP01010005"]), sl.RequestFailed, "a repeated mapping row is a failure")
stub(lambda u: Resp(json.dumps([{"from": {"id": "LMGP01010005", "name": "x"}, "to": [{"id": "CHEBI:73001"}]}]).encode()))
fails(lambda: sl.map_ids(["LMGP01010005"]), sl.RequestFailed, "a target outside the requested namespace is a failure")
stub(lambda u: Resp(json.dumps([{"from": {"id": "LMGP01010005"}, "to": [{"id": "SLM:000000651"}]}]).encode()))
check(sl.map_ids(["LMGP01010005"]) == {"LMGP01010005": ("mapped", ["SLM:000000651"])}, "an SLM link with no source name is kept")
short = b"RHEA_ID_MASTER\tRHEA_ID_LR\tRHEA_ID_RL\tRHEA_ID_BI\n15177\t15178\t15179\t15180\n"
stub(lambda u: Resp(short, length=False))
fails(lambda: sl.rhea_directions(), sl.RequestFailed, "a one-row Rhea table sent without Content-Length is refused")
big = short + b"".join(b"%d\t%d\t%d\t%d\n" % (i, i + 1, i + 2, i + 3) for i in range(100000, 100000 + 4 * 19000, 4))
stub(lambda u: Resp(big))
fails(lambda: sl.rhea_directions(require=["32908"]), sl.RequestFailed, "a Rhea table lacking a required id is refused")
stub(lambda u: Resp(b"[]"))
fails(lambda: sl.map_ids(["LMGP01010005"]), sl.RequestFailed, "a mapping with the id missing is a failure")

os.makedirs("bad", exist_ok=True)
full = open("enzymes.tsv.gz", "rb").read()
stub(lambda u: Resp(full, length=str(len(full) + 5000)))
fails(lambda: sl.download("enzymes.tsv", "bad"), sl.RequestFailed, "a download shorter than its Content-Length is refused")
stub(lambda u: Resp(full[:-5000]))
fails(lambda: sl.download("enzymes.tsv", "bad"), sl.RequestFailed, "a truncated gzip is refused")
stub(lambda u: Resp(full, length=False))
fails(lambda: sl.download("enzymes.tsv", "bad"), sl.RequestFailed, "a download with no Content-Length is refused")
check(os.listdir("bad") == [], "nothing is left behind after a refused download")

# 8. a copy fetched by hand goes through the same verification
text = gz.decompress(full).decode("utf-8").splitlines(True)
with open("narrow.gz", "wb") as f:
    f.write(gz.compress((text[0] + "\t".join(text[1].split("\t")[:6]) + "\n").encode(), mtime=0))
fails(lambda: sl.adopt("enzymes.tsv", "narrow.gz", "bad"), sl.RequestFailed, "a hand-fetched file with short rows is refused")
import hashlib
with open("narrow.gz.json", "w") as f:          # a sidecar that matches, so only the row width is wrong
    data = open("narrow.gz", "rb").read()
    json.dump({"size": len(data), "sha256": hashlib.sha256(data).hexdigest()}, f)
fails(lambda: list(sl.rows("narrow.gz", "enzymes.tsv")), sl.RequestFailed, "rows() refuses a short row too")
with open("cut.gz", "wb") as f:
    f.write(full[:-8])                          # gzip trailer (CRC and size) removed
with open("cut.gz.json", "w") as f:
    json.dump({"size": len(full) - 8, "sha256": hashlib.sha256(full[:-8]).hexdigest()}, f)
fails(lambda: next(sl.rows("cut.gz", "enzymes.tsv")), sl.RequestFailed, "rows() yields nothing from a gzip with no trailer")
with open("enzymes.tsv.gz", "wb") as f:        # a valid gzip swapped in under the cache's good sidecar
    f.write(gz.compress(full_text := gz.decompress(full), mtime=0))
fails(lambda: next(sl.rows("enzymes.tsv.gz", "enzymes.tsv")), sl.RequestFailed, "rows() refuses a file that differs from its sidecar")
with open("plain.gz", "wb") as f:
    f.write(full)
fails(lambda: next(sl.rows("plain.gz", "enzymes.tsv")), sl.RequestFailed, "rows() refuses a file with no sidecar")
check(os.listdir("bad") == [], "nothing is installed from a refused copy")
with open("notime.gz", "wb") as f:
    f.write(gz.compress("".join(text).encode(), mtime=0))
m2 = sl.adopt("enzymes.tsv", "notime.gz", "bad")
check(m2["built"] == "unknown" and m2["rows"] == meta["rows"], "a gzip with no timestamp is adopted with build time 'unknown'")
sl._open, sl.time.sleep = real_open, real_sleep
print("all checks passed")
PYEOF
python3 -I test_swisslipids.py
```

Expected: one `ok:` line per check, then `all checks passed`. It takes about a minute.

## Sources

- SwissLipids: https://www.swisslipids.org; REST API documentation:
  https://www.swisslipids.org/#/api; downloads: https://www.swisslipids.org/#/downloads
- Aimo L, Liechti R, Hyka-Nouspikel N, et al. The SwissLipids knowledgebase for lipid biology.
  Bioinformatics 2015;31(17):2860–2866. doi:10.1093/bioinformatics/btv285 (PMID 25943471)
- Rhea directions table: https://ftp.expasy.org/databases/rhea/tsv/rhea-directions.tsv
