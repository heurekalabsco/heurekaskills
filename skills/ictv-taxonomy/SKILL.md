---
name: ictv-taxonomy
description: Resolve a virus name to its ratified ICTV taxon and recover what it was called before. Covers the Master Species List (17,554 species, 22,670 taxa in MSL41), the Virus Metadata Resource name-to-GenBank bridge, and the ICTV ontology on OLS4 for cross-release history. Data is CC BY 4.0, so attribution is required. After the 2023 binomial rename, a pre-2024 species name is obsolete, not absent.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, virology, taxonomy, nomenclature]
covers: [ictv, virus taxonomy, virus classification, ratified taxonomy, master species list, msl, virus metadata resource, vmr, virus nomenclature, binomial nomenclature, species rename, taxon history, obsolete taxon, synonym resolution, virus species, virus genus, virus family, realm, kingdom, phylum, class, order, genome composition, ssRNA, dsDNA, retrovirus, bacteriophage, phage, exemplar isolate, genbank accession, virus abbreviation, tobacco mosaic virus, sars-cov-2, coronavirus, influenza, herpesvirus, virus common name, taxonomic proposal, taxon counts, change ledger, virus]
papers: [PMID:41410690, PMID:42126918, PMID:40711816]
access: [open]
platform: ols4
datasets: ["https://ictv.global/sites/default/files/MSL/ICTV_Master_Species_List_2025_MSL41.v1.xlsx", "https://ictv.global/sites/default/files/VMR/VMR_MSL41.v1.20260729.xlsx", "https://www.ebi.ac.uk/ols4/api/ontologies/ictv", "https://www.ebi.ac.uk/ols4/api/v2/ontologies/ictv/classes?search=Tobamovirus%20tabaci&exactMatch=true"]
allowed-tools: Read, Write, Bash
verified:
  date: 2027-01-02
  against: ICTV MSL41.v1 minor error correction of 2026-10-14 (md5 cfbe985a59872663cba01564267cbc19, 1803459 bytes) / VMR_MSL41.v1.20260729 / MSL39.v4 and MSL24.v1 for the format and key-space boundaries / EMBL-EBI OLS4 ictv ontology reporting MSL41, loaded 2026-12-18 / Python 3.13.18, pandas 3.0.5, openpyxl 3.1.5
  executed: 4
  unverified: 0
  uncounted_reason: three SKILL.md blocks read msl.xlsx or vmr.xlsx from the working directory and continue the Get the files block rather than running standalone — the MSL reader, the change-ledger reader and the VMR name resolver
---

# ICTV virus taxonomy

