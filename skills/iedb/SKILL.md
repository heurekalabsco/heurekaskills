---
name: iedb
description: Query the Immune Epitope Database for experimentally measured T cell, B cell and MHC epitopes — peptide, HLA restriction, assay and outcome. IEDB records non-reactive results, so a record in it is not an epitope; answers always carry the outcome.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.3.0
tags: [public-data, epitopes, mhc, antibody, tcr]
covers: [epitope, T cell epitope, B cell epitope, MHC, HLA, HLA-A*02:01, MHC class I, MHC class II, MHC binding, MHC ligand elution, peptide, antigen, antibody, immunogenicity, vaccine design, neoantigen, anti-drug antibody, TCR, BCR, ELISPOT, tetramer, negative assay, non-reactive, SARS-CoV-2, influenza, tuberculosis, allergen, autoimmunity, human, mouse]
papers: [PMID:43006132, PMID:39558162]
access: [open]
datasets: [https://query-api.iedb.org/api_metrics, https://query-api.iedb.org/, "https://query-api.iedb.org/tcell_search?structure_id=eq.1116911&select=tcell_id,qualitative_measure,pubmed_id", "https://query-api.iedb.org/epitope_search?linear_sequence=eq.SIINFEKL&select=structure_id,e_modification", "https://query-api.iedb.org/mhc_search?mhc_allele_name=eq.HLA-A%2A02%3A01&select=structure_id&limit=1", https://www.iedb.org/export_data_v3.php]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-20
  against: IEDB query API search tables built 2026-12-14T17.28.59 / OpenAPI schema document read the same day / tcell_full.zip dated 2026-12-15 / Python 3.14.6, standard library only
  executed: 10
  unverified: 0
  uncounted_reason: Seven of the 17 fenced code blocks are fragments rather than standalone programs - four make up iedb_api.py (the request helper, then iedb_rows, then outcome_counts, describe and describe_by, then the allele helpers), one continues the SIINFEKL example from the block above it, one is the two-line call of fetch_export defined in the block above it, and one is the BULK_EXPORT_CAVEAT string. All seven ran as part of the program they belong to. Of the 10 counted programs, seven import iedb_api.py (built from the four fragments, and the Try it block writes a copy that is byte-identical to them) and three stand alone - the CSV pull with its own checker, the export manifest, and fetch_export with its call.
---
# IEDB — Immune Epitope Database

IEDB holds **experimentally measured** adaptive immune recognition: peptides tested in
T cell assays, antibody assays and MHC binding or elution assays, curated from the
published literature and from direct submissions. NIAID-funded, running since 2004.

It answers: *which peptides from this pathogen or this therapeutic protein have been
tested for immune recognition, in which HLA context, by what assay, and what happened?*

The last clause is the whole skill.

## A record in IEDB is not an epitope

IEDB curates **non-reactive results as carefully as reactive ones**, because a peptide
that was tested and did not elicit a response is a finding. The consequence is blunt:
*presence in IEDB tells you a peptide was tested, not that it worked.*

Measured against the live API on 2026-12-20, counting every row in each table:

| table | rows | recorded positive | recorded `Negative` | share negative |
|---|---|---|---|---|
| `tcell_search` | 581,363 | 216,075 | 365,288 | 62.8% |
| `bcell_search` | 1,701,188 | 457,301 | 1,243,887 | 73.1% |
| `mhc_search` | 6,466,509 | 5,862,541 | 603,968 | 9.3% |

In each row the five outcome values were counted separately and sum to the row count
exactly, so the positive column is the four positive grades added up and nothing is
unaccounted for.

Negative is the **largest single outcome class** in both the T cell and the B cell
assay tables. At the epitope level, **829,427 of 2,935,354 epitope records (28.3%)
have a negative assay and no positive assay at all** — derived under *Worked example —
deriving the epitope-level figure* below, from the outcome arrays, not inherited
from anywhere.

So a pipeline that reads "this peptide has an IEDB record" as "this peptide is an
epitope" is wrong for roughly three epitope records in ten, and a T cell answer built
that way is more likely to be describing a failed experiment than a successful one.

**Every function below returns the outcome with the record, and refuses to summarise a
result set without it.** Do not write a wrapper that drops it.

The outcome vocabulary is exactly five values and it is never null. **All eight search
tables carry an outcome column** — read off the API's own schema document on
2026-12-20, not assumed: the three assay tables carry a scalar `qualitative_measure`,
and the other five, `epitope_search` included, carry `qualitative_measures`, an array
aggregating every outcome recorded against the record. No table carries both and none
carries any other `qualitative*` column. Verified the same day in all eight, each in
both directions. Nulls: 0 in every one, plus 0 empty arrays in each of the five array
columns. Closure: the five values counted separately sum to the row count exactly in
`tcell_search`, `bcell_search` and `mhc_search`, and in each of the five array tables
`qualitative_measures=not.cd.{the five}` — every array holding anything outside the
set — returns **0**. (That last filter is doing work rather than always answering zero:
against `{Negative}` alone it returns 2,105,927 of `epitope_search`'s 2,935,354,
matching the count of records carrying a positive.)

```
Positive  Positive-High  Positive-Intermediate  Positive-Low  Negative
```

`Positive-High` / `-Intermediate` / `-Low` are graded positives, not uncertainty.
Group them with `Positive` when you want "any response" **within one assay table**;
never group `Negative` with anything.

That qualifier is load-bearing. The three assay tables measure different things:

- `tcell_search` and `bcell_search` record **functional recognition** — a T cell or an
  antibody responded, or did not.
- `mhc_search` records **MHC binding or ligand elution**. A positive row there says the
  recorded assay came out positive; *which* assay it was sits in `assay_names`, not in
  the outcome. It records nothing about a T cell or an antibody response; whether one
  followed is a separate question, and these rows cannot answer it. The table is
  **mostly presentation**: `assay_names` starting `ligand presentation` matches
  **5,640,071 of 6,466,509 rows (87.2%)**, `qualitative binding` 98,236 (1.5%) and
  neither prefix 728,202 (11.3%) — the three counted separately on 2026-12-20 and
  summing to the table exactly, with no row carrying a null `assay_names`. 5,616,462 of
  those presentation rows carry a positive grade — that is 95.8% of the whole table's
  5,862,541 positives, both counted as *any positive grade*; of them 5,614,839 are the
  bare `Positive`. So an unqualified "positive in `mhc_search`" is, 24 times in 25, a row
  whose **recorded assay category is `ligand presentation`** rather than a binding
  measurement. That is a category and not a detection method: the same prefix covers
  `ligand presentation|cellular MHC/mass spectrometry` and
  `ligand presentation|T cell recognition`, so the prefix establishes what kind of assay
  IEDB recorded, not how the peptide was detected — and neither establishes *a T cell
  responded*. Carry that field with any `mhc_search` count — `describe_by` below prints
  one outcome split per assay type for exactly this reason.

So "any response" pooled across all three tables is not one claim. Report binding and
presentation separately from recognition, and say which table a positive came from.

## The query API

`https://query-api.iedb.org` is PostgREST behind a gateway. Filters are
`column=operator.value`, so `qualitative_measure=eq.Negative`,
`structure_id=in.(58560,114230)`, `mhc_allele_name=is.null`. Array columns take
containment: `source_organism_iri_search=cs.{NCBITaxon:2697049}`. No key, no account.

Eight search tables carry the data:

| table | one row per | rows (2026-12-20) |
|---|---|---|
| `mhc_search` | MHC binding or ligand-elution assay | 6,466,509 |
| `epitope_search` | epitope structure, with its assay outcomes aggregated | 2,935,354 |
| `bcell_search` | antibody assay | 1,701,188 |
| `tcell_search` | T cell assay | 581,363 |
| `tcr_search` | T cell receptor | 202,630 |
| `antigen_search` | source antigen | 107,767 |
| `reference_search` | source publication or submission | 27,273 |
| `bcr_search` | B cell receptor | 5,940 |

The three assay tables together hold **8,749,060** assay rows.

The four receptor, antigen and reference tables carry `qualitative_measures` as well,
aggregated the same way `epitope_search` does. So "a TCR in IEDB" or "an antigen in
IEDB" is no more an established recognition than an epitope record is, and the same
rule applies: counted on 2026-12-20, 18,719 of `antigen_search`'s 107,767 antigens
(17.4%) have a negative assay and no positive one, as do 690 of 202,630 TCRs, 130 of
27,273 references and 0 of 5,940 BCRs.

Those are not inherited figures. `https://query-api.iedb.org/api_metrics` is IEDB's own
declared row count per table, and an independent `Prefer: count=exact` query against
each of the eight returned the same number to the row. The same endpoint carries
`creation_date` — the search tables were last rebuilt **2026-12-14T17:28:59**, so these
counts move when IEDB rebuilds.

Read `api_metrics` with a limit of at least 8 and check its `Content-Range`. It has
eight rows; a `limit=5` page of it looks exactly like a five-table database, which is
the mistake this page's own first draft made.

### Bounding the query, and telling a page from the whole set

An unbounded `mhc_search` is 6.5 million rows. Always pass `limit`, and always read
`Content-Range` — **both halves of it**. The total after the slash distinguishes *this
is all of it* from *this is the first slice*. The positions before the slash say
*which* rows these are, and nothing else can tell one page from another.

These are the exact behaviours, all observed on 2026-12-20:

| request | status | `Content-Range` | body |
|---|---|---|---|
| page is the whole result | `200` | `0-2/3` | rows |
| page is a proper subset | `206` | `0-0/258439` | rows |
| last partial page | `206` | `581360-581362/581363` | 3 rows |
| genuine no match, with count | `200` | `*/0` | `[]` |
| genuine no match, no count | `200` | `*/*` | `[]` |
| `limit=0` | `206` | `*/581363` | `[]` |
| `limit=15000` | `206` | `0-9999/581363` | **10,000 rows** |
| `offset` past the end | `416` | `*/581363` | — |
| malformed `limit`, e.g. `limit=abc` | `200` | `0-496/497` | **everything the filter matches** |

Five of those rows are traps:

- **`206` is a normal, successful answer here.** Asking for `Prefer: count=exact` on a
  partial page returns `206 Partial Content`. A guard written as `if status != 200:
  fail` rejects every counted page in the API. Accept `200` and `206`.
- **`limit=0` returns `[]` next to a declared total of 581,363.** The body is empty and
  the answer is not. Refuse a non-positive limit before sending the request.
- **The server caps one page at 10,000 rows.** `limit=15000` came back `206` with
  `Content-Range: 0-9999/581363` and exactly 10,000 rows. That is a *complete, valid,
  short* page, not a truncated one, and a client that compares the row count against
  `limit` raises on a perfectly good answer. Compare the body against the **positions
  the server returned**, and page on from `last + 1`. Never ask for more than 10,000 in
  one request: the extra has to be paged for anyway.
- **A malformed `limit` is silently dropped, not rejected.** `limit=abc` answered `200`
  and began streaming all 43.5 MB of an unfiltered `tcell_search`. There is no error to
  catch, and no header anomaly either: the response is internally consistent — on a
  narrow filter it came back `200` with `Content-Range: 0-496/497` and all 497 rows.
  The bound simply stopped existing, and nothing downstream can tell. This is the one
  failure that *must* be caught before the request leaves, which is why the function
  below type-checks `limit` rather than trusting the server to reject it.
- **`offset` without `order` is refused**, by the gateway rather than by PostgREST:
  `400` with a different body shape, `{"message": "Unsupported request", "details":
  "Query string appears to include an offset parameter without an order parameter. …
  The query was not sent to the API."}`. Page with an explicit `order`.

`Prefer: count=planned` and `count=estimated` are cheaper (0.4 s against 0.9 s on
`mhc_search`) and they are **planner estimates** — both returned 6,463,469 where the
exact count was 6,466,509, off by 3,040. Never use them as a completeness check.

### Fetching, with failure distinguished from emptiness

PostgREST returns `[]` for a legitimate no-match, so empty is a real answer and has to
stay distinguishable from every way the request can fail. Write this to `iedb_api.py`:

```python
"""Guarded access to the IEDB query API. Empty is an answer; failure is not."""
import http.client
import json
import re
import urllib.error
import urllib.parse
import urllib.request

API_SCHEME = "https"
API_HOST = "query-api.iedb.org"
API = f"{API_SCHEME}://{API_HOST}"

# The gateway caps one page at 10,000 rows whatever `limit` asks for: a request
# for 15,000 comes back `Content-Range: 0-9999/581363`. A capped page is a
# complete, valid answer that stops early, so it must never read as truncation.
PAGE_CAP = 10000

OUTCOMES = ("Positive", "Positive-High", "Positive-Intermediate",
            "Positive-Low", "Negative")
POSITIVE = OUTCOMES[:4]

# The column that is unique per row in each search table. Paging needs a total
# order: ties under a non-unique order can swap between page requests, which
# duplicates some rows and drops others while the row count still adds up.
ROW_KEY = {"tcell_search": "tcell_id", "bcell_search": "bcell_id",
           "mhc_search": "elution_id", "epitope_search": "structure_id",
           "tcr_search": "receptor_group_id", "bcr_search": "receptor_group_id",
           "antigen_search": "parent_source_antigen_id",
           "reference_search": "reference_id",
           "api_metrics": "search_table_name"}

CONTENT_RANGE_RE = re.compile(r"^(?:(\d+)-(\d+)|\*)/(\d+|\*)$")


class IedbError(RuntimeError):
    """The instrument failed. Never raised for a legitimately empty result."""


def content_range_parts(content_range):
    """(first, last, total) from a Content-Range, each None where withheld.

    `0-496/497` is rows 0..496 of 497. `*/0` and `*/581363` carry no positions.
    The positions are the half of the header that says *which* rows arrived;
    reading only the total cannot tell `0-0/2` twice from two distinct rows.
    """
    match = CONTENT_RANGE_RE.match((content_range or "").strip())
    if match is None:
        return None, None, None
    first, last, total = match.groups()
    return (None if first is None else int(first),
            None if last is None else int(last),
            None if total == "*" else int(total))


def iedb_page(table, filters=None, select=None, limit=100, offset=0,
              order=None, timeout=90):
    """One bounded page, plus the server's own total for the whole filter.

    Returns (rows, total). `total` counts rows matching the filter, not rows
    returned; the server may serve fewer than `limit` because of PAGE_CAP, and
    the returned Content-Range positions say which rows these are. ([], 0) is
    the one legitimate empty answer; everything else raises.
    """
    if type(limit) is not int or limit < 1:
        raise IedbError(
            f"limit must be an int >= 1, got {limit!r}. A malformed limit is "
            "silently dropped and streams the whole table; limit=0 returns [] "
            "beside a nonzero total.")
    if limit > PAGE_CAP:
        raise IedbError(
            f"limit={limit} is above the server's {PAGE_CAP}-row page cap, so "
            "the page would come back short and the extra rows would have to "
            "be paged for anyway. Ask for at most "
            f"{PAGE_CAP}, or use iedb_rows to page.")
    if type(offset) is not int or offset < 0:
        raise IedbError(f"offset must be an int >= 0, got {offset!r}")
    if offset and not order:
        raise IedbError(
            "offset without order is refused by the IEDB gateway with HTTP 400. "
            "Pass a unique order, e.g. order=ROW_KEY['tcell_search'].")

    query = dict(filters or {})
    if select:
        query["select"] = select
    query["limit"] = limit
    if offset:
        query["offset"] = offset
    if order:
        query["order"] = order
    url = f"{API}/{table}?" + urllib.parse.urlencode(query)
    request = urllib.request.Request(
        url, headers={"Accept": "application/json", "Prefer": "count=exact"})

    try:
        with OPENER.open(request, timeout=timeout) as response:
            status = response.status
            arrived = response.url
            content_type = response.headers.get("Content-Type", "")
            content_range = response.headers.get("Content-Range")
            body = response.read()
    except urllib.error.HTTPError as err:
        try:
            detail = err.read()[:400].decode("utf-8", "replace")
        except (http.client.HTTPException, OSError) as read_err:
            # A 503 whose error body is itself truncated. The status is the
            # finding; losing the body must not change the exception type.
            detail = f"<error body unreadable: {read_err!r}>"
        raise IedbError(
            f"{table}: HTTP {err.code}. The query did not run, so the answer is "
            f"unknown, not empty. Server said: {detail}") from err
    except urllib.error.URLError as err:
        raise IedbError(
            f"{table}: could not reach {API} ({err.reason}). Answer unknown, "
            "not empty.") from err
    except TimeoutError as err:
        raise IedbError(
            f"{table}: timed out after {timeout}s. Answer unknown, not empty."
        ) from err
    except http.client.IncompleteRead as err:
        raise IedbError(
            f"{table}: the connection ended after {len(err.partial)} bytes with "
            f"{err.expected} still expected — truncated, not empty.") from err
    except (http.client.HTTPException, OSError) as err:
        raise IedbError(
            f"{table}: the transfer failed ({type(err).__name__}: {err}). "
            "Answer unknown, not empty.") from err

    if status not in (200, 206):
        raise IedbError(f"{table}: unexpected HTTP {status} from {arrived}")
    # Not merely the host: the path and the query too. A chain that leaves IEDB
    # and comes back to a *different* IEDB query ends on the right host with the
    # wrong answer, and `[]` from someone else's query is not your empty result.
    _assert_arrived_at(table, url, arrived)
    # The media type itself, parameters stripped: the live header is
    # `application/json; charset=utf-8`, and `startswith` would also accept
    # `application/jsonx`, which is a different type.
    if content_type.split(";")[0].strip().lower() != "application/json":
        raise IedbError(
            f"{table}: served {content_type!r}, not JSON — an error page is not "
            f"an empty result. First bytes: {body[:120]!r}")
    if content_range is None:
        raise IedbError(
            f"{table}: no Content-Range header, so a page cannot be told from "
            "the whole set")

    try:
        rows = json.loads(body)
    except json.JSONDecodeError as err:
        raise IedbError(
            f"{table}: body is not valid JSON ({err}) — truncated or an error "
            f"page, not an empty result. {len(body)} bytes received.") from err
    if not isinstance(rows, list):
        raise IedbError(
            f"{table}: expected a JSON array, got {type(rows).__name__}: "
            f"{str(rows)[:300]}")

    first, last, total = content_range_parts(content_range)
    if total is None:
        raise IedbError(
            f"{table}: asked for count=exact and got Content-Range "
            f"{content_range!r} with no total. Without it a short page is "
            "indistinguishable from the whole set.")

    # What the server says it served, from the positions — not from len(rows),
    # which is what a truncated body would have us believe. The positions are
    # checked against each other and against the total first: `2-1/2` ends
    # before it starts and otherwise computes a served count of 0, and `0-1/1`
    # claims two rows of a one-row result.
    if first is not None:
        if last < first:
            raise IedbError(f"{table}: Content-Range {content_range!r} ends "
                            "before it starts")
        if last >= total:
            raise IedbError(
                f"{table}: Content-Range {content_range!r} puts the last row at "
                f"position {last} in a result of {total} rows. The positions and "
                "the total contradict each other, so neither can be trusted.")
        if first != offset:
            raise IedbError(
                f"{table}: asked for rows from offset {offset} and the server "
                f"answered {content_range!r}. The window moved, so paging on "
                "from here would duplicate or skip rows.")
    elif total > offset:
        raise IedbError(
            f"{table}: Content-Range {content_range!r} withholds the positions "
            f"while declaring {total} matching rows, so none arrived and "
            f"{total - offset} are outstanding at offset {offset}. That is the "
            "limit=0 answer, not an empty result.")
    served = 0 if first is None else last - first + 1
    if len(rows) != served:
        raise IedbError(
            f"{table}: {len(rows)} rows in the body against {served} declared "
            f"by Content-Range {content_range!r}. A body that ends on a "
            "complete row is still truncated.")

    asked = max(min(limit, total - offset), 0)
    if served > asked:
        raise IedbError(
            f"{table}: served {served} rows for limit={limit} at offset="
            f"{offset} with a declared total of {total} — more than was asked "
            "for, so the bound was not applied.")
    # An empty page beside outstanding rows is a failure, not an empty result,
    # and it is refused above: served can only be 0 when the positions are
    # withheld, which the `elif` already rejects whenever rows are outstanding.
    # A `served < asked` page with rows in it is the page cap — a valid short
    # answer, and the caller pages on from offset + served.
    return rows, total


def _assert_arrived_at(table, sent, arrived):
    """Refuse a response that answers a different question from the one asked."""
    want = urllib.parse.urlsplit(sent)
    got = urllib.parse.urlsplit(arrived)
    # The scheme as well as the host. A same-host hop from https to http is
    # still a different channel, and the answer arrives unprotected.
    if (got.scheme, got.netloc) != (API_SCHEME, API_HOST):
        raise IedbError(f"{table}: redirected off {API_SCHEME}://{API_HOST}, "
                        f"arrived at {arrived}")
    if got.path != want.path:
        raise IedbError(
            f"{table}: asked {want.path} and arrived at {got.path} — the "
            "server answered a different table.")
    # keep_blank_values, or an added `&qualitative_measure=` drops out of both
    # sides of the comparison and an extra filter arrives unnoticed.
    if (urllib.parse.parse_qs(got.query, keep_blank_values=True)
            != urllib.parse.parse_qs(want.query, keep_blank_values=True)):
        raise IedbError(
            f"{table}: the query changed in transit. Sent {want.query!r}, "
            f"arrived at {got.query!r} — these rows answer a different filter.")


class _RefuseOffHostRedirects(urllib.request.HTTPRedirectHandler):
    """Check every hop, not just where the chain stops.

    urllib reports only the final URL, so a chain that steps off IEDB and back
    on again looks identical to no redirect at all at the end of it.
    """

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        hop = urllib.parse.urlsplit(newurl)
        if (hop.scheme, hop.netloc) != (API_SCHEME, API_HOST):
            raise IedbError(
                f"redirect hop left {API_SCHEME}://{API_HOST}: "
                f"{req.full_url} -> {newurl}. Answer unknown, not empty.")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


OPENER = urllib.request.build_opener(_RefuseOffHostRedirects)
```

Every branch reports *unknown*, never *none*. Four of them are worth naming:

- **The truncation floor** is the body checked against the positions the server
  returned, not against `limit`. A response cut short mid-stream usually still parses
  and still ends on a complete row; only `len(rows)` against `last - first + 1` catches
  it, and the same comparison lets a 10,000-row cap through as the valid short page it
  is.
- **The positions are read against each other and against the total** before anything
  is counted. `2-1/2` ends before it starts and otherwise computes a served count of
  zero; `0-1/1` declares two rows of a one-row result; and `*` positions beside a
  nonzero total mean no rows arrived while rows are outstanding, which is the `limit=0`
  answer rather than an empty one.
- **The arrival check is on the scheme, the host, the path and the query.** A chain that
  leaves IEDB and comes back to a *different* IEDB query ends on the right host with
  the wrong answer, and someone else's `[]` is not your empty result. A same-host hop
  from `https` to `http` ends on the right host too, over a channel nobody asked for.
  The query is compared with blank values kept, or an added `&qualitative_measure=`
  drops out of both sides of the comparison and an extra filter arrives unnoticed.
  Every hop is checked as it happens, because urllib reports only where the chain
  stopped.
- **A truncated transfer raises `IedbError`, not a bare `IncompleteRead`.** A body that
  ends early after valid `[]` bytes, and a `503` whose own error body is cut off, are
  both real failures; if they escape as `http.client` exceptions, a caller's
  `except IedbError` misses them and the failure surfaces somewhere that reads it as
  absence.

The `HTTPError` branch was exercised against a live `404` (an unknown table) and a live
`400` (a malformed filter). **Throttling was never encountered**: across several
hundred requests on 2026-12-20 — the `Try it` block makes 176 of them, counted by
instrumenting the opener, and was run three times, beside the worked examples and a
full export download — none was refused for rate. That is a statement about
the requests made here, not about IEDB's policy — no published rate limit was found and
none is claimed either way, so whether a throttled request arrives as `429` with a
`Retry-After`, as a `503`, or as a dropped connection is **untested**. All three land in
a branch that raises, which is the safe direction, but do not assume a back-off
behaviour that nobody here observed.

### Paging a bounded result set

This and the two blocks after it are appended to the same `iedb_api.py`.

```python
def iedb_rows(table, filters=None, select=None, order=None, page=1000,
              cap=20000, timeout=90):
    """Every row matching the filter, refusing to start if there are too many.

    Pages on a unique order, then checks the result against the declared total
    twice: the number of rows, and the number of *distinct* ordering-key values.
    A non-unique order can hand back one row twice in place of one it dropped,
    and the row count alone cannot see that.

    What those two checks establish: the rows collected are as many as the
    server declared and no key among them repeats. What they do NOT establish
    is a snapshot. If the table is rebuilt between pages so that the total
    stays put — one row added and one removed — paging across the two versions
    returns distinct keys adding up to the declared total, and this function
    accepts it. Treat the result as "every row the server showed while this
    was running", not "the table as it stood at one instant". When the
    distinction matters, read api_metrics.creation_date before and after and
    refuse the result if it moved.
    """
    key = ROW_KEY.get(table) if order is None else order.split(".", 1)[0].strip()
    if key is None:
        raise IedbError(
            f"no unique row key is known for {table!r}. Pass order= naming a "
            "column that is unique in it; paging on a non-unique order can "
            "duplicate and omit rows at once.")
    order = order or key
    if select is not None and key not in [f.strip() for f in select.split(",")]:
        raise IedbError(
            f"select must include the ordering key {key!r}, or the paged result "
            "cannot be checked for duplicates and omissions.")
    page = min(page, PAGE_CAP)

    rows, total = iedb_page(table, filters, select, limit=min(page, cap),
                            order=order, timeout=timeout)
    if total > cap:
        raise IedbError(
            f"{table}: the filter matches {total} rows, above the cap of {cap}. "
            "Narrow it, or raise cap deliberately — IEDB holds millions of assays.")
    while len(rows) < total:
        more, again = iedb_page(table, filters, select,
                                limit=min(page, total - len(rows)),
                                offset=len(rows), order=order, timeout=timeout)
        if again != total:
            raise IedbError(
                f"{table}: total moved from {total} to {again} between pages — "
                "the search tables were rebuilt under the query. Restart it.")
        rows.extend(more)
    if len(rows) != total:
        raise IedbError(
            f"{table}: collected {len(rows)} rows against a declared {total}")
    distinct = len({row[key] for row in rows})
    if distinct != total:
        raise IedbError(
            f"{table}: {total} rows declared and {len(rows)} collected, but "
            f"only {distinct} distinct {key} values. order={order!r} is not a "
            "total order here, so a page boundary returned a row twice and "
            "dropped the rows it stood in for.")
    return rows
```

Three things make this safe to loop:

- **It terminates on the declared total**, not on an empty page, so it never walks off
  the end into the `416`.
- **It orders by a column that is unique in the table.** The old default,
  `structure_id`, is not unique in any assay table: one structure carries many assays,
  tied rows may come back in a different order on the next request, and a page boundary
  then returns one row twice while dropping the one it stood in for. The row count
  still adds up. `ROW_KEY` names the unique column per table; each of the eight was
  checked for duplicates over a 2,000-to-3,000-row sample on 2026-12-20, which is a
  sample and not a proof, which is why the next point exists.
- **It checks distinct keys, not just the count.** If `order` turns out not to be a
  total order after all — on one of these tables or on one IEDB adds — the duplicate
  shows up as fewer distinct key values than rows, which is the only signal that
  survives a swap-for-a-swap.

**What the two checks do not establish is a snapshot**, and the function's own
docstring says so. A rebuild between pages that leaves the total where it was — one
row in, one row out — produces pages whose keys are all distinct and whose count
matches, and this code accepts them: paging `[1,3]` and then `[2,4]` returns `[1,4]`
and calls it complete. The result is *every row the server showed while the loop ran*,
which is the honest description of any multi-request read of a live table. The
available stronger test is `api_metrics.creation_date`: read it before and after the
loop and refuse the result if it moved. Nor do the sampled `ROW_KEY` checks establish
whole-table uniqueness — that is what the per-call distinct-key count is for.

## Reading the assay outcome

```python
def outcome_counts(rows, field="qualitative_measure"):
    """Count rows by assay outcome, refusing anything outside IEDB's vocabulary."""
    counts = dict.fromkeys(OUTCOMES, 0)
    for row in rows:
        value = row[field]      # indexed, not .get() — a key miss is a schema
                                # change and must not read as a null outcome
        if value not in counts:
            raise IedbError(
                f"assay outcome {value!r} is outside IEDB's five-value "
                "vocabulary — the schema has changed, do not summarise this")
        counts[value] += 1
    return counts


def describe(counts, what="assays"):
    """One line that cannot be read as 'these are all epitopes'.

    The counts are *recorded assay outcomes*, which is the only thing any of
    these tables holds. "N positive" on a set of mhc_search rows is not N
    epitopes and not N immune responses; it is N assays whose recorded result
    was positive, and describe_by names which assays they were.
    """
    positive = sum(counts[k] for k in POSITIVE)
    total = positive + counts["Negative"]
    grades = ", ".join(f"{k}={counts[k]}" for k in POSITIVE if counts[k]) or "none"
    return (f"{total} {what}: {positive} recorded positive ({grades}), "
            f"{counts['Negative']} recorded negative")


def describe_by(rows, field, what="assays", split_on=None):
    """One describe() line per distinct value of `field`, for the assay type.

    `mhc_search` mixes MHC binding with ligand elution and presentation, and
    the outcome column cannot tell them apart: a positive is a positive
    *binding* measurement or a positive *presentation* assay, which are
    different claims. The assay type is in `assay_names`, so carrying that
    field into the output is what makes a positive readable. `split_on="|"`
    keeps only IEDB's first segment, the measurement type, where the full
    string is too fine-grained.
    """
    groups = {}
    for row in rows:
        value = row[field]
        if split_on and isinstance(value, str):
            value = value.split(split_on, 1)[0]
        groups.setdefault(value, []).append(row)
    return [f"{value}: {describe(outcome_counts(group), what)}"
            for value, group in sorted(groups.items(),
                                       key=lambda item: str(item[0]))]
```

`row[field]` rather than `row.get(field)` is deliberate. A renamed column would make
`.get` return `None`, `None` is not in the vocabulary, and the honest failure is an
exception — but a `.get(field) or "Negative"` anywhere in this path would invent
results. Two columns in these tables are genuinely nullable and look falsy:
`mhc_allele_name` is null on **138,207 of 581,363** T cell rows and
`mhc_allele_resolution` on **147,057**. The outcome never is.

## HLA nomenclature is exact, and a typo answers zero

IEDB stores WHO allele names verbatim, with the asterisk and the colon. Mis-punctuate
one and the API answers `HTTP 200` with `[]` and a declared total of `0` — the same
response as a genuine absence. Counted in `mhc_search` on 2026-12-20:

| filter value | rows |
|---|---|
| `HLA-A*02:01` | 258,439 |
| `HLA-A*0201` | 0 |
| `HLA-A02:01` | 0 |
| `hla-a*02:01` | 0 |
| `HLA-A*02:01:01` | 0 |

Matching is case-sensitive and field-exact. For *this* allele IEDB holds the two-field
form and the three-field form matches nothing — that is what was measured, on one
allele, and it is not a general claim about how many fields IEDB stores. So a zero-row
answer under an allele filter is only reportable once you have established that the
allele string is IEDB's own spelling, independently of your other filters:

```python
ALLELE_NAME_RE = re.compile(
    r"^(?P<locus>[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+?)\*?"
    r"(?P<family>\d{2,3}):?(?P<protein>\d{2,3})(?::\d{2,3})*[A-Z]?$")


def allele_like_pattern(name):
    """A PostgREST `ilike` pattern matching IEDB's spelling of this allele.

    PostgREST reads `*` as `%` and `_` as a single character, so the literal
    asterisk in an allele name can only be matched by an underscore. Returns
    None for anything that is not a two-field-or-longer allele name. The
    pattern keeps only the first two fields, so it finds names at a *lower*
    resolution than the one asked for — a suggestion, not an equivalence.
    """
    parts = ALLELE_NAME_RE.match(name.strip())
    if parts is None:
        return None
    return f"{parts['locus']}_{parts['family']}:{parts['protein']}"


def check_allele(name, table="tcell_search", timeout=90):
    """Confirm an allele string exists in IEDB before a zero can mean anything.

    Returns the row count for the allele alone, ignoring every other filter.
    Raises, with the nearest two-field names IEDB does hold, when it is absent.
    """
    _rows, total = iedb_page(table, {"mhc_allele_name": f"eq.{name}"},
                             select="structure_id", limit=1, timeout=timeout)
    if total > 0:
        return total
    pattern = allele_like_pattern(name)
    suggestions = []
    if pattern:
        hits, _n = iedb_page(table, {"mhc_allele_name": f"ilike.{pattern}"},
                             select="mhc_allele_name", limit=5, timeout=timeout)
        suggestions = sorted({row["mhc_allele_name"] for row in hits})
    raise IedbError(
        f"allele {name!r} has no rows in {table} at all, so a zero-row result "
        "under it says nothing about epitopes. "
        + (f"IEDB holds {suggestions} at two-field resolution — check whether "
           "that is the same molecule before substituting it."
           if suggestions else
           "No near spelling found either — check it against IEDB's own "
           "allele vocabulary before reporting an absence."))
```

`ilike` rather than `like` because the mis-spelling is often a case error:
`hla-a*02:01` becomes the pattern `hla-a_02:01`, which `like` misses and `ilike`
resolves to `HLA-A*02:01`. Measured 2026-12-20 — `HLA-A*0201`, `HLA-A02:01`,
`hla-a*02:01` and `HLA-A*02:01:01` all resolve to `HLA-A*02:01`, and
`HLA-DRB1*1501` to `HLA-DRB1*15:01`.

The suggestion is a **lower-resolution name, not a correction.** `allele_like_pattern`
keeps the first two fields and drops the rest, so a three- or four-field name comes
back as the two-field molecule and any resolution or expression suffix is gone with it.
`HLA-A*01:04:01:01N` is a named null allele — it is not expressed — and this helper
reduces it to the pattern `HLA-A_01:04`. Treat what it returns as "here is what IEDB
holds at two fields", and decide yourself whether that is the same molecule.

Two more properties of the allele fields:

- **`mhc_allele_name` and `mhc_restriction` are different vocabularies.** In
  `tcell_search`, `mhc_restriction=eq.HLA class I` matches 26,585 rows and
  `HLA class II` matches 134,634, while `mhc_allele_name=eq.human` matches exactly
  161,219 — and they are the same rows, not merely the same number of them. Equal
  cardinalities would not show that, so both symmetric differences were counted on
  2026-12-20: `mhc_allele_name=eq.human` with the restriction outside those two labels
  is **0** rows, and `HLA class I`-or-`II` with an allele name that is not `human`
  (null included, which `neq` would silently skip) is **0** rows, against an
  intersection of 161,219. `mhc_allele_name=eq.HLA class I` matches nothing.
- **Class II DQ and DP restrictions are stored as the paired molecule.**
  `HLA-DQA1*03:01/DQB1*03:02` matches 1,113 T cell assays; either chain alone matches
  nothing. `HLA-DRB1*15:01` is single-chain and matches 4,204.

### Most T cell rows name no specific allele

This is the one easiest to get wrong, and the honest figure is larger than it looks.
Counted on `tcell_search` on 2026-12-20, three disjoint categories carry **no
allele-level restriction**:

| `mhc_allele_name` | rows | of which negative | what it means |
|---|---|---|---|
| null | 138,207 | 111,701 | the restriction was not recorded at all |
| `human` | 161,219 | 119,163 | the restricting molecule is human and nothing narrower is recorded — the ontology label behind `mhc_restriction` = `HLA class I` or `HLA class II` |
| matches `*class*`, e.g. `H2-d class II`, `ELA-A1 class I` | 46,654 | 29,431 | resolved to a haplotype and a class, not to an allele |

Their union, counted in one query as
`or=(mhc_allele_name.is.null,mhc_allele_name.eq.human,mhc_allele_name.like.*class*)`,
is **346,080 of 581,363 — 59.5%**, of which **260,295 are `Negative`** and 85,785
positive (`Positive` 72,869, `Positive-High` 2,008, `Positive-Intermediate` 3,758,
`Positive-Low` 7,150). The three counts sum to the union exactly, so they do not
overlap, and each category's own five outcome counts sum to its row count — which is
how the splits above were obtained rather than a row count on its own.

**No specific allele is the majority of the table.** Filtering on a named allele
therefore discards more rows than it keeps, and an allele-filtered count is a floor,
not a census. (A separate 25.3% — 147,057 rows — is the share where
`mhc_allele_resolution` is null; that is a different column and a smaller set, and it
is not the share without an allele name.)

## Worked example — deriving the epitope-level figure

`epitope_search` carries `qualitative_measures` as an **array** — every outcome ever
recorded against that structure, in any context and **pooled across all three assay
tables**, so a `Positive` in it can be a binding measurement with no recognition assay
behind it (see structure 40066 below). A structure tested positive under one allele and
negative under another appears in *both* membership counts, so the counts below overlap
and must not be added up:

```python
from iedb_api import OUTCOMES, POSITIVE, iedb_page

ANY_POSITIVE = "{" + ",".join(POSITIVE) + "}"
ALL_OUTCOMES = "{" + ",".join(OUTCOMES) + "}"


def count(filters):
    _rows, total = iedb_page("epitope_search", filters,
                             select="structure_id", limit=1)
    return total


records = count({})
no_array = count({"qualitative_measures": "is.null"})
empty_array = count({"qualitative_measures": "eq.{}"})
outside = count({"qualitative_measures": f"not.cd.{ALL_OUTCOMES}"})

# The premise first, then the arithmetic that rests on it. Printing the
# intersection before this check prints a number derived from an assumption
# that has not been tested yet — with a null array among the records it printed
# `-2 are in both counts (mixed)` and only then refused.
if no_array or empty_array:
    raise SystemExit(
        f"{no_array + empty_array} records carry no recorded outcome, so "
        "'no positive assay' is not the same set as 'a negative assay and no "
        "positive one', and the two membership counts no longer cover the "
        "table. Count them apart before calling anything negative-only.")
if outside:
    raise SystemExit(
        f"{outside} records carry an outcome value outside IEDB's five, so the "
        "positive/negative split is not a partition of this table and neither "
        "count below means what it reads.")

with_negative = count({"qualitative_measures": "cs.{Negative}"})
with_positive = count({"qualitative_measures": f"ov.{ANY_POSITIVE}"})
negative_only = count({
    "and": f"(qualitative_measures.cs.{{Negative}},"
           f"qualitative_measures.not.ov.{ANY_POSITIVE})"})
no_positive = count({"qualitative_measures": f"not.ov.{ANY_POSITIVE}"})

print(f"{records} epitope records, every one of them carrying a nonempty "
      f"outcome array drawn only from IEDB's five values")
print(f"  {with_negative} have at least one Negative assay")
print(f"  {with_positive} have at least one positive assay")
print(f"  {with_negative + with_positive - records} are in both counts (mixed)")

# The negative-only figure is the one this page quotes, and it rests on a
# second premise: that the two ways of asking for it agree. Checked before it
# is printed, for the same reason as the coverage check above.
if negative_only != no_positive:
    raise SystemExit(f"negative-only {negative_only} against no-positive "
                     f"{no_positive}; the array filters disagree")
print(f"  {negative_only} have a Negative assay and no positive assay")
print(f"{negative_only} of {records} ({negative_only / records:.1%}) have been "
      "tested and never recorded a positive assay")
```

On 2026-12-20: 2,935,354 records, 1,014,377 with a negative assay, 2,105,927 with a
positive one, **184,950 in both**, and **829,427 with a negative assay and no positive
assay**. `cs.` is array containment and `ov.` is array overlap; `not.ov.{the four
positive values}` is the only way to ask "nothing positive was ever recorded here",
and it is equal to the negative-only count only because no record has an absent or
empty array.

The 184,950 is `with_negative + with_positive − records`, which is the size of the
intersection **only if the two memberships cover the table between them**. Three
things have to hold for that, and all three are checked before anything is printed:
no record has a null array (0), none has an empty array (0), and none carries a value
outside the five (`not.cd.{the five}` returns 0, while the same filter against
`{Negative}` alone returns 2,105,927, so it is a live test and not a constant). A
sixth outcome value would break the coverage, and nonempty arrays alone would not
have caught it.

## Worked example — every T cell assay for one peptide

`SIINFEKL` is the canonical model epitope. Asking for it exposes two traps at once.

```python
from iedb_api import describe, describe_by, iedb_rows, outcome_counts

structures = iedb_rows(
    "epitope_search", {"linear_sequence": "eq.SIINFEKL"},
    select="structure_id,structure_descriptions,e_modification,qualitative_measures",
    order="structure_id")
print(f"{len(structures)} epitope structures carry the sequence SIINFEKL, each "
      "printed with every outcome ever recorded against it")
for row in structures:
    print(row["structure_id"], row["structure_descriptions"],
          "mod:", row["e_modification"], row["qualitative_measures"])
```

`iedb_rows`, not `iedb_page`, because what comes next picks one structure out of the
set and that choice is only sound over the **whole** set. A single page that returns
fewer rows than the declared total would make the uniqueness check below pass on a
prefix — the check would be about this page rather than about the peptide.

The sequence resolves to **three** structures, not one: the bare peptide and two
chemically modified forms. `structures[0]` is not reliably the one you meant — select
on `e_modification is None`:

```python
bare = [r for r in structures if r["e_modification"] is None]
if len(bare) != 1:
    raise SystemExit(f"expected one unmodified structure, got {len(bare)}")
structure_id = bare[0]["structure_id"]

assays = iedb_rows("tcell_search", {"structure_id": f"eq.{structure_id}"},
                   select="tcell_id,qualitative_measure,mhc_allele_name,"
                          "assay_names,host_organism_name,pubmed_id",
                   order="tcell_id")
print(describe(outcome_counts(assays), "T cell assays"))
for row in assays:
    if row["qualitative_measure"] == "Negative":
        print("NEGATIVE", row["tcell_id"], row["mhc_allele_name"],
              row["assay_names"], row["host_organism_name"], "PMID", row["pubmed_id"])

# The other two tables, pulled as rows rather than counted: a bare "112
# mhc_search rows" is the summary this page exists to prevent, and in
# mhc_search even the split needs the assay type beside it, because a positive
# there is either binding or presentation and the outcome cannot say which.
for table, row_key in (("bcell_search", "bcell_id"), ("mhc_search", "elution_id")):
    other = iedb_rows(table, {"structure_id": f"eq.{structure_id}"},
                      select=f"{row_key},qualitative_measure,assay_names",
                      order=row_key)
    print(f"outside that count, {describe(outcome_counts(other), table + ' rows')}")
    for line in describe_by(other, "assay_names", "rows", split_on="|"):
        print("   ", line)
```

On 2026-12-20 that printed 497 T cell assays — 449 `Positive`, 8 `Positive-High`,
1 `Positive-Intermediate`, 24 `Positive-Low` and **15 `Negative`**, including an
`IFNg release|ELISPOT` in HPV-16 E7 transgenic mice (PMID 19180468) and a
`cytotoxicity|51 chromium` in C57BL/6 (PMID 7483809). The best-characterised epitope in
immunology has fifteen published non-responses, and the context is what separates them.

The last loop is the scope, printed with its outcomes rather than as a bare count: the
same structure also carries **24 `bcell_search` rows, all 24 `Positive`**, and **112
`mhc_search` rows, 97 positive (80 `Positive`, 11 `Positive-High`, 4
`Positive-Intermediate`, 2 `Positive-Low`) and 15 `Negative`** — none of them in the
497. The `mhc_search` rows split further by assay type, which is why they are printed
that way: 11 measurement types, of which ten and 107 of the rows are binding or
structure (`qualitative binding` 60, `dissociation constant KD (~IC50)` 15, `3D
structure` 13, `50% dissociation temperature` 7, `half life` 3, `half maximal
inhibitory concentration (IC50)` 3, `dissociation constant KD` 2, `half maximal
effective concentration (EC50)` 2, `on rate` 1, `off rate` 1) and **5 rows are
presentation** — 3 `ligand presentation|T cell recognition` and 2 `ligand
presentation|cellular MHC/mass spectrometry`. All 15 of the negatives in that table are
binding measurements: 9 `qualitative binding` and 6 `dissociation constant KD (~IC50)`.
That mix runs the opposite way to the table as a whole, which is 87% presentation — one
more reason to print the assay type rather than infer it from the table name. "Every
assay for SIINFEKL" is three queries, not one, and the three are not the same kind of
claim — see the binding-against-recognition split above.

Six of the 497 T cell rows carry `mhc_allele_name: None`. That is *restriction not
recorded*, not *unrestricted*.

### A peptide that is in IEDB and is not an epitope

```python
from iedb_api import iedb_rows, outcome_counts, describe

assays = iedb_rows("tcell_search", {"structure_id": "eq.1116911"},
                   select="tcell_id,qualitative_measure,mhc_class,assay_names,"
                          "host_organism_name,source_organism_name,pubmed_id",
                   order="tcell_id")
print(describe(outcome_counts(assays), "T cell assays"))
for row in assays:
    print(row["qualitative_measure"], row["assay_names"], row["mhc_class"],
          row["host_organism_name"], "PMID", row["pubmed_id"])
```

`SKRDAKNNAAKLAVDKLLGY`, from vaccinia virus strain WR, has two IEDB T cell assays —
both `Negative`, both `IFNg release|ELISPOT` in human subjects, both PMID 32747299 —
and zero antibody and zero MHC assays. It is in the database, and what the database
records for it is two non-responses. Any answer that lists it as "an IEDB epitope" has
inverted the evidence it is standing on.

**What that supports, exactly.** The recorded assays for this structure were negative:
two ELISPOT assays, in human subjects, from one study. It does **not** establish that
the peptide cannot be recognised. A different host, a different HLA background, a
different assay readout, a different stimulation protocol or a larger cohort could all
return a positive, and none of those has been tried here — the database records what was
done, not what is possible. The claim this example supports is "no positive assay has
been recorded", and the useful version of it names the bound: *two assays, one host, one
readout, one reference*. "Not an epitope" without that bound is a stronger claim than
the rows carry.

## Worked example — one organism, one allele

```python
from iedb_api import OUTCOMES, check_allele, describe, iedb_page

ALLELE = "HLA-A*02:01"
TAXON = "NCBITaxon:2697049"          # SARS-CoV-2

check_allele(ALLELE)
filters = {"mhc_allele_name": f"eq.{ALLELE}",
           "source_organism_iri_search": f"cs.{{{TAXON}}}"}

# The denominator under the same filters with no outcome condition. Without it,
# five zeros read as "nothing matched" when they mean "nothing matched these
# five values" — a different claim, and the one a sixth outcome value would make.
_rows, declared = iedb_page("tcell_search", filters, select="tcell_id", limit=1)

counts = {}
for outcome in OUTCOMES:
    _rows, counts[outcome] = iedb_page(
        "tcell_search", {**filters, "qualitative_measure": f"eq.{outcome}"},
        select="tcell_id", limit=1)

# Checked before printed. A breakdown the next statement refuses is still a
# breakdown the reader has read, and these counts are only a breakdown *of*
# something once they add up to it.
if sum(counts.values()) != declared:
    raise SystemExit(
        f"the five outcomes sum to {sum(counts.values())} while the same "
        f"filters with no outcome condition declare {declared}. Either a sixth "
        "outcome value exists or one of these filters does not mean what it "
        "reads — do not report the breakdown.")
for outcome in OUTCOMES:
    print(f"{outcome:24s} {counts[outcome]}")
print(describe(counts, "assays under both filters"))
```

2026-12-20: 2,325 / 225 / 7 / 348 positive of each grade and **2,024 negative**, and the
block checks that those five sum to the 4,929 the organism-and-allele filter declares on
its own. That check is the point of the extra request. Five `eq` counts with no
denominator cannot tell "no assays match these filters" from "no assays carry any of
these five outcome values", and five zeros look the same either way.

Two in five of those *assays* recorded no response. That is assays, not peptides — one
peptide carries many assays.

**Counting distinct peptides is not the same query, and it loses the context.** The
`epitope_search` row aggregates every assay against a structure, in every context it
was ever tested in — and it does so in *two independent arrays*, `mhc_allele_names`
and `qualitative_measures`. Nothing pairs one with the other. A structure positive
under one allele and negative under the one you asked about carries both the allele
and the positive outcome, and an answer that reads the two arrays together has invented
a result:

```python
from iedb_api import (POSITIVE, describe, describe_by, iedb_page, iedb_rows,
                      outcome_counts)

ALLELE = "HLA-A*02:01"
STRUCTURE = 394                      # AAQRRGRIGRNPSQV, West Nile virus
SEQUENCE = "AAQRRGRIGRNPSQV"
ALLELES = ["HLA-A*02:01", "HLA-A24", "HLA-B*07:02", "HLA-DRA*01:01/DRB1*15:01",
           "HLA-DRB1*03:01", "HLA-DRB1*04:01", "HLA-DRB1*15:01"]
MEASURES = ["Negative", "Positive", "Positive-High"]

aggregate, declared = iedb_page("epitope_search",
                                {"structure_id": f"eq.{STRUCTURE}"},
                                select="structure_id,linear_sequence,"
                                       "mhc_allele_names,qualitative_measures",
                                limit=1)
# The declared total, not just the row: one row of two declared is a page, and
# `row, =` would unpack it happily and describe half an epitope record.
if (declared, len(aggregate)) != (1, 1):
    raise SystemExit(f"expected exactly one epitope_search row for structure "
                     f"{STRUCTURE}, got {len(aggregate)} of {declared} declared")
row, = aggregate
if row["linear_sequence"] != SEQUENCE:
    raise SystemExit(f"structure {STRUCTURE} is {row['linear_sequence']!r}, not "
                     f"{SEQUENCE!r} — this is not the record the example is about")
# The premise of the whole example, asserted on the aggregate before any of it
# is printed. Without this the block prints `a positive outcome is among them:
# False` and then goes on to print the counter-example conclusion anyway: the
# point only exists while the epitope row really does list this allele beside a
# positive outcome, so the arrays are compared whole rather than displayed.
if (sorted(row["mhc_allele_names"]), sorted(row["qualitative_measures"])) != (
        ALLELES, MEASURES):
    raise SystemExit(
        f"structure {STRUCTURE} lists {sorted(row['mhc_allele_names'])} and "
        f"{sorted(row['qualitative_measures'])}, not {ALLELES} and {MEASURES}. "
        "The example rests on this record listing the queried allele beside a "
        "positive outcome — do not report the counter-example from it.")
print(row["linear_sequence"])
print("  alleles listed:", row["mhc_allele_names"])
print("  outcomes listed:", row["qualitative_measures"])
print(f"  {ALLELE} is among them: {ALLELE in row['mhc_allele_names']}")
print(f"  a positive outcome is among them: "
      f"{any(o in row['qualitative_measures'] for o in POSITIVE)}")

# The whole assay list, unfiltered. This is the half that makes it a
# counter-example rather than an assertion: the aggregate's two arrays cannot
# say which allele carried which outcome, and only these rows can.
assays = iedb_rows("tcell_search", {"structure_id": f"eq.{STRUCTURE}"},
                   select="tcell_id,qualitative_measure,mhc_allele_name,"
                          "mhc_class", order="tcell_id")
print("  every T cell assay: " + describe(outcome_counts(assays), "assays"))
for line in describe_by(assays, "mhc_allele_name", "assays"):
    print("   ", line)

under = [r for r in assays if r["mhc_allele_name"] == ALLELE]
positives = [r for r in assays if r["qualitative_measure"] in POSITIVE]
if not under or outcome_counts(under)["Negative"] != len(under):
    raise SystemExit(
        f"{len(under)} assays under {ALLELE}: "
        f"{sorted((r['tcell_id'], r['qualitative_measure']) for r in under)}. "
        "The point rests on the queried allele carrying no positive assay, and "
        "these rows do not show that — do not report it as a counter-example.")
if not positives or {r["mhc_class"] for r in positives} != {"II"}:
    shown = sorted((r["mhc_allele_name"], r["mhc_class"]) for r in positives)
    raise SystemExit(
        f"the positive assays are {shown} — not all class II, so the positives "
        f"are not coming from a different restriction from {ALLELE} and the "
        "example does not hold.")
print(f"  so: {len(under)} assay(s) under {ALLELE}, every one Negative, while "
      f"all {len(positives)} positive assays are class II under "
      f"{sorted({r['mhc_allele_name'] for r in positives})}")

for table, row_key in (("tcell_search", "tcell_id"), ("mhc_search", "elution_id")):
    filtered = iedb_rows(table, {"structure_id": f"eq.{STRUCTURE}",
                                 "mhc_allele_name": f"eq.{ALLELE}"},
                         select=f"{row_key},qualitative_measure,assay_names",
                         order=row_key)
    print(f"  {table} under {ALLELE}: "
          + (describe(outcome_counts(filtered), "assays") if filtered
             else "no assays at all"))
    for line in describe_by(filtered, "assay_names", "assays"):
        print("   ", line)
```

Structure 394, `AAQRRGRIGRNPSQV` from West Nile virus, is that case, and the block
*demonstrates* it rather than stating it. Its `epitope_search` row lists `HLA-A*02:01`
among seven alleles — `HLA-A*02:01`, `HLA-A24`, `HLA-B*07:02`,
`HLA-DRA*01:01/DRB1*15:01`, `HLA-DRB1*03:01`, `HLA-DRB1*04:01`, `HLA-DRB1*15:01` — and
`Negative`, `Positive` and `Positive-High` among its outcomes. Read whole on
2026-12-20, its eight T cell assays are:

| `tcell_id` | allele | class | outcome |
|---|---|---|---|
| 1556522 | `HLA-DRB1*15:01` | II | `Positive` |
| 1964046 | `HLA-A*02:01` | I | `Negative` |
| 1965417 | `HLA-DRB1*15:01` | II | `Positive-High` |
| 1965946 | `HLA-A24` | I | `Negative` |
| 1965947 | `HLA-B*07:02` | I | `Negative` |
| 1965948 | `HLA-DRA*01:01/DRB1*15:01` | II | `Positive` |
| 1965949 | `HLA-DRB1*03:01` | II | `Negative` |
| 1965950 | `HLA-DRB1*04:01` | II | `Negative` |

The **only** `HLA-A*02:01` assay is `Negative`, and **all three positives are class
II** — two under `HLA-DRB1*15:01` and one under the paired `HLA-DRA*01:01/DRB1*15:01`.
The block asserts both of those on the rows, and asserts its own premise on the
aggregate first: both arrays are compared whole before anything is printed, because the
point only exists while the epitope row really does list this allele beside a positive
outcome. Without that assertion the block printed `a positive outcome is among them:
False` for an aggregate carrying only `Negative` and then printed the counter-example
conclusion anyway. A fixture that puts a positive under `HLA-A*02:01`, a positive from
a class I restriction, or an aggregate that does not list the allele beside a positive,
each exits non-zero. It also has
no `mhc_search` row under that allele, and in fact none in `mhc_search` at all.
**100,161** `epitope_search` records list `HLA-A*02:01` in `mhc_allele_names` beside at
least one of the four positive values in `qualitative_measures`; how many of them were
ever positive *under* that allele is a question only the assay tables can answer. Which
positive you ask for changes that number and it is worth saying which: 107,529 records
list the allele at all, 100,161 of them carry any positive grade
(`qualitative_measures.ov.{the four}`), and 91,628 carry the bare `Positive`
(`cs.{Positive}`) — so "beside a positive outcome" is 100,161 and not the `cs.` figure
that the phrase invites.

**The array pools all three assay tables, so a positive in it may be binding and
nothing else.** Structure 40066, `LTNQNINIDQEFNLMKHGFH`, carries
`['Negative', 'Positive']` in `qualitative_measures` and has **no `tcell_search` row
and no `bcell_search` row at all** — the whole array comes from its four `mhc_search`
assays, three `Positive` and one `Negative`, every one of them
`qualitative binding|purified MHC/competitive/fluorescence` (measured 2026-12-20). An
epitope-level positive is therefore not evidence that a T cell or an antibody responded;
it can be evidence that a peptide bound a molecule. If that distinction matters to the
answer, the assay tables are the only place it exists.

So if the allele is part of your question, count assay rows under the allele filter.
Use `epitope_search` for questions about the structure itself, and say which one you
used.

**`source_organism_iri` and `source_organism_iri_search` are not the same filter.**
The first is the exact curated organism; the second is the taxonomic subtree, so it
picks up strains and isolates curated under child taxa. For SARS-CoV-2 against
`HLA-A*02:01` in `mhc_search` that is 629 rows against 994 — a 58% difference from one
field name. Choose deliberately and say which you used.

To go the other way, from a protein: `parent_source_antigen_iri=eq.UNIPROT:P0DTC2`
matches 21,464 `tcell_search` rows for SARS-CoV-2 spike.

### Where the sequence-shaped assumptions break

The functions above were run against the lowest and highest `structure_id`, the longest
linear peptide, the first discontinuous peptide and the first non-peptidic epitope, and
they hold on all five. What does not hold is anything that assumes an epitope is a short
string:

- **`linear_sequence` and `linear_sequence_length` are null on 12,966 epitope records** —
  every discontinuous peptide and every non-peptidic epitope. A filter or a sort on
  either silently drops them, and `len(row["linear_sequence"])` raises on them.
- **`structure_type: Linear peptide` does not mean short.** The longest is 829 residues
  (structure 101815, a whole protein curated as one linear epitope) and 364 records are
  50 residues or longer. A hard length assumption will mis-handle those.
- **`structure_id` is sparse.** The highest is 2,968,250 against 2,935,354 records, so an
  id says nothing about a count and the newest record is not `max(id)` of anything you
  have seen.

## Get the files

Two routes. Neither needs an account.

**The query API, for a defined slice.** It speaks CSV, which keeps a filtered pull to
one request. The check script is the whole point of the block: `--fail-with-body` turns
a 4xx/5xx into a non-zero exit, but *nothing downstream reads that exit status by
itself*, and a `200` carrying an HTML error page does not set it at all. Counting rows
before the transfer has been established as a success is how an outage becomes a clean
zero.

```bash
mkdir -p iedb_data
cat > iedb_csv_check.py <<'PY'
"""Check a CSV pull from the IEDB query API, then report it with its outcomes.

Usage: python3 iedb_csv_check.py HEADERS PARTIAL FINAL CURL_EXIT_STATUS LIMIT

HEADERS and PARTIAL are both scratch paths unique to this run — curl dumps the
response headers to one and the body to the other — and this script consumes
both. Neither may be a fixed name: the body and the headers are read as one
response, so a shared header path lets two overlapping refreshes pair one run's
body with another run's Content-Range, and if the byte length and the page
length happen to agree the file is promoted and the other run's total reported.
PARTIAL is moved to FINAL only once the transfer has been established as a
success, so a refresh that fails leaves yesterday's good CSV where it was,
which is the same reason fetch_export below downloads to a scratch path.
Nothing is counted before that, and no row count is printed without the outcome
split beside it.
"""
import collections
import csv
import io
import os
import re
import sys

OUTCOMES = ("Positive", "Positive-High", "Positive-Intermediate",
            "Positive-Low", "Negative")
headers_path, partial_path, final_path = sys.argv[1], sys.argv[2], sys.argv[3]
curl_status, asked_limit = int(sys.argv[4]), int(sys.argv[5])


def drop_scratch():
    """Remove this run's two scratch files, and never FINAL.

    FINAL may be yesterday's good CSV and is left alone on every path. The
    header dump and the body are both this run's own and neither outlives it.
    """
    for path in (headers_path, partial_path):
        try:
            os.unlink(path)
        except FileNotFoundError:
            pass


def fail(message):
    drop_scratch()
    raise SystemExit(f"FAILED {message}.\nThe answer is unknown, not empty. "
                     f"Nothing was counted and {final_path} was left as it was.")


def report(data_rows, counts, total, note=None):
    """Commit the file, then print the only number this script prints.

    The move comes first. Printing before os.replace announces a complete
    result that a failing replacement then leaves uncommitted: a PermissionError
    on the destination directory printed `that is the whole result` while the
    old file stayed where it was and the scratch copy stayed on disk. Nothing is
    reported until the bytes are where the next step will read them.
    """
    try:
        os.replace(partial_path, final_path)    # atomic, and before any print
    except OSError as err:
        fail(f"- every check passed but the file could not be moved to "
             f"{final_path} ({err}); nothing was committed, so there is no "
             "result to report")
    drop_scratch()
    if note:
        print(note)
    positive = sum(counts[name] for name in OUTCOMES[:4])
    print(f"{data_rows} data rows: {positive} recorded positive, "
          f"{counts['Negative']} recorded negative")
    print("  " + ", ".join(f"{name}={counts[name]}" for name in OUTCOMES))
    outstanding = total - data_rows
    if outstanding:
        print(f"  this file is the first {data_rows} rows of {total} matching; "
              f"the {outstanding} not downloaded have no outcome count here, so "
              f"{total} is not reportable as a result")
    else:
        print(f"  that is the whole result: {total} matched, {data_rows} arrived")
    raise SystemExit(0)


if curl_status != 0:
    fail(f"- curl exited {curl_status}; with --fail-with-body the saved body is "
         "an error message, not data")

raw_headers = open(headers_path, encoding="utf-8", errors="replace").read()
statuses = re.findall(r"^HTTP/[\d.]+ (\d{3})", raw_headers, re.M)
if not statuses:
    fail("- no HTTP status line was saved, so nothing about the transfer is known")
# 1xx is interim and not an answer: a `103 Early Hints` ahead of a `200` is a
# valid chain, and reading it as a non-2xx rejects a good transfer.
answered = [s for s in statuses if s[0] != "1"]
if not answered:
    fail(f"- the only statuses saved were interim: {statuses}; no response arrived")
if any(s[0] != "2" for s in answered):
    fail(f"- the response chain carried a status outside 2xx: {statuses}; the "
         "saved body is not an answer to the request that was sent. A 3xx "
         "counts: a followed redirect answers a different request")
if answered[-1] not in ("200", "206"):
    fail(f"- the final status was {answered[-1]}; only 200 and 206 carry rows")

final = [block for block in re.split(r"\r?\n\r?\n", raw_headers) if block.strip()][-1]
header = {}
for line in final.splitlines()[1:]:
    if ":" in line:
        name, value = line.split(":", 1)
        header[name.strip().lower()] = value.strip()

# The media type itself: the live header is `text/csv; charset=utf-8`, and a
# prefix test would also accept `text/csvx`, which is a different type.
content_type = header.get("content-type", "")
if content_type.split(";")[0].strip().lower() != "text/csv":
    fail(f"- the server served {content_type!r}, not text/csv; an HTML error "
         "page with a 200 is a failure, not an empty result")

content_range = header.get("content-range", "")
match = re.fullmatch(r"(?:(\d+)-(\d+)|\*)/(\d+|\*)", content_range)
if not match:
    fail(f"- Content-Range is {content_range!r}; without it a short file cannot "
         "be told from the whole result")
first, last, total = match.groups()
if total == "*":
    fail("- the server withheld the total, so a truncated file reads as a "
         "complete one")
total = int(total)
if first is None:
    # `*` positions mean no rows arrived. That is the genuine no-match only
    # when nothing matched: with rows outstanding it is the limit=0 answer,
    # `*/581363` beside an empty body, and reading it as a zero is the whole
    # defect this script exists to stop.
    if total:
        fail(f"- Content-Range {content_range} withholds the positions while "
             f"declaring {total} matching rows, so none of the {total} arrived; "
             "an empty page beside outstanding rows is a failure, not a zero")
    declared = 0
else:
    first, last = int(first), int(last)
    # Ordered so that each shape gets its own diagnosis: `5-4/100` ends before
    # it starts AND does not begin at row 0, and the first of those is the more
    # specific finding. Checking `first != 0` first would make this branch dead.
    if last < first:
        fail(f"- Content-Range {content_range} ends before it starts")
    if first != 0:
        fail(f"- the page starts at row {first}, not 0, so this file is not the "
             "beginning of the result")
    if last >= total:
        fail(f"- Content-Range {content_range} puts the last row at position "
             f"{last} in a result of {total}; the positions and the total "
             "contradict each other, so neither can be trusted")
    declared = last - first + 1
if declared > asked_limit:
    fail(f"- Content-Range {content_range} declares {declared} rows for a "
         f"request that asked for at most {asked_limit}; the bound was not "
         "applied, so this is not the page that was requested")

size = os.path.getsize(partial_path)
declared_bytes = header.get("content-length", "")
if declared_bytes.isdigit() and int(declared_bytes) != size:
    fail(f"- the file is {size} bytes against a declared Content-Length of "
         f"{declared_bytes}; the transfer ended early, and a CSV cut short "
         "still ends on a complete row")

raw = open(partial_path, newline="", encoding="utf-8", errors="replace").read()
# A body that ends inside a quoted field is the truncation shape-inspection
# cannot see: the default csv reader closes the field at EOF, so
# `2,Negative,"x y` and `2,Negative,"x y"` both parse to ['2','Negative','x y'],
# with the right column count and the right outcome. Two things catch it, and
# both are kept: every quote in RFC 4180 CSV is one of a pair, so an odd count
# locates it in one line, and `strict=True` below refuses to parse it at all.
if raw.count('"') % 2:
    fail(f"- the body holds an odd number of double quotes, so it ends inside a "
         f"quoted field; the last of {size} bytes is a truncated value that "
         "still parses")
if not raw:
    # A zero-length body and a one-newline body are different responses, and
    # only the second is this service's empty result. `not raw.strip()` is true
    # of both, which is how a zero-byte 200 — the shape an aborted transfer and
    # an empty error page both take — was accepted as a complete zero and
    # promoted over the previous CSV.
    fail(f"- the body is zero bytes. A genuine no-match on this service is a "
         f"one-byte body holding a single newline; zero bytes beside "
         f"Content-Range {content_range} and Content-Length {declared_bytes!r} "
         "is an empty transfer, and an empty transfer is a failure")
if raw in ("\n", "\r\n"):
    # PostgREST derives the CSV header from the first result row, so a zero-row
    # answer carries no header either. Measured against the live API on
    # 2026-12-20 with a filter that genuinely matches nothing: `200`,
    # `text/csv; charset=utf-8`, `Content-Range: */0`, `Content-Length: 1`, and
    # a body of exactly one byte, a newline.
    if total or declared:
        fail(f"- the file is {size} bytes with no rows at all while "
             f"Content-Range {content_range} declares {total} matching")
    report(0, dict.fromkeys(OUTCOMES, 0), 0,
           note="no header row: PostgREST builds the CSV header from the first "
                "result row, so a genuine zero carries no columns")

try:
    rows = list(csv.reader(io.StringIO(raw, newline=""), strict=True))
except csv.Error as err:
    fail(f"- the body does not parse as CSV ({err}); {size} bytes received")
fields, data = rows[0], rows[1:]
if len(data) != declared:
    fail(f"- {len(data)} data rows in {size} bytes against {declared} declared "
         f"by Content-Range {content_range}; a body that ends on a complete row "
         "is still truncated")
ragged = [n for n, row in enumerate(data, 1) if len(row) != len(fields)]
if ragged:
    fail(f"- {len(ragged)} data row(s) do not carry the {len(fields)} columns "
         f"the header names, the first at data row {ragged[0]}; a row cut short "
         "mid-field still parses as a row")
if "qualitative_measure" not in fields:
    fail(f"- the outcome column is missing from {fields}; a count without the "
         "outcome is the one summary this resource must never produce")

column = fields.index("qualitative_measure")
counts = collections.Counter(row[column] for row in data)
unknown = sorted(set(counts) - set(OUTCOMES))
if unknown:
    fail(f"- outcome values {unknown} are outside IEDB's five-value vocabulary")

report(len(data), {name: counts[name] for name in OUTCOMES}, total)
PY
LIMIT=1000
PARTIAL=$(mktemp iedb_data/siinfekl_tcell.csv.XXXXXX)
HEADERS=$(mktemp iedb_data/siinfekl.headers.XXXXXX)
curl -sS --fail-with-body \
  -H "Accept: text/csv" -H "Prefer: count=exact" -D "$HEADERS" \
  -o "$PARTIAL" \
  "https://query-api.iedb.org/tcell_search?structure_id=eq.58560&limit=$LIMIT&select=tcell_id,qualitative_measure,mhc_allele_name,mhc_class,assay_names,host_organism_name,pubmed_id"
curl_status=$?
python3 iedb_csv_check.py "$HEADERS" "$PARTIAL" \
  iedb_data/siinfekl_tcell.csv "$curl_status" "$LIMIT"
```

On 2026-12-20 that printed `497 data rows: 482 recorded positive, 15 recorded
negative`, the five-value split beneath it, and `that is the whole result: 497 matched,
497 arrived`, against `Content-Range: 0-496/497` and `Content-Length: 45192` for a
45,192-byte file. The row count never appears without the outcomes: a bare
`1 data rows` for a single negative assay is exactly the summary this resource exists
to prevent. When the file is only part of the result the matching total is printed with
that said plainly — the rows that were not downloaded have no outcome count here, so
the total is not reportable as a result.

Replayed against the failures the naive version answered `0 data rows` for, every one
now exits non-zero, leaves any previously good CSV at `FINAL` untouched, and deletes
both scratch files: a `503` with a JSON error body, a `200` with an HTML error body, a
zero-byte `200` **whether or not rows are declared**, a truncated transfer that ends on
a complete row, a transfer shorter than its own `Content-Length`, a body that ends
inside a quoted field, a row short of its columns, a `500` or a `302` anywhere in the
chain, a withheld total, `Content-Range: */7` beside a header-only file, `0-1/1`, a
page of 1,001 rows for `limit=1000`, `text/csvx`, and a stale header-plus-CSV pair left
behind by a request that never reached the server. Two things still pass: a `103 Early
Hints` ahead of the `200`, and a genuine no-match — which on this service is a one-byte
body with no header at all, and still prints the outcome split, all five zeros.

**A zero-length body is not an empty result, and the two are one byte apart.** The
empty answer this service gives is a body of exactly one newline beside
`Content-Range: */0` and `Content-Length: 1`. A zero-byte `200` is what an aborted
transfer and a blank error page both look like, and `if not raw.strip()` is true of
both — widening the predicate to let the legitimate empty through takes the empty
failure with it, which is how a failed refresh came to print `that is the whole result:
0 matched, 0 arrived` and replace a good CSV with nothing. The two lengths are
distinguished here, each with its own diagnosis, and only the one-newline body reports
a zero.

Count with a CSV reader, not `wc -l`. The response body has **no trailing newline**, so
`wc -l` reports 497 for a file holding a header and 497 rows — it undercounts by one,
and reconciling that against a declared total of 497 makes a complete file look like it
lost a row.

**The bulk exports, for everything.** `https://www.iedb.org/export_data_v3.php` is a
JSON manifest of every export file with its name and size — read it rather than
guessing filenames, because guessing fails *silently*:

```python
import json
import urllib.error
import urllib.parse
import urllib.request

MANIFEST = "https://www.iedb.org/export_data_v3.php"
DOWNLOAD_BASE = "https://www.iedb.org/"
SENTINEL = "downloader.php?file_name=doc/tcell_full.zip"


def request_parts(url):
    """A manifest url as the request it resolves to, relative form included.

    The manifest writes its urls relative to https://www.iedb.org/, so
    `downloader.php?file_name=doc/tcell_full.zip`, the root-relative
    `/downloader.php?...` and the absolute HTTPS form are three spellings of
    one download, and comparing the strings refuses two of them. The query is
    compared as parsed parameters with blank values kept, so their order does
    not matter and an added `&file_name=` does not drop out of both sides.
    """
    split = urllib.parse.urlsplit(urllib.parse.urljoin(DOWNLOAD_BASE, url))
    return (split.scheme, split.netloc, split.path,
            urllib.parse.parse_qs(split.query, keep_blank_values=True))


try:
    with urllib.request.urlopen(MANIFEST, timeout=60) as response:
        status = response.status
        arrived = response.url
        media_type = response.headers.get("Content-Type", "").split(";")[0]
        body = response.read()
except urllib.error.HTTPError as err:
    raise SystemExit(f"manifest: HTTP {err.code} — the file list is unknown, "
                     "not empty")
except (urllib.error.URLError, OSError) as err:
    raise SystemExit(f"manifest: {MANIFEST} did not answer ({err}) — the file "
                     "list is unknown, not empty")

# urlopen raises outside 2xx, so this is a check on the rest of 2xx: a `206`
# carries part of the document, and part of a JSON file list parses to a
# shorter file list rather than to an error.
if status != 200:
    raise SystemExit(f"manifest: HTTP {status} — only 200 carries the whole "
                     "document, and a partial manifest is a short file list "
                     "that reads exactly like a complete one")
# The query too, not just scheme, host and path. A redirect to the same page
# with a filter on it — `?subset=tcell` — lands on the same three and answers a
# narrower question, and a subset of the file list is not the file list.
if request_parts(arrived) != request_parts(MANIFEST):
    raise SystemExit(f"manifest: arrived at {arrived}, not {MANIFEST} — a "
                     "redirect's JSON is someone else's file list")
# Measured 2026-12-20: IEDB serves this JSON as `text/plain;charset=UTF-8`, so
# the check is against what it actually sends, not against application/json.
if media_type.strip().lower() not in ("text/plain", "application/json"):
    raise SystemExit(f"manifest: served {media_type!r} — an error page is not "
                     "an empty file list")
try:
    manifest = json.loads(body)
except json.JSONDecodeError as err:
    raise SystemExit(f"manifest: the body is not JSON ({err}); {len(body)} "
                     "bytes received")
data = manifest.get("data") if isinstance(manifest, dict) else None
if not isinstance(data, dict) or not data:
    raise SystemExit(f"manifest: no non-empty 'data' object — got "
                     f"{str(manifest)[:200]}. An empty manifest means the page "
                     "changed or failed, not that IEDB publishes no exports.")

def entries(node, path=""):
    if isinstance(node, dict):
        if isinstance(node.get("url"), str):
            yield path, node["url"], node.get("title"), node.get("size")
            return
        for key, value in node.items():
            yield from entries(value, f"{path}/{key}" if path else key)
    elif isinstance(node, list):
        for value in node:
            yield from entries(value, path)

listed = list(entries(data))
if not listed:
    raise SystemExit("manifest: 'data' carries no entry with a url, so there is "
                     "nothing to download and no filename to resolve")
# Resolved, then checked: `//evil.com/x` carries no scheme and resolves off
# IEDB, and `http://www.iedb.org/x` is the right host over the wrong channel.
off_site = sorted({url for _p, url, _t, _s in listed
                   if request_parts(url)[:2] != ("https", "www.iedb.org")})
if off_site:
    raise SystemExit(f"manifest: {len(off_site)} entries do not resolve to "
                     f"https://www.iedb.org, e.g. {off_site[:3]} — do not "
                     "fetch exports from them")
if not any(request_parts(url) == request_parts(SENTINEL)
           for _p, url, _t, _s in listed):
    raise SystemExit(f"manifest: {len(listed)} entries and none of them "
                     f"resolves to {SENTINEL!r}; the manifest has changed "
                     "shape, so do not guess a filename from it")

for path, url, title, size in listed:
    print(f"{path:38s} {str(title):34s} {size}")
print(f"{len(listed)} export files listed")
```

On 2026-12-20 that listed **44 export files** — CSV, TSV, XLSX and JSON per table,
plus the receptor, AIRR and stable-ID exports and the two whole-database dumps. The
sizes are IEDB's own, as printed in the manifest, not measured here: `tcell_full.zip`
43 MB, `bcell_full_single_file.zip` (**size `null`**, as for three other entries),
`epitope_full.zip` 108 MB, `mhc_ligand_full_single_file.zip` with its 1 GB XLSX
sibling, and `iedb_public.sql.gz` at 622 MB for the whole MySQL database.

The guards around it are the point. The manifest is the only thing standing between
you and a guessed filename, so a redirected or truncated manifest must not read as a
short file list: a status other than `200`, an arrival at a different URL *including its
query*, a non-JSON body, a `data` object that is missing or empty, zero entries, an
entry that does not resolve to `https://www.iedb.org`, or a list that no longer
contains `tcell_full.zip` all exit non-zero. Without those, `{"data": {}}` from a
redirect prints nothing and exits 0, and a `206` carrying one entry from
`export_data_v3.php?subset=tcell` prints `1 export files listed` and exits 0 as well —
which is what the status and query checks are for.

The `url` values in the manifest are **relative** — `downloader.php?file_name=doc/…`,
not absolute — so resolve them against `https://www.iedb.org/` before fetching. That
resolution is also how the links are compared: the sentinel and the off-host test both
run on the resolved request, because `downloader.php?file_name=doc/tcell_full.zip`,
`/downloader.php?file_name=doc/tcell_full.zip` and the absolute HTTPS form are one
download written three ways, and a string comparison refuses two of them. All 44 of
today's entries are relative and resolve on-host over HTTPS.

### The downloader answers 200 for a file it does not have

This is the costliest mistake on the download path. `downloader.php` returns **HTTP 200,
`Content-Type: text/html`, `Content-Length: 0`** for any filename it cannot serve. No
404, no error body — a zero-byte file and a successful status.

Verified on 2026-12-20, all four returning `200` with an empty body:
`epitope_full_v3.zip`, `tcell_full_v3.zip`, `bcell_full_v3.zip`, and a name invented
for the test. The `_v3` suffix belongs to the *page* URLs, not the export files, and a
status-code check alone reports those as fine.

A real file is distinguishable by its headers: `Content-Disposition: attachment;
filename=…` and `Content-Type: application/x-unknown`, with no `Content-Length`
because the body is chunked.

```python
import gzip
import http.client
import os
import tempfile
import urllib.error
import urllib.parse
import urllib.request
import zipfile
import zlib
from email.message import Message
from pathlib import Path

DOWNLOADER = "https://www.iedb.org/downloader.php"
DOWNLOAD_HOST = "www.iedb.org"


def served_filename(disposition):
    """(name, complaint) — the file a Content-Disposition names, per RFC 6266.

    RFC 6266 §4.3 gives the parameter two spellings: the legacy `filename=`,
    and the extended `filename*=` whose value is charset'language'percent-
    encoded, which a recipient that understands it is told to prefer. Both are
    read here. A header carrying only `filename*=UTF-8''tcell_full.zip` names
    the file and a regex over the raw header refuses it; a header whose two
    spellings name *different* files names neither, because the server and this
    client would then be talking about two files, so that returns a complaint
    rather than one of them.

    The parameter name is matched exactly, which a search for `filename=`
    inside the header is not: `x-filename=tcell_full.zip` contains it, and
    accepting that checks a name the header never gave. email.message does the
    splitting and the RFC 2231 decoding, handing back a (charset, language,
    value) tuple for the extended spelling and a plain string for the legacy
    one.
    """
    message = Message()
    message["Content-Disposition"] = disposition or ""
    names = set()
    for parameter, value in message.get_params(header="content-disposition",
                                               failobj=[]):
        if parameter != "filename":
            continue
        text = value[2] if isinstance(value, tuple) else value
        names.add(os.path.basename(str(text).strip()))
    if not names:
        return None, "it carries no filename parameter"
    if len(names) > 1:
        return None, f"its filename parameters disagree: {sorted(names)}"
    return names.pop(), ""


def expected_member(file_name):
    """The member IEDB puts inside <name>.zip, from four archives read today.

    `bcr_full.zip` holds `bcr_full.csv`, `bcr_full_tsv.zip` holds
    `bcr_full.tsv`, `bcr_full_json.zip` holds `bcr_full.json`, and
    `tcell_full.zip` holds `tcell_full.csv`. That is a convention measured on
    four files, not a guarantee: pass expect_member yourself for anything else,
    and the refusal below names what the archive actually holds.
    """
    stem = file_name[:-len(".zip")]
    for suffix in ("_tsv", "_json"):
        if stem.endswith(suffix):
            return f"{stem[:-len(suffix)]}.{suffix[1:]}"
    return f"{stem}.csv"


def fetch_export(file_name, dest_dir="iedb_data", timeout=900, min_bytes=4096,
                 expect_member=None):
    """Download one IEDB bulk export, refusing the silent empty answer.

    The download lands on a scratch path unique to this call and is moved into
    place only once it has verified, so a failed refresh leaves a previously
    good archive where it was, and two refreshes running at once cannot promote
    each other's half-written file. Deleting the target on failure would make an
    outage destroy the cache; sharing one `.part` name would make a concurrent
    refresh do the same thing more quietly.
    """
    dest = Path(dest_dir)
    dest.mkdir(parents=True, exist_ok=True)
    target = dest / file_name
    scratch_fd, scratch_name = tempfile.mkstemp(dir=dest, suffix=".part",
                                                prefix=file_name + ".")
    os.close(scratch_fd)
    partial = Path(scratch_name)
    url = f"{DOWNLOADER}?" + urllib.parse.urlencode({"file_name": f"doc/{file_name}"})
    try:
        try:
            with urllib.request.urlopen(url, timeout=timeout) as response:
                status = response.status
                arrived = response.url
                disposition = response.headers.get("Content-Disposition")
                content_type = response.headers.get("Content-Type", "")
                declared_bytes = response.headers.get("Content-Length", "")
                with open(partial, "wb") as handle:
                    while chunk := response.read(1 << 20):
                        handle.write(chunk)
        except urllib.error.HTTPError as err:
            raise RuntimeError(f"{file_name}: HTTP {err.code} — not downloaded") from err
        except urllib.error.URLError as err:
            raise RuntimeError(f"{file_name}: could not reach the downloader "
                               f"({err.reason}) — not downloaded") from err
        except http.client.IncompleteRead as err:
            # The export body is chunked, and a chunked stream that stops early
            # raises here. Escaping as an http.client exception would miss a
            # caller's `except RuntimeError` and surface as a short file.
            raise RuntimeError(
                f"{file_name}: the connection ended after {len(err.partial)} "
                f"bytes with {err.expected} still expected — truncated, not "
                "empty") from err
        except (http.client.HTTPException, OSError) as err:
            raise RuntimeError(
                f"{file_name}: the transfer failed ({type(err).__name__}: "
                f"{err}) — not downloaded") from err

        size = partial.stat().st_size
        if status != 200:
            raise RuntimeError(f"{file_name}: HTTP {status} from {arrived}")
        got = urllib.parse.urlsplit(arrived)
        if (got.scheme, got.netloc, got.path) != ("https", DOWNLOAD_HOST,
                                                  "/downloader.php"):
            raise RuntimeError(f"{file_name}: arrived at {arrived}, which is not "
                               "the IEDB downloader")
        if (urllib.parse.parse_qs(got.query, keep_blank_values=True)
                != {"file_name": [f"doc/{file_name}"]}):
            raise RuntimeError(f"{file_name}: arrived at {arrived} — a same-host "
                               "hop to another file is still another file")
        # The name matched whole, not searched for: `filename=not_tcell_full.
        # zip.backup` contains `tcell_full.zip` and names a different file.
        served, complaint = served_filename(disposition)
        if served != file_name:
            raise RuntimeError(
                f"{file_name}: Content-Disposition does not name it "
                f"({disposition!r} — {complaint or f'it names {served!r}'}; "
                f"type {content_type!r}, {size} bytes). IEDB answers 200 with an "
                "empty body for a file it does not have — this is that, not an "
                "empty dataset.")
        if declared_bytes.isdigit() and int(declared_bytes) != size:
            raise RuntimeError(
                f"{file_name}: {size} bytes arrived against a declared "
                f"Content-Length of {declared_bytes} — the transfer ended early")
        if size < min_bytes:     # `size < min_bytes`, never `size and size < …`
            raise RuntimeError(
                f"{file_name}: {size} bytes is below the {min_bytes}-byte floor; "
                "the body is empty or truncated")
        members = None
        if file_name.endswith(".zip"):
            try:
                with zipfile.ZipFile(partial) as archive:
                    members = archive.namelist()
                    # namelist() reads the central directory, which survives a
                    # corrupted member intact. testzip() checks each member's
                    # CRC against its stored value, which is the only thing that
                    # catches a readable archive holding unreadable data.
                    damaged = archive.testzip()
            except zipfile.BadZipFile as err:
                raise RuntimeError(
                    f"{file_name}: {size} bytes downloaded but the archive will "
                    f"not open ({err}) — truncated, not empty") from err
            if damaged is not None:
                raise RuntimeError(
                    f"{file_name}: the archive directory lists {members} but "
                    f"member {damaged!r} fails its CRC — the file is corrupt, "
                    "and reading it would raise part-way through a parse")
            if not members:
                raise RuntimeError(f"{file_name}: archive opened but holds no members")
            # A CRC-valid archive of the wrong thing is still the wrong thing.
            want = expect_member or expected_member(file_name)
            if want not in members:
                raise RuntimeError(
                    f"{file_name}: the archive opens and every member passes its "
                    f"CRC, but it holds {members} and not {want!r}. A valid "
                    "archive of something else is not this export — pass "
                    "expect_member= if IEDB has renamed the file inside.")
        elif file_name.endswith(".gz"):
            # A gzip member ends with a CRC32 and a length, so reading the
            # stream to the end is the only check that sees a .gz cut short
            # above the byte floor: the first megabytes decompress perfectly.
            try:
                with gzip.open(partial, "rb") as stream:
                    while stream.read(1 << 22):
                        pass
            except (EOFError, zlib.error, OSError) as err:
                raise RuntimeError(
                    f"{file_name}: {size} bytes downloaded and the gzip stream "
                    f"does not finish ({type(err).__name__}: {err}) — "
                    "truncated, not empty") from err
        os.replace(partial, target)      # atomic, and only after it verified
        return target, members
    except BaseException:
        partial.unlink(missing_ok=True)  # the scratch copy only; never `target`
        raise
```

Five things about this function are deliberate, and each is a mistake it used to make:

- **The download lands on a scratch path and is moved into place only after it
  verifies.** A failed refresh must not destroy a good cache. Validating in place and
  unlinking the target on failure means one `503` deletes an archive that took minutes
  to fetch, and the next step then reads *nothing* where it should have read yesterday's
  copy. Only the scratch file is removed on failure; `target` is never touched until
  `os.replace` succeeds.
- **The scratch path is unique to the call**, from `mkstemp`, not a shared
  `<name>.part`. Two refreshes running at once on one directory both write that one
  name, and the second writer's bytes can land between the first writer's `testzip()`
  and its `os.replace()` — the file that gets promoted is then one that nothing
  checked.
- **`testzip()`, not `namelist()`, and then the member name.** The central directory
  survives a corrupted member intact, so `namelist()` returns a plausible file list for
  an archive whose contents cannot be read; `testzip()` checks each member's CRC, which
  is what catches a readable archive holding unreadable data. But a CRC-valid archive
  containing only `readme.txt` passes every byte-level check there is, so the member
  you came for has to be named and found.
- **The arrival is checked as scheme, host, path *and* query, and the filename is
  parsed rather than searched for.** `www.iedb.org/downloader.php?file_name=doc/
  something_else` is the same host serving a different file. On the header, a substring
  test accepts `filename=not_tcell_full.zip.backup` for `tcell_full.zip` and accepts
  `x-filename=tcell_full.zip`, which never named the file at all — while a regex tight
  enough to refuse those refuses `filename*=UTF-8''tcell_full.zip`, the RFC 6266 §4.3
  extended spelling, which is a valid attachment. So the header is parsed into its
  parameters: the legacy and the extended spelling are both read, and when both are
  present and name different files neither is accepted. IEDB sends the legacy form
  today — `attachment; filename=tcell_full.zip`, read 2026-12-20.
- **Byte completeness comes from the transfer, not the floor.** A `.gz` cut short still
  passes a size floor and still decompresses for most of its length, so the gzip stream
  is read to its trailer; `Content-Length`, when the server sends one, is compared
  against what actually landed; and a chunked stream that stops early arrives as
  `IncompleteRead`, which is converted rather than leaked. Reading a `.gz` to its
  trailer costs a full decompression pass — minutes and several gigabytes of I/O for
  `iedb_public.sql.gz`, and more for the 2 GB `iedb_public.tar.gz`. **Neither of those
  two was downloaded here**: the gzip branch was exercised on archives built for the
  test, one of them 200 kB with only its eight trailer bytes removed. The `.zip` path
  was run against IEDB's own files.

```python
path, members = fetch_export("tcell_full.zip")
print(path, path.stat().st_size, members)
```

Measured on 2026-12-20: `tcell_full.zip` arrives as 45,402,260 bytes over a chunked
transfer with `Content-Disposition: attachment; filename=tcell_full.zip`, containing
one member, `tcell_full.csv`, dated 2026-12-15 and 1,358,073,423 bytes uncompressed,
and it passes `testzip()` — so neither the CRC check nor the member check is refusing
good archives. The member-naming convention was read off four of IEDB's own archives
the same day: `bcr_full.zip` → `bcr_full.csv`, `bcr_full_tsv.zip` → `bcr_full.tsv`,
`bcr_full_json.zip` → `bcr_full.json`, `tcell_full.zip` → `tcell_full.csv`.

### The bulk CSVs have a two-row header

Row 1 is the column *group* (`Assay`, `Epitope`, `Host`, `Reference`, …) and row 2 is
the field name. `pandas.read_csv` with defaults takes row 1 as the header and your
field names become the first data row. The assay outcome lives at column index 122,
field `Qualitative Measurement`, group `Assay`:

```python
import collections
import csv
import io
import zipfile

from iedb_api import OUTCOMES, describe, iedb_page

csv.field_size_limit(10 ** 9)

with zipfile.ZipFile("iedb_data/tcell_full.zip") as archive:
    name, = archive.namelist()
    with archive.open(name) as handle:
        reader = csv.reader(io.TextIOWrapper(handle, encoding="utf-8",
                                             errors="replace"))
        groups = next(reader)
        fields = next(reader)
        column, = [i for i, (g, f) in enumerate(zip(groups, fields))
                   if f == "Qualitative Measurement" and g == "Assay"]
        counts = collections.Counter()
        rows = 0
        narrow = 0
        for row in reader:
            rows += 1
            narrow += len(row) != len(fields)
            counts[row[column]] += 1

# Checked before printed, because `0 {}` and `2 {'Inconclusive': 1, '': 1}` are
# both things this loop will happily produce from a CRC-valid archive.
if not rows:
    raise SystemExit(f"{name} holds its two header rows and no data; an archive "
                     "that unzips to a header is a failure, not an empty table")
if narrow:
    raise SystemExit(f"{narrow} of {rows} rows do not carry the {len(fields)} "
                     "columns the header names — the CSV is damaged, do not "
                     "summarise it")
unknown = sorted(set(counts) - set(OUTCOMES))
if unknown:
    raise SystemExit(f"outcome values {unknown} are outside IEDB's five-value "
                     f"vocabulary (a blank reads as ''), so this is not a "
                     "positive/negative split — do not report one")

# The claim this block exists to make is that two independent surfaces agree,
# so the comparison is executed here rather than asserted in prose.
api = {}
for outcome in OUTCOMES:
    _rows, api[outcome] = iedb_page(
        "tcell_search", {"qualitative_measure": f"eq.{outcome}"},
        select="tcell_id", limit=1)
export = {o: counts[o] for o in OUTCOMES}   # not dict(counts): a value that
                                           # never appears must read as 0, and
                                           # a Counter would leave the key out
print(f"{rows} rows in {name}: " + describe(export, "assays"))
print("  export:", export)
print("  API:   ", api)
if api != export:
    raise SystemExit("the export and the query API disagree on the outcome "
                     "counts, so at least one of them is incomplete — a row "
                     "count alone would not have shown it")
print(f"  the two surfaces agree value for value on all {sum(api.values())} rows")
```

That full parse returned **581,363 rows** and
`{'Positive': 186558, 'Positive-High': 5868, 'Positive-Intermediate': 5291,
'Positive-Low': 18358, 'Negative': 365288}` — identical, value for value, to the five
`Prefer: count=exact` queries against `tcell_search`, which the block now fetches and
compares instead of leaving the comparison to this paragraph. Two independent surfaces
agreeing to the row is the completeness check; a row count alone is not, because a
truncated CSV still ends on a complete row. All 581,363 data rows carry the same 161
columns as the header, and the outcome sits at index 122.

Cache the archives. They are rebuilt on IEDB's schedule, and `api_metrics.creation_date`
tells you when the API's copy last moved.

## Licence

Permissive for commercial use, and **conditional**. Three instruments say so, in three
places, and they are not identical. Read all three; the second is the one on the
download surface and the third is the most explicit about what the conditions are.

Two of the three are rendered by JavaScript, so `curl` on the page URL returns a 12 kB
shell with none of this text in it. The wording below was read on 2026-12-20 from the
content IEDB itself serves to those pages,
`https://www.iedb.org/scripts/core/definitions_full.js` — the terms text under the
`Copyright Information` section of `TERMSOFUSE_CONTENT`, and the export statement in
`CREATIVE_COMMONS_HTML`, which is where the `creativecommons.org/licenses/by/4.0/` link
lives. If you check this yourself, check it there or in a browser; an empty `curl` is
not an absent licence.

**1. `https://www.iedb.org/terms_of_use_v3.php`**, under *Copyright Information*, read
2026-12-20:

> Government information available from the IEDB Web site is within the public domain.
> Public domain information may be freely distributed and copied. However, it is
> requested that in any subsequent use of this work, IEDB be given appropriate
> acknowledgement. NIAID places no restrictions on the use or distribution of the data
> contained within the IEDB.

**2. `https://www.iedb.org/database_export_v3.php`**, the bulk export page, carries its
own statement beneath the file list, with the licence link in it:

> IEDB data is manually curated either from experimental data shown in publications or
> submitted datasets. Published data is linked to a PubMed identifier and submitted
> data is linked to a submission identifier. All data is attributed to the publishing
> or submitting authors. This work is licensed under a Creative Commons Attribution
> 4.0 International License.

**3. `https://discuss.iedb.org/t/iedb-coretrustseal-approved-application/205`**, IEDB's
CoreTrustSeal self-assessment, section *Licenses* (R2), read 2026-12-20. This is the
only one of the three that states the commercial position and the conditions together:

> Data contained in the IEDB website is within the public domain, free of all copyright
> restrictions, and made fully and freely available for both non-commercial and
> commercial use. […] This work is licensed under a Creative Commons Attribution 4.0
> International License […] and has been in place since May 2017.

and, quoting the licence it applies:

> Attribution — You must give appropriate credit, provide a link to the license, and
> indicate if changes were made. […] No additional restrictions — You may not apply
> legal terms or technological measures that legally restrict others from doing
> anything the license permits.

**Reconciling them.** Commercial use is granted — instrument 3 says it in as many
words, and nothing in 1 or 2 withdraws it. The harder question is how "NIAID places no
restrictions on the use or distribution of the data" sits beside a CC BY 4.0 grant
whose conditions plainly do restrict. They are not in conflict, but the reason is not
that NIAID declined to add conditions on top of CC BY — nothing read here says that,
and reading it that way puts words in NIAID's mouth. The reason is that the two
instruments bite in different places. Instrument 1 is about material in the public
domain, which carries no copyright to license and so needs no permission at all; the
CC BY grant covers only the rights the licensor actually has to give, and its
conditions apply when what you are doing needs those rights. Use of public-domain
material, or use that falls under an exception such as fair use, does not rely on the
licence and is not conditioned by it. What follows for a reader is practical: you
cannot tell from the data which rows are which, so do not describe the aggregate
database as unrestricted. Describe it as **CC BY 4.0, commercial use permitted,
attribution conditional**, and comply with the conditions rather than reasoning about
which rows might not need them.

So attribute at two levels, and carry the licence with it:

- **The resource.** `https://www.iedb.org/citation_v3.php` names the paper IEDB asks to
  be cited. As of 2026-12-20 that is the 2026 update — Scheffer *et al.*, *The Immune
  Epitope Database (IEDB) in 2026: updates of immune receptor data*, Nucleic Acids
  Research, `doi:10.1093/nar/gkag1120`, PMID 43006132. That page names only this one
  paper — it does not list the earlier updates, so older work citing the 2024 update
  (PMID 39558162) is not wrong, it is just out of date. Read the page rather than
  copying a citation from elsewhere; IEDB changes it when a new update publishes.
- **The record.** Every assay row carries `pubmed_id` or `submission_id` and
  `reference_authors` — the people whose experiment the row is. The export page's own
  wording is that "all data is attributed to the publishing or submitting authors", so
  carry those fields through to whatever you publish rather than attributing a finding
  to IEDB.
- **The licence itself, and what you changed.** Citing the paper and the row is not
  enough on its own. CC BY 4.0's legal code, read 2026-12-20, puts two further
  requirements on anyone who shares the material:
  **§3(a)(1)(C)** — "indicate the Licensed Material is licensed under this Public
  License, and include the text of, or the URI or hyperlink to, this Public License";
  and **§3(a)(1)(B)** — "indicate if You modified the Licensed Material and retain an
  indication of any previous modifications". So ship the licence link — IEDB's export
  page links `http://creativecommons.org/licenses/by/4.0/`, and
  `https://creativecommons.org/licenses/by/4.0/` is the same licence over TLS — and a
  plain statement of what you did to the rows: filtered, re-encoded, joined,
  recomputed, left as received. §3(a)(1)(B) is two obligations, not one: indicating
  *your* change and **retaining whatever indication of earlier changes came with the
  copy you received**. If you are redistributing someone else's derivative of IEDB, the
  note of what they did travels with it. A redistribution that carries only the two
  citations is short of the conditions the grant is made under. (§3(a)(2) lets you meet
  them "in any reasonable manner based on the medium, means, and context", for instance
  by linking a page that carries the information — but something has to carry it.)

### The caveat NIAID declines to resolve, and neither should you

The same *Copyright Information* paragraph continues:

> However, this site may contain material contributed or licensed by individuals,
> companies, or organizations that may be protected by U.S. and foreign copyright laws.
> Submitters of the original data may claim patent, copyright, or other intellectual
> property rights in all or a portion of the data they have submitted. NIAID is not in
> a position to assess the validity of such claims and, therefore, cannot provide
> comment or unrestricted permission concerning the use, copying, or distribution of the
> information contained in the IEDB. All persons reproducing, redistributing, or making
> commercial use of this information are expected to adhere to the terms and conditions
> asserted by the copyright holder. Transmission or reproduction of protected items
> beyond that allowed by fair use as defined in the copyright laws, requires the written
> permission of the copyright owners.

So: the database is offered under CC BY 4.0 for commercial use, and an individual
submitted record may carry a claim NIAID will not adjudicate — the last sentence says
plainly that NIAID cannot give *unrestricted* permission, which is why this page does
not either.

**There is no per-record licence field to check**, as far as the API can tell. That is
a measured absence with a stated bound, and the bound is a keyword scan: on 2026-12-20
the API's own OpenAPI document at `https://query-api.iedb.org/` (request it with
`Accept: application/openapi+json`) declared 39 tables holding 1,342 columns between
them, and no column *name* contained `licen`, `copyright`, `rights`, `terms` or `ip_`.
That is a scan of names, not of values: a licence recorded inside a free-text column, in
the MySQL dump's non-API tables, or anywhere IEDB does not publish would not appear in
it. What it does establish is that no route this skill documents exposes a per-record
licence field to query.

