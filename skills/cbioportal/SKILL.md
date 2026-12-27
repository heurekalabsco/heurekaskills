---
name: cbioportal
description: Fetch cBioPortal cancer genomics by study — mutations, GISTIC copy number, mRNA z-scores and clinical data keyed on Entrez id, with alteration frequency over profiled samples only and a per-study terms check.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.3.0
tags: [cbioportal, cancer, multi-omics, entrez, public-data]
covers: [cbioportal, tcga, pancancer atlas, firehose legacy, msk-impact, targeted panel, gene panel, somatic mutation, maf, copy number, gistic, amplification, deep deletion, mrna expression, z-score, rppa, clinical data, survival, tumour, tumor, oncotree, alteration frequency, lung adenocarcinoma, breast, glioblastoma, cancer cell line, ccle, datahub, odbl, human]
papers: [PMID:22588877, PMID:23550210, PMID:37668528, PMID:28481359, PMID:29625048]
access: [open]
datasets: [https://www.cbioportal.org/api/studies/luad_tcga_pan_can_atlas_2018, https://www.cbioportal.org/api/studies/luad_tcga, https://www.cbioportal.org/api/studies/msk_impact_2017, https://www.cbioportal.org/api/gene-panels/IMPACT410, https://www.cbioportal.org/api/studies/gbm_tcga_pub/molecular-profiles, https://www.cbioportal.org/api/studies/msk_met_2021, https://www.cbioportal.org/api/studies/crc_msk_2026]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-27
  against: cBioPortal public instance portalVersion v7.2.8 / dbVersion 3.1.0 / geneTableVersion hgnc_v7_2025.10.7 / Python 3.14.6 standard library only / curl 8.7.1
  executed: 8
  unverified: 0
---
# cBioPortal — cancer genomics by study

cBioPortal, an open-source cancer genomics portal, serves somatic mutations, copy number, expression, protein and clinical data for roughly 550 public
cancer studies — TCGA in three different processings, MSK-IMPACT clinical sequencing, cell-line
panels and hundreds of published cohorts. The public REST API at
`https://www.cbioportal.org/api` needs no account and no key, and everything below reads it. The
git repository of the study files behind it, the *datahub*, used to be the second route; it is not
publicly served any more, which is set out under *Get the files*. A weekly Parquet snapshot of the
whole public database is still published on Hugging Face, with per-file checksums — it is a
stronger provenance pin than the API carries, and its declared licence disagrees with the
per-study terms this page documents, so *Pinning* says what it is and why the data instructions
here do not use it.

This skill is about getting numbers out of it that mean what you think they mean. Four
things go wrong silently, and each section below is one of them:

1. **The terms are per study, and they are prose.** Most data are ODbL; nine studies are
   CC BY-NC-ND, and the only place that still says which is a sentence in the study's own
   free-text description. Ten further studies restrict use without naming a licence at all —
   including five TARGET cohorts whose descriptions rule out methods and tool development as an
   end in itself, which is a restriction on building things like this.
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
from `/api/studies/{id}` is where to check it. Re-derived on 2026-12-27 across all 556 public
studies: **9 descriptions name CC BY-NC-ND.**

`asclc_msk_2024`, `hcc_msk_2024`, `msk_chord_2024`, `msk_ctdna_vte_2024`, `msk_impact_50k_2026`,
`msk_met_2021`, `pancreas_msk_2024`, `panet_msk_2018`, `prostate_msk_2024`

The same nine as on 2026-11-15, when the portal held 552 studies. Treat them as non-commercial and
contact the data owner (the descriptions name `datarequests@mskcc.org`) before any commercial use.

**That is a count of descriptions that say non-commercial, and nothing more.** It is not a count
of descriptions that state no terms: the detector reads `NonCommercial`, `non-commercial` and
`BY-NC` and can see nothing else, so the other 547 are 547 studies *that notice did not fire on*.
Reading the descriptions for use restrictions of any other kind, on 2026-12-27, found ten of them
carrying one, in two groups — and no group contains the word "licence" or any spelling of
"non-commercial":

| group | studies, read 2026-12-27 | what the description says |
|---|---|---|
| TARGET pediatric | `all_phase2_target_2018_pub`, `aml_target_2018_pub`, `nbl_target_2018_pub`, `rt_target_2018_pub`, `wt_target_2018_pub` | TARGET data "is intended exclusively for biomedical research using pediatric data … but is not intended for the sole purposes of methods and/or tool development", and publication or other research use "must follow the TARGET Publication Guidelines" |
| research use only | `angs_painter_2020`, `angs_painter_2025`, `brca_mbcproject_wagle_2017`, `brca_mbcproject_2022`, `mpcproject_broad_2021` | the data were generated in a research and not a clinical laboratory, so they "are for research purposes only and cannot be used to inform clinical decision-making" |

The first group restricts tool and methods development as an end in itself, which is what a reader
following this page may well be doing. **Those five descriptions carry three obligations, not
one**: the data are for biomedical research *using pediatric data*, they are not for methods or
tool development as an end in itself, and publication or other research use must follow the TARGET
Publication Guidelines. `study_terms` detects the middle clause only, and its label says so — the
label names the clause that matched, not the whole of what those studies require, so read the
description for the other two. Neither group is a licence, and neither is reported by
`study_terms`' non-commercial verdict; both are reported in its `restrictions` field.

The archived portal-wide statement above does not cover them, and does not claim to. It promises
that a study restricting **commercial** use will say so in the study information. It makes no
promise about any other kind of restriction, and these ten are the other kind — so "no licence
notice" cannot be read as "no conditions".

**Ten is a floor, not a census.** The two phrases above were copied out of the ten descriptions
that carry them, so a detector built from them matching exactly those ten measures its own
fidelity to its source and says nothing about a wording nobody has written yet. Widening costs
precision immediately: the grep `not intended|research purposes only|limited to|must follow|restrict`
returns **eleven** of 556 on the same corpus, the extra one being `rbl_mskcc_2020` — "Genomic data
provided is limited to somatic alterations" — which describes the data's scope and restricts
nothing. One false hit in eleven. So neither 10 nor 11 is the number of public studies that
restrict use, and **the only reliable move is to read the description of the study you are about
to use**, which `study_terms` returns whole in its `description` field. (The example under
*Helpers* prints only the matched notice and the restriction labels, because printing 556 full
descriptions is not a worked example; the field is there to be read.)

A study with no notice of any kind falls back to the ODbL default — open to everyone, academic and
commercial, with attribution and share-alike. **That default is an inference from the archived
page quoted above, not a reading of the study's record**, and `study_terms` keeps the two apart:
its verdict for such a study is `no known licence notice matched`, which is a statement about what
this description says. The inference is also narrow. The archived statement promises only that a
study restricting *commercial* use will say so, so it supports "no commercial restriction was
stated" and not "no conditions apply" — the ten studies in the table above are the standing
counterexample.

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
one call is the only route the API itself offers; for a bulk copy with checksums, see
*Pinning*.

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


NOTICE_RE = re.compile(r".{0,160}(licen[cs]e|non-?commercial).{0,120}", re.I | re.S)
NC_RE = re.compile(r"NonCommercial|non-?commercial|BY-NC", re.I)
# Use restrictions that carry no licence word at all, so NOTICE_RE cannot see them.
# These two patterns were copied out of the ten descriptions that carry them (see
# 'Terms'), which is exactly why a match is informative and a miss is not: they find
# those wordings and no others. Each label names the clause that MATCHED, which for the
# TARGET studies is one of three obligations their descriptions carry.
RESTRICTION_RE = {
    "not for methods or tool development alone (one of three TARGET clauses -- see Terms)":
        re.compile(r"not intended for the sole purposes? of methods? and/?or tool development", re.I | re.S),
    "research use only, not for clinical decisions":
        re.compile(r"cannot be used to inform clinical decision[- ]?making", re.I | re.S),
}


def study_terms(study_id):
    """What governs this study's data. The description is the only terms signal the
    API carries -- /studies/{id} serves no licence field of any kind -- so this reads
    the description and nothing else. The datahub LICENSE files this used to read as a
    second source are no longer served; see 'Get the files'.

    The record is validated before it is judged. An HTTP 200 carrying an error object
    has keys too, and an object with no description would otherwise be read as a study
    that states no terms -- the permissive answer, about a response that is not a study.

    Three readings come back and none substitutes for another. 'verdict' is the
    non-commercial reading only, and NC_RE is run over the WHOLE description rather
    than inside the NOTICE_RE window: 'Data are available under CC BY-NC-ND 4.0.'
    carries no licence word for that window to find, so gating on it would report a
    BY-NC study as stating nothing. 'restrictions' is a FLOOR: an empty list means no
    known clause matched, never that the study restricts nothing. 'description' is
    returned whole -- it is the only complete source, and the reason the first two
    are hedged.

    'no known licence notice matched' is a statement about this record, not about the
    study's terms: what applies then is the ODbL default, which is an inference from
    the archived portal-wide FAQ and not a reading of this study. 'licence named, not
    non-commercial' matches no study today (all nine licence notices are
    non-commercial) and is kept so a future ODbL-in-description study is reported as
    having study-specific text rather than falling to that inference."""
    st = api(f"/studies/{study_id}")
    if (not isinstance(st, dict) or st.get("studyId") != study_id
            or not isinstance(st.get("description"), str)):
        raise LookupError(f"/studies/{study_id} served no study record to judge: "
                          f"{type(st).__name__}, keys "
                          f"{sorted(st) if isinstance(st, dict) else '-'}")
    desc = " ".join(re.sub(r"<[^>]+>", " ", st["description"]).split())
    m = NOTICE_RE.search(desc)
    notice = m.group(0).strip() if m else None
    nc = NC_RE.search(desc)
    if nc:
        verdict = "NON-COMMERCIAL"
        notice = notice or desc[max(0, nc.start() - 160):nc.end() + 120].strip()
    elif notice:
        verdict = "licence named, not non-commercial"
    else:
        verdict = "no known licence notice matched"
    return {"studyId": study_id, "importDate": st.get("importDate"),
            "description_notice": notice, "verdict": verdict,
            "restrictions": [k for k, rx in RESTRICTION_RE.items() if rx.search(desc)],
            "description": desc}


DEEP_DEL = (-2, -1.5)   # both are deep deletion in the portal's own counts


def frequency(altered, profiled):
    """altered / profiled, and None rather than 0.0 when nothing was profiled: a gene
    no sample was measured for has no frequency, and 0 of 0 printed as 0.0% is a wrong
    answer rather than a missing one. One definition of the rule, used by
    alteration_frequency below and by anything that reports its numbers."""
    return round(altered / profiled, 4) if profiled else None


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
    out = []
    for e in ids:
        mut = {m["sampleId"] for m in muts if m["entrezGeneId"] == e} & mprof[e]
        amp = {c["sampleId"] for c in cna if c["entrezGeneId"] == e and c["value"] == 2} & cprof[e]
        dele = {c["sampleId"] for c in cna if c["entrezGeneId"] == e and c["value"] in DEEP_DEL} & cprof[e]
        both = mprof[e] & cprof[e]
        out.append({"entrezGeneId": e,
                    "mutated": len(mut), "mut_profiled": len(mprof[e]),
                    "mut_freq": frequency(len(mut), len(mprof[e])),
                    "amp": len(amp), "homdel": len(dele), "cna_profiled": len(cprof[e]),
                    "cna_freq": frequency(len(amp | dele), len(cprof[e])) if cna_profile else None,
                    "any_altered": len((mut | amp | dele) & both) if cna_profile else None,
                    "any_profiled": len(both) if cna_profile else None,
                    "any_freq": frequency(len((mut | amp | dele) & both), len(both)) if cna_profile else None})
    return out
```

Check the licence of every study you are about to use:

```python
from cbio import study_terms

for s in ["luad_tcga_pan_can_atlas_2018", "msk_impact_2017", "msk_chord_2024",
          "msk_met_2021", "luad_tcga_gdc", "aml_target_2018_pub", "angs_painter_2020"]:
    t = study_terms(s)
    notice = t["description_notice"]
    print(f"{s:30} {t['verdict']}")
    print(f"{'':30} notice:       {notice and '...' + notice[-68:]}")
    print(f"{'':30} restrictions: {t['restrictions'] or '[] -- means no KNOWN clause matched'}")
```

```
luad_tcga_pan_can_atlas_2018   no known licence notice matched
                               notice:       None
                               restrictions: [] -- means no KNOWN clause matched
msk_impact_2017                no known licence notice matched
                               notice:       None
                               restrictions: [] -- means no KNOWN clause matched
msk_chord_2024                 NON-COMMERCIAL
                               notice:       ... license . For commercial use, please contact datarequests@mskcc.org
                               restrictions: [] -- means no KNOWN clause matched
msk_met_2021                   NON-COMMERCIAL
                               notice:       ... data is available under the Creative Commons BY-NC-ND 4.0 license .
                               restrictions: [] -- means no KNOWN clause matched
luad_tcga_gdc                  no known licence notice matched
                               notice:       None
                               restrictions: [] -- means no KNOWN clause matched
aml_target_2018_pub            no known licence notice matched
                               notice:       None
                               restrictions: ['not for methods or tool development alone (one of three TARGET clauses -- see Terms)']
angs_painter_2020              no known licence notice matched
                               notice:       None
                               restrictions: ['research use only, not for clinical decisions']
```

The last two rows are the reason `verdict` and `restrictions` are two fields rather than one.
`aml_target_2018_pub` and `angs_painter_2020` carry **no licence notice at all** — the verdict says
exactly that and nothing more — and both restrict what you may do with the data. A reader who
checks only the verdict gets a true answer to the wrong question.

**The verdict is deliberately not "ODbL".** `no known licence notice matched` is what this record
supports; ODbL is what *Terms* infers from the archived portal-wide statement, and the two are
separate so a reader can see which is which. `msk_impact_2017` and `luad_tcga_pan_can_atlas_2018`
both used to read as `stated`, on the strength of a datahub `LICENSE` that said ODbL and a TCGA
GDAC notice; neither source is served any more, so both now read as no notice matched, which is
the honest report of what the API can show.

**The non-commercial test runs over the whole description, not inside the notice window.** An
earlier revision searched for `NonCommercial`, `non-commercial` or `BY-NC` only within the text
`NOTICE_RE` had already matched on a licence word — and the literal
`Data are available under CC BY-NC-ND 4.0.` contains no licence word, so a study whose description
said only that was reported as stating nothing. That is the one error on this page that is
dangerous in the permissive direction, because the threshold this check exists to serve is that
non-commercial data are not used commercially. Moving the test to the whole description changed
**no verdict at all** on the 556 live descriptions, read 2026-12-27: nine non-commercial before,
the same nine after, the same study ids. `study_terms` also refuses a response that is not a study
record — no `studyId`, the wrong `studyId`, or no string `description` — rather than reading an
HTTP 200 error object as a study that states no terms. All 556 public studies carry a non-empty
string description on that date, so that refusal rejects none of them.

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
- **"any" is mutations plus amplification plus deep deletion, nothing else — and deep deletion is
  `-2` *or* `-1.5`.** `DEEP_DEL = (-2, -1.5)` in `alteration_frequency` is the authoritative
  statement of that rule, and this sentence restates it; if the two ever disagree, the code is
  right and the prose is a defect. An earlier wording of this bullet said "±2", which omits
  `-1.5` — in the colorectal example below, following it would drop **7 of TP53's 33 deep
  deletions** in `crc_msk_2026`. `alteration_frequency` does not read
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
will refuse the majority of correctly counted genes.

**Zero is a valid profiled count too, and the rule has to admit it.** A gene no sample in the
study was profiled for has a denominator of 0 and therefore no frequency: `alteration_frequency`
returns `None`, and the ANKRD11 example below does exactly that in `gbm_tcga_pub`, which is a
600-gene panel ANKRD11 is not on. So the bound to assert is
`0 <= profiled <= allSampleCount`, and the gap is something to print, not to require. An earlier
wording of this paragraph said `0 < profiled`, which refuses that example — the page's own —
as an error.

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
(cell lines, 1,570 of 1,739 sequenced) and `gbm_tcga_pub` (Nature 2008, a targeted panel, 91 of
206 sequenced). The one disagreement was the two-caller CNA case above, which `pick_profile`
refuses.

**The GBM panel is 600 genes as imported and 601 in the paper, and the difference is not a typo
in this page.** `/api/gene-panels/gbm_tcga_pub_cancer_panel` returned 600 gene entries on
2026-12-27, and the panel's own `description` field reads "Targeted panel of 600 genes." The
Nature 2008 paper says the 91 tumour-normal pairs were selected "for detection of somatic
mutations in 601 selected genes" and reports no smaller analysed subset. Use 600 when you mean
the denominator the API will give you, 601 when you are describing the published design, and say
which you mean; this page has not established where the missing gene went, and the per-gene list
that would settle it is the paper's Table S5, not read here.

## Pinning: the portal serves only its latest import

The API has no version parameter. What it serves for a study is whatever was last imported, and
`importDate` on `/api/studies/{id}` is the only stamp the API carries. It moves: `luad_tcga_pan_can_atlas_2018`
read `2026-12-07` on 2026-12-26 and `2026-06-04` on 2026-11-15, with identical sample counts and
KRAS counts either side of that re-import. Record it, with `portalVersion`, `dbVersion` and
`geneTableVersion` from `/api/info`, beside every number.

**The datahub pin is gone; a different one exists, off GitHub.** The datahub was the
version-controlled copy — a commit SHA there pinned every file of a study, and the git-LFS
pointers made a download verifiable byte for byte. It is no longer publicly served (*Get the
files*). Within the API, `importDate` plus the three `/api/info` versions is the minimum a result
must carry; record all four or the number cannot be matched to anything later. `/api/info` serves
more than those three — `gitCommitId`, `goRewriteVersion`, `genesetVersion`, `gitBranch` and the
commit's own message and author were all present on 2026-12-27, fifteen keys in all — and
`gitCommitId` pins the running build more tightly than `portalVersion` does, so record it too if
you have somewhere to put it. This page checks the three it names and does not check the rest.

**A checksummed snapshot of the whole public database is published weekly on Hugging Face**, at
`https://huggingface.co/datasets/cBioPortal/publicDatabase`. Read on 2026-12-27: public and
ungated (`private: false`, `gated: false`), 63 files, last modified 2026-11-18. It is a genuine
pin, not a mirror with a date on it:

- `publication.json` names `schema_version 3.1.0`, `clickhouse_version 26.6.1.2455`, `dump_dir
  dump_2026_11_15_v3_1_0` and `published_at 2026-11-18T00:47:55Z`, and carries a `path`, `sha256`,
  `size` and `source_key` for each of the 58 Parquet tables — `cancer_study`, `clinical_sample`,
  `mutation`, `gene_panel`, `sample_to_gene_panel_derived` and the rest.
- The checksums are real. Downloading `data/cancer_study_tags.parquet` (155 bytes) and hashing it
  gave `e9c9613e516638ff88d6968b27577665c7c2fa9f5deffb0ebc1581de2539a06e`, the manifest's value
  for that path exactly. One file of 58 was checked, by hand, on 2026-12-27.
- Hugging Face keeps the repository's git history, so a **commit id pins a snapshot**. Three
  earlier commits read on 2026-12-27 each carry their own `publication.json`, naming
  `dump_2026_11_08_v3_1_0`, `dump_2026_10_25_v3_1_0` and `dump_2026_09_13_v3_0_0`. Only the latest
  is on `main`.
- It is a snapshot, not the live catalogue: its `manifest.json` reports `cancer_study` at **552
  rows** for the 2026-11-15 dump, against 556 studies live on 2026-12-27.
- The deposit's README names `https://public-db-dump.assets.cbioportal.org/` for source files and
  past snapshots. **That host does not resolve** — it is a CNAME to `ddzcuiqyahzc1.cloudfront.net`,
  which returned no A record on the local resolver or on `8.8.8.8` on 2026-12-27, the same failure
  as `datahub.assets.cbioportal.org`. The Hugging Face git history is the route that works.

**Its declared licence does not agree with the per-study terms above, which is why this page does
not send you there for data.** The dataset card declares `license: agpl-3.0` — a code copyleft —
over a deposit holding the nine CC BY-NC-ND studies, the ten restricted-use studies and everything
else on the portal's ODbL default. Which terms govern a table pulled out of it is not a question
this page can answer, and
getting it wrong is a licence breach rather than a wrong number. **Use it for provenance, not as a
substitute source — and be exact about what each pin fixes.** The Hugging Face commit and its
per-file `sha256` fix the bytes of the **2026-11-15 dump**, published 2026-11-18. `importDate` and
the `/api/info` versions fix **what the live API served you**, which on 2026-12-27 was a database
that snapshot does not describe: its `manifest.json` reports 552 studies against 556 live, and
`luad_tcga_pan_can_atlas_2018` carried `importDate` 2026-12-07, three weeks after the dump.
**No mapping from that dump to an API result has been established here**, and nothing in this page
derives one. So recording both is recording two independent pins, not one pin with a checksum
behind it; do not write the snapshot's checksums beside an API number as though they verified it.

## Get the files

One route documented end to end: a gene-set slice from the API, landing as files on disk with a
manifest that says what they are. A second bulk route exists and is deliberately not documented
as a data source — the weekly Parquet snapshot on Hugging Face, live and checksummed, whose
declared licence contradicts the per-study terms (*Pinning*). The route this section used to
document — whole study files from the datahub, pinned to a commit — is gone, and what happened to
it is recorded below so nobody rediscovers it the slow way.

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

**Read 2026-12-27, in 30 s, against `importDate` 2026-12-07** — every count above is a measurement
of that import and moves with the next one, which is why the block writes `manifest.json` beside
the files.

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

Every hop, and what it returned on 2026-12-26, except the two rows that name 2026-12-27 — those
were added in a later revision and only they were re-measured on that date:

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
| `public-db-dump.assets.cbioportal.org` — named by the Hugging Face deposit's README for source files and past snapshots | does not resolve: a CNAME to `ddzcuiqyahzc1.cloudfront.net`, which has no A record on the local resolver or on `8.8.8.8` (read 2026-12-27) |
| `docs.cbioportal.org` at its root, `/user-guide/faq/` and `/news/`, and `cbioportal.github.io` | `404` |
| `www.cbioportal.org`, `/datasets` and `/api/*` | `200`, healthy and unaffected |
| `huggingface.co/datasets/cBioPortal/publicDatabase` and its API record | `200`, public and ungated, 63 files, last modified 2026-11-18 (read 2026-12-27) |

That is one cause, not a list of separate outages: every repository in the `cBioPortal` GitHub
organisation is non-public — the organisation itself still answers, reporting `public_repos: 0` —
which takes with it the repository, the raw-file and LFS routes, the commit listing, and the
documentation site, because that was GitHub Pages served from one of those repositories. Neither
the organisation page nor the portal's datasets page says why, or whether it is temporary; both
read 2026-12-26.

**Do not re-pin to another datahub commit, and do not substitute an unverified mirror.** There is
no public datahub commit left to pin to, and an unverified third-party copy of a cancer genomics
study is worse than no route, since nothing would say which import it came from. The Hugging Face
deposit is the one bulk copy that is *not* in that category — it is the project's own, it names
its source dump, and it checksums every file — and the reason this page still routes you through
the API instead is its declared `agpl-3.0`, which is a licence question and not a provenance one.
Read *Pinning* before using it for anything but provenance.

Two things about the files are still worth knowing, for anyone holding a checkout from before.
`data*.txt` in the datahub are git-LFS pointers of about 130 bytes rather than the data, so check
the first line for `version https://git-lfs.github.com/spec/v1` before parsing. And every MAF
carries both `Hugo_Symbol` and `Entrez_Gene_Id`; the id is the one to join on, for the reason
under *Genes* above.

For a whole study, the API returns everything in one call — 122 MB and 21 s for all 157,142
mutations of `luad_tcga_pan_can_atlas_2018`, 359 MB and 53 s for the 478,790 of
`msk_impact_50k_2026`, measured 2026-11-15. Larger and slower than the tarball was, and it is
what the API offers.

## What does not work

Re-checked 2026-12-26, except the one bullet dated 2026-12-27; each cost time the first time.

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
- **`public-db-dump.assets.cbioportal.org`**, which the live Hugging Face deposit's own README
  names for source files and past snapshots: does not resolve, read 2026-12-27 — a CNAME to
  `ddzcuiqyahzc1.cloudfront.net` with no A record behind it, the same shape as
  `datahub.assets.cbioportal.org`. Past snapshots are reachable through the deposit's git
  history instead; see *Pinning*.
- **`/api/swagger-ui.html`** — `404`; the interactive docs are at `/api/swagger-ui/index.html`,
  the machine spec at `/api/v3/api-docs` (OpenAPI 3) or `/api/v2/api-docs` (Swagger 2). All three
  of those answered `200` on 2026-12-26, so the API's own documentation survived the loss of the
  documentation site.

## Try it

A cold check that this skill still holds. Public data, no account, no key, Python standard
library only. Save the *Helpers* block as `cbio.py` beside it and run it from an otherwise empty
directory; it takes one to three minutes, because the API's own latency varies by more than a
factor of three between runs.

**It needs `cbio.py` beside it because it tests the functions this page ships, and that is the
point.** An
earlier revision was self-contained and paid for it: the profile-selection rule, the licence
detectors and the frequency rule were each written out a second time inside this block, so the
block measured its own copies. An independent audit changed the shipped `pick_profile` to take the
first of two candidates — exactly the accident *Studies, profiles and sample lists* warns about —
and every check here still passed, because the only selection rule under test was a local
`pick()`. Nothing here defines a rule the page ships any more: `api`, `resolve_genes`,
`pick_profile`, `profiled_samples`, `study_terms`, `alteration_frequency`, `frequency`,
`DEEP_DEL`, `NOTICE_RE`, `NC_RE` and `RESTRICTION_RE` are imported and exercised. Where a case
needs fixed input, `cbio.api` — the HTTP layer and nothing else — is replaced by a fixture, and
everything the function then does with what it read is the code under *Helpers*.

Run it as `python3 cbio_check.py`, from the directory the two files are in or from anywhere else.
Isolated mode (`-I`) drops the script's own directory from `sys.path`, which would break
`import cbio` — so the block puts it back explicitly, in one line at the top, and runs the same
under `python3`, `-O`, `PYTHONOPTIMIZE=1`, `-I` and `-I -O`. All five were run.

**Data** — the cBioPortal public instance's REST API, and nothing else. Gene and alias lookups,
study metadata, gene panels, and the mutation, copy-number and gene-panel endpoints for
`msk_impact_2017`, `luad_tcga`, `gbm_tcga_pub`, `crc_msk_2026` and the four TCGA LUAD processings,
plus every public study's `description` from `/api/studies` for the terms census. Every case that
runs on fixed input — the selection rule, the terms detectors, the zero-denominator frequency —
fetches nothing at all. No CC BY-NC-ND data is downloaded: the
nine non-commercial studies are read for their descriptions only, which is what the licence check
is about, and so are the ten restricted-use studies. All seven declared URLs answered `200` on
2026-12-27. The Hugging Face deposit described under *Pinning* is **not** fetched here: the block
reads `www.cbioportal.org/api` and nothing else, and its licence conflict is an open question
rather than a route this page sends anyone down.

```python
import datetime, os, re, sys

# Isolated mode (-I) drops the script's own directory from sys.path. It does not block an
# explicit insert, so this one line is what lets the block import cbio under python3, -O,
# PYTHONOPTIMIZE=1, -I and -I -O alike -- all five were run.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import cbio                                                          # noqa: E402
from cbio import (DEEP_DEL, RESTRICTION_RE, alteration_frequency,    # noqa: E402
                  api, frequency, pick_profile, profiled_samples,
                  resolve_genes, study_terms)

S, CRC, GBM = "msk_impact_2017", "crc_msk_2026", "gbm_tcga_pub"
CXCR4, TP53, KRAS = 7852, 7157, 3845
PINS = ["luad_tcga_pan_can_atlas_2018", "luad_tcga", "luad_tcga_pub", "luad_tcga_gdc", S]
NAMED = PINS + [CRC, GBM]
CATALOGUE_FLOOR = 500     # a declared floor, not a measurement: see the notes below
EXPECTED = 9
checks = 0
sizes = {}


def rows(path, body=None, least=1, **q):
    """The rows of a list endpoint, fetched through api() -- the shipped client, which
    raises on any non-2xx carrying the server's own message. A 200 is not evidence on
    its own: this API answers some failures with 200 and a JSON object, and an empty
    list reads exactly like a measurement of nothing, so the type and a floor on the
    length are both tested. least=0 marks the places where zero rows is a real answer."""
    b = api(path, body, **q)
    if not isinstance(b, list):
        raise AssertionError(f"{path}: HTTP 200 carrying {type(b).__name__}, not a list: {str(b)[:160]}")
    if len(b) < least:
        raise AssertionError(f"{path}: {len(b)} rows, at least {least} required")
    return b


def obj(path, *required, **q):
    """One record, named by the fields this page reads off it. An error document served
    with HTTP 200 has keys too; which keys is what tells it from a record -- and a key
    present but null or blank was not served either."""
    b = api(path, **q)
    if not isinstance(b, dict):
        raise AssertionError(f"{path}: HTTP 200 carrying {type(b).__name__} {str(b)[:160]}")
    absent = [k for k in required if k not in b]
    if absent:
        raise AssertionError(f"{path}: served no {absent}; keys present {sorted(b)}")
    empty = [k for k in required
             if b[k] is None or (isinstance(b[k], str) and not b[k].strip())]
    if empty:
        raise AssertionError(f"{path}: {empty} served null or blank: "
                             + str({k: b[k] for k in empty}))
    return b


def same(got, want, what):
    if got != want:
        raise AssertionError(f"{what}: got {got!r}, expected {want!r}")


def pct(f):
    """A frequency as a percentage, or the absence of one said out loud."""
    return "no frequency" if f is None else f"{f:.1%}"


def stubbed(payloads, fn, *args):
    """Run one of the functions this page SHIPS with cbio's HTTP layer, and only that,
    replaced by a lookup in payloads. Everything the function does with what it reads is
    the code under *Helpers*, so an edit to that code is what these cases measure --
    a reimplementation of the rule here would measure only itself."""
    real = cbio.api

    def stub(path, body=None, **q):
        if path not in payloads:
            raise RuntimeError(f"fixture holds no response for {path}")
        return payloads[path]

    cbio.api = stub
    try:
        return fn(*args)
    finally:
        cbio.api = real


def refused(payloads, fn, args, naming, what):
    """The shipped function must refuse this input, and its message must name what it
    refused: a refusal that says nothing is not evidence about what was checked."""
    try:
        stubbed(payloads, fn, *args)
    except LookupError as e:
        if naming not in str(e):
            raise AssertionError(f"{what}: refused, but the message does not name "
                                 f"{naming!r}: {e}") from None
        return
    raise AssertionError(f"{what}: accepted")


def raised(path, naming):
    """api() must refuse this path with a 4xx, and the SERVER's half of the message must
    name what was asked for. api() prefixes the path it asked for, so matching the whole
    message would pass on that echo alone -- and a dead endpoint's 404 also names the path.
    The body is what has to carry the name, so the body is what is read."""
    try:
        api(path)
    except RuntimeError as e:
        head, sep, body = str(e).partition(f" {path}: ")
        if not sep or head != "HTTP 404":
            raise AssertionError(f"{path}: expected HTTP 404, got {e}") from None
        if naming not in body:
            raise AssertionError(f"{path}: the server's message does not name {naming!r}: "
                                 f"{body[:160]}") from None
        return body
    raise AssertionError(f"{path}: did not raise")


def recorded(fn, *args):
    """Run a shipped function against the live API, keeping every response it read, so
    the rows it computed from can be checked for identity without fetching them twice."""
    seen, real = {}, cbio.api

    def spy(path, body=None, **q):
        out = real(path, body, **q)
        seen.setdefault(path, []).append(out)
        return out

    cbio.api = spy
    try:
        return fn(*args), seen
    finally:
        cbio.api = real


def panel_rows(seen, profile_id, study_id):
    """The /gene-panel-data/fetch response a shipped call read, checked for identity:
    every row filed under the profile and study asked for, one row per distinct sample,
    and every gene panel fetched answering to the id it was asked for."""
    rs = seen["/gene-panel-data/fetch"][0]
    if not isinstance(rs, list) or not rs:
        raise AssertionError(f"{profile_id}: gene-panel data came back as {str(rs)[:160]}")
    for r in rs:
        if r["molecularProfileId"] != profile_id or r["studyId"] != study_id:
            raise AssertionError(f"gene-panel row from {r['studyId']}/{r['molecularProfileId']}, "
                                 f"asked {study_id}/{profile_id}")
    ids = [r["sampleId"] for r in rs]
    if len(set(ids)) != len(ids):
        raise AssertionError(f"{profile_id}: {len(ids)} rows, {len(set(ids))} distinct samples")
    for path, got in seen.items():
        if path.startswith("/gene-panels/"):
            same(got[0]["genePanelId"], path.rsplit("/", 1)[1], "gene panel identity")
    return rs


def done(line):
    """Report a check and count it. The count is tested against EXPECTED at the end, so a run
    that reaches the last line having checked fewer things is visible rather than green."""
    global checks
    checks += 1
    print(line)


info = obj("/info", "portalVersion", "dbVersion", "geneTableVersion")
print(f"serving              : {info['portalVersion']}, genes {info['geneTableVersion']}")

# 1. INVARIANT. Symbol lookup drops renamed genes silently; resolve_genes -- the function
#    under *Helpers* that readers call -- recovers them through the alias route and raises
#    on anything ambiguous. Asserted as (id, symbol) PAIRS, not as symbols: a response
#    carrying the right symbol against the wrong Entrez id is the exact failure this whole
#    page keys on avoiding, and a symbol-only check cannot see it. THAT only one of the
#    three symbols resolves directly is gene-table-version drift, not structure: it is
#    kept as an invariant because silent dropping on rename is the claim the *Genes*
#    section is built on, and HGNC moving would mean rewriting that section.
got = rows("/genes/fetch", ["TP53", "MLL2", "FAM123B"], geneIdType="HUGO_GENE_SYMBOL")
same([(g["entrezGeneId"], g["hugoGeneSymbol"]) for g in got], [(TP53, "TP53")],
     "/genes/fetch on TP53 + MLL2 + FAM123B")
same([(g["entrezGeneId"], g["hugoGeneSymbol"]) for g in rows("/genes", alias="FAM123B")],
     [(139285, "AMER1")], "alias lookup of FAM123B")
ids1, renamed1 = resolve_genes(["TP53", "MLL2", "FAM123B"])
same(sorted(ids1.items()), [("FAM123B", 139285), ("MLL2", 8085), ("TP53", TP53)],
     "resolve_genes pairs every symbol with its Entrez id")
same(sorted(renamed1.items()), [("FAM123B", "AMER1"), ("MLL2", "KMT2D")],
     "resolve_genes reports which symbols it recovered by alias")
refused({"/genes/fetch": [], "/genes": [{"entrezGeneId": 1, "hugoGeneSymbol": "A"},
                                        {"entrezGeneId": 2, "hugoGeneSymbol": "B"}]},
        resolve_genes, (["MLL2"],), "MLL2",
        "resolve_genes on an alias matching two genes")
done(f"symbol lookup        : 3 asked, {len(got)} returned as ({TP53}, TP53); resolve_genes "
     f"recovered {len(renamed1)} by alias, FAM123B -> (139285, AMER1)")

# 2. INVARIANT. Silent empties versus honest errors, read through api() itself, whose error
#    path is what carries the server's message to a caller. Three things, because a bare
#    status class is not evidence: the 404 must NAME what was asked for, the 200 [] must
#    come from an endpoint shown alive by a successful fetch through it in the same breath,
#    and that control fetch must return rows for the gene and profile asked for.
BAD = "msk_impact_all"
raised("/studies/luad_tcga_pancan", "luad_tcga_pancan")
live = rows(f"/molecular-profiles/{S}_mutations/mutations/fetch",
            {"sampleListId": f"{S}_all", "entrezGeneIds": [TP53]})
for m in live:
    if m["entrezGeneId"] != TP53 or m["molecularProfileId"] != f"{S}_mutations":
        raise AssertionError(f"control fetch returned gene {m['entrezGeneId']} "
                             f"in {m['molecularProfileId']}")
same(api(f"/molecular-profiles/{S}_mutations/mutations/fetch",
         {"sampleListId": BAD, "entrezGeneIds": [TP53]}), [],
     "misspelt sample list on a fetch")
raised(f"/sample-lists/{BAD}", BAD)
done(f"bad sample list      : same endpoint and gene -- {len(live)} rows with '{S}_all', "
     f"200 [] with '{BAD}', 404 naming it on direct lookup")

# 3. INVARIANT. The panel-aware denominator is profiled_samples' own -- again the shipped
#    function -- and it has to equal the portal's. Run over both populations a panel study
#    holds, because only the identity and the upper bound are structural: CXCR4 is on one of
#    the two panels and TP53 is on both, and on 2026-12-27 TP53's profiled count equalled the
#    study size exactly. An assertion that the profiled count is strictly below the study
#    size would therefore refuse TP53 in this very study -- a valid gene, correctly counted --
#    and a lower bound above zero would refuse a gene on no panel at all, whose honest answer
#    is no frequency. The gap is printed as an observation instead.
(prof3, n3, panels3), seen3 = recorded(profiled_samples, f"{S}_mutations", [CXCR4, TP53])
gpd = panel_rows(seen3, f"{S}_mutations", S)
same(len(gpd), n3, "rows profiled_samples reports against the rows it read")
srv = {g["entrezGeneId"]: g for g in rows("/mutated-genes/fetch", {"studyIds": [S]})}
study = obj(f"/studies/{S}", "studyId", "allSampleCount", "importDate", "description")
same(study["studyId"], S, "study record identity")
n_all = sizes[S] = study["allSampleCount"]
hits = {}
for gene in (CXCR4, TP53):
    on_panel = prof3[gene]
    # least=0: a gene with no mutation in this study is a real answer, and the comparison
    # against the portal below is what says the endpoint answered about this gene at all.
    muts = rows("/mutations/fetch", {"molecularProfileIds": [f"{S}_mutations"],
                                     "entrezGeneIds": [gene]}, least=0)
    for m in muts:
        if m["entrezGeneId"] != gene or m["molecularProfileId"] != f"{S}_mutations":
            raise AssertionError(f"mutation row for gene {m['entrezGeneId']} in "
                                 f"{m['molecularProfileId']}, asked {gene} in {S}_mutations")
    mutated = {m["sampleId"] for m in muts} & on_panel
    g3 = srv[gene]
    # Structural: the panel-aware recomputation IS the portal's own count, the on-panel
    # numerator is the portal's own, and neither can exceed the study. Nothing here fixes
    # how many samples got profiled, or requires that any did.
    same(len(on_panel), g3["numberOfProfiledCases"], f"gene {gene} profiled recomputation")
    same(len(mutated), g3["numberOfAlteredCasesOnPanel"], f"gene {gene} on-panel altered")
    if not (0 <= g3["numberOfAlteredCasesOnPanel"] <= g3["numberOfProfiledCases"] <= n_all):
        raise AssertionError((gene, g3["numberOfAlteredCasesOnPanel"],
                              g3["numberOfProfiledCases"], n_all))
    hits[gene] = (len(mutated), on_panel)
# The rule admits a zero denominator, exercised through alteration_frequency itself on fixed
# input because no gene in this study has one: a gene on no panel has no frequency, and 0 of
# 0 reported as 0.0% is a wrong answer rather than a missing one. gbm_tcga_pub's ANKRD11 is
# the live case, printed under *Alteration frequency* above.
FIX = {"/gene-panel-data/fetch": [{"sampleId": "s1", "studyId": "fixture", "profiled": True,
                                   "genePanelId": "P",
                                   "molecularProfileId": "fixture_mutations"}],
       "/gene-panels/P": {"genePanelId": "P", "genes": [{"entrezGeneId": TP53}]},
       "/mutations/fetch": []}
zero = stubbed(FIX, alteration_frequency, [CXCR4], "fixture_mutations")[0]
same((zero["mut_profiled"], zero["mutated"], zero["mut_freq"]), (0, 0, None),
     "a gene on no panel of the only profiled sample has no frequency")
one = stubbed(dict(FIX, **{"/gene-panels/P": {"genePanelId": "P",
                                              "genes": [{"entrezGeneId": CXCR4}]},
                           "/mutations/fetch": [{"sampleId": "s1",
                                                 "entrezGeneId": CXCR4}]}),
              alteration_frequency, [CXCR4], "fixture_mutations")[0]
same((one["mut_profiled"], one["mutated"], one["mut_freq"]), (1, 1, 1.0),
     "one sample, profiled and altered")
same(frequency(38, 8136), 0.0047, "a frequency over a panel subset")
done(f"panel denominators   : of {n_all} samples, CXCR4 {hits[CXCR4][0]}/{len(hits[CXCR4][1])} "
     f"profiled and TP53 {hits[TP53][0]}/{len(hits[TP53][1])}; panels {panels3}")

# 4. INVARIANT. The CNA matrix carries 0 for samples whose panel never covered the gene --
#    and off-panel status is read from the CNA profile's OWN panel assignments, since the
#    mutation profile's are a different profile's answer to a question about this one. That
#    there IS at least one such row is printed, not asserted: a curator who puts CXCR4 on
#    every panel makes the count 0 without making this page wrong. How much of the measured
#    set the matrix covers is printed for the same reason, and so is how many summary rows
#    the cross-check below actually ran against, since the summary can legitimately be silent.
(cna_prof, _, _), seen4 = recorded(profiled_samples, f"{S}_cna", [CXCR4])
cna_gpd = panel_rows(seen4, f"{S}_cna", S)
cna_on = cna_prof[CXCR4]
cna = rows("/molecular-data/fetch", {"molecularProfileIds": [f"{S}_cna"],
                                     "entrezGeneIds": [CXCR4]})
for c in cna:
    if c["entrezGeneId"] != CXCR4 or c["molecularProfileId"] != f"{S}_cna" or c["studyId"] != S:
        raise AssertionError(f"copy-number row: gene {c['entrezGeneId']} in "
                             f"{c['studyId']}/{c['molecularProfileId']}")
cna_samples = {c["sampleId"] for c in cna}
same(len(cna_samples), len(cna), "distinct samples in the CXCR4 copy-number rows")
stray = cna_samples - {r["sampleId"] for r in cna_gpd if r["profiled"]}
if stray:
    raise AssertionError(f"{len(stray)} copy-number rows name samples the CNA profile does not "
                         f"mark profiled, e.g. {sorted(stray)[:3]}")
# How much of the measured set the matrix covers is PRINTED, not asserted. A dense matrix
# here would be an example pinned rather than a fact: /molecular-data/fetch is sparse in
# crc_msk_2026, which returns 2,889 rows for 7,237 profiled samples (check 9 reads that very
# response), so "every measured sample carries a row" is contradicted by another profile in
# this same page. The count and its denominator go in the line below instead.
covered = len(cna_on & cna_samples)
off = [c["value"] for c in cna if c["sampleId"] not in cna_on]
if set(off) - {0}:
    raise AssertionError(f"off-panel copy-number values other than 0: {sorted(set(off) - {0})}")
# /cna-genes/fetch lists ALTERED genes, so a gene with no qualifying event is legitimately
# absent while the response still carries others. Whether this comparison ran is therefore
# counted and printed, never assumed: a guard that silently does not run lets the block
# claim a check it did not make. The deep-deletion bucket is DEEP_DEL, the shipped constant.
cna_srv = [g for g in rows("/cna-genes/fetch", {"studyIds": [S]}) if g["entrezGeneId"] == CXCR4]
for g in cna_srv:
    same(g["hugoGeneSymbol"], "CXCR4", "cna-genes row symbol against its Entrez id")
    same(len(cna_on), g["numberOfProfiledCases"], "CXCR4 CNA profiled recomputation")
    want = DEEP_DEL if g["alteration"] == -2 else (g["alteration"],)
    same(len({c["sampleId"] for c in cna if c["sampleId"] in cna_on and c["value"] in want}),
         g["numberOfAlteredCasesOnPanel"],
         f"CXCR4 on-panel samples at copy number {g['alteration']}")
done(f"CNA off-panel rows   : {len(cna)} CXCR4 rows, {covered} of {len(cna_on)} measured samples "
     f"carrying one; {len(off)} for samples their panel never covered, every one 0; "
     f"{len(cna_srv)} /cna-genes rows cross-checked")

# 5. INVARIANT. The denominator belongs to the study, not the tumour type -- and each study's
#    counts are recomputed from that study's own gene-panel data, numerator as well as
#    denominator, so a number lifted from a sibling study cannot sit in either slot
#    unnoticed. Both populations again: Firehose Legacy holds 586 LUAD samples with mutation
#    calls for a subset, and the 2014 paper's study holds exactly the called ones, so its
#    profiled count EQUALS its size. Only the ordering is asserted; requiring strictly fewer
#    profiled than held would refuse luad_tcga_pub, and the contrast the section teaches is
#    in the printed percentages.
luad = {}
for sid in ("luad_tcga", "luad_tcga_pub"):
    st5 = obj(f"/studies/{sid}", "studyId", "allSampleCount")
    same(st5["studyId"], sid, f"{sid} record identity")
    sizes[sid] = st5["allSampleCount"]
    (prof5, _, _), seen5 = recorded(profiled_samples, f"{sid}_mutations", [KRAS])
    panel_rows(seen5, f"{sid}_mutations", sid)
    on5 = prof5[KRAS]
    muts5 = rows("/mutations/fetch", {"molecularProfileIds": [f"{sid}_mutations"],
                                      "entrezGeneIds": [KRAS]}, least=0)
    for m in muts5:
        if m["entrezGeneId"] != KRAS or m["molecularProfileId"] != f"{sid}_mutations":
            raise AssertionError(f"mutation row for gene {m['entrezGeneId']} in "
                                 f"{m['molecularProfileId']}, asked {KRAS} in {sid}_mutations")
    altered5 = {m["sampleId"] for m in muts5} & on5
    k5 = next((g for g in rows("/mutated-genes/fetch", {"studyIds": [sid]})
               if g["entrezGeneId"] == KRAS), None)
    if k5 is None:
        raise AssertionError(f"{sid}: /mutated-genes/fetch lists no KRAS row")
    same(len(on5), k5["numberOfProfiledCases"], f"{sid} KRAS profiled recomputation")
    same(len(altered5), k5["numberOfAlteredCasesOnPanel"], f"{sid} KRAS on-panel altered")
    if not (0 <= k5["numberOfAlteredCasesOnPanel"] <= k5["numberOfProfiledCases"]
            <= st5["allSampleCount"]):
        raise AssertionError((sid, k5["numberOfAlteredCasesOnPanel"],
                              k5["numberOfProfiledCases"], st5["allSampleCount"]))
    luad[sid] = (k5["numberOfAlteredCasesOnPanel"], k5["numberOfProfiledCases"],
                 st5["allSampleCount"])
a5, p5, n5 = luad["luad_tcga"]
pa, pp, pn = luad["luad_tcga_pub"]
done(f"luad_tcga KRAS       : {a5}/{p5} profiled = {pct(frequency(a5, p5))}; ÷ {n5} would say "
     f"{pct(frequency(a5, n5))}; luad_tcga_pub {pa}/{pp} of {pn}")

# 6. INVARIANT. Taking the first match of a profile query is a choice, not a lookup. The rule
#    asserted here is pick_profile's own -- the shipped function, called with only cbio's HTTP
#    layer replaced -- so an edit that made it take the first of two candidates fails here.
#    Live, every profile returned is checked to be filed under the study asked for and no id
#    to be served twice, over ALL profiles rather than the discrete CNA ones alone. HOW MANY
#    discrete CNA callers gbm_tcga_pub carries is a curator's business, so the live list is
#    printed as a dated observation rather than required to stay above one.
profs = rows(f"/studies/{GBM}/molecular-profiles")
pids = [p["molecularProfileId"] for p in profs]
same(len(set(pids)), len(pids), f"distinct ids among all {len(pids)} profiles of {GBM}")
for p in profs:
    if p["studyId"] != GBM or not p["molecularProfileId"].startswith(GBM + "_"):
        raise AssertionError(f"profile {p['molecularProfileId']} is filed under {p['studyId']}")
cn = [p["molecularProfileId"] for p in profs
      if p["molecularAlterationType"] == "COPY_NUMBER_ALTERATION" and p["datatype"] == "DISCRETE"]


def served(*profiles):
    """A /studies/fixture/molecular-profiles response holding exactly these profiles."""
    return {"/studies/fixture/molecular-profiles":
            [{"molecularProfileId": i, "molecularAlterationType": a, "datatype": d,
              "studyId": "fixture"} for i, a, d in profiles]}


CNA = ("COPY_NUMBER_ALTERATION", "DISCRETE")
Z = ("MRNA_EXPRESSION", "Z-SCORE")
same(stubbed(served(("fixture_cna",) + CNA), pick_profile, "fixture", *CNA), "fixture_cna",
     "pick_profile returns the one match")
refused(served(), pick_profile, ("fixture",) + CNA,
        "0 COPY_NUMBER_ALTERATION/DISCRETE", "pick_profile on no candidate")
refused(served(("fixture_cna_consensus",) + CNA, ("fixture_cna_rae",) + CNA),
        pick_profile, ("fixture",) + CNA, "fixture_cna_rae",
        "pick_profile on two candidates")
refused(served(("fixture_cna",) + CNA, ("fixture_cna",) + CNA), pick_profile,
        ("fixture",) + CNA, "2 COPY_NUMBER_ALTERATION/DISCRETE",
        "pick_profile on the same candidate twice")
ZS = served(("fixture_mrna_median_Zscores",) + Z,
            ("fixture_mrna_median_all_sample_Zscores",) + Z)
refused(ZS, pick_profile, ("fixture",) + Z, "fixture_mrna_median_all_sample_Zscores",
        "pick_profile on two z-score references")
same(stubbed(ZS, pick_profile, "fixture", *Z, "_mrna_median_all_sample_Zscores"),
     "fixture_mrna_median_all_sample_Zscores", "pick_profile narrowed by name")
done(f"gbm_tcga_pub         : {len(cn)} DISCRETE CNA profiles {cn}; pick_profile takes 1, "
     f"refuses 0, 2 and a repeat, and narrows two z-score references by name")

# 7. INVARIANT. The description is the only terms signal the API carries, and two different
#    readings have to stay apart: a non-commercial LICENCE notice, and a use RESTRICTION that
#    contains no licence word at all. Both are study_terms' own readings, run here over fixed
#    description text with only the HTTP layer replaced -- so no curator's edit decides
#    whether a detector works, and an edit to the detector fails here. The cross cases are the
#    point: a restriction clause must not read as non-commercial, a BY-NC notice must not read
#    as a restriction clause, and a bare 'CC BY-NC-ND 4.0' -- which carries no licence word at
#    all -- must still read as non-commercial. A record that is not a study record is refused
#    rather than judged, because the permissive verdict is the one a malformed response gets.
#    The live pass is a census, so it refuses a zero-length population and a population of
#    repeats: "9 of 0" and "9 of 556 copies of one study" are both the absence of the data
#    reported as a measurement of it.
TARGET_CLAUSE, RUO_CLAUSE = RESTRICTION_RE
same(len(RESTRICTION_RE), 2, "restriction clauses this page documents")


def terms_of(text):
    """study_terms over a fixed description -- the shipped reading, not a copy of it."""
    return stubbed({"/studies/fixture": {"studyId": "fixture", "description": text,
                                         "importDate": "2026-12-27 00:00:00"}},
                   study_terms, "fixture")


for text, nc_want, restr_want in [
        ("The data are available under the ODC Open Database License (ODbL) 1.0.", False, []),
        ("Whole exome sequencing of 230 lung adenocarcinoma tumour/normal pairs.", False, []),
        ("", False, []),
        ("This data is available under the Creative Commons BY-NC-ND 4.0 license.", True, []),
        ("Data are available under CC BY-NC-ND 4.0.", True, []),
        ("TARGET data can be used for research relevant to the biology of pediatric cancers, "
         "but is not intended for the sole purposes of methods and/or tool development.",
         False, [TARGET_CLAUSE]),
        ("As these data were generated in a research laboratory, not a clinical laboratory, "
         "they are for research purposes only and cannot be used to inform clinical "
         "decision-making.", False, [RUO_CLAUSE])]:
    t7 = terms_of(text)
    same(t7["verdict"] == "NON-COMMERCIAL", nc_want, f"study_terms verdict on {text[:44]!r}")
    same(t7["restrictions"], restr_want, f"study_terms restrictions on {text[:44]!r}")
    same(t7["description"], " ".join(text.split()),
         f"study_terms returns the description whole, {text[:28]!r}")
# The description is flattened before it is read -- markup out, runs of whitespace to one
# space -- and live descriptions carry markup: msk_met_2021's notice reads "license ." for
# exactly that reason. The cases above carry none, so the expectation above degenerates into
# "the text came back unchanged" and says nothing about the flattening. This one carries a
# tag, a newline and a tab, and states the expected result outright rather than recomputing it.
tagged = terms_of("<p>This  data is available under the\n Creative Commons BY-NC-ND 4.0\tlicense.</p>")
same(tagged["verdict"], "NON-COMMERCIAL", "a notice inside markup still reads as non-commercial")
same(tagged["description"],
     "This data is available under the Creative Commons BY-NC-ND 4.0 license.",
     "markup and whitespace flattened out of the description")
for bad, why in [({"error": "Internal error", "status": 500}, "an error object"),
                 ({"studyId": "other", "description": "x"}, "another study's record"),
                 ({"studyId": "fixture", "importDate": "x"}, "a record with no description"),
                 ({"studyId": "fixture", "description": None}, "a null description")]:
    try:
        stubbed({"/studies/fixture": bad}, study_terms, "fixture")
    except LookupError:
        continue
    raise AssertionError(f"study_terms judged {why} instead of refusing it: {bad}")
all_studies = rows("/studies", projection="DETAILED", pageSize=10000000)
for s7 in all_studies:
    if (not isinstance(s7, dict) or not s7.get("studyId")
            or not isinstance(s7.get("description"), str)):
        raise AssertionError(f"catalogue row is not a study record: {str(s7)[:160]}")
catalogued = {s7["studyId"]: s7 for s7 in all_studies}
same(len(catalogued), len(all_studies), "distinct study ids in the catalogue")
if len(all_studies) < CATALOGUE_FLOOR:
    raise AssertionError(f"/studies returned {len(all_studies)} rows, under the declared floor "
                         f"of {CATALOGUE_FLOOR} below which the census is not a census")
absent7 = [sid for sid in NAMED if sid not in catalogued]
if absent7:
    raise AssertionError(f"the catalogue is missing studies this page documents: {absent7}")
for sid, n in sizes.items():
    same(catalogued[sid]["allSampleCount"], n, f"{sid} sample count, catalogue against record")
lic_fields = sorted({k for s7 in (*all_studies, study) for k in s7
                     if re.search(r"licen[cs]e|terms|copyright|rights", k, re.I)})
same(lic_fields, [], "keys naming a licence, over the union of every study object served")
judged = {sid: stubbed({f"/studies/{sid}": row}, study_terms, sid)
          for sid, row in catalogued.items()}
nc_ids = sorted(sid for sid, t in judged.items() if t["verdict"] == "NON-COMMERCIAL")
restricted = sorted(sid for sid, t in judged.items() if t["restrictions"])
done(f"licence signal       : {len(study)} fields on a study object and none names a licence; "
     f"{len(nc_ids)} of {len(all_studies)} descriptions say non-commercial, "
     f"{len(restricted)} carry a known use restriction with no licence word")
print(f"                       non-commercial: {' '.join(nc_ids)}")
print(f"                       restricted:     {' '.join(restricted)}")

# 8. INVARIANT. Every field a manifest records has to be served: importDate on each study, and
#    the three versions from /info, none of them null or blank. The import date is parsed
#    WHOLE -- slicing it to ten characters before parsing accepts any rubbish after the date,
#    and nothing this page ships parses it, so the parse lives here. The gene-panel data is
#    one row per sample of the study, and coverage within it is bounded from both sides
#    rather than fixed, because which samples got profiled is an importer's business: a
#    profiled subset no smaller than the largest per-gene profiled count the portal itself
#    reports, which is what a truncated or padded response fails.
stamps = {}
for sid in PINS:
    st8 = obj(f"/studies/{sid}", "studyId", "importDate", "allSampleCount")
    same(st8["studyId"], sid, f"{sid} record identity")
    same(catalogued[sid]["allSampleCount"], st8["allSampleCount"],
         f"{sid} sample count, catalogue against record")
    raw = st8["importDate"]
    try:
        stamps[sid] = datetime.datetime.fromisoformat(raw).date()
    except (TypeError, ValueError):
        raise AssertionError(f"{sid}: importDate {raw!r} is not a timestamp end to end") from None
    (_, n_rows8, _), seen8 = recorded(profiled_samples, f"{sid}_mutations", [TP53])
    gpd8 = panel_rows(seen8, f"{sid}_mutations", sid)
    same(len(gpd8), st8["allSampleCount"],
         f"{sid}: one gene-panel row per sample the study holds")
    n_prof = sum(1 for r in gpd8 if r["profiled"])
    floor8 = max(g["numberOfProfiledCases"]
                 for g in rows("/mutated-genes/fetch", {"studyIds": [sid]}))
    if not (floor8 <= n_prof <= n_rows8):
        raise AssertionError((sid, floor8, n_prof, n_rows8))
done(f"pin fields           : importDate on all {len(stamps)} studies, PanCan Atlas "
     f"{stamps['luad_tcga_pan_can_atlas_2018']}; /info {info['portalVersion']} "
     f"{info['dbVersion']} {info['geneTableVersion']}")

# 9. INVARIANT. Deep deletion is DEEP_DEL -- -2 OR -1.5 -- in /molecular-data/fetch, and
#    counting both equals the portal's own deep-deletion count. That -2 alone gives FEWER is
#    printed, not asserted: it holds only while some sample carries -1.5, and an importer that
#    recodes those as -2 leaves the total right and this page still correct. /cna-genes/fetch
#    lists altered genes, so the absence of a deep-deletion row is a valid answer -- and then
#    the matrix must hold no deep deletion either, which is the comparison that still runs.
cv = rows("/molecular-data/fetch", {"molecularProfileIds": [f"{CRC}_cna"],
                                    "entrezGeneIds": [TP53]})
for c in cv:
    if c["entrezGeneId"] != TP53 or c["molecularProfileId"] != f"{CRC}_cna" or c["studyId"] != CRC:
        raise AssertionError(f"copy-number row: gene {c['entrezGeneId']} in "
                             f"{c['studyId']}/{c['molecularProfileId']}")
same(len({c["sampleId"] for c in cv}), len(cv), "distinct samples in the TP53 copy-number rows")
only2 = {c["sampleId"] for c in cv if c["value"] == -2}
deep = {c["sampleId"] for c in cv if c["value"] in DEEP_DEL}
portal = [g for g in rows("/cna-genes/fetch", {"studyIds": [CRC]})
          if g["entrezGeneId"] == TP53 and g["alteration"] == -2]
if len(portal) > 1:
    raise AssertionError(f"{len(portal)} deep-deletion rows for TP53 in {CRC} "
                         f"from /cna-genes/fetch")
if portal:
    same(portal[0]["hugoGeneSymbol"], "TP53", "cna-genes row symbol against its Entrez id")
    same(len(deep), portal[0]["numberOfAlteredCasesOnPanel"], f"{CRC} TP53 deep deletions")
    against = "= portal"
else:
    same(len(deep), 0, f"{CRC}: no deep-deletion row for TP53, so the matrix must hold none")
    against = "and the portal lists no deep-deletion row"
done(f"crc_msk_2026 TP53    : deep deletion {len(deep)} with -1.5 {against}; "
     f"-2 alone says {len(only2)}")

if not (checks == EXPECTED): raise AssertionError(f"{checks} checks reported, {EXPECTED} expected")
print(f"all {checks} checks passed, {EXPECTED} expected")
```

**Expect.** The last line is the one to read: `all 9 checks passed, 9 expected`, with exit status
0. A run that reaches the end having reported fewer raises instead of printing it, so a check that
quietly stopped running is visible.

**Every check reads the record, not the shape of the response.** Each one that fetches rows
compares the identifier, study, profile or gene those rows are supposed to be about, because a
count, a list length or an HTTP status class is equally satisfied by truncated, duplicated or
relabelled data. `rows()` refuses an HTTP 200 whose body is a JSON object rather than a list —
which is how this API reports some failures — and refuses an empty list where the population *is*
the measurement, because `0 of 0` is the absence of the data reported as a measurement of it.
`obj()` refuses a record that does not carry the fields this page reads off it — and refuses one
that carries a required field as `null` or blank, which is what separates a record from an error
document served with a 200, and what refuses an `/info` response whose three version strings are
all null.

**Nothing in this block is a second copy of a rule the page ships.** `rows()`, `obj()`, `same()`,
`pct()` and `done()` are validators and reporters with no counterpart under *Helpers*; everything
that decides something — which profile, which samples, which terms, which frequency — is the
imported function. Three helpers make that possible: `stubbed()` replaces `cbio.api` with a
fixture and nothing else, `refused()` requires a shipped function to raise *and* to name what it
refused, and `recorded()` passes a live call through while keeping the responses it read, so the
rows a shipped function computed from can be checked for identity without fetching them twice. The
one parse that has no shipped counterpart is `importDate` — nothing under *Helpers* parses it,
`study_terms` returns it as served — so check 8 parses it here and says so.

**Every assertion was then read once more for a narrower fault: being satisfied by something other
than its subject.** One was. A check that an unknown study's `404` "names the study asked for" was
reading the whole of `api()`'s message — and `api()` prefixes the path it asked for, so the test
passed on its own echo while the server's body said `wrong endpoint`. `raised()` now splits the
message and reads only the server's half, and the direct sample-list lookup gets the same
treatment. The sweep covered the rest and found one further gap, which is fixed rather than
argued: the fixed-text terms cases carried no markup, so `same(t7["description"], " ".join(…))`
degenerated into "the text came back unchanged" and said nothing about the flattening that live
descriptions need. A case with a tag, a newline and a tab now states its expected result outright.
Three assertions remain **self-consistency** checks by design rather than independent ones —
`profiled_samples`' reported row count against the rows it read, distinct ids within one
catalogue, distinct samples within one response — and are scoped to catch a miscount in the thing
itself, not to corroborate it. In the fixture refusals, `refused()`'s requirement that the message
*name* what it refused is necessarily partly an echo of the fixture; the load-bearing half there
is that the function raised at all.

Invariants first — a failure in any of these means the skill is wrong, not that upstream moved:

- `/genes/fetch` returns the single pair `(7157, 'TP53')` for `TP53`, `MLL2`, `FAM123B`; the alias
  route returns `(139285, 'AMER1')` for `FAM123B`; and `resolve_genes` recovers both renamed
  symbols, pairing `MLL2` with `8085` and `FAM123B` with `139285`, while refusing an alias that
  matches two genes rather than taking the first. Asserted as id-and-symbol **pairs**: this whole
  page keys on Entrez ids, so the right symbol against a wrong id is the failure that matters, and
  a symbol-only check cannot see it. **That exactly one of the three symbols resolves directly is
  gene-table-version drift, not structure** — it moves with HGNC and is stamped in
  `geneTableVersion`. It is kept as an invariant anyway, for the reason given below the table of
  deleted assertions: silent dropping on rename is the claim *Genes* is built on.
- An unknown study raises from `api()` with `HTTP 404` **and a message naming the study asked
  for**; a misspelt sample list is `200 []` on a fetch and a `404` naming the list on direct
  lookup; and the same endpoint, asked the same gene with a valid list, returns rows carrying that
  gene and that profile. The control is there because "any 404" is also what a dead endpoint
  returns. All of it goes through `api()` itself, whose error path is what carries a server
  message to a caller, so the block tests the fetch readers use.
- For **both** CXCR4 and TP53 in `msk_impact_2017`: the profiled count `profiled_samples` computes
  equals the portal's `numberOfProfiledCases`, the on-panel mutated count equals
  `numberOfAlteredCasesOnPanel`, every mutation row carries the gene and profile asked for, every
  gene-panel row `profiled_samples` read is filed under the profile and study asked for and names
  a distinct sample, and `0 ≤ altered ≤ profiled ≤ allSampleCount`. Two genes, because CXCR4 sits
  on one of the two panels and TP53 on both: TP53's profiled count **equals** the study size, so a
  check demanding it be smaller would refuse a correctly counted gene in the study the check is
  about. There is no lower bound above zero either — a gene on no panel has no frequency, and that
  is an answer rather than a fault. The per-gene mutation fetch therefore takes `least=0`: a gene
  with no mutation in this study is a real answer, and the portal comparison is what says the
  endpoint answered about that gene at all. The zero rule is exercised through
  `alteration_frequency` on fixed input — a single profiled sample on a panel the gene is not on
  gives `(0, 0, None)`, and the same fixture with the gene on the panel gives `(1, 1, 1.0)` —
  because no gene in this study has a zero denominator; the live case is ANKRD11 in
  `gbm_tcga_pub`, printed under *Alteration frequency*.
- Every copy-number row returned for CXCR4 carries CXCR4's id and `msk_impact_2017_cna`, names a
  distinct sample that the **CNA profile itself** marks profiled, and holds the value `0` wherever
  that sample's panel did not cover the gene. Off-panel status comes from the CNA profile's own
  panel assignments, never the mutation profile's: they are two profiles and nothing obliges them
  to agree. How many such rows exist is printed, not required — a curator who puts CXCR4 on every
  panel takes the count to zero without making this page wrong. **How much of the measured set
  the matrix covers is printed too, not asserted** — `8136 of 8136 measured samples carrying one`
  on 2026-12-27 — because a dense matrix is an example and not a property of the endpoint:
  `crc_msk_2026` returns 2,889 rows for 7,237 profiled samples, which check 9 reads in the same
  run. And **how many summary rows the cross-check ran against is counted and printed**, because
  `/cna-genes/fetch` lists *altered* genes: a gene with no qualifying event is legitimately
  absent from it while the response still carries others, so a comparison keyed on finding CXCR4
  there can silently not run. `0 /cna-genes rows cross-checked` is a truthful line and a reader
  can see it. When the summary does carry CXCR4 — it did, one row, on 2026-12-27 — the recomputed
  profiled set must equal its `numberOfProfiledCases` and the on-panel samples at each
  copy-number value it reports must equal its `numberOfAlteredCasesOnPanel`, with the
  deep-deletion bucket read as `DEEP_DEL`. Neither is a fixed number — both are whatever the
  portal itself says. **What this leaves open is stated below**, under what is not measured.
- For `luad_tcga` and `luad_tcga_pub`, **both** KRAS counts are recomputed from that study's own
  data — the profiled count from its gene-panel rows, the altered count from its mutation rows
  intersected with that profiled set — and each equals the portal's `numberOfProfiledCases` and
  `numberOfAlteredCasesOnPanel`, with `0 ≤ altered ≤ profiled ≤ allSampleCount`. The recomputation
  is what ties each count to its study: `/mutated-genes/fetch` rows carry no study id, so without
  it a count lifted from a sibling study sits in the slot unnoticed — and without the *numerator*
  half, any value inside the bounds does, including a plausible one. Two studies because Firehose
  Legacy has calls for a subset and the 2014 study for all of its own samples. The contrast that
  matters — 32.6% over the profiled set against 12.8% over the whole study — is printed, not
  asserted, and printed through `frequency`, so a zero denominator reads `no frequency` instead of
  dividing by zero.
- Every molecular profile `gbm_tcga_pub` returns is filed under `gbm_tcga_pub` and **no profile id
  of any type is served twice** — over all profiles, not the discrete CNA ones alone, which is what
  a duplicated mutation profile needed. The selection rule is `pick_profile` itself, on fixed
  input: it returns the one match, refuses none, refuses two, refuses the same id twice, and
  narrows two z-score references to one by name. **How many** discrete CNA callers the study
  carries is printed as an observation: that was an assertion on a curator's decision, and the
  hazard the section teaches is taking the first match, which is a property of the rule rather
  than of the count.
- `study_terms` reads an ODbL notice, an ordinary description, an empty description **and a
  use-restriction clause** as commercially usable, and both a spelt-out `Creative Commons BY-NC-ND`
  notice and a bare `CC BY-NC-ND 4.0` as not; the restriction reading finds the two restriction
  clauses and not the BY-NC notice; the description comes back whole in every case; and a notice
  wrapped in markup, with a newline and a tab in it, both reads as non-commercial and comes back
  flattened to the exact expected string. Eight cases on fixed text, through the shipped
  function, so it is the detector being checked and not a curator's wording. The cross cases are the point — the readings must not collapse into each
  other — and the bare `CC BY-NC-ND 4.0` case is the regression test for a verdict that was wrong
  in the permissive direction. `study_terms` must also **refuse** an HTTP 200 error object, another
  study's record, a record with no description and a null description, rather than judge them.
  On the live corpus the catalogue must hold at least 500 rows, every row a study record, **no two
  rows with the same id**, and every study this page documents by name; the sample counts must
  agree between the catalogue and each study's own record; and **no key over the union of every
  study object served may name a licence** — which is why the description is the only source there
  is. The census itself is 556 judgements by `study_terms`, each over its catalogue row.
- `importDate` parses **end to end** as a timestamp for all five pinned studies — not sliced to ten
  characters first, which accepts any rubbish after the date — `/api/info` carries `portalVersion`,
  `dbVersion` and `geneTableVersion` and none of them is null or blank, and for each study the
  gene-panel rows are **one per sample the study holds**, each naming a distinct sample, with
  `largest per-gene profiled count ≤ profiled ≤ rows`. The row count equalling `allSampleCount`
  held for all five studies on 2026-12-27 and is asserted, because a list short by one unprofiled
  row is otherwise invisible; how many of those rows are *profiled* is an importer's business and
  is bounded, not fixed.
- Every TP53 copy-number row in `crc_msk_2026` carries TP53's id, the study and the profile asked
  for, and names a distinct sample; counting `DEEP_DEL` — `-2` **or** `-1.5` — equals the portal's
  own `/cna-genes/fetch` deep-deletion count, and that row's `hugoGeneSymbol` agrees with its
  Entrez id. **That `-2` alone gives fewer is printed, not asserted**: it holds only while some
  sample carries `-1.5`, and an importer recoding those as `-2` leaves the total right and this
  page still correct. The summary's deep-deletion row is required to be **at most one**, not
  exactly one: `/cna-genes/fetch` lists altered genes, so a study where TP53 carries no deep
  deletion legitimately has no row — and in that case the matrix must hold none either, which is
  the comparison that still runs. An earlier revision demanded exactly one row and would have
  refused that valid state.

**Six assertions have been deleted rather than loosened**, each because it required something
that may legitimately change and would have reported a correct page as broken on the day it did:
that at least one off-panel CNA zero exists, that `gbm_tcga_pub` carries more than one discrete
CNA profile, that counting `-2` alone undercounts, that `/cna-genes/fetch` carries a
deep-deletion row for TP53 in `crc_msk_2026`, that the per-gene mutation fetch returns at least
one row, and that every sample `msk_impact_2017_cna` measured for CXCR4 carries a copy-number row.
All six values are still printed as dated observations. Loosening a bound that should not be there
at all is what produces a second and a third round of this.

**The last of those six was in this revision, briefly, and taking it out is the lesson.** It read
well — every measured sample must carry a row — and it refused three substitutions on its own. But
`/molecular-data/fetch` is sparse in `crc_msk_2026`, which *this very block* reads in check 9, so
the assertion was contradicted by another profile on the same page. An assertion a sibling case
falsifies is pinning an example, not stating a fact, however useful it is at refusing things. What
it was catching is recorded below instead, as a gap, with the output a reader would see.

**One bound here is a declared floor rather than a measurement.** The catalogue must hold at least
500 studies for the terms census to be reported as a census. 500 is below both observed values —
552 on 2026-11-15 and 556 on 2026-12-27 — and is a round number chosen under them, not a
measurement of anything. The check that is *not* a guess sits beside it: every study this page
documents by name must be in the catalogue, which is a claim about this page rather than about the
portal's size. If the floor ever fires, read the catalogue before changing the number.

**Check 1's gene-table assertions were kept, and that is a judgement rather than a rule.** Both
halves of it — that `/genes/fetch` returns only `TP53` for those three symbols, and that the alias
route returns `(139285, 'AMER1')` — depend on cBioPortal's gene table, which moves with HGNC and
is stamped in `geneTableVersion`. They were kept, and tightened from symbols to pairs, because
silent dropping on rename is the claim the *Genes* section is built on: if it stopped being true,
this page would be wrong and would need rewriting, which is what an invariant failure is supposed
to mean. The five deleted above are not like that — none of them would make a single sentence of
this page false. **Read the two halves differently when one fails**: "exactly one of these three
symbols resolves directly" is gene-table-version drift, so check `geneTableVersion` first and
expect to be rewriting the *Genes* section; "the alias route pairs `FAM123B` with `139285`" is
HGNC history and should not move at all.

**Nothing here asserts that the datahub stays gone**, and nothing asserts that
`/gene-panel-data/fetch` keeps ignoring `entrezGeneIds`. A documented outage is not an invariant,
and neither is a documented bug: a check demanding a `404`, or demanding that a parameter stay
broken, starts failing on the good news. Both are recorded as dated observations instead. What
check 3 does assert is the half that must hold either way — that reading `genePanelId` per sample
and intersecting with the panel's gene list reproduces the portal's own `numberOfProfiledCases`.
That stays true whether or not the endpoint ever learns to filter. If the `cBioPortal` organisation
becomes public again, or that parameter starts working, these checks keep passing and it is the
prose that needs revisiting.

Nothing here reaches the Hugging Face deposit either, so nothing asserts that it stays public, that
its manifest keeps its shape, or that its licence stays `agpl-3.0` — the last of which is the
change this page would most like to see. All three are dated observations in *Pinning*.

Observed values, read 2026-12-27 — a mismatch here is drift to investigate, not a bug. The study
ids on the two census lines, the counts, the import date and the portal version all move when
curators or the portal move:

```
serving              : v7.2.8, genes hgnc_v7_2025.10.7
symbol lookup        : 3 asked, 1 returned as (7157, TP53); resolve_genes recovered 2 by alias, FAM123B -> (139285, AMER1)
bad sample list      : same endpoint and gene -- 4954 rows with 'msk_impact_2017_all', 200 [] with 'msk_impact_all', 404 naming it on direct lookup
panel denominators   : of 10945 samples, CXCR4 38/8136 profiled and TP53 4538/10945; panels ['IMPACT341', 'IMPACT410']
CNA off-panel rows   : 10945 CXCR4 rows, 8136 of 8136 measured samples carrying one; 2809 for samples their panel never covered, every one 0; 1 /cna-genes rows cross-checked
luad_tcga KRAS       : 75/230 profiled = 32.6%; ÷ 586 would say 12.8%; luad_tcga_pub 75/230 of 230
gbm_tcga_pub         : 2 DISCRETE CNA profiles ['gbm_tcga_pub_cna_consensus', 'gbm_tcga_pub_cna_rae']; pick_profile takes 1, refuses 0, 2 and a repeat, and narrows two z-score references by name
licence signal       : 27 fields on a study object and none names a licence; 9 of 556 descriptions say non-commercial, 10 carry a known use restriction with no licence word
                       non-commercial: asclc_msk_2024 hcc_msk_2024 msk_chord_2024 msk_ctdna_vte_2024 msk_impact_50k_2026 msk_met_2021 pancreas_msk_2024 panet_msk_2018 prostate_msk_2024
                       restricted:     all_phase2_target_2018_pub aml_target_2018_pub angs_painter_2020 angs_painter_2025 brca_mbcproject_2022 brca_mbcproject_wagle_2017 mpcproject_broad_2021 nbl_target_2018_pub rt_target_2018_pub wt_target_2018_pub
pin fields           : importDate on all 5 studies, PanCan Atlas 2026-12-07; /info v7.2.8 3.1.0 hgnc_v7_2025.10.7
crc_msk_2026 TP53    : deep deletion 33 with -1.5 = portal; -2 alone says 26
all 9 checks passed, 9 expected
```

Cold runs on 2026-12-27 from an empty directory holding only `cbio.py` and the block, all exit
statuses read from `$?` directly and never through a pipe. **Five interpreter modes, all exit
`0`**: plain `python3`, `-O`, `PYTHONOPTIMIZE=1`, `-I`, and `-I -O`. Timings across runs of this
revision ranged from 59 s to 170 s, so the API's own latency varies by nearly a factor of three
and one to three minutes is the budget. The optimisation modes matter because every guard is an
explicit `raise AssertionError` and never a bare `assert`, so `-O` cannot delete one and leave the
run green. Isolated mode matters because it drops the script's own directory from `sys.path`,
which would break `import cbio` — it does **not** block an explicit insert, so the one
`sys.path.insert` at the top of the block is all it takes, verified against a plain import in the
same directory, which does exit `1` under `-I`.

**Three live cross-checks of things no earlier audit of this page could reach**, all 2026-12-27,
because each needs a working network and the earlier runs failed in DNS before the first guard.
**The `/cna-genes/fetch` summary for `msk_impact_2017` does carry CXCR4** — one row,
`alteration -2`, `numberOfAlteredCasesOnPanel 54` over `numberOfProfiledCases 8136` — so check 4's
cross-check genuinely executes rather than skipping over an absent gene, which until now was
unknown either way. `/molecular-data/fetch` returned 10,945 CXCR4 rows covering every one of the
8,136 measured samples, with no sample missing a row; that is the dated observation check 4 now
prints rather than asserts. And all 556 public studies carry a non-null string `description`,
which is what makes `study_terms`' new refusal of a record without one cost nothing.

**34 substituted responses.** The block was run once against the live API with every response
recorded, the recording replayed unmodified to a **byte-identical** transcript and exit `0`, and
then replayed 34 times with exactly one response changed. The control is what makes each run a
one-variable experiment; it is also the limit of this evidence, since only the control touched the
network. 27 exit `1` at the guard that names what it checks; 5 are valid data changes that
**must** exit 0 and are listed after; 2 exit 0 and should not, and are the stated gap at the end.

| response substituted | what refuses it |
|---|---|
| the right symbol returned against KRAS's Entrez id `3845` | the `(id, symbol)` pair assertion |
| the study `404` body replaced with `{"message":"wrong endpoint"}` | the server's half of the message has to name the study |
| the sample-list `404` body replaced with `{"message":"not found"}` | the same, on direct lookup |
| the endpoint answering `200 []` for the **valid** sample list too | the control fetch, which has to return rows |
| CXCR4's Entrez ids in the mutation rows replaced with TP53's, sample ids kept | every row's `entrezGeneId` |
| one copy-number row relabelled TP53 and `other_cna` | every row's gene, study and profile |
| the CNA profile's panel rows put every sample on IMPACT410 | the recomputation against `numberOfProfiledCases` |
| the copy-number response truncated to one off-panel zero | the on-panel numerator against `/cna-genes/fetch` |
| PanCancer's `168/566` swapped into the Firehose slot | the recomputation from `luad_tcga`'s own gene-panel data |
| `231/230`, which would print `100.4%` | `altered ≤ profiled` |
| KRAS's numerator replaced with `-9` | `0 ≤ altered` |
| KRAS's numerator replaced with `80` — inside every bound, and wrong | the numerator recomputed from `luad_tcga`'s own mutation rows |
| `gbm_tcga_pub_cna_consensus` returned twice with RAE removed | the distinct-id assertion, over all profiles |
| the mutation profile returned twice, CNA profiles untouched | the same — which the old CNA-only version missed |
| the CNA profiles relabelled as another study's | every profile's `studyId` |
| HTTP 200 with `[]` from `/studies`, which printed `0 of 0` | `rows()`' empty-population floor |
| HTTP 200 with `{}` from `/studies` | `rows()`' type check |
| the catalogue holding **only** `msk_impact_2017` | the declared floor of 500 (and the named-studies check) |
| the catalogue at full length, filled with **copies** of one study | distinct study ids in the catalogue |
| HTTP 200 carrying `{"error": …, "description": …}` from `/studies/{id}` | `obj()`'s required fields |
| `/info` with all three version values `null` | `obj()`'s null-or-blank check |
| PanCancer's 566 panel rows truncated to one | one gene-panel row per sample the study holds |
| `luad_tcga`'s panel list short by one **unprofiled** row | the same — count-preserving against the old bound |
| two copies of a row labelled `luad_tcga_cna` | the per-row profile label (and the distinct-sample assertion) |
| `2026-12-07garbage` as an import date | parsing the stamp end to end instead of slicing it |
| one panel row duplicated, label left correct | the distinct-sample assertion |
| one panel row relabelled, no duplication | the per-row profile label |
| copy-number rows relabelled as KRAS in another CNA profile, values kept | every row's gene, study and profile |

**Five substitutions are valid data changes and exit `0`, which is the point of each.** Two of
them made an earlier revision of this block fail, and one made it crash.

| valid change | what the block now prints |
|---|---|
| CXCR4 dropped from `/cna-genes/fetch`, matrix whole | `0 /cna-genes rows cross-checked` — the comparison could not run, and the line says so |
| CXCR4 on no panel at all, consistently across panels, matrix and portal counts | `CXCR4 0/0 profiled` — an earlier revision raised at the mutation list's non-empty floor |
| `luad_tcga` with no sample profiled for anything | `0/0 profiled = no frequency` — an earlier revision divided by zero |
| TP53's deep deletions gone from the `crc_msk_2026` matrix **and** from the summary | `deep deletion 0 with -1.5 and the portal lists no deep-deletion row` — an earlier revision required exactly one summary row |
| one description replaced with the bare `Data are available under CC BY-NC-ND 4.0.` | the census counts **10** non-commercial and names the study — the verdict this revision fixed |

**26 single-edit mutations, 18 of the code and 8 deleting a guard.** All 18 code mutations exit
`1`; the eight guard deletions each re-ran the substitution that guard exists to refuse.

| mutation | the assertion that caught it |
|---|---|
| **`pick_profile`'s `len(hits) != 1` weakened to `== 0`** | `pick_profile on two candidates: accepted` |
| `pick_profile`'s `contains` filter dropped | the two-z-score narrowing refuses instead of returning |
| **`NC_RE` gated on the `NOTICE_RE` window again** | `verdict on 'Data are available under CC BY-NC-ND 4.0.': got False, expected True` |
| `study_terms`' record validation removed | `judged another study's record instead of refusing it` |
| the markup strip removed from `study_terms`' flattening | `markup and whitespace flattened out of the description: got '<p>This data…'` |
| `restrictions` returned empty unconditionally | `restrictions on 'TARGET data can be used…': got []` |
| `restrictions` returned in full unconditionally | `restrictions on 'The data are available under the ODC Open Da…'` |
| `NC_RE` widened to match any licence word | `verdict on 'The data are available under the ODC Open Da…': got True, expected False` |
| `frequency` returning `0.0` instead of `None` | `got (0, 0, 0.0), expected (0, 0, None)` |
| the panel-membership test dropped from `profiled_samples` | `gene 7852 profiled recomputation: got 10945, expected 8136` |
| `DEEP_DEL` reduced to `(-2,)` | `crc_msk_2026 TP53 deep deletions: got 26, expected 33` |
| `resolve_genes` taking the first of several aliases | `resolve_genes on an alias matching two genes: accepted` |
| check 3's bound re-tightened to `profiled < allSampleCount` | `(7157, 4538, 10945, 10945)` |
| check 5's bound re-tightened to `profiled < allSampleCount` | `('luad_tcga_pub', 75, 230, 230)` |
| check 8's row count re-tightened to `rows < allSampleCount` | `('luad_tcga_pan_can_atlas_2018', 566, 566)` |
| one `done` turned back into a `print` | `8 checks reported, 9 expected` |
| the no-licence-field scan pointed at `description` | `keys naming a licence…: got ['description'], expected []` |
| check 1 asked for a pair with the wrong Entrez id | `deliberately wrong id: got [(7157, 'TP53')], expected [(3845, 'TP53')]` |

The first and the third are the two findings this revision exists for. The previous revision
passed both: the selection rule under test was a local `pick()` whose docstring said it was
"`pick_profile`'s rule on its own", and the non-commercial reading was a second copy of the
patterns rather than the shipped function.

**Guard attribution.** Five of the eight new guards are the only thing refusing their
substitution: deleting `obj()`'s null check, the all-profiles distinct-id check,
one-row-per-sample, check 5's numerator recomputation or the `404` body-name check lets that
guard's substitution through and the run exits `0`. Three have a second guard behind them —
deleting the catalogue floor still trips the named-studies check and the reverse, and deleting the
catalogue distinctness check still trips the named-studies check. One note on the numerator:
deleting its recomputation does **not** let `-9` through, because `0 ≤ altered` catches a negative
count. That is why it was attacked a second time with a plausible `80`, which only the
recomputation sees — a guard measured against a value that could not be told from a correct one.
No refusal here is unattributed.

**Two substitutions exit `0` and should not. This is the gap, with the line a reader sees.**
Both remove rows from check 4's copy-number matrix, and both were refused by the dense-matrix
assertion this revision deleted — for the reason given above, that an assertion `crc_msk_2026`
contradicts is pinning an example. They get through for **different** reasons, which is worth
saying rather than lumping: the first also silences the `/cna-genes` summary, so no numerator
comparison runs at all; the second leaves the summary alone and drops only the neutral (`0`) rows,
which the numerator comparison does not read — it counts on-panel samples at `-2`, and those rows
are still there. What remains in both is the printed line, against the control's:

```
control        : 10945 CXCR4 rows, 8136 of 8136 measured samples carrying one; 2809 for samples their panel never covered, every one 0; 1 /cna-genes rows cross-checked
summary silent,
matrix truncated:     1 CXCR4 rows,    0 of 8136 measured samples carrying one;    1 for samples their panel never covered, every one 0; 0 /cna-genes rows cross-checked
neutral rows
dropped        :    54 CXCR4 rows,   54 of 8136 measured samples carrying one;    0 for samples their panel never covered, every one 0; 1 /cna-genes rows cross-checked
```

So the damage is on the page's own output in both cases — `0 of 8136` and `54 of 8136` against
`8136 of 8136` — and a reader comparing the line to the one above sees it immediately. An exit-code
gate does not. That is the trade, taken deliberately: a printed dated observation over an
assertion whose false-refusal case is another profile in this same file. The third attack of that
family, the matrix truncated while the summary still lists CXCR4, **is** still refused, by the
on-panel numerator against `/cna-genes/fetch` (`got 0, expected 54`).

**What is not measured, stated rather than hidden.** The substitution work is a replay of one
recorded session, so it holds the API fixed and measures the guards; it is not evidence about the
live API on any other day. Only the control run and the three cross-checks above touched the
network. Three further gaps: a guard on a response the block never fetches cannot exist, so
nothing here tests the Hugging Face deposit, the datahub hosts or the documentation site; the
catalogue floor of 500 is a declared number and not a measurement, as set out above; and the
`refused()` helper's own "the message does not name what it refused" branch is exercised by no
substitution, because every shipped refusal names its subject.

If the licence count on line 8 changes, read the descriptions before changing anything: a tenth
non-commercial study is a new study to avoid, and eight is a study whose terms were relaxed. Either
way the detector is reporting correctly and `study_terms` should not be loosened. The restriction
count on the same line is different in one respect — its phrases were copied out of the studies
that carry them, so a **drop** is informative while a **rise** can only happen if a curator reuses
one of those exact wordings. It will not find a new way of saying the same thing.

## Citing it

Cite the portal — Cerami et al., *Cancer Discovery* 2012 (PMID 22588877); Gao et al., *Science
Signaling* 2013 (PMID 23550210); de Bruijn et al., *Cancer Research* 2023 (PMID 37668528) — **and**
the study's own paper, which `/api/studies/{id}` gives as `citation` and `pmid` (`msk_impact_2017`:
Zehir et al., *Nat Med* 2017, PMID 28481359; TCGA PanCancer Atlas: PMID 29625048 and the companion
papers its `pmid` field lists). Beside each number: the study id, its `importDate`, the
`portalVersion`, `dbVersion` and `geneTableVersion` that served it, the molecular profile id, and
the denominator rule. There is no datahub commit to cite any more. Those four are what this page
records and what it checks, not the whole of what the API exposes: `/api/info` also served
`gitCommitId`, `goRewriteVersion` and `genesetVersion` on 2026-12-27, and `gitCommitId` pins the
running build more tightly than `portalVersion` does. A stronger pin again is the Hugging Face
snapshot's commit id with its `publication.json` per-file `sha256` (*Pinning*) — but that fixes
the November dump's bytes, not the API result you would print beside it, and this page has
established no mapping between the two. It is provenance, not permission: the deposit's declared
licence is a separate question. ODbL asks for
attribution on any public use and share-alike on a public derived database; CC BY-NC-ND studies
forbid commercial use and redistribution of adapted data; and the ten studies in *Terms* that
restrict use without naming a licence need their own sentence in your methods, because no licence
name conveys them.
