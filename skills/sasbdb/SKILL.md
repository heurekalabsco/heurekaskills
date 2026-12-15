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
authors." The statement names no licence. It allows non-commercial and commercial use and asks
for attribution, so cite the depositors' paper for each entry you use, and SASBDB itself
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
   difference is what lets the helper check each file's declared unit. The unit is decided at the
   start of the curve: the first point with q above zero and a finite intensity, converted with
   the declared unit, must equal `s_min` (within 0.001, since `s_min` is rounded to three
   decimals). A start that fits only the other unit is refused. At the far end the file may run
   past `s_max`, because the entry's range can be shorter than the measured curve (SASDRE6); a
   file that stops well short of `s_max` is refused as truncated. Some files also name their q
   unit in a column header (SASDGW8 has `q(1/A)`, SASDCN8 `q(A-1)`). The helper reads that too:
   it must agree with a passing range check, and it decides when the range cannot. Of 79 entries' curves checked on
   2026-12-15, 75 matched at both ends, 1 matched at the start with the entry's range ending
   before the file (SASDRE6), and 3 lipid temperature series give no range to check; none failed.
   Six of the 79 name their unit in a header, all `1/A` and all agreeing with the range. The three
   lipid series have neither a range nor a header unit, so their unit is SASBDB's declaration
   alone: the helper saves them marked unverified and will not convert their q.
3. **Model fits have their own unit.** Each fit's `fit_unit` can differ from the entry's: both
   fits of SASDA52 are in `1/A` while its curve is in `1/nm`. Read `fit_unit` for every fit file.
4. **Rg and Dmax are in nm, MW in kDa and the Porod volume in nm³**, as SASBDB's entry pages
   label them. The API does not label them; the values are consistent with nm in both
   `1/nm` and `1/A` entries (SASDM26, in `1/A`: Rg 4.375, Dmax 14.1, MW 185.8 kDa).

**Every derived number has a method, and the methods disagree.** Rg comes from the Guinier
fit at low q and, separately, from the pair-distance distribution P(r) (`pddf_rg`, computed by
the program in `pddf_software`, usually GNOM). MW is given from the forward scattering I(0)
calibrated against a standard (`guinier_i0_mw`), from the Porod volume (`porod_mw`), and as a
depositor-reported value (`experimental_mw`) whose method SASBDB does not state. The expected MW
is the sum of the molecules' `total_mw`, which is sequence-derived only for proteins and nucleic
acids; the helper leaves it empty when any molecule is a lipid or `other`. For
SASDA52, yeast alcohol dehydrogenase, a tetramer of 147.4 kDa by sequence, MW from I(0) is
79 kDa and from the Porod volume 111 kDa. Report each value with its method. Never pick one
silently, and never compare an Rg from Guinier with one from P(r) as if they were the same.

**Curves are deposited as measured.** Some files have NaN intensities where low-q points were
masked (SASDCN8), an `inf` uncertainty (SASDRE6), or q rounded so that neighbouring points
share a value (SASDVG8: 394 ties). The helper keeps those rows and counts them in the sidecar;
drop or keep them knowingly before fitting. A non-numeric line inside the data, by contrast, is
refused rather than skipped, because skipping it would silently cut the curve in two. Most
curve files end in `.dat`; a few are `.txt` or `.csv` (SASDYX2, SASDED2), whitespace-delimited
like the rest.

**SASBDB answers HTTP 500 for things that are not errors.** An unknown entry code and a UniProt
accession with no entries both come back as `500` with an HTML error page, the same reply as a
real server failure. So:

- **Not found** needs two things: the summary answers 500, and the code is missing from a freshly
  re-read list of published codes (`/rest-api/entry/codes/all/`). A listed code whose summary
  answers 500 raises `NoAnswer`. A code missing from the list whose summary is served is
  returned, since the list could lag behind.
- **A UniProt lookup that answers 500 is `NoAnswer`**, never "no entries": the reply cannot
  distinguish them. There is no reverse lookup by PDB code.
- **Each UniProt hit is checked against its own summary**: the lookup row must say `Published`,
  and the entry's sample must name the accession. That costs one summary request per hit.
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
    if final.path != urllib.parse.urlsplit(url).path:
        raise SasbdbError(f"{url}: redirected to a different resource, {resp.geturl()}")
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
    return _parse_json(url, status, ctype, body)


def _parse_json(url, status, ctype, body):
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


def codes(refresh=False):
    """All published entry codes, as {code: status}. Fetched once per process (or on refresh) and checked."""
    global _codes
    if _codes is None or refresh:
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


SEQUENCE_TYPES = {"protein", "DNA", "RNA"}


def _list(v, field):
    """A JSON list, or null read as empty; anything else is malformed."""
    if v is None:
        return []
    if not isinstance(v, list) or not all(isinstance(x, dict) for x in v):
        raise SasbdbError(f"{field}: expected a list of objects, got {v!r}")
    return v


