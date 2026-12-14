---
name: social-science-datasets
description: Index the CC0 compendium Free Datasets for Social Science and Economics Research (toddrjones/datasets, 163 sources) pinned to a commit, find a source by section or name, and check that source's own licence and access terms before downloading, using Our World in Data's per-source licences as the worked example
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, social-science, economics, data-discovery, licensing]
covers: [social science data, economics data, free datasets, dataset compendium, toddrjones datasets, time use, crime data, census, household surveys, migration, names, education, health, demography, politics, voting, patents, finance, macroeconomics, inflation, our world in data, owid, ipums, data licence, data access, reuse terms, cc0, cc by, data agreement, dataset discovery]
access: [open]
datasets: [https://raw.githubusercontent.com/toddrjones/datasets/04dd46a937c4eb19e6af5ef559ded1a9e8d169ee/README.md, "https://ourworldindata.org/grapher/life-expectancy.metadata.json?v=1&csvType=full&useColumnShortNames=true", https://api.ourworldindata.org/v1/indicators/1118466.metadata.json, "https://ourworldindata.org/grapher/life-expectancy.csv?v=1&csvType=full&useColumnShortNames=true"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-14
  against: toddrjones/datasets at 04dd46a937c4 (CC0, read 2026-12-14) and Our World in Data's grapher and indicator metadata of 2026-12-14 / Python 3 standard library / macOS
  executed: 5
  unverified: 0
---

# Social science datasets: find a source, then check its terms

Todd Jones's [*Free Datasets for Social Science and Economics Research*](https://github.com/toddrjones/datasets)
is a curated, CC0-licensed list of about 160 data sources for economics and the social sciences,
grouped into 37 topics: time use, crime, censuses, household surveys, migration, names, education,
health, politics, finance, macroeconomics and more. Each entry links to the source and sometimes notes
the years covered and how to get access.

The compendium is an index, not a data host. Every source it lists has its own owner, licence and
access route: some are public downloads, some need a free account, some need a signed data agreement
(IPUMS, for example). This skill does two things and claims nothing more:

1. **Reads the index** at a pinned commit into a table you can filter by section or name.
2. **Routes you to a source's own terms before you download anything.** It never treats the
   compendium's CC0, or its occasional "Access: Public" note, as the licence of the data.

The worked example is Our World in Data (OWID), because OWID publishes the licence of every source
behind each chart, so the check can be done by code. For any other source, the check is reading that
source's terms page, and the skill tells you where it is.

## Terms of use

- **The compendium** (the README list itself) is released under **CC0 1.0** by its author. You can
  reuse the list freely. Its CC0 does not extend to any dataset it links to.
- **Each linked dataset** carries its own terms. Of the 163 entries at the pinned commit, only 21
  carry an access note at all, and those notes are the compendium's shorthand ("Public",
  "Requires IPUMS data agreement", "free account registration"), not licences. Treat a missing note
  as "unknown", never as "open".
- **OWID charts** are published by OWID, but each chart combines several upstream sources, and each
  source keeps its own licence. On 2026-12-14 the life-expectancy chart drew on 11 sources: 10 under
  CC0, CC BY 3.0 IGO or CC BY 4.0, and one (Riley 2005) under JSTOR's terms, which are not an open
  licence. Check each source before reusing a chart's data, especially commercially.

## The index

The compendium is one Markdown file, `README.md`. The parser reads it at a pinned commit and checks
its SHA-256, so the same commit always gives the same table:

- A `### ` heading starts a section. `Contents` is navigation and is skipped, and a block of
  drafts inside an HTML comment at the end of the file (`Music`, `Media and Text`) is not part of the
  published list and is skipped too.
- Each top-level bullet is one entry. Most are `- [Name](url) - description`. Fourteen are grouping
  bullets with no link of their own (for example "City-level crime data"), whose sub-bullets list
  example sources; those entries have `url: None` and their links in `links`.
