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
  against: MIBiG release 5.0 (mibig_json_5.0.tar.gz reposted 2026-Dec-20, 1136536 bytes, sha256 8f68b0b179e7b1d0ac76059a828b69e155e113fdf9bf145a4a25ba1297ba70a7, 3234 entries), releases 1.0 1.1 1.2 1.3 1.4 2.0 3.0 3.1 and 4.0 downloaded and unpacked for their record layouts, mibig_gbk_5.0.tar.gz and mibig_prot_seqs_5.0.fasta of the same date, the MIBiG API build reporting api 4.0alpha1, the per-entry repository pages, and the MIBiG JSON schemas served at meta.secondarymetabolites.org / Python 3.14.6 standard library only / macOS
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
| INSDC nucleotide accessions in `loci[].accession` | 2,906 distinct nucleotide accession strings over 3,258 loci, 2,886 once versions are folded | the JSON holds the accession only, no sequence |
| sequence and annotation in the GBK bundle | 2,856 records, 367,168,138 bytes unpacked | GenBank, reprocessed through antiSMASH |

Split the one comma-separated field and that column holds 2,951 distinct values, of which
**45 are not nucleotide accessions**: three are free text (`N/A`, `TBD`, `XXX`), nine are
MIBiG self-references of the form `MIBIG.BGC0001315.1`, and 33 begin with an
assembly-style prefix (`GCA_`, `GCF_`, `GPC_`, `GPS_`, `ASM`) rather than a
nucleotide-record one. The count above is of the 2,906 that are. `## Try it` counts each
class and each of the three distinct totals, so the split is measured rather than quoted.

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
  2026-12-21, **685 entries carry a `structure` field outside `compounds`**, 3,504 fields
  in all, at five paths:

  | path | fields |
  |---|---|
  | `biosynthesis.modules[].a_domain.substrates[].structure` | 3,285 |
  | `biosynthesis.paths[].products[].structure` | 159 |
  | `genes.annotations[].domains[].substrates[].structure` | 36 |
  | `biosynthesis.modules[].integrated_monomers[].structure` | 23 |
  | `biosynthesis.modules[].at_domain.substrates[].structure` | 1 |

  A further 721 entries carry *some* chemical key outside `compounds`. `## Try it` walks
  every record and prints that table with the figures measured now, so the door's
  justification is re-derived rather than quoted — it counts paths and never values, which
  is why it can ship where the Natural Products Atlas script below cannot.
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
`https://dl.secondarymetabolites.org/mibig/mibig_json_<version>.tar.<ext>`, confirmed against
the bundle's own link template and against the listing for all ten final releases, 1.0 to
5.0, every one of which is `.tar.gz` today. **Take the filename from the listing, not from
the version.** A pattern fixed to `.tar.gz` would not fail on a release shipped as
`.tar.zst`; it would skip the row and resolve the newest release to the one before it, which
is a wrong answer rather than a failure. `releases()` matches the extension as a group and
reports it.

Two names in that listing are not releases. `mibig_json_5.0rc1.tar.bz2` is a release
candidate from September 2026 and `mibig_json_4.0_all_jsons.tar.xz` is a side bundle. Both
stay excluded structurally, because the version group is `\d+\.\d+` followed immediately by
`.tar.`: `5.0rc1` has `rc1` after the digits and `4.0_all_jsons` has `_all_jsons`, so neither
can match whatever extension a future release carries.

**Every release back to 1.0 is retained, but only 4.0 and later are records this page can
read.** Downloaded and opened all ten on 2026-12-21: releases 1.0 to 1.4 put everything under
a `general_params` key, with the accession at `general_params.mibig_accession`; 2.0 to 3.1 use
`changelog` plus `cluster`, with it at `cluster.mibig_accession`; 4.0 and 5.0 use the flat
layout the helper reads, and all 3,013 and 3,234 of their records satisfy its accession guard.
Every pre-4.0 record does carry an accession — what none of them carries is a **top-level**
`accession`, which is the field the guard reads, and the refusal says so. Pin 4.0 or 5.0. Pin
an older one and `fetch_release()` will still download, verify and unpack it — 3.0's records
arrive in a directory named `mibig_json_3.0rc1`, 1.0's in `all_json_120615`, 1.2's in
`all_json`, and 1.1, 1.3 and 1.4 ship theirs at the archive root with no directory at all,
all of which it handles by finding the directory that holds the records rather than requiring
it to be the archive's only entry — and then `entry()` refuses each record by name, saying
which layout it is. The same `cluster.mibig_accession` layout is what the `mibig-json`
repository on GitHub serves today, and this page does not read it either.

**The archive's file count is not its record count, and both are printed.** Releases 1.0 to
1.4 carry AppleDouble resource forks beside *some* of their records, and 1.0 and 1.2 a
`.DS_Store` as well — the marks of a tree packed on a Mac. Measured 2026-12-21, 1.4's archive
holds 2,034 files, of which 1,816 are records and 218 are `._BGC*` forks; the five 1.x
releases carry 123, 142, 148, 159 and 218 of them. `fetch_release()` reports every file the
archive holds and `load()` indexes only the names matching `BGC\d{7}\.json`, which a `._`
prefix does not, so pinning 1.4 reads as *2,034 files in archive, 1,816 accessions indexed*.
The two labels differ for that reason and are printed side by side. Release 5.0 carries no
such member, and there both figures are 3,234.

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
import bz2, gzip, hashlib, http.client, json, lzma, os, re, shutil, tarfile
import tempfile, urllib.error, urllib.parse, urllib.request, zlib

try:                                    # Python 3.14 added zstd and tarfile reads it
    from compression import zstd as _zstd
except ImportError:                     # 3.13 and older: the container is still named
    _zstd = None

DL = "https://dl.secondarymetabolites.org/mibig/"
SITE = "https://mibig.secondarymetabolites.org/"
API = SITE + "api/v1/"
HDRS = {"User-Agent": "mibig-reader/1.0"}

# Every key under which MIBiG records chemistry, measured over release 5.0 on 2026-12-21.
# `structure` and `products` are NOT only under `compounds`: 685 entries carry 3,504
# `structure` fields outside it — 3,285 at `biosynthesis.modules[].a_domain.substrates[]`,
# 159 at `biosynthesis.paths[].products[]`, 36 at `genes.annotations[].domains[]
# .substrates[]`, 23 at `biosynthesis.modules[].integrated_monomers[]` and one at
# `biosynthesis.modules[].at_domain.substrates[]`; 721 entries carry some chemical key
# outside `compounds`. Removing `compounds` alone would still hand all of those over. The
# other nine keys occur nowhere outside `compounds` in 5.0 and are named so that a field
# moved into the genomic subtree by a later release stays removed.
CHEM_KEYS = frozenset({"compounds", "products", "structure", "formula", "mass",
                       "databaseIds", "bioactivities", "partial_structure", "moieties",
                       "synonyms", "cyclic"})

# The record layouts this module does NOT read, by the top-level key that identifies
# each. Measured over every release on the download host, 2026-12-21.
LEGACY_LAYOUTS = {
    "cluster": "2.0 to 3.1, which put the accession at `cluster.mibig_accession`",
    "general_params": "1.0 to 1.4, which put the accession at "
                      "`general_params.mibig_accession`",
}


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
    check never sees a non-2xx response and is dead code. A 203 is accepted, and so is a
    206 that covers the whole object — but a 206 serving a FRAGMENT is a failure, because
    nothing here asks for a range. The host check reads the URL that ARRIVED, not the one
    sent, so a same-host redirect passes and a cross-host one does not.
    """
    want = urllib.parse.urlsplit(url).netloc
    try:
        req = urllib.request.Request(url, headers=HDRS)
        with urllib.request.urlopen(req, timeout=timeout) as r:
            final = r.geturl()
            if urllib.parse.urlsplit(final).netloc != want:
                raise MibigError(f"{url} redirected off-host to {final}")
            status = getattr(r, "status", None)
            declared = r.headers.get("Content-Length")
            fragment = r.headers.get("Content-Range")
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
    if fragment is not None or status == 206:
        # The length comparison below CANNOT see a partial response: a 206 declares the
        # length of the fragment, so both sides of that comparison are the fragment's
        # length and it passes. The range is the only thing that says whether the whole
        # object arrived, and two bytes of `[]` off the head of a JSON array parse
        # perfectly well as an empty answer. A range covering the whole object is fine.
        #
        # BOTH halves of that are checked. A range over the whole object with two bytes
        # under it is still two bytes: `bytes 0-99/100` carrying `Content-Length: 2` and
        # a body of `[]` satisfies the range AND the declared length, so the width of the
        # range is compared against the bytes that arrived. And the range unit is a
        # token, compared case-insensitively — `Bytes 0-1/2` is a valid whole-object
        # range, and refusing it refuses a complete answer.
        m = re.fullmatch(r"bytes\s+(\d+)-(\d+)/(\d+)", (fragment or "").strip(), re.I)
        whole = False
        if m:
            first, last, total = (int(g) for g in m.groups())
            whole = first == 0 and last == total - 1 and len(body) == last - first + 1
        if not whole:
            raise MibigError(f"{url} -> HTTP {status} served part of the object "
                             f"(Content-Range {fragment!r}, {len(body)} bytes received); "
                             f"nothing here asked for a range")
    if declared is not None and declared.isdigit() and len(body) != int(declared):
        # A short body under a declared length usually raises IncompleteRead, but not
        # always, and a mismatch either way is a transfer that did not deliver.
        raise MibigError(f"{url} -> declared {declared} bytes, received {len(body)}")
    return body, final


def _json(url):
    """Return (narrowed object, the URL the body ARRIVED from).

    The arrival is part of the answer. A caller that checks a body against the path it
    ASKED for cannot see a same-host redirect, and `entry_live()` has a version to check.
    """
    body, final = _get(url)
    try:
        return narrow(json.loads(body)), final
    except (json.JSONDecodeError, UnicodeDecodeError) as e:
        # Invalid UTF-8 is NOT a JSONDecodeError: json.loads() sniffs the encoding of a
        # bytes payload and raises UnicodeDecodeError before parsing anything, which
        # would escape this module's contract from the middle of a successful 2xx.
        raise MibigError(f"{url} -> 2xx but not JSON ({type(e).__name__}): "
                         f"{body[:120]!r}") from None


def api(path):
    """One API call, narrowed. A 2xx carrying an HTML error page is a failure, not an
    empty answer. `repository` carries a `products` list of compound names on every row —
    `narrow()` removes it here, so the index comes back as accession, status, quality,
    completeness, classes and organism.
    """
    return _json(API + path)[0]


def releases():
    """Every final JSON release on the download host, oldest first. No browser needed.

    The extension is matched as a group rather than as the literal `.tar.gz`, because it
    is not a contract — the same URL served xz for two days this month. A pattern fixed
    to `.tar.gz` would SKIP a release shipped as `.tar.zst` and resolve the newest
    release to the one before it: a wrong answer rather than a failure, which is worse.
    The version group stays `\\d+\\.\\d+` followed immediately by `.tar.`, so a release
    candidate (`mibig_json_5.0rc1.tar.bz2`) and a side bundle
    (`mibig_json_4.0_all_jsons.tar.xz`) are still structurally excluded.
    """
    body, _ = _get(DL)
    rows = re.findall(
        r'<a href="(mibig_json_([0-9]+\.[0-9]+)\.tar\.([a-z0-9]+))"[^>]*>[^<]*</a></td>'
        r'<td class="size">([^<]*)</td><td class="date">([^<]*)</td>',
        body.decode("utf-8", "replace"))
    if not rows:
        raise MibigError(f"{DL} -> 2xx but no mibig_json_*.tar.* rows; listing format changed")
    rows.sort(key=lambda r: tuple(int(p) for p in r[1].split(".")))
    return [{"version": v, "file": f, "ext": e, "size": s.strip(), "posted": d.strip()}
            for f, v, e, s, d in rows]


def release_file(version, rows=None):
    """The archive filename the host actually serves for one release.

    Resolved from the listing rather than built from the version, for the reason in
    `releases()`. Pass `rows` to reuse a listing already in hand.
    """
    have = releases() if rows is None else rows
    mine = [r for r in have if r["version"] == version]
    if not mine:
        raise MibigError(f"{DL} lists no final JSON release {version}; it lists "
                         f"{[r['version'] for r in have]}")
    # If the host ever offers one release in two containers, prefer gzip, which is what
    # every release 1.0 to 5.0 has been named; the sniff still says what the bytes are.
    mine.sort(key=lambda r: (r["ext"] != "gz", r["ext"]))
    return mine[0]["file"]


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
_STREAM_ERRORS = (OSError, EOFError, zlib.error, lzma.LZMAError,
                  *( (_zstd.ZstdError,) if _zstd is not None else () ))


def _records_a_checksum(archive, kind):
    """Whether this container carries an integrity check over the DECOMPRESSED bytes.

    gzip (CRC32) and bzip2 (CRC32) always do. Two containers need not, and the flag is
    read out of the header in both rather than assumed:

    - a Zstandard frame — bit 2 of its frame header descriptor is the content-checksum
      flag, and a frame written without one records nothing to compare against;
    - an xz stream — bytes 6 and 7 are the stream flags and the low nibble of byte 7 is
      the check ID, of which 0 is `CHECK_NONE`. `xz --check=none` writes one and
      `lzma.open` reads it to its end without complaint.

    Measured 2026-12-21 on both: one bit flipped in the middle of such a container
    decompressed to its end here without complaint and came back as DIFFERENT bytes,
    while the same flip in a gzip, bzip2 or CRC64 xz copy was refused by this function.
    So "the stream decompressed" is not everywhere the same claim, and the report says
    which claim it is. Taking every xz stream to carry a check is what made `## Try it`
    fail a valid `CHECK_NONE` archive for not refusing a flipped bit. The flags of the
    first stream are what is read; a file concatenating xz streams of different check
    types is not something this host serves.
    """
    if kind == "zstd":
        with open(archive, "rb") as fh:
            head = fh.read(5)
        return len(head) == 5 and bool(head[4] & 0b100)
    if kind == "xz":
        with open(archive, "rb") as fh:
            head = fh.read(8)
        return len(head) == 8 and bool(head[7] & 0x0F)
    return True


def verify_stream(archive, kind):
    """Decompress the whole archive to its end and report how many bytes came out.

    This is the only thing that checks the container's own checksum, and `tarfile` never
    does it. Measured 2026-12-21 against release 5.0: a copy with one bit flipped in the
    gzip CRC32 — same length, same member count — opened with `r:*` and every one of its
    3,234 members read without complaint, and so did a copy with a bit flipped in the
    middle of the compressed data. Both fail here with `BadGzipFile: CRC check failed`.

    An unrecognised container is reported as unverified rather than refused: a plain tar
    has no checksum to check, and refusing one `tarfile` can read is the wrong failure.
    A caller that needs to know whether anything was checked reads the sentence back, and
    a Zstandard frame with no content-checksum flag — or an xz stream written
    `CHECK_NONE` — says so in the sentence too.
    Corrupt DEFLATE surfaces as `zlib.error`, which is not an `OSError` and would
    otherwise escape this module's contract from inside the decompressor.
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
    note = "" if _records_a_checksum(archive, kind) else \
        "; the frame records no content checksum, so this says the stream decodes and " \
        "nothing about whether these are the bytes that were compressed"
    return f"{kind} stream verified to its end, {n} bytes{note}"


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


