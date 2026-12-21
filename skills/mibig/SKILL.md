---
name: mibig
description: Look up biosynthetic gene clusters in MIBiG (CC BY 4.0) — the locus and its coordinates, the genes and their annotated products, the organism and NCBI taxid, the biosynthetic class, and what experiment supports the cluster. Pin a release from the download host or read one entry from the live per-entry route, and report status, quality and evidence rather than asserting it is characterised.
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
  against: MIBiG release 5.0 (mibig_json_5.0.tar.gz reposted 2026-Dec-20, 1136536 bytes, sha256 8f68b0b179e7b1d0ac76059a828b69e155e113fdf9bf145a4a25ba1297ba70a7, 3234 entries), mibig_gbk_5.0.tar.gz and mibig_prot_seqs_5.0.fasta of the same date, the MIBiG API build reporting api 4.0alpha1, the per-entry repository pages, and the MIBiG JSON schemas served at meta.secondarymetabolites.org / Python 3.14.6 standard library only / macOS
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
record also carries chemistry: compound names, structures, formulae, masses and
chemical-database pointers. **Those fields are removed at the door, in one function, before
any value is returned**, for the licence reason in *Why this page stops at the genomics* —
so this is a property of the code rather than a promise in prose. Everything below was
measured against release **5.0** on 2026-12-21.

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
| INSDC nucleotide accessions in `loci[].accession` | 2,935 distinct accession strings over 3,258 loci, 2,920 once versions are folded | the JSON holds the accession only, no sequence |
| sequence and annotation in the GBK bundle | 2,856 records, 367,168,138 bytes unpacked | GenBank, reprocessed through antiSMASH |

Four of the 2,939 distinct values in that field are not accessions at all — `N/A`, `TBD`,
`XXX`, and one comma-separated list of thirteen — which is why the count above is of the
2,935 that are.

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
Products Atlas identifier, across 1,342 of the 3,234 entries** — measured 2026-12-21. The
Natural Products Atlas is **CC BY-NC 4.0**: its download page reads *"Data downloaded from
the Natural Products Atlas is licensed under a Creative Commons
Attribution-Noncommercial 4.0 International License"*, and its home and about pages carry
`rel="license" href="https://creativecommons.org/licenses/by-nc/4.0/"` in the site footer.
Read on all three on 2026-12-21.

MIBiG publishes no per-field provenance, so no record states which of its own compound values
came from where, and there is no way to narrow that figure to a per-record answer. A caveat
that cannot be made precise is not a control, so the chemistry is out of scope here. Three
things to be exact about:

- **It is removed, not merely unprinted.** `narrow()` strips eleven keys at any depth, and
  `entry()`, `entry_live()` and `api()` all return through it. No caller of this module can
  receive a structure, formula, mass, bioactivity, synonym or chemical-database identifier.
  `## Try it` asserts that: it collects the union of every helper's return value on every one
  of the 3,234 records and fails if any value that the record holds only under a chemical key
  appears in it.
- **The chemistry is not all under `compounds`.** Stripping that one key would still hand
  over chemistry, which is why the key list is eleven names rather than one. Measured on
  2026-12-21, **685 entries carry a SMILES string outside `compounds`**: 3,285 in
  `biosynthesis.modules[].a_domain.substrates[].structure`, 159 product structures *with
  their names* in `biosynthesis.paths[].products[]` across 107 entries, 36 in
  `genes.annotations[].domains[].substrates[]`, 23 in `integrated_monomers`, one in
  `at_domain`.
- **It does not redact prose.** A curator's `comment` is annotation about the cluster, 186
  entries carry one, and some name the metabolite in a sentence — `"in the presence of an
  out-of-cluster prenyltransferases, shamixanthone can be produced"`. That is a name in a
  sentence, not a structure, formula, mass or database identifier, and it is kept because
  removing it would remove real information about the gene cluster.

The 2,345-of-5,083 figure was measured by a one-off script that read `compounds[].databaseIds`
prefixes and printed counts only. That script is deliberately not part of this page, because
shipping it would reinstate the read it exists to justify; so that one number is not something
a reader can re-derive from a block here. Nothing rests on its exact value — MIBiG records no
per-field provenance at any value of it.

Where a structure is what you need, take it from a source that grants it directly — see
*Joining to other skills*.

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

**The extension is not a contract, and it has already changed under a stable URL.** Measured
first bytes on 2026-12-21: `mibig_json_1.0` through `mibig_json_5.0` and
`mibig_gbk_5.0.tar.gz` all begin `1f 8b` (gzip), `mibig_json_4.0_all_jsons.tar.xz` begins
`fd 37 7a 58 5a 00` (xz) and `mibig_json_5.0rc1.tar.bz2` begins `BZh`. The 5.0 files were
**xz inside a `.tar.gz` name** when measured on 2026-12-19, and the 2026-Dec-20 re-post
replaced them with genuine gzip under the same filenames — the archive grew from 680,504 to
1,136,536 bytes for the same 3,234 entries. `tarfile.open(path, "r:gz")` worked on neither
state reliably and `tarfile.open(path, "r:*")` reads both, which is the whole argument for
letting the library sniff. Command-line `tar -xzf` extracted the xz copy without complaint on
macOS, where libarchive disregards the flag — which is why a shell test can pass while the
code fails.

**So the magic-byte sniff reports and `tarfile` decides.** A sniff that *refuses* a container
`tarfile` can read is the wrong failure, and given that upstream has already changed container
under a stable URL it is a live risk rather than a hypothetical one: Python 3.14 reads
Zstandard tars, whose magic is `28 b5 2f fd`, and a page that refused any container it had not
enumerated would reject a valid archive on the day MIBiG switched again. `container()` names
gzip, xz, bzip2 and zstd for the record; whether the bytes are usable is settled by opening
them.

## The helper

Write this to `mibig.py`. Every fetch raises `MibigError` on failure, every accessor
distinguishes *the field is absent* from *the value is zero, empty or false* — both matter in
this data, where `0` is a real coordinate and `-1` is a real sentinel — and every record and
every API response leaves through `narrow()`.