- Indented sub-bullets are kept as `notes`. `years` and `access_note` are taken from `Years:` and
  `Access:` where the compendium writes them, and are `None` otherwise.

At commit `04dd46a937c4` (read 2026-12-14): **163 entries in 37 sections, 21 with an access note,
14 grouping bullets.** A newer commit will differ; change `PIN` and `README_SHA256` together.

## Read the index

Setup writes the helper, `socsci.py`, into the current directory. It refuses to overwrite an existing
file of that name.

```bash
(set -o noclobber; cat > socsci.py <<'EOF'
"""Index the toddrjones/datasets compendium and check a source's terms before downloading."""
import csv, hashlib, http.client, io, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

PIN = "04dd46a937c4eb19e6af5ef559ded1a9e8d169ee"          # compendium commit read on 2026-12-14
README_URL = f"https://raw.githubusercontent.com/toddrjones/datasets/{PIN}/README.md"
README_SHA256 = "473ddbd570442009ed11b150091405925a0e4a245681cf3b8638bdb9ee8c757f"                                  # sha256 of README.md at PIN
UA = "heurekaskills-social-science-datasets/1.0"

class RequestFailed(Exception): """Network error, non-200, or a body that is not what was asked for."""
class NotFound(Exception): """The thing asked for is not in the source."""

def fetch(url, tries=3):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                if r.status != 200:
                    raise RequestFailed(f"{url}: HTTP {r.status}")
                return r.read(), r.headers.get("Content-Type", "")
        except urllib.error.HTTPError as e:
            if e.code < 500 and e.code != 429:
                raise RequestFailed(f"{url}: HTTP {e.code}") from None
            last = f"HTTP {e.code}"
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = repr(e)
        time.sleep(2 * (i + 1))
    raise RequestFailed(f"{url}: {last}")

def save(data, path):
    """Write to a unique temp file next to path, then rename into place."""
    d = os.path.dirname(os.path.abspath(path))
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise

def readme(path="compendium-README.md"):
    """The compendium README at PIN, verified by hash; a cached copy is re-checked and re-fetched if wrong."""
    if os.path.exists(path):
        with open(path, "rb") as f:
            data = f.read()
        if hashlib.sha256(data).hexdigest() == README_SHA256:
            return data.decode("utf-8")
        os.unlink(path)
    data, _ = fetch(README_URL)
    got = hashlib.sha256(data).hexdigest()
    if got != README_SHA256:
        raise RequestFailed(f"README at {PIN[:12]} has sha256 {got[:16]}…, expected {README_SHA256[:16]}…")
    save(data, path)
    return data.decode("utf-8")

LINK = re.compile(r"^\[([^\]]+)\]\((\S+?)\)")
FIELD = lambda name: re.compile(name + r":\s*(.+?)\s*(?=;|\.\s+[A-Z]|\.?\s*$)", re.I | re.M)
ACCESS, YEARS = FIELD("Access"), FIELD("Years")

def parse(text):
    """One record per top-level bullet: section, name, url (None for grouping bullets), description,
    years and access notes as the compendium writes them, and the links in its sub-bullets."""
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)         # commented-out drafts are not entries
    section, entries = None, []
    for line in text.splitlines():
        if line.startswith("### "):
            section = line[4:].strip()
            continue
        if section in (None, "Contents"):
            continue
        if line.startswith("- "):
            body = line[2:].strip()
            m = LINK.match(body)
            if m:
                name, url, rest = m.group(1).strip(), m.group(2), body[m.end():]
            else:
                name, url, rest = re.split(r"\s+[-–]\s+", body, maxsplit=1)[0].strip(), None, body
            if not name:
                raise ValueError(f"top-level bullet with no name in {section!r}: {line!r}")
            desc = re.sub(r"^\s*[-–]\s*", "", rest).strip() if m else rest
            entries.append({"section": section, "name": name, "url": url, "description": desc,
                            "notes": [], "links": []})
        elif line.startswith((" ", "\t")) and line.strip().startswith("- ") and entries and entries[-1]["section"] == section:
            sub = line.strip()[2:].strip()
            entries[-1]["notes"].append(sub)
            entries[-1]["links"] += re.findall(r"\[([^\]]+)\]\((\S+?)\)", sub)
    for e in entries:
        blob = " ; ".join([e["description"]] + e["notes"])
        a, y = ACCESS.search(blob), YEARS.search(blob)
        e["access_note"] = a.group(1) if a else None
        e["years"] = y.group(1) if y else None
    if not entries:
        raise ValueError("no entries parsed: the README layout has changed")
    return entries

def find(entries, name, section=None):
    hits = [e for e in entries if e["name"] == name and (section is None or e["section"] == section)]
    if not hits:
        raise NotFound(f"{name!r} is not in the compendium" + (f" section {section!r}" if section else ""))
    if len(hits) > 1:
        raise ValueError(f"{name!r} appears {len(hits)} times; give the section")
    return hits[0]

OPEN = re.compile(r"^(CC0|CC BY(-SA)?( \d\.\d)?( IGO)?|PDDL|ODC-By|ODbL|Public domain)\b", re.I)
def licence_class(name):
    """open (allows commercial reuse), restricted (NC or ND), check-terms (anything else), unknown (none given)."""
    if not name:
        return "unknown"
    if re.search(r"\b(NC|ND)\b|non-?commercial|no derivatives", name, re.I):
        return "restricted"
    return "open" if OPEN.match(name.strip()) else "check-terms"

def owid_origins(slug):
    """Licence of every source behind an Our World in Data chart, from OWID's own metadata."""
    q = "v=1&csvType=full&useColumnShortNames=true"
    body, _ = fetch(f"https://ourworldindata.org/grapher/{urllib.parse.quote(slug)}.metadata.json?{q}")
    try:
        meta = json.loads(body)
        cols = meta["columns"]
    except (ValueError, KeyError, TypeError):
        raise RequestFailed(f"{slug}: chart metadata is not the expected JSON") from None
    if not isinstance(cols, dict) or not cols:
        raise RequestFailed(f"{slug}: chart metadata lists no columns")
    out = []
    for short, c in cols.items():
        full = c.get("fullMetadata") if isinstance(c, dict) else None
        if not isinstance(full, str) or not full.startswith("https://api.ourworldindata.org/"):
            raise RequestFailed(f"{slug}/{short}: no fullMetadata URL")
        body, _ = fetch(full)
        try:
            origins = json.loads(body)["origins"]
        except (ValueError, KeyError, TypeError):
            raise RequestFailed(f"{slug}/{short}: indicator metadata has no origins") from None
        if not isinstance(origins, list) or not origins:
            raise RequestFailed(f"{slug}/{short}: indicator lists no origins")
        for o in origins:
            lic = (o.get("license") or {}) if isinstance(o, dict) else {}
            name = lic.get("name") if isinstance(lic, dict) else None
            out.append({"column": short, "producer": o.get("producer") if isinstance(o, dict) else None,
                        "licence": name, "terms": lic.get("url") if isinstance(lic, dict) else None,
                        "class": licence_class(name)})
    return out

def owid_csv(slug, path):
    """Download one OWID chart's full CSV, check its header, and save it atomically."""
    q = "v=1&csvType=full&useColumnShortNames=true"
    body, ctype = fetch(f"https://ourworldindata.org/grapher/{urllib.parse.quote(slug)}.csv?{q}")
    if "csv" not in ctype.lower():
        raise RequestFailed(f"{slug}: expected CSV, got {ctype!r}")
    rows = list(csv.reader(io.StringIO(body.decode("utf-8"))))
    if len(rows) < 2 or rows[0][:3] != ["entity", "code", "year"] or len(rows[0]) < 4:
        raise RequestFailed(f"{slug}: unexpected CSV header {rows[0][:5] if rows else None}")
    width = len(rows[0])
    if any(len(r) != width for r in rows[1:]):
        raise RequestFailed(f"{slug}: rows of uneven width (truncated?)")
    save(body, path)
    return rows[0], len(rows) - 1
EOF
) && python3 -c "import socsci; print('socsci.py ready, compendium', socsci.PIN[:12])"
```

