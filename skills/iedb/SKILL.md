---
name: iedb
description: Query the Immune Epitope Database for experimentally measured T cell, B cell and MHC epitopes — peptide, HLA restriction, assay and outcome. IEDB records non-reactive results, so a record in it is not an epitope; answers always carry the outcome.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.1.0
tags: [public-data, epitopes, mhc, antibody, tcr]
covers: [epitope, T cell epitope, B cell epitope, MHC, HLA, HLA-A*02:01, MHC class I, MHC class II, MHC binding, MHC ligand elution, peptide, antigen, antibody, immunogenicity, vaccine design, neoantigen, anti-drug antibody, TCR, BCR, ELISPOT, tetramer, negative assay, non-reactive, SARS-CoV-2, influenza, tuberculosis, allergen, autoimmunity, human, mouse]
papers: [PMID:43006132, PMID:39558162]
access: [open]
datasets: [https://query-api.iedb.org/api_metrics, "https://query-api.iedb.org/tcell_search?structure_id=eq.1116911&select=tcell_id,qualitative_measure,pubmed_id", "https://query-api.iedb.org/epitope_search?linear_sequence=eq.SIINFEKL&select=structure_id,e_modification", "https://query-api.iedb.org/mhc_search?mhc_allele_name=eq.HLA-A%2A02%3A01&select=structure_id&limit=1", https://www.iedb.org/export_data_v3.php]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-20
  against: IEDB query API search tables built 2026-12-14T17.28.59 / tcell_full.zip dated 2026-12-15 / Python 3.14.6, standard library only
  executed: 10
  unverified: 0
  uncounted_reason: Seven of the 17 fenced code blocks are fragments rather than standalone programs - four make up iedb_api.py (the request helper, then iedb_rows, then outcome_counts and describe, then the allele helpers), one continues the SIINFEKL example from the block above it, one is the two-line call of fetch_export defined in the block above it, and one is the BULK_EXPORT_CAVEAT string. All seven ran as part of the program they belong to. Of the 10 counted programs, six import iedb_api.py (built from the four fragments, and the Try it block writes a copy that is AST-identical to them) and four stand alone - the CSV pull with its own checker, the export manifest, fetch_export with its call, and the bulk CSV parse.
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

| table | rows | of which `Negative` | share |
|---|---|---|---|
| `tcell_search` | 581,363 | 365,288 | 62.8% |
| `bcell_search` | 1,701,188 | 1,243,887 | 73.1% |
| `mhc_search` | 6,466,509 | 603,968 | 9.3% |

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

The outcome vocabulary is exactly five values and it is never null — verified by
counting nulls in all four outcome-bearing tables (0 in each, and 0 empty arrays in
`epitope_search`, whose column is an array) and by summing the five values back to
`tcell_search`'s total:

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
  peptide bound the molecule, or was recovered from it. It records nothing about a T
  cell or an antibody response; whether one followed is a separate question, and these
  rows cannot answer it.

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

API_HOST = "query-api.iedb.org"
API = f"https://{API_HOST}"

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
    if not content_type.startswith("application/json"):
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
    # which is what a truncated body would have us believe.
    served = 0 if first is None else last - first + 1
    if first is not None and first != offset:
        raise IedbError(
            f"{table}: asked for rows from offset {offset} and the server "
            f"answered {content_range!r}. The window moved, so paging on from "
            "here would duplicate or skip rows.")
    if served < 0:
        raise IedbError(f"{table}: Content-Range {content_range!r} ends before "
                        "it starts")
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
    if served < asked and served == 0:
        raise IedbError(
            f"{table}: served no rows while the declared total of {total} "
            f"leaves {asked} to come at offset {offset}. An empty page beside "
            "outstanding rows is a failure, not an empty result.")
    # served < asked with served > 0 is the page cap: a valid short page. The
    # caller pages on from offset + served.
    return rows, total


def _assert_arrived_at(table, sent, arrived):
    """Refuse a response that answers a different question from the one asked."""
    want = urllib.parse.urlsplit(sent)
    got = urllib.parse.urlsplit(arrived)
    if got.netloc != API_HOST:
        raise IedbError(f"{table}: redirected off the API, arrived at {arrived}")
    if got.path != want.path:
        raise IedbError(
            f"{table}: asked {want.path} and arrived at {got.path} — the "
            "server answered a different table.")
    if urllib.parse.parse_qs(got.query) != urllib.parse.parse_qs(want.query):
        raise IedbError(
            f"{table}: the query changed in transit. Sent {want.query!r}, "
            f"arrived at {got.query!r} — these rows answer a different filter.")


class _RefuseOffHostRedirects(urllib.request.HTTPRedirectHandler):
    """Check every hop, not just where the chain stops.

    urllib reports only the final URL, so a chain that steps off IEDB and back
    on again looks identical to no redirect at all at the end of it.
    """

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl).netloc != API_HOST:
            raise IedbError(
                f"redirect hop left the API: {req.full_url} -> {newurl}. "
                "Answer unknown, not empty.")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