```python
# mibig.py
import bz2, gzip, hashlib, http.client, json, lzma, os, re, tarfile
import urllib.error, urllib.parse, urllib.request

try:                                    # Python 3.14 added zstd and tarfile reads it
    from compression import zstd as _zstd
except ImportError:                     # 3.13 and older: the container is still named
    _zstd = None

DL = "https://dl.secondarymetabolites.org/mibig/"
SITE = "https://mibig.secondarymetabolites.org/"
API = SITE + "api/v1/"
HDRS = {"User-Agent": "mibig-reader/1.0"}

# Every key under which MIBiG records chemistry, measured over release 5.0 on 2026-12-21.
# `structure` and `products` are NOT only under `compounds`: 685 entries carry a SMILES
# string outside it — 3,285 in `biosynthesis.modules[].a_domain.substrates[].structure`,
# 159 product structures with their names in `biosynthesis.paths[].products[]`, 36 under
# `genes.annotations[].domains[].substrates[]`, 23 under `integrated_monomers`, 1 under
# `at_domain`. Removing `compounds` alone would still hand all of those over. The other
# nine keys occur nowhere outside `compounds` in 5.0 and are named so that a field moved
# into the genomic subtree by a later release stays removed.
CHEM_KEYS = frozenset({"compounds", "products", "structure", "formula", "mass",
                       "databaseIds", "bioactivities", "partial_structure", "moieties",
                       "synonyms", "cyclic"})


class MibigError(RuntimeError):
    """The instrument failed. Never raised to mean the answer is empty."""


def narrow(obj):
    """Remove every chemical field, at any depth. This is the door.

    Nothing leaves this module without passing through it, so no caller can receive a
    structure, formula, mass, bioactivity or chemical-database identifier — see
    *Why this page stops at the genomics*. Matching is by key name at any depth, on
    purpose: a field that moves to a new path in a later release stays removed. The cost
    is that a future genomic field named `mass` would be removed too, which shows up as a
    missing field rather than as data that is quietly wrong.

    It does not redact prose. A curator's `comment` is annotation about the cluster and
    186 entries carry one; some name a metabolite in a sentence. That is a name in prose,
    not a structure, formula, mass or database identifier.
    """
    if isinstance(obj, dict):
        return {k: narrow(v) for k, v in obj.items() if k not in CHEM_KEYS}
    if isinstance(obj, list):
        return [narrow(v) for v in obj]
    return obj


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
            declared = r.headers.get("Content-Length")
            body = r.read()
    except urllib.error.HTTPError as e:
        raise MibigError(f"{url} -> HTTP {e.code} {e.reason}") from None
    except urllib.error.URLError as e:
        raise MibigError(f"{url} -> no response ({e.reason})") from None
    except http.client.IncompleteRead as e:
        raise MibigError(f"{url} -> truncated transfer: {len(e.partial)} bytes, "
                         f"{e.expected} more expected") from None
    except OSError as e:
        # A read timeout is TimeoutError and a dropped connection is ConnectionResetError.
        # Both are OSError, neither is a URLError, and both arrive during r.read() rather
        # than at connect — which is exactly where a 1 MB download fails. Without this
        # clause the MibigError contract has a hole in the longest part of the transfer.
        raise MibigError(f"{url} -> transfer failed ({type(e).__name__}: {e})") from None
    if declared is not None and declared.isdigit() and len(body) != int(declared):
        # A short body under a declared length usually raises IncompleteRead, but not
        # always: a 206 that declares what it actually sends does not, and that is what a
        # proxy serving a partial object looks like.
        raise MibigError(f"{url} -> declared {declared} bytes, received {len(body)}")
    return body, final


def _json(url):
    body, _ = _get(url)
    try:
        return narrow(json.loads(body))
    except json.JSONDecodeError:
        raise MibigError(f"{url} -> 2xx but not JSON: {body[:120]!r}") from None


def api(path):
    """One API call, narrowed. A 2xx carrying an HTML error page is a failure, not an
    empty answer. `repository` carries a `products` list of compound names on every row —
    `narrow()` removes it here, so the index comes back as accession, status, quality,
    completeness, classes and organism.
    """
    return _json(API + path)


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
    """What the bytes are, whatever the file is called. Reporting only — it does not
    decide whether the archive is readable, because a sniff that refuses a container
    `tarfile` can open is the wrong failure. `tarfile` is the arbiter in fetch_release().
    """
    if head.startswith(b"\x1f\x8b"):
        return "gzip"
    if head.startswith(b"\xfd7zXZ\x00"):
        return "xz"
    if head.startswith(b"BZh"):
        return "bzip2"
    if head.startswith(b"\x28\xb5\x2f\xfd"):
        return "zstd"
    return "unknown"


_STREAMS = {"gzip": gzip.open, "xz": lzma.open, "bzip2": bz2.open}
if _zstd is not None:
    _STREAMS["zstd"] = _zstd.open
_STREAM_ERRORS = (OSError, EOFError, lzma.LZMAError,
                  *( (_zstd.ZstdError,) if _zstd is not None else () ))


def verify_stream(archive, kind):
    """Decompress the whole archive to its end and report how many bytes came out.

    This is the only thing that checks the container's own checksum, and `tarfile` never
    does it. Measured 2026-12-21 against release 5.0: a copy with one bit flipped in the
    gzip CRC32 — same length, same member count — opened with `r:*` and every one of its
    3,234 members read without complaint, and so did a copy with a bit flipped in the
    middle of the compressed data. Both fail here with `BadGzipFile: CRC check failed`.
    An unrecognised container is reported as unverified rather than refused.
    """
    opener = _STREAMS.get(kind)
    if opener is None:
        return f"{kind} container: no checksum verified"
    try:
        n = 0
        with opener(archive, "rb") as fh:
            while True:
                chunk = fh.read(1 << 20)
                if not chunk:
                    break
                n += len(chunk)
    except _STREAM_ERRORS as e:
        raise MibigError(f"{archive}: the {kind} stream does not verify "
                         f"({type(e).__name__}: {e}); these are not the bytes that were "
                         f"compressed, or the transfer was cut") from None
    return f"{kind} stream verified to its end, {n} bytes"


def validators(url):
    """What the host says identifies the bytes it is serving now: ETag, Last-Modified and
    length, or None when it will not answer a HEAD.

    None means *unknown*, never *unchanged*: the caller re-downloads. MIBiG's own API
    answers 404 to HEAD and 200 to GET, and `/go/<accession>` does the same, so a host
    that refuses HEAD must cost a download and never a refusal.
    """
    req = urllib.request.Request(url, headers=HDRS, method="HEAD")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return {"etag": r.headers.get("ETag"),
                    "last_modified": r.headers.get("Last-Modified"),
                    "length": r.headers.get("Content-Length")}
    except (urllib.error.URLError, OSError, http.client.HTTPException):
        return None


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def fetch_release(version, dest):
    """Download and unpack one release. Returns (directory, member count, sha256).

    **The cache is keyed on the bytes, not on the filename.** Upstream reposted release
    5.0 under the same URL on 2026-12-20 with different contents, so a name-keyed cache
    serves the superseded release for ever: ask it for an accession the repost added and
    the KeyError reads as "not in this release". A cached archive is reused only when the
    host still reports the same ETag, Last-Modified and length *and* the file on disk
    still hashes to what was recorded beside it. The unpacked tree lives under the digest,
    so a changed archive cannot leave a removed record behind in a reused directory —
    unpacking a new archive over an old tree is how a deleted entry keeps answering.
    """
    os.makedirs(dest, exist_ok=True)
    name = f"mibig_json_{version}.tar.gz"
    url = DL + name
    archive = os.path.join(dest, name)
    sidecar = archive + ".origin.json"
    now = validators(url)
    digest = None
    if now is not None and os.path.exists(archive) and os.path.exists(sidecar):
        with open(sidecar) as fh:
            was = json.load(fh)
        same = all(now.get(k) == was.get(k) and now.get(k) is not None
                   for k in ("etag", "last_modified", "length"))
        if same and _sha256(archive) == was.get("sha256"):
            digest = was["sha256"]
            print(f"  {name}: cached copy still matches the host, sha256 {digest[:16]}")
    if digest is None:
        body, _ = _get(url)
        digest = hashlib.sha256(body).hexdigest()
        kind = container(body[:6])
        with open(archive, "wb") as fh:
            fh.write(body)
        with open(sidecar, "w") as fh:
            json.dump({**(now or {}), "sha256": digest, "bytes": len(body),
                       "container": kind}, fh)
        print(f"  {name}: {len(body)} bytes, container {kind}, sha256 {digest[:16]}")
    with open(archive, "rb") as fh:
        kind = container(fh.read(6))
    print(f"  {verify_stream(archive, kind)}")
    parent = os.path.join(dest, digest[:12])
    root = os.path.join(parent, f"mibig_json_{version}")
    try:
        with tarfile.open(archive, "r:*") as tar:
            members = [m.name for m in tar.getmembers() if m.isfile()]
            if not os.path.isdir(root):
                os.makedirs(parent, exist_ok=True)
                tar.extractall(parent, filter="data")
    except (tarfile.ReadError, EOFError) as e:
        # A cut transfer raises EOFError, which is NOT a ReadError. Catching only
        # ReadError lets a truncated download escape as a bare EOFError from library code.
        if kind == "unknown":
            raise MibigError(f"{url} -> 2xx but no archive this library can open: "
                             f"{os.path.getsize(archive)} bytes, container unrecognised, "
                             f"{type(e).__name__}: {e}") from None
        raise MibigError(f"{archive} unreadable as a {kind} tar archive: "
                         f"{type(e).__name__}: {e}") from None
    if not os.path.isdir(root):
        raise MibigError(f"{archive} unpacked without a mibig_json_{version}/ directory")
    return root, len(members), digest


def load(root):
    """accession -> path. Accessions are BGC + 7 digits and are case-sensitive."""
    idx = {fn[:-5]: os.path.join(root, fn) for fn in sorted(os.listdir(root))
           if re.fullmatch(r"BGC\d{7}\.json", fn)}
    if not idx:
        raise MibigError(f"{root} holds no BGC*.json files")
    return idx


def entry(idx, accession):
    """One record, narrowed. A miss raises KeyError naming the release — it is not a fetch
    failure, and `narrow()` means no caller receives a chemical field.

    A correctly named file that is not a record of that accession raises MibigError
    instead of coming back as an entry with nothing in it: a file holding `{}` used to
    pass straight through and leave gene_table() reporting three empty lists, which reads
    as a cluster with no annotated genes.
    """
    if accession not in idx:
        raise KeyError(f"{accession} is not in this release "
                       f"({len(idx)} entries; accessions are case-sensitive)")
    with open(idx[accession]) as fh:
        try:
            rec = json.load(fh)
        except json.JSONDecodeError as e:
            raise MibigError(f"{idx[accession]} is not JSON: {e}") from None
    if not isinstance(rec, dict):
        raise MibigError(f"{idx[accession]} holds a {type(rec).__name__}, not a record")
    if rec.get("accession") != accession:
        raise MibigError(f"{idx[accession]} does not hold {accession}: its accession "
                         f"field reads {rec.get('accession')!r}")
    return narrow(rec)


def entry_live(accession):
    """One record from the live site, narrowed. Returns (record, entry version).

    There IS a per-entry route. `/go/<accession>` redirects to the current version's
    directory and the `annotations.json` in it is the same record the release ships:
    measured 2026-12-21, BGC0000001 resolves to version 6 and its record is 15,790 bytes
    against 1,136,536 for the whole release. The version is part of the path, so the
    redirect is what resolves it — guessing a version gives a 404.
    """
    _, final = _get(SITE + "go/" + accession)
    m = re.search(r"/repository/(BGC\d{7})\.(\d+)/", final)
    if not m or m.group(1) != accession:
        raise MibigError(f"{SITE}go/{accession} resolved to {final}, which is not a "
                         f"repository directory for {accession}")
    version = m.group(2)
    rec = _json(f"{SITE}repository/{accession}.{version}/annotations.json")
    if not isinstance(rec, dict) or rec.get("accession") != accession:
        raise MibigError(f"{SITE}repository/{accession}.{version}/annotations.json holds "
                         f"{rec.get('accession') if isinstance(rec, dict) else type(rec).__name__}")
    return rec, version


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
    """Locus evidence with its references, and the entry's own citations.

    `references` is usually an absent key — 1,375 of 2,121 locus-evidence records in 5.0 —
    and present-and-empty is legitimate even though no 5.0 record does it, so both fall
    back to `legacy_references`. 1,807 entries carry no locus evidence at all and 1,777 of
    those do carry `legacy_references`, so a caller that only prints inside the evidence
    loop prints nothing for more than half the catalogue while a citation sits in hand.
    """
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
    """(status, reasons, successors).

    The status comes back with the reasons because an empty reason list means *nothing was
    recorded*, not *this entry is current*. In 5.0 all 378 retired entries do record a
    reason and no other entry carries one, but nothing in the data enforces that, and
    printing `reasons or "not retired"` turns a silent retired entry into an active one.
    """
    return (rec.get("status"), list(rec.get("retirement_reasons") or []),
            list(rec.get("see_also") or []))


def by_organism(idx, text):
    """Entries whose recorded organism contains `text`, case-insensitively.

    `[]` means MIBiG records none — it is an answer, not a failure. Organism names are a
    starting point, not a key: 83 carry doubled spaces and one species sits under two
    taxids where some records name the strain and others do not. Join on `ncbiTaxId`.
    """
    hits, needle = [], text.casefold()
    for acc in idx:
        rec = entry(idx, acc)
        tax = rec.get("taxonomy") or {}
        name = tax.get("name") or ""
        if needle in name.casefold():
            hits.append((acc, rec.get("status"), rec.get("quality"),
                         rec.get("completeness"), [c for c, _ in classes(rec)], name,
                         tax.get("ncbiTaxId")))
    return sorted(hits)


def locus_accessions(value):
    """The accessions inside one `loci[].accession` field.

    Splitting is not optional: one entry writes thirteen accessions into a single
    comma-separated string with a trailing space, so matching the field as one value found
    its first accession and missed twelve.
    """
    return [p.strip() for p in (value or "").split(",") if p.strip()]


def by_locus(idx, insdc):
    """Every cluster recorded on one INSDC record, each with how its stored version
    compares to the one asked for.

    A bare accession matches every recorded version; a versioned query still returns what
    MIBiG stored but says which version that is, rather than handing back coordinates for
    a different version of the sequence as though they were the answer. 21 INSDC stems are
    recorded at more than one version in 5.0, so `AF074603` and `AF074603.2` are different
    questions. `[]` means MIBiG records no cluster on that record.
    """
    stem, _, want = insdc.partition(".")
    hits = []
    for acc in idx:
        rec = entry(idx, acc)
        for locus in rec.get("loci") or []:
            for stored in locus_accessions(locus.get("accession")):
                have_stem, _, have = stored.partition(".")
                if have_stem != stem:
                    continue
                if not want:
                    how = "no version asked for"
                elif have == want:
                    how = "version as asked"
                elif have:
                    how = f"asked .{want}, MIBiG stores .{have}"
                else:
                    how = f"asked .{want}, MIBiG stores no version"
                hits.append((acc, stored, coordinates(locus), rec.get("status"), how))
    return sorted(hits)
```

