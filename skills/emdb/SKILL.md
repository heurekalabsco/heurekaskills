---
name: emdb
description: Retrieve cryo-EM density maps and their reconstruction metadata from EMDB (wwPDB) by accession - author-reported resolution, particles used, applied symmetry and the contour level a map is meant to be read at - and find map-only entries that have no fitted PDB model. Documents the id-spelling and silently-empty-search traps in its API.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [cryo-em, density-map, structural-biology, wwpdb, tomography]
covers: [cryo-em, cryoem, electron microscopy, density map, reconstruction, single particle, subtomogram averaging, electron tomography, cryo-et, helical reconstruction, electron crystallography, resolution, contour level, isosurface threshold, map, mrc, ccp4, gamma-secretase, ribosome, membrane protein, virus capsid, human, symmetry, particle count, relion, cryosparc]
papers: [PMID:37994703, PMID:26280335]
access: [open]
datasets: [https://www.ebi.ac.uk/emdb/api/entry/EMD-3061]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-29
  against: EMDB entry schema 3.0.11.7 / EMD-3061 map released 2015-08-12 / Python 3.13.18
  executed: 13
  unverified: 0
---
# EMDB — the Electron Microscopy Data Bank

EMDB is the wwPDB archive of **3DEM reconstructions**: cryo-EM density maps, subtomogram
averages and tomograms, together with the reconstruction metadata behind each one — the
microscope and detector, how many particles went in, the symmetry applied, the resolution
the authors reported, and the contour level at which the map is meant to be read.

**No API key, no account, no registration, no data-use agreement.** Every endpoint and file
below is reachable with a bare `curl`.

**Terms.** EMDB has no SPDX licence identifier and this page does not claim one for the data.
What the archive states, instead, is a grant: depositors must "Agree to public distribution of
all entry data without restriction", and on release "EM data and metadata of an EMDB entry are
distributed publicly without restriction" (EMDB deposition and release policies, read
2026-12-29). EMBL-EBI as host adds no further restriction of its own. Note that the CC0
dedication you may have seen quoted covers **the PDB archive**, which is a different wwPDB
archive with its own policy document — do not carry it across to EMDB by extension. This
skill's own text is CC-BY-4.0; that is a statement about this page, never about the data.

## What EMDB answers, and what it does not

The useful question is *"is there a map for this complex, at what resolution, from how many
particles, and what contour level do I view it at?"*

EMDB sits between two other skills in this registry, and the boundary is worth knowing:

| You want | Use |
|---|---|
| The fitted atomic model (coordinates) | `rcsb-pdb` |
| The reconstructed density map and its parameters | **this skill** |
| The raw movie frames (EMPIAR) | `bioimage-archive` |

For a large share of EMDB the map is the only deposited result: **map-only entries carry no
PDB model at all**, so a search through `rcsb-pdb` cannot see them. The map, its contour
level and its reconstruction parameters are what let you judge whether a published structure
is actually supported by its density.

## Fetching an entry

One endpoint, keyed by accession.

```bash
curl -s "https://www.ebi.ac.uk/emdb/api/entry/EMD-3061" | head -c 300
```

### One entry, three accepted spellings

This is the first thing that bites. The `EMD-` prefix is optional, but the id is
**case-sensitive**:

| Request | Result |
|---|---|
| `/api/entry/EMD-3061` | 200 — the entry |
| `/api/entry/3061` | 200 — *the same entry* |
| `/api/entry/emd-3061` | **404** — lowercase is not accepted |
| `/api/entry/EMD-99999` | 404 — genuinely absent |

Worse, `/api/analysis/{id}` returns an object whose top-level key is the **bare** number:

```python
import json, urllib.request

with urllib.request.urlopen("https://www.ebi.ac.uk/emdb/api/analysis/EMD-3061", timeout=60) as r:
    analysis = json.load(r)

# The key is "3061", NOT the "EMD-3061" you asked with. Index by the digits.
print(list(analysis.keys()))
```

So normalise once, and keep both forms:

