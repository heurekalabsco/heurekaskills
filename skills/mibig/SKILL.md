---
name: mibig
description: Look up biosynthetic gene clusters in MIBiG (CC BY 4.0) — which cluster makes a natural product, its organism, locus, genes and biosynthetic class, and what experiment supports the link. Resolve and pin a release from the download host, read entries from the bulk JSON, and report status, quality and evidence rather than asserting the cluster is characterised.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, natural-products, genomics, metabolites, drug-discovery]
covers: [mibig, biosynthetic gene cluster, bgc, gene cluster, secondary metabolite, specialized metabolite, natural product, polyketide, pks, nrps, non-ribosomal peptide, ripp, ribosomally synthesized peptide, lanthipeptide, terpene, saccharide, genome mining, antismash, streptomyces, actinomycetota, cyanobacteria, aspergillus, biosynthesis, tailoring enzyme, knock-out, heterologous expression, gene cluster family, bgc accession]
papers: [PMID:43177858, PMID:39657789, PMID:36399496]
access: [open]
datasets: [https://dl.secondarymetabolites.org/mibig/mibig_json_5.0.tar.gz, https://mibig.secondarymetabolites.org/api/v1/stats, https://mibig.secondarymetabolites.org/api/v1/repository, https://dl.secondarymetabolites.org/mibig/mibig_prot_seqs_5.0.fasta]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: MIBiG release 5.0 (mibig_json_5.0.tar.gz posted 2026-Dec-02, 680504 bytes, sha256 3efd985726766b0669f16b68626e41700bf86fabc613d0bebe64a2ea8c319bf4, 3234 entries), mibig_gbk_5.0.tar.gz and mibig_prot_seqs_5.0.fasta, the MIBiG API build of 2026-04-13 reporting api 4.0alpha1, and the MIBiG JSON schemas served at meta.secondarymetabolites.org / Python 3.14.6 standard library only / macOS
  executed: 6
  unverified: 0
---

# MIBiG — biosynthetic gene clusters and the products they make

MIBiG is the community catalogue of biosynthetic gene clusters: the genomic loci that make
polyketides, non-ribosomal peptides, RiPPs, terpenes and saccharides. One entry pairs a
locus in a named organism with the compound or compounds that locus produces, plus the
genes, the biosynthetic class, and the literature behind the pairing. It answers *which
cluster makes this molecule, what is in it, and what was actually done to show that*.

Everything below was measured against release **5.0** on 2026-12-19. MIBiG is a catalogue of
genomes, not of chemistry: it records a SMILES per compound and pointers out to chemical
databases, and the joins are in *Joining to other skills*.

## Terms of use and access

**CC BY 4.0**, and the only place MIBiG states it is the footer of its own site:

> This work is licensed under a Creative Commons Attribution 4.0 International License.

Two things about reading that statement, because both have already misled people:

- **A plain fetch of the site will not show it.** `https://mibig.secondarymetabolites.org/download`
  returns a 615-byte shell containing `<div id="app"></div>` and no licence string of any
  kind; the site is a JavaScript application and the footer is assembled in the browser. A
  fetch that finds no licence here is a fact about the fetch. The footer is site-wide, so any
  page shows it once rendered. Without a browser, read it out of the application bundle the
  page loads — the markup carries `rel="license" href="http://creativecommons.org/licenses/by/4.0/"`
  twice, next to that sentence. Verified both ways on 2026-12-19.
- **Nothing in the distribution repeats it.** The 5.0 archive holds 3,234 `BGC*.json` files
  and no `LICENSE`, `README` or `COPYING`; the GitHub repository that tracks the JSON
  curation data reports no licence at all through the GitHub API and serves 404 for
  `LICENSE`. MIBiG's own code repositories are Apache-2.0 and AGPL-3.0, which govern software
  and say nothing about the data.

**Do not take the licence from a repackager.** A Zenodo deposit of the 4.0 files
(`10.5281/zenodo.24283808`, November 2026, one individual as sole creator) applies **MIT** to
material its own description says "were sourced from the download page of the MIBiG website".
A third party cannot license somebody else's data, and a more permissive licence from one
does not override the original. If you cite a DOI for a MIBiG release, check who deposited it.

**No key, no account, no registration, no agreement.** The footer asks for
`doi:10.1093/nar/gkae1115`, the MIBiG 4.0 paper; the 5.0 paper
(`doi:10.1093/nar/gkag1161`) was first published on 2026-12-12 and the footer has not caught
up, so cite the release you actually read and the paper that describes it.

### What MIBiG carries from elsewhere

MIBiG's grant is over MIBiG's compilation. Three classes of borrowed content sit inside it,
counted in 5.0:

| what | how much | whose terms |
|---|---|---|
| INSDC nucleotide accessions in `loci[].accession` | 2,939 distinct across 3,258 loci | the JSON holds the accession only, no sequence |
| sequence and annotation in the GBK bundle | 2,780 records, 377,798,217 bytes unpacked | GenBank, reprocessed through antiSMASH |
| chemical database pointers in `compounds[].databaseIds` | 4,555 identifier strings: npatlas 2,384, pubchem 1,743, chemspider 195, chebi 96, cyanometdb 68, chembl 58, lotus 11 | pointers, not records |

The GBK side has an explicit upstream grant that reaches downstream users. NCBI's GenBank
page states: *"NCBI places no restrictions on the use or distribution of the GenBank data.
However, some submitters may claim patent, copyright, or other intellectual property rights
in all or a portion of the data they have submitted."* That caveat is NCBI's, not MIBiG's, and
NCBI says plainly it cannot resolve it.

The compound side needs more care, and this is the part to read before building a commercial
pipeline on MIBiG's chemistry fields. Those `npatlas:` pointers go to the Natural Products
Atlas, whose download page reads *"Creative Commons Attribution-Noncommercial 4.0
International License"* and which links `licenses/by-nc/4.0` from its home and about pages
too — a non-commercial licence, read on all three on 2026-12-19. Count the pointers in
whichever unit you are going to quote, because three are easy to confuse: **2,384 identifier
strings**, sitting on **2,354 compound records**, across **1,345 entries**. An identifier is a
pointer, and a pointer is a fact; following one lands you under the destination's terms, which
is a decision you make and not one MIBiG makes for you.

For anything stronger than a pointer, read the changelog, and match the exact string rather
than the word. **742** of the 3,234 entries carry the line `Updated compound(s) information
(NPAtlas curation)` — compound *information*, and the figure the exposure rests on. A further
**258** entries mention NPAtlas without ever carrying that line, and the NPAtlas clause in
every one of those mentions is a link being added or corrected: across the 264 entries with a
non-curation NPAtlas line there are 267 such lines — `Added NPAtlas links to compounds: …`
(240), `Linked new NPAtlas id for …` (21), `Updated NPAtlas ID for compounds: …` (4) and two
one-offs. Adding a link is adding a pointer, not importing a value, so those are not exposure.
Matching `npatlas` case-insensitively anywhere in a record reaches 1,463 entries, but that
sweeps in the identifiers themselves and is not a provenance count at all.

So the exposure is those 742 entries, and MIBiG publishes no per-field provenance to narrow it
further: of the 5,083 compound records carrying a SMILES, 2,345 also carry an NPAtlas
identifier and 1,622 carry no chemical-database identifier of any kind, so no record tells you
which of its own values that curation round moved. MIBiG's CC BY 4.0 is the whole of the grant
you have over those fields. Where clean provenance on a structure matters, take the structure
from a source that grants it directly and use MIBiG for the genomics — see *Joining to other
skills*.

## Finding the release, and which one you are reading

**The version on the download page is not the newest release.** On 2026-12-19 the rendered
page's top entry is *Version 4.0 (November 15, 2024)* and it links no 5.0 files, while the
download host has served `mibig_json_5.0.tar.gz` since 2026-Dec-02. The repository browser on
the same site serves 5.0 data. Resolve the release from the download host, never from the page.

The host's directory listing is ordinary server-rendered HTML — unlike the site, it needs no
browser — so the newest release is discoverable in one request. URLs follow
`https://dl.secondarymetabolites.org/mibig/mibig_json_<version>.tar.gz`, confirmed against the
page's own links for 1.0 through 4.0 and against the listing for 5.0. Every release back to
1.0 is retained, so pinning works.

Two names in that listing are not releases. `mibig_json_5.0rc1.tar.bz2` is a release
candidate from September 2026 and `mibig_json_4.0_all_jsons.tar.xz` is a side bundle; match
`mibig_json_<major>.<minor>.tar.gz` exactly or you will pin a candidate.

**The 5.0 archives are xz inside a `.tar.gz` name.** Measured first bytes: `mibig_json_1.0`
through `mibig_json_4.0` begin `1f 8b` (gzip), while `mibig_json_5.0.tar.gz` and
`mibig_gbk_5.0.tar.gz` begin `fd 37 7a 58 5a 00` — the xz magic — and `mibig_json_5.0rc1.tar.bz2`
begins `BZh`. `tarfile.open(path, "r:gz")` raises `ReadError: not a gzip file` on every 5.0
file; `tarfile.open(path, "r:*")` reads all of them. Command-line `tar -xzf` extracted the
same file without complaint on macOS, where libarchive sniffs the container and disregards the
flag — which is exactly why a shell test can pass while the code fails. Sniff the magic, or
let `r:*` do it.

## The helper

Write this to `mibig.py`. Every fetch raises `MibigError` on failure, and every accessor
distinguishes *the field is absent* from *the value is zero, empty or false* — both matter in
this data, where `0` is a real coordinate and `-1` is a real sentinel.

```python
# mibig.py
import http.client, json, os, re, tarfile
import urllib.error, urllib.parse, urllib.request

DL = "https://dl.secondarymetabolites.org/mibig/"
API = "https://mibig.secondarymetabolites.org/api/v1/"
HDRS = {"User-Agent": "mibig-reader/1.0"}


class MibigError(RuntimeError):
    """The instrument failed. Never raised to mean the answer is empty."""


def _get(url, timeout=180):
    """Return (bytes, final_url), or raise MibigError.

    There is deliberately no `status != 200` test: urlopen raises outside 2xx, so such a
    check never sees a non-2xx response and is dead code. A 203 or 206 with a usable body
    is accepted.
    """
    want = urllib.parse.urlsplit(url).netloc
    try:
        req = urllib.request.Request(url, headers=HDRS)
        with urllib.request.urlopen(req, timeout=timeout) as r:
            final = r.geturl()
            if urllib.parse.urlsplit(final).netloc != want:
                raise MibigError(f"{url} redirected off-host to {final}")
            body = r.read()
    except urllib.error.HTTPError as e:
        raise MibigError(f"{url} -> HTTP {e.code} {e.reason}") from None
    except urllib.error.URLError as e:
        raise MibigError(f"{url} -> no response ({e.reason})") from None
    except http.client.IncompleteRead as e:
        raise MibigError(f"{url} -> truncated transfer: {len(e.partial)} bytes, "
                         f"{e.expected} more expected") from None
    return body, final


def api(path):
    """One API call. A 2xx carrying an HTML error page is a failure, not an empty answer."""
    body, _ = _get(API + path)
    try:
        return json.loads(body)
    except json.JSONDecodeError:
        raise MibigError(f"{API + path} -> 2xx but not JSON: {body[:120]!r}") from None


def releases():
    """Every final JSON release on the download host, oldest first. No browser needed."""
    body, _ = _get(DL)
    rows = re.findall(
        r'<a href="(mibig_json_([0-9]+\.[0-9]+)\.tar\.gz)"[^>]*>[^<]*</a></td>'
        r'<td class="size">([^<]*)</td><td class="date">([^<]*)</td>',
        body.decode("utf-8", "replace"))
    if not rows:
        raise MibigError(f"{DL} -> 2xx but no mibig_json_*.tar.gz rows; listing format changed")
    rows.sort(key=lambda r: tuple(int(p) for p in r[1].split(".")))
    return [{"version": v, "file": f, "size": s.strip(), "posted": d.strip()}
            for f, v, s, d in rows]


def container(head):
    """What the bytes are, whatever the file is called."""
    if head.startswith(b"\x1f\x8b"):
        return "gzip"
    if head.startswith(b"\xfd7zXZ\x00"):
        return "xz"
    if head.startswith(b"BZh"):
        return "bzip2"
    return "unknown"


def fetch_release(version, dest):
    """Download and unpack one release. Returns (directory, member count)."""
    os.makedirs(dest, exist_ok=True)
    name = f"mibig_json_{version}.tar.gz"
    archive = os.path.join(dest, name)
    if not os.path.exists(archive):
        body, _ = _get(DL + name)
        with open(archive, "wb") as fh:
            fh.write(body)
        print(f"  {name}: {len(body)} bytes, container {container(body[:6])}")
    try:
        with tarfile.open(archive, "r:*") as tar:   # r:gz raises on every 5.0 file
            members = [m.name for m in tar.getmembers() if m.isfile()]
            tar.extractall(dest, filter="data")
    except tarfile.ReadError as e:
        raise MibigError(f"{archive} unreadable as a tar archive: {e}") from None
    root = os.path.join(dest, f"mibig_json_{version}")
    if not os.path.isdir(root):
        raise MibigError(f"{archive} unpacked without a mibig_json_{version}/ directory")
    return root, len(members)


def load(root):
    """accession -> path. Accessions are BGC + 7 digits and are case-sensitive."""
    idx = {fn[:-5]: os.path.join(root, fn) for fn in sorted(os.listdir(root))
           if re.fullmatch(r"BGC\d{7}\.json", fn)}
    if not idx:
        raise MibigError(f"{root} holds no BGC*.json files")
    return idx


def entry(idx, accession):
    """One record. A miss raises KeyError naming the release — it is not a fetch failure."""
    if accession not in idx:
        raise KeyError(f"{accession} is not in this release "
                       f"({len(idx)} entries; accessions are case-sensitive)")
    with open(idx[accession]) as fh:
        return json.load(fh)


def coordinates(locus):
    """0-0 means the whole referenced record. Never test these with truthiness."""
    loc = locus.get("location")
    if loc is None:
        return "no location field"
    a, b = loc.get("from"), loc.get("to")
    if a is None or b is None:
        return "location present, bounds absent"
    if a == 0 and b == 0:
        return "whole referenced record (0-0)"
    return f"{a}-{b}"


def product_names(rec):
    """An empty list means MIBiG records no product here. That is an answer."""
    return [c["name"] for c in rec.get("compounds") or []]


def gene_table(rec):
    """(annotated, added, deleted). A missing `genes` key means no gene annotation."""
    g = rec.get("genes")
    if g is None:
        return [], [], []
    return (g.get("annotations") or [], g.get("to_add") or [], g.get("to_delete") or [])


def gene_product(ann):
    """`product` may be absent or present-and-empty. Both mean unassigned."""
    if "product" not in ann:
        return None, "no product key"
    if ann["product"] == "":
        return None, "product key present, empty"
    return ann["product"], "assigned"


DIRECT = {"Knock-out studies", "Enzymatic assays", "Heterologous expression",
          "In vitro expression"}
CORRELATIVE = {"Gene expression correlated with compound production",
               "Correlation of genomic and metabolomic data"}
PREDICTED = {"Homology-based prediction"}
SYNTHETIC = {"Synthetic-bioinformatic natural product (syn-BNP)"}


def basis(rec):
    """The strongest cluster-to-product link this entry records.

    'unrecorded' is a fact about the record, not about the biology: the entry still cites
    papers, and MIBiG only made this field structured in its later releases.
    """
    methods = {e.get("method") for locus in rec.get("loci") or []
               for e in locus.get("evidence") or []}
    if methods & DIRECT:
        return "direct", "a gene was knocked out, expressed heterologously or assayed"
    if methods & SYNTHETIC:
        return "synthetic", "the predicted product was chemically synthesised"
    if methods & CORRELATIVE:
        return "correlative", "genotype and metabolite co-vary; nothing was perturbed"
    if methods & PREDICTED:
        return "predicted", "homology only - no experiment supports this link"
    return "unrecorded", "no method in this entry; only its references"


def evidence(rec):
    """Every recorded method with its references. `references` is often an absent key."""
    out = {"locus": [], "compound": [],
           "legacy_references": list(rec.get("legacy_references") or [])}
    for locus in rec.get("loci") or []:
        for ev in locus.get("evidence") or []:
            out["locus"].append({"method": ev.get("method"),
                                 "references": list(ev.get("references") or []),
                                 "accession": locus.get("accession")})
    for comp in rec.get("compounds") or []:
        for ev in comp.get("evidence") or []:
            out["compound"].append({"compound": comp.get("name"),
                                    "method": ev.get("method"),
                                    "references": list(ev.get("references") or [])})
    return out


def classes(rec):
    bio = rec.get("biosynthesis") or {}
    return [(c.get("class"), c.get("subclass")) for c in bio.get("classes") or []]


def xrefs(rec):
    """databaseIds grouped by destination. Pointers, not records."""
    out = {}
    for comp in rec.get("compounds") or []:
        for did in comp.get("databaseIds") or []:
            src, _, acc = did.partition(":")
            out.setdefault(src, set()).add(acc)
    return {k: sorted(v) for k, v in sorted(out.items())}
```

## Get the files

One request resolves the release, one downloads it. The JSON release is under 700 KB — pull
the GBK bundle only when you need sequence.

```python
import hashlib, mibig as M

rs = M.releases()
for r in rs:
    print(f"  {r['version']:5s} {r['size']:>10s}  {r['posted']}  {r['file']}")
newest = rs[-1]["version"]

root, members = M.fetch_release(newest, "mibig_data")
idx = M.load(root)

# MIBiG publishes no digest, so fingerprint what you pinned and record it yourself.
digest = hashlib.sha256(open(f"mibig_data/mibig_json_{newest}.tar.gz", "rb").read()).hexdigest()
print(f"release {newest}: {members} files in archive, {len(idx)} accessions indexed")
print(f"sha256 {digest}")

# A drift check, not a failure: a release legitimately lags the live database as entries
# are curated, so report the delta rather than refusing on it.
live = M.api("stats")["counts"]
print(f"live database declares {live['total']} "
      f"(active {live['active']}, retired {live['retired']}, pending {live['pending']})")
print(f"delta release-to-live: {live['total'] - len(idx)}")
```

On 2026-12-19 this prints ten releases from 1.0 to 5.0, resolves 5.0, and reports 3,234 files,
3,234 accessions, sha256 `3efd985726766b0669f16b68626e41700bf86fabc613d0bebe64a2ea8c319bf4`
(identical across two downloads) and a delta of 0. Pinning 4.0 instead gives 3,013 entries.

**A cut download does fail, but not on the last few bytes**, and the boundary is worth knowing
before you rely on it. Truncating the tail and reopening with `r:*`, measured on 2026-12-19:
`mibig_json_5.0.tar.gz` still opens with all 3,234 members at −40 bytes and raises `EOFError`
at −48; the gzip `mibig_json_4.0.tar.gz` still opens with all 3,013 at −32 and raises at −64.
The tolerated window is trailing container padding, so **no truncation that loses a record
passed silently** — every one that reached a member raised. That makes the end-of-stream
marker a real guard against a cut transfer, and the file count plus the digest the guard
against everything else. This was tested against truncation only, not a corrupted middle.

Three other bundles sit beside the JSON. Their coverage is **not** the same, which the download
page's "all entries" wording does not convey — measured on 2026-12-19:

| file | bytes | entries covered |
|---|---|---|
| `mibig_json_5.0.tar.gz` | 680,504 | 3,234 — every entry |
| `mibig_gbk_5.0.tar.gz` | 65,655,552 | 2,780 — missing all 378 retired, 75 active, 1 pending |
| `mibig_prot_seqs_5.0.fasta` | 32,979,945 | 2,582 accessions over 50,188 protein sequences — missing all 378 retired, the same 75 active, and all 199 pending |

The FASTA headers are pipe-delimited and carry the entry version:
`>BGC0000001.6|c1|1-1083|+|AEK75490.1|protein_methyltransferase|AEK75490.1`. The
`mibig_antismash_*` bundles are antiSMASH runs over older releases (3.1 and 4.0) and
`mibig_repository_2.0.tar.bz2` is 9.1 GiB; none of them answers a metadata question.

## Read one cluster

```python
import mibig as M

idx = M.load("mibig_data/mibig_json_5.0")
rec = M.entry(idx, "BGC0000001")

print(rec["accession"], "entry version", rec["version"])
print(" status", rec["status"], "| quality", rec["quality"],
      "| completeness", rec["completeness"])
print(" organism:", rec["taxonomy"]["name"], "| NCBI taxid", rec["taxonomy"]["ncbiTaxId"])
print(" class:", M.classes(rec))
for locus in rec["loci"]:
    print(" locus:", locus["accession"], "|", M.coordinates(locus))
print(" products:", M.product_names(rec) or "none recorded in this entry")

annotated, added, deleted = M.gene_table(rec)
print(f" genes: {len(annotated)} annotated, {len(added)} added, {len(deleted)} deleted")
for ann in annotated:
    product, how = M.gene_product(ann)
    print("   ", ann["id"], ann.get("name"), "->", product, f"[{how}]")

tier, why = M.basis(rec)
print(" basis:", tier, "-", why)
ev = M.evidence(rec)
for e in ev["locus"]:
    refs = e["references"] or ev["legacy_references"]      # the key is often absent
    where = "own" if e["references"] else "entry legacy_references"
    print("   ", e["method"], "on", e["accession"], "| refs:",
          ", ".join(refs) or "none recorded", f"({where})")
print(" chemical pointers:", M.xrefs(rec))
```

A 5.0 record carries `accession`, `version`, `changelog`, `quality`, `status`,
`completeness`, `loci`, `biosynthesis`, `compounds` and `taxonomy` — all present on every one
of the 3,234 entries — plus five optional keys: `genes` (983 entries), `legacy_references`
(2,667), `retirement_reasons` (378), `comment` (185) and `see_also` (92).

Four things in that record will mislead a parser:

- **`genes` is absent from 2,251 of 3,234 entries.** Most entries name no genes at all. Where
  it is present, `annotations` carries 6,604 rows across the registry, of which 561 have no
  `product` key and 50 have `product: ""`. Neither is an error.
- **`loci[].location` is `{"from": 0, "to": 0}` on 1,403 of 3,258 loci**, meaning the whole
  referenced record. Domain locations inside `biosynthesis.modules` use `{"from": -1, "to": -1}`
  for the same purpose. `if location["from"]:` is wrong in both directions.
- **`evidence[].references` is an absent key on 1,375 of the 2,121 locus-evidence records**
  (across 900 entries), although the published schema marks it required with at least one
  item. The citation for those is usually in the entry's `legacy_references`. Read it with
  `.get`, fall back, and say which one you used.
- **`loci[].accession` is not always an accession.** 149 of 3,258 carry no `.version` suffix,
  and four are free text — `N/A`, `TBD`, `XXX`, and one comma-separated list of 13 accessions
  in a single string. All four sit on retired entries, so filtering to `status == "active"`
  removes them in 5.0.

The 3,234 accessions run from `BGC0000001` to `BGC0003386` with **152 numbers in that range
issued to nothing**, so iterating the range is not the same as iterating the catalogue.

MIBiG publishes its schemas at `https://meta.secondarymetabolites.org/schemas/mibig/`, and
they are a second source for field meanings — but they do not match the distributed files
everywhere. Read against the served copies on 2026-12-19: the schema spells four keys
`retirementReasons`, `seeAlso`, `toAdd` and `toDelete` where the files use
`retirement_reasons`, `see_also`, `to_add` and `to_delete`; its `completeness` enum reads
`unknown | incomplete | complete` where the files carry `partial`; and its locus-method enum
omits `Synthetic-bioinformatic natural product (syn-BNP)`, which one entry uses. Take field
names and values from the files, and the field *meanings* from the schema.

## Find the cluster that makes a compound

MIBiG has no per-entry endpoint. `/repository/BGC0000001`, `/api/v1/repository/BGC0000001`
and `/api/v1/search` all answered 404 on 2026-12-19, and the site application's own routing
table defines no entry route at all — the repository browser renders one table and links
nothing. Search the release you downloaded, or the one live index endpoint that does exist.

```python
import json, mibig as M

idx = M.load("mibig_data/mibig_json_5.0")

def producers(idx, text):
    """Entries whose recorded product name contains `text`. [] means MIBiG records none."""
    hits, needle = [], text.casefold()
    for acc, path in idx.items():
        with open(path) as fh:
            rec = json.load(fh)
        for comp in rec.get("compounds") or []:
            if needle in comp["name"].casefold():
                hits.append((acc, comp["name"], rec["status"], rec["quality"],
                             rec["completeness"], rec["taxonomy"]["name"]))
                break
    return sorted(hits)

for h in producers(idx, "erythromycin"):
    print(h)

# The live index: one 822 KB array of every entry, with accession.version, status, quality,
# completeness, products, classes and organism. No per-entry call, and no download.
rows = M.api("repository")
print(len(rows), "rows;", rows[0])
```

On 2026-12-19 `erythromycin` returns `BGC0000055` in *Saccharopolyspora erythraea* NRRL 2338
(complete) and `BGC0000054` in *Aeromicrobium erythreum*; `vancomycin` returns `BGC0000455` in
*Amycolatopsis orientalis*.

Match on names with care. 36 compound names carry leading or trailing whitespace, so an exact
`==` misses them where a case-folded substring does not, and three "names" are not names at
all but a KEGG compound id and two UNII codes. Where you need a reliable compound join, go
through the structure, not the string.

The live index agreed with the 5.0 release exactly on 2026-12-19: 3,234 accessions in both,
every per-entry `version` equal, and every `status`, `quality`, `completeness` and
product-name list equal. That makes it the cheapest way to tell whether your pinned release is
still the live one.

## Three flags, three different questions

`status`, `quality` and `completeness` are independent, and collapsing them is the most likely
way to report something false. Counts over all 3,234 entries in 5.0:

| field | values measured | what it says |
|---|---|---|
| `status` | active 2,657, retired 378, pending 199 | whether the entry is part of the catalogue. A retired entry is not a result. The schema also permits `embargoed`; no 5.0 entry carries it |
| `quality` | questionable 2,926, high 235, low 42, medium 31 | how far MIBiG's curation has got, **not** a verdict on the science. `questionable` is what 90% of entries carry and mostly marks annotation that predates the current standard |
| `completeness` | unknown 2,272, complete 883, partial 79 | whether the recorded locus spans the whole pathway. Treating a `partial` or `unknown` cluster as a complete pathway is a scientific error, not a formatting one |

Retired entries say why: the 378 carry 382 `retirement_reasons` lines over 134 distinct
reasons, led by `validation failed` (113), `Missing gene annotations` (47), `Missing compound
name` (27) and `Entry is spread over multiple contigs` (19). Twenty-seven entries record no
compound at all, and every one of them is retired — so for an active entry, an empty product
list does not occur in 5.0.

A retirement is often a redirect rather than a dead end. 92 entries carry `see_also`, 89 of
them retired, and for a duplicate it names the surviving entry: `BGC0000061` is retired as
`Duplicate of BGC0000034` and its `see_also` is `["BGC0000034"]`. Follow it before reporting
nothing.

## What "experimentally characterised" means here, measured

MIBiG describes its entries as experimentally characterised, and most of them are, but the
*record* does not always carry the basis. Classify by the strongest method in
`loci[].evidence` and the 3,234 entries fall out as:

| basis | all entries | active only |
|---|---|---|
| direct — knock-out, heterologous expression, enzymatic or in vitro assay | 1,217 | 886 |
| correlative — expression or metabolomics co-varies, nothing perturbed | 184 | 115 |
| predicted — homology only | 25 | 14 |
| synthetic — the predicted product was chemically made | 1 | 0 |
| **no method recorded** | **1,807** | **1,642** |

So 886 of the 2,657 active entries record a direct experiment linking cluster to product, and
1,642 record no method. **That absence is about the record, not the biology**, and it tracks
when the entry was submitted rather than how good it is. Grouping all 3,234 entries by the
date of their first changelog release:

| first submitted | entries | no method recorded |
|---|---|---|
| 2015 | 1,233 | 853 (69%) |
| 2016 | 87 | 76 (87%) |
| 2018 | 406 | 375 (92%) |
| 2019 | 276 | 221 (80%) |
| 2022 | 714 | 282 (39%) |
| 2024 | 355 | 0 |
| 2026 | 161 | 0 |

Every entry submitted in 2024 or 2026 carries a method; the gap is entirely in the back
catalogue. Those older entries still cite literature — 1,777 of the 1,807 carry
`legacy_references`, and only 8 of 3,234 entries carry no reference of any kind — so an old
entry can be well supported in its paper and silent in its JSON. The honest report is the
method with its reference where there is one, the citation alone where there is not, and never
the bare phrase.

The 25 homology-only entries are the ones to watch, because they look like every other active
entry and assert no experiment at all. In the other direction, one active entry —
`BGC0002816` — records `Knock-out studies` on its locus plus NMR and MS/MS on its compound,
and carries no citation anywhere: no `references` on the locus evidence, empty `references`
on both compound evidence records, and no `legacy_references` key. Three methods asserted
with nothing to check them against.

The compound side is separately evidenced, and that evidence is about the molecule rather than
about which genes make it. All 3,594 `compounds[].evidence` records, by method: NMR 1,689,
mass spectrometry 1,033, MS/MS 418, `Other` 199, chemical derivatisation 108, X-ray
crystallography 59, total synthesis 50, and 38 reading `Experimental values match with
authentic standard`.

```python
import collections, json, mibig as M

idx = M.load("mibig_data/mibig_json_5.0")
tiers, by_status = collections.Counter(), collections.Counter()
for acc, path in idx.items():
    with open(path) as fh:
        rec = json.load(fh)
    tier, _ = M.basis(rec)
    tiers[tier] += 1
    by_status[(rec["status"], tier)] += 1
for tier, n in tiers.most_common():
    print(f"{n:6d}  {tier}  (active {by_status[('active', tier)]})")
```

## Joining to other skills

MIBiG owns the genomic half of natural-product discovery and nothing else in this registry
covers it. Hand each other half off rather than re-deriving it here.

- **Chemistry.** `compounds[].databaseIds` already carries a PubChem CID for 1,743 compounds —
  take it and use `pubchem` rather than resolving the name. For a compound with no CID, go
  through the structure: `unichem` cross-references by standard InChIKey, and `coconut` holds
  the open natural-product structure space with its own CC0 grant, which is the one to prefer
  when a structure's provenance has to be clean. `chebi-rhea` owns the reaction side. Join on
  structure, never on a compound name.
- **Organism.** `taxonomy.ncbiTaxId` is present on all 3,234 entries and is the reliable key;
  organism *names* are not — 83 contain doubled spaces. `ncbi-datasets` resolves the taxid and
  fetches assemblies; `gtdb` gives the bacterial and archaeal lineage where NCBI's and GTDB's
  disagree. MIBiG's organism is the one whose genome carries the cluster, which is not always
  the organism a compound was isolated from — `coconut` records the latter.
- **Genes.** `genes.annotations[].product` is a free-text product string, not a domain call.
  For domain architecture on a cluster's proteins, pull the sequences from
  `mibig_prot_seqs_5.0.fasta` and use `interpro`.
- **Spectra.** MIBiG records no spectra. `gnps` and `massbank` hold reference MS/MS, reachable
  from a MIBiG compound once you have its InChIKey.

## What does not work

- There is no per-entry REST endpoint and no per-entry page. Build around the release, not
  around per-id calls.
- `tarfile.open(path, "r:gz")` on any 5.0 archive. Use `"r:*"`.
- Resolving the newest release from the download *page*: its top entry is 4.0, one release
  behind the host.
- A `curl -o file.tar.gz` that ignores the status code. A missing release returns a 153-byte
  nginx HTML 404 page written straight into the file, and the error surfaces later as an
  unreadable archive. Use `curl -f`, or check the code.
- Lower-case or short accessions. `bgc0000001` and `BGC000001` are both misses.
- `/api/v1/stats` and `/api/v1/repository` answer `404` to `HEAD` and `200` to `GET`. A
  HEAD-only reachability check reports them dead.
- Treating "the archive opened" as "the download was complete". It opens with the last
  40 bytes missing. Nothing is lost inside that window, but the count and the digest are what
  actually tell you, not the fact that `tarfile` did not complain.

## Try it

A self-contained check that this skill still holds. Public data, no account, no key.

**Data** — the MIBiG download host listing and release 5.0:

    https://dl.secondarymetabolites.org/mibig/
    https://dl.secondarymetabolites.org/mibig/mibig_json_5.0.tar.gz
    https://mibig.secondarymetabolites.org/api/v1/stats

CC BY 4.0, stated in the rendered footer of `mibig.secondarymetabolites.org` and in the
application bundle that page loads. No account, no licence acceptance. Last confirmed
reachable 2026-12-19. The block routes through the trap: it asserts that `r:gz` *fails* on the
current release, because a reader who writes `r:gz` gets a corruption error on a file that is
fine.

```python
import http.client, json, os, re, tarfile, urllib.error, urllib.parse, urllib.request

DL = "https://dl.secondarymetabolites.org/mibig/"
API = "https://mibig.secondarymetabolites.org/api/v1/"


def get(url, timeout=180):
    want = urllib.parse.urlsplit(url).netloc
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "mibig-reader/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            assert urllib.parse.urlsplit(r.geturl()).netloc == want, r.geturl()
            return r.read()
    except urllib.error.HTTPError as e:
        raise SystemExit(f"{url} -> HTTP {e.code} {e.reason}") from None
    except http.client.IncompleteRead as e:
        raise SystemExit(f"{url} -> truncated: {len(e.partial)} bytes") from None


listing = get(DL).decode("utf-8", "replace")
rows = re.findall(r'<a href="mibig_json_([0-9]+\.[0-9]+)\.tar\.gz"', listing)
assert rows, "listing served but carries no release rows"
# Sort numerically, never as strings: "10.0" < "5.0" lexically.
newest = max(rows, key=lambda v: tuple(int(p) for p in v.split(".")))
# Releases are retained, so the newest can only move forward. Which candidates and side
# bundles exist is reported, not asserted: that moves with upstream, and an upstream release
# must not read here as a failure. The regex above is what excludes them.
assert tuple(int(p) for p in newest.split(".")) >= (5, 0), f"newest final release is {newest}"
side = re.findall(r'<a href="(mibig_json_[^"]*)"', listing)
print("newest final JSON release:", newest)
print("not releases, correctly skipped:",
      sorted(s for s in side if not re.fullmatch(r"mibig_json_[0-9]+\.[0-9]+\.tar\.gz", s)))

blob = get(f"{DL}mibig_json_{newest}.tar.gz")
head = blob[:6]
print(f"bytes: {len(blob)}  first 6: {head.hex()}")
os.makedirs("mibig_tryit", exist_ok=True)
path = os.path.join("mibig_tryit", f"mibig_json_{newest}.tar.gz")
with open(path, "wb") as fh:
    fh.write(blob)

# The trap, asserted: the name says gzip and the bytes are not.
if head.startswith(b"\xfd7zXZ\x00"):
    try:
        tarfile.open(path, "r:gz")
        raise AssertionError("r:gz unexpectedly opened an xz archive")
    except tarfile.ReadError as e:
        print("r:gz on an xz archive ->", e)
with tarfile.open(path, "r:*") as tar:
    files = [m.name for m in tar.getmembers() if m.isfile()]
    tar.extractall("mibig_tryit", filter="data")

root = os.path.join("mibig_tryit", f"mibig_json_{newest}")
accs = sorted(f[:-5] for f in os.listdir(root) if re.fullmatch(r"BGC\d{7}\.json", f))
live = json.loads(get(API + "stats"))["counts"]
print(f"archive files {len(files)} | indexed {len(accs)} | live total {live['total']} "
      f"| delta {live['total'] - len(accs)}")
assert len(files) == len(accs), "archive holds files that are not BGC records"
assert live["active"] + live["retired"] + live["pending"] == live["total"]

REQUIRED = ["accession", "version", "changelog", "quality", "status", "completeness",
            "loci", "biosynthesis", "compounds", "taxonomy"]
missing, no_genes, zero_loc, no_refs = 0, 0, 0, 0
for acc in accs:
    with open(os.path.join(root, acc + ".json")) as fh:
        rec = json.load(fh)
    assert rec["accession"] == acc, f"{acc}: filename and accession disagree"
    missing += sum(1 for k in REQUIRED if k not in rec)
    taxid = rec["taxonomy"]["ncbiTaxId"]
    assert type(taxid) is int and taxid > 0, f"{acc}: taxid {taxid!r}"   # bool is an int
    no_genes += "genes" not in rec
    for locus in rec["loci"]:
        loc = locus["location"]
        zero_loc += (loc.get("from") == 0 and loc.get("to") == 0)
        for ev in locus.get("evidence") or []:
            no_refs += "references" not in ev
print(f"required keys absent anywhere: {missing}")
print(f"entries with no genes key: {no_genes} | loci at 0-0: {zero_loc} "
      f"| locus evidence with no references key: {no_refs}")
assert missing == 0

with open(os.path.join(root, "BGC0000001.json")) as fh:
    one = json.load(fh)
print("BGC0000001:", one["taxonomy"]["name"], "| taxid", one["taxonomy"]["ncbiTaxId"],
      "|", [c["class"] for c in one["biosynthesis"]["classes"]],
      "|", [c["name"] for c in one["compounds"]])
print("  locus", one["loci"][0]["accession"], one["loci"][0]["location"],
      "| method", [e["method"] for e in one["loci"][0]["evidence"]])
assert one["taxonomy"]["ncbiTaxId"] == 263358                  # the value, not its shape
assert one["loci"][0]["location"] == {"from": 0, "to": 0}      # a real zero, not a null
assert "references" not in one["loci"][0]["evidence"][0]        # cited via legacy_references
assert one["legacy_references"] == ["pubmed:21656887"]

for acc in ["bgc0000001", "BGC000001", "BGC0000015"]:
    assert acc not in accs, f"{acc} unexpectedly present"
print("case-folded, short and unissued accessions all miss, as they should")
```

**Expect**

*Invariants* — a failure here means this skill is wrong, not that MIBiG moved:

- the archive's file count equals the number of `BGC\d{7}.json` names in it;
- every entry's `accession` equals its filename stem, and `taxonomy.ncbiTaxId` is an integer;
- `active + retired + pending` equals `total` in `/api/v1/stats`;
- the ten keys in `REQUIRED` are present on every entry, so `missing` is 0;
- the resolved version never goes backwards — old releases are retained, so the floor holds;
- a release candidate or side bundle is never selected. That one is structural rather than
  asserted: the version group is `\d+\.\d+` followed immediately by `.tar.gz`, which no
  candidate filename satisfies. The printed list says which ones were there to be skipped;
- `bgc0000001`, `BGC000001` and `BGC0000015` are all misses. The first two are structural too,
  since `accs` is built from `BGC\d{7}\.json`; only the third can actually fail.

*Observed on 2026-12-19, release 5.0* — a mismatch is drift to look at, not a bug:

```
newest final JSON release: 5.0
not releases, correctly skipped: ['mibig_json_4.0_all_jsons.tar.xz', 'mibig_json_5.0rc1.tar.bz2']
bytes: 680504  first 6: fd377a585a00
r:gz on an xz archive -> not a gzip file
archive files 3234 | indexed 3234 | live total 3234 | delta 0
required keys absent anywhere: 0
entries with no genes key: 2251 | loci at 0-0: 1403 | locus evidence with no references key: 1375
BGC0000001: Verrucosispora maris AB-18-032 | taxid 263358 | ['PKS'] | ['abyssomicin C', 'atrop-abyssomicin C']
  locus JF752342.1 {'from': 0, 'to': 0} | method ['Knock-out studies']
case-folded, short and unissued accessions all miss, as they should
```

The three `BGC0000001` assertions at the end are pinned on purpose: that entry's locus
coordinates are a genuine `0-0`, its evidence record genuinely has no `references` key, and
its citation genuinely lives in `legacy_references`. If MIBiG fills any of them in, the
assertions fail and the fallback described under *Read one cluster* needs re-measuring —
which is the point.

## Sources

- MIBiG — `https://mibig.secondarymetabolites.org/` (licence and citation in the site footer,
  rendered)
- Release downloads — `https://dl.secondarymetabolites.org/mibig/`
- Live statistics and index — `https://mibig.secondarymetabolites.org/api/v1/stats` and
  `/api/v1/repository`
- Published JSON schemas, served — `https://meta.secondarymetabolites.org/schemas/mibig/entry.json`
  and its siblings `locus.json`, `compound.json`, `genes.json`, `taxonomy.json`; the source is
  `https://github.com/mibig-secmet/schema`
- GenBank data usage statement — `https://www.ncbi.nlm.nih.gov/genbank/`
- MIBiG 5.0, *Nucleic Acids Research*, first published 2026-12-12, `doi:10.1093/nar/gkag1161` —
  the release this page was measured against
- MIBiG 4.0, *Nucleic Acids Research* (2025), `doi:10.1093/nar/gkae1115` — the citation the
  site footer asks for
- MIBiG 3.0, *Nucleic Acids Research* (2023), `doi:10.1093/nar/gkac1049`
