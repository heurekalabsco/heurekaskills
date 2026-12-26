---
name: uk-biobank
description: Search UK Biobank's openly published field catalogue — 11,821 variables in 410 categories with participant counts, units, the instanced/arrayed shape that decides how many columns a field becomes, and the 172 retired fields the website hides but the download still carries — and report what an access application requires, applications paused as of December 2026. Never fetches participant data.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.2.0
tags: [uk-biobank, cohort, epidemiology, controlled-access, public-data]
covers: [uk biobank, biobank, cohort, nmr metabolomics, plasma proteomics, olink, ukb-ppp, gwas, imaging, brain mri, cardiac mri, abdominal mri, liver fat, dxa, accelerometer, spirometry, blood biochemistry, whole exome sequencing, whole genome sequencing, polygenic risk score, icd10, hospital inpatient records, cancer registry, death registry, type 2 diabetes, dementia, coronary artery disease, breast cancer, aging, data dictionary]
papers: [PMID:25826379, PMID:30305743, PMID:32457287, PMID:34662886, PMID:36737450, PMID:37794186, PMID:38057571]
access: [open, controlled]
datasets: ['https://biobank.ndph.ox.ac.uk/showcase/scdown.cgi?fmt=txt&id=1']
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-19
  against: Showcase schema 1 max version 2025-09-20, 11,821 fields, 4,164,390 bytes, sha256 2d7b5f39…10210cc6, byte-identical on the primary, the crystal mirror and the /ukb path / schema 3 410 rows cp1252, schema 9 12 rows, schema 2 858, schema 13 362, coding 143 2,923 / verification run spans 2026-12-18 and 2026-12-19 and the catalogue did not change between them; dates in the body say which day each measurement was taken / all 7 fenced blocks re-run end to end against the live Showcase 2026-12-19, every recorded output byte-identical, Try it writes nothing / slot counts reported as DECLARED throughout, including inside shape — all five category-1839 fields declare Defined (4) and populate three instances, 30904 and 30069 are marked restricted, and no open source says an unpopulated declared slot is emitted, so the delivered width is unpublished and 15 and 20 are both candidates / categories 2000 and 2002-2005 against label.cgi — only 2000 lists nothing, the others list 11/22/8/10 / Olink headcount cross-checked against the UKB-PPP QC companion doc, 54,054 individuals / label.cgi listing == live ids on all 22 categories holding a retired field, field.cgi scrape a superset on all 22 / MUTATION COVERAGE — 39 of 39 assertions in Try it fire under at least one mutation and hold under 11 benign changes; 36 of 36 SystemExit guards in the other four blocks fire under an injected body; two redundant assertions were deleted across rounds, each still enforced by a stronger one that remains / truncation measured both ways — a cut connection raises IncompleteRead, chunked or not, but a properly terminated short answer does not, and this host sends no Content-Length, so each loader carries a row-count floor counted on rows that carry an id — whitespace-only lines parse as rows and cleared an earlier floor, so every loader now rejects a row whose key column is not an id — and the page states what the floor and the manifest digests cannot establish / access and fees pages answer HTTP 403 to automated clients and were read via the Internet Archive — apply-for-access snapshot 2026-11-19 page stamp 18 November 2026, fees snapshot 2026-12-09 page stamp 26 November 2026 with all ten money figures verbatim and the covers column a paraphrase; AMS read live 2026-12-18, still closed / Python 3.13.18 standard library only / curl 8.5.0
  executed: 7
  unverified: 0
---
# UK Biobank field catalogue

UK Biobank followed ~500,000 UK adults recruited 2006–2010, and has kept adding to
them: biochemistry, NMR metabolomics, Olink proteomics, exomes, genomes, imaging,
accelerometry, and linked hospital, cancer and death records.

**The whole data dictionary is an open download. No account, no application.** That
answers the question researchers actually ask *before* applying — *is what I need even
in there, and on how many people?* — in seconds rather than an afternoon of clicking a
web interface.

**This skill never touches participant data, and cannot get you any.** It reads the
catalogue: field names, units, categories, participant counts, dates, and the structural
metadata that says how a field is shaped. Individual-level values are controlled and
require an approved application, a signed material transfer agreement, and a fee — see
*Requesting access*, which describes that route and does not promise it.

## Read this before you plan a study

Two facts settle most triage questions, and both cut the opposite way from the usual
controlled-access resource:

- **Consent is broad, not disease-specific.** The Access Procedures state the resource
  is available to all bona fide researchers "for all types of health-related research
  that is in the public interest", with no preferential or exclusive access. There is no
  per-study consent restriction to check the way there is on a disease-specific cohort.
  What binds instead is *health-related* and *public interest*.
- **You do not need your own ethics approval for a data application.** UK Biobank is
  registered as a Research Tissue Bank and its clearance covers data and sample
  applications; the Access Procedures say separate REC or other ethical clearance "is not
  required nor needed". Re-contact applications are the exception and do need their own.

So the binding constraint here is usually not consent. It is whether the measurement
exists at a useful sample size — which is exactly what the catalogue answers for free.

## Downloading the catalogue

One CGI endpoint serves every schema table as TSV. Schema 1 is the field catalogue.

```bash
set -eu

# Two failure modes, and plain `curl -sS` reports neither. A 404/429/500/503 body gets
# saved as if it were the catalogue, and `wc -c`/`shasum` then describe the error page —
# with the two mirrors agreeing, because they failed the same way. And this host answers
# HTTP 200 with an HTML error page, so --fail alone is not enough: check the first line.
# Download to a temporary name and move into place only on success, so a failed refresh
# cannot throw away the copy you already had. Deleting the destination on failure was its
# own bug: a 503 took the good primary.tsv with it. An interrupted run leaves a `.part`
# behind; the next run overwrites it, so it is litter rather than a hazard.
# --max-time: the crystal mirror served this 4.1 MB file in 47s on 2026-12-18, so give it
# room, but do not let a hung mirror hang the script forever.
fetch() {                                     # $1 = url, $2 = destination
  tmp="$2.part"
  if ! curl -sS --fail --max-time 300 "$1" -o "$tmp"; then
    echo "FAIL: HTTP error fetching $1 — $2 left as it was" >&2
    rm -f "$tmp"; return 1
  fi
  if ! head -1 "$tmp" | grep -q '^field_id'; then
    echo "FAIL: $1 answered 200 but the first line is not the schema 1 header:" >&2
    head -c 120 "$tmp" >&2; echo >&2
    rm -f "$tmp"; return 1
  fi
  # A header-only or part-way body has the right first line and the right shape. Only a
  # size expectation catches that, and this host sends no Content-Length to compare with.
  # 11,821 data rows on 2026-12-18; the floor sits well under any count seen here.
  # Count lines that START WITH A FIELD ID, not all lines: `grep -c ''` counts blank ones
  # too, so a short body padded with newlines cleared a line-count floor and reached `mv`.
  # This also matches what the Python loaders see, since csv skips blank rows.
  # `|| true`: grep -c prints 0 and EXITS 1 when nothing matches, which under `set -e`
  # killed the script at the assignment — a zero-row body failed silently, with no
  # diagnostic and no .part cleanup. Trading a diagnosed failure for a silent one is the
  # one direction this block must never move in.
  rows=$(grep -c '^[0-9]' "$tmp" || true)
  if [ "$rows" -lt 10000 ]; then
    echo "FAIL: $1 returned $rows data rows, under the 10000 floor — a short answer" >&2
    rm -f "$tmp"; return 1
  fi
  mv "$tmp" "$2"
}

fetch "https://biobank.ndph.ox.ac.uk/showcase/scdown.cgi?fmt=txt&id=1" primary.tsv
fetch "https://biobank.ctsu.ox.ac.uk/crystal/scdown.cgi?fmt=txt&id=1" mirror.tsv
wc -c primary.tsv mirror.tsv
shasum -a 256 primary.tsv mirror.tsv
cut -f1,2,13,24 primary.tsv | head -3
```

Printed 2026-12-19:

```
 4164390 primary.tsv
 4164390 mirror.tsv
 8328780 total
2d7b5f394457002a5a41e278074d64c3b56811f4c50fd916599145aa10210cc6  primary.tsv
2d7b5f394457002a5a41e278074d64c3b56811f4c50fd916599145aa10210cc6  mirror.tsv
field_id	title	units	num_participants
3	Verbal interview duration	seconds	501109
4	Biometrics duration	seconds	497769
```

Same bytes, same digest, so the `crystal` mirror is a drop-in fallback when the primary
is down — a slow one: it served those 4.1 MB in 47 seconds on 2026-12-18 against a few
seconds for the primary, which is why the block allows a generous `--max-time`. A third path, `biobank.ndph.ox.ac.uk/ukb/scdown.cgi`, served the same file.

**`scdown.cgi` answers HTTP 200 with an HTML error page** when it does not recognise the
table id — `Content-Type: text/html`, body "Sorry, internal error prevents download of
schema". Fed to a TSV parser that trusts the status code, it yields ~40 rows whose sole
column is named `<!DOCTYPE HTML>`, with no exception raised. `codown.cgi` behaves the same
way. So the status code is necessary and not sufficient, in both directions:

- Without `--fail` (or an equivalent), `curl` writes a 404/429/500/503 body to the output
  file and exits 0. `wc -c` and `shasum` then describe the error page, and the two mirrors
  **agree with each other**, because they failed the same way — which is exactly the
  comparison above that is supposed to prove the mirror is sound.
- With `--fail` and nothing else, the HTML-at-200 case still gets through.

Every block below does both: fail on the status, then check that the body starts with the
header the table is supposed to have. A failed download must never look like empty data.

**And a third thing, which is the one worth understanding, because the first two do not
cover it.** A server can answer 200 with a *well-formed prefix* of the table: right header,
complete rows, trailing newline, a key column, nothing starting with `<`. Nothing in the body
tells that apart from the whole table, and the consequence is not an error message — it is a
`triage` query that quietly returns fewer hits, or a `resolve` that reports a field which
exists as absent. Measured on 2026-12-18:

- A **cut connection** does raise. `urlopen` fails with `http.client.IncompleteRead` whether
  the response is chunked or carries a `Content-Length`, so a download that dies mid-transfer
  never reaches the parsing code at all.
- A **short answer that the server terminates properly** does not raise, and cannot be
  detected from the body. This host sends `Transfer-Encoding: chunked` and **no
  `Content-Length`**, so there is no promised byte count to compare against.

So every loader below also carries a **row-count floor**, which is the only check here that
comes from outside the body. Be clear about what it buys, because it is less than it looks:

- It catches a short answer that drops a useful fraction of the table, and nothing else. A
  short answer that clears the floor is not detectable *from the count*. What does catch one
  is checking a fact you expect the table to contain: a 10,000-row prefix of schema 1 clears
  the floor exactly and then fails `## Try it` on the orphan category, because the embargoed
  field ids live near the end of the file. That is the argument for asserting specific
  contents rather than a size alone.
- **It cannot tell a truncation from a real shrinkage.** A table that legitimately fell below
  the floor would be reported as a short answer. That is the trade — the catalogue has only
  grown in this skill's records, so a floor well under the current count costs nothing — but
  the diagnosis is a guess about cause, not a measurement of it.
- Counting is on rows that begin with an id, not on lines. `grep -c ''` counts blank lines
  too, and a short body padded with newlines cleared a line-count floor in an earlier version
  of the two shell blocks below.

The manifest in *Get the files* records a SHA-256 per source file, which is the right tool
for comparing one run against another — but it is not a completeness check either. It covers
**schemas 1, 3 and 9 only**: nothing in this page checksums coding 143. And a digest
mismatch says the bytes differ, not why: UK Biobank rebuilds the catalogue continuously, so a
mismatch is the expected result of a normal rebuild and cannot by itself be read as a
truncation. What makes a digest useful is comparing it against a copy whose row count you
also kept.

The tables worth knowing, all at `scdown.cgi?fmt=txt&id=<n>`:

| id | table | rows on 2026-12-18 | why you want it |
|---|---|---|---|
| 1 | data field properties | 11,821 | the catalogue itself |
| 3 | categories | 410 | `main_category` is an integer — this names it |
| 9 | instancing dictionaries | 12 | what an instance index *means* for a field |
| 2 | encoding dictionaries | 858 | which coding a categorical field uses |
| 13 | category browse tree | 362 | parent/child, for walking a category subtree |

Individual codings come from a different script, `codown.cgi?id=<encoding_id>`, and the
full index of schema tables is listed at `showcase/schema.cgi`.

## The 29 columns, and the code tables

Schema 1's header is:

```
field_id title availability stability private value_type base_type item_type strata
instanced arrayed sexed units main_category encoding_id instance_id instance_min
instance_max array_min array_max notes debut version num_participants item_count
showcase_order cost_do cost_on cost_sc
```

Almost everything interesting is an integer code. The mappings **are** published, but
only as prose on `https://biobank.ndph.ox.ac.uk/showcase/schema.cgi?id=1` — there is no
machine-readable download of them, so hardcode the table and re-read that page when a
code you have never seen appears:

| column | codes |
|---|---|
| `availability` | 0 full · 1 view-only · 4 retired |
| `stability` | 0 complete · 1 updateable · 2 accruing · 3 variable |
| `private` | 0 public · 1 restricted |
| `value_type` | 11 integer · 21 categorical single · 22 categorical multiple · 31 continuous · 41 text · 51 date · 61 time · 101 compound · 201 blob |
| `base_type` | 0 see value type · 11 integer · 31 real · 41 string · 51 date |
| `item_type` | 0 data · 10 sample · 20 bulk · 30 record |
| `strata` | 0 primary · 2 auxiliary · 3 derived |
| `instanced` | 0 no · 1 defined · 2 variable |
| `arrayed` | 0 no · 1 yes |
| `sexed` | 0 unisex · 1 male · 2 female |

Three of those need more than a lookup:

**`value_type` is the shape of one value.** On the 2026-12-18 snapshot: 4,951 continuous,
3,698 categorical-single, 1,345 date, 1,008 integer, 533 text, 171 categorical-multiple,
85 time, 30 compound. No `201 blob` field existed, though the code is documented.