Then load the index and look entries up by name, optionally within a section. `find` raises
`NotFound` for a name the compendium doesn't list, and refuses an ambiguous name without a section.

```python
import collections, socsci

entries = socsci.parse(socsci.readme())          # fetches and hash-checks README.md at PIN, once
print(len(entries), "entries;", len({e["section"] for e in entries}), "sections")
print(collections.Counter(e["access_note"] for e in entries).most_common(5))

for name in ["American Time Use Survey (ATUS)", "Multinational Time Use Study", "Our World in Data"]:
    e = socsci.find(entries, name)
    print(f"{e['section']} | {e['name']} | {e['url']} | years={e['years']} | access note={e['access_note']}")

# every source in one section
for e in entries:
    if e["section"] == "Names":
        print(" ", e["name"], e["url"])
```

Output on 2026-12-14:

```text
163 entries; 37 sections
[(None, 142), ('Public', 9), ('public', 2), ('free account registration', 2), ('Public (CC0)', 2)]
Time Use | American Time Use Survey (ATUS) | https://www.bls.gov/tus/ | years=2003-present | access note=Public
Time Use | Multinational Time Use Study | https://www.mtusdata.org/mtus/ | years=varies | access note=Requires IPUMS data agreement
Multi-Country | Our World in Data | https://ourworldindata.org/search | years=None | access note=None
  SSA baby names https://www.ssa.gov/oact/babynames/limits.html
  England and Wales names https://www.ons.gov.uk/releases/babynamesinenglandandwales2025#data
  US Census names https://www.census.gov/topics/population/genealogy/data.html
  Facebook Name List https://web.archive.org/web/20220119175817/http://sites.google.com/site/facebooknamelist/namelist
```

