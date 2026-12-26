---
name: drugcentral
description: Approved drugs and their curated mechanism-of-action targets from DrugCentral's open REST API and bulk files — a name to a struct id, the action type and the evidence behind it, and FDA, EMA and PMDA approval as three answers, never one boolean.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.1
tags: [public-data, drug-discovery, cheminformatics, licensing]
covers: [drugcentral, approved drugs, drug approval, fda, ema, pmda, mechanism of action, moa, drug target, action type, inhibitor, agonist, antagonist, indication, contraindication, off-label, snomed ct, snomed concept id, omop, umls cui, atc code, inn, struct id, chembl id, pubchem cid, unii, cas registry number, identifier mapping, drug repurposing, target to drug]
papers: [PMID:43107689, PMID:36484092, PMID:33151287, PMID:27789690]
access: [open]
datasets: ["https://api.drugcentral.org/dbversion", "https://api.drugcentral.org/structures/name/efinaconazole", "https://api.drugcentral.org/act_table_full/struct_id/4874", "https://api.drugcentral.org/omop_relationship/struct_id/4874", "https://api.drugcentral.org/omop_relationship/snomed_conceptid/10692761000119107", "https://api.drugcentral.org/struct2atc/struct_id/4874", "https://api.drugcentral.org/structures/name/penicillin", "https://drugcentral.org/static/FDA_Approved.csv", "https://unmtid-dbs.net/download/DrugCentral/2027/drug.target.interaction.tsv.gz"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-21
  against: DrugCentral DRS API 2.0.0 live at api.drugcentral.org, dbversion 56 built 2026-09-02, and the 2027 download tree on unmtid-dbs.net / Python 3.14.6 standard library only / curl 8.7.1 / jq 1.7.1 / macOS 27.2.1, no key or account
  executed: 15
  unverified: 1
  unverified_reason: The pg_restore block in Get the files was not run. The custom-format dump is 1378106682 bytes and needs a PostgreSQL 16 server plus the RDKit cartridge to load, and this host has neither. Its URL, byte length, Last-Modified date and PGDMP magic bytes were read with a range request, and the block's magic-byte guard was tested both ways. Re-run from a host with PostgreSQL 16 and about 20 GB free.
---

# DrugCentral — approved drugs and their mechanism-of-action targets

DrugCentral, from the University of New Mexico's Division of Translational Informatics, is a
compendium of drug **active ingredients**: one row per chemical entity, with a structure, the
regulators that have approved it, the targets it acts on, which of those targets is the
curated **mechanism of action**, coded indications and contraindications, and a sheaf of
cross-references to other chemistry and terminology resources.

**Condition lookups here return codes, not names.** On 90.8% of the condition rows the
human-readable name is SNOMED CT text arriving through the OMOP vocabulary, and SNOMED CT is
affiliate-licensed — free in Member countries, licensed elsewhere. The code is a reference;
the name is SNOMED's text. So `conditions()` below returns the `snomed_conceptid` and the
relationship type and omits the name, and *Resolving a code to a name* tells you where to
resolve it yourself and what decides whether you may.

The useful thing here is the mechanism-of-action call. A bioactivity table tells you a drug
binds forty proteins; it does not tell you which one the drug works through. DrugCentral marks
one or more rows per drug with `moa = 1`, attaches an **action type** — 24 named ones across the
table, led by `INHIBITOR`, `AGONIST` and `ANTAGONIST` — and records where that judgement came
from. On the build read on 2026-12-21 that is 3,030 marked rows over 2,037 distinct drugs,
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

Read at source on 2026-12-21. The licence is at **<https://drugcentral.org/privacy>**, which is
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

That URL was followed on 2026-12-21 and returns the legal code titled *Attribution-ShareAlike
4.0 International*. The badge at `drugcentral.org/static/images/privacy.png` is the CC **BY-SA**
mark, which corroborates the elements but carries no version. So: **CC BY-SA 4.0**, identified
by the link rather than by the prose. A reader who only reads the sentence cannot tell which
Creative Commons licence applies, and should not assume CC BY.

**Commercial use is allowed.** Share-alike is not non-commercial. Two obligations follow, and they
attach to different things, so it is worth reading which is which in the legal code rather than
taking the usual summary.

**Attribution attaches to sharing at all.** §3(a) applies "If You Share the Licensed Material
(including in modified form)", so a subset you publish carries the attribution conditions even
though nothing about it is adapted. §2(a)(1) is what permits the subset: it grants the right to
"reproduce and Share the Licensed Material, in whole or in part".

**Share-alike attaches only to Adapted Material**, which §1 defines narrowly:

> material subject to Copyright and Similar Rights that is derived from or based upon the
> Licensed Material and in which the Licensed Material is translated, altered, arranged,
> transformed, or otherwise modified in a manner requiring permission under the Copyright and
> Similar Rights held by the Licensor

The operative clause is *in a manner requiring permission*. So **filtering rows out, or sorting
and re-laying-out the ones you keep, is not by itself an adaptation** — it is the part-sharing
§2(a)(1) already grants, and of format and technical changes §2(a)(4) says in terms that "simply
making modifications authorized by this Section 2(a)(4) never produces Adapted Material". An
earlier version of this page said any filtered, joined or reshaped table is an adaptation. That is
too broad for the copyright limb, and the correction loosens rather than tightens: publishing a
selection of DrugCentral rows is an attribution question, not a licence-inheritance one.

**Where share-alike does apply to a database is a separate clause.** §4 applies "Where the
Licensed Rights include Sui Generis Database Rights" — a right EU and UK law create and US law
does not, so whether this paragraph reaches you depends on where you are. Where it does, §4(a)
confirms the right "to extract, reuse, reproduce, and Share all or a substantial portion of the
contents", and §4(b) is the clause that imposes share-alike:

> if You include all or a substantial portion of the database contents in a database in which
> You have Sui Generis Database Rights, then the database in which You have Sui Generis Database
> Rights (but not its individual contents) is Adapted Material, including for purposes of
> Section 3(b)

So loading a substantial portion of DrugCentral into your own database makes **your database**
(not the rows) Adapted Material, and §3(b) then requires an Adapter's Licence with the same
elements, this version or later, or a BY-SA Compatible License. That is the clause most likely to
reach a working pipeline, and it turns on *substantial portion* and on whether you hold a database
right at all, neither of which this page can settle for you.

A private analysis you never hand to anyone does not trigger share-alike at all, because every
condition above hangs on Sharing. Whether a model trained on the data is Adapted Material is not
settled by the licence text and this page does not decide it. Read §1, §2(a), §3 and §4 at
<https://creativecommons.org/licenses/by-sa/4.0/legalcode>, which is DrugCentral's own link
target; the quotations above were read there on 2026-12-21.

**This page is original text, CC-BY-4.0, by Heureka Labs.** It reproduces no DrugCentral prose,
field documentation or worked examples. Every count in it was measured here on 2026-12-21 from
the live API and the published files; where a field's meaning is stated, it is stated from what
was measured, and where it was not measurable it is left unexplained rather than guessed.

It also reproduces **no SNOMED CT term and no MedDRA term**, and **no row of the `atc` table**, so
no ATC level name. Two different kinds of assurance sit behind that, and they have different
standing, so they are named separately rather than run together.

- **Structural, and tested here.** Every condition on this page is named by a code.
  `concept_name` and `snomed_full_name` are stripped inside `dc_get`, before any caller sees a
  row, and the *Try it* block asserts on every row it reads, from every endpoint it touches, that
  neither key is present. No block on this page fetches a `faers` row or an `atc` row at all.
  `concept_name`, `snomed_full_name` and `meddra_name` appear in this file only as the names of
  columns being declined.
- **A text scan, run at build time on 2026-12-21, and not reproducible from this page.** Every
  distinct value of `omop_relationship.concept_name` and `omop_relationship.snomed_full_name`, and
  every distinct `faers.meddra_name` over the first 100,000 rows of that table, was matched
  against this file as a whole-token case-insensitive search. **None matched.** The script that
  did it is not part of this skill and cannot be: it needs the name columns in hand, which is the
  one thing the door takes away. Earlier versions of this paragraph quoted the vocabulary sizes
  behind the scan; those counts are gone, because a page should not state a figure its own blocks
  cannot derive. Read the result as a build-time check with no standing reproduction, and note the
  MedDRA half carries a second bound on top — 100,000 rows is a defined slice of `faers`, not all
  of it.

Where a *drug* is named it comes from `structures.name`,
DrugCentral's own INN-based naming, which is DrugCentral's to license — and a few drug names
coincide with ATC level-4 labels (`Lithium`, `Sodium`) without being taken from there.

**Two places in this skill do touch name-bearing rows, and both are a choice rather than an
oversight.** The distinction being drawn throughout is between *fetching* a row and *returning or
printing* a name out of it, so the two have to be named rather than left for a reader to notice.
A third toucher is the build-time scan above, which is not in this skill and is counted separately
for that reason: it read the two columns to check this file against them and printed nothing but
whether anything matched.

- **The `datasets:` list in the frontmatter includes two raw condition endpoints**,
  `/omop_relationship/struct_id/4874` and
  `/omop_relationship/snomed_conceptid/10692761000119107`. They are there because the registry
  probes every declared dataset to see whether a reader could still fetch it, and these two are
  the endpoints the condition functions depend on; dropping them would leave the page's main
  narrowed call with no liveness check, which is a worse failure than the one it would avoid.
  Measured on 2026-12-21: the probe sends `HEAD` first, which this API answers
  `405 Method Not Allowed` with `allow: GET`, and then falls back to a `Range: bytes=0-0` GET —
  and the API ignores the range, so the whole row set arrives, 824 bytes for the first URL and
  1,342 for the second. The probe reads the status and discards the body; nothing in the registry
  prints, stores or indexes it. So: a name-bearing row is fetched, and no name is returned,
  printed or republished — which is the same distinction the rest of this page runs on.
- **The `pg_restore` block in *Get the files* puts the names on your disk.** The dump contains
  `omop_relationship` and `atc` whole, so restoring it gives you `concept_name`,
  `snomed_full_name` and the ATC level names. That block is marked optional and nothing else on
  this page needs it. Restoring it is you obtaining SNOMED CT and WHO text under your own
  position, from DrugCentral's own distribution, which is exactly the thing *Resolving a code to
  a name* says to settle before you do it — and republishing what you restore is a separate
  decision again.

## Third-party rows inside DrugCentral, counted

DrugCentral's own grant does not extend to content it carries from elsewhere, so the sources
were counted rather than assumed. All counts are from the 2026-12-21 build.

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

**The condition table carries SNOMED CT and UMLS content, and that is why this page returns
codes.** Counted field by field over all 42,515 `omop_relationship` rows on 2026-12-21:

| field | rows non-null | |
|---|---:|---|
| `concept_id` (OMOP) | 42,515 | every row |
| `concept_name` | 42,515 | every row |
| `snomed_conceptid` | 38,602 | 90.8% |
| `snomed_full_name` | 38,634 | 32 more than the code |
| `umls_cui` | 38,636 | |
| `snomed_full_name` **and** `umls_cui` | 38,630 | |

So on nine
rows in ten the condition **name** is SNOMED CT's own text reached through the OMOP vocabulary,
and both terminologies have licensors of their own. A grant DrugCentral does not hold is not one
it can pass on: its CC BY-SA 4.0 covers DrugCentral. The **codes** are references to those
terminologies rather than text out of them, so the codes are what this page returns and the
names are what it leaves behind — structurally, in the function, not as advice in a paragraph.

**32 rows carry a SNOMED name and no SNOMED code**, and **0 carry a code and no name**. Those two
column totals, 38,602 and 38,634, establish only a net difference of 32 and nothing about which
rows; the split is a row-level cross-tab, and the block in *Reproducing the whole-table counts*
below is the one that computes it, so you do not have to take the 32-and-0 from this paragraph.
The asymmetry is the one place where dropping the name loses something the code cannot replace,
and it is 0.08% of the table.

**The same rule, applied to the other vendor terminologies in the database.** Each line below
separates the codes from the text, because that is the distinction that decides what a page may
reproduce:

- **ATC — codes in, level names out.** `struct2atc` carries three columns and nothing else
  (`id`, `atc_code`, `struct_id`): 5,430 rows, 3,423 drugs, 4,954 distinct codes, every one in
  the seven-character level-5 form. There is no WHO text in it, so the codes are in — see *ATC
  codes* below. The `atc` table (5,678 rows) adds `l1_name` … `l4_name`, which is the WHO
  Collaborating Centre's own ATC index text, and that stays out for the same reason the SNOMED
  names do. `atc` also carries `chemical_substance`, the WHO substance name, which is text on
  the same footing.
- `drug_class` — 3,855 rows, `source` `DRUGDB` on 3,807 and `LEXICOMP` on 48. Out: the class
  name *is* the row, and there is no code beside it to keep instead.
- `faers`, `faers_male`, `faers_female` — adverse-event signals, which these endpoints expose
  as both `meddra_name` and `meddra_code` alongside the signal columns (`llr`, `drug_ae`,
  `no_drug_ae`). Out in full. MedDRA has its own licensor and its own terms, which this page
  has not read, and the code-not-name split does not rescue it here: a likelihood ratio with
  the term stripped off is a number with no subject.
- `pk_az` — pharmacokinetic values the 2027 paper's title calls predicted; every row carries a
  `similarity` and a `confidence` column, so they are model output rather than observation. Out
  on quality grounds, not licensing.

## Which neighbour owns what

| you want | use |
|---|---|
| is this drug approved, by which agency, and what is its curated mechanistic target | this skill |
| a drug's own identifier set in one call — ChEMBL, PubChem CID, UNII, CAS, ChEBI, RxNorm | this skill |
| which condition **codes** a drug is indicated or contraindicated against | this skill |
| what a SNOMED CT code *means* — its term, synonyms, parents and children | SNOMED International or UMLS, not a skill; see *Resolving a code to a name* |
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

On 2026-12-21 these returned `{"status":"ok","database":"ok","dbversion":56}` and
`{"version":56,"dtime":"2026-09-02T00:55:33.731000"}`. Record `version` and `dtime` with any
result you keep; the API carries no other build stamp, and the download tree is versioned
independently under a `2027/` directory whose files are dated September and October 2026.

## How the API behaves

`https://api.drugcentral.org`, FastAPI, OpenAPI 3.1 at `/openapi.json`, 152 paths on
2026-12-21, every one a GET. Five behaviours decide whether code against it is correct.

**The default `limit` is 10.** Every table endpoint takes `skip` and `limit`; `limit` defaults
to 10 and is capped at 1,000,000, `skip` at 100,000,000. An unparameterised `GET /act_table_full`
returns ten rows and says nothing about the other 22,354 — re-checked on 2026-12-21, it returns
exactly 10. This is the truncation that shape inspection cannot catch: the ten rows are
complete, well-formed and wrong as an answer. Always pass `limit`, and prove the end of the
table by asking for one row past the last one you got.

**A big response gets cut off mid-transfer, often enough to be worth counting.** `?limit=1000000`
on `/omop_relationship` declares `Content-Length: 10480768` and answers 200. One read of it
completed in 16 s on 2026-12-21; an earlier attempt died with
`IncompleteRead(8708218 bytes read, 1772550 more expected)` — and 8,708,218 + 1,772,550 is
exactly 10,480,768, so that was the same full body cut short in flight rather than a server-side
limit. Paging does not immunise you: pulling `/structures` at `limit=10000` on 2026-12-21 raised
`IncompleteRead(15164189 bytes read, 1104704 more expected)`, and the same pull at `limit=2000`
went through.

Two incidents are two incidents and say nothing about a rate, so the rate was measured. **Forty
reads at `limit=10000` on 2026-12-21, twenty on each of the two largest tables: 3 were cut off —
2 of 20 on `/act_table_full`, 1 of 20 on `/omop_relationship`.** Every cut-off arrived as an
`IncompleteRead` with the delivered and expected byte counts summing to the declared
`Content-Length`. That is one measurement on one day from one network, which bounds the claim: it
is not a once-ever curiosity, and this page does not extrapolate it to a percentage you should
plan capacity against.

So the handling is two-part — **compare the delivered length against the declared
`Content-Length`, and halve the page when a read is cut off.** `dc_all` below does both, and
prints each halving, because a retry that leaves no trace is what made the rate above unmeasurable
in the first place. A truncated read must never surface as a short table, because a short table is
indistinguishable from the end of one.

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

`rows[0]` is wrong whenever the exact match is not first, and on the eight-query panel below it is
the right answer for at most two of them. The drug named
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

# The two condition-name columns this page does not carry out of the API. They
# are SNOMED CT's text arriving through OMOP -- see "The condition table carries
# SNOMED CT and UMLS content". dc_get strips them from every row it returns and
# leaves a `has_<column>` boolean in their place, so a caller that reaches past
# conditions() and calls dc_get straight on a condition endpoint still cannot
# read a name out of a row, while a count over presence stays possible.
WITHHELD = ("concept_name", "snomed_full_name")

# The keys this page looks up on. A 404 is read as "no such row" only when its
# detail names one of these exactly, so the set is a literal list rather than a
# pattern: `[a-z_]{1,40} not found` matched any word of that shape, which let a
# 500 carrying {"detail": "<a condition name> not found"} print the name.
LOOKUP_KEYS = ("id", "name", "struct_id", "accession", "snomed_conceptid")
SAFE_DETAIL = frozenset(["Not Found"] + [f"{k} not found" for k in LOOKUP_KEYS])

DEFAULT_PORT = {"http": 80, "https": 443}
# A port that will not parse, and a URL that will not parse: both stand in the
# port slot of origin() and compare equal to no real place. See origin().
BAD_PORT = object()

class DrugCentralError(RuntimeError):
    """The instrument failed. Never raised to mean 'the answer is empty'."""

class DrugCentralTruncated(DrugCentralError):
    """The body was cut off. Retryable; never a short answer."""

def origin(url):
    """(scheme, host, port) -- what "the same place" means for an arrival check.

    Three separate values, not a joined string: `f"{host}:{port}"` gives
    `https://[2001:db8::1]:8443/` and `https://[2001:db8::1:8443]/` the same text
    and so makes them the same place, which they are not.

    The scheme and host are case-folded and an explicit default port is dropped,
    because `https://API.drugcentral.org:443/x` is the same place as
    `https://api.drugcentral.org/x` and a relocation that spells it either way is
    an ordinary relocation. Nothing else is normalised: a non-default port is
    part of the identity of the place, and `http` is not `https`. The host comes
    from `p.hostname`, which drops any userinfo -- `user:secret@host` -- so a
    credential is gone before the value is either compared or shown.

    A port that will not parse, and a URL that will not parse at all, are not
    places: BAD_PORT compares equal to no real port, so such an arrival never
    matches the URL that was requested. Two arrivals that both carry an
    unparseable port do compare equal to each other; that is the bound of a
    single sentinel, and it costs nothing here, because every URL this page
    requests is a literal with no port at all.
    """
    try:
        p = urllib.parse.urlsplit(url)
    except ValueError:                      # e.g. a malformed IPv6 literal
        return ("", "", BAD_PORT)
    scheme, host = p.scheme.lower(), (p.hostname or "").lower()
    try:
        port = p.port
    except ValueError:                      # an unparseable port is not a place
        return (scheme, host, BAD_PORT)
    return (scheme, host, None if port == DEFAULT_PORT.get(scheme) else port)

def where(url):
    """An arrival's origin as text -- scheme, host and port, never path or query.

    A redirect URL can carry anything in its path, query or fragment, a condition
    name included, and its authority can carry userinfo, so an exception that
    quotes the whole arrival is a disclosure path in the same way an echoed body
    is. This is built from `origin`'s own three values and nothing else, so the
    part that is shown is exactly the part the arrival check turned on: the
    userinfo is already gone with `p.hostname`, and an unparseable port is shown
    as `:?` rather than quoted, including when the URL that carried it also
    carried a credential.
    """
    scheme, host, port = origin(url)
    if not host:
        return f"{scheme or 'no scheme'}://?"
    shown = f"[{host}]" if ":" in host else host     # an IPv6 literal keeps its brackets
    if port is BAD_PORT:
        return f"{scheme}://{shown}:?"
    return f"{scheme}://{shown}" if port is None else f"{scheme}://{shown}:{port}"

def media_type(ctype):
    """The bare media type, lower-cased: `text/csv; charset=utf-8` -> `text/csv`.

    Compared whole and case-insensitively, so `Application/Octet-Stream` is the
    octet-stream it says it is and `text/html; hint="text/csv"` is text/html. A
    substring test got both of those backwards. Dropping the parameters also
    keeps them out of exception messages, because a parameter can carry text --
    a filename, or a condition name.
    """
    return ctype.split(";", 1)[0].strip().lower()

def describe(raw, ctype):
    """An error body's shape, never its bytes.

    A 500 from a condition endpoint can echo rows, names included, so the body
    does not go into an exception message -- an error path that prints the body
    is a disclosure path. The API's own `detail` does go in, but only when it is
    one of the fixed strings this page's logic reads: telling "struct_id not
    found" from "Not Found" is the whole reason it reads detail at all. Any
    other detail is reported by length rather than dropped silently, so a new
    error vocabulary upstream is visible without being quoted, and no other
    field of the body is looked at at all.
    """
    shape = f"{len(raw)} bytes of {media_type(ctype) or 'unknown type'}"
    try:
        doc = json.loads(raw)
    except Exception:
        return shape
    detail = doc.get("detail") if isinstance(doc, dict) else None
    if not isinstance(detail, str):
        return shape
    if detail in SAFE_DETAIL:
        return f"{shape}, detail {detail!r}"
    return f"{shape}, detail withheld ({len(detail)} chars)"

def cut_inside_quotes(text):
    """True when `text` ends inside a quoted field that was never closed.

    `csv.reader` does not report this. It ends the record at end of input and
    hands back the partial field, so `1,good\\n2,"name\\ncontinues\\n` parses as
    two clean two-column records -- which is a truncated approval export reading
    as an answer, and a drug reading as not approved.

    This is the reader's own quoting rule, not a count of quote characters: a
    quote opens a field only when it is that field's first character, so
    `5" nail` is a literal field and not an unterminated quote, and `""` inside a
    quoted field is one escaped quote rather than a close. Validated against
    80,000 generated valid files, every one accepted, and against every byte
    position of a file carrying a quoted comma and a quoted line break, flagged
    at exactly the positions inside the quotes.
    """
    start, quoted, closing = True, False, False
    for ch in text:
        if quoted:
            if closing:
                closing = False
                if ch == '"':                       # "" -- an escaped quote, still inside
                    pass
                elif ch == "," or ch in "\r\n":     # the field, or the record, ended
                    start, quoted = True, False
                else:                               # junk after the closing quote
                    start, quoted = False, False
            elif ch == '"':
                closing = True
        elif ch == "," or ch in "\r\n":
            start = True
        elif start:
            quoted, start = ch == '"', False
    return quoted and not closing

def dc_check(url, status, final, ctype, declared, nbytes, accept_ctypes, min_bytes=0):
    """Everything that decides whether a response IS the answer, as one predicate.

    It takes the numbers off a response rather than the response itself, so the
    same rules can be exercised with no network at all -- `Try it` does exactly
    that. dc_get and dc_text both route through it, so there is one definition of
    "this arrived intact" on the page instead of two that drift apart.
    Raises on anything suspect; returns None when the response is usable.
    """
    if origin(final) != origin(url):
        raise DrugCentralError(f"request for {url} ended at {where(final)}")
    if status != 200:
        raise DrugCentralError(
            f"HTTP {status} from {url}: only 200 is a whole answer, and 206 is not")
    # The response's type is normalised; the caller's tuple is taken as written.
    # Both callers on this page pass bare lower-case types, which is what this
    # compares against, so a `("Text/CSV",)` or `("text/csv; charset=UTF-8",)`
    # written by a later caller would refuse the very type it asked for.
    if media_type(ctype) not in accept_ctypes:
        raise DrugCentralError(
            f"{url} returned {media_type(ctype)!r}, none of {accept_ctypes}")
    if declared is not None and nbytes != int(declared):
        raise DrugCentralTruncated(
            f"{url} declared {declared} bytes and delivered {nbytes}")
    if nbytes < min_bytes:
        raise DrugCentralTruncated(
            f"{url} returned {nbytes} bytes, under the {min_bytes}-byte floor")

def accept_header(accept_ctypes):
    """The Accept header for a request whose answer dc_check will judge.

    Derived from the same tuple the check compares against, so the request and
    the predicate cannot drift: a header that asks for less than the check
    accepts earns a 406 from any server that honours content negotiation, which
    is how the shipped CSV helper and the `Try it` copy came to fetch different
    things through identical guards.
    """
    return ", ".join(accept_ctypes)

def withhold(row):
    """Drop the condition-name columns; leave their presence as a boolean."""
    if not isinstance(row, dict):
        return row
    out = dict(row)
    for field in WITHHELD:
        if field in out:
            out[f"has_{field}"] = out.pop(field) is not None   # non-null, not truthy
    return out

def _read_error_body(e, url):
    """The body of an HTTPError, or a raised failure -- never a partial read.

    An error body can be cut off in flight exactly as a 200 body can, and an
    IncompleteRead escaping from here lands outside every branch below it.
    """
    try:
        return e.read()
    except http.client.IncompleteRead as cut:
        raise DrugCentralTruncated(
            f"the HTTP {e.code} body from {url} was cut off after "
            f"{len(cut.partial)} bytes with {cut.expected} still expected") from None
    except (http.client.HTTPException, OSError) as cut:
        raise DrugCentralError(
            f"the HTTP {e.code} body from {url} could not be read: "
            f"{type(cut).__name__}") from None

def dc_get(path, missing_key=None, **params):
    """GET one DrugCentral path.

    Returns a list of rows, possibly empty, with the WITHHELD columns already
    gone -- the narrowing is at the door, not in the printing.
    Returns None only when the server answered 404 FROM THE API'S OWN ORIGIN
    with a JSON body that is exactly {"detail": "<missing_key> not found"} and
    nothing else -- that is DrugCentral saying the lookup matched no row, and
    the caller must name the key it looked up on. Every other outcome raises, so
    no failure can be read as 'no data'.
    """
    url = path if path.startswith("http") else API + path
    if origin(url) != origin(API):
        raise DrugCentralError(f"dc_get speaks only to {API}; refusing {url}")
    if params:
        url += "?" + urllib.parse.urlencode(params)
    accept = ("application/json",)
    req = urllib.request.Request(url, headers={"Accept": accept_header(accept)})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            status, final = r.status, r.geturl()
            ctype = r.headers.get("Content-Type", "")
            declared = r.headers.get("Content-Length")
            body = r.read()
    except http.client.IncompleteRead as e:
        raise DrugCentralTruncated(
            f"{url} was cut off after {len(e.partial)} bytes with "
            f"{e.expected} still expected") from None
    except urllib.error.HTTPError as e:
        arrived = e.geturl()
        # Where it came from is settled BEFORE the body is touched: reading first
        # lets a cut-off cross-host error body escape as a raw IncompleteRead,
        # past both this door and anything wrapping it.
        if origin(arrived) != origin(url):
            raise DrugCentralError(
                f"request for {url} ended at {where(arrived)} with HTTP {e.code}") from None
        raw = _read_error_body(e, url)
        if e.code == 404 and missing_key is not None:
            try:
                doc = json.loads(raw)
            except Exception:
                doc = None
            # The documented absence body is exactly {"detail": "<key> not
            # found"} and nothing else. A 404 carrying that detail AND an
            # "error" key is a failure wearing the shape of an absence, so the
            # key set is compared whole instead of being read with .get().
            if (media_type(e.headers.get("Content-Type", "")) == "application/json"
                    and isinstance(doc, dict) and set(doc) == {"detail"}
                    and doc["detail"] == f"{missing_key} not found"):
                return None
        raise DrugCentralError(
            f"HTTP {e.code} from {url}: "
            f"{describe(raw, e.headers.get('Content-Type', ''))}") from None
    except (urllib.error.URLError, http.client.HTTPException, TimeoutError) as e:
        raise DrugCentralError(f"{url} failed mid-request: {type(e).__name__}: {e}") from None

    dc_check(url, status, final, ctype, declared, len(body), accept)
    try:
        rows = json.loads(body)
    except json.JSONDecodeError as e:
        raise DrugCentralError(f"{url} returned unparseable JSON: {e}") from None
    if not isinstance(rows, list):
        raise DrugCentralError(f"{url} returned {type(rows).__name__}, not a list")
    return [withhold(r) for r in rows]

def dc_rows(path, missing_key):
    """A single-key lookup: its rows, or None when DrugCentral holds no row.

    `/<table>/<key>/<value>` says "no such row" with a 404 naming the key -- so a
    200 carrying an empty list from one of those paths is neither that absence
    nor an answer. It is the endpoint changing how it says "nothing", and a
    caller must see that rather than read it as a missing drug. This never
    returns `[]`; dc_get still does, because a paged table read with `skip` past
    the last row legitimately returns an empty page and `dc_all` relies on it.
    """
    rows = dc_get(path, missing_key=missing_key)
    if rows is None:
        return None
    if not rows:
        raise DrugCentralError(
            f"{path} answered 200 with an empty list; DrugCentral reports a row "
            f"that does not exist as 404 with {missing_key!r} named, so an empty "
            f"200 here is the endpoint changing its answer, not an absence")
    return rows

def dc_one(path, missing_key):
    """The single row a `/<table>/id/<value>` lookup holds, or None.

    `rows[0]` on an empty list is an IndexError raised in the middle of whatever
    called it; this names the path instead, at the door.
    """
    rows = dc_rows(path, missing_key)
    return None if rows is None else rows[0]

def dc_text(url, accept_ctypes, min_bytes):
    """Fetch a non-JSON artefact (a CSV, a TSV) through the same guards.

    The approval CSVs are not JSON, so they cannot go through dc_get -- but
    they need every one of its checks, because a failed CSV fetch read as an
    empty list is a drug reported as unapproved.

    accept_ctypes is a tuple, not one string, and that is deliberate.
    drugcentral.org serves these CSVs as application/octet-stream, not
    text/csv -- measured 2026-12-21 -- so a single expected value written from
    the file extension would refuse every valid fetch. What the check is for is
    refusing an HTML interstitial served at 200, so it lists what a CSV may
    plausibly arrive as and refuses the rest. The Accept header is built from
    that same tuple rather than written out again: a header narrower than the
    check is a 406 waiting for a server that negotiates.
    """
    req = urllib.request.Request(
        url, headers={"Accept": accept_header(accept_ctypes)})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            status, final = r.status, r.geturl()
            ctype = r.headers.get("Content-Type", "")
            declared = r.headers.get("Content-Length")
            body = r.read()
    except http.client.IncompleteRead as e:
        raise DrugCentralTruncated(
            f"{url} was cut off after {len(e.partial)} bytes with "
            f"{e.expected} still expected") from None
    except urllib.error.HTTPError as e:
        arrived = e.geturl()
        if origin(arrived) != origin(url):
            raise DrugCentralError(
                f"request for {url} ended at {where(arrived)} with HTTP {e.code}") from None
        raise DrugCentralError(
            f"HTTP {e.code} from {url}: "
            f"{describe(_read_error_body(e, url), e.headers.get('Content-Type', ''))}") from None
    except (urllib.error.URLError, http.client.HTTPException, TimeoutError) as e:
        raise DrugCentralError(f"{url} failed mid-request: {type(e).__name__}: {e}") from None

    dc_check(url, status, final, ctype, declared, len(body), accept_ctypes, min_bytes)
    return body.decode("utf-8-sig")

def dc_all(path, page=10000, floor=500):
    """Every row of a table endpoint, with the end of the table proved.

    Two truncations, handled separately. The default limit is 10, so an
    unparameterised call returns a short page and says nothing about it:
    after paging, this asks for one more row past the end, because a short
    final page is only trustworthy if the table really stops. And a large
    page can be cut off in flight: that raises DrugCentralTruncated, and the
    page size is halved and the same page retried, down to `floor` -- which is
    tried, not merely approached. Halving from 10000 the sequence is
    10000, 5000, 2500, 1250, 625, 500; `if size // 2 < floor` would have stopped
    at 625 and never asked for the floor it names.

    Every halving prints, because a retry that leaves no trace makes the
    truncation rate unmeasurable, and this page states incidents rather than a
    rate for exactly that reason.
    """
    floor = min(floor, page)                 # a caller's small page is not raised to the floor
    out, skip, size = [], 0, page
    while True:
        try:
            rows = dc_get(path, skip=skip, limit=size)
        except DrugCentralTruncated as e:
            if size == floor:
                raise DrugCentralError(
                    f"{path} still truncates at limit={floor}, the floor: {e}") from None
            print(f"  {path}: cut off at limit={size}, retrying at {max(size // 2, floor)}")
            size = max(size // 2, floor)
            continue
        out += rows
        if len(rows) < size:
            break
        skip += len(rows)
    past = dc_get(path, skip=len(out), limit=1)
    if past:
        raise DrugCentralError(
            f"{path} returned {len(out)} rows but row {len(out)} still exists")
    return out
```

Everything below looks like belt and braces and is not; each names the failure it is for, and
every guard here was fired both ways at build time — the wrong thing present, and the valid input
it must still accept. The `missing_key` argument means a
404 can only be read as *empty* for the key you actually looked up — a typo'd endpoint, whose
detail is `Not Found`, raises.

**The 404 body is compared whole, not read with `.get()`.** The documented absence is exactly
`{"detail": "<key> not found"}`, served as `application/json`, and nothing else; a 404 carrying
that detail *and* an `"error": "database unavailable"` key is a failure wearing the shape of an
absence, and `set(doc) == {"detail"}` is what refuses it. A `.get("detail")` test accepted it and
returned `None`.

**The 404 branch settles where the response arrived from before it touches the body at all** —
`e.geturl()` first, `e.read()` second. A redirect to another host that ends in
`404 {"detail":"struct_id not found"}` is somebody else's 404 and would otherwise come back as
`None`, an absence manufactured by a failure; and reading first meant a *cut-off* cross-host error
body escaped as a bare `IncompleteRead`, past this door and past anything wrapping it.
`_read_error_body` is why an error body that is itself truncated raises `DrugCentralTruncated`
rather than leaking out of the except clause.

`origin()` compares the scheme, host and port of the URL **arrived at** against the one sent, so a
redirect off the host, or a downgrade to `http`, raises instead of returning somebody else's JSON.
It case-folds the scheme and host and drops an explicit default port, because
`https://API.drugcentral.org:443/moved` is the same place: comparing `p.netloc` raw refused both
of those ordinary relocations. A non-default port is not normalised away — that is a different
place. **The three are returned as three values, not joined into one string**, because
`f"{host}:{port}"` makes `https://[2001:db8::1]:8443/` and `https://[2001:db8::1:8443]/` the same
text and therefore the same place, which they are not; a port that will not parse goes to a
sentinel that equals no real port. `where()` is what goes into the message: an arrival's path,
query and fragment can carry anything, a condition name included, and only the origin was tested.
It is built from `origin()`'s own values, so the userinfo `p.hostname` already dropped cannot come
back in a message — a `302` to `sftp://user:secret@other.invalid:bad/x` reports
`sftp://other.invalid:?` and quotes neither the credential nor the port.

`media_type()` compares the media type whole and case-insensitively. `c in ctype` was a substring
test, and it got both ends wrong: it refused `Application/Octet-Stream`, which is exactly how a
CSV may arrive, and accepted `text/html; hint="text/csv"`. Parameters are dropped before the
value is compared or printed, because a parameter is another place text can ride.

`accept_header()` builds the `Accept` header from the same tuple `dc_check` compares against, so
the request and the predicate cannot drift. They had: the CSV helper asked for
`text/csv, text/plain` while the check accepted `application/octet-stream`, which is a 406 from
any server that honours content negotiation — and the `Try it` copy, which sent no `Accept` at
all, got the file. Two implementations of one door fetching different things through identical
guards is the failure mode a second implementation exists to avoid.

The `isinstance(rows, list)` check catches an error object that parses as JSON. The
`Content-Length` comparison catches a body that arrived short *without* raising, which the
`IncompleteRead` branch cannot see. The `status != 200` check is what refuses a `206 Partial
Content` carrying a well-formed but partial body — `urlopen` does not raise on 206, so without it
a partial answer reads as the whole one. These callers ask for whole files and send no `Range`,
so refusing 206 is right for them.

`describe()` keeps the response body out of the exception message, and quotes `detail` only when
it is one of the fixed strings this page's logic reads — the set is written out from
`LOOKUP_KEYS` rather than matched with a pattern. The pattern that was here,
`[a-z_]{1,40} not found`, matched any word of that shape, so a `500` carrying
`{"detail": "<a condition name> not found"}` printed the name. Every other detail is reported by
length, and no other field of the body is looked at.

`withhold()` takes the condition names off at the door rather than at the print.

**`dc_rows` and `dc_one` are where a `200 []` stops being an answer.** A `/<table>/<key>/<value>`
lookup reports a row that does not exist as a 404 naming the key — measured on struct 22, struct
999999999 and sodium chloride — so a 200 carrying an empty list from one of those paths is the
endpoint changing how it says "nothing", not DrugCentral saying it. `rows[0]` on that list was an
`IndexError` raised in the middle of `mechanism()`, and on the condition endpoint it was
`state="ok"` with zero rows for a drug that has seventeen. `dc_get` still returns `[]`, because a
paged table read with `skip` past the last row legitimately has nothing to give and `dc_all`
depends on it; the distinction is between a paged read and a single-key lookup, and it is in which
function you call.

`DrugCentralTruncated` is a subclass of `DrugCentralError`, so a caller that
only knows the base class still fails loudly rather than retrying blindly. And `dc_all`'s probe
past the end is what makes a short page evidence rather than a hope.

Note the ordering: `http.client.IncompleteRead` is caught **before** the general
`http.client.HTTPException` clause, which is its own base class — swap the two and the retryable
case disappears into the generic one and `dc_all` stops halving.

**Why `withhold()` is in `dc_get` and not in `conditions()`.** The first draft of this page
dropped the names where the rows were printed, which left `dc_get` returning
`concept_name` and `snomed_full_name` to anyone who called it straight on
`/omop_relationship/...` — the display narrowed and the return did not. The names are now gone one
level lower, and what replaces each is a boolean: `has_concept_name` and `has_snomed_full_name`
say whether the column was non-null, which is the only thing this page needs to know about them
(it is what the cross-tab below counts) and is not SNOMED's text. `withhold()` tests `is not None`
rather than truthiness, so a present empty string counts as present, matching the word *non-null*
in the counts.

## Resolve a name to a struct id

Write this to `resolve.py` alongside `dc.py`.

```python
from urllib.parse import quote
from dc import dc_one, dc_rows, DrugCentralError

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

    byname = dc_rows(f"/structures/name/{enc}", "name") or []
    exact = [(r["id"], r["name"], "preferred name")
             for r in byname if r["name"].casefold() == low]
    if exact:
        return sorted(set(exact))

    syn = dc_rows(f"/synonyms/name/{enc}", "name") or []
    hits = [r for r in syn if r["lname"].casefold() == low]
    orphan = [r for r in hits if r["id"] is None]
    if orphan and not any(r["id"] is not None for r in hits):
        raise DrugCentralError(
            f"{q!r} is a synonym of parent molecule {orphan[0]['parent_id']}, "
            f"which has no structures row; look up a specific salt or ester instead")
    out = []
    for sid in sorted({r["id"] for r in hits if r["id"] is not None}):
        s = dc_one(f"/structures/id/{sid}", "id")
        if s is None:
            raise DrugCentralError(
                f"synonym {q!r} named struct_id {sid}, which /structures does not hold")
        out.append((sid, s["name"], f"synonym {low!r}"))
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

Run across a panel on 2026-12-21:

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
null into `/structures/id/` returns a 422. `parent_id` is in the **parent-molecule** id space,
not the struct id space, and the two overlap numerically: `lithium`'s `parent_id` is 107, while
struct id 107 is alclofenac, the drug used as the mechanism example below. Never cross them.
**`preferred_name` takes three values**: `1` on 5,143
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
from dc import dc_one, dc_rows

EXCLUDED_SOURCES = {"DRUGBANK"}   # see "Third-party rows inside DrugCentral"

def mechanism(struct_id, exclude=EXCLUDED_SOURCES):
    """Four distinguishable states, never collapsed into one another."""
    blank = {"struct_id": struct_id, "name": None, "act_rows": 0, "moa": [], "dropped": 0}
    struct = dc_one(f"/structures/id/{struct_id}", "id")
    if struct is None:
        return {**blank, "state": "no such struct_id"}

    acts = dc_rows(f"/act_table_full/struct_id/{struct_id}", "struct_id")
    if acts is None:
        return {**blank, "name": struct["name"],
                "state": "no drug-target row of any kind is recorded"}

    moa_rows = [a for a in acts if a["moa"] == 1]
    kept = [a for a in moa_rows if a["moa_source"] not in exclude
                                and a["act_source"] not in exclude]
    dropped = len(moa_rows) - len(kept)
    return {
        "state": "curated mechanism" if kept else
                 f"{len(acts)} bioactivity rows, none flagged moa=1",
        "struct_id": struct_id, "name": struct["name"],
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

Run on 2026-12-21 it prints `0 1` then `1 0`. The default drops the row and says it dropped one;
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

**The field has no unit, so you have to supply the reading, and both the size and the direction
of getting it wrong are worth computing rather than asserting.** Do not take either from this
paragraph — the paragraph has been wrong twice, once about the size and once about the direction,
which is why the block prints both:

```python
from math import log10
v = 8.42                                     # atorvastatin at HMG-CoA reductase
molar = 10 ** -v                             # the p-scale reading
print(f"{v} as a negative log = {molar:.4g} M = {molar * 1e9:.3g} nM")
for guess, label in [(v * 1e-9, "read as nanomolar"), (v, "read as molar")]:
    ratio = guess / molar
    # The misread number is itself a CONCENTRATION, so a ratio above 1 says the
    # misreading asks for more drug than the true affinity needs: the
    # concentration is overstated and the potency understated, by the same
    # factor. The direction is printed rather than written into the prose
    # because the prose got it backwards twice.
    direction = ("overstates the concentration, understates the potency" if ratio > 1
                 else "understates the concentration, overstates the potency"
                 if ratio < 1 else "no error")
    print(f"  {label:18s} {guess:.4g} M -> {ratio:.6g}x, "
          f"{log10(ratio):.2f} orders of magnitude out, {direction}")
```

prints

```
8.42 as a negative log = 3.802e-09 M = 3.8 nM
  read as nanomolar  8.42e-09 M -> 2.21469x, 0.35 orders of magnitude out, overstates the concentration, understates the potency
  read as molar      8.42 M -> 2.21469e+09x, 9.35 orders of magnitude out, overstates the concentration, understates the potency
```

So **reading `act_value` 8.42 as 8.42 nM asks for 2.21× more drug than the true 3.80 nM: it
overstates the concentration and understates the potency, by 0.35 orders of magnitude** — the
same ballpark, the wrong number, and wrong in the direction that makes the drug look weaker than
it is. Nine orders only appear if the *unit* is misread too, taking the bare 8.42 as molar, and
that error runs the same way. The finding to keep hold of is neither the size nor the direction:
it is that `act_value` is a negative log and `act_unit` is null on every one of the 22,364 rows,
so nothing in the row tells you which reading is meant. Two earlier drafts of this page got this
sentence wrong — the first said "wrong by eight orders of magnitude" without doing the division,
the second had the direction backwards — so the block computes the direction from the ratio
instead of leaving it to prose.

`act_type` is `Ki` (8,261),
`IC50` (6,944), `Kd` (4,433), `EC50` (1,008), null (1,616) and ten rarer types; `relation` is `=`
on 20,479 rows, null on 1,864, and `~`, `>` or `-` on 21.

## Where it is approved — three agencies, never a boolean

**The API has no approval endpoint.** None of its 152 paths contains the string `approv`.
Approval lives in four static CSVs and in the `approval` table of the dump. The CSVs have **no header row** and two columns, struct id and name:

```python
import csv, io
from dc import cut_inside_quotes, dc_text, DrugCentralError, DrugCentralTruncated

# struct_id -> set of agencies. The byte floors are ~60% of the sizes measured on
# 2026-12-21 (42482 / 8099 / 7716). What they refuse is an error page or a
# half-written file; what they also refuse is a genuinely smaller export, and
# that cost is measured under the block.
CSV_CTYPES = ("text/csv", "text/plain", "application/octet-stream")
AGENCIES = {"FDA":  ("https://drugcentral.org/static/FDA_Approved.csv", 25000),
            "EMA":  ("https://drugcentral.org/static/EMA_Approved.csv", 4800),
            "PMDA": ("https://drugcentral.org/static/PMDA_Approved.csv", 4600)}
# DrugCentral publishes the three-way intersection as a fourth file. That makes it
# a checksum over the other three rather than a convenience: see below.
ALL_THREE = ("https://drugcentral.org/static/FDA+EMA+PMDA_Approved.csv", 1700)

def _approval_csv(url, floor):
    """One headerless two-column approval CSV -> {struct_id: name}."""
    text = dc_text(url, CSV_CTYPES, floor)
    # A file cut inside a quoted name parses as clean records -- csv.reader ends
    # the record at end of input instead of complaining -- and the cut row is a
    # drug that then reads as not approved. The parser cannot see it; this can.
    if cut_inside_quotes(text):
        raise DrugCentralTruncated(
            f"{url} ends inside a quoted field: the file was cut mid-record")
    # A blank line is not a record (RFC 4180), so an extra line break at the end
    # of the file is not a malformed row; an all-blank file still leaves nothing.
    rows = [r for r in csv.reader(io.StringIO(text)) if r]
    if not rows or any(len(r) != 2 for r in rows):
        raise DrugCentralError(
            f"{url} is not the two-column headerless CSV expected; "
            f"{len(rows)} rows, widths {sorted({len(r) for r in rows})}")
    if not all(r[0].isascii() and r[0].isdigit() for r in rows):
        raise DrugCentralError(
            f"{url}: a first column is not a struct id; row 0 is {rows[0]} -- a header, "
            f"or an HTML page that arrived with a plausible content type")
    return {int(sid): name for sid, name in rows}

def approval_lists():
    """struct_id -> set of agencies that have approved it.

    The four files are checked against each other before any of them is
    believed, because the failure this guards is silent: a CSV cut at a row
    boundary and served with a Content-Length matching the shortened file
    parses perfectly, and every drug past the cut turns into "not approved".
    A byte floor does not catch that -- the cut can sit anywhere above the
    floor -- and neither does shape inspection, because every truncation of a
    CSV ends on a complete row.

    What does catch it is DrugCentral's own fourth file. The three-way
    intersection of the agency lists must equal the set in
    FDA+EMA+PMDA_Approved.csv exactly, in both directions: lose rows off the
    end of any agency list and the computed intersection falls short of the
    published one; lose rows off the fourth file and it falls short of the
    computed one. On 2026-12-21 both sides were the same 168 struct ids. What
    this cannot tell apart is a shorter file from a smaller export -- measured
    under the block, in both directions.
    """
    lists = {agency: _approval_csv(url, floor)
             for agency, (url, floor) in AGENCIES.items()}
    published = set(_approval_csv(*ALL_THREE))
    computed = set.intersection(*(set(v) for v in lists.values()))
    if computed != published:
        raise DrugCentralTruncated(
            f"the agency lists and {ALL_THREE[0].rsplit('/', 1)[1]} disagree: "
            f"{len(computed)} struct ids are on all three lists, "
            f"{len(published)} are published as being, "
            f"{len(published - computed)} published ids are missing from an agency "
            f"list and {len(computed - published)} are missing from the fourth file "
            f"-- at least one of the four arrived incomplete")
    out = {}
    for agency, rows in lists.items():
        for sid in rows:
            out.setdefault(sid, set()).add(agency)
    return out
```

Four guards, each for a different failure. The **first-column digit check** runs on every row,
not just the first: skip a header that is not there and you lose a drug, and an HTML page that
arrives with a plausible content type has no row whose first field is a bare number. The
`isascii()` beside `isdigit()` is not decoration — `"٢"` is a digit to Python and not a struct id.
What it does **not** do is insist on a line shape. `csv.reader` parses the file and the check runs
on records, because RFC 4180 lets a record carry a quoted id, a line break inside a quoted field,
and no line break at all after the last one — all three valid, and all three refused by the
line-shape `grep` this page used to run beside this helper. A blank line is dropped first, since a
blank line is not a record; an all-blank file still leaves nothing and is refused.

**And the parser alone does not catch a file cut inside a quoted field, which is why
`cut_inside_quotes` runs before it.** `csv.reader` ends the record at end of input rather than
complaining, so `1,good\n2,"name\ncontinues\n` — no closing quote — comes back as two clean
two-column records, and every drug past the cut reads as not approved. That is the same failure
the line-shape `grep` happened to catch, and losing it was the cost of accepting valid CSV; this
keeps both. The scan is the reader's own rule rather than a count of quote characters, so
`5" nail` stays a valid literal field and `""` inside a quoted name stays an escaped quote.
Checked both ways: the cut fixture is refused, and a quoted id, an embedded CRLF, a missing final
newline and a literal quote all still parse — 80,000 generated valid files were accepted and no
truncation point inside a quoted field went unflagged.

That quote scan is the second. Going through `dc_text` rather than a
bare `urlopen` is the third — **an approval list is the one place where a failed fetch read as an
empty answer says a drug is not approved** — and it brings the arrival check, the 206 refusal, the
`Content-Length` comparison and the byte floor with it.

**The cross-file equation is the fourth, and it is the only one that sees a clean row-boundary
cut.** It fails in both directions, and both were measured on 2026-12-21 rather than reasoned
about, because a guard stated in one direction only is half a guard.

**What it misses.** A truncated HTTP body is a prefix, so the rows lost are always the last ones,
and the check fires as soon as the lost run contains one of the 168 intersection members. In each
file's own row order the last intersection member sits **19 rows from the end of the FDA list**
(343 bytes of 42,482), **6 rows from the end of EMA**, and **0 rows from the end of PMDA**. So a
cut that removes at most the last 19 FDA rows, served with a matching `Content-Length`, is
invisible to every guard here, and at most 19 of 2,331 drugs could read as "not on the FDA list"
when they are on it. A cut of 20 or more is caught. The quote scan does not narrow that window
today, and the reason is worth stating rather than assuming: the FDA list's only four quoted names
sit at rows 942, 951, 1,215 and 1,297 of 2,331 (measured 2026-12-21), so a cut inside the last 19
rows cannot land inside a quoted field. The scan fires on a cut that lands inside one of those four
names — 129 of the FDA list's 42,482 byte positions, counted by cutting it at every one of them —
and nowhere else in this file. It is not a second row-boundary check;
it is what stops the parser accepting a file whose last record is half a name.

**What it refuses wrongly.** A complete export that is genuinely smaller looks exactly like a
prefix of a larger one, and both guards treat it as one. Cutting the FDA list to a complete
shorter list drops below the 25,000-byte floor at **row 1,369 of 2,331** — so any real shrinkage
past about two fifths of today's list is reported as a truncated file (EMA below row 266 of 456,
PMDA below 260 of 435, the fourth file below 97 of 168). And a *complete* FDA list from a revision
that withdrew one of the 168, served beside a *complete* fourth file from the revision before it,
was diagnosed as "at least one of the four arrived incomplete" — two whole files, one spurious
verdict. Treat a failure here as "these four files do not belong to one release", which is what it
actually tests, rather than as proof that bytes went missing.

**What would separate the two, and whether it exists.** A row count or a byte length published by
DrugCentral *against the export revision* would distinguish a short prefix from a smaller export,
where a fixed historical minimum cannot. Looked for on 2026-12-21 and not found: the download page
states no counts or sizes, `https://drugcentral.org/static/` answers `403` to a directory listing,
and the `2027/` download tree carries no checksum or manifest — its Apache index lists sizes for
the TSV, SDF and dump files only, and those are the size of whatever is on disk rather than a
declared expectation, while the four approval CSVs are not in that tree at all. nginx does send
`ETag` and `Last-Modified` on each CSV, but an ETag derived from the file being served cannot say
whether that file is the whole export. So the bound above is where this stops.

Counted on 2026-12-21: **FDA 2,331, EMA 456, PMDA 435**, union 2,497 distinct struct ids. All
three agencies: 168 — exactly the 168 rows of `FDA+EMA+PMDA_Approved.csv`, and the same 168 ids,
which is what the equation above checks. 63 drugs are on the EMA list and not the FDA one
(agomelatine, idebenone, landiolol among them), 116 on the PMDA list and not the FDA one, and
1,787 are FDA-only.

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

## Indications, contraindications and off-label use — as codes

One endpoint carries all of them, the type field is the whole game, and **the answer is a code**.
`concept_name` is read off the row and deliberately thrown away: see *The condition table
carries SNOMED CT and UMLS content* above for why, and *Resolving a code to a name* below for
what to do instead.

```python
from dc import dc_one, dc_rows, DrugCentralError

def conditions(struct_id):
    """Condition CODES for a drug. The condition's name is not returned.

    Three distinguishable states, like mechanism() and for the same reason:
    /omop_relationship/struct_id/{id} answers the identical 404 for a drug with
    no condition row and for a struct id that does not exist, so the id is
    resolved first. An unknown drug and a drug with no conditions are different
    answers and this returns them as different states.

    Each row comes back as the relationship type plus three identifiers:
      snomed_conceptid  SNOMED CT concept id, or None on 9.2% of rows
      concept_id        OMOP concept id, present on every row
      umls_cui          UMLS CUI, or None

    A row whose snomed_conceptid is None is kept, returned and counted. It is
    a condition DrugCentral records without a SNOMED code -- an answer, not a
    gap -- so `uncoded` is reported next to `coded` rather than folded into it.
    Why the code is missing is not something the API says, and this docstring
    does not guess. Dropping those rows would report flucytosine, an
    FDA-approved antifungal, as having no indications: all five of its
    indication rows are uncoded.
    """
    blank = {"name": None, "rows": 0, "coded": 0, "uncoded": 0, "by_type": {}}
    struct = dc_one(f"/structures/id/{struct_id}", "id")
    if struct is None:
        return {**blank, "state": "no such struct_id"}

    rows = dc_rows(f"/omop_relationship/struct_id/{struct_id}", "struct_id")
    if rows is None:
        return {**blank, "name": struct["name"],
                "state": "no condition row recorded"}

    by_type, coded, uncoded = {}, 0, 0
    for r in rows:
        code = r["snomed_conceptid"]          # test `is None`, never falsiness
        if code is None:
            uncoded += 1
        elif type(code) is int:
            coded += 1
        else:
            # The value is reported by type and length, not echoed: a row that
            # arrived with text in the code field would otherwise print it.
            raise DrugCentralError(
                f"struct {struct_id}: snomed_conceptid arrived as a "
                f"{type(code).__name__} {len(str(code))} characters long, not an "
                f"exact int -- the JSON was parsed by something that cannot hold "
                f"a code this size exactly")
        by_type.setdefault(r["relationship_name"], []).append({
            "snomed_conceptid": code,
            "concept_id": r["concept_id"],
            "umls_cui": r["umls_cui"],
        })
    # There is no `coded + uncoded == len(rows)` check here. The loop above
    # increments exactly one of the two per row and raises on anything else, so
    # that identity holds by construction and could not fail; what catches a bad
    # row is the `else` branch, which a mutation does fire.
    return {"state": "ok", "name": struct["name"],
            "rows": len(rows), "coded": coded, "uncoded": uncoded,
            "by_type": {k: v for k, v in sorted(by_type.items())}}
```

All three states carry the same keys, so a caller reading `["coded"]` never hits a `KeyError` on
the branch it did not expect.

`type(code) is int` is deliberate rather than `isinstance`, and the trade is worth naming because
it refuses something valid. `True` is an `isinstance` of `int` and would be counted as a code,
while `type(True) is int` is false — that is what the exact-type test buys. What it costs is that
a lossless `int` **subclass** carrying the right id, an `IntEnum` for instance, is refused too.
Here that is free: the value comes straight out of `json.loads`, which produces `int` and `bool`
and no subclass of either, so the only thing the test can ever see is the parser's own output and
the question is only whether that parser held the code exactly. Where a caller supplies the value
— `drugs_with_condition` below — the refusal names the one-call remedy, `int(x)`, rather than
leaving the caller to guess.

Over 42,515 rows on 2026-12-21: **`contraindication` 27,755, `indication` 12,231, `off-label
use` 2,525**, plus `symptomatic treatment` 2, `reduce risk` 1 and `diagnosis` 1. Contraindications
outnumber indications better than two to one, so code that reads the rows without filtering
`relationship_name` reports a drug's contraindications as what it treats. The 12,231 indication
rows cover 2,845 of the 2,917 drugs that appear in the table at all. The three singleton
relationship types are real values, not noise, and a `relationship_name == "indication"` filter is
the only safe default.

**3,913 of the 42,515 rows (9.2%) carry no `snomed_conceptid`** — 2,521 indications, 854
contraindications, 538 off-label, spread over 1,021 drugs. Within indications alone that is
2,521 of 12,231, **one indication row in five**. Measured on 2026-12-21, **86 drugs have
indication rows and not one of them is coded**; flucytosine (struct 1188, FDA-approved, five
indication rows, none coded) is the example in the docstring. A filter that keeps only coded
rows reports those 86 drugs as having no indications at all, and reports a number — zero —
rather than an absence, which is the harder failure to notice. Every one of those rows still
carries its OMOP `concept_id`, and 34 of them carry a `umls_cui`.

Counted per drug on 2026-12-21:

| drug | struct | indication | contraindication | off-label use |
|---|---:|---|---|---|
| warfarin | 2847 | 11, of which **5 uncoded** | 58, of which 5 uncoded | 2, of which 1 uncoded |
| metformin | 1725 | 4, of which 1 uncoded | 58, of which 4 uncoded | 5, of which 1 uncoded |
| benzylpenicillin | 2082 | 82, of which **19 uncoded** | 3, all coded | 9, of which 2 uncoded |
| flucytosine | 1188 | 5, **all uncoded** | 11, all coded | 1, all coded |
| efinaconazole | 4874 | 3, all coded | none | none |
| sodium chloride | 4198 | 404 | 404 | 404 |

Flucytosine is the sharp case and it is sharp *because* the rest of its row is healthy: 12 of its
17 condition rows are coded and all 5 of the uncoded ones are the indications. Coverage is not
uniform within a drug, so a per-drug "has SNOMED codes" flag says nothing about whether the
indications do.

Sodium chloride is the empty-but-real state: `/omop_relationship/struct_id/4198` answers 404, so
it has no condition row of any kind, which `conditions()` reports as
`state="no condition row recorded"` rather than as three zeros.

**And an id that does not exist is a third answer, which is why `conditions()` resolves the id
before asking for its conditions.** `/omop_relationship/struct_id/999999999` returns the same
`404 {"detail":"struct_id not found"}` as sodium chloride's, so without the `/structures/id`
lookup a typo'd struct id comes back as `no condition row recorded` — a statement about a drug
that is not there. Measured on 2026-12-21: `conditions(4198)` reports
`no condition row recorded` with `name="sodium chloride"`, `conditions(999999999)` reports
`no such struct_id` with `name=None`, and `conditions(1188)` still reports 17 rows with 5 uncoded
indications. The cost is one extra request per call on the drugs that do have conditions.

**A SNOMED code can be 18 digits, and two common tools change it.** The 38,602 codes run from
151,004 to 987,840,791,000,119,102 — six digits at the low end and 18 at the high — and 2,670 are
distinct; 15 rows carry one of 9 codes above
2^53−1, which a JSON parser backed by a double cannot hold exactly. Measured on 2026-12-21
against `/omop_relationship/snomed_conceptid/10692761000119107`:

| reader | returns |
|---|---|
| Python `json` | `10692761000119107` |
| `jq` 1.7.1, straight field access | `10692761000119107` |
| `jq` 1.7.1, after any arithmetic (`+ 0`) | `10692761000119108` |
| Node `JSON.parse` | `10692761000119108` |

Five rows over five drugs carry a code that a double corrupts. Now that the code **is** the
answer rather than a label beside a name, an off-by-one in it is a wrong condition rather than a
rounding artefact, so `conditions()` refuses anything that did not arrive as an exact `int`.
Carry these as strings anywhere outside Python.

### Reproducing the whole-table counts

Three of this page's claims are about every row of a table rather than about one drug: the
code-and-name cross-tab, the distribution of large codes, and `act_unit` being null everywhere
against an `act_value` that is a negative log. Two column totals cannot give you the first —
38,602 codes and 38,634 names establish a net difference of 32 and nothing about which rows —
so here is the block that produces all three, rather than three numbers to take on trust.

```python
"""Reproduce the three claims this page makes about whole tables."""
from dc import dc_all

CORRUPT_ABOVE = 2 ** 53 - 1
NAME_FLAG = "has_snomed_full_name"

rows = dc_all("/omop_relationship")
codes = [r["snomed_conceptid"] for r in rows]
coded = [c for c in codes if c is not None]
if not (all(type(c) is int for c in coded)): raise AssertionError("a code did not arrive as an exact int")

# 1. the cross-tab, row by row. has_snomed_full_name is the boolean dc_get leaves
#    where the name was: the count is possible, the text never arrives. A row
#    carrying no snomed_full_name KEY at all is a different thing from a row whose
#    snomed_full_name is null -- an optional column the API stopped sending is not
#    a row with an empty name -- so those are counted on their own line instead of
#    raising a KeyError part way down the table.
tab, no_column = {}, 0
for r in rows:
    if NAME_FLAG not in r:
        no_column += 1
        continue
    key = (r["snomed_conceptid"] is not None, r[NAME_FLAG])
    tab[key] = tab.get(key, 0) + 1
print(f"omop_relationship rows: {len(rows)}")
print(f"  code and name   {tab.get((True, True), 0)}")
print(f"  name, no code   {tab.get((False, True), 0)}")
print(f"  code, no name   {tab.get((True, False), 0)}")
print(f"  neither         {tab.get((False, False), 0)}")
print(f"  no name column  {no_column}")
print(f"  column totals: {len(coded)} coded, "
      f"{sum(1 for r in rows if r.get(NAME_FLAG))} named")

# 2. the large-code distribution
big = sorted({c for c in coded if c > CORRUPT_ABOVE})
lossy = sorted({c for c in big if int(float(c)) != c})
print(f"codes: {len(coded)} non-null, {len(set(coded))} distinct, {min(coded)} to {max(coded)}")
print(f"  above 2**53-1:    {sum(1 for c in coded if c > CORRUPT_ABOVE)} rows, {len(big)} distinct")
print(f"  a double changes: {sum(1 for c in coded if int(float(c)) != c)} rows, "
      f"{len(lossy)} distinct {lossy}")

# 3. act_unit and act_value over the whole drug-target table
acts = dc_all("/act_table_full")
vals = [a["act_value"] for a in acts if a["act_value"] is not None]
print(f"act_table_full rows: {len(acts)}; act_unit distinct values: {({a['act_unit'] for a in acts})}")
print(f"  act_value non-null {len(vals)}, min {min(vals)}, max {max(vals)}, "
      f"exactly zero {sum(1 for v in vals if v == 0.0)}")
```

Run on 2026-12-21 it printed

```
omop_relationship rows: 42515
  code and name   38602
  name, no code   32
  code, no name   0
  neither         3881
  no name column  0
  column totals: 38602 coded, 38634 named
codes: 38602 non-null, 2670 distinct, 151004 to 987840791000119102
  above 2**53-1:    15 rows, 9 distinct
  a double changes: 5 rows, 2 distinct [10692761000119107, 987840791000119102]
act_table_full rows: 22364; act_unit distinct values: {None}
  act_value non-null 20752, min 0.44, max 13.0, exactly zero 0
```

That is where the 32-and-0 split comes from, and it is a row-level count, not a subtraction: 32
rows carry a name with no code, no row carries a code with no name, and 3,881 carry neither, which
with the 32 makes up the 3,913 uncoded rows. The two codes a double changes are the ones to pin a
test on. `act_unit` has exactly one distinct value across 22,364 rows and it is null, so nothing in
the table supplies the unit the `act_value` reading needs.

**`no name column 0` is a separate line from `name, no code 32` on purpose.** `snomed_full_name`
is optional, so a row can arrive without the column at all, and that is not the same fact as a
row whose `snomed_full_name` is null — one is the API no longer sending a field, the other is the
field arriving empty. Reading `r["has_snomed_full_name"]` straight raised a `KeyError` part way
down the table on the first; it is now counted on its own line, so an absent optional column is
visible rather than fatal and not folded in with the nulls either. Today the line is zero, which
is a measurement and not a promise.

Ten reads go into those two tables at the default page size — five pages and an end probe on
`/omop_relationship`, three and a probe on `/act_table_full` — so on the cut-off rate measured
above expect to see a `cut off at limit=10000, retrying at 5000` line from `dc_all` roughly as
often as not. The run quoted here printed none; the next run of the same block printed one, on
`/act_table_full`, and gave the identical counts afterwards. The line is the retry working, not a
failure, and the counts below it are what the halved pages reassembled.

### Resolving a code to a name

**This page does not resolve codes to names and ships no lookup table.** Not because the
mapping is hard — DrugCentral hands it over in `concept_name` and `snomed_full_name` — but
because that column is SNOMED CT's text, and shipping it would redistribute SNOMED CT no matter
how few rows came along.

Resolve it yourself, in one of these places:

| route | what it is | what it needs |
|---|---|---|
| SNOMED CT Browser — <https://browser.ihtsdotools.org/> | SNOMED International's own browser; a `snomed_conceptid` is its concept id | a person in a web browser |
| UMLS Metathesaurus Browser — <https://uts.nlm.nih.gov/uts/> | carries SNOMED CT among its source vocabularies; takes the `umls_cui` directly | a UMLS Terminology Services account; read NLM's own terms there |
| OHDSI Athena — <https://athena.ohdsi.org/> | where an OMOP `concept_id` is looked up, which is the only identifier present on all 42,515 rows | an account; its SNOMED-bearing vocabularies carry SNOMED's own terms |

**Whether you may do any of this depends on your country's SNOMED CT affiliate status.** SNOMED
CT is free to use in Member countries and licensed elsewhere, and the Member list and the
non-Member route are SNOMED International's to state, not this page's: read them at
<https://www.snomed.org/get-snomed> and settle your own position before you resolve a code, and
again before you republish a name you resolved. The same question reaches the UMLS and Athena
routes, because what they are serving is still SNOMED CT.

One measured practicality. Fetched from an automated client on 2026-12-21,
`browser.ihtsdotools.org` answered **HTTP 200** and served an access-denied page — *"Your IP
address has been blocked due to our Rate Limiting or Acceptable Usage Policy"* — redirecting to
`static-web.snomedtools.org/html/denied.html?reason=browser`. Whether that was the user agent or
the address, it is the browser refusing an automated client, so treat it as a page for a person
to open rather than an endpoint to call. Note also the shape of the refusal: a 200 with the
refusal in the body is the same error-as-absence trap the rest of this page is built against,
arriving from the other direction.

Two things DrugCentral itself will still do with a bare code, no terminology licence involved:

```python
from dc import dc_rows, DrugCentralError

def drugs_with_condition(snomed_conceptid):
    """Which drugs carry this condition code, and under which relationship.

    Takes the code as an int or as a string of ASCII digits, NEVER as a float.
    A code this large does not survive a float: 10692761000119107 becomes
    1.0692761000119108e+16, which interpolates into the URL in that spelling and
    asks DrugCentral for a different concept. The forward path on this page is
    exact, so the corruption can only enter here, from a caller who got the code
    out of a JSON reader backed by a double -- which is the one route the rest of
    this section is about.

    And the code that comes back is checked against the code asked for, because
    a lookup is only a join key if the key survives the round trip.
    """
    code = snomed_conceptid
    if isinstance(code, str):
        if not (code.isascii() and code.isdigit()):
            raise DrugCentralError(f"{code!r} is not a decimal SNOMED code")
        code = int(code)
    elif type(code) is not int:          # not isinstance: bool is an isinstance of int
        raise DrugCentralError(
            f"snomed_conceptid arrived as {type(code).__name__}; pass an int, a "
            f"digit string, or int(x) if you hold an int subclass -- a float "
            f"cannot hold a 17-digit code and bool is an isinstance of int")

    rows = dc_rows(f"/omop_relationship/snomed_conceptid/{code}", "snomed_conceptid")
    if rows is None:
        return None                     # DrugCentral holds no row under this code
    for r in rows:
        got = r["snomed_conceptid"]
        if type(got) is not int or got != code:
            # Reported as a code only when it IS one. A row that came back with
            # text in the code field would otherwise be echoed into the message,
            # which is the disclosure path describe() exists to close.
            seen = (got if type(got) is int
                    else f"a {type(got).__name__} {len(str(got))} characters long")
            raise DrugCentralError(
                f"asked for snomed_conceptid {code} and a row came back carrying "
                f"{seen} -- the code was changed in flight, by this client or by "
                f"something between")
    return sorted((r["struct_id"], r["relationship_name"]) for r in rows)

print(drugs_with_condition(10692761000119107))
print(drugs_with_condition("10692761000119107"))  # the same answer, as a string
print(drugs_with_condition(999999999999))        # -> None, from a named-key 404
```

On 2026-12-21 the first two printed the same line,
`[(976, 'indication'), (1336, 'off-label use'), (1475, 'off-label use'), (2620, 'indication')]`
— 4 rows over 4 drugs, 2 indications and 2 off-label — and the third printed `None`, because
`/omop_relationship/snomed_conceptid/999999999999` answers
`404 {"detail":"snomed_conceptid not found"}`. That is the code used as a join key, which is what
a reference is for, and `None` rather than `[]` keeps "DrugCentral does not hold this code" apart
from "it holds it against no drug".

Passing the same code as the float a double-backed reader would hand you raises instead:
`drugs_with_condition(1.0692761000119108e+16)` reports that a float cannot hold a code this
large — `10692761000119107` is 17 digits, and the largest in the table is 18 —
where the unguarded version put `1.0692761000119108e+16` in the URL, got rows back for a
*different* concept, and returned them as a match for the code you asked about. Checked both
ways on 2026-12-21: the two valid spellings return the four rows above, the float and `True` both
raise, and a response carrying `…108` against a request for `…107` raises rather than matching.

**The round-trip check reports a mismatching value as a code only when it is one.** Printing it
with `!r` meant a row that came back with *text* in the `snomed_conceptid` field had that text
printed by the very thing refusing it — the same disclosure path `describe()` closes on the error
side. Anything that is not an `int` is now reported by type and length: a wrong code is still
named exactly, and a condition name parked in the code field is not.

## ATC codes

`struct2atc` is codes and nothing else — three columns, `id`, `atc_code`, `struct_id` — so there
is no WHO text to carry and the same rule that drops SNOMED names leaves these in.

```python
from dc import dc_rows

def atc_codes(struct_id):
    """ATC level-5 codes for a drug. Codes only; no WHO level names."""
    rows = dc_rows(f"/struct2atc/struct_id/{struct_id}", "struct_id")
    if rows is None:
        return []                       # DrugCentral records no ATC code for this drug
    return sorted({r["atc_code"] for r in rows})
```

Measured on 2026-12-21: 5,430 rows over 3,423 of the 5,116 structures, 4,954 distinct codes, all
seven characters in the ATC level-5 form, spanning all 14 anatomical main groups. A drug can
carry many — benzylpenicillin (2082) has `J01CE01` and `S01AA14`, and struct 183 carries 39.
`/struct2atc/atc_code/{code}` runs the lookup the other way.

The level names — `l1_name` through `l4_name`, and `chemical_substance` — are on the separate
`atc` table and are the WHO Collaborating Centre's ATC index text, so they are not reproduced
here. The index is published at <https://atcddd.fhi.no/atc_ddd_index/> (the older
`whocc.no/atc_ddd_index/` redirects there, confirmed 2026-12-21); read its own terms before
republishing anything you look up, exactly as with SNOMED.

