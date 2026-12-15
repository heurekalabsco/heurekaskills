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
datasets: ["https://raw.githubusercontent.com/open-reaction-database/ord-data/5274485bd65df23794517aef6a3f6e0ac982a8ce/data/5e/ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c.parquet", "https://raw.githubusercontent.com/open-reaction-database/ord-data/5274485bd65df23794517aef6a3f6e0ac982a8ce/retired_datasets.csv", "https://raw.githubusercontent.com/open-reaction-database/ord-data/5274485bd65df23794517aef6a3f6e0ac982a8ce/LICENSE", "https://open-reaction-database.org/api/datasets"]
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

**Licence: CC BY-SA 4.0 (share-alike). Commercial use is allowed.** Anything you build from
ORD data and share must credit ORD and be shared under the same licence. Details are under
Terms of use below.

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
- **Attribution.** Credit the Open Reaction Database, give the licence and a link to it, and
  say what you changed. For papers, cite Kearnes et al. 2021 (see Sources) and, per
  `CITATION.cff`, the dataset DOI 10.5281/zenodo.4321713. The export below writes all of this
  into its provenance file.
- **Share-alike.** A table you derive from ORD data and share, such as the yields CSV below,
  is an adaptation and goes out under CC BY-SA 4.0. Using the data internally, or publishing
  conclusions drawn from it, doesn't trigger share-alike.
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
  `UNSPECIFIED` for a missing unit. It never assumes one.
- **Values are 32-bit floats** in the protocol buffer. `summary()` gives them to 7 significant
  digits, which is what was stored: 0.13 mg, not 0.12999999523.
- **Outcomes.** A reaction can have several outcomes (for example, at different times). Each
  holds `products`, with their measurements, and `analyses`, a map from a key to an analysis
  with a type (`LCMS`, `NMR_1H`, `WEIGHT`, `HPLC` and so on). A measurement names its analysis
  by key.
- **A "yield" is not always a product yield.** A measurement's `type` is YIELD, but the
  compound it belongs to can have role REACTANT (unreacted starting material) or SIDE_PRODUCT.
  Filter on the product's role and `is_desired_product` before calling a number a yield.
- **One reaction, several yields.** Many screens record an LC-MS yield and an NMR yield for the
  same product. Keep the analysis with each number, and don't average them.
- **Recorded analysis types can be wrong.** In reaction `ord-896bdfe32c1c4e8fa00d8939433055b3`
  the analysis keyed `1H-NMR` is typed `IR`. `summary()` gives both the key and the type, as
  recorded.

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