## Get the files

One request resolves the release, one downloads it. The JSON release is a little over 1 MB —
pull the GBK bundle only when you need sequence.

```python
import mibig as M

rs = M.releases()
for r in rs:
    print(f"  {r['version']:5s} {r['size']:>10s}  {r['posted']}  {r['file']}")
newest = rs[-1]["version"]

root, members, digest = M.fetch_release(newest, "mibig_data")
idx = M.load(root)
print(f"release {newest}: {members} files in archive, {len(idx)} accessions indexed")
print(f"unpacked under {root}")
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
(identical across two downloads), an 11,499,520-byte verified gzip stream, and a delta of 0.
Pinning 4.0 instead gives 3,013 entries.

**`tarfile` does not check the container's checksum, and that is the whole reason
`verify_stream()` exists.** Measured on 2026-12-21 against the real 5.0 archive: a copy with
one bit flipped in its gzip CRC32 — same length, same 3,234 members — opened with `r:*` and
every member read without complaint, and so did a copy with a bit flipped in the middle of
the compressed data. Decompressing the same two copies to their end fails immediately with
`BadGzipFile: CRC check failed`. A digest that is printed and never compared is a label; the
container's own checksum is a check.

**A cut download also reaches `tarfile` intact for longer than you would expect**, and the
exact boundary is a property of the container, not of the data. Truncating one byte at a time
and reopening with `r:*`, measured on 2026-12-21:

| archive | `tarfile` opens with every member down to | `tarfile` raises `EOFError` from | full-stream decompression refuses from |
|---|---|---|---|
| `mibig_json_5.0.tar.gz`, gzip | −57 bytes, 3,234 members | −58 bytes | **−1 byte** |
| the same file as served in xz on 2026-12-19 | −44 bytes, 3,234 members | −45 bytes | **−1 byte** |
| `mibig_json_4.0.tar.gz`, gzip | −42 bytes, 3,013 members | −43 bytes | **−1 byte** |

`## Try it` measures the first two columns for whatever release it resolves, so the numbers
above are checkable rather than quoted. Measure in single bytes if you ever need the figure:
a coarse stride reports the stride, not the boundary. At the last cut `tarfile` tolerated,
every member extracted and every record parsed as JSON in all three cases — so nothing was
lost inside that window — but "the archive opened" was never the guard. The container
checksum is, and it refuses the first missing byte.

Two other bundles sit beside the JSON, and their coverage is **not** the same, which the
download page's "All entries in …" wording does not convey. Both were reposted with the
release on 2026-Dec-20 and both changed. Measured on 2026-12-21 by downloading and unpacking
them, which no block on this page does — so unlike every other number here these three rows
are a recorded observation rather than something `## Try it` re-derives:

| file | bytes | entries covered |
|---|---|---|
| `mibig_json_5.0.tar.gz` | 1,136,536 | 3,234 — every entry |
| `mibig_gbk_5.0.tar.gz` | 92,192,665 | 2,856 — exactly the active and pending entries, no retired one |
| `mibig_prot_seqs_5.0.fasta` | 30,688,298 | 2,657 accessions over 43,887 protein sequences — exactly the active entries |

Both coverage sets were checked by equality against the status partition, not by subtraction.
The FASTA headers are pipe-delimited and carry the entry version:
`>BGC0000001.6|c1|1-1083|+|AEK75490.1|protein_methyltransferase|AEK75490.1`. The
`mibig_antismash_*` bundles are antiSMASH runs over older releases (3.1 and 4.0) and
`mibig_repository_2.0.tar.bz2` is 9.1 GiB; none of them answers a metadata question.

## Read one cluster

```python
import mibig as M

root, _, _ = M.fetch_release("5.0", "mibig_data")
idx = M.load(root)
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
if not ev["locus"]:
    # 1,807 entries record no locus evidence at all and 1,777 of those do carry a
    # citation. Printing only inside the loop above hides it for more than half the
    # catalogue.
    print("    no locus evidence recorded | entry references:",
          ", ".join(ev["legacy_references"]) or "none recorded")

status, reasons, successors = M.retirement(rec)
print(" status", status, "| retirement reasons:", reasons or "none recorded",
      "| see also:", successors or "none")

# The two cases the first printout cannot show, read the same way.
for acc in ("BGC0000003", "BGC0000061"):
    rec = M.entry(idx, acc)
    ev = M.evidence(rec)
    status, reasons, successors = M.retirement(rec)
    cited = [r for e in ev["locus"] for r in e["references"]] or ev["legacy_references"]
    print(f"{acc}: status {status} | locus evidence records {len(ev['locus'])}"
          f" | citation {', '.join(cited) or 'none recorded'}")
    print(f"   retirement reasons: {reasons or 'none recorded'}"
          f" | see also: {successors or 'none'}")
```

A 5.0 record carries `accession`, `version`, `changelog`, `quality`, `status`,
`completeness`, `loci`, `biosynthesis`, `compounds` and `taxonomy` — all present on every one
of the 3,234 entries — plus five optional keys: `genes` (983 entries), `legacy_references`
(2,667), `retirement_reasons` (378), `comment` (186) and `see_also` (92). `compounds` is
present everywhere and is the one `narrow()` removes, along with the chemical keys nested in
`biosynthesis` and `genes`.

Six things in that record will mislead a parser:

- **`genes` is absent from 2,251 of 3,234 entries.** Most entries name no genes at all. Where
  it is present, `annotations` carries 6,604 rows across the registry, of which 561 have no
  `product` key and 50 have `product: ""`. Neither is an error.
- **`loci[].location` is `{"from": 0, "to": 0}` on 1,401 of 3,258 loci**, meaning the whole
  referenced record. Domain locations inside `biosynthesis.modules` use `{"from": -1, "to": -1}`
  for the same purpose. `if location["from"]:` is wrong in both directions.
- **`evidence[].references` is an absent key on 1,375 of the 2,121 locus-evidence records**
  (across 900 entries), although the published schema marks it required with at least one
  item. The remaining 746 carry a non-empty list and **none carries an empty one in 5.0** —
  but an empty list is legitimate and `evidence()` falls back for both cases, so upstream
  filling the key with `[]` is drift rather than a failure. Say which one you used.
- **More than half the catalogue has no locus evidence at all.** 1,807 entries carry not one
  evidence record, and 1,777 of those do carry `legacy_references`. A loop over
  `evidence(rec)["locus"]` prints nothing for them while a citation sits in hand, which is why
  the block above prints the fallback outside the loop too.
- **`loci[].accession` is not always an accession.** 149 of 3,258 carry no `.version` suffix,
  and four are free text — `N/A`, `TBD`, `XXX`, and one comma-separated list of 13 accessions
  in a single string. All four sit on retired entries, so filtering to `status == "active"`
  removes them in 5.0. `locus_accessions()` splits the comma case; treating the field as one
  value finds its first accession and misses twelve.
