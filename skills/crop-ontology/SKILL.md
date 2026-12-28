---
name: crop-ontology
description: Resolve crop trait, method and scale definitions from Crop Ontology — the CGIAR breeding vocabulary, 40 ontologies read over BrAPI v1, each observation variable saying what was measured, by which method, on which scale, at which growth stage. Routes around off-by-one paging and self-contradicting pagination metadata.
category: data
license: CC-BY-4.0
author: Heureka Labs
version: 1.1.0
tags: [public-data, ontology, plant-breeding]
covers: [crop ontology, cropontology, observation variable, trait dictionary, grain yield, plant height, disease severity, method, scale, phenotyping, field trial, plant breeding, agronomic, germplasm, cultivar, wheat, rice, maize, cassava, barley, sorghum, sweet potato, banana, soybean, chickpea, cowpea, yam, groundnut, brapi, cgiar]
papers: [PMID:22476066, PMID:22934074, PMID:30903186, PMID:37255566]
access: [open]
platform: brapi
datasets: ["https://cropontology.org/brapi/v1/calls", "https://cropontology.org/brapi/v1/ontologies?pageSize=100", "https://cropontology.org/brapi/v1/variables/CO_321:0001199", "https://cropontology.org/brapi/v1/variables/CO_334:0000019", "https://cropontology.org/brapi/v1/traits/CO_334?page=0&pageSize=50", "https://cropontology.org/ontos_stats", "https://cropontology.org/ontology/CO_334/rdf"]
allowed-tools: Read, Write, Edit, Bash
verified:
  date: 2026-12-24
  against: Crop Ontology BrAPI v1 at cropontology.org (live 2026-12-24; 40 ontology records, 38 in ontos_stats; all 40 RDF documents downloaded and read again; CO_321 version 2019-02-15, CO_334 version 2016-02-08) / Python standard library only, run on 3.14 and the guard suite re-run on 3.9.6 / macOS arm64, no key; the Try it block re-run end to end 2026-12-28 after it gained a check count (41 checks ran, 0 failed, exit 0)
  executed: 10
  unverified: 0
---

# Crop Ontology — what a trait column in a phenotyping dataset actually means

Crop Ontology is the curated vocabulary of **crop traits, methods and measurement scales**
used across CGIAR and the international breeding community. Its unit is the **observation
variable**: not "plant height" but *this* trait, measured by *this* method, recorded on
*this* scale, at *this* growth stage, defined by *this* institution. Two field trials that
both recorded "vigour" are only comparable if they used the same variable, and that is the
question this skill answers.

Use it when you have a trait column in a breeding or phenotyping dataset and need to know
what was measured and how, when you need to reconcile two trials that used different words
for the same thing, or when you are writing variables into a BrAPI-speaking breeding
database and need the canonical ids. `/brapi/v1/ontologies` returns **40 ontology
records** — wheat, rice, maize, cassava, barley, sorghum, potato, banana, soybean,
chickpea, cowpea, yam and more.

**Ontologies are not crops, and the service counts them two ways.** `/brapi/v1/ontologies`
returns 40 records; `/ontos_stats`, the service's own statistics endpoint, declares
`"Number of ontologies": 38` and lists 38. The two missing from the statistics are the two
non-conforming ids, `SP` and `POLAPGEN_BARLEY`. And neither number is a crop count: the
catalogue lists Barley (`CO_323`) and Barley Trait POLAPGEN (`POLAPGEN_BARLEY`)
separately, `SP` is the Solanaceae Phenotype Ontology and covers a family, and Woody Plant
Ontology (`CO_357`) is scoped to woody plants in general rather than to one crop. Every
figure below says which of the two populations it is over.

**What you need: nothing.** The API is anonymous. No key, no account, no registration.

**The data's terms are stated in four places and they do not all agree.** The website says
one thing and the BrAPI records say another, and if you redistribute a derived trait
dictionary the difference decides which licence your version carries. Read "Terms of use"
below first. The `license` in this skill's frontmatter is this page's, never the data's.

## Terms of use

Four statements, each with the source it was read from, the subject it is attached to and
the version it names. All read 2026-12-24.

| source | subject | says |
|---|---|---|
| the site footer, on every page of `cropontology.org` | "Crop Ontology", the service as a whole | "licensed under a Creative Commons Attribution 4.0 International License", linking `creativecommons.org/licenses/by/4.0/` |
| the About page | "the crop ontologies" | "The CO provides the crop ontologies under a CC BY 4.0 license" |
| the `licence` field on each BrAPI ontology record — all 40 read | that one ontology record | `CC BY-SA 4.0`, on all 40, as a bare string with no URL |
| `dcterms:license` inside the RDF — **all 40 files downloaded and read** | the `owl:Ontology` header in that file | `https://creativecommons.org/licenses/by/4.0/`, on all 40, and on no other subject in any of them |

Read the fourth row carefully. The licence in the RDF does **not** sit on the ontology's
own IRI. It sits on an `owl:Ontology` element whose `rdf:about` is the shared namespace
root `https://cropontology.org/rdf/` — the same subject in every ontology's file — and
what identifies the crop is that element's `rdfs:label` ("Cassava ontology"). So the
helper returns the header's licence separately from every other one in the document, and
reads each licence as a **direct child** of the element carrying it — a `dcterms:license`
on an `rdf:Description` nested inside the header's own `rdfs:seeAlso` describes that other
resource, and a search of the header's subtree reports it as the ontology's. All forty
files were downloaded again on 2026-12-24: every one carries exactly one header
`dcterms:license`, all forty give the same CC BY 4.0 URL, none carries one on any other
subject, and the 37 with nested descriptions (8 to 24 each) carry no licence on any.

**The header label does not reliably name the crop, so do not identify a file by it.**
37 of the 40 headers carry an `rdfs:label` and 3 carry none, and six of the 37 carry
*two*: CO_325's are "Banana ontology" and "Plantain ontology", CO_337's are "ontology"
and "Groundnut ontology", CO_324's are "Sorghum ontology" and "sorghum ontology". Which
of the two arrives first moves between fetches, so there is no "the" label on those six —
and a rule reading "the first label must contain the BrAPI `ontologyName`" therefore
fails on a set that changes between fetches. On 2026-12-24 it failed for six; the weaker
rule, that *any* label must contain it, failed for four (Castor bean →
"Castorbean ontology", Fababean → "Faba bean ontology", Sugar Kelp trait → "Sugar Kelp
ontology", Woody Plant Ontology → "WoodyPlant ontology"). The reverse rule is no better:
"Bambara groundnut ontology" contains Groundnut's name and both of CO_331's labels
contain Potato's. So the helper reports every header label it finds and decides nothing
from it.

CO_369 is worth naming: `/ontos_stats` credits it with 0 traits, and its RDF is 1,251
bytes holding the six schema properties and the licensed ontology header and no terms at
all. The licence statement is there; the ontology is not. `SP` and `POLAPGEN_BARLEY` are
1,251 bytes of the same shape, and those three are exactly the three headers with no
`rdfs:label` — so a download check demanding the file contain terms of the ontology it
asked for refuses three real files, and one falling back to the label has nothing to read.
What the helper refuses is a file carrying terms of a *different* ontology and none of its
own, and a document carrying neither a term nor an ontology header: a bare `<rdf:RDF/>` is
valid XML and not an ontology, and publishing one over a kept file is how an outage
becomes an empty crop. All 40 carry a header, and a file with the header and no terms is
accepted, with the term count and the labels reported.

The share-alike is the material difference: CC BY asks for attribution, CC BY-SA
additionally requires that an adaptation you distribute carry the same licence. Nothing on
the service explains which statement governs.

What follows from that:

- **Reading, querying and reporting are unaffected.** Every statement above is a permissive
  Creative Commons licence; none restricts use, none is non-commercial, and attribution
  satisfies all four. Cite the ontology, its id and its version.
- **Redistributing a derived trait dictionary is the case that turns on it, and the
  individual dictionary is the thing to check.** Each crop ontology is contributed by a
  CGIAR centre or a partner institution, and the site's catalogue links a per-ontology
  "Download trait dictionary" at `cropontology.org/report/{ontologyDbId}`, so a single
  dictionary travels on its own. Nothing measured here establishes the terms of any one
  contributed dictionary: the site policy is a statement by the service about the
  collection, not a grant by each contributor. Ask its curator before republishing one,
  and do not read a site footer as covering a file somebody else wrote.
- **The service has a field for the contributor's terms and leaves it empty.** Every
  ontology record carries a `copyright` key and an `auhtors` key (spelled that way in the
  payload), and on 2026-12-24 both were `null` on all 40. `licence_fields()` returns both
  keys and `## Try it` counts and prints them. So the absence of a per-contributor
  statement in BrAPI is an empty field, not evidence that none exists — the slot is there
  and unfilled, which is the opposite of a positive answer.
- **Assert that the `licence` field is there, not what it says** — and nothing at all
  about the other two. The values are curated data on a mutable record and can change
  without the ontology's `version` string moving; a centre filling in its `copyright`, or
  the `auhtors` typo being corrected, is this catalogue being edited rather than this page
  being wrong. The helper checks the `licence` field is **present** and reports every
  value it read, dated. Treat a changed value as drift to investigate, not as a failure.

## The data model

Four objects, and the fourth is a composition of the other three:

- **Ontology** — one per crop ontology, id `CO_` plus three digits (`CO_321` Wheat,
  `CO_334` Cassava), plus two non-conforming ids, `SP` (Solanaceae Phenotype) and
  `POLAPGEN_BARLEY`. Each record carries a `version` timestamp and the `licence` field
  above.
- **Trait** — what is observed. `CO_321:0000017` is "Grain number", class `Agronomic`,
  entity `Grain`, attribute `Number`.
- **Method** — how it is obtained. `CO_321:0000391` is "GN Computation", class
  `Computation`.
- **Scale** — what it is recorded in. `CO_321:0000392` is "grain/m2", dataType `Numerical`.
  Ordinal and nominal scales carry `validValues.categories`.
- **Observation variable** — the three composed, with the field metadata that makes them
  comparable: `growthStage`, `contextOfUse`, `institution`, `scientist`, `synonyms`.
  `CO_321:0001199` is wheat grain number per square metre, computed, after physiological
  maturity, curated by CIMMYT. A trait name on its own is not an answer: "Storage Root
  Size" in cassava resolves to two variables on different scales.

The scale data types are `Code`, `Duration`, `Nominal`, `Numerical`, `Ordinal`, `Text`
and `Date` — the seven `/brapi/v1/variables/datatypes` returned on 2026-12-24, read
directly rather than by any block here.

## Traps

1. **The advertised collection route is broken, which is not the same as absent.**
   `/brapi/v1/calls` advertises six routes, and `variables` — the unfiltered collection —
   is one of them. It answered **HTTP 500 with a 4,064-byte `text/html` body** on
   2026-12-24, bare and with `?pageSize=1`, as it did on 2026-12-22. So the route exists
   in the service's own contract and is currently faulty; a 500 may be fixed tomorrow,
   where "there is no such path" would imply a decision somebody made. Say which you mean.

   **This page's flagship endpoint is a live instance of the defect class the skill has to
   survive** — an advertised route answering 500 with an HTML body. Nothing here may report
   it as "no variables": the helper raises with the status attached, and `## Try it`
   asserts that a status came back rather than an empty collection. **Which** status is
   not asserted: a 503 or a JSON error body would be the same kind of answer, and a repair
   is drift to record, not a failure of this page.

2. **There is a per-ontology variable collection, at the same URL shape as a single
   record.** `/brapi/v1/variables/{ontologyDbId}` — documented on the service's API help
   page and answering: on 2026-12-24 `/brapi/v1/variables/CO_334` returned HTTP 200 with a
   `totalCount` of 379, which is the figure `/ontos_stats` publishes for cassava's
   variables. The service tells a collection from a record by whether the id carries a
   colon: `result` is a bare list for `/variables/CO_334` and the record object itself for
   `/variables/CO_334:0000019`. Code that treats the two the same breaks on whichever it
   did not expect. **The 379 is a declared total, not what arrives**: that request returned
   ten records, so reading `result` and reporting its length gives 10 of 379 and no error.
   No helper here builds on this route; this is one request, dated.

3. **The pagination block contradicts itself, so none of its arithmetic can be used.**
   `/calls` answers with
   `{"pageSize": 1, "currentPage": 0, "totalCount": 6, "totalPages": 1}` — six items at a
   page size of one, in a single page — and delivers all six; `/variables/datatypes` does
   the same with seven. `currentPage` merely echoes whatever you asked for: `page=9` on
   a six-page collection of cassava traits comes back as `currentPage: 9`, carrying the
   last window's 35 rows. All read 2026-12-24. **Only `totalCount` is worth anything here,
   and only by checking it against the rows that actually arrived.** Every collection in
   the helper does exactly that, and refuses a *first* page with no `totalCount` rather
   than treating a short page as the end. `currentPage` is checked nowhere: a host that
   normalised page 0 to 1 would be refused for being more correct. What catches a wrong
   window here is row identity.

4. **Paging is off by one, and silently loses records.** `page=0` and `page=1` return the
   *same* first window; from `page=2` on the offset is `(page - 1) * pageSize`. But
   `totalPages` is computed as if paging were ordinary, so the last window sits at
   `page=totalPages`, one past where a normal client stops, and a page beyond that repeats
   the last window rather than coming back empty. Walking cassava's 285 traits as
   `page=0..totalPages-1` returns 300 rows holding only **250 distinct traits — 35
   missing, 12% of the ontology — with no error anywhere**.

   The fix is not to skip `page=1`: a walk that asks 0, 2, 3, 4 … drops the second window
   the day this service starts paging the ordinary way, and a helper that silently drops a
   window is worse than the defect it works around. The walk here asks for **every page in
   turn** and tolerates exactly one thing — page 1 arriving as page 0's window again,
   identical row for identical row. It returns all 285 here and all of them on a server
   that pages normally, and a row count cannot tell the two apart.

5. **`result` arrives in four different shapes.** A bare list (`/traits/{id}`,
   `/variables/{ontologyDbId}`); an object whose `data` is a flat list (`/calls`,
   `/variables/datatypes`); an object whose `data` is a list *wrapping* one list, so the
   records sit at `data[0]` (`/ontologies`); and the record itself
   (`/variables/{observationVariableDbId}`). Code written against one breaks on the next.

6. **A variable id the service does not hold returns HTTP 200.** The body is
   `{"result": {}}` — and the pagination still reports `totalCount: 1`. So a miss looks
   like a hit, and the count is not evidence of one. That empty object is the **only**
   shape this skill reads as "no such variable", and only when it is this service's answer
   to the id that was asked for: a redirect is not followed, so an empty answer from
   another id cannot be attributed to this one, and an error the service reports for
   itself in `metadata.status` raises instead. On a collection route the same `{}` is a
   malformed answer and raises, because an unreadable reply is not an empty one.

7. **An unknown ontology id returns HTTP 500 with an HTML page**, not a 404 and not JSON —
   and checking the id against the ontology list does not settle it.
   `/traits/POLAPGEN_BARLEY`, `/traits/SP` and `/traits/CO_369` all answered 500 on
   2026-12-24, for ids that `/brapi/v1/ontologies` lists and the site's own catalogue
   shows; `/ontos_stats` credits CO_369 with exactly 0 traits. So "no such ontology", "a
   listed ontology whose traits route does not work", "the service is broken" and **"this
   ontology genuinely has no traits"** are one status here: no ontology on this service
   answers the traits route with an empty list, so the empty case cannot be told from the
   broken one on that route at all. Do not read either as data.

8. **Ids carry a colon and are case-sensitive.** `CO_321:0001199`. The colon is part of
   the key, not a namespace separator you may drop, and it must survive URL construction —
   it is legal unencoded in a path segment. The ontology prefix identifies the crop, and it
   is worth checking: a row count cannot tell you that a wheat trait arrived in a cassava
   walk.
9. **`method.formula` can be a curation placeholder.** Wheat's GN Computation carries the
   literal string `xxxx` while the real formula sits in the method's prose description.
   Never present `formula` to a reader as if it were an equation; read `description`.
10. **Ordinal categories are deliberately half-empty.** A 7-point scale arrives as
    `["1 =", "2 =", "3 = Low", "4 =", "5 = Intermediate", "6 =", "7 = High"]`. The blanks
    are unlabelled intermediate points, not missing data, and dropping them renumbers the
    scale. So are the numbers around it: a scale minimum of `0` and a `decimalPlaces` of
    `0` are values, and a table that omits those columns makes zero and missing the same
    thing in the file a reader keeps.
11. **BrAPI v1 only.** `/brapi/v2/calls` answers 404, so a v2 client cannot even complete
    discovery here. Nothing was found at v2 and nothing on the service advertises it.
12. **`/get-ontology/{id}` is not a route** despite looking plausible — it 404s at both
    `/get-ontology/CO_334` and `/brapi/v1/get-ontology/CO_334`, as does
    `/brapi/v1/ontologies/CO_334`. The real paths are `/brapi/v1/…`, `/ontology/{id}/rdf`
    and `/ontos_stats`.
13. **The RDF download is not byte-stable, and the size moves too.** `rdf:nodeID`
    blank-node ids are regenerated per request, statement order moves, and the number of
    schema declarations in the document varies, so the file differs between two fetches of
    the same ontology — in its SHA-256, and in its length as well. Measured on 2026-12-24,
    two fetches each of three ontologies, which is what `## Try it` section 8 does and
    prints:

    | ontology | bytes | top-level subjects | terms of that ontology | SHA-256 | content digest |
    |---|---|---|---|---|---|
    | CO_334 Cassava | 1,254,174 both | 1,992 both | 1,985 both | differs | same |
    | CO_370 Apple | 155,079 then 155,124 | 194 then 196 | 187 both | differs | same |
    | CO_374 Red clover | 79,649 then 79,672 | 101 then 102 | 94 both | differs | same |

    Read cassava's row against the other two. The SHA-256 differed on all three, and the
    byte count moved on two of the three — so a file hash reports a change that did not
    happen whether or not the length moves with it, and a length that held still is no
    evidence the content did. On 2026-12-22 cassava's own bytes moved (1,254,198 then
    1,254,199) where today they did not. What was stable across all six fetches, both days,
    is the set of terms of the ontology itself and a digest over them. Pin work to the
    `version` string, fetch once, keep the file, and compare digests rather than files. A
    digest difference between two fetches is still a question about which snapshot you were
    served before it is evidence of recuration.