def _read_sidecar(path):
    """What was recorded beside a cached archive, or None meaning *nothing usable*.

    A sidecar that does not parse is a cache miss, never a failure. An interrupted write
    leaves a partial file, and a run that raised `JSONDecodeError` on a file this module
    wrote itself would raise it again on every retry for ever, with no way out but
    deleting the file by hand.
    """
    try:
        with open(path) as fh:
            was = json.load(fh)
    except (OSError, ValueError):   # ValueError covers JSONDecodeError and bad encoding
        return None
    return was if isinstance(was, dict) and isinstance(was.get("sha256"), str) else None


def _write_sidecar(path, payload):
    """Publish the sidecar in one step, so an interrupted run leaves the previous one or
    none at all, and never a half-written claim about which bytes are good.

    The temporary name is unique per CALL. A fixed `<path>.part` is shared by every
    writer: two in one process both open it, the first to finish renames it away, and the
    second's `os.replace` raises `FileNotFoundError` out of a module whose contract is
    MibigError. Reproduced 2026-12-21 with two threads.
    """
    fd, part = tempfile.mkstemp(dir=os.path.dirname(path) or ".",
                                prefix=os.path.basename(path) + ".", suffix=".part")
    try:
        with os.fdopen(fd, "w") as fh:
            json.dump(payload, fh)
        os.replace(part, path)
    finally:
        if os.path.exists(part):
            os.remove(part)


