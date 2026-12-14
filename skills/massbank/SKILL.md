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

So 102,635 of 144,692 live records (71%) allow commercial use. The helper treats `CC0`,
`CC BY` and `CC BY-SA` as allowing it. It raises on a licence string it doesn't know, and on a
record with more than one distinct `LICENSE` value, rather than picking one; the bulk table
marks such a record `conflict` (none in release 2026.11). The 255 deprecated records also
include 21 under `dl-de/by-2-0`, the German government data licence. Attribution (`AUTHORS`, the accession, the licence) is required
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
- **Peaks** are m/z, absolute intensity and relative intensity scaled to 0–999 (3,066 live
  records in release 2026.11 contain a peak with relative intensity 0).
- **SPLASH** (`PK$SPLASH`) is a hash of the spectrum; identical spectra share it.
- **Deprecated records** keep their file with a `DEPRECATED: <date> <reason>` line and are
  removed from the API. A record the API calls not-found may be deprecated, not mistyped.

**The API serves m/z as single-precision (float32) approximations.** It returns
84.07929992675781 for a record that says 84.0793 (130.08270263671875 for 130.0827). Rounding
back to the record's decimals does not always recover the published value:
`MSBNK-ACES_SU-AS000216` lists 259.93168, whose float32 value rounds to 259.93167 at five
decimals. When the mass matters, take it from the record text, which `text_peaks` returns
exactly as written.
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
# Licences seen in live records: the five the format allows (Record Format 2.6.0, 2.1.5)
# plus CC BY-NC-ND, which 149 records in release 2026.11 carry.
LICENCES = {"CC0", "CC BY", "CC BY-SA", "CC BY-NC", "CC BY-NC-SA", "CC BY-NC-ND"}
COMMERCIAL_OK = {"CC0", "CC BY", "CC BY-SA"}   # NC licences forbid commercial use
NOT_FOUND = "sql: no rows in result set"       # what /records/{acc} returns, with HTTP 200
RETRY = (408, 429, 500, 502, 503, 504)
NET_ERRORS = (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError)


class MassBankError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none'."""


class NotFound(MassBankError):
    """MassBank answered, in its documented way, that the accession does not exist."""


def _get(url, tries=4):
    """(HTTP status, body) for a GET; network failures and retryable statuses are retried."""
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    last = None
    for i in range(tries):
        try:
            try:
                with urllib.request.urlopen(req, timeout=120) as r:
                    return r.status, r.read()
            except urllib.error.HTTPError as e:
                status, body = e.code, e.read()   # reading the error body can fail too
            if status not in RETRY:
                return status, body
            last = f"HTTP {status}"
        except NET_ERRORS as e:
            last = e
        if i < tries - 1:
            time.sleep(2 ** i)
    raise MassBankError(f"{url}: {last}")


def api(path, params=None):
    """GET an API path and return parsed JSON; any non-200 answer raises MassBankError."""
    url = API + path + ("?" + urllib.parse.urlencode(params) if params else "")
    status, body = _get(url)
    if status != 200:
        raise MassBankError(f"{url}: HTTP {status}: {body[:200]!r}")
    try:
        return json.loads(body)
    except ValueError as e:
        raise MassBankError(f"{url}: HTTP 200 but the body is not JSON") from e


def record(accession):
    """One record as JSON. Raises NotFound only on MassBank's documented not-found answer."""
    data = api("/records/" + urllib.parse.quote(accession, safe=""))
    if data == NOT_FOUND:
        raise NotFound(accession)
    bad = lambda why: MassBankError(f"{accession}: {why}")
    if not isinstance(data, dict) or data.get("accession") != accession:
        raise bad(f"unexpected answer {str(data)[:120]!r}")
    if not isinstance(data.get("license"), str) or not isinstance(data.get("compound"), dict):
        raise bad("record lacks a licence or a compound")
    peak = data.get("peak")
    values = peak.get("peak", {}).get("values") if isinstance(peak, dict) and isinstance(peak.get("peak"), dict) else None
    if not isinstance(values, list) or not values or not all(
            isinstance(p, dict) and isinstance(p.get("mz"), (int, float)) and isinstance(p.get("rel"), (int, float))
            for p in values):
        raise bad("record has no well-formed peak list")
    links = data["compound"].get("link", [])
    if not isinstance(links, list) or not all(
            isinstance(l, dict) and isinstance(l.get("database"), str) and isinstance(l.get("identifier"), str)
            and l["identifier"].strip() for l in links):
        raise bad("record has a malformed compound link")
    return data