OPENER = urllib.request.build_opener(_RefuseOffHostRedirects)
```

Every branch reports *unknown*, never *none*. Three of them are worth naming:

- **The truncation floor** is the body checked against the positions the server
  returned, not against `limit`. A response cut short mid-stream usually still parses
  and still ends on a complete row; only `len(rows)` against `last - first + 1` catches
  it, and the same comparison lets a 10,000-row cap through as the valid short page it
  is.
- **The arrival check is on the path and the query, not just the host.** A chain that
  leaves IEDB and comes back to a *different* IEDB query ends on the right host with
  the wrong answer, and someone else's `[]` is not your empty result. Every hop is
  checked as it happens, because urllib reports only where the chain stopped.
- **A truncated transfer raises `IedbError`, not a bare `IncompleteRead`.** A body that
  ends early after valid `[]` bytes, and a `503` whose own error body is cut off, are
  both real failures; if they escape as `http.client` exceptions, a caller's
  `except IedbError` misses them and the failure surfaces somewhere that reads it as
  absence.

The `HTTPError` branch was exercised against a live `404` (an unknown table) and a live
`400` (a malformed filter). **Throttling was never encountered**: across several
hundred requests on 2026-12-20 — the `Try it` block alone makes about eighty, and it
was run three times — none was refused for rate. That is a statement about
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
    """One line that cannot be read as 'these are all epitopes'."""
    positive = sum(counts[k] for k in POSITIVE)
    total = positive + counts["Negative"]
    grades = ", ".join(f"{k}={counts[k]}" for k in POSITIVE if counts[k]) or "none"
    return (f"{total} {what}: {positive} positive ({grades}), "
            f"{counts['Negative']} negative")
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
  161,219 — the same rows, under the ontology label rather than the display string.
  `mhc_allele_name=eq.HLA class I` matches nothing.
- **Class II DQ and DP restrictions are stored as the paired molecule.**
  `HLA-DQA1*03:01/DQB1*03:02` matches 1,113 T cell assays; either chain alone matches
  nothing. `HLA-DRB1*15:01` is single-chain and matches 4,204.

### Most T cell rows name no specific allele

This is the one easiest to get wrong, and the honest figure is larger than it looks.
Counted on `tcell_search` on 2026-12-20, three disjoint categories carry **no
allele-level restriction**:

| `mhc_allele_name` | rows | what it means |
|---|---|---|
| null | 138,207 | the restriction was not recorded at all |
| `human` | 161,219 | the restricting molecule is human and nothing narrower is recorded — the ontology label behind `mhc_restriction` = `HLA class I` or `HLA class II` |
| matches `*class*`, e.g. `H2-d class II`, `ELA-A1 class I` | 46,654 | resolved to a haplotype and a class, not to an allele |

Their union, counted in one query as
`or=(mhc_allele_name.is.null,mhc_allele_name.eq.human,mhc_allele_name.like.*class*)`,
is **346,080 of 581,363 — 59.5%**. The three counts sum to the union exactly, so they
do not overlap.

**No specific allele is the majority of the table.** Filtering on a named allele
therefore discards more rows than it keeps, and an allele-filtered count is a floor,
not a census. (A separate 25.3% — 147,057 rows — is the share where
`mhc_allele_resolution` is null; that is a different column and a smaller set, and it
is not the share without an allele name.)

## Worked example — deriving the epitope-level figure

`epitope_search` carries `qualitative_measures` as an **array** — every outcome ever
recorded against that structure, in any context. A structure tested positive under one
allele and negative under another appears in *both* membership counts, so the counts
below overlap and must not be added up:

```python
from iedb_api import iedb_page, POSITIVE

ANY_POSITIVE = "{" + ",".join(POSITIVE) + "}"


def count(filters):
    _rows, total = iedb_page("epitope_search", filters,
                             select="structure_id", limit=1)
    return total


records = count({})
no_array = count({"qualitative_measures": "is.null"})
empty_array = count({"qualitative_measures": "eq.{}"})
with_negative = count({"qualitative_measures": "cs.{Negative}"})
with_positive = count({"qualitative_measures": f"ov.{ANY_POSITIVE}"})
negative_only = count({
    "and": f"(qualitative_measures.cs.{{Negative}},"
           f"qualitative_measures.not.ov.{ANY_POSITIVE})"})
no_positive = count({"qualitative_measures": f"not.ov.{ANY_POSITIVE}"})

print(f"{records} epitope records")
print(f"  {with_negative} have at least one Negative assay")
print(f"  {with_positive} have at least one positive assay")
print(f"  {with_negative + with_positive - records} are in both counts (mixed)")
print(f"  {negative_only} have a Negative assay and no positive assay")
print(f"  {no_array} carry no outcome array, {empty_array} carry an empty one")

# "No positive assay" is only the same set as "negative-only" because nothing
# has an absent or empty outcome array. Assert that; do not assume it.
if no_array or empty_array:
    raise SystemExit(
        f"{no_array + empty_array} records carry no recorded outcome, so "
        "'no positive assay' is not the same set as 'a negative assay and no "
        "positive one'. Count them apart before calling anything negative-only.")
if negative_only != no_positive:
    raise SystemExit(f"negative-only {negative_only} against no-positive "
                     f"{no_positive}; the array filters disagree")
print(f"{negative_only} of {records} ({negative_only / records:.1%}) have been "
      "tested and never recorded a positive assay")
