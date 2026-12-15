---
name: sasbdb
description: Look up small-angle X-ray and neutron scattering (SAXS, SANS) entries in SASBDB and download their experimental curves — Rg, Dmax and molecular weight with the method behind each, UniProt and PDB links, and a q unit read from each entry and checked against the file, since entries differ (1/nm or 1/A)
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-structure, saxs, embl]
covers: [sasbdb, small-angle scattering, saxs, sans, small-angle x-ray scattering, small-angle neutron scattering, solution scattering, scattering curve, radius of gyration, rg, dmax, pair distance distribution, p(r), guinier, porod volume, molecular weight, oligomeric state, kratky, intrinsically disordered, flexibility, ab initio model, dammif, crysol, sec-saxs, biological macromolecules, protein in solution, embl hamburg, uniprot, pdb]
papers: [PMID:25352555, PMID:31576635, PMID:41631865]
access: [open]
datasets: [https://www.sasbdb.org/rest-api/entry/codes/all/, https://www.sasbdb.org/rest-api/entry/summary/SASDA52/, https://www.sasbdb.org/rest-api/entry/summary/SASDGW8/, https://www.sasbdb.org/media/intensities_files/SASDA52.dat, https://www.sasbdb.org/media/intensities_files/SASDGW8.dat, https://www.sasbdb.org/rest-api/entry/codes/uniprot/P00330/]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: SASBDB REST API and media files as served on 2026-12-15 (5,768 published entries) / Python 3.14.6 standard library / macOS
  executed: 5
  unverified: 0
---

# SASBDB — small-angle scattering data for biological macromolecules

SASBDB is the curated repository of small-angle X-ray and neutron scattering (SAXS, SANS)
experiments on proteins, nucleic acids, lipids and their complexes in solution. Each entry
(`SASD` plus three characters, such as `SASDA52`) holds an experimental scattering curve and
the parameters derived from it — radius of gyration (Rg), maximum dimension (Dmax), molecular
weight (MW), Porod volume — plus models fitted to the curve, linked to UniProt and the PDB.
On 2026-12-15 it served 5,768 published entries, with no account or key.

Use it to check what a protein looks like **in solution**: its oligomeric state, its overall
size, whether it is flexible or partly disordered, and whether a crystal structure or a
predicted model agrees with the measured scattering.

## Terms of use

SASBDB's About page (https://www.sasbdb.org/about/, read 2026-12-15) says: "The data and models
deposited in SASBDB are free of all copyright restrictions and made fully and freely available
for both non-commercial and commercial use. Users of the data should attribute the original
authors." No Creative Commons licence is named; the statement waives copyright and allows
commercial use. Cite the depositors' paper for each entry you use, and SASBDB itself
(Kikhney et al. 2020, PMID:31576635).

## The data model, and the traps

**The q unit belongs to each entry, not to SASBDB.** The scattering vector q (SASBDB calls it
s) is in nm⁻¹ for some entries and Å⁻¹ for others; of 40 entries sampled on 2026-12-15, 22 were
in Å⁻¹ and 18 in nm⁻¹. The API's `angular_unit` field (`1/nm` or `1/A`) gives the unit of the
entry's curve file. Mixing them is a factor of 10 in q and a factor of 10 in every size you
derive from it.

Four facts measured on 2026-12-15, which the helper relies on:

1. **The curve file is in `angular_unit`.** The `.dat` file carries no unit of its own.
2. **`s_min` and `s_max` in the summary are always nm⁻¹**, whatever `angular_unit` says. For
   SASDGW8 (`1/A`) the file runs from q = 0.003 to 0.37 and the summary says 0.03 to 3.7. That
   difference is what lets the helper check each file's declared unit: the file's range,
   converted with the declared unit, must match the summary's range at one end or both. Of 80
   entries' curves checked on 2026-12-15, 76 matched at both ends (counting from the first and
   last point with a finite intensity), 1 at one end (SASDRE6, whose range is an analysis cut
   shorter than the file), and 3 lipid temperature series give no range to check; none failed.
3. **Model fits have their own unit.** Each fit's `fit_unit` can differ from the entry's: both
   fits of SASDA52 are in `1/A` while its curve is in `1/nm`. Read `fit_unit` for every fit file.
4. **Rg and Dmax are in nm, MW in kDa and the Porod volume in nm³**, as SASBDB's entry pages
   label them. The API does not label them; the values are consistent with nm in both
   `1/nm` and `1/A` entries (SASDM26, in `1/A`: Rg 4.375, Dmax 14.1, MW 185.8 kDa).

**Every derived number has a method, and the methods disagree.** Rg comes from the Guinier
fit at low q and, separately, from the pair-distance distribution P(r) (`pddf_rg`, computed by
the program in `pddf_software`, usually GNOM). MW is given from the forward scattering I(0)
calibrated against a standard (`guinier_i0_mw`), from the Porod volume (`porod_mw`), and as the
depositor's chosen value (`experimental_mw`); the expected MW comes from the sequence. For
SASDA52, yeast alcohol dehydrogenase, a tetramer of 147.4 kDa by sequence, MW from I(0) is
79 kDa and from the Porod volume 111 kDa. Report each value with its method. Never pick one
silently, and never compare an Rg from Guinier with one from P(r) as if they were the same.

**Curves are deposited as measured.** Some files have NaN intensities where low-q points were
masked (SASDCN8), an `inf` error value (SASDRE6), or q rounded so that neighbouring points
share a value (SASDVG8: 394 ties). The helper keeps those rows and counts them in the sidecar;
drop or keep them knowingly before fitting.

**SASBDB answers HTTP 500 for things that are not errors.** An unknown entry code and a UniProt
accession with no entries both come back as `500` with an HTML error page, the same reply as a
real server failure. So:

- **Not found** is decided from the complete list of published codes
  (`/rest-api/entry/codes/all/`), never from the summary endpoint's reply.
- **A UniProt lookup that answers 500 is `NoAnswer`**, never "no entries": the reply cannot
  distinguish them. There is no reverse lookup by PDB code.
- A lower-case accession also gets a 500, so the helper refuses one before asking. Entry codes
  are case-insensitive and are normalised to upper case.

The sasCIF files linked from the summaries (`sascif_data`) return 404 for many entries (4 of 6
tried), so this skill reads the summary JSON and the `.dat` curve instead.

## Setup

The helper uses only the Python standard library. Write it once into the working directory:

```bash
cat > sasbdb.py <<'PYEOF'
"""SASBDB helper: entry lookup, UniProt lookup and verified curve downloads (standard library only)."""
import datetime, hashlib, http.client, json, math, os, re, tempfile, urllib.error, urllib.parse, urllib.request

BASE = "https://www.sasbdb.org"
UA = "heurekaskills-sasbdb/1.0"
CODE_RE = re.compile(r"SASD[A-Z0-9]{3}")
UNIPROT_RE = re.compile(r"[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2}")
PDB_RE = re.compile(r"[0-9][a-z0-9]{3}")
TO_NM = {"1/nm": 1.0, "1/A": 10.0}  # multiply a q value in this unit to get nm^-1
MIN_CODES = 5500                     # 5,768 published entries on 2026-12-15
S_TOL = 0.001                        # s_min/s_max are rounded to 3 decimals
MAX_JSON = 20_000_000
MAX_CURVE = 50_000_000


class SasbdbError(Exception):
    """A reply SASBDB should not have sent, or a file that failed a check."""


class NotFound(SasbdbError):
    """The code is not in SASBDB's complete list of published entries."""


class NoAnswer(SasbdbError):
    """SASBDB answered HTTP 500, which it does for 'no entries' and for real failures alike."""


def _read(resp, url, limit):
    """Read a response body, bounded, and require it to match its Content-Length."""
    final = urllib.parse.urlsplit(resp.geturl())
    if final.scheme != "https" or final.hostname != "www.sasbdb.org":
        raise SasbdbError(f"{url}: redirected off SASBDB to {resp.geturl()}")
    clen = resp.headers.get("Content-Length")
    if clen is not None and (not clen.isdigit() or int(clen) > limit):
        raise SasbdbError(f"{url}: Content-Length {clen!r} is invalid or over {limit} bytes")
    body = resp.read(limit + 1)
    if len(body) > limit:
        raise SasbdbError(f"{url}: body over {limit} bytes")
    if clen is not None and len(body) != int(clen):
        raise SasbdbError(f"{url}: got {len(body)} of {clen} bytes")
    return body


def _fetch(url, limit):
    """GET url; return (status, content_type, body, headers). Error bodies are not read."""
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            body = _read(r, url, limit)
            return r.status, r.headers.get("Content-Type", ""), body, dict(r.headers)
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Content-Type", ""), b"", dict(e.headers)
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise SasbdbError(f"{url}: {e}") from e


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise SasbdbError(f"duplicate JSON key {k!r}")
        d[k] = v
    return d


def _bad_constant(name):
    raise SasbdbError(f"non-finite JSON number {name}")


def _json(url):
    status, ctype, body, _ = _fetch(url, MAX_JSON)
    if status != 200:
        raise SasbdbError(f"{url}: HTTP {status}")
    if ctype.split(";")[0].strip() != "application/json":
        raise SasbdbError(f"{url}: expected JSON, got {ctype!r}")
    try:
        return json.loads(body.decode("utf-8"), object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
    except (UnicodeDecodeError, ValueError) as e:
        raise SasbdbError(f"{url}: unreadable JSON ({e})") from e


def _num(v, field):
    if v is None:
        return None
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
        raise SasbdbError(f"{field}: expected a number or null, got {v!r}")
    return float(v)


_codes = None


def codes():
    """All published entry codes, as {code: status}. Fetched once per process and checked."""
    global _codes
    if _codes is None:
        data = _json(f"{BASE}/rest-api/entry/codes/all/")
        out = {}
        for item in data if isinstance(data, list) else [data]:
            if not isinstance(item, dict) or set(item) != {"code", "status"}:
                raise SasbdbError(f"unexpected codes item {item!r}")
            c = item["code"]
            if not isinstance(c, str) or not CODE_RE.fullmatch(c) or c in out:
                raise SasbdbError(f"bad or repeated code {c!r}")
            if item["status"] != "Published":
                raise SasbdbError(f"{c}: unexpected status {item['status']!r}")
            out[c] = item["status"]
        if len(out) < MIN_CODES:
            raise SasbdbError(f"codes list has {len(out)} entries, fewer than {MIN_CODES}: incomplete reply")
        _codes = out
    return _codes


def _code(code):
    if not isinstance(code, str) or not CODE_RE.fullmatch(code.strip().upper()):
        raise ValueError(f"not a SASBDB code: {code!r}")
    return code.strip().upper()


def entry(code):
    """One entry's summary, with units and methods made explicit."""
    code = _code(code)
    if code not in codes():
        raise NotFound(f"{code} is not among SASBDB's {len(codes())} published entries")
    d = _json(f"{BASE}/rest-api/entry/summary/{code}/")
    if not isinstance(d, dict) or d.get("code") != code:
        raise SasbdbError(f"asked for {code}, got {d.get('code') if isinstance(d, dict) else d!r}")
    unit = d.get("angular_unit")
    if unit not in TO_NM:
        raise SasbdbError(f"{code}: unknown angular_unit {unit!r}")
    exp = d.get("experiment")
    if not isinstance(exp, dict) or not isinstance(exp.get("sample"), dict):
        raise SasbdbError(f"{code}: no experiment block")
    mols = exp["sample"].get("molecule")
    if not isinstance(mols, list) or not mols:
        raise SasbdbError(f"{code}: no molecules")
    molecules = []
    for m in mols:
        u = m.get("uniprot_code")
        if u not in (None, "") and not (isinstance(u, str) and UNIPROT_RE.fullmatch(u)):
            raise SasbdbError(f"{code}: malformed UniProt accession {u!r}")
        molecules.append({
            "name": m.get("long_name"),
            "type": m.get("molecular_type"),
            "uniprot": u or None,
            "uniprot_range": (m.get("uniprot_range_first"), m.get("uniprot_range_last")),
            "oligomerization": m.get("oligomerization"),
            "copies": m.get("number_molecules"),
            "total_mw_kda": _num(m.get("total_mw"), "total_mw"),
        })
    fits = []
    for f in d.get("fits") or []:
        if f.get("fit_unit") not in TO_NM:
            raise SasbdbError(f"{code}: unknown fit_unit {f.get('fit_unit')!r}")
        models = []
        for md in f.get("models") or []:
            links = []
            for p in md.get("pdb_link") or []:
                if p.get("ext_type") == "pdb" and not PDB_RE.fullmatch(str(p.get("ext_code", "")).lower()):
                    raise SasbdbError(f"{code}: malformed PDB code {p.get('ext_code')!r}")
                links.append((p.get("ext_type"), p.get("ext_code")))
            models.append({"type": md.get("type_of_model"), "software": md.get("software"),
                           "links": links, "file": md.get("model_data")})
        fits.append({"unit": f["fit_unit"], "chi2": _num(f.get("chi_square_value"), "chi_square_value"),
                     "file": f.get("fit_data"), "models": models})
    smin, smax = _num(exp.get("s_min"), "s_min"), _num(exp.get("s_max"), "s_max")
    expected = [m["total_mw_kda"] for m in molecules]
    return {
        "code": code,
        "last_modified": d.get("last_modified"),
        "type_of_curve": d.get("type_of_curve"),
        "angular_unit": unit,
        "s_range_nm": (smin, smax),
        "rg_nm": {"guinier": _num(d.get("guinier_rg"), "guinier_rg"), "p_of_r": _num(d.get("pddf_rg"), "pddf_rg")},
        "dmax_nm": _num(d.get("pddf_dmax"), "pddf_dmax"),
        "p_of_r_software": d.get("pddf_software"),
        "mw_kda": {
            "experimental": _num(d.get("experimental_mw"), "experimental_mw"),
            "from_i0": _num(d.get("guinier_i0_mw"), "guinier_i0_mw"),
            "from_porod_volume": _num(d.get("porod_mw"), "porod_mw"),
            "expected_from_sequence": sum(expected) if expected and None not in expected else None,
        },
        "porod_volume_nm3": _num(d.get("porod_volume"), "porod_volume"),
        "molecules": molecules,
        "fits": fits,
        "intensities_url": d.get("intensities_data"),
    }


def uniprot_entries(accession):
    """Entry codes whose sample names this UniProt accession."""
    if not isinstance(accession, str) or not UNIPROT_RE.fullmatch(accession):
        raise ValueError(f"not an upper-case UniProt accession: {accession!r}")
    url = f"{BASE}/rest-api/entry/codes/uniprot/{accession}/"
    status, ctype, body, _ = _fetch(url, MAX_JSON)
    if status == 500:
        raise NoAnswer(f"{accession}: SASBDB answered 500, which it sends both when no entry names "
                       "this accession and when the lookup fails; this cannot be read as 'none'")
    if status != 200:
        raise SasbdbError(f"{url}: HTTP {status}")
    if ctype.split(";")[0].strip() != "application/json":
        raise SasbdbError(f"{url}: expected JSON, got {ctype!r}")
    try:
        data = json.loads(body.decode("utf-8"), object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
    except (UnicodeDecodeError, ValueError) as e:
        raise SasbdbError(f"{url}: unreadable JSON ({e})") from e
    if not isinstance(data, list) or not data:
        raise SasbdbError(f"{url}: expected a non-empty JSON list, got {data!r}")
    known, out = codes(), []
    for item in data:
        c = item.get("code") if isinstance(item, dict) else None
        if c not in known:
            raise SasbdbError(f"{url}: listed code {c!r} is not a published entry")
        if c not in out:
            out.append(c)
    return out


def parse_curve(text):
    """The single numeric block of a .dat file: (rows of floats, stats).

    q (column 1) must be finite, >= 0 and non-decreasing; repeated q values are counted.
    Rows whose intensity or error is NaN or inf are kept as deposited and counted."""
    blocks, cur, width = [], [], None
    for line in text.splitlines():
        parts = line.split()
        vals = None
        if 2 <= len(parts) <= 4:
            try:
                vals = [float(x) for x in parts]
            except ValueError:
                vals = None
        if vals is not None and (width is None or len(vals) == width):
            cur.append(vals)
            width = len(vals)
            continue
        if cur:
            blocks.append(cur)
        cur, width = ([vals], len(vals)) if vals is not None else ([], None)
    if cur:
        blocks.append(cur)
    big = [b for b in blocks if len(b) >= 10]
    if len(big) != 1:
        raise SasbdbError(f"expected one numeric block of 10+ rows, found {len(big)}")
    rows = big[0]
    qs = [r[0] for r in rows]
    if not all(math.isfinite(q) and q >= 0 for q in qs):
        raise SasbdbError("q column has a negative or non-finite value")
    if any(b < a for a, b in zip(qs, qs[1:])):
        raise SasbdbError("q decreases: not a single scattering curve")
    stats = {
        "tied_q": sum(1 for a, b in zip(qs, qs[1:]) if a == b),
        "nonfinite_rows": sum(1 for r in rows if not all(math.isfinite(v) for v in r[1:])),
    }
    if stats["nonfinite_rows"] == len(rows):
        raise SasbdbError("every intensity is NaN or inf")
    return rows, stats


def _check_units(e, rows):
    """Compare the file's q range, converted with the declared unit, with the entry's s range (nm^-1).

    The s range can be an analysis range shorter than the file, so one matching end is enough;
    a match only under the other unit is an error; no match either way is reported, not raised."""
    smin, smax = e["s_range_nm"]
    if smin is None or smax is None:
        return "not possible: the entry gives no s range"
    good = [r for r in rows if math.isfinite(r[1])]
    lo, hi = good[0][0], good[-1][0]

    def ends(f):
        return abs(lo * f - smin) <= S_TOL, abs(hi * f - smax) <= S_TOL

    declared = ends(TO_NM[e["angular_unit"]])
    if any(declared):
        return "consistent with the entry's s range" + ("" if all(declared) else " (one end; the other is an analysis cut)")
    other = [u for u in TO_NM if u != e["angular_unit"] and any(ends(TO_NM[u]))]
    if other:
        raise SasbdbError(f"{e['code']}: the file's q range fits {other[0]}, not the declared {e['angular_unit']}")
    return "inconclusive: the entry's s range matches neither end of the file"


def _sha256(data):
    return hashlib.sha256(data).hexdigest()


def _write(path, data):
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(data)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def curve(code, dest="."):
    """Download (or reuse) an entry's experimental curve, verified; returns the rows and the sidecar."""
    e = entry(code)
    url = e["intensities_url"]
    expected_prefix = f"{BASE}/media/intensities_files/"
    if not isinstance(url, str) or not url.startswith(expected_prefix):
        raise SasbdbError(f"{e['code']}: unexpected curve URL {url!r}")
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, f"{e['code']}.dat")
    meta_path = path + ".sidecar.json"
    if os.path.exists(path) and os.path.exists(meta_path):
        try:
            with open(path, "rb") as fh:
                data = fh.read(MAX_CURVE + 1)
            with open(meta_path, encoding="utf-8") as fh:
                meta = json.load(fh)
            if (len(data) <= MAX_CURVE and meta.get("sha256") == _sha256(data) and meta.get("url") == url
                    and meta.get("entry_last_modified") == e["last_modified"]):
                rows, _ = parse_curve(data.decode("latin-1"))
                _check_units(e, rows)
                return rows, meta
        except (OSError, ValueError, SasbdbError):
            pass  # anything wrong with the cache: download again below
    status, _, data, headers = _fetch(url, MAX_CURVE)
    if status != 200:
        raise SasbdbError(f"{url}: HTTP {status}")
    rows, stats = parse_curve(data.decode("latin-1"))
    check = _check_units(e, rows)
    f = TO_NM[e["angular_unit"]]
    meta = {
        "code": e["code"], "url": url, "size": len(data), "sha256": _sha256(data),
        "etag": headers.get("ETag"), "http_last_modified": headers.get("Last-Modified"),
        "entry_last_modified": e["last_modified"], "angular_unit": e["angular_unit"],
        "points": len(rows), "columns": len(rows[0]), **stats,
        "q_range_file_unit": [rows[0][0], rows[-1][0]],
        "q_range_nm": [rows[0][0] * f, rows[-1][0] * f],
        "unit_check": check,
        "retrieved": datetime.date.today().isoformat(),
        "licence": "SASBDB: free of copyright restrictions, commercial use allowed; attribute the original authors",
    }
    _write(path, data)
    _write(meta_path, json.dumps(meta, indent=2).encode("utf-8"))
    return rows, meta
PYEOF
```

