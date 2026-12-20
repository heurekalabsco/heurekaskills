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
datasets: ["https://dfam.org/api/families/DF000000001", "https://dfam.org/api/families/DR000006958", "https://dfam.org/api/families/DF000000001/hmm?format=hmm", "https://dfam.org/api/families/DF000000001/sequence?format=fasta", "https://dfam.org/api/annotations?assembly=hg38&chrom=chr1&start=30000&end=120000&nrph=true", "https://dfam.org/api/families?limit=1&clade=9606", "https://dfam.org/api/taxa?name=Homo%20sapiens", https://www.dfam.org/releases/current/relnotes.txt, https://www.dfam.org/releases/current/families/README.txt, https://www.dfam.org/releases/current/families/FamDB/README.txt, https://www.dfam.org/releases/current/families/FamDB/dfam40.uncurated.consensus.0.h5.gz]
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
is 37.6%, measured below, and unmasked TEs produce spurious alignments, false copy-number calls and regulatory hits
that are really Alu.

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
page keeps to the documented split anyway, and the helper's host check reads the URL the reply
**arrived at** rather than the one sent, so a future redirect across hosts is refused instead of
followed quietly.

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
no threshold to apply to those models, and that is true of some curated families too. I did not
run `nhmmer` against a mixed library, so whether HMMER skips such a model or refuses the file is
untested here; either way the threshold is a per-family fact to read off the record
(`hmm_general_threshold`, or absent), not a property of the library.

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
HTML page served with status 200, a partial body, a redirect to another host, a
truncated gzip - raises DfamError, so a failed instrument is never reported as
"no such family" or "no repeats here".

Curation is read from the accession prefix: DF is curated, DR is uncurated
(families/README.txt: "DF [curated], and DR [uncurated]"). Every record and every
annotation row this module returns carries that label.
"""
import gzip, hashlib, http.client, io, json, math, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

API_HOST = "dfam.org"            # serves /api
FILE_HOST = "www.dfam.org"       # serves /releases
API = f"https://{API_HOST}/api"
RELEASES = f"https://{FILE_HOST}/releases"
UA = "heurekaskills-dfam/1.0 (+https://heurekaskills.com/dfam/)"
MAX_BYTES = 512 * 1024 * 1024
MAX_RANGE = 1_000_000            # /annotations: 1_000_001 answers 400 "Requested range is too long."
ACC_RE = re.compile(r"\A(DF|DR)\d{9}\Z")
CURATION = {"DF": "curated", "DR": "uncurated"}
INDEX_ROW = re.compile(r'<a href="([^"?/][^"]*)">[^<]*</a>\s+(\S+ \S+)\s+(\d+)\s*$', re.M)
RELEASE_MARKER = re.compile(r"\ARELEASE_DFAM_(\d+)_(\d+)\Z")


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


def _fetch(url, accept, extra=None):
    """One GET. Returns (status, content type, body, final url). Reads at most MAX_BYTES + 1."""
    headers = {"Accept": accept, "User-Agent": UA}
    if extra:
        headers.update(extra)
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            body = r.read(MAX_BYTES + 1)
            n = r.headers.get("Content-Length")
            if n is not None and n.isdigit() and len(body) != int(n) and len(body) <= MAX_BYTES:
                raise http.client.IncompleteRead(body, int(n) - len(body))   # retried by _get
            return r.status, r.headers.get("Content-Type", ""), body, r.url
    except urllib.error.HTTPError as e:
        body = e.read(MAX_BYTES + 1) if e.fp else b""
        ctype = e.headers.get("Content-Type", "") if e.headers else ""
        return e.code, ctype, body, getattr(e, "url", url)


def _get(url, accept, tries=5, extra=None):
    """Returns (status, lowercase content type, body). Retries 429 and 5xx.

    A reply that arrives from a different host than the one asked is refused: a guard
    on the URL sent cannot see a redirect, so this one reads the URL arrived at.
    """
    want_host = urllib.parse.urlsplit(url).hostname
    for i in range(tries):
        try:
            status, ctype, body, final = _fetch(url, accept, extra)
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i + 1 < tries:
                time.sleep(2 * (i + 1))
                continue
            raise DfamError(f"{url}: request failed: {e}") from e
        got_host = urllib.parse.urlsplit(final).hostname
        _need(got_host == want_host, url, f"reply arrived from {got_host!r}, not {want_host!r}")
        _need(len(body) <= MAX_BYTES, url, f"reply larger than {MAX_BYTES} bytes")
        if status in (429, 500, 502, 503, 504) and i + 1 < tries:
            time.sleep(2 * (i + 1))
            continue
        return status, ctype.split(";")[0].strip().lower(), body
    raise DfamError(f"{url}: no usable reply in {tries} tries")


def _api_json(path):
    """GET an API path. Returns (status, parsed). 404 is returned, not raised: the
    not-found reply is JSON and the caller decides what it means."""
    url = API + path
    status, ctype, body = _get(url, "application/json")
    _need(ctype == "application/json", url,
          f"HTTP {status}, expected JSON, got {ctype or 'no content type'} ({len(body)} bytes)")
    try:
        return status, json.loads(body.decode("utf-8"), object_pairs_hook=_no_dups), url
    except (UnicodeDecodeError, ValueError) as e:
        raise DfamError(f"{url}: HTTP {status}, malformed JSON") from e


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


def _hmm_header(text, url):
    hdr = {}
    for line in text.splitlines():
        if line == "HMM" or line.startswith("HMM "):
            break
        m = re.match(r"\A([A-Z]{2,5})\s+(.*)\Z", line)
        if m:
            hdr.setdefault(m.group(1), m.group(2).strip())
    return hdr


def profile_hmm(ref):
    """The family's profile HMM as HMMER3 text, with (record, text).

    A truncated HMM ends on a complete line, so length proves nothing: the check is the
    '//' terminator, exactly one model, and the model's own ACC, LENG and GA against the
    record. `format` is required and lowercase - `HMM` answers 400.
    """
    fam = family(ref)
    acc = fam["accession"]
    text, url = _api_text(f"/families/{acc}/hmm?{_query({'format': 'hmm'})}")
    lines = text.splitlines()
    _need(lines and lines[0].startswith("HMMER3/"), url,
          f"does not begin with a HMMER3 header: {lines[0][:60]!r}" if lines else "empty reply")
    _need(lines[-1] == "//", url, "does not end with the HMMER '//' terminator - truncated")
    _need(sum(1 for l in lines if l == "//") == 1, url, "holds more than one model")
    hdr = _hmm_header(text, url)
    want = f"{acc}.{fam['version']}"
    _need(hdr.get("ACC") == want, url, f"model ACC is {hdr.get('ACC')!r}, not {want}")
    _need(hdr.get("LENG") == str(fam["length"]), url,
          f"model LENG is {hdr.get('LENG')!r}, not the record's {fam['length']}")
    _need(hdr.get("ALPH") == "DNA", url, f"model alphabet is {hdr.get('ALPH')!r}, not DNA")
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
    """
    if not isinstance(name, str) or not name.strip():
        raise ValueError(f"not a taxon name: {name!r}")
    status, data, url = _api_json(f"/taxa?{_query({'name': name})}")
    _need(status == 200 and isinstance(data, dict) and isinstance(data.get("taxa"), list), url,
          f"HTTP {status} or no 'taxa' list")
    exact = [t for t in data["taxa"]
             if isinstance(t, dict) and str(t.get("name", "")).lower() == name.strip().lower()]
    if not exact:
        raise NotFound(f"Dfam knows no taxon named {name!r} "
                       f"(nearest: {[t.get('name') for t in data['taxa'][:3]]})")
    _need(len(exact) == 1, url, f"{len(exact)} taxa share the name {name!r}")
    tid = exact[0].get("id")
    _need(type(tid) is int and tid >= 1, url, f"taxon id is not a positive integer: {tid!r}")
    return tid, exact[0]["name"]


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
    """
    params = {"limit": 1, **_clade_params(clade_id, include_uncurated, relatives)}
    status, data, url = _api_json(f"/families?{_query(params)}")
    _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
    total = data.get("total_count")
    _need(type(total) is int and total >= 0, url, f"total_count is not a count: {total!r}")
    return total


def _lineage(tid, tname, include_uncurated):
    """The taxon's own clade path, read off a family assigned at that rank. None if Dfam
    has no family at the rank, in which case no row-level lineage check is possible."""
    params = {"limit": 1, **_clade_params(tid, include_uncurated, None)}
    status, data, url = _api_json(f"/families?{_query(params)}")
    _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
    for r in data.get("results") or []:
        for c in (r.get("clades") or []) if isinstance(r, dict) else []:
            parts = [p.lower() for p in c.split(";")]
            if tname.lower() in parts:
                return parts[:parts.index(tname.lower()) + 1]
    return None


def families_in(species, relatives=None, include_uncurated=False, limit=100):
    """Families Dfam assigns to one species.

    `relatives` is Dfam's clade_relatives. None lists only families assigned at the taxon
    itself; 'ancestors' or 'both' adds every family assigned further up the lineage, which
    is what a genome is actually masked with. Measured 2026-12-20, curated only: Homo
    sapiens 52 at the taxon against 1403 with ancestors, Mus musculus 28 against 1362.

    An unrecognised clade is silently dropped by the API rather than refused - 'Zzz'
    answered with the unfiltered total on 2026-12-20 - so the name is resolved to a taxon
    id first, and the filtered total is required to differ from the unfiltered one.
    """
    tid, tname = taxon(species)
    unfiltered = family_count(None, include_uncurated)
    total = family_count(tid, include_uncurated, relatives)
    _need(total != unfiltered, f"{API}/families",
          f"clade {tid} ({tname}) returned the unfiltered total {total} - the filter did not apply")
    lineage = _lineage(tid, tname, include_uncurated) if relatives in ("ancestors", "both") else None
    params = {"limit": int(limit), **_clade_params(tid, include_uncurated, relatives)}
    status, data, url = _api_json(f"/families?{_query(params)}")
    _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
    _need(data.get("total_count") == total, url,
          f"total_count moved between calls: {total} then {data.get('total_count')}")
    rows = data.get("results")
    _need(isinstance(rows, list), url, "no 'results' list")
    _need(len(rows) == min(total, int(limit)), url,
          f"{len(rows)} rows for a total of {total} at limit {limit}")
    out = []
    for r in rows:
        _need(isinstance(r, dict), url, "a result row is not an object")
        acc = r.get("accession")
        _need(isinstance(acc, str) and ACC_RE.match(acc), url, f"bad accession {acc!r}")
        clades = r.get("clades")
        _need(isinstance(clades, list) and clades, url, f"{acc}: no clades")
        paths = [[p.lower() for p in c.split(";")] for c in clades]
        if relatives in ("ancestors", "both"):
            # an ancestral family sits above the taxon, so its path is a prefix of the
            # taxon's own lineage; with no family at the rank there is no lineage to check
            if lineage is not None:
                _need(any(lineage[:len(p)] == p or tname.lower() in p for p in paths), url,
                      f"{acc} is on neither {tname}'s lineage nor {tname} itself: "
                      f"{clades[0][:120]!r}")
        else:
            _need(any(tname.lower() in p for p in paths), url,
                  f"{acc} is not in {tname}: {clades[0][:120]!r}")
        if not include_uncurated:
            _need(acc.startswith("DF"), url,
                  f"{acc} is uncurated but include_raw was not asked for")
        out.append({"accession": acc, "curation": CURATION[acc[:2]], "name": r.get("name"),
                    "title": r.get("title"), "length": r.get("length"),
                    "repeat_type": r.get("repeat_type_name")})
    return {"taxon_id": tid, "taxon": tname, "relatives": relatives, "total": total,
            "unfiltered": unfiltered, "rows": out,
            "rows_checked": not (relatives in ("ancestors", "both") and lineage is None and out)}


def annotations(assembly, chrom, start, end, nrph=True):
    """Dfam's precomputed repeat annotation for one genomic window.

    Returns {"region", "curated", "uncurated", "hits", "tandem_repeats"}. Every hit is
    labelled curated or uncurated from its accession prefix.

    An empty 'hits' with a matching region echo is a real answer: hg38 chr1:0-10000 and
    mm10 chr1:1000000-1100000 both answered 200 with no hits on 2026-12-20. A 404 is not -
    it means the assembly or the sequence name is unknown (dm6 has no 'chr1'), and it is
    raised rather than returned as "no repeats".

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
    if not start < end:
        raise ValueError(f"start {start} is not below end {end}")
    if end - start > MAX_RANGE:
        raise ValueError(f"{end - start} bp exceeds Dfam's {MAX_RANGE} bp limit for one "
                         f"/annotations call; walk the sequence in windows")
    params = {"assembly": assembly, "chrom": chrom, "start": start, "end": end,
              "nrph": "true" if nrph else "false"}
    status, data, url = _api_json(f"/annotations?{_query(params)}")
    _need(status == 200, url, f"HTTP {status} - the assembly or sequence name is not in Dfam, "
                              f"which is not the same as no repeats in this window")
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
        _need(type(s) is int and type(e) is int, url, f"{acc}: seq_start/seq_end are not integers")
        # coordinates are given in model orientation: start > end on the minus strand
        _need((s <= e) == (strand == "+"), url,
              f"{acc}: strand {strand} with seq_start {s} and seq_end {e}")
        lo, hi = (s, e) if s <= e else (e, s)
        _need(lo < end and hi > start, url,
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
                    "type": h.get("type"), "start": lo, "end": hi, "strand": strand,
                    "bit_score": float(score), "e_value": ev})
    simple = []
    for t in tr:
        _need(isinstance(t, dict) and t.get("seq_acc") == chrom, url,
              f"tandem repeat on {t.get('seq_acc')!r}, not {chrom}")
        ts, te, unit = t.get("seq_start"), t.get("seq_end"), t.get("repeat_str")
        _need(type(ts) is int and type(te) is int and ts <= te, url,
              f"tandem repeat bounds {ts!r}-{te!r}")
        _need(isinstance(unit, str) and unit, url, "tandem repeat without a unit")
        _need(t.get("repeat_length") == len(unit), url,
              f"tandem repeat unit {unit!r} against repeat_length {t.get('repeat_length')!r}")
        simple.append({"start": ts, "end": te, "unit": unit})
    out.sort(key=lambda r: (r["start"], r["end"], r["accession"]))
    return {"region": data["query"], "nrph": bool(nrph),
            "curated": sum(1 for r in out if r["curation"] == "curated"),
            "uncurated": sum(1 for r in out if r["curation"] == "uncurated"),
            "hits": out, "tandem_repeats": simple}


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
    """
    root = _index(f"{RELEASES}/{release}/")
    marks = [m.group(0) for n in root for m in [RELEASE_MARKER.match(n)] if m]
    _need(len(marks) == 1, f"{RELEASES}/{release}/",
          f"expected exactly one RELEASE_DFAM_x_y marker, found {marks}")
    major, minor = RELEASE_MARKER.match(marks[0]).groups()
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


def hmm_shards(man):
    """The complete, contiguous Dfam-N.hmm.gz shard set, as (names, total bytes).

    The all-families HMM library is split across numbered shards. Taking shard 1 alone is
    a silent fraction of the library, so a gap in the numbering is refused here rather
    than discovered later.
    """
    files = man["dirs"]["families/"]["files"]
    found = {}
    for name, size in files.items():
        m = re.match(r"\ADfam-(\d+)\.hmm\.gz\Z", name)
        if m:
            found[int(m.group(1))] = (name, size)
    _need(found, man["dirs"]["families/"]["url"], "no Dfam-N.hmm.gz shards in the listing")
    want = list(range(1, max(found) + 1))
    _need(sorted(found) == want,
          man["dirs"]["families/"]["url"],
          f"shard numbering has gaps: {sorted(found)} against 1..{max(found)}")
    names = [found[i][0] for i in want]
    return names, sum(found[i][1] for i in want)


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


def download(man, subdir, name, dest):
    """Fetch one published file, verified against its own .md5 and its own gzip stream.

    Size is not the check: a truncated download can match a stated length only by
    accident, and a partial reply (HTTP 206) carries a 2xx status. The file is written to
    a temporary name and only replaces `dest` once both checks pass.
    """
    d = man["dirs"][subdir]
    _need(name in d["files"], d["url"], f"{name} is not in this release's listing")
    want_size = d["files"][name]
    want_md5 = published_md5(man, subdir, name)
    url = d["url"] + name
    status, ctype, body = _get(url, "application/octet-stream")
    _need(status == 200, url, f"HTTP {status} - a partial or redirected body is not the file")
    _need(ctype != "text/html", url, f"served HTML, not the file ({len(body)} bytes)")
    _need(len(body) == want_size, url, f"{len(body)} bytes, listing says {want_size}")
    got = hashlib.md5(body).hexdigest()
    _need(got == want_md5, url, f"md5 {got} does not match the published {want_md5}")
    if name.endswith(".gz"):
        n = 0
        try:
            with gzip.GzipFile(fileobj=io.BytesIO(body)) as g:
                for chunk in iter(lambda: g.read(1 << 20), b""):
                    n += len(chunk)
        except (OSError, EOFError) as e:
            raise DfamError(f"{url}: gzip stream is not readable to its end: {e}") from e
        _need(n > 0, url, "gzip stream is empty")
    os.makedirs(os.path.dirname(os.path.abspath(dest)) or ".", exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(dest)) or ".",
                               prefix=".dfam-", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(body)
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
- **A truncated model ends on a complete line.** The HMM arrives chunked, with no
  `Content-Length`, so length proves nothing. The check is the `//` terminator, exactly one
  model in the reply, and the model's own `ACC`, `LENG` and `GA` against the record —
  `ACC DF000000001.4` is accession plus record version, and `LENG 262` is the record's `length`.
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
print(f"{ann['region']}  nrph={ann['nrph']}  "
      f"{len(ann['hits'])} family hits ({ann['curated']} curated, {ann['uncurated']} uncurated), "
      f"{len(ann['tandem_repeats'])} tandem repeats")
by_type = collections.Counter(h["type"] for h in ann["hits"])
print("by repeat type:", dict(by_type.most_common()))
masked = 0
last = -1
for h in ann["hits"]:                      # hits overlap, so merge before summing
    masked += max(0, h["end"] - max(h["start"], last))
    last = max(last, h["end"])
print(f"merged family footprint: {masked} bp of {REGION[3] - REGION[2]} "
      f"({100 * masked / (REGION[3] - REGION[2]):.1f}%)")

with open("hg38_chr1_1-2Mb.dfam.bed", "w") as f:
    for h in ann["hits"]:
        f.write(f"{REGION[1]}\t{h['start']}\t{h['end']}\t{h['family']}|{h['accession']}"
                f"|{h['curation']}\t{h['bit_score']:.1f}\t{h['strand']}\n")
print("wrote hg38_chr1_1-2Mb.dfam.bed")

redundant = dfam.annotations(*REGION, nrph=False)
print(f"nrph=False over the same window: {len(redundant['hits'])} hits")
```

```text
chr1:1000000-2000000  nrph=True  1742 family hits (1742 curated, 0 uncurated), 0 tandem repeats
by repeat type: {'SINE': 936, 'LINE': 287, 'Retroposon': 254, 'LTR': 199, 'DNA': 62, 'Satellite': 2, 'snRNA': 1, 'rRNA': 1}
merged family footprint: 376182 bp of 1000000 (37.6%)
wrote hg38_chr1_1-2Mb.dfam.bed
nrph=False over the same window: 63064 hits
```

The traps, all measured 2026-12-20 on hg38:

- **One million bases per call, exactly.** `end - start` of 1,000,000 answered 200;
  **1,000,001 answered 400 `Requested range is too long.`** Walk a chromosome in windows; the
  helper refuses an over-long window before it sends anything.
- **A 404 means the assembly or the sequence name is unknown, not "no repeats".** `dm6` has no
  `chr1` (it uses `chr2L`, `chr2R`, `chrX`, all of which answered 200) and `hg38` has no
  `chrZZ` — both answered 404, and so did `danRer11`, because the assembly id in
  `/api/assemblies` is `danRer10`. An empty answer looks completely different: `mm10 chr1:1000000-1100000` and
  `hg38 chr1:0-10000` both answered **200 with zero hits**, with the region echoed back. The
  helper raises on the first and returns an empty list for the second.
- **Minus-strand coordinates run backwards.** `seq_start > seq_end` whenever `strand` is `-`;
  the relation held for 163 of 163 hits in `chr1:30000-120000`. A BED writer that copies the
  fields straight through emits negative-length intervals. The helper normalises and asserts the
  relation rather than silently sorting.
- **Hits are not clipped to the window.** One of those 163 started at 29,884 for a window
  beginning at 30,000. The helper requires overlap, not containment.
- **`e_value` is a string and `bit_score` is not consistently a float.** In the same 163 hits,
  every `e_value` was a JSON string (`"3.2e-28"`) and `bit_score` was a float in 149 rows and an
  integer in 14. A `type(x) is float` check would have thrown away 14 real hits.
- **`nrph` changes the answer by more than an order of magnitude.** Non-redundant profile hits
  gave 1,742 over `chr1:1000000-2000000`; the same window with `nrph=false` gave 63,064, because
  related subfamily models all hit the same copy. Use `nrph=true` for anything you intend to
  count, and say which you used.

**`tandem_repeats` is a separate list, it is not TE annotation, and it is not complete.** It
holds simple and low-complexity repeats with their unit, and the release tree publishes the same
thing as a file: `https://www.dfam.org/releases/annotations/hg38_df40/masks/chr1.bed.bgz`, 8,614
rows for chr1, five columns (sequence, start, end, unit, unit length) — a tandem-repeat mask,
despite sitting in a directory called `annotations`. For `chr1:30000-120000` the two agree
exactly: the API's eight entries are the file's first eight rows, coordinates and unit strings
alike, which is the invariant the `Try it` block checks.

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

One more thing about that directory, because it bears on whether an annotation is current:
`/releases/annotations/` held **443** per-assembly directories on 2026-12-20, and the Dfam
release each was built against is in the directory name — 282 ending `_df38`, 16 `_df39`, 45
`_df40`, 99 `_df51`, and one (`dm6`) with no suffix. `hg38_df40` exists; the newest mouse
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

human = dfam.families_in("Homo sapiens", relatives="ancestors", limit=2000)
print(f"\n{len(human['rows'])} curated families on the human lineage, by repeat type:")
print("   ", dict(collections.Counter(r["repeat_type"] for r in human["rows"]).most_common()))
print("    row-level lineage check applied:", human["rows_checked"])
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

1403 curated families on the human lineage, by repeat type:
    {'LTR': 617, 'DNA': 329, 'LINE': 194, 'Unknown': 83, 'SINE': 60, 'tRNA': 50, 'Satellite': 36, 'snRNA': 12, 'Retroposon': 7, 'RC': 5, 'rRNA': 5, 'scRNA': 4, 'PLE': 1}
    row-level lineage check applied: True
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

## Get the files

Dfam publishes two products under `families/`: flat `.hmm.gz` and `.embl.gz` libraries for
`nhmmer` and consensus-based tools, and the HDF5 **FamDB** export under `families/FamDB/`. This
block discovers both listings, writes the full manifest to disk, and verifies one component
against its own published checksum.

```python
import dfam, os

man = dfam.manifest("current")
shards, shard_bytes = dfam.hmm_shards(man)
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
print(f"  all-families HMM library: {len(shards)} shards, {shard_bytes:,} bytes "
      f"({shard_bytes / 2**30:.0f} GiB); shard 1 alone is "
      f"{100 * man['dirs']['families/']['files'][shards[0]] / shard_bytes:.1f}% of it")
print("  wrote dfam_release/manifest.tsv and dfam_release/hmm_shards.tsv")

got = dfam.download(man, "families/FamDB/", "dfam40.curated.consensus.0.h5.gz",
                    "dfam_release/dfam40.curated.consensus.0.h5.gz")
print(f"  verified {got['path']}: {got['bytes']:,} bytes, md5 {got['md5']}")
```

```text
Dfam 4.0 (RELEASE_DFAM_4_0)
  families/            23 published files, 195,559,358,832 bytes, 22 md5 sidecars
  families/FamDB/      117 published files, 228,531,736,664 bytes, 116 md5 sidecars
  all-families HMM library: 17 shards, 189,244,908,354 bytes (176 GiB); shard 1 alone is 9.4% of it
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
2026-12-20. Shard 1 is 17,733,868,291 bytes — **9.4%** of the library. A skill that fetches
`Dfam-1.hmm.gz` and calls it the Dfam HMM library hands you a tenth of it. `hmm_shards()`
returns the complete set and refuses a gap in the numbering; the block above writes every shard
and its size to `dfam_release/hmm_shards.tsv` so the figure is in front of you before you start a
176 GiB download. **This page's own download step deliberately fetches something else** — the
curated-consensus FamDB component, 28,260,067 bytes, which is the entire curated consensus set —
because almost nobody needs 176 GiB of all-families profile HMMs, and because the point is that the
choice should be made knowingly rather than by taking whatever shard 1 happens to contain. The
curated-only HMM library is one shard, `Dfam-curated_only-1.hmm.gz`, 1,710,522,577 bytes.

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
the file host honours `Range`, answering **206**, so a partial body arrives with a 2xx status and
a `status != 200` check would never see it.

**Two files in `families/` are from an older release.** `families/README.txt` lists
`Dfam-RepeatMasker.lib.gz` (15,809,808 bytes) and `RepeatPeps.lib.gz` (9,556,502) under
"Deprecated Support Files", with "WARNING: Dfam 3.9 versions", kept so that older RepeatModeler
installations do not break. They are the smallest and most convenient-looking files in a 4.0
release directory, and they are not 4.0 content.

**Pin a release rather than tracking `current`.** `/releases/Dfam_4.0/` listed exactly the same
contents as `/releases/current/` on 2026-12-20, and the release directory also carries the
zero-byte marker `RELEASE_DFAM_4_0`, which `manifest()` reads and returns — so the release a
download came from is recorded without parsing the release notes. `manifest("Dfam_4.0")` pins it.

## What this skill does not do

- **Search a sequence against Dfam.** `/api/searches` is POST-only (a GET answers 405) and
  submits an asynchronous job; nothing on this page drives it. For a sequence search, run
  `nhmmer` locally against the library files above, using each family's own gathering threshold
  rather than a single cutoff.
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
- **Intervals**: the annotation block writes Dfam's own numbers into BED layout without
  converting them, because Dfam does not document whether they are 0- or 1-based. One piece of
  evidence: the tandem-repeat coordinates the API returned for `chr1:30000-120000` are identical
  to the rows of the published `masks/chr1.bed.bgz`, so the API and that `.bed` file use the same
  convention, whichever it is. Check a few intervals against the sequence before intersecting.
  [`pysam`](../pysam/SKILL.md) and [`deeptools`](../deeptools/SKILL.md) read and intersect the
  file.
- **The other family databases**: [`rfam`](../rfam/SKILL.md) for RNA families and
  [`interpro`](../interpro/SKILL.md) for protein families. A Dfam hit typed `snRNA`, `tRNA` or
  `rRNA` is a non-TE entry Dfam carries to stop those genes being annotated as TEs — 67 of the
  1,403 curated families on the human lineage are of those three types — so check `type` before
  treating a hit as a transposon.
- **Variant work** where repeat masking changes the call set: [`gnomad`](../gnomad/SKILL.md).

## Try it

**Data:** the live Dfam API and the current release tree (CC0, no account) — the MIR family
`DF000000001`, the uncurated family `DR000006958`, the absent accession `DF999999999`, hg38
`chr1:30000-120000` and `chr1:0-10000`, mm10 `chr1:1000000-1100000`, dm6 `chr1` (which does not
exist), *Homo sapiens*, *Arabidopsis thaliana*, the `current` release listings, and the 264,500-byte
FamDB partition `dfam40.uncurated.consensus.0.h5.gz`. **Run:** the block writes its own copy of
the helper in a fresh directory, checks live replies, then checks that failing or malformed
replies — served by a stub, by a real ranged request, and by a local server that understates its
own body length — raise `DfamError` instead of reading as "not found" or "nothing here".
**Expect:** `all checks passed`, and an exit status of 0 from `python3 checks.py` itself. The
live checks are invariants (identity across endpoints, the model against its record, the download
against its published md5), not today's counts; the counts live in the sections above, dated. One
live check is narrower than it looks and is labelled as such: the API's tandem repeats are
compared with the release tree's mask file **for one window**, because the two were measured to
disagree on others — see the annotation section.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > dfam.py <<'PYEOF'
"""dfam.py - Dfam 4.0 (CC0) lookups and release downloads that check what came back.

