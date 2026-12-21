---
name: mibig
description: Look up biosynthetic gene clusters in MIBiG (CC BY 4.0) — the locus and its coordinates, the genes and their annotated products, the organism and NCBI taxid, the biosynthetic class, and what experiment supports the cluster. Resolve and pin a release from the download host, read entries from the bulk JSON, and report status, quality and evidence rather than asserting the cluster is characterised.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, natural-products, genomics, drug-discovery]
covers: [mibig, biosynthetic gene cluster, bgc, gene cluster, secondary metabolite, specialized metabolite, natural product, polyketide, pks, nrps, non-ribosomal peptide, ripp, ribosomally synthesized peptide, lanthipeptide, terpene, saccharide, genome mining, streptomyces, actinomycetota, cyanobacteria, aspergillus, biosynthesis, tailoring enzyme, knock-out, heterologous expression, gene cluster family, bgc accession, insdc accession]
papers: [PMID:43177858, PMID:39657789, PMID:36399496]
access: [open]
datasets: [https://dl.secondarymetabolites.org/mibig/mibig_json_5.0.tar.gz, https://mibig.secondarymetabolites.org/api/v1/stats, https://mibig.secondarymetabolites.org/api/v1/repository, https://dl.secondarymetabolites.org/mibig/mibig_prot_seqs_5.0.fasta]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-21
  against: MIBiG release 5.0 (mibig_json_5.0.tar.gz reposted 2026-Dec-20, 1136536 bytes, sha256 8f68b0b179e7b1d0ac76059a828b69e155e113fdf9bf145a4a25ba1297ba70a7, 3234 entries), mibig_gbk_5.0.tar.gz and mibig_prot_seqs_5.0.fasta of the same date, the MIBiG API build reporting api 4.0alpha1, and the MIBiG JSON schemas served at meta.secondarymetabolites.org / Python 3.14.6 standard library only / macOS
  executed: 6
  unverified: 0
---

# MIBiG — biosynthetic gene clusters, their genes and their evidence

MIBiG is the community catalogue of biosynthetic gene clusters: the genomic loci that make
polyketides, non-ribosomal peptides, RiPPs, terpenes and saccharides. One entry pins a locus
in a named organism, with its coordinates, its genes, its biosynthetic class, and the
literature and experiments behind the call.

This page reads the **genomic half of a MIBiG record and nothing else** — accession, status,
quality, completeness, taxonomy, loci, genes, biosynthetic class, evidence, retirement. A
record also carries `compounds`, with names, structures and chemical-database pointers; those
fields are not printed, parsed or returned here, for the licence reason in *Why this page
stops at the genomics*. Everything below was measured against release **5.0** on 2026-12-21.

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
  twice, next to that sentence. Verified in the bundle on 2026-12-21.
- **Nothing in the distribution repeats it.** The 5.0 archive holds 3,234 `BGC*.json` files
  and no `LICENSE`, `README` or `COPYING`. The two GitHub repositories that hold the JSON
  curation data and its schema both report no licence at all through the GitHub API, and
  `LICENSE` is a 404 in each. MIBiG's code repositories carry Apache-2.0 and AGPL-3.0, which
  govern software and say nothing about the data. Checked 2026-12-21.

**Do not take the licence from a repackager.** A Zenodo deposit of the 4.0 files
(`10.5281/zenodo.24283808`, published 2026-11-16, one individual as sole creator) applies
**MIT** to material its own description says was "sourced from the download page of the MIBiG
website". Re-read on 2026-12-21. A third party cannot license somebody else's data, and a
more permissive licence from one does not override the original. If you cite a DOI for a
MIBiG release, check who deposited it.

**No key, no account, no registration, no agreement.** The site footer asks for
`doi:10.1093/nar/gkag1161`, the MIBiG 5.0 paper, first published 2026-12-12; cite the release
you actually read and the paper that describes it.

### What MIBiG carries from elsewhere

MIBiG's grant is over MIBiG's compilation. Two classes of borrowed content sit inside the
genomic half, counted in 5.0:

| what | how much | whose terms |
|---|---|---|
| INSDC nucleotide accessions in `loci[].accession` | 2,939 distinct across 3,258 loci | the JSON holds the accession only, no sequence |
| sequence and annotation in the GBK bundle | 2,856 records, 367,168,138 bytes unpacked | GenBank, reprocessed through antiSMASH |

That GBK side has an explicit upstream grant reaching downstream users. NCBI's GenBank page
states: *"NCBI places no restrictions on the use or distribution of the GenBank data.
However, some submitters may claim patent, copyright, or other intellectual property rights
in all or a portion of the data they have submitted."* That caveat is NCBI's, not MIBiG's,
and NCBI says plainly it cannot resolve it.

### Why this page stops at the genomics

MIBiG's own licence covers the whole record, compound fields included. The reason this page
reads none of them is downstream, and it is a licence boundary rather than a defect in either
resource.

Of the 5,083 compound records in 5.0 that carry a structure, **2,345 also carry a Natural
Products Atlas identifier** — measured 2026-12-21. The Natural Products Atlas is **CC BY-NC
4.0**: its download page reads *"Data downloaded from the Natural Products Atlas is licensed
under a Creative Commons Attribution-Noncommercial 4.0 International License"*, and its home
and about pages carry `rel="license" href="https://creativecommons.org/licenses/by-nc/4.0/"`
in the site footer. Read on all three on 2026-12-21.

MIBiG publishes no per-field provenance, so no record states which of its own compound values
came from where, and there is no way to narrow that figure to a per-record answer. A caveat
that cannot be made precise is not a control, so the compound side is simply out of scope
here: nothing below prints, parses or returns `compounds`. Where a structure is what you
need, take it from a source that grants it directly — see *Joining to other skills*.

## Finding the release, and which one you are reading

**Resolve the release from the download host, never from the download page.** The page's
version list is a static array compiled into the site's own JavaScript bundle, so it reports
whatever bundle is deployed rather than what the host holds. Its dates are not the host's
either: on 2026-12-21 the page lists *Version 5.0 (December 12, 2026)* while the host's
listing shows `mibig_json_5.0.tar.gz` posted 2026-Dec-20, and the page dates release 2.0 to
October 16, 2021 against a host timestamp of 2019-Oct-16.

The host's directory listing is ordinary server-rendered HTML — unlike the site, it needs no
browser — so the newest release is discoverable in one request. URLs follow
`https://dl.secondarymetabolites.org/mibig/mibig_json_<version>.tar.gz`, confirmed against the
bundle's own link template and against the listing for all ten final releases, 1.0 to 5.0.
Every release back to 1.0 is retained, so pinning works.

Two names in that listing are not releases. `mibig_json_5.0rc1.tar.bz2` is a release
candidate from September 2026 and `mibig_json_4.0_all_jsons.tar.xz` is a side bundle; match
`mibig_json_<major>.<minor>.tar.gz` exactly or you will pin a candidate.

**Sniff the container; the extension is not a contract, and it has already changed under a
stable URL.** Measured first bytes on 2026-12-21: `mibig_json_1.0` through `mibig_json_5.0`
and `mibig_gbk_5.0.tar.gz` all begin `1f 8b` (gzip), `mibig_json_4.0_all_jsons.tar.xz` begins
`fd 37 7a 58 5a 00` (xz) and `mibig_json_5.0rc1.tar.bz2` begins `BZh`. The 5.0 files were
**xz inside a `.tar.gz` name** when measured on 2026-12-19, and the 2026-Dec-20 re-post
replaced them with genuine gzip under the same filenames — the archive grew from 680,504 to
1,136,536 bytes for the same 3,234 entries. `tarfile.open(path, "r:gz")` worked on neither
state reliably and `tarfile.open(path, "r:*")` reads both, which is the whole argument for
letting the library sniff. Command-line `tar -xzf` extracted the xz copy without complaint on
macOS, where libarchive disregards the flag — which is why a shell test can pass while the
code fails.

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
    is accepted. The host check reads the URL that ARRIVED, not the one sent, so a
    same-host redirect passes and a cross-host one does not.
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
        kind = container(body[:6])
        if kind == "unknown":
            raise MibigError(f"{DL + name} -> 2xx but not a compressed archive: "
                             f"{len(body)} bytes starting {body[:6].hex()}")
        with open(archive, "wb") as fh:
            fh.write(body)
        print(f"  {name}: {len(body)} bytes, container {kind}")
    try:
        with tarfile.open(archive, "r:*") as tar:   # sniff; the extension has lied before
            members = [m.name for m in tar.getmembers() if m.isfile()]
            tar.extractall(dest, filter="data")
    except (tarfile.ReadError, EOFError) as e:
        # A cut transfer raises EOFError, which is NOT a ReadError. Catching only ReadError
        # lets a truncated download escape as a bare EOFError from library code.
        raise MibigError(f"{archive} unreadable as a tar archive: "
                         f"{type(e).__name__}: {e}") from None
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
    """The strongest experimental basis this entry records for the cluster.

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
    """Locus evidence with its references. `references` is often an absent key."""
    out = {"locus": [], "legacy_references": list(rec.get("legacy_references") or [])}
    for locus in rec.get("loci") or []:
        for ev in locus.get("evidence") or []:
            out["locus"].append({"method": ev.get("method"),
                                 "references": list(ev.get("references") or []),
                                 "accession": locus.get("accession")})
    return out


def classes(rec):
    """Biosynthetic classes as the release spells them, which is not how the API does."""
    bio = rec.get("biosynthesis") or {}
    return [(c.get("class"), c.get("subclass")) for c in bio.get("classes") or []]


def retirement(rec):
    """(reasons, successors). Empty lists on an entry that was never retired."""
    return (list(rec.get("retirement_reasons") or []), list(rec.get("see_also") or []))
```

## Get the files

One request resolves the release, one downloads it. The JSON release is a little over 1 MB —
pull the GBK bundle only when you need sequence.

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

On 2026-12-21 this prints ten releases from 1.0 to 5.0, resolves 5.0, and reports 3,234 files,
3,234 accessions, sha256 `8f68b0b179e7b1d0ac76059a828b69e155e113fdf9bf145a4a25ba1297ba70a7`
(identical across two downloads) and a delta of 0. Pinning 4.0 instead gives 3,013 entries.

**A cut download does fail, but not on the last few bytes**, and the exact boundary is a
property of the container, not of the data. Truncating one byte at a time and reopening with
`r:*`, measured on 2026-12-21:

| archive | opens with every member down to | raises `EOFError` from |
|---|---|---|
| `mibig_json_5.0.tar.gz`, gzip | −57 bytes, 3,234 members | −58 bytes |
| the same file as served in xz on 2026-12-19 | −44 bytes, 3,234 members | −45 bytes |
| `mibig_json_4.0.tar.gz`, gzip | −42 bytes, 3,013 members | −43 bytes |

At the last tolerated cut every member extracted and every record parsed as JSON in all three
cases, so the window is trailing container padding and **no truncation that lost a record
passed silently**. Measure it in single bytes if you ever need the number: a coarse stride
reports the stride, not the boundary. That makes the end-of-stream marker a real guard against
a cut transfer, and the file count plus the digest the guard against everything else. Tested
against truncation only, not a corrupted middle.

Two other bundles sit beside the JSON, and their coverage is **not** the same, which the
download page's "All entries in …" wording does not convey. Both were reposted with the
release on 2026-Dec-20 and both changed; measured on 2026-12-21:

| file | bytes | entries covered |
|---|---|---|
| `mibig_json_5.0.tar.gz` | 1,136,536 | 3,234 — every entry |
| `mibig_gbk_5.0.tar.gz` | 92,192,665 | 2,856 — exactly the active and pending entries, no retired one |
| `mibig_prot_seqs_5.0.fasta` | 30,688,298 | 2,657 accessions over 43,887 protein sequences — exactly the active entries |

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
reasons, successors = M.retirement(rec)
print(" retirement:", reasons or "not retired", "| see also:", successors or "none")
```

A 5.0 record carries `accession`, `version`, `changelog`, `quality`, `status`,
`completeness`, `loci`, `biosynthesis`, `compounds` and `taxonomy` — all present on every one
of the 3,234 entries — plus five optional keys: `genes` (983 entries), `legacy_references`
(2,667), `retirement_reasons` (378), `comment` (186) and `see_also` (92). `compounds` is
present everywhere and is the one this page does not read.

Five things in that record will mislead a parser:

- **`genes` is absent from 2,251 of 3,234 entries.** Most entries name no genes at all. Where
  it is present, `annotations` carries 6,604 rows across the registry, of which 561 have no
  `product` key and 50 have `product: ""`. Neither is an error.
- **`loci[].location` is `{"from": 0, "to": 0}` on 1,401 of 3,258 loci**, meaning the whole
  referenced record. Domain locations inside `biosynthesis.modules` use `{"from": -1, "to": -1}`
  for the same purpose. `if location["from"]:` is wrong in both directions.
- **`evidence[].references` is an absent key on 1,375 of the 2,121 locus-evidence records**
  (across 900 entries), although the published schema marks it required with at least one
  item. The remaining 746 carry a non-empty list and none carries an empty one, so `.get` plus
  a fallback to the entry's `legacy_references` covers every case — say which one you used.
- **`loci[].accession` is not always an accession.** 149 of 3,258 carry no `.version` suffix,
  and four are free text — `N/A`, `TBD`, `XXX`, and one comma-separated list of 13 accessions
  in a single string. All four sit on retired entries, so filtering to `status == "active"`
  removes them in 5.0.
- **One entry is not one locus.** 3,224 entries carry exactly one, nine carry two, and the
  retired `BGC0002875` carries sixteen over eleven distinct INSDC records, three of its loci
  naming the same one. Iterating `loci` per entry is right; assuming `loci[0]` is the entry is
  not, and neither is treating `loci[].accession` as unique within an entry.

The 3,234 accessions run from `BGC0000001` to `BGC0003386` with **152 numbers in that range
issued to nothing**, so iterating the range is not the same as iterating the catalogue.

MIBiG publishes its schemas at `https://meta.secondarymetabolites.org/schemas/mibig/`, and
they are a second source for field meanings — but they do not match the distributed files,
and `entry.json` sets `additionalProperties: false`, so the files as shipped would not
validate against it. Read against the served copies on 2026-12-21: the schema spells
`retirementReasons`, `seeAlso`, `toAdd` and `toDelete` where the files use
`retirement_reasons`, `see_also`, `to_add` and `to_delete`; it declares no
`legacy_references` property at all, which 2,667 entries carry; its `completeness` enum reads
`unknown | incomplete | complete` where the files carry `partial`; and its locus-method enum
omits `Synthetic-bioinformatic natural product (syn-BNP)`, which one entry uses. Take field
names and values from the files, and the field *meanings* from the schema.

## Find clusters without a per-entry call

MIBiG has no per-entry endpoint. `/repository/BGC0000001`, `/api/v1/repository/BGC0000001`,
`/api/v1/entry/BGC0000001` and `/api/v1/search` all answered 404 on 2026-12-21, and the one
parameterised route in the site application's own routing table is `/submit/bgc/:id`, a
submission form — the repository browser renders one table and links nothing. Three
collection endpoints do answer: `/api/v1/stats`, `/api/v1/repository` and `/api/v1/version`,
which on 2026-12-21 reported `api 4.0alpha1` built 2026-04-13. Search the release you
downloaded, or read the index.

```python
import json, mibig as M

idx = M.load("mibig_data/mibig_json_5.0")


def by_organism(idx, text):
    """Entries whose recorded organism contains `text`. [] means MIBiG records none."""
    hits, needle = [], text.casefold()
    for acc, path in idx.items():
        with open(path) as fh:
            rec = json.load(fh)
        name = rec["taxonomy"]["name"] or ""
        if needle in name.casefold():
            hits.append((acc, rec["status"], rec["quality"], rec["completeness"],
                         [c for c, _ in M.classes(rec)], name,
                         rec["taxonomy"]["ncbiTaxId"]))
    return sorted(hits)


def by_locus(idx, insdc):
    """Every cluster recorded on one INSDC record. Versionless accessions are matched too."""
    stem, hits = insdc.split(".")[0], []
    for acc, path in idx.items():
        with open(path) as fh:
            rec = json.load(fh)
        for locus in rec["loci"]:
            if (locus["accession"] or "").split(".")[0] == stem:
                hits.append((acc, locus["accession"], M.coordinates(locus), rec["status"]))
    return sorted(hits)


for h in by_organism(idx, "Saccharopolyspora erythraea"):
    print(h)
for h in by_locus(idx, "AM420293"):
    print(h)

# The live index: one 822 KB array of every entry, with accession.version, status, quality,
# completeness, classes and organism. No per-entry call, and no download.
rows = M.api("repository")
print(len(rows), "rows; first accession", rows[0]["accession"])
```

On 2026-12-21 `Saccharopolyspora erythraea` returns six entries under two taxids — 405948 on
the five written `Saccharopolyspora erythraea NRRL 2338` and 1836 on the one written without
the strain — which is why `taxonomy.ncbiTaxId` and not the organism string is the key to join
on, and why a name search is a starting point rather than an answer. `AM420293` returns five
clusters on that one INSDC record, at coordinates from 778214-832825 to 4704394-4710596: a genome
accession is one-to-many, and the coordinates are what separate the clusters.

The live index agreed with the pinned 5.0 release on 2026-12-21 for all 3,234 entries —
same accession set, every per-entry `version`, `status`, `quality`, `completeness`, organism
and class list equal. That makes it the cheapest way to tell whether your pinned release is
still the live one. **Case-fold the class names before comparing them**: the release writes
`other`, `saccharide`, `ribosomal` and `terpene` where the index writes `Other`, `Saccharide`,
`Ribosomal` and `Terpene`, while `PKS` and `NRPS` are identical in both. A case-sensitive
comparison reports 1,386 disagreements that are purely spelling.

## Three flags, three different questions

`status`, `quality` and `completeness` are independent, and collapsing them is the most likely
way to report something false. Counts over all 3,234 entries in 5.0:

| field | values measured | what it says |
|---|---|---|
| `status` | active 2,657, retired 378, pending 199 | whether the entry is part of the catalogue. A retired entry is not a result. The schema also permits `embargoed`; no 5.0 entry carries it |
| `quality` | questionable 2,925, high 235, low 43, medium 31 | how far MIBiG's curation has got, **not** a verdict on the science. `questionable` is what 90% of entries carry and mostly marks annotation that predates the current standard |
| `completeness` | unknown 2,271, complete 883, partial 80 | whether the recorded locus spans the whole pathway. Treating a `partial` or `unknown` cluster as a complete pathway is a scientific error, not a formatting one |

Retired entries say why: the 378 carry 382 `retirement_reasons` lines over 134 distinct
reasons, led by `validation failed` (113), `Missing gene annotations` (47), `Missing compound
name` (27), `Entry is spread over multiple contigs` (19), and `Retired in the 2.0 release for
unknown reasons` and `Reference sequence contains only a single gene` (15 each).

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

So 886 of the 2,657 active entries record a direct experiment on the cluster, and 1,642 record
no method. **That absence is about the record, not the biology**, and it tracks when the entry
was submitted rather than how good it is. Grouping all 3,234 entries by the date of their
first changelog release:

| first submitted | entries | no method recorded |
|---|---|---|
| 2015 | 1,233 | 853 (69%) |
| 2016 | 88 | 77 (87%) |
| 2018 | 405 | 374 (92%) |
| 2019 | 276 | 221 (80%) |
| 2022 | 714 | 282 (39%) |
| 2024 | 357 | 0 |
| 2026 | 161 | 0 |

Every entry submitted in 2024 or 2026 carries a method; the gap is entirely in the back
catalogue. Those older entries still cite literature — 1,777 of the 1,807 carry
`legacy_references` — so an old entry can be well supported in its paper and silent in its
JSON. The honest report is the method with its reference where there is one, the citation
alone where there is not, and never the bare phrase.

Two populations are worth naming. The 25 homology-only entries assert no experiment at all
and otherwise look like every other entry, 14 of them active. And **51 entries carry no
citation for the cluster anywhere** — no `legacy_references`, no `references` on any locus
evidence — of which 41 are active, 9 retired and 1 pending; **21 of those 51 still assert a
locus method**, `BGC0002816` among them, which records `Knock-out studies` with nothing to
check it against.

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

- **Organism.** `taxonomy.ncbiTaxId` is present and a positive integer on all 3,234 entries
  and is the reliable key; organism *names* are not — 83 contain doubled spaces, and one
  species appears under two taxids where some records name the strain and others do not.
  `ncbi-datasets` resolves the taxid and fetches assemblies; `gtdb`
  gives the bacterial and archaeal lineage where NCBI's and GTDB's disagree. MIBiG's organism
  is the one whose genome carries the cluster, which is not always the organism a compound was
  isolated from.
- **Genes and domains.** `genes.annotations[].product` is a free-text product string, not a
  domain call. For domain architecture on a cluster's proteins, pull the sequences from
  `mibig_prot_seqs_5.0.fasta` — keyed by `BGC*.version` in the header — and use `interpro`.
- **Structures.** This page returns none, by the licence boundary above. `coconut` holds the
  open natural-product structure space under its own CC0 grant and is the one to reach for
  when a structure's provenance has to be clean; `unichem` cross-references structures between
  databases, `pubchem` is the general compound source, and `chebi-rhea` owns the reaction side.
  Start from the organism and the cluster, not from a MIBiG compound field.
- **Spectra.** MIBiG records no spectra. `gnps` and `massbank` hold reference MS/MS.

## What does not work

- There is no per-entry REST endpoint and no per-entry page. Build around the release, not
  around per-id calls.
- Trusting the `.tar.gz` extension. The same URL served xz on 2026-12-19 and gzip on
  2026-12-21. Use `"r:*"` and sniff the magic bytes.
- Catching only `tarfile.ReadError` around `tarfile.open`. A truncated transfer raises
  `EOFError`, which is not a `ReadError` and will escape an archive-reading guard that only
  names the latter.
- Resolving the newest release from the download *page*: its version list is a static array in
  the site's JavaScript bundle and its dates do not match the host's.
- A `curl -o file.tar.gz` that ignores the status code. A missing release returns a 153-byte
  nginx HTML 404 page written straight into the file, and the error surfaces later as an
  unreadable archive. Use `curl -f`, or check the code.
- Lower-case or short accessions. `bgc0000001` and `BGC000001` are both misses.
- `/api/v1/stats` and `/api/v1/repository` answer `404` to `HEAD` and `200` to `GET`. A
  HEAD-only reachability check reports them dead.
- Comparing the live index's `classes` to the release's case-sensitively. Four of the six
  class names differ only in capitalisation.
- Treating "the archive opened" as "the download was complete". It opens with the last
  57 bytes missing. Nothing is lost inside that window, but the count and the digest are what
  actually tell you, not the fact that `tarfile` did not complain.

## Try it

A self-contained check that this skill still holds. Public data, no account, no key.

**Data** — the MIBiG download host listing and release 5.0:

    https://dl.secondarymetabolites.org/mibig/
    https://dl.secondarymetabolites.org/mibig/mibig_json_5.0.tar.gz
    https://mibig.secondarymetabolites.org/api/v1/stats

CC BY 4.0, stated in the rendered footer of `mibig.secondarymetabolites.org` and in the
application bundle that page loads. No account, no licence acceptance. Last confirmed
reachable 2026-12-21.

**Run** — write the block to `mibig_check.py` in an empty directory and run `python3
mibig_check.py`. The process exit code is the test's own; it asserts rather than printing a
verdict, so a non-zero exit is a real failure.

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
    except urllib.error.URLError as e:
        raise SystemExit(f"{url} -> no response ({e.reason})") from None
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
CONTAINERS = {b"\x1f\x8b": "gzip", b"\xfd7zXZ\x00": "xz", b"BZh": "bzip2"}
kind = next((v for k, v in CONTAINERS.items() if head.startswith(k)), None)
print(f"bytes: {len(blob)}  first 6: {head.hex()}  container: {kind}")
# The trap, asserted: the extension says gzip and the bytes decide. Either is fine; a body
# that is no archive at all is not, and that is what a 2xx error page looks like.
assert kind is not None, f"2xx but not a compressed archive: {head.hex()}"
os.makedirs("mibig_tryit", exist_ok=True)
path = os.path.join("mibig_tryit", f"mibig_json_{newest}.tar.gz")
with open(path, "wb") as fh:
    fh.write(blob)
if kind != "gzip":
    try:
        tarfile.open(path, "r:gz")
        raise AssertionError(f"r:gz unexpectedly opened a {kind} archive")
    except tarfile.ReadError as e:
        print("r:gz on a non-gzip archive ->", e)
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
missing, no_genes, zero_loc, no_refs, loci_total = 0, 0, 0, 0, 0
for acc in accs:
    with open(os.path.join(root, acc + ".json")) as fh:
        rec = json.load(fh)
    assert rec["accession"] == acc, f"{acc}: filename and accession disagree"
    missing += sum(1 for k in REQUIRED if k not in rec)
    taxid = rec["taxonomy"]["ncbiTaxId"]
    assert type(taxid) is int and taxid > 0, f"{acc}: taxid {taxid!r}"   # bool is an int
    no_genes += "genes" not in rec
    # Per entry, not pooled: a total over 3,234 entries stays above any floor when one
    # entry loses its loci, so the floor cannot see the case it was written for.
    assert rec["loci"], f"{acc}: loci present but empty"
    for locus in rec["loci"]:
        loci_total += 1
        loc = locus["location"]
        zero_loc += (loc.get("from") == 0 and loc.get("to") == 0)
        for ev in locus.get("evidence") or []:
            no_refs += "references" not in ev
            # Present-and-empty would defeat `.get(x) or fallback` silently. It does not occur.
            assert "references" not in ev or ev["references"], f"{acc}: empty references list"
print(f"required keys absent anywhere: {missing}")
print(f"entries with no genes key: {no_genes} | loci {loci_total}, of them at 0-0: {zero_loc} "
      f"| locus evidence with no references key: {no_refs}")
assert missing == 0

with open(os.path.join(root, "BGC0000001.json")) as fh:
    one = json.load(fh)
print("BGC0000001:", one["taxonomy"]["name"], "| taxid", one["taxonomy"]["ncbiTaxId"],
      "|", [c["class"] for c in one["biosynthesis"]["classes"]])
print("  locus", one["loci"][0]["accession"], one["loci"][0]["location"],
      "| method", [e["method"] for e in one["loci"][0]["evidence"]])
assert one["taxonomy"]["ncbiTaxId"] == 263358                  # the value, not its shape
assert one["loci"][0]["location"] == {"from": 0, "to": 0}      # a real zero, not a null
assert "references" not in one["loci"][0]["evidence"][0]       # cited via legacy_references
assert one["legacy_references"] == ["pubmed:21656887"]
assert one["loci"][0]["accession"] == "JF752342.1"

# The live index and the release must agree once class names are case-folded.
rows = json.loads(get(API + "repository"))
assert isinstance(rows, list) and rows, "repository index served no rows"
live_idx = {r["accession"].split(".")[0]:
            (r["accession"].split(".")[1], r["status"], r["quality"], r["completeness"],
             tuple(c["name"].casefold() for c in r["classes"]), r["organism"])
            for r in rows}
assert set(live_idx) == set(accs), "live index and release cover different accessions"
drift = []
for acc in accs:
    with open(os.path.join(root, acc + ".json")) as fh:
        rec = json.load(fh)
    mine = (str(rec["version"]), rec["status"], rec["quality"], rec["completeness"],
            tuple(c["class"].casefold() for c in rec["biosynthesis"]["classes"]),
            rec["taxonomy"]["name"])
    if mine != live_idx[acc]:
        drift.append(acc)
print(f"live index rows {len(rows)} | entries differing from the release: {len(drift)}")

for acc in ["bgc0000001", "BGC000001", "BGC0000015"]:
    assert acc not in accs, f"{acc} unexpectedly present"
print("case-folded, short and unissued accessions all miss, as they should")
```

**Expect**

*Invariants* — a failure here means this skill is wrong, not that MIBiG moved:

- the archive's file count equals the number of `BGC\d{7}.json` names in it;
- every entry's `accession` equals its filename stem, and `taxonomy.ncbiTaxId` is a positive
  integer;
- `active + retired + pending` equals `total` in `/api/v1/stats`;
- the ten keys in `REQUIRED` are present on every entry, so `missing` is 0;
- every entry carries at least one locus, asserted per entry rather than as a pooled total —
  a floor over 3,234 entries stays satisfied when one of them loses its loci;
- a locus-evidence `references` key is never present-and-empty, so a `.get("references") or
  legacy` fallback cannot silently swallow a real empty list;
- the downloaded body is a recognised container. Which one is reported, not asserted: the same
  URL served xz in December 2026 and then gzip, and neither is a failure;
- the live repository index covers the same accession set as the release;
- the resolved version never goes backwards — old releases are retained, so the floor holds;
- a release candidate or side bundle is never selected. That one is structural rather than
  asserted: the version group is `\d+\.\d+` followed immediately by `.tar.gz`, which no
  candidate filename satisfies. The printed list says which ones were there to be skipped;
- `bgc0000001`, `BGC000001` and `BGC0000015` are all misses. The first two are structural too,
  since `accs` is built from `BGC\d{7}\.json`; only the third can actually fail.

*Observed on 2026-12-21, release 5.0* — a mismatch is drift to look at, not a bug:

```
newest final JSON release: 5.0
not releases, correctly skipped: ['mibig_json_4.0_all_jsons.tar.xz', 'mibig_json_5.0rc1.tar.bz2']
bytes: 1136536  first 6: 1f8b08000000  container: gzip
archive files 3234 | indexed 3234 | live total 3234 | delta 0
required keys absent anywhere: 0
entries with no genes key: 2251 | loci 3258, of them at 0-0: 1401 | locus evidence with no references key: 1375
BGC0000001: Verrucosispora maris AB-18-032 | taxid 263358 | ['PKS']
  locus JF752342.1 {'from': 0, 'to': 0} | method ['Knock-out studies']
live index rows 3234 | entries differing from the release: 0
case-folded, short and unissued accessions all miss, as they should
```

The five `BGC0000001` assertions are pinned on purpose: that entry's locus accession is
`JF752342.1`, its coordinates are a genuine `0-0`, its evidence record genuinely has no
`references` key, and its citation genuinely lives in `legacy_references`. If MIBiG fills any
of them in, the assertions fail and the fallback described under *Read one cluster* needs
re-measuring — which is the point.

## Sources

- MIBiG — `https://mibig.secondarymetabolites.org/` (licence and citation in the site footer,
  rendered)
- Release downloads — `https://dl.secondarymetabolites.org/mibig/`
- Live statistics, index and build — `https://mibig.secondarymetabolites.org/api/v1/stats`,
  `/api/v1/repository` and `/api/v1/version`
- Published JSON schemas, served — `https://meta.secondarymetabolites.org/schemas/mibig/entry.json`
  and its siblings `locus.json`, `genes.json`, `taxonomy.json`; the source is
  `https://github.com/mibig-secmet/schema`
- GenBank data usage statement — `https://www.ncbi.nlm.nih.gov/genbank/`
- Natural Products Atlas download terms — `https://www.npatlas.org/download`
- MIBiG 5.0, *Nucleic Acids Research*, first published 2026-12-12, `doi:10.1093/nar/gkag1161` —
  the release this page was measured against
- MIBiG 4.0, *Nucleic Acids Research* (2025), `doi:10.1093/nar/gkae1115`
- MIBiG 3.0, *Nucleic Acids Research* (2023), `doi:10.1093/nar/gkac1049`