What each function returns, and what it refuses:

- `codes()` returns `{code: status}` for every published entry, fetched once per process. It
  refuses a reply that isn't a JSON list of `{code, status}` items, has a malformed or repeated
  code, or has fewer than 5,500 entries (a short list would turn real entries into NotFound).
- `entry(code)` returns one entry with units and methods made explicit (`rg_nm`, `dmax_nm`,
  `mw_kda`, `porod_volume_nm3`, `s_range_nm`, `molecules`, `fits`). It raises `NotFound` only for
  a well-formed code missing from the complete list. A listed entry that answers anything but a
  JSON record for that same code raises `SasbdbError`. So do an unknown `angular_unit` or
  `fit_unit`, a malformed UniProt accession or PDB code, a repeated JSON key, and a NaN or text
  value where a number belongs.
- `uniprot_entries(accession)` returns the entry codes naming that accession, each checked
  against the published list. It raises `NoAnswer` on SASBDB's 500.
- `curve(code, dest)` downloads the experimental curve, parses it, checks the unit, and only
  then writes `CODE.dat` and `CODE.dat.sidecar.json`, each through a temporary file. A cached
  copy is reused only if its sha256 matches the sidecar, its URL is the entry's, and the entry
  has not been modified since. Otherwise it is downloaded again.
- `parse_curve(text)` takes the one block of numeric rows (2 to 4 columns, 10 or more rows) and
  skips header and footer text. q must be finite, non-negative and non-decreasing.

## Look up an entry

```python
import sasbdb as s

e = s.entry("SASDA52")
print(e["code"], "|", e["type_of_curve"], "| q in", e["angular_unit"], "| s range (nm^-1)", e["s_range_nm"])
print("Rg (nm):", e["rg_nm"], "| Dmax (nm):", e["dmax_nm"], "| P(r) by", e["p_of_r_software"])
print("MW (kDa):", e["mw_kda"])
for m in e["molecules"]:
    print("molecule:", m["uniprot"], m["name"], m["oligomerization"], "x", m["copies"])
for i, f in enumerate(e["fits"], 1):
    print(f"fit {i}: q in {f['unit']}, chi2 {f['chi2']}", [(md["type"], md["links"]) for md in f["models"]])
```