def entry(code):
    """One entry's summary, with units and methods made explicit."""
    code = _code(code)
    url = f"{BASE}/rest-api/entry/summary/{code}/"
    status, ctype, body, _ = _fetch(url, MAX_JSON)
    if status == 500:
        # SASBDB answers an unknown code and a failing lookup alike; decide from a fresh code list
        if code in codes(refresh=True):
            raise NoAnswer(f"{code} is a published entry, but its summary answered 500")
        raise NotFound(f"{code} is not among SASBDB's {len(codes())} published entries, "
                       "and its summary answers 500")
    d = _parse_json(url, status, ctype, body)
    if not isinstance(d, dict) or d.get("code") != code:
        raise SasbdbError(f"asked for {code}, got {d.get('code') if isinstance(d, dict) else d!r}")
    unit = d.get("angular_unit")
    if unit not in TO_NM:
        raise SasbdbError(f"{code}: unknown angular_unit {unit!r}")
    exp = d.get("experiment")
    if not isinstance(exp, dict) or not isinstance(exp.get("sample"), dict):
        raise SasbdbError(f"{code}: no experiment block")
    mols = _list(exp["sample"].get("molecule"), "molecule")
    if not mols:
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
    for f in _list(d.get("fits"), "fits"):
        if f.get("fit_unit") not in TO_NM:
            raise SasbdbError(f"{code}: unknown fit_unit {f.get('fit_unit')!r}")
        models = []
        for md in _list(f.get("models"), "models"):
            links = []
            for p in _list(md.get("pdb_link"), "pdb_link"):
                if p.get("ext_type") == "pdb" and not PDB_RE.fullmatch(str(p.get("ext_code", "")).lower()):
                    raise SasbdbError(f"{code}: malformed PDB code {p.get('ext_code')!r}")
                links.append((p.get("ext_type"), p.get("ext_code")))
            models.append({"type": md.get("type_of_model"), "software": md.get("software"),
                           "links": links, "file": md.get("model_data")})
        fits.append({"unit": f["fit_unit"], "chi2": _num(f.get("chi_square_value"), "chi_square_value"),
                     "file": f.get("fit_data"), "models": models})
    smin, smax = _num(exp.get("s_min"), "s_min"), _num(exp.get("s_max"), "s_max")
    seq_mw = [m["total_mw_kda"] for m in molecules]
    sequence_based = all(m["type"] in SEQUENCE_TYPES for m in molecules) and None not in seq_mw
    return {
        "code": code,
        "last_modified": d.get("last_modified"),
        "type_of_curve": d.get("type_of_curve"),
        "angular_unit": unit,
        "s_range_nm": (smin, smax),
        "rg_nm": {"guinier": _num(d.get("guinier_rg"), "guinier_rg"), "p_of_r": _num(d.get("pddf_rg"), "pddf_rg")},
        "dmax_nm": _num(d.get("pddf_dmax"), "pddf_dmax"),
        "p_of_r_software": d.get("pddf_software"),
        "mw_kda": [
            {"method": "I(0), calibrated against a standard", "kda": _num(d.get("guinier_i0_mw"), "guinier_i0_mw")},
            {"method": "Porod volume", "kda": _num(d.get("porod_mw"), "porod_mw")},
            {"method": "reported by the depositor (experimental_mw; SASBDB gives no method)",
             "kda": _num(d.get("experimental_mw"), "experimental_mw")},
            {"method": "expected from sequence (sum of molecule total_mw; protein and nucleic acid only)",
             "kda": sum(seq_mw) if sequence_based else None},
        ],
        "porod_volume_nm3": _num(d.get("porod_volume"), "porod_volume"),
        "molecules": molecules,
        "fits": fits,
        "intensities_url": d.get("intensities_data"),
    }


def uniprot_entries(accession):
    """Entry codes whose sample names this UniProt accession, each checked against its own summary."""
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
        if c not in known or item.get("status") != "Published":
            raise SasbdbError(f"{url}: listed {item!r} is not a published entry")
        if c in out:
            continue
        if accession not in [m["uniprot"] for m in entry(c)["molecules"]]:
            raise SasbdbError(f"{url}: {c} is listed, but its sample does not name {accession}")
        out.append(c)
    return out


def parse_curve(text):
    """The numeric block of a .dat file: (rows of floats, stats).

    q (column 1) must be finite, >= 0 and non-decreasing; repeated q values are counted.
    Rows with a NaN or inf intensity or uncertainty are kept as deposited and counted.
    A non-numeric line inside the data, or same-width numeric rows elsewhere, is refused."""
    lines = []
    for n, line in enumerate(text.splitlines(), 1):
        parts = line.split()
        vals = None
        if 2 <= len(parts) <= 4:
            try:
                vals = [float(x) for x in parts]
            except ValueError:
                vals = None
        lines.append((n, line, vals))
    blocks, cur = [], []
    for n, line, vals in lines:
        if not line.strip():
            continue  # blank lines neither start nor end the data
        if vals is not None and (not cur or len(vals) == len(cur[0][2])):
            cur.append((n, line, vals))
            continue
        if cur:
            blocks.append(cur)
        cur = [(n, line, vals)] if vals is not None else []
    if cur:
        blocks.append(cur)
    big = [b for b in blocks if len(b) >= 10]
    if len(big) != 1:
        raise SasbdbError(f"expected one numeric block of 10+ rows, found {len(big)}")
    main = big[0]
    width = len(main[0][2])
    stray = [n for b in blocks if b is not main for n, _, v in b if len(v) == width]
    if stray:
        raise SasbdbError(f"numeric rows outside the main block at line(s) {stray[:5]}: "
                          "a malformed line splits the data")
    rows = [v for _, _, v in main]
    qs = [r[0] for r in rows]
    if not all(math.isfinite(q) and q >= 0 for q in qs):
        raise SasbdbError("q column has a negative or non-finite value")
    if any(b < a for a, b in zip(qs, qs[1:])):
        raise SasbdbError("q decreases: not a single scattering curve")
    first = main[0][0]
    stats = {
        "header_unit": header_unit("\n".join(line for n, line, _ in lines if n < first)),
        "tied_q": sum(1 for a, b in zip(qs, qs[1:]) if a == b),
        "nonfinite_intensity": sum(1 for r in rows if not math.isfinite(r[1])),
        "nonfinite_other": sum(1 for r in rows if not all(math.isfinite(v) for v in r[2:])),
    }
    if stats["nonfinite_intensity"] == len(rows):
        raise SasbdbError("every intensity is NaN or inf")
    return rows, stats


_UNIT_WORDS = {
    "1/A": r"1/a|a-1|a\^-1|1/å|å-1|å\^-1|1/angstrom|angstrom-1|angstrom\^-1",
    "1/nm": r"1/nm|nm-1|nm\^-1",
}


def header_unit(header):
    """The q unit a file's own header declares for its q column, e.g. 'q(1/A)' or 'q(A-1)'; None if none."""
    found = set()
    for unit, words in _UNIT_WORDS.items():
        if re.search(r"\b[qs]\s*[\(\[]\s*(?:" + words + r")\s*[\)\]]", header.lower()):
            found.add(unit)
    if len(found) > 1:
        raise SasbdbError(f"the file header declares conflicting q units {sorted(found)}")
    return found.pop() if found else None


def _check_units(e, rows):
    """Check the declared q unit against the entry's s range, which SASBDB gives in nm^-1.

    The unit is decided at the start of the curve (first point with q > 0 and a finite intensity).
    At the far end the file may run past the entry's range (the range is then shorter than the
    file); a file that stops well short of the range is refused as truncated."""
    smin, smax = e["s_range_nm"]
    if smin is None or smax is None:
        return "not possible: the entry gives no s range"
    if smin <= 0:
        return "inconclusive: the entry's s range starts at zero"
    good = [r for r in rows if r[0] > 0 and math.isfinite(r[1])]
    lo, hi = good[0][0], good[-1][0]
    f = TO_NM[e["angular_unit"]]
    if abs(lo * f - smin) > S_TOL:
        other = [u for u in TO_NM if u != e["angular_unit"] and abs(lo * TO_NM[u] - smin) <= S_TOL]
        if other:
            raise SasbdbError(f"{e['code']}: the curve starts at q = {lo}, which fits {other[0]}, "
                              f"not the declared {e['angular_unit']}")
        return f"inconclusive: the curve starts at {lo * f:.4f} nm^-1, the entry's range at {smin}"
    if abs(hi * f - smax) <= S_TOL:
        return "consistent at both ends"
    if hi * f > smax:
        return f"consistent at the start; the entry's range stops at {smax} nm^-1, before the file's end"
    raise SasbdbError(f"{e['code']}: the curve stops at {hi * f:.4f} nm^-1, short of the entry's "
                      f"{smax}: the file looks truncated")


