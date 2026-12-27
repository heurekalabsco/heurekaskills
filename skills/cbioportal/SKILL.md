---
name: cbioportal
description: Fetch cBioPortal cancer genomics by study — mutations, GISTIC copy number, mRNA z-scores and clinical data keyed on Entrez id, with alteration frequency over profiled samples only and a per-study licence check.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.1.0
tags: [cbioportal, cancer, multi-omics, entrez, public-data]
covers: [cbioportal, tcga, pancancer atlas, firehose legacy, msk-impact, targeted panel, gene panel, somatic mutation, maf, copy number, gistic, amplification, deep deletion, mrna expression, z-score, rppa, clinical data, survival, tumour, tumor, oncotree, alteration frequency, lung adenocarcinoma, breast, glioblastoma, cancer cell line, ccle, datahub, odbl, human]
papers: [PMID:22588877, PMID:23550210, PMID:37668528, PMID:28481359, PMID:29625048]
access: [open]
datasets: [https://www.cbioportal.org/api/studies/luad_tcga_pan_can_atlas_2018, https://www.cbioportal.org/api/studies/luad_tcga, https://www.cbioportal.org/api/studies/msk_impact_2017, https://www.cbioportal.org/api/gene-panels/IMPACT410, https://www.cbioportal.org/api/studies/gbm_tcga_pub/molecular-profiles, https://www.cbioportal.org/api/studies/msk_met_2021, https://www.cbioportal.org/api/studies/crc_msk_2026]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-26
  against: cBioPortal public instance portalVersion v7.2.8 / dbVersion 3.1.0 / geneTableVersion hgnc_v7_2025.10.7 / Python 3.14.6 standard library only / curl 8.7.1
  executed: 8
  unverified: 0
---
# cBioPortal — cancer genomics by study

cBioPortal, an open-source cancer genomics portal, serves somatic mutations, copy number, expression, protein and clinical data for roughly 550 public
cancer studies — TCGA in three different processings, MSK-IMPACT clinical sequencing, cell-line
panels and hundreds of published cohorts. The public REST API at
`https://www.cbioportal.org/api` is the whole of what it serves publicly, and needs no account
and no key. The git repository of the study files behind it, the *datahub*, used to be the second
route; it is not publicly served any more, which is set out under *Get the files*. Everything
below reads the API.

This skill is about getting numbers out of it that mean what you think they mean. Four
things go wrong silently, and each section below is one of them:

1. **The licence is per study.** Most data are ODbL; nine studies are CC BY-NC-ND, and the only
   place that still says which is a sentence in the study's own free-text description.
2. **The API keys on Entrez gene ids.** Gene symbols that HGNC has since renamed are dropped
   from a lookup without an error — 11 of 13 in the example below.
3. **Not every sample was measured for every gene.** On targeted panels, and in older TCGA
   releases, the right denominator for "altered in X%" is the set of samples *profiled* for that
   gene. The API returns a `0` copy-number value for samples whose panel never covered the gene.
4. **The same tumour type is several studies.** TCGA lung adenocarcinoma is four studies with
   different sample sets, callers, reference genomes and profile names.

Neighbours: `depmap` owns cancer cell-line dependency data and its release pinning (cBioPortal
also carries CCLE mutation and copy-number studies, but not the CRISPR screens). `ncbi-gene`
resolves symbols, aliases and Entrez ids outside cBioPortal. `dbgap` covers the controlled
individual-level tiers — TCGA germline calls and raw reads are there, not here. The NCI Genomic
Data Commons is the upstream source for the `*_tcga_gdc` studies.

## Terms — read them per study, before you use the data

The portal-wide statement is the cBioPortal FAQ's, and the FAQ is no longer online. It is quoted
here **from an archived copy, not a live page** — the Internet Archive's snapshot of 2026-11-02,
which is the most recent capture of that URL to return 200:

> Unless otherwise noted, data in cBioPortal are available under the ODC Open Database License
> with no restrictions on the use of the data, as long as you properly give attribution to the
> original studies. There are some studies that restrict the commercial use of the data, but
> that will be explicitly mentioned in the study information.

Snapshot: `https://web.archive.org/web/20261102171531/https://docs.cbioportal.org/user-guide/faq/`.
As of 2026-12-26 the live documentation site is unavailable — `docs.cbioportal.org` answered 404 at
its root, at this FAQ path and at `/news/`, so no live page is known to carry this statement, and
the portal itself answers 404 on `/terms`, `/about` and `/faq`. ODbL permits commercial use but is
**share-alike**: a public derived database must be offered under ODbL too.

"Explicitly mentioned in the study information" needs checking, and the study's own `description`
from `/api/studies/{id}` is where to check it. Re-derived on 2026-12-26 across all 556 public
studies: **9 descriptions name CC BY-NC-ND**, and the other 547 name no licence at all.

`asclc_msk_2024`, `hcc_msk_2024`, `msk_chord_2024`, `msk_ctdna_vte_2024`, `msk_impact_50k_2026`,
`msk_met_2021`, `pancreas_msk_2024`, `panet_msk_2018`, `prostate_msk_2024`

The same nine as on 2026-11-15, when the portal held 552 studies. Treat them as non-commercial and
contact the data owner (the descriptions name `datarequests@mskcc.org`) before any commercial use.
For the rest the reader route is open to everyone, academic and commercial, on the ODbL default —
a default now evidenced only by the archived page quoted above.

**The table below is a record of a measurement, not a check you can repeat.** It was made on
2026-11-15 against the datahub's per-study `LICENSE` files, which are no longer served at all
(*Get the files*), so every column that mentions one is unreproducible and nothing in this skill
re-derives it. It is kept because it is the evidence for the paragraph after it.

| where the notice lived, measured 2026-11-15 | studies, of 552 |
|---|---|
| study description says CC BY-NC-ND **and** datahub `LICENSE` says CC BY-NC-ND | 1 (`msk_chord_2024`) |
| description says CC BY-NC-ND, datahub folder has **no** `LICENSE` | 7 (`asclc_msk_2024`, `hcc_msk_2024`, `msk_ctdna_vte_2024`, `msk_impact_50k_2026`, `pancreas_msk_2024`, `panet_msk_2018`, `prostate_msk_2024`) |
| description says CC BY-NC-ND, datahub `LICENSE` says **ODbL** | 1 (`msk_met_2021`) |
| datahub `LICENSE` ODbL / TCGA GDAC / CC-BY-4.0, no notice in description | 282 / 89 / 1 |
| neither — the FAQ's ODbL default applies | 171 |

A check that read only the `LICENSE` file missed eight of the nine non-commercial studies, and on
`msk_met_2021` read the opposite of the description. The description was already the more reliable
of the two sources, which is why narrowing to it loses no non-commercial study. What it does lose
is detail: the 89 TCGA studies whose folders named the "Broad Institute GDAC TCGA Analysis Pipeline
License", and warned that the data are preliminary, now have nothing study-specific the API can
show, so `study_terms` reports them on the ODbL default. Their terms did not change; the ability to
read them from here did.

## The API in one screen

Every resource answers `GET`; anything that takes a list of genes or samples is a `POST` to a
path ending in `/fetch` with a JSON body. The GET forms take **one** gene per request and most
require a `sampleListId`; the POST forms take lists and do not.

```bash
# What is being served right now -- record this with any result.
curl -s https://www.cbioportal.org/api/info | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['portalVersion'], d['dbVersion'], d['geneTableVersion'])"

# GET: one gene, sample list required (without it: 400 'Request parameter is missing: sampleListId')
curl -s "https://www.cbioportal.org/api/molecular-profiles/luad_tcga_pan_can_atlas_2018_mutations/mutations?sampleListId=luad_tcga_pan_can_atlas_2018_all&entrezGeneId=3845" \
  | python3 -c "import json,sys; print(len(json.load(sys.stdin)), 'KRAS mutation rows')"

# POST: many genes, profile id instead of a sample list
curl -s -X POST -H "Content-Type: application/json" \
  -d '{"molecularProfileIds":["luad_tcga_pan_can_atlas_2018_mutations"],"entrezGeneIds":[7157,1956,3845]}' \
  https://www.cbioportal.org/api/mutations/fetch \
  | python3 -c "import json,sys; print(len(json.load(sys.stdin)), 'TP53+EGFR+KRAS mutation rows')"

# projection=META returns no body and puts the count in a header
curl -s -D - -o /dev/null "https://www.cbioportal.org/api/molecular-profiles/luad_tcga_pan_can_atlas_2018_mutations/mutations?sampleListId=luad_tcga_pan_can_atlas_2018_all&entrezGeneId=7157&projection=META" \
  | grep -i total-count
```

```
v7.2.8 3.1.0 hgnc_v7_2025.10.7
172 KRAS mutation rows
572 TP53+EGFR+KRAS mutation rows
total-count: 314
```

What the responses mean, measured 2026-11-15 and the last row 2026-12-26:

| request | answer | read it as |
|---|---|---|
| unknown study or profile | `404 {"message":"Study not found: …"}` | a real error |
| GET on a POST-only path, or the reverse | `405` | wrong verb |
| `pageSize` above 10,000,000 | `400 pageSize must be less than or equal to 10000000` | the only page cap |
| **misspelt `sampleListId`** in a POST body | **`200 []`** | not "no mutations" — check the list exists first (`GET /api/sample-lists/{id}` 404s honestly) |
| **unknown Entrez id** | **`200 []`** | same — resolve genes before fetching |
| `/mutations/fetch` with no `molecularProfileIds` | `400 interceptedMutationMultipleStudyFilter must be true` | name the profile |
| **`entrezGeneIds` on `/gene-panel-data/fetch`** | **`200`, every row of the study** | the key is dropped, not applied — these rows are per sample, not per gene. See *Alteration frequency* |

**Size, not paging, is the limit.** The default `pageSize` is 10,000,000, so one call returns
everything: all 157,142 mutations of `luad_tcga_pan_can_atlas_2018` came back as 122 MB in 21 s,
and all 478,790 of `msk_impact_50k_2026` as 359 MB in 53 s. `pageSize`/`pageNumber` work on the
POST endpoints (ten pages of 1,000 reproduced a 9,192-row single call exactly). A whole study in
one call is now the only route there is — see *Get the files*.

The default `projection=SUMMARY` row carries `entrezGeneId` and **no gene symbol**. Ask for
`projection=DETAILED` if you want the symbol echoed, or join on the id yourself.

## Helpers

Every Python block below imports from this file. Save it as `cbio.py` in the working directory.
Standard library only.

```python
"""Minimal cBioPortal client: standard library only, keyed on Entrez gene ids."""
import json, re, urllib.error, urllib.parse, urllib.request

API = "https://www.cbioportal.org/api"
HDR = {"Content-Type": "application/json", "Accept": "application/json",
       "User-Agent": "cbioportal-skill"}


def api(path, body=None, **params):
    """GET when body is None, POST otherwise. Raises on any non-2xx, with the
    server's message -- but a 200 with [] is NOT an error here, and the API
    returns exactly that for a misspelt sample list or gene id."""
    url = API + path + ("?" + urllib.parse.urlencode(params) if params else "")
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, headers=HDR,
                                 method="GET" if body is None else "POST")
    try:
        with urllib.request.urlopen(req, timeout=300) as fh:
            raw = fh.read()
    except urllib.error.HTTPError as e:
        msg = e.read()[:200].decode(errors="replace")
        raise RuntimeError(f"HTTP {e.code} {path}: {msg}") from None
    return json.loads(raw) if raw else None


def resolve_genes(symbols):
    """Symbol -> Entrez id. /genes/fetch drops unknown symbols without a word,
    so every symbol it did not return is retried as an alias, and anything
    still unresolved or ambiguous is raised rather than skipped."""
    found = {g["hugoGeneSymbol"]: g["entrezGeneId"]
             for g in api("/genes/fetch", list(symbols), geneIdType="HUGO_GENE_SYMBOL")}
    out, renamed, problems = {}, {}, {}
    for s in symbols:
        if s in found:
            out[s] = found[s]
            continue
        hits = api("/genes", alias=s)
        if len(hits) == 1:
            out[s] = hits[0]["entrezGeneId"]
            renamed[s] = hits[0]["hugoGeneSymbol"]
        else:
            problems[s] = [(h["entrezGeneId"], h["hugoGeneSymbol"]) for h in hits]
    if problems:
        raise LookupError(f"unresolved or ambiguous symbols: {problems}")
    return out, renamed


def pick_profile(study_id, alteration, datatype, contains=None):
    """Exactly one molecular profile, or an error naming the candidates.
    Taking the first match is how a z-score reference or a CNA caller gets
    chosen by accident."""
    hits = [p["molecularProfileId"] for p in api(f"/studies/{study_id}/molecular-profiles")
            if p["molecularAlterationType"] == alteration and p["datatype"] == datatype
            and (contains is None or p["molecularProfileId"].endswith(contains))]
    if len(hits) != 1:
        raise LookupError(f"{study_id}: {len(hits)} {alteration}/{datatype} profiles "
                          f"{hits} -- name one explicitly")
    return hits[0]


def profiled_samples(profile_id, entrez_ids):
    """Samples actually profiled for each gene in this profile. A sample on a
    targeted panel is profiled only for the genes on that panel; a sample with
    no panel id and profiled=True was assayed genome-wide."""
    rows = api("/gene-panel-data/fetch", {"molecularProfileIds": [profile_id]})
    panels = {pid: {g["entrezGeneId"] for g in api(f"/gene-panels/{pid}")["genes"]}
              for pid in {r["genePanelId"] for r in rows if r.get("genePanelId")}}
    return {e: {r["sampleId"] for r in rows if r["profiled"] and
                (r.get("genePanelId") is None or e in panels[r["genePanelId"]])}
            for e in entrez_ids}, len(rows), sorted(panels)


def study_terms(study_id):
    """What governs this study's data. The description is the only licence signal
    the API carries -- /studies/{id} serves no licence field of any kind -- so this
    reads the description and nothing else. The datahub LICENSE files this used to
    read as a second source are no longer served; see 'Get the files'.
    The 'stated' verdict matches no study today (all nine notices are
    non-commercial) and is kept so a future ODbL-in-description study is reported
    as having study-specific text rather than falling to the default."""
    st = api(f"/studies/{study_id}")
    desc = re.sub(r"<[^>]+>", "", st.get("description", ""))
    m = re.search(r".{0,160}(licen[cs]e|non-?commercial).{0,120}", desc, re.I | re.S)
    notice = m.group(0).strip() if m else None
    nc = re.compile(r"NonCommercial|non-?commercial|BY-NC", re.I)
    if notice and nc.search(notice):
        verdict = "NON-COMMERCIAL"
    elif notice:
        verdict = "stated"
    else:
        verdict = "nothing study-specific: ODbL default per the archived cBioPortal FAQ"
    return {"studyId": study_id, "importDate": st.get("importDate"),
            "description_notice": notice, "verdict": verdict}


DEEP_DEL = (-2, -1.5)   # both are deep deletion in the portal's own counts


def alteration_frequency(entrez_ids, mut_profile, cna_profile=None):
    """Per gene: altered / profiled, never altered / all samples. A gene with no
    profiled sample gets None, not 0.0 -- 0 of 0 is not a frequency.
    CNA counts amplification (+2) and deep deletion, which is -2 OR -1.5: the
    importer stores 'partial deletion' as -1.5 and the portal counts it as -2.
    'any' is mutations plus those CNAs, over samples profiled by BOTH profiles;
    structural variants (fusions) are not counted."""
    ids = list(entrez_ids)
    mprof, _, _ = profiled_samples(mut_profile, ids)
    muts = api("/mutations/fetch", {"molecularProfileIds": [mut_profile], "entrezGeneIds": ids})
    cprof, cna = ({e: set() for e in ids}, [])
    if cna_profile:
        cprof, _, _ = profiled_samples(cna_profile, ids)
        cna = api("/molecular-data/fetch", {"molecularProfileIds": [cna_profile],
                                            "entrezGeneIds": ids})
    frac = lambda a, b: round(len(a) / len(b), 4) if b else None
    out = []
    for e in ids:
        mut = {m["sampleId"] for m in muts if m["entrezGeneId"] == e} & mprof[e]
        amp = {c["sampleId"] for c in cna if c["entrezGeneId"] == e and c["value"] == 2} & cprof[e]
        dele = {c["sampleId"] for c in cna if c["entrezGeneId"] == e and c["value"] in DEEP_DEL} & cprof[e]
        both = mprof[e] & cprof[e]
        out.append({"entrezGeneId": e,
                    "mutated": len(mut), "mut_profiled": len(mprof[e]),
                    "mut_freq": frac(mut, mprof[e]),
                    "amp": len(amp), "homdel": len(dele), "cna_profiled": len(cprof[e]),
                    "cna_freq": frac(amp | dele, cprof[e]) if cna_profile else None,
                    "any_altered": len((mut | amp | dele) & both) if cna_profile else None,
                    "any_profiled": len(both) if cna_profile else None,
                    "any_freq": frac((mut | amp | dele) & both, both) if cna_profile else None})
    return out
```

Check the licence of every study you are about to use:

```python
from cbio import study_terms

for s in ["luad_tcga_pan_can_atlas_2018", "msk_impact_2017", "msk_chord_2024",
          "msk_met_2021", "luad_tcga_gdc"]:
    t = study_terms(s)
    notice = t["description_notice"]
    print(f"{s:30} {t['verdict']}")
    print(f"{'':30} notice: {notice and ' '.join(notice.split())[-72:].lstrip()}")
```

```
luad_tcga_pan_can_atlas_2018   nothing study-specific: ODbL default per the archived cBioPortal FAQ
                               notice: None
msk_impact_2017                nothing study-specific: ODbL default per the archived cBioPortal FAQ
                               notice: None
msk_chord_2024                 NON-COMMERCIAL
                               notice: D 4.0 license. For commercial use, please contact datarequests@mskcc.org
msk_met_2021                   NON-COMMERCIAL
                               notice: This data is available under the Creative Commons BY-NC-ND 4.0 license.
luad_tcga_gdc                  nothing study-specific: ODbL default per the archived cBioPortal FAQ
                               notice: None
```

`msk_impact_2017` reads as the default here and used to read as `stated`, on the strength of a
datahub `LICENSE` that said ODbL — the same answer by a different route. `luad_tcga_pan_can_atlas_2018`
also used to read as `stated`, from the TCGA GDAC notice. Both now fall to the portal-wide default,
which is the honest report of what the API can show.

## Genes: key on Entrez, and never trust a symbol lookup that did not complain

Every data endpoint takes `entrezGeneIds`. The way in from a symbol is `/genes/fetch` with
`geneIdType=HUGO_GENE_SYMBOL`, and it **returns only the symbols it recognises, in alphabetical
order, with no record of the rest**. The gene table is HGNC as of the `geneTableVersion` in
`/api/info`, so any gene list older than the last rename round loses genes:

```python
from cbio import api, resolve_genes

# A 2017-era cancer gene list, written the way that year's papers wrote it.
old = ["TP53", "KRAS", "MLL2", "MLL3", "FAM123B", "MRE11A", "FAM175A", "H3F3A",
       "WHSC1", "MYCL1", "PAK7", "FAM46C", "PARK2"]
got = api("/genes/fetch", old, geneIdType="HUGO_GENE_SYMBOL")
print(f"/genes/fetch: asked {len(old)}, got {len(got)}: {[g['hugoGeneSymbol'] for g in got]}")

ids, renamed = resolve_genes(old)
print(f"resolve_genes: {len(ids)} resolved, {len(renamed)} via alias")
for s, new in renamed.items():
    print(f"  {s:8} -> {new:9} Entrez {ids[s]}")
```

```
/genes/fetch: asked 13, got 2: ['KRAS', 'TP53']
resolve_genes: 13 resolved, 11 via alias
  MLL2     -> KMT2D     Entrez 8085
  MLL3     -> KMT2C     Entrez 58508
  FAM123B  -> AMER1     Entrez 139285
  MRE11A   -> MRE11     Entrez 4361
  FAM175A  -> ABRAXAS1  Entrez 84142
  H3F3A    -> H3-3A     Entrez 3020
  WHSC1    -> NSD2      Entrez 7468
  MYCL1    -> MYCL      Entrez 4610
  PAK7     -> PAK5      Entrez 57144
  FAM46C   -> TENT5C    Entrez 54855
  PARK2    -> PRKN      Entrez 5071
```

Alias resolution is a repair, not a guarantee. **`MLL2` is the worked hazard.** In human HGNC
history it is KMT2D, and cBioPortal's alias table says so. But the numbering was used both ways
in the literature, and in mouse it is worse: NCBI Gene lists `Mll2` as an alias of *both* mouse
`Kmt2b` (Gene 75410) and mouse `Kmt2d` (Gene 381022), and `Kmt2d` also carries `Mll4` and
`KMT2B` as aliases (read 2026-11-15). A gene list that came from a mouse paper, or a paper that
followed the other numbering, resolves cleanly to the wrong gene. When `resolve_genes` reports a
rename, read what the source meant; `ncbi-gene` is the place to inspect a symbol's history.

Mutation rows carry the id, and `projection=DETAILED` adds the symbol — always the *current*
symbol, never the one the study was published under. Join on the id. `/mutations/fetch` on
`msk_impact_2017_mutations` for Entrez `8085`, `139285` and `3020` returned 1,210, 233 and 29 rows
on 2026-12-26, every one echoing `KMT2D`, `AMER1` and `H3-3A`; a text match for the 2017 spellings
`MLL2`, `FAM123B` and `H3F3A` over those same rows finds **zero**.

## Studies, profiles and sample lists

A **study** (`luad_tcga_pan_can_atlas_2018`) holds **molecular profiles** — one per data type and
processing (`…_mutations`, `…_gistic`, `…_rna_seq_v2_mrna_median_all_sample_Zscores`) — and
**sample lists** (`…_all`, `…_sequenced`, `…_cna`, `…_3way_complete`). Pick profiles by
`molecularAlterationType` and `datatype`, and always by name when more than one matches:

```python
from cbio import api, pick_profile

S = "luad_tcga_pan_can_atlas_2018"
for p in api(f"/studies/{S}/molecular-profiles"):
    print(f"  {p['molecularAlterationType']:24} {p['datatype']:12} {p['molecularProfileId'][len(S)+1:]}")
print()
for sl in api(f"/studies/{S}/sample-lists", projection="DETAILED"):
    print(f"  {sl['sampleListId'][len(S)+1:]:16} {sl['sampleCount']:4}  {sl['name']}")

for args in [("MRNA_EXPRESSION", "Z-SCORE"), ("COPY_NUMBER_ALTERATION", "DISCRETE")]:
    for study in (S, "gbm_tcga_pub"):
        try:
            print(f"{study}: {pick_profile(study, *args)}")
        except LookupError as e:
            print(f"refused -> {e}")
```

```
  GENERIC_ASSAY            CATEGORICAL  armlevel_cna
  GENERIC_ASSAY            LIMIT-VALUE  genetic_ancestry
  COPY_NUMBER_ALTERATION   DISCRETE     gistic
  COPY_NUMBER_ALTERATION   LOG2-VALUE   log2CNA
  GENERIC_ASSAY            LIMIT-VALUE  methylation_hm27_hm450_merge
  GENERIC_ASSAY            LIMIT-VALUE  methylation_hm450
  MUTATION_EXTENDED        MAF          mutations
  MRNA_EXPRESSION          CONTINUOUS   rna_seq_v2_mrna
  MRNA_EXPRESSION          Z-SCORE      rna_seq_v2_mrna_median_Zscores
  MRNA_EXPRESSION          Z-SCORE      rna_seq_v2_mrna_median_all_sample_Zscores
  MRNA_EXPRESSION          Z-SCORE      rna_seq_v2_mrna_median_all_sample_ref_normal_Zscores
  PROTEIN_LEVEL            LOG2-VALUE   rppa
  PROTEIN_LEVEL            Z-SCORE      rppa_Zscores
  STRUCTURAL_VARIANT       SV           structural_variants

  3way_complete     503  Complete samples
  all               566  All samples
  cna               511  Samples with CNA data
  cnaseq            507  Samples with mutation and CNA data
  log2CNA           511  Samples with log2 copy-number data
  methylation_all   562  Samples with methylation data
  methylation_hm450  456  Samples with methylation data (HM450)
  rna_seq_v2_mrna   510  Samples with mRNA data (RNA Seq V2)
  rppa              360  Samples with protein data (RPPA)
  sequenced         566  Samples with mutation data
  sv                510  Samples with SV data
refused -> luad_tcga_pan_can_atlas_2018: 3 MRNA_EXPRESSION/Z-SCORE profiles ['luad_tcga_pan_can_atlas_2018_rna_seq_v2_mrna_median_Zscores', 'luad_tcga_pan_can_atlas_2018_rna_seq_v2_mrna_median_all_sample_Zscores', 'luad_tcga_pan_can_atlas_2018_rna_seq_v2_mrna_median_all_sample_ref_normal_Zscores'] -- name one explicitly
refused -> gbm_tcga_pub: 4 MRNA_EXPRESSION/Z-SCORE profiles ['gbm_tcga_pub_mirna_median_Zscores', 'gbm_tcga_pub_mrna_median_Zscores', 'gbm_tcga_pub_mrna_median_all_sample_Zscores', 'gbm_tcga_pub_mrna_merged_median_Zscores'] -- name one explicitly
luad_tcga_pan_can_atlas_2018: luad_tcga_pan_can_atlas_2018_gistic
refused -> gbm_tcga_pub: 2 COPY_NUMBER_ALTERATION/DISCRETE profiles ['gbm_tcga_pub_cna_consensus', 'gbm_tcga_pub_cna_rae'] -- name one explicitly
```

Both refusals are the point:

- **Three z-score references.** `…_median_Zscores` is relative to *diploid* tumours (the id does
  not say so; the profile name does), `…_all_sample_Zscores` to all tumours, `…_ref_normal_…` to
  normal tissue. "EGFR z > 2" in this study is **82, 12 or 67 of 510** samples depending on which
  you opened; for ERBB2 it is **55, 7 or 271**. State the reference beside every z-score threshold.
  Older studies add more: `gbm_tcga_pub` has four, one of them microRNA filed under
  `MRNA_EXPRESSION`.
- **Two discrete CNA callers.** `gbm_tcga_pub` has a consensus and an RAE profile. CDKN2A deep
  deletion is 114 samples in one, 95 in the other, and the portal's study summary shows **118** —
  their union. Taking the first match silently picks one of three answers.

Discrete copy number is GISTIC-style: `-2` deep deletion, `-1` shallow loss, `0` diploid, `1`
gain, `2` amplification — **plus `-1.5`**, which the file-format docs do not list. The importer
(`cbioportal-core`, `ImportTabDelimData.java`) names it a *partial deletion* and files it as a deep
deletion (`-2`) in the portal's alteration tables, so the portal's counts treat it as one.
`/molecular-data/fetch` returns the raw `-1.5`; `/molecular-profiles/{id}/discrete-copy-number/fetch`
(default `HOMDEL_AND_AMP`; pass `discreteCopyNumberEventType=ALL` for the rest) returns it already
mapped to `-2`. A filter on `value == -2` therefore undercounts deep deletion. In `crc_msk_2026`, TP53
on 2026-11-15 read `{0: 2855, -2: 26, -1.5: 7, 2: 1}` from `/molecular-data/fetch`; the portal
says 33 deep deletions. `-1.5` also appears in `msk_chord_2024`, `breast_msk_2026`, `mycf_msk_2026`,
`biliary_tract_msk_2026`, `lms_msk_2026` and `prad_idhmut_msk_2025`, all recent MSK-IMPACT imports.
Count deep deletion as `value in (-2, -1.5)`.

The same endpoint can also omit samples: for TP53 in `crc_msk_2026` it
returned rows for 2,889 of the 7,237 samples `/gene-panel-data/fetch` marks profiled. A missing
row is not altered, which is how `alteration_frequency` and the portal both count it — but a CNA
TSV built from this endpoint is not a full sample-by-gene matrix.

Clinical data come back in long form — one row per sample (or patient) per attribute, values
always strings — from `/studies/{id}/clinical-data?clinicalDataType=SAMPLE` or `=PATIENT`.
`AGE`, `SEX` and `OS_MONTHS` are patient attributes; join them to samples through `patientId`
(every sample row carries it). A
sample with no row for an attribute has no value; there is no explicit NA.

## One tumour type, several studies

TCGA lung adenocarcinoma, 2026-11-15, KRAS mutation per the portal's own counts:

| study | name | genome | samples | KRAS altered / profiled | ÷ all samples |
|---|---|---|---|---|---|
| `luad_tcga_pan_can_atlas_2018` | PanCancer Atlas | hg19 | 566 | 168 / 566 = **29.7%** | 29.7% |
| `luad_tcga` | Firehose Legacy | hg19 | 586 | 75 / 230 = **32.6%** | **12.8%** |
| `luad_tcga_pub` | Nature 2014 | hg19 | 230 | 75 / 230 = **32.6%** | 32.6% |
| `luad_tcga_gdc` | TCGA GDC, 2025 | hg38 | 571 | 149 / 559 = **26.7%** | 26.1% |

These are not interchangeable copies. PanCancer Atlas has whole-exome mutation calls for all 566
of its samples, made uniformly across the 33 PanCancer tumour types; Firehose Legacy has more
samples but mutation calls for only 230 — exactly the 230 sequenced samples of the 2014 paper; the
GDC study is re-processed on hg38 with a different profile vocabulary (`…_cna`, not `…_gistic`;
`…_mrna_seq_tpm_Zscores`, not `…_rna_seq_v2_…`). 564 sample ids are shared between PanCancer
Atlas and Firehose Legacy, 22 are Legacy-only and 2 are PanCan-only. Use PanCancer Atlas for
cross-tumour TCGA work unless you have a reason not to, name the study id in every figure, and
never pool two of these — the shared sample ids would be counted twice.

## Alteration frequency: the denominator is the profiled samples

"Altered in X% of samples" divides by the samples **measured for that gene**, which is often
fewer than the samples in the study:

- **Targeted panels.** `msk_impact_2017` sequenced 2,809 samples on IMPACT341 and 8,136 on
  IMPACT410. The 69 genes added in IMPACT410 — `CXCR4`, `CALR`, `ANKRD11` among them — were not
  measured in the first 2,809.
- **Unsequenced samples.** `luad_tcga` has 586 samples and mutation data for 230. Dividing KRAS by
  586 gives 12.8% for a gene mutated in about a third of lung adenocarcinomas.
- **Copy number reports 0 for unmeasured genes.** `/molecular-data/fetch` on `msk_impact_2017_cna`
  returns a row for all 10,945 samples for CXCR4, and the 2,809 IMPACT341 samples carry the value
  `0` — "diploid" for a gene nobody measured.
- **Off-panel calls exist.** One ANKRD11 missense (`P-0003054-T01-IM3`, D1295N) sits in an
  IMPACT341 sample. The portal counts it in `numberOfAlteredCases` (212) and excludes it from
  `numberOfAlteredCasesOnPanel` (211). `alteration_frequency` uses the on-panel count, so numerator
  and denominator describe the same samples.
- **"any" is mutations plus ±2 copy number, nothing else.** `alteration_frequency` does not read
  the `…_structural_variants` profile, so fusions are not in `any_freq`, and a fusion-driven gene
  reads lower than the portal's "altered", which counts structural variants. In `msk_impact_2017`
  on 2026-11-15, 48 ALK, 40 ROS1 and 31 RET samples carried a structural variant and no mutation
  in that gene (`/structural-variant/fetch`, matched on `site1EntrezGeneId`/`site2EntrezGeneId`).
  For those genes, fetch the structural variants and add them yourself, with the same
  profiled-sample denominator rule.

**"Often fewer" is not "always fewer", and the rule does not depend on it.** The profiled count
frequently equals the study size: TP53 is on every IMPACT panel, so its denominator in
`msk_impact_2017` is all 10,945 samples; PanCancer Atlas has mutation calls for all 566 of its
samples, and `luad_tcga_pub` for all 230 of its own. Of the four TCGA LUAD studies, KRAS is
profiled in strictly fewer samples than the study holds in only two. The rule is about *which*
samples the denominator names, not about the number being smaller — so never write a check, or a
sanity test on your own output, that requires the profiled count to be below the study size. It
will refuse the majority of correctly counted genes. Assert `0 < profiled <= allSampleCount` and
report the gap.

`/gene-panel-data/fetch` says which panel each sample was run on (`genePanelId`, or none for
whole-exome) and whether it was profiled at all; `/gene-panels/{id}` lists the panel's genes.

**It accepts `entrezGeneIds` and ignores it.** *The API in one screen* above says a `/fetch` path
takes a list of genes, and `/genes/fetch`, `/mutations/fetch` and `/molecular-data/fetch` all do —
this page sends one to each of them — so sending one here is the natural next move. This endpoint
takes the key and drops it, with no error and no warning. On 2026-12-26 a
POST of `{"molecularProfileIds": ["msk_impact_2017_mutations"], "entrezGeneIds": [7852]}` returned
`200` and **10,945 rows — the study's entire sample count** — every one carrying
`"entrezGeneId": null` and `"profiled": true`. The response was byte-for-byte identical to the same
call with no `entrezGeneIds` at all, and identical again asking for the nonexistent id `999999999`:
the parameter is not filtered loosely, it is not read. These are per-sample rows, not per-gene, and
`profiled` means *this sample was profiled in this molecular profile* — never *profiled for the
gene you asked about*. Read it as the latter and CXCR4's denominator becomes 10,945 instead of
8,136, turning 0.47% into 0.35%: the same wrong figure as dividing by the whole study, reached by a
route that looks like it asked about the gene. The fix is what `profiled_samples` above already
does — send `molecularProfileIds` alone, then read `genePanelId` per sample and intersect with the
panel's gene list from `/gene-panels/{id}`.

Measured the same day, from the panels themselves: `msk_impact_2017` runs IMPACT341 (341 genes,
2,809 samples) and IMPACT410 (410 genes, 8,136 samples), no sample is profiled without a panel, and
2,809 + 8,136 = 10,945 = `allSampleCount`. TP53 is on both panels, so its denominator is every
sample; CXCR4 is on IMPACT410 only, so its denominator is 8,136.

The portal's study summary endpoints compute the same thing server-side, which makes them the check:

```python
from cbio import api, alteration_frequency

for study, genes in [("msk_impact_2017", {7852: "CXCR4", 7157: "TP53", 29123: "ANKRD11"}),
                     ("luad_tcga", {3845: "KRAS"})]:
    n_all = api(f"/studies/{study}")["allSampleCount"]
    server = {g["entrezGeneId"]: g for g in api("/mutated-genes/fetch", {"studyIds": [study]})}
    rows = alteration_frequency(genes, f"{study}_mutations")
    for r in rows:
        s = server[r["entrezGeneId"]]
        if not (r["mut_profiled"] == s["numberOfProfiledCases"]): raise AssertionError((r, s))
        if not (r["mutated"] == s["numberOfAlteredCasesOnPanel"]): raise AssertionError((r, s))
        print(f"{study:16} {genes[r['entrezGeneId']]:8} {r['mutated']:5} / {r['mut_profiled']:5}"
              f" = {r['mut_freq']:.2%}   (÷ all {n_all}: {r['mutated'] / n_all:.2%})")

# Deep deletion includes -1.5: TP53 in crc_msk_2026 against the portal's own CNA count.
cna_srv = {(g["entrezGeneId"], g["alteration"]): g["numberOfAlteredCasesOnPanel"]
           for g in api("/cna-genes/fetch", {"studyIds": ["crc_msk_2026"]})}
tp53 = alteration_frequency([7157], "crc_msk_2026_mutations", "crc_msk_2026_cna")[0]
if not (tp53["homdel"] == cna_srv[(7157, -2)] and tp53["amp"] == cna_srv[(7157, 2)]):
    raise AssertionError((tp53, cna_srv))
print(f"crc_msk_2026     TP53 deep deletions {tp53['homdel']}, amplifications {tp53['amp']} = portal")

# A gene no sample was profiled for has no frequency.
print(alteration_frequency([29123], "gbm_tcga_pub_mutations", "gbm_tcga_pub_cna_rae")[0])
```

```
msk_impact_2017  CXCR4       38 /  8136 = 0.47%   (÷ all 10945: 0.35%)
msk_impact_2017  TP53      4538 / 10945 = 41.46%   (÷ all 10945: 41.46%)
msk_impact_2017  ANKRD11    211 /  8136 = 2.59%   (÷ all 10945: 1.93%)
luad_tcga        KRAS        75 /   230 = 32.61%   (÷ all 586: 12.80%)
crc_msk_2026     TP53 deep deletions 33, amplifications 1 = portal
{'entrezGeneId': 29123, 'mutated': 0, 'mut_profiled': 0, 'mut_freq': None, 'amp': 0, 'homdel': 0, 'cna_profiled': 203, 'cna_freq': 0.0, 'any_altered': 0, 'any_profiled': 0, 'any_freq': None}
```

The same comparison — panel-aware profiled count and on-panel altered count against
`/mutated-genes/fetch`, and CNA amplification and deep deletion (`-2` or `-1.5`) against
`/cna-genes/fetch` — agreed exactly for seven genes in
seven studies on 2026-11-15: both TCGA LUAD processings above plus `luad_tcga_gdc`,
`msk_impact_2017`, `msk_impact_50k_2026` (four IMPACT panels, 54,331 samples), `ccle_broad_2019`
(cell lines, 1,570 of 1,739 sequenced) and `gbm_tcga_pub` (Nature 2008, a 600-gene targeted panel, 91 of
206 sequenced). The one disagreement was the two-caller CNA case above, which `pick_profile`
refuses.

## Pinning: the portal serves only its latest import

The API has no version parameter. What it serves for a study is whatever was last imported, and
`importDate` on `/api/studies/{id}` is the only stamp. It moves: `luad_tcga_pan_can_atlas_2018`
read `2026-12-07` on 2026-12-26 and `2026-06-04` on 2026-11-15, with identical sample counts and
KRAS counts either side of that re-import. Record it, with `portalVersion`, `dbVersion` and
`geneTableVersion` from `/api/info`, beside every number.

**There is no second pin any more.** The datahub was the version-controlled copy — a commit SHA
there pinned every file of a study, and the git-LFS pointers made a download verifiable byte for
byte. It is no longer publicly served (*Get the files*), so `importDate` plus the `/api/info`
versions is the whole of what a result can be tied to, for every one of the 556 public studies
rather than only the 57 that had no datahub folder when that was last measurable on 2026-11-15.
Record all four fields or the number cannot be matched to anything later.

## Get the files

One route, ending in files on disk with a manifest that says what they are. The second route this
section used to document — whole study files from the datahub, pinned to a commit — is gone, and
what happened to it is recorded below so nobody rediscovers it the slow way.

**A gene-set slice from the API.** Mutations, discrete copy number, one named z-score
profile, clinical data and the frequency table for a handful of genes in one study. Under a
minute:

```python
import csv, json, os
from cbio import api, resolve_genes, pick_profile, study_terms, alteration_frequency

STUDY = "luad_tcga_pan_can_atlas_2018"
GENES = ["KRAS", "EGFR", "STK11", "KEAP1", "TP53", "CDKN2A"]
Z_REF = "_rna_seq_v2_mrna_median_all_sample_Zscores"     # z relative to all tumours
OUT = f"Data/cbioportal/{STUDY}"
os.makedirs(OUT, exist_ok=True)

terms = study_terms(STUDY)
if terms["verdict"].startswith("NON-COMMERCIAL"):
    print(f"NOTE {STUDY} is non-commercial: {terms['description_notice']}")
ids, renamed = resolve_genes(GENES)
sym = {v: k for k, v in ids.items()}
mut_p = pick_profile(STUDY, "MUTATION_EXTENDED", "MAF")
cna_p = pick_profile(STUDY, "COPY_NUMBER_ALTERATION", "DISCRETE")
z_p = pick_profile(STUDY, "MRNA_EXPRESSION", "Z-SCORE", contains=Z_REF)
E = sorted(ids.values())


def write(name, header, rows):
    with open(f"{OUT}/{name}", "w", newline="") as fh:
        w = csv.writer(fh, delimiter="\t")
        w.writerow(header)
        w.writerows(rows)
    return len(rows)


MUT_COLS = ["sampleId", "patientId", "entrezGeneId", "proteinChange", "mutationType",
            "variantType", "chr", "startPosition", "endPosition", "referenceAllele",
            "variantAllele", "tumorAltCount", "tumorRefCount", "ncbiBuild"]
muts = api("/mutations/fetch", {"molecularProfileIds": [mut_p], "entrezGeneIds": E})
n_mut = write("mutations.tsv", MUT_COLS + ["symbol"],
              [[m.get(c) for c in MUT_COLS] + [sym[m["entrezGeneId"]]] for m in muts])

for name, prof in [("cna.tsv", cna_p), ("mrna_z.tsv", z_p)]:
    vals = api("/molecular-data/fetch", {"molecularProfileIds": [prof], "entrezGeneIds": E})
    n = write(name, ["sampleId", "entrezGeneId", "symbol", "value"],
              [[v["sampleId"], v["entrezGeneId"], sym[v["entrezGeneId"]], v["value"]] for v in vals])
    print(f"{name:14} {n:6} rows  {prof}")

for kind in ("SAMPLE", "PATIENT"):
    rows = api(f"/studies/{STUDY}/clinical-data", clinicalDataType=kind)
    keys = ["sampleId", "patientId"] if kind == "SAMPLE" else ["patientId"]
    n = write(f"clinical_{kind.lower()}.tsv", keys + ["attribute", "value"],
              [[r[k] for k in keys] + [r["clinicalAttributeId"], r["value"]] for r in rows])
    print(f"clinical_{kind.lower()}.tsv {n:6} rows (long form)")

freq = alteration_frequency(E, mut_p, cna_p)
write("frequency.tsv", ["symbol"] + list(freq[0]), [[sym[f["entrezGeneId"]]] + list(f.values()) for f in freq])
print(f"mutations.tsv  {n_mut:6} rows  {mut_p}")

info = api("/info")
manifest = {"study": STUDY, "importDate": terms["importDate"], "terms": terms,
            "portalVersion": info["portalVersion"], "dbVersion": info["dbVersion"],
            "geneTableVersion": info["geneTableVersion"],
            "profiles": {"mutations": mut_p, "cna": cna_p, "mrna_z": z_p},
            "genes": {s: ids[s] for s in GENES}, "renamed_on_resolution": renamed,
            "frequency_rule": "altered / samples profiled for the gene; CNA = +2 amplification "
                              "or deep deletion (-2 or -1.5); structural variants not counted"}
json.dump(manifest, open(f"{OUT}/manifest.json", "w"), indent=2)

print()
for f in freq:
    print(f"  {sym[f['entrezGeneId']]:7} mut {f['mutated']:3}/{f['mut_profiled']}  "
          f"cna {f['amp'] + f['homdel']:3}/{f['cna_profiled']}  any {f['any_freq']:.1%} of {f['any_profiled']}")
```

```
cna.tsv          3066 rows  luad_tcga_pan_can_atlas_2018_gistic
mrna_z.tsv       3060 rows  luad_tcga_pan_can_atlas_2018_rna_seq_v2_mrna_median_all_sample_Zscores
clinical_sample.tsv   9831 rows (long form)
clinical_patient.tsv  19125 rows (long form)
mutations.tsv     785 rows  luad_tcga_pan_can_atlas_2018_mutations

  CDKN2A  mut  25/566  cna  86/511  any 20.5% of 511
  EGFR    mut  70/566  cna  29/511  any 15.5% of 511
  KRAS    mut 168/566  cna  29/511  any 33.1% of 511
  STK11   mut  75/566  cna   3/511  any 15.3% of 511
  TP53    mut 295/566  cna   6/511  any 51.7% of 511
  KEAP1   mut 102/566  cna   4/511  any 19.4% of 511
```

`cna.tsv` and `mrna_z.tsv` hold only the samples the API returned for each profile — here 511 and
510 of 566, and on a panel study the CNA file also holds `0` for genes off a sample's panel; the
frequency table already accounts for both, a downstream reader of the TSV has to.

The "any" denominator is 511 — samples profiled by both profiles according to
`/gene-panel-data/fetch`. The study's curated `cnaseq` sample list ("mutation and CNA data") has
507: four samples with both data types (`TCGA-64-1678-01`, `TCGA-69-8453-01`, `TCGA-78-7143-01`,
`TCGA-86-A4D0-01`) are missing from it. Sample lists are files someone wrote; gene-panel data is
what the portal's own counts use, and what they matched above.

**The datahub is no longer publicly served.** The route that used to sit here — whole study
files fetched at a commit SHA, with the git-LFS objects verified against their pointers — is dead
by both of the addresses it used.

**Start here if you came from the portal's own download path.** `www.cbioportal.org/datasets`
still answers `200`, and its configuration still names the download host — the page ships
`"study_download_url":"https://datahub.assets.cbioportal.org/"` in its own HTML. That name has no
A record, so a request to it fails in DNS before reaching a server: `curl` reports `Could not
resolve host` and no HTTP status at all. There is no error page and no status code to look up,
which is why this reads as a fault at your end rather than at the portal's. It is not one.

Every hop, and what it returned on 2026-12-26:

| hop | result |
|---|---|
| `raw.githubusercontent.com/cBioPortal/datahub/<sha>/public/<study>/LICENSE`, at the commit this page pinned | `404` |
| the same path on `master` | `404` |
| `api.github.com/repos/cBioPortal/datahub`, and `/repos/cBioPortal/cbioportal` | `404` |
| `api.github.com/repos/cBioPortal/datahub/commits?path=public/<study>` — the documented way to find a study's commit | `404` |
| `api.github.com/orgs/cBioPortal` | `200`, with `public_repos: 0` |
| `github.com/cBioPortal` | `200`, reading "This organization has no public repositories." |
| `media.githubusercontent.com/media/cBioPortal/datahub/...` | `404` |
| `datahub.assets.cbioportal.org/<study>.tar.gz` — the per-study tarball | does not resolve: the name is a CNAME to `d3hik02gort01b.cloudfront.net`, which has no A record |
| `cbioportal-datahub.s3.amazonaws.com/<study>.tar.gz` — the older bucket address | `403` |
| `docs.cbioportal.org` at its root, `/user-guide/faq/` and `/news/`, and `cbioportal.github.io` | `404` |
| `www.cbioportal.org`, `/datasets` and `/api/*` | `200`, healthy and unaffected |

That is one cause, not a list of separate outages: every repository in the `cBioPortal` GitHub
organisation is non-public — the organisation itself still answers, reporting `public_repos: 0` —
which takes with it the repository, the raw-file and LFS routes, the commit listing, and the
documentation site, because that was GitHub Pages served from one of those repositories. Neither
the organisation page nor the portal's datasets page says why, or whether it is temporary; both
read 2026-12-26.

**Do not re-pin to another commit, and do not substitute a mirror.** There is no public commit
left to pin to, and this skill names no replacement bulk source because none was found. An
unverified third-party copy of a cancer genomics study is worse than no route, since nothing
would say which import it came from.

Two things about the files are still worth knowing, for anyone holding a checkout from before.
`data*.txt` in the datahub are git-LFS pointers of about 130 bytes rather than the data, so check
the first line for `version https://git-lfs.github.com/spec/v1` before parsing. And every MAF
carries both `Hugo_Symbol` and `Entrez_Gene_Id`; the id is the one to join on, for the reason
under *Genes* above.

For a whole study, the API returns everything in one call — 122 MB and 21 s for all 157,142
mutations of `luad_tcga_pan_can_atlas_2018`, 359 MB and 53 s for the 478,790 of
`msk_impact_50k_2026`, measured 2026-11-15. Larger and slower than the tarball was, and it is
what exists.

## What does not work

Re-checked 2026-12-26; each cost time the first time.

- **`https://www.cbioportal.org/webservice.do`** — the old pre-REST web service that early R and
  MATLAB clients called: `404`.
- **`/api/timestamps`** — listed in the API spec, answers `500`. Use `importDate` per study.
- **The portal's own per-study download button, on `www.cbioportal.org/datasets`.** The page
  loads and the links are there; the host they point at is gone. `/datasets` still ships
  `"study_download_url":"https://datahub.assets.cbioportal.org/"`, a name with no A record, so the
  download fails in DNS with nothing to read and no message from the portal. Checked by reading
  that string out of the live page, then resolving the name. Covered under *Get the files*.
- **Everything under the `cBioPortal` GitHub organisation**, which is the whole datahub route and
  the documentation site. Set out hop by hop under *Get the files*; the short version is that
  `raw.githubusercontent.com`, `media.githubusercontent.com`, `api.github.com/repos/...` and
  `docs.cbioportal.org` all answer `404`, and `datahub.assets.cbioportal.org` does not resolve.
  On 2026-11-15 the first two answered `200` for some paths and the tarball host resolved, so a
  tutorial or a cached page written before then will send you at URLs that used to work.
- **The older `cbioportal-datahub` S3 bucket address** that some tutorials use for study
  tarballs: `403`, unchanged. It was never the live address, and the host that replaced it is the
  one that no longer resolves, so neither bucket is a route now.
- **`/api/swagger-ui.html`** — `404`; the interactive docs are at `/api/swagger-ui/index.html`,
  the machine spec at `/api/v3/api-docs` (OpenAPI 3) or `/api/v2/api-docs` (Swagger 2). All three
  of those answered `200` on 2026-12-26, so the API's own documentation survived the loss of the
  documentation site.

## Try it

A cold check that this skill still holds. Public data, no account, no key, Python standard
library only. Runs in an empty directory in about a minute and does not need `cbio.py`.

**Data** — the cBioPortal public instance's REST API, and nothing else. Study metadata, gene
panels, mutation, copy-number and gene-panel endpoints for `msk_impact_2017`, `luad_tcga`,
`gbm_tcga_pub`, `crc_msk_2026` and the four TCGA LUAD processings, plus every public study's
`description` from `/api/studies` for the licence census. No CC BY-NC-ND data is downloaded: the
nine non-commercial studies are read for their descriptions only, which is what the licence check
is about. All seven declared URLs answered `200` on 2026-12-26.

```python
import datetime, json, re, urllib.error, urllib.parse, urllib.request

API = "https://www.cbioportal.org/api"
H = {"Content-Type": "application/json", "User-Agent": "cbioportal-skill"}
EXPECTED = 9
checks = 0


def call(path, body=None, **q):
    url = API + path + ("?" + urllib.parse.urlencode(q) if q else "")
    req = urllib.request.Request(url, data=None if body is None else json.dumps(body).encode(),
                                 headers=H, method="GET" if body is None else "POST")
    try:
        with urllib.request.urlopen(req, timeout=300) as fh:
            return fh.status, json.loads(fh.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, e.read()[:200].decode()


def done(line):
    """Report a check and count it. The count is tested against EXPECTED at the end, so a run
    that reaches the last line having checked fewer things is visible rather than green."""
    global checks
    checks += 1
    print(line)


info = call("/info")[1]
print(f"serving              : {info['portalVersion']}, genes {info['geneTableVersion']}")

# 1. INVARIANT. Symbol lookup drops renamed genes silently; the alias route recovers them.
_, got = call("/genes/fetch", ["TP53", "MLL2", "FAM123B"], geneIdType="HUGO_GENE_SYMBOL")
if not ([g["hugoGeneSymbol"] for g in got] == ["TP53"]): raise AssertionError(got)
_, alias = call("/genes", alias="FAM123B")
if not ([(g["entrezGeneId"], g["hugoGeneSymbol"]) for g in alias] == [(139285, "AMER1")]):
    raise AssertionError(alias)
done(f"symbol lookup        : 3 asked, {len(got)} returned; FAM123B -> AMER1 by alias")

# 2. INVARIANT. Silent empties versus honest errors.
if not (call("/studies/luad_tcga_pancan")[0] == 404): raise AssertionError
s, body = call("/molecular-profiles/msk_impact_2017_mutations/mutations/fetch",
               {"sampleListId": "msk_impact_all", "entrezGeneIds": [7157]})
if not ((s, body) == (200, [])): raise AssertionError((s, body))
if not (call("/sample-lists/msk_impact_all")[0] == 404): raise AssertionError
done("bad sample list      : 200 [] on fetch, 404 on direct lookup")

# 3. INVARIANT. The panel-aware denominator is the portal's own. Run over both populations a
#    panel study holds, because only the identity and the bound are structural: CXCR4 is on one
#    of the two panels and TP53 is on both, and on 2026-12-26 TP53's profiled count equalled the
#    study size exactly. An assertion that the profiled count is strictly below the study size
#    would therefore refuse TP53 in this very study -- a valid gene, correctly counted. The gap
#    is printed as an observation instead.
S, CXCR4, TP53 = "msk_impact_2017", 7852, 7157
gpd = call("/gene-panel-data/fetch", {"molecularProfileIds": [f"{S}_mutations"]})[1]
panels = {p: {g["entrezGeneId"] for g in call(f"/gene-panels/{p}")[1]["genes"]}
          for p in {r["genePanelId"] for r in gpd if r.get("genePanelId")}}
srv = {g["entrezGeneId"]: g for g in call("/mutated-genes/fetch", {"studyIds": [S]})[1]}
n_all = call(f"/studies/{S}")[1]["allSampleCount"]
hits = {}
for gene in (CXCR4, TP53):
    on_panel = {r["sampleId"] for r in gpd if r["profiled"]
                and (r.get("genePanelId") is None or gene in panels[r["genePanelId"]])}
    muts = call("/mutations/fetch", {"molecularProfileIds": [f"{S}_mutations"],
                                     "entrezGeneIds": [gene]})[1]
    mutated = {m["sampleId"] for m in muts} & on_panel
    g3 = srv[gene]
    # Structural: our panel-aware recomputation is the portal's own count, and a denominator
    # cannot be empty or exceed the study. Nothing here fixes how many samples got profiled.
    if not (len(on_panel) == g3["numberOfProfiledCases"]):
        raise AssertionError((gene, len(on_panel), g3))
    if not (0 < g3["numberOfProfiledCases"] <= n_all):
        raise AssertionError((gene, g3, n_all))
    if not (len(mutated) == g3["numberOfAlteredCasesOnPanel"]):
        raise AssertionError((gene, len(mutated), g3))
    hits[gene] = (len(mutated), on_panel)
# Check 4 reads CXCR4's profiled set. Take the set the loop already built rather than
# recomputing it, so there is one predicate here and not two that can drift apart.
prof = hits[CXCR4][1]
done(f"panel denominators   : of {n_all} samples, CXCR4 {hits[CXCR4][0]}/{len(prof)} profiled "
     f"and TP53 {hits[TP53][0]}/{len(hits[TP53][1])}; panels {sorted(panels)}")

# 4. INVARIANT. The CNA matrix carries 0 for samples whose panel never covered the gene.
cna = call("/molecular-data/fetch", {"molecularProfileIds": [f"{S}_cna"], "entrezGeneIds": [CXCR4]})[1]
off = [c["value"] for c in cna if c["sampleId"] not in prof]
if not (off and set(off) == {0}): raise AssertionError(set(off))
done(f"CNA off-panel rows   : {len(off)} samples report 0 for a gene they were not tested for")

# 5. INVARIANT. The denominator belongs to the study, not the tumour type. Both populations
#    again: Firehose Legacy holds 586 LUAD samples with mutation calls for a subset, and the
#    2014 paper's study holds exactly the called ones, so its profiled count EQUALS its size.
#    Only the bound is asserted; requiring strictly fewer profiled than held would refuse
#    luad_tcga_pub, and the contrast the section teaches is in the printed percentages.
luad = {}
for sid in ("luad_tcga", "luad_tcga_pub"):
    st5 = call(f"/studies/{sid}")[1]
    k5 = next(g for g in call("/mutated-genes/fetch", {"studyIds": [sid]})[1]
              if g["entrezGeneId"] == 3845)
    if not (0 < k5["numberOfProfiledCases"] <= st5["allSampleCount"]):
        raise AssertionError((sid, k5, st5["allSampleCount"]))
    luad[sid] = (k5["numberOfAlteredCases"], k5["numberOfProfiledCases"], st5["allSampleCount"])
a5, p5, n5 = luad["luad_tcga"]
pa, pp, pn = luad["luad_tcga_pub"]
done(f"luad_tcga KRAS       : {a5}/{p5} profiled = {a5 / p5:.1%}; ÷ {n5} would say {a5 / n5:.1%}; "
     f"luad_tcga_pub {pa}/{pp} of {pn}")

# 6. INVARIANT. More than one discrete CNA profile exists; "first match" is a choice.
cn = [p["molecularProfileId"] for p in call("/studies/gbm_tcga_pub/molecular-profiles")[1]
      if p["molecularAlterationType"] == "COPY_NUMBER_ALTERATION" and p["datatype"] == "DISCRETE"]
if not (len(cn) > 1): raise AssertionError(cn)
done(f"gbm_tcga_pub         : {len(cn)} DISCRETE CNA profiles {cn}")

# 7. INVARIANT. The description is the only licence signal the API carries, and the notice
#    detector has to tell the two notice shapes apart. The accept case comes first and runs on
#    fixed text, so no curator's edit decides whether the detector works: an ODbL notice, a
#    description with no notice, and an empty one must all read as commercially usable, and
#    only a non-commercial notice may trip it.
NOTICE = re.compile(r".{0,160}(licen[cs]e|non-?commercial).{0,120}", re.I | re.S)
NC = re.compile(r"NonCommercial|non-?commercial|BY-NC", re.I)


def is_nc(description):
    m = NOTICE.search(re.sub(r"<[^>]+>", "", description or ""))
    return bool(m and NC.search(m.group(0)))


for text, expected in [
        ("The data are available under the ODC Open Database License (ODbL) 1.0.", False),
        ("Whole exome sequencing of 230 lung adenocarcinoma tumour/normal pairs.", False),
        ("", False),
        ("This data is available under the Creative Commons BY-NC-ND 4.0 license.", True)]:
    if not (is_nc(text) == expected): raise AssertionError((text, expected))
study = call(f"/studies/{S}")[1]
if not ("description" in study): raise AssertionError(sorted(study))
lic_fields = [k for k in study if re.search(r"licen[cs]e|terms|copyright|rights", k, re.I)]
if not (lic_fields == []): raise AssertionError(lic_fields)
all_studies = call("/studies", projection="DETAILED", pageSize=10000000)[1]
nc_ids = sorted(s7["studyId"] for s7 in all_studies if is_nc(s7.get("description")))
done(f"licence signal       : a study object has {len(study)} fields and none is a licence; "
     f"{len(nc_ids)} of {len(all_studies)} descriptions say non-commercial")
print(f"                       {' '.join(nc_ids)}")

# 8. INVARIANT. The API is the only pin left, so every field a manifest records has to be
#    served: importDate on each study, and the three versions from /info. The sample counts
#    are checked as an ordering, never an equality. On 2026-12-26 gene-panel-data returned one
#    row per sample for all five, and the profiled subset was strictly smaller for two of them
#    (luad_tcga 230 of 586, luad_tcga_gdc 559 of 571). Which samples got profiled is an
#    importer's business; that a denominator cannot exceed the study is the skill's claim.
PINS = ["luad_tcga_pan_can_atlas_2018", "luad_tcga", "luad_tcga_pub", "luad_tcga_gdc", S]
stamps = {}
for sid in PINS:
    st8 = call(f"/studies/{sid}")[1]
    stamps[sid] = datetime.date.fromisoformat(st8["importDate"][:10])
    rows = call("/gene-panel-data/fetch", {"molecularProfileIds": [f"{sid}_mutations"]})[1]
    n_prof = sum(1 for r in rows if r["profiled"])
    if not (0 < n_prof <= len(rows) <= st8["allSampleCount"]):
        raise AssertionError((sid, n_prof, len(rows), st8["allSampleCount"]))
missing = [k for k in ("portalVersion", "dbVersion", "geneTableVersion") if not info.get(k)]
if not (missing == []): raise AssertionError(missing)
done(f"pin fields           : importDate on all {len(stamps)} studies, PanCan Atlas "
     f"{stamps['luad_tcga_pan_can_atlas_2018']}; /info {info['portalVersion']} "
     f"{info['dbVersion']} {info['geneTableVersion']}")

# 9. INVARIANT. Deep deletion is -2 OR -1.5 in /molecular-data/fetch; counting -2 alone
#    undercounts, counting both equals the portal's own deep-deletion count.
cv = call("/molecular-data/fetch", {"molecularProfileIds": ["crc_msk_2026_cna"], "entrezGeneIds": [7157]})[1]
only2 = {c["sampleId"] for c in cv if c["value"] == -2}
deep = {c["sampleId"] for c in cv if c["value"] in (-2, -1.5)}
portal = next(g for g in call("/cna-genes/fetch", {"studyIds": ["crc_msk_2026"]})[1]
              if g["entrezGeneId"] == 7157 and g["alteration"] == -2)
if not (len(only2) < len(deep) == portal["numberOfAlteredCasesOnPanel"]):
    raise AssertionError((len(only2), len(deep), portal))
done(f"crc_msk_2026 TP53    : deep deletion {len(deep)} with -1.5 = portal; -2 alone says {len(only2)}")

if not (checks == EXPECTED): raise AssertionError(f"{checks} checks reported, {EXPECTED} expected")
print(f"all {checks} checks passed, {EXPECTED} expected")
```

**Expect.** The last line is the one to read: `all 9 checks passed, 9 expected`, with exit status
0. A run that reaches the end having reported fewer raises instead of printing it, so a check that
quietly stopped running is visible.

Invariants first — a failure in any of these means the skill is wrong, not that upstream moved:

- `/genes/fetch` returns **only `TP53`** for `TP53`, `MLL2`, `FAM123B`, and the alias route maps
  `FAM123B` to Entrez `139285` / `AMER1`.
- An unknown study is `404`; a misspelt sample list is `200 []` on a fetch and `404` on direct
  lookup.
- For **both** CXCR4 and TP53 in `msk_impact_2017`, the panel-aware profiled count equals the
  portal's `numberOfProfiledCases`, that count is greater than zero and at most the study's
  `allSampleCount`, and the on-panel mutated count equals `numberOfAlteredCasesOnPanel`. Two genes,
  because CXCR4 sits on one of the two panels and TP53 on both: TP53's profiled count **equals**
  the study size, so a check that demanded it be smaller would refuse a correctly counted gene in
  the study the check is about.
- Every CNA row for a sample not profiled for CXCR4 has the value `0`, and there is at least one.
- For `luad_tcga` and `luad_tcga_pub`, the KRAS profiled count is greater than zero and at most the
  study's sample count. Two studies for the same reason: Firehose Legacy has calls for a subset,
  the 2014 study has calls for all of its samples. The contrast that matters — 32.6% over the
  profiled set against 12.8% over the whole study — is printed, not asserted, because which samples
  were sequenced is upstream's to change.
- `gbm_tcga_pub` has more than one discrete CNA profile.
- The non-commercial detector reads an ODbL notice, a description with no notice, and an empty
  description as commercially usable, and a CC BY-NC-ND notice as not — tested on fixed text, so
  it is the detector being checked and not a curator's wording. A study object carries a
  `description` and **no field naming a licence**, which is why the description is the only source
  there is.
- `importDate` is served and parses as a date for all five pinned studies, `/api/info` carries
  `portalVersion`, `dbVersion` and `geneTableVersion`, and for each study the profiled sample count
  is at most the gene-panel-data row count, which is at most the study's `allSampleCount`. On
  2026-12-26 the row count equalled `allSampleCount` for all five, and the profiled subset was
  strictly smaller for two of them. The check asserts the ordering, which is what a denominator
  must satisfy, and not the equality, which is an importer's business.
- TP53 deep deletions in `crc_msk_2026` counted as `-2` or `-1.5` equal the portal's
  `/cna-genes/fetch` count, and counting `-2` alone gives fewer.

**Nothing here asserts that the datahub stays gone**, and nothing asserts that
`/gene-panel-data/fetch` keeps ignoring `entrezGeneIds`. A documented outage is not an invariant,
and neither is a documented bug: a check demanding a `404`, or demanding that a parameter stay
broken, starts failing on the good news. Both are recorded as dated observations instead. What
check 3 does assert is the half that must hold either way — that reading `genePanelId` per sample
and intersecting with the panel's gene list reproduces the portal's own `numberOfProfiledCases`.
That stays true whether or not the endpoint ever learns to filter. If the `cBioPortal` organisation
becomes public again, or that parameter starts working, these checks keep passing and it is the
prose that needs revisiting.

Observed values, read 2026-12-26 — a mismatch here is drift to investigate, not a bug. The study
ids on the second line, the counts, the import date and the portal version all move when curators
or the portal move:

```
serving              : v7.2.8, genes hgnc_v7_2025.10.7
symbol lookup        : 3 asked, 1 returned; FAM123B -> AMER1 by alias
bad sample list      : 200 [] on fetch, 404 on direct lookup
panel denominators   : of 10945 samples, CXCR4 38/8136 profiled and TP53 4538/10945; panels ['IMPACT341', 'IMPACT410']
CNA off-panel rows   : 2809 samples report 0 for a gene they were not tested for
luad_tcga KRAS       : 75/230 profiled = 32.6%; ÷ 586 would say 12.8%; luad_tcga_pub 75/230 of 230
gbm_tcga_pub         : 2 DISCRETE CNA profiles ['gbm_tcga_pub_cna_consensus', 'gbm_tcga_pub_cna_rae']
licence signal       : a study object has 27 fields and none is a licence; 9 of 556 descriptions say non-commercial
                       asclc_msk_2024 hcc_msk_2024 msk_chord_2024 msk_ctdna_vte_2024 msk_impact_50k_2026 msk_met_2021 pancreas_msk_2024 panet_msk_2018 prostate_msk_2024
pin fields           : importDate on all 5 studies, PanCan Atlas 2026-12-07; /info v7.2.8 3.1.0 hgnc_v7_2025.10.7
crc_msk_2026 TP53    : deep deletion 33 with -1.5 = portal; -2 alone says 26
all 9 checks passed, 9 expected
```

Cold runs from an empty directory exited 0 on 2026-12-26, three of them taking 26, 45 and 50 s —
the API's own latency varies by a factor of two, so budget a minute or more. `python -O` and
`PYTHONOPTIMIZE=1` both exited 0 too: every guard is an explicit `raise AssertionError`, never a
bare `assert`, so optimisation cannot delete one and leave the run green.

Eight single-edit mutations were then run from the same cold start, **each exiting 1**:

| mutation | caught by |
|---|---|
| check 3's bound restored to `profiled < allSampleCount` | TP53, which is profiled in all 10,945 |
| check 5's bound restored to `profiled < allSampleCount` | `luad_tcga_pub`, which profiles all 230 |
| check 8's bound made strict | PanCan Atlas, at 566 / 566 / 566 |
| check 3's panel-membership test dropped from the recomputation | CXCR4 recomputed as 10,945 against the portal's 8,136 |
| `is_nc` widened to match any licence word | the **ODbL accept case**, on fixed text — not the live data |
| the no-licence-field guard pointed at `description` | the live study object |
| deep deletion counted as `-2` alone | `crc_msk_2026`, 26 against the portal's 33 |
| one `done` turned back into a `print` | `8 checks reported, 9 expected` |

The first two reinstate the exact assertions this revision removed. Both of them passed on
2026-11-15, and they passed only because each was pointed at the one case in its study where the
strict inequality happened to hold — of the four TCGA LUAD studies, KRAS satisfies it in two, and
in `msk_impact_2017` CXCR4 satisfies it and TP53 does not. The third is the same shape in a check
this revision added, which is why its bound was written as a bound. The fourth and sixth are the
ordinary kind, where breaking a computation breaks the comparison that reads it. The fifth is the
one worth copying: it is caught by the accept case on fixed text rather than by the live corpus, so
it would be caught even on a day when every study happened to carry a non-commercial notice.

If the licence count on line 8 changes, read the descriptions before changing anything: a tenth
non-commercial study is a new study to avoid, and eight is a study whose terms were relaxed. Either
way the detector is reporting correctly and `study_terms` should not be loosened.

## Citing it

Cite the portal — Cerami et al., *Cancer Discovery* 2012 (PMID 22588877); Gao et al., *Science
Signaling* 2013 (PMID 23550210); de Bruijn et al., *Cancer Research* 2023 (PMID 37668528) — **and**
the study's own paper, which `/api/studies/{id}` gives as `citation` and `pmid` (`msk_impact_2017`:
Zehir et al., *Nat Med* 2017, PMID 28481359; TCGA PanCancer Atlas: PMID 29625048 and the companion
papers its `pmid` field lists). Beside each number: the study id, its `importDate`, the
`portalVersion`, `dbVersion` and `geneTableVersion` that served it, the molecular profile id, and
the denominator rule. There is no datahub commit to cite any more, so those four fields are the
whole provenance a result can carry. ODbL asks for attribution on any
public use and share-alike on a public derived database; CC BY-NC-ND studies forbid commercial use
and redistribution of adapted data.