**`base_type` is only meaningful for categorical fields**, which the data proves rather
than the documentation. Cross-tabulating the two columns, `base_type` is `0` for every
one of the 7,952 non-categorical fields, and non-zero for exactly the 3,869 categorical
ones — 3,818 coded as integers and 51 as strings (single choice splits 3,664 integer /
34 string, multiple choice 154 / 17). So for a categorical field, `base_type` tells you
whether the codes behind the labels are integers or strings, which is what you need to
join against the coding in schema 2. For anything else it carries no information.

**`item_type` tells you what one slot of the field actually holds**, and this is the one
that quietly breaks analysis plans. The counts on this snapshot: `0 data` 11,271 fields,
`20 bulk` 424, `30 record` 112, `10 sample` 14. What each means is set out under
*What a column is* below; the short version is that `20 bulk` is a file you fetch with a
separate client and `30 record` unlocks a Data Portal table whose rows never enter the
main dataset — so sizing 550 of these fields as ordinary measured columns misstates both
the width of your dataset and the volume you have to move.

The last three columns are fee tiers, and only one of them is populated. `cost_do` is
`0` for all 11,821 fields. `cost_on` — the tier for analysis on the Research Analysis
Platform — is `1` for 11,266 fields, `2` for 413, `3` for 141, and `0` for exactly one,
field `33` Date of birth. The showcase page renders those as `o1`/`o2`/`o3` and the lone
zero as `oX`, so treat `0` as *no tier stated*, not as tier zero — mapping it to an
integer tier is how a one-field hole becomes a wrong fee. The rest tracks the published
three-tier fee structure: the 141 tier-3 fields are exome and whole-genome sequencing and
their QC metrics, and tier 2 is dominated by imaging-derived measures, polygenic risk
scores and cardiac monitoring. So the open catalogue tells you which fee tier your
shortlist sits in before you ask.
`cost_sc` renders as `s<N>` (and as `sX` when it is `0`), and **its definition is not
published in the schema documentation** — that page still documents a single `tier`
column where the file now has three. Do not infer a meaning for `cost_sc`; report the
raw value.

## Searching and grouping — the triage layer

Match on title *and* category name, group by category, lead with the participant count,
and **carry `availability`**. Grouping matters because a title search alone scatters
related fields, and the category is often where the useful name lives. Carrying
availability matters for the reason in the next section: the download contains 172
retired fields that the Showcase website does not show you.

One thing a threshold must not do is apply itself to the `-1` sentinel. `-1` means the
count is *not published*, so comparing it against `min_n` reads "not published" as "nobody"
and deletes the field. That is 270 fields, and four categories — `185` DRAGEN WGS, `172`
Alternative exome processing, `180` Whole genome sequences and `113` Local environment —
are nothing but sentinels, so a sequencing query answered from a filtered list comes back
empty. Keep them and label them `pending`; exclude them from the range, not from the hits.

```python
import csv, io, re, urllib.request
from collections import defaultdict

SHOWCASE = "https://biobank.ndph.ox.ac.uk/showcase"

# A well-formed PREFIX of a table passes every check above — right header, complete rows,
# trailing newline — and nothing in the body tells it apart from the whole table. Two
# things bound that, and a floor on the row count is the only one this code can apply.
# Measured 2026-12-18: schema 1 has 11,821 rows, schema 3 410, schema 9 12.
FLOOR = {"1": 10_000, "3": 300, "9": 10}

def load(sid, encoding, key):
    """`key` is a column the table must have. Checking it is the point: a 200 response
    whose body is empty, HTML or truncated parses to zero rows, and zero rows reaching
    the caller reads as 'the catalogue has nothing', which is a different claim entirely."""
    raw = urllib.request.urlopen(f"{SHOWCASE}/scdown.cgi?fmt=txt&id={sid}", timeout=300).read()
    if not raw.strip():
        raise SystemExit(f"schema {sid}: empty body with HTTP 200 — a failed download")
    # scdown.cgi answers HTTP 200 with an HTML error page for an unknown table id.
    if raw.lstrip()[:1] == b"<":
        raise SystemExit(f"schema {sid}: HTML body with HTTP 200 — check the table id")
    # scdown.cgi output ends in a newline. A body that does not was cut short, and a cut
    # inside the last column leaves every row looking complete.
    if not raw.endswith(b"\n"):
        raise SystemExit(f"schema {sid}: no trailing newline — the download was truncated")
    rows = list(csv.DictReader(io.StringIO(raw.decode(encoding)),
                               delimiter="\t", quoting=csv.QUOTE_NONE))
    if not rows:
        raise SystemExit(f"schema {sid}: header row only — a truncated download")
    if key not in rows[0]:
        raise SystemExit(f"schema {sid}: no {key!r} column; got {list(rows[0])[:4]}")
    if any(v is None for v in rows[-1].values()):
        raise SystemExit(f"schema {sid}: last row is short of columns — truncated download")
    # Every row must carry an id. csv keeps a whitespace-only line as a row whose key is
    # blank, so such a body cleared a row-count floor while answering nothing — the same
    # failure the floor exists to stop, through padding the floor cannot see. Every key
    # column in schemas 1, 3 and 9 is all-digits on the live files.
    blank = next((r for r in rows if not (r[key] or "").strip().isdigit()), None)
    if blank is not None:
        raise SystemExit(f"schema {sid}: a row's {key} is {blank[key]!r}, not an id — "
                         "the body is padded or malformed, not a smaller table")
    if len(rows) < FLOOR.get(str(sid), 1):
        raise SystemExit(f"schema {sid}: {len(rows):,} rows, under the {FLOOR[str(sid)]:,} "
                         "floor — too short to be this table; see the floor note above")
    return rows

fields = load(1, "utf-8", "field_id")       # data-field properties
cats   = load(3, "cp1252", "category_id")   # category id -> title
cat_name = {c["category_id"]: c["title"] for c in cats}
MARK = {"4": " RETIRED", "1": " view-only"}   # availability; "0" is full

def triage(query, min_n=0):
    """Fields whose title or category matches `query`, grouped by category, reporting the
    participant count that decides whether the study is powered — and whether the field is
    still live. Retired fields stay in the download but vanish from the Showcase website."""
    pat = re.compile(query, re.I)
    groups = defaultdict(list)
    for f in fields:
        cname = cat_name.get(f["main_category"], f"[{f['main_category']} unknown]")
        if pat.search(f["title"]) or pat.search(cname):
            n = int(f["num_participants"])
            # n < 0 is the "not published" sentinel. A threshold is a statement about
            # counts, and there is no count here to compare, so it must not filter on it.
            if n < 0 or n >= min_n:
                groups[(f["main_category"], cname)].append(
                    (f["field_id"], f["title"], n, f["availability"]))
    def counted(hits):
        return [h[2] for h in hits if h[2] >= 0]
    print(f"query {query!r}  min_n={min_n}")
    for (cid, cname), hits in sorted(groups.items(),
                                     key=lambda kv: -max(counted(kv[1]), default=-1)):
        ns = counted(hits)
        pending = len(hits) - len(ns)
        dead = sum(1 for h in hits if h[3] == "4")
        span = f"n {min(ns):,}-{max(ns):,}" if ns else "n unpublished"
        print(f"  cat {cid:>6}  {cname[:38]:38} {len(hits):>4} fields  {span}"
              + (f"  [{pending} pending]" if pending else "")
              + (f"  [{dead} retired]" if dead else ""))
        for fid, title, n, avail in sorted(hits, key=lambda h: -h[2])[:3]:
            shown = f"{n:,}" if n >= 0 else "pending"
            print(f"            {fid:>8}  {title[:44]:44} n={shown}{MARK.get(avail, '')}")

triage(r"\bliver\b", min_n=10000)
print()
triage(r"liver iron|townsend")
```

Printed 2026-12-19:

```
query '\\bliver\\b'  min_n=10000
  cat   1039  Food (and other) preferences              1 fields  n 181,941-181,941
               20686  Liking for liver                             n=181,941
  cat    126  Liver MRI                                 7 fields  n 10,094-94,790
               20204  Liver Imaging - T1 ShMoLLI - DICOM           n=94,790
               20254  Liver imaging - IDEAL protocol - DICOM       n=86,699
               40063  Acquisition protocol                         n=41,641
  cat    149  Abdominal composition                     1 fields  n 47,036-47,036
               24352  FR liver PDFF mean                           n=47,036
  cat    158  Abdominal organ composition               5 fields  n 10,069-38,967
               21080  Liver volume                                 n=38,967
               21088  Liver PDFF (fat fraction)                    n=30,736
               21089  Liver iron                                   n=30,736
  cat   2411  Digestive system disorders                2 fields  n 17,707-17,707
              131670  Date K76 first reported (other diseases of l n=17,707
              131671  Source of report of K76 (other diseases of l n=17,707
  cat   1000  [1000 unknown]                            6 fields  n 15,112-15,116  [4 pending]
             1020254  EMBARGOED UNLINKED : Liver imaging - IDEAL p n=15,116
             1020204  EMBARGOED UNLINKED : Liver Imaging - T1 ShMo n=15,112
             1020203  EMBARGOED UNLINKED : Liver imaging - gradien n=pending

query 'liver iron|townsend'  min_n=0
  cat 100094  Baseline characteristics                  2 fields  n 501,315-501,315  [1 retired]
                 189  Townsend deprivation index at recruitment    n=501,315 RETIRED
               22189  Townsend deprivation index at recruitment    n=501,315
  cat    126  Liver MRI                                 4 fields  n 1,110-40,354  [2 retired]
               40060  Liver iron (Fe)                              n=40,354
               40062  Liver iron corrected T1 (ct1)                n=34,291
               22417  Liver iron corrected T1 (ct1)                n=2,812 RETIRED
  cat    158  Abdominal organ composition               2 fields  n 10,069-30,736
               21089  Liver iron                                   n=30,736
               21093  Liver iron (Fe) - gradient echo              n=10,069
```

The first output is the whole point of the skill, and it also shows why you cannot rank by
`num_participants` alone: the largest hit is a food-preference questionnaire item. The
real answer — quantitative liver fat on ~30,700 people, liver volume on ~39,000, raw
imaging on ~95,000 — is three lines down. Read the titles.

The `[1000 unknown]` group is the orphan-category trap arriving unannounced: a
`main_category` that schema 3 does not define, so an inner join would have deleted all six
rows silently. Four of the six are the second trap in the same group — `[4 pending]`, the
`-1` sentinel — and a `min_n` applied to them would have deleted those four a second way,
at a threshold chosen to exclude small studies rather than unpublished ones. All 126 fields
in the group are bulk items marked `private = 1`, so their presence in a hit list is not
the same as their being available. They split exactly in half — **63 titled
`EMBARGOED UNLINKED :` and 63 `EMBARGOED LINKED :`** — and that word is
the whole question for an imaging file, because it says whether the file can be joined to
a participant at all. Do not read the prefix off one of them and generalise.

## Retired fields are in the download and not on the website

This is the trap that survives a careless search, because nothing in the field's own
numbers looks wrong. `availability = 4` marks 172 fields as **retired**. They are still in
schema 1, with full titles, full participant counts and a live `field.cgi` page that says
"Field is currently retired" — but **the Showcase's category pages do not list them at
all**. So a shortlist built from the download does not match the website, and the
difference is silent.

The second `triage` output above is the counter-example. `189` and `22189` are both titled
`Townsend deprivation index at recruitment`, both report n=501,315, and `189` is retired.
Nothing but `availability` separates them. Eleven retired fields carry the exact title of a
live replacement, and three of those differ by an order of magnitude in n:

| retired | n | current | n | title |
|---|---|---|---|---|
| `22400` | 1,110 | `40060` | 40,354 | Liver iron (Fe) |
| `22402` | 4,609 | `40061` | 40,746 | Proton density fat fraction (PDFF) |
| `22417` | 2,812 | `40062` | 34,291 | Liver iron corrected T1 (ct1) |
| `189` | 501,315 | `22189` | 501,315 | Townsend deprivation index at recruitment |

Whole categories can be dead. Category `2000` "Hospital inpatient" holds 36 fields in
schema 1, with `num_participants` up to 413,163 — and **all 36 are retired, so its
Showcase page lists none of them**. A query on `hospital inpatient|episodes containing`
returns 86 fields of which 86 are retired.

Categories `2002`–`2005` are only *partly* the same story, and the difference matters. Their
summary-diagnosis, summary-maternity, summary-psychiatric and summary-operation fields were
superseded by the first-occurrence and record-level tables, which is why that query sweeps up
50 more retired ids. But each of those four categories still lists live fields on the
Showcase: 11, 22, 8 and 10 of them on 2026-12-18. `2000` is the dead one; the other four are
mixed. See *Get the files* for the per-category table.

The ground truth is one HTTP request away, and it is worth making once for any category
you plan to build on: `label.cgi?id=<category_id>` lists the live fields, so
`fields in schema 1 − retired == fields the page lists`. It holds on all 22 categories that
contain a retired field — **but only if you parse the listing table**
(`<tr class="row_odd|row_even" id="f<id>">`). Scraping every `field.cgi?id=` on the page
picks up cross-references out of the category's own prose and fails on two of the 22:
category `149` reports 29 against a true 28, and `150` reports 7 against 5, because its
description names two retired fields in a sentence about them being retired. Category `126` Liver MRI is the compact case — 11 fields in the
download, 7 on the page, difference exactly the 4 retired ones.

Note how easily this hides. The `\bliver\b` search above uses `min_n=10000`, and all four
retired Liver MRI fields have n below 10,000, so they never appear. A threshold chosen for
a good reason silently suppressed the evidence.