## From a target to its approved drugs

```python
from dc import dc_one, dc_rows

def drugs_against(accession, approvals, exclude={"DRUGBANK"}):
    """UniProt accession -> approved drugs with a curated MoA against it."""
    rows = dc_rows(f"/act_table_full/accession/{accession}", "accession")
    if rows is None:
        return None                      # no activity row of any kind on this accession
    out = []
    for r in rows:
        if r["moa"] != 1:
            continue
        if r["moa_source"] in exclude or r["act_source"] in exclude:
            continue
        s = dc_one(f"/structures/id/{r['struct_id']}", "id")
        out.append((r["struct_id"], s["name"] if s else None, r["action_type"],
                    ",".join(sorted(approvals.get(r["struct_id"], ()))) or "not listed",
                    r["moa_source"]))
    return sorted(set(out))
```

`None` and `[]` are different answers and must stay different: `None` means DrugCentral records
no activity at all on that accession, `[]` means it records activity but no curated mechanism.
`P08183` (P-glycoprotein) is the second case — 97 activity rows, zero with `moa = 1`, which is
the right answer for an efflux transporter that is nobody's mechanism of action. `ZZZZZZ` is the
first.

Observed 2026-12-21 with the default exclusion: `P00533` (EGFR) 18, `P11229` (CHRM1) 29,
`Q9UM73` (ALK) 7, `P35354` (PTGS2) 49. Without it, CHRM1 returns 30 and PTGS2 50 — the one extra
row each is a `moa_source = DRUGBANK` row, so the filter is visible in the answer rather than
buried in it.

