---
name: pride
description: Search the PRIDE Archive at EMBL-EBI for public mass-spectrometry proteomics datasets by keyword, organism, tissue, disease, instrument or software — read the free-text sample and data processing protocols, tell COMPLETE from PARTIAL submissions, and download raw, mzML, mzIdentML and search-engine output with checksums.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.4.1
tags: [proteomics, mass-spectrometry, pride, public-data, multi-omics]
covers: [proteomics, proteome, mass spectrometry, phosphoproteomics, lipidomics, immunopeptidomics, LC-MS/MS, shotgun proteomics, data-independent acquisition, TMT, SILAC, label-free, mzML, mzIdentML, mzTab, Orbitrap, timsTOF, MaxQuant, DIA-NN, PXD, ProteomeXchange, liver, heart, blood plasma, kidney, brain, human, mouse, hepatocellular carcinoma, aging]
papers: [PMID:39494541, PMID:34723319, PMID:36370099, PMID:20716697, PMID:40915658]
access: [open]
datasets: ['https://www.ebi.ac.uk/pride/ws/archive/v3/search/projects?keyword=liver&pageSize=1', https://www.ebi.ac.uk/pride/ws/archive/v3/projects/PXD050610, https://www.ebi.ac.uk/pride/ws/archive/v3/projects/PXD074038, https://www.ebi.ac.uk/pride/ws/archive/v3/projects/PXD000001/files/all, https://www.ebi.ac.uk/pride/ws/archive/v3/files/checksum/PXD000001, https://ftp.pride.ebi.ac.uk/pride/data/archive/2026/05/PXD074038/GSTM3_SDRF.sdrf.tsv, https://ftp.pride.ebi.ac.uk/pride/data/archive/2025/03/PXD055605/RC_PPi_01-M838-B04-SM00GR-K-P10187-2.protein.tsv]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-24
  against: PRIDE Archive REST API v3, api-docs info.version 3.0, OpenAPI 3.0.1 / Python 3.14.6 standard library only / curl 8.7.1 / all 11 fenced blocks re-run 2026-12-22 in page order in one directory, plus `## Try it` alone in a fresh mktemp -d — exit 0 in 57 s, every assertion then in it passing. Re-run cold on 2026-12-25 from a fresh clone of the pushed branch in a fresh mktemp -d — exit 0 in 10,732 s (2,588 s on 2026-12-24), 62 of the block's 63 assertions executed and passed (63 counted from its own syntax tree, 60 at module level, 62 the most any run can reach), the embargo half on PXD089337, every printed line reproducing what is recorded below. On the same day blocks 0, 1, 4 and 8 and the download walkthrough (both accessions) were re-run live end to end, all reproducing their recorded output except where this pass changed a printed line or the archive moved a count; audit_listing was re-run one accession per process for the two projects whose printed lines changed, because /files/checksum/PXD055605 had not answered after 36 minutes. Nine of the eleven record an output beside them, and seven of those nine reproduce it byte for byte — including audit_listing and the download walkthrough, which EBI's throughput had prevented from completing on 2026-12-19. Of the other two, the resolver's table differs only where PAD000052's title ends in a space at its 60-character truncation and the page carries no trailing whitespace; and the transfer-roots block records only the first three of the thirteen lines it prints, which match, the rest being commands the prose describes rather than output. Search, facet, archive-scale and protein-index figures are re-stamped to 2026-12-22; measurements carrying an explicit 2026-12-19 date are past readings, not re-taken. Every failure path was mutation-tested by replaying injected 404, 429, 500, 503, HTML-at-200, bare null, bare list, empty-body, refused-connection, short-read and read-timeout responses through the page's own code, with a passing live control beside each — 23 cases on the accession resolver, 11 on the embargo scan, 9 on the checksum parsers, 9 on the protein lookup, 8 on the file classifier, 7 on the file-type assertions, 6 on the listing-completeness assertion, 5 on the published-MD5 assertion and 4 on the search header. A third pass added two guards to the resolver and re-ran its block live — a denial is not issued while PRIDE's own /status is down, and ProteomeCentral naming PRIDE as host against a PRIDE 404 is reported as the disagreement it is rather than as a public dataset; 6 further cases, 4 mutations and 2 controls. A second pass on 2026-12-19 added a positive control to the embargo scan and scaled the filter-count tolerance, each mutation-tested in both directions — 10 further cases on the embargo scan, including the uniform NOT_FOUND that passed before the control existed, and 6 on the filter counts. A fourth pass on 2026-12-22 re-reproduced each of the four defects this page was corrected for against the pre-fix text and re-tested every guard that fixed them in both directions — 28 further cases on the resolver (20 injected failures, 8 live controls), 10 on the file classifier, 10 on the PXD000001 omission set across both versions, 11 on the embargo scan including five shapes of unreadable band, 8 on the listing-completeness assertion replayed from the real 8,741-record response, and 2 that hand each example project the other's record and require the block to notice. The same pass added two guards, each mutation-tested in both directions — the download loop now retries a refused connection or a short read, re-raises an HTTP status as itself rather than retrying it, and keeps the MD5 check outside the retry, in 9 cases; and facets() refuses a body that is not a JSON object, in 8 cases. One mutation is NOT caught and is recorded rather than patched over — dropping interior names from /files/all and /files/count together, with the project directory left intact, satisfies check 9, because the converse of its directory reconciliation cannot be asserted on an archive where PXD000001 legitimately has more files on disk than in its index. A fifth pass on 2026-12-24 answered an external review; all 15 wrong answers were re-reproduced against the pre-fix text, replayed through the page's own functions from bodies captured live that day, then re-tested in BOTH directions with the accept case first — 48 cases, 25 accepting and 23 refusing. Accepting - five real project records spanning PXD, PRD and PAD and 2012 to 2026, an accession differing only in case, PROXI records from iProX, MassIVE and jPOST, the embargoed and never-issued states, the three example projects' file classifications, two real checksum manifests, an upper-case digest, a zero-byte manifest for an accession PRIDE does not hold, the real PXD000001 index-versus-manifest report, a protein record reached through a SECONDARY accession, a legitimately empty protein index, a real 404 beside a working control, and a download with and without a Content-Length. Refusing - a 200 carrying {} or an error envelope or another project's record, a PROXI 200 whose identifiers name another accession, a 32-character non-hexadecimal digest, an index listing files beside a zero-byte manifest, a 404 whose path names another route, a control serving HTML at 200, the control's own 404, a record for another protein, a project list padded with copies of one id, and an unsolicited 206 fragment. Three arithmetic conflicts were settled by measurement - PXD000004 has 31 indexed files, not thirty; the Try it block holds 63 checks of which at most 62 execute in any one run because the embargo check splits two against one across its branches; and the 360-project claim is WITHDRAWN rather than reconciled, because its stated total and its stated composition disagreed and a re-run was impossible in the window - a single 100-record /search/projects page did not answer inside 240 s filtered or 200 s unfiltered. Six over-eager guards were fixed in the accept direction rather than loosened by removal - URL-escaped directory hrefs are now decoded, a RESULT bucket spelled as zero is read as a count, a real narrowing is reported instead of floored, the unfiltered total is re-read beside the filtered ones instead of compared against a minutes-old reading, and the two refusals whose valid population is unmeasured now state the bound they rest on instead of asserting a cause. Check 9 no longer claims completeness - it reports the difference between the project directory and the index, which was empty in both directions on 2026-12-24 on the same 8,741 names, and asserts only the tail page the DIRECTORY's extent implies, replacing a loop that walked backward past an empty page and took an earlier one as the tail. A sixth pass on 2026-12-24 re-measured each figure live. The AFFINITY claim was WRONG - that tier has its own search index, and absences about it now name their route. facets() now requires every VALUE to be a term-count mapping, an error envelope being JSON too - 8 cases, accepts first. Both /projects 404 assertions now read the body for PRIDE's own sentence AND the accession, matching the protein control - 9 cases. The embargo scan's PRIVATE-collapse hole was reproduced through its own check 14, which reported an empty band over 60 accessions 31 of which answered PRIVATE live; it is STATED as a bound. Each method sits beside its code.
  executed: 11
  unverified: 0
---
# PRIDE Archive

PRIDE (EMBL-EBI) is the largest public repository of mass-spectrometry proteomics
data and the founding member of ProteomeXchange. On 2026-12-24 it held **43,471
projects and 3,974,436 files across 5,918 organisms** — raw spectra, processed
identifications, and the methods text that came with them.

No account, no API key, no licence click-through. Everything below reads a public
endpoint.

The skill is about four decisions, in this order, because getting them wrong in
order wastes the most time:

1. **Is the accession even in PRIDE — and released?** Roughly half of current
   ProteomeXchange accessions are held elsewhere, and PRIDE returns the same 404 for
   a wrong repository, an embargoed dataset and an accession that never existed.
2. **Is the dataset comparable to your experiment?** That lives in two free-text
   protocol fields, not in the structured metadata.
3. **Does it contain processed identifications, or only raw spectra?** That is
   `submissionType`, and it decides whether you can use the data this week or need
   to re-search it from scratch.
4. **Did you get all the files?** The file index is not the same thing as the
   project directory, and only the checksum manifest tells you the difference.

## First — check PRIDE actually holds the accession

A `PXD` accession in a paper does **not** mean the data is in PRIDE. ProteomeXchange
mints `PXD` accessions for all its partner repositories, and PRIDE's API returns a
flat 404 for the ones it does not host — with the message *"The project accession is
not in the database"*, which reads like a bad accession rather than a wrong
repository.

Of the **400 most recently announced ProteomeXchange datasets on 2026-08-17, only 201
were PRIDE-held.** The rest were iProX (140), MassIVE (33), jPOST (23) and
PanoramaPublic (3); six drawn from that group were checked individually and all six
404 in the PRIDE v3 API.

**PRIDE's 404 has three different meanings and does not distinguish them.** Wrong
repository, embargoed-in-PRIDE, and never-issued all return HTTP 404 with the same
body. Verified 2026-08-18: `PXD082740` (a PRIDE submission still under embargo),
`PXD082693` (iProX-held and public) and `PXD999999999` (never issued) are
indistinguishable from `/projects/{accession}` alone. Treating that 404 as "bad
accession" tells an author their own valid accession is wrong.

Two endpoints resolve it, and the **order matters**. PRIDE's own
`/status/{accession}` answers `PRIVATE` for a PRIDE-held embargoed accession and
`NOT_FOUND` for anything it does not hold, in under a second — so ask it first, and
it alone settles the PRIDE-held cases. ProteomeCentral's PROXI 404 **body** then
carries an `error_code` and a `repository`, which attributes whatever PRIDE does not
hold. Asking PROXI first makes the whole resolution depend on a second organisation's
uptime for an answer PRIDE already has. Resolve, then decide where to go:

```python
import json, urllib.error, urllib.request

V3 = "https://www.ebi.ac.uk/pride/ws/archive/v3"
PROXI = "https://proteomecentral.proteomexchange.org/api/proxi/v0.1/datasets"
PRIDE_STATUS = {"PUBLIC", "PRIVATE", "NOT_FOUND"}       # everything /status may say
# Fields a project record always carries. Measured 2026-12-24 on PXD050610, PXD074038,
# PXD000001, PXD055605, PRD000749 and PAD000052 — 2012 to 2026, all three accession
# prefixes and all four submission types: every one returns all three, non-empty.
RECORD_FIELDS = ("accession", "submissionType", "publicationDate")

def fetch(url, timeout):
    """(code, body, failure) — `code` is None when there was no answer at all.

    An HTTP error IS an answer: PROXI puts its `error_code` in the 404 body, so the
    body has to survive a non-200 status. A timeout, a DNS failure, a refused
    connection or a reset is NOT an answer, and keeping those two apart is the whole
    job here. Collapse them and an outage becomes a claim about the accession.
    """
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return r.status, r.read(), None
    except urllib.error.HTTPError as e:
        return e.code, e.read(), None
    except Exception as e:                  # URLError, TimeoutError, reset, bad TLS
        return None, b"", f"{type(e).__name__}: {e}"

def json_object(body):
    """The body as a JSON object, or None if it is not one.

    HTML, a bare `null`, a list and a truncated response all return None rather
    than raising a JSONDecodeError out of the resolver or an AttributeError one
    line later. `null` is the nasty one: it parses, and then it has no `.get`.
    """
    try:
        value = json.loads(body)
    except ValueError:
        return None
    return value if isinstance(value, dict) else None

def is_project_record(rec, accession):
    """Does this body identify itself as the record for the accession that was asked for?

    A 200 is not an answer about a dataset until the body says WHICH dataset. `{}`,
    `{"error_code": "BackendUnavailable"}` and another project's record are all JSON
    objects, and all three used to come back as `('PRIDE', 'public', <whatever title
    arrived>)` — no title, or somebody else's, under the requested accession. Check the
    VALUE: the record must name the accession and carry what a real record carries.
    """
    if not all(rec.get(f) for f in RECORD_FIELDS):
        return False
    return str(rec["accession"]).strip().upper() == accession.strip().upper()

def where_is(accession):
    """Resolve an accession to (repository, state, note).

    `state` is one of four words: public, embargoed, never issued, unresolved.
    PRIDE's 404 is identical for an embargoed dataset, one held elsewhere, and an
    accession that was never issued. PRIDE's own /status separates PRIDE-held from
    not-PRIDE-held and answers in under a second, so it is asked FIRST;
    ProteomeCentral then attributes whatever PRIDE does not hold.

    Every definite answer rests on a successful request that said so. A failed
    request is never evidence: `never issued` needs PROXI's NoSuchIdentifier in a
    404, not in a 503, and a 200 that is not a dataset record is an outage rather
    than a dataset held nowhere. Everything else is `unresolved` — not knowing and
    knowing there is nothing are different answers, and only one of them tells an
    author to go and correct a valid accession.
    """
    code, body, failure = fetch(f"{V3}/projects/{accession}", 60)
    if failure:
        return "?", "unresolved", f"PRIDE /projects did not answer ({failure})"
    if code == 200:
        rec = json_object(body)
        if rec is None:
            return "?", "unresolved", "PRIDE /projects 200 with a non-JSON body"
        if not is_project_record(rec, accession):
            return ("?", "unresolved",
                    f"PRIDE /projects 200 that is not {accession}'s record "
                    f"(accession={rec.get('accession')!r}) — an error envelope or another project")
        return "PRIDE", "public", (rec.get("title") or "")[:60]
    if code != 404:
        return "?", "unresolved", f"PRIDE /projects HTTP {code}"

    # PRIDE's own answer, before anyone else's. Only the three documented words
    # count as an answer; an error page is not a quieter way of saying NOT_FOUND.
    code, body, failure = fetch(f"{V3}/status/{accession}", 30)
    status = body.decode(errors="replace").strip() if code == 200 else None
    if status not in PRIDE_STATUS:
        status = None
    note = f"PRIDE /status={status}" if status else "PRIDE /status unavailable"
    if status == "PRIVATE":
        return "PRIDE", "embargoed", "/status=PRIVATE — accession is valid, data not yet released"
    if status == "PUBLIC":
        # /projects 404 and /status PUBLIC cannot both be true. Report the
        # contradiction; do not pick whichever endpoint answered second.
        return "PRIDE", "unresolved", "/projects 404 but /status=PUBLIC — PRIDE disagrees with itself"

    code, body, failure = fetch(f"{PROXI}/{accession}", 90)
    if failure:
        return "?", "unresolved", f"ProteomeCentral did not answer ({failure}); {note}"
    px = json_object(body)
    if px is None:
        return "?", "unresolved", f"ProteomeCentral HTTP {code}, body is not a JSON object; {note}"
    if code == 404:
        err = px.get("error_code")          # the 404 BODY is the answer, not the code
        if err == "DatasetNotYetReleased":
            return (px.get("repository") or "?", "embargoed",
                    "accession is valid — data embargoed, not yet released")
        if err == "NoSuchIdentifier":
            # The only state that tells an author to go and correct something, so it
            # is the one that must not rest on a single instrument. ProteomeCentral
            # mints the accessions and is the authority on whether one was reserved —
            # PRIDE's NOT_FOUND cannot corroborate it, because NOT_FOUND covers "held
            # elsewhere" too. What PRIDE's answer does establish is that the endpoint
            # was up: by this point a PRIDE-held accession has already returned, so a
            # working /status can only have said NOT_FOUND, and `status is None` means
            # it failed. Do not deny an accession with half the resolution missing.
            if status is None:
                return ("?", "unresolved",
                        "ProteomeCentral says NoSuchIdentifier, but PRIDE /status did "
                        "not answer — one endpoint is not enough to deny an accession")
            return "none", "never issued", (px.get("description") or "no record")[:70]
        return "?", "unresolved", f"ProteomeCentral 404, error_code={err!r}; {note}"
    if code != 200:
        # A 429 or a 503 can carry an error_code too, and it means the request
        # failed — not that the identifier was never reserved.
        return ("?", "unresolved",
                f"ProteomeCentral HTTP {code}; error_code={px.get('error_code')!r} "
                f"not trusted on a failed request; {note}")

    summary = px.get("datasetSummary")
    if not isinstance(summary, dict) or not summary.get("hostingRepository"):
        return "?", "unresolved", f"ProteomeCentral 200 without a hostingRepository; {note}"
    # ...and the record has to name the accession that was asked for. A PROXI dataset
    # record carries it in `identifiers`, as the ProteomeXchange accession number —
    # measured 2026-12-24 on the iProX, MassIVE and jPOST records below. An error
    # envelope carrying a hostingRepository does not, and a record for another
    # accession names that one: the same wrong answer as the PRIDE branch above.
    named = {str(i.get("value") or "").strip().upper()
             for i in (px.get("identifiers") or []) if isinstance(i, dict)}
    if accession.strip().upper() not in named:
        return ("?", "unresolved",
                f"ProteomeCentral 200 whose identifiers do not name {accession} "
                f"({sorted(named)[:3]}); {note}")
    repo = str(summary["hostingRepository"])
    if repo.upper() == "PRIDE":
        # The mirror of the /status=PUBLIC case above. Control only reaches here after
        # PRIDE's /projects 404'd and its /status did not say PRIVATE, so a third party
        # attributing the dataset to PRIDE contradicts PRIDE's own two endpoints. A
        # public PRIDE dataset returned from the first request; this is a disagreement
        # about who holds the data, and reporting it as "public at PRIDE" sends the
        # reader to fetch something PRIDE says it does not have.
        return ("PRIDE", "unresolved",
                f"ProteomeCentral attributes this to PRIDE, but PRIDE's /projects 404s; {note}")
    link = next((l["value"] for l in (px.get("fullDatasetLinks") or [])
                 if isinstance(l, dict) and "URI" in (l.get("name") or "")), "")
    return repo, "public", (px.get("title") or "")[:34] + ("  " + link if link else "")

for acc in ["PXD050610", "PXD074038", "PAD000052", "PXD082693", "PXD073836",
            "PXD067722", "PXD082740", "PXD082748", "PXD999999999"]:
    repo, state, note = where_is(acc)
    print(f"  {acc:<14} {repo:<9} {state:<12} {note[:78]}")
```

```
  PXD050610      PRIDE     public       The Human Cardiac “Age-OME”: Age-specific changes in myocard
  PXD074038      PRIDE     public       Mass Spectrometric Profiling of hepatic GSTM3 - co-immunopre
  PAD000052      PRIDE     public       Plasma proteomics defines two reproducible subphenotypes of
  PXD082693      iProX     public       Tracing the evolutionary trajector  http://www.iprox.org/page/project.html?id=
  PXD073836      MassIVE   public       A multi-omics approach reveals spe  http://massive.ucsd.edu/ProteoSAFe/dataset
  PXD067722      jPOST     public       Nectin-4 is an entry receptor for   https://repository.jpostdb.org/entry/JPST0
  PXD082740      PRIDE     embargoed    /status=PRIVATE — accession is valid, data not yet released
  PXD082748      jPOST     embargoed    accession is valid — data embargoed, not yet released
  PXD999999999   none      never issued Identifier PXD999999999 has not yet been reserved for use by any repos
```

The two embargoed rows are the ones worth having. `PXD082740` and `PXD082748` are
real reserved accessions whose data has not been released; a resolver that reports
them as "no such accession" sends the reader to correct something that is already
correct. They will flip to `public` when their submitters release them — that is the
point of the state, not a defect in the example. Of the 47 accessions
`PXD082700`–`PXD082746` on 2026-08-18, **45 were embargoed** (31 at PRIDE, 9 iProX,
5 MassIVE) and none were unissued, so the band immediately below the newest public
accession is almost entirely embargoed rather than empty.

**`unresolved` exists because the other three states are claims, and a failed
request is not evidence for any of them.** `public`, `embargoed` and `never issued`
are each returned only on a *successful* request that said so. Everything else
resolves to `unresolved`, carrying what PRIDE's own `/status` managed to say, so the
caller can see how far the resolution got. Each row below was a way this resolver
previously manufactured a definite answer out of a failure, and each was re-checked
on 2026-12-19 by replaying the injected response through `where_is` and reading what
came back:

| injected | before | now |
|---|---|---|
| PRIDE `/projects` `200` with `{}` or an error envelope | `('PRIDE', 'public', '')` | `unresolved` |
| PRIDE `/projects` `200` carrying **another project's** record | that project's title under the requested accession | `unresolved`, naming the accession that arrived |
| PROXI `200` naming another repository but **identifying another accession** | `(<repo>, 'public', …)` | `unresolved` |
| PROXI `500`/`503`/`429` carrying `NoSuchIdentifier` | `never issued` | `unresolved` |
| PROXI `200` with `{}` or with an error envelope | `('?', 'public', '')` | `unresolved` |
| PROXI `200` with an HTML error page | `JSONDecodeError` escapes | `unresolved` |
| PROXI `404` with the body `null` | `AttributeError` escapes | `unresolved` |
| a read timeout on PROXI | `TimeoutError` escapes | `unresolved` |
| `/projects` 404 while `/status` says `PUBLIC` | `never issued` | `unresolved`, naming the contradiction |
| PROXI `NoSuchIdentifier` while PRIDE's `/status` did not answer | `never issued` | `unresolved` |
| PROXI naming **PRIDE** as host while `/projects` 404s | `('PRIDE', 'public', …)` | `unresolved`, naming the disagreement |

The error code is checked against the HTTP status that carried it, because an
`error_code` in a `503` means the request failed — not that the identifier was never
reserved. And an unparsed body is never read as a missing field: `{}`, `null` and an
HTML gateway page used to arrive as "ProteomeCentral has no record", which is a claim
about the accession assembled out of a claim about the network.

**`never issued` additionally requires that PRIDE's own `/status` answered — and the
reason is not that the two sources agree.** They cannot: PRIDE's `NOT_FOUND` covers
*held by another repository* as well as *never issued*, which is the ambiguity this
whole section exists to describe, so it corroborates nothing on its own. What a
`/status` answer establishes is that the endpoint was up. By the time the resolver
reaches ProteomeCentral, a PRIDE-held accession has already returned, so a working
`/status` can only have said `NOT_FOUND`; if it said nothing at all, half the
resolution is missing. Denying somebody's accession is the strongest claim this
function makes and the only one that sends an author to change something, so it is the
one claim that does not get made with an instrument down.

**And the attribution is checked against PRIDE's own answer.** If ProteomeCentral
returns a dataset record naming **PRIDE** as the hosting repository, while PRIDE's
`/projects` has 404'd and its `/status` has not said `PRIVATE`, those are two parties
disagreeing about who holds the data — not a public PRIDE dataset. A public PRIDE
dataset returns from the very first request. This is the mirror of the `/status=PUBLIC`
row above, and reporting it as `('PRIDE', 'public', …)` would send a reader to fetch
something PRIDE says it does not have.

With ProteomeCentral forced to `503` and again unreachable, `PXD082740` still resolves
as PRIDE-held and embargoed, because `/status` is consulted before ProteomeCentral
rather than after it, and `PXD999999999` reports `unresolved` rather than denying the
accession exists. Telling an author their valid accession was never issued, on the
strength of a third-party outage, is the failure this ordering removes.

`MSV…` (MassIVE), `JPST…` (jPOST) and `IPX…` (iProX) native accessions are never in
PRIDE, and PROXI does not index them either — `MSV000078568` returns
`NoSuchIdentifier`, so a native accession reads as "never issued" here. Convert it at
its own repository first. `PAD…` (affinity) and `PRD…` (legacy PRIDE) accessions
*are* PRIDE-held and resolve normally, even though they are not `PXD…`.

The search below only ever sees PRIDE-held, released projects, so a literature survey
built on PRIDE search alone systematically misses half the field.

## Searching

One endpoint. `keyword` is the free-text term, `filter` narrows on controlled fields.

```bash
curl -s -D - -o /dev/null \
  "https://www.ebi.ac.uk/pride/ws/archive/v3/search/projects?keyword=liver&pageSize=1" \
  | grep -i total_records
# total_records: 2431        # observed 2026-12-24
```

That `grep` is not decoration. **The body is a bare JSON list with no hit count, no
page count and no next link in it — the total is only in the `total_records` response
header.** Code that reads the body alone cannot tell 100 results from 40,000, and
`len(response)` is the page size, never the answer.

```python
import json, urllib.parse, urllib.request

V3 = "https://www.ebi.ac.uk/pride/ws/archive/v3"

def search(keyword="", filters=(), page=0, page_size=25,
           sort_field="submissionDate", direction="DESC"):
    """Search PRIDE projects. Returns (records, total_hits).

    total_hits comes from the `total_records` RESPONSE HEADER — the body is a
    bare JSON list with no count and no next-page link in it.

    Raises if that header is missing. `headers.get("total_records", 0)` would turn
    its disappearance into a hit count of zero, which is the one answer a search
    must never invent: "no project matches this keyword" is a statement about the
    archive, and a missing header is a statement about the response.
    """
    q = urllib.parse.urlencode({
        "keyword": keyword,
        "filter": ",".join(filters),
        "pageSize": min(page_size, 100),          # 100 is the server's ceiling
        "page": page,                             # 0-indexed
        "sortFields": sort_field,
        "sortDirection": direction,
    })
    with urllib.request.urlopen(f"{V3}/search/projects?{q}", timeout=60) as r:
        records, total = json.loads(r.read()), r.headers.get("total_records")
    if total is None:
        raise RuntimeError("no total_records header — the count lives only there, so "
                           "this response carries no hit count at all; do not read it as 0")
    if not isinstance(records, list):
        # The body of this endpoint is a bare LIST — asserted live in `## Try it`. An
        # object arriving here with `total_records: 0` is indistinguishable from a real
        # zero-hit search once `len()` is taken of it, and `{}` has length 0.
        raise RuntimeError(f"/search/projects returned {type(records).__name__}, not the "
                           f"bare list this endpoint returns — not an empty result set")
    return records, int(total)

hits, total = search("liver", ["organisms==Homo sapiens (human)",
                               "submissionType==COMPLETE"], page_size=5)
print(f"{total} matching projects; showing {len(hits)}")
for h in hits:
    print(f"  {h['accession']}  {h['submissionType']:<8} {h['publicationDate']}  "
          f"{h['title'][:58]}")

# The trap: a misspelled filter FIELD is silently ignored, not rejected.
for f in ["organisms==Homo sapiens (human)", "organism==Homo sapiens (human)"]:
    _, n = search("liver", [f], page_size=1)
    print(f"  filter {f!r:<38} -> {n} hits")
```

```
167 matching projects; showing 5
  PXD079508  COMPLETE 2026-10-26  Optimised haemoglobin depletion improves clinical proteomi
  PXD078552  COMPLETE 2026-09-07  Deuterium oxide labeling methods for bulk and single muscl
  PXD077494  COMPLETE 2026-09-14  Human Muscle protein responses to exercise during low carb
  PXD076381  COMPLETE 2026-11-04  Proteomic Profiling of Chondrocytes Secretome post-exposur
  PXD076274  COMPLETE 2026-11-04  Proteomic Profiling of Chondrocytes Secretome post-exposur
  filter 'organisms==Homo sapiens (human)'      -> 1066 hits
  filter 'organism==Homo sapiens (human)'       -> 2431 hits
```

Three behaviours that will bite:

- **A wrong filter field name is silently ignored.** `organism==` (singular) returns
  2431 — the *unfiltered* count — where `organisms==` returns 1066. No 400, no warning,
  no error key. You get every project in the keyword result and believe you filtered
  to human. Assert that a filter reduced the count before trusting it.
- **`pageSize` is capped at 100 server-side.** Asking for 1000 returns 100, again with
  no indication that it truncated. Page with `page=0,1,2,…` until you have
  `total_records` rows.
- **`page` is 0-indexed**, and a page past the end returns `[]` with HTTP 200.

### `keyword` searches the protocols, which is the point

`keyword` is matched across the accession, the title, the people **and both free-text
protocol fields** — and every record carries a `highlights` object naming the field
that matched, with the matching snippet in `<em>` tags. Re-measured 2026-12-19, hits
and keys both read off the live response (`prideArchiveType` is on every hit and is
omitted from the key column):

| keyword | hits | `highlights` keys on the top hit |
|---|---|---|
| `PXD050610` | 1 | `accession`, `id`, `projectFileNames` — exact match |
| `Age-OME` | 1 | `references`, `title` |
| `QSonica` | 163 | `sampleProcessingProtocol` — a sonicator brand |
| `deoxycholate` | 2458 | `sampleProcessingProtocol` — a lysis detergent |
| `ThermoRawFileParser` | 67 | `dataProcessingProtocol` — a conversion tool |
| `Malecki` | 6 | `labPIs` |
| `GSE263566` | 0 | no hits — linked accessions are **not** indexed |

The `highlights` value for `keyword=QSonica`, verbatim from `PXD084949` — which was
the first hit on 2026-12-19, not a fixed property of the query, so check the
accession before comparing:

    {"sampleProcessingProtocol": ["Lysate from Mtb-infected or mock-infected cells
      was sonicated using a Q500 ultrasonic bath sonicator (<em>Qsonica</em>) in five
      30-second pulses at an amplitude of 60%, cleared by centrifugation at 16,000 x
      g for"], "prideArchiveType": ["<em>MS</em>"]}

Two things that output shows. The snippet is **truncated mid-sentence** — it is a
highlight fragment, not the field, so read `sampleProcessingProtocol` itself before
quoting anything. And the match is **case-insensitive**: the indexed text reads
`Qsonica` where the query said `QSonica`.

`prideArchiveType` appears alongside the real match on every hit and is noise here;
the keys worth reading are the protocol fields, the title and `labPIs`.

So you can search on method — a lysis buffer, an enzyme, a search-engine version, an
instrument brand — which no structured field exposes, and `highlights` tells you
whether the hit came from the methods or merely from a title. That is the most useful
thing this endpoint does and it is invisible from the field list.

**Do not stack words into `keyword`.** Multi-word behaviour is unstable to the point
of being unusable: on 2026-12-19 `liver phosphoproteomics` returned 6 hits and
`phosphoproteomics liver` returned 2, where `liver` alone returned 2,397 and
`phosphoproteomics` alone 1,767. Word order changing the count is proof this is not a
boolean AND. Put one term in `keyword` and express everything else as a `filter` —
`keyword=liver` with `filter=keywords==Phosphoproteomics` returned 50, and
`keyword=phosphoproteomics` with `filter=organismsPart==Liver` returned 70.

### Get the filter vocabulary from the facets, never from memory

Filter values must match the indexed term. They are matched case-insensitively but
they are **not substrings** — with `keyword=liver` on 2026-12-19,
`organisms==Homo sapiens` matched the **2** projects whose organism string is
literally that, not the **1,041** labelled `Homo sapiens (human)`. Read the
vocabulary off `/facet/projects`, which also gives you the size of each slice before
you commit to it:

```python
import json, textwrap, urllib.parse, urllib.request

V3 = "https://www.ebi.ac.uk/pride/ws/archive/v3"

def facets(keyword="", filters=(), n=10):
    """Every facet dimension for this query, as {dimension: {value: count}}.

    The guard below is one layer up from the missing-dimension guard in the loop. A bare
    `[]`, a bare `null` or an HTML error page at 200 all make every `dim not in f` test true,
    so the loop would print six NOT IN THIS RESPONSE lines and read as a fact about them. But `{"error": "index failed"}` IS a JSON object,
    so being one is not enough: every VALUE has to be a term->count mapping. Measured
    2026-12-24 over three live responses — 23 dimensions each, every value an object, every
    count an int, a zero-hit keyword returning all 23 as EMPTY objects. So an empty
    dimension is an answer; a string, a number or a list is not.
    """
    q = urllib.parse.urlencode({"keyword": keyword, "filter": ",".join(filters),
                                "facetPageSize": n})
    with urllib.request.urlopen(f"{V3}/facet/projects?{q}", timeout=90) as r:
        body = r.read()
    try:
        data = json.loads(body)
    except ValueError:
        data = None
    if not isinstance(data, dict):
        raise RuntimeError(f"/facet/projects?{q}: body is not a JSON object "
                           f"({body[:80]!r}) — an error page, not an empty facet set")
    bad = sorted(k for k, v in data.items() if not isinstance(v, dict))
    if bad:
        raise RuntimeError(f"/facet/projects?{q}: {bad} carry no term counts "
                           f"({body[:80]!r}) — an error body, not a facet set")
    return data

f = facets("phosphoproteomics", n=6)
print(textwrap.fill("facet dimensions: " + ", ".join(sorted(f)), 79))
print()
for dim in ("submissionType", "organisms", "instruments", "experimentTypes",
            "otherOmicsLinks", "diseases"):
    if dim not in f:          # a dimension the response omits is not a dimension with
        print(f"{dim + ':':<18}NOT IN THIS RESPONSE")     # no values; do not print it
        continue                                         # as though the facet were empty
    items = sorted(f[dim].items(), key=lambda kv: -kv[1])[:3]
    print(f"{dim + ':':<18}" + " · ".join(f"{name} {count}" for name, count in items))
```

Observed 2026-12-22 for `keyword=phosphoproteomics` — printed verbatim, including the
facet terms in full, because the indexed term is what a `filter` has to match and an
abbreviation of it matches nothing:

```
facet dimensions: additionalAttributes, allCountries, diseases,
experimentTypes, experimentalFactors, instruments, keywords, organisms,
organismsPart, otherOmicsLinks, projectTags, publicationDate,
qcAcquisitionMethods, qcAvailable, qcMs1Spectra, qcMs2Resolutions,
qcMs2Spectra, qcRunDuration, quantificationMethods, softwares, submissionDate,
submissionType, updatedDate

submissionType:   PARTIAL 1450 · COMPLETE 309 · PRIDE 9
organisms:        Homo sapiens (human) 986 · Mus musculus (mouse) 389 · Mus musculus 81
instruments:      Q Exactive 448 · Orbitrap Fusion Lumos 281 · Q Exactive HF 234
experimentTypes:  Shotgun proteomics 1097 · Bottom-up proteomics 380 · Data-dependent acquisition 223
otherOmicsLinks:  NONE 1122 · PRIDE 483 · GEO 147
diseases:         Normal 120 · Breast cancer 65 · Acute leukemia 60
```

`Mus musculus (mouse)` and a bare `Mus musculus` are two separate terms with two
separate counts, which is the clearest illustration on this page of why the
vocabulary has to be read off the facets rather than typed from memory.

Most dimensions in that list are valid `filter` fields. The two date facets take a
year. The six `qc…` dimensions are newer than the rest of this page and they do not
all behave alike: `qcAvailable` and the two categorical ones filter normally, but the
value must be the indexed term rather than a boolean — `qcAvailable==Run QC available`
returns 470 where `qcAvailable==true` returns 0. The three numeric range facets
(`qcMs1Spectra`, `qcMs2Spectra`, `qcRunDuration`) report a `min`/`max`/`count` summary
instead of terms, and passing one as a `filter` is the one case that answers **HTTP
500** rather than being silently ignored. `otherOmicsLinks==GEO` is how you find the
datasets with a paired transcriptomics series — you cannot get there by searching for
the GSE accession.

## Triage before you download anything

Both of the fields that decide whether a dataset is usable are easy to skip. Read
them together, per project, before a single byte moves.

**`submissionType` decides whether processed results exist.** PRIDE distinguishes:

| value | accession prefix | what the submitter deposited | what you can do with it |
|---|---|---|---|
| `COMPLETE` | `PXD` | raw + peak lists + identifications in a result format | load the identifications directly |
| `PARTIAL` | `PXD` | raw + whatever the search engine emitted | parse the submitter's own search output; re-search from raw only if there is none |
| `PRIDE` | `PRD` | legacy pre-2012 PRIDE XML submissions | historical; expect no modern format |
| `AFFINITY` | `PAD` | affinity proteomics (Olink, SomaScan), not mass spectrometry | different assay entirely |

**Not every PRIDE accession starts with `PXD`.** The legacy and affinity tiers use
their own prefixes — `PRD000749` and `PAD000052` are both PRIDE-held and resolve
through every endpoint below, but neither is registered with ProteomeXchange, so
PROXI returns `NoSuchIdentifier` for them. Regex-validating input as `^PXD\d+$`
silently rejects both.

**`AFFINITY` has left the main search index for one of its own — so search the right
index, do not enumerate accessions by hand.** Measured 2026-12-24 **on
`/search/projects`**: `filter=submissionType==AFFINITY` and `keyword=PAD000052` each
return `total_records: 0`, and the unfiltered `submissionType` facet reads
`COMPLETE 7229 · PRIDE 524 · PARTIAL 35690` — **no `AFFINITY` bucket**. All three
zeros are facts about that one route. Both queries work on
**`/pride-ap/search/projects`**, where PRIDE serves the affinity tier:
`keyword=PAD000052` → `total_records: 1` and the `PAD000052` record;
`filter=submissionType==AFFINITY&pageSize=5` → `total_records: 49`, `PAD000085` first.
Unfiltered it also reads 49, and the filter is applied rather than ignored —
`==COMPLETE` and `==PARTIAL` each return 0 there while a misspelled `submissionTypo==`
returns all 49 — so it holds 49 projects, all `AFFINITY`, up from 30 on 2026-08-18. It
has **no facet route**: `/pride-ap/facet/projects` 404s with a 188-byte Spring error
body, so affinity filter values come off the records instead.

**`PARTIAL` is the common case, by a wide margin.** For `keyword=liver` on
2026-08-18: PARTIAL 1792, COMPLETE 385, PRIDE 15, AFFINITY 1. A pipeline that assumes
a **PSI standard result format** exists will find none on four datasets in five, so
filter for `submissionType==COMPLETE` up front when your code parses mzIdentML or
mzTab. That is not the same as assuming no identifications exist — see *A PARTIAL
submission is not an unidentified one* below, which is the correction that matters
most on this page: the usual cost of a PARTIAL is parsing somebody else's format,
not re-searching their raw files.

**The two protocol fields are the methods section**, and they carry detail the
structured metadata does not. For the dataset below, the CV-declared software is
`DIA-NN` while the protocol says `DIA-NN(version 1.7)` — the version, the FDR
threshold, the FASTA and its download date exist only in the free text. Whether a
dataset is comparable to yours is almost always a question about that text.

```python
import json, textwrap, urllib.request

V3 = "https://www.ebi.ac.uk/pride/ws/archive/v3"

# Terms worth pulling out of the free-text protocols, because they decide
# comparability. Extend these lists for your own field.
PROBES = {
    "enzyme":     ["trypsin", "lys-c", "lysc", "chymotrypsin", "glu-c", "asp-n",
                   "elastase", "pepsin", "no enzyme", "non-specific"],
    "labelling":  ["tmt", "itraq", "silac", "dimethyl", "label-free", "label free",
                   "spike-in", "iodotmt", "tmtpro"],
    "acquisition": ["dia", "data-independent", "dda", "data-dependent", "prm",
                    "srm", "mrm", "swath", "parallel reaction monitoring"],
    "engine":     ["maxquant", "dia-nn", "diann", "spectronaut", "proteome discoverer",
                   "fragpipe", "msfragger", "comet", "mascot", "sequest", "andromeda",
                   "peaks", "skyline", "msgf", "openms", "alphapept"],
    "enrichment": ["phospho", "tio2", "immobilized metal", "imac", "acetyl",
                   "ubiquitin", "diglycine", "glyco", "lectin", "exosome",
                   "immunoprecipit", "biotin", "apex", "turboid"],
}

def project(accession):
    with urllib.request.urlopen(f"{V3}/projects/{accession}", timeout=60) as r:
        return json.loads(r.read())

def cv_names(field):
    """/projects/{acc} returns CvParam objects where /search/projects returns strings."""
    if not field:
        return []
    return [x["name"] if isinstance(x, dict) else str(x) for x in field]

def scan(text):
    low = (text or "").lower()
    return {k: sorted({t for t in terms if t in low}) for k, terms in PROBES.items()}

def triage(accession):
    p = project(accession)
    sample, data = p.get("sampleProcessingProtocol", ""), p.get("dataProcessingProtocol", "")
    found = scan(sample + " \n " + data)

    # The publication is in references[], NOT in the top-level `doi`.
    pubs = []
    for ref in p.get("references") or []:
        pmid = ref.get("pubmedID") or 0            # 0 means "none recorded"
        pubs.append((f"PMID:{pmid}" if pmid else "PMID:-", ref.get("doi") or "-"))

    print(f"{p['accession']}  [{p['submissionType']}]  published {p['publicationDate']}")
    print(f"  title      : {p['title'][:88]}")
    print(f"  organism   : {', '.join(cv_names(p.get('organisms')))}")
    print(f"  part       : {', '.join(cv_names(p.get('organismParts')))}")
    print(f"  disease    : {', '.join(cv_names(p.get('diseases'))) or '(none declared)'}")
    print(f"  instrument : {', '.join(cv_names(p.get('instruments')))}")
    print(f"  software   : {', '.join(cv_names(p.get('softwares'))) or '(none declared)'}")
    print(f"  PTMs       : {', '.join(cv_names(p.get('identifiedPTMStrings'))) or '(none)'}")
    print(f"  dataset DOI: {p.get('doi') or '(none minted)'}")
    print(f"  paper      : {'; '.join(f'{a} {b}' for a, b in pubs) or '(none linked)'}")
    print(f"  other omics: {', '.join(p.get('otherOmicsLinks') or []) or '(none)'}")
    print("  from the protocols:")
    for k, v in found.items():
        print(f"    {k:<12} {', '.join(v) or '-'}")
    print("  sample processing (first 300 chars):")
    print(textwrap.fill(sample[:300], 92, initial_indent="    ", subsequent_indent="    "))
    print("  data processing (first 300 chars):")
    print(textwrap.fill(data[:300], 92, initial_indent="    ", subsequent_indent="    "))
    return p

triage("PXD050610")
```

```
PXD050610  [PARTIAL]  published 2025-11-17
  title      : The Human Cardiac “Age-OME”: Age-specific changes in myocardial molecular
  organism   : Homo sapiens (human)
  part       : Heart
  disease    : (none declared)
  instrument : Orbitrap Fusion Lumos
  software   : DIA-NN
  PTMs       : monohydroxylated residue, deamidated residue, iodoacetamide derivatized residue
  dataset DOI: (none minted)
  paper      : PMID:40915658 10.1111/acel.70219
  other omics: geo:GSE263566
  from the protocols:
    enzyme       trypsin
    labelling    label-free
    acquisition  data-independent, dia
    engine       dia-nn
    enrichment   -
  sample processing (first 300 chars):
    Frozen heart tissue was powdered in liquid nitrogen and approximately 10mg was weighed
    and homogenized in 4% sodium deoxycholate and 100mM Tris-HCl pH 7.5. Samples were heated
    to 95oC and then sonicated at 70% amplitude using QSonica R2 (Q Sonica). Samples were
    then centrifuged at 18,000 x g and the
  data processing (first 300 chars):
    RAW data files including the high pH fractions were analysed using the integrated
    quantitative proteomics software DIA-NN(version 1.7). The database provided to the
    search engine for identification contained the human database downloaded on the 5th of
    May 2020. FDR was set to 1% of precursor ions to
```

The keyword scan is a triage aid, not an extraction method. It says *this protocol
mentions trypsin and DIA-NN*, which is enough to sort fifty candidates into a
shortlist. Read the full text of the ones that survive — negation, "except for
sample 3", and a second enzyme in a second batch all defeat a substring match.

### The same field has two shapes on two endpoints

`/search/projects` returns `organisms`, `instruments`, `diseases` and friends as
**plain strings**. `/projects/{accession}` returns the same fields as **CvParam
objects** with `cvLabel`, `accession` and `name`. That is why `cv_names()` above
handles both. Code that reads `rec["organisms"][0]` works on one endpoint and
returns a dict on the other.

`/projects/{accession}` also carries fields search does not: `license`,
`identifiedPTMStrings`, `references`, `otherOmicsLinks`, `organismParts` (note the
singular `Part` becomes plural `Parts` here — `organismsPart` on search,
`organismParts` on the project record, and `organismsPart` as the filter name).

### The `doi` field is not the paper

This one is worth stating flatly because the field name invites the wrong reading.
**The top-level `doi` is PRIDE's own dataset DOI, and it never points to the
publication.** Two verified cases:

| | `doi` | `references[0]` |
|---|---|---|
| PXD050610 | `""` — none minted | `pubmedID` 40915658, `doi` 10.1111/acel.70219 |
| PXD074038 | `10.6019/PXD074038` | `pubmedID` **0**, `doi` 10.1016/J.ATHEROSCLEROSIS.2026.120764 |

So: read `references[]` for the paper, and treat `pubmedID: 0` as *no PMID recorded*
rather than as an identifier. A dataset can have a DOI and no paper, a paper and no
DOI, both, or neither — cite the DOI when it exists, because it resolves whether or
not the manuscript ever appeared.

`otherOmicsLinks` is the other cross-reference, and it is `["geo:GSE263566"]` for
PXD050610 — the paired transcriptomics for the same hearts. **The key is usually
absent entirely** rather than `null` or `[]` — PXD074038, PXD000001, PXD000561,
PRD000749 and PAD000052 all lack it — so `p.get("otherOmicsLinks") or []`, never
`p["otherOmicsLinks"]`.

Its values are prefixed and **not deduplicated across prefixes**. PXD055605 returns
`['px:PXD051747', 'px:PXD055141', 'pride.project:PXD055192', 'pride.project:PXD055141']`
— four entries naming three projects, with `PXD055141` appearing under both `px:` and
`pride.project:`. Strip the prefix before counting related datasets, or you will
report one more than exists. PXD010154 uses a third namespace,
`['arrayexpress:E-MTAB-2836']`.

## What files a submission actually contains

`/projects/{acc}/files/all` is unpaginated; `/projects/{acc}/files` caps at 100 like
search — and, unlike search, it *does* put the true count in the `total_records`
header, so a paging loop there is at least self-checking.
`/files/getCountOfFilesByType/{acc}` gives just the category counts, which is usually
all you need to make the go/no-go call. `/projects/{acc}/files/count` gives the bare
integer.

**`/files/all` really is unpaginated** — it returns every indexed file and it ignores
`pageSize` if you pass one. The default 100 on the paginated `/files` sibling is the
trap; `/files/all` is not. That was first checked against `/files/count` on projects
of 8, 26, 27, 1026, 1938, 2384, 8240 and 8741 files; of those, 27 (`PXD074038`) and
8,741 (`PXD055605`) were re-confirmed on 2026-12-19, and `## Try it` re-checks the
8,741-file case on every run — against the project directory as well as against
`/files/count`, because those two both read the same index.

```python
import json, urllib.parse, urllib.request
from collections import defaultdict

V3 = "https://www.ebi.ac.uk/pride/ws/archive/v3"

def list_files(accession, name_filter=None):
    """Every file the API INDEXES. /files/all is unpaginated — /files caps at 100.

    Not necessarily every file in the project directory — see audit_listing below.
    filenameFilter is a case-insensitive substring match.
    """
    q = f"?filenameFilter={urllib.parse.quote(name_filter)}" if name_filter else ""
    with urllib.request.urlopen(f"{V3}/projects/{accession}/files/all{q}", timeout=300) as r:
        return json.loads(r.read())

def http_url(rec):
    """publicFileLocations offers only ftp:// and Aspera. Same host serves HTTPS."""
    ftp = next(v["value"] for v in rec["publicFileLocations"]
               if v["name"] == "FTP Protocol")
    return ftp.replace("ftp://ftp.pride.ebi.ac.uk/", "https://ftp.pride.ebi.ac.uk/")

def inventory(accession):
    files = list_files(accession)
    by_cat = defaultdict(list)
    for f in files:
        by_cat[f["fileCategory"]["value"]].append(f)
    print(f"{accession}: {len(files)} files")
    for cat in sorted(by_cat):
        group = by_cat[cat]
        tot = sum(f["fileSizeBytes"] for f in group)
        exts = sorted({f["fileName"].lower().rsplit(".", 1)[-1] for f in group})
        print(f"  {cat:<20} {len(group):>4} files  {tot/1e6:>10.1f} MB  .{' .'.join(exts)}")
    return by_cat

PSI_RESULT = (".mzid", ".mzidentml", ".mztab",
              # PRIDE does not always use the extension: PXD000001's mzTab, named in
              # full further down, is `PXD000001_mztab.txt` — re-read 2026-12-24. The
              # spellings are listed literally rather than matched by pattern, because
              # a pattern over "contains mztab" covers names nobody here has counted.
              "_mztab.txt", "_mztab.tsv", ".mztab.txt")
LEGACY_XML = "pride_exp_complete_"         # PRIDE XML — needs a PRIDE XML parser

def stem(name):
    """Lowercased, with one trailing `.gz` removed, so `.mzid.gz` still reads as
    mzIdentML and `PRIDE_Exp_Complete_*.xml.gz` still reads as PRIDE XML."""
    low = name.lower()
    return low[:-3] if low.endswith(".gz") else low

def identifications(by_cat):
    """What processed identifications this project ships, and in whose format.

    Three cases, not two. RESULT is a format PRIDE recognises as a result and links
    to the spectra. SEARCH is the submitter's own search-engine output, which PRIDE
    requires on every PARTIAL submission and which DOES contain the peptide and
    protein identifications — it just is not in a format the repository can link.
    Only a project with neither has to be searched from the raw files.

    Takes the FILE RECORDS, not the category names, and names the format from the
    FILENAME. The category says a result exists; only the filename says what can
    read it, and `RESULT` is not a synonym for mzIdentML — an Olink `.csv` and a
    2012 PRIDE XML both sit under it (see the named cases further down). Returning
    "PSI standard format" off the label alone states the second claim without
    checking it.

    The bucket is not the only place a PSI result can be: PRIDE files these
    inconsistently, as PXD000001's own mzTab shows. So EVERY category is scanned for a
    PSI-standard filename before "reanalysis required" is returned, and one outside
    RESULT and SEARCH is named rather than ignored — sending a reader back to 66 GB of
    raw spectra past a result file in the same listing is the most expensive wrong
    answer here. A mixed bucket is reported as mixed, by counting the formats rather
    than sampling one: `any(... endswith PSI)` called a `.mzid.gz` and a `.npx.csv`
    both PSI standard on the strength of the first suffix.

    Raises on an empty listing rather than reporting "reanalysis required".
    /files/all answers 200 with `[]` for an accession PRIDE does not hold, so "no
    categories" is indistinguishable from "no project" — and a typo must not come
    back as a fact about somebody's data.
    """
    if not by_cat:
        raise LookupError(
            "no files in the listing — /files/all answers 200 with [] for an accession "
            "PRIDE does not hold, so this is not evidence of a project without results; "
            "resolve the accession with where_is() first")
    result = [f["fileName"] for f in by_cat.get("RESULT", ())]
    search = [f["fileName"] for f in by_cat.get("SEARCH", ())]
    elsewhere = sorted({f["fileName"] for group in by_cat.values() for f in group
                        if stem(f["fileName"]).endswith(PSI_RESULT)}
                       - set(result) - set(search))
    also = (f" · ALSO a PSI standard file outside RESULT/SEARCH: {elsewhere[:2]}"
            if elsewhere else "")
    if result:
        names = [stem(n) for n in result]
        psi = [n for n in names if n.endswith(PSI_RESULT)]
        legacy = [n for n in names if n.startswith(LEGACY_XML) and n not in psi]
        other = [n for n in names if n not in psi and n not in legacy]
        parts = []
        if psi:
            parts.append(f"{len(psi)} PSI standard (mzIdentML/mzTab), linked to the spectra")
        if legacy:
            parts.append(f"{len(legacy)} legacy PRIDE XML — needs a PRIDE XML parser, "
                         f"not an mzIdentML one")
        if other:
            exts = ", ".join(sorted({"." + n.rsplit(".", 1)[-1] for n in other}))
            parts.append(f"{len(other)} NOT a PSI format ({exts}) — read one before "
                         f"choosing a parser")
        return f"yes, RESULT ({len(result)} files) — {' + '.join(parts)}{also}"
    if search:
        return (f"yes, SEARCH ({len(search)} files) — the submitter's search-engine output; "
                f"identify the engine from the extension, then parse or convert it{also}")
    if elsewhere:
        return (f"yes — no RESULT or SEARCH bucket, but a PSI standard result is in the "
                f"listing under another category: {elsewhere[:3]}")
    return ("NO — neither RESULT nor SEARCH, and no PSI-standard filename under any "
            "category; reanalysis from the raw files required")

for acc in ("PXD050610", "PXD074038", "PAD000052"):
    cats = inventory(acc)
    print(f"  -> processed identifications: {identifications(cats)}")
    print()

# one URL, ready to fetch
f = [x for x in list_files("PXD074038") if x["fileName"].endswith(".sdrf.tsv")][0]
print("example URL:", http_url(f))
```

```
PXD050610: 27 files
  EXPERIMENTAL DESIGN     1 files         0.0 MB  .tsv
  RAW                    25 files     66464.1 MB  .raw
  SEARCH                  1 files        51.4 MB  .xlsx
  -> processed identifications: yes, SEARCH (1 files) — the submitter's search-engine output; identify the engine from the extension, then parse or convert it

PXD074038: 27 files
  EXPERIMENTAL DESIGN     2 files         0.0 MB  .tsv
  OTHER                   5 files         1.4 MB  .xlsx
  PEAK                    5 files        43.3 MB  .mgf
  RAW                     5 files       349.8 MB  .raw
  RESULT                  5 files       203.7 MB  .mzid
  SEARCH                  5 files        90.0 MB  .msf
  -> processed identifications: yes, RESULT (5 files) — 5 PSI standard (mzIdentML/mzTab), linked to the spectra

PAD000052: 3 files
  EXPERIMENTAL DESIGN     1 files         0.6 MB  .tsv
  RAW                     1 files         1.6 MB  .parquet
  RESULT                  1 files        58.6 MB  .csv
  -> processed identifications: yes, RESULT (1 files) — 1 NOT a PSI format (.csv) — read one before choosing a parser

example URL: https://ftp.pride.ebi.ac.uk/pride/data/archive/2026/05/PXD074038/GSTM3_SDRF.sdrf.tsv
```

That contrast is `submissionType` made concrete. PXD050610 is PARTIAL: 66 GB of
vendor `.raw` and one 51 MB spreadsheet. PXD074038 is COMPLETE: five `.mzid` files
you can parse today. PAD000052 is the row that shows why the category label is not
the format — it is `AFFINITY`, its `RESULT` is an Olink NPX `.csv`, and an
mzIdentML parser pointed at it fails on a file the index said was a result.

**A PARTIAL submission is not an unidentified one, and reading it that way sends
people back to a search engine they do not need.** PRIDE's own submission guidance,
read at `https://www.ebi.ac.uk/pride/markdown/submitdatapage/content.md` on
2026-12-22, splits datasets by *how* the results are provided and not by whether they
exist. Of the second route it says: *"Results in the native output format of the
analysis software … All files are stored and made available for download, but PRIDE
does not parse the identifications."* The file table on the same page requires the
category for most software, and the relation table states that *"Every RAW file must
be related to at least one STANDARD or ANALYSIS file"* — so a project with raw spectra
and no PSI standard format carries the submitter's own search output by construction.
That is what `submissionType: PARTIAL` records, and what PRIDE cannot do with it is
connect it to the spectra and render it in its own viewers. The identifications
exist — as a MaxQuant text directory, a TPP `pep.xml`, or here a 51 MB spreadsheet —
and the work in front of you is parsing somebody else's format, which is a different
and far smaller job than re-searching 66 GB of raw. Reserve "reanalysis required" for a
project carrying neither `RESULT` nor `SEARCH` **and no PSI-standard filename in any
other category** — the bucket is not the only place a result can be, and `PXD000001`'s
mzTab is the case this page already documents two sections down. The reverse index
below is the corroboration: it returns PARTIAL projects, because their identifications
were processed.

Two words of warning about that page. It no longer uses `COMPLETE` and `PARTIAL` at
all — neither word appears anywhere in its current text — so the submission-side
vocabulary and the API's `submissionType` have drifted apart, and the API is where
this skill's own claims are checked. And the submission side has renamed the
categories: the table reads **`ANALYSIS (previously SEARCH)`** and **`STANDARD
(previously RESULT)`**. The v3 API still returns `SEARCH` and `RESULT` — measured
2026-12-22 on PXD050610 and PXD074038 — so keep writing the code against those, and
expect this page to need a pass if the API follows the documentation.

### The file index is not the project directory — check it

This is the one that costs you data, and it is invisible from the listing's own
output. `/files/all` returns everything the API has **indexed**, and
`/projects/{acc}/files/count` agrees with it — because both read the same index. The
archive directory on the FTP server can hold more.

`/files/checksum/{accession}` is generated from the directory itself, so it is the
independent count. Diff the two:

```python
import json, re, urllib.parse, urllib.request

V3 = "https://www.ebi.ac.uk/pride/ws/archive/v3"
MD5_HEX = re.compile(r"\A[0-9a-fA-F]{32}\Z")
# Excluded from the gap count because their absence is not a data loss. As of
# 2026-12-10 none of the three is indexed in `/files/all` on any project checked,
# including modern ones — PRIDE used to index `checksum.txt` as an `OTHER` file and
# no longer does, so a manifest count printed against this set no longer runs low.
HOUSEKEEPING = {"submission.px", "README.txt", "checksum.txt"}

def list_files(accession, name_filter=None):
    q = f"?filenameFilter={urllib.parse.quote(name_filter)}" if name_filter else ""
    with urllib.request.urlopen(f"{V3}/projects/{accession}/files/all{q}", timeout=300) as r:
        return json.loads(r.read())

def manifest(accession):
    """The archive's own manifest: fileName -> (md5, bytes). This is what is on disk.

    Parsed strictly, because an empty manifest is the input to every conclusion
    below. An HTML error page and a truncated body both yield zero rows, and zero
    rows make every indexed file look like one PRIDE published no checksum for.
    An unreadable manifest is an outage; raise on it rather than reporting it as
    an absence of checksums. Only a genuinely ZERO-BYTE body returns {} — that is
    what PRIDE sends for an accession it does not hold (verified 2026-12-19 on
    PXD999999999: HTTP 200, 0 bytes), and audit_listing's own guard is what reads
    it correctly.

    Digests are CASE-FOLDED and checked for being hexadecimal at all. The length
    test alone let a 32-character non-hex cell through to be reported later as a
    corrupt download, which blames the file for a damaged manifest, and an
    upper-case digest — valid, and what several tools emit — compared unequal to
    its own lower-case hash.
    """
    with urllib.request.urlopen(f"{V3}/files/checksum/{accession}", timeout=300) as r:
        lines = r.read().decode().splitlines()
    if not lines:
        return {}                              # no project; audit_listing catches it
    head = lines[0].split("\t")
    if len(head) != 3 or not head[0].startswith("File-Name"):
        raise RuntimeError(f"/files/checksum/{accession}: not the 3-column TSV this parses "
                           f"— first line {lines[0][:80]!r} of {len(lines)}")
    out = {}
    for line in lines[1:]:                     # row 0 is the header
        if not line.strip():
            continue
        c = line.split("\t")
        if len(c) != 3 or not MD5_HEX.match(c[1].strip()):
            raise RuntimeError(f"/files/checksum/{accession}: unparsable row {line[:80]!r}")
        out[c[0]] = (c[1].strip().lower(), int(c[2]))
    if not out:
        # Zero rows under a header is not an empty project. Every public project
        # measured for this page — 6 of 6, from 3 to 8,741 files — returns at least
        # one row, and PRIDE sends a ZERO-BYTE body rather than a bare header for an
        # accession it does not hold. A bare header was not observed on any of them,
        # so treat it as a response that did not finish and re-request it.
        raise RuntimeError(f"/files/checksum/{accession}: a header and no rows under it — "
                           f"not observed on any public project; re-request rather than "
                           f"reading it as a project without checksums")
    return out

def audit_listing(accession):
    """Does the file index cover the project directory? Sometimes it does not.

    Refuses an accession with no project, because `/files/all` answers 200 with `[]`
    for one and `/files/checksum/` answers 200 with an empty body — so without this
    guard the function reports `index and manifest agree` for a typo, which is the
    same shape of wrong answer it exists to catch.

    And refuses the other half of that pair: an index listing files beside an empty
    manifest. Those two cannot both be true — a project with indexed files is a
    project PRIDE holds — so an empty body there is a failed request, and reporting
    every indexed file as one the archive publishes no digest for states a fact about
    the archive out of a fact about the response.
    """
    listed = {f["fileName"] for f in list_files(accession)}
    disk = manifest(accession)
    with urllib.request.urlopen(f"{V3}/projects/{accession}/files/count", timeout=120) as r:
        declared = int(r.read())
    if not listed and not disk:
        raise LookupError(f"{accession}: no indexed files and no manifest — check the "
                          f"accession with where_is() before trusting an empty result")
    if listed and not disk:
        raise RuntimeError(f"{accession}: {len(listed)} indexed files and a zero-byte "
                           f"manifest. PRIDE sends that body for an accession it does not "
                           f"hold, and this one it holds — a failed manifest request, not "
                           f"a project whose files have no published digest")
    unlisted = sorted((set(disk) - listed) - HOUSEKEEPING)   # on disk, not in the index
    no_md5 = sorted(listed - set(disk))                      # indexed, no manifest row
    covered = len(listed & set(disk))
    if not (len(listed) == declared): raise AssertionError((len(listed), declared))
    print(f"{accession}: indexed {len(listed)} (= /files/count {declared}) · "
          f"manifest {len(set(disk) - HOUSEKEEPING)} (housekeeping excluded)")
    if unlisted:
        extra = sum(disk[n][1] for n in unlisted)
        print(f"  ON DISK, NOT INDEXED : {len(unlisted)} files, {extra/1e6:.1f} MB  {unlisted[:3]}")
    if no_md5:
        print(f"  NO MANIFEST ROW      : {len(no_md5)} files  {no_md5[:3]}")
        print(f"                         (the manifest covers {covered} of the "
              f"{len(listed)} indexed, so these carry no published digest)")
    if not unlisted and not no_md5:
        print("  index and manifest agree")
    return listed, disk, unlisted, no_md5

for acc in ("PXD074038", "PXD055605", "PXD000561",
            "PXD000001", "PXD000004", "PXD010154"):
    audit_listing(acc)
```

```
PXD074038: indexed 27 (= /files/count 27) · manifest 27 (housekeeping excluded)
  index and manifest agree
PXD055605: indexed 8741 (= /files/count 8741) · manifest 8741 (housekeeping excluded)
  index and manifest agree
PXD000561: indexed 2385 (= /files/count 2385) · manifest 2385 (housekeeping excluded)
  index and manifest agree
PXD000001: indexed 9 (= /files/count 9) · manifest 11 (housekeeping excluded)
  ON DISK, NOT INDEXED : 4 files, 933.1 MB  ['PRIDE_Exp_mzData_Ac_22134.xml.gz', 'PXD000001_mztab.txt', 'TMT_Erwinia_1uLSike_Top10HCD_isol2_45stepped_60min_01-20141210.mzML']
  NO MANIFEST ROW      : 2 files  ['PRIDE_Exp_Complete_Ac_22134.pride.mgf.gz', 'PRIDE_Exp_Complete_Ac_22134.pride.mztab.gz']
                         (the manifest covers 7 of the 9 indexed, so these carry no published digest)
PXD000004: indexed 31 (= /files/count 31) · manifest 26 (housekeeping excluded)
  ON DISK, NOT INDEXED : 5 files, 1063.0 MB  ['PRIDE_Exp_mzData_Ac_26881.xml.gz', 'PRIDE_Exp_mzData_Ac_26882.xml.gz', 'PRIDE_Exp_mzData_Ac_26883.xml.gz']
  NO MANIFEST ROW      : 10 files  ['PRIDE_Exp_Complete_Ac_26881.pride.mgf.gz', 'PRIDE_Exp_Complete_Ac_26881.pride.mztab.gz', 'PRIDE_Exp_Complete_Ac_26882.pride.mgf.gz']
                         (the manifest covers 21 of the 31 indexed, so these carry no published digest)
PXD010154: indexed 1939 (= /files/count 1939) · manifest 1942 (housekeeping excluded)
  ON DISK, NOT INDEXED : 3 files, 125.7 MB  ['Synthetic_pepitdes.xlsx', 'Tissues_Rawfilie_list.xlsx', 'spectra_comparison_table_and_plots.zip']
```

Read `PXD000001` carefully, because it is the archive's first dataset and still the
one most often used as a worked example. `/files/all` lists **9 files** (8 until a community-annotated SDRF was added in late 2026). The project
directory at
`https://ftp.pride.ebi.ac.uk/pride/data/archive/2012/03/PXD000001/` holds **11**,
plus 2 more under `generated/` — **13 in total**. The four data files it does not
index are `PRIDE_Exp_mzData_Ac_22134.xml.gz`, `PXD000001_mztab.txt` — **an mzTab
identifications file, exactly the processed result this skill tells you to look
for** — and the `.mzML` / `.mzXML` pair added after publication. That is 933 MB the
index does not mention, and the record's own `dataProcessingProtocol` announces two
of them in prose: *"Two extra files have been added post-publication"*. The listing
and the description of the same record disagree, and nothing in the listing's output
says so.

`PXD010154` shows this is not only a 2012 problem: a 2019 submission whose directory
holds a 125 MB `spectra_comparison_table_and_plots.zip` and two `.xlsx` sample tables
that `/files/all` never returns.

The reverse gap matters for a different reason. Files PRIDE **generated** from a
submission — the `.pride.mgf.gz` and `.pride.mztab.gz` conversions that live in a
`generated/` subdirectory — are indexed but are *not* in the checksum manifest, so
they have no published MD5. They are intact; they are simply unverifiable. Ten of
`PXD000004`'s thirty-one indexed files are in that state — re-counted 2026-12-24
against `/files/count` (31) and the manifest (27 rows, 26 excluding `checksum.txt`).

So: `/files/all` is the right listing to page from, but it is a floor, not a total.
Run `audit_listing` once per project and fetch anything it reports by name under the
FTP root.

### Which categories to expect, per submission type

Sampled over the 30 most recently published projects of each type, 2026-08-17:

| category | in COMPLETE | in PARTIAL | typical extensions |
|---|---|---|---|
| `RAW` | 30/30 | 30/30 | `.raw` (Thermo), `.d.zip` (Bruker), `.wiff` (Sciex), `.tdf` |
| `RESULT` | **30/30** | **0/30** | PRIDE XML `.xml.gz`, `.mzid`, `.mzTab` — see below |
| `PEAK` | 21/30 | 3/30 | `.mzML`, `.mgf`, `.mzXML`, `.dta`, `.apl` |
| `SEARCH` | 8/30 | **30/30** | `.dat`, `.msf`, `.pdresult`, `.txt`, `.tsv`, `.xlsx` |
| `FASTA` | 6/30 | 5/30 | `.fasta`, `.faa` |
| `EXPERIMENTAL DESIGN` | 3/30 | 3/30 | `.sdrf.tsv` |
| `OTHER` | 30/30 | 30/30 | `checksum.txt`, `mqpar.xml`, spreadsheets |
| `QUANTIFICATION`, `SPECTRUM LIBRARY` | rare | rare | `.xlsx`, `.speclib` |

Read that table as one rule: **`RESULT` is the marker of a COMPLETE submission and it
never appears in a PARTIAL one.** No `PARTIAL` in the sample above carries a `RESULT`
and no `COMPLETE` lacks one, and PRIDE's own submission guidance gives the mechanism:
every RAW file must be related to a STANDARD or ANALYSIS file, and `RESULT` is what the
repository calls the former.

**This page used to put a scale figure on that rule and the figure did not add up.** It
said 360 projects while describing four strata of 100 plus two further samples — 400
before the samples — so the total and the composition contradicted each other and
neither recovers the sample actually drawn. It is withdrawn rather than reconciled, and
re-running it on 2026-12-24 was not possible: a single sorted 100-record
`/search/projects` page did not answer inside 240 s filtered or 200 s unfiltered, so
the four page fetches the re-test opens with could not be made, let alone the 400
per-project calls after them. What stands without a scale claim is the 30-of-each
sample above, the named cases below, and the mechanism. Treat it as a strong regularity
this page has not re-counted. `AFFINITY` returns none of it from `/search/projects`; all
49 enumerate from `/pride-ap/search/projects` — a census, not a sample.

`SEARCH`, by contrast, means whatever the search engine wrote, and you cannot parse
it without knowing which engine produced it: a Mascot `.dat`, a Proteome Discoverer
`.msf` SQLite database and a bare `.xlsx` all arrive under the same label. Checking
for `SEARCH` and assuming it is machine-readable is the mistake this table exists to
prevent.

**But `RESULT` does not mean mzIdentML or mzTab.** It means *the submitter supplied a
format PRIDE recognises as a result*, and which format that is depends on when and how
the data was deposited. Every `RESULT` file across the 80 newest and 80 oldest
projects of each submission type, tallied by extension — the sample is deliberately
weighted to both ends of the archive, so read it as a range of what exists, not as an
archive-wide frequency:

| `submissionType` | PRIDE XML | `.mzid` | `.mzTab` | other |
|---|---|---|---|---|
| `COMPLETE` | 950 | 412 | 42 | `.psdb` 2, `.xml` 1 |
| `PRIDE` | 5465 | 0 | 0 | — |
| `AFFINITY` | 0 | 0 | 0 | `.csv` 42, `.parquet` 8, `.tsv` 2, `.adat` 2 |

Legacy PRIDE XML (`PRIDE_Exp_Complete_Ac_*.xml.gz`) is the *only* format in
`PRIDE`-type submissions and is common in older `COMPLETE` ones; `AFFINITY`
submissions contain no PSI format at all; and `.psdb` (PeptideShaker) and `.adat`
(SomaScan) turn up as well. Named cases:

| project | `submissionType` | what `RESULT` actually is |
|---|---|---|
| PXD074038 | COMPLETE | 5 × `.mzid` — mzIdentML, as expected |
| PXD000001 | COMPLETE (2012) | 1 × `PRIDE_Exp_Complete_Ac_22134.xml.gz` — **PRIDE XML** |
| PRD000749 | PRIDE | 36 × `PRIDE_Exp_Complete_*.xml.gz` — PRIDE XML again |
| PXD055210 | COMPLETE | 1 × `.gz` covering 96 raw files — one bundle, not one per run |
| PAD000052 | AFFINITY | 1 × `.npx.csv` — an Olink NPX table; no spectra exist at all |

`if "RESULT" in categories: parse_mzid(...)` is therefore wrong on four of those five
rows. Branch on the filename. PRIDE XML is readable, but it needs a PRIDE XML parser,
not an mzIdentML one, and an `AFFINITY` `RESULT` needs neither. That is why
`identifications()` above takes the file records rather than the category names: the
category says a result exists, the filename says what can read it, and a function
that answers the first question in the words of the second is the bug this table
describes.

`EXPERIMENTAL DESIGN` is an SDRF-Proteomics file mapping each raw file to its sample,
condition and replicate. It appears on only about 10% of submissions but it is the
difference between a usable design matrix and guessing from filenames — always take
it when it is there. `/files/sdrf/{accession}` returns just its URL.

## Get the files

Four things about the file records will cost you if you take them at face value.

**`publicFileLocations` offers `ftp://` and Aspera only — never HTTPS.** The same host
serves HTTPS on the identical path, and swapping the scheme is verified to return
byte-identical content. Do that rather than adding an FTP client.

**The `checksum` field on the file record is almost always an empty string**, and the
MD5s live at `/files/checksum/{accession}` instead, as a three-column TSV. Fetch it
once per project and verify, because a truncated multi-gigabyte raw file fails deep
inside a search engine hours later.

"Almost always" is not "always", and **when the field is populated it is a SHA-1, not
an MD5.** Legacy `PRIDE`-type submissions carry it: all 36 file records in `PRD000749`,
all 12 in `PRD000567` and all 279 in `PRD000580` hold a **40-character** hex digest,
while `PRD000001` holds `""` on all 15. Verified byte-for-byte against
`PRIDE_Exp_Complete_Ac_19313.pride.mztab.gz` — `sha1` of the download equals the
record's `checksum`; the `md5` does not. Length is the discriminator: 32 hex means the
TSV's MD5, 40 hex means the record's SHA-1. Feeding a 40-character value to an MD5
comparison reports corruption on every file in the project.

That SHA-1 is worth having for a second reason: it covers files the MD5 TSV omits.
`PRIDE_Exp_Complete_Ac_19313.pride.mztab.gz` is a `generated/` derivative with no
entry in `/files/checksum/PRD000567` at all, and its record SHA-1 is the only
published digest for it.

**A missing MD5 is not a failed MD5.** The TSV covers the submitted files; it does not
cover the derivatives PRIDE generated under `generated/`, which the file index *does*
list (see `audit_listing` above). `md5s.get(name, "")` turns "no published checksum"
into an empty expected value that never matches, so a naive equality assert reports
`MD5 MISMATCH want= got=<hash>` on a perfectly intact download. That is a false
corruption alarm, and it aborts the loop.

There are **three sentences here, not two**, and a reader acts differently on each:

| what happened | what to print | what to do |
|---|---|---|
| the manifest did not arrive — zero rows, or no row naming any indexed file | *the manifest request failed* | re-request it; say nothing about digests |
| the manifest arrived and has no row for this file | *no published digest for this file* | keep it; record it as unverified |
| the manifest's digest and the file's hash differ | *MD5 mismatch* | re-fetch; the transfer or the source is wrong |

Collapsing the first into the second reports the archive as publishing no checksums on
the strength of a failed request; collapsing the third into either blames an intact
download. The code below separates them by checking the manifest's coverage of the index
**once**, before anything is fetched, so the per-file branch only says *absent* or
*mismatched*. Two spellings that used to reach the third row belong in neither: an
UPPER-CASE digest is a valid digest, and a 32-character non-hexadecimal cell is a
damaged manifest. Both are handled where the TSV is parsed.

**`fileSizeBytes` is not always the size on disk**, and where it is wrong it is an
**overestimate** — on every file measured here, by amounts spanning four orders of
magnitude. Measured on `PXD000001`, re-measured 2026-12-19 by fetching each file and
counting the bytes that arrived:

| file | `fileSizeBytes` | served | record − served | checksum TSV |
|---|---|---|---|---|
| `PRIDE_Exp_Complete_Ac_22134.pride.mgf.gz` (`PEAK`) | 16,448,103 | 5,984,662 | +10,463,441 | no row |
| `PRIDE_Exp_Complete_Ac_22134.pride.mztab.gz` (`OTHER`) | 497,985 | 103,845 | +394,140 | no row |
| `PRIDE_Exp_Complete_Ac_22134.xml.gz` (`RESULT`) | 10,677,205 | 10,668,000 | +9,205 | 10,668,000 |
| `PXD000001_community_annotated.sdrf.tsv` (`EXPERIMENTAL DESIGN`) | 4,120 | 4,120 | 0 | 4,120 |

All four differences are zero or positive, so a size check written as
`downloaded < fileSizeBytes` will fire on an intact file and a check written as
`downloaded > fileSizeBytes` will never fire at all. Four files is far too small a
sample to call that a rule of the archive — what it does establish is that the
direction cannot be assumed from this page, and neither can its absence.

Where the TSV has a row, its `File-Size` matched the server exactly. **The two badly
wrong records are precisely the two with no TSV row at all** — both are `generated/`
derivatives, so there is no published size to check them against and the only
trustworthy figure is what the server actually sends. That is the same gap as the
missing MD5 below, seen through a different column, and it is why the two cases have
to be distinguished rather than averaged. Use `fileSizeBytes` to plan a transfer,
never to validate one.

```python
import hashlib, json, os, re, time, urllib.error, urllib.request
from collections import defaultdict

V3 = "https://www.ebi.ac.uk/pride/ws/archive/v3"
MD5_HEX = re.compile(r"\A[0-9a-fA-F]{32}\Z")
ACC = "PXD074038"                       # COMPLETE submission, 27 files, ~688 MB total
OUT = "Data/pride/" + ACC
WANT = {"EXPERIMENTAL DESIGN", "RESULT", "PEAK"}   # RAW is deliberately excluded
PER_CATEGORY = 1                        # smallest N per category; raise for the full set
HOUSEKEEPING = {"submission.px", "README.txt", "checksum.txt"}

def api(path):
    with urllib.request.urlopen(V3 + path, timeout=300) as r:
        return json.loads(r.read())

def https(rec):
    ftp = next(v["value"] for v in rec["publicFileLocations"]
               if v["name"] == "FTP Protocol")
    return ftp.replace("ftp://ftp.pride.ebi.ac.uk/", "https://ftp.pride.ebi.ac.uk/")

os.makedirs(OUT, exist_ok=True)
project = api(f"/projects/{ACC}")
files = api(f"/projects/{ACC}/files/all")

# MD5s are not on the file records for a modern submission; they are here, as TSV.
# Parse it STRICTLY. An HTML error page, an empty body and a truncated response all
# split into zero usable rows, and zero rows then read as "PRIDE published no
# checksums for this project" — a claim about the archive assembled out of a failed
# request, which this loop would print against every file it fetched.
with urllib.request.urlopen(f"{V3}/files/checksum/{ACC}", timeout=300) as r:
    lines = r.read().decode().splitlines()
head = lines[0].split("\t") if lines else []
if len(head) != 3 or not head[0].startswith("File-Name"):
    raise RuntimeError(f"/files/checksum/{ACC}: not the 3-column TSV this parses — "
                       f"first line {(lines[0] if lines else '')[:80]!r} of {len(lines)}. "
                       f"Treat an unreadable manifest as an outage, NEVER as 'no "
                       f"published checksums'.")
rows = [l.split("\t") for l in lines[1:] if l.strip()]
if not rows:
    raise RuntimeError(f"/files/checksum/{ACC}: a header and no rows under it. PRIDE answers "
                       f"with a ZERO-BYTE body for an accession it does not hold, and a bare "
                       f"header was not observed on any public project measured for this page "
                       f"— re-request rather than reading it as 'no published checksums'.")
# Case-folded, and checked for being hexadecimal rather than merely 32 characters
# long. A 32-character non-hex cell used to reach the comparison below and be reported
# as `MD5 MISMATCH`, which blames the download for a damaged manifest, and an
# upper-case digest — valid, and what several tools emit — compared unequal to the
# lower-case hash of its own intact file.
md5s = {c[0]: c[1].strip().lower() for c in rows if len(c) == 3 and MD5_HEX.match(c[1].strip())}
if len(md5s) != len(rows):
    raise RuntimeError(f"/files/checksum/{ACC}: {len(rows) - len(md5s)} of {len(rows)} rows "
                       f"carry no 32-character hexadecimal MD5 — a damaged manifest, not a "
                       f"missing checksum")

# "This file has no published digest" and "the manifest did not come back" are different
# sentences, and the place they are separable is here, once, against the whole listing:
# a manifest that covers none of the indexed files is a failed request whatever its rows
# say, while a manifest that covers most of them and not this one is the generated/ gap
# described above. Without this, a zero-row manifest beside a valid index reported every
# file in the project as one PRIDE publishes no checksum for.
covered = set(md5s) & {f["fileName"] for f in files}
if not covered:
    raise RuntimeError(f"/files/checksum/{ACC}: {len(md5s)} rows and not one of them names "
                       f"an indexed file. That is a manifest that did not arrive, not a "
                       f"project whose files have no published digest")

# The manifest is the directory; the index is not. Say so before anything moves.
unindexed = sorted((set(md5s) - {f["fileName"] for f in files}) - HOUSEKEEPING)
if unindexed:
    print(f"  !! {len(unindexed)} file(s) in the project directory are NOT in the file index:")
    for n in unindexed:
        print(f"     {n}   (fetch by name under the FTP root)")

by_cat = defaultdict(list)
for f in files:
    by_cat[f["fileCategory"]["value"]].append(f)

def retrieve(url, dest, tries=4):
    """Fetch one file, retrying the TRANSPORT and nothing else.

    ftp.pride.ebi.ac.uk refuses TCP connections intermittently and truncates
    transfers. Measured 2026-12-22, before this retry existed, eleven consecutive
    runs of this block failed — on `URLError: [Errno 61] Connection refused` before
    the first byte, and on `ContentTooShortError: got only 4,623,763 out of
    38,242,131 bytes`. Neither is a statement about the file, so neither should end
    the run on one attempt.

    What is NOT retried is the MD5 check below. A wrong hash on a complete transfer
    may be corruption at the source, and retrying until it agrees is how a checksum
    stops being one — so the mismatch still raises on the first occurrence. And a
    persistent transport failure still raises here, naming the attempts, rather than
    leaving a short or absent file for the hash to judge.

    Also not retried: an HTTP status. `HTTPError` subclasses `URLError`, so catching
    `URLError` alone swallowed a 404 and re-reported it four attempts later as "the
    host would not deliver the file" — which is the opposite of what a 404 means. A
    status is an answer ABOUT the file and is re-raised as itself; only a failure to
    get an answer at all is retried.

    And the status is read, not assumed. `urlretrieve` raises only outside 200-299, so
    a `206 Partial Content` with `Content-Range: bytes 0-3/10` and a matching
    `Content-Length: 4` was written to disk and recorded as the file — four bytes of
    ten, with nothing short about it as far as the transfer went. Nobody asked for a
    range here, so a 206 is not this file; only a 200 is.
    """
    for attempt in range(1, tries + 1):
        try:
            with urllib.request.urlopen(url, timeout=600) as r:
                if r.status != 200:
                    raise RuntimeError(
                        f"{url}: HTTP {r.status} to a request with no Range header "
                        f"(Content-Range {r.getheader('Content-Range')!r}) — a fragment or a "
                        f"substitution, not the file")
                declared, got = r.getheader("Content-Length"), 0
                with open(dest, "wb") as fh:
                    while True:
                        chunk = r.read(1 << 20)
                        if not chunk:
                            break
                        fh.write(chunk)
                        got += len(chunk)
            if declared is not None and got != int(declared):
                raise urllib.error.ContentTooShortError(
                    f"{url}: got {got:,} of {int(declared):,} declared bytes", None)
            return
        except urllib.error.HTTPError:
            raise
        except (urllib.error.ContentTooShortError, urllib.error.URLError,
                ConnectionError, TimeoutError) as e:
            if attempt == tries:
                raise RuntimeError(
                    f"{url}: {tries} transport failures, last {type(e).__name__}: {e}. "
                    f"The host would not deliver the file; this says nothing about the "
                    f"file, so do not record it as missing") from e
            time.sleep(2 ** attempt)

manifest, total, unverified = [], 0, 0
for cat in sorted(WANT & set(by_cat)):
    for f in sorted(by_cat[cat], key=lambda x: x["fileSizeBytes"])[:PER_CATEGORY]:
        dest = os.path.join(OUT, f["fileName"])
        retrieve(https(f), dest)
        got = hashlib.md5(open(dest, "rb").read()).hexdigest()
        want = md5s.get(f["fileName"])          # None, not "" — absent is not mismatch
        if want is None:
            unverified += 1
            ok = f"NO MANIFEST ROW — no published digest ({len(covered)} of {len(files)} have one)"
        elif got == want:
            ok = "md5 OK"
        else:
            raise AssertionError(f"MD5 MISMATCH {f['fileName']} want={want} got={got}")
        size = os.path.getsize(dest)
        if want is not None and size != f["fileSizeBytes"]:
            print(f"     note: fileSizeBytes {f['fileSizeBytes']:,} != {size:,} on disk")
        total += size
        manifest.append({"category": cat, "fileName": f["fileName"], "md5": got,
                         "md5Verified": want is not None, "bytes": size, "url": https(f)})
        print(f"  {cat:<20} {size:>12,} B  {ok}  {f['fileName']}")

for cat in sorted(set(by_cat) - WANT):
    n = len(by_cat[cat])
    mb = sum(x["fileSizeBytes"] for x in by_cat[cat]) / 1e6
    print(f"  {cat:<20} {n:>4} files, {mb:,.0f} MB  — not requested")

with open(os.path.join(OUT, "manifest.json"), "w") as fh:
    json.dump({"accession": ACC,
               "submissionType": project["submissionType"],
               "datasetDoi": project.get("doi") or None,
               "publications": project.get("references") or [],
               "license": project.get("license"),
               "otherOmicsLinks": project.get("otherOmicsLinks") or [],
               "ftpRoot": api(f"/projects/files-path/{ACC}")["ftp"],
               "notIndexed": unindexed,
               "files": manifest}, fh, indent=2)

print(f"\n{len(manifest)} files, {total/1e6:.1f} MB -> {OUT}"
      + (f"  ({unverified} without a published MD5)" if unverified else ""))
print("manifest records submissionType:", project["submissionType"],
      "| licence:", project.get("license"))
```

Run 2026-12-19:

```
  EXPERIMENTAL DESIGN         2,210 B  md5 OK  PXD074038_community_annotated.sdrf.tsv
  PEAK                    5,922,524 B  md5 OK  H3_30.mgf
  RESULT                 38,242,131 B  md5 OK  H3_30.mzid
  OTHER                   5 files, 1 MB  — not requested
  RAW                     5 files, 350 MB  — not requested
  SEARCH                  5 files, 90 MB  — not requested

3 files, 44.2 MB -> Data/pride/PXD074038
manifest records submissionType: COMPLETE | licence: Creative Commons Public Domain (CC0)
```

**The MD5 check earned its place during this page's own verification, and the way it
did is worth knowing.** On 2026-12-19 the first run of this block aborted on
`AssertionError: MD5 MISMATCH H3_30.mzid want=89f01ab97077a1dede0f6ec1fef40b23
got=239bcb28396d9645afb1f613185cdcc2`. The file on disk was **38,242,131 bytes —
exactly the published size**, so every length check passed; only the hash caught it.
Re-fetching the same URL returned the published size *and* the published MD5, so the
served file is intact and the first transfer was not. A corrupt transfer that keeps
the byte count is the case a size comparison cannot see, which is why
`fileSizeBytes` is for planning a transfer and the TSV is for validating one.

Change `ACC` to `PXD000001` and the same block reports what the previous paragraphs
warned about, rather than crashing on it:

```
  !! 4 file(s) in the project directory are NOT in the file index:
     PRIDE_Exp_mzData_Ac_22134.xml.gz   (fetch by name under the FTP root)
     PXD000001_mztab.txt   (fetch by name under the FTP root)
     TMT_Erwinia_1uLSike_Top10HCD_isol2_45stepped_60min_01-20141210.mzML   (fetch by name under the FTP root)
     TMT_Erwinia_1uLSike_Top10HCD_isol2_45stepped_60min_01-20141210.mzXML   (fetch by name under the FTP root)
  EXPERIMENTAL DESIGN         4,120 B  md5 OK  PXD000001_community_annotated.sdrf.tsv
  PEAK                    5,984,662 B  NO MANIFEST ROW — no published digest (7 of 9 have one)  PRIDE_Exp_Complete_Ac_22134.pride.mgf.gz
     note: fileSizeBytes 10,677,205 != 10,668,000 on disk
  RESULT                 10,668,000 B  md5 OK  PRIDE_Exp_Complete_Ac_22134.xml.gz
  OTHER                   3 files, 2 MB  — not requested
  RAW                     1 files, 220 MB  — not requested
  SEARCH                  1 files, 21 MB  — not requested

3 files, 16.7 MB -> Data/pride/PXD000001  (1 without a published MD5)
manifest records submissionType: COMPLETE | licence: EBI terms of use
```

With `md5s.get(name, "")` and a bare `assert got == want`, that run dies on the
**second** file it fetches — `AssertionError: MD5 MISMATCH want=
got=5f5393bc3d6cc2a2fd9ba7831e8cc861` — on a download that is byte-perfect. The order
is what makes this nasty: categories are fetched sorted, so `EXPERIMENTAL DESIGN`
goes first, the SDRF has a published MD5 and verifies cleanly, and the run looks
healthy right up to the peak list. One passing check ahead of it is enough to read
the failure as real corruption rather than as a missing expected value. The hash
above is the real MD5 of the intact `PRIDE_Exp_Complete_Ac_22134.pride.mgf.gz`,
re-measured 2026-12-16. Note also the licence: `EBI terms of use`, not CC0.
Per-project licences vary, which is why the manifest records the one it saw.

Raise `PER_CATEGORY` for the full set and add `"RAW"` to `WANT` only when you mean it.

**Write the manifest.** It records `submissionType`, the dataset DOI, the paper, the
licence and the per-file MD5 — everything a methods section needs and everything a
directory of `.mzid` files cannot tell you six months later. The licence in
particular is per-project (`Creative Commons Public Domain (CC0)` here) and is worth
capturing at download time rather than re-deriving.

### When the whole project is the point

For a 66 GB PARTIAL submission, a per-file HTTPS loop is the wrong tool. Get the
transfer roots from the API and hand them to something built for it:

```python
import json, urllib.request

V3 = "https://www.ebi.ac.uk/pride/ws/archive/v3"
ACC = "PXD050610"

def api(path):
    with urllib.request.urlopen(V3 + path, timeout=120) as r:
        return json.loads(r.read())

roots = api(f"/projects/files-path/{ACC}")
files = api(f"/projects/{ACC}/files/all")
total = sum(f["fileSizeBytes"] for f in files)
raw = [f for f in files if f["fileCategory"]["value"] == "RAW"]

print(f"{ACC}: {len(files)} files, {total/1e9:.1f} GB "
      f"({len(raw)} RAW files at {sum(f['fileSizeBytes'] for f in raw)/1e9:.1f} GB)")
print(f"FTP root   : {roots['ftp']}")
print(f"Globus     : {roots['globus'][:78]}...")
print()
print("# whole project over HTTPS, resumable, one connection:")
print(f"wget -c -r -nH --cut-dirs=6 --no-parent "
      f"{roots['ftp'].replace('ftp://ftp.pride.ebi.ac.uk/', 'https://ftp.pride.ebi.ac.uk/')}/")
print()
print("# one file, then verify it against the repository's own MD5:")
one = min(files, key=lambda f: f["fileSizeBytes"])
url = next(v["value"] for v in one["publicFileLocations"] if v["name"] == "FTP Protocol")
print(f"curl -C - -O {url.replace('ftp://ftp.pride.ebi.ac.uk/', 'https://ftp.pride.ebi.ac.uk/')}")
print(f"curl -s {V3}/files/checksum/{ACC} | grep {one['fileName']}")
print()
print("# Aspera, when the transfer is large enough to be worth the client:")
asp = next(v["value"] for v in one["publicFileLocations"] if v["name"] == "Aspera Protocol")
print(f"ascp -QT -l 300m -P33001 -i <aspera-key> {asp.rsplit('/', 1)[0]}/ ./{ACC}/")
```

```
PXD050610: 27 files, 66.5 GB (25 RAW files at 66.5 GB)
FTP root   : ftp://ftp.pride.ebi.ac.uk/pride/data/archive/2025/11/PXD050610
Globus     : https://app.globus.org/file-manager?origin_id=47772002-3e5b-4fd3-b97c-18cee38d...
```

It prints the commands rather than running them, which is the right default at this
size. Globus is the sane route for a whole large project onto a cluster; the Aspera
endpoint needs the public EBI key file, so plain HTTPS with `-c` is usually less
trouble.

Vendor raw formats need a converter before most open tooling will read them —
`.raw`, `.d`, `.wiff` and `.tdf` are all proprietary containers. That conversion step
is the real cost of going back to the spectra, which is what the COMPLETE filter
spares you. It is *not* the ordinary cost of a PARTIAL submission: a PARTIAL carries
`SEARCH` files with the identifications already in them, and the raw files are only
on the critical path when you need to re-search rather than re-read.

## Going the other way — from a protein to datasets

`/proteins/{uniprot_accession}` lists the PRIDE projects whose identifications
include a given protein. It is the only reverse index the API exposes and it is
genuinely useful for *has anyone seen this protein, and where*.

```python
import json, urllib.error, urllib.request

V3 = "https://www.ebi.ac.uk/pride/ws/archive/v3"
CONTROL = "P9WHE3"          # small, indexed; proves the route answers at all

def fetch(url, timeout):
    """(code, body, failure) — `code` is None when there was no answer at all."""
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return r.status, r.read(), None
    except urllib.error.HTTPError as e:
        return e.code, e.read(), None
    except Exception as e:
        return None, b"", f"{type(e).__name__}: {e}"

def projects_reporting(uniprot_accession):
    """PRIDE projects whose identifications include this protein.

    Returns a list, or None for 'this accession is not in the protein index'. A 404
    means that, NOT 'never observed' — the index covers the submissions PRIDE has
    processed, so absence is not evidence.

    What *also* is not evidence: a route change, a gateway error page, an index
    outage. All three arrive as a 404 and used to come back as the same None this
    example prints as "not in the protein index". So a 404 reads as absence only
    when its body is the API's own JSON error envelope AND a protein known to be
    indexed still resolves in the same run. Everything else raises.

    A 200 is checked too, by VALUE. The record echoes the accession that was asked for
    in `requested_accession` — a record for a different protein is a substitution, not
    an answer, and `P00533`'s 7,272 projects used to pass for `P04637`. `{"projects":
    null}` and a missing key are malformed bodies, not empty indexes; the record's own
    `n_datasets` is an independent count of the same list, so a disagreement means it
    arrived truncated; and the ids have to be distinct, because a list padded with
    copies of one project satisfies any count.
    """
    asked = uniprot_accession.strip().upper()
    code, body, failure = fetch(f"{V3}/proteins/{uniprot_accession}", 600)
    if failure:
        raise RuntimeError(f"/proteins/{uniprot_accession} did not answer ({failure})")
    try:
        rec = json.loads(body)
    except ValueError:
        rec = None
    if not isinstance(rec, dict):
        raise RuntimeError(f"/proteins/{uniprot_accession} HTTP {code}: body is not a "
                           f"JSON object ({body[:80]!r}) — an error page, not an answer")
    if code == 200:
        projects, n = rec.get("projects"), rec.get("n_datasets")
        got = str(rec.get("requested_accession") or "").strip().upper()
        if got != asked:
            raise RuntimeError(f"/proteins/{uniprot_accession} HTTP 200 returned the record "
                               f"for {rec.get('requested_accession')!r} — a substituted "
                               f"record, not an answer about this accession")
        if not isinstance(projects, list):
            raise RuntimeError(f"/proteins/{uniprot_accession} HTTP 200 with "
                               f"projects={projects!r} — malformed, not an empty index")
        if n != len(projects):
            raise RuntimeError(f"/proteins/{uniprot_accession}: n_datasets {n} != "
                               f"{len(projects)} project ids returned — truncated response")
        if len(set(projects)) != len(projects):
            raise RuntimeError(f"/proteins/{uniprot_accession}: {len(projects)} ids but only "
                               f"{len(set(projects))} distinct projects — a padded list")
        return projects
    if code != 404:
        raise RuntimeError(f"/proteins/{uniprot_accession} HTTP {code}: {rec}")
    if rec.get("status") != 404 or not str(rec.get("path") or "").endswith("/" + uniprot_accession):
        raise RuntimeError(f"/proteins/{uniprot_accession}: a 404 whose body is not this "
                           f"accession's error envelope ({rec}) — an error from somewhere "
                           f"else, not an absence here")
    if asked == CONTROL.upper():
        raise RuntimeError(f"the control {CONTROL} itself answered 404. It is a protein known "
                           f"to be indexed, so this is the index failing — the one reading "
                           f"that cannot be reported as an absence")
    probe, probe_body, probe_failure = fetch(f"{V3}/proteins/{CONTROL}", 600)
    try:
        probe_rec = json.loads(probe_body)
    except ValueError:
        probe_rec = None
    if (probe_failure or probe != 200 or not isinstance(probe_rec, dict)
            or not isinstance(probe_rec.get("projects"), list)):
        raise RuntimeError(f"/proteins/{uniprot_accession} answered 404 and the control "
                           f"{CONTROL} answered {probe_failure or probe} with "
                           f"{str(probe_body)[:60]} — the index is not answering, so this "
                           f"404 says nothing about the accession")
    return None

for prot in ("P04637", "P00533", "P68871", "P02768", "Q9BYF1"):
    hits = projects_reporting(prot)
    if hits is None:
        print(f"  {prot}: not in the protein index (says nothing about the archive)")
        continue
    if not hits:
        # A different answer from the 404 above, and a legitimate one: the accession IS
        # indexed and no project reports the protein. `hits[0]` below used to crash here.
        print(f"  {prot}: indexed, 0 projects report it")
        continue
    print(f"  {prot}: {len(hits)} projects, e.g. {', '.join(hits[:4])}")
    with urllib.request.urlopen(f"{V3}/projects/{hits[0]}", timeout=60) as r:
        p = json.loads(r.read())
    print(f"          {hits[0]} [{p['submissionType']}] {p['title'][:56]}")
```

```
  P04637: 4556 projects, e.g. PXD068489, PXD013112, PXD016924, PXD034932
          PXD068489 [COMPLETE] A landscape analysis of human SUMOylation: A comprehensi
  P00533: 7272 projects, e.g. PXD008068, PXD068489, PXD034932, PXD045864
          PXD008068 [PARTIAL] Quantifying missing (phospho)proteome regions with the b
  P68871: 9634 projects, e.g. PXD038782, PXD058436, PXD055814, PXD038985
          PXD038782 [PARTIAL] TOFIMS mass spectrometry-based immunopeptidomics refines
  P02768: 11182 projects, e.g. PXD024347, PXD024223, PXD038782, PXD058436
          PXD024347 [PARTIAL] Compatibility of distinct label-free proteomic workflows
  Q9BYF1: 1387 projects, e.g. PXD068489, PXD019938, PXD034932, PXD069825
          PXD068489 [COMPLETE] A landscape analysis of human SUMOylation: A comprehensi
```

**This index grew substantially during 2026, and the old advice about its gaps no
longer describes it.** On 2026-08-18 only three of these five resolved: P00533 (EGFR)
and Q9BYF1 (ACE2) both returned 404 despite appearing in a great deal of published
proteomics, and the three that did resolve reported well over an order of magnitude
fewer projects than they do now — P04637 (TP53) went from 131 projects to 4,556. On
2026-12-10 every real UniProt accession tried resolved, including ones outside the
human core: P0DTC2 (SARS-CoV-2 spike) returned 93 projects and P9WHE3
(*M. tuberculosis*) 54; on 2026-12-16 they returned 84 and 55, and on 2026-12-19 the
same 84 and 55. A 404 now means the accession itself is unknown here — `ZZZZZZ` and
`P99999999` each returned one on 2026-12-19, a plausible accession generally does not.

**Read a 404 here only when you can show the route was answering.** The index is one
Elasticsearch service, and its path appears in the 404 body: `{"timestamp": …,
"path": "/pride/elastic/ws/proteins/ZZZZZZ", "status": 404, "error": "Not Found"}`.
That envelope is the same for an unknown accession and for a backend failure dressed
as a 404, so the body alone cannot separate them — which is why the function above
re-probes a protein known to be indexed before it reports absence, and raises when
that control does not answer either. A 404 that only means "the index is down" was
previously indistinguishable from "this protein is not in the index", and this page
tells readers to report the latter in a methods section.

Three further things that envelope and that control have to establish, each of which
passed as an absence before. **The 404 has to be about the accession you asked for** —
`path` carries it, so a 404 naming some other route arrived during the request rather
than in answer to it. **The control's own 404 is not an absence**: `P9WHE3` is in the
index, so a 404 for it means the index stopped answering, and the lookup used to report
"not in the protein index" without issuing any probe at all. And **a control that
answered is not a control that answered with a record** — the probe read only the
status, so HTML served at 200 certified the absence; it now has to come back carrying a
`projects` list.

On the success path, `requested_accession` is what makes the record an answer about the
protein you asked for. The record for `P00533` is a perfectly valid record and passed
for `P04637` until the two were compared. That field echoes the **request**, not the
primary entry, so a secondary accession is handled rather than refused: `I6Y4C5`
returns `accession: P9WHE3` with `requested_accession: I6Y4C5`, measured 2026-12-24.

The record carries its own cross-check: `n_datasets` is an integer alongside the
`projects` list, and on all seven accessions measured on 2026-12-19 the two agreed
exactly. That makes a truncated list detectable, which `len(projects)` on its own is
not. The same record also splits the count into evidence tiers —
`n_datasets_strong` / `n_datasets_supported` / `n_datasets_weak`, 2,881 / 1,023 / 652
for P04637 — so the headline figure bundles strong and weak identifications together.
Which tier belongs in a given claim is a judgement this page does not make for you,
but quoting the total as "projects that detected this protein" overstates it.

**The counts are not monotonic, so do not treat them as a growth curve.** Every one of
the five fell between 2026-12-10 and 2026-12-16 — P04637 5,019 → 4,556, Q9BYF1 2,105
→ 1,387, P00533 7,612 → 7,272, P68871 9,831 → 9,634, P02768 11,295 → 11,182 — over six
days in which the archive itself gained 120 projects. The *example* accessions each
protein returns moved too. Whatever drives that (re-indexing is the obvious guess, but
this page has not established it) the number is a reading taken on a date, not a
cumulative total: quote it with the date attached, and re-measure rather than
extrapolating from the figures above.

Re-measured 2026-12-19: all five returned **exactly** the 2026-12-16 figures, and so
did P0DTC2 and P9WHE3, while `/projects/count` read 43,404 — 42 above the figure this
page recorded two days earlier. Re-measured again 2026-12-22 and a fourth time on
2026-12-24: the same five figures each time, and the same four example accessions
apiece, against `/projects/count` 43,461 and then 43,471. So the fall is not a steady
decline either: these five have been identical since 2026-12-16 while the archive
gained 42 projects to 2026-12-19, 57 more to 2026-12-22 and 10 more to 2026-12-24.
Four unmoved readings do not establish a period and neither does one fall, but
together they do rule out the one thing a reader is tempted to assume, that the series
tracks the size of the archive.

The epistemic caution still holds, in a weaker form: the index reports
identifications from the submissions PRIDE has processed, so a miss is still not
proof the protein was never observed. Never report "not detected in PRIDE" from this
endpoint — say "not in PRIDE's protein index", which is a statement about the index.
But treat the sparseness itself as a historical fact about this page rather than a
property of the endpoint, and re-measure before you design around it.

## Which API version, and what the version prefix does not do

The current base is `https://www.ebi.ac.uk/pride/ws/archive/v3`. Its own OpenAPI
document lives at `/v3/v3/api-docs` — the doubled `v3` is correct, not a typo, and
there is no `/api-docs` at the base. Re-read 2026-12-19: it still declares
`info.version` **3.0** and `openapi` **3.0.1**.

The trap is subtle and worth knowing before you debug something that looks like data
corruption. **`v1`, `v2`, `v3` and the unversioned path all return byte-identical
responses.** Requesting `/pride/ws/archive/v2/projects/PXD050610`,
`/v1/projects/PXD050610` and `/projects/PXD050610` produced the same MD5 as the v3
path; only a nonsense version like `/v9/` 404s. So the version prefix is accepted and
then ignored — everything is served by the v3 implementation.

The consequence: code written against v1 or v2 does not fail with a 404 telling you
to migrate. It gets HTTP 200 and the v3 body shape, which is different — v2 wrapped
results in a HAL envelope with `_embedded` and `page`, while v3 returns a bare list
and puts the count in a header. The failure surfaces as a `KeyError` or, worse, as an
empty result treated as no data. Pin `v3` explicitly in new code so the URL states
the shape you parse, and treat any surviving v1/v2 URL as already migrated.

## Other endpoints worth knowing

- `/status/{accession}` returns bare text, and it is the PRIDE endpoint that
  distinguishes an embargoed submission from one PRIDE does not hold. Three outcomes,
  all re-verified 2026-12-10, and **the third one changed** — see below:
  - `PUBLIC` in under a second — PRIDE-held and released (`PXD050610`, `PAD000052`,
    `PXD055605`, and the legacy `PRD000001`).
  - `PRIVATE` in under a second — **PRIDE-held and embargoed.** `PXD082700`,
    `PXD082701`, `PXD082706`, `PXD082707`, `PXD082709`, `PXD082710` and `PXD082740`
    each returned `PRIVATE` in under 0.8 s while `/projects/{accession}` returned 404
    for every one of them. Two more from the same band, `PXD082708` and `PXD082746`,
    answered `PRIVATE` on 2026-08-18 and answer `PUBLIC` now — their submitters
    released them, which is the state working as intended rather than a defect in the
    example. On 2026-08-18 ProteomeCentral independently reported all nine as
    `DatasetNotYetReleased` / `repository: PRIDE`.
  - `NOT_FOUND` in under a second — not PRIDE's accession at all. **This used to
    hang.** On 2026-08-18 `PXD082693` (iProX), `PXD073836` (MassIVE), `PXD082702`
    (iProX, embargoed), `PXD082711` (MassIVE, embargoed) and the nonexistent
    `PXD999999999` all timed out with no status code and no body; on 2026-12-10 all
    five return HTTP 200 with the body `NOT_FOUND` in under 0.6 s.

  So it is now a usable existence check as well as a release check, and code written
  against this page's earlier advice is carrying a 30-second timeout workaround it no
  longer needs. One ambiguity survives the change: `NOT_FOUND` covers *both* an
  accession held by another repository and one never issued, so it cannot tell iProX's
  `PXD082693` from the nonexistent `PXD999999999`. Splitting those two still needs
  ProteomeCentral, as in the resolver at the top of this page. Reach for `/status`
  *after* `/projects/{accession}` has 404'd, to find out which kind of 404 you have.
- `/projects/{accession}/similarProjects` returns full project records for related
  submissions, which is a better neighbourhood search than repeating your keyword.
- `/projects/reanalysis/{accession}` flags whether a reanalysis of the project exists.
  Despite the name it returns `{"scanAvailable": true}` rather than a list — verified
  for `PXD000561` (the draft human proteome) — and returns **404 with the message
  "The project accession is not in the database"** for a project with no reanalysis,
  including `PXD074038` and `PXD000001`, which plainly are in the database. Read that
  404 as "none", not as a bad accession.
- `/projects/count`, `/files/count`, `/findAllOrganismsCount`, `/stats/submitted-data`
  give archive-scale numbers for a methods paragraph.
- `/search/autocomplete?keyword=` returns title prefixes, useful for resolving a
  half-remembered dataset title.

## Limits worth stating in a write-up

- **PRIDE is half the field.** Say which repositories your survey covered. A PRIDE-only
  search silently excludes iProX, MassIVE, jPOST and PanoramaPublic, and iProX is
  currently the most active of them.
- **`total_records` can wobble by ±1 between identical calls.** On 2026-08-18
  repeated identical requests returned 931 and 932 for the same filter within
  seconds. It did not reproduce on 2026-12-10 — six identical calls all returned
  1034 — so treat it as intermittent rather than fixed. Either way, do not build an
  equality assertion on a hit count; assert direction and magnitude. The archive also
  moves under you — `keyword=liver` read 2,399 then 2,397 twenty minutes apart on
  2026-12-19 — which is drift rather than wobble, with the same consequence.
- **The API can be minutes-slow, and the slowness is not uniform.** On 2026-12-19
  `/projects/count` — a five-byte response — took 31 s during one window and under a
  second in another; `/projects/PXD055605/files/all` and `/files/checksum/PXD055605`
  (8,741 files each) did not complete inside 30 minutes; and `/search/projects` exceeded
  a 60-second read timeout once. It recovered: on 2026-12-22 `/projects/count` answered
  in 0.84 s, `/files/count` in 2.62 s and the whole `## Try it` block in 57 s — but
  `/projects/PXD055605/files/all` still took 220 s for 10,215,606 bytes in that same
  hour, and a cold `## Try it` took 10,732 s on 2026-12-25 — the spread is between
  requests and not only between days. The file host is separately flaky at the TCP layer:
  2 of 8 requests to one `ftp.pride.ebi.ac.uk` file and 4 consecutive requests to a
  project directory were refused outright on 2026-12-22 before the next one answered
  normally, which arrives as a `URLError`, not a status code. On 2026-12-24 the bad
  window was back and it had moved to a different route: `/projects/{acc}` and
  `/files/getCountOfFilesByType` answered in 1-3 s, `/projects/PXD055605/files/all` took
  260 s for 10,215,606 bytes (38 KiB/s), `/files/checksum/PXD055605` had not finished
  after 36 minutes, and a **single 100-record `/search/projects` page**, sorted by
  submission date, did not finish inside 240 s filtered or inside 200 s unfiltered. Size
  the timeouts in your own code for the bad window, retry a refused connection, run
  requests serially rather than in parallel, and **never** treat a timeout as an empty
  result. A page size that answers in a second on a good day is the first thing to reduce
  on a bad one.
- **`submissionType` describes the deposit, not the quality.** COMPLETE means a
  standard format was supplied, not that the FDR was sensible, the FASTA was right,
  or the quantification is comparable to yours. That judgement is in the protocol
  text.
- **Structured metadata is submitter-declared and often thin.** `diseases`,
  `softwares` and `quantificationMethods` are frequently empty on datasets that
  clearly have all three — PXD050610 declares no disease at all. Absence of a facet
  value is not absence of the thing.
- **`identifiedPTMStrings` reflects what was searched, not what is biologically
  present.** PXD050610 lists iodoacetamide derivatisation, which is the alkylation
  reagent, alongside real modifications.
- **Withdrawn and superseded datasets exist.** ProteomeXchange keeps a version
  number per accession; a reanalysis of "the" dataset may not be the version the
  paper used.
- **The file index can under-report the project directory.** `/files/all` and
  `/projects/{acc}/files/count` read the same index, so they always agree with each
  other and never reveal the gap. State the count you enumerated *and* say you
  reconciled it against `/files/checksum/{accession}`; on `PXD000001` that is the
  difference between 9 files and 12.
- **"Not in PRIDE" is three claims, not one.** Wrong repository, embargoed, and never
  issued all look identical from `/projects/{accession}`. Do not write "the accession
  is invalid" on the strength of a 404.

## Try it

A self-contained check that this skill still works. Public data, no account, no key,
nothing downloaded — this is a shape assertion against the live API, which is the
failure mode a URL check cannot see.

**This block is a second implementation, not a test of the code above it.** It
re-creates its own three-line `api`, `text` and `code` helpers and writes every check
inline; it does not import or re-run `where_is`, `audit_listing`, `manifest`,
`identifications` or `projects_reporting`. So the **63 checks** below —
counted from the block's own syntax tree, not sampled — say that the API this page is
written against still behaves as described. They do not exercise the page's own
failure paths. Those were covered separately, by replaying injected failures through
the page's own functions; the counts are in `verified.against`.

**At most 62 of those 63 can execute in one run.** The embargo check puts two asserts in
the branch that fires when the scan finds an embargoed accession and one in the branch
that fires when the band is empty — so 62 run when it finds one and 61 when it does not.
"63 of 63 passing" is not a reading anybody can take; report what ran, and which branch.

**Data** — live PRIDE v3 endpoints and six named public datasets:

    https://www.ebi.ac.uk/pride/ws/archive/v3/search/projects?keyword=liver&pageSize=1
    https://www.ebi.ac.uk/pride/ws/archive/v3/projects/PXD050610
    https://www.ebi.ac.uk/pride/ws/archive/v3/projects/PXD074038
    https://www.ebi.ac.uk/pride/ws/archive/v3/projects/PXD000001/files/all
    https://www.ebi.ac.uk/pride/ws/archive/v3/files/checksum/PXD000001
    https://ftp.pride.ebi.ac.uk/pride/data/archive/2025/03/PXD055605/

`PXD050610` is a human cardiac aging study (heart, Orbitrap Fusion Lumos, DIA), a
**PARTIAL** submission paired with GEO series GSE263566. `PXD074038` is a hepatic
GSTM3 co-immunoprecipitation study, a **COMPLETE** submission with mzIdentML results.
The other four are the counter-examples this skill was corrected against:

- `PXD055605` — 8,741 files, to prove `/files/all` is genuinely unpaginated. Its
  **project directory on the file server** is read as well, because it is the one
  inventory here that the API's index does not produce.
- `PXD000001` — the archive's first dataset, where the file index lists 9 files and the
  checksum manifest 11 (housekeeping excluded), and they share only 7: four data files on
  disk are missing from the index, and the 2 generated files it does list have no MD5.
- `PRD000749` — a legacy `PRIDE`-type submission whose file records carry a
  **40-character SHA-1** where every modern record carries `""`.
- `PAD000052` — an `AFFINITY` submission on a `PAD` accession whose `RESULT` is an
  Olink `.csv`, not a PSI format.

The embargo check resolves its own accession at run time from the band below the newest
public submission, because any specific embargoed accession becomes public eventually.
All datasets are public and need no account or licence acceptance. Last confirmed
reachable 2026-12-24.

**The project directory listing is deliberately not in `datasets:`, and must not be
added back.** `https://ftp.pride.ebi.ac.uk/pride/data/archive/2025/03/PXD055605/` is an
Apache autoindex: measured 2026-12-24 it answers HTTP 200,
`content-type: text/html;charset=UTF-8`, 2,319,060 bytes, listing the same 8,741 files
the API indexes plus `checksum.txt`. The registry's dataset probe refuses `text/html`
at 200 on principle — a host that has put a login page in front of its data answers in
exactly that shape, and the headers cannot tell the two apart. The refusal is right and
the declaration was wrong, so what is declared for this host is a file the probe can
verify: `.../PXD055605/RC_PPi_01-M838-B04-SM00GR-K-P10187-2.protein.tsv`, HTTP 200,
`text/tab-separated-values`, `Content-Length: 209894` on 2026-12-22 — a `SEARCH` file
inside the very directory the block reads. The listing stays covered here, by the
block, where its content type is expected rather than suspicious. That host also
refuses TCP connections intermittently, as *Limits* above records.

**Budget time, and do not read slowness as failure.** Cold runs have taken **57 s, 2,588 s
and 10,732 s** on different days; *The API can be minutes-slow* under *Limits* records what
moved. The code's timeouts are per socket read, not per request, so a dribbling response
is not bounded by them — a `TimeoutError` here is about the service, not about the skill.

```python
import html, json, re, urllib.error, urllib.parse, urllib.request

V3 = "https://www.ebi.ac.uk/pride/ws/archive/v3"

def api(path, timeout=300):
    with urllib.request.urlopen(V3 + path, timeout=timeout) as r:
        return json.loads(r.read()), dict(r.headers)

def text(path, timeout=300):
    with urllib.request.urlopen(V3 + path, timeout=timeout) as r:
        return r.read().decode()

# PRIDE's own text for a /projects accession it does not hold: measured 2026-12-24, that
# 404 is text/plain, 105 bytes, this sentence then the accession. A gateway 404 page
# carries no such sentence; an Apache one echoing the path WOULD carry the accession —
# so both halves are asserted.
NO_PROJECT = "The project accession is not in the database"

def code(url, timeout=90):
    """(http_status, body_text) — not parsed, because this endpoint's 404 is plain text."""
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return r.status, r.read().decode(errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(errors="replace")

# --- 1. the search response is a bare LIST and the hit count is a HEADER ---
hits, hdr = api("/search/projects?" + urllib.parse.urlencode(
    {"keyword": "liver", "pageSize": 1}))
if not (isinstance(hits, list)): raise AssertionError(type(hits))
total = int(hdr["total_records"])
if not (total > 1000): raise AssertionError(total)

SEARCH_FIELDS = ["accession", "title", "projectDescription", "dataProcessingProtocol",
                 "sampleProcessingProtocol", "projectTags", "keywords", "doi",
                 "submissionType", "publicationDate", "updatedDate", "submissionDate"]
missing = [f for f in SEARCH_FIELDS if f not in hits[0]]
if not (not missing): raise AssertionError(f"search record lost fields: {missing}")

# --- 2. pageSize is capped server-side; asking for more is silently truncated ---
big, _ = api("/search/projects?keyword=liver&pageSize=1000")
if not (len(big) == 100): raise AssertionError(len(big))

# --- 3. an unknown filter FIELD is ignored, not rejected: same count as no filter ---
# The unfiltered total is re-read HERE, beside the other two, instead of being compared
# with check 1's reading from minutes earlier. That removes the drift the comparison
# used to have to absorb: `keyword=liver` read 2,399 and then 2,397 twenty minutes apart
# on 2026-12-19, and 2,413 against 2,415 inside one run on 2026-12-22. Three adjacent
# reads need a tolerance for the ±1 wobble between identical calls (931 against 932,
# 2026-08-18), not for an archive being written to while the block runs. 1% of the count
# covers that with room to spare and still separates the two cases, because the gap
# being detected is the whole filter — 2,415 against 1,053, not a few rows.
_, h_none = api("/search/projects?" + urllib.parse.urlencode(
    {"keyword": "liver", "pageSize": 1}))
_, h_ok = api("/search/projects?" + urllib.parse.urlencode(
    {"keyword": "liver", "filter": "organisms==Homo sapiens (human)", "pageSize": 1}))
_, h_typo = api("/search/projects?" + urllib.parse.urlencode(
    {"keyword": "liver", "filter": "organism==Homo sapiens (human)", "pageSize": 1}))
unfiltered = int(h_none["total_records"])
narrowed, ignored = int(h_ok["total_records"]), int(h_typo["total_records"])
if not (abs(ignored - unfiltered) <= max(5, unfiltered // 100)): raise AssertionError((ignored, unfiltered))
# How FAR the real filter narrows is a property of this keyword and this organism on
# the day, not of the API: it is reported, not asserted. A floor on it refuses a
# legitimately smaller slice, and the claim being checked here is only that the plural
# field is honoured while the singular one is dropped.
if not (narrowed < ignored): raise AssertionError((narrowed, ignored))

# --- 4. submissionType vocabulary, and PARTIAL outnumbering COMPLETE ---
fac, _ = api("/facet/projects?keyword=liver&facetPageSize=10")
st = fac["submissionType"]
if not ({"COMPLETE", "PARTIAL"} <= set(st)): raise AssertionError(st)
if not (st["PARTIAL"] > st["COMPLETE"]): raise AssertionError(st)

# --- 5. /projects/{acc} returns CvParam OBJECTS where search returned strings ---
# Every claim below is about these two named projects, so the first thing checked is
# that these two records arrived. Replacing both accessions in the responses left the
# whole block green while it talked about two other datasets.
partial, _ = api("/projects/PXD050610")
complete, _ = api("/projects/PXD074038")
if not (partial["accession"] == "PXD050610"): raise AssertionError(partial["accession"])
if not (complete["accession"] == "PXD074038"): raise AssertionError(complete["accession"])
if not (isinstance(hits[0]["organisms"][0], str)): raise AssertionError("search organisms should be strings")
if not (partial["organisms"][0]["name"] == "Homo sapiens (human)"): raise AssertionError(partial["organisms"])
if not (partial["submissionType"] == "PARTIAL"): raise AssertionError(partial["submissionType"])
if not (complete["submissionType"] == "COMPLETE"): raise AssertionError(complete["submissionType"])
# Released dates do not move, and the GEO link is the paired transcriptomics this page
# sends readers to. Both were substitutable without failing anything: 1900-01-01 and
# GSE1 both passed. The GEO link is checked for MEMBERSHIP, not equality — PRIDE adds
# cross-references to published projects (PXD055605 carries eight), and the claim here
# is that this series is among them, not that it is the only one.
if not (partial["publicationDate"] == "2025-11-17"): raise AssertionError(partial["publicationDate"])
if not (complete["publicationDate"] == "2026-05-20"): raise AssertionError(complete["publicationDate"])
if not ("geo:GSE263566" in (partial["otherOmicsLinks"] or [])):
    raise AssertionError(partial["otherOmicsLinks"])

# --- 6. the top-level `doi` is PRIDE's dataset DOI, never the paper's ---
if not (partial["doi"] == ""): raise AssertionError(repr(partial["doi"]))
if not (complete["doi"] == "10.6019/PXD074038"): raise AssertionError(complete["doi"])
paper = partial["references"][0]
if not (paper["pubmedID"] == 40915658 and paper["doi"] == "10.1111/acel.70219"): raise AssertionError(paper)
if not (complete["references"][0]["pubmedID"] == 0): raise AssertionError(complete["references"])

# --- 7. RESULT and SEARCH are different FORMATS of processed identifications ---
# Not "COMPLETE has identifications and PARTIAL has none": PRIDE requires SEARCH on
# every PARTIAL submission and those files carry the identifications. What the
# PARTIAL project lacks is a PSI standard format the repository can link to spectra.
#
# Assert the COUNTS and the FILENAMES, not the keys. `{"SEARCH": 0}` satisfies
# `"SEARCH" in p_types` while saying the opposite of what this check claims — so key
# presence cannot carry that half. The other direction is the same mistake inverted:
# `"RESULT" not in p_types` fails a response that reports `{"RESULT": 0}`, and PRIDE's
# own project pages display zero-valued buckets, so the absence is read as a count of
# zero however it is spelled. The category totals are then reconciled against
# /files/count, which is a different endpoint, and the format claim is read off the
# extensions rather than inferred from the label.
p_types, _ = api("/files/getCountOfFilesByType/PXD050610")
c_types, _ = api("/files/getCountOfFilesByType/PXD074038")
if not (p_types.get("RESULT", 0) == 0): raise AssertionError(p_types)
if not (isinstance(p_types.get("SEARCH"), int) and p_types["SEARCH"] >= 1): raise AssertionError(p_types)
if not (isinstance(c_types.get("RESULT"), int) and c_types["RESULT"] >= 1): raise AssertionError(c_types)
if not (sum(p_types.values()) == int(text("/projects/PXD050610/files/count"))): raise AssertionError(p_types)
if not (sum(c_types.values()) == int(text("/projects/PXD074038/files/count"))): raise AssertionError(c_types)

p_files, _ = api("/projects/PXD050610/files/all")
c_files, _ = api("/projects/PXD074038/files/all")
p_search = [f["fileName"] for f in p_files if f["fileCategory"]["value"] == "SEARCH"]
c_result = [f["fileName"] for f in c_files if f["fileCategory"]["value"] == "RESULT"]
if not (len(p_search) == p_types["SEARCH"] and p_search): raise AssertionError((p_search, p_types))
if not (len(c_result) == c_types["RESULT"] and c_result): raise AssertionError((c_result, c_types))
# Distinct files, not a count filled with copies: five repeats of one mzIdentML
# satisfied both the count and the suffix test.
if not (len(set(c_result)) == len(c_result)): raise AssertionError(c_result)
if not (not [f for f in p_files if f["fileCategory"]["value"] == "RESULT"]):
    raise AssertionError("the PARTIAL project's listing carries a RESULT file")
# The COMPLETE project's RESULT really is mzIdentML, and the PARTIAL project's
# SEARCH really is not a PSI format. `RESULT` alone would not have said either.
# Compared on the same stem and the same suffix list that `identifications()` uses
# further up — two spellings of one test in two places is how they drift apart. One
# trailing `.gz` is removed, because a SEARCH file named `unexpected.mzid.gz` ends in
# `.gz` and slipped past a bare `.mzid` test, and a gzipped mzIdentML is still one.
PSI_SUFFIXES = (".mzid", ".mzidentml", ".mztab", "_mztab.txt", "_mztab.tsv", ".mztab.txt")

def psi_stem(n):
    low = n.lower()
    return low[:-3] if low.endswith(".gz") else low
if not (all(psi_stem(n).endswith(".mzid") for n in c_result)): raise AssertionError(c_result)
if not (not any(psi_stem(n).endswith(PSI_SUFFIXES) for n in p_search)): raise AssertionError(p_search)

# --- 8. file locations are ftp:// and Aspera only; MD5s live elsewhere ---
files, _ = api("/projects/PXD074038/files/all")
sdrf = next(f for f in files if f["fileName"].endswith(".sdrf.tsv"))
protos = {v["name"] for v in sdrf["publicFileLocations"]}
if not (protos == {"FTP Protocol", "Aspera Protocol"}): raise AssertionError(protos)
if not (sdrf["checksum"] == ""): raise AssertionError(repr(sdrf["checksum"]))
cols = text("/files/checksum/PXD074038").splitlines()[1].split("\t")
# 32 characters is not 32 hex characters: `!` repeated 32 times satisfied the length
# test. And the row has to name a file this project actually has, or the manifest
# being read is not this project's.
if not (len(cols) == 3 and re.fullmatch(r"[0-9a-fA-F]{32}", cols[1])): raise AssertionError(cols)
if not (cols[0] in {f["fileName"] for f in files}): raise AssertionError(cols[0])

# --- 9. /files/all really is unpaginated, on a project of several thousand files ---
# The absolute count is an OBSERVED value: PRIDE adds files to published projects
# (check 10 below records one such addition), so pinning 8,741 would fail on a valid
# response. What is invariant is that /files/all is not truncated at the paginated
# sibling's cap, so that is what is asserted; the count itself is reported. What is
# NOT asserted is completeness — see the last paragraph of this check.
#
# `len(/files/all) == /files/count` on its own is TWO READS OF ONE INDEX, and length
# is all it looks at: an array of 8,741 copies of a single record satisfies it, and
# so does a JSON object with 8,741 keys. Two sides agreeing is not a reference. So
# the records are checked for distinctness, and the resulting name set is reconciled
# against the project DIRECTORY on the file server — a different host and a different
# system, which is the only inventory here that is not derived from the API's index.
HOUSEKEEPING = {"submission.px", "README.txt", "checksum.txt"}
big_files, _ = api("/projects/PXD055605/files/all")
if not (isinstance(big_files, list)): raise AssertionError(type(big_files))
big_declared = int(text("/projects/PXD055605/files/count"))
big_names = {f["fileName"] for f in big_files}
if not (len(big_files) == big_declared): raise AssertionError((len(big_files), big_declared))
if not (len(big_names) == len(big_files)):
    raise AssertionError(f"/files/all returned {len(big_files)} records for only {len(big_names)} distinct names")
if not (len(big_files) > 100):
    raise AssertionError(f"PXD055605 returned {len(big_files)} files where it held 8,741 on 2026-12-24 — "
    f"either /files/all now stops at the paginated sibling's cap of 100, or this "
    f"project changed. The cap is what is being tested; check which it is.")
if not (len(api("/projects/PXD055605/files?pageSize=1000")[0]) == 100):
    raise AssertionError("paginated sibling caps at 100")

ftp_root = api("/projects/files-path/PXD055605")[0]["ftp"]
with urllib.request.urlopen(
        ftp_root.replace("ftp://ftp.pride.ebi.ac.uk/", "https://ftp.pride.ebi.ac.uk/") + "/",
        timeout=300) as r:
    page = r.read().decode(errors="replace")
# Apache autoindex. Skip the sort links (?C=…) and the parent link (ends in /). An
# href is URL-escaped as well as entity-escaped, so both are undone: a file called
# `valid name.raw` is served as `href="valid%20name.raw"` and failed to reconcile
# against its own API record.
on_disk = {urllib.parse.unquote(html.unescape(m))
           for m in re.findall(r'href="([^"?/]+)"', page)} - HOUSEKEEPING
if not (len(on_disk) >= big_declared): raise AssertionError((len(on_disk), big_declared))
if not (big_names <= on_disk):
    raise AssertionError(f"indexed but not in the project directory: {sorted(big_names - on_disk)[:5]} — "
    f"note that files under generated/ are indexed and are not in this top-level listing")
# And the tail. The page to ask for is the one the DIRECTORY's extent implies, not the
# index's: truncation that caps /files/all and /files/count together satisfies every
# length test above and is visible only against a size neither of them produced. The
# earlier version walked BACKWARD to the first non-empty page, which accepted page 86
# as the tail when the index stopped at 8,700 and the directory still held 8,741.
last_page = (len(on_disk) - 1) // 100
tail, _ = api(f"/projects/PXD055605/files?pageSize=100&page={last_page}")
if not (tail):
    raise AssertionError(f"the project directory holds {len(on_disk)} files, so page {last_page} of "
              f"the paginated sibling should not be empty — the index is short of the "
              f"directory, whatever /files/count says")
tail_names = {f["fileName"] for f in tail}
if not (tail_names <= big_names):
    raise AssertionError(f"/files/all is missing the tail of the project: {sorted(tail_names - big_names)[:5]}")
# What this does NOT establish is that the inventory is complete. The directory is the
# only independent reference here and it is a SUPERSET, not an equal: PRIDE adds files
# to published projects and the index lags, which is exactly what PXD000001 shows in
# check 10. So the difference is measured and REPORTED below rather than asserted — a
# non-zero count there is a file on the file server that /files/all does not mention.
undermatched = sorted(on_disk - big_names)

# --- 10. THE FILE INDEX IS NOT THE DIRECTORY. PXD000001: 9 indexed, 12 on disk. ---
# The absolute count is an observed value and PRIDE does add files to old projects:
# this asserted `== 8` until 2026-12-10, when a community-annotated SDRF made it 9.
# What is invariant is that the index agrees with /files/count and is SHORTER than
# the manifest, so that is what is pinned here; the count is reported, not asserted.
one_files, _ = api("/projects/PXD000001/files/all")
one_names = {f["fileName"] for f in one_files}
one_manifest = {l.split("\t")[0] for l in text("/files/checksum/PXD000001").splitlines()[1:] if l.strip()}
if not (len(one_names) == int(text("/projects/PXD000001/files/count"))): raise AssertionError(len(one_names))
if not (len(one_manifest) > len(one_names)): raise AssertionError((len(one_manifest), len(one_names)))
unlisted = (one_manifest - one_names) - HOUSEKEEPING
# Pin the NAMES, not just how many. Asserting the count plus one filename passed
# even when three of the four omissions were swapped for other files, which is a
# check that cannot see the thing it exists to detect.
NOT_INDEXED = {"PRIDE_Exp_mzData_Ac_22134.xml.gz",
               "PXD000001_mztab.txt",
               "TMT_Erwinia_1uLSike_Top10HCD_isol2_45stepped_60min_01-20141210.mzML",
               "TMT_Erwinia_1uLSike_Top10HCD_isol2_45stepped_60min_01-20141210.mzXML"}
if not (unlisted == NOT_INDEXED):
    raise AssertionError({"missing": sorted(NOT_INDEXED - unlisted),
                                 "unexpected": sorted(unlisted - NOT_INDEXED)})

# --- 11. ...and files the index DOES list can have no published MD5 at all ---
md5s = {c[0]: c[1] for c in (l.split("\t") for l in
        text("/files/checksum/PXD000001").splitlines()[1:]) if len(c) >= 2}
generated = sorted(one_names - set(md5s))
# Pin the NAMES, as check 10 does. A prefix test passed for two invented filenames,
# and `all(g not in md5s for g in generated)` cannot fail at all — `generated` is
# DEFINED as `one_names - set(md5s)`, so re-asserting its own definition checks set
# arithmetic and nothing about PRIDE. What can fail is this: these two named files
# absent from the manifest, while a sibling in the same listing carries a real
# hexadecimal digest out of the same response.
if not (generated == ["PRIDE_Exp_Complete_Ac_22134.pride.mgf.gz",
                     "PRIDE_Exp_Complete_Ac_22134.pride.mztab.gz"]):
    raise AssertionError(generated)
with_md5 = sorted(one_names & set(md5s))
if not (with_md5):
    raise AssertionError("no indexed file has a published MD5 — the manifest is not covering this project")
if not (re.fullmatch(r"[0-9a-fA-F]{32}", md5s[with_md5[0]])):
    raise AssertionError((with_md5[0], md5s[with_md5[0]]))

# --- 12. the record's `checksum` is not always empty, and when set it is SHA-1 not MD5 ---
legacy, _ = api("/projects/PRD000749")
if not (legacy["submissionType"] == "PRIDE"): raise AssertionError(legacy["submissionType"])
legacy_files, _ = api("/projects/PRD000749/files/all")
digests = {len(f["checksum"]) for f in legacy_files}
if not (digests == {40}):
    raise AssertionError(f"legacy record checksums are 40-char SHA-1, got lengths {digests}")
if not (all(f["fileName"].endswith(".xml.gz") for f in legacy_files
           if f["fileCategory"]["value"] == "RESULT")):
    raise AssertionError("legacy RESULT is PRIDE XML, not mzIdentML")

# --- 13. AFFINITY is a PAD accession whose RESULT is not a PSI format ---
aff, _ = api("/projects/PAD000052")
if not (aff["submissionType"] == "AFFINITY"): raise AssertionError(aff["submissionType"])
aff_files, _ = api("/projects/PAD000052/files/all")
aff_result = [f["fileName"] for f in aff_files if f["fileCategory"]["value"] == "RESULT"]
if not (aff_result and aff_result[0].endswith(".csv")): raise AssertionError(aff_result)

# --- 14. EMBARGOED != NONEXISTENT, and PRIDE's own 404 cannot tell them apart ---
# /status used to HANG on an accession PRIDE does not hold; since 2026-12-10 it answers
# NOT_FOUND in under a second, so the discrimination this step needed ProteomeCentral
# for in August is now available from PRIDE itself. The never-issued half is asserted
# unconditionally on the fixed PXD999999999; the embargoed half needs a LIVE embargoed
# accession, which nobody can guarantee exists on a given day, so the band is widened to
# 60 and an empty one is REPORTED rather than failed — asserting over a valid state of the
# archive is how a check starts crying wolf.
never_code, never_body = code(f"{V3}/projects/PXD999999999")
if not (never_code == 404 and NO_PROJECT in never_body and "PXD999999999" in never_body):
    raise AssertionError(f"a never-issued accession 404s with PRIDE's own body naming it, not a gateway page: "
    f"HTTP {never_code} {never_body[:80]!r}")
NEVER = text("/status/PXD999999999", timeout=30).strip()
if not (NEVER == "NOT_FOUND"): raise AssertionError(f"never issued: /status said {NEVER[:40]!r}")

# ...and the other end of the same instrument, on a fixed accession whose answer does not
# move. A /status that said NOT_FOUND to EVERYTHING would answer all 60 with one of its
# three documented words, report an empty band, and read as a clean run — verified
# 2026-12-19 by injection. PXD050610 is released and stays released, so anything but
# PUBLIC means the endpoint has stopped discriminating.
# THE BOUND THESE TWO CONTROLS DO NOT REACH: they show PUBLIC and NOT_FOUND still arrive
# and say nothing about PRIVATE, so a /status collapsing only PRIVATE into NOT_FOUND
# passes both and prints the empty-band line. Stated in that line and in the note under
# this block rather than guarded: the control that would close it asserts a fixed
# accession stays embargoed, which the archive is entitled to break.
RELEASED = text("/status/PXD050610", timeout=30).strip()
if not (RELEASED == "PUBLIC"):
    raise AssertionError(f"/status no longer discriminates: a released project read {RELEASED[:40]!r}")

# A band NOBODY COULD READ is not an empty band: every accession has to come back with
# one of /status's three documented words before "none embargoed" is reportable.
# Injecting 404, 429, 500, 503 or an HTML body on every request used to print the same
# NOT EXERCISED line, so a PRIDE outage read as a fact about PRIDE's submissions.
PRIDE_STATUS = {"PUBLIC", "PRIVATE", "NOT_FOUND"}

def status_of(acc, tries=2):
    """One of PRIDE_STATUS, or None when PRIDE did not answer at all.

    None is not a status and must not be handled like one. The retry is for the
    transient timeout /status does occasionally throw on a first request; what it
    must not do is let a sustained failure pass as an answer.
    """
    for _ in range(tries):
        try:
            s = text(f"/status/{acc}", timeout=30).strip()
        except Exception:                 # HTTP error, timeout, reset
            continue
        if s in PRIDE_STATUS:
            return s                      # an error page is not a quieter NOT_FOUND
    return None

newest = next(r["accession"] for r in api(
    "/search/projects?pageSize=20&sortFields=submissionDate&sortDirection=DESC")[0]
    if r["accession"].startswith("PXD"))
held, scanned, unread = None, 0, []
for n in range(int(newest[3:]) - 1, int(newest[3:]) - 61, -1):
    acc = f"PXD{n:06d}"
    scanned += 1
    state = status_of(acc)
    if state is None:
        unread.append(acc)
    elif state == "PRIVATE":
        held = acc
        break
if held:
    held_code, held_body = code(f"{V3}/projects/{held}")
    if not (held_code == 404 and NO_PROJECT in held_body and held in held_body):
        raise AssertionError(f"an embargoed project 404s like a bad accession, same PRIDE body: HTTP {held_code} {held_body[:80]!r}")
    if not (status_of(held) == "PRIVATE"): raise AssertionError("/status is the discriminator")
else:
    if not (not unread):
        raise AssertionError(f"/status did not answer for {len(unread)} of the {scanned} accessions scanned "
        f"({unread[:5]}) — the band was not read, so it cannot be reported empty")
# NOT_FOUND spans 'another repository holds it' and 'never issued': PXD082693 is a
# public iProX dataset and reads the same as the nonexistent accession above.
if not (text("/status/PXD082693", timeout=30).strip() == "NOT_FOUND"):
    raise AssertionError("other-repo reads NOT_FOUND")

print("search        : list of", len(hits), "| total_records header:", total)
print("pageSize 1000 : server returned", len(big))
print("filter        : unfiltered ->", unfiltered, "| organisms== ->", narrowed,
      "| typo organism== ->", ignored)
print("submissionType:", json.dumps(st))
print("PXD050610     :", partial["submissionType"], "| file types", json.dumps(p_types))
print("              : doi", repr(partial["doi"]), "| paper PMID",
      paper["pubmedID"], paper["doi"], "| otherOmicsLinks", partial["otherOmicsLinks"])
print("PXD074038     :", complete["submissionType"], "| file types", json.dumps(c_types))
print("file locations:", sorted(protos), "| record checksum", repr(sdrf["checksum"]))
print("checksum TSV  :", cols)
print("PXD055605     : /files/all returned", len(big_files), "= /files/count", big_declared,
      "| project directory", len(on_disk),
      "| in the directory and not indexed:", undermatched[:3] or "none")
print("PXD000001     : index", len(one_names), "files | directory", len(one_manifest),
      "| NOT INDEXED:", sorted(unlisted))
print("              : indexed with no published MD5:", generated)
print("PRD000749     :", legacy["submissionType"], "| record checksum lengths:", digests,
      "(SHA-1, not the TSV's 32-char MD5)")
print("PAD000052     :", aff["submissionType"], "| RESULT", aff_result)
print("embargoed     :", f"{held} -> /projects 404, /status PRIVATE" if held
      else f"NOT EXERCISED - all {scanned} accessions below {newest} answered and none "
           f"read PRIVATE; this run cannot tell that band being empty from /status "
           f"having stopped reporting PRIVATE")
print("never issued  : PXD999999999 -> /projects 404, /status NOT_FOUND")
print("all shape assertions passed")
```

**Expect**

`all shape assertions passed` as the last line, and **exit status 0 from `python3`
itself**. The block is one Python file with nothing after it — no trailing `rm`, no
pipeline, no `|| true` — so the process's own status is the result: any assertion that
fires exits 1 and names the values it compared. Run it cold:
`COLD=$(mktemp -d) && cd "$COLD"`, then paste the block. Re-measured 2026-12-24 from a
fresh clone in a fresh `mktemp -d`: exit 0, 62 of the 63 assertions executed and
passed, with the embargo half exercised on `PXD089337` — and it took **2,588 seconds**,
against 57 on 2026-12-22. Nothing about the block changed to explain that; PRIDE's
search endpoint was serving a single 100-record page in minutes that day, which the
limits section above now records. Budget for the bad window, and read a long run as a
reading of the service rather than of the skill.

Invariants — these are the response *shape*, so a failure means the skill is wrong,
not that the archive grew:

- `/search/projects` returns a **bare JSON list**, and the hit count is only in the
  `total_records` **header**. Both halves of that are load-bearing; a HAL envelope
  reappearing, or the count moving into the body, breaks every paging loop written
  against this skill.
- All twelve named fields are present on a search record, including both protocol
  fields. A rename here silently empties the triage step.
- `pageSize=1000` returns exactly **100** rows on `/search/projects` and on
  `/projects/{acc}/files`. `/projects/{acc}/files/all` ignores `pageSize` and returns
  everything, **equal to `/files/count`** and well past the paginated cap. The
  equality is the invariant; PXD055605's absolute row count is an observed value and
  is reported rather than asserted, because PRIDE does add files to published
  projects. That equality is **two reads of one index and checks only a length**, so
  it is not left to carry the claim on its own: the records must be distinct files,
  and every indexed name must appear in the project **directory on the file server**,
  which is a different host and is not derived from the index at all. An array of
  8,741 copies of one record, and a JSON object with 8,741 keys, both satisfied the
  length equality — two sides agreeing is not a reference.
- **That check does not establish completeness, and this page used to say it did.** It
  establishes that `/files/all` is not capped, that its records are distinct, that its
  length equals `/files/count`, that every name it returns is in the project directory,
  and that the paginated sibling still answers on the page the **directory's** extent
  implies — a size neither API endpoint produces, and the only thing here that can see
  a truncation capping `/files/all` and `/files/count` together. The converse it cannot
  establish: the directory is a **superset** on this archive, as `PXD000001`'s four
  unlisted data files show. So `in the directory and not indexed` is **measured and
  printed** rather than asserted — empty both directions on 2026-12-24, on the same
  8,741 names — because a file PRIDE added and has not indexed yet looks identical from
  here to an index that came back short, and the first is a valid state of the archive.
- A **misspelled filter field is ignored, not rejected** — `organism==` returns the
  unfiltered total while `organisms==` narrows it. If those two ever agree, either
  the server started validating field names or the plural stopped working, and both
  change how you must write filters. The unfiltered total is now **re-read beside the
  other two** rather than taken from check 1 minutes earlier, with a tolerance of 1% of
  the count for the drift and the ±1 wobble the comment on that check records — enough
  to cover both and still separate 2,415 from 1,053. **How far the real filter narrows
  is reported, not asserted** — a floor on it refuses a legitimately smaller slice, and
  the claim being checked is only that the plural field is honoured and the singular
  one dropped.
- `submissionType` includes `COMPLETE` and `PARTIAL`, and **PARTIAL outnumbers
  COMPLETE**.
- The **same field has two shapes on two endpoints** — `organisms` is a list of
  strings from search and a list of CvParam objects from `/projects/{acc}`.
- **The top-level `doi` is never the publication.** PXD050610 has `doi: ""` with the
  paper in `references[0]`; PXD074038 has the PRIDE dataset DOI `10.6019/PXD074038`
  with `pubmedID: 0`. If `doi` ever equals a journal DOI, the field changed meaning.
- **`RESULT` appears for the COMPLETE project and not for the PARTIAL one**, and the
  PARTIAL one has `SEARCH`. Both are processed identifications; the difference is the
  format and whether PRIDE can link it to the spectra. The absence of `RESULT` means
  *parse the submitter's own search output*, **not** *reanalyse from raw* — only a
  project with neither category — **and no PSI-standard filename anywhere else in its
  listing** — needs that. The assertion is on the **counts and the filenames**, not on
  which keys exist: `{"SEARCH": 0}` satisfies `"SEARCH" in types` and says the
  opposite. The other side is the same mistake inverted, and this page shipped it —
  `"RESULT" not in types` **failed** a response spelling the absence as `{"RESULT":
  0}`, which PRIDE's own project pages display, so it is now read as a count either
  way. The category totals are reconciled against `/files/count`; the PARTIAL
  project's listing is checked for a `RESULT` record as well as its count; the
  COMPLETE project's five `RESULT` names must be five distinct names, because copies
  of one file satisfy a count; and the format half is read off the extensions with one
  trailing `.gz` removed, so a `SEARCH` file named `unexpected.mzid.gz` no longer
  passes for "not a PSI format".
- `publicFileLocations` offers exactly `{FTP Protocol, Aspera Protocol}` — **no
  HTTPS** — and the MD5 is a 32-character hex string in the second column of the
  checksum TSV.
- **The file index is not the project directory.** PXD000001 indexes 9 files while
  its checksum manifest lists 12. The assertion pins the *gap* and the **exact set of
  four omitted filenames**, not the absolute counts — those move when PRIDE adds a
  file to an old project, and on 2026-12-10 one did. Pinning the set rather than its
  size is deliberate: an earlier version asserted the count plus one filename, and
  that passed unchanged when three of the four omissions were substituted, so it
  could not see the drift it existed to catch. If the gap itself ever closes, good —
  but check it, do not assume it.
- **An indexed file can have no published MD5.** PXD000001's two `generated/`
  derivatives are absent from the manifest, so `md5s.get(name, "")` yields `""` and a
  naive equality check reports corruption on an intact file. The assertion pins the
  **two filenames** and requires a sibling in the same response to carry a real
  hexadecimal digest. It used to assert that the files absent from the manifest were
  absent from the manifest — true of any set defined as a difference, so it could not
  fail — and a prefix test on the names passed for two invented ones.
- **A populated record `checksum` is 40 hex characters, not 32** — SHA-1, on legacy
  `PRIDE`-type submissions. Every `PRD000749` record has one; every modern record has
  `""`.
- **`AFFINITY` lives on `PAD` accessions and its `RESULT` is not a PSI format.**
  ProteomeCentral does not know `PAD` accessions at all — documented at the top of
  this page, and no longer asserted here, because this check now talks only to PRIDE.
- **Embargoed and never-issued are different states behind the same 404 body.**
  `PXD999999999` returns 404 and `NOT_FOUND`, asserted unconditionally; a live
  PRIDE-held embargoed accession returns 404 and `PRIVATE`, asserted only *if the scan
  finds one* in the 60 accessions below the newest public submission. **Both 404
  assertions now read the BODY** for PRIDE's own `The project accession is not in the
  database` plus the accession asked for; they passed on generic HTML gateway pages
  before, which establish no PRIDE response at all. That is the test the protein control
  already made on its own 404 envelope — the twins are now consistent. An empty band is
  printed as `NOT EXERCISED` rather than failed, **and that requires the band to have
  been read**: every accession has to come back with one of `/status`'s three words, or
  the scan fails with the list of those that did not. Injecting a 404, 429, 500, 503 or an
  HTML body on all 60 used to print the line an unembargoed band prints.
- **One bound survives the scan's two controls, and is stated rather than guarded.** They
  require `PXD999999999` to read `NOT_FOUND` and the released `PXD050610` to read
  `PUBLIC`, without which a `/status` answering `NOT_FOUND` to *everything* would report
  an empty band and pass — confirmed by injection on 2026-12-19. **Neither covers
  `PRIVATE`.** A service collapsing only `PRIVATE` into `NOT_FOUND` passes both and
  prints the empty-band line: reproduced 2026-12-24 through this block's own check 14,
  which reported an empty band over 60 accessions **31 of which answered `PRIVATE`
  live**, both controls passing, where the same code unmutated stopped at the first one.
  Closing it needs a fixed accession asserted to *stay* embargoed, which submitters are
  entitled to end — `PXD082708` and `PXD082746` did between 2026-08-18 and 2026-12-10 —
  so the control would fail on the archive working as intended. So: a run that finds an
  embargoed accession demonstrates `PRIVATE` live; a run that finds none cannot separate
  an empty band from a `/status` that has stopped reporting it, and the printed line says
  so. `PXD082693`, public at iProX, also reads `NOT_FOUND`, so `/status` separates
  *PRIDE-held* from *not*, not the two kinds of `NOT_FOUND`.

Observed 2026-12-24 against API `info.version` **3.0** (OpenAPI 3.0.1), read off the
cold `## Try it` run itself — these move as the archive grows, so treat a mismatch as
drift to investigate rather than a failure:

- `keyword=liver` → 2431 hits · `organisms==Homo sapiens (human)` → 1066 ·
  submissionType facet `COMPLETE 418, PRIDE 15, PARTIAL 1998`. No `AFFINITY` bucket on
  that route, filtered or not; 49 of it live on `/pride-ap/search/projects` — see above
- PXD050610 → `{"SEARCH": 1, "EXPERIMENTAL DESIGN": 1, "RAW": 25}`, 27 files,
  66.5 GB, `otherOmicsLinks ['geo:GSE263566']`
- PXD074038 → `{"OTHER": 5, "SEARCH": 5, "EXPERIMENTAL DESIGN": 2, "RAW": 5,
  "PEAK": 5, "RESULT": 5}`, 27 files, ~688 MB
- PAD000052 → 3 files; `RESULT` is 1 × `.csv` and `RAW` is 1 × `.parquet`, so this
  `AFFINITY` project has no PSI format and no spectra
- PXD000001 → index 9 · manifest 12 rows, 7 of which cover an indexed file while the
  2 `generated/` derivatives have none · not indexed
  `['PRIDE_Exp_mzData_Ac_22134.xml.gz', 'PXD000001_mztab.txt', two 20141210 files]`
- PXD055605 → `/files/all` 8,741 = `/files/count` 8,741 = **8,741 names in the project
  directory**, with nothing in the directory the index does not list and nothing
  indexed the directory does not hold. That last figure is the one the check reports
  rather than asserts
- PXD050610, PXD074038 and PXD000001 each gained a community-annotated SDRF file since
  2026-08 (PXD074038's own `GSTM3_SDRF.sdrf.tsv` was already there), which is why several
  counts here are one higher than the 2026-08 run recorded
- Protein index: P04637 4,556 · P00533 7,272 · P68871 9,634 · P02768 11,182 ·
  Q9BYF1 1,387 — each equal to the record's own `n_datasets`, which is the
  cross-check the reverse lookup now makes. All five have now read identically on
  2026-12-16, 2026-12-19, 2026-12-22 and 2026-12-24; the fall recorded above happened
  between 2026-12-10 and 2026-12-16
- Archive scale: 43,471 projects · 3,974,436 files · 5,918 organisms
- The embargo check resolved `PXD089337`, the first hit in its scan below the newest
  public accession, on 2026-12-24. It will resolve a different accession on your run,
  and that is the check working

## Sources

- PRIDE Archive — https://www.ebi.ac.uk/pride/
- v3 REST API and its OpenAPI document —
  https://www.ebi.ac.uk/pride/ws/archive/v3/ and
  https://www.ebi.ac.uk/pride/ws/archive/v3/v3/api-docs
- ProteomeXchange, for accessions PRIDE does not hold —
  https://proteomecentral.proteomexchange.org/
- PSI standard formats, mzML and mzIdentML — https://www.psidev.info/
- SDRF-Proteomics, the experimental design format —
  https://github.com/bigbio/proteomics-sample-metadata
- Perez-Riverol et al. (2025) *Nucleic Acids Research* 53, D543-D553 —
  https://doi.org/10.1093/nar/gkae1011
- Deutsch et al. (2023) *Nucleic Acids Research* 51, D1539-D1548 —
  https://doi.org/10.1093/nar/gkac1040

PRIDE submissions are public and most carry an explicit CC0 dedication, which the
per-project `license` field states. Cite the PRIDE resource paper and the original
submitters' publication — the one in `references[]`, not the dataset DOI alone —
when you reuse a dataset.