Output on 2026-12-15:

```text
SASDA52 | Single concentration | q in 1/nm | s range (nm^-1) (0.087, 6.015)
Rg (nm): {'guinier': 3.16, 'p_of_r': 3.22} | Dmax (nm): 8.93 | P(r) by ATSAS GNOM
MW (kDa): {'experimental': 79.0, 'from_i0': 79.0, 'from_porod_volume': 111.0, 'expected_from_sequence': 147.4}
molecule: P00330 Alcohol dehydrogenase 1 tetramer x 4
fit 1: q in 1/A, chi2 6.165289 [('atomic', [('pdb', '4w6z')])]
fit 2: q in 1/A, chi2 8.844676 [('dummy', [])]
```

Fit 1 compares the curve with crystal structure 4W6Z. Fit 2 is a bead (`dummy`) model built
from the curve alone. A chi² describes agreement on that fit's own q grid; its value depends on
the error model, so compare fits within one entry rather than across entries.

## Entries for a protein

```python
import sasbdb as s

try:
    hits = s.uniprot_entries("P00330")
except s.NoAnswer as err:
    hits = []
    print("no answer:", err)
for code in hits:
    e = s.entry(code)
    print(code, "|", e["type_of_curve"], "| Rg", e["rg_nm"]["guinier"], "nm | q in", e["angular_unit"])
try:
    s.uniprot_entries("Q9Y6K9")
except s.NoAnswer as err:
    print("Q9Y6K9:", type(err).__name__)
```

Output on 2026-12-15:

```text
SASDA52 | Single concentration | Rg 3.16 nm | q in 1/nm
SASDWA4 | Single concentration | Rg 3.4 nm | q in 1/nm
SASDFS8 | SEC-SAS | Rg 3.34 nm | q in 1/nm
Q9Y6K9: NoAnswer
```

`NoAnswer` means SASBDB sent its 500 page. It is not evidence that no entry exists. The lookup
matches the accession in the deposited sample. A construct may cover only part of the protein
(`uniprot_range` on each molecule), and complexes list one molecule per chain type.

## Get the files

`curve()` writes the deposited `.dat` file unchanged, with a sidecar recording the source URL,
size, sha256, ETag, the entry's `last_modified`, the unit, the point count, the q range in the
file's unit and in nm⁻¹, the unit-check result and the counts of tied q values and NaN or inf
rows. The block below also writes a TSV with q converted to nm⁻¹, so files from different
entries can be compared directly.

```python
import csv
import os
import sasbdb as s

rows, meta = s.curve("SASDGW8", "sasbdb_files")
f = s.TO_NM[meta["angular_unit"]]
print(meta["points"], "points | q", meta["q_range_file_unit"], meta["angular_unit"], "=", meta["q_range_nm"], "nm^-1")
print(meta["unit_check"], "| tied q:", meta["tied_q"], "| NaN/inf rows:", meta["nonfinite_rows"])
with open("sasbdb_files/SASDGW8_q_per_nm.tsv", "w", newline="") as out:
    w = csv.writer(out, delimiter="\t")
    w.writerow(["q_per_nm", "intensity", "error"][: len(rows[0])])
    for r in rows:
        w.writerow([r[0] * f, *r[1:]])
print(sorted(os.listdir("sasbdb_files")))
```

Output on 2026-12-15:

```text
1650 points | q [0.003, 0.37] 1/A = [0.03, 3.7] nm^-1
consistent with the entry's s range | tied q: 0 | NaN/inf rows: 0
['SASDGW8.dat', 'SASDGW8.dat.sidecar.json', 'SASDGW8_q_per_nm.tsv']
```

The P(r) file (`pddf_data`), the fit files (`fits[].file`) and the model coordinates
(`fits[].models[].file`) are linked from `entry()`'s `fits` and from the raw summary. This skill
does not download them. If you do, read each fit's `unit`, which can differ from the curve's.
The bulk list of codes (`codes()`) is the only complete index; there is no bulk archive of
curves.

## Joining to other skills

- **Sequence and function:** each molecule's `uniprot` accession joins to the `uniprot`
  skill. Check `uniprot_range`, because the measured construct is often a fragment.
- **Experimental structures:** fit models carry `("pdb", code)` links, which join to the
  `rcsb-pdb` skill. Compare Rg and Dmax with the structure's, and remember that a crystal
  structure lacks the flexible termini and loops the solution measurement includes.
- **Predicted structures:** the `alphafold` skill gives a model by UniProt accession. A model
  that disagrees with the measured Rg or Dmax is often flexible or misassembled in those
  regions; read its pLDDT there before trusting either.

## Try it

**Data:** SASBDB entries SASDA52 (yeast alcohol dehydrogenase, q in 1/nm) and SASDGW8 (q in
1/A), their summaries and curve files, the list of published codes, and the UniProt lookup for
P00330. These are public, with no account or key, and were last confirmed on 2026-12-15. Two
deliberate failures (an absent code, and UniProt Q9Y6K9 with no entries) are probed by Try it
but not declared in `datasets:`, because they answer an error by design.

**Run:**

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > sasbdb.py <<'PYEOF'
"""SASBDB helper: entry lookup, UniProt lookup and verified curve downloads (standard library only)."""
import datetime, hashlib, http.client, json, math, os, re, tempfile, urllib.error, urllib.parse, urllib.request

BASE = "https://www.sasbdb.org"
UA = "heurekaskills-sasbdb/1.0"
CODE_RE = re.compile(r"SASD[A-Z0-9]{3}")
UNIPROT_RE = re.compile(r"[OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9](?:[A-Z][A-Z0-9]{2}[0-9]){1,2}")
PDB_RE = re.compile(r"[0-9][a-z0-9]{3}")
TO_NM = {"1/nm": 1.0, "1/A": 10.0}  # multiply a q value in this unit to get nm^-1
MIN_CODES = 5500                     # 5,768 published entries on 2026-12-15
S_TOL = 0.001                        # s_min/s_max are rounded to 3 decimals
MAX_JSON = 20_000_000
MAX_CURVE = 50_000_000


class SasbdbError(Exception):
    """A reply SASBDB should not have sent, or a file that failed a check."""


class NotFound(SasbdbError):
    """The code is not in SASBDB's complete list of published entries."""


class NoAnswer(SasbdbError):
    """SASBDB answered HTTP 500, which it does for 'no entries' and for real failures alike."""


def _read(resp, url, limit):
    """Read a response body, bounded, and require it to match its Content-Length."""
    final = urllib.parse.urlsplit(resp.geturl())
    if final.scheme != "https" or final.hostname != "www.sasbdb.org":
        raise SasbdbError(f"{url}: redirected off SASBDB to {resp.geturl()}")
    clen = resp.headers.get("Content-Length")
    if clen is not None and (not clen.isdigit() or int(clen) > limit):
        raise SasbdbError(f"{url}: Content-Length {clen!r} is invalid or over {limit} bytes")
    body = resp.read(limit + 1)
    if len(body) > limit:
        raise SasbdbError(f"{url}: body over {limit} bytes")
    if clen is not None and len(body) != int(clen):
        raise SasbdbError(f"{url}: got {len(body)} of {clen} bytes")
    return body


def _fetch(url, limit):
    """GET url; return (status, content_type, body, headers). Error bodies are not read."""
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            body = _read(r, url, limit)
            return r.status, r.headers.get("Content-Type", ""), body, dict(r.headers)
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Content-Type", ""), b"", dict(e.headers)
    except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
        raise SasbdbError(f"{url}: {e}") from e