14. **Two endpoints count the same quantity and disagree, for a quarter of the
    ontologies.** `/traits/{id}` read for all 40 listed ontologies on 2026-12-24 answered
    for 37 — `SP`, `POLAPGEN_BARLEY` and `CO_369` answer 500 — and returned **5,999
    distinct traits and 8,201 distinct observation variable ids**, against the **6,102
    traits and 8,309 variables** `/ontos_stats` publishes. 26 of the 37 agree with the
    statistics endpoint exactly; 11 do not, and in every one of the 11 the read is the
    lower figure: Cowpea 169 against 201, Banana 302 against 331, Pearl millet 60 against
    69, Chickpea 78 against 86, Soybean 76 against 83, Cotton 173 against 178, Rice 264
    against 268, Groundnut 121 against 124, Pigeonpea 59 against 62, Lentil 64 against 66,
    Sugar Kelp 67 against 68 — the same eleven, with the same pairs, as on 2026-12-22. The
    rows that arrived matched `/traits`'s own `totalCount` in all 37 cases, so the
    disagreement is between the two endpoints and not in the reading. The statistics
    endpoint is a second instrument, not a check on the first. Name which one a figure
    came from.

    No block here makes that pass: `count_terms()` with no argument walks every ontology
    at 50 rows a page, about 170 requests and an hour and a half. One page of
    `pageSize=2000` each returns the same figures in 37 requests and 34 minutes, which is
    how this one was made — at one page the off-by-one cannot arise, and every route's
    rows matched its declared total. "Count what the service holds" ships three instead.
15. **Three ontologies' RDF carries another namespace's terms, and that is correct.**
    `CO_333` Beet, `CO_348` Brassica and `CO_356` Vitis hold 11, 7 and 2 top-level
    subjects under `https://cropontology.org/rdf/UO:…` — the Units Ontology — beside
    1,565, 453 and 482 subjects of their own. All 40 files were downloaded again on
    2026-12-24 and those are still the only three, with those counts. A download check
    that refuses any file carrying a term outside the ontology it asked for therefore
    refuses three real ontology files; this page's earlier version did exactly that, and
    measuring all forty is what found it.
    What the check here refuses is a file carrying foreign terms and **none** of its own.

## Setup

Writes `cropont.py` into the current directory: standard library only, Python 3.9 or later
(run on 3.9.6 and 3.14.6). Running the block again leaves an existing copy alone.

```bash
if [ -e cropont.py ]; then echo "cropont.py already exists; not overwriting it"; else
cat > cropont.py <<'PY'
"""Small Crop Ontology client: ontologies and their licence fields, variables,
traits, counts and export."""
import http.client, json, re, tempfile, os, urllib.error, urllib.parse, urllib.request

API = "https://cropontology.org/brapi/v1"
RDF = "https://cropontology.org/ontology/{}/rdf"
STATS = "https://cropontology.org/ontos_stats"
UA = "crop-ontology-skill/1.0 (heurekaskills)"
# An observation variable, trait, method or scale id: an ontology prefix, a colon, digits.
ID_RE = re.compile(r"^[A-Za-z0-9_]+:[0-9]+$")
ONT_RE = re.compile(r"^[A-Za-z0-9_]+$")
JSON_TYPES = ("json",)
# RDF/XML as this service labels it, plus the two generic XML types. An allowlist, not a
# substring: `application/xhtml+xml` contains "xml" and is an HTML error page.
XML_TYPES = ("application/rdf+xml", "text/xml", "application/xml")


class CropOntError(Exception):
    """The request failed, or the reply was not the shape this service documents.

    Carries the HTTP `status`, the `path`, the `content_type` and the first bytes of
    the body, so a caller can assert on the status it actually received rather than
    on the bare fact that something was raised.
    """

    def __init__(self, message, status=None, path=None, content_type="", body_head=""):
        super().__init__(message)
        self.status, self.path = status, path
        self.content_type, self.body_head = content_type, body_head


class NotFound(Exception):
    """The service answered, and holds no such record.

    Raised only on this service's own documented miss — HTTP 200 with an empty
    `result` object on `/variables/{id}`, with nothing reported in metadata.status. A
    404, a 429, a 5xx, an HTML body at 200, a truncated body, a redirect elsewhere or
    an unreachable host is a failure, never a miss, and raises CropOntError with the
    status attached.
    """

    def __init__(self, message, var_id=None):
        super().__init__(message)
        self.var_id = var_id


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """Do not follow a redirect; report it, with where it pointed.

    A redirect is not an answer to the question that was asked, and following one
    answers a different question in silence: a 301 from `/variables/A` to
    `/variables/B` returns B's record, and `{"result": {}}` for a B this service does
    not hold then reads as "there is no A". Off the host it is worse. Returning None
    turns the 3xx into an HTTPError carrying its own status, so `_read` reports it
    with its Location and nothing downstream has to reason about which URL answered.
    Measured 2026-12-24: not one of the nine routes this helper uses redirects, and
    every URL built here is https, which is where `http://cropontology.org` 301s to.
    """

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


_OPENER = urllib.request.build_opener(_NoRedirect)


def _read(req, timeout, expect, label):
    """Open `req` and return a complete 200 body, or raise saying what arrived instead.

    Five ways a failure reads as "no data" unless you look for it: a status other
    than 200 (urllib hands 2xx to the caller, so a 206 partial arrives looking like
    success); a body that stops short of what the host framed; an empty body; an
    error page served with status 200; and a redirect, which answers a question
    nobody asked. The status and the Content-Type are captured before the body is
    read and are attached to every error raised here, the ones raised while reading
    included, so a truncated partial answer still says which status and type it
    arrived with. A non-200 is refused without reading the body at all.

    `expect` is a tuple of acceptable Content-Type substrings, compared case-folded:
    a substring test for "xml" alone accepts `application/xhtml+xml`, an HTML error
    page.
    """
    status = ctype = None
    body = None
    try:
        with _OPENER.open(req, timeout=timeout) as r:
            status = r.status
            ctype = r.headers.get("Content-Type", "") or ""
            if status == 200:
                body = r.read()
    except urllib.error.HTTPError as e:
        try:
            head = e.read(600).decode("utf-8", "replace")
        except Exception:
            head = ""
        where = (e.headers or {}).get("Location")
        raise CropOntError(
            f"HTTP {e.code} for {label} — the service answered with an error; that is "
            "not the same as holding no such record"
            + (f". It redirected to {where}, which is a different question and is not "
               "followed here" if where else ""),
            status=e.code, path=label, body_head=head,
            content_type=(e.headers.get("Content-Type", "") if e.headers else "")) from None
    except urllib.error.URLError as e:
        raise CropOntError(f"could not reach {label}: {e.reason} — no answer is not an "
                           "empty answer", path=label) from None
    except http.client.IncompleteRead as e:
        raise CropOntError(f"{label}: the body stopped short — {len(e.partial)} bytes "
                           f"arrived at HTTP {status} with Content-Type {ctype!r}, "
                           f"{e.expected} more were framed; a truncated answer is not a "
                           "short one", status=status, path=label,
                           content_type=ctype or "") from None
    except (http.client.HTTPException, ConnectionError, TimeoutError) as e:
        raise CropOntError(f"{label}: the connection failed part-way through the answer "
                           f"at HTTP {status} ({type(e).__name__}: {e})", status=status,
                           path=label, content_type=ctype or "") from None
    if status != 200:
        raise CropOntError(f"HTTP {status} for {label}; only 200 is a whole answer, and "
                           "206 is by definition a partial body",
                           status=status, path=label, content_type=ctype)
    if not body:
        raise CropOntError(f"{label}: HTTP 200 with an empty body",
                           status=status, path=label, content_type=ctype)
    low = ctype.lower()
    if not any(t in low for t in expect):
        raise CropOntError(f"{label}: HTTP 200 with Content-Type {ctype!r}, which is none "
                           f"of {', '.join(expect)} — an error page served as a success "
                           "is the commonest way a fault reads as no data",
                           status=status, path=label, content_type=ctype,
                           body_head=body[:600].decode("utf-8", "replace"))
    return body, status, ctype


def _advise(err, path):
    """Add this service's route-specific instruction, keeping the status intact."""
    base = path.split("?")[0]
    if err.status == 500 and base == "/variables":
        err.args = (err.args[0] + ". Trap 1: this advertised route has answered 500 since "
                    "the page was written — broken, not empty. Scope by ontology with "
                    "traits(ontology_id), or fetch one id with variable(var_id).",)
    elif err.status == 500 and base.startswith("/traits/"):
        err.args = (err.args[0] + ". Trap 7: an unknown ontology id and a real server "
                    "fault are both 500 here, so check the id against ontologies().",)
    return err


def _json(url, label, timeout=180):
    """GET a URL that should answer with JSON, and return the decoded value."""
    req = urllib.request.Request(url, headers={"User-Agent": UA,
                                               "Accept": "application/json"})
    try:
        body, status, ctype = _read(req, timeout, JSON_TYPES, label)
    except CropOntError as e:
        raise _advise(e, label) from None
    try:
        return json.loads(body)
    except ValueError:
        raise CropOntError(f"{label}: HTTP 200 and {len(body)} bytes that are not JSON",
                           status=status, path=label, content_type=ctype,
                           body_head=body[:600].decode("utf-8", "replace")) from None


def _get(path, timeout=180):
    """GET a BrAPI path and return the decoded JSON envelope.

    `metadata.status` is where BrAPI says something went wrong behind a 200, and an
    error reported there with an empty result is a fault, not a record that does not
    exist. It is read here, once, for every route, so no reader of a result has to
    ask. An entry whose `messageType` is ERROR raises, carrying the service's own
    words; INFO, WARNING and DEBUG do not, because a note beside a good answer is not
    a failure. Measured 2026-12-24: `status` is an empty list on every route read
    here, a miss at /variables/{id} included, so neither branch fires on anything the
    service currently returns.
    """
    env = _json(API + path, path, timeout)
    if not isinstance(env, dict) or "result" not in env:
        raise CropOntError(f"{path} returned no BrAPI result envelope", status=200,
                           path=path)
    said = [m for m in ((env.get("metadata") or {}).get("status") or [])
            if isinstance(m, dict)
            and str(m.get("messageType", "")).casefold() == "error"]
    if said:
        raise CropOntError(f"{path}: HTTP 200, and the service reported an error of its "
                           f"own in metadata.status: {said}", status=200, path=path)
    return env


def stats(timeout=120):
    """The service's own published counts, from /ontos_stats — outside /brapi/v1.

    Read 2026-12-24: it covers 38 ontologies, not the 40 that /brapi/v1/ontologies
    returns (`SP` and `POLAPGEN_BARLEY` are absent); its "Total number of terms" is
    exactly variables + traits + methods + scales while the per-crop "Number of
    terms" column sums to 449 more; and it is a second instrument rather than a check
    on the first, reporting 331 traits for CO_325 where a walk returns 302.

    What is returned is what arrived, keyed by ontology id, and a repeated id is
    refused: `len()` of a dict built from the rows would report two for `[A, A, B]`
    and discard one A without a word. No column name is required to be there — a
    restated headline is this service editing its own report, not a fault — so
    `overall` comes back whole and a caller reads the keys that arrived.
    """
    d = _json(STATS, "/ontos_stats", timeout)
    if not isinstance(d, dict) or "summary CO crops" not in d:
        raise CropOntError("/ontos_stats did not return the summary object it documents",
                           status=200, path="/ontos_stats")
    overall = d["summary CO crops"]
    rows = [r for r in d.get("summary per crop", [])
            if isinstance(r, dict) and r.get("Ontology ID")]
    per = {}
    for r in rows:
        oid = r["Ontology ID"]
        if oid in per:
            raise CropOntError(f"/ontos_stats lists {oid} twice under 'summary per crop' "
                               "— keying the rows by ontology id would discard one of "
                               "them and still count the right number")
        per[oid] = r
    return {"overall": overall, "per_ontology": per}


def _pagination(env):
    """The pagination block as the host sent it, each absent field as None.

    None and 0 are different answers. 0 is "the host says there are none", which can
    be checked against the rows; None is "the host said nothing", which cannot, and
    a guard written as `if total and ...` skips both — the two cases most likely to
    be wrong.
    """
    keys = ("totalCount", "totalPages", "pageSize", "currentPage")
    p = (env.get("metadata") or {}).get("pagination")
    if not isinstance(p, dict):
        return dict.fromkeys(keys)
    out = {}
    for k in keys:
        v = p.get(k)
        try:
            out[k] = None if v is None else int(v)
        except (TypeError, ValueError):
            out[k] = None
    return out


def _check_count(rows, pag, label):
    """Check the rows that arrived against the host's own totalCount.

    Only totalCount is used. This host's pagination arithmetic does not hold: /calls
    reports {"pageSize": 1, "currentPage": 0, "totalCount": 6, "totalPages": 1} —
    six items at a page size of one, in one page — so pageSize, currentPage and
    totalPages cannot be multiplied, divided or trusted here. totalCount is checked
    against the delivered rows rather than believed.

    An absent totalCount fails: a short answer with no pagination block is exactly
    what a truncated or half-built reply looks like. A totalCount of 0 with no rows
    passes, because an empty collection is a real answer.
    """
    total = pag["totalCount"]
    if total is None:
        raise CropOntError(f"{label}: the pagination block carries no totalCount, so the "
                           f"{len(rows)} rows that arrived cannot be certified as the "
                           "whole answer")
    if total < 0:
        raise CropOntError(f"{label}: totalCount is {total}")
    if len(rows) != total:
        raise CropOntError(f"{label}: {len(rows)} rows arrived, totalCount says {total}")
    return rows


def _rows(env, label):
    """The records from a *collection* envelope.

    Three shapes here (trap 5): a bare list (/traits/{id}); an object whose `data` is
    a flat list (/calls, /variables/datatypes); and an object whose `data` is a list
    wrapping one list, so the records sit at data[0] (/ontologies). A single record
    (/variables/{id}) is not a collection and goes through _record, because there an
    empty object is this service's documented miss and must not read as an empty one.
    """
    r = env["result"]
    if isinstance(r, list):
        return r
    if isinstance(r, dict) and isinstance(r.get("data"), list):
        d = r["data"]
        if len(d) == 1 and isinstance(d[0], list):
            return d[0]
        return d
    shape = type(r).__name__
    if isinstance(r, dict):
        shape += " with keys " + (", ".join(sorted(r)) or "none")
    raise CropOntError(f"{label}: unrecognised BrAPI collection shape — result is a {shape}")


def _record(env, var_id):
    """The one record from /variables/{id}, or NotFound.

    An id this service does not hold answers HTTP 200 with `{"result": {}}`, and the
    pagination reports `totalCount: 1` regardless — so neither the status nor the
    count is evidence of a hit. The empty object is the miss. Anything else that is
    not a record raises, because "the service sent something I cannot read" must not
    read as "there is no such variable".
    """
    r = env["result"]
    if not isinstance(r, dict):
        raise CropOntError(f"/variables/{var_id}: result is a {type(r).__name__}, "
                           "not a record")
    if not r:
        raise NotFound(f"{var_id} is not a variable this service holds — HTTP 200 with an "
                       "empty result object, which is this service's miss", var_id=var_id)
    if "observationVariableDbId" not in r:
        raise CropOntError(f"/variables/{var_id}: a non-empty result carrying no "
                           f"observationVariableDbId (keys: {', '.join(sorted(r)) or 'none'})")
    return r


def _by_field(field):
    """Identify a record row by its own id field."""
    def key(rec):
        if not isinstance(rec, dict):
            raise ValueError(f"a row is a {type(rec).__name__}, not a record")
        v = rec.get(field)
        if not v:
            raise ValueError(f"a record carries no {field}")
        return str(v)
    return key