Two more columns are easy to skip for the same kind of reason. `private = 1` (319 fields,
including `33` Date of birth and parents' months of birth) marks fields carrying
disclosure risk, not fields you can simply request. `availability = 1` (54 fields,
including per-chromosome genotype probabilities) is *view-only* — documented on the
showcase, not handed out. Filter on all three before you build a shortlist.

Two habits that make this reliable. Search the **category name** as well as the title,
because UK Biobank names the assay at the category level and the analyte at the field
level. And set `min_n` deliberately: the imaging sub-cohort is tens of thousands, not
half a million, so a `min_n` tuned to the full cohort silently hides every imaging field.

## `instanced` and `arrayed` — the part that trips people

These two columns are why UK Biobank fields are hard to reason about, and they are
independent of each other.

**`instanced`** means the field was captured more than once per participant, indexed by
an *instance*. The index does **not** universally mean "visit":

- `instanced = 0` (4,605 fields) — captured once, almost always at instance `0`. Two
  exceptions carry `instance_min = instance_max = 3`: `41000` and `41001`, the COVID-19
  re-imaging fields. Read the index off `instance_min`, not off the `instanced` flag —
  `field.cgi` calls both of them "Singular" and does not print an index at all.
- `instanced = 1` (7,198 fields) — a *defined* instancing scheme. `instance_id` points
  into schema 9, which says what the instances are. `instance_id = 2` is the common one:
  initial assessment centre plus later repeat visits.
- `instanced = 2` (18 fields) — *variable*. The index has no fixed meaning across
  participants. Field `40000` (Date of death) uses `instance_id 9000001`, "Death registry
  reports": instance 0 and 1 are two registry reports, not two visits. Treating a
  variable instance as a timepoint is a real analysis error, and it is only 18 fields, so
  it is easy to miss.

**`arrayed`** means one participant can have many values *at the same instance* —
a list, not a repeat measure. `arrayed = 1` on 550 fields.

### What a column is

The slot arithmetic is the same for every field and it is published: a field becomes
`instances x array indices` slots, and the main dataset's column headers are, in UK
Biobank's words, "in the format `F-I.A` where `F` is the Data-Field number, `I` is the
instance index and `A` is the array index" (Data Access Guide, *The structure of a main
dataset*). So a field delivered in the main dataset is named `F-I.A` per slot, and
`instance_min`/`instance_max`/`array_min`/`array_max` give the **declared** slot count
exactly. They do not give the delivered column count: no open source says whether a declared
instance that nobody populated is emitted as a column. Treat the product as an upper bound.

What differs by `item_type` is what one slot holds, and that is where a budget goes wrong.
UK Biobank's own glossary defines the four:

| `item_type` | the Showcase's definition | one slot is | where the payload is |
|---|---|---|---|
| `0 data` | "data values, of elementary types or with simple structures" | a measured value | the main dataset, column `F-I.A` |
| `10 sample` | "inventory information corresponding to biological samples held by UK Biobank" | a reference to stored material | nowhere — the material is physical |
| `20 bulk` | "large complex objects, typically binary files ... which cannot be decomposed into smaller chunks" | one file | a separate repository, fetched with `ukbfetch` |
| `30 record` | "inventory information describing the number of (records) held" | a count of records held | a Data Portal table, not the dataset |

Two consequences that the arithmetic alone will not tell you, both from UK Biobank's
published documentation rather than from the catalogue:

- A **bulk** field's slots are *files*, and `ukbfetch` works from a list of
  `eid  <field>_<instance>_<array>` pairs — one line per slot that exists. The dataset does
  get a column, but not the data: "If you have a bulk data field in your application basket,
  there will be a column for it in your main dataset; however only the field ID will be
  present rather than the actual contents of the bulk data." So a bulk field's product is a
  file budget and a transfer budget. The guide does not say whether that presence column is
  one column or one per slot, and the catalogue does not publish it either, so this page
  counts bulk slots as files and leaves the dataset width for bulk fields unstated rather
  than guessing at it — which is also why the summary below reports the two separately.
- A **record** field has values of its own, and they do arrive: field `30900`'s Showcase
  page reports 55,290 items over 53,039 participants, broken out across **three** of its
  four declared instances, with a published distribution — it is the inventory count the
  glossary describes. Whether the fourth, empty, declared instance also becomes a column is
  not stated anywhere open, which is the gap this page keeps naming. What stays
  outside the dataset is the table it unlocks: "Record-level data is tabular data that is
  too complex in structure to fit into a main UKB dataset", reached through the Data Portal.
  Record table `1072` `olink_data`, which `30900` unlocks, is four columns and
  142,000,000+ rows on its own page. **Blanking a record field's column count is therefore
  an undercount**, and so is treating its record table as if the slot product described it.

**And declared is not delivered.** The product is what the catalogue *declares*; it is an
upper bound on what an extract contains, and the gap is not small. Three reasons, all
visible on the live Showcase on 2026-12-18 and all present in one five-field category:

- **Declared instances are not populated instances.** All five fields in category 1839
  declare `Defined (4)`, and all five break out **three** instances on their own pages — 0,
  2 and 3 — because nobody was measured at instance 1. Nothing published says an
  unpopulated declared slot is emitted as a column.
- **Restricted fields are not simply requestable.** `30904` carries `private = 1` and its
  page says "This information is regarded as restricted and will be supplied to researchers
  only when absolutely necessary." Its four slots are in the declared total and may well not
  be in yours. `30069` Cell images is restricted the same way.
- **Retired fields are declared and served to nobody.** All 36 fields of category `2000`
  still declare their slots in schema 1.

So category 1839 is **20 declared slots** — 12 from Data fields, 8 from Records fields, 4 of
them restricted — of which 15 are populated. **The delivered width is not published.** 15 is
a candidate for it, and so is 20; the catalogue establishes the declared count and the
populated count and settles neither question about emission. What can be said is the bound
and the composition: at most 20, 15 populated, 4 restricted. Quote the declared total as
declared, and say which of the three numbers you mean. The evidence that would settle it is
an extract header, or the dataset dictionary issued with an approved application: neither is
open, and this skill does not have one.

Print the unit with the number, never the number alone:

```python
import csv, io, urllib.request

SHOWCASE = "https://biobank.ndph.ox.ac.uk/showcase"

# Row-count floors. Measured 2026-12-18: schema 1 has 11,821 rows, schema 9 has 12.
FLOOR = {"1": 10_000, "9": 10}

def load(sid, encoding, key):
    raw = urllib.request.urlopen(f"{SHOWCASE}/scdown.cgi?fmt=txt&id={sid}", timeout=300).read()
    return check(raw, f"schema {sid}", encoding, key, FLOOR.get(str(sid), 1))

def check(raw, what, encoding, key, floor):
    """HTTP 200 is not a success on this host, and a body that parses to nothing must
    never reach the caller as an empty table — that reads as 'the data is not there'."""
    if not raw.strip():
        raise SystemExit(f"{what}: empty body with HTTP 200 — a failed download, not an empty table")
    if raw.lstrip()[:1] == b"<":            # <!DOCTYPE HTML> or a bare <html> error page
        raise SystemExit(f"{what}: HTML body with HTTP 200 — check the table id")
    if not raw.endswith(b"\n"):            # scdown.cgi output always ends in a newline
        raise SystemExit(f"{what}: no trailing newline — the download was truncated")
    rows = list(csv.DictReader(io.StringIO(raw.decode(encoding)),
                               delimiter="\t", quoting=csv.QUOTE_NONE))
    if not rows:
        raise SystemExit(f"{what}: header row only — a truncated download, not an empty table")
    if key not in rows[0]:
        raise SystemExit(f"{what}: no {key!r} column; got {list(rows[0])[:4]}")
    if any(v is None for v in rows[-1].values()):
        raise SystemExit(f"{what}: last row is short of columns — the download was truncated")
    blank = next((r for r in rows if not (r[key] or "").strip().isdigit()), None)
    if blank is not None:                      # a whitespace-only line parses as a row
        raise SystemExit(f"{what}: a row's {key} is {blank[key]!r}, not an id — padded body")
    if len(rows) < floor:
        raise SystemExit(f"{what}: {len(rows):,} rows, under the {floor:,} floor — too short "
                         "for this table; see the floor note above")
    return rows

fields = {f["field_id"]: f for f in load(1, "utf-8", "field_id")}
inst   = {i["instance_id"]: " ".join(i["descript"].split())
          for i in load(9, "utf-8", "instance_id")}

# item_type decides what a slot IS. The arithmetic is the same for all four.
# DECLARED slots, with the unit named. Not "columns": nothing published says an empty
# declared instance is emitted, so the product is an upper bound on dataset width, never
# the delivered figure. See *What a column is*.
SLOT = {"0":  "declared slots of measured values, at most that many dataset columns",
        "10": "declared references to stored biological samples",
        "20": "declared bulk file slots (the dataset carries a presence column, not files)",
        "30": "declared record-inventory slots (the records are in a Data Portal table)"}

def shape(field_id):
    f = fields[field_id]
    lo, hi = int(f["instance_min"]), int(f["instance_max"])
    alo, ahi = int(f["array_min"]), int(f["array_max"])
    n_inst = (hi - lo + 1) if f["instanced"] != "0" else 1
    n_arr  = (ahi - alo + 1) if f["arrayed"] == "1" else 1
    n, items = int(f["num_participants"]), int(f["item_count"])
    unit = SLOT.get(f["item_type"], f"item_type {f['item_type']} slots")
    print(f"{field_id}  {f['title']}")
    print(f"  instanced={f['instanced']} arrayed={f['arrayed']}"
          f"  -> {n_inst} instance(s) x {n_arr} array slot(s) = {n_inst * n_arr} {unit}")
    print(f"  slot names: {field_id}-{lo}.{alo} ... {field_id}-{hi}.{ahi}")
    if f["instanced"] != "0":
        print(f"  instance {f['instance_id']} means: {inst.get(f['instance_id'], '?')[:96]}")
    # -1 is the sentinel for "not published". 0 is a published count of zero, and the two
    # must not print the same way: one is an absent fact, the other is a fact.
    # Both columns carry -1 on the same rows, so both have to be labelled, not just the
    # one. Printing `item_count -1` beside "count not published" leaks the sentinel as a
    # number from the same function that just named it.
    if n < 0:
        print(f"  participants {n} (-1 sentinel)  item_count "
              f"{items if items >= 0 else str(items) + ' (-1 sentinel)'}  "
              "— neither is published")
    elif n == 0:
        print(f"  participants 0 (published, and really zero)  item_count {items:,}")
    else:
        print(f"  participants {n:,}  item_count {items:,}"
              f"  -> {items / n:.2f} values per participant with data")

for fid in ["23400", "41270", "40000", "30069", "30900", "23651"]:
    shape(fid); print()
```

Printed 2026-12-19:

```
23400  Total Cholesterol
  instanced=1 arrayed=0  -> 2 instance(s) x 1 array slot(s) = 2 declared slots of measured values, at most that many dataset columns
  slot names: 23400-0.0 ... 23400-1.0
  instance 2 means: All participants attended an initial assessment centre. A proportion were invited several years
  participants 488,513  item_count 507,961  -> 1.04 values per participant with data

41270  Diagnoses - ICD10
  instanced=0 arrayed=1  -> 1 instance(s) x 259 array slot(s) = 259 declared slots of measured values, at most that many dataset columns
  slot names: 41270-0.0 ... 41270-0.258
  participants 448,651  item_count 7,276,575  -> 16.22 values per participant with data

40000  Date of death
  instanced=2 arrayed=0  -> 2 instance(s) x 1 array slot(s) = 2 declared slots of measured values, at most that many dataset columns
  slot names: 40000-0.0 ... 40000-1.0
  instance 9000001 means: Death registry reports
  participants 56,961  item_count 57,021  -> 1.00 values per participant with data

30069  Cell images
  instanced=2 arrayed=1  -> 16 instance(s) x 104 array slot(s) = 1664 declared bulk file slots (the dataset carries a presence column, not files)
  slot names: 30069-0.0 ... 30069-15.103
  instance 693 means: Used to group together items related to the same case report.
  participants 1,124  item_count 19,074  -> 16.97 values per participant with data

30900  Number of proteins measured
  instanced=1 arrayed=0  -> 4 instance(s) x 1 array slot(s) = 4 declared record-inventory slots (the records are in a Data Portal table)
  slot names: 30900-0.0 ... 30900-3.0
  instance 2 means: All participants attended an initial assessment centre. A proportion were invited several years
  participants 53,039  item_count 55,290  -> 1.04 values per participant with data

23651  Measurement Quality Flagged
  instanced=1 arrayed=0  -> 1 instance(s) x 1 array slot(s) = 1 declared slots of measured values, at most that many dataset columns
  slot names: 23651-0.0 ... 23651-0.0
  instance 2 means: All participants attended an initial assessment centre. A proportion were invited several years
  participants 0 (published, and really zero)  item_count 0
```

Read those six together and the whole model falls out. `23400` is one measurement
repeated at a second visit for a minority — 488,513 people, 507,961 values, so about
19,400 repeats. `41270` is not visit-indexed at all: a single instance slot holding up to
259 ICD-10 codes per person, 16 on average. `40000` is a *variable* instance, where the
index is a registry report. `30069` declares 1,664 slots against 19,074 populated items over
1,124 participants — and because it is `item_type 20` those slots are **files** to move,
which is the budget that bites. The dataset gets *something* saying the field is available
rather than the images themselves — the guide says "there will be a column for it" without
saying whether that is one column or one per slot, so this page does not put a number on it. `30900` declares 4 slots of *record-inventory count*, which is
data that does arrive, next to a Data Portal table of 142,000,000+ rows that does not —
and three of its four declared instances are populated, which is why the output says
declared and not delivered. `23651` is the reason the zero case is printed separately: its
count is a published zero, which is a fact about the field, not a missing one.

Two arithmetic rules. The slot product is **declared** capacity, so it bounds a budget
rather than stating one. And it is addable **within** an `item_type` and never across:
columns, files and record tables are three budgets, and summing them produces a number that
describes nothing.

