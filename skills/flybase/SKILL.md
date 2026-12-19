---
name: flybase
description: Look up Drosophila genes, alleles, phenotypes and genetic interactions in FlyBase (CC BY 4.0, no key) from the md5-pinned FB2026_04 release files — current and secondary FBgn ids resolved through FlyBase's own tables, never by symbol, listed splits refused, every allele joined to its gene by id, and suppressor or enhancer direction kept
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.1.0
tags: [public-data, model-organisms, drosophila, phenotypes, genetic-interactions]
covers: [flybase, drosophila, drosophila melanogaster, fruit fly, fly genetics, fbgn, fbal, allele, alleles, phenotype, genotype phenotype, genetic interaction, suppressor, enhancer, secondary id, gene id history, merged gene, split gene, deficiency, rnai line, gal4, flybase controlled vocabulary, fly anatomy, model organism]
papers: [PMID:42932930, PMID:38301657]
access: [open]
datasets: [https://s3ftp.flybase.org/releases/FB2026_04/precomputed_files/synonyms/fb_synonym_fb_2026_04.tsv.gz, https://s3ftp.flybase.org/releases/FB2026_04/precomputed_files/genes/fbgn_annotation_ID_fb_2026_04.tsv.gz, https://s3ftp.flybase.org/releases/FB2026_04/precomputed_files/alleles/fbal_to_fbgn_fb_2026_04.tsv.gz, https://s3ftp.flybase.org/releases/FB2026_04/precomputed_files/alleles/genotype_phenotype_data_fb_2026_04.tsv.gz, https://s3ftp.flybase.org/releases/FB2026_04/precomputed_files/genes/gene_genetic_interactions_fb_2026_04.tsv.gz, https://s3ftp.flybase.org/releases/FB2026_04/precomputed_files/md5sum.txt]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: FlyBase release FB2026_04 precomputed files (generated 2026-11-21 to 2026-11-25, every md5 matching the release's own md5sum.txt) from s3ftp.flybase.org / 44 guard mutations, all caught / Python 3.14.6 standard library / macOS 27.2.1
  executed: 8
  unverified: 0
---

# FlyBase — Drosophila genes, alleles, phenotypes and genetic interactions

FlyBase is the database of *Drosophila* genetics and genomics. Its curators read the fly
literature and record every gene, every allele, the phenotypes of the genotypes those alleles
were studied in, and which mutations suppress or enhance which. FlyBase publishes all of it as
tab-separated files with each quarterly release. This skill reads five of those files from
release **FB2026_04**, pinned by size and md5, and joins them on FlyBase identifiers. The data
is **CC BY 4.0**, commercial use included. No account or key.

What FlyBase's own files add next to the registry's neighbours:

- **`alliance-genome`** carries a harmonised subset of FlyBase: genes, orthology, disease
  models and phenotype annotations in the Alliance's common model. It does not carry FlyBase's
  allele-level genotype–phenotype table, the gene-level genetic interaction table, or the FBgn
  id history. Use `alliance-genome` for fly–human orthologs; use this skill for what a fly
  allele does and what modifies it.
- **`bgee`** reports where a fly gene is expressed in wild-type animals. This skill reports
  what happens when the gene is mutated.
- **`impc`** is the mouse counterpart for phenotypes; **`ncbi-gene`** carries the fly genes'
  NCBI records and cross-references.

## Terms of use

FlyBase's About page, checked 2026-12-15: "All annotations and data produced by FlyBase that
are accessible from flybase.org are distributed under a Creative Commons Attribution 4.0
International License (CC BY 4.0). Different licensing and copyright terms may apply for data
provided by these resources that are not distributed by FlyBase." The five files used here are
FlyBase's own curated reports. Cite FlyBase (Marygold et al. 2026, *Genetics*, PMID 42932930)
and the release, FB2026_04.

The same page names `https://s3ftp.flybase.org` as the reference copy of FlyBase. The older
host `ftp.flybase.net` failed its TLS handshake from both curl and Python on 2026-12-15, so the
helper uses the S3 host only.

FlyBase is transitioning into the Alliance of Genome Resources (Marygold et al. 2026).

## What a pinned release guarantees

An earlier version of this page said release files never change, so a pinned release keeps
working whatever happens to the live site. **That was wrong, and it broke.** What happened,
measured on 2026-12-18:

- This skill pinned five files from **FB2026_03**. From 2026-12-16 the registry's nightly
  dataset check reported `alleles/fbal_to_fbgn_fb_2026_03.tsv.gz` as dead on every run, and a
  direct request on 2026-12-18 returned **HTTP 404**. The file left a release directory that
  still exists and still serves the other four.
- The removed file is one that **FB2026_03's own `md5sum.txt` never listed**. The previous
  version of this page noticed that omission and worked around it by measuring the file's md5
  itself. It is *a* property that distinguishes the file that went from the four that stayed.
  It is not evidence that the file was outside the release, and it did not predict the
  deletion: at least one other FB2026_03 file has the same property and is still served (see
  the counter-example below). FlyBase has published no statement of why.
- Every other release checked on 2026-12-18 — FB2025_01, FB2025_05, FB2026_01, FB2026_02 and
  FB2026_04 — lists `fbal_to_fbgn` in its `md5sum.txt`, and in FB2026_04 the file is present
  with the manifest's md5. FB2026_03 is the only one of the six whose manifest omits it.
- On 2026-12-18 the server listed **128 release directories**, back to FB2006_01. That is
  availability at one inspection, not a retention policy: no whole release was seen to go, but
  nothing here establishes that none will.

So the honest rule is narrower than "release files never change". It is also narrower than the
first draft of this section claimed, because an unmanifested file is not reliably a doomed one:

> **Of the files this skill pins, the ones the release's own `md5sum.txt` lists have been
> stable, and the one file that went was absent from that manifest. Being absent from the
> manifest is a warning sign, not a prediction: `genes/fbgn_annotation_ID.tsv.gz` is absent
> from the `md5sum.txt` of all six releases checked and is served by all six, returning HTTP
> 200 and 239,903 bytes of the real FB2026_03 table from FB2026_03 on 2026-12-18.**

So "listed in `md5sum.txt`" is the pin-worthiness test this page now applies, and the
justification for it is narrow: it is the one property that separated the file that went from
the four that stayed. One deletion is one data point.

What this page now guarantees:

- **All five pins are corroborated by FlyBase.** Every md5 below is the one FB2026_04's
  `md5sum.txt` publishes, not a number this page measured on its own. `## Try it` re-checks
  that against the live manifest on every run, and the same check fails when a pinned file is
  absent from the manifest. Note what that buys and what it does not: it makes the pins
  checkable against FlyBase rather than against this page's own measurement, and it would have
  fired on the FB2026_03 pin **before** the file went. It is not a predictor of deletion, and
  nothing here is — a property shared by one removed file and at least one surviving file
  forecasts nothing.
- **A vanished file is an error, never an empty result.** A 404 on a pinned file raises
  `ReleaseFileGone`; `manifest()` raises rather than returning `{}`; `resolve()` raises
  `Unresolved` rather than returning `None`.

What it cannot guarantee:

- **That FB2026_04 will still be served.** One deletion has been observed, of an unmanifested
  file. Six manifests is not a policy, and FlyBase has published no retention commitment this
  page can cite. If a manifested file is removed too, the pins fail loudly and
  `## Moving to a new release` is the way forward.
- **That the counts below hold in another release.** They are measurements of FB2026_04 and
  several of them moved from FB2026_03. Re-pinning to a new release changes them.

**A fixed `current/` URL per file is not a way out, but not because no such URL exists.**
`https://s3ftp.flybase.org/releases/current/` resolves, and the filenames inside carry the
release number. Unversioned aliases exist for *some* files and not others, measured
2026-12-18 under `releases/current/precomputed_files/`:

| Unversioned spelling | Status |
|---|---|
| `genes/fbgn_annotation_ID.tsv.gz` | **200** — serves the FB2026_04 bytes, etag `9a185a3a…`, matching this page's pin |
| `synonyms/fb_synonym.tsv.gz` | 404 |
| `alleles/fbal_to_fbgn.tsv.gz` | 404 |
| `alleles/genotype_phenotype_data.tsv.gz` | 404 |
| `genes/gene_genetic_interactions.tsv.gz` | 404 |
| the `_current` spelling of all five, e.g. `alleles/fbal_to_fbgn_current.tsv.gz` | 404 for all five |

The `_current` row deserves care, because two things are true at once: FlyBase's Downloads
Overview **documents** the `_current` convention and gives `fbal_to_fbgn_current.tsv.gz` as its
example, and that file is **not served** — it returned 404 on 2026-12-18, as did the `_current`
spelling of all five. Documented is not the same as live, which is the whole lesson of this
page, so do not go looking for it on the strength of the documentation.

So one of the five pinned files does have a working fixed URL and the other four do not, and
the one that does is in none of the **six** manifests checked here — FB2025_01, FB2025_05,
FB2026_01, FB2026_02, FB2026_03 and FB2026_04, out of 128 releases on the server, so this is
not a statement about all of them. Routing through that alias would give up the manifest
corroboration this page rests on, and an alias set that covers one file in five is not
something to build on, which is why discovery goes through the manifest instead.

One fixed URL is both reliable and corroborating:
`https://s3ftp.flybase.org/releases/current/precomputed_files/md5sum.txt`, which on 2026-12-18
was byte-identical to FB2026_04's manifest and names the release inside its own paths. That is
how `current_release()` discovers the release without scraping a directory listing.

Note also that `current/` and a release path serve the same bytes under *different*
`Content-Type` headers — `application/gzip` under `current/`, `text/tab-separated-values` under
`FB2026_04/`, both observed 2026-12-18. `remote_size()` accepts either and refuses anything
else, because a FlyBase error page is `text/html` and its length is not a file size.

The release move is **not automatic**, and that is deliberate. Silently switching release would
change every count on this page without telling the reader which release produced their numbers,
which is the failure this skill's whole design is built to refuse.

## The data model

| Prefix | What it identifies | Example |
|---|---|---|
| `FBgn` | a gene (fly, or a foreign gene used in flies, such as `Scer\GAL4`) | `FBgn0003975` vg |
| `FBal` | an allele: a mutation, insertion, RNAi line or transgene of a gene | `FBal0117621` a[7] |
| `FBab` | an aberration, such as a deficiency `Df(...)` | `FBab0029358` Df(2R)a[EX1] |
| `FBti`, `FBba`, `FBtp` | an insertion, a balancer, a transgenic construct | |
| `FBrf` | a reference | `FBrf0127089` |

**Gene ids change.** When curators merge two genes, the retired FBgn becomes a *secondary* id of
the surviving gene. When they split one, the old id becomes a secondary id of two or more genes.
Papers and older datasets quote retired ids, so resolve every FBgn before joining:

- a **current** FBgn is one listed in the synonym table of this release (40,966 genes from all
  organisms in FB2026_04);
- a **secondary** FBgn maps to its current gene(s) through `fbgn_annotation_ID`, which records
  13,892 secondary ids in FB2026_04. **788 of them map to more than one current gene**. Those
  are splits the table lists, and the helper raises `Ambiguous` rather than pick one;
- that table covers **annotated *D. melanogaster* genes only**, the ones with a CG or CR
  annotation id. A retired id of an unannotated gene is not in any release file, and the
  helper reports it as `Unresolved`, never as "no data";
- so `Ambiguous` catches only the splits the table records. If a gene was split and only one
  of the resulting genes is annotated, the table lists one successor, and the helper returns
  it as an ordinary resolution with `via_secondary: True`. For any id that came through a
  secondary mapping, and for every `Unresolved` id, FlyBase's web ID Validator
  (https://flybase.org/convert/id) gives the full history.

Never match on symbols. Symbols change, are reused across species (`Hsap\PTPRA` is the human
gene in FlyBase), and an allele symbol such as `a[7]` contains its gene's symbol only by
convention.

**Alleles to genes.** `fbal_to_fbgn` assigns every allele to one gene (309,834 alleles in
FB2026_04, none assigned to two genes). All 93,098 alleles that appear in the phenotype table
are in it. A UAS–RNAi line such as `Kyat[GD12085]` belongs to the gene it targets. A GAL4 driver
such as `Scer\GAL4[NP577]` belongs to the yeast gene `Scer\GAL4`, not to the fly gene near its
insertion. FB2026_04's `md5sum.txt` lists this file, so its md5 below is FlyBase's own; in
FB2026_03 it was not listed, and that is the file that was later removed.

**Phenotypes are recorded per genotype.** A row of `genotype_phenotype_data` names a whole
genotype: components separated by spaces, homologous chromosomes by `/`, and `+` for a
wild-type homolog. For example, `Df(2R)a[EX1]/a[7]` is a deficiency over an allele.
`phenotypes()` returns every row whose genotype contains an allele of the gene and lists which
alleles matched; the other components stay in the row. A genotype in which the gene is removed
only by a deficiency (`FBab`) is not matched, because a deficiency is not an allele of a gene.

Each row's `term` is one of:

- `FBcv`, a phenotypic class such as `lethal` or `female sterile`;
- `FBbt`, the anatomical part affected, such as `wing`;
- `GO`, a biological process;
- `SO`, a sequence feature.

Qualifiers are pairs of a name and an `FBcv`, `FBdv` (developmental stage) or `GO` id, such as
`("adult stage", "FBdv:00005369")`. A reference of `unattributed` is FlyBase's own value
(15,038 of the 401,871 phenotype rows in FB2026_04), not a parsing gap.

**Genetic interactions are directional.** In `gene_genetic_interactions`, FlyBase's
documentation says `suppressible` "indicates that phenotypes caused by mutation of the gene(s)
listed in the starting genotype … are suppressed by mutation of the gene(s) listed in the
interacting genotype", and `enhanceable` the same with "enhanced". The helper returns the
starting and interacting genes as lists and the queried gene's `role`, so the direction is
never lost. One row is one reference: the same interaction reported twice appears twice.
FB2026_04 carries 21,585 interaction rows.

## Set up the helper

Standard library only. It downloads each file into `flybase_FB2026_04/`:

1. It writes the download to a temporary file and checks its size and md5 against the pins.
2. Only then does it move the file into place, with a `.json` sidecar recording the URL, size,
   md5 and sha256.
3. A cached copy whose md5 no longer matches is downloaded again.

As each file is read, the helper checks its exact column header, its exact release-stamp line
(the `Using datasource` or `Generated from` line naming FB2026_04), the field count of every
non-empty line, and, for the two files that end with a `## Finished` footer, that exact footer
as the last line. A changed format or a cut file stops with `FlyBaseError` instead of returning
fewer rows. The sidecar is rewritten from the verified file whenever it is missing, unreadable
or disagrees.

`manifest()`, `current_release()` and `remote_size()` read FlyBase's own `md5sum.txt` and
headers. They are what `## Try it` uses to confirm the pins are still the manifest's, and what
`## Moving to a new release` uses to build the next release's pins. Each refuses rather than
returning a plausible wrong answer: `manifest()` raises on an unreadable, empty or
conflicting-checksum manifest instead of returning a dict that is quietly missing or quietly
reordered, and `remote_size()` refuses a reply that is not one of the two `Content-Type`
spellings FlyBase serves these files as, because an error page returned with HTTP 200 would
otherwise report its own length as the file's size.

```bash
cat > flybase.py <<'PYEOF'
"""FlyBase release FB2026_04: pinned precomputed files, verified, parsed, joined on FBgn."""
import gzip, hashlib, http.client, json, os, re, tempfile, urllib.error, urllib.request

RELEASE = "FB2026_04"
BASE = "https://s3ftp.flybase.org/releases/FB2026_04/precomputed_files/"
CURRENT_MANIFEST = "https://s3ftp.flybase.org/releases/current/precomputed_files/md5sum.txt"
UA = {"User-Agent": "heurekaskills-flybase/1.1"}
# name: (path under BASE, bytes, md5, exact column-header line, fields per row,
#        exact release-stamp line, exact last line or None if the file has no footer)
# Sizes measured 2026-12-18; every md5 is the one FB2026_04's own md5sum.txt publishes.
DS = "## Using datasource: dbi:Pg:dbname=fb_2026_04_reporting;host=flysql25;port=5432"
FILES = {
    "synonyms": ("synonyms/fb_synonym_fb_2026_04.tsv.gz", 12313417, "f5e68aa7404f1265fbedf1891aa09ee5",
        "##primary_FBid\torganism_abbreviation\tcurrent_symbol\tcurrent_fullname\tfullname_synonym(s)\tsymbol_synonym(s)", 6,
        DS + "...", None),
    "annotation_ids": ("genes/fbgn_annotation_ID_fb_2026_04.tsv.gz", 239983, "9a185a3a060bf8fbf5e05408f13b195d",
        "##gene_symbol\torganism_abbreviation\tprimary_FBgn#\tsecondary_FBgn#(s)\tannotation_ID\tsecondary_annotation_ID(s)", 6,
        DS + "...", None),
    "allele_genes": ("alleles/fbal_to_fbgn_fb_2026_04.tsv.gz", 3842387, "05a66e17f2f2ec064ffba2ec0f6ac02d",
        "#\tAlleleID\tAlleleSymbol\tGeneID\tGeneSymbol", 4, "# Generated from FlyBase release FB2026_04", None),
    "phenotypes": ("alleles/genotype_phenotype_data_fb_2026_04.tsv.gz", 4307265, "f019188399b88739a41b86e9f295ef29",
        "#genotype_symbols\tgenotype_FBids\tphenotype_name\tphenotype_id\tqualifier_names\tqualifier_ids\treference", 7,
        "## Using datasource: fb_2026_04_reporting", "## Finished FlyBase genotype-phenotype report."),
    "interactions": ("genes/gene_genetic_interactions_fb_2026_04.tsv.gz", 331306, "f5646c1a37243f78068c3173d82b112f",
        "##Starting_gene(s)_symbol\tStarting_gene(s)_FBgn\tInteracting_gene(s)_symbol\tInteracting_gene(s)_FBgn"
        "\tInteraction_type\tPublication_FBrf", 6,
        DS, "## Finished derive_gene_genetic_interaction: Sat Nov 21 01:13:12 2026"),
}
FBGN, FBAL, FBRF = re.compile(r"FBgn\d{7}"), re.compile(r"FBal\d{7}"), re.compile(r"FBrf\d{7}")
COMPONENT = re.compile(r"FB(al|ab|ti|ba|tp)\d{7}")      # allele, aberration, insertion, balancer, construct
TERM = re.compile(r"(FBcv|FBbt|GO|SO):\d+")          # phenotypic class, anatomy, GO process, SO
QUALIFIER = re.compile(r"(FBcv|FBdv|GO):\d+")          # phenotypic class, developmental stage, GO
MD5SUM_LINE = re.compile(r"^([0-9a-f]{32})  (\S+)$")
RELEASE_IN_NAME = re.compile(r"fb_(\d{4}_\d{2})\.tsv\.gz$")
DIGITS = re.compile(r"[0-9]+")
MAX_LENGTH = (1 << 63) - 1                # a Content-Length past this is not a length
MAX_DIGITS = len(str(MAX_LENGTH))         # 19; keeps int() well inside its 4300-digit limit
# Content-Type seen on the pinned files, 2026-12-18: text/tab-separated-values under a
# release path, application/gzip under current/. A FlyBase 404 body is text/html.
FILE_TYPES = frozenset({"text/tab-separated-values", "application/gzip"})
DEST = "flybase_FB2026_04"


class FlyBaseError(Exception):
    """A download, checksum or file-format failure. Never means 'no data'."""


class ReleaseFileGone(FlyBaseError):
    """The pinned release stopped serving a file. Never means 'no data'; see 'Moving to a new release'."""


class Unresolved(FlyBaseError):
    """Not a current FBgn in FB2026_04 and not a recorded secondary FBgn of an annotated gene."""


class Ambiguous(FlyBaseError):
    """A secondary FBgn that FlyBase records against more than one current gene (a split)."""

    def __init__(self, fbgn, current):
        super().__init__(f"{fbgn} is a secondary id of {len(current)} current genes: {', '.join(current)}")
        self.current = current


def _get(url):
    """Fetch a small text file, raising FlyBaseError for every failure including 404."""
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
            if r.status != 200:
                raise FlyBaseError(f"{url}: HTTP {r.status}")
            return r.read().decode("utf-8")
    except (urllib.error.URLError, http.client.HTTPException, OSError, UnicodeError) as e:
        raise FlyBaseError(f"{url}: {e}") from e


def manifest(release=RELEASE):
    """{path: md5} from a release's own md5sum.txt. Raises rather than returning {}."""
    url = f"https://s3ftp.flybase.org/releases/{release}/precomputed_files/md5sum.txt"
    out = {}
    for line in _get(url).splitlines():
        if not line:
            continue
        m = MD5SUM_LINE.match(line)
        if not m:
            raise FlyBaseError(f"{url}: unparsable line {line!r}")
        if out.get(m.group(2), m.group(1)) != m.group(1):   # else the pins depend on line order
            raise FlyBaseError(f"{url}: {m.group(2)} is listed twice with different checksums")
        out[m.group(2)] = m.group(1)
    if not out:
        raise FlyBaseError(f"{url}: no entries")
    return out


def current_release():
    """The release FlyBase serves as `current`, read from the release number in its own manifest."""
    found = {m.group(1) for p in manifest("current") if (m := RELEASE_IN_NAME.search(p))}
    if len(found) != 1:
        raise FlyBaseError(f"current manifest names {len(found)} releases: {sorted(found)}")
    return "FB" + found.pop()


def remote_size(rel, release=RELEASE):
    """Content-Length of a release file, for building a new release's pins without downloading.

    Advisory: the md5 is the binding check. This refuses an error page served with HTTP 200,
    which would otherwise report its own length as the file's size, and refuses a
    Content-Length that is not one. str.isdigit() is True for '\u00b2', and Python refuses
    int() on more than 4300 digits, so the match is ASCII-only and the SIGNIFICANT digits are
    capped -- leading zeros are legal in a Content-Length and say nothing about its size."""
    url = f"https://s3ftp.flybase.org/releases/{release}/precomputed_files/{rel}"
    try:
        with urllib.request.urlopen(
                urllib.request.Request(url, headers=UA, method="HEAD"), timeout=120) as r:
            n, ctype = (r.headers.get("Content-Length") or "").strip(), r.headers.get("Content-Type") or ""
            digits = n.lstrip("0") or "0"             # 00000000000000000123 is 123 bytes
            if r.status != 200 or not DIGITS.fullmatch(n) or len(digits) > MAX_DIGITS:
                raise FlyBaseError(f"{url}: HTTP {r.status}, Content-Length {n[:40]!r}")
            if int(digits) > MAX_LENGTH:              # only reachable once int() is known safe
                raise FlyBaseError(f"{url}: Content-Length {digits} is past {MAX_LENGTH}, not a length")
            if ctype.split(";")[0].strip().lower() not in FILE_TYPES:
                raise FlyBaseError(
                    f"{url}: Content-Type {ctype!r}. A release file is served as one of "
                    f"{sorted(FILE_TYPES)}; anything else is a page, whose length is not a file size. "
                    f"If FlyBase changed the type, check the URL by hand before widening FILE_TYPES.")
            return int(digits)
    except (urllib.error.URLError, http.client.HTTPException, OSError, UnicodeError) as e:
        raise FlyBaseError(f"{url}: {e}") from e      # UnicodeError: a non-ASCII path, raised in urllib


def _digest_handle(f):
    md5, sha, n = hashlib.md5(), hashlib.sha256(), 0
    for block in iter(lambda: f.read(1 << 20), b""):
        md5.update(block); sha.update(block); n += len(block)
    return n, md5.hexdigest(), sha.hexdigest()


def _digest(path):
    with open(path, "rb") as f:
        return _digest_handle(f)


def _sidecar(path, url, n, md5, sha):
    """Write the sidecar from verified values unless it already says exactly that."""
    want = {"url": url, "release": RELEASE, "bytes": n, "md5": md5, "sha256": sha}
    try:
        with open(path + ".json") as f:
            if json.load(f) == want:
                return
    except (OSError, ValueError):
        pass                                          # missing or unreadable: rewrite it
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", suffix=".json.part")
    with os.fdopen(fd, "w") as f:
        json.dump(want, f, indent=1)
    os.replace(tmp, path + ".json")


def fetch(name, dest=DEST):
    """Return the local path of a pinned file, downloading and verifying it if needed."""
    rel, size, md5 = FILES[name][:3]
    url, path = BASE + rel, os.path.join(dest, os.path.basename(rel))
    os.makedirs(dest, exist_ok=True)
    if os.path.exists(path):
        n, got_md5, sha = _digest(path)
        if (n, got_md5) == (size, md5):              # a bad cached copy falls through and is replaced
            _sidecar(path, url, n, got_md5, sha)
            return path
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                    length = r.headers.get("Content-Length")
                    if r.status != 200 or length != str(size):     # a 206 or 304 is not the file
                        raise FlyBaseError(f"{url}: HTTP {r.status}, Content-Length {length}, pinned {size}")
                    got = 0
                    while got <= size:
                        block = r.read(min(1 << 20, size + 1 - got))
                        if not block:
                            break
                        got += len(block); out.write(block)
            except urllib.error.HTTPError as e:
                if e.code == 404:                    # the file left a release that still exists
                    raise ReleaseFileGone(
                        f"{url}: HTTP 404. {RELEASE} no longer serves this file. This is an error, not an "
                        f"empty result: call current_release() and re-pin, see 'Moving to a new release'.") from e
                raise FlyBaseError(f"{url}: {e}") from e
            except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
                raise FlyBaseError(f"{url}: {e}") from e
        n, got_md5, sha = _digest(tmp)
        if (n, got_md5) != (size, md5):
            raise FlyBaseError(f"{url}: {n} bytes, md5 {got_md5}; pinned {size} bytes, md5 {md5}")
        os.replace(tmp, path)
        _sidecar(path, url, n, got_md5, sha)
        return path
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def rows(name, dest=DEST):
    """Yield the data rows of a pinned file as lists of fields, checking its header, stamp and footer."""
    rel, size, md5, header, ncols, stamp, footer = FILES[name]
    path, comments, started, last = fetch(name, dest), [], False, None
    try:
        # verify and parse the same open handle, so the bytes parsed are the bytes checked
        with open(path, "rb") as raw, gzip.open(raw, "rt", encoding="utf-8", newline="\n") as f:
            if _digest_handle(raw)[:2] != (size, md5):
                raise FlyBaseError(f"{rel}: the cached file changed after it was verified")
            raw.seek(0)
            for i, line in enumerate(f, 1):
                line = line.rstrip("\n")
                if line == "":
                    continue
                if last is not None and last == footer:
                    raise FlyBaseError(f"{rel}:{i}: content after the footer")
                last = line
                if line.startswith("#"):
                    if started and line != footer:
                        raise FlyBaseError(f"{rel}:{i}: comment line inside the data")
                    if not started:
                        comments.append(line)
                    continue
                if not started:
                    if not comments or comments[-1] != header:
                        raise FlyBaseError(f"{rel}: column header is not the pinned one")
                    if stamp not in comments:
                        raise FlyBaseError(f"{rel}: release stamp is not {stamp!r}")
                    started = True
                fields = line.split("\t")
                if len(fields) != ncols:
                    raise FlyBaseError(f"{rel}:{i}: {len(fields)} fields, expected {ncols}")
                yield fields
    except (OSError, EOFError, UnicodeDecodeError) as e:
        raise FlyBaseError(f"{rel}: {e}") from e
    if not started:
        raise FlyBaseError(f"{rel}: no data rows")
    if footer is not None and last != footer:
        raise FlyBaseError(f"{rel}: the file does not end with its footer {footer!r}")


_tables = {}


def tables(dest=DEST):
    """Genes, secondary-id map and allele-to-gene map, built once from the pinned files."""
    if dest in _tables:
        return _tables[dest]
    genes = {}
    for fbid, org, symbol, fullname, _, _ in rows("synonyms", dest):
        if fbid.startswith("FBgn"):
            if not FBGN.fullmatch(fbid) or fbid in genes:
                raise FlyBaseError(f"synonyms: bad or repeated gene id {fbid!r}")
            genes[fbid] = {"fbgn": fbid, "organism": org, "symbol": symbol, "fullname": fullname}
    secondary = {}
    for _, _, current, older, _, _ in rows("annotation_ids", dest):
        if current not in genes:
            raise FlyBaseError(f"annotation_ids: {current} is not a current gene in the synonym table")
        for old in filter(None, older.split(",")):
            if not FBGN.fullmatch(old) or old in genes:
                raise FlyBaseError(f"annotation_ids: secondary id {old!r} is malformed or current")
            secondary.setdefault(old, set()).add(current)
    allele_gene = {}
    for fbal, allele_symbol, fbgn, _ in rows("allele_genes", dest):
        if not FBAL.fullmatch(fbal) or fbgn not in genes or fbal in allele_gene:
            raise FlyBaseError(f"allele_genes: bad, unknown-gene or repeated row {fbal} {fbgn}")
        allele_gene[fbal] = (fbgn, allele_symbol)
    _tables[dest] = (genes, secondary, allele_gene)
    return _tables[dest]


def resolve(fbgn, dest=DEST):
    """Current FBgn id(s) for an FBgn id: itself if current, the gene(s) it was merged into if secondary."""
    if not isinstance(fbgn, str) or not FBGN.fullmatch(fbgn):
        raise ValueError(f"not an FBgn id: {fbgn!r}")
    genes, secondary, _ = tables(dest)
    if fbgn in genes:
        return (fbgn,)
    if fbgn in secondary:
        return tuple(sorted(secondary[fbgn]))
    raise Unresolved(f"{fbgn}: not current in {RELEASE} and not a recorded secondary id of an annotated gene")


def gene(fbgn, dest=DEST):
    """The current gene record for an FBgn id. A secondary id the table lists against more than one
    current gene raises Ambiguous; a split whose other successors are not annotated is not visible."""
    current = resolve(fbgn, dest)
    if len(current) > 1:
        raise Ambiguous(fbgn, current)
    return dict(tables(dest)[0][current[0]], requested=fbgn, via_secondary=current[0] != fbgn)


def alleles(fbgn, dest=DEST):
    """{FBal: allele symbol} for every allele FlyBase assigns to the gene."""
    g = gene(fbgn, dest)["fbgn"]
    return {a: s for a, (gid, s) in tables(dest)[2].items() if gid == g}


def phenotypes(fbgn, dest=DEST):
    """Phenotype rows for every genotype that contains an allele of the gene."""
    mine, allele_gene, out = alleles(fbgn, dest), tables(dest)[2], []
    for symbols, ids, name, term, qual_names, qual_ids, ref in rows("phenotypes", dest):
        parts, names = re.split(r"[ /]", ids), re.split(r"[ /]", symbols)
        q_names, q_ids = qual_names.split("|"), qual_ids.split("|")
        quals = list(zip(q_names, q_ids)) if qual_names or qual_ids else []
        if (len(parts) != len(names) or len(q_names) != len(q_ids)
                or not all(n and QUALIFIER.fullmatch(q) for n, q in quals)
                or not all(p == "+" or (COMPONENT.fullmatch(p) and (p[:4] != "FBal" or p in allele_gene))
                           for p in parts)
                or not TERM.fullmatch(term) or not (ref == "unattributed" or FBRF.fullmatch(ref))):
            raise FlyBaseError(f"phenotypes: malformed row {ids!r} {term!r} {ref!r}")
        hits = sorted(set(parts) & set(mine))
        if hits:
            out.append({"genotype": symbols, "genotype_ids": ids, "alleles_of_gene": hits,
                        "phenotype": name, "term": term,
                        "qualifiers": quals,
                        "reference": ref})
    return out


def interactions(fbgn, dest=DEST):
    """Gene-level genetic interactions the gene takes part in, with its role kept."""
    g, genes, out = gene(fbgn, dest)["fbgn"], tables(dest)[0], []
    for s_sym, s_ids, i_sym, i_ids, kind, ref in rows("interactions", dest):
        start, other = s_ids.split("|"), i_ids.split("|")
        if (len(start) != len(s_sym.split("|")) or len(other) != len(i_sym.split("|"))
                or any(x not in genes for x in start + other)
                or kind not in ("suppressible", "enhanceable")
                or not (ref == "unattributed" or FBRF.fullmatch(ref))):
            raise FlyBaseError(f"interactions: malformed row {s_ids} {i_ids} {kind} {ref}")
        if g in start or g in other:
            role = "both" if g in start and g in other else "starting" if g in start else "interacting"
            out.append({"role": role, "starting": start,
                        "interacting": other, "type": kind, "reference": ref})
    return out
PYEOF
```

## Get the files

The five files total about 21 MB. How long that takes is a fact about your link, not about this
skill: the same five files took 20 seconds on 2026-12-18 and 68 and 78 seconds on 2026-12-19,
from the same machine.

```python
import json
import flybase as fb

for name in fb.FILES:
    path = fb.fetch(name)
    meta = json.load(open(path + ".json"))
    print(f"{name:15} {meta['bytes']:>9} bytes  md5 {meta['md5']}  {path}")
```

Output, 2026-12-18:

```text
synonyms         12313417 bytes  md5 f5e68aa7404f1265fbedf1891aa09ee5  flybase_FB2026_04/fb_synonym_fb_2026_04.tsv.gz
annotation_ids     239983 bytes  md5 9a185a3a060bf8fbf5e05408f13b195d  flybase_FB2026_04/fbgn_annotation_ID_fb_2026_04.tsv.gz
allele_genes      3842387 bytes  md5 05a66e17f2f2ec064ffba2ec0f6ac02d  flybase_FB2026_04/fbal_to_fbgn_fb_2026_04.tsv.gz
phenotypes        4307265 bytes  md5 f019188399b88739a41b86e9f295ef29  flybase_FB2026_04/genotype_phenotype_data_fb_2026_04.tsv.gz
interactions       331306 bytes  md5 f5646c1a37243f78068c3173d82b112f  flybase_FB2026_04/gene_genetic_interactions_fb_2026_04.tsv.gz
```

Each md5 is the one FB2026_04's `md5sum.txt` publishes for that path, so the pins and FlyBase
agree about these bytes.

## Moving to a new release

Run this when `## Try it` reports that a pinned file is gone or no longer in its release's
manifest, or when you want the newest curation rather than reproducible counts.

**It does not print `FILES` entries, and re-pinning is not a paste.** It prints the first three
fields of each entry — path, size, md5 — with the md5 from the new release's own `md5sum.txt`
and the size from a HEAD request. A `FILES` entry has seven fields, so dropping a printed
triple in whole raises `ValueError: not enough values to unpack (expected 7, got 3)`. Replace
those three fields in each existing entry and take the remaining four from the second list the
block prints, which names every per-release literal the helper holds.

```python
import flybase as fb

tag = lambda r: "fb_" + r[2:]                                # FB2026_04 -> fb_2026_04
cur = fb.current_release()
print(f"pinned {fb.RELEASE}; FlyBase currently serves {cur}")

# Advisory, and deliberately not allowed to stop the migration: the release you are moving
# OFF is the one most likely to have lost a file, and its manifest may be unreadable too.
try:
    pinned_man = fb.manifest(fb.RELEASE)
    stale = [rel for rel, _, md5, *_ in fb.FILES.values() if pinned_man.get(rel) != md5]
    print("pinned files the pinned release's own md5sum.txt no longer vouches for:", stale or "none")
except fb.FlyBaseError as e:
    print(f"the pinned release's own md5sum.txt could not be read — {e}")

man = fb.manifest(cur)
print(f"\nthe FIRST THREE FIELDS of each FILES entry for {cur} — path, size, md5 — with the md5 from"
      f"\nits own md5sum.txt and the size from a HEAD request. A FILES entry has seven fields; keep"
      f"\nthe other four and update the stamp and footer from the list below:")
for name, (rel, *_r) in fb.FILES.items():
    moved = rel.replace(tag(fb.RELEASE), tag(cur))
    if moved not in man:
        print(f'    "{name}": {moved} is NOT LISTED in {cur} md5sum.txt. That is a fact about the '
              f'manifest, not about what is served — request the URL before concluding anything.')
        continue
    print(f'    "{name}": ("{moved}", {fb.remote_size(moved, cur)}, "{man[moved]}"),')

# Enumerated from FILES, not from a hand-written list, so none can be left out. Each names the
# release or a per-release build time; the interactions footer has a timestamp and no release.
print(f"\nevery other per-release literal — take each from the new files:")
for label, value in (("RELEASE", fb.RELEASE), ("BASE", fb.BASE), ("DEST", fb.DEST), ("DS", fb.DS)):
    print(f"    {label} = {value!r}")
for name, (*_r, stamp, footer) in fb.FILES.items():
    print(f"    {name} stamp  = {stamp!r}")
    if footer is not None:
        print(f"    {name} footer = {footer!r}")
```

Output, 2026-12-18 — the pinned release is still the current one, so the printed pins are the
ones already in `FILES`:

```text
pinned FB2026_04; FlyBase currently serves FB2026_04
pinned files the pinned release's own md5sum.txt no longer vouches for: none

the FIRST THREE FIELDS of each FILES entry for FB2026_04 — path, size, md5 — with the md5 from
its own md5sum.txt and the size from a HEAD request. A FILES entry has seven fields; keep
the other four and update the stamp and footer from the list below:
    "synonyms": ("synonyms/fb_synonym_fb_2026_04.tsv.gz", 12313417, "f5e68aa7404f1265fbedf1891aa09ee5"),
    "annotation_ids": ("genes/fbgn_annotation_ID_fb_2026_04.tsv.gz", 239983, "9a185a3a060bf8fbf5e05408f13b195d"),
    "allele_genes": ("alleles/fbal_to_fbgn_fb_2026_04.tsv.gz", 3842387, "05a66e17f2f2ec064ffba2ec0f6ac02d"),
    "phenotypes": ("alleles/genotype_phenotype_data_fb_2026_04.tsv.gz", 4307265, "f019188399b88739a41b86e9f295ef29"),
    "interactions": ("genes/gene_genetic_interactions_fb_2026_04.tsv.gz", 331306, "f5646c1a37243f78068c3173d82b112f"),

every other per-release literal — take each from the new files:
    RELEASE = 'FB2026_04'
    BASE = 'https://s3ftp.flybase.org/releases/FB2026_04/precomputed_files/'
    DEST = 'flybase_FB2026_04'
    DS = '## Using datasource: dbi:Pg:dbname=fb_2026_04_reporting;host=flysql25;port=5432'
    synonyms stamp  = '## Using datasource: dbi:Pg:dbname=fb_2026_04_reporting;host=flysql25;port=5432...'
    annotation_ids stamp  = '## Using datasource: dbi:Pg:dbname=fb_2026_04_reporting;host=flysql25;port=5432...'
    allele_genes stamp  = '# Generated from FlyBase release FB2026_04'
    phenotypes stamp  = '## Using datasource: fb_2026_04_reporting'
    phenotypes footer = '## Finished FlyBase genotype-phenotype report.'
    interactions stamp  = '## Using datasource: dbi:Pg:dbname=fb_2026_04_reporting;host=flysql25;port=5432'
    interactions footer = '## Finished derive_gene_genetic_interaction: Sat Nov 21 01:13:12 2026'
```

Re-pinning is not only the three numbers, which is why the block prints the rest rather than
leaving you a prose checklist to follow. Note what the list contains: the `phenotypes` stamp is
`## Using datasource: fb_2026_04_reporting`, a **separate literal that does not come from `DS`**,
so updating `DS` alone leaves `rows("phenotypes")` raising `FlyBaseError` on the new files. The
`interactions` footer carries a build timestamp and no release number at all, so no
search-and-replace on the release string will find it. An earlier draft of this section listed
these by hand and omitted the `phenotypes` stamp; the block now enumerates them from `FILES`, so
a file added later cannot be left out of the list.

Expect **every count on this page to move**: a re-pinned helper is a different dataset, not the
same one at a new address. Record which release produced any numbers you publish.

## Resolve an FBgn id

```python
import flybase as fb

for fbgn in ["FBgn0000008", "FBgn0034701", "FBgn0052954", "FBgn9999999"]:
    try:
        g = fb.gene(fbgn)
        via = " via a secondary id" if g["via_secondary"] else ""
        print(f"{fbgn} -> {g['fbgn']} {g['symbol']} ({g['fullname']}, {g['organism']}){via}")
    except fb.Ambiguous as e:
        print(f"{fbgn} -> split: {', '.join(e.current)}; choose by the paper's context, not by symbol")
    except fb.Unresolved as e:
        print(f"{fbgn} -> unresolved: {e}")
```

Output, FB2026_04:

```text
FBgn0000008 -> FBgn0000008 a (arc, Dmel)
FBgn0034701 -> FBgn0000008 a (arc, Dmel) via a secondary id
FBgn0052954 -> split: FBgn0000055, FBgn0000056; choose by the paper's context, not by symbol
FBgn9999999 -> unresolved: FBgn9999999: not current in FB2026_04 and not a recorded secondary id of an annotated gene
```

`resolve()` returns a tuple of current ids, and `gene()` returns one record or raises
`Ambiguous`, `Unresolved` or `ValueError` (not an FBgn id). The record carries `requested` and
`via_secondary`; keep both next to `fbgn` in anything you publish, so the mapping can be
checked.

## Alleles and phenotypes of a gene

```python
from collections import Counter
import flybase as fb

g = fb.gene("FBgn0003975")                                   # vestigial
al = fb.alleles(g["fbgn"])
ph = fb.phenotypes(g["fbgn"])
refs = {r["reference"] for r in ph} - {"unattributed"}
print(f"{g['symbol']} {g['fbgn']}: {len(al)} alleles, {len(ph)} phenotype rows from {len(refs)} "
      f"references, {sum(r['reference'] == 'unattributed' for r in ph)} rows unattributed")
print("terms by ontology:", dict(Counter(r["term"].split(":")[0] for r in ph)))
print("most frequent phenotypic classes (FBcv):")
for name, n in Counter(r["phenotype"] for r in ph if r["term"].startswith("FBcv:")).most_common(5):
    print(f"  {n:4}  {name}")
single = [r for r in ph if r["genotype_ids"] in al and r["term"] == "FBbt:00004729"]
print(f"single-allele genotypes affecting the wing (FBbt:00004729): {len(single)}")
for r in single[:3]:
    print(" ", r["genotype"], "|", r["phenotype"], "|", r["qualifiers"], "|", r["reference"])
```

Output, FB2026_04:

```text
vg FBgn0003975: 463 alleles, 884 phenotype rows from 74 references, 1 rows unattributed
terms by ontology: {'FBbt': 472, 'FBcv': 412}
most frequent phenotypic classes (FBcv):
   139  visible
    70  female sterile
    52  male sterile
    44  lethal
    19  female fertile
single-allele genotypes affecting the wing (FBbt:00004729): 183
  vg[1] | wing | [] | FBrf0090425
  vg[1] | wing | [] | FBrf0109032
  vg[1] | wing | [] | FBrf0036848
```

The rows count annotations, not animals or experiments. One paper usually contributes several
rows, one per phenotypic class and anatomical part. `vg[1]` appears three times above because
three papers report it. An empty list from `phenotypes()` means FlyBase has curated no
phenotype for any allele of that gene in this release. That is a statement about curation, not
evidence that mutants are normal, and it is not what a missing file looks like — a file that
has gone raises `ReleaseFileGone`. Count references as distinct `FBrf` ids and leave
`unattributed` out of the count; it is not a reference.

## Genetic interactions of a gene

```python
from collections import Counter, defaultdict
import flybase as fb

g = fb.gene("FBgn0026379")                                   # Pten
rows = fb.interactions(g["fbgn"])
refs = {r["reference"] for r in rows} - {"unattributed"}
print(f"{g['symbol']}: {len(rows)} interaction rows from {len(refs)} references "
      f"({sum(r['reference'] == 'unattributed' for r in rows)} unattributed)")
print(dict(Counter((r["role"], r["type"]) for r in rows)))
genes = fb.tables()[0]
single, joint = defaultdict(set), []
for r in rows:
    if r["role"] == "starting" and r["type"] == "suppressible":
        if r["starting"] == [g["fbgn"]] and len(r["interacting"]) == 1:
            single[r["interacting"][0]].add(r["reference"])
        else:
            joint.append(r)
print("single genes whose mutation suppresses Pten mutant phenotypes, by distinct references:")
for fbgn, rs in sorted(single.items(), key=lambda kv: (-len(kv[1] - {"unattributed"}), kv[0]))[:5]:
    print(f"  {len(rs - {'unattributed'}):3}  {genes[fbgn]['symbol']:10} {fbgn}")
print(f"{len(joint)} more rows involve a joint genotype; they credit the genes together, not each alone:")
for r in joint[:2]:
    print("  ", "+".join(genes[x]["symbol"] for x in r["starting"]), "suppressed by",
          "+".join(genes[x]["symbol"] for x in r["interacting"]), r["reference"])
```

Output, FB2026_04:

```text
Pten: 119 interaction rows from 48 references (0 unattributed)
{('starting', 'suppressible'): 60, ('interacting', 'suppressible'): 27, ('starting', 'enhanceable'): 16, ('interacting', 'enhanceable'): 16}
single genes whose mutation suppresses Pten mutant phenotypes, by distinct references:
    6  Akt        FBgn0010379
    6  Pi3K92E    FBgn0015279
    3  mTor       FBgn0021796
    1  bsk        FBgn0000229
    1  Hr3        FBgn0000448
9 more rows involve a joint genotype; they credit the genes together, not each alone:
   Pten+Ras85D suppressed by Tep1 FBrf0245801
   Pten+Ras85D suppressed by yki FBrf0245801
```

Read `("starting", "suppressible")` as "Pten mutant phenotypes are suppressed by a mutation in
the partner", and `("interacting", "suppressible")` as "Pten mutation suppresses the partner's
mutant phenotypes". A row whose starting or interacting side lists several genes describes a
joint genotype (Pten together with Ras85D above). It is evidence about the combination, so the
example lists those rows separately instead of crediting each gene alone, and counts distinct
`FBrf` ids per partner. The table is a summary FlyBase computes from its allele-level
interaction curation. It includes loss- and gain-of-function alleles and alleles on transgenic constructs,
so read the cited reference before calling a partner a loss-of-function suppressor.

## Joining to other skills

Join on current FBgn ids, never on symbols. For any join that needs one gene per id, go through
`gene()`, not `resolve()`: `resolve()` returns every successor of a split id, and joining on that
tuple would attach one record to several genes. Handle `Ambiguous` and `Unresolved` explicitly:

```python
import flybase as fb

def current_fbgn(fbgn):
    """One current FBgn for a join, or None with the reason recorded; never a guess."""
    try:
        return fb.gene(fbgn)["fbgn"], None
    except fb.Ambiguous as e:
        return None, f"split into {', '.join(e.current)}"
    except fb.Unresolved:
        return None, "not in the FB2026_04 tables; check the ID Validator"

for old in ["FBgn0034701", "FBgn0052954", "FBgn9999999"]:
    print(old, current_fbgn(old))
```

Output, FB2026_04:

```text
FBgn0034701 ('FBgn0000008', None)
FBgn0052954 (None, 'split into FBgn0000055, FBgn0000056')
FBgn9999999 (None, 'not in the FB2026_04 tables; check the ID Validator')
```

Note that `current_fbgn` catches `Ambiguous` and `Unresolved` only. `ReleaseFileGone` and every
other `FlyBaseError` pass through, because they mean the data could not be read, not that the
id could not be mapped. Never widen that `except` to `FlyBaseError`, or a release that has
moved under you reads as a table full of unmappable ids.

Rows that come back as `None` stay in your table with their reason; drop them only on purpose.
`alliance-genome` keys fly genes as `FB:FBgn…`; strip the `FB:` prefix to join. For human orthologs, go through
`alliance-genome`'s orthology with its stringency filter rather than reading FlyBase's own
ortholog file. That file draws on third-party predictions, and this skill does not cover it.
`bgee` uses FBgn ids for fly genes. Phenotype and interaction rows carry `FBrf` references
(`fbal_to_fbgn` carries none); FlyBase's `fbrf_pmid_pmcid_doi` file in the same release maps
them to PMIDs if you need the papers. `unattributed` has no paper to map.

## Try it

Self-contained: it makes its own directory, writes the helper, downloads the five pinned files
(about 21 MB), checks durable facts of release FB2026_04, then feeds each guard a stubbed bad
download, manifest, file or row so a broken guard fails here.

These are the invariants, all measured against FB2026_04 on 2026-12-18:

- 40,966 current genes, 13,892 secondary ids and 309,834 alleles;
- every pinned md5 is the one FB2026_04's own `md5sum.txt` publishes, and the same check fails
  when a pinned file is absent from the manifest — FB2026_03's defect, reproduced as a stub;
- `FBgn0034701` resolves to `a` (`FBgn0000008`);
- `FBgn0052954` is refused as a split;
- `a` has 51 alleles and 64 phenotype rows;
- FlyBase's own documented example holds: Pten phenotypes are suppressed by Akt1 (`FBrf0127089`);
  in the same paper Pten mutation enhances Pi3K92E phenotypes, where Pten's role is
  `interacting`.

The first three move with the release; the rest are facts about particular curated records.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > flybase.py <<'PYEOF'
"""FlyBase release FB2026_04: pinned precomputed files, verified, parsed, joined on FBgn."""
import gzip, hashlib, http.client, json, os, re, tempfile, urllib.error, urllib.request

RELEASE = "FB2026_04"
BASE = "https://s3ftp.flybase.org/releases/FB2026_04/precomputed_files/"
CURRENT_MANIFEST = "https://s3ftp.flybase.org/releases/current/precomputed_files/md5sum.txt"
UA = {"User-Agent": "heurekaskills-flybase/1.1"}
# name: (path under BASE, bytes, md5, exact column-header line, fields per row,
#        exact release-stamp line, exact last line or None if the file has no footer)
# Sizes measured 2026-12-18; every md5 is the one FB2026_04's own md5sum.txt publishes.
DS = "## Using datasource: dbi:Pg:dbname=fb_2026_04_reporting;host=flysql25;port=5432"
FILES = {
    "synonyms": ("synonyms/fb_synonym_fb_2026_04.tsv.gz", 12313417, "f5e68aa7404f1265fbedf1891aa09ee5",
        "##primary_FBid\torganism_abbreviation\tcurrent_symbol\tcurrent_fullname\tfullname_synonym(s)\tsymbol_synonym(s)", 6,
        DS + "...", None),
    "annotation_ids": ("genes/fbgn_annotation_ID_fb_2026_04.tsv.gz", 239983, "9a185a3a060bf8fbf5e05408f13b195d",
        "##gene_symbol\torganism_abbreviation\tprimary_FBgn#\tsecondary_FBgn#(s)\tannotation_ID\tsecondary_annotation_ID(s)", 6,
        DS + "...", None),
    "allele_genes": ("alleles/fbal_to_fbgn_fb_2026_04.tsv.gz", 3842387, "05a66e17f2f2ec064ffba2ec0f6ac02d",
        "#\tAlleleID\tAlleleSymbol\tGeneID\tGeneSymbol", 4, "# Generated from FlyBase release FB2026_04", None),
    "phenotypes": ("alleles/genotype_phenotype_data_fb_2026_04.tsv.gz", 4307265, "f019188399b88739a41b86e9f295ef29",
        "#genotype_symbols\tgenotype_FBids\tphenotype_name\tphenotype_id\tqualifier_names\tqualifier_ids\treference", 7,
        "## Using datasource: fb_2026_04_reporting", "## Finished FlyBase genotype-phenotype report."),
    "interactions": ("genes/gene_genetic_interactions_fb_2026_04.tsv.gz", 331306, "f5646c1a37243f78068c3173d82b112f",
        "##Starting_gene(s)_symbol\tStarting_gene(s)_FBgn\tInteracting_gene(s)_symbol\tInteracting_gene(s)_FBgn"
        "\tInteraction_type\tPublication_FBrf", 6,
        DS, "## Finished derive_gene_genetic_interaction: Sat Nov 21 01:13:12 2026"),
}
FBGN, FBAL, FBRF = re.compile(r"FBgn\d{7}"), re.compile(r"FBal\d{7}"), re.compile(r"FBrf\d{7}")
COMPONENT = re.compile(r"FB(al|ab|ti|ba|tp)\d{7}")      # allele, aberration, insertion, balancer, construct
TERM = re.compile(r"(FBcv|FBbt|GO|SO):\d+")          # phenotypic class, anatomy, GO process, SO
QUALIFIER = re.compile(r"(FBcv|FBdv|GO):\d+")          # phenotypic class, developmental stage, GO
MD5SUM_LINE = re.compile(r"^([0-9a-f]{32})  (\S+)$")
RELEASE_IN_NAME = re.compile(r"fb_(\d{4}_\d{2})\.tsv\.gz$")
DIGITS = re.compile(r"[0-9]+")
MAX_LENGTH = (1 << 63) - 1                # a Content-Length past this is not a length
MAX_DIGITS = len(str(MAX_LENGTH))         # 19; keeps int() well inside its 4300-digit limit
# Content-Type seen on the pinned files, 2026-12-18: text/tab-separated-values under a
# release path, application/gzip under current/. A FlyBase 404 body is text/html.
FILE_TYPES = frozenset({"text/tab-separated-values", "application/gzip"})
DEST = "flybase_FB2026_04"


class FlyBaseError(Exception):
    """A download, checksum or file-format failure. Never means 'no data'."""


class ReleaseFileGone(FlyBaseError):
    """The pinned release stopped serving a file. Never means 'no data'; see 'Moving to a new release'."""


class Unresolved(FlyBaseError):
    """Not a current FBgn in FB2026_04 and not a recorded secondary FBgn of an annotated gene."""


class Ambiguous(FlyBaseError):
    """A secondary FBgn that FlyBase records against more than one current gene (a split)."""

    def __init__(self, fbgn, current):
        super().__init__(f"{fbgn} is a secondary id of {len(current)} current genes: {', '.join(current)}")
        self.current = current


def _get(url):
    """Fetch a small text file, raising FlyBaseError for every failure including 404."""
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
            if r.status != 200:
                raise FlyBaseError(f"{url}: HTTP {r.status}")
            return r.read().decode("utf-8")
    except (urllib.error.URLError, http.client.HTTPException, OSError, UnicodeError) as e:
        raise FlyBaseError(f"{url}: {e}") from e


def manifest(release=RELEASE):
    """{path: md5} from a release's own md5sum.txt. Raises rather than returning {}."""
    url = f"https://s3ftp.flybase.org/releases/{release}/precomputed_files/md5sum.txt"
    out = {}
    for line in _get(url).splitlines():
        if not line:
            continue
        m = MD5SUM_LINE.match(line)
        if not m:
            raise FlyBaseError(f"{url}: unparsable line {line!r}")
        if out.get(m.group(2), m.group(1)) != m.group(1):   # else the pins depend on line order
            raise FlyBaseError(f"{url}: {m.group(2)} is listed twice with different checksums")
        out[m.group(2)] = m.group(1)
    if not out:
        raise FlyBaseError(f"{url}: no entries")
    return out


def current_release():
    """The release FlyBase serves as `current`, read from the release number in its own manifest."""
    found = {m.group(1) for p in manifest("current") if (m := RELEASE_IN_NAME.search(p))}
    if len(found) != 1:
        raise FlyBaseError(f"current manifest names {len(found)} releases: {sorted(found)}")
    return "FB" + found.pop()


def remote_size(rel, release=RELEASE):
    """Content-Length of a release file, for building a new release's pins without downloading.

    Advisory: the md5 is the binding check. This refuses an error page served with HTTP 200,
    which would otherwise report its own length as the file's size, and refuses a
    Content-Length that is not one. str.isdigit() is True for '\u00b2', and Python refuses
    int() on more than 4300 digits, so the match is ASCII-only and the SIGNIFICANT digits are
    capped -- leading zeros are legal in a Content-Length and say nothing about its size."""
    url = f"https://s3ftp.flybase.org/releases/{release}/precomputed_files/{rel}"
    try:
        with urllib.request.urlopen(
                urllib.request.Request(url, headers=UA, method="HEAD"), timeout=120) as r:
            n, ctype = (r.headers.get("Content-Length") or "").strip(), r.headers.get("Content-Type") or ""
            digits = n.lstrip("0") or "0"             # 00000000000000000123 is 123 bytes
            if r.status != 200 or not DIGITS.fullmatch(n) or len(digits) > MAX_DIGITS:
                raise FlyBaseError(f"{url}: HTTP {r.status}, Content-Length {n[:40]!r}")
            if int(digits) > MAX_LENGTH:              # only reachable once int() is known safe
                raise FlyBaseError(f"{url}: Content-Length {digits} is past {MAX_LENGTH}, not a length")
            if ctype.split(";")[0].strip().lower() not in FILE_TYPES:
                raise FlyBaseError(
                    f"{url}: Content-Type {ctype!r}. A release file is served as one of "
                    f"{sorted(FILE_TYPES)}; anything else is a page, whose length is not a file size. "
                    f"If FlyBase changed the type, check the URL by hand before widening FILE_TYPES.")
            return int(digits)
    except (urllib.error.URLError, http.client.HTTPException, OSError, UnicodeError) as e:
        raise FlyBaseError(f"{url}: {e}") from e      # UnicodeError: a non-ASCII path, raised in urllib


def _digest_handle(f):
    md5, sha, n = hashlib.md5(), hashlib.sha256(), 0
    for block in iter(lambda: f.read(1 << 20), b""):
        md5.update(block); sha.update(block); n += len(block)
    return n, md5.hexdigest(), sha.hexdigest()


def _digest(path):
    with open(path, "rb") as f:
        return _digest_handle(f)


def _sidecar(path, url, n, md5, sha):
    """Write the sidecar from verified values unless it already says exactly that."""
    want = {"url": url, "release": RELEASE, "bytes": n, "md5": md5, "sha256": sha}
    try:
        with open(path + ".json") as f:
            if json.load(f) == want:
                return
    except (OSError, ValueError):
        pass                                          # missing or unreadable: rewrite it
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", suffix=".json.part")
    with os.fdopen(fd, "w") as f:
        json.dump(want, f, indent=1)
    os.replace(tmp, path + ".json")


def fetch(name, dest=DEST):
    """Return the local path of a pinned file, downloading and verifying it if needed."""
    rel, size, md5 = FILES[name][:3]
    url, path = BASE + rel, os.path.join(dest, os.path.basename(rel))
    os.makedirs(dest, exist_ok=True)
    if os.path.exists(path):
        n, got_md5, sha = _digest(path)
        if (n, got_md5) == (size, md5):              # a bad cached copy falls through and is replaced
            _sidecar(path, url, n, got_md5, sha)
            return path
    fd, tmp = tempfile.mkstemp(dir=dest, suffix=".part")
    try:
        with os.fdopen(fd, "wb") as out:
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                    length = r.headers.get("Content-Length")
                    if r.status != 200 or length != str(size):     # a 206 or 304 is not the file
                        raise FlyBaseError(f"{url}: HTTP {r.status}, Content-Length {length}, pinned {size}")
                    got = 0
                    while got <= size:
                        block = r.read(min(1 << 20, size + 1 - got))
                        if not block:
                            break
                        got += len(block); out.write(block)
            except urllib.error.HTTPError as e:
                if e.code == 404:                    # the file left a release that still exists
                    raise ReleaseFileGone(
                        f"{url}: HTTP 404. {RELEASE} no longer serves this file. This is an error, not an "
                        f"empty result: call current_release() and re-pin, see 'Moving to a new release'.") from e
                raise FlyBaseError(f"{url}: {e}") from e
            except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
                raise FlyBaseError(f"{url}: {e}") from e
        n, got_md5, sha = _digest(tmp)
        if (n, got_md5) != (size, md5):
            raise FlyBaseError(f"{url}: {n} bytes, md5 {got_md5}; pinned {size} bytes, md5 {md5}")
        os.replace(tmp, path)
        _sidecar(path, url, n, got_md5, sha)
        return path
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def rows(name, dest=DEST):
    """Yield the data rows of a pinned file as lists of fields, checking its header, stamp and footer."""
    rel, size, md5, header, ncols, stamp, footer = FILES[name]
    path, comments, started, last = fetch(name, dest), [], False, None
    try:
        # verify and parse the same open handle, so the bytes parsed are the bytes checked
        with open(path, "rb") as raw, gzip.open(raw, "rt", encoding="utf-8", newline="\n") as f:
            if _digest_handle(raw)[:2] != (size, md5):
                raise FlyBaseError(f"{rel}: the cached file changed after it was verified")
            raw.seek(0)
            for i, line in enumerate(f, 1):
                line = line.rstrip("\n")
                if line == "":
                    continue
                if last is not None and last == footer:
                    raise FlyBaseError(f"{rel}:{i}: content after the footer")
                last = line
                if line.startswith("#"):
                    if started and line != footer:
                        raise FlyBaseError(f"{rel}:{i}: comment line inside the data")
                    if not started:
                        comments.append(line)
                    continue
                if not started:
                    if not comments or comments[-1] != header:
                        raise FlyBaseError(f"{rel}: column header is not the pinned one")
                    if stamp not in comments:
                        raise FlyBaseError(f"{rel}: release stamp is not {stamp!r}")
                    started = True
                fields = line.split("\t")
                if len(fields) != ncols:
                    raise FlyBaseError(f"{rel}:{i}: {len(fields)} fields, expected {ncols}")
                yield fields
    except (OSError, EOFError, UnicodeDecodeError) as e:
        raise FlyBaseError(f"{rel}: {e}") from e
    if not started:
        raise FlyBaseError(f"{rel}: no data rows")
    if footer is not None and last != footer:
        raise FlyBaseError(f"{rel}: the file does not end with its footer {footer!r}")


_tables = {}


def tables(dest=DEST):
    """Genes, secondary-id map and allele-to-gene map, built once from the pinned files."""
    if dest in _tables:
        return _tables[dest]
    genes = {}
    for fbid, org, symbol, fullname, _, _ in rows("synonyms", dest):
        if fbid.startswith("FBgn"):
            if not FBGN.fullmatch(fbid) or fbid in genes:
                raise FlyBaseError(f"synonyms: bad or repeated gene id {fbid!r}")
            genes[fbid] = {"fbgn": fbid, "organism": org, "symbol": symbol, "fullname": fullname}
    secondary = {}
    for _, _, current, older, _, _ in rows("annotation_ids", dest):
        if current not in genes:
            raise FlyBaseError(f"annotation_ids: {current} is not a current gene in the synonym table")
        for old in filter(None, older.split(",")):
            if not FBGN.fullmatch(old) or old in genes:
                raise FlyBaseError(f"annotation_ids: secondary id {old!r} is malformed or current")
            secondary.setdefault(old, set()).add(current)
    allele_gene = {}
    for fbal, allele_symbol, fbgn, _ in rows("allele_genes", dest):
        if not FBAL.fullmatch(fbal) or fbgn not in genes or fbal in allele_gene:
            raise FlyBaseError(f"allele_genes: bad, unknown-gene or repeated row {fbal} {fbgn}")
        allele_gene[fbal] = (fbgn, allele_symbol)
    _tables[dest] = (genes, secondary, allele_gene)
    return _tables[dest]


def resolve(fbgn, dest=DEST):
    """Current FBgn id(s) for an FBgn id: itself if current, the gene(s) it was merged into if secondary."""
    if not isinstance(fbgn, str) or not FBGN.fullmatch(fbgn):
        raise ValueError(f"not an FBgn id: {fbgn!r}")
    genes, secondary, _ = tables(dest)
    if fbgn in genes:
        return (fbgn,)
    if fbgn in secondary:
        return tuple(sorted(secondary[fbgn]))
    raise Unresolved(f"{fbgn}: not current in {RELEASE} and not a recorded secondary id of an annotated gene")


def gene(fbgn, dest=DEST):
    """The current gene record for an FBgn id. A secondary id the table lists against more than one
    current gene raises Ambiguous; a split whose other successors are not annotated is not visible."""
    current = resolve(fbgn, dest)
    if len(current) > 1:
        raise Ambiguous(fbgn, current)
    return dict(tables(dest)[0][current[0]], requested=fbgn, via_secondary=current[0] != fbgn)


def alleles(fbgn, dest=DEST):
    """{FBal: allele symbol} for every allele FlyBase assigns to the gene."""
    g = gene(fbgn, dest)["fbgn"]
    return {a: s for a, (gid, s) in tables(dest)[2].items() if gid == g}


def phenotypes(fbgn, dest=DEST):
    """Phenotype rows for every genotype that contains an allele of the gene."""
    mine, allele_gene, out = alleles(fbgn, dest), tables(dest)[2], []
    for symbols, ids, name, term, qual_names, qual_ids, ref in rows("phenotypes", dest):
        parts, names = re.split(r"[ /]", ids), re.split(r"[ /]", symbols)
        q_names, q_ids = qual_names.split("|"), qual_ids.split("|")
        quals = list(zip(q_names, q_ids)) if qual_names or qual_ids else []
        if (len(parts) != len(names) or len(q_names) != len(q_ids)
                or not all(n and QUALIFIER.fullmatch(q) for n, q in quals)
                or not all(p == "+" or (COMPONENT.fullmatch(p) and (p[:4] != "FBal" or p in allele_gene))
                           for p in parts)
                or not TERM.fullmatch(term) or not (ref == "unattributed" or FBRF.fullmatch(ref))):
            raise FlyBaseError(f"phenotypes: malformed row {ids!r} {term!r} {ref!r}")
        hits = sorted(set(parts) & set(mine))
        if hits:
            out.append({"genotype": symbols, "genotype_ids": ids, "alleles_of_gene": hits,
                        "phenotype": name, "term": term,
                        "qualifiers": quals,
                        "reference": ref})
    return out


def interactions(fbgn, dest=DEST):
    """Gene-level genetic interactions the gene takes part in, with its role kept."""
    g, genes, out = gene(fbgn, dest)["fbgn"], tables(dest)[0], []
    for s_sym, s_ids, i_sym, i_ids, kind, ref in rows("interactions", dest):
        start, other = s_ids.split("|"), i_ids.split("|")
        if (len(start) != len(s_sym.split("|")) or len(other) != len(i_sym.split("|"))
                or any(x not in genes for x in start + other)
                or kind not in ("suppressible", "enhanceable")
                or not (ref == "unattributed" or FBRF.fullmatch(ref))):
            raise FlyBaseError(f"interactions: malformed row {s_ids} {i_ids} {kind} {ref}")
        if g in start or g in other:
            role = "both" if g in start and g in other else "starting" if g in start else "interacting"
            out.append({"role": role, "starting": start,
                        "interacting": other, "type": kind, "reference": ref})
    return out
PYEOF
cat > tryit.py <<'PYEOF'
import gzip, io, json, os, re, sys, tempfile, urllib.error, urllib.request
sys.path.insert(0, os.getcwd())
import flybase as fb

def ok(cond, what):
    if not cond:
        sys.exit(f"FAIL: {what}")
    print("ok  ", what)

def raises(kind, fn, what):
    try:
        fn()
    except kind as e:
        print("ok  ", what, "->", type(e).__name__)
        return e
    except Exception as e:
        sys.exit(f"FAIL: {what}: raised {type(e).__name__}: {e}")
    sys.exit(f"FAIL: {what}: did not raise {kind.__name__}")

# --- live, against the pinned release FB2026_04 ---
genes, secondary, allele_gene = fb.tables()
ok((len(genes), len(secondary), len(allele_gene)) == (40966, 13892, 309834), "table sizes for FB2026_04")

def pins_in_manifest(man):
    """Every pinned path is in the manifest with the pinned md5 — the check FB2026_03 fails."""
    return all(man.get(rel) == md5 for rel, _, md5, *_ in fb.FILES.values())
live_manifest = fb.manifest()
ok(pins_in_manifest(live_manifest), "every pinned md5 is the one FB2026_04's own md5sum.txt publishes")
ok(not pins_in_manifest({k: v for k, v in live_manifest.items() if "fbal_to_fbgn" not in k}),
   "the same check fails when a pinned file is absent from the manifest (FB2026_03's defect)")
# A path PRESENT with the WRONG checksum. Without this, the whole design -- a pinned md5 that
# equals FlyBase's published md5 -- is not pinned down: a predicate testing only path
# membership would pass every other assertion in this block.
ok(not pins_in_manifest(dict(live_manifest, **{fb.FILES["allele_genes"][0]: "f" * 32})),
   "and when a pinned path is listed with a different checksum, not merely absent")
cur = fb.current_release()
ok(re.fullmatch(r"FB\d{4}_\d{2}", cur), f"current_release() reads a release id from the current manifest ({cur})")
ok(fb.remote_size(fb.FILES["interactions"][0]) == fb.FILES["interactions"][1],
   "a HEAD request reports the pinned size")
ok(fb.resolve("FBgn0000008") == ("FBgn0000008",), "a current FBgn resolves to itself")
a = fb.gene("FBgn0034701")
ok((a["fbgn"], a["symbol"], a["requested"]) == ("FBgn0000008", "a", "FBgn0034701"),
   "secondary FBgn0034701 maps to arc (a), FBgn0000008")
e = raises(fb.Ambiguous, lambda: fb.gene("FBgn0052954"), "a split secondary id is refused")
ok(e.current == ("FBgn0000055", "FBgn0000056"), "the split names both current genes")
raises(fb.Unresolved, lambda: fb.resolve("FBgn9999999"), "an unknown FBgn is Unresolved, not empty")
raises(ValueError, lambda: fb.resolve("CG6741"), "an annotation id is not an FBgn")
al = fb.alleles("FBgn0000008")
ok(len(al) == 51 and al["FBal0117621"] == "a[7]", "51 alleles of a, including a[7]")
ph = fb.phenotypes("FBgn0000008")
ok(len(ph) == 64, "64 phenotype rows for genotypes carrying an allele of a")
row = [r for r in ph if r["genotype_ids"] == "FBab0029358/FBal0117621" and r["term"] == "FBbt:00004510"]
ok(len(row) == 1 and row[0]["alleles_of_gene"] == ["FBal0117621"] and row[0]["reference"] == "FBrf0127206",
   "Df(2R)a[EX1]/a[7] affects the ommatidium (FBrf0127206)")
pten = fb.interactions("FBgn0026379")
ok(len(pten) == 119, "119 interaction rows for Pten")
ok({"role": "starting", "starting": ["FBgn0026379"], "interacting": ["FBgn0010379"],
    "type": "suppressible", "reference": "FBrf0127089"} in pten,
   "Pten phenotypes are suppressed by Akt1 (FlyBase's documented example)")
ok({"role": "interacting", "starting": ["FBgn0015279"], "interacting": ["FBgn0026379"],
    "type": "enhanceable", "reference": "FBrf0127089"} in pten,
   "Pi3K92E phenotypes are enhanced by Pten: Pten's role there is interacting")

# --- stubbed failures: each guard must fire ---
dest = tempfile.mkdtemp(dir=".")

class Resp(io.BytesIO):
    def __init__(self, body, length, status=200, ctype="application/gzip"):
        super().__init__(body); self.status = status
        self.headers = {"Content-Length": length}
        if ctype is not None:                     # None omits the header, as a bare reply would
            self.headers["Content-Type"] = ctype
    def __enter__(self): return self
    def __exit__(self, *a): self.close()

real_urlopen, real_fetch = urllib.request.urlopen, fb.fetch
good = open(fb.fetch("annotation_ids"), "rb").read()
def serve(body, length, status=200, ctype="application/gzip"):
    urllib.request.urlopen = lambda req, timeout=None: Resp(body, length, status, ctype)
def serve_raising(exc):
    def boom(req, timeout=None):
        raise exc
    urllib.request.urlopen = boom
serve(good, str(len(good)), 206)
raises(fb.FlyBaseError, lambda: fb.fetch("annotation_ids", dest), "a 206 reply, even with the right bytes")
serve(good, str(len(good) + 1))
raises(fb.FlyBaseError, lambda: fb.fetch("annotation_ids", dest), "a Content-Length other than the pinned size")
bad = bytearray(good); bad[100] ^= 1
serve(bytes(bad), str(len(good)))
raises(fb.FlyBaseError, lambda: fb.fetch("annotation_ids", dest), "same size, wrong md5")
serve(good + b"x", str(len(good)))
raises(fb.FlyBaseError, lambda: fb.fetch("annotation_ids", dest), "a body longer than the pinned size")
ok(os.listdir(dest) == [], "a failed download leaves nothing behind")
# a file removed from a release that still exists: the FB2026_03 breakage, as an error not an absence
serve_raising(urllib.error.HTTPError(fb.BASE + "x", 404, "Not Found", {}, None))
gone = raises(fb.ReleaseFileGone, lambda: fb.fetch("annotation_ids", dest),
              "a pinned file that 404s is ReleaseFileGone, not an empty result")
ok("not an empty result" in str(gone), "and its message says so, so a caller cannot read it as no data")
serve_raising(urllib.error.HTTPError(fb.CURRENT_MANIFEST, 404, "Not Found", {}, None))
raises(fb.FlyBaseError, fb.manifest, "a 404 manifest is an error, not an empty manifest")
raises(fb.FlyBaseError, lambda: fb.remote_size("x"), "a 404 HEAD is an error, not a size of zero")
# A bad line beside a VALID one, or the no-entries guard below fires instead and this passes
# for the wrong reason. Likewise a non-200 that does not raise: the 404 above never reaches
# the status check, because urlopen raises before it.
line = b"0" * 32 + b"  a/x_fb_2026_04.tsv.gz\n"
serve(line + b"not a checksum line\n", "20")
raises(fb.FlyBaseError, fb.manifest, "one unparsable md5sum.txt line beside a valid one")
serve(line, "20", 206)
raises(fb.FlyBaseError, fb.manifest, "a 206 manifest, even with a parsable body")
serve(b"", "not-a-number", 200, "application/gzip")
raises(fb.FlyBaseError, lambda: fb.remote_size("x"), "a HEAD with a non-numeric Content-Length")
# Two ways int() refuses a string a looser pattern would pass, each leaking a ValueError --
# not a FlyBaseError, so it escapes every caller's except clause. str.isdigit() is True for
# '²', and Python refuses int() on more than 4300 digits.
serve(b"", "²", 200, "application/gzip")
raises(fb.FlyBaseError, lambda: fb.remote_size("x"), "a Content-Length of '²', not a leaked ValueError")
serve(b"", "9" * 4301, 200, "application/gzip")
raises(fb.FlyBaseError, lambda: fb.remote_size("x"), "4301 ASCII digits, not a leaked ValueError")
serve(b"", "9" * 20, 200, "application/gzip")
raises(fb.FlyBaseError, lambda: fb.remote_size("x"), "a 20-digit Content-Length")
serve(b"", "9" * 19, 200, "application/gzip")         # 9999999999999999999 > 2**63 - 1
raises(fb.FlyBaseError, lambda: fb.remote_size("x"), "19 nines, which is past the stated 2**63 bound")
# Leading zeros are legal in a Content-Length and say nothing about the size. A character
# count instead of a significant-digit count refuses this valid 123-byte length.
serve(b"", "0" * 17 + "123", 200, "application/gzip")
ok(fb.remote_size("x") == 123, "a 20-character Content-Length of 123 bytes is read as 123")
serve(b"", "1" + "0" * 18, 200, "application/gzip")   # 19 digits, inside 2**63 - 1
ok(fb.remote_size("x") == 10 ** 18, "19 significant digits inside the bound are accepted")
# '²' does not separate [0-9] from \d -- re rejects it either way. '٣' does: \d
# matches it and int() returns 3, so spelling the pattern \d would read a size off a
# non-ASCII numeral. This is the input that holds the pattern to ASCII.
serve(b"", "٣", 200, "application/gzip")
raises(fb.FlyBaseError, lambda: fb.remote_size("x"), "a Content-Length of '٣', which \\d would accept as 3")
serve(b"", " 123 ", 200, "application/gzip")          # http.client strips; a hand-fed value may not
ok(fb.remote_size("x") == 123, "a Content-Length padded with spaces is read as 123")
serve(b"", "123", 206, "application/gzip")
raises(fb.FlyBaseError, lambda: fb.remote_size("x"), "a 206 HEAD, even with a numeric length")
# an error page served with HTTP 200 would otherwise report its own length as the file size
serve(b"<html>404</html>", "44", 200, "text/html; charset=utf-8")
raises(fb.FlyBaseError, lambda: fb.remote_size("x"), "a 200 text/html page, whose length is not a size")
serve(b"", "44", 200, None)
raises(fb.FlyBaseError, lambda: fb.remote_size("x"), "a HEAD with no Content-Type at all")
# Positive controls: both real spellings, plus the parameter, case and whitespace forms a
# proxy may add. Each is load-bearing -- narrowing any part of the check (dropping .strip(),
# .lower() or the split) breaks one of these, so the check cannot pass by refusing everything.
for ctype in ("text/tab-separated-values", "application/gzip", "Application/GZIP",
              "application/gzip; charset=binary", "application/gzip ; charset=binary",
              " application/gzip"):
    serve(b"", "999", 200, ctype)
    ok(fb.remote_size("x") == 999, f"a release file served as {ctype!r} is accepted")
# current_release() must return the release its manifest NAMES. Asserting only the shape of
# the id passes a function that ignores the manifest and returns the pinned release.
# FB2027_03: every component differs from the pinned FB2026_04, so neither "return RELEASE"
# nor a forced year or a forced suffix can pass. A stub sharing either component with the pin
# leaves that component untested -- FB2027_01 against a _04 pin let a forced _01 through.
serve(b"a" * 32 + b"  alleles/fbal_to_fbgn_fb_2027_03.tsv.gz\n", "0")
ok(fb.current_release() == "FB2027_03", "current_release() returns the release its manifest names")
serve(line + b"1" * 32 + b"  a/y_fb_2026_05.tsv.gz\n", "0")
raises(fb.FlyBaseError, fb.current_release, "a current manifest naming two releases")
serve(line * 2, "0")                              # one checksum, stated twice, is no conflict
ok(fb.manifest() == {"a/x_fb_2026_04.tsv.gz": "0" * 32}, "a repeated identical manifest line is read")
serve(line + b"1" * 32 + b"  a/x_fb_2026_04.tsv.gz\n", "0")
raises(fb.FlyBaseError, fb.manifest, "one path with two different checksums, so pins cannot depend on line order")
serve(b"", "0")
raises(fb.FlyBaseError, fb.manifest, "an empty manifest")
# urllib encodes the URL to ASCII and raises UnicodeEncodeError -- a ValueError subclass -- in
# both of these, before any reply exists. It escapes unless the handler names UnicodeError.
urllib.request.urlopen = real_urlopen
raises(fb.FlyBaseError, lambda: fb.remote_size("genes/café.tsv.gz"),
       "a non-ASCII path in remote_size, not a leaked UnicodeEncodeError")
raises(fb.FlyBaseError, lambda: fb.manifest("café"),
       "a non-ASCII release in manifest, not a leaked UnicodeEncodeError")
serve(good, str(len(good)))
p = fb.fetch("annotation_ids", dest)
open(p, "r+b").write(bytes(bad[:200]))                     # corrupt the cached copy in place
ok(fb.fetch("annotation_ids", dest) == p and open(p, "rb").read() == good, "a corrupt cache is fetched again")
open(p + ".json", "w").write('{"md5": "stale"')                # partial sidecar on a good file
fb.fetch("annotation_ids", dest)
ok(json.load(open(p + ".json"))["md5"] == fb.FILES["annotation_ids"][2], "a partial sidecar is rewritten")
meta = json.load(open(p + ".json"))
open(p + ".json", "w").write(json.dumps(dict(meta, release="FB2026_05")))
fb.fetch("annotation_ids", dest)
ok(json.load(open(p + ".json"))["release"] == "FB2026_04", "a sidecar that disagrees is rewritten")
urllib.request.urlopen = real_urlopen

def gz(text):
    path = os.path.join(dest, "stub.tsv.gz")
    with gzip.open(path, "wt", encoding="utf-8") as f:
        f.write(text)
    return path
_, _, _, H, _, STAMP, FOOT = fb.FILES["interactions"]
head = "## FlyBase gene genetic interactions report\n" + STAMP + "\n"
row = "Pten\tFBgn0026379\tAkt1\tFBgn0010379\tsuppressible\tFBrf0127089\n"
def rows_of(text, pin=True):
    real_pins, path = fb.FILES["interactions"], gz(text)
    if pin:                                         # pin the stub's own bytes, as fetch() would have
        n, md5, _ = fb._digest(path)
        fb.FILES["interactions"] = (real_pins[0], n, md5) + real_pins[3:]
    fb.fetch = lambda name, d=None: path
    try:
        return list(fb.rows("interactions"))
    finally:
        fb.fetch, fb.FILES["interactions"] = real_fetch, real_pins
end = FOOT + "\n"
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row + end, pin=False),
       "bytes that differ from the pins when parsed")