## Get the files

Four artefacts, measured on 2026-12-21. Resolve the paths from the download page each time: the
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

# 2. approval: three agency CSVs and the published three-way intersection.
#    `wc -l` counts the lines of an HTML interstitial just as happily, and a
#    line-shape grep is worse than no check: RFC 4180 allows a quoted field, a
#    line break inside a quoted field, and no line break after the last record,
#    and `grep -c '^[0-9][0-9]*,..*$'` refuses all three -- measured, on files
#    both Python parsers accept. So the files are parsed with the same `csv`
#    module the Python blocks use, plus the one check that module does not make:
#    a file cut inside a quoted name parses as clean records, so the quoting is
#    scanned for a field that was never closed. The intersection is compared in
#    BOTH directions: a short agency list makes the computed set fall short of
#    the published one, a short fourth file makes it overshoot, and a check that
#    only walks the fourth file sees neither an omitted id nor an empty file.
for a in FDA EMA PMDA; do
  curl -fsSL -o "${a}_Approved.csv" "https://drugcentral.org/static/${a}_Approved.csv"
done
curl -fsSL -o ALL3_Approved.csv "https://drugcentral.org/static/FDA+EMA+PMDA_Approved.csv"
python3 - <<'PY'
import csv, io, sys

def cut_inside_quotes(text):
    """True when the text ends inside a quoted field that was never closed.

    csv.reader ends the record at end of input instead of complaining, so a file
    cut mid-name parses as clean records. This is the reader's own quoting rule,
    not a quote count: `5" nail` is a literal field, `""` is an escaped quote.
    """
    start, quoted, closing = True, False, False
    for ch in text:
        if quoted:
            if closing:
                closing = False
                if ch == '"':
                    pass                            # "" -- still inside
                elif ch == "," or ch in "\r\n":
                    start, quoted = True, False
                else:
                    start, quoted = False, False    # junk after the closing quote
            elif ch == '"':
                closing = True
        elif ch == "," or ch in "\r\n":
            start = True
        elif start:
            quoted, start = ch == '"', False
    return quoted and not closing

