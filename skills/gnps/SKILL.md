---
name: gnps
description: Fetch MS/MS reference spectra from the GNPS2 spectral libraries by CCMSLIB accession or USI, with metadata and peaks, list and download whole libraries, and tell which spectra are CC0 (contributed directly to GNPS) and which come from imported or propagated libraries whose licence GNPS does not state
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, mass-spectrometry, metabolomics, spectral-library, natural-products]
covers: [gnps, gnps2, global natural products social molecular networking, spectral library, reference spectra, ms/ms, ms2, tandem mass spectrometry, ccmslib, usi, universal spectrum identifier, massive, natural products, metabolite annotation, molecular networking, cc0, commercial use, library download]
papers: [PMID:27504778]
access: [open]
datasets: ['https://library.gnps2.org/gnpsspectrum?SpectrumID=CCMSLIB00000001547', 'https://library.gnps2.org/gnpsspectrum?SpectrumID=CCMSLIB00000204741', 'https://library.gnps2.org/gnpsspectrum?SpectrumID=CCMSLIB00013641562', 'https://metabolomics-usi.gnps2.org/json/?usi1=mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547', 'https://metabolomics-usi.gnps2.org/json/?usi1=mzspec:MSV000082796:KP_108_Positive:scan:1974', https://library.gnps2.org/api/libraries, https://library.gnps2.org/api/libraries/MMV_NEGATIVE/json]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: GNPS2 Library Knowledgebase (library.gnps2.org, libraries last updated 2026-12-10; 109 libraries, 2,836,753 spectra) / GNPS2 USI resolver (metabolomics-usi.gnps2.org) / external.gnps2.org library-type list (99 libraries) / Python 3.14.6 standard library / macOS
  executed: 6
  unverified: 0
---
# GNPS — community MS/MS spectral libraries

GNPS (Global Natural Products Social Molecular Networking) hosts the largest community
collection of public MS/MS reference spectra, many of them natural products, alongside MassIVE,
its repository for raw mass-spectrometry datasets. The libraries now live in the **GNPS2
Library Knowledgebase** at `library.gnps2.org`: on 2026-12-14 it listed 109 libraries holding
2,836,753 spectra (libraries last synced 2026-12-10). Every library spectrum has a CCMSLIB
accession such as `CCMSLIB00000001547`, and every spectrum, library or MassIVE, can be named
with a Universal Spectrum Identifier (USI) such as
`mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547` or `mzspec:MSV000082796:KP_108_Positive:scan:1974`.

**Only part of GNPS is stated as CC0.** No account or key is needed for anything here, but the
licence depends on which library a spectrum belongs to, and GNPS records no per-spectrum licence.
Details are under Terms of use; the helper below sorts each spectrum into a licence class.

What GNPS adds next to the neighbouring skills:
- `massbank` covers one curated library with a licence on every record. GNPS aggregates many
  community libraries (including an imported copy of MassBank) and adds MassIVE spectra through
  USIs, but states licences per library type, not per spectrum.
- `matchms` compares spectra; GNPS supplies reference spectra to compare against.
- `pyopenms` processes raw LC-MS runs; GNPS starts at the reference or dataset spectrum.
- `metabolights` holds whole metabolomics studies; MassIVE is the GNPS counterpart, and this
  skill reads single MassIVE spectra by USI rather than whole datasets.

Not covered: molecular-networking and library-search jobs (they run as GNPS2 workflows from an
account), MassIVE dataset browsing and download, and the deprecated `external.gnps2.org` spectrum
pages except for the library-type list.

## Terms of use

GNPS's documentation states the licence once, on its library pages (e.g. *Downloading Reference
Spectral Libraries*, page last updated 2026-04-08):

> All GNPS Reference spectra contributed directly to GNPS by default will have the CC0 license.
> Third party libraries imported may not conform to the CC BY license and should be verified by users.

Spectra carry no licence field, so the class comes from the library. GNPS's own library-type list
(`external.gnps2.org/gnpslibrary.json`, served as JSON with an HTML content type, which is why it
is not in this page's `datasets:`: the registry's link check reads that header as a login wall) marks each library `GNPS` (contributed directly),
`GNPS-PROPOGATED` (spectra propagated computationally from reference spectra) or `IMPORT` (copied
from another resource). The new knowledgebase labels imported libraries such as `MASSBANK`,
`MONA` and `HMDB` as "Standard", so its own category is **not** a licence signal. Counted over the
knowledgebase's 109 libraries on 2026-12-14:

| class (type list) | libraries | spectra | licence as this skill reports it |
|---|---|---|---|
| `GNPS` | 63 | 558,220 | CC0 1.0 (contributed directly, "by default") |
| `GNPS-PROPOGATED` | 23 | 1,135,001 | not stated: excluded |
| `IMPORT` | 10 | 276,031 | the source resource's licence: excluded here (for MassBank use the `massbank` skill, which reads each record's licence) |
| not in the type list | 13 | 867,501 | not stated: excluded |

So `commercial_ok()` accepts only spectra from `GNPS`-type libraries. "By default" means a
contributor could in principle have agreed other terms; GNPS publishes none, so this skill takes
the stated default. If the type list disappears or stops parsing, the helper raises rather than
guessing. Cite GNPS (Wang et al. 2016) when you use it, and credit the contributing lab where the
spectrum's metadata names one.

## Set up

The helper uses only the Python standard library. This writes it as `gnps.py`; the blocks below
import it.