def search(**filters):
    """Accessions matching documented filters (e.g. inchi_key=..., contributor=...)."""
    data = api("/records/search", filters)
    if data == {}:                      # how the API answers a search with no hits
        return []
    rows = data.get("data") if isinstance(data, dict) else None
    if not isinstance(rows, list) or not rows or not all(
            isinstance(r, dict) and isinstance(r.get("accession"), str) and r["accession"].startswith("MSBNK-")
            for r in rows):
        raise MassBankError(f"search {filters}: unexpected answer {str(data)[:120]!r}")
    accs = [r["accession"] for r in rows]
    if len(set(accs)) != len(accs):
        raise MassBankError(f"search {filters}: duplicate accessions in the answer")
    return accs


def licence_ok(licences, commercial=True):
    """True if every licence given permits the intended use. Pass one licence string or a
    record's list of LICENSE values; conflicting or unknown licences raise."""
    licences = [licences] if isinstance(licences, str) else list(licences)
    if len(set(licences)) != 1:
        raise MassBankError(f"conflicting or missing licences {licences!r}")
    if licences[0] not in LICENCES:
        raise MassBankError(f"unknown licence {licences[0]!r}")
    return licences[0] in COMMERCIAL_OK if commercial else True


def inchikey(rec):
    """The InChIKey from a JSON record's compound links, or None if the record has none."""
    keys = {l["identifier"].strip() for l in rec["compound"].get("link", []) if l["database"] == "INCHIKEY"}
    if len(keys) > 1:
        raise MassBankError(f"{rec['accession']}: several InChIKeys {sorted(keys)}")
    return keys.pop() if keys else None


def precursor(rec):
    """{subtag: value} of a JSON record's focused ion (precursor m/z, type); {} for MS1 records."""
    return {s["subtag"]: s["value"] for s in (rec.get("mass_spectrometry") or {}).get("focused_ion") or []}


def peaks(rec):
    """[(m/z, relative intensity 0-999)] from a JSON record. The API serves m/z as float32
    values (84.0793 comes back as 84.07929992675781): use the record text for exact masses."""
    return [(p["mz"], p["rel"]) for p in rec["peak"]["peak"]["values"]]


# ---- the record text format (MassBank Record Format 2.6.0) ---------------------------

MULTILINE = {"PK$PEAK", "PK$ANNOTATION"}


def parse_record(text):
    """Parse one record into {tag: [values]}. PK$PEAK becomes {'header', 'rows': [(m/z,
    int., rel.)]}; PK$ANNOTATION becomes {'header', 'rows': [line], 'blocks': [[line, ...]]}
    (a block's 2nd+ lines are its 4-space continuations). Raises MassBankError off-spec."""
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
            row = line.strip()
            if line.startswith("    "):                 # 2nd+ line of an annotation block
                if current is not out.get("PK$ANNOTATION") or not current["blocks"]:
                    raise MassBankError(f"line {n}: 4-space line outside an annotation block")
                current["blocks"][-1].append(row)
            elif current is out.get("PK$ANNOTATION"):
                current["blocks"].append([row])
            current["rows"].append(row)
            continue
        tag, sep, value = line.partition(": ")
        if not sep and line.endswith(":"):              # 'TAG:' with nothing after it
            tag, value = line[:-1], ""
        elif not sep:
            raise MassBankError(f"line {n}: not 'TAG: value': {line!r}")
        if tag in MULTILINE:
            if tag in out:
                raise MassBankError(f"line {n}: second {tag}")
            current = {"header": value, "rows": []}
            if tag == "PK$ANNOTATION":
                current["blocks"] = []
            out[tag] = current
        else:
            current = None
            out.setdefault(tag, []).append(value)
    acc = out.get("ACCESSION", [])
    if len(acc) != 1:
        raise MassBankError("record has no single ACCESSION")
    if "PK$PEAK" in out:
        rows = []
        for row in out["PK$PEAK"]["rows"]:
            cells = row.split()
            try:
                if len(cells) != 3:
                    raise ValueError
                rows.append(tuple(float(c) for c in cells))
            except ValueError:
                raise MassBankError(f"{acc[0]}: peak row {row!r} is not three numbers") from None
        out["PK$PEAK"]["rows"] = rows
    if "DEPRECATED" not in out:
        try:
            npk = int(out["PK$NUM_PEAK"][0])
        except (KeyError, ValueError):
            raise MassBankError(f"{acc[0]}: missing or non-numeric PK$NUM_PEAK") from None
        got = len(out.get("PK$PEAK", {"rows": []})["rows"])
        if npk != got:
            raise MassBankError(f"{acc[0]}: PK$NUM_PEAK {npk} but {got} peak rows")
    return out