def ids(path):
    """One approval CSV as a set of struct ids. An empty file gives an empty set:
    whether that is an answer depends on which file it is, and only the set
    comparison below can tell -- an empty fourth file is the right answer when
    the three lists do not overlap, and the wrong one when they do."""
    with open(path, newline="", encoding="utf-8-sig") as fh:
        text = fh.read()
    if cut_inside_quotes(text):
        sys.exit(f"FAIL: {path} ends inside a quoted field -- cut mid-record")
    # A blank line is not a record, so a trailing line break is not a bad row.
    rows = [r for r in csv.reader(io.StringIO(text)) if r]
    if any(len(r) != 2 for r in rows):
        sys.exit(f"FAIL: {path}: {len(rows)} records, widths "
                 f"{sorted({len(r) for r in rows})}, not a two-column CSV")
    if not all(r[0].isascii() and r[0].isdigit() for r in rows):
        sys.exit(f"FAIL: {path}: a first column is not a struct id -- a header, or "
                 f"an HTML page served at 200")
    return {int(r[0]) for r in rows}
lists = {a: ids(f"{a}_Approved.csv") for a in ("FDA", "EMA", "PMDA")}
for a, s in lists.items():
    # An agency list is thousands of rows, so an empty one is a failed download,
    # not an answer. The Python block says this with a byte floor; there is no
    # floor here, so it is said directly -- and it is said per file, before the
    # intersection, because an empty FDA list would otherwise make the computed
    # intersection empty and agree with an empty fourth file.
    if not s:
        sys.exit(f"FAIL: {a}_Approved.csv holds no records at all")