```

On 2026-12-20: 2,935,354 records, 1,014,377 with a negative assay, 2,105,927 with a
positive one, **184,950 in both**, and **829,427 with a negative assay and no positive
assay**. `cs.` is array containment and `ov.` is array overlap; `not.ov.{the four
positive values}` is the only way to ask "nothing positive was ever recorded here",
and it is equal to the negative-only count only because no record has an absent or
empty array. Both of those are zero today and the block refuses to proceed if either
moves.

## Worked example — every T cell assay for one peptide

`SIINFEKL` is the canonical model epitope. Asking for it exposes two traps at once.

```python
from iedb_api import iedb_page, iedb_rows, outcome_counts, describe

structures = iedb_rows(
    "epitope_search", {"linear_sequence": "eq.SIINFEKL"},
    select="structure_id,structure_descriptions,e_modification,qualitative_measures",
    order="structure_id")
print(f"{len(structures)} epitope structures carry the sequence SIINFEKL")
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

for table, row_key in (("bcell_search", "bcell_id"), ("mhc_search", "elution_id")):
    _rows, n = iedb_page(table, {"structure_id": f"eq.{structure_id}"},
                         select=row_key, limit=1)
    print(f"{n} {table} rows for this structure are outside that count")
```

On 2026-12-20 that printed 497 T cell assays — 449 `Positive`, 8 `Positive-High`,
1 `Positive-Intermediate`, 24 `Positive-Low` and **15 `Negative`**, including an
`IFNg release|ELISPOT` in HPV-16 E7 transgenic mice (PMID 19180468) and a
`cytotoxicity|51 chromium` in C57BL/6 (PMID 7483809). The best-characterised epitope in
immunology has fifteen published non-responses, and the context is what separates them.

The last loop is the scope, printed rather than assumed: the same structure also carries
**24 `bcell_search` rows and 112 `mhc_search` rows**, and none of them is in the 497.
"Every assay for SIINFEKL" is three queries, not one, and the three are not the same
kind of claim — see the binding-against-recognition split above.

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
and zero antibody and zero MHC assays. It is in the database and the database says it
did not work. Any answer that lists it as "an IEDB epitope" has inverted the evidence.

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
    print(f"{outcome:24s} {counts[outcome]}")

if sum(counts.values()) != declared:
    raise SystemExit(
        f"the five outcomes sum to {sum(counts.values())} while the same "
        f"filters with no outcome condition declare {declared}. Either a sixth "
        "outcome value exists or one of these filters does not mean what it "
        "reads — do not report the breakdown.")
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
from iedb_api import POSITIVE, describe, iedb_page, iedb_rows, outcome_counts

ALLELE = "HLA-A*02:01"
STRUCTURE = 394                      # AAQRRGRIGRNPSQV, West Nile virus

aggregate, _n = iedb_page("epitope_search", {"structure_id": f"eq.{STRUCTURE}"},
                          select="structure_id,linear_sequence,mhc_allele_names,"
                                 "qualitative_measures", limit=1)
row, = aggregate
print(row["linear_sequence"])
print("  alleles listed:", row["mhc_allele_names"])
print("  outcomes listed:", row["qualitative_measures"])
print(f"  {ALLELE} is among them: {ALLELE in row['mhc_allele_names']}")
print(f"  a positive outcome is among them: "
      f"{any(o in row['qualitative_measures'] for o in POSITIVE)}")

for table, row_key in (("tcell_search", "tcell_id"), ("mhc_search", "elution_id")):
    assays = iedb_rows(table, {"structure_id": f"eq.{STRUCTURE}",
                               "mhc_allele_name": f"eq.{ALLELE}"},
                       select=f"{row_key},qualitative_measure", order=row_key)
    print(f"  {table} under {ALLELE}: "
          + (describe(outcome_counts(assays), "assays") if assays
             else "no assays at all"))
```

Structure 394, `AAQRRGRIGRNPSQV` from West Nile virus, is that case. Its
`epitope_search` row lists `HLA-A*02:01` among seven alleles and `Positive` and
`Positive-High` among its outcomes. Its one `tcell_search` assay under `HLA-A*02:01` is
**Negative**, and it has no `mhc_search` row under that allele at all. Reading the whole
assay list makes it plainer: of its eight T cell assays, the three positives are all
under `HLA-DRB1*15:01` (one of them as the paired `HLA-DRA*01:01/DRB1*15:01`), and the
other five — `HLA-A*02:01`, `HLA-A24`, `HLA-B*07:02`, `HLA-DRB1*03:01` and
`HLA-DRB1*04:01` — are all negative. 91,628 `epitope_search` records list `HLA-A*02:01`
beside a positive outcome; how many of them were ever positive *under* that allele is a
question only the assay tables can answer.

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

Usage: python3 iedb_csv_check.py HEADERS CSV CURL_EXIT_STATUS