def subtags(values):
    """Split 'SUBTAG value' entries (AC$..., MS$..., CH$LINK, SP$LINK) into (subtag, value),
    trimming the padding some records put after the subtag."""
    return [(s, v.strip()) for s, _, v in (x.partition(" ") for x in values)]


def text_fields(rec, tag):
    """{subtag: value} for a subtag tag (CH$LINK, AC$MASS_SPECTROMETRY, ...); {} if absent."""
    return dict(subtags(rec.get(tag, [])))


def text_peaks(rec):
    """[(m/z, intensity, relative intensity)] from a parsed text record, exact as written."""
    return list(rec["PK$PEAK"]["rows"])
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
print(rec["accession"], "|", rec["title"])
print("  licence", rec["license"], "| InChIKey", mb.inchikey(rec) or "—",
      "| precursor", mb.precursor(rec) or "—")
print("  peaks (m/z as float32, rel. 0-999):", mb.peaks(rec))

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
  peaks (m/z as float32, rel. 0-999): [(84.07929992675781, 94), (130.08270263671875, 999)]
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
`PK$NUM_PEAK` that disagrees with the peak rows, a second `PK$PEAK` table, and a peak row
that isn't three numbers. `CH$LINK` and `AC$` values are trimmed (some records pad them, e.g.
`CH$LINK: KNAPSACK  C00001554`). In `PK$ANNOTATION` a block's first line is indented by two
spaces and any further lines by four; `rows` keeps every line, `blocks` keeps them grouped.
All 144,947 files in release 2026.11 parse.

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
    links = mb.text_fields(rec, "CH$LINK")
    ms = mb.text_fields(rec, "AC$MASS_SPECTROMETRY")
    print(acc, "|", rec["LICENSE"][0], "|", rec.get("DATE", ["—"])[0], "|", links.get("INCHIKEY", "—"),
          "|", ms.get("MS_TYPE", "—"), ms.get("ION_MODE", "—"))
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
commercial use, InChIKey, MS level and deprecation; deprecated records keep their licence,
key and MS level. GitHub publishes no checksum for tag archives, so the checks are
structural: the gzip stream is decompressed to the end (which checks its CRC and length),
every member must sit under the release's own folder, every record must parse to spec, match
its file name and appear once, and the archive must not be empty. The live count is compared
with the API's only when the API serves the same release; otherwise the block says the count
was not compared. Any failed check deletes the cached archive and downloads it once more; the
table is written to a temporary file and renamed.