def _fetch(url, *, data=None, headers=None, cap=SMALL):
    """One request. Returns (status, content_type, body); reads at most cap + 1 bytes."""
    h = {"User-Agent": UA, **(headers or {})}
    req = urllib.request.Request(url, data=data, headers=h, method="POST" if data else "GET")
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            body = r.read(cap + 1)
            n = r.headers.get("Content-Length")
            if n is not None and n.isdigit() and len(body) <= cap and len(body) != int(n):
                raise http.client.IncompleteRead(body, int(n) - len(body))
            return r.status, r.headers.get("Content-Type", ""), body
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Content-Type", "") if e.headers else "", (e.read(cap + 1) if e.fp else b"")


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
    if status != 200 or len(body) > SMALL:
        raise OrdError(f"retired_datasets.csv: HTTP {status}")
    try:
        rows = list(csv.reader(io.StringIO(body.decode("utf-8"), newline="")))
    except (UnicodeDecodeError, csv.Error) as e:
        raise OrdError(f"retired_datasets.csv: {e}") from None
    head = ["retired_dataset_id", "retired_name", "replacement_dataset_id", "replacement_name", "replacement_path"]
    if not rows or rows[0] != head:
        raise OrdError(f"retired_datasets.csv: unexpected header {rows[:1]}")
    out = {}
    for row in rows[1:]:
        if len(row) != 5 or not DS_RE.match(row[0]) or not DS_RE.match(row[2]) or row[2] in out.get(row[0], []):
            raise OrdError(f"retired_datasets.csv: malformed or repeated row {row}")
        out.setdefault(row[0], []).append(row[2])
    if sum(map(len, out.values())) < 500:   # 540 rows at COMMIT
        raise OrdError(f"retired_datasets.csv: only {len(out)} rows; incomplete")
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
    act = (o.get("actions") or {}).get("download")
    href = act.get("href") if isinstance(act, dict) else None
    host = urllib.parse.urlsplit(href).hostname if isinstance(href, str) else None
    if not isinstance(href, str) or not href.startswith("https://") or not host or not (host == "huggingface.co" or host.endswith(".hf.co")):
        raise OrdError(f"LFS batch: unexpected download location {str(href)[:80]}")
    extra = act.get("header") or {}
    if not isinstance(extra, dict) or not all(isinstance(v, str) for v in extra.values()):
        raise OrdError("LFS batch: malformed download headers")
    return href, extra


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
    href, extra = _href(ptr["oid"], ptr["size"])
    body = None
    for attempt in range(3):
        status, _, got = _get(href, headers=extra, cap=ptr["size"])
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
    """Parse a downloaded dataset from bytes checked against its sidecar.

    Returns {'dataset_id', 'name', 'description', 'reactions': {reaction_id: Reaction}}.
    """
    from ord_schema.proto import reaction_pb2
    import pyarrow as pa, pyarrow.parquet as pq
    path = os.path.join(dest, dataset_id + ".parquet")
    try:
        with open(_sidecar_path(dest, dataset_id), "rb") as f:
            meta = _json(f.read(SMALL))
        with open(path, "rb") as f:
            body = f.read(MAX_FILE + 1)
    except OSError as e:
        raise OrdError(f"{dataset_id}: not downloaded ({e}); call download() first") from None
    if (meta.get("dataset_id") != dataset_id or meta.get("ord_data_commit") != COMMIT
            or len(body) != meta.get("size") or hashlib.sha256(body).hexdigest() != meta.get("sha256")):
        raise OrdError(f"{dataset_id}: file does not match its sidecar; download() again")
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
    """ORD stores values as 32-bit floats; 7 significant digits is what was recorded."""
    return float(f"{x:.7g}")


def _quantity(msg):
    """A value-with-units message as (value, units). value is None when not recorded."""
    value = _f32(msg.value) if msg.HasField("value") else None
    units = type(msg).DESCRIPTOR.fields_by_name["units"].enum_type.values_by_number[msg.units].name
    return value, units


def _amount(a):
    kind = a.WhichOneof("kind")
    if kind is None:
        return None                                       # no amount recorded
    if kind == "unmeasured":
        return {"kind": "unmeasured", "value": None, "units": a.unmeasured.Type.Name(a.unmeasured.type)}
    value, units = _quantity(getattr(a, kind))
    return {"kind": kind, "value": value, "units": units}


def _ids(identifiers):
    return [(i.CompoundIdentifierType.Name(i.type), i.value, i.details) for i in identifiers]


def summary(rxn):
    """A flat, exact reading of one reaction: roles, amounts, conditions and outcomes.

    Roles come from each component's reaction_role, never from the input's key. Missing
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
                               "role": role(c.reaction_role) if not crude else "CRUDE",
                               "identifiers": _ids(c.identifiers) if not crude else [("REACTION_ID", c.reaction_id, "")],
                               "amount": _amount(c.amount),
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
                    val = {"percentage": _f32(m.percentage.value) if m.percentage.HasField("value") else None}
                elif which == "float_value":
                    val = {"float": _f32(m.float_value.value) if m.float_value.HasField("value") else None}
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

    Returns (matches, n_products_without_smiles). Products recorded only by name or molblock
    are counted, not matched: the second number says how many were not compared.
    """
    from rdkit import Chem, RDLogger
    RDLogger.DisableLog("rdApp.*")
    q = Chem.MolFromSmiles(smiles)
    if q is None:
        raise ValueError(f"not a valid SMILES: {smiles!r}")
    target, matches, unread = Chem.MolToSmiles(q), [], 0
    for rid, rxn in ds["reactions"].items():
        for o in rxn.outcomes:
            for p in o.products:
                smi = [i.value for i in p.identifiers if i.type == i.SMILES]
                mols = [Chem.MolFromSmiles(s) for s in smi]
                if not smi or any(m is None for m in mols):
                    unread += 1
                elif any(Chem.MolToSmiles(m) == target for m in mols):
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
  that exact sha256 and size, checks both, and writes the file and a sidecar
  (`ord_data/.ord-meta/<id>.json`). A verified cached file is reused, and a corrupt one is
  fetched again.