def _release_root(staging):
    """The directory inside an unpacked archive that holds the records.

    Found rather than assumed, and NOT by requiring it to be the archive's only entry.
    The archive's own top directory is not the version it was asked for — 3.0 ships its
    records in `mibig_json_3.0rc1/`, 1.2 in `all_json/` and 1.0 in `all_json_120615/` —
    while 1.1, 1.3 and 1.4 ship them at the archive root with no directory at all.
    Testing that by "the archive has exactly one entry" is what breaks: a root-level
    `LICENSE.txt` beside the release directory is an ordinary thing for upstream to ship,
    and it left the records one level below the tree handed to `load()`, which then
    reported a valid release as holding no records at all.
    """
    if any(re.fullmatch(r"BGC\d{7}\.json", f) for f in os.listdir(staging)):
        return staging                   # 1.1, 1.3 and 1.4 are laid out this way
    holding = sorted(d for d, _, files in os.walk(staging)
                     if any(re.fullmatch(r"BGC\d{7}\.json", f) for f in files))
    if len(holding) == 1:
        return holding[0]
    if not holding:
        raise MibigError(f"the archive holds no BGC*.json record anywhere; it unpacked "
                         f"to {sorted(os.listdir(staging))[:10]}")
    raise MibigError(f"the archive holds BGC*.json records in more than one directory, "
                     f"so which one is the release is ambiguous: "
                     f"{[os.path.relpath(d, staging) for d in holding]}")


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

    **Nothing records a digest before the stream has verified, and no directory counts as
    an unpacked tree before the extraction finished.** Both orders were once the other way
    round here and each turned one failure into a permanent wrong answer. A digest
    published first makes the next run match the host's unchanged validators, re-hash the
    same rejected file, take the cache hit and reject it again — so a single corrupt
    transfer keeps failing after the origin has recovered. A directory taken as proof of
    completion makes an interrupted extraction answer `KeyError: not in this release` for
    every record it had not written yet, which is the instrument's failure reported as the
    release's content.

    Releases before 4.0 download and unpack here, and their records are refused one by
    one by `entry()`, which names the layout.
    """
    os.makedirs(dest, exist_ok=True)
    name = release_file(version)
    url = DL + name
    archive = os.path.join(dest, name)
    sidecar = archive + ".origin.json"
    now = validators(url)
    was = _read_sidecar(sidecar)
    digest = None
    if now is not None and was is not None and os.path.exists(archive):
        same = all(now.get(k) == was.get(k) and now.get(k) is not None
                   for k in ("etag", "last_modified", "length"))
        if same and _sha256(archive) == was["sha256"]:
            digest = was["sha256"]
            print(f"  {name}: cached copy still matches the host, sha256 {digest[:16]}")
    if digest is None:
        body, _ = _get(url)
        kind = container(body[:6])
        # Unique per CALL, not per process, and removed on every path out: two downloads
        # sharing one `.part` name verify and remove each other's half-written file.
        fd, part = tempfile.mkstemp(dir=dest, prefix=name + ".", suffix=".part")
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(body)
            report = verify_stream(part, kind)    # before any digest is published
            os.replace(part, archive)
        finally:
            if os.path.exists(part):
                os.remove(part)
        digest = hashlib.sha256(body).hexdigest()
        _write_sidecar(sidecar, {**(now or {}), "sha256": digest, "bytes": len(body),
                                 "container": kind})
        print(f"  {name}: {len(body)} bytes, container {kind}, sha256 {digest[:16]}")
    else:
        with open(archive, "rb") as fh:
            kind = container(fh.read(6))
        report = verify_stream(archive, kind)
    print(f"  {report}")
    parent = os.path.join(dest, digest[:12])
    root = os.path.join(parent, f"mibig_json_{version}")
    try:
        with tarfile.open(archive, "r:*") as tar:
            members = [m.name for m in tar.getmembers() if m.isfile()]
            if not os.path.isdir(root):
                os.makedirs(parent, exist_ok=True)
                # Unique per CALL, not per process, and removed on every path out.
                # `.unpacking.<pid>` is shared by every call in one process: the second
                # rmtree()s the first one's half-extracted tree, and a failure before the
                # move left that tree behind for good as soon as the pid changed.
                staging = tempfile.mkdtemp(dir=parent, prefix=".unpacking.")
                try:
                    tar.extractall(staging, filter="data")
                    # Name the tree for the version ASKED FOR, so a reader who pinned 3.0
                    # is not told they hold a candidate.
                    inner = _release_root(staging)
                    if inner != staging:
                        print("  the archive's own records are under "
                              f"{os.path.relpath(inner, staging)}")
                    try:
                        os.replace(inner, root)
                    except OSError:
                        # Another process finished the same extraction first. Its tree
                        # sits under the same digest, so take that one rather than let a
                        # bare OSError out of a module whose contract is MibigError; if
                        # the move failed for any other reason, root is absent and the
                        # check below says so by name.
                        pass
                finally:
                    shutil.rmtree(staging, ignore_errors=True)
    except (tarfile.ReadError, EOFError) as e:
        # A cut transfer raises EOFError, which is NOT a ReadError. Catching only
        # ReadError lets a truncated download escape as a bare EOFError from library code.
        if kind == "unknown":
            raise MibigError(f"{url} -> 2xx but no archive this library can open: "
                             f"{os.path.getsize(archive)} bytes, container unrecognised, "
                             f"{type(e).__name__}: {e}") from None
        raise MibigError(f"{archive} unreadable as a {kind} tar archive: "
                         f"{type(e).__name__}: {e}") from None
    if not os.path.isdir(root) or not os.listdir(root):
        raise MibigError(f"{archive} unpacked no files under {root}")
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

    **The accession guard is scoped to the release archives from 4.0 on, and it names the
    layout when it refuses an older one.** Measured over all ten releases on the host,
    2026-12-21: 1.0 to 1.4 hold everything under `general_params`, with the accession at
    `general_params.mibig_accession`; 2.0 to 3.1 use `changelog` + `cluster` with it at
    `cluster.mibig_accession`. Neither carries a TOP-LEVEL `accession`, which is the
    field this guard reads, and the refusal says so. 4.0 and 5.0 use the flat layout, and
    every one of their 3,013 and 3,234 records satisfies the guard. The `mibig-json`
    repository on GitHub serves the 2.0-to-3.1 layout as well. Those records are refused
    one at a time, by name, rather than coming back as entries with no loci, no genes and
    no taxonomy.
    """
    if accession not in idx:
        raise KeyError(f"{accession} is not in this release "
                       f"({len(idx)} entries; accessions are case-sensitive)")
    with open(idx[accession]) as fh:
        try:
            rec = json.load(fh)
        except (json.JSONDecodeError, UnicodeDecodeError) as e:
            raise MibigError(f"{idx[accession]} is not readable as JSON "
                             f"({type(e).__name__}: {e})") from None
    if not isinstance(rec, dict):
        raise MibigError(f"{idx[accession]} holds a {type(rec).__name__}, not a record")
    if rec.get("accession") != accession:
        for key, which in LEGACY_LAYOUTS.items():
            if key in rec:
                raise MibigError(
                    f"{idx[accession]} is a MIBiG record in the layout of releases "
                    f"{which}. This module does not read it: there is no top-level "
                    f"`accession`. Pin release 4.0 or later.")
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

    The version is read back out of the BODY and compared against the directory the body
    ARRIVED from. Taking it from the path reports whatever the route served as the version
    that was asked for: a `.7` route answering with a version-6 record of the same
    accession came back labelled 7. Comparing it against the path REQUESTED is the same
    mistake one step along — when the annotation request redirects on the same host from
    `.6` to `.7`, both sides of that comparison still read `.6`, so it refuses a valid
    version-7 body and passes a stale version-6 one. `_get` refuses a cross-host redirect
    already; this is the same-host one, and the version it returns is the one served.
    """
    _, final = _get(SITE + "go/" + accession)
    m = re.search(r"/repository/(BGC\d{7})\.(\d+)/", final)
    if not m or m.group(1) != accession:
        raise MibigError(f"{SITE}go/{accession} resolved to {final}, which is not a "
                         f"repository directory for {accession}")
    url = f"{SITE}repository/{accession}.{m.group(2)}/annotations.json"
    rec, arrived = _json(url)
    served = re.search(r"/repository/(BGC\d{7})\.(\d+)/", arrived)
    if not served or served.group(1) != accession:
        raise MibigError(f"{url} was served from {arrived}, which is not a repository "
                         f"directory for {accession}")
    version = served.group(2)
    if not isinstance(rec, dict) or rec.get("accession") != accession:
        raise MibigError(f"{arrived} holds "
                         f"{rec.get('accession') if isinstance(rec, dict) else type(rec).__name__}")
    if str(rec.get("version")) != version:
        raise MibigError(f"{arrived} holds version {rec.get('version')!r}, not the "
                         f"{version} the directory it was served from names")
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

    These are the two places this module reads a citation from, and they are not every
    place a record can hold one: 9 of the 51 entries that cite nothing in either do carry
    references at `biosynthesis.modules[].a_domain.evidence[].references`, and 34 more
    carry them inside `compounds`, which `narrow()` removes. So an empty answer here
    means *neither of these two fields is populated*, not *the record cites nothing*.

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
    a different version of the sequence as though they were the answer. 21 stems are
    recorded at more than one version string in 5.0, so `AF074603` and `AF074603.2` are
    different questions. `[]` means MIBiG records no cluster on that record.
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

`## Try it` measures the first two columns for whatever release it resolves, and then cuts
one byte at a time until `verify_stream()` refuses, so the third column is measured too.
Measure in single bytes if you ever need the figure: a coarse stride reports the stride, not
the boundary. At the last cut `tarfile` tolerated, every member extracted and every record
parsed as JSON in all three cases — so nothing was lost inside that window — but "the archive
opened" was never the guard.

**The first missing byte is not always the one that matters, and the check searches rather
than assumes.** Zero padding after a compressed stream is legitimate, and gzip and bzip2 both
accept it: measured 2026-12-21, a copy of the 5.0 archive with four zero bytes appended still
verified to its end, so −1 byte of *that* file is a valid archive and an assertion fixed on
−1 would read a valid file as a hole in the check. xz and Zstandard refuse appended zeros
instead. Two other measured limits of this function, both on 2026-12-21:

- **A plain tar has no checksum, and is reported rather than refused.** `verify_stream()`
  answers `unknown container: no checksum verified` and returns; refusing a container
  `tarfile` can read is the wrong failure.
- **A Zstandard frame need not record one either.** Its content-checksum flag is optional,
  and a frame written without it carries nothing to compare against: one bit flipped in the
  middle of such a frame was read back by `tarfile` with every member *and* decompressed to
  its end without complaint, while the same flip in gzip, bzip2 and CRC64 xz copies of the
  same tar was refused.
- **Nor does every xz stream.** Bytes 6 and 7 of an xz file are its stream flags and the low
  nibble of byte 7 is the check ID, of which `0` is `CHECK_NONE`; `xz --check=none` writes
  one and `lzma.open` reads it to its end without complaint. Measured 2026-12-21 on a
  400,000-byte `CHECK_NONE` stream of incompressible bytes — so LZMA2 stores them raw — one
  bit flipped at its midpoint decompressed to the end without complaint and came back as
  different bytes, while the same flip in a CRC64 copy was refused. Assuming xz always
  carries a check is not a conservative assumption: it makes `## Try it` **fail a valid
  `CHECK_NONE` archive** for not refusing a flipped bit.

  `verify_stream()` reads both flags out of the header and says so in its sentence, so "the
  stream verified" is never a stronger claim than the container supports. The real 5.0
  archive is gzip and does carry a CRC32.

A digest that is printed and never compared is a label; the container's own checksum is a
check, where the container has one.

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
- **`loci[].accession` is not always an accession, and filtering to `active` does not make
  it one.** 149 of 3,258 carry no `.version` suffix. Three are free text — `N/A`, `TBD`,
  `XXX` — and one field holds a comma-separated list of 13 accessions in a single string;
  those four do all sit on retired entries. But 42 more values on 3,258 loci are not
  nucleotide accessions either: **nine name MIBiG itself** (`MIBIG.BGC0001315.1` and eight
  like it), five of them on **active** entries, and 33 begin with an assembly-style prefix
  (`GCA_`, `GCF_`, `GPC_`, `GPS_`, `ASM`), ten of those active. So a status filter leaves 15
  non-nucleotide values in the column, and anything joining this field to NCBI has to check
  the shape as well as the status. `locus_accessions()` splits the comma case; treating the
  field as one value finds its first accession and misses twelve.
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
set; retired entries get a 3,190-byte stub page instead. That sample is a one-off
observation, like the GBK and FASTA rows above and unlike every other figure here: 120 live
requests is not something `## Try it` should make on every run, so nothing re-derives it.
`## Try it` exercises this route for one accession. A 404 from `/go/` is also what an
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

**A sequence version is part of the question.** **20 nucleotide stems are recorded at more
than one version string in 5.0**, and two of those at two *non-empty* versions: 18 are a bare
accession on one entry and the same accession with a version on another — `AF074603.2` and
`AF074603` — while `CP000560` and `KJ396772` are each stored at both `.1` and `.2`. So
`by_locus` matches on the bare accession and says, per hit, how the stored version compares.
Returning the `.1` locus for a `.99` query without saying so is how coordinates from one
assembly get reported against another; refusing the query outright is the opposite mistake,
because MIBiG does record a cluster on that sequence. `## Try it` counts both figures and
checks each label against the version the record actually stores, so a hit for a version
MIBiG *does* hold is labelled `version as asked` and that is a pass, not a failure.

The live index agreed with the pinned 5.0 release on 2026-12-21 for all 3,234 entries —
same accession set, every per-entry `version`, `status`, `quality`, `completeness`, organism
and class list equal. That makes it the cheapest way to tell whether your pinned release is
still the live one. **Case-fold the class names before comparing them**: the release writes
`other`, `saccharide`, `ribosomal` and `terpene` where the index writes `Other`, `Saccharide`,
`Ribosomal` and `Terpene`, while `PKS` and `NRPS` are identical in both. A case-sensitive
comparison reports **1,386 entries differing**, over 1,417 class names — `Ribosomal` 478,
`Other` 453, `Terpene` 268, `Saccharide` 218 — and every one of them is purely spelling.
`## Try it` counts both ways, so the 1,386 is measured rather than asserted.

The release also legitimately lags the live database as entries are curated, and the index
can move the other way too — a pinned release is a historical artefact and the index is
current, so MIBiG delisting an entry leaves an accession in the release that the index no
longer lists. Both directions are drift to look at, named per accession. What `## Try it`
*asserts* is a floor: the index must cover at least 90% of the release's accessions, because
an index that covers almost none of it is a truncated or broken response rather than a
curation decision. Requiring full subset coverage instead would turn one delisting into a
failure of this page.

## Three flags, three different questions

`status`, `quality` and `completeness` are independent, and collapsing them is the most likely
way to report something false. Counts over all 3,234 entries in 5.0:

| field | values measured | what it says |
|---|---|---|
| `status` | active 2,657, retired 378, pending 199 | whether the entry is part of the catalogue. A retired entry is not a result. The schema also permits `embargoed`; no 5.0 entry carries it |
| `quality` | questionable 2,925, high 235, low 43, medium 31 | how far MIBiG's curation has got, **not** a verdict on the science. `questionable` is what 90% of entries carry and mostly marks annotation that predates the current standard |
| `completeness` | unknown 2,271, complete 883, partial 80 | whether the recorded locus spans the whole pathway. Treating a `partial` or `unknown` cluster as a complete pathway is a scientific error, not a formatting one |

`/api/v1/stats` reports the same figures but **its `counts` object holds two partitions at
once**: `total`, the three statuses, and `complete` and `partial` from the completeness
column, all side by side, with `unknown` absent. So summing every key in `counts` is wrong by
construction — `active + retired + pending` equals `total` and `complete + partial` does not.
`## Try it` names the status vocabulary it sums, `embargoed` included, and treats a new
status as something to report rather than something to fail on.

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
and otherwise look like every other entry, 14 of them active. And **51 entries cite nothing in
either field `evidence()` reads** — no `legacy_references`, and no `references` on any locus
evidence — of which 41 are active, 9 retired and 1 pending; **21 of those 51 still assert a
locus method**, `BGC0002816` among them, which records `Knock-out studies` with nothing to
check it against.

Be exact about what that counts, because "no citation anywhere" would be a stronger claim
than the block makes. Those two fields are where a MIBiG record cites *the locus*, and they
are not the only `references` list in the JSON: **9 of the 51 do cite papers at
`biosynthesis.modules[].a_domain.evidence[].references`** — `BGC0000308` is one — and 3 of
those 9 are among the 21 asserting a method. A further 34 of the 51 carry references only
inside `compounds`, which `narrow()` removes, so this module cannot reach them at all. The
block below counts the 51, the 21, the 9 and the 3, so the claim and the code say the same
thing.

```python
import collections, mibig as M

root, _, _ = M.fetch_release("5.0", "mibig_data")
idx = M.load(root)


def references_anywhere(obj, out):
    """Every `references` entry anywhere in the narrowed record. `evidence()` reads two
    fields; a record can hold a citation in a third place, and the claim above is about
    the two, so the third is counted rather than ignored."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == "references" and isinstance(v, list):
                out.update(str(x) for x in v)
            references_anywhere(v, out)
    elif isinstance(obj, list):
        for v in obj:
            references_anywhere(v, out)
    return out


tiers, by_status = collections.Counter(), collections.Counter()
uncited = uncited_method = elsewhere = elsewhere_method = 0
uncited_status = collections.Counter()
for acc in idx:
    rec = M.entry(idx, acc)
    tier, _ = M.basis(rec)
    tiers[tier] += 1
    by_status[(rec["status"], tier)] += 1
    ev = M.evidence(rec)
    if not ev["legacy_references"] and not [r for e in ev["locus"] for r in e["references"]]:
        uncited += 1
        uncited_status[rec["status"]] += 1
        method = bool({e["method"] for e in ev["locus"]} - {None})
        uncited_method += method
        if references_anywhere(rec, set()):
            elsewhere += 1
            elsewhere_method += method
for tier, n in tiers.most_common():
    print(f"{n:6d}  {tier}  (active {by_status[('active', tier)]})")
print(f"{uncited:6d}  entries citing nothing in either field evidence() reads "
      f"({dict(uncited_status)}), of which {uncited_method} assert a locus method")
print(f"{elsewhere:6d}  of those do cite papers deeper in the record, where evidence() "
      f"does not look; {elsewhere_method} of them assert a locus method as well")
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
- Building the archive filename from the version. A pattern fixed to `.tar.gz` does not fail
  on a release shipped as `.tar.zst` — it skips the row and resolves the newest release to the
  one before it, silently. Read the name out of the listing.