- **One entry is not one locus.** 3,224 entries carry exactly one, nine carry two, and the
  retired `BGC0002875` carries sixteen over eleven distinct INSDC records, three of its loci
  naming the same one. Iterating `loci` per entry is right; assuming `loci[0]` is the entry is
  not, and neither is treating `loci[].accession` as unique within an entry.

The 3,234 accessions run from `BGC0000001` to `BGC0003386` with **152 numbers in that range
issued to nothing**, so iterating the range is not the same as iterating the catalogue.

**A retired entry is not an absence of reasons.** `retirement()` returns the status with the
reasons because `[]` means *nothing recorded*, not *still current*: printing
`reasons or "not retired"` prints `not retired` for a retired entry. In 5.0 all 378 retired
entries do record a reason and no other entry carries one, but nothing in the data enforces
that, and `## Try it` reports a violation as drift rather than relying on it.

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

## Finding clusters, and the per-entry route

**There is a per-entry route, and an earlier revision of this page said there was not.** The
API has no per-entry endpoint — `/api/v1/repository/BGC0000001`, `/api/v1/entry/BGC0000001`
and `/api/v1/search` all answered 404 on 2026-12-21, and the only parameterised route in the
site application's routing table is `/submit/bgc/:id`, a submission form. But the *site*
serves a generated directory per entry version. `/go/BGC0000001` answers 302 to
`/repository/BGC0000001.6/index.html`, and that directory also holds `annotations.json` — the
same record the release ships, 15,790 bytes against 1,136,536 for the whole archive — plus a
GenBank summary and a zip of the antiSMASH output. The route needs the entry version, which
is what the redirect resolves; guessing it gives a 404, and the crawled
`/repository/BGC0000001.5/` that pointed at this is a 404 today because the entry is now at
version 6.

Its coverage is narrower than the release. On a sample of 40 accessions per status class,
`annotations.json` answered 200 for 40 of 40 active and 40 of 40 pending entries and 404 for
40 of 40 retired ones, which matches the GBK bundle covering exactly the active and pending
set; retired entries get a 3,190-byte stub page instead. A 404 from `/go/` is also what an
unissued accession gives — `/go/BGC0000015` and `/go/bgc0000001` both 404 — so the route
cannot tell "MIBiG does not hold this" from "this route moved". Ask the release or the index
whether an accession exists; ask this route for the record once you know it does.

Three collection endpoints answer: `/api/v1/stats`, `/api/v1/repository` and
`/api/v1/version`, which on 2026-12-21 reported `api 4.0alpha1` built 2026-04-13.

The per-entry route is **not** in this page's `datasets:` list, and that is deliberate rather
than an oversight: `/go/<accession>` resolves to an HTML page, which the registry's dataset
probe rejects as data, and the `annotations.json` under it is reachable only at a path that
carries the entry version, so declaring it would turn MIBiG bumping an entry into a dead
dataset. The consequence is that this one route is covered by `## Try it` and by nothing
nightly. Last confirmed reachable 2026-12-21.

```python
import mibig as M

root, _, _ = M.fetch_release("5.0", "mibig_data")
idx = M.load(root)

for h in M.by_organism(idx, "Saccharopolyspora erythraea"):
    print(h)
for h in M.by_locus(idx, "AM420293"):
    print(h)
# A version MIBiG does not hold is reported as such rather than answered silently.
for h in M.by_locus(idx, "JF752342.99"):
    print(h)

# One record without the release: /go/ resolves the entry version, and annotations.json
# in that directory is the same record, narrowed the same way.
rec, version = M.entry_live("BGC0000001")
print(f"live BGC0000001 is at entry version {version}:", rec["status"], rec["quality"],
      rec["completeness"], rec["taxonomy"]["ncbiTaxId"])

# The live index: one 822 KB array of every entry, with accession.version, status,
# quality, completeness, classes and organism. No download. The door removes the
# `products` list of compound names that each row also carries.
rows = M.api("repository")
print(len(rows), "rows; first accession", rows[0]["accession"], "| keys", sorted(rows[0]))
```

On 2026-12-21 `Saccharopolyspora erythraea` returns six entries under two taxids — 405948 on
the five written `Saccharopolyspora erythraea NRRL 2338` and 1836 on the one written without
the strain — which is why `taxonomy.ncbiTaxId` and not the organism string is the key to join
on, and why a name search is a starting point rather than an answer. `AM420293` returns five
clusters on that one INSDC record, at coordinates from 778214-832825 to 4704394-4710596: a
genome accession is one-to-many, and the coordinates are what separate the clusters.

**A sequence version is part of the question.** 21 INSDC stems are recorded at more than one
version in 5.0, so `by_locus` matches on the bare accession and says, per hit, how the stored
version compares — `AF074603.2` is stored on one entry and `AF074603` with no version on
another. Returning the `.1` locus for a `.99` query without saying so is how coordinates from
one assembly get reported against another; refusing the query outright is the opposite
mistake, because MIBiG does record a cluster on that sequence.

The live index agreed with the pinned 5.0 release on 2026-12-21 for all 3,234 entries —
same accession set, every per-entry `version`, `status`, `quality`, `completeness`, organism
and class list equal. That makes it the cheapest way to tell whether your pinned release is
still the live one. **Case-fold the class names before comparing them**: the release writes
`other`, `saccharide`, `ribosomal` and `terpene` where the index writes `Other`, `Saccharide`,
`Ribosomal` and `Terpene`, while `PKS` and `NRPS` are identical in both. A case-sensitive
comparison reports **1,386 entries differing**, over 1,417 class names — `Ribosomal` 478,
`Other` 453, `Terpene` 268, `Saccharide` 218 — and every one of them is purely spelling.
`## Try it` counts both ways, so the 1,386 is measured rather than asserted.

The release also legitimately lags the live database as entries are curated. The invariant is
that the release's accessions are a subset of the index's; anything the index holds and the
release does not is drift to look at, not a failure.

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
citation for the cluster anywhere** — no `legacy_references`, and no `references` on any locus
evidence, which are the only two places a MIBiG record cites the genomics — of which 41 are
active, 9 retired and 1 pending; **21 of those 51 still assert a locus method**, `BGC0002816`
among them, which records `Knock-out studies` with nothing to check it against. The block
below counts both, so neither figure is quoted rather than measured.

