---
name: disprot
description: Look up manually curated intrinsic protein disorder in DisProt (CC BY 4.0) — per-region start and stop, the IDPO or GO term, the ECO evidence code that says what kind of evidence it is, and the cited source, for a UniProt or DP accession. Covers the obsolete and ambiguous flags that silently change disorder content, the search filters the API ignores, release pinning, and the bulk download.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.0.1
tags: [public-data, protein-disorder, structural-biology, curated-annotation]
covers: [disprot, intrinsically disordered protein, intrinsic disorder, disordered region, idp, idr, disorder content, protein disorder, unstructured protein, random coil, molten globule, disorder to order transition, coupled folding and binding, molecular recognition feature, linear motif, entropic chain, protein binding region, idpo, eco, evidence code, caid, p53, tp53, human, yeast, nmr, x-ray crystallography, circular dichroism, cryo-em, uniprot]
papers: [PMID:41249866, PMID:42921658, PMID:38507044, PMID:37904585, PMID:34850135, PMID:37621223]
access: [open]
platform: biocomputingup
datasets: ["https://disprot.org/api/DP00086?release=2026_06", "https://disprot.org/api/P27695?release=2026_06", "https://disprot.org/api/search?release=2026_06&acc=P04637&show_obsolete=true&format=tsv&page_size=1", "https://disprot.org/api/v2/download?format=tsv&release=2026_06"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-22
  against: DisProt release 2026_06 (3337 entries; 13986 region rows in the bulk download, 13983 regions in the API's current view) / legacy API and v2 download read over plain HTTPS, no key / Python 3.14.6 standard library only, curl 8.7.1 / macOS 27.2.1
  executed: 7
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
current region rows** in the bulk download — 13,983 if you count the regions the API's default
view serves, a three-row difference *Get the files* explains. Those numbers are the whole
release, not a page of it, and both are counted below. An accession with
no DisProt record is **not curated**; that is not evidence the protein is ordered. A skill that
reports "no disorder found" for an uncurated protein has given a wrong answer. Say *not curated*
and route the reader to a proteome-scale predictor instead.

**Access is open.** No API key, no registration, no account, no data-use agreement — every call
below ran over plain HTTPS with no credentials. Nothing here needs more than the Python standard
library.

## Terms of use

DisProt's content is licensed **CC BY 4.0**. Read 2026-12-22, and this is where it is readable:
`https://disprot.org/`, `https://disprot.org/about` and `https://disprot.org/help` all return
the same 10,495-byte application shell — byte-identical, same MD5 — so the statement is not in
the HTML of any of them. It is in the Angular bundle the shell loads, named in its own
`<script src>` (`main-4K6PS4ST.js` on 2026-12-22, 2,548,205 bytes; read the shell for the
current name). That bundle carries `["rel","license","href","http://creativecommons.org/licenses/by/4.0/"]`,
the sentence "This work is licensed under a Creative Commons Attribution 4.0 International
License", a footer reading "BioComputing UP, 2021 - University of Padua, Italy", and a schema.org
`DataCatalog` object for `https://disprot.org/#DataCatalog` whose `license` is
`{"@type":"CreativeWork","@id":"https://creativecommons.org/licenses/by/4.0/"}`, named "Creative
Commons CC4 Attribution", and whose `sourceOrganization` is
`https://biocomputingup.it/#Organization`. Attribute DisProt and cite the current database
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
| `reference_id` with `reference_source: pmid` | the publisher or authors | a PMID identifies a reference; it grants nothing over the text. NLM's Web Policies, read 2026-12-22 at `https://www.nlm.nih.gov/web_policies.html`, say of non-government works that "Transmission or reproduction of copyrighted items (beyond that allowed by fair use as defined in the U.S. copyright laws) requires the written permission of the copyright holders". Article full text is governed by its publisher, not by the identifier |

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
| `ec_go` | a coarse evidence class — `EXP`, `IDA`, `IPI`, `IMP`, `IEP`, `IC`. **Absent on 3,210 of the release's 13,983 current regions**, so never key anything off it |
| `statement` | the curator's quoted support, as a list of `{text, type}` — this is where the experimental context actually lives |
| `reference_id`, `reference_source` | the cited source. `reference_source` is **not always `pmid`**: `doi` and `mobidb` also occur |
| `conditions`, `interaction_partner`, `construct_alterations`, `sample` | the experimental context, when recorded. Usually `null` |
| `curator_name`, `curator_orcid`, `date`, `version` | who asserted it and when |
| `cross_refs` | supporting entries elsewhere, typically PDB |
| `obsolete` | **present only on withdrawn regions**, carrying `{text, type}` — the reason and whether a curator or an automatic rule withdrew it. A current region has no such key |
| `confidence` | present on ambiguous regions, as a list of `{tag}` — `AMBSEQ`, `AMBLIT` or `AMBEXP`, and a region can carry two. Ambiguity is **not** the same thing as withdrawal: of the 275 ambiguous regions in the release's history view, 28 are current |

Regions are grouped into **namespaces**, and they answer different questions. A region in
`Structural transition` carrying `IDPO:0000011` *disorder to order* is a claim that the region's
structural state changed — which is **not** by itself a claim that it folds on binding. See
*Scope a transition* below.

**Group by `disprot_namespace`, not `term_namespace`.** The two diverge whenever a curator used
a GO term, because GO brings its own namespaces with it. Measured on TP53 (`DP00086`, release
2026_06): 36 regions sit in `disprot_namespace: Disorder function`, and 31 of them report
`term_namespace: Molecular function` because they carry GO terms; only 5 report `Disorder
function`. On that one protein the facet therefore splits across two namespaces, not three.
Release-wide it splits across more. Counted over **every** current region of release 2026_06 —
13,983 of them, by the census block below — the 5,258 regions in `Disorder function` report
`Molecular function` (3,507), `Disorder function` (1,116), `Biological process` (572) and
`Cellular component` (63): three GO namespaces plus IDPO's own. `Structural state` (7,718) and
`Structural transition` (1,007) never diverge at all.

By `Term namespace` the same regions fall out as `Structural state` (7,718), `Molecular
function` (3,507), `Disorder function` (1,116), `Structural transition` (1,007), `Biological
process` (572), `Cellular component` (63) — that is the column the bulk download exposes, and it
is the GO-flavoured view, not the curation facet. The bulk file reports **7,721** under
`Structural state` rather than 7,718, for the reason in *Get the files*: it ships three current
regions the API's default view withholds.

The entry also carries a `disprot_consensus` object, which merges overlapping regions into
non-overlapping spans per namespace, plus a `full` roll-up. Span `type` is a single letter —
`D` disorder, `T` transition, `F` a folded or ordered call, and `S` on a few legacy entries.
**The consensus clips to the sequence; the raw regions do not.** On `DP00051` with **both**
flags on — its five extra regions are withdrawn *and* ambiguous, so the obsolete flag alone does
not reach them — region `DP00051r004` runs 412–435 against a 423-residue sequence, and the
consensus reports 410–423. Use the consensus for a coverage picture and the raw `regions` list for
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
`DP01101` (an isoform of mouse myelin basic protein) carries three such regions, none of them
naming a partner, and two of the three quote the solvent contrast directly: "In aqueous solution
(pure water, and 100 mm KCl, pH 6.5), the spectra indicated that the polypeptide had little or
no regular secondary structure. In organic and membrane-mimetic conditions (30% TFE and 20 mm
DPC, respectively), the spectra clearly indicated an α-helical conformation." That is a solvent
effect, with no partner involved.

The fields that would name a partner are empty. Over **all 644** entries that
`idpo_id=IDPO:0000011` returns, 536 hold a current region with that term — 867 regions in all —
and of those 867, **none** carries a non-null `interaction_partner` and 17 carry `conditions`.
The cause is written only in the free-text `statement` and in the cited paper. Read one of those
before calling a transition coupled folding and binding.

## Two accession spaces, and four distinct answers

`/api/<id>` accepts **both** a DisProt accession (`DP` plus five digits) and a UniProt
accession, and returns the same record either way — `P04637` and `DP00086` both resolve to
DP00086. Resolve first and carry both identifiers.

**A DisProt id has a second route, and the two agree.** `search?release=2026_06&disprot_id=`
is a real filter rather than one of the parameters this API silently ignores: it answers
`size: 1` for `DP00086`, `size: 0` for the withdrawn `DP00080` and `size: 0` — not the whole
release — for a string no entry carries. Every one of the release's 3,337 indexed ids was sent
to the record route on 2026-12-22: all 3,337 answered 200, and **every one reported the same
number of regions as the index's own listing holds for it** — nought entries out of 3,337
disagree, which is a per-entry comparison and not a total that could cancel out. So the record
route holds every entry the index names. The disagreement runs the other way only:
the record route serves 50 entries this release's index does not contain. That asymmetry is
why membership is a separate question from existence, answered by `in_release` below.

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

**Resolving through `search` can also return two entries, and then there is no record to
return.** Counted over the 2026_06 bulk file, 2026-12-22: **26 base accessions name two DisProt
entries apiece**, and never more than two. Every one of the 26 involves an isoform-form
accession, and the two cases behave differently on the lookup route:

| case | entries | `/api/<base>` | `search?acc=<base>` |
|---|---|---|---|
| both filed under isoforms — `P30429` | `DP02025` (`P30429-1`), `DP03045` (`P30429-2`) | 404 | `size: 2`, both |
| one under the base, one under an isoform — `P00519` | `DP03166` (`P00519`), `DP03168` (`P00519-2`) | `DP03166` | `size: 2`, both |

The second row is the dangerous one: the lookup route answers 200 with *one* of the two and
names nothing else. Five of the 26 are the first kind, 21 the second — each of the 26 base
accessions was sent to the lookup route to count that split, by the census block below. So the
resolver below returns **all** candidates, and `resolve_one` raises `Ambiguous` naming both
rather than hand back one of two — a caller cannot receive a single entry for `P30429` or
`P00519` without having chosen it. A single-entry accession such as `P04637` or `P04370`
returns one id with nothing to catch.

**Ambiguity is a property of the base accession, not of the string you sent**, so the door has
a second function for the caller who sent the exact one. `resolve_exact("P00519")` returns
`DP03166` — the entry filed under that exact accession — where `resolve_one("P00519")` raises;
`resolve_exact("P30429")` returns `None`, because neither of its entries carries the bare
string. Use `resolve_one` to ask what a protein's accession names, `resolve_exact` to ask which
entry a given accession string *is*. No accession string names two entries in this release:
3,337 entries, 3,337 distinct `acc` values.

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
import json, re, time, urllib.error, urllib.parse, urllib.request

API = "https://disprot.org/api"
RELEASE = "2026_06"
HOST = "disprot.org"
NOT_CURATED_TEXT = "This identifier does not exist"
DP_ID = re.compile(r"\ADP[0-9]{5}\Z")


class DisProtError(RuntimeError):
    """The instrument failed. Never report this as 'no regions' or 'not curated'."""


class BadIdentifier(LookupError):
    """DisProt answered: the string you sent is not an accession."""


class BadRelease(LookupError):
    """DisProt answered: that release string is not one it serves."""


class NotCurated(LookupError):
    """DisProt answered: it holds no entry for this accession."""


class Ambiguous(LookupError):
    """One accession, more than one DisProt entry. `.candidates` names every one of them."""

    def __init__(self, acc, candidates):
        super().__init__(f"{acc} matches {len(candidates)} DisProt entries: "
                         + ", ".join(f"{dp} ({a})" for dp, a in candidates))
        self.acc, self.candidates = acc, candidates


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


def _fetch_once(url, timeout):
    """One attempt. DisProt's own four answers become exceptions here; nothing else is caught."""
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            return _body(resp, url, "application/json")
    except urllib.error.HTTPError as e:
        try:
            err = e.read()
        except OSError:            # the answer arrived; only its body did not. Still an answer,
            err = b""              # so it is classified below and never sent a second time.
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


def fetch_json(url, timeout=90, attempts=3):
    """A parsed JSON payload, or an exception. Absence is never a return value here.

    A dropped connection is retried, because this host drops some: 8 resets in one 45-request
    sequence on 2026-12-22, each answered on the next attempt. Only a transport failure is
    retried — an HTTP answer is never re-sent — and after the last attempt it is still raised,
    so a reset can no more read as 'no regions' than it did before.
    """
    for attempt in range(1, attempts + 1):
        try:
            raw = _fetch_once(url, timeout)
            break
        except OSError as e:        # a reset, a refused connection, a timeout — never an answer
            if attempt == attempts:
                raise DisProtError(
                    f"transport failure after {attempts} attempts ({e}): {url}") from None
            time.sleep(2 * attempt)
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


def resolve(acc, release=RELEASE):
    """Every entry this accession names, as [(disprot_id, acc), ...]; [] when there is none.

    A UniProt accession is answered from the release's search index, which does the isoform
    fallback the record route does not, and which can return two entries for one base string.
    A DisProt id has two routes — the record route, which serves entries the index does not
    hold, and the index's own `disprot_id` filter, which is a real filter and not one of the
    parameters this API ignores — so one route missing it is not an absence and both are asked
    before [] is returned. Neither answer is membership; that is what in_release() is for.

    The second route changes no answer today, and the measurement is the point: all 3,337 ids
    in the 2026_06 index were sent to the record route on 2026-12-22, every one answered 200,
    and every one served the same number of regions as the index lists for it. The two routes
    disagree only the other way round, which in_release() is for. So this is a fallback for a
    state this release does not contain, kept because a miss on one route read as an absence is
    the defect this whole door exists to prevent — not a path any current id exercises.
    """
    if DP_ID.match(acc):
        rec = entry(acc, release=release)
        if rec is not None:
            return [(rec["disprot_id"], rec["acc"])]
        env = search(release=release, disprot_id=acc, page_size=2)
        others = [e["disprot_id"] for e in env["data"] if e["disprot_id"] != acc]
        if others:                     # this API ignores unknown parameters and serves the lot
            raise DisProtError(f"disprot_id={acc!r} came back with {others}: the index ignored "
                               f"the filter, so its silence about {acc} is not an absence")
        return [(e["disprot_id"], e["acc"]) for e in env["data"]]
    found, seen, page = [], set(), 0
    while True:
        env = search(release=release, acc=acc, page=page, page_size=25)
        for e in env["data"]:
            if e["disprot_id"] in seen:   # a repeat inflates the count and ends the walk early
                raise DisProtError(f"search delivered {e['disprot_id']} twice for {acc!r} by "
                                   f"page {page}: paging is not partitioning this result")
            seen.add(e["disprot_id"])
            found.append((e["disprot_id"], e["acc"]))
        if len(seen) >= env["size"]:   # distinct entries, not rows delivered
            return found
        if not env["data"]:            # a positive size that delivers no rows is a failure
            raise DisProtError(f"search reports {env['size']} entries for {acc!r} and has "
                               f"delivered {len(found)}: page {page} came back empty")
        page += 1


def resolve_one(acc, release=RELEASE):
    """The one entry's DisProt id, or None when DisProt holds none.

    This is the family question: every entry this accession names. It raises Ambiguous, naming
    every candidate, rather than hand back one of several — 26 base accessions in release
    2026_06 name two entries apiece. A single-entry accession returns that one id with nothing
    to catch. When the caller means one exact accession string rather than the family, that is
    a different question: resolve_exact() answers it.
    """
    found = resolve(acc, release=release)
    if not found:
        return None
    if len(found) > 1:
        raise Ambiguous(acc, found)
    return found[0][0]


def resolve_exact(acc, release=RELEASE):
    """The entry DisProt filed under exactly this accession string, or None when none is.

    The counterpart to resolve_one: where that asks which entries a base accession names and
    refuses to choose between them, this asks which entry carries this exact string as its own
    `acc`. P00519 has one — DP03166, while DP03168 is filed under P00519-2 — so a caller who
    meant the canonical accession is answered where resolve_one raises. P04370 has none,
    because its entry is filed under P04370-5; that is a different answer from 'not curated',
    and resolve_one still finds it. Raises Ambiguous if two entries ever carry one string:
    none do in release 2026_06, whose 3,337 entries carry 3,337 distinct accessions.
    """
    found = [(dp, a) for dp, a in resolve(acc, release=release) if a == acc]
    if len(found) > 1:
        raise Ambiguous(acc, found)
    return found[0][0] if found else None


def in_release(rec, release=RELEASE):
    """True when the release's search index holds this record.

    The record route serves withdrawn entries at any release, so a 200 there is not membership.
    DP00080 is the counterexample: 19 regions from the record route, absent from the index.
    """
    if rec is None:                    # None is an absence, and an absence has no membership
        raise TypeError("in_release needs a record; check for None before you ask, and say "
                        "which route came back empty")
    return rec["disprot_id"] in {dp for dp, _ in resolve(rec["acc"], release=release)}


def is_obsolete(region):
    """Withdrawn regions carry an 'obsolete' object; current ones have no such key."""
    return "obsolete" in region


def source(region):
    """'pmid:33235361', 'doi:10.1234/x', 'mobidb:https://...' — never a hard-coded PMID.

    Says so when the record carries no source, instead of printing 'None:None' as if it did.
    """
    src, ref = region.get("reference_source"), region.get("reference_id")
    if src in (None, "") or ref in (None, ""):     # '' is as absent as None for an identifier
        return f"<no source recorded: {src!r}/{ref!r}>"
    return f"{src}:{ref}"


def code(region):
    """The evidence code, or a visible marker when the record carries none — never a crash."""
    ec = region.get("ec_id")
    return ec if ec not in (None, "") else "<no ECO code>"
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
for acc in ['P04637', 'P04370', 'P99999', 'DP00086', 'P30429', 'P00519']:
    try:
        print(f'{acc:>10}  resolve_one -> {d.resolve_one(acc)}')
    except d.Ambiguous as e:
        print(f'{acc:>10}  AMBIGUOUS   {e}')
for acc in ['P00519', 'P30429', 'P04370']:
    print(f'{acc:>10}  resolve_exact -> {d.resolve_exact(acc)}')
"
echo "working directory: $d"
```

Read the `P04370` line against the one below it. The lookup route reports `not-curated` for the
canonical accession and `DP01101` for `P04370-5`, and `resolve_one` finds the same entry from
the canonical string the lookup refused. Absence from the lookup route is a fact
about the string, and the door reports it as a value so you can go and check — which is a
different thing from a failure, and a different thing again from *this protein has not been
curated*.

The ambiguous case is the pair of blocks at the end. `P30429` 404s on the lookup route and
`P00519` answers it with `DP03166`; `resolve_one` refuses both and names the pair, so neither
reads as one entry. Catch `Ambiguous`, show the candidates, and let whoever asked choose the
isoform they meant.

**Refusing is right for the family question and wrong for the identity question, so there are
two functions.** A caller who asks about *the protein P00519* wants to be told there are two
entries. A caller who asks about *the accession `P00519`* has one answer — `DP03166` is the
entry DisProt filed under that exact string, and `DP03168` is filed under `P00519-2` — and
`resolve_exact` returns it instead of raising. The same call on `P30429` returns `None`,
because neither of its two entries carries the bare string, and on `P04370` it returns `None`
where `resolve_one` returns `DP01101`: no entry is filed under `P04370`, and one is filed under
`P04370-5`. Pick the function that matches the question asked. `resolve_exact` can only raise
if two entries ever carry one accession string; none do in 2026_06, where the release's 3,337
entries carry 3,337 distinct accessions, counted off the index 2026-12-22.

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
  the lookup; that is what `in_release` does, and **a record printed with a release stamp is
  making a membership claim**, so check it before you print one.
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

The flags act **per region, and independently**: a region is returned when it is not withdrawn
or `show_obsolete` is on, *and* it is not ambiguous or `show_ambiguous` is on. Everything else
in the table follows from that, including the part that looks like coupling.

- **`show_ambiguous` looks like a no-op, and that is an artefact of which entry you test.** On
  TP53 all 7 ambiguous regions are also withdrawn, so turning ambiguity on without obsolescence
  changes nothing and the first two rows are identical. That is a property of TP53, not of the
  flag. Release-wide, counted 2026-12-22 over the both-on view, **28 of 275 ambiguous regions
  are not withdrawn**, spread over 9 entries — 3 of which are in the release's own index
  (`DP01431`, `DP01618`, `DP01795`, one such region apiece). On `DP01618` (`P03070`, SV40 large
  T antigen) `show_ambiguous=true` alone takes the record from **6 regions to 7**, on both
  endpoints. Test the flag on an entry where it can move.
- **The counters predict the cells only while ambiguity implies withdrawal**, which holds for
  3,334 of the release's 3,337 entries and not for the other three. Where it holds — the five
  entries below, re-run by `## Try it` — `regions(obsolete=on, ambiguous=on)` is current +
  `number_obsolete_regions` and `regions(obsolete=on, ambiguous=off)` is current + obsolete −
  `number_ambiguous_regions`. Where it does not, both formulas are wrong: `DP01618` reports
  `number_obsolete_regions: 0` and `number_ambiguous_regions: 1` against 6 current regions, so
  they predict 6 for the both-on cell, which actually returns 7. The record does not report the
  overlap, so derive the cells from the regions, not from the counters.

  | entry | current | obsolete | ambiguous | off/off | on/on | off/on | on/off |
  |---|---|---|---|---|---|---|---|
  | `DP00086` | 63 | 29 | 7 | 63 | 92 | 85 | 63 |
  | `DP00007` | 4 | 4 | 1 | 4 | 8 | 7 | 4 |
  | `DP00013` | 4 | 2 | 1 | 4 | 6 | 5 | 4 |
  | `DP00061` | 4 | 4 | 4 | 4 | 8 | 4 | 4 |
  | `DP00073` | 4 | 11 | 2 | 4 | 15 | 13 | 4 |
  | `DP01618` | 6 | 0 | 1 | 6 | 7 | 7 | 6 |

- **`disorder_content` can disagree with the list you were given.** In the obsolete-on,
  ambiguous-off cell `DP01618` returns those 6 regions and reports 0.11723 — the figure for 7.
  Recomputing from the 6 returned coordinates gives 0.07768. The server filtered the ambiguous
  region out of the list and left it in the coverage. Over the whole release that happens in
  **2 of 10,108** entry-and-flag-state combinations, both in this one cell; see the next
  section.
- **Omitting a flag equals sending it `false`,** on both endpoints. The default is the current
  curated view, which is the one you almost always want.

The practical rule: **leave both flags off** unless you are deliberately auditing curation
history, and never report `disorder_content` without saying which flag state produced it.

**When you do turn them on, the regions are marked per region in the JSON.** A withdrawn region
carries an `obsolete` object and a current one has no such key, so `"obsolete" in region` is the
filter — not a count, and not the parameter you sent. The object says why: on TP53 the reasons
include "wrong annotation", "Wrong boundaries", "The article is based on MD simulation only."
and "Region too short", the last with `type: automatic` rather than `reason_curator`. Ambiguity
is exposed the same way, as a `confidence` list of tags: over the whole release's both-on view
the 275 ambiguous regions carry `AMBSEQ` (the sequence assignment is uncertain) 155 times,
`AMBEXP` (the experiments disagree) 76 and `AMBLIT` (the literature disagrees) 74 — 305 tags on
275 regions, because some carry two. Every withdrawal marker in that view is a populated
object — none is `null`, `false` or `{}` — and no region of the current view carries the key at
all, which is what makes `"obsolete" in region` the right test rather than a truth test on its
value. Both also appear as columns in the search TSV, where `obsolete` is `true` or empty and
`confidence` is the bare tag.

`regions_counter` means different things on the two endpoints, so do not use it as a count of
what you were given. On `/api/<acc>` it tracks the returned list (63, 85 or 92 as the flags
move). On `/api/search` it is an all-inclusive total — **93 for TP53 regardless of flags**,
against 63 regions actually returned. Count the list you have.

## `disorder_content` is annotation coverage, not a property of the protein

The field is computed from the response, under the flags you sent:

> `disorder_content` equals the number of distinct residues covered by the entry's regions whose
> `disprot_namespace` is `Structural state`, divided by `length`.

**That rule is a census result, not a sample.** The block in *The census behind the figures*
recomputes it for every entry of release 2026_06 at three flag states — 3,337 + 3,383 + 3,388 =
**10,108 checks** — and it holds on 10,106 of them. Both failures sit in the same cell,
`show_obsolete=true&show_ambiguous=false`: `DP01618` returns 6 regions and reports 0.11723, the
coverage of 7, and `DP00524` — an entry the release's index does not hold, which only the
obsolete view reaches — returns 6 and reports 0.88003 against 0.19547 recomputed. **In that
one cell the figure can describe a region list you were not given.** Recompute, or stay out of
the cell. The current view and the both-on view agree on every entry in the release.

That aside, it is a coverage figure over what has been annotated, so it moves when curation
moves and when you change the flags, and it says nothing about residues nobody has looked at.
Two consequences worth knowing before you quote it:

- It is computed from the **raw regions**, not from the clipped consensus. `DP00051` with both
  flags on reports 0.19858 where the consensus recomputes to 0.17021, because region
  `DP00051r004` runs to residue 435 on a 423-residue sequence and the consensus clips it.
- It can therefore exceed what any consensus span shows, and on `DP01101` it is exactly `1.0`.

```python
# Recompute disorder_content from coordinates rather than taking the reported figure.
# Run in the directory the fetch-door block created. DP01618 is the entry that diverges.
import disprot_api as d

for acc in ["DP00086", "DP02376", "DP00051", "DP01101", "DP01618"]:
    for flags in ({},
                  {"show_obsolete": True, "show_ambiguous": False},
                  {"show_obsolete": True, "show_ambiguous": True}):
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
        state = ("current view  " if not flags
                 else "both flags on " if flags["show_ambiguous"] else "obsolete only ")
        agree = "agree" if abs(recomputed - rec["disorder_content"]) < 1e-9 else "DIVERGE"
        note = f"  ({len(beyond)} residues past length {length})" if beyond else ""
        print(f"{acc}  {state} {len(rec['regions']):>3} regions  "
              f"reported {rec['disorder_content']:.5f}  "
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
try:
    dp = d.resolve_one(ACC)            # search first: the lookup route has no isoform fallback
except d.Ambiguous as e:
    raise SystemExit(f"{e}\nPick the isoform you mean and look it up by its DisProt id.")
if dp is None:
    raise SystemExit(f"DisProt holds no entry for {ACC} in release {d.RELEASE} — "
                     "that is not evidence the protein is ordered")
rec = d.entry(dp)
if rec is None:
    # The index named this entry and the record route has nothing under it. That is a
    # disagreement between two routes, which is a thing to report, not an absence to pass on.
    raise SystemExit(f"the release index names {dp} for {ACC}, and the record route holds no "
                     f"entry under {dp} — report the disagreement, do not read it as uncurated")

# The record route serves withdrawn entries at any release, so the stamp is a claim to check.
member = d.in_release(rec)
view = f"release {d.RELEASE}" if member else f"NOT IN release {d.RELEASE} — record route only"
print(f"{rec['disprot_id']}  {rec['acc']}  {rec['name']}  "
      f"({rec['organism']}, {rec['length']} aa, {view})")
print(f"regions {len(rec['regions'])}  ambiguous {rec['number_ambiguous_regions']}  "
      f"obsolete {rec['number_obsolete_regions']}  "
      f"annotation coverage {rec['disorder_content']:.4f} "
      f"({'current view' if member else 'current view of a withdrawn entry'})")

by_facet = collections.defaultdict(list)
for reg in rec["regions"]:
    by_facet[reg["disprot_namespace"]].append(reg)      # the curation facet, not the GO namespace

for facet in sorted(by_facet):
    print(f"\n{facet}  ({len(by_facet[facet])} regions)")
    for reg in sorted(by_facet[facet], key=lambda x: (x["start"], x["end"]))[:4]:
        mark = "  WITHDRAWN" if d.is_obsolete(reg) else ""
        print(f"  {reg['region_id']:<12} {reg['start']:>4}-{reg['end']:<5}"
              f" {reg['term_id']:<14} {str(reg['term_name'])[:28]:<28}"
              f" {d.code(reg):<13} {d.source(reg)}{mark}")
        print(f"               evidence: {str(reg['ec_name'])[:88]}")

print("\nconsensus (non-overlapping spans, clipped to the sequence):")
for span in rec["disprot_consensus"].get("full", []):
    print(f"  {span['start']:>4}-{span['end']:<5} {span['type']}")
```

Every printed line carries the `region_id`, the term, the evidence code and the source, because
each of those changes what the line means. Dropping the code leaves a sentence DisProt does not
support; dropping `region_id` leaves a claim nobody can re-find; hard-coding `PMID:` mislabels
the 23 current rows whose source is a DOI (3) or MobiDB (20).

**On the current view those fields are, today, always populated — and on the history view one
of them is not.** Counted over the whole release, 2026-12-22, by the census block below:
`ec_id`, `ec_name`, `term_id`, `reference_source` and `reference_id` are non-null on all 13,983
current regions, and no row of the 13,986-row bulk file has an empty `ECO Term ID`, `Term ID`
or `Region ID`. Over the 17,899 regions of the both-on view, `ec_name` is **absent on 11** —
every one of them withdrawn, in two entries (`DP00008`, ten of them, and `DP02924`), and every
one of the 11 carrying an un-migrated bare `ec_id` such as `00096` where a current region
carries `ECO:0006204`. So the completeness is a **bound, not a guard**: nothing here refuses a
record for a missing field, the census counts both views and `## Try it` re-counts the file's
share, and `d.code` and `d.source` render a missing value as a visible `<no ECO code>` or
`<no source recorded: ...>`, because `None:None` beside a coordinate pair reads like provenance
and a `TypeError` mid-report reads like a broken API. Those 11 regions are the reason that is
not decoration: ask the history view for an entry's evidence and you can be handed a region
whose code has no name. `ec_go` is the evidence field that is sparse everywhere — absent on
3,210 of the 13,983 current regions and 5,560 of the 17,899 — so do not key anything off it.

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
region is withdrawn. Over all 644 hits, counted by the census block, **536 (83%) carry it
currently and 108 do not**, and the shortfall concentrates in the oldest entries. The flags move
`size` as well: 644 without them, 651 with both on. So treat `size` as "entries that have ever
carried the term", filter the regions client-side with `"obsolete" not in region`, and count
what you kept.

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
if not (total > 0):
    raise AssertionError("the unfiltered release is empty — check the release, not the filter")
if not (hits < total): raise AssertionError("idpo_id did not narrow the result — check the parameter name")
if not (ignored == total): raise AssertionError("term_id is being honoured now; re-read the table above")

# One obsolete-inclusive page proves the hits really hold the term, in one request.
history = d.search(idpo_id=TERM, page=0, page_size=25, show_obsolete=True, show_ambiguous=True)
if not (len(history["data"]) == min(25, history["size"])):
    raise AssertionError(f"size says {history['size']} entries and the page delivered {len(history['data'])} — "
    "a positive count that returns no rows is a failure, and an empty page would pass "
    "every per-row check below without running one")
without = [e["disprot_id"] for e in history["data"]
           if not any(r["term_id"] == TERM for r in e["regions"])]
if not (not without):
    raise AssertionError(f"{len(without)} returned entries never held {TERM} — the filter was ignored")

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
serves the whole release — 5,502,976 bytes as TSV and 66,572,283 as JSON, both counted off the
wire by the block in *The census behind the figures* below, so take the TSV unless you
need the nested fields the table flattens away. It answers with `Transfer-Encoding: chunked`
and no `Content-Length`, so a truncated transfer cannot be caught by comparing byte counts.
Three checks stand in for the missing length, and none of them is a magic number: curl's own
exit status (a chunked transfer that stops early fails loudly, which is the primary guard), a
per-row field count, and **the release's own region listing, entry by entry** —
`search?release=2026_06&format=tsv` serves the index's 13,983 current regions, two pages and an
empty third on 2026-12-22, and the file is checked against the `DisProt ID`s in it rather than
against a count. A hard-coded row floor would have called a complete small release truncated:
2018_11 holds 1,391 entries. A count would not have caught a substitution either: swap one entry
id for another and every total still agrees, so the check is a set difference taken both ways —
entries the listing holds and the file does not stop the block, naming the first five, and
entries the file holds and the listing does not are printed as the history view's surplus. What
none of the three can see is a cut that lands inside the final entry, keeping it present with
fewer regions; that is what curl's exit status is for.

```bash
# The 2026_06 release as a region-level table, with the transfer and the shape both checked.
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
curl -sS --fail --max-time 600 --retry 2 \
  "https://disprot.org/api/v2/download?format=tsv&release=2026_06" -o release.tsv \
  || { echo "transfer failed — this is not an empty release" >&2; exit 1; }
# The release's own entry count, to size the file against instead of a hard-coded floor.
curl -sS --fail --max-time 120 --retry 2 \
  "https://disprot.org/api/search?release=2026_06&page_size=1&format=json" -o declared.json \
  || { echo "no declared entry count — do not judge the file without it" >&2; exit 1; }
# And the release's own region listing, entry by entry, so the file is checked against which
# entries the index holds and not just how many. Paged until a page comes back with no rows;
# this route declares a Content-Length, so curl catches a short transfer by itself.
: > index.tsv
page=0
while [ "$page" -lt 100 ]; do
  curl -sS --fail --max-time 600 --retry 2 \
    "https://disprot.org/api/search?release=2026_06&format=tsv&page_size=2000&page=$page" \
    -o page.tsv || { echo "the release's own listing failed — no index to check against" >&2
                     exit 1; }
  [ "$(wc -l < page.tsv | tr -d '[:space:]')" -le 1 ] && break   # a header and no rows: ended
  if [ "$page" -eq 0 ]; then cat page.tsv >> index.tsv; else tail -n +2 page.tsv >> index.tsv; fi
  printf '\n' >> index.tsv        # this route serves no trailing newline: pages would glue
  page=$((page + 1))
done
[ "$page" -ge 100 ] && { echo "the listing had not ended after 100 pages — not checked" >&2
                         exit 1; }
python3 - <<'PY' || exit 1
import collections, csv, json, sys

REQUIRED = ["UniProt ACC", "DisProt ID", "Protein name", "Gene name", "Sequence length",
            "Organism", "NCBI Taxon ID", "Protein Disorder Content", "Region ID",
            "Start", "End", "Term namespace", "Term ID", "Term name", "ECO Term ID",
            "ECO Term name", "PMID", "Region sequence",
            "Alphafold Very Low confidence content", "Obsolete", "Dataset"]

with open("declared.json", encoding="utf-8") as fh:
    declared = json.load(fh).get("size")
if not isinstance(declared, int) or declared <= 0:
    sys.exit(f"the release declares {declared!r} entries — no count to check a file against")

with open("release.tsv", newline="", encoding="utf-8") as fh:
    reader = csv.reader(fh, delimiter="\t")
    try:
        header = next(reader)
    except StopIteration:
        sys.exit("empty file — the transfer failed, the release is not empty")
    repeated = sorted(c for c, n in collections.Counter(header).items() if n > 1)
    if repeated:                    # a dict would keep one of them and lose the other silently
        sys.exit(f"the header repeats {repeated} — a row dict cannot represent this file")
    missing = [c for c in REQUIRED if c not in header]
    if missing:                     # named columns must be there; extra ones are not a defect
        sys.exit(f"header is missing {missing} ({len(header)} columns: {header[:4]} ...)")
    extra = [c for c in header if c not in REQUIRED]
    rows = []
    for lineno, r in enumerate(reader, start=2):
        if not r:
            continue                # a trailing newline is not a row
        if len(r) != len(header):   # a short last row is how a cut transfer ends tidily
            sys.exit(f"line {lineno} carries {len(r)} fields against {len(header)} columns")
        rows.append(dict(zip(header, r)))

# The listing's own column names are the search endpoint's, not this file's — see below.
with open("index.tsv", newline="", encoding="utf-8") as fh:
    ireader = csv.reader(fh, delimiter="\t")
    iheader = next(ireader, None)
    if iheader is None:
        sys.exit("the release's own listing is empty — there is no index to check the file on")
    need = [c for c in ("disprot_id", "region_id") if iheader.count(c) != 1]
    if need:
        sys.exit(f"the listing carries no single {need} column ({len(iheader)} columns) — "
                 f"it cannot say which entries the release holds")
    di, ri = iheader.index("disprot_id"), iheader.index("region_id")
    index_keys = set()
    for lineno, r in enumerate(ireader, start=2):
        if not r:
            continue
        if len(r) != len(iheader):
            sys.exit(f"the listing's line {lineno} carries {len(r)} of {len(iheader)} fields")
        index_keys.add((r[di], r[ri]))
index_ids = {dp for dp, _ in index_keys}
if len(index_ids) > declared:
    sys.exit(f"the release's own listing names {len(index_ids)} entries against the {declared} "
             f"it declares — those two reads disagree, so neither one sizes the file")

entries = {r["DisProt ID"] for r in rows}
absent = sorted(index_ids - entries)
if absent:                          # by identity: a substitution keeps every count intact
    sys.exit(f"{len(absent)} entries the release's own listing holds are absent from the file "
             f"({absent[:5]}) — truncated, stale or substituted, not empty")
outside = sorted(entries - index_ids)
keys = {(r["DisProt ID"], r["Region ID"]) for r in rows}
if len(keys) != len(rows):          # the join this page recommends would double-count
    sys.exit(f"{len(rows)} rows carry {len(keys)} distinct (DisProt ID, Region ID) pairs — "
             f"that pair is the key every join here uses")

current = [r for r in rows if r["Obsolete"] == "false"]   # the filter, applied, not just counted
with open("release_current.tsv", "w", newline="", encoding="utf-8") as out:
    w = csv.writer(out, delimiter="\t")
    w.writerow(header)
    w.writerows([r[c] for c in header] for r in current)

if extra:
    print("extra columns, kept and ignored", extra)
print("rows delivered     ", len(rows))
print("Obsolete column    ", dict(collections.Counter(r["Obsolete"] for r in rows)))
print("current rows kept  ", len(current))
print("distinct entries   ", len(entries), f"(the release declares {declared} and its own "
      f"listing names {len(index_ids)} of them; {len(outside)} of the file's entries are "
      f"outside that listing{': ' + str(outside[:5]) if outside else ''})")
if len(index_ids) < declared:       # a declared entry with no region row is not a short file
    print("declared entries with no region row in the release's own listing",
          declared - len(index_ids))
beyond = sorted(keys - index_keys)
print("rows outside the listing", len(beyond), beyond[:3])
print("Term namespace     ", dict(collections.Counter(r["Term namespace"] for r in current)))
prefixes = collections.Counter()
for r in current:
    name, _, ident = r["PMID"].partition(":")
    prefixes[name if ident.strip() else f"<bare {name or 'empty'}>"] += 1
print("reference prefixes ", dict(prefixes))
print("evidence codes that name an inference, a statement or a prediction")
codes = collections.Counter(
    r["ECO Term ID"] for r in current
    if any(w in r["ECO Term name"].lower()
           for w in ("inference", "author statement", "prediction")))
print("   ", sum(codes.values()), "rows across", len(codes), "codes:", dict(codes.most_common()))
PY
echo "raw download:   $d/release.tsv"
echo "current rows:   $d/release_current.tsv"
```

The file the transfer wrote is **unfiltered** — `release.tsv` is exactly what DisProt served.
The block writes the rows it kept to `release_current.tsv` and the two differ only when you
asked for the history view; on the default view every row is already `Obsolete=false`, so the
two files hold the same 13,986 rows. Read whichever one your claim is about, and say which.

Five things about this file.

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
  you sent it — and then, if the parameter was present at all, filter again on release
  membership, because the `Obsolete` column does not carry it. The next paragraph counts what
  that second filter removes: 248 rows marked `Obsolete=false` that belong to entries release
  2026_06 does not contain. The block does that intersection for you and names what it found —
  run it against the history URL and the entry line reads `3387 ... 50 of the file's entries
  are outside that listing`, with the first five named. The listing it intersects against is
  the release's own, `search?release=2026_06&format=tsv`, because an entry count cannot tell
  you *which* entries.
- **The default view is not the API's default view, and the file cannot tell you so.** It holds
  13,986 rows where the API's current view serves 13,983 regions for the same 3,337 entries. The
  three extra rows are `DP01431r001`, `DP01618r004` and `DP01795r003` — the release's three
  **ambiguous but not withdrawn** regions, every one marked `Obsolete=false` and all three
  `Structural state`, which is why the file's `Structural state` column reads 7,721 against the
  API's 7,718. The bulk TSV has no ambiguity column at all, so nothing in the file marks them —
  but the block names them, as the three `rows outside the listing`, by comparing the file's
  `(DisProt ID, Region ID)` pairs with the index's own. If you are reconciling a file count
  against an API count, that is where the three go.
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
19 rows. The census block below fetches both values and digests them off the wire: on
2026-12-22 `show_obsolete=true` and `show_obsolete=false` each returned 7,013,507 bytes under
the same MD5, against the default view's 5,502,976.

**A region-level file cannot hold an entry that has no regions, and one entry has none.** The
census pages the both-on view and finds **3,388** entries where this file holds 3,387 distinct
`DisProt ID`s. The extra one is `DP04223` / `A0A1D5PL70`, and it is not a transfer defect: the
search envelope returns it with `regions: []`, and `/api/DP04223` with both flags on returns the
same empty list, so it contributes no row to any download and nothing to the 17,899. Read that
pair of numbers as two populations — entries, and entries that have a region — rather than as a
file one short. It is also why the download block *reports* a declared entry with no region row
instead of refusing the file: that state exists here.

**In that view the `Region ID` column does not always agree with the `DisProt ID` column.** 132
of the 17,899 rows carry a `Region ID` whose own prefix names a different entry — 92 of them
among the 248, the other 40 withdrawn — across 13 entries. `DP04423r001` is one: it appears
under `DP00640` / `Q89933` and again under `DP04423` / `P0DXN6`, same coordinates, same term.
The default view has none of these. So in the history view, join on `DisProt ID` **and** `Region
ID`, and do not read the prefix of a `Region ID` as the entry it belongs to. Of the 248 extra
rows, 61 also carry un-migrated term identifiers — a bare `00002` where a current row has
`IDPO:0000002` — and 8 sit in a `Term namespace` of `Interaction partner`, which does not occur
in the default view at all.

The default view's **3,337 distinct `DisProt ID`** is also the entry count DisProt's own
homepage reports for `2026_06`, and `search?release=2026_06` returns `size: 3337`. Three
independent reads agreeing is what makes that number worth quoting; the 13,986 is a row count
in one file and not an entry count in any of them.

## The census behind the figures

Every release-wide figure on this page comes from the block below, which is a **census, not a
sample**: it pages the whole release at three flag states and recomputes each entry's coverage
from its own coordinates. It is slow — 48 JSON requests, the largest 600 entries with their
regions, plus four bulk downloads totalling 86 MB, which it counts and digests byte by byte and
keeps none of. It took eleven minutes on 2026-12-22 and eighteen on an earlier run the same day,
so allow for the slow case. Run it to re-derive a number this page states, or when `## Try it`
reports drift and you need to see where.

**`## Try it` does not depend on it, and three claims do.** The check block provisions
everything it needs and never reads this block's output, so you can skip the census and still
exercise the full evidence breakdown, both download routes and the named `DP01618` cell. What
you lose by skipping is the release-wide arithmetic: the per-field completeness counts over all
13,983 current and 17,899 both-on regions, the `DP00524` half of the two coverage exceptions
(`## Try it` pins only `DP01618`, the one that moves with `show_ambiguous` alone), the
accession-space counts — 26 base accessions naming two entries, split 21 answered and 5 refused
by the lookup route — and the digests that show the two `show_obsolete` downloads are the same
bytes. Those four figures come from here and nowhere else.

```bash
# The release-wide counts this page quotes, recomputed from the API.
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > census.py <<'PYEOF'
"""A census of release 2026_06: every entry, at three flag states. Standard library only."""
import collections, hashlib, json, sys, time, urllib.error, urllib.parse, urllib.request

API = "https://disprot.org/api"
RELEASE = "2026_06"
PAGE = 600
STATES = {"current": {},
          "obsolete on, ambiguous off": {"show_obsolete": "true", "show_ambiguous": "false"},
          "both on": {"show_obsolete": "true", "show_ambiguous": "true"}}


def get(path, **query):
    url = f"{API}/{path}?{urllib.parse.urlencode(query)}"
    for attempt in range(1, 4):
        try:
            with urllib.request.urlopen(url, timeout=900) as resp:
                if resp.status != 200:
                    sys.exit(f"HTTP {resp.status} on {url}")
                return json.loads(resp.read())
        except urllib.error.HTTPError as e:
            sys.exit(f"HTTP {e.code} on {url} — a failure, not an empty release")
        except OSError as e:
            if attempt == 3:
                sys.exit(f"transport failure after 3 attempts ({e}) on {url}")
            time.sleep(2 * attempt)


def every_entry(**flags):
    """Every entry of the release under these flags, with its regions, paged to the declared size.

    Counted by distinct disprot_id, not by rows delivered: an entry served on two pages would
    otherwise end the walk early and leave a census short of entries it never saw.
    """
    out, seen, page = [], set(), 0
    while True:
        env = get("search", release=RELEASE, format="json", page=page, page_size=PAGE, **flags)
        for e in env["data"]:
            if e["disprot_id"] in seen:
                sys.exit(f"{e['disprot_id']} was delivered twice by page {page} under {flags} — "
                         f"paging is not partitioning this result, so a census cannot be taken")
            seen.add(e["disprot_id"])
            out.append(e)
        if len(seen) >= env["size"]:
            return out, env["size"]
        if not env["data"]:
            sys.exit(f"size says {env['size']} and page {page} delivered none — a failure")
        page += 1


def record(acc):
    """One record from the lookup route, or None when it holds nothing under this string."""
    url = f"{API}/{urllib.parse.quote(acc, safe='')}?release={RELEASE}"
    for attempt in range(1, 4):
        try:
            with urllib.request.urlopen(url, timeout=900) as resp:
                if resp.status != 200:
                    sys.exit(f"HTTP {resp.status} on {url}")
                return json.loads(resp.read())
        except urllib.error.HTTPError as e:
            body = e.read()
            try:
                payload = json.loads(body)
            except ValueError:
                payload = None
            if e.code == 404 and isinstance(payload, dict) \
                    and payload.get("status") == "not-exist":
                return None        # the documented absence, and nothing else, is a None
            sys.exit(f"HTTP {e.code} on {url} ({body[:120]!r}) — a failure, not an absence")
        except OSError as e:
            if attempt == 3:
                sys.exit(f"transport failure after 3 attempts ({e}) on {url}")
            time.sleep(2 * attempt)


def covered(rec):
    residues = set()
    for reg in rec["regions"]:
        if reg["disprot_namespace"] == "Structural state":
            residues |= set(range(reg["start"], reg["end"] + 1))
    return residues


views = {}
for label, flags in STATES.items():
    entries, size = every_entry(**flags)
    views[label] = entries
    print(f"{label:<28} entries {len(entries):>5} (size {size})", flush=True)

current = views["current"]
regions = [r for e in current for r in e["regions"]]
print(f"\ncurrent region rows            {len(regions)}")
print("disprot_namespace             ",
      dict(collections.Counter(r["disprot_namespace"] for r in regions).most_common()))
for facet in ("Disorder function", "Structural state", "Structural transition"):
    print(f"  {facet:<26}",
          dict(collections.Counter(r["term_namespace"] for r in regions
                                   if r["disprot_namespace"] == facet).most_common()))
print("term_namespace                ",
      dict(collections.Counter(r["term_namespace"] for r in regions).most_common()))

print("\nfields a printed region needs, counted where they are missing")
# Both views, because the page's completeness claim is about both: the current view is
# complete on all five today and the both-on view is not, and a loop over one cannot say so.
for label in ("current", "both on"):
    pool = [r for e in views[label] for r in e["regions"]]
    print(f"  over the {label!r} view, {len(pool)} regions")
    for field in ("ec_id", "ec_name", "term_id", "reference_source", "reference_id", "ec_go"):
        gone = [(e["disprot_id"], r["region_id"], r.get("ec_id"))
                for e in views[label] for r in e["regions"] if r.get(field) in (None, "")]
        print(f"    {field:<18} absent on {len(gone):>5} of {len(pool)}",
              f"  first: {gone[:3]}" if gone and field != "ec_go" else "")
print("  reference_source  ",
      dict(collections.Counter(r.get("reference_source") for r in regions).most_common()))

print("\ndisorder_content recomputed from the coordinates, per flag state")
divergent = collections.defaultdict(list)
for label, entries in views.items():
    agree = 0
    for rec in entries:
        got = len(covered(rec)) / rec["length"] if rec["length"] else 0.0
        if abs(got - rec["disorder_content"]) < 1e-9:
            agree += 1
        else:
            divergent[label].append((rec["disprot_id"], round(got, 5),
                                     round(rec["disorder_content"], 5)))
    print(f"  {label:<28} {agree} of {len(entries)} agree")
for label, rows in divergent.items():
    print(f"  diverging under {label!r}: {rows}")

print("\nwithdrawn and ambiguous regions, over the both-on view")
allregs = [r for e in views["both on"] for r in e["regions"]]
amb = [r for r in allregs if "confidence" in r]
print(f"  regions {len(allregs)}  withdrawn {sum(1 for r in allregs if 'obsolete' in r)}"
      f"  ambiguous {len(amb)}")
print("  ambiguity tags                ",
      dict(collections.Counter(t["tag"] for r in amb for t in r["confidence"]).most_common()))
notwithdrawn = [(e["disprot_id"], sum(1 for r in e["regions"]
                                      if "confidence" in r and "obsolete" not in r))
                for e in views["both on"]]
notwithdrawn = [(dp, n) for dp, n in notwithdrawn if n]
index = {e["disprot_id"] for e in current}
print(f"  ambiguous but not withdrawn   {sum(n for _, n in notwithdrawn)} regions in "
      f"{len(notwithdrawn)} entries, of which {sum(1 for dp, _ in notwithdrawn if dp in index)} "
      f"entries are in the release index: "
      f"{[(dp, n) for dp, n in notwithdrawn if dp in index]}")
print("  withdrawn values that are not a dict",
      sum(1 for r in allregs if "obsolete" in r and not isinstance(r["obsolete"], dict)))
print("  current-view regions carrying an obsolete key",
      sum(1 for r in regions if "obsolete" in r))

print("\naccession spaces, over the release index")
byacc = collections.defaultdict(list)
for e in current:
    byacc[e["acc"]].append(e["disprot_id"])
bybase = collections.defaultdict(set)
for acc, dps in byacc.items():
    bybase[acc.split("-")[0]].update(dps)
multi = {b: sorted(dps) for b, dps in bybase.items() if len(dps) > 1}
isoform = [a for a in byacc if "-" in a]
print(f"  entries {len(current)}, distinct acc strings {len(byacc)}, acc strings naming more "
      f"than one entry {sum(1 for dps in byacc.values() if len(dps) > 1)}")
print(f"  recorded in isoform form {len(isoform)}, of which "
      f"{sum(1 for a in isoform if a.split('-')[0] not in byacc)} have no entry under the base")
print(f"  base accessions naming more than one entry {len(multi)}, the largest naming "
      f"{max((len(v) for v in multi.values()), default=0)}", flush=True)
# Each one sent to the lookup route, because the split between 'answers with one of the two'
# and 'refuses both' is a fact about that route and cannot be read off the index.
answered = {b: record(b) for b in sorted(multi)}
single = {b: r["disprot_id"] for b, r in answered.items() if r is not None}
print(f"  of those, the lookup route answers {len(single)} with one entry and refuses "
      f"{len(answered) - len(single)}: {sorted(b for b in answered if answered[b] is None)}")
print(f"  and every single answer it gives is one of that base's own entries: "
      f"{all(single[b] in multi[b] for b in single)}")

print("\ndisorder-to-order entries: ever, and currently")
ever, ever_size = every_entry(idpo_id="IDPO:0000011", show_obsolete="true", show_ambiguous="true")
now, now_size = every_entry(idpo_id="IDPO:0000011")
holds_now = sum(1 for e in now
                if any(r["term_id"] == "IDPO:0000011" for r in e["regions"]))
t2o = [r for e in now for r in e["regions"] if r["term_id"] == "IDPO:0000011"]
print(f"  size: {now_size} without the flags, {ever_size} with both on")
print(f"  of the {len(now)} entries the plain filter returns, {holds_now} hold a current "
      f"IDPO:0000011 region ({len(t2o)} regions)")
print(f"  those regions naming a partner  {sum(1 for r in t2o if r.get('interaction_partner'))}")
print(f"  those regions naming conditions {sum(1 for r in t2o if r.get('conditions'))}")

print("\nbulk download sizes and digests, counted off the wire")
# The last two are the claim that show_obsolete keys off presence rather than value: they are
# the same request with opposite values, so comparing their bytes is the only way to say so.
digests = {}
for label, query in (("tsv", "format=tsv"),
                     ("json", "format=json"),
                     ("tsv show_obsolete=true", "format=tsv&show_obsolete=true"),
                     ("tsv show_obsolete=false", "format=tsv&show_obsolete=false")):
    url = f"{API}/v2/download?{query}&release={RELEASE}"
    seen, digest = 0, hashlib.md5()
    with urllib.request.urlopen(url, timeout=1800) as resp:
        if resp.status != 200:
            sys.exit(f"HTTP {resp.status} on {url}")
        while True:
            chunk = resp.read(1 << 20)
            if not chunk:
                break
            seen += len(chunk)
            digest.update(chunk)
    digests[label] = (seen, digest.hexdigest())
    print(f"  {label:<24} {seen:>9} bytes  md5 {digest.hexdigest()}", flush=True)
print("  show_obsolete=true and =false are byte-identical:",
      digests["tsv show_obsolete=true"] == digests["tsv show_obsolete=false"],
      "and neither equals the default view:",
      digests["tsv"] not in (digests["tsv show_obsolete=true"],
                             digests["tsv show_obsolete=false"]))
PYEOF
python3 census.py
```

The figures this page quotes are that block's output, read 2026-12-22. Four of them are worth
reading twice.

- **The namespace split is a census, not a sample.** Over all 13,983 current regions, the 5,258
  in `disprot_namespace: Disorder function` report `term_namespace` `Molecular function`
  (3,507), `Disorder function` (1,116), `Biological process` (572) and `Cellular component`
  (63), while `Structural state` (7,718) and `Structural transition` (1,007) never diverge.
- **`ec_go` is absent on 3,210 of those 13,983 regions** — 23%, not the 8% a 600-entry sample
  showed. A sample is a fine way to find that a field is sparse and a poor way to say how
  sparse.
- **The current view is complete on the fields a printed region needs; the history view is
  not.** `ec_id`, `ec_name`, `term_id`, `reference_source` and `reference_id` are populated on
  every one of the 13,983 current regions. Over the both-on view's 17,899 regions, withdrawn
  ones included, `ec_name` is absent on 11 — all withdrawn, all in `DP00008` and `DP02924`, all
  carrying a bare un-migrated `ec_id`. The block counts every one of those fields on both
  views, so the difference between the two is measured rather than assumed.
- **The coverage rule has exactly two exceptions, in one flag cell.** See the next section.

## Reporting a result honestly

Five things belong in any answer built on this database, and leaving them out is how a correct
query becomes a misleading report:

- **Which entry you read.** A UniProt accession is not a key here: 26 base accessions in release
  2026_06 name two DisProt entries, and for 21 of them the lookup route answers with one and
  mentions no other. Report the `disprot_id` and the `acc` DisProt recorded, and if the
  accession was ambiguous, say which isoform you took and that there was another.

- **The evidence code.** A region is a claim by a named curator from a named source, filed under
  a code that says what kind of evidence it is. "Residues 1-93 are disordered" is both weaker
  and stronger than the record supports — weaker because it drops the method, stronger because
  the code may be an author statement rather than an assay. Print `ec_id` and the source every
  time.
- **The facet.** *Disorder*, *disorder to order* and a *disorder function* are different
  findings. Never merge them into one disorder percentage, and do not read a transition as
  fold-on-binding without reading the `statement`.
- **The flags and the release.** `disorder_content` is annotation coverage under a flag state at
  a release. Quote all three or none — and remember that naming the release is a claim the
  release *contains* the entry, which a 200 from the record route does not establish. Check it
  with `in_release` before you print a release beside a record.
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
accession whose entry is filed under an isoform (`P04370` / `P04370-5`), two base accessions
that each name two entries (`P30429`, which the lookup route 404s, and `P00519`, which it
answers with one of the two), a withdrawn entry the record route still serves (`DP00080`), a
malformed identifier, four pinned releases of TP53, the full four-cell flag matrix on six
entries — `DP01618` among them, because it is the one whose cells move with `show_ambiguous`
alone — and both declared TSV routes, the per-entry search TSV and the whole-release v2
download. The declared search TSV deliberately carries `show_obsolete=true`, so that one of the
two routes returns a mix of withdrawn and current rows on a single protein and the check can
prove they are distinguishable **in both directions**; the bulk default view is all
`Obsolete=false`, which proves the other half, and the history download proves the two row
counts reconcile. **Run:** the block provisions everything it needs in a fresh directory and
reads nothing the census block wrote; 142 requests, two of them the 5.5 MB and 7.0 MB
downloads. It took 2 minutes 53 seconds on 2026-12-22, but this host's latency swings — the
same block took around twelve minutes earlier the same day — so allow for the slow case.
**Expect:** the `INVARIANT` lines hold across releases. The `OBSERVED` lines are
release-stamped and move when DisProt rebuilds, which is drift to investigate, not a failure.
Column order is one of those: both TSV headers are pinned as `OBSERVED`, because the code here
and in *Get the files* reads columns by name and a reordered header is not a defect. Three
`INVARIANT` lines pin a defect in DisProt rather than a property of it — the `DP01618` coverage
cell — so a `FAIL` there may mean DisProt repaired the figure. Check that before assuming the
page is wrong, then delete the exception from the section above.

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > disprot_check.py <<'PYEOF'
"""Check what this skill claims about DisProt. Standard library only, nothing preinstalled."""
import collections, csv, io, json, re, sys, time, urllib.error, urllib.parse, urllib.request

API = "https://disprot.org/api"
RELEASE = "2026_06"
HOST = "disprot.org"
NOT_CURATED_TEXT = "This identifier does not exist"
DP_ID = re.compile(r"\ADP[0-9]{5}\Z")
ok = True


class DisProtError(RuntimeError):
    pass


class BadIdentifier(LookupError):
    pass


class BadRelease(LookupError):
    pass


class NotCurated(LookupError):
    pass


class Ambiguous(LookupError):
    def __init__(self, acc, candidates):
        super().__init__(f"{acc} matches {len(candidates)} DisProt entries: "
                         + ", ".join(f"{dp} ({a})" for dp, a in candidates))
        self.acc, self.candidates = acc, candidates


def report(label, got, want, dated=False):
    """`want` is positional on purpose: a report with nothing to compare is not a check."""
    global ok
    good = got == want
    if dated:
        print(f"  {'ok ' if good else 'DRIFT'} {label}: {got} (observed {want})")
    else:
        print(f"  {'ok ' if good else 'FAIL'} {label}: {got} (expected {want})")
        ok = ok and good


def fetch_once(url, want_type, timeout=600):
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
        try:
            err = e.read()
        except OSError:            # the answer arrived; only its body did not
            err = b""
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
    if not raw:
        raise DisProtError("200 with an empty body")
    return raw


def fetch(url, want_type, timeout=600, attempts=3):
    """Retry a dropped connection — this host drops some — and raise if they all drop."""
    for attempt in range(1, attempts + 1):
        try:
            return fetch_once(url, want_type, timeout)
        except OSError as e:                     # a reset or a timeout, never an answer
            if attempt == attempts:
                raise DisProtError(f"transport failure after {attempts} attempts ({e})") from None
            time.sleep(2 * attempt)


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


def resolve(acc, release=RELEASE):
    if DP_ID.match(acc):
        rec = entry(acc, release=release)
        if rec is not None:
            return [(rec["disprot_id"], rec["acc"])]
        env = search(release=release, disprot_id=acc, page_size=2)
        others = [e["disprot_id"] for e in env["data"] if e["disprot_id"] != acc]
        if others:
            raise DisProtError(f"disprot_id={acc!r} came back with {others}: the index ignored "
                               f"the filter, so its silence about {acc} is not an absence")
        return [(e["disprot_id"], e["acc"]) for e in env["data"]]
    found, seen, page = [], set(), 0
    while True:
        env = search(release=release, acc=acc, page=page, page_size=25)
        for e in env["data"]:
            if e["disprot_id"] in seen:
                raise DisProtError(f"search delivered {e['disprot_id']} twice for {acc!r} by "
                                   f"page {page}: paging is not partitioning this result")
            seen.add(e["disprot_id"])
            found.append((e["disprot_id"], e["acc"]))
        if len(seen) >= env["size"]:
            return found
        if not env["data"]:
            raise DisProtError(f"search reports {env['size']} entries for {acc!r} and has "
                               f"delivered {len(found)}: page {page} came back empty")
        page += 1


def resolve_one(acc, release=RELEASE):
    found = resolve(acc, release=release)
    if not found:
        return None
    if len(found) > 1:
        raise Ambiguous(acc, found)
    return found[0][0]


def resolve_exact(acc, release=RELEASE):
    found = [(dp, a) for dp, a in resolve(acc, release=release) if a == acc]
    if len(found) > 1:
        raise Ambiguous(acc, found)
    return found[0][0] if found else None


def in_release(rec, release=RELEASE):
    if rec is None:
        raise TypeError("in_release needs a record; check for None before you ask, and say "
                        "which route came back empty")
    return rec["disprot_id"] in {dp for dp, _ in resolve(rec["acc"], release=release)}


def is_obsolete(region):
    return "obsolete" in region


def source(region):
    src, ref = region.get("reference_source"), region.get("reference_id")
    if src in (None, "") or ref in (None, ""):
        return f"<no source recorded: {src!r}/{ref!r}>"
    return f"{src}:{ref}"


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
    report("DP00086r090 tuple",                    # source() here, not a second format string
           (r090["start"], r090["end"], r090["term_id"], r090["ec_id"], source(r090)),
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

print("INVARIANT  one accession can name two entries, and the resolver never picks for you")
report("a single-entry accession resolves to one id, with nothing to catch",
       resolve_one("P04637"), "DP00086")
report("so does the canonical string the lookup route 404s on", resolve_one("P04370"), "DP01101")
report("a DisProt id resolves to itself", resolve_one("DP00086"), "DP00086")
# A DisProt id has two routes, and resolve() asks both before reporting an absence. That
# fallback only means anything if the index's disprot_id filter is a real filter — this API
# ignores parameters it does not know and serves the whole release — so prove it three ways:
# a hit, a miss on an entry the record route does serve, and a miss on a string nobody holds.
report("the index answers a DisProt id directly",
       [e["disprot_id"] for e in search(disprot_id="DP00086", page_size=2)["data"]], ["DP00086"])
report("it does not hold a withdrawn entry the record route still serves",
       search(disprot_id="DP00080", page_size=2)["size"], 0)
report("and an unknown DisProt id is an empty answer, not the whole release",
       search(disprot_id="DP99999", page_size=2)["size"], 0)
report("the two routes name the same entry for every DisProt id on this page",
       sorted(dp for dp in ("DP00086", "DP00007", "DP00013", "DP00061", "DP00073", "DP01618",
                            "DP02376", "DP01101", "DP00051")
              if [e["disprot_id"] for e in search(disprot_id=dp, page_size=2)["data"]] != [dp]),
       [])
report("an uncurated accession resolves to nothing at all", resolve("P99999"), [])
report("P30429 names two entries", resolve("P30429"),
       [("DP02025", "P30429-1"), ("DP03045", "P30429-2")])
report("and the lookup route 404s on it, hiding both", entry("P30429") is None, True)
report("P00519 also names two", resolve("P00519"),
       [("DP03166", "P00519"), ("DP03168", "P00519-2")])
report("while the lookup route answers with one of them and says nothing about the other",
       entry("P00519")["disprot_id"], "DP03166")
for ambiguous_acc, want in (("P30429", ["DP02025", "DP03045"]),
                            ("P00519", ["DP03166", "DP03168"])):
    try:
        got = resolve_one(ambiguous_acc)
        report(f"resolve_one refuses {ambiguous_acc}", f"returned {got}", "Ambiguous")
    except Ambiguous as e:
        # the refusal has to name them: a bare exception leaves the caller nothing to choose from
        report(f"resolve_one refuses {ambiguous_acc} and names both",
               [dp for dp, _ in e.candidates], want)
        report("and says so in its message", str(e).startswith(
            f"{ambiguous_acc} matches 2 DisProt entries: "), True)
# Refusing is right for the family question and wrong for the identity one, so resolve_exact
# answers the second. Both directions: an entry filed under the exact string, and none.
report("resolve_exact picks the entry filed under the exact accession asked for",
       resolve_exact("P00519"), "DP03166")
report("and returns nothing when no entry carries the bare string, rather than one of two",
       resolve_exact("P30429"), None)
report("it is not the isoform fallback: no entry is filed under P04370 itself",
       resolve_exact("P04370"), None)
report("while resolve_one still finds that entry through the index",
       resolve_one("P04370"), "DP01101")
report("on an unambiguous accession the two agree",
       (resolve_exact("P04637"), resolve_one("P04637")), ("DP00086", "DP00086"))
report("and on an uncurated one, both hold their tongue",
       (resolve_exact("P99999"), resolve_one("P99999")), (None, None))

print("INVARIANT  an empty search is an answer, not a failure")
withdrawn = search(acc="P15337", page_size=1)
report("withdrawn accession, size", withdrawn["size"], 0)
report("withdrawn accession, data", withdrawn["data"], [])

print("INVARIANT  the flag matrix, all four cells, on both endpoints")
# DP01618 is in the list because its ambiguous region is NOT withdrawn: it is the one entry here
# whose cells move with show_ambiguous alone, so a route that ignored that flag would pass the
# other five. Cells are (show_obsolete, show_ambiguous) -> regions, measured 2026-12-22.
CELLS = {"DP00086": {(0, 0): 63, (0, 1): 63, (1, 0): 85, (1, 1): 92},
         "DP00007": {(0, 0): 4, (0, 1): 4, (1, 0): 7, (1, 1): 8},
         "DP00013": {(0, 0): 4, (0, 1): 4, (1, 0): 5, (1, 1): 6},
         "DP00061": {(0, 0): 4, (0, 1): 4, (1, 0): 4, (1, 1): 8},
         "DP00073": {(0, 0): 4, (0, 1): 4, (1, 0): 13, (1, 1): 15},
         "DP01618": {(0, 0): 6, (0, 1): 7, (1, 0): 6, (1, 1): 7}}
defaults = {}
for acc, cells in CELLS.items():
    defaults[acc] = base = entry(acc)                   # the flags omitted altogether
    cur, obs, amb = (len(base["regions"]), base["number_obsolete_regions"],
                     base["number_ambiguous_regions"])
    served = {}
    for (so, sa), want in cells.items():
        served[(so, sa)] = rec = entry(acc, show_obsolete=bool(so), show_ambiguous=bool(sa))
        env = search(acc=base["acc"], page_size=25,
                     show_obsolete=bool(so), show_ambiguous=bool(sa))
        mine = [e for e in env["data"] if e["disprot_id"] == acc]
        # Exactly one hit is the entry asked for, and None rather than [0] on anything else:
        # an empty or doubled envelope is a real answer and must report, not crash.
        hit = mine[0] if len(mine) == 1 else None
        report(f"{acc}  record  obsolete={so} ambiguous={sa}", len(rec["regions"]), want)
        report(f"{acc}  search  obsolete={so} ambiguous={sa} names that entry once", len(mine), 1)
        report(f"{acc}  search  obsolete={so} ambiguous={sa}",
               len(hit["regions"]) if hit else None, want)
        # By region id, not by count: equal counts pass with every region replaced, and the
        # count alone is also satisfied by a different entry's regions in the same envelope.
        report(f"{acc}  search  obsolete={so} ambiguous={sa} serves the record's own regions",
               sorted({r["region_id"] for r in hit["regions"]}
                      ^ {r["region_id"] for r in rec["regions"]})[:4] if hit else None, [])
    report(f"{acc}  omitting the flags equals sending them false", cur, cells[(0, 0)])
    rec_on = served[(1, 1)]
    report(f"{acc}  withdrawn regions carry an obsolete marker",
           sum(1 for r in rec_on["regions"] if is_obsolete(r)), obs)
    report(f"{acc}  every withdrawal marker is a populated object",
           all(isinstance(r["obsolete"], dict) and r["obsolete"]
               for r in rec_on["regions"] if is_obsolete(r)), True)
    report(f"{acc}  current regions carry none",
           any(is_obsolete(r) for r in base["regions"]), False)
    report(f"{acc}  the counters predict the cells only while ambiguity implies withdrawal",
           cells[(1, 1)] == cur + obs and cells[(1, 0)] == cur + obs - amb,
           acc != "DP01618")

print("INVARIANT  disorder_content is recomputable from the coordinates, with one named cell")
STATES = (("current ", {}),
          ("obsolete", {"show_obsolete": True, "show_ambiguous": False}),
          ("both on ", {"show_obsolete": True, "show_ambiguous": True}))
for acc in ("DP00086", "DP02376", "DP00051", "DP01101", "DP01618"):
    served = {label: entry(acc, **flags) for label, flags in STATES}
    for label, rec in served.items():
        # DP01618 is the shape the census found: in the obsolete-on, ambiguous-off cell the
        # entry reports the coverage of a region it withheld. Asserted structurally, so a
        # repair upstream shows up as a FAIL here rather than as a silently wrong page.
        if acc == "DP01618" and label == "obsolete":
            report(f"{acc} {label} returns fewer regions than the both-on view",
                   len(rec["regions"]) < len(served["both on "]["regions"]), True)
            report(f"{acc} {label} yet reports the both-on coverage figure",
                   rec["disorder_content"] == served["both on "]["disorder_content"], True)
            report(f"{acc} {label} so its own coordinates disagree with it",
                   abs(coverage(rec) - rec["disorder_content"]) > 1e-9, True)
            continue
        report(f"{acc} {label} recomputes", round(coverage(rec), 9),
               round(rec["disorder_content"], 9))

print("INVARIANT  the release parameter serves different annotations, not just a checked string")
# An API that validated the string and always served the latest annotations would pass a check
# that only asked whether the request succeeded. Compare what two served releases contain.
by_release = {r: entry("P04637", release=r) for r in ("2016_10", "2020_12", "2024_06", RELEASE)}
report("pinning an old release does not return the current region set",
       {r["region_id"] for r in by_release["2016_10"]["regions"]}
       == {r["region_id"] for r in rec_u["regions"]}, False)
# The old regions are NOT a subset of today's current view — 16 of the 19 have left it since.
# They are a subset of today's history view, which is the honest version of that claim.
tp53_history = entry("P04637", show_obsolete=True, show_ambiguous=True)
report("every region the old release served still exists in today's history view",
       {r["region_id"] for r in by_release["2016_10"]["regions"]}
       <= {r["region_id"] for r in tp53_history["regions"]}, True)
report("but not in today's current view — curation withdraws regions too",
       {r["region_id"] for r in by_release["2016_10"]["regions"]}
       <= {r["region_id"] for r in rec_u["regions"]}, False)
# Not all four need differ — a release that added no TP53 region would serve the same set
# honestly. By region id, not by count: a release that replaced one region and kept the count
# serves a different answer, and counting would call that the same one.
report("the four releases do not all serve the same regions",
       len({frozenset(r["region_id"] for r in v["regions"])
            for v in by_release.values()}) > 1, True)

print("INVARIANT  a 200 on the record route is not release membership")
dp80 = entry("DP00080")
report("the record route serves a withdrawn entry at a pinned release",
       dp80 is not None and len(dp80["regions"]) > 0, True)
report("while the release's index does not hold it", in_release(dp80), False)
report("a current entry is in the index", in_release(rec_u), True)
try:                      # an absence has no membership, and must not be answered about
    in_release(None)
    report("in_release refuses an absence rather than answer about one", "answered", "TypeError")
except TypeError as e:
    report("in_release refuses an absence rather than answer about one",
           ("TypeError", "check for None" in str(e)), ("TypeError", True))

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
report("the history view holds at least as many entries as the current one",
       history["size"] >= page["size"], True)
# Not an invariant: the flags add entries, so the first ten can legitimately differ between the
# two views. Release 2026_06 happens to list the same ten; a change there is drift to look at.
report("the two views list the same first ten entries",
       [e["disprot_id"] for e in page["data"]] == [e["disprot_id"] for e in history["data"]],
       True, dated=True)
current_holders = sum(1 for e in page["data"]
                      if any(r["term_id"] == "IDPO:0000011" for r in e["regions"]))

print("INVARIANT  pagination is zero-based and page 0 is the first slice")
wide = [e["disprot_id"] for e in search(page_size=6, page=0)["data"]]
narrow = ([e["disprot_id"] for e in search(page_size=3, page=0)["data"]]
          + [e["disprot_id"] for e in search(page_size=3, page=1)["data"]])
report("page 0 of 6 equals pages 0 and 1 of 3", wide, narrow)
report("no entry repeats across the two pages", len(set(narrow)), 6)
# A result small enough to page exhaustively: the two checks above agree with each other even if
# every page started one entry late, so count a whole result set out one entry at a time.
small = search(name="p53", page_size=1)
# Without this line an empty result would satisfy every check below by having nothing to check.
report("the fixture for that has entries to page", small["size"] > 0, True)
# One page sized to the whole result, so the comparison below holds however many there are.
wide_first = [e["disprot_id"]
              for e in search(name="p53", page_size=small["size"], page=0)["data"]]
# Stop at the FIRST empty page: reading past it lets a late page repair a set that was wrong,
# and a walk that repeats one entry and skips another has the same distinct count as a correct
# one. So the sequence is compared, not the set, and nothing after the first gap counts.
by_page, pageno, ran_on = [], 0, False
while pageno < small["size"] + 2:
    got = [e["disprot_id"] for e in search(name="p53", page_size=1, page=pageno)["data"]]
    if not got:
        break
    if len(got) != 1:                       # page_size=1 that serves two is not a 1-entry page
        ran_on = True
    by_page += got
    pageno += 1
report("any page_size=1 page that served more than one entry", ran_on, False)
report("paging a 4-entry result one at a time yields every entry, in the order the wide page "
       "serves them", by_page, wide_first)
report("and the walk ended on an empty page at the declared size, not before or after it",
       pageno, small["size"])
report("the page past the end is empty, not a wrap-around",
       search(name="p53", page_size=1, page=small["size"])["data"], [])

print("INVARIANT  both declared TSV routes answer, with their own column sets")


def tsv(text, label):
    """Header and rows from a raw reader, so a repeated column name is still visible."""
    reader = csv.reader(io.StringIO(text), delimiter="\t")
    header = next(reader, None)
    if header is None:
        raise DisProtError(f"{label}: not even a header row")
    repeated = sorted(c for c, n in collections.Counter(header).items() if n > 1)
    if repeated:
        raise DisProtError(f"{label}: header repeats {repeated}, a row dict would lose a column")
    body = []
    for lineno, r in enumerate(reader, start=2):
        if not r:
            continue
        if len(r) != len(header):
            raise DisProtError(f"{label}: line {lineno} has {len(r)} of {len(header)} fields")
        body.append(dict(zip(header, r)))
    if not body:
        raise DisProtError(f"{label}: a header and no rows — the route answered with nothing")
    return header, body


# Which columns must be there is the invariant; which order they arrive in is an observation.
# The bulk list is the same one the download block indexes by name, so neither side can drift
# into refusing a file the other accepts.
BULK_COLUMNS = ["UniProt ACC", "DisProt ID", "Protein name", "Gene name", "Sequence length",
                "Organism", "NCBI Taxon ID", "Protein Disorder Content", "Region ID",
                "Start", "End", "Term namespace", "Term ID", "Term name", "ECO Term ID",
                "ECO Term name", "PMID", "Region sequence",
                "Alphafold Very Low confidence content", "Obsolete", "Dataset"]
SEARCH_COLUMNS = ["acc", "name", "disorder_content", "organism", "ncbi_taxon_id", "disprot_id",
                  "region_id", "start", "end", "term_namespace", "term", "term_name", "ec",
                  "ec_name", "reference", "region_sequence", "confidence", "obsolete"]

per_entry = fetch(f"{API}/search?release={RELEASE}&acc=P04637&show_obsolete=true"
                  "&format=tsv&page_size=1", "application/octet-stream").decode("utf-8")
sheader, rows = tsv(per_entry, "search TSV")
report("search TSV carries every column it is read by",
       [c for c in SEARCH_COLUMNS if c not in sheader], [])
report("search TSV header, in the order served", sheader, SEARCH_COLUMNS, dated=True)
withdrawn_rows = collections.Counter(r["obsolete"] for r in rows)
report("search TSV marks obsolescence per row, in both directions",
       (withdrawn_rows["true"] > 0, sum(n for v, n in withdrawn_rows.items() if v != "true") > 0),
       (True, True))


def prefixed(value):
    """('pmid', True) only for 'pmid:<something>' — a bare prefix is not a citation."""
    parts = value.split(":", 1)
    return parts[0], len(parts) == 2 and bool(parts[1].strip())


report("every search TSV row carries a prefixed, non-empty source",
       sorted({prefixed(r["reference"]) for r in rows}), [("pmid", True)])
# By region_id, not by position: the server's row order is not something this page claims.
r001 = next((r for r in rows if r["region_id"] == "DP00086r001"), None)
report("the search TSV row for DP00086r001 carries that region's own source",
       r001 and r001["reference"], "pmid:7559631")

bulk = fetch(f"{API}/v2/download?format=tsv&release={RELEASE}",
             "text/tab-separated-values").decode("utf-8")
bheader, brows = tsv(bulk, "bulk TSV")
report("bulk TSV carries every column it is read by",
       [c for c in BULK_COLUMNS if c not in bheader], [])
report("bulk TSV header, in the order served", bheader, BULK_COLUMNS, dated=True)
report("the two TSV routes do not share a column name", set(bheader) & set(sheader), set())
report("bulk default view is all current", set(r["Obsolete"] for r in brows), {"false"})
report("bulk entry count equals the size the release declares",
       len({r["DisProt ID"] for r in brows}), total)
report("no Region ID appears twice in the default view",
       len({(r["DisProt ID"], r["Region ID"]) for r in brows}), len(brows))
# The file is a wider view than the API's default: it ships the release's three ambiguous
# current regions, unmarked, which is where a file-against-API row count goes astray.
bulk_regions = {(r["DisProt ID"], r["Region ID"]) for r in brows}
report("the bulk default view ships DP01618's ambiguous current region",
       ("DP01618", "DP01618r004") in bulk_regions, True)
report("while the record route's default view withholds it",
       "DP01618r004" in {r["region_id"] for r in defaults["DP01618"]["regions"]}, False)
report("and the record route serves it once ambiguity is asked for",
       "DP01618r004" in {r["region_id"] for r in
                         entry("DP01618", show_obsolete=False, show_ambiguous=True)["regions"]},
       True)
# A blank in either of these two breaks the (DisProt ID, Region ID) key every join here uses,
# so those are refused. The evidence and source cells are a measured bound, not a gate: the
# page renders a missing code or source visibly rather than refusing the row, and a row with
# neither is something DisProt could legitimately emit.
report("every bulk row carries the two identifiers its key is made of",
       [c for c in ("DisProt ID", "Region ID") if any(not r[c].strip() for r in brows)], [])
report("bulk rows with a blank evidence or source cell, by column",
       {c: sum(1 for r in brows if not r[c].strip())
        for c in ("Term ID", "ECO Term ID", "ECO Term name", "PMID")},
       {"Term ID": 0, "ECO Term ID": 0, "ECO Term name": 0, "PMID": 0}, dated=True)
# And a blank check is not a value check: this file writes the string N/A where the API serves
# null, so the cell is populated and the name is still missing.
report("bulk rows whose evidence code has the placeholder name N/A",
       sum(1 for r in brows if r["ECO Term name"].strip() == "N/A"), 0, dated=True)

print("INVARIANT  the history download is a wider file, and its two row counts reconcile")
hist = fetch(f"{API}/v2/download?format=tsv&release={RELEASE}&show_obsolete=true",
             "text/tab-separated-values").decode("utf-8")
hheader, hrows = tsv(hist, "history TSV")
hstatus = collections.Counter(r["Obsolete"] for r in hrows)
# The same columns, as a set: the download block reads this file by column name and accepts
# any order, so requiring one here would refuse a file that block would read without trouble.
report("the history download carries the same columns as the default one",
       sorted(hheader), sorted(bheader))
report("and serves them in the same order", hheader == bheader, True, dated=True)
report("history view marks rows both ways",
       (hstatus["true"] > 0, hstatus["false"] > 0), (True, True))
report("its Obsolete=false rows outnumber the whole default view",
       hstatus["false"] > len(brows), True)
outside = {r["DisProt ID"] for r in hrows} - {r["DisProt ID"] for r in brows}
# By region, not by count. Two counts reconciling says nothing about which rows they counted:
# replace one in-release current row in this file with another region of the same entry and
# the arithmetic still balances, while anyone filtering history by release membership gets the
# wrong region back. So compare the keys, and name the first few that differ.
hist_keys = {(r["DisProt ID"], r["Region ID"]) for r in hrows}
report("no (DisProt ID, Region ID) pair repeats in the history view", len(hist_keys), len(hrows))
hist_current = {(r["DisProt ID"], r["Region ID"]) for r in hrows
                if r["Obsolete"] == "false" and r["DisProt ID"] not in outside}
# Which settles the surplus too, and there is no second check of it here: with the key unique
# and these two sets equal, `hstatus["false"] - len(brows)` can only be the outside-entry row
# count, so asserting that as well would be a line that cannot fail. It is below, dated.
report("its current rows for entries the release holds are exactly the default view's rows",
       sorted(hist_current ^ bulk_regions)[:4], [])
report("a Region ID in that file can name an entry other than its row's",
       sum(1 for r in hrows if not r["Region ID"].startswith(r["DisProt ID"])) > 0, True)
report("while the default view has no such row",
       sum(1 for r in brows if not r["Region ID"].startswith(r["DisProt ID"])), 0)

print(f"OBSERVED   release {RELEASE}, read {rec_u['acc']} ({rec_u['disprot_id']})")
report("entries in release", total, 3337, dated=True)
report("entries matching name=p53", small["size"], 4, dated=True)
report("current region rows in the bulk default view", len(brows), 13986, dated=True)
report("TP53 current regions", len(rec_u["regions"]), 63, dated=True)
report("TP53 obsolete regions", rec_u["number_obsolete_regions"], 29, dated=True)
report("TP53 ambiguous regions", rec_u["number_ambiguous_regions"], 7, dated=True)
report("TP53 coverage, current view", round(rec_u["disorder_content"], 4), 0.3766, dated=True)
report("TP53 coverage, both flags on", round(tp53_history["disorder_content"], 4),
       0.9822, dated=True)
report("TP53 regions at four pinned releases",
       [len(by_release[r]["regions"]) for r in ("2016_10", "2020_12", "2024_06", RELEASE)],
       [19, 54, 59, 63], dated=True)
report("DP00080, served by the record route and absent from the index",
       len(dp80["regions"]), 19, dated=True)
report("TP53 coverage, obsolete on and ambiguous off",
       round(entry("P04637", show_obsolete=True, show_ambiguous=False)["disorder_content"], 4),
       0.5140, dated=True)
report("entries holding a disorder-to-order region", hits, 644, dated=True)
report("of the first 10 of those, how many hold it currently", current_holders, 6, dated=True)
# The page's evidence table is a per-code breakdown, so check the breakdown, not the total: 241
# rows under one code would substantiate nothing, and would pass a check on the sum.
weak = collections.Counter(
    r["ECO Term ID"] for r in brows
    if any(w in r["ECO Term name"].lower()
           for w in ("inference", "author statement", "prediction")))
report("current rows whose code names an inference, a statement or a prediction",
       sum(weak.values()), 241, dated=True)
report("and the codes they fall under, row by row", dict(sorted(weak.items())),
       {"ECO:0000302": 34, "ECO:0000305": 16, "ECO:0006216": 9, "ECO:0006218": 91,
        "ECO:0007013": 15, "ECO:0007014": 29, "ECO:0007759": 21, "ECO:0008031": 2,
        "ECO:0008032": 1, "ECO:0008033": 3, "ECO:0008035": 18, "ECO:0008037": 2}, dated=True)
report("how many distinct codes that is", len(weak), 12, dated=True)
prefixes = collections.Counter()
for r in brows:                                  # the same predicate as the search TSV above
    name, has_id = prefixed(r["PMID"])
    prefixes[name if has_id else f"<bare {name or 'empty'}>"] += 1
report("current rows by source prefix", dict(sorted(prefixes.items())),
       {"doi": 3, "mobidb": 20, "pmid": 13963}, dated=True)
report("history view rows, by Obsolete", dict(sorted(hstatus.items())),
       {"false": 14234, "true": 3665}, dated=True)
report("entries in the history view the release does not contain", len(outside), 50, dated=True)
report("current-looking rows those entries contribute",
       hstatus["false"] - len(brows), 248, dated=True)
report("rows whose Region ID names another entry",
       sum(1 for r in hrows if not r["Region ID"].startswith(r["DisProt ID"])), 132, dated=True)

print("PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
PYEOF
python3 disprot_check.py
```

Expected tail, with release `2026_06` current. Four lines above this point print whole column
lists, so the excerpt starts after the last of them and elides the one in the middle:

```text
  ok  bulk default view is all current: {'false'} (expected {'false'})
  ok  bulk entry count equals the size the release declares: 3337 (expected 3337)
  ok  no Region ID appears twice in the default view: 13986 (expected 13986)
  ok  the bulk default view ships DP01618's ambiguous current region: True (expected True)
  ok  while the record route's default view withholds it: False (expected False)
  ok  and the record route serves it once ambiguity is asked for: True (expected True)
  ok  every bulk row carries the two identifiers its key is made of: [] (expected [])
  ok  bulk rows with a blank evidence or source cell, by column: {'Term ID': 0, 'ECO Term ID': 0,
      'ECO Term name': 0, 'PMID': 0} (observed {'Term ID': 0, ...})
  ok  bulk rows whose evidence code has the placeholder name N/A: 0 (observed 0)
INVARIANT  the history download is a wider file, and its two row counts reconcile
  ok  the history download carries the same columns as the default one: [...] (expected [...])
  ok  and serves them in the same order: True (observed True)
  ok  history view marks rows both ways: (True, True) (expected (True, True))
  ok  its Obsolete=false rows outnumber the whole default view: True (expected True)
  ok  no (DisProt ID, Region ID) pair repeats in the history view: 17899 (expected 17899)
  ok  its current rows for entries the release holds are exactly the default view's rows: []
      (expected [])
  ok  a Region ID in that file can name an entry other than its row's: True (expected True)
  ok  while the default view has no such row: 0 (expected 0)
OBSERVED   release 2026_06, read P04637 (DP00086)
  ok  entries in release: 3337 (observed 3337)
  ok  entries matching name=p53: 4 (observed 4)
  ok  current region rows in the bulk default view: 13986 (observed 13986)
  ok  TP53 current regions: 63 (observed 63)
  ok  TP53 obsolete regions: 29 (observed 29)
  ok  TP53 ambiguous regions: 7 (observed 7)
  ok  TP53 coverage, current view: 0.3766 (observed 0.3766)
  ok  TP53 coverage, both flags on: 0.9822 (observed 0.9822)
  ok  TP53 regions at four pinned releases: [19, 54, 59, 63] (observed [19, 54, 59, 63])
  ok  DP00080, served by the record route and absent from the index: 19 (observed 19)
  ok  TP53 coverage, obsolete on and ambiguous off: 0.514 (observed 0.514)
  ok  entries holding a disorder-to-order region: 644 (observed 644)
  ok  of the first 10 of those, how many hold it currently: 6 (observed 6)
  ok  current rows whose code names an inference, a statement or a prediction: 241 (observed 241)
  ok  and the codes they fall under, row by row: {'ECO:0000302': 34, ... 'ECO:0008037': 2}
  ok  how many distinct codes that is: 12 (observed 12)
  ok  current rows by source prefix: {'doi': 3, 'mobidb': 20, 'pmid': 13963} (observed ...)
  ok  history view rows, by Obsolete: {'false': 14234, 'true': 3665} (observed ...)
  ok  entries in the history view the release does not contain: 50 (observed 50)
  ok  current-looking rows those entries contribute: 248 (observed 248)
  ok  rows whose Region ID names another entry: 132 (observed 132)
PASS
```

That run printed 260 `ok` lines and no `FAIL` or `DRIFT`.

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
  `https://github.com/BioComputingUP/idpo` (its `LICENSE` reads "Attribution 4.0
  International"), `https://www.nlm.nih.gov/web_policies.html`
- Current database paper — PMID:41249866, with its correction PMID:42921658
- Manual-curation protocol — PMID:38507044
- Earlier database updates — PMID:37904585, PMID:34850135
- CAID round 2, which assesses predictors against DisProt — PMID:37621223