## Check a source's terms before downloading

The access note, where there is one, tells you how the compendium's author got the data. It doesn't
tell you what you may do with it. Before downloading, open the source's own terms: the `url` of the
entry, then its licence or terms-of-use page.

For OWID that check can be done in code. `owid_origins(slug)` reads a chart's metadata, follows each
column's `fullMetadata` link, and returns every upstream source with the licence OWID records for it
and a class:

- `open`: CC0, CC BY, CC BY-SA, PDDL, ODC-By, ODbL or public domain (commercial reuse allowed)
- `restricted`: any non-commercial (NC) or no-derivatives (ND) licence
- `check-terms`: anything else, such as a publisher's terms of use; read them
- `unknown`: no licence recorded

```python
import socsci

for o in socsci.owid_origins("life-expectancy"):
    print(f"{o['class']:12s} {o['licence']!s:22s} {o['producer']}  {o['terms']}")
```

Output on 2026-12-14 (abridged; 11 sources):

```text
open         CC BY 4.0              Human Mortality Database  https://www.mortality.org/Data/UserAgreement
open         CC BY 3.0 IGO          United Nations  https://population.un.org/wpp/downloads/
open         CC0 1.0 Universal      Zijdeman et al.  https://datasets.iisg.amsterdam/dataset.xhtml?persistentId=hdl:10622/LKYT53
check-terms  JSTOR terms            James C. Riley  https://about.jstor.org/terms/
```

Any `restricted`, `check-terms` or `unknown` source means the chart's data is not cleared for reuse
until you have read that source's terms. The licence names are OWID's own records; for a decision that
matters, confirm them on each source's page.

## Get the files

| File | Size (2026-12-14) | Licence |
|---|---|---|
| Compendium `README.md` at the pinned commit | 43 KB | CC0 1.0 |
| An OWID chart's full CSV, e.g. `life-expectancy.csv` | about 0.6 MB, 21,565 rows | per source; see above |