def determine_unit(e, rows, from_header):
    """(unit, source, note): the q unit of this curve and what established it.

    The entry's s range decides when it can; a file header that disagrees with a passing range
    check is an error. When the range cannot decide, the header decides. With neither, the
    entry's angular_unit stands, marked unverified."""
    note = _check_units(e, rows)
    declared = e["angular_unit"]
    if note.startswith("consistent"):
        if from_header and from_header != declared:
            raise SasbdbError(f"{e['code']}: the file header says q is in {from_header}, but the curve "
                              f"fits the entry's range in {declared}")
        return declared, "the entry's s range" + (" and the file header" if from_header else ""), note
    if from_header:
        return from_header, "the file header (the entry's s range could not decide)", note
    return declared, "declared only, unverified", note


def q_in_nm(rows, meta):
    """q converted to nm^-1; refused unless the unit was established by the s range or the file header."""
    if meta["unit_source"] == "declared only, unverified":
        raise SasbdbError(f"{meta['code']}: the q unit is SASBDB's declaration alone; not converting it")
    f = TO_NM[meta["unit"]]
    return [r[0] * f for r in rows]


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


CURVE_TYPES = {"application/octet-stream", "text/plain"}


def _verify(e, url, data, headers):
    """Parse and check a curve's bytes; return (rows, sidecar) built from this check alone."""
    rows, stats = parse_curve(data.decode("latin-1"))
    unit, source, check = determine_unit(e, rows, stats["header_unit"])
    f = TO_NM[unit]
    meta = {
        "code": e["code"], "url": url, "size": len(data), "sha256": _sha256(data),
        "etag": headers.get("ETag"), "http_last_modified": headers.get("Last-Modified"),
        "entry_last_modified": e["last_modified"], "entry_angular_unit": e["angular_unit"],
        "unit": unit, "unit_source": source,
        "points": len(rows), "columns": len(rows[0]), **stats,
        "q_range_file_unit": [rows[0][0], rows[-1][0]],
        "q_range_nm": [rows[0][0] * f, rows[-1][0] * f],
        "unit_check": check,
        "retrieved": headers.get("retrieved") or datetime.date.today().isoformat(),
        "terms": "SASBDB: data and models free of all copyright restrictions, for non-commercial and "
                 "commercial use; attribute the original authors",
    }
    return rows, meta


def curve(code, dest="."):
    """Download (or reuse) an entry's experimental curve, verified; returns the rows and the sidecar."""
    e = entry(code)
    url = e["intensities_url"]
    m = re.fullmatch(re.escape(f"{BASE}/media/intensities_files/{e['code']}") + r"\.(dat|txt|csv)", url or "")
    if not m:
        raise SasbdbError(f"{e['code']}: the curve URL {url!r} is not this entry's own file")
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, f"{e['code']}.{m.group(1)}")
    meta_path = path + ".sidecar.json"
    if os.path.exists(path) and os.path.exists(meta_path):
        try:
            with open(path, "rb") as fh:
                data = fh.read(MAX_CURVE + 1)
            with open(meta_path, encoding="utf-8") as fh:
                old = json.load(fh)
            if (isinstance(old, dict) and len(data) <= MAX_CURVE and old.get("sha256") == _sha256(data)
                    and old.get("url") == url and old.get("entry_last_modified") == e["last_modified"]):
                kept = {"ETag": old.get("etag"), "Last-Modified": old.get("http_last_modified"),
                        "retrieved": old.get("retrieved")}
                rows, meta = _verify(e, url, data, kept)
                _write(meta_path, json.dumps(meta, indent=2).encode("utf-8"))
                return rows, meta
        except (OSError, ValueError, SasbdbError):
            pass  # anything wrong with the cache: download again below
    status, ctype, data, headers = _fetch(url, MAX_CURVE)
    if status != 200:
        raise SasbdbError(f"{url}: HTTP {status}")
    if ctype.split(";")[0].strip() not in CURVE_TYPES:
        raise SasbdbError(f"{url}: expected a data file, got {ctype!r}")
    rows, meta = _verify(e, url, data, headers)
    _write(path, data)
    _write(meta_path, json.dumps(meta, indent=2).encode("utf-8"))
    return rows, meta
PYEOF
```

What each function returns, and what it refuses:

- `codes()` returns `{code: status}` for every published entry, fetched once per process. It
  refuses a reply that isn't a JSON list of `{code, status}` items, has a malformed or repeated
  code, a status other than `Published`, or fewer than 5,500 entries.
- `entry(code)` returns one entry with units and methods made explicit (`rg_nm`, `dmax_nm`,
  `mw_kda` as a list of `{method, kda}`, `porod_volume_nm3`, `s_range_nm`, `molecules`, `fits`).
  When the summary answers 500 it re-reads the code list: a code in the fresh list raises
  `NoAnswer`, and only a code missing from it raises `NotFound`.
  A reply that isn't a JSON record for that same code raises `SasbdbError`. So do an unknown
  `angular_unit` or `fit_unit`, a missing sample or molecule list, a malformed `fits`, `models`
  or `pdb_link`, a malformed UniProt accession or PDB code, a repeated JSON key, and a NaN,
  overflowing or text value where a number belongs.
- `uniprot_entries(accession)` returns the entry codes naming that accession, each confirmed
  against its own summary. It raises `NoAnswer` on SASBDB's 500.
- `curve(code, dest)` downloads the entry's own curve file (its URL, and any redirect, must be
  `…/intensities_files/CODE.dat`, `.txt` or `.csv`, served as a data file, not HTML), parses it,
  establishes the q unit, and only then writes it and `….sidecar.json`, each through a temporary
  file. The sidecar's `unit` and `unit_source` say how the unit was established: by the entry's
  s range, by the file's own header (`q(1/A)`, `q(A-1)`, `q (1/nm)`), or by both. A header that
  disagrees with a passing range check is refused. With neither, the unit is SASBDB's
  declaration alone, marked `declared only, unverified`.
- `q_in_nm(rows, meta)` converts q to nm⁻¹, and refuses when the unit is unverified.
  A cached copy is reused only if its sha256, URL and entry `last_modified` match the sidecar;
  its sidecar is then rebuilt from the current checks. A malformed sidecar means a fresh download.
- `parse_curve(text)` takes the one block of numeric rows (2 to 4 columns, 10 or more rows) and
  skips header and footer text and blank lines. q must be finite, non-negative and
  non-decreasing.

## Look up an entry

```python
import sasbdb as s