```bash
cat > gnps.py <<'PYEOF'
"""GNPS2 spectral libraries: spectra by accession, peaks by USI, per-library licence class."""
import hashlib, http.client, json, math, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

LIB = "https://library.gnps2.org"
USI = "https://metabolomics-usi.gnps2.org/json/"
TYPES = "https://external.gnps2.org/gnpslibrary.json"   # library -> GNPS / GNPS-PROPOGATED / IMPORT
UA = {"User-Agent": "heurekaskills-gnps/1.0"}
ACC = re.compile(r"CCMSLIB\d{11}")


class GNPSError(Exception):
    """The request failed or the answer was not the documented shape."""


class NotFound(GNPSError):
    """GNPS answered, in its documented way, that the accession or USI does not exist."""


def _get(url, timeout=60, tries=3):
    """(status, body). Retries 429/5xx and transport errors; other statuses are returned."""
    last = None
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                last = e
                time.sleep(2 ** i)
                continue
            return e.code, body
        except (OSError, http.client.HTTPException) as e:
            last = e
            time.sleep(2 ** i)
    raise GNPSError(f"{url}: request failed: {last}")


def _json(status, body, url):
    # library.gnps2.org answers unknown routes with HTTP 200 and an HTML page, and the
    # library-type list is JSON served as text/html: decide on the body, not the header.
    try:
        return json.loads(body)
    except ValueError:
        raise GNPSError(f"{url}: HTTP {status}, body is not JSON")


def _num(x, what):
    try:
        v = float(x)
    except (TypeError, ValueError):
        raise GNPSError(f"{what}: not a number: {x!r}")
    if not math.isfinite(v):
        raise GNPSError(f"{what}: not finite: {x!r}")
    return v


def _peaks(raw, what):
    if not isinstance(raw, list) or not raw:
        raise GNPSError(f"{what}: peak list missing or empty")
    out = []
    for p in raw:
        if not isinstance(p, list) or len(p) != 2:
            raise GNPSError(f"{what}: malformed peak {p!r}")
        mz, inten = _num(p[0], what), _num(p[1], what)
        if mz <= 0 or inten < 0:
            raise GNPSError(f"{what}: impossible peak {p!r}")
        out.append((mz, inten))
    return out


def _str(x):
    return x.strip() if isinstance(x, str) and x.strip() not in ("", "N/A") else None


def spectrum(acc):
    """One library spectrum by CCMSLIB accession: metadata, library and peak list."""
    if not isinstance(acc, str) or not ACC.fullmatch(acc):
        raise ValueError(f"not a GNPS library accession: {acc!r}")
    url = f"{LIB}/gnpsspectrum?SpectrumID={acc}"
    status, body = _get(url)
    d = _json(status, body, url)
    if status == 404 and d == {"SpectrumID": acc, "error": "not found"}:
        raise NotFound(acc)
    if status != 200:
        raise GNPSError(f"{url}: HTTP {status}")
    if not isinstance(d, dict) or not isinstance(d.get("annotations"), list) \
            or not isinstance(d.get("spectruminfo"), dict):
        raise GNPSError(f"{url}: unexpected shape")
    si, anns = d["spectruminfo"], d["annotations"]
    if si.get("spectrum_id") != acc:
        raise GNPSError(f"{url}: asked for {acc}, got {si.get('spectrum_id')!r}")
    if len(anns) != 1 or not isinstance(anns[0], dict) or anns[0].get("SpectrumID") != acc:
        raise GNPSError(f"{url}: expected exactly one annotation for {acc}, got {len(anns)}")
    a = anns[0]
    library = _str(a.get("library_membership"))
    if library is None:
        raise GNPSError(f"{url}: no library_membership")
    try:
        raw = json.loads(si.get("peaks_json"))
    except (TypeError, ValueError):
        raise GNPSError(f"{url}: peaks_json is not a JSON peak list")
    return {
        "accession": acc,
        "library": library,
        "compound": _str(a.get("Compound_Name")),
        "adduct": _str(a.get("Adduct")),
        "ion_mode": _str(a.get("Ion_Mode")),
        "precursor_mz": _num(a.get("Precursor_MZ"), f"{acc} Precursor_MZ"),
        "inchikey": _str(a.get("InChIKey_smiles")),
        "smiles": _str(a.get("Smiles")),
        "peaks": _peaks(raw, acc),
    }


def usi_peaks(usi):
    """Peaks and precursor for any USI through the GNPS2 resolver (m/z returned as float32)."""
    url = USI + "?" + urllib.parse.urlencode({"usi1": usi})
    status, body = _get(url)
    d = _json(status, body, url)
    err = d.get("error") if isinstance(d, dict) else None
    if status == 404 and isinstance(err, dict) and err.get("code") == 404:
        raise NotFound(f"{usi}: {err.get('message')}")
    if status == 400 and isinstance(err, dict):
        raise ValueError(f"{usi}: {err.get('message')}")
    if status != 200 or not isinstance(d, dict):
        raise GNPSError(f"{url}: HTTP {status}")
    peaks = _peaks(d.get("peaks"), usi)
    if d.get("n_peaks") != len(peaks):
        raise GNPSError(f"{usi}: n_peaks {d.get('n_peaks')!r} but {len(peaks)} peaks")
    return {"usi": usi, "precursor_mz": _num(d.get("precursor_mz"), f"{usi} precursor_mz"),
            "precursor_charge": d.get("precursor_charge"), "splash": d.get("splash"), "peaks": peaks}


def library_list():
    """Every library in the GNPS2 knowledgebase: {name: spectra_count}."""
    url = f"{LIB}/api/libraries"
    status, body = _get(url)
    d = _json(status, body, url)
    if status != 200 or not isinstance(d, list) or not d:
        raise GNPSError(f"{url}: HTTP {status} or not a non-empty list")
    out = {}
    for x in d:
        name = x.get("name") if isinstance(x, dict) else None
        n = x.get("spectra_count") if isinstance(x, dict) else None
        if not isinstance(name, str) or not name or type(n) is not int or n < 0 or name in out:
            raise GNPSError(f"{url}: malformed or duplicate entry {x!r}")
        out[name] = n
    return out


def library_types():
    """{library: type} from GNPS's own list: GNPS, GNPS-PROPOGATED or IMPORT."""
    status, body = _get(TYPES)
    d = _json(status, body, TYPES)
    if status != 200 or not isinstance(d, list) or not d:
        raise GNPSError(f"{TYPES}: HTTP {status} or not a non-empty list")
    out = {}
    for x in d:
        lib = x.get("library") if isinstance(x, dict) else None
        ty = x.get("type") if isinstance(x, dict) else None
        if not isinstance(lib, str) or not isinstance(ty, str) or not lib or not ty or lib in out:
            raise GNPSError(f"{TYPES}: malformed or duplicate entry {x!r}")
        out[lib] = ty
    return out


def licence(library, types):
    """(licence or None, reason). Only spectra contributed directly to GNPS are stated as CC0."""
    ty = types.get(library)
    if ty == "GNPS":
        return "CC0-1.0", "contributed directly to GNPS (CC0 by default)"
    if ty == "IMPORT":
        return None, "imported from another resource: that resource's licence applies"
    if ty is None:
        return None, "library not in GNPS's type list: licence not stated"
    return None, f"library type {ty}: licence not stated"


def commercial_ok(spec, types):
    return licence(spec["library"], types)[0] == "CC0-1.0"


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _check_export(path, name, expected):
    try:
        with open(path, encoding="utf-8") as f:
            recs = json.load(f)
    except (OSError, ValueError, UnicodeDecodeError) as e:
        raise GNPSError(f"{path}: not a JSON export: {e}")
    if not isinstance(recs, list) or len(recs) != expected:
        raise GNPSError(f"{path}: expected {expected} spectra, got "
                        f"{len(recs) if isinstance(recs, list) else type(recs).__name__}")
    seen = set()
    for r in recs:
        md = r.get("metadata") if isinstance(r, dict) else None
        acc = md.get("SPECTRUMID") if isinstance(md, dict) else None
        if not isinstance(acc, str) or not ACC.fullmatch(acc) or acc in seen:
            raise GNPSError(f"{path}: missing, malformed or repeated SPECTRUMID {acc!r}")
        if md.get("ORGANISM") != name:
            raise GNPSError(f"{path}: {acc} belongs to {md.get('ORGANISM')!r}, not {name}")
        _peaks(r.get("peaks"), acc)
        seen.add(acc)
    return recs


def download_library(name, dest="gnps_cache"):
    """A whole library as JSON, checked against its advertised size and spectrum count."""
    counts = library_list()
    if name not in counts:
        raise NotFound(f"no library named {name!r}")
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, f"{name}.json")
    side = path + ".sha256.json"
    if os.path.exists(path) and os.path.exists(side):
        try:
            with open(side) as f:
                meta = json.load(f)
            if meta.get("size") == os.path.getsize(path) and meta.get("sha256") == _sha256(path):
                return _check_export(path, name, counts[name])
        except (OSError, ValueError, GNPSError):
            pass
        for p in (path, side):              # failed a check: fetch it again
            if os.path.exists(p):
                os.remove(p)
    url = f"{LIB}/api/libraries/{urllib.parse.quote(name, safe='')}/json"
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            req = urllib.request.Request(url, headers=UA)
            try:
                with urllib.request.urlopen(req, timeout=600) as r:
                    want = r.headers.get("Content-Length")
                    if r.status != 200 or want is None:
                        raise GNPSError(f"{url}: HTTP {r.status}, Content-Length {want!r}")
                    got = 0
                    for chunk in iter(lambda: r.read(1 << 20), b""):
                        out.write(chunk)
                        got += len(chunk)
            except urllib.error.HTTPError as e:
                raise GNPSError(f"{url}: HTTP {e.code}")
            except (OSError, http.client.HTTPException) as e:
                raise GNPSError(f"{url}: download failed: {e}")
        if got != int(want):
            raise GNPSError(f"{url}: got {got} of {want} bytes")
        _check_export(tmp, name, counts[name])
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise
    with open(side, "w") as f:
        json.dump({"size": os.path.getsize(path), "sha256": _sha256(path), "url": url}, f)
    return _check_export(path, name, counts[name])
PYEOF
python3 -B -c "import gnps; print('gnps helper ready')"
```