- Treating "the archive opened" as "the download was complete and the bytes are intact". It
  opens with the last 57 bytes missing, and it opens with a bit flipped anywhere in the
  compressed data. Decompress the whole stream — that is what checks the checksum, *where the
  container has one*: a plain tar has none, a Zstandard frame need not carry one, and nor
  need an xz stream — `CHECK_NONE` is a valid check ID. Read the flag; do not assume it.
- Printing a sha256 and never comparing it. A digest is a label until something reads it
  back; here it is the cache key and the sidecar is what it is compared against.
- **Recording that digest before the stream has verified.** This is the cache turning one bad
  transfer into a permanent refusal: the sidecar says these bytes are good, the host's ETag,
  Last-Modified and length have not moved, so the next run re-hashes the same rejected file,
  takes the cache hit and rejects it again — and goes on doing that after the origin has
  recovered. Verify first, publish the digest second, and write the sidecar in one step so an
  interrupted write leaves the old one or none rather than a half-written claim.
- **Reading a sidecar without expecting a half-written one.** A `JSONDecodeError` from a file
  the code wrote itself fails every retry until somebody deletes it by hand. A sidecar that
  does not parse is a cache miss.
- **Treating a directory as proof that the extraction finished.** `if not os.path.isdir(root)`
  reads an interrupted run as a complete one: the tree holds the records written before the
  interrupt, and every other accession comes back as `KeyError: not in this release`, which is
  the instrument's failure reported as the release's content. Extract to a temporary directory
  and move it into place in one step.
- Keying a download cache on the filename. The 5.0 archive changed under its own URL on
  2026-12-20, so a name-keyed cache answers out of the superseded release for ever, and a
  new archive unpacked over an old tree leaves removed records answering.
- Assuming the archive's top directory is named for the version. 3.0 ships its records in
  `mibig_json_3.0rc1/`, 1.2's are in `all_json/`, and 1.1, 1.3 and 1.4 ship theirs at the
  archive root with no directory at all.
- **Testing for that directory by "the archive has exactly one entry".** A root-level
  `LICENSE.txt` beside the release directory is an ordinary thing for upstream to ship, and
  it leaves the records one level below the tree the loader is handed — a valid release read
  back as holding no records. Find the directory that holds the records.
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
- Comparing a response's length against its own `Content-Length` to catch a partial object. A
  206 declares the length of the *fragment*, so both sides of that comparison are the
  fragment's length and it passes: a 206 carrying `Content-Length: 2`, a `Content-Range` over
  an interior slice and a body of `[]` comes back as an empty answer. The range is what says
  whether the whole object arrived.
- Checking that range's bounds and not its width. `bytes 0-99/100` covers the whole object
  and a body of two bytes under it is still two bytes, with `Content-Length: 2` agreeing with
  both. Compare `last - first + 1` against the bytes received as well as the bounds.
- Matching the range unit case-sensitively. It is a token and compared case-insensitively, so
  `Bytes 0-1/2` is a valid whole-object range; a `bytes`-only pattern refuses a complete
  answer.
- Catching only `json.JSONDecodeError` around `json.loads(body)`. Invalid UTF-8 raises
  `UnicodeDecodeError` from the encoding sniff before any parsing, and a record file read in
  text mode does the same. Neither is a `JSONDecodeError`.
- Catching only `OSError` and `lzma.LZMAError` around a decompressor. Corrupt DEFLATE
  surfaces as `zlib.error`, which is neither.
- Taking the entry version from the route's path. `/repository/<acc>.<n>/annotations.json`
  puts the version in the URL, so trusting it reports whatever the route served as the version
  you asked for. Read `version` back out of the body; measured 2026-12-21, every record
  reached this way reported the version in its own path, which is the point of checking.
- Comparing that body's version against the path you **requested** rather than the one it
  **arrived from**. When the annotation request redirects on the same host from `.6` to `.7`,
  both sides of that comparison still read `.6`: it refuses a valid version-7 body and passes
  a stale version-6 one. Carry the final URL back out of the fetch and compare against the
  directory that served the body — which is also the version to report.
- Asserting that `evidence[].references` is never present-and-empty. It is not, in 5.0, and
  it is legitimate; the fallback handles it and an assertion would turn an ordinary upstream
  edit into a failure.
- Pinning a release before 4.0 and expecting these accessors to read it. 1.0 to 1.4 put the
  accession at `general_params.mibig_accession` and 2.0 to 3.1 at `cluster.mibig_accession`;
  neither is the top-level `accession` these accessors read, so `entry()` names the layout
  and refuses rather than returning an entry with no loci, genes or taxonomy.
- A temporary path that is unique per **process**. `.unpacking.<pid>` and `<file>.part` are
  shared by every call in one process: the second extraction removes the first one's
  half-written tree, and the loser of two sidecar writes gets `FileNotFoundError` from
  `os.replace`. Reproduced here 2026-12-21 with two threads. Make it unique per call, and
  remove it on every path out so a failure mid-extraction leaves nothing behind.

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

Every assertion is on an **answer compared against the record or the response it came from**,
not on a call and not on another part of the same answer. Counting calls is how a check passes
while the thing under it is broken: `coordinates()` returning `1-2` for every locus and
`locus_accessions()` handing back the thirteen-accession field unsplit both used to pass here,
because nothing compared the return value to the record it came from. Each is now checked per
locus against the raw bounds and the raw string, and `entry()`'s accession guard is tested by
feeding it a well-formed record of the wrong accession rather than by restating what the guard
already enforces.

Reading the ground truth back out of the helper's own answer is the same defect one step
along, and two checks here did it. A `retirement()` that answered `("active", [], [])` for
every record left both of its drift counters at zero and passed, and a `by_locus()` that
rewrote a stored `.1` to `.99` labelled its own rewrite `version as asked` and passed. Both
now read the record on disk: `retirement()`'s three fields are compared against it per entry,
and each locus hit's stored accession and status must be ones that record actually holds.
Checks that cannot fail are removed rather than kept for decoration — `entry_live()` raises
unless the body's version matches the directory it was served from, so restating that equality
here would be ornament, and the independent figure, the version the live index publishes, is
reported as drift instead. Likewise `/api/v1/stats` is measured against `/api/v1/repository`
rather than against itself: `sum(statuses) <= total` is satisfied by an inflated total and by
an all-zero reply, and an all-zero reply is not a passing state.

Drift and failure are kept apart in the same spirit: a retired entry with no reason, an entry
the live index has delisted or lists ahead of the release, a new status in `/api/v1/stats`,
an embargoed entry counted but unlisted, and a container with no checksum over its
decompressed bytes are all things upstream may legitimately do, so each is reported with its
figure and none of them fails the run.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > mibig.py <<'PYEOF'
# mibig.py
import bz2, gzip, hashlib, http.client, json, lzma, os, re, shutil, tarfile
import tempfile, urllib.error, urllib.parse, urllib.request, zlib

try:                                    # Python 3.14 added zstd and tarfile reads it
    from compression import zstd as _zstd
except ImportError:                     # 3.13 and older: the container is still named
    _zstd = None

DL = "https://dl.secondarymetabolites.org/mibig/"
SITE = "https://mibig.secondarymetabolites.org/"
API = SITE + "api/v1/"
HDRS = {"User-Agent": "mibig-reader/1.0"}

# Every key under which MIBiG records chemistry, measured over release 5.0 on 2026-12-21.
# `structure` and `products` are NOT only under `compounds`: 685 entries carry 3,504
# `structure` fields outside it — 3,285 at `biosynthesis.modules[].a_domain.substrates[]`,
# 159 at `biosynthesis.paths[].products[]`, 36 at `genes.annotations[].domains[]
# .substrates[]`, 23 at `biosynthesis.modules[].integrated_monomers[]` and one at
# `biosynthesis.modules[].at_domain.substrates[]`; 721 entries carry some chemical key
# outside `compounds`. Removing `compounds` alone would still hand all of those over. The
# other nine keys occur nowhere outside `compounds` in 5.0 and are named so that a field
# moved into the genomic subtree by a later release stays removed.
CHEM_KEYS = frozenset({"compounds", "products", "structure", "formula", "mass",
                       "databaseIds", "bioactivities", "partial_structure", "moieties",
                       "synonyms", "cyclic"})