def _walk(path_for_page, key_of, label):
    """Every record of a paged route here, walked around the off-by-one.

    Trap 4 has the defect: `page=0` and `page=1` return the same first window, from
    `page=2` the offset is `(page - 1) * pageSize`, and the last window sits at
    `page=totalPages`, one past where an ordinary client stops.

    The walk asks for every page in turn and tolerates exactly one thing: page 1
    arriving as page 0's window again, identical row for identical row. Skipping page
    1 instead would drop the second window the day the service pages normally. Any
    OTHER repeated row is refused — a collection of n rows holding n-1 distinct ids
    passes every count and is still wrong.

    It stops on `totalCount` from the first page, never on `totalPages`, whose
    arithmetic does not hold here (see _check_count), and there is no cap on the page
    index, so a server that caps `pageSize` below what was asked for is followed
    through however many pages it uses — an earlier version of this walk stopped at
    32 of 40 rows against a server answering valid four-row pages. What ends the loop
    instead is an invariant: every page after the tolerated repeat either adds a row
    no earlier page carried or raises, so the walk makes at most `totalCount` + 1
    requests and a cap could not fire.

    A LATER page carrying no pagination block is accepted if its rows complete the
    first page's total: the bound comes from page 0 and the final count check still
    has to pass. Measured 2026-12-24, every page of /traits/CO_334 and /ontologies
    carries the block, the last partial window included. `currentPage` is not checked
    at all (trap 3). What detects a wrong window here is row identity.
    """
    first = _get(path_for_page(0))
    total = _pagination(first)["totalCount"]
    if total is None:
        raise CropOntError(f"{label}: the first page carries no totalCount, so a walk "
                           "cannot know when it has finished")
    if total < 0:
        raise CropOntError(f"{label}: totalCount is {total}")
    seen, out, first_keys = set(), [], None

    def take(env, page, may_repeat_first=False):
        nonlocal first_keys
        pag = _pagination(env)
        if pag["totalCount"] is not None and pag["totalCount"] != total:
            raise CropOntError(f"{label}: page {page} reports totalCount "
                               f"{pag['totalCount']}, page 0 reported {total} — the "
                               "collection moved under the walk")
        rows = _rows(env, label)
        keys = []
        for rec in rows:
            try:
                keys.append(key_of(rec))
            except ValueError as e:
                raise CropOntError(f"{label}: page {page}: {e}") from None
        if may_repeat_first and keys and keys == first_keys:
            return 0, True
        for rec, rid in zip(rows, keys):
            if rid in seen:
                raise CropOntError(f"{label}: page {page} repeats {rid}, which an earlier "
                                   "row already carried — a repeated id is not a record, "
                                   "and a row count cannot see this")
            seen.add(rid)
            out.append(rec)
        if first_keys is None:
            first_keys = keys
        return len(keys), False

    added, _ = take(first, 0)
    if added == 0 and total > 0:
        raise CropOntError(f"{label}: the first page arrived empty while totalCount says "
                           f"{total} — an empty page is not an empty collection")
    page = 1
    while len(out) < total:
        added, repeated = take(_get(path_for_page(page)), page,
                               may_repeat_first=(page == 1))
        if not repeated and added == 0:
            raise CropOntError(f"{label}: page {page} added nothing new and the walk is "
                               f"at {len(out)} of {total} — the collection is shorter "
                               "than the service says it is")
        page += 1
    return _check_count(out, {"totalCount": total}, label)


def ontologies(page_size=100):
    """Every crop ontology, each with its version string and its own `licence` field.

    One window holds all 40 today. Fewer rows than the service's own totalCount is
    honest pagination and the walk collects the rest rather than refusing the answer;
    a repeated ontology id is refused even when the row count matches.
    """
    return _walk(lambda p: f"/ontologies?page={p}&pageSize={page_size}",
                 _by_field("ontologyDbId"), "/ontologies")


def variable(var_id):
    """One observation variable: the trait, the method and the scale composed into a record."""
    if not ID_RE.match(var_id):
        raise ValueError(f"{var_id!r} is not an id of the form CO_321:0001199 "
                         "(prefix, colon, digits; the colon is part of the key)")
    rec = _record(_get("/variables/" + urllib.parse.quote(var_id, safe=":")), var_id)
    if rec.get("observationVariableDbId") != var_id:
        raise CropOntError(f"asked for {var_id}, the record says "
                           f"{rec.get('observationVariableDbId')!r}")
    for part, key in (("trait", "traitDbId"), ("method", "methodDbId"),
                      ("scale", "scaleDbId")):
        obj = rec.get(part)
        if not isinstance(obj, dict) or not obj.get(key):
            raise CropOntError(f"{var_id}: {part} is {obj!r} — the composition is the "
                               f"record, and anything reading {part}[{key!r}] fails here")
    return rec


def traits(ontology_id, page_size=50):
    """Every trait in one ontology, with the variables that measure it.

    Walks around the paging defect (see _walk) and then refuses what the row count
    alone cannot catch: a trait whose id belongs to another ontology, and a trait
    missing either of the two fields discovery reads — a `name` to match against and
    an `observationVariables` list of ids to return. A `traitName` where `name` should
    be yields no search hits, and a null or an empty string among the variable ids is
    a link to nothing; both read as "this ontology has none" and neither is an empty
    list. An EMPTY `name` is a value and is accepted: CO_325:0000105 is a real banana
    trait whose name is `""`, 1 of the 302 that arrived on 2026-12-24, and a check
    reading `if not name` refuses it. What is refused is the key being absent or
    holding something that is not a string.
    """
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    rows = _walk(lambda p: f"/traits/{ontology_id}?page={p}&pageSize={page_size}",
                 _by_field("traitDbId"), f"/traits/{ontology_id}")
    for t in rows:
        prefix = str(t["traitDbId"]).split(":")[0]
        if prefix != ontology_id:
            raise CropOntError(f"/traits/{ontology_id} returned {t['traitDbId']}, which "
                               f"belongs to {prefix} — a row count cannot see this")
        if not isinstance(t.get("name"), str):
            raise CropOntError(f"{t['traitDbId']}: name is {t.get('name')!r}, not a string — "
                               "a search over a field that is not there matches nothing and "
                               f"reports no hits; the keys that did arrive are "
                               f"{', '.join(sorted(t))}")
        ids = t.get("observationVariables")
        if not isinstance(ids, list):
            raise CropOntError(f"{t['traitDbId']}: observationVariables is {ids!r}, not a "
                               "list. An absent field and a null are not an empty list, and "
                               "this field is the discovery path")
        bad = [v for v in ids if not isinstance(v, str) or not v.strip()]
        if bad:
            raise CropOntError(f"{t['traitDbId']}: observationVariables carries {bad!r} — "
                               "an entry that is not an id is a link to nothing, and "
                               "counting it is how a malformed row reads as a variable")
    return rows


def find_variables(ontology_id, text):
    """Trait names in one ontology matching `text`, each with its variable ids.

    This is the discovery path, because `/variables` — advertised by /calls — answers
    HTTP 500. An empty `observationVariables` list is a real answer, a trait nobody
    has attached a variable to; traits() has already refused the case where the key
    is missing altogether.
    """
    needle = text.casefold()
    hits = []
    for t in traits(ontology_id):
        if needle in str(t.get("name", "")).casefold():
            hits.append({"traitDbId": t["traitDbId"], "name": t.get("name"),
                         "observationVariables": list(t["observationVariables"])})
    return hits


def licence_fields():
    """What each ontology record says about its own terms.

    Assert the fields exist; record what they said and when. The values are curated
    data and can change under a stable version string.

    `copyright` and `auhtors` (spelled that way in the payload) are reported beside
    `licence` because they are where a contributing centre's own terms and credit
    would live, and on 2026-12-24 both were present and null on every record — so
    "BrAPI carries no per-contributor statement" is an empty field rather than an
    answer. The `has_*_field` flags are kept apart from the values because a missing
    key and a null are different answers and `.get()` returns None for both.
    """
    out = []
    for o in ontologies():
        out.append({"ontologyDbId": o.get("ontologyDbId"),
                    "ontologyName": o.get("ontologyName"),
                    "version": o.get("version"),
                    "has_licence_field": "licence" in o,
                    "licence": o.get("licence"),
                    "has_copyright_field": "copyright" in o,
                    "copyright": o.get("copyright"),
                    "has_auhtors_field": "auhtors" in o,
                    "auhtors": o.get("auhtors")})
    return out


def count_terms(ontology_ids=None, note=None):
    """Count what the service holds, per ontology: distinct traits and distinct
    variable ids those traits reference.

    Counts ids, not list lengths. Two traits can name the same variable, so summing
    `len(observationVariables)` counts links between traits and variables, not
    variables — which is a different number and usually a larger one. Both are over
    the same entries: traits() has already refused a list carrying anything that is
    not an id, so a link here is always a link to something.

    An ontology whose traits route fails is RECORDED, not fatal, and not counted as
    empty: `failed` maps that ontology id to the status it answered with. Three of
    the 40 answer HTTP 500 on /traits, so aborting at the first returns nothing about
    the other 37 and skipping it quietly makes a broken route read as a crop with no
    traits. `walked` is the number that answered and every total is over those — a
    total over nothing is not a zero, so read `walked` before reading a total.

    What this does NOT count: methods and scales, which have no collection route
    here, so the service's own term total cannot be reproduced from BrAPI.
    """
    ids = [o["ontologyDbId"] for o in ontologies()] if ontology_ids is None \
        else list(ontology_ids)
    per, failed, all_vars = {}, {}, set()
    for oid in ids:
        try:
            rows = traits(oid)
        except CropOntError as e:
            failed[oid] = {"status": e.status, "message": str(e)}
            if note:
                note(oid, None, failed[oid])
            continue
        vs = set()
        for t in rows:
            vs.update(t["observationVariables"])
        per[oid] = {"traits": len(rows), "distinct_variable_ids": len(vs),
                    "variable_links": sum(len(t["observationVariables"])
                                          for t in rows)}
        all_vars |= vs
        if note:
            note(oid, per[oid], None)
    return {"ontologies": len(ids), "walked": len(per), "failed": failed,
            "traits": sum(p["traits"] for p in per.values()),
            "distinct_variable_ids": len(all_vars),
            "variable_links": sum(p["variable_links"] for p in per.values()),
            "per_ontology": per}


def scale_categories(var_id_or_record):
    """An ordinal or nominal scale's categories as (code, label) pairs.

    Categories arrive as "<code> = <label>" strings, and intermediate points of a
    rating scale are deliberately unlabelled ("4 ="). An empty label is an
    unlabelled point on the scale, not a missing value.
    """
    rec = (variable(var_id_or_record) if isinstance(var_id_or_record, str)
           else var_id_or_record)
    cats = ((rec.get("scale") or {}).get("validValues") or {}).get("categories") or []
    pairs = []
    for c in cats:
        code, sep, label = str(c).partition("=")
        pairs.append((code.strip(), label.strip() if sep else ""))
    return pairs


def _cell(value):
    """One TSV cell. 0, 0.0 and False are values, and only None is absent.

    A None and an empty string both come out as an empty cell, because TSV has no
    way to write the difference. Where that distinction matters, read the record
    rather than the table.
    """
    if value is None:
        return ""
    return str(value).replace("\t", " ").replace("\n", " ").replace("\r", " ")


def export_variables(var_ids, path):
    """Write one row per variable: trait, method, scale, bounds and who curated it.

    The scale's `min`, `max` and `decimalPlaces` are columns of their own because a
    minimum of 0 and a decimal-places of 0 are meaningful values, and a table that
    drops the column makes zero and missing the same thing in the deliverable.
    """
    vers = {o["ontologyDbId"]: o for o in ontologies()}
    cols = ["observationVariableDbId", "name", "ontologyDbId", "ontologyName",
            "ontology_version", "ontology_licence_field", "trait_id", "trait_name",
            "trait_class", "method_id", "method_name", "method_class", "method_formula",
            "scale_id", "scale_name", "scale_datatype", "scale_min", "scale_max",
            "scale_decimal_places", "scale_categories", "growth_stage", "context_of_use",
            "institution", "synonyms"]
    rows = []
    for vid in var_ids:
        v = variable(vid)
        o = vers.get(v.get("ontologyDbId"), {})
        vv = (v["scale"].get("validValues") or {})
        rows.append([
            v.get("observationVariableDbId"), v.get("name"), v.get("ontologyDbId"),
            v.get("ontologyName"), o.get("version"), o.get("licence"),
            v["trait"].get("traitDbId"), v["trait"].get("name"), v["trait"].get("class"),
            v["method"].get("methodDbId"), v["method"].get("name"), v["method"].get("class"),
            v["method"].get("formula"), v["scale"].get("scaleDbId"),
            v["scale"].get("name"), v["scale"].get("dataType"),
            vv.get("min"), vv.get("max"), v["scale"].get("decimalPlaces"),
            "; ".join(f"{c}={l}" for c, l in scale_categories(v)),
            v.get("growthStage"), v.get("contextOfUse"), v.get("institution"),
            v.get("synonyms"),
        ])
    tmp = tempfile.NamedTemporaryFile("w", delete=False, newline="", encoding="utf-8",
                                      dir=os.path.dirname(os.path.abspath(path)) or ".")
    try:
        tmp.write("\t".join(cols) + "\n")
        for row in rows:
            tmp.write("\t".join(_cell(c) for c in row) + "\n")
        tmp.close()
        os.replace(tmp.name, path)
    except BaseException:
        tmp.close()
        if os.path.exists(tmp.name):
            os.unlink(tmp.name)
        raise
    return len(rows)


RDFNS = "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
RDFS = "http://www.w3.org/2000/01/rdf-schema#"
SKOS = "http://www.w3.org/2004/02/skos/core#"
OWL = "http://www.w3.org/2002/07/owl#"
DCT = "http://purl.org/dc/terms/"
OBO = "http://purl.obolibrary.org/obo/"
# This service's RDF namespace root. Every top-level subject in all 40 files sits
# under it — 32,965 of them, measured 2026-12-24, the ontology header included, whose
# rdf:about IS the root. A term IRI is .../rdf/CO_334:0000077 and a scale category
# hangs one level below as .../rdf/CO_334:0103007/5, so the prefix is matched before
# the colon rather than at the end of the path. Anchoring it to the root is what
# tells a term of CO_334 from another server's https://example.org/rdf/CO_334:0000001,
# which spells the same path and is nothing to do with this ontology.
NS = "cropontology.org/rdf/"
TERM_IRI_RE = re.compile(r"^https?://" + re.escape(NS) + r"([A-Za-z0-9_]+):[0-9]+(?:/|$)")


def _subjects(root):
    """Every distinct rdf:about on a top-level element."""
    return {el.get(f"{{{RDFNS}}}about") for el in root
            if el.get(f"{{{RDFNS}}}about")}


def _owner(iri):
    """The ontology a Crop Ontology term IRI belongs to, or None if it is not a term."""
    m = TERM_IRI_RE.match(str(iri))
    return m.group(1) if m else None


def _header(root):
    """This document's ontology header element, or None if it has none.

    Measured 2026-12-24 over all 40 files: each carries exactly one, at the top level,
    written as `owl:Ontology` with its rdf:about on the shared namespace root. The
    equivalent RDF/XML spelling — `rdf:Description` with an `rdf:type` of
    owl:Ontology — is the same graph and is read here too, so a serialiser that
    switched to it would not lose the licence that hangs off it.
    """
    for el in root:
        if el.tag == f"{{{OWL}}}Ontology":
            return el
        if el.tag == f"{{{RDFNS}}}Description" and any(
                c.tag == f"{{{RDFNS}}}type"
                and c.get(f"{{{RDFNS}}}resource") == f"{OWL}Ontology" for c in el):
            return el
    return None


def _header_labels(root):
    """Every rdfs:label on the ontology header, in document order.

    A list, not one value: six of the forty files carry TWO, which one arrives first
    moves between fetches, and three carry none (see "Terms of use"). Measured
    2026-12-24 over all 40.
    """
    el = _header(root)
    return [(c.text or "").strip() for c in (el if el is not None else ())
            if c.tag == f"{{{RDFS}}}label"]


def _term_subjects(root, ontology_id):
    """The distinct term IRIs of `ontology_id` described at the top of the document.

    One IRI described in two elements is one term. RDF/XML lets a subject's
    statements be split across any number of elements and the graph is the same, so
    counting elements counts descriptions where this page says terms. Measured
    2026-12-24 over all 40 files: no top-level rdf:about appears twice, so counting
    IRIs returns exactly what counting elements returned.
    """
    return {s for s in _subjects(root) if _owner(s) == ontology_id}