This is not a problem to route around. Surface it where a reader will meet it — any
bulk redistribution of IEDB rows, any product built on an export — and leave it open:

```python
BULK_EXPORT_CAVEAT = (
    "IEDB's export page licenses the data CC BY 4.0 and its CoreTrustSeal "
    "statement grants commercial use, so redistribution must carry the "
    "attribution, a link to https://creativecommons.org/licenses/by/4.0/ "
    "(CC BY 4.0 section 3(a)(1)(C)), an indication of any changes you made and "
    "any previous modifications indicated by whoever you got it from "
    "(section 3(a)(1)(B) requires both). The terms "
    "page also records that submitters may claim rights in data they "
    "submitted, that NIAID will not assess those claims and cannot give "
    "unrestricted permission, and that redistributors are expected to honour "
    "terms asserted by a copyright holder. There is no per-record licence "
    "field in the API, so this cannot be resolved from the data. Carry "
    "pubmed_id / submission_id with every row and take legal advice before "
    "redistributing in bulk."
)
```

Record-level provenance is the only handle you get: `reference_type` is `Literature`
or a submission, and `pubmed_id` or `submission_id` identifies who to ask.

## What this skill does not cover

**The IEDB Analysis Resource prediction tools** — the NetMHCpan-family binding and
immunogenicity predictors at `nextgen-tools.iedb.org` and `tools.iedb.org` — are a
separate service with separate terms. IEDB's own CoreTrustSeal statement says the tools
are "freely available to academic users through an open-source license, whilst
commercial licenses are available to those wanting to utilize the tools within their
private network", and calls that scheme out of scope for its own data answer. The
public-domain and CC BY statements above are about *the data in the database*; nothing
read here grants anything for the predictors, and their terms were not checked. Check
them yourself before using one, and do not infer permission from this page.