# The record layouts this module does NOT read, by the top-level key that identifies
# each. Measured over every release on the download host, 2026-12-21.
LEGACY_LAYOUTS = {
    "cluster": "2.0 to 3.1, which put the accession at `cluster.mibig_accession`",
    "general_params": "1.0 to 1.4, which put the accession at "
                      "`general_params.mibig_accession`",
}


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
    check never sees a non-2xx response and is dead code. A 203 is accepted, and so is a
    206 that covers the whole object — but a 206 serving a FRAGMENT is a failure, because
    nothing here asks for a range. The host check reads the URL that ARRIVED, not the one
    sent, so a same-host redirect passes and a cross-host one does not.
    """
    want = urllib.parse.urlsplit(url).netloc
    try:
        req = urllib.request.Request(url, headers=HDRS)
        with urllib.request.urlopen(req, timeout=timeout) as r:
            final = r.geturl()
            if urllib.parse.urlsplit(final).netloc != want:
                raise MibigError(f"{url} redirected off-host to {final}")
            status = getattr(r, "status", None)
            declared = r.headers.get("Content-Length")
            fragment = r.headers.get("Content-Range")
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
    if fragment is not None or status == 206:
        # The length comparison below CANNOT see a partial response: a 206 declares the
        # length of the fragment, so both sides of that comparison are the fragment's
        # length and it passes. The range is the only thing that says whether the whole
        # object arrived, and two bytes of `[]` off the head of a JSON array parse
        # perfectly well as an empty answer. A range covering the whole object is fine.
        #
        # BOTH halves of that are checked. A range over the whole object with two bytes
        # under it is still two bytes: `bytes 0-99/100` carrying `Content-Length: 2` and
        # a body of `[]` satisfies the range AND the declared length, so the width of the
        # range is compared against the bytes that arrived. And the range unit is a
        # token, compared case-insensitively — `Bytes 0-1/2` is a valid whole-object
        # range, and refusing it refuses a complete answer.
        m = re.fullmatch(r"bytes\s+(\d+)-(\d+)/(\d+)", (fragment or "").strip(), re.I)
        whole = False
        if m:
            first, last, total = (int(g) for g in m.groups())
            whole = first == 0 and last == total - 1 and len(body) == last - first + 1
        if not whole:
            raise MibigError(f"{url} -> HTTP {status} served part of the object "
                             f"(Content-Range {fragment!r}, {len(body)} bytes received); "
                             f"nothing here asked for a range")
    if declared is not None and declared.isdigit() and len(body) != int(declared):
        # A short body under a declared length usually raises IncompleteRead, but not
        # always, and a mismatch either way is a transfer that did not deliver.
        raise MibigError(f"{url} -> declared {declared} bytes, received {len(body)}")
    return body, final


def _json(url):
    """Return (narrowed object, the URL the body ARRIVED from).

    The arrival is part of the answer. A caller that checks a body against the path it
    ASKED for cannot see a same-host redirect, and `entry_live()` has a version to check.
    """
    body, final = _get(url)
    try:
        return narrow(json.loads(body)), final
    except (json.JSONDecodeError, UnicodeDecodeError) as e:
        # Invalid UTF-8 is NOT a JSONDecodeError: json.loads() sniffs the encoding of a
        # bytes payload and raises UnicodeDecodeError before parsing anything, which
        # would escape this module's contract from the middle of a successful 2xx.
        raise MibigError(f"{url} -> 2xx but not JSON ({type(e).__name__}): "
                         f"{body[:120]!r}") from None


def api(path):
    """One API call, narrowed. A 2xx carrying an HTML error page is a failure, not an
    empty answer. `repository` carries a `products` list of compound names on every row —
    `narrow()` removes it here, so the index comes back as accession, status, quality,
    completeness, classes and organism.
    """
    return _json(API + path)[0]


def releases():
    """Every final JSON release on the download host, oldest first. No browser needed.

    The extension is matched as a group rather than as the literal `.tar.gz`, because it
    is not a contract — the same URL served xz for two days this month. A pattern fixed
    to `.tar.gz` would SKIP a release shipped as `.tar.zst` and resolve the newest
    release to the one before it: a wrong answer rather than a failure, which is worse.
    The version group stays `\\d+\\.\\d+` followed immediately by `.tar.`, so a release
    candidate (`mibig_json_5.0rc1.tar.bz2`) and a side bundle
    (`mibig_json_4.0_all_jsons.tar.xz`) are still structurally excluded.
    """
    body, _ = _get(DL)
    rows = re.findall(
        r'<a href="(mibig_json_([0-9]+\.[0-9]+)\.tar\.([a-z0-9]+))"[^>]*>[^<]*</a></td>'
        r'<td class="size">([^<]*)</td><td class="date">([^<]*)</td>',
        body.decode("utf-8", "replace"))
    if not rows:
        raise MibigError(f"{DL} -> 2xx but no mibig_json_*.tar.* rows; listing format changed")
    rows.sort(key=lambda r: tuple(int(p) for p in r[1].split(".")))
    return [{"version": v, "file": f, "ext": e, "size": s.strip(), "posted": d.strip()}
            for f, v, e, s, d in rows]


def release_file(version, rows=None):
    """The archive filename the host actually serves for one release.

    Resolved from the listing rather than built from the version, for the reason in
    `releases()`. Pass `rows` to reuse a listing already in hand.
    """
    have = releases() if rows is None else rows
    mine = [r for r in have if r["version"] == version]
    if not mine:
        raise MibigError(f"{DL} lists no final JSON release {version}; it lists "
                         f"{[r['version'] for r in have]}")
    # If the host ever offers one release in two containers, prefer gzip, which is what
    # every release 1.0 to 5.0 has been named; the sniff still says what the bytes are.
    mine.sort(key=lambda r: (r["ext"] != "gz", r["ext"]))
    return mine[0]["file"]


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
_STREAM_ERRORS = (OSError, EOFError, zlib.error, lzma.LZMAError,
                  *( (_zstd.ZstdError,) if _zstd is not None else () ))


def _records_a_checksum(archive, kind):
    """Whether this container carries an integrity check over the DECOMPRESSED bytes.

    gzip (CRC32) and bzip2 (CRC32) always do. Two containers need not, and the flag is
    read out of the header in both rather than assumed:

    - a Zstandard frame — bit 2 of its frame header descriptor is the content-checksum
      flag, and a frame written without one records nothing to compare against;
    - an xz stream — bytes 6 and 7 are the stream flags and the low nibble of byte 7 is
      the check ID, of which 0 is `CHECK_NONE`. `xz --check=none` writes one and
      `lzma.open` reads it to its end without complaint.

    Measured 2026-12-21 on both: one bit flipped in the middle of such a container
    decompressed to its end here without complaint and came back as DIFFERENT bytes,
    while the same flip in a gzip, bzip2 or CRC64 xz copy was refused by this function.
    So "the stream decompressed" is not everywhere the same claim, and the report says
    which claim it is. Taking every xz stream to carry a check is what made `## Try it`
    fail a valid `CHECK_NONE` archive for not refusing a flipped bit. The flags of the
    first stream are what is read; a file concatenating xz streams of different check
    types is not something this host serves.
    """
    if kind == "zstd":
        with open(archive, "rb") as fh:
            head = fh.read(5)
        return len(head) == 5 and bool(head[4] & 0b100)
    if kind == "xz":
        with open(archive, "rb") as fh:
            head = fh.read(8)
        return len(head) == 8 and bool(head[7] & 0x0F)
    return True


def verify_stream(archive, kind):
    """Decompress the whole archive to its end and report how many bytes came out.

    This is the only thing that checks the container's own checksum, and `tarfile` never
    does it. Measured 2026-12-21 against release 5.0: a copy with one bit flipped in the
    gzip CRC32 — same length, same member count — opened with `r:*` and every one of its
    3,234 members read without complaint, and so did a copy with a bit flipped in the
    middle of the compressed data. Both fail here with `BadGzipFile: CRC check failed`.

    An unrecognised container is reported as unverified rather than refused: a plain tar
    has no checksum to check, and refusing one `tarfile` can read is the wrong failure.
    A caller that needs to know whether anything was checked reads the sentence back, and
    a Zstandard frame with no content-checksum flag — or an xz stream written
    `CHECK_NONE` — says so in the sentence too.
    Corrupt DEFLATE surfaces as `zlib.error`, which is not an `OSError` and would
    otherwise escape this module's contract from inside the decompressor.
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
    note = "" if _records_a_checksum(archive, kind) else \
        "; the frame records no content checksum, so this says the stream decodes and " \
        "nothing about whether these are the bytes that were compressed"
    return f"{kind} stream verified to its end, {n} bytes{note}"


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


def _read_sidecar(path):
    """What was recorded beside a cached archive, or None meaning *nothing usable*.

    A sidecar that does not parse is a cache miss, never a failure. An interrupted write
    leaves a partial file, and a run that raised `JSONDecodeError` on a file this module
    wrote itself would raise it again on every retry for ever, with no way out but
    deleting the file by hand.
    """
    try:
        with open(path) as fh:
            was = json.load(fh)
    except (OSError, ValueError):   # ValueError covers JSONDecodeError and bad encoding
        return None
    return was if isinstance(was, dict) and isinstance(was.get("sha256"), str) else None


def _write_sidecar(path, payload):
    """Publish the sidecar in one step, so an interrupted run leaves the previous one or
    none at all, and never a half-written claim about which bytes are good.

    The temporary name is unique per CALL. A fixed `<path>.part` is shared by every
    writer: two in one process both open it, the first to finish renames it away, and the
    second's `os.replace` raises `FileNotFoundError` out of a module whose contract is
    MibigError. Reproduced 2026-12-21 with two threads.
    """
    fd, part = tempfile.mkstemp(dir=os.path.dirname(path) or ".",
                                prefix=os.path.basename(path) + ".", suffix=".part")
    try:
        with os.fdopen(fd, "w") as fh:
            json.dump(payload, fh)
        os.replace(part, path)
    finally:
        if os.path.exists(part):
            os.remove(part)


def _release_root(staging):
    """The directory inside an unpacked archive that holds the records.

    Found rather than assumed, and NOT by requiring it to be the archive's only entry.
    The archive's own top directory is not the version it was asked for — 3.0 ships its
    records in `mibig_json_3.0rc1/`, 1.2 in `all_json/` and 1.0 in `all_json_120615/` —
    while 1.1, 1.3 and 1.4 ship them at the archive root with no directory at all.
    Testing that by "the archive has exactly one entry" is what breaks: a root-level
    `LICENSE.txt` beside the release directory is an ordinary thing for upstream to ship,
    and it left the records one level below the tree handed to `load()`, which then
    reported a valid release as holding no records at all.
    """
    if any(re.fullmatch(r"BGC\d{7}\.json", f) for f in os.listdir(staging)):
        return staging                   # 1.1, 1.3 and 1.4 are laid out this way
    holding = sorted(d for d, _, files in os.walk(staging)
                     if any(re.fullmatch(r"BGC\d{7}\.json", f) for f in files))
    if len(holding) == 1:
        return holding[0]
    if not holding:
        raise MibigError(f"the archive holds no BGC*.json record anywhere; it unpacked "
                         f"to {sorted(os.listdir(staging))[:10]}")
    raise MibigError(f"the archive holds BGC*.json records in more than one directory, "
                     f"so which one is the release is ambiguous: "
                     f"{[os.path.relpath(d, staging) for d in holding]}")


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

    **Nothing records a digest before the stream has verified, and no directory counts as
    an unpacked tree before the extraction finished.** Both orders were once the other way
    round here and each turned one failure into a permanent wrong answer. A digest
    published first makes the next run match the host's unchanged validators, re-hash the
    same rejected file, take the cache hit and reject it again — so a single corrupt
    transfer keeps failing after the origin has recovered. A directory taken as proof of
    completion makes an interrupted extraction answer `KeyError: not in this release` for
    every record it had not written yet, which is the instrument's failure reported as the
    release's content.

    Releases before 4.0 download and unpack here, and their records are refused one by
    one by `entry()`, which names the layout.
    """
    os.makedirs(dest, exist_ok=True)
    name = release_file(version)
    url = DL + name
    archive = os.path.join(dest, name)
    sidecar = archive + ".origin.json"
    now = validators(url)
    was = _read_sidecar(sidecar)
    digest = None
    if now is not None and was is not None and os.path.exists(archive):
        same = all(now.get(k) == was.get(k) and now.get(k) is not None
                   for k in ("etag", "last_modified", "length"))
        if same and _sha256(archive) == was["sha256"]:
            digest = was["sha256"]
            print(f"  {name}: cached copy still matches the host, sha256 {digest[:16]}")
    if digest is None:
        body, _ = _get(url)
        kind = container(body[:6])
        # Unique per CALL, not per process, and removed on every path out: two downloads
        # sharing one `.part` name verify and remove each other's half-written file.
        fd, part = tempfile.mkstemp(dir=dest, prefix=name + ".", suffix=".part")
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(body)
            report = verify_stream(part, kind)    # before any digest is published
            os.replace(part, archive)
        finally:
            if os.path.exists(part):
                os.remove(part)
        digest = hashlib.sha256(body).hexdigest()
        _write_sidecar(sidecar, {**(now or {}), "sha256": digest, "bytes": len(body),
                                 "container": kind})
        print(f"  {name}: {len(body)} bytes, container {kind}, sha256 {digest[:16]}")
    else:
        with open(archive, "rb") as fh:
            kind = container(fh.read(6))
        report = verify_stream(archive, kind)
    print(f"  {report}")
    parent = os.path.join(dest, digest[:12])
    root = os.path.join(parent, f"mibig_json_{version}")
    try:
        with tarfile.open(archive, "r:*") as tar:
            members = [m.name for m in tar.getmembers() if m.isfile()]
            if not os.path.isdir(root):
                os.makedirs(parent, exist_ok=True)
                # Unique per CALL, not per process, and removed on every path out.
                # `.unpacking.<pid>` is shared by every call in one process: the second
                # rmtree()s the first one's half-extracted tree, and a failure before the
                # move left that tree behind for good as soon as the pid changed.
                staging = tempfile.mkdtemp(dir=parent, prefix=".unpacking.")
                try:
                    tar.extractall(staging, filter="data")
                    # Name the tree for the version ASKED FOR, so a reader who pinned 3.0
                    # is not told they hold a candidate.
                    inner = _release_root(staging)
                    if inner != staging:
                        print("  the archive's own records are under "
                              f"{os.path.relpath(inner, staging)}")
                    try:
                        os.replace(inner, root)
                    except OSError:
                        # Another process finished the same extraction first. Its tree
                        # sits under the same digest, so take that one rather than let a
                        # bare OSError out of a module whose contract is MibigError; if
                        # the move failed for any other reason, root is absent and the
                        # check below says so by name.
                        pass
                finally:
                    shutil.rmtree(staging, ignore_errors=True)
    except (tarfile.ReadError, EOFError) as e:
        # A cut transfer raises EOFError, which is NOT a ReadError. Catching only
        # ReadError lets a truncated download escape as a bare EOFError from library code.
        if kind == "unknown":
            raise MibigError(f"{url} -> 2xx but no archive this library can open: "
                             f"{os.path.getsize(archive)} bytes, container unrecognised, "
                             f"{type(e).__name__}: {e}") from None
        raise MibigError(f"{archive} unreadable as a {kind} tar archive: "
                         f"{type(e).__name__}: {e}") from None
    if not os.path.isdir(root) or not os.listdir(root):
        raise MibigError(f"{archive} unpacked no files under {root}")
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

    **The accession guard is scoped to the release archives from 4.0 on, and it names the
    layout when it refuses an older one.** Measured over all ten releases on the host,
    2026-12-21: 1.0 to 1.4 hold everything under `general_params`, with the accession at
    `general_params.mibig_accession`; 2.0 to 3.1 use `changelog` + `cluster` with it at
    `cluster.mibig_accession`. Neither carries a TOP-LEVEL `accession`, which is the
    field this guard reads, and the refusal says so. 4.0 and 5.0 use the flat layout, and
    every one of their 3,013 and 3,234 records satisfies the guard. The `mibig-json`
    repository on GitHub serves the 2.0-to-3.1 layout as well. Those records are refused
    one at a time, by name, rather than coming back as entries with no loci, no genes and
    no taxonomy.
    """
    if accession not in idx:
        raise KeyError(f"{accession} is not in this release "
                       f"({len(idx)} entries; accessions are case-sensitive)")
    with open(idx[accession]) as fh:
        try:
            rec = json.load(fh)
        except (json.JSONDecodeError, UnicodeDecodeError) as e:
            raise MibigError(f"{idx[accession]} is not readable as JSON "
                             f"({type(e).__name__}: {e})") from None
    if not isinstance(rec, dict):
        raise MibigError(f"{idx[accession]} holds a {type(rec).__name__}, not a record")
    if rec.get("accession") != accession:
        for key, which in LEGACY_LAYOUTS.items():
            if key in rec:
                raise MibigError(
                    f"{idx[accession]} is a MIBiG record in the layout of releases "
                    f"{which}. This module does not read it: there is no top-level "
                    f"`accession`. Pin release 4.0 or later.")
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

    The version is read back out of the BODY and compared against the directory the body
    ARRIVED from. Taking it from the path reports whatever the route served as the version
    that was asked for: a `.7` route answering with a version-6 record of the same
    accession came back labelled 7. Comparing it against the path REQUESTED is the same
    mistake one step along — when the annotation request redirects on the same host from
    `.6` to `.7`, both sides of that comparison still read `.6`, so it refuses a valid
    version-7 body and passes a stale version-6 one. `_get` refuses a cross-host redirect
    already; this is the same-host one, and the version it returns is the one served.
    """
    _, final = _get(SITE + "go/" + accession)
    m = re.search(r"/repository/(BGC\d{7})\.(\d+)/", final)
    if not m or m.group(1) != accession:
        raise MibigError(f"{SITE}go/{accession} resolved to {final}, which is not a "
                         f"repository directory for {accession}")
    url = f"{SITE}repository/{accession}.{m.group(2)}/annotations.json"
    rec, arrived = _json(url)
    served = re.search(r"/repository/(BGC\d{7})\.(\d+)/", arrived)
    if not served or served.group(1) != accession:
        raise MibigError(f"{url} was served from {arrived}, which is not a repository "
                         f"directory for {accession}")
    version = served.group(2)
    if not isinstance(rec, dict) or rec.get("accession") != accession:
        raise MibigError(f"{arrived} holds "
                         f"{rec.get('accession') if isinstance(rec, dict) else type(rec).__name__}")
    if str(rec.get("version")) != version:
        raise MibigError(f"{arrived} holds version {rec.get('version')!r}, not the "
                         f"{version} the directory it was served from names")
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

    These are the two places this module reads a citation from, and they are not every
    place a record can hold one: 9 of the 51 entries that cite nothing in either do carry
    references at `biosynthesis.modules[].a_domain.evidence[].references`, and 34 more
    carry them inside `compounds`, which `narrow()` removes. So an empty answer here
    means *neither of these two fields is populated*, not *the record cites nothing*.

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
    a different version of the sequence as though they were the answer. 21 stems are
    recorded at more than one version string in 5.0, so `AF074603` and `AF074603.2` are
    different questions. `[]` means MIBiG records no cluster on that record.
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
print("final releases on the host:", [f"{r['version']} ({r['ext']})" for r in rs])

name = use(M.release_file, newest, rs)
root, members, digest = use(M.fetch_release, newest, "mibig_data")
idx = use(M.load, root)
archive = os.path.join("mibig_data", name)
head = open(archive, "rb").read(6)
kind = use(M.container, head)
print(f"bytes: {os.path.getsize(archive)}  first 6: {head.hex()}  container: {kind}  "
      f"sha256 {digest[:16]}")
report = use(M.verify_stream, archive, kind)
print(" ", report)
print("  host validators:", use(M.validators, M.DL + name))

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
ASSEMBLY = ("GCA_", "GCF_", "GPC_", "GPS_", "ASM")
FREE_TEXT = {"N/A", "TBD", "XXX"}
absent = no_genes = zero_loc = no_refs = empty_refs = no_method = loci_total = 0
uncited = uncited_method = comma_fields = widest_field = 0
uncited_elsewhere = uncited_elsewhere_method = 0
uncited_compounds = uncited_nowhere = 0
self_ref = self_ref_active = assembly = assembly_active = free_text = 0
retired_silent = reasons_elsewhere = 0
tiers, prod = collections.Counter(), collections.Counter()
raw_class, folded_class = 0, 0
stems = collections.defaultdict(set)
split_values = set()


def references_anywhere(obj, out):
    """Every non-empty `references` list in a record, at any depth. `evidence()` reads
    two fields; this reads the whole narrowed record, which is how the claim about
    uncited entries is held to what it actually measures."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == "references" and isinstance(v, list):
                out.update(str(x) for x in v)
            references_anywhere(v, out)
    elif isinstance(obj, list):
        for v in obj:
            references_anywhere(v, out)
    return out


