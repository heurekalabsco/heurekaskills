---
name: ord
description: Read reactions from the Open Reaction Database (data CC BY-SA 4.0) at a pinned ord-data commit, each file verified against its Git LFS pointer — every component with its own role, amount and recorded units, conditions, and yields with the analysis that measured them. Also finds precedent by product structure and exports a yields table with provenance.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, chemistry, reactions, cheminformatics, high-throughput-experimentation]
covers: [open reaction database, ord, chemical reaction, reaction conditions, reaction yield, yield, high-throughput experimentation, hte, reaction screening, ligand screening, catalyst, reagent, solvent, reactant, product, reaction precedent, reaction smiles, uspto, patent reactions, buchwald-hartwig, heck, suzuki, organic synthesis, process chemistry, ord-schema, protocol buffer, parquet, git lfs, hugging face, cc by-sa]
papers: ["PMID:34727496", "doi:10.5281/zenodo.4321713"]
access: [open]
datasets: ["https://raw.githubusercontent.com/open-reaction-database/ord-data/5274485bd65df23794517aef6a3f6e0ac982a8ce/data/5e/ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c.parquet", "https://raw.githubusercontent.com/open-reaction-database/ord-data/5274485bd65df23794517aef6a3f6e0ac982a8ce/retired_datasets.csv", "https://raw.githubusercontent.com/open-reaction-database/ord-data/5274485bd65df23794517aef6a3f6e0ac982a8ce/LICENSE", "https://open-reaction-database.org/api/datasets", "https://huggingface.co/datasets/open-reaction-database/ord-data/resolve/main/data/5e/ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c.parquet"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: ord-data commit 5274485bd65df23794517aef6a3f6e0ac982a8ce (main, 2026-12-11; 94 datasets, 2,429,275 reactions) via raw.githubusercontent.com and the Hugging Face LFS mirror; the live open-reaction-database.org dataset index / ord-schema 0.10.2 (protobuf 6.33.6, pyarrow 26.0.1, rdkit 2026.9.3) / Python 3.14.6 / macOS arm64
  executed: 7
  unverified: 0
---

# Open Reaction Database — reactions, conditions and measured outcomes

The Open Reaction Database (ORD) is an open repository of chemical reactions in a structured
schema: what went in (each component's identity, amount and role), under what conditions,
how it was worked up, and what came out, measured how. It holds about 2.4 million reactions in
94 datasets, from 24-well ligand screens to reactions extracted from US patents.

**Licence: CC BY-SA 4.0 (share-alike). Commercial use is allowed.** Credit ORD when you
share its data; if you share material you adapted from it, share that under CC BY-SA 4.0 or a
licence Creative Commons lists as compatible. Details are under Terms of use below.

**What you need: nothing.** No account or key. The files are on GitHub (pointers) and ORD's
Hugging Face mirror (bytes). Reading them needs the `ord-schema` package, which Setup
installs into a virtual environment.

This skill reads datasets at one pinned commit of the `ord-data` repository. It checks every
file against the Git LFS pointer recorded at that commit before parsing it. It reports each
component's role, amount and units exactly as recorded and never fills in a missing unit or
value. Yields come with the analysis that produced them, because the same reaction often
carries more than one.

## Terms of use

Checked at source on 2026-12-15. The `LICENSE` file at the pinned commit is the full text of
Creative Commons Attribution-ShareAlike 4.0 International, and `CITATION.cff` names the
dataset licence as `CC-BY-SA-4.0`. The repository's code is licensed separately
(`LICENSE-CODE`); this skill uses none of it. `ord-schema`, the reader, is Apache-2.0.

- **Commercial use is allowed.** Share-alike is not non-commercial. The obligations are
  attribution, and share-alike on adaptations you distribute.
- **Attribution (§3(a)).** When you share the data, credit the Open Reaction Database, give
  the licence and a link to it, and say whether you changed it. For papers, cite Kearnes et al.
  2021 (see Sources) and, per `CITATION.cff`, the dataset DOI 10.5281/zenodo.4321713. The
  export below writes the licence link, the DOI, the attribution and a note of the changes
  into its provenance file.
- **Share-alike (§3(b)) applies when you share adapted material.** A table you derive from
  ORD data, such as the CSV below, is adapted material; if you share it, license it under CC
  BY-SA 4.0 or a BY-SA-compatible licence. Using the data internally, or publishing
  conclusions drawn from it, isn't sharing adapted material.
- **Database rights (§4).** Where sui generis database rights apply (for example in the EU),
  extracting and reusing all or a substantial portion of the database's contents counts as
  creating adapted material, so a large extract you share falls under share-alike even if you
  didn't otherwise change it.
- **Patent-derived datasets** (`uspto-grants-*`) carry the same repository licence. The
  underlying patent documents are a separate matter, and the reactions record their patent
  under `Reaction.provenance.patent`.

## The data model

- **Dataset** — `ord_dataset-` plus 32 hex digits. One Parquet file per dataset, stored at
  `data/<two hex digits>/<dataset_id>.parquet`. The file has two columns, `reaction_id` and
  `reaction` (a serialized `ord.Reaction` protocol buffer), and its name, description and id
  in the Parquet metadata. At the pinned commit there are 94 files from 8 KB to 107 MB,
  1.29 GB in all.
- **Retired datasets.** `retired_datasets.csv` lists 540 retired ids. One retired id can map
  to many replacements: the old single `uspto-grants` dataset became 41 per-year datasets.
  `pointer()` raises `Retired` with the list, never `NotFound`.
- **Reaction** — `ord-` plus 32 hex digits. `inputs` is a map from a free-text key the
  submitter chose (`"Catalysts"`, `"Ligand"`) to an input. **The key is not a role.** Each
  component carries its own `reaction_role`: in the aza-Heck screen below, tributylamine and
  acetonitrile sit under the `"Catalysts"` key as REAGENT and SOLVENT.
- **Roles:** REACTANT, REAGENT, SOLVENT, CATALYST, WORKUP, INTERNAL_STANDARD,
  AUTHENTIC_STANDARD, PRODUCT, BYPRODUCT, SIDE_PRODUCT, plus UNSPECIFIED.
- **Amounts** are one of mass, moles, volume or unmeasured, each with its own unit enum
  (`MILLIGRAM`, `MICROMOLE`, `MICROLITER` and so on). A unit can be `UNSPECIFIED`, and a value
  can be absent. `summary()` reports both as recorded: `None` for a missing value, the string
  `UNSPECIFIED` for a missing unit. It never assumes one. A volume carries
  `volume_includes_solutes` (true, false or not recorded), because 150 µL of solvent and
  150 µL of a solution are different amounts. An unmeasured amount keeps its type and any
  text (`CUSTOM`, "1 drop"), and a crude input whose amount is derived from its source
  reaction reads as `derived`, not as missing.
- **Values are 32-bit floats** in the protocol buffer. `summary()` gives each as the shortest
  decimal that reads back as the same float32: 0.13 mg, not 0.12999999523. Two different
  stored values never print the same (1.0 and 1.0000001 stay apart). Where the record has a
  `precision` (a stated uncertainty), it comes back beside the value.
- **Crude components** are the product mixture of another reaction, used as an input. They
  have no role of their own; `summary()` marks them `crude: True` with role `None` and gives
  the source reaction's id.
- **Outcomes.** A reaction can have several outcomes (for example, at different times). Each
  holds `products`, with their measurements, and `analyses`, a map from a key to an analysis
  with a type (`LCMS`, `NMR_1H`, `WEIGHT`, `HPLC` and so on). A measurement names its analysis
  by key.
- **A "yield" is not always a product yield.** A measurement's `type` is YIELD, but the
  compound it belongs to can have role REACTANT (unreacted starting material) or SIDE_PRODUCT.
  Filter on the product's role and `is_desired_product` before calling a number a yield.
- **One reaction, several yields.** Many screens record an LC-MS yield and an NMR yield for the
  same product. Keep the analysis with each number, and don't average them.
- **Recorded analysis types can be wrong.** In this screen every desired-product yield under the
  analysis key `1H-NMR` is recorded with analysis type `IR`, while the same key in the
  starting-material outcome is typed `NMR_1H`. `summary()` gives both the key and the type, as
  recorded, and the examples report them that way rather than calling either an NMR yield.

## Setup

This block makes a virtual environment with `ord-schema` 0.10.2 (which needs Python 3.11 or
newer, and brings in protobuf, pyarrow and RDKit), and writes the helper as `ordsk.py` in the
current directory. It refuses to overwrite an existing `ordsk.py`.

```bash
if [ -e ordsk.py ]; then echo "ordsk.py already exists; not overwriting it" >&2; exit 1; fi
python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))' || { echo "ord-schema needs Python 3.11 or newer" >&2; exit 1; }
python3 -m venv ord-venv || exit 1
ord-venv/bin/pip install -q "ord-schema==0.10.2" || exit 1
cat > ordsk.py <<'PYEOF'
"""ordsk.py - Open Reaction Database (CC BY-SA 4.0) files at a pinned ord-data commit.

The dataset files live in Git LFS. Each file's LFS pointer at the pinned commit gives its
sha256 and size; the bytes come from ORD's Hugging Face LFS mirror and are checked against
that pointer before anything is kept or parsed. NotFound means the pinned commit has no such
dataset and does not list it as retired; any other failure raises OrdError.
"""
import csv, hashlib, http.client, io, json, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

COMMIT = "5274485bd65df23794517aef6a3f6e0ac982a8ce"     # ord-data main, 2026-12-11
RAW = f"https://raw.githubusercontent.com/open-reaction-database/ord-data/{COMMIT}/"
LFS = "https://huggingface.co/datasets/open-reaction-database/ord-data.git/info/lfs/objects/batch"
INDEX = "https://open-reaction-database.org/api/datasets"
UA = "heurekaskills-ord/1.0 (+https://heurekaskills.com/ord/)"
DS_RE = re.compile(r"\Aord_dataset-[0-9a-f]{32}\Z")
RXN_RE = re.compile(r"\Aord-[0-9a-f]{32}\Z")
OID_RE = re.compile(r"\A[0-9a-f]{64}\Z")
RETIRED = ("680aa6729d47709704468ef514d2cb8df8ccda662782b1f1a511dcff81d613a8", 103663)  # at COMMIT
HOSTS = ("raw.githubusercontent.com", "huggingface.co", "open-reaction-database.org")
SMALL = 4 * 1024 * 1024             # pointers, CSVs and JSON replies are far smaller
MAX_FILE = 128 * 1024 * 1024        # the largest dataset at COMMIT is 107,022,316 bytes


class OrdError(Exception):
    """A request failed, or a reply or file was not in the documented shape."""


class NotFound(OrdError):
    """The pinned commit has no file for this dataset id and does not list it as retired."""


class Retired(OrdError):
    """The dataset id was retired; .replacements lists the datasets that now hold its reactions."""
    def __init__(self, dataset_id, replacements):
        super().__init__(f"{dataset_id} is retired; its reactions are in {', '.join(replacements)}")
        self.dataset_id, self.replacements = dataset_id, list(replacements)


def _no_dups(pairs):
    keys = [k for k, _ in pairs]
    if len(keys) != len(set(keys)):
        raise OrdError(f"duplicate JSON key in {keys}")
    return dict(pairs)


def _bad_const(name):
    raise OrdError(f"invalid JSON constant {name}")


def _json(body):
    try:
        return json.loads(body.decode("utf-8"), object_pairs_hook=_no_dups, parse_constant=_bad_const)
    except (UnicodeDecodeError, ValueError) as e:
        raise OrdError(f"reply is not valid JSON: {e}") from None


def _allowed(url):
    p = urllib.parse.urlsplit(url)
    host = p.hostname or ""
    return p.scheme == "https" and (host in HOSTS or host.endswith(".hf.co"))


class _Redirect(urllib.request.HTTPRedirectHandler):
    """Follow a redirect only to https on GitHub, Hugging Face or ORD hosts."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not _allowed(newurl):
            raise OrdError(f"refused redirect to {newurl[:80]}")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_OPENER = urllib.request.build_opener(_Redirect)


def _fetch(url, *, data=None, headers=None, cap=SMALL):
    """One request. Returns (status, content_type, body); reads at most cap + 1 bytes."""
    h = {"User-Agent": UA, **(headers or {})}
    req = urllib.request.Request(url, data=data, headers=h, method="POST" if data else "GET")
    try:
        if not _allowed(url):
            raise OrdError(f"refused request to {url[:80]}")
        with _OPENER.open(req, timeout=120) as r:
            return r.status, r.headers.get("Content-Type", ""), _whole(r, r.headers, cap)
    except urllib.error.HTTPError as e:
        hdrs = e.headers or {}
        return e.code, hdrs.get("Content-Type", ""), (_whole(e, hdrs, cap) if e.fp else b"")


def _whole(r, headers, cap):
    """Read at most cap + 1 bytes; a body shorter or longer than its Content-Length is retried."""
    body = r.read(cap + 1)
    n = headers.get("Content-Length")
    if n is not None and n.isdigit() and len(body) <= cap and len(body) != int(n):
        raise http.client.IncompleteRead(body, int(n) - len(body))
    return body


def _get(url, **kw):
    """_fetch with retries on transport errors and 5xx. Never returns a 5xx."""
    last = None
    for attempt in range(4):
        try:
            status, ctype, body = _fetch(url, **kw)
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = f"{type(e).__name__}: {e}"
        else:
            if status < 500:
                return status, ctype, body
            last = f"HTTP {status}"
        time.sleep(2 * (attempt + 1))
    raise OrdError(f"{url}: {last} after 4 attempts")


def retired():
    """retired_datasets.csv at COMMIT: {retired_id: [replacement_id, ...]}.

    One retired id can map to several replacements (the old single uspto-grants dataset was
    split into one dataset per grant year).
    """
    status, _, body = _get(RAW + "retired_datasets.csv")
    if status != 200:
        raise OrdError(f"retired_datasets.csv: HTTP {status}")
    if len(body) != RETIRED[1] or hashlib.sha256(body).hexdigest() != RETIRED[0]:
        raise OrdError("retired_datasets.csv does not match the copy pinned at COMMIT")
    rows = list(csv.reader(io.StringIO(body.decode("utf-8"), newline="")))
    out = {}
    for row in rows[1:]:                                  # header: retired_dataset_id,...,replacement_path
        out.setdefault(row[0], []).append(row[2])
    return out


def pointer(dataset_id):
    """The dataset's LFS pointer at COMMIT: {'path', 'oid', 'size'}."""
    if not isinstance(dataset_id, str) or not DS_RE.match(dataset_id):
        raise ValueError(f"not an ORD dataset id: {dataset_id!r}")
    path = f"data/{dataset_id[12:14]}/{dataset_id}.parquet"
    status, _, body = _get(RAW + path)
    if status == 404 and body == b"404: Not Found":
        rep = retired().get(dataset_id)
        if rep:
            raise Retired(dataset_id, rep)
        raise NotFound(f"no dataset {dataset_id} at ord-data {COMMIT[:12]}")
    if status != 200:
        raise OrdError(f"{path}: HTTP {status}")
    lines = body.decode("ascii", "replace").split("\n")
    if (len(lines) != 4 or lines[3] != "" or lines[0] != "version https://git-lfs.github.com/spec/v1"
            or not lines[1].startswith("oid sha256:") or not lines[2].startswith("size ")):
        raise OrdError(f"{path}: not a Git LFS pointer")
    oid, size = lines[1][11:], lines[2][5:]
    if not OID_RE.match(oid) or not size.isdigit() or not 0 < int(size) <= MAX_FILE:
        raise OrdError(f"{path}: malformed pointer oid or size")
    return {"path": path, "oid": oid, "size": int(size)}


def _href(oid, size):
    """Ask the LFS mirror where the object with this exact oid and size can be downloaded."""
    req = json.dumps({"operation": "download", "transfers": ["basic"],
                      "objects": [{"oid": oid, "size": size}]}).encode()
    hdr = {"Accept": "application/vnd.git-lfs+json", "Content-Type": "application/vnd.git-lfs+json"}
    status, _, body = _get(LFS, data=req, headers=hdr)
    if status != 200:
        raise OrdError(f"LFS batch: HTTP {status}")
    d = _json(body)
    objs = d.get("objects") if isinstance(d, dict) else None
    if not isinstance(objs, list) or len(objs) != 1 or not isinstance(objs[0], dict):
        raise OrdError("LFS batch: reply has no single object")
    o = objs[0]
    if "error" in o or o.get("oid") != oid or o.get("size") != size:
        raise OrdError(f"LFS batch: object error or a different object: {str(o)[:200]}")
    acts = o.get("actions")
    act = acts.get("download") if isinstance(acts, dict) else None
    href = act.get("href") if isinstance(act, dict) else None
    if not isinstance(href, str) or not _allowed(href):
        raise OrdError(f"LFS batch: unexpected download location {str(href)[:80]}")
    return href                                       # the reply's headers are never forwarded


def _sidecar_path(dest, dataset_id):
    return os.path.join(dest, ".ord-meta", dataset_id + ".json")


def _write_atomic(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path), prefix=".ord-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def download(dataset_id, dest="ord_data", max_bytes=MAX_FILE):
    """Download one dataset file at COMMIT, verified by size and sha256. Returns its path."""
    ptr = pointer(dataset_id)
    if ptr["size"] > max_bytes:
        raise OrdError(f"{dataset_id} is {ptr['size']} bytes, over max_bytes={max_bytes}")
    path = os.path.join(dest, dataset_id + ".parquet")
    meta = {"dataset_id": dataset_id, "ord_data_commit": COMMIT, "path": ptr["path"],
            "size": ptr["size"], "sha256": ptr["oid"], "source": f"{RAW}{ptr['path']} (Git LFS object)",
            "licence": "CC BY-SA 4.0 (ord-data)"}
    if os.path.exists(path):
        with open(path, "rb") as f:
            have = f.read(max_bytes + 1)
        if len(have) == ptr["size"] and hashlib.sha256(have).hexdigest() == ptr["oid"]:
            _write_atomic(_sidecar_path(dest, dataset_id), json.dumps(meta, indent=1).encode())
            return path                                   # good cache; sidecar (re)written
    href = _href(ptr["oid"], ptr["size"])
    body = None
    for attempt in range(3):
        status, _, got = _get(href, cap=ptr["size"])
        if status != 200:
            raise OrdError(f"{dataset_id}: download HTTP {status}")
        if len(got) == ptr["size"]:
            body = got
            break
        time.sleep(2 * (attempt + 1))                     # short or long body: fetch again
    if body is None:
        raise OrdError(f"{dataset_id}: download was {len(got)} bytes, pointer says {ptr['size']}")
    if hashlib.sha256(body).hexdigest() != ptr["oid"]:
        raise OrdError(f"{dataset_id}: sha256 does not match the pinned pointer")
    os.makedirs(dest, exist_ok=True)
    _write_atomic(_sidecar_path(dest, dataset_id), json.dumps(meta, indent=1).encode())
    _write_atomic(path, body)
    return path


def load(dataset_id, dest="ord_data"):
    """Parse a downloaded dataset from bytes checked against the pinned pointer.

    Returns {'dataset_id', 'name', 'description', 'reactions': {reaction_id: Reaction}}.
    """
    from ord_schema.proto import reaction_pb2
    import pyarrow as pa, pyarrow.parquet as pq
    ptr = pointer(dataset_id)
    path = os.path.join(dest, dataset_id + ".parquet")
    try:
        with open(path, "rb") as f:
            body = f.read(MAX_FILE + 1)                   # one read: these bytes are checked and parsed
    except OSError as e:
        raise OrdError(f"{dataset_id}: not downloaded ({e}); call download() first") from None
    if len(body) != ptr["size"] or hashlib.sha256(body).hexdigest() != ptr["oid"]:
        raise OrdError(f"{dataset_id}: file does not match the pointer pinned at COMMIT; download() again")
    try:
        pf = pq.ParquetFile(io.BytesIO(body))
        table = pf.read()
    except (pa.ArrowException, OSError, ValueError) as e:
        raise OrdError(f"{dataset_id}: not a readable Parquet file: {e}") from None
    md = pf.schema_arrow.metadata or {}
    if table.column_names != ["reaction_id", "reaction"] or md.get(b"ord.schema_version") != b"1":
        raise OrdError(f"{dataset_id}: unexpected columns {table.column_names} or schema version")
    if md.get(b"ord.dataset_id") != dataset_id.encode():
        raise OrdError(f"{dataset_id}: file metadata names {md.get(b'ord.dataset_id')!r}")
    if table.num_rows == 0:
        raise OrdError(f"{dataset_id}: no reactions")
    ids, blobs = table.column("reaction_id").to_pylist(), table.column("reaction").to_pylist()
    reactions = {}
    for rid, blob in zip(ids, blobs):
        if not isinstance(rid, str) or not RXN_RE.match(rid) or rid in reactions:
            raise OrdError(f"{dataset_id}: bad or repeated reaction id {rid!r}")
        try:
            rxn = reaction_pb2.Reaction.FromString(blob)
        except Exception as e:                            # protobuf DecodeError
            raise OrdError(f"{rid}: reaction does not decode: {e}") from None
        if rxn.reaction_id != rid:
            raise OrdError(f"{rid}: row holds reaction {rxn.reaction_id!r}")
        reactions[rid] = rxn
    return {"dataset_id": dataset_id, "name": md.get(b"ord.name", b"").decode("utf-8"),
            "description": md.get(b"ord.description", b"").decode("utf-8"), "reactions": reactions}


def _f32(x):
    """ORD stores values as 32-bit floats. This is the shortest decimal that reads back as the
    same float32, so 0.13 stays 0.13 and two different stored values never print the same."""
    import numpy
    return float(str(numpy.float32(x)))


def _prec(msg):
    return _f32(msg.precision) if msg.HasField("precision") else None


def _quantity(msg):
    """A value-with-units message as (value, units, precision); None where not recorded."""
    value = _f32(msg.value) if msg.HasField("value") else None
    units = type(msg).DESCRIPTOR.fields_by_name["units"].enum_type.values_by_number[msg.units].name
    return value, units, _prec(msg)


def _amount(a):
    kind = a.WhichOneof("kind")
    if kind is None:
        return None                                       # no amount recorded
    if kind == "unmeasured":
        return {"kind": "unmeasured", "value": None, "precision": None, "details": a.unmeasured.details,
                "units": a.unmeasured.UnmeasuredAmountType.Name(a.unmeasured.type)}
    value, units, prec = _quantity(getattr(a, kind))
    out = {"kind": kind, "value": value, "units": units, "precision": prec}
    if kind == "volume":                                  # solvent volume, or solution volume?
        out["volume_includes_solutes"] = a.volume_includes_solutes if a.HasField("volume_includes_solutes") else None
    return out


def _crude_amount(c):
    if c.has_derived_amount:
        return {"kind": "derived", "value": None, "units": None, "precision": None}  # from the source reaction
    return _amount(c.amount)


def _ids(identifiers):
    return [(i.CompoundIdentifierType.Name(i.type), i.value, i.details) for i in identifiers]


def summary(rxn):
    """A flat, exact reading of one reaction: roles, amounts, conditions and outcomes.

    Roles come from each component's reaction_role, never from the input's key; a crude
    component (the product mixture of another reaction) has no role and is marked crude. Missing
    amounts, setpoints and values are None; units are the schema's enum names as recorded
    (UNSPECIFIED is kept, never guessed).
    """
    from ord_schema.proto import reaction_pb2 as R
    role = R.ReactionRole.ReactionRoleType.Name
    inputs = []
    for key in sorted(rxn.inputs):
        inp = rxn.inputs[key]
        for crude, comps in ((False, inp.components), (True, inp.crude_components)):
            for c in comps:
                inputs.append({"input": key, "crude": crude,
                               "role": role(c.reaction_role) if not crude else None,
                               "identifiers": _ids(c.identifiers) if not crude else [("REACTION_ID", c.reaction_id, "")],
                               "amount": _crude_amount(c) if crude else _amount(c.amount),
                               "is_limiting": c.is_limiting if not crude and c.HasField("is_limiting") else None})
    t = rxn.conditions.temperature
    temp = _quantity(t.setpoint) if t.HasField("setpoint") else None
    outcomes = []
    for o in rxn.outcomes:
        analyses = {k: R.Analysis.AnalysisType.Name(v.type) for k, v in o.analyses.items()}
        products = []
        for p in o.products:
            meas = []
            for m in p.measurements:
                if m.analysis_key and m.analysis_key not in analyses:
                    raise OrdError(f"{rxn.reaction_id}: measurement cites unknown analysis {m.analysis_key!r}")
                which = m.WhichOneof("value")
                if which == "percentage":
                    val = {"percentage": _f32(m.percentage.value) if m.percentage.HasField("value") else None,
                           "precision": _prec(m.percentage)}
                elif which == "float_value":
                    val = {"float": _f32(m.float_value.value) if m.float_value.HasField("value") else None,
                           "precision": _prec(m.float_value)}
                elif which == "string_value":
                    val = {"string": m.string_value}
                elif which == "amount":
                    val = {"amount": _amount(m.amount)}
                else:
                    val = {}
                meas.append({"type": R.ProductMeasurement.ProductMeasurementType.Name(m.type),
                             "analysis": m.analysis_key or None,
                             "analysis_type": analyses.get(m.analysis_key) if m.analysis_key else None,
                             "details": m.details, "uses_internal_standard": m.uses_internal_standard,
                             "is_normalized": m.is_normalized, **val})
            products.append({"role": role(p.reaction_role), "identifiers": _ids(p.identifiers),
                             "is_desired_product": p.is_desired_product if p.HasField("is_desired_product") else None,
                             "measurements": meas})
        outcomes.append({"reaction_time": _quantity(o.reaction_time) if o.HasField("reaction_time") else None,
                         "products": products, "analyses": analyses})
    return {"reaction_id": rxn.reaction_id, "inputs": inputs, "temperature": temp,
            "outcomes": outcomes, "doi": rxn.provenance.doi or None}


def index():
    """The live ORD interface's dataset list (not pinned): [{dataset_id, name, description, reactions}]."""
    status, ctype, body = _get(INDEX, headers={"Accept": "application/json"})
    if status != 200 or ctype.split(";")[0].strip() != "application/json":
        raise OrdError(f"dataset index: HTTP {status} {ctype}")
    d = _json(body)
    keys = {"dataset_id", "name", "description", "reactions"}
    if not isinstance(d, list) or not d:
        raise OrdError("dataset index: not a non-empty list")
    seen = set()
    for x in d:
        if (not isinstance(x, dict) or set(x) != keys or not DS_RE.match(str(x["dataset_id"]))
                or x["dataset_id"] in seen or type(x["reactions"]) is not int or x["reactions"] < 1
                or not isinstance(x["name"], str) or not isinstance(x["description"], str)):
            raise OrdError(f"dataset index: malformed or repeated entry {str(x)[:120]}")
        seen.add(x["dataset_id"])
    return d


def with_product(ds, smiles):
    """Reactions whose recorded products include this structure, matched by canonical SMILES.

    Only compounds with role PRODUCT are compared, and each readable SMILES on a product is
    compared on its own. Both sides are canonicalised the same way: atom maps are removed and
    the comparison is on CXSMILES, so enhanced stereo groups (|o1:2| and the like) must agree. Returns (matches, n_unread): n_unread counts products with no
    readable SMILES (name or molblock only), which were not compared.
    """
    from rdkit import Chem, RDLogger
    from ord_schema.proto import reaction_pb2 as RP
    RDLogger.DisableLog("rdApp.*")
    q = Chem.MolFromSmiles(smiles)
    if q is None:
        raise ValueError(f"not a valid SMILES: {smiles!r}")
    def canon(m):                                         # same on both sides: no atom maps, CXSMILES
        for atom in m.GetAtoms():
            atom.SetAtomMapNum(0)
        return Chem.MolToCXSmiles(m)
    target, matches, unread = canon(q), [], 0
    for rid, rxn in ds["reactions"].items():
        for o in rxn.outcomes:
            for p in o.products:
                if p.reaction_role != RP.ReactionRole.PRODUCT:
                    continue                              # only compounds recorded as products
                mols = [Chem.MolFromSmiles(i.value) for i in p.identifiers if i.type == i.SMILES]
                mols = [m for m in mols if m is not None]
                if not mols:
                    unread += 1
                elif any(canon(m) == target for m in mols):
                    matches.append(rid)
    return sorted(set(matches)), unread
PYEOF
ord-venv/bin/python -c 'import ordsk; print("ordsk ready, ord-data", ordsk.COMMIT[:12])'
```

```text
ordsk ready, ord-data 5274485bd65d
```

- `pointer(dataset_id)` reads the dataset's Git LFS pointer at the pinned commit. It raises
  `Retired` (with `.replacements`) or `NotFound`, the latter only for GitHub's own not-found
  reply when the id isn't in the retired list either.
- `download(dataset_id, dest="ord_data")` asks the Hugging Face LFS mirror for the object with
  that exact sha256 and size, downloads it from the location the mirror gives (only the
  location: none of the reply's headers are sent), checks both, and writes the file and a
  sidecar (`ord_data/.ord-meta/<id>.json`). A verified cached file is reused, and a corrupt
  one is fetched again. Requests and redirects go only to https on GitHub, Hugging Face and
  ORD hosts.
- `load(dataset_id)` reads the file once, checks those bytes against the pinned pointer's
  sha256 and size, then parses the same bytes, checking the dataset id in the file's metadata,
  the columns, and that every row's reaction carries its row's id.
- `retired()` reads `retired_datasets.csv`, which is pinned by sha256 and size too, so a
  partial ledger can't turn `Retired` into `NotFound`.
- `summary(reaction)` flattens one reaction. `with_product(dataset, smiles)` finds reactions
  whose products include a structure. `index()` lists every dataset on the live ORD site.
- Failures raise `OrdError`. An error reply is never read as "none".

## Find a dataset and download it

`index()` is the live site's list of datasets, with their reaction counts. It isn't pinned: a
dataset added after the pinned commit appears there, and `pointer()` then raises `NotFound`
for it until you move `COMMIT` forward. On 2026-12-15 the two agreed exactly (94 datasets).

```bash
ord-venv/bin/python - <<'EOF'
import ordsk
A = "ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c"
for d in sorted(ordsk.index(), key=lambda d: -d["reactions"])[:3]:
    print(f'{d["reactions"]:>7}  {d["dataset_id"]}  {d["name"][:48]}')
print(ordsk.pointer(A))
try:
    ordsk.pointer("ord_dataset-1158e351757f315b93cbcbe7bc55f38e")
except ordsk.Retired as e:
    print(f"retired: {len(e.replacements)} replacements, first {e.replacements[0]}")
path = ordsk.download(A)
ds = ordsk.load(A)
print(path, "|", ds["name"], "|", len(ds["reactions"]), "reactions")
EOF
```

```text
 409035  ord_dataset-e7830cd6b11158b43994ccfb5ee9acb3  Training data from https://doi.org/10.1039/C8SC0
 147958  ord_dataset-3d996df040a270112aabe120c3727a51  uspto-grants-2014
 146889  ord_dataset-1254900636d6635dfbfb46101295b2e2  uspto-grants-2015
{'path': 'data/5e/ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c.parquet', 'oid': 'db14bde879458050bab0369d1db75657166df4d050b099a94532866f4df2b823', 'size': 8398}
retired: 41 replacements, first ord_dataset-ca811a23e9d44f4f0a65d6456701856e
ord_data/ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c.parquet | Ligand screening for Aza-Heck cyclization in total synthesis of Impatien A | 24 reactions
```

## Read one reaction

`summary()` keeps every component's own role and amount, the conditions, and each outcome's
measurements with their analysis. Reaction `ord-896bdfe32c1c4e8fa00d8939433055b3` is one well
of a 24-ligand screen for an aza-Heck cyclization.

```bash
ord-venv/bin/python - <<'EOF'
import ordsk
ds = ordsk.load("ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c")
s = ordsk.summary(ds["reactions"]["ord-896bdfe32c1c4e8fa00d8939433055b3"])
for i in s["inputs"]:
    name = next((v for t, v, _ in i["identifiers"] if t == "NAME"), None) or next(v for t, v, _ in i["identifiers"] if t == "SMILES")
    a = i["amount"]
    print(f'{i["input"]:<10} {i["role"]:<9} {name[:44]:<44} {a["value"]} {a["units"]}')
print("temperature", s["temperature"], "| doi", s["doi"])
for o in s["outcomes"]:
    for p in o["products"]:
        for m in p["measurements"]:
            print(o["reaction_time"], p["role"], p["is_desired_product"], m["type"], m["percentage"], m["analysis"], m["analysis_type"])
EOF
```

```text
Catalysts  CATALYST  (1,5-Cyclooctadiene)bis[(trimethylsilyl)meth 0.13 MILLIGRAM
Catalysts  REAGENT   tributylamine                                4.1 MICROLITER
Catalysts  SOLVENT   acetonitrile                                 150.0 MICROLITER
Ligand     REAGENT   (R)-1,1’-binaphthyl-2,2’-diyl ethyl phosphit 1.0 MICROMOLE
Reactant   REACTANT  COc1cc(C(=O)NOc2ccccc2)c(C2=C(C)c3ccc4c(c3C2 1.49 MILLIGRAM
Reactant   SOLVENT   acetonitrile                                 150.0 MICROLITER
temperature (80.0, 'CELSIUS', None) | doi 10.1021/acs.orglett.1c02767
(24.0, 'HOUR', None) PRODUCT True YIELD 39.0 LC-MS LCMS
(24.0, 'HOUR', None) PRODUCT True YIELD 40.0 1H-NMR IR
None REACTANT None YIELD 12.0 LC-MS LCMS
None REACTANT None YIELD 16.0 1H-NMR NMR_1H
```

The input keys (`Catalysts`, `Ligand`, `Reactant`) are the submitter's grouping; the second
column is the role. There are two product yields, one per analysis. The one under the key
`1H-NMR` is recorded with analysis type `IR`, and is reported as recorded. The second outcome
records unreacted starting material (role REACTANT) with its own "yield".

## Compare outcomes across a screen

Rank the 24 ligands by the LC-MS yield of the desired product, keeping
the yields recorded under the `1H-NMR` key beside them. The desired product is chosen by
`is_desired_product`, not by its position, and every yield is keyed by outcome, product,
analysis key and measurement, so two products' numbers are never mixed and a repeated
measurement never overwrites another. A measured 0.0 ranks below every measured yield and
above reactions with no yield.

```bash
ord-venv/bin/python - <<'EOF'
import ordsk
ds = ordsk.load("ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c")
rows = []
for rid, rxn in ds["reactions"].items():
    s = ordsk.summary(rxn)
    lig = [i for i in s["inputs"] if i["input"] == "Ligand"]
    name = lig[0]["identifiers"][0][1] if lig else "(no ligand)"
    # every desired-product yield, keyed (outcome, product, analysis key, measurement) so none overwrite
    y = {(k, j, m["analysis"], n): (m["analysis_type"], m["percentage"])
         for k, o in enumerate(s["outcomes"]) for j, p in enumerate(o["products"]) if p["is_desired_product"]
         for n, m in enumerate(p["measurements"]) if m["type"] == "YIELD"}
    lc = [v for key, v in y.items() if key[2] == "LC-MS" and v[1] is not None]
    nmr = [v for key, v in y.items() if key[2] == "1H-NMR"]
    rows.append((max((v[1] for v in lc), default=None), lc, nmr, name))
# measured yields first (highest to lowest, 0.0 included); reactions with no LC-MS yield last
rows.sort(key=lambda r: (r[0] is None, -(r[0] or 0)))
for best, lc, nmr, name in rows[:5]:
    print(f"LC-MS {lc}  1H-NMR {nmr}  {name[:40]}")
print(sum(bool(r[2]) for r in rows), "of", len(rows), "reactions also have a desired-product yield under the key 1H-NMR")
EOF
```

```text
LC-MS [('LCMS', 39.0)]  1H-NMR [('IR', 40.0)]  (R)-1,1’-binaphthyl-2,2’-diyl ethyl phos
LC-MS [('LCMS', 20.0)]  1H-NMR [('IR', 19.0)]  (R)-ShiP
LC-MS [('LCMS', 11.0)]  1H-NMR []  BIPOL-Al (R)
LC-MS [('LCMS', 10.0)]  1H-NMR [('IR', 7.0)]  Tris[3,5-bis(trifluoromethyl)phenyl]phos
LC-MS [('LCMS', 8.0)]  1H-NMR []  (S)-PipPhos
5 of 24 reactions also have a desired-product yield under the key 1H-NMR
```

## Find precedent for a product

`with_product()` canonicalises the query and each SMILES recorded on a PRODUCT-role compound
the same way with RDKit (atom maps removed, written as CXSMILES) and compares them one at a
time, so a malformed alternate never hides a readable match. An unmapped query matches an
atom-mapped record. Enhanced stereo groups are part of the comparison: a query written with
`|o1:1|` (stereo known only relative to another centre) matches only records with the same
group, and a plain stereo query doesn't match them. Products recorded only by name or molblock can't be compared, so the second number
says how many were skipped. A result of zero matches with zero skipped means the
dataset has no such product; with skipped products, it means only that none of the readable
ones matched.

```bash
ord-venv/bin/python - <<'EOF'
import ordsk
ds = ordsk.load("ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c")
hits, unread = ordsk.with_product(ds, "COc1cc2c(cc1OC)C1(Cc3c(ccc4c3OCO4)C1=C)NC2=O")
print(len(hits), "reactions record this product;", unread, "products had no readable SMILES")
hits, unread = ordsk.with_product(ds, "CC(=O)Oc1ccccc1C(=O)O")
print(len(hits), "reactions record aspirin;", unread, "products had no readable SMILES")
EOF
```

```text
24 reactions record this product; 0 products had no readable SMILES
0 reactions record aspirin; 0 products had no readable SMILES
```

To search all of ORD, download every dataset you need (1.29 GB in total at the pinned commit;
the three largest are 93–107 MB) and run `with_product()` over each. The 409,035-reaction
`C8SC04228D` training set and the `uspto-grants-*` datasets are most of that.

## Get the files

Download a dataset, verified, and export its product measurements as a flat CSV. One row per
measurement, with the outcome and product indexes, the product's role, SMILES and name, every
value kind the schema allows (percentage, float, string, or an amount with its kind and
units, plus any precision), and the analysis key and type it came from. The CSV is written to
a temporary file and renamed into place. A provenance file records the source commit and the
dataset file's sha256, the licence and its link, the attribution, the dataset DOI and a note
of what was changed.

```bash
ord-venv/bin/python - <<'EOF'
import csv, hashlib, json, os, tempfile, ordsk
A = "ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c"
ordsk.download(A)
ds = ordsk.load(A)
out = "ord_measurements.csv"
cols = ["dataset_id", "reaction_id", "outcome_index", "product_index", "product_role", "is_desired_product",
        "product_smiles", "product_name", "measurement", "analysis_key", "analysis_type", "details",
        "percentage", "float_value", "string_value", "amount_kind", "amount_value", "amount_units",
        "precision", "reaction_time", "doi"]
fd, tmp = tempfile.mkstemp(dir=".", prefix=".ord_measurements-")
with os.fdopen(fd, "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(cols)
    for rid in sorted(ds["reactions"]):
        s = ordsk.summary(ds["reactions"][rid])
        for k, o in enumerate(s["outcomes"]):
            t = "" if o["reaction_time"] is None else f'{o["reaction_time"][0]} {o["reaction_time"][1]}'
            for j, p in enumerate(o["products"]):
                smi = ";".join(v for ty, v, _ in p["identifiers"] if ty == "SMILES")
                nm = ";".join(v for ty, v, _ in p["identifiers"] if ty == "NAME")
                for m in p["measurements"]:
                    a = m.get("amount") or {}
                    w.writerow([A, rid, k, j, p["role"], p["is_desired_product"], smi, nm, m["type"], m["analysis"],
                                m["analysis_type"], m["details"], m.get("percentage"), m.get("float"), m.get("string"),
                                a.get("kind"), a.get("value"), a.get("units"),
                                m.get("precision", a.get("precision")), t, s["doi"]])
os.replace(tmp, out)
ptr = ordsk.pointer(A)
prov = {"output": out, "output_sha256": hashlib.sha256(open(out, "rb").read()).hexdigest(),
        "source": {"dataset_id": A, "name": ds["name"], "ord_data_commit": ordsk.COMMIT, "path": ptr["path"],
                   "sha256": ptr["oid"], "size": ptr["size"]},
        "licence": "CC BY-SA 4.0", "licence_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "attribution": "Open Reaction Database (https://open-reaction-database.org), ord-data commit " + ordsk.COMMIT,
        "dataset_doi": "10.5281/zenodo.4321713",
        "cite": "Kearnes SM et al. The Open Reaction Database. J Am Chem Soc 2021. doi:10.1021/jacs.1c09820",
        "changes": "Flattened from ORD Reaction protocol buffers to one row per product measurement; float32 "
                   "values written as their shortest exact decimal; no values added, inferred or removed."}
json.dump(prov, open(out + ".provenance.json", "w"), indent=1)
print(sum(1 for _ in open(out)) - 1, "rows ->", out, "| provenance ->", out + ".provenance.json")
print(prov["licence_url"], "|", prov["dataset_doi"])
EOF
```

```text
58 rows -> ord_measurements.csv | provenance -> ord_measurements.csv.provenance.json
https://creativecommons.org/licenses/by-sa/4.0/ | 10.5281/zenodo.4321713
```

The CSV is adapted material. If you share it, share it under CC BY-SA 4.0 (or a compatible
licence) with the attribution, licence link and change note from the provenance file.

## Joining to other skills

- **pubchem** — look up a component or product by SMILES or InChIKey. ORD often records a
  name with a SMILES that was resolved through PubChem; the identifier's `details` field says
  so ("NAME resolved by the PubChem API").
- **datamol** — standardise and featurise the SMILES in a yields table before modelling.
- **aizynthfinder** — check a predicted route step against measured precedent from ORD.
- **chembl** — bioactivity for the products, when they are drug-like. Join on InChIKey or
  canonical SMILES, never on names.

## Try it

**Data:** the pinned ord-data commit (CC BY-SA 4.0): the 24-reaction aza-Heck ligand screen
`ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c`, two retired ids, and the live dataset index.
**Run:** the block makes its own environment and helper in a fresh directory, checks the live
files and replies, then checks that malformed or failing replies, served by stubs, raise
`OrdError` rather than reading as "not found" or "none". **Expect:** `all 80 checks passed`.
It takes about two minutes, mostly installing `ord-schema`.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
python3 -m venv ord-venv || exit 1
ord-venv/bin/pip install -q "ord-schema==0.10.2" || exit 1
cat > ordsk.py <<'PYEOF'
"""ordsk.py - Open Reaction Database (CC BY-SA 4.0) files at a pinned ord-data commit.

The dataset files live in Git LFS. Each file's LFS pointer at the pinned commit gives its
sha256 and size; the bytes come from ORD's Hugging Face LFS mirror and are checked against
that pointer before anything is kept or parsed. NotFound means the pinned commit has no such
dataset and does not list it as retired; any other failure raises OrdError.
"""
import csv, hashlib, http.client, io, json, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

COMMIT = "5274485bd65df23794517aef6a3f6e0ac982a8ce"     # ord-data main, 2026-12-11
RAW = f"https://raw.githubusercontent.com/open-reaction-database/ord-data/{COMMIT}/"
LFS = "https://huggingface.co/datasets/open-reaction-database/ord-data.git/info/lfs/objects/batch"
INDEX = "https://open-reaction-database.org/api/datasets"
UA = "heurekaskills-ord/1.0 (+https://heurekaskills.com/ord/)"
DS_RE = re.compile(r"\Aord_dataset-[0-9a-f]{32}\Z")
RXN_RE = re.compile(r"\Aord-[0-9a-f]{32}\Z")
OID_RE = re.compile(r"\A[0-9a-f]{64}\Z")
RETIRED = ("680aa6729d47709704468ef514d2cb8df8ccda662782b1f1a511dcff81d613a8", 103663)  # at COMMIT
HOSTS = ("raw.githubusercontent.com", "huggingface.co", "open-reaction-database.org")
SMALL = 4 * 1024 * 1024             # pointers, CSVs and JSON replies are far smaller
MAX_FILE = 128 * 1024 * 1024        # the largest dataset at COMMIT is 107,022,316 bytes


class OrdError(Exception):
    """A request failed, or a reply or file was not in the documented shape."""


class NotFound(OrdError):
    """The pinned commit has no file for this dataset id and does not list it as retired."""


class Retired(OrdError):
    """The dataset id was retired; .replacements lists the datasets that now hold its reactions."""
    def __init__(self, dataset_id, replacements):
        super().__init__(f"{dataset_id} is retired; its reactions are in {', '.join(replacements)}")
        self.dataset_id, self.replacements = dataset_id, list(replacements)


def _no_dups(pairs):
    keys = [k for k, _ in pairs]
    if len(keys) != len(set(keys)):
        raise OrdError(f"duplicate JSON key in {keys}")
    return dict(pairs)


def _bad_const(name):
    raise OrdError(f"invalid JSON constant {name}")


def _json(body):
    try:
        return json.loads(body.decode("utf-8"), object_pairs_hook=_no_dups, parse_constant=_bad_const)
    except (UnicodeDecodeError, ValueError) as e:
        raise OrdError(f"reply is not valid JSON: {e}") from None


def _allowed(url):
    p = urllib.parse.urlsplit(url)
    host = p.hostname or ""
    return p.scheme == "https" and (host in HOSTS or host.endswith(".hf.co"))


class _Redirect(urllib.request.HTTPRedirectHandler):
    """Follow a redirect only to https on GitHub, Hugging Face or ORD hosts."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not _allowed(newurl):
            raise OrdError(f"refused redirect to {newurl[:80]}")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_OPENER = urllib.request.build_opener(_Redirect)


def _fetch(url, *, data=None, headers=None, cap=SMALL):
    """One request. Returns (status, content_type, body); reads at most cap + 1 bytes."""
    h = {"User-Agent": UA, **(headers or {})}
    req = urllib.request.Request(url, data=data, headers=h, method="POST" if data else "GET")
    try:
        if not _allowed(url):
            raise OrdError(f"refused request to {url[:80]}")
        with _OPENER.open(req, timeout=120) as r:
            return r.status, r.headers.get("Content-Type", ""), _whole(r, r.headers, cap)
    except urllib.error.HTTPError as e:
        hdrs = e.headers or {}
        return e.code, hdrs.get("Content-Type", ""), (_whole(e, hdrs, cap) if e.fp else b"")


def _whole(r, headers, cap):
    """Read at most cap + 1 bytes; a body shorter or longer than its Content-Length is retried."""
    body = r.read(cap + 1)
    n = headers.get("Content-Length")
    if n is not None and n.isdigit() and len(body) <= cap and len(body) != int(n):
        raise http.client.IncompleteRead(body, int(n) - len(body))
    return body


def _get(url, **kw):
    """_fetch with retries on transport errors and 5xx. Never returns a 5xx."""
    last = None
    for attempt in range(4):
        try:
            status, ctype, body = _fetch(url, **kw)
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = f"{type(e).__name__}: {e}"
        else:
            if status < 500:
                return status, ctype, body
            last = f"HTTP {status}"
        time.sleep(2 * (attempt + 1))
    raise OrdError(f"{url}: {last} after 4 attempts")


def retired():
    """retired_datasets.csv at COMMIT: {retired_id: [replacement_id, ...]}.

    One retired id can map to several replacements (the old single uspto-grants dataset was
    split into one dataset per grant year).
    """
    status, _, body = _get(RAW + "retired_datasets.csv")
    if status != 200:
        raise OrdError(f"retired_datasets.csv: HTTP {status}")
    if len(body) != RETIRED[1] or hashlib.sha256(body).hexdigest() != RETIRED[0]:
        raise OrdError("retired_datasets.csv does not match the copy pinned at COMMIT")
    rows = list(csv.reader(io.StringIO(body.decode("utf-8"), newline="")))
    out = {}
    for row in rows[1:]:                                  # header: retired_dataset_id,...,replacement_path
        out.setdefault(row[0], []).append(row[2])
    return out


def pointer(dataset_id):
    """The dataset's LFS pointer at COMMIT: {'path', 'oid', 'size'}."""
    if not isinstance(dataset_id, str) or not DS_RE.match(dataset_id):
        raise ValueError(f"not an ORD dataset id: {dataset_id!r}")
    path = f"data/{dataset_id[12:14]}/{dataset_id}.parquet"
    status, _, body = _get(RAW + path)
    if status == 404 and body == b"404: Not Found":
        rep = retired().get(dataset_id)
        if rep:
            raise Retired(dataset_id, rep)
        raise NotFound(f"no dataset {dataset_id} at ord-data {COMMIT[:12]}")
    if status != 200:
        raise OrdError(f"{path}: HTTP {status}")
    lines = body.decode("ascii", "replace").split("\n")
    if (len(lines) != 4 or lines[3] != "" or lines[0] != "version https://git-lfs.github.com/spec/v1"
            or not lines[1].startswith("oid sha256:") or not lines[2].startswith("size ")):
        raise OrdError(f"{path}: not a Git LFS pointer")
    oid, size = lines[1][11:], lines[2][5:]
    if not OID_RE.match(oid) or not size.isdigit() or not 0 < int(size) <= MAX_FILE:
        raise OrdError(f"{path}: malformed pointer oid or size")
    return {"path": path, "oid": oid, "size": int(size)}


def _href(oid, size):
    """Ask the LFS mirror where the object with this exact oid and size can be downloaded."""
    req = json.dumps({"operation": "download", "transfers": ["basic"],
                      "objects": [{"oid": oid, "size": size}]}).encode()
    hdr = {"Accept": "application/vnd.git-lfs+json", "Content-Type": "application/vnd.git-lfs+json"}
    status, _, body = _get(LFS, data=req, headers=hdr)
    if status != 200:
        raise OrdError(f"LFS batch: HTTP {status}")
    d = _json(body)
    objs = d.get("objects") if isinstance(d, dict) else None
    if not isinstance(objs, list) or len(objs) != 1 or not isinstance(objs[0], dict):
        raise OrdError("LFS batch: reply has no single object")
    o = objs[0]
    if "error" in o or o.get("oid") != oid or o.get("size") != size:
        raise OrdError(f"LFS batch: object error or a different object: {str(o)[:200]}")
    acts = o.get("actions")
    act = acts.get("download") if isinstance(acts, dict) else None
    href = act.get("href") if isinstance(act, dict) else None
    if not isinstance(href, str) or not _allowed(href):
        raise OrdError(f"LFS batch: unexpected download location {str(href)[:80]}")
    return href                                       # the reply's headers are never forwarded


def _sidecar_path(dest, dataset_id):
    return os.path.join(dest, ".ord-meta", dataset_id + ".json")


def _write_atomic(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path), prefix=".ord-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def download(dataset_id, dest="ord_data", max_bytes=MAX_FILE):
    """Download one dataset file at COMMIT, verified by size and sha256. Returns its path."""
    ptr = pointer(dataset_id)
    if ptr["size"] > max_bytes:
        raise OrdError(f"{dataset_id} is {ptr['size']} bytes, over max_bytes={max_bytes}")
    path = os.path.join(dest, dataset_id + ".parquet")
    meta = {"dataset_id": dataset_id, "ord_data_commit": COMMIT, "path": ptr["path"],
            "size": ptr["size"], "sha256": ptr["oid"], "source": f"{RAW}{ptr['path']} (Git LFS object)",
            "licence": "CC BY-SA 4.0 (ord-data)"}
    if os.path.exists(path):
        with open(path, "rb") as f:
            have = f.read(max_bytes + 1)
        if len(have) == ptr["size"] and hashlib.sha256(have).hexdigest() == ptr["oid"]:
            _write_atomic(_sidecar_path(dest, dataset_id), json.dumps(meta, indent=1).encode())
            return path                                   # good cache; sidecar (re)written
    href = _href(ptr["oid"], ptr["size"])
    body = None
    for attempt in range(3):
        status, _, got = _get(href, cap=ptr["size"])
        if status != 200:
            raise OrdError(f"{dataset_id}: download HTTP {status}")
        if len(got) == ptr["size"]:
            body = got
            break
        time.sleep(2 * (attempt + 1))                     # short or long body: fetch again
    if body is None:
        raise OrdError(f"{dataset_id}: download was {len(got)} bytes, pointer says {ptr['size']}")
    if hashlib.sha256(body).hexdigest() != ptr["oid"]:
        raise OrdError(f"{dataset_id}: sha256 does not match the pinned pointer")
    os.makedirs(dest, exist_ok=True)
    _write_atomic(_sidecar_path(dest, dataset_id), json.dumps(meta, indent=1).encode())
    _write_atomic(path, body)
    return path


def load(dataset_id, dest="ord_data"):
    """Parse a downloaded dataset from bytes checked against the pinned pointer.

    Returns {'dataset_id', 'name', 'description', 'reactions': {reaction_id: Reaction}}.
    """
    from ord_schema.proto import reaction_pb2
    import pyarrow as pa, pyarrow.parquet as pq
    ptr = pointer(dataset_id)
    path = os.path.join(dest, dataset_id + ".parquet")
    try:
        with open(path, "rb") as f:
            body = f.read(MAX_FILE + 1)                   # one read: these bytes are checked and parsed
    except OSError as e:
        raise OrdError(f"{dataset_id}: not downloaded ({e}); call download() first") from None
    if len(body) != ptr["size"] or hashlib.sha256(body).hexdigest() != ptr["oid"]:
        raise OrdError(f"{dataset_id}: file does not match the pointer pinned at COMMIT; download() again")
    try:
        pf = pq.ParquetFile(io.BytesIO(body))
        table = pf.read()
    except (pa.ArrowException, OSError, ValueError) as e:
        raise OrdError(f"{dataset_id}: not a readable Parquet file: {e}") from None
    md = pf.schema_arrow.metadata or {}
    if table.column_names != ["reaction_id", "reaction"] or md.get(b"ord.schema_version") != b"1":
        raise OrdError(f"{dataset_id}: unexpected columns {table.column_names} or schema version")
    if md.get(b"ord.dataset_id") != dataset_id.encode():
        raise OrdError(f"{dataset_id}: file metadata names {md.get(b'ord.dataset_id')!r}")
    if table.num_rows == 0:
        raise OrdError(f"{dataset_id}: no reactions")
    ids, blobs = table.column("reaction_id").to_pylist(), table.column("reaction").to_pylist()
    reactions = {}
    for rid, blob in zip(ids, blobs):
        if not isinstance(rid, str) or not RXN_RE.match(rid) or rid in reactions:
            raise OrdError(f"{dataset_id}: bad or repeated reaction id {rid!r}")
        try:
            rxn = reaction_pb2.Reaction.FromString(blob)
        except Exception as e:                            # protobuf DecodeError
            raise OrdError(f"{rid}: reaction does not decode: {e}") from None
        if rxn.reaction_id != rid:
            raise OrdError(f"{rid}: row holds reaction {rxn.reaction_id!r}")
        reactions[rid] = rxn
    return {"dataset_id": dataset_id, "name": md.get(b"ord.name", b"").decode("utf-8"),
            "description": md.get(b"ord.description", b"").decode("utf-8"), "reactions": reactions}


def _f32(x):
    """ORD stores values as 32-bit floats. This is the shortest decimal that reads back as the
    same float32, so 0.13 stays 0.13 and two different stored values never print the same."""
    import numpy
    return float(str(numpy.float32(x)))


def _prec(msg):
    return _f32(msg.precision) if msg.HasField("precision") else None


def _quantity(msg):
    """A value-with-units message as (value, units, precision); None where not recorded."""
    value = _f32(msg.value) if msg.HasField("value") else None
    units = type(msg).DESCRIPTOR.fields_by_name["units"].enum_type.values_by_number[msg.units].name
    return value, units, _prec(msg)


def _amount(a):
    kind = a.WhichOneof("kind")
    if kind is None:
        return None                                       # no amount recorded
    if kind == "unmeasured":
        return {"kind": "unmeasured", "value": None, "precision": None, "details": a.unmeasured.details,
                "units": a.unmeasured.UnmeasuredAmountType.Name(a.unmeasured.type)}
    value, units, prec = _quantity(getattr(a, kind))
    out = {"kind": kind, "value": value, "units": units, "precision": prec}
    if kind == "volume":                                  # solvent volume, or solution volume?
        out["volume_includes_solutes"] = a.volume_includes_solutes if a.HasField("volume_includes_solutes") else None
    return out


def _crude_amount(c):
    if c.has_derived_amount:
        return {"kind": "derived", "value": None, "units": None, "precision": None}  # from the source reaction
    return _amount(c.amount)


def _ids(identifiers):
    return [(i.CompoundIdentifierType.Name(i.type), i.value, i.details) for i in identifiers]


def summary(rxn):
    """A flat, exact reading of one reaction: roles, amounts, conditions and outcomes.

    Roles come from each component's reaction_role, never from the input's key; a crude
    component (the product mixture of another reaction) has no role and is marked crude. Missing
    amounts, setpoints and values are None; units are the schema's enum names as recorded
    (UNSPECIFIED is kept, never guessed).
    """
    from ord_schema.proto import reaction_pb2 as R
    role = R.ReactionRole.ReactionRoleType.Name
    inputs = []
    for key in sorted(rxn.inputs):
        inp = rxn.inputs[key]
        for crude, comps in ((False, inp.components), (True, inp.crude_components)):
            for c in comps:
                inputs.append({"input": key, "crude": crude,
                               "role": role(c.reaction_role) if not crude else None,
                               "identifiers": _ids(c.identifiers) if not crude else [("REACTION_ID", c.reaction_id, "")],
                               "amount": _crude_amount(c) if crude else _amount(c.amount),
                               "is_limiting": c.is_limiting if not crude and c.HasField("is_limiting") else None})
    t = rxn.conditions.temperature
    temp = _quantity(t.setpoint) if t.HasField("setpoint") else None
    outcomes = []
    for o in rxn.outcomes:
        analyses = {k: R.Analysis.AnalysisType.Name(v.type) for k, v in o.analyses.items()}
        products = []
        for p in o.products:
            meas = []
            for m in p.measurements:
                if m.analysis_key and m.analysis_key not in analyses:
                    raise OrdError(f"{rxn.reaction_id}: measurement cites unknown analysis {m.analysis_key!r}")
                which = m.WhichOneof("value")
                if which == "percentage":
                    val = {"percentage": _f32(m.percentage.value) if m.percentage.HasField("value") else None,
                           "precision": _prec(m.percentage)}
                elif which == "float_value":
                    val = {"float": _f32(m.float_value.value) if m.float_value.HasField("value") else None,
                           "precision": _prec(m.float_value)}
                elif which == "string_value":
                    val = {"string": m.string_value}
                elif which == "amount":
                    val = {"amount": _amount(m.amount)}
                else:
                    val = {}
                meas.append({"type": R.ProductMeasurement.ProductMeasurementType.Name(m.type),
                             "analysis": m.analysis_key or None,
                             "analysis_type": analyses.get(m.analysis_key) if m.analysis_key else None,
                             "details": m.details, "uses_internal_standard": m.uses_internal_standard,
                             "is_normalized": m.is_normalized, **val})
            products.append({"role": role(p.reaction_role), "identifiers": _ids(p.identifiers),
                             "is_desired_product": p.is_desired_product if p.HasField("is_desired_product") else None,
                             "measurements": meas})
        outcomes.append({"reaction_time": _quantity(o.reaction_time) if o.HasField("reaction_time") else None,
                         "products": products, "analyses": analyses})
    return {"reaction_id": rxn.reaction_id, "inputs": inputs, "temperature": temp,
            "outcomes": outcomes, "doi": rxn.provenance.doi or None}


def index():
    """The live ORD interface's dataset list (not pinned): [{dataset_id, name, description, reactions}]."""
    status, ctype, body = _get(INDEX, headers={"Accept": "application/json"})
    if status != 200 or ctype.split(";")[0].strip() != "application/json":
        raise OrdError(f"dataset index: HTTP {status} {ctype}")
    d = _json(body)
    keys = {"dataset_id", "name", "description", "reactions"}
    if not isinstance(d, list) or not d:
        raise OrdError("dataset index: not a non-empty list")
    seen = set()
    for x in d:
        if (not isinstance(x, dict) or set(x) != keys or not DS_RE.match(str(x["dataset_id"]))
                or x["dataset_id"] in seen or type(x["reactions"]) is not int or x["reactions"] < 1
                or not isinstance(x["name"], str) or not isinstance(x["description"], str)):
            raise OrdError(f"dataset index: malformed or repeated entry {str(x)[:120]}")
        seen.add(x["dataset_id"])
    return d


def with_product(ds, smiles):
    """Reactions whose recorded products include this structure, matched by canonical SMILES.

    Only compounds with role PRODUCT are compared, and each readable SMILES on a product is
    compared on its own. Both sides are canonicalised the same way: atom maps are removed and
    the comparison is on CXSMILES, so enhanced stereo groups (|o1:2| and the like) must agree. Returns (matches, n_unread): n_unread counts products with no
    readable SMILES (name or molblock only), which were not compared.
    """
    from rdkit import Chem, RDLogger
    from ord_schema.proto import reaction_pb2 as RP
    RDLogger.DisableLog("rdApp.*")
    q = Chem.MolFromSmiles(smiles)
    if q is None:
        raise ValueError(f"not a valid SMILES: {smiles!r}")
    def canon(m):                                         # same on both sides: no atom maps, CXSMILES
        for atom in m.GetAtoms():
            atom.SetAtomMapNum(0)
        return Chem.MolToCXSmiles(m)
    target, matches, unread = canon(q), [], 0
    for rid, rxn in ds["reactions"].items():
        for o in rxn.outcomes:
            for p in o.products:
                if p.reaction_role != RP.ReactionRole.PRODUCT:
                    continue                              # only compounds recorded as products
                mols = [Chem.MolFromSmiles(i.value) for i in p.identifiers if i.type == i.SMILES]
                mols = [m for m in mols if m is not None]
                if not mols:
                    unread += 1
                elif any(canon(m) == target for m in mols):
                    matches.append(rid)
    return sorted(set(matches)), unread
PYEOF
cat > checks.py <<'PYEOF'
import hashlib, io, json, os, sys
sys.path.insert(0, os.getcwd())
import ordsk
import pyarrow as pa, pyarrow.parquet as pq
from ord_schema.proto import reaction_pb2 as R

A = "ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c"
A_OID = "db14bde879458050bab0369d1db75657166df4d050b099a94532866f4df2b823"
n = 0
def ok(cond, msg):
    global n
    if not cond:
        raise SystemExit(f"FAIL: {msg}")
    n += 1
    print("ok  ", msg)

def raises(cls, fn, msg, text=None):
    try:
        fn()
    except Exception as e:
        if type(e) is not cls:
            raise SystemExit(f"FAIL: {msg}: raised {type(e).__name__}: {e}")
        if text and text not in str(e):
            raise SystemExit(f"FAIL: {msg}: message was {e}")
        global n
        n += 1
        print("ok  ", msg)
        return e
    raise SystemExit(f"FAIL: {msg}: nothing raised")

# ---- live: the pinned pointer, the download and the parse --------------------------
ptr = ordsk.pointer(A)
ok(ptr == {"path": f"data/5e/{A}.parquet", "oid": A_OID, "size": 8398}, "the pinned LFS pointer gives the expected sha256 and size")
path = ordsk.download(A)
body = open(path, "rb").read()
ok(len(body) == 8398 and hashlib.sha256(body).hexdigest() == A_OID, "the downloaded file matches the pointer")
meta = json.load(open(os.path.join("ord_data", ".ord-meta", A + ".json")))
ok(meta["ord_data_commit"] == ordsk.COMMIT and meta["sha256"] == A_OID, "the sidecar records the commit and sha256")
ds = ordsk.load(A)
ok(ds["name"] == "Ligand screening for Aza-Heck cyclization in total synthesis of Impatien A", "the file's own metadata names the dataset")
ok(len(ds["reactions"]) == 24, "the dataset holds 24 reactions")

s = ordsk.summary(ds["reactions"]["ord-ee2b8f502505413bb1872c30562289ff"])
react = [i for i in s["inputs"] if i["role"] == "REACTANT"]
ok(len(react) == 1 and react[0]["amount"] == {"kind": "mass", "value": 1.49, "units": "MILLIGRAM", "precision": None} and react[0]["is_limiting"] is True,
   "the limiting reactant is 1.49 MILLIGRAM")
mecn = {i["input"]: i["amount"] for i in s["inputs"] if i["role"] == "SOLVENT"}
ok(mecn == {"Catalysts": {"kind": "volume", "value": 150.0, "units": "MICROLITER", "precision": None, "volume_includes_solutes": True},
            "Reactant": {"kind": "volume", "value": 150.0, "units": "MICROLITER", "precision": None, "volume_includes_solutes": None}},
   "the two 150 MICROLITER acetonitrile volumes keep their recorded solute flags (true, and not recorded)")
tba = [i for i in s["inputs"] if any(x[1] == "tributylamine" for x in i["identifiers"])]
ok(len(tba) == 1 and tba[0]["input"] == "Catalysts" and tba[0]["role"] == "REAGENT",
   "tributylamine sits under the 'Catalysts' input but its role is REAGENT")
ok(s["temperature"] == (80.0, "CELSIUS", None), "the temperature setpoint is 80 CELSIUS")
ok(s["outcomes"][0]["reaction_time"] == (24.0, "HOUR", None), "the reaction time is 24 HOUR")
prod = s["outcomes"][0]["products"][0]
ok(("SMILES", "C=C1c2ccc3c(c2CC12NC(=O)c1cc(OC)c(OC)cc12)OCO3", "Drawn with Ketcher") in prod["identifiers"],
   "the product keeps its recorded SMILES identifier")
y = [m for p in s["outcomes"][0]["products"] if p["role"] == "PRODUCT" for m in p["measurements"] if m["type"] == "YIELD"]
ok([(m["percentage"], m["analysis"], m["analysis_type"]) for m in y] == [(1.0, "LC-MS", "LCMS")], "ord-ee2b...: one LC-MS yield of 1%")

s2 = ordsk.summary(ds["reactions"]["ord-896bdfe32c1c4e8fa00d8939433055b3"])
y2 = [(m["percentage"], m["analysis"], m["analysis_type"]) for o in s2["outcomes"] for p in o["products"]
      if p["role"] == "PRODUCT" and p["is_desired_product"] for m in p["measurements"] if m["type"] == "YIELD"]
ok(y2 == [(39.0, "LC-MS", "LCMS"), (40.0, "1H-NMR", "IR")], "ord-896b...: two product yields, the 1H-NMR one recorded with analysis type IR")
left = [m["percentage"] for o in s2["outcomes"] for p in o["products"] if p["role"] == "REACTANT" for m in p["measurements"]]
ok(left == [12.0, 16.0], "a second outcome records leftover starting material as a REACTANT 'yield'")

e = raises(ordsk.Retired, lambda: ordsk.pointer("ord_dataset-a0eff6fe4b4143f284f0fc5ac503acad"), "a retired dataset id raises Retired")
ok(e.replacements == ["ord_dataset-ca811a23e9d44f4f0a65d6456701856e"], "... naming its replacement")
e = raises(ordsk.Retired, lambda: ordsk.pointer("ord_dataset-1158e351757f315b93cbcbe7bc55f38e"), "the old single uspto-grants dataset is retired")
ok(len(e.replacements) == 41, "... into 41 per-year datasets")
raises(ordsk.NotFound, lambda: ordsk.pointer("ord_dataset-" + "0" * 32), "an id the pinned commit doesn't have raises NotFound")
RET_BODY = ordsk._get(ordsk.RAW + "retired_datasets.csv")[2]
raises(ValueError, lambda: ordsk.pointer("ord_dataset-XYZ"), "a malformed id is refused before any request")

ix = ordsk.index()
ok(len(ix) >= 90 and {"dataset_id": A, "name": ds["name"], "reactions": 24,
   "description": "24 ligands are screened for the aza-Heck cyclization in a total synthesis of Impatien A."} in ix,
   "the live index lists the dataset with 24 reactions")
m, unread = ordsk.with_product(ds, "C=C1c2ccc3c(c2CC12NC(=O)c1cc(OC)c(OC)cc12)OCO3")
ok(len(m) == 24 and unread == 0, "the aza-Heck product is found in all 24 reactions by canonical SMILES")
m2, _ = ordsk.with_product(ds, "COc1cc2c(cc1OC)C1(Cc3c(ccc4c3OCO4)C1=C)NC2=O")
ok(m2 == m, "another spelling of the same SMILES finds the same 24 reactions")
m, unread = ordsk.with_product(ds, "C1=CC=CC=C1")
ok(m == [] and unread == 0, "benzene is a product of none of them")

# ---- the cache: a good file is reused, a corrupt one fetched again -----------------
real_href = ordsk._href
def no_net(*a, **k):
    raise RuntimeError("network used")
ordsk._href = no_net
ok(ordsk.download(A) == path, "a verified cached file is reused without downloading")
os.remove(os.path.join("ord_data", ".ord-meta", A + ".json"))
ordsk.download(A)
sc = os.path.join("ord_data", ".ord-meta", A + ".json")
ok(os.path.exists(sc) and json.load(open(sc))["sha256"] == A_OID, "a missing sidecar is rebuilt from the verified file")
ordsk._href = real_href
open(path, "r+b").write(b"X")              # same size, wrong bytes
ordsk.download(A)
ok(hashlib.sha256(open(path, "rb").read()).hexdigest() == A_OID, "a corrupt cached file is downloaded again")

raises(ordsk.OrdError, lambda: ordsk.download(A, dest="capped", max_bytes=100), "a file over max_bytes is refused before downloading", "over max_bytes")

# ---- stubbed failures: none of these may read as 'none' or 'not found' -------------
real_get = ordsk._get
def serve(table):
    def fake(url, **kw):
        for key, reply in table.items():
            if key in url:
                return reply
        raise AssertionError(f"unexpected request {url}")
    return fake
POINTER = f"version https://git-lfs.github.com/spec/v1\noid sha256:{A_OID}\nsize 8398\n".encode()

ordsk._get = serve({".parquet": (200, "text/plain", b"version https://git-lfs.github.com/spec/v1\noid sha256:zz\nsize 1\n")})
raises(ordsk.OrdError, lambda: ordsk.pointer(A), "a malformed LFS pointer raises")
ordsk._get = serve({".parquet": (200, "text/plain", POINTER + b"ext-0-foo sha256:00\n")})
raises(ordsk.OrdError, lambda: ordsk.pointer(A), "an LFS pointer with an extra line raises")
ordsk._get = serve({"retired_datasets.csv": (200, "text/csv", RET_BODY), ".parquet": (404, "text/html", b"<html>gone</html>")})
raises(ordsk.OrdError, lambda: ordsk.pointer("ord_dataset-" + "f" * 32), "a 404 that isn't GitHub's plain not-found body is an error, not NotFound")
ordsk._get = serve({"retired_datasets.csv": (200, "text/csv", RET_BODY), ".parquet": (404, "text/plain", b"404: Not Found")})
raises(ordsk.NotFound, lambda: ordsk.pointer("ord_dataset-" + "f" * 32), "the pinned retired list served by a stub still gives NotFound for an unlisted id")
cut = RET_BODY[:RET_BODY.rindex(b"\n", 0, len(RET_BODY) - 1) + 1]      # drop the last row
last_retired = RET_BODY.decode().strip().split("\n")[-1].split(",")[0]
ordsk._get = serve({"retired_datasets.csv": (200, "text/csv", cut), ".parquet": (404, "text/plain", b"404: Not Found")})
raises(ordsk.OrdError, lambda: ordsk.pointer(last_retired), "a retired list missing its last row raises, not NotFound", "pinned")
ordsk._get = serve({"retired_datasets.csv": (200, "text/csv", RET_BODY.replace(b"uspto", b"USPTO", 1)), ".parquet": (404, "text/plain", b"404: Not Found")})
raises(ordsk.OrdError, lambda: ordsk.pointer("ord_dataset-" + "f" * 32), "a retired list of the right length but other bytes raises", "pinned")

def lfs(obj):
    return serve({"objects/batch": (200, "application/vnd.git-lfs+json", json.dumps({"objects": [obj]}).encode())})
good_act = {"download": {"href": "https://cas-bridge.xethub.hf.co/x", "header": {"Authorization": "Bearer from-the-reply"}}}
ordsk._get = lfs({"oid": A_OID, "size": 8398, "actions": good_act, "error": {"code": 404, "message": "Object does not exist"}})
raises(ordsk.OrdError, lambda: ordsk._href(A_OID, 8398), "an LFS object error raises")
ordsk._get = lfs({"oid": A_OID, "size": 8399, "actions": good_act})
raises(ordsk.OrdError, lambda: ordsk._href(A_OID, 8398), "an LFS reply for the same oid but another size raises")
ordsk._get = lfs({"oid": A_OID, "size": 8398, "actions": [good_act]})
raises(ordsk.OrdError, lambda: ordsk._href(A_OID, 8398), "a malformed actions field raises OrdError")
ordsk._get = lfs({"oid": "0" * 64, "size": 8398, "actions": good_act})
raises(ordsk.OrdError, lambda: ordsk._href(A_OID, 8398), "an LFS reply for a different object raises")
ordsk._get = lfs({"oid": A_OID, "size": 8398, "actions": {"download": {"href": "http://cas-bridge.xethub.hf.co/x"}}})
raises(ordsk.OrdError, lambda: ordsk._href(A_OID, 8398), "a non-https download location raises")
ordsk._get = lfs({"oid": A_OID, "size": 8398, "actions": {"download": {"href": "https://evil.example/x"}}})
raises(ordsk.OrdError, lambda: ordsk._href(A_OID, 8398), "a download location off the Hugging Face hosts raises")
errobj = json.dumps({"oid": A_OID, "size": 8398, "error": {"code": 404}})
goodobj = json.dumps({"oid": A_OID, "size": 8398, "actions": good_act})
ordsk._get = serve({"objects/batch": (200, "application/json", ('{"objects": [%s], "objects": [%s]}' % (errobj, goodobj)).encode())})
raises(ordsk.OrdError, lambda: ordsk._href(A_OID, 8398), "a reply with a duplicated JSON key raises")
ordsk._get = serve({"objects/batch": (200, "application/json", ('{"objects": [%s], "x": NaN}' % goodobj).encode())})
raises(ordsk.OrdError, lambda: ordsk._href(A_OID, 8398), "a reply with a NaN constant raises")

raises(ordsk.OrdError, lambda: ordsk._fetch("https://evil.example/x"), "a request to a host outside GitHub, Hugging Face and ORD is refused", "refused request")
req = ordsk.urllib.request.Request("https://huggingface.co/x")
for bad in ("http://cas-bridge.xethub.hf.co/x", "https://evil.example/x"):
    raises(ordsk.OrdError, lambda: ordsk._Redirect().redirect_request(req, None, 302, "Found", {}, bad), f"a redirect to {bad} is refused", "refused redirect")
ok(ordsk._Redirect().redirect_request(req, None, 302, "Found", {}, "https://us.aws.cdn.hf.co/y") is not None, "a redirect to the Hugging Face CDN is followed")

os.makedirs("stub", exist_ok=True)
def via(body):
    return serve({".parquet": (200, "text/plain", POINTER), "objects/batch":
                  (200, "application/json", json.dumps({"objects": [{"oid": A_OID, "size": 8398, "actions": good_act}]}).encode()),
                  "xethub": (200, "application/octet-stream", body)})
ordsk.time.sleep = lambda s: None
seen = []
def watch(url, **kw):
    seen.append((url, kw.get("headers")))
    return via(body)(url, **kw)
ordsk._get = watch
ordsk.download(A, dest="stub2")
ok([h for u, h in seen if "xethub" in u] == [None], "the object request carries none of the batch reply's headers")
ordsk._get = via(body[:-1])
raises(ordsk.OrdError, lambda: ordsk.download(A, dest="stub"), "a short download is refused", "bytes, pointer says")
ordsk._get = via(b"Y" + body[1:])
raises(ordsk.OrdError, lambda: ordsk.download(A, dest="stub"), "a download with the right size but the wrong sha256 is refused", "sha256")
ok(not os.path.exists(f"stub/{A}.parquet") and all(not f.startswith(".ord-") for f in os.listdir("stub")), "refused downloads leave no file behind")
ordsk._get = real_get

# ---- the transport: a short body is retried, never returned; a 503 is retried ------
class FakeResp:
    def __init__(self, body, length):
        self.status, self._b = 200, body
        self.headers = {"Content-Length": str(length), "Content-Type": "text/plain"}
    def read(self, k): return self._b[:k]
    def __enter__(self): return self
    def __exit__(self, *a): return False
class FakeOpener:
    def open(self, req, timeout=0): return FakeResp(POINTER[:40], len(POINTER))
real_open = ordsk._OPENER
ordsk._OPENER = FakeOpener()
raises(ordsk.OrdError, lambda: ordsk.pointer(A), "a body shorter than its Content-Length is retried, then raises", "after 4 attempts")
ordsk._OPENER = real_open
class ShortErrOpener:
    def open(self, req, timeout=0):
        raise ordsk.urllib.error.HTTPError(req.full_url, 404, "Not Found", {"Content-Length": "28", "Content-Type": "text/plain"},
                                           io.BytesIO(b"404: Not Found"))
ordsk._OPENER = ShortErrOpener()
raises(ordsk.OrdError, lambda: ordsk.pointer(A), "a 404 whose body is shorter than its Content-Length is retried, never NotFound", "after 4 attempts")
ordsk._OPENER = real_open
real_fetch, calls = ordsk._fetch, []
def flaky(url, **kw):
    if not calls:
        calls.append(url)
        return 503, "text/html", b"busy"
    return 200, "text/plain", POINTER
ordsk._fetch = flaky
try:
    got = ordsk.pointer(A)
except ordsk.OrdError:
    got = None
ok(got is not None and got["oid"] == A_OID and len(calls) == 1, "a transient 503 is retried and the next reply used")
ordsk._fetch = real_fetch

# ---- stubbed files: load() checks the parquet against itself and its sidecar --------
real_pointer = ordsk.pointer
def put(rows, dsid=A, version=b"1", cols=("reaction_id", "reaction")):
    t = pa.table({cols[0]: [r[0] for r in rows], cols[1]: [r[1] for r in rows]})
    t = t.replace_schema_metadata({b"ord.schema_version": version, b"ord.dataset_id": dsid.encode(), b"ord.name": b"stub"})
    buf = io.BytesIO(); pq.write_table(t, buf); b = buf.getvalue()
    os.makedirs("stub/.ord-meta", exist_ok=True)
    open(f"stub/{A}.parquet", "wb").write(b)
    ordsk.pointer = lambda d: {"path": "stub", "oid": hashlib.sha256(b).hexdigest(), "size": len(b)}
def rx(rid, **kw):
    r = R.Reaction(reaction_id=rid, **kw); return r.SerializeToString()
r1, r2 = "ord-" + "a" * 32, "ord-" + "b" * 32
put([(r1, rx(r1)), (r2, rx(r2))])
ok(len(ordsk.load(A, dest="stub")["reactions"]) == 2, "a well-formed stub file loads")
ordsk.pointer = real_pointer
raises(ordsk.OrdError, lambda: ordsk.load(A, dest="stub"), "a well-formed file that isn't the pinned object is refused", "pointer pinned")
put([(r1, rx(r1))], dsid="ord_dataset-" + "c" * 32)
raises(ordsk.OrdError, lambda: ordsk.load(A, dest="stub"), "a file whose metadata names another dataset is refused", "metadata names")
put([(r1, rx(r1))], version=b"2")
raises(ordsk.OrdError, lambda: ordsk.load(A, dest="stub"), "an unknown schema version is refused", "schema version")
put([(r1, rx(r1)), (r1, rx(r1))])
raises(ordsk.OrdError, lambda: ordsk.load(A, dest="stub"), "a repeated reaction id is refused", "repeated")
put([(r1, rx(r2))])
raises(ordsk.OrdError, lambda: ordsk.load(A, dest="stub"), "a row whose reaction carries another id is refused", "row holds")
put([])
raises(ordsk.OrdError, lambda: ordsk.load(A, dest="stub"), "a file with no reactions is refused", "no reactions")
put([(r1, b"\xff\xff\xff")])
raises(ordsk.OrdError, lambda: ordsk.load(A, dest="stub"), "a reaction that doesn't decode is refused", "does not decode")
ordsk.pointer = real_pointer

# ---- summary(): nothing is inferred --------------------------------------------------
rxn = R.Reaction(reaction_id=r1)
c = rxn.inputs["solvent"].components.add(); c.reaction_role = R.ReactionRole.SOLVENT
c.identifiers.add(type=R.CompoundIdentifier.SMILES, value="O")
c2 = rxn.inputs["solvent"].components.add(); c2.reaction_role = R.ReactionRole.REACTANT
c2.amount.mass.value = 5.0                               # units left UNSPECIFIED
c3 = rxn.inputs["cat"].components.add(); c3.reaction_role = R.ReactionRole.CATALYST
c3.amount.moles.units = R.Moles.MILLIMOLE                 # units, but no value
c4 = rxn.inputs["cat2"].components.add(); c4.reaction_role = R.ReactionRole.CATALYST
c4.amount.unmeasured.type = R.UnmeasuredAmount.CATALYTIC
c6 = rxn.inputs["drop"].components.add(); c6.reaction_role = R.ReactionRole.REAGENT
c6.amount.unmeasured.type = R.UnmeasuredAmount.CUSTOM; c6.amount.unmeasured.details = "1 drop"
c5 = rxn.inputs["w"].components.add(); c5.reaction_role = R.ReactionRole.WORKUP
c5.amount.mass.value = 1.0000001192092896; c5.amount.mass.units = R.Mass.GRAM; c5.amount.mass.precision = 0.5
cr = rxn.inputs["crude"].crude_components.add(); cr.reaction_id = r2; cr.has_derived_amount = True
o = rxn.outcomes.add(); p = o.products.add(); p.reaction_role = R.ReactionRole.PRODUCT
mm = p.measurements.add(); mm.type = R.ProductMeasurement.YIELD; mm.percentage.value = 50; mm.analysis_key = "hplc"
o.analyses["hplc"].type = R.Analysis.LC
sx = ordsk.summary(rxn)
by_input = {i["input"]: i for i in sx["inputs"]}
by_role = {i["role"]: i for i in sx["inputs"] if i["input"] in ("solvent", "cat")}
ok(by_role["SOLVENT"]["amount"] is None and sx["temperature"] is None, "a missing amount and setpoint read as None")
ok(by_role["REACTANT"]["amount"] == {"kind": "mass", "value": 5.0, "units": "UNSPECIFIED", "precision": None}, "unrecorded units stay UNSPECIFIED")
ok(by_input["cat2"]["amount"] == {"kind": "unmeasured", "value": None, "precision": None, "details": "", "units": "CATALYTIC"}, "an unmeasured catalytic amount reads as CATALYTIC")
ok(by_input["drop"]["amount"] == {"kind": "unmeasured", "value": None, "precision": None, "details": "1 drop", "units": "CUSTOM"}, "a custom amount keeps its text")
ok(by_input["w"]["amount"] == {"kind": "mass", "value": 1.0000001, "units": "GRAM", "precision": 0.5},
   "a float32 value just above 1.0 stays distinct from 1.0, and its precision is kept")
ok(by_input["crude"]["crude"] is True and by_input["crude"]["role"] is None and by_input["crude"]["identifiers"] == [("REACTION_ID", r2, "")],
   "a crude component has no invented role")
ok(by_input["crude"]["amount"] == {"kind": "derived", "value": None, "units": None, "precision": None}, "a derived crude amount reads as derived, not as missing")
ok(by_role["CATALYST"]["amount"] == {"kind": "moles", "value": None, "units": "MILLIMOLE", "precision": None},
   "an amount with units but no value reads value None, not 0")
ok(sx["outcomes"][0]["products"][0]["measurements"][0]["analysis_type"] == "LC", "the measurement's analysis type comes from its analysis key")
mm.analysis_key = "nmr"
raises(ordsk.OrdError, lambda: ordsk.summary(rxn), "a measurement citing an unknown analysis raises", "unknown analysis")

# ---- with_product(): products only, each SMILES on its own ------------------------
q = R.Reaction(reaction_id=r1)
o = q.outcomes.add(); left = o.products.add(); left.reaction_role = R.ReactionRole.REACTANT
left.identifiers.add(type=R.CompoundIdentifier.SMILES, value="CCO")
q2 = R.Reaction(reaction_id=r2)
o2 = q2.outcomes.add(); prod2 = o2.products.add(); prod2.reaction_role = R.ReactionRole.PRODUCT
prod2.identifiers.add(type=R.CompoundIdentifier.SMILES, value="not((a smiles")
prod2.identifiers.add(type=R.CompoundIdentifier.SMILES, value="OCC")
ok(ordsk.with_product({"reactions": {r1: q, r2: q2}}, "CCO") == ([r2], 0),
   "a REACTANT is never a match, and a readable SMILES matches beside a malformed one")
def one(rid, smi):
    x = R.Reaction(reaction_id=rid); pp = x.outcomes.add().products.add(); pp.reaction_role = R.ReactionRole.PRODUCT
    pp.identifiers.add(type=R.CompoundIdentifier.SMILES, value=smi); return x
r3 = "ord-" + "c" * 32
ok(ordsk.with_product({"reactions": {r1: one(r1, "[CH3:1][CH2:2][OH:3]")}}, "CCO") == ([r1], 0), "an unmapped query matches an atom-mapped record")
pair = {"reactions": {r1: one(r1, "C[C@H](O)CC"), r3: one(r3, "C[C@H](O)CC |o1:1|")}}
ok(ordsk.with_product(pair, "C[C@H](O)CC |o1:1|") == ([r3], 0), "a query with an enhanced-stereo group matches only the record with that group")
ok(ordsk.with_product(pair, "C[C@H](O)CC") == ([r1], 0), "a plain stereo query doesn't match a record whose stereo is only relative")

# ---- the live index's shape ----------------------------------------------------------
entry = {"dataset_id": A, "name": "x", "description": "y", "reactions": 3}
for bad, why in (({**entry, "reactions": True}, "a boolean reaction count"), ({**entry, "extra": 1}, "an extra field"),
                 ([entry, entry], "a repeated dataset")):
    ordsk._get = serve({"api/datasets": (200, "application/json", json.dumps(bad if isinstance(bad, list) else [bad]).encode())})
    raises(ordsk.OrdError, ordsk.index, f"an index entry with {why} raises")
ordsk._get = serve({"api/datasets": (200, "text/html", json.dumps([entry]).encode())})
raises(ordsk.OrdError, ordsk.index, "an index reply not labelled application/json raises")
ordsk._get = serve({"api/datasets": (200, "application/json", b'[{"reactions": NaN}]')})
raises(ordsk.OrdError, ordsk.index, "an index reply with NaN raises")
ordsk._get = real_get
print(f"all {n} checks passed")
PYEOF
ord-venv/bin/python checks.py
```

Each check in the helper was removed in turn (49 mutations, run 2026-12-15), and the
block failed for every one.

## Sources

- Open Reaction Database — https://open-reaction-database.org
- ord-data repository — https://github.com/open-reaction-database/ord-data (pinned commit
  5274485bd65df23794517aef6a3f6e0ac982a8ce)
- Hugging Face mirror — https://huggingface.co/datasets/open-reaction-database/ord-data
- ord-schema — https://github.com/open-reaction-database/ord-schema (PyPI `ord-schema` 0.10.2)
- Kearnes SM, Maser MR, Wleklinski M, et al. The Open Reaction Database. *J Am Chem Soc*
  2021;143:18820–18826. PMID 34727496. doi:10.1021/jacs.1c09820
- Open Reaction Database Project. ord-data. Zenodo. doi:10.5281/zenodo.4321713