def _no_dupes(pairs):
    d = {}
    for k, v in pairs:
        if k in d:
            raise SasbdbError(f"duplicate JSON key {k!r}")
        d[k] = v
    return d


def _bad_constant(name):
    raise SasbdbError(f"non-finite JSON number {name}")


def _json(url):
    status, ctype, body, _ = _fetch(url, MAX_JSON)
    if status != 200:
        raise SasbdbError(f"{url}: HTTP {status}")
    if ctype.split(";")[0].strip() != "application/json":
        raise SasbdbError(f"{url}: expected JSON, got {ctype!r}")
    try:
        return json.loads(body.decode("utf-8"), object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
    except (UnicodeDecodeError, ValueError) as e:
        raise SasbdbError(f"{url}: unreadable JSON ({e})") from e


def _num(v, field):
    if v is None:
        return None
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
        raise SasbdbError(f"{field}: expected a number or null, got {v!r}")
    return float(v)


_codes = None


def codes():
    """All published entry codes, as {code: status}. Fetched once per process and checked."""
    global _codes
    if _codes is None:
        data = _json(f"{BASE}/rest-api/entry/codes/all/")
        out = {}
        for item in data if isinstance(data, list) else [data]:
            if not isinstance(item, dict) or set(item) != {"code", "status"}:
                raise SasbdbError(f"unexpected codes item {item!r}")
            c = item["code"]
            if not isinstance(c, str) or not CODE_RE.fullmatch(c) or c in out:
                raise SasbdbError(f"bad or repeated code {c!r}")
            if item["status"] != "Published":
                raise SasbdbError(f"{c}: unexpected status {item['status']!r}")
            out[c] = item["status"]
        if len(out) < MIN_CODES:
            raise SasbdbError(f"codes list has {len(out)} entries, fewer than {MIN_CODES}: incomplete reply")
        _codes = out
    return _codes


def _code(code):
    if not isinstance(code, str) or not CODE_RE.fullmatch(code.strip().upper()):
        raise ValueError(f"not a SASBDB code: {code!r}")
    return code.strip().upper()


def entry(code):
    """One entry's summary, with units and methods made explicit."""
    code = _code(code)
    if code not in codes():
        raise NotFound(f"{code} is not among SASBDB's {len(codes())} published entries")
    d = _json(f"{BASE}/rest-api/entry/summary/{code}/")
    if not isinstance(d, dict) or d.get("code") != code:
        raise SasbdbError(f"asked for {code}, got {d.get('code') if isinstance(d, dict) else d!r}")
    unit = d.get("angular_unit")
    if unit not in TO_NM:
        raise SasbdbError(f"{code}: unknown angular_unit {unit!r}")
    exp = d.get("experiment")
    if not isinstance(exp, dict) or not isinstance(exp.get("sample"), dict):
        raise SasbdbError(f"{code}: no experiment block")
    mols = exp["sample"].get("molecule")
    if not isinstance(mols, list) or not mols:
        raise SasbdbError(f"{code}: no molecules")
    molecules = []
    for m in mols:
        u = m.get("uniprot_code")
        if u not in (None, "") and not (isinstance(u, str) and UNIPROT_RE.fullmatch(u)):
            raise SasbdbError(f"{code}: malformed UniProt accession {u!r}")
        molecules.append({
            "name": m.get("long_name"),
            "type": m.get("molecular_type"),
            "uniprot": u or None,
            "uniprot_range": (m.get("uniprot_range_first"), m.get("uniprot_range_last")),
            "oligomerization": m.get("oligomerization"),
            "copies": m.get("number_molecules"),
            "total_mw_kda": _num(m.get("total_mw"), "total_mw"),
        })
    fits = []
    for f in d.get("fits") or []:
        if f.get("fit_unit") not in TO_NM:
            raise SasbdbError(f"{code}: unknown fit_unit {f.get('fit_unit')!r}")
        models = []
        for md in f.get("models") or []:
            links = []
            for p in md.get("pdb_link") or []:
                if p.get("ext_type") == "pdb" and not PDB_RE.fullmatch(str(p.get("ext_code", "")).lower()):
                    raise SasbdbError(f"{code}: malformed PDB code {p.get('ext_code')!r}")
                links.append((p.get("ext_type"), p.get("ext_code")))
            models.append({"type": md.get("type_of_model"), "software": md.get("software"),
                           "links": links, "file": md.get("model_data")})
        fits.append({"unit": f["fit_unit"], "chi2": _num(f.get("chi_square_value"), "chi_square_value"),
                     "file": f.get("fit_data"), "models": models})
    smin, smax = _num(exp.get("s_min"), "s_min"), _num(exp.get("s_max"), "s_max")
    expected = [m["total_mw_kda"] for m in molecules]
    return {
        "code": code,
        "last_modified": d.get("last_modified"),
        "type_of_curve": d.get("type_of_curve"),
        "angular_unit": unit,
        "s_range_nm": (smin, smax),
        "rg_nm": {"guinier": _num(d.get("guinier_rg"), "guinier_rg"), "p_of_r": _num(d.get("pddf_rg"), "pddf_rg")},
        "dmax_nm": _num(d.get("pddf_dmax"), "pddf_dmax"),
        "p_of_r_software": d.get("pddf_software"),
        "mw_kda": {
            "experimental": _num(d.get("experimental_mw"), "experimental_mw"),
            "from_i0": _num(d.get("guinier_i0_mw"), "guinier_i0_mw"),
            "from_porod_volume": _num(d.get("porod_mw"), "porod_mw"),
            "expected_from_sequence": sum(expected) if expected and None not in expected else None,
        },
        "porod_volume_nm3": _num(d.get("porod_volume"), "porod_volume"),
        "molecules": molecules,
        "fits": fits,
        "intensities_url": d.get("intensities_data"),
    }


def uniprot_entries(accession):
    """Entry codes whose sample names this UniProt accession."""
    if not isinstance(accession, str) or not UNIPROT_RE.fullmatch(accession):
        raise ValueError(f"not an upper-case UniProt accession: {accession!r}")
    url = f"{BASE}/rest-api/entry/codes/uniprot/{accession}/"
    status, ctype, body, _ = _fetch(url, MAX_JSON)
    if status == 500:
        raise NoAnswer(f"{accession}: SASBDB answered 500, which it sends both when no entry names "
                       "this accession and when the lookup fails; this cannot be read as 'none'")
    if status != 200:
        raise SasbdbError(f"{url}: HTTP {status}")
    if ctype.split(";")[0].strip() != "application/json":
        raise SasbdbError(f"{url}: expected JSON, got {ctype!r}")
    try:
        data = json.loads(body.decode("utf-8"), object_pairs_hook=_no_dupes, parse_constant=_bad_constant)
    except (UnicodeDecodeError, ValueError) as e:
        raise SasbdbError(f"{url}: unreadable JSON ({e})") from e
    if not isinstance(data, list) or not data:
        raise SasbdbError(f"{url}: expected a non-empty JSON list, got {data!r}")
    known, out = codes(), []
    for item in data:
        c = item.get("code") if isinstance(item, dict) else None
        if c not in known:
            raise SasbdbError(f"{url}: listed code {c!r} is not a published entry")
        if c not in out:
            out.append(c)
    return out


def parse_curve(text):
    """The single numeric block of a .dat file: (rows of floats, stats).

    q (column 1) must be finite, >= 0 and non-decreasing; repeated q values are counted.
    Rows whose intensity or error is NaN or inf are kept as deposited and counted."""
    blocks, cur, width = [], [], None
    for line in text.splitlines():
        parts = line.split()
        vals = None
        if 2 <= len(parts) <= 4:
            try:
                vals = [float(x) for x in parts]
            except ValueError:
                vals = None
        if vals is not None and (width is None or len(vals) == width):
            cur.append(vals)
            width = len(vals)
            continue
        if cur:
            blocks.append(cur)
        cur, width = ([vals], len(vals)) if vals is not None else ([], None)
    if cur:
        blocks.append(cur)
    big = [b for b in blocks if len(b) >= 10]
    if len(big) != 1:
        raise SasbdbError(f"expected one numeric block of 10+ rows, found {len(big)}")
    rows = big[0]
    qs = [r[0] for r in rows]
    if not all(math.isfinite(q) and q >= 0 for q in qs):
        raise SasbdbError("q column has a negative or non-finite value")
    if any(b < a for a, b in zip(qs, qs[1:])):
        raise SasbdbError("q decreases: not a single scattering curve")
    stats = {
        "tied_q": sum(1 for a, b in zip(qs, qs[1:]) if a == b),
        "nonfinite_rows": sum(1 for r in rows if not all(math.isfinite(v) for v in r[1:])),
    }
    if stats["nonfinite_rows"] == len(rows):
        raise SasbdbError("every intensity is NaN or inf")
    return rows, stats


def _check_units(e, rows):
    """Compare the file's q range, converted with the declared unit, with the entry's s range (nm^-1).

    The s range can be an analysis range shorter than the file, so one matching end is enough;
    a match only under the other unit is an error; no match either way is reported, not raised."""
    smin, smax = e["s_range_nm"]
    if smin is None or smax is None:
        return "not possible: the entry gives no s range"
    good = [r for r in rows if math.isfinite(r[1])]
    lo, hi = good[0][0], good[-1][0]

    def ends(f):
        return abs(lo * f - smin) <= S_TOL, abs(hi * f - smax) <= S_TOL

    declared = ends(TO_NM[e["angular_unit"]])
    if any(declared):
        return "consistent with the entry's s range" + ("" if all(declared) else " (one end; the other is an analysis cut)")
    other = [u for u in TO_NM if u != e["angular_unit"] and any(ends(TO_NM[u]))]
    if other:
        raise SasbdbError(f"{e['code']}: the file's q range fits {other[0]}, not the declared {e['angular_unit']}")
    return "inconclusive: the entry's s range matches neither end of the file"


def _sha256(data):
    return hashlib.sha256(data).hexdigest()


def _write(path, data):
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(data)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def curve(code, dest="."):
    """Download (or reuse) an entry's experimental curve, verified; returns the rows and the sidecar."""
    e = entry(code)
    url = e["intensities_url"]
    expected_prefix = f"{BASE}/media/intensities_files/"
    if not isinstance(url, str) or not url.startswith(expected_prefix):
        raise SasbdbError(f"{e['code']}: unexpected curve URL {url!r}")
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, f"{e['code']}.dat")
    meta_path = path + ".sidecar.json"
    if os.path.exists(path) and os.path.exists(meta_path):
        try:
            with open(path, "rb") as fh:
                data = fh.read(MAX_CURVE + 1)
            with open(meta_path, encoding="utf-8") as fh:
                meta = json.load(fh)
            if (len(data) <= MAX_CURVE and meta.get("sha256") == _sha256(data) and meta.get("url") == url
                    and meta.get("entry_last_modified") == e["last_modified"]):
                rows, _ = parse_curve(data.decode("latin-1"))
                _check_units(e, rows)
                return rows, meta
        except (OSError, ValueError, SasbdbError):
            pass  # anything wrong with the cache: download again below
    status, _, data, headers = _fetch(url, MAX_CURVE)
    if status != 200:
        raise SasbdbError(f"{url}: HTTP {status}")
    rows, stats = parse_curve(data.decode("latin-1"))
    check = _check_units(e, rows)
    f = TO_NM[e["angular_unit"]]
    meta = {
        "code": e["code"], "url": url, "size": len(data), "sha256": _sha256(data),
        "etag": headers.get("ETag"), "http_last_modified": headers.get("Last-Modified"),
        "entry_last_modified": e["last_modified"], "angular_unit": e["angular_unit"],
        "points": len(rows), "columns": len(rows[0]), **stats,
        "q_range_file_unit": [rows[0][0], rows[-1][0]],
        "q_range_nm": [rows[0][0] * f, rows[-1][0] * f],
        "unit_check": check,
        "retrieved": datetime.date.today().isoformat(),
        "licence": "SASBDB: free of copyright restrictions, commercial use allowed; attribute the original authors",
    }
    _write(path, data)
    _write(meta_path, json.dumps(meta, indent=2).encode("utf-8"))
    return rows, meta