def download_rdf(ontology_id, path):
    """Download one whole ontology as RDF/XML; publish the file only once it is valid.

    This route is outside /brapi/v1 and returns text/xml. Everything is checked
    before `os.replace` puts it where a reader will trust it: the status, the
    Content-Type against an allowlist of XML types, the completeness of the body,
    that it parses with `rdf:RDF` as its root element, and that it is this ontology's
    file. An error page is a valid file, and overwriting a real ontology with one is
    how an outage becomes an empty result — a well-formed `application/xhtml+xml`
    error page passes both a substring test for "xml" and an XML parse, which is why
    the root element is checked too.

    Two things are refused, and "Terms of use" has the measurement for each: a
    document carrying terms of another ontology and NONE of this one (foreign terms
    alone are reported, not refused — trap 15), and a document carrying neither a
    term of this ontology nor an ontology header, which a bare `<rdf:RDF/>` is. The
    header's `rdfs:label` decides nothing. `subjects_of_this_ontology` and
    `header_labels` are returned instead, so a caller that wants to insist on terms
    can see there are none.
    """
    import hashlib
    import xml.etree.ElementTree as ET
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    url = RDF.format(urllib.parse.quote(ontology_id, safe=""))
    req = urllib.request.Request(url, headers={"User-Agent": UA,
                                               "Accept": "application/rdf+xml, text/xml"})
    body, status, ctype = _read(req, 300, XML_TYPES, f"{ontology_id} RDF")
    tmp = tempfile.NamedTemporaryFile("wb", delete=False,
                                      dir=os.path.dirname(os.path.abspath(path)) or ".")
    try:
        tmp.write(body)
        tmp.close()
        try:
            root = ET.parse(tmp.name).getroot()
        except ET.ParseError as e:
            raise CropOntError(f"{ontology_id}: {len(body)} bytes of {ctype} that do not "
                               f"parse as XML ({e})", status=status,
                               content_type=ctype) from None
        if root.tag != f"{{{RDFNS}}}RDF":
            raise CropOntError(f"{ontology_id}: {len(body)} bytes of {ctype} whose root "
                               f"element is {root.tag} — RDF/XML has rdf:RDF at the root, "
                               "and an XHTML error page parses perfectly well as XML",
                               status=status, content_type=ctype,
                               body_head=body[:600].decode("utf-8", "replace"))
        subjects = _subjects(root)
        mine = _term_subjects(root, ontology_id)
        foreign = sorted({o for o in (_owner(s) for s in subjects)
                          if o and o != ontology_id})
        labels = _header_labels(root)
        if not mine and foreign:
            raise CropOntError(f"{ontology_id}: the document parses but carries no "
                               f"{ontology_id} term and does carry terms of "
                               f"{', '.join(foreign)} — this is another ontology's file",
                               status=status, content_type=ctype)
        if not mine and _header(root) is None:
            raise CropOntError(f"{ontology_id}: {len(body)} bytes of rdf:RDF carrying no "
                               f"{ontology_id} term and no ontology header either — the "
                               "three ontologies that legitimately hold no terms each "
                               "carry the header and its licence, so a document with "
                               "neither is not an ontology", status=status,
                               content_type=ctype)
        os.replace(tmp.name, path)
    except BaseException:
        tmp.close()
        if os.path.exists(tmp.name):
            os.unlink(tmp.name)
        raise
    return {"ontologyDbId": ontology_id, "path": path, "bytes": len(body),
            "sha256": hashlib.sha256(body).hexdigest(), "content_type": ctype,
            "subjects": len(subjects), "subjects_of_this_ontology": len(mine),
            "subjects_of_other_ontologies": len({s for s in subjects
                                                 if _owner(s) not in (None, ontology_id)}),
            "other_ontologies": foreign, "header_labels": labels}


def rdf_license(path, ontology_id):
    """The dcterms:license statements in a downloaded RDF file, by subject.

    The subject is the whole question. In this service's RDF the licence sits on the
    `owl:Ontology` header, whose IRI is the shared namespace root
    `https://cropontology.org/rdf/` in every ontology's file — so the IRI does not
    identify the crop and the header's `rdfs:label` ("Cassava ontology") is what
    does. A licence on any other resource in the document says nothing about this
    ontology, and a reader that collects every `dcterms:license` element regardless
    of subject cannot tell those two apart.

    Each licence is attributed to the element that carries it, as a DIRECT child,
    never gathered from an element's whole subtree. That is what makes the
    distinction real: an `rdf:Description` nested inside the header's own
    `rdfs:seeAlso` describes some other resource, and a subtree search reports its
    licence as the header's. 37 of the 40 files carry nested descriptions, 8 to 24
    each, and on 2026-12-24 not one carried a licence — so the two readings agree
    today and would part the day one did.

    Returns a dict: `header` (the ontology header's subject, labels and licences),
    `other` (every (subject, licence) pair carried by anything else, nested elements
    included, so a nested licence is reported rather than dropped) and
    `terms_of_this_ontology` (how many distinct term IRIs of `ontology_id` the
    document describes, so the caller can see the file is the one it asked for).
    """
    import xml.etree.ElementTree as ET
    root = ET.parse(path).getroot()
    head_el = _header(root)
    header, other = None, []
    for el in root.iter():
        lics = [(lic.get(f"{{{RDFNS}}}resource") or (lic.text or "").strip())
                for lic in el if lic.tag == f"{{{DCT}}}license"]
        lics = [x for x in lics if x]
        if el is head_el:
            header = {"subject": el.get(f"{{{RDFNS}}}about"),
                      "labels": _header_labels(root), "licences": sorted(set(lics))}
        elif lics:
            other.extend((el.get(f"{{{RDFNS}}}about"), x) for x in lics)
    return {"header": header, "other": other,
            "terms_of_this_ontology": len(_term_subjects(root, ontology_id))}


LABELS = (f"{{{RDFS}}}label", f"{{{SKOS}}}altLabel", f"{{{SKOS}}}prefLabel")
TEXTS = (f"{{{SKOS}}}definition", f"{{{RDFS}}}comment", f"{{{OBO}}}IAO_0000115")


def rdf_digest(path, ontology_id):
    """A digest of one ontology's terms that survives re-downloading the file.

    What it covers, exactly: every distinct top-level subject IRI that is a term of
    `ontology_id` — one IRI described in two elements is one term, its statements
    merged, because the graph does not care how the serialiser grouped them — and for
    each one its labels (rdfs:label, skos:prefLabel,
    skos:altLabel) and its definition text (skos:definition, rdfs:comment,
    obo:IAO_0000115), sorted so statement order does not matter. The ontology's own
    `owl:Ontology` header and the schema properties beside it are not terms and are
    not counted. Blank nodes (`rdf:nodeID`), which this service regenerates per
    request, are ignored by construction.

    Each term's row is JSON, not a joined string: joining labels on a separator makes
    one definition reading `A|B` indistinguishable from two reading `A` and `B`, and
    a digest that cannot tell those apart cannot see the recuration that merges them.

    What it does not cover: the relationships between terms (`rdfs:subClassOf` and
    the OWL restrictions), the contributor names, and any property outside those two
    sets, so a recuration that only rewires relationships does not move it. The
    definitions ARE in it.

    Returns (term count, digest).
    """
    import hashlib
    import xml.etree.ElementTree as ET
    rows = {}
    for el in ET.parse(path).getroot():
        about = el.get(f"{{{RDFNS}}}about")
        if _owner(about) != ontology_id:
            continue
        labels, texts = rows.setdefault(about, ([], []))
        labels.extend((c.text or "").strip() for c in el if c.tag in LABELS)
        texts.extend((c.text or "").strip() for c in el if c.tag in TEXTS)
    h = hashlib.sha256()
    for about in sorted(rows):
        labels, texts = rows[about]
        h.update(json.dumps([about, sorted(labels), sorted(texts)],
                            ensure_ascii=False).encode("utf-8") + b"\n")
    return len(rows), h.hexdigest()
PY
echo "wrote cropont.py"; fi
```

## Read one variable

The composition is the record: ask for a variable and its trait, method and scale arrive
together, with the field metadata that makes two trials comparable.

```python
import cropont

v = cropont.variable("CO_321:0001199")
print(v["name"], "—", v["ontologyName"], "/", v["crop"])
print("  trait :", v["trait"]["traitDbId"], v["trait"]["name"], f'({v["trait"]["class"]})')
print("  method:", v["method"]["methodDbId"], v["method"]["name"], f'({v["method"]["class"]})')
print("  scale :", v["scale"]["scaleDbId"], v["scale"]["name"], f'({v["scale"]["dataType"]})')
print("  stage :", v["growthStage"])
print("  use   :", v["contextOfUse"], "| curated by", v["institution"])
print("  synonyms:", v["synonyms"])
```

```text
GN_Calc_Grnm2 — Wheat / Wheat
  trait : CO_321:0000017 Grain number (Agronomic)
  method: CO_321:0000391 GN Computation (Computation)
  scale : CO_321:0000392 grain/m2 (Numerical)
  stage : After physiological maturity (DS87)
  use   : Trial evaluation | curated by CIMMYT
  synonyms: GNO, grains/m2, GM2, kernel/m2, KNO, GNO_grains_m2
```

`method["formula"]` on this record is the literal `xxxx` (trap 9) — the equation is in
`method["description"]`, which gives grains/m2 as yield (g/m2) / TGW (g) x 1000.

## Find the variables behind a trait name

Traits are listed per ontology and each names the variables that measure it, so this is
the path that answers "which variables measure the thing this column is called". The
per-ontology collection in trap 2 lists variables but does not group them under the trait,
and the unfiltered collection answers 500 (trap 1).

```python
import cropont

hits = cropont.find_variables("CO_334", "root")
print(len(hits), "cassava traits match 'root'")
for hit in hits[:6]:
    print(hit["traitDbId"], hit["name"], "->", ", ".join(hit["observationVariables"]))
```

```text
66 cassava traits match 'root'
CO_334:0000452 Root Number -> CO_334:0000011
CO_334:0000493 Storage root weight -> CO_334:0000012, CO_334:0000157, CO_334:0000158, CO_334:0000247, CO_334:0000248
CO_334:0000456 Root yield -> CO_334:0000013, CO_334:0000014, CO_334:0000017, CO_334:0000230, CO_334:0000231, CO_334:0003185
CO_334:0000492 Storage Root Size -> CO_334:0000019, CO_334:0003189
CO_334:0000491 Storage Root Shape -> CO_334:0000020, CO_334:0003188
CO_334:0000490 Storage Root Pulp Color -> CO_334:0000021, CO_334:0000222, CO_334:0003187
```

One trait, several variables, measured differently — `CO_334:0000019` is the one on a
7-point visual scale, and naming the trait without the variable compares nothing.

```python
import cropont

for code, label in cropont.scale_categories("CO_334:0000019"):
    print(f"  {code} = {label}" if label else f"  {code} = (unlabelled point)")
```

```text
  1 = (unlabelled point)
  2 = (unlabelled point)
  3 = Short
  4 = (unlabelled point)
  5 = Medium
  6 = (unlabelled point)
  7 = Long
```

## Walk a whole ontology

Use this rather than your own paging loop. It asks for every page, tolerates the one
repeated window this service produces, refuses any other repeated id and any foreign id,
and checks what it walked against the count the service reports — so a change to the
paging rule surfaces as an error instead of as quiet loss.

**Count ids, not list lengths.** `sum(len(t["observationVariables"]))` counts *links*:
two traits naming the same variable count it twice. For cassava the two coincide; for
banana they do not, which is why both are printed.

```python
import cropont

for ontology in ("CO_334", "CO_325"):
    traits = cropont.traits(ontology)
    # Both counts are over the same entries: traits() has already refused a list
    # carrying a null or an empty string, so neither needs to filter and the two
    # cannot drift apart.
    links = sum(len(t["observationVariables"]) for t in traits)
    distinct = {v for t in traits for v in t["observationVariables"]}
    print(f"{ontology}: {len(traits)} distinct traits, {len(distinct)} distinct variable "
          f"ids, {links} trait-to-variable links")
    print("   traits with no variable:",
          sum(1 for t in traits if not t["observationVariables"]))
```

```text
CO_334: 285 distinct traits, 379 distinct variable ids, 379 trait-to-variable links
   traits with no variable: 0
CO_325: 302 distinct traits, 361 distinct variable ids, 362 trait-to-variable links
   traits with no variable: 0
```

## Count what the service holds

`count_terms()` walks `/traits` for the ontologies you name, counts distinct traits and
distinct variable ids rather than list lengths, and **records an ontology whose traits
route fails, with the status it returned, instead of stopping at the first one**. `SP`,
`POLAPGEN_BARLEY` and `CO_369` all answered HTTP 500 there on 2026-12-24, so a version
that aborted on the first returned nothing about the other thirty-seven, and one that
skipped them quietly would turn a broken route into a crop with no traits. `walked` says
how many answered and every total is over those.

**A total over nothing is not a zero.** Ask for three ontologies that all fail and the
totals are all `0`, which reads as three empty crops; what happened is that nothing was
measured. So print `walked` first and the stored errors instead of the totals when it is
zero — `count_terms(["CO_369", "SP", "POLAPGEN_BARLEY"])` on 2026-12-24 is exactly that
case, and it is the shape a whole-service outage takes.

The three ontologies below are one that agrees with `/ontos_stats`, one that does not, and
one whose route is faulty.

```python
import cropont

# One ontology that agrees with /ontos_stats, one that does not, and one whose traits
# route answers 500. Drop the list to walk all 40 — see the note below on what that costs.
counts = cropont.count_terms(["CO_370", "CO_360", "CO_369"])
# Only rows that carry the column, so an absent row and an absent column both read
# as "no row" rather than as a null that looks like a published figure.
published = {k: v["Number of traits"] for k, v in cropont.stats()["per_ontology"].items()
             if "Number of traits" in v}
print(counts["walked"], "of", counts["ontologies"], "walked;", len(counts["failed"]),
      "refused:", {k: v["status"] for k, v in counts["failed"].items()})
if not counts["walked"]:
    print("nothing was walked, so there is no total to print. What came back instead:")
    for oid, f in counts["failed"].items():
        print(f"  {oid}: {f['message']}")
else:
    print("over the ones that answered:", counts["traits"], "distinct traits,",
          counts["distinct_variable_ids"], "distinct variable ids,",
          counts["variable_links"], "trait-to-variable links")
for oid, p in counts["per_ontology"].items():
    pub = published.get(oid, "no row")
    print(f"  {oid}: walked {p['traits']}, /ontos_stats says {pub}",
          "— agree" if pub == p["traits"] else "— DISAGREE")
for oid, f in counts["failed"].items():
    # Not every recorded failure is an HTTP one, so do not print a bare None as a status.
    print(f"  {oid}: /traits failed ({f['status'] or 'no HTTP status'}); /ontos_stats says "
          f"{published.get(oid, 'no row')} — a failure, not a count")
```

```text
2 of 3 walked; 1 refused: {'CO_369': 500}
over the ones that answered: 120 distinct traits, 133 distinct variable ids, 133 trait-to-variable links
  CO_370: walked 53, /ontos_stats says 53 — agree
  CO_360: walked 67, /ontos_stats says 68 — DISAGREE
  CO_369: /traits failed (500); /ontos_stats says 0 — a failure, not a count
```

**Leave the list out and it walks all forty — that is the figure in trap 14, and it is an
hour's work**: about 170 requests through the off-by-one, against a route answering a
50-row page in 30 to 45 seconds. No block on this page reproduces those registry figures
inside the budget of `## Try it`; the three cases above are what is shipped instead.

## What the service says it holds

The registry-wide figures are published by the service itself, at `/ontos_stats`. Read
them from there rather than restating them, and read trap 14 before comparing them with
anything you counted yourself.

```python
import cropont

s = cropont.stats()
o = s["overall"]
# Print the headline as it arrived. Asking for a figure by column name turns this
# service restating its own report into a KeyError here. "Crops" is the catalogue,
# not a count, and is the one key left out.
for k, v in o.items():
    if k != "Crops":
        print(f"  {k:28} {v}")
print("  per-crop 'Number of terms' sums to",
      sum(r["Number of terms"] for r in s["per_ontology"].values()))
print("  cassava:", s["per_ontology"].get("CO_334"))
```

```text
  Total number of terms        24829
  Total number of variables    8309
  Total number of traits       6102
  Total number of methods      6814
  Total number of scales       3604
  Number of ontologies         38
  per-crop 'Number of terms' sums to 25278
  cassava: {'Ontology ID': 'CO_334', 'Ontology name': 'Cassava', 'Number of terms': 1289, 'Number of variables': 379, 'Number of traits': 285, 'Number of methods': 297, 'Number of scales': 316}
```

On 2026-12-24 the term total was the sum of the other four — 8,309 + 6,102 + 6,814 +
3,604 = 24,829 — and the per-crop term column summed to 25,278, which is 449 more. Quote
one and say which.

## Read the licence statements

```python
import cropont

rows = cropont.licence_fields()
print(len(rows), "ontology records;", sum(r["has_licence_field"] for r in rows),
      "carry a licence field;", sum(r["has_copyright_field"] for r in rows),
      "a copyright field;", sum(r["has_auhtors_field"] for r in rows),
      "an auhtors field (spelled that way)")
# sorted() on a mixed set of strings and a None raises, and one unfilled licence
# field on one record is an ordinary thing for a curated catalogue to contain.
print("distinct licence values:", sorted({r["licence"] for r in rows}, key=repr))
print("records whose copyright field has a value:",
      sum(1 for r in rows if r["copyright"] is not None))
print("records whose auhtors field has a value:",
      sum(1 for r in rows if r["auhtors"] is not None))
for r in rows[:3]:
    print(" ", r["ontologyDbId"], r["ontologyName"], "| version", r["version"], "|",
          r["licence"])
```

```text
40 ontology records; 40 carry a licence field; 40 a copyright field; 40 an auhtors field (spelled that way)
distinct licence values: ['CC BY-SA 4.0']
records whose copyright field has a value: 0
records whose auhtors field has a value: 0
  CO_370 Apple | version 2022-08-23 13:13:10.167000 | CC BY-SA 4.0
  CO_366 Bambara groundnut | version 2019-12-20 08:42:44.417000 | CC BY-SA 4.0
  CO_325 Banana | version 2019-04-18 10:45:39.767000 | CC BY-SA 4.0
```