for acc in sorted(idx):
    rec = use(M.entry, idx, acc)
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
        # The ANSWER is asserted, not the call: coordinates() returning nonsense used to
        # pass here because nothing compared it to the locus it came from.
        loc = locus.get("location")
        a, b = (loc or {}).get("from"), (loc or {}).get("to")
        where = use(M.coordinates, locus)
        if loc is None:
            want = "no location field"
        elif a is None or b is None:
            want = "location present, bounds absent"
        elif a == 0 and b == 0:
            want, zero_loc = "whole referenced record (0-0)", zero_loc + 1
        else:
            want = f"{a}-{b}"
        need(where == want, f"{acc}: coordinates() said {where!r} for bounds {a!r}-{b!r}")
        field = locus.get("accession")
        stored = use(M.locus_accessions, field)
        pieces = [p.strip() for p in (field or "").split(",") if p.strip()]
        need(stored == pieces,
             f"{acc}: locus_accessions({field!r}) returned {stored!r}, not {pieces!r}")
        need(all(s and s == s.strip() and "," not in s for s in stored),
             f"{acc}: locus_accessions({field!r}) left a comma or padding in {stored!r}")
        comma_fields += len(stored) > 1
        widest_field = max(widest_field, len(stored))
        for s in stored:
            head_, _, ver = s.partition(".")
            split_values.add(s)
            if s in FREE_TEXT:
                free_text += 1
            elif head_ == "MIBIG":
                self_ref += 1
                self_ref_active += rec["status"] == "active"
            elif s.startswith(ASSEMBLY):
                assembly += 1
                assembly_active += rec["status"] == "active"
            else:
                # Stems are counted over the nucleotide-shaped values only. Counting
                # them over every value makes `MIBIG.BGC0001315.1` a stem with nine
                # "versions" and inflates the multiversion figure by one.
                stems[head_].add(ver)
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
        has_method = bool({e["method"] for e in ev["locus"]} - {None})
        uncited_method += has_method
        # The claim is about the two fields evidence() reads, and the page says so. What
        # the rest of the record holds is counted here rather than asserted away.
        if references_anywhere(rec, set()):
            uncited_elsewhere += 1
            uncited_elsewhere_method += has_method
        else:
            # The narrowed record cannot show a citation sitting under a chemical key,
            # which is the door's whole point — so this one reads the file. Without it
            # the page's figure for entries whose only citation is inside `compounds` is
            # a claim no block measures.
            if references_anywhere(json.load(open(idx[acc])).get("compounds") or [],
                                   set()):
                uncited_compounds += 1
            else:
                uncited_nowhere += 1
    # The ANSWER against the RECORD. Both counters below read retirement()'s own return
    # value, so a retirement() that answered ("active", [], []) for every record left both
    # at zero and passed. This catches a helper that fabricates. It does not catch
    # `retirement_reasons` being the wrong field name on both sides: `status` is checked
    # against the live index row below, that one is read from nowhere else.
    status, reasons, successors = use(M.retirement, rec)
    held = (rec.get("status"), list(rec.get("retirement_reasons") or []),
            list(rec.get("see_also") or []))
    need((status, reasons, successors) == held,
         f"{acc}: retirement() said {(status, reasons, successors)!r} for a record "
         f"holding {held!r}")
    true_status, true_reasons, _ = held
    # Both directions. Only one of these was checked, so removing the reasons from a
    # retired entry — the case retirement() exists for — produced no drift at all.
    reasons_elsewhere += bool(true_reasons) and true_status != "retired"
    retired_silent += true_status == "retired" and not true_reasons
    if true_reasons and true_status != "retired":
        DRIFT.append(f"{acc}: retirement reasons on a {true_status} entry")
    if true_status == "retired" and not true_reasons:
        DRIFT.append(f"{acc}: retired with no reason recorded")
need(absent == 0, f"a required key is absent from some entry ({absent} absences)")

# The accession guard lives inside entry(), so test the guard rather than restate it: a
# well-formed record carrying another accession must raise, not come back.
spare = os.path.join("mibig_data", "BGC9999999.json")
first = json.load(open(idx[sorted(idx)[0]]))
for payload, what in (({**first, "accession": "BGC0000002"}, "a record of another accession"),
                      ({**first, "accession": ""}, "an empty accession"),
                      ({}, "an empty object"),
                      ([], "a list")):
    with open(spare, "w") as fh:
        json.dump(payload, fh)
    try:
        use(M.entry, {"BGC9999999": spare}, "BGC9999999")
        need(False, f"entry() accepted {what}")
    except M.MibigError:
        pass
os.remove(spare)

# --------------------------------------------------------------- the live index
rows = use(M.api, "repository")
need(isinstance(rows, list) and bool(rows), "repository index served no rows")
need(not any("products" in r for r in rows),
     "the api() door handed back the index's compound-name list")
live = {r["accession"].split(".")[0]: r for r in rows if isinstance(r, dict)
        and re.fullmatch(r"BGC\d{7}\.\d+", r.get("accession", ""))}
# A pinned release is a historical artefact and the index is current, so an accession the
# release holds and the index no longer lists is upstream delisting an entry — drift, not
# a failure. What IS a failure is the index not covering the release at all, which is what
# a truncated or broken index looks like, so the overlap carries a floor.
shared = set(idx) & set(live)
need(len(shared) >= 0.9 * len(idx),
     f"the live index lists only {len(shared)} of the release's {len(idx)} accessions")
behind = sorted(set(idx) - set(live))
ahead = sorted(set(live) - set(idx))
# Both directions, named per accession, which is what the prose promises. Naming the
# first 20 of one direction and counting the other is not that.
for acc in behind:
    DRIFT.append(f"{acc}: in the pinned release, no longer in the live index")
for acc in ahead:
    DRIFT.append(f"{acc}: in the live index, not in the pinned release")
for acc in sorted(shared):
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
# `counts` holds TWO partitions of the same 3,234 entries — status and completeness — so
# summing every key in it is wrong by construction. Both vocabularies are named: the
# completeness keys are excluded by name and the statuses are summed, `embargoed`
# included, so the day upstream starts counting one the sum still holds.
#
# The figures are then measured against /api/v1/repository, which serves the same live
# catalogue row by row. `sum(...) <= total` compares the reply against ITSELF: it is
# satisfied by an INFLATED total, and it is satisfied by a reply whose every figure is
# zero — all-zero stats passed beside a populated index and the run still reported that
# every invariant held. An all-zero reply is not a passing state.
STATUSES = ("active", "retired", "pending", "embargoed")
COMPLETENESS = ("complete", "partial", "unknown")
need(all(k in counts for k in ("active", "retired", "pending", "total")),
     f"/api/v1/stats lost a status count: {sorted(counts)}")