Nothing is counted until the transfer is established as a success, and no row
count is ever printed without the outcome split beside it.
"""
import collections
import csv
import os
import re
import sys

OUTCOMES = ("Positive", "Positive-High", "Positive-Intermediate",
            "Positive-Low", "Negative")
headers_path, csv_path, curl_status = sys.argv[1], sys.argv[2], int(sys.argv[3])


def fail(message):
    raise SystemExit(f"FAILED {message}.\n"
                     "The answer is unknown, not empty. Nothing was counted.")


if curl_status != 0:
    fail(f"- curl exited {curl_status}; with --fail-with-body the saved body is "
         "an error message, not data")

raw = open(headers_path, encoding="utf-8", errors="replace").read()
statuses = re.findall(r"^HTTP/[\d.]+ (\d{3})", raw, re.M)
if not statuses:
    fail("- no HTTP status line was saved, so nothing about the transfer is known")
if any(s[0] not in "23" for s in statuses):
    fail(f"- the response chain carried a non-2xx status: {statuses}")
if statuses[-1] not in ("200", "206"):
    fail(f"- the final status was {statuses[-1]}; only 200 and 206 carry rows")

final = [block for block in re.split(r"\r?\n\r?\n", raw) if block.strip()][-1]
header = {}
for line in final.splitlines()[1:]:
    if ":" in line:
        name, value = line.split(":", 1)
        header[name.strip().lower()] = value.strip()

content_type = header.get("content-type", "")
if not content_type.startswith("text/csv"):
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
    declared = 0
else:
    if int(first) != 0:
        fail(f"- the page starts at row {first}, not 0, so this file is not the "
             "beginning of the result")
    declared = int(last) - int(first) + 1

size = os.path.getsize(csv_path)
with open(csv_path, newline="", encoding="utf-8", errors="replace") as handle:
    rows = list(csv.reader(handle))
if not rows:
    fail(f"- the file is {size} bytes with no header row; a 200 with an empty "
         "body is a failure")
fields, data = rows[0], rows[1:]
if len(data) != declared:
    fail(f"- {len(data)} data rows in {size} bytes against {declared} declared "
         f"by Content-Range {content_range}; a body that ends on a complete row "
         "is still truncated")
if "qualitative_measure" not in fields:
    fail(f"- the outcome column is missing from {fields}; a count without the "
         "outcome is the one summary this resource must never produce")

column = fields.index("qualitative_measure")
counts = collections.Counter(row[column] for row in data)
unknown = sorted(set(counts) - set(OUTCOMES))
if unknown:
    fail(f"- outcome values {unknown} are outside IEDB's five-value vocabulary")

positive = sum(counts[name] for name in OUTCOMES[:4])
print(f"{len(data)} data rows of {total} matching: "
      f"{positive} positive, {counts['Negative']} negative")
print("  " + ", ".join(f"{name}={counts[name]}" for name in OUTCOMES))
PY
curl -sS --fail-with-body \
  -H "Accept: text/csv" -H "Prefer: count=exact" -D iedb_data/siinfekl.headers \
  -o iedb_data/siinfekl_tcell.csv \
  "https://query-api.iedb.org/tcell_search?structure_id=eq.58560&limit=1000&select=tcell_id,qualitative_measure,mhc_allele_name,mhc_class,assay_names,host_organism_name,pubmed_id"
curl_status=$?
python3 iedb_csv_check.py iedb_data/siinfekl.headers iedb_data/siinfekl_tcell.csv "$curl_status"
```

On 2026-12-20 that printed `497 data rows of 497 matching: 482 positive, 15 negative`
and the five-value split beneath it, against `Content-Range: 0-496/497`. The row count
never appears without the outcomes: a bare `1 data rows` for a single negative assay is
exactly the summary this resource exists to prevent.

Replayed against the failures the naive version answered `0 data rows` for, every one
now exits non-zero: a `503` with a JSON error body, a `200` with an HTML error body, a
zero-byte `200`, a truncated transfer that ends on a complete row, a `500` anywhere in
the redirect chain, a withheld total, a select with no outcome column, and a stale
header-plus-CSV pair left behind by a request that never reached the server. A genuine
no-match still passes, and still prints the outcome split — all zeros.

Count with a CSV reader, not `wc -l`. The response body has **no trailing newline**, so
`wc -l` reports 497 for a file holding a header and 497 rows — it undercounts by one,
and reconciling that against a declared total of 497 makes a complete file look like it
lost a row.

**The bulk exports, for everything.** `https://www.iedb.org/export_data_v3.php` is a
JSON manifest of every export file with its name and size — read it rather than
guessing filenames, because guessing fails *silently*:

```python
import json
import urllib.request

with urllib.request.urlopen(
        "https://www.iedb.org/export_data_v3.php", timeout=60) as response:
    manifest = json.load(response)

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

for path, url, title, size in entries(manifest["data"]):
    print(f"{path:38s} {title:34s} {size}")
```

On 2026-12-20 that listed CSV, TSV, XLSX and JSON exports per table. The sizes below
are IEDB's own, as printed in the manifest, not measured here: `tcell_full.zip` 43 MB,
`bcell_full_single_file.zip` 87 MB, `epitope_full.zip` 108 MB,
`mhc_ligand_full_single_file.zip` with its 1 GB XLSX sibling, and `iedb_public.sql.gz`
at 622 MB for the whole MySQL database.

The `url` values in the manifest are **relative** — `downloader.php?file_name=doc/…`,
not absolute — so resolve them against `https://www.iedb.org/` before fetching.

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
import os
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

DOWNLOADER = "https://www.iedb.org/downloader.php"


def fetch_export(file_name, dest_dir="iedb_data", timeout=900, min_bytes=4096):
    """Download one IEDB bulk export, refusing the silent empty answer.

    The download lands on a scratch path and is moved into place only once it
    has verified, so a failed refresh leaves a previously good archive where it
    was. Deleting the target on failure would make an outage destroy the cache.
    """
    dest = Path(dest_dir)
    dest.mkdir(parents=True, exist_ok=True)
    target = dest / file_name
    partial = dest / (file_name + ".part")
    url = f"{DOWNLOADER}?" + urllib.parse.urlencode({"file_name": f"doc/{file_name}"})
    try:
        try:
            with urllib.request.urlopen(url, timeout=timeout) as response:
                status = response.status
                arrived = response.url
                disposition = response.headers.get("Content-Disposition")
                content_type = response.headers.get("Content-Type", "")
                with open(partial, "wb") as handle:
                    while chunk := response.read(1 << 20):
                        handle.write(chunk)
        except urllib.error.HTTPError as err:
            raise RuntimeError(f"{file_name}: HTTP {err.code} — not downloaded") from err
        except urllib.error.URLError as err:
            raise RuntimeError(f"{file_name}: could not reach the downloader "
                               f"({err.reason}) — not downloaded") from err

        size = partial.stat().st_size
        if status != 200:
            raise RuntimeError(f"{file_name}: HTTP {status} from {arrived}")
        if urllib.parse.urlsplit(arrived).netloc != "www.iedb.org":
            raise RuntimeError(f"{file_name}: redirected off IEDB to {arrived}")
        # The name, not merely the presence: a header naming another file means
        # the server answered a different question from the one you asked.
        if disposition is None or file_name not in disposition:
            raise RuntimeError(
                f"{file_name}: Content-Disposition does not name it ({disposition!r}, "
                f"type {content_type!r}, {size} bytes). IEDB answers 200 with an "
                "empty body for a file it does not have — this is that, not an "
                "empty dataset.")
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
        os.replace(partial, target)      # atomic, and only after it verified
        return target, members
    except Exception:
        partial.unlink(missing_ok=True)  # the scratch copy only; never `target`
        raise
```

Two things about this function are deliberate, and both are mistakes it used to make:

- **The download lands on `<name>.part` and is moved into place only after it
  verifies.** A failed refresh must not destroy a good cache. Validating in place and
  unlinking the target on failure means one `503` deletes an archive that took minutes
  to fetch, and the next step then reads *nothing* where it should have read yesterday's
  copy. Only the scratch file is removed on failure; `target` is never touched until
  `os.replace` succeeds.
- **`testzip()`, not `namelist()`.** The central directory survives a corrupted member
  intact, so `namelist()` returns a plausible file list for an archive whose contents
  cannot be read. `testzip()` checks each member's CRC against its stored value, which
  is the only thing that catches a readable archive holding unreadable data — otherwise
  the failure surfaces part-way through a parse, hours later.

```python
path, members = fetch_export("tcell_full.zip")
print(path, path.stat().st_size, members)
```

Measured: `tcell_full.zip` arrives as 45,402,260 bytes containing one member,
`tcell_full.csv`, dated 2026-12-15 and 1,358,073,423 bytes uncompressed, and it passes
`testzip()` — so the CRC check is not refusing good archives.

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
        for row in reader:
            rows += 1
            counts[row[column]] += 1

print(rows, dict(counts))
```

That full parse returned **581,363 rows** and
`{'Positive': 186558, 'Positive-High': 5868, 'Positive-Intermediate': 5291,
'Positive-Low': 18358, 'Negative': 365288}` — identical, value for value, to the five
`Prefer: count=exact` queries against `tcell_search`. Two independent surfaces agreeing
to the row is the completeness check; a row count alone is not, because a truncated
CSV still ends on a complete row.

Cache the archives. They are rebuilt on IEDB's schedule, and `api_metrics.creation_date`
tells you when the API's copy last moved.

## Licence

Permissive for commercial use, and **conditional**. Three instruments say so, in three
places, and they are not identical. Read all three; the second is the one on the
download surface and the third is the most explicit about what the conditions are.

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
words, and nothing in 1 or 2 withdraws it. But "NIAID places no restrictions" is not
*unrestricted*: it is NIAID declining to add restrictions of its own on top of a
CC BY 4.0 grant whose conditions still apply, and the same paragraph in instrument 1
goes on to qualify it (below). Do not describe the aggregate database as unrestricted.
Describe it as **CC BY 4.0, commercial use permitted, attribution conditional**.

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
  recomputed, left as received. A redistribution that carries only the two citations is
  short of the conditions the grant is made under. (§3(a)(2) lets you meet them "in any
  reasonable manner based on the medium, means, and context", for instance by linking a
  page that carries the information — but something has to carry it.)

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
    "(CC BY 4.0 section 3(a)(1)(C)) and an indication of any changes made "
    "(section 3(a)(1)(B)). The terms "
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
(IEDB's own declared row count per search table), all eight search tables counted
exactly, and two named epitope records — structure 1116911
(`SKRDAKNNAAKLAVDKLLGY`, vaccinia virus WR, two assays and both negative) and structure
58560 (`SIINFEKL`). The data is CC BY 4.0 with commercial use granted, under the three
statements quoted above; last confirmed reachable 2026-12-20.

**Run.** Standard library only, and it provisions its own copy of `iedb_api.py` — the
same module as above, identical but for the blank lines between the four fragments, so
running this also leaves you a working one. It takes about five minutes: two of the
checks pull a full 10,000-row page and several count array columns across 2.9 million
epitope records.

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

API_HOST = "query-api.iedb.org"
API = f"https://{API_HOST}"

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
    if not content_type.startswith("application/json"):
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
    # which is what a truncated body would have us believe.
    served = 0 if first is None else last - first + 1
    if first is not None and first != offset:
        raise IedbError(
            f"{table}: asked for rows from offset {offset} and the server "
            f"answered {content_range!r}. The window moved, so paging on from "
            "here would duplicate or skip rows.")
    if served < 0:
        raise IedbError(f"{table}: Content-Range {content_range!r} ends before "
                        "it starts")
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
    if served < asked and served == 0:
        raise IedbError(
            f"{table}: served no rows while the declared total of {total} "
            f"leaves {asked} to come at offset {offset}. An empty page beside "
            "outstanding rows is a failure, not an empty result.")
    # served < asked with served > 0 is the page cap: a valid short page. The
    # caller pages on from offset + served.
    return rows, total


def _assert_arrived_at(table, sent, arrived):
    """Refuse a response that answers a different question from the one asked."""
    want = urllib.parse.urlsplit(sent)
    got = urllib.parse.urlsplit(arrived)
    if got.netloc != API_HOST:
        raise IedbError(f"{table}: redirected off the API, arrived at {arrived}")
    if got.path != want.path:
        raise IedbError(
            f"{table}: asked {want.path} and arrived at {got.path} — the "
            "server answered a different table.")
    if urllib.parse.parse_qs(got.query) != urllib.parse.parse_qs(want.query):
        raise IedbError(
            f"{table}: the query changed in transit. Sent {want.query!r}, "
            f"arrived at {got.query!r} — these rows answer a different filter.")


class _RefuseOffHostRedirects(urllib.request.HTTPRedirectHandler):
    """Check every hop, not just where the chain stops.

    urllib reports only the final URL, so a chain that steps off IEDB and back
    on again looks identical to no redirect at all at the end of it.
    """

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl).netloc != API_HOST:
            raise IedbError(
                f"redirect hop left the API: {req.full_url} -> {newurl}. "
                "Answer unknown, not empty.")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


OPENER = urllib.request.build_opener(_RefuseOffHostRedirects)


def iedb_rows(table, filters=None, select=None, order=None, page=1000,
              cap=20000, timeout=90):
    """Every row matching the filter, refusing to start if there are too many.

    Pages on a unique order, then checks the result against the declared total
    twice: the number of rows, and the number of *distinct* ordering-key values.
    A non-unique order can hand back one row twice in place of one it dropped,
    and the row count alone cannot see that.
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
    """One line that cannot be read as 'these are all epitopes'."""
    positive = sum(counts[k] for k in POSITIVE)
    total = positive + counts["Negative"]
    grades = ", ".join(f"{k}={counts[k]}" for k in POSITIVE if counts[k]) or "none"
    return (f"{total} {what}: {positive} positive ({grades}), "
            f"{counts['Negative']} negative")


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
import sys
import urllib.request