Both are written to a temporary file and renamed into place only after they pass their check: the
README by its SHA-256, the CSV by its header and row widths. A cached README that fails its hash is
deleted and fetched again.

```python
import socsci

socsci.readme("compendium-README.md")                      # pinned, hash-checked
header, n = socsci.owid_csv("life-expectancy", "life-expectancy.csv")
print("compendium README saved;", "life-expectancy.csv:", n, "rows, columns", header)
```

Output on 2026-12-14:

```text
compendium README saved; life-expectancy.csv: 21565 rows, columns ['entity', 'code', 'year', 'life_expectancy_0']
```

For any other source in the compendium, follow its `url` and that source's own download route, after
checking its terms.

## Try it

Runs in a fresh temporary directory and writes everything it needs. It checks the pinned index exactly
(163 entries, 37 sections, the ATUS, MTUS and OWID entries field by field, 21 access notes), routes the
life-expectancy chart to its sources' licences, downloads its CSV, and then checks eight failure paths
with the network stubbed: a README with the wrong hash, metadata that isn't JSON or lists no columns
or no origins, a CSV served as HTML, a CSV with the wrong header, a truncated CSV row, and an empty
index. Each check fails if the helper is broken; ten deliberately broken copies of the helper were
each caught on 2026-12-14.

```bash
d=$(mktemp -d) || exit 1
cd "$d" || exit 1
cat > socsci.py <<'EOF'
"""Index the toddrjones/datasets compendium and check a source's terms before downloading."""
import csv, hashlib, http.client, io, json, os, re, tempfile, time, urllib.error, urllib.parse, urllib.request

PIN = "04dd46a937c4eb19e6af5ef559ded1a9e8d169ee"          # compendium commit read on 2026-12-14
README_URL = f"https://raw.githubusercontent.com/toddrjones/datasets/{PIN}/README.md"
README_SHA256 = "473ddbd570442009ed11b150091405925a0e4a245681cf3b8638bdb9ee8c757f"                                  # sha256 of README.md at PIN
UA = "heurekaskills-social-science-datasets/1.0"

class RequestFailed(Exception): """Network error, non-200, or a body that is not what was asked for."""
class NotFound(Exception): """The thing asked for is not in the source."""

def fetch(url, tries=3):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                if r.status != 200:
                    raise RequestFailed(f"{url}: HTTP {r.status}")
                return r.read(), r.headers.get("Content-Type", "")
        except urllib.error.HTTPError as e:
            if e.code < 500 and e.code != 429:
                raise RequestFailed(f"{url}: HTTP {e.code}") from None
            last = f"HTTP {e.code}"
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = repr(e)
        time.sleep(2 * (i + 1))
    raise RequestFailed(f"{url}: {last}")

def save(data, path):
    """Write to a unique temp file next to path, then rename into place."""
    d = os.path.dirname(os.path.abspath(path))
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".part-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise

def readme(path="compendium-README.md"):
    """The compendium README at PIN, verified by hash; a cached copy is re-checked and re-fetched if wrong."""
    if os.path.exists(path):
        with open(path, "rb") as f:
            data = f.read()
        if hashlib.sha256(data).hexdigest() == README_SHA256:
            return data.decode("utf-8")
        os.unlink(path)
    data, _ = fetch(README_URL)
    got = hashlib.sha256(data).hexdigest()
    if got != README_SHA256:
        raise RequestFailed(f"README at {PIN[:12]} has sha256 {got[:16]}…, expected {README_SHA256[:16]}…")
    save(data, path)
    return data.decode("utf-8")

LINK = re.compile(r"^\[([^\]]+)\]\((\S+?)\)")
FIELD = lambda name: re.compile(name + r":\s*(.+?)\s*(?=;|\.\s+[A-Z]|\.?\s*$)", re.I | re.M)
ACCESS, YEARS = FIELD("Access"), FIELD("Years")

def parse(text):
    """One record per top-level bullet: section, name, url (None for grouping bullets), description,
    years and access notes as the compendium writes them, and the links in its sub-bullets."""
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)         # commented-out drafts are not entries
    section, entries = None, []
    for line in text.splitlines():
        if line.startswith("### "):
            section = line[4:].strip()
            continue
        if section in (None, "Contents"):
            continue
        if line.startswith("- "):
            body = line[2:].strip()
            m = LINK.match(body)
            if m:
                name, url, rest = m.group(1).strip(), m.group(2), body[m.end():]
            else:
                name, url, rest = re.split(r"\s+[-–]\s+", body, maxsplit=1)[0].strip(), None, body
            if not name:
                raise ValueError(f"top-level bullet with no name in {section!r}: {line!r}")
            desc = re.sub(r"^\s*[-–]\s*", "", rest).strip() if m else rest
            entries.append({"section": section, "name": name, "url": url, "description": desc,
                            "notes": [], "links": []})
        elif line.startswith((" ", "\t")) and line.strip().startswith("- ") and entries and entries[-1]["section"] == section:
            sub = line.strip()[2:].strip()
            entries[-1]["notes"].append(sub)
            entries[-1]["links"] += re.findall(r"\[([^\]]+)\]\((\S+?)\)", sub)
    for e in entries:
        blob = " ; ".join([e["description"]] + e["notes"])
        a, y = ACCESS.search(blob), YEARS.search(blob)
        e["access_note"] = a.group(1) if a else None
        e["years"] = y.group(1) if y else None
    if not entries:
        raise ValueError("no entries parsed: the README layout has changed")
    return entries

def find(entries, name, section=None):
    hits = [e for e in entries if e["name"] == name and (section is None or e["section"] == section)]
    if not hits:
        raise NotFound(f"{name!r} is not in the compendium" + (f" section {section!r}" if section else ""))
    if len(hits) > 1:
        raise ValueError(f"{name!r} appears {len(hits)} times; give the section")
    return hits[0]

OPEN = re.compile(r"^(CC0|CC BY(-SA)?( \d\.\d)?( IGO)?|PDDL|ODC-By|ODbL|Public domain)\b", re.I)
def licence_class(name):
    """open (allows commercial reuse), restricted (NC or ND), check-terms (anything else), unknown (none given)."""
    if not name:
        return "unknown"
    if re.search(r"\b(NC|ND)\b|non-?commercial|no derivatives", name, re.I):
        return "restricted"
    return "open" if OPEN.match(name.strip()) else "check-terms"

def owid_origins(slug):
    """Licence of every source behind an Our World in Data chart, from OWID's own metadata."""
    q = "v=1&csvType=full&useColumnShortNames=true"
    body, _ = fetch(f"https://ourworldindata.org/grapher/{urllib.parse.quote(slug)}.metadata.json?{q}")
    try:
        meta = json.loads(body)
        cols = meta["columns"]
    except (ValueError, KeyError, TypeError):
        raise RequestFailed(f"{slug}: chart metadata is not the expected JSON") from None
    if not isinstance(cols, dict) or not cols:
        raise RequestFailed(f"{slug}: chart metadata lists no columns")
    out = []
    for short, c in cols.items():
        full = c.get("fullMetadata") if isinstance(c, dict) else None
        if not isinstance(full, str) or not full.startswith("https://api.ourworldindata.org/"):
            raise RequestFailed(f"{slug}/{short}: no fullMetadata URL")
        body, _ = fetch(full)
        try:
            origins = json.loads(body)["origins"]
        except (ValueError, KeyError, TypeError):
            raise RequestFailed(f"{slug}/{short}: indicator metadata has no origins") from None
        if not isinstance(origins, list) or not origins:
            raise RequestFailed(f"{slug}/{short}: indicator lists no origins")
        for o in origins:
            lic = (o.get("license") or {}) if isinstance(o, dict) else {}
            name = lic.get("name") if isinstance(lic, dict) else None
            out.append({"column": short, "producer": o.get("producer") if isinstance(o, dict) else None,
                        "licence": name, "terms": lic.get("url") if isinstance(lic, dict) else None,
                        "class": licence_class(name)})
    return out

def owid_csv(slug, path):
    """Download one OWID chart's full CSV, check its header, and save it atomically."""
    q = "v=1&csvType=full&useColumnShortNames=true"
    body, ctype = fetch(f"https://ourworldindata.org/grapher/{urllib.parse.quote(slug)}.csv?{q}")
    if "csv" not in ctype.lower():
        raise RequestFailed(f"{slug}: expected CSV, got {ctype!r}")
    rows = list(csv.reader(io.StringIO(body.decode("utf-8"))))
    if len(rows) < 2 or rows[0][:3] != ["entity", "code", "year"] or len(rows[0]) < 4:
        raise RequestFailed(f"{slug}: unexpected CSV header {rows[0][:5] if rows else None}")
    width = len(rows[0])
    if any(len(r) != width for r in rows[1:]):
        raise RequestFailed(f"{slug}: rows of uneven width (truncated?)")
    save(body, path)
    return rows[0], len(rows) - 1
EOF
cat > checks.py <<'EOF'
import collections, hashlib, json, os, urllib.error
import socsci

# 1. The pinned index: deterministic, so exact numbers.
text = socsci.readme()
entries = socsci.parse(text)
sections = list(dict.fromkeys(e["section"] for e in entries))
assert hashlib.sha256(text.encode()).hexdigest() == socsci.README_SHA256
if len(entries) != 163 or len(sections) != 37:
    raise SystemExit(f"index: {len(entries)} entries / {len(sections)} sections, expected 163 / 37")
if "Contents" in sections or "Music" in sections or "Media and Text" in sections:
    raise SystemExit("navigation or commented-out sections were parsed as data")
if sum(e["url"] is None for e in entries) != 14:
    raise SystemExit("grouping bullets miscounted")
atus = socsci.find(entries, "American Time Use Survey (ATUS)", "Time Use")
if (atus["url"], atus["access_note"], atus["years"]) != ("https://www.bls.gov/tus/", "Public", "2003-present"):
    raise SystemExit(f"ATUS parsed wrong: {atus['url']} {atus['access_note']} {atus['years']}")
mtus = socsci.find(entries, "Multinational Time Use Study")
if (mtus["years"], mtus["access_note"]) != ("varies", "Requires IPUMS data agreement"):
    raise SystemExit(f"MTUS fields bled together: {mtus['years']!r} / {mtus['access_note']!r}")
owid = socsci.find(entries, "Our World in Data", "Multi-Country")
if owid["url"] != "https://ourworldindata.org/search" or owid["access_note"] is not None:
    raise SystemExit("OWID entry parsed wrong")
noted = sum(e["access_note"] is not None for e in entries)
if noted != 21:
    raise SystemExit(f"{noted} entries carry an access note, expected 21")
try:
    socsci.find(entries, "Not A Dataset")
    raise SystemExit("an absent name was found")
except socsci.NotFound:
    pass
print(f"ok   index at {socsci.PIN[:12]}: {len(entries)} entries in {len(sections)} sections; {noted} carry an access note")

# 2. Route one entry to its source terms: OWID's per-origin licences.
origins = socsci.owid_origins("life-expectancy")
classes = collections.Counter(o["class"] for o in origins)
if not origins or any(o["column"] != "life_expectancy_0" for o in origins):
    raise SystemExit("life-expectancy origins missing or for the wrong column")
if classes["open"] == 0 or not any(o["licence"] == "JSTOR terms" and o["class"] == "check-terms" for o in origins):
    raise SystemExit(f"licence classes not as expected: {dict(classes)}")
print(f"ok   life-expectancy draws on {len(origins)} sources: {dict(classes)}")

# 3. Download the chart's CSV.
header, n = socsci.owid_csv("life-expectancy", "life-expectancy.csv")
if header != ["entity", "code", "year", "life_expectancy_0"] or n < 10000:
    raise SystemExit(f"CSV header {header} / {n} rows")
with open("life-expectancy.csv", encoding="utf-8") as f:
    rows = [r for r in f.read().splitlines()[1:] if r.startswith("World,")]
if not rows or not all(float(r.split(",")[3]) > 0 for r in rows):
    raise SystemExit("no positive World rows")
print(f"ok   life-expectancy.csv: {n} rows, {len(rows)} for World")

# 4. Failure paths, with the network stubbed.
def stub(*replies):
    it = iter(replies)
    def fake(url, tries=3):
        r = next(it)
        if isinstance(r, Exception):
            raise r
        return r
    return fake
real = socsci.fetch
cases = [
    ("README with a different hash", lambda: (os.unlink("compendium-README.md"), socsci.readme()),
     [(b"# not the pinned file", "text/plain")], socsci.RequestFailed),
    ("metadata that is not JSON", lambda: socsci.owid_origins("x"), [(b"<html>", "text/html")], socsci.RequestFailed),
    ("metadata with no columns", lambda: socsci.owid_origins("x"), [(b'{"columns": {}}', "application/json")], socsci.RequestFailed),
    ("indicator with no origins", lambda: socsci.owid_origins("x"),
     [(json.dumps({"columns": {"c": {"fullMetadata": "https://api.ourworldindata.org/v1/indicators/1.metadata.json"}}}).encode(), "application/json"),
      (b'{"origins": []}', "application/json")], socsci.RequestFailed),
    ("CSV served as HTML", lambda: socsci.owid_csv("x", "x.csv"), [(b"<html>", "text/html")], socsci.RequestFailed),
    ("CSV with the wrong header", lambda: socsci.owid_csv("x", "x.csv"), [(b"a,b\n1,2\n", "text/csv")], socsci.RequestFailed),
    ("truncated CSV row", lambda: socsci.owid_csv("x", "x.csv"),
     [(b"entity,code,year,v\nWorld,OWID_WRL,1950,46\nWorld,OWID", "text/csv")], socsci.RequestFailed),
]
for label, call, replies, exc in cases:
    socsci.fetch = stub(*replies)
    try:
        call()
        raise SystemExit(f"{label}: accepted")
    except exc:
        pass
    finally:
        socsci.fetch = real
if os.path.exists("x.csv"):
    raise SystemExit("a refused CSV was saved")
try:
    socsci.parse("# heading only\n")
    raise SystemExit("an empty index parsed")
except ValueError:
    pass
want = {"CC BY 4.0": "open", "CC BY 3.0 IGO": "open", "CC0 1.0 Universal": "open",
        "CC BY-NC-SA 4.0": "restricted", "JSTOR terms": "check-terms", None: "unknown"}
got = {k: socsci.licence_class(k) for k in want}
if got != want:
    raise SystemExit(f"licence classes: {got}")
print(f"ok   {len(cases) + 1} failure paths raise; licence classes as expected")
print("all checks passed")
EOF
PYTHONPATH=. python3 checks.py
```

Expected output (counts in lines 2 and 3 follow OWID's current data):

```text
ok   index at 04dd46a937c4: 163 entries in 37 sections; 21 carry an access note
ok   life-expectancy draws on 11 sources: {'open': 10, 'check-terms': 1}
ok   life-expectancy.csv: 21565 rows, 81 for World
ok   8 failure paths raise; licence classes as expected
all checks passed
```

## Sources

- Todd R. Jones, *Free Datasets for Social Science and Economics Research*. https://github.com/toddrjones/datasets (CC0 1.0)
- Our World in Data, chart and indicator metadata API. https://docs.owid.io/projects/etl/api/
