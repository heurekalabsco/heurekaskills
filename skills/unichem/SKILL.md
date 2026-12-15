---
name: unichem
description: Cross-reference a compound between chemistry resources (ChEMBL, PubChem, ChEBI, DrugBank, HMDB, SureChEMBL and 19 more) with EMBL-EBI UniChem (CC BY 4.0, no key) — by exact standard InChIKey, by a source's own id, or by skeleton (connectivity) with what differs reported, never by name. Returns every id per source as a set, and verifies pairwise mapping files.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, cheminformatics, chemical-structures, identifiers, data-integration]
covers: [unichem, uci, inchikey, standard inchikey, inchi, compound identifier, identifier mapping, id mapping, cross-reference, chembl id, pubchem cid, chebi id, drugbank id, hmdb id, surechembl, gtopdb, lipid maps, swisslipids, comptox, fda srs, unii, connectivity search, skeleton match, stereoisomer, salt form, protonation, isotope, embl-ebi, compound join, inchikey join]
papers: [PMID:23317286, PMID:25221628]
access: [open]
datasets: ["https://www.ebi.ac.uk/unichem/api/v1/sources/", "https://ftp.ebi.ac.uk/pub/databases/chembl/UniChem/data/wholeSourceMapping/src_id1/src1src7.txt.gz", "https://ftp.ebi.ac.uk/pub/databases/chembl/UniChem/data/wholeSourceMapping/src_id1/src1src38.txt.gz", "https://ftp.ebi.ac.uk/pub/databases/chembl/UniChem/data/LICENSE"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: UniChem REST API v1 (www.ebi.ac.uk/unichem/api/v1, 25 public sources) and the wholeSourceMapping files dated 2026-12-12 / Python 3.14.6 standard library only / macOS 27.2
  executed: 5
  unverified: 0
---

# UniChem — one compound's ids across chemistry resources

UniChem, run by EMBL-EBI's ChEMBL team, links the compound identifiers of 25 public chemistry
resources through the **standard InChIKey**. Every distinct standard InChI gets a UniChem
identifier (a **UCI**), and each source's compound ids are attached to the UCI whose structure they
carry. Ask with one InChIKey and you get that structure's id in ChEMBL, PubChem, ChEBI, DrugBank,
HMDB, the Guide to Pharmacology, SureChEMBL, LIPID MAPS, SwissLipids, Rhea and the rest, with no
name matching anywhere. UniChem's data is under **CC BY 4.0**, needs no account or key, and is
answered by a REST API and by bulk files.

What it adds next to the registry's chemistry skills:

- **One call instead of one per resource.** `pubchem`, `chembl`, `chebi-rhea` and `coconut` each
  know their own ids. UniChem answers "what is this structure called in source X" for all of them
  at once, and the reverse: which structure a ChEMBL or ChEBI id carries.
- **Near neighbours by skeleton.** A connectivity search returns the compounds that share the first
  InChIKey block (the same atoms and bonds) and says, per id, which layers differ: stereochemistry,
  charge, protonation, isotopes. That is how a stereoisomer, a charged or a labelled form of a drug
  is found, without mistaking it for the drug. It does **not** find salts whose counterion changes
  the first block: imatinib mesylate (CHEMBL1642, `YLMAHDNUQAMNNX-…`) is not returned for imatinib
  (`KTUFNOKKBVMGRW-…`), with UniChem's `searchComponents` set either way (measured 2026-12-15).
- **Whole pairwise tables.** Every source pair (ChEMBL to ChEBI, ChEMBL to PubChem, ...) is also a
  gzipped two-column file, for joining a whole dataset at once.

## Terms of use and access

- **Licence.** UniChem's data directory carries the Creative Commons Attribution 4.0 International
  licence as its `LICENSE` file (https://ftp.ebi.ac.uk/pub/databases/chembl/UniChem/data/LICENSE),
  and its README states: *"The data content in UniChem is licensed
  under a highly permissive Creative Commons license - specifically the "CC Attribution 4.0
  International License. (CC-BY 4.0)"."* (both read 2026-12-15). Commercial use is allowed.
  When you share UniChem data: credit UniChem (cite Chambers et al. 2013), keep any copyright and
  licence notices that came with it, link to the CC BY 4.0 licence and, where practicable, to
  UniChem itself, and say whether you changed the data.
- **The ids are UniChem's; the records behind them are each source's.** UniChem gives you the
  identifier `DB00945` and its link. What DrugBank says about DB00945 is under DrugBank's own terms,
  which are not open; the same holds for any source whose records you then fetch. This skill never
  fetches a source's record.
- **No key, no account.** UniChem also has private sources (`"private": true` in its source list);
  the public API returned none on 2026-12-15, and this skill reads only what the public API serves.

## How UniChem answers

- **Exact lookup** (`POST /compounds`, `type: inchikey`): one UCI, its standard InChI, and one row
  per (source, compound id). The rows are **not unique**: on 2026-12-15 aspirin's reply had 1,017
  rows for 971 distinct ids (ClinicalTrials repeated 46 of its 946 trial ids). The helper folds them
  into a set per source.
- **Several ids per source are normal.** L-alanine's standard InChIKey carries two ChEBI ids
  (CHEBI:16977, L-alanine, and CHEBI:57972, its zwitterion) and two PubChem CIDs (5950 and
  7311724), because those sources keep forms that share one standard InChI. Aspirin has two
  SureChEMBL ids. So every result is a set, and a join to "the" ChEBI id needs a rule you choose.
- **Not found** is the reply `{"compounds": [], "response": "Not found"}` with HTTP 200. UniChem
  gives the same reply for a well-formed key nobody uses and for a string that is not a key, so the
  helper refuses anything that is not a **standard** InChIKey (`[A-Z]{14}-[A-Z]{8}SA-[A-Z]`; the
  `SA` marks a standard key) before asking.
- **The key and its InChI are checked against each other.** The helper can't recompute an InChIKey
  without an InChI library, so after the key lookup it asks UniChem again with the reply's InChI
  and requires the same UCI and key back; if UniChem then says the InChI is not found, that is
  an error ("replies disagree"), not NotFound. Each exact lookup is therefore two requests.
- **The service fails intermittently.** During the build, several requests got an HTTP 500 with
  an HTML error page, or an empty body, and the same request succeeded seconds later. The
  helper retries 5xx, empty and non-JSON replies four times, then raises; it never turns a failure
  into "not found".
- **Counts come as strings.** `totalSources` was `"25"`, a string; the helper accepts integers or
  digit strings and checks them against the rows.
- **Sources change.** If a reply names a source the catalogue in hand doesn't know (or under a
  different short name), the helper reloads the source list once and tries again, then refuses.
- **Connectivity search** (`POST /connectivity`): every source id whose structure shares the first
  InChIKey block with your key, each with a `comparison` object of eleven true/false layer checks
  (`HAtoms`, `charge`, `connectivity`, `formula`, `isotope`, `isotopicExchangeableH`,
  `protonation`, `stereoDbond`, `stereoSp3`, `stereoSp3Inverted`, `stereoType`). Every row's
  `typeOfSearch` was `"match"`, so it says nothing; the flags do. A row carries no InChIKey of its
  own, and one source id can sit on several structures: the CSD crystal structure ALUCAL comes back
  several times from L-alanine's search, once with every layer equal and the others with stereo
  layers differing. So the helper marks a row `exact` only when the exact lookup lists that id **and** no
  layer differs, and it reports which flags are false without interpreting them further. UniChem
  does not document them closely; for example, D-alanine (CHEMBL66693) against L-alanine has only
  `stereoSp3Inverted` false, while its `stereoSp3` flag is true.
- **Mapping files** live at `wholeSourceMapping/src_id{A}/src{A}src{B}.txt.gz`. The first line is
  `From src:'A'<TAB>To src:'B'`, then one `id<TAB>id` pair per line. They are rebuilt in place
  (the ChEMBL files were dated 2026-12-12), with no release number and no published checksum, so
  the helper checks the whole file parses, stores it under a name carrying its sha256, and writes
  a sidecar naming that file with its size, sha256 and Last-Modified. Many-to-many is normal: 620 of 49,488 ChEMBL ids map to more than one ChEBI id.
- **Sources are numbered.** Use the numeric `sourceID`; the names are UniChem's short names
  (`chembl`, `pubchem`, `CCDC`, ...). The 25 public sources on 2026-12-15 were 1 ChEMBL, 2 DrugBank,
  3 RCSB PDB, 4 Guide to Pharmacology, 5 PDBe, 7 ChEBI, 14 FDA SRS (UNII), 15 SureChEMBL, 18 HMDB,
  22 PubChem, 24 NMRShiftDB, 28 MolPort, 31 BindingDB, 32 CompTox, 33 LIPID MAPS, 34 DrugCentral,
  37 BRENDA, 38 Rhea, 41 SwissLipids, 46 ClinicalTrials, 49 Probes&Drugs, 50 CSD (CCDC), 51 FooDB,
  53 GlyGen and 84 Wikipedia. Read them live with `sources()`, which also gives each source's last
  update; numbers that appear in older UniChem documentation (ZINC, eMolecules, ...) are gone.

## Set up

The helper is standard-library Python. Save it once; the blocks below import it.

```bash
cat > unichem.py <<'PYEOF'
"""UniChem (EMBL-EBI) client: exact InChIKey cross-references, connectivity matches, pairwise
mapping files. Standard library only. Data: CC BY 4.0."""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.request, zlib

API = "https://www.ebi.ac.uk/unichem/api/v1"
FTP = "https://ftp.ebi.ac.uk/pub/databases/chembl/UniChem/data/wholeSourceMapping"
UA = {"User-Agent": "heurekaskills-unichem/1.0 (python urllib)"}
KEY = re.compile(r"[A-Z]{14}-[A-Z]{8}SA-[A-Z]")      # standard InChIKey: second block ends in "SA"
TRIES, MAX_JSON, MAX_FILE = 4, 64 * 2**20, 512 * 2**20


def _count(v):
    """UniChem sends some totals as numbers and some as digit strings ("25")."""
    if type(v) is int and v >= 0:
        return v
    if isinstance(v, str) and v.isascii() and v.isdigit():
        return int(v)
    raise UniChemError(f"bad count {v!r}")


class UniChemError(Exception):
    """The service failed or answered with something this helper does not recognise."""


class _Stale(UniChemError):
    """A reply names a source the catalogue in hand does not know (or by another name)."""


class NotFound(UniChemError):
    """UniChem's documented reply for an unknown query: {"compounds": [], "response": "Not found"}."""


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise UniChemError(f"duplicate JSON key {k!r}")
        d[k] = v
    return d


def _bad_constant(c):
    raise UniChemError(f"non-JSON number {c}")


def _read(req, cap):
    """One request. Returns the body, checked against Content-Length and the cap."""
    with urllib.request.urlopen(req, timeout=120) as r:
        if r.status != 200:
            raise UniChemError(f"HTTP {r.status}")
        n = r.headers.get("Content-Length")
        if n is not None:
            if not (n.isascii() and n.isdigit()):
                raise UniChemError(f"bad Content-Length {n!r}")
            n = int(n)
        if n is not None and n > cap:
            raise UniChemError(f"body of {n} bytes is over the {cap}-byte cap")
        body = r.read(cap + 1)
        if len(body) > cap:
            raise UniChemError(f"body over the {cap}-byte cap")
        if n is not None and len(body) != n:
            raise UniChemError(f"short body: {len(body)} of {n} bytes")
        return body, r.headers


def _json(method, path, body=None):
    """Call the API; retry server errors, empty bodies and HTML. Returns the parsed object."""
    data = None if body is None else json.dumps(body).encode()
    last = None
    for i in range(TRIES):
        req = urllib.request.Request(API + path, data=data, method=method,
                                     headers={**UA, "Accept": "application/json",
                                              **({"Content-Type": "application/json"} if data else {})})
        try:
            raw, h = _read(req, MAX_JSON)
            ctype = (h.get("Content-Type") or "").split(";")[0].strip()
            if ctype != "application/json":
                raise UniChemError(f"content type {ctype!r}, not application/json")
            if raw.startswith(b"\xef\xbb\xbf") or not raw.strip():
                raise UniChemError("empty body or BOM")
            obj = json.loads(raw, object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
            if not isinstance(obj, dict) or not isinstance(obj.get("response"), str):
                raise UniChemError(f"reply has no 'response' string: {str(obj)[:120]}")
            return obj
        except urllib.error.HTTPError as e:
            last = UniChemError(f"HTTP {e.code} from {path}")
            if e.code < 500:
                raise last from e
        except (UniChemError, http.client.HTTPException, OSError, ValueError) as e:
            last = e if isinstance(e, UniChemError) else UniChemError(f"{type(e).__name__}: {e}")
        time.sleep(2 * (i + 1))
    raise last


def sources():
    """{sourceID: {"name", "label", "updated", "count"}} for every public source, live."""
    d = _json("GET", "/sources/")
    s = d.get("sources")
    if d["response"] != "Success" or not isinstance(s, list) or _count(d.get("totalSources")) != len(s) or not s:
        raise UniChemError(f"bad sources reply: response={d['response']!r}, totalSources={d.get('totalSources')!r}")
    out = {}
    for x in s:
        if not isinstance(x, dict):
            raise UniChemError(f"bad source row {x!r}")
        sid, name = x.get("sourceID"), x.get("name")
        if type(sid) is not int or sid < 1 or not isinstance(name, str) or not name or sid in out:
            raise UniChemError(f"bad source row {x!r}")
        out[sid] = {"name": name, "label": x.get("nameLabel"), "updated": x.get("srcLastUpdated"),
                    "count": x.get("UCICount")}
    if len({v["name"] for v in out.values()}) != len(out):
        raise UniChemError("two sources share a name")
    return out


def _ids(rows, known):
    """Group source rows into {sourceID: set(compoundId)}; every source must be known."""
    out = {}
    if not isinstance(rows, list) or not rows:
        raise UniChemError("compound has no source rows")
    for s in rows:
        if not isinstance(s, dict):
            raise UniChemError(f"bad source row {s!r}")
        sid, cid = s.get("id"), s.get("compoundId")
        if type(sid) is not int or not isinstance(cid, str) or not cid.strip():
            raise UniChemError(f"bad source row {s!r}")
        if sid not in known:
            raise _Stale(f"source {sid} is not in the sources list")
        if s.get("shortName") != known[sid]["name"]:
            raise _Stale(f"source {sid} named {s.get('shortName')!r}, sources list says {known[sid]['name']!r}")
        out.setdefault(sid, set()).add(cid)
    return out


def _fresh(known, fn):
    """Run fn(known); if a reply names a source the catalogue lacks, reload the catalogue once
    (in place) and try again. A second miss is an error."""
    try:
        return fn(known)
    except _Stale:
        known.clear()
        known.update(sources())
    try:
        return fn(known)
    except _Stale as e:
        raise UniChemError(f"{e} (after reloading the sources list)") from None


def _compounds(body):
    d = _json("POST", "/compounds", body)
    c = d.get("compounds")
    if d["response"] == "Not found":
        if c != [] or set(d) != {"compounds", "response"}:
            raise UniChemError(f"'Not found' reply with unexpected content: {str(d)[:160]}")
        raise NotFound(f"UniChem has no compound for {body['compound']!r}")
    if d["response"] != "Success" or not isinstance(c, list) or not c or _count(d.get("totalCompounds")) != len(c):
        raise UniChemError(f"bad compounds reply: response={d['response']!r}, totalCompounds={d.get('totalCompounds')!r}")
    if d.get("notFound") not in ([], None):
        raise UniChemError(f"reply lists notFound items: {d['notFound']!r}")
    if not all(isinstance(x, dict) for x in c):
        raise UniChemError("a compound entry is not an object")
    return c


def by_inchikey(key, known=None):
    """Exact standard-InChIKey lookup. Returns {"uci", "inchikey", "inchi", "ids": {sourceID: set}}."""
    if not isinstance(key, str) or not KEY.fullmatch(key):
        raise ValueError(f"not a standard InChIKey: {key!r}")
    known = sources() if known is None else known
    c = _one(_compounds({"type": "inchikey", "compound": key}), key)
    inchi = c["inchi"]["inchi"]
    # The key and the InChI sit in one record, but nothing here can recompute a key from an InChI.
    # Ask UniChem the other way: the InChI must come back as the same UCI and key.
    try:
        back = _one(_compounds({"type": "inchi", "compound": inchi}), key)
    except NotFound:
        raise UniChemError(f"UniChem replies disagree: {key} was found, its own InChI was not") from None
    if back["uci"] != c["uci"] or back["inchi"]["inchi"] != inchi:
        raise UniChemError(f"the InChI in the reply for {key} does not map back to it")
    return {"uci": c["uci"], "inchikey": key, "inchi": inchi,
            "ids": _fresh(known, lambda k: _ids(c.get("sources"), k))}


def _one(c, key):
    """The single compound record for `key`, with a UCI and a standard InChI."""
    if len(c) != 1:
        raise UniChemError(f"{len(c)} compounds for one InChIKey")
    c = c[0]
    if c.get("standardInchiKey") != key:
        raise UniChemError(f"asked for {key}, reply is for {c.get('standardInchiKey')!r}")
    if type(c.get("uci")) is not int or c["uci"] < 1:
        raise UniChemError(f"bad UCI {c.get('uci')!r}")
    inchi = c.get("inchi")
    if not isinstance(inchi, dict) or not isinstance(inchi.get("inchi"), str) or not inchi["inchi"].startswith("InChI=1S/"):
        raise UniChemError(f"bad standard InChI {inchi!r}")
    return c


def by_source_id(source_id, compound_id, known=None):
    """Which standard InChIKeys does this source's compound id carry? Returns a sorted list."""
    known = sources() if known is None else known
    if type(source_id) is not int or source_id not in known:
        raise ValueError(f"unknown source {source_id!r} (source ids are integers from sources())")
    if not isinstance(compound_id, str) or not compound_id.strip():
        raise ValueError("compound id must be a non-empty string")
    c = _compounds({"type": "sourceID", "compound": compound_id, "sourceID": source_id})
    keys = []
    for x in c:
        k = x.get("standardInchiKey")
        if not isinstance(k, str) or not KEY.fullmatch(k):
            raise UniChemError(f"bad InChIKey {k!r}")
        if compound_id not in _fresh(known, lambda k: _ids(x.get("sources"), k)).get(source_id, set()):
            raise UniChemError(f"{k} does not list {compound_id} under source {source_id}")
        keys.append(k)
    if len(set(keys)) != len(keys):
        raise UniChemError("the same InChIKey twice")
    return sorted(keys)


FLAGS = {"HAtoms", "charge", "connectivity", "formula", "isotope", "isotopicExchangeableH",
         "protonation", "stereoDbond", "stereoSp3", "stereoSp3Inverted", "stereoType"}


def connectivity(key, known=None):
    """Source ids whose structure shares the first InChIKey block (the skeleton) with `key`.
    Rows: (sourceID, compoundId, exact, differing_flags). A row carries no InChIKey of its own, so
    `exact` is True only when the exact-key lookup lists that id AND no comparison layer differs;
    an id attached to several structures gives one row per structure. Flags are reported raw."""
    if not isinstance(key, str) or not KEY.fullmatch(key):
        raise ValueError(f"not a standard InChIKey: {key!r}")
    known = sources() if known is None else known
    exact = by_inchikey(key, known)["ids"]
    d = _json("POST", "/connectivity", {"type": "inchikey", "compound": key, "searchComponents": False})
    if d["response"] != "Success":
        raise UniChemError(f"connectivity reply {d['response']!r}")
    sc, rows = d.get("searchedCompound") or {}, d.get("sources")
    if sc.get("standardInchiKey") != key:
        raise UniChemError(f"connectivity reply is for {sc.get('standardInchiKey')!r}, not {key}")
    if not isinstance(rows, list) or _count(d.get("totalSources")) != len(rows) or not rows:
        raise UniChemError("connectivity row count does not match totalSources")
    out = set()
    for s in rows:
        if not isinstance(s, dict):
            raise UniChemError(f"bad connectivity row {s!r}")
        f = s.get("comparison")
        if not isinstance(f, dict) or set(f) != FLAGS or not all(type(v) is bool for v in f.values()):
            raise UniChemError(f"bad comparison flags {f!r}")
        if f["connectivity"] is not True:
            raise UniChemError(f"row without a connectivity match: {s!r}")
        sid = next(iter(_fresh(known, lambda k: _ids([s], k))))
        cid = s["compoundId"]
        differs = tuple(sorted(k for k, v in f.items() if not v))
        out.add((sid, cid, cid in exact.get(sid, set()) and not differs, differs))
    for sid, cids in exact.items():
        for cid in cids:
            if not any(r[0] == sid and r[1] == cid and r[2] for r in out):
                raise UniChemError(f"exact match {sid}:{cid} has no identical row in the connectivity reply")
    return sorted(out)


def mapping(src_from, src_to, dest="."):
    """Download UniChem's pairwise file src{a}src{b}.txt.gz, verify it parses whole, cache it, and
    return {from_id: set(to_ids)}. The file is stored under a name carrying its sha256, and a
    sidecar written last names that file, so a payload and its fingerprint always come as a pair.
    Rolling files: the sidecar's Last-Modified and sha256 record which copy you used."""
    for s in (src_from, src_to):
        if type(s) is not int or s < 1:
            raise ValueError(f"source ids are positive integers, got {s!r}")
    stem = f"src{src_from}src{src_to}"
    url = f"{FTP}/src_id{src_from}/{stem}.txt.gz"
    meta = os.path.join(dest, f"{stem}.txt.gz.unichem.json")
    old = None
    try:
        with open(meta) as f:
            m = json.load(f)
        if not isinstance(m, dict) or not isinstance(m.get("file"), str) \
                or not re.fullmatch(re.escape(stem) + r"\.[0-9a-f]{64}\.txt\.gz", m["file"]):
            raise UniChemError("malformed sidecar")
        old = m["file"]
        with open(os.path.join(dest, old), "rb") as f:
            raw = f.read(MAX_FILE + 1)
        if (m.get("url") == url and len(raw) == m.get("size")
                and hashlib.sha256(raw).hexdigest() == m.get("sha256") == old[len(stem) + 1:-7]):
            return _parse(raw, src_from, src_to)
    except (OSError, ValueError, UniChemError):
        pass                                       # no cache, or a damaged one: fetch below
    last = None
    for i in range(TRIES):
        try:
            raw, h = _read(urllib.request.Request(url, headers=UA), MAX_FILE)
            if h.get("Content-Length") is None:
                raise UniChemError("no Content-Length; cannot check the download is whole")
            table = _parse(raw, src_from, src_to)
            break
        except urllib.error.HTTPError as e:
            last = UniChemError(f"HTTP {e.code} for {url}")
            if e.code == 404:
                raise NotFound(f"no mapping file {stem}.txt.gz") from e
        except (UniChemError, http.client.HTTPException, OSError) as e:
            last = e if isinstance(e, UniChemError) else UniChemError(f"{type(e).__name__}: {e}")
        time.sleep(2 * (i + 1))
    else:
        raise last
    sha = hashlib.sha256(raw).hexdigest()
    name = f"{stem}.{sha}.txt.gz"
    os.makedirs(dest, exist_ok=True)
    for target, data in ((os.path.join(dest, name), raw), (meta, json.dumps({
            "file": name, "url": url, "size": len(raw), "sha256": sha,
            "last_modified": h.get("Last-Modified"), "etag": h.get("ETag"),
            "rows": sum(len(v) for v in table.values())}, indent=1).encode())):
        fd, tmp = tempfile.mkstemp(dir=dest, prefix=".unichem-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    if old and old != name:
        try:
            os.unlink(os.path.join(dest, old))     # the copy the sidecar no longer names
        except OSError:
            pass
    return table


def _parse(raw, a, b):
    """Decompress the whole file and check every line; return {from_id: set(to_ids)}."""
    try:
        text = gzip.decompress(raw).decode("utf-8")
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise UniChemError(f"mapping file is not whole gzip UTF-8 text: {e}") from e
    lines = text.split("\n")
    if lines[-1] == "":
        lines.pop()
    if not lines or lines[0] != f"From src:'{a}'\tTo src:'{b}'":
        raise UniChemError(f"unexpected header {lines[0] if lines else None!r}")
    out = {}
    for n, line in enumerate(lines[1:], 2):
        f = line.split("\t")
        if len(f) != 2 or not f[0].strip() or not f[1].strip() or f[0] != f[0].strip() or f[1] != f[1].strip():
            raise UniChemError(f"line {n} is not two ids: {line!r}")
        out.setdefault(f[0], set()).add(f[1])
    if not out:
        raise UniChemError("mapping file has a header and no rows")
    return out
PYEOF
python3 -c "import unichem; print('unichem helper ready')"
```

## Look up a compound

By InChIKey, and back from a source's own id. `sources()` is one request; pass its result to
the other calls so they don't fetch it again.

```python
import unichem as u

known = u.sources()                       # live: {sourceID: name, label, last update, count}
print(f"{len(known)} public sources")

for key in ("BSYNRYMUTXBXSQ-UHFFFAOYSA-N",    # aspirin
            "QNAYBMKLOCPYGJ-REOHCLBHSA-N"):   # L-alanine
    hit = u.by_inchikey(key, known)
    print(key, "UCI", hit["uci"])
    for sid in (1, 2, 7, 22):              # ChEMBL, DrugBank, ChEBI, PubChem
        print(f"  {known[sid]['label']:>9}: {', '.join(sorted(hit['ids'].get(sid, ())) or '-')}")

print(u.by_source_id(1, "CHEMBL25", known))   # ChEMBL id -> standard InChIKey(s)

try:
    u.by_inchikey("AAAAAAAAAAAAAA-UHFFFAOYSA-N", known)
except u.NotFound as e:
    print("NotFound:", e)
```

Output on 2026-12-15:

```text
25 public sources
BSYNRYMUTXBXSQ-UHFFFAOYSA-N UCI 161671
     ChEMBL: CHEMBL25
   DrugBank: DB00945
      ChEBI: CHEBI:15365
    PubChem: 2244
QNAYBMKLOCPYGJ-REOHCLBHSA-N UCI 603136
     ChEMBL: CHEMBL279597
   DrugBank: DB00160
      ChEBI: CHEBI:16977, CHEBI:57972
    PubChem: 5950, 7311724
['BSYNRYMUTXBXSQ-UHFFFAOYSA-N']
NotFound: UniChem has no compound for 'AAAAAAAAAAAAAA-UHFFFAOYSA-N'
```

## Find forms of the same skeleton

`connectivity()` returns `(sourceID, compoundId, exact, differing_flags)` rows. Use it to find a
stereoisomer, a charged or a labelled form, and keep the flags with the result: none of these rows
is the queried compound unless `exact` is True. Salts whose counterion changes the first block
are not in it; find those through the source (for example `chembl`'s parent–salt links).

```python
import collections, unichem as u

known = u.sources()
rows = u.connectivity("QNAYBMKLOCPYGJ-REOHCLBHSA-N", known)   # L-alanine
print(len(rows), "source ids share the skeleton;", sum(r[2] for r in rows), "are exact")
for sid, cid, exact, differs in rows:
    if sid == 1:                                              # ChEMBL only
        print(f"  {cid:<14} exact={exact!s:<5} differs in: {', '.join(differs) or '-'}")
print(collections.Counter(d for *_, e, ds in rows if not e for d in ds).most_common(4))
```

Output on 2026-12-15:

```text
275 source ids share the skeleton; 37 are exact
  CHEMBL279597   exact=True  differs in: -
  CHEMBL66693    exact=False differs in: stereoSp3Inverted
[('isotope', 161), ('stereoSp3Inverted', 151), ('stereoSp3', 92), ('stereoType', 92)]
```

Connectivity replies are large for common skeletons (aspirin: 998 distinct ids, about 2 minutes
with retries on 2026-12-15).

## Get the files

For a whole dataset, use the pairwise file instead of one request per compound. `mapping(A, B)`
downloads `src{A}src{B}.txt.gz`, checks it decompresses whole and that every line is two ids,
stores it as `src{A}src{B}.<sha256>.txt.gz` and then writes the sidecar naming it (each through a
temporary file), and returns `{A_id: set(B_ids)}`. Because the sidecar is written last and names
the file by its hash, a payload and its fingerprint always come as a pair, even if two downloads
overlap. A cached copy is reused only while it matches its sidecar; a missing, malformed or
mismatched sidecar means a fresh download, and a failed download leaves the old pair untouched. The files are rebuilt in place, so the sidecar's
Last-Modified and sha256 are the only record of which copy you used.

```python
import json, unichem as u

m = u.mapping(1, 7, "unichem_maps")      # ChEMBL -> ChEBI, the whole pairwise file
print(len(m), "ChEMBL ids;", sum(len(v) > 1 for v in m.values()), "map to more than one ChEBI id")
print("CHEMBL25 ->", sorted(m["CHEMBL25"]))
meta = json.load(open("unichem_maps/src1src7.txt.gz.unichem.json"))
print({k: meta[k] for k in ("size", "rows", "last_modified")}, meta["sha256"][:12])
```

Output on 2026-12-15:

```text
49488 ChEMBL ids; 620 map to more than one ChEBI id
CHEMBL25 -> ['CHEBI:15365']
{'size': 371782, 'rows': 50141, 'last_modified': 'Sat, 12 Dec 2026 21:28:02 GMT'} 491e9c4b14ed
```

Large pairs are large: ChEMBL to PubChem (`src1src22`) was 22 MB compressed. The helper caps a
download at 512 MB.

## Joining to other skills

- **Join on the full standard InChIKey**, never on a name or on the first block alone. A
  first-block match is a skeleton match (see *Find forms of the same skeleton*); use it to find
  candidates, then decide.
- **`pubchem`:** UniChem's PubChem ids are CIDs (`2244`). Several CIDs per key happen (L-alanine:
  5950 and 7311724); PubChem's own parent and component rules are in that skill.
- **`chembl`:** UniChem's ChEMBL ids are molecule ChEMBL ids (`CHEMBL25`). ChEMBL keeps salts as
  separate molecules with their own keys; that skill covers its parent–salt links.
- **`chebi-rhea`:** ChEBI ids come with the `CHEBI:` prefix. Source 38 (Rhea) maps ChEMBL ids to
  the ChEBI ids Rhea uses, and also to `POLYMER:` ids.
- **`coconut`:** COCONUT is not a UniChem source. Join a COCONUT InChIKey to UniChem with
  `by_inchikey`; COCONUT's own CNP ids come only from COCONUT.
- **`datamol`:** to compute a standard InChIKey from a structure before asking UniChem. UniChem
  indexes the **standard** InChIKey only; a non-standard key (from InChI options such as fixed-H)
  will not match.

## Try it

**Data:** the live UniChem API and the ChEMBL-to-Rhea mapping file (`src1src38.txt.gz`, under
1 KB). **Run:** the block writes the helper and its checks in a fresh directory and runs them; it
needs network access and takes one to three minutes, mostly server retries. **Expect:** the
stubbed part feeds the helper bad replies (HTML 500s, short and empty bodies, BOMs, duplicate JSON
keys, NaN, wrong counts, a reply for another key, unknown sources, malformed mapping files, a
damaged cache) and checks each is refused with its reason, and that a good file is never lost.
The live part checks durable facts: the aspirin and L-alanine ids above, that CHEMBL66693 carries
D-alanine's key and comes back from L-alanine's connectivity search as not exact, an unused key is
NotFound, and CHEMBL165 maps to CHEBI:45713 in the Rhea file. The checks use explicit tests, not
`assert`, so they also run under `python3 -O`. On 2026-12-15 each of 56 single-check mutations of
the helper (every guard listed in the dev harness, including the UCI type check and the InChI
round trip) was applied in turn, and the stubbed part failed every time.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > unichem.py <<'PYEOF'
"""UniChem (EMBL-EBI) client: exact InChIKey cross-references, connectivity matches, pairwise
mapping files. Standard library only. Data: CC BY 4.0."""
import gzip, hashlib, http.client, json, os, re, tempfile, time, urllib.error, urllib.request, zlib

API = "https://www.ebi.ac.uk/unichem/api/v1"
FTP = "https://ftp.ebi.ac.uk/pub/databases/chembl/UniChem/data/wholeSourceMapping"
UA = {"User-Agent": "heurekaskills-unichem/1.0 (python urllib)"}
KEY = re.compile(r"[A-Z]{14}-[A-Z]{8}SA-[A-Z]")      # standard InChIKey: second block ends in "SA"
TRIES, MAX_JSON, MAX_FILE = 4, 64 * 2**20, 512 * 2**20


def _count(v):
    """UniChem sends some totals as numbers and some as digit strings ("25")."""
    if type(v) is int and v >= 0:
        return v
    if isinstance(v, str) and v.isascii() and v.isdigit():
        return int(v)
    raise UniChemError(f"bad count {v!r}")


class UniChemError(Exception):
    """The service failed or answered with something this helper does not recognise."""


class _Stale(UniChemError):
    """A reply names a source the catalogue in hand does not know (or by another name)."""


class NotFound(UniChemError):
    """UniChem's documented reply for an unknown query: {"compounds": [], "response": "Not found"}."""


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise UniChemError(f"duplicate JSON key {k!r}")
        d[k] = v
    return d


def _bad_constant(c):
    raise UniChemError(f"non-JSON number {c}")


def _read(req, cap):
    """One request. Returns the body, checked against Content-Length and the cap."""
    with urllib.request.urlopen(req, timeout=120) as r:
        if r.status != 200:
            raise UniChemError(f"HTTP {r.status}")
        n = r.headers.get("Content-Length")
        if n is not None:
            if not (n.isascii() and n.isdigit()):
                raise UniChemError(f"bad Content-Length {n!r}")
            n = int(n)
        if n is not None and n > cap:
            raise UniChemError(f"body of {n} bytes is over the {cap}-byte cap")
        body = r.read(cap + 1)
        if len(body) > cap:
            raise UniChemError(f"body over the {cap}-byte cap")
        if n is not None and len(body) != n:
            raise UniChemError(f"short body: {len(body)} of {n} bytes")
        return body, r.headers


def _json(method, path, body=None):
    """Call the API; retry server errors, empty bodies and HTML. Returns the parsed object."""
    data = None if body is None else json.dumps(body).encode()
    last = None
    for i in range(TRIES):
        req = urllib.request.Request(API + path, data=data, method=method,
                                     headers={**UA, "Accept": "application/json",
                                              **({"Content-Type": "application/json"} if data else {})})
        try:
            raw, h = _read(req, MAX_JSON)
            ctype = (h.get("Content-Type") or "").split(";")[0].strip()
            if ctype != "application/json":
                raise UniChemError(f"content type {ctype!r}, not application/json")
            if raw.startswith(b"\xef\xbb\xbf") or not raw.strip():
                raise UniChemError("empty body or BOM")
            obj = json.loads(raw, object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
            if not isinstance(obj, dict) or not isinstance(obj.get("response"), str):
                raise UniChemError(f"reply has no 'response' string: {str(obj)[:120]}")
            return obj
        except urllib.error.HTTPError as e:
            last = UniChemError(f"HTTP {e.code} from {path}")
            if e.code < 500:
                raise last from e
        except (UniChemError, http.client.HTTPException, OSError, ValueError) as e:
            last = e if isinstance(e, UniChemError) else UniChemError(f"{type(e).__name__}: {e}")
        time.sleep(2 * (i + 1))
    raise last


def sources():
    """{sourceID: {"name", "label", "updated", "count"}} for every public source, live."""
    d = _json("GET", "/sources/")
    s = d.get("sources")
    if d["response"] != "Success" or not isinstance(s, list) or _count(d.get("totalSources")) != len(s) or not s:
        raise UniChemError(f"bad sources reply: response={d['response']!r}, totalSources={d.get('totalSources')!r}")
    out = {}
    for x in s:
        if not isinstance(x, dict):
            raise UniChemError(f"bad source row {x!r}")
        sid, name = x.get("sourceID"), x.get("name")
        if type(sid) is not int or sid < 1 or not isinstance(name, str) or not name or sid in out:
            raise UniChemError(f"bad source row {x!r}")
        out[sid] = {"name": name, "label": x.get("nameLabel"), "updated": x.get("srcLastUpdated"),
                    "count": x.get("UCICount")}
    if len({v["name"] for v in out.values()}) != len(out):
        raise UniChemError("two sources share a name")
    return out


def _ids(rows, known):
    """Group source rows into {sourceID: set(compoundId)}; every source must be known."""
    out = {}
    if not isinstance(rows, list) or not rows:
        raise UniChemError("compound has no source rows")
    for s in rows:
        if not isinstance(s, dict):
            raise UniChemError(f"bad source row {s!r}")
        sid, cid = s.get("id"), s.get("compoundId")
        if type(sid) is not int or not isinstance(cid, str) or not cid.strip():
            raise UniChemError(f"bad source row {s!r}")
        if sid not in known:
            raise _Stale(f"source {sid} is not in the sources list")
        if s.get("shortName") != known[sid]["name"]:
            raise _Stale(f"source {sid} named {s.get('shortName')!r}, sources list says {known[sid]['name']!r}")
        out.setdefault(sid, set()).add(cid)
    return out


def _fresh(known, fn):
    """Run fn(known); if a reply names a source the catalogue lacks, reload the catalogue once
    (in place) and try again. A second miss is an error."""
    try:
        return fn(known)
    except _Stale:
        known.clear()
        known.update(sources())
    try:
        return fn(known)
    except _Stale as e:
        raise UniChemError(f"{e} (after reloading the sources list)") from None


def _compounds(body):
    d = _json("POST", "/compounds", body)
    c = d.get("compounds")
    if d["response"] == "Not found":
        if c != [] or set(d) != {"compounds", "response"}:
            raise UniChemError(f"'Not found' reply with unexpected content: {str(d)[:160]}")
        raise NotFound(f"UniChem has no compound for {body['compound']!r}")
    if d["response"] != "Success" or not isinstance(c, list) or not c or _count(d.get("totalCompounds")) != len(c):
        raise UniChemError(f"bad compounds reply: response={d['response']!r}, totalCompounds={d.get('totalCompounds')!r}")
    if d.get("notFound") not in ([], None):
        raise UniChemError(f"reply lists notFound items: {d['notFound']!r}")
    if not all(isinstance(x, dict) for x in c):
        raise UniChemError("a compound entry is not an object")
    return c


def by_inchikey(key, known=None):
    """Exact standard-InChIKey lookup. Returns {"uci", "inchikey", "inchi", "ids": {sourceID: set}}."""
    if not isinstance(key, str) or not KEY.fullmatch(key):
        raise ValueError(f"not a standard InChIKey: {key!r}")
    known = sources() if known is None else known
    c = _one(_compounds({"type": "inchikey", "compound": key}), key)
    inchi = c["inchi"]["inchi"]
    # The key and the InChI sit in one record, but nothing here can recompute a key from an InChI.
    # Ask UniChem the other way: the InChI must come back as the same UCI and key.
    try:
        back = _one(_compounds({"type": "inchi", "compound": inchi}), key)
    except NotFound:
        raise UniChemError(f"UniChem replies disagree: {key} was found, its own InChI was not") from None
    if back["uci"] != c["uci"] or back["inchi"]["inchi"] != inchi:
        raise UniChemError(f"the InChI in the reply for {key} does not map back to it")
    return {"uci": c["uci"], "inchikey": key, "inchi": inchi,
            "ids": _fresh(known, lambda k: _ids(c.get("sources"), k))}


def _one(c, key):
    """The single compound record for `key`, with a UCI and a standard InChI."""
    if len(c) != 1:
        raise UniChemError(f"{len(c)} compounds for one InChIKey")
    c = c[0]
    if c.get("standardInchiKey") != key:
        raise UniChemError(f"asked for {key}, reply is for {c.get('standardInchiKey')!r}")
    if type(c.get("uci")) is not int or c["uci"] < 1:
        raise UniChemError(f"bad UCI {c.get('uci')!r}")
    inchi = c.get("inchi")
    if not isinstance(inchi, dict) or not isinstance(inchi.get("inchi"), str) or not inchi["inchi"].startswith("InChI=1S/"):
        raise UniChemError(f"bad standard InChI {inchi!r}")
    return c


def by_source_id(source_id, compound_id, known=None):
    """Which standard InChIKeys does this source's compound id carry? Returns a sorted list."""
    known = sources() if known is None else known
    if type(source_id) is not int or source_id not in known:
        raise ValueError(f"unknown source {source_id!r} (source ids are integers from sources())")
    if not isinstance(compound_id, str) or not compound_id.strip():
        raise ValueError("compound id must be a non-empty string")
    c = _compounds({"type": "sourceID", "compound": compound_id, "sourceID": source_id})
    keys = []
    for x in c:
        k = x.get("standardInchiKey")
        if not isinstance(k, str) or not KEY.fullmatch(k):
            raise UniChemError(f"bad InChIKey {k!r}")
        if compound_id not in _fresh(known, lambda k: _ids(x.get("sources"), k)).get(source_id, set()):
            raise UniChemError(f"{k} does not list {compound_id} under source {source_id}")
        keys.append(k)
    if len(set(keys)) != len(keys):
        raise UniChemError("the same InChIKey twice")
    return sorted(keys)


FLAGS = {"HAtoms", "charge", "connectivity", "formula", "isotope", "isotopicExchangeableH",
         "protonation", "stereoDbond", "stereoSp3", "stereoSp3Inverted", "stereoType"}


def connectivity(key, known=None):
    """Source ids whose structure shares the first InChIKey block (the skeleton) with `key`.
    Rows: (sourceID, compoundId, exact, differing_flags). A row carries no InChIKey of its own, so
    `exact` is True only when the exact-key lookup lists that id AND no comparison layer differs;
    an id attached to several structures gives one row per structure. Flags are reported raw."""
    if not isinstance(key, str) or not KEY.fullmatch(key):
        raise ValueError(f"not a standard InChIKey: {key!r}")
    known = sources() if known is None else known
    exact = by_inchikey(key, known)["ids"]
    d = _json("POST", "/connectivity", {"type": "inchikey", "compound": key, "searchComponents": False})
    if d["response"] != "Success":
        raise UniChemError(f"connectivity reply {d['response']!r}")
    sc, rows = d.get("searchedCompound") or {}, d.get("sources")
    if sc.get("standardInchiKey") != key:
        raise UniChemError(f"connectivity reply is for {sc.get('standardInchiKey')!r}, not {key}")
    if not isinstance(rows, list) or _count(d.get("totalSources")) != len(rows) or not rows:
        raise UniChemError("connectivity row count does not match totalSources")
    out = set()
    for s in rows:
        if not isinstance(s, dict):
            raise UniChemError(f"bad connectivity row {s!r}")
        f = s.get("comparison")
        if not isinstance(f, dict) or set(f) != FLAGS or not all(type(v) is bool for v in f.values()):
            raise UniChemError(f"bad comparison flags {f!r}")
        if f["connectivity"] is not True:
            raise UniChemError(f"row without a connectivity match: {s!r}")
        sid = next(iter(_fresh(known, lambda k: _ids([s], k))))
        cid = s["compoundId"]
        differs = tuple(sorted(k for k, v in f.items() if not v))
        out.add((sid, cid, cid in exact.get(sid, set()) and not differs, differs))
    for sid, cids in exact.items():
        for cid in cids:
            if not any(r[0] == sid and r[1] == cid and r[2] for r in out):
                raise UniChemError(f"exact match {sid}:{cid} has no identical row in the connectivity reply")
    return sorted(out)


def mapping(src_from, src_to, dest="."):
    """Download UniChem's pairwise file src{a}src{b}.txt.gz, verify it parses whole, cache it, and
    return {from_id: set(to_ids)}. The file is stored under a name carrying its sha256, and a
    sidecar written last names that file, so a payload and its fingerprint always come as a pair.
    Rolling files: the sidecar's Last-Modified and sha256 record which copy you used."""
    for s in (src_from, src_to):
        if type(s) is not int or s < 1:
            raise ValueError(f"source ids are positive integers, got {s!r}")
    stem = f"src{src_from}src{src_to}"
    url = f"{FTP}/src_id{src_from}/{stem}.txt.gz"
    meta = os.path.join(dest, f"{stem}.txt.gz.unichem.json")
    old = None
    try:
        with open(meta) as f:
            m = json.load(f)
        if not isinstance(m, dict) or not isinstance(m.get("file"), str) \
                or not re.fullmatch(re.escape(stem) + r"\.[0-9a-f]{64}\.txt\.gz", m["file"]):
            raise UniChemError("malformed sidecar")
        old = m["file"]
        with open(os.path.join(dest, old), "rb") as f:
            raw = f.read(MAX_FILE + 1)
        if (m.get("url") == url and len(raw) == m.get("size")
                and hashlib.sha256(raw).hexdigest() == m.get("sha256") == old[len(stem) + 1:-7]):
            return _parse(raw, src_from, src_to)
    except (OSError, ValueError, UniChemError):
        pass                                       # no cache, or a damaged one: fetch below
    last = None
    for i in range(TRIES):
        try:
            raw, h = _read(urllib.request.Request(url, headers=UA), MAX_FILE)
            if h.get("Content-Length") is None:
                raise UniChemError("no Content-Length; cannot check the download is whole")
            table = _parse(raw, src_from, src_to)
            break
        except urllib.error.HTTPError as e:
            last = UniChemError(f"HTTP {e.code} for {url}")
            if e.code == 404:
                raise NotFound(f"no mapping file {stem}.txt.gz") from e
        except (UniChemError, http.client.HTTPException, OSError) as e:
            last = e if isinstance(e, UniChemError) else UniChemError(f"{type(e).__name__}: {e}")
        time.sleep(2 * (i + 1))
    else:
        raise last
    sha = hashlib.sha256(raw).hexdigest()
    name = f"{stem}.{sha}.txt.gz"
    os.makedirs(dest, exist_ok=True)
    for target, data in ((os.path.join(dest, name), raw), (meta, json.dumps({
            "file": name, "url": url, "size": len(raw), "sha256": sha,
            "last_modified": h.get("Last-Modified"), "etag": h.get("ETag"),
            "rows": sum(len(v) for v in table.values())}, indent=1).encode())):
        fd, tmp = tempfile.mkstemp(dir=dest, prefix=".unichem-")
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
            os.replace(tmp, target)
        except BaseException:
            if os.path.exists(tmp):
                os.unlink(tmp)
            raise
    if old and old != name:
        try:
            os.unlink(os.path.join(dest, old))     # the copy the sidecar no longer names
        except OSError:
            pass
    return table


def _parse(raw, a, b):
    """Decompress the whole file and check every line; return {from_id: set(to_ids)}."""
    try:
        text = gzip.decompress(raw).decode("utf-8")
    except (OSError, EOFError, zlib.error, UnicodeDecodeError) as e:
        raise UniChemError(f"mapping file is not whole gzip UTF-8 text: {e}") from e
    lines = text.split("\n")
    if lines[-1] == "":
        lines.pop()
    if not lines or lines[0] != f"From src:'{a}'\tTo src:'{b}'":
        raise UniChemError(f"unexpected header {lines[0] if lines else None!r}")
    out = {}
    for n, line in enumerate(lines[1:], 2):
        f = line.split("\t")
        if len(f) != 2 or not f[0].strip() or not f[1].strip() or f[0] != f[0].strip() or f[1] != f[1].strip():
            raise UniChemError(f"line {n} is not two ids: {line!r}")
        out.setdefault(f[0], set()).add(f[1])
    if not out:
        raise UniChemError("mapping file has a header and no rows")
    return out
PYEOF
cat > test_unichem.py <<'PYEOF'
"""Checks for unichem.py: stubbed failure cases first, then live facts (measured 2026-12-15)."""
import email.message, gzip, hashlib, io, json, os, shutil, sys, tempfile, urllib.error
import unichem as u

ASPIRIN, L_ALA, D_ALA = "BSYNRYMUTXBXSQ-UHFFFAOYSA-N", "QNAYBMKLOCPYGJ-REOHCLBHSA-N", "QNAYBMKLOCPYGJ-UWTATZPHSA-N"
n_ok = 0


def ok(msg):
    global n_ok
    n_ok += 1
    print("ok  ", msg)


def need(cond, msg):
    """A check that runs whatever Python's -O setting (an assert statement would be skipped)."""
    if not cond:
        raise AssertionError(msg)


def raises(exc, fn, *a, text=""):
    try:
        fn(*a)
    except Exception as e:
        if type(e) is not exc:
            raise AssertionError(f"expected {exc.__name__}, got {type(e).__name__}: {e}") from e
        if text not in str(e):
            raise AssertionError(f"{exc.__name__} message {str(e)!r} lacks {text!r}") from e
        return e
    raise AssertionError(f"expected {exc.__name__}, nothing raised")


class Resp:
    def __init__(self, body, ctype="application/json", status=200, length=True, extra=None):
        self.body = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.status = status
        self.headers = email.message.Message()
        if ctype:
            self.headers["Content-Type"] = ctype
        if length is True:
            self.headers["Content-Length"] = str(len(self.body))
        elif length is not None:
            self.headers["Content-Length"] = str(length)
        for k, v in (extra or {}).items():
            self.headers[k] = v
        self._f = io.BytesIO(self.body)

    def read(self, n=-1):
        return self._f.read(n)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


class Net:
    """Serves queued replies; each item is a Resp or an exception. Records the URLs asked for."""
    def __init__(self, *items):
        self.items, self.urls = list(items), []

    def __call__(self, req, timeout=None):
        self.urls.append((req.get_method(), req.full_url, req.data))
        if not self.items:
            raise AssertionError(f"unexpected request {req.full_url}")
        x = self.items.pop(0)
        if isinstance(x, BaseException):
            raise x
        x._f = io.BytesIO(x.body)              # a reply reused in a list is served whole each time
        return x


def use(*items):
    net = Net(*items)
    u.urllib.request.urlopen = net
    return net


SRC = {"response": "Success", "totalSources": "2", "sources": [
    {"sourceID": 1, "name": "chembl", "nameLabel": "ChEMBL", "srcLastUpdated": "x", "UCICount": 1},
    {"sourceID": 7, "name": "chebi", "nameLabel": "ChEBI", "srcLastUpdated": "x", "UCICount": 1}]}
KNOWN = {1: {"name": "chembl"}, 7: {"name": "chebi"}}
INCHI = {"inchi": "InChI=1S/C9H8O4/c1-6(10)13-8-5-3-2-4-7(8)9(11)12/h2-5H,1H3,(H,11,12)"}


def comp(key=ASPIRIN, rows=None, total=1, extra=None):
    c = {"uci": 161671, "standardInchiKey": key, "inchi": INCHI,
         "sources": rows if rows is not None else [{"id": 1, "shortName": "chembl", "compoundId": "CHEMBL25"},
                                                    {"id": 7, "shortName": "chebi", "compoundId": "CHEBI:15365"},
                                                    {"id": 7, "shortName": "chebi", "compoundId": "CHEBI:15365"}]}
    d = {"response": "Success", "totalCompounds": total, "compounds": [c], "notFound": []}
    d.update(extra or {})
    return d


ALL_TRUE = {f: True for f in u.FLAGS}


def conn(rows, key=ASPIRIN, total=None):
    return {"response": "Success", "searchedCompound": {"standardInchiKey": key},
            "totalSources": len(rows) if total is None else total, "sources": rows}


def crow(sid, name, cid, **off):
    return {"id": sid, "shortName": name, "compoundId": cid, "comparison": {**ALL_TRUE, **off}}


def gz(text):
    return gzip.compress(text.encode())


def stubs():
    sleep, real = u.time.sleep, u.urllib.request.urlopen
    u.time.sleep = lambda s: None
    try:
        _stubs()
    finally:
        u.time.sleep, u.urllib.request.urlopen = sleep, real      # the live part gets real retries
    print(f"stubbed checks passed ({n_ok})")


def files(d):
    return sorted(os.listdir(d))


def _stubs():
    # transport and JSON shape
    use(Resp(b"<html>500</html>", "text/html"), *[Resp(b"<html>", "text/html")] * 3)
    raises(u.UniChemError, u.sources, text="content type"); ok("HTML reply refused after retries")
    n = use(urllib.error.HTTPError("u", 500, "x", {}, None), Resp(b""), Resp(SRC))
    need(u.sources() == {1: {"name": "chembl", "label": "ChEMBL", "updated": "x", "count": 1},
                         7: {"name": "chebi", "label": "ChEBI", "updated": "x", "count": 1}}, "sources parsed")
    need(len(n.urls) == 3, "three requests"); ok("a 500 and an empty body are retried, then the good reply is used")
    n = use(urllib.error.HTTPError("u", 400, "x", {}, None))
    raises(u.UniChemError, u.sources, text="HTTP 400"); need(len(n.urls) == 1, "one request"); ok("a 4xx is not retried")
    use(*[Resp(json.dumps(SRC).encode(), length=99999)] * 4)
    raises(u.UniChemError, u.sources, text="short body"); ok("a body shorter than Content-Length is refused")
    use(*[Resp(json.dumps(SRC).encode(), length="12x")] * 4)
    raises(u.UniChemError, u.sources, text="bad Content-Length"); ok("a non-numeric Content-Length is refused")
    use(*[Resp(b'{"response": "Success", "response": "x"}')] * 4)
    raises(u.UniChemError, u.sources, text="duplicate JSON key"); ok("duplicate JSON keys refused")
    use(*[Resp(b'{"response": "Success", "totalSources": NaN, "sources": []}')] * 4)
    raises(u.UniChemError, u.sources, text="non-JSON number"); ok("NaN refused")
    use(*[Resp(b"\xef\xbb\xbf" + json.dumps(SRC).encode())] * 4)
    raises(u.UniChemError, u.sources, text="BOM"); ok("a BOM is refused")
    use(*[Resp(b'[{"response": "Success"}]')] * 4)
    raises(u.UniChemError, u.sources, text="no 'response' string"); ok("a reply that is not an object with 'response' is refused")
    cap = u.MAX_JSON
    try:
        u.MAX_JSON = 10
        use(*[Resp(json.dumps(SRC).encode(), length=None)] * 4)
        raises(u.UniChemError, u.sources, text="over the 10-byte cap"); ok("a body over the cap is refused when no length is given")
        use(*[Resp(json.dumps(SRC).encode())] * 4)
        raises(u.UniChemError, u.sources, text="bytes is over the 10-byte cap"); ok("a declared length over the cap is refused before reading")
    finally:
        u.MAX_JSON = cap
    use(Resp({**SRC, "totalSources": "3"}))
    raises(u.UniChemError, u.sources, text="bad sources reply"); ok("sources total must match the rows")
    use(Resp({**SRC, "sources": SRC["sources"] + [dict(SRC["sources"][0], name="other")], "totalSources": 3}))
    raises(u.UniChemError, u.sources, text="bad source row"); ok("a repeated source id is refused")
    use(Resp({**SRC, "sources": SRC["sources"] + [None], "totalSources": 3}))
    raises(u.UniChemError, u.sources, text="bad source row"); ok("a null source row is refused")
    use(Resp({**SRC, "sources": SRC["sources"] + [dict(SRC["sources"][0], sourceID=9)], "totalSources": 3}))
    raises(u.UniChemError, u.sources, text="share a name"); ok("two sources with one name are refused")
    raises(u.UniChemError, u._count, True, text="bad count"); raises(u.UniChemError, u._count, "2a", text="bad count")
    ok("counts must be integers or digit strings")
    # exact lookups: each makes two requests (by key, then the reply's InChI back to the key)
    n = use()
    raises(ValueError, u.by_inchikey, "BSYNRYMUTXBXSQ-UHFFFAOYSA", KNOWN, text="not a standard InChIKey")
    raises(ValueError, u.by_inchikey, "BSYNRYMUTXBXSQ-UHFFFAOYNA-N", KNOWN, text="not a standard InChIKey")
    raises(ValueError, u.by_inchikey, None, KNOWN); need(not n.urls, "no request")
    ok("malformed and non-standard keys are refused before any request")
    use(Resp({"compounds": [], "response": "Not found"}))
    raises(u.NotFound, u.by_inchikey, ASPIRIN, KNOWN); ok("the exact not-found reply is NotFound")
    use(Resp({"compounds": [], "response": "Not found", "error": "db down"}))
    raises(u.UniChemError, u.by_inchikey, ASPIRIN, KNOWN, text="unexpected content"); ok("a not-found reply with extra content is an error")
    n = use(Resp(comp()), Resp(comp()))
    r = u.by_inchikey(ASPIRIN, dict(KNOWN))
    need(r["ids"] == {1: {"CHEMBL25"}, 7: {"CHEBI:15365"}} and r["uci"] == 161671, "ids grouped")
    need(json.loads(n.urls[1][2]) == {"type": "inchi", "compound": INCHI["inchi"]}, "second request is the InChI")
    ok("rows grouped into sets per source, repeats folded; the InChI is checked back")
    back = comp(); back["compounds"][0]["uci"] = 5
    use(Resp(comp()), Resp(back))
    raises(u.UniChemError, u.by_inchikey, ASPIRIN, dict(KNOWN), text="does not map back"); ok("an InChI that maps to another UCI is refused")
    use(Resp(comp()), Resp({"compounds": [], "response": "Not found"}))
    raises(u.UniChemError, u.by_inchikey, ASPIRIN, dict(KNOWN), text="replies disagree")
    use(Resp(comp()), Resp({"compounds": [], "response": "Not found"}))
    raises(u.UniChemError, u.connectivity, ASPIRIN, dict(KNOWN), text="replies disagree")
    ok("a key that is found while its own InChI is not is an error, not NotFound")
    use(Resp(comp()), Resp(comp(key=D_ALA)))
    raises(u.UniChemError, u.by_inchikey, ASPIRIN, dict(KNOWN), text="reply is for"); ok("an InChI that maps to another key is refused")
    use(Resp(comp(key="BSYNRYMUTXBXSQ-UHFFFAOYSA-M")))
    raises(u.UniChemError, u.by_inchikey, ASPIRIN, KNOWN, text="reply is for"); ok("a reply for another key is refused")
    two = comp(); two["compounds"] *= 2; two["totalCompounds"] = 2
    use(Resp(two)); raises(u.UniChemError, u.by_inchikey, ASPIRIN, KNOWN, text="2 compounds"); ok("two compounds for one key refused")
    use(Resp(comp(total=3))); raises(u.UniChemError, u.by_inchikey, ASPIRIN, KNOWN, text="bad compounds reply"); ok("totalCompounds must match")
    use(Resp(comp(extra={"notFound": [ASPIRIN]}))); raises(u.UniChemError, u.by_inchikey, ASPIRIN, KNOWN, text="notFound"); ok("a non-empty notFound list is refused")
    nul = comp(); nul["compounds"] = [None]
    use(Resp(nul)); raises(u.UniChemError, u.by_inchikey, ASPIRIN, KNOWN, text="not an object"); ok("a null compound entry is refused")
    bad = comp(); bad["compounds"][0]["uci"] = "161671"
    use(Resp(bad)); raises(u.UniChemError, u.by_inchikey, ASPIRIN, KNOWN, text="bad UCI"); ok("a UCI that is not an integer is refused")
    bad = comp(); bad["compounds"][0]["inchi"] = {"inchi": "InChI=1/x"}
    use(Resp(bad)); raises(u.UniChemError, u.by_inchikey, ASPIRIN, KNOWN, text="standard InChI"); ok("a non-standard InChI is refused")
    # sources the catalogue in hand does not know: reload once
    new = {**SRC, "totalSources": 3, "sources": SRC["sources"] + [
        {"sourceID": 99, "name": "newsrc", "nameLabel": "New", "srcLastUpdated": "x", "UCICount": 1}]}
    k = dict(KNOWN)
    n = use(Resp(comp(rows=[{"id": 99, "shortName": "newsrc", "compoundId": "N1"}])), Resp(comp()), Resp(new))
    need(u.by_inchikey(ASPIRIN, k)["ids"] == {99: {"N1"}} and 99 in k, "reloaded"); ok("an unknown source reloads the catalogue once")
    use(Resp(comp(rows=[{"id": 99, "shortName": "x", "compoundId": "1"}])), Resp(comp()), Resp(SRC))
    raises(u.UniChemError, u.by_inchikey, ASPIRIN, dict(KNOWN), text="after reloading"); ok("a source still unknown after reloading is refused")
    use(Resp(comp(rows=[{"id": 1, "shortName": "chebi", "compoundId": "1"}])), Resp(comp()), Resp(SRC))
    raises(u.UniChemError, u.by_inchikey, ASPIRIN, dict(KNOWN), text="sources list says"); ok("a source id with the wrong name is refused")
    for row in ({"id": 1, "shortName": "chembl", "compoundId": " "}, {"id": True, "shortName": "chembl", "compoundId": "C"}, None):
        use(Resp(comp(rows=[row])), Resp(comp()))
        raises(u.UniChemError, u.by_inchikey, ASPIRIN, dict(KNOWN), text="bad source row")
    ok("blank ids, non-integer source ids and null rows are refused")
    use(Resp(comp()))
    need(u.by_source_id(1, "CHEMBL25", dict(KNOWN)) == [ASPIRIN], "reverse"); ok("by_source_id returns the key")
    use(Resp(comp()))
    raises(u.UniChemError, u.by_source_id, 1, "CHEMBL26", dict(KNOWN), text="does not list"); ok("by_source_id checks the reply names the id")
    n = use()
    for sid in (3, True, 1.0, "1"):
        raises(ValueError, u.by_source_id, sid, "X", dict(KNOWN), text="unknown source")
    need(not n.urls, "no request"); ok("unknown and non-integer source ids are refused before any request")
    # connectivity: by_inchikey (two requests) then the connectivity request
    def ex():
        e = comp(rows=[{"id": 1, "shortName": "chembl", "compoundId": "CHEMBL25"}])
        return Resp(e), Resp(e)
    rows = [crow(1, "chembl", "CHEMBL25"), crow(7, "chebi", "CHEBI:13719", protonation=False), crow(7, "chebi", "CHEBI:99")]
    use(*ex(), Resp(conn(rows)))
    need(u.connectivity(ASPIRIN, dict(KNOWN)) == [(1, "CHEMBL25", True, ()), (7, "CHEBI:13719", False, ("protonation",)),
                                                   (7, "CHEBI:99", False, ())], "rows")
    ok("connectivity marks exact ids and reports differing flags")
    use(*ex(), Resp(conn([crow(1, "chembl", "CHEMBL25"), crow(1, "chembl", "CHEMBL25", stereoSp3Inverted=False)])))
    r = u.connectivity(ASPIRIN, dict(KNOWN))
    need(r == [(1, "CHEMBL25", False, ("stereoSp3Inverted",)), (1, "CHEMBL25", True, ())], f"rows {r}")
    ok("an id on two structures is exact only on the row where no layer differs")
    use(*ex(), Resp(conn([crow(1, "chembl", "CHEMBL25", stereoSp3=False)])))
    raises(u.UniChemError, u.connectivity, ASPIRIN, dict(KNOWN), text="no identical row"); ok("an exact id with no identical row is refused")
    use(*ex(), Resp(conn(rows, key=L_ALA)))
    raises(u.UniChemError, u.connectivity, ASPIRIN, dict(KNOWN), text="reply is for"); ok("connectivity reply for another key refused")
    use(*ex(), Resp(conn(rows, total=5)))
    raises(u.UniChemError, u.connectivity, ASPIRIN, dict(KNOWN), text="totalSources"); ok("connectivity row count must match")
    use(*ex(), Resp(conn([crow(1, "chembl", "CHEMBL25", connectivity=False)])))
    raises(u.UniChemError, u.connectivity, ASPIRIN, dict(KNOWN), text="without a connectivity match"); ok("a row without a skeleton match is refused")
    r0 = crow(1, "chembl", "CHEMBL25"); r0["comparison"] = {**ALL_TRUE, "newflag": True}
    use(*ex(), Resp(conn([r0]))); raises(u.UniChemError, u.connectivity, ASPIRIN, dict(KNOWN), text="comparison flags"); ok("unknown comparison flags refused")
    use(*ex(), Resp(conn([None]))); raises(u.UniChemError, u.connectivity, ASPIRIN, dict(KNOWN), text="bad connectivity row"); ok("a null connectivity row is refused")
    use(*ex(), Resp(conn([crow(7, "chebi", "CHEBI:13719", protonation=False)])))
    raises(u.UniChemError, u.connectivity, ASPIRIN, dict(KNOWN), text="no identical row"); ok("an exact id missing from connectivity is refused")
    # mapping files: payload stored under its sha256, sidecar written last and naming it
    good = gz("From src:'1'\tTo src:'38'\nCHEMBL165\tCHEBI:45713\nCHEMBL1\tCHEBI:1\nCHEMBL1\tCHEBI:2\n")
    other = gz("From src:'1'\tTo src:'38'\nCHEMBL9\tCHEBI:9\n")
    GZ = "application/x-gzip"
    sha = hashlib.sha256(good).hexdigest()
    payload, side = f"src1src38.{sha}.txt.gz", "src1src38.txt.gz.unichem.json"
    tmp = tempfile.mkdtemp()
    try:
        n = use(Resp(good, GZ, extra={"Last-Modified": "Sat, 12 Dec 2026 21:27:59 GMT"}))
        m = u.mapping(1, 38, tmp)
        need(m == {"CHEMBL165": {"CHEBI:45713"}, "CHEMBL1": {"CHEBI:1", "CHEBI:2"}}, "table")
        meta = json.load(open(os.path.join(tmp, side)))
        need(meta["file"] == payload and meta["sha256"] == sha and meta["rows"] == 3 and meta["size"] == len(good), f"sidecar {meta}")
        need(files(tmp) == sorted([payload, side]), f"files {files(tmp)}")
        need(n.urls[0][1].endswith("/src_id1/src1src38.txt.gz"), "url"); ok("a mapping file is verified, stored under its sha256 and read as sets")
        n = use(); need(u.mapping(1, 38, tmp) == m and not n.urls, "cache"); ok("a verified cache is used without a request")
        with open(os.path.join(tmp, payload), "r+b") as f:
            f.seek(5); b = f.read(1); f.seek(5); f.write(bytes([b[0] ^ 1]))
        use(Resp(good, GZ)); need(u.mapping(1, 38, tmp) == m, "refetched"); ok("a corrupted cache (same size) is fetched again")
        for broken in ("null", "{}", json.dumps({**meta, "file": "../x.txt.gz"})):
            open(os.path.join(tmp, side), "w").write(broken)
            use(Resp(good, GZ)); need(u.mapping(1, 38, tmp) == m, f"refetch after {broken[:20]}")
        need(files(tmp) == sorted([payload, side]), f"files {files(tmp)}")
        odd = "zzzzzzzzz." + sha + ".txt.gz"                 # right sha, wrong stem
        open(os.path.join(tmp, odd), "wb").write(good)
        open(os.path.join(tmp, side), "w").write(json.dumps({**meta, "file": odd}))
        n = use(Resp(good, GZ)); need(u.mapping(1, 38, tmp) == m and len(n.urls) == 1, "fetched")
        os.unlink(os.path.join(tmp, odd))
        ok("a malformed sidecar (null, empty, a file name outside the pattern) triggers a fetch")
        # a newer copy whose sidecar cannot be written: the old pair must still read
        real_replace = u.os.replace
        def failing(src, dst):
            if dst.endswith(".unichem.json"):
                raise OSError("disk full")
            return real_replace(src, dst)
        open(os.path.join(tmp, side), "w").write(json.dumps(meta))
        os.unlink(os.path.join(tmp, payload)); open(os.path.join(tmp, payload), "wb").write(good)
        u.os.replace = failing
        try:
            meta2 = json.load(open(os.path.join(tmp, side)))
            old_mtime = os.path.getmtime(os.path.join(tmp, side))
            # force a fetch by making the cached copy fail its check, then restore it after
            open(os.path.join(tmp, side), "w").write(json.dumps({**meta2, "url": "x"}))
            use(Resp(other, GZ)); raises(OSError, u.mapping, 1, 38, tmp, text="disk full")
        finally:
            u.os.replace = real_replace
        side_now = json.load(open(os.path.join(tmp, side)))
        need(side_now["file"] == payload, "sidecar still names the old payload")
        need(open(os.path.join(tmp, payload), "rb").read() == good, "old payload intact")
        need(not [f for f in files(tmp) if f.startswith(".unichem-")], "no temp files")
        ok("a failed sidecar write leaves the old payload and sidecar as a matching pair")
        open(os.path.join(tmp, side), "w").write(json.dumps(meta))
        u.os.replace = real_replace
        with open(os.path.join(tmp, payload), "r+b") as f:
            f.seek(5); b = f.read(1); f.seek(5); f.write(bytes([b[0] ^ 1]))
        before = open(os.path.join(tmp, payload), "rb").read()
        use(*[Resp(good[:-8], GZ)] * 4)
        raises(u.UniChemError, u.mapping, 1, 38, tmp, text="not whole gzip")
        need(open(os.path.join(tmp, payload), "rb").read() == before, "untouched")
        need(not [f for f in files(tmp) if f.startswith(".unichem-")], "no temp files"); ok("a truncated download is refused and leaves the files as they were")
        use(Resp(other, GZ)); need(u.mapping(1, 38, tmp) == {"CHEMBL9": {"CHEBI:9"}}, "new copy")
        sha2 = hashlib.sha256(other).hexdigest()
        need(files(tmp) == sorted([f"src1src38.{sha2}.txt.gz", side]), f"files {files(tmp)}"); ok("a newer copy replaces the pair and the old payload is removed")
    finally:
        shutil.rmtree(tmp)
    for body, text in ((gz("From src:'1'\tTo src:'7'\nA\tB\n"), "unexpected header"),
                       (gz("From src:'1'\tTo src:'38'\nA\tB\tC\n"), "is not two ids"),
                       (gz("From src:'1'\tTo src:'38'\nA\t\n"), "is not two ids"),
                       (gz("From src:'1'\tTo src:'38'\n"), "no rows")):
        d = tempfile.mkdtemp()
        try:
            use(*[Resp(body, GZ)] * 4); raises(u.UniChemError, u.mapping, 1, 38, d, text=text)
            need(files(d) == [], "nothing written")
        finally:
            shutil.rmtree(d)
        ok(f"mapping file refused: {text}")
    d = tempfile.mkdtemp()
    try:
        use(*[Resp(good, GZ, length=None)] * 4)
        raises(u.UniChemError, u.mapping, 1, 38, d, text="no Content-Length"); ok("a download without Content-Length is refused")
        n = use(*[Resp(good, GZ, length="abc")] * 4)
        raises(u.UniChemError, u.mapping, 1, 38, d, text="bad Content-Length"); need(len(n.urls) == 4, "retried")
        ok("a non-numeric Content-Length on a download is retried, then refused")
        use(urllib.error.HTTPError("u", 404, "x", {}, None))
        raises(u.NotFound, u.mapping, 1, 99, d); ok("a missing pair file is NotFound")
    finally:
        shutil.rmtree(d)
    raises(ValueError, u.mapping, 0, 1, "."); raises(ValueError, u.mapping, "1", 7, "."); raises(ValueError, u.mapping, True, 7, ".")
    ok("source ids must be positive integers")


def live():
    k = u.sources()
    need({s: k[s]["name"] for s in (1, 2, 7, 22, 38)} == {1: "chembl", 2: "drugbank", 7: "chebi", 22: "pubchem", 38: "rhea"}, "source names")
    ok(f"{len(k)} public sources; ids 1, 2, 7, 22, 38 are chembl, drugbank, chebi, pubchem, rhea")
    a = u.by_inchikey(ASPIRIN, k)
    need(a["uci"] == 161671, f"aspirin UCI {a['uci']}")
    need((a["ids"][1], a["ids"][2], a["ids"][7], a["ids"][22]) == ({"CHEMBL25"}, {"DB00945"}, {"CHEBI:15365"}, {"2244"}), "aspirin ids")
    ok("aspirin: UCI 161671, CHEMBL25, DB00945, CHEBI:15365, PubChem CID 2244")
    la = u.by_inchikey(L_ALA, k)
    need(la["ids"][7] == {"CHEBI:16977", "CHEBI:57972"} and la["ids"][1] == {"CHEMBL279597"}, "L-alanine ids")
    ok("L-alanine: two ChEBI ids for one key (CHEBI:16977, CHEBI:57972), one ChEMBL id")
    r1, r2 = u.by_source_id(1, "CHEMBL25", k), u.by_source_id(1, "CHEMBL66693", k)
    need(r1 == [ASPIRIN] and r2 == [D_ALA], f"reverse lookups {r1} {r2}")
    ok("CHEMBL25 carries aspirin's key; CHEMBL66693 carries D-alanine's")
    c = u.connectivity(L_ALA, k)
    need((1, "CHEMBL279597", True, ()) in c, "L-alanine exact row")
    need([r for r in c if r[1] == "CHEMBL66693"] == [(1, "CHEMBL66693", False, ("stereoSp3Inverted",))], "D-alanine row")
    need({r[2] for r in c if r[1] == "ALUCAL"} == {True, False}, "ALUCAL on several structures")
    ok("connectivity from L-alanine: CHEMBL279597 exact, D-alanine (CHEMBL66693) not, CSD ALUCAL exact on one row only")
    raises(u.NotFound, u.by_inchikey, "AAAAAAAAAAAAAA-UHFFFAOYSA-N", k); ok("an unused key is NotFound")
    d = tempfile.mkdtemp()
    try:
        m = u.mapping(1, 38, d)
        need(m["CHEMBL165"] == {"CHEBI:45713"} and len(m) >= 80, f"Rhea mapping {len(m)}")
        ok(f"ChEMBL-to-Rhea file: {len(m)} ChEMBL ids, CHEMBL165 -> CHEBI:45713")
    finally:
        shutil.rmtree(d)


if __name__ == "__main__":
    stubs()
    live()
    print(f"all checks passed ({n_ok})")
PYEOF
python3 test_unichem.py
```

## Sources

- UniChem REST API v1 and documentation: https://www.ebi.ac.uk/unichem/ and
  https://chembl.gitbook.io/unichem (read 2026-12-15).
- UniChem data directory, licence and README:
  https://ftp.ebi.ac.uk/pub/databases/chembl/UniChem/data/ (read 2026-12-15).
- Chambers J, Davies M, Gaulton A, et al. UniChem: a unified chemical structure cross-referencing
  and identifier tracking system. *J Cheminform* 2013;5:3. PMID 23317286.
- Chambers J, Davies M, Gaulton A, et al. UniChem: extension of InChI-based compound mapping to
  salt, connectivity and stereochemistry layers. *J Cheminform* 2014;6:43. PMID 25221628.