ok(rows_of(head + H + "\n" + row + end) == [row.rstrip("\n").split("\t")], "a well-formed file parses")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row), "a file cut before its footer")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row + "## Finished? no\n"), "a footer that is not the pinned one")
raises(fb.FlyBaseError, lambda: rows_of(head.replace("2026_04", "2026_05") + "# FB2026_04\n" + H + "\n" + row + end),
       "another release's datasource, with FB2026_04 mentioned elsewhere")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row + "\t\t\n" + end), "a line of empty fields")
raises(fb.FlyBaseError, lambda: rows_of(head + H.replace("Interaction_type", "Type") + "\n" + row + end), "a changed header")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row.replace("\tFBrf", "\t\tFBrf") + end), "a row with 7 fields")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row + "# note\n" + row + end), "a comment line inside the data")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + row + end + row + end), "rows after the footer")
raises(fb.FlyBaseError, lambda: rows_of(head + H + "\n" + end), "a file with no data rows")

def with_rows(name, fields, call):
    real_rows = fb.rows
    fb.rows = lambda n, d=fb.DEST: iter([fields]) if n == name else real_rows(n, d)
    try:
        return call()
    finally:
        fb.rows = real_rows
raises(fb.FlyBaseError, lambda: with_rows("interactions",
       ["Pten", "FBgn0026379", "Akt1", "FBgn0010379", "rescues", "FBrf0127089"],
       lambda: fb.interactions("FBgn0026379")), "an unknown interaction type")