```python
import re

def emdb_ids(value):
    """Return (accession, bare) for any accepted spelling. Raises on anything else."""
    m = re.fullmatch(r"(?:EMD-)?(\d{4,6})", str(value).strip(), re.IGNORECASE)
    if not m:
        raise ValueError(f"not an EMDB id: {value!r}")
    digits = m.group(1)
    return f"EMD-{digits}", digits

print(emdb_ids("emd-3061"), emdb_ids(3061), emdb_ids("EMD-3061"))
```

Uppercase the accession yourself rather than passing a user's string through: a reader who
types `emd-3061` otherwise gets a 404 that reads exactly like "this map does not exist".

## Reading the reconstruction metadata

The fields are nested under the structure-determination list. One entry can carry more than
one determination, and the image-processing step is a **list**.

```python
import json, urllib.request

def entry(acc):
    url = f"https://www.ebi.ac.uk/emdb/api/entry/{acc}"
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.load(r)

d = entry("EMD-3061")
sd = d["structure_determination_list"]["structure_determination"][0]
fr = sd["image_processing"][0]["final_reconstruction"]
res = fr["resolution"]

print("title      :", d["admin"]["title"])
print("method     :", sd["method"], "| aggregation:", sd["aggregation_state"])
print("resolution :", res["valueOf_"], res["units"], "|", res["res_type"])
print("particles  :", fr.get("number_images_used"))
print("symmetry   :", fr["applied_symmetry"])
print("software   :", [s["name"] for s in fr["software_list"]["software"]])
print("map release:", d["admin"]["key_dates"]["map_release"][:10])
```

### Who measured the resolution

The field reads `{"res_type": "BY AUTHOR", "units": "Å", "valueOf_": "3.4"}`. `BY AUTHOR`
means the depositor reported it. EMDB publishes *independent* validation separately, under
`validation_reports/`. A skill or a report that prints "3.4 Å" without carrying `BY AUTHOR`
alongside it has converted a depositor's claim into an archive's measurement. Always print
`res_type` with the number.

## The contour level

A density map is meaningless without a threshold — the same map at the wrong contour is
either empty space or a blob. EMDB carries the author's recommended level:

```python
import json, urllib.request

with urllib.request.urlopen("https://www.ebi.ac.uk/emdb/api/entry/EMD-3061", timeout=60) as r:
    d = json.load(r)

contours = d["map"]["contour_list"]["contour"]
primary = next((c for c in contours if c.get("primary")), contours[0])

print("level :", primary["level"], "| source:", primary["source"])
print("dims  :", d["map"]["dimensions"])
print("pixel :", d["map"]["pixel_spacing"])
```

`source` is `AUTHOR` when the depositor set it and `EMDB` when the archive derived one. Carry
that distinction into anything you render: silently substituting a derived level for an
author's is how a figure ends up showing a different molecule's worth of density.

## Searching, and the silent empty result

**This is the most dangerous behaviour in the API.** The search path takes a Solr query, and a
field query it cannot parse returns **HTTP 200 with the body `[]`** — not an error:

```bash
# Looks like "no such entry". It is actually an unparsed query: the hyphen in EMD-3061
# is swallowed by the query parser.
curl -s "https://www.ebi.ac.uk/emdb/api/search/emd_id:EMD-3061?rows=1"      # -> []

# Quote the value and the query parses, so rows come back. They are NOT necessarily the
# entry you named - see the next subsection before using this to resolve an accession.
curl -s "https://www.ebi.ac.uk/emdb/api/search/%22EMD-3061%22?rows=1&wt=json" | head -c 200
```

A query the parser gave up on and a query with genuinely no matches return the same thing, so
nothing in the response tells you which happened. **Give every search a positive control** — a
query you know returns rows. If the control comes back empty, your syntax is wrong, not the
archive:

```python
import json, urllib.parse, urllib.request

def search(query, rows=25, **params):
    q = urllib.parse.quote(f'"{query}"', safe="")
    params = {"rows": rows, "wt": "json", **params}
    url = f"https://www.ebi.ac.uk/emdb/api/search/{q}?{urllib.parse.urlencode(params)}"
    with urllib.request.urlopen(url, timeout=90) as r:
        hits = json.load(r)
    if not isinstance(hits, list):
        raise RuntimeError(f"search returned {type(hits).__name__}, not a list")
    return hits

control = search("gamma-secretase", rows=1)
if not control:
    raise SystemExit("positive control returned no rows - the query syntax is wrong, "
                     "not the archive. Do not read any later empty result as absence.")
print("control ok:", control[0]["emdb_id"])
```

Never report "no entries found" from a search that had no control alongside it.

### Search is free text, not an id lookup

Quoting makes the query parse, which makes it tempting to resolve accessions that way. **Do
not.** The query is a free-text match: the digits also match accessions that merely share the
leading characters, and the entry you named is not ranked first - and on repeated calls, not
even consistently the same row:

```bash
# 15 rows, and EMD-3061 is NOT among the first ten of them.
curl -s "https://www.ebi.ac.uk/emdb/api/search/%22EMD-3061%22?rows=10&wt=json" \
  | python3 -c "import json,sys; print([r['emdb_id'] for r in json.load(sys.stdin)])"
```

On 2026-12-29 that returned `EMD-30611, EMD-30612, EMD-30613, EMD-30614, EMD-30616,
EMD-30618, EMD-30619, EMD-69453, EMD-69460, EMD-69461` — ten entries, **none of them the one
asked for**. `EMD-30611` is not `EMD-3061`; it is a different deposition that happens to begin
with the same digits. The entry itself is in the result set, but only once `rows` is large
enough to reach it.

So the rule is simple and it is the whole reason this section exists:

| To do this | Use |
|---|---|
| Fetch a known accession | `/api/entry/{ACCESSION}` — exact, one record |
| Discover entries by text | `/api/search/"terms"` — ranked, approximate, paginated |

A search result whose first row carries a different `emdb_id` than you asked for is not a
near-miss to accept; it is the wrong endpoint for the question.

## Map-only entries

Whether an entry has a fitted model is read from `crossreferences.pdb_list`. Absent means
map-only — and those are exactly the entries a PDB-side search will miss:

```python
import json, urllib.parse, urllib.request

def search(query, rows=25, **params):
    q = urllib.parse.quote(f'"{query}"', safe="")
    params = {"rows": rows, "wt": "json", **params}
    url = f"https://www.ebi.ac.uk/emdb/api/search/{q}?{urllib.parse.urlencode(params)}"
    with urllib.request.urlopen(url, timeout=90) as r:
        return json.load(r)

def pdb_ids(rec):
    pl = (rec.get("crossreferences") or {}).get("pdb_list")
    return [p["pdb_id"] for p in (pl or {}).get("pdb_reference", [])]

hits = search("gamma-secretase", rows=25)
if not hits:
    raise SystemExit("positive control empty - check the query, not the archive")

maponly = [r["emdb_id"] for r in hits if not pdb_ids(r)]
modelled = [r["emdb_id"] for r in hits if pdb_ids(r)]
print(f"{len(hits)} hits: {len(modelled)} with a model, {len(maponly)} map-only")
print("map-only:", maponly)
```

## Get the files

Three things are worth retrieving, and all three sit on the public FTP tree over HTTPS.

**The header XML** carries the same metadata as the API, versioned — useful when you want the
record exactly as it stood at a schema version:

```bash
curl -s -o emd-3061-v30.xml \
  "https://ftp.ebi.ac.uk/pub/databases/emdb/structures/EMD-3061/header/emd-3061-v30.xml"
ls -l emd-3061-v30.xml
```

Note the filename is **lowercase** `emd-3061` under an **uppercase** `EMD-3061` directory. The
unsuffixed `emd-3061.xml` also resolves; a version suffix that does not exist (`-v31`) is a 404.

**The map itself** is a gzipped CCP4/MRC volume and is large — 21.8 MB for this entry, and
hundreds of megabytes for a tomogram. The server advertises `Accept-Ranges: bytes`, so check
the size before committing to the download, and take the header bytes alone if that is all you
need:

```bash
URL="https://ftp.ebi.ac.uk/pub/databases/emdb/structures/EMD-3061/map/emd_3061.map.gz"

# Size and range support, without downloading the body.
curl -sI "$URL" | grep -iE "^(content-length|accept-ranges)"

# The first 1 KiB only -> HTTP 206.
curl -s -r 0-1023 -o emd_3061.head.bin -w "range request: %{http_code}, %{size_download} bytes\n" "$URL"
```

Note the map file uses an **underscore** (`emd_3061.map.gz`) while the header uses a hyphen
(`emd-3061.xml`). Both live under the same `EMD-3061/` directory.

**The validation report** is where the independent assessment lives, as against the author's
reported resolution:

```bash
curl -s -o /dev/null -w "validation dir: %{http_code}\n" \
  "https://ftp.ebi.ac.uk/pub/databases/emdb/validation_reports/EMD-3061/"
```

The FTP README advertises a `withdrawn.txt` at the tree root that returns 404 — do not build a
withdrawal check on it.

## Try it

A self-contained check that this skill still holds. Public data, no account, no key.

**Data** — EMDB entry `EMD-3061`, the human gamma-secretase complex:

    https://www.ebi.ac.uk/emdb/api/entry/EMD-3061

Distributed without restriction (see **Terms** above). `EMD-3061` is the happy path: a
single-particle reconstruction with an author contour level, an author-reported resolution and
a fitted PDB model, so one entry exercises every field this page documents. Last confirmed
reachable 2026-12-29.

**Run.**

