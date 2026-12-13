---
name: massbank
description: Fetch open reference MS/MS spectra from MassBank — records by accession or InChIKey via the MassBank3 API, the native record format and whole releases — reading each record's own CC licence and filtering to commercial-use ones
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, mass-spectrometry, metabolomics, spectral-library, cheminformatics]
covers: [massbank, massbank europe, massbank3, reference spectra, spectral library, ms/ms, ms2, tandem mass spectrometry, metabolite annotation, inchikey, splash, msp, record format, creative commons, per-record licence, commercial use, deprecated record]
papers: [PMID:20623627]
access: [open]
datasets: [https://massbank.eu/MassBank-api/metadata, https://massbank.eu/MassBank-api/records/count, https://massbank.eu/MassBank-api/records/MSBNK-RIKEN-PR100001, 'https://massbank.eu/MassBank-api/records/search?inchi_key=NILQLFBWTXNUOE-UHFFFAOYSA-N', https://raw.githubusercontent.com/MassBank/MassBank-data/2026.11/RIKEN/MSBNK-RIKEN-PR100001.txt, https://raw.githubusercontent.com/MassBank/MassBank-data/2026.11/AAFC/MSBNK-AAFC-AC000001.txt, https://raw.githubusercontent.com/MassBank/MassBank-data/2026.11/BAFG/MSBNK-BAFG-CSL2311092027.txt, https://github.com/MassBank/MassBank-data/archive/refs/tags/2026.11.tar.gz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-13
  against: MassBank3 API v2026.12.1 serving data release 2026.11 (massbank.eu) / MassBank-data release tag 2026.11 / MassBank Record Format 2.6.0 / Python 3.14.6 standard library / macOS
  executed: 5
  unverified: 0
---
# MassBank — open reference mass spectra

MassBank is a public library of reference mass spectra, mostly MS/MS of authentic standards,
contributed by more than sixty labs and vendors and curated as plain-text records in the
[MassBank-data](https://github.com/MassBank/MassBank-data) repository. Each record is one
spectrum with its compound (names, formula, SMILES, InChI, InChIKey and database links), how it
was measured (instrument, MS level, ion mode, collision energy, chromatography) and its peak
list. Release 2026.11 holds 144,692 live records (140,372 unique spectra by SPLASH, 20,925
unique compounds by InChI) plus 255 deprecated ones.

**Every record carries its own licence, and they differ.** The data is free to obtain with no
account or key, but what you may do with a spectrum depends on that record's `LICENSE` line.
Read it per record, and filter before reuse. Details are under Terms of use.

What MassBank adds next to the neighbouring skills:
- `matchms` compares spectra; MassBank supplies curated, openly licensed reference spectra
  to compare against, with the acquisition metadata that decides whether a match is meaningful.
- `pyopenms` processes raw LC-MS runs; MassBank starts after that, at the reference spectrum.
- `metabolights` holds whole metabolomics studies; MassBank holds one spectrum per record.
- `chebi-rhea` and `pubchem` describe the compound; MassBank links to them through the
  record's InChIKey and its `CH$LINK` entries (e.g. `PUBCHEM CID:2901`, `CHEBI`, `KEGG`).
  Join on the InChIKey, never on compound names.

## Terms of use

The record format lets contributors choose among `CC0`, `CC BY`, `CC BY-SA`, `CC BY-NC` and
`CC BY-NC-SA` (MassBank Record Format 2.6.0, section 2.1.5); release 2026.11 also contains
149 records under `CC BY-NC-ND`, which the format does not list. Counted over the release's
144,692 live records on 2026-12-13:

| licence | records | commercial use |
|---|---|---|
| CC BY | 72,073 | yes |
| CC BY-NC-SA | 33,476 | no |
| CC BY-SA | 23,543 | yes; adapted records you redistribute stay CC BY-SA |
| CC BY-NC | 8,432 | no |
| CC0 | 7,019 | yes |
| CC BY-NC-ND | 149 | no; no adapted versions either |

So 102,635 of 144,692 live records (71%) allow commercial use. The helper below treats
`CC0`, `CC BY` and `CC BY-SA` as allowing it and raises on any licence string it doesn't
know, rather than guessing. Attribution (`AUTHORS`, the accession, the licence) is required
for every licence except CC0. The skill's own text is CC BY 4.0; that says nothing about the
spectra.

**The MSP exports drop the licence.** The release also ships `MassBank_NISTformat.msp` and
`MassBank_RIKENformat.msp`, which matchms and most search tools read directly. Neither carries a
licence per spectrum. If you use them, join their `DB#` accession to a licence table such as
the one built under Get the files.

## The record

- **Accession** `MSBNK-<contributor>-<id>`, e.g. `MSBNK-RIKEN-PR100001`. The record file is
  named after it, but sits in a folder that doesn't always match the contributor part
  (`MSBNK-AGILENT-*` is under `Agilent/`), so find files from a release, not by building
  paths.
- **Peaks** are m/z, absolute intensity and relative intensity scaled to 1–999.
- **SPLASH** (`PK$SPLASH`) is a hash of the spectrum; identical spectra share it.
- **Deprecated records** keep their file with a `DEPRECATED: <date> <reason>` line and are
  removed from the API. A record the API calls not-found may be deprecated, not mistyped.

**The API rounds m/z to single precision.** It returns 84.07929992675781 for a record that says
84.0793 (and 130.08270263671875 for 130.0827): those are the float32 values of the record's
numbers. Round to the record's own decimals, or read the record text, before quoting a mass.
The API's `date` fields also differ from the record's `DATE` line (2009 versus 2016 for
`MSBNK-RIKEN-PR100001`); quote the record's line.

## API or files

| need | route |
|---|---|
| a few records, or every spectrum of a structure | the MassBank3 API at `https://massbank.eu/MassBank-api` (no key; OpenAPI spec in the MassBank3 repository) |
| exact peak values, the full record as written | the record text from the MassBank-data release tag |
| everything, or a licence table for the MSP files | the release tag's archive (62 MB) |

API behaviour measured on 2026-12-13:
- `/records/{accession}` answers an unknown or deprecated accession with **HTTP 200** and the
  JSON string `"sql: no rows in result set"`, not a 404. The helper turns exactly that string
  into `NotFound`; any other unexpected answer raises `MassBankError`.
- `/records/search` returns `{"data": [{"accession": ...}, ...]}` with no paging (122,474 rows
  for `ms_type=MS2`), and a bare `{}` when nothing matches.
- An undocumented parameter (`inchikey`, `limit`) is refused with HTTP 400; the filter is
  `inchi_key`. A full InChIKey matches that structure only (18 records for D-glucose,
  `WQZGKKKJIJFFOK-GASJEMHNSA-N`); the first block alone matches every stereoisomer (79).
- `compound_name` is a name search and finds fewer records than the InChIKey (8 versus 19 for
  cycloleucine).

## Look up records

Write the helper once (Python standard library only):

```bash
cat > massbank.py <<'PYEOF'
"""Small client for MassBank: the MassBank3 API (massbank.eu) and the record text format."""
import http.client, json, socket, time, urllib.error, urllib.parse, urllib.request

API = "https://massbank.eu/MassBank-api"
UA = "heurekaskills-massbank/1.0 (+https://heurekaskills.com/massbank/)"
# Licences seen in records: the five the format allows (Record Format 2.6.0, 2.1.5)
# plus CC BY-NC-ND, which 149 records in release 2026.11 carry.
LICENCES = {"CC0", "CC BY", "CC BY-SA", "CC BY-NC", "CC BY-NC-SA", "CC BY-NC-ND"}
COMMERCIAL_OK = {"CC0", "CC BY", "CC BY-SA"}   # NC licences forbid commercial use
NOT_FOUND = "sql: no rows in result set"       # what /records/{acc} returns, with HTTP 200


class MassBankError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none'."""


class NotFound(MassBankError):
    """MassBank answered, in its documented way, that the accession does not exist."""


def _get(url, tries=4):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    for i in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            body = e.read()
            if e.code in (408, 429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 ** i)
                continue
            return e.code, body
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError) as e:
            if i < tries - 1:
                time.sleep(2 ** i)
                continue
            raise MassBankError(f"{url}: {e}") from e


def api(path, params=None):
    """GET an API path and return parsed JSON; any non-200 answer raises MassBankError."""
    url = API + path + ("?" + urllib.parse.urlencode(params) if params else "")
    status, body = _get(url)
    try:
        data = json.loads(body)
    except ValueError as e:
        raise MassBankError(f"{url}: HTTP {status}, body is not JSON") from e
    if status != 200:
        raise MassBankError(f"{url}: HTTP {status}: {data}")
    return data


def record(accession):
    """One record as JSON. Raises NotFound only on MassBank's documented not-found answer."""
    data = api("/records/" + urllib.parse.quote(accession, safe=""))
    if data == NOT_FOUND:
        raise NotFound(accession)
    if not isinstance(data, dict) or data.get("accession") != accession:
        raise MassBankError(f"{accession}: unexpected answer {str(data)[:120]!r}")
    peaks = (data.get("peak") or {}).get("peak", {}).get("values")
    if not isinstance(data.get("license"), str) or not isinstance(peaks, list):
        raise MassBankError(f"{accession}: record lacks a licence or a peak list")
    return data


def search(**filters):
    """Accessions matching documented filters (e.g. inchi_key=..., contributor=...)."""
    data = api("/records/search", filters)
    if data == {}:                      # how the API answers a search with no hits
        return []
    rows = data.get("data") if isinstance(data, dict) else None
    if not isinstance(rows, list) or not all(isinstance(r, dict) and isinstance(r.get("accession"), str) for r in rows):
        raise MassBankError(f"search {filters}: unexpected answer {str(data)[:120]!r}")
    return [r["accession"] for r in rows]


def licence_ok(licence, commercial=True):
    """True if the record's licence permits the intended use; an unknown licence raises."""
    if licence not in LICENCES:
        raise MassBankError(f"unknown licence {licence!r}")
    return licence in COMMERCIAL_OK if commercial else True


def inchikey(rec):
    """The InChIKey from a JSON record's compound links, or None if the record has none."""
    keys = [l["identifier"] for l in rec["compound"].get("link", []) if l.get("database") == "INCHIKEY"]
    return keys[0] if keys else None


def peaks(rec):
    """[(m/z, relative intensity 1-999)] from a JSON record."""
    return [(p["mz"], p["rel"]) for p in rec["peak"]["peak"]["values"]]


# ---- the record text format (MassBank Record Format 2.6.0) ---------------------------

MULTILINE = {"PK$PEAK", "PK$ANNOTATION"}


def parse_record(text):
    """Parse one record. Returns {tag: [values]}; PK$PEAK and PK$ANNOTATION become
    {'header': str, 'rows': [str]}. Raises MassBankError on anything off-spec."""
    lines = text.replace("\r\n", "\n").split("\n")
    while lines and lines[-1] == "":
        lines.pop()
    if not lines or lines[-1] != "//":
        raise MassBankError("record does not end with '//'")
    out, current = {}, None
    for n, line in enumerate(lines[:-1], 1):
        if line.startswith("  "):                       # continuation of a multi-line tag
            if current is None:
                raise MassBankError(f"line {n}: indented line outside a multi-line tag")
            if line.startswith("    ") and current["rows"]:   # 2nd+ line of an annotation block
                current["rows"][-1] += " " + line.strip()
            else:
                current["rows"].append(line.strip())
            continue
        tag, sep, value = line.partition(": ")
        if not sep and line.endswith(":"):              # 'TAG:' with nothing after it
            tag, value = line[:-1], ""
        elif not sep:
            raise MassBankError(f"line {n}: not 'TAG: value': {line!r}")
        if tag in MULTILINE:
            current = {"header": value, "rows": []}
            out[tag] = current
        else:
            current = None
            out.setdefault(tag, []).append(value)
    if "ACCESSION" not in out or len(out["ACCESSION"]) != 1:
        raise MassBankError("record has no single ACCESSION")
    if "DEPRECATED" not in out:
        npk = int(out["PK$NUM_PEAK"][0])
        got = len(out.get("PK$PEAK", {"rows": []})["rows"])
        if npk != got:
            raise MassBankError(f"{out['ACCESSION'][0]}: PK$NUM_PEAK {npk} but {got} peak rows")
    return out


def subtags(values):
    """Split 'SUBTAG value' entries (AC$..., MS$..., CH$LINK, SP$LINK) into (subtag, value)."""
    return [tuple(v.split(" ", 1)) if " " in v else (v, "") for v in values]


def text_peaks(rec):
    """[(m/z, intensity, relative intensity)] from a parsed text record."""
    return [tuple(float(x) for x in row.split()) for row in rec["PK$PEAK"]["rows"]]
PYEOF
python3 -c "import massbank; print('massbank.py ready')"
```

One record, then every spectrum of a structure, split by licence:

```python
import collections
import massbank as mb

meta = mb.api("/metadata")
print("MassBank release", meta["version"], "|", meta["spectra_count"], "unique spectra |",
      meta["compound_count"], "unique compounds | records", mb.api("/records/count"))

rec = mb.record("MSBNK-RIKEN-PR100001")
ms = dict((s["subtag"], s["value"]) for s in rec["acquisition"]["mass_spectrometry"]["subtags"])
print(rec["accession"], "|", rec["title"])
print("  licence", rec["license"], "| InChIKey", mb.inchikey(rec),
      "| precursor", {s["subtag"]: s["value"] for s in rec["mass_spectrometry"]["focused_ion"]})
print("  peaks (m/z, rel. 1-999):", [(round(mz, 4), rel) for mz, rel in mb.peaks(rec)])

# Every spectrum of one structure: search on the full InChIKey, then keep exact matches.
key = "NILQLFBWTXNUOE-UHFFFAOYSA-N"            # cycloleucine
recs = [mb.record(a) for a in mb.search(inchi_key=key)]
recs = [r for r in recs if mb.inchikey(r) == key]
by_licence = collections.Counter(r["license"] for r in recs)
usable = [r for r in recs if mb.licence_ok(r["license"], commercial=True)]
print(len(recs), "spectra for", key, dict(by_licence))
print(len(usable), "usable commercially:", sorted(r["accession"] for r in usable)[:5], "...")
print("first block only:", len(mb.search(inchi_key=key.split("-")[0])), "records (stereoisomers included)")

try:
    mb.record("MSBNK-BAFG-CSL2311092027")       # deprecated in 2026.05
except mb.NotFound as e:
    print("not served by the API:", e)
```

```text
MassBank release 2026.11 | 140372 unique spectra | 20925 unique compounds | records 144692
MSBNK-RIKEN-PR100001 | 1-Amino-1-cyclopentanecarboxylic acid; LC-ESI-QTOF; MS2; CE:Ramp 5-60 V; [M+H]+
  licence CC BY-SA | InChIKey NILQLFBWTXNUOE-UHFFFAOYSA-N | precursor {'PRECURSOR_M/Z': '130.1', 'PRECURSOR_TYPE': '[M+H]+'}
  peaks (m/z, rel. 1-999): [(84.0793, 94), (130.0827, 999)]
19 spectra for NILQLFBWTXNUOE-UHFFFAOYSA-N {'CC BY-NC-SA': 10, 'CC BY-SA': 3, 'CC BY-NC': 6}
3 usable commercially: ['MSBNK-RIKEN-PR010081', 'MSBNK-RIKEN-PR100001', 'MSBNK-RIKEN-PR100002'] ...
first block only: 19 records (stereoisomers included)
not served by the API: MSBNK-BAFG-CSL2311092027
```

Of the 19 cycloleucine spectra only 3 may be used commercially. Searching first and filtering on
the licence afterwards is the point of the helper's `licence_ok`.

## Read the record format

The record text is the source the API is built from. Lines are `TAG: value` (or
`TAG: SUBTAG value` for `CH$LINK`, `AC$...`, `MS$...`, `SP$LINK`); `PK$PEAK` and
`PK$ANNOTATION` run over the following lines indented by two spaces; the record ends with
`//`. `parse_record` follows that grammar and raises on anything else, including a
`PK$NUM_PEAK` that disagrees with the peak rows. All 144,947 files in release 2026.11 parse.

```python
import urllib.request
import massbank as mb

TAG = "2026.11"                                 # a MassBank-data release tag
RAW = f"https://raw.githubusercontent.com/MassBank/MassBank-data/{TAG}"
for path in ["RIKEN/MSBNK-RIKEN-PR100001.txt",            # plain record
             "AAFC/MSBNK-AAFC-AC000001.txt",              # with PK$ANNOTATION
             "BAFG/MSBNK-BAFG-CSL2311092027.txt"]:        # deprecated
    with urllib.request.urlopen(f"{RAW}/{path}", timeout=60) as r:
        rec = mb.parse_record(r.read().decode("utf-8"))
    acc = rec["ACCESSION"][0]
    if acc + ".txt" != path.rsplit("/", 1)[1]:
        raise mb.MassBankError(f"{path} holds {acc}")
    if "DEPRECATED" in rec:
        print(acc, "DEPRECATED:", rec["DEPRECATED"][0])
        continue
    links = dict(mb.subtags(rec["CH$LINK"]))
    ms = dict(mb.subtags(rec["AC$MASS_SPECTROMETRY"]))
    print(acc, "|", rec["LICENSE"][0], "|", rec["DATE"][0], "|", links.get("INCHIKEY"),
          "|", ms["MS_TYPE"], ms["ION_MODE"])
    print("  peaks (m/z, int., rel.):", mb.text_peaks(rec)[:3])
    if "PK$ANNOTATION" in rec:
        a = rec["PK$ANNOTATION"]
        print("  annotation columns:", a["header"], "| first row:", a["rows"][0])
```

```text
MSBNK-RIKEN-PR100001 | CC BY-SA | 2016.01.19 (Created 2009.09.10, modified 2011.05.06) | NILQLFBWTXNUOE-UHFFFAOYSA-N | MS2 POSITIVE
  peaks (m/z, int., rel.): [(84.0793, 191.6, 94.0), (130.0827, 2038.0, 999.0)]
MSBNK-AAFC-AC000001 | CC BY-SA | 2017.07.07 | KWILGNNWGSNMPA-UHFFFAOYSA-N | MS2 POSITIVE
  peaks (m/z, int., rel.): [(133.0648, 21905.33203125, 225.0), (151.0754, 9239.8974609375, 94.0), (155.9743, 10980.8896484375, 112.0)]
  annotation columns: m/z tentative_formula mass_error(ppm) | first row: 133.0643 C9H9O1+ -3.74
MSBNK-BAFG-CSL2311092027 DEPRECATED: 2026-05-29 Duplicate record
```

`PK$ANNOTATION`'s columns are whatever the contributor's header line says; read them from
`header`, never assume an order.

## Get the files

The release tag's archive holds every record file. This block downloads it (to `.part`,
renamed when complete), parses every record, and writes a table of accession, licence,
InChIKey, MS level and deprecation. GitHub publishes no checksum for tag archives, so the checks
are structural: every record must parse to spec and match its file name, and when the API
serves the same release, the number of live records must equal the API's count. A cached
archive that fails to read is downloaded again.

```python
import csv, os, tarfile, urllib.request, zlib
import massbank as mb

TAG = "2026.11"
URL = f"https://github.com/MassBank/MassBank-data/archive/refs/tags/{TAG}.tar.gz"
TAR, TSV = f"massbank-data-{TAG}.tar.gz", f"massbank-{TAG}-records.tsv"


def download():
    req = urllib.request.Request(URL, headers={"User-Agent": mb.UA})
    with urllib.request.urlopen(req, timeout=600) as r, open(TAR + ".part", "wb") as f:
        while chunk := r.read(1 << 20):
            f.write(chunk)


def scan():
    """Parse every record in the archive; any unreadable member or off-spec record raises."""
    rows = []
    with tarfile.open(TAR, "r:gz") as t:
        for m in t:
            name = m.name.rsplit("/", 1)[-1]
            if not (m.isfile() and name.startswith("MSBNK-") and name.endswith(".txt")):
                continue
            rec = mb.parse_record(t.extractfile(m).read().decode("utf-8"))
            acc = rec["ACCESSION"][0]
            if acc + ".txt" != name:
                raise mb.MassBankError(f"{m.name} holds {acc}")
            if "DEPRECATED" in rec:
                rows.append([acc, "", "", "", rec["DEPRECATED"][0]])
                continue
            links = dict(mb.subtags(rec.get("CH$LINK", [])))
            ms = dict(mb.subtags(rec["AC$MASS_SPECTROMETRY"]))
            lic = rec["LICENSE"][0]
            mb.licence_ok(lic)                 # raises on a licence this page does not know
            rows.append([acc, lic, links.get("INCHIKEY", ""), ms.get("MS_TYPE", ""), ""])
    return rows


if not os.path.exists(TAR):
    download()
    os.replace(TAR + ".part", TAR)
try:
    rows = scan()
except (tarfile.TarError, EOFError, zlib.error, mb.MassBankError, UnicodeDecodeError) as e:
    print("cached archive unreadable, downloading again:", e)
    download()
    os.replace(TAR + ".part", TAR)
    rows = scan()

live = [r for r in rows if not r[4]]
meta = mb.api("/metadata")
if meta["version"] == TAG and len(live) != int(mb.api("/records/count")):
    raise mb.MassBankError(f"{len(live)} records in the archive, API serves {mb.api('/records/count')}")
with open(TSV + ".part", "w", newline="") as f:
    w = csv.writer(f, delimiter="\t")
    w.writerow(["accession", "licence", "inchikey", "ms_type", "deprecated"])
    w.writerows(rows)
os.replace(TSV + ".part", TSV)
ok = sum(mb.licence_ok(r[1]) for r in live)
print(f"{TSV}: {len(rows)} records, {len(rows) - len(live)} deprecated; "
      f"{ok} of {len(live)} live records carry a licence that allows commercial use")
print("API release", meta["version"], "| archive", TAG,
      "| counts compared" if meta["version"] == TAG else "| releases differ: counts not compared")
```

```text
massbank-2026.11-records.tsv: 144947 records, 255 deprecated; 102635 of 144692 live records carry a licence that allows commercial use
API release 2026.11 | archive 2026.11 | counts compared
```

The download took about four minutes on 2026-12-13; parsing takes seconds. For spectra in bulk
use the release's MSP files (143 MB and 174 MB; GitHub lists their SHA-256 digests under the
release's assets) and join each `DB#` to this table for its licence.

## Try it

**Data:** the live MassBank3 API and record files from MassBank-data release 2026.11: the
cycloleucine record `MSBNK-RIKEN-PR100001` (CC BY-SA), every spectrum with its InChIKey, an
annotated record (`MSBNK-AAFC-AC000001`), a deprecated one (`MSBNK-BAFG-CSL2311092027`) and an
accession never issued. No account is needed. **Run:** the block writes its own copy of the
helper in a fresh directory and checks it. **Expect:** `all checks passed`.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > massbank.py <<'PYEOF'
"""Small client for MassBank: the MassBank3 API (massbank.eu) and the record text format."""
import http.client, json, socket, time, urllib.error, urllib.parse, urllib.request

API = "https://massbank.eu/MassBank-api"
UA = "heurekaskills-massbank/1.0 (+https://heurekaskills.com/massbank/)"
# Licences seen in records: the five the format allows (Record Format 2.6.0, 2.1.5)
# plus CC BY-NC-ND, which 149 records in release 2026.11 carry.
LICENCES = {"CC0", "CC BY", "CC BY-SA", "CC BY-NC", "CC BY-NC-SA", "CC BY-NC-ND"}
COMMERCIAL_OK = {"CC0", "CC BY", "CC BY-SA"}   # NC licences forbid commercial use
NOT_FOUND = "sql: no rows in result set"       # what /records/{acc} returns, with HTTP 200


class MassBankError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none'."""


class NotFound(MassBankError):
    """MassBank answered, in its documented way, that the accession does not exist."""


def _get(url, tries=4):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    for i in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            body = e.read()
            if e.code in (408, 429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 ** i)
                continue
            return e.code, body
        except (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError) as e:
            if i < tries - 1:
                time.sleep(2 ** i)
                continue
            raise MassBankError(f"{url}: {e}") from e


def api(path, params=None):
    """GET an API path and return parsed JSON; any non-200 answer raises MassBankError."""
    url = API + path + ("?" + urllib.parse.urlencode(params) if params else "")
    status, body = _get(url)
    try:
        data = json.loads(body)
    except ValueError as e:
        raise MassBankError(f"{url}: HTTP {status}, body is not JSON") from e
    if status != 200:
        raise MassBankError(f"{url}: HTTP {status}: {data}")
    return data


def record(accession):
    """One record as JSON. Raises NotFound only on MassBank's documented not-found answer."""
    data = api("/records/" + urllib.parse.quote(accession, safe=""))
    if data == NOT_FOUND:
        raise NotFound(accession)
    if not isinstance(data, dict) or data.get("accession") != accession:
        raise MassBankError(f"{accession}: unexpected answer {str(data)[:120]!r}")
    peaks = (data.get("peak") or {}).get("peak", {}).get("values")
    if not isinstance(data.get("license"), str) or not isinstance(peaks, list):
        raise MassBankError(f"{accession}: record lacks a licence or a peak list")
    return data


def search(**filters):
    """Accessions matching documented filters (e.g. inchi_key=..., contributor=...)."""
    data = api("/records/search", filters)
    if data == {}:                      # how the API answers a search with no hits
        return []
    rows = data.get("data") if isinstance(data, dict) else None
    if not isinstance(rows, list) or not all(isinstance(r, dict) and isinstance(r.get("accession"), str) for r in rows):
        raise MassBankError(f"search {filters}: unexpected answer {str(data)[:120]!r}")
    return [r["accession"] for r in rows]


def licence_ok(licence, commercial=True):
    """True if the record's licence permits the intended use; an unknown licence raises."""
    if licence not in LICENCES:
        raise MassBankError(f"unknown licence {licence!r}")
    return licence in COMMERCIAL_OK if commercial else True


def inchikey(rec):
    """The InChIKey from a JSON record's compound links, or None if the record has none."""
    keys = [l["identifier"] for l in rec["compound"].get("link", []) if l.get("database") == "INCHIKEY"]
    return keys[0] if keys else None


def peaks(rec):
    """[(m/z, relative intensity 1-999)] from a JSON record."""
    return [(p["mz"], p["rel"]) for p in rec["peak"]["peak"]["values"]]


# ---- the record text format (MassBank Record Format 2.6.0) ---------------------------

MULTILINE = {"PK$PEAK", "PK$ANNOTATION"}


def parse_record(text):
    """Parse one record. Returns {tag: [values]}; PK$PEAK and PK$ANNOTATION become
    {'header': str, 'rows': [str]}. Raises MassBankError on anything off-spec."""
    lines = text.replace("\r\n", "\n").split("\n")
    while lines and lines[-1] == "":
        lines.pop()
    if not lines or lines[-1] != "//":
        raise MassBankError("record does not end with '//'")
    out, current = {}, None
    for n, line in enumerate(lines[:-1], 1):
        if line.startswith("  "):                       # continuation of a multi-line tag
            if current is None:
                raise MassBankError(f"line {n}: indented line outside a multi-line tag")
            if line.startswith("    ") and current["rows"]:   # 2nd+ line of an annotation block
                current["rows"][-1] += " " + line.strip()
            else:
                current["rows"].append(line.strip())
            continue
        tag, sep, value = line.partition(": ")
        if not sep and line.endswith(":"):              # 'TAG:' with nothing after it
            tag, value = line[:-1], ""
        elif not sep:
            raise MassBankError(f"line {n}: not 'TAG: value': {line!r}")
        if tag in MULTILINE:
            current = {"header": value, "rows": []}
            out[tag] = current
        else:
            current = None
            out.setdefault(tag, []).append(value)
    if "ACCESSION" not in out or len(out["ACCESSION"]) != 1:
        raise MassBankError("record has no single ACCESSION")
    if "DEPRECATED" not in out:
        npk = int(out["PK$NUM_PEAK"][0])
        got = len(out.get("PK$PEAK", {"rows": []})["rows"])
        if npk != got:
            raise MassBankError(f"{out['ACCESSION'][0]}: PK$NUM_PEAK {npk} but {got} peak rows")
    return out


def subtags(values):
    """Split 'SUBTAG value' entries (AC$..., MS$..., CH$LINK, SP$LINK) into (subtag, value)."""
    return [tuple(v.split(" ", 1)) if " " in v else (v, "") for v in values]


def text_peaks(rec):
    """[(m/z, intensity, relative intensity)] from a parsed text record."""
    return [tuple(float(x) for x in row.split()) for row in rec["PK$PEAK"]["rows"]]
PYEOF
python3 - <<'PYEOF'
import json, urllib.request
import massbank as mb

# 1. A known record, served by the API, with exact identity, licence, structure and peaks.
rec = mb.record("MSBNK-RIKEN-PR100001")
pk = mb.peaks(rec)
if rec["accession"] != "MSBNK-RIKEN-PR100001" or rec["license"] != "CC BY-SA":
    raise SystemExit("FAIL record identity or licence")
if mb.inchikey(rec) != "NILQLFBWTXNUOE-UHFFFAOYSA-N":
    raise SystemExit("FAIL record InChIKey")
if not any(round(mz, 4) == 130.0827 and rel == 999 for mz, rel in pk):
    raise SystemExit(f"FAIL base peak: {pk}")
print("ok   record MSBNK-RIKEN-PR100001: CC BY-SA, cycloleucine, base peak 130.0827")

# 2. Documented not-found answers: a never-issued accession and a deprecated one.
for acc in ("MSBNK-RIKEN-XX999999", "MSBNK-BAFG-CSL2311092027"):
    try:
        mb.record(acc)
        raise SystemExit(f"FAIL {acc} did not raise NotFound")
    except mb.NotFound:
        print("ok   NotFound:", acc)

# 3. Search by full InChIKey: every hit has that key, the known record is among them,
#    and the licence filter splits the set (cycloleucine has NC and non-NC spectra).
key = "NILQLFBWTXNUOE-UHFFFAOYSA-N"
hits = mb.search(inchi_key=key)
recs = [mb.record(a) for a in hits]
if "MSBNK-RIKEN-PR100001" not in hits or any(mb.inchikey(r) != key for r in recs):
    raise SystemExit("FAIL InChIKey search")
ok = [r for r in recs if mb.licence_ok(r["license"])]
nc = [r for r in recs if not mb.licence_ok(r["license"])]
if not ok or not nc or any("NC" in r["license"] for r in ok) or any("NC" not in r["license"] for r in nc):
    raise SystemExit("FAIL licence split")
print(f"ok   {len(hits)} spectra for {key}: {len(ok)} commercial-use, {len(nc)} non-commercial")

# 4. An empty search is [] ; an undocumented parameter is an error, never [].
if mb.search(inchi_key="AAAAAAAAAAAAAA-UHFFFAOYSA-N") != []:
    raise SystemExit("FAIL empty search")
try:
    mb.search(inchikey=key)
    raise SystemExit("FAIL bad parameter returned a result")
except mb.MassBankError as e:
    if isinstance(e, mb.NotFound) or "400" not in str(e):
        raise SystemExit(f"FAIL bad parameter: {e}")
print("ok   empty search is [], undocumented parameter raises")

# 5. Malformed answers raise MassBankError, never read as a result or as not found.
real_get = mb._get
for path, body, want in [
        ("/records/", b'{"accession": "MSBNK-OTHER-XX000001", "license": "CC BY", "peak": {"peak": {"values": []}}}', "other accession"),
        ("/records/", b'"some other error"', "unexpected string"),
        ("/records/", b"<html>busy</html>", "not JSON"),
        ("/records/search", b'{"data": [{}]}', "row without accession"),
        ("/records/search", b'{"items": []}', "missing data")]:
    mb._get = lambda url, tries=4, b=body: (200, b)
    try:
        mb.record("MSBNK-RIKEN-PR100001") if path == "/records/" else mb.search(inchi_key=key)
        raise SystemExit(f"FAIL {want} accepted")
    except mb.NotFound:
        raise SystemExit(f"FAIL {want} read as not found")
    except mb.MassBankError:
        print("ok   malformed answer raises:", want)
mb._get = real_get
try:
    mb.licence_ok("CC BY-ND-XX")
    raise SystemExit("FAIL unknown licence accepted")
except mb.MassBankError:
    print("ok   unknown licence raises")

# 6. The record text format: the same record from the release tag parses to the same facts,
#    exact m/z included; a broken record raises.
RAW = "https://raw.githubusercontent.com/MassBank/MassBank-data/2026.11"
text = urllib.request.urlopen(f"{RAW}/RIKEN/MSBNK-RIKEN-PR100001.txt", timeout=60).read().decode()
t = mb.parse_record(text)
if (t["ACCESSION"] != ["MSBNK-RIKEN-PR100001"] or t["LICENSE"] != ["CC BY-SA"]
        or dict(mb.subtags(t["CH$LINK"])).get("INCHIKEY") != key
        or dict(mb.subtags(t["AC$MASS_SPECTROMETRY"])).get("MS_TYPE") != "MS2"
        or mb.text_peaks(t) != [(84.0793, 191.6, 94.0), (130.0827, 2038.0, 999.0)]):
    raise SystemExit("FAIL text record")
ann = mb.parse_record(urllib.request.urlopen(f"{RAW}/AAFC/MSBNK-AAFC-AC000001.txt", timeout=60).read().decode())
if ann["PK$ANNOTATION"]["header"] != "m/z tentative_formula mass_error(ppm)" or ann["PK$ANNOTATION"]["rows"][0] != "133.0643 C9H9O1+ -3.74":
    raise SystemExit("FAIL annotation block")
dep = mb.parse_record(urllib.request.urlopen(f"{RAW}/BAFG/MSBNK-BAFG-CSL2311092027.txt", timeout=60).read().decode())
if not dep.get("DEPRECATED", [""])[0].startswith("2026-05-29"):
    raise SystemExit("FAIL deprecated record")
for broken, why in [(text.replace("  84.0793 191.6 94\n", ""), "peak row dropped"),
                    (text.replace("//", ""), "no terminator"),
                    (text.replace("LICENSE: CC BY-SA", "LICENSE CC BY-SA"), "malformed tag line")]:
    try:
        mb.parse_record(broken)
        raise SystemExit(f"FAIL {why} accepted")
    except mb.MassBankError:
        print("ok   broken record raises:", why)
print("ok   text records: plain, annotated and deprecated parse to the expected facts")
print("all checks passed")
PYEOF
```

The checks: the record comes back with the requested accession, its licence, its InChIKey and a
base peak at 130.0827 with relative intensity 999; the never-issued and the deprecated accessions
raise `NotFound`; every InChIKey hit has that exact key and the licence filter separates the NC
spectra from the rest; an empty search is `[]` while an undocumented parameter raises; five
malformed answers (another accession, an unexpected string, an HTML page, a search row without
an accession, a search without `data`) and an unknown licence raise `MassBankError`, never a
result or `NotFound`; the same record read from its text file gives the same licence, key and
exact peaks, the annotation block and the deprecation line parse, and a record with a dropped
peak row, no terminator or a malformed tag line raises. Each check was confirmed to fail when
the helper was deliberately broken in the corresponding way (twelve mutations, 2026-12-13).

## Sources

- MassBank Europe: https://massbank.eu/ — API https://massbank.eu/MassBank-api, specification
  https://github.com/MassBank/MassBank3/blob/main/api/openapi.yaml
- Records and releases: https://github.com/MassBank/MassBank-data (releases
  https://github.com/MassBank/MassBank-data/releases)
- MassBank Record Format 2.6.0:
  https://github.com/MassBank/MassBank-web/blob/main/Documentation/MassBankRecordFormat.md
- Horai H, et al. MassBank: a public repository for sharing mass spectral data for life
  sciences. J Mass Spectrom 2010;45:703–714. doi:10.1002/jms.1777 (PMID 20623627)