from iedb_api import (IedbError, OUTCOMES, PAGE_CAP, POSITIVE, check_allele,
                      iedb_page, iedb_rows, outcome_counts)

failures = []


def check(label, condition, detail=""):
    print(("PASS " if condition else "FAIL ") + label + (f" — {detail}" if detail else ""))
    if not condition:
        failures.append(label)


def total(table, filters=None, key="structure_id"):
    _rows, n = iedb_page(table, filters, select=key, limit=1)
    return n


# 1. The service's own declared totals, and an independent exact count of each table.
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
counted_rows = {}
for table, record_count in sorted(declared.items()):
    counted_rows[table] = total(table, key=key[table])
    check(f"counted {table} equals the figure IEDB declares for it",
          counted_rows[table] == record_count,
          f"counted {counted_rows[table]}, declared {record_count}")
measured = counted_rows["tcell_search"]

# 2. Outcome vocabulary is closed and complete: the five values sum to the total.
per_outcome = {o: total("tcell_search", {"qualitative_measure": f"eq.{o}"},
                        "tcell_id") for o in OUTCOMES}
check("the five outcomes partition tcell_search exactly",
      sum(per_outcome.values()) == measured,
      f"{per_outcome} sums to {sum(per_outcome.values())} against {measured}")

# The claim is about all four outcome-bearing tables, so check all four. The
# epitope table carries an ARRAY, which can be absent or empty as well as null.
for table, column in (("tcell_search", "qualitative_measure"),
                      ("bcell_search", "qualitative_measure"),
                      ("mhc_search", "qualitative_measure"),
                      ("epitope_search", "qualitative_measures")):
    nulls = total(table, {column: "is.null"}, key[table])
    check(f"no {table} row has a null outcome", nulls == 0, f"{nulls} nulls")