`item_count / num_participants` is the cheapest sanity check available: near 1.0 means
one value per person, well above 1 means the field is genuinely multi-valued. Both columns
carry `-1` on the same 270 fields and `0` on the same 12, so the ratio never silently
divides by a fake count. **Neither column can be summed raw**, because those 270 `-1`s
subtract: a total over a category that includes them is smaller than the truth and nothing
says so. Summing `item_count` over the fields that carry a real count is fine and is a
useful size signal — that is what the per-category summary in *Get the files* reports, and
it excludes the sentinel rows to do it. Summing `num_participants` is not fine at any time:
the same person appears in every field they have data for, so the total is not a headcount
of anything.

The independent check on all of this is the field's own showcase page, which declares the
shape in its header table: `Instances` reads `Singular`, `Defined (N)` or `Variable (N)`,
`Array` reads `No` or `Yes (N)`, and `Item Type` reads `Data`, `Sample`, `Bulk` or
`Records`, alongside `Participants` and `Item count`. Fetched 2026-12-18, the five fields
above all agree with this arithmetic: `23400` Data / Defined (2) / Array No, `41270` Data /
Singular / Array Yes (259), `40000` Data / Variable (2) / Array No, `30069` Bulk /
Variable (16) / Array Yes (104), `30900` Records / Defined (4) / Array No — and
`Participants` and `Item count` match schema 1 on all five. An earlier run of this skill
compared nineteen fields the same way, spanning every `value_type`, `array_min = 1`, the
registry-indexed instancing schemes and the retired and embargoed ends of the catalogue,
and found no disagreement either; that wider comparison has not been repeated since.

One nuance the arithmetic cannot see: declared slots are not populated slots. `30900`
declares `Defined (4)`, and its page then breaks out **3** instances — 52,995 at instance 0,
1,172 at instance 2 and 1,123 at instance 3 — because nobody was measured at instance 1.
Four is still the right column budget; three is the right number of timepoints.

## Resolving a field to its showcase page

`field.cgi?id=<field_id>` is the human-readable page. **It answers HTTP 200 for field
ids that do not exist**, so status code is not a validity test — validate against the
catalogue you already downloaded.

```python
import csv, io, re, urllib.request

SHOWCASE = "https://biobank.ndph.ox.ac.uk/showcase"

raw = urllib.request.urlopen(f"{SHOWCASE}/scdown.cgi?fmt=txt&id=1", timeout=300).read()
# Every guard here exists because this lookup answers "is this field real?" — so a bad
# download must never reach it. scdown.cgi answers HTTP 200 with an HTML error page, and a
# TSV parser accepts that without raising; an empty or truncated body parses to no rows at
# all. Either way `known` ends up empty and every field you ask about is reported absent
# from the catalogue, with exit 0. A download failure would read as the field not existing.
if not raw.strip():
    raise SystemExit("schema 1: empty body with HTTP 200 — a failed download")
if raw.lstrip()[:1] == b"<":
    raise SystemExit("schema 1: HTML body with HTTP 200 — check the table id")
if not raw.endswith(b"\n"):              # scdown.cgi output always ends in a newline
    raise SystemExit("schema 1: no trailing newline — the download was truncated")
rows = list(csv.DictReader(io.StringIO(raw.decode("utf-8")), delimiter="\t",
                           quoting=csv.QUOTE_NONE))
if not rows or "field_id" not in rows[0]:
    raise SystemExit(f"schema 1: not the field catalogue; got {list(rows[0])[:4] if rows else 'no rows'}")
if any(v is None for v in rows[-1].values()):
    raise SystemExit("schema 1: last row is short of columns — truncated download")
# A whitespace-only line is not a blank line: csv keeps it as a row whose field_id is
# blank. Such rows counted toward the floor below, and this lookup then exited 0 reporting
# fields that exist as absent — the exact defect the floor was added to stop.
blank = next((r for r in rows if not (r["field_id"] or "").strip().isdigit()), None)
if blank is not None:
    raise SystemExit(f"schema 1: a row's field_id is {blank['field_id']!r}, not an id — "
                     "the body is padded or malformed, not a smaller catalogue")
# The floor matters most here. A server that answers 200 with the header and the first few
# thousand rows passes every check above, and this lookup would then report a field that
# exists as absent — the download failure wearing the answer's clothes. 11,821 rows on
# 2026-12-18; the floor is well under any count this skill has seen.
if len(rows) < 10_000:
    raise SystemExit(f"schema 1: {len(rows):,} rows, under the 10,000 floor — too short "
                     "for this catalogue; see the floor note above")
known = {f["field_id"]: f["title"] for f in rows}

def resolve(field_id):
    """field.cgi answers HTTP 200 for ids that do not exist, so validate locally."""
    field_id = str(field_id)
    if field_id not in known:
        return None, f"field {field_id} not among {len(known):,} catalogue fields"
    return f"{SHOWCASE}/field.cgi?id={field_id}", known[field_id]

for fid in ["23400", "30900", "41270", "99999999"]:
    url, note = resolve(fid)
    print(f"{fid:>9}  {note[:48]:48} {url or ''}")

# This probe is a demonstration, so it has to check that it is still demonstrating
# something. An HTML error page at HTTP 200 contains neither marker, which drops the string
# from the known-bad id — and the transcript then reads as evidence that 99999999 is a real
# field. Guard the body for being a field page at all, then hold it to the recorded answer.
for fid, expect in [("23400", False), ("99999999", True)]:
    body = urllib.request.urlopen(f"{SHOWCASE}/field.cgi?id={fid}", timeout=60).read().decode(
        "utf-8", "replace")
    if "Data-Field" not in body and "Field is not in database" not in body:
        raise SystemExit(f"field.cgi?id={fid}: not a field page — a failed fetch, not an answer")
    # And the page for the field we asked for, read from the title the server echoes.
    # Searching the whole body for "Data-Field <id>" accepted a complete page for a
    # DIFFERENT field once that string appeared anywhere in its prose, and skipping the
    # check on missing-field pages accepted one naming a different id altogether. Both
    # page types carry the requested id in <title>, so that is where to read it.
    titled = re.search(r"<title>[^<]*Data-Field\s+(\d+)\s*</title>", body)
    if titled is None or titled.group(1) != fid:
        raise SystemExit(f"field.cgi?id={fid}: title names "
                         f"{titled.group(1) if titled else 'no field'} — wrong page")
    # And a complete one. A half-delivered page for a real field also lacks the marker, so
    # the probe would report the right answer for the wrong reason.
    if not body.rstrip().endswith("</html>"):
        raise SystemExit(f"field.cgi?id={fid}: page does not end in </html> — truncated")
    present = "Field is not in database" in body
    print(f"  field.cgi?id={fid:<9} HTTP 200  "
          f"'Field is not in database' present: {present}")
    if present != expect:
        raise SystemExit(f"field.cgi?id={fid}: marker {present}, recorded {expect} — this page "
                         "documents that answer, so re-read the resolving section")
```

Printed 2026-12-19:

```
    23400  Total Cholesterol                                https://biobank.ndph.ox.ac.uk/showcase/field.cgi?id=23400
    30900  Number of proteins measured                      https://biobank.ndph.ox.ac.uk/showcase/field.cgi?id=30900
    41270  Diagnoses - ICD10                                https://biobank.ndph.ox.ac.uk/showcase/field.cgi?id=41270
 99999999  field 99999999 not among 11,821 catalogue fields 
  field.cgi?id=23400     HTTP 200  'Field is not in database' present: False
  field.cgi?id=99999999  HTTP 200  'Field is not in database' present: True
```

Nor is the body string a test. `field.cgi?id=99999999` does carry "Field is not in
database", but `field.cgi?id=0` and `field.cgi?id=abc` answer 200 *without* it. The local
membership check is the only reliable one, which is why it comes first.

Categories resolve the same way at `label.cgi?id=<category_id>` — and that page is also
the ground truth for which fields in a category are still live, since it omits retired
ones.

Field and category notes contain the showcase's own cross-reference markup:
`~F30900~` a field, `~C143~` a **coding** (not a category), `~L100116~` a label,
`~R4654~` a resource, `~P1874~` a publication, `~Ehttps://…~` an external link. `C`
meaning coding rather than category is a genuine ambiguity — coding 143 is the Olink
assay list, while *category* 143 is "Cannabis use".

## Traps confirmed on the live file

- **`num_participants` is a sentinel column, not a count.** 270 fields carry `-1` and
  12 carry `0` on the 2026-12-18 snapshot. `-1` means the count is not published — the
  showcase page renders those fields' participant count as the word `pending`, so it is
  not "nobody". `item_count` carries `-1` on exactly the same 270 rows. Summing or
  averaging either raw column silently subtracts.
- **172 fields are retired and the website does not show them.** `availability = 4`.
  They stay in the download with full counts; `label.cgi` omits them. Eleven of them
  carry the exact title of the live field that replaced them. See *Retired fields are in
  the download and not on the website* above — this is the single easiest way to size a
  study on a dead field id.
- **The download endpoints answer HTTP 200 with an HTML error page.** Both
  `scdown.cgi?id=<unknown>` and `codown.cgi?id=<unknown>` return status 200 and
  `Content-Type: text/html`. A TSV parser accepts the HTML without raising and hands back
  rows whose first column is named `<!DOCTYPE HTML>`. Check the leading bytes, not the
  status.
- **The two files disagree on text encoding.** Schema 1 is valid UTF-8. Schema 3
  (categories) is **cp1252** — decoding it as UTF-8 raises `UnicodeDecodeError` on byte
  `0x97` at offset 152,914, an em dash inside a category description. Decode each table
  with the encoding that table actually uses.
- **126 fields reference a category that does not exist.** Every field's
  `main_category` resolves against schema 3 except `1000`, which is absent from the
  category table entirely. All 126 are `item_type 20` bulk items with `private = 1`, and
  they split 63 `EMBARGOED UNLINKED : …` / 63 `EMBARGOED LINKED : …` — the two prefixes
  are field-id twins (`1020204` / `2020204`), so reading one and generalising gets the
  linkage backwards for half of them. An inner join on category drops all 126 without a
  word; use an outer join and label the orphan.
- **`availability = 7` is undocumented.** Three fields carry it (`12652`, `12663`,
  `12704`, all brain-MRI "reason not performed" fields) and the schema page documents
  only 0, 1 and 4. Pass unknown codes through as raw values rather than mapping them to
  a guess.
- **`codown.cgi` output has no trailing newline**, while `scdown.cgi` output does. So
  `wc -l` undercounts a coding file by one row. Use `grep -c ''`, or parse it.
- **Titles and notes contain literal double-quote characters** — 8,756 across schema 1,
  200 of them in titles, spread over 4,083 rows. On this snapshot they are all mid-field,
  so a default CSV parse and `quoting=QUOTE_NONE` give
  byte-identical results (checked with both `csv` and pandas 2.3.2). Pass `QUOTE_NONE`
  anyway; it costs nothing and removes the failure mode entirely.
- **The documented column list is stale.** `schema.cgi?id=1` ends its list with
  `showcase_order | tier`; the file ends with `showcase_order cost_do cost_on cost_sc`.
  Read the header row, never the documentation, to order columns.
- **What the catalogue does not contain**: any participant value, any per-field
  missingness pattern, which participants have data, or the distribution of a variable.
  `num_participants` is a headcount of people with at least one non-missing value across
  all instances — not the analysable n for a specific visit, and not a complete-case
  count for a model with covariates. Treat it as an upper bound.

## Two worked answers

Both of these are aging-project shaped questions, and the catalogue answers them in
opposite ways.

**NMR metabolomics — three categories, 512 fields, ~488,500 people.**

| category | title | fields | max `num_participants` |
|---|---|---|---|
| 220 | NMR metabolomics | 251 | 488,514 |
| 221 | NMR metabolomics QC indicators | 249 | 412,098 |
| 222 | NMR metabolomics processing | 12 | 488,521 |

Category 220 is the biomarker panel itself — field ids 20280–20281 and 23400–23648, all
`value_type 31` continuous, `instanced=1` with instances 0–1 (baseline and repeat), and
units 163 `mmol/l`, 77 `percent`, 4 `ratio`, 3 `nm`, 3 `g/l`, 1 `degree`. Representative
ids: `23400` Total Cholesterol (n=488,513), `23407` Total Triglycerides (488,513),
`23444` Omega-3 Fatty Acids (487,913), `23470` Glucose (487,597), `23478` Creatinine
(479,247), `23480` Glycoprotein Acetyls (488,514).

Note the number. The published NMR biomarker atlas is titled for 118,461 individuals; the
catalogue on 2026-12-18 reports ~488,500 for those same fields, roughly four times as
many. **The catalogue is the current answer and a paper is a historical one** — which is
exactly why you read `num_participants` rather than inheriting an n from the literature.
Category 221 is the paired QC layer — all 249 titles end `, QC Flag`, all are
`value_type 21` categorical, and 76 of them carry `num_participants = -1`. Budget for
them: a per-biomarker QC flag is how you exclude a bad spectrum, and it is a second
column per analyte.

**Olink proteomics — five fields, and not one protein among them.**

Category 1838 "Proteomics" has a single child, category 1839 "Protein biomarkers",
containing exactly five fields: `30900` Number of proteins measured (n=53,039),
`30901` Plate used for sample run (53,039), `30902` Well used for sample run (53,039),
`30903` UKB-PPP Consortium selected participant (6,230), `30904` Number of blind-spike
duplicates (1,318).

Searching the catalogue for a protein name finds nothing, and that is not a search
failure. `30900` has `item_type = 30` — *record* — meaning the normalised protein
expression values live in a Data Portal record table (`olink_data`), one row per
participant-instance-protein, **not** as thousands of tabular fields. Selecting `30900`
is what grants access to that table. Any plan that budgets "one column per protein" is
built on a shape that does not exist.

The assay list is open, though, which answers "is my protein on the panel?" without an
application. It is coding 143:

```bash
set -eu

# --fail, or an HTTP error body gets counted as assay rows. `codown.cgi` also answers 200
# with an HTML error page, so check the header line as well.
if ! curl -sS --fail --max-time 300 \
     "https://biobank.ndph.ox.ac.uk/showcase/codown.cgi?id=143" -o olink_assays.tsv.part; then
  echo "FAIL: HTTP error fetching coding 143 — olink_assays.tsv left as it was" >&2
  rm -f olink_assays.tsv.part; exit 1
fi
if ! head -1 olink_assays.tsv.part | grep -q '^coding'; then
  echo "FAIL: coding 143 answered 200 but the first line is not its header:" >&2
  head -c 120 olink_assays.tsv.part >&2; echo >&2
  rm -f olink_assays.tsv.part; exit 1
fi
# A header-only body passes both checks above and then makes every gene look absent from
# the panel — a download failure answering the question. 2,923 assay rows on 2026-12-18.
# Rows that start with a coding id, so newline padding cannot clear the floor.
assays=$(grep -c '^[0-9]' olink_assays.tsv.part || true)   # || true: see the schema block
if [ "$assays" -lt 2000 ]; then
  echo "FAIL: coding 143 returned $assays rows, under the 2000 floor — a short answer" >&2
  rm -f olink_assays.tsv.part; exit 1
fi
mv olink_assays.tsv.part olink_assays.tsv

# Rows, not lines. `wc -l` undercounts by one because codown.cgi sends no trailing
# newline, and `grep -c ''` overcounts by any blank line the body happens to carry.
grep -c '^[0-9]' olink_assays.tsv
head -3 olink_assays.tsv
# A gene symbol that is not on the panel is an answer, not a failure — say which it is,
# so a zero-match search can never be mistaken for a download that went wrong.
grep -E "^[0-9]+\s(GDF15|LEP|IL6|APOE);" olink_assays.tsv \
  || echo "none of those gene symbols appears in coding 143 (the file itself parsed)"
```

Printed 2026-12-19 — 2,923 rows, one per protein:

```
2923
coding	meaning
1	A1BG;Alpha-1B-glycoprotein
2	AAMDC;Mth938 domain-containing protein
154	APOE;Apolipoprotein E
1137	GDF15;Growth/differentiation factor 15
1418	IL6;Interleukin-6
1572	LEP;Leptin
```

`meaning` is `GENE;description`, and the integer `coding` is the protein id used inside
the `olink_data` table. Split on `;` to get a gene-symbol lookup. For an organ-specific
proteomic clock this file answers **which of your marker set is on the panel at all**, and
nothing more. It gives no per-marker n: it is two columns, `coding` and `meaning`, with no
counts in it.

**Be careful what `30900`'s n=53,039 is a headcount of.** It is the number of participants
carrying a value for *that field* — the inventory count of protein measurements — in
catalogue version 2025-09-20. It is **not** the size of the Olink release, and quoting it as
one understates the resource. UK Biobank's own QC companion document for the November data
release reports **54,054 individuals** across 666 plates in the UKB-version dataset,
measuring 2,941 analytes over 2,923 unique proteins, and describes the sub-cohort as 46,595
randomised-baseline participants plus 1,268 from the COVID-19 repeat-imaging study plus
6,376 consortium-selected. Two different numbers, both published, counting two different
things: cite the catalogue figure as the catalogue's, and the QC document for the released
dataset's own headcount. (The catalogue's `30903` says 6,230 consortium-selected against the
QC document's 6,376 pre-selected, for the same reason.)

Nor is a per-marker n one query away once you do have access. Record table `1072`
`olink_data` has exactly four columns — `eid`, `ins_index`, `protein_id`, `result` — so a
count conditioned on per-plate exclusions or on the consortium subset needs `30901`, `30902`
and `30903` and the Olink QC resources listed on field `30900`'s own page as well, all of
them behind an approved application. Size the panel from coding 143; do not size a marker
from it.

## Get the files

This writes **catalogue metadata** to disk as CSV — field descriptions, counts and
shapes. It does not download and cannot download participant data.

Set `QUERY` to a case-insensitive regular expression matched against field titles and
category names. Every code column is decoded to a label, the `-1` sentinel is preserved as
a flag rather than coerced to a number, and a manifest records the SHA-256 of each source
file so a later rebuild is comparable.

Two things this writes deserve their names. `slots` is `instances x array indices` for
every field, always filled, and `slot_is` says what one of them holds — see *What a column
is* above. The per-category summary then adds slots **within** an `item_type` and never
across, so a column budget and a file budget stay two numbers. Leaving `slots` blank for
bulk and record fields would be the other error: a record field's inventory count does
arrive in the dataset, and a bulk field's slot count is the file budget you have to move.

And nothing is written until all three schema tables have been downloaded *and* validated
*and* the query has matched at least one field. Writing as each download lands left a
503 on the second table with the first already overwritten, beside a previous query's CSV
and manifest, and nothing on disk to say they disagreed.

```python
import csv, hashlib, io, json, os, re, urllib.request

SHOWCASE = "https://biobank.ndph.ox.ac.uk/showcase"
OUT      = "Data/ukb_catalogue"
QUERY    = r"nmr|olink|protein biomarker"   # case-insensitive, matched on title + category

VALUE_TYPE = {"11": "integer", "21": "categorical single", "22": "categorical multiple",
              "31": "continuous", "41": "text", "51": "date", "61": "time",
              "101": "compound", "201": "blob"}
ITEM_TYPE  = {"0": "data (tabular)", "10": "sample", "20": "bulk (files)",
              "30": "record (portal table)"}
# What one DECLARED instance x array slot holds, per item_type. UK Biobank's own
# definitions. "At most" throughout: nothing published says an unpopulated declared slot
# is emitted, so these bound the delivery rather than describing it.
SLOT_IS    = {"0":  "at most one column of measured values in the main dataset",
              "10": "reference to a stored biological sample",
              "20": "at most one bulk file, fetched separately from the dataset",
              "30": "at most one record-inventory column; records are in a portal table"}
STABILITY  = {"0": "complete", "1": "updateable", "2": "accruing", "3": "variable"}
INSTANCED  = {"0": "no", "1": "defined", "2": "variable"}
AVAILABLE  = {"0": "full", "1": "view-only", "4": "retired"}

CSV_PATH      = f"{OUT}/ukb_fields_filtered.csv"
MANIFEST_PATH = f"{OUT}/manifest.json"
manifest = {"source": SHOWCASE, "query": QUERY, "files": [], "downloads": []}

def fetch(url, dest, encoding, key, floor):
    """Download and validate. Writes nothing: see the staging below.

    `key` is a column the table must carry. Without that check a 200 response whose body
    is empty, HTML or truncated parses to zero rows and then flows on as a catalogue with
    nothing in it — which this script would report as a query that matched no field. An
    error must not be able to look like an absence of data."""
    raw = urllib.request.urlopen(url, timeout=300).read()
    if not raw.strip():
        raise SystemExit(f"{url}: empty body with HTTP 200 — a failed download")
    if raw.lstrip()[:1] == b"<":                   # <!DOCTYPE HTML> or a bare <html> page
        raise SystemExit(f"{url}: HTML body with HTTP 200 — check the table id")
    if not raw.endswith(b"\n"):                    # scdown.cgi output ends in a newline
        raise SystemExit(f"{url}: no trailing newline — the download was truncated")
    rows = list(csv.DictReader(io.StringIO(raw.decode(encoding)),
                               delimiter="\t", quoting=csv.QUOTE_NONE))
    if not rows:
        raise SystemExit(f"{url}: header row only — a truncated download")
    if key not in rows[0]:
        raise SystemExit(f"{url}: no {key!r} column; got {list(rows[0])[:4]}")
    if any(v is None for v in rows[-1].values()):
        raise SystemExit(f"{url}: last row is short of columns — truncated download")
    blank = next((r for r in rows if not (r[key] or "").strip().isdigit()), None)
    if blank is not None:                      # a whitespace-only line parses as a row
        raise SystemExit(f"{url}: a row's {key} is {blank[key]!r}, not an id — padded body")
    if len(rows) < floor:
        raise SystemExit(f"{url}: {len(rows):,} rows, under the {floor:,} floor — too short "
                         "for this table; see the floor note above")
    manifest["downloads"].append({"url": url, "path": dest, "bytes": len(raw),
                                  "sha256": hashlib.sha256(raw).hexdigest(),
                                  "encoding": encoding})
    return raw, dest, rows

# Download and validate all three before touching the disk. An HTTP failure, or an error
# body, partway through must leave the previous run's files exactly as they were.
# Floors measured 2026-12-18: 11,821 / 410 / 12 rows.
staged = [fetch(f"{SHOWCASE}/scdown.cgi?fmt=txt&id=1", f"{OUT}/schema_1_fields.tsv",
                "utf-8",  "field_id",    10_000),
          fetch(f"{SHOWCASE}/scdown.cgi?fmt=txt&id=3", f"{OUT}/schema_3_categories.tsv",
                "cp1252", "category_id",    300),
          fetch(f"{SHOWCASE}/scdown.cgi?fmt=txt&id=9", f"{OUT}/schema_9_instancing.tsv",
                "utf-8",  "instance_id",     10)]
fields, cats, insts = (rows for _, _, rows in staged)

cat_name = {c["category_id"]: c["title"] for c in cats}
inst_txt = {i["instance_id"]: " ".join(i["descript"].split())[:120] for i in insts}
pat = re.compile(QUERY, re.I)

rows = []
for f in fields:
    cname = cat_name.get(f["main_category"], f"[category {f['main_category']} not in schema 3]")
    if not (pat.search(f["title"]) or pat.search(cname)):
        continue
    lo, hi = int(f["instance_min"]), int(f["instance_max"])
    n_inst = (hi - lo + 1) if f["instanced"] != "0" else 1
    alo, ahi = int(f["array_min"]), int(f["array_max"])
    n_arr = (ahi - alo + 1) if f["arrayed"] == "1" else 1
    n, items = int(f["num_participants"]), int(f["item_count"])
    sentinel = n < 0 or items < 0
    rows.append({
        "field_id": f["field_id"],
        "title": f["title"],
        "category_id": f["main_category"],
        "category": cname,
        # ONE condition for both columns. They carry -1 on the same 270 rows today, but
        # writing that as two separate tests made the agreement a coincidence the CSV
        # relied on: a published zero in one and a sentinel in the other produced a
        # populated item_count on a row flagged n_is_sentinel. Either column being a
        # sentinel blanks both and sets the flag, so the flag always describes both.
        "num_participants": "" if sentinel else n,   # -1 means "not published", not zero
        "n_is_sentinel": sentinel,
        "item_count": "" if sentinel else items,
        "units": f["units"],
        "value_type": VALUE_TYPE.get(f["value_type"], f["value_type"]),
        "item_type": ITEM_TYPE.get(f["item_type"], f["item_type"]),
        "availability": AVAILABLE.get(f["availability"], f"code {f['availability']}"),
        "stability": STABILITY.get(f["stability"], f["stability"]),
        "instanced": INSTANCED.get(f["instanced"], f["instanced"]),
        "instances": n_inst,
        "instance_meaning": inst_txt.get(f["instance_id"], "") if f["instanced"] != "0" else "",
        "array_slots": n_arr,
        # DECLARED slots: the product of the two declared ranges, for every field. Never
        # blank — a record field's inventory count is real data and a bulk field's product
        # is a file budget. Not the delivered width either: see *What a column is*.
        "declared_slots": n_inst * n_arr,
        "slot_is": SLOT_IS.get(f["item_type"], f"item_type {f['item_type']} slot"),
        # `private = 1` fields are supplied "only when absolutely necessary", so counting
        # their slots into a budget you expect to receive overstates it.
        "restricted": f["private"] == "1",
        "encoding_id": f["encoding_id"],
        "rap_cost_tier": f["cost_on"],
        "debut": f["debut"][:10],
        "version": f["version"][:10],
        "showcase_url": f"{SHOWCASE}/field.cgi?id={f['field_id']}",
    })

if not rows:
    # Nothing has been written, so the previous run's four files are still a consistent
    # set describing their own query. This is a real zero, not a failed download: the
    # catalogue parsed, carried its `field_id` column, and no title or category matched.
    raise SystemExit(f"no field matched /{QUERY}/ in {len(fields):,} catalogue fields — "
                     "widen it. Titles name measurements, not constructs, so a derived "
                     "quantity has no field to match. Nothing on disk was changed.")

print("downloaded and validated; writing:")
os.makedirs(OUT, exist_ok=True)
for raw, dest, _ in staged:
    with open(dest, "wb") as fh:
        fh.write(raw)
    print(f"  {len(raw):>10,} bytes  {dest}")

rows.sort(key=lambda r: (r["category"], int(r["field_id"])))
csv_path = CSV_PATH
with open(csv_path, "w", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)

manifest["files"].append({"path": csv_path, "rows": len(rows),
                          "bytes": os.path.getsize(csv_path)})
manifest["catalogue_version"] = max(f["version"] for f in fields)[:10]
manifest["fields_in_catalogue"] = len(fields)
manifest["contains"] = ("field-level metadata only — no participant data, "
                        "no individual-level values")
with open(MANIFEST_PATH, "w") as fh:
    json.dump(manifest, fh, indent=2)

print(f"\n{len(rows)} fields matched /{QUERY}/ -> {csv_path}")
print("catalogue version:", manifest["catalogue_version"])
for cid, cname in sorted({(r['category_id'], r['category']) for r in rows},
                         key=lambda t: int(t[0])):
    sub = [r for r in rows if r["category_id"] == cid]
    ns = [r["num_participants"] for r in sub if r["num_participants"] != ""]
    def slots_for(*codes):
        return sum(r["declared_slots"] for r in sub
                   if r["item_type"] in {ITEM_TYPE[c] for c in codes})
    # One total, then the split by what a slot holds. Printing a bare "0 dataset columns"
    # for a bulk category hid the presence columns the prose admits it cannot size, and
    # calling a retired field's slots dataset columns promised a width nobody is served.
    declared = sum(r["declared_slots"] for r in sub)
    split = [f"{slots_for(c)} {lbl}" for c, lbl in
             (("0", "data"), ("30", "record inventory"), ("20", "bulk"), ("10", "sample"))
             if slots_for(c)]
    # item_count carries the same -1 sentinel as num_participants. Summing only the
    # published ones is right, but printing the result as 0 when NONE of them is published
    # states a count that was never published — the sentinel read as a number, which is
    # the whole defect this page warns about. Say how many rows had nothing to add.
    counted_items = [r["item_count"] for r in sub if r["item_count"] != ""]
    items = (f"{sum(counted_items):,} populated items" if counted_items
             else "populated items unpublished")
    if counted_items and len(counted_items) < len(sub):
        items += f" over {len(counted_items)} of {len(sub)} fields"
    shut = sum(r["declared_slots"] for r in sub if r["restricted"])
    dead = sum(r["availability"] == "retired" for r in sub)
    # "max n 0" would be a lie for a category whose every field carries the sentinel.
    nmax = f"{max(ns):,}" if ns else "unpublished"
    print(f"  cat {cid:>5}  {cname[:34]:34} {len(sub):>4} fields  "
          f"max n {nmax:>11}  {declared:>5} declared slots = " + " + ".join(split)
          + f"  |  {items}"
          + (f"  |  {shut} slots RESTRICTED" if shut else "")
          + (f"  |  {dead} fields RETIRED — none of these is served" if dead else ""))
```

