---
name: dbgap
description: Find controlled-access human cohorts in the dbGaP study catalogue by disease, cohort name or assay, and build a table on disk of accessions, versions, study design, subject counts, consent codes and their data use limitations, and the access policy. Delivers study metadata only — the individual-level genotypes and phenotypes stay behind an application this skill cannot make.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.2.0
tags: [dbgap, controlled-access, gwas, human-genetics, public-data]
covers: [dbgap, phs accession, controlled access, data access committee, consent groups, GRU, HMB, data use limitation, data use certification, research use statement, genotype, phenotype, gwas, whole genome sequencing, whole exome sequencing, longitudinal cohort, case-control, aging, InCHIANTI, BLSA, SardiNIA, Framingham, Million Veteran Program, macular degeneration, cataract, Alzheimer disease, frailty, sarcopenia, DNA methylation, serum iron]
papers: [PMID:17898773, PMID:24297256, PMID:11129752, PMID:19880490, PMID:19303062, PMID:10588299]
access: [open, controlled]
datasets: [https://ftp.ncbi.nlm.nih.gov/dbgap/studies/phs000215/phs000215.v2.p1/GapExchange_phs000215.v2.p1.xml, https://ftp.ncbi.nlm.nih.gov/dbgap/studies/phs000001/phs000001.v3.p1/pheno_variable_summaries/phs000001.v3.pht002477.v1.p1.AREDS_Subject.var_report.xml]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-17
  against: dbGaP public study tree read 2026-12-17 (3481 study directories, 3385 catalogued) / dbGaP FHIR API x1, FHIR 4.0.1 / dbGaPEx2.1.5 exchange schema / E-utilities esearch and einfo JSON 0.3 against db=gap, whose index was built 2024-09-20 / Python 3.13.18, standard library only / curl 8.5.0 / every block run across 18 studies — phs000001 phs000007 phs000200 phs000215 phs000282 phs000313 phs000338 phs000342 phs000401 phs000424 phs000853 phs001290 phs001489 phs001672 phs004081 phs004526 phs004771 and a nonexistent phs
  executed: 9
  unverified: 0
---
# dbGaP — the NCBI Database of Genotypes and Phenotypes

dbGaP holds individual-level human genotype and phenotype data — GWAS arrays, exomes,
genomes, methylation, and the deep phenotype tables that go with them — from 3,481 studies
with a public directory as of 2026-12-17. The individual-level files sit behind a written
application to a Data Access Committee. Aggregate genomic summary results are treated
separately by NIH policy and are not always gated the same way, but a study can be marked
GSR-restricted and some are, so do not assume either way from the accession.

**What this skill gets you is a catalogue, not data.** It reads the public study metadata
and puts a table on disk — what each study is, how many subjects, which consent groups
exist and what each one permits, which committee decides, and what an application would
commit you to. That is enough to decide whether a study can answer your question before
anyone spends a month on paperwork.

**This skill cannot obtain access and does not promise it.** It never requests a
controlled file. The application is made by a named person at an institution, and the
attestations in it are theirs — see *Requesting access* at the end for where the line sits.

**Read the consent groups before you read anything about applying.** The binding
constraint on a dbGaP study is almost never the committee; it is the consent the subjects
signed. A study consented for eye disease only cannot answer a question about metabolism
*after* access is granted. Getting that ordering backwards is how somebody spends three
months to reach data that was never eligible.

## Do not start with E-utilities — it lies quietly

dbGaP **is** an E-utilities database: `db=gap` is served, carries 43 searchable fields, and
`study[DISC]` narrows a search to studies rather than the datasets, variables, documents and
analyses a bare term matches. What makes it worth its own section is that the index **lags the
public study tree**. A search returns **HTTP 200** and a plausible list that silently omits
studies whose directories are live, and nothing in the response says so.

```bash
EU=https://eutils.ncbi.nlm.nih.gov/entrez/eutils

# E-utilities allows three requests a second without an API key. Over that it answers HTTP 429
# whose body is {"error":"API rate limit exceeded"} with NO esearchresult key at all, so pace
# the calls and never index into the result blind.
es() { sleep 0.5; curl -s "$EU/esearch.fcgi?db=gap&term=$1&retmode=json&retmax=0"; }
n_of() { python3 -c "import json,sys; d=json.load(sys.stdin); r=d.get('esearchresult'); print(r['count'] if r else 'REQUEST FAILED '+repr(d.get('error')))"; }

# `gap` IS served. einfo reports the index size and when it was last built.
sleep 0.5; curl -s "$EU/einfo.fcgi?db=gap&retmode=json" | python3 -c \
  "import json,sys; d=json.load(sys.stdin)['einforesult']['dbinfo']; d=d[0] if isinstance(d,list) else d; print('db=gap:', d['count'], 'records, index built', d['lastupdate'], '-', len(d['fieldlist']), 'fields')"

# A bare term search mixes object types; the Discriminator field restricts it to studies.
echo "aging: $(es aging | n_of) records of every object type"
echo "aging AND study[DISC]: $(es 'aging+AND+study%5BDISC%5D' | n_of) studies"

# The quiet failure: studies live on the tree that the index has never heard of.
for ACC in phs001290 phs004081; do
  N=$(es "$ACC%5BSTID%5D" | n_of)
  curl -s -o /dev/null -w "$ACC: indexed=$N  tree=HTTP %{http_code}\n" \
    "https://ftp.ncbi.nlm.nih.gov/dbgap/studies/$ACC/"
done

# A wrong FIELD name: HTTP 200, zero hits, and the complaint is in errorlist, not ERROR.
es 'aging+AND+study%5BFILT%5D' | python3 -c \
  "import json,sys; r=json.load(sys.stdin)['esearchresult']; print('study[FILT]:', r['count'], 'hits, phrasesnotfound', r['errorlist']['phrasesnotfound'])"

# A wrong DATABASE name: HTTP 200 with the error in the body, as it has always been.
sleep 0.5; curl -s "$EU/esearch.fcgi?db=notadb&term=aging&retmode=json" | grep -o '"ERROR":"[^"]*"'
```

Run 2026-12-17:

```
db=gap: 363717 records, index built 2024/09/20 09:36 - 43 fields
aging: 22585 records of every object type
aging AND study[DISC]: 95 studies
phs001290: indexed=0  tree=HTTP 200
phs004081: indexed=0  tree=HTTP 200
study[FILT]: 0 hits, phrasesnotfound ['study[FILT]']
"ERROR":"Invalid db name specified: notadb"
```

`lastupdate` is the figure to read first: the index was last built in September 2024, so a
study released since then is not in it. Taking 40 study directories evenly across the tree on
2026-12-17, 16 were indexed and 24 were not — so searching `db=gap` and reporting what comes
back understates the catalogue by more than half. Treat the study tree below as the catalogue,
and `db=gap` as a text search over studies you then confirm against the tree.

The shapes around that are worth knowing, because the same request hides four different
failures. A wrong **database** name puts an `ERROR` key in the body of a 200. A wrong **field**
name returns `count: 0` with the phrase in `errorlist.phrasesnotfound` and no `ERROR` key at
all. Over three requests a second without an API key you get **HTTP 429** whose body is
`{"error":"API rate limit exceeded"}` and carries no `esearchresult` key, which is why the
block above paces itself and reads the count defensively — a bare `d["esearchresult"]["count"]`
raises `KeyError` on the fourth rapid call, intermittently, which is the worst way to find out.
And a correct query against a stale index returns none of those. **Whenever an NCBI JSON
response could be empty, check `ERROR` and `errorlist`, and check the key you are about to
index exists at all, before you trust the absence of results** — that is a house pattern, not a
dbGaP quirk.

Two adjacent routes are also worth knowing:

- `db=bioproject` indexes many dbGaP studies and its records carry the `phs` accession, so
  a free-text search there is a decent way in when you only have a cohort's name.
- `db=pubmed` resolves the PMIDs a study lists (used below to confirm what a study is).


## The public study tree

The reliable, account-free route is plain HTTPS over the study directory tree.

```
https://ftp.ncbi.nlm.nih.gov/dbgap/studies/                                  all studies
https://ftp.ncbi.nlm.nih.gov/dbgap/studies/<phs>/                            its versions
https://ftp.ncbi.nlm.nih.gov/dbgap/studies/<phs>/<phs.vN.pM>/GapExchange_<phs.vN.pM>.xml
```

`GapExchange_*.xml` is the study's own metadata document, validated against the
`dbGaPEx2.1.5` schema published beside it. Alongside it, all public:

| sibling | what is in it |
|---|---|
| `pheno_variable_summaries/` | one `data_dict.xml` + one `var_report.xml` per dataset — variable names, definitions, and **N per consent group** |
| `manifest/` | a study report PDF, and one file manifest **per consent group** |
| `documents/` | a zip of the study's own documents, named by `phd` id — 48 files for `phs000001` (26 questionnaires, 11 protocols, 6 administration, 2 study descriptions, plus policy, analysis and QC). The XML's `Documents` block is what tells you which `phd` is which |
| `release_notes/` | what changed between versions |

Nothing in any of those is individual-level data. The individual-level files are not on
this tree at all.

**A study can be a child of another study, and the tree files it under the parent.**
The catalogue reports this as `NumSubStudies` — Framingham `phs000007` has 13, WHI
`phs000200` has 10, ARIC `phs000280` 9, Jackson Heart `phs000286` 8. Once a study is a
child, its own directory stops being maintained: the child gets **no `GapExchange` of its
own at all**, and its `data_dict` and `var_report` files move into the parent's
`pheno_variable_summaries/`, filenames keeping the child's accession.
`phs000007.v35.p16/pheno_variable_summaries/` holds 1,127 files named for the parent and
45 named for eleven of its children, among them
`phs000342.v23.pht004418.v7.p16.Framingham_SHARe_Subject_Phenotypes.var_report.xml` —
child accession, parent directory. The child accessions appear in the parent's free-text
description and nowhere in any element you can parse, so there is no reliable way to
enumerate children from the XML; `NumSubStudies` tells you how many to expect, and the
filenames under `pheno_variable_summaries/` tell you which. Read only the parent and you
miss the children; go looking for a child on its own and, ten times out of thirteen for
Framingham, there is nothing there.

Resolving "the current version of a study" has four traps in it, and all four bite. The
last one is the dangerous one, because the tree answers confidently and is wrong.

```python
import json, re, urllib.error, urllib.request

FTP = "https://ftp.ncbi.nlm.nih.gov/dbgap/studies"
FHIR = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1/ResearchStudy/"
vnum = lambda acc: tuple(int(n) for n in re.search(r"\.v(\d+)\.p(\d+)", acc).groups())

def versions(phs):
    """Every version directory on the tree, oldest first. Sort NUMERICALLY, not as strings."""
    html = urllib.request.urlopen(f"{FTP}/{phs}/", timeout=60).read().decode("utf-8", "replace")
    # Inside a study directory the hrefs DO have a trailing slash. At /dbgap/studies/ they do NOT.
    vs = set(re.findall(r'href="' + phs + r'\.v(\d+)\.p(\d+)/"', html))
    return [f"{phs}.v{v}.p{p}" for v, p in sorted(vs, key=lambda t: (int(t[0]), int(t[1])))]

def declared_accession(phs):
    """The accession dbGaP's own catalogue calls current. `_id` takes the BARE phs id —
    hand it `phs000401.v19.p17` and you get HTTP 200 with an empty Bundle."""
    body = urllib.request.urlopen(FHIR + "?_id=" + phs, timeout=180).read().decode("iso-8859-1")
    entry = json.loads(body).get("entry") or [{}]
    return (entry[0].get("resource", {}).get("identifier") or [{}])[0].get("value")

def metadata_url(phs, vs=None):
    """Newest GapExchange file on the tree, refused unless the tree is actually current.

    Two separate things go wrong. The newest version directory does not always hold a
    GapExchange file — some hold only release_notes/ — so walk backwards. And the tree
    does not always have the newest release at all: once a study becomes a child of a
    parent study, dbGaP stops updating its own directory and files later versions under
    the parent's accession. The tree keeps answering, twenty-three versions out of date.
    """
    want = declared_accession(phs)
    vs = versions(phs) if vs is None else vs
    if not vs:
        raise LookupError(f"{phs}: no version directory on the tree; dbGaP declares {want}")
    # Dozens of studies have a tree directory and NO catalogue record. Treating that as
    # "stale" tells a reader to go read a parent study that does not exist. The tree is the
    # only surface that has anything to say, so use it — and say so. Such a study still gets
    # the walk-back below: phs001672 has a v14.p1 directory holding no GapExchange file.
    if want is not None and vnum(vs[-1]) < vnum(want):
        raise LookupError(f"{phs}: tree stops at {vs[-1]}, dbGaP declares {want} — "
                          f"the current release is filed under the parent study")
    for ver in reversed(vs):
        url = f"{FTP}/{phs}/{ver}/GapExchange_{ver}.xml"
        try:
            urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=60)
            if want is None:
                return ver, url, "(no catalogue record; read from the tree)"
            return ver, url, "" if ver == want else f"(read from {ver}; declared {want})"
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
    raise LookupError(f"{phs}: no GapExchange XML in any version directory")

for phs in ["phs000215", "phs000424", "phs001672", "phs000401", "phs000342"]:
    vs = versions(phs)
    try:
        ver, url, note = metadata_url(phs, vs)
        print(f"{phs}  {len(vs):>2} version dirs -> {ver:<20} {note}")
    except LookupError as e:
        print(f"{phs}  {len(vs):>2} version dirs -> REFUSED: {e}")
```

Run 2026-12-17:

```
phs000215   2 version dirs -> phs000215.v2.p1      
phs000424  11 version dirs -> phs000424.v11.p2     
phs001672  14 version dirs -> phs001672.v13.p1     (no catalogue record; read from the tree)
phs000401   1 version dirs -> REFUSED: phs000401: tree stops at phs000401.v1.p1, dbGaP declares phs000401.v19.p17 — the current release is filed under the parent study
phs000342   0 version dirs -> REFUSED: phs000342: no version directory on the tree; dbGaP declares phs000342.v24.p17
```

- **`phs000424` proves the sort.** Sorted as strings, `v11` lands before `v2` and you
  silently analyse a decade-old release.
- **`phs001672` proves the walk-back, and now the missing-record path too.**
  `phs001672.v14.p1/` exists and contains only `release_notes/`, so the metadata you want is
  in `v13.p1`. As of 2026-12-17 the catalogue also returns `total: 0` for this study, so
  `declared_accession` is `None` and there is nothing to cross-check the tree against — the
  tree is the only surface with anything to say, and the walk-back still has to run.
- **The trailing slash differs by level.** At `/dbgap/studies/` the links are
  `phs000001` with no slash; inside a study they are `phs000001.v3.p1/` with one. A single
  regex for both finds nothing at one of the two levels.
- **`phs000401` and `phs000342` prove the cross-check, and this is the one that bites
  hardest.** Both are child studies of Framingham (`phs000007`). `phs000401`'s directory
  stops at `v1.p1` while dbGaP declares `v19.p17`; `phs000342` has no version directory
  at all — only `analyses/` — while dbGaP declares `v24.p17`. The current material for
  both is filed under the parent's accession, and 10 of Framingham's 13 children have no
  directory on the tree whatsoever. Without the `declared_accession` check, `phs000401`
  returns a 2011 record reading `GRU` and `NPU` for a study dbGaP now publishes as
  `HMB-IRB-MDS` and `HMB-IRB-NPU-MDS` — you would be told any research use is permitted on a
  study now restricted to health, medical and biomedical purposes, which excludes exactly the
  population-origins and ancestry work `GRU` would have allowed.
  **The IRB requirement is not what changed**, and reading it off the code letters is the
  mistake this section warns against: the 2011 record already carries `IrbRequired` and states
  in prose that "full or expedited IRB approval is required for data access" for both groups.
  The drift is in what the data may be used *for*, not in whether an IRB signs off.

The tree can also be **ahead** of the catalogue — 14 studies were, on the same sweep — which is harmless for reading metadata but means a declared subject count can belong to an older release than the var_report you just parsed. That is one of the three ways the subject-count check fails.

Swept across all 3,216 catalogued studies on 2026-08-18: the tree's newest version
disagrees with the declared accession for **44 studies**, is *behind* it for **30**, and
**4** more have no version directory at all. Twenty-eight of those 34 answer silently
with a stale record, and on **20 of the 28 the consent codes have since changed** —
`phs000090` reads `GRU` on the tree against `HMB-IRB-NPU-MDS` / `DS-CVD-IRB-NPU-MDS`
declared, `phs000462` reads `DAR` against `DS-DIAB-IRB-RD`, `phs000140` reads `T2D`
against `DS-T2D-IRB-RD`. One extra catalogue call per study is what stands between you
and a triage note that is confidently wrong about who may use the data.

One more file will tempt you and should not: `Studies_Table_Of_Contents.xml` at the root of
the tree is **not** a study catalogue. It is a listing of every file on the whole dbGaP FTP
tree — 223 MB on 2026-08-17, with no study names in it. The `.zip` beside it is not a
compressed copy of the same thing either; on 2026-08-17 the XML was rebuilt that morning
and the zip was nine months old. Use the directory index instead.

## Triage — what may this data be used for

This is the section that decides whether an application is worth making, and it comes
first for that reason.

Every dbGaP study is split into one or more **consent groups**. A group is a set of
subjects whose consent form permits a particular class of research, and it is the unit
you apply for — not the study. The codes follow a grammar:

```
ROOT [ -DISEASE ] [ -MODIFIER ]...
```

Roots seen across the catalogue on 2026-12-17, with the number of consent groups carrying
each and the gloss taken from a real `UseLimitation` string rather than from memory:

| root | groups | what its own text says |
|---|---|---|
| `GRU` | 1976 | general research purposes |
| `DS` | 1267 | disease-specific; a disease token follows — `DS-CA`, `DS-BRCA`, `DS-T2D`, `DS-STK`, `DS-CRM` (cancer research and methods), `DS-OH` (oral health) |
| `HMB` | 977 | "limited to health/medical/biomedical purposes, does not include the study of population origins or ancestry" |
| `EA` | 120 | "Exchange Area" — a study-specific group; the terms exist only in that study's text |
| `CADM` | 25 | "Research related to adult diseases and methods" |
| `HMP` | 14 | "may be used only for studies related to the human microbiome" |
| `NRUP` | — | subjects who did not consent, present for pedigree structure or as genotype controls; never applied for |

and the modifiers that stack on a root, counted on 2026-08-18 and quoted from the studies
they were read out of:

| modifier | groups | what its own text says |
|---|---|---|
| `IRB` | 898 | "Requestor must provide documentation of local IRB approval." |
| `NPU` | 681 | "Use of the data is limited to not-for-profit organizations." |
| `MDS` | 681 | "Use of the data **includes** methods development research (e.g., development of software or algorithms)." |
| `PUB` | 504 | "Requestor agrees to make results of studies using the data available to the larger scientific community." |
| `COL` | 286 | "Requestor must provide a letter of collaboration with the primary study investigator(s)." |
| `GSO` | 174 | "Use of the data is limited to genetic studies only." |

**`MDS` is the one to get right, and it is easy to get backwards.** It looks like a
restriction on methods work and it is the opposite — a *permission*. Verified 2026-08-18
against `phs000007` (`HMB-IRB-MDS`) and `phs001672` (`HMB-MDS`), both of which state that
use "includes methods development research". A triage note that reports `HMB-MDS` as
"no methods development allowed" rejects a study that would in fact have permitted the
work. Guessing from the letters is how that happens.

**Do not read a code and stop.** The authoritative text is the `UseLimitation` string in
the study's own XML and the Data Use Certification behind it, and the interesting terms are
routinely *not* in the code. `phs000007` adds, in prose only, that phenotype-only analyses
are prohibited and that the data may not be used to investigate pedigree structures. That
restriction has no letters in `HMB-IRB-MDS` at all.

Verified 2026-12-17 by sweeping the whole catalogue: **970 distinct consent codes across
3,385 studies**, with none publishing no code at all — against 949 across 3,216 studies, 19
of them silent, on 2026-08-18. This is not a short enumeration you can hardcode. On that
earlier sweep 508 studies carried more than one group and one carried 32. The tail is study-specific
and gets stranger the further out you go — some codes end in the surname of the study's
principal investigator, and their `UseLimitation` requires a documented collaboration with
that person before a request will be considered. Parse the root and the modifiers you
recognise, and treat anything else as "read the text".

Now pull the actual terms for a study:

```python
import json, re, urllib.error, urllib.request, xml.etree.ElementTree as ET

FTP = "https://ftp.ncbi.nlm.nih.gov/dbgap/studies"
FHIR = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1/ResearchStudy/"
vnum = lambda acc: tuple(int(n) for n in re.search(r"\.v(\d+)\.p(\d+)", acc).groups())

def declared_accession(phs):
    body = urllib.request.urlopen(FHIR + "?_id=" + phs, timeout=180).read().decode("iso-8859-1")
    entry = json.loads(body).get("entry") or [{}]
    return (entry[0].get("resource", {}).get("identifier") or [{}])[0].get("value")

def metadata_url(phs):
    """As in the previous section: walk back for the file, and refuse a stale tree."""
    html = urllib.request.urlopen(f"{FTP}/{phs}/", timeout=60).read().decode("utf-8", "replace")
    vs = sorted(set(re.findall(r'href="' + phs + r'\.v(\d+)\.p(\d+)/"', html)),
                key=lambda t: (int(t[0]), int(t[1])))
    want = declared_accession(phs)
    if not vs:
        raise LookupError(f"{phs}: no version directory on the tree")
    # want is None for a study with no catalogue record at all; vnum(None) raises TypeError.
    if want is not None and vnum(f"{phs}.v{vs[-1][0]}.p{vs[-1][1]}") < vnum(want):
        raise LookupError(f"{phs}: tree has nothing at or after {want}, which dbGaP "
                          f"declares current — read the parent study instead")
    for v, p in reversed(vs):
        ver = f"{phs}.v{v}.p{p}"
        url = f"{FTP}/{phs}/{ver}/GapExchange_{ver}.xml"
        try:
            urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=60)
            return ver, url
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
    raise LookupError(f"{phs}: no GapExchange XML in any version directory")

def triage(phs):
    ver, url = metadata_url(phs)
    study = ET.fromstring(urllib.request.urlopen(url, timeout=180).read()).find(".//Study")
    cfg, aa = study.find("Configuration"), study.find("AuthorizedAccess")

    # Consent groups appear in TWO places and EITHER can be missing. Merge them.
    groups = {}
    for cg in cfg.findall("./ConsentGroups/ConsentGroup"):
        groups[cg.get("groupNum")] = {"code": cg.get("shortName"),
                                      "name": cg.get("longName"), "limit": None, "irb": None}
    for ps in (aa.findall("./ConsentGroups/ParticipantSet") if aa is not None else []):
        g = groups.setdefault(ps.get("groupNum-REF"), {"code": None, "name": None})
        g["code"] = g["code"] or ps.findtext("ConsentAbbrev")
        g["limit"] = re.sub(r"\s+", " ", (ps.findtext("UseLimitation") or "").strip()) or None
        g["irb"] = ps.findtext("IrbRequired")

    pol = aa.find("Policy") if aa is not None else None
    return {
        "accession": ver,
        "name": cfg.findtext("StudyNameEntrez"),
        "types": [t.text for t in cfg.findall("./StudyTypes/StudyType")],
        "diseases": [d.get("vocab_term") for d in cfg.findall("./Diseases/Disease")],
        "dac": aa.findtext("./DacInfo/DacFullName") if aa is not None else None,
        "consent": [groups[k] for k in sorted(groups, key=int)],
        "policy": {k: pol.findtext(k) for k in ("YearsUntilRenewal", "WeeksCancelRequest",
                                                "EmbargoLength", "DisplayResearchStatement")}
                  if pol is not None else {},
        "duc": [d.get("FileName") for d in pol.iter("DataUseCertificate")] if pol is not None else [],
        "pmids": sorted({p.get("pmid") for p in cfg.iter("Pubmed") if p.get("pmid")}),
    }

for phs in ["phs000215", "phs000001", "phs001672"]:
    t = triage(phs)
    print(f"\n{t['accession']}  {t['name']}")
    print(f"  design   {', '.join(t['types']) or '-'}   diseases: {', '.join(t['diseases']) or '-'}")
    print(f"  DAC      {t['dac']}      linked PMIDs: {len(t['pmids'])}")
    for g in t["consent"]:
        print(f"  consent  {g['code'] or '?':8} IRB={g['irb'] or '-':4}"
              f"{(g['limit'] or g['name'] or '')[:64]}")
    print(f"  policy   {t['policy']}")
```

Run 2026-12-17:

```
phs000215.v2.p1  Genome-Wide Association Analysis of Biomarkers in the InCHIANTI and BLSA
  design   Population, Longitudinal   diseases: -
  DAC      NIA      linked PMIDs: 5
  consent  GRU      IRB=No  Summary level data available for use.
  policy   {'YearsUntilRenewal': '1', 'WeeksCancelRequest': '8', 'EmbargoLength': '0', 'DisplayResearchStatement': 'yes'}

phs000001.v3.p1  NEI Age-Related Eye Disease Study (AREDS)
  design   Case-Control   diseases: Cataract
  DAC      National Eye Institute      linked PMIDs: 26
  consent  NRUP     IRB=-   Subjects did not participate in the study, did not complete a co
  consent  EDO      IRB=No  For Use Eye Disease Research only
  consent  GRU      IRB=No  General research Purposes
  policy   {'YearsUntilRenewal': '1', 'WeeksCancelRequest': '8', 'EmbargoLength': '0', 'DisplayResearchStatement': 'yes'}

phs001672.v13.p1  Veterans Administration (VA) Million Veteran Program (MVP) Summary Results from Omics Studies
  design   Cohort, Electronic Medical Records, Longitudinal, Prospective   diseases: Kidney Diseases, Mental Disorders, Substance-Related Disorders, Eye Diseases, Risk Factors, Diabetes Mellitus, Persian Gulf Syndrome, Tinnitus, Brain Injuries, Traumatic, Arthritis, Lung Neoplasms, Breast Neoplasms, Multiple Myeloma, COVID-19
  DAC      National Heart, Lung, and Blood Institute DAC      linked PMIDs: 4
  consent  HMB-MDS  IRB=No  Use of this data is limited to health/medical/biomedical purpose
  policy   {'YearsUntilRenewal': '1', 'WeeksCancelRequest': '8', 'EmbargoLength': '0', 'DisplayResearchStatement': 'yes'}
```

**The two-places merge is not defensive coding, it is required.** `phs000001` populates
`Configuration/ConsentGroups` — that is where `EDO`'s long name comes from. `phs000215`
has no such element at all; its only record of `GRU` is under `AuthorizedAccess`. Read one
location and you will confidently report "no consent restrictions" for a controlled study.

Two other things in that output are worth reading twice. `AREDS` is the textbook case for
ordering: it has an `EDO` group that is eye-disease-only and a `GRU` group that is not, and
which of the two your question falls into changes the answer completely. And the `Policy`
block is study-specific — the schema constrains `YearsUntilRenewal` to 1–3,
`EmbargoLength` to 0–12 months, and `WeeksCancelRequest` to 1–8, so read them per study
rather than assuming the common values.

## How much of the cohort your question can actually reach

Consent groups are not just a permission; they are a **sample size**. A study's headline N
is the sum across groups, and you only ever get the groups you qualify for. That number is
public, per group, in the `var_report.xml` files.

```python
import json, re, urllib.error, urllib.request, xml.etree.ElementTree as ET

FTP = "https://ftp.ncbi.nlm.nih.gov/dbgap/studies"
FHIR = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1/ResearchStudy/"
get = lambda url: urllib.request.urlopen(url, timeout=180).read()

def declared_subjects(phs):
    """dbGaP's own published subject count — the figure to check your read against."""
    body = get(FHIR + "?_id=" + phs).decode("iso-8859-1")
    stack = [x for e in json.loads(body).get("entry", []) for x in e["resource"].get("extension", [])]
    while stack:
        e = stack.pop()
        if "extension" in e:
            stack += e["extension"]
        elif e["url"].endswith("ResearchStudy-Content-NumSubjects"):
            return e["valueCount"]["value"]

def reachable_subjects(phs, ver):
    """Subjects per consent group — the number that decides whether applying is worth it."""
    base = f"{FTP}/{phs}/{ver}"
    codes = {}
    gx = ET.fromstring(get(f"{base}/GapExchange_{ver}.xml"))
    for cg in gx.iter("ConsentGroup"):
        codes[cg.get("groupNum")] = cg.get("shortName")
    for ps in gx.iter("ParticipantSet"):
        codes.setdefault(ps.get("groupNum-REF"), ps.findtext("ConsentAbbrev"))
    declared = declared_subjects(phs)

    # Two ways a study has no variable summaries, and neither may reach `reports[0]`:
    # the directory 404s, or it is HTTP 200 holding nothing but two .xsl stylesheets.
    try:
        listing = get(f"{base}/pheno_variable_summaries/").decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise
        listing = ""
    reports = re.findall(r'href="([^"]*var_report\.xml)"', listing)
    if not reports:
        print(f"{ver}  publishes no var_report — per-group N is NOT available for this study."
              f"\n   dbGaP declares {declared:,} subjects across "
              f"{sorted(c for c in codes.values() if c and c != 'NRUP')}")
        return

    subj = [r for r in reports if "subject" in r.lower()] or reports
    # dbGaP names the canonical table <STUDY>_Subject. A *_Subject_Phenotypes table is a
    # per-release view of the same study and is usually smaller. POPRES (phs000145) ships
    # three matches, and the alphabetically-first is POPRES_v1_v2_Subject_Phenotypes at
    # 5,917 against a declared 8,012 — a 26% undercount, printed as a feasibility figure.
    exact = [r for r in subj if re.search(r"_Subject\.var_report", r, re.I)]
    pick = (exact or subj)[0]
    if len(exact or subj) > 1:
        print(f"   ambiguous: {len(subj)} tables named *subject*; using {pick}")
    tbl = ET.fromstring(get(f"{base}/pheno_variable_summaries/{pick}"))
    print(f"{ver}  table={tbl.get('name')}  ({len(reports)} var_report files, "
          f"{len(subj)} named *subject*)")

    first = tbl.find("variable").get("var_name")
    whole, groups = None, {}
    for v in tbl.findall("variable"):
        if v.get("var_name") != first:
            continue
        # An id ending .c1 / .c2 is that consent group's slice. A bare id is every row in
        # the table, INCLUDING the NRUP subjects nobody can ever apply for.
        m = re.search(r"\.(c\d+)$", v.get("id"))
        n = int(v.find("./total/stats/stat").get("n"))
        cc = v.find("./total/subject_profile/case_control")
        extra = f"  cases {cc.findtext('case')} / controls {cc.findtext('control')}" if cc is not None else ""
        if m:
            groups[m.group(1)[1:]] = n
            print(f"   {codes.get(m.group(1)[1:], '?'):24} n = {n:>9,}{extra}")
        else:
            whole = n
            print(f"   {'every row in the table':24} n = {n:>9,}{extra}")

    total = sum(groups.values())
    if groups:
        print(f"   {'sum of consent groups':24} n = {total:>9,}   dbGaP declares {declared:,}"
              f"   not consented (NRUP) {whole - total:,}")
        assert total == declared, (total, declared)
    else:
        print(f"   single consent group — no .cN rows exist; dbGaP declares {declared:,}")
        assert whole == declared, (whole, declared)

for phs, ver in [("phs000001", "phs000001.v3.p1"), ("phs000313", "phs000313.v4.p2"),
                 ("phs000853", "phs000853.v2.p2"), ("phs000215", "phs000215.v2.p1")]:
    reachable_subjects(phs, ver)
```

Run 2026-12-17:

```
phs000001.v3.p1  table=AREDS_Subject  (17 var_report files, 1 named *subject*)
   every row in the table   n =     4,757  cases 1458 / controls 808
   EDO                      n =       618  cases 170 / controls 105
   GRU                      n =     4,139  cases 1288 / controls 703
   sum of consent groups    n =     4,757   dbGaP declares 4,757   not consented (NRUP) 0
phs000313.v4.p2  table=SardiNIA_Subject  (5 var_report files, 2 named *subject*)
   every row in the table   n =     4,718
   GRU-IRB                  n =     2,105
   sum of consent groups    n =     2,105   dbGaP declares 2,105   not consented (NRUP) 2,613
phs000853.v2.p2  table=Normative_Aging_Study_Subject  (3 var_report files, 1 named *subject*)
   every row in the table   n =       777
   single consent group — no .cN rows exist; dbGaP declares 777
phs000215.v2.p1  publishes no var_report — per-group N is NOT available for this study.
   dbGaP declares 0 subjects across ['GRU']
```

That is the whole argument for putting consent first, in numbers. AREDS advertises 4,757
subjects. A question about eye disease can reach all of them; a question about anything
else can reach 4,139 and must leave the other 618 alone. Report the reachable N, never the
headline N, in a feasibility note or a power calculation.

**The right check is `sum of .cN rows == the subject count dbGaP declares`,
and it is not the same as "the group figures sum to the whole-study row".** Every study
carrying an `NRUP` group breaks the second one: `NRUP` subjects did not consent, are
counted in the table's bare-id row, and get no `.cN` row of their own, because no one can
apply for them. SardiNIA above is the case — 4,718 rows in the table, 2,105 reachable,
2,613 never reachable by anybody — and it is not a rounding error. Checked 2026-08-18:
Framingham `phs000007` is 18,260 against 15,089 declared, WHI `phs000200` 143,455 against
143,213, GTEx `phs000424` 985 against 983. **The bare-id row is not the headline N and
must not be reported as one.** It matched on AREDS only because that study's `NRUP` group
happens to hold no subjects.

`phs000853` shows the second case — a single consent group, so no `.cN` rows appear at
all. Code that requires the `.cN` suffix to exist breaks on every single-consent study,
which is most of them.

`phs000215` shows the third, and it is why the loop above ends there. Its
`pheno_variable_summaries/` directory answers **HTTP 200** and contains exactly two `.xsl`
stylesheets and no `var_report` at all, so `reports[0]` is an `IndexError` rather than a
count — the same false green as `db=gap`, one directory down. `phs001672` and `phs000338`
fail differently again: for those the directory itself 404s. And on this study neither
route yields a subject count — the catalogue withholds it *and* the tree publishes no
summaries — so the honest answer for `phs000215` is that its N is not published, not a
number. Where you need it, the study's own `Study_Report` PDF under `manifest/` and its
linked publications are the route.

## Counts, ancestry and design from the catalogue API

NCBI also publishes the study catalogue as a FHIR `ResearchStudy` service. It is the fast
way to get subject and sample counts, computed ancestry, assay types and titles without
downloading an XML per study — and it batches.

```python
import json, time, urllib.error, urllib.request

FHIR = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1/ResearchStudy/"

def fhir_studies(phs_ids):
    """Batch-read catalogue records. 100 accessions per call keeps the URL sane."""
    # `_id` matches the BARE accession only. Pass phs000001.v3.p1 — the form every dbGaP
    # page, every paper and this skill's own catalogue.tsv carry — and the study is
    # silently dropped from the Bundle. Strip the suffix before you ask.
    phs_ids = [p.split(".")[0] for p in phs_ids]
    out = {}
    for i in range(0, len(phs_ids), 100):
        url = FHIR + "?_count=100&_id=" + ",".join(phs_ids[i:i + 100])
        for attempt in range(5):
            try:
                # The server declares charset=iso-8859-1 and means it. .decode("utf-8")
                # raises UnicodeDecodeError on any study carrying a Latin-1 byte.
                body = urllib.request.urlopen(url, timeout=180).read().decode("iso-8859-1")
                break
            except urllib.error.HTTPError as e:
                if e.code != 429:          # 3 requests/second, unkeyed. 429 is a retry.
                    raise
                time.sleep(1 + 2 * attempt)
        else:
            raise RuntimeError("dbGaP FHIR: rate limited five times over")
        for entry in json.loads(body).get("entry", []):
            out[entry["resource"]["id"]] = entry["resource"]
    return out

def flatten(res):
    row = {"accession": (res.get("identifier") or [{}])[0].get("value"),
           "title": res.get("title", ""), "status": res.get("status"),
           "design": "; ".join(sorted({c.get("text", "") for c in res.get("category", [])})),
           "consent": [], "counts": {}, "molecular": [], "ancestry": {}}

    def walk(exts):
        for e in exts:
            tag = e["url"].rsplit("/", 1)[-1]
            if "extension" in e:
                if tag.endswith("AncestryCount"):
                    kids = {k["url"].rsplit("/", 1)[-1]: k for k in e["extension"]}
                    code = kids["ResearchStudy-ComputedAncestry-AncestryCount-Ancestry"]
                    n = kids["ResearchStudy-ComputedAncestry-AncestryCount-Count"]
                    row["ancestry"][code["valueCodeableConcept"]["coding"][0]["code"]] = \
                        n["valueCount"]["value"]
                    continue
                walk(e["extension"])
            elif tag.endswith("StudyConsents-StudyConsent"):
                row["consent"].append(e["valueCoding"]["display"])
            elif tag.startswith("ResearchStudy-Content-Num"):
                row["counts"][tag.replace("ResearchStudy-Content-Num", "")] = e["valueCount"]["value"]
            elif tag.endswith("MolecularDataType"):
                row["molecular"].append(e["valueCodeableConcept"]["coding"][0]["code"])
            elif tag == "ResearchStudy-ReleaseDate":
                row["released"] = e["valueDate"]
    walk(res.get("extension", []))
    return row

WANT = ["phs000215", "phs000001", "phs001672"]
got = fhir_studies(WANT)
for phs in WANT:
    res = got.get(phs)
    if res is None:
        # Asked for and absent from the Bundle. Iterating what came back instead of what
        # was asked for drops it silently -- phs001672 had a record until late 2026.
        print(f"\n{phs}  no catalogue record -- asked for, absent from the Bundle")
        continue
    r = flatten(res)
    print(f"\n{r['accession']}  {r['title'][:66]}")
    print(f"  released {r.get('released')}   design {r['design']}")
    print(f"  consent  {r['consent']}")
    print(f"  counts   {r['counts']}")
    print(f"  assays   {r['molecular']}   ancestry {r['ancestry']}")
```

Run 2026-12-17:

```
phs000215.v2.p1  Genome-Wide Association Analysis of Biomarkers in the InCHIANTI an
  released 2013-09-27   design Prospective Longitudinal Cohort
  consent  ['GRU']
  counts   {'PhenotypeDatasets': 2, 'MolecularDatasets': 0, 'Variables': 23, 'Documents': 0, 'Analyses': 94, 'Subjects': 0, 'Samples': 0, 'SubStudies': 0}
  assays   []   ancestry {}

phs000001.v3.p1  NEI Age-Related Eye Disease Study (AREDS)
  released 2012-04-05   design Case-Control
  consent  ['EDO', 'GRU']
  counts   {'PhenotypeDatasets': 16, 'MolecularDatasets': 3, 'Variables': 635, 'Documents': 48, 'Analyses': 3, 'Subjects': 4757, 'Samples': 6962, 'SubStudies': 1}
  assays   ['SNP Genotypes (Array)']   ancestry {'EUR': 575, 'AFA': 11, 'LAC': 2, 'SAS': 2, 'OTR': 3}

phs001672  no catalogue record -- asked for, absent from the Bundle
```

Traps in this service, confirmed 2026-08-18 unless noted:

- **`_id` takes the bare accession and drops the versioned one in silence.** This is the
  one most likely to cost you a study, because `phs000001.v3.p1` is the form dbGaP itself
  prints, papers cite, and the `catalogue.tsv` below stores. `?_id=phs000001.v3.p1`
  returns **HTTP 200**, a well-formed `Bundle`, `"total": 0`, and no error of any kind;
  in a batch of 100 the versioned ids simply are not in the result, and a naive
  `absent = [c for c in chunk if c not in seen]` reports them as studies with no
  catalogue record. It is also case-sensitive — `PHS000001` returns nothing. Split on the
  first `.` before you ask.
- **Three requests per second, unkeyed, and the fourth is an HTTP 429** with
  `{"error":{"status":429,"message":"API rate limit exceeded",...}}`. Any loop that
  batches without a sleep or a retry dies partway through with an unhandled `HTTPError`.
- **It is served as ISO-8859-1, and inconsistently.** The header says
  `charset=iso-8859-1`, and one study really does contain a Latin-1 `ü` in `Zürich` — so
  `.decode("utf-8")` raises. Verified by decoding six 100-study batches as UTF-8:
  all six raise. Others contain UTF-8 bytes that then render as mojibake when decoded as
  Latin-1. Decode `iso-8859-1` so it never raises, and treat non-ASCII prose from this API
  as unreliable. Accessions, codes and counts are ASCII and safe. Titles also arrive
  HTML-escaped — `Alzheimer&#39;s`.
- **Some search parameters return an empty result rather than an error.** A nonsense
  parameter gets you a 400 and an `OperationOutcome` naming it, but `?_content=<a word>`
  returns a well-formed `Bundle` with `"total": 0` — same false green as `db=gap`, one
  layer down. `?title=` does work as a prefix match (`?title=Framingham Cohort` → 1,
  `?title=Framingham` → 10), which is a change from 2026-08-17 when it returned 0; treat
  it as convenience, not as a search you can enumerate from. `_id=` is the parameter to
  build on.
- **`_count` caps at 250** whatever you ask for, and full pagination is not dependable:
  following the `next` link with its opaque `_getpages` cursor returned HTTP 400 at offset
  1500 on 2026-08-17. Enumerate from the FTP directory index and batch by `_id` instead.
- **The two routes disagree, and neither is a superset.** For `phs001672` the API reported
  version `.v14.p1` with an empty consent list while the XML at `.v13.p1` stated `HMB-MDS`;
  as of 2026-12-17 the API has no record of that study at all while the XML is unchanged,
  which is the same disagreement widened rather than a new one; for `phs000215` `NumSubjects` is 0 although the study has subjects; design
  vocabularies differ (`Population, Longitudinal` in the XML, `Prospective Longitudinal
  Cohort` in the API). **Take consent codes and policy from the XML; take counts and
  titles from the API; and never report a consent code from a route that can silently
  return an empty list.**

## Finding a study by cohort name

There is no free-text search over dbGaP that this skill can rely on, so build a local
index once and search it offline. One directory listing plus one batched API call per 100
studies. Roughly 90 seconds, then instant.

```python
import collections, csv, json, os, re, sys, time, urllib.request

OUT, INDEX = "Data/dbgap", "Data/dbgap/study_index.tsv"
FTP = "https://ftp.ncbi.nlm.nih.gov/dbgap/studies"
FHIR = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1/ResearchStudy/"
os.makedirs(OUT, exist_ok=True)

def build():
    html = urllib.request.urlopen(f"{FTP}/", timeout=180).read().decode("utf-8", "replace")
    # At /dbgap/studies/ the hrefs carry NO trailing slash; inside a study they DO.
    ids = sorted(set(re.findall(r'href="(phs\d{6})"', html)))
    rows, absent = [], []
    for i in range(0, len(ids), 100):
        chunk = ids[i:i + 100]
        body = urllib.request.urlopen(FHIR + "?_count=100&_id=" + ",".join(chunk),
                                      timeout=240).read().decode("iso-8859-1")
        got = json.loads(body).get("entry", [])
        seen = set()
        for e in got:
            r = e["resource"]
            seen.add(r["id"])
            codes, subj, rel = [], "", ""

            def walk(x):
                nonlocal subj, rel
                for n in x:
                    t = n["url"].rsplit("/", 1)[-1]
                    if "extension" in n:
                        walk(n["extension"])
                    elif t.endswith("StudyConsents-StudyConsent"):
                        codes.append(n["valueCoding"]["display"])
                    elif t == "ResearchStudy-Content-NumSubjects":
                        subj = n["valueCount"]["value"] or ""
                    elif t == "ResearchStudy-ReleaseDate":
                        rel = n["valueDate"]
            walk(r.get("extension", []))
            rows.append([r["id"], (r.get("identifier") or [{}])[0].get("value") or "",
                         re.sub(r"\s+", " ", r.get("title", "")), r.get("status") or "",
                         "|".join(codes), subj, rel])
        absent += [c for c in chunk if c not in seen]
        print(f"\r  {len(rows)} indexed", end="", flush=True)
        time.sleep(0.34)
    with open(INDEX, "w", newline="") as fh:
        w = csv.writer(fh, delimiter="\t")
        w.writerow(["phs", "accession", "title", "status", "consent_codes", "subjects", "released"])
        w.writerows(sorted(rows))
    print(f"\n{len(ids)} study directories on the FTP tree; {len(rows)} carry a catalogue "
          f"record, {len(absent)} do not -> {INDEX}")

if not os.path.exists(INDEX) or "--refresh" in sys.argv:
    build()

rows = list(csv.DictReader(open(INDEX), delimiter="\t"))
terms = [t for t in sys.argv[1:] if not t.startswith("--")] or ["InCHIANTI", "BLSA", "SardiNIA", "Normative Aging"]
print(f"\nsearching {len(rows)} studies for {terms}")
for r in rows:
    if any(t.lower() in r["title"].lower() for t in terms):
        print(f"  {r['accession']:22} {r['consent_codes'] or '-':14} "
              f"n={r['subjects'] or '?':>6}  {r['title'][:60]}")

codes = collections.Counter(c for r in rows for c in r["consent_codes"].split("|") if c)
print(f"\n{len(codes)} distinct consent codes across {len(rows)} studies; "
      f"{sum(1 for r in rows if not r['consent_codes'])} publish none")
for c, n in codes.most_common(10):
    print(f"  {n:5d}  {c}")
roots = collections.Counter(c.split("-")[0] for r in rows
                            for c in r["consent_codes"].split("|") if c)
print("  root codes:", dict(roots.most_common(6)))
```

Run 2026-12-17, searching for the cohorts an aging project actually asks for:

```
  ... 3385 indexed
3481 study directories on the FTP tree; 3385 carry a catalogue record, 96 do not -> Data/dbgap/study_index.tsv

searching 3385 studies for ['InCHIANTI', 'BLSA', 'SardiNIA', 'Normative Aging']
  phs000215.v2.p1        GRU            n=     ?  Genome-Wide Association Analysis of Biomarkers in the InCHIA
  phs000313.v4.p2        GRU-IRB        n=  2105  SardiNIA Medical Sequencing Discovery Project
  phs000338.v1.p1        GRU            n=     ?  National Institute on Aging (NIA) SardiNIA Study
  phs000853.v2.p2        GRU            n=   777  Normative Aging Study (NAS)

970 distinct consent codes across 3385 studies; 0 publish none
   1368  GRU
    398  HMB
    145  GRU-IRB
    114  HMB-MDS
     97  GRU-COL
     92  GRU-IRB-PUB
     84  HMB-IRB
     82  GRU-NPU
     64  EA
     63  HMB-IRB-NPU
  root codes: {'GRU': 1976, 'DS': 1267, 'HMB': 977, 'EA': 120, 'CADM': 25, 'HMP': 14}
```

`n=?` in two of those rows is the API withholding a subject count, and for those two
studies — `phs000215` and `phs000338` — **it is not recoverable from the tree either**.
Both publish no `var_report`, so the per-consent-group route returns nothing rather than a
number. Do not resolve an `n=?` by assuming the other route has it; check, and say
"not published" when it is not. And `phs000313` shows as `GRU-IRB` here while its XML also
lists an `NRUP` group — the route disagreement described in the previous section, seen in
the wild, and the reason the index's `subjects` column (2,105) is smaller than the row
count in that study's own subject table (4,718).

Three things about the index itself, all worth knowing before you build on it:

- **`accession` is the versioned form; `phs` is what `_id` accepts.** Feed the
  `accession` column back into `fhir_studies()` and every row silently disappears.
- **`status` is `completed` for all 3,216 rows** and carries no information — dbGaP does
  not publish a retired or superseded state through this field, so the index cannot tell
  you a study has been withdrawn.
- **A row in the index does not mean the tree can serve you the metadata.** 34 of these
  studies either have no version directory or stop short of the declared accession; see
  the cross-check in *The public study tree*.

**Two things a reader should take from that search rather than from a claim.** InCHIANTI
(the longitudinal Tuscany cohort) and BLSA (the Baltimore Longitudinal Study of Aging)
are both in dbGaP, but **only jointly, and only once** — `phs000215`, a biomarker GWAS
under a single `GRU` group, held by the NIA committee. Searching the 3,216 indexed titles
on 2026-08-18 for `InCHIANTI`, `BLSA`, `Baltimore`, `Chianti`, `Tuscany`, `frailty` and
`sarcopenia` returned no standalone deposit for either cohort. The deep longitudinal
phenotyping both are known for is not in dbGaP; what is there is the genotype-biomarker
association layer. If you need the phenotype series, the study contacts in
`GapExchange`'s attribution block are the route, not an application.

The index also records the studies the two routes disagree about, and the disagreement
runs both ways. 3,253 directories exist on the FTP tree and 3,216 have a catalogue record,
so 37 are visible as files with no record in the API. In the other direction the index
cannot see a study at all when it has no directory: 10 of Framingham's 13 child studies —
`phs000307`, `phs000363`, `phs000651`, `phs000724`, `phs001610`, `phs002558`, `phs002559`,
`phs002560`, `phs002611`, `phs002938` — return HTTP 404 on the tree while every one of
them has a current catalogue record. A `phs` from a paper that is missing from your index
is more likely a child study than a typo; ask the API for it by `_id` before concluding it
does not exist.

## Get the files

The deliverable is a catalogue on disk — one row per study, the metadata XML it was
derived from, and a manifest recording where each came from. **Not the data.** Nothing
below requests a controlled file, and nothing below can.

Give it a shortlist from the search above.

```python
import csv, datetime, json, os, re, time, urllib.error, urllib.request
import xml.etree.ElementTree as ET

PHS = ["phs000215", "phs000313", "phs000338", "phs000853",
       "phs000401", "phs000342"]                             # your shortlist
OUT = "Data/dbgap"
FTP = "https://ftp.ncbi.nlm.nih.gov/dbgap/studies"
FHIR = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1/ResearchStudy/"
vnum = lambda acc: tuple(int(n) for n in re.search(r"\.v(\d+)\.p(\d+)", acc).groups())
os.makedirs(f"{OUT}/xml", exist_ok=True)

def newest_metadata(phs, declared):
    """Refuses rather than returning a stale snapshot — see The public study tree."""
    html = urllib.request.urlopen(f"{FTP}/{phs}/", timeout=90).read().decode("utf-8", "replace")
    vs = sorted(set(re.findall(r'href="' + phs + r'\.v(\d+)\.p(\d+)/"', html)),
                key=lambda t: (int(t[0]), int(t[1])))
    if not vs or vnum(f"{phs}.v{vs[-1][0]}.p{vs[-1][1]}") < vnum(declared):
        raise LookupError(f"{phs}: tree has nothing at or after {declared} — "
                          f"current release is filed under the parent study")
    for v, p in reversed(vs):
        ver = f"{phs}.v{v}.p{p}"
        try:
            return ver, len(vs), urllib.request.urlopen(
                f"{FTP}/{phs}/{ver}/GapExchange_{ver}.xml", timeout=240).read()
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
    raise LookupError(f"{phs}: no GapExchange XML under any version")

counts, declared = {}, {}
for i in range(0, len(PHS), 100):
    body = urllib.request.urlopen(FHIR + "?_count=100&_id=" + ",".join(PHS[i:i + 100]),
                                  timeout=240).read().decode("iso-8859-1")
    for e in json.loads(body).get("entry", []):
        r, c = e["resource"], {}
        def walk(x):
            for n in x:
                t = n["url"].rsplit("/", 1)[-1]
                if "extension" in n:
                    walk(n["extension"])
                elif t.startswith("ResearchStudy-Content-Num"):
                    c[t.replace("ResearchStudy-Content-Num", "")] = n["valueCount"]["value"]
        walk(r.get("extension", []))
        counts[r["id"]] = c
        declared[r["id"]] = (r.get("identifier") or [{}])[0].get("value")

rows, manifest, refused = [], [], []
for phs in PHS:
    try:
        # .get, not [] — a KeyError here is a LookupError and would be swallowed below,
        # reporting a perfectly readable study as refused-because-stale.
        ver, nver, xml = newest_metadata(phs, declared.get(phs))
    except LookupError as e:
        refused.append(str(e))
        print(f"  {phs:22} REFUSED: {e}")
        continue
    path = f"{OUT}/xml/GapExchange_{ver}.xml"
    open(path, "wb").write(xml)
    manifest.append({"phs": phs, "accession": ver, "versions_released": nver,
                     "url": f"{FTP}/{phs}/{ver}/GapExchange_{ver}.xml",
                     "path": path, "bytes": len(xml)})

    s = ET.fromstring(xml).find(".//Study")
    cfg, aa = s.find("Configuration"), s.find("AuthorizedAccess")
    pol = aa.find("Policy") if aa is not None else None

    groups = {c.get("groupNum"): [c.get("shortName"), None]
              for c in cfg.findall("./ConsentGroups/ConsentGroup")}
    for ps in (aa.findall("./ConsentGroups/ParticipantSet") if aa is not None else []):
        g = groups.setdefault(ps.get("groupNum-REF"), [None, None])
        g[0] = g[0] or ps.findtext("ConsentAbbrev")
        g[1] = re.sub(r"\s+", " ", (ps.findtext("UseLimitation") or "").strip()) or None
    ordered = [groups[k] for k in sorted(groups, key=int)]
    n = counts.get(phs, {})

    rows.append({
        "accession": ver,
        "versions_released": nver,
        "name": re.sub(r"\s+", " ", cfg.findtext("StudyNameEntrez") or ""),
        "study_types": "|".join(t.text for t in cfg.findall("./StudyTypes/StudyType")),
        "diseases": "|".join(d.get("vocab_term") or "" for d in cfg.findall("./Diseases/Disease")),
        "consent_codes": "|".join(c[0] or "?" for c in ordered),
        "use_limitations": " || ".join(f"{c[0]}: {c[1]}" for c in ordered if c[1]),
        "dac": aa.findtext("./DacInfo/DacFullName") if aa is not None else "",
        "subjects": n.get("Subjects", ""), "samples": n.get("Samples", ""),
        "variables": n.get("Variables", ""), "molecular_datasets": n.get("MolecularDatasets", ""),
        "years_until_renewal": pol.findtext("YearsUntilRenewal") if pol is not None else "",
        "weeks_cancel_request": pol.findtext("WeeksCancelRequest") if pol is not None else "",
        "embargo_months": pol.findtext("EmbargoLength") if pol is not None else "",
        "research_statement_public": pol.findtext("DisplayResearchStatement") if pol is not None else "",
        "duc_pdf": next((d.get("FilePath") for d in pol.iter("DataUseCertificate")), "")
                   if pol is not None else "",
        "pmids": "|".join(sorted({p.get("pmid") for p in cfg.iter("Pubmed") if p.get("pmid")})),
    })
    print(f"  {ver:22} {len(xml):>9,} B  consent={rows[-1]['consent_codes'] or '-'}")
    time.sleep(0.34)

cat = f"{OUT}/catalogue.tsv"
with open(cat, "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0]), delimiter="\t")
    w.writeheader()
    w.writerows(rows)
json.dump({"retrieved_utc": datetime.datetime.now(datetime.UTC).isoformat(timespec="seconds"),
           "catalogue": cat, "studies": manifest, "refused": refused},
          open(f"{OUT}/manifest.json", "w"), indent=2)

print(f"\n{len(rows)} studies -> {cat}; {len(refused)} refused as stale on the tree")
print("NOTE: this is study metadata. No individual-level genotype or phenotype data was fetched.")
```

Run 2026-12-17:

```
  phs000215.v2.p1          111,142 B  consent=GRU
  phs000313.v4.p2           10,832 B  consent=NRUP|GRU-IRB
  phs000338.v1.p1          121,359 B  consent=GRU|Genotype_Analysis
  phs000853.v2.p2            5,717 B  consent=GRU
  phs000401              REFUSED: phs000401: tree has nothing at or after phs000401.v19.p17 — current release is filed under the parent study
  phs000342              REFUSED: phs000342: tree has nothing at or after phs000342.v24.p17 — current release is filed under the parent study

4 studies -> Data/dbgap/catalogue.tsv; 2 refused as stale on the tree
NOTE: this is study metadata. No individual-level genotype or phenotype data was fetched.
```

Files on disk after that run:

```
Data/dbgap/catalogue.tsv                          17 columns x 4 rows
Data/dbgap/manifest.json                          source URL, byte count, version count, and the refusals
Data/dbgap/study_index.tsv                        3,216 rows, the searchable index
Data/dbgap/xml/GapExchange_phs000215.v2.p1.xml    111,142 B
Data/dbgap/xml/GapExchange_phs000313.v4.p2.xml     10,832 B
Data/dbgap/xml/GapExchange_phs000338.v1.p1.xml    121,359 B
Data/dbgap/xml/GapExchange_phs000853.v2.p2.xml      5,717 B
```

**Keep the refusals in the manifest, and never quietly drop them.** Before the
`declared` check was added, `phs000401` produced a row reading `GRU|NPU` with
`versions_released: 1` — a study the reader would have been told is general research use,
against `HMB-IRB-MDS|HMB-IRB-NPU-MDS` and 18 releases in dbGaP's own record. A refusal is
a study to go and read under its parent; a silent stale row is a wrong answer with a
citation attached.

Keep the XML, not just the table. Studies get re-versioned and the `Policy` block changes
with them, so a catalogue row with no snapshot behind it cannot be re-checked later. The
manifest records which version each row came from, which is what makes the comparison
possible at all.

Two rows in that output are worth reading. `phs000313` needs `GRU-IRB` — general research
use, but documented local IRB approval must accompany the request. And `phs000338` carries
a group called `Genotype_Analysis` with no `UseLimitation` text at all, which is the case
where the code tells you nothing and the certification PDF is the only answer.

## Requesting access

Everything above is open to anyone. This section is about the part that is not, and about
where this skill stops.

**This skill cannot get you access.** It has no route to a controlled file, it makes no
request on anyone's behalf, and nothing in it should be read as a prediction that an
application will succeed. What it can do is make the decision cheap and the paperwork
legible.

**Who applies.** Not you personally unless you are eligible — a request is submitted by an
investigator at a research institution, through the NCBI Authorized Access system, and it
must be co-signed by that institution's **Institutional Signing Official**. The signing
official is the person authorised to bind the institution to the terms — usually in the
research administration or sponsored programs office, not in the lab. That countersignature
is the point of the whole structure: the commitments about data handling are the
institution's, not an individual's, which is why an unaffiliated researcher has no route
and why the lab cannot self-certify.

**Who decides.** The study's Data Access Committee, named in `DacInfo` in the XML —
`National Eye Institute` for `phs000001`, `NIA` for `phs000215`,
`National Heart, Lung, and Blood Institute DAC` for `phs001672`, and
`Joint Addiction, Aging, and Mental Health DAC` for `phs000338`. Studies in the same
shortlist routinely sit with different committees, which means different queues and
different correspondence.

**What the request asks for.** From the study's own `Policy` block and its Data Use
Certification, both public before you apply:

- The **consent group** you are requesting, by name. This is the choice the whole triage
  above exists to inform.
- A **research use statement** describing what you intend to do with the data. Where
  `DisplayResearchStatement` is `yes` that statement is **published on dbGaP under the
  applicant's name and institution**. It is `yes` on most studies and `no` on some —
  Framingham `phs000007` is `no` — so read it rather than assuming either way.
- A signed **Data Use Certification**, which is a legal attestation covering IRB status,
  local data security arrangements, non-re-identification, redistribution, and
  acknowledgement in publications.
- Whatever the consent code's modifiers add — `IRB` means documented local approval,
  `COL` means a letter of collaboration with the primary investigators, `PUB` means a
  commitment to share results. The `IrbRequired` element beside each consent group is the
  machine-readable form of the first of those, and it tracks the `IRB` modifier.

**What it costs in time.** Read these per study rather than assuming; they are in the XML
and the schema bounds them:

| `Policy` field | schema range | seen across the studies read here |
|---|---|---|
| `YearsUntilRenewal` | 1–3 | 1 on all of them |
| `WeeksCancelRequest` | 1–8 | 8 on all of them |
| `EmbargoLength` | 0–12 months | 0 on most; **12** on Framingham `phs000007` and WHI `phs000200` |
| `DisplayResearchStatement` | yes / no | yes on most; **no** on Framingham `phs000007` |

**And the `Policy` block can be absent entirely.** `phs004526` and `phs004771` have no
`AuthorizedAccess` element at all — no policy, no `DacInfo`, no `UseLimitation` text,
only a bare consent code in `Configuration`. `triage()` above returns `policy {}` and
`dac None` for them rather than raising, which is correct behaviour and a genuinely empty
answer: for those studies the terms are not published in the XML and the Data Use
Certification is the only source. An empty `policy` dict is not a parse failure.

An approval is not permanent. `YearsUntilRenewal` of 1 means the project is renewed or
closed out annually, and closeout has its own obligations about destroying local copies.
Committee turnaround is not published in the metadata and varies by committee, so do not
put a number on it — plan on weeks to months and check the committee's own page. The
timeline that actually sinks projects is the sum of institutional signature, committee
review, and annual renewal, not any one of them.

**Read the contract before you write anything.** The Data Use Certification and the
per-consent-group file manifests are public, so you can see the exact terms and the exact
file inventory you would be agreeing to.

```bash
mkdir -p Data/dbgap/terms

# The Data Use Certification — the actual contract — is public before you apply. When a
# study has no DUC the server answers HTTP 200 anyway, with a 9 KB HTML page reading
# "Error: Cannot find PDF form", and -o writes it under your .pdf name. It does that for
# a nonexistent accession too. Check the content type, not the status code.
for ACC in phs000215.v2.p1 phs004771.v1.p1; do
  OUT="Data/dbgap/terms/DUC_$ACC.pdf"
  TYPE=$(curl -sL -o "$OUT" -w '%{content_type}' \
    "https://dbgap.ncbi.nlm.nih.gov/aa/wga.cgi?page=DUC&view_pdf&stacc=$ACC")
  case "$TYPE" in
    application/pdf) echo "$ACC  DUC $(wc -c < "$OUT" | tr -d ' ') bytes" ;;
    *) rm -f "$OUT"; echo "$ACC  no DUC published — server returned HTTP 200 $TYPE" ;;
  esac
done

# Per-consent-group file manifests and the study report, from the study's own directory.
ACC=phs000215.v2.p1
BASE=https://ftp.ncbi.nlm.nih.gov/dbgap/studies/${ACC%%.*}/$ACC
curl -s "$BASE/manifest/" | grep -o 'href="[^"]*\.pdf"' | cut -d'"' -f2
```

Run 2026-12-17:

```
phs000215.v2.p1  DUC 727708 bytes
phs004771.v1.p1  no DUC published — server returned HTTP 200 text/html
Study_Report.phs000215.Iron.v2.p1.MULTI.pdf
manifest_phs000215.Iron.v2.p1.c1.GRU.pdf
```

One manifest PDF per consent group, plus one `Study_Report` — verified against the
studies with the most groups: `phs001489` has 32 consent groups and 33 PDFs.

### Assist with the application; never author it

The boundary is not about effort, it is about who is making a claim.

**Reasonable to do here.** Assemble the checklist of what a given study requires. Extract
and tabulate the consent codes, use limitations, committee, and timelines. Draft a research
use statement for a human to edit, sharpen and take responsibility for — it is a
description of intended research, and a draft is a normal thing to hand a scientist.
Flag mismatches, loudly — a software or algorithm aim against a group whose text does
*not* permit methods development, an industry affiliation against `NPU`, a phenotype-only
analysis against a study that prohibits exactly that, a disease-specific group that does
not match the question. Quote the `UseLimitation` sentence you are flagging against so the
reader can check you rather than trust you.

**Never do here.** Do not fill in, draft, pre-populate or suggest wording for any
attestation. That means IRB status and approval numbers, local data security arrangements,
non-re-identification commitments, redistribution terms, and anything else in the Data Use
Certification. Those are statements of fact about an institution, signed by a named person,
and published. An agent that produces them fluently produces them carelessly, and the
failure mode is a real person attesting under their own name to something that is not true.
Say what the form asks and hand it back.

Do not attempt to obtain, reconstruct, join or infer individual-level data from any public
summary — `pheno_variable_summaries` are aggregates, and the certification's
non-re-identification term applies to anyone who reads them.

## Try it

A self-contained check that the routes this skill documents still behave as described.
Public metadata only, no account, no key.

**Data** — dbGaP study `phs000215`, the InCHIANTI + BLSA biomarker GWAS, and its metadata
document on the public study tree:

    https://ftp.ncbi.nlm.nih.gov/dbgap/studies/phs000215/phs000215.v2.p1/GapExchange_phs000215.v2.p1.xml

dbGaP **study metadata** is a work of the US federal government and carries no access
restriction — no account, no licence acceptance. The individual-level data the document
describes is controlled and is not touched here. This study is used because its consent
groups are recorded in only one of the two places they can appear, which is the trap most
likely to produce a confidently wrong answer. Three further studies appear as
counter-examples, each one a case where the obvious shortcut returns something that looks
like an answer: `phs000401` and `phs000313` on the same tree, and one call against the
catalogue API. Last confirmed reachable 2026-12-17.

```python
import json, re, urllib.request, xml.etree.ElementTree as ET

PHS = "phs000215"          # InCHIANTI + BLSA biomarker GWAS
FTP = "https://ftp.ncbi.nlm.nih.gov/dbgap/studies"
FHIR = "https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1/ResearchStudy/"
read = lambda url, t=180: urllib.request.urlopen(url, timeout=t).read()

def ftp_versions(phs):
    """Inside a study directory the hrefs DO carry a trailing slash, and the version
    must be sorted numerically — v11 sorts before v2 as a string."""
    idx = read(f"{FTP}/{phs}/", 60).decode("utf-8", "replace")
    return sorted(set(re.findall(r'href="' + phs + r'\.v(\d+)\.p(\d+)/"', idx)),
                  key=lambda t: (int(t[0]), int(t[1])))

def catalogue(phs_ids):
    """Bare accessions only — see 4a. The API declares charset=iso-8859-1 and means it;
    .decode('utf-8') raises on any study carrying a Latin-1 byte."""
    body = read(FHIR + "?_count=100&_id=" + ",".join(phs_ids)).decode("iso-8859-1")
    return {e["resource"]["id"]: e["resource"] for e in json.loads(body).get("entry", [])}

def walk(res):
    def rec(exts):
        for e in exts:
            if "extension" in e:
                yield from rec(e["extension"])
            else:
                yield e["url"].rsplit("/", 1)[-1], e
    return list(rec(res.get("extension", [])))

declared = lambda res: (res.get("identifier") or [{}])[0].get("value")
consents = lambda res: [e["valueCoding"]["display"] for t, e in walk(res)
                        if t.endswith("StudyConsents-StudyConsent")]
subjects = lambda res: next(e["valueCount"]["value"] for t, e in walk(res)
                            if t == "ResearchStudy-Content-NumSubjects")

# 1. Versions on the tree, and the accession dbGaP's own catalogue declares.
vs = ftp_versions(PHS)
ver = "%s.v%s.p%s" % (PHS, *vs[-1])
cat = catalogue([PHS, "phs000401", "phs000313"])

# 2. Study metadata. Public, no account, no key.
gx = ET.fromstring(read(f"{FTP}/{PHS}/{ver}/GapExchange_{ver}.xml"))
study = gx.find(".//Study")
cfg, aa = study.find("Configuration"), study.find("AuthorizedAccess")

# 3. Consent codes live in TWO places. On this study the Configuration list is ABSENT
#    and only AuthorizedAccess carries the code — read one and you get nothing.
cfg_groups = [c.get("shortName") for c in cfg.findall("./ConsentGroups/ConsentGroup")]
aa_groups = [p.findtext("ConsentAbbrev") for p in aa.findall("./ConsentGroups/ParticipantSet")]
limits = [re.sub(r"\s+", " ", (p.findtext("UseLimitation") or "").strip())
          for p in aa.findall("./ConsentGroups/ParticipantSet")]
pol = aa.find("Policy")

print("versions on tree  :", ["v%s.p%s" % v for v in vs])
print("newest on tree    :", ver)
print("declared by dbGaP :", declared(cat[PHS]))
print("study name        :", cfg.findtext("StudyNameEntrez"))
print("study types       :", [t.text for t in cfg.findall("./StudyTypes/StudyType")])
print("DAC               :", aa.findtext("./DacInfo/DacFullName"))
print("consent  (Config) :", cfg_groups)
print("consent  (AuthAcc):", aa_groups, "->", limits)
print("consent  (FHIR)   :", consents(cat[PHS]))
print("renewal / cancel  :", pol.findtext("YearsUntilRenewal"), "yr /",
      pol.findtext("WeeksCancelRequest"), "wk")
print("embargo (months)  :", pol.findtext("EmbargoLength"))
print("statement public  :", pol.findtext("DisplayResearchStatement"))
print("DUC pdf           :", next(d.get("FileName") for d in pol.iter("DataUseCertificate")))
print("linked PMIDs      :", len({p.get('pmid') for p in cfg.iter('Pubmed') if p.get('pmid')}),
      "of", len(cfg.find("Publications")), "Publication entries")

# 4a. `_id` takes the BARE accession. The versioned form — what every dbGaP page, every
#     citation and this skill's own catalogue.tsv carry — comes back HTTP 200, a
#     well-formed Bundle, "total": 0. Nothing anywhere says it was dropped.
versioned = json.loads(read(FHIR + "?_id=" + ver).decode("iso-8859-1"))

# 4b. phs000401 is a child study of Framingham. Its own directory on the tree stopped at
#     v1.p1; the current release is filed under the parent's accession instead. The tree
#     answers, and its answer is a consent code dbGaP has since replaced.
v401 = ftp_versions("phs000401")
x401 = ET.fromstring(read(f"{FTP}/phs000401/phs000401.v1.p1/GapExchange_phs000401.v1.p1.xml"))
ftp401 = [p.findtext("ConsentAbbrev") for p in x401.iter("ParticipantSet")]

# 4c. This study publishes NO var_report at all. The directory is HTTP 200 and holds two
#     stylesheets, so reports[0] is an IndexError — not a subject count.
pv = read(f"{FTP}/{PHS}/{ver}/pheno_variable_summaries/", 60).decode("utf-8", "replace")
reports = re.findall(r'href="([^"]*var_report\.xml)"', pv)

# 4d. Per-consent-group Ns do NOT sum to the subject table's whole-study row when a study
#     has an NRUP group — NRUP subjects are in the whole-study row and get no row of
#     their own. They sum to what dbGaP declares as the study's subject count.
b313 = f"{FTP}/phs000313/phs000313.v4.p2/pheno_variable_summaries"
r313 = re.findall(r'href="([^"]*Subject\.var_report\.xml)"',
                  read(b313 + "/", 60).decode("utf-8", "replace"))[0]
t313 = ET.fromstring(read(f"{b313}/{r313}"))
first = t313.find("variable").get("var_name")
whole313, grp313 = None, {}
for v in t313.findall("variable"):
    if v.get("var_name") != first:
        continue
    n = int(v.find("./total/stats/stat").get("n"))
    m = re.search(r"\.(c\d+)$", v.get("id"))
    if m:
        grp313[m.group(1)] = n
    else:
        whole313 = n

print()
print("4a versioned _id  : HTTP 200, total=%s, entries=%d"
      % (versioned["total"], len(versioned.get("entry", []))))
print("4b phs000401      : tree v%s.p%s %s  ->  dbGaP declares %s %s"
      % (*v401[-1], ftp401, declared(cat["phs000401"]), consents(cat["phs000401"])))
print("4c var_reports    : %d in %s" % (len(reports), PHS))
print("4d phs000313      : whole-study row %d, groups %s sum %d, dbGaP declares %d subjects"
      % (whole313, grp313, sum(grp313.values()), subjects(cat["phs000313"])))

assert not cfg_groups, "Configuration/ConsentGroups is empty here — AuthorizedAccess must be read too"
assert aa_groups == ["GRU"] == consents(cat[PHS]), (aa_groups, consents(cat[PHS]))
assert 1 <= int(pol.findtext("YearsUntilRenewal")) <= 3
assert 1 <= int(pol.findtext("WeeksCancelRequest")) <= 8
assert ver == declared(cat[PHS]), "agree with the catalogue before you trust the tree"
assert versioned["total"] == 0 and not versioned.get("entry"), "a versioned _id is a silent miss"
assert declared(cat["phs000401"]) != "phs000401.v%s.p%s" % v401[-1], "the tree is stale here"
assert set(ftp401) != set(consents(cat["phs000401"])), "and it disagrees about consent"
assert reports == [], "phs000215 publishes no var_report — reports[0] would raise IndexError"
assert sum(grp313.values()) == subjects(cat["phs000313"]) < whole313, (grp313, whole313)
print("\nMetadata only. No individual-level genotype or phenotype data was requested.")
```

**Expect**

Invariants — true regardless of which version dbGaP has released, so a failure means this
skill is wrong about the source:

- The version directory listing parses, and sorting numerically picks the newest release.
- `Configuration/ConsentGroups` is **empty** for this study while `AuthorizedAccess`
  carries the code. This is the assertion that matters: it is what proves the two-location
  merge is necessary and not defensive padding.
- Every consent group has a `UseLimitation` string, and it is the authoritative text —
  never the code alone.
- `Policy` values stay inside the exchange schema's ranges — `YearsUntilRenewal` 1–3,
  `WeeksCancelRequest` 1–8, `EmbargoLength` 0–12.
- `DisplayResearchStatement` is present, because whether a research statement is published
  is a fact a reader must know before drafting one.
- Fewer `Pubmed` elements than `Publication` elements — most studies mix PMID references
  with free-text journal citations, so counting `Publication` overstates what you can
  resolve.
- Not one request in the block touches an individual-level file, and none can.

The four counter-example assertions, each of which fails silently if the shortcut is
re-introduced:

- **4a** — `?_id=<versioned accession>` returns HTTP 200 with `"total": 0` and no error.
  Ask the catalogue with the accession dbGaP prints and the study disappears; in a batch
  it disappears without shrinking the batch. Split on the first `.` before you ask.
- **4b** — the FTP tree's newest version for `phs000401` is `v1.p1` while dbGaP declares
  `v19.p17`, and the two disagree about the consent groups. Trusting the tree here
  reports a study as general research use when dbGaP now publishes it as
  health/medical/biomedical only with IRB documentation required. Cross-check the
  accession or you will never see it.
- **4c** — `phs000215` publishes **zero** `var_report` files behind an HTTP 200 directory
  listing, so any per-group subject count that indexes `[0]` raises `IndexError` rather
  than returning a number. Absence here is a real answer: this study's N is not published.
- **4d** — `phs000313`'s subject table has 4,718 rows, its one consent group has 2,105,
  and dbGaP declares 2,105 subjects. The 2,613 difference is the `NRUP` group, which no
  applicant can ever reach. `sum(groups) == declared` is the check to make — a check, not an invariant: it holds on
  roughly 99% of studies and fails three distinct ways. `phs000145` has several subject
  tables and the wrong one is smaller; `phs003067` has a tree *ahead* of the catalogue, so
  the declared figure is the older release's; `phs000128` has multiple rows per subject, so
  neither the grouped sum nor the bare row matches. Report a mismatch, do not assert it away;
  `sum(groups) == whole-study row` is not, and asserting the second one raises a false
  alarm on every study with un-consented subjects in its pedigree.

Observed 2026-12-17 against `phs000215.v2.p1`, `phs000401`, `phs000313` and dbGaP FHIR
API `x1` — the version strings and counts move when dbGaP re-versions a study, so a
mismatch there is drift to investigate; a failure of one of the four assertions above
means this skill is wrong about the source:

```
versions on tree  : ['v1.p1', 'v2.p1']
newest on tree    : phs000215.v2.p1
declared by dbGaP : phs000215.v2.p1
study name        : Genome-Wide Association Analysis of Biomarkers in the InCHIANTI and BLSA
study types       : ['Population', 'Longitudinal']
DAC               : NIA
consent  (Config) : []
consent  (AuthAcc): ['GRU'] -> ['Summary level data available for use.']
consent  (FHIR)   : ['GRU']
renewal / cancel  : 1 yr / 8 wk
embargo (months)  : 0
statement public  : yes
DUC pdf           : BLSA_and_InCHIANTI_GWAS_Iron_Level_Study_DUC.pdf
linked PMIDs      : 5 of 6 Publication entries

4a versioned _id  : HTTP 200, total=0, entries=0
4b phs000401      : tree v1.p1 ['GRU', 'NPU']  ->  dbGaP declares phs000401.v19.p17 ['HMB-IRB-MDS', 'HMB-IRB-NPU-MDS']
4c var_reports    : 0 in phs000215
4d phs000313      : whole-study row 4718, groups {'c1': 2105} sum 2105, dbGaP declares 2105 subjects

Metadata only. No individual-level genotype or phenotype data was requested.
```

## When not to use this

- **You need the data, and you have no institutional route to applying.** This skill will
  tell you precisely what you cannot have. That is genuinely useful for a feasibility memo
  and useless as a source of data.
- **You want open human genomic data now.** Aggregate allele frequencies, GWAS summary
  statistics and reference panels are published without an application by other resources.
  A summary-level question should not go through dbGaP's front door at all.
- **You want variable-level phenotype detail across many studies.** That lives in the
  `pheno_variable_summaries` data dictionaries, one file per dataset. This skill reads them
  for subject counts; harvesting thousands of them is a different job.
- **The cohort you want is not in dbGaP.** Confirmed above for InCHIANTI and BLSA as
  standalone deposits. Absence from the catalogue is a real answer and worth reporting as
  one, rather than substituting a study that merely sounds similar.

## Sources

- dbGaP — https://dbgap.ncbi.nlm.nih.gov/home
- Authorized Access system — https://dbgap.ncbi.nlm.nih.gov/aa/wga.cgi
- Public study tree — https://ftp.ncbi.nlm.nih.gov/dbgap/studies/
- Study catalogue API — https://dbgap-api.ncbi.nlm.nih.gov/fhir/x1/ResearchStudy/
- Exchange schema, published beside each study's XML — `dbGaPEx2.1.5.xsd`
- Mailman et al. (2007) *Nature Genetics* 39, 1181-1186 — https://doi.org/10.1038/ng1007-1181
- Tryka et al. (2014) *Nucleic Acids Research* 42, D975-D979 — https://doi.org/10.1093/nar/gkt1211

dbGaP study metadata is a work of the US federal government and is in the public domain.
The individual-level genotype and phenotype data it describes is not, and is governed by
each study's Data Use Certification.