empty = total("epitope_search", {"qualitative_measures": "eq.{}"}, "structure_id")
check("no epitope record carries an empty outcome array", empty == 0, f"{empty}")

check("Negative is the largest single outcome class in tcell_search",
      per_outcome["Negative"] > max(per_outcome[k] for k in POSITIVE),
      f"Negative={per_outcome['Negative']}, "
      f"largest positive grade={max(per_outcome[k] for k in POSITIVE)}")

# 3. The epitope-level figure, derived here with the array semantics handled.
ANY_POSITIVE = "{" + ",".join(POSITIVE) + "}"
records = counted_rows["epitope_search"]
with_negative = total("epitope_search", {"qualitative_measures": "cs.{Negative}"})
with_positive = total("epitope_search", {"qualitative_measures": f"ov.{ANY_POSITIVE}"})
negative_only = total("epitope_search", {
    "and": f"(qualitative_measures.cs.{{Negative}},"
           f"qualitative_measures.not.ov.{ANY_POSITIVE})"})
no_positive = total("epitope_search",
                    {"qualitative_measures": f"not.ov.{ANY_POSITIVE}"})
check("the outcome arrays overlap, so the membership counts cannot be summed",
      with_negative + with_positive > records,
      f"{with_negative} with a negative + {with_positive} with a positive "
      f"against {records} records, so {with_negative + with_positive - records} "
      "are in both")