PYEOF
cat > try_sasbdb.py <<'PYEOF'
import io, json, os, sys
import sasbdb as s

ok = 0


def check(cond, msg):
    global ok
    if not cond:
        sys.exit(f"FAIL: {msg}")
    ok += 1
    print("ok  ", msg)


def raises(exc, fn, *a, text="", exact=False):
    try:
        fn(*a)
    except exc as e:
        if exact and type(e) is not exc:
            return False
        return text in str(e)
    except Exception:
        return False
    return False


# ---- live: SASBDB as served on 2026-12-15 ----
codes = s.codes()
check(len(codes) >= 5500, f"codes list complete: {len(codes)} published entries (5,768 on 2026-12-15)")

e = s.entry("SASDA52")
check(e["code"] == "SASDA52" and e["angular_unit"] == "1/nm", "SASDA52: the record is SASDA52, q in 1/nm")
check(e["rg_nm"] == {"guinier": 3.16, "p_of_r": 3.22} and e["dmax_nm"] == 8.93,
      "SASDA52: Rg 3.16 nm (Guinier), 3.22 nm (P(r)), Dmax 8.93 nm")
check(e["mw_kda"] == {"experimental": 79.0, "from_i0": 79.0, "from_porod_volume": 111.0,
                      "expected_from_sequence": 147.4}, "SASDA52: MW 79 kDa (I(0)), 111 (Porod), 147.4 expected")
m = e["molecules"]
check(len(m) == 1 and m[0]["uniprot"] == "P00330" and m[0]["oligomerization"] == "tetramer" and m[0]["copies"] == 4,
      "SASDA52: one molecule, UniProt P00330, a tetramer")
check([f["unit"] for f in e["fits"]] == ["1/A", "1/A"],
      "SASDA52: both model fits are in 1/A although the entry's curve is in 1/nm")
check(e["fits"][0]["models"][0]["links"] == [("pdb", "4w6z")], "SASDA52: fit 1 is the crystal structure 4w6z")
check(s.entry("sasda52")["code"] == "SASDA52", "a lower-case code is normalised")
check(s.entry("SASDGW8")["angular_unit"] == "1/A", "SASDGW8: q in 1/A")

d = "files"
rows, meta = s.curve("SASDA52", d)
check(meta["points"] == 2168 and len(rows) == 2168 and meta["columns"] == 3, "SASDA52 curve: 2,168 points, 3 columns")
check(meta["q_range_file_unit"] == [0.0871252, 6.01453] and meta["unit_check"] == "consistent with the entry's s range",
      "SASDA52 curve: q 0.0871..6.0145 1/nm, both ends match the entry")
check(meta["sha256"].startswith("5526770f3320b8be") and meta["size"] == 98752,
      "SASDA52 curve: 98,752 bytes, sha256 5526770f... (observed 2026-12-15)")
rows2, meta2 = s.curve("SASDGW8", d)
check(meta2["points"] == 1650 and meta2["q_range_file_unit"] == [0.003, 0.37] and meta2["q_range_nm"] == [0.03, 3.7],
      "SASDGW8 curve: q 0.003..0.37 1/A = 0.03..3.7 1/nm")