status_counts = {k: counts[k] for k in STATUSES if k in counts}
# `>=`, not `==`. The schema permits an `embargoed` status, and an embargoed entry is
# exactly the kind upstream would count in the total and leave out of the public index,
# so equality here would fail a legitimate state. The direction a broken reply cannot
# satisfy is a total BELOW the rows the index actually serves; an inflated total is
# caught by the exact sum below instead.
need(counts["total"] >= len(rows),
     f"/api/v1/stats totals {counts['total']} while /api/v1/repository serves "
     f"{len(rows)} rows of the same catalogue")
if counts["total"] != len(rows):
    DRIFT.append(f"/api/v1/stats totals {counts['total']} and /api/v1/repository serves "
                 f"{len(rows)} rows")
index_statuses = collections.Counter(r.get("status") for r in rows)
for k, n in sorted(status_counts.items()):
    # Per status the two endpoints are refreshed separately, so a disagreement here is
    # upstream's to reconcile; the total above is what a broken reply fails on.
    if n != index_statuses[k]:
        DRIFT.append(f"/api/v1/stats counts {n} {k} entries where /api/v1/repository "
                     f"serves {index_statuses[k]} rows with that status")
unknown = sorted(set(counts) - set(STATUSES) - set(COMPLETENESS) - {"total"})
if unknown:
    # A key this vocabulary has not heard of may be a new status, and a new status is
    # upstream's to add, so the sum relaxes to the direction a new status cannot reach.
    DRIFT.append(f"/api/v1/stats carries counts this page does not name: {unknown}")
    need(sum(status_counts.values()) <= counts["total"],
         f"/api/v1/stats totals {counts['total']} over status counts {status_counts}")
else:
    need(sum(status_counts.values()) == counts["total"],
         f"/api/v1/stats totals {counts['total']} over status counts {status_counts}")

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


def labelled(hit, want):
    """The label must describe the version the RECORD stores, whichever that is.
    Requiring the `asked .99,` wording instead hard-codes that MIBiG does not store .99,
    so on the day it does, `by_locus()` is right to answer `version as asked` and this
    check is the thing that is wrong.

    The stored accession and the status are read back out of the record on disk, not out
    of the hit. Reading them out of the hit grounds the check in the helper's own answer:
    a by_locus() that rewrote a stored `.1` to `.99` labelled its own rewrite
    `version as asked` and passed.
    """
    acc, stored, _, status, how = hit
    raw = json.load(open(idx[acc]))
    recorded = {q.strip() for l in raw.get("loci") or []
                for q in (l.get("accession") or "").split(",") if q.strip()}
    if stored not in recorded or status != raw.get("status"):
        return False
    have = stored.partition(".")[2]
    if not want:
        return how == "no version asked for"
    if have == want:
        return how == "version as asked"
    if have:
        return how == f"asked .{want}, MIBiG stores .{have}"
    return how == f"asked .{want}, MIBiG stores no version"


need(bumped and all(labelled(h, "99") for h in bumped),
     f"a versioned query came back labelled against the wrong stored version, or named "
     f"an accession or status its record does not hold: {bumped[:2]}")
need(am and all(labelled(h, "") for h in am),
     f"a bare accession query came back version-labelled, or named an accession or "
     f"status its record does not hold: {am[:2]}")
rec_live, entry_version = use(M.entry_live, "BGC0000001")
need(rec_live["accession"] == "BGC0000001",
     "the per-entry route returned another entry")
# entry_live() raises unless the body's version equals the directory it was SERVED from,
# so restating that equality here cannot fail. The independent figure is the version the
# live index publishes for the same accession; the two are refreshed separately, so a
# disagreement is drift rather than a failure.
if "BGC0000001" in live:
    listed = live["BGC0000001"]["accession"].split(".")[1]
    if listed != entry_version:
        DRIFT.append(f"the per-entry route serves BGC0000001 at version {entry_version} "
                     f"and the live index lists version {listed}")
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


def chem_outside(obj, out):
    """Chemical keys sitting OUTSIDE a `compounds` subtree, by name. `bearing` below
    counts a chemical key ANYWHERE and structure_paths() counts `structure` outside
    `compounds`; neither measures the page's figure for entries carrying SOME chemical
    key outside it, which is the figure the eleven-key door rests on."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == "compounds":
                continue
            if k in CHEMICAL:
                out.add(k)
            chem_outside(v, out)
    elif isinstance(obj, list):
        for v in obj:
            chem_outside(v, out)
    return out


def structure_paths(obj, trail, out):
    """Where a `structure` key sits OUTSIDE `compounds`, by path and count. Paths only —
    the values are the thing this page does not hand over, and nothing here prints one.
    This is the measurement behind the eleven-key door: strip `compounds` alone and every
    path counted below is still returned."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == "compounds":
                continue
            if k == "structure":
                out[".".join(trail + [k])] += 1
            structure_paths(v, trail + [k], out)
    elif isinstance(obj, list):
        t = (trail[:-1] + [trail[-1] + "[]"]) if trail else ["[]"]
        for v in obj:
            structure_paths(v, t, out)
    return out


# Ordered to cover the whole chemical surface first, not only `compounds`: substrate
# structures, a pathway product with its name and structure, a domain substrate, an
# integrated monomer, an AT-domain substrate, a comment naming the metabolite, and
# sixteen loci. Every accession is then visited exactly once.
SURFACE = ["BGC0000001", "BGC0000034", "BGC0000038", "BGC0000079",
           "BGC0003200", "BGC0003231", "BGC0000101", "BGC0002875"]
order = [a for a in SURFACE if a in idx]
order += [a for a in sorted(idx) if a not in set(order)]
leaked, bearing, struct_entries, chem_entries = [], 0, 0, 0
struct_paths, chem_keys_outside = collections.Counter(), collections.Counter()
for acc in order:
    raw = json.load(open(idx[acc]))
    rec = use(M.entry, idx, acc)
    annotated, added, deleted = use(M.gene_table, rec)
    loci = rec.get("loci") or []        # a record without `loci` is reported above, by
    returned = [rec, use(M.narrow, raw), use(M.classes, rec),   # name; it must not come
                [annotated, added, deleted], use(M.evidence, rec), use(M.basis, rec),
                use(M.retirement, rec),                         # back here as a KeyError
                [use(M.coordinates, l) for l in loci],          # from a line about chemistry
                [use(M.gene_product, a) for a in annotated],
                [use(M.locus_accessions, l.get("accession")) for l in loci]]
    hit_k = sorted(keys_of(returned, set()) & CHEMICAL)
    hit_v = sorted(scalars(returned, set()) & must_not_appear(raw))
    if hit_k or hit_v:
        leaked.append((acc, hit_k, hit_v[:3]))
    bearing += bool(keys_of(raw, set()) & CHEMICAL)
    outside = chem_outside(raw, set())
    if outside:
        chem_entries += 1
        chem_keys_outside.update(outside)
    mine = structure_paths(raw, [], collections.Counter())
    if mine:
        struct_entries += 1
        struct_paths.update(mine)
need(not leaked, f"a helper returned chemical data: {leaked[:3]}")
# The test needs something to catch, measured over the whole catalogue. Pinning that to
# the lexically first accession fails the moment a schema lets that one record omit
# `compounds`, while every other record still exercises the filter.
need(bearing, "no record in this release carries a chemical key, so the leak test has "
              "nothing to catch")
print(f"leak test: 0 of {len(idx)} records leaked a chemical field through any helper; "
      f"{bearing} of them carry a chemical key to remove")

# -------------------------------------------- the stream check is the truncation guard
blob = open(archive, "rb").read()
tmp = "mutated.tar"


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
# Whether this container has anything to refuse is read out of ITS OWN HEADER, not out
# of verify_stream()'s sentence. Gating on the sentence let a verifier that answered
# "no checksum verified" for a gzip archive skip both corruption checks below and report
# upstream drift instead, so the claim that the stream check is stronger than tarfile
# held vacuously. gzip and bzip2 always carry a CRC32 over the decompressed bytes; an xz
# stream carries one unless its stream flags say CHECK_NONE; a Zstandard frame carries
# one only if the content-checksum bit of its frame header descriptor is set; a plain tar
# carries none.
hdr = open(archive, "rb").read(8)
# The container name is checked against the magic bytes too. Everything below is keyed on
# `kind`, so a container() that answered "unknown" for a gzip archive would send the whole
# block down the no-checksum branch and skip every assertion in it. The signatures are
# written out here rather than read from the module, for the reason CHEMICAL is.
MAGIC = ((b"\x1f\x8b", "gzip"), (b"\xfd7zXZ\x00", "xz"), (b"BZh", "bzip2"),
         (b"\x28\xb5\x2f\xfd", "zstd"))
need(kind == next((k for sig, k in MAGIC if hdr.startswith(sig)), "unknown"),
     f"container() said {kind!r} for an archive beginning {hdr[:6].hex()}")
if kind in ("gzip", "bzip2"):
    carries = True
elif kind == "xz":
    carries = len(hdr) == 8 and bool(hdr[7] & 0x0F)   # the check ID; 0 is CHECK_NONE
elif kind == "zstd":
    carries = len(hdr) == 8 and bool(hdr[4] & 0b100)  # frame header descriptor, bit 2
else:
    carries = False
if kind in ("gzip", "xz", "bzip2", "zstd"):
    need(carries != ("no content checksum" in report),
         f"verify_stream() said {report!r} for a {kind} archive whose own header says "
         f"it {'carries' if carries else 'carries no'} integrity check")
refused_at = None
if not carries:
    print(f"  the {kind} container records no checksum over its decompressed bytes, so "
          f"the stream check has nothing to refuse; tarfile alone opens this archive "
          f"{cut} bytes short")
    DRIFT.append(f"release {newest} arrived as a {kind} container with no checksum over "
                 f"its decompressed bytes")
else:
    need(" stream verified to its end," in report,
         f"this {kind} archive carries an integrity check over its decompressed bytes, "
         f"and verify_stream() reported {report!r} for the intact file")
    # Cut by one byte at a time until the checksum refuses it. Asserting that -1 byte is
    # always refused assumes nothing follows the compressed stream, and zero padding
    # after it is legitimate — removing padding leaves a valid archive, which that
    # assertion reads as a hole in the check rather than as a property of the file.
    for n in range(1, cut + 2):
        with open(tmp, "wb") as fh:
            fh.write(blob[:len(blob) - n])
        try:
            use(M.verify_stream, tmp, kind)
        except M.MibigError:
            refused_at = n
            break
    # The refusal must land INSIDE tarfile's own tolerance. A cut tarfile opens with
    # every member and the stream check refuses IS the claim, and `refused_at <= cut + 1`
    # is satisfied where the two refuse at the same byte: on a fixture tarfile tolerated
    # to -18 and both refused at -19, a verifier that merely enumerated tar members
    # satisfied it.
    if cut == 0:
        DRIFT.append(f"tarfile refuses release {newest} one byte short, so this archive "
                     f"has no tolerated cut for the stream check to be stronger than")
        need(refused_at is not None,
             f"the stream check accepted every cut down to {cut + 1} bytes short")
    else:
        need(refused_at is not None and refused_at <= cut,
             f"tarfile opens this archive {cut} bytes short with every one of its "
             f"{members} members, and the stream check refused no cut inside that "
             f"window (first refusal: {refused_at}), so it is no stronger than tarfile")
    # Present and wrong, not merely absent: one bit flipped in the middle of the
    # compressed data, same length, same members. The flip has to land in the compressed
    # payload — a bit flipped in a gzip member's stored FILENAME leaves the decompressed
    # bytes identical, so that copy is a valid archive and refusing it is the wrong
    # failure. Measured 2026-12-21 on a 65-byte gzip whose midpoint sat inside its stored
    # name. A release archive's midpoint is hundreds of kilobytes past any header, and
    # the size is checked here rather than assumed.
    MAX_HEADER = 66061          # gzip, the widest of the four: 10 + FEXTRA 65537 + two
    mid = len(blob) // 2        # 256-byte strings + FHCRC 2
    if mid <= MAX_HEADER:
        DRIFT.append(f"release {newest} is {len(blob)} bytes, too small to put a "
                     f"midpoint bit flip in compressed data rather than in a header")
    else:
        with open(tmp, "wb") as fh:
            fh.write(blob[:mid] + bytes([blob[mid] ^ 0x01]) + blob[mid + 1:])
        try:
            use(M.verify_stream, tmp, kind)
            need(False, "the stream check accepted an archive with a bit flipped in the "
                        "middle of its compressed data")
        except M.MibigError:
            pass