The `licence` field's presence is the invariant; its value, and both contributor fields,
are dated observations (see "Terms of use"). Compare them against the RDF's own
`dcterms:license` — the one on the ontology header, not whatever subject in the document
happens to carry one — before redistributing anything.

## Get the files

Two retrievals. The variable table is what you join a phenotyping dataset against: one row
per variable with its trait, method, scale, categories, scale bounds and decimal places,
growth stage, curating institution and the ontology's version and licence field, written
atomically. The RDF download is the whole ontology, including the `dcterms:license` triple
the table cannot carry, and it is published to its path only after the response has been
checked for status, content type against an allowlist of XML types, completeness, XML
well-formedness, `rdf:RDF` at its root, that it is not another ontology's file, and that it
is an ontology at all rather than an empty envelope. An error page is a perfectly good file,
and overwriting a real ontology with one is how an outage becomes an empty result: an
`application/xhtml+xml` error page passes both a substring test for "xml" and an XML parse,
and a bare `<rdf:RDF/>` passes all of that and carries no ontology. Terms of another
namespace are reported rather than refused when the ontology's own are there too (trap 15).

```python
import cropont

n = cropont.export_variables(["CO_321:0001199", "CO_334:0000009", "CO_334:0000019"],
                             "variables.tsv")
print(n, "rows")
print(open("variables.tsv").read().split("\n")[1][:110])

meta = cropont.download_rdf("CO_334", "CO_334.rdf")
print("CO_334.rdf:", meta["bytes"], "bytes,", meta["content_type"])
print("  subjects:", meta["subjects"], "of which CO_334 terms:",
      meta["subjects_of_this_ontology"], "| subjects of another namespace:",
      meta["subjects_of_other_ontologies"], meta["other_ontologies"])
lic = cropont.rdf_license("CO_334.rdf", "CO_334")
print("  licence on the ontology header:", lic["header"]["licences"],
      "| header labels:", lic["header"]["labels"])
print("  dcterms:license on any other subject:", lic["other"])
terms, digest = cropont.rdf_digest("CO_334.rdf", "CO_334")
print("  terms digested:", terms)
print("  content digest:", digest)
```

```text
3 rows
CO_321:0001199	GN_Calc_Grnm2	CO_321	Wheat	2019-02-15 09:19:11.054000	CC BY-SA 4.0	CO_321:0000017	Grain number	
CO_334.rdf: 1254189 bytes, text/xml; charset=utf-8
  subjects: 1993 of which CO_334 terms: 1985 | subjects of another namespace: 0 []
  licence on the ontology header: ['https://creativecommons.org/licenses/by/4.0/'] | header labels: ['Cassava ontology']
  dcterms:license on any other subject: []
  terms digested: 1985
  content digest: aa9ff31e97e086d08135542f4bde224eb969b378c83ae19c59f41feb86b43440
```

Use the content digest rather than a checksum of the file: a second download of the same
ontology comes back with different blank-node ids, a different statement order and a
different SHA-256, so a file hash cannot tell recuration from serialisation churn or from
a different snapshot (trap 13). Record the digest and the ontology's `version` string with
any answer you want to be reproducible, and read `rdf_digest`'s own docstring for which
properties it covers. The digest is this helper's own construction, not a standard, so
record this skill's `version` beside it.

**And expect the service to disagree with itself about what it holds**: the figures it
publishes at `/ontos_stats` and the figures a complete walk returns are two instruments,
and for banana they differ (trap 14). Any figure read here is true of the request that
returned it.

## Try it

**Data.** The live Crop Ontology BrAPI v1 service at `cropontology.org`: 40 ontology
records, open, no key. Its terms are stated inconsistently — CC BY 4.0 in the site footer,
on the About page and inside all 40 RDF files, CC BY-SA 4.0 on every BrAPI ontology record
— which is itself one of the things this block checks. Confirmed reachable 2026-12-24.
The block writes the helper and then exercises every section of this page against the live
service, each documented error path included. Two of its downloads are 1.25 MB each; on
2026-12-24 it ran in 287 seconds against a service answering a 50-row page in 30 to 45
seconds.
It ends by printing how many checks ran and how many failed, and exits non-zero if any
failed or if none ran: read the last line, `41 checks ran, 0 failed` on 2026-12-28, not the
absence of a `FAIL`.

**Invariants** (a failure means the skill is wrong): a variable record carries `trait`,
`method` and `scale` objects, and the **ids** of all three and the ontology id are the ones
named here — a record for another crop, trait, method or scale fails, not just a record with
another top-level id. Walking an ontology returns as many distinct traits as the service
reports, all carrying that ontology's prefix, and naive paging returns a subset of the walk,
strictly smaller wherever the service declares more than one page. An id the service does
not hold raises `NotFound` **naming that id** and a malformed id raises `ValueError`; a
search matching no trait returns an empty list and a declared `totalCount` of 0 with no rows
is accepted rather than refused; an ontology whose route fails is recorded with **a status**
and the walk returns the others. Every ontology record carries a `licence` field. A scale
parses to **one pair per point**, however many points it has, and an unlabelled point keeps
its code and gets a blank label. `0`, `0.0` and `False` reach the export as values; `None`
and `""` are both a blank cell, which TSV cannot tell apart, and the ids read back off the
written file are the record's own. Each of the three downloaded RDF files parses with
`rdf:RDF` at its root, carries the same non-zero number of its own terms in both fetches —
counted the same way by the downloader, the digest and the licence reader — and has its
`dcterms:license` on the ontology header and nowhere else. CO_334's content digest is
unchanged by rewriting every blank-node id and by a round trip through the parser, and
changed by editing one term label, by rewording one term definition, and by splitting one
definition reading `A|B` into two reading `A` and `B`.

**Three things the service does today are reported rather than required**, because a fault
that gets fixed must read as drift and not as a failure of this page. The unfiltered
`/variables` route, and `/traits` for `POLAPGEN_BARLEY` and `CO_369`, all answer HTTP 500:
what is asserted is that the failure arrived as **a status** rather than as an empty
collection or a count of zero, and if a route starts working the block asserts what it
then returns instead. And the statistics endpoint's ontology count is never compared
against BrAPI's: the two id sets are printed with their difference, because a new ontology
reaching one endpoint before the other is both of them being internally complete.

**Observed values** — printed by the run and not asserted, because they are this
catalogue's to change: every name, the scale's `dataType`, how many points a scale has and
which of them carry labels, what the `licence`, `copyright` and `auhtors` fields say, how
many terms an ontology holds, and every byte count and SHA-256. Dated, and a mismatch is
drift to investigate: 40 ontology records against `/ontos_stats`'s 38; 285 distinct traits
in CO_334, of which naive paging finds 250; `CO_321:0001199` is `GN_Calc_Grnm2`, trait
"Grain number", method "GN Computation", scale "grain/m2" (`Numerical`), curated by
CIMMYT; CO_334:0000019 is a 7-point `Ordinal` scale with four unlabelled points; every
`licence` field reads `CC BY-SA 4.0` and every `copyright` and `auhtors` field is null;
CO_334's RDF carries exactly one `dcterms:license`,
`creativecommons.org/licenses/by/4.0/`, on a header labelled "Cassava ontology", in about
1.25 MB over 1,985 CO_334 terms; on 2026-12-24. The SHA-256 of an RDF fetch, and usually
its byte count, move between two fetches of the same ontology, so the block prints both
fetches of all three side by side and asserts neither (trap 13). The term count and the
content digest were stable across those six fetches and are printed rather than asserted,
because one session is not a guarantee.

**Run.** In an empty directory:

```bash
d=$(mktemp -d) || exit 1; cd "$d" || exit 1
cat > cropont.py <<'PY'
"""Small Crop Ontology client: ontologies and their licence fields, variables,
traits, counts and export."""
import http.client, json, re, tempfile, os, urllib.error, urllib.parse, urllib.request

API = "https://cropontology.org/brapi/v1"
RDF = "https://cropontology.org/ontology/{}/rdf"
STATS = "https://cropontology.org/ontos_stats"
UA = "crop-ontology-skill/1.0 (heurekaskills)"
# An observation variable, trait, method or scale id: an ontology prefix, a colon, digits.
ID_RE = re.compile(r"^[A-Za-z0-9_]+:[0-9]+$")
ONT_RE = re.compile(r"^[A-Za-z0-9_]+$")
JSON_TYPES = ("json",)
# RDF/XML as this service labels it, plus the two generic XML types. An allowlist, not a
# substring: `application/xhtml+xml` contains "xml" and is an HTML error page.
XML_TYPES = ("application/rdf+xml", "text/xml", "application/xml")


class CropOntError(Exception):
    """The request failed, or the reply was not the shape this service documents.

    Carries the HTTP `status`, the `path`, the `content_type` and the first bytes of
    the body, so a caller can assert on the status it actually received rather than
    on the bare fact that something was raised.
    """

    def __init__(self, message, status=None, path=None, content_type="", body_head=""):
        super().__init__(message)
        self.status, self.path = status, path
        self.content_type, self.body_head = content_type, body_head


class NotFound(Exception):
    """The service answered, and holds no such record.

    Raised only on this service's own documented miss — HTTP 200 with an empty
    `result` object on `/variables/{id}`, with nothing reported in metadata.status. A
    404, a 429, a 5xx, an HTML body at 200, a truncated body, a redirect elsewhere or
    an unreachable host is a failure, never a miss, and raises CropOntError with the
    status attached.
    """

    def __init__(self, message, var_id=None):
        super().__init__(message)
        self.var_id = var_id


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """Do not follow a redirect; report it, with where it pointed.

    A redirect is not an answer to the question that was asked, and following one
    answers a different question in silence: a 301 from `/variables/A` to
    `/variables/B` returns B's record, and `{"result": {}}` for a B this service does
    not hold then reads as "there is no A". Off the host it is worse. Returning None
    turns the 3xx into an HTTPError carrying its own status, so `_read` reports it
    with its Location and nothing downstream has to reason about which URL answered.
    Measured 2026-12-24: not one of the nine routes this helper uses redirects, and
    every URL built here is https, which is where `http://cropontology.org` 301s to.
    """

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


_OPENER = urllib.request.build_opener(_NoRedirect)


def _read(req, timeout, expect, label):
    """Open `req` and return a complete 200 body, or raise saying what arrived instead.

    Five ways a failure reads as "no data" unless you look for it: a status other
    than 200 (urllib hands 2xx to the caller, so a 206 partial arrives looking like
    success); a body that stops short of what the host framed; an empty body; an
    error page served with status 200; and a redirect, which answers a question
    nobody asked. The status and the Content-Type are captured before the body is
    read and are attached to every error raised here, the ones raised while reading
    included, so a truncated partial answer still says which status and type it
    arrived with. A non-200 is refused without reading the body at all.

    `expect` is a tuple of acceptable Content-Type substrings, compared case-folded:
    a substring test for "xml" alone accepts `application/xhtml+xml`, an HTML error
    page.
    """
    status = ctype = None
    body = None
    try:
        with _OPENER.open(req, timeout=timeout) as r:
            status = r.status
            ctype = r.headers.get("Content-Type", "") or ""
            if status == 200:
                body = r.read()
    except urllib.error.HTTPError as e:
        try:
            head = e.read(600).decode("utf-8", "replace")
        except Exception:
            head = ""
        where = (e.headers or {}).get("Location")
        raise CropOntError(
            f"HTTP {e.code} for {label} — the service answered with an error; that is "
            "not the same as holding no such record"
            + (f". It redirected to {where}, which is a different question and is not "
               "followed here" if where else ""),
            status=e.code, path=label, body_head=head,
            content_type=(e.headers.get("Content-Type", "") if e.headers else "")) from None
    except urllib.error.URLError as e:
        raise CropOntError(f"could not reach {label}: {e.reason} — no answer is not an "
                           "empty answer", path=label) from None
    except http.client.IncompleteRead as e:
        raise CropOntError(f"{label}: the body stopped short — {len(e.partial)} bytes "
                           f"arrived at HTTP {status} with Content-Type {ctype!r}, "
                           f"{e.expected} more were framed; a truncated answer is not a "
                           "short one", status=status, path=label,
                           content_type=ctype or "") from None
    except (http.client.HTTPException, ConnectionError, TimeoutError) as e:
        raise CropOntError(f"{label}: the connection failed part-way through the answer "
                           f"at HTTP {status} ({type(e).__name__}: {e})", status=status,
                           path=label, content_type=ctype or "") from None
    if status != 200:
        raise CropOntError(f"HTTP {status} for {label}; only 200 is a whole answer, and "
                           "206 is by definition a partial body",
                           status=status, path=label, content_type=ctype)
    if not body:
        raise CropOntError(f"{label}: HTTP 200 with an empty body",
                           status=status, path=label, content_type=ctype)
    low = ctype.lower()
    if not any(t in low for t in expect):
        raise CropOntError(f"{label}: HTTP 200 with Content-Type {ctype!r}, which is none "
                           f"of {', '.join(expect)} — an error page served as a success "
                           "is the commonest way a fault reads as no data",
                           status=status, path=label, content_type=ctype,
                           body_head=body[:600].decode("utf-8", "replace"))
    return body, status, ctype


def _advise(err, path):
    """Add this service's route-specific instruction, keeping the status intact."""
    base = path.split("?")[0]
    if err.status == 500 and base == "/variables":
        err.args = (err.args[0] + ". Trap 1: this advertised route has answered 500 since "
                    "the page was written — broken, not empty. Scope by ontology with "
                    "traits(ontology_id), or fetch one id with variable(var_id).",)
    elif err.status == 500 and base.startswith("/traits/"):
        err.args = (err.args[0] + ". Trap 7: an unknown ontology id and a real server "
                    "fault are both 500 here, so check the id against ontologies().",)
    return err


def _json(url, label, timeout=180):
    """GET a URL that should answer with JSON, and return the decoded value."""
    req = urllib.request.Request(url, headers={"User-Agent": UA,
                                               "Accept": "application/json"})
    try:
        body, status, ctype = _read(req, timeout, JSON_TYPES, label)
    except CropOntError as e:
        raise _advise(e, label) from None
    try:
        return json.loads(body)
    except ValueError:
        raise CropOntError(f"{label}: HTTP 200 and {len(body)} bytes that are not JSON",
                           status=status, path=label, content_type=ctype,
                           body_head=body[:600].decode("utf-8", "replace")) from None


def _get(path, timeout=180):
    """GET a BrAPI path and return the decoded JSON envelope.

    `metadata.status` is where BrAPI says something went wrong behind a 200, and an
    error reported there with an empty result is a fault, not a record that does not
    exist. It is read here, once, for every route, so no reader of a result has to
    ask. An entry whose `messageType` is ERROR raises, carrying the service's own
    words; INFO, WARNING and DEBUG do not, because a note beside a good answer is not
    a failure. Measured 2026-12-24: `status` is an empty list on every route read
    here, a miss at /variables/{id} included, so neither branch fires on anything the
    service currently returns.
    """
    env = _json(API + path, path, timeout)
    if not isinstance(env, dict) or "result" not in env:
        raise CropOntError(f"{path} returned no BrAPI result envelope", status=200,
                           path=path)
    said = [m for m in ((env.get("metadata") or {}).get("status") or [])
            if isinstance(m, dict)
            and str(m.get("messageType", "")).casefold() == "error"]
    if said:
        raise CropOntError(f"{path}: HTTP 200, and the service reported an error of its "
                           f"own in metadata.status: {said}", status=200, path=path)
    return env


def stats(timeout=120):
    """The service's own published counts, from /ontos_stats — outside /brapi/v1.

    Read 2026-12-24: it covers 38 ontologies, not the 40 that /brapi/v1/ontologies
    returns (`SP` and `POLAPGEN_BARLEY` are absent); its "Total number of terms" is
    exactly variables + traits + methods + scales while the per-crop "Number of
    terms" column sums to 449 more; and it is a second instrument rather than a check
    on the first, reporting 331 traits for CO_325 where a walk returns 302.

    What is returned is what arrived, keyed by ontology id, and a repeated id is
    refused: `len()` of a dict built from the rows would report two for `[A, A, B]`
    and discard one A without a word. No column name is required to be there — a
    restated headline is this service editing its own report, not a fault — so
    `overall` comes back whole and a caller reads the keys that arrived.
    """
    d = _json(STATS, "/ontos_stats", timeout)
    if not isinstance(d, dict) or "summary CO crops" not in d:
        raise CropOntError("/ontos_stats did not return the summary object it documents",
                           status=200, path="/ontos_stats")
    overall = d["summary CO crops"]
    rows = [r for r in d.get("summary per crop", [])
            if isinstance(r, dict) and r.get("Ontology ID")]
    per = {}
    for r in rows:
        oid = r["Ontology ID"]
        if oid in per:
            raise CropOntError(f"/ontos_stats lists {oid} twice under 'summary per crop' "
                               "— keying the rows by ontology id would discard one of "
                               "them and still count the right number")
        per[oid] = r
    return {"overall": overall, "per_ontology": per}