Traps it handles:
- **Unknown routes on `library.gnps2.org` answer HTTP 200 with an HTML page**, and the type list
  is JSON served as `text/html`. The helper decides on whether the body parses as the expected
  JSON, never on the status or the content type alone.
- **An unknown accession is a 404 with the exact body `{"SpectrumID": ..., "error": "not found"}`**;
  only that answer becomes `NotFound`. Any other 404, a 5xx after retries, or a body of the wrong
  shape is `GNPSError`, never "no such spectrum".
- **The two peak sources round differently.** The library record's `peaks_json` gives m/z to six
  decimals (`289.286377`); the USI resolver returns the same values as float32 expanded to doubles
  (`289.286376953125`). Quote the library record when precision matters.
- **`Precursor_MZ` is the theoretical value when one was computed** (`981.540394196091` here, with
  `Precursor_MZ_EXPERIMENTAL` `981.54`). The helper returns `Precursor_MZ`.

## Look up a spectrum

```python
import gnps

types = gnps.library_types()
for acc in ("CCMSLIB00000001547", "CCMSLIB00000204741", "CCMSLIB00013641562"):
    s = gnps.spectrum(acc)
    lic, why = gnps.licence(s["library"], types)
    print(acc, "|", s["library"], "|", s["compound"], "|", s["adduct"], round(s["precursor_mz"], 4),
          "|", len(s["peaks"]), "peaks |", lic or "—", "|", why)
try:
    gnps.spectrum("CCMSLIB99999999999")
except gnps.NotFound as e:
    print("not found:", e)
```

