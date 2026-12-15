---
name: coconut
description: Find natural products in COCONUT 2.0 (CC0) by InChIKey, skeleton or CNP id, with their source organisms, collections and DOIs — download the pinned December 2026 CSV release, verify it by sha256, and join to other chemistry by InChIKey, never by name. The REST API needs an account; the bulk release does not.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, natural-products, metabolites, cheminformatics, chemical-structures]
covers: [coconut, coconut 2.0, collection of open natural products, natural product, natural products database, secondary metabolite, specialized metabolite, phytochemical, plant metabolite, microbial metabolite, marine natural product, source organism, organism provenance, cnp id, inchikey, inchikey join, stereoisomer, tautomer, smiles, np-likeness, np classifier, classyfire, murcko scaffold, chemical class, cas number, steinbeck, uni jena, virtual screening, compound library, cc0]
papers: [PMID:39588778, PMID:33423696]
access: [open]
datasets: [https://coconut.s3.uni-jena.de/prod/downloads/2026-12/coconut_csv-12-2026.zip]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-15
  against: COCONUT release 12-2026 (coconut_csv-12-2026.zip, 247,959,576 bytes, sha256 157a3872…, published 2026-12-01) / Python 3.14.6 standard library / macOS 27.2
  executed: 4
  unverified: 0
---

# COCONUT — open natural products with their source organisms

COCONUT 2.0 (COlleCtion of Open NatUral producTs) gathers natural products from open databases
(70 named source collections in the December 2026 release) into one curated set: in the December 2026 release, 738,793 structures, each with a
stable **CNP identifier**, SMILES, standard InChI and InChIKey, computed properties, two
chemical classifications (ClassyFire and NP Classifier), and, where the sources give them, the
**organisms** it was reported from, the **collections** it came through, the **DOIs** of the
papers behind it, synonyms and CAS numbers. The curated dataset is released under **CC0**: no
restriction, commercial use included, no attribution required (cite it anyway). It is built and
maintained by the Steinbeck group at Friedrich Schiller University Jena.

What COCONUT adds next to the registry's neighbours:

- **Organism provenance for a structure.** `pubchem` and `chebi-rhea` give the chemical record;
  COCONUT says which plants, fungi, bacteria or animals a compound was reported from, and through
  which databases and papers.
- **The natural-product chemical space as one file**, for screening or for asking whether a
  structure is a known natural product.
- **Variants of one skeleton grouped under one CNP base id**, so the drawn stereo and protonation
  forms of a structure sit together.

For MS/MS spectra of natural products use `gnps` and `massbank`; for lipids, `lipid-maps`; for
reactions and the ChEBI view of a metabolite, `chebi-rhea`; to compute InChIKeys, standardise
structures or compute descriptors yourself, `datamol`; to turn an organism name into an NCBI
taxonomy id, `ncbi-datasets`.

## Terms of use and access

The about page (https://coconut.naturalproducts.net/about) and the download page
(https://coconut.naturalproducts.net/download) state that the curated dataset is CC0 and the
platform code MIT, checked 2026-12-15. The older releases deposited on Zenodo (August to October
2024, concept record 10.5281/zenodo.13382750) are labelled CC BY 4.0 there; both licences allow
commercial use, but if you use those copies, attribute them.

There are two ways in, and only one is open:

- **The bulk release** (CSV, SDF, and a full SQL dump) downloads without an account. This skill
  uses it.
- **The REST API** (`/api/molecules/search` and the rest, described at
  https://coconut.naturalproducts.net/api-documentation) requires a logged-in account for every
  data endpoint: an anonymous search returned `401 {"message":"Unauthenticated."}` on 2026-12-15.
  Registration is free. Nothing below needs it, and a token should never go into a shared script.

## The release

The download page offers one current release at a time, named by month and year (`12-2026`,
published 2026-12-01), with the previous ones on Zenodo. The files of the current release:

| file | size | contents |
|---|---|---|
| `coconut_csv-12-2026.zip` | 248 MB (700 MB unzipped) | one CSV, 44 columns including organisms, collections, DOIs, synonyms, CAS. **This skill's file.** |
| `coconut_csv_lite-12-2026.zip` | 199 MB | 40 columns: the same structures and properties, **no organisms, collections, DOIs, synonyms or CAS**, plus an internal `id` column |
| `coconut_sdf_2d-12-2026.zip`, `coconut_sdf_2d_lite-12-2026.zip` | 692 MB, 288 MB | 2D structures as SDF |
| `coconut_sdf_3d-12-2026.zip` | 305 MB | RDKit-generated 3D coordinates, not minimised |
| `coconut-dump-12-2026.sql` | 31.9 GB | the whole database, including inactive entries |

All live under `https://coconut.s3.uni-jena.de/prod/downloads/2026-12/`. **No checksum is
published**, and the ETag is a multipart-upload hash, not a digest of the file. So this skill pins
the release by the size and sha256 measured on 2026-12-15 and refuses any other bytes, both when it
downloads and every time it reads.

A pin mismatch means one of two things: a new release replaced the file, or the bytes arrived
damaged. The size and hash alone cannot tell them apart, so never re-pin on a mismatch by itself.
Download again; if the mismatch repeats, check that the release really changed before measuring
new pins: the download page names the current release (`Version: December 2026`, file names
ending `-12-2026`), and the CSV inside the archive carries its own date
(`zipfile.ZipFile(path).getinfo(MEMBER).date_time`, `(2026, 12, 1, 1, 29, 58)` for this release).
Pinning matters because mixing rows from two releases silently changes every count.

## The data model

| column | meaning |
|---|---|
| `identifier` | `CNP` + 7 digits + `.` + a version: `CNP0389131.15`. The part before the dot is the **base id**. |
| `standard_inchi_key` | the standard InChIKey of the drawn structure; well formed on every row of 12-2026 |
| `canonical_smiles`, `standard_inchi` | the structure |
| `name`, `iupac_name` | a display name, often empty (375,404 rows), sometimes a placeholder (`No Data`, `Not named`) |
| `annotation_level` | COCONUT's curation score, 0–5 |
| `organisms` | organism names, `|`-separated; empty on 465,244 rows |
| `collections` | the source databases the entry came through, `|`-separated |
| `dois` | literature DOIs, `|`-separated |
| `synonyms`, `cas` | `|`-separated |
| `chemical_class` … `direct_parent_classification` | ClassyFire classes |
| `np_classifier_pathway`, `_superclass`, `_class`, `_is_glycoside` | NP Classifier |
| `np_likeness`, `qed_drug_likeliness`, `alogp`, `molecular_weight`, … | computed properties |

What the identifiers and keys mean, measured on 12-2026:

- **A base id groups rows that share one skeleton.** `CNP0389131` has 72 rows: stigmasterol
  (`.15`), poriferasterol (`.6`) and 70 others, all sharing the InChIKey first block
  `HCXVJBMSMIARIN`. The first block encodes connectivity only; the stereo layer and the
  protonation flag sit in the second and third blocks, so a shared first block gathers stereo
  variants and protonation variants alike, not only stereoisomers. In all, 489,861 base ids carry
  738,793 rows; 361,001 base ids have a single row. The grouping is close but not exact: 1,707
  base ids span more than one first block, and 11,174 first blocks span more than one base id.
- **`.0` is not "the parent".** 126,205 identifiers end in `.0`, and nearly all of those
  (126,092) carry a key with no stereo layer, but most base ids have no `.0` at all. Stigmasterol's
  group has none.
- **One InChIKey can belong to several COCONUT ids.** 9,920 keys sit on more than one row. The
  standard InChI merges mobile-hydrogen tautomers, so differently drawn tautomers that sources
  listed separately share one key: `LPXQRXLUHJKZIE-UHFFFAOYSA-N` is six identifiers, all drawings
  of 8-azaguanine.
- **Organisms are names, not taxonomy ids**, as the sources spelled them: `Streptomyces`,
  `Streptomyces sp.`, `Tripterygium hypoglaucum` and `Tripterygium hypoglaucum Hook.f.` are
  separate strings. 71,446 distinct strings appear. Resolve them through `ncbi-datasets` before
  counting taxa.
- **Organisms and DOIs are separate lists.** The CSV does not say which paper reported which
  organism; a record with 7 organisms and 3 DOIs does not pair them.

## Get the files

The helper `coconut.py` is written by the `## Try it` block below; save it from there, or run that
block first and work in its folder. `download()` fetches the release to a unique temporary file
beside the target, checks its size and sha256 against the pins, and only then moves it into place,
writing a `.json` sidecar (size, sha256, URL) just before. A copy already there is used only if it
still matches the pins, and a failed download leaves the file already there and no temporary files.
`records()`, which every lookup goes through, opens the file once, checks its size and sha256
against the pins through that handle, and parses from the same handle, so a lookup can never
report absence from bytes that are not the release, even if the file is replaced while it reads. It then streams
the rows and raises `BadRelease` unless the archive holds exactly the pinned CSV (its CRC checked),
with the pinned header, 44 correctly quoted fields on every row (strict CSV: an unterminated quote
is an error, not a long last field), a valid identifier and InChIKey on every row, and exactly
738,793 rows. It raises Python's csv field-size limit first, because one field in this release
(a synonym list, on `CNP0546367.0`) is 212,821 characters, above the default limit of 131,072,
and a plain `csv.reader` stops there.

```python
import json, coconut as cc

path = cc.download(".")                      # 248 MB; a verified copy already here is reused
side = json.load(open(path + ".json"))
n = organisms = 0
for rec in cc.records(path):                 # raises BadRelease unless all 738,793 rows read cleanly
    n += 1
    organisms += bool(rec["organisms"])
print(path, side["size"], side["sha256"][:12], "| release", cc.RELEASE)
print("rows", n, "| with at least one organism", organisms)
```

On 2026-12-15: `./coconut_csv-12-2026.zip 247959576 157a3872a122 | release 12-2026`,
`rows 738793 | with at least one organism 273549`. The download ran at about 0.4 MB/s from here
(about ten minutes); a full pass over the rows takes about ten seconds.

## Look up natural products

`find()` checks the archive against the pins, then makes one pass over it and answers every query
at once: full InChIKeys, InChIKey first blocks (connectivity only, so stereo and protonation
variants both match), and CNP identifiers. Every query comes back in the answer; `[]` or `None`
means the pinned release has no such row. A malformed query raises `ValueError` before anything
is read.

```python
import coconut as cc

STIGMASTEROL = "HCXVJBMSMIARIN-PHZDYDNGSA-N"
path = cc.download(".")                      # reuses the verified copy from Get the files
got = cc.find(path, inchikeys=[STIGMASTEROL], blocks=["HCXVJBMSMIARIN"],
              identifiers=["CNP0420987.0"])
for rec in got["inchikey"][STIGMASTEROL]:
    print(rec["identifier"], rec["name"], "| CAS", rec["cas"], "| annotation", rec["annotation_level"])
    print("  organism names", len(rec["organisms"]), rec["organisms"][:3])
    print("  collections", len(rec["collections"]), rec["collections"][:3])
    print("  dois", len(rec["dois"]), rec["dois"][:2])
variants = got["block"]["HCXVJBMSMIARIN"]
print("same skeleton:", len(variants), "rows;", sum(r["identifier"].endswith(".0") for r in variants),
      "ending .0;", sum(bool(r["organisms"]) for r in variants), "with an organism")
rec = got["identifier"]["CNP0420987.0"]
print("CNP0420987.0 ->", rec["standard_inchi_key"], rec["name"], "|", len(rec["organisms"]), "organism names")
```

On 2026-12-15: `CNP0389131.15 STIGMASTEROL | CAS ['83-48-7'] | annotation 5`, with 2,256
organism names (`Abies balsamea`, `Abies rubra`, `Abrus Precatorius`, …), 21 collections and 1,194
DOIs; the skeleton block had 72 rows, none ending `.0`, 28 with an organism; `CNP0420987.0` is
palmitic acid (`IPCSVZSSVZVIGE-UHFFFAOYSA-N`) with 1,584 organism names.

A count of organisms is a count of name strings, not of reports and not of taxa: the CSV does not
say which collection or paper gave each name, and 34 names in stigmasterol's list differ from another only by capitalisation
(`Achillea Millefolium` and `Achillea millefolium`).

## Joining to other skills

Join on the **full standard InChIKey**, and never on names: in this release 375,404 rows have no
name, 487 carry the placeholders `No Data` or `Not named`, and a name says nothing about which
stereoisomer was drawn. Three rules follow from the measurements above:

1. **Refuse unusable keys before joining.** A missing value, `N/A`, a lowercased key, an
   `InChIKey=` prefix, a first block alone, or a non-standard key (`…NA-…`) is not a key. Report
   those inputs as not joined; do not repair them by guessing.
2. **Expect a set of COCONUT ids per key**, not one: a tautomer key can return six.
3. **Match on the first block only when you mean "anything with this connectivity"**, and say
   so; it returns stereo and protonation variants together.

```python
import coconut as cc

# InChIKeys from another source: e.g. pubchem, lipid-maps or chebi-rhea output, or computed with datamol.
# A missing key, a placeholder and a malformed key are included on purpose.
incoming = {"palmitic acid": "IPCSVZSSVZVIGE-UHFFFAOYSA-N", "8-azaguanine": "LPXQRXLUHJKZIE-UHFFFAOYSA-N",
            "stigmasterol": "HCXVJBMSMIARIN-PHZDYDNGSA-N", "aspirin": "BSYNRYMUTXBXSQ-UHFFFAOYSA-N",
            "missing": None, "no structure": "N/A", "lowercase": "ipcsvzssvzvige-uhfffaoysa-n"}
usable = {k: v for k, v in incoming.items() if isinstance(v, str) and cc.INCHIKEY.fullmatch(v)}
refused = sorted(set(incoming) - set(usable))
hits = cc.find(cc.download("."), inchikeys=sorted(set(usable.values())))["inchikey"]
for label, key in usable.items():
    ids = sorted(r["identifier"] for r in hits[key])
    note = "not in COCONUT 12-2026" if not ids else ("one COCONUT id" if len(ids) == 1 else f"{len(ids)} COCONUT ids")
    print(f"{label:14} {key}  {note}: {ids}")
print("refused, not joined:", refused)
```

On 2026-12-15: palmitic acid joined to one id (`CNP0420987.0`; the same key is LIPID MAPS
`LMFA01010001` and PubChem CID 985), 8-azaguanine to six, stigmasterol to `CNP0389131.15`,
aspirin to none (it is not a natural product), and `missing`, `no structure` and `lowercase`
were refused.
RDKit, which `datamol` wraps, writes standard InChIKeys by default, so its keys join directly; keys
from a source that standardises structures first (salts stripped, charges neutralised) can differ from
COCONUT's, so record which form you joined on.

## Try it

**Data:** the COCONUT December 2026 CSV release (`coconut_csv-12-2026.zip`, CC0, no account),
pinned by size and sha256. **Run:** the block writes the helper and its checks in a fresh
directory, then runs them. It downloads the 248 MB release unless `COCONUT_DIR` names a folder that
already holds a verified copy. **Expect:** part 1 and 2 are invariants checked against small
archives and a stubbed network: damaged releases and failed downloads are refused, with the reason
checked, and a good file is never lost. Part 3 checks durable facts of the pinned release. If the
pins stop matching, download again and follow *The release* above before re-pinning: a mismatch can
be a new release (the pins and these values are then drift to re-measure, not a bug) or damaged
bytes.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > coconut.py <<'PYEOF'
"""COCONUT 2.0 bulk release reader: fetch one pinned release, verify it, scan it. Standard library only."""
import csv, hashlib, http.client, io, json, os, re, tempfile, urllib.error, urllib.request, zipfile, zlib

RELEASE = "12-2026"                                  # COCONUT's own release name (published 2026-12-01)
URL = "https://coconut.s3.uni-jena.de/prod/downloads/2026-12/coconut_csv-12-2026.zip"
SIZE = 247959576                                     # bytes, measured 2026-12-15
SHA256 = "157a3872a122efca14d948b84b48bd9fb854c6e248de0dcf0a32fc68d85069d3"
MEMBER = "coconut_csv-12-2026.csv"
ROWS = 738793
UA = {"User-Agent": "heurekaskills-coconut/1.0 (python urllib)"}
HEADER = ["identifier", "canonical_smiles", "standard_inchi", "standard_inchi_key", "name", "iupac_name",
          "annotation_level", "total_atom_count", "heavy_atom_count", "molecular_weight", "exact_molecular_weight",
          "molecular_formula", "alogp", "topological_polar_surface_area", "rotatable_bond_count",
          "hydrogen_bond_acceptors", "hydrogen_bond_donors", "hydrogen_bond_acceptors_lipinski",
          "hydrogen_bond_donors_lipinski", "lipinski_rule_of_five_violations", "aromatic_rings_count",
          "qed_drug_likeliness", "formal_charge", "fractioncsp3", "number_of_minimal_rings", "van_der_walls_volume",
          "contains_sugar", "contains_ring_sugars", "contains_linear_sugars", "murcko_framework", "np_likeness",
          "chemical_class", "chemical_sub_class", "chemical_super_class", "direct_parent_classification",
          "np_classifier_pathway", "np_classifier_superclass", "np_classifier_class", "np_classifier_is_glycoside",
          "organisms", "collections", "dois", "synonyms", "cas"]
LISTS = ("organisms", "collections", "dois", "synonyms", "cas")       # '|'-separated in the CSV
INCHIKEY = re.compile(r"[A-Z]{14}-[A-Z]{8}SA-[A-Z]")                 # a standard InChIKey, nothing else
BLOCK = re.compile(r"[A-Z]{14}")                                     # its first block: the skeleton
CNP = re.compile(r"CNP[0-9]{7}\.[0-9]+")                             # ASCII digits only
csv.field_size_limit(1 << 24)                        # one field in 12-2026 is 212,821 characters


class DownloadFailed(Exception):
    """No verified copy of the pinned release: HTTP error, timeout, wrong size or wrong sha256."""


class BadRelease(Exception):
    """The file is not the pinned release in the expected shape: not read, or read only in part."""


def _digest(f):
    """(bytes, sha256) of an open binary file from its current position to the end."""
    h, n = hashlib.sha256(), 0
    for chunk in iter(lambda: f.read(1 << 20), b""):
        h.update(chunk)
        n += len(chunk)
    return n, h.hexdigest()


def _sha256(path):
    with open(path, "rb") as f:
        return _digest(f)


def _put(path, data):
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(path)), suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def _fetch_to(out):
    """Stream the release into an open file, reading at most SIZE + 1 bytes; return (bytes, sha256)."""
    h, got = hashlib.sha256(), 0
    with urllib.request.urlopen(urllib.request.Request(URL, headers=UA), timeout=120) as r:
        if r.status != 200:                          # a 206 or anything else is not the whole file
            raise DownloadFailed(f"HTTP {r.status} for {URL}")
        if r.headers.get("Content-Length") != str(SIZE):
            raise DownloadFailed(f"Content-Length {r.headers.get('Content-Length')} for {URL}, pinned {SIZE}")
        while got <= SIZE:
            chunk = r.read(min(1 << 20, SIZE + 1 - got))
            if not chunk:
                break
            out.write(chunk)
            h.update(chunk)
            got += len(chunk)
    return got, h.hexdigest()


def download(folder=".", tries=3):
    """Path to the pinned release in folder. A copy already there is used only if its size and sha256
    equal the pins. Otherwise the release goes to a unique temp file in folder, is checked against
    the pins, and only then replaces the old copy. A sidecar <file>.json records size, sha256 and URL;
    it is written before the archive is replaced and holds only the pins. Nothing trusts it: every
    read checks the archive's own sha256."""
    path = os.path.join(folder, MEMBER[:-4] + ".zip")
    try:
        ok = _sha256(path) == (SIZE, SHA256)
    except OSError:
        ok = False
    side = json.dumps({"size": SIZE, "sha256": SHA256, "url": URL}).encode()
    if ok:
        _put(path + ".json", side)
    last = None
    for _ in range(0 if ok else tries):
        fd, tmp = tempfile.mkstemp(dir=folder, suffix=".part")
        try:
            with os.fdopen(fd, "wb") as out:
                got, digest = _fetch_to(out)
            if (got, digest) != (SIZE, SHA256):
                raise DownloadFailed(f"{URL} gave {got} bytes with sha256 {digest}, not the pinned release "
                                     "(a new release, or damaged bytes: see 'The release')")
            _put(path + ".json", side)                # the sidecar first, then the archive
            os.replace(tmp, path)
            ok = True
            break
        except (DownloadFailed, urllib.error.URLError, http.client.HTTPException, OSError) as e:
            last = e
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)
    if not ok:
        raise DownloadFailed(f"no verified copy of {URL}: {last}")
    return path


def records(path, rows=ROWS, pins=None):
    """Yield every row of the release as a dict, the LISTS columns split on '|'. Raises BadRelease
    unless the file's size and sha256 equal the pins (default: the pinned release) and the archive
    holds exactly the pinned CSV, with the pinned header, every row complete and correctly quoted,
    every identifier and InChIKey well formed, and exactly `rows` rows. Consume it to the end:
    the row count is only known there."""
    want = pins or (SIZE, SHA256)
    try:
        f = open(path, "rb")                         # one handle: the bytes hashed are the bytes parsed
    except OSError as e:
        raise BadRelease(f"{path} unreadable: {e}") from e
    n = 0
    try:
        have = _digest(f)
        f.seek(0)
        if have != want:
            raise BadRelease(f"{path} is {have[0]} bytes with sha256 {have[1]}, not the pinned release; "
                             "fetch it with download()")
        with zipfile.ZipFile(f) as z:
            if z.namelist() != [MEMBER]:
                raise BadRelease(f"archive holds {z.namelist()[:3]}, not [{MEMBER!r}]")
            with z.open(MEMBER) as raw:
                reader = csv.reader(io.TextIOWrapper(raw, encoding="utf-8", newline=""), strict=True)
                if next(reader, None) != HEADER:
                    raise BadRelease("header is not the pinned 44 columns")
                for row in reader:
                    if len(row) != len(HEADER):
                        raise BadRelease(f"data row {n + 1} has {len(row)} fields, not {len(HEADER)}")
                    rec = dict(zip(HEADER, row))
                    if not CNP.fullmatch(rec["identifier"]) or not INCHIKEY.fullmatch(rec["standard_inchi_key"]):
                        raise BadRelease(f"data row {n + 1}: identifier or InChIKey malformed: {row[:1]}")
                    for c in LISTS:
                        rec[c] = rec[c].split("|") if rec[c] else []
                    n += 1
                    yield rec
    except zipfile.BadZipFile as e:
        raise BadRelease(f"{path}: archive damaged after {n} rows: {e}") from e
    except (OSError, zlib.error, UnicodeDecodeError, csv.Error, EOFError) as e:
        raise BadRelease(f"{path} unreadable after {n} rows: {e}") from e
    finally:
        f.close()
    if n != rows:
        raise BadRelease(f"{n} rows; the pinned release has {rows}")


def find(path, inchikeys=(), blocks=(), identifiers=(), rows=ROWS, pins=None):
    """One pass over the verified release. Returns {"inchikey": {key: [records]}, "block": {block:
    [records]}, "identifier": {id: record or None}}. Every query appears in the answer; [] or None
    means the pinned release has no such row. Malformed queries raise ValueError before anything is read."""
    inchikeys, blocks, identifiers = list(inchikeys), list(blocks), list(identifiers)
    for label, pattern, values in (("an InChIKey", INCHIKEY, inchikeys), ("an InChIKey first block", BLOCK, blocks),
                                   ("a COCONUT identifier", CNP, identifiers)):
        bad = [v for v in values if not isinstance(v, str) or not pattern.fullmatch(v)]
        if bad:
            raise ValueError(f"not {label}: {bad[:3]}")
    out = {"inchikey": {k: [] for k in inchikeys}, "block": {b: [] for b in blocks},
           "identifier": dict.fromkeys(identifiers)}
    for rec in records(path, rows, pins):
        key = rec["standard_inchi_key"]
        if key in out["inchikey"]:
            out["inchikey"][key].append(rec)
        if key[:14] in out["block"]:
            out["block"][key[:14]].append(rec)
        if rec["identifier"] in out["identifier"]:
            out["identifier"][rec["identifier"]] = rec
    return out
PYEOF
cat > test.py <<'PYEOF'
import csv, hashlib, io, json, os, tempfile, zipfile, coconut as cc

ok = lambda msg: print("ok  ", msg)
folder = os.environ.get("COCONUT_DIR", ".")


def refused(call, exc, text):
    """call() must raise exc, and its message must contain text."""
    try:
        call()
    except exc as e:
        if text not in str(e):
            raise SystemExit(f"refused for the wrong reason: {e}")
        return
    raise SystemExit(f"accepted, should raise {exc.__name__} ({text})")


# 1. reading: a tiny archive in the release's shape is read; each kind of damage is refused
def row(ident="CNP0000001.0", key="ABCDEFGHIJKLMN-OPQRSTUVSA-N", orgs="Homo sapiens|Mus musculus"):
    r = dict.fromkeys(cc.HEADER, "")
    r.update(identifier=ident, standard_inchi_key=key, organisms=orgs)
    return [r[c] for c in cc.HEADER]


def archive(name, rows, header=cc.HEADER, member=cc.MEMBER, extra=None, text=None, stored=False):
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(header)
    w.writerows(rows)
    with zipfile.ZipFile(name, "w", zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED) as z:
        z.writestr(member, buf.getvalue() if text is None else text)
        if extra:
            z.writestr(extra, "x")
    return name


pins = lambda name: cc._sha256(name)                  # a fixture is "pinned" to its own bytes
good = archive("good.zip", [row(), row("CNP0000002.1", "ABCDEFGHIJKLMN-ZZZZZZZZSA-N", "")])
got = cc.find(good, inchikeys=iter(["ABCDEFGHIJKLMN-OPQRSTUVSA-N", "ZZZZZZZZZZZZZZ-ZZZZZZZZSA-N"]),
              blocks=["ABCDEFGHIJKLMN"], identifiers=["CNP0000002.1", "CNP0000009.0"], rows=2, pins=pins(good))
if ([r["identifier"] for r in got["inchikey"]["ABCDEFGHIJKLMN-OPQRSTUVSA-N"]] != ["CNP0000001.0"]
        or got["inchikey"]["ZZZZZZZZZZZZZZ-ZZZZZZZZSA-N"] != []
        or len(got["block"]["ABCDEFGHIJKLMN"]) != 2
        or got["identifier"]["CNP0000002.1"]["organisms"] != [] or got["identifier"]["CNP0000009.0"] is not None
        or got["inchikey"]["ABCDEFGHIJKLMN-OPQRSTUVSA-N"][0]["organisms"] != ["Homo sapiens", "Mus musculus"]):
    raise SystemExit(f"positive control read wrong: {got}")
refused(lambda: cc.find(good, rows=2), cc.BadRelease, "not the pinned release")   # right shape, wrong bytes
real_digest = cc._digest
with open(good, "rb") as f:
    kept = f.read()
open("race.zip", "wb").write(kept)
other = archive("other.zip", [row("CNP0000003.0"), row("CNP0000004.0")])


def swap_after_hash(f):                               # replace the file on disk once it has been hashed
    out = real_digest(f)
    os.replace(other, "race.zip")
    return out


good_pins = pins(good)
cc._digest = swap_after_hash
got = cc.find("race.zip", identifiers=["CNP0000001.0"], rows=2, pins=good_pins)
cc._digest = real_digest
if got["identifier"]["CNP0000001.0"] is None:
    raise SystemExit("records() parsed a file other than the one it hashed")
head = ",".join(cc.HEADER) + "\r\n"
damaged = [
    (archive("hdr.zip", [row()], header=cc.HEADER[:-1]), "header"),
    (archive("bom.zip", [], text="﻿" + head + ",".join(row()) + "\r\n"), "header"),
    (archive("member.zip", [row()], member="other.csv"), "archive holds"),
    (archive("extra.zip", [row()], extra="README"), "archive holds"),
    (archive("short.zip", [row()[:-1]]), "has 43 fields"),
    (archive("key.zip", [row(key="N/A")]), "malformed"),
    (archive("id.zip", [row(ident="CNP1")]), "malformed"),
    (archive("digits.zip", [row(ident="CNP٠٤٢٠٩٨٧.٠")]), "malformed"),
    (archive("quote.zip", [], text=head + ",".join(row()) + "\r\n" + ",".join(row()[:-1]) + ',"83-48-7\r\n'),
     "unexpected end of data"),
    (archive("count.zip", [row()]), "rows; the pinned release has 2"),
]
for name, text in damaged:
    refused(lambda: cc.find(name, rows=2, pins=pins(name)), cc.BadRelease, text)
crc = archive("crc.zip", [row(), row("CNP0000002.1")], stored=True)
with open(crc, "rb") as f:
    data = f.read()
with open(crc, "wb") as f:                            # still valid UTF-8 and CSV: only the CRC can tell
    f.write(data.replace(b"Mus musculus", b"Mus muscvlus", 1))
refused(lambda: cc.find(crc, rows=2, pins=pins(crc)), cc.BadRelease, "archive damaged")
for bad in ["", "N/A", "ipcsvzssvzvige-uhfffaoysa-n", "InChIKey=IPCSVZSSVZVIGE-UHFFFAOYSA-N",
            "IPCSVZSSVZVIGE", "IPCSVZSSVZVIGE-UHFFFAOYNA-N", None]:
    refused(lambda: cc.find(good, inchikeys=[bad], rows=2, pins=pins(good)), ValueError, "not an InChIKey")
refused(lambda: cc.find(good, blocks=["IPCSVZSSVZVIGE-UHFFFAOYSA-N"], rows=2, pins=pins(good)), ValueError,
        "first block")
for bad in ["CNP0420987", "CNP٠٤٢٠٩٨٧.٠"]:
    refused(lambda: cc.find(good, identifiers=[bad], rows=2, pins=pins(good)), ValueError, "COCONUT identifier")
ok("tiny release read (queries given as an iterator); the bytes parsed are the bytes hashed; unpinned bytes, wrong header, BOM, wrong or extra "
   "member, short row, bad key or id, non-ASCII digits, an unterminated quote, wrong row count and a "
   "CRC-only corruption refused; malformed and placeholder queries refused")


# 2. downloading (stubbed network): only the pinned bytes are kept; a good file is never lost
class Resp:
    def __init__(self, body, status=200, length=None):
        self.body, self.status, self.served = io.BytesIO(body), status, 0
        self.headers = {"Content-Length": str(len(body) if length is None else length)}
    def __enter__(self): return self
    def __exit__(self, *a): return False
    def read(self, n):
        if self.served + n > cc.SIZE + 1:             # the reader asked for more than the cap allows
            raise SystemExit("download read past SIZE + 1 bytes")
        chunk = self.body.read(n)
        self.served += len(chunk)
        return chunk


saved = (cc.URL, cc.SIZE, cc.SHA256, cc.MEMBER)
real_open, real_replace = cc.urllib.request.urlopen, cc.os.replace
stub = tempfile.mkdtemp(dir=".")
body = b"pinned release bytes"
cc.SIZE, cc.SHA256, cc.MEMBER = len(body), hashlib.sha256(body).hexdigest(), "stub.csv"
target = os.path.join(stub, "stub.zip")
for resp, text in [(Resp(body, status=206), "HTTP 206"), (Resp(body, length=999), "Content-Length 999"),
                   (Resp(body[:-1], length=len(body)), "gave 19 bytes"),
                   (Resp(body + b"x" * (1 << 21), length=len(body)), "gave 21 bytes"),   # only the cap stops this
                   (Resp(b"x" * len(body)), "a new release, or damaged bytes")]:
    cc.urllib.request.urlopen = lambda req, timeout, r=resp: r
    refused(lambda: cc.download(stub, tries=1), cc.DownloadFailed, text)
    if os.listdir(stub):
        raise SystemExit(f"a failed download left {os.listdir(stub)}")
with open(target, "wb") as f:
    f.write(b"corrupt cache")
cc.urllib.request.urlopen = lambda req, timeout: Resp(b"y" * len(body))
refused(lambda: cc.download(stub, tries=1), cc.DownloadFailed, "not the pinned release")
with open(target, "rb") as f:
    if f.read() != b"corrupt cache" or sorted(os.listdir(stub)) != ["stub.zip"]:
        raise SystemExit("a failed download touched the file already there or left a temp file")


def fail_replace(src, dst):
    raise PermissionError(f"simulated: cannot replace {dst}")


cc.urllib.request.urlopen, cc.os.replace = (lambda req, timeout: Resp(body)), fail_replace
refused(lambda: cc.download(stub, tries=1), cc.DownloadFailed, "simulated")
cc.os.replace = real_replace
with open(target, "rb") as f:
    if f.read() != b"corrupt cache" or sorted(os.listdir(stub)) != ["stub.zip"]:
        raise SystemExit(f"a failed replace left {sorted(os.listdir(stub))}")
if cc.download(stub, tries=1) != target or open(target, "rb").read() != body:
    raise SystemExit("a corrupt cache was not replaced by the verified download")
side = json.load(open(target + ".json"))
if side != {"size": len(body), "sha256": cc.SHA256, "url": cc.URL}:
    raise SystemExit(f"sidecar wrong: {side}")
cc.urllib.request.urlopen = lambda req, timeout: Resp(b"never fetched")
if cc.download(stub, tries=1) != target:
    raise SystemExit("a verified cache was not reused")
cc.urllib.request.urlopen = real_open
cc.URL, cc.SIZE, cc.SHA256, cc.MEMBER = saved
ok("206, wrong Content-Length, short body, an endless body (stopped by the byte cap) and wrong bytes "
   "refused with nothing left behind; a failed replace leaves no temp file; a corrupt cache is kept until "
   "a verified copy replaces it; a verified cache is reused")

# 3. the pinned release: identity, provenance, the two join traps
path = cc.download(folder)
STIG, TAUT, PALM = "HCXVJBMSMIARIN-PHZDYDNGSA-N", "LPXQRXLUHJKZIE-UHFFFAOYSA-N", "IPCSVZSSVZVIGE-UHFFFAOYSA-N"
ABSENT = "AAAAAAAAAAAAAA-AAAAAAAASA-N"
got = cc.find(path, inchikeys=[STIG, TAUT, PALM, ABSENT], blocks=["HCXVJBMSMIARIN"],
              identifiers=["CNP0389131.15", "CNP9999999.0"])
stig = got["inchikey"][STIG]
if ([r["identifier"] for r in stig] != ["CNP0389131.15"] or stig[0]["name"] != "STIGMASTEROL"
        or "83-48-7" not in stig[0]["cas"] or "Abies balsamea" not in stig[0]["organisms"]
        or "ChEBI NPs" not in stig[0]["collections"] or not stig[0]["dois"]):
    raise SystemExit(f"stigmasterol record wrong: {[(r['identifier'], r['name']) for r in stig]}")
ok(f"{STIG} -> CNP0389131.15 STIGMASTEROL, CAS 83-48-7; {len(stig[0]['organisms'])} organism names, "
   f"{len(stig[0]['collections'])} collections, {len(stig[0]['dois'])} DOIs")
TAUT_IDS = ["CNP0152746.0", "CNP0487418.0", "CNP0498209.0", "CNP0500747.0", "CNP0530747.0", "CNP0584344.0"]
if sorted(r["identifier"] for r in got["inchikey"][TAUT]) != TAUT_IDS:
    raise SystemExit(f"tautomer pair wrong: {[r['identifier'] for r in got['inchikey'][TAUT]]}")
ok(f"{TAUT} -> six COCONUT ids, {', '.join(TAUT_IDS)}: one key, several drawn tautomers")
if [r["identifier"] for r in got["inchikey"][PALM]] != ["CNP0420987.0"]:
    raise SystemExit("palmitic acid did not join to CNP0420987.0")
ok(f"{PALM} (palmitic acid; LIPID MAPS LMFA01010001, PubChem CID 985) -> CNP0420987.0")
blk = got["block"]["HCXVJBMSMIARIN"]
if len(blk) != 72 or {r["identifier"].split(".")[0] for r in blk} != {"CNP0389131"}:
    raise SystemExit(f"skeleton block wrong: {len(blk)} rows")
ok("first block HCXVJBMSMIARIN -> 72 rows sharing the skeleton, all CNP0389131.*")
if got["inchikey"][ABSENT] != [] or got["identifier"]["CNP9999999.0"] is not None:
    raise SystemExit("an absent key or id was not reported as absent")
if got["identifier"]["CNP0389131.15"]["standard_inchi_key"] != STIG:
    raise SystemExit("identifier lookup returned another record")
ok("absent key -> [], absent id -> None; CNP0389131.15 -> its own record")
print("PASS")
PYEOF
python3 test.py
```

Output on 2026-12-15, ending in `PASS`:

```text
ok   tiny release read (queries given as an iterator); the bytes parsed are the bytes hashed; unpinned bytes, wrong header, BOM, wrong or extra member, short row, bad key or id, non-ASCII digits, an unterminated quote, wrong row count and a CRC-only corruption refused; malformed and placeholder queries refused
ok   206, wrong Content-Length, short body, an endless body (stopped by the byte cap) and wrong bytes refused with nothing left behind; a failed replace leaves no temp file; a corrupt cache is kept until a verified copy replaces it; a verified cache is reused
ok   HCXVJBMSMIARIN-PHZDYDNGSA-N -> CNP0389131.15 STIGMASTEROL, CAS 83-48-7; 2256 organism names, 21 collections, 1194 DOIs
ok   LPXQRXLUHJKZIE-UHFFFAOYSA-N -> six COCONUT ids, CNP0152746.0, CNP0487418.0, CNP0498209.0, CNP0500747.0, CNP0530747.0, CNP0584344.0: one key, several drawn tautomers
ok   IPCSVZSSVZVIGE-UHFFFAOYSA-N (palmitic acid; LIPID MAPS LMFA01010001, PubChem CID 985) -> CNP0420987.0
ok   first block HCXVJBMSMIARIN -> 72 rows sharing the skeleton, all CNP0389131.*
ok   absent key -> [], absent id -> None; CNP0389131.15 -> its own record
PASS
```

Each check in the helper was disabled in turn (22 mutations: parsing from the hashed handle, the archive member, header, row
length, row identifier and key, row count, the CRC message, query validation, reading the queries
once, HTTP status, `Content-Length`, the byte cap, the download pin comparison, the cache check,
the reader's pin check, strict CSV, ASCII-only digits, both temp-file cleanups, list splitting,
first-block matching and the InChIKey pattern), and each one made this block fail.

## Sources

- COCONUT: https://coconut.naturalproducts.net; about and licence: https://coconut.naturalproducts.net/about;
  downloads: https://coconut.naturalproducts.net/download; API description:
  https://coconut.naturalproducts.net/api-documentation
- Earlier releases on Zenodo: https://doi.org/10.5281/zenodo.13382750
- Chandrasekhar V, Rajan K, Kanakam SRS, Sharma N, Weißenborn V, Schaub J, Steinbeck C. COCONUT 2.0:
  a comprehensive overhaul and curation of the collection of open natural products database.
  Nucleic Acids Res 2025;53:D634–D643. doi:10.1093/nar/gkae1063 (PMID 39588778)
- Sorokina M, Merseburger P, Rajan K, Yirik MA, Steinbeck C. COCONUT online: Collection of Open
  Natural Products database. J Cheminform 2021;13:2. doi:10.1186/s13321-020-00478-9 (PMID 33423696)
