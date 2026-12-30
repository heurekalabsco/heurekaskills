---
name: pdb-redo
description: Read PDB-REDO's re-refined model for a PDB entry and the deposited-versus-final delta that comes with it — R-free, Ramachandran and rotamer Z-scores, atomic bumps, per-residue real-space R and per-ligand RMSD — then retrieve the coordinates. 201,387 entries, those with deposited reflection data; no key, no account, and the databank is free for commercial use.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, structural-biology, crystallography, model-quality]
covers: [pdb-redo, re-refinement, rerefined structure, improved coordinates, model quality, structure validation, validation report, r-free, rfree, r-factor, ramachandran, rotamer, real-space r, rsr, atomic clashes, bumps, side-chain flip, water deletion, occupancy, b-factor, tls, anisotropic refinement, x-ray crystallography, electron diffraction, structure factors, reflection data, mmcif, mtz, map coefficients, ligand geometry, ligand validation, ediam, opia, docking receptor, protein structure, legacy pdb entry]
papers: [PMID:22477769, PMID:22505269, PMID:25075342, PMID:26869101, PMID:29168245, PMID:30084395, PMID:34473084]
access: [open]
datasets: ["https://pdb-redo.eu/db/1cbs/data.json", "https://pdb-redo.eu/db/1cbs/pdbe.json", "https://pdb-redo.eu/db/1cbs/1cbs_ligval.json", "https://pdb-redo.eu/db/1cbs/1cbs_final.cif", "https://pdb-redo.eu/db/9xyz/data.json", "https://pdb-redo.eu/db/9xyz/pdbe.json", "https://pdb-redo.eu/db/1ubq/data.json"]
allowed-tools: Read, Write, Bash
verified:
  date: 2026-12-30
  against: PDB-REDO databank at pdb-redo.eu read over plain HTTPS with no key, no account and no cookie / 201,387 latest-version entries at the time of the run, of which 201,120 X-ray and 267 electron diffraction / entry 1cbs at properties.VERSION 8.23, TIME 2026-11-25 / entry 9xyz at 8.2 / server libzeep 9.0.0 / Python 3.14 standard library only, curl 8.14
  executed: 6
  unverified: 0
---

# PDB-REDO — the re-refined model, and what changed