```text
CCMSLIB00000001547 | GNPS-LIBRARY | 3-Des-Microcystein_LR | [M+H]+ 981.5404 | 218 peaks | CC0-1.0 | contributed directly to GNPS (CC0 by default)
CCMSLIB00000204741 | MASSBANK | Cytisine | [M+H]+ 191.1179 | 6 peaks | — | imported from another resource: that resource's licence applies
CCMSLIB00013641562 | GNPS-DRUG-ANALOG | related spectra of 'deferoxamine (Delta Mass:1.00)' | [M+H]+ 562.36 | 241 peaks | — | library type GNPS-PROPOGATED: licence not stated
not found: CCMSLIB99999999999
```

## Peaks by USI

The USI resolver reads library spectra and MassIVE dataset spectra alike. It makes no licence
claim; for a MassIVE spectrum, check the dataset's own page.

```python
import gnps

for usi in ("mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547",
            "mzspec:MSV000082796:KP_108_Positive:scan:1974"):
    try:
        u = gnps.usi_peaks(usi)
        top = max(u["peaks"], key=lambda p: p[1])
        print(usi, "|", len(u["peaks"]), "peaks | precursor", u["precursor_mz"], "| base peak m/z", top[0])
    except gnps.GNPSError as e:          # the resolver sometimes answers 503 for MassIVE files
        print(usi, "| not resolved now:", e)
```

```text
mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547 | 218 peaks | precursor 981.540394196091 | base peak m/z 599.352783203125
mzspec:MSV000082796:KP_108_Positive:scan:1974 | 263 peaks | precursor 412.322692871094 | base peak m/z 412.3233642578125
```

## Libraries and licence classes

```python
import collections, gnps

counts, types = gnps.library_list(), gnps.library_types()
by_class = collections.Counter()
for name, n in counts.items():
    by_class[gnps.licence(name, types)[0] or types.get(name, "not in type list")] += n
print(len(counts), "libraries,", sum(counts.values()), "spectra")
for k, v in by_class.most_common():
    print(f"  {k:<18} {v:>9,}")
```

```text
109 libraries, 2836753 spectra
  GNPS-PROPOGATED    1,135,001
  not in type list     867,501
  CC0-1.0              558,220
  IMPORT               276,031
```

## Get the files

Each library downloads as one JSON array from `https://library.gnps2.org/api/libraries/<NAME>/json`
(MGF at `.../mgf`), and merged collections from `https://library.gnps2.org/api/exports/merged/<NAME>/json`.
Sizes measured 2026-12-14:

| file | size |
|---|---|
| `MMV_NEGATIVE` JSON (47 spectra) | 0.5 MB |
| `AASDB` JSON | 4.1 MB |
| `GNPS-DRUG-ANALOG` JSON | 84 MB |
| `GNPS-LIBRARY` JSON | 501 MB |
| `MASSBANK` JSON | 540 MB |

GNPS publishes no checksum (the `ETag` is a modification-time/size tag), so `download_library()`
checks the body against `Content-Length`, parses it, requires the spectrum count to equal the
knowledgebase's `spectra_count` for that library, unique well-formed `SPECTRUMID`s that all belong to
that library, and a valid peak list on every record. It writes to a temporary file and renames it
only after those checks, and records size and SHA-256 beside it; a cached copy that no longer
matches is fetched again. Records keep the knowledgebase's metadata (`COMPOUND_NAME`, `ADDUCT`,
`PEPMASS`, `SMILES`, `INCHI`, `SPLASH`, ChemOnt and NPClassifier classes); the name as deposited is
under `normalization.original`.

```python
import gnps

types = gnps.library_types()
recs = gnps.download_library("MMV_NEGATIVE")
print(len(recs), "spectra |", gnps.licence("MMV_NEGATIVE", types)[0], "|",
      recs[0]["metadata"]["SPECTRUMID"], recs[0]["metadata"]["COMPOUND_NAME"], recs[0]["metadata"]["ADDUCT"])
```

```text
47 spectra | CC0-1.0 | CCMSLIB00004722107 MMV553002 [M-H]-
```

## Try it