Every reply is checked before it is used. NotFound means the not-found reply Dfam
was observed to give for the identifier asked for. Anything else - an HTTP error, an
HTML page served with status 200, a partial body, a redirect to another host, a
truncated gzip - raises DfamError, so a failed instrument is never reported as
"no such family" or "no repeats here".

Curation is read from the accession prefix: DF is curated, DR is uncurated
(families/README.txt: "DF [curated], and DR [uncurated]"). Every record and every
annotation row this module returns carries that label.
"""
import gzip, hashlib, http.client, io, json, math, os, re, tempfile, time
import urllib.error, urllib.parse, urllib.request

API_HOST = "dfam.org"            # serves /api
FILE_HOST = "www.dfam.org"       # serves /releases
API = f"https://{API_HOST}/api"
RELEASES = f"https://{FILE_HOST}/releases"
UA = "heurekaskills-dfam/1.0 (+https://heurekaskills.com/dfam/)"
MAX_BYTES = 512 * 1024 * 1024
MAX_RANGE = 1_000_000            # /annotations: 1_000_001 answers 400 "Requested range is too long."
ACC_RE = re.compile(r"\A(DF|DR)\d{9}\Z")
CURATION = {"DF": "curated", "DR": "uncurated"}
INDEX_ROW = re.compile(r'<a href="([^"?/][^"]*)">[^<]*</a>\s+(\S+ \S+)\s+(\d+)\s*$', re.M)
RELEASE_MARKER = re.compile(r"\ARELEASE_DFAM_(\d+)_(\d+)\Z")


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


def _fetch(url, accept, extra=None):
    """One GET. Returns (status, content type, body, final url). Reads at most MAX_BYTES + 1."""
    headers = {"Accept": accept, "User-Agent": UA}
    if extra:
        headers.update(extra)
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            body = r.read(MAX_BYTES + 1)
            n = r.headers.get("Content-Length")
            if n is not None and n.isdigit() and len(body) != int(n) and len(body) <= MAX_BYTES:
                raise http.client.IncompleteRead(body, int(n) - len(body))   # retried by _get
            return r.status, r.headers.get("Content-Type", ""), body, r.url
    except urllib.error.HTTPError as e:
        body = e.read(MAX_BYTES + 1) if e.fp else b""
        ctype = e.headers.get("Content-Type", "") if e.headers else ""
        return e.code, ctype, body, getattr(e, "url", url)


def _get(url, accept, tries=5, extra=None):
    """Returns (status, lowercase content type, body). Retries 429 and 5xx.

    A reply that arrives from a different host than the one asked is refused: a guard
    on the URL sent cannot see a redirect, so this one reads the URL arrived at.
    """
    want_host = urllib.parse.urlsplit(url).hostname
    for i in range(tries):
        try:
            status, ctype, body, final = _fetch(url, accept, extra)
        except (urllib.error.URLError, http.client.HTTPException, OSError) as e:
            if i + 1 < tries:
                time.sleep(2 * (i + 1))
                continue
            raise DfamError(f"{url}: request failed: {e}") from e
        got_host = urllib.parse.urlsplit(final).hostname
        _need(got_host == want_host, url, f"reply arrived from {got_host!r}, not {want_host!r}")
        _need(len(body) <= MAX_BYTES, url, f"reply larger than {MAX_BYTES} bytes")
        if status in (429, 500, 502, 503, 504) and i + 1 < tries:
            time.sleep(2 * (i + 1))
            continue
        return status, ctype.split(";")[0].strip().lower(), body
    raise DfamError(f"{url}: no usable reply in {tries} tries")


def _api_json(path):
    """GET an API path. Returns (status, parsed). 404 is returned, not raised: the
    not-found reply is JSON and the caller decides what it means."""
    url = API + path
    status, ctype, body = _get(url, "application/json")
    _need(ctype == "application/json", url,
          f"HTTP {status}, expected JSON, got {ctype or 'no content type'} ({len(body)} bytes)")
    try:
        return status, json.loads(body.decode("utf-8"), object_pairs_hook=_no_dups), url
    except (UnicodeDecodeError, ValueError) as e:
        raise DfamError(f"{url}: HTTP {status}, malformed JSON") from e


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


def _hmm_header(text, url):
    hdr = {}
    for line in text.splitlines():
        if line == "HMM" or line.startswith("HMM "):
            break
        m = re.match(r"\A([A-Z]{2,5})\s+(.*)\Z", line)
        if m:
            hdr.setdefault(m.group(1), m.group(2).strip())
    return hdr


def profile_hmm(ref):
    """The family's profile HMM as HMMER3 text, with (record, text).

    A truncated HMM ends on a complete line, so length proves nothing: the check is the
    '//' terminator, exactly one model, and the model's own ACC, LENG and GA against the
    record. `format` is required and lowercase - `HMM` answers 400.
    """
    fam = family(ref)
    acc = fam["accession"]
    text, url = _api_text(f"/families/{acc}/hmm?{_query({'format': 'hmm'})}")
    lines = text.splitlines()
    _need(lines and lines[0].startswith("HMMER3/"), url,
          f"does not begin with a HMMER3 header: {lines[0][:60]!r}" if lines else "empty reply")
    _need(lines[-1] == "//", url, "does not end with the HMMER '//' terminator - truncated")
    _need(sum(1 for l in lines if l == "//") == 1, url, "holds more than one model")
    hdr = _hmm_header(text, url)
    want = f"{acc}.{fam['version']}"
    _need(hdr.get("ACC") == want, url, f"model ACC is {hdr.get('ACC')!r}, not {want}")
    _need(hdr.get("LENG") == str(fam["length"]), url,
          f"model LENG is {hdr.get('LENG')!r}, not the record's {fam['length']}")
    _need(hdr.get("ALPH") == "DNA", url, f"model alphabet is {hdr.get('ALPH')!r}, not DNA")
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
    """
    if not isinstance(name, str) or not name.strip():
        raise ValueError(f"not a taxon name: {name!r}")
    status, data, url = _api_json(f"/taxa?{_query({'name': name})}")
    _need(status == 200 and isinstance(data, dict) and isinstance(data.get("taxa"), list), url,
          f"HTTP {status} or no 'taxa' list")
    exact = [t for t in data["taxa"]
             if isinstance(t, dict) and str(t.get("name", "")).lower() == name.strip().lower()]
    if not exact:
        raise NotFound(f"Dfam knows no taxon named {name!r} "
                       f"(nearest: {[t.get('name') for t in data['taxa'][:3]]})")
    _need(len(exact) == 1, url, f"{len(exact)} taxa share the name {name!r}")
    tid = exact[0].get("id")
    _need(type(tid) is int and tid >= 1, url, f"taxon id is not a positive integer: {tid!r}")
    return tid, exact[0]["name"]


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
    """
    params = {"limit": 1, **_clade_params(clade_id, include_uncurated, relatives)}
    status, data, url = _api_json(f"/families?{_query(params)}")
    _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
    total = data.get("total_count")
    _need(type(total) is int and total >= 0, url, f"total_count is not a count: {total!r}")
    return total


def _lineage(tid, tname, include_uncurated):
    """The taxon's own clade path, read off a family assigned at that rank. None if Dfam
    has no family at the rank, in which case no row-level lineage check is possible."""
    params = {"limit": 1, **_clade_params(tid, include_uncurated, None)}
    status, data, url = _api_json(f"/families?{_query(params)}")
    _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
    for r in data.get("results") or []:
        for c in (r.get("clades") or []) if isinstance(r, dict) else []:
            parts = [p.lower() for p in c.split(";")]
            if tname.lower() in parts:
                return parts[:parts.index(tname.lower()) + 1]
    return None


def families_in(species, relatives=None, include_uncurated=False, limit=100):
    """Families Dfam assigns to one species.

    `relatives` is Dfam's clade_relatives. None lists only families assigned at the taxon
    itself; 'ancestors' or 'both' adds every family assigned further up the lineage, which
    is what a genome is actually masked with. Measured 2026-12-20, curated only: Homo
    sapiens 52 at the taxon against 1403 with ancestors, Mus musculus 28 against 1362.

    An unrecognised clade is silently dropped by the API rather than refused - 'Zzz'
    answered with the unfiltered total on 2026-12-20 - so the name is resolved to a taxon
    id first, and the filtered total is required to differ from the unfiltered one.
    """
    tid, tname = taxon(species)
    unfiltered = family_count(None, include_uncurated)
    total = family_count(tid, include_uncurated, relatives)
    _need(total != unfiltered, f"{API}/families",
          f"clade {tid} ({tname}) returned the unfiltered total {total} - the filter did not apply")
    lineage = _lineage(tid, tname, include_uncurated) if relatives in ("ancestors", "both") else None
    params = {"limit": int(limit), **_clade_params(tid, include_uncurated, relatives)}
    status, data, url = _api_json(f"/families?{_query(params)}")
    _need(status == 200 and isinstance(data, dict), url, f"HTTP {status}")
    _need(data.get("total_count") == total, url,
          f"total_count moved between calls: {total} then {data.get('total_count')}")
    rows = data.get("results")
    _need(isinstance(rows, list), url, "no 'results' list")
    _need(len(rows) == min(total, int(limit)), url,
          f"{len(rows)} rows for a total of {total} at limit {limit}")
    out = []
    for r in rows:
        _need(isinstance(r, dict), url, "a result row is not an object")
        acc = r.get("accession")
        _need(isinstance(acc, str) and ACC_RE.match(acc), url, f"bad accession {acc!r}")
        clades = r.get("clades")
        _need(isinstance(clades, list) and clades, url, f"{acc}: no clades")
        paths = [[p.lower() for p in c.split(";")] for c in clades]
        if relatives in ("ancestors", "both"):
            # an ancestral family sits above the taxon, so its path is a prefix of the
            # taxon's own lineage; with no family at the rank there is no lineage to check
            if lineage is not None:
                _need(any(lineage[:len(p)] == p or tname.lower() in p for p in paths), url,
                      f"{acc} is on neither {tname}'s lineage nor {tname} itself: "
                      f"{clades[0][:120]!r}")
        else:
            _need(any(tname.lower() in p for p in paths), url,
                  f"{acc} is not in {tname}: {clades[0][:120]!r}")
        if not include_uncurated:
            _need(acc.startswith("DF"), url,
                  f"{acc} is uncurated but include_raw was not asked for")
        out.append({"accession": acc, "curation": CURATION[acc[:2]], "name": r.get("name"),
                    "title": r.get("title"), "length": r.get("length"),
                    "repeat_type": r.get("repeat_type_name")})
    return {"taxon_id": tid, "taxon": tname, "relatives": relatives, "total": total,
            "unfiltered": unfiltered, "rows": out,
            "rows_checked": not (relatives in ("ancestors", "both") and lineage is None and out)}


def annotations(assembly, chrom, start, end, nrph=True):
    """Dfam's precomputed repeat annotation for one genomic window.

    Returns {"region", "curated", "uncurated", "hits", "tandem_repeats"}. Every hit is
    labelled curated or uncurated from its accession prefix.

    An empty 'hits' with a matching region echo is a real answer: hg38 chr1:0-10000 and
    mm10 chr1:1000000-1100000 both answered 200 with no hits on 2026-12-20. A 404 is not -
    it means the assembly or the sequence name is unknown (dm6 has no 'chr1'), and it is
    raised rather than returned as "no repeats".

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
    if not start < end:
        raise ValueError(f"start {start} is not below end {end}")
    if end - start > MAX_RANGE:
        raise ValueError(f"{end - start} bp exceeds Dfam's {MAX_RANGE} bp limit for one "
                         f"/annotations call; walk the sequence in windows")
    params = {"assembly": assembly, "chrom": chrom, "start": start, "end": end,
              "nrph": "true" if nrph else "false"}
    status, data, url = _api_json(f"/annotations?{_query(params)}")
    _need(status == 200, url, f"HTTP {status} - the assembly or sequence name is not in Dfam, "
                              f"which is not the same as no repeats in this window")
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
        _need(type(s) is int and type(e) is int, url, f"{acc}: seq_start/seq_end are not integers")
        # coordinates are given in model orientation: start > end on the minus strand
        _need((s <= e) == (strand == "+"), url,
              f"{acc}: strand {strand} with seq_start {s} and seq_end {e}")
        lo, hi = (s, e) if s <= e else (e, s)
        _need(lo < end and hi > start, url,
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
                    "type": h.get("type"), "start": lo, "end": hi, "strand": strand,
                    "bit_score": float(score), "e_value": ev})
    simple = []
    for t in tr:
        _need(isinstance(t, dict) and t.get("seq_acc") == chrom, url,
              f"tandem repeat on {t.get('seq_acc')!r}, not {chrom}")
        ts, te, unit = t.get("seq_start"), t.get("seq_end"), t.get("repeat_str")
        _need(type(ts) is int and type(te) is int and ts <= te, url,
              f"tandem repeat bounds {ts!r}-{te!r}")
        _need(isinstance(unit, str) and unit, url, "tandem repeat without a unit")
        _need(t.get("repeat_length") == len(unit), url,
              f"tandem repeat unit {unit!r} against repeat_length {t.get('repeat_length')!r}")
        simple.append({"start": ts, "end": te, "unit": unit})
    out.sort(key=lambda r: (r["start"], r["end"], r["accession"]))
    return {"region": data["query"], "nrph": bool(nrph),
            "curated": sum(1 for r in out if r["curation"] == "curated"),
            "uncurated": sum(1 for r in out if r["curation"] == "uncurated"),
            "hits": out, "tandem_repeats": simple}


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
    """
    root = _index(f"{RELEASES}/{release}/")
    marks = [m.group(0) for n in root for m in [RELEASE_MARKER.match(n)] if m]
    _need(len(marks) == 1, f"{RELEASES}/{release}/",
          f"expected exactly one RELEASE_DFAM_x_y marker, found {marks}")
    major, minor = RELEASE_MARKER.match(marks[0]).groups()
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


def hmm_shards(man):
    """The complete, contiguous Dfam-N.hmm.gz shard set, as (names, total bytes).

    The all-families HMM library is split across numbered shards. Taking shard 1 alone is
    a silent fraction of the library, so a gap in the numbering is refused here rather
    than discovered later.
    """
    files = man["dirs"]["families/"]["files"]
    found = {}
    for name, size in files.items():
        m = re.match(r"\ADfam-(\d+)\.hmm\.gz\Z", name)
        if m:
            found[int(m.group(1))] = (name, size)
    _need(found, man["dirs"]["families/"]["url"], "no Dfam-N.hmm.gz shards in the listing")
    want = list(range(1, max(found) + 1))
    _need(sorted(found) == want,
          man["dirs"]["families/"]["url"],
          f"shard numbering has gaps: {sorted(found)} against 1..{max(found)}")
    names = [found[i][0] for i in want]
    return names, sum(found[i][1] for i in want)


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


def download(man, subdir, name, dest):
    """Fetch one published file, verified against its own .md5 and its own gzip stream.

    Size is not the check: a truncated download can match a stated length only by
    accident, and a partial reply (HTTP 206) carries a 2xx status. The file is written to
    a temporary name and only replaces `dest` once both checks pass.
    """
    d = man["dirs"][subdir]
    _need(name in d["files"], d["url"], f"{name} is not in this release's listing")
    want_size = d["files"][name]
    want_md5 = published_md5(man, subdir, name)
    url = d["url"] + name
    status, ctype, body = _get(url, "application/octet-stream")
    _need(status == 200, url, f"HTTP {status} - a partial or redirected body is not the file")
    _need(ctype != "text/html", url, f"served HTML, not the file ({len(body)} bytes)")
    _need(len(body) == want_size, url, f"{len(body)} bytes, listing says {want_size}")
    got = hashlib.md5(body).hexdigest()
    _need(got == want_md5, url, f"md5 {got} does not match the published {want_md5}")
    if name.endswith(".gz"):
        n = 0
        try:
            with gzip.GzipFile(fileobj=io.BytesIO(body)) as g:
                for chunk in iter(lambda: g.read(1 << 20), b""):
                    n += len(chunk)
        except (OSError, EOFError) as e:
            raise DfamError(f"{url}: gzip stream is not readable to its end: {e}") from e
        _need(n > 0, url, "gzip stream is empty")
    os.makedirs(os.path.dirname(os.path.abspath(dest)) or ".", exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(dest)) or ".",
                               prefix=".dfam-", suffix=".part")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(body)
        _need(_md5(tmp) == want_md5, url, "file on disk does not match what was verified")
        os.replace(tmp, dest)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    return {"path": dest, "bytes": want_size, "md5": want_md5, "release": man["release"]}
PYEOF
cat > checks.py <<'PYEOF'
import json, os, dfam

def ok(cond, msg):
    if not cond:
        raise SystemExit(f"FAIL: {msg}")
    print("ok  ", msg)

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
_, fasta = dfam.consensus_fasta("DF000000001")
ok(fasta.splitlines()[0] == f">DF000000001.{fam['version']} MIR",
   "the consensus FASTA names the same accession, version and family")
dr = dfam.family("DR000006958")
ok(dr["curation"] == "uncurated" and dr["name"] is None and dr["gathering_threshold"] is None,
   "DR000006958 is uncurated, has no name and no gathering threshold")
_, dr_hmm = dfam.profile_hmm("DR000006958")
ok("\nGA " not in dr_hmm and "NAME  DR000006958" in dr_hmm,
   "an uncurated model carries no GA line, so --cut_ga would drop it")
raises(dfam.NotFound, lambda: dfam.family("DF999999999"), "DF999999999 is NotFound, not an error")
raises(ValueError, lambda: dfam.family("DF00000001"), "an 8-digit accession is refused before the call")
raises(ValueError, lambda: dfam.family("RF00162"), "a non-Dfam accession is refused before the call")

# ---- live: annotation of a genomic window -------------------------------------------------
ann = dfam.annotations("hg38", "chr1", 30000, 120000)
ok(ann["region"] == "chr1:30000-120000" and ann["hits"], f"hg38 chr1:30000-120000 has {len(ann['hits'])} nrph hits")
ok(ann["curated"] + ann["uncurated"] == len(ann["hits"]), "every hit is labelled curated or uncurated")
ok(all(h["start"] < h["end"] for h in ann["hits"]),
   "minus-strand coordinates are normalised, so no interval has start above end")
ok(any(h["start"] < 30000 for h in ann["hits"]),
   "hits are not clipped to the window: at least one starts before it")
ok([ (t["start"], t["end"], t["unit"]) for t in ann["tandem_repeats"][:3] ]
   == [(30863, 30959, "TC"), (44836, 44876, "AAAT"), (54713, 54817, "TTTC")],
   "the API's tandem repeats match the release tree's mask file for this one window")
redundant = dfam.annotations("hg38", "chr1", 30000, 120000, nrph=False)
ok(len(redundant["hits"]) > len(ann["hits"]),
   f"nrph=false returns more hits ({len(redundant['hits'])}) than nrph=true ({len(ann['hits'])})")
empty = dfam.annotations("mm10", "chr1", 1_000_000, 1_100_000)
ok(empty["hits"] == [] and empty["region"] == "chr1:1000000-1100000",
   "an empty window answers as empty, with the region echoed back")
zero = dfam.annotations("hg38", "chr1", 0, 10000)
ok(zero["region"] == "chr1:0-10000", "start=0 survives: a falsy coordinate is not dropped")
raises(dfam.DfamError, lambda: dfam.annotations("dm6", "chr1", 1_000_000, 1_100_000),
       "a sequence name that is not in the assembly raises, never 'no repeats'", "HTTP 404")
raises(ValueError, lambda: dfam.annotations("hg38", "chr1", 0, dfam.MAX_RANGE + 1),
       "a window one base over the limit is refused before the call")

# ---- live: species filter -----------------------------------------------------------------
hs = dfam.families_in("Homo sapiens", limit=5)
ok(hs["taxon_id"] == 9606 and hs["total"] > 0 and len(hs["rows"]) == 5
   and all(r["curation"] == "curated" for r in hs["rows"]) and hs["rows_checked"],
   f"Homo sapiens resolves to taxon 9606 with {hs['total']} curated families at the rank")
HS_TOTAL = hs["total"]
anc = dfam.families_in("Homo sapiens", relatives="ancestors", limit=5)
ok(anc["total"] > hs["total"] and anc["rows_checked"],
   f"{anc['total']} curated families sit on the human lineage, against {hs['total']} named for human")
ok(dfam.families_in("Homo sapiens", relatives="descendants", limit=1)["total"] == hs["total"],
   "clade_relatives=descendants matches the at-rank count for a leaf taxon")
raises(ValueError, lambda: dfam.families_in("Homo sapiens", relatives="cousins"),
       "an unknown clade_relatives value is refused before any request")
ar = dfam.families_in("Arabidopsis thaliana", relatives="both", limit=5)
ok(ar["total"] == 0 and ar["rows"] == [] and ar["rows_checked"],
   "a lineage Dfam has not curated answers zero rather than the unfiltered list")
raises(dfam.NotFound, lambda: dfam.families_in("Zzz"),
       "an unknown species is NotFound rather than a silently unfiltered list")
ok(dfam.family_count(3702) == 0, "a clade with no curated families answers 0, not an error")

# ---- live: the release tree ----------------------------------------------------------------
man = dfam.manifest()
ok(man["release"] == "4.0" and man["marker"] == "RELEASE_DFAM_4_0",
   f"the release marker in the tree names Dfam {man['release']}")
shards, shard_bytes = dfam.hmm_shards(man)
ok(len(shards) >= 2 and shards[0] == "Dfam-1.hmm.gz" and shards == sorted(
        shards, key=lambda n: int(n.split("-")[1].split(".")[0])),
   f"the all-families HMM library is {len(shards)} contiguous shards, {shard_bytes} bytes")
ok("Dfam.h5.gz" not in man["dirs"]["families/"]["files"],
   "the pruned Dfam.h5.gz name is absent from the listing, so nothing can fetch it")
got = dfam.download(man, "families/FamDB/", "dfam40.uncurated.consensus.0.h5.gz",
                    "dfam_release/dfam40.uncurated.consensus.0.h5.gz")
ok(got["md5"] == "e7092e3ba01d887d4e7f84c86fa2d2ba" and got["bytes"] == 264500,
   "the uncurated consensus partition matches its published md5")
raises(dfam.DfamError,
       lambda: dfam.download(man, "families/", "Dfam.h5.gz", "dfam_release/x.gz"),
       "a filename absent from the listing is refused without a request", "not in this release")

# ---- stubbed replies: every failure is DfamError, never NotFound and never an empty answer --
J, H, T = "application/json", "text/html", "text/plain"
rec = json.dumps({"accession": "DF000000001", "version": 4, "name": "MIR", "title": "t",
                  "length": 262, "classification": "root;x", "clades": ["root;y"],
                  "hmm_general_threshold": 32.86, "consensus_sequence": "A" * 262,
                  "repeat_type_name": "SINE"}).encode()
hmm_ok = ("HMMER3/f [3.1b2]\nNAME  MIR\nACC   DF000000001.4\nLENG  262\nALPH  DNA\n"
          "GA    32.86;\nHMM\n  x\n//").encode()
ann_ok = json.dumps({"query": "chr1:30000-120000", "offset": 30000, "length": 90000, "code": 200,
                     "hits": [{"accession": "DF000000269", "sequence": "chr1", "strand": "+",
                               "seq_start": 29884, "seq_end": 30198, "bit_score": 199.8,
                               "e_value": "3e-56", "query": "L1MB3_3end", "type": "LINE"}],
                     "tandem_repeats": []}).encode()
def listing(path, rows):
    body = "".join(f'<a href="{n}">{n}</a>  28-May-2026 21:39  {s}\n' for n, s in rows)
    return (f'<html><head><title>Index of {path}</title></head><body>'
            f'<h1>Index of {path}</h1><pre>{body}</pre></body></html>').encode()

def page(bad, n=5, total=None):
    """A species page of n rows where the first carries `bad` instead of the good value."""
    good_row = {"accession": "DF000000001", "name": "MIR", "title": "t", "length": 262,
                "repeat_type_name": "SINE",
                "clades": ["root;cellular organisms;Mammalia;Homo sapiens"]}
    rows = [dict(good_row) for _ in range(n)]
    rows[0].update(bad)
    # total must equal what the live count call returned, or the "total moved" guard fires first
    return json.dumps({"total_count": HS_TOTAL if total is None else total,
                       "results": rows}).encode()

FAM_DIR, ROOT_DIR = "/releases/current/families/", "/releases/current/"
idx = listing(FAM_DIR, [("Dfam-1.hmm.gz", 10), ("Dfam-1.hmm.gz.md5", 48)])
root_idx = listing(ROOT_DIR, [("RELEASE_DFAM_4_0", 0), ("relnotes.txt", 17797)])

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
    ("HTTP 429 after every retry is not NotFound",
     {"/families/DF000000001$": (429, J, b"{}")},
     lambda: dfam.family("DF000000001"), "HTTP 429"),
    ("a 404 whose body is not Dfam's empty not-found reply",
     {"/families/DF000000001$": (404, J, b'{"message":"not found"}')},
     lambda: dfam.family("DF000000001"), "not Dfam's empty not-found"),
    ("a redirect that lands on another host",
     {"/families/DF000000001$": (200, J, rec, "https://evil.example/api/families/DF000000001")},
     lambda: dfam.family("DF000000001"), "arrived from"),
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
    ("a hit annotated on another chromosome",
     {"/annotations?": (200, J, ann_ok.replace(b'"sequence": "chr1"', b'"sequence": "chr2"'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "not chr1"),
    ("a hit whose strand contradicts its coordinate order",
     {"/annotations?": (200, J, ann_ok.replace(b'"strand": "+"', b'"strand": "-"'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "with seq_start"),
    ("a hit with an accession in neither the DF nor the DR series",
     {"/annotations?": (200, J, ann_ok.replace(b"DF000000269", b"XX000000269"))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "bad accession"),
    ("an e_value that is not a number",
     {"/annotations?": (200, J, ann_ok.replace(b'"3e-56"', b'"n/a"'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "is not a number"),
    ("an annotation HTTP 503 after every retry",
     {"/annotations?": (503, H, b"<html>busy</html>")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "HTTP 503"),
    ("the SPA's 200 HTML where a directory listing belongs",
     {"/releases/current/$": (200, H, b"<!doctype html><html><body>app</body></html>")},
     lambda: dfam.manifest(), "not a directory listing"),
    ("a listing whose shard numbering has a gap",
     {"/releases/current/families/$": (200, H, listing(FAM_DIR, [
         ("Dfam-1.hmm.gz", 10), ("Dfam-1.hmm.gz.md5", 48),
         ("Dfam-3.hmm.gz", 10), ("Dfam-3.hmm.gz.md5", 48)]))},
     lambda: dfam.hmm_shards(dfam.manifest()), "numbering has gaps"),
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
     lambda: dfam.hmm_shards(dfam.manifest()), "no Dfam-N.hmm.gz shards"),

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
     {"/taxa?": (200, J, b'{"taxa":"Homo sapiens"}')},
     lambda: dfam.taxon("Homo sapiens"), "no 'taxa' list"),
    ("two taxa sharing one name",
     {"/taxa?": (200, J, b'{"taxa":[{"id":9606,"name":"Homo sapiens"},'
                         b'{"id":1,"name":"homo sapiens"}]}')},
     lambda: dfam.taxon("Homo sapiens"), "share the name"),
    ("a taxon id that arrived as a string",
     {"/taxa?": (200, J, b'{"taxa":[{"id":"9606","name":"Homo sapiens"}]}')},
     lambda: dfam.taxon("Homo sapiens"), "taxon id is not a positive integer"),
    ("a family count answered 500",
     {"limit=1": (500, J, b"{}")},
     lambda: dfam.family_count(), "HTTP 500"),
    ("a family count with no total_count",
     {"limit=1": (200, J, b'{"results":[]}')},
     lambda: dfam.family_count(), "total_count is not a count"),
    ("a clade filter that silently did not apply",
     {"limit=1&clade=9606": (200, J, json.dumps(
         {"total_count": dfam.family_count(), "results": []}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "the filter did not apply"),
    ("a species page answered 500",
     {"limit=5": (500, J, b"{}")},
     lambda: dfam.families_in("Homo sapiens", limit=5), "HTTP 500"),
    ("a species page whose total moved between calls",
     {"limit=5": (200, J, json.dumps({"total_count": HS_TOTAL + 1, "results": []}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "total_count moved between calls"),
    ("a species page with no results list",
     {"limit=5": (200, J, json.dumps({"total_count": HS_TOTAL}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "no 'results' list"),
    ("a species page short of the rows its total implies",
     {"limit=5": (200, J, json.dumps({"total_count": HS_TOTAL, "results": []}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "0 rows for a total of"),
    ("the lineage probe answered 500 while the count succeeded",
     {"limit=1&clade=9606$": (500, J, b"{}")},
     lambda: dfam.families_in("Homo sapiens", relatives="ancestors", limit=5), "HTTP 500"),
    ("an ancestral page carrying a family from another lineage",
     {"limit=5&clade=9606&clade_relatives=ancestors": (200, J, page(
         {"clades": ["root;cellular organisms;Viridiplantae"]}, total=anc["total"]))},
     lambda: dfam.families_in("Homo sapiens", relatives="ancestors", limit=5),
     "on neither Homo sapiens's lineage"),
    ("a result row that is not an object",
     {"limit=5": (200, J, json.dumps({"total_count": HS_TOTAL,
                                      "results": ["DF000000001", 1, 2, 3, 4]}).encode())},
     lambda: dfam.families_in("Homo sapiens", limit=5), "not an object"),
    ("a result row with an accession in no Dfam series",
     {"limit=5": (200, J, page({"accession": "XX000000001"}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "bad accession"),
    ("a result row with no clades",
     {"limit=5": (200, J, page({"clades": []}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "no clades"),
    ("a result row whose clades are a bare string",
     {"limit=5": (200, J, page({"clades": "root;cellular organisms;Homo sapiens"}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "no clades"),
    ("a result row for a family in another clade",
     {"limit=5": (200, J, page({"clades": ["root;cellular organisms;Mus musculus"]}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "is not in Homo sapiens"),
    ("a clade match on a substring rather than a rank",
     {"limit=5": (200, J, page({"clades": ["root;Homo sapiens neanderthalensis"]}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "is not in Homo sapiens"),
    ("an uncurated row in a curated-only page",
     {"limit=5": (200, J, page({"accession": "DR000006958"}))},
     lambda: dfam.families_in("Homo sapiens", limit=5), "uncurated but include_raw"),

    # --- annotation rows ----------------------------------------------------------------------
    ("an annotation HTTP 500 with a JSON body",
     {"/annotations?": (500, J, b"{}")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "HTTP 500"),
    ("an annotation reply that arrived as a list",
     {"/annotations?": (200, J, b"[]")},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "reply is not an object"),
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
    ("a hit that does not overlap the window asked for",
     {"/annotations?": (200, J, ann_ok.replace(b'"seq_start": 29884, "seq_end": 30198',
                                               b'"seq_start": 200000, "seq_end": 200300'))},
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
         b'[{"seq_acc":"chr2","seq_start":1,"seq_end":2,"repeat_str":"TC","repeat_length":2}]'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "tandem repeat on"),
    ("a tandem repeat whose bounds run backwards",
     {"/annotations?": (200, J, ann_ok.replace(b'"tandem_repeats": []', b'"tandem_repeats": '
         b'[{"seq_acc":"chr1","seq_start":9,"seq_end":2,"repeat_str":"TC","repeat_length":2}]'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "tandem repeat bounds"),
    ("a tandem repeat with no unit",
     {"/annotations?": (200, J, ann_ok.replace(b'"tandem_repeats": []', b'"tandem_repeats": '
         b'[{"seq_acc":"chr1","seq_start":1,"seq_end":2,"repeat_str":"","repeat_length":0}]'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "without a unit"),
    ("a tandem repeat whose unit contradicts its stated length",
     {"/annotations?": (200, J, ann_ok.replace(b'"tandem_repeats": []', b'"tandem_repeats": '
         b'[{"seq_acc":"chr1","seq_start":1,"seq_end":2,"repeat_str":"TC","repeat_length":5}]'))},
     lambda: dfam.annotations("hg38", "chr1", 30000, 120000), "against repeat_length"),
]
for name, routes, fn, why in cases:
    stub(routes)
    raises(dfam.DfamError, fn, name, why)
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

# ---- a partial body carries a 2xx status, so a 'not 200' guard would never see it -----------
part = dfam._fetch(f"{dfam.RELEASES}/current/families/FamDB/dfam40.uncurated.consensus.0.h5.gz",
                   "application/octet-stream", {"Range": "bytes=0-999"})
ok(part[0] == 206 and len(part[2]) == 1000, "the file host serves HTTP 206 for a ranged request")
stub({"dfam40.uncurated.consensus.0.h5.gz$": (part[0], "application/octet-stream", part[2])})
raises(dfam.DfamError,
       lambda: dfam.download(man, "families/FamDB/", "dfam40.uncurated.consensus.0.h5.gz",
                             "dfam_release/dfam40.uncurated.consensus.0.h5.gz"),
       "a real 1000-byte partial body is refused", "HTTP 206")
dfam._fetch = real

# ---- a body that matches the listing's size but not the published md5 ----------------------
good = open("dfam_release/dfam40.uncurated.consensus.0.h5.gz", "rb").read()
stub({"dfam40.uncurated.consensus.0.h5.gz$": (200, "application/octet-stream", b"\x1f\x8b" + b"\x00" * (len(good) - 2))})
raises(dfam.DfamError,
       lambda: dfam.download(man, "families/FamDB/", "dfam40.uncurated.consensus.0.h5.gz",
                             "dfam_release/dfam40.uncurated.consensus.0.h5.gz"),
       "a right-sized body with the wrong md5 is refused", "does not match the published")
ok(open("dfam_release/dfam40.uncurated.consensus.0.h5.gz", "rb").read() == good,
   "a refused download leaves the verified file untouched")
ok(all(not n.startswith(".dfam-") for n in os.listdir("dfam_release")),
   "no partial files left behind")
dfam._fetch = real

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
stub({NAME + "$": (200, H, good)})
raises(dfam.DfamError, lambda: dfam.download(man, FDB, NAME, "dfam_release/x.gz"),
       "a file served as HTML is refused even at the right length", "served HTML")
stub({NAME + "$": (200, "application/octet-stream", good + b"x")})
raises(dfam.DfamError, lambda: dfam.download(man, FDB, NAME, "dfam_release/x.gz"),
       "a body longer than the listing says is refused", "listing says")
import copy, gzip as _gz, hashlib as _hl
empty_gz = _gz.compress(b"")
man2 = copy.deepcopy(man)
man2["dirs"][FDB]["files"]["empty.h5.gz"] = len(empty_gz)
man2["dirs"][FDB]["sidecars"].add("empty.h5.gz.md5")
stub({"empty.h5.gz.md5": (200, T, _hl.md5(empty_gz).hexdigest().encode() + b"  empty.h5.gz\n"),
      "empty.h5.gz$": (200, "application/octet-stream", empty_gz)})
raises(dfam.DfamError, lambda: dfam.download(man2, FDB, "empty.h5.gz", "dfam_release/empty.h5.gz"),
       "a valid gzip holding nothing is refused, md5 or no md5", "gzip stream is empty")
truncated_gz = _gz.compress(b"x" * 4096)[:-8]
man2["dirs"][FDB]["files"]["cut.h5.gz"] = len(truncated_gz)
man2["dirs"][FDB]["sidecars"].add("cut.h5.gz.md5")
stub({"cut.h5.gz.md5": (200, T, _hl.md5(truncated_gz).hexdigest().encode() + b"  cut.h5.gz\n"),
      "cut.h5.gz$": (200, "application/octet-stream", truncated_gz)})
raises(dfam.DfamError, lambda: dfam.download(man2, FDB, "cut.h5.gz", "dfam_release/cut.h5.gz"),
       "a gzip cut short of its trailer is refused even with a matching md5", "not readable to its end")
dfam._fetch = real
real_md5 = dfam._md5
dfam._md5 = lambda path: "0" * 32
try:
    raises(dfam.DfamError, lambda: dfam.download(man, FDB, NAME, "dfam_release/y.gz"),
           "a file whose bytes on disk differ from what was verified is refused", "does not match what")
finally:
    dfam._md5 = real_md5
ok(not any(os.path.exists(p) for p in ("dfam_release/x.gz", "dfam_release/y.gz",
                                       "dfam_release/empty.h5.gz", "dfam_release/cut.h5.gz")),
   "every refused download left no file at its destination")

# ---- arguments refused before any request ---------------------------------------------------
for label, fn in [
    ("a non-string accession", lambda: dfam.family(262)),
    ("an accession with surrounding whitespace", lambda: dfam.family(" DF000000001 ")),
    ("an empty species name", lambda: dfam.taxon("   ")),
    ("a negative coordinate", lambda: dfam.annotations("hg38", "chr1", -1, 1000)),
    ("a float coordinate", lambda: dfam.annotations("hg38", "chr1", 0.0, 1000)),
    ("a zero-length window", lambda: dfam.annotations("hg38", "chr1", 1000, 1000)),
    ("an inverted window", lambda: dfam.annotations("hg38", "chr1", 2000, 1000)),
]:
    raises(ValueError, fn, f"{label} is refused before any request")

# ---- the byte cap and a body shorter than its own Content-Length -----------------------------
limit = dfam.MAX_BYTES
dfam.MAX_BYTES = 16
try:
    stub({"/version": (200, J, b'{"dfam_version":"4.0","padding":"xxxxxxxxxxxxxxxx"}')})
    raises(dfam.DfamError, lambda: dfam._get(f"{dfam.API}/version", "application/json"),
           "a reply over the byte cap is refused", "larger than 16 bytes")
finally:
    dfam.MAX_BYTES = limit
    dfam._fetch = real

import http.server, threading
class Short(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", "400")       # and then send 10 bytes
        self.end_headers()
        self.wfile.write(b'{"a":1234}')
    def log_message(self, *a):
        pass

srv = http.server.HTTPServer(("127.0.0.1", 0), Short)
threading.Thread(target=srv.serve_forever, daemon=True).start()
try:
    raises(dfam.DfamError,
           lambda: dfam._get(f"http://127.0.0.1:{srv.server_port}/short", "application/json",
                             tries=1),
           "a complete-looking JSON body shorter than its own Content-Length is refused",
           "request failed")
finally:
    srv.shutdown()

print("all checks passed")
PYEOF
python3 checks.py
```

Each guard in the helper was neutralised in turn and the block re-run: **100 mutations across the
100 assertions the module contains** (86 `_need` checks and 14 raising argument or branch guards,
counted from the syntax tree, not sampled), and the block failed for every one. Extracted verbatim
from this file and run cold in a fresh `mktemp -d` on 2026-12-20, it printed 142 `ok` lines and
`all checks passed` and exited 0, in 4 min 1 s — most of that is the retry backoff the stubbed 429
and 5xx cases exist to exercise — having downloaded 264,500 bytes.

## Sources

- Dfam: `https://dfam.org/` — API docs at `https://dfam.org/help/api`, with the OpenAPI
  description served in the release tree under `releases/current/apidocs/`.
- Release 4.0 notes, including the CC0 statement in section 11:
  `https://www.dfam.org/releases/current/relnotes.txt`. Field definitions for the EMBL and HMM
  products: `https://www.dfam.org/releases/current/userman.txt`. Product descriptions:
  `https://www.dfam.org/releases/current/families/README.txt`.
- FamDB, the HDF5 export format: `https://github.com/Dfam-consortium/FamDB/`.
- Papers: *Unifying Repbase and Dfam: a new open foundation for transposable element research*
  (Mobile DNA, 2026, PMID 42343465); *The Dfam community resource of transposable element
  families, sequence models, and genome annotations* (Mobile DNA, 2021, PMID 33436076); *The Dfam
  database of repetitive DNA families* (Nucleic Acids Research, 2016, PMID 26612867); *Dfam: a
  database of repetitive DNA based on profile hidden Markov models* (Nucleic Acids Research,
  2013, PMID 23203985).
