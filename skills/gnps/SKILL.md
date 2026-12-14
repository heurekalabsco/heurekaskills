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

So `commercial_ok()` accepts only spectra from `GNPS`-type libraries, unless a spectrum carries its
own licence field: none did when this was written, but if one appears it overrides the library
default, and anything other than a single CC0, CC BY or CC BY-SA value excludes the spectrum. A
library missing from the type list is reported as unlisted, a reason of its own. "By default" means a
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
import hashlib, http.client, json, math, os, re, struct, tempfile, time
import urllib.error, urllib.parse, urllib.request

LIB = "https://library.gnps2.org"
USI = "https://metabolomics-usi.gnps2.org/json/"
TYPES = "https://external.gnps2.org/gnpslibrary.json"   # library -> GNPS / GNPS-PROPOGATED / IMPORT
UA = {"User-Agent": "heurekaskills-gnps/1.0"}
ACC = re.compile(r"CCMSLIB\d{11}")
# mzspec:<collection>:<run or library>:<scan|index|nativeId|accession>:<value>[:<interpretation>]
USI_RE = re.compile(r"mzspec:([^:\s]+):([^:\s]+):(scan|index|nativeId|accession):([^:\s]+)(?::\S+)?")
LIB_USI = re.compile(r"mzspec:GNPS:([^:\s]+):accession:(CCMSLIB\d{11})")
# Licence strings this skill counts as allowing commercial use (SPDX-style or as written).
COMMERCIAL = {"CC0", "CC0-1.0", "CC0 1.0", "CC-BY-4.0", "CC BY", "CC BY 4.0", "CC-BY", "CC-BY-SA-4.0",
              "CC BY-SA", "CC BY-SA 4.0", "CC-BY-SA"}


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
    if type(x) is str:                       # metadata fields arrive as strings
        try:
            v = float(x)
        except ValueError:
            raise GNPSError(f"{what}: not a number: {x!r}")
    elif type(x) in (int, float):            # bool is a subclass of int: refused here
        v = float(x)
    else:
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
    # No GNPS spectrum carried a licence field when this was written; keep any that appears,
    # because it overrides the library default (see licence()).
    lic = sorted({str(v).strip() for d_ in (a, si) for k, v in d_.items()
                  if "licen" in k.lower() and v is not None and str(v).strip()})
    return {
        "licence_field": lic,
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
    """Peaks and precursor for a USI through the GNPS2 resolver (m/z returned as float32).

    The resolver's answer names no spectrum, and for GNPS library USIs it looks up only the
    accession (any library name is accepted). So a library USI is checked against the library
    record: same library, same precursor, same peaks to float32 precision.
    """
    if not isinstance(usi, str) or not USI_RE.fullmatch(usi):
        raise ValueError(f"not a USI: {usi!r}")
    lib = LIB_USI.fullmatch(usi)
    if usi.startswith("mzspec:GNPS:") and not lib:
        raise ValueError(f"GNPS library USIs are mzspec:GNPS:<LIBRARY>:accession:CCMSLIB...: {usi!r}")
    url = USI + "?" + urllib.parse.urlencode({"usi1": usi})
    status, body = _get(url)
    d = _json(status, body, url)
    if lib and status == 404 and d == {"error": {"code": 404, "message": "Unknown GNPS library USI"}}:
        raise NotFound(usi)
    if status != 200 or not isinstance(d, dict) or "error" in d:
        raise GNPSError(f"{url}: HTTP {status}: {d.get('error') if isinstance(d, dict) else d!r}")
    peaks = _peaks(d.get("peaks"), usi)
    if type(d.get("n_peaks")) is not int or d["n_peaks"] != len(peaks):
        raise GNPSError(f"{usi}: n_peaks {d.get('n_peaks')!r} but {len(peaks)} peaks")
    out = {"usi": usi, "precursor_mz": _num(d.get("precursor_mz"), f"{usi} precursor_mz"),
           "precursor_charge": d.get("precursor_charge"), "splash": d.get("splash"), "peaks": peaks}
    if lib:
        try:
            rec = spectrum(lib.group(2))
        except NotFound:
            raise GNPSError(f"{usi}: endpoints disagree: the resolver returned a spectrum, the library says not found")
        if rec["library"] != lib.group(1):
            raise GNPSError(f"{usi}: {lib.group(2)} belongs to {rec['library']}, not {lib.group(1)}")
        if abs(rec["precursor_mz"] - out["precursor_mz"]) > 1e-6 or len(rec["peaks"]) != len(peaks) or \
                any(f32(a[0]) != b[0] or a[1] != b[1] for a, b in zip(rec["peaks"], peaks)):
            raise GNPSError(f"{usi}: the resolver's spectrum differs from the library record")
    return out


def f32(x):
    """x rounded to float32, the precision the USI resolver serves m/z in."""
    return struct.unpack("f", struct.pack("f", x))[0]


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


def licence(library, types, field=()):
    """(licence or None, reason). A spectrum's own licence field overrides the library default;
    otherwise only spectra contributed directly to GNPS are stated as CC0."""
    if field:
        if len(field) == 1 and field[0] in COMMERCIAL:
            return field[0], "the spectrum's own licence field"
        return None, f"the spectrum's own licence field {list(field)!r} is not one this skill counts as commercial-use"
    ty = types.get(library)
    if ty == "GNPS":
        return "CC0-1.0", "contributed directly to GNPS (CC0 by default)"
    if ty == "IMPORT":
        return None, "imported from another resource: that resource's licence applies"
    if ty is None:
        return None, "library not in GNPS's type list: licence not stated"
    return None, f"library type {ty}: licence not stated"


def commercial_ok(spec, types):
    return licence(spec["library"], types, spec.get("licence_field", ()))[0] is not None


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


def _version(url):
    """[ETag, Last-Modified] of the export now. A cached copy is reused only while these match."""
    req = urllib.request.Request(url, headers=UA, method="HEAD")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            if r.status != 200:
                raise GNPSError(f"{url}: HEAD {r.status}")
            v = [r.headers.get("ETag"), r.headers.get("Last-Modified")]
    except urllib.error.HTTPError as e:
        raise GNPSError(f"{url}: HEAD {e.code}")
    except (OSError, http.client.HTTPException) as e:
        raise GNPSError(f"{url}: HEAD failed: {e}")
    if v == [None, None]:
        raise GNPSError(f"{url}: no ETag or Last-Modified to tell whether the export changed")
    return v


def download_library(name, dest="gnps_cache"):
    """A whole library as JSON, checked against its advertised size and spectrum count."""
    counts = library_list()
    if name not in counts:
        raise NotFound(f"no library named {name!r}")
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, f"{name}.json")
    side = path + ".sha256.json"
    url = f"{LIB}/api/libraries/{urllib.parse.quote(name, safe='')}/json"
    if os.path.exists(path) and os.path.exists(side):
        try:
            with open(side) as f:
                meta = json.load(f)
            if isinstance(meta, dict) and meta.get("size") == os.path.getsize(path) \
                    and meta.get("sha256") == _sha256(path) and meta.get("version") == _version(url):
                return _check_export(path, name, counts[name])
        except (OSError, ValueError, GNPSError):
            pass
        for p in (path, side):              # failed a check: fetch it again
            if os.path.exists(p):
                os.remove(p)
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            req = urllib.request.Request(url, headers=UA)
            try:
                with urllib.request.urlopen(req, timeout=600) as r:
                    want = r.headers.get("Content-Length")
                    version = [r.headers.get("ETag"), r.headers.get("Last-Modified")]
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
        meta = {"size": os.path.getsize(tmp), "sha256": _sha256(tmp), "url": url, "version": version}
        sfd, stmp = tempfile.mkstemp(dir=dest, suffix=".side")
        with os.fdopen(sfd, "w") as f:
            json.dump(meta, f)
        os.replace(tmp, path)
        os.replace(stmp, side)
    except BaseException:
        for p in [tmp] + ([stmp] if "stmp" in locals() else []):
            if os.path.exists(p):
                os.remove(p)
        raise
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
- **The USI resolver's answer names no spectrum, and for library USIs it reads only the
  accession**: `mzspec:GNPS:NOTALIB:accession:CCMSLIB00000001547` returns that spectrum. So the
  helper validates the USI format locally and, for a library USI, fetches the library record and
  requires the same library, the same precursor and the same peaks: each library m/z rounded to
  float32 must equal the resolver's value exactly (`f32()`; the resolver serves float32), and the
  intensities must be equal. If the resolver returns a spectrum the library says doesn't exist, the
  helper raises `GNPSError` ("endpoints disagree"). A MassIVE USI has no library record behind it,
  so its reply, which doesn't identify the scan, is trusted to the resolver. Only the resolver's exact `{"error": {"code": 404, "message": "Unknown GNPS
  library USI"}}` is `NotFound`; any other error, including MassIVE files the resolver can't reach
  (it answered 502 and 503 for some in testing), is `GNPSError`.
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
    lic, why = gnps.licence(s["library"], types, s["licence_field"])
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
    u = gnps.usi_peaks(usi)              # GNPSError if the resolver can't serve it now
    top = max(u["peaks"], key=lambda p: p[1])
    print(usi, "|", len(u["peaks"]), "peaks | precursor", u["precursor_mz"], "| base peak m/z", top[0])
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
only after those checks, and records size, SHA-256, `ETag` and `Last-Modified` beside it, taken from
that temporary file and that response, with the record file replaced atomically too. A cached
copy is reused only when its size and hash still match and a `HEAD` request shows the same `ETag` and
`Last-Modified`; otherwise, or if the sidecar is missing or malformed, the library is fetched again.
If the `HEAD` request fails the helper raises rather than reuse a copy it can't confirm is current. Records keep the knowledgebase's metadata (`COMPOUND_NAME`, `ADDUCT`,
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
(0.5 MB), and the MassIVE USI `mzspec:MSV000082796:KP_108_Positive:scan:1974`. No account is needed.
It fails at once if the type list is gone or no longer lists `MASSBANK` as imported and
`GNPS-DRUG-ANALOG` as propagated. **Run:** the block writes its own copy of the helper in a fresh
directory and checks it, including nineteen stubbed failing answers and stale, damaged, short,
mixed, truncated and boolean-peak library files. **Expect:** `all checks passed`.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > gnps.py <<'PYEOF'
"""GNPS2 spectral libraries: spectra by accession, peaks by USI, per-library licence class."""
import hashlib, http.client, json, math, os, re, struct, tempfile, time
import urllib.error, urllib.parse, urllib.request

LIB = "https://library.gnps2.org"
USI = "https://metabolomics-usi.gnps2.org/json/"
TYPES = "https://external.gnps2.org/gnpslibrary.json"   # library -> GNPS / GNPS-PROPOGATED / IMPORT
UA = {"User-Agent": "heurekaskills-gnps/1.0"}
ACC = re.compile(r"CCMSLIB\d{11}")
# mzspec:<collection>:<run or library>:<scan|index|nativeId|accession>:<value>[:<interpretation>]
USI_RE = re.compile(r"mzspec:([^:\s]+):([^:\s]+):(scan|index|nativeId|accession):([^:\s]+)(?::\S+)?")
LIB_USI = re.compile(r"mzspec:GNPS:([^:\s]+):accession:(CCMSLIB\d{11})")
# Licence strings this skill counts as allowing commercial use (SPDX-style or as written).
COMMERCIAL = {"CC0", "CC0-1.0", "CC0 1.0", "CC-BY-4.0", "CC BY", "CC BY 4.0", "CC-BY", "CC-BY-SA-4.0",
              "CC BY-SA", "CC BY-SA 4.0", "CC-BY-SA"}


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
    if type(x) is str:                       # metadata fields arrive as strings
        try:
            v = float(x)
        except ValueError:
            raise GNPSError(f"{what}: not a number: {x!r}")
    elif type(x) in (int, float):            # bool is a subclass of int: refused here
        v = float(x)
    else:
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
    # No GNPS spectrum carried a licence field when this was written; keep any that appears,
    # because it overrides the library default (see licence()).
    lic = sorted({str(v).strip() for d_ in (a, si) for k, v in d_.items()
                  if "licen" in k.lower() and v is not None and str(v).strip()})
    return {
        "licence_field": lic,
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
    """Peaks and precursor for a USI through the GNPS2 resolver (m/z returned as float32).

    The resolver's answer names no spectrum, and for GNPS library USIs it looks up only the
    accession (any library name is accepted). So a library USI is checked against the library
    record: same library, same precursor, same peaks to float32 precision.
    """
    if not isinstance(usi, str) or not USI_RE.fullmatch(usi):
        raise ValueError(f"not a USI: {usi!r}")
    lib = LIB_USI.fullmatch(usi)
    if usi.startswith("mzspec:GNPS:") and not lib:
        raise ValueError(f"GNPS library USIs are mzspec:GNPS:<LIBRARY>:accession:CCMSLIB...: {usi!r}")
    url = USI + "?" + urllib.parse.urlencode({"usi1": usi})
    status, body = _get(url)
    d = _json(status, body, url)
    if lib and status == 404 and d == {"error": {"code": 404, "message": "Unknown GNPS library USI"}}:
        raise NotFound(usi)
    if status != 200 or not isinstance(d, dict) or "error" in d:
        raise GNPSError(f"{url}: HTTP {status}: {d.get('error') if isinstance(d, dict) else d!r}")
    peaks = _peaks(d.get("peaks"), usi)
    if type(d.get("n_peaks")) is not int or d["n_peaks"] != len(peaks):
        raise GNPSError(f"{usi}: n_peaks {d.get('n_peaks')!r} but {len(peaks)} peaks")
    out = {"usi": usi, "precursor_mz": _num(d.get("precursor_mz"), f"{usi} precursor_mz"),
           "precursor_charge": d.get("precursor_charge"), "splash": d.get("splash"), "peaks": peaks}
    if lib:
        try:
            rec = spectrum(lib.group(2))
        except NotFound:
            raise GNPSError(f"{usi}: endpoints disagree: the resolver returned a spectrum, the library says not found")
        if rec["library"] != lib.group(1):
            raise GNPSError(f"{usi}: {lib.group(2)} belongs to {rec['library']}, not {lib.group(1)}")
        if abs(rec["precursor_mz"] - out["precursor_mz"]) > 1e-6 or len(rec["peaks"]) != len(peaks) or \
                any(f32(a[0]) != b[0] or a[1] != b[1] for a, b in zip(rec["peaks"], peaks)):
            raise GNPSError(f"{usi}: the resolver's spectrum differs from the library record")
    return out


def f32(x):
    """x rounded to float32, the precision the USI resolver serves m/z in."""
    return struct.unpack("f", struct.pack("f", x))[0]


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


def licence(library, types, field=()):
    """(licence or None, reason). A spectrum's own licence field overrides the library default;
    otherwise only spectra contributed directly to GNPS are stated as CC0."""
    if field:
        if len(field) == 1 and field[0] in COMMERCIAL:
            return field[0], "the spectrum's own licence field"
        return None, f"the spectrum's own licence field {list(field)!r} is not one this skill counts as commercial-use"
    ty = types.get(library)
    if ty == "GNPS":
        return "CC0-1.0", "contributed directly to GNPS (CC0 by default)"
    if ty == "IMPORT":
        return None, "imported from another resource: that resource's licence applies"
    if ty is None:
        return None, "library not in GNPS's type list: licence not stated"
    return None, f"library type {ty}: licence not stated"


def commercial_ok(spec, types):
    return licence(spec["library"], types, spec.get("licence_field", ()))[0] is not None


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


def _version(url):
    """[ETag, Last-Modified] of the export now. A cached copy is reused only while these match."""
    req = urllib.request.Request(url, headers=UA, method="HEAD")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            if r.status != 200:
                raise GNPSError(f"{url}: HEAD {r.status}")
            v = [r.headers.get("ETag"), r.headers.get("Last-Modified")]
    except urllib.error.HTTPError as e:
        raise GNPSError(f"{url}: HEAD {e.code}")
    except (OSError, http.client.HTTPException) as e:
        raise GNPSError(f"{url}: HEAD failed: {e}")
    if v == [None, None]:
        raise GNPSError(f"{url}: no ETag or Last-Modified to tell whether the export changed")
    return v


def download_library(name, dest="gnps_cache"):
    """A whole library as JSON, checked against its advertised size and spectrum count."""
    counts = library_list()
    if name not in counts:
        raise NotFound(f"no library named {name!r}")
    os.makedirs(dest, exist_ok=True)
    path = os.path.join(dest, f"{name}.json")
    side = path + ".sha256.json"
    url = f"{LIB}/api/libraries/{urllib.parse.quote(name, safe='')}/json"
    if os.path.exists(path) and os.path.exists(side):
        try:
            with open(side) as f:
                meta = json.load(f)
            if isinstance(meta, dict) and meta.get("size") == os.path.getsize(path) \
                    and meta.get("sha256") == _sha256(path) and meta.get("version") == _version(url):
                return _check_export(path, name, counts[name])
        except (OSError, ValueError, GNPSError):
            pass
        for p in (path, side):              # failed a check: fetch it again
            if os.path.exists(p):
                os.remove(p)
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            req = urllib.request.Request(url, headers=UA)
            try:
                with urllib.request.urlopen(req, timeout=600) as r:
                    want = r.headers.get("Content-Length")
                    version = [r.headers.get("ETag"), r.headers.get("Last-Modified")]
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
        meta = {"size": os.path.getsize(tmp), "sha256": _sha256(tmp), "url": url, "version": version}
        sfd, stmp = tempfile.mkstemp(dir=dest, suffix=".side")
        with os.fdopen(sfd, "w") as f:
            json.dump(meta, f)
        os.replace(tmp, path)
        os.replace(stmp, side)
    except BaseException:
        for p in [tmp] + ([stmp] if "stmp" in locals() else []):
            if os.path.exists(p):
                os.remove(p)
        raise
    return _check_export(path, name, counts[name])
PYEOF
cat > check.py <<'PYEOF'
import json, os, gnps

T = gnps.library_types()
# The type list is the licence source: it must hold the libraries the checks rely on, each with
# its own type (present, not merely absent), or the run fails here.
want = {"GNPS-LIBRARY": "GNPS", "MASSBANK": "IMPORT", "GNPS-DRUG-ANALOG": "GNPS-PROPOGATED", "MMV_NEGATIVE": "GNPS"}
if {k: T.get(k) for k in want} != want or len(T) < 90:
    raise SystemExit(f"FAIL library-type list: {len(T)} entries, {({k: T.get(k) for k in want})}")

# 1. A known spectrum: exact identity, library, compound, precursor, and the same peaks as the USI resolver.
s = gnps.spectrum("CCMSLIB00000001547")
if (s["accession"], s["library"], s["compound"]) != ("CCMSLIB00000001547", "GNPS-LIBRARY", "3-Des-Microcystein_LR"):
    raise SystemExit(f"FAIL identity: {s['accession']} {s['library']} {s['compound']}")
if abs(s["precursor_mz"] - 981.540394196091) > 1e-6 or len(s["peaks"]) < 100:
    raise SystemExit(f"FAIL precursor or peaks: {s['precursor_mz']} {len(s['peaks'])}")
u = gnps.usi_peaks("mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547")
if abs(u["precursor_mz"] - s["precursor_mz"]) > 1e-6 or len(u["peaks"]) != len(s["peaks"]) or any(
        gnps.f32(a[0]) != b[0] or a[1] != b[1] for a, b in zip(s["peaks"], u["peaks"])):
    raise SystemExit("FAIL the USI precursor or peaks differ from the library record's")
try:                                         # the resolver ignores the library name; the helper does not
    gnps.usi_peaks("mzspec:GNPS:MASSBANK:accession:CCMSLIB00000001547")
    raise SystemExit("FAIL a USI naming the wrong library was accepted")
except gnps.GNPSError as e:
    if "belongs to GNPS-LIBRARY" not in str(e):
        raise SystemExit(f"FAIL wrong-library USI refused for the wrong reason: {e}")
m = gnps.usi_peaks("mzspec:MSV000082796:KP_108_Positive:scan:1974")
expect = {0: (100.08106231689453, 44.0), 2: (102.09112548828125, 388.918701171875), 262: (1535.0162353515625, 25.0)}
if len(m["peaks"]) != 263 or abs(m["precursor_mz"] - 412.322692871094) > 1e-9 or \
        any(m["peaks"][i] != v for i, v in expect.items()) or max(m["peaks"], key=lambda p: p[1]) != (412.3233642578125, 3738.6015625):
    raise SystemExit(f"FAIL MassIVE USI: {len(m['peaks'])} peaks, precursor {m['precursor_mz']}, first {m['peaks'][:1]}")
print("ok   CCMSLIB00000001547: identity, precursor and", len(s["peaks"]), "peaks agree with the USI resolver;",
      "a wrong-library USI is refused; the MassIVE USI resolves")

# 2. Licence classes: a direct GNPS contribution, an import and a propagated spectrum.
three = [s, gnps.spectrum("CCMSLIB00000204741"), gnps.spectrum("CCMSLIB00013641562")]
classes = [(x["library"], gnps.licence(x["library"], T)[0]) for x in three]
if classes != [("GNPS-LIBRARY", "CC0-1.0"), ("MASSBANK", None), ("GNPS-DRUG-ANALOG", None)]:
    raise SystemExit(f"FAIL licence classes: {classes}")
reasons = [gnps.licence(lib, T)[1] for lib in ("MASSBANK", "GNPS-DRUG-ANALOG", "NO-SUCH-LIBRARY")]
if not (reasons[0].startswith("imported") and "GNPS-PROPOGATED" in reasons[1] and "not in GNPS's type list" in reasons[2]):
    raise SystemExit(f"FAIL licence reasons: {reasons}")
nc = dict(s, licence_field=["CC-BY-NC-4.0"]); by = dict(s, licence_field=["CC-BY-4.0"])
if gnps.commercial_ok(nc, T) or not gnps.commercial_ok(by, T) or s["licence_field"] != []:
    raise SystemExit("FAIL a spectrum's own licence field did not override the library default")
if [x["accession"] for x in three if gnps.commercial_ok(x, T)] != ["CCMSLIB00000001547"]:
    raise SystemExit("FAIL commercial filter")
print("ok   licence: GNPS-LIBRARY is CC0; MASSBANK (import), GNPS-DRUG-ANALOG (propagated) and unlisted libraries are excluded, each with its reason; a spectrum's own licence overrides")

# 3. Documented not-found answers, and bad input refused before any request.
for call, arg in ((gnps.spectrum, "CCMSLIB99999999999"),
                  (gnps.usi_peaks, "mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB99999999999")):
    try:
        call(arg)
        raise SystemExit(f"FAIL {arg} returned a result")
    except gnps.NotFound:
        pass
for call, arg in ((gnps.spectrum, "CCMSLIB0001"), (gnps.usi_peaks, "garbage"),
                  (gnps.usi_peaks, "mzspec:GNPS:GNPS-LIBRARY:scan:1")):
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
sc = "cache/MMV_NEGATIVE.json.sha256.json"
meta = json.load(open(sc)); meta["version"] = ["\"older-etag\"", "Mon, 01 Jan 2024 00:00:00 GMT"]
json.dump(meta, open(sc, "w"))
before = os.path.getmtime("cache/MMV_NEGATIVE.json")
gnps.download_library("MMV_NEGATIVE", "cache")
if os.path.getmtime("cache/MMV_NEGATIVE.json") == before:
    raise SystemExit("FAIL a cached copy older than the upstream export was reused")
json.dump([], open(sc, "w"))                                 # a malformed sidecar: refetch, no crash
if len(gnps.download_library("MMV_NEGATIVE", "cache")) != L["MMV_NEGATIVE"] or not isinstance(json.load(open(sc)), dict):
    raise SystemExit("FAIL a malformed sidecar did not lead to a fresh download")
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
bools = json.load(open("cache/MMV_NEGATIVE.json")); bools[0]["peaks"] = [[True, False]]
json.dump(bools, open("bools.json", "w"))
try:
    gnps._check_export("bools.json", "MMV_NEGATIVE", L["MMV_NEGATIVE"])
    raise SystemExit("FAIL boolean peak values were accepted")
except gnps.GNPSError:
    pass
print("ok   MMV_NEGATIVE:", len(ids), "spectra, matching the library list; stale, damaged, short, mixed,",
      "truncated or boolean-peak copies are refused")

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
MSV = "mzspec:MSV000082796:KP_108_Positive:scan:1974"   # no library record behind it: the resolver alone
usi_good = json.loads(real(gnps.USI + "?usi1=mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547")[1])
def usi_stub(obj):                       # the resolver answers obj; the library record stays real
    body = json.dumps(obj).encode()
    gnps._get = lambda url, **k: (200, body) if url.startswith(gnps.USI) else real(url, **k)
def shifted():                           # one float32 step is enough to be a different value
    d = json.loads(json.dumps(usi_good)); d["peaks"][5][0] = d["peaks"][5][0] + 0.0001; usi_stub(d)
def no_record():                         # the resolver answers; the library says not found
    body = json.dumps(usi_good).encode()
    gnps._get = lambda url, **k: (200, body) if url.startswith(gnps.USI) else \
        (404, json.dumps({"SpectrumID": "CCMSLIB00000001547", "error": "not found"}).encode())
def other_prec():
    d = json.loads(json.dumps(usi_good)); d["precursor_mz"] = 123.0; usi_stub(d)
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
    ("USI n_peaks mismatch", lambda: stub(200, {"n_peaks": 3, "peaks": [[100.0, 1.0]], "precursor_mz": 200.0}), lambda: gnps.usi_peaks(MSV)),
    ("USI HTTP 500 with a valid body", lambda: stub(500, {"n_peaks": 1, "peaks": [[100.0, 1.0]], "precursor_mz": 200.0}), lambda: gnps.usi_peaks(MSV)),
    ("USI 404 with another message", lambda: stub(404, {"error": {"code": 404, "message": "resolver route retired"}}), lambda: gnps.usi_peaks("mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547")),
    ("USI 400 for a well-formed USI", lambda: stub(400, {"error": {"code": 400, "message": "backend configuration invalid"}}), lambda: gnps.usi_peaks("mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547")),
    ("USI shifted peaks", lambda: shifted(), lambda: gnps.usi_peaks("mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547")),
    ("USI spectrum but no library record", lambda: no_record(), lambda: gnps.usi_peaks("mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547")),
    ("USI other precursor", lambda: other_prec(), lambda: gnps.usi_peaks("mzspec:GNPS:GNPS-LIBRARY:accession:CCMSLIB00000001547")),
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
ok   CCMSLIB00000001547: identity, precursor and 218 peaks agree with the USI resolver; a wrong-library USI is refused; the MassIVE USI resolves
ok   licence: GNPS-LIBRARY is CC0; MASSBANK (import), GNPS-DRUG-ANALOG (propagated) and unlisted libraries are excluded, each with its reason; a spectrum's own licence overrides
ok   unknown accession and USI are NotFound; malformed ones are refused
ok   MMV_NEGATIVE: 47 spectra, matching the library list; stale, damaged, short, mixed, truncated or boolean-peak copies are refused
ok   19 malformed or failing answers raise GNPSError
all checks passed
```

The checks fail if the helper is broken: 27 guards were each removed in turn and the block failed
for every one of them (2026-12-14). The parse check in `_json` was left out of that count: removing
it only changes the error message, because the shape checks behind it still raise `GNPSError`. They don't assert library or spectrum counts that
change between releases, only the identities, the licence classes and the internal agreements.

## Sources

- GNPS2 Library Knowledgebase: https://library.gnps2.org/ (libraries https://library.gnps2.org/libraries)
- USI resolver: https://metabolomics-usi.gnps2.org/
- Library licence statement: https://ccms-ucsd.github.io/GNPSDocumentation/downloadlibraries/
- Library-type list: https://external.gnps2.org/gnpslibrary.json
- Wang M, et al. Sharing and community curation of mass spectrometry data with Global Natural
  Products Social Molecular Networking. Nat Biotechnol 2016;34:828–837. doi:10.1038/nbt.3597 (PMID 27504778)