**Data:** the live GNPS2 knowledgebase and USI resolver: the GNPS-LIBRARY spectrum
`CCMSLIB00000001547`, a spectrum from the imported `MASSBANK` library and one from the propagated
`GNPS-DRUG-ANALOG` library, GNPS's library-type list, and the 47-spectrum `MMV_NEGATIVE` library
(0.5 MB). No account is needed. **Run:** the block writes its own copy of the helper in a fresh
directory and checks it, including fourteen stubbed failing answers and four damaged or truncated library files. **Expect:** `all checks passed`.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > gnps.py <<'PYEOF'
"""GNPS2 spectral libraries: spectra by accession, peaks by USI, per-library licence class."""
import hashlib, http.client, json, math, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

LIB = "https://library.gnps2.org"
USI = "https://metabolomics-usi.gnps2.org/json/"
TYPES = "https://external.gnps2.org/gnpslibrary.json"   # library -> GNPS / GNPS-PROPOGATED / IMPORT
UA = {"User-Agent": "heurekaskills-gnps/1.0"}
ACC = re.compile(r"CCMSLIB\d{11}")


class GNPSError(Exception):
    """The request failed or the answer was not the documented shape."""


class NotFound(GNPSError):
    """GNPS answered, in its documented way, that the accession or USI does not exist."""


def _get(url, timeout=60, tries=3):
    """(status, body). Retries 429/5xx and transport errors; other statuses are returned."""
    last = None
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            try:
                body = e.read()
            except (OSError, http.client.HTTPException):
                body = b""
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                last = e
                time.sleep(2 ** i)
                continue
            return e.code, body
        except (OSError, http.client.HTTPException) as e:
            last = e
            time.sleep(2 ** i)
    raise GNPSError(f"{url}: request failed: {last}")


def _json(status, body, url):
    # library.gnps2.org answers unknown routes with HTTP 200 and an HTML page, and the
    # library-type list is JSON served as text/html: decide on the body, not the header.
    try:
        return json.loads(body)
    except ValueError:
        raise GNPSError(f"{url}: HTTP {status}, body is not JSON")


def _num(x, what):
    try:
        v = float(x)
    except (TypeError, ValueError):
        raise GNPSError(f"{what}: not a number: {x!r}")
    if not math.isfinite(v):
        raise GNPSError(f"{what}: not finite: {x!r}")
    return v


def _peaks(raw, what):
    if not isinstance(raw, list) or not raw:
        raise GNPSError(f"{what}: peak list missing or empty")
    out = []
    for p in raw:
        if not isinstance(p, list) or len(p) != 2:
            raise GNPSError(f"{what}: malformed peak {p!r}")
        mz, inten = _num(p[0], what), _num(p[1], what)
        if mz <= 0 or inten < 0:
            raise GNPSError(f"{what}: impossible peak {p!r}")
        out.append((mz, inten))
    return out


def _str(x):
    return x.strip() if isinstance(x, str) and x.strip() not in ("", "N/A") else None


def spectrum(acc):
    """One library spectrum by CCMSLIB accession: metadata, library and peak list."""
    if not isinstance(acc, str) or not ACC.fullmatch(acc):
        raise ValueError(f"not a GNPS library accession: {acc!r}")
    url = f"{LIB}/gnpsspectrum?SpectrumID={acc}"
    status, body = _get(url)
    d = _json(status, body, url)
    if status == 404 and d == {"SpectrumID": acc, "error": "not found"}:
        raise NotFound(acc)
    if status != 200:
        raise GNPSError(f"{url}: HTTP {status}")
    if not isinstance(d, dict) or not isinstance(d.get("annotations"), list) \
            or not isinstance(d.get("spectruminfo"), dict):
        raise GNPSError(f"{url}: unexpected shape")
    si, anns = d["spectruminfo"], d["annotations"]
    if si.get("spectrum_id") != acc:
        raise GNPSError(f"{url}: asked for {acc}, got {si.get('spectrum_id')!r}")
    if len(anns) != 1 or not isinstance(anns[0], dict) or anns[0].get("SpectrumID") != acc:
        raise GNPSError(f"{url}: expected exactly one annotation for {acc}, got {len(anns)}")
    a = anns[0]
    library = _str(a.get("library_membership"))
    if library is None:
        raise GNPSError(f"{url}: no library_membership")
    try:
        raw = json.loads(si.get("peaks_json"))
    except (TypeError, ValueError):
        raise GNPSError(f"{url}: peaks_json is not a JSON peak list")
    return {
        "accession": acc,
        "library": library,
        "compound": _str(a.get("Compound_Name")),
        "adduct": _str(a.get("Adduct")),
        "ion_mode": _str(a.get("Ion_Mode")),
        "precursor_mz": _num(a.get("Precursor_MZ"), f"{acc} Precursor_MZ"),
        "inchikey": _str(a.get("InChIKey_smiles")),
        "smiles": _str(a.get("Smiles")),
        "peaks": _peaks(raw, acc),
    }


def usi_peaks(usi):
    """Peaks and precursor for any USI through the GNPS2 resolver (m/z returned as float32)."""
    url = USI + "?" + urllib.parse.urlencode({"usi1": usi})
    status, body = _get(url)
    d = _json(status, body, url)
    err = d.get("error") if isinstance(d, dict) else None
    if status == 404 and isinstance(err, dict) and err.get("code") == 404:
        raise NotFound(f"{usi}: {err.get('message')}")
    if status == 400 and isinstance(err, dict):
        raise ValueError(f"{usi}: {err.get('message')}")
    if status != 200 or not isinstance(d, dict):
        raise GNPSError(f"{url}: HTTP {status}")
    peaks = _peaks(d.get("peaks"), usi)
    if d.get("n_peaks") != len(peaks):
        raise GNPSError(f"{usi}: n_peaks {d.get('n_peaks')!r} but {len(peaks)} peaks")
    return {"usi": usi, "precursor_mz": _num(d.get("precursor_mz"), f"{usi} precursor_mz"),
            "precursor_charge": d.get("precursor_charge"), "splash": d.get("splash"), "peaks": peaks}