The [International Committee on Taxonomy of Viruses](https://ictv.global/) is the body that
**ratifies** virus taxonomy. This skill answers one question well: *what is this virus,
officially, today, and what was it called yesterday.*

**The data is published under CC BY 4.0** — site-wide on `ictv.global` and on each release's
Zenodo deposit, which is typed as a dataset and carries `cc-by-4.0`. Commercial use is
permitted; **attribution is required**, so any figure, table or derived file you publish from
these releases must credit ICTV and name the release. The `license:` in this page's
frontmatter is the licence of *this documentation*, not of the data.

## What it is not

Three registry skills touch virus names and they answer different questions. Reach for the
right one:

- **`ncbi-datasets`** serves NCBI Taxonomy — a pragmatic classification that keeps
  unratified and colloquial names as nodes. Better if you want sequences.
- **`bv-brc`** serves viral genomes under its own taxonomy. Better if you want genomes.
- **this skill** serves the ratified taxonomy **and the change ledger**, which neither of
  the others carries.

If the question is "give me the genomes for this virus", use one of the first two. The
reason to come here is that a taxon was **renamed** and you need to know it.

## Why this is needed at all

ICTV moved virus species to binomial Latinised names, and MSL41 alone renamed 144 species,
abolished 11, merged 2 and moved 108. So **a species name from a paper published before 2024
is probably not a name in the current release.** Tobacco mosaic virus is now
*Tobamovirus tabaci*. The identifier that survives the rename, `ICTV_ID`, exists in neither
the NCBI nor the BV-BRC key space.

## The two files, and the ontology

| source | what it carries | size |
|---|---|---|
| **Master Species List (MSL)** | every ratified species with its full rank lineage, a cross-release `ICTV_ID`, genome composition, and the proposal that justified its last change. MSL41 — 17,554 species, 22,670 taxa. | 1.8 MB |
| **Virus Metadata Resource (VMR)** | one exemplar isolate per species plus additional isolates — 19,285 rows for MSL41 — with common names, abbreviations, isolate designations and GenBank accessions. This is the bridge from a colloquial name to a ratified taxon. | 3.9 MB |
| **ICTV ontology on EMBL-EBI OLS4** | every release MSL10 to MSL41 as one ontology, with obsolete taxa retained under a stable curie. This is the only route to cross-release history. | API |

**The entire corpus is under 6 MB.** Download both spreadsheets and work locally; there is no
query API over them and no reason to want one.

## What you need

`pandas` and `openpyxl`, both on the package index. No key, no account, no registration and
no click-through anywhere — all of the roughly fifty calls behind this page were made with a
plain HTTPS client.

```bash
pip install pandas openpyxl
```

## Get the files

Both spreadsheets have a "current" alias that answers `307` with the dated filename:

```bash
# MSL -> ICTV_Master_Species_List_2025_MSL41.v1.xlsx   (1,803,459 bytes)
curl -sSL -o msl.xlsx https://ictv.global/msl/current
# VMR -> VMR_MSL41.v1.20260729.xlsx                     (3,879,426 bytes)
curl -sSL -o vmr.xlsx https://ictv.global/vmr/current
md5sum msl.xlsx vmr.xlsx
```

Every historical release stays retrievable at a stable path under
`https://ictv.global/sites/default/files/MSL/` and `.../VMR/`. There is **no manifest or index
API** — scrape the link list off `/msl` and `/vmr`, or follow the `307`. Do not guess a
filename: the VMR series skips `MSL39.v3` entirely, and a guessed name answers `404`.

### Pin by DOI or digest, never by filename

This is the trap that will cost you a reproducibility claim. The MSL `Version` sheet carries
**two blocks both labelled `Version: 1`**:

| date | change | DOI | bytes |
|---|---|---|---|
| 2026-03-20 | Original release | `10.5281/zenodo.19154110` | 1,803,176 |
| 2026-10-14 | Minor error correction | `10.5281/zenodo.23376199` | 1,803,459 |

`ictv.global` serves the **later** one under the same URL and the same filename
`ICTV_Master_Species_List_2025_MSL41.v1.xlsx`. The version number did not increment and the
filename did not change. Two different files, one name.

So read the release out of **the file's own `Version` sheet**, take the last block, and record
its DOI. The correction is visible in the data: it changed
`Orthoflavivirus mediterranense` from a split to a new species, so in the corrected file that
species reads `Last Change == 'New,'`.

**Do not key release selection on Zenodo's `metadata.version`.** Record `23376199` reports
`"Version MSL40.v1 (minor non-taxonomy update, October 14, 2026)"` while the only file it
carries is the **MSL41** spreadsheet. The concept DOI `10.5281/zenodo.15042255` resolves to
the latest deposit, but its version listing is not served (`404`), so you cannot enumerate the
release-to-DOI mapping from Zenodo alone.

Zenodo's API is also intermittently unavailable — plan for a retry, and never let a Zenodo
failure read as "the release is wrong".

## Read the MSL

```python
import pandas as pd

msl = pd.read_excel("msl.xlsx", sheet_name="MSL")
print(len(msl), "rows;", msl["Species"].nunique(), "species;", msl["ICTV_ID"].nunique(), "ids")

row = msl.loc[msl["ICTV_ID"] == "ICTV19710322"].iloc[0]
print(row["Species"], "|", row["Genus"], "|", row["Family"], "|", row["Genome"])
print("last change:", repr(row["Last Change"]), "in MSL", row["MSL of Last Change"])
print("proposal:", row["Proposal for Last Change "])
```

On the corrected MSL41 that prints 17,554 rows, 17,554 species and 17,554 ids, then
`Tobamovirus tabaci | Tobamovirus | Virgaviridae | ssRNA(+)`, `last change: 'Renamed,' in MSL
39`, and the proposal filename.

Four things in that snippet are deliberate:

- **`Last Change` values carry a trailing comma and are multi-valued.** The MSL41 spellings
  include `'New,'`, `'Renamed,'`, `'Moved,'`, `'Renamed,Moved,'` and
  `'Renamed,Promoted,'`. **`== 'Renamed'` never matches anything.** Split on the comma and
  test membership.
- **`'Proposal for Last Change '` has a trailing space** in MSL39, MSL40 and MSL41 alike.
  Strip your column names or spell it exactly.
- **Row count is not species count.** Corrections blank rows rather than deleting them, so
  `len(df)` over-reports on a corrected release. The `Taxon Counts` sheet carries the
  authoritative figure — for MSL41, a `Species` row reading 16,213 at MSL40 and **17,554** at
  MSL41. Reconcile against it rather than trusting a row count.
- **Pandas and openpyxl disagree about how long a sheet is.** On the change sheet below,
  `openpyxl`'s `max_row` reports 4,496 because the sheet is formatted far past its data;
  `pandas` trims to the 176 real rows. If you read cells directly, you will walk 4,319 empty
  rows and may conclude the change set is 25x larger than it is.

### The rank columns, and the one safe way to get a genus

The lineage spans `Realm` through `Subgenus`, and the sub-ranks are mostly empty — on MSL41
`Subrealm`, `Subkingdom` and `Subclass` hold nothing at all. Handle `NaN` at every rank.

All 17,554 species names **are** prefixed by their genus plus a space, and no `Genus` cell is
empty, so prefix-matching against the `Genus` column is safe. **Splitting a species name on
whitespace is not**: binomial does not mean two Latin words, and MSL41 carries
`Dhillonvirus dv 101114BS4`.

## The change ledger

```python
import pandas as pd

chg = pd.read_excel("msl.xlsx", sheet_name="Taxa Renamed or Abolished")
print(list(chg.columns))
print(len(chg), "rows;", chg["Change"].value_counts().to_dict())
renamed = chg.loc[chg["Change"].str.contains("Renamed", na=False)]
print(renamed[["ICVD_ID", "Rank", "Old Name", "New Name"]].head(3).to_string())
```

Three things bite here:

- **The id column is misspelled `ICVD_ID`.** A lookup keyed on `ICTV_ID`, the MSL sheet's
  own spelling, silently finds nothing.
- **`Old Name` and `New Name` are semicolon-joined full lineages**, not bare names.
- **The sheet name carries the release number and changes every year.** MSL39.v4 names it
  `'Taxa Renamed in MSL39'`; MSL41.v1 names it `'Taxa Renamed or Abolished'`. The VMR data
  sheet moves the same way — `'VMR MSL39'` then `'VMR MSL41'`. Address sheets by prefix or
  index, never by a hard-coded full name.

Unlike the MSL sheet's `Last Change`, this sheet's `Change` values carry **no** trailing
comma: `'Renamed'`, `'Renamed,Moved'`, `'Abolished'`, `'Renamed,Promoted'`. The two sheets
spell the same concept differently, which is why the snippet above uses a substring test.

The 176 rows reconcile exactly to the `Taxon Counts` sheet's `Total Taxa` row — 102 + 57 + 3
renamed is 162, and 14 abolished. If your count of this sheet is in the thousands, you read it
with `openpyxl` and walked the padding.

## Resolve a colloquial name through the VMR

This is the path most readers actually want, and the common name is **not** a taxonomic key in
three separate ways. All three are live in MSL41:

- **Not unique.** 19,285 rows carry 19,056 distinct names; 126 names occur more than once, and
  `African swine fever virus` occurs 20 times.
- **Many-to-one onto species.** Four different names sit under
  `Betacoronavirus pandemicum`.
- **Not present as you would write it.** The string `SARS-CoV-2` occurs **zero** times in
  `Virus name(s)` — it lives only in the abbreviation column. The names are lowercase, so
  `== 'Tobacco mosaic virus'` fails against the stored `'tobacco mosaic virus'`. And the
  SARS-CoV-2 name cell **ends in a U+00A0 no-break space**, which no amount of `.strip()`
  with default arguments will remove in every runtime you might use.

So: case-fold, normalise Unicode whitespace, and search the abbreviation column too. 415 name
cells hold several names separated by `;`.

```python
import pandas as pd, unicodedata

vmr = pd.read_excel("vmr.xlsx", sheet_name="VMR MSL41")

def norm(s):
    """Case-fold and collapse every Unicode space, U+00A0 included."""
    s = unicodedata.normalize("NFKC", str(s))
    return " ".join(s.split()).casefold()

def resolve(query):
    """Every ratified species a colloquial name or abbreviation points at."""
    q = norm(query)
    names = vmr["Virus name(s)"].map(norm)
    abbrs = vmr["Virus name abbreviation(s)"].map(norm)
    hit = vmr.loc[
        names.str.split("; ").map(lambda parts: q in parts)
        | abbrs.str.split("; ").map(lambda parts: q in parts)
    ]
    return sorted(set(zip(hit["Species"], hit["ICTV_ID"])))

for q in ("SARS-CoV-2", "tobacco mosaic virus", "African swine fever virus"):
    print(f"{q:28} -> {resolve(q)}")
```

`SARS-CoV-2` resolves through the abbreviation column to
`('Betacoronavirus pandemicum', 'ICTV20040588')`, and `tobacco mosaic virus` to
`('Tobamovirus tabaci', 'ICTV19710322')` — the name the MSL no longer carries, reached
without touching the ontology.

**`Virus GENBANK accession` holds accession numbers, not sequence data.** Fetch the sequences
from INSDC separately; ICTV is the authority for the name, not a sequence archive.

## Cross-release history through OLS4

The spreadsheets cannot join across releases, because **`ICTV_ID` first appears in MSL40**.
MSL39.v4 and earlier carry a `Taxon History URL` column instead, whose value is the literal
string `ictv.global=202308643`. So you **cannot** join MSL39-or-earlier to MSL41 by `ICTV_ID`
from the spreadsheets alone. The ontology is the bridge: it holds every release under one
curie.

```bash
# What the ontology is, and which release it reflects.
curl -sS "https://www.ebi.ac.uk/ols4/api/ontologies/ictv" \
  | python3 -c "import json,sys; d=json.load(sys.stdin); c=d['config']; print(c['version'], d['numberOfTerms'], d['loaded'])"

# A current name resolves; the pre-2024 name does not, until obsolete entities are included.
B="https://www.ebi.ac.uk/ols4/api/v2/ontologies/ictv/classes"
for args in "search=Tobamovirus%20tabaci&exactMatch=true" \
            "search=Tobacco%20mosaic%20virus&exactMatch=true" \
            "search=Tobacco%20mosaic%20virus&exactMatch=true&includeObsoleteEntities=true"; do
  printf "%s -> " "$args"
  curl -sS "$B?$args" | python3 -c "import json,sys; print(json.load(sys.stdin)['totalElements'])"
done
```

That prints `MSL41 195344 …`, then `1`, `0`, `38`. All 38 obsolete classes carry the curie
`ICTV19710322` — the same taxon, under its former name, across the releases that used it.

**`numberOfTerms` is 195,344 and that is not a count of viruses.** It counts class *versions*
across MSL10 to MSL41. The current taxonomy is 22,670 taxa. Reading it as "number of virus
taxa" is wrong by about nine-fold. Default OLS page size is 20, so page explicitly.

`allowDownload` is `false`, so the ontology cannot be pulled whole through OLS. OLS also tracks
a floating "latest" pointer upstream, so its view of *current* can move without notice and
there is no published guarantee tying it to an MSL release date — check `version` rather than
assuming.

### An unrecognised parameter empties the result, with status 200

This is the single most dangerous behaviour on the API, because it is indistinguishable from a
real absence:

| query | `totalElements` |
|---|---|
| `search=Tobamovirus tabaci&exactMatch=true` | 1 |
| `…&exactMatch=true&bogusParam=hello` | **0** |
| `…&exact_match=true` (snake_case) | **0** |
| `…&exactMatch=true&includeObsolete=true` (wrong flag name) | **0** |

Every one of those returns HTTP **200** with no error. OLS v2 appears to treat an unknown
parameter as an extra property filter. The realistic failure is mistyping the camelCase flag
meant to **widen** the search — you get zero rows and read it as "this virus is not in ICTV".

**Assert a known-present control on every query shape before you trust a zero.**
`Tobamovirus tabaci` with `exactMatch=true` must return 1. The `## Try it` block below does
exactly this, and you should copy the pattern.

Relatedly: unknown ids return 200-with-zero on *search* endpoints but `404` on *IRI*
endpoints, and a **misspelled ontology name returns 200 with an empty catalogue**. Resolve by
IRI when you need a bad id to be distinguishable from a true absence. The ontology id itself is
case-insensitive, so that much is safe.

## Traps

- **Two identifiers, and the release-scoped one is hidden in a formula.** `ICTV_ID` is stable
  across releases. The `taxnode_id` the taxonomy browser needs is release-scoped and is **not a
  column** — it appears only inside the `HYPERLINK()` formula behind the `ICTV_ID` cell, which
  `pandas` never shows you because it reads the cached value. Load with
  `openpyxl.load_workbook(path)` and read the cell's formula to recover it. **You cannot derive
  it**: the plausible rule "release year plus the last five digits of `ICTV_ID`" fails, and
  `ICTV19710322` has taxnode `202505447`. The four-digit run inside `ICTV_ID` is the year the
  taxon was created, not the current release.
- **The taxonomy browser returns 200 for a taxon that does not exist**, and renders its
  lineage table client-side. Use the spreadsheets or OLS, not the browser.
- **Pre-2015 releases are a different file format.** MSL30 onward are `.xlsx`; MSL23 (2005) to
  MSL29 (2014) are legacy BIFF `.xls`, and `openpyxl` raises `InvalidFileException` on them.
  Reading those needs a BIFF reader, which is a different dependency.
- **`robots.txt` disallows `/search/` and `/search?`**, covering ICTV's own Find-the-Species
  and TaxaBLAST web tools. It does not disallow `/sites/default/files/` or `/taxonomy/`, so the
  spreadsheet downloads are in bounds. There is no `Crawl-delay`.
- **OLS4 latency is unstable.** Repeated calls to the same endpoint answered in well under a
  second and also took tens of seconds, with no rate-limit headers and no `Retry-After`. A
  30-second client timeout will fail intermittently against a healthy service — allow 60 and
  retry.
- **The VMR `Version` sheet carries a named maintainer's personal email address.** Do not
  propagate it into generated output, logs, issues or requests. Read the data sheet, not the
  whole workbook, when you are producing anything a third party will see.

## Try it

**Data.** The two current ICTV releases and the EMBL-EBI OLS4 `ictv` ontology, all open and
without a key: `ICTV_Master_Species_List_2025_MSL41.v1.xlsx` (1,803,459 bytes, md5
`cfbe985a59872663cba01564267cbc19`, the 2026-10-14 minor error correction) and
`VMR_MSL41.v1.20260729.xlsx` (3,879,426 bytes). Published CC BY 4.0. Confirmed reachable
2027-01-02; the block downloads about 5.7 MB and ran in 13 seconds.

It ends by printing how many checks ran and how many failed, and exits non-zero if any failed
**or if none ran**. Read the last line — `32 checks ran, 0 failed` on 2027-01-02 — rather than
the absence of the word FAIL.

**Invariants** (a failure means this page is wrong). The MSL's row count, distinct species and
distinct `ICTV_ID` are all equal and agree with the `Taxon Counts` sheet's own `Species` total
for MSL41. Every species name is prefixed by its `Genus` plus a space and no `Genus` cell is
empty. Every `Last Change` value ends in a comma, so an equality test against `'Renamed'`
matches nothing, while the change sheet's own `Change` values end in no comma — the two sheets
really do spell it differently. The change sheet's id column is spelled `ICVD_ID` and not
`ICTV_ID`, and its renamed and abolished rows reconcile to the `Taxon Counts` `Total Taxa` row.
`ICTV19710322` is `Tobamovirus tabaci`, last changed in MSL39, and its `taxnode_id` is
recoverable only from the cell formula and is not the value the year-plus-suffix rule predicts.
In the VMR, `SARS-CoV-2` appears zero times in `Virus name(s)`, resolves through the
abbreviation column to `Betacoronavirus pandemicum`, and its name cell ends in U+00A0. On OLS4,
the known-present control returns exactly 1, the pre-binomial name returns 0 until obsolete
entities are included and then returns a non-zero count whose classes all carry the curie
`ICTV19710322` and are all obsolete, and **each of the three malformed query shapes returns 200
with zero** — that last group is the page's central warning and is asserted, not reported.

**Observed values** — printed and not asserted, because they are ICTV's and EBI's to change:
17,554 species and 22,670 taxa; the `Last Change` spelling histogram; 176 change rows over 162
renamed and 14 abolished; 19,285 VMR rows with 19,056 distinct names of which 126 repeat; 38
obsolete classes for the former tobacco mosaic virus name; `numberOfTerms` 195,344 and the
ontology reporting `MSL41` loaded 2026-12-18. Dated 2027-01-02, and a mismatch is drift to
investigate rather than a failure — a new release is expected to move every one of them.

**Run.** In an empty directory:

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
curl -sSL --retry 3 -o msl.xlsx https://ictv.global/msl/current || exit 1
curl -sSL --retry 3 -o vmr.xlsx https://ictv.global/vmr/current || exit 1
cat > ictv_check.py <<'PY'
"""Check this page's claims against the live ICTV releases and the OLS4 ontology."""
import hashlib, json, re, unicodedata, urllib.request
import openpyxl, pandas as pd

OLS = "https://www.ebi.ac.uk/ols4/api"
CLASSES = f"{OLS}/v2/ontologies/ictv/classes"
CONTROL = "Tobamovirus tabaci"          # must be present: the guard against silent zeros
TMV_ID = "ICTV19710322"                 # tobacco mosaic virus, across every release
ran = failed = 0


def check(label, ok):
    """Record one assertion. Never raises, so every check in the file runs."""
    global ran, failed
    ran += 1
    if not ok:
        failed += 1
    print(f"  {'ok  ' if ok else 'FAIL'}  {label}")


def get(url, timeout=60):
    """OLS4 latency is unstable; 60s is the documented floor, not generosity."""
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as fh:
        return json.load(fh)


def total(query):
    return get(f"{CLASSES}?{query}")["totalElements"]


def norm(s):
    s = unicodedata.normalize("NFKC", str(s))
    return " ".join(s.split()).casefold()


# ---------------------------------------------------------------- the release
digest = hashlib.md5(open("msl.xlsx", "rb").read()).hexdigest()
ver = pd.read_excel("msl.xlsx", sheet_name="Version", header=None)
blocks = [r for _, row in ver.iterrows()
          for r in [[str(x) for x in row.tolist() if str(x) not in ("nan", "NaT")]] if r]
dois = [b[1] for b in blocks if b and b[0].startswith("DOI")]
print(f"\nMSL md5 {digest}; Version sheet declares {len(dois)} release block(s): {dois}")
check("the Version sheet carries more than one block, so the filename cannot identify the file",
      len(dois) > 1)

# ------------------------------------------------------------------- MSL sheet
msl = pd.read_excel("msl.xlsx", sheet_name="MSL")
counts = pd.read_excel("msl.xlsx", sheet_name="Taxon Counts", header=None)
rows = [[x for x in row.tolist()] for _, row in counts.iterrows()]
species_row = next(r for r in rows if "Species" in [str(x) for x in r])
taxa_row = next(r for r in rows if "Total Taxa" in [str(x) for x in r])
declared_species = int([x for x in species_row if isinstance(x, (int, float))][-1])
declared_taxa = int([x for x in taxa_row if isinstance(x, (int, float))][-1])

print(f"\nMSL: {len(msl)} rows | {msl['Species'].nunique()} species | "
      f"{msl['ICTV_ID'].nunique()} ids | Taxon Counts says {declared_species} species, "
      f"{declared_taxa} taxa")
check("row count, distinct species and distinct ICTV_ID all agree",
      len(msl) == msl["Species"].nunique() == msl["ICTV_ID"].nunique())
check("the MSL sheet agrees with the Taxon Counts sheet's own species total",
      len(msl) == declared_species)
check("Taxon Counts reports more taxa than species, the sub-species ranks being the rest",
      declared_taxa > declared_species)

genus_prefixed = sum(str(s).startswith(str(g) + " ")
                     for s, g in zip(msl["Species"], msl["Genus"]))
check("every species name is prefixed by its genus plus a space",
      genus_prefixed == len(msl))
check("no Genus cell is empty", int(msl["Genus"].isna().sum()) == 0)
multiword = [s for s in msl["Species"].astype(str) if len(s.split()) > 2]
print(f"  species names with more than two tokens: {len(multiword)} e.g. {multiword[:1]}")
check("binomial does not mean two tokens, so splitting on whitespace is unsafe",
      len(multiword) > 0)

hist = msl["Last Change"].value_counts()
print(f"\nLast Change spellings: {dict(list(hist.items())[:5])}")
check("every Last Change value ends in a comma",
      all(str(v).endswith(",") for v in msl["Last Change"].dropna().unique()))
check("so an equality test against 'Renamed' matches nothing",
      int((msl["Last Change"] == "Renamed").sum()) == 0)
check("the proposal column name carries a trailing space",
      "Proposal for Last Change " in msl.columns)

# --------------------------------------------------------------- change ledger
chg = pd.read_excel("msl.xlsx", sheet_name="Taxa Renamed or Abolished")
wb = openpyxl.load_workbook("msl.xlsx", read_only=True)
padded = wb["Taxa Renamed or Abolished"].max_row
wb.close()
renamed = int(chg["Change"].str.contains("Renamed", na=False).sum())
abolished = int((chg["Change"] == "Abolished").sum())
print(f"\nchange sheet: pandas {len(chg)} rows, openpyxl max_row {padded}; "
      f"{renamed} renamed, {abolished} abolished; columns {list(chg.columns)}")
check("the id column is misspelled ICVD_ID", "ICVD_ID" in chg.columns)
check("and the MSL sheet's own spelling is absent from it", "ICTV_ID" not in chg.columns)
check("openpyxl sees formatted padding that pandas trims away", padded > len(chg) + 1)
check("renamed plus abolished accounts for every row", renamed + abolished == len(chg))
check("this sheet's Change values carry no trailing comma",
      not any(str(v).endswith(",") for v in chg["Change"].dropna().unique()))
check("Old Name is a semicolon-joined lineage, not a bare name",
      chg["Old Name"].astype(str).str.contains(";").any())

# -------------------------------------------------------- the worked TMV taxon
row = msl.loc[msl["ICTV_ID"] == TMV_ID].iloc[0]
wb = openpyxl.load_workbook("msl.xlsx")          # formulas, not cached values
ws = wb["MSL"]
idcol = [c.value for c in ws[1]].index("ICTV_ID") + 1
formula = next(str(ws.cell(row=r, column=idcol).value)
               for r in range(2, ws.max_row + 1)
               if TMV_ID in str(ws.cell(row=r, column=idcol).value))
wb.close()
taxnode = re.search(r"taxnode_id=(\d+)", formula).group(1)
naive = f"{2025}{TMV_ID[-5:]}"
print(f"\n{TMV_ID}: {row['Species']} ({row['Genus']}, {row['Family']}, {row['Genome']}) "
      f"last change {row['Last Change']!r} in MSL {row['MSL of Last Change']}; "
      f"taxnode {taxnode}, year-plus-suffix rule would predict {naive}")
check(f"{TMV_ID} is Tobamovirus tabaci", row["Species"] == "Tobamovirus tabaci")
check("its last change was a rename", "Renamed" in str(row["Last Change"]))
check("taxnode_id is recoverable only from the cell formula", taxnode.isdigit())
check("and is not what the year-plus-suffix rule predicts", taxnode != naive)

# ------------------------------------------------------------------ VMR naming
vmr = pd.read_excel("vmr.xlsx", sheet_name="VMR MSL41")
names, abbrs = vmr["Virus name(s)"], vmr["Virus name abbreviation(s)"]
hit = vmr.loc[abbrs.map(norm).str.split("; ").map(lambda p: "sars-cov-2" in p)]
raw = str(hit.iloc[0]["Virus name(s)"])
dupes = int((names.astype(str).value_counts() > 1).sum())
print(f"\nVMR: {len(vmr)} rows | {names.nunique()} distinct names | {dupes} names repeat | "
      f"SARS-CoV-2 -> {hit.iloc[0]['Species']} ({hit.iloc[0]['ICTV_ID']})")
check("'SARS-CoV-2' never appears in Virus name(s)",
      int(names.astype(str).str.contains("SARS-CoV-2").sum()) == 0)
check("it resolves through the abbreviation column instead", len(hit) == 1)
check("and that name cell ends in a U+00A0 no-break space", raw.endswith("\u00a0"))
check("names are stored lowercase, so a capitalised equality test fails",
      int((names == "Tobacco mosaic virus").sum()) == 0
      and int((names == "tobacco mosaic virus").sum()) == 1)

# --------------------------------------------------------------------- OLS4
ont = get(f"{OLS}/ontologies/ictv")
control = total(f"search={CONTROL.replace(' ', '%20')}&exactMatch=true")
former = total("search=Tobacco%20mosaic%20virus&exactMatch=true")
with_obs = total("search=Tobacco%20mosaic%20virus&exactMatch=true&includeObsoleteEntities=true")
page = get(f"{CLASSES}?search=Tobacco%20mosaic%20virus&exactMatch=true"
           "&includeObsoleteEntities=true&size=50")
curies = {e.get("curie") for e in page.get("elements", [])}
print(f"\nOLS4 ictv: version {ont['config']['version']}, {ont['numberOfTerms']} class versions, "
      f"loaded {ont['loaded'][:10]}; control {control}, former name {former}, "
      f"with obsolete {with_obs}")
check("the known-present control returns exactly one class", control == 1)
check("the pre-binomial name returns nothing until obsolete entities are included",
      former == 0 and with_obs > 0)
check("every obsolete class is the same taxon under its former name", curies == {TMV_ID})
check("and all of them are flagged obsolete",
      all(e.get("isObsolete") for e in page.get("elements", [])))
check("numberOfTerms counts class versions, not taxa, so it far exceeds the live taxonomy",
      ont["numberOfTerms"] > declared_taxa * 5)

bogus = {
    "an unknown parameter": f"search={CONTROL.replace(' ', '%20')}&exactMatch=true&bogusParam=hello",
    "a snake_case flag": f"search={CONTROL.replace(' ', '%20')}&exact_match=true",
    "a mistyped obsolete flag": f"search={CONTROL.replace(' ', '%20')}&exactMatch=true&includeObsolete=true",
}
print()
for label, q in bogus.items():
    check(f"{label} silently empties the result, with status 200", total(q) == 0)

print(f"\n{ran} checks ran, {failed} failed")
if ran == 0:
    raise SystemExit("no checks ran")
if failed:
    raise SystemExit(f"{failed} of {ran} checks failed")
PY
python3 ictv_check.py
```

**Expect.** The last line reads `32 checks ran, 0 failed`. The `Version` sheet line shows two
DOI blocks, which is what makes the filename insufficient; the OLS4 line shows the control at
1, the former name at 0 and 38 with obsolete entities included; and the final three checks
confirm that all three malformed queries answer 200 with zero rows.

A failure in the malformed-query group would be **good news about OLS4** and bad news about
this page — it would mean the API started rejecting unknown parameters, and the warning above
should then be rewritten rather than deleted, because every client written against today's
behaviour carries the control query for a reason.

## Sources

- [ICTV](https://ictv.global/) — the taxonomy, the releases and the site-wide CC BY 4.0
  statement.
- [Master Species List](https://ictv.global/msl) and
  [Virus Metadata Resource](https://ictv.global/vmr) — the two spreadsheets and their release
  histories.
- [ICTV on Zenodo](https://doi.org/10.5281/zenodo.15042255) — the per-release deposits, typed
  as datasets and carrying the `cc-by-4.0` grant that covers the files themselves.
- [OLS4 `ictv` ontology](https://www.ebi.ac.uk/ols4/ontologies/ictv) — every release MSL10 to
  MSL41 under stable curies.