```python
import collections, mibig as M

root, _, _ = M.fetch_release("5.0", "mibig_data")
idx = M.load(root)
tiers, by_status = collections.Counter(), collections.Counter()
uncited, uncited_method, uncited_status = 0, 0, collections.Counter()
for acc in idx:
    rec = M.entry(idx, acc)
    tier, _ = M.basis(rec)
    tiers[tier] += 1
    by_status[(rec["status"], tier)] += 1
    ev = M.evidence(rec)
    if not ev["legacy_references"] and not [r for e in ev["locus"] for r in e["references"]]:
        uncited += 1
        uncited_status[rec["status"]] += 1
        if {e["method"] for e in ev["locus"]} - {None}:
            uncited_method += 1
for tier, n in tiers.most_common():
    print(f"{n:6d}  {tier}  (active {by_status[('active', tier)]})")
print(f"{uncited:6d}  entries with no citation for the cluster anywhere "
      f"({dict(uncited_status)}), of which {uncited_method} assert a locus method")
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

- There is no per-entry *API* endpoint. The per-entry route is on the site, needs the entry
  version, and covers active and pending entries only — see *Finding clusters, and the
  per-entry route*. For anything over more than one entry, build around the release.
- Trusting the `.tar.gz` extension. The same URL served xz on 2026-12-19 and gzip on
  2026-12-21. Use `"r:*"` and let the library sniff.
- Refusing a container your sniff does not recognise. `tarfile` reads Zstandard on Python
  3.14, and upstream has already changed container under a stable URL once this month; the
  sniff is for the error message, not for the decision.
- Treating "the archive opened" as "the download was complete and the bytes are intact". It
  opens with the last 57 bytes missing, and it opens with a bit flipped anywhere in the
  compressed data. Decompress the whole stream — that is what checks the checksum.
- Printing a sha256 and never comparing it. A digest is a label until something reads it
  back; here it is the cache key and the sidecar is what it is compared against.
- Keying a download cache on the filename. The 5.0 archive changed under its own URL on
  2026-12-20, so a name-keyed cache answers out of the superseded release for ever, and a
  new archive unpacked over an old tree leaves removed records answering.
- Catching only `tarfile.ReadError` around `tarfile.open`. A truncated transfer raises
  `EOFError`, which is not a `ReadError` and will escape an archive-reading guard that only
  names the latter.
- Catching only `urllib.error.URLError`. A read timeout is `TimeoutError` and a dropped
  connection is `ConnectionResetError`; both arrive during `read()`, neither is a `URLError`,
  and a 1 MB download is where they happen.
- Resolving the newest release from the download *page*: its version list is a static array in
  the site's JavaScript bundle and its dates do not match the host's.
- A `curl -o file.tar.gz` that ignores the status code. A missing release returns a 153-byte
  nginx HTML 404 page written straight into the file, and the error surfaces later as an
  unreadable archive. Use `curl -f`, or check the code.
- Lower-case or short accessions. `bgc0000001` and `BGC000001` are both misses — and
  `/go/BGC000001` answers **200** with the application shell rather than 404, so a short
  accession looks reachable on that route until you look for the record.
- `/api/v1/stats` and `/api/v1/repository` answer `404` to `HEAD` and `200` to `GET`. A
  HEAD-only reachability check reports them dead. The download host does answer HEAD, with
  the ETag and Last-Modified the cache is keyed on.
- Comparing the live index's `classes` to the release's case-sensitively. Four of the six
  class names differ only in capitalisation, which is 1,386 entries.
- Asserting that `evidence[].references` is never present-and-empty. It is not, in 5.0, and
  it is legitimate; the fallback handles it and an assertion would turn an ordinary upstream
  edit into a failure.

## Try it

A self-contained check that this skill still holds. Public data, no account, no key.

**Data** — the MIBiG download host listing, release 5.0, the two collection endpoints and the
per-entry route for `BGC0000001`:

    https://dl.secondarymetabolites.org/mibig/
    https://dl.secondarymetabolites.org/mibig/mibig_json_5.0.tar.gz
    https://mibig.secondarymetabolites.org/api/v1/stats
    https://mibig.secondarymetabolites.org/api/v1/repository
    https://mibig.secondarymetabolites.org/go/BGC0000001   (used by the check, not declared)

CC BY 4.0, stated in the rendered footer of `mibig.secondarymetabolites.org` and in the
application bundle that page loads. No account, no licence acceptance. Last confirmed
reachable 2026-12-21.

**Run** — paste the block into a shell. It makes a fresh directory, writes **the `mibig.py`
from *The helper*, byte for byte**, writes the checks beside it, and runs them. It tests the
shipped helper rather than a second implementation of it: every public function in the module
is called through `use()` and the set of names exercised is asserted against the module's own
inventory at the end, so a helper that is missing, renamed, or replaced by one that fails on
invocation fails here. The process exit code is the test's own — one Python process, no
pipeline — and a non-zero exit is a real failure.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > mibig.py <<'PYEOF'
# mibig.py
import bz2, gzip, hashlib, http.client, json, lzma, os, re, tarfile
import urllib.error, urllib.parse, urllib.request

try:                                    # Python 3.14 added zstd and tarfile reads it
    from compression import zstd as _zstd
except ImportError:                     # 3.13 and older: the container is still named
    _zstd = None

DL = "https://dl.secondarymetabolites.org/mibig/"
SITE = "https://mibig.secondarymetabolites.org/"
API = SITE + "api/v1/"
HDRS = {"User-Agent": "mibig-reader/1.0"}

# Every key under which MIBiG records chemistry, measured over release 5.0 on 2026-12-21.
# `structure` and `products` are NOT only under `compounds`: 685 entries carry a SMILES
# string outside it — 3,285 in `biosynthesis.modules[].a_domain.substrates[].structure`,
# 159 product structures with their names in `biosynthesis.paths[].products[]`, 36 under
# `genes.annotations[].domains[].substrates[]`, 23 under `integrated_monomers`, 1 under
# `at_domain`. Removing `compounds` alone would still hand all of those over. The other
# nine keys occur nowhere outside `compounds` in 5.0 and are named so that a field moved
# into the genomic subtree by a later release stays removed.
CHEM_KEYS = frozenset({"compounds", "products", "structure", "formula", "mass",
                       "databaseIds", "bioactivities", "partial_structure", "moieties",
                       "synonyms", "cyclic"})


class MibigError(RuntimeError):
    """The instrument failed. Never raised to mean the answer is empty."""


def narrow(obj):
    """Remove every chemical field, at any depth. This is the door.

    Nothing leaves this module without passing through it, so no caller can receive a
    structure, formula, mass, bioactivity or chemical-database identifier — see
    *Why this page stops at the genomics*. Matching is by key name at any depth, on
    purpose: a field that moves to a new path in a later release stays removed. The cost
    is that a future genomic field named `mass` would be removed too, which shows up as a
    missing field rather than as data that is quietly wrong.

    It does not redact prose. A curator's `comment` is annotation about the cluster and
    186 entries carry one; some name a metabolite in a sentence. That is a name in prose,
    not a structure, formula, mass or database identifier.
    """
    if isinstance(obj, dict):
        return {k: narrow(v) for k, v in obj.items() if k not in CHEM_KEYS}
    if isinstance(obj, list):
        return [narrow(v) for v in obj]
    return obj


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
            declared = r.headers.get("Content-Length")
            body = r.read()
    except urllib.error.HTTPError as e:
        raise MibigError(f"{url} -> HTTP {e.code} {e.reason}") from None
    except urllib.error.URLError as e:
        raise MibigError(f"{url} -> no response ({e.reason})") from None
    except http.client.IncompleteRead as e:
        raise MibigError(f"{url} -> truncated transfer: {len(e.partial)} bytes, "
                         f"{e.expected} more expected") from None
    except OSError as e:
        # A read timeout is TimeoutError and a dropped connection is ConnectionResetError.
        # Both are OSError, neither is a URLError, and both arrive during r.read() rather
        # than at connect — which is exactly where a 1 MB download fails. Without this
        # clause the MibigError contract has a hole in the longest part of the transfer.
        raise MibigError(f"{url} -> transfer failed ({type(e).__name__}: {e})") from None
    if declared is not None and declared.isdigit() and len(body) != int(declared):
        # A short body under a declared length usually raises IncompleteRead, but not
        # always: a 206 that declares what it actually sends does not, and that is what a
        # proxy serving a partial object looks like.
        raise MibigError(f"{url} -> declared {declared} bytes, received {len(body)}")
    return body, final


def _json(url):
    body, _ = _get(url)
    try:
        return narrow(json.loads(body))
    except json.JSONDecodeError:
        raise MibigError(f"{url} -> 2xx but not JSON: {body[:120]!r}") from None


def api(path):
    """One API call, narrowed. A 2xx carrying an HTML error page is a failure, not an
    empty answer. `repository` carries a `products` list of compound names on every row —
    `narrow()` removes it here, so the index comes back as accession, status, quality,
    completeness, classes and organism.
    """
    return _json(API + path)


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
    """What the bytes are, whatever the file is called. Reporting only — it does not
    decide whether the archive is readable, because a sniff that refuses a container
    `tarfile` can open is the wrong failure. `tarfile` is the arbiter in fetch_release().
    """
    if head.startswith(b"\x1f\x8b"):
        return "gzip"
    if head.startswith(b"\xfd7zXZ\x00"):
        return "xz"
    if head.startswith(b"BZh"):
        return "bzip2"
    if head.startswith(b"\x28\xb5\x2f\xfd"):
        return "zstd"
    return "unknown"


_STREAMS = {"gzip": gzip.open, "xz": lzma.open, "bzip2": bz2.open}
if _zstd is not None:
    _STREAMS["zstd"] = _zstd.open
_STREAM_ERRORS = (OSError, EOFError, lzma.LZMAError,
                  *( (_zstd.ZstdError,) if _zstd is not None else () ))


def verify_stream(archive, kind):
    """Decompress the whole archive to its end and report how many bytes came out.

    This is the only thing that checks the container's own checksum, and `tarfile` never
    does it. Measured 2026-12-21 against release 5.0: a copy with one bit flipped in the
    gzip CRC32 — same length, same member count — opened with `r:*` and every one of its
    3,234 members read without complaint, and so did a copy with a bit flipped in the
    middle of the compressed data. Both fail here with `BadGzipFile: CRC check failed`.
    An unrecognised container is reported as unverified rather than refused.
    """
    opener = _STREAMS.get(kind)
    if opener is None:
        return f"{kind} container: no checksum verified"
    try:
        n = 0
        with opener(archive, "rb") as fh:
            while True:
                chunk = fh.read(1 << 20)
                if not chunk:
                    break
                n += len(chunk)
    except _STREAM_ERRORS as e:
        raise MibigError(f"{archive}: the {kind} stream does not verify "
                         f"({type(e).__name__}: {e}); these are not the bytes that were "
                         f"compressed, or the transfer was cut") from None
    return f"{kind} stream verified to its end, {n} bytes"


def validators(url):
    """What the host says identifies the bytes it is serving now: ETag, Last-Modified and
    length, or None when it will not answer a HEAD.

    None means *unknown*, never *unchanged*: the caller re-downloads. MIBiG's own API
    answers 404 to HEAD and 200 to GET, and `/go/<accession>` does the same, so a host
    that refuses HEAD must cost a download and never a refusal.
    """
    req = urllib.request.Request(url, headers=HDRS, method="HEAD")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return {"etag": r.headers.get("ETag"),
                    "last_modified": r.headers.get("Last-Modified"),
                    "length": r.headers.get("Content-Length")}
    except (urllib.error.URLError, OSError, http.client.HTTPException):
        return None


def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def fetch_release(version, dest):
    """Download and unpack one release. Returns (directory, member count, sha256).

    **The cache is keyed on the bytes, not on the filename.** Upstream reposted release
    5.0 under the same URL on 2026-12-20 with different contents, so a name-keyed cache
    serves the superseded release for ever: ask it for an accession the repost added and
    the KeyError reads as "not in this release". A cached archive is reused only when the
    host still reports the same ETag, Last-Modified and length *and* the file on disk
    still hashes to what was recorded beside it. The unpacked tree lives under the digest,
    so a changed archive cannot leave a removed record behind in a reused directory —
    unpacking a new archive over an old tree is how a deleted entry keeps answering.
    """
    os.makedirs(dest, exist_ok=True)
    name = f"mibig_json_{version}.tar.gz"
    url = DL + name
    archive = os.path.join(dest, name)
    sidecar = archive + ".origin.json"
    now = validators(url)
    digest = None
    if now is not None and os.path.exists(archive) and os.path.exists(sidecar):
        with open(sidecar) as fh:
            was = json.load(fh)
        same = all(now.get(k) == was.get(k) and now.get(k) is not None
                   for k in ("etag", "last_modified", "length"))
        if same and _sha256(archive) == was.get("sha256"):
            digest = was["sha256"]
            print(f"  {name}: cached copy still matches the host, sha256 {digest[:16]}")
    if digest is None:
        body, _ = _get(url)
        digest = hashlib.sha256(body).hexdigest()
        kind = container(body[:6])
        with open(archive, "wb") as fh:
            fh.write(body)
        with open(sidecar, "w") as fh:
            json.dump({**(now or {}), "sha256": digest, "bytes": len(body),
                       "container": kind}, fh)
        print(f"  {name}: {len(body)} bytes, container {kind}, sha256 {digest[:16]}")
    with open(archive, "rb") as fh:
        kind = container(fh.read(6))
    print(f"  {verify_stream(archive, kind)}")
    parent = os.path.join(dest, digest[:12])
    root = os.path.join(parent, f"mibig_json_{version}")
    try:
        with tarfile.open(archive, "r:*") as tar:
            members = [m.name for m in tar.getmembers() if m.isfile()]
            if not os.path.isdir(root):
                os.makedirs(parent, exist_ok=True)
                tar.extractall(parent, filter="data")
    except (tarfile.ReadError, EOFError) as e:
        # A cut transfer raises EOFError, which is NOT a ReadError. Catching only
        # ReadError lets a truncated download escape as a bare EOFError from library code.
        if kind == "unknown":
            raise MibigError(f"{url} -> 2xx but no archive this library can open: "
                             f"{os.path.getsize(archive)} bytes, container unrecognised, "
                             f"{type(e).__name__}: {e}") from None
        raise MibigError(f"{archive} unreadable as a {kind} tar archive: "
                         f"{type(e).__name__}: {e}") from None
    if not os.path.isdir(root):
        raise MibigError(f"{archive} unpacked without a mibig_json_{version}/ directory")
    return root, len(members), digest


def load(root):
    """accession -> path. Accessions are BGC + 7 digits and are case-sensitive."""
    idx = {fn[:-5]: os.path.join(root, fn) for fn in sorted(os.listdir(root))
           if re.fullmatch(r"BGC\d{7}\.json", fn)}
    if not idx:
        raise MibigError(f"{root} holds no BGC*.json files")
    return idx


def entry(idx, accession):
    """One record, narrowed. A miss raises KeyError naming the release — it is not a fetch
    failure, and `narrow()` means no caller receives a chemical field.

    A correctly named file that is not a record of that accession raises MibigError
    instead of coming back as an entry with nothing in it: a file holding `{}` used to
    pass straight through and leave gene_table() reporting three empty lists, which reads
    as a cluster with no annotated genes.
    """
    if accession not in idx:
        raise KeyError(f"{accession} is not in this release "
                       f"({len(idx)} entries; accessions are case-sensitive)")
    with open(idx[accession]) as fh:
        try:
            rec = json.load(fh)
        except json.JSONDecodeError as e:
            raise MibigError(f"{idx[accession]} is not JSON: {e}") from None
    if not isinstance(rec, dict):
        raise MibigError(f"{idx[accession]} holds a {type(rec).__name__}, not a record")
    if rec.get("accession") != accession:
        raise MibigError(f"{idx[accession]} does not hold {accession}: its accession "
                         f"field reads {rec.get('accession')!r}")
    return narrow(rec)


def entry_live(accession):
    """One record from the live site, narrowed. Returns (record, entry version).

    There IS a per-entry route. `/go/<accession>` redirects to the current version's
    directory and the `annotations.json` in it is the same record the release ships:
    measured 2026-12-21, BGC0000001 resolves to version 6 and its record is 15,790 bytes
    against 1,136,536 for the whole release. The version is part of the path, so the
    redirect is what resolves it — guessing a version gives a 404.
    """
    _, final = _get(SITE + "go/" + accession)
    m = re.search(r"/repository/(BGC\d{7})\.(\d+)/", final)
    if not m or m.group(1) != accession:
        raise MibigError(f"{SITE}go/{accession} resolved to {final}, which is not a "
                         f"repository directory for {accession}")
    version = m.group(2)
    rec = _json(f"{SITE}repository/{accession}.{version}/annotations.json")
    if not isinstance(rec, dict) or rec.get("accession") != accession:
        raise MibigError(f"{SITE}repository/{accession}.{version}/annotations.json holds "
                         f"{rec.get('accession') if isinstance(rec, dict) else type(rec).__name__}")
    return rec, version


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
    """Locus evidence with its references, and the entry's own citations.

    `references` is usually an absent key — 1,375 of 2,121 locus-evidence records in 5.0 —
    and present-and-empty is legitimate even though no 5.0 record does it, so both fall
    back to `legacy_references`. 1,807 entries carry no locus evidence at all and 1,777 of
    those do carry `legacy_references`, so a caller that only prints inside the evidence
    loop prints nothing for more than half the catalogue while a citation sits in hand.
    """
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
    """(status, reasons, successors).

    The status comes back with the reasons because an empty reason list means *nothing was
    recorded*, not *this entry is current*. In 5.0 all 378 retired entries do record a
    reason and no other entry carries one, but nothing in the data enforces that, and
    printing `reasons or "not retired"` turns a silent retired entry into an active one.
    """
    return (rec.get("status"), list(rec.get("retirement_reasons") or []),
            list(rec.get("see_also") or []))


def by_organism(idx, text):
    """Entries whose recorded organism contains `text`, case-insensitively.

    `[]` means MIBiG records none — it is an answer, not a failure. Organism names are a
    starting point, not a key: 83 carry doubled spaces and one species sits under two
    taxids where some records name the strain and others do not. Join on `ncbiTaxId`.
    """
    hits, needle = [], text.casefold()
    for acc in idx:
        rec = entry(idx, acc)
        tax = rec.get("taxonomy") or {}
        name = tax.get("name") or ""
        if needle in name.casefold():
            hits.append((acc, rec.get("status"), rec.get("quality"),
                         rec.get("completeness"), [c for c, _ in classes(rec)], name,
                         tax.get("ncbiTaxId")))
    return sorted(hits)


def locus_accessions(value):
    """The accessions inside one `loci[].accession` field.

    Splitting is not optional: one entry writes thirteen accessions into a single
    comma-separated string with a trailing space, so matching the field as one value found
    its first accession and missed twelve.
    """
    return [p.strip() for p in (value or "").split(",") if p.strip()]


def by_locus(idx, insdc):
    """Every cluster recorded on one INSDC record, each with how its stored version
    compares to the one asked for.

    A bare accession matches every recorded version; a versioned query still returns what
    MIBiG stored but says which version that is, rather than handing back coordinates for
    a different version of the sequence as though they were the answer. 21 INSDC stems are
    recorded at more than one version in 5.0, so `AF074603` and `AF074603.2` are different
    questions. `[]` means MIBiG records no cluster on that record.
    """
    stem, _, want = insdc.partition(".")
    hits = []
    for acc in idx:
        rec = entry(idx, acc)
        for locus in rec.get("loci") or []:
            for stored in locus_accessions(locus.get("accession")):
                have_stem, _, have = stored.partition(".")
                if have_stem != stem:
                    continue
                if not want:
                    how = "no version asked for"
                elif have == want:
                    how = "version as asked"
                elif have:
                    how = f"asked .{want}, MIBiG stores .{have}"
                else:
                    how = f"asked .{want}, MIBiG stores no version"
                hits.append((acc, stored, coordinates(locus), rec.get("status"), how))
    return sorted(hits)
PYEOF
cat > mibig_check.py <<'PYEOF'
"""Checks the shipped mibig.py, not a second copy of its logic.

Every public function in the module is called through use(), and the set of names
exercised is asserted against the module's own inventory at the end — so a helper that is
missing, renamed, or replaced by one that fails on invocation fails this check.
"""
import collections, json, os, re, tarfile, types
import mibig as M

FAIL, DRIFT, EXERCISED = [], [], set()


def need(cond, msg):
    if not cond:
        FAIL.append(msg)


def use(fn, *a, **kw):
    EXERCISED.add(fn.__name__)
    return fn(*a, **kw)


def drift(what, got, snap):
    print(f"  {what}: {got}" + ("" if got == snap else f"   [2026-12-21: {snap}]"))
    if got != snap:
        DRIFT.append(f"{what}: {got}, was {snap} on 2026-12-21")


# ---------------------------------------------------------------- the release
rs = use(M.releases)
newest = max((r["version"] for r in rs), key=lambda v: tuple(int(p) for p in v.split(".")))
need(tuple(int(p) for p in newest.split(".")) >= (5, 0),
     f"newest final release resolved to {newest}, behind the 5.0 this page was measured on")
print("newest final JSON release:", newest)
print("final releases on the host:", [r["version"] for r in rs])

root, members, digest = use(M.fetch_release, newest, "mibig_data")
idx = use(M.load, root)
archive = os.path.join("mibig_data", f"mibig_json_{newest}.tar.gz")
head = open(archive, "rb").read(6)
kind = use(M.container, head)
print(f"bytes: {os.path.getsize(archive)}  first 6: {head.hex()}  container: {kind}  "
      f"sha256 {digest[:16]}")
print(" ", use(M.verify_stream, archive, kind))
print("  host validators:", use(M.validators, M.DL + os.path.basename(archive)))

# Every BGC record in the archive is indexed. Any other member is reported, not refused:
# upstream may legitimately add a LICENSE or README, and that is not a failure.
with tarfile.open(archive, "r:*") as tar:
    names = [os.path.basename(m.name) for m in tar.getmembers() if m.isfile()]
in_archive = sorted(n[:-5] for n in names if re.fullmatch(r"BGC\d{7}\.json", n))
need(in_archive == sorted(idx), "a BGC record in the archive is missing from the index")
print("  members:", members, "| non-record members:",
      sorted(n for n in names if not re.fullmatch(r"BGC\d{7}\.json", n)) or "none")

# ------------------------------------------------------------- every record
REQUIRED = ["accession", "version", "changelog", "quality", "status", "completeness",
            "loci", "biosynthesis", "taxonomy"]
absent = no_genes = zero_loc = no_refs = empty_refs = no_method = loci_total = 0
uncited = uncited_method = comma_fields = 0
tiers, prod = collections.Counter(), collections.Counter()
raw_class, folded_class = 0, 0
for acc in sorted(idx):
    rec = use(M.entry, idx, acc)
    need(rec["accession"] == acc, f"{acc}: filename and accession disagree")
    gone = [k for k in REQUIRED if k not in rec]
    if gone:
        # Reported and skipped, not indexed into: a missing key must fail with its own
        # name, not as a KeyError three checks later from a line about something else.
        FAIL.append(f"{acc}: required key absent: {gone}")
        absent += len(gone)
        continue
    taxid = (rec["taxonomy"] or {}).get("ncbiTaxId")
    need(type(taxid) is int and taxid > 0, f"{acc}: taxid {taxid!r}")   # bool is an int
    # Per entry, not pooled: a total over 3,234 entries stays above any floor when one
    # entry loses its loci, so the floor cannot see the case it was written for.
    need(rec["loci"], f"{acc}: loci present but empty")
    no_genes += "genes" not in rec
    annotated, added, deleted = use(M.gene_table, rec)
    for ann in annotated:
        prod[use(M.gene_product, ann)[1]] += 1
    for locus in rec["loci"]:
        loci_total += 1
        loc = locus.get("location") or {}
        zero_loc += loc.get("from") == 0 and loc.get("to") == 0
        use(M.coordinates, locus)
        stored = use(M.locus_accessions, locus.get("accession"))
        comma_fields += len(stored) > 1
        for ev in locus.get("evidence") or []:
            no_method += "method" not in ev
            if "references" not in ev:
                no_refs += 1
            elif not ev["references"]:
                # Legitimate, and it does not occur in 5.0. It is counted rather than
                # asserted away: the fallback below handles it, so upstream filling the
                # key with an empty list must not read here as a failure.
                empty_refs += 1
    tiers[use(M.basis, rec)[0]] += 1
    ev = use(M.evidence, rec)
    if not ev["legacy_references"] and not [r for e in ev["locus"] for r in e["references"]]:
        uncited += 1
        uncited_method += bool({e["method"] for e in ev["locus"]} - {None})
    status, reasons, successors = use(M.retirement, rec)
    if reasons and status != "retired":
        DRIFT.append(f"{acc}: retirement reasons on a {status} entry")
need(absent == 0, f"a required key is absent from some entry ({absent} absences)")

# --------------------------------------------------------------- the live index
rows = use(M.api, "repository")
need(isinstance(rows, list) and bool(rows), "repository index served no rows")
need(not any("products" in r for r in rows),
     "the api() door handed back the index's compound-name list")
live = {r["accession"].split(".")[0]: r for r in rows if isinstance(r, dict)
        and re.fullmatch(r"BGC\d{7}\.\d+", r.get("accession", ""))}
# The release legitimately lags the live database as entries are curated, so the release
# being a subset is the invariant and anything extra upstream is drift.
need(set(idx) <= set(live), "the release holds an accession the live index does not")
ahead = sorted(set(live) - set(idx))
for acc in sorted(set(idx) & set(live)):
    rec = use(M.entry, idx, acc)
    row = live[acc]
    mine = tuple(c.get("class") for c in (rec.get("biosynthesis") or {}).get("classes") or [])
    theirs = tuple(c.get("name") for c in row.get("classes") or [])
    raw_class += mine != theirs
    folded_class += (
        (str(rec.get("version")), rec.get("status"), rec.get("quality"),
         rec.get("completeness"), tuple((c or "").casefold() for c in mine),
         (rec.get("taxonomy") or {}).get("name")) !=
        (row["accession"].split(".")[1], row.get("status"), row.get("quality"),
         row.get("completeness"), tuple((c or "").casefold() for c in theirs),
         row.get("organism")))
counts = use(M.api, "stats")["counts"]
need(counts["active"] + counts["retired"] + counts["pending"] == counts["total"],
     "the stats parts do not sum to the total")

# ------------------------------------------------------------ searches, per-entry
ery = use(M.by_organism, idx, "Saccharopolyspora erythraea")
need(ery and all(len(h) == 7 for h in ery), "the organism search returned nothing usable")
need(use(M.by_organism, idx, "Zzz Nonexistent") == [],
     "an organism MIBiG does not record must come back as [], not as a failure")
am = use(M.by_locus, idx, "AM420293")
bumped = use(M.by_locus, idx, "JF752342.99")
need(am, "a genome accession MIBiG does record returned nothing")
need(use(M.by_locus, idx, "ZZ999999") == [],
     "an INSDC record MIBiG does not hold must come back as []")
need(bumped and all(h[4].startswith("asked .99,") for h in bumped),
     "a version MIBiG does not store came back unlabelled")
rec_live, entry_version = use(M.entry_live, "BGC0000001")
need(rec_live["accession"] == "BGC0000001",
     "the per-entry route returned another entry")
need("compounds" not in rec_live, "the per-entry door handed back compound fields")
if rec_live["status"] != use(M.entry, idx, "BGC0000001")["status"]:
    DRIFT.append("the live record and the pinned release disagree on BGC0000001's status")

# --------------------------------------------------------------- the leak test
# The union of every helper's return value on a real record carries no chemical field.
# CHEMICAL is written out here rather than imported from mibig.CHEM_KEYS on purpose: a
# test that reads the set under test cannot fail when a key is dropped from it.
CHEMICAL = {"compounds", "products", "structure", "formula", "mass", "databaseIds",
            "bioactivities", "partial_structure", "moieties", "synonyms", "cyclic"}
CITATION = re.compile(r"\A(doi|pubmed|patent|url):", re.I)


def scalars(obj, out):
    if isinstance(obj, dict):
        for v in obj.values():
            scalars(v, out)
    elif isinstance(obj, (list, tuple, set)):
        for v in obj:
            scalars(v, out)
    elif isinstance(obj, str):
        out.add(obj)
    elif isinstance(obj, (int, float)) and not isinstance(obj, bool):
        out.add(str(obj))
    return out


def keys_of(obj, out):
    if isinstance(obj, dict):
        for k, v in obj.items():
            out.add(k)
            keys_of(v, out)
    elif isinstance(obj, (list, tuple, set)):
        for v in obj:
            keys_of(v, out)
    return out


def split(obj, chem, rest, inside=False):
    """Scalars under a chemical key, at any depth, into `chem`; the rest into `rest`."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            split(v, chem, rest, inside or k in CHEMICAL)
    elif isinstance(obj, list):
        for v in obj:
            split(v, chem, rest, inside)
    else:
        scalars(obj, chem if inside else rest)


def must_not_appear(raw):
    """Values this record holds ONLY under a chemical key. Subtracting what also occurs
    elsewhere is what keeps the test exact: 186 entries carry a curator `comment` that
    names the metabolite in a sentence, and a shared citation is a citation."""
    chem, rest = set(), set()
    split(raw, chem, rest)
    return {s for s in chem - rest if len(s) >= 3 and not CITATION.match(s)}


# Chosen to cover the whole chemical surface, not only `compounds`: substrate structures,
# a pathway product with its name and structure, a domain substrate, an integrated
# monomer, an AT-domain substrate, a comment naming the metabolite, and sixteen loci.
SURFACE = ["BGC0000001", "BGC0000034", "BGC0000038", "BGC0000079",
           "BGC0003200", "BGC0003231", "BGC0000101", "BGC0002875"]
leaked = []
for acc in [a for a in SURFACE if a in idx] + sorted(idx):
    raw = json.load(open(idx[acc]))
    rec = use(M.entry, idx, acc)
    annotated, added, deleted = use(M.gene_table, rec)
    returned = [rec, use(M.narrow, raw), use(M.classes, rec),
                [annotated, added, deleted], use(M.evidence, rec), use(M.basis, rec),
                use(M.retirement, rec),
                [use(M.coordinates, l) for l in rec["loci"]],
                [use(M.gene_product, a) for a in annotated],
                [use(M.locus_accessions, l.get("accession")) for l in rec["loci"]]]
    hit_k = sorted(keys_of(returned, set()) & CHEMICAL)
    hit_v = sorted(scalars(returned, set()) & must_not_appear(raw))
    if hit_k or hit_v:
        leaked.append((acc, hit_k, hit_v[:3]))
need(not leaked, f"a helper returned chemical data: {leaked[:3]}")
need("compounds" in json.load(open(idx[sorted(idx)[0]])),
     "the records no longer carry `compounds`, so the leak test has nothing to catch")
print(f"leak test: 0 of {len(idx)} records leaked a chemical field through any helper")

# -------------------------------------------- the stream check is the truncation guard
blob = open(archive, "rb").read()
tmp = "truncated.tar.gz"


def opens(cut):
    with open(tmp, "wb") as fh:
        fh.write(blob[:len(blob) - cut] if cut else blob)
    try:
        with tarfile.open(tmp, "r:*") as tar:
            return len([m for m in tar.getmembers() if m.isfile()])
    except (tarfile.ReadError, EOFError):
        return None


cut = 0
while opens(cut + 1) is not None:
    cut += 1
need(opens(cut) == members,
     "tarfile stopped reporting every member before it stopped opening the archive")
try:
    with open(tmp, "wb") as fh:
        fh.write(blob[:-1])
    use(M.verify_stream, tmp, kind)
    need(False, "the stream check accepted an archive one byte short")
except M.MibigError:
    pass
os.remove(tmp)

# ------------------------------------------------------------- accession shapes
for bad in ("bgc0000001", "BGC000001"):
    need(bad not in idx, f"{bad} unexpectedly present")
unissued = next((f"BGC{n:07d}" for n in range(1, 3400) if f"BGC{n:07d}" not in idx), None)
try:
    use(M.entry, idx, unissued)
    need(False, "an accession not in the release did not raise")
except KeyError as e:
    need("is not in this release" in str(e), f"a miss raised the wrong KeyError: {e}")
except M.MibigError as e:
    need(False, f"a miss raised MibigError instead of KeyError: {e}")

# ------------------------------------------------------------------ what moved
print("\nmeasured now, against 2026-12-21 release 5.0:")
drift("entries", len(idx), 3234)
drift("loci", loci_total, 3258)
drift("loci at 0-0", zero_loc, 1401)
drift("entries with no genes key", no_genes, 2251)
drift("gene annotations with no product key", prod["no product key"], 561)
drift("gene annotations with an empty product", prod["product key present, empty"], 50)
drift("locus evidence with no references key", no_refs, 1375)
drift("locus evidence with references present and empty", empty_refs, 0)
drift("locus evidence with no method key", no_method, 0)
drift("locus accession fields holding more than one accession", comma_fields, 1)
drift("entries recording no method at all", tiers["unrecorded"], 1807)
drift("entries with no citation anywhere", uncited, 51)
drift("  of those asserting a locus method", uncited_method, 21)
drift("clusters on AM420293", len(am), 5)
drift("entries whose class tuple differs from the index case-sensitively", raw_class, 1386)
drift("entries differing from the index once class names are case-folded", folded_class, 0)
drift("accessions the live index holds and the release does not", len(ahead), 0)
drift("BGC0000015 issued", "BGC0000015" in idx, False)
drift("BGC0000001 entry version", entry_version, "6")
print(f"  tarfile r:* alone opens this archive {cut} bytes short, with all {members} "
      f"members; the stream check refuses it one byte short")

public = {n for n, v in vars(M).items()
          if isinstance(v, types.FunctionType) and not n.startswith("_")}
need(not public - EXERCISED,
     f"helper functions this check never called: {sorted(public - EXERCISED)}")
print(f"\nhelper functions exercised: {len(EXERCISED)} of {len(public)} in mibig.py")

if DRIFT:
    print("\nDRIFT — upstream moved, which is not a failure:")
    for d in DRIFT[:20]:
        print("  -", d)
if FAIL:
    print("\nFAILED:")
    for f in FAIL[:20]:
        print("  -", f)
    raise SystemExit(1)
print("all invariants hold")
PYEOF
python3 mibig_check.py
```