def _pagination(env):
    """The pagination block as the host sent it, each absent field as None.

    None and 0 are different answers. 0 is "the host says there are none", which can
    be checked against the rows; None is "the host said nothing", which cannot, and
    a guard written as `if total and ...` skips both — the two cases most likely to
    be wrong.
    """
    keys = ("totalCount", "totalPages", "pageSize", "currentPage")
    p = (env.get("metadata") or {}).get("pagination")
    if not isinstance(p, dict):
        return dict.fromkeys(keys)
    out = {}
    for k in keys:
        v = p.get(k)
        try:
            out[k] = None if v is None else int(v)
        except (TypeError, ValueError):
            out[k] = None
    return out


def _check_count(rows, pag, label):
    """Check the rows that arrived against the host's own totalCount.

    Only totalCount is used. This host's pagination arithmetic does not hold: /calls
    reports {"pageSize": 1, "currentPage": 0, "totalCount": 6, "totalPages": 1} —
    six items at a page size of one, in one page — so pageSize, currentPage and
    totalPages cannot be multiplied, divided or trusted here. totalCount is checked
    against the delivered rows rather than believed.

    An absent totalCount fails: a short answer with no pagination block is exactly
    what a truncated or half-built reply looks like. A totalCount of 0 with no rows
    passes, because an empty collection is a real answer.
    """
    total = pag["totalCount"]
    if total is None:
        raise CropOntError(f"{label}: the pagination block carries no totalCount, so the "
                           f"{len(rows)} rows that arrived cannot be certified as the "
                           "whole answer")
    if total < 0:
        raise CropOntError(f"{label}: totalCount is {total}")
    if len(rows) != total:
        raise CropOntError(f"{label}: {len(rows)} rows arrived, totalCount says {total}")
    return rows


def _rows(env, label):
    """The records from a *collection* envelope.

    Three shapes here (trap 5): a bare list (/traits/{id}); an object whose `data` is
    a flat list (/calls, /variables/datatypes); and an object whose `data` is a list
    wrapping one list, so the records sit at data[0] (/ontologies). A single record
    (/variables/{id}) is not a collection and goes through _record, because there an
    empty object is this service's documented miss and must not read as an empty one.
    """
    r = env["result"]
    if isinstance(r, list):
        return r
    if isinstance(r, dict) and isinstance(r.get("data"), list):
        d = r["data"]
        if len(d) == 1 and isinstance(d[0], list):
            return d[0]
        return d
    shape = type(r).__name__
    if isinstance(r, dict):
        shape += " with keys " + (", ".join(sorted(r)) or "none")
    raise CropOntError(f"{label}: unrecognised BrAPI collection shape — result is a {shape}")


def _record(env, var_id):
    """The one record from /variables/{id}, or NotFound.

    An id this service does not hold answers HTTP 200 with `{"result": {}}`, and the
    pagination reports `totalCount: 1` regardless — so neither the status nor the
    count is evidence of a hit. The empty object is the miss. Anything else that is
    not a record raises, because "the service sent something I cannot read" must not
    read as "there is no such variable".
    """
    r = env["result"]
    if not isinstance(r, dict):
        raise CropOntError(f"/variables/{var_id}: result is a {type(r).__name__}, "
                           "not a record")
    if not r:
        raise NotFound(f"{var_id} is not a variable this service holds — HTTP 200 with an "
                       "empty result object, which is this service's miss", var_id=var_id)
    if "observationVariableDbId" not in r:
        raise CropOntError(f"/variables/{var_id}: a non-empty result carrying no "
                           f"observationVariableDbId (keys: {', '.join(sorted(r)) or 'none'})")
    return r


def _by_field(field):
    """Identify a record row by its own id field."""
    def key(rec):
        if not isinstance(rec, dict):
            raise ValueError(f"a row is a {type(rec).__name__}, not a record")
        v = rec.get(field)
        if not v:
            raise ValueError(f"a record carries no {field}")
        return str(v)
    return key


def _walk(path_for_page, key_of, label):
    """Every record of a paged route here, walked around the off-by-one.

    Trap 4 has the defect: `page=0` and `page=1` return the same first window, from
    `page=2` the offset is `(page - 1) * pageSize`, and the last window sits at
    `page=totalPages`, one past where an ordinary client stops.

    The walk asks for every page in turn and tolerates exactly one thing: page 1
    arriving as page 0's window again, identical row for identical row. Skipping page
    1 instead would drop the second window the day the service pages normally. Any
    OTHER repeated row is refused — a collection of n rows holding n-1 distinct ids
    passes every count and is still wrong.

    It stops on `totalCount` from the first page, never on `totalPages`, whose
    arithmetic does not hold here (see _check_count), and there is no cap on the page
    index, so a server that caps `pageSize` below what was asked for is followed
    through however many pages it uses — an earlier version of this walk stopped at
    32 of 40 rows against a server answering valid four-row pages. What ends the loop
    instead is an invariant: every page after the tolerated repeat either adds a row
    no earlier page carried or raises, so the walk makes at most `totalCount` + 1
    requests and a cap could not fire.

    A LATER page carrying no pagination block is accepted if its rows complete the
    first page's total: the bound comes from page 0 and the final count check still
    has to pass. Measured 2026-12-24, every page of /traits/CO_334 and /ontologies
    carries the block, the last partial window included. `currentPage` is not checked
    at all (trap 3). What detects a wrong window here is row identity.
    """
    first = _get(path_for_page(0))
    total = _pagination(first)["totalCount"]
    if total is None:
        raise CropOntError(f"{label}: the first page carries no totalCount, so a walk "
                           "cannot know when it has finished")
    if total < 0:
        raise CropOntError(f"{label}: totalCount is {total}")
    seen, out, first_keys = set(), [], None

    def take(env, page, may_repeat_first=False):
        nonlocal first_keys
        pag = _pagination(env)
        if pag["totalCount"] is not None and pag["totalCount"] != total:
            raise CropOntError(f"{label}: page {page} reports totalCount "
                               f"{pag['totalCount']}, page 0 reported {total} — the "
                               "collection moved under the walk")
        rows = _rows(env, label)
        keys = []
        for rec in rows:
            try:
                keys.append(key_of(rec))
            except ValueError as e:
                raise CropOntError(f"{label}: page {page}: {e}") from None
        if may_repeat_first and keys and keys == first_keys:
            return 0, True
        for rec, rid in zip(rows, keys):
            if rid in seen:
                raise CropOntError(f"{label}: page {page} repeats {rid}, which an earlier "
                                   "row already carried — a repeated id is not a record, "
                                   "and a row count cannot see this")
            seen.add(rid)
            out.append(rec)
        if first_keys is None:
            first_keys = keys
        return len(keys), False

    added, _ = take(first, 0)
    if added == 0 and total > 0:
        raise CropOntError(f"{label}: the first page arrived empty while totalCount says "
                           f"{total} — an empty page is not an empty collection")
    page = 1
    while len(out) < total:
        added, repeated = take(_get(path_for_page(page)), page,
                               may_repeat_first=(page == 1))
        if not repeated and added == 0:
            raise CropOntError(f"{label}: page {page} added nothing new and the walk is "
                               f"at {len(out)} of {total} — the collection is shorter "
                               "than the service says it is")
        page += 1
    return _check_count(out, {"totalCount": total}, label)


def ontologies(page_size=100):
    """Every crop ontology, each with its version string and its own `licence` field.

    One window holds all 40 today. Fewer rows than the service's own totalCount is
    honest pagination and the walk collects the rest rather than refusing the answer;
    a repeated ontology id is refused even when the row count matches.
    """
    return _walk(lambda p: f"/ontologies?page={p}&pageSize={page_size}",
                 _by_field("ontologyDbId"), "/ontologies")


def variable(var_id):
    """One observation variable: the trait, the method and the scale composed into a record."""
    if not ID_RE.match(var_id):
        raise ValueError(f"{var_id!r} is not an id of the form CO_321:0001199 "
                         "(prefix, colon, digits; the colon is part of the key)")
    rec = _record(_get("/variables/" + urllib.parse.quote(var_id, safe=":")), var_id)
    if rec.get("observationVariableDbId") != var_id:
        raise CropOntError(f"asked for {var_id}, the record says "
                           f"{rec.get('observationVariableDbId')!r}")
    for part, key in (("trait", "traitDbId"), ("method", "methodDbId"),
                      ("scale", "scaleDbId")):
        obj = rec.get(part)
        if not isinstance(obj, dict) or not obj.get(key):
            raise CropOntError(f"{var_id}: {part} is {obj!r} — the composition is the "
                               f"record, and anything reading {part}[{key!r}] fails here")
    return rec


def traits(ontology_id, page_size=50):
    """Every trait in one ontology, with the variables that measure it.

    Walks around the paging defect (see _walk) and then refuses what the row count
    alone cannot catch: a trait whose id belongs to another ontology, and a trait
    missing either of the two fields discovery reads — a `name` to match against and
    an `observationVariables` list of ids to return. A `traitName` where `name` should
    be yields no search hits, and a null or an empty string among the variable ids is
    a link to nothing; both read as "this ontology has none" and neither is an empty
    list. An EMPTY `name` is a value and is accepted: CO_325:0000105 is a real banana
    trait whose name is `""`, 1 of the 302 that arrived on 2026-12-24, and a check
    reading `if not name` refuses it. What is refused is the key being absent or
    holding something that is not a string.
    """
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    rows = _walk(lambda p: f"/traits/{ontology_id}?page={p}&pageSize={page_size}",
                 _by_field("traitDbId"), f"/traits/{ontology_id}")
    for t in rows:
        prefix = str(t["traitDbId"]).split(":")[0]
        if prefix != ontology_id:
            raise CropOntError(f"/traits/{ontology_id} returned {t['traitDbId']}, which "
                               f"belongs to {prefix} — a row count cannot see this")
        if not isinstance(t.get("name"), str):
            raise CropOntError(f"{t['traitDbId']}: name is {t.get('name')!r}, not a string — "
                               "a search over a field that is not there matches nothing and "
                               f"reports no hits; the keys that did arrive are "
                               f"{', '.join(sorted(t))}")
        ids = t.get("observationVariables")
        if not isinstance(ids, list):
            raise CropOntError(f"{t['traitDbId']}: observationVariables is {ids!r}, not a "
                               "list. An absent field and a null are not an empty list, and "
                               "this field is the discovery path")
        bad = [v for v in ids if not isinstance(v, str) or not v.strip()]
        if bad:
            raise CropOntError(f"{t['traitDbId']}: observationVariables carries {bad!r} — "
                               "an entry that is not an id is a link to nothing, and "
                               "counting it is how a malformed row reads as a variable")
    return rows


def find_variables(ontology_id, text):
    """Trait names in one ontology matching `text`, each with its variable ids.

    This is the discovery path, because `/variables` — advertised by /calls — answers
    HTTP 500. An empty `observationVariables` list is a real answer, a trait nobody
    has attached a variable to; traits() has already refused the case where the key
    is missing altogether.
    """
    needle = text.casefold()
    hits = []
    for t in traits(ontology_id):
        if needle in str(t.get("name", "")).casefold():
            hits.append({"traitDbId": t["traitDbId"], "name": t.get("name"),
                         "observationVariables": list(t["observationVariables"])})
    return hits


def licence_fields():
    """What each ontology record says about its own terms.

    Assert the fields exist; record what they said and when. The values are curated
    data and can change under a stable version string.

    `copyright` and `auhtors` (spelled that way in the payload) are reported beside
    `licence` because they are where a contributing centre's own terms and credit
    would live, and on 2026-12-24 both were present and null on every record — so
    "BrAPI carries no per-contributor statement" is an empty field rather than an
    answer. The `has_*_field` flags are kept apart from the values because a missing
    key and a null are different answers and `.get()` returns None for both.
    """
    out = []
    for o in ontologies():
        out.append({"ontologyDbId": o.get("ontologyDbId"),
                    "ontologyName": o.get("ontologyName"),
                    "version": o.get("version"),
                    "has_licence_field": "licence" in o,
                    "licence": o.get("licence"),
                    "has_copyright_field": "copyright" in o,
                    "copyright": o.get("copyright"),
                    "has_auhtors_field": "auhtors" in o,
                    "auhtors": o.get("auhtors")})
    return out


def count_terms(ontology_ids=None, note=None):
    """Count what the service holds, per ontology: distinct traits and distinct
    variable ids those traits reference.

    Counts ids, not list lengths. Two traits can name the same variable, so summing
    `len(observationVariables)` counts links between traits and variables, not
    variables — which is a different number and usually a larger one. Both are over
    the same entries: traits() has already refused a list carrying anything that is
    not an id, so a link here is always a link to something.

    An ontology whose traits route fails is RECORDED, not fatal, and not counted as
    empty: `failed` maps that ontology id to the status it answered with. Three of
    the 40 answer HTTP 500 on /traits, so aborting at the first returns nothing about
    the other 37 and skipping it quietly makes a broken route read as a crop with no
    traits. `walked` is the number that answered and every total is over those — a
    total over nothing is not a zero, so read `walked` before reading a total.

    What this does NOT count: methods and scales, which have no collection route
    here, so the service's own term total cannot be reproduced from BrAPI.
    """
    ids = [o["ontologyDbId"] for o in ontologies()] if ontology_ids is None \
        else list(ontology_ids)
    per, failed, all_vars = {}, {}, set()
    for oid in ids:
        try:
            rows = traits(oid)
        except CropOntError as e:
            failed[oid] = {"status": e.status, "message": str(e)}
            if note:
                note(oid, None, failed[oid])
            continue
        vs = set()
        for t in rows:
            vs.update(t["observationVariables"])
        per[oid] = {"traits": len(rows), "distinct_variable_ids": len(vs),
                    "variable_links": sum(len(t["observationVariables"])
                                          for t in rows)}
        all_vars |= vs
        if note:
            note(oid, per[oid], None)
    return {"ontologies": len(ids), "walked": len(per), "failed": failed,
            "traits": sum(p["traits"] for p in per.values()),
            "distinct_variable_ids": len(all_vars),
            "variable_links": sum(p["variable_links"] for p in per.values()),
            "per_ontology": per}


def scale_categories(var_id_or_record):
    """An ordinal or nominal scale's categories as (code, label) pairs.

    Categories arrive as "<code> = <label>" strings, and intermediate points of a
    rating scale are deliberately unlabelled ("4 ="). An empty label is an
    unlabelled point on the scale, not a missing value.
    """
    rec = (variable(var_id_or_record) if isinstance(var_id_or_record, str)
           else var_id_or_record)
    cats = ((rec.get("scale") or {}).get("validValues") or {}).get("categories") or []
    pairs = []
    for c in cats:
        code, sep, label = str(c).partition("=")
        pairs.append((code.strip(), label.strip() if sep else ""))
    return pairs


def _cell(value):
    """One TSV cell. 0, 0.0 and False are values, and only None is absent.

    A None and an empty string both come out as an empty cell, because TSV has no
    way to write the difference. Where that distinction matters, read the record
    rather than the table.
    """
    if value is None:
        return ""
    return str(value).replace("\t", " ").replace("\n", " ").replace("\r", " ")


def export_variables(var_ids, path):
    """Write one row per variable: trait, method, scale, bounds and who curated it.

    The scale's `min`, `max` and `decimalPlaces` are columns of their own because a
    minimum of 0 and a decimal-places of 0 are meaningful values, and a table that
    drops the column makes zero and missing the same thing in the deliverable.
    """
    vers = {o["ontologyDbId"]: o for o in ontologies()}
    cols = ["observationVariableDbId", "name", "ontologyDbId", "ontologyName",
            "ontology_version", "ontology_licence_field", "trait_id", "trait_name",
            "trait_class", "method_id", "method_name", "method_class", "method_formula",
            "scale_id", "scale_name", "scale_datatype", "scale_min", "scale_max",
            "scale_decimal_places", "scale_categories", "growth_stage", "context_of_use",
            "institution", "synonyms"]
    rows = []
    for vid in var_ids:
        v = variable(vid)
        o = vers.get(v.get("ontologyDbId"), {})
        vv = (v["scale"].get("validValues") or {})
        rows.append([
            v.get("observationVariableDbId"), v.get("name"), v.get("ontologyDbId"),
            v.get("ontologyName"), o.get("version"), o.get("licence"),
            v["trait"].get("traitDbId"), v["trait"].get("name"), v["trait"].get("class"),
            v["method"].get("methodDbId"), v["method"].get("name"), v["method"].get("class"),
            v["method"].get("formula"), v["scale"].get("scaleDbId"),
            v["scale"].get("name"), v["scale"].get("dataType"),
            vv.get("min"), vv.get("max"), v["scale"].get("decimalPlaces"),
            "; ".join(f"{c}={l}" for c, l in scale_categories(v)),
            v.get("growthStage"), v.get("contextOfUse"), v.get("institution"),
            v.get("synonyms"),
        ])
    tmp = tempfile.NamedTemporaryFile("w", delete=False, newline="", encoding="utf-8",
                                      dir=os.path.dirname(os.path.abspath(path)) or ".")
    try:
        tmp.write("\t".join(cols) + "\n")
        for row in rows:
            tmp.write("\t".join(_cell(c) for c in row) + "\n")
        tmp.close()
        os.replace(tmp.name, path)
    except BaseException:
        tmp.close()
        if os.path.exists(tmp.name):
            os.unlink(tmp.name)
        raise
    return len(rows)