e = s.entry("SASDA52")
print(e["code"], "|", e["type_of_curve"], "| q in", e["angular_unit"], "| s range (nm^-1)", e["s_range_nm"])
print("Rg (nm):", e["rg_nm"], "| Dmax (nm):", e["dmax_nm"], "| P(r) by", e["p_of_r_software"])
for mw in e["mw_kda"]:
    print(f"MW {mw['kda']} kDa — {mw['method']}")
for m in e["molecules"]:
    print("molecule:", m["uniprot"], m["name"], m["oligomerization"], "x", m["copies"])
for i, f in enumerate(e["fits"], 1):
    print(f"fit {i}: q in {f['unit']}, chi2 {f['chi2']}", [(md["type"], md["links"]) for md in f["models"]])
```

Output on 2026-12-15:

```text
SASDA52 | Single concentration | q in 1/nm | s range (nm^-1) (0.087, 6.015)
Rg (nm): {'guinier': 3.16, 'p_of_r': 3.22} | Dmax (nm): 8.93 | P(r) by ATSAS GNOM
MW 79.0 kDa — I(0), calibrated against a standard
MW 111.0 kDa — Porod volume
MW 79.0 kDa — reported by the depositor (experimental_mw; SASBDB gives no method)
MW 147.4 kDa — expected from sequence (sum of molecule total_mw; protein and nucleic acid only)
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

for acc in ("P00330", "Q9Y6K9"):
    try:
        hits = s.uniprot_entries(acc)
    except s.NoAnswer:
        print(acc, "| no answer: SASBDB sent its 500 page; this is not 'no entries'")
        continue
    for code in hits:
        e = s.entry(code)
        print(acc, "|", code, "|", e["type_of_curve"], "| Rg", e["rg_nm"]["guinier"], "nm | q in", e["angular_unit"])
```

Output on 2026-12-15:

```text
P00330 | SASDA52 | Single concentration | Rg 3.16 nm | q in 1/nm
P00330 | SASDWA4 | Single concentration | Rg 3.4 nm | q in 1/nm
P00330 | SASDFS8 | SEC-SAS | Rg 3.34 nm | q in 1/nm
Q9Y6K9 | no answer: SASBDB sent its 500 page; this is not 'no entries'
```

`NoAnswer` means SASBDB sent its 500 page. It is not evidence that no entry exists, so treat
the accession as unchecked rather than absent. The lookup
matches the accession in the deposited sample. A construct may cover only part of the protein
(`uniprot_range` on each molecule), and complexes list one molecule per chain type.

## Get the files

`curve()` writes the deposited `.dat` file unchanged, with a sidecar recording the source URL,
size, sha256, ETag, the entry's `last_modified`, the unit, the point and column counts, the q
range in the file's unit and in nm⁻¹, the unit-check result, and the counts of tied q values, of
NaN or inf intensities, and of rows with a NaN or inf in another column. The block below also writes a TSV with q converted to nm⁻¹, so files from different
entries can be compared directly.

```python
import csv
import os
import sasbdb as s

rows, meta = s.curve("SASDGW8", "sasbdb_files")
print(meta["points"], "points | q", meta["q_range_file_unit"], meta["unit"], "=", meta["q_range_nm"], "nm^-1")
print("unit from", meta["unit_source"])
print(meta["unit_check"], "| tied q:", meta["tied_q"], "| NaN/inf intensities:", meta["nonfinite_intensity"])
header = ["q_per_nm", "intensity", "error"][: len(rows[0])]
header += [f"column_{i + 1}" for i in range(len(header), len(rows[0]))]
q_nm = s.q_in_nm(rows, meta)  # refuses a unit that nothing confirmed
with open("sasbdb_files/SASDGW8_q_per_nm.tsv", "w", newline="") as out:
    w = csv.writer(out, delimiter="\t")
    w.writerow(header)
    for q, r in zip(q_nm, rows):
        w.writerow([q, *r[1:]])