```python
import json, urllib.error, urllib.parse, urllib.request

BASE = "https://www.ebi.ac.uk/emdb/api"

def get(path, timeout=90):
    """(status, parsed-or-None) for one API path."""
    try:
        with urllib.request.urlopen(f"{BASE}/{path}", timeout=timeout) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, None

# Every check below fails fast: its guard raises SystemExit naming the thing that moved, so
# reaching the end means all of them held. The tally is printed and tested so a run that
# checked nothing cannot exit 0 silently.
checks = []
def ok(what):
    checks.append(what)
    print(f"{len(checks)}. {what}")

# 1. The three id spellings, including the one that 404s.
seen = {v: get(f"entry/{v}")[0] for v in ("EMD-3061", "3061", "emd-3061", "EMD-99999")}
if seen != {"EMD-3061": 200, "3061": 200, "emd-3061": 404, "EMD-99999": 404}:
    raise SystemExit(f"id spelling behaviour moved: {seen}")
ok(f"id spellings behave as documented - {seen}")

status, d = get("entry/EMD-3061")
if status != 200 or d is None:
    raise SystemExit(f"EMD-3061 did not return 200: {status}")
if d["emdb_id"] != "EMD-3061":
    raise SystemExit(f"entry reports emdb_id {d['emdb_id']!r}")
_, bare = get("entry/3061")
if bare["emdb_id"] != d["emdb_id"]:
    raise SystemExit("the bare id returned a different entry than the prefixed one")
ok(f"EMD-3061 and 3061 return one entry - schema version {d['version']}")

# 2. The analysis endpoint is keyed by the BARE id, not the accession.
status, analysis = get("analysis/EMD-3061")
if status != 200 or analysis is None:
    raise SystemExit(f"analysis endpoint returned {status}")
if "3061" not in analysis or "EMD-3061" in analysis:
    raise SystemExit(f"analysis key convention moved: {list(analysis)[:5]}")
ok(f"analysis is keyed by the bare id - keys {list(analysis)[:3]}")

# 3. The resolution carries its provenance, and the contour carries a source.
sd = d["structure_determination_list"]["structure_determination"][0]
fr = sd["image_processing"][0]["final_reconstruction"]
res = fr["resolution"]
for field in ("res_type", "units", "valueOf_"):
    if field not in res:
        raise SystemExit(f"resolution lost its {field!r} field: {res}")
if not res["res_type"].strip():
    raise SystemExit("res_type is empty - the number no longer says who measured it")
ok(f"resolution is {res['valueOf_']} {res['units']}, {res['res_type']} "
   f"from {fr.get('number_images_used')} particles, symmetry "
   f"{fr['applied_symmetry'].get('point_group')}")

contours = d["map"]["contour_list"]["contour"]
primary = next((c for c in contours if c.get("primary")), contours[0])
if not isinstance(primary.get("level"), (int, float)):
    raise SystemExit(f"contour level is not numeric: {primary}")
if not primary.get("source"):
    raise SystemExit("contour level carries no source - cannot tell AUTHOR from EMDB")
dims = d["map"]["dimensions"]
if not all(isinstance(dims[k], int) and dims[k] > 0 for k in ("col", "row", "sec")):
    raise SystemExit(f"map dimensions are not positive integers: {dims}")
ok(f"contour level {primary['level']} (source {primary['source']}), "
   f"map {dims['col']}x{dims['row']}x{dims['sec']}")

# 4. The trap: an unparsed field query is HTTP 200 with an empty body.
def raw(path):
    try:
        with urllib.request.urlopen(f"{BASE}/{path}", timeout=90) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, None

unquoted = raw("search/emd_id:EMD-3061?rows=1")
quoted = raw("search/%22EMD-3061%22?rows=1&wt=json")
if unquoted[0] != 200:
    raise SystemExit(f"the unquoted field query now errors ({unquoted[0]}) instead of "
                     "returning an empty 200 - the trap this page documents has been fixed, "
                     "which is drift to re-document, not a failure of the archive")
if unquoted[1] != []:
    raise SystemExit(f"unquoted field query returned {unquoted[1]!r}, expected []")
if quoted[0] != 200 or not quoted[1]:
    raise SystemExit(f"the quoted query returned {quoted[0]} / no rows - the positive "
                     "control failed, so no empty result here can be read as absence")
ok("an unparsed field query is 200 with [] while the quoted form returns rows - "
   "every search needs a positive control")

# 5. Search is free text: the id query matches accessions sharing the digit prefix, so
#    search must never be used to resolve an accession.
page = raw("search/%22EMD-3061%22?rows=10&wt=json")[1]
if not page:
    raise SystemExit("the id-shaped query returned nothing - positive control failed")
others = [h["emdb_id"] for h in page if h["emdb_id"] != "EMD-3061"]
if not others:
    raise SystemExit("the id-shaped query now returns only the entry asked for. If search has "
                     "become an exact id lookup that is drift to re-document - but until this "
                     "page says so, use /api/entry/ to resolve an accession.")
ok(f"search is free text, not an id lookup - {len(others)} of {len(page)} rows on page 1 "
   f"are not EMD-3061 (e.g. {others[0]})")

# 6. Map-only entries exist and are invisible from the model side.
q = urllib.parse.quote('"gamma-secretase"', safe="")
with urllib.request.urlopen(f"{BASE}/search/{q}?rows=25&wt=json", timeout=120) as r:
    hits = json.load(r)
if not hits:
    raise SystemExit("positive control empty - query syntax, not absence")
if not all(h.get("emdb_id") for h in hits):
    raise SystemExit("a search hit carries no emdb_id")

def pdb_ids(rec):
    pl = (rec.get("crossreferences") or {}).get("pdb_list")
    return [p["pdb_id"] for p in (pl or {}).get("pdb_reference", [])]

maponly = [h["emdb_id"] for h in hits if not pdb_ids(h)]
if not maponly:
    raise SystemExit("no map-only entry in this result set - re-check the boundary claim "
                     "before relying on it; it was 5 of 25 on 2026-12-29")
ok(f"{len(hits)} hits, {len(maponly)} map-only and invisible to a PDB-side search "
   f"- e.g. {maponly[0]}")

# 7. The entry's own PDB cross-reference resolves.
ids = pdb_ids(d)
if not ids:
    raise SystemExit("EMD-3061 lost its PDB cross-reference")
ok(f"EMD-3061 cross-references PDB {ids}")

# 8. The map file is range-served, so size can be read without downloading it.
req = urllib.request.Request(
    "https://ftp.ebi.ac.uk/pub/databases/emdb/structures/EMD-3061/map/emd_3061.map.gz",
    method="HEAD")
with urllib.request.urlopen(req, timeout=90) as r:
    length = int(r.headers["Content-Length"])
    ranges = (r.headers.get("Accept-Ranges") or "").lower()
if ranges != "bytes":
    raise SystemExit(f"map no longer advertises byte ranges: {ranges!r}")
if length < 1_000_000:
    raise SystemExit(f"map is {length} bytes - unexpectedly small, check the path")
ok(f"map is {length} bytes and range-served, so its size is readable without fetching it")

print(f"\n{len(checks)} checks ran, 0 failed")
raise SystemExit(1 if not checks else 0)
```