def library_list():
    """Every library in the GNPS2 knowledgebase: {name: spectra_count}."""
    url = f"{LIB}/api/libraries"
    status, body = _get(url)
    d = _json(status, body, url)
    if status != 200 or not isinstance(d, list) or not d:
        raise GNPSError(f"{url}: HTTP {status} or not a non-empty list")
    out = {}
    for x in d:
        name = x.get("name") if isinstance(x, dict) else None
        n = x.get("spectra_count") if isinstance(x, dict) else None
        if not isinstance(name, str) or not name or type(n) is not int or n < 0 or name in out:
            raise GNPSError(f"{url}: malformed or duplicate entry {x!r}")
        out[name] = n
    return out


def library_types():
    """{library: type} from GNPS's own list: GNPS, GNPS-PROPOGATED or IMPORT."""
    status, body = _get(TYPES)
    d = _json(status, body, TYPES)
    if status != 200 or not isinstance(d, list) or not d:
        raise GNPSError(f"{TYPES}: HTTP {status} or not a non-empty list")
    out = {}
    for x in d:
        lib = x.get("library") if isinstance(x, dict) else None
        ty = x.get("type") if isinstance(x, dict) else None
        if not isinstance(lib, str) or not isinstance(ty, str) or not lib or not ty or lib in out:
            raise GNPSError(f"{TYPES}: malformed or duplicate entry {x!r}")
        out[lib] = ty
    return out


def licence(library, types):
    """(licence or None, reason). Only spectra contributed directly to GNPS are stated as CC0."""
    ty = types.get(library)
    if ty == "GNPS":
        return "CC0-1.0", "contributed directly to GNPS (CC0 by default)"
    if ty == "IMPORT":
        return None, "imported from another resource: that resource's licence applies"
    if ty is None:
        return None, "library not in GNPS's type list: licence not stated"
    return None, f"library type {ty}: licence not stated"


def commercial_ok(spec, types):
    return licence(spec["library"], types)[0] == "CC0-1.0"


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def _check_export(path, name, expected):
    try:
        with open(path, encoding="utf-8") as f:
            recs = json.load(f)
    except (OSError, ValueError, UnicodeDecodeError) as e:
        raise GNPSError(f"{path}: not a JSON export: {e}")
    if not isinstance(recs, list) or len(recs) != expected:
        raise GNPSError(f"{path}: expected {expected} spectra, got "
                        f"{len(recs) if isinstance(recs, list) else type(recs).__name__}")
    seen = set()
    for r in recs:
        md = r.get("metadata") if isinstance(r, dict) else None
        acc = md.get("SPECTRUMID") if isinstance(md, dict) else None
        if not isinstance(acc, str) or not ACC.fullmatch(acc) or acc in seen:
            raise GNPSError(f"{path}: missing, malformed or repeated SPECTRUMID {acc!r}")
        if md.get("ORGANISM") != name:
            raise GNPSError(f"{path}: {acc} belongs to {md.get('ORGANISM')!r}, not {name}")
        _peaks(r.get("peaks"), acc)
        seen.add(acc)
    return recs


def download_library(name, dest="gnps_cache"):
    """A whole library as JSON, checked against its advertised size and spectrum count."""
    counts = library_list()
    if name not in counts:
        raise NotFound(f"no library named {name!r}")
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, f"{name}.json")
    side = path + ".sha256.json"
    if os.path.exists(path) and os.path.exists(side):
        try:
            with open(side) as f:
                meta = json.load(f)
            if meta.get("size") == os.path.getsize(path) and meta.get("sha256") == _sha256(path):
                return _check_export(path, name, counts[name])
        except (OSError, ValueError, GNPSError):
            pass
        for p in (path, side):              # failed a check: fetch it again
            if os.path.exists(p):
                os.remove(p)
    url = f"{LIB}/api/libraries/{urllib.parse.quote(name, safe='')}/json"
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            req = urllib.request.Request(url, headers=UA)
            try:
                with urllib.request.urlopen(req, timeout=600) as r:
                    want = r.headers.get("Content-Length")
                    if r.status != 200 or want is None:
                        raise GNPSError(f"{url}: HTTP {r.status}, Content-Length {want!r}")
                    got = 0
                    for chunk in iter(lambda: r.read(1 << 20), b""):
                        out.write(chunk)
                        got += len(chunk)
            except urllib.error.HTTPError as e:
                raise GNPSError(f"{url}: HTTP {e.code}")
            except (OSError, http.client.HTTPException) as e:
                raise GNPSError(f"{url}: download failed: {e}")
        if got != int(want):
            raise GNPSError(f"{url}: got {got} of {want} bytes")
        _check_export(tmp, name, counts[name])
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise
    with open(side, "w") as f:
        json.dump({"size": os.path.getsize(path), "sha256": _sha256(path), "url": url}, f)
    return _check_export(path, name, counts[name])
PYEOF
cat > check.py <<'PYEOF'
import json, os, gnps

T = gnps.library_types()