raises(fb.FlyBaseError, lambda: with_rows("interactions",
       ["Pten", "FBgn0026379", "Akt1", "FBgn0000000", "suppressible", "FBrf0127089"],
       lambda: fb.interactions("FBgn0026379")), "an interaction naming a gene that is not current")
raises(fb.FlyBaseError, lambda: with_rows("interactions",
       ["Pten|x", "FBgn0026379", "Akt1", "FBgn0010379", "suppressible", "FBrf0127089"],
       lambda: fb.interactions("FBgn0026379")), "interaction symbols and ids that disagree in number")
raises(fb.FlyBaseError, lambda: with_rows("phenotypes",
       ["a[7]", "FBal9999999", "viable", "FBcv:0000349", "", "", "FBrf0127206"],
       lambda: fb.phenotypes("FBgn0000008")), "a phenotype genotype with an allele no gene owns")
raises(fb.FlyBaseError, lambda: with_rows("phenotypes",
       ["a[7] b[1]", "FBal0117621", "viable", "FBcv:0000349", "", "", "FBrf0127206"],
       lambda: fb.phenotypes("FBgn0000008")), "genotype symbols and ids that disagree in number")
raises(fb.FlyBaseError, lambda: with_rows("phenotypes",
       ["a[7]", "FBal0117621", "viable", "FBcv:0000349", "maternal effect|germline clone", "FBcv:0000161",
        "FBrf0127206"], lambda: fb.phenotypes("FBgn0000008")), "qualifier names and ids that disagree in number")