check("negative-only equals no-positive, because no record lacks an outcome",
      negative_only == no_positive and negative_only + with_positive == records,
      f"negative-only {negative_only}, no-positive {no_positive}, "
      f"with-positive {with_positive}, records {records}")

# 4. A peptide that is in IEDB and is not an epitope. Values, not shapes.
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
    n = total(table, {"structure_id": "eq.1116911"})
    check(f"{table} genuinely holds nothing for it (empty, not failed)", n == 0, str(n))

# 5. SIINFEKL: three structures for one sequence, and the unmodified one has negatives.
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
check("every row of the SIINFEKL negative query really is a negative assay "
      "against structure 58560",
      bool(negatives)
      and {r["structure_id"] for r in negatives} == {58560}
      and {r["qualitative_measure"] for r in negatives} == {"Negative"},
      f"{len(negatives)} rows, structures "
      f"{sorted({r['structure_id'] for r in negatives})}, outcomes "
      f"{sorted({r['qualitative_measure'] for r in negatives})}")

# 6. HLA punctuation: the wrong spelling returns a real, successful, useless zero.
right_rows, right = iedb_page("mhc_search", {"mhc_allele_name": "eq.HLA-A*02:01"},
                              select="structure_id,mhc_allele_name", limit=5)
check("HLA-A*02:01 matches mhc_search rows that carry exactly that allele name",
      right > 0 and bool(right_rows)
      and {r["mhc_allele_name"] for r in right_rows} == {"HLA-A*02:01"},
      f"{right} rows, names {sorted({r['mhc_allele_name'] for r in right_rows})}")
for wrong in ("HLA-A*0201", "HLA-A02:01", "hla-a*02:01", "HLA-A*02:01:01"):
    n = total("mhc_search", {"mhc_allele_name": f"eq.{wrong}"})
    check(f"{wrong} returns a successful zero, not an error", n == 0, str(n))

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

# 7. How much of tcell_search carries no allele-level restriction at all.
unresolved = total("tcell_search", {
    "or": "(mhc_allele_name.is.null,mhc_allele_name.eq.human,"
          "mhc_allele_name.like.*class*)"}, "tcell_id")
parts = {
    "null": total("tcell_search", {"mhc_allele_name": "is.null"}, "tcell_id"),
    "human": total("tcell_search", {"mhc_allele_name": "eq.human"}, "tcell_id"),
    "class only": total("tcell_search",
                        {"mhc_allele_name": "like.*class*"}, "tcell_id")}
check("the three unresolved-restriction categories are disjoint and are the "
      "majority of tcell_search",
      sum(parts.values()) == unresolved and unresolved > measured / 2,
      f"{parts} sums to {sum(parts.values())}, union {unresolved}, "
      f"{unresolved / measured:.1%} of {measured}")

# 8. The raw API really does answer limit=0 with [] beside a nonzero total, which is
#    what the client-side limit guard exists to stop. Asserted, not assumed.
raw = urllib.request.Request(
    "https://query-api.iedb.org/tcell_search?select=tcell_id&limit=0",
    headers={"Accept": "application/json", "Prefer": "count=exact"})
with urllib.request.urlopen(raw, timeout=90) as response:
    raw_body = response.read()
    raw_range = response.headers.get("Content-Range")
check("limit=0 really returns an empty body beside a nonzero declared total",
      raw_body.strip() == b"[]" and raw_range == f"*/{measured}",
      f"body {raw_body[:20]!r}, Content-Range {raw_range!r}")

# 9. The page cap is real, and a capped page is a short page, not a truncated one.
raw = urllib.request.Request(
    f"https://query-api.iedb.org/tcell_search?select=structure_id&limit={PAGE_CAP + 5000}",
    headers={"Accept": "application/json", "Prefer": "count=exact"})
with urllib.request.urlopen(raw, timeout=180) as response:
    capped_range = response.headers.get("Content-Range")
check(f"a limit above {PAGE_CAP} is capped by the server, which says so in the range",
      capped_range == f"0-{PAGE_CAP - 1}/{measured}",
      f"asked for {PAGE_CAP + 5000}, Content-Range {capped_range!r}")