RDFNS = "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
RDFS = "http://www.w3.org/2000/01/rdf-schema#"
SKOS = "http://www.w3.org/2004/02/skos/core#"
OWL = "http://www.w3.org/2002/07/owl#"
DCT = "http://purl.org/dc/terms/"
OBO = "http://purl.obolibrary.org/obo/"
# This service's RDF namespace root. Every top-level subject in all 40 files sits
# under it — 32,965 of them, measured 2026-12-24, the ontology header included, whose
# rdf:about IS the root. A term IRI is .../rdf/CO_334:0000077 and a scale category
# hangs one level below as .../rdf/CO_334:0103007/5, so the prefix is matched before
# the colon rather than at the end of the path. Anchoring it to the root is what
# tells a term of CO_334 from another server's https://example.org/rdf/CO_334:0000001,
# which spells the same path and is nothing to do with this ontology.
NS = "cropontology.org/rdf/"
TERM_IRI_RE = re.compile(r"^https?://" + re.escape(NS) + r"([A-Za-z0-9_]+):[0-9]+(?:/|$)")


def _subjects(root):
    """Every distinct rdf:about on a top-level element."""
    return {el.get(f"{{{RDFNS}}}about") for el in root
            if el.get(f"{{{RDFNS}}}about")}


def _owner(iri):
    """The ontology a Crop Ontology term IRI belongs to, or None if it is not a term."""
    m = TERM_IRI_RE.match(str(iri))
    return m.group(1) if m else None


def _header(root):
    """This document's ontology header element, or None if it has none.

    Measured 2026-12-24 over all 40 files: each carries exactly one, at the top level,
    written as `owl:Ontology` with its rdf:about on the shared namespace root. The
    equivalent RDF/XML spelling — `rdf:Description` with an `rdf:type` of
    owl:Ontology — is the same graph and is read here too, so a serialiser that
    switched to it would not lose the licence that hangs off it.
    """
    for el in root:
        if el.tag == f"{{{OWL}}}Ontology":
            return el
        if el.tag == f"{{{RDFNS}}}Description" and any(
                c.tag == f"{{{RDFNS}}}type"
                and c.get(f"{{{RDFNS}}}resource") == f"{OWL}Ontology" for c in el):
            return el
    return None


def _header_labels(root):
    """Every rdfs:label on the ontology header, in document order.

    A list, not one value: six of the forty files carry TWO, which one arrives first
    moves between fetches, and three carry none (see "Terms of use"). Measured
    2026-12-24 over all 40.
    """
    el = _header(root)
    return [(c.text or "").strip() for c in (el if el is not None else ())
            if c.tag == f"{{{RDFS}}}label"]


def _term_subjects(root, ontology_id):
    """The distinct term IRIs of `ontology_id` described at the top of the document.

    One IRI described in two elements is one term. RDF/XML lets a subject's
    statements be split across any number of elements and the graph is the same, so
    counting elements counts descriptions where this page says terms. Measured
    2026-12-24 over all 40 files: no top-level rdf:about appears twice, so counting
    IRIs returns exactly what counting elements returned.
    """
    return {s for s in _subjects(root) if _owner(s) == ontology_id}


def download_rdf(ontology_id, path):
    """Download one whole ontology as RDF/XML; publish the file only once it is valid.

    This route is outside /brapi/v1 and returns text/xml. Everything is checked
    before `os.replace` puts it where a reader will trust it: the status, the
    Content-Type against an allowlist of XML types, the completeness of the body,
    that it parses with `rdf:RDF` as its root element, and that it is this ontology's
    file. An error page is a valid file, and overwriting a real ontology with one is
    how an outage becomes an empty result — a well-formed `application/xhtml+xml`
    error page passes both a substring test for "xml" and an XML parse, which is why
    the root element is checked too.

    Two things are refused, and "Terms of use" has the measurement for each: a
    document carrying terms of another ontology and NONE of this one (foreign terms
    alone are reported, not refused — trap 15), and a document carrying neither a
    term of this ontology nor an ontology header, which a bare `<rdf:RDF/>` is. The
    header's `rdfs:label` decides nothing. `subjects_of_this_ontology` and
    `header_labels` are returned instead, so a caller that wants to insist on terms
    can see there are none.
    """
    import hashlib
    import xml.etree.ElementTree as ET
    if not ONT_RE.match(ontology_id):
        raise ValueError(f"{ontology_id!r} is not an ontology id such as CO_334")
    url = RDF.format(urllib.parse.quote(ontology_id, safe=""))
    req = urllib.request.Request(url, headers={"User-Agent": UA,
                                               "Accept": "application/rdf+xml, text/xml"})
    body, status, ctype = _read(req, 300, XML_TYPES, f"{ontology_id} RDF")
    tmp = tempfile.NamedTemporaryFile("wb", delete=False,
                                      dir=os.path.dirname(os.path.abspath(path)) or ".")
    try:
        tmp.write(body)
        tmp.close()
        try:
            root = ET.parse(tmp.name).getroot()
        except ET.ParseError as e:
            raise CropOntError(f"{ontology_id}: {len(body)} bytes of {ctype} that do not "
                               f"parse as XML ({e})", status=status,
                               content_type=ctype) from None
        if root.tag != f"{{{RDFNS}}}RDF":
            raise CropOntError(f"{ontology_id}: {len(body)} bytes of {ctype} whose root "
                               f"element is {root.tag} — RDF/XML has rdf:RDF at the root, "
                               "and an XHTML error page parses perfectly well as XML",
                               status=status, content_type=ctype,
                               body_head=body[:600].decode("utf-8", "replace"))
        subjects = _subjects(root)
        mine = _term_subjects(root, ontology_id)
        foreign = sorted({o for o in (_owner(s) for s in subjects)
                          if o and o != ontology_id})
        labels = _header_labels(root)
        if not mine and foreign:
            raise CropOntError(f"{ontology_id}: the document parses but carries no "
                               f"{ontology_id} term and does carry terms of "
                               f"{', '.join(foreign)} — this is another ontology's file",
                               status=status, content_type=ctype)
        if not mine and _header(root) is None:
            raise CropOntError(f"{ontology_id}: {len(body)} bytes of rdf:RDF carrying no "
                               f"{ontology_id} term and no ontology header either — the "
                               "three ontologies that legitimately hold no terms each "
                               "carry the header and its licence, so a document with "
                               "neither is not an ontology", status=status,
                               content_type=ctype)
        os.replace(tmp.name, path)
    except BaseException:
        tmp.close()
        if os.path.exists(tmp.name):
            os.unlink(tmp.name)
        raise
    return {"ontologyDbId": ontology_id, "path": path, "bytes": len(body),
            "sha256": hashlib.sha256(body).hexdigest(), "content_type": ctype,
            "subjects": len(subjects), "subjects_of_this_ontology": len(mine),
            "subjects_of_other_ontologies": len({s for s in subjects
                                                 if _owner(s) not in (None, ontology_id)}),
            "other_ontologies": foreign, "header_labels": labels}


def rdf_license(path, ontology_id):
    """The dcterms:license statements in a downloaded RDF file, by subject.

    The subject is the whole question. In this service's RDF the licence sits on the
    `owl:Ontology` header, whose IRI is the shared namespace root
    `https://cropontology.org/rdf/` in every ontology's file — so the IRI does not
    identify the crop and the header's `rdfs:label` ("Cassava ontology") is what
    does. A licence on any other resource in the document says nothing about this
    ontology, and a reader that collects every `dcterms:license` element regardless
    of subject cannot tell those two apart.

    Each licence is attributed to the element that carries it, as a DIRECT child,
    never gathered from an element's whole subtree. That is what makes the
    distinction real: an `rdf:Description` nested inside the header's own
    `rdfs:seeAlso` describes some other resource, and a subtree search reports its
    licence as the header's. 37 of the 40 files carry nested descriptions, 8 to 24
    each, and on 2026-12-24 not one carried a licence — so the two readings agree
    today and would part the day one did.

    Returns a dict: `header` (the ontology header's subject, labels and licences),
    `other` (every (subject, licence) pair carried by anything else, nested elements
    included, so a nested licence is reported rather than dropped) and
    `terms_of_this_ontology` (how many distinct term IRIs of `ontology_id` the
    document describes, so the caller can see the file is the one it asked for).
    """
    import xml.etree.ElementTree as ET
    root = ET.parse(path).getroot()
    head_el = _header(root)
    header, other = None, []
    for el in root.iter():
        lics = [(lic.get(f"{{{RDFNS}}}resource") or (lic.text or "").strip())
                for lic in el if lic.tag == f"{{{DCT}}}license"]
        lics = [x for x in lics if x]
        if el is head_el:
            header = {"subject": el.get(f"{{{RDFNS}}}about"),
                      "labels": _header_labels(root), "licences": sorted(set(lics))}
        elif lics:
            other.extend((el.get(f"{{{RDFNS}}}about"), x) for x in lics)
    return {"header": header, "other": other,
            "terms_of_this_ontology": len(_term_subjects(root, ontology_id))}


LABELS = (f"{{{RDFS}}}label", f"{{{SKOS}}}altLabel", f"{{{SKOS}}}prefLabel")
TEXTS = (f"{{{SKOS}}}definition", f"{{{RDFS}}}comment", f"{{{OBO}}}IAO_0000115")


def rdf_digest(path, ontology_id):
    """A digest of one ontology's terms that survives re-downloading the file.

    What it covers, exactly: every distinct top-level subject IRI that is a term of
    `ontology_id` — one IRI described in two elements is one term, its statements
    merged, because the graph does not care how the serialiser grouped them — and for
    each one its labels (rdfs:label, skos:prefLabel,
    skos:altLabel) and its definition text (skos:definition, rdfs:comment,
    obo:IAO_0000115), sorted so statement order does not matter. The ontology's own
    `owl:Ontology` header and the schema properties beside it are not terms and are
    not counted. Blank nodes (`rdf:nodeID`), which this service regenerates per
    request, are ignored by construction.

    Each term's row is JSON, not a joined string: joining labels on a separator makes
    one definition reading `A|B` indistinguishable from two reading `A` and `B`, and
    a digest that cannot tell those apart cannot see the recuration that merges them.

    What it does not cover: the relationships between terms (`rdfs:subClassOf` and
    the OWL restrictions), the contributor names, and any property outside those two
    sets, so a recuration that only rewires relationships does not move it. The
    definitions ARE in it.

    Returns (term count, digest).
    """
    import hashlib
    import xml.etree.ElementTree as ET
    rows = {}
    for el in ET.parse(path).getroot():
        about = el.get(f"{{{RDFNS}}}about")
        if _owner(about) != ontology_id:
            continue
        labels, texts = rows.setdefault(about, ([], []))
        labels.extend((c.text or "").strip() for c in el if c.tag in LABELS)
        texts.extend((c.text or "").strip() for c in el if c.tag in TEXTS)
    h = hashlib.sha256()
    for about in sorted(rows):
        labels, texts = rows[about]
        h.update(json.dumps([about, sorted(labels), sorted(texts)],
                            ensure_ascii=False).encode("utf-8") + b"\n")
    return len(rows), h.hexdigest()
PY
python3 - <<'CHECK'
import xml.etree.ElementTree as ET, cropont

checks, fails = [], []
def ok(cond, what):
    print(("  ok   " if cond else "  FAIL ") + what)
    checks.append(what)
    if not cond: fails.append(what)

def raised(fn):
    try:
        fn()
    except BaseException as e:
        return e
    return None

print("1. a variable is a composition, and the ids are the assertion")
v = cropont.variable("CO_321:0001199")
ok(v["observationVariableDbId"] == "CO_321:0001199", "echoes the id asked for")
ok(all(isinstance(v.get(k), dict) for k in ("trait", "method", "scale")),
   "carries trait, method and scale objects")
ok((v["ontologyDbId"], v["trait"]["traitDbId"], v["method"]["methodDbId"],
    v["scale"]["scaleDbId"])
   == ("CO_321", "CO_321:0000017", "CO_321:0000391", "CO_321:0000392"),
   f'composed of trait {v["trait"]["traitDbId"]}, method {v["method"]["methodDbId"]} and '
   f'scale {v["scale"]["scaleDbId"]} in {v["ontologyDbId"]}')
print("     the names and the scale's dataType are printed, not asserted — a rename, or "
      "a scale recategorised under a stable id, is an upstream edit and not a defect "
      "here:")
print("    ", {"variable": v["name"], "crop": v["crop"], "trait": v["trait"]["name"],
               "method": v["method"]["name"], "scale": v["scale"]["name"],
               "dataType": v["scale"]["dataType"], "growthStage": v["growthStage"],
               "institution": v["institution"]})

print("2. paging — the fix, and what the defect costs")
walked = cropont.traits("CO_334")
ids = {t["traitDbId"] for t in walked}
pag = cropont._pagination(cropont._get("/traits/CO_334?page=0&pageSize=50"))
total, pages = pag["totalCount"], pag["totalPages"]
ok(len(walked) == total, f"walked all {total} distinct traits")
ok(all(str(t["traitDbId"]).startswith("CO_334:") for t in walked),
   "every trait walked carries the CO_334 prefix")
naive = set()
for p in range(pages):
    env = cropont._get(f"/traits/CO_334?page={p}&pageSize=50")
    naive |= {t["traitDbId"] for t in cropont._rows(env, "naive page")}
ok(naive <= ids, f"naive page=0..{pages - 1} finds a subset of the walk")
if pages > 1:
    ok(len(naive) < len(ids),
       f"naive page=0..{pages - 1} finds {len(naive)} of {len(ids)}")
else:
    print(f"     the service declares {pages} page, so the off-by-one cannot arise "
          f"here and nothing is asserted about it")

print("3. an ordinal scale parses to one pair per point, blanks kept")
rec = cropont.variable("CO_334:0000019")
ok((rec["trait"]["traitDbId"], rec["scale"]["scaleDbId"])
   == ("CO_334:0000492", "CO_334:0100494"),
   f'trait {rec["trait"]["traitDbId"]} on scale {rec["scale"]["scaleDbId"]} '
   f'({rec["scale"]["dataType"]}, printed not asserted)')
raw = (rec["scale"].get("validValues") or {}).get("categories") or []
cats = cropont.scale_categories(rec)
ok(len(cats) == len(raw), f"{len(raw)} categories in, {len(cats)} pairs out — one pair "
                          "per point, however many points a curator keeps")
# The blanks are the thing to prove, and on a literal rather than on the record: how
# many of this scale's points are unlabelled is curation, and would pin it.
ok(cropont.scale_categories({"scale": {"validValues": {"categories": ["1 =", "2 = Low"]}}})
   == [("1", ""), ("2", "Low")],
   "an unlabelled point parses to a blank label and keeps its code, beside a labelled one")
print("     this scale's points, printed not asserted:", cats)

print("4. what every ontology record says about its own terms")
rows = cropont.licence_fields()
ok(rows and all(r["has_licence_field"] for r in rows),
   f"all {len(rows)} records carry a licence field")
# What those fields SAY is curated data on a mutable record: a centre filling in its
# copyright, or the `auhtors` typo being corrected, is this catalogue being edited and
# not this page being wrong. Counted and printed, dated, never asserted.
print("     licence values:", sorted({r["licence"] for r in rows}, key=repr),
      "| records carrying a copyright field:", sum(r["has_copyright_field"] for r in rows),
      "of which filled in:", sum(1 for r in rows if r["copyright"] is not None),
      "| an auhtors field (spelled that way):",
      sum(r["has_auhtors_field"] for r in rows),
      "of which filled in:", sum(1 for r in rows if r["auhtors"] is not None))
st = cropont.stats()
brapi_ids = {r["ontologyDbId"] for r in rows}
stats_ids = set(st["per_ontology"])
print(f'     /ontos_stats lists {len(stats_ids)} ontologies and BrAPI lists {len(rows)}; '
      f'in BrAPI only: {sorted(brapi_ids - stats_ids)}; in /ontos_stats only: '
      f'{sorted(stats_ids - brapi_ids)} — two instruments (trap 14), and neither is '
      "asserted against the other")
print("     /ontos_stats headline:",
      {k: v for k, v in st["overall"].items() if k != "Crops"})
print("     CO_334 there:", st["per_ontology"].get("CO_334"), "| walked:", len(walked),
      "traits")

print("5. a failure is reported as a failure, never as an absence")
try:
    env = cropont._get("/variables?pageSize=2")
except cropont.CropOntError as e:
    # What is asserted is that the route's failure arrived as a status and not as an
    # empty collection. WHICH status is the service's business: it answered 500 with
    # an HTML body on 2026-12-24, a 503 or a JSON error would be the same kind of
    # answer, and a repair is drift, so none of that is pinned.
    ok(e.status is not None,
       f'the advertised /variables route refused with a status: {e.status}, '
       f'type={e.content_type!r} — broken is not empty')
else:
    bad = raised(lambda: cropont._rows(env, "/variables"))
    ok(bad is None and cropont._pagination(env)["totalCount"] is not None,
       "the advertised /variables route now answers 200 with a readable collection and a "
       "totalCount — trap 1 is stale and this page needs updating, which is drift in "
       "the service and not a failure of the skill")
e = raised(lambda: cropont.variable("CO_321:9999999"))
ok(isinstance(e, cropont.NotFound) and e.var_id == "CO_321:9999999",
   f'an id the service does not hold: {type(e).__name__} naming '
   f'{getattr(e, "var_id", None)!r}')