**Expect**

*Invariants* — a failure here means this skill is wrong, not that MIBiG moved:

- **no helper returns a chemical field.** For every one of the 3,234 records, the union of
  every helper's return value contains no key from the chemical list and no value the record
  holds only under one. This is the boundary the page claims, asserted rather than described;
  it fails if `narrow()` drops a key, if `entry()` or `api()` stops returning through it, or
  if any accessor reaches past it;
- **every public function in `mibig.py` was exercised.** 20 of 20. A check that passes while
  the helper is broken is measuring a copy, which is what this assertion exists to prevent;
- every `BGC\d{7}.json` member of the archive is in the index, so nothing was dropped. Any
  *other* member is printed, not refused — an added `LICENSE.txt` is not a failure;
- every entry's `accession` equals its filename stem — asserted inside `entry()`, so a file
  holding `{}` raises instead of reading as an entry with no genes — and
  `taxonomy.ncbiTaxId` is a positive integer, with `bool` excluded because it is an `int`;
- `active + retired + pending` equals `total` in `/api/v1/stats`;
- the nine genomic keys in `REQUIRED` are present on every entry; a missing one is reported
  by name rather than surfacing as a `KeyError` from a later line;
- every entry carries at least one locus, asserted per entry rather than as a pooled total —
  a floor over 3,234 entries stays satisfied when one of them loses its loci;