- `load(dataset_id)` parses the file from bytes that match the sidecar, and checks the
  dataset id in the file's metadata, the columns, and that every row's reaction carries its
  row's id.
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
temperature (80.0, 'CELSIUS') | doi 10.1021/acs.orglett.1c02767
(24.0, 'HOUR') PRODUCT True YIELD 39.0 LC-MS LCMS
(24.0, 'HOUR') PRODUCT True YIELD 40.0 1H-NMR IR
None REACTANT None YIELD 12.0 LC-MS LCMS
None REACTANT None YIELD 16.0 1H-NMR NMR_1H
```

The input keys (`Catalysts`, `Ligand`, `Reactant`) are the submitter's grouping; the second
column is the role. There are two product yields, one per analysis, and the second outcome
records unreacted starting material (role REACTANT) with its own "yield".

## Compare outcomes across a screen

Rank the 24 ligands by the LC-MS yield of the desired product, keeping the NMR yield beside it
where one was measured.

```bash
ord-venv/bin/python - <<'EOF'
import ordsk, statistics
ds = ordsk.load("ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c")
rows = []
for rid, rxn in ds["reactions"].items():
    s = ordsk.summary(rxn)
    lig = [i for i in s["inputs"] if i["input"] == "Ligand"]
    name = lig[0]["identifiers"][0][1] if lig else "(no ligand)"
    y = {m["analysis"]: m["percentage"] for o in s["outcomes"] for p in o["products"]
         if p["role"] == "PRODUCT" and p["is_desired_product"] for m in p["measurements"] if m["type"] == "YIELD"}
    rows.append((y.get("LC-MS"), y.get("1H-NMR"), name, rid))
rows.sort(key=lambda r: -(r[0] or -1))
for lc, nmr, name, rid in rows[:5]:
    print(f"LC-MS {lc!s:>5}  1H-NMR {nmr!s:>5}  {name[:50]}")
print(sum(r[1] is not None for r in rows), "of", len(rows), "reactions also have a 1H-NMR yield")
EOF
```

```text
LC-MS  39.0  1H-NMR  40.0  (R)-1,1’-binaphthyl-2,2’-diyl ethyl phosphite
LC-MS  20.0  1H-NMR  19.0  (R)-ShiP
LC-MS  11.0  1H-NMR  None  BIPOL-Al (R)
LC-MS  10.0  1H-NMR   7.0  Tris[3,5-bis(trifluoromethyl)phenyl]phosphine
LC-MS   8.0  1H-NMR  None  (S)-PipPhos
5 of 24 reactions also have a 1H-NMR yield
```

## Find precedent for a product

`with_product()` canonicalises the query and each recorded product SMILES with RDKit and
compares them. Products recorded only by name or molblock can't be compared, so the second
number says how many were skipped. A result of zero matches with zero skipped means the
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
measurement: the outcome, the product's role and SMILES, the value, and the analysis key and
type it came from. The CSV is written to a temporary file and renamed into place. A provenance
file records the source commit, the dataset file's sha256, the licence and the attribution
the licence asks for.

```bash
ord-venv/bin/python - <<'EOF'
import csv, hashlib, json, os, tempfile, ordsk
A = "ord_dataset-5e8318f0dda04b398c14f4c3adfeb32c"
path = ordsk.download(A)
ds = ordsk.load(A)
out = "ord_yields.csv"
fd, tmp = tempfile.mkstemp(dir=".", prefix=".ord_yields-")
with os.fdopen(fd, "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["dataset_id", "reaction_id", "outcome", "product_role", "is_desired_product", "product_smiles",
                "measurement", "value_percent", "analysis_key", "analysis_type", "details", "reaction_time", "doi"])
    for rid in sorted(ds["reactions"]):
        s = ordsk.summary(ds["reactions"][rid])
        for k, o in enumerate(s["outcomes"]):
            for p in o["products"]:
                smi = ";".join(v for t, v, _ in p["identifiers"] if t == "SMILES")
                for m in p["measurements"]:
                    w.writerow([A, rid, k, p["role"], p["is_desired_product"], smi, m["type"], m.get("percentage"),
                                m["analysis"], m["analysis_type"], m["details"],
                                "" if o["reaction_time"] is None else f'{o["reaction_time"][0]} {o["reaction_time"][1]}', s["doi"]])