# 1. A known spectrum: exact identity, library, compound, precursor, and the same peaks as the USI resolver.
s = gnps.spectrum("CCMSLIB00000001547")
if (s["accession"], s["library"], s["compound"]) != ("CCMSLIB00000001547", "GNPS-LIBRARY", "3-Des-Microcystein_LR"):
    raise SystemExit(f"FAIL identity: {s['accession']} {s['library']} {s['compound']}")
if abs(s["precursor_mz"] - 981.540394196091) > 1e-6 or len(s["peaks"]) < 100:
    raise SystemExit(f"FAIL precursor or peaks: {s['precursor_mz']} {len(s['peaks'])}")
u = gnps.usi_peaks("mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547")
if len(u["peaks"]) != len(s["peaks"]) or any(
        abs(a[0] - b[0]) > 1e-3 or a[1] != b[1] for a, b in zip(s["peaks"], u["peaks"])):
    raise SystemExit("FAIL the USI peaks differ from the library record's peaks")
print("ok   CCMSLIB00000001547: identity, precursor and", len(s["peaks"]), "peaks agree with the USI resolver")

# 2. Licence classes: a direct GNPS contribution, an import and a propagated spectrum.
three = [s, gnps.spectrum("CCMSLIB00000204741"), gnps.spectrum("CCMSLIB00013641562")]
classes = [(x["library"], gnps.licence(x["library"], T)[0]) for x in three]
if classes != [("GNPS-LIBRARY", "CC0-1.0"), ("MASSBANK", None), ("GNPS-DRUG-ANALOG", None)]:
    raise SystemExit(f"FAIL licence classes: {classes}")
if [x["accession"] for x in three if gnps.commercial_ok(x, T)] != ["CCMSLIB00000001547"]:
    raise SystemExit("FAIL commercial filter")
print("ok   licence: GNPS-LIBRARY is CC0; MASSBANK (import) and GNPS-DRUG-ANALOG (propagated) are excluded")

# 3. Documented not-found answers, and bad input refused before any request.
for call, arg in ((gnps.spectrum, "CCMSLIB99999999999"),
                  (gnps.usi_peaks, "mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB99999999999")):
    try:
        call(arg)
        raise SystemExit(f"FAIL {arg} returned a result")
    except gnps.NotFound:
        pass
for call, arg in ((gnps.spectrum, "CCMSLIB0001"), (gnps.usi_peaks, "garbage")):
    try:
        call(arg)
        raise SystemExit(f"FAIL {arg!r} was accepted")
    except ValueError:
        pass
print("ok   unknown accession and USI are NotFound; malformed ones are refused")

# 4. The library list, and a whole small library checked against it.
L = gnps.library_list()
if len(L) < 100 or L.get("GNPS-LIBRARY", 0) < 10000 or "MMV_NEGATIVE" not in L:
    raise SystemExit(f"FAIL library list: {len(L)} libraries")
recs = gnps.download_library("MMV_NEGATIVE", "cache")
ids = [r["metadata"]["SPECTRUMID"] for r in recs]
if len(ids) != L["MMV_NEGATIVE"] or "CCMSLIB00004722107" not in ids:
    raise SystemExit(f"FAIL MMV_NEGATIVE: {len(ids)} vs {L['MMV_NEGATIVE']}")
good_sha = gnps._sha256("cache/MMV_NEGATIVE.json")
raw = bytearray(open("cache/MMV_NEGATIVE.json", "rb").read())
i = raw.index(b'"peaks": [[') + 11                     # damage one digit, same size
raw[i] = ord("1") if raw[i] != ord("1") else ord("2")
open("cache/MMV_NEGATIVE.json", "wb").write(raw)
if len(gnps.download_library("MMV_NEGATIVE", "cache")) != L["MMV_NEGATIVE"] or \
        gnps._sha256("cache/MMV_NEGATIVE.json") != good_sha:
    raise SystemExit("FAIL a damaged cache was not fetched again")
short = json.load(open("cache/MMV_NEGATIVE.json"))[:-1]   # one spectrum short of the listed count
json.dump(short, open("short.json", "w"))
try:
    gnps._check_export("short.json", "MMV_NEGATIVE", L["MMV_NEGATIVE"])
    raise SystemExit("FAIL an export missing a spectrum was accepted")
except gnps.GNPSError:
    pass
other = json.load(open("cache/MMV_NEGATIVE.json"))
other[0]["metadata"]["ORGANISM"] = "MMV_POSITIVE"             # a spectrum from another library
json.dump(other, open("mixed.json", "w"))
try:
    gnps._check_export("mixed.json", "MMV_NEGATIVE", L["MMV_NEGATIVE"])
    raise SystemExit("FAIL an export holding another library's spectrum was accepted")
except gnps.GNPSError:
    pass

class Cut:                                                    # a body shorter than Content-Length
    status, headers = 200, {"Content-Length": "1000"}
    def __init__(self): self.left = [b"[" + b" " * 99, b""]
    def read(self, n=-1): return self.left.pop(0)
    def __enter__(self): return self
    def __exit__(self, *a): return False
real_open = gnps.urllib.request.urlopen
gnps.urllib.request.urlopen = lambda req, *a, **k: (
    Cut() if req.full_url.endswith("/api/libraries/MMV_NEGATIVE/json") else real_open(req, *a, **k))
try:
    gnps.download_library("MMV_NEGATIVE", "cut")
    raise SystemExit("FAIL a truncated download was accepted")