[PDB-REDO](https://pdb-redo.eu/) re-refines, rebuilds and re-validates every PDB
entry that has **deposited reflection data**, and publishes the result as a
parallel databank: new coordinates, new map coefficients, and a per-entry record
of what moved.

It answers a question the PDB archive does not: *is the deposited model the best
model the experimental data support, and what changed when it was re-refined?*
For `1cbs` the deposited header reports R 0.2 / R-free 0.237; the PDB-REDO final
model reports R 0.1585 / R-free 0.191, with 7 residues significantly improved in
real-space R and none deteriorated, atomic bumps down from 9 to 5, and the
retinoic acid ligand shifted 0.148 Å.

**The boundary against the neighbouring skills is clean, and none substitutes
for another.** `rcsb-pdb` answers *which* structure exists and retrieves the
deposited files; PDB-REDO is strictly downstream of it — a different, improved
copy of the coordinates for a subset of those entries, plus the delta. It is not
a search index over the PDB and has no concept of a computed model.
`pdbe-sifts` answers *which residue maps to which UniProt position*; PDB-REDO
cannot answer that at all, because its coordinate file carries no `_struct_ref`
category (checked below). So: `rcsb-pdb` for identity and retrieval,
`pdbe-sifts` for residue mapping, this skill for model quality and the
before-and-after numbers. A reader doing structure-based work usually needs all
three.

## Terms of use

The databank files are published under a **bespoke permissive usage policy**,
not a named licence. Read at `https://pdb-redo.eu/license` on 2026-12-30, which
is server-rendered HTML an automated client can fetch:

> Data files contained in the PDB-REDO databank […] are free of all copyright
> restrictions and made fully and freely available for both non-commercial and
> commercial use. Users of the data should attribute PDB-REDO and the original
> authors of that structural data.

Three things follow, and they are the ones that matter in practice.

- **Commercial use is named explicitly**, so it rests on the text rather than on
  inference. Redistribution in original form is unrestricted; redistribution of
  *modified* files requires that the parent file be attributed.
- **No SPDX identifier.** The statement is CC0-equivalent in substance, but
  PDB-REDO names neither CC0 nor any other licence, so record it as a bespoke
  policy rather than labelling it `CC0-1.0` in a provenance field.
- **The parent entries defer to the PDB**, whose own usage policy
  (`https://www.wwpdb.org/about/usage-policies`, read the same day) puts the
  archive under the CC0 1.0 Universal Public Domain Dedication. The deferral
  resolves clean — nothing restricted is being carried downstream.

Attribute PDB-REDO *and* the depositors of the original structure. The
`version:` keyword inside the frontmatter above is this skill's own version; the
PDB-REDO pipeline version for an entry is `properties.VERSION` and nothing else.

One document is worth reading and not confusing with the licence. The
acceptable-use policy at `https://pdb-redo.eu/privacy-policy` limits use "for
the purpose of scientific research, education and engagement with the general
public" — that governs the **website and the job-submission server**, which are
services, not the databank files, whose own licence says "commercial use" in so
many words. The two documents are about different objects. A commercial
consumer who wants to be past argument should mirror over rsync, which the data
licence names as a distribution channel, rather than leaning on the live site.

## Access, and the one surface this skill will not touch

No key, no account, no cookie, no CSRF token and no click-through for anything
under `/db` or `/archive`. Every request in this page was made anonymously.

**Do not use `/api/run`.** What PDB-REDO's `/api-doc` calls "the API" is the
*job submission* service — send your own reflection data, get a re-refinement
back — and it needs an account at `/token` plus request signing. That is a
credentialed service and this skill documents none of it. The open,
credential-free surface is the per-entry file tree at `/db/<pdbid>/` and the
query endpoints under `/archive`.

Two practical notes on the open surface, both measured rather than assumed. Ten
rapid sequential GETs returned 200 with no throttling and **no rate-limit header
of any kind**; there is also **no `ETag` and no `Last-Modified`**, and file
responses are chunked with no `Content-Length`, so you can neither size a
download before starting it nor do cheap change detection. Staleness is checked
by re-reading `properties.VERSION` and `TIME`. And whole-corpus mirroring over
HTTP is not viable at 201,387 entries each carrying multi-megabyte MTZ files —
use rsync for a subset, per-entry HTTP for a handful.

## Coverage is not the whole PDB

PDB-REDO needs deposited structure factors, and thousands of legacy entries have
none. Measured on 2026-12-30:

| | entries |
|---|---|
| PDB-REDO, latest version of each entry | 201,387 |
| of which `EXPTYP` is `X-ray` | 201,120 |
| of which `EXPTYP` is `ED` (electron diffraction) | 267 |
| RCSB, `X-RAY DIFFRACTION` | 210,411 |
| RCSB, `ELECTRON CRYSTALLOGRAPHY` | 298 |

So about **95.6%** of the diffraction archive, short by roughly 9,300 entries.
`1crn` and `4hhb` are both `X-RAY DIFFRACTION` at RCSB and are both absent here,
reported as "No reflection data available". Two corollaries worth stating
plainly: *"X-ray in the PDB" does not imply "in PDB-REDO"*, and PDB-REDO is not
X-ray only — the correct boundary is **entries with deposited reflection data**.
NMR (`1d3z`) and cryo-EM (`6vxx`) are absent by construction.

One flag to leave alone: `latest:false` in an `/archive` query counts
**versions**, not entries — 475,119 against 201,387. Flipping it to "get
everything" inflates the catalogue 2.4-fold.

## Read one entry's verdict

Two files answer the question. `data.json` carries the full property set;
`pdbe.json` carries PDB-REDO's own two summary figures.

The naming convention that makes `data.json` readable is a **prefix triple on a
shared stem**: `O…` is the original deposited model, `N…` the model after
restrained re-refinement, `F…` the final model. `OBUMPS` / `FBUMPS`, `OZRAMA` /
`FZRAMA`, `OCHI12` / `FCHI12`. The R-factors break that pattern and are named
`RFACT` / `RFREE` for the deposited values and `RFIN` / `RFFIN` / `SIGRFFIN` for
the final ones.

```python
import json, urllib.request

def entry(pdbid, name):
    """One PDB-REDO JSON file for one entry. The /db path is case-insensitive but
    everything else in this databank is not, so the id is lowercased once, here."""
    url = "https://pdb-redo.eu/db/%s/%s" % (pdbid.lower(), name)
    with urllib.request.urlopen(url, timeout=180) as r:
        return json.load(r)          # served as octet-stream; do not dispatch on content type

def verdict(pdbid):
    pdbid = pdbid.lower()
    p = entry(pdbid, "data.json")["properties"]
    s = entry(pdbid, "pdbe.json")
    print("%s  PDB-REDO %s, run %s  %s %s A  %s"
          % (pdbid, p.get("VERSION"), p.get("TIME"), p.get("EXPTYP"),
             p.get("URESO"), p.get("SPACEGROUP")))
    print("  R      %-9s -> %-9s" % (p.get("RFACT"), p.get("RFIN")))
    print("  R-free %-9s -> %-9s (sigma %s)"
          % (p.get("RFREE"), p.get("RFFIN"), p.get("SIGRFFIN")))
    for label, o, f in (("Ramachandran Z", "OZRAMA", "FZRAMA"),
                        ("rotamer Z     ", "OCHI12", "FCHI12"),
                        ("atomic bumps  ", "OBUMPS", "FBUMPS")):
        print("  %s %-9s -> %-9s" % (label, p.get(o), p.get(f)))
    print("  real-space R: %s residues improved, %s deteriorated"
          % (p.get("RSRB"), p.get("RSRW")))
    # PDB-REDO's own summary. Positive is better in both; the ranges it publishes
    # alongside them are the scales a reader should judge the size against.
    print("  fit to data   %+.4f sigma (range %s to %s)"
          % (s["ddatafit"]["zdfree"], s["ddatafit"]["range-lower"],
             s["ddatafit"]["range-upper"]))
    print("  geometry      %+.4f Z     (range %s to %s)"
          % (s["geometry"]["dzscore"], s["geometry"]["range-lower"],
             s["geometry"]["range-upper"]))

verdict("1cbs")
```

**Read the improvement, do not compute it.** The obvious formula gets the wrong
answer. For `1cbs`, `(RFREE - RFFIN) / SIGRFFIN` is `(0.237 - 0.191) / 0.0049` =
9.4, while PDB-REDO's published `zdfree` is **3.69**. The published figure is
computed against a recalculated baseline rather than the deposited header, which
is exactly the kind of detail a re-implementation gets wrong silently. Read
`pdbe.json`.

**And do not assume the delta is positive.** PDB-REDO re-refines everything, and
re-refinement does not always win. For `9xyz` the final R-free (0.2822) is
*higher* than the deposited one (0.27668), `zdfree` is **-0.45** and `dzscore`
is **-0.27**. A page, or an agent, that prints "PDB-REDO improved this
structure" unconditionally is wrong for that entry. The sign is a fact to
report, not an assumption to make.

## Is the entry there at all? — four answers, and only one is obvious

This is the part most likely to produce a quietly wrong client, because the HTTP
statuses do not line up with the meanings.

- **An uncovered entry returns HTTP 200 on the HTML route.** `GET /db/1crn` is
  200 with 3,776 bytes reading "Not in PDB-REDO — This entry was not found in
  PDB-REDO. The reason is No reflection data available." Treating "the page
  loaded" as "the entry exists" is wrong for every uncovered id. The reason
  string is genuinely useful, but you must parse for it.
- **The 404 body is misleading, and a malformed id gives 500 with the same
  body.** `/db/9zzz/data.json` is 404 with `{"error":"Internal server error, see
  log file for more info"}`. Any id whose length is not 4 — `/db/1cb/…`,
  `/db/notanid/…` — is **500** with the *byte-identical* body. So the message
  tells you nothing, and a client that retries on 5xx loops forever on a typo.
  Branch on the status and the id's shape, never on the message.
- **A retired entry 404s on its canonical paths while its data is still
  served.** `/db/2a01/data.json` returns a third 404 shape, a 56-byte bare
  `Not Found` page, while `/db/2a01` is 200 with the whole property set embedded
  in the HTML and `"status":{"ok":false}`. Its files live under a 9-hex version
  hash in `attic/`, and **attic filenames drop the pdbid prefix** —
  `/db/2a01/attic/2e86614fe/final.cif.gz` is 200 where
  `…/2a01_final.cif.gz` is 404.
- **Extended identifiers are rejected.** `pdb_00001cbs` is a 404. Send the bare
  four-character id.

```python
import json, re, urllib.error, urllib.request

def classify(pdbid):
    """Which of PDB-REDO's four answers an identifier gets. Returns a tuple of
    (verdict, detail). The order of the tests is the point: the id's own shape is
    checked before the network, because a malformed id and a missing entry are
    told apart by nothing the server sends."""
    if not (len(pdbid) == 4 and pdbid[0].isdigit() and pdbid.isalnum()):
        return ("malformed", "not a bare 4-character PDB id — the server answers "
                             "500 with the same body it uses for 404")
    pdbid = pdbid.lower()
    try:
        with urllib.request.urlopen(
                "https://pdb-redo.eu/db/%s/data.json" % pdbid, timeout=180) as r:
            version = json.load(r)["properties"].get("VERSION")
        return ("current", "PDB-REDO version %s" % version)
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise
        body = e.read()
    # 404 on data.json splits two ways, and the entry page is what separates them.
    with urllib.request.urlopen("https://pdb-redo.eu/db/%s" % pdbid, timeout=180) as r:
        page = r.read().decode("utf-8", "replace")
    if "Not in PDB-REDO" in page:
        # The reason sits inside an <em> and closes the paragraph, so strip the tags
        # rather than cutting at the first "<", which would return an empty string.
        tail = page.split("The reason is", 1)[1] if "The reason is" in page else ""
        tail = re.sub(r"<[^>]*>", "", tail.split("</p>", 1)[0])
        return ("not covered", " ".join(tail.split()).rstrip(".") or "no reason given")
    if b"<h1>Not Found</h1>" in body:
        return ("retired", "data served only under attic/<hash>/, filenames without "
                           "the pdbid prefix")
    return ("unknown", "404 on data.json and an entry page this code does not recognise")

for pdbid in ("1cbs", "1crn", "2a01", "1cb"):
    v, detail = classify(pdbid)
    print("%-8s %-12s %s" % (pdbid, v, detail))
```

## Fields that are null, and fields that are absent

`data.json` is a flat property bag whose contents depend on the pipeline version
that produced the entry, and a missing key is indistinguishable from a null one
if you only call `.get()`. **Read `properties.VERSION` first, then test for key
presence, not for a truthy value.**

Three concrete cases, all measured:

- **The deposited R-free is simply absent for legacy entries.** `1ubq`, `2ptc`
  and `1aki` all carry `RFREE: null` — their depositions predate R-free as a
  reported statistic. A naive before-and-after format prints `None -> 0.2195`.
  Report "not reported at deposition" instead, and never fill it with a zero.
- **The headline rebuild counters are null on recently reprocessed entries.**
  `NDROTA` (rotamers changed), `NWATDEL` (waters deleted) and `HBFLIP` are null
  for `1cbs` at version 8.23 and for `9xyz` at 8.2. They are not zero: `NBBFLIP`
  is a genuine `0` on the same entries. So "how many rotamers were corrected" is
  unavailable for the newest re-runs, and `0` is the wrong thing to print.
- **The published schema matches no single entry.** `/schema/data.json.schema`
  documents 208 properties; `1cbs` carries 210. Schema-driven deserialisation
  also drops the torsion block outright, because the schema names `rama_angles`
  while the served document delivers **`rama-angles`** with a hyphen.

```python
import json, urllib.request

PROBE = ("RFREE", "NDROTA", "NWATDEL", "HBFLIP", "NBBFLIP", "NSCBLT", "NLOOPS")

def shape(pdbid):
    url = "https://pdb-redo.eu/db/%s/data.json" % pdbid.lower()
    with urllib.request.urlopen(url, timeout=180) as doc:
        d = json.load(doc)
    p = d["properties"]
    # absent and null are different facts and are printed differently
    cells = []
    for k in PROBE:
        cells.append("%s=%s" % (k, "ABSENT" if k not in p
                                else ("null" if p[k] is None else p[k])))
    print("%-6s v%-6s %3d props  top-level %s" % (pdbid.lower(), p.get("VERSION"),
                                                  len(p), sorted(d.keys())))
    print("       " + "  ".join(cells))

for pdbid in ("1cbs", "1ubq", "3u9f"):
    shape(pdbid)
```

## Get the files

The per-entry tree at `/db/<pdbid>/` is the contract. **Compression is fixed per
filename and guessing wrong gives a 404** — there is no content negotiation:

| served uncompressed only | served gzipped only |
|---|---|
| `<id>_final.cif`, `<id>_final.pdb`, `<id>_final.mtz`, `<id>_final.json`, `<id>_ligval.json`, `data.json`, `pdbe.json`, `versions.json` | `<id>_0cyc.*`, `<id>_besttls.*` |

`<id>_final.cif.gz` is a 404; so is `<id>_0cyc.cif`. Also note `/db/<id>/` with a
trailing slash is a 404, and `data.txt` exists per entry but is one unlabelled
whitespace-delimited line of positional fields with `NA` for nulls — use the
JSON.

**What `<id>_final.cif` is not.** It is a trimmed refinement product, not a
drop-in replacement for the deposited entry. Enumerating its categories shows no
`_struct.title`, no `_citation`, no `_exptl` and no `_struct_ref`/`_struct_ref_seq`
— so title, experimental method, authors and the UniProt mapping must come from
`rcsb-pdb` or `pdbe-sifts`. It also carries non-standard `_dssp_*` and `_ccp4_*`
categories that a strict mmCIF validator may reject. And the identifier case
round-trips badly: the data block is `data_1CBS` and `_entry.id` is `1CBS`
uppercase, while `data.json` reports `"pdbid": "1cbs"`. Lowercase a bare id
before building a URL, and again after parsing a CIF.

This block leaves four files on disk — the re-refined coordinates, the map
coefficients, the property bag and the ligand validation — and reports the
ligand geometry delta that the coordinates are the reason for.

```python
import json, os, urllib.request

PDBID = "1cbs"                          # lowercase; the rest of the databank is case-sensitive
OUT = os.path.join(os.getcwd(), "pdb-redo-" + PDBID)
os.makedirs(OUT, exist_ok=True)

# (served name, local name). Compression is fixed per filename: asking for
# <id>_final.cif.gz, or for <id>_0cyc.cif without .gz, is a 404.
WANTED = (
    ("%s_final.cif" % PDBID,   "%s_final.cif" % PDBID),     # re-refined coordinates
    ("%s_final.mtz" % PDBID,   "%s_final.mtz" % PDBID),     # map coefficients
    ("data.json",              "data.json"),                # the property bag
    ("%s_ligval.json" % PDBID, "%s_ligval.json" % PDBID),   # per-ligand validation
)

for served, local in WANTED:
    url = "https://pdb-redo.eu/db/%s/%s" % (PDBID, served)
    # No Content-Length on these responses, so the size is only known once read.
    with urllib.request.urlopen(url, timeout=600) as r:
        blob = r.read()
    with open(os.path.join(OUT, local), "wb") as fh:
        fh.write(blob)
    print("%9d B  %s" % (len(blob), os.path.join(OUT, local)))

# The ligand delta these coordinates exist for. Note the capital D on "Data":
# the four JSON files in this tree have three different top-level shapes.
with open(os.path.join(OUT, "%s_ligval.json" % PDBID)) as fh:
    lv = json.load(fh)
print("ligand validation written by PDB-REDO %s" % lv["Data"]["pdb_redo_version"])
for lig in lv["Ligand_validation_data"]:
    before = lig["original_model"]["density_fit"]["real_space_Rfactor"]
    after = lig["pdb_redo_model"]["density_fit"]["real_space_Rfactor"]
    print("  %s %s/%s  all-atom RMSD %.3f A, real-space R %.3f -> %.3f"
          % (lig["compID"], lig["asymID"], lig["pdb"]["seqNum"],
             lig["all_atom_rmsd_in_A"], before, after))
```

For a subset larger than a handful, mirror over rsync instead:
`rsync://rsync.pdb-redo.eu/pdb-redo/<middle-two-characters>/<pdbid>/`, so `1cbs`
sits at `cb/1cbs/`. Pass `--exclude=attic` unless you want the version history;
the per-entry `attic/archived.txt` that maps version hashes to dates is served
over rsync only and 404s over HTTP.

## Query the archive, and the two filters that lie

The catalogue endpoints under `/archive` are a convenience, not a contract:
they appear nowhere in `/api-doc`. Treat `/db/<pdbid>/` as the stable surface
and expect these to move. The interface is **POST with a multipart `query`
field** — a `GET` with the same parameters returns 200 and the *unfiltered*
first page, silently ignoring what you asked for.

Two failure modes make this endpoint worth a guard rather than trust:

- **An unknown property is refused, but an unknown operator is silently
  dropped.** `{"s":"NOT_A_FIELD","o":"eq"}` gives an honest 500
  `{"error":"Undefined property NOT_A_FIELD"}`. But `{"s":"EXPTYP","o":"like",…}`
  gives **200 and the unfiltered total**, so a mistyped operator reads as "every
  entry matches". Validate operator strings on your side.
- **String filters are case-sensitive.** `EXPTYP eq "X-ray"` is 201,120;
  `eq "x-ray"` and `eq "X-RAY"` are both **0**.

```bash
set -eu
Q=https://pdb-redo.eu/archive/v1/q/count
ask() { curl -sS --max-time 180 -X POST "$Q" --form-string "query=$1"; echo; }

echo -n "latest entries, no filter : "; ask '{"latest":true,"filters":[]}'
echo -n "EXPTYP eq X-ray           : "; ask '{"latest":true,"filters":[{"t":"d","s":"EXPTYP","o":"eq","v":"X-ray"}]}'
echo -n "EXPTYP ne X-ray           : "; ask '{"latest":true,"filters":[{"t":"d","s":"EXPTYP","o":"ne","v":"X-ray"}]}'
echo -n "EXPTYP eq x-ray (wrong case): "; ask '{"latest":true,"filters":[{"t":"d","s":"EXPTYP","o":"eq","v":"x-ray"}]}'
echo -n "latest:false — VERSIONS   : "; ask '{"latest":false,"filters":[]}'
```

To enumerate rather than count, `POST /archive/entries-table` with the same
`query` plus a `page` field returns one HTML page of rows, each carrying the
entry id and its 9-hex version hash; omitting `page` silently means page 0. The
hash is what `attic/` paths need, and `POST /archive/export` returns the same
identity as JSON.

## Try it

**Data.** The PDB-REDO databank at `https://pdb-redo.eu/db`, read anonymously —
no key, no account, no cookie, no click-through. The databank files are free for
both non-commercial and commercial use under PDB-REDO's own usage policy, quoted
under *Terms of use* above; the parent PDB entries are CC0 1.0. Seven entries do
the work and each is there for a reason: `1cbs` (a clean improvement), `9xyz` (a
re-refinement that got *worse*, so the sign cannot be assumed), `1ubq` (a legacy
entry with no deposited R-free), `3u9f` (an older pipeline version, for the
null-versus-absent split), `1crn` (X-ray at RCSB and absent here), `2a01`
(retired to the attic) and `1cb` (a malformed id). All declared endpoints last
confirmed reachable 2026-12-30.

**Run.** Standard library only. Every check is collected rather than raising on
the first failure, and the run ends on the count.

```python
import json, urllib.error, urllib.request

BASE = "https://pdb-redo.eu"
EXPECTED_CHECKS = 13

checks = []
def ok(cond, what):
    print(("  ok   " if cond else "  FAIL ") + what)
    checks.append((bool(cond), what))

def fetch(path):
    """(status, body, headers) for one anonymous GET. An HTTP status is an answer
    here, including the 404s and 500s this page is partly about, so it is returned
    rather than raised."""
    try:
        with urllib.request.urlopen(BASE + path, timeout=180) as r:
            return r.status, r.read(), dict(r.headers)
    except urllib.error.HTTPError as e:
        return e.code, e.read(), dict(e.headers)

def props(pdbid):
    st, body, _ = fetch("/db/%s/data.json" % pdbid)
    if st != 200:
        raise SystemExit("%s/db/%s/data.json answered %d, so nothing below can be "
                         "checked against it" % (BASE, pdbid, st))
    return json.loads(body)

def count(query):
    import urllib.parse
    boundary = "----pdbredoskill"
    part = ('--%s\r\nContent-Disposition: form-data; name="query"\r\n\r\n%s\r\n--%s--\r\n'
            % (boundary, query, boundary)).encode()
    req = urllib.request.Request(
        BASE + "/archive/v1/q/count", data=part,
        headers={"Content-Type": "multipart/form-data; boundary=" + boundary})
    with urllib.request.urlopen(req, timeout=180) as r:
        return int(r.read().strip())

# 1. The prefix triple and the R-factor names are all present on a current entry.
d = props("1cbs")
p = d["properties"]
stems = ("OBUMPS", "FBUMPS", "OZRAMA", "FZRAMA", "OCHI12", "FCHI12",
         "RFACT", "RFREE", "RFIN", "RFFIN", "SIGRFFIN", "RSRB", "RSRW",
         "VERSION", "TIME", "EXPTYP", "URESO")
missing = [k for k in stems if k not in p]
ok(not missing, "1cbs carries all %d documented fields (version %s, run %s); missing %r"
   % (len(stems), p.get("VERSION"), p.get("TIME"), missing))

# 2. The document's own top-level shape, including the hyphenated torsion key the
#    published schema spells with an underscore.
ok(sorted(d.keys()) == ["pdbid", "properties", "rama-angles"],
   "data.json top level is %r — the torsion key is hyphenated, not rama_angles"
   % (sorted(d.keys()),))

# 3. JSON is served as an attachment, so a client dispatching on content type sees none.
st, _, h = fetch("/db/1cbs/pdbe.json")
ctype = h.get("Content-Type", h.get("content-type", ""))
ok(st == 200 and "json" not in ctype.lower(),
   "pdbe.json is HTTP %d with Content-Type %r — do not dispatch on content type"
   % (st, ctype))

# 4. 1cbs improved, and PDB-REDO says so in its own figures.
s = json.loads(fetch("/db/1cbs/pdbe.json")[1])
ok(s["ddatafit"]["zdfree"] > 0 and s["geometry"]["dzscore"] > 0,
   "1cbs improved: zdfree %+.5f, dzscore %+.5f (R-free %s -> %s)"
   % (s["ddatafit"]["zdfree"], s["geometry"]["dzscore"], p["RFREE"], p["RFFIN"]))

# 5. The naive formula does NOT reproduce zdfree. This is the check that stops a
#    re-implementation: the two must disagree substantially, or the warning above is
#    stale and somebody will compute the figure instead of reading it.
naive = (p["RFREE"] - p["RFFIN"]) / p["SIGRFFIN"]
ok(abs(naive - s["ddatafit"]["zdfree"]) > 1.0,
   "(RFREE-RFFIN)/SIGRFFIN = %.2f against a published zdfree of %.5f — read the field"
   % (naive, s["ddatafit"]["zdfree"]))

# 6. And the sign is not guaranteed. 9xyz is the counter-example.
q = props("9xyz")["properties"]
t = json.loads(fetch("/db/9xyz/pdbe.json")[1])
ok(t["ddatafit"]["zdfree"] < 0 and q["RFFIN"] > q["RFREE"],
   "9xyz got worse: zdfree %+.5f, R-free %s -> %s — never assume improvement"
   % (t["ddatafit"]["zdfree"], q["RFREE"], q["RFFIN"]))

# 7. A legacy entry reports no deposited R-free at all, and the key IS present.
u = props("1ubq")["properties"]
ok("RFREE" in u and u["RFREE"] is None and u.get("RFFIN") is not None,
   "1ubq (v%s) has RFREE present and null with RFFIN %s — null, not absent, not zero"
   % (u.get("VERSION"), u.get("RFFIN")))

# 8. null and absent are different facts across pipeline versions.
v = props("3u9f")["properties"]
ok(p.get("NDROTA") is None and isinstance(v.get("NDROTA"), int) and p.get("NBBFLIP") == 0,
   "NDROTA is null at v%s and %s at v%s, while NBBFLIP is a genuine 0 on both"
   % (p.get("VERSION"), v.get("NDROTA"), v.get("VERSION")))

# 9. An uncovered entry: 404 on the data route, 200 and a reason on the HTML route.
st_json, _, _ = fetch("/db/1crn/data.json")
st_html, page, _ = fetch("/db/1crn")
ok(st_json == 404 and st_html == 200 and b"Not in PDB-REDO" in page,
   "1crn is %d on data.json but %d on /db/1crn carrying 'Not in PDB-REDO' — status is "
   "not existence" % (st_json, st_html))

# 10. A malformed id is 500 with the SAME body a 404 uses, so the message is useless.
st_404, body_404, _ = fetch("/db/9zzz/data.json")
st_500, body_500, _ = fetch("/db/1cb/data.json")
ok(st_404 == 404 and st_500 == 500 and body_404 == body_500,
   "a missing id is %d and a 3-character id is %d with a byte-identical body (%d B) — "
   "branch on status and id shape, never on the message"
   % (st_404, st_500, len(body_404)))

# 11. Compression is fixed per filename in both directions.
a, _, _ = fetch("/db/1cbs/1cbs_final.cif.gz")
b, _, _ = fetch("/db/1cbs/1cbs_0cyc.cif")
c, _, _ = fetch("/db/1cbs/1cbs_0cyc.cif.gz")
ok((a, b, c) == (404, 404, 200),
   "_final.cif.gz %d, _0cyc.cif %d, _0cyc.cif.gz %d — no content negotiation" % (a, b, c))

# 12. The coordinate file is trimmed, and its id case is the opposite of data.json's.
st, cif, _ = fetch("/db/1cbs/1cbs_final.cif")
text = cif.decode("ascii", "replace")
absent = [cat for cat in ("_struct.title", "_citation.", "_exptl.", "_struct_ref.")
          if ("\n" + cat) not in text]
ok(st == 200 and text.startswith("data_1CBS") and len(absent) == 4
   and d["pdbid"] == "1cbs",
   "1cbs_final.cif is %d B, block data_1CBS, and carries none of %r while data.json "
   "says pdbid %r" % (len(cif), absent, d["pdbid"]))

# 13. The archive counts partition, and a wrong-case value silently returns nothing.
total = count('{"latest":true,"filters":[]}')
xray = count('{"latest":true,"filters":[{"t":"d","s":"EXPTYP","o":"eq","v":"X-ray"}]}')
other = count('{"latest":true,"filters":[{"t":"d","s":"EXPTYP","o":"ne","v":"X-ray"}]}')
wrong = count('{"latest":true,"filters":[{"t":"d","s":"EXPTYP","o":"eq","v":"x-ray"}]}')
ok(xray + other == total and wrong == 0,
   "%d latest entries = %d X-ray + %d other, and a lower-case value matches %d"
   % (total, xray, other, wrong))

failed = [what for good, what in checks if not good]
print("%d checks ran, %d failed" % (len(checks), len(failed)))
if len(checks) != EXPECTED_CHECKS:
    raise SystemExit("expected %d checks, %d ran — a check was skipped, and a smaller "
                     "clean run is not a pass" % (EXPECTED_CHECKS, len(checks)))
raise SystemExit(1 if failed or not checks else 0)
```

**Expect.**

```text
  ok   1cbs carries all 17 documented fields (version 8.23, run 2026-11-25); missing []
  ok   data.json top level is ['pdbid', 'properties', 'rama-angles'] — the torsion key is hyphenated, not rama_angles
  ok   pdbe.json is HTTP 200 with Content-Type 'application/octet-stream' — do not dispatch on content type
  ok   1cbs improved: zdfree +3.69388, dzscore +0.91133 (R-free 0.237 -> 0.191)
  ok   (RFREE-RFFIN)/SIGRFFIN = 9.39 against a published zdfree of 3.69388 — read the field
  ok   9xyz got worse: zdfree -0.45454, R-free 0.27668 -> 0.2822 — never assume improvement
  ok   1ubq (v8.21) has RFREE present and null with RFFIN 0.2195 — null, not absent, not zero
  ok   NDROTA is null at v8.23 and 837 at v8.08, while NBBFLIP is a genuine 0 on both
  ok   1crn is 404 on data.json but 200 on /db/1crn carrying 'Not in PDB-REDO' — status is not existence
  ok   a missing id is 404 and a 3-character id is 500 with a byte-identical body (61 B) — branch on status and id shape, never on the message
  ok   _final.cif.gz 404, _0cyc.cif 404, _0cyc.cif.gz 200 — no content negotiation
  ok   1cbs_final.cif is 165386 B, block data_1CBS, and carries none of ['_struct.title', '_citation.', '_exptl.', '_struct_ref.'] while data.json says pdbid '1cbs'
  ok   201387 latest entries = 201120 X-ray + 267 other, and a lower-case value matches 0
13 checks ran, 0 failed
```

**Invariants** — a failure here means this page is wrong, and each is enforced
rather than printed. `data.json`'s top level is exactly `pdbid`, `properties` and
the hyphenated `rama-angles`. JSON files are not served with a JSON content
type. The naive R-free-difference formula does not reproduce `zdfree`. `9xyz`
has a negative `zdfree` and a final R-free above its deposited one, so the delta
cannot be assumed positive. A legacy entry carries `RFREE` as a present null.
`null` and absent are different, and `NBBFLIP` is a genuine zero where `NDROTA`
is null. An uncovered entry is 404 on `data.json` and 200 with a reason on the
entry page. A missing id and a malformed one differ only in status, never in
body. Compression is fixed per filename. `<id>_final.cif` carries no
`_struct.title`, `_citation`, `_exptl` or `_struct_ref`, its data block is
uppercase, and `data.json` reports the id in lowercase. The X-ray and non-X-ray
counts partition the latest-entry total, and a lower-case `x-ray` matches
nothing.

**Observed values**, measured 2026-12-30 and expected to move: every count in
the last line (201,387 / 201,120 / 267 grow as entries are reprocessed), the
pipeline versions (`1cbs` at 8.23, `1ubq` at 8.21, `3u9f` at 8.08), the run date
`2026-11-25`, the R-factors and Z-scores for both entries, `NDROTA` 837 on
`3u9f`, and the 165,386-byte size of `1cbs_final.cif`. A changed number here is
drift to investigate — most likely a re-run of that entry, which
`properties.TIME` will confirm — not a defect in the page. The one thing to
watch is check 8: if `NDROTA` becomes non-null on a current entry, PDB-REDO has
started reporting the rebuild counters again, which is good news and makes this
page's warning stale rather than wrong.

**What a passing run does not prove.** The `/archive` endpoints are
undocumented, so check 13 establishes that they answered consistently today, not
that their shape is stable. The null-counter pattern in check 8 rests on four
entries. And nothing here exercises the attic file tree beyond the 404 that
sends you to it, or `rsync`, or the credentialed `/api/run` service, which this
skill documents nowhere.

## Sources

- PDB-REDO usage policy, `https://pdb-redo.eu/license` — the data licence quoted
  above. The same text ships inside the databank as `LICENSE.txt` at the rsync
  root, so there are two independent routes to it.
- PDB-REDO acceptable-use policy, `https://pdb-redo.eu/privacy-policy` — the
  research-and-education scope clause, which governs the website and the job
  server rather than the databank files.
- wwPDB usage policies, `https://www.wwpdb.org/about/usage-policies` — the
  CC0 1.0 dedication covering the parent PDB entries.
- The per-entry file tree, `https://pdb-redo.eu/db/<pdbid>/`, and the property
  schema at `https://pdb-redo.eu/schema/data.json.schema`.
- The undocumented catalogue endpoints under `https://pdb-redo.eu/archive`,
  read out of the archive page's own search script rather than from `/api-doc`.
- RCSB PDB search API, `https://search.rcsb.org/rcsbsearch/v2/query` — the
  source of the archive-side entry counts in the coverage table.
