---
name: drugcentral
description: Approved drugs and their curated mechanism-of-action targets from DrugCentral's open REST API and bulk files — a name to a struct id, the action type and the evidence behind it, and FDA, EMA and PMDA approval as three answers, never one boolean.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, drug-discovery, cheminformatics, licensing]
covers: [drugcentral, approved drugs, drug approval, fda, ema, pmda, mechanism of action, moa, drug target, action type, inhibitor, agonist, antagonist, pharmacologic class, indication, contraindication, off-label, inn, international nonproprietary name, struct id, chembl id, pubchem cid, unii, cas registry number, identifier mapping, drug repurposing, target to drug, tclin, postgres dump]
papers: [PMID:43107689, PMID:36484092, PMID:33151287, PMID:27789690]
access: [open]
datasets: ["https://api.drugcentral.org/dbversion", "https://api.drugcentral.org/structures/name/efinaconazole", "https://api.drugcentral.org/act_table_full/struct_id/4874", "https://api.drugcentral.org/omop_relationship/struct_id/4874", "https://api.drugcentral.org/structures/name/penicillin", "https://drugcentral.org/static/FDA_Approved.csv", "https://unmtid-dbs.net/download/DrugCentral/2027/drug.target.interaction.tsv.gz"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: DrugCentral DRS API 2.0.0 live at api.drugcentral.org, dbversion 56 built 2026-09-02, and the 2027 download tree on unmtid-dbs.net / Python 3.14.6 standard library only / curl 8.7.1 / macOS 27.2, no key or account
  executed: 11
  unverified: 1
  unverified_reason: The pg_restore block in Get the files was not run. The custom-format dump is 1378106682 bytes and needs a PostgreSQL 16 server plus the RDKit cartridge to load, and this host has neither. Its URL, byte length, Last-Modified date and PGDMP magic bytes were read with a range request, and the block's magic-byte guard was tested both ways. Re-run from a host with PostgreSQL 16 and about 20 GB free.
---

# DrugCentral — approved drugs and their mechanism-of-action targets

DrugCentral, from the University of New Mexico's Division of Translational Informatics, is a
compendium of drug **active ingredients**: one row per chemical entity, with a structure, the
regulators that have approved it, the targets it acts on, which of those targets is the
curated **mechanism of action**, what it is indicated and contraindicated for, and a sheaf of
cross-references to other chemistry and terminology resources.

The useful thing here is the mechanism-of-action call. A bioactivity table tells you a drug
binds forty proteins; it does not tell you which one the drug works through. DrugCentral marks
one or more rows per drug with `moa = 1`, attaches an **action type** — 24 named ones across the
table, led by `INHIBITOR`, `AGONIST` and `ANTAGONIST` — and records where that judgement came
from. On the build read on 2026-12-19 that is 3,030 marked rows over 2,037 distinct drugs,
inside a table of 22,364 drug–target rows over 2,897 drugs.

That judgement is a **curated call, not a measurement**, and the distinction is load-bearing.
Sort olanzapine's 56 valued rows by affinity and the third is `Histone H1.0` at pKi 8.7, while
the D(2) dopamine receptor that DrugCentral marks as its mechanism sits fifth at pKi 8.52.
Ranking by potency gets the mechanism wrong; the `moa` flag is what separates the two, and
nothing else in the table does.

Everything below runs against the open REST API at `api.drugcentral.org`, which answers the
drug-lookup, mechanism, indication and identifier questions without a database. The full
relational content is a PostgreSQL dump; `Get the files` says exactly what that adds.

## What you need: nothing

No key, no account, no registration, no click-through. Every block here uses the Python
standard library or `curl`.

## Licence — CC BY-SA 4.0, and the sentence does not say so

Read at source on 2026-12-19. The licence is at **<https://drugcentral.org/privacy>**, which is
where the site footer's link labelled `License` points. The page's own heading is
`DrugCentral License`; the URL says privacy, and that is the first thing to get past.

The sentence on it reads, in full:

> DrugCentral is available under Creative Commons license, download and use of this resource
> evidences your agreement to all the terms and conditions of license.

**That names a family, not a licence.** No version, no element codes. What identifies it is the
page's own hyperlink target, which the served HTML wraps around the words *Creative Commons
license* and again around the badge image below them:

```
https://creativecommons.org/licenses/by-sa/4.0/legalcode
```

That URL was followed on 2026-12-19 and returns the legal code titled *Attribution-ShareAlike
4.0 International*. The badge at `drugcentral.org/static/images/privacy.png` is the CC **BY-SA**
mark, which corroborates the elements but carries no version. So: **CC BY-SA 4.0**, identified
by the link rather than by the prose. A reader who only reads the sentence cannot tell which
Creative Commons licence applies, and should not assume CC BY.

**Commercial use is allowed.** Share-alike is not non-commercial. Two obligations follow for
anything you build from the data: attribute DrugCentral, and release a distributed *adaptation*
under CC BY-SA 4.0, a later version with the same elements, or a licence Creative Commons lists
as compatible. A table you have filtered, joined or reshaped is an adaptation; a private
analysis you never hand to anyone does not trigger share-alike at all, because the obligation
attaches to distribution. Whether a model trained on it is an adaptation is not settled by the
licence text and this page does not decide it.

**This page is original text, CC-BY-4.0, by Heureka Labs.** It reproduces no DrugCentral prose,
field documentation or worked examples. Every count in it was measured here on 2026-12-19 from
the live API and the published files; where a field's meaning is stated, it is stated from what
was measured, and where it was not measurable it is left unexplained rather than guessed.

## Third-party rows inside DrugCentral, counted

DrugCentral's own grant does not extend to content it carries from elsewhere, so the sources
were counted rather than assumed. All counts are from the 2026-12-19 build.

**The drug–target table** (`act_table_full`, 22,364 rows) attributes every row:

| `act_source` | rows | | `moa_source` on the 3,030 `moa = 1` rows | rows |
|---|---:|---|---|---:|
| `CHEMBL` | 13,702 | | `CHEMBL` | 1,679 |
| `WOMBAT-PK` | 2,827 | | `DRUG LABEL` | 803 |
| `DRUG MATRIX` | 2,255 | | `SCIENTIFIC LITERATURE` | 380 |
| `IUPHAR` | 1,384 | | `IUPHAR` | 100 |
| `SCIENTIFIC LITERATURE` | 818 | | `KEGG DRUG` | 60 |
| `PDSP` | 734 | | `DRUGBANK` | 5 |
| `DRUG LABEL` | 477 | | `EXPERT CURATOR` | 2 |
| `UNKNOWN` | 86 | | null | 1 |
| `DRUGBANK` | 64 | | | |
| `KEGG DRUG` | 17 | | | |

**DrugBank is the one to look at, and it is small and labelled.** 66 of 22,364 rows (0.30%)
name `DRUGBANK` in `act_source` or `moa_source`, over 59 of the 2,897 drugs in the table. What
is in them is thin: `act_source_url` is null on all 66, no row whose `act_source` is `DRUGBANK`
carries an `act_value`, and the five rows whose `moa_source` is `DRUGBANK` all link to ChEMBL
compound pages rather than to DrugBank. Whatever DrugBank's own terms are, they are not
DrugCentral's to pass on, so the mechanism code below drops that label by default and prints how
many rows it dropped rather than letting them through unremarked. Search **DrugCentral's own
spelling** — `DRUGBANK`, uppercase, in `act_source`/`moa_source`, and `DRUGBANK_ID` in
`identifier` — not the vendor's.

The 4,447 `DRUGBANK_ID` rows in the `identifier` table are accession strings (`DB09040`), which
is a pointer rather than content.

**The indication table carries SNOMED CT and UMLS content.** Of 42,515 `omop_relationship` rows,
38,602 (90.8%) carry a `snomed_conceptid` and 38,634 carry both `snomed_full_name` and a
`umls_cui`. `concept_name` is populated on all 42,515 and matches `snomed_full_name` wherever
both exist except on 615 rows. So on roughly nine rows in ten the condition **name** is SNOMED
CT's own text, reached through the OMOP vocabulary. Both terminologies have licensors of their
own, and a grant DrugCentral does not hold is not one it can pass on: its CC BY-SA 4.0 covers
DrugCentral. Treat the **codes** (`concept_id`, `snomed_conceptid`, `umls_cui`) as identifiers
and settle your own position with those licensors before republishing the names.

**Deliberately left out of this page**, each because the content is attributed to a third party
and a grant covering downstream users would have to be established first:

- `atc` and `struct2atc` — ATC codes with their level names, 5,678 and 5,430 rows.
- `drug_class` — 3,855 rows, 48 of which carry `source = LEXICOMP`.
- `faers`, `faers_male`, `faers_female` — adverse-event signals keyed on MedDRA terms, which
  these endpoints expose as `meddra_name` and `meddra_code`.
- `pk_az` — pharmacokinetic values the 2027 paper's title calls predicted; every row carries a
  `similarity` and a `confidence` column, so they are model output rather than observation.

## Which neighbour owns what

| you want | use |
|---|---|
| is this drug approved, by which agency, and what is its curated mechanistic target | this skill |
| a drug's own identifier set in one call — ChEMBL, PubChem CID, UNII, CAS, ChEBI, RxNorm | this skill |
| measured potencies with assay type, confidence and the paper they came from | `chembl` |
| Ki/Kd/IC50 with the experimental conditions behind each measurement | `bindingdb` |
| a CID, parent compound, computed properties, similarity or substructure search | `pubchem` |
| the same structure's id in 25 chemistry resources, matched on standard InChIKey | `unichem` |
| the FDA label document itself — full SPL XML, its version history, sections by LOINC code | `dailymed` |
| a search across label text, adverse-event reports or recalls | `openfda` |
| which patents disclose a compound | `surechembl` |
| target–disease association scores assembled across many evidence types | `open-targets` |

DrugCentral's drug–target rows are mostly re-used ChEMBL activities (13,702 of 22,364). If you
want the activities, go to `chembl`, which carries the assay metadata DrugCentral drops.
What DrugCentral adds on top is the `moa` flag, the action type, and the approval and indication
tables — and that is the only reason to come here for a target question.

## The build you are reading

```bash
curl -s https://api.drugcentral.org/health
curl -s https://api.drugcentral.org/dbversion
```

On 2026-12-19 these returned `{"status":"ok","database":"ok","dbversion":56}` and
`{"version":56,"dtime":"2026-09-02T00:55:33.731000"}`. Record `version` and `dtime` with any
result you keep; the API carries no other build stamp, and the download tree is versioned
independently under a `2027/` directory whose files are dated September and October 2026.

## How the API behaves

`https://api.drugcentral.org`, FastAPI, OpenAPI 3.1 at `/openapi.json`, 152 paths on
2026-12-19, every one a GET. Four behaviours decide whether code against it is correct.

**The default `limit` is 10.** Every table endpoint takes `skip` and `limit`; `limit` defaults
to 10 and is capped at 1,000,000, `skip` at 100,000,000. An unparameterised `GET /act_table_full`
returns ten rows and says nothing about the other 22,354. This is the truncation that shape
inspection cannot catch — the ten rows are complete, well-formed and wrong as an answer. Always
pass `limit`, and prove the end of the table by asking for one row past the last one you got.

**404 means two different things and the body is identical.** A row lookup that matches nothing
answers `404 {"detail":"<key> not found"}`. So does a lookup on an id that does not exist:

```
GET /act_table_full/struct_id/22          -> 404 {"detail":"struct_id not found"}
GET /act_table_full/struct_id/999999999   -> 404 {"detail":"struct_id not found"}
```

Struct id 22 is aminomethylbenzoic acid, a real drug with no drug–target row recorded. Struct id
999999999 does not exist. **A drug with no recorded mechanism is a real answer and must not be
reported as a failure, and a nonexistent drug must not be reported as "no mechanism".** The only
way to tell them apart is to resolve the id against `/structures/id/{id}` first. The code below
does that and returns four distinguishable states.

A 404 on a *path that does not exist* answers `{"detail":"Not Found"}` — different text, so a
typo in an endpoint name is distinguishable from an empty result, but only if you compare the
detail string rather than the status code.

**422 is a malformed request**, not an empty one: `GET /structures/id/not-an-int` returns
`422` with a Pydantic validation body. Never fold it into the empty branch.

**Both name endpoints match on substring.** This is the trap that bites first:

```
GET /structures/name/digoxin      -> digoxin, metildigoxin, acetyldigoxin
GET /structures/name/penicillin   -> 5 rows, and none of them is named penicillin
GET /structures/name/insulin      -> 10 rows, first is insulin glargine
GET /synonyms/name/aspirin        -> 10 rows over 3 different drugs
```

`rows[0]` is wrong whenever the exact match is not first, and that is not rare: the drug named
`insulin` is `insulin human`, struct id 5003, while `rows[0]` is insulin glargine. For
`penicillin` no row matches exactly at all, and the answer — benzylpenicillin, 2082 — is only
reachable through an exact **synonym**. Filter to an exact case-folded match on both endpoints,
and report the near misses instead of picking one.

### A fetch door that cannot report a failure as an absence

Write this to `dc.py`.

```python
"""DrugCentral REST access. No key, no account."""
import http.client, json, urllib.request, urllib.parse, urllib.error

API = "https://api.drugcentral.org"

class DrugCentralError(RuntimeError):
    """The instrument failed. Never raised to mean 'the answer is empty'."""

def dc_get(path, missing_key=None, **params):
    """GET one DrugCentral path.

    Returns a list of rows, possibly empty.
    Returns None only when the server answered 404 with the exact body
    {"detail": "<missing_key> not found"} -- that is DrugCentral saying the
    lookup matched no row, and the caller must name the key it looked up on.
    Every other outcome raises, so no failure can be read as 'no data'.
    """
    url = path if path.startswith("http") else API + path
    if params:
        url += "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            status, final = r.status, r.geturl()
            ctype = r.headers.get("Content-Type", "")
            body = r.read()
    except urllib.error.HTTPError as e:
        raw = e.read()
        if e.code == 404 and missing_key is not None:
            try:
                detail = json.loads(raw).get("detail")
            except Exception:
                detail = None
            if detail == f"{missing_key} not found":
                return None
        raise DrugCentralError(f"HTTP {e.code} from {url}: {raw[:200]!r}") from None
    except (urllib.error.URLError, http.client.HTTPException, TimeoutError) as e:
        raise DrugCentralError(f"{url} failed mid-request: {type(e).__name__}: {e}") from None

    if not final.startswith(API + "/"):
        raise DrugCentralError(f"request for {url} ended at {final}")
    if status != 200:
        raise DrugCentralError(f"HTTP {status} from {url}")
    if "application/json" not in ctype:
        raise DrugCentralError(f"{url} returned {ctype!r}, not JSON: {body[:200]!r}")
    try:
        rows = json.loads(body)
    except json.JSONDecodeError as e:
        raise DrugCentralError(f"{url} returned unparseable JSON: {e}") from None
    if not isinstance(rows, list):
        raise DrugCentralError(f"{url} returned {type(rows).__name__}, not a list")
    return rows

def dc_all(path, page=10000):
    """Every row of a table endpoint, with the end of the table proved.

    The default limit is 10, so an unparameterised call returns a truncated
    page and says nothing about it. After paging, this asks for one more row
    past the end: a short final page is only trustworthy if the table stops.
    """
    out, skip = [], 0
    while True:
        rows = dc_get(path, skip=skip, limit=page)
        out += rows
        if len(rows) < page:
            break
        skip += page
    past = dc_get(path, skip=len(out), limit=1)
    if past:
        raise DrugCentralError(
            f"{path} returned {len(out)} rows but row {len(out)} still exists")
    return out
```

Four things that look like belt and braces and are not. The `missing_key` argument means a
404 can only be read as *empty* for the key you actually looked up — a typo'd endpoint, whose
detail is `Not Found`, raises. `final.startswith(API)` compares the URL **arrived at**, not the
one sent, so a redirect off the host raises instead of returning somebody else's JSON. The
`isinstance(rows, list)` check catches an error object that parses as JSON. And `dc_all`'s
probe past the end is what makes a short page evidence rather than a hope.

## Resolve a name to a struct id

Write this to `resolve.py` alongside `dc.py`.

```python
from urllib.parse import quote
from dc import dc_get, DrugCentralError

def resolve(query):
    """Name -> DrugCentral struct_id(s). Never guesses between candidates.

    Returns [(struct_id, preferred_name, how_it_matched)].
    An empty list means DrugCentral holds nothing under that name.

    Both name endpoints match on substring, so their first row is often a
    different drug: /structures/name/penicillin returns five rows and none of
    them is called penicillin. Everything here is filtered to an exact,
    case-folded match, and the near misses are reported rather than used.
    """
    q = query.strip()
    enc, low = quote(q, safe=""), q.casefold()

    byname = dc_get(f"/structures/name/{enc}", missing_key="name") or []
    exact = [(r["id"], r["name"], "preferred name")
             for r in byname if r["name"].casefold() == low]
    if exact:
        return sorted(set(exact))

    syn = dc_get(f"/synonyms/name/{enc}", missing_key="name") or []
    hits = [r for r in syn if r["lname"].casefold() == low]
    orphan = [r for r in hits if r["id"] is None]
    if orphan and not any(r["id"] is not None for r in hits):
        raise DrugCentralError(
            f"{q!r} is a synonym of parent molecule {orphan[0]['parent_id']}, "
            f"which has no structures row; look up a specific salt or ester instead")
    out = []
    for sid in sorted({r["id"] for r in hits if r["id"] is not None}):
        s = dc_get(f"/structures/id/{sid}", missing_key="id")
        if not s:
            raise DrugCentralError(
                f"synonym {q!r} named struct_id {sid}, which /structures does not hold")
        out.append((sid, s[0]["name"], f"synonym {low!r}"))
    if out:
        return out

    near = sorted({(r["id"], r["name"]) for r in byname} |
                  {(r["id"], r["name"]) for r in syn})
    if near:
        raise DrugCentralError(
            f"no drug is named exactly {q!r}; {len(near)} substring neighbours, "
            f"e.g. {near[:5]}")
    return []
```

Run across a panel on 2026-12-19:

| query | result | why |
|---|---|---|
| `digoxin` | `882 digoxin` | three substring hits, one exact |
| `penicillin` | `2082 benzylpenicillin` | no exact preferred name; exact **synonym** |
| `aspirin` | `74 acetylsalicylic acid` | DrugCentral names drugs by INN |
| `sotatercept` | `5815 sotatercept-csrk` | the structure carries the FDA biologic suffix |
| `insulin` | `5003 insulin human` | ten substring hits, one exact synonym |
| `lithium` | raises | a parent molecule, `id` is null — look up `lithium carbonate` |
| `adrenaline` | raises, lists `(-)-adrenaline`, `(-)-noradrenaline` | no exact match in either table |
| `tylenol` | `[]` | brand names are not synonyms (see below) |

Three things that panel settled. **133 of 23,875 synonym rows carry `id: null` and a
`parent_id` instead** — these name a parent molecule with no structure row, and feeding that
null into `/structures/id/` returns a 422. **`preferred_name` takes three values**: `1` on 5,143
rows, `0` on 13, null on 18,719. `0` means explicitly *not* preferred — `sotatercept` is marked
`0` because the structure is `sotatercept-csrk` — so a filter written `preferred_name is not
None` selects 13 rows DrugCentral marked against. Use `== 1`.

**Brand names are not in `synonyms`.** `/synonyms/name/tylenol` is a 404; `/product/product_name/tylenol`
returns 120 rows. The `product` table carries `product_name`, `generic_name`, `ndc_product_code`,
`form`, `route` and `marketing_status` over 150,099 rows — but it has **no join to a struct id**.
`struct2obprod` maps struct ids to a different product table: its 55,242 `prod_id` values
(790,159–845,400) do not intersect `product.id` (3,312,246–3,462,349) at all. So the brand route
is `/product/product_name/{brand}` → read `generic_name` → `resolve()` that. Also note
`marketing_status` has case-variant duplicates (`OTC Monograph Drug` and `OTC MONOGRAPH DRUG`
both appear), so case-fold before grouping on it.

## Mechanism of action

Write this to `mechanism.py`.

```python
from dc import dc_get, DrugCentralError

EXCLUDED_SOURCES = {"DRUGBANK"}   # see "Third-party rows inside DrugCentral"

def mechanism(struct_id, exclude=EXCLUDED_SOURCES):
    """Four distinguishable states, never collapsed into one another."""
    blank = {"struct_id": struct_id, "name": None, "act_rows": 0, "moa": [], "dropped": 0}
    struct = dc_get(f"/structures/id/{struct_id}", missing_key="id")
    if struct is None:
        return {**blank, "state": "no such struct_id"}

    acts = dc_get(f"/act_table_full/struct_id/{struct_id}", missing_key="struct_id")
    if acts is None:
        return {**blank, "name": struct[0]["name"],
                "state": "no drug-target row of any kind is recorded"}

    moa_rows = [a for a in acts if a["moa"] == 1]
    kept = [a for a in moa_rows if a["moa_source"] not in exclude
                                and a["act_source"] not in exclude]
    dropped = len(moa_rows) - len(kept)
    return {
        "state": "curated mechanism" if kept else
                 f"{len(acts)} bioactivity rows, none flagged moa=1",
        "struct_id": struct_id, "name": struct[0]["name"],
        "act_rows": len(acts), "dropped": dropped,
        "moa": [{"target": a["target_name"],
                 "accessions": [x for x in (a["accession"] or "").split("|") if x],
                 "gene": a["gene"],
                 "action_type": a["action_type"],
                 "organism": a["organism"],
                 "evidence": a["moa_source"],
                 "evidence_url": a["moa_source_url"],
                 "first_in_class": a["first_in_class"] == 1} for a in kept]}
```

`moa` is `1` or null — never `0` — so `a["moa"] == 1` and `if a["moa"]` agree here; the explicit
comparison is what keeps them agreeing if a `0` ever appears. `first_in_class` is the same
shape, `1` on 267 of 22,364 rows and null elsewhere. All four states carry the same keys, so a
caller reading `["moa"]` or `["dropped"]` never hits a `KeyError` on the branch it did not expect.

The source filter is live, not decorative. Alclofenac is struct id 107, and its single curated
mechanism row carries `moa_source = DRUGBANK`:

```python
from mechanism import mechanism          # the function above
print(len(mechanism(107)["moa"]), mechanism(107)["dropped"])              # -> 0 1
print(len(mechanism(107, exclude=set())["moa"]),
      mechanism(107, exclude=set())["dropped"])                           # -> 1 0
```

Run on 2026-12-19 it prints `0 1` then `1 0`. The default drops the row and says it dropped one;
passing `exclude=set()` keeps it. Whichever you choose, the count is reported rather than
silently applied — a filter that never says what it removed is indistinguishable from a filter
that never fires.

### Reading a row

`accession` and `gene` are **pipe-delimited** when the target is a complex: 1,207 of 22,364 rows
carry more than one accession (`P18597|P27112`), 1,186 carry more than one gene symbol, and 470
carry no gene at all. A join against a UniProt table on the raw string silently loses those
5.4%. The accession *lookup* endpoint already matches pipe members exactly and
case-insensitively — `/act_table_full/accession/P27112` finds the `P18597|P27112` rows — so the
splitting that matters is on the way out, not the way in.

`tdl` is the Target Development Level and is pipe-repeated per component, which is why
`Tclin|Tclin|Tclin` appears. Over 22,364 rows: `Tclin` 9,895, `Tchem` 5,093, `Tbio` 1,226,
`Tdark` 69, null 5,440, the rest pipe-joined combinations.

**`act_value` is a negative log, and `act_unit` is null on all 22,364 rows.** Every non-null
`act_value` lies between 0.44 and 13.0 — 20,752 of them, none equal to zero. Spot-checks against
published affinities are consistent with a p-scale: haloperidol at D(2) reads `Ki 9.7` (≈0.2 nM),
imatinib at ABL1 `Kd 8.96` (≈1.1 nM), atorvastatin at HMG-CoA reductase `IC50 8.42` (≈3.8 nM).
Reading 8.42 as nanomolar is wrong by eight orders of magnitude. `act_type` is `Ki` (8,261),
`IC50` (6,944), `Kd` (4,433), `EC50` (1,008), null (1,616) and ten rarer types; `relation` is `=`
on 20,479 rows, null on 1,864, and `~`, `>` or `-` on 21.

## Where it is approved — three agencies, never a boolean

**The API has no approval endpoint.** None of its 152 paths contains the string `approv`.
Approval lives in four static CSVs and in the `approval` table of the dump. The CSVs have **no header row** and two columns, struct id and name:

```python
import csv, io, urllib.request
from dc import DrugCentralError

AGENCIES = {"FDA":  "https://drugcentral.org/static/FDA_Approved.csv",
            "EMA":  "https://drugcentral.org/static/EMA_Approved.csv",
            "PMDA": "https://drugcentral.org/static/PMDA_Approved.csv"}

def approval_lists():
    """struct_id -> set of agencies that have approved it."""
    out = {}
    for agency, url in AGENCIES.items():
        with urllib.request.urlopen(url, timeout=120) as r:
            if r.status != 200:
                raise DrugCentralError(f"HTTP {r.status} for {url}")
            text = r.read().decode("utf-8-sig")
        rows = list(csv.reader(io.StringIO(text)))
        if not rows or len(rows[0]) != 2 or not rows[0][0].isdigit():
            raise DrugCentralError(
                f"{url} is not the two-column headerless CSV expected; first row {rows[:1]}")
        for sid, _name in rows:
            out.setdefault(int(sid), set()).add(agency)
    return out
```

The `rows[0][0].isdigit()` check is the guard that matters: skip a header that is not there and
you lose a drug, and nothing else in the pipeline would notice.

Counted on 2026-12-19: **FDA 2,331, EMA 456, PMDA 435**, union 2,497 distinct struct ids. All
three agencies: 168 — which is exactly the row count of the fourth CSV,
`FDA+EMA+PMDA_Approved.csv`, so the files are internally consistent. 63 drugs are on the EMA
list and not the FDA one (agomelatine, idebenone, landiolol among them), 116 on the PMDA list
and not the FDA one, and 1,787 are FDA-only.

**Do not flatten this.** "Approved" is a three-valued answer here, and the three lists disagree
on 2,329 of the 2,497 drugs that appear in any of them.

**And do not read the EMA and PMDA lists as those agencies' registers.** 456 EMA entries against
2,331 FDA entries is not a statement about European medicine. DrugCentral's About page says so
itself, of drugs approved outside the US:

> regulatory approval information can't be verified

Treat the FDA list as the complete one and EMA/PMDA as partial. An absence there is weak
evidence, and a write-up should say which list it checked.

**`structures.status` is not approval.** It takes four values over 5,116 structures — null
3,295, `OFP` 1,086, `OFM` 442, `ONP` 293 — and cross-tabulating it against the FDA list shows
682 FDA-approved drugs with a null status and 67 `OFP`/`OFM` drugs that are not on the FDA list
at all. Whatever it encodes, it does not encode approval. This page does not say what it does
encode, because that was not measurable from the API.

## Indications, contraindications and off-label use

One endpoint carries all of them, and the type field is the whole game:

```python
from dc import dc_get

def conditions(struct_id):
    rows = dc_get(f"/omop_relationship/struct_id/{struct_id}", missing_key="struct_id")
    if rows is None:
        return {"state": "no condition row recorded", "by_type": {}}
    by_type = {}
    for r in rows:
        by_type.setdefault(r["relationship_name"], []).append({
            "concept_id": r["concept_id"],          # OMOP concept id
            "umls_cui": r["umls_cui"],              # may be null
            "snomed_conceptid": r["snomed_conceptid"],
            "name": r["concept_name"],              # SNOMED CT text on ~91% of rows
        })
    return {"state": "ok", "by_type": {k: v for k, v in sorted(by_type.items())}}
```

Over 42,515 rows on 2026-12-19: **`contraindication` 27,755, `indication` 12,231, `off-label
use` 2,525**, plus `symptomatic treatment` 2, `reduce risk` 1 and `diagnosis` 1. Contraindications
outnumber indications better than two to one, so code that reads `concept_name` without
filtering `relationship_name` reports a drug's contraindications as what it treats. Warfarin on
this build has 11 indications and 58 contraindications; metformin has 4 and 58.

12,231 indication rows cover 2,845 distinct drugs. The three singleton relationship types are
real values, not noise, and a `relationship_name == "indication"` filter is the only safe
default.

## From a target to its approved drugs

```python
from dc import dc_get

def drugs_against(accession, approvals, exclude={"DRUGBANK"}):
    """UniProt accession -> approved drugs with a curated MoA against it."""
    rows = dc_get(f"/act_table_full/accession/{accession}", missing_key="accession")
    if rows is None:
        return None                      # no activity row of any kind on this accession
    out = []
    for r in rows:
        if r["moa"] != 1:
            continue
        if r["moa_source"] in exclude or r["act_source"] in exclude:
            continue
        s = dc_get(f"/structures/id/{r['struct_id']}", missing_key="id")
        out.append((r["struct_id"], s[0]["name"] if s else None, r["action_type"],
                    ",".join(sorted(approvals.get(r["struct_id"], ()))) or "not listed",
                    r["moa_source"]))
    return sorted(set(out))
```

`None` and `[]` are different answers and must stay different: `None` means DrugCentral records
no activity at all on that accession, `[]` means it records activity but no curated mechanism.
`P08183` (P-glycoprotein) is the second case — 97 activity rows, zero with `moa = 1`, which is
the right answer for an efflux transporter that is nobody's mechanism of action. `ZZZZZZ` is the
first.

Observed 2026-12-19 with the default exclusion: `P00533` (EGFR) 18, `P11229` (CHRM1) 29,
`Q9UM73` (ALK) 7, `P35354` (PTGS2) 49. Without it, CHRM1 returns 30 and PTGS2 50 — the one extra
row each is a `moa_source = DRUGBANK` row, so the filter is visible in the answer rather than
buried in it.

## Get the files

Four artefacts, measured on 2026-12-19. Resolve the paths from the download page each time: the
directories are **not** consistently versioned, and the page links one file from a 2021
directory.

```bash
set -eu
mkdir -p drugcentral && cd drugcentral
BASE=https://unmtid-dbs.net/download/DrugCentral/2027

# 1. the drug-target table: 956583 bytes gzipped, 22364 data rows, 20 columns
curl -fsSL -o drug.target.interaction.tsv.gz "$BASE/drug.target.interaction.tsv.gz"
gunzip -kf drug.target.interaction.tsv.gz
rows=$(( $(wc -l < drug.target.interaction.tsv) - 1 ))
echo "drug-target rows: $rows"
[ "$rows" -ge 22000 ] || { echo "FAIL: short file, expected >=22000 rows" >&2; exit 1; }

# 2. approval, one headerless two-column CSV per agency
for a in FDA EMA PMDA; do
  curl -fsSL -o "${a}_Approved.csv" "https://drugcentral.org/static/${a}_Approved.csv"
  echo "$a: $(wc -l < ${a}_Approved.csv) rows"
done

# 3. structures: 4310 records, tags ID, PREFERRED_NAME, CAS_RN, SYNONYMS, URL
curl -fsSL -o structures.molV3.sdf.gz "$BASE/structures.molV3.sdf.gz"
echo "sdf records: $(gunzip -c structures.molV3.sdf.gz | grep -c '^\$\$\$\$')"
```

`curl -f` fails the command on a 4xx or 5xx instead of writing the error page into the file, and
the row-count floor is what stops a truncated download passing as a short table. Note what `-f`
does **not** cover: the download page's dump link points at `https://drugcentral.org/ActiveDownload`,
which answers **200 with an 8,789-byte HTML interstitial page, not the dump**. A 200 passes `-f`,
so saving it to a `.pgdump` file succeeds and the failure surfaces later, inside `pg_restore`, on
a file that is a web page. The real dump URL is on that page and is spelled out below; the
magic-byte check is what catches the mistake if you follow the link instead.

**What each file is good for, measured:**

- `drug.target.interaction.tsv.gz` — 956,583 bytes, 5,472,138 uncompressed, 22,364 rows, 20
  columns. Row-for-row identical to the API's `act_table_full`, with the same source counts.
  It adds `DRUG_NAME`; the API adds `act_id`, `target_id`, `act_ref_id`, `moa_ref_id` and
  `first_in_class`. **So the whole mechanism surface is available without a database.**
- `FDA_Approved.csv` 42,482 bytes / 2,331 rows; `EMA_Approved.csv` 8,099 / 456;
  `PMDA_Approved.csv` 7,716 / 435; `FDA+EMA+PMDA_Approved.csv` 2,937 / 168.
- `structures.molV3.sdf.gz` 736,192 bytes, 4,310 records; `structures.molV2.sdf.gz` 1,409,736
  bytes, **also 4,310 records**, counted on `$$$$` terminators. The download page presents the
  V3000 file as the one that also carries records with undefined structure, so the equal counts
  are worth knowing before choosing between them. Both are short of the 5,116 structures the API
  serves, 4,380 of which carry a SMILES. Each record has five tags: `ID`, `PREFERRED_NAME`,
  `CAS_RN`, `SYNONYMS`, `URL`.
- **Do not use `structures.smiles.tsv`.** The download page links it from
  `DrugCentral/2021_09_01/`. It is dated 2021-11-12, has 4,099 data rows against 5,116
  structures live today, and is the clearest case of the unversioned-directory problem. Use
  `/structures/tsv?limit=100000` instead, which returned all 5,116 rows in 2,536,271 bytes with
  29 columns and no molfile.

**The full relational dump**, for the tables the API does not expose:

```bash
# 1378106682 bytes, Last-Modified 2026-09-27, magic bytes PGDMP (custom format)
set -eu
DUMP=Drugcentral_2026-09-25.pgdump
curl -fsSL -o "$DUMP" \
  "https://unmtid-dbs.net/download/DrugCentral/2027/db_dump/$DUMP"
head -c 5 "$DUMP" | grep -qx PGDMP || { echo "$DUMP is not a dump" >&2; exit 1; }
createdb drugcentral
pg_restore -d drugcentral --no-owner --no-privileges "$DUMP"
```

A plain-SQL alternative, `drugcentral.dump.09022026.sql.gz`, sits beside it at 1,413,944,156
bytes. Restoring either needs PostgreSQL 16 and, for the structure columns, the RDKit cartridge.
**Most questions do not need it.** Mechanism, structures, identifiers, synonyms, indications,
products, ATC and targets are all on the API. What the dump adds is the `approval` table the
four CSVs are cut from — DrugCentral publishes the join itself, and it keys on `approval.type`
being `FDA`, `EMA` or `PMDA` — the parent-molecule table those 133 orphan synonyms point at,
which has no endpoint, and the `faers` and `pk_az` tables this page leaves out on licensing
grounds.

### Identifier joins

```python
from dc import dc_get

def xrefs(struct_id):
    rows = dc_get(f"/identifier/struct_id/{struct_id}", missing_key="struct_id")
    out = {}
    for r in (rows or []):
        out.setdefault(r["id_type"], []).append(r["identifier"])
    struct = dc_get(f"/structures/id/{struct_id}", missing_key="id")
    if struct:                                  # primary CAS is not in `identifier`
        out["CAS_RN"] = [struct[0]["cas_reg_no"]] if struct[0]["cas_reg_no"] else []
        out["INCHIKEY"] = [struct[0]["inchikey"]] if struct[0]["inchikey"] else []
    return out
```

87,135 identifier rows over 5,115 of the 5,116 structures, in 21 types. Coverage on 2026-12-19,
for the ones this registry already speaks: `ChEMBL_ID` 6,854, `UNII` 5,235, `PUBCHEM_CID` 5,051,
`CHEBI` 5,262, `INN_ID` 4,351, `RXNORM` 3,661, `IUPHAR_LIGAND_ID` 2,314, `PDB_CHEM_ID` 1,420.
The counts exceed the drug count because a drug can carry several ids of a type — always read
the result as a list.

**The primary CAS number is not in this table.** It is `structures.cas_reg_no`, present on 5,063
of 5,116 structures; `SECONDARY_CAS_RN` (2,329 rows) holds only the secondary assignments. A
join written against `identifier` alone misses the primary number on every drug. `inchikey` is
likewise on `structures`, populated on 4,380. To take an identifier set further, `unichem`
matches on standard InChIKey across 25 resources.

## Try it

**Data.** DrugCentral's live REST API and its FDA approval CSV. CC BY-SA 4.0, no account or key,
both reachable on 2026-12-19. The example is routed through the two traps that cost the most:
`penicillin`, whose `/structures/name` lookup returns five rows and no exact match, and
`sodium chloride`, which is a real FDA-approved drug with no drug–target row at all.

**Run.** In a fresh empty directory, with nothing else set up:

```bash
COLD=$(mktemp -d) && cd "$COLD"
cat > tryit.py <<'PY'
import csv, io, json, urllib.request, urllib.error
from urllib.parse import quote

API = "https://api.drugcentral.org"
class DCError(RuntimeError): pass

def get(path, missing_key=None):
    url = API + path
    try:
        with urllib.request.urlopen(url, timeout=60) as r:
            if not r.geturl().startswith(API + "/"):
                raise DCError(f"{url} ended at {r.geturl()}")
            if "application/json" not in r.headers.get("Content-Type", ""):
                raise DCError(f"{url} is not JSON")
            rows = json.loads(r.read())
    except urllib.error.HTTPError as e:
        body = e.read()
        if e.code == 404 and missing_key is not None:
            try: detail = json.loads(body).get("detail")
            except Exception: detail = None
            if detail == f"{missing_key} not found":
                return None
        raise DCError(f"HTTP {e.code} from {url}: {body[:120]!r}") from None
    if not isinstance(rows, list):
        raise DCError(f"{url} returned {type(rows).__name__}")
    return rows

def resolve(q):
    enc, low = quote(q, safe=""), q.casefold()
    byname = get(f"/structures/name/{enc}", "name") or []
    exact = [(r["id"], r["name"]) for r in byname if r["name"].casefold() == low]
    if exact:
        return sorted(set(exact)), len(byname)
    syn = get(f"/synonyms/name/{enc}", "name") or []
    sids = sorted({r["id"] for r in syn
                   if r["lname"].casefold() == low and r["id"] is not None})
    return [(s, get(f"/structures/id/{s}", "id")[0]["name"]) for s in sids], len(byname)

with urllib.request.urlopen(API + "/dbversion", timeout=60) as r:
    ver = json.loads(r.read())          # this one endpoint returns an object, not a list
print(f"dbversion {ver['version']} built {ver['dtime'][:10]}")

with urllib.request.urlopen(
        "https://drugcentral.org/static/FDA_Approved.csv", timeout=120) as r:
    rows = list(csv.reader(io.StringIO(r.read().decode("utf-8-sig"))))
assert rows[0][0].isdigit(), f"FDA csv has a header after all: {rows[0]}"
fda = {int(a) for a, _ in rows}
print(f"FDA list: {len(fda)} struct ids")

for q in ["penicillin", "sodium chloride", "efinaconazole"]:
    hits, raw = resolve(q)
    assert len(hits) == 1, f"{q}: expected one exact hit, got {hits}"
    sid, name = hits[0]
    acts = get(f"/act_table_full/struct_id/{sid}", "struct_id")
    exists = get(f"/structures/id/{sid}", "id") is not None
    assert exists, f"{q}: resolved to {sid} which /structures does not hold"
    if acts is None:
        state, moa = "no drug-target row recorded", []
    else:
        moa = [a for a in acts if a["moa"] == 1
               and a["moa_source"] != "DRUGBANK" and a["act_source"] != "DRUGBANK"]
        state = "curated mechanism" if moa else "activity rows, no moa=1"
        for a in acts:
            assert a["act_unit"] is None, f"{q}: act_unit is {a['act_unit']!r}, not null"
            if a["act_value"] is not None:
                assert 0.0 < a["act_value"] <= 14.0, \
                    f"{q}: act_value {a['act_value']} is outside the p-scale range"
    omop = get(f"/omop_relationship/struct_id/{sid}", "struct_id") or []
    ind = sum(1 for r in omop if r["relationship_name"] == "indication")
    print(f"{q:16s} -> {sid:<5} {name:<22s} substring_hits={raw} "
          f"FDA={'yes' if sid in fda else 'no':3s} acts={0 if acts is None else len(acts):<3} "
          f"moa={len(moa)} ind={ind}  [{state}]")
    for a in moa:
        print(f"     {a['action_type']:<10} {a['target_name'][:38]:<38} "
              f"{a['accession']}  [{a['organism'][:28]}]  via {a['moa_source']}")

missing = get("/act_table_full/struct_id/999999999", "struct_id")
real_but_empty = get("/act_table_full/struct_id/22", "struct_id")
assert missing is None and real_but_empty is None, "the 404 bodies have diverged"
assert get("/structures/id/22", "id") is not None, "struct 22 should exist"
assert get("/structures/id/999999999", "id") is None, "struct 999999999 should not exist"
print("absence check: /act_table_full 404 is identical for an empty drug and a missing one; "
      "/structures/id tells them apart")
PY
python3 tryit.py
```

**Expect.**

Invariants — a failure here means this page is wrong, not that upstream moved:

- `resolve("penicillin")` returns exactly one struct id even though `/structures/name/penicillin`
  returns several rows and none of them is named `penicillin`.
- `act_unit` is null on every row returned, and every non-null `act_value` satisfies
  `0 < v <= 14`. That bound is deliberately wider than today's observed 0.44–13.0, so a new row
  is not a failure; a value with a unit, or a raw nanomolar number, is, and it breaks the
  reading in *Reading a row*.
- A 404 is only read as "empty" when its `detail` names the key that was looked up. Mutating
  that test to accept any 404 makes a typo'd endpoint — `/act_table_fulll/...` — return `None`
  instead of raising, which a caller reads as "no mechanism recorded". Both directions were
  checked.
- `/act_table_full/struct_id/22` and `/act_table_full/struct_id/999999999` both answer 404 with
  the same detail, while `/structures/id/22` answers 200 and `/structures/id/999999999` answers
  404. That asymmetry is the whole reason `mechanism()` resolves the id first.
- The FDA CSV's first row parses as a struct id. If a header ever appears, the assertion fires
  rather than the count quietly dropping by one.

Observed on 2026-12-19, against dbversion 56 built 2026-09-02 — a mismatch is drift to check,
not a bug:

```
dbversion 56 built 2026-09-02
FDA list: 2331 struct ids
penicillin       -> 2082  benzylpenicillin       substring_hits=5 FDA=yes acts=4   moa=1 ind=82  [curated mechanism]
     INHIBITOR  Bacterial penicillin-binding protein   P02918|P02919|P08506|P0AD65|P0AD68|P0AEB2|P24228  [Escherichia coli (strain K12]  via CHEMBL
sodium chloride  -> 4198  sodium chloride        substring_hits=1 FDA=yes acts=0   moa=0 ind=0  [no drug-target row recorded]
efinaconazole    -> 4874  efinaconazole          substring_hits=1 FDA=yes acts=1   moa=1 ind=3  [curated mechanism]
     INHIBITOR  Lanosterol 14-alpha demethylase        F2SHH3  [Trichophyton rubrum (strain ]  via CHEMBL
absence check: /act_table_full 404 is identical for an empty drug and a missing one; /structures/id tells them apart
```

Three lines, three things worth looking at. Benzylpenicillin's mechanism row carries **seven
pipe-delimited accessions** in one string — the multi-accession case from *Reading a row*, and a
join against UniProt on that raw value matches nothing. Sodium chloride is FDA-approved with
zero drug–target rows, reported as a fact rather than a failure. And neither mechanism target is
human — `Escherichia coli` for benzylpenicillin, *Trichophyton rubrum* for efinaconazole — which
is the species point from *Limits* arriving in the first example a reader runs.

## Limits worth stating in a write-up

- **Scale.** 5,116 active ingredients, 2,331 FDA-approved, 22,364 drug–target rows, 3,030 of
  them a curated mechanism over 2,037 drugs. DrugCentral is a compendium of approved and
  investigational ingredients, not a screening library.
- **Mechanism coverage is partial, and the gap is large.** Of the 2,331 FDA-approved drugs,
  1,599 (68.6%) have at least one `moa = 1` row, 1,859 (79.8%) have any drug–target row, and
  **472 (20.2%) have none at all**. A pipeline that treats a missing mechanism as a failed
  lookup will be wrong on one FDA-approved drug in five.
- **The mechanism is a judgement.** 1,679 of the 3,030 marked rows carry `moa_source = CHEMBL`,
  803 come from a drug label and 380 from the literature. Cite the `moa_source_url` rather than
  DrugCentral alone, and do not present an action type as a measurement.
- **Approval is per agency and the non-FDA lists are partial.** See the approval section.
- **Targets are not all human.** 16,926 of 22,364 rows are *Homo sapiens*; the rest span 276
  other organisms, led by rat (2,159), mouse (643) and cow (315). An unfiltered target list
  mixes species.
- **The build moves.** `dbversion` was 56 on 2026-12-19, built 2026-09-02; the download tree's
  `2027/` files are dated 2026-09-27 and 2026-10-22. Record the version with the result.

## Sources

- DrugCentral — <https://drugcentral.org/>
- Licence — <https://drugcentral.org/privacy>, link target
  <https://creativecommons.org/licenses/by-sa/4.0/legalcode>
- REST API and its OpenAPI document — <https://api.drugcentral.org/docs>,
  <https://api.drugcentral.org/openapi.json>
- Downloads — <https://drugcentral.org/download>,
  <https://unmtid-dbs.net/download/DrugCentral/2027/>
- DrugCentral 2027 — PMID:43107689
- DrugCentral 2023 — PMID:36484092
- DrugCentral 2021 — PMID:33151287
- DrugCentral — PMID:27789690