path = os.path.join(d, "SASDA52.dat")
with open(path, "rb") as fh:
    raw = fh.read()
check(raw.count(b"0.735719E+02") == 1, "the SASDA52 curve holds the intensity 0.735719E+02 once")
with open(path, "wb") as fh:
    fh.write(raw.replace(b"0.735719E+02", b"0.735718E+02"))
rows3, meta3 = s.curve("SASDA52", d)
with open(path, "rb") as fh:
    import hashlib
    check(hashlib.sha256(fh.read()).hexdigest() == meta["sha256"] == meta3["sha256"],
          "a cached curve with one byte changed is downloaded again")

calls = []
real = s._fetch
s._fetch = lambda url, limit: (calls.append(url), real(url, limit))[1]
s.curve("SASDA52", d)
check(not any(u.endswith(".dat") for u in calls), "an intact cached curve is reused without downloading")
side = path + ".sidecar.json"
with open(side) as fh:
    sc = json.load(fh)
sc["entry_last_modified"] = "2000-01-01T00:00:00+00:00"
with open(side, "w") as fh:
    json.dump(sc, fh)
calls.clear()
s.curve("SASDA52", d)
check(sum(u.endswith("SASDA52.dat") for u in calls) == 1, "a cached curve is downloaded again when the entry has changed since")
s._fetch = real

uni = s.uniprot_entries("P00330")
check("SASDA52" in uni, f"P00330 is named by {len(uni)} entries, including SASDA52 (3 on 2026-12-15)")
check(raises(s.NoAnswer, s.uniprot_entries, "Q9Y6K9", text="cannot be read as 'none'"),
      "an accession with no entries (Q9Y6K9) raises NoAnswer, not an empty list")
missing = next(c for c in ("SASDZZZ", "SASDZZY", "SASDZZX") if c not in codes)
check(raises(s.NotFound, s.entry, missing, text="not among"), f"{missing}, absent from the list, raises NotFound")
check(raises(ValueError, s.entry, "SASDA5"), "a malformed code is refused before any request")

# ---- stubbed replies: each must fail loudly ----
J = "application/json"
real_fetch = s._fetch
summary = s._json(f"{s.BASE}/rest-api/entry/summary/SASDA52/")


def stub(routes):
    def fake(url, limit):
        if url not in routes:
            raise AssertionError(f"unexpected request {url}")
        r = routes[url]
        return r if len(r) == 4 else (*r, {})
    s._fetch = fake


SUM = f"{s.BASE}/rest-api/entry/summary/SASDA52/"
CODES = f"{s.BASE}/rest-api/entry/codes/all/"
DAT = f"{s.BASE}/media/intensities_files/SASDA52.dat"
UNI = f"{s.BASE}/rest-api/entry/codes/uniprot/P00330/"
good_codes = json.dumps([{"code": c, "status": "Published"} for c in codes]).encode()


def with_codes(body, fn, *a, exc=s.SasbdbError, text=""):
    s._codes = None
    stub({CODES: (200, J, body)})
    try:
        return raises(exc, fn, *a, text=text)
    finally:
        s._codes = None


check(with_codes(json.dumps([{"code": "SASDA52", "status": "Published"}]).encode(), s.codes, text="incomplete"),
      "a codes list under the floor is refused as incomplete")
check(with_codes(json.dumps([{"code": "SASD", "status": "Published"}] * 6000).encode(), s.codes, text="bad or repeated"),
      "a malformed code in the list is refused")
check(with_codes(good_codes.replace(b'"Published"', b'"Withdrawn"', 1), s.codes, text="unexpected status"),
      "a code with a status other than Published is refused")
check(with_codes(good_codes.replace(b', "status": "Published"}', b"}", 1), s.codes, text="unexpected codes item"),
      "a codes item without its status is refused")
check(with_codes(b'{"code": "SASDA52", "status": "Published"}', s.codes, text="incomplete"),
      "a single object in place of the list is refused")
s._codes = None
stub({CODES: (200, "text/html", b"<html>maintenance</html>")})
check(raises(s.SasbdbError, s.codes, text="expected JSON"), "an HTML page in place of the codes list is refused")

s._codes = None
s._codes = {c: "Published" for c in codes}


def summ(mut, status=200, ctype=J, raw=None):
    d = json.loads(json.dumps(summary))
    mut(d)
    stub({SUM: (status, ctype, raw if raw is not None else json.dumps(d).encode())})


summ(lambda d: None, raw=b'{"code": "SASDA52", "code": "SASDB12"}')
check(raises(s.SasbdbError, s.entry, "SASDA52", text="duplicate JSON key"), "a reply with a repeated key is refused")
summ(lambda d: d.update(code="SASDB12"))
check(raises(s.SasbdbError, s.entry, "SASDA52", text="asked for SASDA52"), "a summary for another entry is refused")
summ(lambda d: None, status=500, ctype="text/html", raw=b"")
check(raises(s.SasbdbError, s.entry, "SASDA52", text="HTTP 500", exact=True),
      "a listed entry answering 500 is an error, not NotFound")
summ(lambda d: d.update(angular_unit="nm"))
check(raises(s.SasbdbError, s.entry, "SASDA52", text="unknown angular_unit"), "an unknown q unit is refused")
summ(lambda d: d["experiment"]["sample"]["molecule"][0].update(uniprot_code="p00330x"))
check(raises(s.SasbdbError, s.entry, "SASDA52", text="malformed UniProt"), "a malformed UniProt accession is refused")
summ(lambda d: None, raw=json.dumps(summary).replace('"guinier_rg": 3.16', '"guinier_rg": NaN').encode())
check(raises(s.SasbdbError, s.entry, "SASDA52", text="non-finite"), "a NaN number in the summary is refused")
summ(lambda d: d.update(guinier_rg="3.16"))
check(raises(s.SasbdbError, s.entry, "SASDA52", text="guinier_rg"), "a number sent as text is refused")
summ(lambda d: None, raw=json.dumps(summary).replace('"guinier_rg": 3.16', '"guinier_rg": 1e999').encode())
check(raises(s.SasbdbError, s.entry, "SASDA52", text="guinier_rg"), "an overflowing number (1e999, read as inf) is refused")
summ(lambda d: d["fits"][0]["models"][0]["pdb_link"][0].update(ext_code="xx"))
check(raises(s.SasbdbError, s.entry, "SASDA52", text="malformed PDB"), "a malformed PDB code is refused")
summ(lambda d: d["experiment"]["sample"].update(molecule=[]))
check(raises(s.SasbdbError, s.entry, "SASDA52", text="no molecules"), "an entry with no molecules is refused")
summ(lambda d: d["experiment"].update(sample=None))
check(raises(s.SasbdbError, s.entry, "SASDA52", text="no experiment"), "an entry with no sample block is refused")
summ(lambda d: d.update(experiment=None))
check(raises(s.SasbdbError, s.entry, "SASDA52", text="no experiment"), "an entry with no experiment block is refused")
summ(lambda d: d["fits"][0].update(fit_unit="A"))
check(raises(s.SasbdbError, s.entry, "SASDA52", text="unknown fit_unit"), "an unknown fit unit is refused")

body = "header line\n" + "".join(f"{0.1 * (i + 1):.4f} {100 - i}.0 0.5\n" for i in range(50)) + "footer\n"
rows, st = s.parse_curve(body)
check(len(rows) == 50 and st == {"tied_q": 0, "nonfinite_rows": 0}, "a clean 50-point curve parses with its header and footer skipped")
rows, st = s.parse_curve("0.0 nan nan\n" + "0.1 5 1\n0.1 4 1\n" + "".join(f"{0.2 + i/100:.3f} 3 inf\n" for i in range(20)))
check(len(rows) == 23 and st == {"tied_q": 1, "nonfinite_rows": 21}, "NaN and inf rows and a tied q are kept and counted")
check(raises(s.SasbdbError, s.parse_curve, body + body.replace("header line", "x"), text="found 2"),
      "two numeric blocks are refused")