Printed 2026-12-19:

```
downloaded and validated; writing:
   4,164,390 bytes  Data/ukb_catalogue/schema_1_fields.tsv
     176,100 bytes  Data/ukb_catalogue/schema_3_categories.tsv
       1,530 bytes  Data/ukb_catalogue/schema_9_instancing.tsv

517 fields matched /nmr|olink|protein biomarker/ -> Data/ukb_catalogue/ukb_fields_filtered.csv
catalogue version: 2025-09-20
  cat   220  NMR metabolomics                    251 fields  max n     488,514    502 declared slots = 502 data  |  127,321,736 populated items
  cat   221  NMR metabolomics QC indicators      249 fields  max n     412,098    345 declared slots = 345 data  |  2,413,687 populated items over 173 of 249 fields
  cat   222  NMR metabolomics processing          12 fields  max n     488,521     21 declared slots = 21 data  |  3,092,436 populated items
  cat  1839  Protein biomarkers                    5 fields  max n      53,039     20 declared slots = 12 data + 8 record inventory  |  173,452 populated items  |  4 slots RESTRICTED
```

Five files on disk: the three raw schema tables, the filtered CSV (517 rows, 220,229
bytes, 76 of them flagged `n_is_sentinel` with `num_participants` and `item_count` both
blank, and one flagged `restricted`), and `manifest.json`. Keep the raw TSVs — the
catalogue is rebuilt continuously and the `version` column moves per field, so a
checksummed copy is the only way to tell a real change from a mis-parse later.

Read the Protein biomarkers line as the worked derivation. Five fields, each `Defined (4)`
and `Array No`, so each declares 4 x 1 = 4 slots and the category declares 20. Eight of
those twenty are `30900` and `30904`, whose slots carry record-inventory counts; behind them
sit Data Portal tables — `1072` `olink_data` is 142,000,000+ rows — that no column budget
accounts for. And 20 is the **declared** total, not the width you would be served: every one
of the five populates three of its four instances, and `30904`'s four slots are restricted.
The populated-items column is the other half of the picture, and the two never substitute
for each other: they are not even the same unit. 20 is a count of **declared slots**,
173,452 is a count of values, and the delivered column width is a third number that nothing
open states.

The error path is worth exercising too. `QUERY = r"metabolomic aging clock"` exits 1 with
`no field matched …`, because titles name **measurements, not constructs** — a clock, a
risk score you intend to derive, or a phenotype definition has no field to match. Search
for the inputs instead, and note that the message says how many catalogue fields it looked
through: a query that genuinely matches nothing and a download that failed must never give
the same answer. Conversely `QUERY = r"c-reactive protein"` returns 7 fields across
Blood biochemistry (n up to 469,326) and its processing category, so plenty of names you
would assume are absent are simply spelled UK Biobank's way.

The query above is a flattering one: all 517 of its fields are `availability = full`, so
it never exercises the retired path. Run it once on something that does, and read the
summary rather than the CSV:

```
86 fields matched /hospital inpatient|episodes containing/
  cat  2000  Hospital inpatient                   36 fields  max n     413,163     36 declared slots = 1 data + 35 record inventory  |  13,694,930 populated items  |  36 fields RETIRED — none of these is served
  cat  2002  Summary Diagnoses                    10 fields  max n     409,809     10 declared slots = 10 record inventory  |  870,191 populated items over 8 of 10 fields  |  10 fields RETIRED — none of these is served
  cat  2003  Summary Maternity                    23 fields  max n     195,756     23 declared slots = 23 record inventory  |  522,369 populated items  |  23 fields RETIRED — none of these is served
  cat  2004  Summary Psychiatric                   6 fields  max n     365,945      6 declared slots = 6 record inventory  |  774,492 populated items  |  6 fields RETIRED — none of these is served
  cat  2005  Summary Operations                   11 fields  max n     409,747     11 declared slots = 2 data + 9 record inventory  |  2,566,000 populated items over 9 of 11 fields  |  11 fields RETIRED — none of these is served
```

Eighty-six for eighty-six, at cohort-scale participant counts. Without the `RETIRED` count
this reads as the richest result in the skill, and 83 of the 86 are record fields, so the
substance was never in the dataset either — it is in portal tables you would have to query
separately. The slot totals on those lines are declared slots on dead fields: the summary
says so rather than calling them columns, because nobody is served any of them.

**Then read what the Showcase actually shows, because the summary does not say.** A regex
result describes the rows it matched, not the categories those rows sit in, and only one of
these five categories is dead. Checked against `label.cgi` on 2026-12-18:

| category | in schema 1 | retired | matched this query | listed on `label.cgi` |
|---|---|---|---|---|
| `2000` Hospital inpatient | 36 | 36 | 36 | **0** |
| `2002` Summary Diagnoses | 21 | 10 | 10 | 11 |
| `2003` Summary Maternity | 45 | 23 | 23 | 22 |
| `2004` Summary Psychiatric | 14 | 6 | 6 | 8 |
| `2005` Summary Operations | 21 | 11 | 11 | 10 |

Category `2000` is the one with an empty Showcase page. The other four still list live
fields — and one of them is `41270` Diagnoses - ICD10, the tabular example used earlier in
this page, which is live in category `2002` and which this query never saw. Reading
"every one of these categories is empty" off the summary would have been wrong about four
of the five. Re-query by `main_category` before concluding that a category is dead.

## Requesting access

**This skill cannot obtain access to UK Biobank data, and nothing in it should be read
as a promise of access.** What follows describes the published route so you can decide
whether to start it. The authoritative documents are the Access Procedures PDF and the
UK Biobank website, linked under *Sources*; where this section and those disagree, they
are right and this is stale.

**Applications are closed. Do not start this process expecting it to complete.** Two UK
Biobank pages say so, and they are the two a reader would land on:

- Access Management System login page, **re-read live on 2026-12-18**: "We are currently
  not accepting new applications to UK Biobank, as the UKB-RAP remains closed. We will share
  an update via the Researcher Community as soon as new applications reopen."