**Expect.**

```text
1. id spellings behave as documented - {'EMD-3061': 200, '3061': 200, 'emd-3061': 404, 'EMD-99999': 404}
2. EMD-3061 and 3061 return one entry - schema version 3.0.11.7
3. analysis is keyed by the bare id - keys ['3061']
4. resolution is 3.4 Å, BY AUTHOR from 159549 particles, symmetry C1
5. contour level 0.08 (source AUTHOR), map 180x180x180
6. an unparsed field query is 200 with [] while the quoted form returns rows - every search needs a positive control
7. search is free text, not an id lookup - 10 of 10 rows on page 1 are not EMD-3061 (e.g. EMD-30611)
8. 25 hits, 5 map-only and invisible to a PDB-side search - e.g. EMD-13903
9. EMD-3061 cross-references PDB ['5a63']
10. map is 21796317 bytes and range-served, so its size is readable without fetching it

10 checks ran, 0 failed
```

**Invariants** — a failure here means this page is wrong, and each is enforced by the guard
that names it. The id is case-sensitive and the `EMD-` prefix is optional, so `EMD-3061` and
`3061` resolve to one entry while `emd-3061` is a 404. `/api/analysis/` is keyed by the bare
digits. A resolution always carries `res_type`, `units` and `valueOf_`, so the number can
never be read without its provenance. A primary contour carries a numeric `level` and a
non-empty `source`. Map dimensions are positive integers. An unparsed field query answers 200
with `[]` while the quoted form parses and returns rows — which is why the block asserts its
own positive control before reading any empty result as absence. Search is free text rather than an
exact id lookup, so an id-shaped query returns rows that are not the entry asked for. Every
search hit carries an `emdb_id`. The map advertises `Accept-Ranges: bytes` with a plausible
`Content-Length`.

**Observed values**, measured 2026-12-29 and expected to drift: the resolution 3.4 Å, the
159,549 particles, the C1 symmetry and the 0.08 contour are fixed properties of this released
entry and should not move, but the schema `version` (3.0.11.7), the hit counts in lines 7 and 8,
the neighbouring accessions in line 7 and the map's exact byte length can all change. **The
25/5 split in line 8 will drift as entries are deposited** — the block asserts only that *some*
map-only entry is present, not how many, because the count is a measurement and the existence
of the class is the claim. Line 7 likewise asserts only that *some* row is not the entry asked
for, never which rows — deliberately, because the ranking is not even stable between calls: two
requests for the same query minutes apart returned `EMD-30611` and `EMD-69461` as the first row. A changed schema version is drift to investigate, not a failure.

**What a passing run does not prove.** Line 8 reads one page of 25 hits for a single query; it
shows that map-only entries exist and are reachable, not their share of the archive. The
validation report is checked for reachability under **Get the files** and is not parsed here —
the independent resolution assessment it carries is deliberately outside this page's claims.

## Sources

- EMDB entry and search API — `https://www.ebi.ac.uk/emdb/api/entry/EMD-3061`
- EMDB deposition and release policies — `https://www.ebi.ac.uk/emdb/documentation/policies`
- EMBL-EBI terms of use — `https://www.ebi.ac.uk/about/terms-of-use`
- Public file tree — `https://ftp.ebi.ac.uk/pub/databases/emdb/structures/EMD-3061/`