print(sorted(os.listdir("sasbdb_files")))
```

Output on 2026-12-15:

```text
1650 points | q [0.003, 0.37] 1/A = [0.03, 3.7] nm^-1
unit from the entry's s range and the file header
consistent at both ends | tied q: 0 | NaN/inf intensities: 0
['SASDGW8.dat', 'SASDGW8.dat.sidecar.json', 'SASDGW8_q_per_nm.tsv']
```

A fourth column, when present, is written as `column_4`: SASBDB does not label it (it is often
the q resolution). The P(r) file (`pddf_data`), the fit files (`fits[].file`) and the model coordinates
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
    if final.path != urllib.parse.urlsplit(url).path:
        raise SasbdbError(f"{url}: redirected to a different resource, {resp.geturl()}")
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
    return _parse_json(url, status, ctype, body)


def _parse_json(url, status, ctype, body):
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


def codes(refresh=False):
    """All published entry codes, as {code: status}. Fetched once per process (or on refresh) and checked."""
    global _codes
    if _codes is None or refresh:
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


SEQUENCE_TYPES = {"protein", "DNA", "RNA"}


def _list(v, field):
    """A JSON list, or null read as empty; anything else is malformed."""
    if v is None:
        return []
    if not isinstance(v, list) or not all(isinstance(x, dict) for x in v):
        raise SasbdbError(f"{field}: expected a list of objects, got {v!r}")
    return v


def entry(code):
    """One entry's summary, with units and methods made explicit."""
    code = _code(code)
    url = f"{BASE}/rest-api/entry/summary/{code}/"
    status, ctype, body, _ = _fetch(url, MAX_JSON)
    if status == 500:
        # SASBDB answers an unknown code and a failing lookup alike; decide from a fresh code list
        if code in codes(refresh=True):
            raise NoAnswer(f"{code} is a published entry, but its summary answered 500")
        raise NotFound(f"{code} is not among SASBDB's {len(codes())} published entries, "
                       "and its summary answers 500")
    d = _parse_json(url, status, ctype, body)
    if not isinstance(d, dict) or d.get("code") != code:
        raise SasbdbError(f"asked for {code}, got {d.get('code') if isinstance(d, dict) else d!r}")
    unit = d.get("angular_unit")
    if unit not in TO_NM:
        raise SasbdbError(f"{code}: unknown angular_unit {unit!r}")
    exp = d.get("experiment")
    if not isinstance(exp, dict) or not isinstance(exp.get("sample"), dict):
        raise SasbdbError(f"{code}: no experiment block")
    mols = _list(exp["sample"].get("molecule"), "molecule")
    if not mols:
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
    for f in _list(d.get("fits"), "fits"):
        if f.get("fit_unit") not in TO_NM:
            raise SasbdbError(f"{code}: unknown fit_unit {f.get('fit_unit')!r}")
        models = []
        for md in _list(f.get("models"), "models"):
            links = []
            for p in _list(md.get("pdb_link"), "pdb_link"):
                if p.get("ext_type") == "pdb" and not PDB_RE.fullmatch(str(p.get("ext_code", "")).lower()):
                    raise SasbdbError(f"{code}: malformed PDB code {p.get('ext_code')!r}")
                links.append((p.get("ext_type"), p.get("ext_code")))
            models.append({"type": md.get("type_of_model"), "software": md.get("software"),
                           "links": links, "file": md.get("model_data")})
        fits.append({"unit": f["fit_unit"], "chi2": _num(f.get("chi_square_value"), "chi_square_value"),
                     "file": f.get("fit_data"), "models": models})
    smin, smax = _num(exp.get("s_min"), "s_min"), _num(exp.get("s_max"), "s_max")
    seq_mw = [m["total_mw_kda"] for m in molecules]
    sequence_based = all(m["type"] in SEQUENCE_TYPES for m in molecules) and None not in seq_mw
    return {
        "code": code,
        "last_modified": d.get("last_modified"),
        "type_of_curve": d.get("type_of_curve"),
        "angular_unit": unit,
        "s_range_nm": (smin, smax),
        "rg_nm": {"guinier": _num(d.get("guinier_rg"), "guinier_rg"), "p_of_r": _num(d.get("pddf_rg"), "pddf_rg")},
        "dmax_nm": _num(d.get("pddf_dmax"), "pddf_dmax"),
        "p_of_r_software": d.get("pddf_software"),
        "mw_kda": [
            {"method": "I(0), calibrated against a standard", "kda": _num(d.get("guinier_i0_mw"), "guinier_i0_mw")},
            {"method": "Porod volume", "kda": _num(d.get("porod_mw"), "porod_mw")},
            {"method": "reported by the depositor (experimental_mw; SASBDB gives no method)",
             "kda": _num(d.get("experimental_mw"), "experimental_mw")},
            {"method": "expected from sequence (sum of molecule total_mw; protein and nucleic acid only)",
             "kda": sum(seq_mw) if sequence_based else None},
        ],
        "porod_volume_nm3": _num(d.get("porod_volume"), "porod_volume"),
        "molecules": molecules,
        "fits": fits,
        "intensities_url": d.get("intensities_data"),
    }


def uniprot_entries(accession):
    """Entry codes whose sample names this UniProt accession, each checked against its own summary."""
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
        if c not in known or item.get("status") != "Published":
            raise SasbdbError(f"{url}: listed {item!r} is not a published entry")
        if c in out:
            continue
        if accession not in [m["uniprot"] for m in entry(c)["molecules"]]:
            raise SasbdbError(f"{url}: {c} is listed, but its sample does not name {accession}")
        out.append(c)
    return out


def parse_curve(text):
    """The numeric block of a .dat file: (rows of floats, stats).

    q (column 1) must be finite, >= 0 and non-decreasing; repeated q values are counted.
    Rows with a NaN or inf intensity or uncertainty are kept as deposited and counted.
    A non-numeric line inside the data, or same-width numeric rows elsewhere, is refused."""
    lines = []
    for n, line in enumerate(text.splitlines(), 1):
        parts = line.split()
        vals = None
        if 2 <= len(parts) <= 4:
            try:
                vals = [float(x) for x in parts]
            except ValueError:
                vals = None
        lines.append((n, line, vals))
    blocks, cur = [], []
    for n, line, vals in lines:
        if not line.strip():
            continue  # blank lines neither start nor end the data
        if vals is not None and (not cur or len(vals) == len(cur[0][2])):
            cur.append((n, line, vals))
            continue
        if cur:
            blocks.append(cur)
        cur = [(n, line, vals)] if vals is not None else []
    if cur:
        blocks.append(cur)
    big = [b for b in blocks if len(b) >= 10]
    if len(big) != 1:
        raise SasbdbError(f"expected one numeric block of 10+ rows, found {len(big)}")
    main = big[0]
    width = len(main[0][2])
    stray = [n for b in blocks if b is not main for n, _, v in b if len(v) == width]
    if stray:
        raise SasbdbError(f"numeric rows outside the main block at line(s) {stray[:5]}: "
                          "a malformed line splits the data")
    rows = [v for _, _, v in main]
    qs = [r[0] for r in rows]
    if not all(math.isfinite(q) and q >= 0 for q in qs):
        raise SasbdbError("q column has a negative or non-finite value")
    if any(b < a for a, b in zip(qs, qs[1:])):
        raise SasbdbError("q decreases: not a single scattering curve")
    first = main[0][0]
    stats = {
        "header_unit": header_unit("\n".join(line for n, line, _ in lines if n < first)),
        "tied_q": sum(1 for a, b in zip(qs, qs[1:]) if a == b),
        "nonfinite_intensity": sum(1 for r in rows if not math.isfinite(r[1])),
        "nonfinite_other": sum(1 for r in rows if not all(math.isfinite(v) for v in r[2:])),
    }
    if stats["nonfinite_intensity"] == len(rows):
        raise SasbdbError("every intensity is NaN or inf")
    return rows, stats


_UNIT_WORDS = {
    "1/A": r"1/a|a-1|a\^-1|1/å|å-1|å\^-1|1/angstrom|angstrom-1|angstrom\^-1",
    "1/nm": r"1/nm|nm-1|nm\^-1",
}


def header_unit(header):
    """The q unit a file's own header declares for its q column, e.g. 'q(1/A)' or 'q(A-1)'; None if none."""
    found = set()
    for unit, words in _UNIT_WORDS.items():
        if re.search(r"\b[qs]\s*[\(\[]\s*(?:" + words + r")\s*[\)\]]", header.lower()):
            found.add(unit)
    if len(found) > 1:
        raise SasbdbError(f"the file header declares conflicting q units {sorted(found)}")
    return found.pop() if found else None


def _check_units(e, rows):
    """Check the declared q unit against the entry's s range, which SASBDB gives in nm^-1.

    The unit is decided at the start of the curve (first point with q > 0 and a finite intensity).
    At the far end the file may run past the entry's range (the range is then shorter than the
    file); a file that stops well short of the range is refused as truncated."""
    smin, smax = e["s_range_nm"]
    if smin is None or smax is None:
        return "not possible: the entry gives no s range"
    if smin <= 0:
        return "inconclusive: the entry's s range starts at zero"
    good = [r for r in rows if r[0] > 0 and math.isfinite(r[1])]
    lo, hi = good[0][0], good[-1][0]
    f = TO_NM[e["angular_unit"]]
    if abs(lo * f - smin) > S_TOL:
        other = [u for u in TO_NM if u != e["angular_unit"] and abs(lo * TO_NM[u] - smin) <= S_TOL]
        if other:
            raise SasbdbError(f"{e['code']}: the curve starts at q = {lo}, which fits {other[0]}, "
                              f"not the declared {e['angular_unit']}")
        return f"inconclusive: the curve starts at {lo * f:.4f} nm^-1, the entry's range at {smin}"
    if abs(hi * f - smax) <= S_TOL:
        return "consistent at both ends"
    if hi * f > smax:
        return f"consistent at the start; the entry's range stops at {smax} nm^-1, before the file's end"
    raise SasbdbError(f"{e['code']}: the curve stops at {hi * f:.4f} nm^-1, short of the entry's "
                      f"{smax}: the file looks truncated")


def determine_unit(e, rows, from_header):
    """(unit, source, note): the q unit of this curve and what established it.

    The entry's s range decides when it can; a file header that disagrees with a passing range
    check is an error. When the range cannot decide, the header decides. With neither, the
    entry's angular_unit stands, marked unverified."""
    note = _check_units(e, rows)
    declared = e["angular_unit"]
    if note.startswith("consistent"):
        if from_header and from_header != declared:
            raise SasbdbError(f"{e['code']}: the file header says q is in {from_header}, but the curve "
                              f"fits the entry's range in {declared}")
        return declared, "the entry's s range" + (" and the file header" if from_header else ""), note
    if from_header:
        return from_header, "the file header (the entry's s range could not decide)", note
    return declared, "declared only, unverified", note


def q_in_nm(rows, meta):
    """q converted to nm^-1; refused unless the unit was established by the s range or the file header."""
    if meta["unit_source"] == "declared only, unverified":
        raise SasbdbError(f"{meta['code']}: the q unit is SASBDB's declaration alone; not converting it")
    f = TO_NM[meta["unit"]]
    return [r[0] * f for r in rows]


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


CURVE_TYPES = {"application/octet-stream", "text/plain"}


def _verify(e, url, data, headers):
    """Parse and check a curve's bytes; return (rows, sidecar) built from this check alone."""
    rows, stats = parse_curve(data.decode("latin-1"))
    unit, source, check = determine_unit(e, rows, stats["header_unit"])
    f = TO_NM[unit]
    meta = {
        "code": e["code"], "url": url, "size": len(data), "sha256": _sha256(data),
        "etag": headers.get("ETag"), "http_last_modified": headers.get("Last-Modified"),
        "entry_last_modified": e["last_modified"], "entry_angular_unit": e["angular_unit"],
        "unit": unit, "unit_source": source,
        "points": len(rows), "columns": len(rows[0]), **stats,
        "q_range_file_unit": [rows[0][0], rows[-1][0]],
        "q_range_nm": [rows[0][0] * f, rows[-1][0] * f],
        "unit_check": check,
        "retrieved": headers.get("retrieved") or datetime.date.today().isoformat(),
        "terms": "SASBDB: data and models free of all copyright restrictions, for non-commercial and "
                 "commercial use; attribute the original authors",
    }
    return rows, meta


def curve(code, dest="."):
    """Download (or reuse) an entry's experimental curve, verified; returns the rows and the sidecar."""
    e = entry(code)
    url = e["intensities_url"]
    m = re.fullmatch(re.escape(f"{BASE}/media/intensities_files/{e['code']}") + r"\.(dat|txt|csv)", url or "")
    if not m:
        raise SasbdbError(f"{e['code']}: the curve URL {url!r} is not this entry's own file")
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, f"{e['code']}.{m.group(1)}")
    meta_path = path + ".sidecar.json"
    if os.path.exists(path) and os.path.exists(meta_path):
        try:
            with open(path, "rb") as fh:
                data = fh.read(MAX_CURVE + 1)
            with open(meta_path, encoding="utf-8") as fh:
                old = json.load(fh)
            if (isinstance(old, dict) and len(data) <= MAX_CURVE and old.get("sha256") == _sha256(data)
                    and old.get("url") == url and old.get("entry_last_modified") == e["last_modified"]):
                kept = {"ETag": old.get("etag"), "Last-Modified": old.get("http_last_modified"),
                        "retrieved": old.get("retrieved")}
                rows, meta = _verify(e, url, data, kept)
                _write(meta_path, json.dumps(meta, indent=2).encode("utf-8"))
                return rows, meta
        except (OSError, ValueError, SasbdbError):
            pass  # anything wrong with the cache: download again below
    status, ctype, data, headers = _fetch(url, MAX_CURVE)
    if status != 200:
        raise SasbdbError(f"{url}: HTTP {status}")
    if ctype.split(";")[0].strip() not in CURVE_TYPES:
        raise SasbdbError(f"{url}: expected a data file, got {ctype!r}")
    rows, meta = _verify(e, url, data, headers)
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
mw = {x["method"].split(" (")[0].split(",")[0]: x["kda"] for x in e["mw_kda"]}
check(mw == {"I(0)": 79.0, "Porod volume": 111.0, "reported by the depositor": 79.0, "expected from sequence": 147.4},
      "SASDA52: MW 79 kDa from I(0), 111 from the Porod volume, 79 reported, 147.4 from sequence, each with its method")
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
check(meta["q_range_file_unit"] == [0.0871252, 6.01453] and meta["unit_check"] == "consistent at both ends",
      "SASDA52 curve: q 0.0871..6.0145 1/nm, both ends match the entry")
check(meta["sha256"].startswith("5526770f3320b8be") and meta["size"] == 98752,
      "SASDA52 curve: 98,752 bytes, sha256 5526770f... (observed 2026-12-15)")
rows2, meta2 = s.curve("SASDGW8", d)
check(meta2["points"] == 1650 and meta2["q_range_file_unit"] == [0.003, 0.37] and meta2["q_range_nm"] == [0.03, 3.7],
      "SASDGW8 curve: q 0.003..0.37 1/A = 0.03..3.7 1/nm")
check(meta2["unit"] == "1/A" and meta2["unit_check"] == "consistent at both ends"
      and meta2["header_unit"] == "1/A" and meta2["unit_source"] == "the entry's s range and the file header",
      "SASDGW8 curve: the 1/A unit was verified against the entry's nm range at both ends, and the header agrees")
check(s.q_in_nm(rows2, meta2)[-1] == 3.7, "SASDGW8 curve: q converts to 3.7 nm^-1 at the end")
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
with open(side) as fh:
    sc = json.load(fh)
sc["unit"] = "1/A"
with open(side, "w") as fh:
    json.dump(sc, fh)
calls.clear()
_, rebuilt = s.curve("SASDA52", d)
with open(side) as fh:
    on_disk = json.load(fh)
check(not any(u.endswith(".dat") for u in calls) and rebuilt["unit"] == on_disk["unit"] == "1/nm",
      "a stale sidecar field is rebuilt from the current check, not trusted")
with open(side, "w") as fh:
    fh.write("[]")
calls.clear()
s.curve("SASDA52", d)
check(sum(u.endswith("SASDA52.dat") for u in calls) == 1, "a malformed sidecar triggers a fresh download")
s._fetch = real

uni = s.uniprot_entries("P00330")
check("SASDA52" in uni, f"P00330 is named by {len(uni)} entries, including SASDA52 (3 on 2026-12-15)")
check(raises(s.NoAnswer, s.uniprot_entries, "Q9Y6K9", text="cannot be read as 'none'"),
      "Q9Y6K9 gets SASBDB's 500, which raises NoAnswer and is never read as zero entries")
missing = next(c for c in ("SASDZZZ", "SASDZZY", "SASDZZX") if c not in codes)
check(raises(s.NotFound, s.entry, missing, text="its summary answers 500"),
      f"{missing}, absent from the list and answering 500, raises NotFound")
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
stub({SUM: (500, "text/html", b""), CODES: (200, J, good_codes)})
check(raises(s.NoAnswer, s.entry, "SASDA52", text="published entry"), "a listed entry answering 500 is NoAnswer, not NotFound")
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

without = json.dumps([{"code": c, "status": "Published"} for c in codes if c != "SASDA52"]).encode()
s._codes = {c: "Published" for c in codes if c != "SASDA52"}
summ(lambda d: None)
check(s.entry("SASDA52")["code"] == "SASDA52", "an entry missing from the list but served by its summary is returned")
s._codes = {c: "Published" for c in codes if c != "SASDA52"}
stub({SUM: (500, "text/html", b""), CODES: (200, J, good_codes)})
check(raises(s.NoAnswer, s.entry, "SASDA52"), "missing from a stale list, listed in a fresh one, and answering 500 is NoAnswer")
s._codes = {c: "Published" for c in codes if c != "SASDA52"}
stub({SUM: (500, "text/html", b""), CODES: (200, J, without)})
check(raises(s.NotFound, s.entry, "SASDA52"), "missing from a fresh list and answering 500 is NotFound")
s._codes = {c: "Published" for c in codes if c != "SASDA52"}
summ(lambda d: None, status=404, ctype="text/html", raw=b"")
check(raises(s.SasbdbError, s.entry, "SASDA52", text="HTTP 404", exact=True), "missing from the list and answering 404 is an error")
s._codes = {c: "Published" for c in codes}
for field, mut in (("fits", lambda d: d.update(fits={})),
                   ("models", lambda d: d["fits"][0].update(models={})),
                   ("pdb_link", lambda d: d["fits"][0]["models"][0].update(pdb_link={}))):
    summ(mut)
    check(raises(s.SasbdbError, s.entry, "SASDA52", text=field), f"a malformed {field} object is refused, not read as none")
summ(lambda d: d["experiment"]["sample"]["molecule"][0].update(molecular_type="lipid"))
check(s.entry("SASDA52")["mw_kda"][3]["kda"] is None, "no sequence MW is claimed for a lipid sample")
side_sum = json.loads(json.dumps(summary))
side_sum["experiment"]["sample"]["molecule"][0]["uniprot_code"] = "Q9Y6K9"
stub({UNI: (200, J, b'[{"code": "SASDA52", "status": "Published"}]'), SUM: (200, J, json.dumps(side_sum).encode())})
check(raises(s.SasbdbError, s.uniprot_entries, "P00330", text="does not name P00330"),
      "a UniProt hit whose sample lacks the accession is refused")
stub({UNI: (200, J, b'[{"code": "SASDA52", "status": "Withdrawn"}]')})
check(raises(s.SasbdbError, s.uniprot_entries, "P00330", text="not a published entry"), "a UniProt hit not marked Published is refused")

body = "header line\n" + "".join(f"{0.1 * (i + 1):.4f} {100 - i}.0 0.5\n" for i in range(50)) + "footer\n"
rows, st = s.parse_curve(body)
check(len(rows) == 50 and st == {"header_unit": None, "tied_q": 0, "nonfinite_intensity": 0, "nonfinite_other": 0},
      "a clean 50-point curve parses with its header and footer skipped")
rows, st = s.parse_curve("0.0 nan nan\n" + "0.1 5 1\n0.1 4 1\n" + "".join(f"{0.2 + i/100:.3f} 3 inf\n" for i in range(20)))
check(len(rows) == 23 and st == {"header_unit": None, "tied_q": 1, "nonfinite_intensity": 1, "nonfinite_other": 21},
      "NaN and inf rows and a tied q are kept and counted")
rows, st = s.parse_curve("".join(f"{0.1 + i / 100:.3f} 5 inf\n" for i in range(20)))
check(len(rows) == 20 and st["nonfinite_other"] == 20, "finite intensities with inf uncertainties are kept")
lines = [f"{0.1 + i / 100:.3f} 5 1" for i in range(20)]
check(raises(s.SasbdbError, s.parse_curve, "\n".join(lines[:4] + ["0.14 x 1"] + lines[5:]), text="outside the main block"),
      "a malformed line inside the data is refused, not skipped")
check(len(s.parse_curve("\n".join(lines[:10] + [""] + lines[10:]))[0]) == 20, "a blank line inside the data is skipped")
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
check(s._check_units(ent, q_a) == "consistent at both ends", "1/A values that fit the s range at both ends pass")
check(s._check_units(ent, [[0.0, 1.0], [0.003, 1.0], [0.37, 1.0]]) == "consistent at both ends",
      "a q = 0 first point is skipped; the unit is decided at the first nonzero point")
check(raises(s.SasbdbError, s._check_units, ent, [[0.03, 1.0], [3.7, 1.0]], text="fits 1/nm"),
      "values declared 1/A that only fit as 1/nm are refused")
check(s._check_units(ent, [[0.003, 1.0], [0.5, 1.0]]).startswith("consistent at the start; the entry's range stops"),
      "a file running past the entry's range passes, and says so")
check(raises(s.SasbdbError, s._check_units, ent, [[0.003, 1.0], [0.2, 1.0]], text="truncated"),
      "a file stopping well short of the entry's range is refused as truncated")
check(s._check_units(ent, [[0.05, 1.0], [0.9, 1.0]]).startswith("inconclusive"), "a start matching neither unit is reported")
check(s._check_units({**ent, "s_range_nm": (0.0, 3.7)}, [[0.00005, 1.0], [0.37, 1.0]]).startswith("inconclusive"),
      "a range starting at zero certifies nothing, even for a curve starting near zero")
check(s._check_units({**ent, "s_range_nm": (None, None)}, q_a).startswith("not possible"), "no s range is reported")
check(raises(s.SasbdbError, s.determine_unit, ent, q_a, "1/nm", text="file header says"),
      "a header unit that disagrees with a passing range check is refused")
nm_ent = {"code": "SASDX02", "angular_unit": "1/nm", "s_range_nm": (None, None)}
unit, source, _ = s.determine_unit(nm_ent, q_a, "1/A")
check(unit == "1/A" and source.startswith("the file header"), "with no usable range, the header unit decides, and says so")
unit, source, _ = s.determine_unit(nm_ent, q_a, None)
check(source == "declared only, unverified", "with neither, the entry's unit stands, marked unverified")
check(raises(s.SasbdbError, s.q_in_nm, q_a, {"code": "SASDX02", "unit": unit, "unit_source": source}, text="not converting"),
      "an unverified unit is never converted")
rows_h, st_h = s.parse_curve("q(1/A)   I   err\n" + "".join(f"{0.01 + i / 100:.3f} 5 1\n" for i in range(12)))
check(st_h["header_unit"] == "1/A", "a q(1/A) column header is read")
check(raises(s.SasbdbError, s.header_unit, "q(1/A) I ... s(1/nm)", text="conflicting"), "a header naming both units is refused")

summ(lambda d: d.update(intensities_data="https://elsewhere.example/SASDA52.dat"))
check(raises(s.SasbdbError, s.curve, "SASDA52", "stub", text="not this entry's own file"), "a curve URL off SASBDB is refused")
summ(lambda d: d.update(intensities_data=f"{s.BASE}/media/intensities_files/SASDGW8.dat"))
check(raises(s.SasbdbError, s.curve, "SASDA52", "stub", text="not this entry's own file"), "another entry's curve file is refused")
routes = {SUM: (200, J, json.dumps(summary).encode()), DAT: (200, "text/html", body.encode())}
s._fetch = lambda url, limit: (*routes[url], {})
check(raises(s.SasbdbError, s.curve, "SASDA52", os.path.join("stub", "html"), text="expected a data file"),
      "an HTML page in place of a curve is refused")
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


check(raises(s.SasbdbError, s._read, Resp(b"abc", "10"), "https://www.sasbdb.org/x", 100, text="got 3 of 10"), "a body shorter than its Content-Length is refused")
check(raises(s.SasbdbError, s._read, Resp(b"x" * 200, None), "https://www.sasbdb.org/x", 100, text="over 100"), "a body over the cap is refused")
check(raises(s.SasbdbError, s._read, Resp(b"abc", "1000"), "https://www.sasbdb.org/x", 100, text="invalid or over"),
      "a Content-Length over the cap is refused before reading")
check(raises(s.SasbdbError, s._read, Resp(b"abc", "3x"), "https://www.sasbdb.org/x", 100, text="invalid or over"), "a malformed Content-Length is refused")
check(raises(s.SasbdbError, s._read, Resp(b"abc", "3", "http://www.sasbdb.org/x"), "https://www.sasbdb.org/x", 100, text="redirected"),
      "a redirect to plain http is refused")
check(raises(s.SasbdbError, s._read, Resp(b"abc", "3", "https://sasbdb.example.org/x"), "https://www.sasbdb.org/x", 100, text="redirected"),
      "a redirect to another host is refused")
check(raises(s.SasbdbError, s._read, Resp(b"abc", "3", "https://www.sasbdb.org/media/intensities_files/SASDGW8.dat"),
             "https://www.sasbdb.org/media/intensities_files/SASDQZ3.dat", 100, text="different resource"),
      "a same-host redirect to another entry's file is refused")
check(s._read(Resp(b"abc", "3"), "https://www.sasbdb.org/x", 100) == b"abc", "a complete body is read")

s._fetch = real_fetch
print(f"all checks passed ({ok})")
PYEOF
python3 try_sasbdb.py
```