```python
import csv, gzip, os, tarfile, urllib.request, zlib
import massbank as mb

TAG = "2026.11"
URL = f"https://github.com/MassBank/MassBank-data/archive/refs/tags/{TAG}.tar.gz"
TAR, TSV = f"massbank-data-{TAG}.tar.gz", f"massbank-{TAG}-records.tsv"
PREFIX = f"MassBank-data-{TAG}/"
CORRUPT = (tarfile.TarError, EOFError, zlib.error, gzip.BadGzipFile, OSError, UnicodeDecodeError, mb.MassBankError)


def download():
    req = urllib.request.Request(URL, headers={"User-Agent": mb.UA})
    with urllib.request.urlopen(req, timeout=600) as r, open(TAR + ".part", "wb") as f:
        while chunk := r.read(1 << 20):
            f.write(chunk)
    os.replace(TAR + ".part", TAR)


def scan():
    """Every record in the archive as a TSV row. Raises on any sign of a bad archive."""
    with gzip.open(TAR, "rb") as g:             # decompress to EOF: checks gzip CRC and length
        while g.read(1 << 24):
            pass
    rows, seen = [], set()
    with tarfile.open(TAR, "r:gz") as t:
        for m in t:
            if not (m.name + "/").startswith(PREFIX):
                raise mb.MassBankError(f"{m.name} is not under {PREFIX}")
            name = m.name.rsplit("/", 1)[-1]
            if not (m.isfile() and name.startswith("MSBNK-") and name.endswith(".txt")):
                continue
            rec = mb.parse_record(t.extractfile(m).read().decode("utf-8"))
            acc = rec["ACCESSION"][0]
            if acc + ".txt" != name or acc in seen:
                raise mb.MassBankError(f"{m.name}: accession {acc} misnamed or repeated")
            seen.add(acc)
            lic = rec.get("LICENSE", [])
            dep = rec.get("DEPRECATED", [""])[0]
            if dep:
                use = ""                       # deprecated: keep the facts, judge nothing
            else:
                try:
                    use = "yes" if mb.licence_ok(lic) else "no"
                except mb.MassBankError:
                    use = "conflict"           # several or unknown licences: never usable
            links = dict(mb.subtags(rec.get("CH$LINK", [])))
            ms = dict(mb.subtags(rec.get("AC$MASS_SPECTROMETRY", [])))
            rows.append([acc, "; ".join(dict.fromkeys(lic)), use, links.get("INCHIKEY", ""),
                         ms.get("MS_TYPE", ""), dep])
    if not rows:
        raise mb.MassBankError("archive holds no records")
    return rows


rows = None
for attempt in (1, 2):
    try:
        if not os.path.exists(TAR):
            download()
        rows = scan()
        live = [r for r in rows if not r[5]]
        meta = mb.api("/metadata")
        compared = meta["version"] == TAG
        if compared and len(live) != int(mb.api("/records/count")):
            raise mb.MassBankError(f"{len(live)} live records in the archive, API serves "
                                   f"{mb.api('/records/count')} for the same release")
        break
    except CORRUPT as e:
        if attempt == 2:
            raise
        print("archive failed its checks, downloading again:", e)
        if os.path.exists(TAR):
            os.remove(TAR)

with open(TSV + ".part", "w", newline="") as f:
    w = csv.writer(f, delimiter="\t", lineterminator="\n")
    w.writerow(["accession", "licence", "commercial_use", "inchikey", "ms_type", "deprecated"])
    w.writerows(rows)
os.replace(TSV + ".part", TSV)
use = [r[2] for r in live]
print(f"{TSV}: {len(rows)} records ({len(rows) - len(live)} deprecated); live: "
      f"{use.count('yes')} commercial use, {use.count('no')} not, {use.count('conflict')} conflicting")
print("API release", meta["version"], "| archive", TAG,
      "| live count matches the API" if compared else "| releases differ: count NOT compared")
```