raises(fb.FlyBaseError, lambda: with_rows("phenotypes",
       ["a[7]", "FBal0117621", "viable", "FBcv:0000349", "maternal effect", "", "FBrf0127206"],
       lambda: fb.phenotypes("FBgn0000008")), "a qualifier name without an ontology id")
raises(fb.FlyBaseError, lambda: with_rows("phenotypes",
       ["a[7]", "FBal0117621", "viable", "viable", "", "", "FBrf0127206"],
       lambda: fb.phenotypes("FBgn0000008")), "a phenotype term that is not an ontology id")
fb._tables.clear()
raises(fb.FlyBaseError, lambda: with_rows("allele_genes", ["FBal0000001", "x[1]", "FBgn0000000", "x"],
       fb.tables), "an allele assigned to a gene that is not current")
fb._tables.clear()
raises(fb.FlyBaseError, lambda: with_rows("annotation_ids", ["a", "Dmel", "FBgn0000008", "FBgn0000014", "CG6741", ""],
       fb.tables), "a secondary id that is also a current id")
fb._tables.clear()
print("all checks passed")
PYEOF
python3 -I tryit.py
```

Expect **78** `ok` lines ending in `all checks passed` — 78 assertions from 73 call sites, one
of which is a six-case loop. **Wall-clock time is not quoted here**, because it is almost
entirely the 21 MB download and that varied from 20 to 193 seconds on this machine across two
days. What does not vary is the work: with the files already cached the 78 checks take about
**2.5 seconds of CPU** (three runs: 3.18, 3.05 and 3.20 s elapsed, 2.50–2.52 s user). Add your
own download time to that.

Every guard above was mutation-tested on 2026-12-19. **44 single-check mutations** — dropping a
raise, widening a predicate, narrowing a bound by one, returning an empty result instead of
raising, returning the pinned release instead of the manifest's, spelling a character class
`\d` instead of `[0-9]` — all 44 make this block fail.

Read 44 as the mutations chosen, not as coverage. The denominator worth knowing is the **78
assertions**, because a surviving mutation is an assertion that does not discriminate, and over
four rounds of review 16 of them did not. Each compound predicate was mutated one part at a
time, so no part rides on another: `remote_size()`'s status, digit-count, value-bound and
`Content-Type` checks separately, and the `Content-Type` check's `split`, `strip` and `lower`
separately.

**Sixteen checks across four rounds did not discriminate when first written, and every one
passed while the guard it named was dead.** Eight were test defects and eight were real defects
in the guards, three of those introduced by an earlier fix. The pattern is more useful than the
list, so here is the pattern, with the clearest instance of each:

- **A different guard answered first.** A stubbed unparsable manifest line was caught by the
  *no-entries* guard, not the line guard. A negative control has to be bad in exactly one way.
- **The stub never reached the guard.** The non-200 checks in `manifest()` and `remote_size()`
  are unreachable from a stubbed 404, because `urlopen` raises before any status is read; only
  a non-raising non-200, such as a 206, gets there.
- **The assertion tested the shape, not the value.** `current_release()` was asserted by the
  *form* of the id, so a version that ignored the manifest and returned the pinned release
  passed — on the one function whose job is to say you have fallen behind. Worse, the first
  fix asserted against `FB2027_01` while the pin was `FB2026_04`, which left the suffix
  untested: forcing the suffix to `_01` still passed. The stub is now `FB2027_03`, differing
  from the pin in every component.
- **The negative control was bad in the wrong way.** The pin check's only counter-example
  *removed* a path from the manifest. Both a checksum comparison and a bare path-membership
  test reject that, so the single property this design rests on — a pinned md5 equal to
  FlyBase's published md5 — was not pinned down. A path *present with a different checksum* is
  now asserted too.
- **The positive control did not cover the code it protected.** Nothing exercised `.strip()`
  on either header, so removing it passed while rejecting `application/gzip ; charset=binary`
  and a padded `Content-Length`. And `²` does not separate `[0-9]` from `\d` — `re` rejects it
  either way — so the ASCII-only intent was untested until `٣` was added, which `\d` accepts
  and `int()` reads as 3.
- **A fix that over-corrected.** Refusing a duplicate manifest path also refused a repeated
  *identical* line, which is no conflict; bounding `Content-Length` to 19 characters refused
  `00000000000000000123`, a valid 123-byte length, while still accepting 19 nines, which is
  past the `2**63` the bound was justified by. Both now assert the accepting direction as well.
- **The guarantee held on the path that was tested and not beside it.** `int()` was made safe,
  but `urllib` raises `UnicodeEncodeError` — also a `ValueError` — on a non-ASCII path, before
  any header exists. Both `manifest()` and `remote_size()` now name `UnicodeError`.

Both `Content-Type` spellings FlyBase actually serves are positive controls, so narrowing that
check cannot pass by refusing everything.

Two checks are deliberately not asserted, because asserting them would make the page fail for
the wrong reason:

- **That the *live* `current_release()` equals `RELEASE`.** When FB2026_05 ships, the pinned
  release still works and its counts are still exact; the page being one release behind is not
  a breakage. `## Try it` prints the live value instead, and the check that does fail loudly is
  the one on the pinned release's own manifest. The function's *behaviour* is asserted by
  value, against a stubbed manifest naming FB2027_01 — so the shape-only hole is closed without
  wiring an assertion to FlyBase's release schedule.
- **The read cap (`while got <= size`).** A body that runs past the pinned size also fails the
  md5 check, so removing the cap changes no result — confirmed on 2026-12-18 by removing it and
  re-running this block, which still passed. It is there to bound memory and disk, not to catch
  anything.

## Sources

- FlyBase About, licences and availability: https://wiki.flybase.org/wiki/FlyBase:About
- FlyBase file formats: https://wiki.flybase.org/wiki/FlyBase:Downloads_Overview
- Release files: https://s3ftp.flybase.org/releases/FB2026_04/precomputed_files/
- Release manifest, current release: https://s3ftp.flybase.org/releases/current/precomputed_files/md5sum.txt
- Marygold SJ et al. (2026) FlyBase: Development and metamorphosis into the Alliance.
  *Genetics* iyag247. doi:10.1093/genetics/iyag247. PMID 42932930.
- Öztürk-Çolak A et al. (2024) FlyBase: updates to the *Drosophila* genes and genomes database.
  *Genetics* 227:iyad211. PMID 38301657.
