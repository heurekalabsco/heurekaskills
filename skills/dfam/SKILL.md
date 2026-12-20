---
name: dfam
description: Look up transposable element and interspersed repeat families in Dfam 4.0 (CC0) — family records, TE classification, profile HMMs and consensus sequences by DF or DR accession, precomputed repeat annotation for a genome window, and release files discovered from the listing rather than guessed, keeping curated and uncurated families apart and checking every reply before it is used
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, genomics, transposable-elements, genomic-intervals, sequences]
covers: [dfam, transposable element, te, repeat family, repeat annotation, repeat masking, interspersed repeat, repeatmasker, repeatmodeler, sine, line, ltr, alu, alu element, mir, dna transposon, retrotransposon, satellite, tandem repeat, simple repeat, profile hmm, nhmmer, hmmer, famdb, consensus sequence, hg38, mm10, dm6, genome annotation, cc0]
papers: [PMID:42343465, PMID:33436076, PMID:26612867, PMID:23203985]
access: [open]
datasets: ["https://dfam.org/api/families/DF000000001", "https://dfam.org/api/families/DR000006958", "https://dfam.org/api/families/DF000000001/hmm?format=hmm", "https://dfam.org/api/families/DF000000001/sequence?format=fasta", "https://dfam.org/api/annotations?assembly=hg38&chrom=chr1&start=30000&end=120000&nrph=true", "https://dfam.org/api/families?limit=1&clade=9606", "https://dfam.org/api/taxa?name=Homo%20sapiens", https://www.dfam.org/releases/current/relnotes.txt, https://www.dfam.org/releases/current/families/README.txt, https://www.dfam.org/releases/current/families/FamDB/README.txt, https://www.dfam.org/releases/current/families/FamDB/dfam40.uncurated.consensus.0.h5.gz, https://www.dfam.org/releases/annotations/hg38_df40/masks/chr1.bed.bgz]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-20
  against: Dfam 4.0 released May 2026, read through the dfam.org API reporting version 6.0.0 and the current release tree on www.dfam.org / Python 3.14.6 standard library / macOS
  executed: 6
  unverified: 0
---

# Dfam — transposable element families, profile HMMs and genome repeat annotation

Dfam is the open database of **transposable element (TE) and interspersed repeat families**.
Each family has a stable accession, a **classification path** through a TE taxonomy, a
**consensus sequence**, a **profile HMM** built from a seed alignment, and the **clades** it has
been recorded in. Dfam also publishes **precomputed repeat annotation** for reference assemblies,
which is the part most pipelines actually need. Repeats are not a small correction: the merged
footprint of Dfam's curated, non-redundant family hits over one megabase of human chromosome 1
is **36.3%** of the window by alignment coordinates and 37.7% by the wider alignment envelope,
both computed below with each hit clipped to the window and recomputed by the `Try it` block on
every run, and unmasked TEs produce spurious alignments, false copy-number calls and regulatory
hits that are really Alu.

Release **4.0**, dated May 2026 by the API's own `/version` endpoint. Everything is **CC0**, with
no key and no account.

Two facts decide whether an answer out of Dfam means what you think it does. Both are measured
below rather than assumed, and both are enforced by the helper this page installs:

- **Curated (`DF`) and uncurated (`DR`) families are different evidence.** The API's default is
  curated-only and says so nowhere in the reply. Uncurated families are machine-generated and
  mostly carry no score threshold.
- **The release tree renames and prunes files between releases.** `Dfam.h5.gz` and
  `Dfam_curatedonly.h5.gz` both answered 404 on 2026-12-20. Nothing here hard-codes a filename;
  names come from the directory listing.

Next to the registry's neighbours: [`rfam`](../rfam/SKILL.md) covers **RNA** families with
covariance models and [`interpro`](../interpro/SKILL.md) covers **protein** families; Dfam is the
repeat side, and the only one of the three that answers *what should I mask before I align*.

## Terms of use

**CC0 1.0 — public domain dedication, commercial use stated outright.** There is no standalone
`LICENSE` or `COPYING` file anywhere in the download tree: `https://www.dfam.org/releases/current/`
holds only `apidocs/`, `families/`, `infrastructure/`, the marker file `RELEASE_DFAM_4_0`,
`relnotes.txt` and `userman.txt`. The grant is section 11 of the release notes, read on
2026-12-20 at `https://www.dfam.org/releases/current/relnotes.txt` (17,797 bytes, md5
`658e2efbedc9aa6b06bb0bd3414ffa75`):

> This database is free; you can redistribute it and/or modify it as you wish, under the terms
> of the CC0 1.0 license, a 'no copyright' license:
>
> The Dfam consortium has dedicated the work to the public domain, waiving all rights to the
> work worldwide under copyright law, including all related and neighboring rights, to the
> extent allowed by law.

and, in the next paragraph of the same file:

> You can copy, modify, distribute and perform the work, even for commercial purposes, all
> without asking permission. See Other Information below.

The copyright line above it reads `Copyright (C) 2015-2026 The Dfam consortium.`, and the same
section notes that CC0 does not touch patent or trademark rights and asks that use not imply
endorsement. `userman.txt` mentions copyright in passing and names no licence, so `relnotes.txt`
is the file to cite.

Nothing on this page needs an API key, an account or a click-through: every call below was made
unauthenticated.

## Two hostnames, one service

`families/README.txt` names the API as `http://dfam.org/api`, and the release tree's own internal
links point at `https://www.dfam.org/releases/`. Measured 2026-12-20, both hosts answered both
surfaces — six calls across the two hosts for `/api/families/DF000000001`,
`/releases/current/relnotes.txt` and `/releases/current/families/`, all 200, all with zero
redirects, and the two API replies the same length with the same ETag. This
page keeps to the documented split anyway, and the helper checks the URL the reply **arrived at**
rather than the one sent, so a future redirect is refused instead of followed quietly. It
compares the whole endpoint — scheme, host, port, path and query — and not the hostname alone,
because a redirect to a *different accession on the same host* answers 404 for a family that
exists, which is exactly the shape of "no such family".

A missing path under `/releases/` answers 404 with a 104,434-byte HTML page, and the app route
`https://dfam.org/apidocs` answers **200** with an HTML body of exactly the same length. Size
cannot separate the two; the content type can, which is why every door below checks it.

I found no rate limit: 40 sequential `/api/version` calls completed in 21.1 s, all 200, and no
reply carried a rate-limit or `Retry-After` header (the only headers were `Server`,
`X-Powered-By`, `ETag`, `Access-Control-Allow-Origin` and `X-XSS-Protection`). That is an absence
measured over 40 requests in one session, not a published policy — the helper still backs off on
429 and 5xx, and you should still batch politely.

## Curated and uncurated families

`families/README.txt` in the release tree states the split: HMM and EMBL products contain "*all*
Dfam families (DF [curated], and DR [uncurated])", and the `curated_only` products contain "DF
records only". The accession prefix is the marker. Two things that look like markers are not:

- **`curation_state_name` is not a proxy.** Measured 2026-12-20: `DF003447305` and `DF003894158`
  are curated-series accessions whose state reads `Submitted` — the same value every uncurated
  record carried. `Released` appeared on 8 of 8 sampled DF records from the low accession range
  and on none of the DR records, so the field tracks editorial progress, not the series.
- **A null `name` is not a proxy.** Of 160 sampled list rows, 100 had `name: null` — 80 uncurated
  and 20 curated (the curated ones were `DF0034473xx`, titled "Repetitive sequence family
  identified in *Heligmosomoides bakeri*"). Code that writes `rec["name"] or rec["accession"]`
  will relabel a quarter of the curated rows in that sample without saying so.

Three consequences worth carrying into an analysis:

**Counts.** `/api/families` defaults to curated families: `total_count` was **30,646** on
2026-12-20, against **7,627,663** with `include_raw=true`. The reply does not state which set it
described. The `/api/version` endpoint reported different figures for the same release on the
same day — `curated_families: 30621` and `total_families: 7627638`, each 25 lower — and
`relnotes.txt` section 3 says "7.6 million families across 6,549 taxa" where `/version` reports
`species: 6130`. Quote the surface you read, with the date, rather than "Dfam has N families".

**Score thresholds.** Over 50 records sampled across the accession range (25 DF, 25 DR), **0 of
25 uncurated records carried a gathering threshold, and 5 of 25 curated records did not
either**. `DR000006958`'s profile HMM carries no `GA`, `TC` or `NC` line at all, while
`DF000000001`'s carries all three at 32.86. A run that leans on `nhmmer --cut_ga` therefore has
no threshold to apply to those models, and that is true of some curated families too. The
threshold is a per-family fact to read off the record (`hmm_general_threshold`, or absent), not
a property of the library.

Two things follow, and only one of them is something this page measured.

- **Measured here:** the GA-less models. That is the paragraph above, and the `Try it` block
  checks `DR000006958`'s model for the absence of a `GA` line directly.
- **Read, not run:** what `nhmmer --cut_ga` does when it reaches one. I have no HMMER binary on
  the validating host and did not download a library to feed it, so no run here settled it. What
  HMMER's own source says, read on 2026-12-20 from `EddyRivasLab/hmmer`: in `src/p7_pipeline.c`,
  `p7_pli_NewModelThresholds()` fails with `eslEINVAL` and the message `GA bit thresholds
  unavailable on model %s` when GA thresholding is in force and `om->cutoff[p7_GA1]` is unset;
  in `src/nhmmer.c` the call site reads `status = p7_pli_NewModel(...); if (status == eslEINVAL)
  p7_Fail(info->pli->errbuf);`, and `p7_Fail` exits. On that reading `--cut_ga` over a library
  containing a GA-less model **aborts** rather than skipping the model — expect a refusal, not a
  silently smaller result set, and test it on your own build before relying on either.

**A GA is clade-bounded, even when it is there.** `userman.txt` defines `GA` as the "Search
threshold for generating the matches to the model when masking a genome for repetitive elements,
**when that genome agrees with the model specificity field**", and the `MS` field as the clade
"for which the GA (gathering threshold) score may be used as a masking threshold, with
reasonable expected false discovery rate". `DF000000001`'s model carries `MS    TaxId:40674
TaxName:Mammalia` and **246 `TH` lines**, each a per-taxon threshold of its own
(`TH    TaxId:9358; TaxName:Choloepus hoffmanni; GA:12.50; TC:32.17; NC:12.45; fdr:0.002;`) —
the single `GA 32.86` is not a species-neutral number. `userman.txt` says as much under `FR`: "an
FDR of 0.001 on the organism specified in the MS field does not ensure a similar FDR for all
other organisms."

**What the annotation came from.** Every record and every annotation row the helper returns
carries a `curation` field of `curated` or `uncurated`, taken from the accession prefix, and an
accession in neither series is refused rather than labelled.

## Setup

The helper is standard-library Python. This block writes it as `dfam.py` in the current
directory and refuses to overwrite an existing file.

```bash
if [ -e dfam.py ]; then echo "dfam.py already exists; not overwriting it" >&2; exit 1; fi
cat > dfam.py <<'PYEOF'
"""dfam.py - Dfam 4.0 (CC0) lookups and release downloads that check what came back.

Every reply is checked before it is used. NotFound means the not-found reply Dfam
was observed to give for the identifier asked for. Anything else - an HTTP error, an
HTML page served with status 200, an error delivered inside a 200 body, a partial
body, a redirect to another URL, a truncated gzip - raises DfamError, so a failed
instrument is never reported as "no such family" or "no repeats here".

Curation is read from the accession prefix: DF is curated, DR is uncurated
(families/README.txt: "DF [curated], and DR [uncurated]"). Every record and every
annotation row this module returns carries that label.
"""
import gzip, hashlib, http.client, io, json, math, os, re, tempfile, time, zlib
import urllib.error, urllib.parse, urllib.request

API_HOST = "dfam.org"            # serves /api
FILE_HOST = "www.dfam.org"       # serves /releases
API = f"https://{API_HOST}/api"
RELEASES = f"https://{FILE_HOST}/releases"
UA = "heurekaskills-dfam/1.0 (+https://heurekaskills.com/dfam/)"
TIMEOUT = 300
TRIES = 5
RETRY = (429, 500, 502, 503, 504)
# MAX_BYTES bounds what this module holds IN MEMORY - API replies, directory listings,
# checksum sidecars. It is not a limit on a file: download() streams to disk and caps
# nothing, because the smallest HMM shard measured 3,091,266,848 bytes on 2026-12-20.
# The largest reply read into memory by anything on this page measured 745,843 bytes on
# 2026-12-20 - the /annotations window for hg38 chr1:30000-120000 with nrph=false. The
# largest directory listing was 31,850 bytes (families/FamDB/). Nothing re-checks either
# figure on every run.
MAX_BYTES = 64 * 1024 * 1024
MAX_RANGE = 1_000_000            # /annotations: 1_000_001 answers 400 "Requested range is too long."
PAGE = 500                       # /families rows per request when paging
MAX_ROWS = 5000                  # most rows families_in enumerates without an explicit limit
ACC_RE = re.compile(r"\A(DF|DR)\d{9}\Z")
CURATION = {"DF": "curated", "DR": "uncurated"}
INDEX_ROW = re.compile(r'<a href="([^"?/][^"]*)">[^<]*</a>\s+(\S+ \S+)\s+(\d+)\s*$', re.M)
RELEASE_MARKER = re.compile(r"\ARELEASE_DFAM_(\d+)_(\d+)\Z")
NODE_LINE = re.compile(r"\A\s+(\d+)\s+\S")
SHARD_RE = re.compile(r"\ADfam-(\d+)\.hmm\.gz\Z")
# /annotations' own two not-found sentences, measured 2026-12-20: an unknown sequence in a
# known assembly, and an unknown assembly. A 404 body in neither shape did not come from
# this endpoint's own answer about an assembly, whatever its status says.
NOT_FOUND_404 = re.compile(r"\A(?:Sequence (?P<seq>\S+) Not Found In Assembly (?P<asm1>\S+)"
                           r"|Assembly (?P<asm2>\S+) Not Found)\Z")


class DfamError(Exception):
    """A request failed, or Dfam's reply was not in a shape this module can trust."""


class NotFound(DfamError):
    """The reply Dfam gives for an identifier it does not hold."""


def _no_dups(pairs):
    keys = [k for k, _ in pairs]
    if len(keys) != len(set(keys)):
        raise ValueError(f"duplicate JSON key in {keys}")
    return dict(pairs)


def _need(cond, url, what):
    if not cond:
        raise DfamError(f"{url}: {what}")


def _endpoint(u):
    """The part of a URL a reply has to come back from. Host alone is not enough: a
    redirect to another family's endpoint on the same host answers 404 for an accession
    that exists, which would read as "no such family"."""
    p = urllib.parse.urlsplit(u)
    return (p.scheme, p.hostname, p.port, p.path, p.query)


def _open_stream(url, accept, extra=None):
    """Open one GET. Returns (status, headers, final url, reader); the body is NOT read
    here, so a caller that must not hold a file in memory can stream it instead.
    urlopen raises outside 200-299, so an error reply is unwrapped back into the same
    four values rather than left as an exception - its body still has to be checked."""
    headers = {"Accept": accept, "User-Agent": UA}
    if extra:
        headers.update(extra)
    req = urllib.request.Request(url, headers=headers)
    try:
        r = urllib.request.urlopen(req, timeout=TIMEOUT)
        return r.status, r.headers, r.url, r
    except urllib.error.HTTPError as e:
        # The error body is read here, inside the except clause, and handed back as bytes:
        # urllib's HTTPError owns the response and closes it when the clause ends, so a
        # reader passed out raw reads as empty - and an empty body is exactly what Dfam's
        # not-found reply looks like. An error page is never streamed to disk anyway.
        body = e.read(MAX_BYTES + 1) if e.fp else b""
        return (e.code, e.headers if e.headers is not None else {},
                getattr(e, "url", url) or url, io.BytesIO(body))


def _declared_length(url, headers):
    """The reply's own Content-Length as an int, or None when it declared none.

    A header that is present but is not a plain byte count is refused rather than
    waived. `+400` fails str.isdigit() while http.client reads it as 400, so a waiver
    on non-digit values skips the length comparison on exactly the reply that
    misdeclared its length - the short-read case this check exists for. One function
    serves both doors: the in-memory read below and the streamed read in _stream.
    """
    n = headers.get("Content-Length")
    if n is None:
        return None
    try:
        declared = int(str(n).strip())
    except (TypeError, ValueError):
        declared = -1
    _need(declared >= 0, url, f"Content-Length is not a byte count: {n!r}")
    return declared


def _short_read(url, headers, got):
    """Bytes still owed against the reply's own Content-Length, or 0."""
    declared = _declared_length(url, headers)
    if declared is None or got > MAX_BYTES:
        return 0
    return declared - got


def _fetch(url, accept, extra=None):
    """One GET read into memory, at most MAX_BYTES + 1 bytes.
    Returns (status, content type, body, final url).

    The declared-length check runs on EVERY status, not only on a success. A 404 that
    declares 400 bytes and delivers two is a failed request, and reading that body as
    Dfam's empty not-found reply would turn a failed instrument into "no such family".
    """
    status, headers, final, reader = _open_stream(url, accept, extra)
    try:
        # read at most MAX_BYTES + 1: the cap has to bound what is HELD, not only what is
        # accepted. An unbounded read() would hand the same refusal back to the caller
        # after pulling the whole oversized body into memory first.
        body = reader.read(MAX_BYTES + 1)
    finally:
        reader.close()
    owed = _short_read(url, headers, len(body))
    if owed:
        raise http.client.IncompleteRead(body, owed)          # retried by _get
    return status, headers.get("Content-Type", "") or "", body, final


def _get(url, accept, tries=None, extra=None):
    """Returns (status, lowercase content type, body). Retries 429 and 5xx.

    A reply that arrives from a different URL than the one asked for is refused: a guard
    on the URL sent cannot see a redirect, so this one compares scheme, host, port, path
    and query of the URL arrived at.
    """
    tries = TRIES if tries is None else tries
    if type(tries) is not int or tries < 1:
        raise ValueError(f"tries must be a positive integer, not {tries!r}")
    for i in range(tries):
        try:
            status, ctype, body, final = _fetch(url, accept, extra)
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i + 1 < tries:
                time.sleep(2 * (i + 1))
                continue
            raise DfamError(f"{url}: request failed: {e}") from e
        _need(_endpoint(final) == _endpoint(url), url,
              f"reply arrived from {final!r}, not the URL requested")
        _need(len(body) <= MAX_BYTES, url, f"reply larger than {MAX_BYTES} bytes")
        if status in RETRY and i + 1 < tries:
            time.sleep(2 * (i + 1))
            continue
        return status, ctype.split(";")[0].strip().lower(), body


def _stream(url, accept, out, chunk=1 << 20, tries=None):
    """GET one URL straight into `out`, hashing as it goes. Returns (bytes, md5 hex).

    No whole-body cap: MAX_BYTES bounds what this module holds in memory, and the
    release files are far past any memory bound, so they are streamed rather than
    refused. A partial reply (HTTP 206) carries a 2xx status and urlopen does not raise
    for it, so the status is checked here explicitly.
    """
    tries = TRIES if tries is None else tries
    if type(tries) is not int or tries < 1:
        raise ValueError(f"tries must be a positive integer, not {tries!r}")
    for i in range(tries):
        reader = None
        try:
            # inside the try: a refused connection or a DNS failure here is a failed transfer
            # like any other, and must leave as DfamError rather than a raw URLError
            status, headers, final, reader = _open_stream(url, accept)
            if status in RETRY and i + 1 < tries:
                time.sleep(2 * (i + 1))
                continue
            _need(_endpoint(final) == _endpoint(url), url,
                  f"reply arrived from {final!r}, not the URL requested")
            _need(status == 200, url, f"HTTP {status} - a partial or redirected body is not the file")
            ctype = (headers.get("Content-Type", "") or "").split(";")[0].strip().lower()
            _need(ctype != "text/html", url, "served HTML, not the file")
            out.seek(0)
            out.truncate()
            h, n = hashlib.md5(), 0
            while True:
                buf = reader.read(chunk)
                if not buf:
                    break
                out.write(buf)
                h.update(buf)
                n += len(buf)
            declared = _declared_length(url, headers)
            _need(declared is None or n == declared, url,
                  f"{n} bytes arrived against a declared Content-Length of {declared}")
            return n, h.hexdigest()
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i + 1 < tries:
                time.sleep(2 * (i + 1))
                continue
            raise DfamError(f"{url}: transfer failed: {e}") from e
        finally:
            if reader is not None:
                reader.close()


def _json(url, status, body, code_required=False):
    """Parse an API body, refusing an error delivered inside it. /annotations and /taxa
    both carry their own `code` field; a 200 whose body says `code: 503` is a failure
    wearing a success, not a clean empty window.

    `code_required` is for the endpoints measured to send that field on every reply. A
    check that only runs when the field is present is skipped by a reply that drops it,
    which is the same reply with the evidence removed - `{"taxa": [], "message": "backend
    unavailable"}` under HTTP 200 would read as a taxon Dfam does not hold. /families
    carries no `code` at all, so its callers leave this False and the field is checked
    only if it turns up.
    """
    try:
        data = json.loads(body.decode("utf-8"), object_pairs_hook=_no_dups)
    except (UnicodeDecodeError, ValueError) as e:
        raise DfamError(f"{url}: HTTP {status}, malformed JSON") from e
    if isinstance(data, dict) and (code_required or "code" in data):
        got = data.get("code")
        _need(got == status, url,
              f"HTTP {status} with code {got!r} in the body - an error delivered inside a "
              f"reply is not an answer, and a reply of this kind that carries no code of "
              f"its own is not one either")
    return data


def _api_json(path, code_required=False):
    """GET an API path. Returns (status, parsed, url). 404 is returned, not raised: the
    not-found reply is JSON and the caller decides what it means."""
    url = API + path
    status, ctype, body = _get(url, "application/json")
    _need(ctype == "application/json", url,
          f"HTTP {status}, expected JSON, got {ctype or 'no content type'} ({len(body)} bytes)")
    return status, _json(url, status, body, code_required), url


def _api_text(path):
    url = API + path
    status, ctype, body = _get(url, "text/plain")
    _need(status == 200, url, f"HTTP {status}")
    _need(ctype == "text/plain", url,
          f"expected text/plain, got {ctype or 'no content type'} ({len(body)} bytes)")
    try:
        text = body.decode("utf-8")
    except UnicodeDecodeError as e:
        raise DfamError(f"{url}: body is not UTF-8") from e
    _need(not text.lstrip().startswith("<"), url, "body is markup, not a plain-text record")
    return text, url


def _query(params):
    """Percent-encoded query string. urlencode's default '+' for a space is rejected by
    Dfam with 400 "Parameter 'clade' must be url encoded", so spaces must be %20."""
    return urllib.parse.urlencode(params, quote_via=urllib.parse.quote)


def canonical(ref):
    """Canonical Dfam accession. Dfam itself accepted df000000001 and DF000000001 alike
    on 2026-12-20, so case is normalised here rather than relied on; the digit count is
    not negotiable (DF00000001 and DF0000000001 both answer 404)."""
    if not isinstance(ref, str) or ref != ref.strip() or not ref:
        raise ValueError(f"not a Dfam accession: {ref!r}")
    acc = ref.upper()
    if not ACC_RE.match(acc):
        raise ValueError(f"not a Dfam accession (DF or DR plus 9 digits): {ref!r}")
    return acc


def family(ref):
    """One family record, checked field by field against the accession asked for."""
    acc = canonical(ref)
    status, data, url = _api_json(f"/families/{acc}")
    if status == 404:
        _need(data == {}, url, f"HTTP 404 whose body is not Dfam's empty not-found "
                               f"reply: {json.dumps(data)[:120]}")
        raise NotFound(f"no Dfam family {acc}")
    _need(status == 200, url, f"HTTP {status}")
    _need(isinstance(data, dict), url, "reply is not an object")
    _need(data.get("accession") == acc, url, f"asked for {acc}, got {data.get('accession')!r}")
    ver = data.get("version")
    _need(type(ver) is int and ver >= 1, url, f"version is not a positive integer: {ver!r}")
    length = data.get("length")
    _need(type(length) is int and length >= 1, url, f"length is not a positive integer: {length!r}")
    ga = data.get("hmm_general_threshold")
    _need(ga is None or (type(ga) in (int, float) and math.isfinite(ga)), url,
          f"gathering threshold is neither absent nor a finite number: {ga!r}")
    cls = data.get("classification")
    _need(isinstance(cls, str) and cls.startswith("root;"), url,
          f"classification is not a root-anchored path: {cls!r:.80}")
    clades = data.get("clades")
    _need(isinstance(clades, list) and all(isinstance(c, str) and c.startswith("root;") for c in clades),
          url, "clades is not a list of root-anchored paths")
    cons = data.get("consensus_sequence")
    _need(isinstance(cons, str) and len(cons) == length, url,
          f"consensus sequence is {len(cons) if isinstance(cons, str) else type(cons).__name__}, "
          f"not the declared length {length}")
    return {"accession": acc, "curation": CURATION[acc[:2]], "version": ver,
            "name": data.get("name"), "title": data.get("title"),
            "length": length, "repeat_type": data.get("repeat_type_name"),
            "repeat_subtype": data.get("repeat_subtype_name"), "classification": cls,
            "clades": clades, "gathering_threshold": ga, "consensus": cons,
            "curation_state": data.get("curation_state_name"),
            "description": data.get("description"), "author": data.get("author")}


def _hmm_parse(text):
    """(header fields, model body lines) of an HMMER3 text model."""
    lines = text.splitlines()
    hdr, cut = {}, len(lines)
    for i, line in enumerate(lines):
        if line == "HMM" or line.startswith("HMM "):
            cut = i
            break
        m = re.match(r"\A([A-Z]{2,5})\s+(.*)\Z", line)
        if m:
            hdr.setdefault(m.group(1), m.group(2).strip())
    return hdr, lines[cut + 1:]


def _score(f):
    """An HMMER3 score field: a finite number, or '*' for 'cannot happen'.

    `nan` and `inf` satisfy float() and are not scores. HMMER writes '*' for a transition
    that cannot happen and a finite number everywhere else, so a NaN in a transition field
    is a broken model rather than a model saying something.
    """
    if f == "*":
        return True
    try:
        return math.isfinite(float(f))
    except ValueError:
        return False


def _hmm_body_lines(body):
    """A model body with the lines HMMER's own reader passes over removed.

    Easel's line reader (esl_fileparser.c) skips blank lines and lines starting with its
    comment character, so a blank or '#' line between a match-state line and its insert
    line is whitespace, not a truncated node. Dfam was not observed to serve that variant
    on 2026-12-20, but a parser stricter than HMMER's would refuse a model HMMER loads,
    and this module's job is to refuse replies Dfam could not have meant - not valid ones.
    """
    return [l for l in body if l.strip() and not l.lstrip().startswith("#")]


def _hmm_nodes(body):
    """(node number, the three lines of that node) for each match state in a model body.

    An HMMER3 node is three lines: match emissions, insert emissions, state transitions.
    Counting the numbered first lines establishes the NUMBERING only - a reply holding
    262 bare node numbers and nothing else has the right count. The triples come back
    with it so the caller can check that each declared position carries values.
    """
    lines = _hmm_body_lines(body)
    out = []
    for i, line in enumerate(lines):
        m = NODE_LINE.match(line)
        if m:
            out.append((int(m.group(1)), lines[i:i + 3]))
    return out


def _hmm_prologue(body):
    """The lines between a model's transition-key line and its first match state.

    HMMER3 writes an optional COMPO line there, then the node-zero insert emissions and the
    begin-state transitions. p7_hmmfile.c reads those last two unconditionally, so a model
    without them is not one HMMER will load - and neither a header check nor a node count
    can see that they are gone.
    """
    out = []
    for line in _hmm_body_lines(body)[1:]:
        if NODE_LINE.match(line):
            break
        out.append(line)
    return out


def profile_hmm(ref):
    """The family's profile HMM as HMMER3 text, with (record, text).

    A truncated HMM ends on a complete line, so length proves nothing: the checks are
    the '//' terminator, exactly one model, the model's own ACC, LENG and GA against the
    record, and one complete match-state node per declared position - a header with the
    right ACC, LENG and GA followed straight by '//' is a model with no matrix at all.
    `format` is required and lowercase - `HMM` answers 400.

    What the node check establishes and what it does not: each of the LENG positions is
    present, in order, and carries four match emission scores, four insert emission
    scores and seven state transitions, every one of them a FINITE number or HMMER's '*'
    (a bare float() accepts 'nan', which is not a score). Before the first position, the
    node-zero insert emissions and the begin-state transitions have to be there too -
    HMMER reads both unconditionally and a model without them will not load, which neither
    the header nor the node count shows. That refuses a numbered skeleton with no values in
    it. It does NOT establish that the numbers are the ones Dfam built from the seed
    alignment, or that nhmmer will score anything sensibly with them; nothing short of
    running HMMER would, and there is no HMMER binary here.
    """
    fam = family(ref)
    acc = fam["accession"]
    text, url = _api_text(f"/families/{acc}/hmm?{_query({'format': 'hmm'})}")
    lines = text.splitlines()
    _need(lines and lines[0].startswith("HMMER3/"), url,
          f"does not begin with a HMMER3 header: {lines[0][:60]!r}" if lines else "empty reply")
    _need(lines[-1] == "//", url, "does not end with the HMMER '//' terminator - truncated")
    _need(sum(1 for l in lines if l == "//") == 1, url, "holds more than one model")
    hdr, body = _hmm_parse(text)
    want = f"{acc}.{fam['version']}"
    _need(hdr.get("ACC") == want, url, f"model ACC is {hdr.get('ACC')!r}, not {want}")
    _need(hdr.get("LENG") == str(fam["length"]), url,
          f"model LENG is {hdr.get('LENG')!r}, not the record's {fam['length']}")
    _need(hdr.get("ALPH") == "DNA", url, f"model alphabet is {hdr.get('ALPH')!r}, not DNA")
    nodes = _hmm_nodes(body)
    numbers = [n for n, _ in nodes]
    _need(numbers == list(range(1, fam["length"] + 1)), url,
          f"model carries {len(nodes)} match states numbered "
          f"{numbers[:1] or ['-']}..{numbers[-1:] or ['-']}, not 1..{fam['length']} as its "
          f"own LENG declares")
    pro = [l for l in _hmm_prologue(body) if l.split()[:1] != ["COMPO"]]
    _need(len(pro) == 2
          and len(pro[0].split()) == 4 and all(_score(f) for f in pro[0].split())
          and len(pro[1].split()) == 7 and all(_score(f) for f in pro[1].split()), url,
          f"the model has no node-zero insert emissions and begin-state transitions before "
          f"its first match state: {pro!r:.140} - HMMER reads both unconditionally, and "
          f"neither the header nor the node count shows them missing")
    for n, trio in nodes:
        _need(len(trio) == 3, url,
              f"match state {n} has no insert and transition lines after it - the model "
              f"ends mid-node")
        em, ins, tr = (l.split() for l in trio)
        _need(len(em) >= 5 and all(_score(f) for f in em[1:5]), url,
              f"match state {n} carries no match emission scores: {trio[0][:70]!r}")
        _need(len(ins) == 4 and all(_score(f) for f in ins), url,
              f"match state {n} is not followed by four insert emission scores, each a "
              f"finite number or '*': {trio[1][:70]!r}")
        _need(len(tr) == 7 and all(_score(f) for f in tr), url,
              f"match state {n} is not followed by seven state transitions, each a finite "
              f"number or '*': {trio[2][:70]!r}")
    ga = hdr.get("GA")
    if fam["gathering_threshold"] is None:
        _need(ga is None, url, f"model carries GA {ga!r} but the record reports no gathering threshold")
    else:
        _need(ga is not None, url,
              f"model carries no GA line but the record reports {fam['gathering_threshold']}")
        try:
            ga_val = float(ga.rstrip(";").split()[0])
        except (ValueError, IndexError) as e:
            raise DfamError(f"{url}: model GA {ga!r} is not a number") from e
        _need(ga_val == fam["gathering_threshold"], url,
              f"model GA {ga_val} does not match the record's {fam['gathering_threshold']}")
    return fam, text


def consensus_fasta(ref):
    """The family's consensus as FASTA, cross-checked against the record's own copy.

    The header is '>ACCESSION.VERSION' plus a name when the family has one; uncurated
    families usually have none, so the name is never assumed.
    """
    fam = family(ref)
    acc = fam["accession"]
    text, url = _api_text(f"/families/{acc}/sequence?{_query({'format': 'fasta'})}")
    lines = text.splitlines()
    _need(len(lines) >= 2 and lines[0].startswith(">"), url, "not a FASTA record")
    head = lines[0][1:].split(None, 1)
    _need(head and head[0] == f"{acc}.{fam['version']}", url,
          f"FASTA names {head[0] if head else ''!r}, not {acc}.{fam['version']}")
    if fam["name"] is not None:
        _need(len(head) == 2 and head[1] == fam["name"], url,
              f"FASTA description is {head[1:]!r}, not the record's name {fam['name']!r}")
    seq = "".join(lines[1:]).strip()
    _need(len(seq) == fam["length"], url,
          f"sequence is {len(seq)} bases, not the declared {fam['length']}")
    _need(seq == fam["consensus"], url, "sequence differs from the record's consensus_sequence")
    return fam, text


def taxon(name):
    """Resolve a species name to one NCBI taxon id Dfam knows.

    /taxa?name= is a substring search that answers 200 for almost anything - 'Zzz' matches
    'Alternaria sp. zzz1740' - so an exact match is required rather than the first row.
    Every row is checked before the match: the API's own schema makes `id` and `name`
    required, and a row missing its name - or carrying an empty one, which no taxon has
    and no requested name can equal - is a malformed reply, not a taxon Dfam lacks. Every
    /taxa reply measured carried `code: 200`, so that field is required here too: a reply
    that drops it along with the taxa would otherwise read as a name Dfam does not hold.
    """
    if not isinstance(name, str) or not name.strip():
        raise ValueError(f"not a taxon name: {name!r}")
    status, data, url = _api_json(f"/taxa?{_query({'name': name})}", code_required=True)
    _need(status == 200 and isinstance(data, dict) and isinstance(data.get("taxa"), list), url,
          f"HTTP {status} or no 'taxa' list")
    for t in data["taxa"]:
        _need(isinstance(t, dict), url,
              f"a taxon row is not an object: {json.dumps(t)[:120]}")
        _need(isinstance(t.get("name"), str) and t["name"].strip()
              and type(t.get("id")) is int and t["id"] >= 1, url,
              f"a taxon row is not an {{id, name}} pair: {json.dumps(t)[:120]}")
    exact = [t for t in data["taxa"] if t["name"].lower() == name.strip().lower()]
    if not exact:
        raise NotFound(f"Dfam knows no taxon named {name!r} "
                       f"(nearest: {[t['name'] for t in data['taxa'][:3]]})")
    _need(len(exact) == 1, url, f"{len(exact)} taxa share the name {name!r}")
    return exact[0]["id"], exact[0]["name"]


RELATIVES = (None, "ancestors", "descendants", "both")


def _clade_params(clade_id=None, include_uncurated=False, relatives=None):
    if relatives not in RELATIVES:
        raise ValueError(f"relatives must be one of {RELATIVES}, not {relatives!r}")
    params = {}
    if include_uncurated:
        params["include_raw"] = "true"
    if clade_id is not None:
        params["clade"] = str(clade_id)
        if relatives is not None:
            params["clade_relatives"] = relatives
    return params


def family_count(clade_id=None, include_uncurated=False, relatives=None):
    """total_count from /families. With no clade this is the whole release.

    Dfam's default is curated families only; include_uncurated adds the DR records.

    The count is checked against the page it arrived with. Asked for one row, /families
    returned exactly one row whenever total_count was positive and none when it was zero,
    on every clade measured 2026-12-20. A reply declaring `total_count: 0` while carrying
    a result row contradicts itself, and taking the zero turns a populated clade into an
    empty one that reports itself complete.
    """
    params = {"limit": 1, **_clade_params(clade_id, include_uncurated, relatives)}
    status, data, url = _api_json(f"/families?{_query(params)}")
    _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
    total = data.get("total_count")
    _need(type(total) is int and total >= 0, url, f"total_count is not a count: {total!r}")
    rows = data.get("results")
    _need(isinstance(rows, list), url, f"no 'results' list beside total_count {total}")
    _need(len(rows) == min(1, total), url,
          f"total_count is {total} but the one-row page beside it carries {len(rows)} rows - "
          f"a count that contradicts its own page is not a count")
    # one row is only corroboration if it is a family: `results: [null]` has length 1 and
    # says nothing about whether the count is real
    _need(all(isinstance(r, dict) and isinstance(r.get("accession"), str) for r in rows), url,
          f"the one-row page beside total_count {total} carries no family record: "
          f"{json.dumps(rows)[:120]}")
    return total


def _at_rank(paths, tname):
    """True when a row's clade paths place it at the taxon itself - some path ends there.
    The same predicate decides the at-rank mode in families_in and accepts the row
    _lineage reads the lineage off, so the two cannot disagree about what 'at the rank'
    means."""
    low = tname.lower()
    return any(p and p[-1] == low for p in paths)


def _lineage(tid, tname, include_uncurated):
    """The taxon's own clade path, read off a family assigned at that rank - a separate
    request, so the rows checked against it are not the rows it came from. None if Dfam
    has no family at the rank, in which case no row-level lineage check is possible.

    The probe asks for the at-rank mode, so only a row that passes the at-rank predicate
    is accepted: an earlier version took any path with the taxon's name somewhere in it
    and truncated there, which let a row assigned under some other lineage supply a
    fabricated path for every later row to be checked against. The residual is named in
    the page: the lineage still comes from one family's own clade path, so a reply that
    substitutes the probe AND every row checked against it is not caught here.

    None has to mean "Dfam has no family at this rank", so the probe's own count and page
    are required to agree before it is read that way. A reply declaring three families at
    the rank and sending no row is a failed probe, and returning None for it would leave
    every row unchecked under a result that says complete.
    """
    params = {"limit": 1, **_clade_params(tid, include_uncurated, None)}
    status, data, url = _api_json(f"/families?{_query(params)}")
    _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
    total = data.get("total_count")
    _need(type(total) is int and total >= 0, url, f"total_count is not a count: {total!r}")
    rows = data.get("results")
    _need(isinstance(rows, list), url, f"no 'results' list beside total_count {total}")
    _need(len(rows) == min(1, total), url,
          f"the at-rank probe declares {total} families and carries {len(rows)} rows - a probe "
          f"that sends no row while declaring {total} would read as 'no family at this rank' "
          f"and leave every row unchecked")
    for r in rows:
        if not isinstance(r, dict):
            continue
        clades = r.get("clades")
        paths = [[p.lower() for p in c.split(";")]
                 for c in clades if isinstance(c, str)] if isinstance(clades, list) else []
        if _at_rank(paths, tname):
            return next(p for p in paths if p and p[-1] == tname.lower())
    return None


def _one_lineage(rows_paths):
    """(the deepest clade path every row sits on, the rows that do not sit on it).

    Under clade_relatives=ancestors every family returned is assigned to a taxon on one
    root-to-taxon path, so some path of every row is a prefix of the deepest of them. A
    family may carry SEVERAL clade paths and only one of them need be the ancestral
    assignment: measured 2026-12-20 on the 1,403 curated families of the human lineage, 12
    carry more than one and DF000000891 carries seven, of which exactly one (Primates) is
    on that lineage. Picking one path per row as the rows arrive - the longest that fits
    what came before, as an earlier revision did - makes the verdict depend on the order
    the rows arrive in: with DF000000891 moved to the front of the same 1,403 live rows,
    that guard refused DF000000002, an ordinary Mammalia family. This takes the deepest
    path every row can sit under, so the answer does not depend on the order.

    The candidates are the distinct paths themselves (29 of them over those 1,403 rows),
    because the deepest qualifying path is one of the paths in hand.
    """
    cands = sorted({tuple(p) for _, paths in rows_paths for p in paths}, key=len, reverse=True)
    for d in cands:
        if all(any(tuple(p) == d[:len(p)] for p in paths) for _, paths in rows_paths):
            return list(d), []
    best = (list(cands[0]), None)          # no path fits every row: report the closest
    for d in cands:
        off = [acc for acc, paths in rows_paths
               if not any(tuple(p) == d[:len(p)] for p in paths)]
        if best[1] is None or len(off) < len(best[1]):
            best = (list(d), off)
        if len(off) <= 1:
            break                          # the loop above found none with zero rows off
    return best


def families_in(species, relatives=None, include_uncurated=False, limit=None):
    """Families Dfam assigns to one species.

    `relatives` is Dfam's clade_relatives. None lists only families assigned at the taxon
    itself; 'ancestors' or 'both' adds every family assigned further up the lineage, which
    is what a genome is actually masked with. Measured 2026-12-20, curated only: Homo
    sapiens 52 at the taxon against 1403 with ancestors, Mus musculus 28 against 1362.

    limit=None takes every family the total declares, paged through /families?start= in
    blocks of PAGE; a total above MAX_ROWS is refused with the number it would have needed
    rather than answered with a silently partial list. An explicit limit asks for that
    many rows and says so in `complete`.

    Each row is checked against the mode it was asked for, not merely against the taxon
    name appearing somewhere in its path: a family assigned to Homo sapiens
    neanderthalensis is not a Homo sapiens family, and under 'ancestors' it is not an
    ancestor either. Accessions must be distinct - two copies of one family are not two
    families.

    `rows_checked` says whether every row was checked against the taxon's own lineage,
    which needs a family assigned at the rank to read that lineage off; Dfam has none for
    many species. Under 'ancestors' a second check runs either way and is not optional:
    all ancestors of one taxon lie on one path, so there must be one path every row sits
    on, and a row from another lineage sits on none of them. That check is made over the
    whole set once the rows are in, not row by row as they arrive, because a family can
    carry several clade paths and choosing one per row makes the verdict depend on the
    order Dfam happens to return them in. Under 'descendants' and 'both' there is no such
    single path, so for those two modes `rows_checked=False` means the rows carry no
    row-level check at all - read it before trusting the list.

    An unrecognised clade is silently dropped by the API rather than refused - 'Zzz'
    answered with the unfiltered total on 2026-12-20 - so the name is resolved to a taxon
    id first, and the filtered total is required to differ from the unfiltered one.
    """
    if limit is not None and (type(limit) is not int or limit < 0):
        raise ValueError(f"limit must be a non-negative integer or None, not {limit!r}")
    tid, tname = taxon(species)
    unfiltered = family_count(None, include_uncurated)
    total = family_count(tid, include_uncurated, relatives)
    _need(total != unfiltered, f"{API}/families",
          f"clade {tid} ({tname}) returned the unfiltered total {total} - the filter did not apply")
    lineage = _lineage(tid, tname, include_uncurated) if relatives is not None else None
    if limit is None:
        if total > MAX_ROWS:
            raise DfamError(f"{API}/families: {tname} ({tid}) has {total} families at this "
                            f"setting; pass limit={total} to take them all, or a smaller limit "
                            f"for a page - this call enumerates at most {MAX_ROWS} rows without "
                            f"an explicit limit")
        want = total
    else:
        want = min(total, limit)
    out, seen, start, url = [], set(), 0, f"{API}/families"
    anc = []                       # (accession, clade paths) per row, under 'ancestors'
    # The loop is bounded by construction rather than by a request budget. Every request
    # that gets past the empty-page guard below appends at least one row, so `want`
    # requests is the most any working server can need - one new row per page - and a
    # `for` over that range cannot refuse a server that is slow but advancing. An earlier
    # revision budgeted two requests per block plus two and refused five one-row pages
    # that were each making real progress, which is the error-as-absence defect pointing
    # the other way. The bound is also the second lock on the empty-page door: with that
    # guard removed the loop stops after `want` requests and the assertion below it fails,
    # instead of asking Dfam for the same page forever.
    for _ in range(want):
        if len(out) >= want:
            break
        params = {"limit": min(PAGE, want - len(out)), "start": start,
                  **_clade_params(tid, include_uncurated, relatives)}
        status, data, url = _api_json(f"/families?{_query(params)}")
        _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
        _need(data.get("total_count") == total, url,
              f"total_count moved between calls: {total} then {data.get('total_count')}")
        rows = data.get("results")
        _need(isinstance(rows, list), url, "no 'results' list")
        _need(rows, url, f"page from row {start} is empty with {len(out)} of {want} rows in hand")
        _need(len(rows) <= params["limit"], url,
              f"{len(rows)} rows for a limit of {params['limit']}")
        for r in rows:
            _need(isinstance(r, dict), url, "a result row is not an object")
            acc = r.get("accession")
            _need(isinstance(acc, str) and ACC_RE.match(acc), url, f"bad accession {acc!r}")
            _need(acc not in seen, url, f"{acc} was delivered twice - two copies of one "
                                        f"family are not two families")
            seen.add(acc)
            clades = r.get("clades")
            _need(isinstance(clades, list) and clades
                  and all(isinstance(c, str) for c in clades), url, f"{acc}: no clades")
            paths = [[p.lower() for p in c.split(";")] for c in clades]
            if relatives is None:
                _need(_at_rank(paths, tname), url,
                      f"{acc} is not assigned to {tname} itself: {clades[0][:120]!r}")
            else:
                if relatives == "ancestors":
                    # Every ancestor of one taxon lies on one root-to-taxon path, so there is
                    # one path every ancestral row sits on and a row from somewhere else sits
                    # on none. That holds whether or not the at-rank probe found a lineage -
                    # it does not for a species with no families of its own (Bos taurus and
                    # Pan troglodytes both answered 0 at the rank and several hundred on the
                    # lineage on 2026-12-20, so refusing that case would refuse ordinary use).
                    # The rows are collected here and checked as a set after the loop: a
                    # family can carry several clade paths, and choosing one per row as the
                    # rows arrive makes the verdict depend on the order they arrive in.
                    anc.append((acc, paths))
                if lineage is not None:
                    # an ancestral family sits above the taxon, so its path is a prefix of the
                    # taxon's own lineage; a descendant's path extends past it. With no family
                    # at the rank there is no lineage to check against.
                    up = any(p == lineage[:len(p)] for p in paths)
                    down = any(lineage == p[:len(lineage)] for p in paths)
                    hit = {"ancestors": up, "descendants": down, "both": up or down}[relatives]
                    _need(hit, url, f"{acc} is not on {tname}'s lineage under clade_relatives="
                                    f"{relatives}: {clades[0][:120]!r}")
            if not include_uncurated:
                _need(acc.startswith("DF"), url,
                      f"{acc} is uncurated but include_raw was not asked for")
            out.append({"accession": acc, "curation": CURATION[acc[:2]], "name": r.get("name"),
                        "title": r.get("title"), "length": r.get("length"),
                        "repeat_type": r.get("repeat_type_name")})
            if len(out) == want:
                break
        start += len(rows)
    # This cannot fail while the empty-page guard above stands: every page that gets past
    # it appends at least one row, so `want` iterations deliver `want` rows. It is the
    # backstop that makes the bounded loop refuse rather than return short if that guard
    # is ever weakened - the shape the 900-second runaway took before the loop was bounded.
    _need(len(out) == want, url,
          f"{len(out)} of {want} rows after {want} requests - paging did not advance")
    if anc:
        deepest, off = _one_lineage(anc)
        _need(not off, url,
              f"{', '.join(off[:3])}{' and others' if len(off) > 3 else ''} is not on the same "
              f"lineage as the other rows: no one clade path fits every row, and the closest "
              f"({';'.join(deepest[-3:])}) leaves {len(off)} of {len(anc)} off it")
    return {"taxon_id": tid, "taxon": tname, "relatives": relatives, "total": total,
            "unfiltered": unfiltered, "rows": out, "complete": len(out) == total,
            "rows_checked": relatives is None or lineage is not None or not out}


def annotations(assembly, chrom, start, end, nrph=True):
    """Dfam's precomputed repeat annotation for one genomic window.

    Returns {"region", "assembly_asked", "nrph_asked", "curated", "uncurated", "hits",
    "tandem_repeats"}. The reply names the sequence and the coordinates but NOT the
    assembly and NOT nrph, so those two are reported as what was asked for and nothing
    here can confirm them - an mm10 reply to an hg38 request is indistinguishable on the
    chromosome and window alone. Every hit is labelled curated or uncurated from its
    accession prefix.

    Coordinates are one-based: /annotations documents start as "one based" and end as
    "one based, fully-closed", and on 2026-12-20 all eight tandem repeats of hg38
    chr1:30000-120000 began exactly on the first base of their own repeat unit when read
    that way against the hg38 sequence. A one-base window (start == end) is a legal query
    and is not refused.

    An empty 'hits' with a matching region echo is a real answer: hg38 chr1:0-10000 and
    mm10 chr1:1000000-1100000 both answered 200 with no hits on 2026-12-20. A 404 is not:
    it means the assembly or the sequence name is unknown (dm6 has no 'chr1'), and it is
    raised rather than returned as "no repeats". So is a 429, a 500 or a 503, which are
    outages and are reported as outages, and so is a 200 whose body carries a `code`
    other than 200.

    'tandem_repeats' is returned as Dfam sent it and must not be treated as complete. The
    published mask annotations/hg38_df40/masks/chr1.bed.bgz holds a GGGGC repeat at
    1040966-1041138; on 2026-12-20 the API reported it for hg38 chr1:1040000-1042000 and
    omitted it from chr1:1030000-1050000, chr1:1000000-1100000 and chr1:1000000-2000000,
    each of which contains it, answering 0 where that file has 26 rows overlapping the
    last. Nothing in the reply marks the omission. The 'hits' list showed no such
    behaviour in any window tested. For a simple-repeat mask, read the .bed.bgz file.
    """
    for n, v in (("start", start), ("end", end)):
        if type(v) is not int or v < 0:
            raise ValueError(f"{n} must be a non-negative integer, not {v!r}")
    if start > end:
        raise ValueError(f"start {start} is above end {end}; Dfam silently reorders an "
                         f"inverted window (start=1000&end=999 answered for chr1:999-1000 "
                         f"on 2026-12-20) rather than refusing it")
    if end - start > MAX_RANGE:
        raise ValueError(f"{end - start} bp exceeds Dfam's {MAX_RANGE} bp limit for one "
                         f"/annotations call; walk the sequence in windows")
    params = {"assembly": assembly, "chrom": chrom, "start": start, "end": end,
              "nrph": "true" if nrph else "false"}
    url = f"{API}/annotations?{_query(params)}"
    status, ctype, body = _get(url, "application/json")
    preview = body[:120].decode("utf-8", "replace")
    if status == 404:
        # Dfam's own answer for an unknown assembly or sequence is a short plain-text body
        # with no content type (`Sequence chr1 Not Found In Assembly dm6`). An HTML 404 is
        # the web front end, not Dfam, and diagnosing it from the status alone would say
        # "Dfam holds no assembly of that name" about a route that never reached Dfam.
        _need(ctype != "text/html" and not body.lstrip().startswith(b"<"), url,
              f"HTTP 404 served as {ctype or 'no content type'} with a markup body "
              f"({len(body)} bytes) - that is the web front end answering, not Dfam's "
              f"answer about an assembly: {preview!r}")
        # Markup is one class of misrouted 404. An empty body, or a gateway's
        # {"message": "..."}, is another, and neither says anything about an assembly. The
        # absence diagnosis is only made for a body that IS Dfam's own not-found sentence
        # and names what was asked for. Measured 2026-12-20, there are two of them:
        # `Sequence chr1 Not Found In Assembly dm6` and `Assembly danRer11 Not Found`.
        said = body.decode("utf-8", "replace").strip()
        m = NOT_FOUND_404.match(said)
        _need(m is not None and (m.group("asm1") or m.group("asm2")) == assembly
              and (m.group("seq") is None or m.group("seq") == chrom), url,
              f"HTTP 404 whose {len(body)}-byte body is not Dfam's own not-found answer for "
              f"this request - it reads {said[:120]!r}, not 'Sequence {chrom} Not Found In "
              f"Assembly {assembly}' or 'Assembly {assembly} Not Found', so it is a 404 from "
              f"somewhere on the way and not a statement that Dfam lacks this assembly")
        raise DfamError(f"{url}: HTTP 404 - Dfam holds no assembly or sequence of that "
                        f"name, which is not the same as no repeats in this window: "
                        f"{preview!r}")
    _need(status == 200, url, f"HTTP {status} - Dfam did not answer this window; a failed "
                              f"request is not an empty one: {preview!r}")
    _need(ctype == "application/json", url,
          f"expected JSON, got {ctype or 'no content type'} ({len(body)} bytes)")
    data = _json(url, status, body, code_required=True)
    _need(isinstance(data, dict), url, "reply is not an object")
    _need(data.get("query") == f"{chrom}:{start}-{end}", url,
          f"reply describes {data.get('query')!r}, not the region asked for")
    _need(data.get("offset") == start and data.get("length") == end - start, url,
          f"reply's offset/length are {data.get('offset')!r}/{data.get('length')!r}, "
          f"not {start}/{end - start}")
    hits, tr = data.get("hits"), data.get("tandem_repeats")
    _need(isinstance(hits, list), url, "no 'hits' list")
    _need(isinstance(tr, list), url, "no 'tandem_repeats' list")
    out, seen = [], set()
    for h in hits:
        _need(isinstance(h, dict), url, "a hit is not an object")
        acc = h.get("accession")
        _need(isinstance(acc, str) and ACC_RE.match(acc), url, f"bad accession {acc!r}")
        _need(h.get("sequence") == chrom, url,
              f"{acc} is annotated on {h.get('sequence')!r}, not {chrom}")
        strand = h.get("strand")
        _need(strand in ("+", "-"), url, f"{acc}: strand is {strand!r}")
        s, e = h.get("seq_start"), h.get("seq_end")
        a_s, a_e = h.get("ali_start"), h.get("ali_end")
        _need(all(type(v) is int for v in (s, e, a_s, a_e)), url,
              f"{acc}: seq_start/seq_end/ali_start/ali_end are not integers")
        # coordinates are given in model orientation: start > end on the minus strand
        _need((s <= e) == (strand == "+") and (a_s <= a_e) == (strand == "+"), url,
              f"{acc}: strand {strand} with seq_start {s}, seq_end {e}, "
              f"ali_start {a_s}, ali_end {a_e}")
        lo, hi = (s, e) if s <= e else (e, s)
        a_lo, a_hi = (a_s, a_e) if a_s <= a_e else (a_e, a_s)
        # seq_* is the alignment envelope, ali_* the alignment inside it (apidocs)
        _need(lo <= a_lo and a_hi <= hi, url,
              f"{acc}: alignment {a_lo}-{a_hi} is not inside its envelope {lo}-{hi}")
        _need(lo <= end and hi >= start, url,
              f"{acc} at {lo}-{hi} does not overlap {chrom}:{start}-{end}")
        score = h.get("bit_score")
        _need(type(score) in (int, float) and math.isfinite(score), url,
              f"{acc}: bit_score is {score!r}")
        try:                       # e_value arrives as a string ("3.2e-28"), not a number
            ev = float(h.get("e_value"))
        except (TypeError, ValueError) as e_:
            raise DfamError(f"{url}: {acc}: e_value {h.get('e_value')!r} is not a number") from e_
        _need(math.isfinite(ev) and ev >= 0, url, f"{acc}: e_value {ev}")
        key = (acc, lo, hi, strand)
        _need(key not in seen, url, f"repeated hit {key}")
        seen.add(key)
        out.append({"accession": acc, "curation": CURATION[acc[:2]], "family": h.get("query"),
                    "type": h.get("type"), "start": lo, "end": hi,
                    "ali_start": a_lo, "ali_end": a_hi, "strand": strand,
                    "bit_score": float(score), "e_value": ev})
    simple = []
    for t in tr:
        # two checks, not one: a `null` row makes t.get() in the message raise an
        # AttributeError while the guard is building its own reason, which leaves
        # the module by a route its contract does not name
        _need(isinstance(t, dict), url, f"a tandem repeat is not an object: {t!r:.60}")
        _need(t.get("seq_acc") == chrom, url,
              f"tandem repeat on {t.get('seq_acc')!r}, not {chrom}")
        ts, te, unit = t.get("seq_start"), t.get("seq_end"), t.get("repeat_str")
        _need(type(ts) is int and type(te) is int and ts <= te, url,
              f"tandem repeat bounds {ts!r}-{te!r}")
        _need(ts <= end and te >= start, url,
              f"tandem repeat at {ts}-{te} does not overlap {chrom}:{start}-{end}")
        _need(isinstance(unit, str) and unit, url, "tandem repeat without a unit")
        _need(t.get("repeat_length") == len(unit), url,
              f"tandem repeat unit {unit!r} against repeat_length {t.get('repeat_length')!r}")
        simple.append({"start": ts, "end": te, "unit": unit})
    # (accession, start, end, strand) is asserted distinct above, so sorting on those four
    # is a TOTAL order: two rows can tie on the first three and are then separated by the
    # strand. A sort that leaves ties unbroken puts two legitimate hits in whichever order
    # they arrived, which a digest over the rows then reads as a changed answer.
    out.sort(key=lambda r: (r["start"], r["end"], r["accession"], r["strand"]))
    return {"region": data["query"], "assembly_asked": assembly, "nrph_asked": bool(nrph),
            "curated": sum(1 for r in out if r["curation"] == "curated"),
            "uncurated": sum(1 for r in out if r["curation"] == "uncurated"),
            "hits": out, "tandem_repeats": simple}


def footprint(rows, lo, hi, s="ali_start", e="ali_end"):
    """Merged bases of `rows` inside [lo, hi], one-based and closed at both ends.

    Hits overlap each other and run past the window on both sides, so each row is clipped
    to the window before it counts; summing whole hits credits the window with bases
    outside it. A row whose clipped interval is empty - one that only reaches the window
    through the wider envelope, so its alignment sits entirely outside - contributes
    nothing. It is skipped rather than counted: `max(start, lo)` above `min(end, hi)` is
    an empty intersection, and subtracting one from the other counts NEGATIVE bases and
    silently reduces the total. Empty `rows` is an answer, not an error: a window with no
    repeats has a footprint of zero.
    """
    if hi < lo:
        raise ValueError(f"window {lo}-{hi} runs backwards")
    covered, last = 0, lo - 1
    for r in sorted(rows, key=lambda r: r[s]):
        a, b = max(r[s], lo), min(r[e], hi)
        if a > b or b <= last:                 # empty inside the window, or already counted
            continue
        covered += b - max(a, last + 1) + 1
        last = b
    return covered


# ---- the release tree: discover names, never assume them -----------------------------------

def _index(url):
    """Rows of an Apache autoindex as {name: size}. The SPA answers 200 with HTML for an
    app route and 404 with the same HTML for a missing file, so a listing is only accepted
    when it carries its own 'Index of <path>' heading."""
    status, ctype, body = _get(url, "text/html")
    _need(status == 200, url, f"HTTP {status}")
    _need(ctype == "text/html", url, f"expected text/html, got {ctype or 'no content type'}")
    text = body.decode("utf-8", "replace")
    path = urllib.parse.urlsplit(url).path
    _need(f"<h1>Index of {path}</h1>" in text, url,
          f"reply is not a directory listing for {path} ({len(body)} bytes)")
    rows = {m.group(1): int(m.group(3)) for m in INDEX_ROW.finditer(text)}
    _need(rows, url, "listing has no file rows")
    return rows


def manifest(release="current"):
    """Everything the release publishes under families/, discovered from the listings.

    Nothing here is a hard-coded filename: Dfam 4.0 pruned Dfam.h5.gz and
    Dfam_curatedonly.h5.gz, both of which answered 404 on 2026-12-20, and a skill that
    fetches a remembered path gets a 104 KB HTML page named .gz.

    A release PATH and a release IDENTITY are two different things. `Dfam_4.0` names the
    path; `RELEASE_DFAM_4_0` inside it is the tree's own statement of what it holds. When
    the argument names a release rather than `current`, the two are required to agree, so
    a `Dfam_4.0/` directory serving the 3.9 tree is refused instead of recorded as 4.0.
    `current` is a moving pointer by definition and carries no such constraint; read the
    `release` field it returns to learn where it pointed.
    """
    root = _index(f"{RELEASES}/{release}/")
    marks = [m.group(0) for n in root for m in [RELEASE_MARKER.match(n)] if m]
    _need(len(marks) == 1, f"{RELEASES}/{release}/",
          f"expected exactly one RELEASE_DFAM_x_y marker, found {marks}")
    major, minor = RELEASE_MARKER.match(marks[0]).groups()
    named = re.match(r"\ADfam[_-](\d+)[._](\d+)/?\Z", release)
    _need(named is None or named.groups() == (major, minor), f"{RELEASES}/{release}/",
          f"the path names release {'.'.join(named.groups()) if named else ''} and the tree "
          f"inside it is marked {marks[0]} - a release path is not a release identity")
    out = {"release": f"{major}.{minor}", "marker": marks[0], "dirs": {}}
    for sub in ("families/", "families/FamDB/"):
        url = f"{RELEASES}/{release}/{sub}"
        rows = _index(url)
        data = {n: s for n, s in rows.items() if not n.endswith(".md5")}
        sidecars = {n for n in rows if n.endswith(".md5")}
        missing = sorted(n for n in data if n != "README.txt" and n + ".md5" not in sidecars)
        _need(not missing, url, f"published without a .md5 sidecar: {missing}")
        out["dirs"][sub] = {"url": url, "files": data, "sidecars": sidecars}
    return out


def hmm_shards(man, expect):
    """The Dfam-N.hmm.gz shard set as (names, total bytes), refused unless it is exactly
    shards 1..`expect`.

    Nothing the release publishes says how many shards there are: families/README.txt
    writes the name as `Dfam-#.hmm.gz` and no listing carries a count. A gap in the
    numbering is visible in the listing, a missing LAST shard is not - shards 1..16 read
    as a complete set of sixteen - so the number has to come from the caller and be a
    number someone measured. Measured 2026-12-20: 17 shards, 189,244,908,354 bytes.

    The set is compared by NAME, not by the number parsed out of each name. Keying on
    `int(...)` maps `Dfam-1.hmm.gz` and `Dfam-01.hmm.gz` to the same shard, so a listing
    carrying both reads as one shard and a 17-name alias set passes as seventeen while one
    canonical shard is missing from it.

    The spelling of the number is read off the listing rather than required: README.txt
    writes the name as `Dfam-#.hmm.gz` and says nothing about zero padding, so a complete
    `Dfam-01.hmm.gz`..`Dfam-17.hmm.gz` set is this release published under the other
    spelling and is accepted as such. What is refused is a listing that does not match ONE
    spelling exactly - a gap, a missing last shard, an extra shard, or the two spellings
    side by side, which is the alias case and the reason the comparison is by name.
    """
    if type(expect) is not int or expect < 1:
        raise ValueError(f"expect must be a positive integer number of shards, not {expect!r}")
    files = man["dirs"]["families/"]["files"]
    url = man["dirs"]["families/"]["url"]
    found = sorted(n for n in files if SHARD_RE.match(n))
    _need(found, url, "no Dfam-N.hmm.gz shards in the listing")
    pad = max(len(SHARD_RE.match(n).group(1)) for n in found)
    spellings = {w: [f"Dfam-{i:0{w}d}.hmm.gz" for i in range(1, expect + 1)]
                 for w in range(1, pad + 1)}
    fits = [w for w, names in spellings.items() if set(found) == set(names)]
    names = spellings[fits[0]] if fits else min(
        spellings.values(), key=lambda ns: len(set(found) ^ set(ns)))
    extra = sorted(set(found) - set(names))
    absent = sorted(set(names) - set(found))
    _need(fits, url,
          f"the listing's Dfam-N.hmm.gz files are not the {expect} expected "
          f"({names[0]}..{names[-1]}): missing {absent}, unexpected {extra} - "
          f"a set missing its last shard reads as a complete, shorter library, and a "
          f"zero-padded alias beside a canonical name reads as one shard")
    return names, sum(files[n] for n in names)


def _md5(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def published_md5(man, subdir, name):
    """The md5 Dfam publishes beside a file, read from its own sidecar."""
    d = man["dirs"][subdir]
    _need(name + ".md5" in d["sidecars"], d["url"], f"{name} has no published .md5")
    url = d["url"] + name + ".md5"
    status, ctype, body = _get(url, "text/plain")
    # the sidecars are served as application/octet-stream, so the body's own shape is the check
    _need(status == 200, url, f"HTTP {status}")
    _need(ctype != "text/html", url, f"served HTML, not a checksum ({len(body)} bytes)")
    fields = body.decode("utf-8", "replace").split()
    _need(len(fields) == 2 and re.fullmatch(r"[0-9a-f]{32}", fields[0]) and fields[1] == name,
          url, f"sidecar does not read as '<md5>  {name}': {body[:80]!r}")
    return fields[0]


def download(man, subdir, name, dest, chunk=1 << 20):
    """Fetch one published file, streamed to disk and verified against its own .md5.

    Nothing is held in memory and nothing caps the body: the HMM shards run from 3.1 GB
    to 17.7 GB each, so the reply is written to a temporary file in `chunk`-sized pieces
    with the md5 computed as it goes, and `dest` is replaced only once the published
    checksum, the listing's byte count, the gzip stream read to its end and a re-read of
    the file on disk all agree.

    Size is not the check: a truncated download can match a stated length only by
    accident. Nor is urlopen's own error handling: a partial reply (HTTP 206) carries a
    2xx status, so urlopen returns it and the explicit status check is what refuses it.
    """
    d = man["dirs"][subdir]
    _need(name in d["files"], d["url"], f"{name} is not in this release's listing")
    want_size = d["files"][name]
    want_md5 = published_md5(man, subdir, name)
    url = d["url"] + name
    os.makedirs(os.path.dirname(os.path.abspath(dest)) or ".", exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(dest)) or ".",
                               prefix=".dfam-", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            got_bytes, got_md5 = _stream(url, "application/octet-stream", f, chunk)
        _need(got_bytes == want_size, url, f"{got_bytes} bytes, listing says {want_size}")
        _need(got_md5 == want_md5, url, f"md5 {got_md5} does not match the published {want_md5}")
        if name.endswith(".gz"):
            n = 0
            try:
                with gzip.open(tmp, "rb") as g:
                    for piece in iter(lambda: g.read(1 << 20), b""):
                        n += len(piece)
            # zlib.error is NOT an OSError: invalid DEFLATE data inside a well-formed gzip
            # wrapper leaves this function as a raw zlib.error unless it is named here,
            # and the module's contract says every bad reply arrives as DfamError
            except (OSError, EOFError, zlib.error) as e:
                raise DfamError(f"{url}: gzip stream is not readable to its end: {e}") from e
            _need(n > 0, url, "gzip stream is empty")
        _need(_md5(tmp) == want_md5, url, "file on disk does not match what was verified")
        os.replace(tmp, dest)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    return {"path": dest, "bytes": want_size, "md5": want_md5, "release": man["release"]}
PYEOF
python3 -c "import dfam; print('dfam.py ready:', dfam.API, '/', dfam.RELEASES)"
```

## A family, its model and its consensus

`family()` returns the record, `profile_hmm()` returns the HMMER3 model checked against that
record, and `consensus_fasta()` returns the consensus checked against the copy inside the record.

```python
import dfam

fam, hmm = dfam.profile_hmm("DF000000001")
print(f"{fam['accession']} {fam['name']} - {fam['curation']}, {fam['repeat_type']}"
      f"/{fam['repeat_subtype']}, {fam['length']} bp, version {fam['version']}")
print("title         ", fam["title"])
print("classification", fam["classification"])
print("clades        ", len(fam["clades"]), "- deepest rank:", fam["clades"][0].split(";")[-1])
print("gathering     ", fam["gathering_threshold"])
with open("DF000000001.hmm", "w") as f:
    f.write(hmm)
print("wrote DF000000001.hmm,", len(hmm), "bytes")

dr, dr_hmm = dfam.profile_hmm("DR000006958")
print(f"\n{dr['accession']} name={dr['name']!r} - {dr['curation']}, "
      f"{dr['repeat_type']}/{dr['repeat_subtype']}, {dr['length']} bp")
print("title         ", dr["title"])
print("gathering     ", dr["gathering_threshold"])
print("GA line present in the model:",
      any(l.startswith("GA") for l in dr_hmm.splitlines()))
```

```text
DF000000001 MIR - curated, SINE/MIR, 262 bp, version 4
title          MIR (Mammalian-wide Interspersed Repeat)
classification root;Interspersed_Repeat;Transposable_Element;Class_I_Retrotransposition;LINE-dependent_Retroposon;SINE;tRNA_Promoter;MIR-core;L2-end
clades         1 - deepest rank: Mammalia
gathering      32.86
wrote DF000000001.hmm, 69188 bytes

DR000006958 name=None - uncurated, DNA/hAT-Tip100, 808 bp
title          De novo identified, putative TE family
gathering      None
GA line present in the model: False
```

Four things this routes you through:

- **`format` is required and lowercase.** `/families/{acc}/hmm` with no `format` answers 400
  `must have required property 'format'`; `format=HMM` answers 400 `Unrecognized format: HMM`.
  The accepted values measured on 2026-12-20 are `hmm`, `logo` and `image` for `/hmm`, and
  `fasta` and `embl` for `/sequence`.
- **A truncated model ends on a complete line, and a header is not a model.** The HMM arrives
  chunked, with no `Content-Length`, so length proves nothing. The checks are the `//`
  terminator, exactly one model in the reply, the model's own `ACC`, `LENG` and `GA` against the
  record — `ACC DF000000001.4` is accession plus record version, and `LENG 262` is the record's
  `length` — and **one complete match-state node per declared position**: the 262 numbered rows
  after the `HMM` line, running 1 to 262, each followed by its insert-emission line and its
  state-transition line. Without that a reply holding nothing but a correct header and `//`
  passes as a model, which is a file `nhmmer` cannot use and a check that reads `ACC`, `LENG`,
  `ALPH` and `GA` cannot tell from the real thing. Counting the numbered lines alone is not
  enough either: 262 bare node numbers have the right count, so each node is required to carry
  four match-emission scores, four insert-emission scores and seven state transitions, every one
  of them a **finite** number or HMMER's `*` — a bare `float()` accepts `nan`, which is not a
  score, and `*` is how HMMER already writes "cannot happen". Before position 1, the **node-zero
  insert emissions and begin-state transitions** have to be there as well: HMMER's
  `p7_hmmfile.c` reads those two lines unconditionally, so a model without them will not load,
  and neither the header nor the node count shows that they are gone. `DF000000001`'s model
  carries them after an optional `COMPO` line, which is why the fixture in the `Try it` block now
  does too — a positive fixture missing them would make the check pass for the wrong reason.
  Going the other way, the parser must not be **stricter** than HMMER's: Easel's line reader
  skips blank lines and `#` comments, so a blank line between a match line and its insert line is
  whitespace and not a truncated node. Dfam was not seen to serve that variant on 2026-12-20; the
  block checks it anyway, because refusing a model HMMER loads is the same class of error as
  accepting one it will not. **What that establishes, and what it does not.** It establishes
  that every declared position is present, in order, and carries values rather than placeholders.
  It does not establish that those values are the ones Dfam built from the seed alignment, or
  that `nhmmer` scores anything sensibly with them. Nothing short of running HMMER would, and
  there is no HMMER binary on the validating host — the same reason the `--cut_ga` behaviour
  above is read and not run.
- **The accession is not case-sensitive, and the digit count is.** `DF000000001`, `df000000001`,
  `Df000000001` and `dF000000001` all returned the same record on 2026-12-20; `DF00000001` and
  `DF0000000001` both answered 404. The helper normalises case and requires `DF` or `DR` plus
  exactly nine digits, so the identity assertion has one canonical form to compare against.
- **A missing family answers 404 with the body `{}`.** That is Dfam's documented not-found
  reply and the only 404 the helper turns into `NotFound`; a 404 carrying anything else, and
  every other failure, raises `DfamError`. `/families/{acc}/relationships` — listed in the API
  docs — answered 404 with `{"message":"not found"}` for both families tried, which is why the
  shape of the 404 body matters and not just its status.

## Repeat annotation for a genome window

`/api/annotations` serves Dfam's own precomputed annotation of a reference assembly. This is the
answer to "which TEs are here", and it needs no download.

```python
import collections, dfam

REGION = ("hg38", "chr1", 1_000_000, 2_000_000)
ann = dfam.annotations(*REGION, nrph=True)
print(f"{ann['region']}  nrph={ann['nrph_asked']} (asked for; Dfam does not echo it)  "
      f"{len(ann['hits'])} family hits ({ann['curated']} curated, {ann['uncurated']} uncurated), "
      f"{len(ann['tandem_repeats'])} tandem repeats")
print("by repeat type:", dict(collections.Counter(h["type"] for h in ann["hits"]).most_common()))

span = REGION[3] - REGION[2] + 1                 # closed coordinates: 1,000,001 bases
ali = dfam.footprint(ann["hits"], REGION[2], REGION[3], "ali_start", "ali_end")
env = dfam.footprint(ann["hits"], REGION[2], REGION[3], "start", "end")
print(f"merged footprint of {span} bases: {ali} bp ({100 * ali / span:.1f}%) by alignment, "
      f"{env} bp ({100 * env / span:.1f}%) by envelope")
if ann["hits"]:                      # an empty window is an answer; max() of nothing is not
    widest = max(h["end"] for h in ann["hits"])
    print(f"widest hit reaches {widest}, {widest - REGION[3]} bases past the window")
    print("highest bit score in the window:", max(h["bit_score"] for h in ann["hits"]))
else:
    print("no family hits in this window")

with open("hg38_chr1_1-2Mb.dfam.bed", "w") as f:
    for h in ann["hits"]:
        # BED is 0-based half-open, so the one-based start loses a base and the end is kept -
        # right if the apidocs are, one base long if the reply's own `length` field is. Column
        # five is BED's 0-1000 display score and NOT the bit score: bit scores here reach 4952,
        # so the rounded value is clamped into the range the format allows and the real number
        # is carried in column four. That column is written with repr() and not with a fixed
        # number of decimals: `:.1f` prints a bit score of 0.04 as 0.0, which is a truncation
        # in exactly the column that exists so nothing is truncated.
        f.write(f"{REGION[1]}\t{h['ali_start'] - 1}\t{h['ali_end']}\t"
                f"{h['family']}|{h['accession']}|{h['curation']}|{h['bit_score']!r}\t"
                f"{max(0, min(1000, round(h['bit_score'])))}\t{h['strand']}\n")
print("wrote hg38_chr1_1-2Mb.dfam.bed")

redundant = dfam.annotations(*REGION, nrph=False)
print(f"nrph=False over the same window: {len(redundant['hits'])} hits")
```

```text
chr1:1000000-2000000  nrph=True (asked for; Dfam does not echo it)  1742 family hits (1742 curated, 0 uncurated), 0 tandem repeats
by repeat type: {'SINE': 936, 'LINE': 287, 'Retroposon': 254, 'LTR': 199, 'DNA': 62, 'Satellite': 2, 'snRNA': 1, 'rRNA': 1}
merged footprint of 1000001 bases: 362753 bp (36.3%) by alignment, 376707 bp (37.7%) by envelope
widest hit reaches 2000197, 197 bases past the window
highest bit score in the window: 4952.3
wrote hg38_chr1_1-2Mb.dfam.bed
nrph=False over the same window: 63064 hits
```

The BED that writes is 1,742 rows with every column-five value inside 0–1000; 12 of them are
scores past 1,000 clamped to it, and all 12 carry their real bit score in column four.

The traps, all measured 2026-12-20 on hg38:

- **One million bases per call, exactly.** `end - start` of 1,000,000 answered 200;
  **1,000,001 answered 400 `Requested range is too long.`** Walk a chromosome in windows; the
  helper refuses an over-long window before it sends anything.
- **A 404 means the assembly or the sequence name is unknown, not "no repeats".** `dm6` has no
  `chr1` (it uses `chr2L`, `chr2R`, `chrX`, all of which answered 200) and `hg38` has no
  `chrZZ` — both answered 404, with a plain-text body (`Sequence chr1 Not Found In Assembly dm6`)
  and no content type at all — and so did `danRer11`, because the assembly id in
  `/api/assemblies` is `danRer10`. An empty answer looks completely different: `mm10 chr1:1000000-1100000` and
  `hg38 chr1:0-10000` both answered **200 with zero hits**, with the region echoed back. The
  helper raises on the first and returns an empty list for the second.
- **A 429, a 500 or a 503 is an outage, and it is not the same thing as an unknown assembly.**
  Those three share the status check with the 404 but not its meaning, so the helper reports the
  404 and the 5xx separately: "Dfam holds no assembly or sequence of that name" against "Dfam did
  not answer this window; a failed request is not an empty one". A single `status == 200` guard
  that explains every failure as an unknown assembly is the error-as-absence defect wearing a
  helpful message — and because both branches print the status, the `Try it` block checks each
  branch's **own sentence**, not the number. A check on `HTTP 500` alone cannot tell an outage
  message from one that has been reworded to diagnose an absent assembly.
- **Not every 404 on that path is Dfam's 404, and markup is only one of the ways it is not.**
  Dfam's own answer is a short plain-text body with no content type at all, and measured
  2026-12-20 it has exactly two spellings: `Sequence chr1 Not Found In Assembly dm6` (39 bytes,
  for a sequence missing from an assembly Dfam holds) and `Assembly danRer11 Not Found` (27
  bytes, for an assembly it does not). An HTML 404 is the web front end; an **empty** body, or a
  gateway's `{"message": "route unavailable"}`, is something between here and Dfam. None of the
  three says anything about an assembly, and reading the absence diagnosis off the status alone
  would say "Dfam holds no assembly of that name" about a route that never reached Dfam. So the
  404 branch makes that statement only for a body that is one of those two sentences **and names
  what was asked for** — a reply reading `Sequence chr1 Not Found In Assembly mm10` to an hg38
  question is refused as a 404 from somewhere else, not reported as hg38 lacking chr1. The cost
  is explicit: the sentence is a measured fact with a date on it, so if Dfam rewords it this
  helper refuses rather than diagnosing. That is the safe direction — a refusal names the
  instrument, an absence names the data.
- **The reply carries its own `code`, and it can disagree with the HTTP status.** Every
  `/annotations` reply measured carried `"code": 200`, and so did every `/taxa` reply. The helper
  requires that field on both endpoints rather than checking it only when it turns up: a check
  that runs on presence is skipped by a reply that drops the field along with the data, and
  `{"taxa": [], "message": "backend unavailable"}` under a 200 would then read as a name Dfam does
  not hold. So a 200 whose body says `code: 503` with empty lists raises, and so does one that
  carries no code of its own. `/families` sends no `code` at all, so its callers do not require
  one — the field is still checked there if it appears. **The published example and the deployed
  service disagree here, and the service is what the helper is written against.** The success
  example in `releases/current/apidocs/` shows a `/taxa` reply without a `code` field. Measured
  2026-12-20 against the live service, the top-level keys were `['taxa', 'code']` with
  `code: 200` for `/taxa?name=Homo%20sapiens`, `['offset', 'length', 'query', 'hits',
  'tandem_repeats', 'code']` with `code: 200` for `/annotations`, and `['total_count',
  'results']` with no `code` at all for `/families` — which is exactly the split the helper
  encodes. Reading `code_required` off the apidocs example instead would relax the check on the
  one endpoint that was measured to send the field on every reply.
- **The reply does not name the assembly, and does not echo `nrph`.** Its keys are `offset`,
  `length`, `query`, `hits`, `tandem_repeats` and `code`; `query` is `chr1:30000-120000`, with no
  mention of hg38 or of which mode produced it. So an mm10 answer to an hg38 question is
  indistinguishable on the window alone, and nothing in the helper can confirm either. They come
  back as `assembly_asked` and `nrph_asked` for that reason — names that say what they are, a
  record of the request and not a statement about the reply — and the `Try it` block asserts both
  **values**, because a field renamed to describe the request is still wrong if it reports the
  wrong request. It also pins the hg38 window to values an mm10 reply could not satisfy
  (`DF000000269`/`L1MB3_3end` at 29,884-30,198, + strand, 199.8 bits) rather than to the shape of
  the reply. One anchored hit is one hit, though: a reply can carry it and an unrelated family
  further down the window, so the block additionally checks a checksum over all 163 rows
  (`4fa2f13a8af92273f9734e8fc0480be7` on 2026-12-20), which an inserted, dropped or edited hit
  fails. **What that digest covers is the ten fields the helper returns per hit** — accession,
  family name, type, envelope start and end, alignment start and end, strand, bit score and
  E-value — and not every field Dfam sends: the model coordinates `model_start`/`model_end` are
  in the reply, the helper does not return them, and an edit to one of those passes the digest
  unchanged. The rows are digested in the helper's own sort order, and that order is **total**:
  `(accession, start, end, strand)` is asserted distinct per row, so two legitimate hits tied on
  position cannot swap places between runs and read as a changed answer. An earlier revision
  sorted on `(start, end, accession)` alone, which left that tie unbroken.
- **Minus-strand coordinates run backwards.** `seq_start > seq_end` whenever `strand` is `-`;
  the relation held for 163 of 163 hits in `chr1:30000-120000`. A BED writer that copies the
  fields straight through emits negative-length intervals. The helper normalises and asserts the
  relation rather than silently sorting.
- **Hits are not clipped to the window, so a footprint must be.** One of those 163 started at
  29,884 for a window beginning at 30,000, and in `chr1:1000000-2000000` the furthest hit ends at
  2,000,197 — 197 bases past the end asked for. The helper requires overlap, not containment, so
  `footprint()` clips every row to the window before counting it. Summing whole hits credits the
  window with bases outside it. Clipping has one trap of its own, and it is the reason
  `footprint()` is a function here rather than four lines in the example: a row admitted by the
  **envelope** overlap test can have its **alignment** entirely outside the window — envelope
  190–220 inside a window of 100–200 can hold an alignment at 205–210 — and clipping that row
  gives a start of 205 against an end of 200. Subtracting one from the other counts **−4 bases**
  and quietly shrinks the total. An empty intersection contributes zero and is skipped; the
  `Try it` block checks that case directly, alongside a window with no rows at all, which is a
  footprint of zero and not an error. Re-measured on 2026-12-20 after the fix, the megabase above
  is unchanged at 362,753 bp and 376,707 bp, because none of its 1,742 rows has an alignment
  outside the window — the defect was real and this window did not exercise it.
- **Two coordinate pairs per hit, and they are not the same interval.** The apidocs call
  `ali_start`/`ali_end` "the start/end position of the hit within the sequence" and
  `seq_start`/`seq_end` "the alignment envelope used to reproduce alignments". The envelope is
  wider: it contained the alignment in 1,742 of 1,742 hits over `chr1:1000000-2000000`, which the
  helper asserts per row, and the merged footprint comes out at **36.3% by alignment against
  37.7% by envelope** over that megabase. The helper returns both; pick deliberately, and say
  which you used.
- **Coordinates are one-based, and what that rests on is narrower than it sounds.**
  `/annotations` documents `start` as "one based" and `end` as "one based, fully-closed", and so
  are `seq_start`, `seq_end`, `ali_start`, `ali_end` and the tandem-repeat bounds. One part of
  that is measured rather than read, and it is worth being exact about which part. **Measured
  once, on 2026-12-20, and not reproduced by any block on this page:** the eight tandem-repeat
  **starts** of `chr1:30000-120000` each land on the first base of their own repeat unit when
  read one-based against the hg38 sequence — `TC` at 30,863 opens `TCTCCC…` with a `G` at 30,862
  (UCSC hg38 one-based 30,860–30,880 is `GTGTCTCCCTCTCTCTCTCTC`, read from
  `https://api.genome.ucsc.edu/getData/sequence?genome=hg38;chrom=chr1;start=30859;end=30880`);
  `AAAT` at 44,836 opens `AAATAAAT…`; `TTTC` at 54,713 opens `TTTCTTTC…`. A zero-based reading
  starts each one mid-unit. That comparison covers the **origin of the returned tandem-repeat
  starts** and nothing else. It does not test which bases a request's own `start` and `end`
  select, and it does not test the hit coordinates `ali_start`/`ali_end` at all; no block here
  retrieves the reference sequence, so a reader cannot re-run it without going to UCSC. What the
  blocks do establish is weaker and separate: `length == end - start` is arithmetic on the
  metadata, and a 200 for `start == end` shows the syntax is accepted. Neither settles interval
  selection. The **end** is unsettled in the other direction: every one of those eight runs
  continues past its stated end, so the sequence cannot tell an inclusive end from an exclusive
  one, and Dfam's own reply contradicts its docs — `length` comes back as `end - start` (1,000
  for `chr1:30000-31000`, 0 for a one-base `chr1:1000-1000`), which is half-open arithmetic. So:
  subtract 1 from the start when writing BED, as the block above does; the end it writes is right
  if the documentation is and one base long if the `length` field is, which is a choice the block
  makes rather than a convention anyone has settled. Check a few intervals against the sequence
  before you intersect.
- **An inverted window is silently reordered, not refused.** `start=1000&end=999` answered for
  `chr1:999-1000`. The helper refuses `start > end` before sending anything.
- **`e_value` is a string and `bit_score` is not consistently a float.** In the same 163 hits,
  every `e_value` was a JSON string (`"3.2e-28"`) and `bit_score` was a float in 149 rows and an
  integer in 14. A `type(x) is float` check would have thrown away 14 real hits.
- **`nrph` changes the answer by more than an order of magnitude.** Non-redundant profile hits
  gave 1,742 over `chr1:1000000-2000000`; the same window with `nrph=false` gave 63,064, because
  related subfamily models all hit the same copy. Use `nrph=true` for anything you intend to
  count, and say which you used.

**`tandem_repeats` is a separate list, it is not TE annotation, and it is not complete.** It
holds simple and low-complexity repeats with their unit, and the release tree publishes the same
thing as a file: `https://www.dfam.org/releases/annotations/hg38_df40/masks/chr1.bed.bgz`, 81,478
bytes, 8,614 rows for chr1, five columns (sequence, start, end, unit, unit length) — a
tandem-repeat mask, despite sitting in a directory called `annotations`. For
`chr1:30000-120000` the two agree exactly: the API's eight entries are the file's first eight
rows, coordinates and unit strings alike. The `Try it` block **fetches that file and compares
against its rows**, rather than against eight literals copied out of it on one day: a literal
list passes unchanged after the file changes, and it compares the API to a memory of the file
instead of to the file. It checks all eight rows and the count, not a prefix — a prefix check
passes just as happily on a reply with five of the eight rows dropped.

They do not agree everywhere, and the disagreement is silent. That file has a `GGGGC` repeat at
1,040,966–1,041,138. Measured 2026-12-20, the API reported it for the window
`chr1:1040000-1042000` and **omitted it from `chr1:1030000-1050000`, `chr1:1000000-1100000` and
`chr1:1000000-2000000`, each of which contains it** — the last answering with zero tandem repeats
where the file has 26 rows overlapping that megabase. It is not a size cap: `chr1:1040000-1540000`
(500 kb) returned eight, and `chr1:30000-1030000` (1 Mb) returned 29. Whatever the cause, nothing
in the reply marks the omission, and `nrph=false` makes no difference. The `hits` list showed
nothing like it: its counts rose monotonically across every nested window tested, and the two
overlapping queries `chr1:1000000-1100000` (98 hits) and `chr1:1030000-1060000` (6) agreed
completely — all six hits of the wide query that fall wholly inside the narrow window were in the
narrow query, and the narrow query returned none the wide one lacked. **So take TE annotation
from `hits`, and take the simple-repeat mask from the `.bed.bgz` file rather than from this
field.**

One more thing about that directory, because it bears on whether an annotation is current.
**Read once on 2026-12-20, and not re-checked by any block here:** `/releases/annotations/` held
**443** per-assembly directories (444 listing rows, one of them `..`), grouped by a suffix on the
directory name — 282 ending `_df38`, 16 `_df39`, 45 `_df40`, 99 `_df51`, and one (`dm6`) with no
suffix at all. Three of those four suffixes line up with releases `/releases/` actually lists:
3.8, 3.9 and 4.0. **`_df51` does not** — the release index runs 1.0 … 4.0 with no 5.1 — and all
99 of those directories are `GCA_*` assembly accessions. Nothing inside a directory names a
release: `hg38_df40`, `GCA_000164785.2_df51` and `dm6` all hold the same `masks/`, `sequences/`,
`assembly_alignments/`, `model_lengths/` and `*_idx.dat` set and no version marker. Treating the
suffix as a release grouping is an **interpretation of a naming convention**, not something the
tree states, and a suffix cannot establish which release an annotation came from. So read it as a
grouping that usually matches a release number, not as one. `hg38_df40` exists; the newest mouse
directory is `mm10_df39`. Which release the API's `/annotations` endpoint serves for a given
assembly is not stated in its reply, so do not assume annotation and family library are from the
same release.

## Families for one species

```python
import collections, dfam

for species in ("Homo sapiens", "Drosophila melanogaster", "Arabidopsis thaliana"):
    at_rank = dfam.families_in(species, limit=3)
    lineage = dfam.families_in(species, relatives="ancestors", limit=3)
    raw = dfam.family_count(at_rank["taxon_id"], include_uncurated=True)
    print(f"{species} (taxon {at_rank['taxon_id']}): "
          f"{at_rank['total']} curated at the rank, {lineage['total']} on the lineage, "
          f"{raw} at the rank with uncurated included")
    for r in at_rank["rows"]:
        print(f"    {r['accession']}  {r['curation']:<9} {r['repeat_type']:<10} "
              f"{r['name'] or r['title']}")

human = dfam.families_in("Homo sapiens", relatives="ancestors")   # no limit: paged to the end
print(f"\n{len(human['rows'])} of {human['total']} curated families on the human lineage "
      f"(complete={human['complete']}, lineage check applied={human['rows_checked']}), by type:")
print("   ", dict(collections.Counter(r["repeat_type"] for r in human["rows"]).most_common()))
try:
    dfam.families_in("Mammalia", relatives="descendants")
except dfam.DfamError as e:
    print("\nrefused rather than truncated:", str(e).split(": ", 1)[1])
```

```text
Homo sapiens (taxon 9606): 52 curated at the rank, 1403 on the lineage, 52 at the rank with uncurated included
    DF000000053  curated   SINE       AluYa5
    DF000000054  curated   SINE       AluYa8
    DF000000055  curated   SINE       AluYb8
Drosophila melanogaster (taxon 7227): 9 curated at the rank, 390 on the lineage, 608 at the rank with uncurated included
    DF000001557  curated   LTR        Chouto_LTR1
    DF003894016  curated   Satellite  DMTelSat23
    DF003894020  curated   Satellite  DMTelSatX
Arabidopsis thaliana (taxon 3702): 0 curated at the rank, 0 on the lineage, 503 at the rank with uncurated included

1403 of 1403 curated families on the human lineage (complete=True, lineage check applied=True), by type:
    {'LTR': 617, 'DNA': 329, 'LINE': 194, 'Unknown': 83, 'SINE': 60, 'tRNA': 50, 'Satellite': 36, 'snRNA': 12, 'Retroposon': 7, 'RC': 5, 'rRNA': 5, 'scRNA': 4, 'PLE': 1}

refused rather than truncated: Mammalia (40674) has 10788 families at this setting; pass limit=10788 to take them all, or a smaller limit for a page - this call enumerates at most 5000 rows without an explicit limit
```

- **An unrecognised clade is silently ignored, not refused.** `clade=Zzz` and
  `clade=Notaspecies%20atall` both answered 200 with `total_count: 30646` — the *unfiltered*
  curated total — and a first result of `DF000000001`, a Mammalia family. A typo'd species name
  therefore returns the whole database looking like a match. The helper resolves the name to an
  NCBI taxon id through `/api/taxa` first, then requires the filtered total to differ from the
  unfiltered one, then checks each returned row's own clade path.
- **`/api/taxa?name=` is a substring search that almost never comes back empty.** `name=Zzz`
  returned `Alternaria sp. zzz1740` and friends; `name=Homo%20sapiens` returned `Homo sapiens`
  alongside `Homo sapiens environmental sample` and `Homo sapiens neanderthalensis`. Take the
  exact match, never the first row. (`/api/taxa/999999999` answers **405**, not 404, with
  `Cannot create property 'code' on string 'Taxon Not Found'` — a not-found that does not look
  like one.)
- **Spaces must be `%20`, not `+`.** Python's `urllib.parse.urlencode` encodes a space as `+` by
  default, and Dfam answers 400 `Parameter 'clade' must be url encoded. Its value may not contain
  reserved characters.` The helper passes `quote_via=urllib.parse.quote`. Using the numeric taxon
  id sidesteps the question entirely, which is the other reason it resolves names first.
- **Families "for" a species are not the families you mask it with.** Dfam assigns a family to
  the clade it was characterised in, so the at-rank count is small and the lineage is what a
  genome actually carries. Measured 2026-12-20, curated only: *Homo sapiens* 52 at the rank
  against 1,403 with `clade_relatives=ancestors`; *Mus musculus* 28 against 1,362; *Drosophila
  melanogaster* 9 against 390. `descendants` matched the at-rank count for all three, which are
  leaf taxa.
- **`include_raw` does not always add anything to a clade query.** For *Homo sapiens* the count
  was 52 either way; for *Drosophila melanogaster* it went 9 to 608 and for *Arabidopsis
  thaliana* 0 to 503. Dfam has no curated *Arabidopsis* families at all — a real zero, and the
  helper returns it as a zero rather than an error.
- **One page is not the answer, and `limit` is where a count goes quietly wrong.** `/families`
  caps what it returns at whatever `limit` asks for and reports the real size in `total_count`;
  a page of 2,000 rows against a total of 1,403 happens to be everything today and would be a
  silent fraction the day the human lineage passes 2,000. So `families_in` pages
  (`/families?start=` in blocks of 500, which returned the 1,403 human rows contiguously and
  without a repeat on 2026-12-20), counts **distinct accessions** against `total_count`, and
  reports `complete`. Past 5,000 rows it refuses with the number it would have needed rather
  than returning part of the answer: `Mammalia` with `descendants` is 10,788 families and comes
  back as a refusal naming 10,788.
- **A count is checked against the page it arrived with, and the row has to be a family.**
  `total_count` and a one-row page come back together, and on every clade measured the page held
  exactly one row when the count was positive and none when it was zero. A reply declaring
  `total_count: 0` beside a result row contradicts itself, and taking the zero turns a populated
  clade into an empty one that reports `complete=True` with no rows — an absence manufactured out
  of a malformed count. Both directions are refused, and so is `{"total_count": 1, "results":
  [null]}`: a list of length one corroborates a count of one only if what is in it is a family
  record, and a length test alone cannot tell those apart.
- **The paging loop is bounded by construction, not by a request budget.** Every page that gets
  past the empty-page check adds at least one row, so `want` requests is the most any working
  server can need, and the loop runs at most that many times. An earlier revision of this page
  put a budget of two requests per block plus two in front of the loop; five pages of one new row
  each advance correctly and it refused them on the fifth. A bound that refuses a slow but
  advancing server is the same mistake as reading a failure as an absence, pointed the other way.
  The construction keeps the second lock the budget was there for: with the empty-page check
  removed the loop still stops, after `want` requests, and the assertion after it fails. That
  assertion reports the server, so the argument that reaches it is validated at the door:
  `limit=-1` used to come back as `0 of -1 rows after -1 requests - paging did not advance`,
  which blames Dfam for a number the caller passed. A negative, fractional or non-integer limit
  is now a `ValueError` before any request; `limit=0` is a limit and answers with no rows.
- **A row's clade path has to match the mode, not merely contain the name.** Under
  `clade_relatives=ancestors` every one of the 1,403 human rows carried a clade path that is a
  **prefix** of the human lineage, and all 52 at-rank rows carried one ending exactly at `Homo
  sapiens` (143 of 143 for *Primates*, 28 of 28 for *Mus musculus*). A family assigned to *Homo
  sapiens neanderthalensis* has a path that still contains `Homo sapiens` as a component, so a
  containment test accepts it as both a human family and a human ancestor; the prefix and
  ends-at tests refuse it. The lineage it is checked against comes from a separate at-rank
  request, not from the rows being checked.
- **A family can carry several clade paths, and most of them need not be on your lineage.**
  Measured 2026-12-20 over all 1,403 curated families of the human lineage: **1,391 carry one
  clade path, 9 carry two, 2 carry three, and `DF000000891` carries seven** — Metatheria,
  Xenarthra, Primates, Rodentia, Carnivora, Artiodactyla and Afrotheria, of which exactly one
  (Primates) is on the human lineage. `DF000000085` carries Rodentia, Primates;Strepsirrhini and
  Primates;Haplorrhini, and only the last is. The same shape appears elsewhere: *Mus musculus*
  1,353/7/1/1 over 1,362 rows, *Primates* 932/9/1/1 over 943, *Eutheria* 710/6 over 716,
  *Drosophila melanogaster* 388/1/1 over 390. **A row therefore passes if ANY of its paths
  does, and the check cannot pick one path per row as the rows arrive.** An earlier revision of
  this page did exactly that — it kept the longest path that fitted the rows before it — and the
  verdict then depended on the order Dfam returned the rows in: replaying those same 1,403 live
  rows with `DF000000891` moved to the front made it refuse `DF000000002`, an ordinary Mammalia
  family, because the chain had been extended down that family's rodent path
  (`…;Euarchontoglires;Glires;Rodentia`). Moving `DF000000085` to the front does the same thing
  for the same reason, and leaving either where Dfam puts it passes. The check now runs
  over the whole set once the rows are in: it looks for one clade path that every row sits on
  (29 distinct paths over those 1,403 rows, so the search is cheap — 4 ms) and names the rows
  that sit on none of them. Seven orderings of the live human rows — Dfam's own, reversed,
  multi-clade families first, multi-clade families last and three shuffles — now give the same
  answer, and a foreign *Viridiplantae* row is refused by name from any position in the list.
  The `Try it` block runs the narrower version of that on every run: 20 real ancestral rows,
  `DF000000891` among them, in four orders. **The earlier guard refused one of those four and
  accepted the other three** — the same twenty valid rows, a different verdict — which is why the
  check now has an accepting case beside its refusing one.
- **The lineage check is often unavailable, and `rows_checked` says so.** Reading the taxon's own
  lineage needs a family assigned at the taxon itself, and Dfam has none for most species:
  measured 2026-12-20, *Bos taurus* and *Pan troglodytes* each returned **0** curated families at
  the rank against 764 and 1,351 on the lineage. Refusing that case would refuse ordinary use, so
  `families_in` reports `rows_checked=False` instead. Under `ancestors` a second check runs
  whether or not a lineage was found, and it needs no lineage: every ancestor of one taxon lies on
  a single root-to-taxon path, so there is one path every ancestral row sits on and a row from
  somewhere else sits on none of them. Under `descendants` and `both` no such property holds, so
  for those two modes `rows_checked=False` means the rows carry no row-level check at all. One
  residual, stated rather than guarded: the lineage, when there is one, is read off one family's
  own clade path, so a reply that substitutes both that probe row and every row checked against
  it is not caught here. The probe row must now itself pass the at-rank test — the same predicate
  `families_in` uses — so a row assigned somewhere else can no longer supply the path. And
  `rows_checked=False` has to mean *Dfam has no family at this rank* and nothing else, so the
  probe's own `total_count` and its page are required to agree before it is read that way: a
  probe declaring three families at the rank and sending no row is a failed probe, and treating
  it as "no family at the rank" would leave every row unchecked under a result reporting itself
  complete.

## Get the files

Dfam publishes two products under `families/`: flat `.hmm.gz` and `.embl.gz` libraries for
`nhmmer` and consensus-based tools, and the HDF5 **FamDB** export under `families/FamDB/`. This
block discovers both listings, writes the full manifest to disk, and verifies one component
against its own published checksum.

```python
import dfam, os

man = dfam.manifest("current")
shards, shard_bytes = dfam.hmm_shards(man, 17)      # 17 measured 2026-12-20; nothing declares it
os.makedirs("dfam_release", exist_ok=True)

with open("dfam_release/manifest.tsv", "w") as f:
    f.write("directory\tfile\tbytes\n")
    for sub, d in man["dirs"].items():
        for name in sorted(d["files"]):
            f.write(f"{sub}\t{name}\t{d['files'][name]}\n")
with open("dfam_release/hmm_shards.tsv", "w") as f:
    f.write("shard\tfile\tbytes\n")
    for i, name in enumerate(shards, 1):
        f.write(f"{i}\t{name}\t{man['dirs']['families/']['files'][name]}\n")

print(f"Dfam {man['release']} ({man['marker']})")
for sub, d in man["dirs"].items():
    print(f"  {sub:<20} {len(d['files'])} published files, "
          f"{sum(d['files'].values()):,} bytes, {len(d['sidecars'])} md5 sidecars")
sizes = [man["dirs"]["families/"]["files"][n] for n in shards]
print(f"  all-families HMM library: {len(shards)} shards, {shard_bytes:,} bytes "
      f"({shard_bytes / 2**30:.0f} GiB); smallest shard {min(sizes):,}, largest {max(sizes):,}")
print("  wrote dfam_release/manifest.tsv and dfam_release/hmm_shards.tsv")

got = dfam.download(man, "families/FamDB/", "dfam40.curated.consensus.0.h5.gz",
                    "dfam_release/dfam40.curated.consensus.0.h5.gz")
print(f"  verified {got['path']}: {got['bytes']:,} bytes, md5 {got['md5']}")
```

```text
Dfam 4.0 (RELEASE_DFAM_4_0)
  families/            23 published files, 195,559,358,832 bytes, 22 md5 sidecars
  families/FamDB/      117 published files, 228,531,736,664 bytes, 116 md5 sidecars
  all-families HMM library: 17 shards, 189,244,908,354 bytes (176 GiB); smallest shard 3,091,266,848, largest 17,733,868,291
  wrote dfam_release/manifest.tsv and dfam_release/hmm_shards.tsv
  verified dfam_release/dfam40.curated.consensus.0.h5.gz: 28,260,067 bytes, md5 7892e18016fc820264e625cbb9ec607b
```

**Discover, then fetch — never fetch a remembered path.** `Dfam.h5.gz` and
`Dfam_curatedonly.h5.gz`, the names earlier releases used, both answered 404 on 2026-12-20 with
a 104,434-byte HTML body. A fetcher that ignores status writes that page to a file named `.gz`.
`download()` refuses any name that is not in the listing it just read, so no hard-coded filename
can reach the network.

**The all-families HMM library is 17 shards and they are all needed.** `Dfam-1.hmm.gz` through
`Dfam-17.hmm.gz`, contiguous, **189,244,908,354 bytes in total** measured from the listing on
2026-12-20, the smallest shard 3,091,266,848 bytes and the largest 17,733,868,291 — shard 1
alone is **9.4%** of the library. A skill that fetches `Dfam-1.hmm.gz` and calls it the Dfam HMM
library hands you a tenth of it. The block above writes every shard and its size to
`dfam_release/hmm_shards.tsv` so the figure is in front of you before you start a 176 GiB
download. **This page's own download step deliberately fetches something else** — the
curated-consensus FamDB component, 28,260,067 bytes, which is the entire curated consensus set —
because almost nobody needs 176 GiB of all-families profile HMMs, and because the point is that the
choice should be made knowingly rather than by taking whatever shard 1 happens to contain. The
curated-only HMM library is one shard, `Dfam-curated_only-1.hmm.gz`, 1,710,522,577 bytes.

**Nothing in the release says how many shards there are, so `hmm_shards()` makes you say it.**
`families/README.txt` writes the name as `Dfam-#.hmm.gz` and neither listing carries a count.
That matters because of which truncation a listing can and cannot show you: a *gap*
(1, 2, 4, …) is visible, a missing **last** shard is not — shards 1 to 16 read as a complete set
of sixteen, and 16 shards of profile HMMs is a library that works, searches, and quietly misses
the families in shard 17. So the signature is `hmm_shards(man, expect)` with no default, it
refuses anything that is not exactly `1..expect`, and the number on this page is 17 because that
is what the listing held on 2026-12-20. The trade is explicit: when Dfam publishes an
eighteenth shard this call refuses rather than silently handing back seventeen, and the refusal
names both counts. The comparison is by **filename**, not by the number parsed out of each name:
keying a dictionary on `int("01")` maps `Dfam-01.hmm.gz` onto shard 1, so a listing carrying both
spellings reads as one shard and a set with a zero-padded alias standing in for the canonical
name passes as a complete seventeen with a real shard missing from it. **The spelling of the
number is read off the listing, not required of it.** `README.txt` writes the name as
`Dfam-#.hmm.gz` and says nothing about zero padding, so a complete `Dfam-01.hmm.gz` …
`Dfam-17.hmm.gz` set is this release published under the other spelling, and it is accepted as
such — with the padded names handed back, so a download asks for the file the listing actually
holds. An earlier revision built the expected names unpadded and compared sets, which made the
unpadded spelling a requirement `README.txt` does not state. What is refused is a listing that
matches **no single spelling exactly**: a gap, a missing last shard, an extra shard, or the two
spellings side by side, which is the alias case and the reason the comparison is by name at all.
The `Try it` block asserts 17 and the full byte total, accepts a complete padded set, and
separately asserts that a 16-shard listing, an 18-shard listing, a gapped one, a padded set
measured against the wrong count, an alias beside its canonical name and an alias standing in
for one are each refused.

**`download()` streams, because the files are bigger than any memory bound.** An earlier
revision of this page capped every reply at 512 MiB. Nothing in the blocks above would have shown
it, and it made the shard workflow impossible: the smallest shard is 3,091,266,848 bytes, six
times the cap, so the page documented a path its own helper refused. The cap now applies only to
what the module holds in memory (`MAX_BYTES`, 64 MiB — API replies, directory listings, checksum
sidecars; the largest in-memory reply any block here makes measured **745,843 bytes** on
2026-12-20, the `/annotations` window for hg38 `chr1:30000-120000` with `nrph=false`, and the
largest directory listing 31,850 bytes), and `download()` writes the body to
a temporary file in 1 MiB pieces with the md5 computed as it goes. What that means for a shard:
`download(man, "families/", "Dfam-17.hmm.gz", ...)` will attempt a 3.1 GB transfer and then read
the file twice more (once to decompress the gzip stream, once to re-hash it), so budget the disk
and the hours. **Not verified here:** no multi-gigabyte shard was fetched. Streaming was
exercised on the 264,500-byte FamDB partition with `MAX_BYTES` lowered to 1,024 — which proves
the in-memory cap no longer governs a download — and on the 28,260,067-byte curated-consensus
component end to end.

**Component sizes, from the listings on 2026-12-20.** `families/FamDB/` published 117 data files
in five groups: the root partition `dfam40.0.h5.gz` (60,708,386 bytes, which
`families/README.txt` calls "the only file required to use FamDB"), curated consensus in 1
partition (28,260,067), curated HMM in 2 (2,067,426,432),
uncurated consensus in 2 (4,130,430,778) and uncurated HMM in **110** partitions
(222,244,908,995). Partitions are optional and combinable, so take the component you need.

**Verify against the published md5, not the size.** Every data file in both directories has a
`.md5` sidecar — 22 of 23 in `families/` and 116 of 117 in `families/FamDB/`, the single
exception in each being `README.txt`. `download()` reads the sidecar, checks the body against it,
decompresses the gzip stream to its end, re-reads the file it wrote, and only then replaces the
destination. Two notes: `families/README.txt` calls the sidecars `*.md5sum` while the files
served are named `*.md5`, which is one more reason to read the listing rather than the prose; and
the file host honours `Range`, answering **206**, so a partial body arrives with a **2xx** status
— which means `urlopen` does not raise for it and an error-handling-only fetcher accepts a
fragment as the file. The explicit `status == 200` check is what refuses it: a real ranged
request against `dfam40.uncurated.consensus.0.h5.gz` returns 206 with 1,000 bytes, and feeding
that reply to `download()` raises `HTTP 206 - a partial or redirected body is not the file`.
Both halves of that are in the `Try it`.

**Two files in `families/` are from an older release.** `families/README.txt` lists
`Dfam-RepeatMasker.lib.gz` (15,809,808 bytes) and `RepeatPeps.lib.gz` (9,556,502) under
"Deprecated Support Files", with "WARNING: Dfam 3.9 versions", kept so that older RepeatModeler
installations do not break. They are the smallest and most convenient-looking files in a 4.0
release directory, and they are not 4.0 content.

**Pin a release rather than tracking `current`.** `/releases/Dfam_4.0/` listed exactly the same
contents as `/releases/current/` on 2026-12-20, and the release directory also carries the
zero-byte marker `RELEASE_DFAM_4_0`, which `manifest()` reads and returns — so the release a
download came from is recorded without parsing the release notes. `manifest("Dfam_4.0")` pins it,
and when the argument names a release the **path and the marker are required to agree**: a
`Dfam_4.0/` directory whose tree is marked `RELEASE_DFAM_3_9` is refused rather than recorded as
4.0, because a release path is not a release identity and only the marker is the tree's own
statement about itself. `current` is a moving pointer by definition and carries no such
constraint — read the `release` field it returns to learn where it pointed.

**What the per-directory checks do and do not establish.** `manifest()` requires a `.md5` sidecar
beside every data file and counts what it found; the `Try it` block checks those counts, the
extensions and one downloaded component against its published checksum. Counts, extensions and
sidecars are **shape**: a substituted set of 117 plausible FamDB names satisfies all three, and
the one sampled download only speaks for the file it named. So the block also pins a checksum
over **every published name and byte count in both directories** — 140 rows, md5
`dccc1d09578762f769ba85c741a962c9` on 2026-12-20. That moves the day Dfam republishes anything
under `families/`, which is the point: a shape check cannot tell a republished tree from a
substituted one. It is reported as a **dated value** rather than as a failed check, and the run
carries on past it — a README edited by one byte moves this digest, and a snapshot that aborts
the run before the invariant checks behind it would read as a broken page to whoever hits it.
The same applies to the mask file, which is digested over its **decompressed rows** for the same
reason: rebuilding the identical content writes a new gzip header timestamp, and a digest over
the compressed bytes calls that a changed mask.

## What this skill does not do

- **Search a sequence against Dfam.** `/api/searches` is POST-only (a GET answers 405) and
  submits an asynchronous job; nothing on this page drives it. For a sequence search, run
  `nhmmer` locally against the library files above, reading each family's own threshold off its
  record rather than applying one cutoff — and read the two caveats under **Score thresholds**
  first: some models carry no `GA` at all, and the ones that do carry it for the clade named in
  their `MS` line.
- **Mask a whole genome through the API.** At 1,000,000 bp per call, hg38 would take upwards of
  3,000 requests. Use the API for regions and candidate loci; use RepeatMasker with a FamDB
  library for a genome.
- **Read FamDB HDF5 files.** The `.h5` layout is the FamDB project's, and reading it needs that
  tool or `h5py`. This page verifies the download and stops there.

## Joining to other skills

- **Coordinates and sequence** for a window you want annotated: [`ensembl`](../ensembl/SKILL.md)
  and [`ncbi-datasets`](../ncbi-datasets/SKILL.md). Dfam's assembly ids are UCSC-style (`hg38`,
  `mm10`, `dm6`, `danRer10`, not `danRer11`) and its sequence names are `chr`-prefixed, so
  translate before joining to an Ensembl-style `1`/`2`/`X`. Confirm the spelling per assembly
  rather than assuming the UCSC name: `hg38 chr1`, `mm10 chr1`, `mm10 chr19`, `dm6 chr2L` and
  `danRer10 chr1` all answered on 2026-12-20, while `ce10` answered 404 for both `chrI` and
  `chr1` and I did not find a name it accepts.
- **Intervals**: Dfam's coordinates are **one-based**, documented that way by `/annotations` and
  measured once against the hg38 sequence for the returned tandem-repeat starts of one window
  (see the annotation section for exactly what that covers), so the block there writes
  `start - 1` into BED and keeps the end. The end's inclusivity is the part that remains open:
  the apidocs say "fully-closed" while the reply's own `length` field is `end - start`. Treat the
  last base as uncertain and check a few intervals against the sequence before intersecting. BED
  column five is a 0–1000 display score, so the block clamps the rounded bit score into that
  range and keeps the real number in column four; Dfam's bit scores reach 4,952 in that window
  and a raw score in column five is out of spec for the format. Column four is written with
  `repr()` and not with a fixed number of decimals: `:.1f` prints a bit score of 0.04 as `0.0`,
  which is a truncation in exactly the column that exists so that nothing is truncated. (No hit
  in either window measured on 2026-12-20 has a score that `:.1f` would have shortened — the
  lowest were 4.0 and 2.9 — so this is the latent case, not an observed one.)
  One consequence worth stating plainly: the published `masks/chr1.bed.bgz` carries exactly the
  numbers the API returns, so despite the `.bed` name **those rows are not 0-based BED starts**
  either — intersecting that file against real BED without a one-base shift is off by one at
  every start. [`pysam`](../pysam/SKILL.md) and [`deeptools`](../deeptools/SKILL.md) read and
  intersect the file.
- **The other family databases**: [`rfam`](../rfam/SKILL.md) for RNA families and
  [`interpro`](../interpro/SKILL.md) for protein families. A Dfam hit typed `snRNA`, `tRNA` or
  `rRNA` is a non-TE entry Dfam carries to stop those genes being annotated as TEs — 67 of the
  1,403 curated families on the human lineage are of those three types — so check `type` before
  treating a hit as a transposon.
- **Variant work** where repeat masking changes the call set: [`gnomad`](../gnomad/SKILL.md).

## Try it

**Data:** the live Dfam API and the current release tree (CC0, no account) — the MIR family
`DF000000001`, the uncurated family `DR000006958`, the absent accession `DF999999999`, hg38
`chr1:30000-120000`, `chr1:1000000-2000000`, `chr1:0-10000` and the one-base window
`chr1:1040966-1040966`, mm10 `chr1:1000000-1100000`, dm6 `chr1` (which does not exist),
*Homo sapiens* at the rank and on its whole lineage, the first 500 rows of that lineage replayed
in three orders, *Bos taurus* on its lineage (a species with no families of its own), *Mammalia*
with `descendants` (10,788 families, past the row cap),
*Arabidopsis thaliana*, the `current` and `Dfam_4.0` release listings, the 81,478-byte published
tandem-repeat mask `annotations/hg38_df40/masks/chr1.bed.bgz`, and the 264,500-byte FamDB
partition `dfam40.uncurated.consensus.0.h5.gz`, fetched twice — once normally and once with the
in-memory cap lowered to 1,024 bytes. **Run:** the block writes its own copy of
the helper in a fresh directory, checks live replies, then checks that failing or malformed
replies — served by a stub, by a real ranged request, and by a local server that understates its
own body length under a 200 and a 404 and under both a plain `400` and a `+400` that
`str.isdigit()` rejects while `http.client` reads it as 400 — raise `DfamError` instead of
reading as "not found" or "nothing here". **Expect:** `all checks passed`, and an exit status of
0 from `python3 checks.py` itself. If a value Dfam can republish has moved, you get every `ok`
line as usual, a `DATED VALUE MOVED` line where that value is checked, a list of them at the end
and exit 1 — that is content moving, not a check failing, and nothing stops when it happens.

The live checks are mostly invariants (identity across endpoints, the model against its record,
the download against its published md5, the API's tandem repeats against the mask file read from
the tree in the same run) rather than today's counts. Some do pin a measured value, because the
thing being guarded against is a *different or shorter* answer that still looks whole: the byte
total of the 17 HMM shards; a checksum over all 140 published names and sizes in the two release
directories, beside the 23/22 and 117/116 counts; the mask file's 8,614 decompressed rows, its
compressed size and md5, and the count of eight repeats in the window compared; the anchored
first hit of `chr1:30000-120000` and a checksum over all 163 hits of that window; both merged
footprints of it; the 1,742 hits and both footprints of `chr1:1000000-2000000`; the downloaded
partition's own size and md5; the 246 `TH` lines in MIR's model; and `DF000000891`'s seven clade
paths. **Those are dated values and are reported as such.** They move the day Dfam republishes,
which is the point — a floor like "at least two shards" cannot move that
way, and cannot catch a library missing its last shard, an inserted hit or a substituted filename
either. But a value moving is not the same event as a check failing: the instrument worked and
the content changed. So each prints `ok   (dated)` or `DATED VALUE MOVED`, **the run carries on
past it** so a rebuilt mask cannot stop the invariant checks behind it from running, and the
block names every moved value at the end and exits non-zero. A `FAIL:` line is a different thing
and stops the run where it is. One live check is narrower than it looks and is labelled as such:
the API's tandem repeats are compared with the mask file **for one window**, because the two were
measured to disagree on others — see the annotation section.

**What is checked here, and what is a dated measurement.** Everything in the block below runs on
every run. Several figures stated above this section do not, and are measurements read once on
2026-12-20 with nothing here to re-check them: the 40-call rate-limit probe and the absence of a
rate-limit header; the 160-row sample of null `name` values; the 50-record gathering-threshold
sample (25 DF, 25 DR); the 443 annotation directories and their suffix groupings; the nested- and
overlapping-window comparisons behind the `tandem_repeats` omission and the monotone `hits`
counts; the 745,843-byte `nrph=false` window named as the largest in-memory reply and the
31,850-byte FamDB listing as the largest directory listing; the clade-count distributions for
*Mus musculus*, *Primates*, *Eutheria* and *Drosophila melanogaster*; and the one-base origin of
the tandem-repeat starts, which was read against the UCSC hg38 sequence rather than against
anything Dfam serves. Each is dated and sourced where it appears. None of them is something this
page verifies when you run it. The human-lineage clade-count distribution (1,391/9/2/1) **is**
re-checked in part: the block reads the first 500 live rows, requires that more than one carries
several clade paths, fetches `DF000000891` by accession and requires that it carry several clades
with exactly one on the human lineage, and runs the same 20 real rows through `families_in` in
four different orders.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > dfam.py <<'PYEOF'
"""dfam.py - Dfam 4.0 (CC0) lookups and release downloads that check what came back.

Every reply is checked before it is used. NotFound means the not-found reply Dfam
was observed to give for the identifier asked for. Anything else - an HTTP error, an
HTML page served with status 200, an error delivered inside a 200 body, a partial
body, a redirect to another URL, a truncated gzip - raises DfamError, so a failed
instrument is never reported as "no such family" or "no repeats here".

Curation is read from the accession prefix: DF is curated, DR is uncurated
(families/README.txt: "DF [curated], and DR [uncurated]"). Every record and every
annotation row this module returns carries that label.
"""
import gzip, hashlib, http.client, io, json, math, os, re, tempfile, time, zlib
import urllib.error, urllib.parse, urllib.request

API_HOST = "dfam.org"            # serves /api
FILE_HOST = "www.dfam.org"       # serves /releases
API = f"https://{API_HOST}/api"
RELEASES = f"https://{FILE_HOST}/releases"
UA = "heurekaskills-dfam/1.0 (+https://heurekaskills.com/dfam/)"
TIMEOUT = 300
TRIES = 5
RETRY = (429, 500, 502, 503, 504)
# MAX_BYTES bounds what this module holds IN MEMORY - API replies, directory listings,
# checksum sidecars. It is not a limit on a file: download() streams to disk and caps
# nothing, because the smallest HMM shard measured 3,091,266,848 bytes on 2026-12-20.
# The largest reply read into memory by anything on this page measured 745,843 bytes on
# 2026-12-20 - the /annotations window for hg38 chr1:30000-120000 with nrph=false. The
# largest directory listing was 31,850 bytes (families/FamDB/). Nothing re-checks either
# figure on every run.
MAX_BYTES = 64 * 1024 * 1024
MAX_RANGE = 1_000_000            # /annotations: 1_000_001 answers 400 "Requested range is too long."
PAGE = 500                       # /families rows per request when paging
MAX_ROWS = 5000                  # most rows families_in enumerates without an explicit limit
ACC_RE = re.compile(r"\A(DF|DR)\d{9}\Z")
CURATION = {"DF": "curated", "DR": "uncurated"}
INDEX_ROW = re.compile(r'<a href="([^"?/][^"]*)">[^<]*</a>\s+(\S+ \S+)\s+(\d+)\s*$', re.M)
RELEASE_MARKER = re.compile(r"\ARELEASE_DFAM_(\d+)_(\d+)\Z")
NODE_LINE = re.compile(r"\A\s+(\d+)\s+\S")
SHARD_RE = re.compile(r"\ADfam-(\d+)\.hmm\.gz\Z")
# /annotations' own two not-found sentences, measured 2026-12-20: an unknown sequence in a
# known assembly, and an unknown assembly. A 404 body in neither shape did not come from
# this endpoint's own answer about an assembly, whatever its status says.
NOT_FOUND_404 = re.compile(r"\A(?:Sequence (?P<seq>\S+) Not Found In Assembly (?P<asm1>\S+)"
                           r"|Assembly (?P<asm2>\S+) Not Found)\Z")


class DfamError(Exception):
    """A request failed, or Dfam's reply was not in a shape this module can trust."""


class NotFound(DfamError):
    """The reply Dfam gives for an identifier it does not hold."""


def _no_dups(pairs):
    keys = [k for k, _ in pairs]
    if len(keys) != len(set(keys)):
        raise ValueError(f"duplicate JSON key in {keys}")
    return dict(pairs)


def _need(cond, url, what):
    if not cond:
        raise DfamError(f"{url}: {what}")


def _endpoint(u):
    """The part of a URL a reply has to come back from. Host alone is not enough: a
    redirect to another family's endpoint on the same host answers 404 for an accession
    that exists, which would read as "no such family"."""
    p = urllib.parse.urlsplit(u)
    return (p.scheme, p.hostname, p.port, p.path, p.query)


def _open_stream(url, accept, extra=None):
    """Open one GET. Returns (status, headers, final url, reader); the body is NOT read
    here, so a caller that must not hold a file in memory can stream it instead.
    urlopen raises outside 200-299, so an error reply is unwrapped back into the same
    four values rather than left as an exception - its body still has to be checked."""
    headers = {"Accept": accept, "User-Agent": UA}
    if extra:
        headers.update(extra)
    req = urllib.request.Request(url, headers=headers)
    try:
        r = urllib.request.urlopen(req, timeout=TIMEOUT)
        return r.status, r.headers, r.url, r
    except urllib.error.HTTPError as e:
        # The error body is read here, inside the except clause, and handed back as bytes:
        # urllib's HTTPError owns the response and closes it when the clause ends, so a
        # reader passed out raw reads as empty - and an empty body is exactly what Dfam's
        # not-found reply looks like. An error page is never streamed to disk anyway.
        body = e.read(MAX_BYTES + 1) if e.fp else b""
        return (e.code, e.headers if e.headers is not None else {},
                getattr(e, "url", url) or url, io.BytesIO(body))


def _declared_length(url, headers):
    """The reply's own Content-Length as an int, or None when it declared none.

    A header that is present but is not a plain byte count is refused rather than
    waived. `+400` fails str.isdigit() while http.client reads it as 400, so a waiver
    on non-digit values skips the length comparison on exactly the reply that
    misdeclared its length - the short-read case this check exists for. One function
    serves both doors: the in-memory read below and the streamed read in _stream.
    """
    n = headers.get("Content-Length")
    if n is None:
        return None
    try:
        declared = int(str(n).strip())
    except (TypeError, ValueError):
        declared = -1
    _need(declared >= 0, url, f"Content-Length is not a byte count: {n!r}")
    return declared


def _short_read(url, headers, got):
    """Bytes still owed against the reply's own Content-Length, or 0."""
    declared = _declared_length(url, headers)
    if declared is None or got > MAX_BYTES:
        return 0
    return declared - got


def _fetch(url, accept, extra=None):
    """One GET read into memory, at most MAX_BYTES + 1 bytes.
    Returns (status, content type, body, final url).

    The declared-length check runs on EVERY status, not only on a success. A 404 that
    declares 400 bytes and delivers two is a failed request, and reading that body as
    Dfam's empty not-found reply would turn a failed instrument into "no such family".
    """
    status, headers, final, reader = _open_stream(url, accept, extra)
    try:
        # read at most MAX_BYTES + 1: the cap has to bound what is HELD, not only what is
        # accepted. An unbounded read() would hand the same refusal back to the caller
        # after pulling the whole oversized body into memory first.
        body = reader.read(MAX_BYTES + 1)
    finally:
        reader.close()
    owed = _short_read(url, headers, len(body))
    if owed:
        raise http.client.IncompleteRead(body, owed)          # retried by _get
    return status, headers.get("Content-Type", "") or "", body, final


def _get(url, accept, tries=None, extra=None):
    """Returns (status, lowercase content type, body). Retries 429 and 5xx.

    A reply that arrives from a different URL than the one asked for is refused: a guard
    on the URL sent cannot see a redirect, so this one compares scheme, host, port, path
    and query of the URL arrived at.
    """
    tries = TRIES if tries is None else tries
    if type(tries) is not int or tries < 1:
        raise ValueError(f"tries must be a positive integer, not {tries!r}")
    for i in range(tries):
        try:
            status, ctype, body, final = _fetch(url, accept, extra)
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i + 1 < tries:
                time.sleep(2 * (i + 1))
                continue
            raise DfamError(f"{url}: request failed: {e}") from e
        _need(_endpoint(final) == _endpoint(url), url,
              f"reply arrived from {final!r}, not the URL requested")
        _need(len(body) <= MAX_BYTES, url, f"reply larger than {MAX_BYTES} bytes")
        if status in RETRY and i + 1 < tries:
            time.sleep(2 * (i + 1))
            continue
        return status, ctype.split(";")[0].strip().lower(), body


def _stream(url, accept, out, chunk=1 << 20, tries=None):
    """GET one URL straight into `out`, hashing as it goes. Returns (bytes, md5 hex).

    No whole-body cap: MAX_BYTES bounds what this module holds in memory, and the
    release files are far past any memory bound, so they are streamed rather than
    refused. A partial reply (HTTP 206) carries a 2xx status and urlopen does not raise
    for it, so the status is checked here explicitly.
    """
    tries = TRIES if tries is None else tries
    if type(tries) is not int or tries < 1:
        raise ValueError(f"tries must be a positive integer, not {tries!r}")
    for i in range(tries):
        reader = None
        try:
            # inside the try: a refused connection or a DNS failure here is a failed transfer
            # like any other, and must leave as DfamError rather than a raw URLError
            status, headers, final, reader = _open_stream(url, accept)
            if status in RETRY and i + 1 < tries:
                time.sleep(2 * (i + 1))
                continue
            _need(_endpoint(final) == _endpoint(url), url,
                  f"reply arrived from {final!r}, not the URL requested")
            _need(status == 200, url, f"HTTP {status} - a partial or redirected body is not the file")
            ctype = (headers.get("Content-Type", "") or "").split(";")[0].strip().lower()
            _need(ctype != "text/html", url, "served HTML, not the file")
            out.seek(0)
            out.truncate()
            h, n = hashlib.md5(), 0
            while True:
                buf = reader.read(chunk)
                if not buf:
                    break
                out.write(buf)
                h.update(buf)
                n += len(buf)
            declared = _declared_length(url, headers)
            _need(declared is None or n == declared, url,
                  f"{n} bytes arrived against a declared Content-Length of {declared}")
            return n, h.hexdigest()
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i + 1 < tries:
                time.sleep(2 * (i + 1))
                continue
            raise DfamError(f"{url}: transfer failed: {e}") from e
        finally:
            if reader is not None:
                reader.close()


def _json(url, status, body, code_required=False):
    """Parse an API body, refusing an error delivered inside it. /annotations and /taxa
    both carry their own `code` field; a 200 whose body says `code: 503` is a failure
    wearing a success, not a clean empty window.

    `code_required` is for the endpoints measured to send that field on every reply. A
    check that only runs when the field is present is skipped by a reply that drops it,
    which is the same reply with the evidence removed - `{"taxa": [], "message": "backend
    unavailable"}` under HTTP 200 would read as a taxon Dfam does not hold. /families
    carries no `code` at all, so its callers leave this False and the field is checked
    only if it turns up.
    """
    try:
        data = json.loads(body.decode("utf-8"), object_pairs_hook=_no_dups)
    except (UnicodeDecodeError, ValueError) as e:
        raise DfamError(f"{url}: HTTP {status}, malformed JSON") from e
    if isinstance(data, dict) and (code_required or "code" in data):
        got = data.get("code")
        _need(got == status, url,
              f"HTTP {status} with code {got!r} in the body - an error delivered inside a "
              f"reply is not an answer, and a reply of this kind that carries no code of "
              f"its own is not one either")
    return data


def _api_json(path, code_required=False):
    """GET an API path. Returns (status, parsed, url). 404 is returned, not raised: the
    not-found reply is JSON and the caller decides what it means."""
    url = API + path
    status, ctype, body = _get(url, "application/json")
    _need(ctype == "application/json", url,
          f"HTTP {status}, expected JSON, got {ctype or 'no content type'} ({len(body)} bytes)")
    return status, _json(url, status, body, code_required), url


def _api_text(path):
    url = API + path
    status, ctype, body = _get(url, "text/plain")
    _need(status == 200, url, f"HTTP {status}")
    _need(ctype == "text/plain", url,
          f"expected text/plain, got {ctype or 'no content type'} ({len(body)} bytes)")
    try:
        text = body.decode("utf-8")
    except UnicodeDecodeError as e:
        raise DfamError(f"{url}: body is not UTF-8") from e
    _need(not text.lstrip().startswith("<"), url, "body is markup, not a plain-text record")
    return text, url


def _query(params):
    """Percent-encoded query string. urlencode's default '+' for a space is rejected by
    Dfam with 400 "Parameter 'clade' must be url encoded", so spaces must be %20."""
    return urllib.parse.urlencode(params, quote_via=urllib.parse.quote)


def canonical(ref):
    """Canonical Dfam accession. Dfam itself accepted df000000001 and DF000000001 alike
    on 2026-12-20, so case is normalised here rather than relied on; the digit count is
    not negotiable (DF00000001 and DF0000000001 both answer 404)."""
    if not isinstance(ref, str) or ref != ref.strip() or not ref:
        raise ValueError(f"not a Dfam accession: {ref!r}")
    acc = ref.upper()
    if not ACC_RE.match(acc):
        raise ValueError(f"not a Dfam accession (DF or DR plus 9 digits): {ref!r}")
    return acc


def family(ref):
    """One family record, checked field by field against the accession asked for."""
    acc = canonical(ref)
    status, data, url = _api_json(f"/families/{acc}")
    if status == 404:
        _need(data == {}, url, f"HTTP 404 whose body is not Dfam's empty not-found "
                               f"reply: {json.dumps(data)[:120]}")
        raise NotFound(f"no Dfam family {acc}")
    _need(status == 200, url, f"HTTP {status}")
    _need(isinstance(data, dict), url, "reply is not an object")
    _need(data.get("accession") == acc, url, f"asked for {acc}, got {data.get('accession')!r}")
    ver = data.get("version")
    _need(type(ver) is int and ver >= 1, url, f"version is not a positive integer: {ver!r}")
    length = data.get("length")
    _need(type(length) is int and length >= 1, url, f"length is not a positive integer: {length!r}")
    ga = data.get("hmm_general_threshold")
    _need(ga is None or (type(ga) in (int, float) and math.isfinite(ga)), url,
          f"gathering threshold is neither absent nor a finite number: {ga!r}")
    cls = data.get("classification")
    _need(isinstance(cls, str) and cls.startswith("root;"), url,
          f"classification is not a root-anchored path: {cls!r:.80}")
    clades = data.get("clades")
    _need(isinstance(clades, list) and all(isinstance(c, str) and c.startswith("root;") for c in clades),
          url, "clades is not a list of root-anchored paths")
    cons = data.get("consensus_sequence")
    _need(isinstance(cons, str) and len(cons) == length, url,
          f"consensus sequence is {len(cons) if isinstance(cons, str) else type(cons).__name__}, "
          f"not the declared length {length}")
    return {"accession": acc, "curation": CURATION[acc[:2]], "version": ver,
            "name": data.get("name"), "title": data.get("title"),
            "length": length, "repeat_type": data.get("repeat_type_name"),
            "repeat_subtype": data.get("repeat_subtype_name"), "classification": cls,
            "clades": clades, "gathering_threshold": ga, "consensus": cons,
            "curation_state": data.get("curation_state_name"),
            "description": data.get("description"), "author": data.get("author")}


def _hmm_parse(text):
    """(header fields, model body lines) of an HMMER3 text model."""
    lines = text.splitlines()
    hdr, cut = {}, len(lines)
    for i, line in enumerate(lines):
        if line == "HMM" or line.startswith("HMM "):
            cut = i
            break
        m = re.match(r"\A([A-Z]{2,5})\s+(.*)\Z", line)
        if m:
            hdr.setdefault(m.group(1), m.group(2).strip())
    return hdr, lines[cut + 1:]


def _score(f):
    """An HMMER3 score field: a finite number, or '*' for 'cannot happen'.

    `nan` and `inf` satisfy float() and are not scores. HMMER writes '*' for a transition
    that cannot happen and a finite number everywhere else, so a NaN in a transition field
    is a broken model rather than a model saying something.
    """
    if f == "*":
        return True
    try:
        return math.isfinite(float(f))
    except ValueError:
        return False


def _hmm_body_lines(body):
    """A model body with the lines HMMER's own reader passes over removed.

    Easel's line reader (esl_fileparser.c) skips blank lines and lines starting with its
    comment character, so a blank or '#' line between a match-state line and its insert
    line is whitespace, not a truncated node. Dfam was not observed to serve that variant
    on 2026-12-20, but a parser stricter than HMMER's would refuse a model HMMER loads,
    and this module's job is to refuse replies Dfam could not have meant - not valid ones.
    """
    return [l for l in body if l.strip() and not l.lstrip().startswith("#")]


def _hmm_nodes(body):
    """(node number, the three lines of that node) for each match state in a model body.

    An HMMER3 node is three lines: match emissions, insert emissions, state transitions.
    Counting the numbered first lines establishes the NUMBERING only - a reply holding
    262 bare node numbers and nothing else has the right count. The triples come back
    with it so the caller can check that each declared position carries values.
    """
    lines = _hmm_body_lines(body)
    out = []
    for i, line in enumerate(lines):
        m = NODE_LINE.match(line)
        if m:
            out.append((int(m.group(1)), lines[i:i + 3]))
    return out


def _hmm_prologue(body):
    """The lines between a model's transition-key line and its first match state.

    HMMER3 writes an optional COMPO line there, then the node-zero insert emissions and the
    begin-state transitions. p7_hmmfile.c reads those last two unconditionally, so a model
    without them is not one HMMER will load - and neither a header check nor a node count
    can see that they are gone.
    """
    out = []
    for line in _hmm_body_lines(body)[1:]:
        if NODE_LINE.match(line):
            break
        out.append(line)
    return out


def profile_hmm(ref):
    """The family's profile HMM as HMMER3 text, with (record, text).

    A truncated HMM ends on a complete line, so length proves nothing: the checks are
    the '//' terminator, exactly one model, the model's own ACC, LENG and GA against the
    record, and one complete match-state node per declared position - a header with the
    right ACC, LENG and GA followed straight by '//' is a model with no matrix at all.
    `format` is required and lowercase - `HMM` answers 400.

    What the node check establishes and what it does not: each of the LENG positions is
    present, in order, and carries four match emission scores, four insert emission
    scores and seven state transitions, every one of them a FINITE number or HMMER's '*'
    (a bare float() accepts 'nan', which is not a score). Before the first position, the
    node-zero insert emissions and the begin-state transitions have to be there too -
    HMMER reads both unconditionally and a model without them will not load, which neither
    the header nor the node count shows. That refuses a numbered skeleton with no values in
    it. It does NOT establish that the numbers are the ones Dfam built from the seed
    alignment, or that nhmmer will score anything sensibly with them; nothing short of
    running HMMER would, and there is no HMMER binary here.
    """
    fam = family(ref)
    acc = fam["accession"]
    text, url = _api_text(f"/families/{acc}/hmm?{_query({'format': 'hmm'})}")
    lines = text.splitlines()
    _need(lines and lines[0].startswith("HMMER3/"), url,
          f"does not begin with a HMMER3 header: {lines[0][:60]!r}" if lines else "empty reply")
    _need(lines[-1] == "//", url, "does not end with the HMMER '//' terminator - truncated")
    _need(sum(1 for l in lines if l == "//") == 1, url, "holds more than one model")
    hdr, body = _hmm_parse(text)
    want = f"{acc}.{fam['version']}"
    _need(hdr.get("ACC") == want, url, f"model ACC is {hdr.get('ACC')!r}, not {want}")
    _need(hdr.get("LENG") == str(fam["length"]), url,
          f"model LENG is {hdr.get('LENG')!r}, not the record's {fam['length']}")
    _need(hdr.get("ALPH") == "DNA", url, f"model alphabet is {hdr.get('ALPH')!r}, not DNA")
    nodes = _hmm_nodes(body)
    numbers = [n for n, _ in nodes]
    _need(numbers == list(range(1, fam["length"] + 1)), url,
          f"model carries {len(nodes)} match states numbered "
          f"{numbers[:1] or ['-']}..{numbers[-1:] or ['-']}, not 1..{fam['length']} as its "
          f"own LENG declares")
    pro = [l for l in _hmm_prologue(body) if l.split()[:1] != ["COMPO"]]
    _need(len(pro) == 2
          and len(pro[0].split()) == 4 and all(_score(f) for f in pro[0].split())
          and len(pro[1].split()) == 7 and all(_score(f) for f in pro[1].split()), url,
          f"the model has no node-zero insert emissions and begin-state transitions before "
          f"its first match state: {pro!r:.140} - HMMER reads both unconditionally, and "
          f"neither the header nor the node count shows them missing")
    for n, trio in nodes:
        _need(len(trio) == 3, url,
              f"match state {n} has no insert and transition lines after it - the model "
              f"ends mid-node")
        em, ins, tr = (l.split() for l in trio)
        _need(len(em) >= 5 and all(_score(f) for f in em[1:5]), url,
              f"match state {n} carries no match emission scores: {trio[0][:70]!r}")
        _need(len(ins) == 4 and all(_score(f) for f in ins), url,
              f"match state {n} is not followed by four insert emission scores, each a "
              f"finite number or '*': {trio[1][:70]!r}")
        _need(len(tr) == 7 and all(_score(f) for f in tr), url,
              f"match state {n} is not followed by seven state transitions, each a finite "
              f"number or '*': {trio[2][:70]!r}")
    ga = hdr.get("GA")
    if fam["gathering_threshold"] is None:
        _need(ga is None, url, f"model carries GA {ga!r} but the record reports no gathering threshold")
    else:
        _need(ga is not None, url,
              f"model carries no GA line but the record reports {fam['gathering_threshold']}")
        try:
            ga_val = float(ga.rstrip(";").split()[0])
        except (ValueError, IndexError) as e:
            raise DfamError(f"{url}: model GA {ga!r} is not a number") from e
        _need(ga_val == fam["gathering_threshold"], url,
              f"model GA {ga_val} does not match the record's {fam['gathering_threshold']}")
    return fam, text


def consensus_fasta(ref):
    """The family's consensus as FASTA, cross-checked against the record's own copy.

    The header is '>ACCESSION.VERSION' plus a name when the family has one; uncurated
    families usually have none, so the name is never assumed.
    """
    fam = family(ref)
    acc = fam["accession"]
    text, url = _api_text(f"/families/{acc}/sequence?{_query({'format': 'fasta'})}")
    lines = text.splitlines()
    _need(len(lines) >= 2 and lines[0].startswith(">"), url, "not a FASTA record")
    head = lines[0][1:].split(None, 1)
    _need(head and head[0] == f"{acc}.{fam['version']}", url,
          f"FASTA names {head[0] if head else ''!r}, not {acc}.{fam['version']}")
    if fam["name"] is not None:
        _need(len(head) == 2 and head[1] == fam["name"], url,
              f"FASTA description is {head[1:]!r}, not the record's name {fam['name']!r}")
    seq = "".join(lines[1:]).strip()
    _need(len(seq) == fam["length"], url,
          f"sequence is {len(seq)} bases, not the declared {fam['length']}")
    _need(seq == fam["consensus"], url, "sequence differs from the record's consensus_sequence")
    return fam, text


def taxon(name):
    """Resolve a species name to one NCBI taxon id Dfam knows.

    /taxa?name= is a substring search that answers 200 for almost anything - 'Zzz' matches
    'Alternaria sp. zzz1740' - so an exact match is required rather than the first row.
    Every row is checked before the match: the API's own schema makes `id` and `name`
    required, and a row missing its name - or carrying an empty one, which no taxon has
    and no requested name can equal - is a malformed reply, not a taxon Dfam lacks. Every
    /taxa reply measured carried `code: 200`, so that field is required here too: a reply
    that drops it along with the taxa would otherwise read as a name Dfam does not hold.
    """
    if not isinstance(name, str) or not name.strip():
        raise ValueError(f"not a taxon name: {name!r}")
    status, data, url = _api_json(f"/taxa?{_query({'name': name})}", code_required=True)
    _need(status == 200 and isinstance(data, dict) and isinstance(data.get("taxa"), list), url,
          f"HTTP {status} or no 'taxa' list")
    for t in data["taxa"]:
        _need(isinstance(t, dict), url,
              f"a taxon row is not an object: {json.dumps(t)[:120]}")
        _need(isinstance(t.get("name"), str) and t["name"].strip()
              and type(t.get("id")) is int and t["id"] >= 1, url,
              f"a taxon row is not an {{id, name}} pair: {json.dumps(t)[:120]}")
    exact = [t for t in data["taxa"] if t["name"].lower() == name.strip().lower()]
    if not exact:
        raise NotFound(f"Dfam knows no taxon named {name!r} "
                       f"(nearest: {[t['name'] for t in data['taxa'][:3]]})")
    _need(len(exact) == 1, url, f"{len(exact)} taxa share the name {name!r}")
    return exact[0]["id"], exact[0]["name"]


RELATIVES = (None, "ancestors", "descendants", "both")


def _clade_params(clade_id=None, include_uncurated=False, relatives=None):
    if relatives not in RELATIVES:
        raise ValueError(f"relatives must be one of {RELATIVES}, not {relatives!r}")
    params = {}
    if include_uncurated:
        params["include_raw"] = "true"
    if clade_id is not None:
        params["clade"] = str(clade_id)
        if relatives is not None:
            params["clade_relatives"] = relatives
    return params


def family_count(clade_id=None, include_uncurated=False, relatives=None):
    """total_count from /families. With no clade this is the whole release.

    Dfam's default is curated families only; include_uncurated adds the DR records.

    The count is checked against the page it arrived with. Asked for one row, /families
    returned exactly one row whenever total_count was positive and none when it was zero,
    on every clade measured 2026-12-20. A reply declaring `total_count: 0` while carrying
    a result row contradicts itself, and taking the zero turns a populated clade into an
    empty one that reports itself complete.
    """
    params = {"limit": 1, **_clade_params(clade_id, include_uncurated, relatives)}
    status, data, url = _api_json(f"/families?{_query(params)}")
    _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
    total = data.get("total_count")
    _need(type(total) is int and total >= 0, url, f"total_count is not a count: {total!r}")
    rows = data.get("results")
    _need(isinstance(rows, list), url, f"no 'results' list beside total_count {total}")
    _need(len(rows) == min(1, total), url,
          f"total_count is {total} but the one-row page beside it carries {len(rows)} rows - "
          f"a count that contradicts its own page is not a count")
    # one row is only corroboration if it is a family: `results: [null]` has length 1 and
    # says nothing about whether the count is real
    _need(all(isinstance(r, dict) and isinstance(r.get("accession"), str) for r in rows), url,
          f"the one-row page beside total_count {total} carries no family record: "
          f"{json.dumps(rows)[:120]}")
    return total


def _at_rank(paths, tname):
    """True when a row's clade paths place it at the taxon itself - some path ends there.
    The same predicate decides the at-rank mode in families_in and accepts the row
    _lineage reads the lineage off, so the two cannot disagree about what 'at the rank'
    means."""
    low = tname.lower()
    return any(p and p[-1] == low for p in paths)


def _lineage(tid, tname, include_uncurated):
    """The taxon's own clade path, read off a family assigned at that rank - a separate
    request, so the rows checked against it are not the rows it came from. None if Dfam
    has no family at the rank, in which case no row-level lineage check is possible.

    The probe asks for the at-rank mode, so only a row that passes the at-rank predicate
    is accepted: an earlier version took any path with the taxon's name somewhere in it
    and truncated there, which let a row assigned under some other lineage supply a
    fabricated path for every later row to be checked against. The residual is named in
    the page: the lineage still comes from one family's own clade path, so a reply that
    substitutes the probe AND every row checked against it is not caught here.

    None has to mean "Dfam has no family at this rank", so the probe's own count and page
    are required to agree before it is read that way. A reply declaring three families at
    the rank and sending no row is a failed probe, and returning None for it would leave
    every row unchecked under a result that says complete.
    """
    params = {"limit": 1, **_clade_params(tid, include_uncurated, None)}
    status, data, url = _api_json(f"/families?{_query(params)}")
    _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
    total = data.get("total_count")
    _need(type(total) is int and total >= 0, url, f"total_count is not a count: {total!r}")
    rows = data.get("results")
    _need(isinstance(rows, list), url, f"no 'results' list beside total_count {total}")
    _need(len(rows) == min(1, total), url,
          f"the at-rank probe declares {total} families and carries {len(rows)} rows - a probe "
          f"that sends no row while declaring {total} would read as 'no family at this rank' "
          f"and leave every row unchecked")
    for r in rows:
        if not isinstance(r, dict):
            continue
        clades = r.get("clades")
        paths = [[p.lower() for p in c.split(";")]
                 for c in clades if isinstance(c, str)] if isinstance(clades, list) else []
        if _at_rank(paths, tname):
            return next(p for p in paths if p and p[-1] == tname.lower())
    return None


def _one_lineage(rows_paths):
    """(the deepest clade path every row sits on, the rows that do not sit on it).

    Under clade_relatives=ancestors every family returned is assigned to a taxon on one
    root-to-taxon path, so some path of every row is a prefix of the deepest of them. A
    family may carry SEVERAL clade paths and only one of them need be the ancestral
    assignment: measured 2026-12-20 on the 1,403 curated families of the human lineage, 12
    carry more than one and DF000000891 carries seven, of which exactly one (Primates) is
    on that lineage. Picking one path per row as the rows arrive - the longest that fits
    what came before, as an earlier revision did - makes the verdict depend on the order
    the rows arrive in: with DF000000891 moved to the front of the same 1,403 live rows,
    that guard refused DF000000002, an ordinary Mammalia family. This takes the deepest
    path every row can sit under, so the answer does not depend on the order.

    The candidates are the distinct paths themselves (29 of them over those 1,403 rows),
    because the deepest qualifying path is one of the paths in hand.
    """
    cands = sorted({tuple(p) for _, paths in rows_paths for p in paths}, key=len, reverse=True)
    for d in cands:
        if all(any(tuple(p) == d[:len(p)] for p in paths) for _, paths in rows_paths):
            return list(d), []
    best = (list(cands[0]), None)          # no path fits every row: report the closest
    for d in cands:
        off = [acc for acc, paths in rows_paths
               if not any(tuple(p) == d[:len(p)] for p in paths)]
        if best[1] is None or len(off) < len(best[1]):
            best = (list(d), off)
        if len(off) <= 1:
            break                          # the loop above found none with zero rows off
    return best


def families_in(species, relatives=None, include_uncurated=False, limit=None):
    """Families Dfam assigns to one species.

    `relatives` is Dfam's clade_relatives. None lists only families assigned at the taxon
    itself; 'ancestors' or 'both' adds every family assigned further up the lineage, which
    is what a genome is actually masked with. Measured 2026-12-20, curated only: Homo
    sapiens 52 at the taxon against 1403 with ancestors, Mus musculus 28 against 1362.

    limit=None takes every family the total declares, paged through /families?start= in
    blocks of PAGE; a total above MAX_ROWS is refused with the number it would have needed
    rather than answered with a silently partial list. An explicit limit asks for that
    many rows and says so in `complete`.

    Each row is checked against the mode it was asked for, not merely against the taxon
    name appearing somewhere in its path: a family assigned to Homo sapiens
    neanderthalensis is not a Homo sapiens family, and under 'ancestors' it is not an
    ancestor either. Accessions must be distinct - two copies of one family are not two
    families.

    `rows_checked` says whether every row was checked against the taxon's own lineage,
    which needs a family assigned at the rank to read that lineage off; Dfam has none for
    many species. Under 'ancestors' a second check runs either way and is not optional:
    all ancestors of one taxon lie on one path, so there must be one path every row sits
    on, and a row from another lineage sits on none of them. That check is made over the
    whole set once the rows are in, not row by row as they arrive, because a family can
    carry several clade paths and choosing one per row makes the verdict depend on the
    order Dfam happens to return them in. Under 'descendants' and 'both' there is no such
    single path, so for those two modes `rows_checked=False` means the rows carry no
    row-level check at all - read it before trusting the list.

    An unrecognised clade is silently dropped by the API rather than refused - 'Zzz'
    answered with the unfiltered total on 2026-12-20 - so the name is resolved to a taxon
    id first, and the filtered total is required to differ from the unfiltered one.
    """
    if limit is not None and (type(limit) is not int or limit < 0):
        raise ValueError(f"limit must be a non-negative integer or None, not {limit!r}")
    tid, tname = taxon(species)
    unfiltered = family_count(None, include_uncurated)
    total = family_count(tid, include_uncurated, relatives)
    _need(total != unfiltered, f"{API}/families",
          f"clade {tid} ({tname}) returned the unfiltered total {total} - the filter did not apply")
    lineage = _lineage(tid, tname, include_uncurated) if relatives is not None else None
    if limit is None:
        if total > MAX_ROWS:
            raise DfamError(f"{API}/families: {tname} ({tid}) has {total} families at this "
                            f"setting; pass limit={total} to take them all, or a smaller limit "
                            f"for a page - this call enumerates at most {MAX_ROWS} rows without "
                            f"an explicit limit")
        want = total
    else:
        want = min(total, limit)
    out, seen, start, url = [], set(), 0, f"{API}/families"
    anc = []                       # (accession, clade paths) per row, under 'ancestors'
    # The loop is bounded by construction rather than by a request budget. Every request
    # that gets past the empty-page guard below appends at least one row, so `want`
    # requests is the most any working server can need - one new row per page - and a
    # `for` over that range cannot refuse a server that is slow but advancing. An earlier
    # revision budgeted two requests per block plus two and refused five one-row pages
    # that were each making real progress, which is the error-as-absence defect pointing
    # the other way. The bound is also the second lock on the empty-page door: with that
    # guard removed the loop stops after `want` requests and the assertion below it fails,
    # instead of asking Dfam for the same page forever.
    for _ in range(want):
        if len(out) >= want:
            break
        params = {"limit": min(PAGE, want - len(out)), "start": start,
                  **_clade_params(tid, include_uncurated, relatives)}
        status, data, url = _api_json(f"/families?{_query(params)}")
        _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
        _need(data.get("total_count") == total, url,
              f"total_count moved between calls: {total} then {data.get('total_count')}")
        rows = data.get("results")
        _need(isinstance(rows, list), url, "no 'results' list")
        _need(rows, url, f"page from row {start} is empty with {len(out)} of {want} rows in hand")
        _need(len(rows) <= params["limit"], url,
              f"{len(rows)} rows for a limit of {params['limit']}")
        for r in rows:
            _need(isinstance(r, dict), url, "a result row is not an object")
            acc = r.get("accession")
            _need(isinstance(acc, str) and ACC_RE.match(acc), url, f"bad accession {acc!r}")
            _need(acc not in seen, url, f"{acc} was delivered twice - two copies of one "
                                        f"family are not two families")
            seen.add(acc)
            clades = r.get("clades")
            _need(isinstance(clades, list) and clades
                  and all(isinstance(c, str) for c in clades), url, f"{acc}: no clades")
            paths = [[p.lower() for p in c.split(";")] for c in clades]
            if relatives is None:
                _need(_at_rank(paths, tname), url,
                      f"{acc} is not assigned to {tname} itself: {clades[0][:120]!r}")
            else:
                if relatives == "ancestors":
                    # Every ancestor of one taxon lies on one root-to-taxon path, so there is
                    # one path every ancestral row sits on and a row from somewhere else sits
                    # on none. That holds whether or not the at-rank probe found a lineage -
                    # it does not for a species with no families of its own (Bos taurus and
                    # Pan troglodytes both answered 0 at the rank and several hundred on the
                    # lineage on 2026-12-20, so refusing that case would refuse ordinary use).
                    # The rows are collected here and checked as a set after the loop: a
                    # family can carry several clade paths, and choosing one per row as the
                    # rows arrive makes the verdict depend on the order they arrive in.
                    anc.append((acc, paths))
                if lineage is not None:
                    # an ancestral family sits above the taxon, so its path is a prefix of the
                    # taxon's own lineage; a descendant's path extends past it. With no family
                    # at the rank there is no lineage to check against.
                    up = any(p == lineage[:len(p)] for p in paths)
                    down = any(lineage == p[:len(lineage)] for p in paths)
                    hit = {"ancestors": up, "descendants": down, "both": up or down}[relatives]
                    _need(hit, url, f"{acc} is not on {tname}'s lineage under clade_relatives="
                                    f"{relatives}: {clades[0][:120]!r}")
            if not include_uncurated:
                _need(acc.startswith("DF"), url,
                      f"{acc} is uncurated but include_raw was not asked for")
            out.append({"accession": acc, "curation": CURATION[acc[:2]], "name": r.get("name"),
                        "title": r.get("title"), "length": r.get("length"),
                        "repeat_type": r.get("repeat_type_name")})
            if len(out) == want:
                break
        start += len(rows)
    # This cannot fail while the empty-page guard above stands: every page that gets past
    # it appends at least one row, so `want` iterations deliver `want` rows. It is the
    # backstop that makes the bounded loop refuse rather than return short if that guard
    # is ever weakened - the shape the 900-second runaway took before the loop was bounded.
    _need(len(out) == want, url,
          f"{len(out)} of {want} rows after {want} requests - paging did not advance")
    if anc:
        deepest, off = _one_lineage(anc)
        _need(not off, url,
              f"{', '.join(off[:3])}{' and others' if len(off) > 3 else ''} is not on the same "
              f"lineage as the other rows: no one clade path fits every row, and the closest "
              f"({';'.join(deepest[-3:])}) leaves {len(off)} of {len(anc)} off it")
    return {"taxon_id": tid, "taxon": tname, "relatives": relatives, "total": total,
            "unfiltered": unfiltered, "rows": out, "complete": len(out) == total,
            "rows_checked": relatives is None or lineage is not None or not out}


def annotations(assembly, chrom, start, end, nrph=True):
    """Dfam's precomputed repeat annotation for one genomic window.

    Returns {"region", "assembly_asked", "nrph_asked", "curated", "uncurated", "hits",
    "tandem_repeats"}. The reply names the sequence and the coordinates but NOT the
    assembly and NOT nrph, so those two are reported as what was asked for and nothing
    here can confirm them - an mm10 reply to an hg38 request is indistinguishable on the
    chromosome and window alone. Every hit is labelled curated or uncurated from its
    accession prefix.

    Coordinates are one-based: /annotations documents start as "one based" and end as
    "one based, fully-closed", and on 2026-12-20 all eight tandem repeats of hg38
    chr1:30000-120000 began exactly on the first base of their own repeat unit when read
    that way against the hg38 sequence. A one-base window (start == end) is a legal query
    and is not refused.

    An empty 'hits' with a matching region echo is a real answer: hg38 chr1:0-10000 and
    mm10 chr1:1000000-1100000 both answered 200 with no hits on 2026-12-20. A 404 is not:
    it means the assembly or the sequence name is unknown (dm6 has no 'chr1'), and it is
    raised rather than returned as "no repeats". So is a 429, a 500 or a 503, which are
    outages and are reported as outages, and so is a 200 whose body carries a `code`
    other than 200.

    'tandem_repeats' is returned as Dfam sent it and must not be treated as complete. The
    published mask annotations/hg38_df40/masks/chr1.bed.bgz holds a GGGGC repeat at
    1040966-1041138; on 2026-12-20 the API reported it for hg38 chr1:1040000-1042000 and
    omitted it from chr1:1030000-1050000, chr1:1000000-1100000 and chr1:1000000-2000000,
    each of which contains it, answering 0 where that file has 26 rows overlapping the
    last. Nothing in the reply marks the omission. The 'hits' list showed no such
    behaviour in any window tested. For a simple-repeat mask, read the .bed.bgz file.
    """
    for n, v in (("start", start), ("end", end)):
        if type(v) is not int or v < 0:
            raise ValueError(f"{n} must be a non-negative integer, not {v!r}")
    if start > end:
        raise ValueError(f"start {start} is above end {end}; Dfam silently reorders an "
                         f"inverted window (start=1000&end=999 answered for chr1:999-1000 "
                         f"on 2026-12-20) rather than refusing it")
    if end - start > MAX_RANGE:
        raise ValueError(f"{end - start} bp exceeds Dfam's {MAX_RANGE} bp limit for one "
                         f"/annotations call; walk the sequence in windows")
    params = {"assembly": assembly, "chrom": chrom, "start": start, "end": end,
              "nrph": "true" if nrph else "false"}
    url = f"{API}/annotations?{_query(params)}"
    status, ctype, body = _get(url, "application/json")
    preview = body[:120].decode("utf-8", "replace")
    if status == 404:
        # Dfam's own answer for an unknown assembly or sequence is a short plain-text body
        # with no content type (`Sequence chr1 Not Found In Assembly dm6`). An HTML 404 is
        # the web front end, not Dfam, and diagnosing it from the status alone would say
        # "Dfam holds no assembly of that name" about a route that never reached Dfam.
        _need(ctype != "text/html" and not body.lstrip().startswith(b"<"), url,
              f"HTTP 404 served as {ctype or 'no content type'} with a markup body "
              f"({len(body)} bytes) - that is the web front end answering, not Dfam's "
              f"answer about an assembly: {preview!r}")
        # Markup is one class of misrouted 404. An empty body, or a gateway's
        # {"message": "..."}, is another, and neither says anything about an assembly. The
        # absence diagnosis is only made for a body that IS Dfam's own not-found sentence
        # and names what was asked for. Measured 2026-12-20, there are two of them:
        # `Sequence chr1 Not Found In Assembly dm6` and `Assembly danRer11 Not Found`.
        said = body.decode("utf-8", "replace").strip()
        m = NOT_FOUND_404.match(said)
        _need(m is not None and (m.group("asm1") or m.group("asm2")) == assembly
              and (m.group("seq") is None or m.group("seq") == chrom), url,
              f"HTTP 404 whose {len(body)}-byte body is not Dfam's own not-found answer for "
              f"this request - it reads {said[:120]!r}, not 'Sequence {chrom} Not Found In "
              f"Assembly {assembly}' or 'Assembly {assembly} Not Found', so it is a 404 from "
              f"somewhere on the way and not a statement that Dfam lacks this assembly")
        raise DfamError(f"{url}: HTTP 404 - Dfam holds no assembly or sequence of that "
                        f"name, which is not the same as no repeats in this window: "
                        f"{preview!r}")
    _need(status == 200, url, f"HTTP {status} - Dfam did not answer this window; a failed "
                              f"request is not an empty one: {preview!r}")
    _need(ctype == "application/json", url,
          f"expected JSON, got {ctype or 'no content type'} ({len(body)} bytes)")
    data = _json(url, status, body, code_required=True)
    _need(isinstance(data, dict), url, "reply is not an object")
    _need(data.get("query") == f"{chrom}:{start}-{end}", url,
          f"reply describes {data.get('query')!r}, not the region asked for")
    _need(data.get("offset") == start and data.get("length") == end - start, url,
          f"reply's offset/length are {data.get('offset')!r}/{data.get('length')!r}, "
          f"not {start}/{end - start}")
    hits, tr = data.get("hits"), data.get("tandem_repeats")
    _need(isinstance(hits, list), url, "no 'hits' list")
    _need(isinstance(tr, list), url, "no 'tandem_repeats' list")
    out, seen = [], set()
    for h in hits:
        _need(isinstance(h, dict), url, "a hit is not an object")
        acc = h.get("accession")
        _need(isinstance(acc, str) and ACC_RE.match(acc), url, f"bad accession {acc!r}")
        _need(h.get("sequence") == chrom, url,
              f"{acc} is annotated on {h.get('sequence')!r}, not {chrom}")
        strand = h.get("strand")
        _need(strand in ("+", "-"), url, f"{acc}: strand is {strand!r}")
        s, e = h.get("seq_start"), h.get("seq_end")
        a_s, a_e = h.get("ali_start"), h.get("ali_end")
        _need(all(type(v) is int for v in (s, e, a_s, a_e)), url,
              f"{acc}: seq_start/seq_end/ali_start/ali_end are not integers")
        # coordinates are given in model orientation: start > end on the minus strand
        _need((s <= e) == (strand == "+") and (a_s <= a_e) == (strand == "+"), url,
              f"{acc}: strand {strand} with seq_start {s}, seq_end {e}, "
              f"ali_start {a_s}, ali_end {a_e}")
        lo, hi = (s, e) if s <= e else (e, s)
        a_lo, a_hi = (a_s, a_e) if a_s <= a_e else (a_e, a_s)
        # seq_* is the alignment envelope, ali_* the alignment inside it (apidocs)
        _need(lo <= a_lo and a_hi <= hi, url,
              f"{acc}: alignment {a_lo}-{a_hi} is not inside its envelope {lo}-{hi}")
        _need(lo <= end and hi >= start, url,
              f"{acc} at {lo}-{hi} does not overlap {chrom}:{start}-{end}")
        score = h.get("bit_score")
        _need(type(score) in (int, float) and math.isfinite(score), url,
              f"{acc}: bit_score is {score!r}")
        try:                       # e_value arrives as a string ("3.2e-28"), not a number
            ev = float(h.get("e_value"))
        except (TypeError, ValueError) as e_:
            raise DfamError(f"{url}: {acc}: e_value {h.get('e_value')!r} is not a number") from e_
        _need(math.isfinite(ev) and ev >= 0, url, f"{acc}: e_value {ev}")
        key = (acc, lo, hi, strand)
        _need(key not in seen, url, f"repeated hit {key}")
        seen.add(key)
        out.append({"accession": acc, "curation": CURATION[acc[:2]], "family": h.get("query"),
                    "type": h.get("type"), "start": lo, "end": hi,
                    "ali_start": a_lo, "ali_end": a_hi, "strand": strand,
                    "bit_score": float(score), "e_value": ev})
    simple = []
    for t in tr:
        # two checks, not one: a `null` row makes t.get() in the message raise an
        # AttributeError while the guard is building its own reason, which leaves
        # the module by a route its contract does not name
        _need(isinstance(t, dict), url, f"a tandem repeat is not an object: {t!r:.60}")
        _need(t.get("seq_acc") == chrom, url,
              f"tandem repeat on {t.get('seq_acc')!r}, not {chrom}")
        ts, te, unit = t.get("seq_start"), t.get("seq_end"), t.get("repeat_str")
        _need(type(ts) is int and type(te) is int and ts <= te, url,
              f"tandem repeat bounds {ts!r}-{te!r}")
        _need(ts <= end and te >= start, url,
              f"tandem repeat at {ts}-{te} does not overlap {chrom}:{start}-{end}")
        _need(isinstance(unit, str) and unit, url, "tandem repeat without a unit")
        _need(t.get("repeat_length") == len(unit), url,
              f"tandem repeat unit {unit!r} against repeat_length {t.get('repeat_length')!r}")
        simple.append({"start": ts, "end": te, "unit": unit})
    # (accession, start, end, strand) is asserted distinct above, so sorting on those four
    # is a TOTAL order: two rows can tie on the first three and are then separated by the
    # strand. A sort that leaves ties unbroken puts two legitimate hits in whichever order
    # they arrived, which a digest over the rows then reads as a changed answer.
    out.sort(key=lambda r: (r["start"], r["end"], r["accession"], r["strand"]))
    return {"region": data["query"], "assembly_asked": assembly, "nrph_asked": bool(nrph),
            "curated": sum(1 for r in out if r["curation"] == "curated"),
            "uncurated": sum(1 for r in out if r["curation"] == "uncurated"),
            "hits": out, "tandem_repeats": simple}


def footprint(rows, lo, hi, s="ali_start", e="ali_end"):
    """Merged bases of `rows` inside [lo, hi], one-based and closed at both ends.

    Hits overlap each other and run past the window on both sides, so each row is clipped
    to the window before it counts; summing whole hits credits the window with bases
    outside it. A row whose clipped interval is empty - one that only reaches the window
    through the wider envelope, so its alignment sits entirely outside - contributes
    nothing. It is skipped rather than counted: `max(start, lo)` above `min(end, hi)` is
    an empty intersection, and subtracting one from the other counts NEGATIVE bases and
    silently reduces the total. Empty `rows` is an answer, not an error: a window with no
    repeats has a footprint of zero.
    """
    if hi < lo:
        raise ValueError(f"window {lo}-{hi} runs backwards")
    covered, last = 0, lo - 1
    for r in sorted(rows, key=lambda r: r[s]):
        a, b = max(r[s], lo), min(r[e], hi)
        if a > b or b <= last:                 # empty inside the window, or already counted
            continue
        covered += b - max(a, last + 1) + 1
        last = b
    return covered


# ---- the release tree: discover names, never assume them -----------------------------------

def _index(url):
    """Rows of an Apache autoindex as {name: size}. The SPA answers 200 with HTML for an
    app route and 404 with the same HTML for a missing file, so a listing is only accepted
    when it carries its own 'Index of <path>' heading."""
    status, ctype, body = _get(url, "text/html")
    _need(status == 200, url, f"HTTP {status}")
    _need(ctype == "text/html", url, f"expected text/html, got {ctype or 'no content type'}")
    text = body.decode("utf-8", "replace")
    path = urllib.parse.urlsplit(url).path
    _need(f"<h1>Index of {path}</h1>" in text, url,
          f"reply is not a directory listing for {path} ({len(body)} bytes)")
    rows = {m.group(1): int(m.group(3)) for m in INDEX_ROW.finditer(text)}
    _need(rows, url, "listing has no file rows")
    return rows


def manifest(release="current"):
    """Everything the release publishes under families/, discovered from the listings.

    Nothing here is a hard-coded filename: Dfam 4.0 pruned Dfam.h5.gz and
    Dfam_curatedonly.h5.gz, both of which answered 404 on 2026-12-20, and a skill that
    fetches a remembered path gets a 104 KB HTML page named .gz.

    A release PATH and a release IDENTITY are two different things. `Dfam_4.0` names the
    path; `RELEASE_DFAM_4_0` inside it is the tree's own statement of what it holds. When
    the argument names a release rather than `current`, the two are required to agree, so
    a `Dfam_4.0/` directory serving the 3.9 tree is refused instead of recorded as 4.0.
    `current` is a moving pointer by definition and carries no such constraint; read the
    `release` field it returns to learn where it pointed.
    """
    root = _index(f"{RELEASES}/{release}/")
    marks = [m.group(0) for n in root for m in [RELEASE_MARKER.match(n)] if m]
    _need(len(marks) == 1, f"{RELEASES}/{release}/",
          f"expected exactly one RELEASE_DFAM_x_y marker, found {marks}")
    major, minor = RELEASE_MARKER.match(marks[0]).groups()
    named = re.match(r"\ADfam[_-](\d+)[._](\d+)/?\Z", release)
    _need(named is None or named.groups() == (major, minor), f"{RELEASES}/{release}/",
          f"the path names release {'.'.join(named.groups()) if named else ''} and the tree "
          f"inside it is marked {marks[0]} - a release path is not a release identity")
    out = {"release": f"{major}.{minor}", "marker": marks[0], "dirs": {}}
    for sub in ("families/", "families/FamDB/"):
        url = f"{RELEASES}/{release}/{sub}"
        rows = _index(url)
        data = {n: s for n, s in rows.items() if not n.endswith(".md5")}
        sidecars = {n for n in rows if n.endswith(".md5")}
        missing = sorted(n for n in data if n != "README.txt" and n + ".md5" not in sidecars)
        _need(not missing, url, f"published without a .md5 sidecar: {missing}")
        out["dirs"][sub] = {"url": url, "files": data, "sidecars": sidecars}
    return out


def hmm_shards(man, expect):
    """The Dfam-N.hmm.gz shard set as (names, total bytes), refused unless it is exactly
    shards 1..`expect`.

    Nothing the release publishes says how many shards there are: families/README.txt
    writes the name as `Dfam-#.hmm.gz` and no listing carries a count. A gap in the
    numbering is visible in the listing, a missing LAST shard is not - shards 1..16 read
    as a complete set of sixteen - so the number has to come from the caller and be a
    number someone measured. Measured 2026-12-20: 17 shards, 189,244,908,354 bytes.

    The set is compared by NAME, not by the number parsed out of each name. Keying on
    `int(...)` maps `Dfam-1.hmm.gz` and `Dfam-01.hmm.gz` to the same shard, so a listing
    carrying both reads as one shard and a 17-name alias set passes as seventeen while one
    canonical shard is missing from it.

    The spelling of the number is read off the listing rather than required: README.txt
    writes the name as `Dfam-#.hmm.gz` and says nothing about zero padding, so a complete
    `Dfam-01.hmm.gz`..`Dfam-17.hmm.gz` set is this release published under the other
    spelling and is accepted as such. What is refused is a listing that does not match ONE
    spelling exactly - a gap, a missing last shard, an extra shard, or the two spellings
    side by side, which is the alias case and the reason the comparison is by name.
    """
    if type(expect) is not int or expect < 1:
        raise ValueError(f"expect must be a positive integer number of shards, not {expect!r}")
    files = man["dirs"]["families/"]["files"]
    url = man["dirs"]["families/"]["url"]
    found = sorted(n for n in files if SHARD_RE.match(n))
    _need(found, url, "no Dfam-N.hmm.gz shards in the listing")
    pad = max(len(SHARD_RE.match(n).group(1)) for n in found)
    spellings = {w: [f"Dfam-{i:0{w}d}.hmm.gz" for i in range(1, expect + 1)]
                 for w in range(1, pad + 1)}
    fits = [w for w, names in spellings.items() if set(found) == set(names)]
    names = spellings[fits[0]] if fits else min(
        spellings.values(), key=lambda ns: len(set(found) ^ set(ns)))
    extra = sorted(set(found) - set(names))
    absent = sorted(set(names) - set(found))
    _need(fits, url,
          f"the listing's Dfam-N.hmm.gz files are not the {expect} expected "
          f"({names[0]}..{names[-1]}): missing {absent}, unexpected {extra} - "
          f"a set missing its last shard reads as a complete, shorter library, and a "
          f"zero-padded alias beside a canonical name reads as one shard")
    return names, sum(files[n] for n in names)


def _md5(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def published_md5(man, subdir, name):
    """The md5 Dfam publishes beside a file, read from its own sidecar."""
    d = man["dirs"][subdir]
    _need(name + ".md5" in d["sidecars"], d["url"], f"{name} has no published .md5")
    url = d["url"] + name + ".md5"
    status, ctype, body = _get(url, "text/plain")
    # the sidecars are served as application/octet-stream, so the body's own shape is the check
    _need(status == 200, url, f"HTTP {status}")
    _need(ctype != "text/html", url, f"served HTML, not a checksum ({len(body)} bytes)")
    fields = body.decode("utf-8", "replace").split()
    _need(len(fields) == 2 and re.fullmatch(r"[0-9a-f]{32}", fields[0]) and fields[1] == name,
          url, f"sidecar does not read as '<md5>  {name}': {body[:80]!r}")
    return fields[0]


def download(man, subdir, name, dest, chunk=1 << 20):
    """Fetch one published file, streamed to disk and verified against its own .md5.

    Nothing is held in memory and nothing caps the body: the HMM shards run from 3.1 GB
    to 17.7 GB each, so the reply is written to a temporary file in `chunk`-sized pieces
    with the md5 computed as it goes, and `dest` is replaced only once the published
    checksum, the listing's byte count, the gzip stream read to its end and a re-read of
    the file on disk all agree.

    Size is not the check: a truncated download can match a stated length only by
    accident. Nor is urlopen's own error handling: a partial reply (HTTP 206) carries a
    2xx status, so urlopen returns it and the explicit status check is what refuses it.
    """
    d = man["dirs"][subdir]
    _need(name in d["files"], d["url"], f"{name} is not in this release's listing")
    want_size = d["files"][name]
    want_md5 = published_md5(man, subdir, name)
    url = d["url"] + name
    os.makedirs(os.path.dirname(os.path.abspath(dest)) or ".", exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(dest)) or ".",
                               prefix=".dfam-", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            got_bytes, got_md5 = _stream(url, "application/octet-stream", f, chunk)
        _need(got_bytes == want_size, url, f"{got_bytes} bytes, listing says {want_size}")
        _need(got_md5 == want_md5, url, f"md5 {got_md5} does not match the published {want_md5}")
        if name.endswith(".gz"):
            n = 0
            try:
                with gzip.open(tmp, "rb") as g:
                    for piece in iter(lambda: g.read(1 << 20), b""):
                        n += len(piece)
            # zlib.error is NOT an OSError: invalid DEFLATE data inside a well-formed gzip
            # wrapper leaves this function as a raw zlib.error unless it is named here,
            # and the module's contract says every bad reply arrives as DfamError
            except (OSError, EOFError, zlib.error) as e:
                raise DfamError(f"{url}: gzip stream is not readable to its end: {e}") from e
            _need(n > 0, url, "gzip stream is empty")
        _need(_md5(tmp) == want_md5, url, "file on disk does not match what was verified")
        os.replace(tmp, dest)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    return {"path": dest, "bytes": want_size, "md5": want_md5, "release": man["release"]}
PYEOF
cat > checks.py <<'PYEOF'
import gzip, hashlib, io, json, os, dfam

DATED = []

def ok(cond, msg):
    if not cond:
        raise SystemExit(f"FAIL: {msg}")
    print("ok  ", msg)

def snap(cond, msg):
    """A value measured on 2026-12-20 off content Dfam can republish.

    A difference here is not the same event as a failed check: the instrument worked and the
    content moved. So it is recorded, named at the end and reported in its own words, and the
    run carries on - a republished README or a rebuilt mask must not stop the invariant
    checks behind it from running. The run still exits non-zero, because a pin nobody has to
    act on is not a pin.
    """
    if cond:
        print("ok   (dated)", msg)
    else:
        DATED.append(msg)
        print("DATED VALUE MOVED:", msg)

def raises(exc, fn, msg, text=None):
    try:
        fn()
    except exc as e:
        if type(e) is not exc:
            raise SystemExit(f"FAIL: {msg}: got {type(e).__name__}: {e}")
        if text is not None and text not in str(e):
            raise SystemExit(f"FAIL: {msg}: wrong reason: {e}")
        print("ok  ", msg)
        return
    raise SystemExit(f"FAIL: {msg}: no {exc.__name__} raised")

real = dfam._fetch
real_open = dfam._open_stream
def stub(routes):
    """Route keys match as substrings; a trailing '$' anchors to the end of the URL.

    The anchor matters: "/families/DF000000001" is also a prefix of that family's /hmm and
    /sequence URLs, so an unanchored record route would answer the model request too and a
    guard would look as though it had fired for the wrong reason.
    """
    def fake(url, accept, extra=None):
        for key, reply in routes.items():
            if url.endswith(key[:-1]) if key.endswith("$") else key in url:
                return reply if len(reply) == 4 else (*reply, url)
        return real(url, accept, extra)
    dfam._fetch = fake

def stream_stub(routes):
    """The same routing one layer down, at the opened response. download() streams to disk
    and never holds the body in memory, so its failure cases cannot be stubbed at _fetch.

    A route is (status, content type, body), optionally plus the URL the reply arrived at
    and the Content-Length it declares - the two things a streamed body can lie about that
    an in-memory one cannot.
    """
    def fake(url, accept, extra=None):
        for key, reply in routes.items():
            if url.endswith(key[:-1]) if key.endswith("$") else key in url:
                status, ctype, body = reply[:3]
                final = (reply[3] if len(reply) > 3 else None) or url
                declared = reply[4] if len(reply) > 4 else len(body)
                return (status, {"Content-Type": ctype, "Content-Length": str(declared)},
                        final, io.BytesIO(body))
        return real_open(url, accept, extra)
    dfam._open_stream = fake

# ---- live: identity and cross-endpoint agreement ------------------------------------------
mir = dfam.family("DF000000001")
ok(mir["accession"] == "DF000000001" and mir["name"] == "MIR" and mir["length"] == 262
   and mir["repeat_type"] == "SINE" and mir["curation"] == "curated",
   "DF000000001 is MIR, a curated SINE of 262 bp")
ok(mir["classification"].endswith(";SINE;tRNA_Promoter;MIR-core;L2-end"),
   "MIR's classification path ends at MIR-core;L2-end")
ok(dfam.family("df000000001")["accession"] == "DF000000001",
   "a lowercase accession is normalised to the canonical form")
fam, hmm_text = dfam.profile_hmm("DF000000001")
ok(f"ACC   DF000000001.{fam['version']}" in hmm_text and f"\nLENG  {fam['length']}\n" in hmm_text,
   "the profile HMM's ACC and LENG match the family record")
_hdr, _body = dfam._hmm_parse(hmm_text)
_nodes = dfam._hmm_nodes(_body)
ok(len(_nodes) == fam["length"] == 262 and [n for n, _ in _nodes] == list(range(1, 263)),
   "the model carries one match state per declared position, 262 of them, numbered 1 to 262")
ok(all(len(t) == 3 and len(t[1].split()) == 4 and len(t[2].split()) == 7 for _, t in _nodes),
   "every one of those 262 nodes carries its insert emissions and state transitions too")
ok(_hdr.get("MS") == "TaxId:40674 TaxName:Mammalia"
   and sum(1 for l in hmm_text.splitlines() if l.startswith("TH ")) > 1,
   "MIR's model names Mammalia as its specificity clade and carries per-taxon TH thresholds "
   "besides its single GA, so the GA is not a species-neutral number")
snap(sum(1 for l in hmm_text.splitlines() if l.startswith("TH ")) == 246,
     "MIR's model carries the 246 TH lines counted on 2026-12-20")
_, fasta = dfam.consensus_fasta("DF000000001")
ok(fasta.splitlines()[0] == f">DF000000001.{fam['version']} MIR",
   "the consensus FASTA names the same accession, version and family")
dr = dfam.family("DR000006958")
ok(dr["curation"] == "uncurated" and dr["name"] is None and dr["gathering_threshold"] is None,
   "DR000006958 is uncurated, has no name and no gathering threshold")
_, dr_hmm = dfam.profile_hmm("DR000006958")
ok("\nGA " not in dr_hmm and "NAME  DR000006958" in dr_hmm,
   "an uncurated model carries no GA line at all, so there is no --cut_ga value to apply")
raises(dfam.NotFound, lambda: dfam.family("DF999999999"), "DF999999999 is NotFound, not an error")
raises(ValueError, lambda: dfam.family("DF00000001"), "an 8-digit accession is refused before the call")
raises(ValueError, lambda: dfam.family("RF00162"), "a non-Dfam accession is refused before the call")

# ---- live: annotation of a genomic window -------------------------------------------------
ann = dfam.annotations("hg38", "chr1", 30000, 120000)
ok(ann["region"] == "chr1:30000-120000" and ann["hits"], f"hg38 chr1:30000-120000 has {len(ann['hits'])} nrph hits")
ok(ann["assembly_asked"] == "hg38" and ann["nrph_asked"] is True,
   "the reply echoes neither the assembly nor nrph, so both come back as what was asked for")
ok(ann["curated"] + ann["uncurated"] == len(ann["hits"]), "every hit is labelled curated or uncurated")
ok(all(h["start"] < h["end"] for h in ann["hits"]),
   "minus-strand coordinates are normalised, so no interval has start above end")
ok(all(h["start"] <= h["ali_start"] and h["ali_end"] <= h["end"] for h in ann["hits"]),
   "every alignment sits inside the envelope the same row reports")
ok(any(h["start"] < 30000 for h in ann["hits"]),
   "hits are not clipped to the window: at least one starts before it")
# the reply does not name the assembly, so this check asserts values only hg38 carries here
first = min(ann["hits"], key=lambda h: (h["start"], h["accession"]))
snap((first["accession"], first["family"], first["start"], first["end"], first["strand"],
      first["bit_score"], first["type"])
     == ("DF000000269", "L1MB3_3end", 29884, 30198, "+", 199.8, "LINE"),
     "the first hg38 hit of the window is L1MB3_3end/DF000000269 at 29884-30198, + strand, "
     "199.8 bits - a value an mm10 reply to this window could not satisfy")
# One anchored hit is one hit: a reply can carry it and an unrelated family further down the
# window. This digest covers the ten fields the helper returns per hit - accession, family,
# type, envelope start and end, alignment start and end, strand, bit score and E-value - so
# an inserted, dropped or edited hit fails it in any of those. It does NOT cover Dfam's model
# coordinates, which the helper does not return. The rows are digested in the module's own
# sort order, which is a total order because (accession, start, end, strand) is asserted
# distinct, so two legitimate hits cannot swap places and read as a changed answer.
HIT_TABLE = "\n".join(
    f"{h['accession']}\t{h['family']}\t{h['type']}\t{h['start']}\t{h['end']}\t"
    f"{h['ali_start']}\t{h['ali_end']}\t{h['strand']}\t{h['bit_score']!r}\t{h['e_value']!r}"
    for h in ann["hits"])
ok(len({(h["accession"], h["start"], h["end"], h["strand"]) for h in ann["hits"]})
   == len(ann["hits"]),
   "the key the hits are sorted on is distinct across every row, so the digest below is taken "
   "in a total order and not in arrival order")
snap(len(ann["hits"]) == 163
     and hashlib.md5(HIT_TABLE.encode()).hexdigest() == "4fa2f13a8af92273f9734e8fc0480be7",
     "all 163 hits of the window are the 163 measured on 2026-12-20, in those ten fields")
snap(dfam.footprint(ann["hits"], 30000, 120000) == 51687
     and dfam.footprint(ann["hits"], 30000, 120000, "start", "end") == 53996,
     "the merged footprint of the window is 51,687 bp by alignment and 53,996 by envelope")
redundant = dfam.annotations("hg38", "chr1", 30000, 120000, nrph=False)
ok(len(redundant["hits"]) > len(ann["hits"]),
   f"nrph=false returns more hits ({len(redundant['hits'])}) than nrph=true ({len(ann['hits'])})")
ok(redundant["nrph_asked"] is False, "nrph=False comes back as False, not as a missing value")

# the mask file itself, not a snapshot of it: the API's tandem repeats for this window are
# compared against the rows of the published .bed.bgz read here, so a change to either side fails
MASK = f"{dfam.RELEASES}/annotations/hg38_df40/masks/chr1.bed.bgz"
_buf = io.BytesIO()
_n, _md5 = dfam._stream(MASK, "application/octet-stream", _buf)
MASK_TEXT = gzip.decompress(_buf.getvalue()).decode()
MASK_ROWS = [l.split("\t") for l in MASK_TEXT.splitlines()]
ok(MASK_ROWS and all(len(r) == 5 and r[0] == "chr1" for r in MASK_ROWS),
   f"the published hg38 chr1 tandem-repeat mask holds {len(MASK_ROWS)} five-column chr1 rows")
# the digest is over the DECOMPRESSED rows, not the gzip bytes: a rebuild of the same content
# writes a new header timestamp, and a digest over the compressed file calls that a changed
# mask. The compressed length is pinned beside it, as a dated value rather than a check.
snap(len(MASK_ROWS) == 8614
     and hashlib.md5(MASK_TEXT.encode()).hexdigest() == "4c0459d94af3cb2473af2383282119ca",
     "the mask's 8,614 decompressed rows are the ones measured on 2026-12-20")
snap(_n == 81478 and _md5 == "2fcc598e668adf63e4c8a0a83a59c307",
     "the mask file is the 81,478 compressed bytes measured on 2026-12-20, md5 "
     "2fcc598e668adf63e4c8a0a83a59c307")
_in_window = [(int(r[1]), int(r[2]), r[3]) for r in MASK_ROWS
              if int(r[1]) <= 120000 and int(r[2]) >= 30000]
ok([(t["start"], t["end"], t["unit"]) for t in ann["tandem_repeats"]] == _in_window,
   f"the API's {len(ann['tandem_repeats'])} tandem repeats for this window are exactly the "
   f"mask file's rows over it, coordinates and unit strings alike, read from the tree in "
   f"this same run")
snap(len(_in_window) == 8, "that window holds the 8 tandem repeats measured on 2026-12-20")
empty = dfam.annotations("mm10", "chr1", 1_000_000, 1_100_000)
ok(empty["hits"] == [] and empty["region"] == "chr1:1000000-1100000",
   "an empty window answers as empty, with the region echoed back")
zero = dfam.annotations("hg38", "chr1", 0, 10000)
ok(zero["region"] == "chr1:0-10000", "start=0 survives: a falsy coordinate is not dropped")
one = dfam.annotations("hg38", "chr1", 1_040_966, 1_040_966)
ok(one["region"] == "chr1:1040966-1040966",
   "a one-base window is a legal query under Dfam's one-based, fully-closed coordinates")
# the expected text is the 404's own explanation, not just "HTTP 404": the generic non-200
# branch also says "HTTP 404", so a looser check cannot tell the two messages apart
raises(dfam.DfamError, lambda: dfam.annotations("dm6", "chr1", 1_000_000, 1_100_000),
       "a sequence name that is not in the assembly raises, never 'no repeats'",
       "HTTP 404 - Dfam holds no assembly or sequence of that name")
raises(ValueError, lambda: dfam.annotations("hg38", "chr1", 0, dfam.MAX_RANGE + 1),
       "a window one base over the limit is refused before the call")

# the megabase the page's annotation example reports, with both footprints computed here
mb = dfam.annotations("hg38", "chr1", 1_000_000, 2_000_000)
MB_ALI = dfam.footprint(mb["hits"], 1_000_000, 2_000_000)
MB_ENV = dfam.footprint(mb["hits"], 1_000_000, 2_000_000, "start", "end")
snap(len(mb["hits"]) == 1742 and MB_ALI == 362753 and MB_ENV == 376707,
     "chr1:1000000-2000000 holds 1,742 nrph hits covering 362,753 bp by alignment "
     "(36.3% of the window) and 376,707 by envelope (37.7%)")
ok(max(h["end"] for h in mb["hits"]) > 2_000_000,
   f"the furthest hit in that megabase ends at {max(h['end'] for h in mb['hits'])}, past the "
   f"window, so a footprint must clip")

# footprint() is arithmetic, so it is checked on cases rather than on the live reply alone
ok(dfam.footprint([{"s": 205, "e": 210}], 100, 200, "s", "e") == 0,
   "a row whose clipped interval is empty contributes zero bases, never a negative count")
ok(dfam.footprint([{"s": 190, "e": 220}, {"s": 205, "e": 210}], 100, 200, "s", "e") == 11,
   "an envelope reaching into the window counts only the 11 bases inside it")
ok(dfam.footprint([], 100, 200, "s", "e") == 0,
   "a window with no rows has a footprint of zero, which is an answer and not an error")
ok(dfam.footprint([{"s": 100, "e": 200}, {"s": 120, "e": 140}], 100, 200, "s", "e") == 101,
   "a row nested inside one already counted adds nothing")
ok(dfam.footprint([{"s": 1, "e": 150}, {"s": 140, "e": 300}], 100, 200, "s", "e") == 101,
   "two rows overlapping each other and both ends of the window merge to the whole window")
ok(dfam.footprint([{"s": 100, "e": 100}], 100, 200, "s", "e") == 1,
   "a one-base row counts one base, so the closed convention is not off by one")
raises(ValueError, lambda: dfam.footprint([], 200, 100, "s", "e"),
       "a backwards window is refused rather than counted as a negative span")

# ---- live: species filter -----------------------------------------------------------------
hs = dfam.families_in("Homo sapiens", limit=5)
ok(hs["taxon_id"] == 9606 and hs["total"] > 0 and len(hs["rows"]) == 5
   and all(r["curation"] == "curated" for r in hs["rows"]) and hs["rows_checked"]
   and hs["complete"] is False,
   f"Homo sapiens resolves to taxon 9606 with {hs['total']} curated families at the rank, "
   f"and a 5-row page says it is not the whole set")
HS_TOTAL = hs["total"]
_, _hs_page, _ = dfam._api_json("/families?limit=1&clade=9606")
HS_CLADE = _hs_page["results"][0]["clades"][0]      # the human lineage, as Dfam writes it
ok(HS_CLADE.startswith("root;") and HS_CLADE.endswith(";Homo sapiens"),
   "a family at the human rank carries the whole lineage, ending at Homo sapiens")
anc = dfam.families_in("Homo sapiens", relatives="ancestors")
ok(anc["total"] > hs["total"] and anc["rows_checked"] and anc["complete"]
   and len(anc["rows"]) == anc["total"] == len({r["accession"] for r in anc["rows"]}),
   f"{anc['total']} curated families sit on the human lineage, paged to the last row and all distinct")
ok(dfam.families_in("Homo sapiens", relatives="descendants", limit=1)["total"] == hs["total"],
   "clade_relatives=descendants matches the at-rank count for a leaf taxon")
raises(ValueError, lambda: dfam.families_in("Homo sapiens", relatives="cousins"),
       "an unknown clade_relatives value is refused before any request")
raises(dfam.DfamError, lambda: dfam.families_in("Mammalia", relatives="descendants"),
       "a lineage past the row cap is refused with the number it would have needed", "pass limit=")
ar = dfam.families_in("Arabidopsis thaliana", relatives="both", limit=5)
ok(ar["total"] == 0 and ar["rows"] == [] and ar["rows_checked"] and ar["complete"],
   "a lineage Dfam has not curated answers zero rather than the unfiltered list")
raises(dfam.NotFound, lambda: dfam.families_in("Zzz"),
       "an unknown species is NotFound rather than a silently unfiltered list")
ok(dfam.family_count(3702) == 0, "a clade with no curated families answers 0, not an error")
# a species with no families of its own: the at-rank probe finds no lineage to check against,
# and the result says so rather than reporting the rows as checked
bt = dfam.families_in("Bos taurus", relatives="ancestors", limit=5)
ok(bt["total"] > 0 and dfam.family_count(bt["taxon_id"]) == 0
   and bt["rows_checked"] is False and len(bt["rows"]) == 5,
   f"Bos taurus has 0 curated families at the rank and {bt['total']} on its lineage, so the "
   f"rows come back marked as not checked against the taxon's own lineage")
BT_ID, BT_TOTAL = bt["taxon_id"], bt["total"]
BT_CLADE = next(c for c in dfam.family("DF000000001")["clades"])

# ---- live: the release tree ----------------------------------------------------------------
man = dfam.manifest()
ok(man["release"] == "4.0" and man["marker"] == "RELEASE_DFAM_4_0",
   f"the release marker in the tree names Dfam {man['release']}")
shards, shard_bytes = dfam.hmm_shards(man, 17)
ok(shards == [f"Dfam-{i}.hmm.gz" for i in range(1, 18)],
   "the all-families HMM library is exactly 17 shards, Dfam-1 to Dfam-17, with no gap, no "
   "extra and no zero-padded alias")
snap(shard_bytes == 189_244_908_354,
     f"those 17 shards are the 189,244,908,354 bytes measured on 2026-12-20")
raises(dfam.DfamError, lambda: dfam.hmm_shards(man, 16),
       "a shard set one short of the number measured is refused, not taken as the library",
       "not the 16 expected")
raises(ValueError, lambda: dfam.hmm_shards(man, 0),
       "a shard count that is not a positive integer is refused before the listing is read")
fam_dir, famdb = man["dirs"]["families/"], man["dirs"]["families/FamDB/"]
snap(len(fam_dir["files"]) == 23 and len(fam_dir["sidecars"]) == 22
     and len(famdb["files"]) == 117 and len(famdb["sidecars"]) == 116,
     "families/ publishes 23 files and 22 sidecars, FamDB/ 117 and 116")
ok(sorted(n for n in famdb["files"] if not n.endswith(".h5.gz")) == ["README.txt"],
   "every FamDB file but README.txt is an .h5.gz partition")
# counts, extensions and sidecars are shape: a substituted set of 117 plausible FamDB names
# satisfies all three. This digest is over every published name and its byte count.
MANIFEST_TABLE = "\n".join(f"{sub}\t{n}\t{d['files'][n]}" for sub, d in sorted(man["dirs"].items())
                           for n in sorted(d["files"]))
snap(len(MANIFEST_TABLE.splitlines()) == 140
     and hashlib.md5(MANIFEST_TABLE.encode()).hexdigest() == "dccc1d09578762f769ba85c741a962c9",
     "all 140 published names and sizes across the two directories are the ones measured on "
     "2026-12-20 (a README edited by a byte moves this, and that is Dfam republishing, not a "
     "substituted tree - which is why it does not stop the run)")
ok("Dfam.h5.gz" not in fam_dir["files"],
   "the pruned Dfam.h5.gz name is absent from the listing, so nothing can fetch it")
pinned = dfam.manifest("Dfam_4.0")
ok(pinned["marker"] == "RELEASE_DFAM_4_0" and pinned["release"] == "4.0"
   and sorted(pinned["dirs"]["families/"]["files"]) == sorted(fam_dir["files"]),
   "the pinned release path Dfam_4.0 carries the matching marker and the same families/ names")
got = dfam.download(man, "families/FamDB/", "dfam40.uncurated.consensus.0.h5.gz",
                    "dfam_release/dfam40.uncurated.consensus.0.h5.gz")
ok(got["bytes"] == man["dirs"]["families/FamDB/"]["files"][
       "dfam40.uncurated.consensus.0.h5.gz"],
   "the uncurated consensus partition matches the md5 Dfam publishes beside it and the byte "
   "count in its own listing")
snap(got["md5"] == "e7092e3ba01d887d4e7f84c86fa2d2ba" and got["bytes"] == 264500,
     "that partition is the 264,500 bytes and md5 e7092e3ba01d887d4e7f84c86fa2d2ba measured "
     "on 2026-12-20")
raises(dfam.DfamError,
       lambda: dfam.download(man, "families/", "Dfam.h5.gz", "dfam_release/x.gz"),
       "a filename absent from the listing is refused without a request", "not in this release")
ok(dfam.MAX_BYTES < min(fam_dir["files"][n] for n in shards),
   "every HMM shard is larger than the in-memory cap, which is why download() streams")
_cap = dfam.MAX_BYTES
dfam.MAX_BYTES = 1024                 # far below the 264,500-byte partition
try:
    streamed = dfam.download(man, "families/FamDB/", "dfam40.uncurated.consensus.0.h5.gz",
                             "dfam_release/streamed.h5.gz")
    ok(streamed["bytes"] == got["bytes"]
       and os.path.getsize("dfam_release/streamed.h5.gz") == got["bytes"],
       f"a download {got['bytes'] // 1024} times the in-memory cap still completes, so the "
       f"cap does not bound a file")
finally:
    dfam.MAX_BYTES = _cap
    if os.path.exists("dfam_release/streamed.h5.gz"):
        os.unlink("dfam_release/streamed.h5.gz")

# ---- stubbed replies: every failure is DfamError, never NotFound and never an empty answer --
J, H, T = "application/json", "text/html", "text/plain"
rec = json.dumps({"accession": "DF000000001", "version": 4, "name": "MIR", "title": "t",
                  "length": 262, "classification": "root;x", "clades": ["root;y"],
                  "hmm_general_threshold": 32.86, "consensus_sequence": "A" * 262,
                  "repeat_type_name": "SINE"}).encode()
# a model with the right header and no matrix is a model with nothing in it, so the fixture
# carries all 262 match states the record declares
NODES = "".join(f"{i:>7}   0.02228  5.13440  4.65519  5.01551      {i} A x -\n"
                f"          1.38629  1.38629  1.38629  1.38629\n"
                f"          0.01658  4.80123  4.80123  1.46634  0.26236  1.09861  0.40547\n"
                for i in range(1, 263))
# node zero, as DF000000001's own model carries it: the optional COMPO line, the node-zero
# insert emissions and the begin-state transitions. HMMER reads the last two unconditionally,
# so a fixture without them would make the node-zero check pass for the wrong reason.
NODE0 = ("  COMPO   1.24875  1.66138  1.53211  1.18033\n"
         "          1.38629  1.38629  1.38629  1.38629\n"
         "          0.00054  8.21659  8.21659  1.46634  0.26236  0.00000        *\n")
hmm_ok = ("HMMER3/f [3.1b2]\nNAME  MIR\nACC   DF000000001.4\nLENG  262\nALPH  DNA\n"
          "GA    32.86;\nHMM          A        C        G        T\n"
          "            m->m     m->i     m->d     i->m     i->i     d->m     d->d\n"
          + NODE0 + NODES + "//").encode()
HMM_HEAD = ("HMMER3/f [3.1b2]\nNAME  MIR\nACC   DF000000001.4\nLENG  262\nALPH  DNA\n"
            "GA    32.86;\nHMM          A        C        G        T\n"
            "            m->m     m->i     m->d     i->m     i->i     d->m     d->d\n"
            + NODE0)
# a blank line and a '#' comment between a match line and its insert line: HMMER's own
# reader skips both, so this is a valid model and must be accepted, not read as a truncation
spaced = ("HMMER3/f [3.1b2]\nNAME  MIR\nACC   DF000000001.4\nLENG  262\nALPH  DNA\n"
          "GA    32.86;\nHMM          A        C        G        T\n"
          "            m->m     m->i     m->d     i->m     i->i     d->m     d->d\n"
          + NODE0
          + "".join(f"{i:>7}   0.02228  5.13440  4.65519  5.01551      {i} A x -\n"
                    f"\n# a line HMMER's reader passes over\n"
                    f"          1.38629  1.38629  1.38629  1.38629\n"
                    f"   \n"
                    f"          0.01658  4.80123  4.80123  1.46634  0.26236  1.09861  0.40547\n"
                    for i in range(1, 263)) + "//").encode()
# numbering is not a matrix: these three carry 262 numbered match states and nothing usable
bare_nodes = (HMM_HEAD + "".join(f"{i:>7}   0.02228  5.13440  4.65519  5.01551      {i} A x -\n"
                                 for i in range(1, 263)) + "//").encode()
valueless = (HMM_HEAD + "".join(f"{i:>7}   -  -  -  -      {i} A x -\n"
                                f"          1.38629  1.38629  1.38629  1.38629\n"
                                f"          0.01658  4.80123  4.80123  1.46634  0.26236  "
                                f"1.09861  0.40547\n"
                                for i in range(1, 263)) + "//").encode()
short_tr = (HMM_HEAD + "".join(f"{i:>7}   0.02228  5.13440  4.65519  5.01551      {i} A x -\n"
                               f"          1.38629  1.38629  1.38629  1.38629\n"
                               f"          0.01658  4.80123  4.80123  1.46634\n"
                               for i in range(1, 263)) + "//").encode()
cut_node = (HMM_HEAD + "".join(f"{i:>7}   0.02228  5.13440  4.65519  5.01551      {i} A x -\n"
                               f"          1.38629  1.38629  1.38629  1.38629\n"
                               f"          0.01658  4.80123  4.80123  1.46634  0.26236  "
                               f"1.09861  0.40547\n"
                               for i in range(1, 262))
            + "    262   4.88089  4.43347  5.01549  0.02644   2724 T x -\n//").encode()
HIT = {"accession": "DF000000269", "sequence": "chr1", "strand": "+", "seq_start": 29884,
       "seq_end": 30198, "ali_start": 29901, "ali_end": 30196, "bit_score": 199.8,
       "e_value": "3e-56", "query": "L1MB3_3end", "type": "LINE"}
ann_ok = json.dumps({"query": "chr1:30000-120000", "offset": 30000, "length": 90000,
                     "code": 200, "hits": [HIT], "tandem_repeats": []}).encode()
def listing(path, rows):
    body = "".join(f'<a href="{n}">{n}</a>  28-May-2026 21:39  {s}\n' for n, s in rows)
    return (f'<html><head><title>Index of {path}</title></head><body>'
            f'<h1>Index of {path}</h1><pre>{body}</pre></body></html>').encode()

def page(bad, n=5, total=None, clade=None):
    """A species page of n rows where the first carries `bad` instead of the good value."""
    good_row = {"accession": "DF000000001", "name": "MIR", "title": "t", "length": 262,
                "repeat_type_name": "SINE", "clades": [clade or HS_CLADE]}
    rows = [dict(good_row) for _ in range(n)]
    rows[0].update(bad)
    # total must equal what the live count call returned, or the "total moved" guard fires first
    return json.dumps({"total_count": HS_TOTAL if total is None else total,
                       "results": rows}).encode()

FAM_DIR, ROOT_DIR = "/releases/current/families/", "/releases/current/"
idx = listing(FAM_DIR, [("Dfam-1.hmm.gz", 10), ("Dfam-1.hmm.gz.md5", 48)])
root_idx = listing(ROOT_DIR, [("RELEASE_DFAM_4_0", 0), ("relnotes.txt", 17797)])
def shard_listing(upto, extra=()):
    rows = [(f"Dfam-{i}.hmm.gz", 1000) for i in range(1, upto + 1)]
    rows += [(f"Dfam-{i}.hmm.gz.md5", 49) for i in range(1, upto + 1)]
    for name in extra:
        rows += [(name, 1000), (name + ".md5", 49)]
    return listing(FAM_DIR, rows)

cases = [
    ("HTML page with HTTP 200 instead of a record",
     {"/families/DF000000001$": (200, H, b"<!doctype html><html></html>")},
     lambda: dfam.family("DF000000001"), "expected JSON"),
    ("a record for a different accession",
     {"/families/DF000000001$": (200, J, rec.replace(b"DF000000001", b"DF000000002"))},
     lambda: dfam.family("DF000000001"), "asked for DF000000001"),
    ("HTTP 500 is not NotFound",
     {"/families/DF000000001$": (500, J, b"{}")},
     lambda: dfam.family("DF000000001"), "HTTP 500"),
    ("a 404 served as the front end's HTML instead of Dfam's own answer",
     {"/annotations?": (404, H, b"<!doctype html><html><body>not found</body></html>")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000),
     "that is the web front end answering, not Dfam's answer about an assembly"),
    # markup is one class of misrouted 404. An empty body and a gateway's JSON message are
    # two more, and neither says anything about an assembly either
    ("a 404 with an empty body where the not-found sentence belongs",
     {"/annotations?": (404, T, b"")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000),
     "is not Dfam's own not-found answer for this request"),
    ("a gateway's 404 message in place of the not-found sentence",
     {"/annotations?": (404, J, b'{"message":"route unavailable"}')},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000),
     "is not Dfam's own not-found answer for this request"),
    ("a 404 whose not-found sentence names a different assembly",
     {"/annotations?": (404, T, b"Sequence chr1 Not Found In Assembly mm10")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000),
     "is not Dfam's own not-found answer for this request"),
    ("a 404 whose not-found sentence names a different sequence",
     {"/annotations?": (404, T, b"Sequence chrX Not Found In Assembly hg38")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000),
     "is not Dfam's own not-found answer for this request"),
    ("HTTP 429 after every retry is not NotFound",
     {"/families/DF000000001$": (429, J, b"{}")},
     lambda: dfam.family("DF000000001"), "HTTP 429"),
    ("a 404 whose body is not Dfam's empty not-found reply",
     {"/families/DF000000001$": (404, J, b'{"message":"not found"}')},
     lambda: dfam.family("DF000000001"), "not Dfam's empty not-found"),
    ("a redirect that lands on another host",
     {"/families/DF000000001$": (200, J, rec, "https://evil.example/api/families/DF000000001")},
     lambda: dfam.family("DF000000001"), "arrived from"),
    ("a redirect to a different family on the same host",
     {"/families/DF000000001$": (404, J, b"{}", "https://dfam.org/api/families/DF999999999")},
     lambda: dfam.family("DF000000001"), "arrived from"),
    ("a redirect that keeps the path and changes the query",
     {"/annotations?": (200, J, ann_ok, "https://dfam.org/api/annotations?assembly=mm10&"
                                        "chrom=chr1&start=30000&end=120000&nrph=true")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "arrived from"),
    ("a consensus shorter than the declared length",
     {"/families/DF000000001$": (200, J, rec.replace(b'"A" * 262', b'"AC"')
                                .replace(b"A" * 262, b"AC"))},
     lambda: dfam.family("DF000000001"), "not the declared length"),
    ("a gathering threshold that arrived as a string",
     {"/families/DF000000001$": (200, J, rec.replace(b"32.86,", b'"32.86",'))},
     lambda: dfam.family("DF000000001"), "neither absent nor a finite number"),
    ("duplicate JSON keys in a record",
     {"/families/DF000000001$": (200, J, rec.replace(b'{"accession": "DF000000001"',
                                                    b'{"accession": "DF000000002", "accession": "DF000000001"'))},
     lambda: dfam.family("DF000000001"), "malformed JSON"),
    ("a model truncated before its // terminator",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (200, T, hmm_ok[:-3])},
     lambda: dfam.profile_hmm("DF000000001"), "truncated"),
    ("a model header with the right ACC, LENG and GA and no matrix at all",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, ("HMMER3/f [3.1b2]\nNAME  MIR\nACC   DF000000001.4\nLENG  262\n"
                         "ALPH  DNA\nGA    32.86;\n//").encode())},
     lambda: dfam.profile_hmm("DF000000001"), "0 match states"),
    ("a model of 262 match lines with no insert or transition lines under them",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (200, T, bare_nodes)},
     lambda: dfam.profile_hmm("DF000000001"),
     "is not followed by four insert emission scores"),
    ("a model whose match states carry placeholders where the emission scores belong",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (200, T, valueless)},
     lambda: dfam.profile_hmm("DF000000001"), "carries no match emission scores"),
    ("a model whose nodes carry four state transitions where seven belong",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (200, T, short_tr)},
     lambda: dfam.profile_hmm("DF000000001"),
     "is not followed by seven state transitions"),
    ("a model that ends in the middle of its last node",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (200, T, cut_node)},
     lambda: dfam.profile_hmm("DF000000001"),
     "match state 262 has no insert and transition lines after it"),
    ("a model carrying nan where a state transition belongs",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, hmm_ok.replace(
          b"          0.01658  4.80123  4.80123  1.46634  0.26236  1.09861  0.40547",
          b"          0.01658  4.80123  4.80123  1.46634  0.26236      nan  0.40547", 1))},
     lambda: dfam.profile_hmm("DF000000001"),
     "is not followed by seven state transitions, each a finite number"),
    ("a model carrying inf where a node's insert emission belongs",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, hmm_ok.replace(
          b"      1   0.02228  5.13440  4.65519  5.01551      1 A x -\n"
          b"          1.38629  1.38629  1.38629  1.38629",
          b"      1   0.02228  5.13440  4.65519  5.01551      1 A x -\n"
          b"          1.38629  1.38629  1.38629      inf"))},
     lambda: dfam.profile_hmm("DF000000001"),
     "is not followed by four insert emission scores, each a finite number"),
    ("a model carrying inf in its node-zero insert emissions",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, hmm_ok.replace(b"          1.38629  1.38629  1.38629  1.38629",
                                       b"          1.38629  1.38629  1.38629      inf", 1))},
     lambda: dfam.profile_hmm("DF000000001"),
     "has no node-zero insert emissions and begin-state transitions"),
    ("a model with all 262 match states and no node-zero lines at all",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, hmm_ok.replace(NODE0.encode(), b""))},
     lambda: dfam.profile_hmm("DF000000001"),
     "has no node-zero insert emissions and begin-state transitions"),
    ("a model whose node-zero transitions are four where seven belong",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, hmm_ok.replace(
          b"          0.00054  8.21659  8.21659  1.46634  0.26236  0.00000        *",
          b"          0.00054  8.21659  8.21659  1.46634"))},
     lambda: dfam.profile_hmm("DF000000001"),
     "has no node-zero insert emissions and begin-state transitions"),
    ("a model one match state short of its own LENG",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, hmm_ok.replace(
          b"    262   0.02228  5.13440  4.65519  5.01551      262 A x -\n"
          b"          1.38629  1.38629  1.38629  1.38629\n"
          b"          0.01658  4.80123  4.80123  1.46634  0.26236  1.09861  0.40547\n", b""))},
     lambda: dfam.profile_hmm("DF000000001"), "261 match states"),
    ("a model for another family",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, hmm_ok.replace(b"DF000000001.4", b"DF000000002.4"))},
     lambda: dfam.profile_hmm("DF000000001"), "model ACC is"),
    ("a model whose LENG contradicts the record",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (200, T, hmm_ok.replace(b"LENG  262", b"LENG  263"))},
     lambda: dfam.profile_hmm("DF000000001"), "model LENG is"),
    ("a model whose GA contradicts the record",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (200, T, hmm_ok.replace(b"GA    32.86;", b"GA    40.00;"))},
     lambda: dfam.profile_hmm("DF000000001"), "does not match the record"),
    ("a model with no GA where the record reports one",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (200, T, hmm_ok.replace(b"GA    32.86;\n", b""))},
     lambda: dfam.profile_hmm("DF000000001"), "carries no GA line"),
    ("two models concatenated into one reply",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (200, T, hmm_ok + b"\n" + hmm_ok)},
     lambda: dfam.profile_hmm("DF000000001"), "more than one model"),
    ("a FASTA record for another family",
     {"/families/DF000000001$": (200, J, rec),
      "/sequence?": (200, T, b">DF000000002.4 MIR\n" + b"A" * 262)},
     lambda: dfam.consensus_fasta("DF000000001"), "FASTA names"),
    ("a FASTA whose sequence is not the record's consensus",
     {"/families/DF000000001$": (200, J, rec),
      "/sequence?": (200, T, b">DF000000001.4 MIR\n" + b"C" * 262)},
     lambda: dfam.consensus_fasta("DF000000001"), "differs from the record"),
    ("an annotation reply for a different region",
     {"/annotations?": (200, J, ann_ok.replace(b"chr1:30000-120000", b"chr1:40000-130000"))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "not the region asked for"),
    ("an annotation reply whose offset does not match",
     {"/annotations?": (200, J, ann_ok.replace(b'"offset": 30000', b'"offset": 0'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "offset/length are"),
    ("an error delivered inside a 200 annotation body",
     {"/annotations?": (200, J, json.dumps(
         {"query": "chr1:30000-120000", "offset": 30000, "length": 90000, "code": 503,
          "message": "upstream unavailable", "hits": [], "tandem_repeats": []}).encode())},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "code 503 in the body"),
    ("an annotation reply with no code field at all",
     {"/annotations?": (200, J, ann_ok.replace(b'"code": 200, ', b""))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "code None in the body"),
    ("a hit annotated on another chromosome",
     {"/annotations?": (200, J, ann_ok.replace(b'"sequence": "chr1"', b'"sequence": "chr2"'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "not chr1"),
    ("a hit whose strand contradicts its coordinate order",
     {"/annotations?": (200, J, ann_ok.replace(b'"strand": "+"', b'"strand": "-"'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "with seq_start"),
    ("a hit whose alignment falls outside its own envelope",
     {"/annotations?": (200, J, ann_ok.replace(b'"ali_start": 29901', b'"ali_start": 29800'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "is not inside its envelope"),
    ("a hit with an accession in neither the DF nor the DR series",
     {"/annotations?": (200, J, ann_ok.replace(b"DF000000269", b"XX000000269"))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "bad accession"),
    ("an e_value that is not a number",
     {"/annotations?": (200, J, ann_ok.replace(b'"3e-56"', b'"n/a"'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "is not a number"),
    ("the SPA's 200 HTML where a directory listing belongs",
     {"/releases/current/$": (200, H, b"<!doctype html><html><body>app</body></html>")},
     lambda: dfam.manifest(), "not a directory listing"),
    ("a listing whose shard numbering has a gap",
     {"/releases/current/families/$": (200, H, listing(FAM_DIR, [
         ("Dfam-1.hmm.gz", 10), ("Dfam-1.hmm.gz.md5", 48),
         ("Dfam-3.hmm.gz", 10), ("Dfam-3.hmm.gz.md5", 48)]))},
     lambda: dfam.hmm_shards(dfam.manifest(), 3), "not the 3 expected"),
    ("a listing missing only its last shard",
     {"/releases/current/families/$": (200, H, shard_listing(16))},
     lambda: dfam.hmm_shards(dfam.manifest(), 17), "not the 17 expected"),
    ("a listing carrying one shard more than the release published",
     {"/releases/current/families/$": (200, H, shard_listing(18))},
     lambda: dfam.hmm_shards(dfam.manifest(), 17), "not the 17 expected"),
    ("a zero-padded alias beside the canonical shard it duplicates",
     {"/releases/current/families/$": (200, H, shard_listing(17, ["Dfam-01.hmm.gz"]))},
     lambda: dfam.hmm_shards(dfam.manifest(), 17), "unexpected ['Dfam-01.hmm.gz']"),
    ("a zero-padded alias standing in for the canonical shard",
     {"/releases/current/families/$": (200, H, listing(FAM_DIR, [
         (f"Dfam-{i}.hmm.gz", 1000) for i in range(2, 18)]
         + [(f"Dfam-{i}.hmm.gz.md5", 49) for i in range(2, 18)]
         + [("Dfam-01.hmm.gz", 1000), ("Dfam-01.hmm.gz.md5", 49)]))},
     lambda: dfam.hmm_shards(dfam.manifest(), 17), "missing ['Dfam-1.hmm.gz']"),
    ("a release path that names 4.0 over a tree marked 3.9",
     {"/releases/Dfam_4.0/$": (200, H, listing("/releases/Dfam_4.0/",
                                               [("RELEASE_DFAM_3_9", 0), ("relnotes.txt", 17797)]))},
     lambda: dfam.manifest("Dfam_4.0"), "a release path is not a release identity"),
    ("a data file published with no .md5 sidecar",
     {"/releases/current/families/$": (200, H, listing(FAM_DIR, [("Dfam-1.hmm.gz", 10)]))},
     lambda: dfam.manifest(), "without a .md5 sidecar"),
    ("a release root with no RELEASE_DFAM marker",
     {"/releases/current/$": (200, H, listing(ROOT_DIR, [("relnotes.txt", 17797)]))},
     lambda: dfam.manifest(), "exactly one RELEASE_DFAM"),
    ("a release root naming two different releases",
     {"/releases/current/$": (200, H, listing(ROOT_DIR, [("RELEASE_DFAM_4_0", 0),
                                                         ("RELEASE_DFAM_3_9", 0)]))},
     lambda: dfam.manifest(), "exactly one RELEASE_DFAM"),
    ("a listing served as a subdirectory's listing",
     {"/releases/current/$": (200, H, idx)},
     lambda: dfam.manifest(), "not a directory listing for /releases/current/"),
    ("a listing answered with HTTP 404",
     {"/releases/current/$": (404, H, root_idx)},
     lambda: dfam.manifest(), "HTTP 404"),
    ("a listing answered as JSON",
     {"/releases/current/$": (200, J, root_idx)},
     lambda: dfam.manifest(), "expected text/html"),
    ("a listing with a heading and no rows",
     {"/releases/current/$": (200, H, listing(ROOT_DIR, []))},
     lambda: dfam.manifest(), "no file rows"),
    ("a families listing with no HMM shards at all",
     {"/releases/current/families/$": (200, H, listing(FAM_DIR, [("README.txt", 3513),
                                                                 ("RepeatPeps.lib.gz", 9),
                                                                 ("RepeatPeps.lib.gz.md5", 52)]))},
     lambda: dfam.hmm_shards(dfam.manifest(), 17), "no Dfam-N.hmm.gz shards"),

    # --- the plain-text API surface -------------------------------------------------------
    ("a model request answered 404",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (404, T, b"")},
     lambda: dfam.profile_hmm("DF000000001"), "HTTP 404"),
    ("a model request answered as JSON",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (200, J, b"{}")},
     lambda: dfam.profile_hmm("DF000000001"), "expected text/plain"),
    ("a model request answered with markup carrying a text/plain label",
     {"/families/DF000000001$": (200, J, rec), "/hmm?": (200, T, b"  <html>nope</html>")},
     lambda: dfam.profile_hmm("DF000000001"), "body is markup"),
    ("a model request whose body is not UTF-8",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, b"HMMER3/f [3.1b2]\nNAME  \xff\xfe\nACC   DF000000001.4\n//")},
     lambda: dfam.profile_hmm("DF000000001"), "body is not UTF-8"),

    # --- record fields --------------------------------------------------------------------
    ("a record that arrived as a JSON list",
     {"/families/DF000000001$": (200, J, b"[]")},
     lambda: dfam.family("DF000000001"), "reply is not an object"),
    ("a record whose version is zero",
     {"/families/DF000000001$": (200, J, rec.replace(b'"version": 4', b'"version": 0'))},
     lambda: dfam.family("DF000000001"), "version is not a positive integer"),
    ("a record whose length is zero",
     {"/families/DF000000001$": (200, J, rec.replace(b'"length": 262', b'"length": 0'))},
     lambda: dfam.family("DF000000001"), "length is not a positive integer"),
    ("a classification that is not root-anchored",
     {"/families/DF000000001$": (200, J, rec.replace(b'"root;x"', b'"Interspersed_Repeat"'))},
     lambda: dfam.family("DF000000001"), "not a root-anchored path"),
    ("clades delivered as a bare string",
     {"/families/DF000000001$": (200, J, rec.replace(b'["root;y"]', b'"root;y"'))},
     lambda: dfam.family("DF000000001"), "not a list of root-anchored paths"),

    # --- model and consensus fields ---------------------------------------------------------
    ("a model with no HMMER3 header line",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, hmm_ok.replace(b"HMMER3/f [3.1b2]\n", b""))},
     lambda: dfam.profile_hmm("DF000000001"), "does not begin with a HMMER3 header"),
    ("a protein model where a DNA model belongs",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, hmm_ok.replace(b"ALPH  DNA", b"ALPH  amino"))},
     lambda: dfam.profile_hmm("DF000000001"), "not DNA"),
    ("a GA line on a family the record says has none",
     {"/families/DF000000001$": (200, J, rec.replace(b'"hmm_general_threshold": 32.86,', b"")),
      "/hmm?": (200, T, hmm_ok)},
     lambda: dfam.profile_hmm("DF000000001"), "but the record reports no gathering threshold"),
    ("a GA line that is not a number",
     {"/families/DF000000001$": (200, J, rec),
      "/hmm?": (200, T, hmm_ok.replace(b"GA    32.86;", b"GA    high;"))},
     lambda: dfam.profile_hmm("DF000000001"), "is not a number"),
    ("a consensus reply that is not FASTA",
     {"/families/DF000000001$": (200, J, rec), "/sequence?": (200, T, b"ACGT\n")},
     lambda: dfam.consensus_fasta("DF000000001"), "not a FASTA record"),
    ("a FASTA naming a different family on the description line",
     {"/families/DF000000001$": (200, J, rec),
      "/sequence?": (200, T, b">DF000000001.4 NOTMIR\n" + b"A" * 262)},
     lambda: dfam.consensus_fasta("DF000000001"), "FASTA description is"),
    ("a FASTA truncated to a complete line",
     {"/families/DF000000001$": (200, J, rec),
      "/sequence?": (200, T, b">DF000000001.4 MIR\n" + b"A" * 60)},
     lambda: dfam.consensus_fasta("DF000000001"), "not the declared 262"),

    # --- taxa and the species filter ---------------------------------------------------------
    ("a taxa reply with no taxa list",
     {"/taxa?": (200, J, b'{"taxa":"Homo sapiens","code":200}')},
     lambda: dfam.taxon("Homo sapiens"), "no 'taxa' list"),
    ("a taxa row with an id and no name",
     {"/taxa?": (200, J, b'{"taxa":[{"id":9606}],"code":200}')},
     lambda: dfam.taxon("Homo sapiens"), "not an {id, name} pair"),
    ("a taxa row whose name arrived empty",
     {"/taxa?": (200, J, b'{"taxa":[{"id":9606,"name":""}],"code":200}')},
     lambda: dfam.taxon("Homo sapiens"), "not an {id, name} pair"),
    ("a taxa row that is null",
     {"/taxa?": (200, J, b'{"taxa":[null],"code":200}')},
     lambda: dfam.taxon("Homo sapiens"), "not an object"),
    ("an outage delivered as an empty taxa list under HTTP 200",
     {"/taxa?": (200, J, b'{"taxa":[],"message":"backend unavailable"}')},
     lambda: dfam.taxon("Homo sapiens"), "carries no code of its own"),
    ("two taxa sharing one name",
     {"/taxa?": (200, J, b'{"taxa":[{"id":9606,"name":"Homo sapiens"},'
                         b'{"id":1,"name":"homo sapiens"}],"code":200}')},
     lambda: dfam.taxon("Homo sapiens"), "share the name"),
    ("a taxon id that arrived as a string",
     {"/taxa?": (200, J, b'{"taxa":[{"id":"9606","name":"Homo sapiens"}],"code":200}')},
     lambda: dfam.taxon("Homo sapiens"), "not an {id, name} pair"),
    ("a family count answered 500",
     {"limit=1": (500, J, b"{}")},
     lambda: dfam.family_count(), "HTTP 500"),
    ("a family count with no total_count",
     {"limit=1": (200, J, b'{"results":[]}')},
     lambda: dfam.family_count(), "total_count is not a count"),
    ("a clade filter that silently did not apply",
     {"limit=1&clade=9606": (200, J, json.dumps(
         {"total_count": dfam.family_count(), "results": [{"accession": "DF000000001"}]}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "the filter did not apply"),
    ("a count declaring zero families beside a page that carries one",
     {"limit=1&clade=9606": (200, J, json.dumps(
         {"total_count": 0, "results": [{"accession": "DF000000001"}]}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "contradicts its own page"),
    ("a count declaring families beside an empty page",
     {"limit=1&clade=9606": (200, J, json.dumps({"total_count": 7, "results": []}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "contradicts its own page"),
    ("a count with no results list beside it",
     {"limit=1&clade=9606": (200, J, json.dumps({"total_count": 7}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "no 'results' list beside total_count"),
    # `[null]` has length 1 and corroborates nothing: a page of one row is only evidence for
    # a positive count if the row is a family
    ("a count whose one-row page carries a null instead of a family",
     {"limit=1&clade=9606": (200, J, b'{"total_count":1,"results":[null]}')},
     lambda: dfam.families_in("Homo sapiens", limit=5), "carries no family record"),
    ("a count whose one-row page carries a row with no accession",
     {"limit=1&clade=9606": (200, J, b'{"total_count":1,"results":[{"name":"x"}]}')},
     lambda: dfam.families_in("Homo sapiens", limit=5), "carries no family record"),
    # the at-rank probe decides whether every row gets checked against the taxon's own
    # lineage, so "no row" must mean no family at the rank and nothing else
    ("an at-rank probe declaring families and sending no row",
     {"limit=1&clade=9606$": (200, J, b'{"total_count":3,"results":[]}')},
     lambda: dfam.families_in("Homo sapiens", relatives="ancestors", limit=5),
     "would read as 'no family at this rank' and leave every row unchecked"),
    ("an at-rank probe with no total_count of its own",
     {"limit=1&clade=9606$": (200, J, b'{"results":[]}')},
     lambda: dfam.families_in("Homo sapiens", relatives="ancestors", limit=5),
     "total_count is not a count"),
    ("an at-rank probe whose results arrived as an object",
     {"limit=1&clade=9606$": (200, J, b'{"total_count":1,"results":{"accession":"DF000000053"}}')},
     lambda: dfam.families_in("Homo sapiens", relatives="ancestors", limit=5),
     "no 'results' list beside total_count"),
    ("a species page answered 500",
     {"limit=5&start=0": (500, J, b"{}")},
     lambda: dfam.families_in("Homo sapiens", limit=5), "HTTP 500"),
    ("a species page whose total moved between calls",
     {"limit=5&start=0": (200, J, json.dumps({"total_count": HS_TOTAL + 1, "results": []}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "total_count moved between calls"),
    ("a species page with no results list",
     {"limit=5&start=0": (200, J, json.dumps({"total_count": HS_TOTAL}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "no 'results' list"),
    ("a species page carrying more rows than the limit asked for",
     {"limit=5&start=0": (200, J, page({}, n=6))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "rows for a limit of"),
    ("a species page short of the rows its total implies",
     {"limit=5&start=0": (200, J, json.dumps({"total_count": HS_TOTAL, "results": []}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "is empty with 0 of 5 rows in hand"),
    ("a second page that runs out before the total is in",
     {"limit=500&start=500": (200, J, json.dumps({"total_count": 1403, "results": []}).encode())},
     lambda: dfam.families_in("Homo sapiens", relatives="ancestors"),
     "is empty with 500 of 1403 rows in hand"),
    ("the same family delivered twice in one page",
     {"limit=5&start=0": (200, J, json.dumps({"total_count": HS_TOTAL, "results": [
         {"accession": "DF000000053", "name": "x", "title": "t", "length": 262,
          "repeat_type_name": "SINE", "clades": [HS_CLADE]}] * 5}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "was delivered twice"),
    ("the lineage probe answered 500 while the count succeeded",
     {"limit=1&clade=9606$": (500, J, b"{}")},
     lambda: dfam.families_in("Homo sapiens", relatives="ancestors", limit=5), "HTTP 500"),
    ("an ancestral page carrying a family from another lineage",
     {"limit=5&start=0&clade=9606&clade_relatives=ancestors": (200, J, page(
         {"clades": ["root;cellular organisms;Viridiplantae"]}, total=anc["total"]))},
     lambda: dfam.families_in("Homo sapiens", relatives="ancestors", limit=5),
     "is not on Homo sapiens's lineage"),
    ("an ancestral page carrying a family from a subspecies below the taxon",
     {"limit=5&start=0&clade=9606&clade_relatives=ancestors": (200, J, page(
         {}, clade=HS_CLADE + ";Homo sapiens neanderthalensis", total=anc["total"]))},
     lambda: dfam.families_in("Homo sapiens", relatives="ancestors", limit=5),
     "is not on Homo sapiens's lineage"),
    ("an at-rank page carrying a family assigned to a subspecies",
     {"limit=5&start=0": (200, J, page({}, clade=HS_CLADE + ";Homo sapiens neanderthalensis"))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "not assigned to Homo sapiens itself"),
    ("a result row that is not an object",
     {"limit=5&start=0": (200, J, json.dumps({"total_count": HS_TOTAL,
                                      "results": ["DF000000001", 1, 2, 3, 4]}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "not an object"),
    ("a result row with an accession in no Dfam series",
     {"limit=5&start=0": (200, J, page({"accession": "XX000000001"}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "bad accession"),
    ("a result row with no clades",
     {"limit=5&start=0": (200, J, page({"clades": []}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "no clades"),
    ("a result row whose clades are a bare string",
     {"limit=5&start=0": (200, J, page({"clades": "root;cellular organisms;Homo sapiens"}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "no clades"),
    ("a result row for a family in another clade",
     {"limit=5&start=0": (200, J, page({"clades": ["root;cellular organisms;Mus musculus"]}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "not assigned to Homo sapiens itself"),
    ("a clade match on a substring rather than a rank",
     {"limit=5&start=0": (200, J, page({"clades": ["root;Homo sapiens neanderthalensis"]}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "not assigned to Homo sapiens itself"),
    ("an uncurated row in a curated-only page",
     {"limit=5&start=0": (200, J, page({"accession": "DR000006958"}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "uncurated but include_raw"),

    # --- annotation rows ----------------------------------------------------------------------
    # the expected text is the outage branch's own wording: both branches print "HTTP 500",
    # so a check on the status alone cannot tell an outage message from one that diagnoses
    # an absent assembly, which is the sentence this page exists to refuse
    ("an annotation HTTP 500 with a JSON body",
     {"/annotations?": (500, J, b"{}")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000),
     "Dfam did not answer this window; a failed request is not an empty one"),
    ("an annotation HTTP 503 is an outage, not an empty window",
     {"/annotations?": (503, J, b"{}")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000),
     "Dfam did not answer this window; a failed request is not an empty one"),
    ("a null tandem repeat row",
     {"/annotations?": (200, J, ann_ok.replace(b'"tandem_repeats": []',
                                               b'"tandem_repeats": [null]'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000),
     "a tandem repeat is not an object"),
    ("an annotation reply that arrived as a list",
     {"/annotations?": (200, J, b"[]")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "reply is not an object"),
    ("an annotation window answered 200 with the SPA's HTML",
     {"/annotations?": (200, H, b"<!doctype html><html><body>app</body></html>")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "expected JSON"),
    ("an annotation reply with no hits list",
     {"/annotations?": (200, J, ann_ok.replace(b'"hits":', b'"hitz":'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "no 'hits' list"),
    ("an annotation reply with no tandem_repeats list",
     {"/annotations?": (200, J, ann_ok.replace(b'"tandem_repeats":', b'"tr":'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "no 'tandem_repeats' list"),
    ("a hit that is not an object",
     {"/annotations?": (200, J, ann_ok.replace(b'"hits": [{', b'"hits": ["x", {'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "a hit is not an object"),
    ("a hit on neither strand",
     {"/annotations?": (200, J, ann_ok.replace(b'"strand": "+"', b'"strand": "?"'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "strand is"),
    ("a hit whose coordinates arrived as strings",
     {"/annotations?": (200, J, ann_ok.replace(b'"seq_start": 29884', b'"seq_start": "29884"'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "are not integers"),
    ("a hit with no alignment coordinates at all",
     {"/annotations?": (200, J, ann_ok.replace(b'"ali_start": 29901, ', b""))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "are not integers"),
    ("a hit that does not overlap the window asked for",
     {"/annotations?": (200, J, ann_ok.replace(b'"seq_start": 29884, "seq_end": 30198',
                                               b'"seq_start": 200000, "seq_end": 200300')
                                      .replace(b'"ali_start": 29901, "ali_end": 30196',
                                               b'"ali_start": 200001, "ali_end": 200299'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "does not overlap"),
    ("a bit score that arrived as a string",
     {"/annotations?": (200, J, ann_ok.replace(b'"bit_score": 199.8', b'"bit_score": "199.8"'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "bit_score is"),
    ("a negative E-value",
     {"/annotations?": (200, J, ann_ok.replace(b'"3e-56"', b'"-3e-56"'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "e_value -"),
    ("the same hit delivered twice",
     {"/annotations?": (200, J, json.dumps(json.loads(
         ann_ok.decode()) | {"hits": json.loads(ann_ok.decode())["hits"] * 2}).encode())},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "repeated hit"),
    ("a tandem repeat on another sequence",
     {"/annotations?": (200, J, ann_ok.replace(b'"tandem_repeats": []', b'"tandem_repeats": '
         b'[{"seq_acc":"chr2","seq_start":30863,"seq_end":30959,"repeat_str":"TC","repeat_length":2}]'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "tandem repeat on"),
    ("a tandem repeat outside the window asked for",
     {"/annotations?": (200, J, ann_ok.replace(b'"tandem_repeats": []', b'"tandem_repeats": '
         b'[{"seq_acc":"chr1","seq_start":160001,"seq_end":160040,"repeat_str":"TC","repeat_length":2}]'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "does not overlap"),
    ("a tandem repeat whose bounds run backwards",
     {"/annotations?": (200, J, ann_ok.replace(b'"tandem_repeats": []', b'"tandem_repeats": '
         b'[{"seq_acc":"chr1","seq_start":30959,"seq_end":30863,"repeat_str":"TC","repeat_length":2}]'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "tandem repeat bounds"),
    ("a tandem repeat with no unit",
     {"/annotations?": (200, J, ann_ok.replace(b'"tandem_repeats": []', b'"tandem_repeats": '
         b'[{"seq_acc":"chr1","seq_start":30863,"seq_end":30959,"repeat_str":"","repeat_length":0}]'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "without a unit"),
    ("a tandem repeat whose unit contradicts its stated length",
     {"/annotations?": (200, J, ann_ok.replace(b'"tandem_repeats": []', b'"tandem_repeats": '
         b'[{"seq_acc":"chr1","seq_start":30863,"seq_end":30959,"repeat_str":"TC","repeat_length":5}]'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "against repeat_length"),
]
for name, routes, fn, why in cases:
    stub(routes)
    raises(dfam.DfamError, fn, name, why)
dfam._fetch = real

# ---- a complete shard set under the other spelling is a shard set ---------------------------
# README.txt writes the name as Dfam-#.hmm.gz and says nothing about zero padding, so a
# complete Dfam-01..Dfam-17 listing is this release under the other spelling, not a defect.
# What is refused is a listing matching neither spelling exactly - including the two side by
# side, which is the alias case two of the refusals above cover.
stub({"/releases/current/families/$": (200, H, listing(FAM_DIR,
      [(f"Dfam-{i:02d}.hmm.gz", 1000) for i in range(1, 18)]
      + [(f"Dfam-{i:02d}.hmm.gz.md5", 49) for i in range(1, 18)]))})
_pad_man = dfam.manifest()
dfam._fetch = real
_pad_names, _pad_bytes = dfam.hmm_shards(_pad_man, 17)
ok(_pad_names == [f"Dfam-{i:02d}.hmm.gz" for i in range(1, 18)] and _pad_bytes == 17000,
   "a complete zero-padded Dfam-01..Dfam-17 set is accepted under its own spelling, and the "
   "names come back padded so a download asks for the file the listing holds")
raises(dfam.DfamError, lambda: dfam.hmm_shards(_pad_man, 16),
       "a padded set one shard longer than the number measured is still refused",
       "Dfam-01.hmm.gz..Dfam-16.hmm.gz")
raises(dfam.DfamError, lambda: dfam.hmm_shards(_pad_man, 18),
       "a padded set one shard short of the number asked for is still refused",
       "missing ['Dfam-18.hmm.gz']")

# ---- a slow but advancing server is not a broken one ----------------------------------------
# five pages of one new row each make real progress and must finish. An earlier revision
# budgeted two requests per block plus two and refused this on the fifth page, which is the
# same error as reading a failure as an absence, pointed the other way.
stub({"limit=5&start=0": (200, J, page({}, n=1)),
      "limit=4&start=1": (200, J, page({"accession": "DF000000002"}, n=1)),
      "limit=3&start=2": (200, J, page({"accession": "DF000000003"}, n=1)),
      "limit=2&start=3": (200, J, page({"accession": "DF000000004"}, n=1)),
      "limit=1&start=4": (200, J, page({"accession": "DF000000005"}, n=1))})
dribble = dfam.families_in("Homo sapiens", limit=5)
ok(len(dribble["rows"]) == 5 and len({r["accession"] for r in dribble["rows"]}) == 5,
   "five pages of one new row each page to the full five rows instead of being refused")
dfam._fetch = real

# ---- the lineage the rows are checked against ------------------------------------------------
# Bos taurus has no family at its own rank, so there is no lineage to check rows against. The
# chain check does not depend on one: every ancestor of a taxon lies on a single path, so a row
# from another lineage cannot be comparable with the rows around it.
def bt_page(rows, total):
    return json.dumps({"total_count": total, "results": [
        {"accession": a, "name": "x", "title": "t", "length": 262,
         "repeat_type_name": "SINE", "clades": [c]} for a, c in rows]}).encode()

BT_KEY = f"limit=5&start=0&clade={BT_ID}&clade_relatives=ancestors"
stub({BT_KEY: (200, J, bt_page([("DF000000001", BT_CLADE),
                                ("DF000000002", "root;cellular organisms;Viridiplantae"),
                                ("DF000000003", BT_CLADE), ("DF000000004", BT_CLADE),
                                ("DF000000005", BT_CLADE)], BT_TOTAL))})
raises(dfam.DfamError, lambda: dfam.families_in("Bos taurus", relatives="ancestors", limit=5),
       "a foreign row among the ancestors is refused even with no at-rank lineage to check "
       "against", "is not on the same lineage as the other rows")
stub({BT_KEY: (200, J, bt_page([("DF000000001", BT_CLADE), ("DF000000002", BT_CLADE[:BT_CLADE.rindex(";")]),
                                ("DF000000003", BT_CLADE), ("DF000000004", BT_CLADE),
                                ("DF000000005", BT_CLADE)], BT_TOTAL))})
shorter = dfam.families_in("Bos taurus", relatives="ancestors", limit=5)
ok(len(shorter["rows"]) == 5 and shorter["rows_checked"] is False,
   "a genuine ancestor sitting one rank higher is on the same chain and is kept")
dfam._fetch = real

# ---- a family can carry several clade paths, and the order they arrive in must not matter --
# Measured 2026-12-20 over the 1,403 curated families of the human lineage: 1,391 carry one
# clade path, 9 carry two, 2 carry three and DF000000891 carries seven, of which exactly one
# (Primates) is on this lineage. An earlier revision picked one path per row as the rows
# arrived - the longest that fitted what came before - and refused DF000000002, an ordinary
# Mammalia family, when DF000000891 was moved to the front of those same live rows. The check
# is now made over the set once the rows are in, so these three orders must agree.
_, _anc_raw, _ = dfam._api_json("/families?" + dfam._query(
    {"limit": 500, "start": 0, "clade": 9606, "clade_relatives": "ancestors"}))
MULTI = [r for r in _anc_raw["results"]
         if isinstance(r.get("clades"), list) and len(r["clades"]) > 1
         and r.get("accession") != "DF000000891"]
ok(MULTI and max(len(r["clades"]) for r in MULTI) >= 3,
   f"{len(MULTI)} of the first 500 live rows on the human lineage carry more than one clade "
   f"path, the deepest-branching of them {max(len(r['clades']) for r in MULTI)}")
# the worst real case is not in that first page, so it is fetched by accession and put in the
# replayed order itself: DF000000891 is assigned to seven clades at once
_, _seven, _ = dfam._api_json("/families/DF000000891")
_sc = _seven.get("clades") or []
ok(len(_sc) > 1 and sum(1 for c in _sc if ";Primates" in c) == 1,
   f"DF000000891 is assigned to {len(_sc)} clades at once, exactly one of them on the human "
   f"lineage, so the ancestor check has to accept it on that one and ignore the rest")
snap(len(_sc) == 7 and sorted(c.split(";")[-1] for c in _sc)
     == ["Afrotheria", "Artiodactyla", "Carnivora", "Metatheria", "Primates", "Rodentia",
         "Xenarthra"],
     "DF000000891 carries the seven clade paths measured on 2026-12-20")
SEVEN = {"accession": "DF000000891", "name": _seven.get("name"), "title": _seven.get("title"),
         "length": _seven.get("length"), "repeat_type_name": _seven.get("repeat_type_name"),
         "clades": _sc}
SINGLE = [r for r in _anc_raw["results"] if r not in MULTI]
FEW = [SEVEN] + MULTI[:9]                      # a 20-row page, however many MULTI there are
REST = SINGLE[:20 - len(FEW)]
for label, order in [("the multi-clade rows first", FEW + REST),
                     ("the same rows reversed", list(reversed(FEW + REST))),
                     ("the multi-clade rows last", REST + FEW),
                     ("the seven-clade family alone in the middle",
                      REST[:10] + [SEVEN] + REST[10:] + MULTI[:9])]:
    stub({"limit=20&start=0&clade=9606&clade_relatives=ancestors":
          (200, J, json.dumps({"total_count": anc["total"], "results": order}).encode())})
    _ord = dfam.families_in("Homo sapiens", relatives="ancestors", limit=20)
    ok(len(_ord["rows"]) == 20 and len({r["accession"] for r in _ord["rows"]}) == 20,
       f"20 real ancestral rows with {label} are all accepted")
    dfam._fetch = real

# A probe row that is not assigned at the rank supplies no lineage: an earlier revision took the
# taxon's name from anywhere in that row's path and truncated there, which let a substituted
# probe hand every later row a fabricated lineage to pass against.
stub({"limit=1&clade=9606$": (200, J, json.dumps({"total_count": 1, "results": [
    {"accession": "DF000000001", "name": "x", "title": "t", "length": 262,
     "repeat_type_name": "SINE",
     "clades": ["root;cellular organisms;Viridiplantae;Homo sapiens;Invented subspecies"]}]}).encode())})
forged = dfam.families_in("Homo sapiens", relatives="descendants", limit=5)
ok(forged["rows_checked"] is False,
   "a probe row not assigned at the rank yields no lineage, so the result reports the rows as "
   "unchecked instead of certifying them against a fabricated one")
dfam._fetch = real

# ---- lines HMMER's own reader skips are not a truncated node --------------------------------
# A blank line or a '#' comment between a match-state line and its insert line is whitespace
# to Easel's line reader, so a model carrying them is one HMMER loads. Dfam was not seen to
# serve that variant on 2026-12-20; the point is that this parser must not be stricter than
# the one the file is for.
stub({"/families/DF000000001$": (200, J, rec), "/hmm?": (200, T, spaced)})
_sp, _sp_text = dfam.profile_hmm("DF000000001")
ok(_sp["length"] == 262 and len(dfam._hmm_nodes(dfam._hmm_parse(_sp_text)[1])) == 262,
   "a model with a blank line and a '#' comment inside every node is accepted with all 262 "
   "match states, not refused as 262 truncated ones")
dfam._fetch = real

# ---- a falsy gathering threshold is a value, not an absence --------------------------------
zero_rec = rec.replace(b'"hmm_general_threshold": 32.86', b'"hmm_general_threshold": 0.0')
stub({"/families/DF000000001$": (200, J, zero_rec),
      "/hmm?": (200, T, hmm_ok.replace(b"GA    32.86;", b"GA    0.00;"))})
f0, _ = dfam.profile_hmm("DF000000001")
ok(f0["gathering_threshold"] == 0.0, "a gathering threshold of 0.0 is kept, not read as absent")
stub({"/families/DF000000001$": (200, J, zero_rec), "/hmm?": (200, T, hmm_ok.replace(b"GA    32.86;\n", b""))})
raises(dfam.DfamError, lambda: dfam.profile_hmm("DF000000001"),
       "a missing GA against a recorded 0.0 is still refused", "carries no GA line")
dfam._fetch = real

# ---- a bit score of 0.0 and an E-value of 0.0 are values too --------------------------------
stub({"/annotations?": (200, J, ann_ok.replace(b'"bit_score": 199.8', b'"bit_score": 0')
                                      .replace(b'"3e-56"', b'"0"'))})
z = dfam.annotations("hg38", "chr1", 30000, 120000)
ok(z["hits"][0]["bit_score"] == 0.0 and z["hits"][0]["e_value"] == 0.0 and z["curated"] == 1,
   "a hit scoring 0.0 bits at E=0 is kept, not dropped as falsy")
dfam._fetch = real

# ---- a partial body carries a 2xx status, so urlopen does not raise for it -------------------
part = dfam._fetch(f"{dfam.RELEASES}/current/families/FamDB/dfam40.uncurated.consensus.0.h5.gz",
                   "application/octet-stream", {"Range": "bytes=0-999"})
ok(part[0] == 206 and len(part[2]) == 1000, "the file host serves HTTP 206 for a ranged request")
stream_stub({"dfam40.uncurated.consensus.0.h5.gz$": (part[0], "application/octet-stream", part[2])})
raises(dfam.DfamError,
       lambda: dfam.download(man, "families/FamDB/", "dfam40.uncurated.consensus.0.h5.gz",
                             "dfam_release/dfam40.uncurated.consensus.0.h5.gz"),
       "a real 1000-byte partial body is refused by the explicit status check", "HTTP 206")
dfam._open_stream = real_open

# ---- a body that matches the listing's size but not the published md5 ----------------------
good = open("dfam_release/dfam40.uncurated.consensus.0.h5.gz", "rb").read()
stream_stub({"dfam40.uncurated.consensus.0.h5.gz$": (200, "application/octet-stream",
                                                     b"\x1f\x8b" + b"\x00" * (len(good) - 2))})
raises(dfam.DfamError,
       lambda: dfam.download(man, "families/FamDB/", "dfam40.uncurated.consensus.0.h5.gz",
                             "dfam_release/dfam40.uncurated.consensus.0.h5.gz"),
       "a right-sized body with the wrong md5 is refused", "does not match the published")
ok(open("dfam_release/dfam40.uncurated.consensus.0.h5.gz", "rb").read() == good,
   "a refused download leaves the verified file untouched")
ok(all(not n.startswith(".dfam-") for n in os.listdir("dfam_release")),
   "no partial files left behind")
dfam._open_stream = real_open

# ---- the published checksum itself ---------------------------------------------------------
FDB, NAME = "families/FamDB/", "dfam40.uncurated.consensus.0.h5.gz"
raises(dfam.DfamError, lambda: dfam.published_md5(man, "families/", "README.txt"),
       "a file with no published .md5 is refused rather than taken on trust", "no published .md5")
for label, reply, why in [
    ("a checksum request answered 404", (404, T, b""), "HTTP 404"),
    ("a checksum request answered with the SPA's HTML", (200, H, b"<html></html>"), "served HTML"),
    ("a checksum file with no filename field", (200, T, b"d41d8cd98f00b204e9800998ecf8427e\n"),
     "does not read as"),
    ("a checksum file naming a different file",
     (200, T, b"d41d8cd98f00b204e9800998ecf8427e  other.gz\n"), "does not read as"),
]:
    stub({NAME + ".md5": reply})
    raises(dfam.DfamError, lambda: dfam.published_md5(man, FDB, NAME), label, why)
dfam._fetch = real

# ---- download: HTML, wrong size, an empty but valid gzip, a bad write -----------------------
stream_stub({NAME + "$": (200, H, good)})
raises(dfam.DfamError, lambda: dfam.download(man, FDB, NAME, "dfam_release/x.gz"),
       "a file served as HTML is refused even at the right length", "served HTML")
stream_stub({NAME + "$": (200, "application/octet-stream", good + b"x")})
raises(dfam.DfamError, lambda: dfam.download(man, FDB, NAME, "dfam_release/x.gz"),
       "a body longer than the listing says is refused", "listing says")
import copy, gzip as _gz, hashlib as _hl
empty_gz = _gz.compress(b"")
man2 = copy.deepcopy(man)
man2["dirs"][FDB]["files"]["empty.h5.gz"] = len(empty_gz)
man2["dirs"][FDB]["sidecars"].add("empty.h5.gz.md5")
stream_stub({"empty.h5.gz.md5": (200, T, _hl.md5(empty_gz).hexdigest().encode() + b"  empty.h5.gz\n"),
             "empty.h5.gz$": (200, "application/octet-stream", empty_gz)})
raises(dfam.DfamError, lambda: dfam.download(man2, FDB, "empty.h5.gz", "dfam_release/empty.h5.gz"),
       "a valid gzip holding nothing is refused, md5 or no md5", "gzip stream is empty")
bad_deflate = _gz.compress(b"x" * 4096)
bad_deflate = bad_deflate[:10] + b"\xff\xff\xff\xff" + bad_deflate[14:]
man2["dirs"][FDB]["files"]["rot.h5.gz"] = len(bad_deflate)
man2["dirs"][FDB]["sidecars"].add("rot.h5.gz.md5")
stream_stub({"rot.h5.gz.md5": (200, T, _hl.md5(bad_deflate).hexdigest().encode() + b"  rot.h5.gz\n"),
             "rot.h5.gz$": (200, "application/octet-stream", bad_deflate)})
raises(dfam.DfamError, lambda: dfam.download(man2, FDB, "rot.h5.gz", "dfam_release/rot.h5.gz"),
       "a gzip wrapper around invalid DEFLATE data leaves as DfamError, not as a raw zlib error",
       "not readable to its end")
truncated_gz = _gz.compress(b"x" * 4096)[:-8]
man2["dirs"][FDB]["files"]["cut.h5.gz"] = len(truncated_gz)
man2["dirs"][FDB]["sidecars"].add("cut.h5.gz.md5")
stream_stub({"cut.h5.gz.md5": (200, T, _hl.md5(truncated_gz).hexdigest().encode() + b"  cut.h5.gz\n"),
             "cut.h5.gz$": (200, "application/octet-stream", truncated_gz)})
raises(dfam.DfamError, lambda: dfam.download(man2, FDB, "cut.h5.gz", "dfam_release/cut.h5.gz"),
       "a gzip cut short of its trailer is refused even with a matching md5", "not readable to its end")
stream_stub({NAME + "$": (200, "application/octet-stream", good,
                          "https://www.dfam.org/releases/current/families/FamDB/other.h5.gz")})
raises(dfam.DfamError, lambda: dfam.download(man, FDB, NAME, "dfam_release/x.gz"),
       "a streamed body that arrived from another URL is refused", "arrived from")
stream_stub({NAME + "$": (200, "application/octet-stream", good, None, len(good) + 10)})
raises(dfam.DfamError, lambda: dfam.download(man, FDB, NAME, "dfam_release/x.gz"),
       "a streamed body shorter than its own declared Content-Length is refused",
       "against a declared Content-Length")
stream_stub({NAME + "$": (200, "application/octet-stream", good, None, "no idea")})
raises(dfam.DfamError, lambda: dfam.download(man, FDB, NAME, "dfam_release/x.gz"),
       "a Content-Length that is not a byte count is refused, not waived as if absent",
       "Content-Length is not a byte count")
dfam._open_stream = real_open
raises(dfam.DfamError,
       lambda: dfam._stream("http://127.0.0.1:1/nothing", "application/octet-stream",
                            io.BytesIO(), tries=1),
       "a transfer that never connects raises rather than writing an empty file",
       "transfer failed")
real_md5 = dfam._md5
dfam._md5 = lambda path: "0" * 32
# the body comes from the copy already fetched, not from a third transfer of the same file
stream_stub({NAME + "$": (200, "application/octet-stream", good)})
try:
    raises(dfam.DfamError, lambda: dfam.download(man, FDB, NAME, "dfam_release/y.gz"),
           "a file whose bytes on disk differ from what was verified is refused", "does not match what")
finally:
    dfam._md5 = real_md5
    dfam._open_stream = real_open
ok(not any(os.path.exists(p) for p in ("dfam_release/x.gz", "dfam_release/y.gz",
                                       "dfam_release/empty.h5.gz", "dfam_release/cut.h5.gz",
                                       "dfam_release/rot.h5.gz")),
   "every refused download left no file at its destination")

# ---- arguments refused before any request ---------------------------------------------------
for label, fn in [
    ("a non-string accession", lambda: dfam.family(262)),
    ("an accession with surrounding whitespace", lambda: dfam.family(" DF000000001 ")),
    ("an empty species name", lambda: dfam.taxon("   ")),
    ("a negative coordinate", lambda: dfam.annotations("hg38", "chr1", -1, 1000)),
    ("a float coordinate", lambda: dfam.annotations("hg38", "chr1", 0.0, 1000)),
    ("an inverted window", lambda: dfam.annotations("hg38", "chr1", 2000, 1000)),
    ("a retry count below one", lambda: dfam._get(f"{dfam.API}/version", "application/json", tries=0)),
    ("a streamed retry count below one",
     lambda: dfam._stream(f"{dfam.RELEASES}/current/relnotes.txt", "text/plain", io.BytesIO(), tries=0)),
    # a negative limit used to reach the assertion after the paging loop and come back as
    # "0 of -1 rows after -1 requests - paging did not advance", a diagnosis of the server
    # for an argument the caller passed
    ("a negative row limit", lambda: dfam.families_in("Homo sapiens", limit=-1)),
    ("a float row limit", lambda: dfam.families_in("Homo sapiens", limit=5.0)),
    ("a row limit given as a string", lambda: dfam.families_in("Homo sapiens", limit="5")),
]:
    raises(ValueError, fn, f"{label} is refused before any request")
# zero is a limit, not a refusal: asking for no rows answers with no rows
_none = dfam.families_in("Homo sapiens", limit=0)
ok(_none["rows"] == [] and _none["total"] == HS_TOTAL and _none["complete"] is False,
   "limit=0 asks for no rows and gets none, with the real total beside them")

# ---- the byte cap and a body shorter than its own Content-Length -----------------------------
limit = dfam.MAX_BYTES
dfam.MAX_BYTES = 16
try:
    stub({"/version": (200, J, b'{"dfam_version":"4.0","padding":"xxxxxxxxxxxxxxxx"}')})
    raises(dfam.DfamError, lambda: dfam._get(f"{dfam.API}/version", "application/json"),
           "a reply over the in-memory cap is refused", "larger than 16 bytes")
finally:
    dfam.MAX_BYTES = limit
    dfam._fetch = real

# the cap has to bound what is HELD, not only what is accepted: an unbounded read() refuses the
# same replies after pulling the whole body in first, so the refusal alone cannot see the change
class Counting:
    def __init__(self, body):
        self.body, self.asked, self.pos = body, [], 0
    def read(self, n=-1):
        self.asked.append(n)
        end = len(self.body) if n is None or n < 0 else self.pos + n
        chunk, self.pos = self.body[self.pos:end], min(end, len(self.body))
        return chunk
    def close(self):
        pass

_rdr = Counting(b"x" * 64)
dfam._open_stream = lambda url, accept, extra=None: (200, {"Content-Type": J}, url, _rdr)
try:
    dfam._fetch(f"{dfam.API}/version", "application/json")
finally:
    dfam._open_stream = real_open
ok(_rdr.asked == [dfam.MAX_BYTES + 1],
   "the in-memory door asks the reader for at most MAX_BYTES + 1 bytes and never for all of it")

import http.server, threading
class Short(http.server.BaseHTTPRequestHandler):
    """Declares 400 bytes and sends 2 or 10, under whichever status the path asks for.

    A path containing 'plus', and the accession DF000000002, get '+400' instead:
    str.isdigit() is False for that string while http.client reads it as 400, so a length
    check that waives a non-digit value skips the comparison on exactly the reply that
    misdeclared its length.
    """
    protocol_version = "HTTP/1.1"
    def do_GET(self):
        self.send_response(404 if "DF0000000" in self.path else 200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length",
                         "+400" if ("plus" in self.path or "DF000000002" in self.path) else "400")
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(b'{}' if "DF0000000" in self.path else b'{"a":1234}')
        self.close_connection = True
    def log_message(self, *a):
        pass

srv = http.server.HTTPServer(("127.0.0.1", 0), Short)
threading.Thread(target=srv.serve_forever, daemon=True).start()
api = dfam.API
try:
    raises(dfam.DfamError,
           lambda: dfam._get(f"http://127.0.0.1:{srv.server_port}/short", "application/json",
                             tries=1),
           "a complete-looking JSON body shorter than its own Content-Length is refused",
           "request failed")
    raises(dfam.DfamError,
           lambda: dfam._get(f"http://127.0.0.1:{srv.server_port}/plus", "application/json",
                             tries=1),
           "a body short of a '+400' Content-Length is refused too, because http.client reads "
           "that header as 400 whatever str.isdigit() says", "request failed")
    dfam.API = f"http://127.0.0.1:{srv.server_port}"
    raises(dfam.DfamError, lambda: dfam.family("DF000000001"),
           "a 404 that declares 400 bytes and delivers two is a failed request, not an "
           "absent family", "request failed")
    raises(dfam.DfamError, lambda: dfam.family("DF000000002"),
           "a 404 declaring '+400' is refused on the same reading", "request failed")
finally:
    dfam.API = api
    srv.shutdown()

if DATED:
    print(f"\nEvery invariant check passed. {len(DATED)} dated value(s) measured on 2026-12-20 "
          f"have moved, which is Dfam republishing content this page pins and not an "
          f"instrument failure:")
    for m in DATED:
        print("   -", m)
    raise SystemExit("dated values moved - re-measure them; nothing above failed")
print("all checks passed")
PYEOF
python3 checks.py
```

Each assertion in the helper was neutralised in turn and the block re-run: **140 mutations across
the 140 mutable assertions the module contains** — 114 `_need` checks and 26 raising argument,
branch and cleanup guards, counted from the syntax tree rather than sampled; the one `raise` left
out is the body of `_need` itself, which is the mechanism all 114 of them fire through. **The
block failed for 139 of the 140**: 103 printed a `FAIL:` line and 36 ended in an uncaught
exception at the check that targets the neutralised guard. Those runs replace `time.sleep`,
because the retry backoff is wall time rather than a guard, and they replay Dfam's replies from a
recording of one un-mutated **live** run of the same file rather than making 140 more passes over
the same windows against a public service. The un-mutated module replayed against that same
recording prints the same 258 `ok` lines and `all checks passed`, so a mutation that survives is
a mutation and not a replay artefact. What a mutation run establishes is that each guard is
load-bearing for some check; a recording settles that as well as a live call does, and the
recording itself, the cold run reported below and every number on this page came from live
requests. Nothing else about the module changes.

**One mutation survives, and it is the one that cannot fire.** Neutralising the row-count
assertion after the paging loop changes nothing the suite can see, because the empty-page guard in
front of it already refuses every page that would make it fail: a page that gets past that guard
appends at least one row, so `want` iterations always deliver `want` rows. It is a backstop, not
a check, and it was demonstrated rather than assumed — re-demonstrated on this revision, with the
negative-limit route that used to reach it closed at the door. Neutralising the **empty-page
guard** on its own produces `0 of 5 rows after 5 requests - paging did not advance` and stops; the
same mutation in an earlier revision sent the loop round forever, asking Dfam for the same page
until the run was killed at 900 s. Neutralising **both** returns zero rows with no error at all,
and the suite reports `no DfamError raised`. So the assertion is unreachable only while the guard
ahead of it stands, and it is what makes the bounded loop refuse instead of returning short.

That result is what the suite reached, not what it started at. An earlier pass over an earlier
version of this module left four mutations standing, and each gap is now a check: a plain-text
body that is not UTF-8, an `/annotations` window answered as HTML, the 404's own explanation (the
generic non-200 branch also says `HTTP 404`, so an assertion on that substring could not tell the
two messages apart), and the paging runaway above. A later pass found two more that the then
disclosure did not name, and both are now caught rather than disclosed: an unbounded
`reader.read()` in place of the bounded one, which was invisible because the size cap is checked
*after* the read, so both versions refuse the same replies — the suite now asserts the number of
bytes the reader is asked for; and an outage message reworded to diagnose an absent assembly,
which passed because the 5xx checks matched on `HTTP 500` alone — they now match the branch's own
sentence. Two more were found in the same pass and fixed in the module rather than in the suite:
a clipped footprint that counted negative bases on an empty intersection, and a paging budget
that refused a slow but advancing server.

A later pass again asked the narrower question — not "does a guard fire" but "does a guard refuse
something valid" — and found three places where one did, all introduced by the pass before it.
Each is now a guard with a **positive** case beside it, because a test that a guard fires cannot
see a guard that fires too often. A family assigned to several clades made the ancestor check
depend on the order Dfam returned the rows in; a blank line or `#` comment inside an HMM node made
the model parser stricter than HMMER's own reader; and a complete zero-padded shard set made the
unpadded spelling a requirement `README.txt` does not state. The checks for those now include 20
real ancestral rows accepted in four different orders — the earlier guard refused one of those
four and accepted the other three, on the same twenty valid rows — a model with a blank line and a
comment in every one of its 262 nodes accepted whole, and a complete `Dfam-01`..`Dfam-17` listing
accepted under its own spelling. Each sits next to the refusal it must not swallow.

Extracted verbatim from this file and run cold in a fresh `mktemp -d` on 2026-12-20, the block
printed **258 `ok` lines** — 13 of them the dated values, none of which had moved — and
`all checks passed`, and exited 0, in 6 min 49 s. Much of that is the retry backoff the stubbed
429 and 5xx cases exist to exercise. The four example blocks above were run from the same
extraction and their output is what this page shows, line for line.

**What it transfers, measured by recording every reply of one run.** **216 requests and 4,276,404
bytes**: 169 requests and 3,357,250 bytes from the API — the two `chr1:30000-120000` windows
(38,364 bytes with `nrph=true`, 745,843 with `nrph=false`), the 412,757-byte megabase, the human
lineage paged in three requests (366,880 + 390,413 + 310,371 bytes) plus its first page fetched
twice more for the ordering check, two profile HMMs — 35 requests and 919,114 bytes from the
release tree, and
**12 responses totalling 40 body bytes** from the local server the block starts itself. The
release-tree share is the 264,500-byte FamDB partition **twice** (once normally, once with the
in-memory cap lowered to 1,024 bytes), one 1,000-byte ranged request against it, the 81,478-byte
chr1 mask, and the rest in directory listings and `.md5` sidecars. Two earlier revisions of this
figure were wrong, and in instructive ways. One said 529,000 bytes for the release tree, counting
only the partition and counting it twice when the block fetched it three times. The next said
"10 requests of 2 bytes each" for the local server: the recording hook counts a reply after it has
read the body, and the two responses this server deliberately truncates raise while being read, so
they were never counted. Driving the same handler and asking the **server** what it wrote gives 12
responses and 40 bytes — two of 10 bytes under HTTP 200 and ten of 2 bytes under HTTP 404. A
recording instrument that drops exactly the replies the test exists to break is a reminder to
measure a write at the writer.

## Sources

- Dfam: `https://dfam.org/` — API docs at `https://dfam.org/help/api`, with the OpenAPI
  description served in the release tree under `releases/current/apidocs/`.
- Release 4.0 notes, including the CC0 statement in section 11:
  `https://www.dfam.org/releases/current/relnotes.txt`. Field definitions for the EMBL and HMM
  products: `https://www.dfam.org/releases/current/userman.txt`. Product descriptions:
  `https://www.dfam.org/releases/current/families/README.txt`.
- FamDB, the HDF5 export format: `https://github.com/Dfam-consortium/FamDB/`.
- The coordinate and parameter definitions quoted above are the OpenAPI description rendered at
  `https://www.dfam.org/releases/current/apidocs/` (`start`: "one based"; `end`: "one based,
  fully-closed"; `ali_start`/`ali_end`: the hit within the sequence; `seq_start`/`seq_end`: "the
  alignment envelope used to reproduce alignments"; `start` on `/families`: "Index of first
  record to return").
- HMMER's handling of a missing `GA` under `--cut_ga`, read but not run:
  `https://github.com/EddyRivasLab/hmmer` — `p7_pli_NewModelThresholds()` in `src/p7_pipeline.c`
  and its call site in `src/nhmmer.c`.
- The published simple-repeat mask the API's tandem repeats were checked against:
  `https://www.dfam.org/releases/annotations/hg38_df40/masks/chr1.bed.bgz` (81,478 bytes, md5
  `2fcc598e668adf63e4c8a0a83a59c307`, 8,614 rows, read 2026-12-20 and re-read by the `Try it`
  block on every run).
- The reference sequence the one-based tandem-repeat starts were read against, which is **not**
  Dfam and is not fetched by any block here: UCSC's REST API,
  `https://api.genome.ucsc.edu/getData/sequence?genome=hg38;chrom=chr1;start=30859;end=30880`,
  read 2026-12-20, returning `gtgtctccctctctctctctc` for one-based chr1:30,860–30,880.
- Papers: *Unifying Repbase and Dfam: a new open foundation for transposable element research*
  (Mobile DNA, 2026, PMID 42343465); *The Dfam community resource of transposable element
  families, sequence models, and genome annotations* (Mobile DNA, 2021, PMID 33436076); *The Dfam
  database of repetitive DNA families* (Nucleic Acids Research, 2016, PMID 26612867); *Dfam: a
  database of repetitive DNA based on profile hidden Markov models* (Nucleic Acids Research,
  2013, PMID 23203985).