- the release's accessions are a **subset** of the live index's. The release lags the live
  database by design, so an accession the index has and the release does not is drift;
- the per-entry route resolves `BGC0000001` and returns that accession's record, with no
  chemical field in it;
- an organism and an INSDC record MIBiG does not hold come back as `[]`, and a version it
  does not store comes back labelled rather than silently answered;
- `verify_stream()` refuses the archive one byte short while `tarfile` alone opens it with
  every member. The tolerated cut is measured and printed; the refusal is the assertion;
- a miss raises `KeyError` naming the release and never `MibigError`;
- the resolved version never goes backwards — old releases are retained, so the floor holds;
- `bgc0000001` and `BGC000001` are misses. Structural: `accs` is built from `BGC\d{7}\.json`;
- a release candidate or side bundle is never selected. Structural too: the version group is
  `\d+\.\d+` followed immediately by `.tar.gz`, which no candidate filename satisfies.

*Observed on 2026-12-21, release 5.0* — every line below is printed with the figure measured
now beside the figure measured then, and a mismatch is reported under `DRIFT` and **does not
fail the run**. Upstream issuing `BGC0000015`, adding a citation to `BGC0000001`, filling an
empty `references` list or shipping a `LICENSE.txt` are ordinary things for it to do.

```
newest final JSON release: 5.0
final releases on the host: ['1.0', '1.1', '1.2', '1.3', '1.4', '2.0', '3.0', '3.1', '4.0', '5.0']
  mibig_json_5.0.tar.gz: 1136536 bytes, container gzip, sha256 8f68b0b179e7b1d0
  gzip stream verified to its end, 11499520 bytes
bytes: 1136536  first 6: 1f8b08000000  container: gzip  sha256 8f68b0b179e7b1d0
  gzip stream verified to its end, 11499520 bytes
  host validators: {'etag': '"6b27cc53-115798"', 'last_modified': 'Sun, 20 Dec 2026 12:38:43 GMT', 'length': '1136536'}
  members: 3234 | non-record members: none
leak test: 0 of 3234 records leaked a chemical field through any helper

measured now, against 2026-12-21 release 5.0:
  entries: 3234
  loci: 3258
  loci at 0-0: 1401
  entries with no genes key: 2251
  gene annotations with no product key: 561
  gene annotations with an empty product: 50
  locus evidence with no references key: 1375
  locus evidence with references present and empty: 0
  locus evidence with no method key: 0
  locus accession fields holding more than one accession: 1
  entries recording no method at all: 1807
  entries with no citation anywhere: 51
    of those asserting a locus method: 21
  clusters on AM420293: 5
  entries whose class tuple differs from the index case-sensitively: 1386
  entries differing from the index once class names are case-folded: 0
  accessions the live index holds and the release does not: 0
  BGC0000015 issued: False
  BGC0000001 entry version: 6
  tarfile r:* alone opens this archive 57 bytes short, with all 3234 members; the stream check refuses it one byte short

helper functions exercised: 20 of 20 in mibig.py
all invariants hold
```