```text
massbank-2026.11-records.tsv: 144947 records (255 deprecated); live: 102635 commercial use, 42057 not, 0 conflicting
API release 2026.11 | archive 2026.11 | live count matches the API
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
# Licences seen in live records: the five the format allows (Record Format 2.6.0, 2.1.5)
# plus CC BY-NC-ND, which 149 records in release 2026.11 carry.
LICENCES = {"CC0", "CC BY", "CC BY-SA", "CC BY-NC", "CC BY-NC-SA", "CC BY-NC-ND"}
COMMERCIAL_OK = {"CC0", "CC BY", "CC BY-SA"}   # NC licences forbid commercial use
NOT_FOUND = "sql: no rows in result set"       # what /records/{acc} returns, with HTTP 200
RETRY = (408, 429, 500, 502, 503, 504)
NET_ERRORS = (urllib.error.URLError, socket.timeout, http.client.HTTPException, OSError)


class MassBankError(Exception):
    """The request failed or the answer was not the documented shape. Never means 'none'."""


class NotFound(MassBankError):
    """MassBank answered, in its documented way, that the accession does not exist."""


def _get(url, tries=4):
    """(HTTP status, body) for a GET; network failures and retryable statuses are retried."""
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    last = None
    for i in range(tries):
        try:
            try:
                with urllib.request.urlopen(req, timeout=120) as r:
                    return r.status, r.read()
            except urllib.error.HTTPError as e:
                status, body = e.code, e.read()   # reading the error body can fail too
            if status not in RETRY:
                return status, body
            last = f"HTTP {status}"
        except NET_ERRORS as e:
            last = e
        if i < tries - 1:
            time.sleep(2 ** i)
    raise MassBankError(f"{url}: {last}")


def api(path, params=None):
    """GET an API path and return parsed JSON; any non-200 answer raises MassBankError."""
    url = API + path + ("?" + urllib.parse.urlencode(params) if params else "")
    status, body = _get(url)
    if status != 200:
        raise MassBankError(f"{url}: HTTP {status}: {body[:200]!r}")
    try:
        return json.loads(body)
    except ValueError as e:
        raise MassBankError(f"{url}: HTTP 200 but the body is not JSON") from e


def record(accession):
    """One record as JSON. Raises NotFound only on MassBank's documented not-found answer."""
    data = api("/records/" + urllib.parse.quote(accession, safe=""))
    if data == NOT_FOUND:
        raise NotFound(accession)
    bad = lambda why: MassBankError(f"{accession}: {why}")
    if not isinstance(data, dict) or data.get("accession") != accession:
        raise bad(f"unexpected answer {str(data)[:120]!r}")
    if not isinstance(data.get("license"), str) or not isinstance(data.get("compound"), dict):
        raise bad("record lacks a licence or a compound")
    peak = data.get("peak")
    values = peak.get("peak", {}).get("values") if isinstance(peak, dict) and isinstance(peak.get("peak"), dict) else None
    if not isinstance(values, list) or not values or not all(
            isinstance(p, dict) and isinstance(p.get("mz"), (int, float)) and isinstance(p.get("rel"), (int, float))
            for p in values):
        raise bad("record has no well-formed peak list")
    links = data["compound"].get("link", [])
    if not isinstance(links, list) or not all(
            isinstance(l, dict) and isinstance(l.get("database"), str) and isinstance(l.get("identifier"), str)
            and l["identifier"].strip() for l in links):
        raise bad("record has a malformed compound link")
    return data


def search(**filters):
    """Accessions matching documented filters (e.g. inchi_key=..., contributor=...)."""
    data = api("/records/search", filters)
    if data == {}:                      # how the API answers a search with no hits
        return []
    rows = data.get("data") if isinstance(data, dict) else None
    if not isinstance(rows, list) or not rows or not all(
            isinstance(r, dict) and isinstance(r.get("accession"), str) and r["accession"].startswith("MSBNK-")
            for r in rows):
        raise MassBankError(f"search {filters}: unexpected answer {str(data)[:120]!r}")
    accs = [r["accession"] for r in rows]
    if len(set(accs)) != len(accs):
        raise MassBankError(f"search {filters}: duplicate accessions in the answer")
    return accs


def licence_ok(licences, commercial=True):
    """True if every licence given permits the intended use. Pass one licence string or a
    record's list of LICENSE values; conflicting or unknown licences raise."""
    licences = [licences] if isinstance(licences, str) else list(licences)
    if len(set(licences)) != 1:
        raise MassBankError(f"conflicting or missing licences {licences!r}")
    if licences[0] not in LICENCES:
        raise MassBankError(f"unknown licence {licences[0]!r}")
    return licences[0] in COMMERCIAL_OK if commercial else True


def inchikey(rec):
    """The InChIKey from a JSON record's compound links, or None if the record has none."""
    keys = {l["identifier"].strip() for l in rec["compound"].get("link", []) if l["database"] == "INCHIKEY"}
    if len(keys) > 1:
        raise MassBankError(f"{rec['accession']}: several InChIKeys {sorted(keys)}")
    return keys.pop() if keys else None


def precursor(rec):
    """{subtag: value} of a JSON record's focused ion (precursor m/z, type); {} for MS1 records."""
    return {s["subtag"]: s["value"] for s in (rec.get("mass_spectrometry") or {}).get("focused_ion") or []}


def peaks(rec):
    """[(m/z, relative intensity 0-999)] from a JSON record. The API serves m/z as float32
    values (84.0793 comes back as 84.07929992675781): use the record text for exact masses."""
    return [(p["mz"], p["rel"]) for p in rec["peak"]["peak"]["values"]]


# ---- the record text format (MassBank Record Format 2.6.0) ---------------------------

MULTILINE = {"PK$PEAK", "PK$ANNOTATION"}


def parse_record(text):
    """Parse one record into {tag: [values]}. PK$PEAK becomes {'header', 'rows': [(m/z,
    int., rel.)]}; PK$ANNOTATION becomes {'header', 'rows': [line], 'blocks': [[line, ...]]}
    (a block's 2nd+ lines are its 4-space continuations). Raises MassBankError off-spec."""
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
            row = line.strip()
            if line.startswith("    "):                 # 2nd+ line of an annotation block
                if current is not out.get("PK$ANNOTATION") or not current["blocks"]:
                    raise MassBankError(f"line {n}: 4-space line outside an annotation block")
                current["blocks"][-1].append(row)
            elif current is out.get("PK$ANNOTATION"):
                current["blocks"].append([row])
            current["rows"].append(row)
            continue
        tag, sep, value = line.partition(": ")
        if not sep and line.endswith(":"):              # 'TAG:' with nothing after it
            tag, value = line[:-1], ""
        elif not sep:
            raise MassBankError(f"line {n}: not 'TAG: value': {line!r}")
        if tag in MULTILINE:
            if tag in out:
                raise MassBankError(f"line {n}: second {tag}")
            current = {"header": value, "rows": []}
            if tag == "PK$ANNOTATION":
                current["blocks"] = []
            out[tag] = current
        else:
            current = None
            out.setdefault(tag, []).append(value)
    acc = out.get("ACCESSION", [])
    if len(acc) != 1:
        raise MassBankError("record has no single ACCESSION")
    if "PK$PEAK" in out:
        rows = []
        for row in out["PK$PEAK"]["rows"]:
            cells = row.split()
            try:
                if len(cells) != 3:
                    raise ValueError
                rows.append(tuple(float(c) for c in cells))
            except ValueError:
                raise MassBankError(f"{acc[0]}: peak row {row!r} is not three numbers") from None
        out["PK$PEAK"]["rows"] = rows
    if "DEPRECATED" not in out:
        try:
            npk = int(out["PK$NUM_PEAK"][0])
        except (KeyError, ValueError):
            raise MassBankError(f"{acc[0]}: missing or non-numeric PK$NUM_PEAK") from None
        got = len(out.get("PK$PEAK", {"rows": []})["rows"])
        if npk != got:
            raise MassBankError(f"{acc[0]}: PK$NUM_PEAK {npk} but {got} peak rows")
    return out


def subtags(values):
    """Split 'SUBTAG value' entries (AC$..., MS$..., CH$LINK, SP$LINK) into (subtag, value),
    trimming the padding some records put after the subtag."""
    return [(s, v.strip()) for s, _, v in (x.partition(" ") for x in values)]


def text_fields(rec, tag):
    """{subtag: value} for a subtag tag (CH$LINK, AC$MASS_SPECTROMETRY, ...); {} if absent."""
    return dict(subtags(rec.get(tag, [])))


def text_peaks(rec):
    """[(m/z, intensity, relative intensity)] from a parsed text record, exact as written."""
    return list(rec["PK$PEAK"]["rows"])
PYEOF
python3 - <<'PYEOF'
import struct, urllib.request
import massbank as mb

RAW = "https://raw.githubusercontent.com/MassBank/MassBank-data/2026.11"
KEY = "NILQLFBWTXNUOE-UHFFFAOYSA-N"                 # cycloleucine
f32 = lambda x: struct.unpack("f", struct.pack("f", x))[0]


def raw(path, want):
    """A record file from the release tag, parsed; its accession must be the one asked for."""
    text = urllib.request.urlopen(f"{RAW}/{path}", timeout=60).read().decode("utf-8")
    rec = mb.parse_record(text)
    if rec["ACCESSION"] != [want]:
        raise SystemExit(f"FAIL {path} holds {rec['ACCESSION']}")
    return text, rec


# 1. A known record: exact identity, licence, InChIKey, and the same spectrum as its record file.
rec = mb.record("MSBNK-RIKEN-PR100001")
text, t = raw("RIKEN/MSBNK-RIKEN-PR100001.txt", "MSBNK-RIKEN-PR100001")
if rec["accession"] != "MSBNK-RIKEN-PR100001" or rec["license"] != "CC BY-SA" or t["LICENSE"] != ["CC BY-SA"]:
    raise SystemExit("FAIL record identity or licence")
if mb.inchikey(rec) != KEY or dict(mb.subtags(t["CH$LINK"])).get("INCHIKEY") != KEY:
    raise SystemExit("FAIL record InChIKey")
api_pk, txt_pk = mb.peaks(rec), mb.text_peaks(t)
if txt_pk != [(84.0793, 191.6, 94.0), (130.0827, 2038.0, 999.0)]:
    raise SystemExit(f"FAIL record-file peaks {txt_pk}")
if len(api_pk) != len(txt_pk) or any(a[0] != f32(b[0]) or a[1] != b[2] for a, b in zip(api_pk, txt_pk)):
    raise SystemExit(f"FAIL API spectrum differs from the record file: {api_pk}")
print("ok   MSBNK-RIKEN-PR100001: CC BY-SA, cycloleucine; API peaks = float32 of the record's peaks")

# 2. Documented not-found answers: a never-issued accession and a deprecated one.
for acc in ("MSBNK-RIKEN-XX999999", "MSBNK-BAFG-CSL2311092027"):
    try:
        mb.record(acc)
        raise SystemExit(f"FAIL {acc} did not raise NotFound")
    except mb.NotFound:
        print("ok   NotFound:", acc)

# 3. Search by full InChIKey: unique hits, all with that key, the known record among them,
#    and the licence filter separates the NC spectra (cycloleucine has both kinds).
hits = mb.search(inchi_key=KEY)
recs = [mb.record(a) for a in hits]
if len(set(hits)) != len(hits) or "MSBNK-RIKEN-PR100001" not in hits or any(mb.inchikey(r) != KEY for r in recs):
    raise SystemExit("FAIL InChIKey search")
ok = [r for r in recs if mb.licence_ok(r["license"])]
nc = [r for r in recs if not mb.licence_ok(r["license"])]
if not ok or not nc or any("NC" in r["license"] for r in ok) or any("NC" not in r["license"] for r in nc):
    raise SystemExit("FAIL licence split")
print(f"ok   {len(hits)} spectra for {KEY}: {len(ok)} commercial-use, {len(nc)} non-commercial")

# 4. An empty search is []; an undocumented parameter is an HTTP 400 error, never [].
if mb.search(inchi_key="AAAAAAAAAAAAAA-UHFFFAOYSA-N") != []:
    raise SystemExit("FAIL empty search")
status, _ = mb._get(mb.API + "/records/search?inchikey=" + KEY)
if status != 400:
    raise SystemExit(f"FAIL undocumented parameter gave HTTP {status}")
try:
    mb.search(inchikey=KEY)
    raise SystemExit("FAIL bad parameter returned a result")
except mb.NotFound:
    raise SystemExit("FAIL bad parameter read as not found")
except mb.MassBankError:
    print("ok   empty search is [], undocumented parameter is HTTP 400 and raises")

# 5. Malformed answers and failing statuses raise MassBankError, never a result or NotFound.
real_get = mb._get
good = b'{"accession": "MSBNK-RIKEN-PR100001", "license": "CC BY", "compound": {"link": []}, '
cases = [
    ("rec", 200, b'{"accession": "MSBNK-OTHER-XX000001", "license": "CC BY", "compound": {}, "peak": {"peak": {"values": [{"mz": 1, "rel": 1}]}}}', "other accession"),
    ("rec", 200, b'"some other error"', "unexpected string"),
    ("rec", 200, b"<html>busy</html>", "not JSON"),
    ("rec", 200, good + b'"peak": null}', "null peak"),
    ("rec", 200, good + b'"peak": {"peak": {"values": [{}]}}}', "empty peak object"),
    ("rec", 200, good.replace(b'"link": []', b'"link": [{"database": "INCHIKEY", "identifier": null}]') + b'"peak": {"peak": {"values": [{"mz": 1, "rel": 1}]}}}', "null link id"),
    ("rec", 500, good + b'"peak": {"peak": {"values": [{"mz": 1, "rel": 1}]}}}', "HTTP 500 with a well-formed record"),
    ("rec", 404, b'"sql: no rows in result set"', "HTTP 404 with the not-found text"),
    ("search", 200, b'{"data": [{}]}', "row without accession"),
    ("search", 200, b'{"data": [{"accession": ""}]}', "empty accession"),
    ("search", 200, b'{"data": [{"accession": "MSBNK-A-1"}, {"accession": "MSBNK-A-1"}]}', "duplicate hits"),
    ("search", 200, b'{"items": []}', "missing data"),
]
for kind, status, body, why in cases:
    mb._get = lambda url, tries=4, s=status, b=body: (s, b)
    try:
        mb.record("MSBNK-RIKEN-PR100001") if kind == "rec" else mb.search(inchi_key=KEY)
        raise SystemExit(f"FAIL {why} accepted")
    except mb.NotFound:
        raise SystemExit(f"FAIL {why} read as not found")
    except mb.MassBankError:
        print("ok   raises:", why)
mb._get = real_get
for lic, why in [("CC BY-ND-XX", "unknown licence"), (["CC BY", "CC BY-NC"], "conflicting licences")]:
    try:
        mb.licence_ok(lic)
        raise SystemExit(f"FAIL {why} accepted")
    except mb.MassBankError:
        print("ok   raises:", why)

# 6. Record files: annotation blocks, a deprecated record, padded subtags, and broken records.
_, ann = raw("AAFC/MSBNK-AAFC-AC000001.txt", "MSBNK-AAFC-AC000001")
a = ann["PK$ANNOTATION"]
if a["header"] != "m/z tentative_formula mass_error(ppm)" or a["rows"][0] != "133.0643 C9H9O1+ -3.74" or len(a["blocks"]) != len(a["rows"]):
    raise SystemExit("FAIL annotation block")
_, dep = raw("BAFG/MSBNK-BAFG-CSL2311092027.txt", "MSBNK-BAFG-CSL2311092027")
if not dep.get("DEPRECATED", [""])[0].startswith("2026-05-29"):
    raise SystemExit("FAIL deprecated record")
cont = mb.parse_record(text.replace("PK$SPLASH", "PK$ANNOTATION: m/z formula\n  84.0793 C5H10N+\n    84.0793 C4H8N2+\nPK$SPLASH"))
if cont["PK$ANNOTATION"]["blocks"] != [["84.0793 C5H10N+", "84.0793 C4H8N2+"]] or len(cont["PK$ANNOTATION"]["rows"]) != 2:
    raise SystemExit("FAIL annotation continuation")
pad = mb.parse_record(text.replace("CH$LINK: KEGG C03969", "CH$LINK: KEGG  C03969"))
if dict(mb.subtags(pad["CH$LINK"]))["KEGG"] != "C03969":
    raise SystemExit("FAIL padded subtag")
for broken, why in [(text.replace("  84.0793 191.6 94\n", ""), "peak row dropped"),
                    (text.replace("//", ""), "no terminator"),
                    (text.replace("LICENSE: CC BY-SA", "LICENSE CC BY-SA"), "malformed tag line"),
                    (text.replace("  84.0793 191.6 94", "  84.0793 191.6"), "two-column peak row"),
                    (text.replace("  84.0793 191.6 94", "  84.0793 n/a 94"), "non-numeric peak"),
                    (text.replace("PK$NUM_PEAK: 2", "PK$NUM_PEAK: two"), "non-numeric peak count"),
                    (text.replace("//", "PK$PEAK: m/z int. rel.int.\n  1 1 1\n  2 2 2\n//"), "second peak table")]:
    try:
        mb.parse_record(broken)
        raise SystemExit(f"FAIL {why} accepted")
    except mb.MassBankError:
        print("ok   broken record raises:", why)
# 7. Optional metadata is optional: an MS1 API record has no focused ion, and a native record
#    without CH$LINK still parses; the example code paths print "—" rather than failing.
ms1 = dict(rec); ms1.pop("mass_spectrometry", None)
if mb.precursor(ms1) != {} or mb.precursor(rec) != {"PRECURSOR_M/Z": "130.1", "PRECURSOR_TYPE": "[M+H]+"}:
    raise SystemExit("FAIL precursor on a record without a focused ion")
nolink = mb.parse_record("\n".join(l for l in text.split("\n") if not l.startswith("CH$LINK")))
if mb.text_fields(nolink, "CH$LINK").get("INCHIKEY", "—") != "—" or mb.text_fields(t, "CH$LINK").get("INCHIKEY") != KEY:
    raise SystemExit("FAIL record without CH$LINK")
print("ok   optional metadata: MS1 record without a focused ion, record without CH$LINK")
print("ok   record files: annotated, deprecated, continuation and padded subtags parse as expected")
print("all checks passed")
PYEOF
```