published = ids("ALL3_Approved.csv")
computed = lists["FDA"] & lists["EMA"] & lists["PMDA"]
if computed != published:
    sys.exit(f"FAIL: {len(computed)} ids are on all three agency lists and "
             f"{len(published)} are published as being; {len(published - computed)} "
             f"published ids are missing from an agency list and "
             f"{len(computed - published)} are missing from the fourth file -- at "
             f"least one of the four arrived incomplete")
for a, s in lists.items():
    print(f"{a}: {len(s)} ids")
print(f"intersection: {len(published)} ids, and the four files agree both ways")
PY

# 3. structures: 4310 records, tags ID, PREFERRED_NAME, CAS_RN, SYNONYMS, URL
curl -fsSL -o structures.molV3.sdf.gz "$BASE/structures.molV3.sdf.gz"
echo "sdf records: $(gunzip -c structures.molV3.sdf.gz | grep -c '^\$\$\$\$')"
```

`curl -f` fails the command on a 4xx or 5xx instead of writing the error page into the file, and
the row-count floor is what stops a truncated download passing as a short table. The approval
files get a parser rather than a floor, and for two reasons: `wc -l` counts the lines of an HTML
interstitial just as happily as rows, and a line-shape `grep` refuses valid CSV — a quoted id, a
line break inside a quoted name, and a last record with no trailing line break were all refused by
the `^[0-9][0-9]*,..*$` pattern that stood here, on files `csv.reader` accepts. What the `grep`
did catch and `csv.reader` does not is a file **cut inside a quoted field**, which parses as clean
records with the cut row's name simply shorter — so the quoting is scanned for a field that was
never closed, and the fixture `1,good\n2,"name\ncontinues\n` fails here as it did under the `grep`.
The same block compares the published intersection against the computed one **in both
directions**: the one-directional walk that stood here passed a combined file that omitted an id
present on all three lists, and passed an empty combined file. **An empty combined file is now
judged by the comparison rather than by its own emptiness**, because three agency lists that do
not overlap have an empty intersection and that is the right answer — the shape check exited on
`0 records` before the comparison ran and reported that answer as a failure. What is still refused
outright is an empty *agency* list, per file and before the comparison: thousands of rows are
expected there, and an empty FDA list would otherwise make the computed intersection empty and
agree with an empty fourth file. Note what `-f`
does **not** cover: the download page's dump link points at `https://drugcentral.org/ActiveDownload`,
which answers **200 with an 8,792-byte HTML interstitial page, not the dump**. A 200 passes `-f`,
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
  29 columns and no molfile. **Count its rows with a TSV parser, not `wc -l`:** the file has
  5,120 physical lines, because two rows carry an embedded newline inside `mrdef`. A `wc -l`
  floor on this file is measuring the wrong thing by 3. `drug.target.interaction.tsv` is clean
  — 22,364 rows parsed and 22,364 by line count — which is why the floor above is safe there and
  would not be here.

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
**Most questions do not need it.** Mechanism, structures, identifiers, synonyms, coded
conditions, products, ATC codes and targets are all on the API. What the dump adds is the
`approval` table the four CSVs are cut from — DrugCentral publishes the join itself, and it keys
on `approval.type` being `FDA`, `EMA` or `PMDA` — the parent-molecule table those 133 orphan
synonyms point at, which has no endpoint, and the `faers`, `drug_class` and `pk_az` tables this
page leaves out. **The dump also carries the SNOMED and ATC names this page declines to return**,
in `omop_relationship.concept_name`, `omop_relationship.snomed_full_name` and `atc.l1_name`
through `l4_name` — which is why this block is optional and nothing else here depends on it. See
*Two places in this skill do touch name-bearing rows* above: restoring the dump is you obtaining
that text under your own position, and getting it from DrugCentral's distribution does not change
whose text it is or what republishing it would require.