## Sources

- MIBiG — `https://mibig.secondarymetabolites.org/` (licence and citation in the site footer,
  rendered)
- Release downloads — `https://dl.secondarymetabolites.org/mibig/`
- Live statistics, index and build — `https://mibig.secondarymetabolites.org/api/v1/stats`,
  `/api/v1/repository` and `/api/v1/version`
- Per-entry record — `https://mibig.secondarymetabolites.org/go/BGC0000001`, which redirects
  to `/repository/BGC0000001.6/index.html`; the record is `annotations.json` in that directory
- Published JSON schemas, served — `https://meta.secondarymetabolites.org/schemas/mibig/entry.json`
  and its siblings `locus.json`, `genes.json`, `taxonomy.json`; the source is
  `https://github.com/mibig-secmet/schema`
- GenBank data usage statement — `https://www.ncbi.nlm.nih.gov/genbank/`
- Natural Products Atlas download terms — `https://www.npatlas.org/download`
- MIBiG 5.0, *Nucleic Acids Research*, first published 2026-12-12, `doi:10.1093/nar/gkag1161` —
  the release this page was measured against
- MIBiG 4.0, *Nucleic Acids Research* (2025), `doi:10.1093/nar/gkae1115`
- MIBiG 3.0, *Nucleic Acids Research* (2023), `doi:10.1093/nar/gkac1049`