page, page_total = iedb_page("tcell_search", select="structure_id", limit=PAGE_CAP)
check("a full-cap page comes back whole and declares the total behind it",
      len(page) == PAGE_CAP and page_total == measured,
      f"{len(page)} rows of {page_total}")
after, _n = iedb_page("tcell_search", select="tcell_id", limit=5,
                      offset=PAGE_CAP, order="tcell_id")
check("paging on from the cap returns the next rows rather than refusing",
      len(after) == 5, str(len(after)))

# 10. Guards refuse what would otherwise read as 'no epitopes found'.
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

**Expect.** Every line `PASS` and exit status 0.

*Invariants* — a failure means this page is wrong, not that IEDB moved:

- `api_metrics` has exactly eight rows naming the eight search tables, and an
  independent `Prefer: count=exact` on each equals the `record_count` it declares.
- The five outcome values partition `tcell_search` exactly, and **no row in any of the
  four outcome-bearing tables has a null outcome** — including `epitope_search`, whose
  column is an array, which is also never empty. That is what makes "no positive assay"
  the same set as "a negative assay and no positive one"; the block derives the
  829,427 figure from the array filters rather than quoting it, and checks both halves
  of that equality.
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
  count alone cannot tell you. Mis-punctuated allele strings return `HTTP 200` with
  zero rows rather than an error, which is why a zero is not an answer on its own, and
  `check_allele` refuses each of the four while naming `HLA-A*02:01` as what IEDB holds
  at two-field resolution.
- Null, `human` and class-only restrictions are disjoint, sum to their union, and are
  the majority of `tcell_search`.
- The 10,000-row page cap is real and is read as a cap: `limit=15000` returns
  `Content-Range: 0-9999/581363`, a full-cap page comes back whole beside the much
  larger total, and paging on from `offset=10000` returns the next rows.
- Every guard raises rather than returning an empty list: a non-positive or
  non-integer `limit`, a `limit` above the page cap, `offset` without `order`, a 404
  table, a malformed filter, a filter above `iedb_rows`'s cap, a `select` that omits
  the ordering key, an unknown outcome value, and a renamed outcome column — the last
  as a `KeyError` specifically, which is what pins the outcome column as indexed rather
  than read with `.get`. A genuine no-match still returns normally: `bcell_search` and
  `mhc_search` report zero rows for structure 1116911 without raising, which is what
  keeps the guards from being over-eager.

Three guards this block cannot reach, because they need a server that misbehaves:

- `iedb_rows` raises when the declared total changes between pages, and nothing here
  can make IEDB rebuild its search tables mid-query.
- `iedb_page` raises when the returned `Content-Range` positions do not start at the
  offset asked for — the guard that stops a server answering `0-0/2` for both page
  requests and handing back the same row twice as a complete set.
- `iedb_page` raises when the body carries fewer rows than the positions declare, and
  accepts a short page the positions *do* account for. That distinction is what makes a
  10,000-row cap a valid answer and a cut-off stream a failure.

All three were verified against an in-process fake transport, each guard removed in
turn and the case re-run. With the guard in, each case raises. With it out: the first
returns two rows for a result whose declared total moved to three, and calls that
complete; the second hands back the row at position 0 as though it were the row asked
for at offset 1, which is how one assay comes to stand in for two; the third reports
5,000 rows of a promised 10,000 as the whole page. The cap case was also confirmed
live — a request for 15,000 rows came back as 10,000 with `0-9999/581363`, was
accepted, and was paged on from. If you change those functions, re-check them the same
way.

*Observed values, 2026-12-20, search tables built 2026-12-14* — a mismatch here is
drift to investigate:

- `tcell_search` 581,363 rows, of which 365,288 (62.8%) `Negative`;
  `bcell_search` 1,701,188 / 1,243,887 (73.1%); `mhc_search` 6,466,509 / 603,968 (9.3%);
  `epitope_search` 2,935,354 rows, 829,427 of them with a negative assay and no positive
  assay. The other four tables: `tcr_search` 202,630, `antigen_search` 107,767,
  `reference_search` 27,273, `bcr_search` 5,940.
- `SIINFEKL` (58560): 497 T cell assays, 15 of them `Negative`; plus 24 `bcell_search`
  and 112 `mhc_search` rows that are not in that count.
- `HLA-A*02:01`: 258,439 `mhc_search` rows, 39,957 `tcell_search` rows.
- SARS-CoV-2 × `HLA-A*02:01` in `tcell_search`: 4,929 assays, 2,024 `Negative`.
- No allele-level restriction in `tcell_search`: 138,207 null + 161,219 `human` +
  46,654 class-only = 346,080, which is 59.5%.
- A raw `limit=0` answers `[]` beside `Content-Range: */581363`. The block asserts this
  against the live service rather than taking it on trust, because it is the behaviour
  the client-side limit guard exists to stop. If IEDB starts rejecting `limit=0` this
  check fails and the guard becomes belt-and-braces rather than load-bearing — drift,
  not a defect.
- `limit=15000` answers `0-9999/581363`. If IEDB raises or lowers that cap, the two
  cap checks fail; the paging code keeps working either way, because it reads the
  positions the server returns rather than assuming the number.