### Identifier joins

```python
from dc import dc_one, dc_rows

def xrefs(struct_id):
    rows = dc_rows(f"/identifier/struct_id/{struct_id}", "struct_id")
    out = {}
    for r in (rows or []):
        out.setdefault(r["id_type"], []).append(r["identifier"])
    struct = dc_one(f"/structures/id/{struct_id}", "id")
    if struct:                                  # primary CAS is not in `identifier`
        out["CAS_RN"] = [struct["cas_reg_no"]] if struct["cas_reg_no"] else []
        out["INCHIKEY"] = [struct["inchikey"]] if struct["inchikey"] else []
    return out
```

87,135 identifier rows over 5,115 of the 5,116 structures, in 21 types. Coverage on 2026-12-21,
for the ones this registry already speaks: `ChEMBL_ID` 6,854, `UNII` 5,235, `PUBCHEM_CID` 5,051,
`CHEBI` 5,262, `INN_ID` 4,351, `RXNORM` 3,661, `IUPHAR_LIGAND_ID` 2,314, `PDB_CHEM_ID` 1,420.
The counts exceed the drug count because a drug can carry several ids of a type — always read
the result as a list.

This table also carries `SNOMEDCT_US` (7,714 rows over 3,420 structures, all numeric) and
`UMLSCUI` (5,372 rows) **for the drug substance itself**, not for a condition. They come through
untouched, because they are codes: the question this page answers with a code rather than a name
is about the *terminology's text*, and an identifier table holds no text. Do not confuse a
drug's `SNOMEDCT_US` code with a condition's `snomed_conceptid` — different concepts, same
terminology.

**The primary CAS number is not in this table.** It is `structures.cas_reg_no`, present on 5,063
of 5,116 structures; `SECONDARY_CAS_RN` (2,329 rows) holds only the secondary assignments. A
join written against `identifier` alone misses the primary number on every drug. `inchikey` is
likewise on `structures`, populated on 4,380. To take an identifier set further, `unichem`
matches on standard InChIKey across 25 resources.

## Try it

**Data.** DrugCentral's live REST API and its FDA approval CSV. CC BY-SA 4.0, no account or key,
both reachable on 2026-12-21. The example is routed through the four traps that cost the most:
`penicillin`, whose `/structures/name` lookup returns five rows and no exact match;
`sodium chloride`, a real FDA-approved drug with no drug–target row at all; `flucytosine`, whose
five indication rows carry no SNOMED code between them; and the 17-digit condition code
`10692761000119107`, which a JSON reader backed by a double returns off by one.

**Run.** In a fresh empty directory, with nothing else set up:

`get()` and `check()` below are **a second implementation of `dc_get` and `dc_check`**, not an
import of them, because this block has to run in a directory with nothing in it. Two
implementations of one door drift, and this pair has drifted three times: the first draft accepted
a `206 Partial Content` the shipped one refused and reported zero conditions from it; the second
sent no `Accept` header where the shipped CSV helper sent one too narrow for the type the server
actually serves — identical predicates, different fetches, which is the failure a second
implementation exists to avoid and instead produced; and the third caught only an
`IncompleteRead` around the error-body read, so an `OSError` on a same-origin 404 body left this
copy raw while the shipped one raised. The `Accept` header is now built from the same tuple
`check()` compares against, in both copies, so the request cannot be narrower than the check, and
the error body goes through `read_error_body` here as it goes through `_read_error_body` there —
same two clauses, same order.

The guards are the same five in the same order, `check()` is split out as the same pure
predicate for the same reason, and **the block exercises its own copy of the guards against
made-up responses before it makes a single request** — if an edit disables one of them, the first
thing the reader sees is a failed assertion rather than a plausible table.

```bash
COLD=$(mktemp -d) && cd "$COLD"
cat > tryit.py <<'PY'
import csv, io, json, urllib.request, urllib.error, http.client
from urllib.parse import quote, urlsplit

API = "https://api.drugcentral.org"
WITHHELD = ("concept_name", "snomed_full_name")
DEFAULT_PORT = {"http": 80, "https": 443}
BAD_PORT = object()          # an unparseable port is not a port: it matches no place
class DCError(RuntimeError): pass
class DCTruncated(DCError): pass

def origin(url):
    """(scheme, host, port), case-folded, with an explicit default port dropped.

    Three values, not `f"{host}:{port}"`, which would make
    `https://[2001:db8::1]:8443/` and `https://[2001:db8::1:8443]/` one place.
    The host comes from p.hostname, so any `user:secret@` is gone before the
    value is compared or shown."""
    try:
        p = urlsplit(url)
    except ValueError:                      # e.g. a malformed IPv6 literal
        return ("", "", BAD_PORT)
    scheme, host = p.scheme.lower(), (p.hostname or "").lower()
    try:
        port = p.port
    except ValueError:
        return (scheme, host, BAD_PORT)
    return (scheme, host, None if port == DEFAULT_PORT.get(scheme) else port)

def where(url):
    """An arrival's origin as text. Never its path or query -- those can carry
    anything, a condition name included, and only the origin was tested. Built
    from origin()'s own values, so userinfo cannot reappear in a message and an
    unparseable port is shown as `:?` rather than quoted."""
    scheme, host, port = origin(url)
    if not host:
        return f"{scheme or 'no scheme'}://?"
    shown = f"[{host}]" if ":" in host else host
    if port is BAD_PORT:
        return f"{scheme}://{shown}:?"
    return f"{scheme}://{shown}" if port is None else f"{scheme}://{shown}:{port}"

def cut_inside_quotes(text):
    """True when the text ends inside a quoted field that was never closed.

    csv.reader ends the record at end of input instead of complaining, so a file
    cut mid-name parses as clean records and a drug past the cut reads as not
    approved. This is the reader's own quoting rule, not a quote count: `5" nail`
    is a literal field, `""` inside a quoted field is one escaped quote."""
    start, quoted, closing = True, False, False
    for ch in text:
        if quoted:
            if closing:
                closing = False
                if ch == '"':
                    pass                            # "" -- still inside
                elif ch == "," or ch in "\r\n":
                    start, quoted = True, False
                else:
                    start, quoted = False, False    # junk after the closing quote
            elif ch == '"':
                closing = True
        elif ch == "," or ch in "\r\n":
            start = True
        elif start:
            quoted, start = ch == '"', False
    return quoted and not closing

def media_type(ctype):
    """`text/csv; charset=utf-8` -> `text/csv`. Compared whole, case-folded, so
    `Application/Octet-Stream` passes and `text/html; hint="text/csv"` does not."""
    return ctype.split(";", 1)[0].strip().lower()

def check(url, status, final, ctype, declared, nbytes, accept, min_bytes=0):
    """The same predicate as dc_check in dc.py, in the same order, kept in step
    by hand. Pure, so the asserts at the bottom of this file can fire it."""
    if origin(final) != origin(url):
        raise DCError(f"{url} ended at {where(final)}")
    if status != 200:
        raise DCError(f"HTTP {status} from {url}: only 200 is a whole answer")
    # The response's type is normalised, the caller's tuple is not: both callers
    # here pass bare lower-case types, so a later `("Text/CSV",)` would refuse
    # the type it asked for.
    if media_type(ctype) not in accept:
        raise DCError(f"{url} returned {media_type(ctype)!r}, none of {accept}")
    if declared is not None and nbytes != int(declared):
        raise DCTruncated(f"{url}: declared {declared}, got {nbytes}")
    if nbytes < min_bytes:
        raise DCTruncated(f"{url}: {nbytes} bytes, under the {min_bytes}-byte floor")

def withhold(row):
    out = dict(row)
    for f in WITHHELD:
        if f in out:
            out[f"has_{f}"] = out.pop(f) is not None
    return out

def read_error_body(e, url):
    """The body of an HTTPError, or a raised failure -- never a partial read.
    The same clauses as dc.py's _read_error_body: an error body can fail in
    flight exactly as a 200 body can, and catching only IncompleteRead here let
    an OSError out of this door raw while the shipped copy raised DCError."""
    try:
        return e.read()
    except http.client.IncompleteRead as cut:
        raise DCTruncated(f"the HTTP {e.code} body from {url} cut off after "
                          f"{len(cut.partial)} bytes, {cut.expected} expected") from None
    except (http.client.HTTPException, OSError) as cut:
        raise DCError(f"the HTTP {e.code} body from {url} could not be read: "
                      f"{type(cut).__name__}") from None

def get(path, missing_key=None):
    """Rows, or None for the documented named 404. Never [] for a 404."""
    url = API + path
    accept = ("application/json",)
    req = urllib.request.Request(url, headers={"Accept": ", ".join(accept)})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            status, final = r.status, r.geturl()
            ctype = r.headers.get("Content-Type", "")
            declared = r.headers.get("Content-Length")
            raw = r.read()
        check(url, status, final, ctype, declared, len(raw), accept)
        try:
            rows = json.loads(raw)
        except json.JSONDecodeError as e:
            raise DCError(f"{url} returned unparseable JSON: {e}") from None
    except http.client.IncompleteRead as e:
        raise DCTruncated(f"{url} cut off after {len(e.partial)} bytes, "
                          f"{e.expected} expected") from None
    except urllib.error.HTTPError as e:
        arrived = e.geturl()
        if origin(arrived) != origin(url):      # settled BEFORE the body is read:
            raise DCError(f"{url} ended at {where(arrived)} "   # reading first lets a
                          f"with HTTP {e.code}") from None      # cut-off body escape
        body = read_error_body(e, url)
        if e.code == 404 and missing_key is not None:
            try: doc = json.loads(body)
            except Exception: doc = None
            # Exactly {"detail": "<key> not found"} and nothing else. A 404 that
            # also carries an "error" key is a failure wearing an absence's shape.
            if (media_type(e.headers.get("Content-Type", "")) == "application/json"
                    and isinstance(doc, dict) and set(doc) == {"detail"}
                    and doc["detail"] == f"{missing_key} not found"):
                return None
        raise DCError(f"HTTP {e.code} from {url}: {len(body)} bytes of "
                      f"{media_type(e.headers.get('Content-Type', '')) or '?'}") from None
    if not isinstance(rows, list):
        raise DCError(f"{url} returned {type(rows).__name__}")
    return [withhold(r) if isinstance(r, dict) else r for r in rows]

def rows_of(path, missing_key):
    """A single-key lookup's rows, or None. Never []: DrugCentral says 'no such
    row' with a named 404, so an empty 200 is the endpoint changing its answer."""
    rows = get(path, missing_key)
    if rows is None:
        return None
    if not rows:
        raise DCError(f"{path} answered 200 with an empty list, not the "
                      f"documented 404 naming {missing_key!r}")
    return rows