- *Apply for access* (page's own stamp 1 July 2026, read 2026-08-18): "Applications are
  currently paused whilst necessary changes are made to the UK Biobank Research Analysis
  Platform, and our priority is restoring access to compliant researchers on ongoing
  projects." followed by "**We intend to accept new applications in late 2026.**"

`www.ukbiobank.ac.uk` answers HTTP 403 to automated clients, so the *Apply for access* and
*Fees* pages were read through the Internet Archive rather than directly: the snapshot of
2026-11-19 carries the page's own stamp **18 November 2026** and the wording above verbatim.
Two different dates, and they are not interchangeable: **the page's own stamp is
18 November 2026 and the Internet Archive captured it on 19 November 2026.** The stamp is
UK Biobank's claim about when they last edited it; the capture date is when that text was
preserved. A capture lags the live page, so a revision after 19 November would not appear
here at all — open the page in a browser before relying on either date.
The AMS notice was read live on 2026-12-18 and still refuses new applications. So both
readings are recent and they agree — and **the date the intention names has now arrived**
while the AMS notice has not changed. Treat "late 2026" as a published intention whose
current status this skill cannot establish, not as a schedule, and open both pages in a
browser before planning a timeline. The catalogue work above is the part you can do today
regardless.

**Who may apply.** Any bona fide researcher, for health-related research in the public
interest, from academia, charity, government or commercial industry, in any country, all
under the same process and criteria. The legal counterparty is the **Applicant
Institution**, not the individual; the Applicant PI is named but carries no direct
contractual responsibility. Collaborating institutions can be added at any time, each
registering its researchers, executing the agreement, and paying an additional
institution fee.

**The published eight steps.** Register on AMS → registration reviewed (the Access Team
aims for 5 days) → complete the application form and select the data → application
reviewed by the Access Team and the Scientific Team → approved → fees and material
transfer agreement issued → payment and signatures returned → data released. Approval is
valid for **90 days**, within which the fee must be paid and the agreement signed.

**What the forms ask for.** Registration: name, address, email, a CV, a list of
peer-reviewed publications with links where possible, and the research department and
institutional website. The application: a short lay summary; every researcher and
institution involved; a summary scientific rationale — research question and aims,
background and any pilot data, a brief overview of planned methodology, and the expected
value and public health impact; contact details for a signatory authorised to sign the
agreement for each institution; and the selection of the data itself, which is where the
catalogue work above pays off.

Two things this list does *not* include, and it is worth knowing early: your own ethics
approval, and a hypothesis review. UK Biobank's Research Tissue Bank registration covers
data applications, and the Access Procedures state UK Biobank does not consider its remit
to be second-guessing the science "except in situations where the application is
potentially untenable, absurd or unethical".

**Duration and ongoing obligations.** Projects are granted a minimum three years,
extendable in one-year increments during the final year and cumulatively beyond that,
subject to fees and compliance. Annual report forms are required. Findings must be
published in a journal or an open-access site — the Access Procedures ask for reasonable
endeavours to do so within 6 months of the project completion date, and a commensurate
level of publication within the first three years — and results must be returned to UK
Biobank so other researchers can use them. Researchers agree not to attempt to identify
participants. UK Biobank does not approve publications, and makes no claim over
inventions developed using the resource.

**Fees.** Cost-recovery only; UK Biobank states it recovers the incremental cost of
servicing an application, not the cost of building the resource. The structure is **three
tiers** by dataset size, charged for an initial 3-year period and renewable, exclusive of
VAT, plus a per-additional-institution fee. Sample and re-contact applications are priced
case by case. **The tier amounts are on the fees page, not in the Access Procedures PDF.** Read through
the Internet Archive on 2026-12-18 from a snapshot of 2026-12-09, whose page stamp is
**26 November 2026**. **All ten money figures below are verbatim from that snapshot. The
"covers" column is not** — it is a shortened paraphrase of the source's own wording, and the
Tier 2 row in particular omits other platform-based assays and other enhancements that the
page lists. Read the page for what a tier covers; use this table for the prices:

| | first 3 years | per year extension | covers |
|---|---|---|---|
| Tier 1 | £3,000 | £1,000 | questionnaires, physical measures, health outcomes, linked health data |
| Tier 2 | £6,000 | £2,000 | plus assays, proteomics, measured and imputed genotypes |
| Tier 3 | £9,000 | £3,000 | plus imaging, large-scale assays, whole genome and exome sequence |
| additional institution | £1,000 | £500 | each institution added to an application |
| student / lower-income country | £500 | £175 | reduced access fee |

Two things that page says which are easy to get wrong from an older reading, both verbatim
in the 2026-12-09 snapshot. **All tiers include UKB-RAP access only** — "Fees are exclusive
of VAT and include access to data exclusively via the UK Biobank Research Analysis Platform
(UKB-RAP)" — so this is not a restriction peculiar to the reduced-fee route. And the tier
boundaries are currently discounted: proteomic data is "currently available under Tier 1 for
a limited period" and imaging data "currently available under Tier 2 fees for a limited
period", so a field's `cost_on` value and the tier you are billed may not be the same thing
this year. Read the fees page rather than trusting any figure quoted anywhere else, this
table included; the `cost_on` column tells you which tier each field is *classified* in.

An earlier version of this section also said that downloading fields at all is an
exceptional-circumstances request charged at the Tier 3 fee. **That sentence is withdrawn**:
it appears in neither the fees snapshot nor the financial-support page, and no source this
skill can reach supports it. If you need to know whether a download rather than RAP access
is possible, ask the Access Team.

**What this skill will and will not do for you.** It will assemble your field shortlist
with participant counts and fee tiers, tell you which fields are tabular versus bulk
versus portal-table, draft a research question and methodology summary for you to edit,
and checklist what each form asks for. It will **not** fill in or draft any attestation —
data security arrangements, institutional or ethics status, non-re-identification
undertakings, or the signature of an authorised signatory. Those are legal claims made by
a named person on behalf of an institution, and they have to be written by that person.

## Try it

A self-contained check that the catalogue is reachable and still has the shape this skill
describes. Open data, no account, no key.

**Data** — UK Biobank Showcase schema 1, the data-field catalogue:

    https://biobank.ndph.ox.ac.uk/showcase/scdown.cgi?fmt=txt&id=1

Openly published field-level metadata for the whole resource — no participant data, no
account, no application. The Showcase publishes `wget` commands for these schema files on
its own schema pages, so retrieving them is what the endpoint is for. **They do not carry
an open-data licence**: the Showcase footer reserves reuse without a written licence from
UK Biobank, so treat the downloaded catalogue as reference material for your own planning
and do not republish or redistribute it. Last confirmed reachable 2026-12-19, together
with schema 3 (categories) from the same host.

```python
import csv, io, re, urllib.error, urllib.request
from collections import Counter

SHOWCASE = "https://biobank.ndph.ox.ac.uk/showcase"

FLOOR = {1: 10_000, 3: 300}       # measured 2026-12-18: 11,821 and 410 rows

def schema(sid, encoding, key):
    """Showcase schema tables are TSV. Encoding differs per table — see below."""
    raw = urllib.request.urlopen(f"{SHOWCASE}/scdown.cgi?fmt=txt&id={sid}", timeout=180).read()
    # Every one of these guards stops a failed download from arriving as an empty table.
    # scdown.cgi answers HTTP 200 with an HTML error page for a table id it does not know.
    if not (raw.strip()): raise AssertionError(f"schema {sid}: empty body with HTTP 200")
    if not (raw.lstrip()[:1] != b"<"): raise AssertionError(f"schema {sid}: HTML, not TSV")
    # scdown.cgi output always ends in a newline; a body that does not was cut short.
    if not (raw.endswith(b"\n")):
        raise AssertionError(f"schema {sid}: no trailing newline — truncated download")
    text = raw.decode(encoding)
    # QUOTE_NONE: 8,756 literal double-quote characters live inside titles and notes.
    rows = list(csv.DictReader(io.StringIO(text), delimiter="\t", quoting=csv.QUOTE_NONE))
    if not (rows): raise AssertionError(f"schema {sid}: header row only — truncated download")
    if not (key in rows[0]): raise AssertionError(f"schema {sid}: no {key!r} column; got {list(rows[0])[:4]}")
    if not (not any(v is None for v in rows[-1].values())):
        raise AssertionError(f"schema {sid}: last row truncated")
    # A whitespace-only line parses as a row with a blank key and counts toward the floor.
    bad = next((r[key] for r in rows if not (r[key] or "").strip().isdigit()), None)
    if not (bad is None):
        raise AssertionError(f"schema {sid}: a row's {key} is {bad!r}, not an id — padded body")
    # A well-formed prefix of the table clears every check above. Only a size expectation
    # from outside the body catches that, and this host sends no Content-Length.
    if not (len(rows) >= FLOOR[sid]):
        raise AssertionError(f"schema {sid}: {len(rows):,} rows, under the floor")
    return raw, rows

raw_fields, fields = schema(1, "utf-8",  "field_id")     # data-field properties — UTF-8
raw_cats,   cats   = schema(3, "cp1252", "category_id")  # categories — NOT UTF-8, cp1252

# The encoding claim, asked in the direction that can hurt. Schema 3 decoding as cp1252 is
# already asserted by the decode itself. What would corrupt this silently is schema 3
# turning into real UTF-8: cp1252 decodes those bytes without raising and yields mojibake.
# An ASCII-only schema 3 is harmless either way, so it is reported, not asserted — on
# 2026-12-18 the whole file hangs on two 0x97 bytes, one em dash.
cats_ascii = all(b < 128 for b in raw_cats)
cats_utf8 = True
try:
    raw_cats.decode("utf-8")
except UnicodeDecodeError:
    cats_utf8 = False
print("schema 3 encoding       :", "pure ASCII (cp1252 and UTF-8 agree)" if cats_ascii
      else ("VALID UTF-8 with non-ASCII — cp1252 is now the wrong decoder" if cats_utf8
            else "cp1252, not UTF-8, as documented"))
if not (cats_ascii or not cats_utf8): raise AssertionError("schema 3 is now valid UTF-8 with non-ASCII bytes")

COLUMNS = ["field_id", "title", "availability", "stability", "private", "value_type",
           "base_type", "item_type", "strata", "instanced", "arrayed", "sexed", "units",
           "main_category", "encoding_id", "instance_id", "instance_min", "instance_max",
           "array_min", "array_max", "notes", "debut", "version", "num_participants",
           "item_count", "showcase_order", "cost_do", "cost_on", "cost_sc"]
if not (list(fields[0].keys()) == COLUMNS): raise AssertionError(list(fields[0].keys()))

cat_name = {c["category_id"]: c["title"] for c in cats}

print("bytes (field catalogue) :", len(raw_fields))
print("fields                  :", len(fields))
print("categories              :", len(cats))
print("catalogue version (max) :", max(f["version"] for f in fields)[:10])

# num_participants is a SENTINEL field, not a plain count.
n = [int(f["num_participants"]) for f in fields]
print("num_participants == -1  :", sum(v == -1 for v in n), "(sentinel, not a count)")
print("num_participants ==  0  :", sum(v == 0 for v in n))
print("largest num_participants:", max(n))
# Assert the two things the paragraph above claims. Without these a catalogue in which
# every -1 had become a real number, or one truncated to a third of the cohort, passed.
# -1 specifically. `any(v < 0)` passes if every -1 became -2, and this page says -1 is the
# sentinel in four places; a second negative value would mean a code this skill cannot read.
if not (-1 in n): raise AssertionError("no -1 counts — the documented sentinel value is gone")
if not (set(v for v in n if v < 0) == {-1}):
    raise AssertionError(f"undocumented negative counts: {sorted(set(v for v in n if v < 0))}")
if not (max(n) > 400_000):
    raise AssertionError(f"largest count is {max(n):,} — truncated file or mis-aligned columns")

# main_category is an integer id, and not every id used by a field exists in schema 3.
orphan = sorted({f["main_category"] for f in fields} - set(cat_name))
print("main_category ids used but absent from schema 3:", orphan)
# Asserted, because this page states the orphan category as a fact in three places. If UK
# Biobank ever defines 1000 in schema 3 the lesson survives — a category join must still
# tolerate misses — but those three passages become wrong and need rewriting.
# `1000` by name. A schema 3 that defined 1000 while some other category went orphaned
# left `orphan` non-empty, so the generic check passed while three passages here went stale.
if not (orphan):
    raise AssertionError("every main_category now resolves; the orphan-category passages are stale")
if not ("1000" in orphan): raise AssertionError(f"1000 now resolves; the orphan category is {orphan}")

inst_codes = Counter(f["instanced"] for f in fields)
arr_codes  = Counter(f["arrayed"] for f in fields)
print("instanced:", dict(sorted(inst_codes.items())),
      " arrayed:", dict(sorted(arr_codes.items())))
# The documented code sets. A new code is the thing to catch, so assert a subset rather
# than equality — UK Biobank dropping a code in use is drift, not a broken skill.
if not (set(inst_codes) <= {"0", "1", "2"}): raise AssertionError(dict(inst_codes))
if not (set(arr_codes) <= {"0", "1"}): raise AssertionError(dict(arr_codes))
if not (len(inst_codes) > 1 and len(arr_codes) > 1): raise AssertionError("the two columns no longer vary")

# The orphan category is half LINKED and half UNLINKED — the distinction that decides
# whether an imaging file can be joined to a participant at all.
orphans = [f for f in fields if f["main_category"] == "1000"]
prefixes = Counter(f["title"].split(":")[0].strip() for f in orphans)
print("category 1000 titles    :", dict(prefixes))
# Name the two prefixes. Testing only that the group sizes are all equal passes on a single
# undifferentiated group of 126 under one unrecognised prefix — the exact collapse that
# would hide the linkage distinction this check exists to defend.
# No `assert orphans` here. It would be dead: for `1000` to appear in `orphan` at all some
# field must use it, so the assertion above already guarantees this group is non-empty. An
# assertion that cannot fail is not a check, and leaving one in makes the count of checks
# a lie about the coverage.
if not (set(prefixes) == {"EMBARGOED UNLINKED", "EMBARGOED LINKED"}): raise AssertionError(dict(prefixes))
if not (len(set(prefixes.values())) == 1): raise AssertionError(dict(prefixes))
# NOT `len(orphans) == 126`. UK Biobank adds imaging fields, and a pair added under both
# prefixes preserves everything this check defends while failing a fixed total — a false
# alarm on a benign rebuild. The structural claim is the twinning: each `1…` UNLINKED id
# has a `2…` LINKED counterpart, which is what makes "read one and generalise" wrong.
unlinked = {f["field_id"] for f in orphans if f["title"].startswith("EMBARGOED UNLINKED")}
linked   = {f["field_id"] for f in orphans if f["title"].startswith("EMBARGOED LINKED")}
twinless = sorted(u for u in unlinked if not (u[:1] == "1" and "2" + u[1:] in linked))
print("orphan id twins         :", f"{len(unlinked) - len(twinless)}/{len(unlinked)} "
      f"UNLINKED ids have a LINKED twin")
if not (not twinless): raise AssertionError(f"UNLINKED ids with no LINKED twin: {twinless[:5]}")

# RETIRED FIELDS ARE IN THE DOWNLOAD AND NOT ON THE WEBSITE. A search that ignores
# `availability` silently offers dead field ids, sometimes under the live field's own title.
retired = [f for f in fields if f["availability"] == "4"]
live_titles = {f["title"] for f in fields if f["availability"] != "4"}
shadowed = sorted((f["field_id"] for f in retired if f["title"] in live_titles), key=int)
print("availability            :", dict(sorted(Counter(f["availability"] for f in fields).items())))
print("retired fields          :", len(retired))
print("retired under a live field's exact title:", len(shadowed), shadowed[:4], "...")
if not (shadowed):
    raise AssertionError("no superseded titles — re-check availability before trusting a shortlist")
# 189 and 22189 are both 'Townsend deprivation index at recruitment' at n=501,315, and only
# 189 is retired. `"22189" not in shadowed` is satisfied just as well by 22189 having left
# the catalogue altogether, which would destroy the pair without failing anything — so
# assert the pair itself: both present, same title, same n, exactly one of them retired.
by_id = {f["field_id"]: f for f in fields}
if not ("189" in shadowed): raise AssertionError("the retired half of the Townsend pair is gone")
if not ("22189" in by_id): raise AssertionError("the live half of the Townsend pair has left the catalogue")
if not (by_id["22189"]["availability"] != "4"): raise AssertionError("22189 is now retired too")
if not (by_id["189"]["title"] == by_id["22189"]["title"]):
    raise AssertionError("the pair no longer shares a title")
# Equality alone is satisfied by both halves carrying -1, and this page quotes n=501,315
# for both — so require a published count first, then require the two to agree.
pair_n = {k: int(by_id[k]["num_participants"]) for k in ("189", "22189")}
if not (all(v > 0 for v in pair_n.values())):
    raise AssertionError(f"the pair's count is not published: {pair_n}")
if not (pair_n["189"] == pair_n["22189"]): raise AssertionError(pair_n)
# No `assert "22189" not in shadowed` here. `shadowed` holds retired fields only, and the
# line above already requires 22189 to be live, so that assertion could never fail — dead
# weight that made the check count overstate the coverage.

# Ground truth for that: the Showcase's own category page lists live fields only.
page = urllib.request.urlopen(f"{SHOWCASE}/label.cgi?id=126", timeout=180).read().decode(
    "utf-8", "replace")
# Parse the LISTING TABLE, not every field.cgi link. A category's prose cross-references
# other fields, and on cat 150 it names two retired ones in a sentence about retirement.
listed = set(re.findall(r'<tr class="row_(?:odd|even)"[^>]*id="f(\d+)"', page))
in_cat = [f for f in fields if f["main_category"] == "126"]
dead = [f for f in in_cat if f["availability"] == "4"]
live_ids = {f["field_id"] for f in in_cat if f["availability"] != "4"}
print(f"category 126 Liver MRI  : schema 1 has {len(in_cat)}, its Showcase page lists "
      f"{len(listed)}, difference {len(dead)} retired")
# Compare the ids. Equal counts also hold if the page listed a retired field and dropped a
# live one, and that substitution is the thing worth catching — it would mean `label.cgi`
# had stopped being ground truth for what is live.
if not (listed == live_ids): raise AssertionError(sorted(listed ^ live_ids))

# 126 passes with either method, so it cannot detect the method rotting. On 2026-12-18 a
# `field.cgi?id=` scrape returned 29 and 7 on 149 and 150 against a true 28 and 5.
for cat in ("149", "150"):
    p = urllib.request.urlopen(f"{SHOWCASE}/label.cgi?id={cat}", timeout=180).read().decode(
        "utf-8", "replace")
    tbl = set(re.findall(r'<tr class="row_(?:odd|even)"[^>]*id="f(\d+)"', p))
    live = {f["field_id"] for f in fields if f["main_category"] == cat
            and f["availability"] != "4"}
    scraped = set(re.findall(r"field\.cgi\?id=(\d+)", p))
    print(f"category {cat:<3}             : table {len(tbl)} == live {len(live)} (same ids), "
          f"prose scrape says {len(scraped)}")
    # The invariant is this one: the listing table IS the set of live ids.
    if not (tbl == live): raise AssertionError((cat, sorted(tbl ^ live)))
    # NOT `len(scraped) > len(live)`. UK Biobank editing a cross-reference out of a
    # category description is a benign change that would collapse the scrape to the
    # listing and fail that test while nothing was wrong. What must always hold is
    # containment: every listed field is linked on its own page.
    if not (scraped >= tbl): raise AssertionError((cat, sorted(tbl - scraped)))
    if len(scraped) == len(tbl):
        print(f"{'':25}  (cat {cat} no longer has prose cross-references — the two methods "
              f"agree here now, so use 150 or another category to show the difference)")

# scdown.cgi is an HTTP-200-with-an-error-body endpoint. The status code proves nothing.
# urlopen RAISES on a 4xx/5xx, so the bare `assert bad.status == 200` was unreachable for
# exactly the statuses worth catching: a 404 surfaced as an opaque HTTPError instead. It
# was not unreachable in general — an injected HTTP 203 fires it, and that is why the
# assertion is kept below. What the try/except adds is the 4xx/5xx case: the claim under
# test is that this endpoint does NOT use status codes, so a real status code is the news.
try:
    bad = urllib.request.urlopen(f"{SHOWCASE}/scdown.cgi?fmt=txt&id=9999", timeout=60)
    body, bad_status, bad_ctype = bad.read(), bad.status, bad.headers.get("Content-Type")
except urllib.error.HTTPError as e:
    raise AssertionError(f"scdown.cgi?id=9999 now answers HTTP {e.code} — this page says it "
                         "answers 200 with an HTML body, and several guards here are built "
                         "on that. Re-read the download section.") from None
header = csv.DictReader(io.StringIO(body.decode()), delimiter="\t").fieldnames
print(f"scdown.cgi?id=9999      : HTTP {bad_status}, {bad_ctype}, "
      f"parses as {len(header)} column named {header[0]!r}")
if not (bad_status == 200): raise AssertionError(bad_status)
if not (body.lstrip()[:9].lower().startswith(b"<!doctype")): raise AssertionError(body[:60])

# The two deliverables: where NMR metabolomics and Olink proteomics actually live.
for probe in ("NMR metabolomics", "Protein biomarkers"):
    ids = [cid for cid, t in cat_name.items() if t == probe]
    if not (len(ids) == 1): raise AssertionError((probe, ids))
    hits = [f for f in fields if f["main_category"] in ids]
    if not (hits): raise AssertionError(f"category {ids} is empty — the deliverable has moved")
    # Only published counts can produce a maximum; a sentinel is not a small number.
    counted = [f for f in hits if int(f["num_participants"]) >= 0]
    if not (counted): raise AssertionError(f"{probe}: no field in it carries a published count")
    best = max(counted, key=lambda f: int(f["num_participants"]))
    print(f"{probe:20} category {ids} | {len(hits):4} fields | "
          f"max n = {int(best['num_participants']):,} (field {best['field_id']})")
# What matters is how NPX is stored, not how many fields the category happens to hold.
# `< 10` was a snapshot: five ordinary QC metadata fields added to 1839 failed it while the
# record fields and the NPX representation were untouched — a false alarm on a benign
# addition. The property is that a record field is what puts the values in a portal table,
# and that the category is nowhere near one field per protein.
ppp = [f for f in fields if cat_name.get(f["main_category"]) == "Protein biomarkers"]
records = [f for f in ppp if f["item_type"] == "30"]
print(f"Protein biomarkers shape: {len(ppp)} fields, {len(records)} of them record fields "
      f"{sorted(f['field_id'] for f in records)}")
# `30900` by field id, not "some record field remains". The category holds two record
# fields and they are not interchangeable: Showcase names 30900 as the route to the NPX
# table 1072 and 30904 as the route to the separate blind-spike controls table. Removing
# 30900 and leaving 30904 passed a test written as "a record field is present", while the
# thing this page describes — NPX reachable as a portal table — had gone.
npx = next((f for f in ppp if f["field_id"] == "30900"), None)
if not (npx is not None):
    raise AssertionError("field 30900 has left Protein biomarkers — it is the route to NPX")
if not (npx["item_type"] == "30"):
    raise AssertionError(f"30900 is now item_type {npx['item_type']}, not a record field")
# 100 is two orders of magnitude under the 2,923 proteins coding 143 lists, so ordinary
# metadata additions never reach it and a per-protein layout could not stay under it.
if not (len(ppp) < 100):
    raise AssertionError(f"Protein biomarkers holds {len(ppp)} fields — check for a per-protein layout")
```

**Expect**

Invariants — these hold across rebuilds, and a failure means this skill is wrong. **Every
bullet here is checked in the block above**; a bullet with no check behind it is
decoration, so if you add one, add the assertion with it. Two things are deliberately
*observations* rather than assertions, and are marked as such below: the prose-scrape count,
and whether schema 3 happens to be pure ASCII. Neither can break this skill, and a check
that fires when UK Biobank tidies its own text is a false alarm.

- Schema 1 parses as TSV with **exactly the 29 columns** in `COLUMNS`, in that order.
  The assertion is the test; the documentation still lists a 28th column named `tier`.
- Schema 1 decodes as UTF-8 and schema 3 is read as `cp1252`; swap them and the `cp1252`
  line raises `UnicodeDecodeError`. The decode is itself the assertion. "Schema 3 is not
  valid UTF-8" is an **observation**, not an invariant: on 2026-12-18 the whole distinction
  rests on two `0x97` bytes, one em dash, and were UK Biobank to remove them the file would
  be pure ASCII, both decoders would agree, and nothing would break. What *is* asserted is
  the direction that corrupts silently — schema 3 becoming real UTF-8 with non-ASCII bytes,
  which `cp1252` decodes without raising and renders as mojibake.
- **Every response is checked for being a response at all**: non-empty, not HTML, ending in
  the trailing newline `scdown.cgi` always sends, parsing to at least one row, and carrying
  the key column, **and clearing a row-count floor**. A download that fails on this host can
  return HTTP 200, and without these checks it arrives as a catalogue with nothing in it —
  which reads as the data not being there rather than as a failure to fetch it. The floor is
  the one check that is not about the body's shape, and *Downloading the catalogue* explains
  why it has to be, and what it still cannot catch: a well-formed prefix of the table
  satisfies every other condition. Both sides count rows that carry an id: the shell blocks match lines beginning with
  one, and the Python blocks reject any parsed row whose key column is not one. Counting
  parsed rows alone was not enough — `csv` drops a blank line but keeps a whitespace-only
  line as a row with a blank key, and 15,000 of those cleared the floor.
- `num_participants` carries **`-1` specifically, and no other negative value**.
  `any(v < 0)` was not enough: it passed a catalogue in which every `-1` had become `-2`,
  while this page names `-1` as the sentinel in four places, and a second negative code would
  be one this skill cannot read. Its maximum is above 400,000, because some field covers
  nearly the whole cohort; a maximum well below that means a truncated file or mis-aligned
  columns.
- `orphan` is non-empty **and contains `1000`**. Asserting only non-emptiness passed a
  catalogue in which schema 3 had gained `1000` while a different category went orphaned —
  still true of the general lesson that a category join must tolerate misses, and false of
  the three passages here that name `1000`.
- `instanced` takes values within `{0, 1, 2}` and `arrayed` within `{0, 1}`, and both vary.
  Asserted as a subset, deliberately: a code UK Biobank *stops* using is drift, while a code
  it starts using is a gap in this skill's lookup tables.
- **Category 1000 splits evenly between `EMBARGOED UNLINKED` and `EMBARGOED LINKED`, and
  every UNLINKED id has a LINKED twin.** The assertion names both prefixes. An earlier
  version of this skill said all 126 were unlinked, which reversed the linkage claim for 63
  imaging fields — and the check written to catch that only compared group *sizes*, so it
  passed on a single undifferentiated group of 126 under any prefix at all, the one shape
  that would hide the claim being wrong again. The total is *not* asserted: UK Biobank adds
  imaging fields, and a twinned pair added under both prefixes is a benign rebuild that a
  fixed count of 126 would report as a failure. The twinning is the structural claim, and it
  is what makes reading one prefix and generalising wrong.
- **`shadowed` is non-empty and contains `189`, and `22189` is present, live, and carries
  the same title and the same count — a count that is published.** Retired fields sit in the
  download under the live field's own title, and `189`/`22189` are the pair that proves it.
  Equality of the two counts is asserted *after* requiring both to be real counts, because
  two sentinels are also equal: this page quotes n=501,315 for both halves, and a pair whose
  count had stopped being published would satisfy a bare equality test while making that
  quoted number unsourced.
- **The field ids `label.cgi?id=126` lists are exactly the live ids in schema 1.** 11 − 4
  = 7, and the same seven. This is the ground truth that the Showcase website hides retired
  fields and the download does not, and on 2026-12-18 it held on all 22 categories that
  contain a retired field. Comparing the two counts is not enough: a page that listed a
  retired field and dropped a live one would balance, and that substitution is the failure
  that would mean `label.cgi` had stopped being ground truth.
- **Every field the listing table shows is also linked somewhere on the page**, which is
  what separates the table parse from a `field.cgi?id=` scrape. The scrape count itself is an
  **observation**, printed and not asserted. The scrape being *larger* is not asserted: a category description losing a cross-reference is UK Biobank editing its own
  prose, and a check that fails on that is a false alarm. Containment is the invariant; the
  scrape count is printed as an observation, with a note if the two methods stop differing.
- **`scdown.cgi?fmt=txt&id=9999` returns HTTP 200 with HTML**, and a TSV parser turns it
  into a one-column table named `<!DOCTYPE HTML>` without raising. Status codes are not a
  validity test on this host, for the schema download any more than for `field.cgi`. The
  probe catches an `HTTPError` and re-raises it as a failure of *this* claim: `urlopen`
  raises on a 4xx, so a bare `assert bad.status == 200` was unreachable for exactly the
  statuses worth catching and a 404 surfaced as an opaque `HTTPError`. It was never
  unreachable in general — an injected HTTP **203** fires it, which is why the assertion is
  kept alongside the `try`/`except` rather than replaced by it. If the endpoint ever starts
  using status codes properly, that is news about this page, not an exception to let through.
- NMR metabolomics and Protein biomarkers each resolve to exactly one category id, and each
  has at least one field with a published count — the maximum is taken over published counts
  only, so a category gone all-sentinel fails rather than reporting `-1` as its largest n.
- **Field `30900` is present in Protein biomarkers and is still `item_type 30`**, which is
  what puts NPX in a portal table rather than in per-protein columns. Named by id, because
  the two record fields in the category are not interchangeable: Showcase makes `30900` the
  route to NPX table `1072` and `30904` the route to the separate blind-spike controls
  table, so "some record field remains" passed with `30900` gone and the thing this page
  describes unavailable. Before that, the check was `< 10` fields — a snapshot of how many
  fields the category happened to hold, which five ordinary QC metadata fields broke while
  the layout was untouched. The count is still bounded, at 100: two orders of magnitude
  under the 2,923 proteins coding 143 lists, so metadata additions never reach it and a
  per-protein layout could not hide under it.

Observed 2026-12-19 against catalogue version **2025-09-20** — these move whenever UK
Biobank rebuilds, so a mismatch is drift to investigate, not a failure:

```
schema 3 encoding       : cp1252, not UTF-8, as documented
bytes (field catalogue) : 4164390
fields                  : 11821
categories              : 410
catalogue version (max) : 2025-09-20
num_participants == -1  : 270 (sentinel, not a count)
num_participants ==  0  : 12
largest num_participants: 501938
main_category ids used but absent from schema 3: ['1000']
instanced: {'0': 4605, '1': 7198, '2': 18}  arrayed: {'0': 11271, '1': 550}
category 1000 titles    : {'EMBARGOED UNLINKED': 63, 'EMBARGOED LINKED': 63}
orphan id twins         : 63/63 UNLINKED ids have a LINKED twin
availability            : {'0': 11592, '1': 54, '4': 172, '7': 3}
retired fields          : 172
retired under a live field's exact title: 11 ['189', '20033', '20034', '20074'] ...
category 126 Liver MRI  : schema 1 has 11, its Showcase page lists 7, difference 4 retired
category 149             : table 28 == live 28 (same ids), prose scrape says 29
category 150             : table 5 == live 5 (same ids), prose scrape says 7
scdown.cgi?id=9999      : HTTP 200, text/html, parses as 1 column named '<!DOCTYPE HTML>'
NMR metabolomics     category ['220'] |  251 fields | max n = 488,514 (field 23480)
Protein biomarkers   category ['1839'] |    5 fields | max n = 53,039 (field 30900)
Protein biomarkers shape: 5 fields, 2 of them record fields ['30900', '30904']
```

## Sources

- Showcase — https://biobank.ndph.ox.ac.uk/showcase/
- Schema index (every downloadable table and its column definitions) — https://biobank.ndph.ox.ac.uk/showcase/schema.cgi
- Schema 1 column definitions and code meanings — https://biobank.ndph.ox.ac.uk/showcase/schema.cgi?id=1
- Showcase glossary — the definitions of `item_type`, Records, Bulk, Blob, Instances, Array
  and Secure Repository quoted above — https://biobank.ndph.ox.ac.uk/showcase/help.cgi?cd=GLOSSARY
- Data Access Guide — main-dataset structure (`F-I.A` column headers), bulk files and
  `ukbfetch`, the Data Portal — https://uk-biobank.gitbook.io/data-access-guide/
- Record table 1072 `olink_data` — columns and row count — https://biobank.ndph.ox.ac.uk/showcase/rectab.cgi?id=1072
- UKB-PPP Olink NPX quality control summary, November data release (54,054 individuals,
  2,941 analytes, 2,923 proteins) — https://biobank.ndph.ox.ac.uk/showcase/ukb/docs/PPP_Phase_1_QC_dataset_companion_doc.pdf
- Mirror — https://biobank.ctsu.ox.ac.uk/crystal/
- Access Procedures v2.1 (July 2022) — https://www.ukbiobank.ac.uk/wp-content/uploads/2026/05/Access-procedures.pdf
- Apply for access — https://www.ukbiobank.ac.uk/use-our-data/apply-for-access/
- Fees — https://www.ukbiobank.ac.uk/use-our-data/fees/
- Financial support — https://www.ukbiobank.ac.uk/use-our-data/fees/financial-support/
- Access Management System — https://ams.ukbiobank.ac.uk/ams/
- Researcher community — https://community.ukbiobank.ac.uk/hc/en-gb
- Sudlow et al. (2015) *PLoS Medicine* 12, e1001779 — https://doi.org/10.1371/journal.pmed.1001779
- Bycroft et al. (2018) *Nature* 562, 203-209 — https://doi.org/10.1038/s41586-018-0579-z
- Littlejohns et al. (2020) *Nature Communications* 11, 2624 — https://doi.org/10.1038/s41467-020-15948-9
- Backman et al. (2021) *Nature* 599, 628-634 — https://doi.org/10.1038/s41586-021-04103-z
- Julkunen et al. (2023) *Nature Communications* 14, 604 — https://doi.org/10.1038/s41467-023-36231-7
- Sun et al. (2023) *Nature* 622, 329-338 — https://doi.org/10.1038/s41586-023-06592-6
- Oh et al. (2023) *Nature* 624, 164-172 — https://doi.org/10.1038/s41586-023-06802-1

The field catalogue is published openly by UK Biobank and needs no account, but it is not
released under an open-data licence — the Showcase carries a legal notice reserving reuse
without a written licence. Download it, plan with it, and do not redistribute it.
Individual-level participant data is separate, controlled, and governed by the material
transfer agreement issued with an approved application. Cite the resource papers above and
your application reference in published work.
