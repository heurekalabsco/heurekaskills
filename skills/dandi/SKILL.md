---
name: dandi
description: Query the DANDI Archive — the NIH BRAIN Initiative archive of cellular neurophysiology (spike-sorted units, patch clamp, optical physiology) stored as NWB and OME-Zarr. Find dandisets by technique, species or measured variable, count subjects and sessions from metadata alone, and read inside an NWB file over HTTP byte ranges without downloading it. Data is per-dandiset CC-BY-4.0 or CC0-1.0.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [neuroscience, electrophysiology, nwb, brain-initiative, archive]
covers: [neurophysiology, electrophysiology, ephys, spike sorting, sorted units, single unit, extracellular recording, neuropixels, patch clamp, current clamp, voltage clamp, intracellular, local field potential, lfp, two-photon microscopy, calcium imaging, optical physiology, light-sheet, nwb, neurodata without borders, hdf5, ome-zarr, zarr, bids, mouse, rat, human, macaque, zebra finch, hippocampus, cortex, visual cortex, thalamus, brain, neuron, electrode, behavior, brain initiative, dandiset, spikes, session, subject, optogenetics, anesthesia, sleep, place cells]
papers: [PMID:41402353, PMID:36193886, PMID:39293939]
access: [open]
datasets: [https://api.dandiarchive.org/api/dandisets/000003/versions/0.261122.2143/info/]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2027-01-01
  against: DANDI API 1.3.3 / schema 0.7.0 / h5py 3.16.0 / remfile 0.1.17 / Python 3.13
  executed: 8
  unverified: 0
---

# DANDI Archive

DANDI (Distributed Archives for Neurophysiology Data Integration) is the NIH BRAIN
Initiative archive for **cellular-scale** neurophysiology — extracellular spike recordings,
intracellular current and voltage clamp, and optical physiology — stored as NWB (Neurodata
Without Borders), BIDS and OME-Zarr. Measured 2027-01-01 — 1,264 dandisets under
management, 495 of them published with per-version DOIs, 3.70 PB of data.

**Nothing here needs an account, a key or a data-use agreement.** Every call below is
anonymous; responses carry `x-request-username: AnonymousUser`. The bulk object store is
anonymously readable too, so even the file reads need no credentials. Credentials are
needed only to upload, or to list your own and embargoed dandisets — none of which this
skill does.

**The data's licence is per-dandiset, and the archive restricts the allowed set to two
permissive licences.** DANDI's own documentation offers depositors only CC-BY-4.0
("may be used for any purpose (even commercial ones)") and CC0-1.0, and the API states
the same set machine-readably as `instance_config.licenses`. A full census of all 495
published versions on 2027-01-01 found **495 of 495 permissive** — 458 CC-BY-4.0, 36
CC0-1.0, 1 dual — with no exceptions. Unpublished drafts are a different matter and a
handful still carry a non-commercial licence, so the filter in *Screening licences* below
is not decoration. Metadata records carry a separate blanket CC0 waiver. The frontmatter
`license` above is the licence of **this page**, never the data's.

## What DANDI holds, and what it does not

DANDI is cells, not voxels. Its controlled `measurementTechnique` vocabulary contains no
neuroimaging terms at all — measured 2027-01-01 across the visible archive:

| search | dandisets |
|---|---|
| `technique:"spike sorting"` | 191 |
| `variable:Units` | 191 |
| `technique:"current clamp"` | 71 |
| `technique:"two-photon microscopy"` | 64 |
| `technique:mri` | 0 |
| `technique:"magnetic resonance imaging"` | 0 |
| `technique:electroencephalography` | 0 |

Those counts are the whole **visible** archive. Restricting to published, non-empty
dandisets — the citable core — cuts spike sorting to 154, so say which population a count
describes.

Two words mislead. **BIDS** here means microscopy and ephys BIDS (`micr/` folders,
`*_SPIM.ome.zarr`), not fMRI BIDS. **OpenNeuro** appears only as a cited `relatedResource`
on a few dandisets, never as mirrored content. If the question is fMRI, MRI or EEG, DANDI
is the wrong archive.

## The scale of the archive, and the number you should not quote

```python
import json, urllib.request

def gj(url):
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as fh:
        return json.load(fh)

API = "https://api.dandiarchive.org/api"
stats = gj(f"{API}/stats/")
info = gj(f"{API}/info/")
listed = gj(f"{API}/dandisets/?page_size=1000")

print("allowed licences  ", info["instance_config"]["licenses"])
print("API version       ", info["version"], "schema", info["schema_version"])
print("dandisets (stats) ", stats["dandiset_count"])
print("published (stats) ", stats["published_dandiset_count"])
print("anonymously listed", listed["count"], "- next page:", listed["next"])
print("invisible to you  ", stats["dandiset_count"] - listed["count"], "embargoed or withdrawn")
print("total bytes       ", stats["size"])
```

The listing under-reports the catalogue and **nothing in the response says so**. The
difference is embargoed dandisets, and `embargo_status` reads `OPEN` on every row the
listing does return, so there is no in-band signal that anything is hidden. Report the
listed count as *visible* dandisets, never as the size of the archive.

## Finding dandisets

`?search=` accepts structured operators over the metadata facets — `technique:`,
`variable:`, `species:`, `approach:` — plus free text. An **unknown** operator is refused
with 400 rather than ignored, which is the good case.

```python
import json, urllib.request, urllib.parse

def gj(url):
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as fh:
        return json.load(fh)

API = "https://api.dandiarchive.org/api"

def find(query, published_only=True, non_empty=True):
    q = urllib.parse.urlencode({"search": query, "page_size": 1000,
                                **({"draft": "false"} if published_only else {}),
                                **({"empty": "false"} if non_empty else {})})
    rows, url = [], f"{API}/dandisets/?{q}"
    while url:                       # page_size is clamped server-side, so follow next
        page = gj(url)
        rows += page["results"]
        url = page.get("next")
    return rows

hits = find('technique:"spike sorting"')
print(f'{len(hits)} published, non-empty dandisets declare spike sorting')
print('(the table above counts the whole visible archive, drafts and empty shells included)')
for r in hits[:5]:
    v = (r.get("most_recent_published_version") or {})
    print(f'  {r["identifier"]}  v{v.get("version")}  {v.get("asset_count")} assets  {v.get("name","")[:58]}')
```

Two things to keep straight. A **zero is a fact about metadata completeness**, not about the
archive: many dandisets declare no `approach`, `variableMeasured` or `species` at all,
because those facets derive from asset metadata that failed DANDI's own validation. Say
"191 dandisets *declare* spike sorting" and name the blind spot. And there is **no licence
operator** — `?search=license:CC0-1.0` returns 400, and the free-text fallback
`?search=CC0-1.0` matches dandisets whose metadata contains no such string. Read
`metadata.license` per dandiset instead; it is one call and it is authoritative.

## Reading one dandiset

Pin a published version. `most_recent_published_version.version` is immutable and citable;
`draft` is not versioned and the archive says so in its own policies — "the data or metadata
are neither versioned, nor guaranteed to persist".

```python
import json, urllib.request

def gj(url):
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as fh:
        return json.load(fh)

API = "https://api.dandiarchive.org/api"
DANDISET, VERSION = "000003", "0.261122.2143"

meta = gj(f"{API}/dandisets/{DANDISET}/versions/{VERSION}/info/")["metadata"]
summary = meta["assetsSummary"]
print(meta["name"])
print("  licence  ", meta["license"], " DOI", meta["doi"])
print("  subjects ", summary["numberOfSubjects"], "files", summary["numberOfFiles"],
      "bytes", summary["numberOfBytes"])
print("  species  ", [s["name"] for s in summary.get("species", [])])
print("  measured ", summary.get("variableMeasured"))

# Subject records live on ASSET metadata, not on the version metadata. The version
# document has no wasAttributedTo key at all -- reading it there yields None, silently.
subjects, total, url = {}, 0, f"{API}/dandisets/{DANDISET}/versions/{VERSION}/assets/?metadata=true&page_size=1000"
while url:
    page = gj(url)
    for asset in page["results"]:
        total += 1
        for p in (asset.get("metadata") or {}).get("wasAttributedTo") or []:
            if p.get("schemaKey") == "Participant":
                subjects[p.get("identifier")] = (p.get("sex") or {}).get("name")
    url = page.get("next")

print("  assets paged       ", total, "== summary numberOfFiles:", total == summary["numberOfFiles"])
print("  distinct subjects  ", len(subjects), "sexes:", sorted({s for s in subjects.values() if s}))
```

443 KB of JSON fully characterises 1.89 TB of recordings, and the two counts agree. On
**published** versions that agreement is reliable — `asset_count` equalled
`assetsSummary.numberOfFiles` for 495 of 495 published versions on 2027-01-01. On
**drafts** it is not: the summary is separately maintained and goes stale, and dandiset
`000486` reports 36 assets with `numberOfFiles: 0`. One more reason to pin a published
version.

## Screening licences

Do this before you build anything on a set of dandisets, and do it defensively. `license`
is *usually* a list of SPDX strings, sometimes a bare string, and sometimes absent.

```python
import json, urllib.request, urllib.error

def gj(url):
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as fh:
        return json.load(fh)

PERMISSIVE = {"spdx:CC0-1.0", "spdx:CC-BY-4.0"}

def licences_of(dandiset, version):
    meta = gj(f"https://api.dandiarchive.org/api/dandisets/{dandiset}/versions/{version}/info/")["metadata"]
    raw = meta.get("license")
    if isinstance(raw, str):         # 001185 and 001186 return a bare string
        raw = [raw]
    return list(raw or [])           # absent or [] -> empty, which must EXCLUDE

def permissive(dandiset, version):
    lic = licences_of(dandiset, version)
    return bool(lic) and all(item in PERMISSIVE for item in lic)

for dandiset, version in [("000003", "0.261122.2143"), ("001185", "draft"),
                          ("000106", "draft"), ("000107", "draft")]:
    raw = gj(f"https://api.dandiarchive.org/api/dandisets/{dandiset}/versions/{version}/info/")["metadata"].get("license")
    print(f"  {dandiset} {version:15} raw={type(raw).__name__:5} {str(licences_of(dandiset, version)):24} "
          f"permissive={permissive(dandiset, version)}")
```

Two failure modes this avoids. `metadata["license"][0]` on a bare string yields the single
character `"s"`, and `"spdx:CC-BY-4.0" in metadata["license"]` is `True` for both a list and
a bare string — so the naive membership test passes for the wrong reason while index access
fails silently. And `.get("license", [])` returns a falsy value for an absent key that is
indistinguishable from having checked and found nothing: **absent means exclude**, never
"probably fine".

## Get the files

An asset's bytes are reachable two ways. `/download/` answers 302 with a presigned S3 URL
that carries `X-Amz-Expires=21600` — six hours — so it must never be cached or written into
a manifest. The **unsigned** object URL is derivable from the asset's `blob` UUID, is
publicly readable, serves byte ranges, and does not expire.

```python
import json, urllib.request, urllib.error

def gj(url):
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as fh:
        return json.load(fh)

API = "https://api.dandiarchive.org/api"
DANDISET, VERSION = "000003", "0.261122.2143"

rows, url = [], f"{API}/dandisets/{DANDISET}/versions/{VERSION}/assets/?page_size=1000"
while url:
    page = gj(url)
    rows += page["results"]
    url = page.get("next")

def unsigned_url(blob):
    return f"https://dandiarchive.s3.amazonaws.com/blobs/{blob[0:3]}/{blob[3:6]}/{blob}"

smallest = min(rows, key=lambda r: r["size"])
target = unsigned_url(smallest["blob"])
print(smallest["path"])
print("  size", smallest["size"], "bytes")
print("  url ", target)

# Range support, which is what makes the partial reads in the next section possible.
req = urllib.request.Request(target, headers={"Range": "bytes=0-7"})
with urllib.request.urlopen(req, timeout=90) as fh:
    head, status = fh.read(), fh.status
print("  HTTP", status, "first 8 bytes:", head.hex(), "= HDF5 signature:", head == b"\x89HDF\r\n\x1a\n")

# To fetch a whole file, stream it to disk rather than into memory -- these run to
# gigabytes each. Uncomment deliberately; the smallest asset here is still 2.7 GB.
# with urllib.request.urlopen(target, timeout=600) as src, open("asset.nwb", "wb") as out:
#     while chunk := src.read(8 << 20):
#         out.write(chunk)
```

The `dandi` command-line client (Apache-2.0, on PyPI) does the same job with resume and
checksum verification, and is the better choice for a whole dandiset — `dandi download
DANDI:000003/0.261122.2143`. Reach for the URLs above when you want selected files, or
ranges rather than files.

## Reading inside an NWB file without downloading it

Because the object store serves ranges anonymously, HDF5 can be read in place. This is the
difference between answering "how many sorted units are in this session" in seconds and
downloading 2.7 GB to find out.

```bash
pip install --quiet h5py remfile
python -c "import h5py, remfile; print('h5py', h5py.__version__)"
```

```python
import json, urllib.request
import h5py, remfile

def gj(url):
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as fh:
        return json.load(fh)

API = "https://api.dandiarchive.org/api"
rows, url = [], f"{API}/dandisets/000003/versions/0.261122.2143/assets/?page_size=1000"
while url:
    page = gj(url)
    rows += page["results"]
    url = page.get("next")

asset = min(rows, key=lambda r: r["size"])
blob = asset["blob"]
target = f"https://dandiarchive.s3.amazonaws.com/blobs/{blob[0:3]}/{blob[3:6]}/{blob}"

with h5py.File(remfile.File(target), "r") as f:
    print("file      ", asset["path"], f'({asset["size"]} bytes on the server)')
    print("nwb_version", f.attrs.get("nwb_version"))
    print("groups    ", sorted(f.keys()))
    print("subject   ", f["general/subject/subject_id"][()].decode(),
          "|", f["general/subject/species"][()].decode())
    print("units     ", f["units/id"].shape[0], "sorted units")
    print("unit cols ", sorted(f["units"].keys())[:6])
```

`remfile` fetches only the HDF5 chunks h5py asks for. `pynwb` (BSD-3-Clause) will open the
same handle if you want the NWB object model rather than raw groups; it is a heavier
dependency and is not needed to count units or read subject metadata.

**OME-Zarr is the other half of the archive and it is permanently draft.** DANDI states
that dandisets holding Zarr assets cannot be published, so the optical-physiology and
light-sheet tail has no published version to pin. Advice to "use only published versions"
silently deletes that corpus — say which you are excluding rather than letting it vanish.

## Traps

**A version-scoped asset URL resolves assets globally by UUID, and will serve another
dandiset's data with 200.** This is the one that manufactures false provenance. Asking
`/dandisets/000003/versions/draft/assets/<uuid>/info/` for a UUID belonging to dandiset
`000006` returns **200** with 000006's file, and the matching `/download/` returns **302**
handing you 000006's bytes under a 000003 URL. An `asset_id` from an older published version
likewise resolves under `versions/draft/` even though it is not in draft. **Never use a
version-scoped asset URL to assert membership** — page the version's asset list and test set
membership.

**`asset_id` is not stable across versions even when the path is identical.** Dandiset
`000003` at `0.260218.2052` and `0.261122.2143` both hold 101 assets under byte-identical
paths, with **zero overlap** in `asset_id` and zero in `blob`, and all 101 sizes differ — the
dandiset was re-converted and re-uploaded. One file is 11,694,713,998 bytes in the older
version and 5,607,165,057 in the newer. Path is a label, not a content key; the key is
`blob` plus a pinned version, and a cached path-to-asset_id map rots silently.

**401 and 404 are different answers and only one of them means "no such dandiset".** An
embargoed dandiset returns 401 from every API path — it exists, is not yours, and embargo is
time-limited by policy, so the right reading is "come back later". A genuinely absent id
returns 404. Conflating them turns an access restriction into a false claim of absence. The
web UI is no help: `https://dandiarchive.org/dandiset/000234` returns **200 with a 1.7 KB
client-rendered shell** while every API path for it returns 401, so "I checked the URL and it
exists" proves nothing about any DANDI page.

**Ids are zero-padded to exactly six digits, and the 404 arrives in two media types.**
`DANDI:3` from a paper must become `000003`. A well-formed but absent id (`999999`) returns
404 with a JSON body; a malformed one (`3`, `abcdef`, `versions/nonsense`) returns 404 with
an **HTML** body, so `response.json()` raises instead of returning a detail object. Branch on
status, never on a parsed body.

**An unrecognised query parameter is ignored and returns everything.** `?bogus=1` on the
asset list answers 200 with the full unfiltered count — a typo'd filter reads as a successful
filtered query. A malformed `glob` is worse: `?glob=[` and `?glob={a,b}` answer 200 with
`count: 0`, so a syntax error reads as "no such files". `glob` is case-insensitive and `path`
is a directory-prefix filter rather than an exact match. `page_size` is clamped server-side —
always follow `next`.

**Draft diverges from published, sometimes by an order of magnitude.** Comparing the two on
2027-01-01, 12 of 495 published dandisets have a draft that differs in asset count; dandiset
`001333` is 52 assets published against 1,304 in draft. Default to the published version and
label anything read from draft as unversioned.

**Do not read the licence off `dandiarchive.org`, and do not echo metadata verbatim.** The
web app returns a ~1 KB client-rendered shell for `/terms/` with no terms text in it; the
real, static text is on the documentation site. And dandiset metadata embeds third-party
**contributor email addresses** in plain text under `contributor` and
`metadata.access[].contactPoint.email`. Pretty-printing a metadata document into a report or
a prompt republishes personal contact details supplied for a different purpose — strip
`email` keys before display.

**The DOI is per-version and there is no concept DOI.**
`https://doi.org/10.48324/dandi.000003/0.261122.2143` resolves with 302;
`https://doi.org/10.48324/dandi.000003` returns **404**. Stripping the version off a cited
DANDI DOI breaks the link.

**There is no archive-wide asset search.** `/api/assets/` returns 404. Any cross-archive
question about files means iterating the non-empty dandisets and paginating each — minutes,
not milliseconds, and worth caching. No rate limiting was observed across the several
thousand anonymous requests this page was verified with, and no `x-ratelimit-*` or
`retry-after` headers appear on any response, but retry transient connection resets.

**Retention has a stated horizon.** DANDI's policies put it at "the lifetime of the NIH
award, which currently expires in April 2029". A skill or a methods section asserting
permanence is asserting more than the archive does.

## Try it

**Data.** Dandiset `000003` at published version `0.261122.2143` — 16 mouse subjects, 101
NWB files, 1.89 TB of hippocampal recordings — read entirely from metadata, plus the
adjacent published version `0.260218.2052` of the same dandiset for the cross-version
identity check, plus dandiset `000006` to reproduce the global-UUID resolution trap.
CC-BY-4.0, no account required. Declared in `datasets:` is the version info endpoint, which
is a plain GET and immutable once published; the asset and search endpoints this page also
uses fail with it when DANDI genuinely fails. Last confirmed reachable 2027-01-01. Standard
library only — nothing to install.

**Run.**

```python
import json, urllib.request, urllib.error

def gj(url):
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as fh:
        return json.load(fh)

def status_of(url):
    try:
        req = urllib.request.Request(url, headers={"Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=90) as fh:
            return fh.status
    except urllib.error.HTTPError as e:
        return e.code

checks = []
def ok(cond, what):
    print(("  ok   " if cond else "  FAIL ") + what)
    checks.append((bool(cond), what))

API = "https://api.dandiarchive.org/api"
NEW, OLD = "0.261122.2143", "0.260218.2052"

def assets(dandiset, version):
    rows, url = [], f"{API}/dandisets/{dandiset}/versions/{version}/assets/?page_size=1000"
    while url:
        page = gj(url)
        rows += page["results"]
        url = page.get("next")
    return rows

# 1. The archive allows only two licences, and this dandiset carries one of them.
info = gj(f"{API}/info/")
meta = gj(f"{API}/dandisets/000003/versions/{NEW}/info/")["metadata"]
print("allowed licences:", sorted(info["instance_config"]["licenses"]))
print("000003 licence:  ", meta["license"], "| DOI", meta["doi"])
ok(sorted(info["instance_config"]["licenses"]) == ["spdx:CC-BY-4.0", "spdx:CC0-1.0"],
   "archive allows exactly CC-BY-4.0 and CC0-1.0")
ok(meta["license"] == ["spdx:CC-BY-4.0"], "000003 is CC-BY-4.0")

# 2. Metadata alone characterises the whole dandiset, and the two counts agree.
summary = meta["assetsSummary"]
new = assets("000003", NEW)
print(f'subjects {summary["numberOfSubjects"]}  files {summary["numberOfFiles"]}  '
      f'bytes {summary["numberOfBytes"]}')
print("assets paged:", len(new), "| sum of sizes:", sum(a["size"] for a in new))
ok(len(new) == summary["numberOfFiles"], "paged asset count equals assetsSummary.numberOfFiles")
ok(sum(a["size"] for a in new) == summary["numberOfBytes"],
   "per-asset sizes sum to assetsSummary.numberOfBytes")

# 3. Subject records are on ASSET metadata; the version document has no wasAttributedTo.
ok(meta.get("wasAttributedTo") is None, "version metadata carries no wasAttributedTo")
subjects = {}
url = f"{API}/dandisets/000003/versions/{NEW}/assets/?metadata=true&page_size=1000"
while url:
    page = gj(url)
    for asset in page["results"]:
        for p in (asset.get("metadata") or {}).get("wasAttributedTo") or []:
            if p.get("schemaKey") == "Participant":
                subjects[p.get("identifier")] = (p.get("sex") or {}).get("name")
    url = page.get("next")
print("distinct subjects from asset metadata:", len(subjects),
      "| sexes:", sorted({s for s in subjects.values() if s}))
ok(len(subjects) == summary["numberOfSubjects"], "subject union matches numberOfSubjects")

# 4. Path is a label, not a content key -- same paths, no shared asset_id or blob.
old = assets("000003", OLD)
paths_match = {a["path"] for a in old} == {a["path"] for a in new}
shared_ids = {a["asset_id"] for a in old} & {a["asset_id"] for a in new}
shared_blobs = {a["blob"] for a in old} & {a["blob"] for a in new}
print(f"across {OLD} and {NEW}: paths identical {paths_match}, "
      f"shared asset_id {len(shared_ids)}, shared blob {len(shared_blobs)}")
ok(paths_match and not shared_ids and not shared_blobs,
   "identical paths across two published versions share no asset_id or blob")

# 5. A version-scoped asset URL resolves UUIDs globally -- it cannot prove membership.
foreign = gj(f"{API}/dandisets/000006/versions/draft/assets/?page_size=1")["results"][0]
served = gj(f"{API}/dandisets/000003/versions/draft/assets/{foreign['asset_id']}/info/")
print("000006 asset requested under 000003: HTTP 200, path", served["path"])
ok(served["path"] == foreign["path"], "a 000006 asset resolves under a 000003 version URL")
ok(foreign["asset_id"] not in {a["asset_id"] for a in assets("000003", "draft")},
   "that asset is genuinely absent from 000003 draft")

# 6. 401 means embargoed, 404 means absent, and the web UI 200s for anything.
embargoed, absent = status_of(f"{API}/dandisets/000234/"), status_of(f"{API}/dandisets/999999/")
print("embargoed 000234:", embargoed, "| absent 999999:", absent,
      "| web UI 000234:", status_of("https://dandiarchive.org/dandiset/000234"))
ok(embargoed == 401, "an embargoed dandiset answers 401")
ok(absent == 404, "an absent dandiset answers 404")

# 7. A typo'd filter returns everything; a malformed glob returns nothing.
bogus = gj(f"{API}/dandisets/000003/versions/{NEW}/assets/?bogus=1")["count"]
badglob = gj(f"{API}/dandisets/000003/versions/{NEW}/assets/?glob=[")["count"]
print("?bogus=1 count:", bogus, "| ?glob=[ count:", badglob)
ok(bogus == summary["numberOfFiles"], "an unknown query parameter returns the full count")
ok(badglob == 0, "a malformed glob returns zero rows")

failed = [what for good, what in checks if not good]
print(f"\n{len(checks)} checks ran, {len(failed)} failed")
if failed:
    print("FAILED: " + "; ".join(failed))
raise SystemExit(1 if failed or not checks else 0)
```

**Expect.**

Invariants — these hold whatever DANDI's contents are, and a failure means this page is
wrong:

- The archive's `instance_config.licenses` is exactly CC-BY-4.0 and CC0-1.0.
- On a published version, the paged asset count equals `assetsSummary.numberOfFiles`, and the
  per-asset sizes sum to `numberOfBytes` exactly.
- Subject records are reachable only through asset metadata; the version document carries no
  `wasAttributedTo`.
- A version-scoped asset URL serves an asset belonging to a **different** dandiset with 200.
- An embargoed id answers 401 and an absent id answers 404, while the web UI answers 200 for
  both.
- An unknown query parameter returns the full unfiltered count; a malformed `glob` returns
  zero.

Observed 2027-01-01 — these move if DANDI re-converts a dandiset or lifts an embargo, so
treat a mismatch as drift to investigate, not as a bug:

```
allowed licences: ['spdx:CC-BY-4.0', 'spdx:CC0-1.0']
000003 licence:   ['spdx:CC-BY-4.0'] | DOI 10.48324/dandi.000003/0.261122.2143
  ok   archive allows exactly CC-BY-4.0 and CC0-1.0
  ok   000003 is CC-BY-4.0
subjects 16  files 101  bytes 1887654877938
assets paged: 101 | sum of sizes: 1887654877938
  ok   paged asset count equals assetsSummary.numberOfFiles
  ok   per-asset sizes sum to assetsSummary.numberOfBytes
  ok   version metadata carries no wasAttributedTo
distinct subjects from asset metadata: 16 | sexes: ['Male']
  ok   subject union matches numberOfSubjects
across 0.260218.2052 and 0.261122.2143: paths identical True, shared asset_id 0, shared blob 0
  ok   identical paths across two published versions share no asset_id or blob
000006 asset requested under 000003: HTTP 200, path sub-anm369962/sub-anm369962_ses-20170309.nwb
  ok   a 000006 asset resolves under a 000003 version URL
  ok   that asset is genuinely absent from 000003 draft
embargoed 000234: 401 | absent 999999: 404 | web UI 000234: 200
  ok   an embargoed dandiset answers 401
  ok   an absent dandiset answers 404
?bogus=1 count: 101 | ?glob=[ count: 0
  ok   an unknown query parameter returns the full count
  ok   a malformed glob returns zero rows

13 checks ran, 0 failed
```

The block prints its own check count and exits non-zero if any check fails, so a run that
dies early cannot be mistaken for a pass.

And from the streaming section, against the smallest asset of that version
(2,792,081,206 bytes on the server, of which a few hundred kilobytes are read):

```
nwb_version 2.11.0
groups     ['acquisition', 'analysis', 'file_create_date', 'general', 'identifier',
            'intervals', 'processing', 'session_description', 'session_start_time',
            'specifications', 'stimulus', 'timestamps_reference_time', 'units']
subject    YutaMouse41 | Mus musculus
units      23 sorted units
```

## Sources

- API root and OpenAPI schema — `https://api.dandiarchive.org/api/info/`,
  `https://api.dandiarchive.org/swagger/`
- Data licences — `https://docs.dandiarchive.org/user-guide-sharing/data-licenses/`
- General policies and terms of use, including the metadata CC0 waiver, the unversioned-draft
  statement and the retention horizon — `https://docs.dandiarchive.org/terms-policies/`
- NWB format — `https://nwb-overview.readthedocs.io/`
- `dandi` client — `https://pypi.org/project/dandi/` (Apache-2.0)