**Expect:** about a minute, ending in `all checks passed (96)`.

- **Invariants**, true whatever SASBDB adds:
  - each summary names the code requested;
  - a curve's unit is verified at both ends for SASDA52 (1/nm) and SASDGW8 (1/A), whose header also says `q(1/A)`;
  - a header unit that disagrees with a passing range check is refused, the header decides when the range cannot, and an unverified unit is never converted;
  - a listed entry whose summary answers 500 is `NoAnswer`, and `NotFound` needs a fresh code list;
  - an intact cached curve is reused without a download, and its sidecar is rebuilt;
  - a cached curve with one digit changed, whose entry has changed since, or whose sidecar is malformed is downloaded again;
  - every stubbed bad reply fails loudly: an incomplete, malformed or HTML codes list, a repeated key, a record for another code, a listed entry answering 500, a missing entry answering 404, unknown units, NaN, overflowing or text numbers, a missing sample or molecule list, malformed `fits`, `models` or `pdb_link`, malformed UniProt or PDB ids, two numeric blocks, a malformed line inside the data, a negative or decreasing q, a curve whose start fits only the other unit or which stops short of the entry's range, another entry's curve file, an HTML curve, a curve or UniProt lookup answering 404, a short, over-size or mislabelled body, a redirect to `http`, to another host or to another entry's file, and UniProt hits that are unlisted, unpublished, empty or whose sample lacks the accession.
- **Observed values, 2026-12-15**, which move only when SASBDB revises an entry:
  - 5,768 published entries;
  - SASDA52: Rg 3.16 nm (Guinier) and 3.22 nm (P(r)), Dmax 8.93 nm, MW 79 kDa from I(0);
  - the SASDA52 curve: 2,168 points, 98,752 bytes, sha256 `5526770f…`;
  - the SASDGW8 curve: 1,650 points, q 0.003 to 0.37 Å⁻¹;
  - three entries for P00330.

  A mismatch in any of these is drift to look into, not necessarily a bug.

Each of the helper's 56 checks was removed or weakened in turn on 2026-12-15, and Try it failed every time. Two guards that other checks already covered were removed rather than kept untested.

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