except gnps.GNPSError as e:
    if "got 100 of 1000 bytes" not in str(e):
        raise SystemExit(f"FAIL truncated download refused for the wrong reason: {e}")
finally:
    gnps.urllib.request.urlopen = real_open
if [f for f in os.listdir("cut") if f.endswith((".part", ".json"))]:
    raise SystemExit("FAIL a truncated download left a file behind")
print("ok   MMV_NEGATIVE:", len(ids), "spectra, matching the library list; damaged, short, mixed or truncated copies are refused")

# 5. Stubbed answers: each must raise GNPSError, never a result or NotFound.
real = gnps._get
good = json.loads(real("https://library.gnps2.org/gnpsspectrum?SpectrumID=CCMSLIB00000001547")[1])
def stub(status, obj):
    body = obj if isinstance(obj, bytes) else json.dumps(obj).encode()
    gnps._get = lambda url, **k: (status, body)
def variant(**change):
    d = json.loads(json.dumps(good))
    for k, v in change.items():
        if k == "anns":
            d["annotations"] = v
        elif k == "sid":
            d["spectruminfo"]["spectrum_id"] = v
        elif k == "peaks":
            d["spectruminfo"]["peaks_json"] = v
        elif k == "lib":
            d["annotations"][0]["library_membership"] = v
    return d
cases = [
    ("HTML page with HTTP 200", lambda: stub(200, b"<!DOCTYPE html><html></html>"), lambda: gnps.spectrum("CCMSLIB00000001547")),
    ("404 with another error", lambda: stub(404, {"error": "database unavailable"}), lambda: gnps.spectrum("CCMSLIB00000001547")),
    ("HTTP 503", lambda: stub(503, {"error": "not found"}), lambda: gnps.spectrum("CCMSLIB00000001547")),
    ("HTTP 500 with a valid body", lambda: stub(500, good), lambda: gnps.spectrum("CCMSLIB00000001547")),
    ("another accession", lambda: stub(200, variant(sid="CCMSLIB00000001548")), lambda: gnps.spectrum("CCMSLIB00000001547")),
    ("two annotations", lambda: stub(200, variant(anns=good["annotations"] * 2)), lambda: gnps.spectrum("CCMSLIB00000001547")),
    ("no library", lambda: stub(200, variant(lib="")), lambda: gnps.spectrum("CCMSLIB00000001547")),
    ("empty peaks", lambda: stub(200, variant(peaks="[]")), lambda: gnps.spectrum("CCMSLIB00000001547")),
    ("NaN peak", lambda: stub(200, variant(peaks="[[100.0, NaN]]")), lambda: gnps.spectrum("CCMSLIB00000001547")),
    ("USI n_peaks mismatch", lambda: stub(200, {"n_peaks": 3, "peaks": [[100.0, 1.0]], "precursor_mz": 200.0}), lambda: gnps.usi_peaks("mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547")),
    ("USI HTTP 500 with a valid body", lambda: stub(500, {"n_peaks": 1, "peaks": [[100.0, 1.0]], "precursor_mz": 200.0}), lambda: gnps.usi_peaks("mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547")),
    ("USI HTTP 503", lambda: stub(503, {"error": {"code": 503, "message": "busy"}}), lambda: gnps.usi_peaks("mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547")),
    ("duplicate library type", lambda: stub(200, [{"library": "A", "type": "GNPS"}, {"library": "A", "type": "IMPORT"}]), gnps.library_types),
    ("non-integer count", lambda: stub(200, [{"name": "A", "spectra_count": True}]), gnps.library_list),
]
try:
    for name, setup, call in cases:
        setup()
        try:
            call()
            raise SystemExit(f"FAIL stub '{name}' returned a result")
        except gnps.NotFound:
            raise SystemExit(f"FAIL stub '{name}' read as NotFound")
        except gnps.GNPSError:
            pass
finally:
    gnps._get = real
print("ok  ", len(cases), "malformed or failing answers raise GNPSError")
print("all checks passed")
PYEOF
python3 -B check.py
```

```text
ok   CCMSLIB00000001547: identity, precursor and 218 peaks agree with the USI resolver
ok   licence: GNPS-LIBRARY is CC0; MASSBANK (import) and GNPS-DRUG-ANALOG (propagated) are excluded
ok   unknown accession and USI are NotFound; malformed ones are refused
ok   MMV_NEGATIVE: 47 spectra, matching the library list; damaged, short, mixed or truncated copies are refused
ok   14 malformed or failing answers raise GNPSError
all checks passed
```

The checks fail if the helper is broken: 21 guards were each removed in turn and the block failed
for 20 of them (2026-12-14). The exception is the parse check in `_json`, which only sharpens the
error message; the shape checks behind it still raise `GNPSError`. They don't assert library or spectrum counts that
change between releases, only the identities, the licence classes and the internal agreements.

## Sources

- GNPS2 Library Knowledgebase: https://library.gnps2.org/ (libraries https://library.gnps2.org/libraries)
- USI resolver: https://metabolomics-usi.gnps2.org/
- Library licence statement: https://ccms-ucsd.github.io/GNPSDocumentation/downloadlibraries/
- Library-type list: https://external.gnps2.org/gnpslibrary.json
- Wang M, et al. Sharing and community curation of mass spectrometry data with Global Natural
  Products Social Molecular Networking. Nat Biotechnol 2016;34:828–837. doi:10.1038/nbt.3597 (PMID 27504778)