The checks: the record comes back with the requested accession, licence and InChIKey, and its
API peaks are exactly the float32 values of its record file's peaks (same count, same order,
same relative intensities); the never-issued and the deprecated accessions raise `NotFound`;
InChIKey hits are unique, all carry that key, and the licence filter separates the NC spectra;
an empty search is `[]`, while an undocumented parameter is answered with HTTP 400 and raises;
twelve malformed answers or failing statuses and two bad licence inputs (unknown, conflicting)
raise `MassBankError`, never a result or `NotFound`; the record files come back with the
accessions asked for, the annotation block, an annotation continuation, a padded subtag and
the deprecation line parse as expected, and seven kinds of broken record raise; an MS1 record
with no focused ion and a record file with no `CH$LINK` give empty fields rather than an error. Each check was
confirmed to fail when the helper was deliberately broken in the corresponding way (twenty
mutations, 2026-12-13).

## Sources

- MassBank Europe: https://massbank.eu/ — API https://massbank.eu/MassBank-api, specification
  https://github.com/MassBank/MassBank3/blob/main/api/openapi.yaml
- Records and releases: https://github.com/MassBank/MassBank-data (releases
  https://github.com/MassBank/MassBank-data/releases)
- MassBank Record Format 2.6.0:
  https://github.com/MassBank/MassBank-web/blob/main/Documentation/MassBankRecordFormat.md
- Horai H, et al. MassBank: a public repository for sharing mass spectral data for life
  sciences. J Mass Spectrom 2010;45:703–714. doi:10.1002/jms.1777 (PMID 20623627)