def one(path, missing_key):
    rows = rows_of(path, missing_key)
    return None if rows is None else rows[0]

# The guards above, fired with no network: each wrong thing PRESENT, and the
# valid case it must still accept. A disabled guard fails here, loudly, first.
JSON_OK = ("application/json",)
CSV_CT = ("text/csv", "text/plain", "application/octet-stream")
U = API + "/omop_relationship/struct_id/4874"
CSVU = "https://drugcentral.org/static/FDA_Approved.csv"
for label, args, kind in [
    ("a cross-host arrival", (U, 200, "https://evil.example.org/x", "application/json",
                              None, 10, JSON_OK), DCError),
    ("an http downgrade",    (U, 200, "http://api.drugcentral.org/x", "application/json",
                              None, 10, JSON_OK), DCError),
    ("a 206 partial body",   (U, 206, U, "application/json", None, 10, JSON_OK), DCError),
    ("HTML at 200",          (U, 200, U, "text/html", None, 10, JSON_OK), DCError),
    ("HTML naming CSV in a parameter",
                             (CSVU, 200, CSVU, 'text/html; hint="text/csv"', None,
                              10, CSV_CT), DCError),
    ("a short body",         (U, 200, U, "application/json", "99", 10, JSON_OK), DCTruncated),
    ("a body under a floor", (U, 200, U, "application/json", "10", 10, JSON_OK, 25000), DCTruncated),
    # The port folded into the host: one string makes these two places the same.
    ("a port moved into an IPv6 host",
                             ("https://[2001:db8::1]:8443/x", 200, "https://[2001:db8::1:8443]/x",
                              "application/json", None, 10, JSON_OK), DCError),
    ("an unparseable port",  (U, 200, "https://api.drugcentral.org:bad/x",
                              "application/json", None, 10, JSON_OK), DCError),
]:
    try:
        check(*args)
        raise AssertionError(f"check() accepted {label}")
    except kind:
        pass
check(U, 200, U, "application/json", "10", 10, JSON_OK)             # the valid case
check(U, 200, U + "/", "application/json", None, 10, JSON_OK)       # a same-host redirect
check(U, 200, "https://API.DrugCentral.org:443/x", "application/json",
      None, 10, JSON_OK)                     # same host, spelt with case and :443
check(U, 200, U, "application/json; charset=utf-8", None, 10, JSON_OK)
for served in ("application/octet-stream", "Application/Octet-Stream", "text/csv"):
    check(CSVU, 200, "https://drugcentral.org/static/approved/FDA_Approved.csv",
          served, "42482", 42482, CSV_CT, 25000)
check("https://[2001:db8::1]/x", 200, "https://[2001:db8::1]:443/x",      # same IPv6 place,
      "application/json", None, 10, JSON_OK)                              # spelt with :443

# What a refusal is allowed to say about where the response came from. A redirect
# can carry userinfo and a malformed port, and the message must carry neither it
# nor the path and query beside it.
LEAKY = "sftp://user:SECRET@other.invalid:bad/private?condition=hidden"
if not (where(LEAKY) == "sftp://other.invalid:?"): raise AssertionError(where(LEAKY))
try:
    check(U, 200, LEAKY, "application/json", None, 10, JSON_OK)
    raise AssertionError("check() accepted an sftp arrival")
except DCError as e:
    for leak in ("SECRET", "user", "private", "hidden", "bad"):
        if not (leak not in str(e)): raise AssertionError(f"{leak!r} reached the message: {e}")
    if not ("other.invalid" in str(e)): raise AssertionError(str(e))

# The CSV parser's own two directions. csv.reader ends the record at end of input
# rather than complaining, so the cut fixtures parse as clean two-column records.
for cut in ['1,good\n2,"name\ncontinues\n', '1,good\n2,"name', '1,"a ""b']:
    if not (cut_inside_quotes(cut)): raise AssertionError(f"a file cut inside a quoted field passed: {cut!r}")
    if not (all(len(r) == 2 for r in csv.reader(io.StringIO(cut)) if r)): raise AssertionError   # why it is needed
for ok in ['"123",Sample\n', '1,"na\r\nme"\r\n2,b\r\n', '1,a\n2,b', '1,5" nail\n',
           '1,"a ""b"" c"\n', '1,a\n\n2,b\n\n']:
    if not (not cut_inside_quotes(ok)): raise AssertionError(f"valid RFC 4180 refused: {ok!r}")
    if not (all(len(r) == 2 for r in csv.reader(io.StringIO(ok)) if r)): raise AssertionError(ok)

if not (withhold({"snomed_conceptid": 1, "concept_name": "x", "snomed_full_name": None}) == \
    {"snomed_conceptid": 1, "has_concept_name": True, "has_snomed_full_name": False}):
    raise AssertionError
if not ("has_snomed_full_name" not in withhold({"snomed_conceptid": 1})): raise AssertionError   # absent != null
print("guard check: the five response guards fire on bad input and pass the good cases; "
      "a credential-bearing arrival is reported by origin alone; a CSV cut inside a "
      "quoted field is refused and six valid RFC 4180 shapes are not")

def conditions(sid):
    """Condition codes, never names. Uncoded rows are kept and counted.

    Three states, not two. /omop_relationship answers the identical 404 for a
    drug with no condition row and for a struct id that does not exist, so the
    id is resolved first -- otherwise a typo'd id reports zero conditions, which
    is a statement about a drug that is not there.
    """
    blank = {"rows": 0, "coded": 0, "uncoded": 0, "ind": 0, "ind_uncoded": 0}
    if one(f"/structures/id/{sid}", "id") is None:
        return {**blank, "state": "no such struct_id"}
    rows = rows_of(f"/omop_relationship/struct_id/{sid}", "struct_id")
    if rows is None:
        return {**blank, "state": "no condition row recorded"}
    coded = uncoded = 0
    for r in rows:
        code = r["snomed_conceptid"]
        if code is None:
            uncoded += 1
        elif type(code) is int:
            coded += 1
        else:
            # By type and length: a row that arrived with text in the code field
            # would otherwise be printed by the thing refusing it.
            raise DCError(f"struct {sid}: snomed_conceptid is a "
                          f"{type(code).__name__} {len(str(code))} characters long")
    # There is no `coded + uncoded == len(rows)` assertion here: the loop above
    # increments exactly one of the two per row and raises on anything else, so
    # that identity holds by construction and could not fail. What catches a bad
    # row is the branch above it.
    ind = [r for r in rows if r["relationship_name"] == "indication"]
    return {"state": "ok", "rows": len(rows), "coded": coded, "uncoded": uncoded,
            "ind": len(ind),
            "ind_uncoded": sum(1 for r in ind if r["snomed_conceptid"] is None)}

def resolve(q):
    enc, low = quote(q, safe=""), q.casefold()
    byname = rows_of(f"/structures/name/{enc}", "name") or []
    exact = [(r["id"], r["name"]) for r in byname if r["name"].casefold() == low]
    if exact:
        return sorted(set(exact)), len(byname)
    syn = rows_of(f"/synonyms/name/{enc}", "name") or []
    sids = sorted({r["id"] for r in syn
                   if r["lname"].casefold() == low and r["id"] is not None})
    return [(s, one(f"/structures/id/{s}", "id")["name"]) for s in sids], len(byname)

with urllib.request.urlopen(API + "/dbversion", timeout=60) as r:
    ver = json.loads(r.read())          # this one endpoint returns an object, not a list
print(f"dbversion {ver['version']} built {ver['dtime'][:10]}")

BASE = "https://drugcentral.org/static/"

def approval_csv(name, floor):
    """One approval CSV, through the same check() as the JSON door.

    Served as application/octet-stream, measured 2026-12-21, which is why the
    accepted types are a tuple; the point of the check is to refuse an HTML
    interstitial served at 200. The Accept header is built from that same tuple,
    so this request and the shipped dc_text request are the same request -- a
    header narrower than the check earns a 406 from a server that negotiates.
    The arrival test is on scheme and host, not on the whole URL: a complete CSV
    moved to another path on drugcentral.org is an ordinary relocation.
    """
    url = BASE + name
    req = urllib.request.Request(url, headers={"Accept": ", ".join(CSV_CT)})
    with urllib.request.urlopen(req, timeout=120) as r:
        status, final = r.status, r.geturl()
        ctype, declared = r.headers.get("Content-Type", ""), r.headers.get("Content-Length")
        blob = r.read()
    check(url, status, final, ctype, declared, len(blob), CSV_CT, floor)
    text = blob.decode("utf-8-sig")
    # csv.reader cannot see a file cut inside a quoted name: it ends the record
    # at end of input, and the cut row's drug then reads as not approved.
    if not (not cut_inside_quotes(text)):
        raise AssertionError(f"{url} ends inside a quoted field -- cut mid-record")
    # A blank line is not a record (RFC 4180), so a trailing line break is not a
    # malformed row; an all-blank file still leaves nothing to check.
    rows = [r for r in csv.reader(io.StringIO(text)) if r]
    if not (rows and all(len(r) == 2 for r in rows)): raise AssertionError(f"{url}: not two columns")
    if not (all(r[0].isascii() and r[0].isdigit() for r in rows)):
        raise AssertionError(f"{url}: a first column is not a struct id -- a header, or not a CSV")
    return {int(sid) for sid, _name in rows}

fda = approval_csv("FDA_Approved.csv", 25000)
ema = approval_csv("EMA_Approved.csv", 4800)
pmda = approval_csv("PMDA_Approved.csv", 4600)
published = approval_csv("FDA+EMA+PMDA_Approved.csv", 1700)
# A CSV cut at a row boundary and served with a matching Content-Length parses
# clean, and every drug past the cut turns into "not approved". DrugCentral's
# fourth file is the only thing that sees it: the computed intersection and the
# published one must agree, in both directions.
if not (fda & ema & pmda == published):
    raise AssertionError(f"the agency lists and the published intersection disagree: "
    f"{len(fda & ema & pmda)} computed, {len(published)} published -- "
    f"at least one of the four files arrived incomplete")
print(f"FDA list: {len(fda)} struct ids; EMA {len(ema)}, PMDA {len(pmda)}, "
      f"all three {len(published)} and the four files agree")

print(f"{'query':16s} {'sid':<5} {'name':<22s} sub FDA act moa  "
      f"{'conditions (ind / of those uncoded)':36s} state")
for q in ["penicillin", "sodium chloride", "efinaconazole", "flucytosine"]:
    hits, raw = resolve(q)
    if not (len(hits) == 1): raise AssertionError(f"{q}: expected one exact hit, got {hits}")
    sid, name = hits[0]
    acts = rows_of(f"/act_table_full/struct_id/{sid}", "struct_id")
    if not (one(f"/structures/id/{sid}", "id") is not None):
        raise AssertionError(f"{q}: resolved to {sid} which /structures does not hold")
    if acts is None:
        state, moa = "no drug-target row recorded", []
    else:
        moa = [a for a in acts if a["moa"] == 1
               and a["moa_source"] != "DRUGBANK" and a["act_source"] != "DRUGBANK"]
        state = "curated mechanism" if moa else "activity rows, no moa=1"
        for a in acts:
            if not (a["act_unit"] is None):
                raise AssertionError(f"{q}: act_unit is {a['act_unit']!r}, not null")
            if a["act_value"] is not None:
                # 0.0 is admitted: a present zero is a valid negative log (1 M),
                # and the count of them is a measurement, not a licence to refuse
                # one. The ceiling is 20 -- nothing binds at 1e-20 M -- not 14,
                # which refused a pKd of 15 that a tight binder can really have.
                # 20 itself is excluded, on both readings: as a p-value it is the
                # 1e-20 M the ceiling exists to refuse, and as a raw nanomolar
                # number it is the weakest one this bound can still catch.
                if not (0.0 <= a["act_value"] < 20.0):
                    raise AssertionError(f"{q}: act_value {a['act_value']} cannot be a negative log")
    c = conditions(sid)
    atc = sorted({r["atc_code"] for r in
                  (rows_of(f"/struct2atc/struct_id/{sid}", "struct_id") or [])})
    print(f"{q:16s} {sid:<5} {name:<22s} {raw:<3} "
          f"{'yes' if sid in fda else 'no':<3} {0 if acts is None else len(acts):<3} "
          f"{len(moa):<4} rows={c['rows']:<3} ind={c['ind']:<3} "
          f"ind_uncoded={c['ind_uncoded']:<3} atc={','.join(atc) or '-':<16} [{state}]")
    for a in moa:
        print(f"     {a['action_type']:<10} {a['target_name'][:38]:<38} "
              f"{a['accession']}  [{a['organism'][:28]}]  via {a['moa_source']}")