e = raised(lambda: cropont.variable("CO_321_0001199"))
ok(isinstance(e, ValueError), f"a malformed id: {type(e).__name__}")
# CO_369 is credited with 0 traits by /ontos_stats and its traits route answers an
# error rather than an empty list, so at this service the empty direction cannot be
# shown on that route at all (trap 7). What is asserted is that a failing route
# arrives as a status; if one is ever repaired, the rows it then returns are checked
# instead, because a fixed fault is drift and not a failure of this page.
for oid in ("POLAPGEN_BARLEY", "CO_369"):
    try:
        got = cropont.traits(oid)
    except cropont.CropOntError as e:
        row = st["per_ontology"].get(oid)
        credited = (f'credited with {row.get("Number of traits")} traits by /ontos_stats'
                    if row else "absent from /ontos_stats altogether")
        ok(e.status is not None, f'{oid}, listed by /ontologies and {credited}: '
                                 f'{type(e).__name__} status={e.status}, not a count')
    else:
        ok(all(str(t["traitDbId"]).startswith(oid + ":") for t in got),
           f'{oid}, which answered 500 on 2026-12-24, now returns {len(got)} traits, all '
           "carrying its prefix — an upstream repair, not a failure here")
ok([cropont._cell(x) for x in (0, 0.0, False, None, "")] == ["0", "0.0", "False", "", ""],
   "0, 0.0 and False export as values; None and an empty string are both a blank cell, "
   "which TSV cannot tell apart")

print("6. an empty answer is an answer, and a broken one is recorded, not skipped")
ok(cropont.find_variables("CO_374", "zzqqxx") == [],
   "a search matching no trait in CO_374 returns an empty list")
ok(cropont._check_count([], {"totalCount": 0, "totalPages": 1, "pageSize": 50,
                             "currentPage": 0}, "a declared empty collection") == [],
   "a declared totalCount of 0 with no rows is accepted, not refused")
ct = cropont.count_terms(["CO_369", "CO_374"])
ok(ct["walked"] + len(ct["failed"]) == ct["ontologies"] == 2
   and all(f["status"] is not None for f in ct["failed"].values())
   and "CO_374" in ct["per_ontology"],
   f'counting CO_369 and CO_374 together: {ct["walked"]} walked, failures recorded as '
   f'{ {k: v["status"] for k, v in ct["failed"].items()} }, CO_374 walked to '
   f'{ct["per_ontology"].get("CO_374", {}).get("traits")} traits — every ontology asked '
   "for is either walked or recorded with a status, and neither is a crop with no traits")
print("     cassava traits with an empty observationVariables list:",
      sum(1 for t in walked if t["observationVariables"] == []),
      "of", len(walked), "— an empty list is a value, and traits() has already refused "
      "the case where the key is missing")

print("7. the export writes what the record said, read back off the disk")
n = cropont.export_variables(["CO_321:0001199", "CO_334:0000019"], "variables.tsv")
lines = open("variables.tsv", encoding="utf-8").read().rstrip("\n").split("\n")
head = lines[0].split("\t")
tsv = {r.split("\t")[0]: dict(zip(head, r.split("\t"))) for r in lines[1:]}
ok(n == 2 and len(lines) == 3 and set(tsv) == {"CO_321:0001199", "CO_334:0000019"},
   f"export_variables returned {n} and the file holds {len(lines) - 1} rows: "
   f"{sorted(tsv)}")
ok(all(c in head for c in ("scale_min", "scale_max", "scale_decimal_places")),
   "the three scale columns a zero would live in are in the header")
w = tsv.get("CO_321:0001199", {})
ok((w.get("trait_id"), w.get("method_id"), w.get("scale_id"), w.get("ontologyDbId"))
   == ("CO_321:0000017", "CO_321:0000391", "CO_321:0000392", "CO_321"),
   f'the wheat row carries the composed ids: {w.get("trait_id")} / '
   f'{w.get("method_id")} / {w.get("scale_id")}')
c = tsv.get("CO_334:0000019", {})
ok(c.get("scale_categories", "") == "; ".join(f"{a}={b}" for a, b in cats),
   f'the cassava row reproduces every scale point the record carried: '
   f'{c.get("scale_categories")!r}')
ok(c.get("ontology_licence_field") == [r for r in rows
                                       if r["ontologyDbId"] == "CO_334"][0]["licence"],
   f'the ontology licence field travels into the table: '
   f'{c.get("ontology_licence_field")!r}')

print("8. the RDF files are checked before they are trusted, and compared across fetches")
meta = {}
for oid in ("CO_334", "CO_370", "CO_374"):
    a = cropont.download_rdf(oid, f"{oid}.a.rdf")
    b = cropont.download_rdf(oid, f"{oid}.b.rdf")
    na, da = cropont.rdf_digest(f"{oid}.a.rdf", oid)
    nb, db = cropont.rdf_digest(f"{oid}.b.rdf", oid)
    meta[oid] = (a, b, na, da, nb, db)
    lic = cropont.rdf_license(f"{oid}.a.rdf", oid)
    ok(lic["header"]["licences"] == ["https://creativecommons.org/licenses/by/4.0/"],
       f'{oid}: dcterms:license on the ontology header is '
       f'{lic["header"]["licences"]}')
    ok(lic["other"] == [], f'{oid}: dcterms:license on any other subject: {lic["other"]}')
    ok(na > 0 and na == nb and a["subjects_of_this_ontology"] == na
       and lic["terms_of_this_ontology"] == na,
       f'{oid}: both fetches carry {na} terms of {oid}, counted the same way by the '
       f'downloader, the digest and the licence reader')
    print(f"     {oid}: {a['bytes']} then {b['bytes']} bytes, SHA-256 "
          f"{'same' if a['sha256'] == b['sha256'] else 'DIFFERENT'}, "
          f"{a['subjects']} then {b['subjects']} top-level subjects, {na} then {nb} terms "
          f"of {oid}, content digest {'same' if da == db else 'DIFFERENT'}, header "
          f"labels {a['header_labels']}, other namespaces "
          f"{a['other_ontologies'] or 'none'} — trap 13, nothing asserted")
a, b, n, dg, nb, db = meta["CO_334"]
ok(any(t in a["content_type"].lower() for t in cropont.XML_TYPES),
   f'{a["bytes"]} bytes of {a["content_type"]}, which is one of the types the downloader '
   f'accepts — tested against XML_TYPES itself, not a second spelling of it')
print(f"     {a['subjects_of_this_ontology']} of {a['subjects']} top-level subjects are "
      "CO_334 terms — printed, because how many terms cassava has is curation")
ok(cropont.rdf_digest("CO_334.a.rdf", "CO_334") == (n, dg),
   f"the digest is deterministic for a file ({n} terms)")

# Every edit below is made through the parse tree rather than by replacing text: the
# ontology header carries labels of its own and is excluded from the digest, so a
# textual replace can edit a string the digest never reads and report a pass for a
# digest that never moved.
tree = ET.parse("CO_334.a.rdf")
root = tree.getroot()
RDFNS = cropont.RDFNS
terms = [el for el in root if cropont._owner(el.get(f"{{{RDFNS}}}about")) == "CO_334"]
tree.write("roundtrip.rdf", encoding="utf-8", xml_declaration=True)
ok(cropont.rdf_digest("roundtrip.rdf", "CO_334") == (n, dg),
   "a round trip through the XML parser alone leaves the digest alone, so every edit "
   "below is the only difference in the file it is written to")
# rdf:nodeID is RDF/XML's own attribute, but the N-and-hex spelling this serialiser
# gives blank nodes is not, and a pattern written to that spelling tests the
# serialiser rather than the digest. Rewritten through the tree instead.
blanks = [el for el in root.iter() if el.get(f"{{{RDFNS}}}nodeID")]
for i, el in enumerate(blanks):
    el.set(f"{{{RDFNS}}}nodeID", f"b{i}")
tree.write("churn.rdf", encoding="utf-8", xml_declaration=True)
ok(blanks and cropont.rdf_digest("churn.rdf", "CO_334") == (n, dg),
   f"rewriting all {len(blanks)} blank-node ids to b0, b1 … leaves the digest alone")
hit = next(c for el in terms for c in el if c.tag in cropont.LABELS)
hit.text = (hit.text or "") + "-EDIT"
tree.write("edited_label.rdf", encoding="utf-8", xml_declaration=True)
ok(cropont.rdf_digest("edited_label.rdf", "CO_334")[1] != dg,
   f"editing one term label ({hit.text!r}) changes the digest — a constant digest "
   "cannot pass this")
hit.text = hit.text[:-5]
dfn = next(c for el in terms for c in el if c.tag in cropont.TEXTS)
before = dfn.text
dfn.text = (dfn.text or "") + " (reworded)"
tree.write("edited_defn.rdf", encoding="utf-8", xml_declaration=True)
ok(cropont.rdf_digest("edited_defn.rdf", "CO_334")[1] != dg,
   f"editing one term DEFINITION under an unchanged label changes the digest — "
   "hashing only ids and labels cannot pass this")
dfn.text = before
# A definition reading "A|B" and two definitions reading "A" and "B" must not collide.
el = terms[0]
for c in list(el):
    if c.tag in cropont.TEXTS:
        el.remove(c)
one = ET.SubElement(el, f"{{{cropont.SKOS}}}definition")
one.text = "A|B"
tree.write("joined_one.rdf", encoding="utf-8", xml_declaration=True)
one.text = "A"
two = ET.SubElement(el, f"{{{cropont.SKOS}}}definition")
two.text = "B"
tree.write("joined_two.rdf", encoding="utf-8", xml_declaration=True)
ok(cropont.rdf_digest("joined_one.rdf", "CO_334")[1]
   != cropont.rdf_digest("joined_two.rdf", "CO_334")[1],
   "one definition reading 'A|B' and two reading 'A' and 'B' digest differently — "
   "joining them on a separator cannot pass this")

print()
print(f"{len(checks)} checks ran, {len(fails)} failed")
if fails:
    print("FAILED: " + "; ".join(fails))
raise SystemExit(1 if fails or not checks else 0)
CHECK
```

```text
1. a variable is a composition, and the ids are the assertion
  ok   echoes the id asked for
  ok   carries trait, method and scale objects
  ok   composed of trait CO_321:0000017, method CO_321:0000391 and scale CO_321:0000392 in CO_321
     the names and the scale's dataType are printed, not asserted — a rename, or a scale recategorised under a stable id, is an upstream edit and not a defect here:
     {'variable': 'GN_Calc_Grnm2', 'crop': 'Wheat', 'trait': 'Grain number', 'method': 'GN Computation', 'scale': 'grain/m2', 'dataType': 'Numerical', 'growthStage': 'After physiological maturity (DS87)', 'institution': 'CIMMYT'}
2. paging — the fix, and what the defect costs
  ok   walked all 285 distinct traits
  ok   every trait walked carries the CO_334 prefix
  ok   naive page=0..5 finds a subset of the walk
  ok   naive page=0..5 finds 250 of 285
3. an ordinal scale parses to one pair per point, blanks kept
  ok   trait CO_334:0000492 on scale CO_334:0100494 (Ordinal, printed not asserted)
  ok   7 categories in, 7 pairs out — one pair per point, however many points a curator keeps
  ok   an unlabelled point parses to a blank label and keeps its code, beside a labelled one
     this scale's points, printed not asserted: [('1', ''), ('2', ''), ('3', 'Short'), ('4', ''), ('5', 'Medium'), ('6', ''), ('7', 'Long')]
4. what every ontology record says about its own terms
  ok   all 40 records carry a licence field
     licence values: ['CC BY-SA 4.0'] | records carrying a copyright field: 40 of which filled in: 0 | an auhtors field (spelled that way): 40 of which filled in: 0
     /ontos_stats lists 38 ontologies and BrAPI lists 40; in BrAPI only: ['POLAPGEN_BARLEY', 'SP']; in /ontos_stats only: [] — two instruments (trap 14), and neither is asserted against the other
     /ontos_stats headline: {'Total number of terms': 24829, 'Total number of variables': 8309, 'Total number of traits': 6102, 'Total number of methods': 6814, 'Total number of scales': 3604, 'Number of ontologies': 38}
     CO_334 there: {'Ontology ID': 'CO_334', 'Ontology name': 'Cassava', 'Number of terms': 1289, 'Number of variables': 379, 'Number of traits': 285, 'Number of methods': 297, 'Number of scales': 316} | walked: 285 traits
5. a failure is reported as a failure, never as an absence
  ok   the advertised /variables route refused with a status: 500, type='text/html; charset=UTF-8' — broken is not empty
  ok   an id the service does not hold: NotFound naming 'CO_321:9999999'
  ok   a malformed id: ValueError
  ok   POLAPGEN_BARLEY, listed by /ontologies and absent from /ontos_stats altogether: CropOntError status=500, not a count
  ok   CO_369, listed by /ontologies and credited with 0 traits by /ontos_stats: CropOntError status=500, not a count
  ok   0, 0.0 and False export as values; None and an empty string are both a blank cell, which TSV cannot tell apart
6. an empty answer is an answer, and a broken one is recorded, not skipped
  ok   a search matching no trait in CO_374 returns an empty list
  ok   a declared totalCount of 0 with no rows is accepted, not refused
  ok   counting CO_369 and CO_374 together: 1 walked, failures recorded as {'CO_369': 500}, CO_374 walked to 24 traits — every ontology asked for is either walked or recorded with a status, and neither is a crop with no traits
     cassava traits with an empty observationVariables list: 0 of 285 — an empty list is a value, and traits() has already refused the case where the key is missing
7. the export writes what the record said, read back off the disk
  ok   export_variables returned 2 and the file holds 2 rows: ['CO_321:0001199', 'CO_334:0000019']
  ok   the three scale columns a zero would live in are in the header
  ok   the wheat row carries the composed ids: CO_321:0000017 / CO_321:0000391 / CO_321:0000392
  ok   the cassava row reproduces every scale point the record carried: '1=; 2=; 3=Short; 4=; 5=Medium; 6=; 7=Long'
  ok   the ontology licence field travels into the table: 'CC BY-SA 4.0'
8. the RDF files are checked before they are trusted, and compared across fetches
  ok   CO_334: dcterms:license on the ontology header is ['https://creativecommons.org/licenses/by/4.0/']
  ok   CO_334: dcterms:license on any other subject: []
  ok   CO_334: both fetches carry 1985 terms of CO_334, counted the same way by the downloader, the digest and the licence reader
     CO_334: 1254174 then 1254208 bytes, SHA-256 DIFFERENT, 1992 then 1993 top-level subjects, 1985 then 1985 terms of CO_334, content digest same, header labels ['Cassava ontology'], other namespaces none — trap 13, nothing asserted
  ok   CO_370: dcterms:license on the ontology header is ['https://creativecommons.org/licenses/by/4.0/']
  ok   CO_370: dcterms:license on any other subject: []
  ok   CO_370: both fetches carry 187 terms of CO_370, counted the same way by the downloader, the digest and the licence reader
     CO_370: 155079 then 155101 bytes, SHA-256 DIFFERENT, 194 then 195 top-level subjects, 187 then 187 terms of CO_370, content digest same, header labels ['Apple (Malus domestica) ontology'], other namespaces none — trap 13, nothing asserted
  ok   CO_374: dcterms:license on the ontology header is ['https://creativecommons.org/licenses/by/4.0/']
  ok   CO_374: dcterms:license on any other subject: []
  ok   CO_374: both fetches carry 94 terms of CO_374, counted the same way by the downloader, the digest and the licence reader
     CO_374: 79664 then 79688 bytes, SHA-256 DIFFERENT, 102 then 103 top-level subjects, 94 then 94 terms of CO_374, content digest same, header labels ['Red clover ontology'], other namespaces none — trap 13, nothing asserted
  ok   1254174 bytes of text/xml; charset=utf-8, which is one of the types the downloader accepts — tested against XML_TYPES itself, not a second spelling of it
     1985 of 1992 top-level subjects are CO_334 terms — printed, because how many terms cassava has is curation
  ok   the digest is deterministic for a file (1985 terms)
  ok   a round trip through the XML parser alone leaves the digest alone, so every edit below is the only difference in the file it is written to
  ok   rewriting all 1895 blank-node ids to b0, b1 … leaves the digest alone
  ok   editing one term label ('stmpub-EDIT') changes the digest — a constant digest cannot pass this
  ok   editing one term DEFINITION under an unchanged label changes the digest — hashing only ids and labels cannot pass this
  ok   one definition reading 'A|B' and two reading 'A' and 'B' digest differently — joining them on a separator cannot pass this

41 checks ran, 0 failed
```

## Sources

- The service, its About page, its API help page and its site footer, `cropontology.org`,
  read 2026-12-24.
- Shrestha et al. 2010, *AoB Plants*, PMID:22476066 — the trait ontology for breeders' data.
- Shrestha et al. 2012, *Front Physiol*, PMID:22934074 — the Crop Ontology as developed by the crop communities of practice.
- Selby et al. 2019, *Bioinformatics*, PMID:30903186 — BrAPI, the API grammar this service speaks.
- Karabulut et al. 2023, *Front Plant Sci*, PMID:37255566 — a crop ontology built on it (sainfoin, `CO_369`).