check(raises(s.SasbdbError, s.parse_curve, "".join(f"{1 - i/100} 1 1\n" for i in range(20)), text="q decreases"),
      "a decreasing q column is refused")
check(raises(s.SasbdbError, s.parse_curve, "".join(f"{i/10} nan nan\n" for i in range(20)), text="every intensity"),
      "a curve with no finite intensity is refused")
check(raises(s.SasbdbError, s.parse_curve, "".join(f"{-i/10} 1 1\n" for i in range(20)), text="negative or non-finite"),
      "a negative q is refused")

ent = {"code": "SASDX01", "angular_unit": "1/A", "s_range_nm": (0.03, 3.7)}
q_a = [[0.003, 1.0], [0.37, 1.0]]
check(s._check_units(ent, q_a) == "consistent with the entry's s range", "1/A values that fit the s range pass")
check(raises(s.SasbdbError, s._check_units, ent, [[0.03, 1.0], [3.7, 1.0]], text="fits 1/nm"),
      "values declared 1/A that only fit as 1/nm are refused")
check(s._check_units(ent, [[0.003, 1.0], [0.9, 1.0]]).endswith("(one end; the other is an analysis cut)"),
      "an analysis cut at one end still passes, and says so")
check(s._check_units(ent, [[0.5, 1.0], [0.9, 1.0]]).startswith("inconclusive"), "no matching end is reported, not raised")
check(s._check_units({**ent, "s_range_nm": (None, None)}, q_a).startswith("not possible"), "no s range is reported")

summ(lambda d: d.update(intensities_data="https://elsewhere.example/SASDA52.dat"))
check(raises(s.SasbdbError, s.curve, "SASDA52", "stub", text="unexpected curve URL"), "a curve URL off SASBDB is refused")
summ(lambda d: None)
routes = {SUM: (200, J, json.dumps(summary).encode()),
          DAT: (200, "application/octet-stream", body.replace("0.", "9.", 1).encode())}
s._fetch = lambda url, limit: (*routes[url], {})
fresh = os.path.join("stub", "fresh")
check(raises(s.SasbdbError, s.curve, "SASDA52", fresh) and not os.path.exists(os.path.join(fresh, "SASDA52.dat")),
      "a curve that fails a check is never written")

routes = {SUM: (200, J, json.dumps(summary).encode()), DAT: (404, "text/html", b"")}
s._fetch = lambda url, limit: (*routes[url], {})
check(raises(s.SasbdbError, s.curve, "SASDA52", os.path.join("stub", "gone"), text="HTTP 404"), "a curve download answering 404 is refused")
stub({UNI: (404, "text/html", b"")})
check(raises(s.SasbdbError, s.uniprot_entries, "P00330", text="HTTP 404", exact=True), "a 404 from the UniProt lookup is an error, not NoAnswer")
stub({UNI: (200, "text/html", b"<html></html>")})
check(raises(s.SasbdbError, s.uniprot_entries, "P00330", text="expected JSON"), "an HTML 200 from the UniProt lookup is refused")
stub({UNI: (500, "text/html", b"")})
check(raises(s.NoAnswer, s.uniprot_entries, "P00330"), "a 500 from the UniProt lookup raises NoAnswer")
stub({UNI: (200, J, json.dumps([{"code": missing, "status": "Published"}]).encode())})
check(raises(s.SasbdbError, s.uniprot_entries, "P00330"), "a UniProt reply naming an unlisted code is refused")
stub({UNI: (200, J, b"[]")})
check(raises(s.SasbdbError, s.uniprot_entries, "P00330", text="non-empty"), "an empty 200 list is refused, not read as none")
check(raises(ValueError, s.uniprot_entries, "p00330"), "a lower-case accession is refused (SASBDB answers it with 500)")


class Resp:
    def __init__(self, body, clen, url="https://www.sasbdb.org/x"):
        self.b, self.headers, self.u = io.BytesIO(body), {"Content-Length": clen}, url

    def read(self, n):
        return self.b.read(n)

    def geturl(self):
        return self.u


check(raises(s.SasbdbError, s._read, Resp(b"abc", "10"), "u", 100, text="got 3 of 10"), "a body shorter than its Content-Length is refused")
check(raises(s.SasbdbError, s._read, Resp(b"x" * 200, None), "u", 100, text="over 100"), "a body over the cap is refused")
check(raises(s.SasbdbError, s._read, Resp(b"abc", "1000"), "u", 100, text="invalid or over"),
      "a Content-Length over the cap is refused before reading")
check(raises(s.SasbdbError, s._read, Resp(b"abc", "3x"), "u", 100, text="invalid or over"), "a malformed Content-Length is refused")
check(raises(s.SasbdbError, s._read, Resp(b"abc", "3", "http://www.sasbdb.org/x"), "u", 100, text="redirected"),
      "a redirect to plain http is refused")
check(s._read(Resp(b"abc", "3"), "u", 100) == b"abc", "a complete body is read")

s._fetch = real_fetch
print(f"all checks passed ({ok})")
PYEOF
python3 try_sasbdb.py
```

**Expect:** about a minute, ending in `all checks passed (66)`.

- **Invariants**, true whatever SASBDB adds:
  - each summary names the code requested;
  - a curve's declared unit fits its q range;
  - an intact cached curve is reused without a download;
  - a cached curve with one digit changed, or whose entry has changed since, is downloaded again;
  - every stubbed bad reply fails loudly: an incomplete, malformed or HTML codes list, a repeated key, a record for another code, a listed entry answering 500, unknown units, NaN, overflowing or text numbers, a missing sample or molecule list, malformed UniProt or PDB ids, two numeric blocks, a negative or decreasing q, a curve whose values fit only the other unit, a curve or UniProt lookup answering 404, a short, over-size or mislabelled body, an `http` redirect, a UniProt reply naming an unlisted code, and an empty 200 list.
- **Observed values, 2026-12-15**, which move only when SASBDB revises an entry:
  - 5,768 published entries;
  - SASDA52: Rg 3.16 nm (Guinier) and 3.22 nm (P(r)), Dmax 8.93 nm, MW 79 kDa from I(0);
  - the SASDA52 curve: 2,168 points, 98,752 bytes, sha256 `5526770f…`;
  - the SASDGW8 curve: 1,650 points, q 0.003 to 0.37 Å⁻¹;
  - three entries for P00330.

  A mismatch in any of these is drift to look into, not necessarily a bug.

Each of the helper's checks was removed in turn (38 mutations on 2026-12-15), and Try it failed every time.

## Sources

- SASBDB: https://www.sasbdb.org/ (REST API under `/rest-api/`; the About page states the terms
  of use).
- Valentini E, Kikhney AG, Previtali G, Jeffries CM, Svergun DI. SASBDB, a repository for
  biological small-angle scattering data. Nucleic Acids Res 2015. PMID:25352555.
- Kikhney AG, Borges CR, Molodenskiy DS, Jeffries CM, Svergun DI. SASBDB: towards an
  automatically curated and validated repository for biological scattering data. Protein Sci
  2020. PMID:31576635.
- Blanchet CE, Sutinen A, Graewert MA, Soloviov D, Tropin T. SASBDB reaches 5000 data sets:
  empowering open science and next-generation SAS analysis. Acta Crystallogr D Struct Biol 2026.
  PMID:41631865.