# A drug whose every indication row is uncoded is an answer, not an absence.
fcy = conditions(1188)
if not (fcy["ind"] == 5 and fcy["ind_uncoded"] == 5):
    raise AssertionError(f"flucytosine: expected 5 indication rows all uncoded, got {fcy}")
if not (1188 in fda): raise AssertionError("flucytosine should be on the FDA list")
print(f"uncoded check: flucytosine has {fcy['ind']} indication rows and "
      f"{fcy['ind_uncoded']} carry no SNOMED code -- dropping them would print 0")

# Three states, not two: an unknown struct id is not a drug with no conditions,
# and this assertion can fail -- it did, before the id was resolved first.
if not ((conditions(999999999)["state"], conditions(4198)["state"],
        conditions(1188)["state"]) == ("no such struct_id",
                                       "no condition row recorded", "ok")):
    raise AssertionError
print("state check: an unknown struct id, a drug with no condition row and a drug "
      "with 17 of them are three different answers")

# A 17-digit SNOMED code must survive the reader exactly; the table's largest is 18.
BIG = 10692761000119107
big = rows_of(f"/omop_relationship/snomed_conceptid/{BIG}", "snomed_conceptid")
if not (big is not None): raise AssertionError(f"code {BIG} returned {big!r}")
for r in big:
    if not (r["snomed_conceptid"] == BIG and type(r["snomed_conceptid"]) is int):
        raise AssertionError(f"code came back as a {type(r['snomed_conceptid']).__name__}, not the exact int {BIG}")
if not (rows_of("/omop_relationship/snomed_conceptid/999999999999",
               "snomed_conceptid") is None):
    raise AssertionError("an unheld code should 404 with its key named")
# The same code as a float is what a double-backed reader hands you, and it
# interpolates as 1.0692761000119108e+16 -- a request for a different concept.
if not (f"{float(BIG):.0f}" != str(BIG)): raise AssertionError("this code no longer needs a float guard")
print(f"code check: {len(big)} rows carry {BIG} exactly ({len(str(BIG))} digits); "
      f"a double would say {BIG + 1}")

# The condition name must not be in any row this block has read, from any endpoint.
for r in big + rows_of("/omop_relationship/struct_id/1188", "struct_id"):
    if not (not (set(r) & set(WITHHELD))):
        raise AssertionError(f"a condition name came through: {sorted(set(r) & set(WITHHELD))}")
    if not ("has_snomed_full_name" in r): raise AssertionError("the presence flag is missing")
print("narrowing check: no row carries concept_name or snomed_full_name; "
      "has_concept_name / has_snomed_full_name carry the presence instead")

missing = get("/act_table_full/struct_id/999999999", "struct_id")
real_but_empty = get("/act_table_full/struct_id/22", "struct_id")
if not (missing is None and real_but_empty is None): raise AssertionError("the 404 bodies have diverged")
if not (one("/structures/id/22", "id") is not None): raise AssertionError("struct 22 should exist")
if not (one("/structures/id/999999999", "id") is None):
    raise AssertionError("struct 999999999 should not exist")
print("absence check: /act_table_full 404 is identical for an empty drug and a missing one; "
      "/structures/id tells them apart")

# The default limit is 10, and it is silent about it.
if not (len(get("/act_table_full")) == 10): raise AssertionError("the default limit is no longer 10")
print("limit check: an unparameterised /act_table_full still returns exactly 10 rows")
PY
python3 tryit.py
```

**Expect.**

Invariants — a failure here means this page is wrong, not that upstream moved:

- `resolve("penicillin")` returns exactly one struct id even though `/structures/name/penicillin`
  returns several rows and none of them is named `penicillin`.
- `act_unit` is null on every row returned, and every non-null `act_value` satisfies
  `0 <= v < 20`. The ceiling is what cannot be a negative log of a molar concentration at all:
  nothing binds at 1e-20 M. It is deliberately not tight against today's observed 0.44–13.0 —
  **a pKd of 15 is a real affinity**, a femtomolar binder, and a ceiling of 14 refused it, which
  is a guard refusing valid data. **20 is outside the bound, not on it.** The two readings of a
  bare `20.0` are a p-value of 1e-20 M, which the ceiling exists to refuse, and a raw 20 nM; an
  inclusive `<= 20.0` admitted both, so the bound stops below 20 and the page says so once.
  Be clear about what it cannot do: it does **not** reliably catch a raw nanomolar number,
  because a concentration **below** 20 nM is numerically indistinguishable from a p-scale value.
  What it catches is a value too large to be a negative log — a raw Ki in nM of **20 nM or
  weaker**, which is most of the table if the field ever changes meaning. **Zero is inside the
  bound.** A present `0.0` is a valid negative log — 1 M, a weak binder — and the measurement
  that none of the 20,752 values is zero today is a count, not grounds for refusing one
  tomorrow. The absent case is `None` and is tested by `is not None`, which is a different
  question and a different branch.
- A 404 is only read as "empty" when its body is **exactly** `{"detail": "<the key looked up>
  not found"}`, served as `application/json`, **and the response arrived from
  `api.drugcentral.org`**. Mutating the detail test to accept any 404 makes a typo'd endpoint —
  `/act_table_fulll/...` — return `None` instead of raising, which a caller reads as "no mechanism
  recorded". Reading the body with `.get("detail")` instead of comparing its key set makes a 404
  carrying that detail *plus* `"error": "database unavailable"` return `None` too — a failure
  wearing the shape of an absence. Dropping the arrival test makes a redirect to another host that
  ends in `404 {"detail":"struct_id not found"}` return `None` as well — somebody else's 404, read
  as DrugCentral's absence; and reading the body before the arrival makes a *cut-off* cross-host
  404 escape as a bare `IncompleteRead`, past this door and past the caller. All four directions
  were checked.
- **A `200` with an empty list from a single-key lookup is not an absence.** `rows_of()` raises on
  it, because DrugCentral says "no such row" with a named 404 — so an empty 200 is the endpoint
  changing its answer. Before that, `/structures/id` returning `[]` was an `IndexError` and the
  condition endpoint returning `[]` was `state="ok"` with zero rows for a drug that has
  seventeen.
- **An unknown struct id and a drug with no condition row are different answers**, asserted
  directly: `conditions(999999999)`, `conditions(4198)` and `conditions(1188)` must report
  `no such struct_id`, `no condition row recorded` and `ok`. This block's copy collapsed the first
  two into the same zero counts until the id was resolved first, which is a statement about a drug
  that is not there.
- `/act_table_full/struct_id/22` and `/act_table_full/struct_id/999999999` both answer 404 with
  the same detail, while `/structures/id/22` answers 200 and `/structures/id/999999999` answers
  404. That asymmetry is the whole reason `mechanism()` and `conditions()` resolve the id first.
- Every row of every approval CSV has a bare decimal struct id in its first column. If a header
  ever appears, the assertion fires rather than the count quietly dropping by one; if an HTML
  page arrives at 200 with a plausible content type, no row passes.
- **The three agency lists and the published three-way intersection agree.** That is the only
  check that sees an approval CSV cut at a row boundary and served with a matching
  `Content-Length`, which is the failure that turns an FDA-approved drug into `FDA no`. It fails
  both ways and both are measured in *Where it is approved*: it misses a cut of the last 19 FDA
  rows, and it refuses a complete export that is genuinely smaller or a set of four complete files
  from two different revisions. A failure here means the four files do not belong to one release.
- **No condition name appears in the output at all**, and no row returned by `get()` carries
  `concept_name` or `snomed_full_name` as a key — the narrowing is in the door, so there is
  nothing for a later edit to forget to stop printing. What is left where each name was is a
  `has_*` boolean.
- `check()` — this block's copy of `dc_check` — refuses a cross-host arrival, an `http`
  downgrade, a 206, HTML at 200, `text/html` that merely names `text/csv` in a parameter, a body
  short of its declared length, a body under a floor, an arrival whose port has moved inside an
  IPv6 host — `https://[2001:db8::1]:8443/` to `https://[2001:db8::1:8443]/`, two places that one
  joined `host:port` string made the same — and an arrival whose port will not parse at all. It
  accepts a same-host redirect, the same host spelt with capitals and an explicit `:443`, the same
  IPv6 host with and without its default port, a `charset` parameter, an exact length, and
  `text/csv`, `application/octet-stream` and `Application/Octet-Stream` at a floor they clear.
  Seventeen cases run before the first request, and one of them asserts the **text** of a refusal:
  a relocation to `sftp://user:SECRET@other.invalid:bad/private?condition=hidden` must be reported
  as `sftp://other.invalid:?`, carrying neither the credential, the path nor the query.
  `withhold` is checked there too, including that an **absent** optional column leaves no flag,
  which is not the same as a null one.
- **`cut_inside_quotes` is fired both ways, before any request.** Three files cut inside a quoted
  field are refused — and the same three are asserted to parse as clean two-column records, which
  is why the check exists — while six valid RFC 4180 shapes pass: a quoted id, an embedded CRLF
  inside a quoted name, a last record with no trailing line break, a literal `"` inside an
  unquoted field, a doubled `""` inside a quoted one, and blank lines between records.
- **An uncoded row is counted, not dropped.** Flucytosine must report 5 indication rows of which 5
  are uncoded; if a later build codes them, the assertion fires and this page's claim needs
  restating — that is the point of asserting it. There is no `coded + uncoded == len(rows)`
  assertion any more: the loop increments exactly one of the two per row and raises on anything
  else, so it was true by construction and could not fail. What catches a bad row is the branch
  that refuses a code which is neither `None` nor an exact `int`.
- **A 17-digit code arrives exact.** `10692761000119107` must come back as that `int`, not as
  `10692761000119108`. A reader that holds JSON numbers as doubles fails here, which is the
  intended outcome.
- A body shorter than its declared `Content-Length`, or cut off mid-read, raises rather than
  returning the rows that did arrive.

Observed on 2026-12-21, against dbversion 56 built 2026-09-02 — a mismatch is drift to check,
not a bug:

```
guard check: the five response guards fire on bad input and pass the good cases; a credential-bearing arrival is reported by origin alone; a CSV cut inside a quoted field is refused and six valid RFC 4180 shapes are not
dbversion 56 built 2026-09-02
FDA list: 2331 struct ids; EMA 456, PMDA 435, all three 168 and the four files agree
query            sid   name                   sub FDA act moa  conditions (ind / of those uncoded)  state
penicillin       2082  benzylpenicillin       5   yes 4   1    rows=94  ind=82  ind_uncoded=19  atc=J01CE01,S01AA14  [curated mechanism]
     INHIBITOR  Bacterial penicillin-binding protein   P02918|P02919|P08506|P0AD65|P0AD68|P0AEB2|P24228  [Escherichia coli (strain K12]  via CHEMBL
sodium chloride  4198  sodium chloride        1   yes 0   0    rows=0   ind=0   ind_uncoded=0   atc=A12CA01,B05CB01,B05XA03,S01XA03 [no drug-target row recorded]
efinaconazole    4874  efinaconazole          1   yes 1   1    rows=3   ind=3   ind_uncoded=0   atc=D01AC19          [curated mechanism]
     INHIBITOR  Lanosterol 14-alpha demethylase        F2SHH3  [Trichophyton rubrum (strain ]  via CHEMBL
flucytosine      1188  flucytosine            1   yes 4   1    rows=17  ind=5   ind_uncoded=5   atc=D01AE21,J02AX01  [curated mechanism]
     INHIBITOR  Thymidylate synthase                   P0CS13  [Cryptococcus neoformans var.]  via CHEMBL
uncoded check: flucytosine has 5 indication rows and 5 carry no SNOMED code -- dropping them would print 0
state check: an unknown struct id, a drug with no condition row and a drug with 17 of them are three different answers
code check: 4 rows carry 10692761000119107 exactly (17 digits); a double would say 10692761000119108
narrowing check: no row carries concept_name or snomed_full_name; has_concept_name / has_snomed_full_name carry the presence instead
absence check: /act_table_full 404 is identical for an empty drug and a missing one; /structures/id tells them apart
limit check: an unparameterised /act_table_full still returns exactly 10 rows
```

Four lines, five things worth looking at. Benzylpenicillin's mechanism row carries **seven
pipe-delimited accessions** in one string — the multi-accession case from *Reading a row*, and a
join against UniProt on that raw value matches nothing. Sodium chloride is FDA-approved with
zero drug–target rows and zero condition rows, both reported as facts rather than failures, and
it still has four ATC codes. None of the three mechanism targets is human — `Escherichia
coli` for benzylpenicillin, *Trichophyton rubrum* for efinaconazole, *Cryptococcus neoformans*
for flucytosine — which is the species point from *Limits* arriving in the first example a reader
runs. **`ind_uncoded=19` on benzylpenicillin and `ind_uncoded=5` on flucytosine are the whole
argument for this page's shape**: 19 of 82 and 5 of 5 conditions that a code-only answer still
reports, and that a name-only answer would have reported with SNOMED's words.

What the output does **not** contain is any condition name. The codes are the answer; *Resolving
a code to a name* says where to take them.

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
- **Conditions come back as codes, and 9.2% of the rows have no SNOMED code.** 3,913 of 42,515,
  including 2,521 of 12,231 indication rows over 1,021 drugs, and 86 drugs whose indication rows
  are uncoded without exception. Those rows are real conditions; say "uncoded" rather than
  dropping them, and never report their count as zero indications.
- **Resolving a code to a name is the reader's to do, and may not be theirs to do.** SNOMED CT
  affiliate status decides it, country by country. A write-up that quotes condition names should
  say where it got them and under what licence.
- **Targets are not all human.** 16,926 of 22,364 rows are *Homo sapiens*; the rest span 276
  other organisms, led by rat (2,159), mouse (643) and cow (315). An unfiltered target list
  mixes species.
- **The build moves.** `dbversion` was 56 on 2026-12-21, built 2026-09-02; the download tree's
  `2027/` files are dated 2026-09-27 and 2026-10-22. Record the version with the result.

## Sources

- DrugCentral — <https://drugcentral.org/>
- Licence — <https://drugcentral.org/privacy>, link target
  <https://creativecommons.org/licenses/by-sa/4.0/legalcode>
- REST API and its OpenAPI document — <https://api.drugcentral.org/docs>,
  <https://api.drugcentral.org/openapi.json>
- Downloads — <https://drugcentral.org/download>,
  <https://unmtid-dbs.net/download/DrugCentral/2027/>
- SNOMED CT, for resolving a `snomed_conceptid` and for the affiliate question —
  <https://www.snomed.org/get-snomed>, <https://browser.ihtsdotools.org/>
- UMLS Metathesaurus Browser, for a `umls_cui` — <https://uts.nlm.nih.gov/uts/>
- OHDSI Athena, for an OMOP `concept_id` — <https://athena.ohdsi.org/>
- ATC/DDD Index, for an `atc_code`'s level names — <https://atcddd.fhi.no/atc_ddd_index/>
- DrugCentral 2027 — PMID:43107689
- DrugCentral 2023 — PMID:36484092
- DrugCentral 2021 — PMID:33151287
- DrugCentral — PMID:27789690