Keep the two apart in your results as well. A predicted binder and a measured assay are
different kinds of claim, and IEDB marks the difference in the data it does hold:
`mhc_allele_evidence` on an assay row can read `MHC binding prediction`, meaning the
*restriction was inferred by a predictor* rather than determined experimentally. On
2026-12-20 that value sat on **67,240 of 581,363** `tcell_search` rows — more than
`Single allele present` (42,050) or `Not determined` (41,846). The assay outcome on
those rows is still measured; the allele attribution is not, and an answer that reports
"this peptide is an HLA-A\*02:01 epitope" off such a row has upgraded a prediction into
a measurement. Carry `mhc_allele_evidence` alongside `mhc_allele_name` whenever you
report a restriction.

## Try it

**Data.** Live, open, no-account endpoints on `query-api.iedb.org`: `api_metrics`
(IEDB's own declared row count per search table), the service's OpenAPI schema document
at the root, all eight search tables counted exactly, and two named epitope records —
structure 1116911 (`SKRDAKNNAAKLAVDKLLGY`, vaccinia virus WR, two assays and both
negative) and structure 58560 (`SIINFEKL`). The data is CC BY 4.0 with commercial use
granted, under the three statements quoted above; last confirmed reachable 2026-12-20.

**Run.** Standard library only, and it provisions its own copy of `iedb_api.py` — the
same module as above, concatenated from the four fragments, so running this also leaves
you a working one. It makes **176 requests** — 173 through the module, two raw probes
and the schema document — counted by instrumenting the opener, and took 8m22s, 7m44s
and 6m32s across three runs on 2026-12-20, so budget six to nine minutes. Most of the
requests are the outcome splits: every count it prints is printed with its split, which
is five more counts each, and the `mhc_search` splits are counted across 6.5 million
rows, three times over for the assay-type categories.

```bash
COLD=$(mktemp -d) && cd "$COLD"
cat > iedb_api.py <<'MODULE'
"""Guarded access to the IEDB query API. Empty is an answer; failure is not."""
import http.client
import json
import re
import urllib.error
import urllib.parse
import urllib.request

API_SCHEME = "https"
API_HOST = "query-api.iedb.org"
API = f"{API_SCHEME}://{API_HOST}"

# The gateway caps one page at 10,000 rows whatever `limit` asks for: a request
# for 15,000 comes back `Content-Range: 0-9999/581363`. A capped page is a
# complete, valid answer that stops early, so it must never read as truncation.
PAGE_CAP = 10000

OUTCOMES = ("Positive", "Positive-High", "Positive-Intermediate",
            "Positive-Low", "Negative")
POSITIVE = OUTCOMES[:4]

# The column that is unique per row in each search table. Paging needs a total
# order: ties under a non-unique order can swap between page requests, which
# duplicates some rows and drops others while the row count still adds up.
ROW_KEY = {"tcell_search": "tcell_id", "bcell_search": "bcell_id",
           "mhc_search": "elution_id", "epitope_search": "structure_id",
           "tcr_search": "receptor_group_id", "bcr_search": "receptor_group_id",
           "antigen_search": "parent_source_antigen_id",
           "reference_search": "reference_id",
           "api_metrics": "search_table_name"}

CONTENT_RANGE_RE = re.compile(r"^(?:(\d+)-(\d+)|\*)/(\d+|\*)$")


class IedbError(RuntimeError):
    """The instrument failed. Never raised for a legitimately empty result."""


def content_range_parts(content_range):
    """(first, last, total) from a Content-Range, each None where withheld.

    `0-496/497` is rows 0..496 of 497. `*/0` and `*/581363` carry no positions.
    The positions are the half of the header that says *which* rows arrived;
    reading only the total cannot tell `0-0/2` twice from two distinct rows.
    """
    match = CONTENT_RANGE_RE.match((content_range or "").strip())
    if match is None:
        return None, None, None
    first, last, total = match.groups()
    return (None if first is None else int(first),
            None if last is None else int(last),
            None if total == "*" else int(total))


def iedb_page(table, filters=None, select=None, limit=100, offset=0,
              order=None, timeout=90):
    """One bounded page, plus the server's own total for the whole filter.

    Returns (rows, total). `total` counts rows matching the filter, not rows
    returned; the server may serve fewer than `limit` because of PAGE_CAP, and
    the returned Content-Range positions say which rows these are. ([], 0) is
    the one legitimate empty answer; everything else raises.
    """
    if type(limit) is not int or limit < 1:
        raise IedbError(
            f"limit must be an int >= 1, got {limit!r}. A malformed limit is "
            "silently dropped and streams the whole table; limit=0 returns [] "
            "beside a nonzero total.")
    if limit > PAGE_CAP:
        raise IedbError(
            f"limit={limit} is above the server's {PAGE_CAP}-row page cap, so "
            "the page would come back short and the extra rows would have to "
            "be paged for anyway. Ask for at most "
            f"{PAGE_CAP}, or use iedb_rows to page.")
    if type(offset) is not int or offset < 0:
        raise IedbError(f"offset must be an int >= 0, got {offset!r}")
    if offset and not order:
        raise IedbError(
            "offset without order is refused by the IEDB gateway with HTTP 400. "
            "Pass a unique order, e.g. order=ROW_KEY['tcell_search'].")

    query = dict(filters or {})
    if select:
        query["select"] = select
    query["limit"] = limit
    if offset:
        query["offset"] = offset
    if order:
        query["order"] = order
    url = f"{API}/{table}?" + urllib.parse.urlencode(query)
    request = urllib.request.Request(
        url, headers={"Accept": "application/json", "Prefer": "count=exact"})

    try:
        with OPENER.open(request, timeout=timeout) as response:
            status = response.status
            arrived = response.url
            content_type = response.headers.get("Content-Type", "")
            content_range = response.headers.get("Content-Range")
            body = response.read()
    except urllib.error.HTTPError as err:
        try:
            detail = err.read()[:400].decode("utf-8", "replace")
        except (http.client.HTTPException, OSError) as read_err:
            # A 503 whose error body is itself truncated. The status is the
            # finding; losing the body must not change the exception type.
            detail = f"<error body unreadable: {read_err!r}>"
        raise IedbError(
            f"{table}: HTTP {err.code}. The query did not run, so the answer is "
            f"unknown, not empty. Server said: {detail}") from err
    except urllib.error.URLError as err:
        raise IedbError(
            f"{table}: could not reach {API} ({err.reason}). Answer unknown, "
            "not empty.") from err
    except TimeoutError as err:
        raise IedbError(
            f"{table}: timed out after {timeout}s. Answer unknown, not empty."
        ) from err
    except http.client.IncompleteRead as err:
        raise IedbError(
            f"{table}: the connection ended after {len(err.partial)} bytes with "
            f"{err.expected} still expected — truncated, not empty.") from err
    except (http.client.HTTPException, OSError) as err:
        raise IedbError(
            f"{table}: the transfer failed ({type(err).__name__}: {err}). "
            "Answer unknown, not empty.") from err

    if status not in (200, 206):
        raise IedbError(f"{table}: unexpected HTTP {status} from {arrived}")
    # Not merely the host: the path and the query too. A chain that leaves IEDB
    # and comes back to a *different* IEDB query ends on the right host with the
    # wrong answer, and `[]` from someone else's query is not your empty result.
    _assert_arrived_at(table, url, arrived)
    # The media type itself, parameters stripped: the live header is
    # `application/json; charset=utf-8`, and `startswith` would also accept
    # `application/jsonx`, which is a different type.
    if content_type.split(";")[0].strip().lower() != "application/json":
        raise IedbError(
            f"{table}: served {content_type!r}, not JSON — an error page is not "
            f"an empty result. First bytes: {body[:120]!r}")
    if content_range is None:
        raise IedbError(
            f"{table}: no Content-Range header, so a page cannot be told from "
            "the whole set")

    try:
        rows = json.loads(body)
    except json.JSONDecodeError as err:
        raise IedbError(
            f"{table}: body is not valid JSON ({err}) — truncated or an error "
            f"page, not an empty result. {len(body)} bytes received.") from err
    if not isinstance(rows, list):
        raise IedbError(
            f"{table}: expected a JSON array, got {type(rows).__name__}: "
            f"{str(rows)[:300]}")

    first, last, total = content_range_parts(content_range)
    if total is None:
        raise IedbError(
            f"{table}: asked for count=exact and got Content-Range "
            f"{content_range!r} with no total. Without it a short page is "
            "indistinguishable from the whole set.")

    # What the server says it served, from the positions — not from len(rows),
    # which is what a truncated body would have us believe. The positions are
    # checked against each other and against the total first: `2-1/2` ends
    # before it starts and otherwise computes a served count of 0, and `0-1/1`
    # claims two rows of a one-row result.
    if first is not None:
        if last < first:
            raise IedbError(f"{table}: Content-Range {content_range!r} ends "
                            "before it starts")
        if last >= total:
            raise IedbError(
                f"{table}: Content-Range {content_range!r} puts the last row at "
                f"position {last} in a result of {total} rows. The positions and "
                "the total contradict each other, so neither can be trusted.")
        if first != offset:
            raise IedbError(
                f"{table}: asked for rows from offset {offset} and the server "
                f"answered {content_range!r}. The window moved, so paging on "
                "from here would duplicate or skip rows.")
    elif total > offset:
        raise IedbError(
            f"{table}: Content-Range {content_range!r} withholds the positions "
            f"while declaring {total} matching rows, so none arrived and "
            f"{total - offset} are outstanding at offset {offset}. That is the "
            "limit=0 answer, not an empty result.")
    served = 0 if first is None else last - first + 1
    if len(rows) != served:
        raise IedbError(
            f"{table}: {len(rows)} rows in the body against {served} declared "
            f"by Content-Range {content_range!r}. A body that ends on a "
            "complete row is still truncated.")

    asked = max(min(limit, total - offset), 0)
    if served > asked:
        raise IedbError(
            f"{table}: served {served} rows for limit={limit} at offset="
            f"{offset} with a declared total of {total} — more than was asked "
            "for, so the bound was not applied.")
    # An empty page beside outstanding rows is a failure, not an empty result,
    # and it is refused above: served can only be 0 when the positions are
    # withheld, which the `elif` already rejects whenever rows are outstanding.
    # A `served < asked` page with rows in it is the page cap — a valid short
    # answer, and the caller pages on from offset + served.
    return rows, total


def _assert_arrived_at(table, sent, arrived):
    """Refuse a response that answers a different question from the one asked."""
    want = urllib.parse.urlsplit(sent)
    got = urllib.parse.urlsplit(arrived)
    # The scheme as well as the host. A same-host hop from https to http is
    # still a different channel, and the answer arrives unprotected.
    if (got.scheme, got.netloc) != (API_SCHEME, API_HOST):
        raise IedbError(f"{table}: redirected off {API_SCHEME}://{API_HOST}, "
                        f"arrived at {arrived}")
    if got.path != want.path:
        raise IedbError(
            f"{table}: asked {want.path} and arrived at {got.path} — the "
            "server answered a different table.")
    # keep_blank_values, or an added `&qualitative_measure=` drops out of both
    # sides of the comparison and an extra filter arrives unnoticed.
    if (urllib.parse.parse_qs(got.query, keep_blank_values=True)
            != urllib.parse.parse_qs(want.query, keep_blank_values=True)):
        raise IedbError(
            f"{table}: the query changed in transit. Sent {want.query!r}, "
            f"arrived at {got.query!r} — these rows answer a different filter.")


class _RefuseOffHostRedirects(urllib.request.HTTPRedirectHandler):
    """Check every hop, not just where the chain stops.

    urllib reports only the final URL, so a chain that steps off IEDB and back
    on again looks identical to no redirect at all at the end of it.
    """

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        hop = urllib.parse.urlsplit(newurl)
        if (hop.scheme, hop.netloc) != (API_SCHEME, API_HOST):
            raise IedbError(
                f"redirect hop left {API_SCHEME}://{API_HOST}: "
                f"{req.full_url} -> {newurl}. Answer unknown, not empty.")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


OPENER = urllib.request.build_opener(_RefuseOffHostRedirects)


def iedb_rows(table, filters=None, select=None, order=None, page=1000,
              cap=20000, timeout=90):
    """Every row matching the filter, refusing to start if there are too many.

    Pages on a unique order, then checks the result against the declared total
    twice: the number of rows, and the number of *distinct* ordering-key values.
    A non-unique order can hand back one row twice in place of one it dropped,
    and the row count alone cannot see that.

    What those two checks establish: the rows collected are as many as the
    server declared and no key among them repeats. What they do NOT establish
    is a snapshot. If the table is rebuilt between pages so that the total
    stays put — one row added and one removed — paging across the two versions
    returns distinct keys adding up to the declared total, and this function
    accepts it. Treat the result as "every row the server showed while this
    was running", not "the table as it stood at one instant". When the
    distinction matters, read api_metrics.creation_date before and after and
    refuse the result if it moved.
    """
    key = ROW_KEY.get(table) if order is None else order.split(".", 1)[0].strip()
    if key is None:
        raise IedbError(
            f"no unique row key is known for {table!r}. Pass order= naming a "
            "column that is unique in it; paging on a non-unique order can "
            "duplicate and omit rows at once.")
    order = order or key
    if select is not None and key not in [f.strip() for f in select.split(",")]:
        raise IedbError(
            f"select must include the ordering key {key!r}, or the paged result "
            "cannot be checked for duplicates and omissions.")
    page = min(page, PAGE_CAP)

    rows, total = iedb_page(table, filters, select, limit=min(page, cap),
                            order=order, timeout=timeout)
    if total > cap:
        raise IedbError(
            f"{table}: the filter matches {total} rows, above the cap of {cap}. "
            "Narrow it, or raise cap deliberately — IEDB holds millions of assays.")
    while len(rows) < total:
        more, again = iedb_page(table, filters, select,
                                limit=min(page, total - len(rows)),
                                offset=len(rows), order=order, timeout=timeout)
        if again != total:
            raise IedbError(
                f"{table}: total moved from {total} to {again} between pages — "
                "the search tables were rebuilt under the query. Restart it.")
        rows.extend(more)
    if len(rows) != total:
        raise IedbError(
            f"{table}: collected {len(rows)} rows against a declared {total}")
    distinct = len({row[key] for row in rows})
    if distinct != total:
        raise IedbError(
            f"{table}: {total} rows declared and {len(rows)} collected, but "
            f"only {distinct} distinct {key} values. order={order!r} is not a "
            "total order here, so a page boundary returned a row twice and "
            "dropped the rows it stood in for.")
    return rows


def outcome_counts(rows, field="qualitative_measure"):
    """Count rows by assay outcome, refusing anything outside IEDB's vocabulary."""
    counts = dict.fromkeys(OUTCOMES, 0)
    for row in rows:
        value = row[field]      # indexed, not .get() — a key miss is a schema
                                # change and must not read as a null outcome
        if value not in counts:
            raise IedbError(
                f"assay outcome {value!r} is outside IEDB's five-value "
                "vocabulary — the schema has changed, do not summarise this")
        counts[value] += 1
    return counts


def describe(counts, what="assays"):
    """One line that cannot be read as 'these are all epitopes'.

    The counts are *recorded assay outcomes*, which is the only thing any of
    these tables holds. "N positive" on a set of mhc_search rows is not N
    epitopes and not N immune responses; it is N assays whose recorded result
    was positive, and describe_by names which assays they were.
    """
    positive = sum(counts[k] for k in POSITIVE)
    total = positive + counts["Negative"]
    grades = ", ".join(f"{k}={counts[k]}" for k in POSITIVE if counts[k]) or "none"
    return (f"{total} {what}: {positive} recorded positive ({grades}), "
            f"{counts['Negative']} recorded negative")


def describe_by(rows, field, what="assays", split_on=None):
    """One describe() line per distinct value of `field`, for the assay type.

    `mhc_search` mixes MHC binding with ligand elution and presentation, and
    the outcome column cannot tell them apart: a positive is a positive
    *binding* measurement or a positive *presentation* assay, which are
    different claims. The assay type is in `assay_names`, so carrying that
    field into the output is what makes a positive readable. `split_on="|"`
    keeps only IEDB's first segment, the measurement type, where the full
    string is too fine-grained.
    """
    groups = {}
    for row in rows:
        value = row[field]
        if split_on and isinstance(value, str):
            value = value.split(split_on, 1)[0]
        groups.setdefault(value, []).append(row)
    return [f"{value}: {describe(outcome_counts(group), what)}"
            for value, group in sorted(groups.items(),
                                       key=lambda item: str(item[0]))]


ALLELE_NAME_RE = re.compile(
    r"^(?P<locus>[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+?)\*?"
    r"(?P<family>\d{2,3}):?(?P<protein>\d{2,3})(?::\d{2,3})*[A-Z]?$")


def allele_like_pattern(name):
    """A PostgREST `ilike` pattern matching IEDB's spelling of this allele.

    PostgREST reads `*` as `%` and `_` as a single character, so the literal
    asterisk in an allele name can only be matched by an underscore. Returns
    None for anything that is not a two-field-or-longer allele name. The
    pattern keeps only the first two fields, so it finds names at a *lower*
    resolution than the one asked for — a suggestion, not an equivalence.
    """
    parts = ALLELE_NAME_RE.match(name.strip())
    if parts is None:
        return None
    return f"{parts['locus']}_{parts['family']}:{parts['protein']}"


def check_allele(name, table="tcell_search", timeout=90):
    """Confirm an allele string exists in IEDB before a zero can mean anything.

    Returns the row count for the allele alone, ignoring every other filter.
    Raises, with the nearest two-field names IEDB does hold, when it is absent.
    """
    _rows, total = iedb_page(table, {"mhc_allele_name": f"eq.{name}"},
                             select="structure_id", limit=1, timeout=timeout)
    if total > 0:
        return total
    pattern = allele_like_pattern(name)
    suggestions = []
    if pattern:
        hits, _n = iedb_page(table, {"mhc_allele_name": f"ilike.{pattern}"},
                             select="mhc_allele_name", limit=5, timeout=timeout)
        suggestions = sorted({row["mhc_allele_name"] for row in hits})
    raise IedbError(
        f"allele {name!r} has no rows in {table} at all, so a zero-row result "
        "under it says nothing about epitopes. "
        + (f"IEDB holds {suggestions} at two-field resolution — check whether "
           "that is the same molecule before substituting it."
           if suggestions else
           "No near spelling found either — check it against IEDB's own "
           "allele vocabulary before reporting an absence."))
MODULE
cat > try_iedb.py <<'PY'
import json
import sys
import urllib.request

from iedb_api import (IedbError, OUTCOMES, PAGE_CAP, POSITIVE, check_allele,
                      describe, describe_by, iedb_page, iedb_rows,
                      outcome_counts)

failures = []


def check(label, condition, detail=""):
    print(("PASS " if condition else "FAIL ") + label + (f" — {detail}" if detail else ""))
    if not condition:
        failures.append(label)


def total(table, filters=None, key="structure_id"):
    _rows, n = iedb_page(table, filters, select=key, limit=1)
    return n


def split(table, filters=None, key="structure_id"):
    """(five outcome counts, independently counted row total) for a filter.

    Nothing in this program prints a row count for an assay table without the
    outcome split beside it, and the two halves are counted separately so the
    sum is a check rather than a restatement. A filter that matches nothing
    needs no five further requests: every refinement of an empty set is empty.
    """
    rows = total(table, filters, key)
    if rows == 0:
        return dict.fromkeys(OUTCOMES, 0), 0
    counts = {o: total(table, {**(filters or {}), "qualitative_measure": f"eq.{o}"},
                       key) for o in OUTCOMES}
    return counts, rows


def raw_probe(url, timeout=90):
    """A probe that records the whole answer, not one header of it.

    The page cap and the limit=0 behaviour are claims about a particular
    response, so a check on `Content-Range` alone passes on a zero-byte body
    served as HTML from a different URL. This returns where it arrived, what it
    was served as, and what was in it.
    """
    request = urllib.request.Request(
        url, headers={"Accept": "application/json", "Prefer": "count=exact"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return {"url": response.url, "status": response.status,
                "type": response.headers.get("Content-Type", "").split(";")[0].strip(),
                "range": response.headers.get("Content-Range"),
                "body": response.read()}


def openapi_columns(timeout=90):
    """Every table's column names, read from the API's own schema document.

    Which tables carry an outcome column has to be read from IEDB rather than
    restated from this program's constants. Deriving the set of outcome-bearing
    tables from the same tuple it is then compared against is a check that
    cannot fail: it would pass unchanged if a table gained or lost the column.
    """
    request = urllib.request.Request(
        "https://query-api.iedb.org/",
        headers={"Accept": "application/openapi+json"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        if response.status != 200:
            raise SystemExit(f"openapi: HTTP {response.status} — the schema was "
                             "not read, so the column check cannot run")
        media = response.headers.get("Content-Type", "").split(";")[0].strip()
        if media.lower() != "application/openapi+json":
            raise SystemExit(f"openapi: served {media!r}, not the schema")
        document = json.loads(response.read())
    definitions = document.get("definitions")
    if not isinstance(definitions, dict) or not definitions:
        raise SystemExit("openapi: no 'definitions' object — the schema could "
                         "not be read, so the column check cannot run")
    return {name: set(body.get("properties", {}))
            for name, body in definitions.items()}


# 1. The service's own declared totals, and an independent exact count of each
#    table — with the outcome split of every table that records an outcome,
#    because a bare row count is the summary this page exists to prevent.
metrics, n_tables = iedb_page(
    "api_metrics", select="search_table_name,record_count,creation_date", limit=50)
declared = {r["search_table_name"]: r["record_count"] for r in metrics}
check("api_metrics names the eight search tables",
      n_tables == 8 and set(declared) == {
          "epitope_search", "antigen_search", "tcell_search", "bcell_search",
          "mhc_search", "tcr_search", "bcr_search", "reference_search"},
      f"{n_tables} rows: {sorted(declared)}")

key = {"tcell_search": "tcell_id", "bcell_search": "bcell_id",
       "mhc_search": "elution_id", "epitope_search": "structure_id",
       "tcr_search": "receptor_group_id", "bcr_search": "receptor_group_id",
       "antigen_search": "parent_source_antigen_id",
       "reference_search": "reference_id"}
ASSAY_TABLES = ("tcell_search", "bcell_search", "mhc_search")
ARRAY_TABLES = ("epitope_search", "tcr_search", "bcr_search", "antigen_search",
                "reference_search")
ANY_POSITIVE = "{" + ",".join(POSITIVE) + "}"
ALL_OUTCOMES = "{" + ",".join(OUTCOMES) + "}"

# Three tables record one scalar outcome per row; the other five aggregate
# every outcome recorded against the record into an ARRAY, so their split is a
# set of overlapping membership counts rather than five disjoint ones. The
# three assay tables need no separate premise: their five counts are checked
# against an independently counted row total, and a null or a sixth value
# would show up as a sum that falls short of it. An array column has no such
# arithmetic, so its premise is measured on its own — and measured FIRST,
# because `with_negative + with_positive - rows` is the size of the
# intersection only while every row carries a nonempty array drawn from the
# five. With one null array among the records it is simply a wrong number, and
# printing it before the premise is tested prints a figure the next check then
# refuses.


def array_counts(table):
    """Premise then membership counts for a table whose outcomes are an array."""
    row_key = key[table]
    counts = {
        "rows": total(table, key=row_key),
        "nulls": total(table, {"qualitative_measures": "is.null"}, row_key),
        "empty": total(table, {"qualitative_measures": "eq.{}"}, row_key),
        "outside": total(table, {"qualitative_measures":
                                 f"not.cd.{ALL_OUTCOMES}"}, row_key),
    }
    counts["sound"] = not (counts["nulls"] or counts["empty"]
                           or counts["outside"])
    if counts["sound"]:
        counts["negative"] = total(
            table, {"qualitative_measures": "cs.{Negative}"}, row_key)
        counts["positive"] = total(
            table, {"qualitative_measures": f"ov.{ANY_POSITIVE}"}, row_key)
        counts["negative_only"] = total(table, {
            "and": f"(qualitative_measures.cs.{{Negative}},"
                   f"qualitative_measures.not.ov.{ANY_POSITIVE})"}, row_key)
        counts["no_positive"] = total(
            table, {"qualitative_measures": f"not.ov.{ANY_POSITIVE}"}, row_key)
        # The same filter against {Negative} alone, so that a zero above is a
        # live measurement rather than a filter that always answers zero.
        counts["control"] = total(
            table, {"qualitative_measures": "not.cd.{Negative}"}, row_key)
    return counts


def array_line(counts):
    """The membership split, or the reason there is no split to print."""
    if not counts["sound"]:
        return (f"NO SPLIT: {counts['nulls']} null, {counts['empty']} empty and "
                f"{counts['outside']} out-of-vocabulary outcome arrays, so "
                "membership counts are not a split of this table and none is "
                "printed")
    return (f"{counts['negative']} carry a Negative, {counts['positive']} carry "
            f"a positive, {counts['negative_only']} a Negative and no positive, "
            f"{counts['negative'] + counts['positive'] - counts['rows']} both")


# mhc_search is the one assay table whose outcome column cannot be read on its
# own: a positive is a positive binding measurement or a positive presentation
# assay, and which it was lives in `assay_names`. The two categories are IEDB's
# own assay-name prefixes; "neither prefix" is counted too, so the three
# partition the filter and their sum is a check rather than a restatement.
ASSAY_TYPE = {
    "ligand presentation": {"assay_names": "like.ligand presentation*"},
    "qualitative binding": {"assay_names": "like.qualitative binding*"},
    "neither prefix": {"and": '(assay_names.not.like."ligand presentation*",'
                              'assay_names.not.like."qualitative binding*")'},
}


def by_assay_type(filters=None):
    """One mhc_search outcome split per recorded assay-name category."""
    return {name: split("mhc_search", {**(filters or {}), **extra}, "elution_id")
            for name, extra in ASSAY_TYPE.items()}


def type_line(types):
    return " | ".join(f"{name}: {describe(counts, 'rows')}"
                      for name, (counts, _rows) in types.items())


arrays = {table: array_counts(table) for table in ARRAY_TABLES}
for table in ARRAY_TABLES:
    check(f"{table}'s outcome arrays are all nonempty and hold only IEDB's five "
          "values, which is what makes its membership counts a split of it",
          arrays[table]["sound"],
          f"{arrays[table]['nulls']} null, {arrays[table]['empty']} empty, "
          f"{arrays[table]['outside']} outside the five")

counted_rows, splits = {}, {}
mhc_types = by_assay_type()
for table, record_count in sorted(declared.items()):
    if table in ASSAY_TABLES:
        splits[table], counted_rows[table] = split(table, key=key[table])
        detail = (describe(splits[table], f"{table} rows")
                  + f"; declared {record_count}")
        if table == "mhc_search":
            detail += "; by recorded assay type — " + type_line(mhc_types)
        check(f"counted {table} equals the figure IEDB declares for it, and its "
              "five outcome values sum to the same number",
              counted_rows[table] == record_count
              and sum(splits[table].values()) == record_count, detail)
    else:
        counted_rows[table] = arrays[table]["rows"]
        check(f"counted {table} equals the figure IEDB declares for it",
              counted_rows[table] == record_count,
              f"counted {counted_rows[table]}, declared {record_count}; its "
              "outcomes are an aggregated array, and of those records "
              + array_line(arrays[table]))
measured = counted_rows["tcell_search"]
per_outcome = splits["tcell_search"]
check("the three assay-type categories cover mhc_search exactly and each one's "
      "five outcomes sum to its own row count, so no mhc_search positive is "
      "reported without saying whether it was binding or presentation",
      sum(rows for _c, rows in mhc_types.values()) == counted_rows["mhc_search"]
      and all(sum(counts.values()) == rows
              for counts, rows in mhc_types.values()),
      f"the three sum to {sum(rows for _c, rows in mhc_types.values())} against "
      f"{counted_rows['mhc_search']}")

# 2. Which tables carry an outcome column, read from the API's own schema
#    rather than restated from the constants above — the form of the check
#    that can actually fail.
columns = openapi_columns()
scalar = {t for t in declared if "qualitative_measure" in columns.get(t, ())}
arrayed = {t for t in declared if "qualitative_measures" in columns.get(t, ())}
stray = sorted(c for t in declared for c in columns.get(t, ())
               if c.startswith("qualitative")
               and c not in ("qualitative_measure", "qualitative_measures"))
check("IEDB's schema gives the three assay tables a scalar qualitative_measure "
      "and the other five an aggregated qualitative_measures array, with no "
      "other outcome column anywhere in the eight",
      set(declared) <= set(columns) and scalar == set(ASSAY_TABLES)
      and arrayed == set(ARRAY_TABLES) and not stray,
      f"scalar: {sorted(scalar)}; array: {sorted(arrayed)}; other "
      f"qualitative* columns: {stray}")

# 3. Outcome vocabulary is closed and complete, in every outcome-bearing table
#    and in both directions: no nulls, and nothing outside the five.
for table in ASSAY_TABLES:
    detail = (f"{splits[table]} sums to {sum(splits[table].values())} against "
              f"{counted_rows[table]}")
    if table == "mhc_search":
        # The same three categories again, because this line prints an
        # mhc_search positive count and no such count goes out on its own.
        detail += "; by recorded assay type — " + type_line(mhc_types)
    check(f"the five outcomes partition {table} exactly",
          sum(splits[table].values()) == counted_rows[table], detail)
    nulls = total(table, {"qualitative_measure": "is.null"}, key[table])
    check(f"no {table} row has a null outcome", nulls == 0, f"{nulls} nulls")
for table in ARRAY_TABLES:
    counts = arrays[table]
    check(f"no {table} outcome array holds a value outside IEDB's five, and "
          "that filter is doing work rather than always answering zero",
          counts["sound"] and counts["control"] == counts["positive"],
          f"outside the five: {counts['outside']}; " + (
              f"outside {{Negative}} alone: {counts['control']}, against "
              f"{counts['positive']} records carrying a positive"
              if counts["sound"] else array_line(counts)))

check("Negative is the largest single outcome class in tcell_search",
      per_outcome["Negative"] > max(per_outcome[k] for k in POSITIVE),
      f"Negative={per_outcome['Negative']}, "
      f"largest positive grade={max(per_outcome[k] for k in POSITIVE)}")

# 4. The epitope-level figure, derived here with the array semantics handled.
#    `sound` is re-read rather than assumed: the arithmetic below is a claim
#    about the intersection only while the premise above held, so when it did
#    not the figures are not printed at all.
epitopes = arrays["epitope_search"]
records = counted_rows["epitope_search"]
if epitopes["sound"]:
    with_negative = epitopes["negative"]
    with_positive = epitopes["positive"]
    negative_only = epitopes["negative_only"]
    no_positive = epitopes["no_positive"]
    check("the outcome arrays overlap, so the membership counts cannot be summed",
          with_negative + with_positive > records,
          f"{with_negative} with a negative + {with_positive} with a positive "
          f"against {records} records, so "
          f"{with_negative + with_positive - records} are in both")
    check("negative-only equals no-positive, because no record lacks an outcome",
          negative_only == no_positive and negative_only + with_positive == records,
          f"negative-only {negative_only}, no-positive {no_positive}, "
          f"with-positive {with_positive}, records {records}")
else:
    check("the epitope-level membership figures are derivable", False,
          "the outcome arrays do not cover epitope_search, so neither the "
          "mixed-outcome count nor the negative-only figure is computed")

# 5. A peptide that is in IEDB and is not an epitope. Values, not shapes.
assays = iedb_rows("tcell_search", {"structure_id": "eq.1116911"},
                   select="tcell_id,qualitative_measure,assay_names,pubmed_id,"
                          "source_organism_name,host_organism_name,linear_sequence",
                   order="tcell_id")
check("structure 1116911 is SKRDAKNNAAKLAVDKLLGY from vaccinia virus strain WR",
      # `bool(assays) and` first: all() over an empty list is True, so without
      # it an empty result would pass this check vacuously. The organism string
      # is compared whole — `startswith` also accepts a different strain label.
      bool(assays)
      and {r["linear_sequence"] for r in assays} == {"SKRDAKNNAAKLAVDKLLGY"}
      and {r["source_organism_name"] for r in assays} == {
          "Vaccinia virus WR (Vaccinia virus (strain WR))"},
      str(sorted({(r["linear_sequence"], r["source_organism_name"]) for r in assays})))
counts = outcome_counts(assays)
check("every assay recorded for it is Negative",
      counts["Negative"] == 2 and sum(counts[k] for k in POSITIVE) == 0,
      str(counts))
check("its assay ids, assay type, host and reference are the measured ones",
      sorted(r["tcell_id"] for r in assays) == [9187844, 9187879]
      and {r["pubmed_id"] for r in assays} == {"32747299"}
      and {r["assay_names"] for r in assays} == {"IFNg release|ELISPOT"}
      and {r["host_organism_name"] for r in assays} == {"Homo sapiens (human)"},
      str(sorted((r["tcell_id"], r["pubmed_id"], r["assay_names"],
                  r["host_organism_name"]) for r in assays)))

for table in ("bcell_search", "mhc_search"):
    zero, n = split(table, {"structure_id": "eq.1116911"}, key[table])
    check(f"{table} genuinely holds nothing for it (empty, not failed)", n == 0,
          describe(zero, f"{table} rows"))

# 6. SIINFEKL: three structures for one sequence, and the unmodified one has negatives.
structures = iedb_rows(
    "epitope_search", {"linear_sequence": "eq.SIINFEKL"},
    select="structure_id,linear_sequence,e_modification,qualitative_measures",
    order="structure_id")
check("the sequence SIINFEKL resolves to three epitope structures, all carrying "
      "that exact sequence",
      len(structures) == 3
      and {r["linear_sequence"] for r in structures} == {"SIINFEKL"},
      str([(r["structure_id"], r["linear_sequence"]) for r in structures]))
bare = [r for r in structures if r["e_modification"] is None]
check("exactly one is unmodified, and it is structure 58560; the other two are "
      "the side-chain and biotin forms",
      len(bare) == 1 and bare[0]["structure_id"] == 58560
      and {(r["structure_id"], r["e_modification"]) for r in structures
           if r["e_modification"] is not None} == {
               (114230, "Side chain modification"), (422946, "Biotin|BIOT")},
      str([(r["structure_id"], r["e_modification"]) for r in structures]))
check("its aggregated outcomes include Negative",
      "Negative" in bare[0]["qualitative_measures"],
      str(bare[0]["qualitative_measures"]))

negatives = iedb_rows(
    "tcell_search", {"structure_id": "eq.58560", "qualitative_measure": "eq.Negative"},
    select="tcell_id,structure_id,qualitative_measure", order="tcell_id")
siinfekl, siinfekl_rows = split("tcell_search", {"structure_id": "eq.58560"},
                                "tcell_id")
check("every row of the SIINFEKL negative query really is a negative assay "
      "against structure 58560, and they are that many of its whole assay set",
      bool(negatives)
      and {r["structure_id"] for r in negatives} == {58560}
      and {r["qualitative_measure"] for r in negatives} == {"Negative"}
      and len(negatives) == siinfekl["Negative"]
      and sum(siinfekl.values()) == siinfekl_rows,
      f"{len(negatives)} rows, structures "
      f"{sorted({r['structure_id'] for r in negatives})}, within "
      + describe(siinfekl, "T cell assays for structure 58560"))

# The other two tables for the same structure, with the assay type: a positive
# in mhc_search is binding or presentation, and the outcome cannot say which.
for table, row_key in (("bcell_search", "bcell_id"), ("mhc_search", "elution_id")):
    other = iedb_rows(table, {"structure_id": "eq.58560"},
                      select=f"{row_key},qualitative_measure,assay_names",
                      order=row_key)
    kinds = describe_by(other, "assay_names", "rows", split_on="|")
    check(f"{table} holds rows for structure 58560 that are outside the T cell "
          "count, and every one of them carries an outcome and an assay type",
          bool(other) and sum(outcome_counts(other).values()) == len(other)
          and all(r["assay_names"] for r in other),
          describe(outcome_counts(other), f"{table} rows") + f"; {len(kinds)} "
          f"assay types: {kinds}")

# 7. HLA punctuation: the wrong spelling returns a real, successful, useless zero.
right_rows, right = iedb_page("mhc_search", {"mhc_allele_name": "eq.HLA-A*02:01"},
                              select="structure_id,mhc_allele_name", limit=5)
allele_split, allele_rows = split("mhc_search",
                                  {"mhc_allele_name": "eq.HLA-A*02:01"},
                                  "elution_id")
# With the assay type, not just the outcome: this is an mhc_search count, and
# an unqualified positive here is binding or presentation and the outcome
# cannot say which.
allele_types = by_assay_type({"mhc_allele_name": "eq.HLA-A*02:01"})
check("HLA-A*02:01 matches mhc_search rows that carry exactly that allele name, "
      "and its recorded assay types cover them exactly",
      right > 0 and bool(right_rows) and allele_rows == right
      and sum(allele_split.values()) == right
      and sum(rows for _c, rows in allele_types.values()) == right
      and all(sum(counts.values()) == rows
              for counts, rows in allele_types.values())
      and {r["mhc_allele_name"] for r in right_rows} == {"HLA-A*02:01"},
      describe(allele_split, "mhc_search rows under HLA-A*02:01")
      + "; by recorded assay type — " + type_line(allele_types)
      + f"; names {sorted({r['mhc_allele_name'] for r in right_rows})}")
for wrong in ("HLA-A*0201", "HLA-A02:01", "hla-a*02:01", "HLA-A*02:01:01"):
    zero, n = split("mhc_search", {"mhc_allele_name": f"eq.{wrong}"}, "elution_id")
    check(f"{wrong} returns a successful zero, not an error", n == 0,
          describe(zero, "rows"))

check("check_allele accepts the correctly punctuated allele",
      check_allele("HLA-A*02:01") == total(
          "tcell_search", {"mhc_allele_name": "eq.HLA-A*02:01"}, "tcell_id"),
      "")
for wrong in ("HLA-A*0201", "HLA-A02:01", "hla-a*02:01", "HLA-A*02:01:01"):
    try:
        check_allele(wrong)
    except IedbError as err:
        check(f"check_allele refuses {wrong} and names the two-field spelling",
              "HLA-A*02:01" in str(err), str(err)[-60:])
    else:
        check(f"check_allele refuses {wrong} and names the two-field spelling",
              False, "returned a count instead of raising")

# 8. How much of tcell_search carries no allele-level restriction at all, and
#    what those assays recorded — a restriction count is still an assay count.
categories = {
    "null": {"mhc_allele_name": "is.null"},
    "human": {"mhc_allele_name": "eq.human"},
    "class only": {"mhc_allele_name": "like.*class*"},
}
parts, part_splits = {}, {}
for name, filters in categories.items():
    part_splits[name], parts[name] = split("tcell_search", filters, "tcell_id")
    check(f"the {name} restriction category's five outcomes sum to its row count",
          sum(part_splits[name].values()) == parts[name],
          describe(part_splits[name], f"{name} assays"))
union_split, unresolved = split("tcell_search", {
    "or": "(mhc_allele_name.is.null,mhc_allele_name.eq.human,"
          "mhc_allele_name.like.*class*)"}, "tcell_id")
check("the three unresolved-restriction categories are disjoint and are the "
      "majority of tcell_search",
      sum(parts.values()) == unresolved and unresolved > measured / 2
      and sum(union_split.values()) == unresolved
      and all(sum(part_splits[n][o] for n in categories) == union_split[o]
              for o in OUTCOMES),
      describe(union_split, "assays with no allele-level restriction")
      + f", {unresolved / measured:.1%} of {measured}; the three categories sum "
      f"to {sum(parts.values())} and agree with the union outcome by outcome")

# The same rows, not merely the same number of them: `mhc_allele_name=eq.human`
# and the two HLA class restrictions select one set, and equal cardinalities
# would not show that. Both symmetric differences have to be empty, and the
# null side is counted explicitly because `neq.human` skips nulls in SQL.
both = total("tcell_search", {"and": '(mhc_allele_name.eq.human,or(mhc_restriction'
             '.eq."HLA class I",mhc_restriction.eq."HLA class II"))'}, "tcell_id")
human_not_class = total("tcell_search", {
    "and": '(mhc_allele_name.eq.human,mhc_restriction.not.in.'
           '("HLA class I","HLA class II"))'}, "tcell_id")
class_not_human = total("tcell_search", {
    "and": '(mhc_allele_name.neq.human,mhc_restriction.in.'
           '("HLA class I","HLA class II"))'}, "tcell_id")
class_null_allele = total("tcell_search", {
    "and": '(mhc_allele_name.is.null,mhc_restriction.in.'
           '("HLA class I","HLA class II"))'}, "tcell_id")
check("mhc_allele_name=human and the two HLA class restrictions are the same "
      "rows, by symmetric difference and not by equal counts",
      both == parts["human"] and human_not_class == 0
      and class_not_human == 0 and class_null_allele == 0,
      f"intersection {both} against {parts['human']} human rows; human without "
      f"the class labels {human_not_class}, class labels without human "
      f"{class_not_human} (plus {class_null_allele} with a null allele name)")

# 9. The raw API really does answer limit=0 with [] beside a nonzero total, which is
#    what the client-side limit guard exists to stop. Asserted, not assumed —
#    and asserted on the response's own identity, because a zero-byte body
#    served as HTML from somewhere else also carries no rows.
ZERO_URL = "https://query-api.iedb.org/tcell_search?select=tcell_id&limit=0"
zero_probe = raw_probe(ZERO_URL)
check("limit=0 really returns an empty body beside a nonzero declared total",
      zero_probe["url"] == ZERO_URL and zero_probe["status"] == 206
      and zero_probe["type"] == "application/json"
      and zero_probe["body"].strip() == b"[]"
      and zero_probe["range"] == f"*/{measured}",
      f"arrived {zero_probe['url']} as {zero_probe['status']} "
      f"{zero_probe['type']!r}, Content-Range {zero_probe['range']!r}, body "
      f"{zero_probe['body'][:20]!r}")

# 10. The page cap is real, and a capped page is a short page, not a truncated one.
#    The rows are counted, not just the header and not just the length of
#    whatever the body parsed to: `len(x) == 10000` is true of a JSON object
#    with 10,000 keys and of a 10,000-character JSON string as well as of
#    10,000 rows, and all three arrive with the expected Content-Range. So the
#    body has to be a LIST, of rows carrying the column that was selected and
#    nothing else, with 10,000 distinct ids among them.
CAP_URL = (f"https://query-api.iedb.org/tcell_search?select=tcell_id"
           f"&limit={PAGE_CAP + 5000}")
cap_probe = raw_probe(CAP_URL, timeout=180)
parsed = json.loads(cap_probe["body"]) if cap_probe["type"] == "application/json" else None
cap_rows = parsed if isinstance(parsed, list) else []
cap_ids = {row["tcell_id"] for row in cap_rows
           if isinstance(row, dict) and set(row) == {"tcell_id"}
           and isinstance(row["tcell_id"], int)}
check(f"a limit above {PAGE_CAP} is capped by the server, which says so in the "
      f"range and delivers exactly {PAGE_CAP} tcell_search rows",
      cap_probe["url"] == CAP_URL and cap_probe["status"] == 206
      and cap_probe["type"] == "application/json"
      and cap_probe["range"] == f"0-{PAGE_CAP - 1}/{measured}"
      and len(cap_rows) == PAGE_CAP and len(cap_ids) == PAGE_CAP,
      f"asked for {PAGE_CAP + 5000}, arrived {cap_probe['url']} as "
      f"{cap_probe['status']} {cap_probe['type']!r}, Content-Range "
      f"{cap_probe['range']!r}, {len(cap_probe['body'])} bytes holding a "
      f"{type(parsed).__name__} of {len(cap_rows)} rows with {len(cap_ids)} "
      "distinct tcell_id and no other column")
page, page_total = iedb_page("tcell_search", select="tcell_id", limit=PAGE_CAP,
                             order="tcell_id")
check("a full-cap page comes back whole and declares the total behind it",
      len(page) == PAGE_CAP and page_total == measured
      and len({r["tcell_id"] for r in page}) == PAGE_CAP,
      f"{len(page)} rows of {page_total}, "
      f"{len({r['tcell_id'] for r in page})} distinct ids")
after, _n = iedb_page("tcell_search", select="tcell_id", limit=5,
                      offset=PAGE_CAP, order="tcell_id")
first_ids = {r["tcell_id"] for r in page}
after_ids = {r["tcell_id"] for r in after}
check("paging on from the cap returns the NEXT rows, not the same ones again",
      len(after) == 5 and len(after_ids) == 5 and not (after_ids & first_ids)
      and min(after_ids) > max(first_ids),
      f"{len(after)} rows {sorted(after_ids)} against a first page ending at "
      f"{max(first_ids)}")

# 11. The cross-context trap, demonstrated rather than asserted: structure 394
#     lists HLA-A*02:01 and a positive outcome in its epitope row, and its only
#     HLA-A*02:01 assay is Negative.
aggregate, n_394 = iedb_page("epitope_search", {"structure_id": "eq.394"},
                             select="structure_id,linear_sequence,"
                                    "mhc_allele_names,qualitative_measures",
                             limit=1)
check("structure 394 is AAQRRGRIGRNPSQV and its epitope row lists HLA-A*02:01 "
      "beside positive outcomes",
      (n_394, len(aggregate)) == (1, 1)
      and aggregate[0]["linear_sequence"] == "AAQRRGRIGRNPSQV"
      and sorted(aggregate[0]["mhc_allele_names"]) == [
          "HLA-A*02:01", "HLA-A24", "HLA-B*07:02", "HLA-DRA*01:01/DRB1*15:01",
          "HLA-DRB1*03:01", "HLA-DRB1*04:01", "HLA-DRB1*15:01"]
      and sorted(aggregate[0]["qualitative_measures"]) == [
          "Negative", "Positive", "Positive-High"],
      str(aggregate))
assays_394 = iedb_rows("tcell_search", {"structure_id": "eq.394"},
                       select="tcell_id,qualitative_measure,mhc_allele_name,"
                              "mhc_class", order="tcell_id")
pairs_394 = sorted((r["mhc_allele_name"], r["qualitative_measure"])
                   for r in assays_394)
check("its eight T cell assays are the measured ones, allele by outcome",
      pairs_394 == sorted([
          ("HLA-A*02:01", "Negative"), ("HLA-A24", "Negative"),
          ("HLA-B*07:02", "Negative"), ("HLA-DRA*01:01/DRB1*15:01", "Positive"),
          ("HLA-DRB1*03:01", "Negative"), ("HLA-DRB1*04:01", "Negative"),
          ("HLA-DRB1*15:01", "Positive"), ("HLA-DRB1*15:01", "Positive-High")]),
      describe(outcome_counts(assays_394), "T cell assays") + f"; {pairs_394}")
under_394 = [r for r in assays_394 if r["mhc_allele_name"] == "HLA-A*02:01"]
positive_394 = [r for r in assays_394 if r["qualitative_measure"] in POSITIVE]
check("the only HLA-A*02:01 assay against it is Negative, and all three "
      "positives are class II — the aggregate's two arrays pair neither way",
      len(under_394) == 1
      and outcome_counts(under_394)["Negative"] == 1
      and len(positive_394) == 3
      and {r["mhc_class"] for r in positive_394} == {"II"}
      and {r["mhc_class"] for r in under_394} == {"I"},
      f"under HLA-A*02:01: "
      + str([(r["tcell_id"], r["mhc_class"], r["qualitative_measure"])
             for r in under_394])
      + "; positives: "
      + str(sorted((r["mhc_allele_name"], r["mhc_class"])
                   for r in positive_394)))
mhc_394, n_mhc_394 = split("mhc_search", {"structure_id": "eq.394"}, "elution_id")
check("and it has no mhc_search row at all, so no binding or presentation "
      "evidence is standing behind those positives either",
      n_mhc_394 == 0, describe(mhc_394, "mhc_search rows"))

# 12. Guards refuse what would otherwise read as 'no epitopes found'.
for label, kwargs in (
        ("limit=0 is refused before it can return [] beside a nonzero total",
         {"limit": 0}),
        ("a non-integer limit is refused rather than silently dropped",
         {"limit": "100"}),
        (f"a limit above the {PAGE_CAP}-row page cap is refused rather than "
         "coming back short",
         {"limit": PAGE_CAP + 1}),
        ("offset without order is refused before the gateway 400s",
         {"limit": 1, "offset": 10})):
    try:
        iedb_page("tcell_search", select="tcell_id", **kwargs)
    except IedbError as err:
        check(label, True, str(err)[:70])
    else:
        check(label, False, "no IedbError raised")

try:
    iedb_rows("tcell_search", {"qualitative_measure": "eq.Negative"},
              select="tcell_id", order="tcell_id", cap=100)
except IedbError as err:
    check("iedb_rows refuses to pull a result set above its cap",
          "above the cap of 100" in str(err) and str(per_outcome["Negative"]) in str(err),
          str(err)[:80])
else:
    check("iedb_rows refuses to pull a result set above its cap",
          False, "pulled 365k rows without complaining")

try:
    iedb_rows("tcell_search", {"structure_id": "eq.1116911"},
              select="qualitative_measure", order="tcell_id")
except IedbError as err:
    check("iedb_rows refuses a select that omits the ordering key, because the "
          "paged result could not then be checked for duplicates",
          "ordering key" in str(err), str(err)[:70])
else:
    check("iedb_rows refuses a select that omits the ordering key, because the "
          "paged result could not then be checked for duplicates",
          False, "no IedbError raised")

try:
    iedb_page("no_such_table", select="x", limit=1)
except IedbError as err:
    check("a 404 raises instead of reporting no epitopes",
          "404" in str(err) and "not empty" in str(err), str(err)[:90])
else:
    check("a 404 raises instead of reporting no epitopes", False, "no IedbError")

try:
    iedb_page("tcell_search", {"qualitative_measure": "bogus.Positive"},
              select="tcell_id", limit=1)
except IedbError as err:
    check("a malformed filter raises instead of reporting no epitopes",
          "400" in str(err), str(err)[:90])
else:
    check("a malformed filter raises instead of reporting no epitopes", False, "no IedbError")

try:
    outcome_counts([{"qualitative_measure": "Weakly positive"}])
except IedbError as err:
    check("an outcome outside the vocabulary raises", True, str(err)[:70])
else:
    check("an outcome outside the vocabulary raises", False, "no IedbError")

try:
    outcome_counts([{"renamed_column": "Positive"}])
except BaseException as err:        # noqa: BLE001 - the type is the assertion
    # KeyError specifically: that is what indexing the column gives. Switching to
    # .get() would raise IedbError from the vocabulary check instead, which is still
    # a refusal but no longer pins how the column is read.
    check("a renamed outcome column raises KeyError, so the column is indexed",
          isinstance(err, KeyError), f"got {type(err).__name__}: {err}")
else:
    check("a renamed outcome column raises KeyError, so the column is indexed",
          False, "no exception raised")

print()
print(f"{len(failures)} failed" if failures else "all checks passed")
sys.exit(1 if failures else 0)
PY
python3 try_iedb.py
```

**Expect.** All 74 lines `PASS` and exit status 0.

*Invariants* — a failure means this page is wrong, not that IEDB moved:

- **Every result set this program reports is reported with its outcome split, and every
  `mhc_search` one with its recorded assay type beside it.** The three scalar assay
  tables arrive as five counts and their sum, checked against an independently counted
  row total. The five tables whose outcome column is an array arrive as membership
  counts instead, and only after the premise that makes those counts a split of the
  table has been measured; where it fails, the figures are not computed at all and the
  line says so. Every `mhc_search` figure also carries IEDB's own assay-name categories,
  because a positive there is binding or presentation and the outcome cannot say which.
  **What is deliberately not split, named rather than left to be found:** the eight rows
  of `api_metrics`, which is IEDB's table-of-tables and carries no outcome column at
  all; the row counts of a *page* in the cap and paging probes — `10000 rows`, `5
  rows` — which measure the transport of a `tcell_id`-only projection and make no claim
  about a result; the zeros and set differences in the symmetric-difference check, which
  have no outcomes because they have no rows, their one nonzero figure being the same
  161,219 printed with its split two checks above; and the counts quoted inside a
  guard's own refusal message, which name the filter they were counted under. A bare
  row count anywhere else in this output is a defect in the block.
- `api_metrics` has exactly eight rows naming the eight search tables, and an
  independent `Prefer: count=exact` on each equals the `record_count` it declares.
- **Which tables carry an outcome column is read from IEDB's own OpenAPI schema**, not
  restated from the program's constants: the three assay tables declare a scalar
  `qualitative_measure`, the other five declare the `qualitative_measures` array, no
  table declares both, and no table declares any other `qualitative*` column. A check
  that derived the outcome-bearing set from the same tuple it compared against would
  pass whatever the schema said — and in fact all four of the tables an earlier version
  of this page called outcome-free do carry the array.
- The five outcome values partition `tcell_search`, `bcell_search` and `mhc_search`
  exactly; **no row in any of the eight tables has a null outcome**, and none of the
  five array columns holds an empty array. No outcome array holds a value outside the
  five, asked as `not.cd.{the five}` in each of the five tables and checked against the
  same filter over `{Negative}` alone so that it is a live test rather than a constant
  zero. Those facts together are what make "no positive assay" the same set as "a
  negative assay and no positive one"; the block derives the 829,427 figure from the
  array filters rather than quoting it, and checks both halves of that equality.
- The outcome arrays overlap: 1,014,377 records carry a negative and 2,105,927 carry a
  positive against 2,935,354 records, so 184,950 are in both counts and the membership
  counts cannot be added up.
- Structure 1116911 is `SKRDAKNNAAKLAVDKLLGY` from `Vaccinia virus WR (Vaccinia virus
  (strain WR))` — the whole string, compared whole, because `startswith` also accepts a
  different strain label. Every assay against it is `Negative`, its two assay ids are
  9187844 and 9187879, both are `IFNg release|ELISPOT` in `Homo sapiens (human)`, and
  both are PMID 32747299.
- `SIINFEKL` resolves to three epitope structures, **each carrying that exact
  sequence**; exactly one is unmodified and it is 58560; the other two are 114230
  (`Side chain modification`) and 422946 (`Biotin|BIOT`). The negative-assay query
  returns rows that are all `Negative` and all against 58560 — the outcome and the
  structure are asserted on the rows themselves, not inferred from a count above zero.
- `HLA-A*02:01` matches rows **that carry exactly that allele name**, which is what a
  count alone cannot tell you — 258,439 `mhc_search` rows, 247,632 of them positive and
  10,807 negative, and those 258,439 split by recorded assay type into 227,607
  `ligand presentation`, 9,886 `qualitative binding` and 20,946 under neither prefix,
  each with its own five outcome counts summing to its own row count. Mis-punctuated
  allele strings return `HTTP 200` with zero rows rather than an error, which is why a
  zero is not an answer on its own, and `check_allele` refuses each of the four while
  naming `HLA-A*02:01` as what IEDB holds at two-field resolution.
- Null, `human` and class-only restrictions are disjoint, sum to their union outcome by
  outcome as well as in total, and are the majority of `tcell_search`. `eq.human` and
  the two `mhc_restriction` class labels select **the same rows**, which is checked as a
  symmetric difference in both directions — the null-allele side counted separately,
  because `neq.human` does not match nulls — and not as two equal counts.
- The 10,000-row page cap is real and is read as a cap: `limit=15000` returns
  `Content-Range: 0-9999/581363` **and a body that is a JSON array of exactly 10,000
  rows, each carrying `tcell_id` and nothing else, with 10,000 distinct ids among
  them** — from the URL that was asked for and served as JSON. The probe checks the
  arrival and the delivery, because a zero-byte HTML body can carry the right range, and
  it checks the rows rather than a length: `len(x) == 10000` is also true of a JSON
  object with 10,000 keys and of a 10,000-character JSON string, and both of those
  arrive with the right range too. A full-cap page comes back whole beside the much
  larger total with 10,000 distinct ids, and paging on from `offset=10000` returns ids
  **disjoint from** that page rather than the same rows again.
- Structure 394 carries `HLA-A*02:01` and two positive values in its `epitope_search`
  arrays while its only `HLA-A*02:01` assay is `Negative`; the block asserts both
  aggregate arrays whole, the eight (allele, outcome) pairs, that the one `HLA-A*02:01`
  assay is negative and class I, that all three positives are class II, and that
  `mhc_search` holds nothing for it at all. A positive under the queried allele, a class
  I positive, or an aggregate that does not list the allele beside a positive, each
  fails it.
- Every guard raises rather than returning an empty list: a non-positive or
  non-integer `limit`, a `limit` above the page cap, `offset` without `order`, a 404
  table, a malformed filter, a filter above `iedb_rows`'s cap, a `select` that omits
  the ordering key, an unknown outcome value, and a renamed outcome column — the last
  as a `KeyError` specifically, which is what pins the outcome column as indexed rather
  than read with `.get`. A genuine no-match still returns normally: `bcell_search` and
  `mhc_search` report zero rows for structure 1116911 without raising, which is what
  keeps the guards from being over-eager.

The guards this block cannot reach need a server that misbehaves, a transfer that
breaks, or an archive that lies. They were tested against in-process fakes instead,
each case built with the thing **present and wrong** rather than missing:

- `iedb_rows` raises when the declared total changes between pages, and nothing here
  can make IEDB rebuild its search tables mid-query.
- `iedb_page` raises when the returned `Content-Range` positions do not start at the
  offset asked for — the guard that stops a server answering `0-0/2` for both page
  requests and handing back the same row twice as a complete set. It also refuses
  `2-1/4` at `offset=2`, which ends before it starts, and `*/581363` beside an empty
  body, which is the `limit=0` answer.
- `iedb_page` raises when the body carries fewer rows than the positions declare, and
  accepts a short page the positions *do* account for. That distinction is what makes a
  10,000-row cap a valid answer and a cut-off stream a failure.
- The arrival check refuses a **same-host hop from `https` to `http`** and a query that
  arrives with an added blank filter, neither of which changes the host. An
  `IncompleteRead` part-way through a body becomes `IedbError`, and
  `application/jsonx` is not JSON.
- `fetch_export` refuses a `Content-Disposition` naming `not_tcell_full.zip.backup`, one
  naming the file only in an `x-filename` parameter, one whose `filename` and
  `filename*` name different files, an arrival at another `file_name` on the same host,
  a CRC-valid archive holding only `readme.txt`, a `.gz` 200 kB long whose last eight
  bytes — its CRC and length trailer — are missing, a body shorter than its own
  `Content-Length`, and an `IncompleteRead` mid-download. It **accepts** both spellings
  of a correct name, including `filename*=UTF-8''tcell_full.zip` and its
  percent-encoded and RFC 2231 continuation forms. On every refusal an existing archive
  is left byte-identical and only the scratch file is removed, and the scratch name is
  unique per call, so a second writer taking the predictable `<name>.part` path cannot
  get its bytes promoted.
- The CSV checker refuses `*/7` beside a header-only file, `0-1/1`, 1,001 rows for
  `limit=1000`, `text/csvx`, a body that ends inside a quoted field, a row short of its
  columns, a size that disagrees with `Content-Length`, a `302` in the chain, and a
  **zero-byte `200`**; it accepts a `103` ahead of the `200`, a genuine one-newline
  zero, a header-only body declaring `*/0`, and the 497-row whole result. A refusal
  leaves the destination file as it was and removes both scratch files. The commit
  itself was failed on purpose, with a `PermissionError` on the destination directory:
  the checker reports nothing, the old file stays, and both scratch files go.
- **Two overlapping refreshes were run against one header path**, the second landing
  between the first's `curl` and its checker. With the fixed `iedb_data/siinfekl.headers`
  of the previous version, a complete 2-of-2 result was reported as *"the first 2 rows of
  860 matching"* — the other run's declared total, with the row count and the byte length
  agreeing so nothing else noticed. With `mktemp` per run, the same pair reports
  *"that is the whole result: 2 matched, 2 arrived"*.
- The manifest block refuses a `206`, an arrival at `export_data_v3.php?subset=tcell`,
  an entry resolving to `http://www.iedb.org` or to another host, and a list whose
  sentinel has been renamed; it **accepts** today's 44 relative entries and the same
  list rewritten root-relative or as absolute HTTPS URLs, which the previous string
  comparison refused.
- `openapi_columns` refuses a `203` and a `206` — the rest of 2xx, which `urlopen` does
  not raise on — a schema served as `application/json`, and a document with no
  `definitions` object or an empty one; it accepts a `200` carrying definitions.
- The outcome-array premise was broken with one null array in `epitope_search`: the
  block then prints **no** membership split, no mixed-outcome count and no
  negative-only figure, and fails with the reason. Before this, it printed a `PASS`
  carrying the split, flagged the null afterwards, and printed a mixed-outcome count
  that was one too low.

Each guard was then **removed and the case re-run**, because a mutation that misses
looks exactly like a guard that does not fire. Re-measured on 2026-12-20, **22 branches
removed one at a time**, each with the rest of the program intact.

**Nineteen are load-bearing**: with the branch out, the case is accepted. A total that
moved from four to three between pages reads as a complete set of four; the row at
position 0 stands in for the row asked for at offset 1; `2-1/4` at `offset=2` returns
`([], 4)`; `*/581363` beside `[]` returns `([], 581363)`; 5,000 rows of a promised
10,000 read as a whole page; 1,001 rows arrive for `limit=1000` in both programs; an
`http` arrival and an added blank filter pass; `application/jsonx` parses as JSON and
`text/csvx` as CSV; a `302` in the chain stops counting; a body shorter than its
`Content-Length` and a body one row short of `0-2/3` both read as complete; a valid
archive served as `not_tcell_full.zip.backup`, as `x-filename`, or with a disagreeing
`filename*` is promoted over yesterday's copy; the header-only CSV prints `0 data rows
... of 7 matching`; `0-1/1` beside two data rows is promoted; and a zero-byte `200`
prints `that is the whole result: 0 matched, 0 arrived` and replaces the previous CSV
with nothing. Moving the CSV commit back behind the print reproduces the other half of
that one: with a `PermissionError` at `os.replace`, stdout announces a complete result,
the old file stays, and both scratch files leak.

**Three removals are caught somewhere else, and are reported as such rather than counted
as refusals.** In `iedb_page`, `last >= total` removed still refuses `0-1/1` beside two
rows, through `served > asked`. In the CSV checker, the quote-parity guard removed still
refuses a body that ends inside a quoted field, because `csv.reader(strict=True)` will
not parse it — *"the body does not parse as CSV (unexpected end of data)"* — so it is a
clearer diagnosis rather than an extra refusal; and the ragged-row guard removed leaves
an uncaught `IndexError`, a non-zero exit but not a refusal anyone would want to read.
One guard is load-bearing only on the right case: `last < first` removed still refuses
`2-1/2` at `offset=0`, through `first != offset`, which is why that case is stated at
`offset=2`, where the inverted range starts where the caller asked and nothing else
refuses it.

**An earlier version of this page put the withheld-positions branch in that second
group, and said the quote-parity guard was load-bearing. Both were backwards, and both
are corrected here.** Removed from `iedb_page`, `[]` beside
`Content-Range: */6` comes back as `([], 6)` — a declared total of six reported as an
empty result, with nothing else refusing it. That branch is load-bearing in both
programs, and in the CSV checker so is `last >= total`: removed there, `0-1/1` beside
two data rows is accepted and the file promoted.

The cap case was also confirmed live: a request for 15,000 rows came back as 10,000
with `0-9999/581363` and 224,727 bytes holding 10,000 distinct-id rows, was accepted,
and was paged on from. If you change these functions, re-check them the same way.

**Coverage, counted rather than sampled.** The programs on this page hold 152 assertion
and refusal sites between them — 77 `raise`, 23 `fail()` and 52 `check()`, counted from
their syntax trees rather than from a list anyone kept by hand. (`report()`'s
`raise SystemExit(0)` is the success exit and is not counted; the 52 `check()` sites
print 74 lines, because some sit in loops.) **151 were exercised**, by the live run
above and by the fixtures described here. The one that was not is `iedb_rows`'s
post-loop `collected != total`: each page adds at most `total - len(rows)` rows, and a
page carrying more than was asked for is refused inside `iedb_page` first — shown rather
than assumed, by removing `served > asked` and watching 1,001 rows arrive for
`limit=1000` — so that line cannot fire while the inner guard stands. It is kept as a
loop post-condition and not counted as protection.

*Observed values, 2026-12-20, search tables built 2026-12-14* — a mismatch here is
drift to investigate:

- `tcell_search` 581,363 rows — 216,075 positive, 365,288 (62.8%) `Negative`;
  `bcell_search` 1,701,188 — 457,301 / 1,243,887 (73.1%); `mhc_search` 6,466,509 —
  5,862,541 / 603,968 (9.3%); `epitope_search` 2,935,354 records, 829,427 of them with a
  negative assay and no positive assay. The other four tables carry the same aggregated
  outcome array, and the figure after the slash is how many of their records have a
  negative and no positive: `tcr_search` 202,630 / 690, `antigen_search` 107,767 /
  18,719, `reference_search` 27,273 / 130, `bcr_search` 5,940 / 0.
- `mhc_search` by recorded assay type: `ligand presentation` 5,640,071 rows
  (5,614,839 `Positive`, 1,445 `Positive-High`, 7 `Positive-Intermediate`, 171
  `Positive-Low`, 23,609 `Negative`), `qualitative binding` 98,236 (48,603 / 3,824 /
  2,350 / 4,027 / 39,432) and neither prefix 728,202 (41,592 / 49,868 / 44,364 / 51,451
  / 540,927). The three sum to 6,466,509 and each one's five sum to its own total.
- `SIINFEKL` (58560): 497 T cell assays, 482 positive and 15 `Negative`; plus 24
  `bcell_search` rows, all `Positive`, and 112 `mhc_search` rows, 97 positive and 15
  `Negative`, none of them in that count.
- `HLA-A*02:01`: 258,439 `mhc_search` rows — 247,632 positive, 10,807 `Negative`; by
  recorded assay type, 227,607 `ligand presentation` (227,421 / 9 / 7 / 17 / 153),
  9,886 `qualitative binding` (4,639 / 576 / 389 / 605 / 3,677) and 20,946 under
  neither prefix (2,788 / 4,736 / 3,155 / 3,290 / 6,977). Plus 39,957 `tcell_search`
  rows.
- SARS-CoV-2 × `HLA-A*02:01` in `tcell_search`: 4,929 assays, 2,905 positive and 2,024
  `Negative`.
- No allele-level restriction in `tcell_search`: 138,207 null + 161,219 `human` +
  46,654 class-only = 346,080, which is 59.5%, and 260,295 of those 346,080 are
  `Negative`.
- Structure 394: 8 T cell assays, 3 positive and 5 `Negative`, 0 `mhc_search` rows.
- A raw `limit=0` answers `206` with `[]` and `Content-Range: */581363`. The block
  asserts this against the live service rather than taking it on trust, because it is
  the behaviour the client-side limit guard exists to stop. If IEDB starts rejecting
  `limit=0` this check fails and the guard becomes belt-and-braces rather than
  load-bearing — drift, not a defect.
- `limit=15000` answers `0-9999/581363` with 224,727 bytes holding 10,000 rows, each
  `{"tcell_id": <int>}` and nothing else, all 10,000 ids distinct. If IEDB raises or
  lowers that cap, the two cap checks fail; the paging code keeps working either way,
  because it reads the positions the server returns rather than assuming the number.
- A CSV pull that genuinely matches nothing answers `200`, `text/csv; charset=utf-8`,
  `Content-Range: */0` and `Content-Length: 1` — a body of one newline and no header
  row at all. **One byte, not zero.** If IEDB starts emitting a header for zero rows,
  the checker accepts that too; those two shapes are a pass and a zero-byte body is not.
- The bulk-export manifest answers `200`, `text/plain;charset=UTF-8`, chunked, and
  lists 44 entries, every one of them a relative `downloader.php?file_name=doc/…` that
  resolves to `https://www.iedb.org`. `downloader.php` serves `tcell_full.zip` with
  `Content-Disposition: attachment; filename=tcell_full.zip` and
  `Content-Type: application/x-unknown`, chunked and with no `Content-Length`.
- IEDB's OpenAPI document declares 39 tables holding 1,342 columns. Of the eight search
  tables, `tcell_search`, `bcell_search` and `mhc_search` declare `qualitative_measure`
  (86, 85 and 85 columns) and the other five declare `qualitative_measures`
  (`epitope_search` 84, `tcr_search` 87, `bcr_search` 87, `antigen_search` 85,
  `reference_search` 86). If a table gains or loses the column, the schema check fails.
