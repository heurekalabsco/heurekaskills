---
name: iedb
description: Query the Immune Epitope Database for experimentally measured T cell, B cell and MHC epitopes — peptide, HLA restriction, assay and outcome. IEDB records non-reactive results, so a record in it is not an epitope; answers always carry the outcome.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, epitopes, mhc, antibody, tcr]
covers: [epitope, T cell epitope, B cell epitope, MHC, HLA, HLA-A*02:01, MHC class I, MHC class II, MHC binding, MHC ligand elution, peptide, antigen, antibody, immunogenicity, vaccine design, neoantigen, anti-drug antibody, TCR, BCR, ELISPOT, tetramer, negative assay, non-reactive, SARS-CoV-2, influenza, tuberculosis, allergen, autoimmunity, human, mouse]
papers: [PMID:43006132, PMID:39558162]
access: [open]
datasets: [https://query-api.iedb.org/api_metrics, "https://query-api.iedb.org/tcell_search?structure_id=eq.1116911&select=tcell_id,qualitative_measure,pubmed_id", "https://query-api.iedb.org/epitope_search?linear_sequence=eq.SIINFEKL&select=structure_id,e_modification", "https://query-api.iedb.org/mhc_search?mhc_allele_name=eq.HLA-A%2A02%3A01&select=structure_id&limit=1", https://www.iedb.org/export_data_v3.php]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-20
  against: IEDB query API search tables built 2026-12-14T17.28.59 / tcell_full.zip dated 2026-12-15 / Python 3.14.6, standard library only
  executed: 9
  unverified: 0
  uncounted_reason: Five of the 14 fenced blocks are continuation fragments rather than standalone blocks - three append definitions to iedb_api.py (iedb_rows, then outcome_counts and describe, then the allele helpers), one continues the SIINFEKL example from the block above it, and one is the BULK_EXPORT_CAVEAT string. All five were executed in sequence with the blocks they continue, and every one of the 9 counted blocks calls into them.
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
assay tables. And at the epitope level, **829,427 of 2,935,354 epitope records
(28.3%) have no positive assay at all** — every assay ever recorded against them was
negative.

So a pipeline that reads "this peptide has an IEDB record" as "this peptide is an
epitope" is wrong for roughly three epitope records in ten, and a T cell answer built
that way is more likely to be describing a failed experiment than a successful one.

**Every function below returns the outcome with the record, and refuses to summarise a
result set without it.** Do not write a wrapper that drops it.

The outcome vocabulary is exactly five values and it is never null — verified by
counting nulls in all four tables (0 in each) and by summing the five values back to
each table's total:

```
Positive  Positive-High  Positive-Intermediate  Positive-Low  Negative
```

`Positive-High` / `-Intermediate` / `-Low` are graded positives, not uncertainty.
Group them with `Positive` when you want "any response"; never group `Negative` with
anything.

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
`Content-Range` — it is the only thing that distinguishes *this is all of it* from
*this is the first slice*.

These are the exact behaviours, all observed on 2026-12-20:

| request | status | `Content-Range` | body |
|---|---|---|---|
| page is the whole result | `200` | `0-2/3` | rows |
| page is a proper subset | `206` | `0-0/258439` | rows |
| last partial page | `206` | `581360-581362/581363` | 3 rows |
| genuine no match, with count | `200` | `*/0` | `[]` |
| genuine no match, no count | `200` | `*/*` | `[]` |
| `limit=0` | `206` | `*/581363` | `[]` |
| `offset` past the end | `416` | `*/581363` | — |
| malformed `limit`, e.g. `limit=abc` | `200` | `0-496/497` | **everything the filter matches** |

Four of those rows are traps:

- **`206` is a normal, successful answer here.** Asking for `Prefer: count=exact` on a
  partial page returns `206 Partial Content`. A guard written as `if status != 200:
  fail` rejects every counted page in the API. Accept `200` and `206`.
- **`limit=0` returns `[]` next to a declared total of 581,363.** The body is empty and
  the answer is not. Refuse a non-positive limit before sending the request.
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
import json
import urllib.error
import urllib.parse
import urllib.request

API_HOST = "query-api.iedb.org"
API = f"https://{API_HOST}"

OUTCOMES = ("Positive", "Positive-High", "Positive-Intermediate",
            "Positive-Low", "Negative")
POSITIVE = OUTCOMES[:4]


class IedbError(RuntimeError):
    """The instrument failed. Never raised for a legitimately empty result."""


def declared_total(content_range):
    """The total after the slash in a Content-Range, or None if the server withheld it."""
    if not content_range or "/" not in content_range:
        return None
    tail = content_range.rsplit("/", 1)[1].strip()
    if tail == "*":
        return None
    try:
        return int(tail)
    except ValueError:
        return None


def iedb_page(table, filters=None, select=None, limit=100, offset=0,
              order=None, timeout=90):
    """One bounded page, plus the server's own total for the whole filter.

    Returns (rows, total). `total` counts rows matching the filter, not rows
    returned. ([], 0) is the one legitimate empty answer; everything else raises.
    """
    if type(limit) is not int or limit < 1:
        raise IedbError(
            f"limit must be an int >= 1, got {limit!r}. A malformed limit is "
            "silently dropped and streams the whole table; limit=0 returns [] "
            "beside a nonzero total.")
    if type(offset) is not int or offset < 0:
        raise IedbError(f"offset must be an int >= 0, got {offset!r}")
    if offset and not order:
        raise IedbError(
            "offset without order is refused by the IEDB gateway with HTTP 400. "
            "Pass a stable order, e.g. order='structure_id'.")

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
        with urllib.request.urlopen(request, timeout=timeout) as response:
            status = response.status
            arrived = response.url
            content_type = response.headers.get("Content-Type", "")
            content_range = response.headers.get("Content-Range")
            body = response.read()
    except urllib.error.HTTPError as err:
        detail = err.read()[:400].decode("utf-8", "replace")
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

    if status not in (200, 206):
        raise IedbError(f"{table}: unexpected HTTP {status} from {arrived}")
    if urllib.parse.urlsplit(arrived).netloc != API_HOST:
        raise IedbError(f"{table}: redirected off the API, arrived at {arrived}")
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

    total = declared_total(content_range)
    if total is None:
        raise IedbError(
            f"{table}: asked for count=exact and got Content-Range "
            f"{content_range!r} with no total. Without it a short page is "
            "indistinguishable from the whole set.")

    expected = max(min(limit, total - offset), 0)
    if len(rows) != expected:
        raise IedbError(
            f"{table}: received {len(rows)} rows, expected {expected} "
            f"(limit={limit}, offset={offset}, declared total={total}). A body "
            "that ends on a complete row is still truncated.")
    return rows, total
```

Every branch reports *unknown*, never *none*. The last guard is the truncation floor:
a response cut short mid-stream usually still parses and still ends on a complete row,
and only the row count against the declared total catches it.

The `HTTPError` branch was exercised against a live `404` (an unknown table) and a live
`400` (a malformed filter). IEDB publishes no rate limit and none was reached, so
whether a throttled request arrives as `429` with a `Retry-After`, as a `503`, or as a
dropped connection is **untested** — all three land in a branch that raises, which is
the safe direction, but do not assume a documented back-off behaviour that nobody here
observed.

### Paging a bounded result set

This and the two blocks after it are appended to the same `iedb_api.py`.

```python
def iedb_rows(table, filters=None, select=None, order="structure_id",
              page=1000, cap=20000, timeout=90):
    """Every row matching the filter, refusing to start if there are too many."""
    rows, total = iedb_page(table, filters, select,
                            limit=min(page, cap), order=order, timeout=timeout)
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
    return rows
```

The loop terminates on the **declared total**, not on an empty page, which is why it
never walks off the end into the `416`.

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


def describe(counts):
    """One line that cannot be read as 'these are all epitopes'."""
    positive = sum(counts[k] for k in POSITIVE)
    total = positive + counts["Negative"]
    grades = ", ".join(f"{k}={counts[k]}" for k in POSITIVE if counts[k]) or "none"
    return (f"{total} assays: {positive} positive ({grades}), "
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

Matching is case-sensitive and field-exact; the four-field form is not stored. So a
zero-row answer under an allele filter is only reportable once you have established
that the allele string is IEDB's own spelling, independently of your other filters:

```python
import re

ALLELE_NAME_RE = re.compile(
    r"^(?P<locus>[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+?)\*?"
    r"(?P<family>\d{2,3}):?(?P<protein>\d{2,3})(?::\d{2,3})*[A-Z]?$")


def allele_like_pattern(name):
    """A PostgREST `ilike` pattern matching IEDB's spelling of this allele.

    PostgREST reads `*` as `%` and `_` as a single character, so the literal
    asterisk in an allele name can only be matched by an underscore. Returns
    None for anything that is not a two-field-or-longer allele name.
    """
    parts = ALLELE_NAME_RE.match(name.strip())
    if parts is None:
        return None
    return f"{parts['locus']}_{parts['family']}:{parts['protein']}"


def check_allele(name, table="tcell_search", timeout=90):
    """Confirm an allele string exists in IEDB before a zero can mean anything.

    Returns the row count for the allele alone, ignoring every other filter.
    Raises, with IEDB's own spelling where one can be found, when it is absent.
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
        + (f"IEDB spells it {suggestions}." if suggestions
           else "No near spelling found either — check it against IEDB's own "
                "allele vocabulary before reporting an absence."))
```

`ilike` rather than `like` because the mis-spelling is often a case error:
`hla-a*02:01` becomes the pattern `hla-a_02:01`, which `like` misses and `ilike`
resolves to `HLA-A*02:01`. Measured 2026-12-20 — `HLA-A*0201`, `HLA-A02:01`,
`hla-a*02:01` and `HLA-A*02:01:01` all resolve to `HLA-A*02:01`, and
`HLA-DRB1*1501` to `HLA-DRB1*15:01`.

Two more properties of the allele fields:

- **`mhc_allele_name` and `mhc_restriction` are different vocabularies.** In
  `tcell_search`, `mhc_restriction=eq.HLA class I` matches 26,585 rows and
  `HLA class II` matches 134,634, while `mhc_allele_name=eq.human` matches exactly
  161,219 — the same rows, under the ontology label rather than the display string.
  `mhc_allele_name=eq.HLA class I` matches nothing.
- **Class II DQ and DP restrictions are stored as the paired molecule.**
  `HLA-DQA1*03:01/DQB1*03:02` matches 1,113 T cell assays; either chain alone matches
  nothing. `HLA-DRB1*15:01` is single-chain and matches 4,204.

The third is easy to miss: filtering on a specific allele discards every assay whose
restriction was only resolved to a class. 25.3% of `tcell_search` rows carry no
allele-level restriction at all. An allele-filtered count is a floor, not a census.

## Worked example — every assay for one peptide

`SIINFEKL` is the canonical model epitope. Asking for it exposes two traps at once.

```python
from iedb_api import iedb_page, iedb_rows, outcome_counts, describe

structures, total = iedb_page(
    "epitope_search", {"linear_sequence": "eq.SIINFEKL"},
    select="structure_id,structure_descriptions,e_modification,qualitative_measures",
    limit=50)
print(f"{len(structures)} returned of {total} matching")
for row in structures:
    print(row["structure_id"], row["structure_descriptions"],
          "mod:", row["e_modification"], row["qualitative_measures"])
```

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
print(describe(outcome_counts(assays)))
for row in assays:
    if row["qualitative_measure"] == "Negative":
        print("NEGATIVE", row["tcell_id"], row["mhc_allele_name"],
              row["assay_names"], row["host_organism_name"], "PMID", row["pubmed_id"])
```

On 2026-12-20 that printed 497 T cell assays — 449 `Positive`, 8 `Positive-High`,
1 `Positive-Intermediate`, 24 `Positive-Low` and **15 `Negative`**, including an
`IFNg release|ELISPOT` in HPV-16 E7 transgenic mice (PMID 19180468) and a
`cytotoxicity|51 chromium` in C57BL/6 (PMID 7483809). The best-characterised epitope in
immunology has fifteen published non-responses, and the context is what separates them.

Six of the 497 rows carry `mhc_allele_name: None`. That is *restriction not recorded*,
not *unrestricted*.

### A peptide that is in IEDB and is not an epitope

```python
from iedb_api import iedb_rows, outcome_counts, describe

assays = iedb_rows("tcell_search", {"structure_id": "eq.1116911"},
                   select="tcell_id,qualitative_measure,mhc_class,assay_names,"
                          "host_organism_name,source_organism_name,pubmed_id",
                   order="tcell_id")
print(describe(outcome_counts(assays)))
for row in assays:
    print(row["qualitative_measure"], row["assay_names"], row["mhc_class"],
          row["host_organism_name"], "PMID", row["pubmed_id"])
```

`SKRDAKNNAAKLAVDKLLGY`, from vaccinia virus strain WR, has two IEDB T cell assays —
both `Negative`, both `IFNg release|ELISPOT` in human subjects, both PMID 32747299 —
and zero antibody and zero MHC assays. It is in the database and the database says it
did not work. Any answer that lists it as "an IEDB epitope" has inverted the evidence.

## Worked example — one organism, one allele

```python
from iedb_api import iedb_page, check_allele

ALLELE = "HLA-A*02:01"
TAXON = "NCBITaxon:2697049"          # SARS-CoV-2

check_allele(ALLELE)
filters = {"mhc_allele_name": f"eq.{ALLELE}",
           "source_organism_iri_search": f"cs.{{{TAXON}}}"}

for outcome in ("Positive", "Positive-High", "Positive-Intermediate",
                "Positive-Low", "Negative"):
    _rows, n = iedb_page("tcell_search",
                         {**filters, "qualitative_measure": f"eq.{outcome}"},
                         select="tcell_id", limit=1)
    print(f"{outcome:24s} {n}")
```

2026-12-20: 2,325 / 225 / 7 / 348 positive of each grade and **2,024 negative**, summing
to the 4,929 the unfiltered count declares. Two in five of those *assays* — not two in
five peptides, since one peptide carries many assays — recorded no response. Counting
distinct peptides instead needs the `epitope_search` row, which aggregates the outcomes
of every assay against a structure and so reports both `Positive` and `Negative` for any
peptide tested in more than one context.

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
one request:

```bash
mkdir -p iedb_data && curl -sS --fail-with-body \
  -H "Accept: text/csv" -H "Prefer: count=exact" -D iedb_data/siinfekl.headers \
  -o iedb_data/siinfekl_tcell.csv \
  "https://query-api.iedb.org/tcell_search?structure_id=eq.58560&limit=1000&select=tcell_id,qualitative_measure,mhc_allele_name,mhc_class,assay_names,host_organism_name,pubmed_id"
grep -i content-range iedb_data/siinfekl.headers
python3 -c "import csv,sys; print(len(list(csv.reader(open(sys.argv[1])))) - 1, 'data rows')" \
  iedb_data/siinfekl_tcell.csv
```

`--fail-with-body` turns a 4xx/5xx into a non-zero exit while keeping the error text,
and the saved headers let you compare what arrived against the declared total:
`Content-Range: 0-496/497` beside `497 data rows`.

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
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

DOWNLOADER = "https://www.iedb.org/downloader.php"


def fetch_export(file_name, dest_dir="iedb_data", timeout=900, min_bytes=4096):
    """Download one IEDB bulk export, refusing the silent empty answer.

    On any failure the partial file is removed, so a later step cannot read a
    rejected download off disk and mistake it for a complete one.
    """
    dest = Path(dest_dir)
    dest.mkdir(parents=True, exist_ok=True)
    target = dest / file_name
    url = f"{DOWNLOADER}?" + urllib.parse.urlencode({"file_name": f"doc/{file_name}"})
    try:
        try:
            with urllib.request.urlopen(url, timeout=timeout) as response:
                status = response.status
                arrived = response.url
                disposition = response.headers.get("Content-Disposition")
                content_type = response.headers.get("Content-Type", "")
                with open(target, "wb") as handle:
                    while chunk := response.read(1 << 20):
                        handle.write(chunk)
        except urllib.error.HTTPError as err:
            raise RuntimeError(f"{file_name}: HTTP {err.code} — not downloaded") from err
        except urllib.error.URLError as err:
            raise RuntimeError(f"{file_name}: could not reach the downloader "
                               f"({err.reason}) — not downloaded") from err

        size = target.stat().st_size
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
                with zipfile.ZipFile(target) as archive:
                    members = archive.namelist()
            except zipfile.BadZipFile as err:
                raise RuntimeError(
                    f"{file_name}: {size} bytes downloaded but the archive will "
                    f"not open ({err}) — truncated, not empty") from err
            if not members:
                raise RuntimeError(f"{file_name}: archive opened but holds no members")
        return target, members
    except Exception:
        target.unlink(missing_ok=True)
        raise


path, members = fetch_export("tcell_full.zip")
print(path, path.stat().st_size, members)
```

Measured: `tcell_full.zip` arrives as 45,402,260 bytes containing one member,
`tcell_full.csv`, dated 2026-12-15 and 1,358,073,423 bytes uncompressed.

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

Permissive, and stated twice in two different places. Read both, because they are not
identical and the second is the one on the download surface.

`https://www.iedb.org/terms_of_use_v3.php`, under *Copyright Information*, read
2026-12-20:

> Government information available from the IEDB Web site is within the public domain.
> Public domain information may be freely distributed and copied. However, it is
> requested that in any subsequent use of this work, IEDB be given appropriate
> acknowledgement. NIAID places no restrictions on the use or distribution of the data
> contained within the IEDB.

`https://www.iedb.org/database_export_v3.php`, the bulk export page, carries its own
statement beneath the file list:

> IEDB data is manually curated either from experimental data shown in publications or
> submitted datasets. Published data is linked to a PubMed identifier and submitted
> data is linked to a submission identifier. All data is attributed to the publishing
> or submitting authors. This work is licensed under a Creative Commons Attribution
> 4.0 International License.

Public domain plus a *requested* acknowledgement is not the same instrument as CC BY
4.0, under which attribution is a condition. Attribute either way, at two levels:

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
> asserted by the copyright holder.

So: the aggregate database is unrestricted, and an individual submitted record may
carry a claim NIAID will not adjudicate. **There is no per-record licence field to
check.** That is a measured absence with a stated bound: on 2026-12-20 the API's own
OpenAPI document at `https://query-api.iedb.org/` (request it with
`Accept: application/openapi+json`) declared 39 tables, and no column name in any of
them contains `licen`, `copyright`, `rights`, `terms` or `ip_`. The bound is the API's
columns — it does not rule out a claim recorded somewhere IEDB does not publish. What
it does establish is that no route this skill documents can answer the per-record
question.

This is not a problem to route around. Surface it where a reader will meet it — any
bulk redistribution of IEDB rows, any product built on an export — and leave it open:

```python
BULK_EXPORT_CAVEAT = (
    "IEDB's terms place no NIAID restriction on the data, and its export page "
    "licenses the data CC BY 4.0. The same terms page also records that "
    "submitters may claim rights in data they submitted, that NIAID will not "
    "assess those claims, and that redistributors are expected to honour terms "
    "asserted by a copyright holder. There is no per-record licence field, so "
    "this cannot be resolved from the data. Carry pubmed_id / submission_id "
    "with every row and take legal advice before redistributing in bulk."
)
```

Record-level provenance is the only handle you get: `reference_type` is `Literature`
or a submission, and `pubmed_id` or `submission_id` identifies who to ask.

## What this skill does not cover

**The IEDB Analysis Resource prediction tools** — the NetMHCpan-family binding and
immunogenicity predictors at `nextgen-tools.iedb.org` and `tools.iedb.org` — are a
separate service with separate terms, some of them covering third-party code bundled
into the resource. The public-domain and CC BY statements above are about *the data in
the database*; nothing read here says anything about the predictors, and their terms
were not checked. Check them yourself before using one, and do not infer permission
from this page.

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
58560 (`SIINFEKL`). The data carries IEDB's public-domain terms and the CC BY 4.0
statement quoted above; last confirmed reachable 2026-12-20.

**Run.** Standard library only, and it provisions its own copy of `iedb_api.py` — the
same module as above, so running this also leaves you a working one:

```bash
COLD=$(mktemp -d) && cd "$COLD"
cat > iedb_api.py <<'MODULE'
"""Guarded access to the IEDB query API. Empty is an answer; failure is not."""
import json
import re
import urllib.error
import urllib.parse
import urllib.request

API_HOST = "query-api.iedb.org"
API = f"https://{API_HOST}"

OUTCOMES = ("Positive", "Positive-High", "Positive-Intermediate",
            "Positive-Low", "Negative")
POSITIVE = OUTCOMES[:4]


class IedbError(RuntimeError):
    """The instrument failed. Never raised for a legitimately empty result."""


def declared_total(content_range):
    if not content_range or "/" not in content_range:
        return None
    tail = content_range.rsplit("/", 1)[1].strip()
    if tail == "*":
        return None
    try:
        return int(tail)
    except ValueError:
        return None


def iedb_page(table, filters=None, select=None, limit=100, offset=0,
              order=None, timeout=90):
    if type(limit) is not int or limit < 1:
        raise IedbError(
            f"limit must be an int >= 1, got {limit!r}. A malformed limit is "
            "silently dropped and streams the whole table; limit=0 returns [] "
            "beside a nonzero total.")
    if type(offset) is not int or offset < 0:
        raise IedbError(f"offset must be an int >= 0, got {offset!r}")
    if offset and not order:
        raise IedbError(
            "offset without order is refused by the IEDB gateway with HTTP 400. "
            "Pass a stable order, e.g. order='structure_id'.")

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
        with urllib.request.urlopen(request, timeout=timeout) as response:
            status = response.status
            arrived = response.url
            content_type = response.headers.get("Content-Type", "")
            content_range = response.headers.get("Content-Range")
            body = response.read()
    except urllib.error.HTTPError as err:
        detail = err.read()[:400].decode("utf-8", "replace")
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

    if status not in (200, 206):
        raise IedbError(f"{table}: unexpected HTTP {status} from {arrived}")
    if urllib.parse.urlsplit(arrived).netloc != API_HOST:
        raise IedbError(f"{table}: redirected off the API, arrived at {arrived}")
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

    total = declared_total(content_range)
    if total is None:
        raise IedbError(
            f"{table}: asked for count=exact and got Content-Range "
            f"{content_range!r} with no total. Without it a short page is "
            "indistinguishable from the whole set.")

    expected = max(min(limit, total - offset), 0)
    if len(rows) != expected:
        raise IedbError(
            f"{table}: received {len(rows)} rows, expected {expected} "
            f"(limit={limit}, offset={offset}, declared total={total}). A body "
            "that ends on a complete row is still truncated.")
    return rows, total


def iedb_rows(table, filters=None, select=None, order="structure_id",
              page=1000, cap=20000, timeout=90):
    rows, total = iedb_page(table, filters, select,
                            limit=min(page, cap), order=order, timeout=timeout)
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
    return rows


def outcome_counts(rows, field="qualitative_measure"):
    counts = dict.fromkeys(OUTCOMES, 0)
    for row in rows:
        value = row[field]
        if value not in counts:
            raise IedbError(
                f"assay outcome {value!r} is outside IEDB's five-value "
                "vocabulary — the schema has changed, do not summarise this")
        counts[value] += 1
    return counts


def describe(counts):
    positive = sum(counts[k] for k in POSITIVE)
    total = positive + counts["Negative"]
    grades = ", ".join(f"{k}={counts[k]}" for k in POSITIVE if counts[k]) or "none"
    return (f"{total} assays: {positive} positive ({grades}), "
            f"{counts['Negative']} negative")


ALLELE_NAME_RE = re.compile(
    r"^(?P<locus>[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+?)\*?"
    r"(?P<family>\d{2,3}):?(?P<protein>\d{2,3})(?::\d{2,3})*[A-Z]?$")


def allele_like_pattern(name):
    parts = ALLELE_NAME_RE.match(name.strip())
    if parts is None:
        return None
    return f"{parts['locus']}_{parts['family']}:{parts['protein']}"


def check_allele(name, table="tcell_search", timeout=90):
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
        + (f"IEDB spells it {suggestions}." if suggestions
           else "No near spelling found either — check it against IEDB's own "
                "allele vocabulary before reporting an absence."))
MODULE
cat > try_iedb.py <<'PY'
import sys
from iedb_api import (IedbError, check_allele, iedb_page, iedb_rows,
                      outcome_counts, POSITIVE)

failures = []


def check(label, condition, detail=""):
    print(("PASS " if condition else "FAIL ") + label + (f" — {detail}" if detail else ""))
    if not condition:
        failures.append(label)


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
    _rows, counted_rows[table] = iedb_page(table, select=key[table], limit=1)
    check(f"counted {table} equals the figure IEDB declares for it",
          counted_rows[table] == record_count,
          f"counted {counted_rows[table]}, declared {record_count}")
measured = counted_rows["tcell_search"]

# 2. Outcome vocabulary is closed and complete: the five values sum to the total.
per_outcome = {}
for outcome in ("Positive", "Positive-High", "Positive-Intermediate",
                "Positive-Low", "Negative"):
    _r, n = iedb_page("tcell_search", {"qualitative_measure": f"eq.{outcome}"},
                      select="tcell_id", limit=1)
    per_outcome[outcome] = n
check("the five outcomes partition tcell_search exactly",
      sum(per_outcome.values()) == measured,
      f"{per_outcome} sums to {sum(per_outcome.values())} against {measured}")

_r, null_outcomes = iedb_page("tcell_search", {"qualitative_measure": "is.null"},
                              select="tcell_id", limit=1)
check("no assay row has a null outcome", null_outcomes == 0, f"{null_outcomes} nulls")

check("Negative is the largest single outcome class in tcell_search",
      per_outcome["Negative"] > max(per_outcome[k] for k in POSITIVE),
      f"Negative={per_outcome['Negative']}, "
      f"largest positive grade={max(per_outcome[k] for k in POSITIVE)}")

# 3. A peptide that is in IEDB and is not an epitope. Values, not shapes.
assays = iedb_rows("tcell_search", {"structure_id": "eq.1116911"},
                   select="tcell_id,qualitative_measure,assay_names,pubmed_id,"
                          "source_organism_name,linear_sequence",
                   order="tcell_id")
check("structure 1116911 is SKRDAKNNAAKLAVDKLLGY from vaccinia virus WR",
      # `assays and` first: all() over an empty list is True, so without it an
      # empty result would pass this check vacuously.
      bool(assays)
      and all(r["linear_sequence"] == "SKRDAKNNAAKLAVDKLLGY" for r in assays)
      and all(r["source_organism_name"].startswith("Vaccinia virus WR") for r in assays),
      str(sorted({(r["linear_sequence"], r["source_organism_name"]) for r in assays})))
counts = outcome_counts(assays)
check("every assay recorded for it is Negative",
      counts["Negative"] == 2 and sum(counts[k] for k in POSITIVE) == 0,
      str(counts))
check("its assay ids and reference are the measured ones",
      sorted(r["tcell_id"] for r in assays) == [9187844, 9187879]
      and {r["pubmed_id"] for r in assays} == {"32747299"},
      str(sorted((r["tcell_id"], r["pubmed_id"]) for r in assays)))

for table in ("bcell_search", "mhc_search"):
    _r, n = iedb_page(table, {"structure_id": "eq.1116911"},
                      select="structure_id", limit=1)
    check(f"{table} genuinely holds nothing for it (empty, not failed)", n == 0, str(n))

# 4. SIINFEKL: three structures for one sequence, and the unmodified one has negatives.
structures, n_struct = iedb_page(
    "epitope_search", {"linear_sequence": "eq.SIINFEKL"},
    select="structure_id,e_modification,qualitative_measures", limit=50)
check("the sequence SIINFEKL resolves to three epitope structures",
      n_struct == 3 and len(structures) == 3, f"{n_struct} declared")
bare = [r for r in structures if r["e_modification"] is None]
check("exactly one is unmodified, and it is structure 58560",
      len(bare) == 1 and bare[0]["structure_id"] == 58560,
      str([(r["structure_id"], r["e_modification"]) for r in structures]))
check("its aggregated outcomes include Negative",
      "Negative" in bare[0]["qualitative_measures"],
      str(bare[0]["qualitative_measures"]))

_r, siinfekl_negative = iedb_page(
    "tcell_search", {"structure_id": "eq.58560", "qualitative_measure": "eq.Negative"},
    select="tcell_id", limit=1)
check("SIINFEKL carries published negative T cell assays",
      siinfekl_negative > 0, f"{siinfekl_negative} negative assays")

# 5. HLA punctuation: the wrong spelling returns a real, successful, useless zero.
_r, right = iedb_page("mhc_search", {"mhc_allele_name": "eq.HLA-A*02:01"},
                      select="structure_id", limit=1)
check("HLA-A*02:01 matches mhc_search rows", right > 100000, str(right))
for wrong in ("HLA-A*0201", "HLA-A02:01", "hla-a*02:01", "HLA-A*02:01:01"):
    _r, n = iedb_page("mhc_search", {"mhc_allele_name": f"eq.{wrong}"},
                      select="structure_id", limit=1)
    check(f"{wrong} returns a successful zero, not an error", n == 0, str(n))

check("check_allele accepts the correctly punctuated allele",
      check_allele("HLA-A*02:01") > 10000, "")
for wrong in ("HLA-A*0201", "HLA-A02:01", "hla-a*02:01", "HLA-A*02:01:01"):
    try:
        check_allele(wrong)
    except IedbError as err:
        check(f"check_allele refuses {wrong} and names IEDB's spelling",
              "HLA-A*02:01" in str(err), str(err)[-60:])
    else:
        check(f"check_allele refuses {wrong} and names IEDB's spelling",
              False, "returned a count instead of raising")

# 6. The raw API really does answer limit=0 with [] beside a nonzero total, which is
#    what the client-side limit guard exists to stop. Asserted, not assumed.
import urllib.request
raw = urllib.request.Request(
    "https://query-api.iedb.org/tcell_search?select=tcell_id&limit=0",
    headers={"Accept": "application/json", "Prefer": "count=exact"})
with urllib.request.urlopen(raw, timeout=90) as response:
    raw_body = response.read()
    raw_range = response.headers.get("Content-Range")
check("limit=0 really returns an empty body beside a nonzero declared total",
      raw_body.strip() == b"[]" and raw_range == f"*/{measured}",
      f"body {raw_body[:20]!r}, Content-Range {raw_range!r}")

# 7. Guards refuse what would otherwise read as 'no epitopes found'.
for label, kwargs in (
        ("limit=0 is refused before it can return [] beside a nonzero total",
         {"limit": 0}),
        ("a non-integer limit is refused rather than silently dropped",
         {"limit": "100"}),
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
- The five outcome values partition `tcell_search` exactly — that is what the block
  checks — and no `tcell_search` row has a null outcome.
- Structure 1116911 is `SKRDAKNNAAKLAVDKLLGY` from vaccinia virus WR, every assay
  against it is `Negative`, and its two assay ids are 9187844 and 9187879 under
  PMID 32747299. The assertions are on those values, not on their shape — swapping in
  another peptide's rows fails them.
- `SIINFEKL` resolves to three epitope structures, exactly one unmodified, which is
  58560, and it carries negative T cell assays.
- Mis-punctuated allele strings return `HTTP 200` with zero rows rather than an error,
  which is why a zero is not an answer on its own, and `check_allele` refuses each of
  the four while naming `HLA-A*02:01` as the spelling IEDB holds.
- Every guard raises rather than returning an empty list: a non-positive or
  non-integer `limit`, `offset` without `order`, a 404 table, a malformed filter, a
  filter above `iedb_rows`'s cap, an unknown outcome value, and a renamed outcome
  column — the last as a `KeyError` specifically, which is what pins the outcome column
  as indexed rather than read with `.get`. A genuine no-match still returns normally:
  `bcell_search` and `mhc_search` report zero rows for structure 1116911 without
  raising, which is what keeps the guards from being over-eager.

One guard this block cannot reach: `iedb_rows` raises when the declared total changes
between pages, and nothing here can make IEDB rebuild its search tables mid-query. It
was verified against a local server that answers a different total on the second page —
with the guard in, it raises; with it out, it returns a short result and calls it
complete. If you change that function, re-check it the same way.

*Observed values, 2026-12-20, search tables built 2026-12-14* — a mismatch here is
drift to investigate:

- `tcell_search` 581,363 rows, of which 365,288 (62.8%) `Negative`;
  `bcell_search` 1,701,188 / 1,243,887 (73.1%); `mhc_search` 6,466,509 / 603,968 (9.3%);
  `epitope_search` 2,935,354 rows, 829,427 of them with no positive assay at all.
  The other four tables: `tcr_search` 202,630, `antigen_search` 107,767,
  `reference_search` 27,273, `bcr_search` 5,940.
- `SIINFEKL` (58560): 497 T cell assays, 15 of them `Negative`.
- `HLA-A*02:01`: 258,439 `mhc_search` rows, 39,957 `tcell_search` rows.
- SARS-CoV-2 × `HLA-A*02:01` in `tcell_search`: 4,929 assays, 2,024 `Negative`.
- A raw `limit=0` answers `[]` beside `Content-Range: */581363`. The block asserts this
  against the live service rather than taking it on trust, because it is the behaviour
  the client-side limit guard exists to stop. If IEDB starts rejecting `limit=0` this
  check fails and the guard becomes belt-and-braces rather than load-bearing — drift,
  not a defect.
