---
name: disprot
description: Look up manually curated intrinsic protein disorder in DisProt (CC BY 4.0) — per-region start and stop, the IDPO or GO term, the ECO evidence code that says what kind of evidence it is, and the cited source, for a UniProt or DP accession. Covers the obsolete and ambiguous flags that silently change disorder content, the search filters the API ignores, release pinning, and the bulk download.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.0
tags: [public-data, protein-disorder, structural-biology, curated-annotation]
covers: [disprot, intrinsically disordered protein, intrinsic disorder, disordered region, idp, idr, disorder content, protein disorder, unstructured protein, random coil, molten globule, disorder to order transition, coupled folding and binding, molecular recognition feature, linear motif, entropic chain, protein binding region, idpo, eco, evidence code, caid, p53, tp53, human, yeast, nmr, x-ray crystallography, circular dichroism, cryo-em, uniprot]
papers: [PMID:41249866, PMID:42921658, PMID:38507044, PMID:37904585, PMID:34850135, PMID:37621223]
access: [open]
platform: biocomputingup
datasets: ["https://disprot.org/api/DP00086?release=2026_06", "https://disprot.org/api/P27695?release=2026_06", "https://disprot.org/api/search?release=2026_06&acc=P04637&show_obsolete=true&format=tsv&page_size=1", "https://disprot.org/api/v2/download?format=tsv&release=2026_06"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-22
  against: DisProt release 2026_06 (3337 entries, 13986 current region rows) / legacy API and v2 download read over plain HTTPS, no key / Python 3.14.6 standard library only, curl 8.7.1 / macOS 27.2.1
  executed: 6
  unverified: 0
---

# DisProt — curated protein disorder, with the evidence code attached

[DisProt](https://disprot.org/) is the manually curated reference database of **intrinsically
disordered proteins and regions**. Every annotation ties a sequence region to a disorder or
function term, to a **named evidence code** from the Evidence and Conclusion Ontology, and to
the source the curator read, under a published manual-curation protocol.

The evidence code is the point, and it is not a synonym for "an experiment was done". It says
what *kind* of evidence stands behind the region — a named experiment, an author's statement, a
structural model, or a curator's inference. A region reported without its code claims more than
DisProt holds.

It answers one question precisely: *what has been recorded about this region, on what evidence,
and what does the disorder do?* That makes it both a lookup and a benchmark set — it is the
reference set behind the CAID disorder-prediction assessments.

**It is small, and that is the point.** Release 2026_06 holds **3,337 entries** and **13,986
current region rows**. Those numbers are the whole release, not a page of it. An accession with
no DisProt record is **not curated**; that is not evidence the protein is ordered. A skill that
reports "no disorder found" for an uncurated protein has given a wrong answer. Say *not curated*
and route the reader to a proteome-scale predictor instead.

**Access is open.** No API key, no registration, no account, no data-use agreement — every call
below ran over plain HTTPS with no credentials. Nothing here needs more than the Python standard
library.

## Terms of use

DisProt's content is licensed **CC BY 4.0**. Read 2026-12-22, and this is where it is readable:
`https://disprot.org/`, `https://disprot.org/about` and `https://disprot.org/help` all return
the same 10,495-byte application shell, so the statement is not in the HTML of any of them. It
is in the Angular bundle the shell loads, which carries a `rel="license"` link to
`creativecommons.org/licenses/by/4.0/`, the sentence "This work is licensed under a Creative
Commons Attribution 4.0 International License", a footer reading "BioComputing UP, 2021 -
University of Padua, Italy", and a schema.org `DataCatalog` object for `https://disprot.org/#DataCatalog`
whose `license` is `https://creativecommons.org/licenses/by/4.0/` and whose `sourceOrganization`
is `https://biocomputingup.it/#Organization`. Attribute DisProt and cite the current database
paper when you publish anything derived from it.

The four payload shapes this page reads — the record JSON, the search JSON, the search TSV
header and the bulk TSV header — carry no licence field. Do not expect to read terms out of a
record; the site is the source.

**A record re-serves other projects' material, and each carries its own terms.** None of these
is covered by DisProt's grant, and all four are CC BY 4.0 or weaker:

| what a record carries | whose it is | terms, and where read |
|---|---|---|
| `sequence`, `length`, `name`, `organism`, `ncbi_taxon_id`, `uniref*` | UniProt | "Distributed under the Creative Commons Attribution (CC BY 4.0) License", in the record's own `CC` lines at `https://rest.uniprot.org/uniprotkb/P04637.txt`, pointing at `https://www.uniprot.org/terms` |
| `GO:` terms and names | Gene Ontology Consortium | "Gene Ontology Consortium data and data products are licensed under the Creative Commons Attribution 4.0 Unported License", at `https://geneontology.org/docs/go-citation-policy/`, which also asks that the release be cited |
| `IDPO:` and `ECO:` terms and names | IDPO is BioComputing UP's own ontology | CC BY 4.0, from the `LICENSE` file and README at `https://github.com/BioComputingUP/idpo` |
| `reference_id` with `reference_source: pmid` | the publisher or authors | a PMID identifies a reference; it grants nothing over the text. NLM states "NLM does not claim the copyright on the abstracts in PubMed; however, journal publishers or authors may", at `https://www.ncbi.nlm.nih.gov/home/about/policies/`. Article full text is governed separately and that page does not speak to it |

The frontmatter `license:` above is the licence of *this page*. It agrees with DisProt's by
coincidence, not by inheritance.

## What a record is

A DisProt entry is one protein plus a list of **regions**. Each region carries:

| field | what it is |
|---|---|
| `region_id` | the stable identifier of this annotation — `DP00086r090`. Carry it; it is how a claim is cited and re-found |
| `start`, `end` | 1-based inclusive residue coordinates. **Not guaranteed to fall inside `length`** — see below |
| `term_id`, `term_name`, `term_ontology` | what the region *is* or *does* — `IDPO:` for structural state and transition, `GO:` for function |
| `disprot_namespace` | DisProt's **curation facet** — which kind of claim the curator was making |
| `term_namespace` | the namespace of the **ontology term used**, which is not the same thing |
| `ec_id`, `ec_name`, `ec_ontology` | the **evidence code** — what kind of evidence this is, as an `ECO:` term |
| `ec_go` | a coarse evidence class — `EXP`, `IDA`, `IPI`, `IMP`, `IEP`, `IC`. Absent on some regions (316 of 3,811 in a 600-entry sample) |
| `statement` | the curator's quoted support, as a list of `{text, type}` — this is where the experimental context actually lives |
| `reference_id`, `reference_source` | the cited source. `reference_source` is **not always `pmid`**: `doi` and `mobidb` also occur |
| `conditions`, `interaction_partner`, `construct_alterations`, `sample` | the experimental context, when recorded. Usually `null` |
| `curator_name`, `curator_orcid`, `date`, `version` | who asserted it and when |
| `cross_refs` | supporting entries elsewhere, typically PDB |
| `obsolete` | **present only on withdrawn regions**, carrying `{text, type}` — the reason and whether a curator or an automatic rule withdrew it. A current region has no such key |
| `confidence` | present on ambiguous regions, as `[{tag}]` with `AMBLIT` or `AMBSEQ` |

Regions are grouped into **namespaces**, and they answer different questions. A region in
`Structural transition` carrying `IDPO:0000011` *disorder to order* is a claim that the region's
structural state changed — which is **not** by itself a claim that it folds on binding. See
*Scope a transition* below.

**Group by `disprot_namespace`, not `term_namespace`.** The two diverge whenever a curator used
a GO term, because GO brings its own namespaces with it. Measured on TP53 (`DP00086`, release
2026_06): 36 regions sit in `disprot_namespace: Disorder function`, and 31 of them report
`term_namespace: Molecular function` because they carry GO terms; only 5 report `Disorder
function`. On that one protein the facet therefore splits across two namespaces, not three.
Release-wide it splits across more: over a 600-entry sample (3,811 current regions), the 1,631
regions in `Disorder function` reported `Molecular function` (1,264), `Disorder function` (242),
`Biological process` (117) and `Cellular component` (8) — three GO namespaces plus IDPO's own.
`Structural state` and `Structural transition` regions never diverged in that sample.

By `Term namespace`, the 13,986 current region rows of release 2026_06 fall out as `Structural
state` (7,721), `Molecular function` (3,507), `Disorder function` (1,116), `Structural
transition` (1,007), `Biological process` (572), `Cellular component` (63) — that is the column
the bulk download exposes, and it is the GO-flavoured view, not the curation facet.

The entry also carries a `disprot_consensus` object, which merges overlapping regions into
non-overlapping spans per namespace, plus a `full` roll-up. Span `type` is a single letter —
`D` disorder, `T` transition, `F` a folded or ordered call, and `S` on a few legacy entries.
**The consensus clips to the sequence; the raw regions do not.** On `DP00051` with the obsolete
flag on, region `DP00051r004` runs 412–435 against a 423-residue sequence, and the consensus
reports 410–423. Use the consensus for a coverage picture and the raw `regions` list for
evidence; *`disorder_content` is annotation coverage* below says which of the two that figure is
computed from.

## The evidence code is the claim

**Not every annotation rests on an experiment.** The codes say so in their own names. Take the
13,986 current region rows of release 2026_06 and keep the rows whose `ECO Term name` contains
`inference`, `author statement` or `prediction` — one predicate, used in the bulk block and in
`## Try it` as well as here, so the number is reproducible rather than asserted. That keeps
**241 rows across 12 codes**:

| `ec_id` | rows | `ec_name` | rests on |
|---|---|---|---|
| `ECO:0006218` | 91 | combinatorial experimental and author inference evidence contained in single publication used in manual assertion | an experiment **and** an inference |
| `ECO:0000302` | 34 | author statement used in manual assertion | no experiment |
| `ECO:0007014` | 29 | combinatorial experimental and curator inference evidence used in manual assertion | an experiment **and** an inference |
| `ECO:0007759` | 21 | curator inference from database used in manual assertion | no experiment |
| `ECO:0008035` | 18 | author inference based on intrinsic disorder prediction used in manual assertion | a prediction |
| `ECO:0000305` | 16 | curator inference used in manual assertion | no experiment |
| `ECO:0007013` | 15 | combinatorial experimental and author inference evidence used in manual assertion | an experiment **and** an inference |
| `ECO:0006216` | 9 | author inference used in manual assertion | no experiment |
| `ECO:0008033` | 3 | intrinsic disorder prediction evidence used in manual assertion | a prediction |
| `ECO:0008037` | 2 | curator inference based on intrinsic disorder prediction used in manual assertion | a prediction |
| `ECO:0008031` | 2 | author inference based on intrinsic disorder prediction | a prediction |
| `ECO:0008032` | 1 | curator inference based on intrinsic disorder prediction | a prediction |

135 of the 241 are the three *combinatorial experimental and … inference* codes, where an
experiment was done and a conclusion was drawn past it. The remaining **106 rest on no
experiment at all** — an author's statement, a curator's inference, or a disorder prediction.
241 of 13,986 is 1.7%, so the experimental majority is real: it is a majority, not a guarantee,
and the exceptions concentrate rather than scatter.

**SHANK3 (`DP02376` / `Q4ACU6`) is the worked case.** It has five regions. One is `ECO:0006220`,
an X-ray structural model with missing residue coordinates. The other four, including
1427–1653, are `ECO:0000302`, *author statement used in manual assertion*, and their `statement`
field quotes the authors' prose rather than an assay. Four of five regions on that record rest
on what a paper asserted.

The evidence can also be another database rather than a paper. Twenty current rows carry
`reference_source: mobidb` with a `reference_id` like `https://mobidb.org/P02259` and the code
`ECO:0007759`, *curator inference from database* — an annotation derived from MobiDB rather
than read out of a publication. Three more carry `reference_source: doi`.

So the rule for any printed region is: **the `ec_id` travels with the coordinates, always.**
"Residues 1427–1653 of SHANK3 are disordered" is a claim DisProt does not make. "Residues
1427–1653, `IDPO:0000002` disorder, on `ECO:0000302` author statement, pmid:33235361" is.

### Scope a transition

`IDPO:0000011` *disorder to order* records that a region's structural state changed. It does
not name what caused the change, and reading it as "folds on binding" is the common error.
`DP01101` (an isoform of mouse myelin basic protein) carries three such regions whose
`statement` describes helix formation in 30% TFE and in DPC micelles versus none in aqueous KCl
— a solvent effect, with no partner involved.

The fields that would name a partner are mostly empty. Over the first 100 of the 644 entries
that `idpo_id=IDPO:0000011` returns, **0 of 143** such regions carried a non-null
`interaction_partner` and 4 carried `conditions`. The cause is written only in the free-text
`statement` and in the cited paper. Read one of those before calling a transition
coupled folding and binding.

## Two accession spaces, and four distinct answers

`/api/<id>` accepts **both** a DisProt accession (`DP` plus five digits) and a UniProt
accession, and returns the same record either way — `P04637` and `DP00086` both resolve to
DP00086. Resolve first and carry both identifiers.

**The UniProt side matches the exact string DisProt recorded, with no isoform fallback in
either direction, and that is how a curated protein reads as uncurated.** `DP01101` is recorded
under `acc: P04370-5`, so `/api/P04370-5` returns it and `/api/P04370` — the canonical
accession for the same protein — is a **404 carrying the documented not-exist body**. The
reverse holds too: TP53 is recorded under the canonical `P04637`, so `/api/P04637-5` is also a
404. Seventy of the 3,337 entries in release 2026_06 are recorded in isoform form, and for 49 of
them the canonical base accession is not an entry at all. So a 404 means *DisProt holds no entry
under that string* — not *this protein is not curated*.

**`/api/search` does the fallback the lookup route does not**, and that is the fix:
`search?release=2026_06&acc=P04370` returns `size: 1` and the entry `DP01101`, against the
lookup's 404 for the same string. So resolve an accession through `search` and look the record
up by its `disprot_id`. Reporting *not curated* on a lookup 404 alone will be wrong for some
canonical accessions.

DisProt accessions are **case-sensitive**: `DP00003` resolves, `dp00003` is rejected. The
outcomes are distinct and collapsing any two of them is the single most common way to get a
wrong answer out of this API:

| situation | HTTP | body, read 2026-12-22 |
|---|---|---|
| curated protein | 200 | the record |
| well-formed accession, **no DisProt entry** | 404 | `{"text":"This identifier does not exist","status":"not-exist"}` |
| malformed identifier | 400 | `{"text":"‹‹dp00003›› is not valid DisProt or UniProt identifier, please check API documentation.","status":"not-valid-id"}` |
| release string DisProt does not serve | 400 | a bare JSON **string**: `"‹‹9999_99›› is not valid release identifier, please check under disprot.org/release_note ."` |

Only the second is an absence, and by the paragraph above it is an absence of that *string*
rather than of curation. A 400 means you sent something wrong, and **everything else — a 429, a
500, an HTML page served with status 200, a truncated body, a DNS failure, a redirect off the
host — is the instrument failing, which must never be reported as "not curated" or as "no
disordered regions".** The invalid-release case is the one that bites silently: the body is a
JSON string, so `payload["data"]` raises `TypeError` instead of telling you the release was bad.

The door below separates those outcomes. Absence is returned as a value (`None`); every failure
raises. Run it in a fresh directory — the three Python blocks that follow import from the file
it writes.

```bash
# The fetch door this page uses. Every later block imports it.
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > disprot_api.py <<'PYEOF'
"""Read DisProt without turning a failure into an absence. Standard library only."""
import json, urllib.error, urllib.parse, urllib.request

API = "https://disprot.org/api"
RELEASE = "2026_06"
HOST = "disprot.org"
NOT_CURATED_TEXT = "This identifier does not exist"


class DisProtError(RuntimeError):
    """The instrument failed. Never report this as 'no regions' or 'not curated'."""


class BadIdentifier(LookupError):
    """DisProt answered: the string you sent is not an accession."""


class BadRelease(LookupError):
    """DisProt answered: that release string is not one it serves."""


class NotCurated(LookupError):
    """DisProt answered: it holds no entry for this accession."""


def _body(resp, url, want_type):
    arrived = urllib.parse.urlsplit(resp.url).hostname
    if arrived != HOST:                       # the host we ARRIVED at, not the one we sent
        raise DisProtError(f"arrived at host {arrived!r}, not {HOST!r}: {url}")
    if resp.status != 200:                    # urlopen raises outside 2xx; 203 and 206 reach here
        raise DisProtError(f"HTTP {resp.status}, expected 200: {url}")
    ctype = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
    if ctype != want_type:
        raise DisProtError(f"Content-Type {ctype!r}, expected {want_type!r}: {url}")
    raw = resp.read()
    declared = resp.headers.get("Content-Length")
    if declared is not None and len(raw) != int(declared):
        raise DisProtError(f"short read, {len(raw)} of {declared} bytes: {url}")
    if not raw:
        raise DisProtError(f"200 with an empty body: {url}")
    return raw


def fetch_json(url, timeout=90):
    """A parsed JSON payload, or an exception. Absence is never a return value here."""
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            raw = _body(resp, url, "application/json")
    except urllib.error.HTTPError as e:
        err = e.read()
        try:
            payload = json.loads(err)
        except ValueError:
            payload = None
        obj = payload if isinstance(payload, dict) else {}
        if e.code == 404 and obj.get("status") == "not-exist" \
                and obj.get("text") == NOT_CURATED_TEXT:
            raise NotCurated(url) from None
        if e.code == 400 and obj.get("status") == "not-valid-id":
            raise BadIdentifier(obj.get("text", "")) from None
        if e.code == 400 and isinstance(payload, str) and "release" in payload:
            raise BadRelease(payload) from None
        raise DisProtError(f"HTTP {e.code}: {err[:200]!r}: {url}") from None
    except urllib.error.URLError as e:
        raise DisProtError(f"transport failure ({e.reason}): {url}") from None
    except TimeoutError as e:
        raise DisProtError(f"timed out after {timeout}s ({e}): {url}") from None
    try:
        return json.loads(raw)
    except ValueError as e:
        raise DisProtError(f"200 with a body that is not JSON ({e}): {url}") from None


def entry(acc, release=RELEASE, **flags):
    """One record, or None when DisProt holds no entry. Raises on any failure."""
    query = {"release": release}
    query.update({k: str(v).lower() for k, v in flags.items()})
    url = f"{API}/{urllib.parse.quote(acc, safe='')}?{urllib.parse.urlencode(query)}"
    try:
        rec = fetch_json(url)
    except NotCurated:
        return None
    if not isinstance(rec, dict) or "regions" not in rec or "disprot_id" not in rec:
        raise DisProtError(f"200 with a payload that is not a DisProt record: {url}")
    if acc not in (rec.get("disprot_id"), rec.get("acc")):   # assert the value, not the shape
        raise DisProtError(
            f"asked for {acc!r}, got {rec.get('disprot_id')!r}/{rec.get('acc')!r}: {url}")
    return rec


def search(release=RELEASE, **params):
    """The search envelope. size 0 with data [] is a real answer, not a failure."""
    query = {"release": release, "format": "json"}
    query.update({k: str(v).lower() if isinstance(v, bool) else v for k, v in params.items()})
    url = f"{API}/search?{urllib.parse.urlencode(query)}"
    env = fetch_json(url)
    if not isinstance(env, dict) or not isinstance(env.get("data"), list) \
            or not isinstance(env.get("size"), int):
        raise DisProtError(f"200 with a payload that is not a search envelope: {url}")
    return env


def release_exists(release):
    """True when DisProt serves this release, False when it refuses the string."""
    try:
        search(release=release, page_size=1)
        return True
    except BadRelease:
        return False


def is_obsolete(region):
    """Withdrawn regions carry an 'obsolete' object; current ones have no such key."""
    return "obsolete" in region


def source(region):
    """'pmid:33235361', 'doi:10.1234/x', 'mobidb:https://...' — never a hard-coded PMID."""
    return f"{region.get('reference_source')}:{region.get('reference_id')}"
PYEOF
python3 -c "
import disprot_api as d
for acc in ['P04637', 'DP00003', 'P99999', 'P04370', 'P04370-5', 'dp00003']:
    try:
        rec = d.entry(acc)
        print(f'{acc:>10}  {\"curated\" if rec else \"not-curated\":<12} {rec[\"disprot_id\"] if rec else \"-\"}')
    except d.BadIdentifier as e:
        print(f'{acc:>10}  {\"bad-id\":<12} {e}'[:96])
    except d.DisProtError as e:
        print(f'{acc:>10}  {\"FAILED\":<12} {e}'[:96])
print('release 2026_06 served:', d.release_exists('2026_06'))
print('release 2019_06 served:', d.release_exists('2019_06'))
print('P04370 resolved through search:',
      [e['disprot_id'] for e in d.search(acc='P04370', page_size=1)['data']])
"
echo "working directory: $d"
```

Read the `P04370` line against the one below it. The lookup route reports `not-curated` for the
canonical accession and `DP01101` for `P04370-5`, and the last line shows `search` finding the
same entry from the canonical string the lookup refused. Absence from the lookup route is a fact
about the string, and the door reports it as a value so you can go and check — which is a
different thing from a failure, and a different thing again from *this protein has not been
curated*.

## Pin the release, on every request

`release=` is honoured on **both** routes, and omitting it tracks whatever is newest. Measured
on `P04637`, 2026-12-22:

| `release=` | regions returned | `disorder_content` |
|---|---|---|
| `2016_10` | 19 | 0.45802 |
| `2020_12` | 54 | 0.42494 |
| `2024_06` | 59 | 0.36896 |
| `2026_06` | 63 | 0.37659 |
| omitted | 63 | 0.37659 |

So a block that pins the release on `/api/search` and omits it on `/api/<acc>` compares two
snapshots the moment DisProt rebuilds, and reads as a broken API or as a pass by coincidence.
Pin it everywhere, or label every figure with the release it came from.

Two things the parameter does not do.

- **It does not restrict entry membership on the record route.** `/api/DP00080?release=2026_06`
  returns a 19-region record, while `search?release=2026_06&acc=P15337` returns `size: 0` —
  DisProt withdrew that entry and release 2026_06 does not contain it. The record route served
  it anyway. If release membership matters, confirm it through `search`, not through a 200 on
  the lookup.
- **It does not report its own value usefully.** The record's `released` field is the release
  the *entry* first appeared in, not the view you asked for: `P04637` reports `2016_10` at
  every release above, and `None` when you pin `2016_10`.

**The valid strings are enumerated and the list is shorter than it looks.** Probed one at a
time on 2026-12-22, `/api/search` accepted `2016_10`, `2018_11`, `2019_09`, `2020_06`,
`2020_12`, `2021_06`, `2021_08`, `2021_12`, `2022_03`, `2022_06`, `2022_12`, `2023_06`,
`2023_12`, `2024_06`, `2024_12`, `2025_06`, `2025_12`, `2026_06`, and `current`. It **rejected**
`2019_06`, `2019_07` and `2021_03` with 400 — three strings that appear in the site's own
release notes. The legacy OpenAPI document at `https://disprot.org/assets/disprot8-ws-openapi.json`
enumerates a `release` list that stops at `2022_03`, so it is not a usable source either. There
is no endpoint that lists releases, so probe rather than assume — which is what
`release_exists` is for.

**Establish the release before you interpret an empty result.** A release string DisProt does
not serve raises a distinguishable 400 on the JSON routes, but a *valid* release that does not
contain your accession returns `{"size": 0, "data": []}` with status 200 — a real answer. Code
that reaches for `["data"][0]` turns the second into an `IndexError` and reports a working API
as broken. On the download route an unserved release is different again: it returns **HTTP
500** with `{"message":"Download stream did not complete.","error":"Internal Server Error"}`,
not a 400.

**Entry counts do not only go up.** 2025_06 holds 3,201 entries, 2025_12 holds 3,199, 2026_06
holds 3,337; 2018_11 holds 1,391 and 2019_09 holds 1,390. Entries are withdrawn as well as
added, so a pinned older release is not a prefix of a newer one — diff them, do not assume.

**These are the legacy routes.** DisProt's own API documentation page heads a section "Legacy
API (still served)" and lists `search`, `<DisProt ID>`, `mapping/uniprot`, `mapping/epmc_xml`,
`mapping/epmc_json` and `regions` among them, saying they "keep working for existing scripts"
and pointing at v2 equivalents. Read 2026-12-22. The v2 forms are
`/api/v2/proteins/{disprotId}`, `/api/v2/proteins/search` and `/api/v2/download`, documented at
`https://disprot.org/api/v2/api-docs/json`; all three answer without credentials, and the bulk
block below already uses the v2 download. This page documents the legacy lookup and search
because they are what the site's own examples use and what existing code calls — but they are
labelled legacy by their maintainers, so treat a future removal as expected rather than
surprising, and note that v2 reports `acc` in isoform form (`P04637-1`) where the legacy route
reports `P04637`.

## The two flags that quietly change the answer

Both `/api/<acc>` and `/api/search` take `show_obsolete` and `show_ambiguous`, with identical
semantics, and together they change not just which regions come back but the reported
**`disorder_content`**. Measured on TP53 (`P04637` / `DP00086`) against release 2026_06, on both
endpoints:

| `show_ambiguous` | `show_obsolete` | regions | `disorder_content` |
|---|---|---|---|
| `false` | `false` | 63 | 0.3766 |
| `true` | `false` | 63 | 0.3766 |
| `false` | `true` | 85 | 0.5140 |
| `true` | `true` | 92 | 0.9822 |

Read the last row. Turning both flags on reports TP53 as **98% covered** — arithmetically
correct over the regions returned and biologically nonsense, because it is counting annotations
DisProt has *withdrawn*. Anyone who sets both flags thinking "more data is better" gets that
number with no warning attached.

Three facts explain the table:

- **`show_ambiguous` does nothing unless `show_obsolete` is also on.** On TP53 the ambiguous
  regions are a strict subset of the obsolete ones — all 7 of 7, none current. That is why the
  first two rows are identical, and why a reader who sets only `show_ambiguous` sees no change
  and concludes the flag is harmless.
- **The arithmetic is exact**, on five entries measured 2026-12-22 and re-run by `## Try it`:
  `regions(obsolete=on, ambiguous=on)` equals current + `number_obsolete_regions`, and
  `regions(obsolete=on, ambiguous=off)` equals current + obsolete − `number_ambiguous_regions`.

  | entry | current | obsolete | ambiguous | off/off | on/on | off/on | on/off |
  |---|---|---|---|---|---|---|---|
  | `DP00086` | 63 | 29 | 7 | 63 | 92 | 85 | 63 |
  | `DP00007` | 4 | 4 | 1 | 4 | 8 | 7 | 4 |
  | `DP00013` | 4 | 2 | 1 | 4 | 6 | 5 | 4 |
  | `DP00061` | 4 | 4 | 4 | 4 | 8 | 4 | 4 |
  | `DP00073` | 4 | 11 | 2 | 4 | 15 | 13 | 4 |

- **Omitting a flag equals sending it `false`,** on both endpoints. The default is the current
  curated view, which is the one you almost always want.

The practical rule: **leave both flags off** unless you are deliberately auditing curation
history, and never report `disorder_content` without saying which flag state produced it.

**When you do turn them on, the regions are marked per region in the JSON.** A withdrawn region
carries an `obsolete` object and a current one has no such key, so `"obsolete" in region` is the
filter — not a count, and not the parameter you sent. The object says why: on TP53 the reasons
include "wrong annotation", "Wrong boundaries", "The article is based on MD simulation only."
and "Region too short", the last with `type: automatic` rather than `reason_curator`. Ambiguity
is exposed the same way, as `confidence: [{"tag": "AMBLIT"}]` (the literature disagrees) or
`AMBSEQ` (the sequence assignment is uncertain). Both also appear as columns in the search TSV,
where `obsolete` is `true` or empty and `confidence` is the bare tag.

`regions_counter` means different things on the two endpoints, so do not use it as a count of
what you were given. On `/api/<acc>` it tracks the returned list (63, 85 or 92 as the flags
move). On `/api/search` it is an all-inclusive total — **93 for TP53 regardless of flags**,
against 63 regions actually returned. Count the list you have.

## `disorder_content` is annotation coverage, not a property of the protein

The field is computed from the response, under the flags you sent. Measured rule, and it held
on **240 of 240** checks — 80 entries drawn from release 2026_06, each at three flag states:

> `disorder_content` equals the number of distinct residues covered by the entry's regions whose
> `disprot_namespace` is `Structural state`, divided by `length`.

That is a coverage figure over what has been annotated, so it moves when curation moves and when
you change the flags, and it says nothing about residues nobody has looked at. Two consequences
worth knowing before you quote it:

- It is computed from the **raw regions**, not from the clipped consensus. `DP00051` with both
  flags on reports 0.19858 where the consensus recomputes to 0.17021, because region
  `DP00051r004` runs to residue 435 on a 423-residue sequence and the consensus clips it.
- It can therefore exceed what any consensus span shows, and on `DP01101` it is exactly `1.0`.

```python
# Recompute disorder_content from coordinates rather than taking the reported figure.
# Run in the directory the fetch-door block created.
import disprot_api as d

for acc in ["DP00086", "DP02376", "DP00051", "DP01101"]:
    for flags in ({}, {"show_obsolete": True, "show_ambiguous": True}):
        rec = d.entry(acc, **flags)
        if rec is None:
            print(f"{acc}: not curated")
            continue
        covered = set()
        for reg in rec["regions"]:
            if reg["disprot_namespace"] == "Structural state":
                covered |= set(range(reg["start"], reg["end"] + 1))
        length = rec["length"]
        recomputed = len(covered) / length if length else 0.0
        beyond = [r for r in covered if r > length]
        state = "both flags on" if flags else "current view "
        agree = "agree" if abs(recomputed - rec["disorder_content"]) < 1e-9 else "DIVERGE"
        note = f"  ({len(beyond)} residues past length {length})" if beyond else ""
        print(f"{acc}  {state}  reported {rec['disorder_content']:.5f}  "
              f"recomputed {recomputed:.5f}  {agree}{note}")
```

## Look up one protein's curated disorder

The useful answer is per region, with the evidence attached — not a single percentage. Group by
the curation facet so a *disorder to order* transition is not read as plain disorder, print the
evidence code beside every coordinate pair, and take the source prefix from the record instead
of assuming `PMID:`.

```python
# Curated regions of TP53, each with its evidence code and its cited source.
# Run in the directory the fetch-door block created.
import collections
import disprot_api as d

ACC = "P04637"
rec = d.entry(ACC)
if rec is None:
    raise SystemExit(f"{ACC} is not curated in DisProt release {d.RELEASE} — "
                     "that is not evidence the protein is ordered")

print(f"{rec['disprot_id']}  {rec['acc']}  {rec['name']}  "
      f"({rec['organism']}, {rec['length']} aa, release {d.RELEASE})")
print(f"regions {len(rec['regions'])}  ambiguous {rec['number_ambiguous_regions']}  "
      f"obsolete {rec['number_obsolete_regions']}  "
      f"annotation coverage {rec['disorder_content']:.4f} (current view)")

by_facet = collections.defaultdict(list)
for reg in rec["regions"]:
    by_facet[reg["disprot_namespace"]].append(reg)      # the curation facet, not the GO namespace

for facet in sorted(by_facet):
    print(f"\n{facet}  ({len(by_facet[facet])} regions)")
    for reg in sorted(by_facet[facet], key=lambda x: (x["start"], x["end"]))[:4]:
        mark = "  WITHDRAWN" if d.is_obsolete(reg) else ""
        print(f"  {reg['region_id']:<12} {reg['start']:>4}-{reg['end']:<5}"
              f" {reg['term_id']:<14} {str(reg['term_name'])[:28]:<28}"
              f" {reg['ec_id']:<13} {d.source(reg)}{mark}")
        print(f"               evidence: {str(reg['ec_name'])[:88]}")

print("\nconsensus (non-overlapping spans, clipped to the sequence):")
for span in rec["disprot_consensus"].get("full", []):
    print(f"  {span['start']:>4}-{span['end']:<5} {span['type']}")
```

Every printed line carries the `region_id`, the term, the evidence code and the source, because
each of those changes what the line means. Dropping the code leaves a sentence DisProt does not
support; dropping `region_id` leaves a claim nobody can re-find; hard-coding `PMID:` mislabels
the 23 current rows whose source is a DOI or MobiDB.

## Search, and the filters that are not filters

`/api/search` returns an envelope — `{"data": [...], "size": N}` — where `size` is the number of
*entries matched*, not regions, and not the number returned. Confirmed working filters against
release 2026_06, 2026-12-22:

| parameter | effect |
|---|---|
| `acc=P04637` | one entry |
| `ncbi_taxon_id=9606` | 1,339 human entries |
| `idpo_id=IDPO:0000011` | 644 entries holding a *disorder to order* region |
| `name=p53` | 4 entries by protein name |
| `free_text=p53` | 32 entries, searched broadly |
| `release=2026_06` | pins the release |

**Unrecognised parameters are silently ignored, and that is the trap.** `term_id` and `ec_id`
look like they should work — they are the field names inside a region — and they are not search
parameters. `term_id=IDPO:0000011` returns **3,337 entries**, the entire release, exactly as
`ec_id=ECO:0000302` and a deliberately invented `nonsense_param=zzz` do. Nothing in the response
says a filter was dropped. To select on a term use `idpo_id`; to select on an evidence code,
filter the regions **client-side**, because there is no server-side parameter for it.

Two assertions make that safe. A filtered query must return fewer entries than the unfiltered
one — a result of exactly 3,337 means the filter did nothing. And the entries that come back
must actually **contain** the thing you filtered on, because an ignored parameter returns
entries that have nothing to do with it. Check that second one against the obsolete-inclusive
view, for the reason in the next paragraph.

**`idpo_id` searches the whole curation history, not the current view, so `size` over-counts.**
This is the trap that will quietly spoil a benchmark set. On the first page of 25 entries
`idpo_id=IDPO:0000011` returns, only 15 carry a *current* region with that term; all 25 carry
one once `show_obsolete=true&show_ambiguous=true` is added, so for 10 of them the matching
region is withdrawn. Over the first 300 of the 644 hits, 238 (79%) carry it currently and 62 do
not, and the shortfall concentrates in the oldest entries. The flags move `size` as well: 644
without them, 651 with both on. So treat `size` as "entries that have ever carried the term",
filter the regions client-side with `"obsolete" not in region`, and count what you kept.

**Pagination is zero-based.** `page=0` is the first page — `page=1` is the second, and a reader
who starts at 1 silently drops the first `page_size` entries. Pair it with `page_size`, and page
until you have collected `size` entries.

```python
# A benchmark set of disorder-to-order regions, with the filter proved rather than assumed.
# Run in the directory the fetch-door block created.
import disprot_api as d

TERM = "IDPO:0000011"
total = d.search(page_size=1)["size"]
hits = d.search(idpo_id=TERM, page_size=1)["size"]
ignored = d.search(term_id=TERM, page_size=1)["size"]

print(f"release {d.RELEASE} total   {total}")
print(f"idpo_id= (real filter)   {hits}")
print(f"term_id= (ignored)       {ignored}")
assert total > 0, "the unfiltered release is empty — check the release, not the filter"
assert hits < total, "idpo_id did not narrow the result — check the parameter name"
assert ignored == total, "term_id is being honoured now; re-read the table above"

# One obsolete-inclusive page proves the hits really hold the term, in one request.
history = d.search(idpo_id=TERM, page=0, page_size=25, show_obsolete=True, show_ambiguous=True)
without = [e["disprot_id"] for e in history["data"]
           if not any(r["term_id"] == TERM for r in e["regions"])]
assert not without, f"{len(without)} returned entries never held {TERM} — the filter was ignored"

rows = [
    (e["disprot_id"], e["acc"], reg["region_id"], reg["start"], reg["end"],
     reg["term_id"], reg["ec_id"], d.source(reg))
    for e in history["data"] for reg in e["regions"]
    if reg["term_id"] == TERM and not d.is_obsolete(reg)   # the entry matched, not every region
]
current_entries = {dp for dp, *_ in rows}
print(f"\n{len(history['data'])} entries checked: all hold {TERM} somewhere, "
      f"{len(current_entries)} hold it on a region that is still current")
print(f"{len(rows)} current {TERM} regions kept for the benchmark set")
for dp, acc, rid, start, end, term, eco, src in rows[:8]:
    print(f"  {dp}  {acc:<10} {rid:<12} {start:>4}-{end:<5} {term}  {eco:<13} {src}")
```

`idpo_id` selects **entries that have ever contained** a matching region; filtering the regions
again is what turns a set of proteins into a set of regions, and `not d.is_obsolete(reg)` is
what keeps a withdrawn annotation out of a benchmark set. Assert on the obsolete-inclusive page
rather than the current one: a current-view entry that holds no matching region is the expected
case, not a broken filter, so asserting there would fail on working data.

## Get the files

For anything proteome-wide, take the release rather than paging the API. `/api/v2/download`
serves the whole release — 5,502,976 bytes as TSV and 66,572,283 as JSON, read 2026-12-22, so
take the TSV unless you need the nested fields the table flattens away. It answers with
`Transfer-Encoding: chunked` and no `Content-Length`, so a truncated transfer cannot be caught
by comparing byte counts: check curl's own exit status, require the exact header row, and hold
the row count to a floor.

```bash
# The 2026_06 release as a region-level table, with the transfer and the shape both checked.
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
curl -sS --fail --max-time 600 --retry 2 \
  "https://disprot.org/api/v2/download?format=tsv&release=2026_06" -o release.tsv \
  || { echo "transfer failed — this is not an empty release" >&2; exit 1; }
python3 - <<'PY' || exit 1
import collections, csv, sys

EXPECTED_HEADER = ["UniProt ACC", "DisProt ID", "Protein name", "Gene name", "Sequence length",
                   "Organism", "NCBI Taxon ID", "Protein Disorder Content", "Region ID",
                   "Start", "End", "Term namespace", "Term ID", "Term name", "ECO Term ID",
                   "ECO Term name", "PMID", "Region sequence",
                   "Alphafold Very Low confidence content", "Obsolete", "Dataset"]
ROW_FLOOR = 10000          # release 2026_06 served 13,986; a real release is never tiny

with open("release.tsv", newline="", encoding="utf-8") as fh:
    reader = csv.reader(fh, delimiter="\t")
    try:
        header = next(reader)
    except StopIteration:
        sys.exit("empty file — the transfer failed, the release is not empty")
    if header != EXPECTED_HEADER:
        sys.exit(f"unexpected header, {len(header)} columns: {header[:4]} ...")
    rows = [dict(zip(header, r)) for r in reader if r]

if len(rows) < ROW_FLOOR:
    sys.exit(f"only {len(rows)} rows, under the {ROW_FLOOR} floor — truncated, not empty")

obsolete = collections.Counter(r["Obsolete"] for r in rows)
current = [r for r in rows if r["Obsolete"] == "false"]     # the filter, applied, not just counted
print("rows delivered     ", len(rows))
print("Obsolete column    ", dict(obsolete))
print("current rows kept  ", len(current))
print("distinct entries   ", len({r["DisProt ID"] for r in current}))
print("Term namespace     ", dict(collections.Counter(r["Term namespace"] for r in current)))
print("reference prefixes ", dict(collections.Counter(
    r["PMID"].split(":")[0] if ":" in r["PMID"] else "<none>" for r in current)))
print("inference/statement/prediction rows", sum(
    1 for r in current
    if any(w in r["ECO Term name"].lower()
           for w in ("inference", "author statement", "prediction"))))
PY
echo "written to $d/release.tsv"
```

Four things about this file.

- **Its columns are not the search endpoint's columns.** The bulk TSV uses display names —
  `UniProt ACC`, `DisProt ID`, `Region ID`, `Term ID`, `ECO Term ID`, `PMID`, `Obsolete`,
  `Dataset`, and an `Alphafold Very Low confidence content` column the API does not return. Code
  written against `format=tsv` on `/api/search`, whose headers are lower-case field names
  (`acc`, `region_id`, `term`, `ec`, `reference`, `confidence`, `obsolete`), will not read it.
  Neither column set holds `disprot_namespace`, so the grouping advice above needs the JSON.
- **The `PMID` column is not a bare PMID.** It carries the source prefix, as
  `pmid:33235361`, `doi:10.1007/s11738-011-0749-1` or
  `mobidb:https://mobidb.org/P02259`. Split on the first colon before treating it as a PubMed
  identifier.
- **`show_obsolete` on this route keys off presence, not value, and it adds entries as well as
  regions.** Omit it and you get 13,986 rows, every one `Obsolete=false`. Pass
  `show_obsolete=false` — the value that *means* no — and you get 17,899, and `=true` gives the
  same 17,899. So the parameter that reads as a safety measure is the one that turns withdrawn
  annotations on. **Filter on the `Obsolete` column and ignore the parameter**, whichever way
  you sent it.
- **Pin the release.** `release=current` tracks whatever is newest and is not reproducible.

The two row counts reconcile exactly, and the arithmetic is not the obvious one:

```text
17,899  rows with show_obsolete present
 -3,665  Obsolete=true
=14,234  Obsolete=false  —  248 MORE than the 13,986 the default view returns
```

Those 248 rows are **not** obsolete regions. Every one of them is `Obsolete=false`, and they
belong to entries that release 2026_06 does not contain. The obsolete view carries 3,387
distinct DisProt IDs against the default view's 3,337; 49 of those 50 extra entries contribute
these 248 current-looking rows. `DP00080` / `P15337` is one of them, withdrawn, and
`search?release=2026_06&acc=P15337` returns `size: 0` while the obsolete view still ships its
19 rows.
Ninety-two of the 248 are the same `Region ID` twice, listed under two UniProt accessions
apiece (`DP04423r001` appears under both `Q89933` and `P0DXN6`), so `Region ID` is not a
primary key in this file. Sixty-one of the 156 distinct extra regions still carry un-migrated
identifiers — a bare `00076` where a current row has `IDPO:0000002` — and a `Term namespace` of
`Interaction partner`, which does not occur in the default view at all.

The default view's **3,337 distinct `DisProt ID`** is also the entry count DisProt's own
homepage reports for `2026_06`, and `search?release=2026_06` returns `size: 3337`. Three
independent reads agreeing is what makes that number worth quoting; the 13,986 is a row count
in one file and not an entry count in any of them.

## Reporting a result honestly

Four things belong in any answer built on this database, and leaving them out is how a correct
query becomes a misleading report:

- **The evidence code.** A region is a claim by a named curator from a named source, filed under
  a code that says what kind of evidence it is. "Residues 1-93 are disordered" is both weaker
  and stronger than the record supports — weaker because it drops the method, stronger because
  the code may be an author statement rather than an assay. Print `ec_id` and the source every
  time.
- **The facet.** *Disorder*, *disorder to order* and a *disorder function* are different
  findings. Never merge them into one disorder percentage, and do not read a transition as
  fold-on-binding without reading the `statement`.
- **The flags and the release.** `disorder_content` is annotation coverage under a flag state at
  a release. Quote all three or none.
- **The absence.** A 404 means DisProt holds no entry under the string you sent. Confirm that
  through `search` before calling the protein uncurated — the isoform case above is how that
  goes wrong — and when it is genuinely uncurated, say *not curated* and point at a
  proteome-scale predictor, because DisProt makes no claim about a protein it has not annotated.
  Keep absence apart from failure too: a 429, a 500, an HTML page at status 200 or a DNS failure
  is the instrument, not the biology.

## Try it

**Data:** the live DisProt API over release `2026_06` (CC BY 4.0) — TP53 (`P04637` / `DP00086`)
including the known region `DP00086r090`, SHANK3 (`DP02376`) for its author-statement evidence,
APEX1 (`P27695` / `DP00007`), an accession DisProt does not curate (`P99999`), a canonical
accession whose entry is filed under an isoform (`P04370` / `P04370-5`), a malformed identifier,
the flag matrix on five entries, and both declared TSV routes — the per-entry search TSV and the
whole-release v2 download. The declared search TSV deliberately carries `show_obsolete=true`, so
that one of the two routes returns a mix of withdrawn and current rows on a single protein and
the check can prove they are distinguishable per row; the bulk default view is all
`Obsolete=false`, which proves the other half. **Run:** the block
provisions everything it needs in a fresh directory; 59 requests, one of them the 5.5 MB bulk
download, so allow two or three minutes. **Expect:** the `INVARIANT` lines hold across releases.
The `OBSERVED` lines are release-stamped and move when DisProt rebuilds, which is drift to
investigate, not a failure.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > disprot_check.py <<'PYEOF'
"""Check what this skill claims about DisProt. Standard library only, nothing preinstalled."""
import collections, csv, io, json, sys, urllib.error, urllib.parse, urllib.request

API = "https://disprot.org/api"
RELEASE = "2026_06"
HOST = "disprot.org"
NOT_CURATED_TEXT = "This identifier does not exist"
ok = True


class DisProtError(RuntimeError):
    pass


class BadIdentifier(LookupError):
    pass


class BadRelease(LookupError):
    pass


class NotCurated(LookupError):
    pass


def report(label, got, want, dated=False):
    """`want` is positional on purpose: a report with nothing to compare is not a check."""
    global ok
    good = got == want
    if dated:
        print(f"  {'ok ' if good else 'DRIFT'} {label}: {got} (observed {want})")
    else:
        print(f"  {'ok ' if good else 'FAIL'} {label}: {got} (expected {want})")
        ok = ok and good


def fetch(url, want_type, timeout=600):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            arrived = urllib.parse.urlsplit(resp.url).hostname
            if arrived != HOST:
                raise DisProtError(f"arrived at {arrived!r}, not {HOST!r}")
            if resp.status != 200:
                raise DisProtError(f"HTTP {resp.status}, expected 200")
            ctype = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            if ctype != want_type:
                raise DisProtError(f"Content-Type {ctype!r}, expected {want_type!r}")
            raw = resp.read()
            declared = resp.headers.get("Content-Length")
            if declared is not None and len(raw) != int(declared):
                raise DisProtError(f"short read, {len(raw)} of {declared} bytes")
    except urllib.error.HTTPError as e:
        err = e.read()
        try:
            payload = json.loads(err)
        except ValueError:
            payload = None
        obj = payload if isinstance(payload, dict) else {}
        if e.code == 404 and obj.get("status") == "not-exist" \
                and obj.get("text") == NOT_CURATED_TEXT:
            raise NotCurated(url) from None
        if e.code == 400 and obj.get("status") == "not-valid-id":
            raise BadIdentifier(url) from None
        if e.code == 400 and isinstance(payload, str) and "release" in payload:
            raise BadRelease(payload) from None
        raise DisProtError(f"HTTP {e.code}: {err[:120]!r}") from None
    except urllib.error.URLError as e:
        raise DisProtError(f"transport failure ({e.reason})") from None
    except TimeoutError as e:
        raise DisProtError(f"timed out ({e})") from None
    if not raw:
        raise DisProtError("200 with an empty body")
    return raw


def get_json(url):
    raw = fetch(url, "application/json")
    try:
        return json.loads(raw)
    except ValueError as e:
        raise DisProtError(f"200 with a body that is not JSON ({e})") from None


def entry(acc, release=RELEASE, **flags):
    query = {"release": release}
    query.update({k: str(v).lower() for k, v in flags.items()})
    url = f"{API}/{urllib.parse.quote(acc, safe='')}?{urllib.parse.urlencode(query)}"
    try:
        rec = get_json(url)
    except NotCurated:
        return None
    if not isinstance(rec, dict) or "regions" not in rec or "disprot_id" not in rec:
        raise DisProtError("200 with a payload that is not a DisProt record")
    if acc not in (rec.get("disprot_id"), rec.get("acc")):
        raise DisProtError(f"asked for {acc!r}, got {rec.get('disprot_id')!r}")
    return rec


def search(release=RELEASE, **params):
    query = {"release": release, "format": "json"}
    query.update({k: str(v).lower() if isinstance(v, bool) else v for k, v in params.items()})
    env = get_json(f"{API}/search?{urllib.parse.urlencode(query)}")
    if not isinstance(env, dict) or not isinstance(env.get("data"), list) \
            or not isinstance(env.get("size"), int):
        raise DisProtError("200 with a payload that is not a search envelope")
    return env


def is_obsolete(region):
    return "obsolete" in region


def coverage(rec):
    covered = set()
    for reg in rec["regions"]:
        if reg["disprot_namespace"] == "Structural state":
            covered |= set(range(reg["start"], reg["end"] + 1))
    return len(covered) / rec["length"] if rec["length"] else 0.0


print(f"INVARIANT  release {RELEASE} is served, and an unserved string is refused distinctly")
total = search(page_size=1)["size"]
report("release is served and non-empty", total > 0, True)
try:
    search(release="9999_99", page_size=1)
    report("unserved release refused", "accepted", "BadRelease")
except BadRelease:
    report("unserved release refused", "BadRelease", "BadRelease")

print("INVARIANT  two accession spaces resolve to one record, by value")
rec_u = entry("P04637")
rec_d = entry("DP00086")
report("UniProt accession resolves to DP00086", rec_u["disprot_id"], "DP00086")
report("DP accession resolves to acc P04637", rec_d["acc"], "P04637")
report("both carry the same region ids",
       {r["region_id"] for r in rec_u["regions"]} == {r["region_id"] for r in rec_d["regions"]},
       True)

print("INVARIANT  a known region is present with its own tuple")
r090 = next((r for r in rec_u["regions"] if r["region_id"] == "DP00086r090"), None)
report("DP00086r090 is in the current view", r090 is not None, True)
if r090 is not None:
    report("DP00086r090 tuple",
           (r090["start"], r090["end"], r090["term_id"], r090["ec_id"],
            f"{r090['reference_source']}:{r090['reference_id']}"),
           (1, 93, "IDPO:0000002", "ECO:0006204", "pmid:14499615"))
    report("DP00086r090 is not withdrawn", is_obsolete(r090), False)

print("INVARIANT  not every evidence code is an experiment")
shank = entry("DP02376")
codes = collections.Counter(r["ec_id"] for r in shank["regions"])
report("SHANK3 author-statement regions", codes.get("ECO:0000302"), 4)
report("SHANK3 regions in total", len(shank["regions"]), 5)
r005 = next(r for r in shank["regions"] if r["region_id"] == "DP02376r005")
report("DP02376r005 tuple", (r005["start"], r005["end"], r005["ec_id"]),
       (1427, 1653, "ECO:0000302"))
report("that region carries a quoted author statement", bool(r005.get("statement")), True)

print("INVARIANT  the curation facet and the ontology namespace are different fields")
facet = collections.Counter(r["disprot_namespace"] for r in rec_u["regions"])
within = collections.Counter(r["term_namespace"] for r in rec_u["regions"]
                            if r["disprot_namespace"] == "Disorder function")
report("TP53 regions under the Disorder function facet", facet["Disorder function"], 36)
report("of those, how many report a GO Molecular function namespace",
       within["Molecular function"], 31)
report("and how many report Disorder function", within["Disorder function"], 5)
report("grouping on term_namespace would split that facet",
       len(within) > 1, True)
report("the Structural state facet does not diverge",
       {r["term_namespace"] for r in rec_u["regions"]
        if r["disprot_namespace"] == "Structural state"}, {"Structural state"})

print("INVARIANT  absence, bad input and failure are four different answers")
report("uncurated accession returns None", entry("P99999") is None, True)
for bad in ("NOTANACC", "dp00003"):
    try:
        entry(bad)
        report(f"{bad} rejected", "accepted", "BadIdentifier")
    except BadIdentifier:
        report(f"{bad} rejected", "BadIdentifier", "BadIdentifier")
report("a curated protein is not an absence", entry("P27695")["disprot_id"], "DP00007")
report("a canonical accession can 404 while the entry exists under an isoform",
       entry("P04370") is None, True)
report("and search resolves the same string to that entry",
       [e["disprot_id"] for e in search(acc="P04370", page_size=1)["data"]], ["DP01101"])
report("the isoform form resolves on the lookup route", entry("P04370-5")["disprot_id"],
       "DP01101")

print("INVARIANT  an empty search is an answer, not a failure")
withdrawn = search(acc="P15337", page_size=1)
report("withdrawn accession, size", withdrawn["size"], 0)
report("withdrawn accession, data", withdrawn["data"], [])

print("INVARIANT  flag arithmetic, on five entries and both endpoints")
for acc in ("DP00086", "DP00007", "DP00013", "DP00061", "DP00073"):
    base = entry(acc)
    cur, obs, amb = (len(base["regions"]), base["number_obsolete_regions"],
                     base["number_ambiguous_regions"])
    rec_on = entry(acc, show_obsolete=True, show_ambiguous=True)
    rec_mid = entry(acc, show_obsolete=True, show_ambiguous=False)
    rec_amb = entry(acc, show_obsolete=False, show_ambiguous=True)
    s_on = search(acc=base["acc"], page_size=1, show_obsolete=True, show_ambiguous=True)
    report(f"{acc}  record  + obsolete", len(rec_on["regions"]), cur + obs)
    report(f"{acc}  record  + obsolete - ambiguous", len(rec_mid["regions"]), cur + obs - amb)
    report(f"{acc}  record  ambiguous alone is a no-op", len(rec_amb["regions"]), cur)
    # size before [0]: an empty envelope is a real answer, and must report rather than crash
    report(f"{acc}  search  returns the one entry asked for", s_on["size"], 1)
    report(f"{acc}  search  returned that entry and not another",
           [e["disprot_id"] for e in s_on["data"]], [acc])
    report(f"{acc}  search  agrees with record",
           len(s_on["data"][0]["regions"]) if s_on["data"] else None, cur + obs)
    report(f"{acc}  withdrawn regions carry an obsolete marker",
           sum(1 for r in rec_on["regions"] if is_obsolete(r)), obs)
    report(f"{acc}  current regions carry none",
           any(is_obsolete(r) for r in base["regions"]), False)

print("INVARIANT  disorder_content is recomputable from the coordinates")
for acc in ("DP00086", "DP02376", "DP00051", "DP01101"):
    for flags in ({}, {"show_obsolete": True, "show_ambiguous": True}):
        rec = entry(acc, **flags)
        label = "both on " if flags else "current "
        report(f"{acc} {label}recomputes", round(coverage(rec), 9),
               round(rec["disorder_content"], 9))

print("INVARIANT  unknown search parameters are ignored, idpo_id is not")
report("term_id= returns the whole release", search(term_id="IDPO:0000011", page_size=1)["size"],
       total)
report("ec_id= returns the whole release", search(ec_id="ECO:0000302", page_size=1)["size"],
       total)
report("nonsense_param= returns the whole release", search(nonsense_param="zzz",
       page_size=1)["size"], total)
hits = search(idpo_id="IDPO:0000011", page_size=1)["size"]
report("idpo_id= narrows the result", 0 < hits < total, True)

print("INVARIANT  filtered entries really carry the term, across the curation history")
page = search(idpo_id="IDPO:0000011", page=0, page_size=10)
history = search(idpo_id="IDPO:0000011", page=0, page_size=10,
                 show_obsolete=True, show_ambiguous=True)
report("entries returned", len(history["data"]), 10)
report("every returned entry holds the term once withdrawn regions are included",
       sum(1 for e in history["data"]
           if any(r["term_id"] == "IDPO:0000011" for r in e["regions"])), 10)
report("the two views list the same entries",
       [e["disprot_id"] for e in page["data"]] == [e["disprot_id"] for e in history["data"]],
       True)
current_holders = sum(1 for e in page["data"]
                      if any(r["term_id"] == "IDPO:0000011" for r in e["regions"]))

print("INVARIANT  pagination is zero-based and page 0 is the first slice")
wide = [e["disprot_id"] for e in search(page_size=6, page=0)["data"]]
narrow = ([e["disprot_id"] for e in search(page_size=3, page=0)["data"]]
          + [e["disprot_id"] for e in search(page_size=3, page=1)["data"]])
report("page 0 of 6 equals pages 0 and 1 of 3", wide, narrow)
report("no entry repeats across the two pages", len(set(narrow)), 6)

print("INVARIANT  both declared TSV routes answer, with their own column sets")
per_entry = fetch(f"{API}/search?release={RELEASE}&acc=P04637&show_obsolete=true"
                  "&format=tsv&page_size=1", "application/octet-stream").decode("utf-8")
rows = list(csv.DictReader(io.StringIO(per_entry), delimiter="\t"))
report("search TSV header", sorted(rows[0].keys()),
       ["acc", "confidence", "disorder_content", "disprot_id", "ec", "ec_name", "end", "name",
        "ncbi_taxon_id", "obsolete", "organism", "reference", "region_id", "region_sequence",
        "start", "term", "term_name", "term_namespace"])
report("search TSV marks obsolescence per row",
       collections.Counter(r.get("obsolete") for r in rows)["true"] > 0, True)
report("search TSV reference carries its prefix",
       str(rows[0].get("reference")).split(":")[0], "pmid")

bulk = fetch(f"{API}/v2/download?format=tsv&release={RELEASE}",
             "text/tab-separated-values").decode("utf-8")
breader = csv.reader(io.StringIO(bulk), delimiter="\t")
bheader = next(breader)
brows = [dict(zip(bheader, r)) for r in breader if r]
report("bulk TSV header", bheader,
       ["UniProt ACC", "DisProt ID", "Protein name", "Gene name", "Sequence length", "Organism",
        "NCBI Taxon ID", "Protein Disorder Content", "Region ID", "Start", "End",
        "Term namespace", "Term ID", "Term name", "ECO Term ID", "ECO Term name", "PMID",
        "Region sequence", "Alphafold Very Low confidence content", "Obsolete", "Dataset"])
report("the two TSV routes do not share a column name",
       set(bheader) & set(rows[0].keys()), set())
report("bulk default view is all current", set(r["Obsolete"] for r in brows), {"false"})
report("bulk row count clears the floor", len(brows) > 10000, True)
report("bulk entry count equals the search size", len({r["DisProt ID"] for r in brows}), total)

print(f"OBSERVED   release {RELEASE}, read {rec_u['acc']} ({rec_u['disprot_id']})")
report("entries in release", total, 3337, dated=True)
report("current region rows in the bulk default view", len(brows), 13986, dated=True)
report("TP53 current regions", len(rec_u["regions"]), 63, dated=True)
report("TP53 obsolete regions", rec_u["number_obsolete_regions"], 29, dated=True)
report("TP53 ambiguous regions", rec_u["number_ambiguous_regions"], 7, dated=True)
report("TP53 coverage, current view", round(rec_u["disorder_content"], 4), 0.3766, dated=True)
report("TP53 coverage, both flags on",
       round(entry("P04637", show_obsolete=True, show_ambiguous=True)["disorder_content"], 4),
       0.9822, dated=True)
report("TP53 coverage, obsolete on and ambiguous off",
       round(entry("P04637", show_obsolete=True, show_ambiguous=False)["disorder_content"], 4),
       0.5140, dated=True)
report("entries holding a disorder-to-order region", hits, 644, dated=True)
report("of the first 10 of those, how many hold it currently", current_holders, 6, dated=True)
report("current rows whose code names an inference, a statement or a prediction", sum(
    1 for r in brows if any(w in r["ECO Term name"].lower()
                            for w in ("inference", "author statement", "prediction"))),
    241, dated=True)
report("current rows whose source is not a PMID",
       sum(1 for r in brows if not r["PMID"].startswith("pmid:")), 23, dated=True)

print("PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
PYEOF
python3 disprot_check.py
```

Expected tail, with release `2026_06` current. The two header assertions above this point print
their whole column lists, so the excerpt starts just after them:

```text
  ok  the two TSV routes do not share a column name: set() (expected set())
  ok  bulk default view is all current: {'false'} (expected {'false'})
  ok  bulk row count clears the floor: True (expected True)
  ok  bulk entry count equals the search size: 3337 (expected 3337)
OBSERVED   release 2026_06, read P04637 (DP00086)
  ok  entries in release: 3337 (observed 3337)
  ok  current region rows in the bulk default view: 13986 (observed 13986)
  ok  TP53 current regions: 63 (observed 63)
  ok  TP53 obsolete regions: 29 (observed 29)
  ok  TP53 ambiguous regions: 7 (observed 7)
  ok  TP53 coverage, current view: 0.3766 (observed 0.3766)
  ok  TP53 coverage, both flags on: 0.9822 (observed 0.9822)
  ok  TP53 coverage, obsolete on and ambiguous off: 0.514 (observed 0.514)
  ok  entries holding a disorder-to-order region: 644 (observed 644)
  ok  of the first 10 of those, how many hold it currently: 6 (observed 6)
  ok  current rows whose code names an inference, a statement or a prediction: 241 (observed 241)
  ok  current rows whose source is not a PMID: 23 (observed 23)
PASS
```

The `INVARIANT` lines are this page's correctness claims — a `FAIL` there means the page is
wrong and needs fixing. The `OBSERVED` lines are release-stamped counts; `DRIFT` on one of
those means DisProt rebuilt, and the numbers above want updating with a new date.

## Sources

- DisProt — `https://disprot.org/`; legacy API under `https://disprot.org/api/`, v2 under
  `https://disprot.org/api/v2/` with its OpenAPI document at
  `https://disprot.org/api/v2/api-docs/json`
- Licence (CC BY 4.0), the entry count and the "Legacy API (still served)" statement —
  `https://disprot.org/`, rendered from the application bundle the site loads; release notes at
  `https://disprot.org/release_note`
- Upstream terms — `https://rest.uniprot.org/uniprotkb/P04637.txt` (UniProt's own copyright
  lines), `https://geneontology.org/docs/go-citation-policy/`,
  `https://github.com/BioComputingUP/idpo`, `https://www.ncbi.nlm.nih.gov/home/about/policies/`
- Current database paper — PMID:41249866, with its correction PMID:42921658
- Manual-curation protocol — PMID:38507044
- Earlier database updates — PMID:37904585, PMID:34850135
- CAID round 2, which assesses predictors against DisProt — PMID:37621223