if os.path.exists(tmp):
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
drift("accessions in the widest such field", widest_field, 13)
drift("distinct values in the split locus accession column", len(split_values), 2951)
drift("  of those that are nucleotide accessions",
      sum(len(v) for v in stems.values()), 2906)
drift("  distinct nucleotide accessions once versions are folded", len(stems), 2886)
drift("locus accessions that are free text", free_text, 3)
drift("locus accessions naming MIBiG itself", self_ref, 9)
drift("  of those on active entries", self_ref_active, 5)
drift("locus accessions with an assembly prefix", assembly, 33)
drift("  of those on active entries", assembly_active, 10)
drift("INSDC stems recorded at more than one version string",
      sum(1 for v in stems.values() if len(v) > 1), 20)
drift("  of those at two non-empty versions",
      sum(1 for v in stems.values() if len({x for x in v if x}) > 1), 2)
drift("entries recording no method at all", tiers["unrecorded"], 1807)
drift("entries citing nothing in either field evidence() reads", uncited, 51)
drift("  of those asserting a locus method", uncited_method, 21)
drift("  of those citing references elsewhere in the record", uncited_elsewhere, 9)
drift("    and asserting a locus method as well", uncited_elsewhere_method, 3)
drift("  of those citing references only inside `compounds`", uncited_compounds, 34)
drift("  of those citing nothing anywhere in the record", uncited_nowhere, 8)
drift("retired entries recording no reason", retired_silent, 0)
drift("retirement reasons on an entry that is not retired", reasons_elsewhere, 0)
drift("entries carrying a structure outside `compounds`", struct_entries, 685)
drift("structure fields outside `compounds`", sum(struct_paths.values()), 3504)
for p, n in struct_paths.most_common():
    print(f"      {n:6d}  {p}")
drift("entries carrying any chemical key outside `compounds`", chem_entries, 721)
for k, n in chem_keys_outside.most_common():
    print(f"      {n:6d}  entries with `{k}` outside `compounds`")
drift("clusters on AM420293", len(am), 5)
drift("entries whose class tuple differs from the index case-sensitively", raw_class, 1386)
drift("entries differing from the index once class names are case-folded", folded_class, 0)
drift("accessions the live index holds and the release does not", len(ahead), 0)
drift("accessions the release holds and the live index does not", len(behind), 0)
drift("BGC0000015 issued", "BGC0000015" in idx, False)
drift("BGC0000001 entry version", entry_version, "6")
print(f"  tarfile r:* alone opens this archive {cut} bytes short, with all {members} "
      f"members; the stream check refuses it "
      + (f"{refused_at} byte{'s' if refused_at != 1 else ''} short" if refused_at
         else "at no cut, having none to check"))

public = {n for n, v in vars(M).items()
          if isinstance(v, types.FunctionType) and not n.startswith("_")}
need(not public - EXERCISED,
     f"helper functions this check never called: {sorted(public - EXERCISED)}")
print(f"\nhelper functions exercised: {len(EXERCISED)} of {len(public)} in mibig.py")

if DRIFT:
    print(f"\nDRIFT — upstream moved, which is not a failure ({len(DRIFT)} lines):")
    for d in DRIFT[:40]:
        print("  -", d)
    if len(DRIFT) > 40:
        print(f"  ... and {len(DRIFT) - 40} more")
if FAIL:
    print(f"\nFAILED ({len(FAIL)}):")
    for f in FAIL[:40]:
        print("  -", f)
    if len(FAIL) > 40:
        print(f"  ... and {len(FAIL) - 40} more")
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
- **every public function in `mibig.py` was exercised.** 21 of 21. A check that passes while
  the helper is broken is measuring a copy, which is what this assertion exists to prevent;
- every `BGC\d{7}.json` member of the archive is in the index, so nothing was dropped. Any
  *other* member is printed, not refused — an added `LICENSE.txt` is not a failure;
- **`entry()` refuses a well-formed record of the wrong accession**, an empty accession, `{}`
  and a list, each written to a spare file and fed to it. The guard is tested, not restated:
  asserting `rec["accession"] == acc` on records that already came through the guard can
  never fire. `taxonomy.ncbiTaxId` is a positive integer, with `bool` excluded because it
  is an `int`;
- **`coordinates()` returns the right answer for every one of the 3,258 loci**, checked
  against that locus's own `from` and `to`: `0-0` is the whole-record label, a missing
  `location` and absent bounds each have their own sentence, and anything else is `from-to`;
- **`locus_accessions()` returns exactly the non-empty comma-separated pieces of the field**,
  trimmed, with no comma or padding left in any of them, for every locus;
- **`/api/v1/stats` is measured against `/api/v1/repository`, not against itself.** Its total
  must be at least the number of rows the live index serves — `>=`, because an `embargoed`
  entry is one the schema permits and upstream would plausibly count without listing — and
  the status counts must sum to that total exactly, unless `counts` carries a key this page
  does not name, in which case the sum relaxes to `<=` because a new status is upstream's to
  add. `sum(...) <= total` on its own is satisfied by an inflated total and by a reply whose
  every figure is zero, and an all-zero reply is not a passing state;
- the nine genomic keys in `REQUIRED` are present on every entry; a missing one is reported
  by name rather than surfacing as a `KeyError` from a later line, the leak loop included;
- every entry carries at least one locus, asserted per entry rather than as a pooled total —
  a floor over 3,234 entries stays satisfied when one of them loses its loci;
- the live index covers at least 90% of the release's accessions. Full subset coverage is
  *not* asserted: a pinned release is historical and the index is current, so an entry the
  index has delisted is drift in one direction and curation lag is drift in the other. Both
  directions are named per accession, not one of them capped at twenty and the other counted;
- the per-entry route resolves `BGC0000001` and returns that accession's record with no
  chemical field in it. **That the record's own `version` equals the directory it was served
  from is enforced inside `entry_live()`**, which raises otherwise, so it is not restated
  here — a restatement of a guard the value already passed cannot fail. The independent
  figure is the version the live index publishes for the same accession, reported as drift;
- an organism and an INSDC record MIBiG does not hold come back as `[]`; and **each hit's
  label matches the version the record actually stores, with the stored accession and status
  read back out of that record rather than out of the hit** — so a hit for a version MIBiG
  does hold reads `version as asked` and passes, rather than being required to say it was not
  found, while a helper that rewrites a stored version and labels its own rewrite fails;
- **`verify_stream()` refuses a cut `tarfile` tolerates.** The tolerated cut is measured, then
  the archive is cut one byte at a time until the checksum refuses it, and the refusal must
  land **inside** `tarfile`'s own window, not one byte past it: a refusal at the same byte as
  `tarfile`'s makes the check no stronger than `tarfile`, which a verifier that merely
  enumerated tar members satisfied. A bit flipped in the middle of the compressed data must be
  refused too, where the archive is large enough for its midpoint to be past any container
  header — a bit flipped in a gzip member's stored filename leaves the decompressed bytes
  identical, so refusing that copy would be the wrong failure. Both are asserted only where
  the container records an integrity check over its decompressed bytes, and **which containers
  do is read out of the archive's own header** rather than out of `verify_stream()`'s
  sentence: a plain tar carries none, a Zstandard frame carries one only with the
  content-checksum bit set, and an xz stream carries one unless its check ID is `CHECK_NONE`.
  Gating on the sentence let a verifier that answered "no checksum verified" for a gzip
  archive skip both of these and report drift instead;
- **`retirement()`'s three fields are compared against the record, per entry.** Both of its
  drift counters used to read its own return value, so a `retirement()` that answered
  `("active", [], [])` for every record left both at zero and passed;
- **the release directory inside the archive is found, not assumed to be its only entry.** A
  root-level `LICENSE.txt` beside it is ordinary, and requiring a single entry read that
  valid release back as holding no records;
- a miss raises `KeyError` naming the release and never `MibigError`;
- the resolved version never goes backwards — old releases are retained, so the floor holds;
- `bgc0000001` and `BGC000001` are misses. Structural: `load()` indexes `BGC\d{7}\.json`;
- a release candidate or side bundle is never selected. Structural too: the version group is
  `\d+\.\d+` followed immediately by `.tar.`, which no candidate filename satisfies at any
  extension.

*Observed on 2026-12-21, release 5.0* — every line below is printed with the figure measured
now beside the figure measured then, and a mismatch is reported under `DRIFT` and **does not
fail the run**. Upstream issuing `BGC0000015`, adding a citation to `BGC0000001`, filling an
empty `references` list, retiring an entry without a reason, delisting one from the live
index, listing one the release does not hold, shipping a `LICENSE.txt` beside the release
directory or changing container are all ordinary things for it to do.

```
newest final JSON release: 5.0
final releases on the host: ['1.0 (gz)', '1.1 (gz)', '1.2 (gz)', '1.3 (gz)', '1.4 (gz)', '2.0 (gz)', '3.0 (gz)', '3.1 (gz)', '4.0 (gz)', '5.0 (gz)']
  mibig_json_5.0.tar.gz: 1136536 bytes, container gzip, sha256 8f68b0b179e7b1d0
  gzip stream verified to its end, 11499520 bytes
  the archive's own records are under mibig_json_5.0
bytes: 1136536  first 6: 1f8b08000000  container: gzip  sha256 8f68b0b179e7b1d0
  gzip stream verified to its end, 11499520 bytes
  host validators: {'etag': '"6b27cc53-115798"', 'last_modified': 'Sun, 20 Dec 2026 12:38:43 GMT', 'length': '1136536'}
  members: 3234 | non-record members: none
leak test: 0 of 3234 records leaked a chemical field through any helper; 3234 of them carry a chemical key to remove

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
  accessions in the widest such field: 13
  distinct values in the split locus accession column: 2951
    of those that are nucleotide accessions: 2906
    distinct nucleotide accessions once versions are folded: 2886
  locus accessions that are free text: 3
  locus accessions naming MIBiG itself: 9
    of those on active entries: 5
  locus accessions with an assembly prefix: 33
    of those on active entries: 10
  INSDC stems recorded at more than one version string: 20
    of those at two non-empty versions: 2
  entries recording no method at all: 1807
  entries citing nothing in either field evidence() reads: 51
    of those asserting a locus method: 21
    of those citing references elsewhere in the record: 9
      and asserting a locus method as well: 3
    of those citing references only inside `compounds`: 34
    of those citing nothing anywhere in the record: 8
  retired entries recording no reason: 0
  retirement reasons on an entry that is not retired: 0
  entries carrying a structure outside `compounds`: 685
  structure fields outside `compounds`: 3504
        3285  biosynthesis.modules[].a_domain.substrates[].structure
         159  biosynthesis.paths[].products[].structure
          36  genes.annotations[].domains[].substrates[].structure
          23  biosynthesis.modules[].integrated_monomers[].structure
           1  biosynthesis.modules[].at_domain.substrates[].structure
  entries carrying any chemical key outside `compounds`: 721
         685  entries with `structure` outside `compounds`
         107  entries with `products` outside `compounds`
  clusters on AM420293: 5
  entries whose class tuple differs from the index case-sensitively: 1386
  entries differing from the index once class names are case-folded: 0
  accessions the live index holds and the release does not: 0
  accessions the release holds and the live index does not: 0
  BGC0000015 issued: False
  BGC0000001 entry version: 6
  tarfile r:* alone opens this archive 57 bytes short, with all 3234 members; the stream check refuses it 1 byte short

helper functions exercised: 21 of 21 in mibig.py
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