os.replace(tmp, out)
meta = json.load(open(os.path.join("ord_data", ".ord-meta", A + ".json")))
prov = {"output": out, "sha256": hashlib.sha256(open(out, "rb").read()).hexdigest(), "source": meta,
        "licence": "CC BY-SA 4.0; this table is an adaptation of ORD data and is shared under the same licence",
        "attribution": "Open Reaction Database (https://open-reaction-database.org), ord-data commit " + ordsk.COMMIT,
        "cite": "Kearnes SM et al. The Open Reaction Database. J Am Chem Soc 2021. doi:10.1021/jacs.1c09820"}
json.dump(prov, open(out + ".provenance.json", "w"), indent=1)
print(sum(1 for _ in open(out)) - 1, "rows ->", out, "| provenance ->", out + ".provenance.json")
EOF
```

```text
58 rows -> ord_yields.csv | provenance -> ord_yields.csv.provenance.json
```

The CSV is an adaptation of ORD data, so share it under CC BY-SA 4.0 with the attribution in
the provenance file.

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
`OrdError` rather than reading as "not found" or "none". **Expect:** `all 62 checks passed`.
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


def _fetch(url, *, data=None, headers=None, cap=SMALL):
    """One request. Returns (status, content_type, body); reads at most cap + 1 bytes."""
    h = {"User-Agent": UA, **(headers or {})}
    req = urllib.request.Request(url, data=data, headers=h, method="POST" if data else "GET")
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            body = r.read(cap + 1)
            n = r.headers.get("Content-Length")
            if n is not None and n.isdigit() and len(body) <= cap and len(body) != int(n):
                raise http.client.IncompleteRead(body, int(n) - len(body))
            return r.status, r.headers.get("Content-Type", ""), body
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Content-Type", "") if e.headers else "", (e.read(cap + 1) if e.fp else b"")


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
    if status != 200 or len(body) > SMALL:
        raise OrdError(f"retired_datasets.csv: HTTP {status}")
    try:
        rows = list(csv.reader(io.StringIO(body.decode("utf-8"), newline="")))
    except (UnicodeDecodeError, csv.Error) as e:
        raise OrdError(f"retired_datasets.csv: {e}") from None
    head = ["retired_dataset_id", "retired_name", "replacement_dataset_id", "replacement_name", "replacement_path"]
    if not rows or rows[0] != head:
        raise OrdError(f"retired_datasets.csv: unexpected header {rows[:1]}")
    out = {}
    for row in rows[1:]:
        if len(row) != 5 or not DS_RE.match(row[0]) or not DS_RE.match(row[2]) or row[2] in out.get(row[0], []):
            raise OrdError(f"retired_datasets.csv: malformed or repeated row {row}")
        out.setdefault(row[0], []).append(row[2])
    if sum(map(len, out.values())) < 500:   # 540 rows at COMMIT
        raise OrdError(f"retired_datasets.csv: only {len(out)} rows; incomplete")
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
    act = (o.get("actions") or {}).get("download")
    href = act.get("href") if isinstance(act, dict) else None
    host = urllib.parse.urlsplit(href).hostname if isinstance(href, str) else None
    if not isinstance(href, str) or not href.startswith("https://") or not host or not (host == "huggingface.co" or host.endswith(".hf.co")):
        raise OrdError(f"LFS batch: unexpected download location {str(href)[:80]}")
    extra = act.get("header") or {}
    if not isinstance(extra, dict) or not all(isinstance(v, str) for v in extra.values()):
        raise OrdError("LFS batch: malformed download headers")
    return href, extra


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
    href, extra = _href(ptr["oid"], ptr["size"])
    body = None
    for attempt in range(3):
        status, _, got = _get(href, headers=extra, cap=ptr["size"])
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
    """Parse a downloaded dataset from bytes checked against its sidecar.

    Returns {'dataset_id', 'name', 'description', 'reactions': {reaction_id: Reaction}}.
    """
    from ord_schema.proto import reaction_pb2
    import pyarrow as pa, pyarrow.parquet as pq
    path = os.path.join(dest, dataset_id + ".parquet")
    try:
        with open(_sidecar_path(dest, dataset_id), "rb") as f:
            meta = _json(f.read(SMALL))
        with open(path, "rb") as f:
            body = f.read(MAX_FILE + 1)
    except OSError as e:
        raise OrdError(f"{dataset_id}: not downloaded ({e}); call download() first") from None
    if (meta.get("dataset_id") != dataset_id or meta.get("ord_data_commit") != COMMIT
            or len(body) != meta.get("size") or hashlib.sha256(body).hexdigest() != meta.get("sha256")):
        raise OrdError(f"{dataset_id}: file does not match its sidecar; download() again")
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
    """ORD stores values as 32-bit floats; 7 significant digits is what was recorded."""
    return float(f"{x:.7g}")


def _quantity(msg):
    """A value-with-units message as (value, units). value is None when not recorded."""
    value = _f32(msg.value) if msg.HasField("value") else None
    units = type(msg).DESCRIPTOR.fields_by_name["units"].enum_type.values_by_number[msg.units].name
    return value, units


def _amount(a):
    kind = a.WhichOneof("kind")
    if kind is None:
        return None                                       # no amount recorded
    if kind == "unmeasured":
        return {"kind": "unmeasured", "value": None, "units": a.unmeasured.Type.Name(a.unmeasured.type)}
    value, units = _quantity(getattr(a, kind))
    return {"kind": kind, "value": value, "units": units}


def _ids(identifiers):
    return [(i.CompoundIdentifierType.Name(i.type), i.value, i.details) for i in identifiers]


def summary(rxn):
    """A flat, exact reading of one reaction: roles, amounts, conditions and outcomes.

    Roles come from each component's reaction_role, never from the input's key. Missing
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
                               "role": role(c.reaction_role) if not crude else "CRUDE",
                               "identifiers": _ids(c.identifiers) if not crude else [("REACTION_ID", c.reaction_id, "")],
                               "amount": _amount(c.amount),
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
                    val = {"percentage": _f32(m.percentage.value) if m.percentage.HasField("value") else None}
                elif which == "float_value":
                    val = {"float": _f32(m.float_value.value) if m.float_value.HasField("value") else None}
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

    Returns (matches, n_products_without_smiles). Products recorded only by name or molblock
    are counted, not matched: the second number says how many were not compared.
    """
    from rdkit import Chem, RDLogger
    RDLogger.DisableLog("rdApp.*")
    q = Chem.MolFromSmiles(smiles)
    if q is None:
        raise ValueError(f"not a valid SMILES: {smiles!r}")
    target, matches, unread = Chem.MolToSmiles(q), [], 0
    for rid, rxn in ds["reactions"].items():
        for o in rxn.outcomes:
            for p in o.products:
                smi = [i.value for i in p.identifiers if i.type == i.SMILES]
                mols = [Chem.MolFromSmiles(s) for s in smi]
                if not smi or any(m is None for m in mols):
                    unread += 1
                elif any(Chem.MolToSmiles(m) == target for m in mols):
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
ok(len(react) == 1 and react[0]["amount"] == {"kind": "mass", "value": 1.49, "units": "MILLIGRAM"} and react[0]["is_limiting"] is True,
   "the limiting reactant is 1.49 MILLIGRAM")
tba = [i for i in s["inputs"] if any(x[1] == "tributylamine" for x in i["identifiers"])]
ok(len(tba) == 1 and tba[0]["input"] == "Catalysts" and tba[0]["role"] == "REAGENT",
   "tributylamine sits under the 'Catalysts' input but its role is REAGENT")
ok(s["temperature"] == (80.0, "CELSIUS"), "the temperature setpoint is 80 CELSIUS")
ok(s["outcomes"][0]["reaction_time"] == (24.0, "HOUR"), "the reaction time is 24 HOUR")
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
HEAD = b"retired_dataset_id,retired_name,replacement_dataset_id,replacement_name,replacement_path\n"
ROWS = b"".join(b"ord_dataset-%032x,old%d,ord_dataset-%032x,new,data/x.parquet\n" % (i, i, i + 10**6) for i in range(1, 541))
ordsk._get = serve({"retired_datasets.csv": (200, "text/csv", HEAD + ROWS), ".parquet": (404, "text/html", b"<html>gone</html>")})
raises(ordsk.OrdError, lambda: ordsk.pointer(A), "a 404 that isn't GitHub's plain not-found body is an error, not NotFound")
ordsk._get = serve({"retired_datasets.csv": (200, "text/csv", HEAD + ROWS), ".parquet": (404, "text/plain", b"404: Not Found")})
raises(ordsk.NotFound, lambda: ordsk.pointer("ord_dataset-" + "f" * 32), "a well-formed stub retired list still gives NotFound for an unlisted id")
ordsk._get = serve({"retired_datasets.csv": (200, "text/csv", HEAD.replace(b"retired_name", b"name") + ROWS), ".parquet": (404, "text/plain", b"404: Not Found")})
raises(ordsk.OrdError, lambda: ordsk.pointer("ord_dataset-" + "f" * 32), "a retired list with the wrong header raises")
ordsk._get = serve({"retired_datasets.csv": (200, "text/csv", HEAD + ROWS + b"ord_dataset-XYZ,a,ord_dataset-%032x,b,c\n" % 5), ".parquet": (404, "text/plain", b"404: Not Found")})
raises(ordsk.OrdError, lambda: ordsk.pointer("ord_dataset-" + "f" * 32), "a retired list with a malformed id raises")
ordsk._get = serve({"retired_datasets.csv": (200, "text/csv", b"retired_dataset_id,retired_name,replacement_dataset_id,replacement_name,replacement_path\n"),
                    ".parquet": (404, "text/plain", b"404: Not Found")})
raises(ordsk.OrdError, lambda: ordsk.pointer("ord_dataset-" + "1" * 32), "a truncated retired list raises rather than giving NotFound")

def lfs(obj):
    return serve({"objects/batch": (200, "application/vnd.git-lfs+json", json.dumps({"objects": [obj]}).encode())})
good_act = {"download": {"href": "https://cas-bridge.xethub.hf.co/x", "header": {}}}
ordsk._get = lfs({"oid": A_OID, "size": 8398, "actions": good_act, "error": {"code": 404, "message": "Object does not exist"}})
raises(ordsk.OrdError, lambda: ordsk._href(A_OID, 8398), "an LFS object error raises")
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

os.makedirs("stub", exist_ok=True)
def via(body):
    return serve({".parquet": (200, "text/plain", POINTER), "objects/batch":
                  (200, "application/json", json.dumps({"objects": [{"oid": A_OID, "size": 8398, "actions": good_act}]}).encode()),
                  "xethub": (200, "application/octet-stream", body)})
ordsk.time.sleep = lambda s: None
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
real_open = ordsk.urllib.request.urlopen
ordsk.urllib.request.urlopen = lambda req, timeout=0: FakeResp(POINTER[:40], len(POINTER))
raises(ordsk.OrdError, lambda: ordsk.pointer(A), "a body shorter than its Content-Length is retried, then raises", "after 4 attempts")
ordsk.urllib.request.urlopen = real_open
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
def put(rows, dsid=A, version=b"1", cols=("reaction_id", "reaction")):
    t = pa.table({cols[0]: [r[0] for r in rows], cols[1]: [r[1] for r in rows]})
    t = t.replace_schema_metadata({b"ord.schema_version": version, b"ord.dataset_id": dsid.encode(), b"ord.name": b"stub"})
    buf = io.BytesIO(); pq.write_table(t, buf); b = buf.getvalue()
    os.makedirs("stub/.ord-meta", exist_ok=True)
    open(f"stub/{A}.parquet", "wb").write(b)
    json.dump({"dataset_id": A, "ord_data_commit": ordsk.COMMIT, "size": len(b), "sha256": hashlib.sha256(b).hexdigest()},
              open(f"stub/.ord-meta/{A}.json", "w"))
def rx(rid, **kw):
    r = R.Reaction(reaction_id=rid, **kw); return r.SerializeToString()
r1, r2 = "ord-" + "a" * 32, "ord-" + "b" * 32
put([(r1, rx(r1)), (r2, rx(r2))])
ok(len(ordsk.load(A, dest="stub")["reactions"]) == 2, "a well-formed stub file loads")
open(f"stub/{A}.parquet", "ab").write(b"\0")
raises(ordsk.OrdError, lambda: ordsk.load(A, dest="stub"), "a file that no longer matches its sidecar is refused", "sidecar")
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

# ---- summary(): nothing is inferred --------------------------------------------------
rxn = R.Reaction(reaction_id=r1)
c = rxn.inputs["solvent"].components.add(); c.reaction_role = R.ReactionRole.SOLVENT
c.identifiers.add(type=R.CompoundIdentifier.SMILES, value="O")
c2 = rxn.inputs["solvent"].components.add(); c2.reaction_role = R.ReactionRole.REACTANT
c2.amount.mass.value = 5.0                               # units left UNSPECIFIED
c3 = rxn.inputs["cat"].components.add(); c3.reaction_role = R.ReactionRole.CATALYST
c3.amount.moles.units = R.Moles.MILLIMOLE                 # units, but no value
o = rxn.outcomes.add(); p = o.products.add(); p.reaction_role = R.ReactionRole.PRODUCT
mm = p.measurements.add(); mm.type = R.ProductMeasurement.YIELD; mm.percentage.value = 50; mm.analysis_key = "hplc"
o.analyses["hplc"].type = R.Analysis.LC
sx = ordsk.summary(rxn)
by_role = {i["role"]: i for i in sx["inputs"]}
ok(by_role["SOLVENT"]["amount"] is None and sx["temperature"] is None, "a missing amount and setpoint read as None")
ok(by_role["REACTANT"]["amount"] == {"kind": "mass", "value": 5.0, "units": "UNSPECIFIED"}, "unrecorded units stay UNSPECIFIED")
ok(by_role["CATALYST"]["amount"] == {"kind": "moles", "value": None, "units": "MILLIMOLE"} and by_role["CATALYST"]["input"] == "cat",
   "an amount with units but no value reads value None, not 0")
ok(sx["outcomes"][0]["products"][0]["measurements"][0]["analysis_type"] == "LC", "the measurement's analysis type comes from its analysis key")
mm.analysis_key = "nmr"
raises(ordsk.OrdError, lambda: ordsk.summary(rxn), "a measurement citing an unknown analysis raises", "unknown analysis")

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

Each check in the helper was removed in turn (36 mutations, run 2026-12-15), and the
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
